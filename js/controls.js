// ─── Event listeners ───────────────────────────────────────────────────────
container.addEventListener('mousemove', (e) => {
  // Gallery: plain OS cursor, no crosshair, no readout - skips pixelToAzEl/inverseSolar (real
  // trig, not just a lookup) running on every single mousemove pixel, which is the expensive part
  // on older machines. The readout bar itself stays visible in Gallery, just permanently idle -
  // see setMode()'s gallery branch, which resets it to the same '—' placeholders this handler
  // already falls back to below. Cheapest possible check, so put it first.
  if (currentMode !== 'analyzer') return;
  if (splitActive) return;
  if (theaterMode3D) return;  // theater mode: no readout, no crosshair
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) return;  // sun graph: same as theater
  // Sky Dome: same shared readout, recalibrated for the dome's own polar geometry (see
  // handleSkyDomeMouseMove in render-skydome.js) instead of the flat scan's pixelToAzEl.
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) { handleSkyDomeMouseMove(e); return; }
  // Eclipse: no crosshair, no hover readout - the top bar shows the Sun's position over time
  // instead (driven by the time slider, see _eclipseUpdateReadout in render-eclipse.js), same as
  // theater/Sun Graph above.
  if (typeof eclipseActive !== 'undefined' && eclipseActive) return;
  // Night Sky: its own hover readout (a pointermove listener directly on #nightSkyCanvas, see
  // render-nightsky.js) drives valAz/valAlt/valDir instead - this handler would otherwise still run
  // (mainCanvas gets pointer-events:none while Night Sky is active, but the move event still
  // bubbles up to this shared container from whatever's actually on top) and stomp those values
  // with pixelToAzEl() results from the flat scan's own, entirely unrelated, pinhole geometry.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive) return;

  // Canvas is CSS 100% × 100% with object-fit: contain, so the bitmap is
  // letterboxed inside the element – map through the real image bounds.
  const rect = container.getBoundingClientRect();
  const b = getImageBounds();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;

  if (px < b.ox || px > b.ox + b.iw || py < b.oy || py > b.oy + b.ih) {
    // Over the letterbox bars – no image here: restore the OS cursor and
    // clear the crosshair + readout (crosshair would otherwise be displaced)
    container.style.cursor = 'default';
    if (mouseX >= 0) {
      mouseX = -1; mouseY = -1;
      document.getElementById('valAz').textContent  = '—';
      document.getElementById('valAlt').textContent  = '—';
      document.getElementById('valDay').textContent  = '—';
      document.getElementById('valTime').textContent = '—';
      document.getElementById('valDir').textContent  = '—';
      updateInfoReadout();   // no longer hovering - falls back to Custom date/sunTimeHours
      _draw2dHoverSoon();   // render-2d.js: the kept picture without the crosshair
    }
    return;
  }
  container.style.cursor = 'none';

  mouseX = (px - b.ox) * canvasLW / b.iw;   // map to logical px (not the super-res backing store)
  mouseY = (py - b.oy) * canvasLH / b.ih;

  // With calibration changes, the segment whose own days cover this pixel (calib-segments.js).
  _calSegHover = _calSegPixel(mouseX, mouseY);
  const { beta_deg, theta_deg, azimut_world } = _calSegWith(_calSegHover.seg, () => pixelToAzEl(mouseX, mouseY));

  // Valid for any canvas pixel (full-sphere projection)
  const inRange = Math.abs(beta_deg) < 180;

  // Southern hemisphere: shift azimuth reference from south (180°) to north (0°)
  const displayAz = hemisphere >= 0
    ? azimut_world
    : (azimut_world + 180) % 360;

  // Inverse solar: use raw world azimuth (before hemisphere display shift)
  // In the jump between the paths before and after a calibration change no day applies.
  const sol = inRange && theta_deg >= 0 && !_calSegHover.gap
    ? inverseSolar(azimut_world, theta_deg, effectiveLat())
    : null;

  const { dayHtml, timeHtml } = _readoutDayTimeHtml(sol);
  document.getElementById('valAz').textContent  = inRange ? displayAz.toFixed(1) + '°' : '—';
  document.getElementById('valAlt').textContent  = inRange ? (theta_deg >= 0 ? '+' : '') + theta_deg.toFixed(1) + '°' : '—';
  document.getElementById('valDay').innerHTML    = dayHtml;
  document.getElementById('valTime').innerHTML   = timeHtml;
  document.getElementById('valDir').textContent  = inRange ? azimutToDir(displayAz) : '—';
  updateInfoReadout();
  _readoutFit();   // core.js: the grey day and time only where they fit

  _draw2dHoverSoon();   // render-2d.js: the kept picture and the crosshair, once per frame
});

container.addEventListener('mouseleave', () => {
  if (currentMode !== 'analyzer') return;   // Gallery never sets mouseX away from -1 to begin with
  if (splitActive) return;
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) { handleSkyDomeMouseLeave(); return; }
  if (typeof eclipseActive !== 'undefined' && eclipseActive) return;
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive) return;   // own pointerleave handler, render-nightsky.js
  mouseX = -1; mouseY = -1;
  document.getElementById('valAz').textContent  = '—';
  document.getElementById('valAlt').textContent  = '—';
  document.getElementById('valDay').textContent  = '—';
  document.getElementById('valTime').textContent = '—';
  document.getElementById('valDir').textContent  = '—';
  updateInfoReadout();   // no longer hovering - falls back to Custom date/sunTimeHours
  draw();
});

// ── Info readout (top bar): Az/Alt/Day/Time/Dir fallback + SSV10M/T ────────────────────────────
// Two things layered onto the same bar:
//
// 1. Az/Alt/Day/Time/Dir - while hovering, these already come from the cursor (mousemove handler
//    above) and are left alone here (changing the date/time doesn't move the cursor, so there's
//    nothing to reconcile with a live hover). While NOT hovering, if "Custom date" (showCustomArc)
//    is on, they instead read FORWARD from the selected date + the sunTimeHours slider
//    (_readoutFallbackSunPos, core.js) - the opposite direction of the hover path's pixelToAzEl()+
//    inverseSolar(), and independent of CHMI ("bez ohledu na výběr CHMI" - deliberately not gated
//    on showImgChmi/show3DCulmination). Day/Time show a single unambiguous date/time here (no
//    day1/day2 split - going forward from a real date there's nothing to disambiguate).
// 2. SSV10M (%) and T (°C) - two independently-hideable fields, shown only while "CHMI data"
//    (showImgChmi) is on in the plain Image sub-view (Gallery/3D Model/Sun Graph/Sky Dome never
//    touch this). SSV10M is visible whenever CHMI is (a precondition for turning CHMI on at all -
//    see setShowImgChmi()); T only if THIS image actually declares a temperature dataset
//    (currentChmiExtra.element === 'T', from filelist.json's chmi_extra). Value source, in order:
//     a. Hovering - same Az/Alt/day/hour as above, just resolved down to ONE real calendar day via
//        the H1/H2 generation-label rule (_chmiReadoutPreferredDoy, core.js) instead of showing
//        both day1/day2 like the Day field does.
//     b. Not hovering - Custom date + sunTimeHours, same source as the base five's own fallback.
//    Unlike the base five, BOTH Custom date AND Sun path (custom date) must be on (showCustomArc &&
//    show3DCulmination) - without an active custom date/time there's no well-defined point in time
//    to look CHMI up at, so both fields show '—' in that case (still visible, just idle).
function updateInfoReadout() {
  const inEclipse = typeof eclipseActive !== 'undefined' && eclipseActive;
  const inNightSky = typeof nightSkyActive !== 'undefined' && nightSkyActive;
  const inImageMode = currentMode === 'analyzer' && !theaterMode3D
    && !(typeof sunGraphActive !== 'undefined' && sunGraphActive)
    && !(typeof skyDomeActive !== 'undefined' && skyDomeActive)
    && !inEclipse
    && !inNightSky;

  // ── 1. Az/Alt/Day/Time/Dir fallback ─────────────────────────────────────────────────────────
  // Eclipse drives the same five top-bar fields itself (_eclipseUpdateReadout in
  // render-eclipse.js, called from drawEclipse() on every slider move/resize) - leave them alone
  // here rather than blanking them to '—', since this function gets called from plenty of places
  // that have nothing to do with Eclipse (e.g. the time-display-mode menu). Night Sky's own
  // pointermove/pointerleave listeners (render-nightsky.js) drive valAz/valAlt/valDir the same
  // way - same exclusion, same reason. Section 2 below still runs in both: inImageMode is false
  // there either way, which is exactly what hides SSV10M/T.
  // Sun Graph: its own Day/Time (cursor in the plot, or Custom date + Sun time; render-sungraph.js).
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) _sgUpdateReadout();
  else if (!inEclipse && !inNightSky && mouseX < 0) {
    if (inImageMode && showCustomArc) {
      const sp = _readoutFallbackSunPos();
      const displayAz = hemisphere >= 0 ? sp.az : (sp.az + 180) % 360;
      // Reproject through the selected time-display mode (True/Mean/Standard) - unambiguous here,
      // unlike the hover path in inverseSolar(), since the fallback source is a single real
      // calendar day (customMonth/customDay), not a symmetric day1/day2 pair. fmtSolarTime rounds
      // to the nearest minute, same formatter the slider label uses - keeps the two in exact sync.
      const shownHour = displayHour(sunTimeHours, dayOfYear(customMonth, customDay));
      document.getElementById('valAz').textContent   = displayAz.toFixed(1) + '°';
      document.getElementById('valAlt').textContent  = (sp.el >= 0 ? '+' : '') + sp.el.toFixed(1) + '°';
      document.getElementById('valDay').textContent  = MONTH_NAMES[customMonth - 1] + ' ' + customDay;
      document.getElementById('valTime').textContent = fmtSolarTime(shownHour);
      document.getElementById('valDir').textContent  = azimutToDir(displayAz);
    } else {
      document.getElementById('valAz').textContent   = '—';
      document.getElementById('valAlt').textContent  = '—';
      document.getElementById('valDay').textContent  = '—';
      document.getElementById('valTime').textContent = '—';
      document.getElementById('valDir').textContent  = '—';
    }
  }

  // ── 2. SSV10M/T ──────────────────────────────────────────────────────────────────────────────
  const ssvSep = document.getElementById('chmiSSVSep'), ssvGroup = document.getElementById('chmiSSVGroup');
  const tSep   = document.getElementById('chmiTSep'),   tGroup   = document.getElementById('chmiTGroup');
  if (!ssvGroup || !tGroup) return;

  const ssvVisible = inImageMode && !!showImgChmi;
  const tVisible = ssvVisible && typeof currentChmiExtra !== 'undefined' && currentChmiExtra && currentChmiExtra.element === 'T';
  ssvSep.style.display = ssvVisible ? '' : 'none';
  ssvGroup.style.display = ssvVisible ? '' : 'none';
  tSep.style.display = tVisible ? '' : 'none';
  tGroup.style.display = tVisible ? '' : 'none';
  if (!ssvVisible) return;

  const elSSV = document.getElementById('valSSV'), elT = document.getElementById('valT');
  if (!showCustomArc || !show3DCulmination) { elSSV.textContent = '—'; elT.textContent = '—'; elT.style.color = ''; return; }

  let trueHour, doy;
  if (mouseX >= 0) {
    const { beta_deg, theta_deg, azimut_world } = _calSegWith(_calSegHover.seg, () => pixelToAzEl(mouseX, mouseY));
    if (Math.abs(beta_deg) >= 180 || theta_deg < 0 || _calSegHover.gap) { elSSV.textContent = '—'; elT.textContent = '—'; elT.style.color = ''; return; }
    const sol = inverseSolar(azimut_world, theta_deg, effectiveLat());
    if (!sol) { elSSV.textContent = '—'; elT.textContent = '—'; elT.style.color = ''; return; }
    trueHour = sol.hourTrue;
    doy = _chmiReadoutPreferredDoy(sol.doy1, sol.doy2);
  } else {
    trueHour = sunTimeHours;
    doy = dayOfYear(customMonth, customDay);
  }

  const { ssv, t, tColor } = _chmiReadoutValuesAt(trueHour, doy);
  elSSV.textContent = ssv;
  elT.textContent = t;
  elT.style.color = tColor || '';
}

document.getElementById('chkSunArc').addEventListener('change', (e) => {
  showSunArc = e.target.checked; draw();
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) drawSkyDome();   // shared across all Sky Dome projections
  updateLineOpacityAvailability();
  updateAnalemmaSubrow();
});

// Analemma - sub-option of "Sun's paths" (chkSunArc), same show/hide-with-master pattern as the
// Custom date sub-row (updateCustomDateSubrow) just below: no space taken and not interactive
// while Sun's paths itself is off. showAnalemma's own state is untouched here - only the row's
// visibility - so turning Sun's paths back on later doesn't silently reactivate a curve the user
// deliberately left off, and doesn't reset one they'd left on either (draw()'s own showSunArc &&
// showAnalemma gate is what actually keeps the curve from rendering while Sun's paths is off).
function updateAnalemmaSubrow() {
  const row = document.getElementById('analemmaSubrow');
  if (!row) return;
  row.style.display = document.getElementById('chkSunArc').checked ? 'flex' : 'none';
}
updateAnalemmaSubrow();

document.getElementById('btnAnalemma').addEventListener('click', () => {
  showAnalemma = !showAnalemma;
  const btn = document.getElementById('btnAnalemma');
  btn.classList.toggle('on', showAnalemma);
  btn.setAttribute('aria-checked', String(showAnalemma));
  draw();
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) drawSkyDome();
});

document.getElementById('btnHeatmap').addEventListener('click', () => {
  showHeatmap = !showHeatmap;
  const btn = document.getElementById('btnHeatmap');
  if (showHeatmap) {
    btn.textContent = 'Hide Isolines';
    btn.classList.add('active');
  } else {
    btn.textContent = 'Show Isolines';
    btn.classList.remove('active');
  }
  draw();
});

document.getElementById('chkGrid').addEventListener('change', (e) => {
  showGrid = e.target.checked; draw();
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) drawSkyDome();   // Planetarium's own grid so far
  updateLineOpacityAvailability();
});
document.getElementById('chkLabels').addEventListener('change', (e) => {
  showLabels = e.target.checked; draw();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();   // line labels in the graph
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) drawSkyDome();      // already-enabled everywhere in Sky Dome
});
document.getElementById('chkHorizon').addEventListener('change', (e) => {
  showHorizon = e.target.checked; draw();
  updateLineOpacityAvailability();
});

// Calibration (yaw/pitch/roll/radius/horizon/scan width) changes the sun ray's "enters the can"
// interval that the Time slider is clamped to (§sunRayState/updateSunFill in render-3d.js) - so
// each handler below re-clamps and resyncs that slider via refreshSunTimeRange(), the same call
// the Custom date handler already makes. Without it, draw3D() still redraws the white boundary
// lines to the new geometry, but the slider thumb and sunTimeHours stay at their old, now
// possibly out-of-range value until the next manual drag - visibly desyncing thumb from markers.
// Sun Graph's own "enters the can" year-wide bands (_sgEnsureYearRuns) are cached on a key that
// includes yawDeg/pitchDeg/rollDeg/horizonMm/radius/scanWmm/LAT/hemisphere too - so any of these
// calibration changes needs to also nudge drawSunGraph() when that view is open, or its bands
// silently keep showing the pre-change geometry.
document.getElementById('rngYaw').addEventListener('input', (e) => {
  yawDeg = parseFloat(e.target.value);
  document.getElementById('lblYaw').textContent = (yawDeg >= 0 ? '+' : '') + yawDeg.toFixed(1) + '°';
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
});

document.getElementById('rngPitch').addEventListener('input', (e) => {
  pitchDeg = parseFloat(e.target.value);
  document.getElementById('lblPitch').textContent = (pitchDeg >= 0 ? '+' : '') + pitchDeg.toFixed(1) + '°';
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
});

document.getElementById('rngRoll').addEventListener('input', (e) => {
  rollDeg = parseFloat(e.target.value);
  document.getElementById('lblRoll').textContent = (rollDeg >= 0 ? '+' : '') + rollDeg.toFixed(1) + '°';
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
});

document.getElementById('rngHScale').addEventListener('input', (e) => {
  radius = parseFloat(e.target.value);
  hScale = radius / R;
  document.getElementById('lblHScale').textContent = radius.toFixed(1) + ' mm';
  refreshCalibLimits();   // radius must not drop below scanWmm/(2π); also syncs horizon
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
});

document.getElementById('rngHorizon').addEventListener('input', (e) => {
  const hLim = currentHalfHmm();   // pinhole must stay inside the can
  horizonMm = Math.max(-hLim, Math.min(hLim, parseFloat(e.target.value)));
  document.getElementById('rngHorizon').value = horizonMm;
  document.getElementById('lblHorizon').textContent = (horizonMm >= 0 ? '+' : '') + horizonMm.toFixed(1) + ' mm';
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
});

function doCalibReset() {
  // 1. Reset ALL global state first – no draw call until everything is in final state
  yawDeg = 0; pitchDeg = 0; rollDeg = 0; radius = 33; hScale = 1.0; horizonMm = 0;
  scanWmm = 178;
  _calSegClear();   // no calibration changes either (calib-segments.js)
  if (canvasLW > 0) scale = canvasLW / scanWmm;
  LAT = 50.0;
  hemisphere = 1;
  LONG = 15.0;
  lonHemisphere = 1;
  timeZoneHours = 1;

  // 2. Update ALL UI elements in one pass (sliders, labels, lat input, N/S buttons)
  document.getElementById('inpScanW').value = 178;
  document.getElementById('rngYaw').value      = 0;
  document.getElementById('rngPitch').value    = 0;
  document.getElementById('rngRoll').value     = 0;
  document.getElementById('rngHScale').value   = 33;
  document.getElementById('rngHorizon').value  = 0;
  document.getElementById('lblYaw').textContent     = '+0.0°';
  document.getElementById('lblPitch').textContent   = '+0.0°';
  document.getElementById('lblRoll').textContent    = '+0.0°';
  document.getElementById('lblHScale').textContent  = '33.0 mm';
  document.getElementById('lblHorizon').textContent = '+0.0 mm';
  _locFormatInput('inpLat', LAT);
  document.getElementById('btnN').disabled = false;
  document.getElementById('btnS').disabled = false;
  document.getElementById('btnN').className = 'ns-btn active';
  document.getElementById('btnS').className = 'ns-btn';
  _locFormatInput('inpLong', LONG);
  document.getElementById('btnE').className = 'ns-btn active';
  document.getElementById('btnW').className = 'ns-btn';
  document.getElementById('inpTimeZone').value = 1;
  document.getElementById('lblTimeZone').textContent = _fmtTimeZone(1);

  // 3. Single draw with ALL values in their final state
  updateScanH();
  refreshCalibLimits();
  _locHereStale();   // as any change of Location: the info line goes, the open globe's pin moves
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
}
document.getElementById('btnCalibReset').addEventListener('click', doCalibReset);

// ─── Preset import / export ───────────────────────────────────────────────
function setPresetButtonsEnabled(enabled) {
  const btnImp = document.getElementById('btnImportPreset');
  const btnExp = document.getElementById('btnExportPreset');
  btnImp.disabled = !enabled;
  btnExp.disabled = !enabled;
  btnImp.style.opacity = enabled ? '1' : '0.35';
  btnExp.style.opacity = enabled ? '1' : '0.35';
}

function exportPreset() {
  const preset = {
    yaw_deg:    yawDeg,
    pitch_deg:  pitchDeg,
    roll_deg:   rollDeg,
    horizon_mm: horizonMm,
    radius_mm:  radius,
    scan_w_mm:  scanWmm,
    latitude:   Math.round(LAT * 1e6) / 1e6,               // 1e-6° ~ 0.1 m, drops float noise
    hemisphere: hemisphere >= 0 ? 'N' : 'S',
    longitude:  Math.round(lonHemisphere * LONG * 1e6) / 1e6,
    time_zone:  timeZoneHours
  };
  // Calibration changes (calib-segments.js): the base values from the start of the exposure, then
  // the changes and period_default, whichever segment the sliders are on.
  const seg = _calSegExport();
  if (seg) {
    preset.yaw_deg = seg.base.yaw_deg; preset.pitch_deg = seg.base.pitch_deg; preset.roll_deg = seg.base.roll_deg;
    preset.horizon_mm = seg.base.horizon_mm; preset.radius_mm = seg.base.radius_mm;
    if (seg.periodDefault !== 1) preset.period_default = seg.periodDefault;
    preset.changes = seg.changes;
  }
  const impact = _impactOf(imgGalleryKey);   // the photo's impact mark (impact-mark.js), kept as it is
  if (impact) preset.impact = impact;
  const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'preset.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importPreset(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    let preset;
    try {
      preset = JSON.parse(e.target.result);
    } catch {
      alert('Invalid preset file – could not parse JSON.');
      return;
    }

    // Validate required fields and value ranges
    const checks = [
      typeof preset.yaw_deg    === 'number' && preset.yaw_deg    >= -180 && preset.yaw_deg    <= 180,
      typeof preset.pitch_deg  === 'number' && preset.pitch_deg  >= -90  && preset.pitch_deg  <= 90,
      typeof preset.roll_deg   === 'number' && preset.roll_deg   >= -90  && preset.roll_deg   <= 90,
      typeof preset.horizon_mm === 'number' && preset.horizon_mm >= -50  && preset.horizon_mm <= 50,
      typeof preset.radius_mm  === 'number' && preset.radius_mm  >= 10  && preset.radius_mm  <= 80,
      typeof preset.latitude   === 'number' && preset.latitude   >= 0   && preset.latitude   <= 90,
      preset.hemisphere === 'N' || preset.hemisphere === 'S',
      // longitude / time_zone are optional (older presets predate them) - only range-checked if present
      preset.longitude  === undefined || (typeof preset.longitude === 'number' && preset.longitude >= -180 && preset.longitude <= 180),
      preset.time_zone  === undefined || (typeof preset.time_zone === 'number' && preset.time_zone >= -12  && preset.time_zone <= 14)
    ];
    if (checks.some(c => !c)) {
      alert('Invalid preset file – values out of range or missing fields.');
      return;
    }

    // Apply calibration
    yawDeg    = preset.yaw_deg;
    pitchDeg  = preset.pitch_deg;
    rollDeg   = preset.roll_deg;
    horizonMm = preset.horizon_mm;
    radius     = preset.radius_mm;
    hScale     = radius / R;
    applyScanW(preset.scan_w_mm ?? 178);
    document.getElementById('rngYaw').value   = yawDeg;
    document.getElementById('rngPitch').value   = pitchDeg;
    document.getElementById('rngRoll').value = rollDeg;
    document.getElementById('rngHorizon').value = horizonMm;
    document.getElementById('rngHScale').value     = radius;
    document.getElementById('lblYaw').textContent   = (yawDeg   >= 0 ? '+' : '') + yawDeg.toFixed(1)   + '°';
    document.getElementById('lblPitch').textContent   = (pitchDeg   >= 0 ? '+' : '') + pitchDeg.toFixed(1)   + '°';
    document.getElementById('lblRoll').textContent = (rollDeg >= 0 ? '+' : '') + rollDeg.toFixed(1) + '°';
    document.getElementById('lblHorizon').textContent = (horizonMm >= 0 ? '+' : '') + horizonMm.toFixed(1) + ' mm';
    document.getElementById('lblHScale').textContent     = radius.toFixed(1) + ' mm';

    // Apply location
    applyLat(preset.latitude);
    hemisphere = preset.hemisphere === 'S' ? -1 : 1;
    document.getElementById('btnN').className = hemisphere >= 0 ? 'ns-btn active'   : 'ns-btn';
    document.getElementById('btnS').className = hemisphere <  0 ? 'ns-btn active-s' : 'ns-btn';

    const lon = preset.longitude ?? 15;
    lonHemisphere = lon < 0 ? -1 : 1;
    applyLong(Math.abs(lon));
    document.getElementById('btnE').className = lonHemisphere >= 0 ? 'ns-btn active'   : 'ns-btn';
    document.getElementById('btnW').className = lonHemisphere <  0 ? 'ns-btn active-s' : 'ns-btn';
    applyTimeZone(preset.time_zone ?? 1);

    _calSegInit(preset, imgGalleryKey);   // changes / period_default of the imported preset, if any
    refreshCalibLimits();
    draw(); draw3D();
  };
  reader.readAsText(file);
}

document.getElementById('btnExportPreset').addEventListener('click', exportPreset);

document.getElementById('btnImportPreset').addEventListener('click', () => {
  document.getElementById('presetFileInput').click();
});

document.getElementById('presetFileInput').addEventListener('change', (e) => {
  if (e.target.files[0]) importPreset(e.target.files[0]);
  e.target.value = ''; // reset so same file can be re-imported
});

// Prepare L2 and Auto-calibration: a companion page in a new tab, with the current Gallery image's
// L1 preloaded through ?gen=&image= (the page fetches img/GEN-X_Y_L1.jpg itself). A scan loaded by
// hand has no project file to point at, so the page then opens empty.
function _openImageTool(page) {
  const m = /^GEN-(\d+)_(\d+)$/.exec(imgGalleryKey || '');
  window.open(m ? `${page}?gen=${m[1]}&image=${m[2]}` : page, '_blank', 'noopener');
}
document.getElementById('btnPrepareL2').addEventListener('click', () => _openImageTool('warp_tool.html'));
document.getElementById('btnAutoCal').addEventListener('click', () => _openImageTool('autocal_tool.html'));

// ─── Location display format (DEC/DM) ──────────────────────────────────────
// Originally an Eclipse-only refinement (js/render-eclipse.js, build 34_1-35_1) - promoted to a
// shared, app-wide setting (build 36_1, user's own request) so Analyzer's #inpLat/#inpLong get
// the same masked-text input, 2 dp decimal precision (was 1 dp plain), whole-degree arrow
// stepping, and DEC/DM toggle that Eclipse mode already had. No more eclipseActive branching -
// #inpLat/#inpLong behave identically regardless of which mode is showing them.
let _locFormat = 'dec';   // 'dec' | 'dm'
// The ◀/▶ Location arrow buttons always land on the next whole degree in the direction pressed,
// rather than nudging by the fields' own display precision - same idea as a keyboard's
// up/down arrow taking one full step at a time. From a fractional value this is just "round to
// the next whole degree that way" (e.g. 42.37 -> 43 going up, -> 42 going down); from an already-
// whole value floor/ceil no-op onto the same number, so the +/-1 below is what actually advances
// it - one formula covers both cases without an explicit "is it whole" check.
function _locArrowStep(val, dir) {
  return dir > 0 ? Math.floor(val) + 1 : Math.ceil(val) - 1;
}
// Renders an already-rounded/clamped decimal-degree value (applyLat/applyLong's own job) into the
// given <input> in whichever format is active. Both formats use a free-text input (not a native
// type="number") so the "." (DEC) or "°"/"'" (DM) can be made fixed, non-deletable characters the
// same way - see the masking block below.
function _locFormatInput(inputId, deg) {
  const el = document.getElementById(inputId);
  if (!el) return;
  el.type = 'text';
  if (_locFormat === 'dm') {
    const d = Math.floor(deg);
    let m = Math.round((deg - d) * 60);
    // A rounded 60' carries into the next whole degree (e.g. 42.999...deg -> "43°00'", not "42°60'").
    const carry = m >= 60;
    el.value = (carry ? d + 1 : d) + '°' + String(carry ? 0 : m).padStart(2, '0') + "'";
  } else {
    el.value = deg.toFixed(2);
  }
}

// ── Coordinate input masking: the . / ° / ' punctuation is a fixed, non-deletable part of the
// display format above - the user can freely edit the digit runs around it, but typing or
// deleting can never touch the separator itself, which is what keeps free input restricted to
// plain digits.
const LOC_FIXED_CHARS = ['.', '°', "'"];
function _locSelectionHasFixedChar(el) {
  if (el.selectionStart === el.selectionEnd) return false;
  return [...el.value.slice(el.selectionStart, el.selectionEnd)].some((c) => LOC_FIXED_CHARS.includes(c));
}
function _locInputKeydown(e) {
  if (e.ctrlKey || e.metaKey) return;   // let copy/select-all/etc. shortcuts through untouched
  const el = e.target;
  const navKeys = ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab', 'Enter', 'Escape'];
  if (navKeys.includes(e.key)) return;

  // Up/Down steps the field by a whole degree, same _locArrowStep() rounding as the ◀/▶ Location
  // buttons below - one shared stepping convention regardless of which control the user reaches for.
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    const dir = e.key === 'ArrowUp' ? 1 : -1;
    if (el.id === 'inpLat') applyLat(_locArrowStep(LAT, dir));
    else if (el.id === 'inpLong') applyLong(_locArrowStep(LONG, dir));
    return;
  }

  if (e.key === 'Backspace' || e.key === 'Delete') {
    if (_locSelectionHasFixedChar(el)) { e.preventDefault(); return; }
    const pos = e.key === 'Backspace' ? el.selectionStart - 1 : el.selectionStart;
    if (pos >= 0 && pos < el.value.length && LOC_FIXED_CHARS.includes(el.value[pos])) {
      // Skip over the fixed character instead of deleting it - a second press then reaches the digit beyond it.
      e.preventDefault();
      const newPos = e.key === 'Backspace' ? pos : pos + 1;
      el.setSelectionRange(newPos, newPos);
    }
    return;
  }
  if (e.key.length === 1) {   // any single printable character - digits are the only ones let through
    if (_locSelectionHasFixedChar(el)) { e.preventDefault(); return; }
    if (!/[0-9]/.test(e.key)) e.preventDefault();
  }
}
document.getElementById('inpLat').addEventListener('keydown', _locInputKeydown);
document.getElementById('inpLong').addEventListener('keydown', _locInputKeydown);
// Pasted text could freely inject non-digit junk or overwrite a fixed separator - simplest safe
// behaviour is to just block it rather than trying to sanitise+splice arbitrary pasted content.
function _locInputPaste(e) { e.preventDefault(); }
document.getElementById('inpLat').addEventListener('paste', _locInputPaste);
document.getElementById('inpLong').addEventListener('paste', _locInputPaste);
// Parses whatever the user actually typed into #inpLat/#inpLong back into plain decimal degrees -
// only meaningful in DM mode (DEC mode's text is already just digits + one fixed "."). Lenient
// about the exact separators typed: "42°48'", "42 48", "42:48" and a bare "42.8" are all accepted.
function _locParseInput(text) {
  if (_locFormat !== 'dm') return NaN;
  const m = String(text).trim().match(/^(\d+(?:\.\d+)?)\s*[°:\s]?\s*(\d+(?:\.\d+)?)?\s*['′]?\s*$/);
  if (!m) return NaN;
  const deg = parseFloat(m[1]);
  const min = m[2] !== undefined ? parseFloat(m[2]) : 0;
  return deg + min / 60;
}
function _locParseValue(raw) {
  const v = _locParseInput(raw);
  return isNaN(v) ? (parseFloat(raw) || 0) : v;
}
function _setLocFormat(fmt) {
  _locFormat = fmt;
  document.getElementById('btnLocDec').className = 'ns-btn' + (fmt === 'dec' ? ' active' : '');
  document.getElementById('btnLocDM').className = 'ns-btn' + (fmt === 'dm' ? ' active' : '');
  _locFormatInput('inpLat', LAT);
  _locFormatInput('inpLong', LONG);
}
document.getElementById('btnLocDec').addEventListener('click', () => _setLocFormat('dec'));
document.getElementById('btnLocDM').addEventListener('click', () => _setLocFormat('dm'));
// Applies the masked format to the two fields' own initial HTML values (plain type="number",
// 1 dp) right away, so the very first paint already matches every later reformat instead of
// briefly showing the old unmasked style until the first edit/mode-switch triggers one.
_locFormatInput('inpLat', LAT);
_locFormatInput('inpLong', LONG);

// ─── Latitude control ──────────────────────────────────────────────────────
// LAT/LONG keep full precision (e.g. a SET HERE device position); only the fields round them, to
// the active format (_locFormatInput: 0.01° or 1'). Typed values are committed via _locCommit.
function applyLat(val) {
  LAT = Math.max(0, Math.min(90, val));
  _locFormatInput('inpLat', LAT);
  _locHereStale();

  const atEquator = LAT === 0;
  document.getElementById('btnN').disabled = atEquator;
  document.getElementById('btnS').disabled = atEquator;
  if (atEquator) {
    hemisphere = 1;
    document.getElementById('btnN').className = 'ns-btn active';
    document.getElementById('btnS').className = 'ns-btn';
  }
  if (show3DCulmination) refreshSunTimeRange();   // LAT/hemisphere shifts the "enters the can" interval too
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshForLocationChange === 'function') _eclipseRefreshForLocationChange();   // LAT/hemisphere shifts the whole eclipse geometry - recompute from scratch
  // Night Sky's own time-strip gradient (day/dusk/night, _nightSkyBuildTimeStripFill) is a function
  // of Sun ALTITUDE at this LAT/LONG (_nightSkySunAlt), not just of the canvas star positions
  // drawNightSky() alone redraws - a bare drawNightSky() here left the strip showing dusk/night bands
  // computed for whatever location was active when it was last built, silently stale after a Location
  // change (found via the user's own report that dusk didn't line up with the strip's own colours;
  // confirmed by moving LAT to a very different value and finding the strip's background genuinely
  // unchanged). _nightSkySyncControls() is applyTimeZone()'s own fix for the exact same class of
  // problem (see its own comment below) - rebuilds the strip AND the hour scale, then redraws.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
}

// Commits a typed Location value. The field shows the value rounded while LAT/LONG keep full
// precision, so text that still reads as the current value (focus + blur, Enter without editing)
// leaves the precise value alone instead of replacing it with its own rounded display.
function _locCommit(inputId, cur, apply) {
  const el = document.getElementById(inputId), typed = el.value;
  _locFormatInput(inputId, cur);
  if (typed !== el.value) apply(_locParseValue(typed));
}
document.getElementById('inpLat').addEventListener('change', () => _locCommit('inpLat', LAT, applyLat));
document.getElementById('inpLat').addEventListener('blur', () => _locCommit('inpLat', LAT, applyLat));
document.getElementById('inpLat').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') _locCommit('inpLat', LAT, applyLat);
});
document.getElementById('btnLatDec').addEventListener('click', () => {
  applyLat(_locArrowStep(LAT, -1));
});
document.getElementById('btnLatInc').addEventListener('click', () => {
  applyLat(_locArrowStep(LAT, 1));
});
document.getElementById('btnN').addEventListener('click', () => {
  if (LAT === 0) return;
  hemisphere = 1;
  _locHereStale();
  document.getElementById('btnN').className = 'ns-btn active';
  document.getElementById('btnS').className = 'ns-btn';
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshForLocationChange === 'function') _eclipseRefreshForLocationChange();
  // Hemisphere flip changes Sun altitude at every hour just like a LAT change does - same
  // stale-time-strip fix as applyLat() above, same reasoning.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
});
document.getElementById('btnS').addEventListener('click', () => {
  if (LAT === 0) return;
  hemisphere = -1;
  _locHereStale();
  document.getElementById('btnN').className = 'ns-btn';
  document.getElementById('btnS').className = 'ns-btn active-s';
  if (show3DCulmination) refreshSunTimeRange();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshForLocationChange === 'function') _eclipseRefreshForLocationChange();
  // Same stale-time-strip fix as applyLat()/btnN above.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
});

// ─── Longitude control ──────────────────────────────────────────────────────
// Mirrors latitude exactly: UI edits a 0-180 magnitude + E/W state (lonHemisphere); only the
// signed combination (lonHemisphere * LONG) ever gets serialized to presets.json.
function applyLong(val) {
  LONG = Math.max(0, Math.min(180, val));
  _locFormatInput('inpLong', LONG);
  _locHereStale();
  // LONG doesn't move the "enters the can" interval (sunRayState/sunDayRange are longitude-
  // independent), only the displayed time-of-day text (standard/mean mode) - so just resync the
  // slider's own labels, no need to re-clamp sunTimeHours or rebuild its track fill.
  if (show3DCulmination) syncSunTimeUI();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshForLocationChange === 'function') _eclipseRefreshForLocationChange();   // longitude shifts the whole eclipse geometry - recompute from scratch
  // Longitude shifts the UT-to-mean-solar-hour offset the strip's gradient is built from
  // (_nightSkySunAlt) just as much as LAT/hemisphere do - same stale-time-strip fix as
  // applyLat() above.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
}

document.getElementById('inpLong').addEventListener('change', () => _locCommit('inpLong', LONG, applyLong));
document.getElementById('inpLong').addEventListener('blur', () => _locCommit('inpLong', LONG, applyLong));
document.getElementById('inpLong').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') _locCommit('inpLong', LONG, applyLong);
});
document.getElementById('btnLongDec').addEventListener('click', () => {
  applyLong(_locArrowStep(LONG, -1));
});
document.getElementById('btnLongInc').addEventListener('click', () => {
  applyLong(_locArrowStep(LONG, 1));
});
document.getElementById('btnE').addEventListener('click', () => {
  lonHemisphere = 1;
  document.getElementById('btnE').className = 'ns-btn active';
  _locHereStale();
  document.getElementById('btnW').className = 'ns-btn';
  if (show3DCulmination) syncSunTimeUI();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshForLocationChange === 'function') _eclipseRefreshForLocationChange();
  // Same stale-time-strip fix as applyLat()/applyLong() above.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
});
document.getElementById('btnW').addEventListener('click', () => {
  lonHemisphere = -1;
  document.getElementById('btnE').className = 'ns-btn';
  _locHereStale();
  document.getElementById('btnW').className = 'ns-btn active-s';
  if (show3DCulmination) syncSunTimeUI();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshForLocationChange === 'function') _eclipseRefreshForLocationChange();
  // Same stale-time-strip fix as applyLat()/applyLong() above.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
});

// ─── Time zone offset control ───────────────────────────────────────────────
function _fmtTimeZone(h) {
  const sign = h < 0 ? '−' : '+';
  const abs = Math.abs(h);
  const hh = Math.floor(abs), mm = Math.round((abs - hh) * 60);
  return sign + hh + ':' + String(mm).padStart(2, '0');
}
function applyTimeZone(val) {
  timeZoneHours = Math.round(Math.max(-12, Math.min(14, val)) * 4) / 4;   // snap to 15-min steps
  document.getElementById('inpTimeZone').value = timeZoneHours;
  document.getElementById('lblTimeZone').textContent = _fmtTimeZone(timeZoneHours);
  // Same reasoning as applyLong(): affects only the displayed standard-time text, not geometry.
  if (show3DCulmination) syncSunTimeUI();
  draw(); draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  // Unlike LAT/LONG, the timezone offset doesn't change the eclipse geometry itself (contact
  // times in Besselian t-space stay put) - but it DOES change every displayed clock reading
  // ("UTC+N"), both in the top readout and the left panel's circumstance table, so those still
  // need a redraw - just a lighter one than enterEclipse()'s full recompute+slider-reset.
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof _eclipseRefreshDisplay === 'function') _eclipseRefreshDisplay();
  // Night Sky's own time strip/label show LOCAL time alongside UTC (_nightSkyLocalHour,
  // render-nightsky.js) - the one place its otherwise-strictly-UTC state reads timeZoneHours at
  // all, display-only, never fed back into the actual astronomy.
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof _nightSkySyncControls === 'function') _nightSkySyncControls();
}

document.getElementById('inpTimeZone').addEventListener('change', (e) => {
  applyTimeZone(parseFloat(e.target.value) || 0);
});
document.getElementById('inpTimeZone').addEventListener('blur', (e) => {
  applyTimeZone(parseFloat(e.target.value) || 0);
});
document.getElementById('inpTimeZone').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') applyTimeZone(parseFloat(e.target.value) || 0);
});
document.getElementById('btnTimeZoneDec').addEventListener('click', () => {
  applyTimeZone(timeZoneHours - 0.25);
});
document.getElementById('btnTimeZoneInc').addEventListener('click', () => {
  applyTimeZone(timeZoneHours + 0.25);
});

// ─── SET HERE: Location from the device, else from the IP address ───────────
// Asks the browser for the device position first (Wi-Fi/GPS, typically tens of metres; needs the
// user's permission and a secure context - https or localhost, so not over a LAN IP like
// http://192.168.x.x). If that is refused, unavailable or times out, falls back to an IP address
// lookup: no permission prompt, but only city level (often the provider's location, off by tens of
// km) and the IP goes to a third-party service. Runs only on click, never on load, so the
// browser doesn't prompt for location the moment the page opens. #locHereInfo reports what was set
// and from what; any later change to Location clears it (_locHereStale), as it no longer applies.
// The Time zone follows the new Location (_tzFollowLocation, tz-lookup.js), its zone added to the
// info line.
const LOC_IP_SERVICES = [
  { url: 'https://ipapi.co/json/',
    parse: j => ({ lat: +j.latitude, lon: +j.longitude, place: [j.city, j.country_name].filter(Boolean).join(', ') }) },
  { url: 'https://get.geojs.io/v1/ip/geo.json',
    parse: j => ({ lat: +j.latitude, lon: +j.longitude, place: [j.city, j.country].filter(Boolean).join(', ') }) },
];
const LOC_DEVICE_TIMEOUT_MS = 10000, LOC_IP_TIMEOUT_MS = 6000;
var _locHereApplying = false;   // var: applyLat/applyLong can run before this line during load
function _locHereInfo(text, isErr) {
  const el = document.getElementById('locHereInfo');
  el.textContent = text;
  el.classList.toggle('err', !!isErr);
  el.hidden = !text;
}
// Also every Location change's hook for the open globe window (render-locpick.js): its pin moves.
function _locHereStale() {
  if (!_locHereApplying) _locHereInfo('');
  if (typeof _locPick !== 'undefined' && _locPick.open) _locPickRequest();
}
// Signed degrees -> hemisphere state + the normal applyLat/applyLong path (same as the Eclipse
// "Find the greatest point" button), so clamping, step rounding and redraws all happen as usual.
function _locHereApply(lat, lon) {
  _locHereApplying = true;
  hemisphere = lat < 0 ? -1 : 1;
  lonHemisphere = lon < 0 ? -1 : 1;
  document.getElementById('btnN').className = hemisphere > 0 ? 'ns-btn active' : 'ns-btn';
  document.getElementById('btnS').className = hemisphere > 0 ? 'ns-btn' : 'ns-btn active-s';
  document.getElementById('btnE').className = lonHemisphere > 0 ? 'ns-btn active' : 'ns-btn';
  document.getElementById('btnW').className = lonHemisphere > 0 ? 'ns-btn' : 'ns-btn active-s';
  applyLat(Math.abs(lat));
  applyLong(Math.abs(lon));
  _locHereApplying = false;
}
// The Location as now shown in the fields, e.g. "49.20° N, 16.60° E" or "49°12' N, 16°36' E".
function _locHereShown() {
  const deg = _locFormat === 'dm' ? '' : '°';
  return document.getElementById('inpLat').value + deg + ' ' + (hemisphere > 0 ? 'N' : 'S') + ', ' +
    document.getElementById('inpLong').value + deg + ' ' + (lonHemisphere > 0 ? 'E' : 'W');
}
// Resolves {lat, lon, acc} or rejects with a short reason for the info line.
function _locHereDevice() {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) { reject('needs https'); return; }
    if (!navigator.geolocation) { reject('not supported'); return; }
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }),
      e => reject(e.code === 1 ? 'not allowed' : e.code === 3 ? 'timed out' : 'unavailable'),
      { enableHighAccuracy: false, timeout: LOC_DEVICE_TIMEOUT_MS, maximumAge: 5 * 60 * 1000 });
  });
}
async function _locHereIP() {
  for (const svc of LOC_IP_SERVICES) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), LOC_IP_TIMEOUT_MS);
    try {
      const res = await fetch(svc.url, { signal: ctl.signal, cache: 'no-store' });
      if (!res.ok) continue;
      const r = svc.parse(await res.json());
      if (isFinite(r.lat) && isFinite(r.lon) && (r.lat || r.lon)) return r;
    } catch (e) { /* next service */ } finally { clearTimeout(timer); }
  }
  return null;
}
document.getElementById('btnLocSetHere').addEventListener('click', async () => {
  const btn = document.getElementById('btnLocSetHere');
  btn.disabled = true;
  _locHereInfo('Locating…');
  try {
    let why;
    try {
      const d = await _locHereDevice();
      _locHereApply(d.lat, d.lon);
      const acc = d.acc >= 1000 ? `±${(d.acc / 1000).toFixed(1)} km` : `±${Math.round(d.acc)} m`;
      const text = `Set to ${_locHereShown()} from this device's location (${acc}).`;
      _locHereInfo(text);
      _tzFollowLocation(d.lat, d.lon, text);   // tz-lookup.js
      return;
    } catch (reason) { why = reason; }
    _locHereInfo(`Device location ${why}, trying the IP address…`);
    const ip = await _locHereIP();
    if (!ip) { _locHereInfo(`Location not set: device location ${why}, IP address lookup failed.`, true); return; }
    _locHereApply(ip.lat, ip.lon);
    const text = `Set to ${_locHereShown()} from the IP address${ip.place ? ' (' + ip.place + ')' : ''}, ` +
      `approximate, city level at best. Device location ${why}.`;
    _locHereInfo(text);
    _tzFollowLocation(ip.lat, ip.lon, text);
  } finally {
    btn.disabled = false;
  }
});

// ─── Dimension limits (validation: scan width ⇄ radius ⇄ horizon) ───────────
const TWO_PI = 2 * Math.PI;

// Half paper height [mm] from the current scan aspect ratio (same as draw3D)
function currentHalfHmm() {
  return canvas.width > 0
    ? scanWmm * canvas.height / canvas.width / 2
    : scanWmm * PAPER_H / PAPER_W / 2;
}

// Syncs the limits of all three calibration controls and clamps the current values.
//  • scan width ≤ circumference (2π·r)  → paper wrap does not exceed 360°
//  • radius     ≥ scanWmm/(2π)          → the same constraint from the other side
//  • |horizon|  ≤ half-height           → pinhole stays inside the can
function refreshCalibLimits() {
  const inpW = document.getElementById('inpScanW');
  const rngR = document.getElementById('rngHScale');
  const rngH = document.getElementById('rngHorizon');

  // 1) radius vs. scan width (handled first – this prevents unwanted paper shortening
  //    when shrinking the radius; the radius stops at its minimum instead)
  const rMin = Math.max(15, Math.ceil(scanWmm / TWO_PI * 2) / 2);
  if (rngR) rngR.min = rMin;
  if (radius < rMin) {
    radius = rMin; hScale = radius / R;
    if (rngR) rngR.value = radius;
    const l = document.getElementById('lblHScale');
    if (l) l.textContent = radius.toFixed(1) + ' mm';
  }

  // 2) scan width vs. circumference (after the radius step wMax ≥ scanWmm, so the
  //    scan width is shortened only if it was directly raised above the circumference in applyScanW)
  const wMax = Math.min(300, Math.floor(TWO_PI * radius));
  if (inpW) inpW.max = wMax;
  if (scanWmm > wMax) {
    scanWmm = wMax;
    if (inpW) inpW.value = scanWmm;
    if (canvasLW > 0) scale = canvasLW / scanWmm;
    updateScanH();
  }

  // 3) horizon vs. half paper height
  const hLim = Math.max(0, Math.floor(currentHalfHmm() * 2) / 2);
  if (rngH) { rngH.min = -hLim; rngH.max = hLim; }
  if (horizonMm >  hLim) horizonMm =  hLim;
  if (horizonMm < -hLim) horizonMm = -hLim;
  if (rngH) rngH.value = horizonMm;
  const lh = document.getElementById('lblHorizon');
  if (lh) lh.textContent = (horizonMm >= 0 ? '+' : '') + horizonMm.toFixed(1) + ' mm';
}

// ─── Scan width control ───────────────────────────────────────────────────
function applyScanW(val) {
  scanWmm = Math.round(Math.max(80, Math.min(300, val)));
  // limit: paper does not exceed the can circumference (max 360° wrap)
  scanWmm = Math.min(scanWmm, Math.floor(TWO_PI * radius));
  document.getElementById('inpScanW').value = scanWmm;
  updateScanH();
  refreshCalibLimits();   // recomputes the radius minimum and the horizon range
  if (show3DCulmination) refreshSunTimeRange();   // re-clamp Time slider to the new entering interval
  if (canvasLW > 0) {
    scale = canvasLW / scanWmm;
    draw(); draw3D();
  }
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
}
document.getElementById('inpScanW').addEventListener('change', (e) => {
  applyScanW(parseInt(e.target.value) || 178);
});
document.getElementById('inpScanW').addEventListener('blur', (e) => {
  applyScanW(parseInt(e.target.value) || 178);
});
document.getElementById('inpScanW').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') applyScanW(parseInt(e.target.value) || 178);
});
document.getElementById('btnScanWDec').addEventListener('click', () => applyScanW(scanWmm - 1));
document.getElementById('btnScanWInc').addEventListener('click', () => applyScanW(scanWmm + 1));

function loadImage(file) {
  imgGalleryKey      = null;   // an uploaded scan, not a Gallery image
  _calSegClear();              // its calibration changes belonged to the Gallery image
  currentExposure    = null;   // uploaded image has no filelist metadata → no exposure overlay
  setSolarLeapLayout(false);   // no exposure → the plain 365-day layout (core.js)
  updateSolarYearField();      // the Year field is the user's own again
  currentChmi        = null;   // ditto for the CHMI sunshine overlay
  currentChmiExtra   = null;   // ditto for any per-image extra dataset (chmi_extra)
  chmiActiveElement  = null;   // back to SSV10M - the extra-element switch has nothing to show now
  currentHalf        = null;   // ditto for the Sun Graph legend corner
  updateChmiLegendAvailability();
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    // Normalise: longer side = 1280 px
    let w, h;
    if (img.width >= img.height) {
      w = IMG_W;
      h = Math.round(img.height * IMG_W / img.width);
    } else {
      h = IMG_W;
      w = Math.round(img.width * IMG_W / img.height);
    }

    createImageBitmap(img, { resizeWidth: w, resizeHeight: h })
      .then(bm => {
        imgBitmap = bm;
        document.getElementById('uploadZone').classList.add('hidden');
        document.getElementById('canvasContainer').classList.remove('hidden');
        setPresetButtonsEnabled(true);
        // Let layout settle then resize
        requestAnimationFrame(() => resizeCanvas());
        URL.revokeObjectURL(url);
      });
  };
  img.src = url;
}

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');

uploadZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadImage(e.target.files[0]);
});
uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.style.borderColor = 'var(--accent)'; });
uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor = 'var(--border)'; });
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.style.borderColor = 'var(--border)';
  if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]);
});

document.getElementById('btnReset').addEventListener('click', () => {
  imgBitmap = null;
  imgGalleryKey = null;
  mouseX = -1; mouseY = -1;
  document.getElementById('uploadZone').classList.remove('hidden');
  document.getElementById('canvasContainer').classList.add('hidden');
  setPresetButtonsEnabled(false);
  fileInput.value = '';
  doCalibReset();
});

function resizeCanvas() {
  if (!imgBitmap) return;
  const container = document.getElementById('canvasContainer');
  const cw = container.clientWidth;
  const ch = container.clientHeight;
  const imgRatio = imgBitmap.width / imgBitmap.height;
  const conRatio = cw / ch;
  let w, h;
  if (imgRatio > conRatio) { w = cw; h = Math.round(cw / imgRatio); }
  else { h = ch; w = Math.round(ch * imgRatio); }
  if (!(w > 0 && h > 0)) return;   // no size (not shown): the observer below calls again once it has one
  setupCanvas(w, h);
  draw();
}

// turning a phone: once, when the size has settled (_rszDefer, index.html)
new ResizeObserver(function ro() { if (window._rszDefer && _rszDefer(ro)) return; if (imgBitmap) resizeCanvas(); })
  .observe(document.getElementById('canvasContainer'));

// ─── Custom arc ────────────────────────────────────────────────────────────
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
let customMonth = 7; // 1-based, default July
let customDay = 20;
let showCustomArc = true;        // Custom date on by default (Gallery + Analyzer)
let show3DCulmination = true;    // Sun path (custom date) on by default (Analyzer)
let show3DCladding    = true;  // cylinder cladding – on by default
let _wavePhase        = 0;     // ms timestamp driving the hourly-arrow "Mexican wave"
let sunWaveRAF        = null;  // requestAnimationFrame handle for the wave loop
let sunTimeHours      = 12;    // current solar time of the animated sun ray (default = noon)
let sunAnimActive     = false; // day animation playing?
let sunAnimStart      = null;  // ms timestamp captured on the first frame after Play
let sunAnimOffset     = 0;     // seconds into the cycle to resume from (Play continues from Stop)
let _sunEnterT0       = 12;    // solar time when the ray starts entering the can (slider boundary)
let _sunEnterT1       = 12;    // solar time when the ray stops entering the can
const SUN_RATE_HPS    = 0.5;   // animation speed: hours of solar time per real second

function updateDateLabels() {
  renderDateWheels();
}

// Step helpers – same wrapping behaviour as the old ◀/▶ buttons
function stepCustomMonth(dir) {
  customMonth = dir > 0 ? (customMonth < 12 ? customMonth + 1 : 1)
                        : (customMonth > 1  ? customMonth - 1 : 12);
  customDay = Math.min(customDay, solarMonthDays()[customMonth - 1]);
}
function stepCustomDay(dir) {
  if (dir > 0) {
    if (customDay < solarMonthDays()[customMonth - 1]) customDay++;
    else { customMonth = customMonth < 12 ? customMonth + 1 : 1; customDay = 1; }
  } else {
    if (customDay > 1) customDay--;
    else { customMonth = customMonth > 1 ? customMonth - 1 : 12; customDay = solarMonthDays()[customMonth - 1]; }
  }
}
// Year field (core.js solarYear) under the Custom date wheels. While the shown image has exposure
// dates, the year comes from them (solarYearForDoy) - the field then displays the Custom date's own
// year from the exposure, disabled, with a tooltip saying so; otherwise it edits solarYear.
function updateSolarYearField() {
  const row = document.getElementById('solarYearRow'), inp = document.getElementById('inpSolarYear');
  if (!row || !inp) return;
  const fromExp = !!(currentExposure && currentExposure.startYear);
  row.classList.toggle('from-exposure', fromExp);
  inp.value = solarYearForDoy(dayOfYear(customMonth, customDay));
  row.title = fromExp
    ? 'Year from the exposure dates of the selected image'
    : 'Calendar year for the Sun (Custom date, Sun Graph, Sky Dome, 3D Model)';
}
function applySolarYear(val) {
  const y = Math.round(val);
  if (!Number.isFinite(y)) { updateSolarYearField(); return; }
  solarYear = Math.max(1, Math.min(9999, y));
  updateSolarYearField();
  commitCustomDate();
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof drawSkyDome === 'function') drawSkyDome();
}
document.getElementById('inpSolarYear').addEventListener('change', (e) => applySolarYear(parseFloat(e.target.value)));
document.getElementById('inpSolarYear').addEventListener('keydown', (e) => { if (e.key === 'Enter') applySolarYear(parseFloat(e.target.value)); });
document.getElementById('btnSolarYearDec').addEventListener('click', () => applySolarYear(solarYear - 1));
document.getElementById('btnSolarYearInc').addEventListener('click', () => applySolarYear(solarYear + 1));

function commitCustomDate() {
  updateSolarYearField();   // an exposure crossing New Year gives the date its own year
  updateDateLabels(); if (show3DCulmination) refreshSunTimeRange(); draw(); if (show3DCulmination) draw3D(); if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  updateInfoReadout();   // new date changes both the hover-path day and the fallback day alike
}

// Day value `off` steps away from the current date, without mutating state
// (month-boundary wrapping matches stepCustomDay)
function customDayAt(off) {
  let m = customMonth, d = customDay;
  while (off > 0) { if (d < solarMonthDays()[m - 1]) d++; else { m = m < 12 ? m + 1 : 1; d = 1; } off--; }
  while (off < 0) { if (d > 1) d--; else { m = m > 1 ? m - 1 : 12; d = solarMonthDays()[m - 1]; } off++; }
  return d;
}

// iOS-style horizontal picker: current value centred, grey neighbours on both
// sides. Drag (touch or mouse) scrolls with live snapping; tapping a side
// value jumps to it; mouse wheel steps by one. Generic (not date-specific) -
// also drives the Analyzer sub-view switcher (3D Model / Image / Sun Graph / Sky Dome) below.
function makeWheelPicker(el, { labelAt, step, itemW, onCommit }) {
  let frac = 0;   // fractional item offset while dragging → strip shift

  function render() {
    const cx = (el.clientWidth || 200) / 2;
    let html = '';
    for (let off = -3; off <= 3; off++) {
      const x = cx + (off - frac) * itemW - itemW / 2;
      const isCenter = off === 0 && Math.abs(frac) < 0.25;
      const lab = labelAt(off);
      // a view's icon (layout-compact.js, shown only in the phone layout) before its name
      const ico = typeof _cmpWheelIcon === 'function' ? _cmpWheelIcon(lab) : '';
      html += `<span class="wheel-item${isCenter ? ' center' : ''}" style="left:${x.toFixed(1)}px;width:${itemW}px"${ico ? ` title="${lab}"` : ''}>${ico ? ico + '<span class="wheel-lbl">' + lab + '</span>' : lab}</span>`;
    }
    el.innerHTML = html;
  }

  let pid = null, x0 = 0, applied = 0, movedPx = 0;
  // drawn again when its width changes (a wheel first drawn while hidden or before the layout
  // settled would keep its current item off centre)
  let lastW = el.clientWidth;
  if (window.ResizeObserver) new ResizeObserver(() => {
    if (el.clientWidth && el.clientWidth !== lastW && pid === null) { lastW = el.clientWidth; render(); }
  }).observe(el);

  el.addEventListener('pointerdown', (e) => {
    pid = e.pointerId; x0 = e.clientX; applied = 0; movedPx = 0;
    el.setPointerCapture(pid);
    el.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    if (pid === null || e.pointerId !== pid) return;
    const dx = e.clientX - x0;
    movedPx = Math.max(movedPx, Math.abs(dx));
    const t = -dx / itemW;             // drag left → next values arrive from the right
    const target = Math.round(t);
    if (target !== applied) {
      const d = target > applied ? 1 : -1;
      while (applied !== target) { step(d); applied += d; }
      onCommit();                      // live redraw at each snap point
    }
    frac = t - applied;
    render();
  });
  const endDrag = (e) => {
    if (pid === null || e.pointerId !== pid) return;
    pid = null; frac = 0;
    el.classList.remove('dragging');
    render();
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  el.addEventListener('click', (e) => {
    if (movedPx > 5) return;           // it was a drag, not a tap
    const r = el.getBoundingClientRect();
    let off = Math.round((e.clientX - r.left - r.width / 2) / itemW);
    if (off === 0) return;
    const d = off > 0 ? 1 : -1;
    while (off !== 0) { step(d); off -= d; }
    onCommit();
  });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    step(e.deltaY > 0 ? 1 : -1);
    onCommit();
  }, { passive: false });

  return { render };
}

const _monthWheel = makeWheelPicker(document.getElementById('wheelMonth'), {
  labelAt: (off) => MONTHS[((customMonth - 1 + off) % 12 + 12) % 12],
  step: stepCustomMonth,
  itemW: 38,
  onCommit: commitCustomDate,
});
const _dayWheel = makeWheelPicker(document.getElementById('wheelDay'), {
  labelAt: customDayAt,
  step: stepCustomDay,
  itemW: 30,
  onCommit: commitCustomDate,
});

function renderDateWheels() { _monthWheel.render(); _dayWheel.render(); }
renderDateWheels();
updateSolarYearField();
window.addEventListener('resize', renderDateWheels);

// Every id that goes together with 'chkCustomArc' in a setDisplaySectionEnabled() keepIds list -
// the checkbox is pointless to keep reachable if its own date picker isn't, and vice versa.
// Shared here instead of spelled out at each of the three call sites (enterTheater3D(),
// enterSunGraph(), enterSkyDome()) - which is exactly how it went missing at two of them: the
// checkbox was kept but the wheel's own ◀/▶ buttons weren't listed alongside it, so the buttons
// stayed disabled while the checkbox looked (and was) fully usable. Spread this array in rather
// than repeating the four ids so a future addition to Custom date's controls only needs updating
// once.
const CUSTOM_DATE_KEEP_IDS = ['chkCustomArc', 'btnMonDec', 'btnMonInc', 'btnDayDec', 'btnDayInc'];

// Custom date's month/day wheels are sub-controls of the "Custom date" checkbox (Display) - same
// show/hide-with-master pattern as the CHMI sub-rows (updateChmiElemSwitch/syncChmiModeGroupState
// below): no space taken and not interactive while the overlay itself is off.
function updateCustomDateSubrow() {
  const row = document.getElementById('customDateSubrow');
  if (!row) return;
  const visible = document.getElementById('chkCustomArc').checked;
  row.style.display = visible ? 'flex' : 'none';
  // The wheels' render() centres the active item using el.clientWidth, which is 0 while this row
  // is display:none - any render that happens before the row is first shown (the page-load call
  // above, or a later reveal after being hidden) lays the strip out for a 0px-wide track, landing
  // the active item off to the right instead of centred. It then looks "fixed" the moment the
  // user drags/steps the wheel, since that always re-renders with the real (by-then-visible)
  // width - but it should be centred from the moment it appears, not just after the first
  // interaction. Re-render once more right after actually becoming visible.
  if (visible) renderDateWheels();
}
updateCustomDateSubrow();

// ─── Analyzer sub-view switcher (3D Model / Image / Sun Graph / Sky Dome) ────────────────────
// Same wheel widget as Custom Path above, styled identically (.wheel-row/.wheel-btn/.wheel-track) -
// side arrows or drag/tap/mouse-wheel step through the four mutually exclusive canvas views,
// wrapping infinitely in both directions. Position stays where the old button row sat, flush
// under the Gallery/Analyzer toggle (.mode-subrow, unchanged).
// "Image" (index 1) is the neutral base view - the flat 2D scan with its usual overlays, i.e.
// whatever is on screen when none of the other three takeovers is active. It's the default on
// entering Analyzer; see enterImageView() below and updateViewButtons() in render-sungraph.js,
// which is what actually keeps _modeWheelIndex in sync with reality (this file only drives the
// wheel widget itself).
// Eclipse is NOT part of this wheel - it's its own top-level mode, a peer of Gallery/Analyzer
// (see #btnModeEclipse below and enterEclipse()/exitEclipse() in render-eclipse.js).
const MODE_VIEW_LABELS = ['3D Model', 'Image', 'Sun Graph', 'Sky Dome'];
let _modeWheelIndex = 1;   // which of the 4 the wheel is currently centred on - starts on Image

function stepModeWheel(dir) {
  _modeWheelIndex = ((_modeWheelIndex + dir) % 4 + 4) % 4;
}
// Actually switches the canvas to the wheel's current selection - the enter* functions
// (render-3d.js / render-sungraph.js / render-skydome.js) already exit whichever of the other
// takeovers was active, so this only ever needs to enter the newly selected one.
function commitModeWheel() {
  if (_modeWheelIndex === 0 && typeof enterTheater3D === 'function') enterTheater3D();
  else if (_modeWheelIndex === 1 && typeof enterImageView === 'function') enterImageView();
  else if (_modeWheelIndex === 2 && typeof enterSunGraph === 'function') enterSunGraph();
  else if (_modeWheelIndex === 3 && typeof enterSkyDome === 'function') enterSkyDome();
}

const _modeWheel = makeWheelPicker(document.getElementById('modeWheelTrack'), {
  labelAt: (off) => MODE_VIEW_LABELS[((_modeWheelIndex + off) % 4 + 4) % 4],
  step: stepModeWheel,
  itemW: 76,
  onCommit: commitModeWheel,
});
document.getElementById('btnModeDec').addEventListener('click', () => { stepModeWheel(-1); commitModeWheel(); });
document.getElementById('btnModeInc').addEventListener('click', () => { stepModeWheel(1);  commitModeWheel(); });
_modeWheel.render();
window.addEventListener('resize', () => _modeWheel.render());

document.getElementById('btnMonDec').addEventListener('click', () => { stepCustomMonth(-1); commitCustomDate(); });
document.getElementById('btnMonInc').addEventListener('click', () => { stepCustomMonth(1);  commitCustomDate(); });
document.getElementById('btnDayDec').addEventListener('click', () => { stepCustomDay(-1);  commitCustomDate(); });
document.getElementById('btnDayInc').addEventListener('click', () => { stepCustomDay(1);   commitCustomDate(); });
// Custom date (Display checkbox) and Sun path (custom date) (3D panel button) are the same on/off
// switch shown in two places IN ANALYZER, mirrored absolutely there: whichever one changes - a
// direct click on either, or CHMI turning Custom date on automatically via forceCustomArcOn()
// below - the other follows immediately, so checkbox state, the month/day wheel sub-row, and the
// button's own ☑/☐ icon (updateAxisLegend()) never disagree. In Gallery there IS no 3D panel/
// button to mirror - Gallery keeps its own independent Display memory (see setMode()), so this
// deliberately leaves show3DCulmination and every 3D-only side effect alone when called from
// there, rather than leaking Gallery's own checkbox into Analyzer's 3D state.
function setCustomDateActive(active) {
  showCustomArc = active;
  document.getElementById('chkCustomArc').checked = active;
  updateCustomDateSubrow();
  if (currentMode === 'analyzer') {
    show3DCulmination = active;
    if (active) sunTimeHours = 12;   // fresh start at noon when turning it on
    updateAxisLegend();
    updateSunAnimCtl();
    draw3D();
    updateSunWave();
  }
  draw();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  updateLineOpacityAvailability();
  updateInfoReadout();   // SSV10M/T need BOTH this and show3DCulmination on - see updateInfoReadout()
}

document.getElementById('chkCustomArc').addEventListener('change', (e) => {
  setCustomDateActive(e.target.checked);
});

// Forces it on if it isn't already - shared by the two CHMI actions whose effect otherwise
// depends on it being on: turning the CHMI master switch on, and picking the custom-date CHMI
// submode (its single-day gradient is drawn entirely inside the showCustomArc block in draw() and
// would otherwise silently show nothing if the user had unchecked it earlier).
function forceCustomArcOn() {
  if (!showCustomArc || !show3DCulmination) setCustomDateActive(true);
}

// CHMI data (Display section): master switch + Custom date / Whole period sub-mode. Display is
// the primary control everywhere, since it's the only place to pick SSV vs. the extra element -
// works in Gallery too (Display is unlocked there). The Sun Graph's own legend entry offers a
// quick on/off shortcut (render-sungraph.js's legend click handler) but always goes through this
// same function, so the checkbox and the legend item never drift out of sync with each other.
function setShowImgChmi(val) {
  showImgChmi = val;
  document.getElementById('chkImgChmi').checked = val;
  const legendItem = document.querySelector('[data-band="chmi"]');
  if (legendItem) legendItem.classList.toggle('off', !val);
  if (showImgChmi) forceCustomArcOn();
  syncChmiModeGroupState();
  updateChmiElemSwitch();
  draw();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
  updateLineOpacityAvailability();
  updateInfoReadout();   // SSV10M/T only show at all while this is on
}
document.getElementById('chkImgChmi').addEventListener('change', (e) => {
  setShowImgChmi(e.target.checked);
});
document.querySelectorAll('.chmi-mode-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    chmiDisplayMode = e.currentTarget.dataset.mode;
    document.querySelectorAll('.chmi-mode-btn').forEach(b => b.classList.toggle('active', b === e.currentTarget));
    if (chmiDisplayMode === 'custom') forceCustomArcOn();
    draw();
  });
});
let imgLegendCollapsed = false;
function setImgLegendCollapsed(c) {
  imgLegendCollapsed = c;
  const w = document.getElementById('imgLegendWrap'), t = document.getElementById('imgLegendToggle');
  if (w) w.classList.toggle('collapsed', c);
  if (t) t.textContent = c ? '▲' : '▼';   // down = shown, up = hidden (same convention as sgLegendToggle)
}
(function () {
  const tog = document.getElementById('imgLegendToggle');
  if (tog) tog.addEventListener('click', (e) => { e.stopPropagation(); setImgLegendCollapsed(!imgLegendCollapsed); });
})();

function updateAxisLegend() {
  const sym = document.getElementById('legAxisSym');
  const lbl = document.getElementById('legAxisLbl');
  if (!sym || !lbl) return;
  const _isLight = document.body.classList.contains('light');
  if (show3DCulmination) {
    sym.style.color = '#e8a020';   // semantic color, same in both themes
    lbl.textContent = 'optical axis (Sun)';
  } else {
    sym.style.color = _isLight ? '#111111' : '#d8e8f8';
    lbl.textContent = 'optical axis';
  }
  // sync noon button visual state
  const noonBtn  = document.getElementById('btnNoon');
  const noonIcon = document.getElementById('noonChkIcon');
  const noonChk  = document.getElementById('chk3DCulmination');
  if (noonBtn)  noonBtn.classList.toggle('active', show3DCulmination);
  if (noonIcon) noonIcon.textContent = show3DCulmination ? '☑' : '☐';
  if (noonChk)  noonChk.checked = show3DCulmination;
}
// Noon button click – mirrors "Custom date" absolutely, see setCustomDateActive() above.
document.getElementById('btnNoon').addEventListener('click', () => {
  setCustomDateActive(!show3DCulmination);
});

// Day-animation controls: play/stop button + solar-time slider
document.getElementById('btnSunPlay').addEventListener('click', () => {
  if (sunAnimActive) stopSunAnim(); else startSunAnim();
});
document.getElementById('rngSunTime').addEventListener('input', (e) => {
  if (sunAnimActive) stopSunAnim();            // manual scrub stops the loop
  // Full sunrise..sunset range is scrubbable (the native input's own min/max, set by
  // refreshSunTimeRange) - the white lines at the entering interval (green+red) are a visual
  // marker only, not a physical stop. Outside that interval the sun is above the horizon but
  // doesn't face the pinhole, so draw3D() simply omits the optical axis for that instant (see
  // "noonEntersCan" there) while the Az/Alt/date/time readouts keep updating normally.
  sunTimeHours = parseFloat(e.target.value);
  syncSunTimeUI();
  draw(); draw3D();                            // 2D sun dot + 3D ray
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();   // move the sun marker in the graph
  updateInfoReadout();   // fallback-path time (not hovering) tracks this slider directly
});

// ─── Opacity label ──────────────────────────────────────────────────────────
document.getElementById('rngOpacity').addEventListener('input', (e) => {
  dispOpacity = e.target.value / 100;
  document.getElementById('lblOpacity').textContent = e.target.value + '%';
  draw();
});

// ─── L2 split opacity ───────────────────────────────────────────────────────
document.getElementById('rngL2Opacity').addEventListener('input', (e) => {
  if (l2LoopActive) return;            // ignore manual input while looping
  splitOpacity = e.target.value / 100;
  document.getElementById('lblL2Opacity').textContent = e.target.value + '%';
  draw();
});

// ─── L2 opacity auto-loop (Play / Stop) ──────────────────────────────────────
const L2_PLAY_SVG = '<svg width="11" height="11" viewBox="0 0 14 14" fill="currentColor"><polygon points="3,2 12,7 3,12"/></svg>';
const L2_STOP_SVG = '<svg width="11" height="11" viewBox="0 0 14 14" fill="currentColor"><rect x="3" y="3" width="8" height="8"/></svg>';
const L2_LOOP_MS  = 10000;             // one full 100→0→100 cycle

let l2LoopActive  = false;
let l2LoopRAF     = null;
let l2LoopStart   = 0;
let l2PhaseOffset = 0;          // entry phase on the descending leg

function setL2PlayIcon(playing) {
  document.getElementById('l2PlayIcon').innerHTML = playing ? L2_STOP_SVG : L2_PLAY_SVG;
  document.getElementById('btnL2Play').classList.toggle('playing', playing);
}

function l2LoopFrame(ts) {
  if (!l2LoopActive) return;
  if (!l2LoopStart) l2LoopStart = ts;
  // Constant speed: full 100→0→100 loop always takes L2_LOOP_MS.
  // Start phase is offset so the loop begins at the current opacity, descending.
  const phase = (l2PhaseOffset + (ts - l2LoopStart) / L2_LOOP_MS) % 1;   // 0..1
  const v = phase < 0.5 ? (1 - phase * 2) : (phase * 2 - 1);             // 1→0→1
  splitOpacity = v;
  const pct = Math.round(v * 100);
  document.getElementById('rngL2Opacity').value     = pct;
  document.getElementById('lblL2Opacity').textContent = pct + '%';
  draw();
  l2LoopRAF = requestAnimationFrame(l2LoopFrame);
}

function startL2Loop() {
  if (l2LoopActive || !splitActive) return;
  l2LoopActive = true;
  l2LoopStart  = 0;
  // Map current opacity onto the descending leg: v = 1 − 2·phase  →  phase = (1 − v)/2
  l2PhaseOffset = (1 - splitOpacity) / 2;
  document.getElementById('rngL2Opacity').disabled = true;
  setL2PlayIcon(true);
  l2LoopRAF = requestAnimationFrame(l2LoopFrame);
}

function stopL2Loop() {
  if (!l2LoopActive) return;
  l2LoopActive = false;
  if (l2LoopRAF) cancelAnimationFrame(l2LoopRAF);
  l2LoopRAF = null;
  document.getElementById('rngL2Opacity').disabled = false;
  setL2PlayIcon(false);
  // splitOpacity is left at its current value
}

setL2PlayIcon(false);   // initial icon
document.getElementById('btnL2Play').addEventListener('click', () => {
  l2LoopActive ? stopL2Loop() : startL2Loop();
});

// ─── Gallery management ──────────────────────────────────────────────────────
let FILELIST = null;
let PRESETS  = null;
let galleryState = { genId: null, imageIndex: null, layer: 0 };

// Exposure interval (day-of-year) of the current GALLERY image from filelist; null for images
// loaded via "load new image" (no metadata). Used by the Sun Graph exposure overlay.
// currentExposure itself is declared in core.js (solarYearForDoy reads it during the first draw).
function setCurrentExposureFromGallery() {
  currentExposure = null;
  setSolarLeapLayout(false);
  if (!FILELIST || galleryState.genId === null || galleryState.imageIndex === null) { updateSolarYearField(); return; }
  const gen = FILELIST.generations.find(g => g.id === galleryState.genId);
  const img = gen && gen.images.find(i => i.index === galleryState.imageIndex);
  const m = img && img.metadata;
  if (m && m.exposure_start && m.exposure_end) {
    // the layout first (Feb 29 only when the exposure covered one), then the days in it
    setSolarLeapLayout(exposureHasLeapDay(m.exposure_start, m.exposure_end));
    const doy = (s) => { const [, mo, d] = s.split('-').map(Number); return dayOfYear(mo, d); };
    const year = (str) => Number(str.split('-')[0]);
    currentExposure = { startDoy: doy(m.exposure_start), endDoy: doy(m.exposure_end),
                        startYear: year(m.exposure_start), endYear: year(m.exposure_end) };
  }
  updateSolarYearField();
}

// Which half of the year the current generation covers ('H1'|'H2'), from its label
// (convention YYYY_Hn_GEN-ROMAN, see filelist.json). Used by the Sun Graph legend to pick a
// corner that stays clear of the data (H1 → Jan-Jun busy on the left → legend goes right).
let currentHalf = null;
function setCurrentHalfFromGallery() {
  currentHalf = null;
  if (!FILELIST || galleryState.genId === null) return;
  const gen = FILELIST.generations.find(g => g.id === galleryState.genId);
  const m = gen && gen.label && gen.label.match(/_H([12])_/);
  if (m) currentHalf = 'H' + m[1];
}

// Measured sunshine data (CHMI, SSV10M) for the current GALLERY image, keyed off filelist
// metadata (chmi_wsi_station only - no offset field, see core.js's Time zone offset control);
// null for images with no station assigned or that fail to load. Timestamps in `values` stay
// UTC (see chmi_10min/extract-chmi.ps1) - the UTC → standard time shift is applied at render
// time (_sgEnsureChmiByDoy in core.js), not baked in here.
let currentChmi = null;

// Extra per-image dataset (e.g. temperature), declared via filelist.json metadata's "chmi_extra"
// array (chmi/GEN-X_Y_<code>.json alongside the base chmi/GEN-X_Y.json) - null if the image
// doesn't declare one or it failed to load. Only ever consumed by the 2D canvas element switch
// (render-2d.js) - the Sun Graph's own CHMI overlay always stays on the base SSV10M dataset.
let currentChmiExtra = null;

// True in any view where CHMI data actually renders something - Gallery/Image (the plain 2D scan,
// mosaic or single-day gradient) and now Sun Graph (main diagram + custom-date strip). False in
// the 3D Model theater and Sky Dome, which never draw CHMI at all regardless of the Display
// checkbox. Used to grey the whole CHMI Display block out in those views instead of leaving it
// looking active just because the checkbox happens to be checked and the data available - see
// updateChmiLegendAvailability()/updateChmiElemSwitch()/syncChmiModeGroupState() below.
function _chmiControlsRelevantHere() {
  if (typeof theaterMode3D !== 'undefined' && theaterMode3D) return false;
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive) return false;
  // Sun Graph's length view draws no time-of-day layers (render-sungraph.js sgViewMode).
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive && sgViewMode === 'length') return false;
  return true;
}

// Reflects data availability on the Sun Graph CHMI legend entry and the Display-section CHMI
// controls: greys out and disables when the current image has no CHMI data at all, when the
// active time mode is True solar time (CHMI is standard-time-native and hidden in that mode - see
// core.js's displayHour/trueFromStandard), or when the active view doesn't render CHMI at all
// (3D Model / Sky Dome - see _chmiControlsRelevantHere()) - leaving the normal on/off look
// untouched only when data IS available AND the view supports it. The image-mode overlay itself
// used to have its own legend entry (data-band="imgchmi"); it's now driven entirely from here,
// since Display's "CHMI data" checkbox replaced that legend row. Called both on data/mode changes
// and, via setDisplaySectionEnabled(), on every view switch.
function updateChmiLegendAvailability() {
  const unavailable = currentChmi === null || timeDisplayMode === 'true';
  document.querySelectorAll('[data-band="chmi"]').forEach(el => {
    el.classList.toggle('unavailable', unavailable);
    el.classList.toggle('off', !showImgChmi);   // keep the legend's own on/off look in sync too
  });

  const relevant = _chmiControlsRelevantHere();
  const active = !unavailable && relevant;
  const chk = document.getElementById('chkImgChmi');
  const row = document.getElementById('chkImgChmiRow');
  if (chk) chk.disabled = !active;
  if (row) { row.style.opacity = active ? '' : '0.35'; row.style.pointerEvents = active ? '' : 'none'; }
  syncChmiModeGroupState();
  updateChmiElemSwitch();
}

// Hint text for an extra CHMI element's label, shown as its title attribute (updateChmiElemSwitch
// below). Falls back to the raw code itself for any future element this doesn't know a plain-
// language description for yet.
function _chmiElementHint(code) {
  if (code === 'T') return 'Air temperature';
  return code;
}

// CHMI element switch (Display, between the "CHMI data" checkbox and the custom date / whole
// period toggle): only offered when the current image's filelist metadata declares an extra
// dataset (chmi_extra) AND it loaded successfully - independent of chmiDisplayMode, which the
// switch doesn't touch, it only decides which dataset/gradient that mode/the Sun Graph renders
// with. iOS-style switch: both labels always shown ("SSV" left, the extra element's code right),
// the active one at full contrast and the other dimmed (.dim), thumb next to whichever is active -
// left/yellow fill for SSV (ON), right/red fill for the extra element (OFF). Each label carries a
// plain-language hint as its title attribute (e.g. "Sunshine duration" / "Air temperature").
// Hidden entirely (display:none) when there's nothing to switch between (master off, no extra
// dataset for this image); once it WOULD show, it's greyed out instead - not hidden - in a view
// that doesn't render CHMI at all (_chmiControlsRelevantHere()), so a choice made in Image/Sun
// Graph stays visible but inert there rather than disappearing or misleadingly looking live.
function updateChmiElemSwitch() {
  const row = document.getElementById('chmiElemRow');
  if (!row) return;
  const unavailable = currentChmi === null || timeDisplayMode === 'true';
  const wouldShow = showImgChmi && !unavailable && !!currentChmiExtra;
  row.style.display = wouldShow ? 'flex' : 'none';
  if (!wouldShow) return;

  const relevant = _chmiControlsRelevantHere();
  const btn = document.getElementById('btnChmiElemSwitch');
  btn.disabled = !relevant;
  row.style.opacity = relevant ? '' : '0.35';
  row.style.pointerEvents = relevant ? '' : 'none';

  const isExtra = chmiActiveElement === currentChmiExtra.element;
  const lblLeft  = document.getElementById('chmiElemLabelLeft');
  const lblRight = document.getElementById('chmiElemLabelRight');
  lblLeft.textContent  = 'SSV';
  lblLeft.title        = 'Sunshine duration';
  lblRight.textContent = currentChmiExtra.element;
  lblRight.title       = _chmiElementHint(currentChmiExtra.element);
  lblLeft.classList.toggle('dim', isExtra);
  lblRight.classList.toggle('dim', !isExtra);
  btn.classList.toggle('on', !isExtra);
  btn.setAttribute('aria-checked', String(!isExtra));
}
document.getElementById('btnChmiElemSwitch').addEventListener('click', () => {
  if (!currentChmiExtra) return;
  chmiActiveElement = (chmiActiveElement === currentChmiExtra.element) ? null : currentChmiExtra.element;
  updateChmiElemSwitch();
  draw();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
});

// Custom date / Whole period sub-toggle: hidden entirely while the master switch above is off
// (nothing to choose between yet), shown but dimmed/inert if the master is on and checked but the
// data has since become unavailable (image switch, time-mode change), the active view doesn't
// render CHMI at all (3D Model / Sky Dome), OR the Sun Graph is active - it only ever shows the
// whole-year overlay there, no custom-date/whole-period choice to make (unlike Image, which has
// both a single-day gradient and a whole-exposure mosaic) - see enterSunGraph()'s own keepIds,
// which deliberately leaves the master switch + element switch active but not this group.
function syncChmiModeGroupState() {
  const group = document.getElementById('chmiModeGroup');
  if (!group) return;
  group.style.display = showImgChmi ? 'flex' : 'none';
  const unavailable = currentChmi === null || timeDisplayMode === 'true';
  const inSunGraph = typeof sunGraphActive !== 'undefined' && sunGraphActive;
  const active = showImgChmi && !unavailable && _chmiControlsRelevantHere() && !inSunGraph;
  group.style.opacity = active ? '' : '0.35';
  group.style.pointerEvents = active ? '' : 'none';
  group.querySelectorAll('.chmi-mode-btn').forEach(el => { el.disabled = !active; });
}

async function setCurrentChmiFromGallery() {
  // Remembered so the element switch's choice can carry over to the next image below - reset to
  // null (back to SSV) up front since that's the correct outcome for every early-return case
  // (no image, no station, fetch failure); restored only if the new image turns out to declare
  // the same extra element too.
  const prevActiveElement = chmiActiveElement;
  currentChmi = null;
  currentChmiExtra = null;
  chmiActiveElement = null;
  const finish = () => {
    updateChmiLegendAvailability();
    if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
    draw();
    updateInfoReadout();   // new image = new (or no) currentChmi/currentChmiExtra
  };

  if (!FILELIST || galleryState.genId === null || galleryState.imageIndex === null) { finish(); return; }
  const gen = FILELIST.generations.find(g => g.id === galleryState.genId);
  const img = gen && gen.images.find(i => i.index === galleryState.imageIndex);
  const m = img && img.metadata;
  if (!m || !m.chmi_wsi_station) { finish(); return; }

  const genId = galleryState.genId, imageIndex = galleryState.imageIndex;
  const isStale = () => galleryState.genId !== genId || galleryState.imageIndex !== imageIndex;
  const baseName = `GEN-${genId}_${imageIndex}`;

  try {
    const res = await fetch(`chmi/${baseName}.json`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (isStale()) return;   // gallery selection moved on while this fetch was in flight
    // No offset stored here - UTC → standard time uses timeZoneHours (calibration, presets.json),
    // read live by _sgEnsureChmiByDoy() so tweaking the Time zone offset control updates it.
    currentChmi = { values: data.values };
  } catch (e) {
    if (isStale()) return;
    console.warn('CHMI data not found for ' + baseName + ':', e);
  }

  // Extra per-image dataset (e.g. temperature), only if this image's filelist metadata declares
  // one - only the first code is used for now, since the Display switch is a plain binary
  // SSV10M/other toggle (see project notes; more than one extra element is a later step).
  const extraCode = Array.isArray(m.chmi_extra) && m.chmi_extra.length ? m.chmi_extra[0] : null;
  if (extraCode) {
    try {
      const res = await fetch(`chmi/${baseName}_${extraCode}.json`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (isStale()) return;
      currentChmiExtra = { element: extraCode, values: data.values };
      // Carry the element switch's choice over to this image if it declares the same extra
      // element (e.g. stays on T when browsing between images that all have temperature data) -
      // still defaults back to SSV whenever the new image's extra element differs or is missing.
      if (prevActiveElement === extraCode) chmiActiveElement = extraCode;
    } catch (e) {
      if (isStale()) return;
      console.warn('CHMI extra (' + extraCode + ') not found for ' + baseName + ':', e);
    }
  }

  finish();
}

async function loadFilelist() {
  try {
    const [flRes, prRes] = await Promise.all([
      // no-cache: revalidate the hand-edited data files on every load, so an edit shows up
      // without a hard refresh (unchanged files cost only a 304)
      fetch('filelist.json', { cache: 'no-cache' }),
      fetch('presets.json', { cache: 'no-cache' })
    ]);
    FILELIST = await flRes.json();
    PRESETS  = await prRes.json();
    buildGenGroup();
  } catch (e) {
    console.warn('Error loading gallery data:', e);
  }
}

// Location + time zone portion of a preset (latitude/hemisphere/longitude/time_zone) - split out
// of applyGalleryPreset() so _analyzerRefreshLocationFromPreset() below can reuse just this part on
// every main-menu entry into Analyzer, without also overwriting the pinhole calibration sliders
// (yaw/pitch/roll/horizon/radius/scan_w) a user may be mid-way through adjusting there.
function _applyPresetLocation(preset) {
  if (preset.latitude !== undefined) applyLat(preset.latitude);
  if (preset.hemisphere) {
    hemisphere = preset.hemisphere === 'S' ? -1 : 1;
    document.getElementById('btnN').className = hemisphere >= 0 ? 'ns-btn active'   : 'ns-btn';
    document.getElementById('btnS').className = hemisphere <  0 ? 'ns-btn active-s' : 'ns-btn';
  }
  // Longitude is stored as one signed field (no separate hemisphere key) - decompose into the
  // magnitude (LONG) + E/W state the UI actually edits, mirroring latitude's own split.
  if (typeof preset.longitude === 'number') {
    lonHemisphere = preset.longitude < 0 ? -1 : 1;
    applyLong(Math.abs(preset.longitude));
    document.getElementById('btnE').className = lonHemisphere >= 0 ? 'ns-btn active'   : 'ns-btn';
    document.getElementById('btnW').className = lonHemisphere <  0 ? 'ns-btn active-s' : 'ns-btn';
  }
  if (typeof preset.time_zone === 'number') applyTimeZone(preset.time_zone);
}

function applyGalleryPreset(genId, imageIndex) {
  const key = `GEN-${genId}_${imageIndex}`;
  const preset = PRESETS ? PRESETS[key] : null;
  if (!preset) return;

  yawDeg    = preset.yaw_deg    ?? 0;
  pitchDeg  = preset.pitch_deg  ?? 0;
  rollDeg   = preset.roll_deg   ?? 0;
  horizonMm = preset.horizon_mm ?? 0;
  radius     = preset.radius_mm ?? 33;
  hScale     = radius / R;
  applyScanW(preset.scan_w_mm ?? 178);

  document.getElementById('rngYaw').value   = yawDeg;
  document.getElementById('rngPitch').value   = pitchDeg;
  document.getElementById('rngRoll').value = rollDeg;
  document.getElementById('rngHorizon').value = horizonMm;
  document.getElementById('rngHScale').value     = radius;
  document.getElementById('lblYaw').textContent   = (yawDeg   >= 0 ? '+' : '') + yawDeg.toFixed(1)   + '°';
  document.getElementById('lblPitch').textContent   = (pitchDeg   >= 0 ? '+' : '') + pitchDeg.toFixed(1)   + '°';
  document.getElementById('lblRoll').textContent = (rollDeg >= 0 ? '+' : '') + rollDeg.toFixed(1) + '°';
  document.getElementById('lblHorizon').textContent = (horizonMm >= 0 ? '+' : '') + horizonMm.toFixed(1) + ' mm';
  document.getElementById('lblHScale').textContent     = radius.toFixed(1) + ' mm';

  // Calibration changes during the exposure (calib-segments.js): the switch, and period_default's
  // segment in the globals and sliders.
  _calSegInit(preset, key);
  _applyPresetLocation(preset);
  refreshCalibLimits();
  // Sky Dome Planetarium's "RENDER PANO" split button only makes sense for the pairs of images shot
  // from the same physical site (SKY_DOME_PANOS, render-skydome.js) - re-evaluate on every image switch.
  if (typeof _skyDomeUpdatePanoRowSplit === 'function') _skyDomeUpdatePanoRowSplit(genId, imageIndex);
}

// Refreshes just Location/Time zone (not the pinhole calibration sliders) from the currently
// selected Gallery image's own preset - called on every main-menu entry into Analyzer (see the
// #btnModeAnalyzer click handler below), so Analyzer's observer location/time zone always tracks
// whichever image Gallery has selected, the same way Gallery itself already refreshes on re-entry,
// without silently discarding any manual yaw/pitch/roll/horizon/radius calibration work in Analyzer.
function _analyzerRefreshLocationFromPreset() {
  if (galleryState.genId === null || galleryState.imageIndex === null) return;
  const key = `GEN-${galleryState.genId}_${galleryState.imageIndex}`;
  const preset = PRESETS ? PRESETS[key] : null;
  if (!preset) return;
  _applyPresetLocation(preset);
  refreshCalibLimits();
}

// Build generation radio buttons
function buildGenGroup() {
  const group = document.getElementById('genGroup');
  group.innerHTML = '';
  const lastIdx = FILELIST.generations.length - 1;
  FILELIST.generations.forEach((gen, i) => {
    const label = document.createElement('label');
    label.className = 'radio-row' + (i === lastIdx ? ' active' : '');
    label.innerHTML = `<input type="radio" name="generation" value="${gen.id}"${i === lastIdx ? ' checked' : ''}> ${gen.label}`;
    label.querySelector('input').addEventListener('change', () => {
      group.querySelectorAll('.radio-row').forEach(r => r.classList.remove('active'));
      label.classList.add('active');
      galleryState.genId = gen.id;
      buildImageGroup(gen.id);
    });
    group.appendChild(label);
  });
  // Init last generation
  galleryState.genId = FILELIST.generations[lastIdx].id;
  buildImageGroup(galleryState.genId);
}

// Build image radio buttons for selected generation
function buildImageGroup(genId) {
  const gen = FILELIST.generations.find(g => g.id === genId);
  const group = document.getElementById('imageGroup');
  group.innerHTML = '';
  if (!gen) return;

  gen.images.forEach((img, i) => {
    const label = document.createElement('label');
    label.className = 'radio-row' + (i === 0 ? ' active' : '');
    label.innerHTML = `<input type="radio" name="image" value="${img.index}"${i === 0 ? ' checked' : ''}> #${img.index}`;
    label.querySelector('input').addEventListener('change', () => {
      group.querySelectorAll('.radio-row').forEach(r => r.classList.remove('active'));
      label.classList.add('active');
      galleryState.imageIndex = img.index;
      _galShowKeptView(img.layers);
    });
    group.appendChild(label);
  });

  // Init first image
  galleryState.imageIndex = gen.images[0].index;
  _galShowKeptView(gen.images[0].layers);
}

// The view kept from photo to photo: the one last picked (View in the panel, or the caption's view
// block, gallery-nav.js), enhanced until then. A photo without that view (split screen: no L2; raw
// scan: no L0) shows enhanced instead, and the next one that has it shows it again, as the wish stays.
let _galViewWanted = 1;   // 0 raw scan, 1 enhanced, 2 split screen
function _galShowKeptView(layers) {
  splitX = 0.5;   // every new photo's split screen starts half and half
  setSplitMode(false);
  splitBitmap = null;
  splitInverted = false;
  btnSplitInvert.classList.remove('active');
  galleryState.layer = 1;   // so updateViewGroup has no split to fall back from
  updateViewGroup(layers);
  // the Analyzer (its bar, gallery-nav.js) opens every photo enhanced; the Gallery its kept view
  const analyzer = currentMode === 'analyzer';
  if (analyzer) _anaView = 1;
  const view = !analyzer && layers.includes(_galViewWanted) ? _galViewWanted : 1;   // (split screen: L2)
  const row = document.querySelector('#viewGroup input[value="' + view + '"]').closest('.radio-row');
  row.querySelector('input').checked = true;
  document.querySelectorAll('#viewGroup .radio-row').forEach(r => r.classList.remove('active'));
  row.classList.add('active');
  if (view === 2) {
    setSplitMode(true);
    loadGalleryImage();
    loadSplitImage(galleryState.genId, galleryState.imageIndex);
  } else {
    galleryState.layer = view;
    loadGalleryImage();
  }
}

// Update view radio buttons based on available layers
function updateViewGroup(layers) {
  // raw scan only where the photo has its L0 file (GEN-0 has only the enhanced one)
  const rawRow = document.querySelector('.radio-row.view-raw'), hasL0 = layers.includes(0);
  rawRow.classList.toggle('disabled', !hasL0);
  rawRow.querySelector('input').disabled = !hasL0;
  const hasL2 = layers.includes(2);
  const splitRow = document.querySelector('.radio-row.view-split');
  const splitInput = splitRow.querySelector('input');

  if (hasL2) {
    splitRow.classList.remove('disabled');
    splitInput.disabled = false;
  } else {
    splitRow.classList.add('disabled');
    splitInput.disabled = true;
    // If split was selected, fall back to L0
    if (galleryState.layer === 2) {
      galleryState.layer = 0;
      document.querySelector('.radio-row.view-raw input').checked = true;
      document.querySelectorAll('#viewGroup .radio-row').forEach(r => r.classList.remove('active'));
      document.querySelector('.radio-row.view-raw').classList.add('active');
    }
  }
}

// Load image file for current gallery selection
let _galLoadSeq = 0;   // the latest loadGalleryImage request
// viewOnly: the same photo in another layer (the Analyzer's view block, gallery-nav.js): the
// calibration, exposure and CHMI data stay as they are, hand edits included
function loadGalleryImage(viewOnly) {
  if (galleryState.genId === null || galleryState.imageIndex === null) return;

  if (!viewOnly) {
    setCurrentExposureFromGallery();   // exposure interval for the Sun Graph (from filelist metadata)
    setCurrentChmiFromGallery();       // measured sunshine overlay for the Sun Graph (async, redraws when ready)
    setCurrentHalfFromGallery();       // H1/H2 → which corner the Sun Graph legend should use
    // Aplikuj kalibraci z presets.json
    applyGalleryPreset(galleryState.genId, galleryState.imageIndex);
  }

  imgGalleryKey = `GEN-${galleryState.genId}_${galleryState.imageIndex}`;
  const path = `img/GEN-${galleryState.genId}_${galleryState.imageIndex}_L${galleryState.layer}.jpg`;
  // only the latest request is shown: two in a row (a photo, then its view, gallery-nav.js) may
  // finish in the other order, and the older picture must not replace the newer one
  const seq = ++_galLoadSeq;
  const imgEl = new Image();
  imgEl.onload = () => {
    if (seq !== _galLoadSeq) return;
    let w, h;
    if (imgEl.width >= imgEl.height) {
      w = IMG_W; h = Math.round(imgEl.height * IMG_W / imgEl.width);
    } else {
      h = IMG_W; w = Math.round(imgEl.width * IMG_W / imgEl.height);
    }
    createImageBitmap(imgEl, { resizeWidth: w, resizeHeight: h }).then(bm => {
      if (seq !== _galLoadSeq) return;
      imgBitmap = bm;
      if (currentMode === 'analyzer') {   // a photo opened after Reset: the upload box goes away
        document.getElementById('uploadZone').classList.add('hidden');
        setPresetButtonsEnabled(true);
      }
      document.getElementById('canvasContainer').classList.remove('hidden');
      requestAnimationFrame(() => resizeCanvas());
    });
  };
  imgEl.onerror = () => console.warn('Image not found:', path);
  imgEl.src = path;
}

// View layer change
document.getElementById('viewGroup').querySelectorAll('input[type=radio]').forEach(input => {
  input.addEventListener('change', () => {
    document.querySelectorAll('#viewGroup .radio-row').forEach(r => r.classList.remove('active'));
    input.closest('.radio-row').classList.add('active');
    const newLayer = parseInt(input.value);
    _galViewWanted = newLayer;   // kept for the next photos (_galShowKeptView)

    if (newLayer === 2) {
      // Split mode: L1 as base, L2 as overlay
      galleryState.layer = 1;
      setSplitMode(true);
      loadGalleryImage();
      loadSplitImage(galleryState.genId, galleryState.imageIndex);
    } else {
      // Deactivate split – turn off first, clear the bitmap, then load the new image
      setSplitMode(false);
      splitBitmap = null;
      splitInverted = false;
      btnSplitInvert.classList.remove('active');
      galleryState.layer = newLayer;
      loadGalleryImage();
    }
  });
});

// ─── Mode toggle: Analyzer / Gallery ────────────────────────────────────────
let currentMode = 'gallery'; // 'analyzer' | 'gallery'
// Which of the four Analyzer sub-views (mode wheel: 3D Model / Image / Sun Graph / Sky Dome) was
// active right before leaving for Gallery - restored on the way back in setMode('analyzer') below,
// instead of always resetting to Image. skyDomeProjection itself already survives exitSkyDome()
// untouched, so re-entering 'skydome' naturally lands back on whichever of Sky Map/Az-El Chart/
// Planetarium was showing too, no separate tracking needed for that.
let _lastAnalyzerSubView = 'image';

// Gallery keeps its own independent memory of the Display checkboxes (grid/labels/horizon/sun's
// paths/custom date/CHMI data) - captured out of and applied into the live globals (showGrid etc.)
// on every mode transition below, same swap-a-snapshot idiom as _lastAnalyzerSubView above. The
// selected custom date itself (customMonth/customDay) is deliberately NOT part of this - it stays
// one shared value across the whole app, unchanged. Gallery starts with everything off (a clean
// image, no overlays, per the brief); Analyzer's snapshot is seeded with the app's own existing
// defaults so first-run Analyzer behaviour is unchanged.
// analemma stays false in both snapshots' seed values - it's off by default regardless of mode
// (see updateAnalemmaSubrow's comment), not something either mode starts with pre-activated.
let analyzerDisplayState = { grid: true, labels: true, horizon: true, sunArc: true, customArc: true, imgChmi: false, analemma: false };
let galleryDisplayState  = { grid: false, labels: false, horizon: false, sunArc: false, customArc: false, imgChmi: false, analemma: false };
function _captureDisplayState(target) {
  target.grid = showGrid; target.labels = showLabels; target.horizon = showHorizon;
  target.sunArc = showSunArc; target.customArc = showCustomArc; target.imgChmi = showImgChmi;
  target.analemma = showAnalemma;
}
// "Line Opacity" only affects overlay LINES (grid/horizon/sun's paths/custom date/CHMI) - not
// Labels, which are text, not a line. Dim + disable its row whenever none of those five are
// currently active, in either mode - otherwise the slider looks live but has nothing left to
// actually control. Scoped to the main Display panel only (not the section-wide enable/disable
// setDisplaySectionEnabled does for the 3D Model/Sun Graph/Sky Dome sub-views) - called from each
// of the five checkboxes' own change handlers and from _applyDisplayState() below, so it always
// reflects the live state regardless of what changed it.
function updateLineOpacityAvailability() {
  const input = document.getElementById('rngOpacity');
  const row = input.closest('.slider-row');
  if (!row) return;
  const anyActive = showGrid || showHorizon || showSunArc || showCustomArc || showImgChmi;
  row.style.opacity = anyActive ? '' : '0.35';
  row.style.pointerEvents = anyActive ? '' : 'none';
  input.disabled = !anyActive;
}
function _applyDisplayState(src) {
  showGrid = src.grid; showLabels = src.labels; showHorizon = src.horizon;
  showSunArc = src.sunArc; showCustomArc = src.customArc; showImgChmi = src.imgChmi;
  showAnalemma = !!src.analemma;
  document.getElementById('chkGrid').checked = showGrid;
  document.getElementById('chkLabels').checked = showLabels;
  document.getElementById('chkHorizon').checked = showHorizon;
  document.getElementById('chkSunArc').checked = showSunArc;
  document.getElementById('chkCustomArc').checked = showCustomArc;
  document.getElementById('chkImgChmi').checked = showImgChmi;
  const analemmaBtn = document.getElementById('btnAnalemma');
  if (analemmaBtn) { analemmaBtn.classList.toggle('on', showAnalemma); analemmaBtn.setAttribute('aria-checked', String(showAnalemma)); }
  // Keep each checkbox's own dependent UI in sync too, same as their individual change handlers.
  if (typeof syncChmiModeGroupState === 'function') syncChmiModeGroupState();
  if (typeof updateChmiElemSwitch === 'function') updateChmiElemSwitch();
  if (typeof updateCustomDateSubrow === 'function') updateCustomDateSubrow();
  if (typeof updateAnalemmaSubrow === 'function') updateAnalemmaSubrow();
  const legendItem = document.querySelector('[data-band="chmi"]');
  if (legendItem) legendItem.classList.toggle('off', !showImgChmi);
  updateLineOpacityAvailability();
}
// The page loads directly into Gallery (currentMode's own default) without ever calling setMode()
// itself - core.js's showGrid/showLabels/etc. (and index.html's matching `checked` markup) still
// carry Analyzer's "everything on" defaults at this point, so apply Gallery's all-off state once,
// right here, to match on first paint instead of only from the next mode switch onward.
_applyDisplayState(galleryDisplayState);
container.style.cursor = 'default';

function setMode(mode) {
  stopL2Loop();                 // cancel auto-loop when switching modes
  _captureDisplayState(currentMode === 'analyzer' ? analyzerDisplayState : galleryDisplayState);
  currentMode = mode;
  _applyDisplayState(mode === 'analyzer' ? analyzerDisplayState : galleryDisplayState);
  // Swapping the Display globals above doesn't repaint anything by itself - the canvas still shows
  // whatever the LAST draw() actually rendered (the mode being left), and several paths below only
  // redraw conditionally (e.g. the Analyzer branch's own draw3D()/loadGalleryImage() calls are
  // gated on view/layer checks that may both be false, and the sub-view restore further down has
  // no branch at all for the plain 'image' case). An explicit, unconditional draw() here - cheap,
  // and already called redundantly elsewhere in this function - guarantees the canvas reflects the
  // just-applied state immediately, regardless of what those other paths do or skip.
  draw();
  const btnA = document.getElementById('btnModeAnalyzer');
  const btnG = document.getElementById('btnModeGallery');
  const galleryPanel = document.getElementById('galleryPanel');
  const can3dPanel   = document.getElementById('can3dPanel');
  const sidebar = document.getElementById('sidebar');
  const uploadZoneEl = document.getElementById('uploadZone');

  const calibSection = document.getElementById('calibrationSection');

  if (mode === 'analyzer') {
    btnA.className = 'mode-btn active-analyzer';
    btnG.className = 'mode-btn';
    galleryPanel.classList.remove('visible');
    can3dPanel.classList.add('visible');
    sidebar.style.display = '';
    calibSection.classList.remove('calibration-locked');
    if (typeof setDisplaySectionEnabled === 'function') setDisplaySectionEnabled(true);  // normal Analyzer: Display active
    // Analyzer is for calibration work on the Enhanced image - Raw/Split are Gallery-only
    // comparison views. Force back to Enhanced every time Analyzer is entered, even if Raw or
    // Split was left active in Gallery, rather than carrying it over.
    _anaView = 1;   // the bar's view block (gallery-nav.js)
    if (galleryState.layer !== 1 || splitActive) {
      if (splitActive) setSplitMode(false);
      splitBitmap = null;
      splitInverted = false;
      btnSplitInvert.classList.remove('active');
      galleryState.layer = 1;
      _galViewWanted = 1;
      document.querySelector('.radio-row.view-enh input').checked = true;
      document.querySelectorAll('#viewGroup .radio-row').forEach(r => r.classList.remove('active'));
      document.querySelector('.radio-row.view-enh').classList.add('active');
      if (galleryState.genId !== null && galleryState.imageIndex !== null) loadGalleryImage();
    }
    if (!imgBitmap) uploadZoneEl.classList.remove('hidden');
    setPresetButtonsEnabled(imgBitmap !== null);
    document.getElementById('statusWrap').style.display = 'flex';   // info panel in Analyzer
    container.style.cursor = 'none';   // Analyzer draws its own crosshair - correct even before the first mousemove
    draw3D();
    if (typeof updateViewButtons === 'function') updateViewButtons();  // reveal the sub-view wheel, defaulting to Image
    if (typeof updateSunAnimCtl === 'function') updateSunAnimCtl();     // reflect default Sun-path state
    // Restore whichever sub-view (3D Model / Sun Graph / Sky Dome) was active before Gallery took
    // over, instead of always landing back on Image - each enter function calls updateViewButtons()
    // itself, so the wheel ends up pointed at the right one without a second call here.
    if (_lastAnalyzerSubView === '3d' && typeof enterTheater3D === 'function') enterTheater3D();
    else if (_lastAnalyzerSubView === 'sungraph' && typeof enterSunGraph === 'function') enterSunGraph();
    else if (_lastAnalyzerSubView === 'skydome' && typeof enterSkyDome === 'function') enterSkyDome();
  } else {
    // Remember which sub-view was showing before it all gets torn down below.
    if (typeof theaterMode3D !== 'undefined' && theaterMode3D) _lastAnalyzerSubView = '3d';
    else if (typeof sunGraphActive !== 'undefined' && sunGraphActive) _lastAnalyzerSubView = 'sungraph';
    else if (typeof skyDomeActive !== 'undefined' && skyDomeActive) _lastAnalyzerSubView = 'skydome';
    else _lastAnalyzerSubView = 'image';
    if (typeof theaterMode3D !== 'undefined' && theaterMode3D && typeof exitTheater3D === 'function') exitTheater3D();  // leaving Analyzer closes 3D model
    if (typeof sunGraphActive !== 'undefined' && sunGraphActive) exitSunGraph();   // ...and Sun Graph
    if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof exitSkyDome === 'function') exitSkyDome();   // ...and Sky Dome
    if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof exitEclipse === 'function') exitEclipse();   // ...and Eclipse
    if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof exitNightSky === 'function') exitNightSky();   // ...and Night Sky
    if (typeof updateViewButtons === 'function') updateViewButtons();              // hide the sub-toggles
    stopSunAnim();                // leaving Analyzer for Gallery stops the day animation
    document.getElementById('statusWrap').style.display = 'none';   // hidden in Gallery
    // Gallery has no crosshair/readout (see the mousemove handler's own early return) - plain
    // cursor, and the Az/Alt/Day/Time/Dir bar stays visible but permanently idle, same '—'
    // placeholders it already falls back to off-canvas in Analyzer. Reset explicitly here rather
    // than waiting for a mouseleave that won't come, in case real values were left showing from
    // Analyzer at the moment of switching.
    mouseX = -1; mouseY = -1;
    document.getElementById('valAz').textContent   = '—';
    document.getElementById('valAlt').textContent  = '—';
    document.getElementById('valDay').textContent  = '—';
    document.getElementById('valTime').textContent = '—';
    document.getElementById('valDir').textContent  = '—';
    container.style.cursor = 'default';
    btnA.className = 'mode-btn';
    btnG.className = 'mode-btn active-gallery';
    galleryPanel.classList.add('visible');
    can3dPanel.classList.remove('visible');
    sidebar.style.display = '';
    calibSection.classList.add('calibration-locked');
    if (typeof setDisplaySectionEnabled === 'function') setDisplaySectionEnabled(true);  // Gallery: Display always unlocked
    uploadZoneEl.classList.add('hidden');
    if (imgBitmap) document.getElementById('canvasContainer').classList.remove('hidden');
    // the Analyzer's raw scan or real image (gallery-nav.js) is not a Gallery view: the panel's own
    if (!splitActive) {
      const v = document.querySelector('#viewGroup input:checked');
      if (v && v.value !== '2') galleryState.layer = parseInt(v.value, 10);
    }
    if (!FILELIST) {
      loadFilelist();
    } else if (galleryState.genId !== null && galleryState.imageIndex !== null) {
      loadGalleryImage(); // loads correct bitmap, applies preset, redraws
    }
  }
}

// ─── Image sub-view (the default/base Analyzer view) ──────────────────────────
// Not a canvas takeover of its own - it's just the state where none of the other three
// (3D Model theater / Sun Graph / Sky Dome) is active, i.e. the flat 2D scan with its usual
// Display overlays. Exposed as its own enter function so the mode wheel can name and select it
// like the other three, and so updateViewButtons() (render-sungraph.js) always has a real state
// to point the wheel at instead of an implicit "none of the above".
function enterImageView() {
  if (typeof theaterMode3D !== 'undefined' && theaterMode3D && typeof exitTheater3D === 'function') exitTheater3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive && typeof exitSunGraph === 'function') exitSunGraph();
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof exitSkyDome === 'function') exitSkyDome();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof exitEclipse === 'function') exitEclipse();
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof exitNightSky === 'function') exitNightSky();
  if (typeof updateViewButtons === 'function') updateViewButtons();   // also refreshes SSV10M/T visibility
}

// Already in Analyzer (incl. Sun Graph / 3D Model sub-views) → no-op; the graph is part of Analyzer.
// Eclipse and Night Sky are the exceptions: currentMode stays 'analyzer' the whole time either is
// active (each is just a canvas takeover layered on top, same as 3D Model/Sun Graph/Sky Dome), so
// the plain mode-switch above would no-op right past them. Clicking ANALYZER while either is
// showing should fall back to the plain Image sub-view instead of doing nothing.
document.getElementById('btnModeAnalyzer').addEventListener('click', () => {
  // Location/Time zone refresh from the current Gallery selection's preset - every genuine
  // main-menu entry into Analyzer, whichever of the two branches below actually runs (fresh
  // transition from Gallery, or falling back from Eclipse/Night Sky to plain Image).
  _analyzerRefreshLocationFromPreset();
  if (currentMode !== 'analyzer') { setMode('analyzer'); return; }
  const eclipseIsActive = typeof eclipseActive !== 'undefined' && eclipseActive;
  const nightSkyIsActive = typeof nightSkyActive !== 'undefined' && nightSkyActive;
  if ((eclipseIsActive || nightSkyIsActive) && typeof enterImageView === 'function') enterImageView();
});
document.getElementById('btnModeGallery').addEventListener('click', () => {
  if (currentMode === 'gallery') return;
  // setMode('gallery') already exits theaterMode3D itself (first line of its else-branch) - doing
  // it again here, first, used to tear it down before setMode() could capture it into
  // _lastAnalyzerSubView, so returning from Gallery always "forgot" a 3D Model sub-view specifically
  // (Sun Graph/Sky Dome were unaffected, having no such redundant pre-exit).
  setMode('gallery');
});

// ─── Theme toggle ─────────────────────────────────────────────────────────────
(function() {
  const btn = document.getElementById('btnTheme');
  const LIGHT_KEY = 'solargraphyTheme';
  function applyTheme(light) {
    document.body.classList.toggle('light', light);
    btn.textContent = light ? '🌙' : '☀️';
    btn.title = light ? 'Switch to dark theme' : 'Switch to light theme';
    try { localStorage.setItem(LIGHT_KEY, light ? 'light' : 'dark'); } catch(e) {}
  }
  // Restore saved preference
  let saved = 'dark';
  try { saved = localStorage.getItem(LIGHT_KEY) || 'dark'; } catch(e) {}
  applyTheme(saved === 'light');
  btn.addEventListener('click', () => {
    applyTheme(!document.body.classList.contains('light'));
    // Redraw 3D vis with new palette + refresh axis legend swatch colours
    if (typeof draw3D === 'function') { updateAxisLegend(); draw3D(); }
    // Sky Dome picks its palette at draw time too - force a repaint if it's the active view
    // (other views happen to get redrawn via other interactions; this one otherwise wouldn't
    // until something else - e.g. a calibration slider - triggered its own redraw).
    if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof drawSkyDome === 'function') drawSkyDome();
    // Night Sky's own horizon line/N-E-S-W labels also pick their colour (white vs black) from the
    // theme at draw time (_nightSkyDrawHorizon) - same "force a repaint now" reasoning as Sky Dome
    // just above, otherwise they'd stay stale until the next unrelated redraw (e.g. leaving and
    // re-entering the mode, which is what actually happened before this fix).
    if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof drawNightSky === 'function') drawNightSky();
  });
})();

// ─── Time display mode (True / Mean / Standard solar time) ───────────────────
// Label-only switch - never touches geometry (hDeg/pixel positions stay true-solar-native
// everywhere except the Sun Graph's yearly view, which reprojects its own geometry instead).
(function() {
  const btn = document.getElementById('btnTimeMode');
  const menu = document.getElementById('timeModeMenu');
  const MODE_KEY = 'solargraphyTimeMode';

  function applyTimeMode(mode) {
    timeDisplayMode = mode;
    menu.querySelectorAll('.time-mode-item').forEach(el => {
      el.classList.toggle('active', el.dataset.mode === mode);
    });
    try { localStorage.setItem(MODE_KEY, mode); } catch(e) {}
    updateChmiLegendAvailability();
    if (typeof syncSunTimeUI === 'function') syncSunTimeUI();
    draw();
    if (typeof draw3D === 'function') draw3D();
    if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
    // Sky Dome's own hour labels (_skyDomeHourDots) also reproject through displayHour() but live
    // outside draw()/draw3D() - redraw it too when it's the active view, same as the info panel.
    if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof drawSkyDome === 'function') drawSkyDome();
    // The info panel's own Time field (hover AND fallback) also reprojects through displayHour()
    // now - without this it stayed stuck on the previous mode's reading until the next mousemove.
    if (typeof updateInfoReadout === 'function') updateInfoReadout();
  }

  let saved = 'standard';
  try { saved = localStorage.getItem(MODE_KEY) || 'standard'; } catch(e) {}
  timeDisplayMode = saved;
  menu.querySelectorAll('.time-mode-item').forEach(el => {
    el.classList.toggle('active', el.dataset.mode === saved);
  });

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('open');
  });
  menu.querySelectorAll('.time-mode-item').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.remove('open');
      applyTimeMode(el.dataset.mode);
    });
  });
  document.addEventListener('click', () => menu.classList.remove('open'));
})();

// ─── Metadata popup ──────────────────────────────────────────────────────────
function formatMetaDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return MONTH_NAMES[m - 1] + ' ' + d + ' ' + y;
}

function exposureDays(start, end) {
  const ms = new Date(end) - new Date(start);
  return Math.round(ms / 86400000) + ' days';
}

function updateMetaPopup() {
  if (!FILELIST || galleryState.genId === null || galleryState.imageIndex === null) return;
  const gen = FILELIST.generations.find(g => g.id === galleryState.genId);
  if (!gen) return;
  const img = gen.images.find(i => i.index === galleryState.imageIndex);
  if (!img || !img.metadata) return;
  const m = img.metadata;
  document.getElementById('metaTitle').textContent    = `GEN-${galleryState.genId}_${galleryState.imageIndex}`;
  document.getElementById('metaLocation').textContent = m.location      || '—';
  // credits: a row per [role, name] (only photos that have them)
  const cr = document.getElementById('metaCredits');
  cr.innerHTML = '';
  for (const [role, name] of Array.isArray(m.credits) ? m.credits : []) {
    const row = document.createElement('div'), l = document.createElement('span'), v = document.createElement('span');
    row.className = 'meta-row'; l.className = 'meta-label'; v.className = 'meta-val';
    l.textContent = role; v.textContent = name;
    row.append(l, v); cr.appendChild(row);
  }
  document.getElementById('metaStart').textContent    = m.exposure_start ? formatMetaDate(m.exposure_start) : '—';
  document.getElementById('metaEnd').textContent      = m.exposure_end   ? formatMetaDate(m.exposure_end)   : '—';
  document.getElementById('metaDuration').textContent = (m.exposure_start && m.exposure_end)
    ? exposureDays(m.exposure_start, m.exposure_end) : '—';
  _expGapMeta(m);
  _calSegMeta(`GEN-${galleryState.genId}_${galleryState.imageIndex}`);
  _impactMeta(`GEN-${galleryState.genId}_${galleryState.imageIndex}`);
}

// Position an anchored popup (metadata "i", CHMI license "i") below-right of its trigger button,
// clamped to both viewport axes. The page runs with `overflow:hidden` on html/body (no scrolling
// to chase an off-screen element), so without a vertical clamp a popup opened near the bottom of
// the sidebar can render with its lower portion (e.g. the license link) past the visible area -
// visible per its CSS class, but physically unreachable/unclickable. Called after the popup is
// already `.visible` so offsetWidth/offsetHeight reflect its real rendered size.
function positionAnchoredPopup(btn, popup) {
  const rect = btn.getBoundingClientRect();
  const margin = 8;
  const pw = popup.offsetWidth;
  const ph = popup.offsetHeight;
  let left = rect.right + 6;
  if (left + pw > window.innerWidth - margin) left = rect.left - pw - 6;
  left = Math.max(margin, Math.min(left, window.innerWidth - pw - margin));
  let top = rect.bottom + 6;
  if (top + ph > window.innerHeight - margin) top = rect.top - ph - 6;
  top = Math.max(margin, Math.min(top, window.innerHeight - ph - margin));
  popup.style.left = left + 'px';
  popup.style.top  = top  + 'px';
}

function openMetaPopup() {
  updateMetaPopup();
  const btn  = document.getElementById('btnMeta');
  const popup = document.getElementById('metaPopup');
  popup.classList.add('visible');
  positionAnchoredPopup(btn, popup);
  btn.classList.add('active');
}

function closeMetaPopup() {
  document.getElementById('metaPopup').classList.remove('visible');
  document.getElementById('btnMeta').classList.remove('active');
}

document.getElementById('btnMeta').addEventListener('click', (e) => {
  e.stopPropagation();
  const popup = document.getElementById('metaPopup');
  popup.classList.contains('visible') ? closeMetaPopup() : openMetaPopup();
});

document.addEventListener('click', (e) => {
  const popup = document.getElementById('metaPopup');
  if (popup.classList.contains('visible') &&
      !popup.contains(e.target) &&
      e.target.id !== 'btnMeta') {
    closeMetaPopup();
  }
});

// ─── CHMI data license popup (Display → "CHMI data" ⓘ) ────────────────────────
// Same anchored-popup mechanic as the metadata "i" above (openMetaPopup/closeMetaPopup) - reused
// rather than a full-screen modal, since the app has no other modal chrome and the license text
// is short enough to sit in the same lightweight popover.
function openChmiInfoPopup() {
  const btn   = document.getElementById('btnChmiInfo');
  const popup = document.getElementById('chmiInfoPopup');
  popup.classList.add('visible');
  positionAnchoredPopup(btn, popup);
  btn.classList.add('active');
}

function closeChmiInfoPopup() {
  document.getElementById('chmiInfoPopup').classList.remove('visible');
  document.getElementById('btnChmiInfo').classList.remove('active');
}

document.getElementById('btnChmiInfo').addEventListener('click', (e) => {
  e.preventDefault();       // the button sits inside .chk-row-wrap next to the checkbox's <label> -
  e.stopPropagation();      // stop the click from also toggling "CHMI data"
  const popup = document.getElementById('chmiInfoPopup');
  popup.classList.contains('visible') ? closeChmiInfoPopup() : openChmiInfoPopup();
});

document.addEventListener('click', (e) => {
  const popup = document.getElementById('chmiInfoPopup');
  if (popup.classList.contains('visible') &&
      !popup.contains(e.target) &&
      e.target.id !== 'btnChmiInfo') {
    closeChmiInfoPopup();
  }
});

// ─── Collapsible sidebar sections ────────────────────────────────────────────
// One shared handler for every .section-toggle triangle (Generation/Image/View in the left
// Gallery panel, Display/Calibration in the right sidebar, 3D Visualisation/Preset in #can3dPanel -
// see .sidebar-title/.collapsible-section in index.html) - no per-section wiring needed since
// they're all the same toggle-the-parent-section behavior. .sidebar-section and .collapsible-section
// are two different marker classes (not one, see css/style.css) because the latter's containers
// already have their own hand-tuned spacing that .sidebar-section's padding/gap would disturb.
document.querySelectorAll('.section-toggle').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const section = btn.closest('.sidebar-section, .collapsible-section');
    if (!section) return;
    const collapsed = section.classList.toggle('collapsed');
    btn.textContent = collapsed ? '▶' : '▼';
  });
});

