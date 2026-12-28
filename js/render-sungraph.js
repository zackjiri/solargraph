// ─── Sun Graph view ──────────────────────────────────────────────────────────
// Annual sun / twilight chart (à la timeanddate.com), in SOLAR TIME.
// - Year chart: twilight bands (night / astro / nautical / civil / daylight) at 75% opacity.
// - Bottom strip: the band sequence for ONE selected day at 100% opacity, with a centered label.
//   Source day = the day under the cursor when hovering the plot (orange marker → "SELECTED DATE"),
//   otherwise the Custom Path date (green marker → "CUSTOM DATE").
// - Sun-on-paper overlay: green = image lands on the paper, red (suppressed) = ray enters the can
//   but misses. Depends on calibration (kept editable); reuses sunRayState() from render-3d.js.
//
// Sub-mode of Analyzer (analogous to theater): takes over the canvas area, keeps the
// calibration controls live, disables the Display section (not meaningful here).

let sunGraphActive = false;
let sgHoverDay = null;      // day-of-year under cursor while over the plot, else null → custom date
let _sgLayout  = null;      // {px0,py0,pw,ph,laneY,recapH} for cursor hit-testing
let _sgEmphBand  = null;    // legend item hovered → emphasise that band/area
let _sgShowGreen = true;    // legend toggle: show on-paper (green) overlay
let _sgShowRed   = true;    // legend toggle: show enters-but-misses (red) overlay
let _sgShowSeasons = true;  // legend toggle: the equinox and solstice lines (both Sun Graphs)
// CHMI on/off is showImgChmi (core.js/controls.js) - the same Display "CHMI data" checkbox that
// gates the 2D canvas, not a separate Sun Graph-only flag; see setShowImgChmi() in controls.js.

// Shows/hides the Analyzer sub-view wheel (visible only in Analyzer) and keeps it centred on
// whichever of the four is actually active - covers entry paths that don't go through the wheel
// itself (clicking the 3D preview thumbnail, Escape, a stray direct call, etc.). If none of the
// three takeovers (3D Model / Sun Graph / Sky Dome) is active, that IS the Image state - always
// resolves there, never left ambiguous.
function updateViewButtons() {
  const eclipseIsActive = typeof eclipseActive !== 'undefined' && eclipseActive;
  const nightSkyIsActive = typeof nightSkyActive !== 'undefined' && nightSkyActive;
  const sub = document.querySelector('.mode-subrow');
  // Eclipse and Night Sky aren't part of the wheel (each is a top-level mode, see #btnModeEclipse/
  // #btnModeNightSky) - hide the sub-view wheel while either is showing, same as it's hidden outside
  // Analyzer entirely.
  if (sub) sub.style.display = (currentMode === 'analyzer' && !eclipseIsActive && !nightSkyIsActive) ? 'flex' : 'none';

  if (typeof theaterMode3D !== 'undefined' && theaterMode3D) _modeWheelIndex = 0;
  else if (typeof sunGraphActive !== 'undefined' && sunGraphActive) _modeWheelIndex = 2;
  else if (typeof skyDomeActive !== 'undefined' && skyDomeActive) _modeWheelIndex = 3;
  else _modeWheelIndex = 1;   // Image – the neutral base view, and the default on entering Analyzer
  if (typeof _modeWheel !== 'undefined' && _modeWheel) _modeWheel.render();

  // Image-mode legend: only in the plain Analyzer view (not Gallery, not theater/3D/Sun Graph/Sky Dome/Eclipse/Night Sky).
  const imgLeg = document.getElementById('imgLegendWrap');
  const showImgLeg = currentMode === 'analyzer'
    && !(typeof theaterMode3D !== 'undefined' && theaterMode3D)
    && !(typeof sunGraphActive !== 'undefined' && sunGraphActive)
    && !(typeof skyDomeActive !== 'undefined' && skyDomeActive)
    && !eclipseIsActive
    && !nightSkyIsActive;
  if (imgLeg) imgLeg.style.display = showImgLeg ? 'flex' : 'none';

  // Image metadata "i" (top-right canvas corner, see #btnMeta in index.html) - shown in Gallery
  // (any image there may carry metadata) and in the plain Analyzer Image sub-view (same condition
  // as the Image-mode legend above), hidden everywhere else (3D Model/Sun Graph/Sky Dome/Eclipse/
  // Night Sky - none of those are "looking at one photo" in the sense metadata applies to).
  const btnMeta = document.getElementById('btnMeta');
  if (btnMeta) btnMeta.style.display = (currentMode === 'gallery' || showImgLeg) ? 'flex' : 'none';

  // Single chokepoint for every sub-view enter/exit (3D Model, Sun Graph, Sky Dome, Image, Gallery
  // via setMode()) - SSV10M/T (controls.js) are Image-mode-only, same scope as imgLeg just above,
  // so this is exactly where their visibility needs re-checking too.
  if (typeof updateInfoReadout === 'function') updateInfoReadout();
}

function enterSunGraph() {
  if (typeof theaterMode3D !== 'undefined' && theaterMode3D) exitTheater3D();  // mutually exclusive takeovers
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof exitSkyDome === 'function') exitSkyDome();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof exitEclipse === 'function') exitEclipse();
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof exitNightSky === 'function') exitNightSky();

  const container  = document.getElementById('canvasContainer');
  const uploadZone = document.getElementById('uploadZone');
  // The chart is independent of any loaded scan → reveal the canvas area, hide upload zone.
  container.classList.remove('hidden');
  if (uploadZone) uploadZone.classList.add('hidden');

  document.getElementById('sunGraphCanvas').style.display = 'block';
  document.getElementById('mainCanvas').style.pointerEvents = 'none';
  document.getElementById('statusWrap').style.display = 'none';   // analyzer info panel hidden here
  document.getElementById('sgStatusWrap').style.display = 'flex'; // sun graph info panel (top-right)
  document.getElementById('sgLegendWrap').style.display = 'flex'; // legend (bottom corner)
  _sgCursor = null;

  // Set before setDisplaySectionEnabled() below, which refreshes the CHMI controls' grey state
  // via updateChmiLegendAvailability() → syncChmiModeGroupState() - that reads sunGraphActive to
  // decide whether the custom-date/whole-period group should stay dimmed, so it needs to already
  // be current.
  sunGraphActive = true;
  document.getElementById('sgViewSwitch').style.display = 'flex';
  // Display off except Labels, Custom date, and now CHMI data + its element switch (SSV10M/T) -
  // the Sun Graph's own diagram and custom-date strip both render CHMI (core.js's
  // _sgEnsureChmiByDoy/_chmiActiveColor), so those two stay live here too. The custom-date/whole-
  // period sub-toggle stays disabled regardless (see syncChmiModeGroupState()): Sun Graph only
  // ever shows the whole-year overlay, there's no single-day-vs-whole-exposure choice to make.
  _sgApplyDisplayLock();

  if (typeof updateViewButtons === 'function') updateViewButtons();   // sync sub-toggle active states
  resizeSunGraph();
}

// The Analyzer's Display while its Sun Graph shows: Labels, Custom date and the CHMI controls in the
// times view; Labels and Custom date in the length view (CHMI is a time-of-day layer).
function _sgApplyDisplayLock() {
  setDisplaySectionEnabled(false, sgViewMode === 'length'
    ? ['chkLabels', ...CUSTOM_DATE_KEEP_IDS]
    : ['chkLabels', 'chkImgChmi', 'btnChmiElemSwitch', ...CUSTOM_DATE_KEEP_IDS]);
}

function exitSunGraph() {
  document.getElementById('sgViewSwitch').style.display = 'none';
  document.getElementById('sunGraphCanvas').style.display = 'none';
  document.getElementById('sgStatusWrap').style.display = 'none';
  document.getElementById('sgLegendWrap').style.display = 'none';
  document.getElementById('mainCanvas').style.pointerEvents = '';
  sunGraphActive = false;
  if (typeof updateViewButtons === 'function') updateViewButtons();

  if (currentMode === 'analyzer') {
    setDisplaySectionEnabled(true);
    document.getElementById('statusWrap').style.display = 'flex';
    // Restore the empty-state upload zone if no scan is loaded.
    if (!imgBitmap) {
      document.getElementById('uploadZone').classList.remove('hidden');
      document.getElementById('canvasContainer').classList.add('hidden');
    }
  }
}

function resizeSunGraph() {
  if (!sunGraphActive) return;
  _sgFitCanvas();
  drawSunGraph();
}
// Sizes #sunGraphCanvas to the canvas area (also used by Night Sky's Sun Graph).
function _sgFitCanvas() {
  const container = document.getElementById('canvasContainer');
  const cv = document.getElementById('sunGraphCanvas');
  const RES = Math.max(2, Math.ceil(window.devicePixelRatio || 1));   // crisp on HiDPI (see 25_1)
  const cw = container.clientWidth, ch = container.clientHeight;
  cv._res = RES;
  cv.width  = Math.round(cw * RES);
  cv.height = Math.round(ch * RES);
  // Canvas is a replaced element: position:absolute + inset:0 does NOT shrink it to the
  // container (it keeps its attribute size). Pin the CSS box explicitly so the supersampled
  // backing maps 1:1 to the container instead of overflowing (showing only the top-left).
  cv.style.width  = cw + 'px';
  cv.style.height = ch + 'px';
}

// Cumulative day-of-year for the first day of each month (index 0 = Jan 1 = doy 1).
function _monthStartDoy() {
  const starts = [];
  let acc = 1;
  const md = solarMonthDays();
  for (let m = 0; m < 12; m++) { starts.push(acc); acc += md[m]; }
  return starts;  // [1, 32, 60, ...]
}

// Twilight altitude thresholds [deg], on the Sun's TRUE centre altitude. Daylight ends at the
// standard sunset, SUN_HORIZON_ALT_DEG (core.js, -0.841 deg: the upper limb on the horizon with
// refraction taken at the limb) - the same rule Night Sky uses. The twilights are the standard
// -6/-12/-18 deg. Because the day edge sits below the geometric horizon, polar day starts at a lower
// latitude (~65.7 deg) than polar night (~67.4 deg) - a real effect of refraction, shown by every
// almanac. The band boundaries themselves come from core.js solarEvents() (_sgEvents); this table
// stays for the Sky Dome's own darkness cutoff (render-skydome.js).
const _SG_THRESH = { day: SUN_HORIZON_ALT_DEG, civil: -6, naut: -12, astro: -18 };
// Band colours (meaning-bearing → same in both themes; approx. timeanddate palette).
const _SG_BANDS = { night: '#1c2a35', astro: '#39505f', naut: '#5a7588', civil: '#9cbdd2', day: '#cfe8f6' };

// The day's band boundaries in true solar hours, from the app's one shared computation
// (core.js solarEvents: each boundary at its own instant, the same as Night Sky): {day, civ, naut,
// astro}, each {rise, set, eotRise, eotSet} - rise 0/set 24 when the Sun stays above that level all
// day (the band reaches midnight), rise = set = 12 when it never gets there.
function _sgEvents(doy) {
  return {
    day: solarEvents(doy, 'day'), civ: solarEvents(doy, 'civil'),
    naut: solarEvents(doy, 'nautical'), astro: solarEvents(doy, 'astro'),
  };
}

// Day-of-year → "Jul 15".
function _sgDoyMD(doy) {
  return doyToString(Math.max(1, Math.min(solarDaysInYear(), Math.round(doy))));
}
function _sgDoyLabel(doy) { return _sgDoyMD(doy).toUpperCase(); }   // "JUL 15" for the strip

// Any real hour value → "HH:MM", wrapped onto a single 00:00-23:59 clock face. Callers pass this
// values already reprojected through displayHour() (True/Mean/Standard) - that reprojection is a
// straight UTC-offset/equation-of-time ADDITION with no day-rollover awareness of its own (by
// design - it's meant to shift a clock reading, not track which calendar day it lands on), so the
// result routinely lands outside [0,24) - e.g. standard time near the North Pole with a timezone
// far from the local longitude previously showed "SET 35:00" instead of wrapping into the next
// day's "11:00". Wrapping must happen AFTER rounding to the minute, not before: a value like
// 23.99999999 is correctly < 24 going in, but ROUNDS to a whole 24 - wrapping first would leave
// that "24" unwrapped and printed as-is (also the source of the separate "00 vs 24" double-label
// bug on the Sun Graph's own bottom hour axis, see below).
function _sgHM(t) {
  let h = Math.floor(t), m = Math.round((t - h) * 60);
  if (m === 60) { h += 1; m = 0; }
  h = ((h % 24) + 24) % 24;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

// Format a world azimuth (0=N standard convention, same as sunPosition().az) as "123° SE",
// matching the app's own Az/Alt readouts elsewhere (e.g. the 3D panel's tsAzAlt) - no
// hemisphere-relative flip (that flip only applies to the 2D image's pixel-crosshair readout).
function _sgFmtAz(az) { return Math.round(((az % 360) + 360) % 360) + '° ' + azimutToDir(az); }

// Fills the top-right info panel (DATE / SUNRISE-SUNSET / DAYLENGTH) for the active day.
// Solar time, signed-φ with real dates → matches the graph's daylight band exactly.
function updateSunGraphStatus() {
  const dEl = document.getElementById('sgDate');
  if (!dEl) return;
  const phi = effectiveLat() * hemisphere;
  const activeDay = (sgHoverDay !== null) ? sgHoverDay : dayOfYear(customMonth, customDay);
  const delta = sunDeclination(activeDay);
  // Standard sunrise/sunset (core.js solarRiseSet: upper limb, refracted; declination at the event
  // itself) - the same times Night Sky's info panel gives for this day and place.
  const rsT = solarRiseSet(activeDay);
  dEl.textContent = _sgDoyMD(activeDay);
  const rs = document.getElementById('sgRiseSet'), dl = document.getElementById('sgDayLen');
  const rsAz = document.getElementById('sgRiseSetAz');
  if (rsT.polarNight)    { rs.textContent = '—';  dl.textContent = '00:00'; if (rsAz) rsAz.textContent = '—'; }
  else if (rsT.polarDay) { rs.textContent = '—';  dl.textContent = '24:00'; if (rsAz) rsAz.textContent = '—'; }
  else {
    rs.textContent = _sgHM(displayHour(rsT.rise, activeDay, rsT.eotRise)) + ' / ' + _sgHM(displayHour(rsT.set, activeDay, rsT.eotSet));
    // Clock (mean-time) day length: the equation of time drifts between rise and set.
    dl.textContent = _sgHM((rsT.set - rsT.eotSet / 60) - (rsT.rise - rsT.eotRise / 60));
    if (rsAz) {
      const riseAz = sunPosition((rsT.rise - 12) * Math.PI / 12, delta, phi).az;
      const setAz  = sunPosition((rsT.set - 12) * Math.PI / 12, delta, phi).az;
      rsAz.textContent = _sgFmtAz(riseAz) + ' / ' + _sgFmtAz(setAz);
    }
  }
  const op = document.getElementById('sgOnPaper');   // interval the image is on the paper (set by drawSunGraph)
  if (op) op.textContent = _sgFmtRange(_sgActiveOnPaper, activeDay);

  // Legend "Transit" row: culmination time (solar noon, in the active time convention) and the
  // sun's elevation at that moment - same active day as the rest of this panel.
  const trEl = document.getElementById('sgLegendTransit');
  if (trEl) {
    const transitEl = sunPosition(0, delta, phi).el;
    trEl.textContent = _sgHM(displayHour(12, activeDay)) + ' / ' + transitEl.toFixed(1) + '°';
  }
}

// ── Sun-on-paper overlay (green = image on paper, red = ray enters but misses) ──
// Reuses sunRayState(t, ctx) from render-3d.js (the same classifier the time-slider uses),
// generalised from the custom date to any day-of-year. State 2 = green, 1 = red, 0 = none.
const _SG_D2R   = Math.PI / 180;
const _SG_GREEN = 'rgba(80,220,120,0.45)';   // on paper – normal
const _SG_RED   = 'rgba(224,64,64,0.16)';    // enters but misses – suppressed
const _SG_GREEN_HI = 'rgba(80,220,120,0.80)';   // on paper, within the exposure interval – prominent
const _SG_RED_HI   = 'rgba(224,64,64,0.42)';    // enters but misses, within exposure – prominent
const _SG_GREEN_EMPH = 'rgba(80,220,120,0.95)'; // legend hover emphasis
const _SG_RED_EMPH   = 'rgba(224,64,64,0.60)';

// Slightly emphasise a band on legend hover: darken dark colours, lighten light ones.
function _sgShade(hex, emph) {
  if (!emph) return hex;
  let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255, f = 0.25;
  if (lum < 0.5) { r *= (1 - f); g *= (1 - f); b *= (1 - f); }            // darken dark
  else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }    // lighten light
  return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}
let _sgActiveOnPaper = null;                  // on-paper interval [t0,t1] for the active day (panel)

// sunRayState ctx for a real calendar day (signed-φ + real date; path branch uses pathDeclination()
// for the southern-hemisphere sign flip, same as core.js's drawSunArc). halfHmm / halfGap are
// calibration-only.
function _sgRayCtx(doy) {
  return {
    delta:   pathDeclination(doy),
    phi:     effectiveLat(),
    deltaS:  sunDeclination(doy),
    phiS:    effectiveLat() * hemisphere,
    // With a scan loaded use its real aspect; without one fall back to nominal paper aspect
    // (currentHalfHmm would otherwise use the default 300×150 canvas → wrong paper height).
    halfHmm: imgBitmap ? currentHalfHmm() : (scanWmm * PAPER_H / PAPER_W / 2),
    halfGap: (2 * Math.PI - Math.min(2 * Math.PI - 0.01, scanWmm / radius)) / 2,
  };
}

// Contiguous green (state 2) and red (state 1) intervals [t0,t1] (solar time) for one day, with the
// calibration segment of that day (calib-segments.js; the current globals without changes).
function _sgDayRuns(doy, N) {
  return _calSegWith(_calSegForDoy(doy), () => _sgDayRunsAt(doy, N));
}
function _sgDayRunsAt(doy, N) {
  const ctx  = _sgRayCtx(doy);
  const ev = solarEvents(doy, 'day');
  const green = [], red = [];
  if (ev.polarNight) return { green, red, onPaper: null };      // polar night – nothing enters
  const tA = Math.max(0, ev.rise - 0.5), tB = Math.min(24, ev.set + 0.5);
  const push = (st, a, b) => { if (st === 2) green.push([a, b]); else if (st === 1) red.push([a, b]); };
  let prev = sunRayState(tA, ctx), start = tA;
  for (let i = 1; i <= N; i++) {
    const t = tA + (tB - tA) * i / N;
    const st = sunRayState(t, ctx);
    if (st !== prev) { push(prev, start, t); prev = st; start = t; }
  }
  push(prev, start, tB);
  const onPaper = green.length ? [green[0][0], green[green.length - 1][1]] : null;
  return { green, red, onPaper };
}

// Year-wide green/red runs, cached — depend only on calibration + latitude (not hover / date).
let _sgYearRuns = null, _sgYearKey = '';
function _sgEnsureYearRuns() {
  const key = [LAT, hemisphere, yawDeg, pitchDeg, rollDeg, horizonMm, radius, scanWmm,
               canvas.width, canvas.height, solarLeapLayout, solarYear,
               currentExposure ? currentExposure.startYear + '-' + currentExposure.endYear + '-' + currentExposure.startDoy + '-' + currentExposure.endDoy : '',
               _calSegKey()].join(',');
  if (key === _sgYearKey && _sgYearRuns) return _sgYearRuns;
  _sgYearKey  = key;
  _sgYearRuns = new Array(solarDaysInYear() + 1);
  for (let d = 1; d <= solarDaysInYear(); d++) _sgYearRuns[d] = _sgDayRuns(d, 120);  // coarser N over the year
  return _sgYearRuns;
}

// One day's total sunlight in hours (Length view): hitting the paper (green) and hitting the pinhole
// but missing the paper (red), the sums of the day's stretches in _sgEnsureYearRuns
function _sgSunlightLengths(doy) {
  const r = _sgEnsureYearRuns()[doy];
  const sum = (list) => list.reduce((a, iv) => a + (iv[1] - iv[0]), 0);
  return r ? { green: sum(r.green), red: sum(r.red) } : { green: 0, red: 0 };
}

// iv is [t0,t1] in true solar time (see _sgDayRuns) - reproject through displayHour() same as
// the panel's other rows (sgRiseSet, sgLegendTransit) so it also follows the Time mode toggle.
function _sgFmtRange(iv, day) {
  return iv ? (_sgHM(displayHour(iv[0], day)) + ' – ' + _sgHM(displayHour(iv[1], day))) : '—';
}

// Outlined text (canvas-style, for readability over the bands): dark/light halo + fill.
function _sgOutText(ctx, text, x, y, out) {
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = out;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

// Vertical (90°-rotated) label beside a vertical line, starting at the noon line and reading upward.
// rightSide=true places the label to the right (used when the line is near Jan 1 and the left side clips).
function _sgVLabel(ctx, text, x, noonY, color, out, rightSide) {
  ctx.save();
  ctx.translate(rightSide ? x + 3 : x - 10, noonY - 5);
  ctx.rotate(-Math.PI / 2);
  ctx.font = "10px 'Share Tech Mono', monospace";
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillStyle = color;
  _sgOutText(ctx, text, 0, 0, out);
  ctx.restore();
}

// Add a band "lens" polygon (between its upper/lower boundary) as a subpath (for hatch clipping).
function _sgLensSubpath(ctx, up, lo, dayToX, px0, pw, NDAYS) {
  ctx.moveTo(px0, up[1]);
  for (let d = 1; d <= NDAYS; d++) ctx.lineTo(dayToX(d), up[d]);
  ctx.lineTo(px0 + pw, up[NDAYS]);
  ctx.lineTo(px0 + pw, lo[NDAYS]);
  for (let d = NDAYS; d >= 1; d--) ctx.lineTo(dayToX(d), lo[d]);
  ctx.lineTo(px0, lo[1]);
  ctx.closePath();
}

// Runs draw(ctx) five times, each translated vertically by k·ph (k = -2..2), inside a clip to the
// plot rectangle. hourToY is linear, so hourToY(v - 24k) === hourToY(v) + k·ph for any integer k -
// meaning a translated copy of the exact same shape IS the correctly-positioned wrapped geometry,
// not an approximation of it. Any part of a timezone/equation-of-time-shifted element that would
// fall outside [0,24h] on one copy simply gets clipped away there and shows up intact, in the right
// place, on a different copy - so a curve leaving the plot at the top and a shifted copy of that
// same curve entering at the bottom (at the same x) are literally the same curve: the transition
// reads as continuous, never torn or clamped flat against the edge. Used for every element below
// that is reprojected through displayHour() and fed into hourToY() (see docs §21.51).
function _sgWrapDraw(ctx, px0, py0, pw, ph, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(px0, py0, pw, ph);
  ctx.clip();
  for (let k = -2; k <= 2; k++) {
    ctx.save();
    ctx.translate(0, k * ph);
    draw(ctx);
    ctx.restore();
  }
  ctx.restore();
}

// ── Sources ──────────────────────────────────────────────────────────────────
// _sgDraw() draws the chart for a "source": the days of its year and their Sun events, how a true
// solar hour lands on the time axis, the chosen and hovered day, the Sun marker, the caption, and
// optional extra layers. The Solargraph source below is the Analyzer's Sun Graph (exposure,
// sunlight on the paper, CHMI - its own layers, drawn only when src.solar); Night Sky has its own
// (render-nightsky.js). The band boundaries always come from core.js solarEvents*.
let _sgActiveSrc = null;   // the source last drawn (hover/click handlers)

// View switch above the plot (#sgViewSwitch, both Sun Graphs): 'times' = when each band starts
// and ends; 'length' = how long each lasts - the morning and evening parts of every twilight added
// up and stacked from the bottom (day, then civil, nautical and astronomical twilight, night on top
// to 24 h), a 100 % chart of the day. The axes stay; the day strip stays in times. Only the bands
// draw in 'length' (no sunlight on the paper, CHMI, solar noon or Sun/Moon markers; Night Sky adds
// the Moon's hours above the horizon, src.drawLengthExtra), the Display keeps Labels and Custom
// date (Night Sky also Moon), the legend the bands (and Night Sky's Moon).
let sgViewMode = 'times';
// Length [h] of one level's interval (solarEvents form), in clock hours: the equation of time
// drifts between rise and set (as DAYLENGTH in the info panels).
function _sgLen(e) {
  if (e.polarNight) return 0;
  if (e.polarDay) return 24;
  return Math.max(0, Math.min(24, (e.set - e.eotSet / 60) - (e.rise - e.eotRise / 60)));
}

// The day whose pixel column (as _sgDraw's dayCol draws it: [round(dayToX(d)), round(dayToX(d+1))))
// contains plot x; L = src.layout.
function _sgDayAtX(L, nDays, x) {
  const edge = (d) => Math.round(L.px0 + ((d - 1) / nDays) * L.pw);
  let d = Math.floor(1 + (x - L.px0) / L.pw * nDays);
  if (x < edge(d)) d--; else if (x >= edge(d + 1)) d++;
  return Math.max(1, Math.min(nDays, d));
}
// The first and last column are a few px wide at the plot's very edge: a point up to SG_EDGE_PX beside
// the plot counts as in them. Returns x held to the plot, or null further out.
const SG_EDGE_PX = 14;
function _sgPlotX(L, x) {
  return x < L.px0 - SG_EDGE_PX || x > L.px0 + L.pw + SG_EDGE_PX ? null : Math.max(L.px0, Math.min(L.px0 + L.pw, x));
}
function _sgSolarSource() {
  const customDoy = dayOfYear(customMonth, customDay);
  return {
    solar: true, legendId: 'sgLegendWrap',
    nDays: solarDaysInYear(),
    monthStarts: _monthStartDoy,
    // core.js, in the Location's standard time; trueHour: the moment on the day strip (true solar time)
    seasons: () => [0, 1, 2, 3].map((k) => {
      const e = solarSeasonDate(k);
      e.trueHour = trueFromStandard(e.hour, Math.floor(e.doy));
      return e;
    }),
    events: _sgEvents,
    disp: (h, d, e) => displayHour(h, d, e),
    flatNoon: timeDisplayMode === 'true', showNoon: true,
    customDay: customDoy, showCustom: showCustomArc,
    hoverDay: sgHoverDay,
    sunMarker: (typeof show3DCulmination !== 'undefined' && show3DCulmination) ? { d: customDoy, trueHour: sunTimeHours } : null,
    dayLabel: _sgDoyLabel,
    showLabels: showLabels,
    caption: () => {
      // Title (uses current calibration latitude / hemisphere + the active time mode;
      // standard time additionally shows the longitude / UTC offset it depends on)
      const latStr = LAT.toFixed(1) + '° ' + (hemisphere >= 0 ? 'N' : 'S');
      let caption = timeDisplayMode === 'true' ? 'apparent solar time'
                  : timeDisplayMode === 'mean' ? 'mean solar time'
                  : 'standard time';
      caption += ' · Lat ' + latStr;
      if (timeDisplayMode === 'standard') {
        caption += ' · Long ' + LONG.toFixed(1) + '° ' + (lonHemisphere >= 0 ? 'E' : 'W')
                 + ' · UTC' + _fmtTimeZone(timeZoneHours);
      }
      return caption;
    },
    lengthCaption: () => 'day, twilight and night lengths · Lat ' + LAT.toFixed(1) + '° ' + (hemisphere >= 0 ? 'N' : 'S'),
    afterDraw: () => updateSunGraphStatus(),
    redraw: () => drawSunGraph(),
    setHover: (d) => { sgHoverDay = d; },
    isActive: () => sunGraphActive,
  };
}
function drawSunGraph() {
  _sgDraw(document.getElementById('sunGraphCanvas'), _sgSolarSource());
}

let _sgCaptionPlace = null;   // the last source's {key: src.captionKey, place: src.placeCaption} (_sgDraw)
// The hovered day's fast path: _sgDraw keeps the chart before its day-dependent tail on an
// offscreen canvas (_sgFast) with the tail itself; a new day under the cursor then puts the kept chart
// back and runs only the tail, at most once per frame of the browser, for the last day (_sgHoverSoon).
// Any other change redraws the whole chart through _sgDraw and renews what is kept.
// The tail may lean on the context state the chart left (Night Sky's markers inherit the line
// width and colours), so that state is kept with the picture and put back before the tail runs.
const _sgFast = { cv: null, ok: false, src: null, tail: null, canvas: null, st: null };
const _SG_FAST_STATE = ['globalAlpha', 'globalCompositeOperation', 'lineWidth', 'lineCap', 'lineJoin',
  'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'fillStyle', 'strokeStyle',
  'shadowBlur', 'shadowColor', 'shadowOffsetX', 'shadowOffsetY', 'imageSmoothingEnabled'];
function _sgFastKeep(cv, src, tail) {
  const F = _sgFast, c = cv.getContext('2d');
  F.st = { dash: c.getLineDash() };
  for (const k of _SG_FAST_STATE) F.st[k] = c[k];
  if (!F.cv) F.cv = document.createElement('canvas');
  if (F.cv.width !== cv.width || F.cv.height !== cv.height) { F.cv.width = cv.width; F.cv.height = cv.height; }
  const k = F.cv.getContext('2d');
  k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, F.cv.width, F.cv.height); k.drawImage(cv, 0, 0);
  F.ok = true; F.src = src; F.tail = tail; F.canvas = cv;
}
let _sgHoverRaf = 0;
function _sgHoverSoon(src) {
  if (_sgHoverRaf) return;
  _sgHoverRaf = requestAnimationFrame(() => {
    _sgHoverRaf = 0;
    if (!src.isActive()) return;
    const F = _sgFast, cv = F.canvas;
    if (!F.ok || F.src !== src || !cv || F.cv.width !== cv.width || F.cv.height !== cv.height) { src.redraw(); return; }
    const ctx = cv.getContext('2d'), RES = cv._res || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(F.cv, 0, 0);
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    for (const k of _SG_FAST_STATE) ctx[k] = F.st[k];
    ctx.setLineDash(F.st.dash);
    F.tail(src.hoverDay);
  });
}
function _sgDraw(cv, src) {
  if (!cv) return;
  _sgActiveSrc = src;
  // Without a loaded scan, cy is undefined → azElToPixel().py = NaN → the on-paper (green) test
  // always fails. cx/cy/scale cancel out in sunRayState, so any finite cy works; use nominal.
  if (src.solar && !isFinite(cy)) cy = IMG_H / 2;
  const RES = cv._res || 1;
  const ctx = cv.getContext('2d');
  const W = cv.width  / RES;          // logical size
  const H = cv.height / RES;
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const lt = document.body.classList.contains('light');
  const pal = lt ? {
    bg: '#ffffff', plot: '#eef2f6', grid: 'rgba(0,0,0,0.12)',
    border: 'rgba(0,0,0,0.30)', text: '#445a6e', accent: '#8a4400'
  } : {
    bg: '#07090d', plot: '#0b0f15', grid: 'rgba(255,255,255,0.10)',
    border: 'rgba(255,255,255,0.25)', text: '#9fb2c4', accent: '#e8a020'
  };
  const OUT = lt ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.7)';   // year-diagram label outline (canvas style)
  const OUT_LBL = 'rgba(0,0,0,0.80)';   // line labels: always dark outline so white text reads on any band

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // Layout — reserve a lane at the bottom for the future selected-day breakdown bar
  // Title row: "Sun Graph", its caption, and the TIMES | LENGTH switch centred over the plot. The
  // caption stays beside the title unless it would run into the switch; then it gets a line of its
  // own under the title and the plot moves down by that line.
  // the compact layout (js/layout-compact.js): no title (the wheel beside it names the view), narrow
  // margins; in landscape no day strip under the chart (the height goes to the chart) and the
  // TIMES | LENGTH switch in the plot's bottom corner opposite the legend's mark
  const noTitle = typeof _cmpIsOn === 'function' && _cmpIsOn();
  const noStrip = noTitle && innerWidth > innerHeight;
  const mL = noTitle ? 26 : 46, mR = noTitle ? 10 : 18;
  const lengthMode = sgViewMode === 'length';
  const mid = !!src.midnight && !lengthMode;   // the midnight axis (axisDraw below)
  const caption = lengthMode && src.lengthCaption ? src.lengthCaption() : src.caption();
  const sw0 = document.getElementById('sgViewSwitch');
  const plotW = Math.max(10, W - mL - mR);
  let swLeft = sw0 && sw0.offsetWidth && !noStrip ? mL + plotW / 2 - sw0.offsetWidth / 2 : Infinity;
  // compact: controls laid over the canvas's top on the caption's row (the sub-mode wheel at the
  // right in landscape) are a limit too, so the caption with its DST button wraps instead of
  // running under them
  if (noTitle && cv.isConnected && cv.parentElement) {   // (not an exported image's own canvas)
    const cr = cv.getBoundingClientRect();
    for (const el of cv.parentElement.children) {
      if (el === cv || el === sw0 || el.id === 'nsSgDstBtn' || !el.offsetWidth || getComputedStyle(el).position !== 'absolute') continue;
      const r = el.getBoundingClientRect(), l = r.left - cr.left;
      if (r.top - cr.top < 34 && r.bottom - cr.top > 10 && l > mL + 96) swLeft = Math.min(swLeft, l);
    }
  }
  ctx.font = "11px 'Share Tech Mono', monospace";
  // src.placeCaption: an element after the caption in the times view (Night Sky's DST button), its
  // room src.captionExtraW on the same line
  const capExtra = !lengthMode && src.placeCaption ? (src.captionExtraW || 0) : 0;
  const captionW = ctx.measureText(caption).width;
  // without the title (compact) the caption keeps its place, clear of the wheels laid over the
  // canvas's top in landscape
  const titleW = 96;
  const captionWrap = mL + titleW + captionW + capExtra + 8 > swLeft;
  // Wrapped with an element after it, the caption's line sits 4 px lower, clear of the switch and
  // the sub-mode wheel above it (the element is 18 px tall), and the plot moves down with it.
  const capX = captionWrap ? mL : mL + titleW, capY = captionWrap ? (capExtra ? 54 : 48) : 26;
  const mT = captionWrap ? (capExtra ? 66 : 56) : 44;
  const monthLblH = 20;   // month labels under the plot
  const recapGap  = 8;
  const recapH    = 30;   // selected-day strip
  const chmiStripH = recapH * 0.25;   // CHMI measured-sunshine line, directly above the strip
  const hourAxisH = 16;   // hour ruler (00–22) under the strip
  const mB  = (noStrip ? monthLblH + 4 : monthLblH + recapGap + chmiStripH + recapH + hourAxisH) + (src.bottomPad || 0);   // bottomPad: room for an overlay below the chart
  const px0 = mL, py0 = mT, pw = Math.max(10, W - mL - mR), ph = Math.max(10, H - mT - mB);
  const chmiLaneY = py0 + ph + monthLblH + recapGap;   // top of the CHMI strip line
  const laneY = chmiLaneY + chmiStripH;                // top of the bottom (band) strip
  src.layout = { px0, py0, pw, ph, laneY, recapH, caption: { x: capX, y: capY, w: captionW } };  // for cursor hit-testing in mousemove
  if (src.solar) _sgLayout = src.layout;
  // The TIMES | LENGTH switch: centred over the plot, on the title row (title text centre ~y 21).
  const legRight = src.solar && (typeof currentHalf !== 'undefined' && currentHalf === 'H1');
  if (sw0 && noStrip) {   // landscape compact: the plot's bottom corner, the legend's mark in the other
    const hw = (sw0.offsetWidth || 126) / 2, sh = sw0.offsetHeight || 27;
    sw0.style.left = (legRight ? px0 + hw + 6 : px0 + pw - hw - 6) + 'px';
    sw0.style.top = Math.round(py0 + ph - sh - 6) + 'px';
  } else if (sw0) { sw0.style.left = (px0 + pw / 2) + 'px'; sw0.style.top = Math.round(21 - (sw0.offsetHeight || 27) / 2) + 'px'; }

  // Pin the legend to the plot's bottom corner, on whichever side stays clear of the CHMI
  // data (H1 generations cluster their exposure in Jan-Jun → legend goes bottom-right instead
  // of the default bottom-left). Unknown / H2 generations keep the original left placement.
  const _leg = document.getElementById(src.legendId);
  if (_leg) {
    _leg.style.left       = legRight ? 'auto' : (px0 + 'px');
    _leg.style.right      = legRight ? ((W - (px0 + pw)) + 'px') : 'auto';
    _leg.style.bottom     = (H - (py0 + ph)) + 'px';
    _leg.style.alignItems = legRight ? 'flex-end' : 'flex-start';   // arrow under whichever edge is anchored
  }

  ctx.fillStyle = pal.plot;
  ctx.fillRect(px0, py0, pw, ph);

  // Coordinate helpers — X = day of year (Jan→Dec), Y = hour (0 at bottom, 24 at top)
  const dayToX  = (doy)  => px0 + ((doy - 1) / src.nDays) * pw;
  const hourToY = (hour) => py0 + ph - (hour / 24) * ph;

  // The midnight axis (src.midnight, Night Sky's times view): a column is one night, from noon of day
  // d at the bottom over midnight in the middle to noon of day d + 1 at the top. The layers drawn on
  // the 0-24 h axis are drawn as they are, moved: their upper half (12-24 h) down into the plot's
  // lower half, and their lower half (0-12 h) up into the upper one and a day to the left; the last
  // column's morning, 1 January after the chart's year, repeats the last day's. Single symbols and
  // lines go by place(d, hour) instead, which no seam can cut.
  const axisDraw = (draw) => {
    if (!mid) { draw(); return; }
    const snap = (v) => Math.round(v * RES) / RES, dw = Math.max(1 / RES, snap(pw / src.nDays)), hs = snap(ph / 2);
    for (const [x, y, w, h, tx, ty] of [[px0, py0 + hs, pw, ph - hs, 0, hs], [px0, py0, pw - dw, hs, -dw, hs - ph], [px0 + pw - dw, py0, dw, hs, 0, hs - ph]]) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.translate(tx, ty);
      draw();
      ctx.restore();
    }
  };
  // Day d at clock hour 0..24 -> its column's middle and its row
  const place = (d, hour) => {
    if (mid) { if (hour >= 12) hour -= 12; else { hour += 12; d--; } }
    return { x: dayCenter(d), y: hourToY(hour) };
  };

  // ── Twilight bands (solar time) ──────────────────────────────────────────────
  // Drawn as smooth filled "lenses" (one polygon per level) so there are no per-day seams.
  const NDAYS = src.nDays;

  // Each day's band boundaries (core.js solarEvents, cached).
  const evs = new Array(NDAYS + 1);
  for (let d = 1; d <= NDAYS; d++) evs[d] = src.events(d);

  // Bands at 75% opacity (legend-hovered band emphasised). Night fills the plot; lenses overwrite.
  ctx.save();
  const nightE = _sgEmphBand === 'night';
  // src.dimBands: the Sun bands fade back (Night Sky with Sun off and Moon on, so the Moon reads).
  const bandA = (emph) => emph ? 0.95 : (src.dimBands ? 0.30 : 0.75);
  ctx.globalAlpha = bandA(nightE);
  ctx.fillStyle = _sgShade(_SG_BANDS.night, nightE);
  ctx.fillRect(px0, py0, pw, ph);

  const levels = [
    { key: 'astro', col: _SG_BANDS.astro, ev: 'astro' },
    { key: 'naut',  col: _SG_BANDS.naut,  ev: 'naut' },
    { key: 'civil', col: _SG_BANDS.civil, ev: 'civ' },
    { key: 'day',   col: _SG_BANDS.day,   ev: 'day' },
  ];
  const lensByKey = {};   // boundary polygons per band, reused for the legend-hover hatch
  for (const lv of levels) {
    const up = new Array(NDAYS + 1), lo = new Array(NDAYS + 1);
    for (let d = 1; d <= NDAYS; d++) {
      const e = evs[d][lv.ev];
      // src.disp() reprojects the true-solar boundary onto the selected time convention -
      // identity in True mode, a per-day wave in Mean/Standard mode, with the equation of time at
      // the event itself. Raw, unclamped - _sgWrapDraw below reveals whichever wrapped copy belongs
      // on-screen instead of this boundary being flattened against the plot's top/bottom edge.
      // A level never reached (rise = set = 12) collapses to a zero-width point at noon.
      if (lengthMode) {   // stacked from the bottom: the level's whole interval, morning + evening
        up[d] = hourToY(_sgLen(e)); lo[d] = hourToY(0);
        continue;
      }
      up[d] = hourToY(src.disp(e.set, d, e.eotSet));    // upper boundary (toward later hours / top)
      lo[d] = hourToY(src.disp(e.rise, d, e.eotRise));  // lower boundary (toward earlier hours / bottom)
    }
    lensByKey[lv.key] = { up, lo };
    const e = _sgEmphBand === lv.key;
    ctx.globalAlpha = bandA(e);
    ctx.fillStyle = _sgShade(lv.col, e);
    axisDraw(() => _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
      c.beginPath();
      _sgLensSubpath(c, up, lo, dayToX, px0, pw, NDAYS);
      c.fill();
    }));
  }
  ctx.restore();

  // ── Sun-on-paper overlay (green hits paper, red enters-but-misses) ────────────
  // Within the current gallery image's exposure interval the areas are drawn more prominently.
  // (No exposure for "load new image" uploads → uniform normal opacity, no boundaries.)
  const exp = (src.solar && typeof currentExposure !== 'undefined') ? currentExposure : null;
  // Inclusive of endDoy - that's the day the paper was retrieved, still genuinely exposed (and
  // still real CHMI data, not a timezone-rollover artifact); see the exposure-end boundary line
  // below, which is drawn one day further out to match.
  const inExp = exp
    ? (exp.startDoy <= exp.endDoy
        ? (d) => d >= exp.startDoy && d <= exp.endDoy
        : (d) => d >= exp.startDoy || d <= exp.endDoy)      // exposure wrapping across year-end
    : () => false;
  const timeLayers = !lengthMode;   // layers placed in time of day: not in the length view
  const yearRuns = src.solar ? _sgEnsureYearRuns() : [];
  const redCol   = (hi) => _sgEmphBand === 'red'   ? _SG_RED_EMPH   : (hi ? _SG_RED_HI   : _SG_RED);
  const greenCol = (hi) => _sgEmphBand === 'green' ? _SG_GREEN_EMPH : (hi ? _SG_GREEN_HI : _SG_GREEN);
  if (src.solar && timeLayers) _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
    for (let d = 1; d <= NDAYS; d++) {
      const r = yearRuns[d]; if (!r) continue;
      const x0 = dayToX(d), w = Math.max(1, dayToX(d + 1) - x0 + 1);
      const hi = inExp(d);
      const dt0 = (h) => hourToY(src.disp(h, d));   // true-solar boundary → display axis, raw/unclamped
      if (_sgShowRed) {
        c.fillStyle = redCol(hi);
        for (const iv of r.red)   c.fillRect(x0, dt0(iv[1]), w, dt0(iv[0]) - dt0(iv[1]));
      }
      if (_sgShowGreen) {
        c.fillStyle = greenCol(hi);
        for (const iv of r.green) c.fillRect(x0, dt0(iv[1]), w, dt0(iv[0]) - dt0(iv[1]));
      }
    }
  });
  // Length view: each day's total from the bottom, sunlight on the paper (green) and, stacked on it,
  // through the pinhole but past the paper (red), so the red's top is the time the Sun entered the
  // can; inside the day's band, brighter within the exposure, switched and emphasised by the legend
  if (src.solar && lengthMode) {
    for (let d = 1; d <= NDAYS; d++) {
      if (!yearRuns[d]) continue;
      const L = _sgSunlightLengths(d), x0 = dayToX(d), w = Math.max(1, dayToX(d + 1) - x0 + 1), hi = inExp(d);
      if (_sgShowGreen && L.green > 0) { ctx.fillStyle = greenCol(hi); ctx.fillRect(x0, hourToY(L.green), w, hourToY(0) - hourToY(L.green)); }
      if (_sgShowRed && L.red > 0) { ctx.fillStyle = redCol(hi); ctx.fillRect(x0, hourToY(L.green + L.red), w, hourToY(L.green) - hourToY(L.green + L.red)); }
    }
  }

  // ── CHMI measured sunshine overlay (continuous gradient, 10-min resolution) ──
  // Drawn on top of the theoretical green/red overlay - only exists for days covered by the
  // loaded station extract (chmi/GEN-X_Y.json), everywhere else this simply draws nothing.
  // Hidden entirely in True solar time mode: CHMI's own hour field is standard time, and
  // comparing it against reality only makes sense once the axis is in a real-clock convention
  // (Mean/Standard) - see the product decision in the project notes.
  if (src.solar && timeLayers && showImgChmi && timeDisplayMode !== 'true') {
    const chmiByDoy = _sgEnsureChmiByDoy();
    if (chmiByDoy) {
      // Reuse inExp's [start,end] clip (not just its highlight styling) so the CHMI columns end
      // flush with the white "exposure end" line instead of spilling past it - which can happen
      // because the +time_offset_utc shift rolls some UTC samples from the day after the last
      // extracted day into the local calendar day right after endDoy (present in the data, but
      // genuinely past the exposure interval, unlike endDoy itself - see _imgChmiDayList).
      const alpha = _sgEmphBand === 'chmi' ? 0.95 : 0.85;
      // Sunshine duration only ever exists during daylight by definition, so it's worth clipping
      // to the astro-twilight window (below) to skip meaningless all-zero night data. Temperature
      // is measured around the clock, though - unlike sunshine, its overlay draws the full day
      // unclipped.
      const clipToDaylight = chmiActiveElement !== 'T';
      _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
        for (const [d, samples] of chmiByDoy) {
          if (d < 1 || d > NDAYS || !inExp(d)) continue;
          // Only draw between the start/end of "night" (astro-twilight boundary), with the twilight
          // band itself as a reserve margin beyond the model's own sunrise/sunset - real light can
          // arrive slightly earlier/later than the geometric model. Deep night is skipped outright:
          // the sensor reads ~0 there anyway, so drawing it would only add visual noise. Skipped
          // entirely for temperature - see clipToDaylight above.
          const ea = evs[d].astro;
          const hMin = clipToDaylight ? ea.rise : 12, hMax = clipToDaylight ? ea.set : 12;
          const x0 = dayToX(d), w = Math.max(1, dayToX(d + 1) - x0 + 1);
          for (const [hour, sec] of samples) {
            if (sec === null) continue;
            // hour is standard time (native to the CHMI data); convert to the true-solar
            // equivalent for this day to test the astro-twilight window and to position it
            // correctly on the (possibly reprojected) display axis.
            const trueHour = trueFromStandard(hour, d);
            if (clipToDaylight && (trueHour < hMin || trueHour > hMax)) continue;
            const y0 = hourToY(src.disp(trueHour + 1 / 6, d)), y1 = hourToY(src.disp(trueHour, d));
            c.fillStyle = _chmiActiveColor(sec, alpha);
            c.fillRect(x0, y0, w, Math.max(1, y1 - y0));
          }
        }
      });
    }
  }

  if (src.drawExtra && timeLayers) axisDraw(() => src.drawExtra(ctx, { px0, py0, pw, ph, dayToX, hourToY, NDAYS, evs }));
  // A source's own layer in the length view (Night Sky: the Moon's hours above the horizon).
  if (src.drawLengthExtra && lengthMode) src.drawLengthExtra(ctx, { px0, py0, pw, ph, dayToX, hourToY, NDAYS });

  // ── Legend hover: lightly diagonal-hatch the hovered band's region ────────────
  if (_sgEmphBand) axisDraw(() => {
    ctx.save();
    // lensByKey's up/lo (and the green/red dt0 below) are now the raw, unclamped hourToY values
    // (see the twilight-band loop above) - this hover hatch is a cosmetic secondary overlay, not
    // worth the full multi-copy wrap treatment (that trick doesn't compose cleanly with an evenodd
    // clip built from several band subpaths at once), so it's simply bounded to the plot rect: any
    // part of a wrapped boundary that would fall outside just doesn't get hatched, rather than
    // reappearing on the other side. The core geometry (bands/overlays/lines above) still wraps
    // correctly regardless - only this hover highlight uses the simpler approximation.
    ctx.beginPath();
    ctx.rect(px0, py0, pw, ph);
    ctx.clip();
    ctx.beginPath();
    const addLens = (k) => { const L = lensByKey[k]; if (L) _sgLensSubpath(ctx, L.up, L.lo, dayToX, px0, pw, NDAYS); };
    let ok = true;
    if (_sgEmphBand === 'day')        addLens('day');
    else if (_sgEmphBand === 'civil') { addLens('civil'); addLens('day'); }
    else if (_sgEmphBand === 'naut')  { addLens('naut');  addLens('civil'); }
    else if (_sgEmphBand === 'astro') { addLens('astro'); addLens('naut'); }
    else if (_sgEmphBand === 'night') { ctx.rect(px0, py0, pw, ph); addLens('astro'); }
    else if (_sgEmphBand === 'green' || _sgEmphBand === 'red') {
      const key = _sgEmphBand;
      for (let d = 1; d <= NDAYS; d++) {
        const r = yearRuns[d]; if (!r) continue;
        const x0 = dayToX(d), w = Math.max(1, dayToX(d + 1) - x0 + 1);
        const dt0 = (h) => hourToY(src.disp(h, d));
        for (const iv of (key === 'green' ? r.green : r.red))
          ctx.rect(x0, dt0(iv[1]), w, dt0(iv[0]) - dt0(iv[1]));
      }
    } else ok = false;
    if (ok) {
      ctx.clip('evenodd');
      ctx.strokeStyle = lt ? 'rgba(0,0,0,0.20)' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let s = -ph; s < pw; s += 7) { ctx.moveTo(px0 + s, py0 + ph); ctx.lineTo(px0 + s + ph, py0); }
      ctx.stroke();
    }
    ctx.restore();
  });

  // ── Gridlines (subtle, on top of bands) + axis labels ────────────────────────
  ctx.font = "10px 'Share Tech Mono', monospace";
  ctx.textBaseline = 'middle';
  for (let h = 0; h <= 24; h += 2) {
    const y = hourToY(h);
    ctx.strokeStyle = pal.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px0, y); ctx.lineTo(px0 + pw, y); ctx.stroke();
    if (h < 24) {   // omit the "24" label (coincides with the top border)
      ctx.fillStyle = pal.text; ctx.textAlign = 'right';
      _sgOutText(ctx, String(mid ? (h + 12) % 24 : h).padStart(2, '0'), px0 - 6, y, OUT);
    }
  }
  const starts = src.monthStarts();
  ctx.textBaseline = 'alphabetic';
  for (let m = 0; m < 12; m++) {
    const x = dayToX(starts[m]);
    ctx.strokeStyle = pal.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, py0); ctx.lineTo(x, py0 + ph); ctx.stroke();
    const nextDoy = (m < 11) ? starts[m + 1] : NDAYS + 1;
    ctx.fillStyle = pal.text; ctx.textAlign = 'center';
    _sgOutText(ctx, MONTH_NAMES[m], dayToX((starts[m] + nextDoy) / 2), py0 + ph + 15, OUT);
  }

  // Solar noon line - flat at true solar noon (True mode, matches the axis exactly). In
  // Mean/Standard mode the axis is reprojected, so true noon's OWN value on that axis drifts
  // with the equation of time across the year → the line waves instead of staying flat.
  ctx.strokeStyle = '#e04040'; ctx.lineWidth = 1.5;
  const showNoon = src.showNoon && timeLayers;
  if (!showNoon) { /* the Sun is switched off, or the length view */ }
  else if (src.flatNoon) {
    const yFlat = hourToY(12);
    ctx.beginPath();
    ctx.moveTo(px0, yFlat); ctx.lineTo(px0 + pw, yFlat);
    ctx.stroke();
  } else {
    // Raw/unclamped - wrapped via _sgWrapDraw so the line reappears at the opposite edge instead
    // of running off-canvas where the equation of time (+ timezone) pushes true noon past 0h/24h,
    // and so it stays one continuous stroke (no seam) across that crossing.
    axisDraw(() => _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
      c.beginPath();
      for (let d = 1; d <= NDAYS; d++) {
        const y = hourToY(src.disp(12, d));
        if (d === 1) c.moveTo(dayToX(d), y); else c.lineTo(dayToX(d), y);
      }
      c.stroke();
    }));
  }
  let lineAvoid = [];   // points of the midnight label, for the names along src.drawLines
  if (showNoon && mid) {
    // Midnight axis: solar noon runs along the plot's edges, so the line to read is solar midnight,
    // dashed, waving about the middle by the same equation of time (and zone offset).
    const row = (d) => (((src.disp(24, d) + 12) % 24) + 24) % 24;
    ctx.save();
    ctx.beginPath(); ctx.rect(px0, py0, pw, ph); ctx.clip();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let d = 1, was = null; d <= NDAYS; d++) {
      const r = row(d), x = dayToX(d);
      if (was === null || Math.abs(r - was) > 12) ctx.moveTo(x, hourToY(r)); else ctx.lineTo(x, hourToY(r));
      was = r;
    }
    ctx.stroke();
    if (src.showLabels) {
      ctx.fillStyle = '#ffffff'; ctx.font = "10px 'Share Tech Mono', monospace";
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      const lw = ctx.measureText('solar midnight').width, ly = hourToY(row(NDAYS)) + 12;
      _sgOutText(ctx, 'solar midnight', px0 + pw - 4, ly, OUT_LBL);
      for (let i = 0; i <= 6; i++) lineAvoid.push([px0 + pw - 4 - lw * i / 6, ly - 4]);
    }
    ctx.restore();
  }
  if (showNoon && !mid && src.showLabels) {   // the caption is a label → controlled by Display "Labels"
    // The line is the sun's meridian transit in every mode (flat on the apparent
    // axis, waving by the equation of time (+ longitude offset) on the others),
    // so it carries the same name everywhere. "Midday" (12:00 civil) would be a
    // different, flat reference line - not this one.
    const noonLabel = 'solar noon';
    ctx.fillStyle = '#ffffff'; ctx.font = "10px 'Share Tech Mono', monospace";
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    // OUT_LBL (always black), not OUT (flips to white in light mode) - this label's fill is
    // always white regardless of theme (like "custom date"/exposure labels below), so it needs
    // the always-dark outline to stay readable; OUT is only correct paired with pal.text (the
    // hour-axis/month labels above, whose fill itself flips with the theme).
    _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
      const yEdge = hourToY(src.disp(12, NDAYS));
      _sgOutText(c, noonLabel, px0 + pw - 4, yEdge + 12, OUT_LBL);
    });
  }

  // A source's lines over the bands and the grid (Night Sky: the planets).
  if (src.drawLines && timeLayers) src.drawLines(ctx, { px0, py0, pw, ph, dayToX, hourToY, NDAYS, outline: OUT_LBL, avoid: lineAvoid });

  // Plot border
  ctx.strokeStyle = pal.border; ctx.lineWidth = 1.5;
  ctx.strokeRect(px0, py0, pw, ph);

  // Where a vertical line's label starts: solar noon in the times view, half the day's length in
  // the length view (the middle of the day band).
  // On the midnight axis in the morning daylight (08 h), off the night's own lines.
  const labelY = (d) => lengthMode ? hourToY(_sgLen((evs[d] || src.events(d)).day) / 2) : mid ? hourToY(20) : hourToY(src.disp(12, d));

  // ── Exposure interval boundaries: white verticals spanning only the daylight zone ─
  if (exp) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    const expLbl = ['exposure start', 'exposure end'];
    // Nudged outward past the matrix's own edge column, not sitting flush on it: the sun-on-paper
    // and CHMI cells both render 1px wider than their day's true right edge (dayToX(d+1)+1 - see
    // their own "+1" padding, added to avoid an antialiasing seam between adjacent day columns),
    // and a stroked line is centred on its path, so half of *this* line's own width bleeds inward
    // too - left uncorrected, both boundaries end up overlapping the outermost data column instead
    // of framing it from outside. 2px clears both effects at once with a bit to spare.
    const LINE_MARGIN = 2;
    [exp.startDoy, exp.endDoy].forEach((doy, i) => {
      const ed = solarEvents(doy, 'day');   // daylight span [h]
      if (ed.polarNight) return;
      // endDoy is inclusive (see _imgChmiDayList/inExp above) - its own column is still "inside"
      // the exposure, so the "exposure end" line sits at that day's right edge (= the next day's
      // left edge) rather than its left edge, same as the start line sits at the start day's own
      // (left) edge.
      const x = i === 0 ? dayToX(doy) - LINE_MARGIN : dayToX((doy % NDAYS) + 1) + LINE_MARGIN;
      _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
        c.beginPath();
        if (lengthMode) { c.moveTo(x, hourToY(_sgLen(ed))); c.lineTo(x, hourToY(0)); }   // the day's length
        else {
          c.moveTo(x, hourToY(src.disp(ed.set, doy, ed.eotSet)));
          c.lineTo(x, hourToY(src.disp(ed.rise, doy, ed.eotRise)));
        }
        c.stroke();
        if (src.showLabels) _sgVLabel(c, expLbl[i], x, labelY(doy), '#ffffff', OUT_LBL, doy < 10);
      });
    });
  }

  // ── Calibration change: the can turned during the exposure (calib-segments.js) ──
  if (src.solar) _expGapSgDraw(ctx, { px0, py0, pw, ph, dayToX, showLabels: src.showLabels });   // exposure-gap.js
  if (src.solar) _calSegSgDraw(ctx, { px0, py0, pw, ph, dayToX, showLabels: src.showLabels });

  // ── Equinoxes and solstices: a dashed vertical line at the exact moment of each (src.seasons:
  // [{k, month, day, hour, doy}], doy fractional on the chart's own day axis), yellow for the
  // equinoxes, blue for the local winter and red for the local summer solstice (the colours of the
  // Sun's paths), labelled "equinox" / "solstice"; the time is in the day strip's date label when
  // that day is shown. Legend item "Equinox / solstice" turns them off (_sgShowSeasons).
  if (_sgShowSeasons && src.seasons) {
    const emph = _sgEmphBand === 'seasons';
    ctx.save();
    ctx.beginPath(); ctx.rect(px0, py0, pw, ph); ctx.clip();
    for (const e of src.seasons()) {
      if (!(e.doy >= 1 && e.doy < NDAYS + 1)) continue;
      const winter = (e.k === 3) === (hemisphere >= 0);
      const col = e.k % 2 === 0 ? '#ffdc3c' : winter ? '#3cb4ff' : '#ff643c';
      const x = Math.round(dayToX(e.doy)) + 0.5, d = Math.floor(e.doy);
      ctx.strokeStyle = col; ctx.lineWidth = emph ? 2 : 1; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x, py0); ctx.lineTo(x, py0 + ph); ctx.stroke();
      ctx.setLineDash([]);
      if (src.showLabels) {
        // Same style as the "custom date" and exposure labels (_sgVLabel, dark outline) in a light tint
        // of the line's colour, on a whole pixel (x is the line's half-pixel centre: text there
        // blurs); right of the line when the Custom date's label (left of its column) would cover it.
        const lcol = e.k % 2 === 0 ? '#ffec8a' : winter ? '#a8dcff' : '#ffab96';
        const right = src.showCustom && Math.abs(d - src.customDay) <= 3;
        _sgVLabel(ctx, e.k % 2 === 0 ? 'equinox' : 'solstice', (right ? x + 23 : x) - 0.5, labelY(d), lcol, OUT_LBL, false);
      }
    }
    ctx.restore();
  }

  // ── Day markers in the plot ──────────────────────────────────────────────────
  // A day is the column [dayToX(d), dayToX(d+1)], snapped to whole pixels (as the Night Sky Moon
  // columns); the custom-date and hovered-day markers fill exactly that column (at least 1 px), and
  // the Sun/Moon markers sit in its middle.
  const dayCol = (d) => { const x0 = Math.round(dayToX(d)), x1 = Math.round(dayToX(d + 1)); return { x0, w: Math.max(1, x1 - x0) }; };
  const dayCenter = (d) => { const c = dayCol(d); return c.x0 + c.w / 2; };
  const customDoy = src.customDay;
  // Green column at the Custom Path date (toggled by the Display "Custom date" checkbox).
  if (src.showCustom && customDoy >= 1) {   // (the night before 1 January has no column)
    const col = dayCol(customDoy), x = col.x0;
    ctx.fillStyle = '#50dc78';
    ctx.fillRect(col.x0, py0, col.w, ph);
    if (src.showLabels) {
      _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
        _sgVLabel(c, 'custom date', x, labelY(customDoy), '#ffffff', OUT_LBL, customDoy < 10);
      });
    }
  }
  // Everything from here on depends on the hovered day (its column, the day strip, the hour axis, the
  // legend's times, the info panel): it is the tail, and the chart drawn so far is kept
  // (_sgFastKeep), so a new hovered day only puts the kept chart back and draws the tail again
  // (_sgHoverSoon) instead of the whole chart.
  const tail = (hov) => {
    // Semi-transparent orange column at the cursor-hovered day.
    if (hov !== null) {
      const col = dayCol(hov);
      ctx.fillStyle = 'rgba(232,160,32,0.55)';
      ctx.fillRect(col.x0, py0, col.w, ph);
    }
    // Source-drawn markers (Night Sky: the Sun and the Moon as in the Planetarium).
    if (src.drawMarkers && timeLayers) src.drawMarkers(ctx, { px0, py0, pw, ph, dayToX, place });
    // ── Sun marker (Sun path / custom date): same symbol as on the canvas, at the slider's solar time ─
    if (src.sunMarker && timeLayers) {
      _sgWrapDraw(ctx, px0, py0, pw, ph, (c) => {
        const sx = dayCenter(src.sunMarker.d), sy = hourToY(src.disp(src.sunMarker.trueHour, src.sunMarker.d));
        const glR = 11;
        const glow = c.createRadialGradient(sx, sy, 0, sx, sy, glR);
        glow.addColorStop(0, 'rgba(232,160,32,0.65)'); glow.addColorStop(1, 'rgba(232,160,32,0)');
        c.fillStyle = glow; c.fillRect(sx - glR, sy - glR, glR * 2, glR * 2);
        c.beginPath(); c.arc(sx, sy, 4.5, 0, Math.PI * 2);
        c.fillStyle = '#e8a020'; c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1; c.stroke();
      });
    }

    // ── Selected-day strip (100% opacity) + centered date label ───────────────────
    const activeDay = (hov !== null) ? hov : customDoy;
    const sw = src.events(activeDay);
    // The strip is the active day in TRUE solar time, 0-24 h, noon in the middle, in every time
    // mode: the whole day (night - dawn - day - dusk - night) always fits, however far the Time zone
    // is from the longitude (at UTC+10 in Europe the clock sunset falls after midnight). Only the
    // hour labels under it show the selected convention (see the hour axis below). Every data layer
    // (bands, sun on the paper, CHMI via trueFromStandard) is placed by its true solar hour.
    // On the midnight axis the strip is the active night: the day's second half (noon to midnight) on
    // the left, the next day's first half on the right, each drawn by its own xh.
    const xh = (h) => px0 + (h / 24) * pw;
    const parts = mid ? [{ day: activeDay, t0: 12, t1: 24, xh: (h) => xh(h - 12), x: px0 }, { day: activeDay + 1, t0: 0, t1: 12, xh: (h) => xh(h + 12), x: px0 + pw / 2 }] : null;
    const xhData = (trueH) => xh(Math.max(0, Math.min(24, trueH)));

    if (noStrip) {   // no strip (landscape compact): the sun on the paper still feeds the panel
      if (src.solar) _sgActiveOnPaper = _sgDayRuns(activeDay, 240).onPaper;
    } else {
    // ── CHMI strip line (directly above the day strip) ────────────────────────────
    // Always spans the full 0-24h width, even for a day with no measured data at all (e.g. a
    // day outside the station's coverage window) - only the coloured cells are data-dependent.
    if (src.solar && showImgChmi && timeDisplayMode !== 'true') {
      const chmiByDoy   = _sgEnsureChmiByDoy();
      const daySamples  = chmiByDoy ? chmiByDoy.get(activeDay) : null;
      if (daySamples) {
        const calpha = _sgEmphBand === 'chmi' ? 0.95 : 0.85;
        for (const [hour, sec] of daySamples) {
          if (sec === null) continue;
          const trueHour = trueFromStandard(hour, activeDay);
          const xl = xhData(trueHour), xr = xhData(trueFromStandard(hour + 1 / 6, activeDay));
          ctx.fillStyle = _chmiActiveColor(sec, calpha);
          ctx.fillRect(xl, chmiLaneY, Math.max(1, xr - xl), chmiStripH);
        }
      }
      ctx.strokeStyle = pal.border; ctx.lineWidth = 1; ctx.strokeRect(px0, chmiLaneY, pw, chmiStripH);
    }

    ctx.fillStyle = _sgShade(_SG_BANDS.night, _sgEmphBand === 'night'); ctx.fillRect(px0, laneY, pw, recapH);
    const seg = (key, col, e, at = xh) => {
      if (e.polarNight) return;
      const xl = at(Math.max(0, Math.min(24, e.rise))), xr = at(Math.max(0, Math.min(24, e.set)));
      ctx.fillStyle = _sgShade(col, _sgEmphBand === key); ctx.fillRect(xl, laneY, xr - xl, recapH);
    };
    if (src.stripBands !== false) {   // Night Sky with Sun off and Moon on: only the Moon on the strip
      const segs = (ev, at) => {
        seg('astro', _SG_BANDS.astro, ev.astro, at); seg('naut', _SG_BANDS.naut, ev.naut, at);
        seg('civil', _SG_BANDS.civil, ev.civ, at);   seg('day',  _SG_BANDS.day,  ev.day, at);
      };
      if (mid) for (const p of parts) {
        ctx.save(); ctx.beginPath(); ctx.rect(p.x, laneY, pw / 2, recapH); ctx.clip();
        segs(src.events(p.day), p.xh); ctx.restore();
      } else segs(sw, xh);
    }
    // Sun-on-paper overlay on the strip (green/red, respecting legend toggles + hover emphasis); also feeds the panel.
    if (src.solar) {
      const activeRuns = _sgDayRuns(activeDay, 240);
      _sgActiveOnPaper = activeRuns.onPaper;
      const segGR = (col, ivs) => {
        ctx.fillStyle = col;
        for (const iv of ivs) { const xl = xhData(iv[0]), xr = xhData(iv[1]); ctx.fillRect(xl, laneY, xr - xl, recapH); }
      };
      if (_sgShowRed)   segGR(_sgEmphBand === 'red'   ? _SG_RED_EMPH   : _SG_RED,   activeRuns.red);
      if (_sgShowGreen) segGR(_sgEmphBand === 'green' ? _SG_GREEN_EMPH : _SG_GREEN, activeRuns.green);
    }
    // thinY/thinH: the thin lane right above the strip (the CHMI line's place), free for a source
    // that has no CHMI (Night Sky draws the Moon there when the strip shows the Sun).
    // It may return { labelAvoid: [[x0, x1], ...] }: spans (icons) the date label keeps clear of.
    // Midnight axis: first each half's areas (g.part 'fill') inside that half, then the symbols
    // ('marks') uncut, each half only those of its own hours g.t0..g.t1.
    let stripExtra = null;
    if (src.drawStripExtra) {
      const g = { activeDay, laneY, recapH, px0, pw, xh, t0: 0, t1: 24, thinY: chmiLaneY, thinH: chmiStripH, border: pal.border };
      if (mid) {
        for (const p of parts) {
          ctx.save(); ctx.beginPath(); ctx.rect(p.x - (p.t0 ? 1 : 0), chmiLaneY - 1, pw / 2 + 1, chmiStripH + recapH + 2); ctx.clip();
          src.drawStripExtra(ctx, { ...g, activeDay: p.day, xh: p.xh, part: 'fill' }); ctx.restore();
        }
        const marks = parts.map(p => src.drawStripExtra(ctx, { ...g, activeDay: p.day, xh: p.xh, t0: p.t0, t1: p.t1, part: 'marks' }));
        stripExtra = { labelAvoid: marks.flatMap(m => (m && m.labelAvoid) || []) };
      } else stripExtra = src.drawStripExtra(ctx, g);
    }
    ctx.strokeStyle = pal.border; ctx.lineWidth = 1; ctx.strokeRect(px0, laneY, pw, recapH);

    // Centered date label — readable on any band (white fill + dark outline).
    let label = (hov !== null)
      ? (mid ? 'SELECTED NIGHT: ' + src.nightLabel(hov) : 'SELECTED DATE: ' + src.dayLabel(hov))
      : (mid ? 'CUSTOM NIGHT: ' + src.nightLabel(customDoy) : 'CUSTOM DATE: ' + src.dayLabel(customDoy));
    // The day of an equinox or solstice: its time after the date, "DEC 21 (SOLSTICE 21:58)", and a
    // vertical line across the strip at that moment, in the colour of its line in the chart (on a
    // dark edge, for the light bands). The strip runs in true solar time: e.trueHour, or the event's
    // clock hour less the day's clock shift (src.disp at true midnight - Night Sky's clock, DST included).
    const season = src.seasons && src.seasons().find(e => Math.floor(e.doy) - (mid && e.hour < 12 ? 1 : 0) === activeDay);
    let seasonX = null;   // the date label keeps clear of the line (labelAvoid below)
    if (season && _sgShowSeasons) {
      const th = season.trueHour !== undefined ? season.trueHour : season.hour - src.disp(0, activeDay);
      const winter = (season.k === 3) === (hemisphere >= 0);
      const x = Math.round(xh((((th + (mid ? 12 : 0)) % 24) + 24) % 24)) + 0.5;
      seasonX = x;
      for (const [col, w] of [['rgba(0,0,0,0.7)', 3.5], [season.k % 2 === 0 ? '#ffdc3c' : winter ? '#3cb4ff' : '#ff643c', 1.5]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(x, laneY + 1); ctx.lineTo(x, laneY + recapH - 1); ctx.stroke();
      }
    }
    if (season) label += ' (' + (season.k % 2 === 0 ? 'EQUINOX ' : 'SOLSTICE ') + _sgHM(season.hour) + ')';
    ctx.font = "bold 11px 'Share Tech Mono', monospace";
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff3b30';   // red, no outline/shadow (contrast on the strip)
    let labelX = px0 + pw / 2;
    const spans = ((stripExtra && stripExtra.labelAvoid) || []).concat(seasonX !== null ? [[seasonX - 3, seasonX + 3]] : []);
    if (spans.length) {
      // over a span: to the side of the spans it covers with more room
      const half = ctx.measureText(label).width / 2 + 6;
      const hit = spans.filter(s => labelX + half > s[0] && labelX - half < s[1]);
      if (hit.length) {
        const a = Math.min(...hit.map(s => s[0])), b = Math.max(...hit.map(s => s[1]));
        labelX = (a - px0 >= px0 + pw - b) ? Math.max(px0 + half, a - half) : Math.min(px0 + pw - half, b + half);
      }
    }
    ctx.fillText(label, labelX, laneY + recapH / 2);

    // ── Hour axis under the strip: every 2 h of the selected convention ──────────────
    // The strip stays in true solar time; the ticks sit where the displayed clock (src.disp, one
    // shift for the whole day: zone/longitude offset plus the day's equation of time) reads an even
    // hour, labelled with that hour (wrapped onto 00-23). In True mode that is 00, 02, ... 22 at
    // their own places.
    const axisY = laneY + recapH;
    ctx.strokeStyle = pal.grid; ctx.fillStyle = pal.text; ctx.lineWidth = 1;
    ctx.font = "10px 'Share Tech Mono', monospace";
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const shift = src.disp(0, activeDay);   // displayed hour at true midnight
    for (let H = Math.ceil(shift / 2 - 1e-9) * 2; H - shift < 23.5; H += 2) {
      const x = xh(mid ? (H - shift + 12) % 24 : H - shift);
      ctx.beginPath(); ctx.moveTo(x, axisY); ctx.lineTo(x, axisY + 3); ctx.stroke();
      ctx.fillText(String(((H % 24) + 24) % 24).padStart(2, '0'), x, axisY + 5);
    }

    }

    ctx.fillStyle = pal.accent;
    ctx.font = "bold 14px 'Share Tech Mono', monospace";
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (!noTitle) ctx.fillText('Sun Graph', mL, 26);
    ctx.fillStyle = pal.text; ctx.font = "11px 'Share Tech Mono', monospace";
    ctx.fillText(caption, capX, capY);
    if (_sgCaptionPlace && _sgCaptionPlace.key !== src.captionKey) _sgCaptionPlace.place(null);   // another source's element away
    _sgCaptionPlace = src.placeCaption ? { key: src.captionKey, place: src.placeCaption } : null;
    if (_sgCaptionPlace) _sgCaptionPlace.place(lengthMode ? null : { x: capX + captionW, y: capY });

    _sgUpdateLegendTimes(src, activeDay, evs, lengthMode);

    if (src.afterDraw) src.afterDraw(activeDay);   // keep the info panel in sync with the active day
  };
  _sgFastKeep(cv, src, tail);
  tail(src.hoverDay);
}

// Legend values per band while Custom date is on, for the active day (hovered, else the custom
// date - the same day as the Transit row): in the times view the band's start / end in the shown
// convention (Daylight = sunrise / sunset, a twilight = its dawn start / dusk end, Night = astronomical
// dusk / dawn), in the length view how long the band lasts (morning + evening). '—' for a level
// the Sun doesn't reach or never leaves that day. Empty with Custom date off.
function _sgUpdateLegendTimes(src, d, evs, lengthMode) {
  const ev = evs[d] || src.events(d);
  const hm = (h, eot) => _sgHM(src.disp(h, d, eot));
  const span = (e) => (e.polarDay || e.polarNight) ? '—' : hm(e.rise, e.eotRise) + ' / ' + hm(e.set, e.eotSet);
  const L = { day: _sgLen(ev.day), civil: _sgLen(ev.civ), naut: _sgLen(ev.naut), astro: _sgLen(ev.astro) };
  const vals = lengthMode ? {
    day: _sgHM(L.day), civil: _sgHM(L.civil - L.day), naut: _sgHM(L.naut - L.civil),
    astro: _sgHM(L.astro - L.naut), night: _sgHM(24 - L.astro),
  } : {
    day: span(ev.day), civil: span(ev.civ), naut: span(ev.naut), astro: span(ev.astro),
    night: (ev.astro.polarDay || ev.astro.polarNight) ? '—' : hm(ev.astro.set, ev.astro.eotSet) + ' / ' + hm(ev.astro.rise, ev.astro.eotRise),
  };
  if (src.solar && lengthMode) { const S = _sgSunlightLengths(d); vals.green = _sgHM(S.green); vals.red = _sgHM(S.red); }   // the sunlight's lengths
  if (src.legendExtra) Object.assign(vals, src.legendExtra(d, lengthMode));   // e.g. Night Sky's Moon
  document.querySelectorAll('#sgLegend .sg-leg-val[data-val]').forEach(el => {
    el.textContent = src.showCustom && vals[el.dataset.val] !== undefined ? vals[el.dataset.val] : '';
  });
}

// ── Wiring ───────────────────────────────────────────────────────────────────
// (Top sub-view switcher is now the wheel in .mode-subrow, wired in controls.js.)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sunGraphActive) exitSunGraph();
});

// TIMES | LENGTH switch (sgViewMode, see its comment). body.sg-length lets the CSS trim the legend
// and Night Sky's Display; the Analyzer's Display is re-locked here.
function setSgViewMode(mode) {
  sgViewMode = mode;
  document.body.classList.toggle('sg-length', mode === 'length');
  const btn = document.getElementById('btnSgView');
  btn.classList.toggle('on', mode === 'length');
  btn.setAttribute('aria-checked', String(mode === 'length'));
  document.querySelectorAll('#sgViewSwitch .sg-view-lbl').forEach(el => el.classList.toggle('dim', el.dataset.v !== mode));
  if (sunGraphActive) { _sgApplyDisplayLock(); drawSunGraph(); updateInfoReadout(); }
  const src = _sgActiveSrc;
  if (src && !src.solar && src.isActive()) { src.redraw(); if (typeof _nsSgReadout === 'function') _nsSgReadout(null); }
}
document.getElementById('btnSgView').addEventListener('click', () => setSgViewMode(sgViewMode === 'times' ? 'length' : 'times'));
document.querySelectorAll('#sgViewSwitch .sg-view-lbl').forEach(el => el.addEventListener('click', () => setSgViewMode(el.dataset.v)));

// Info-panel collapse (▲/▼ arrow only).
let sgStatusCollapsed = false;
function setSgStatusCollapsed(c) {
  sgStatusCollapsed = c;
  const w = document.getElementById('sgStatusWrap'), t = document.getElementById('sgStatusToggle');
  if (w) w.classList.toggle('collapsed', c);
  if (t) t.textContent = c ? '▼' : '▲';   // up = shown, down = hidden
}
(function () {
  const tog = document.getElementById('sgStatusToggle');
  if (tog) tog.addEventListener('click', (e) => { e.stopPropagation(); setSgStatusCollapsed(!sgStatusCollapsed); });
})();

// Legend interaction: hover any item → emphasise that band; click a "Sunlight…" item → toggle it.
(function () {
  const items = document.querySelectorAll('#sgLegend .sg-leg-item');
  items.forEach((el) => {
    const band = el.dataset.band;
    const redraw = () => { const src = _sgActiveSrc; if (src && src.isActive()) src.redraw(); };
    el.addEventListener('mouseenter', () => { _sgEmphBand = band; redraw(); });
    el.addEventListener('mouseleave', () => { _sgEmphBand = null; redraw(); });
    if (el.classList.contains('sg-leg-toggle')) {
      el.addEventListener('click', (e) => {
        if (el.classList.contains('unavailable')) return;   // nothing to toggle - no CHMI data for this image
        if (band === 'green') {
          _sgShowGreen = !_sgShowGreen;
          el.classList.toggle('off', !_sgShowGreen);
          if (sunGraphActive) drawSunGraph();
        } else if (band === 'red') {
          _sgShowRed = !_sgShowRed;
          el.classList.toggle('off', !_sgShowRed);
          if (sunGraphActive) drawSunGraph();
        } else if (band === 'seasons') {   // both Sun Graphs (Analyzer and Night Sky)
          _sgShowSeasons = !_sgShowSeasons;
          el.classList.toggle('off', !_sgShowSeasons);
          redraw();
        } else if (band === 'chmi') {
          // Quick on/off shortcut for the same Display "CHMI data" checkbox - setShowImgChmi()
          // (controls.js) keeps this legend item, the checkbox, and the element switch all in
          // sync regardless of which one the user actually clicked. Display stays the only place
          // to change SSV vs. the extra element, though - this is on/off only.
          setShowImgChmi(!showImgChmi);
        }
      });
    }
  });
})();

// Legend collapse (▼/▲ arrow only).
let sgLegendCollapsed = false;
function setSgLegendCollapsed(c) {
  sgLegendCollapsed = c;
  const w = document.getElementById('sgLegendWrap'), t = document.getElementById('sgLegendToggle');
  if (w) w.classList.toggle('collapsed', c);
  if (t) t.textContent = c ? '▲' : '▼';   // down = shown, up = hidden (button sits above the legend)
}
(function () {
  const tog = document.getElementById('sgLegendToggle');
  if (tog) tog.addEventListener('click', (e) => { e.stopPropagation(); setSgLegendCollapsed(!sgLegendCollapsed); });
})();

// Top readout in the Analyzer's Sun Graph (called from updateInfoReadout, controls.js), while
// Custom date is on: Day/Time under the cursor in the plot (_sgCursor - the day column and the
// hour of the displayed convention), otherwise the Custom date and the Sun time slider (in the
// displayed convention, as the slider label). Az/Alt/Dir stay empty; with Custom date off, all '—'.
let _sgCursor = null;   // {doy, hour} under the cursor in the Analyzer's plot, or null
function _sgUpdateReadout() {
  const set = (id, v) => { document.getElementById(id).textContent = v; };
  ['valAz', 'valAlt', 'valDir'].forEach(id => set(id, '—'));
  if (!showCustomArc) { set('valDay', '—'); set('valTime', '—'); return; }
  if (_sgCursor) {   // the length view's rows are durations, not times: date only
    const md = solarDoyToMonthDay(_sgCursor.doy);
    set('valDay', MONTH_NAMES[md.month - 1] + ' ' + md.day);
    set('valTime', sgViewMode === 'length' ? '—' : fmtSolarTime(_sgCursor.hour));
  } else {
    set('valDay', MONTH_NAMES[customMonth - 1] + ' ' + customDay);
    set('valTime', fmtSolarTime(displayHour(sunTimeHours, dayOfYear(customMonth, customDay))));
  }
}

// Cursor over the plot → that day is "selected" (orange marker + strip); off the plot → custom date.
(function () {
  const cv = document.getElementById('sunGraphCanvas');
  if (!cv) return;
  // Works for whichever source drew last (_sgActiveSrc: the Analyzer's or Night Sky's Sun Graph).
  cv.addEventListener('mousemove', (e) => {
    const src = _sgActiveSrc;
    if (!src || !src.layout || !src.isActive()) return;
    const r = cv.getBoundingClientRect();      // CSS box = logical size (see resizeSunGraph); a
    const k = cv.offsetWidth / (r.width || 1);  // two-finger zoom (touch-zoom.js) scales it: back to logical
    const y = (e.clientY - r.top) * k;
    const L = src.layout, xe = (e.clientX - r.left) * k, x = _sgPlotX(L, xe);
    let day = null;
    // (beside a night chart's mornings: 1 January's, which has no column, _nsSgPointAt)
    if (x !== null && y >= L.py0 && y <= L.py0 + L.ph && !(src.midnight && xe < L.px0 && y < L.py0 + L.ph / 2)) {
      day = _sgDayAtX(L, src.nDays, x);   // the column under the cursor
    }
    if (day !== src.hoverDay) { src.setHover(day); src.hoverDay = day; _sgHoverSoon(src); }   // only the day-dependent part
    if (src.solar) {
      _sgCursor = day === null ? null : { doy: day, hour: (L.py0 + L.ph - y) / L.ph * 24 };
      _sgUpdateReadout();
    }
  });
  cv.addEventListener('mouseleave', () => {
    const src = _sgActiveSrc;
    if (src && src.isActive() && src.hoverDay !== null) { src.setHover(null); src.redraw(); }
    if (src && src.solar && sunGraphActive) { _sgCursor = null; _sgUpdateReadout(); }
  });
})();

// A click in the Analyzer's plot sets the Custom date (column) and the Sun time (row) - the same
// as Night Sky's Sun Graph sets its date and time (render-nightsky-sungraph.js). The row is an hour
// of the displayed convention; the Sun time slider runs in true solar time, so it is taken back
// through the inverse of displayHour and then held to sunrise..sunset like the slider itself
// (refreshSunTimeRange) - a click in the night lands on the nearer end of the day.
(function () {
  const cv = document.getElementById('sunGraphCanvas');
  if (!cv) return;
  cv.addEventListener('click', (e) => {
    const src = _sgActiveSrc;
    if (!src || !src.solar || !src.layout || !sunGraphActive) return;
    const r = cv.getBoundingClientRect(), L = src.layout, k = cv.offsetWidth / (r.width || 1);   // (zoomed: back to logical)
    const x = _sgPlotX(L, (e.clientX - r.left) * k), y = (e.clientY - r.top) * k;
    if (x === null || y < L.py0 || y > L.py0 + L.ph) return;
    const doy = _sgDayAtX(L, src.nDays, x);
    const shown = (L.py0 + L.ph - y) / L.ph * 24;
    let trueH = timeDisplayMode === 'mean' ? trueFromMean(shown, doy)
              : timeDisplayMode === 'standard' ? trueFromStandard(shown, doy) : shown;
    trueH = ((trueH % 24) + 24) % 24;
    if (typeof sunAnimActive !== 'undefined' && sunAnimActive) stopSunAnim();
    const md = solarDoyToMonthDay(doy);
    customMonth = md.month; customDay = md.day;
    const rs = solarRiseSet(doy);
    if (sgViewMode === 'length') trueH = sunTimeHours;   // rows are durations there: date only
    sunTimeHours = rs.polarNight ? 12 : Math.max(rs.rise, Math.min(rs.set, trueH));
    commitCustomDate();   // wheels, time slider range, 2D/3D, the graph, the readout
  });
})();

// Redraw the chart when the canvas area resizes (window / panel changes).
(function () {
  const container = document.getElementById('canvasContainer');
  if (container && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(function ro() { if (window._rszDefer && _rszDefer(ro)) return; if (sunGraphActive) resizeSunGraph(); }).observe(container);
  }
})();
