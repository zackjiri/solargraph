// ─── Eclipse SKY: every filtered eclipse seen from here, as bands on one sky ───────────────────
// The third Eclipse sub-view (CATALOG, VISUALIZATION, SKY). Each event that passes the filter bar
// (one kind at a time, the global type, the From/To years) and is above the horizon from the
// current Location for at least part of the eclipse becomes a band: the path of the Sun (solar, on
// a day sky) or the Moon (lunar, on a night sky) from first to last contact, where it really was.
// The band is grey, darkening towards the local maximum by the phase reached there, with the
// eclipsed body drawn at the maximum. Three projections: PLANETARIUM (Night Sky's equidistant
// fisheye, drag and wheel), SKY MAP (planisphere) and PANORAMA (azimuth 0-360 across).
// Positions and phases come from the Visualization's own engines (NASA's data), computed per event
// with the engines' globals saved and restored, as the catalog grid does.

let _eclSkyKind = 'solar';          // 'solar' | 'lunar' - SKY's own kind; CATALOG's tiles keep theirs
let _eclSkyProj = 'planetarium';    // 'planetarium' | 'skymap' | 'panorama'

function _eclSkyCanvas() { return document.getElementById('eclipseSkyCanvas'); }

// The Sun / Moon tiles show SKY's kind while SKY is on screen, CATALOG's otherwise; ANNULAR is solar
// only, so it is hidden (and left, if it was the active type) while the Moon is chosen.
function _eclSkySyncFilterBar() {
  const sky = eclipseSubView === 'sky';
  document.querySelectorAll('#eclipseCatalogKindFilter .eclipse-kind-tile').forEach((b) => {
    const on = sky ? b.dataset.kind === _eclSkyKind : _eclipseCatalogKinds[b.dataset.kind];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    const name = b.dataset.kind === 'solar' ? 'Solar' : 'Lunar';
    b.title = sky ? name + ' eclipses' + (on ? ' (shown)' : ' (click to show instead)')
                  : name + ' eclipses: ' + (on ? 'shown (click to hide)' : 'hidden (click to show)');
  });
  // ANNULAR only while solar eclipses are in view, PENUMBRAL only while lunar ones are; a hidden
  // type that was chosen falls back to ALL (PENUMBRAL keeps its state)
  const solarOn = sky ? _eclSkyKind === 'solar' : _eclipseCatalogKinds.solar;
  const lunarOn = sky ? _eclSkyKind === 'lunar' : _eclipseCatalogKinds.lunar;
  for (const [type, show] of [['annular', solarOn], ['penumbral', lunarOn]]) {
    document.querySelector('#eclipseCatalogTypeFilter .ns-btn[data-type="' + type + '"]').style.display = show ? '' : 'none';
    if (!show && _eclipseCatalogTypeFilter === type) {
      _eclipseCatalogTypeFilter = 'all';
      _eclipseTypeFilterSync();
    }
  }
  document.getElementById('btnEclipseCatalogLocMode').closest('.eclipse-catalog-locmode').style.display = sky ? 'none' : '';
  document.getElementById('eclipseCatalogGalleryFilter').style.display = sky ? 'none' : '';   // CATALOG only
}
// The filter bar's height as the sky modes show it (full width, location switch hidden, ANNULAR
// hidden for the Moon), measured unseen while ECLIPSE is on screen, so the mode wheel stays at one height in all
// four modes and the pointer does not have to chase it
function _eclSkySkyBarHeight() {
  const panel = document.getElementById('eclipseCatalogPanel'), bar = document.getElementById('eclipseCatalogFilters');
  if (eclipseSubView === 'sky') return bar.offsetHeight;
  const loc = document.getElementById('btnEclipseCatalogLocMode').closest('.eclipse-catalog-locmode');
  const ann = document.querySelector('#eclipseCatalogTypeFilter .ns-btn[data-type="annular"]');
  const pen = document.querySelector('#eclipseCatalogTypeFilter .ns-btn[data-type="penumbral"]');
  const gal = document.getElementById('eclipseCatalogGalleryFilter');
  const info = document.getElementById('eclipsePanel'), infoOn = info.classList.contains('visible');
  const keep = [panel.style.display, panel.style.visibility, panel.classList.contains('sky'), loc.style.display, ann.style.display, pen.style.display, gal.style.display];
  info.classList.remove('visible');   // the event's info panel narrows the area; the sky modes have none
  panel.style.visibility = 'hidden'; panel.style.display = 'flex'; panel.classList.add('sky');
  loc.style.display = 'none'; ann.style.display = _eclSkyKind === 'lunar' ? 'none' : ''; pen.style.display = _eclSkyKind === 'lunar' ? '' : 'none';
  gal.style.display = 'none';
  const h = bar.offsetHeight;
  panel.style.display = keep[0]; panel.style.visibility = keep[1]; panel.classList.toggle('sky', keep[2]);
  loc.style.display = keep[3]; ann.style.display = keep[4]; pen.style.display = keep[5]; gal.style.display = keep[6];
  info.classList.toggle('visible', infoOn);
  return h;
}
// Places the mode wheel 10 px under that bar (the exit button stays at the top corner, over the Az
// labels, the same place as 3D Model's)
function _eclSkyPlaceModeWheel() {
  const top = _eclSkySkyBarHeight() + 10;
  document.getElementById('eclipseSkyProjSwitch').style.top = top + 'px';
}
function _eclSkySetKind(k) {
  if (k === _eclSkyKind) return;
  _eclSkyKind = k;
  _eclSkySyncFilterBar();
  _eclSkyInvalidate();
}

function enterEclipseSky() {
  eclipseSubView = 'sky';
  exitEclipseVisualization();
  // The filter bar of the catalog panel stays, the grid goes; the canvas fills the rest
  const panel = document.getElementById('eclipseCatalogPanel');
  panel.style.display = 'flex';
  panel.classList.add('sky');
  document.getElementById('readout').style.visibility = 'hidden';
  _eclipseSyncDisplayRows();
  _eclSkySyncFilterBar();
  _eclSkyCanvas().style.display = 'block';
  document.getElementById('eclipseSkyProjSwitch').style.display = 'flex';
  resizeEclipseSky();
}
function exitEclipseSky() {
  const cv = _eclSkyCanvas();
  if (!cv) return;
  cv.style.display = 'none';
  if (eclipseSubView !== 'visualization') document.getElementById('eclipseSkyProjSwitch').style.display = 'none';
  document.getElementById('eclipseSkyTip').style.display = 'none';
  document.getElementById('btnEclipseSkyMapRotate').style.display = 'none';
  const panel = document.getElementById('eclipseCatalogPanel');
  panel.classList.remove('sky');
  panel.style.display = 'none';
  document.getElementById('readout').style.visibility = '';
  _eclSkySyncFilterBar();   // eclipseSubView has already moved on: the bar shows CATALOG's own state
}

// The canvas sits under the filter bar; the projection switch at its top right. The bar's height
// changes with wrapping and with the rows SKY hides, so it is watched as well as the window
if (window.ResizeObserver) new ResizeObserver(() => resizeEclipseSky()).observe(document.getElementById('eclipseCatalogFilters'), { box: 'border-box' });
function resizeEclipseSky() {
  if (!eclipseActive || eclipseSubView !== 'sky') return;
  const container = document.getElementById('canvasContainer');
  const bar = document.getElementById('eclipseCatalogFilters');
  const top = bar.offsetHeight;
  const cv = _eclSkyCanvas();
  const RES = Math.max(1, window.devicePixelRatio || 1);
  const cw = container.clientWidth, ch = Math.max(50, container.clientHeight - top);
  cv.style.top = top + 'px';
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.width = Math.round(cw * RES); cv.height = Math.round(ch * RES);
  cv._res = RES;
  _eclSkyPlaceModeWheel();
  drawEclipseSky();
}

// ── Band data ──────────────────────────────────────────────────────────────────────────────────
const ECL_SKY_STEP_H = 1 / 60;            // one sample a minute
const ECL_SKY_PEN_ALPHA = 0.4;          // the penumbral line's opacity, set apart from the partial phase
const ECL_SKY_LUN_PEN_DEPTH = 0.12;       // a lunar band's depth in the penumbra (thin, pale)
const ECL_SKY_LUN_MAG_FULL = 1.8;         // umbral magnitude that reaches the darkest grey (totals: 1.11-1.70)
let _eclSkyCache = { key: null, bands: null };

// Runs fn with event ev active at the current Location; the engines' globals are put back after
function _eclSkyWithEvent(ev, fn) {
  const saved = [_eclipseActiveEvent, _eclipseCircumstances];
  _eclipseActiveEvent = ev;
  try { return fn(); } finally { _eclipseActiveEvent = saved[0]; _eclipseCircumstances = saved[1]; }
}
// The eclipsed body's topocentric az/el (degrees, world azimuth 0=N 90=E) at engine time t, the
// same positions the Visualization uses: the Sun and the Night Sky Moon, both at their apparent
// (refracted) altitudes, so the band, its horizon cut and its landing moment (_eclipseSeenLowAlt)
// all measure against the same horizon
function _eclSkyBodyAzEl(t) {
  if (_eclIsLunar()) { const m = _eclLunMoonAt(t); return { az: m.az, el: m.el }; }
  const { H, deltaRad } = _eclipseSunGeom(t);
  const p = sunPositionTrue(H, deltaRad, LAT * hemisphere * Math.PI / 180);
  return { az: p.az, el: _eclipseApparentEl(p.el) };
}
// One event's band, or null when none of it is above the horizon from here
function _eclSkyBandOf(ev) {
  return _eclSkyWithEvent(ev, () => {
    const circ = _eclipseRecompute();
    if (!_eclipseAnyVisible(circ)) return null;
    const lunar = _eclIsLunar();
    const samples = [];
    let prevUp = false;
    const n = Math.ceil((circ.c4 - circ.c1) / ECL_SKY_STEP_H);
    for (let i = 0; i <= n; i++) {
      const t = i === n ? circ.c4 : circ.c1 + i * ECL_SKY_STEP_H;
      const p = _eclSkyBodyAzEl(t);
      if (p.el < 0) { prevUp = false; continue; }
      let depth, pen = false, mag;
      if (lunar) {
        const inUmbra = circ.u1 !== null && t >= circ.u1 && t <= circ.u4;
        if (inUmbra) {
          mag = _eclLunUmbralMag(t);
          depth = ECL_SKY_LUN_PEN_DEPTH + (1 - ECL_SKY_LUN_PEN_DEPTH) * Math.min(1, Math.max(0, mag) / ECL_SKY_LUN_MAG_FULL);
        } else { mag = _eclLunPenumbralMag(t); depth = ECL_SKY_LUN_PEN_DEPTH; pen = true; }
      } else {
        mag = Math.max(0, _eclipseMagnitude(t));
        depth = Math.min(1, mag);
      }
      // whole: what is seen of the body is all above the horizon (_eclipseSeenLowAlt), the rule
      // the Visualization's landing moment follows too
      const whole = _eclipseSeenLowAlt(t) >= 0;
      samples.push({ t, az: p.az, el: p.el, depth, pen, mag, whole, breakBefore: samples.length > 0 && !prevUp });
      prevUp = true;
    }
    if (!samples.length) return null;
    // the deepest visible sample; among equal depths (the penumbra's constant tone) the larger
    // magnitude. The maximum needs what is seen of the body above the horizon (see whole); when that
    // never happens, the band's centre-above samples decide
    const anyWhole = samples.some(s => s.whole);
    let iMax = -1;
    for (let i = 0; i < samples.length; i++) {
      const a = samples[i];
      if (anyWhole && !a.whole) continue;
      const b = samples[iMax];
      if (!b || a.depth > b.depth || (a.depth === b.depth && a.mag > b.mag)) iMax = i;
    }
    const lt = _eclipseLocalType(ev, circ), typeLocal = lt[0].toUpperCase() + lt.slice(1);
    // the magnitude shown: solar, at the deepest visible instant; lunar, umbral once it reaches the
    // umbra (penumbral otherwise)
    const sMax = samples[iMax];
    return { ev, samples, iMax, maxDepth: sMax.depth, typeLocal, magMax: sMax.mag, magKind: lunar ? (sMax.pen ? 'penumbral' : 'umbral') : 'solar' };
  });
}
function _eclSkyEvents() {
  const kinds = { solar: _eclSkyKind === 'solar', lunar: _eclSkyKind === 'lunar' };
  return (window.ECLIPSE_EVENTS || []).filter((ev) => _eclipsePassesFilters(ev, kinds))
    .sort((a, b) => (a.year - b.year) || (a.dayMonth - b.dayMonth) || (a.dayDay - b.dayDay));
}
function _eclSkyBands() {
  const key = [LAT, hemisphere, LONG, lonHemisphere, _eclSkyKind, _eclipseCatalogTypeFilter, _eclipseCatalogPenumbral, _eclipseCatalogTypeSet ? [..._eclipseCatalogTypeSet].sort().join('+') : '', _eclipseYearRange.from, _eclipseYearRange.to].join('|');
  if (_eclSkyCache.key === key) return _eclSkyCache.bands;
  const bands = [];
  // the type seen from the Location (the band's typeLocal), as CATALOG's MY LOCATION
  for (const ev of _eclSkyEvents()) { const b = _eclSkyBandOf(ev); if (b && _eclipseTypePasses(b.typeLocal.toLowerCase())) bands.push(b); }
  _eclSkyCache = { key, bands };
  return bands;
}

// One redraw per frame for the pointer, the wheel and the year range (Night Sky's _nightSkyDrawSoon)
let _eclSkyDrawPending = false;
function _eclSkyDrawSoon() {
  if (_eclSkyDrawPending) return;
  _eclSkyDrawPending = true;
  requestAnimationFrame(() => { _eclSkyDrawPending = false; if (eclipseActive && eclipseSubView === 'sky') drawEclipseSky(); });
}
function _eclSkyInvalidate() {
  _eclSkyCache.key = null;
  if (eclipseActive && eclipseSubView === 'sky') drawEclipseSky();
}

// ── Projections ────────────────────────────────────────────────────────────────────────────────
// PLANETARIUM uses Night Sky's equidistant fisheye with SKY's own camera, swapped into
// _nightSkyPlanet3D only while SKY draws or hit-tests, so Night Sky's view is never moved.
// SKY MAP is Night Sky's planisphere (_skyDomePoint), turned by _eclSkyMapRotDeg() (below).
// PANORAMA is Sky Dome's Matrix chart: azimuth 0-360 across, the culmination side in the centre.
const _eclSkyCam = { camAz: Math.PI, camEl: 0.5, zoom: 1.0, hemi: null };
const ECL_SKY_PANO_GROUND_PX = 24;
function _eclSkyWithPlanetCam(fn) {
  const C = _nightSkyPlanet3D;
  const saved = { camAz: C.camAz, camEl: C.camEl, zoom: C.zoom, roll: C.roll };
  C.camAz = _eclSkyCam.camAz; C.camEl = _eclSkyCam.camEl; C.zoom = _eclSkyCam.zoom; C.roll = 0;
  _nightSkyUpdatePlanetCamera();
  try { return fn(); } finally {
    C.camAz = saved.camAz; C.camEl = saved.camEl; C.zoom = saved.zoom; C.roll = saved.roll;
    _nightSkyUpdatePlanetCamera();
  }
}
// Facing the culmination side on the first visit and whenever the hemisphere changes
function _eclSkyCamForHemisphere() {
  if (_eclSkyCam.hemi === hemisphere) return;
  _eclSkyCam.hemi = hemisphere;
  _eclSkyCam.camAz = hemisphere >= 0 ? Math.PI : 0;
  _eclSkyCam.camEl = 0.5;
}
// SKY MAP's rotation, degrees clockwise as Night Sky's nightSkyMapRot: by default N at the top on the
// northern hemisphere (S, where the eclipses culminate, at the bottom) and S at the top on the
// southern; the round button (#btnEclipseSkyMapRotate) adds 90° per click (_eclSkyMapTurn)
let _eclSkyMapTurn = 0;
function _eclSkyMapRotDeg() { return ((hemisphere >= 0 ? 0 : 180) + _eclSkyMapTurn) % 360; }
function _eclSkyMapRotSync() {
  const b = document.getElementById('btnEclipseSkyMapRotate');
  b.style.display = eclipseSubView === 'sky' && _eclSkyProj === 'skymap' ? 'flex' : 'none';
  b.title = 'Turn the map 90° clockwise (now ' + NIGHTSKY_MAP_ROT_TOP[_eclSkyMapRotDeg()] + ' at the top)';
}
document.getElementById('btnEclipseSkyMapRotate').addEventListener('click', (e) => {
  e.stopPropagation();
  _eclSkyMapTurn = (_eclSkyMapTurn + 90) % 360;
  drawEclipseSky();
});
function _eclSkyLayout(w, h) {
  if (_eclSkyProj === 'planetarium') return Object.assign(_nightSkyPlanetLayout(w, h), { w, h });
  if (_eclSkyProj === 'skymap') return Object.assign(_nightSkyLayout(w, h), { w, h });
  return { w, h, x0: 0, y0: 8, plotW: w, plotH: h - 8 - ECL_SKY_PANO_GROUND_PX };
}
// {x, y, visible} in CSS px; for PLANETARIUM call inside _eclSkyWithPlanetCam
function _eclSkyProject(L, az, el) {
  if (_eclSkyProj === 'planetarium') return _nightSkyPlanetProject(L, az, el);
  if (_eclSkyProj === 'skymap') {
    const prev = _skyDomePointRotDeg;
    _skyDomePointRotDeg = _eclSkyMapRotDeg();
    try { const p = _skyDomePoint(L.cx, L.cy, L.R, az, el); return { x: p.x, y: p.y, visible: el >= 0 }; }
    finally { _skyDomePointRotDeg = prev; }
  }
  const p = _skyDomeMatrixPoint(L.x0, L.y0, L.plotW, L.plotH, az, el);
  return { x: p.x, y: p.y, visible: el >= 0 };
}
// Sky colours: a day sky for solar events, a night sky without stars for lunar ones
function _eclSkyColors() {
  return _eclSkyKind === 'solar' ? { zen: '#2a5fa8', hor: '#a9cdea', ground: '#3a4234', grid: 'rgba(255,255,255,0.28)', label: 'rgba(255,255,255,0.85)' }
                                 : { zen: '#0b0f1a', hor: '#1f2a3d', ground: '#15161a', grid: 'rgba(255,255,255,0.14)', label: 'rgba(220,226,236,0.75)' };
}
function _eclSkyPaintBackground(ctx, L) {
  const C = _eclSkyColors(), { w, h } = L;
  ctx.save();
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, 0, w, h);
  ctx.font = '12px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (_eclSkyProj === 'planetarium') {
    const z = _nightSkyPlanetProject(L, 0, 90), hz = _nightSkyPlanetProject(L, _eclSkyCam.camAz * 180 / Math.PI, 0);
    const r = Math.max(10, Math.hypot(hz.x - z.x, hz.y - z.y));
    const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, r);
    g.addColorStop(0, C.zen); g.addColorStop(1, C.hor);
    ctx.fillStyle = g;
    ctx.fill(_nightSkyTracePlanetSkyPath(ctx, L));
    // the grid and the compass in SKY's own colours (Night Sky's follow the theme, black on a light
    // theme, lost on SKY's night sky)
    ctx.lineWidth = 1;
    for (const el of [30, 60]) { const pts = []; for (let az = 0; az <= 360; az += 2) pts.push({ az, el }); _nightSkyPlanetStrokeRun(ctx, L, pts, C.grid); }
    for (let az = 0; az < 360; az += 30) { const pts = []; for (let el = 0; el <= 89; el += 1) pts.push({ az, el }); _nightSkyPlanetStrokeRun(ctx, L, pts, C.grid); }
    ctx.lineWidth = 1.6;
    { const pts = []; for (let az = 0; az <= 360; az += 3) pts.push({ az, el: 0 }); _nightSkyPlanetStrokeRun(ctx, L, pts, C.label); }
    ctx.fillStyle = C.label;
    for (const [az, t] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
      const p = _nightSkyPlanetProject(L, az, 0);
      if (p && p.visible) ctx.fillText(t, p.x, p.y + 14);
    }
    ctx.restore();
    return;
  }
  if (_eclSkyProj === 'skymap') {
    const { cx, cy, R } = L;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, C.zen); g.addColorStop(1, C.hor);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (const el of [30, 60]) { ctx.beginPath(); ctx.arc(cx, cy, R * (90 - el) / 90, 0, 2 * Math.PI); ctx.stroke(); }
    for (let az = 0; az < 360; az += 30) {
      const p = _eclSkyProject(L, az, 0);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.fillStyle = C.label;
    for (const [az, t] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
      const p = _eclSkyProject(L, az, -5);
      ctx.fillText(t, p.x, p.y);
    }
    ctx.restore();
    return;
  }
  const { x0, y0, plotW, plotH } = L;
  const g = ctx.createLinearGradient(0, y0, 0, y0 + plotH);
  g.addColorStop(0, C.zen); g.addColorStop(1, C.hor);
  ctx.fillStyle = g;
  ctx.fillRect(x0, 0, plotW, y0 + plotH);
  ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
  for (const el of [30, 60]) { const y = y0 + plotH * (1 - el / 90); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + plotW, y); ctx.stroke(); }
  for (let az = 0; az < 360; az += 30) { const p = _eclSkyProject(L, az, 0); ctx.beginPath(); ctx.moveTo(p.x, y0); ctx.lineTo(p.x, y0 + plotH); ctx.stroke(); }
  ctx.fillStyle = C.label;
  for (const [az, t] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) {
    const p = _eclSkyProject(L, az, 0);
    const x = Math.min(w - 8, Math.max(8, p.x));
    ctx.fillText(t, x, y0 + plotH + ECL_SKY_PANO_GROUND_PX / 2);
  }
  // the right edge is the same azimuth as the left one (N in the north, S in the south)
  ctx.fillText(_skyDomeMatrixAzShift() ? 'S' : 'N', w - 8, y0 + plotH + ECL_SKY_PANO_GROUND_PX / 2);
  ctx.restore();
}

// ── Bands, icons, labels ───────────────────────────────────────────────────────────────────────
const ECL_SKY_GREY_LIGHT = [216, 216, 216], ECL_SKY_GREY_DARK = [32, 32, 32];
const ECL_SKY_ICON_R = 9;
let _eclSkyHitPaths = [];      // [{band, pts: [{x, y}], icon: {x, y, r}}] from the last draw, for hover and click
let _eclSkyHover = null;       // the band under the cursor

// Grey at a sample: light at the ends, reaching the band's own darkest tone (by its maximum phase
// seen from here) at its maximum
function _eclSkyBandColor(band, depth) {
  const k = band.maxDepth > 0 ? Math.min(1, depth / band.maxDepth) : 0;
  const L = ECL_SKY_GREY_LIGHT, D = ECL_SKY_GREY_DARK, m = band.maxDepth;
  const c = [0, 1, 2].map((i) => Math.round(L[i] + (L[i] + (D[i] - L[i]) * m - L[i]) * k));
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
}
// The body's path above the horizon on the eclipse's own day or night (engine time t: hours from the event's t0)
function _eclSkyDayPath(band) {
  if (band.dayPath) return band.dayPath;
  band.dayPath = _eclSkyWithEvent(band.ev, () => {
    const pts = [], t0 = band.samples[band.iMax].t;
    let i0 = 0, best = Infinity;
    for (let t = -14; t <= 14; t += 1 / 12) {
      const p = _eclSkyBodyAzEl(t);
      if (Math.abs(t - t0) < best) { best = Math.abs(t - t0); i0 = pts.length; }
      pts.push(p.el >= 0 ? p : null);
    }
    // keep only the arc above the horizon that holds the eclipse (that day's sunrise to sunset,
    // that night's moonrise to moonset)
    if (!pts[i0]) { const k = pts.findIndex((p, i) => p && Math.abs(i - i0) <= 1); if (k >= 0) i0 = k; }
    let a = i0, b = i0;
    while (a > 0 && pts[a - 1]) a--;
    while (b < pts.length - 1 && pts[b + 1]) b++;
    return pts.map((p, i) => (i >= a && i <= b ? p : null));
  });
  return band.dayPath;
}
// A projection for an icon of radius r at the body's place: the sky around that point in its own
// frame (east and up tangents), each axis mapped to where the SKY projection turns it, scaled so the
// body's semi-diameter semi (degrees) is r px. Equal sky angles give equal lengths on both axes, so
// the icon is turned as the sky is but never squeezed (the panorama stretches azimuth near the horizon)
function _eclSkyLocalProject(L, az, el, semi, r) {
  const P0 = _eclSkyProject(L, az, el), h = 0.25;
  const dAz = h / Math.max(0.01, Math.cos(el * Math.PI / 180));
  const up = el + h <= 89.99 ? 1 : -1;
  const PA = _eclSkyProject(L, az + dAz, el), PE = _eclSkyProject(L, az, el + up * h);
  const unit = (P) => { const dx = P.x - P0.x, dy = P.y - P0.y, n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n]; };
  // the screen's east kept, up set square to it on the side the projection has it: the view's
  // projection is skewed towards its edges, and that skew, changing as the view moves, moved the
  // shadow on a lunar icon by a third of the umbra (the Moon flashed dark while dragged)
  const sa = unit(PA), se0 = unit(PE).map((c) => c * up);
  const hand = sa[0] * se0[1] - sa[1] * se0[0] >= 0 ? 1 : -1, se = [-sa[1] * hand, sa[0] * hand];
  const v0 = _skyDomeUnitVec(az, el);
  const dir = (v) => { const d = v.map((c, i) => c - v0[i]), n = Math.hypot(...d) || 1; return d.map((c) => c / n); };
  const ta = dir(_skyDomeUnitVec(az + dAz, el)), te = dir(_skyDomeUnitVec(az, el + up * h)).map((c) => c * up);
  const k = (r / semi) * 180 / Math.PI;
  return { x: P0.x, y: P0.y, project: (a, e) => {
    const v = _skyDomeUnitVec(a, e), d = [v[0] - v0[0], v[1] - v0[1], v[2] - v0[2]];
    const x = (d[0] * ta[0] + d[1] * ta[1] + d[2] * ta[2]) * k, y = (d[0] * te[0] + d[1] * te[1] + d[2] * te[2]) * k;
    return { x: P0.x + sa[0] * x + se[0] * y, y: P0.y + sa[1] * x + se[1] * y };
  } };
}
// The eclipsed body at the band's deepest visible instant, from the eclipse engines (the band's own
// data): solar, the Moon's disc over the Sun as the Visualization places it; lunar, the Moon with
// Earth's shadow on it, as the Visualization draws it
function _eclSkyDrawIcon(ctx, L, band, r) {
  const s = band.samples[band.iMax], D2R = Math.PI / 180;
  return _eclSkyWithEvent(band.ev, () => {
    const t = s.t;
    if (!_eclIsLunar()) {
      const ev = _eclipseActiveEvent;
      const moon = _eclipseSolarMoonAzEl(t);
      const P = _eclSkyLocalProject(L, s.az, s.el, ev.sunSemidiamDeg, r);
      const pm = P.project(moon.az, _eclipseApparentEl(moon.el));   // apparent, as the Sun (s.el) is
      const ecl = pm ? { dx: pm.x - P.x, dy: pm.y - P.y, rM: r * _eclipseMoonSemidiamTopoAt(t) / ev.sunSemidiamDeg } : null;
      // the Sun Graph's eclipsed Sun, without its glow (a glow per icon clutters the sky)
      ctx.save();
      ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#e8a020'; ctx.fill();
      if (ecl) {
        ctx.clip();
        ctx.beginPath(); ctx.arc(P.x + ecl.dx, P.y + ecl.dy, ecl.rM, 0, Math.PI * 2);
        ctx.fillStyle = _moonColors().dark; ctx.fill();
      }
      ctx.restore();
      ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke();
      return { x: P.x, y: P.y, r };
    }
    const S = _eclLunSky(t), moon = S.moon;
    const { H, deltaRad } = _eclipseSunGeom(t);
    const sunP = sunPosition(H, deltaRad, LAT * hemisphere * D2R);
    const P = _eclSkyLocalProject(L, moon.az, moon.el, S.semi, r);
    const shP = P.project(S.sh.az, S.sh.el);
    const k = r / S.semi;
    const shadow = shP ? { dx: shP.x - P.x, dy: shP.y - P.y, rU: S.rU * k, rP: S.rP * k } : null;
    _eclLunAwaitTexture();
    // a backing disc and a light ring: a Moon deep in the umbra is nearly as dark as its band
    ctx.beginPath(); ctx.arc(P.x, P.y, r + 1, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0f1a'; ctx.fill();
    _eclLunWithTime(t, () => _moonDrawReal(ctx, P.x, P.y, r, moon, { az: sunP.az, el: sunP.el }, P.project, shadow, 0));
    ctx.beginPath(); ctx.arc(P.x, P.y, r + 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(235,235,235,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    return { x: P.x, y: P.y, r };
  });
}
// Date labels beside the icons: above, below, then either way beside; one that fits nowhere free
// is left out (the tooltip still names the event)
// Labels go in date order and around the icons' resting size, so hovering a band never moves them
function _eclSkyPlaceLabels(ctx, items, w, h) {
  const R = ECL_SKY_ICON_R, ymd = (ev) => ev.year * 10000 + ev.dayMonth * 100 + ev.dayDay;
  items = items.slice().sort((a, b) => ymd(a.band.ev) - ymd(b.band.ev));
  const taken = items.map((it) => ({ x0: it.icon.x - R, y0: it.icon.y - R, x1: it.icon.x + R, y1: it.icon.y + R }));
  const hit = (b) => b.x0 < 2 || b.y0 < 2 || b.x1 > w - 2 || b.y1 > h - 2 || taken.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  ctx.save();
  ctx.font = '11px ' + (getComputedStyle(document.body).getPropertyValue('--mono') || 'monospace');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const C = _eclSkyColors();
  for (const it of items) {
    const ev = it.band.ev, text = ev.year + '-' + String(ev.dayMonth).padStart(2, '0') + '-' + String(ev.dayDay).padStart(2, '0');
    const tw = ctx.measureText(text).width, th = 13, { x, y } = it.icon, r = R;
    const spots = [[x, y - r - 9], [x, y + r + 9], [x - r - 6 - tw / 2, y], [x + r + 6 + tw / 2, y], [x - 20, y - r - 9], [x + 20, y - r - 9], [x - 20, y + r + 9], [x + 20, y + r + 9]];
    for (const [lx, ly] of spots) {
      const b = { x0: lx - tw / 2 - 2, y0: ly - th / 2, x1: lx + tw / 2 + 2, y1: ly + th / 2 };
      if (hit(b)) continue;
      taken.push(b);
      ctx.fillStyle = _eclSkyKind === 'solar' ? 'rgba(10,20,40,0.55)' : 'rgba(0,0,0,0.55)';
      ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      ctx.fillStyle = C.label;
      ctx.fillText(text, lx, ly + 0.5);
      break;
    }
  }
  ctx.restore();
}
// The outline of one run of band points {x, y, wd}: both edges offset by wd/2 + pad along smoothed
// normals, drawn through midpoints, with round ends; filled and stroked in col, so it has no steps
function _eclSkyRunOutline(ctx, run, pad, col) {
  ctx.save();
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (run.length === 1) {
    ctx.arc(run[0].x, run[0].y, run[0].wd / 2 + pad, 0, 2 * Math.PI);
  } else {
    const n = run.length, L = [], Rt = [], ang = [];
    for (let i = 0; i < n; i++) {
      const a = run[Math.max(0, i - 1)], b = run[Math.min(n - 1, i + 1)];
      let tx = b.x - a.x, ty = b.y - a.y; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
      const nx = -ty, ny = tx, o = run[i].wd / 2 + pad;
      L.push([run[i].x + nx * o, run[i].y + ny * o]); Rt.push([run[i].x - nx * o, run[i].y - ny * o]);
      ang.push(Math.atan2(ny, nx));
    }
    const side = (P) => {
      for (let i = 1; i < P.length - 1; i++) ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
      ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
    };
    ctx.moveTo(L[0][0], L[0][1]);
    side(L);
    ctx.arc(run[n - 1].x, run[n - 1].y, run[n - 1].wd / 2 + pad, ang[n - 1], ang[n - 1] - Math.PI, true);
    side(Rt.slice().reverse());
    ctx.arc(run[0].x, run[0].y, run[0].wd / 2 + pad, ang[0] + Math.PI, ang[0], true);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
function _eclSkyDrawBands(ctx, L, bands) {
  const w = L.w, lunar = _eclSkyKind === 'lunar';
  const order = bands.slice().sort((a, b) => (a === _eclSkyHover) - (b === _eclSkyHover) || a.maxDepth - b.maxDepth);
  // the screen points, per band (null = off the view or a break)
  const paths = new Map();
  for (const band of bands) {
    const pts = band.samples.map((s) => { const p = _eclSkyProject(L, s.az, s.el); return p && p.visible !== false ? { x: p.x, y: p.y, s } : null; });
    paths.set(band, pts);
  }
  const seg = (a, b, s) => a && b && !s.breakBefore && Math.abs(a.x - b.x) < w / 2;
  if (document.getElementById('chkEclipseSkyDayPath').checked) {
    ctx.save();
    ctx.setLineDash([2, 5]); ctx.lineWidth = 1;
    ctx.strokeStyle = _eclSkyColors().label;
    for (const band of bands) {
      const dp = _eclSkyDayPath(band);
      ctx.beginPath();
      let prev = null;
      for (const q of dp) {
        const p = q && _eclSkyProject(L, q.az, q.el);
        if (p && p.visible !== false && prev && Math.abs(p.x - prev.x) < w / 2) ctx.lineTo(p.x, p.y); else if (p) ctx.moveTo(p.x, p.y);
        prev = p && p.visible !== false ? p : null;
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (const band of order) {
    const pts = paths.get(band), hov = band === _eclSkyHover;
    // one smooth outline around each run of the band: amber when hovered, a light edge under the
    // lunar bands (so their dark part shows on the night sky)
    if (lunar || hov) {
      const runs = [];
      let run = null;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        // the light edge leaves the penumbral part alone, so it stays faint
        if (!p || (!hov && band.samples[i].pen)) { run = null; continue; }
        if (!run || !seg(pts[i - 1], p, band.samples[i])) { run = []; runs.push(run); }
        const s = band.samples[i];
        run.push({ x: p.x, y: p.y, wd: (s.pen ? 2 : 3 + 13 * s.depth) + (hov ? 3 : 0) });
      }
      const col = hov ? (getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#e8a020') : 'rgba(255,255,255,0.3)';
      for (const r of runs) _eclSkyRunOutline(ctx, r, hov ? 2 : 0.75, col);
    }
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (!seg(a, b, band.samples[i])) continue;
      const s = band.samples[i];
      ctx.strokeStyle = s.pen ? 'rgba(' + ECL_SKY_GREY_LIGHT.join(',') + ',' + ECL_SKY_PEN_ALPHA + ')' : _eclSkyBandColor(band, s.depth);
      ctx.lineWidth = (s.pen ? 2 : 3 + 13 * s.depth) + (hov ? 3 : 0);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.restore();
  const items = [];
  for (const band of order) {
    const sm = band.samples[band.iMax], p = _eclSkyProject(L, sm.az, sm.el);
    if (!p || p.visible === false) { items.push({ band, pts: paths.get(band).filter(Boolean), icon: null }); continue; }
    const icon = _eclSkyDrawIcon(ctx, L, band, ECL_SKY_ICON_R + (band === _eclSkyHover ? 3 : 0));
    items.push({ band, pts: paths.get(band).filter(Boolean), icon });
  }
  _eclSkyHitPaths = items;
  _eclSkyPlaceLabels(ctx, items.filter((it) => it.icon), L.w, L.h);
}

function drawEclipseSky() {
  const cv = _eclSkyCanvas();
  if (!cv.width) return;
  const ctx = cv.getContext('2d');
  const RES = cv._res || 1, w = cv.width / RES, h = cv.height / RES;
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  ctx.clearRect(0, 0, w, h);
  _eclSkyCamForHemisphere();
  _eclSkyMapRotSync();
  const bands = _eclSkyBands();
  const L = _eclSkyLayout(w, h);
  const paint = () => {
    _eclSkyPaintBackground(ctx, L);
    if (!bands.length) { _eclSkyHitPaths = []; _eclSkyEmptyNote(ctx, w, h); return; }
    _eclSkyDrawBands(ctx, L, bands);
  };
  if (_eclSkyProj === 'planetarium') _eclSkyWithPlanetCam(paint); else paint();
}
function _eclSkyEmptyNote(ctx, w, h) {
  ctx.save();
  ctx.font = '13px ' + getComputedStyle(document.body).getPropertyValue('--mono');
  ctx.fillStyle = _eclSkyKind === 'solar' ? 'rgba(255,255,255,0.9)' : 'rgba(220,226,236,0.85)';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('No eclipse visible from here in this period', w / 2, h / 2);
  ctx.restore();
}


// The Visualization's mode wheel, the same picker as Night Sky's sub-mode wheel: ECLIPSE is the
// single event (eclipseSubView 'visualization'), the other three the SKY of all filtered events in
// that projection (eclipseSubView 'sky'). Both are VISUALIZATION on the Eclipse wheel.
const ECL_SKY_MODE_VALUES = ['eclipse', 'planetarium', 'skymap', 'panorama'];
const ECL_SKY_MODE_LABELS = ['ECLIPSE', 'PLANETARIUM', 'SKY MAP', 'PANORAMA'];
const ECL_SKY_MODE_N = ECL_SKY_MODE_VALUES.length;
let _eclSkyModeIndex = 0;
let _eclSkyVisMode = 'eclipse';   // the mode the Eclipse wheel's VISUALIZATION opens (the last one used)
function _eclSkyStepMode(dir) { _eclSkyModeIndex = ((_eclSkyModeIndex + dir) % ECL_SKY_MODE_N + ECL_SKY_MODE_N) % ECL_SKY_MODE_N; }
// Shows the wheel at the mode on screen
function _eclSkyModeSync() {
  _eclSkyModeIndex = eclipseSubView === 'sky' ? ECL_SKY_MODE_VALUES.indexOf(_eclSkyProj) : 0;
  _eclSkyVisMode = ECL_SKY_MODE_VALUES[_eclSkyModeIndex];
  _eclSkyModeWheel.render();
}
// Opens mode m ('eclipse' or a projection); from a sky mode, ECLIPSE opens the active event and
// leaving it (exit button, Escape) comes back to that sky
function _eclSkyOpenMode(m) {
  _eclipseSubIndex = 1;
  _eclipseSubWheel.render();
  if (m === 'eclipse') {
    if (eclipseSubView !== 'visualization') { _eclipseVisOrigin = eclipseSubView === 'sky' ? 'sky' : 'catalog'; enterEclipseVisualization(); }
  } else {
    _eclSkyProj = m;
    if (eclipseSubView !== 'sky') enterEclipseSky(); else drawEclipseSky();
  }
  _eclSkyModeSync();
}
function _eclSkyCommitMode() { _eclSkyOpenMode(ECL_SKY_MODE_VALUES[_eclSkyModeIndex]); }
const _eclSkyModeWheel = makeWheelPicker(document.getElementById('eclipseSkyProjWheelTrack'), {
  labelAt: (off) => ECL_SKY_MODE_LABELS[((_eclSkyModeIndex + off) % ECL_SKY_MODE_N + ECL_SKY_MODE_N) % ECL_SKY_MODE_N],
  step: _eclSkyStepMode,
  itemW: 96,
  onCommit: _eclSkyCommitMode,
});
document.getElementById('btnEclipseSkyProjDec').addEventListener('click', () => { _eclSkyStepMode(-1); _eclSkyCommitMode(); });
document.getElementById('btnEclipseSkyProjInc').addEventListener('click', () => { _eclSkyStepMode(1); _eclSkyCommitMode(); });
_eclSkyModeWheel.render();
document.getElementById('chkEclipseSkyDayPath').addEventListener('change', () => _eclSkyInvalidate());

// PLANETARIUM: drag turns the view (the direction under the pointer follows it, as in Night Sky),
// the wheel zooms keeping the direction under the cursor
(function () {
  const cv = document.getElementById('eclipseSkyCanvas');
  let drag = null;
  const rel = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  const azElAt = (q) => _eclSkyWithPlanetCam(() => _nightSkyPlanetPixelToAzEl(_nightSkyPlanetLayout(q.w, q.h), q.x, q.y));
  const turn = (p0, p1) => {
    const D2R = Math.PI / 180, CAP = NIGHTSKY_PLANET_DRAG_CAP;
    const dAz = Math.max(-CAP, Math.min(CAP, ((((p0.az - p1.az) % 360) + 540) % 360 - 180) * D2R));
    const dEl = Math.max(-CAP, Math.min(CAP, (p0.el - p1.el) * D2R));
    _eclSkyCam.camAz += dAz;
    _eclSkyCam.camEl = Math.max(0, Math.min(Math.PI / 2 - 0.02, _eclSkyCam.camEl + dEl));
  };
  // two fingers pinch-zoom: the zoom at their first spread times the change of their distance; a
  // lone finger drags again only after a new touch
  const touches = new Map();
  let pinch = null;
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  cv.addEventListener('pointerdown', (e) => {
    const q = rel(e);
    touches.set(e.pointerId, q);
    if (touches.size === 2) { pinch = { d0: spread(), z0: _eclSkyCam.zoom }; drag = null; cv._eclSkyDragged = true; return; }
    if (touches.size > 2) return;
    drag = { x: q.x, y: q.y, x0: q.x, y0: q.y, moved: false };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* a pointer that is already gone */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, rel(e));
    if (pinch && touches.size === 2) {
      if (_eclSkyProj !== 'planetarium') return;
      _eclSkyCam.zoom = Math.max(NIGHTSKY_PLANET_ZOOM_MIN, Math.min(NIGHTSKY_PLANET_ZOOM_MAX, pinch.z0 * spread() / pinch.d0));
      _eclSkyDrawSoon();
      return;
    }
    if (!drag) return;
    const q = rel(e), dx = q.x - drag.x, dy = q.y - drag.y;
    drag.x = q.x; drag.y = q.y;
    if (Math.hypot(q.x - drag.x0, q.y - drag.y0) > 4) drag.moved = true;
    if (_eclSkyProj !== 'planetarium' || !drag.moved) return;
    const p0 = azElAt({ x: q.x - dx, y: q.y - dy, w: q.w, h: q.h }), p1 = azElAt(q);
    if (p0 && p1) turn(p0, p1);
    else {
      _eclSkyCam.camAz -= dx * 0.005 / _eclSkyCam.zoom;
      _eclSkyCam.camEl = Math.max(0, Math.min(Math.PI / 2 - 0.02, _eclSkyCam.camEl + dy * 0.004 / _eclSkyCam.zoom));
    }
    cv.style.cursor = 'grabbing';
    _eclSkyDrawSoon();
  });
  const end = (e) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
    if (drag) { cv._eclSkyDragged = drag.moved; drag = null; cv.style.cursor = ''; }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', (e) => {
    if (_eclSkyProj !== 'planetarium') return;
    e.preventDefault();
    const q = rel(e), before = azElAt(q);
    _eclSkyCam.zoom = Math.max(NIGHTSKY_PLANET_ZOOM_MIN, Math.min(NIGHTSKY_PLANET_ZOOM_MAX, _eclSkyCam.zoom * Math.exp(-e.deltaY * 0.0015)));
    const after = azElAt(q);
    if (before && after) turn(before, after);
    _eclSkyDrawSoon();
  }, { passive: false });
})();

// ── Hover and click ───────────────────────────────────────────────────────────────────────────
// The band (or its icon) within 8 CSS px of the cursor, the topmost first (the last drawn)
function _eclSkyHit(x, y) {
  const near = (px, py, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const k = l2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2)) : 0;
    return Math.hypot(px - (a.x + k * dx), py - (a.y + k * dy));
  };
  for (let i = _eclSkyHitPaths.length - 1; i >= 0; i--) {
    const it = _eclSkyHitPaths[i];
    if (it.icon && Math.hypot(x - it.icon.x, y - it.icon.y) <= it.icon.r + 4) return it.band;
  }
  for (let i = _eclSkyHitPaths.length - 1; i >= 0; i--) {
    const it = _eclSkyHitPaths[i], p = it.pts;
    for (let j = 1; j < p.length; j++) {
      if (Math.abs(p[j].x - p[j - 1].x) > 200) continue;   // a break (the panorama's N edge)
      if (near(x, y, p[j - 1], p[j]) <= 8) return it.band;
    }
  }
  return null;
}
function _eclSkyTipText(band) {
  const ev = band.ev, date = ev.year + '-' + String(ev.dayMonth).padStart(2, '0') + '-' + String(ev.dayDay).padStart(2, '0');
  const global = ev.type.charAt(0).toUpperCase() + ev.type.slice(1);
  const local = band.typeLocal !== global ? ', ' + band.typeLocal.toLowerCase() + ' from here' : '';
  const magLbl = band.magKind === 'umbral' ? 'Max umbral mag. ' : band.magKind === 'penumbral' ? 'Max penumbral mag. ' : 'Max mag. ';
  return date + ', ' + global + local + ', ' + magLbl + band.magMax.toFixed(3);
}
(function () {
  const cv = document.getElementById('eclipseSkyCanvas'), tip = document.getElementById('eclipseSkyTip');
  cv.addEventListener('pointermove', (e) => {
    if (e.buttons) return;   // a drag (the Planetarium's own handler above)
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const band = _eclSkyHit(x, y);
    if (band !== _eclSkyHover) { _eclSkyHover = band; _eclSkyDrawSoon(); }
    cv.style.cursor = band ? 'pointer' : '';
    if (!band) { tip.style.display = 'none'; return; }
    tip.textContent = _eclSkyTipText(band);
    tip.style.display = 'block';
    const ox = cv.offsetLeft, oy = cv.offsetTop, tw = tip.offsetWidth;
    tip.style.left = Math.min(ox + x + 14, ox + r.width - tw - 6) + 'px';
    tip.style.top = (oy + y + 16) + 'px';
  });
  cv.addEventListener('pointerleave', () => {
    tip.style.display = 'none';
    if (_eclSkyHover) { _eclSkyHover = null; drawEclipseSky(); }
  });
  cv.addEventListener('click', (e) => {
    if (cv._eclSkyDragged) { cv._eclSkyDragged = false; return; }   // the end of a drag, not a click
    const r = cv.getBoundingClientRect(), band = _eclSkyHit(e.clientX - r.left, e.clientY - r.top);
    if (!band) return;
    tip.style.display = 'none';
    _eclSkyHover = null;
    _eclipseSetActiveEvent(band.ev);
    _eclSkyOpenMode('eclipse');   // origin 'sky': the exit button and Escape come back here
  });
})();
