// The New Year macro: a film played by the app itself, up to the Atoll's fireworks (render-nightsky-fireworks.js).
// Opened with ?newyear in the address. Prefix _nyr / NYR_.
//  0. A solar eclipse (render-newyear-splash.js) while all that the film needs is loaded (_nyrLoad): the
//     files, the graphics card's programs, and each kind of its views drawn once, so that nothing of it
//     is done for the first time in the film.
//  1. SELECT turns to Kota Bharu and picks it, on 31 December of this year.
//  2. The Planetarium with Real world, Water at Calm and the Atoll, without Labels and grid: the ground
//     under the feet at 0.5x turns while the Atoll is prepared, then at 60x up to the low Sun over its
//     reflection and on, close to where it sinks behind the palms.
//  3. After the sunset at 300x to the right, out and up over the sky, then in on the islet of the fireworks.
//  4. From 23:59:50 at 1x: the last ten seconds as figures that grow over the view and burst, the view
//     coming a little nearer to the foot of the fireworks.
//  5. The fireworks: their fountains, then slowly out until the bursts just fill the view (_nyrFwZoom).
//     While the most is in the air the view all but stands: a zoom together with the light on the sea and
//     the land is restless and the heaviest to draw. When the finale falls apart, at 0:00:23, in on the couple, at
//     the lower left, hardly at first and then faster; then one meteor.
// The camera goes by the sky's time, not by a clock of its own: on a slow computer it is late with
// neither the sunset nor the midnight. It never stands still. Nothing can be operated meanwhile
// (_nyrLock); Escape, or a tap or click on the pill, ends the macro there.
const NYR_LAT = 6.12, NYR_LON = 102.23, NYR_TZ = 8;
const NYR_SUN = { before: 30.5, after: 1 };       // seconds at 60x before and after the sunset
const NYR_SUN_VIEWS = [[0, 0.5], [15, 6, 0.34], [26.3, 18, 0.63], [31.5, 20, 0.66]];   // s at 60x, the zoom, the horizon's place from the top
const NYR_TURN = { from: 52, wait: 14, v: 2 };   // the ground's turn: from how far before the Sun (deg); while the Atoll is waited for no farther than this, and no faster (deg/s)
const NYR_FW = { zoom: 2.5, el: 13 };            // the view at 23:59:50
const NYR_FW_VIEWS = [[-10], [0, 1.4, 0.72], [1.2, 1.4, 0.72], [6.5, 1, 0.7], [23, 0.96, 0.7]];   // s of the show, the zoom in shares of _nyrFwZoom, the horizon (the first: NYR_FW)
const NYR_FW_SIZE = { top: 0.46, side: 0.25 };   // the bursts as seen, from the horizon and from the middle, radians
const NYR_PAIR = { az: 26, el: -0.75, x: 0.24, y: 0.7, from: 23, to: 34, zoom: 17, end: 38 };   // the couple, its place in the view, seconds of the show; on to the largest zoom till the end
const NYR_MET = { t: 35.3, T: 2, glow: 3.2, flare: 0.57, from: [25.9, 3], to: [29.3, 1] };   // the meteor: s of the show, how long it flies and its trail glows on, where on its way it flares, its way (az, el)
// What the film shows, whatever was chosen, remembered or restored by the browser before
const NYR_SHOWN = { Stars: 1, MilkyWay: 1, DeepSky: 0, Lines: 0, Names: 0, Grid: 0, Equatorial: 0, Ecliptic: 0, Moon: 1, Sun: 1, Planets: 1, Meteors: 0 };   // #chkNightSky…
const NYR_ZONE_PARTS = { dateLine: true, sameDate: false, hatch: true, labels: true, dst: false, night: true };   // SELECT's time zones
const NYR_END = 40.5;                               // seconds after the midnight
const NYR_WAIT_MS = 900000;                      // the longest wait for the Atoll and its things: a slow computer says so (_nysTick), Escape ends it
const _nyr = { on: false, n: 0, step: null, cap: Infinity, cv: null, figs: {}, was: null, met: false, lock: null, wake: null };

const _nyrGo = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };   // sets off sooner than _nyrEase
// From d at the speed v (per s) to 0 at rest after T s; it gathers and loses speed smoothly, with no jerk at either end
const _nyrLand = (t, T, d, v) => { const u = Math.max(0, Math.min(1, t / T)); return d * (1 - u * u * u * (u * (6 * u - 15) + 10)) + v * T * u * (1 - u * u * (6 - u * (8 - 3 * u))); };
// Column k of the views at the time t, a smooth way through all of them without overshoot
function _nyrWay(V, t, k, f) {
  const n = V.length, y = V.map(q => f ? f(q[k]) : q[k]);
  if (t <= V[0][0]) return y[0];
  if (t >= V[n - 1][0]) return y[n - 1];
  const D = (i) => (y[i + 1] - y[i]) / (V[i + 1][0] - V[i][0]);
  const m = (i) => { if (i === 0 || i === n - 1) return 0; const a = D(i - 1), b = D(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  let i = 0; while (t > V[i + 1][0]) i++;
  const H = V[i + 1][0] - V[i][0], u = (t - V[i][0]) / H, w = 1 - u;
  return (1 + 2 * u) * w * w * y[i] + u * w * w * H * m(i) + u * u * (3 - 2 * u) * y[i + 1] - u * u * w * H * m(i + 1);
}
const _nyrEase = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * u * (u * (6 * u - 15) + 10); };
const _nyrMix = (a, b, u) => a + (b - a) * u;
const _nyrJD = () => _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
function _nyrSetJD(jd) {
  const r = _skyFromJulianDateUT(jd);
  nightSkyYear = r.year; nightSkyMonth = r.month; nightSkyDay = r.day; nightSkyHourUT = r.hourUT;
}
function _nyrSpeed(v) {
  const i = NIGHTSKY_ANIM_SPEEDS.indexOf(v);
  if (i !== _nightSkyAnimSpeedIdx) _nightSkySetAnimSpeedIdx(i);
}
// az, el in degrees; drawn with the time's next step (_nightSkyAnimFrame), also at a slow speed
function _nyrCamera(az, el, zoom) {
  const P = _nightSkyPlanet3D, M = NIGHTSKY_PLANET_EL_MAX;
  P.camAz = az * Math.PI / 180; P.camEl = Math.max(-M, Math.min(M, el * Math.PI / 180)); P.zoom = zoom;
  _nightSkyUpdatePlanetCamera(); _nightSkyPlanetZoomSyncSlider();
  _nightSkyDrawnJD = null;
}

// ── The way there ───────────────────────────────────────────────────────────────────────────────
async function _nyrStart() {
  if (_nyr.on) _nyrStop();
  const n = ++_nyr.n;
  _nyr.on = true;
  _nysOpen(); _nysSet('page', 1);
  _nyrLock(true); _nyrAwake(true);
  const live = () => { if (_nyr.n !== n || !_nyr.on) throw new Error('stopped'); };
  const wait = async (ms) => { await new Promise(r => setTimeout(r, ms)); live(); };
  const until = async (f, ms) => { const t0 = performance.now(); while (!f() && performance.now() - t0 < ms) await wait(50); live(); };
  try {
    if (document.body.classList.contains('light')) {   // the water is drawn in the dark theme only
      document.getElementById('btnTheme').click();
      try { localStorage.setItem('solargraphyTheme', 'light'); } catch (e) { /* blocked */ }
    }
    if (_locPick.open) _locPickSetOpen(false);
    if (!nightSkyActive) document.getElementById('btnModeNightSky').click();
    await until(() => nightSkyActive, 5000);
    if (nightSkyTopView !== 'visualization') { _nightSkyTopIndex = 1; _nightSkyCommitTop(); }
    if (nightSkySubmode !== 'planetarium') { _nightSkySubmodeIndex = NIGHTSKY_SUBMODE_VALUES.indexOf('planetarium'); _nightSkyCommitSubmode(); }
    _nightSkyStopAnim();
    await _tzLoad(); await wait(100);   // the Time zone of the start has been set by now
    const year = new Date(Date.now() - 31 * 86400000).getFullYear();   // through January the New Year just past
    const midnight = _skyToJulianDateUT(year, 12, 31, 24 - NYR_TZ);
    _nyrSetJD(midnight - 5.4 / 24);
    _nyrSettings();
    _nightSkySyncControls();

    await _nyrLoad({ live, wait, until }, midnight);
    await _nysTotality(wait);
    _nysClose(true);
    await wait(900);
    await _nyrGlobe(live);   // SELECT, opened under the eclipse
    _locPickApplyHere(NYR_LAT, NYR_LON, 'Kota Bharu');
    await wait(2600);   // long enough to take in the globe and the place picked
    _locPickSetOpen(false);
    applyTimeZone(NYR_TZ);

    const { set, sun } = _nyrSunset(midnight), start = set - NYR_SUN.before / 1440, dusk = set + NYR_SUN.after / 1440;
    _nyrSetJD(start);
    // the ground turns under the feet from the first moment; what was not loaded in time is waited for here
    // it sets off from rest, slowly, and slows down again if the wait is long
    const t0 = performance.now(), Q = NYR_TURN, gone = (t) => Q.wait * (1 - Math.exp(-Q.v / Q.wait * t * t * t / (t * t + 6))), turned = () => (performance.now() - t0) / 1000, turn = () => sun - Q.from + gone(turned());
    _nyrCamera(turn(), -90, NIGHTSKY_PLANET_ZOOM_MIN);
    _nightSkySyncControls(); drawNightSky();
    const spin = () => { if (_nyr.n !== n || !_nyr.on || _nyr.step) return; _nyrCamera(turn(), -90, NIGHTSKY_PLANET_ZOOM_MIN); drawNightSky(); requestAnimationFrame(spin); };
    requestAnimationFrame(spin);
    const W = _nsWater;
    await until(() => !nightSkyAtmosphereOn ? !_rwLoad.on : W.failed || W.held || W.atollFailed || (W.progs && W.progs.land && W.progs.obj2 && W.progs.obj3), NYR_WAIT_MS);
    if (W.failed && W.why) _busyNote(_nsWaterOff()); else if (W.atollFailed) _busyNote(NS_ATOLL_OFF);   // told already under the eclipse, where it was not seen
    _nyr.cap = midnight - 10 / 86400;   // the time played waits there for the countdown: a slow frame at 300x must not jump over it
    const at = turned(), v = (gone(at + 0.01) - gone(at)) / 0.01;   // how fast it turns now
    _nyr.step = () => _nyrStep({ start, set, dusk, midnight, sun, turn: gone(at) - Q.from, v });
    _nyrSpeed(60);
    _nightSkyStartAnim();
  } catch (e) {
    if (e.message !== 'stopped') { console.warn('New Year: ' + e.message); _nyrStop(); }
  }
}
// When the Sun's upper edge is on the horizon, and its azimuth then
function _nyrSunset(midnight) {
  const sunAt = (jd) => { const r = _skyFromJulianDateUT(jd); return _nightSkySunAzEl(r.year, r.month, r.day, r.hourUT); };
  let a = midnight - 6 / 24, b = midnight - 3.5 / 24;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (sunAt(m).el > -0.27) a = m; else b = m; }
  return { set: a, sun: sunAt(a).az };
}
// All that the film needs, under the eclipse. Whatever does not come in its time is left behind: the
// film starts without it.
const NYR_FILE_MS = 15000;
async function _nyrLoad({ live, wait, until }, midnight) {
  const W = _nsWater, G = _locPickGl;
  if (!W.failed) _nsAtollLoad();   // the sky and the water are under way with Real world's switch
  // the files
  _nsGlobeLoad(); _moonLoadMini();
  let in_ = 0; const files = [];
  const file = (p) => files.push(Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, NYR_FILE_MS))]).then(() => _nysSet('files', ++in_ / files.length)));
  const there = (f) => (async () => { const t0 = performance.now(); while (!f() && performance.now() - t0 < NYR_FILE_MS) await new Promise(r => setTimeout(r, 50)); })();
  file(document.fonts.load(NYR_FONT, '0123456789')); file(_tzLoad()); file(_lpLoadCoarse());
  file(there(() => _skyDataLoaded)); file(there(() => _nsGlobeTex)); file(there(() => _moonMiniTex));
  file(_nys.q.corona.decode());
  await Promise.all(files); live();
  // the graphics card's programs and pictures, one after the other
  const part = (name, over) => { const p = _busyParts.night.get(name); _nysSet(name, over ? 1 : p && p.of ? 0.98 * p.done / p.of : 0); return over; };
  await until(() => {
    const sky = part('sky', !!_skyGl.gl || _skyGl.failed || _skyGl.off), water = part('water', W.ready || W.failed || W.held);
    const atoll = part('atoll', W.failed || W.held || W.atollFailed || !!(W.progs && W.progs.land && W.progs.obj2 && W.progs.obj3));
    return sky && water && atoll && nightSkyAtmosphereOn;
  }, NYR_WAIT_MS);
  _locPickGlLoad();
  await until(() => G.gl || G.failed || G.off, NYR_FILE_MS);
  _nysSet('globe', 1);
  await _nyrViews(live, wait, until, midnight);
}
// Each kind of the film's views drawn once, at its place and time, then the place and the time as they
// were: the first drawing measures the graphics card (_nsWaterPace) and makes the pictures it needs
async function _nyrViews(live, wait, until, midnight) {
  const was = [LAT, LONG, hemisphere, lonHemisphere], jd0 = _nyrJD(), C = _nightSkyPlanet3D, cam = [C.camAz * 180 / Math.PI, C.camEl * 180 / Math.PI, C.zoom], W = _nsWater, F = _nsFw, s = 1 / 86400;
  const N = 24; let done = 0;
  const step = async (ms) => { _nysSet('views', ++done / N); await wait(ms || 20); };
  const drawn = async () => {   // until the card is through with it
    const gl = W.gl; if (!gl || gl.isContextLost()) return;
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    for (let i = 0; i < 200 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await wait(20);
    gl.deleteSync(f);
  };
  const place = () => { LAT = NYR_LAT; LONG = NYR_LON; hemisphere = 1; lonHemisphere = 1; };
  const back = () => {
    [LAT, LONG, hemisphere, lonHemisphere] = was; _nyrSetJD(jd0); _nyrCamera(...cam);
    if (!_nyr.on && nightSkyActive) drawNightSky();   // stopped here
  };
  // H: the horizon's place from the top, null for the ground under the feet; fw: s of the fireworks
  const view = async (jd, az, H, zoom, fw, ms) => {
    place(); _nyrSetJD(jd);
    const cv = document.getElementById('nightSkyCanvas'), w = cv.width / (cv._res || 1), h = cv.height / (cv._res || 1), R = _nightSkyPlanetLayout(w, h).scale * _NIGHTSKY_PLANET_BASE_FOCAL;
    if (fw !== undefined && fw < 20) zoom *= _nyrFwZoom(w, h, R);   // in its shares
    _nyrCamera(az, H === null ? -90 : (H - 0.5) * h / (R * zoom) * 180 / Math.PI, zoom);
    if (fw !== undefined) F.t0 = performance.now() - 1000 * fw / NS_FW_PACE;
    try { drawNightSky(); } finally { F.t0 = null; }
    await drawn(); await step(ms);
  };
  try {
    place();
    const { set, sun } = _nyrSunset(midnight), fw = NS_FW_AZ;
    for (let n = 10; n >= 1; n--) { _nyrFig(n); await step(); }
    await view(set - 32 / 1440, sun - 52, null, NIGHTSKY_PLANET_ZOOM_MIN);
    await view(set - 15.5 / 1440, sun, 0.34, 6);
    await view(set - 4.2 / 1440, sun, 0.63, 18);
    await view(set, sun, 0.66, 20);
    await view(set + 0.5 / 24, (sun + fw + 360) / 2, 0.9, 1.5);
    await view(set + 1.5 / 24, fw, 0.9, 0.9, undefined, 400);   // the stars' looks are made in the pauses
    await view(midnight - 15 * s, fw, 0.75, 2.5, undefined, 400);
    await view(midnight + 0.2 * s, fw, 0.72, 1.4, 0.2);
    await view(midnight + 10 * s, fw, 0.7, 1, 8.3);
    await view(midnight + 19 * s, fw, 0.7, 0.96, 14.6);
    await view(midnight + 30 * s, NYR_PAIR.az, 0.45, NYR_PAIR.zoom, 21);
    await view(midnight + 36 * s, NYR_PAIR.az, 0.45, NIGHTSKY_PLANET_ZOOM_MAX);
    await until(() => !W.ppl || !W.ppl.job, 8000);   // the couple's large picture
  } finally { back(); }
  // SELECT, its place in the film and back at the start
  _locPickSetOpen(true);
  await wait(400);
  if (!_locPickMapOn()) {
    const L = _locPick, at = [L.lon0, L.lat0, L.zoom];
    [L.lon0, L.lat0, L.zoom] = [NYR_LON, NYR_LAT, 3]; _locPickDraw();
    await step(300);
    [L.lon0, L.lat0, L.zoom] = at; _locPickDraw();
    await wait(500);
  }
  _nysSet('views', 1);
}
// The switches: only on this page, nothing of it is remembered
function _nyrSettings() {
  _nyr.was = { time: _nightSkyTimeCollapsed, status: _nightSkyStatusCollapsed, speed: _nightSkyAnimSpeedIdx };
  if (_nsEq.shown.length) _nsEqOff();
  if (_nightSkyPicker.active) _nightSkyPickerSetActive(false);
  for (const id in NYR_SHOWN) { const c = document.getElementById('chkNightSky' + id); if (c.checked !== !!NYR_SHOWN[id]) c.click(); }
  if (showNightSkySunPath) document.getElementById('btnNightSkySunPath').click();
  if (showNightSkyMoonPath) document.getElementById('btnNightSkyMoonPath').click();
  if (showNightSkyFaintPlanets) _nightSkySetFaintPlanets(false);
  if (nightSkyStarScale !== 0) document.querySelector('#nightSkyStarScale [data-scale="0"]').click();
  // SELECT: the globe with the time zones, the local time in cities, the night and the places
  const L = _locPick;
  L.flat = false; L.layerDefaulted = true;
  if (L.lp) _locPickSetLp(false);
  if (L.dl) _locPickDlSet(false);
  Object.assign(L.zoneParts, NYR_ZONE_PARTS);
  _locPickZoneSetText('time'); _locPickZoneSetPlace('cities'); _locPickDlNightSet(true);
  if (!L.zones) document.getElementById('btnLocPickZones').click();
  _locPlacesSetOn(true, true);
  _nightSkySetTimeCollapsed(true); _nightSkySetStatusCollapsed(true);   // the couple comes where the time strip is
  const W = _nsWater;
  W.held = false; W.atoll = true; W.waves = NS_WAVES.find(q => q[1] === 'Calm')[0];
  _nightSkyBortle.on = false; _nsAtmCache.key = null; _nightSkyMagSliderReset(); _nightSkyBortleSyncUI();   // a dark sky, as at first
  if (!nightSkyAtmosphereOn) { if (!_rwLoad.on) document.getElementById('btnNightSkyAtmosphere').click(); }
  else W.on = true;
  _nsWaterSync();
}
// SELECT's globe turns to the place and comes nearer
async function _nyrGlobe(live) {
  if (_locPickMapOn()) return;
  const L = _locPick, lon = L.lon0, lat = L.lat0, z = L.zoom, d = ((NYR_LON - lon) % 360 + 540) % 360 - 180, t0 = performance.now(), T = 3200;
  L.moving = true;
  for (let t = 0; t < 1;) {
    await new Promise(r => requestAnimationFrame(r)); live();
    if (!L.open) throw new Error('stopped');
    t = Math.min(1, (performance.now() - t0) / T);
    const e = _nyrEase(t, 0, 1);
    L.lon0 = ((lon + d * e + 540) % 360) - 180; L.lat0 = _nyrMix(lat, NYR_LAT, e); L.zoom = z * Math.pow(3 / z, _nyrEase(t, 0.35, 1));
    if (t >= 1) L.moving = false;
    _locPickDraw();
  }
}

// The largest zoom with all the bursts in the view, the horizon at 0.7 of the height; R: px per radian at 1x
function _nyrFwZoom(w, h, R) { return Math.max(1.5, Math.min(0.65 * h / (NYR_FW_SIZE.top * R), 0.47 * w / (NYR_FW_SIZE.side * R), 5)); }

// ── The film: before each step of the time (_nightSkyAnimFrame) ─────────────────────────────────
function _nyrStep(K) {
  if (!nightSkyActive || nightSkyTopView !== 'visualization' || nightSkySubmode !== 'planetarium' || _locPick.open) { _nyrStop(); return; }
  const cv = document.getElementById('nightSkyCanvas'), w = cv.width / (cv._res || 1), h = cv.height / (cv._res || 1);
  const jd = _nyrJD(), left = (K.midnight - jd) * 86400;   // s to the midnight
  const R = _nightSkyPlanetLayout(w, h).scale * _NIGHTSKY_PLANET_BASE_FOCAL;   // px per radian at 1x
  const azFw = NS_FW_AZ + 360, lg = Math.log, elAt = (H, z) => (H - 0.5) * h / (R * z) * 180 / Math.PI;   // the altitude that puts the horizon at H
  const atSun = (t) => {   // t: s at 60x
    const z = Math.exp(_nyrWay(NYR_SUN_VIEWS, t, 1, lg)), up = _nyrGo(t, 0, 15);
    return [_nyrMix(-90, elAt(t < 15 ? 0.34 : _nyrWay(NYR_SUN_VIEWS.slice(1), t, 2), t < 15 ? 6 : z), up), z];
  };
  if (jd < K.dusk) {
    const t = (jd - K.start) * 1440, [el, z] = atSun(t);
    _nyrCamera(K.sun + _nyrLand(t, 14, K.turn, K.v), el, z);
    return;
  }
  if (left > 10.05) {
    const s = (jd - K.dusk) * 86400, u = s / (s + left - 10), r = left - 10, [el0, z0] = atSun((K.dusk - K.start) * 1440);
    _nyrSpeed(s < 60 ? 120 : s < 240 ? 180 : r > 150 ? 300 : r > 60 ? 180 : r > 20 ? 120 : r > 8 ? 60 : 20);   // up to 300x and down again
    const el = u < 0.55 ? _nyrMix(el0, 32, _nyrGo(u, 0.04, 0.55)) : _nyrMix(32, NYR_FW.el, _nyrGo(u, 0.55, 1));
    const z = u < 0.45 ? _nyrMix(lg(z0), lg(0.9), _nyrGo(u, 0, 0.45)) : _nyrMix(lg(0.9), lg(NYR_FW.zoom), _nyrGo(u, 0.45, 1));
    _nyrCamera(_nyrMix(K.sun, azFw, _nyrGo(u, 0, 1)), el, Math.exp(z));
    return;
  }
  _nyrSpeed(1); _nyr.cap = Infinity;
  const t = -left, fit = _nyrFwZoom(w, h, R), V = NYR_FW_VIEWS.map((q, i) => i ? [q[0], q[1] * fit, q[2]] : [q[0], NYR_FW.zoom, 0.5 + NYR_FW.el * Math.PI / 180 * R * NYR_FW.zoom / h]);   // t: s of the show
  const z = Math.exp(_nyrWay(V, t, 1, lg));
  _nyrCamera(azFw, elAt(_nyrWay(V, t, 2), z), z);
  if (t > NYR_PAIR.from) {
    // the couple goes from where it stands in the view to its place at the lower left: hardly at first, then faster
    const e = _nyrGo(Math.pow(Math.max(0, (t - NYR_PAIR.from) / (NYR_PAIR.to - NYR_PAIR.from)), 1.5), 0, 1), on = _nyrGo(t, NYR_PAIR.to - 3, NYR_PAIR.end);
    const p = _nightSkyPlanetProject(_nightSkyPlanetLayout(w, h), NYR_PAIR.az, NYR_PAIR.el);
    _nightSkyPlanet3D.zoom = Math.exp(_nyrMix(lg(z), lg(NYR_PAIR.zoom), e) + on * lg(NIGHTSKY_PLANET_ZOOM_MAX / NYR_PAIR.zoom));
    _nightSkyUpdatePlanetCamera(); _nightSkyPlanetZoomSyncSlider();
    _nightSkyPlanetKeepUnder({ x: _nyrMix(p.x, NYR_PAIR.x * w, e), y: _nyrMix(p.y, NYR_PAIR.y * h, e), w, h }, NYR_PAIR);
  }
  _nyrMeteor(t - NYR_MET.t);
  _nyrCount(left, w, h);
  if (t > NYR_END) { _nyrStop(true); _nightSkyStopAnim(); }
}
// One meteor when the fireworks are over; t: s since it lit up. On the meteors' canvas (render-nightsky-
// meteors.js), but drawn here: at the largest zoom a trail as wide as theirs would be a band.
// As a bright one looks on video: a white head at a steady speed, behind it a white tail which turns green
// (oxygen) within a moment, a flare past the middle, and a green trail which goes out slowly, from its ends inward.
// It burns unevenly (_nsMetBurn): where it lost more, the trail is brighter, wider and lasts longer.
const NYR_BURN = [[0.11, 0.25, 0.05], [0.23, 0.4, 0.07], [0.33, 0.2, 0.03], [0.415, 0.65, 0.07], [0.515, 0.25, 0.035], [0.58, 0.6, 0.085], [0.71, 0.3, 0.035], [0.79, 0.45, 0.06], [0.9, 0.25, 0.04]];
function _nyrMeteor(t) {
  const M = NYR_MET, on = t >= 0 && t < M.T + M.glow;
  if (!on && !_nyr.met) return;
  _nyr.met = on;
  const cv = _nsMetCanvas(), c = cv.getContext('2d'), k = document.getElementById('nightSkyCanvas')._res || 1, L = _nightSkyPlanetLayout(cv.width / k, cv.height / k);
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  cv.style.display = on ? 'block' : 'none';
  if (!on) return;
  const A = _nightSkyPlanetProject(L, ...M.from), B = _nightSkyPlanetProject(L, ...M.to), dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const at = (s) => [A.x + dx * s, A.y + dy * s], z = Math.max(0.8, Math.min(1.5, Math.min(cv.width, cv.height) / k / 800)), hd = Math.min(1, t / M.T);   // hd: where the head is, in shares of the way
  const bump = (s, w) => Math.exp(-(((s - M.flare) / w) ** 2));
  const burn = (s) => _nsMetBurn(NYR_BURN, s);
  const head = (s) => _nyrGo(s, -0.06, 0.3) * (1 - _nyrGo(s, 0.72, 1.02)) * 0.8 * (0.35 + 0.65 * burn(s)) + 0.5 * bump(s, 0.07);   // how bright it is as it passes s
  // the trail at s: its white and its green
  const trail = (s) => {
    const a = (hd - s) * M.T + Math.max(0, t - M.T); if (a < 0) return [0, 0];
    const m = burn(s), g = (_nyrGo(s, 0.02, 0.45) * (1 - 0.7 * _nyrGo(s, 0.7, 1)) * 1.1 + 0.2 * bump(s, 0.12)) * m;
    return [head(s) * Math.exp(-a / 0.17), Math.max(0, g * (1 - Math.exp(-a / 0.2)) * Math.exp(-a / (0.85 + 0.6 * m)) - 0.09)];
  };
  const N = 120, T = []; for (let i = 0; i <= N; i++) T.push(trail(hd * i / N));
  const p = at(0), q = at(hd);
  c.globalCompositeOperation = 'lighter';
  // one band along the way, w: half its width (px), al: how strong
  const band = (w, al, white) => {
    if (hd <= 0.004) return;
    const G = c.createLinearGradient(p[0], p[1], q[0], q[1]);
    T.forEach(([W, g], i) => { const m = W + g, u = m > 0 ? W / m : 0; G.addColorStop(i / N, `rgba(${Math.round(104 + 151 * u)},${Math.round(255 - 9 * u)},${Math.round(84 + 154 * u)},${Math.min(1, al * (white ? W : m)).toFixed(3)})`); });
    const wd = (i) => { const [W, g] = T[i]; return w * Math.min(1, 0.15 + 2.6 * i / N) * (0.3 + 0.8 * Math.min(1.25, W + g)); };
    c.fillStyle = G; c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 1; i <= N; i++) { const v = at(hd * i / N), e = wd(i); c.lineTo(v[0] + nx * e, v[1] + ny * e); }
    for (let i = N; i > 0; i--) { const v = at(hd * i / N), e = wd(i); c.lineTo(v[0] - nx * e, v[1] - ny * e); }
    c.fill();
  };
  band(4.2 * z, 0.12); band(2.2 * z, 0.28); band(1.1 * z, 1); band(1.6 * z, 0.45, true);
  const spot = (...a) => _nsMetSpot(c, ...a);
  // the flare: uneven puffs beside its way, white, then a faint green for a moment
  for (const [s, off, R, a] of [[-0.035, 0.4, 0.05, 0.3], [-0.012, -0.5, 0.062, 0.42], [0.008, 0.35, 0.075, 0.55], [0.028, -0.15, 0.06, 0.45], [0.05, 0.1, 0.045, 0.3]]) {
    const e = t - (M.flare + s) * M.T; if (e < -0.05) continue;
    const v = at(M.flare + s), r = R * len * (1 + 0.5 * Math.min(1, Math.max(0, e))), up = _nyrGo(e, -0.05, 0.08), o = off * 0.3 * R * len;
    spot(v[0] + nx * o, v[1] + ny * o, r, '255,246,236', a * up * Math.exp(-Math.max(0, e) / 0.2));
    spot(v[0] + nx * o, v[1] + ny * o, 1.25 * r, '120,255,120', 0.22 * a * up * (1 - Math.exp(-Math.max(0, e) / 0.2)) * Math.exp(-Math.max(0, e) / 0.6));
  }
  if (t < M.T) {   // the head
    const b = head(hd) * (0.94 + 0.06 * Math.sin(47 * t)), fl = bump(hd, 0.05);
    spot(q[0], q[1], (9 + 13 * b + 22 * fl) * z, '255,236,226', 0.75 * b);
    spot(q[0], q[1], (2.6 + 1.6 * b) * z, '255,255,255', 1.6 * b);
  }
  c.globalCompositeOperation = 'source-over';
}

// ── The countdown ───────────────────────────────────────────────────────────────────────────────
const NYR_FONT = '400 100px Monoton, "Avenir Next", "Segoe UI", sans-serif';   // from Google Fonts (css/style.css)
const NYR_ALPHA = 0.72, NYR_BURST = 0.72;   // a figure's opacity; the part of its second at which it bursts
// A figure as a picture and the sparks it bursts into, both in shares of its size, made once
function _nyrFig(n) {
  if (_nyr.figs[n]) return _nyr.figs[n];
  const N = 640, cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
  cv.width = cv.height = N;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = NYR_FONT.replace('100px', '400px');   // as large as fits: the 10 in the width, the figures in the height
  let m = c.measureText('10');
  c.font = NYR_FONT.replace('100px', 400 * Math.min(530 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), 400 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) + 'px');
  m = c.measureText(n);
  const x0 = (N + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = (N + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, g = c.createLinearGradient(0, 130, 0, 510);
  g.addColorStop(0, '#fff6d6'); g.addColorStop(0.5, '#ffd873'); g.addColorStop(1, '#ff9d3c');
  c.shadowColor = 'rgba(255,190,90,0.9)'; c.shadowBlur = 46; c.fillStyle = g; c.fillText(n, x0, y);
  c.shadowBlur = 0; c.fillText(n, x0, y);
  const D = c.getImageData(0, 0, N, N).data, sparks = [];
  let s = 7919 * n + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 20000 && sparks.length < 320; i++) {
    const x = Math.floor(rnd() * N), q = Math.floor(rnd() * N);
    if (D[4 * (q * N + x) + 3] < 250) continue;
    const a = Math.atan2(q - N / 2, x - N / 2) + 1.1 * (rnd() - 0.5), v = 0.25 + 0.75 * rnd();
    sparks.push([x / N - 0.5, q / N - 0.5, v * Math.cos(a), v * Math.sin(a), 0.5 + 0.5 * rnd(), rnd() < 0.3 ? '#fff4cf' : rnd() < 0.6 ? '#ffc95c' : '#ff8a3a', 0.6 + rnd()]);
  }
  return (_nyr.figs[n] = { cv, sparks });
}
function _nyrCount(left, w, h) {
  let cv = _nyr.cv;
  if (left < -1) { if (cv) { cv.remove(); _nyr.cv = null; _nyr.figs = {}; } return; }
  if (!cv) {
    cv = _nyr.cv = document.createElement('canvas');
    cv.id = 'newYearCanvas'; cv.setAttribute('aria-hidden', 'true');
    document.getElementById('nightSkyCanvas').parentElement.appendChild(cv);
  }
  const k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * k), H = Math.round(h * k);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(k, 0, 0, k, w / 2 * k, h / 2 * k);
  const size = 1.25 * Math.min(w, h), n = Math.ceil(left);
  if (n >= 1 && n <= 10) {
    const f = n - left, F = _nyrFig(n), out = Math.max(0, (f - NYR_BURST) / (1 - NYR_BURST)), u = Math.min(1, f / 0.5);
    const grow = 1 - Math.pow(1 - u, 3), q = size * (grow + 0.06 * f) * (1 + 0.35 * out);
    c.globalAlpha = NYR_ALPHA * Math.min(1, f / 0.22) * Math.pow(1 - out, 2);
    if (q > 1) c.drawImage(F.cv, -q / 2, -q / 2, q, q);
  }
  // the sparks fly on into the next second
  c.globalCompositeOperation = 'lighter';
  for (const m of [n, n + 1]) {
    const e = m - left - NYR_BURST;
    if (m < 1 || m > 10 || e < 0 || e > 1) continue;
    for (const [x, y, vx, vy, life, col, r] of _nyrFig(m).sparks) {
      if (e > life) continue;
      const go = 0.62 * (1 - Math.exp(-3.2 * e)), a = 1 - e / life;
      c.globalAlpha = NYR_ALPHA * a; c.fillStyle = col;
      c.beginPath(); c.arc((x * 1.06 + vx * go) * size, (y * 1.06 + vy * go + 0.16 * e * e) * size, r * (0.6 + a) * size / 420, 0, 6.2832); c.fill();
    }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

// ── The end ─────────────────────────────────────────────────────────────────────────────────────
// played: to the end, the view stays as it is; else broken off, the time goes on as it went
function _nyrStop(played) {
  _nysClose();
  if (!_nyr.on) return;
  _nyr.on = false; _nyr.step = null; _nyr.cap = Infinity;
  if (_nyr.cv) { _nyr.cv.remove(); _nyr.cv = null; }
  _nyr.figs = {};
  if (_nyr.met) _nyrMeteor(-1);
  _nyrLock(false); _nyrAwake(false);
  const q = _nyr.was; _nyr.was = null;
  if (!q) return;
  if (!played) { _nightSkySetTimeCollapsed(q.time); _nightSkySetStatusCollapsed(q.status); }
  else _nightSkySetAnimSpeedIdx(q.speed);
}
// While it plays nothing can be operated: a sheet over the whole page takes the pointer, the keys are
// stopped before anything hears them (the browser's own, F11 or a reload, still work), and a pill
// between the two rows of the header says so. Escape, or a tap or click on it, ends the macro.
function _nyrLock(on) {
  document.body.classList.toggle('newyear-on', on);   // SELECT without its panel of layers (css/style.css)
  if (!on) { if (_nyr.lock) { _nyr.lock.remove(); _nyr.lock = null; } return; }
  if (_nyr.lock) return;
  const el = _nyr.lock = document.createElement('div');
  el.id = 'newYearLock';
  el.innerHTML = '<div class="busy-pill" role="status"><span class="dot"></span><span class="label">MACRO PLAYING · CONTROLS LOCKED · <span class="stop"></span></span></div>';
  document.body.appendChild(el);
  if (document.activeElement) document.activeElement.blur();
  _nyrLockPlace();
}
// The display stays on while the macro plays (Screen Wake Lock: https or localhost only; the system may
// refuse it, as with a low battery, and lets it go when the page is hidden)
async function _nyrAwake(on) {
  const was = _nyr.wake;
  if (!on) { _nyr.wake = null; if (was) was.release().catch(() => {}); return; }
  if (!navigator.wakeLock || document.hidden || (was && !was.released)) return;
  try {
    const w = await navigator.wakeLock.request('screen');
    if (_nyr.on && (!_nyr.wake || _nyr.wake.released)) _nyr.wake = w; else w.release().catch(() => {});
  } catch (e) { /* refused: the display goes by its own settings */ }
}
function _nyrLockPlace() {
  if (!_nyr.lock) return;
  _nyr.lock.firstChild.style.top = Math.max(_appFsOn ? 18 : 13, document.querySelector('header').getBoundingClientRect().bottom - 5) + 'px';
  _nyr.lock.querySelector('.stop').textContent = _appFsOn && !matchMedia('(pointer: coarse)').matches ? 'ESC TWICE TO STOP' : _nysStopText();   // the first one leaves the fullscreen
}
{
  let down = false, downFs = false;   // pressed on what stops the macro; on the fullscreen's button
  // on the pill, in the eclipse on its line of text; with room round it for a finger
  const onStop = (e) => {
    const el = _nys.el ? _nys.el.querySelector('.esc') : _nyr.lock && _nyr.lock.firstChild, b = el && el.getBoundingClientRect();
    return !!b && e.clientX > b.left - 14 && e.clientX < b.right + 14 && e.clientY > b.top - 12 && e.clientY < b.bottom + 12;
  };
  // the readout's Fullscreen button (render-fullscreen.js) is the one thing that works meanwhile
  const onFs = (e) => {
    const b = _nyr.on && !_nys.el && document.getElementById('btnFullscreen').getBoundingClientRect();
    return !!b && b.width > 0 && e.clientX > b.left - 3 && e.clientX < b.right + 3 && e.clientY > b.top - 3 && e.clientY < b.bottom + 3;
  };
  const hold = (e) => {
    if ((!_nyr.on && !_nys.el) || !e.isTrusted) return;
    if (e.type.startsWith('key')) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
      if (e.type === 'keydown' && e.key === 'Escape') { if (_appFsOn && !_nys.el) _appFsSet(false); else _nyrStop(); }
    }
    if (e.type === 'pointerdown') { down = e.isPrimary && e.button === 0 && onStop(e); downFs = e.isPrimary && e.button === 0 && !down && onFs(e); }
    if (e.type === 'pointermove') document.documentElement.classList.toggle('newyear-stop', onStop(e) || onFs(e));
    if (e.type === 'pointerup' && downFs) { downFs = false; if (onFs(e)) _appFsSet(!_appFsOn); }
    if (e.type === 'pointerup' && down) {
      down = false;
      if (onStop(e)) setTimeout(() => { if (_nyr.on || _nys.el) _nyrStop(); }, 60);   // a moment later, so that the rest of the tap still meets the lock
    }
    if (_nyr.on && (e.type === 'click' || e.type === 'touchend')) _nyrAwake(true);   // some browsers give it only after a touch
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  };
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove', 'touchend'])
    window.addEventListener(type, hold, { capture: true, passive: false });
  window.addEventListener('resize', _nyrLockPlace);
  // back from another tab: the time goes on from where it stood
  document.addEventListener('visibilitychange', () => { if (_nyr.on) _nyrAwake(true); if (_nyr.step && _nyr.cap !== Infinity && !document.hidden) _nightSkyReanchorAnim(); });
  if (new URLSearchParams(location.search).has('newyear')) window.addEventListener('load', () => {
    const go = () => { if (!_nys.el) return; if (_routeBusy) setTimeout(go, 100); else _nyrStart(); };   // no eclipse: stopped already
    setTimeout(go, 800);   // after the address's view (render-route.js)
  });
}
