// ─── Night Sky engine (Phase 1: local sidereal time) ───────────────────────────────────────────
// New mode, alongside Gallery/Analyzer/Eclipse: a real star map (constellations from public
// GeoJSON catalogs, see project notes) plus clickable markers for the user's own night-sky photos.
// (Named "Night Sky", not "Sky Map", to avoid colliding with the existing Sky Dome projection
// already called "Sky Map" internally - see render-skydome.js's own file header.)
//
// Unlike the rest of the app (Analyzer/Sky Dome/Sun Graph), which deliberately works in
// day-of-year with NO absolute year - a solargraph repeats every year, so the Sun's position only
// ever needs day-of-year + hour (see pathDeclination()/sunPosition() in core.js) - star positions
// on the sky need a genuine calendar year. Local Sidereal Time (LST) does NOT return to the same
// value each year at a fixed calendar date/UT time: calendar years advance by an integer number of
// days (365 or 366), short of the 365.2422-day tropical year by ~0.2422 day, so GMST at a fixed
// date/time drifts by roughly 0.2422 sidereal days (~87 degrees) per common year, reset by about a
// full day at each leap year - a ~6 hour swing across the leap-year cycle, nowhere near negligible
// for "which stars are up". So this engine takes a real (year, month, day, hourUT), like Eclipse
// mode's per-event dates, not the app's usual day-of-year-only convention.
//
// Algorithm: Julian Date (Meeus, "Astronomical Algorithms" ch.7) + Greenwich/Local Mean Sidereal
// Time (Meeus ch.12, the IAU 1982 GMST-at-UT1 polynomial - UT1/UTC difference (<1s) ignored, well
// below what matters for a naked-eye star map).



// Sidereal time and RA/Dec <-> Az/El (_skyGMSTDeg .. _skyAzElToRaDec): moved to js/sky-astro.js

// Convenience wrapper: star Az/El for a real civil UT date/time, using the app's OWN current
// Location (LAT/hemisphere/LONG/lonHemisphere, core.js) - same "reuse the app's own location"
// pattern as _eclipseLocalCirc().
//
// LAT===90 exactly (true pole) was found to break the whole map: sunPosition()'s own azimuth
// formula divides by cos(phi), which floating-point cos(90°) doesn't quite reach zero for but gets
// close enough to make azimuth numerically unstable/arbitrary per star - every star's ELEVATION
// still comes out correct (= its own declination, a real identity at the pole), but azimuth becomes
// essentially noise, so constellation lines connect points at wildly different, near-random
// directions instead of forming their real shape. core.js's own effectiveLat() already exists for
// exactly this singularity (its own comment: "clamp poles and equator to avoid singularities") but
// only clamps the MAGNITUDE, not the sign - reusing its exact same clamp values here (0.1/89.9)
// rather than inventing a new one.
//
// Frame: Night Sky works in the MEAN EQUINOX OF DATE - the frame of the real sky over the horizon,
// in which the Sun and the Moon come out of their Meeus series. Catalog data is J2000 (the star
// catalog, constellation lines, the RA/Dec of every Catalog photo), so _skyStarAzEl precesses its
// input to the date first (_skyJ2000ToDate); _skyOfDateAzEl takes coordinates already of date (the
// equatorial grid and its labels, the ecliptic).
function _skyOfDateAzEl(raDeg, decDeg, year, month, day, hourUT) {
  const latMagClamped = LAT === 0 ? 0.1 : LAT === 90 ? 89.9 : LAT;
  const lonDegEast = lonHemisphere * LONG;
  const latDegSigned = hemisphere * latMagClamped;
  const lstHours = _skySiderealTimeHours(year, month, day, hourUT, lonDegEast);
  return _skyRaDecToAzEl(raDeg, decDeg, lstHours, latDegSigned);
}
function _skyStarAzEl(raDeg, decDeg, year, month, day, hourUT) {
  const q = _skyJ2000ToDate(raDeg, decDeg, _moonJDE(year, month, day, hourUT));
  return _skyOfDateAzEl(q.ra, q.dec, year, month, day, hourUT);
}
// The same for many stars at once (the deep catalogue on the whole sky): J2000 unit vector ->
// horizon frame [sin az cos el, cos az cos el, sin el] as one 3x3 matrix per moment and Location,
// the precession to the date (_skyPrecessionMatrix) then the equator of date to the horizon, whose
// columns are _skyRaDecToAzElTrue of the three axes (the same clamped latitude and sidereal time as
// _skyOfDateAzEl); refraction is added per star (_skyHorizonAzEl). Agrees with _skyStarAzEl to well
// under 0.001°.
let _skyHorCache = { key: null, m: null };
function _skyJ2000HorizonMatrix() {
  const key = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, LAT, hemisphere, LONG, lonHemisphere].join('|');
  if (_skyHorCache.key === key) return _skyHorCache.m;
  const lat = hemisphere * (LAT === 0 ? 0.1 : LAT === 90 ? 89.9 : LAT);
  const lst = _skySiderealTimeHours(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, lonHemisphere * LONG);
  const col = (ra, dec) => { const p = _skyRaDecToAzElTrue(ra, dec, lst, lat), a = p.az * Math.PI / 180, e = p.el * Math.PI / 180;
    return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)]; };
  const H = [col(0, 0), col(90, 0), col(0, 90)];   // images of the date's x, y, z axes
  const P = _skyPrecessionMatrix(_moonJDE(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT));
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i][j] = H[0][i] * P[0][j] + H[1][i] * P[1][j] + H[2][i] * P[2][j];
  _skyHorCache = { key, m };
  return m;
}
// Apparent {az, el} [°] of the J2000 unit vector (x, y, z) through matrix m (_skyJ2000HorizonMatrix)
function _skyHorizonAzEl(m, x, y, z) {
  const u0 = m[0][0] * x + m[0][1] * y + m[0][2] * z, u1 = m[1][0] * x + m[1][1] * y + m[1][2] * z, u2 = m[2][0] * x + m[2][1] * y + m[2][2] * z;
  const elTrue = Math.asin(Math.max(-1, Math.min(1, u2))) * 180 / Math.PI;
  let az = Math.atan2(u0, u1) * 180 / Math.PI;
  if (az < 0) az += 360;
  return { az, el: elTrue + _skyRefractionDeg(elTrue) };
}
// _skyPrecessionMatrix, _skyDomeUnitVecRaDec, _skyJ2000ToDate: moved to js/sky-astro.js

// ─── Astro Catalog frame geometry (build 40_1) ─────────────────────────────────────────────────
// Local East/North unit tangent vectors at a given point on the celestial sphere (RA/Dec, degrees)
// - "East" is the direction of increasing RA, "North" the direction of increasing Dec, at that
// exact point. Standard orthonormal basis for the gnomonic (tangent-plane) construction below.
function _skyRaDecTangentBasis(raDeg, decDeg) {
  const ra = raDeg * Math.PI / 180, dec = decDeg * Math.PI / 180;
  const v0 = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  const east = [-Math.sin(ra), Math.cos(ra), 0];
  const north = [-Math.sin(dec) * Math.cos(ra), -Math.sin(dec) * Math.sin(ra), Math.cos(dec)];
  return { v0, east, north };
}
// Offsets a field centre (raDeg, decDeg) by (uRad, vRad) - u along local East, v along local
// North, both RADIANS - via an EXACT gnomonic (tangent-plane) construction: build the 3D point
// v0 + u*east + v*north (a point on the plane tangent to the sphere at v0) and re-normalize it
// back onto the unit sphere - a central projection from the sphere's own centre, exact for any
// offset (not a small-angle approximation), the standard technique for framing a telescope/camera
// field. Same family of spherical-astronomy math as the rest of this section (sidereal time,
// RA/Dec->Az/El above) - not a flat-plane shortcut. Returns {raDeg, decDeg}.
function _skyOffsetRaDec(raDeg, decDeg, uRad, vRad) {
  const { v0, east, north } = _skyRaDecTangentBasis(raDeg, decDeg);
  const px = v0[0] + uRad * east[0] + vRad * north[0];
  const py = v0[1] + uRad * east[1] + vRad * north[1];
  const pz = v0[2] + uRad * east[2] + vRad * north[2];
  const len = Math.hypot(px, py, pz) || 1;
  const decOut = Math.asin(Math.max(-1, Math.min(1, pz / len)));
  let raOut = Math.atan2(py / len, px / len);
  if (raOut < 0) raOut += 2 * Math.PI;
  return { raDeg: raOut * 180 / Math.PI, decDeg: decOut * 180 / Math.PI };
}
// The 4 corners (order: TL, TR, BR, BL) of a rectangular photo frame - centre RA/Dec + field of
// view width/height (degrees, full extent) + rotation (Position Angle, degrees, standard
// astronomical convention: 0 = frame's "up" points North, positive rotates that "up" direction
// toward East) - plus, for each corner, its two short "L" bracket-arm endpoints (toward its two
// neighbouring corners, NIGHTSKY_FRAME_L_FRAC of the way there) for _nightSkyDrawCatalogFrame
// below. Built entirely in the same local (east, north) tangent-plane offsets as
// _skyOffsetRaDec above - not a naive RA/Dec lerp, which would distort badly near the poles.
const NIGHTSKY_FRAME_L_FRAC = 0.22;
function _nightSkyFrameCorners(raDeg, decDeg, fovWDeg, fovHDeg, rotationDeg) {
  const D2R = Math.PI / 180;
  // _skyOffsetRaDec's (u, v) are TANGENT-PLANE distances (the gnomonic/rectilinear mapping a real
  // camera lens follows: a point at field angle theta from the optical axis lands tan(theta) from
  // centre on the sensor/tangent plane, not theta itself) - halfW/halfH must be tan(half-FOV), not
  // the half-FOV angle in radians. Using the angle directly (an earlier version of this function
  // did) is only the small-angle approximation tan(x)~=x, invisible for a narrow FOV (a few degrees
  // - where the two are equal to several decimal places) but a large, real undersizing for a wide
  // one: found via the user's own wide-angle aurora shot (A2024-05-11_AUR06, 104x63.2 deg) - the
  // frame's true corner-to-centre angular distance came out ~46.7 deg instead of the correct
  // ~54.8 deg (verified via proper spherical angular separation, not a flat Pythagorean estimate,
  // which itself isn't exactly right either at this FOV - only the full tan()-then-atan() round
  // trip is).
  const halfW = Math.tan(fovWDeg / 2 * D2R), halfH = Math.tan(fovHDeg / 2 * D2R);
  const rot = rotationDeg * D2R;
  // "up"/"right" as (east, north) components - pre-rotation up=North/right=East; PA rotates "up"
  // toward East by `rot`, "right" turns the same way (stays perpendicular to "up").
  const upE = Math.sin(rot), upN = Math.cos(rot);
  const rightE = Math.cos(rot), rightN = -Math.sin(rot);
  const toOffset = ([rx, ry]) => _skyOffsetRaDec(raDeg, decDeg, rx * rightE + ry * upE, rx * rightN + ry * upN);

  const cornersLocal = [[-halfW, halfH], [halfW, halfH], [halfW, -halfH], [-halfW, -halfH]];   // TL,TR,BR,BL
  const corners = cornersLocal.map(toOffset);
  const arms = cornersLocal.map(([rx, ry], i) => {
    const prev = cornersLocal[(i + 3) % 4], next = cornersLocal[(i + 1) % 4];
    const toPrev = [rx + (prev[0] - rx) * NIGHTSKY_FRAME_L_FRAC, ry + (prev[1] - ry) * NIGHTSKY_FRAME_L_FRAC];
    const toNext = [rx + (next[0] - rx) * NIGHTSKY_FRAME_L_FRAC, ry + (next[1] - ry) * NIGHTSKY_FRAME_L_FRAC];
    return [toOffset(toPrev), toOffset(toNext)];
  });
  return { corners, arms };
}

// The Sun's own real Az/El for a real civil UT date/time, in the equinox of date like everything
// else Night Sky draws (see _skyStarAzEl): geocentric ecliptic longitude of date from Meeus ch. 25
// (_skySunEclipticOfDate, ~0.01 deg, the Sun's own latitude taken as 0), rotated to equatorial with
// the mean obliquity of date, then the same _skyRaDecToAzEl() as every star. Solar parallax (8.8")
// and nutation (~17") are left out. REAL signed latitude (LAT*hemisphere), not the flat scan's "path"
// convention; same LAT===0/90 clamp as _skyStarAzEl, since sunPosition's azimuth formula divides by
// cos(latitude).
function _nightSkySunRaDec(year, month, day, hourUT) {
  const jde = _moonJDE(year, month, day, hourUT);
  const sun = _skySunEclipticOfDate(jde);
  return _moonEclToEq(sun.lambda, 0, _moonMeanObliquityDeg(jde));
}
// Apparent (refracted) position - drawing, rise/set.
function _nightSkySunAzEl(year, month, day, hourUT) {
  const eq = _nightSkySunRaDec(year, month, day, hourUT);
  const latMag = LAT === 0 ? 0.1 : LAT === 90 ? 89.9 : LAT;
  const lst = _skySiderealTimeHours(year, month, day, hourUT, lonHemisphere * LONG);
  return _skyRaDecToAzEl(eq.ra, eq.dec, lst, hemisphere * latMag);
}
// True (geometric) position - the twilight phases, which are defined on the Sun's true altitude.
function _nightSkySunAzElTrue(year, month, day, hourUT) {
  const eq = _nightSkySunRaDec(year, month, day, hourUT);
  const latMag = LAT === 0 ? 0.1 : LAT === 90 ? 89.9 : LAT;
  const lst = _skySiderealTimeHours(year, month, day, hourUT, lonHemisphere * LONG);
  return _skyRaDecToAzElTrue(eq.ra, eq.dec, lst, hemisphere * latMag);
}

// ─── Phase 3: load the vendored catalog data ───────────────────────────────────────────────────
// data/celestial/*.json are vendored, unmodified copies from the D3-Celestial project (BSD-3-
// Clause, Olaf Frohn) - see data/celestial/NOTICE.md for the full license text and original
// catalog sources (XHIP/Hipparcos for stars, IAU for constellation lines). Fetched at runtime as
// plain JSON, same pattern as filelist_eclipse.json - NOT loaded as <script> tags.
//
// Coordinates in both files are [RA, Dec] in degrees, J2000, RA pre-converted by D3-Celestial to
// -180..180 (its own GeoJSON convention) - kept as-is here rather than re-normalized to 0..360,
// since _skyRaDecToAzEl's H = LST*15 - RA works correctly for any RA representation (it normalizes
// H itself afterwards).
let _skyStars = [];            // [{id, mag, bv, raDeg, decDeg}, ...]
let _skyConstellations = [];   // [{id, rank, lines: [[[ra,dec], [ra,dec], ...], ...]}, ...] (MultiLineString)
let _skyDataLoaded = false;

function _skyLoadData() {
  return Promise.all([
    fetch('data/celestial/stars.6.json').then(r => r.json()),
    fetch('data/celestial/constellations.lines.json').then(r => r.json()),
    _mwLoad(),   // the Milky Way (render-milkyway.js); never rejects, the sky draws without it
    _dsoLoad(),  // deep sky objects (render-deepsky.js); the same
  ]).then(([starsGeo, constGeo]) => {
    _skyStars = starsGeo.features.map(f => ({
      id: f.id,
      mag: f.properties.mag,
      bv: f.properties.bv,
      raDeg: f.geometry.coordinates[0],
      decDeg: f.geometry.coordinates[1],
    }));
    _skyConstellations = constGeo.features.map(f => ({
      id: f.id,
      rank: f.properties.rank,
      lines: f.geometry.coordinates,
    }));
    _skyDataLoaded = true;
    return { starCount: _skyStars.length, constellationCount: _skyConstellations.length };
  });
}

// ─── Phase 4: Night Sky mode - top-level mode toggle + canvas skeleton ─────────────────────────
// Peer of Gallery/Analyzer/Eclipse (NOT an Analyzer sub-view like Sky Dome/Sun Graph/3D Model,
// which live on the mode wheel) - same "piggyback on Analyzer's canvas-container/panel
// scaffolding" pattern as Eclipse (enterEclipse(), render-eclipse.js): entering just means "be in
// Analyzer, then take over the canvas". Toggles back off to the plain Image sub-view, not out of
// Analyzer entirely. This mirrors enterEclipse()/exitEclipse() call-for-call; see that function's
// own comments for why each line is there.
//
// Build 40_1 gave Night Sky a second-level split of its own, Catalog | Visualization, mirroring
// Eclipse's identical split (eclipseSubView/enterEclipseCatalog/enterEclipseVisualization,
// js/render-eclipse.js) - Catalog (a tile grid of astrophotography shots, filelist_astro.json);
// Visualization (the landing view, in Planetarium, every time Night Sky is entered) is everything this whole
// section used to do directly, unchanged underneath (the actual Sky Map/Planetarium star-map
// canvas, still switched via its own separate, lower-level wheel, NIGHTSKY_SUBMODE_VALUES below -
// that split was NOT replaced, just nested one level deeper).
let nightSkyActive = false;
let nightSkyTopView = 'catalog';   // 'catalog' | 'visualization'

function enterNightSky() {
  // Mutually exclusive canvas takeovers: 3D Model, Sun Graph, Sky Dome, Eclipse, Night Sky.
  if (typeof theaterMode3D !== 'undefined' && theaterMode3D && typeof exitTheater3D === 'function') exitTheater3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive && typeof exitSunGraph === 'function') exitSunGraph();
  if (typeof skyDomeActive !== 'undefined' && skyDomeActive && typeof exitSkyDome === 'function') exitSkyDome();
  if (typeof eclipseActive !== 'undefined' && eclipseActive && typeof exitEclipse === 'function') exitEclipse();

  const container = document.getElementById('canvasContainer');
  const uploadZone = document.getElementById('uploadZone');
  container.classList.remove('hidden');
  if (uploadZone) uploadZone.classList.add('hidden');

  document.getElementById('mainCanvas').style.pointerEvents = 'none';
  document.getElementById('statusWrap').style.display = 'none';
  document.getElementById('can3dPanel').classList.remove('visible');
  document.getElementById('displaySection').style.display = 'none';
  document.getElementById('eclipseDisplaySection').style.display = 'none';
  // Shown for BOTH sub-views (not just Visualization) - same reasoning as Eclipse's own
  // eclipseDisplaySection: Az/Alt/Labels/Equatorial/Horizon apply to Catalog too in principle
  // (harmless to leave visible even though Catalog's own tiles are static thumbnails, not live
  // renders that would actually respect them).
  document.getElementById('nightSkyDisplaySection').style.display = 'flex';
  // Calibration panel: same "Location/Time zone stay, pinhole sliders don't apply" split as
  // Eclipse (_eclipseLocalCirc's own comment) - the Date block's own show/hide moved to
  // enterNightSkyVisualization()/exitNightSkyVisualization() below, since Catalog doesn't drive a
  // single current date/time the way Visualization does.
  document.getElementById('calibNonLocationGroup').classList.add('hidden');
  document.getElementById('btnCalibReset').classList.add('hidden');
  // The header formula ("pinhole projection definition...") is Solargraph/Analyzer-specific and has
  // no meaning for a real star map - hidden the same way Eclipse already hides it for its own
  // duration (enterEclipse/exitEclipse, render-eclipse.js), restored on exit below.
  document.getElementById('headerFormula').style.display = 'none';
  _hdrNotesFit();
  // Apparent/Mean/Standard only drives the general app's displayHour()/EoT pipeline; Night Sky's
  // times are always clock time at the Time zone offset and never read timeDisplayMode, so the
  // switcher has no effect here. Hidden like in Eclipse: visibility, not display, since the
  // clock's box holds the flush-right header group in place (.time-mode-wrap, css/style.css).
  document.getElementById('btnTimeMode').style.visibility = 'hidden';
  document.getElementById('timeModeMenu').classList.remove('open');

  document.getElementById('btnModeAnalyzer').className = 'mode-btn';
  document.getElementById('btnModeNightSky').classList.add('active-night-sky');

  nightSkyActive = true;
  document.getElementById('nightSkyTopRow').style.display = 'flex';
  _nightSkyTopWheel.render();   // just became visible/measurable - re-measure its own width

  // Every entry from the main menu (this function only ever runs from the #btnModeNightSky click
  // handler - see below) re-syncs date/time/time zone to the real current moment, the same effect
  // as the SET NOW button (§13.3, build 39_1) - Night Sky is a live star map, so landing back on
  // "now" on every visit is the expected baseline; also a sane Catalog-browsing default even
  // before any tile is picked, and Visualization's own baseline if entered without picking one.
  _nightSkySetNow();

  // Always land on Visualization - Planetarium, regardless of which view was showing last time
  // Night Sky was active (the same "fixed landing view" convention as Eclipse's own
  // enterEclipse()/_eclipseSubIndex).
  _nightSkySubmodeIndex = NIGHTSKY_SUBMODE_VALUES.indexOf('planetarium');
  nightSkySubmode = 'planetarium';
  _nightSkyTopIndex = NIGHTSKY_TOP_VALUES.indexOf('visualization');
  _nightSkyTopWheel.render();
  enterNightSkyVisualization();

  if (typeof updateViewButtons === 'function') updateViewButtons();
}

function exitNightSky() {
  if (nightSkyTopView === 'visualization') exitNightSkyVisualization(); else exitNightSkyCatalog();
  document.getElementById('nightSkyTopRow').style.display = 'none';
  document.getElementById('mainCanvas').style.pointerEvents = '';
  document.getElementById('headerFormula').style.display = '';
  _hdrNotesFit();
  document.getElementById('btnTimeMode').style.visibility = '';
  nightSkyActive = false;
  _nightSkyMagHoldSync();   // no field holds the Mag ≤ slider outside Night Sky
  if (typeof _appFsSync === 'function') _appFsSync();   // fullscreen button (render-fullscreen.js)

  document.getElementById('can3dPanel').classList.add('visible');
  document.getElementById('displaySection').style.display = '';
  document.getElementById('nightSkyDisplaySection').style.display = 'none';
  document.getElementById('calibNonLocationGroup').classList.remove('hidden');
  document.getElementById('btnCalibReset').classList.remove('hidden');
  document.getElementById('btnModeNightSky').classList.remove('active-night-sky');
  // Restore Analyzer's own active look, since it was suppressed above while Night Sky had the
  // spotlight - only when actually staying in Analyzer (leaving for Gallery sets both buttons'
  // classes itself right after this returns) - same reasoning as exitEclipse().
  if (currentMode === 'analyzer') document.getElementById('btnModeAnalyzer').className = 'mode-btn active-analyzer';

  if (typeof updateViewButtons === 'function') updateViewButtons();
  if (currentMode === 'analyzer') {
    setDisplaySectionEnabled(true);
    document.getElementById('statusWrap').style.display = 'flex';
    if (!imgBitmap) {
      document.getElementById('uploadZone').classList.remove('hidden');
      document.getElementById('canvasContainer').classList.add('hidden');
    }
  }
}

// ── Catalog / Visualization second-level split (build 40_1) - same wheel-picker widget as the
// Analyzer sub-view switcher, Sky Dome's projection switch, and Eclipse's own identical split
// (makeWheelPicker(), js/controls.js). ────────────────────────────────────────────────────────────
const NIGHTSKY_TOP_VALUES = ['catalog', 'visualization'];
const NIGHTSKY_TOP_LABELS = ['CATALOG', 'VISUALIZATION'];
const NIGHTSKY_TOP_N = NIGHTSKY_TOP_VALUES.length;
let _nightSkyTopIndex = 0;
function _nightSkyStepTop(dir) {
  _nightSkyTopIndex = ((_nightSkyTopIndex + dir) % NIGHTSKY_TOP_N + NIGHTSKY_TOP_N) % NIGHTSKY_TOP_N;
}
function _nightSkyCommitTop() {
  const target = NIGHTSKY_TOP_VALUES[_nightSkyTopIndex];
  if (target === 'catalog') enterNightSkyCatalog(); else enterNightSkyVisualization();
  _nightSkyTopWheel.render();
}
const _nightSkyTopWheel = makeWheelPicker(document.getElementById('nightSkyTopWheelTrack'), {
  labelAt: (off) => NIGHTSKY_TOP_LABELS[((_nightSkyTopIndex + off) % NIGHTSKY_TOP_N + NIGHTSKY_TOP_N) % NIGHTSKY_TOP_N],
  step: _nightSkyStepTop,
  itemW: 104,
  onCommit: _nightSkyCommitTop,
});
document.getElementById('btnNightSkyTopDec').addEventListener('click', () => { _nightSkyStepTop(-1); _nightSkyCommitTop(); });
document.getElementById('btnNightSkyTopInc').addEventListener('click', () => { _nightSkyStepTop(1);  _nightSkyCommitTop(); });

function enterNightSkyCatalog() {
  if (typeof _nsTrLocking === 'function' && _nsTrLocking()) return;   // star trails: the view stays
  nightSkyTopView = 'catalog';
  exitNightSkyVisualization();
  document.getElementById('nightSkyCatalogPanel').style.display = 'flex';
  // The top Az/Alt/Day/Time/Dir readout describes one instant of one view - meaningless while just
  // browsing the grid (there's no single "current" position/time here). visibility (not display)
  // so the row's own space stays reserved - same as Eclipse's own enterEclipseCatalog().
  document.getElementById('readout').style.visibility = 'hidden';
  _nightSkyRenderCatalogGrid();
}
function exitNightSkyCatalog() {
  document.getElementById('nightSkyCatalogPanel').style.display = 'none';
  document.getElementById('readout').style.visibility = '';
}

function enterNightSkyVisualization() {
  nightSkyTopView = 'visualization';
  exitNightSkyCatalog();

  document.getElementById('nightSkyCanvas').style.display = 'block';
  document.getElementById('nightSkyDateGroup').style.display = 'flex';
  document.getElementById('nightSkyTimeWrap').style.display = 'flex';
  document.getElementById('nightSkySubmodeRow').style.display = 'flex';
  document.getElementById('nightSkyStatusWrap').style.display = 'flex';
  _nightSkySubmodeWheel.render();   // just became visible/measurable - re-measure its own width
  // The top Az/Alt/Dir readout now tracks the cursor over the sky (see the pointermove listener
  // further down this file) - stays visible, just reset to placeholders (no hover yet) instead of
  // left showing stale values from whatever view was active before. Day/Time show the currently
  // SELECTED date/time instead (same "driven by the current view, not the cursor" pattern as
  // Eclipse's own _eclipseUpdateReadout) - _nightSkySyncControls() below populates those for real,
  // so they're not blanked here.
  _nightSkyClearReadout();
  _nightSkyUpdatePlanetControlsVisibility();
  _nightSkyUpdatePresentationLock();
  if (nightSkySubmode === 'sungraph') enterNightSkySunGraph();   // render-nightsky-sungraph.js

  // Date/time controls only just became visible/measurable - sync their displayed values and
  // re-measure the wheel widths (same reasoning as _eclipseSubWheel.render() on Eclipse entry).
  _nightSkySyncControls();

  resizeNightSky();
  // Data only needs fetching once - the promise re-fires drawNightSky() when it resolves, so a
  // second entry into Night Sky (already loaded) draws immediately instead of waiting again.
  if (!_skyDataLoaded) {
    _skyLoadData().then(() => { if (nightSkyActive && nightSkyTopView === 'visualization') drawNightSky(); })
      .catch(err => console.warn('Night Sky: failed to load celestial data', err));
  } else {
    drawNightSky();
  }
}
let _nightSkyLeavingVis = false;   // read by _nsGlobeActive (render-nightsky-globe.js)
function exitNightSkyVisualization() {
  // Orbit counts as off from here: a redraw on the way out (the picker reset below) would show its
  // camera panel and rose again and take the Sun and Moon switches over a second time, losing
  // their own state; _nsGlobeSyncUI at the end hides the controls and gives the switches back
  _nightSkyLeavingVis = true;
  // A catalog photo's frame is only ever loadable via the Catalog tile that set it (user's own
  // requirement) - it never persists across leaving Visualization, whether to Catalog, to Sky Map
  // (see _nightSkyCommitSubmode's own clear, the other half of this), or out of Night Sky entirely
  // (exitNightSky() calls this same function while in Visualization). Returning to Planetarium
  // later always starts from a clean slate, not a stale photo from a previous visit.
  _nightSkyActiveFrame = null;
  _nightSkyPlanetZoomReclamp();
  if (typeof _nsTrSync === 'function') _nsTrSync();   // a star trails photo's exposure ends with it
  // Stop the animation loop, if running - it has no reason to keep advancing time (and burning a
  // rAF callback) once the canvas showing it is hidden.
  if (typeof _nightSkyAnimActive !== 'undefined' && _nightSkyAnimActive && typeof _nightSkyStopAnim === 'function') _nightSkyStopAnim();
  exitNightSkySunGraph();
  document.getElementById('nightSkyCanvas').style.display = 'none';
  document.getElementById('nightSkyDateGroup').style.display = 'none';
  document.getElementById('nightSkyTimeWrap').style.display = 'none';
  document.getElementById('nightSkySubmodeRow').style.display = 'none';
  document.getElementById('nightSkyStatusWrap').style.display = 'none';
  // Hidden directly, not via _nightSkyUpdatePlanetControlsVisibility(): exitNightSky() calls this
  // while nightSkyTopView is still 'visualization' and nightSkyActive still true, so that
  // function's own condition would keep the slider on screen.
  document.getElementById('nightSkyPlanetZoomCtl').style.display = 'none';
  document.getElementById('btnNightSkyPicker').style.display = 'none';
  // the search, the Sky Map's rotate button and the export, with their panels
  document.getElementById('btnNightSkySearch').style.display = 'none';
  document.getElementById('btnNightSkyMapRotate').style.display = 'none';
  document.getElementById('btnNightSkyExport').style.display = 'none';
  document.getElementById('btnNightSkyEquipment').style.display = 'none';
  if (typeof _nsFolStop === 'function') {   // follow the phone (render-nightsky-follow.js): off, hidden
    _nsFolStop();
    document.getElementById('btnNightSkyFollow').style.display = 'none';
    document.body.classList.remove('ns-follow-shown');
  }
  if (typeof _nsAllskySyncUI === 'function') _nsAllskySyncUI();   // the frame is gone: overlay button and slider hide
  document.getElementById('nightSkyEquipmentChips').style.display = 'none';
  document.getElementById('nightSkyEquipmentMount').style.display = 'none';
  if (typeof _nsSearchSetOpen === 'function') { _nsSearchSetOpen(false); _nsSearch.mark = null; }
  if (typeof _nsEqSetOpen === 'function') _nsEqSetOpen(false);
  if (typeof _nsExportSetOpen === 'function') _nsExportSetOpen(false);
  _nightSkyPickerSetActive(false);
  _nightSkyUpdatePresentationLock();
  // Own readout contributions (Az/Alt/Dir from the cursor listener, Day/Time from
  // _nightSkyUpdateReadout via _nightSkySyncControls) don't belong to whatever view comes next -
  // clear them here rather than leaving them to whatever the next mode's own trigger happens to be.
  _nightSkyClearReadout();
  document.getElementById('valDay').textContent = '—';
  document.getElementById('valTime').textContent = '—';
  document.getElementById('nightSkyFrameThumb').style.display = 'none';
  if (typeof _nsGlobeSyncUI === 'function') _nsGlobeSyncUI();
  _nightSkyLeavingVis = false;
}

// ─── Astro Catalog (build 40_1) - tile grid of astrophotography shots (filelist_astro.json),
// mirroring Eclipse's own Catalog/photo-gallery pattern (js/render-eclipse.js). Clicking a tile
// applies its EXIF date/time/location, centers the Planetarium camera on the shot's own target
// RA/Dec, and draws a 4-corner "L" bracket frame there (_nightSkyDrawCatalogFrame, near the other
// Planetarium draw functions further down) - purely an orientation aid, not warped/scaled to the
// photo itself. The floating square thumbnail and fullscreen photo modal live there too, next to
// where the frame itself gets drawn/positioned on every redraw.

// Parses "10h41m00s" -> hours (decimal), "+41°16'00\"" -> degrees (decimal, sign-aware) - the
// traditional sexagesimal notation any planetarium tool displays, easiest to hand-transcribe into
// filelist_astro.json (same "author by hand" workflow as filelist_eclipse.json's own timeUtc
// strings - no live EXIF parsing in the browser).
function _nightSkyParseRaHours(str) {
  const m = /(-?\d+)h\s*(\d+)m\s*([\d.]+)s/.exec(str || '');
  if (!m) return 0;
  return parseFloat(m[1]) + parseFloat(m[2]) / 60 + parseFloat(m[3]) / 3600;
}
function _nightSkyParseDecDeg(str) {
  const m = /([+-]?)(\d+)°\s*(\d+)'\s*([\d.]+)"/.exec(str || '');
  if (!m) return 0;
  const mag = parseFloat(m[2]) + parseFloat(m[3]) / 60 + parseFloat(m[4]) / 3600;
  return m[1] === '-' ? -mag : mag;
}

let _nightSkyAstroCatalog = [];   // filelist_astro.json, fetched once at module load
let _nightSkyCatalogTypeFilter = 'all';   // 'all' | 'landscape' | 'solar_system' | 'deep_sky' | 'star_trails' | 'all_sky'
async function _nightSkyLoadAstroCatalog() {
  try {
    const res = await fetch('filelist_astro.json', { cache: 'no-cache' });   // hand-edited, always revalidate
    _nightSkyAstroCatalog = await res.json();
  } catch (e) { console.warn('Night Sky: failed to load astro catalog', e); }
  if (nightSkyActive && nightSkyTopView === 'catalog') _nightSkyRenderCatalogGrid();
}
_nightSkyLoadAstroCatalog();

function _nightSkyRenderCatalogGrid() {
  const grid = document.getElementById('nightSkyCatalogGrid');
  if (!grid) return;
  // Newest first (top-left), same reasoning as Eclipse's own catalog sort (registration/array
  // order doesn't imply chronological order) - date_utc is "YYYY-MM-DD", so a plain string compare
  // already sorts chronologically.
  const entries = (_nightSkyAstroCatalog || []).slice()
    .sort((a, b) => (b.date_utc || '').localeCompare(a.date_utc || ''));
  grid.innerHTML = '';
  for (const entry of entries) {
    if (_nightSkyCatalogTypeFilter !== 'all' && entry.category !== _nightSkyCatalogTypeFilter) continue;

    const tile = document.createElement('div');
    tile.className = 'catalog-tile clickable';
    tile.title = 'Open ' + (entry.object_name || entry.id);

    const thumb = document.createElement('img');
    thumb.className = 'catalog-tile-thumb';
    thumb.src = entry.thumbnail;
    thumb.alt = entry.object_name || entry.id;
    tile.appendChild(thumb);

    const dateLbl = document.createElement('div');
    dateLbl.className = 'catalog-tile-date';
    dateLbl.textContent = entry.date_utc || '';
    tile.appendChild(dateLbl);

    const captionLbl = document.createElement('div');
    captionLbl.className = 'catalog-tile-caption';
    captionLbl.textContent = entry.object_name || entry.id;
    tile.appendChild(captionLbl);

    if (entry.video) {
      const badge = document.createElement('div');
      badge.className = 'video-badge';
      badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.833 5 L20.333 12 L7.833 19 Z" fill="currentColor"/></svg>';
      tile.appendChild(badge);
      tile.title += ' (with video)';
    }

    tile.addEventListener('click', () => {
      _nightSkyApplyCatalogTile(entry);
      _nightSkyTopIndex = 1;
      _nightSkyTopWheel.render();
      enterNightSkyVisualization();
    });
    grid.appendChild(tile);
  }
  if (_nightSkyCatalogTypeFilter === 'all') grid.appendChild(_nightSkyCalibTile());
}
// The last tile under ALL: not a photo but the way to the calibration page (allsky_tool.html, opened
// in a new tab like the Warp tool). Same frame as a photo tile, its picture NIGHTSKY_CALIB_TILE_IMG;
// one label "PHOTO CALIBRATION" in the date line, the caption line kept empty so the grid rows stay
// level. Without the picture the square stays the panel's dark grey.
const NIGHTSKY_CALIB_TILE_IMG = 'img/astro/photo_calib_T.jpg';
function _nightSkyCalibTile() {
  const tile = document.createElement('div');
  tile.className = 'catalog-tile clickable catalog-tile-calib';
  tile.title = 'Open Photo calibration: calibrate your own photo so it can be laid over the sky';
  const thumb = document.createElement('img');
  thumb.className = 'catalog-tile-thumb';
  thumb.alt = 'Photo calibration';
  thumb.addEventListener('error', () => {   // no picture yet: an empty dark square, no broken-image mark
    thumb.classList.add('missing');
    thumb.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  }, { once: true });
  thumb.src = NIGHTSKY_CALIB_TILE_IMG;
  tile.appendChild(thumb);
  const label = document.createElement('div');
  label.className = 'catalog-tile-date';
  label.textContent = 'PHOTO CALIBRATION';
  tile.appendChild(label);
  const caption = document.createElement('div');
  caption.className = 'catalog-tile-caption';
  caption.textContent = '\u00a0';
  tile.appendChild(caption);
  tile.addEventListener('click', () => window.open('allsky_tool.html', '_blank', 'noopener'));
  return tile;
}
document.getElementById('nightSkyCatalogTypeFilter').addEventListener('click', (e) => {
  const filterEl = document.getElementById('nightSkyCatalogTypeFilter');
  const btn = e.target.closest('.ns-btn');
  if (!btn || !filterEl.contains(btn)) return;
  _nightSkyCatalogTypeFilter = btn.dataset.type;
  filterEl.querySelectorAll('.ns-btn').forEach((b) => b.classList.toggle('active', b === btn));
  _nightSkyRenderCatalogGrid();
});

// Applies one catalog tile's date/time/location (mirrors _nightSkySetNow()'s own shape - state
// assignment + applyLat/Long/TimeZone + _nightSkySyncControls, just sourced from the tile instead
// of Date.now()), stores its frame definition for _nightSkyDrawCatalogFrame, and centers the
// Planetarium camera on the frame's own target Az/El - the only "center camera on Az/El" logic
// anywhere in this file (the existing camera is otherwise only ever moved by the drag handler).
// Chooses a zoom (up to NIGHTSKY_FRAME_ZOOM_CAP = 20x, the slider's own maximum) that frames the photo's
// own boundary with a comfortable reserve, rather than leaving zoom at whatever it was before this
// tile was picked - zoom in as far as the cap allows, as long as the frame's own boundary still fits
// in view with margin to spare. The equidistant fisheye's screen radius from the view direction is
// exactly proportional to zoom * (angle from that direction) - see _nightSkyPlanetProjectRaw's own
// r = FOCAL*theta identity - so the zoom that lands the frame's farthest corner at a given fraction
// of layout.scale (empirically, the shorter canvas dimension's half-width, reached at theta~54° at
// the default zoom=1x/FOCAL=1.15 calibration) can be solved directly, no trial-and-error/binary
// search needed - and layout.scale itself cancels out of the formula entirely, so this doesn't
// even need to know the canvas's current on-screen size.
const NIGHTSKY_FRAME_ZOOM_MARGIN = 0.85;   // corners land 85% of the way to the visible edge - reserve, not flush against it
const NIGHTSKY_FRAME_ZOOM_CAP = 20;        // auto-framing reaches the slider's own 20x (a narrow solar or lunar frame needs it)
function _nightSkyFitZoomForFrame(fovWDeg, fovHDeg) {
  const D2R = Math.PI / 180;
  const halfW = Math.tan(fovWDeg / 2 * D2R), halfH = Math.tan(fovHDeg / 2 * D2R);
  // Corner-to-centre angle - all 4 corners are equidistant from centre by construction (see
  // _nightSkyFrameCorners/the gnomonic tangent-plane build), so any one of them gives thetaMax.
  const thetaMax = Math.atan(Math.hypot(halfW, halfH));
  return Math.min(NIGHTSKY_FRAME_ZOOM_CAP, NIGHTSKY_FRAME_ZOOM_MARGIN / (_NIGHTSKY_PLANET_BASE_FOCAL * thetaMax));   // lower bound: setNightSkyPlanetZoom's own 0.5x clamp
}
// All-sky photo (category "all_sky", js/allsky-model.js): the camera looks at the zenith, so thetaMax
// is the zenith distance of the photo's lowest edge (90 - alt_edge) plus the camera's own offset
// from the zenith; the same margin and cap as a rectangular photo. The result may be below the
// slider's 0.5x; _nightSkyPlanetZoomMin lets the zoom go that low while the photo is presented.
function _nightSkyFitZoomForAllsky(frame) {
  const D2R = Math.PI / 180, cal = frame.calib;
  // without a calibration the whole sky down to the horizon (alt_edge 0)
  const altEdge = !cal ? 0 : Number.isFinite(cal.alt_edge) ? cal.alt_edge : _allskyEdgeMinAlt(cal);
  const thetaMax = (90 - altEdge) * D2R + (Math.PI / 2 - _nightSkyPlanet3D.camEl);
  return Math.min(NIGHTSKY_FRAME_ZOOM_CAP, NIGHTSKY_FRAME_ZOOM_MARGIN / (_NIGHTSKY_PLANET_BASE_FOCAL * thetaMax));
}
// The edge of an all-sky photo's circle (calib.circle_px, else the circle inscribed in the image) on the sky: 180 points every 2 degrees
// round the circle, clockwise from image-up, as apparent {az, el} at the photo's own time_utc
// (calibration only, no per-frame time shift). A point the projection can't map is null: the
// outline has a gap there.
function _nightSkyAllskyEdgeAzEl(frame) {
  const cal = frame.calib, out = [];
  if (!cal) return out;   // not calibrated: no outline
  const [cx, cy, r] = _allskyCircle(cal);
  for (let k = 0; k < 180; k++) {
    const a = k * 2 * Math.PI / 180;
    out.push(_allskyInverse(cal, cx + r * Math.sin(a), cy - r * Math.cos(a)));
  }
  return out;
}
// A rectangular photo with a calibration (calib kind 'frame', resolved for the photo's place and
// moment): its outline is the edge of its usable rectangle (calib.crop_px, else the whole image;
// _allskyFrameRect) on the sky (_allskyFrameOutline), as apparent {az, el} at time_utc: about 200
// points for any side ratio, the four corners among them.
const NIGHTSKY_FRAME_OUTLINE_N = 200;
function _nightSkyFrameOutlineN() { return NIGHTSKY_FRAME_OUTLINE_N; }
// The calibrated outline of the presented photo, apparent {az, el} (null where unmapped): the all-sky
// circle (_nightSkyAllskyEdgeAzEl) or the framed photo's edge (computed once when it is presented);
// none without a calibration. While the overlay shows the video instead of the photo, the edge of
// the video's picture (_nsAllskyVideoOutline, render-nightsky-allsky.js), so the frame always runs
// along the edge of what is projected.
function _nightSkyCalibOutlineAzEl(frame) {
  if (!_nightSkyFrameCalibrated(frame)) return [];
  if (frame.kind === 'allsky') return _nightSkyAllskyEdgeAzEl(frame);
  const video = typeof _nsAllskyVideoOutline === 'function' ? _nsAllskyVideoOutline(frame) : null;
  return video || frame.outline;
}
// Calibrated framed photo: the zoom that lands the outline point farthest from the camera's own
// direction (after its altitude clamp) at the same reserve and cap as an uncalibrated photo. May be
// below the slider's 0.5x for a very wide frame (zoomMin, as for an all-sky photo).
function _nightSkyFitZoomForCalibFrame(outline) {
  const D2R = Math.PI / 180, P = _nightSkyPlanet3D;
  const cam = _skyDomeUnitVec(P.camAz / D2R, P.camEl / D2R);
  let thetaMax = 0;
  for (const p of outline) {
    if (!p) continue;
    const v = _skyDomeUnitVec(p.az, p.el);
    thetaMax = Math.max(thetaMax, Math.acos(Math.max(-1, Math.min(1, _sd3Dot(cam, v)))));
  }
  return thetaMax > 0 ? Math.min(NIGHTSKY_FRAME_ZOOM_CAP, NIGHTSKY_FRAME_ZOOM_MARGIN / (_NIGHTSKY_PLANET_BASE_FOCAL * thetaMax)) : NIGHTSKY_FRAME_ZOOM_CAP;
}
// The presented photo has a calibration (all-sky or framed): its outline, the overlay, the picker,
// the search and the object chip follow from it.
function _nightSkyFrameCalibrated(f) { return !!(f && f.calib); }
// The picker, the search and the object chip stay available for an all-sky photo (calibrated or not,
// its framing is the whole sky) and for a calibrated framed photo; an uncalibrated framed photo
// keeps its own centring.
function _nightSkyFramePickable(f) { return !!f && (f.kind === 'allsky' || !!f.calib); }
let _nightSkyActiveFrame = null;   // null, or the presented Catalog photo:
  // common: {kind, thumbnail, full, video, videoStartJD, videoEndJD, videoDuration, videoMount, refTime, id, trails}
  // kind 'rect':   + raDeg, decDeg, fovWDeg, fovHDeg, rotationDeg; with a calibration (calib kind
  //                'frame') also calib (resolved copy, _allskyResolve), latDeg (signed), outline
  //                (_nightSkyCalibOutlineAzEl) and zoomMin, the geometry then coming from calib alone
  // kind 'allsky': + calib (the entry's calibration block), latDeg (signed), zoomMin (its fit zoom)

// ─── Video playback window ──────────────────────────────────────────────────────────────────────
// A catalog entry whose video carries its real capture interval ("video_start_utc"/"video_end_utc",
// ISO UTC date-times in filelist_astro.json) unlocks the time strip and Play in Planetarium while
// its photo is presented, but only within that interval: the strip and the animation are clamped
// to it, the strip marks its ends with two red lines, and Play runs at the video's own speed
// (interval length / video duration, read from the video's metadata), shown in the speed chip,
// which can't be changed then. Without the interval the presented photo keeps time locked as before.
function _nightSkyVideoInterval(entry) {
  const a = Date.parse(entry.video_start_utc || ''), b = Date.parse(entry.video_end_utc || '');
  if (!entry.video || !isFinite(a) || !isFinite(b) || b <= a) return { videoStartJD: null, videoEndJD: null };
  const jd = ms => ms / 86400000 + 2440587.5;
  return { videoStartJD: jd(a), videoEndJD: jd(b) };
}
// "video_to_image": [scale, dx, dy], where a video frame lies on the calibration's image (px of
// calib.image: x = scale * video x + dx, y = scale * video y + dy), or null.
function _nightSkyVideoToImage(v) {
  return Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) && v[0] > 0 ? { scale: v[0], dx: v[1], dy: v[2] } : null;
}
function _nightSkyLoadVideoDuration(frame) {
  frame.videoDuration = null;
  if (frame.videoStartJD === null) return;
  const v = document.createElement('video');
  v.preload = 'metadata';
  v.onloadedmetadata = () => {
    if (isFinite(v.duration) && v.duration > 0) frame.videoDuration = v.duration;
    v.removeAttribute('src'); v.load();
    if (frame === _nightSkyActiveFrame) { _nightSkyUpdatePresentationLock(); _nightSkyUpdateSpeedBoxLabel(); }
  };
  v.src = frame.video;
}
// The active video window, or null (no interval, or the photo isn't being presented).
function _nightSkyVideoWindow() {
  const f = _nightSkyActiveFrame;
  if (!f || f.videoStartJD === null || !nightSkyActive || nightSkyTopView !== 'visualization'
      || nightSkySubmode !== 'planetarium') return null;
  return { startJD: f.videoStartJD, endJD: f.videoEndJD, duration: f.videoDuration };
}
// Sky seconds per video second, or null until the video's duration is known.
function _nightSkyVideoRate(win) {
  return win && win.duration ? (win.endJD - win.startJD) * 86400 / win.duration : null;
}
// Every time move from the strip and the animation goes through here: the video window first,
// then the RA/Dec picker's own horizon stop. stopped = the window's end (or the horizon) was hit.
function _nightSkyClampTimeJD(jdFrom, jdTo) {
  if (typeof _nsTr !== 'undefined' && _nsTr.state === 'exposing' && jdTo < _nsTr.startJD) jdTo = _nsTr.startJD;   // star trails: not before the exposure's start
  // a star trails photo from the Catalog: not after its end either; reaching it stops Play
  const trw = _nightSkyActiveFrame && _nightSkyActiveFrame.trails;
  if (trw && typeof _nsTrCatalog === 'function' && _nsTrCatalog() && jdTo >= trw.endJD) return { jd: trw.endJD, stopped: true };
  const win = _nightSkyVideoWindow();
  if (win) {
    const jd = Math.max(win.startJD, Math.min(win.endJD, jdTo));
    return { jd, stopped: jdTo >= win.endJD };
  }
  return _nightSkyPickerClampJD(jdFrom, jdTo);
}
// How the video was shot ("video_mount"), applied while its window is active:
//  - tripod: the camera didn't move, so the photo frame stays where it was in the landscape (its
//    RA/Dec converted at the photo's own instant, _nightSkyFrameTime) and the stars drift through
//    it; the Planetarium camera stays put too.
//  - equatorial: the mount tracked the stars, so the frame stays on them (converted at the current
//    instant, as without a window) and the camera turns with the sky: every time step rotates the
//    camera about the celestial pole by the sidereal angle (_nightSkyTrackSky), including roll, so
//    the stars hold still on screen while the horizon wheels past.
function _nightSkyFrameTime() {
  const f = _nightSkyActiveFrame, win = _nightSkyVideoWindow();
  return (win && f.videoMount === 'tripod') || f.trails ? f.refTime : [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT];
}
const NIGHTSKY_SIDEREAL_PER_DAY = 2 * Math.PI * 1.00273790935;   // sky rotation, rad per solar day
let _nightSkyTrackJD = null;   // instant the equatorial tracking last rotated the camera to
function _nightSkyTrackSky() {
  const win = _nightSkyVideoWindow();
  if (!win || _nightSkyActiveFrame.videoMount !== 'equatorial') {
    _nightSkyTrackJD = null;
    if (_nightSkyPlanet3D.roll) { _nightSkyPlanet3D.roll = 0; _nightSkyUpdatePlanetCamera(); }   // back to a level view
    return;
  }
  const jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  if (_nightSkyTrackJD === null || jd === _nightSkyTrackJD) { _nightSkyTrackJD = jd; return; }
  // celestial pole in the alt-az frame (x east, y north, z up); the sky turns westward about it
  const phi = LAT * hemisphere * Math.PI / 180;
  const axis = [0, Math.cos(phi), Math.sin(phi)];
  const ang = -(jd - _nightSkyTrackJD) * NIGHTSKY_SIDEREAL_PER_DAY;
  _nightSkyTrackJD = jd;
  const rot = v => {   // Rodrigues rotation of v about axis by ang
    const c = Math.cos(ang), sn = Math.sin(ang), k = axis, d = _sd3Dot(k, v), x = _sd3Cross(k, v);
    return [v[0] * c + x[0] * sn + k[0] * d * (1 - c), v[1] * c + x[1] * sn + k[1] * d * (1 - c), v[2] * c + x[2] * sn + k[2] * d * (1 - c)];
  };
  _nightSkyUpdatePlanetCamera();
  const fwd = rot(_nightSkyPlanet3D.FWD), up = rot(_nightSkyPlanet3D.UP);
  _nightSkyPlanet3D.camEl = Math.asin(Math.max(-1, Math.min(1, fwd[2])));
  _nightSkyPlanet3D.camAz = Math.atan2(fwd[0], fwd[1]);
  _nightSkyPlanet3D.roll = 0;
  _nightSkyUpdatePlanetCamera();   // level basis for the new direction, then the roll that matches up
  _nightSkyPlanet3D.roll = Math.atan2(-_sd3Dot(up, _nightSkyPlanet3D.RIGHT), _sd3Dot(up, _nightSkyPlanet3D.UP));
  _nightSkyUpdatePlanetCamera();
}
// Star trails photo (category "star_trails"): the exposure from date_utc/time_utc to
// date_utc_end/time_utc_end, as Julian Dates; null without a valid end after the start.
function _nightSkyTrailsWindow(entry) {
  if (!entry || entry.category !== 'star_trails' || !entry.date_utc_end || !entry.time_utc_end) return null;
  const jd = (d, t) => {
    const [y, mo, da] = String(d).split('-').map(Number), [h, m, s] = String(t).split(':').map(Number);
    return [y, mo, da, h, m].every(Number.isFinite) ? _skyToJulianDateUT(y, mo, da, h + m / 60 + (s || 0) / 3600) : NaN;
  };
  const a = jd(entry.date_utc, entry.time_utc || '00:00:00'), b = jd(entry.date_utc_end, entry.time_utc_end);
  return Number.isFinite(a) && Number.isFinite(b) && b > a ? { startJD: a, endJD: b } : null;
}
function _nightSkyApplyCatalogTile(entry) {
  const [y, mo, d] = (entry.date_utc || '1970-01-01').split('-').map(Number);
  const [hh, mm, ss] = (entry.time_utc || '00:00:00').split(':').map(Number);
  nightSkyYear = y; nightSkyMonth = mo; nightSkyDay = d;
  nightSkyHourUT = hh + mm / 60 + (ss || 0) / 3600;

  // Hemisphere flags are separate globals from LAT/LONG's own magnitude (core.js) - set directly,
  // same as the N/S/E/W button handlers (js/controls.js), which also sync these button classes.
  hemisphere = entry.lat_hemisphere === 'S' ? -1 : 1;
  document.getElementById('btnN').className = hemisphere >= 0 ? 'ns-btn active' : 'ns-btn';
  document.getElementById('btnS').className = hemisphere < 0 ? 'ns-btn active-s' : 'ns-btn';
  lonHemisphere = entry.lon_hemisphere === 'W' ? -1 : 1;
  document.getElementById('btnE').className = lonHemisphere >= 0 ? 'ns-btn active' : 'ns-btn';
  document.getElementById('btnW').className = lonHemisphere < 0 ? 'ns-btn active-s' : 'ns-btn';
  applyLat(entry.lat);
  applyLong(entry.lon);
  applyTimeZone(entry.timezone);

  // All-sky photo: no RA/Dec or field of view, the zenith follows from the time and the place.
  // An all_sky entry without a calibration block (not calibrated yet) is still an all-sky frame:
  // calib is null, so it has no outline and no overlay.
  const isAllsky = entry.category === 'all_sky';
  const calib = isAllsky && entry.calib ? entry.calib : null;
  const raDeg = isAllsky ? 0 : _nightSkyParseRaHours(entry.ra) * 15;
  const decDeg = isAllsky ? 0 : _nightSkyParseDecDeg(entry.dec);
  const geometry = isAllsky
    ? { kind: 'allsky', calib, latDeg: LAT * hemisphere }
    : { kind: 'rect', raDeg, decDeg, fovWDeg: entry.fov_w_deg, fovHDeg: entry.fov_h_deg, rotationDeg: entry.rotation_deg || 0 };
  // A rectangular photo with a framed calibration: resolved once for its own place and moment (a new
  // object, the catalog entry keeps only its public fields); its outline, camera and zoom come from it.
  // A malformed block is dropped with a warning: the photo then presents as an uncalibrated frame.
  if (!isAllsky && entry.calib && entry.calib.kind === 'frame') {
    try {
      const site = { year: nightSkyYear, month: nightSkyMonth, day: nightSkyDay, hourUT: nightSkyHourUT, latDeg: LAT * hemisphere, lonDegEast: LONG * lonHemisphere };
      const resolved = _allskyResolve(entry.calib, site);
      const outline = _allskyFrameOutline(resolved, _nightSkyFrameOutlineN(resolved));
      geometry.calib = resolved;
      geometry.latDeg = LAT * hemisphere;
      geometry.outline = outline;
    } catch (err) {
      console.warn('Catalog entry ' + entry.id + ': frame calibration unusable, shown without it', err);
    }
  }
  _nightSkyActiveFrame = {
    ...geometry,
    thumbnail: entry.thumbnail, full: entry.full, video: entry.video || null,
    ..._nightSkyVideoInterval(entry),
    // how the video was shot: 'tripod' (fixed to the landscape) or 'equatorial' (tracking the stars)
    videoMount: entry.video_mount === 'equatorial' ? 'equatorial' : 'tripod',
    // the video frame on the calibrated photo: image px = scale * video px + offset (render-nightsky-allsky.js)
    videoToImage: _nightSkyVideoToImage(entry.video_to_image),
    refTime: [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT],   // the photo's own instant
    id: entry.id,
    // star trails photo: the frame stays in the landscape at the start (refTime), the exposure runs
    // in it to the end (render-nightsky-trails.js, _nsTrStartCatalog below)
    trails: _nightSkyTrailsWindow(entry),
  };
  _nightSkyLoadVideoDuration(_nightSkyActiveFrame);
  // a lock from before would re-aim the camera away from the photo's own view
  _nightSkyPickerSetActive(false);
  if (typeof _nsSearchSetOpen === 'function') _nsSearchSetOpen(false);
  _nightSkyPlanet3D.roll = 0;
  _nightSkyTrackJD = null;   // tracking starts from the photo's instant, at the centred camera below
  // a calibrated photo opens laid over the sky (render-nightsky-allsky.js); its button turns it off
  if (_nightSkyFrameCalibrated(_nightSkyActiveFrame) && typeof _nsAllsky !== 'undefined') _nsAllsky.on = true;

  nightSkySubmode = 'planetarium'; _nightSkySubmodeIndex = NIGHTSKY_SUBMODE_VALUES.indexOf('planetarium');
  _nightSkySubmodeWheel.render();
  _nightSkyUpdatePlanetControlsVisibility();
  _nightSkyUpdatePresentationLock();

  if (isAllsky) {
    // at the zenith (the drag handler's own upper limit), camAz unchanged; zoomMin before the zoom,
    // so setNightSkyPlanetZoom's clamp lets it below 0.5x
    _nightSkyPlanet3D.camEl = Math.PI / 2 - 0.02;
    const z = _nightSkyFitZoomForAllsky(_nightSkyActiveFrame);
    _nightSkyActiveFrame.zoomMin = z;
    setNightSkyPlanetZoom(z);
  } else if (_nightSkyFrameCalibrated(_nightSkyActiveFrame)) {
    // on the calibrated axis (same clamp as the drag handler), the outline fitted in view
    const cal = _nightSkyActiveFrame.calib;
    _nightSkyPlanet3D.camAz = cal._axis_az * Math.PI / 180;
    _nightSkyPlanet3D.camEl = Math.max(0, Math.min(Math.PI / 2 - 0.02, cal._axis_el * Math.PI / 180));
    const z = _nightSkyFitZoomForCalibFrame(_nightSkyActiveFrame.outline);
    _nightSkyActiveFrame.zoomMin = z;
    setNightSkyPlanetZoom(z);
  } else {
    const target = _skyStarAzEl(raDeg, decDeg, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
    _nightSkyPlanet3D.camAz = target.az * Math.PI / 180;
    _nightSkyPlanet3D.camEl = Math.max(0, Math.min(Math.PI / 2 - 0.02, target.el * Math.PI / 180));   // same clamp as the drag handler below
    setNightSkyPlanetZoom(_nightSkyFitZoomForFrame(entry.fov_w_deg, entry.fov_h_deg));
  }
  _nightSkyUpdatePlanetCamera();

  if (_nightSkyActiveFrame.trails && typeof _nsTrStartCatalog === 'function') _nsTrStartCatalog(_nightSkyActiveFrame.trails);
  _nightSkySyncControls();
}

// Canvas backing-store setup - was CLAIMED to mirror resizeSkyDome()/resizeEclipse() but actually
// diverged from them in two ways that matter on iPad specifically: it never set the canvas's own
// CSS box size (cv.style.width/height), relying entirely on the #nightSkyCanvas CSS rule
// (position:absolute; inset:0) to happen to compute the SAME size as the clientWidth/clientHeight
// read here - normally true, but iPadOS Safari is known to briefly report a stale/wrong
// clientWidth right after a display:none -> block flip (enterNightSky() does exactly that just
// before calling this), and a backing store sized from that stale reading then gets non-uniformly
// STRETCHED by the browser to fill the canvas's real (correct, CSS-driven) on-screen box - exactly
// the reported symptom (content shifted right, Sky Map's centre pulled down: a smaller-than-actual
// backing store stretched to a bigger box, non-uniformly since width/height are rarely off by the
// same ratio). It also recomputed window.devicePixelRatio independently at draw/hover time instead
// of reusing the exact scale factor the backing store was actually built at, a second, smaller
// desync risk. Both fixed by copying resizeSkyDome()/resizeEclipse()'s own pattern exactly: measure
// #canvasContainer (not cv.parentElement - the same element in practice, but named explicitly to
// match the reference implementation with nothing left implicit), force the CSS box to that exact
// same measurement instead of trusting inset:0 to agree with it independently, and stash the actual
// scale factor used (cv._res) so drawNightSky()/the cursor-readout handler read that back instead
// of re-deriving devicePixelRatio themselves.
function resizeNightSky() {
  const container = document.getElementById('canvasContainer');
  const cv = document.getElementById('nightSkyCanvas');
  if (!cv) return;
  if (_nsSgActive()) { _sgFitCanvas(); drawNightSky(); return; }
  const RES = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  const cw = container.clientWidth || 600, ch = container.clientHeight || cw;
  cv._res = RES;
  cv.width = Math.round(cw * RES);
  cv.height = Math.round(ch * RES);
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  if (nightSkyActive) drawNightSky();
}
window.addEventListener('resize', () => { if (nightSkyActive) resizeNightSky(); });
// The container also changes size without the window doing so (on a phone the row with the mode's own
// wheel comes and goes under the header): the canvas kept its old height, reaching below the screen,
// and the Sky Map's centre with it (it jumped down by half the difference)
if (window.ResizeObserver) new ResizeObserver(() => {
  if (nightSkyActive) resizeNightSky();
  if (typeof resizeEclipseSky === 'function') resizeEclipseSky();
}).observe(document.getElementById('canvasContainer'));

// ─── Phase 5: date/time state (feeds the Calibration "Date" block + the bottom-left time box) ──
// Night Sky's OWN year/month/day/hourUT - deliberately separate from customYear/customMonth/
// customDay (controls.js) used everywhere else in the app, since only Night Sky needs a real
// calendar year (see this file's own header comment on why). Defaults to the real current UTC
// date/time on load, same "start from Now" convenience as the app's other "Now"-flavoured entry
// points, rather than an arbitrary fixed date.
const _nightSkyNow = new Date();
let nightSkyYear = _nightSkyNow.getUTCFullYear();
let nightSkyMonth = _nightSkyNow.getUTCMonth() + 1;   // 1-based
let nightSkyDay = _nightSkyNow.getUTCDate();
let nightSkyHourUT = _nightSkyNow.getUTCHours() + _nightSkyNow.getUTCMinutes() / 60 + _nightSkyNow.getUTCSeconds() / 3600;
// Whenever the calendar defaults to "now" (this module-load init, and SET NOW below), the shared
// Time zone field (timeZoneHours, controls.js - defaults to a hardcoded +1 otherwise) should default
// to the SYSTEM's own current UTC offset too, not stay on that hardcoded value regardless of where
// the browser actually is. getTimezoneOffset() returns MINUTES to ADD to local time to reach UTC
// (so it's the OPPOSITE sign of the UTC offset itself) - e.g. a browser in UTC+2 (CEST) reports
// -120, so the offset itself is -(-120)/60 = +2. Takes the same Date instance the caller already
// built the rest of "now" from, rather than a fresh one, so every field describes the exact same
// instant.
function _nightSkySystemTzHours(date) {
  return -date.getTimezoneOffset() / 60;
}
applyTimeZone(_nightSkySystemTzHours(_nightSkyNow));

// Day numbers of a month: Julian leap years before the 1582 reform, Gregorian after (the calendar of
// _skyToJulianDateUT). October 1582 keeps 31 numbers though 5-14 never happened - stepping goes
// through the Julian Date, so 4 Oct is followed by 15 Oct.
function _nightSkyDaysInMonth(year, month) {
  const leap = year < 1582 ? year % 4 === 0 : (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1];
}
// The Date controls (year field, month and day wheels) show and edit the LOCAL calendar date at the
// shared Time zone - the date the user's own clock is on - while the state itself stays UT
// (nightSkyYear/Month/Day/HourUT), as the astronomy needs. So 23:30 UTC at +2:00 reads as the next
// day, and stepping a day or a month keeps the local time of day. The steps run through the real
// calendar: after 31 Dec comes 1 Jan of the NEXT year (the month wheel likewise goes Dec -> Jan of
// the next year and back), not a wrap within the same year.
function _nightSkyTzHours() {
  return typeof timeZoneHours !== 'undefined' ? timeZoneHours : 0;
}
function _nightSkyLocalDate() {
  const jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const r = _skyFromJulianDateUT(jd + _nightSkyTzHours() / 24);
  return { year: r.year, month: r.month, day: r.day, hour: r.hourUT };
}
function _nightSkySetLocal(year, month, day, hour) {
  const r = _skyFromJulianDateUT(_skyToJulianDateUT(year, month, day, hour) - _nightSkyTzHours() / 24);
  nightSkyYear = r.year; nightSkyMonth = r.month; nightSkyDay = r.day; nightSkyHourUT = r.hourUT;
}
function _nightSkyStepMonth(dir) {
  const L = _nightSkyLocalDate();
  let y = L.year, m = L.month + (dir > 0 ? 1 : -1);
  if (m > 12) { m = 1; y++; } else if (m < 1) { m = 12; y--; }
  _nightSkySetLocal(y, m, Math.min(L.day, _nightSkyDaysInMonth(y, m)), L.hour);
}
function _nightSkyStepDay(dir) {
  const L = _nightSkyLocalDate();
  const r = _skyFromJulianDateUT(_skyToJulianDateUT(L.year, L.month, L.day, 12) + (dir > 0 ? 1 : -1));
  _nightSkySetLocal(r.year, r.month, r.day, L.hour);
}
// Local day number `off` days away from the current local date, without mutating state - the day
// wheel's side labels, continuing across month and year ends.
function _nightSkyDayAt(off) {
  const L = _nightSkyLocalDate();
  return _skyFromJulianDateUT(_skyToJulianDateUT(L.year, L.month, L.day, 12) + off).day;
}
function _nightSkyRenderDateWheels() {
  if (typeof _nightSkyMonthWheel !== 'undefined' && _nightSkyMonthWheel) _nightSkyMonthWheel.render();
  if (typeof _nightSkyDayWheel !== 'undefined' && _nightSkyDayWheel) _nightSkyDayWheel.render();
}
// Single chokepoint for "state changed, refresh everything that shows it" - the Calibration date
// wheels/year input, the time strip's label/gradient, and the canvas itself. Called from every
// place nightSkyYear/Month/Day/HourUT changes: the date wheels/year field, dragging or
// mouse-wheeling the time strip, and the Play animation loop.
function _nightSkySyncControls() {
  document.getElementById('inpNightSkyYear').value = _nightSkyLocalDate().year;
  _nightSkyRenderDateWheels();
  _nightSkyUpdateTimeLabel();
  _nightSkyUpdateReadout();
  _nightSkyBuildTimeStripFill();
  _nightSkyBuildTwilightBand();
  _nightSkyBuildTimeScale();
  _nightSkyTrackSky();   // equatorial video: the camera follows the sky to the new instant
  if (typeof _nsTrSync === 'function') _nsTrSync();   // star trails: the strip's lines, the exposure's length
  _nsFwWatch();   // New Year's midnight, render-nightsky-fireworks.js
  if (nightSkyActive && !_nightSkyAnimSkipDraw()) drawNightSky();
}
// Playback at a slow speed: the Planetarium is drawn again only once the sky has turned by
// NIGHTSKY_ANIM_MIN_PX on the screen since the last drawing (at 1x and the whole sky, a star moves a few
// hundredths of a pixel per frame, so most frames would be identical); the time readouts above still
// follow every frame. The turn is the sidereal rate times the time since that drawing, at the
// projection's scale in the view's centre (FOCAL * layout.scale px per radian). Not while star trails
// are exposed (they gather every frame), not in the other sub-modes; stopping draws the last instant.
// While the SELECT window (render-locpick.js) covers the canvas, no sub-mode is drawn during playback at
// all (only a 10 px strip of sky shows round the window); closing the window draws the current instant.
const NIGHTSKY_ANIM_MIN_PX = 0.25;
let _nightSkyDrawnJD = null;   // the instant of the last drawing (drawNightSky)
let _nightSkyAnimSkipped = false;
function _nightSkyAnimSkipDraw() {
  _nightSkyAnimSkipped = false;
  if (!_nightSkyAnimActive || _nightSkyDrawnJD === null) return false;
  if (typeof _nsTr !== 'undefined' && _nsTr.state === 'exposing') return false;
  if (typeof _locPick !== 'undefined' && _locPick.open) return (_nightSkyAnimSkipped = true);   // under the SELECT window
  if (nightSkySubmode !== 'planetarium') return false;
  if (_nsFwOn()) return false;   // the New Year's fireworks
  if (_nsWater.drawn && _nsWaterShown() && _nsWaterMoves()) return false;   // water in view: its waves move at any speed, unless Off
  const cv = document.getElementById('nightSkyCanvas');
  if (!cv) return false;
  const dpr = cv._res || 1, L = _nightSkyPlanetLayout(cv.width / dpr, cv.height / dpr);
  const jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const px = Math.abs(jd - _nightSkyDrawnJD) * 2 * Math.PI * 1.00273791 * _nightSkyPlanet3D.FOCAL * L.scale;
  return (_nightSkyAnimSkipped = px < NIGHTSKY_ANIM_MIN_PX);
}
function _nightSkyCommitDate() {
  _nightSkyReanchorAnim();
  _nightSkySyncControls();
}
function _nightSkyApplyYear(val) {
  const L = _nightSkyLocalDate();
  const y = Math.max(1, Math.min(9999, Math.round(val) || L.year));
  // Clamp Feb 29 -> Feb 28 when moving off a leap year, same reasoning as stepCustomMonth's own
  // month-length clamp in controls.js.
  _nightSkySetLocal(y, L.month, Math.min(L.day, _nightSkyDaysInMonth(y, L.month)), L.hour);
  _nightSkyReanchorAnim();
  _nightSkySyncControls();
}

const _nightSkyMonthWheel = makeWheelPicker(document.getElementById('wheelNightSkyMonth'), {
  labelAt: (off) => MONTHS[((_nightSkyLocalDate().month - 1 + off) % 12 + 12) % 12],
  step: _nightSkyStepMonth,
  itemW: 38,
  onCommit: _nightSkyCommitDate,
});
const _nightSkyDayWheel = makeWheelPicker(document.getElementById('wheelNightSkyDay'), {
  labelAt: _nightSkyDayAt,
  step: _nightSkyStepDay,
  itemW: 38,
  onCommit: _nightSkyCommitDate,
});
window.addEventListener('resize', _nightSkyRenderDateWheels);

document.getElementById('btnNightSkyMonDec').addEventListener('click', () => { _nightSkyStepMonth(-1); _nightSkyCommitDate(); });
document.getElementById('btnNightSkyMonInc').addEventListener('click', () => { _nightSkyStepMonth(1); _nightSkyCommitDate(); });
document.getElementById('btnNightSkyDayDec').addEventListener('click', () => { _nightSkyStepDay(-1); _nightSkyCommitDate(); });
document.getElementById('btnNightSkyDayInc').addEventListener('click', () => { _nightSkyStepDay(1); _nightSkyCommitDate(); });

document.getElementById('inpNightSkyYear').addEventListener('change', (e) => _nightSkyApplyYear(parseFloat(e.target.value)));
document.getElementById('inpNightSkyYear').addEventListener('blur', (e) => _nightSkyApplyYear(parseFloat(e.target.value)));
document.getElementById('inpNightSkyYear').addEventListener('keydown', (e) => { if (e.key === 'Enter') _nightSkyApplyYear(parseFloat(e.target.value)); });
document.getElementById('btnNightSkyYearDec').addEventListener('click', () => _nightSkyApplyYear(_nightSkyLocalDate().year - 1));
document.getElementById('btnNightSkyYearInc').addEventListener('click', () => _nightSkyApplyYear(_nightSkyLocalDate().year + 1));

// SET NOW - resets to the real current moment, i.e. re-runs the exact same computation the
// nightSkyYear/Month/Day/HourUT module-level init already does on page load (that init IS "now" at
// the time this file first ran) - so this button just reproduces the default state on demand. The
// Time zone follows the Location, not the system: its zone's offset now, summer time included
// (_tzApplyForLocation, tz-lookup.js, as SET HERE and a click on the globe; at sea the nautical
// one), so a place picked in Asia keeps its own time. Set once the time zones' grid is in; without
// it the field stays as it is.
function _nightSkySetNow() {
  const now = new Date();
  nightSkyYear = now.getUTCFullYear();
  nightSkyMonth = now.getUTCMonth() + 1;
  nightSkyDay = now.getUTCDate();
  nightSkyHourUT = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  _nightSkyReanchorAnim();
  _nightSkySyncControls();
  _tzApplyForLocation(hemisphere * LAT, lonHemisphere * LONG).then(() => _nightSkySyncControls());
}
document.getElementById('btnNightSkySetToday').addEventListener('click', _nightSkySetNow);


// Local civil hour (0..24) for a UT hour, using the app's own shared Time zone offset
// (timeZoneHours, core.js/controls.js) - the ONE place Night Sky's own state connects to it. Only
// ever used for DISPLAY (this label + the hour scale below) - the actual astronomy (Phase 1-2) stays
// strictly UT-based throughout, untouched.
function _nightSkyLocalHour(hourUT) {
  const tz = typeof timeZoneHours !== 'undefined' ? timeZoneHours : 0;
  return ((hourUT + tz) % 24 + 24) % 24;
}
// Integer local hour for tick labels - a plain Math.round(_nightSkyLocalHour(...)) can land on 24
// instead of wrapping to 0 (a value like 23.9997, from floating-point residue in the tick's own
// exact-hour-boundary math, rounds UP to 24 before the final %24 ever gets a chance to fire) - shows
// up as ticks reading "...,22,23,24,1,2,..." instead of "...,22,23,0,1,2,...". The extra %24 here
// catches that one case cheaply, applied after rounding rather than before (rounding an already-
// wrapped-to-0 value would be safe too, but this is the one spot that actually needs it).
function _nightSkyLocalHourRounded(hourUT) {
  return Math.round(_nightSkyLocalHour(hourUT)) % 24;
}
// Shared JD phase shift so "every local hour boundary" (including local midnight) can be found with
// one formula: local hour is 0 exactly when hourUT == -tz (mod 24); from _skyToJulianDateUT, that
// lands at JD mod 1 == (0.5 - tz/24) mod 1 (tz=0 gives back the plain UTC-midnight 0.5). Shared by
// _nightSkyBuildTimeStripFill()'s day-end + hour ticks and _nightSkyBuildTimeScale() - the whole
// strip is local-time-anchored, not just the day-end milestone.
function _nightSkyTzPhaseDays() {
  const tz = typeof timeZoneHours !== 'undefined' ? timeZoneHours : 0;
  return 0.5 - tz / 24;
}
// Rounds the WHOLE fractional-hour value to the nearest minute as one quantity, THEN splits into
// hh/mm - not hour and minute rounded separately, which is what the previous version did
// (`Math.floor(h)` for hh, `Math.round(fractional part * 60) % 60` for mm) and which had a real,
// user-reported bug: near the top of an hour (e.g. h=12.9917, 12:59:30) the fractional part rounds
// UP to 60 minutes, and `% 60` wraps that back to 0 WITHOUT carrying the extra hour - showing
// "12:00" for a few seconds before the underlying value actually reaches 13.0 and the label
// correctly flips to "13:00". Rounding the total minute count first (780, not 779.5) and deriving
// hh/mm from THAT avoids the carry entirely - there's only one rounding step, so there's nothing
// left to desync. The extra double-mod also keeps a negative or >=24h input wrapping correctly,
// though callers shouldn't normally pass one.
function _nightSkyFmtHM(h) {
  const totalMin = ((Math.round(h * 60) % 1440) + 1440) % 1440;
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
// The date/time this label used to carry now lives on the shared top info bar instead
// (_nightSkyUpdateReadout below, same "driven by the currently selected instant" pattern as
// Eclipse's own _eclipseUpdateReadout) - this label is "lightened" to just the current twilight
// phase name instead, per the user's own request. Reuses the exact same classification the
// discrete twilight band already computes (NIGHTSKY_TWILIGHT_THRESHOLDS/_nightSkyTwilightBandIndex,
// defined further down with the band itself) rather than re-deriving separate thresholds, so the
// label and the band it sits above always agree.
const NIGHTSKY_TWILIGHT_NAMES = ['Daylight', 'Civil twilight', 'Nautical twilight', 'Astronomical twilight', 'Night'];
function _nightSkyUpdateTimeLabel() {
  const el = document.getElementById('lblNightSkyHour');
  if (!el) return;
  const alt = _nightSkySunAlt(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  el.textContent = NIGHTSKY_TWILIGHT_NAMES[_nightSkyTwilightBandIndex(alt)];
}
// Shared top info bar (Az/Alt/Dir from the cursor listener further down this file; Day/Time here) -
// same "driven by the currently selected instant, not the cursor" pattern as Eclipse's own
// _eclipseUpdateReadout (render-eclipse.js), called from _nightSkySyncControls() below on every
// date/time change (drag, wheel pickers, SET NOW, animation, ...) rather than a dedicated new
// trigger. Local time (what the user's own clock would show), not UTC - Night Sky's whole time
// strip/scale already reads local-first (_nightSkyLocalHour), and the compact top bar has no room
// left over to show both.
function _nightSkyUpdateReadout() {
  const valDay = document.getElementById('valDay'), valTime = document.getElementById('valTime');
  if (!valDay || !valTime) return;
  // Local DATE, not just local hour - a local offset can push the displayed time across a UTC day
  // boundary (user's own report: "pokud se čas v UTC a místním čase láme přes půlnoc, je potřeba
  // korigovat i to datum"). _nightSkyLocalHour's plain %24 wrap alone paired with the raw UTC
  // nightSkyMonth/Day/Year was correct only when the local offset didn't actually cross midnight -
  // e.g. 23:30 UTC at +2:00 correctly reads "01:30 local" but on the WRONG (previous) calendar day
  // if nightSkyDay is shown as-is. Fixed the same way _nightSkyBuildTimeScale() already handles
  // this exact case (its own comment: "a drag that crosses midnight rolls the date automatically")
  // - apply the tz offset in Julian-Date space, where calendar rollover (including month/year
  // boundaries and leap years) is handled once, correctly, by _skyFromJulianDateUT itself, not
  // re-derived here.
  const tz = typeof timeZoneHours !== 'undefined' ? timeZoneHours : 0;
  const jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const local = _skyFromJulianDateUT(jd + tz / 24);
  valDay.textContent = MONTHS[local.month - 1] + ' ' + local.day + ', ' + local.year;
  _nightSkyTimeReadout().text.nodeValue = _nightSkyFmtHMS(local.hourUT) + ' ' + _nightSkyUtcLabel(tz);
}
// The offset the time is shown in, "UTC+2" / "UTC−3:30" / "UTC" - not "local": the Time zone field
// is a fixed offset (SET NOW takes the computer's current one, summer time included), which matches
// the real civil time there only until the next change of clocks or a date in the other season.
function _nightSkyUtcLabel(tz) {
  if (!tz) return 'UTC';
  const a = Math.abs(tz), h = Math.floor(a), m = Math.round((a - h) * 60);
  return 'UTC' + (tz < 0 ? '−' : '+') + h + (m ? ':' + String(m).padStart(2, '0') : '');
}
// hh:mm:ss for the info bar, cut down to the whole second (no rounding, so it reads like a clock).
// The 1 ms nudge only absorbs floating-point error from the Julian-Date round trip (~0.05 ms), so a
// value meant as exactly 13:00:00 doesn't come out as 12:59:59.
function _nightSkyFmtHMS(h) {
  const t = ((Math.floor(h * 3600 + 1e-3) % 86400) + 86400) % 86400;
  const p = n => String(n).padStart(2, '0');
  return p(Math.floor(t / 3600)) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60);
}
// #valTime in Night Sky = a text node + the red "REC" dot right of "local", blinking once a second
// while the animation runs (_nightSkySetPlayIcon). The dot is one persistent element, so the
// per-frame time updates only touch the text node and never restart its CSS blink. Other modes
// overwrite #valTime wholesale; the structure is rebuilt here on the next Night Sky update.
function _nightSkyTimeReadout() {
  const valTime = document.getElementById('valTime');
  let dot = valTime.querySelector('.rec-dot');
  if (!dot || !valTime.firstChild || valTime.firstChild.nodeType !== Node.TEXT_NODE) {
    dot = document.createElement('span');
    dot.className = 'rec-dot';
    dot.title = 'Animation running';
    if (typeof _nightSkyAnimActive !== 'undefined' && _nightSkyAnimActive) dot.classList.add('on');
    valTime.textContent = '';
    valTime.append(document.createTextNode(''), dot);
  }
  return { text: valTime.firstChild, dot };
}

// ─── Time strip: infinite drag-the-belt scrubber ────────────────────────────────────────────────
// Deliberately NOT an <input type=range> - the user asked for the BELT to move under a fixed
// centre marker (same interaction idiom as the month/day wheel-pickers above, just continuous
// instead of discrete-item snapping), not a thumb dragged along a fixed track. Dragging is done
// entirely in Julian-Date space (a single continuous number, via _skyToJulianDateUT/
// _skyFromJulianDateUT above) so crossing a UTC midnight rolls the calendar date over for free,
// with no separate day-boundary special-casing in the drag math itself.
const NIGHTSKY_STRIP_HOURS_SPAN = 6;   // total visible window width, in hours (centre ± 3h)
// Sun altitude for the time strip (gradient, discrete twilight band, phase label). Same model as the
// Sun disc itself (_nightSkySunAzEl), so the strip never disagrees
// with the disc drawn on the sky: near the horizon the equation of time alone (up to ~16 min) shifts
// the altitude by up to ~2 deg, enough to put a Sun still visibly above the horizon into
// "Civil twilight".
function _nightSkySunAlt(year, month, day, hourUT) {
  return _nightSkySunAzElTrue(year, month, day, hourUT).el;
}
// Day (Sun above horizon) -> dusk -> night. The dusk band originally spanned the FULL
// astronomical twilight range (civil+nautical+astronomical lumped together, DUSK peak at the -9°
// midpoint, NIGHT reached at -18°) - astronomically complete, but at this project's default
// latitude that's a ~1.5-2h span, and the colour change in the first several degrees past 0° is
// subtle enough (rgb(58,123,213) -> a barely-different rgb(50,102,181) by -2°) that the moment the
// strip visibly LOOKS like it's darkening lagged the Sun's own real sunset (the disc added two
// rounds ago, _nightSkySunAzEl) by close to an hour - confirmed precisely: at the default
// location/date, alt reaches the old -9° DUSK peak 55 minutes after the disc actually sets, and
// symmetrically 56 minutes BEFORE it rises the next morning. Narrowed to civil twilight (0° to
// -6°, DUSK peak at -3°; NIGHT now reached at -12° instead of -18°) per the user's own choice, so
// the visibly-darkening moment lands close to the Sun's own actual rise/set instead of nautical
// twilight's midpoint - civil twilight is also the range most associated with a visibly
// "darkening sky" to the naked eye in the first place, not an arbitrary narrower cut.
const NIGHTSKY_COLOR_DAY   = [58, 123, 213];   // #3a7bd5
const NIGHTSKY_COLOR_DUSK  = [20, 30, 70];     // #141e46
const NIGHTSKY_COLOR_NIGHT = [0, 12, 34];      // #000c22, matches the sky circle's own fill in
                                                // _nightSkyDrawSkyMap() - was the canvas's outer
                                                // background (#05070d) instead, per the user's own
                                                // request to match the actual sky colour, not the
                                                // canvas margin around it
const NIGHTSKY_DUSK_ALT  = -6;    // DUSK peak (civil twilight's own boundary)
const NIGHTSKY_NIGHT_ALT = -12;   // NIGHT reached
function _nightSkyColorAt(alt) {
  const lerp = (a, b, f) => Math.round(a + (b - a) * f);
  let c0, c1, f;
  if (alt >= 0) return `rgb(${NIGHTSKY_COLOR_DAY.join(',')})`;
  if (alt <= NIGHTSKY_NIGHT_ALT) return `rgb(${NIGHTSKY_COLOR_NIGHT.join(',')})`;
  if (alt >= NIGHTSKY_DUSK_ALT) {
    c0 = NIGHTSKY_COLOR_DAY; c1 = NIGHTSKY_COLOR_DUSK;
    f = alt / NIGHTSKY_DUSK_ALT;
  } else {
    c0 = NIGHTSKY_COLOR_DUSK; c1 = NIGHTSKY_COLOR_NIGHT;
    f = (NIGHTSKY_DUSK_ALT - alt) / (NIGHTSKY_DUSK_ALT - NIGHTSKY_NIGHT_ALT);
  }
  return `rgb(${lerp(c0[0], c1[0], f)},${lerp(c0[1], c1[1], f)},${lerp(c0[2], c1[2], f)})`;
}
// Rebuilds #nightSkyTimeStrip's background: a smooth day/dusk/night gradient across the currently
// visible window (centred on the current nightSkyYear/Month/Day/HourUT) plus thin white tick marks
// at every UTC midnight the window spans ("day-end" marks, same multi-layer-gradient compositing
// technique as Eclipse's --eclipse-fill/_eclipseBuildSliderFill). UTC-midnight instants land at
// exactly JD mod 1 == 0.5 (see _skyToJulianDateUT: at hourUT=0 the fractional part is always
// exactly -0.5 before the +b term, which is itself a whole number).
function _nightSkyBuildTimeStripFill() {
  const strip = document.getElementById('nightSkyTimeStrip');
  if (!strip) return;
  const jdCenter = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const halfSpanDays = (NIGHTSKY_STRIP_HOURS_SPAN / 2) / 24;
  const jdMin = jdCenter - halfSpanDays, jdMax = jdCenter + halfSpanDays;
  const span = jdMax - jdMin;
  const N = 60, stops = [];
  for (let i = 0; i <= N; i++) {
    const jd = jdMin + span * i / N;
    const r = _skyFromJulianDateUT(jd);
    const alt = _nightSkySunAlt(r.year, r.month, r.day, r.hourUT);
    stops.push(_nightSkyColorAt(alt) + ' ' + (i / N * 100).toFixed(2) + '%');
  }
  const colorGrad = 'linear-gradient(to right, ' + stops.join(',') + ')';
  // Every tick on this strip (day-end marks, hour ticks) and the hour scale below it are all
  // anchored to LOCAL time, not UTC - the whole strip "loads" local time, not just the day-end
  // milestone. Local hour is 0 when hourUT == -tz (mod 24), which lands at JD mod 1 == (0.5 - tz/24)
  // mod 1 instead of the UTC-only case's plain 0.5 - _nightSkyTzPhaseDays() is that one shared
  // phase shift (tz=0 reduces every formula below to its original UTC-only form exactly). Using a
  // fractional tz (e.g. a real-world :30/:45-offset zone) still lands exactly on true local hour
  // boundaries, not just whole UTC ones re-labelled.
  const phase = _nightSkyTzPhaseDays();
  const marks = [];
  for (let n = Math.floor(jdMin - phase); n <= Math.ceil(jdMax - phase); n++) {
    const t = n + phase;
    if (t >= jdMin && t <= jdMax) marks.push(t);
  }
  let markGrad = '';
  if (marks.length) {
    const segs = marks.map((t) => {
      const p = ((t - jdMin) / span * 100).toFixed(2);
      return `transparent calc(${p}% - 1px), rgba(255,255,255,0.75) calc(${p}% - 1px), rgba(255,255,255,0.75) calc(${p}% + 1px), transparent calc(${p}% + 1px)`;
    });
    markGrad = 'linear-gradient(90deg, ' + segs.join(', ') + '), ';
  }
  // The hour-scale's own ruler ticks (_nightSkyBuildTimeScale, below) extended UP onto the strip
  // itself, per the user's own request - every LOCAL hour boundary the window spans, dim (matching
  // the scale's minor ticks) except hours that are multiples of 6 (0/6/12/18), a bit brighter
  // (matching the scale's own major ticks). Local midnight is ALSO one of these hour boundaries, but
  // stays visually dominated by markGrad above (drawn on top, since CSS background layers stack
  // with the first-listed on top) - the two never fight over which one "wins".
  const hourStartN = Math.floor((jdMin - phase) * 24), hourEndN = Math.ceil((jdMax - phase) * 24);
  const hourSegs = [];
  for (let n = hourStartN; n <= hourEndN; n++) {
    const t = n / 24 + phase;
    if (t < jdMin || t > jdMax) continue;
    const r = _skyFromJulianDateUT(t);
    const localH = _nightSkyLocalHourRounded(r.hourUT);
    const major = localH % 6 === 0;
    const alpha = major ? 0.35 : 0.14;
    const p = ((t - jdMin) / span * 100).toFixed(2);
    hourSegs.push(`transparent calc(${p}% - 1px), rgba(255,255,255,${alpha}) calc(${p}% - 1px), rgba(255,255,255,${alpha}) calc(${p}% + 1px), transparent calc(${p}% + 1px)`);
  }
  const hourGrad = hourSegs.length ? 'linear-gradient(90deg, ' + hourSegs.join(', ') + '), ' : '';
  // video window (_nightSkyVideoWindow): its ends as two red lines, the colour of the photo's frame,
  // and the photo's own instant (where the scene opens) as a yellow one
  const win = _nightSkyVideoWindow();
  let winGrad = '';
  if (win) {
    const line = (t, col) => {
      const p = ((t - jdMin) / span * 100).toFixed(2);
      return `transparent calc(${p}% - 1px), ${col} calc(${p}% - 1px), ${col} calc(${p}% + 1px), transparent calc(${p}% + 1px)`;
    };
    const lines = [[win.startJD, '#ff5050'], [win.endJD, '#ff5050'], [_skyToJulianDateUT(..._nightSkyActiveFrame.refTime), '#ffd84a']]
      .filter(([t]) => t >= jdMin && t <= jdMax).sort((a, b) => a[0] - b[0]);
    if (lines.length) winGrad = 'linear-gradient(90deg, ' + lines.map(([t, col]) => line(t, col)).join(', ') + '), ';
  }
  strip.style.background = winGrad + markGrad + hourGrad + colorGrad;
}

// ─── Discrete twilight-phase band ───────────────────────────────────────────────────────────────
// A thin, HARD-edged band along the strip's own bottom edge - day (yellow, reusing the Sun disc's
// own #e8a020) / civil / nautical / astronomical twilight / night, using the exact same thresholds
// and colours as the Sun Graph's own annual chart (_SG_THRESH/_SG_BANDS, render-sungraph.js), not
// approximated or re-picked here. Complements rather than replaces the strip's own smooth 3-stage
// day/dusk/night gradient above it (twenty-second round's own civil-twilight narrowing) - that one
// reads well at a glance but doesn't commit to exact phase boundaries; this band does, in the same
// vocabulary the rest of the app already uses for "which kind of twilight is this".
// TRUE altitude of the Sun's centre (_nightSkySunAlt). Day ends at the standard sunset,
// SUN_HORIZON_ALT_DEG (core.js, -0.841 deg: upper limb on the horizon, refraction at the limb), the
// same threshold as the Sun Graph's day band, so the day/civil edge falls on the info panel's
// sunset (to ~2 s: the panel takes the day's real semi-diameter); the twilights are defined on the
// true centre at -6/-12/-18 deg.
const NIGHTSKY_TWILIGHT_THRESHOLDS = [SUN_HORIZON_ALT_DEG, -6, -12, -18];   // day | civil | nautical | astronomical | night
const NIGHTSKY_TWILIGHT_COLORS = ['#e8a020', '#9cbdd2', '#5a7588', '#39505f', '#1c2a35'];
function _nightSkyTwilightBandIndex(alt) {
  for (let i = 0; i < NIGHTSKY_TWILIGHT_THRESHOLDS.length; i++) {
    if (alt >= NIGHTSKY_TWILIGHT_THRESHOLDS[i]) return i;
  }
  return NIGHTSKY_TWILIGHT_THRESHOLDS.length;
}
// Bisects for the exact JD where the Sun altitude (_nightSkySunAlt) crosses a given threshold
// between two already-sampled points straddling it - same idea as _nightSkyBisectHorizon
// (Planetarium's own horizon-crossing interpolation) but against an arbitrary threshold instead of
// a fixed 0.
function _nightSkyAltCrossingJD(jd0, jd1, alt0, alt1, threshold) {
  let lo = jd0, hi = jd1, aLo = alt0, aHi = alt1;
  for (let i = 0; i < 24; i++) {
    const mid = lo + (hi - lo) * ((aLo - threshold) / (aLo - aHi));
    const r = _skyFromJulianDateUT(mid);
    const a = _nightSkySunAlt(r.year, r.month, r.day, r.hourUT);
    if (Math.abs(a - threshold) < 0.001) return mid;
    if ((a >= threshold) === (aLo >= threshold)) { lo = mid; aLo = a; } else { hi = mid; aHi = a; }
  }
  return lo + (hi - lo) * ((aLo - threshold) / (aLo - aHi));
}
function _nightSkyBuildTwilightBand() {
  const band = document.getElementById('nightSkyTwilightBand');
  if (!band) return;
  const jdCenter = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const halfSpanDays = (NIGHTSKY_STRIP_HOURS_SPAN / 2) / 24;
  const jdMin = jdCenter - halfSpanDays, jdMax = jdCenter + halfSpanDays;
  const span = jdMax - jdMin;
  const altAt = (jd) => {
    const r = _skyFromJulianDateUT(jd);
    return _nightSkySunAlt(r.year, r.month, r.day, r.hourUT);
  };

  // Coarse sweep (~3-min steps - fine enough to catch every crossing in a 6h window) to find every
  // band change, each then refined to its EXACT crossing JD via bisection, so edges land precisely
  // on the real threshold instead of being smeared across a coarse sample step.
  const COARSE_N = 120;
  let prevJd = jdMin, prevAlt = altAt(jdMin), prevIdx = _nightSkyTwilightBandIndex(prevAlt);
  const startIdx = prevIdx;
  const edges = [];   // {jd, idx}: idx is the band starting AT this jd
  for (let i = 1; i <= COARSE_N; i++) {
    const jd = jdMin + span * i / COARSE_N;
    const alt = altAt(jd);
    const idx = _nightSkyTwilightBandIndex(alt);
    if (idx !== prevIdx) {
      const step = idx > prevIdx ? 1 : -1;
      let curIdx = prevIdx, curJd = prevJd, curAlt = prevAlt;
      while (curIdx !== idx) {
        const nextIdx = curIdx + step;
        const threshold = NIGHTSKY_TWILIGHT_THRESHOLDS[step > 0 ? curIdx : curIdx - 1];
        const cjd = _nightSkyAltCrossingJD(curJd, jd, curAlt, alt, threshold);
        edges.push({ jd: cjd, idx: nextIdx });
        curIdx = nextIdx; curJd = cjd; curAlt = threshold;
      }
    }
    prevJd = jd; prevAlt = alt; prevIdx = idx;
  }

  const stops = [];
  let curColor = NIGHTSKY_TWILIGHT_COLORS[startIdx];
  stops.push(`${curColor} 0%`);
  for (const e of edges) {
    const p = ((e.jd - jdMin) / span * 100).toFixed(3);
    stops.push(`${curColor} ${p}%`);
    curColor = NIGHTSKY_TWILIGHT_COLORS[e.idx];
    stops.push(`${curColor} ${p}%`);
  }
  stops.push(`${curColor} 100%`);
  band.style.background = `linear-gradient(to right, ${stops.join(', ')})`;
}

// Hour scale under the strip - a ruler: one tick line + its own local-time number per LOCAL hour
// boundary the visible window spans (_nightSkyLocalHour/_nightSkyTzPhaseDays - the Time-zone link -
// both the printed numbers AND their screen positions are local-time-anchored now, not just the
// labels over a UTC grid). Local hours that are multiples of 6 (0/6/12/18) get a taller/brighter
// tick + bold number, per the user's own request. Position math mirrors the day-boundary tick marks
// in _nightSkyBuildTimeStripFill just above - same "t = n/24 + phase lands on an exact local hour"
// identity, just for every hour (n) instead of only local midnight (n multiple of 24).
function _nightSkyBuildTimeScale() {
  const scaleEl = document.getElementById('nightSkyTimeScale');
  if (!scaleEl) return;
  const jdCenter = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const halfSpanDays = (NIGHTSKY_STRIP_HOURS_SPAN / 2) / 24;
  const jdMin = jdCenter - halfSpanDays, jdMax = jdCenter + halfSpanDays;
  const span = jdMax - jdMin;
  const phase = _nightSkyTzPhaseDays();
  const startN = Math.floor((jdMin - phase) * 24);
  const endN = Math.ceil((jdMax - phase) * 24);
  let html = '';
  for (let n = startN; n <= endN; n++) {
    const t = n / 24 + phase;
    if (t < jdMin || t > jdMax) continue;
    const r = _skyFromJulianDateUT(t);
    const localH = _nightSkyLocalHourRounded(r.hourUT);
    const p = ((t - jdMin) / span * 100).toFixed(2);
    const major = localH % 6 === 0;
    html += `<span class="nightsky-scale-mark${major ? ' major' : ''}" style="left:${p}%">`
      + `<span class="nightsky-scale-tick"></span><span class="nightsky-scale-num">${localH}</span></span>`;
  }
  scaleEl.innerHTML = html;
}

// Drag: pointer delta (px) -> hours, converted through JD-space so a drag that crosses midnight
// rolls the date automatically (same sign convention as makeWheelPicker's own drag - dragging LEFT
// brings LATER times in from the right, i.e. time moves forward).
let _nightSkyDragging = false, _nightSkyDragPid = null, _nightSkyDragX0 = 0, _nightSkyDragStartJD = 0;
const _nightSkyStripEl = document.getElementById('nightSkyTimeStrip');
_nightSkyStripEl.addEventListener('pointerdown', (e) => {
  if (typeof _nightSkyAnimActive !== 'undefined' && _nightSkyAnimActive) _nightSkyStopAnim();
  _nightSkyDragging = true;
  _nightSkyDragPid = e.pointerId;
  _nightSkyDragX0 = e.clientX;
  _nightSkyDragStartJD = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  try { _nightSkyStripEl.setPointerCapture(e.pointerId); } catch (err) { /* no active pointer session (e.g. synthetic event) - drag still works via document-level move/up */ }
  _nightSkyStripEl.classList.add('dragging');
});
_nightSkyStripEl.addEventListener('pointermove', (e) => {
  if (!_nightSkyDragging || e.pointerId !== _nightSkyDragPid) return;
  const dx = e.clientX - _nightSkyDragX0;
  const w = _nightSkyStripEl.clientWidth || 220;
  const hoursPerPx = NIGHTSKY_STRIP_HOURS_SPAN / w;
  const jd = _nightSkyClampTimeJD(_skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT),
    _nightSkyDragStartJD - (dx * hoursPerPx) / 24).jd;
  const r = _skyFromJulianDateUT(jd);
  nightSkyYear = r.year; nightSkyMonth = r.month; nightSkyDay = r.day; nightSkyHourUT = r.hourUT;
  _nightSkySyncControls();
});
const _nightSkyEndDrag = (e) => {
  if (!_nightSkyDragging || e.pointerId !== _nightSkyDragPid) return;
  _nightSkyDragging = false; _nightSkyDragPid = null;
  _nightSkyStripEl.classList.remove('dragging');
};
_nightSkyStripEl.addEventListener('pointerup', _nightSkyEndDrag);
_nightSkyStripEl.addEventListener('pointercancel', _nightSkyEndDrag);
_nightSkyStripEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (typeof _nightSkyAnimActive !== 'undefined' && _nightSkyAnimActive) _nightSkyStopAnim();
  const jdNow = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const jd = _nightSkyClampTimeJD(jdNow, jdNow + (e.deltaY > 0 ? 1 : -1) * (0.25 / 24)).jd;   // 15 min per wheel tick
  const r = _skyFromJulianDateUT(jd);
  nightSkyYear = r.year; nightSkyMonth = r.month; nightSkyDay = r.day; nightSkyHourUT = r.hourUT;
  _nightSkySyncControls();
}, { passive: false });

// ─── Play/animate - same look and speed-tier idiom as Eclipse's #btnEclipsePlay/#eclipseSpeedBox
// (render-eclipse.js), just unbounded (no fixed visible window to loop within - a real sky has no
// "end", unlike one eclipse event's own C1-C4 span) - Play just advances time forward forever at
// the chosen rate until Stop. The speed chip is visible in BOTH static and playing states (unlike
// Eclipse's ORIGINAL behaviour, since fixed alongside this - see _eclipseSetPlayIcon's own updated
// comment), so the rate can be set before the first Play too.
// The speeds, round ones from 1x to 300x: the ring round Play (#nightSkyPlayRing) lays them along its
// right, bottom and left walls clockwise, a click there picks the one at that place; its label
// (#nightSkySpeedBox, the top wall) steps through NIGHTSKY_ANIM_SPEED_STEPS
const NIGHTSKY_ANIM_SPEEDS = [1, 2, 5, 10, 20, 30, 60, 120, 180, 300];
const NIGHTSKY_ANIM_SPEED_STEPS = [1, 10, 60, 300];
let _nightSkyAnimSpeedIdx = NIGHTSKY_ANIM_SPEEDS.length - 1;   // starts on 300x
// The fill: NIGHTSKY_RING_SEGS short pieces along the walls, from light blue at the start to dark blue
const NIGHTSKY_RING_SEGS = 30;
const NIGHTSKY_RING_LIGHT = [150, 205, 255], NIGHTSKY_RING_DARK = [22, 70, 168];
function _nightSkyAnimRateHps() {
  const videoRate = _nightSkyVideoRate(_nightSkyVideoWindow());
  if (videoRate) return videoRate / 3600;
  return NIGHTSKY_ANIM_SPEEDS[_nightSkyAnimSpeedIdx] / 3600;   // hours of sim time per real second
}
// The ring's pieces, made once: each a dash of its share of the walls' path (pathLength 100)
function _nightSkyRingSegs() {
  const g = document.querySelector('#nightSkyPlayRing .ns-ring-segs');
  if (!g) return [];
  if (!g.children.length) {
    const d = document.querySelector('#nightSkyPlayRing .ns-ring-walls').getAttribute('d'), len = 100 / NIGHTSKY_RING_SEGS;
    for (let k = 0; k < NIGHTSKY_RING_SEGS; k++) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), f = (k + 0.5) / NIGHTSKY_RING_SEGS;
      p.setAttribute('d', d); p.setAttribute('pathLength', '100'); p.setAttribute('class', 'ns-ring-seg');
      p.style.strokeDasharray = (len + 0.4) + ' 200';   // a hair longer, so the pieces join without gaps
      p.style.strokeDashoffset = String(-k * len);
      p.style.stroke = 'rgb(' + NIGHTSKY_RING_LIGHT.map((c, i) => Math.round(c + (NIGHTSKY_RING_DARK[i] - c) * f)).join(',') + ')';
      g.appendChild(p);
    }
  }
  return [...g.children];
}
function _nightSkyUpdateSpeedBoxLabel() {
  const box = document.getElementById('nightSkySpeedBox');
  if (!box) return;
  const win = _nightSkyVideoWindow(), videoRate = _nightSkyVideoRate(win);
  box.classList.toggle('fixed', !!win);
  // the ring round Play: the speed's place along its three walls filled, all with a video's speed
  const ring = document.getElementById('nightSkyPlayRing');
  if (ring) {
    ring.classList.toggle('fixed', !!win);
    const share = win ? 100 : 100 * (_nightSkyAnimSpeedIdx + 1) / NIGHTSKY_ANIM_SPEEDS.length;
    ring.dataset.share = String(share);
    _nightSkyRingSegs().forEach((p, k) => { p.style.display = (k + 0.5) / NIGHTSKY_RING_SEGS * 100 <= share + 1e-9 ? '' : 'none'; });
  }
  if (win) {
    box.textContent = videoRate ? Math.round(videoRate) + 'x' : '…';
    const mins = Math.round((win.endJD - win.startJD) * 1440);
    box.title = videoRate ? `Video speed: ${mins} min of sky in ${win.duration.toFixed(1)} s of video` : 'Reading the video length…';
  } else {
    box.textContent = NIGHTSKY_ANIM_SPEEDS[_nightSkyAnimSpeedIdx] + 'x';
    box.title = 'Click to step 1x, 10x, 60x, 300x; click the ring’s sides for a speed in between';
  }
  if (ring) ring.title = win ? box.title : 'Speed: click a place on the ring (slower right, faster left), or the label to step';
}
function _nightSkySetAnimSpeedIdx(i) {
  if (_nightSkyVideoWindow()) return;   // fixed to the video's own speed
  _nightSkyAnimSpeedIdx = Math.max(0, Math.min(NIGHTSKY_ANIM_SPEEDS.length - 1, i));
  // under the NEW rate, the motion continues from here instead of jumping
  _nightSkyReanchorAnim();
  _nightSkyUpdateSpeedBoxLabel();
}
// The label: the next of NIGHTSKY_ANIM_SPEED_STEPS above the current speed, after 300x 1x again
function _nightSkyCycleAnimSpeed() {
  const v = NIGHTSKY_ANIM_SPEEDS[_nightSkyAnimSpeedIdx], next = NIGHTSKY_ANIM_SPEED_STEPS.find(s => s > v) || NIGHTSKY_ANIM_SPEED_STEPS[0];
  _nightSkySetAnimSpeedIdx(NIGHTSKY_ANIM_SPEEDS.indexOf(next));
}
// A click on a wall: its nearest point along the walls' path, the speed whose share of the walls
// reaches it
function _nightSkyRingClickSpeed(e) {
  const path = document.querySelector('#nightSkyPlayRing .ns-ring-walls'), svg = path.ownerSVGElement, r = svg.getBoundingClientRect();
  const x = (e.clientX - r.left) * 48 / r.width, y = (e.clientY - r.top) * 48 / r.height, L = path.getTotalLength();
  let best = 0, bd = Infinity;
  for (let k = 0; k <= 120; k++) { const q = path.getPointAtLength(L * k / 120), d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = k / 120; } }
  const n = NIGHTSKY_ANIM_SPEEDS.length, i = Math.min(n - 1, Math.max(0, Math.ceil(best * n) - 1));
  if (i !== _nightSkyAnimSpeedIdx) _nightSkySetAnimSpeedIdx(i);
}
// The running animation counts from the instant it was (re)started, so anything that sets the
// time while it runs (SET NOW, the date controls, a speed change) re-anchors it to the current
// instant - otherwise the next frame would put the old time straight back. Keeps running.
function _nightSkyReanchorAnim() {
  if (typeof _nightSkyAnimActive === 'undefined' || !_nightSkyAnimActive) return;
  _nightSkyAnimStartJD = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  _nightSkyAnimStart = null;
}
// the label steps the speed, a click on the ring's sides picks the speed there; Play in the middle plays
// (by the event's path as it was when the click began: Play's handler swaps its icon, so by the
// time the click reaches the ring its target may no longer be inside Play)
document.getElementById('nightSkyPlayRing').addEventListener('click', (e) => {
  const path = e.composedPath();
  if (path.some(n => n.id === 'btnNightSkyPlay')) return;
  if (path.some(n => n.id === 'nightSkySpeedBox')) _nightSkyCycleAnimSpeed();
  else _nightSkyRingClickSpeed(e);
});
// Dragging along the walls, as on a slider: pressed on a wall (not Play, not the label), the speed
// follows the pointer through the fixed speeds until it is let go, wherever it goes meanwhile
(function () {
  const ring = document.getElementById('nightSkyPlayRing');
  let drag = null;   // the pointer's id while dragging
  ring.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || ring.classList.contains('fixed')) return;
    const path = e.composedPath();
    if (path.some(n => n.id === 'btnNightSkyPlay' || n.id === 'nightSkySpeedBox')) return;
    drag = e.pointerId;
    try { ring.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    _nightSkyRingClickSpeed(e);
    e.preventDefault();
  });
  ring.addEventListener('pointermove', (e) => { if (drag === e.pointerId) _nightSkyRingClickSpeed(e); });
  const end = (e) => { if (drag === e.pointerId) drag = null; };
  ring.addEventListener('pointerup', end);
  ring.addEventListener('pointercancel', end);
})();
let _nightSkyAnimActive = false;
let _nightSkyAnimStart = null;      // ms timestamp captured on the first frame after Play
let _nightSkyAnimStartJD = 0;       // JD at the moment Play was pressed (or last re-anchored)
let _nightSkyAnimRAF = null;
function _nightSkySetPlayIcon(playing) {
  const btn = document.getElementById('btnNightSkyPlay');
  if (!btn) return;
  btn.classList.toggle('playing', playing);
  document.getElementById('nightSkyPlayRing').classList.toggle('playing', playing);
  // only an existing dot: stop() also runs on leaving Night Sky, when #valTime may already be another mode's
  const dot = document.querySelector('#valTime .rec-dot');
  if (dot) dot.classList.toggle('on', playing);
  const ic = btn.querySelector('svg');
  if (ic) ic.innerHTML = playing
    ? '<rect x="2" y="2" width="8" height="8" rx="1"/>'
    : '<polygon points="2,1 11,6 2,11"/>';
  _nightSkyUpdateSpeedBoxLabel();
}
function _nightSkyAdvanceAnim(ts) {
  if (_nightSkyAnimStart === null) _nightSkyAnimStart = ts;
  const elapsed = (ts - _nightSkyAnimStart) / 1000;
  const clamp = _nightSkyClampTimeJD(_skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT),
    Math.min(_nightSkyAnimStartJD + (_nightSkyAnimRateHps() * elapsed) / 24, typeof _nyr !== 'undefined' ? _nyr.cap : Infinity));   // cap: render-newyear.js
  const r = _skyFromJulianDateUT(clamp.jd);
  nightSkyYear = r.year; nightSkyMonth = r.month; nightSkyDay = r.day; nightSkyHourUT = r.hourUT;
  if (clamp.stopped) _nightSkyStopAnim();   // end of the video window, or the locked point reached the horizon
  _nightSkySyncControls();
}
function _nightSkyAnimFrame(ts) {
  if (!_nightSkyAnimActive) { _nightSkyAnimRAF = null; return; }
  if (typeof _nyr !== 'undefined' && _nyr.step) _nyr.step();   // the New Year macro's camera, render-newyear.js
  _nightSkyAdvanceAnim(ts);
  _nsMetTick(ts);   // render-nightsky-meteors.js
  _nightSkyAnimRAF = requestAnimationFrame(_nightSkyAnimFrame);
}
function _nightSkyStartAnim() {
  if (_nightSkyAnimActive) return;
  const win = _nightSkyVideoWindow();
  if (win) {
    if (!win.duration) return;   // speed not known yet
    let jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
    jd = jd < win.startJD || jd >= win.endJD - 1e-7 ? win.startJD : jd;   // outside, or already at the end: from the start
    const r = _skyFromJulianDateUT(jd);
    nightSkyYear = r.year; nightSkyMonth = r.month; nightSkyDay = r.day; nightSkyHourUT = r.hourUT;
  }
  _nightSkyAnimActive = true;
  _nightSkyAnimStart = null;
  _nightSkyAnimStartJD = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  _nightSkySetPlayIcon(true);
  if (_nightSkyAnimRAF === null) _nightSkyAnimRAF = requestAnimationFrame(_nightSkyAnimFrame);
}
function _nightSkyStopAnim() {
  _nightSkyAnimActive = false;
  if (_nightSkyAnimSkipped && nightSkyActive) { _nightSkyAnimSkipped = false; drawNightSky(); }   // the last instant drawn
  _nightSkySetPlayIcon(false);
  if (_nightSkyAnimRAF !== null) { cancelAnimationFrame(_nightSkyAnimRAF); _nightSkyAnimRAF = null; if (typeof _nsMetTick === 'function') _nsMetTick(performance.now()); }
  // the overlay's video (render-nightsky-allsky.js) stops too and goes to the instant shown
  if (typeof _nsAllskyVid !== 'undefined' && _nsAllskyVid.el && !_nsAllskyVid.el.paused) {
    _nsAllskyVid.el.pause();
    if (nightSkyActive) drawNightSky();
  }
}
document.getElementById('btnNightSkyPlay').addEventListener('click', () => {
  if (_nightSkyAnimActive) _nightSkyStopAnim(); else _nightSkyStartAnim();
});

// Collapsible time box - bottom-left, same collapse idiom as #imgLegendWrap/#sgLegendWrap
// (setImgLegendCollapsed in controls.js), just a local copy since those two are tied to their own
// specific wrap/toggle ids.
let _nightSkyTimeCollapsed = false;
function _nightSkySetTimeCollapsed(c) {
  _nightSkyTimeCollapsed = c;
  const w = document.getElementById('nightSkyTimeWrap'), t = document.getElementById('nightSkyTimeToggle');
  if (w) w.classList.toggle('collapsed', c);
  if (t) t.textContent = c ? '▲' : '▼';
}
document.getElementById('nightSkyTimeToggle').addEventListener('click', (e) => {
  e.stopPropagation();
  _nightSkySetTimeCollapsed(!_nightSkyTimeCollapsed);
});

// ─── Phase 5: rendering ─────────────────────────────────────────────────────────────────────────
// Polar "planisphere" projection - zenith (el=90) at centre, horizon (el=0) at the rim, azimuth as
// the compass angle around it. Deliberately the SAME math as Sky Dome's own Sky Map projection
// (_skyDomePoint, render-skydome.js) - reused directly rather than duplicated, so the two views of
// "looking straight up" agree pixel-for-pixel. Stars/lines below the horizon (el<0) are never
// drawn - a real sky map doesn't show what's below your feet (the rim/compass overlay itself is
// always drawn).
// On a phone held upright the controls along the bottom (the time box, Eclipse's slider row) cover
// the canvas's foot (--cmp-bottom-used, layout-compact.js): the disc is centred in the part above them,
// not in the whole canvas (it sat low, with a wide empty band over it). Elsewhere the reserve is 0.
function _nightSkyBottomReserve() {
  if (!document.body.classList.contains('compact') || (typeof _cmpLandscape === 'function' && _cmpLandscape())) return 0;
  const used = parseFloat(getComputedStyle(document.body).getPropertyValue('--cmp-bottom-used')) || 0;
  const c = document.getElementById('canvasContainer');
  return c ? Math.max(0, used - (innerHeight - c.getBoundingClientRect().bottom)) : 0;
}
function _nightSkyLayout(w, h) {
  const hf = Math.max(h / 2, h - _nightSkyBottomReserve());
  const cx = w / 2, cy = hf / 2;
  const R = Math.min(w, hf) / 2 * 0.92;
  return { cx, cy, R };
}

// Az/Alt grid line colour: faint white on the dark sky, faint black on the white light-theme sky
// (the white lines alone vanished there). Shared by Sky Map and Planetarium.
function _nightSkyGridLineColor() {
  return document.body.classList.contains('light') ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.14)';
}
function _nightSkyDrawGrid(ctx, layout) {
  const { cx, cy, R } = layout;
  ctx.save();
  ctx.strokeStyle = _nightSkyGridLineColor();
  ctx.lineWidth = 1;
  // Altitude rings every 30° (the outer rim itself already reads as the el=0 ring).
  for (const el of [30, 60]) {
    const r = R * (90 - el) / 90;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  // Azimuth spokes every 30°.
  for (let az = 0; az < 360; az += 30) {
    const p = _skyDomePoint(cx, cy, R, az, 0);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

// Strokes one polyline given as a list of {az, el} points, TRUE-projected (never skipped/clamped
// for el<0 - "compute the scene beyond the horizon too, just don't display it"), relying on the
// CALLER already having a horizon-circle clip region active so anything outside it is invisible.
//
// The ONE thing this refuses to connect directly: two CONSECUTIVE points that are BOTH below the
// horizon. Reasoning, found via direct instrumentation (not a hypothetical) after the user reported
// a real, visible "line across the whole sky" artifact matching constellation-line colour: near the
// horizon this all works fine (a line from a visible point out to an invisible one, clipped, simply
// gets truncated right at the crossing - exactly the desired behaviour). But deep BELOW the horizon,
// _skyStarAzEl()/sunPosition()'s own azimuth formula divides by cos(elevation) - the SAME kind of
// division-by-near-zero instability already fixed once for LAT===90 (_skyStarAzEl's own comment),
// just triggered here by the POINT's elevation approaching ±90° instead of the observer's latitude.
// Near the NADIR (el→-90, not just the already-handled zenith el→+90) this makes azimuth swing
// wildly between angularly-close catalog points while their projected radius stays large-but-finite
// (up to 2R at el=-90, `_skyDomePoint`'s own r=R·(90-el)/90 formula - never shrinks toward 0 the way
// it does near the zenith, which is exactly why the zenith case never caused this problem but the
// nadir case does). Two points, BOTH sitting outside the visible circle (r>R) at very different
// azimuths, connected by a straight line: the middle of the SAME chord can cut back inside r<=R with
// no relationship to anything real, and the clip lets that spurious middle segment right through as
// if it were legitimate. Confirmed empirically: swept every constellation-line segment at the
// project's own default location - found 19 real segments doing exactly this, ALL of them between
// two points 45-84° below the horizon (Carina/Cetus/Eridanus/Fornax - deep-southern constellations,
// permanently invisible from this mid-northern latitude), not a single one involving a point
// actually near the horizon. A segment with AT LEAST ONE visible (el>=0) endpoint is always safe -
// the clip correctly truncates it at the real horizon crossing regardless of how the invisible end
// is computed.
function _nightSkyStrokePartlyVisibleRun(ctx, layout, azElPoints) {
  let started = false, prevP = null;
  for (const p of azElPoints) {
    const bothInvisible = prevP && prevP.el < 0 && p.el < 0;
    if (bothInvisible && started) { ctx.stroke(); started = false; }
    const pt = _skyDomePoint(layout.cx, layout.cy, layout.R, p.az, p.el);
    if (!started) { ctx.beginPath(); ctx.moveTo(pt.x, pt.y); started = true; }
    else ctx.lineTo(pt.x, pt.y);
    prevP = p;
  }
  if (started) ctx.stroke();
}

// Off by default (see index.html's #chkNightSkyEquatorial) - a genuine second coordinate frame
// (right ascension / declination) drawn through the exact same _skyStarAzEl()/_skyDomePoint()
// pipeline as everything else (stars, constellation lines, the Az/Alt grid), just fed RA/Dec grid
// points instead of catalog objects - so it's pixel-consistent with them for free, not a separate
// projection. Declination circles (parallels) every 30°, right ascension lines (meridians) every
// 2h/30° - distinct reddish tint so it doesn't get confused with the Az/Alt grid (white) or
// constellation lines (blue). Clipped to the horizon circle - same reasoning/technique as
// _nightSkyDrawConstellations' own fix, so these lines also now reach all the way to the rim
// instead of stopping short at the last sampled point still above the horizon.
function _nightSkyDrawEquatorialGrid(ctx, layout) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(layout.cx, layout.cy, layout.R, 0, 2 * Math.PI);
  ctx.clip();
  ctx.strokeStyle = 'rgba(224,120,120,0.45)';
  ctx.lineWidth = 1;
  for (const dec of [-60, -30, 0, 30, 60]) {
    const pts = [];
    for (let ra = 0; ra <= 360; ra += 5) pts.push(_skyOfDateAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT));
    _nightSkyStrokePartlyVisibleRun(ctx, layout, pts);
  }
  for (let ra = 0; ra < 360; ra += 30) {
    const pts = [];
    for (let dec = -90; dec <= 90; dec += 5) pts.push(_skyOfDateAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT));
    _nightSkyStrokePartlyVisibleRun(ctx, layout, pts);
  }
  ctx.restore();
}

// ─── Grid labels ────────────────────────────────────────────────────────────────────────────────
// Coordinate labels for both grids, shown with Display "Labels" (#chkNightSkyNames, shared with the
// constellation and Sun/Moon labels) and only while their own grid is on. Az/Alt: altitude of each
// ring (30, 60 deg) and azimuth of each spoke (every 30 deg; the N/E/S/W points are left to the
// Horizon compass letters while Horizon is on). Equatorial: declination of each parallel (-60..+60)
// and right ascension of each meridian (every 2h) on the celestial equator. Nothing below the
// horizon. Same small font as the constellation names; Az/Alt in the grid's own neutral tone,
// Equatorial in the grid's reddish tone, both darker on the white light-theme sky.
const NIGHTSKY_ALT_RINGS = [30, 60];
const NIGHTSKY_DEC_PARALLELS = [-60, -30, 0, 30, 60];
function _nightSkyGridLabelColors() {
  return document.body.classList.contains('light')
    ? { azAlt: 'rgba(0,0,0,0.6)', eq: 'rgba(160,50,50,0.85)' }
    : { azAlt: 'rgba(255,255,255,0.5)', eq: 'rgba(235,140,140,0.8)' };
}
function _nightSkyFmtDec(dec) { return dec === 0 ? '0°' : (dec > 0 ? '+' : '−') + Math.abs(dec) + '°'; }
function _nightSkyGridLabelsWanted() {
  return document.getElementById('chkNightSkyNames').checked;
}
// The N/E/S/W points are named by the horizon's compass letters (with Labels too, _nightSkyDrawHorizon).
function _nightSkyAzLabelWanted(az) {
  return az % 90 !== 0;
}
// Local meridian's right ascension (deg) - where declination labels sit in Sky Map.
function _nightSkyMeridianRaDeg() {
  return _skySiderealTimeHours(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, lonHemisphere * LONG) * 15;
}

// Sky Map: altitude labels up the SW gap between spokes (az 225), azimuths just outside the rim
// (like the compass letters), declinations on the local meridian, right ascensions on the equator.
function _nightSkyDrawGridLabels(ctx, layout) {
  if (!_nightSkyGridLabelsWanted()) return;
  const showGrid = document.getElementById('chkNightSkyGrid').checked;
  const showEq = document.getElementById('chkNightSkyEquatorial').checked;
  if (!showGrid && !showEq) return;
  const { cx, cy, R } = layout, col = _nightSkyGridLabelColors();
  ctx.save();
  ctx.font = '9px Helvetica, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  if (showGrid) {
    ctx.fillStyle = col.azAlt;
    ctx.textAlign = 'center';
    for (const el of NIGHTSKY_ALT_RINGS) {
      const p = _skyDomePoint(cx, cy, R, 225, el);
      ctx.fillText(el + '°', p.x, p.y);
    }
    for (let az = 0; az < 360; az += 30) {
      if (!_nightSkyAzLabelWanted(az)) continue;
      const p = _skyDomePoint(cx, cy, R * 1.06, az, 0);
      ctx.fillText(az + '°', p.x, p.y);
    }
  }
  if (showEq) {
    ctx.fillStyle = col.eq;
    ctx.textAlign = 'left';
    const raM = _nightSkyMeridianRaDeg();
    for (const dec of NIGHTSKY_DEC_PARALLELS) {
      const q = _skyOfDateAzEl(raM, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
      if (q.el < 2) continue;
      const p = _skyDomePoint(cx, cy, R, q.az, q.el);
      ctx.fillText(_nightSkyFmtDec(dec), p.x + 3, p.y - 6);
    }
    for (let ra = 0; ra < 360; ra += 30) {
      const q = _skyOfDateAzEl(ra, 0, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
      if (q.el < 2) continue;
      const p = _skyDomePoint(cx, cy, R, q.az, q.el);
      ctx.fillText((ra / 15) + 'h', p.x + 3, p.y + 6);
    }
  }
  ctx.restore();
}

// Planetarium: labels have to follow the camera, so altitude and declination labels go where their
// ring/parallel comes closest to the centre of the view (for the altitude rings that is the
// vertical through the centre, az = camAz); azimuths sit just above the horizon, right ascensions on
// the equator. Each fades with the rim like everything else here.
function _nightSkyPlanetLabelAt(ctx, layout, az, el, text, dx, dy) {
  const p = _nightSkyPlanetProject(layout, az, el);
  if (!p.visible || p.alpha <= 0) return;
  ctx.globalAlpha = p.alpha;
  ctx.fillText(text, p.x + dx, p.y + dy);
}
function _nightSkyDrawPlanetGridLabels(ctx, layout) {
  if (!_nightSkyGridLabelsWanted()) return;
  const showGrid = document.getElementById('chkNightSkyGrid').checked;
  const showEq = document.getElementById('chkNightSkyEquatorial').checked;
  if (!showGrid && !showEq) return;
  const col = _nightSkyGridLabelColors(), C = _nightSkyPlanet3D;
  const camAzDeg = C.camAz * 180 / Math.PI;
  ctx.save();
  ctx.font = '9px Helvetica, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  const plan = _nightSkyPlanetGridPlan(layout);
  if (plan) {   // zoomed in: the lines _nightSkyDrawPlanetGrid / ...EquatorialGrid draw
    const { s } = plan;
    if (showGrid) {
      ctx.fillStyle = col.azAlt;
      ctx.textAlign = 'left';
      for (const el of _nightSkyGridValues(Math.max(plan.el[0], s), Math.min(plan.el[1], 90 - s / 2), s)) {
        _nightSkyPlanetLabelAt(ctx, layout, plan.center.az, el, _nightSkyFmtGridAngle(el, s), 4, -6);
      }
      ctx.textAlign = 'center';
      const wide = plan.az[1] - plan.az[0] >= 360;
      for (const az of _nightSkyGridValues(plan.az[0], plan.az[1] - (wide ? plan.azStep : 0), plan.azStep)) {
        const a = ((az % 360) + 360) % 360;
        if (plan.labelEl === 0 && Math.abs(a % 90) < 1e-6) continue;   // N, E, S, W are on the horizon already
        _nightSkyPlanetLabelAt(ctx, layout, a, plan.labelEl, _nightSkyFmtGridAngle(a, plan.azStep), 0, plan.labelEl === 0 ? -9 : -6);
      }
    }
    if (showEq) {
      ctx.fillStyle = col.eq;
      ctx.textAlign = 'right';
      for (const dec of _nightSkyGridValues(Math.max(plan.dec[0], -90 + s / 2), Math.min(plan.dec[1], 90 - s / 2), s)) {
        const q = _skyOfDateAzEl(plan.cEq.ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
        if (q.el >= 0) _nightSkyPlanetLabelAt(ctx, layout, q.az, q.el, _nightSkyFmtGridAngle(dec, s, true), -4, -6);
      }
      ctx.textAlign = 'left';
      const wide = plan.ra[1] - plan.ra[0] >= 360;
      for (const ra of _nightSkyGridValues(plan.ra[0], plan.ra[1] - (wide ? plan.raStep : 0), plan.raStep)) {
        const q = _skyOfDateAzEl(((ra % 360) + 360) % 360, plan.labelDec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
        if (q.el >= 0) _nightSkyPlanetLabelAt(ctx, layout, q.az, q.el, _nightSkyFmtGridRA(ra, plan.raStep), 3, 7);
      }
    }
    ctx.restore();
    return;
  }
  if (showGrid) {
    ctx.fillStyle = col.azAlt;
    ctx.textAlign = 'left';
    for (const el of NIGHTSKY_ALT_RINGS) _nightSkyPlanetLabelAt(ctx, layout, camAzDeg, el, el + '°', 4, -6);
    ctx.textAlign = 'center';
    for (let az = 0; az < 360; az += 30) {
      if (!_nightSkyAzLabelWanted(az)) continue;
      const h = _nightSkyPlanetProject(layout, az, 0), up = _nightSkyPlanetProject(layout, az, 1);
      if (!h.visible || h.alpha <= 0) continue;
      const ux = up.x - h.x, uy = up.y - h.y, ul = Math.hypot(ux, uy) || 1;
      ctx.globalAlpha = h.alpha;
      ctx.fillText(az + '°', h.x + ux / ul * 9, h.y + uy / ul * 9);
    }
  }
  if (showEq) {
    ctx.fillStyle = col.eq;
    ctx.textAlign = 'right';
    for (const dec of NIGHTSKY_DEC_PARALLELS) {
      // The parallel's above-horizon point nearest to the view direction.
      let best = null, bestCos = -2;
      for (let ra = 0; ra < 360; ra += 3) {
        const q = _skyOfDateAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
        if (q.el < 2) continue;
        const c = _sd3Dot(_skyDomeUnitVec(q.az, q.el), C.FWD);
        if (c > bestCos) { bestCos = c; best = q; }
      }
      if (best) _nightSkyPlanetLabelAt(ctx, layout, best.az, best.el, _nightSkyFmtDec(dec), -4, -6);
    }
    ctx.textAlign = 'left';
    for (let ra = 0; ra < 360; ra += 30) {
      const q = _skyOfDateAzEl(ra, 0, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
      if (q.el < 2) continue;
      _nightSkyPlanetLabelAt(ctx, layout, q.az, q.el, (ra / 15) + 'h', 3, 7);
    }
  }
  ctx.restore();
}

// Ecliptic - the Sun's own apparent path against the stars over the year (Earth's orbital plane
// projected onto the sky), off by default like the Equatorial grid it sits under. A single great
// circle, NOT a small-circle grid like the declination rings above - parametrized by ecliptic
// longitude lambda (0-360deg) at ecliptic latitude beta=0 (the plane of the ecliptic itself), then
// converted to RA/Dec via the standard obliquity rotation, which at beta=0 simplifies to:
//   dec = asin(sin(epsilon)*sin(lambda))
//   RA  = atan2(cos(epsilon)*sin(lambda), cos(lambda))
// The ecliptic of date - mean obliquity of the current Night Sky date (Meeus 22.2, 23.436 deg in
// 2026), in the equinox of date like the Sun (_nightSkySunAzEl), so with Sun's path on, the green
// path traces right along this line.
function _nightSkyEclipticPoints(stepDeg) {
  const epsRad = _moonMeanObliquityDeg(_moonJDE(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT)) * Math.PI / 180;
  const pts = [];
  for (let lambda = 0; lambda <= 360; lambda += stepDeg) {
    const lamRad = lambda * Math.PI / 180;
    const dec = Math.asin(Math.sin(epsRad) * Math.sin(lamRad)) * 180 / Math.PI;
    const ra = (Math.atan2(Math.cos(epsRad) * Math.sin(lamRad), Math.cos(lamRad)) * 180 / Math.PI + 360) % 360;
    pts.push([ra, dec]);
  }
  return pts;
}
// Fainter/thinner than the Equatorial grid's own reddish tint (rgba(224,120,120,...)) and more
// saturated, so the two stay visually distinguishable rather than reading as the same red - per the
// user's own request ("vykreslena slabší, červenou čarou"); line width bumped from an initial 0.75
// to 1.25 ("trochu silnější"), then to 2 (own follow-up round, new v39_1 copy).
const NIGHTSKY_ECLIPTIC_COLOR = 'rgba(214,64,64,0.5)';
const NIGHTSKY_ECLIPTIC_WIDTH = 2;
function _nightSkyDrawEcliptic(ctx, layout) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(layout.cx, layout.cy, layout.R, 0, 2 * Math.PI);
  ctx.clip();
  ctx.strokeStyle = NIGHTSKY_ECLIPTIC_COLOR;
  ctx.lineWidth = NIGHTSKY_ECLIPTIC_WIDTH;
  const pts = _nightSkyEclipticPoints(2).map(([ra, dec]) => _skyOfDateAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT));
  _nightSkyStrokePartlyVisibleRun(ctx, layout, pts);
  ctx.restore();
}

function _nightSkyDrawHorizon(ctx, layout) {
  const { cx, cy, R } = layout;
  // The N/E/S/W labels sit just OUTSIDE the sky circle (R*1.06 below), in the canvas's own outer
  // margin - which now follows the theme (#nightSkyCanvas's light-mode white override) even though
  // the sky circle itself never does. White line/text read fine against the dark margin, but vanish
  // against a light one - swap to black in light mode, matching the margin's own black-on-white vs
  // white-on-black logic everywhere else in the app.
  const isLight = document.body.classList.contains('light');
  ctx.save();
  if (document.getElementById('chkNightSkyGrid').checked) {   // the line with the Az/Alt grid, the letters with Labels
    ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = isLight ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.65)';
  ctx.font = '12px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = _nightSkyGridLabelsWanted() ? [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']] : [];
  for (const [az, txt] of labels) {
    const p = _skyDomePoint(cx, cy, R * 1.06, az, 0);
    ctx.fillText(txt, p.x, p.y);
  }
  ctx.restore();
}

// Display "Mag ≤" and star size apply to Planetarium and the flat Sky Map only; Globe keeps every
// object and the original star sizes.
function _nightSkyMagControlsOn() {
  return nightSkyActive && nightSkyTopView === 'visualization'
    && (nightSkySubmode === 'planetarium' || nightSkySubmode === 'skymap');
}
// Display "Mag ≤" (#nightSkyMagLimit): stars, planets and deep sky objects fainter than the limit
// are not drawn. In steps of 0.5: with Real world on 0..6 and a last step, 6+, of no limit (the
// eye's dark-sky limit then rules); with Real world off 0..8, the stars past 6 from the deep
// catalogue (_nightSkyDeepForSky), and a last step, 8+, of no limit (the star catalogues end at mag
// 8, deep sky objects go on to 11.5). The Sun, the Moon and a planet in transit are never hidden.
// While Equipment shows a setup, or a Catalog photo is presented, in the Planetarium the slider is
// the field's (_nightSkyMagHold).
const NIGHTSKY_MAG_LIMIT_OFF = 6.5;   // the slider value shown as "6+" (Real world on)
const NIGHTSKY_MAG_TOP_ATM_OFF = 8.5;   // the slider value shown as "8+" (Real world off)
const NIGHTSKY_MAG_FIELD_MAX = 8;   // the slider's end in a field
const NIGHTSKY_FRAME_FIELD_START = 8;   // a presented photo's field starts here (the photo shows more than the eye)
// The hold of the slider by a field (_nightSkyMagHoldSync): while one is on in the Planetarium
// (on), by Equipment's setups (by 'eq', render-nightsky-equipment.js: their shapes) or by a
// presented Catalog photo with an outline on the sky (by 'frame': its outline, _nightSkyFrameField),
// the slider, 0..8 and red, sets the limit inside the field (field) and the sky outside keeps the
// value the slider had when the hold began (sky), whatever the slider does; when no field is on,
// the slider gets that value and its range back. The field's value starts at Equipment's computed
// limit (_nsEqFieldStart; kept while setups are shown, eqField) or at NIGHTSKY_FRAME_FIELD_START
// for a photo (kept while that presentation lasts, key: the presented frame).
// _nightSkyFieldLimit is the field's limit while the field is drawn, else null; _nightSkyFieldBox
// the field's bounding box then ([x0, y0, x1, y1], CSS px), where the Milky Way is worked out
// (render-milkyway.js); _nightSkyFieldCap the sky round the field, {ra, dec, half} (J2000, °), where
// the deep catalogue's stars are looked for (_nightSkyDeepInCap).
const _nightSkyMagHold = { on: false, sky: 6, field: null, by: null, key: null, eqField: null };
let _nightSkyFieldLimit = null, _nightSkyFieldBox = null, _nightSkyFieldCap = null;
// A photo's field split in two passes (_nightSkyDrawPlanetarium): {side 'out' | 'in', mask} while
// one runs, else null. Each pass skips what lies wholly on the other side (_nightSkyFieldSkip).
let _nightSkyFieldPass = null;
// The field's mask: its clip filled at NIGHTSKY_FIELD_MASK_PX CSS px a cell, alpha 0 (outside) to
// 255 (inside), made once per frame
const NIGHTSKY_FIELD_MASK_PX = 3;
let _nsFieldMaskCtx = null;
function _nightSkyFieldMaskOf(F, w, h) {
  const s = NIGHTSKY_FIELD_MASK_PX, mw = Math.max(1, Math.ceil(w / s)), mh = Math.max(1, Math.ceil(h / s));
  if (!_nsFieldMaskCtx) _nsFieldMaskCtx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const g = _nsFieldMaskCtx;
  if (g.canvas.width !== mw || g.canvas.height !== mh) { g.canvas.width = mw; g.canvas.height = mh; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, mw, mh);
  g.setTransform(1 / s, 0, 0, 1 / s, 0, 0); g.fillStyle = '#000'; g.fill(F.path, F.rule);
  const px = g.getImageData(0, 0, mw, mh).data, data = new Uint8Array(mw * mh);
  for (let i = 0; i < data.length; i++) data[i] = px[i * 4 + 3];
  return { data, w: mw, h: mh, s };
}
// Whether the pass running may leave out something at (x, y) reaching r px: the mask wholly on the
// other side at its centre and at the corners of its box grown by one cell
function _nightSkyFieldSkip(x, y, r) {
  const P = _nightSkyFieldPass;
  if (!P) return false;
  const M = P.mask, want = P.side === 'out' ? 255 : 0, m = r + M.s;
  const at = (px, py) => { const i = Math.floor(px / M.s), j = Math.floor(py / M.s); return i < 0 || j < 0 || i >= M.w || j >= M.h ? 0 : M.data[j * M.w + i]; };
  return at(x, y) === want && at(x - m, y - m) === want && at(x + m, y - m) === want && at(x - m, y + m) === want && at(x + m, y + m) === want;
}
// The field that holds the slider now: {by, key} or null
function _nightSkyMagHolder() {
  if (typeof _nsEqViewOn === 'function' && _nsEqViewOn()) return { by: 'eq', key: 'eq' };
  const f = _nightSkyFieldFrame();
  return f ? { by: 'frame', key: f } : null;
}
function _nightSkyMagHoldSync() {
  const H = _nightSkyMagHold, want = _nightSkyMagHolder(), el = document.getElementById('nightSkyMagLimit');
  if (H.on && H.by === 'eq') H.eqField = H.field;
  if (typeof _nsEq !== 'undefined' && !_nsEq.shown.length) H.eqField = null;
  if ((want ? want.key : null) === (H.on ? H.key : null)) return;
  if (want) {
    if (!H.on) H.sky = parseFloat(el.value);
    H.on = true; H.by = want.by; H.key = want.key;
    if (want.by === 'eq') { if (H.eqField === null) H.eqField = _nsEqFieldStart(); H.field = H.eqField; }
    else H.field = NIGHTSKY_FRAME_FIELD_START;
    _nightSkyMagRangeSync();
    el.value = String(H.field);
  } else {
    H.on = false; H.by = H.key = null;
    _nightSkyMagRangeSync();
    el.value = String(H.sky);
  }
  document.getElementById('nightSkyMagRow').classList.toggle('ns-mag-field', !!want);
  _nightSkyUpdateMagReadout();
}
// The value of the slider's last step (no limit)
function _nightSkyMagTop() {
  return nightSkyAtmosphereOn ? NIGHTSKY_MAG_LIMIT_OFF : NIGHTSKY_MAG_TOP_ATM_OFF;
}
// The slider's range: the field's, or the last step by Real world
function _nightSkyMagRangeSync() {
  const el = document.getElementById('nightSkyMagLimit');
  const max = String(_nightSkyMagHold.on ? NIGHTSKY_MAG_FIELD_MAX : _nightSkyMagTop());
  if (el.max !== max) el.max = max;
}
function _nightSkySliderLimit() {
  if (_nightSkyFieldLimit !== null) return _nightSkyFieldLimit;
  if (!_nightSkyMagControlsOn()) return Infinity;
  const v = _nightSkyMagHold.on ? _nightSkyMagHold.sky : parseFloat(document.getElementById('nightSkyMagLimit').value);
  return v >= _nightSkyMagTop() ? Infinity : v;
}
// Display "Real world" ("Atmosphere" in the code; #btnNightSkyAtmosphere, off by default; Planetarium and the flat Sky Map
// only): the naked-eye limiting magnitude of the sky from the Sun's true altitude. Daylight shows
// nothing but the Sun and the Moon; Venus and Jupiter come out just after sunset, the brightest
// stars in civil twilight, the constellation figures by its end, nearly every star at the end of
// nautical twilight (the first patches of the Milky Way with it) and everything at -18°. Linear
// between the points [Sun altitude°, limiting mag]; it holds in the bright twilight, the measured
// sky takes over from ~11.5° (_nightSkyTwilightLM); the stricter of that and "Mag ≤" applies.
let nightSkyAtmosphereOn = false;
const NIGHTSKY_ATM_CURVE = [[0, -5], [-1, -2], [-3, 0.5], [-6, 2.5], [-9, 4], [-12, 5], [-15, 5.7], [-18, 6.5]];
const NIGHTSKY_ATM_FADE = 0.5;   // mag: an object this much fainter than the sky's limit fades in
function _nightSkyAtmLimit() {
  if (!nightSkyAtmosphereOn || !_nightSkyMagControlsOn()) return Infinity;
  const lm = _nightSkyTwilightLM(_nightSkySunAzElTrue(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT).el);
  const e = _nightSkySolarEclipse();
  if (!e) return lm;
  // a solar eclipse dims the daylit sky by the zenith's factor (_nightSkySolarEclipse's sky)
  return _nsLMFromB(_nsBFromNL(_nsNLFromB(_nsBFromLM(lm)) * e.sky));
}
// A solar eclipse from Night Sky's own positions (the topocentric, refracted Sun and Moon of the
// drawing): null without an overlap, else {O, U, d, rs, rm, total, annular, w, T, sky, grid, sun, moon}.
//  - O the share of the Sun's disc covered (two-circle overlap, the formula of the Eclipse mode),
//    U = 1 − O the share still shining.
//  - sky: the factor on the daylit sky's brightness at the zenith, grid: the same for every direction
//    (_nightSkyEclSkyAt). The sky in a direction is lit by the air along the line of sight, and that
//    air by what is left of the Sun where it is: the factor is the share of the Sun's disc uncovered
//    at NIGHTSKY_ECL_LOS points along the line of sight (equal shares of the air column, weighted by
//    density, scale height NIGHTSKY_ECL_H; at the horizon they reach ~600 km out, overhead only the
//    air right above), averaged, but at least NIGHTSKY_ECL_SKY_FLOOR (the light scattered on into the
//    shadow and the corona). The Sun's share at a point comes from the Moon's parallax: moved by D,
//    the observer sees the Moon at the direction of dist·m − D, the Sun stays put. So the Moon's
//    shadow, 100-250 km across and racing east at 0.5-1 km/s, darkens the horizon on its side first,
//    sweeps over the zenith at second contact and leaves on the other side; in totality the sky is
//    darkest overhead and brightest low where the shadow's edge is nearest. Through the log of the
//    colour ramp and the limiting magnitude this barely shows until ~90 % (2.5 mag) and darkens
//    fast over the last per cent; in totality the zenith drops ~7 mag, as bright as the sky at the
//    end of civil twilight, with the planets out and the brightest stars only faintly (limit ~1.9:
//    the eye, adapted to daylight minutes before, sees the Plough's stars at best barely), the
//    horizon brighter still.
//  - w (°): with the Moon the larger, the width of the Sun's crescent left, d − (rm − rs): > 0 before
//    second contact, < 0 inside totality (its depth); T 0..1, totality coming on over the last
//    NIGHTSKY_ECL_RAMP·rs of crescent (~40 s): the corona, the horizon glow.
const NIGHTSKY_ECL_SKY_FLOOR = 1.5e-3, NIGHTSKY_ECL_RAMP = 0.03;
const NIGHTSKY_ECL_H = 8, NIGHTSKY_ECL_LOS = 8, NIGHTSKY_ECL_AZ = 36;   // km, points, azimuths (10°)
const NIGHTSKY_ECL_EL = [0, 1, 2, 3, 5, 7, 10, 14, 19, 25, 32, 40, 50, 62, 76, 90];
let _nsEclLos = null;
// Per altitude of NIGHTSKY_ECL_EL: the distances (km) along the line of sight that split the air
// column into NIGHTSKY_ECL_LOS equal shares, the middle of each (height l·sin el + (l·cos el)²/2R).
function _nightSkyEclLos() {
  if (_nsEclLos) return _nsEclLos;
  const R = 6371, dl = 0.25, N = NIGHTSKY_ECL_LOS;
  _nsEclLos = NIGHTSKY_ECL_EL.map(el => {
    const se = Math.sin(el * Math.PI / 180), ce = Math.cos(el * Math.PI / 180);
    const cum = [0];
    for (let l = dl; l <= 1500; l += dl) {
      const z = l * se + (l * ce) ** 2 / (2 * R);
      cum.push(cum[cum.length - 1] + Math.exp(-z / NIGHTSKY_ECL_H) * dl);
    }
    const W = cum[cum.length - 1], out = [];
    for (let k = 0, i = 0; k < N; k++) {
      while (cum[i] < (k + 0.5) / N * W) i++;
      out.push(i * dl);
    }
    return out;
  });
  return _nsEclLos;
}
// The share of the Sun's disc (radius rs) covered by the Moon's (rm) at centre distance d (°).
function _nightSkyDiscOverlap(d, rs, rm) {
  if (d >= rs + rm) return 0;
  if (d <= Math.abs(rs - rm)) return Math.min(1, (Math.min(rs, rm) / rs) ** 2);
  const d1 = (d * d - rm * rm + rs * rs) / (2 * d), d2 = d - d1;
  const area = rs * rs * Math.acos(Math.max(-1, Math.min(1, d1 / rs))) - d1 * Math.sqrt(Math.max(0, rs * rs - d1 * d1))
             + rm * rm * Math.acos(Math.max(-1, Math.min(1, d2 / rm))) - d2 * Math.sqrt(Math.max(0, rm * rm - d2 * d2));
  return Math.max(0, Math.min(1, area / (Math.PI * rs * rs)));
}
// The eclipse's sky factor in direction v (horizon frame), from e.grid (altitude nodes by azimuth).
function _nightSkyEclSkyAt(e, v) {
  const el = Math.asin(Math.max(0, Math.min(1, v[2]))) * 180 / Math.PI, E = NIGHTSKY_ECL_EL;
  let ie = 0;
  while (ie < E.length - 2 && el > E[ie + 1]) ie++;
  const te = Math.min(1, (el - E[ie]) / (E[ie + 1] - E[ie]));
  let fa = Math.atan2(v[0], v[1]) * 180 / Math.PI / (360 / NIGHTSKY_ECL_AZ);
  if (fa < 0) fa += NIGHTSKY_ECL_AZ;
  const a0 = Math.min(NIGHTSKY_ECL_AZ - 1, fa | 0), a1 = (a0 + 1) % NIGHTSKY_ECL_AZ, ta = fa - a0;
  const g = e.grid, A = NIGHTSKY_ECL_AZ, r0 = ie * A, r1 = r0 + A;
  return (g[r0 + a0] * (1 - ta) + g[r0 + a1] * ta) * (1 - te) + (g[r1 + a0] * (1 - ta) + g[r1 + a1] * ta) * te;
}
// Relative to the zenith (whose factor the twilight sky, _nightSkyAtmState().twiNL, already holds),
// to the power NIGHTSKY_ECL_DIR_GAMMA: single scattering alone makes the shadow stand out far more
// than it does on film and in reports, light scattered again from the sunlit air all round fills
// it in, so the contrast between directions is halved in magnitudes (the zenith keeps its value).
const NIGHTSKY_ECL_DIR_GAMMA = 0.5;
function _nightSkyEclRatioAt(e, v) {
  return e ? Math.pow(_nightSkyEclSkyAt(e, v) / e.sky, NIGHTSKY_ECL_DIR_GAMMA) : 1;
}
let _nsEclCache = { key: null, e: null };
function _nightSkySolarEclipse() {
  const key = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, LAT, hemisphere, LONG, lonHemisphere].join('|');
  if (_nsEclCache.key === key) return _nsEclCache.e;
  let e = null;
  const sun = _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const moon = _moonAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const rs = _skySunSemiDiamDeg(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT), rm = _moonSemiDiamDeg(moon);
  const a = _skyDomeUnitVec(sun.az, sun.el), b = _skyDomeUnitVec(moon.az, moon.el);
  const d = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(a, b)))) * 180 / Math.PI;
  if (d < rs + rm && sun.el > -2) {
    const O = _nightSkyDiscOverlap(d, rs, rm);
    const total = rm >= rs && d <= rm - rs, annular = rm < rs && d <= rs - rm;
    const w = rm >= rs ? d - (rm - rs) : Infinity;
    const T = rm >= rs ? Math.max(0, Math.min(1, 1 - w / (NIGHTSKY_ECL_RAMP * rs))) : 0;
    const U = total ? 0 : 1 - O;
    // the uncovered share at a point D (km, horizon frame) from here
    const dm = moon.dist - 6378.14 * Math.sin(moon.el * Math.PI / 180);
    const uAt = (D) => {
      const mx = b[0] * dm - D[0], my = b[1] * dm - D[1], mz = b[2] * dm - D[2], ml = Math.hypot(mx, my, mz);
      const dd = Math.acos(Math.max(-1, Math.min(1, (a[0] * mx + a[1] * my + a[2] * mz) / ml))) * 180 / Math.PI;
      return rm >= rs && dd <= rm - rs ? 0 : 1 - _nightSkyDiscOverlap(dd, rs, rm);
    };
    const los = _nightSkyEclLos(), A = NIGHTSKY_ECL_AZ, grid = new Float32Array(NIGHTSKY_ECL_EL.length * A);
    for (let ie = 0; ie < NIGHTSKY_ECL_EL.length; ie++) {
      for (let ia = 0; ia < A; ia++) {
        const v = _skyDomeUnitVec(ia * 360 / A, NIGHTSKY_ECL_EL[ie]);
        let sum = 0;
        for (const l of los[ie]) sum += uAt([l * v[0], l * v[1], l * v[2]]);
        grid[ie * A + ia] = Math.max(NIGHTSKY_ECL_SKY_FLOOR, sum / los[ie].length);
      }
    }
    e = { O, U, d, rs, rm, total, annular, w, T, sky: grid[(NIGHTSKY_ECL_EL.length - 1) * A], grid, sun, moon };
  }
  _nsEclCache = { key, e };
  return e;
}
// The table itself, for any Sun altitude h (°).
function _nightSkyTwilightTableLM(h) {
  const C = NIGHTSKY_ATM_CURVE;
  if (h >= C[0][0]) return C[0][1];
  for (let i = 1; i < C.length; i++) {
    if (h >= C[i][0]) {
      const t = (C[i - 1][0] - h) / (C[i - 1][0] - C[i][0]);
      return C[i - 1][1] + t * (C[i][1] - C[i - 1][1]);
    }
  }
  return C[C.length - 1][1];
}
// The stars' limit in the twilight for the Sun's altitude h (°); also the Sky Dome's (render-skyglow.js).
// Schaefer's relation (_nsLMFromB) holds for a night sky; in a bright twilight it holds the stars back
// too long (2.5 at −6° in the table, −0.7 from the measured sky), so the larger of the table and the
// measured sky (_nightSkyTwilightB, without artificial light) counts: the table up to ~11.5°, the
// measured sky from there, a dark night (6.5) at ~17° (_nightSkyTwilightNaturalLM). The site's
// artificial light (zenith) is then added to that sky as light; a dark night keeps its own limit.
function _nightSkyTwilightNaturalLM(h) {
  return Math.max(_nightSkyTwilightTableLM(h), _nsLMFromB(_nightSkyTwilightB(h, false)));
}
function _nightSkyTwilightLM(h) {
  let lm = _nightSkyTwilightNaturalLM(h);
  const art = _nightSkyArtificialNL();
  if (art > 0) lm = _nsLMFromB(_nsBFromNL(_nsNLFromB(_nsBFromLM(lm)) + art));   // the natural sky uncapped (a night of 22.0)
  return lm;   // a dark night too: its class's (Schaefer: class 1 6.60, 2 6.53, 3 6.37, 4 6.04)
}
// Artificial light in direction (az, el) (°) over the zenith's: with the sky's class from the light
// pollution map, where the towns round the Location are (lp-dir.js _lpDirFactor: brighter toward
// them, low over the far ones); otherwise (a class set by hand, Bortle off, no table yet) the same
// in every direction, brighter toward the horizon as over a town, 1 at the zenith, 3 at the horizon.
// The towns' table only with Display's "Glow toward towns" on (_nightSkyBortle.dir).
// s: _nightSkyAtmState() (its artMap), or left out.
function _nightSkyArtDir(az, el, s) {
  const map = s ? s.artMap : _nightSkyBortle.dir && _nightSkySkySQM().source === 'map';
  const f = map && typeof _lpDirFactor === 'function' ? _lpDirFactor(az, el) : null;
  if (f !== null) return f;
  const x = 1 - Math.max(0, Math.min(90, el)) / 90;
  return 1 + 2 * x * x * x;
}
// The sky's limit (the Milky Way's levels, the readout beside the slider).
function _nightSkySkyLimit() {
  if (_nightSkyFieldLimit !== null) return _nightSkyFieldLimit;   // Equipment's field: the slider alone
  return Math.min(_nightSkySliderLimit(), _nightSkyAtmLimit());
}
// The cut for stars, planets and deep sky objects before their position is known: the slider's
// limit as set, the twilight's NIGHTSKY_ATM_FADE fainter (moonlight only lowers it further, per
// object in _nightSkyVisFactor).
function _nightSkyMagLimit() {
  if (_nightSkyFieldLimit !== null) return _nightSkyFieldLimit;
  return Math.min(_nightSkySliderLimit(), _nightSkyAtmLimit() + NIGHTSKY_ATM_FADE);
}
function _nightSkyMagVisible(mag) {
  return !(mag > _nightSkyMagLimit());   // an unknown magnitude passes
}
// Moonlight (Real world on): the sky brightness the Moon adds in each direction, after Krisciunas &
// Schaefer (1991, PASP 103, 1033), summed with the twilight sky and turned into a limiting magnitude
// for that direction, so the sky is emptiest around the Moon and darkest opposite it.
//   Moon's magnitude  m = −12.73 + 0.026|α| + 4·10⁻⁹α⁴ (α phase angle, °); I* = 10^(−0.4(m + 16.57))
//   scattering        f(ρ) = [10^5.36·(1.06 + cos²ρ) + 10^(6.15 − ρ/40)]·(1 + ρc²/ρ²), ρc = 5.74°:
//                     K&S give the bracket for ρ > 10° and 6.2·10⁷/ρ² close to the Moon, which at
//                     10° is only half the bracket (a step) and changes the slope abruptly (seen as
//                     a ring); the product follows the bracket far out and 6.2·10⁷/ρ² near the
//                     Moon (ρc² = 6.2·10⁷ / the bracket at 0°), smooth all the way
//   airmass           X(Z) = (1 − 0.96 sin²Z)^−½
//   brightness (nL)   B = f(ρ)·I*·10^(−0.4·k·X_KY(Zmoon))·(1 − 10^(−0.4·k·X(Z)))
// with ρ the angle between the Moon and the direction, Z its zenith distance and k the V-band
// extinction (NIGHTSKY_EXTINCTION_K = 0.2 mag per airmass, between a mountain site's 0.17 and a
// lowland's 0.25-0.3). The twilight limit (above) is turned back into a sky brightness and back
// again with Schaefer's (1990) relation LM = 7.93 − 5·log₁₀(10^(4.316 − b/5) + 1), b in mag/arcsec²
// (a moonless night, LM 6.5, is b = 21.7). A lunar eclipse dims the Moon (_nightSkyMoonEclipseLight).
// The Moon's own light is dimmed with the Kasten & Young airmass X_KY (_nightSkyAirmass, below), not
// K&S's X: theirs is 5 at the horizon, so the Moon lit the sky at half its overhead strength the
// moment it rose. X_KY is 38 there and the moonlight grows gradually as the Moon climbs: of its
// strength overhead 0.1% at 0°, 3% at 2°, 18% at 5°, 43% at 10°, 70% at 20°; from ~40° up the two agree.
const NIGHTSKY_EXTINCTION_K = 0.2;
const _nsNLFromB = (b) => 34.08 * Math.exp(20.7233 - 0.92104 * b);
const _nsBFromNL = (nl) => (20.7233 - Math.log(nl / 34.08)) / 0.92104;
const _nsLMFromB = (b) => 7.93 - 5 * Math.log10(Math.pow(10, 4.316 - b / 5) + 1);
const _nsBFromLM = (lm) => 5 * (4.316 - Math.log10(Math.pow(10, (7.93 - lm) / 5) - 1));
const _nsAirmass = (cosZ) => 1 / Math.sqrt(1 - 0.96 * (1 - cosZ * cosZ));

// The twilight sky's brightness at the zenith (V, mag/arcsec²) from the Sun's true altitude h (°), as
// measured, summed as light (nL) from three parts:
//  1. sunlight scattered in the twilight, by the Sun's depression d = -h (_nightSkyTwilightScatterB):
//     - at sunset 8.66, the level the daylit sky is held at (render-skyglow.js scales it up by day);
//     - to 3° slowly (9.50), then to 5° at the ING's measured 1.17 mag per degree: La Palma, INT WFC
//       2010-2011, log10 B = A − 0.103·T for 10 to 35 min after sunset, 0.258 mag/arcsec² per minute
//       (www.ing.iac.es/astronomy/observing/conditions/skybr/twilight.html);
//     - 5° to 14°: Patat, Ugolnikov & Postylyakov 2006 (A&A 455, 385; ESO Paranal), Table 1, V band,
//       b = 11.84 + 1.518·(d − 5) − 0.057·(d − 5)², with Paranal's own night sky taken out (21.6,
//       assumed: the paper gives no V value, its effect is only near 12° to 14°);
//     - past 14° on at 1.0 mag per degree;
//     - Paranal is at 2,600 m; a lowland site's twilight is about 30 % brighter (Patat), −0.28 mag,
//       coming in from 3° to 5°;
//  2. the natural night sky of an untouched site, NIGHTSKY_NIGHT_B;
//  3. artificial light (light pollution) at the Location, _nightSkyArtificialNL: from the sky quality
//     of the site (_nightSkySiteSQM: the light pollution map once there is one, else the Bortle class
//     set in Display). artificial = false leaves it out.
// With the Sun up the value stays at sunset's (the daylight sky is render-skyglow.js's).
const NIGHTSKY_NIGHT_B = 22.0, NIGHTSKY_PARANAL_NIGHT_B = 21.6, NIGHTSKY_LOWLAND_DB = -0.28;
// Sky quality by Bortle's scale (Bortle 2001) with the SQM ranges of the classes as
// lightpollutionmap.info gives them (class 1 21.99 to 21.89 ... class 9 below 17.80): the night
// sky's zenith brightness of each class (mag/arcsec², the middle of its range; class 9 17.5), and the
// brightness from which a measured sky (the map's) belongs to class 1..8, darker first; below the
// last, class 9.
const NIGHTSKY_BORTLE_SQM = [21.94, 21.79, 21.47, 20.87, 20.0, 19.22, 18.66, 18.09, 17.5];
const NIGHTSKY_BORTLE_EDGE = [21.89, 21.69, 21.25, 20.49, 19.50, 18.94, 18.38, 17.80];
const NIGHTSKY_BORTLE_NAMES = ['Excellent dark-sky site', 'Typical truly dark site', 'Rural sky', 'Rural/suburban transition',
  'Suburban sky', 'Bright suburban sky', 'Suburban/urban transition', 'City sky', 'Inner-city sky'];
function _nightSkyBortleToSQM(c) {
  return NIGHTSKY_BORTLE_SQM[Math.max(1, Math.min(9, Math.round(c))) - 1];
}
function _nightSkySQMToBortle(sqm) {
  const i = NIGHTSKY_BORTLE_EDGE.findIndex(e => sqm >= e);
  return i < 0 ? 9 : i + 1;
}
// The site's sky quality: the light pollution map's (_nightSkyMapSQM, null until there is one) unless
// the class was set by hand at this Location (overrideAt, the Location's key then); else the class
// set by hand (manual, 3 by default; Display, Real world). on: the Bortle scale's checkbox; off
// (the default) the sky is that of class NIGHTSKY_BORTLE_OFF_CLS (3, a rural sky) whatever the
// map or the class says, the same sky, colour and Milky Way as the scale on at that class
// (_nightSkySkySQM); only the Mag ≤ slider differs, 6 instead of 6+ (_nightSkyBortleEnable).
const _nightSkyBortle = { manual: 3, overrideAt: null, on: false, dir: false };   // dir: Glow toward towns
const NIGHTSKY_BORTLE_OFF_CLS = 3;
// The light pollution map (lp-lookup.js) at the Location; null off its area or while its tile comes in
function _nightSkyMapSQM() {
  return typeof _lpSQMAt === 'function' ? _lpSQMAt(hemisphere * LAT, lonHemisphere * LONG) : null;
}
// What of the site's sky quality the drawing depends on: its brightness, or 'off'
function _nightSkyBortleKey() {   // with the directional table's version (lp-dir.js): the sky follows a new one
  return _nightSkyBortle.on ? _nightSkySiteSQM().sqm + '|' + (_nightSkyBortle.dir ? 'dir' + (typeof _lpDir !== 'undefined' ? _lpDir.ver : 0) : 'even') : 'off';
}
function _nightSkyLocKey() {
  return [LAT, hemisphere, LONG, lonHemisphere].join('|');
}
function _nightSkySiteSQM() {
  const map = _nightSkyMapSQM();
  if (typeof map === 'number' && Number.isFinite(map) && _nightSkyBortle.overrideAt !== _nightSkyLocKey())
    return { sqm: map, cls: _nightSkySQMToBortle(map), source: 'map' };
  const cls = _nightSkyBortle.manual;
  return { sqm: _nightSkyBortleToSQM(cls), cls, source: 'manual' };
}
// The sky Real world shows: the site's with the Bortle scale on, else class NIGHTSKY_BORTLE_OFF_CLS's
function _nightSkySkySQM() {
  if (_nightSkyBortle.on) return _nightSkySiteSQM();
  const cls = NIGHTSKY_BORTLE_OFF_CLS;
  return { sqm: _nightSkyBortleToSQM(cls), cls, source: 'default' };
}
// The sky's artificial light at the zenith (nL): its night sky less the untouched one
function _nightSkyArtificialNL() {
  return Math.max(0, _nsNLFromB(Math.min(_nightSkySkySQM().sqm, NIGHTSKY_NIGHT_B)) - _nsNLFromB(NIGHTSKY_NIGHT_B));
}
function _nightSkyTwilightScatterB(d) {
  const patat = (x) => 11.84 + 1.518 * (x - 5) - 0.057 * (x - 5) * (x - 5);
  const noNight = (x) => _nsBFromNL(_nsNLFromB(patat(x)) - _nsNLFromB(NIGHTSKY_PARANAL_NIGHT_B));
  let b;
  if (d <= 0) b = 8.66;
  else if (d <= 3) b = 8.66 + (9.50 - 8.66) * d / 3;
  else if (d <= 5) b = 9.50 + (11.84 - 9.50) * (d - 3) / 2;
  else if (d <= 14) b = noNight(d);
  else b = noNight(14) + (d - 14);
  return b + NIGHTSKY_LOWLAND_DB * Math.max(0, Math.min(1, (d - 3) / 2));
}
function _nightSkyTwilightB(h, artificial = true) {
  const nl = _nsNLFromB(_nightSkyTwilightScatterB(-h)) + _nsNLFromB(NIGHTSKY_NIGHT_B) + (artificial ? _nightSkyArtificialNL() : 0);
  return _nsBFromNL(nl);
}
// A lunar eclipse dims the moonlight: the share of full light the Moon's disc still gets, averaged
// over the disc (NIGHTSKY_ECL_SAMPLES points spread evenly by area). The Earth's shadow from
// _moonShadow (render-moon.js, Danjon's radii as in NASA's predictions), seen from here. A point
// between the umbra's and the penumbra's edge sees the part of the Sun's disc left past the Earth's
// limb, a circular segment whose height runs from 0 at the umbra's edge to the full disc at the
// penumbra's (the same law as the Globe's eclipse, render-nightsky-globe.js); inside the umbra only
// the light bent by the Earth's atmosphere is left, NIGHTSKY_ECL_UMBRA = 3·10⁻⁵ of full light, the
// Moon about 11 mag fainter, as it is in a typical totality (Danjon L 2-3). 1 outside any eclipse.
const NIGHTSKY_ECL_UMBRA = 3e-5;
const NIGHTSKY_ECL_SAMPLES = (() => {   // unit-disc points: the centre and rings of equal area
  const pts = [[0, 0]];
  for (let r = 1; r <= 4; r++) {
    const n = 6 * r, rad = r / 4.5;
    for (let k = 0; k < n; k++) pts.push([rad * Math.cos(2 * Math.PI * k / n), rad * Math.sin(2 * Math.PI * k / n)]);
  }
  return pts;
})();
function _nightSkyMoonEclipseLight(m) {
  const sh = _moonShadow(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, m);
  const semi = _moonSemiDiamDeg(m);
  const mv = _skyDomeUnitVec(m.az, m.el), cv = _skyDomeUnitVec(sh.az, sh.el);
  const sep = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(mv, cv)))) * 180 / Math.PI;
  if (sep >= sh.penumbraDeg + semi) return 1;
  let sum = 0;
  for (const [x, y] of NIGHTSKY_ECL_SAMPLES) {
    // the sample's distance from the shadow axis, on the line from the Moon's centre to it
    const d = Math.hypot(sep - x * semi, y * semi);
    if (d >= sh.penumbraDeg) { sum += 1; continue; }
    if (d <= sh.umbraDeg) { sum += NIGHTSKY_ECL_UMBRA; continue; }
    const h = 2 * (d - sh.umbraDeg) / (sh.penumbraDeg - sh.umbraDeg);   // segment height, Sun radii
    const seg = (Math.acos(1 - h) - (1 - h) * Math.sqrt(Math.max(0, 2 * h - h * h))) / Math.PI;
    sum += Math.max(NIGHTSKY_ECL_UMBRA, seg);
  }
  return sum / NIGHTSKY_ECL_SAMPLES.length;
}
// Per redraw: the twilight limit, its sky brightness and, with the Moon above the horizon, its
// direction (horizon frame, _skyDomeUnitVec) and the factor I*·10^(−0.4·k·X(Zmoon)), times the
// share of light a lunar eclipse leaves (_nightSkyMoonEclipseLight).
let _nsAtmCache = { key: null, s: null };
function _nightSkyAtmState() {
  if (!nightSkyAtmosphereOn || !_nightSkyMagControlsOn()) return null;
  if (_nightSkyBortle.on && _nightSkyBortle.dir && typeof _lpDirSite === 'function' && _nightSkySkySQM().source === 'map') _lpDirSite();   // the site's directional table first: its version is in the key
  const key = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, LAT, hemisphere, LONG, lonHemisphere, _nightSkyBortleKey()].join('|');
  if (_nsAtmCache.key === key) return _nsAtmCache.s;
  const twiLM = _nightSkyAtmLimit();
  const sun = _nightSkySunAzElTrue(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const ecl = _nightSkySolarEclipse();
  // twiNL: the natural sky as the stars see it (from their limit without artificial light); skyNL:
  // the natural sky's own brightness, for its colour (_nightSkyTwilightB; a solar eclipse dims both
  // by the zenith's factor), of which nightNL is the night sky's own light (airglow,
  // NIGHTSKY_NIGHT_B), brighter only toward the horizon, not toward the Sun (render-skyglow.js);
  // artNL: the site's artificial light at the zenith, added per direction (_nightSkyArtDir) to both;
  // twiEx: the twilight's share of twiNL (above the night sky's own light), spread over the sky by
  // the colour's direction factor relative to the zenith's, twiZen (_nightSkyAtmLimitAt; 0 in a
  // solar eclipse, whose own directions take over)
  const natLM = _nightSkyTwilightNaturalLM(sun.el), eclF = ecl ? ecl.sky : 1;
  const twiNL = _nsNLFromB(_nsBFromLM(natLM)) * eclF, nightNL = _nsNLFromB(NIGHTSKY_NIGHT_B) * eclF;
  const twiEx = ecl ? 0 : Math.max(0, twiNL - nightNL);
  const s = { twiLM, twiNL, moon: null,
    skyNL: _nsNLFromB(_nightSkyTwilightB(sun.el, false)) * eclF, nightNL,
    artNL: _nightSkyArtificialNL(), artMap: _nightSkyBortle.dir && _nightSkySkySQM().source === 'map',   // artMap: the directional table applies
    twiEx: twiEx > 0.01 * nightNL ? twiEx : 0, twiZen: _glowDirFactor(90 - sun.el, 90, sun.el),
    sun: { v: _skyDomeUnitVec(sun.az, sun.el), el: sun.el },   // the Sun for the sky's colour (render-skyglow.js)
    ecl };                                                      // a solar eclipse going on, or null
  const m = _moonAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  if (m.el > 0) {
    const alpha = Math.abs(_moonPhase(_moonJDE(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT)).i);
    const mag = -12.73 + 0.026 * alpha + 4e-9 * Math.pow(alpha, 4);
    const v = _skyDomeUnitVec(m.az, m.el);
    const ecl = _nightSkyMoonEclipseLight(m);
    s.moon = { v, ecl, c: ecl * Math.pow(10, -0.4 * (mag + 16.57)) * Math.pow(10, -0.4 * NIGHTSKY_EXTINCTION_K * _nightSkyAirmass(m.el)) };
  }
  _nsAtmCache = { key, s };
  return s;
}
// Limiting magnitude of the sky in direction v (horizon frame unit vector, above the horizon):
// twilight, moonlight and the sky's class together; Infinity with Real world off.
// The sky brightness the Moon adds in direction v (nL, 0 with the Moon down); s = _nightSkyAtmState().
// rhoMin: the angle from the Moon is taken as at least this (°); the sky's colour grid passes its
// glow core's radius, the core itself is drawn as a gradient (render-skyglow.js).
const _NS_RHOC2 = 6.2e7 / (Math.pow(10, 5.36) * 2.06 + Math.pow(10, 6.15));   // ρc², °²
function _nightSkyMoonNLAt(v, s, rhoMin) {
  if (!s.moon) return 0;
  const cosRho = Math.max(-1, Math.min(1, v[0] * s.moon.v[0] + v[1] * s.moon.v[1] + v[2] * s.moon.v[2]));
  const rho = Math.max(rhoMin || 0.25, Math.acos(cosRho) * 180 / Math.PI);
  const c = Math.cos(rho * Math.PI / 180);
  const f = (Math.pow(10, 5.36) * (1.06 + c * c) + Math.pow(10, 6.15 - rho / 40)) * (1 + _NS_RHOC2 / (rho * rho));
  return f * s.moon.c * (1 - Math.pow(10, -0.4 * NIGHTSKY_EXTINCTION_K * _nsAirmass(Math.max(0, v[2]))));
}
// Without the Moon, an eclipse or twilight the limit depends on the artificial light's direction
// alone: taken from a table made once per sky state (s.dirLim) by 0.5° of altitude and, with the
// directional table (lp-dir.js), by 5° of azimuth (72 columns; else one), bilinearly, instead of
// per star (about ten times faster; within 0.001 mag of the direct value on the even factor).
// The table is also kept across sky states with the same inputs (a dark night under Play changes the
// moment every frame, not the sky): _nsDirLimCache.
let _nsDirLimCache = { key: null, t: null, nAz: 1 };
function _nightSkyAtmLimitByDir(s, az, el) {
  if (!s.dirLim) {
    const G = s.artMap && typeof _lpDirGrid === 'function' ? _lpDirGrid() : null, nAz = G ? 72 : 1;
    const ck = [s.twiNL, s.artNL, s.twiLM, G ? _lpDir.ver : 'even'].join('|');
    if (_nsDirLimCache.key === ck) { s.dirLim = _nsDirLimCache.t; s.dirLimAz = _nsDirLimCache.nAz; }
  }
  if (!s.dirLim) {
    const G = s.artMap && typeof _lpDirGrid === 'function' ? _lpDirGrid() : null, nAz = G ? 72 : 1, t = new Float64Array(nAz * 182);
    const lm = (f) => Math.min(_nsLMFromB(_nsBFromNL(s.twiNL + s.artNL * f)), s.twiLM);
    if (!G) for (let i = 0; i < 182; i++) t[i] = lm(_nightSkyArtDir(0, Math.min(90, i * 0.5), s));
    else {   // the limit by the factor alone in this state: 1024 conversions on a log scale, interpolated (within 0.001 mag)
      let lo = Infinity, hi = 0; for (let k = 0; k < G.length; k++) { if (G[k] < lo) lo = G[k]; if (G[k] > hi) hi = G[k]; }
      lo = Math.max(1e-6, lo); hi = Math.max(hi, lo * 1.0001);
      const N = 1024, L0 = Math.log(lo), dL = (Math.log(hi) - L0) / (N - 1), tab = new Float64Array(N);
      for (let k = 0; k < N; k++) tab[k] = lm(Math.exp(L0 + k * dL));
      for (let k = 0; k < G.length; k++) {
        const x = (Math.log(Math.max(lo, G[k])) - L0) / dL, j = Math.min(N - 2, Math.floor(x)), f = x - j;
        t[k] = tab[j] + f * (tab[j + 1] - tab[j]);
      }
    }
    s.dirLim = t; s.dirLimAz = nAz;
    _nsDirLimCache = { key: [s.twiNL, s.artNL, s.twiLM, G ? _lpDir.ver : 'even'].join('|'), t, nAz };
  }
  const x = Math.max(0, Math.min(90, el)) * 2, i = Math.min(180, Math.floor(x)), f = x - i, t = s.dirLim;
  if (s.dirLimAz === 1) return t[i] + f * (t[i + 1] - t[i]);
  const y = ((az % 360) + 360) % 360 / 5, a0 = Math.floor(y) % 72, a1 = (a0 + 1) % 72, g = y - Math.floor(y);
  const lo = t[a0 * 182 + i] * (1 - g) + t[a1 * 182 + i] * g, hi = t[a0 * 182 + i + 1] * (1 - g) + t[a1 * 182 + i + 1] * g;
  return lo + f * (hi - lo);
}
// The azimuth (°) of a horizon-frame direction (inverse of _skyDomeUnitVec)
function _nightSkyAzOf(v) { return (Math.atan2(v[0], v[1]) * 180 / Math.PI + 360) % 360; }
function _nightSkyAtmLimitAt(v) {
  if (_nightSkyFieldLimit !== null) return Infinity;   // Equipment's field: the slider alone
  const s = _nightSkyAtmState();
  if (!s) return Infinity;
  if (!s.moon && !s.ecl && !s.artNL && !s.twiEx) return s.twiLM;
  if (!s.moon && !s.ecl && !s.twiEx) return _nightSkyAtmLimitByDir(s, _nightSkyAzOf(v), Math.asin(Math.max(-1, Math.min(1, v[2]))) * 180 / Math.PI);
  // the twilight brighter toward the Sun and the horizon, as the sky's colour (_glowDirFactor,
  // render-skyglow.js), the same at the zenith; a solar eclipse: the twilight sky as bright as this
  // direction's air is lit (_nightSkyEclSkyAt); the site's artificial light brighter toward the horizon
  const el = Math.asin(Math.max(-1, Math.min(1, v[2]))) * 180 / Math.PI;
  let twi = s.twiNL * _nightSkyEclRatioAt(s.ecl, v);
  if (s.twiEx) {
    const psi = Math.acos(Math.max(-1, Math.min(1, v[0] * s.sun.v[0] + v[1] * s.sun.v[1] + v[2] * s.sun.v[2]))) * 180 / Math.PI;
    twi += s.twiEx * (_glowDirFactor(psi, Math.max(0, el), s.sun.el) / s.twiZen - 1);
  }
  const lm = _nsLMFromB(_nsBFromNL(twi + s.artNL * _nightSkyArtDir(_nightSkyAzOf(v), el, s) + _nightSkyMoonNLAt(v, s)));
  return s.ecl ? lm : Math.min(lm, s.twiLM);
}
// Extinction near the horizon (Real world on): an object at apparent altitude el (°) dims by
// k·(X − 1) mag, X the airmass after Kasten & Young (1989), X = 1/(cos Z + 0.50572·(96.07995 − Z)^−1.6364),
// which holds down to the horizon (38 there) where the plain 1/cos Z does not. Relative to the zenith,
// so the twilight curve and the moonlight model, both set for the zenith, keep their meaning. With
// k = 0.2: 0.1 mag at 45°, 0.9 at 10°, 1.9 at 5°, 3.7 at 2°, 7.4 at the horizon.
function _nightSkyAtmOn() {
  return nightSkyAtmosphereOn && _nightSkyMagControlsOn();
}
function _nightSkyAirmass(el) {
  const z = 90 - Math.max(0, Math.min(90, el));
  return 1 / (Math.cos(z * Math.PI / 180) + 0.50572 * Math.pow(96.07995 - z, -1.6364));
}
function _nightSkyExtinctionMag(el) {
  return _nightSkyAtmOn() ? NIGHTSKY_EXTINCTION_K * (_nightSkyAirmass(el) - 1) : 0;
}
// Opacity factor 0..1 for an object of magnitude mag at (az, el): 0 past "Mag ≤", by the
// atmosphere 1 down to the sky's limit there and falling to 0 over the next NIGHTSKY_ATM_FADE, so
// stars come out gradually as the Sun sinks or the Moon sets rather than popping in.
// mag is the magnitude as seen, extinction included. With Real world on even a dark night has a
// limit, its sky class's (_nightSkyTwilightLM), so a star dimmed near the horizon past it goes too;
// at 6+ the stars and deep sky objects shown are just what the eye sees there. Deep sky objects
// (baseMag, their catalogue magnitude; unused) follow the same limit as the stars: by their
// magnitude for the whole object, so the rule is generous for a nebula.
function _nightSkyVisFactor(mag, az, el, baseMag) {
  return _nightSkyVisWith(_nightSkyVisPrep(), mag, az, el);
}
// The same for a whole pass of stars: the slider and the sky's state read once (_nightSkyVisPrep;
// each read alone costs more than the rest), and on a night with the limit by altitude alone
// (_nightSkyAtmLimitByDir) no direction vector either. In Equipment's field the slider alone.
function _nightSkyVisPrep() {
  const s = _nightSkyFieldLimit !== null ? null : _nightSkyAtmState();
  return { slider: _nightSkySliderLimit(), s, byEl: !!s && !s.moon && !s.ecl && !s.twiEx && !!s.artNL };
}
function _nightSkyVisWith(q, mag, az, el) {
  if (mag > q.slider) return 0;
  if (!q.s) return 1;
  const L = q.byEl ? _nightSkyAtmLimitByDir(q.s, az, el) : _nightSkyAtmLimitAt(_skyDomeUnitVec(az, el));
  if (!(mag > L)) return 1;
  return Math.max(0, 1 - (mag - L) / NIGHTSKY_ATM_FADE);
}
// Display star size (#nightSkyStarScale, small / medium / large). Every step keeps the original size
// law, 3.2 − 0.5·mag clamped to 0.6..4 px, and multiplies it by f, so a bright star stays as many
// times larger than a faint one as before. Small is the original look (opacity 1 − mag/7, at least
// 0.35). Medium and large lift the faint stars to a6 at mag 6 but keep a steep rise to full white at
// mag 1 and brighter (a6 + (1 − a6)·t^1.5, t = (6 − mag)/5), so the bright stars stand out and the
// sky never turns one even grey. Planets grow by the same factor (render-planets.js). The bright end
// is capped below (NIGHTSKY_STAR_CAP_PX).
const NIGHTSKY_STAR_ALPHA_GAMMA = 1.5;
const NIGHTSKY_STAR_SCALES = [
  { f: 1.0, a6: null },
  { f: 1.2, a6: 0.4 },
  { f: 1.4, a6: 0.55 },
];
let nightSkyStarScale = 0;   // small, the original
function _nightSkyStarScaleNow() {
  return NIGHTSKY_STAR_SCALES[_nightSkyMagControlsOn() ? nightSkyStarScale : 0];
}
// Planetarium zoom enlarges the stars too, more slowly than the sky (zoom^0.35: 1.27 at 2x, 1.62 at
// 4x, 2.38 at 12x; never below 1 when zoomed out), under a cap that grows with it from 5.5 px on the
// whole sky to 8 px, so a zoomed field shows even the faint stars while Sirius stays a point.
const NIGHTSKY_STAR_ZOOM_EXP = 0.35, NIGHTSKY_STAR_CAP_PX = 5.5, NIGHTSKY_STAR_CAP_MAX_PX = 8;
function _nightSkyStarZoomGain() {
  if (nightSkySubmode !== 'planetarium' || !_nightSkyMagControlsOn()) return 1;
  return Math.pow(Math.max(1, _nightSkyPlanet3D.zoom), NIGHTSKY_STAR_ZOOM_EXP);
}
function _nightSkyStarSize(mag) {
  const g = _nightSkyStarZoomGain();
  const r = _nightSkyStarScaleNow().f * g * Math.max(0.6, Math.min(4, 3.2 - mag * 0.5));
  return Math.min(r, Math.min(NIGHTSKY_STAR_CAP_MAX_PX, NIGHTSKY_STAR_CAP_PX * g));
}
function _nightSkyStarAlpha(mag) {
  const S = _nightSkyStarScaleNow();
  if (S.a6 === null) return Math.max(0.35, Math.min(1, 1 - mag / 7));
  const t = Math.max(0, Math.min(1, (6 - mag) / 5));
  return S.a6 + (1 - S.a6) * Math.pow(t, NIGHTSKY_STAR_ALPHA_GAMMA);
}

function _nightSkyDrawStars(ctx, layout) {
  ctx.fillStyle = _nightSkyStarColor();
  const limit = _nightSkyMagLimit(), vq = _nightSkyVisPrep();
  const star = (mag, p) => {
    if (p.el < 0) return;
    const em = mag + _nightSkyExtinctionMag(p.el);   // dimmed near the horizon (Real world)
    const vis = _nightSkyVisWith(vq, em, p.az, p.el);
    if (!vis) return;
    const pt = _skyDomePoint(layout.cx, layout.cy, layout.R, p.az, p.el);
    const r = _nightSkyStarSize(em);
    ctx.globalAlpha = _nightSkyStarAlpha(em) * _nightSkyDeepDim(mag) * vis;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, 2 * Math.PI);
    ctx.fill();
  };
  const Y = nightSkyYear, Mo = nightSkyMonth, D = nightSkyDay, H = nightSkyHourUT;
  for (const s of _skyStars) if (!(s.mag > limit)) star(s.mag, _skyStarAzEl(s.raDeg, s.decDeg, Y, Mo, D, H));
  const deep = _nightSkyDeepForSky(), m = deep.length ? _skyJ2000HorizonMatrix() : null;   // past 6 at 6+ (Planetarium's note)
  for (const r of deep) star(r[1], _skyHorizonAzEl(m, r.v[0], r.v[1], r.v[2]));
  ctx.globalAlpha = 1;
}

// A first attempt at "don't break constellation lines at the horizon" clamped each below-horizon
// point's ELEVATION to 0 while keeping its own raw azimuth, then drew straight to that point - this
// was wrong: a below-horizon point's own azimuth has nothing to do with where the actual line
// between it and its (possibly far-away-in-azimuth) visible neighbour crosses the horizon, so the
// clamped point could land anywhere around the rim, producing lines that visibly went to "random"
// places instead of a sensible truncation of the real shape (confirmed by the user's own report).
//
// Second attempt: TRUE unclamped projection + a horizon-circle canvas clip (_skyDomePoint's own
// radius formula happily extends past R for negative elevation - nothing stops it) - correct for
// segments near the horizon, but STILL produced a real, visible "line across the whole sky" artifact
// (same colour as constellation lines, confirmed by the user directly on this exact build) for
// constellations deep in the southern sky, invisible from this project's default mid-northern
// latitude - see _nightSkyStrokePartlyVisibleRun's own comment for the root cause (azimuth
// instability near the NADIR, the same class of singularity as the already-fixed LAT===90 case, just
// triggered by a POINT's elevation instead of the observer's latitude) and how connecting two
// BOTH-invisible points is what actually causes the spurious chord. Now uses that shared helper -
// same technique as the Equatorial grid's own fix just above, so the two stay consistent.
function _nightSkyDrawConstellations(ctx, layout, drawLines, drawNames) {
  ctx.strokeStyle = 'rgba(120,160,220,0.55)';
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(160,190,230,0.85)';
  ctx.font = '10px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (drawLines) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(layout.cx, layout.cy, layout.R, 0, 2 * Math.PI);
    ctx.clip();
    for (const c of _skyConstellations) {
      for (const line of c.lines) {
        const pts = line.map(([ra, dec]) => _skyStarAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT));
        _nightSkyStrokePartlyVisibleRun(ctx, layout, pts);
      }
    }
    ctx.restore();
  }

  if (drawNames) {
    for (const c of _skyConstellations) {
      let sumX = 0, sumY = 0, nVisible = 0;
      for (const line of c.lines) {
        for (const [ra, dec] of line) {
          const p = _skyStarAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
          if (p.el < 0) continue;   // name centroid only from genuinely-visible points
          const pt = _skyDomePoint(layout.cx, layout.cy, layout.R, p.az, p.el);
          sumX += pt.x; sumY += pt.y; nVisible++;
        }
      }
      if (nVisible > 0) ctx.fillText(c.id, sumX / nVisible, sumY / nVisible);
    }
  }
}

// ─── The Sun ────────────────────────────────────────────────────────────────────────────────────
// Off by default (like the Equatorial grid) - "Sun" (#chkNightSkySun) shows the Sun's own real
// position, same disc styling as the Analyzer's own animated Sun marker (render-2d.js: glow +
// solid #e8a020 dot with a thin black outline) so it reads as "the same Sun" across the app rather
// than a new symbol. "Sun's path" (#btnNightSkySunPath) is a sub-option of that, same show/hide-by-
// parent-state pattern as the main Display section's own Analemma switch (chkSunArc/btnAnalemma) -
// draws the Sun's track across its current pass (rise to set), black outline + green fill,
// same exact style/colours as the Analyzer's own "Custom date" path (render-2d.js) so this reads as
// the same kind of curve, not a new convention.
let showNightSkySunPath = false;
function _nightSkyUpdateSunSubrow() {
  const row = document.getElementById('nightSkySunSubrow');
  if (row) row.style.display = document.getElementById('chkNightSkySun').checked ? 'flex' : 'none';
}
_nightSkyUpdateSunSubrow();
document.getElementById('chkNightSkySun').addEventListener('change', () => {
  _nightSkyUpdateSunSubrow();
  if (nightSkyActive) drawNightSky();
});
document.getElementById('btnNightSkySunPath').addEventListener('click', () => {
  showNightSkySunPath = !showNightSkySunPath;
  const btn = document.getElementById('btnNightSkySunPath');
  btn.classList.toggle('on', showNightSkySunPath);
  btn.setAttribute('aria-checked', String(showNightSkySunPath));
  if (nightSkyActive) drawNightSky();
});

// Disc radius: a small fixed symbol in Sky Map, the true angular size in Planetarium (both rules
// shared with the Moon - _nightSkyBodyMinR/_nightSkyPlanetDiscRadiusPx, render-moon.js, loaded
// first). The glow scales with the disc, so at high zoom it doesn't hide how the Moon actually
// overlaps the Sun. The Solargraph views keep their own 4.5px Sun. The glow is added to the sky
// ('lighter' compositing), as light is: amber on the dark sky, a whitening halo on the bright day
// sky of Real world, where drawn over it the amber would only turn the blue grey. On the light
// theme's white chart sky it is drawn over as before (added to white it would vanish).
const NIGHTSKY_SUN_GLOW_RATIO = 25 / 8;
// Refraction flattening of a disc of true semi-diameter semi (°) whose centre is at apparent altitude
// elApp (°): the lower limb is lifted more than the upper one, so the vertical diameter shrinks to
// (upper − lower apparent limb altitude) / (2·semi) of the horizontal, from the same refraction the
// positions use (_skyRefractionDeg, js/sky-astro.js). About 0.8 with the centre on the horizon, 0.9 at
// ~1.5°, 0.97 at ~5°, 1 high up.
function _nightSkyRefrFlattening(elApp, semi) {
  const hT = _skyTrueFromApparentEl(elApp);
  const lo = hT - semi + _skyRefractionDeg(hT - semi), hi = hT + semi + _skyRefractionDeg(hT + semi);
  return Math.max(0.5, Math.min(1, (hi - lo) / (2 * semi)));
}
// Screen angle (canvas, y down) of rising altitude at (az, el) in a view's projection.
function _nightSkyUpAngle(project, az, el) {
  const a = project(az, el), b = project(az, Math.min(89.9, el + 0.5));
  return a && b ? Math.atan2(b.y - a.y, b.x - a.x) : -Math.PI / 2;
}
// Sets ctx to draw a disc centred on (0, 0) at (x, y), squashed to flat along upAngle.
function _nightSkySquash(ctx, x, y, flat, upAngle) {
  ctx.translate(x, y);
  if (flat === undefined || flat >= 0.999) return;
  ctx.rotate(upAngle); ctx.scale(flat, 1); ctx.rotate(-upAngle);
}
// The Sun's disc at (x, y), radius r px, altitude h°. With the real-sky colour on (Real world, dark
// theme, render-skyglow.js) it is drawn as the Sun looks: a bright disc in the Sun's own light
// (warm white high, golden low, _glowSunTint) with a soft edge, its glow being the sky's aureole;
// otherwise the chart symbol, an amber dot with a black rim and a small amber glow. flat (vertical /
// horizontal, _nightSkyRefrFlattening) and upAngle (the screen direction of rising altitude) squash
// the real disc along the vertical, as refraction does near the horizon.
function _nightSkyPaintSun(ctx, x, y, r, h, flat, upAngle) {
  if (typeof _glowShown === 'function' && _glowShown()) {
    const c = _glowSunTint(h).map(Math.round);
    // the photosphere with a soft limb that stays inside the disc: full to 0.9 r, gone half a pixel
    // past r. A limb reaching past r would show round a total eclipse's Moon, only ~2-6 % larger
    // than the Sun, as a false annular ring; the glow beyond is the sky's aureole
    const R = r + 0.5;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, `rgb(${c[0]},${c[1]},${c[2]})`);
    g.addColorStop(0.9 * r / R, `rgb(${c[0]},${c[1]},${c[2]})`);
    g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    _nightSkySquash(ctx, x, y, flat, upAngle);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const glR = r * NIGHTSKY_SUN_GLOW_RATIO;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, glR);
  glow.addColorStop(0, 'rgba(232,160,32,0.60)'); glow.addColorStop(1, 'rgba(232,160,32,0)');
  if (!document.body.classList.contains('light')) ctx.globalCompositeOperation = 'lighter';   // light adds (not on the white chart sky)
  ctx.fillStyle = glow; ctx.fillRect(x - glR, y - glR, glR * 2, glR * 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e8a020'; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke();
}

// The Moon's own Display toggles, same pattern as the Sun's just above: "Moon" (#chkNightSkyMoon,
// on by default) and its "Moon's path" sub-option (#btnNightSkyMoonPath, off by default), shown only
// while Moon is on. Ephemeris and drawing live in render-moon.js.
let showNightSkyMoonPath = false;
function _nightSkyUpdateMoonSubrow() {
  const row = document.getElementById('nightSkyMoonSubrow');
  if (row) row.style.display = document.getElementById('chkNightSkyMoon').checked ? 'flex' : 'none';
}
_nightSkyUpdateMoonSubrow();
document.getElementById('chkNightSkyMoon').addEventListener('change', () => {
  _nightSkyUpdateMoonSubrow();
  if (nightSkyActive) drawNightSky();
});
// Planets (#chkNightSkyPlanets, on by default) and under it "Only naked eye"
// (#btnNightSkyFaintPlanets, on by default; off adds Uranus and Neptune), shown while Planets is on.
function _nightSkyUpdatePlanetsSubrow() {
  document.getElementById('nightSkyPlanetsSubrow').style.display = document.getElementById('chkNightSkyPlanets').checked ? 'flex' : 'none';
}
function _nightSkySetFaintPlanets(on) {   // on: Uranus and Neptune shown, the switch "Only naked eye" off
  showNightSkyFaintPlanets = on;   // render-planets.js
  const btn = document.getElementById('btnNightSkyFaintPlanets');
  btn.classList.toggle('on', !on);
  btn.setAttribute('aria-checked', String(!on));
  if (nightSkyActive) drawNightSky();
}
_nightSkyUpdatePlanetsSubrow();
document.getElementById('chkNightSkyPlanets').addEventListener('change', () => {
  _nightSkyUpdatePlanetsSubrow();
  if (nightSkyActive) drawNightSky();
});
document.getElementById('btnNightSkyFaintPlanets').addEventListener('click', () => _nightSkySetFaintPlanets(!showNightSkyFaintPlanets));
document.getElementById('btnNightSkyMoonPath').addEventListener('click', () => {
  showNightSkyMoonPath = !showNightSkyMoonPath;
  const btn = document.getElementById('btnNightSkyMoonPath');
  btn.classList.toggle('on', showNightSkyMoonPath);
  btn.setAttribute('aria-checked', String(showNightSkyMoonPath));
  if (nightSkyActive) drawNightSky();
});

const NIGHTSKY_SUN_PATH_COLOR_OUTLINE = 'rgba(0,0,0,0.85)';
const NIGHTSKY_SUN_PATH_COLOR_FILL = 'rgba(80,220,120,0.9)';
// One sample every 0.05h (~3 min) across the Sun's current pass (rise to set, _nightSkySunPassHours in
// render-moon.js) - plenty smooth for a canvas curve while
// staying cheap enough to rebuild on every redraw (drag/time-scrub), same order of sampling density
// as the Analyzer's own drawSunArc (0.25 deg in hour-angle terms, ~1 min).
const NIGHTSKY_SUN_PATH_STEP_H = 0.05;

// Sky Map (polar) sub-mode - {az,el} points feed straight into the EXISTING
// _nightSkyStrokePartlyVisibleRun (its below-horizon handling doesn't care where a point's az/el
// came from), so no new stroke plumbing is needed here at all, unlike the Planetarium sub-mode
// below (which needs the horizon-CROSSING interpolation _nightSkyBisectHorizon provides).
function _nightSkyDrawSunPath(ctx, layout) {
  const pts = [];
  for (const hourUT of _nightSkySunPassHours()) {
    pts.push(_nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, hourUT));
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(layout.cx, layout.cy, layout.R, 0, 2 * Math.PI);
  ctx.clip();
  ctx.strokeStyle = NIGHTSKY_SUN_PATH_COLOR_OUTLINE; ctx.lineWidth = 3.5;
  _nightSkyStrokePartlyVisibleRun(ctx, layout, pts);
  ctx.strokeStyle = NIGHTSKY_SUN_PATH_COLOR_FILL; ctx.lineWidth = 1.5;
  _nightSkyStrokePartlyVisibleRun(ctx, layout, pts);
  ctx.restore();
}

function _nightSkyDrawSunDisc(ctx, layout) {
  const s = _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  if (!_nightSkyDiscAboveHorizon(s.el, _skySunSemiDiamDeg(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT))) return;
  const pt = _skyDomePoint(layout.cx, layout.cy, layout.R, s.az, s.el);
  ctx.save();
  _nightSkyClipToSky(ctx, layout);
  const prS = (az, el) => _skyDomePoint(layout.cx, layout.cy, layout.R, az, el);
  _moonEclipseClipSun(ctx, prS, _nightSkyBodyMinR(), layout.R / 90);   // render-moon.js
  _nightSkyPaintSun(ctx, pt.x, pt.y, _nightSkyBodyMinR(), s.el,
    _nightSkyRefrFlattening(s.el, _skySunSemiDiamDeg(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT)), _nightSkyUpAngle(prS, s.az, s.el));
  ctx.restore();
}

// ─── Sub-modes ──────────────────────────────────────────────────────────────────────────────────
// Night Sky gets its own family of sub-modes, same pattern as Sky Dome's own projection switch
// (SKY_DOME_PROJ_VALUES/_skyDomeProjWheel, render-skydome.js) - a top-right wheel-picker, shown/
// hidden alongside the rest of this mode's own UI in enterNightSky()/exitNightSky(). "Sky Map" is
// the flat polar planisphere built in Phases 1-5 above; "Planetarium" reuses Sky Dome's own
// fisheye/equidistant "observer at the sphere's centre" geometry (its own Planetarium projection,
// render-skydome.js) to project this same star/constellation data as a look-around dome view
// instead - see the dedicated section below _nightSkyDrawSkyMap(). The dispatch in drawNightSky()
// further down is written to make adding a further sub-mode a matter of extending these two arrays
// plus one new branch, not restructuring anything.
const NIGHTSKY_SUBMODE_VALUES = ['planetarium', 'skymap', 'globe', 'sungraph'];
const NIGHTSKY_SUBMODE_LABELS = ['PLANETARIUM', 'SKY MAP', 'ORBIT', 'SUN GRAPH'];   // 'globe' shows as ORBIT
const NIGHTSKY_SUBMODE_N = NIGHTSKY_SUBMODE_VALUES.length;
let nightSkySubmode = 'planetarium';   // the landing sub-mode (enterNightSky)
let _nightSkySubmodeIndex = NIGHTSKY_SUBMODE_VALUES.indexOf(nightSkySubmode);
function _nightSkyStepSubmode(dir) {
  _nightSkySubmodeIndex = ((_nightSkySubmodeIndex + dir) % NIGHTSKY_SUBMODE_N + NIGHTSKY_SUBMODE_N) % NIGHTSKY_SUBMODE_N;
}
function _nightSkyCommitSubmode() {
  if (typeof _nsTrLocking === 'function' && _nsTrLocking()) { _nightSkySubmodeIndex = NIGHTSKY_SUBMODE_VALUES.indexOf(nightSkySubmode); return; }   // star trails: the Planetarium stays
  if (typeof _nsTrSync === 'function') setTimeout(_nsTrSync, 0);   // its button only in the Planetarium
  const prev = nightSkySubmode;
  nightSkySubmode = NIGHTSKY_SUBMODE_VALUES[_nightSkySubmodeIndex];
  // Sun Graph swaps the sky canvas for the chart (render-nightsky-sungraph.js).
  if (nightSkyActive && nightSkyTopView === 'visualization') {
    if (nightSkySubmode === 'sungraph' && prev !== 'sungraph') enterNightSkySunGraph();
    else if (nightSkySubmode !== 'sungraph' && prev === 'sungraph') { exitNightSkySunGraph(); resizeNightSky(); }
  }
  // Same "only loadable via Catalog" rule as exitNightSkyVisualization()'s own clear - switching
  // AWAY from Planetarium to Sky Map, while staying in Visualization, is still "leaving" the
  // photo's presentation (user's own "kamkoliv" - anywhere), so it clears here too, not just on a
  // full Visualization exit.
  if (nightSkySubmode !== 'planetarium') { _nightSkyActiveFrame = null; _nightSkyPlanetZoomReclamp(); if (typeof _nsTrSync === 'function') _nsTrSync(); }
  _nightSkySubmodeWheel.render();
  _nightSkyUpdatePlanetControlsVisibility();
  _nightSkyUpdatePresentationLock();
  if (nightSkyActive) drawNightSky();
}
const _nightSkySubmodeWheel = makeWheelPicker(document.getElementById('nightSkySubmodeWheelTrack'), {
  labelAt: (off) => NIGHTSKY_SUBMODE_LABELS[((_nightSkySubmodeIndex + off) % NIGHTSKY_SUBMODE_N + NIGHTSKY_SUBMODE_N) % NIGHTSKY_SUBMODE_N],
  step: _nightSkyStepSubmode,
  itemW: 96,
  onCommit: _nightSkyCommitSubmode,
});
document.getElementById('btnNightSkySubmodeDec').addEventListener('click', () => { _nightSkyStepSubmode(-1); _nightSkyCommitSubmode(); });
document.getElementById('btnNightSkySubmodeInc').addEventListener('click', () => { _nightSkyStepSubmode(1); _nightSkyCommitSubmode(); });
_nightSkySubmodeWheel.render();

// The sky's own base colour - navy at night (dark theme), matching the real night sky regardless
// of the UI theme up until now; now follows the theme instead, white in light mode, per the user's
// own request for a "daytime" light-mode look. Stars invert along with it (_nightSkyStarColor,
// just below) rather than keeping one fixed colour, so they stay legible against either sky instead
// of vanishing into a same-colour background. Shared by the Sky Map sub-mode's own circle fill
// below and the Planetarium's own sky region (_nightSkyDrawPlanetSkyGround) so the two always agree.
function _nightSkySkyColor() {
  return document.body.classList.contains('light') ? '#ffffff' : '#000c22';
}
// Stars invert with the sky rather than staying fixed white throughout - white on the dark sky,
// black on the light one (the user's own correction after seeing white-on-white read as simply
// invisible: not the point - they should still be legible, just with light/dark swapped, the same
// "black ink on white paper vs. white ink on black paper" inversion the horizon line/N-E-S-W labels
// already use, see _nightSkyDrawHorizon's own theme check).
function _nightSkyStarColor() {
  return document.body.classList.contains('light') ? '#000000' : '#ffffff';
}

// The "Sky Map" sub-mode's own renderer - this IS the whole of drawNightSky() from Phase 5, just
// renamed and no longer the sole thing drawNightSky() can do (see the dispatcher just below it).
// Sky Map rotation: the round button right of the search (#btnNightSkyMapRotate, flat Sky Map
// only) turns the map 90° clockwise per click - N at the top, then at the right, at the bottom, at
// the left, and back (the top then E, S, W: the map is mirrored, E on the left at the start). The whole map turns, through _skyDomePoint (_skyDomePointRotDeg, set while it
// draws) and the inverse mappings (the cursor's _nightSkyPixelToAzEl, the sky colour's and the
// Milky Way's pixel directions); the labels stay upright.
let nightSkyMapRot = 0;   // degrees clockwise: 0, 90, 180, 270
const NIGHTSKY_MAP_ROT_TOP = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };   // the point at the top (E is on the left at 0)
function _nightSkyMapRotDir(sa, ca) {   // a screen direction (sin, cos of its angle) -> the sky's, rotation undone
  const t = nightSkyMapRot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  return [sa * c + ca * s, ca * c - sa * s];
}
document.getElementById('btnNightSkyMapRotate').addEventListener('click', (e) => {
  e.stopPropagation();
  nightSkyMapRot = (nightSkyMapRot + 90) % 360;
  e.currentTarget.title = 'Turn the map 90° clockwise (now ' + NIGHTSKY_MAP_ROT_TOP[nightSkyMapRot] + ' at the top)';
  if (nightSkyActive) drawNightSky();
});
function _nightSkyDrawSkyMap(ctx, w, h) {
  if (!_skyDataLoaded) {
    ctx.fillStyle = '#8899aa';
    ctx.font = '14px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Night Sky – loading data…', w / 2, h / 2);
    return;
  }

  const layout = _nightSkyLayout(w, h);
  // Sky background fill, just for the visible-sky circle, leaving the canvas's own CSS background
  // (#nightSkyCanvas, css/style.css) showing outside it - the circle reads as "the sky", the
  // surrounding margin as neutral canvas margin, not the same flat fill as before.
  ctx.fillStyle = _nightSkySkyColor();
  ctx.beginPath();
  ctx.arc(layout.cx, layout.cy, layout.R, 0, 2 * Math.PI);
  ctx.fill();
  if (_glowShown()) _glowDrawSkyMap(ctx, w, h, layout);   // the sky's colour under Real world, render-skyglow.js
  if (_mwShown()) _mwDrawSkyMap(ctx, w, h, layout);   // render-milkyway.js

  const showGrid = document.getElementById('chkNightSkyGrid').checked;
  const showEquatorial = document.getElementById('chkNightSkyEquatorial').checked;
  const showEcliptic = document.getElementById('chkNightSkyEcliptic').checked;
  const showLines = document.getElementById('chkNightSkyLines').checked;
  const showNames = document.getElementById('chkNightSkyNames').checked;
  const showStars = document.getElementById('chkNightSkyStars').checked;
  const showSun = document.getElementById('chkNightSkySun').checked;

  if (showGrid) _nightSkyDrawGrid(ctx, layout);
  if (showEquatorial) _nightSkyDrawEquatorialGrid(ctx, layout);
  if (showEcliptic) _nightSkyDrawEcliptic(ctx, layout);
  // Constellation names (Labels) only together with their lines.
  if (showLines) _nightSkyDrawConstellations(ctx, layout, true, showNames);
  if (showStars) _nightSkyDrawStars(ctx, layout);
  if (_dsoShown()) _dsoDrawSkyMap(ctx, layout);   // render-deepsky.js
  const showMoon = document.getElementById('chkNightSkyMoon').checked;
  if (showSun && showNightSkySunPath) _nightSkyDrawSunPath(ctx, layout);
  if (showMoon && showNightSkyMoonPath) _nightSkyDrawMoonPath(ctx, layout);
  // farthest first: planets beyond the Sun, the Sun, planets nearer than it (a transit), the Moon
  _nightSkyDrawSkyMapPlanets(ctx, layout, 'behind');
  if (showSun) _nightSkyDrawSunDisc(ctx, layout);
  _nightSkyDrawSkyMapPlanets(ctx, layout, 'front');
  if (showMoon) _nightSkyDrawMoonDisc(ctx, layout);   // after the Sun, so it covers it in an eclipse
  _nightSkyDrawHorizon(ctx, layout);   // the line with the Az/Alt grid, the letters with Labels
  _nightSkyDrawGridLabels(ctx, layout);
  _nightSkyDrawSkyMapBodyLabels(ctx, layout);
  if (typeof _nsSearchDrawSkyMapMark === 'function') _nsSearchDrawSkyMapMark(ctx, layout);   // render-search.js
}

// ─── Planetarium sub-mode ──────────────────────────────────────────────────────────────────────
// Same fisheye/equidistant "observer standing at the sphere's own centre, looking around" geometry
// as Sky Dome's own Planetarium projection (js/render-skydome.js, _skyDomePlanet3D and its
// updateSkyDomePlanetCamera/_skyDomePlanet3DProject*/_skyDomePlanet3DStrokePolyline family) - but
// as Night Sky's OWN independent camera/state, not the same mutable object, so panning or zooming
// one view never moves the other, and projecting Night Sky's own content (stars, constellation
// lines, both grids, the horizon ring) instead of Sky Dome's sun path/compass. Only the genuinely
// generic, state-free vector helpers are reused directly from render-skydome.js (which loads
// first, see index.html): _skyDomeUnitVec (az/el → 3D unit vector), _sd3Cross/_sd3Dot (3-vector
// ops), _sd3AlphaOf/_sd3WithAlpha (rgba-string alpha get/set) - everything that actually holds
// camera state or draws is its own copy here, for the same self-containment reason the rest of
// this file doesn't reach into render-skydome.js's internals (see this file's own header).
const _NIGHTSKY_PLANET_BASE_FOCAL = 1.15;   // focal length at zoom=1x - tunes the default field of view
// camAz/camEl are the VIEWING DIRECTION (drag pans/tilts it); camEl within +-NIGHTSKY_PLANET_EL_MAX,
// down to the ground as a camera would (below the horizon only the ground's colour); the opposite
// horizon is reached by panning camAz 180°, or by following the phone past the zenith (roll 180°). zoom narrows/widens the field of view via FOCAL, same as Sky Dome's own.
const _nightSkyPlanet3D = { camAz: Math.PI, camEl: 0.5, zoom: 1.0, roll: 0 };   // roll: equatorial video tracking only
function _nightSkyUpdatePlanetCamera() {
  const az = _nightSkyPlanet3D.camAz, el = _nightSkyPlanet3D.camEl;
  const fwd = [Math.cos(el) * Math.sin(az), Math.cos(el) * Math.cos(az), Math.sin(el)];
  const worldUp = [0, 0, 1];
  let right = _sd3Cross(fwd, worldUp);
  const rlen = Math.hypot(right[0], right[1], right[2]) || 1;
  right = [right[0] / rlen, right[1] / rlen, right[2] / rlen];
  let up = _sd3Cross(right, fwd);
  const roll = _nightSkyPlanet3D.roll || 0;
  if (roll) {
    const c = Math.cos(roll), sn = Math.sin(roll);
    const r2 = [right[0] * c + up[0] * sn, right[1] * c + up[1] * sn, right[2] * c + up[2] * sn];
    up = [up[0] * c - right[0] * sn, up[1] * c - right[1] * sn, up[2] * c - right[2] * sn];
    right = r2;
  }
  _nightSkyPlanet3D.RIGHT = right; _nightSkyPlanet3D.UP = up; _nightSkyPlanet3D.FWD = fwd;
  _nightSkyPlanet3D.FOCAL = _NIGHTSKY_PLANET_BASE_FOCAL * _nightSkyPlanet3D.zoom;
}
_nightSkyUpdatePlanetCamera();

// Vertical zoom slider (#nightSkyPlanetZoomCtl/#nightSkyPlanetZoom/#nightSkyPlanetZoomVal,
// index.html+css/style.css) - same control/range/step as Sky Dome's own Planetarium zoom
// (#skyMap3DZoom, render-skydome.js's setSkyDomePlanet3DZoom), shown only while this sub-mode is
// selected. One shared setter for both the slider's own 'input' event and the canvas wheel handler
// below, so the two stay in lockstep exactly like Sky Dome's own zoom does.
// Range 0.5x-20x: at 12x the Sun and the Moon, drawn at their true angular size, are big enough for
// the phase and a lunar eclipse's shadow to read; 20x (5.4° across the shorter side) is as narrow as
// the catalogue's stars to mag 6 still fill, and frames an eyepiece's field (Equipment,
// render-nightsky-equipment.js). The slider runs in log2(zoom) (-1..log2 20), so each octave takes
// the same travel - linear steps would be either coarse at the low end or tediously fine at the top.
const NIGHTSKY_PLANET_ZOOM_MIN = 0.5, NIGHTSKY_PLANET_ZOOM_MAX = 20;
// anchor (optional, the wheel and the pinch): a canvas point in CSS px whose sky direction stays
// under it through the zoom, instead of the view's centre.
// The zoom's lower limit: 0.5x, or a calibrated photo's own fit zoom while it is presented (the whole
// sky down to an all-sky photo's edge, or a very wide framed photo, needs less than 0.5x). The slider stays at 0.5x-20x and shows 0.5x
// below that; the wheel, the pinch and the slider continue from the real value.
function _nightSkyPlanetZoomMin() {
  const f = _nightSkyActiveFrame;
  return f && Number.isFinite(f.zoomMin) ? Math.min(NIGHTSKY_PLANET_ZOOM_MIN, f.zoomMin) : NIGHTSKY_PLANET_ZOOM_MIN;
}
// Redraws asked by a drag, a pinch or the wheel: one per frame of the browser at most (iPad, Safari
// and fast mice can send several pointer events within one frame), the latest state drawn.
let _nightSkyDrawSoonRaf = 0;
function _nightSkyDrawSoon() {
  if (_nightSkyDrawSoonRaf) return;
  _nightSkyDrawSoonRaf = requestAnimationFrame(() => { _nightSkyDrawSoonRaf = 0; if (nightSkyActive) drawNightSky(); });
}
// soon: the drawing in the next frame (_nightSkyDrawSoon; the wheel and the pinch), else at once
function setNightSkyPlanetZoom(z, anchor, soon) {
  if (!Number.isFinite(z)) return;   // keep the current zoom
  const hit = anchor ? _nightSkyPlanetAnchorHit(anchor) : null;
  _nightSkyPlanet3D.zoom = Math.max(_nightSkyPlanetZoomMin(), Math.min(NIGHTSKY_PLANET_ZOOM_MAX, z));
  _nightSkyUpdatePlanetCamera();
  if (hit) _nightSkyPlanetKeepUnder(anchor, hit);
  _nightSkyPlanetZoomSyncSlider();
  if (nightSkyActive) { if (soon) _nightSkyDrawSoon(); else drawNightSky(); }
}
function _nightSkyPlanetZoomSyncSlider() {
  const shown = Math.max(NIGHTSKY_PLANET_ZOOM_MIN, _nightSkyPlanet3D.zoom);
  const rng = document.getElementById('nightSkyPlanetZoom');
  const log = Math.log2(shown);
  if (rng && Math.abs(parseFloat(rng.value) - log) > 1e-9) rng.value = log;
  const val = document.getElementById('nightSkyPlanetZoomVal');
  if (val) val.textContent = shown.toFixed(1) + '×';
}
// Back within the limit after an all-sky presentation ends (the frame is cleared), without a redraw.
function _nightSkyPlanetZoomReclamp() {
  if (_nightSkyPlanet3D.zoom >= _nightSkyPlanetZoomMin()) return;
  _nightSkyPlanet3D.zoom = _nightSkyPlanetZoomMin();
  _nightSkyUpdatePlanetCamera();
  _nightSkyPlanetZoomSyncSlider();
}
// The sky direction under a canvas point, or null when the camera may not turn (picker lock, star
// trails) or the point is off the projection.
function _nightSkyPlanetAnchorHit(a) {
  if (_nightSkyPicker.lock) return null;
  if (typeof _nsTrLocking === 'function' && _nsTrLocking()) return null;
  return _nightSkyPlanetPixelToAzEl(_nightSkyPlanetLayout(a.w, a.h), a.x, a.y);
}
// Turns the camera so that the direction hit ({az, el} in deg) lies under the canvas point a ({x, y,
// w, h}, CSS px): after a zoom, and through a drag, which carries the point grabbed with the
// pointer. Solved exactly, not searched: the point's direction in the camera's own frame is fixed by
// the canvas point alone (the fisheye, the roll), and with the horizon level the direction's
// altitude is y cos e + z sin e for the camera's altitude e, so e has two solutions; the one nearest
// the camera's present altitude is followed and the azimuth then matches exactly. A canvas point
// beyond the fisheye's edge counts as on it. Where that solution lies past the drag's altitude
// limits (or none exists), the camera stays at the limit (or the closest altitude): the point stops
// short of the pointer, and moving back the pointer catches it again. Never a jump to the other
// solution or to wherever a search wandered. Returns whether the point is exactly under a.
// The camera's altitude limits, up and down (a drag, a zoom about a point, following the phone):
// just short of the zenith and the nadir, where the level basis has no azimuth
const NIGHTSKY_PLANET_EL_MAX = Math.PI / 2 - 0.02;
const NIGHTSKY_PLANET_DRAG_CAP = 0.3;   // a drag's largest turn per move [rad], azimuth and altitude each
function _nightSkyPlanetKeepUnder(a, hit) {
  const P = _nightSkyPlanet3D, layout = _nightSkyPlanetLayout(a.w, a.h), EL_MAX = NIGHTSKY_PLANET_EL_MAX;
  let sx = (a.x - layout.cx) / layout.scale / P.FOCAL, sy = -(a.y - layout.cy) / layout.scale / P.FOCAL;
  let th = Math.hypot(sx, sy);
  if (th > NIGHTSKY_PLANET_FADE_OUTER) { sx *= NIGHTSKY_PLANET_FADE_OUTER / th; sy *= NIGHTSKY_PLANET_FADE_OUTER / th; th = NIGHTSKY_PLANET_FADE_OUTER; }
  const k = th > 1e-6 ? Math.sin(th) / th : 1, lx = sx * k, ly = sy * k, z = Math.cos(th);
  const rc = Math.cos(P.roll || 0), rs = Math.sin(P.roll || 0);
  const x = lx * rc - ly * rs, y = lx * rs + ly * rc;   // in the unrolled camera frame
  const sh = Math.sin(hit.el * Math.PI / 180), Rm = Math.hypot(y, z), phi = Math.atan2(z, y);
  // the solution nearest the camera's present altitude is followed (the other one may be valid too,
  // but far: taking it would jump); past a limit the altitude stays at the limit
  const cur = P.camEl, near = (e0) => e0 + 2 * Math.PI * Math.round((cur - e0) / (2 * Math.PI));
  let e;
  if (Math.abs(sh) <= Rm) {
    const d = Math.acos(sh / Rm), e1 = near(phi + d), e2 = near(phi - d);
    e = Math.abs(e1 - cur) <= Math.abs(e2 - cur) ? e1 : e2;
  } else e = near(sh > 0 ? phi : phi + Math.PI);   // no altitude reaches it: the closest one
  const el = Math.max(-EL_MAX, Math.min(EL_MAX, e)), ok = Math.abs(sh) <= Rm && el === e;
  const h = z * Math.cos(el) - y * Math.sin(el);   // the direction's part along the camera's level forward
  const az = hit.az * Math.PI / 180 - Math.atan2(x, h);
  P.camEl = el;
  P.camAz = az + 2 * Math.PI * Math.round((P.camAz - az) / (2 * Math.PI));   // no turn of 2 pi on the way
  _nightSkyUpdatePlanetCamera();
  return ok;
}
const _nightSkyPlanetZoomEl = document.getElementById('nightSkyPlanetZoom');
if (_nightSkyPlanetZoomEl) {
  _nightSkyPlanetZoomEl.addEventListener('input', (e) => {
    if (typeof _nsAllskyMove === 'function') _nsAllskyMove();   // the photo overlay at its lower resolution
    setNightSkyPlanetZoom(Math.pow(2, parseFloat(e.target.value)));
  });
}
// Shown/hidden alongside the rest of this sub-mode's own state - see _nightSkyCommitSubmode() and
// enterNightSky()/exitNightSky() below.
// The RA/Dec picker serves Planetarium and Globe (render-nightsky-globe.js); a switch between the
// two drops it, since a lock means something different in each.
let _nightSkyPickerSubmode = null;
function _nightSkyUpdatePlanetControlsVisibility() {
  const vis = nightSkyActive && nightSkyTopView === 'visualization';
  const shown = vis && nightSkySubmode === 'planetarium';
  const pickerShown = vis && (nightSkySubmode === 'planetarium' || nightSkySubmode === 'globe');
  const ctl = document.getElementById('nightSkyPlanetZoomCtl');
  if (ctl) ctl.style.display = shown ? 'flex' : 'none';
  document.getElementById('btnNightSkyPicker').style.display = pickerShown ? 'flex' : 'none';
  // the search (render-search.js): Planetarium, Globe and the flat Sky Map (there left of the
  // rotate button, which takes the picker's place); its Sky Map mark goes when the Sky Map is left
  const skyMap = vis && nightSkySubmode === 'skymap';
  const searchShown = pickerShown || skyMap;
  const search = document.getElementById('btnNightSkySearch');
  search.style.display = searchShown ? 'flex' : 'none';
  // the flat Sky Map's rotate button sits in the picker's place, right of the search
  document.getElementById('btnNightSkyMapRotate').style.display = skyMap ? 'flex' : 'none';
  // the export button (render-export.js) takes the corner in Sky Map and Sun Graph, the flat Sky
  // Map's search and rotate move one place left; in the Planetarium the Equipment button
  // (render-nightsky-equipment.js) takes it, the picker and the search move one place left
  search.style.right = skyMap || shown ? '104.5px' : '';
  document.getElementById('btnNightSkyPicker').style.right = shown ? '58.5px' : '';
  document.getElementById('btnNightSkyEquipment').style.display = shown ? 'flex' : 'none';
  if (typeof _nsEqSetOpen === 'function' && !shown) _nsEqSetOpen(false);
  if (typeof _nsExportSyncUI === 'function') _nsExportSyncUI();
  if (typeof _nsSearchSetOpen === 'function') {
    if (!searchShown) _nsSearchSetOpen(false);
    if (!skyMap) _nsSearch.mark = null;
  }
  if (!pickerShown || _nightSkyPickerSubmode !== nightSkySubmode) _nightSkyPickerSetActive(false);
  _nightSkyPickerSubmode = pickerShown ? nightSkySubmode : null;
  if (typeof _nsFolSync === 'function') _nsFolSync();   // follow the phone (render-nightsky-follow.js)
  if (typeof _nsGlobeSyncUI === 'function') _nsGlobeSyncUI();   // Globe's controls (render-nightsky-globe.js)
  if (typeof _nsAllskySyncUI === 'function') _nsAllskySyncUI();   // all-sky photo overlay (render-nightsky-allsky.js)
  if (typeof _appFsSync === 'function') _appFsSync();   // fullscreen button (render-fullscreen.js)
}

// Locks the time-shift controls (drag-the-belt strip + animate Play) and the whole Calibration
// panel (Date/Location/Time zone, including SET NOW) while a catalog photo's frame is actually
// being presented in Planetarium (build 40_1, user's own request) - changing any of them out from
// under a displayed photo would silently invalidate the very calibration the frame is shown
// against. Unlocked the instant the presentation ends (switching to Sky Map, back to Catalog, or
// leaving Night Sky) - called from the same 4 sites as _nightSkyUpdatePlanetControlsVisibility()
// just above, since "is the frame actually on screen" is exactly the condition that function's own
// visibility already depends on. Reuses the app's existing `.calibration-locked` class/CSS
// (already used by Gallery mode for the same "don't edit the calibration a displayed thing is
// shown against" reasoning) rather than inventing a new one for the sidebar half of this.
function _nightSkyUpdatePresentationLock() {
  const presenting = nightSkyActive && nightSkyTopView === 'visualization'
    && nightSkySubmode === 'planetarium' && !!_nightSkyActiveFrame;
  // a star-trail exposure (render-nightsky-trails.js) locks the date, the place, the picker and the
  // search the same way; the time strip and Play stay, limited to its start on
  const exposing = typeof _nsTrExposing === 'function' && _nsTrExposing();
  document.getElementById('calibrationSection').classList.toggle('calibration-locked', presenting || exposing);
  const win = presenting ? _nightSkyVideoWindow() : null;
  document.getElementById('nightSkyTimeWrap').classList.toggle('nightsky-time-locked', presenting && !win && !_nightSkyActiveFrame.trails);
  // Play needs the video's duration for its speed; until the metadata is in, only the strip moves
  document.getElementById('btnNightSkyPlay').classList.toggle('nightsky-play-waiting', !!win && !win.duration);
  _nightSkyUpdateSpeedBoxLabel();
  // The picker and the search would fight an uncalibrated photo's own centring - unavailable while
  // one is presented. An all-sky photo or a calibrated framed photo has no framing to keep (its outline and
  // overlay stay on the sky as the camera turns, the time stays locked), so there they name the
  // objects in the photo and turn the view to them.
  const blocked = (presenting && !_nightSkyFramePickable(_nightSkyActiveFrame)) || exposing;
  const picker = document.getElementById('btnNightSkyPicker');
  picker.disabled = blocked;
  picker.title = exposing ? 'Picker unavailable during a star-trail exposure'
    : blocked ? 'Picker unavailable while a Catalog photo is shown' : 'Pick a point by RA/Dec and lock the view on it';
  if (blocked) _nightSkyPickerSetActive(false);
  const search = document.getElementById('btnNightSkySearch');
  search.disabled = blocked;
  search.title = exposing ? 'Search unavailable during a star-trail exposure'
    : blocked ? 'Search unavailable while a Catalog photo is shown' : 'Find an object and lock the view on it';
  if (blocked && typeof _nsSearchSetOpen === 'function') _nsSearchSetOpen(false);
  if (typeof _nsEqSyncButton === 'function') _nsEqSyncButton();   // Equipment: disabled the same way
  if (typeof _nsFolSync === 'function') _nsFolSync();   // follow the phone: the same
  _nightSkyMagHoldSync();   // the photo's field takes or gives back the Mag ≤ slider
}

// Fisheye (equidistant) projection - screen radius proportional to the angle theta from the view
// direction, not tan(theta) - the same mapping Sky Dome's own Planetarium uses (see its own, much
// longer comment on why: real fisheye/planetarium-dome optics, not plain perspective/gnomonic,
// which can't even reach a 180° field of view). Renders out to FADE_OUTER (170° from the view
// direction) fading smoothly from FADE_INNER (130°) rather than snapping off, since theta→180° is a
// genuine mapping singularity (sin(180°)=0), not an arbitrary cutoff.
const NIGHTSKY_PLANET_FADE_INNER = 130 * Math.PI / 180;
const NIGHTSKY_PLANET_FADE_OUTER = 170 * Math.PI / 180;
function _nightSkyPlanetProjectRaw(layout, v) {
  const cosTheta = _sd3Dot(v, _nightSkyPlanet3D.FWD);
  const theta = Math.acos(Math.max(-1, Math.min(1, cosTheta)));
  if (theta >= NIGHTSKY_PLANET_FADE_OUTER) return { x: layout.cx, y: layout.cy, visible: false, alpha: 0 };
  const alpha = theta <= NIGHTSKY_PLANET_FADE_INNER ? 1
    : 1 - (theta - NIGHTSKY_PLANET_FADE_INNER) / (NIGHTSKY_PLANET_FADE_OUTER - NIGHTSKY_PLANET_FADE_INNER);
  const lx = _sd3Dot(v, _nightSkyPlanet3D.RIGHT), ly = _sd3Dot(v, _nightSkyPlanet3D.UP);
  const rho = Math.hypot(lx, ly);   // = sin(theta), stays away from 0 until theta→180°
  const k = rho > 1e-6 ? theta / rho : 1;
  const sx = _nightSkyPlanet3D.FOCAL * lx * k, sy = _nightSkyPlanet3D.FOCAL * ly * k;
  return { x: layout.cx + sx * layout.scale, y: layout.cy - sy * layout.scale, visible: true, alpha };
}
function _nightSkyPlanetProject(layout, az, el) {
  return _nightSkyPlanetProjectRaw(layout, _skyDomeUnitVec(az, el));
}
function _nightSkyPlanetLayout(w, h) {
  return { cx: w / 2, cy: h / 2, scale: Math.max(10, Math.min(w, h) / 2 * 0.92) };
}

// Fills the frame: the "ground" a real planetarium dome's audience sits under (not sky) everywhere,
// then the sky's own colour (_nightSkySkyColor - shared with the Sky Map sub-mode's own circle) over
// the region actually above the horizon. Dark neutral grey in dark theme, light grey in light theme
// (`#e2e7ec`, distinct from the sky's own pure white in light mode, per the user's own choice).
//
// The sky region is the el=0 ring traced as one closed vector path and filled directly, so the fill
// edge matches the horizon STROKE (_nightSkyDrawPlanetHorizon) pixel for pixel. Ring points more
// than NIGHTSKY_PLANET_FADE_OUTER (170 deg) from the view direction lie behind the observer, where
// nothing else is drawn; they are pulled in to that radius with their bearing kept, and consecutive
// such points are joined by an ARC of that circle, not a chord. That arc is what keeps the path
// valid at every camera elevation through 0: as camEl -> 0 the visible part of the ring
// flattens into a straight line through the centre and the rest of it collapses into the far back,
// where the bearing sweeps across the whole top half of the screen within a few degrees of azimuth.
// Chords there cut across the sky; the arc follows it. Clamped points always sit within 90 deg of
// the screen bearing of the pole nearer the view (the zenith from the horizon up, the nadir below;
// with roll 0 the top or the bottom of the screen), so each arc passes on that side, never the
// other - which also settles the one ambiguous case, camEl exactly 0, where two neighbouring clamped
// points sit on opposite sides of the centre line. Looking down the ring encloses the ground, and
// the sky is the disc without it (even-odd rule; the trace returns the rule for fill and clip).
// The sky therefore never extends past the fisheye disc's own 170 deg radius; outside it the frame
// stays ground-coloured at every elevation (at zoom 0.5x that disc is smaller than the canvas).
function _nightSkyPlanetGroundColor() {
  return document.body.classList.contains('light') ? '#e2e7ec' : '#1c1c20';
}
function _nightSkyDrawPlanetSkyGround(ctx, layout, w, h) {
  ctx.fillStyle = _nightSkyPlanetGroundColor();
  ctx.fillRect(0, 0, w, h);
  if (_nsWaterShown()) _nsWaterDraw(ctx, layout, w, h);   // open water in the ground's place, render-nightsky-water.js
  ctx.fillStyle = _nightSkySkyColor();
  ctx.fill(_nightSkyTracePlanetSkyPath(ctx, layout));
}
// The sky region's closed outline (current path, not filled) - shared by the fill above and by
// _nightSkyClipToSky, which uses it to hide the part of a setting Sun/Moon disc below the horizon.
function _nightSkyTracePlanetSkyPath(ctx, layout) {
  const C = _nightSkyPlanet3D;
  const rClamp = C.FOCAL * NIGHTSKY_PLANET_FADE_OUTER * layout.scale;
  // The pole nearer the view direction (the zenith from the horizon up, the nadir below it): the
  // ring's clamped points lie on its side of the screen (within 90 deg of its screen bearing), and
  // the arcs joining them pass on that side. Its bearing follows the roll, so a tilted view holds.
  const down = C.camEl < 0, ps = down ? -1 : 1;
  const pAngle = Math.atan2(-ps * C.UP[2], ps * C.RIGHT[2]);   // canvas y points down
  ctx.beginPath();
  let prevRel = null;   // the previous point's bearing from pAngle, only while it was clamped
  // Starts at the view direction, so the clamped stretch behind the observer is always one run in
  // the middle of the loop rather than split between its start and end (closePath would then join
  // those two halves with a straight chord instead of the arc).
  const az0 = C.camAz * 180 / Math.PI;
  for (let i = 0; i <= 360; i++) {
    const az = az0 + i;
    const v = _skyDomeUnitVec(az, 0);
    const theta = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(v, C.FWD))));
    const lx = _sd3Dot(v, C.RIGHT), ly = _sd3Dot(v, C.UP);
    if (theta > NIGHTSKY_PLANET_FADE_OUTER) {
      let rel = Math.atan2(-ly, lx) - pAngle;
      rel = rel - 2 * Math.PI * Math.round(rel / (2 * Math.PI));
      // true bearings lie within 90 deg of the pole's; more is roundoff (camEl ~ 0): to the nearer end
      rel = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rel));
      const angle = pAngle + rel;
      if (prevRel === null) {
        const x = layout.cx + rClamp * Math.cos(angle), y = layout.cy + rClamp * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      } else {
        ctx.arc(layout.cx, layout.cy, rClamp, pAngle + prevRel, angle, rel < prevRel);
      }
      prevRel = rel;
    } else {
      const rho = Math.hypot(lx, ly);
      const k = rho > 1e-6 ? theta / rho : 1;
      const x = layout.cx + C.FOCAL * lx * k * layout.scale, y = layout.cy - C.FOCAL * ly * k * layout.scale;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      prevRel = null;
    }
  }
  ctx.closePath();
  if (!down) return 'nonzero';
  // Looking down the ring closes round the ground: the sky is the fisheye disc without it
  ctx.moveTo(layout.cx + rClamp, layout.cy);
  ctx.arc(layout.cx, layout.cy, rClamp, 0, 2 * Math.PI);
  return 'evenodd';
}
// Clips the context to the sky above the horizon for the active sub-mode: the traced sky region in
// Planetarium, the sky circle in Sky Map. Callers wrap it in save()/restore().
function _nightSkyClipToSky(ctx, layout) {
  ctx.beginPath();
  let rule = 'nonzero';
  if (nightSkySubmode === 'planetarium') rule = _nightSkyTracePlanetSkyPath(ctx, layout);
  else ctx.arc(layout.cx, layout.cy, layout.R, 0, 2 * Math.PI);
  ctx.clip(rule);
}

// Generic bisection: given a way to evaluate a point (returning at least {az,el}) at any fraction t
// in [0,1] along some parametrization, plus the two ENDPOINTS' own already-computed elevations
// (opposite sign), finds the point where elevation crosses 0. Shared by _nightSkyHorizonCrossing
// below (parametrized by RA/Dec, for constellation lines/the Equatorial grid) and the Sun's own
// path (parametrized by hourUT instead) - only what "evaluate at t" means differs between callers,
// the bisection itself doesn't care. Re-evaluates the real position at each step rather than
// lerping az/el directly - lerping az/el was tried once already, for the flat Sky Map's horizon
// clamp (Phase 5, eleventh round - see _nightSkyStrokePartlyVisibleRun's own comment on why that
// was wrong: a point's own az/el has no reliable relationship to a NEIGHBOURING point's). Safe from
// the fourteenth round's nadir-singularity bug class (unstable azimuth near el=+-90 deg) because
// el=0 is nowhere near either pole.
function _nightSkyBisectHorizon(sampleAt, el0, el1) {
  let tLo = 0, tHi = 1, eLo = el0, eHi = el1, p = null;
  for (let i = 0; i < 8; i++) {
    const t = tLo + (tHi - tLo) * (eLo / (eLo - eHi));
    p = sampleAt(t);
    if (Math.abs(p.el) < 0.005) break;
    if (p.el > 0) { tLo = t; eLo = p.el; } else { tHi = t; eHi = p.el; }
  }
  return p;
}

// Finds where a segment between two RA/Dec points crosses the horizon (el=0), given the two
// points' own already-computed elevations have opposite signs - the shortest way around the 0/360
// RA wrap. See _nightSkyBisectHorizon just above for the actual bisection.
function _nightSkyHorizonCrossing(ra0, dec0, el0, ra1, dec1, el1, ofDate) {
  const azElOf = ofDate ? _skyOfDateAzEl : _skyStarAzEl;
  let dra = ra1 - ra0;
  if (dra > 180) dra -= 360; else if (dra < -180) dra += 360;
  return _nightSkyBisectHorizon((t) => {
    const ra = (ra0 + dra * t + 360) % 360;
    const dec = dec0 + (dec1 - dec0) * t;
    return azElOf(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  }, el0, el1);
}

// Strokes a polyline given as RAW RA/Dec vertices (constellation lines, the Equatorial grid) rather
// than pre-computed Az/El - unlike _nightSkyPlanetStrokeRun below, a below-horizon vertex here isn't
// just dropped: when two CONSECUTIVE vertices straddle the horizon (opposite-sign elevation), the
// run is extended to their real _nightSkyHorizonCrossing() point first, so the line reaches all the
// way to the horizon ring itself instead of stopping at the last whole sampled vertex still above
// it (a gap of up to one sample step, visibly short of the rim - the user's own report). Delegates
// the actual az/el plotting (rim-fade alpha bucketing, .breakBefore-forced subpath starts) to
// _nightSkyPlanetStrokeRun once the raw vertex list has been expanded with those crossing points.
// ofDate: the points are already in the equinox of date (grid, ecliptic); otherwise J2000 catalog
// data (constellation lines), precessed by _skyStarAzEl.
function _nightSkyPlanetStrokeRaDecRun(ctx, layout, raDecPoints, color, ofDate) {
  const azElOf = ofDate ? _skyOfDateAzEl : _skyStarAzEl;
  const plotPts = [];
  let prev = null;   // {ra, dec, el}
  for (const [ra, dec] of raDecPoints) {
    const el = azElOf(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT).el;
    if (prev && (prev.el >= 0) !== (el >= 0)) {
      const cross = _nightSkyHorizonCrossing(prev.ra, prev.dec, prev.el, ra, dec, el, ofDate);
      plotPts.push({ az: cross.az, el: Math.max(0, cross.el), breakBefore: prev.el < 0 });
    }
    if (el >= 0) {
      const p = azElOf(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
      plotPts.push({ az: p.az, el: p.el, breakBefore: false });
    }
    prev = { ra, dec, el };
  }
  _nightSkyPlanetStrokeRun(ctx, layout, plotPts, color);
}

// Strokes one polyline of {az,el[,breakBefore]} points through the fisheye projection above.
// Below-horizon points (el<0) are dropped outright, same choice _nightSkyDrawStars already makes
// for individual stars - unlike the flat Sky Map there's no cheap circular clip to truncate a
// below-horizon segment exactly at its horizon crossing here, and re-deriving that crossing isn't
// worth it when the sky above the horizon already fills most of the frame - so a line simply ends
// at the last above-horizon point rather than being extended to it (callers that DO need the exact
// crossing, e.g. RA/Dec content, insert it themselves as a real el>=0 point via
// _nightSkyPlanetStrokeRaDecRun above, marking it .breakBefore so this function knows to start a
// fresh subpath there rather than connecting it to whatever the previous run was). This also
// sidesteps the exact bug class fixed in _nightSkyStrokePartlyVisibleRun's own long comment above
// (spurious chords between two far-apart below-horizon points) by construction, since below-horizon
// points are never connected to anything here at all. Above the horizon, each point's own .alpha
// (rim/behind-observer fade) is honoured with the same alpha-bucketed stroke technique as Sky
// Dome's own _skyDomePlanet3DStrokePolyline: stroke up to a bucket boundary at the OLD alpha, then
// start a fresh subpath from that same point at the NEW one, so the fade reads continuously rather
// than in visible flat-shaded steps.
const NIGHTSKY_PLANET_ALPHA_BUCKET = 0.12;
function _nightSkyPlanetStrokeRun(ctx, layout, azElPoints, color) {
  const baseAlpha = _sd3AlphaOf(color);
  let started = false, curBucket = null, lastAlpha = 1;
  const strokeSeg = (a) => { ctx.strokeStyle = _sd3WithAlpha(color, baseAlpha * a); ctx.stroke(); };
  ctx.beginPath();
  for (const p of azElPoints) {
    if (p.el < 0 || p.breakBefore) {
      if (started) { strokeSeg(lastAlpha); ctx.beginPath(); started = false; curBucket = null; }
      if (p.el < 0) continue;
    }
    const proj = _nightSkyPlanetProject(layout, p.az, p.el);
    if (!proj.visible) {
      if (started) { strokeSeg(lastAlpha); ctx.beginPath(); started = false; curBucket = null; }
      continue;
    }
    const bucket = Math.round(proj.alpha / NIGHTSKY_PLANET_ALPHA_BUCKET);
    if (started && bucket !== curBucket) {
      ctx.lineTo(proj.x, proj.y);
      strokeSeg(lastAlpha);
      ctx.beginPath();
      ctx.moveTo(proj.x, proj.y);
    } else if (!started) {
      ctx.moveTo(proj.x, proj.y);
      started = true;
    } else {
      ctx.lineTo(proj.x, proj.y);
    }
    curBucket = bucket; lastAlpha = proj.alpha;
  }
  if (started) strokeSeg(lastAlpha);
}

// ── Planetarium grids at any zoom ───────────────────────────────────────────────────────────────
// The Az/Alt and equatorial grids keep their fixed 30° lines while the view is wide (zoom ~1× and
// below). Zoomed in, the step comes from the field of view across the shorter side of the view, the
// smallest "nice" step that leaves at most NIGHTSKY_GRID_LINES lines across it (NIGHTSKY_GRID_LADDER:
// 15°, 10°, 5°, 2°, 1°, 30′, 15′, 10′, 5′, 2′, 1′), and only the lines that can show are drawn: the
// range of altitude and azimuth (declination and right ascension) under a 9 × 9 net of points over
// the view, all round when the zenith (a pole) is in it. Meridians (hour circles) are spaced wider
// towards the zenith (pole), by the step over the cosine of the highest altitude (declination) in
// view, so they don't crowd together there; right ascension in its own ladder of hours and minutes
// (NIGHTSKY_RA_LADDER). The lines are sampled at an eighth of the step. Labels as for the wide grid,
// with minutes when the step is under a degree (35°30′, 4h12m): altitudes and declinations along
// the meridian through the middle of the view, azimuths and right ascensions along the line of
// constant altitude (declination) at the bottom of the view, or the horizon when it is in view.
const NIGHTSKY_GRID_LINES = 6;
const NIGHTSKY_GRID_LADDER = [30, 15, 10, 5, 2, 1, 1 / 2, 1 / 4, 1 / 6, 1 / 12, 1 / 30, 1 / 60];   // degrees
const NIGHTSKY_RA_LADDER = [30, 15, 7.5, 3.75, 2.5, 1.25, 0.5, 0.25, 0.125, 1 / 24];              // 2h .. 10s, degrees
function _nightSkyGridNice(v, ladder) {   // the smallest step of the ladder not under v (its largest if none)
  let step = ladder[0];
  for (const x of ladder) if (x >= v) step = x;
  return step;
}
// Degrees as 35° (a step of a degree or more) or 35°30′; signed: +/− (declination).
function _nightSkyFmtGridAngle(v, step, signed) {
  const sign = signed ? (v > 1e-9 ? '+' : v < -1e-9 ? '−' : '') : '';
  if (step >= 1) return sign + Math.round(Math.abs(v)) + '°';
  const tm = Math.round(Math.abs(v) * 60), d = Math.floor(tm / 60), m = tm % 60;
  return sign + d + '°' + (m ? String(m).padStart(2, '0') + '′' : '');
}
// Right ascension (degrees) as 4h, 4h30m or 4h12m30s, by the step.
function _nightSkyFmtGridRA(ra, step) {
  const t = Math.round(((ra % 360) + 360) % 360 / 15 * 3600) % 86400;
  const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), sec = t % 60;
  if (step >= 15 || (!m && !sec)) return h + 'h';
  if (step >= 0.25 || !sec) return h + 'h' + String(m).padStart(2, '0') + 'm';
  return h + 'h' + String(m).padStart(2, '0') + 'm' + String(sec).padStart(2, '0') + 's';
}
// The zoomed-in grid's plan for this view, or null while it is wide (the fixed 30° grid).
function _nightSkyPlanetGridPlan(layout) {
  const C = _nightSkyPlanet3D, w = layout.cx * 2, h = layout.cy * 2;
  const fov = Math.min(w, h) / (layout.scale * C.FOCAL) * 180 / Math.PI;   // across the shorter side, degrees
  const s = _nightSkyGridNice(fov / NIGHTSKY_GRID_LINES, NIGHTSKY_GRID_LADDER);
  if (s >= 30) return null;
  const lst = _nightSkyLstNow(), lat = _nightSkyLatSigned();
  const wrap = (d) => ((d + 540) % 360) - 180;
  const center = _nightSkyPlanetPixelToAzEl(layout, layout.cx, layout.cy);
  const cEq = _skyAzElToRaDec(center.az, center.el, lst, lat);
  let elMin = 90, elMax = -90, dMin = 180, dMax = -180, decMin = 90, decMax = -90, rMin = 180, rMax = -180;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const q = _nightSkyPlanetPixelToAzEl(layout, w * i / 8, h * j / 8);
    if (!q) continue;
    elMin = Math.min(elMin, q.el); elMax = Math.max(elMax, q.el);
    const d = wrap(q.az - center.az); dMin = Math.min(dMin, d); dMax = Math.max(dMax, d);
    const e = _skyAzElToRaDec(q.az, q.el, lst, lat);
    decMin = Math.min(decMin, e.dec); decMax = Math.max(decMax, e.dec);
    const r = wrap(e.ra - cEq.ra); rMin = Math.min(rMin, r); rMax = Math.max(rMax, r);
  }
  const inView = (az, el) => {   // a direction inside the canvas
    const p = _nightSkyPlanetProject(layout, az, el);
    return p.visible && p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
  };
  const zenith = inView(0, 90);
  const ncp = _skyOfDateAzEl(0, 89.999, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const scp = _skyOfDateAzEl(0, -89.999, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const pole = (ncp.el >= 0 && inView(ncp.az, ncp.el)) || (scp.el >= 0 && inView(scp.az, scp.el));
  if (zenith) elMax = 90;
  if (pole) { if (decMax > 0) decMax = 90; if (decMin < 0) decMin = -90; }
  const cosTop = (v) => Math.max(0.05, Math.cos(Math.min(85, v) * Math.PI / 180));
  const azStep = zenith ? 30 : _nightSkyGridNice(s / cosTop(elMax), NIGHTSKY_GRID_LADDER);
  const raStep = pole ? 30 : _nightSkyGridNice(s / cosTop(Math.max(Math.abs(decMin), Math.abs(decMax))), NIGHTSKY_RA_LADDER);
  // the bottom of the view, for the azimuth and right ascension labels
  const bot = _nightSkyPlanetPixelToAzEl(layout, layout.cx, h - 16);
  const labelEl = bot ? Math.max(0, bot.el + s * 0.15) : 0;
  const botEq = bot ? _skyAzElToRaDec(bot.az, Math.max(0, bot.el), lst, lat) : cEq;
  return {
    s, azStep, raStep, center, cEq, labelEl, labelDec: botEq.dec,
    el: [Math.max(0, elMin), elMax],
    az: zenith ? [0, 360] : [center.az + dMin, center.az + dMax],
    dec: [decMin, decMax],
    ra: pole ? [0, 360] : [cEq.ra + rMin, cEq.ra + rMax],
  };
}
// Multiples of step from a to b (inclusive), b - a at most a full turn.
function _nightSkyGridValues(a, b, step) {
  const out = [];
  for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + 1e-9; v += step) out.push(v);
  return out;
}
function _nightSkyDrawPlanetGrid(ctx, layout) {
  const plan = _nightSkyPlanetGridPlan(layout);
  if (plan) {   // zoomed in
    const { s, azStep } = plan, col = _nightSkyGridLineColor(), d = Math.max(s / 8, 1 / 240);
    ctx.save();
    ctx.lineWidth = 1;
    for (const el of _nightSkyGridValues(Math.max(plan.el[0], s), Math.min(plan.el[1], 90 - s / 2), s)) {
      const da = Math.min(4, d / Math.max(0.05, Math.cos(el * Math.PI / 180))), pts = [];
      for (let az = plan.az[0] - azStep; az <= plan.az[1] + azStep + 1e-9; az += da) pts.push({ az: ((az % 360) + 360) % 360, el });
      _nightSkyPlanetStrokeRun(ctx, layout, pts, col);
    }
    for (const az of _nightSkyGridValues(plan.az[0], plan.az[1] - (plan.az[1] - plan.az[0] >= 360 ? azStep : 0), azStep)) {
      const pts = [];
      for (let el = Math.max(0, plan.el[0] - s); el <= Math.min(90, plan.el[1] + s) + 1e-9; el += d) pts.push({ az: ((az % 360) + 360) % 360, el: Math.min(90, el) });
      _nightSkyPlanetStrokeRun(ctx, layout, pts, col);
    }
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.lineWidth = 1;
  for (const el of [30, 60]) {
    const pts = [];
    for (let az = 0; az <= 360; az += 4) pts.push({ az, el });
    _nightSkyPlanetStrokeRun(ctx, layout, pts, _nightSkyGridLineColor());
  }
  for (let az = 0; az < 360; az += 30) {
    const pts = [];
    for (let el = 0; el <= 90; el += 4) pts.push({ az, el });
    _nightSkyPlanetStrokeRun(ctx, layout, pts, _nightSkyGridLineColor());
  }
  ctx.restore();
}

function _nightSkyDrawPlanetEquatorialGrid(ctx, layout) {
  const plan = _nightSkyPlanetGridPlan(layout);
  if (plan) {   // zoomed in
    const { s, raStep } = plan, col = 'rgba(224,120,120,0.45)', d = Math.max(s / 8, 1 / 240);
    for (const dec of _nightSkyGridValues(Math.max(plan.dec[0], -90 + s / 2), Math.min(plan.dec[1], 90 - s / 2), s)) {
      const dr = Math.min(4, d / Math.max(0.05, Math.cos(dec * Math.PI / 180))), pts = [];
      for (let ra = plan.ra[0] - raStep; ra <= plan.ra[1] + raStep + 1e-9; ra += dr) pts.push([((ra % 360) + 360) % 360, dec]);
      _nightSkyPlanetStrokeRaDecRun(ctx, layout, pts, col, true);
    }
    for (const ra of _nightSkyGridValues(plan.ra[0], plan.ra[1] - (plan.ra[1] - plan.ra[0] >= 360 ? raStep : 0), raStep)) {
      const pts = [];
      for (let dec = Math.max(-90, plan.dec[0] - s); dec <= Math.min(90, plan.dec[1] + s) + 1e-9; dec += d) pts.push([((ra % 360) + 360) % 360, Math.min(90, dec)]);
      _nightSkyPlanetStrokeRaDecRun(ctx, layout, pts, col, true);
    }
    return;
  }
  for (const dec of [-60, -30, 0, 30, 60]) {
    const pts = [];
    for (let ra = 0; ra <= 360; ra += 4) pts.push([ra, dec]);
    _nightSkyPlanetStrokeRaDecRun(ctx, layout, pts, 'rgba(224,120,120,0.45)', true);
  }
  for (let ra = 0; ra < 360; ra += 30) {
    const pts = [];
    for (let dec = -90; dec <= 90; dec += 4) pts.push([ra, dec]);
    _nightSkyPlanetStrokeRaDecRun(ctx, layout, pts, 'rgba(224,120,120,0.45)', true);
  }
}

function _nightSkyDrawPlanetEcliptic(ctx, layout) {
  ctx.save();
  ctx.lineWidth = NIGHTSKY_ECLIPTIC_WIDTH;
  _nightSkyPlanetStrokeRaDecRun(ctx, layout, _nightSkyEclipticPoints(2), NIGHTSKY_ECLIPTIC_COLOR, true);
  ctx.restore();
}

// The horizon has no simple circular boundary here the way it does on the flat Sky Map (it's just
// the el=0 ring, which becomes a general curve through the frame once the camera isn't looking
// straight up) - drawn the same way as the other grid rings above, plus N/E/S/W labels nudged a few
// pixels outward along the direction from screen centre (a cheap, camera-orientation-independent
// approximation of "just outside the ring", rather than a fixed offset that would look right in
// only one gaze direction).
function _nightSkyDrawPlanetHorizon(ctx, layout) {
  const isLight = document.body.classList.contains('light');
  ctx.save();
  if (document.getElementById('chkNightSkyGrid').checked) {   // the line with the Az/Alt grid, the letters with Labels
    ctx.lineWidth = 1.6;
    const pts = [];
    for (let az = 0; az <= 360; az += 3) pts.push({ az, el: 0 });
    _nightSkyPlanetStrokeRun(ctx, layout, pts, isLight ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.4)');
  }
  ctx.fillStyle = isLight ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.65)';
  ctx.font = '12px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [az, txt] of _nightSkyGridLabelsWanted() ? [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']] : []) {
    const proj = _nightSkyPlanetProject(layout, az, 0);
    if (!proj.visible) continue;
    const dx = proj.x - layout.cx, dy = proj.y - layout.cy;
    const dist = Math.hypot(dx, dy) || 1;
    ctx.fillText(txt, proj.x + (dx / dist) * 14, proj.y + (dy / dist) * 14);
  }
  ctx.restore();
}

// Stars past the base catalogue's 6.0 on the whole sky (Planetarium, flat Sky Map): with the limit
// past 6 the rows of data/celestial/stars.6-8.json ([HIP, mag, B-V, RA, Dec]; _nsEqDeep,
// render-nightsky-equipment.js, fetched here on first need) down to it. With Real world on the
// limit is the slider's and the sky's + NIGHTSKY_ATM_FADE, so at 6+ under a dark class the sky
// shows what the eye does (class 1: ~6.6, about 4,500 stars more); with Real world off the slider's,
// up to 8 (8+: all 36,367). None at a limit of 6 or less. Drawn as the others, fainter by
// _nightSkyDeepDim. Kept per limit (_nsDeepSky). In Equipment's field only the rows near it
// (_nightSkyDeepInCap). Each kept row carries its J2000 unit vector (r.v) for _skyJ2000HorizonMatrix.
let _nsDeepSky = { limit: null, data: null, rows: [] };
function _nightSkyDeepForSky() {
  if (!_nightSkyMagControlsOn() || typeof _nsEqDeep === 'undefined') return [];
  const limit = _nightSkyMagLimit();
  if (!(limit > 6)) return [];
  if (_nightSkyFieldLimit !== null) return _nightSkyFieldCap ? _nightSkyDeepInCap(limit, _nightSkyFieldCap) : [];
  if (_nsEqDeep.state === 'idle') _nsEqDeepLoad();
  const D = _nsEqDeep.data;
  if (!D) return [];
  if (_nsDeepSky.limit !== limit || _nsDeepSky.data !== D) {
    const rows = D.filter(r => r[1] <= limit);
    for (const r of rows) if (!r.v) r.v = _skyDomeUnitVecRaDec({ ra: r[3], dec: r[4] });
    _nsDeepSky = { limit, data: D, rows };
  }
  return _nsDeepSky.rows;
}
// The deep catalogue's rows to limit within a cap {ra, dec, half} (J2000, °; the field's, for its
// pass): the rows are sorted by Dec, so a band of Dec found by halving, then the RA span; the field's
// clip takes off the rest. Loads the catalogue on first need.
function _nightSkyDeepInCap(limit, cap) {
  if (_nsEqDeep.state === 'idle') _nsEqDeepLoad();
  const D = _nsEqDeep.data;
  if (!D) return [];
  const half = cap.half, polar = Math.abs(cap.dec) + half >= 89;
  const dRa = polar ? 180 : half / Math.cos((Math.abs(cap.dec) + half) * Math.PI / 180);
  let lo = 0, hi = D.length;   // the first star at or above the band's south edge
  while (lo < hi) { const mid = (lo + hi) >> 1; if (D[mid][4] < cap.dec - half) lo = mid + 1; else hi = mid; }
  const out = [];
  for (let i = lo; i < D.length && D[i][4] <= cap.dec + half; i++) {
    const r = D[i];
    if (r[1] > limit || !(polar || Math.abs(((r[3] - cap.ra) % 360 + 540) % 360 - 180) <= dRa)) continue;
    if (!r.v) r.v = _skyDomeUnitVecRaDec({ ra: r[3], dec: r[4] });
    out.push(r);
  }
  return out;
}
// A horizon direction (az, el °) now in J2000 RA (-180..180, the catalogues') and Dec (°)
function _nightSkyJ2000Of(azDeg, elDeg) {
  const eq = _skyAzElToRaDec(azDeg, elDeg, _nightSkyLstNow(), _nightSkyLatSigned());
  const m = _skyPrecessionMatrix(_moonJDE(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT)), v = _skyDomeUnitVecRaDec(eq);
  const x = m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], y = m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], z = m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2];
  return { ra: Math.atan2(y, x) * 180 / Math.PI, dec: Math.asin(Math.max(-1, Math.min(1, z))) * 180 / Math.PI };
}
// The base style's sizes and opacities end at mag 6; fainter stars are drawn fainter still
function _nightSkyDeepDim(mag) {
  return mag > 6 ? Math.max(0.4, 1 - 0.3 * (mag - 6)) : 1;
}
// A test for J2000 unit vectors: can the direction land within 12 px (plus the refraction's lift)
// of box [x0, y0, x1, y1] on the Planetarium's canvas
function _nightSkyNearBox(layout, B) {
  const m = _skyJ2000HorizonMatrix(), C = _nightSkyPlanet3D, Fw = C.FWD, Rt = C.RIGHT, Up = C.UP, k = C.FOCAL * layout.scale;
  const lift = 0.7 * Math.PI / 180 * k, pad = lift + 12, bx0 = B[0] - pad, by0 = B[1] - pad, bx1 = B[2] + pad, by1 = B[3] + pad;
  const cosOut = Math.cos(NIGHTSKY_PLANET_FADE_OUTER) - 0.02;
  return (v) => {
    const u0 = m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], u1 = m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], u2 = m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2];
    if (u2 < -0.02) return false;
    const ct = u0 * Fw[0] + u1 * Fw[1] + u2 * Fw[2];
    if (ct < cosOut) return false;
    const lx = u0 * Rt[0] + u1 * Rt[1] + u2 * Rt[2], ly = u0 * Up[0] + u1 * Up[1] + u2 * Up[2], rho = Math.hypot(lx, ly);
    const q = (rho > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, ct))) / rho : 0) * k, x = layout.cx + lx * q, y = layout.cy - ly * q;
    return x >= bx0 && x <= bx1 && y >= by0 && y <= by1;
  };
}
// A J2000 unit vector's unrefracted place on the Planetarium's canvas [x, y], or null below the
// horizon (by more than ~1°) or behind the view
function _nightSkyQuickXY(layout) {
  const m = _skyJ2000HorizonMatrix(), C = _nightSkyPlanet3D, Fw = C.FWD, Rt = C.RIGHT, Up = C.UP, k = C.FOCAL * layout.scale;
  const cosOut = Math.cos(NIGHTSKY_PLANET_FADE_OUTER) - 0.02;
  return (v) => {
    const u0 = m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], u1 = m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], u2 = m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2];
    if (u2 < -0.02) return null;
    const ct = u0 * Fw[0] + u1 * Fw[1] + u2 * Fw[2];
    if (ct < cosOut) return null;
    const lx = u0 * Rt[0] + u1 * Rt[1] + u2 * Rt[2], ly = u0 * Up[0] + u1 * Up[1] + u2 * Up[2], rho = Math.hypot(lx, ly);
    const q = (rho > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, ct))) / rho : 0) * k;
    return [layout.cx + lx * q, layout.cy - ly * q];
  };
}
function _nightSkyDrawPlanetStars(ctx, layout) {
  ctx.fillStyle = _nightSkyStarColor();
  const limit = _nightSkyMagLimit(), vq = _nightSkyVisPrep();
  const real = _nsStarsReal();   // Real world: points of light, render-nightsky-stars.js
  if (real) _nsStarsPass();
  const star = (mag, p, s) => {
    if (p.el < 0) return;
    const proj = _nightSkyPlanetProject(layout, p.az, p.el);
    if (!proj.visible) return;
    if (real && (proj.x < -90 || proj.y < -90 || proj.x > 2 * layout.cx + 90 || proj.y > 2 * layout.cy + 90)) return;
    const em = mag + _nightSkyExtinctionMag(p.el);   // dimmed near the horizon (Real world)
    const vis = _nightSkyVisWith(vq, em, p.az, p.el);
    if (!vis) return;
    if (real) { _nsStarsAdd(ctx, s, s.id, s.bv, proj.x, proj.y, em, vis * proj.alpha, p.el); return; }
    const r = _nightSkyStarSize(em);
    ctx.globalAlpha = _nightSkyStarAlpha(em) * _nightSkyDeepDim(mag) * vis * proj.alpha;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, r, 0, 2 * Math.PI);
    ctx.fill();
  };
  const Y = nightSkyYear, Mo = nightSkyMonth, D = nightSkyDay, H = nightSkyHourUT;
  // in a field's pass a star far off its box is left out first by its horizon vector (_skyJ2000HorizonMatrix,
  // within 0.001° of _skyStarAzEl; 12 px margin), the rest placed as always
  // and in a photo's two passes one wholly on the other side (_nightSkyFieldSkip, its unrefracted
  // place, the refraction's lift and the largest star added to the reach)
  const FB = _nightSkyFieldLimit !== null ? _nightSkyFieldBox : null;
  const near = FB ? _nightSkyNearBox(layout, FB) : null, quick = _nightSkyFieldPass ? _nightSkyQuickXY(layout) : null;
  const reach = quick ? 0.7 * Math.PI / 180 * _nightSkyPlanet3D.FOCAL * layout.scale + NIGHTSKY_STAR_CAP_MAX_PX + 2 : 0;
  for (const s of _skyStars) {
    if (s.mag > limit) continue;
    if (near && !near(s.v || (s.v = _skyDomeUnitVecRaDec({ ra: s.raDeg, dec: s.decDeg })))) continue;
    if (quick) { const q = quick(s.v || (s.v = _skyDomeUnitVecRaDec({ ra: s.raDeg, dec: s.decDeg }))); if (q && _nightSkyFieldSkip(q[0], q[1], reach)) continue; }
    star(s.mag, _skyStarAzEl(s.raDeg, s.decDeg, Y, Mo, D, H), s);
  }
  // The deep catalogue's stars (up to 36,367), placed from their horizon vector (the same apparent
  // place as _skyHorizonAzEl and _nightSkyPlanetProject, without the angles in between): culled
  // below the horizon, behind the view and off the canvas (or a field's box, with a margin); size
  // and opacity by 0.01 mag; drawn in one path per opacity step (1/64), discs under 1 px as squares
// of the same area,
  // as they are small and seldom touch.
  const deep = _nightSkyDeepForSky();
  if (deep.length) {
    const m = _skyJ2000HorizonMatrix(), C = _nightSkyPlanet3D, Fw = C.FWD, Rt = C.RIGHT, Up = C.UP;
    const k = C.FOCAL * layout.scale, R2D = 180 / Math.PI, D2R = Math.PI / 180;
    const B = _nightSkyFieldLimit !== null && _nightSkyFieldBox ? _nightSkyFieldBox : [0, 0, layout.cx * 2, layout.cy * 2];
    const pad = 12, bx0 = B[0] - pad, by0 = B[1] - pad, bx1 = B[2] + pad, by1 = B[3] + pad;
    const cosOut = Math.cos(NIGHTSKY_PLANET_FADE_OUTER), IN = NIGHTSKY_PLANET_FADE_INNER, OUT = NIGHTSKY_PLANET_FADE_OUTER;
    const look = new Map(), buckets = new Map();
    for (const r of deep) {
      const v = r.v;
      const u2 = m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2];
      if (u2 < -0.02) continue;
      const elT = Math.asin(Math.max(-1, Math.min(1, u2))) * R2D, el = elT + _skyRefractionDeg(elT);
      if (el < 0) continue;
      const u0 = m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], u1 = m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2];
      const hh = Math.hypot(u0, u1), f = hh > 1e-12 ? Math.cos(el * D2R) / hh : 0;
      const w0 = u0 * f, w1 = u1 * f, w2 = Math.sin(el * D2R);
      const ct = w0 * Fw[0] + w1 * Fw[1] + w2 * Fw[2];
      if (ct <= cosOut) continue;
      const th = Math.acos(Math.min(1, ct));
      const lx = w0 * Rt[0] + w1 * Rt[1] + w2 * Rt[2], ly = w0 * Up[0] + w1 * Up[1] + w2 * Up[2], rho = Math.hypot(lx, ly);
      const q = (rho > 1e-6 ? th / rho : 1) * k, x = layout.cx + lx * q, y = layout.cy - ly * q;
      if (x < bx0 || x > bx1 || y < by0 || y > by1) continue;
      if (_nightSkyFieldPass && _nightSkyFieldSkip(x, y, 2)) continue;   // wholly on the other side of a photo's field
      const pa = th <= IN ? 1 : 1 - (th - IN) / (OUT - IN);
      const em = r[1] + _nightSkyExtinctionMag(el);
      const vis = vq.s ? _nightSkyVisWith(vq, em, (Math.atan2(u0, u1) * R2D + 360) % 360, el) : (em > vq.slider ? 0 : 1);
      if (!vis) continue;
      if (real && _nightSkyFieldLimit === null) { _nsStarsAdd(ctx, r, r[0], r[2], x, y, em, vis * pa, el); continue; }   // in a field they stay dots
      const key = Math.round(em * 100);
      let L = look.get(key);
      if (!L) look.set(key, (L = { r: _nightSkyStarSize(em), a: _nightSkyStarAlpha(em) }));
      const a = Math.round(L.a * _nightSkyDeepDim(r[1]) * vis * pa * 64);
      if (a <= 0) continue;
      let path = buckets.get(a);
      if (!path) buckets.set(a, (path = new Path2D()));
      if (L.r < 1) { const q2 = L.r * Math.sqrt(Math.PI); path.rect(x - q2 / 2, y - q2 / 2, q2, q2); }   // the disc's area
      else { path.moveTo(x + L.r, y); path.arc(x, y, L.r, 0, 2 * Math.PI); }
    }
    for (const [a, path] of buckets) { ctx.globalAlpha = Math.min(1, a / 64); ctx.fill(path); }
  }
  ctx.globalAlpha = 1;
}

function _nightSkyDrawPlanetConstellations(ctx, layout, drawLines, drawNames) {
  if (drawLines) {
    for (const c of _skyConstellations) {
      for (const line of c.lines) {
        _nightSkyPlanetStrokeRaDecRun(ctx, layout, line, 'rgba(120,160,220,0.55)');
      }
    }
  }
  if (drawNames) {
    ctx.fillStyle = 'rgba(160,190,230,0.85)';
    ctx.font = '10px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of _skyConstellations) {
      let sumX = 0, sumY = 0, nVisible = 0;
      for (const line of c.lines) {
        for (const [ra, dec] of line) {
          const p = _skyStarAzEl(ra, dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
          if (p.el < 0) continue;
          const proj = _nightSkyPlanetProject(layout, p.az, p.el);
          if (!proj.visible) continue;
          sumX += proj.x; sumY += proj.y; nVisible++;
        }
      }
      if (nVisible > 0) ctx.fillText(c.id, sumX / nVisible, sumY / nVisible);
    }
  }
}

// The Sun - Planetarium sub-mode's own equivalent of _nightSkyDrawSunPath/_nightSkyDrawSunDisc
// above (Sky Map sub-mode). The path needs its own horizon-crossing handling (parametrized by
// hourUT via the same _nightSkyBisectHorizon the RA/Dec content already uses - see
// _nightSkyPlanetStrokeRaDecRun's own comment) rather than reusing that function directly, since
// its parametrization is time, not RA/Dec; the point list is built once and stroked twice (outline,
// then fill) rather than rebuilt per pass, since each sample re-derives a real sun position.
function _nightSkyPlanetBuildSunPathPts() {
  const plotPts = [];
  let prev = null;   // {hourUT, el}
  for (const hourUT of _nightSkySunPassHours()) {
    const s = _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, hourUT);
    if (prev && (prev.el >= 0) !== (s.el >= 0)) {
      const h0 = prev.hourUT, h1 = hourUT;
      const cross = _nightSkyBisectHorizon(
        (t) => _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, h0 + (h1 - h0) * t),
        prev.el, s.el
      );
      plotPts.push({ az: cross.az, el: Math.max(0, cross.el), breakBefore: prev.el < 0 });
    }
    if (s.el >= 0) plotPts.push({ az: s.az, el: s.el, breakBefore: false });
    prev = { hourUT, el: s.el };
  }
  return plotPts;
}
function _nightSkyDrawPlanetSunPath(ctx, layout) {
  const pts = _nightSkyPlanetBuildSunPathPts();
  ctx.save();
  ctx.lineWidth = 3.5;
  _nightSkyPlanetStrokeRun(ctx, layout, pts, NIGHTSKY_SUN_PATH_COLOR_OUTLINE);
  ctx.lineWidth = 1.5;
  _nightSkyPlanetStrokeRun(ctx, layout, pts, NIGHTSKY_SUN_PATH_COLOR_FILL);
  ctx.restore();
}

function _nightSkyDrawPlanetSun(ctx, layout) {
  const s = _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const semi = _skySunSemiDiamDeg(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  if (!_nightSkyDiscAboveHorizon(s.el, semi)) return;
  const proj = _nightSkyPlanetProject(layout, s.az, s.el);
  if (!proj.visible) return;
  const r = _nightSkyPlanetDiscRadiusPx(layout, semi);
  ctx.save();
  _nightSkyClipToSky(ctx, layout);
  ctx.globalAlpha = proj.alpha;
  const prP = (az, el) => { const p = _nightSkyPlanetProject(layout, az, el); return p.visible ? p : null; };
  _moonEclipseClipSun(ctx, prP, r, _nightSkyPlanet3D.FOCAL * layout.scale * Math.PI / 180);   // render-moon.js
  _nightSkyPaintSun(ctx, proj.x, proj.y, r, s.el, _nightSkyRefrFlattening(s.el, semi), _nightSkyUpAngle(prP, s.az, s.el));
  ctx.restore();
}

// Astro-catalog "L" corner-bracket frame (build 40_1) - purely an orientation aid marking a
// catalog photo's true field on the sky (see _nightSkyFrameCorners above for the geometry), NOT
// warped/scaled to the photo itself. Reuses _nightSkyPlanetStrokeRaDecRun (same RA/Dec-in,
// rim-fade/horizon-aware stroking already used for the Equatorial grid/ecliptic/constellation
// lines) for each of the 8 short bracket-arm segments, so the frame fades at the dome's own rim
// and clips at the horizon exactly like everything else drawn here.
const NIGHTSKY_FRAME_COLOR = 'rgba(255,80,80,0.9)';   // matches #nightSkyFrameThumb's own red border (#ff5050)
// Strokes one short frame-bracket segment (two RA/Dec endpoints). Unlike
// _nightSkyPlanetStrokeRaDecRun (used for stars/constellation lines, which are genuinely not
// visible below the real horizon, and clips accordingly) - the astro-catalog frame is an
// orientation aid that should stay visible even where part of the photographed field dips below
// the horizon (the user's own request: "chci, aby byly vidět hranice snímku i pod horizontem" - a
// wide-angle/landscape shot often does dip below it). So this only respects the camera's own
// behind-view/rim-fade cutoff (proj.visible/proj.alpha, from the SAME projection everything else
// uses), never the horizon - the equidistant fisheye projection is continuous across el=0 anyway
// (drawn over the existing ground fill, _nightSkyDrawPlanetSkyGround, so it reads as "on the
// ground" there, not floating in empty space).
function _nightSkyDrawFrameSegment(ctx, layout, ra0, dec0, ra1, dec1, color) {
  const t = _nightSkyFrameTime();
  const azel0 = _skyStarAzEl(ra0, dec0, ...t);
  const azel1 = _skyStarAzEl(ra1, dec1, ...t);
  const p0 = _nightSkyPlanetProject(layout, azel0.az, azel0.el);
  const p1 = _nightSkyPlanetProject(layout, azel1.az, azel1.el);
  if (!p0.visible || !p1.visible) return;
  const baseAlpha = _sd3AlphaOf(color);
  ctx.strokeStyle = _sd3WithAlpha(color, baseAlpha * Math.min(p0.alpha, p1.alpha));
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.stroke();
}
// A calibrated photo's outline in screen space (_nightSkyCalibOutlineAzEl projected), null where the
// edge point is unmapped or the camera can't see it (the curve breaks there, never bridging the gap).
function _nightSkyCalibOutlineScreen(layout) {
  return _nightSkyCalibOutlineAzEl(_nightSkyActiveFrame).map((p) => {
    if (!p) return null;
    const q = _nightSkyPlanetProject(layout, p.az, p.el);
    return q.visible ? q : null;
  });
}
// ── A presented photo's field ──────────────────────────────────────────────────────────────────
// The presented photo whose outline is on the sky holds the Mag ≤ slider (_nightSkyMagHoldSync):
// a calibrated photo (all-sky circle or framed edge, _nightSkyCalibOutlineAzEl) or an uncalibrated
// framed one (its rectangle, _nightSkyFrameCorners); not an uncalibrated all-sky photo (no outline).
function _nightSkyFieldFrame() {
  const f = _nightSkyActiveFrame;
  if (!f || !nightSkyActive || nightSkyTopView !== 'visualization' || nightSkySubmode !== 'planetarium') return null;
  if (document.getElementById('nightSkyCanvas').style.display === 'none') return null;
  return _nightSkyFrameCalibrated(f) || f.kind === 'rect' ? f : null;
}
// The outline as horizon unit vectors at the frame's time, kept per frame and time: the calibrated
// edge's mapped points, or an uncalibrated frame's rectangle, NIGHTSKY_FIELD_EDGE_N points a side
// in its own tangent plane (as _nightSkyFrameCorners)
const NIGHTSKY_FIELD_EDGE_N = 24;
let _nsFieldOutline = { key: null, vs: null };
function _nightSkyFieldOutlineVecs(f) {
  const t = f.kind === 'allsky' || _nightSkyFrameCalibrated(f) ? null : _nightSkyFrameTime();
  const key = [f.id, t ? t.join(',') : 'cal'];
  // calibrated: the outline itself too - the photo's crop or, while the overlay shows the video, the
  // video's edge (_nightSkyCalibOutlineAzEl), so the field always matches the red frame
  // (the all-sky circle never changes and is built anew on each call: not compared)
  const cal = t || f.kind === 'allsky' ? null : _nightSkyCalibOutlineAzEl(f);
  if (_nsFieldOutline.f === f && _nsFieldOutline.key === key.join('|') && _nsFieldOutline.cal === cal) return _nsFieldOutline.vs;
  let azel;
  if (!t) azel = (cal || _nightSkyCalibOutlineAzEl(f)).filter(Boolean);
  else {
    const D2R = Math.PI / 180, hw = Math.tan(f.fovWDeg / 2 * D2R), hh = Math.tan(f.fovHDeg / 2 * D2R), rot = f.rotationDeg * D2R;
    const upE = Math.sin(rot), upN = Math.cos(rot), rightE = Math.cos(rot), rightN = -Math.sin(rot);
    const cs = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]];
    azel = [];
    for (let i = 0; i < 4; i++) {
      const a = cs[i], b = cs[(i + 1) % 4];
      for (let k = 0; k < NIGHTSKY_FIELD_EDGE_N; k++) {
        const u = k / NIGHTSKY_FIELD_EDGE_N, rx = a[0] + (b[0] - a[0]) * u, ry = a[1] + (b[1] - a[1]) * u;
        const q = _skyOffsetRaDec(f.raDeg, f.decDeg, rx * rightE + ry * upE, rx * rightN + ry * upN);
        azel.push(_skyStarAzEl(q.raDeg, q.decDeg, ...t));
      }
    }
  }
  const vs = azel.map(p => _skyDomeUnitVec(p.az, p.el));
  _nsFieldOutline = { f, key: key.join('|'), vs, cal };
  return vs;
}
// Is the horizon direction v inside the presented photo's field (used for the view's back point)
function _nightSkyFieldContains(f, v) {
  const az = (Math.atan2(v[0], v[1]) * 180 / Math.PI + 360) % 360, el = Math.asin(Math.max(-1, Math.min(1, v[2]))) * 180 / Math.PI;
  if (_nightSkyFrameCalibrated(f)) return !!_allskySkyToPhoto(f.calib, az, el, f.latDeg, false);
  return false;   // a framed photo is narrower than a hemisphere: never round the back of the view
}
// The field on the canvas while it holds the slider, else null: {path, rule} the clip of its inside,
// {outPath, outRule} of the rest, box (its bounding box on the canvas), cap (the sky round it, J2000,
// for the deep catalogue). The outline is projected with the Planetarium's equidistant law without
// its rim cut (points behind the view land far out), so it stays one closed curve; when the field
// holds the point right behind the view, its inside is the canvas outside that curve.
function _nightSkyFrameField(layout, w, h) {
  const H = _nightSkyMagHold, f = _nightSkyActiveFrame;
  if (!H.on || H.by !== 'frame' || H.key !== f || !f) return null;
  const vs = _nightSkyFieldOutlineVecs(f);
  if (vs.length < 3) return null;
  const C = _nightSkyPlanet3D, k = C.FOCAL * layout.scale;
  const back = _nightSkyFieldContains(f, [-C.FWD[0], -C.FWD[1], -C.FWD[2]]);
  // with the back point outside the field, points past the rim are pulled in to just beyond it
  // (their bearing kept) and neighbours there are joined along the rim, not by a chord
  const rimR = (NIGHTSKY_PLANET_FADE_OUTER + 0.01) * k;
  const poly = new Path2D();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, sx = 0, sy = 0, sz = 0, prevAng = null;
  vs.forEach((v, i) => {
    const th = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(v, C.FWD))));
    const lx = _sd3Dot(v, C.RIGHT), ly = _sd3Dot(v, C.UP), rho = Math.hypot(lx, ly), m = rho > 1e-9 ? th / rho : 0;
    let x = layout.cx + lx * m * k, y = layout.cy - ly * m * k;
    const clamp = !back && th > NIGHTSKY_PLANET_FADE_OUTER + 0.01;
    const ang = Math.atan2(-ly, lx);
    if (clamp) { x = layout.cx + rimR * Math.cos(ang); y = layout.cy + rimR * Math.sin(ang); }
    if (!i) poly.moveTo(x, y);
    else if (clamp && prevAng !== null) {
      let d = ang - prevAng;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      poly.arc(layout.cx, layout.cy, rimR, prevAng, prevAng + d, d < 0);
    } else poly.lineTo(x, y);
    prevAng = clamp ? ang : null;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    sx += v[0]; sy += v[1]; sz += v[2];
  });
  poly.closePath();
  const rest = new Path2D();
  rest.rect(0, 0, w, h);
  rest.addPath(poly);
  // the sky round the field: the outline's mean direction (or the back point's opposite) and the
  // largest angle to the outline, plus 1°
  let c = Math.hypot(sx, sy, sz) > 1e-6 ? [sx, sy, sz] : C.FWD.slice();
  const n = Math.hypot(...c); c = c.map(q => q / n);
  let half = 0;
  for (const v of vs) half = Math.max(half, Math.acos(Math.max(-1, Math.min(1, _sd3Dot(v, c)))) * 180 / Math.PI);
  if (back) half = 180;
  const cel = Math.asin(Math.max(-1, Math.min(1, c[2]))) * 180 / Math.PI, caz = (Math.atan2(c[0], c[1]) * 180 / Math.PI + 360) % 360;
  const j = _nightSkyJ2000Of(caz, cel);
  const F = back
    ? { path: rest, rule: 'evenodd', outPath: poly, outRule: 'nonzero', box: [0, 0, w, h], cap: { ra: j.ra, dec: j.dec, half: 180 } }
    : { path: poly, rule: 'nonzero', outPath: rest, outRule: 'evenodd',
      box: [Math.max(0, x0), Math.max(0, y0), Math.min(w, x1), Math.min(h, y1)], cap: { ra: j.ra, dec: j.dec, half: Math.min(180, half + 1) } };
  F.mask = _nightSkyFieldMaskOf(F, w, h);
  return F;
}
// A star trails photo's trails (render-nightsky-trails.js): under the frame's outline, or with
// the sky objects under a photo overlay (_nightSkyDrawPlanetarium; trailsDone then)
function _nightSkyDrawCatalogTrails(ctx, layout) {
  const f = _nightSkyActiveFrame;
  if (f && f.kind === 'rect' && f.trails && typeof _nsTrDrawTrails === 'function') _nsTrDrawTrails(ctx, layout);
}
function _nightSkyDrawCatalogFrame(ctx, layout, trailsDone) {
  if (!_nightSkyActiveFrame) return;
  const f = _nightSkyActiveFrame;
  if (!trailsDone) _nightSkyDrawCatalogTrails(ctx, layout);
  if (f.kind === 'allsky' || _nightSkyFrameCalibrated(f)) {
    if (!f.calib) return;   // not calibrated: nothing to outline
    // The photo's calibrated edge as one closed curve, in the brackets' own line (colour, width, the
    // projection's rim fade); each unbroken run is one path, at the faintest alpha along it.
    const pts = _nightSkyCalibOutlineScreen(layout), n = pts.length;
    const start = pts.indexOf(null);
    const closed = start === -1;
    const baseAlpha = _sd3AlphaOf(NIGHTSKY_FRAME_COLOR);
    ctx.save();
    ctx.lineWidth = 2;
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        ctx.strokeStyle = _sd3WithAlpha(NIGHTSKY_FRAME_COLOR, baseAlpha * Math.min(...run.map((q) => q.alpha)));
        ctx.beginPath();
        ctx.moveTo(run[0].x, run[0].y);
        for (let i = 1; i < run.length; i++) ctx.lineTo(run[i].x, run[i].y);
        if (closed) ctx.closePath();
        ctx.stroke();
      }
      run = [];
    };
    // with a gap, start right after it so no run wraps across the array's end
    for (let k = 1; k <= n; k++) {
      const q = pts[(start + k + n) % n];
      if (q) run.push(q); else flush();
    }
    flush();
    ctx.restore();
    return;
  }
  const { corners, arms } = _nightSkyFrameCorners(f.raDeg, f.decDeg, f.fovWDeg, f.fovHDeg, f.rotationDeg);
  ctx.save();
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const c = corners[i], [aPrev, aNext] = arms[i];
    _nightSkyDrawFrameSegment(ctx, layout, c.raDeg, c.decDeg, aPrev.raDeg, aPrev.decDeg, NIGHTSKY_FRAME_COLOR);
    _nightSkyDrawFrameSegment(ctx, layout, c.raDeg, c.decDeg, aNext.raDeg, aNext.decDeg, NIGHTSKY_FRAME_COLOR);
  }
  ctx.restore();
}

// Floating square thumbnail (#nightSkyFrameThumb, index.html/css/style.css) next to the frame -
// shown at its own native size (250px - the user's own thumbnail files are generated at that
// size, not scaled down), positioned every redraw so it NEVER overlaps the frame's own "L"
// bracket rectangle (the user's own explicit requirement) - not just a simple quadrant-flip
// around the centre point (fine at the old 64px size, but a 250px box needs to actually reason
// about the frame's on-screen extent, which can itself span most of the canvas for a wide-FOV
// shot like AUR06). Tries each of the 4 sides (right/left/below/above the frame's own projected
// bounding box) in order of how much on-screen room each one actually has, picks the first that
// fits the thumbnail fully on-screen; if none do (an extremely wide/tall frame leaves no side with
// enough room), falls back to whichever side has the most room - still placed OUTSIDE the frame's
// bounding box either way, just possibly clipped by the canvas edge in that rare case, which is
// the lesser of the two problems here. proj.x/proj.y are already in the same logical/CSS-pixel
// space #nightSkyFrameThumb's own left/top need (drawNightSky()'s w/h, both canvas and this
// element share #canvasContainer's top-left origin - see #nightSkyCanvas/#nightSkyFrameThumb,
// both position:absolute;inset-anchored there).
const NIGHTSKY_FRAME_THUMB_SIZE = 250, NIGHTSKY_FRAME_THUMB_GAP = 14;
// The thumbnail's side: 250px, on a phone (compact layout) a fifth of the canvas's shorter side
function _nsFrameThumbSize() {
  if (typeof _cmpIsOn !== 'function' || !_cmpIsOn()) return NIGHTSKY_FRAME_THUMB_SIZE;
  const c = document.getElementById('canvasContainer');
  return Math.max(56, Math.min(NIGHTSKY_FRAME_THUMB_SIZE, Math.round(Math.min(c.clientWidth, c.clientHeight) / 5)));
}
// Liang-Barsky line-clipping test, reused here just for its "does this segment touch this box"
// boolean - standard, exact (not an approximation) for whether a finite segment intersects an
// axis-aligned box, including the segment ending up fully inside it.
function _segIntersectsBox(x0, y0, x1, y1, bx0, by0, bx1, by1) {
  let tmin = 0, tmax = 1;
  const dx = x1 - x0, dy = y1 - y0;
  const p = [-dx, dx, -dy, dy], q = [x0 - bx0, bx1 - x0, y0 - by0, by1 - y0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; }
    else {
      const r = q[i] / p[i];
      if (p[i] < 0) { if (r > tmax) return false; if (r > tmin) tmin = r; }
      else { if (r < tmin) return false; if (r < tmax) tmax = r; }
    }
  }
  return true;
}
// The four outside positions round a bounding box, in the order tried: right, left, below, above;
// each centred on the box along its side and kept on-screen there.
function _nightSkyThumbSides(bx0, by0, bx1, by1, w, h) {
  const S = _nsFrameThumbSize(), G = NIGHTSKY_FRAME_THUMB_GAP;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const vCenter = clamp((by0 + by1) / 2 - S / 2, 0, h - S);   // kept on-screen; never moved past the frame's own edge
  const hCenter = clamp((bx0 + bx1) / 2 - S / 2, 0, w - S);
  return [
    { left: bx1 + G,     top: vCenter,     room: w - bx1, fits: bx1 + G + S <= w },
    { left: bx0 - G - S, top: vCenter,     room: bx0,     fits: bx0 - G - S >= 0 },
    { left: hCenter,     top: by1 + G,     room: h - by1, fits: by1 + G + S <= h },
    { left: hCenter,     top: by0 - G - S, room: by0,     fits: by0 - G - S >= 0 },
  ];
}
// All-sky or calibrated framed photo: a side of the outline's bounding box as for a rectangular
// photo; when none has room, a free corner of the canvas (bottom-right, bottom-left, top-right,
// top-left; the first whose box touches neither the outline nor, for an all-sky photo, the projected
// zenith), never the middle, which would cover the zenith or the framed photo; failing that, the
// side with the most room (possibly clipped by the canvas edge).
function _nightSkyOutlineThumbPlace(layout, w, h) {
  const pts = _nightSkyCalibOutlineScreen(layout), vis = pts.filter(Boolean);
  const calibrated = !!_nightSkyActiveFrame.calib;
  if (calibrated && !vis.length) return null;
  // not calibrated (no outline): the free corners only
  let sides = [];
  if (calibrated) {
    const bx0 = Math.min(...vis.map((p) => p.x)), bx1 = Math.max(...vis.map((p) => p.x));
    const by0 = Math.min(...vis.map((p) => p.y)), by1 = Math.max(...vis.map((p) => p.y));
    sides = _nightSkyThumbSides(bx0, by0, bx1, by1, w, h);
    const side = sides.find((s) => s.fits);
    if (side) return side;
  }
  const S = _nsFrameThumbSize(), n = pts.length;
  const segs = [];
  for (let i = 0; i < n; i++) if (pts[i] && pts[(i + 1) % n]) segs.push([pts[i], pts[(i + 1) % n]]);
  const z = _nightSkyActiveFrame.kind === 'allsky' ? _nightSkyPlanetProject(layout, 0, 90) : { visible: false };
  const corners = [[w - S, h - S], [0, h - S], [w - S, 0], [0, 0]];
  for (const [left, top] of corners) {
    if (z.visible && z.x >= left && z.x <= left + S && z.y >= top && z.y <= top + S) continue;
    if (segs.some(([a, b]) => _segIntersectsBox(a.x, a.y, b.x, b.y, left, top, left + S, top + S))) continue;
    return { left, top };
  }
  return sides.length ? sides.reduce((a, b) => (b.room > a.room ? b : a)) : { left: w - S, top: h - S };
}
function _nightSkyUpdateFrameThumb(layout, w, h) {
  const el = document.getElementById('nightSkyFrameThumb');
  const f = _nightSkyActiveFrame;
  if (!f) { el.style.display = 'none'; return; }
  if (f.kind === 'allsky' || _nightSkyFrameCalibrated(f)) {
    // the photo laid over the sky (render-nightsky-allsky.js) takes the thumbnail's place; switching
    // the overlay off brings it back, and with it the click to the full photo
    if (typeof _nsAllsky !== 'undefined' && _nsAllsky.on && _nsAllskyFrame() === f && f !== _nsAllskyFailedFrame) {
      el.style.display = 'none';
      return;
    }
    const place = _nightSkyOutlineThumbPlace(layout, w, h);
    if (!place) { el.style.display = 'none'; return; }
    if (el.src.indexOf(f.thumbnail) === -1) el.src = f.thumbnail;   // avoid re-decoding on every redraw
    el.style.width = el.style.height = _nsFrameThumbSize() + 'px';
    el.style.left = place.left + 'px';
    el.style.top = place.top + 'px';
    el.style.display = 'block';
    return;
  }
  // No horizon check here either (see _nightSkyDrawFrameSegment's own comment) - the thumbnail
  // should stay put next to the frame even while its centre is below the horizon, only actually
  // disappearing once the camera itself can't see that direction at all (proj.visible).
  const ft = _nightSkyFrameTime();
  const centerAzEl = _skyStarAzEl(f.raDeg, f.decDeg, ...ft);
  const centerProj = _nightSkyPlanetProject(layout, centerAzEl.az, centerAzEl.el);
  if (!centerProj.visible) { el.style.display = 'none'; return; }

  // The frame's own on-screen bounding box, from whichever of its 4 corners are actually visible
  // (a corner can legitimately fall behind the camera for a very wide FOV even while the centre
  // itself is visible) - falls back to just the centre point if none are (degenerate, shouldn't
  // normally happen). Also the 8 short "L" bracket segments themselves, in screen space - the
  // frame's REAL boundary (only near its 4 corners, not a full outline - see
  // _nightSkyFrameCorners/NIGHTSKY_FRAME_L_FRAC), needed for the inside-the-frame placement below.
  const { corners, arms } = _nightSkyFrameCorners(f.raDeg, f.decDeg, f.fovWDeg, f.fovHDeg, f.rotationDeg);
  const projOf = (pt) => {
    const azel = _skyStarAzEl(pt.raDeg, pt.decDeg, ...ft);
    return _nightSkyPlanetProject(layout, azel.az, azel.el);
  };
  const cornerProjs = corners.map(projOf);
  const bracketSegments = [];
  const footprintPts = [];   // every point that can actually appear as part of a drawn bracket -
                              // corners AND arm endpoints, needed below for a bbox that genuinely
                              // contains the whole frame (see the comment on that bbox use)
  for (let i = 0; i < 4; i++) {
    if (!cornerProjs[i].visible) continue;
    footprintPts.push(cornerProjs[i]);
    for (const armPt of arms[i]) {
      const ap = projOf(armPt);
      if (ap.visible) { bracketSegments.push([cornerProjs[i].x, cornerProjs[i].y, ap.x, ap.y]); footprintPts.push(ap); }
    }
  }
  // The frame's own on-screen bounding box - deliberately built from EVERY footprint point (corners
  // AND arm endpoints), not just the 4 corners: the arms are their own independent RA/Dec->Az/El->
  // screen projection, not a screen-space interpolation between corners, so under extreme rotation/
  // near-pole geometry an arm point CAN land outside the convex hull of the 4 corners alone - a
  // corners-only bbox found this way (a real "outside" placement that turned out to still clip a
  // bracket segment, caught via a multi-camera-angle stress test) understates the frame's true
  // extent in exactly that case.
  const pts = footprintPts.length ? footprintPts : [centerProj];
  const bx0 = Math.min(...pts.map((p) => p.x)), bx1 = Math.max(...pts.map((p) => p.x));
  const by0 = Math.min(...pts.map((p) => p.y)), by1 = Math.max(...pts.map((p) => p.y));

  if (el.src.indexOf(f.thumbnail) === -1) el.src = f.thumbnail;   // avoid re-decoding on every redraw

  const S = _nsFrameThumbSize();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const outsideSides = _nightSkyThumbSides(bx0, by0, bx1, by1, w, h);
  let chosen = outsideSides.find((s) => s.fits);
  if (!chosen) {
    // No side has room OUTSIDE the frame (a wide-FOV shot's bbox can span most of the canvas) -
    // the user's own explicit allowance: "u širokoúhlých fotek může být náhled i uvnitř rámu, jen
    // nesmí překrývat hranice" (may sit INSIDE the frame there, as long as it doesn't overlap the
    // boundary itself). Centred on the frame's own true centre point - maximally far from all 4
    // corner brackets for a reasonably-proportioned wide frame - kept on-screen, then checked
    // against every bracket segment via exact line-vs-box intersection, not just assumed clear.
    const insideLeft = clamp(centerProj.x - S / 2, 0, w - S);
    const insideTop = clamp(centerProj.y - S / 2, 0, h - S);
    const insideRight = insideLeft + S, insideBottom = insideTop + S;
    const hitsABracket = bracketSegments.some(([x0, y0, x1, y1]) =>
      _segIntersectsBox(x0, y0, x1, y1, insideLeft, insideTop, insideRight, insideBottom));
    if (!hitsABracket) chosen = { left: insideLeft, top: insideTop };
  }
  if (!chosen) {
    // Last resort - neither an outside side nor the centred-inside placement worked (frame too
    // small/narrow even for that, or an odd enough shape that the centre still clips a bracket) -
    // still placed outside the bbox on whichever side has the most room, just possibly clipped by
    // the canvas edge in this rare case - the same trade-off this whole fallback chain has always
    // made: never re-overlap the frame's own boundary to force an on-screen fit.
    chosen = outsideSides.reduce((a, b) => (b.room > a.room ? b : a));
  }
  el.style.width = el.style.height = _nsFrameThumbSize() + 'px';
  el.style.left = chosen.left + 'px';
  el.style.top = chosen.top + 'px';
  el.style.display = 'block';
}
document.getElementById('nightSkyFrameThumb').addEventListener('click', () => {
  if (_nightSkyActiveFrame) _nightSkyOpenPhotoModal(_nightSkyActiveFrame.full, _nightSkyActiveFrame.video);
});
// The thumbnail is shown, hidden and moved from several places (positioning each redraw, leaving
// Planetarium, data not loaded yet...), so its ▶ badge simply mirrors whatever its style ends up as,
// pinned to the photo's top-right corner, 6px in from inside the thumbnail's border - the same
// spot as on the catalog tiles (.catalog-tile .video-badge).
function _nightSkySyncVideoBadge() {
  const t = document.getElementById('nightSkyFrameThumb'), b = document.getElementById('nightSkyFrameVideoBadge');
  const show = t.style.display === 'block' && !!(_nightSkyActiveFrame && _nightSkyActiveFrame.video);
  b.style.display = show ? 'flex' : 'none';
  if (!show) return;
  const inset = t.clientLeft + 6;   // clientLeft = border width
  b.style.left = (parseFloat(t.style.left) + t.offsetWidth - inset - b.offsetWidth) + 'px';
  b.style.top = (parseFloat(t.style.top) + inset) + 'px';
}
new MutationObserver(_nightSkySyncVideoBadge)
  .observe(document.getElementById('nightSkyFrameThumb'), { attributes: true, attributeFilter: ['style'] });

// Fullscreen photo modal - same pattern/CSS as Eclipse's own gallery modal
// (_eclipseOpenGalleryModal/_eclipseCloseGalleryModal, js/render-eclipse.js), sharing the
// .photo-modal/.photo-modal-body/.photo-modal-img/.photo-modal-close CSS classes but with its own
// #nightSkyGalleryModal id/DOM (index.html) for this file's own JS to target independently.
// With a video (catalog "video" field) the modal gets a PHOTO | VIDEO switch, opens on the photo
// and becomes a fixed stage in the video's aspect ratio (.photo-modal-body.stage), so neither the
// switch nor starting playback resizes it. Only the video's metadata loads on open (a few kB with
// the index at the start of the file) - enough for its real aspect ratio and, via the #t media
// fragment, its first frame as the preview (Safari otherwise shows nothing before play). It never
// autoplays, pauses when switching back to PHOTO and is fully released when the modal closes.
let _nightSkyModalVideoSrc = null;
function _nightSkyModalShow(which) {
  const img = document.getElementById('nightSkyGalleryModalImg'), vid = document.getElementById('nightSkyGalleryModalVideo');
  const video = which === 'video' && !!_nightSkyModalVideoSrc;
  img.hidden = video;
  vid.hidden = !_nightSkyModalVideoSrc;   // with a video it stays displayed under the photo (see the CSS)
  if (!video) vid.pause();
  document.querySelectorAll('#nightSkyModalSwitch .ns-btn').forEach(b => b.classList.toggle('active', b.dataset.show === (video ? 'video' : 'photo')));
}
function _nightSkyOpenPhotoModal(src, videoSrc) {
  document.getElementById('nightSkyGalleryModalImg').src = src;
  _nightSkyModalVideoSrc = videoSrc || null;
  document.getElementById('nightSkyModalSwitch').hidden = !_nightSkyModalVideoSrc;
  const body = document.getElementById('nightSkyGalleryModalBody');
  body.classList.toggle('stage', !!_nightSkyModalVideoSrc);
  body.style.removeProperty('--ar');   // 16:9 and 1280 px until the metadata says otherwise
  body.style.removeProperty('--vw');
  if (_nightSkyModalVideoSrc) {
    const vid = document.getElementById('nightSkyGalleryModalVideo');
    vid.onloadedmetadata = () => {
      if (!vid.videoWidth || !vid.videoHeight) return;
      body.style.setProperty('--ar', vid.videoWidth + ' / ' + vid.videoHeight);
      body.style.setProperty('--vw', vid.videoWidth + 'px');   // at most 1:1, never upscaled
    };
    vid.src = _nightSkyModalVideoSrc + '#t=0.001';
  }
  _nightSkyModalShow('photo');
  document.getElementById('nightSkyGalleryModal').classList.add('visible');
}
function _nightSkyClosePhotoModal() {
  document.getElementById('nightSkyGalleryModal').classList.remove('visible');
  document.getElementById('nightSkyGalleryModalImg').src = '';   // release the (possibly large) image once closed
  const vid = document.getElementById('nightSkyGalleryModalVideo');
  vid.onloadedmetadata = null;
  vid.pause(); vid.removeAttribute('src'); vid.load();   // stop the download too
  vid.hidden = true;
  document.getElementById('nightSkyGalleryModalBody').classList.remove('stage');
  _nightSkyModalVideoSrc = null;
}
document.getElementById('nightSkyModalSwitch').addEventListener('click', (e) => {
  const b = e.target.closest('.ns-btn');
  if (b) _nightSkyModalShow(b.dataset.show);
});
document.getElementById('btnNightSkyGalleryModalClose').addEventListener('click', _nightSkyClosePhotoModal);
document.getElementById('nightSkyGalleryModal').addEventListener('click', (e) => {
  if (e.target.id === 'nightSkyGalleryModal') _nightSkyClosePhotoModal();   // backdrop click only
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('nightSkyGalleryModal').classList.contains('visible')) _nightSkyClosePhotoModal();
});

// fieldPass: Equipment's field drawn again inside its shapes (render-nightsky-equipment.js): only
// the drawing, without the picker's lock, the photo thumbnail or the photo overlay.
// A presented Catalog photo's field (_nightSkyFrameField, while it holds the Mag ≤ slider): what
// reads the limit is drawn at the sky's limit outside the field's outline and at the field's limit
// inside it (two complementary clips; the ground and the sky's colour once, unclipped), before the
// overlay and the lines, names and marks, so nothing is drawn twice; no mask outside.
function _nightSkyDrawPlanetarium(ctx, w, h, fieldPass) {
  if (!_skyDataLoaded) {
    if (fieldPass) return;
    ctx.fillStyle = '#8899aa';
    ctx.font = '14px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Night Sky – loading data…', w / 2, h / 2);
    document.getElementById('nightSkyFrameThumb').style.display = 'none';
    return;
  }

  if (!fieldPass) { _nightSkyPickerApplyLock(); _nsScopePick(); }   // _nsScopePick: render-nightsky-atoll.js
  _nightSkyUpdatePlanetCamera();
  const layout = _nightSkyPlanetLayout(w, h);

  const showGrid = document.getElementById('chkNightSkyGrid').checked;
  const showEquatorial = document.getElementById('chkNightSkyEquatorial').checked;
  const showEcliptic = document.getElementById('chkNightSkyEcliptic').checked;
  const showLines = document.getElementById('chkNightSkyLines').checked;
  const showNames = document.getElementById('chkNightSkyNames').checked;
  const showStars = document.getElementById('chkNightSkyStars').checked;
  const showSun = document.getElementById('chkNightSkySun').checked;
  const showMoon = document.getElementById('chkNightSkyMoon').checked;
  const showDso = _dsoShown();   // render-deepsky.js

  // A calibrated photo laid over the sky (render-nightsky-allsky.js) covers the sky objects (Milky
  // Way, stars, deep sky symbols, planets, Sun, Moon, star trails); the grids, the constellation
  // lines, the paths, the horizon, the names and the marks are drawn over it. Without it the
  // grids and lines lie under the stars.
  const overlay = !fieldPass && typeof _nsAllskyWillDraw === 'function' && _nsAllskyWillDraw();
  // The Atoll's islets stand in front of an all-sky photo, which is the sky, and under a framed one,
  // which has a landscape of its own
  const landUnder = overlay && _nightSkyActiveFrame.kind !== 'allsky';
  const lines = () => {
    if (showGrid) _nightSkyDrawPlanetGrid(ctx, layout);
    if (showEquatorial) _nightSkyDrawPlanetEquatorialGrid(ctx, layout);
    if (showEcliptic) _nightSkyDrawPlanetEcliptic(ctx, layout);
    // Constellation names (Labels) only together with their lines.
    if (showLines) _nightSkyDrawPlanetConstellations(ctx, layout, true, showNames);
  };
  const paths = () => {
    if (showSun && showNightSkySunPath) _nightSkyDrawPlanetSunPath(ctx, layout);
    if (showMoon && showNightSkyMoonPath) _nightSkyDrawPlanetMoonPath(ctx, layout);
  };
  const field = fieldPass ? null : _nightSkyFrameField(layout, w, h);
  // What reads the limit, f(), drawn at the sky's limit outside a photo's field and at the field's
  // inside it (two complementary clips; each skips what lies wholly on the other side,
  // _nightSkyFieldPass), or once without a field. The names of each side are collected on that
  // side (planets: render-planets.js; deep sky: render-deepsky.js) and drawn once, by the side
  // their object lies on (_nightSkyFieldNames).
  const outNames = { pl: [], dso: [] }, inNames = { pl: [], dso: [] };
  const defer = overlay || !!field;   // the names wait: for the overlay, or to be drawn once with a field
  const limited = (f) => {
    if (!field) {
      _planetLabelsDeferred = defer ? outNames.pl : null; _dsoLabelsDeferred = defer ? outNames.dso : null;
      try { f(); } finally { _planetLabelsDeferred = null; _dsoLabelsDeferred = null; }
      return;
    }
    ctx.save();
    ctx.clip(field.outPath, field.outRule);
    _nightSkyFieldPass = { side: 'out', mask: field.mask }; _planetLabelsDeferred = outNames.pl; _dsoLabelsDeferred = outNames.dso;
    try { f(); } finally { _nightSkyFieldPass = null; _planetLabelsDeferred = null; _dsoLabelsDeferred = null; ctx.restore(); }
    ctx.save();
    ctx.clip(field.path, field.rule);
    _nightSkyFieldLimit = _nightSkyMagHold.field; _nightSkyFieldBox = field.box; _nightSkyFieldCap = field.cap;
    _planetLabelsDeferred = inNames.pl; _dsoLabelsDeferred = inNames.dso; _nightSkyFieldPass = { side: 'in', mask: field.mask };
    try { f(); } finally {
      _nightSkyFieldLimit = null; _nightSkyFieldBox = null; _nightSkyFieldCap = null; _nightSkyFieldPass = null;
      _planetLabelsDeferred = null; _dsoLabelsDeferred = null; ctx.restore();
    }
  };
  const names = () => {
    if (!defer) return;
    const d = ctx.getTransform().a, inside = field ? (x, y) => ctx.isPointInPath(field.path, x * d, y * d, field.rule) : () => false;
    _planetLabelsDraw(ctx, outNames.pl.filter(a => !inside(a[0], a[1])).concat(inNames.pl.filter(a => inside(a[0], a[1]))));
    if (typeof _dsoLabelsDraw === 'function') _dsoLabelsDraw(ctx, outNames.dso.filter(a => !inside(a[5], a[6])).concat(inNames.dso.filter(a => inside(a[5], a[6]))));
  };
  // The sky's ground and colour once (they do not read the limit), then the objects, farthest
  // first: planets beyond the Sun, the Sun, planets nearer than it (a transit), the Moon
  try {
    _nightSkyDrawPlanetSkyGround(ctx, layout, w, h);
    if (_glowShown()) _glowDrawPlanetarium(ctx, w, h, layout);   // the sky's colour under Real world, render-skyglow.js
    limited(() => { if (_mwShown()) _mwDrawPlanetarium(ctx, w, h, layout); });   // render-milkyway.js
    if (!overlay) lines();
    limited(() => {
      if (showStars) { _nightSkyDrawPlanetStars(ctx, layout); _nsStarsPassEnd(ctx); }
      if (showDso) _dsoDrawPlanetarium(ctx, layout, overlay ? 'symbols' : undefined);
    });
    if (!overlay) paths();
    limited(() => _nightSkyDrawPlanetPlanets(ctx, layout, 'behind'));
    if (showSun) _nightSkyDrawPlanetSun(ctx, layout);
    limited(() => _nightSkyDrawPlanetPlanets(ctx, layout, 'front'));
    if (showMoon) _nightSkyDrawPlanetMoon(ctx, layout);   // after the Sun, so it covers it in an eclipse
    if (overlay) {
      _nightSkyDrawCatalogTrails(ctx, layout);   // with the objects, under the photo
      if (landUnder) { _nsFwDraw(ctx, layout); _nsAtollDraw(ctx, layout, w, h); }
      _nsAllskyDraw(ctx, w, h, _nsAllsky.moving);
      lines();
      if (showDso) limited(() => _dsoDrawPlanetarium(ctx, layout, 'labels'));
    }
  } finally {   // also after a throw: the names never stay held
    names();
  }
  if (overlay) paths();
  if (!landUnder) { _nsFwDraw(ctx, layout); _nsAtollDraw(ctx, layout, w, h); }   // the islets, in front of the sky and its objects, render-nightsky-atoll.js
  if (!fieldPass) _nsBonSync(layout, w, h);   // render-nightsky-bonfire.js
  _nightSkyDrawPlanetHorizon(ctx, layout);   // the line with the Az/Alt grid, the letters with Labels
  _nightSkyDrawPlanetGridLabels(ctx, layout);
  _nightSkyDrawPlanetBodyLabels(ctx, layout);
  if (!fieldPass) _nsMetDrawRadiants(ctx, layout);   // render-nightsky-meteors.js
  _nightSkyPickerDrawMarker(ctx, layout);
  _nightSkyDrawCatalogFrame(ctx, layout, overlay);
  if (!fieldPass) { _nightSkyUpdateFrameThumb(layout, w, h); _nsStarsFinish(layout, w, h); }
}

// Drag-to-look-around (mouse + touch, via Pointer Events - same setPointerCapture pattern as the
// time strip's own drag handling above) + mouse-wheel-to-zoom, both active only while Night Sky is
// showing and Planetarium is the selected sub-mode. Axis sense/constants match Sky Dome's own
// Planetarium drag block (render-skydome.js) exactly, so the two views feel identical to use.
(function () {
  const cv = document.getElementById('nightSkyCanvas');
  let dragging = false, lastX = 0, lastY = 0;

  // A move turns the camera by the difference of the directions under the pointer (as Stellarium);
  // off the projection the rate-based turn instead. (grab: kept for the press itself.)
  let grab = null;
  function dragStart(x, y) {
    if (typeof _nsFolStop === 'function') _nsFolStop();   // a hand on the sky ends following the phone
    dragging = true;
    lastX = x; lastY = y;
    grab = anchorAt({ x, y });
    grab.hit = _nightSkyPlanetPixelToAzEl(_nightSkyPlanetLayout(grab.w, grab.h), grab.x, grab.y);
    cv.style.cursor = 'grabbing';
  }
  function dragMove(x, y) {
    if (!dragging) return;
    const dx = x - lastX, dy = y - lastY;
    lastX = x; lastY = y;
    if (_nightSkyPicker.lock) return;   // the view is held on the picked point
    if (typeof _nsTrLocking === 'function' && _nsTrLocking()) return;   // star trails: the camera stays pointed
    if (typeof _nsAllskyMove === 'function') _nsAllskyMove();   // the photo overlay at its lower resolution
    // As Stellarium: the directions under the pointer's last and present place, both in the view as
    // it is, and the camera turned by their difference in azimuth and altitude (the altitude within
    // its limits). Near the centre the sky follows the pointer; nothing is solved, so nothing jumps.
    const a1 = anchorAt({ x, y }), L = _nightSkyPlanetLayout(a1.w, a1.h);
    const p0 = _nightSkyPlanetPixelToAzEl(L, a1.x - dx, a1.y - dy), p1 = _nightSkyPlanetPixelToAzEl(L, a1.x, a1.y);
    if (p0 && p1) {
      const D2R = Math.PI / 180, CAP = NIGHTSKY_PLANET_DRAG_CAP;
      let dAz = (((p0.az - p1.az) % 360) + 540) % 360 - 180;   // the short way round
      dAz = Math.max(-CAP, Math.min(CAP, dAz * D2R));          // near the zenith azimuths spread: no spin
      const dEl = Math.max(-CAP, Math.min(CAP, (p0.el - p1.el) * D2R));
      _nightSkyPlanet3D.camAz += dAz;
      _nightSkyPlanet3D.camEl = Math.max(-NIGHTSKY_PLANET_EL_MAX, Math.min(NIGHTSKY_PLANET_EL_MAX, _nightSkyPlanet3D.camEl + dEl));
      _nightSkyUpdatePlanetCamera();
      _nightSkyDrawSoon();
      return;
    }
    // Divided by zoom so the sky keeps following the pointer at 8x instead of racing past it.
    const z = _nightSkyPlanet3D.zoom;
    _nightSkyPlanet3D.camAz -= dx * 0.005 / z;
    _nightSkyPlanet3D.camEl = Math.max(-NIGHTSKY_PLANET_EL_MAX, Math.min(NIGHTSKY_PLANET_EL_MAX, _nightSkyPlanet3D.camEl + dy * 0.004 / z));
    _nightSkyUpdatePlanetCamera();
    _nightSkyDrawSoon();
  }
  function dragEnd() {
    if (!dragging) return;
    dragging = false;
    cv.style.cursor = _nightSkyPicker.active ? 'crosshair' : 'default';
  }

  // Two fingers pinch-zoom (Pointer Events, any pointer type): the zoom at their first spread,
  // times the change of their distance; a lone finger then only drags again after a new touch.
  const pts = new Map();
  let pinch = null;
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  // the zoom's anchor (setNightSkyPlanetZoom): a client point turned into canvas CSS px
  function anchorAt(p) {
    const r = cv.getBoundingClientRect(), dpr = cv._res || 1;
    return { x: p.x - r.left, y: p.y - r.top, w: cv.width / dpr, h: cv.height / dpr };
  }
  cv.addEventListener('pointerdown', (e) => {
    if (!nightSkyActive || nightSkySubmode !== 'planetarium') return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic/test events lack a real pointer session */ }
    e.preventDefault();
    if (pts.size === 2) { dragEnd(); pinch = { d: spread(), z: _nightSkyPlanet3D.zoom }; return; }
    if (pts.size > 2) return;
    if (_nightSkyPicker.active) { _nightSkyPickerPick(e); return; }
    dragStart(e.clientX, e.clientY);
  });
  cv.addEventListener('pointermove', (e) => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2 && typeof _nsAllskyMove === 'function') _nsAllskyMove();
    if (pinch) { if (pts.size === 2) setNightSkyPlanetZoom(pinch.z * spread() / pinch.d, anchorAt(mid()), true); return; }
    dragMove(e.clientX, e.clientY);
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    dragEnd();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  // Safari's own pinch (page zoom) would fight the views' pinch (here, Globe); the CSS
  // touch-action: none covers the other browsers
  cv.addEventListener('gesturestart', (e) => e.preventDefault());

  // One tick = an eighth of an octave (x2^(1/8)), matching the slider's log scale: ~43 ticks from
  // 0.5x to 20x. The exponent is snapped to whole eighths so repeated ticks don't drift. The sky
  // under the cursor stays under it (the pinch keeps the point between the two fingers).
  cv.addEventListener('wheel', (e) => {
    if (!nightSkyActive || nightSkySubmode !== 'planetarium') return;
    e.preventDefault();
    if (typeof _nsAllskyMove === 'function') _nsAllskyMove();
    const eighths = Math.round(Math.log2(_nightSkyPlanet3D.zoom) * 8) - Math.sign(e.deltaY);
    setNightSkyPlanetZoom(Math.pow(2, eighths / 8), anchorAt({ x: e.clientX, y: e.clientY }), true);
  }, { passive: false });
})();

// ─── Planetarium RA/Dec picker ──────────────────────────────────────────────────────────────────
// Round red-crosshair button bottom-right of Planetarium (#btnNightSkyPicker). Active: the cursor is
// a crosshair and #nightSkyPickerBox follows it with the RA/Dec under it (above the horizon only).
// A click above the horizon locks the view on that fixed RA/Dec point: the camera is re-aimed at it
// on every redraw (_nightSkyPickerApplyLock), so it stays centred through the time strip, the Play
// animation, a location change or a zoom; dragging the view does nothing while locked. A further
// click moves the lock to a new point; switching the button off drops it. Smooth time changes
// (strip drag, strip wheel, animation) stop exactly where the point reaches the horizon
// (_nightSkyPickerClampJD); a jump that lands it below (date/year controls, SET NOW, Location)
// releases the lock instead - the picker stays on for a new pick. Unavailable while a Catalog
// photo is presented (_nightSkyUpdatePresentationLock), and switched off whenever Planetarium
// isn't showing. A small red crosshair marks the locked point. The search (render-search.js) locks
// the same way on the object picked, with its name beside the crosshair; a body that moves on the
// sky (the Sun, the Moon, a planet) brings its own position, at(). Near a named object (the Sun,
// the Moon, a planet, a star with a proper name, a deep sky object; _nsSnapFind in render-search.js)
// the box adds its name and type, and a click locks on the object itself as the search does.
const _nightSkyPicker = { active: false, lock: null };   // lock: {ra, dec} (J2000 deg) | {at} , label? | null
// Az/El of the locked point at a given instant: a J2000 point precessed to that date, like a star,
// or the body's own position.
function _nightSkyPickerAzElAt(year, month, day, hourUT) {
  const L = _nightSkyPicker.lock;
  return L.at ? L.at(year, month, day, hourUT) : _skyStarAzEl(L.ra, L.dec, year, month, day, hourUT);
}
function _nightSkyPickerSetActive(on) {
  _nightSkyPicker.active = on;
  if (!on) _nightSkyPicker.lock = null;
  if (!on && !_nightSkyCursorOnSky && nightSkyActive) _nightSkyClearReadout();
  const btn = document.getElementById('btnNightSkyPicker');
  btn.classList.toggle('active', on);
  btn.setAttribute('aria-pressed', String(on));
  document.getElementById('nightSkyCanvas').style.cursor = on ? 'crosshair' : 'default';
  if (!on) document.getElementById('nightSkyPickerBox').style.display = 'none';
  if (nightSkyActive) drawNightSky();
  else if (typeof _nsEqChips === 'function') _nsEqChips();   // no lock, no object chip
}
document.getElementById('btnNightSkyPicker').addEventListener('click', (e) => {
  e.stopPropagation();
  _nightSkyPickerSetActive(!_nightSkyPicker.active);
});
function _nightSkyLstNow() {
  return _skySiderealTimeHours(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT, lonHemisphere * LONG);
}
function _nightSkyLatSigned() {
  return hemisphere * (LAT === 0 ? 0.1 : LAT === 90 ? 89.9 : LAT);
}
// Canvas pointer event -> {az, el, ra, dec} under it, or null outside the projected sphere.
function _nightSkyPickerHit(e) {
  if (nightSkySubmode === 'globe') return _nsGlobePickerHit(e);   // render-nightsky-globe.js
  const cv = document.getElementById('nightSkyCanvas');
  const dpr = cv._res || 1, rect = cv.getBoundingClientRect();
  const layout = _nightSkyPlanetLayout(cv.width / dpr, cv.height / dpr);
  const hit = _nightSkyPlanetPixelToAzEl(layout, e.clientX - rect.left, e.clientY - rect.top);
  if (!hit) return null;
  const eq = _skyAzElToRaDec(hit.az, hit.el, _nightSkyLstNow(), _nightSkyLatSigned());   // of date
  const j = _moonPrecessToJ2000(eq.ra, eq.dec, _moonJDE(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT));
  return { az: hit.az, el: hit.el, ra: j.ra, dec: j.dec, px: e.clientX - rect.left, py: e.clientY - rect.top };
}
function _nightSkyPickerPick(e) {
  const hit = _nightSkyPickerHit(e);
  if (!hit || hit.el < 0) return;   // only above the horizon
  // a named object near the cursor (render-search.js): locked on itself, as the search does;
  // otherwise the point under the cursor
  const snap = _nsSnapFind(hit, e), globe = nightSkySubmode === 'globe';
  _nightSkyPicker.lock = snap ? (globe ? snap.e.globeLock : snap.e.lock) : { ra: hit.ra, dec: hit.dec };
  if (globe) _nsGlobePickerRetarget();   // hold it where it was clicked (a snapped object where it is)
  document.getElementById('nightSkyPickerBox').style.display = 'none';
  drawNightSky();
}
// Sexagesimal, same notation as filelist_astro.json: 10h41m00s / +41°16'00". Rounded once on the
// total seconds, so 59.6s carries into the next minute instead of printing "60s".
function _nightSkyFmtRaHMS(raDeg) {
  const t = Math.round(((raDeg / 15) % 24 + 24) % 24 * 3600) % 86400;
  const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), sec = t % 60;
  return h + 'h' + String(m).padStart(2, '0') + 'm' + String(sec).padStart(2, '0') + 's';
}
function _nightSkyFmtDecDMS(decDeg) {
  const t = Math.round(Math.abs(decDeg) * 3600);
  const d = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), sec = t % 60;
  return (decDeg < 0 ? '−' : '+') + d + '°' + String(m).padStart(2, '0') + "'" + String(sec).padStart(2, '0') + '"';
}
// Re-aims the camera at the locked point (called at the top of every Planetarium draw). camEl keeps
// the drag handler's own [0, 90deg - 0.02] clamp, so a point within ~1.15 deg of the zenith sits
// just off centre. A point already below the horizon (after a jump) releases the lock.
function _nightSkyPickerApplyLock() {
  const L = _nightSkyPicker.lock;
  if (!L) return;
  const p = _nightSkyPickerAzElAt(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  if (p.el < 0) {
    _nightSkyPicker.lock = null;
    if (!_nightSkyCursorOnSky) _nightSkyClearReadout();
    return;
  }
  _nightSkyPlanet3D.camAz = p.az * Math.PI / 180;
  _nightSkyPlanet3D.camEl = Math.max(0, Math.min(Math.PI / 2 - 0.02, p.el * Math.PI / 180));
}
// Elevation of the locked point at a Julian Date (UT).
function _nightSkyPickerElAt(jd) {
  const r = _skyFromJulianDateUT(jd);
  return _nightSkyPickerAzElAt(r.year, r.month, r.day, r.hourUT).el;
}
// Smooth time step jdFrom -> jdTo: with a lock, returns the last instant on the way at which the
// locked point is still at or above the horizon (bisected to ~0.1 s) and stopped:true when it cut
// the step short; without a lock (or if the point is somehow already below), jdTo unchanged.
function _nightSkyPickerClampJD(jdFrom, jdTo) {
  if (nightSkySubmode === 'globe') return { jd: jdTo, stopped: false };   // no horizon to stop at there
  if (!_nightSkyPicker.lock || _nightSkyPickerElAt(jdTo) >= 0) return { jd: jdTo, stopped: false };
  if (_nightSkyPickerElAt(jdFrom) < 0) return { jd: jdTo, stopped: false };
  let lo = jdFrom, hi = jdTo;   // el(lo) >= 0 > el(hi)
  for (let i = 0; i < 40 && Math.abs(hi - lo) > 1e-6; i++) {
    const m = (lo + hi) / 2;
    if (_nightSkyPickerElAt(m) >= 0) lo = m; else hi = m;
  }
  return { jd: lo, stopped: true };
}
// Top info bar (Az/Alt/Dir) for the locked point, used while the cursor is off the sky vault: the
// pointer handlers switch to it there, and every drawNightSky() in Planetarium refreshes it, so it keeps
// tracking the point through the time strip and the animation. _nightSkyCursorOnSky is kept by the
// cursor-readout listener below.
let _nightSkyCursorOnSky = false;
function _nightSkyPickerShowLockReadout() {
  const L = _nightSkyPicker.lock;
  if (!L) return;
  if (!L.at && L.ra === undefined) { _nightSkyClearReadout(); return; }   // the Earth, found from the Moon (render-search.js)
  const p = _nightSkyPickerAzElAt(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  document.getElementById('valAz').textContent = p.az.toFixed(1) + '°';
  document.getElementById('valAlt').textContent = (p.el >= 0 ? '+' : '') + p.el.toFixed(1) + '°';
  document.getElementById('valDir').textContent = azimutToDir(p.az);
}
function _nightSkyPickerDrawMarker(ctx, layout) {
  const L = _nightSkyPicker.lock;
  if (!L) return;
  const p = _nightSkyPickerAzElAt(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const q = _nightSkyPlanetProject(layout, p.az, p.el);
  if (!q.visible) return;
  ctx.save();
  ctx.strokeStyle = '#ff5050'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(q.x, q.y, 6, 0, 2 * Math.PI);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.moveTo(q.x + dx * 3, q.y + dy * 3);
    ctx.lineTo(q.x + dx * 11, q.y + dy * 11);
  }
  ctx.stroke();
  if (L.label) {
    ctx.fillStyle = '#ff5050';
    ctx.font = "11px 'Share Tech Mono', monospace"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(L.label, q.x + 15, q.y - 11);
  }
  ctx.restore();
}
// The box follows the cursor, down and to the right of the crosshair, while the picker is on.
(function () {
  const cv = document.getElementById('nightSkyCanvas'), box = document.getElementById('nightSkyPickerBox');
  cv.addEventListener('pointermove', (e) => {
    if (!_nightSkyPicker.active || (nightSkySubmode !== 'planetarium' && nightSkySubmode !== 'globe')) return;
    const hit = _nightSkyPickerHit(e);
    if (!hit || hit.el < 0) { box.style.display = 'none'; return; }
    // near a named object (render-search.js): its name and type above, and its own RA/Dec
    const snap = _nsSnapFind(hit, e), esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const head = snap ? `<span class="picker-name">${esc(snap.e.name)}</span><br><span class="picker-type">${esc(snap.e.info.type())}</span><br>` : '';
    box.innerHTML = head + 'RA&nbsp; ' + _nightSkyFmtRaHMS(snap ? snap.ra : hit.ra) + '<br>Dec ' + _nightSkyFmtDecDMS(snap ? snap.dec : hit.dec)
      + '<br><span class="picker-epoch">(J2000 epoch)</span>';
    box.style.left = (cv.offsetLeft + hit.px + 14) + 'px';
    box.style.top = (cv.offsetTop + hit.py + 14) + 'px';
    box.style.display = 'block';
  });
  cv.addEventListener('pointerleave', () => { box.style.display = 'none'; });
})();

// ─── Cursor readout (top info bar: Az/Alt/Dir) ────────────────────────────────────────────────
// Mirrors Sky Dome's own hover readout (handleSkyDomeMouseMove/_skyDomePixelToAzEl,
// render-skydome.js) - same shared #valAz/#valAlt/#valDir elements, populated from the pixel under
// the cursor via each sub-mode's own inverse projection - but WITHOUT that one's Day/Time fields,
// which exist there to solve an "inverse solar calibration" problem (what real date/time would put
// the pinhole's own sun path through this pixel) that has no meaning for Night Sky (a real star
// map, not a calibration tool) - left at their default '—' placeholder instead of repurposed.
function _nightSkyPixelToAzEl(layout, px, py) {
  const dx = px - layout.cx, dy = py - layout.cy;
  const r = Math.hypot(dx, dy);
  if (r > layout.R) return null;
  const el = 90 - 90 * r / layout.R;
  // Same mirrored-x inverse as _skyDomePixelToAzEl's own flat-dome branch - _skyDomePoint (shared
  // by both) draws with dx = -r*sin(az), so recovering az needs atan2(-dx,-dy), not atan2(dx,-dy);
  // plus the map's rotation (nightSkyMapRot), which turned it clockwise.
  const az = r < 0.5 ? null : ((Math.atan2(-dx, -dy) * 180 / Math.PI) + nightSkyMapRot + 720) % 360;
  return { az, el };
}
// Inverse of _nightSkyPlanetProject - a near-identical version briefly existed for the sky/ground
// shading (eighteenth round), removed once that switched to a vector-path fill; re-added here since
// the cursor readout genuinely needs it: canvas pixel -> world ray direction -> {az,el}. Unlike
// Sky Dome's own _skyDomePlanet3DPixelToAzEl, this does NOT clamp el to >=0 or return null for a
// below-horizon result - Night Sky's own Planetarium deliberately shows the below-horizon "ground"
// (eighteenth round), so hovering over it should report a real negative altitude, not nothing.
function _nightSkyPlanetPixelToAzEl(layout, px, py) {
  const sx = (px - layout.cx) / layout.scale / _nightSkyPlanet3D.FOCAL;
  const sy = -(py - layout.cy) / layout.scale / _nightSkyPlanet3D.FOCAL;
  const theta = Math.hypot(sx, sy);
  if (theta > NIGHTSKY_PLANET_FADE_OUTER) return null;
  const rho = Math.sin(theta), lz = Math.cos(theta);
  const k = theta > 1e-6 ? rho / theta : 1;
  const lx = sx * k, ly = sy * k;
  const R = _nightSkyPlanet3D.RIGHT, U = _nightSkyPlanet3D.UP, F = _nightSkyPlanet3D.FWD;
  const v = [
    lx * R[0] + ly * U[0] + lz * F[0],
    lx * R[1] + ly * U[1] + lz * F[1],
    lx * R[2] + ly * U[2] + lz * F[2],
  ];
  const el = Math.asin(Math.max(-1, Math.min(1, v[2]))) * 180 / Math.PI;
  const az = (Math.atan2(v[0], v[1]) * 180 / Math.PI + 360) % 360;
  return { az, el };
}
function _nightSkyClearReadout() {
  document.getElementById('valAz').textContent = '—';
  document.getElementById('valAlt').textContent = '—';
  document.getElementById('valDir').textContent = '—';
}
(function () {
  const cv = document.getElementById('nightSkyCanvas');
  // every move, and a touch-down too: a finger that lands and stays still sends no move, so the
  // values would wait for the finger cursor (touch-gestures.js, TCH_HOLD_MS)
  const read = (e) => {
    if (!nightSkyActive) return;
    const dpr = cv._res || 1;
    const rect = cv.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    const w = cv.width / dpr, h = cv.height / dpr;
    const layout = nightSkySubmode === 'planetarium' ? _nightSkyPlanetLayout(w, h) : _nightSkyLayout(w, h);
    const hit = nightSkySubmode === 'globe' ? null   // a globe point is a place on Earth, not a sky direction
      : nightSkySubmode === 'planetarium' ? _nightSkyPlanetPixelToAzEl(layout, px, py)
      : _nightSkyPixelToAzEl(layout, px, py);
    // With a picker lock, the readout falls back to the locked point whenever the cursor is off
    // the sky vault (outside the sphere or over the ground) - see _nightSkyPickerShowLockReadout.
    _nightSkyCursorOnSky = !!hit && hit.el >= 0;
    if (_nightSkyPicker.lock && !_nightSkyCursorOnSky) { _nightSkyPickerShowLockReadout(); return; }
    if (!hit) { _nightSkyClearReadout(); return; }
    document.getElementById('valAz').textContent = hit.az !== null ? hit.az.toFixed(1) + '°' : '—';
    document.getElementById('valAlt').textContent = (hit.el >= 0 ? '+' : '') + hit.el.toFixed(1) + '°';
    document.getElementById('valDir').textContent = hit.az !== null ? azimutToDir(hit.az) : '—';
  };
  cv.addEventListener('pointermove', read);
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') read(e); });
  cv.addEventListener('pointerleave', () => {
    if (!nightSkyActive) return;
    _nightSkyCursorOnSky = false;
    if (_nightSkyPicker.lock) _nightSkyPickerShowLockReadout(); else _nightSkyClearReadout();
  });
})();

function drawNightSky() {
  _nightSkyDrawnJD = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);   // _nightSkyAnimSkipDraw
  _nightSkyAtmHintSync();
  _nightSkyMagHoldSync();   // a field (Equipment, a presented photo) takes or gives back the Mag ≤ slider
  if (typeof _nsMetReadout === 'function') _nsMetReadout();   // render-nightsky-meteors.js
  _nightSkyBortleSyncIfChanged();   // a new Location or its map tile come in: the Bortle scale row follows
  _nsWaterSync();   // render-nightsky-water.js
  _busySync('night');   // gl-load.js
  _nsFwPrepare();
  _nsStarsBegin();   // render-nightsky-stars.js
  if (nightSkySubmode === 'sungraph') { if (_nsSgActive()) _nsSgDraw(); if (typeof _nsEqChips === 'function') _nsEqChips(); _nsStarsEnd(); return; }   // render-nightsky-sungraph.js
  const cv = document.getElementById('nightSkyCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const dpr = cv._res || 1;
  const w = cv.width / dpr, h = cv.height / dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (nightSkySubmode === 'globe') {   // render-nightsky-globe.js
    document.getElementById('nightSkyFrameThumb').style.display = 'none';
    _nightSkyDrawGlobe(ctx, w, h);
  } else if (nightSkySubmode === 'skymap') {
    // The catalog frame/thumbnail are Planetarium-only (Sky Map has no equivalent "camera looking
    // in one direction" concept to center on) - hide the thumbnail rather than leave it stuck
    // showing a stale position from the last Planetarium draw.
    document.getElementById('nightSkyFrameThumb').style.display = 'none';
    // turned by the rotate button: every _skyDomePoint of the map at once
    _skyDomePointRotDeg = nightSkyMapRot;
    try { _nightSkyDrawSkyMap(ctx, w, h); } finally { _skyDomePointRotDeg = 0; }
  } else if (nightSkySubmode === 'planetarium') {
    _nightSkyDrawPlanetarium(ctx, w, h);
    if (typeof _nsEqDraw === 'function') _nsEqDraw(ctx, w, h);   // Equipment's eyepiece view (render-nightsky-equipment.js)
    // Here rather than inside the Planetarium draw, which returns early while the star data is
    // still loading - the locked point's readout doesn't depend on it.
    if (_nightSkyPicker.lock && !_nightSkyCursorOnSky) _nightSkyPickerShowLockReadout();
  }
  _nsFwNext();
  _nsStarsEnd();   // the twinkling stars over the sky just drawn
  if (nightSkyTopView === 'visualization') _nightSkyUpdateStatusPanel();
  _nightSkyUpdateMagReadout();   // the twilight limit moves with the time
  if (typeof _nsEqChips === 'function') _nsEqChips();   // the locked object's chip (render-nightsky-equipment.js)
}

// Top-level mode button, a peer of Gallery/Analyzer/Eclipse rather than an Analyzer sub-view -
// same wiring pattern as #btnModeEclipse (render-eclipse.js).
document.getElementById('btnModeNightSky').addEventListener('click', () => {
  if (nightSkyActive) return;   // the active mode: a click does nothing, as Gallery's and Analyzer's
  if (currentMode !== 'analyzer') setMode('analyzer');
  enterNightSky();
});

// Mag ≤ slider: the value beside it, "6+" or "8+" at its last step (no limit); star size: three
// buttons. With Real world on and the sky's limit stricter than the slider, the readout adds it
// (6+ · 2.5). Held by Equipment: the field's value alone.
function _nightSkyUpdateMagReadout() {
  const v = parseFloat(document.getElementById('nightSkyMagLimit').value);
  const held = _nightSkyMagHold.on, top = _nightSkyMagTop();
  const slider = !held && v >= top ? (top - 0.5) + '+' : v.toFixed(1);
  const atm = held ? Infinity : _nightSkyAtmLimitAt([0, 0, 1]);   // at the zenith, twilight and moonlight
  const el = document.getElementById('nightSkyMagLimitVal');
  if (held) {
    el.textContent = slider;
    const sky = _nightSkyMagHold.sky;
    el.title = 'Limiting magnitude inside the ' + (_nightSkyMagHold.by === 'frame' ? "photo's field" : 'Equipment field')
      + '; the sky outside stays at ' + (sky >= top ? (top - 0.5) + '+' : sky.toFixed(1));
  } else if (Number.isFinite(atm) && (v >= top || atm < v)) {   // at 6+ always: what the eye sees
    el.innerHTML = slider + '<span class="nightsky-mag-atm">· ' + atm.toFixed(1) + '</span>';
    el.title = 'Slider limit · limiting magnitude of the sky at the zenith now (twilight and moonlight)';
  } else {
    el.textContent = slider;
    el.title = '';
  }
  // The pill sits where the input's (transparent, same-width) thumb is: its travel is the track
  // minus its own width.
  const input = document.getElementById('nightSkyMagLimit');
  const frac = (v - parseFloat(input.min)) / (parseFloat(input.max) - parseFloat(input.min));
  el.style.left = (frac * Math.max(0, input.clientWidth - el.offsetWidth)) + 'px';
}
document.getElementById('nightSkyMagLimit').addEventListener('input', (e) => {
  if (_nightSkyMagHold.on) _nightSkyMagHold.field = parseFloat(e.target.value);   // Equipment's field
  _nightSkyUpdateMagReadout();
  if (nightSkyActive) drawNightSky();
});
// Bortle scale (Display, under Real world): its checkbox switches the light pollution on (off at
// first, remembered in localStorage solargraphyBortleOn); ‹ › step the class 1..9; set by hand it is
// remembered (localStorage solargraphyBortle) and, with a map, overrides it at this Location only
// (_nightSkyBortle.overrideAt). The checkbox grey while Real world is off, the class and its arrows
// grey while either is off, where the class changes nothing.
const NIGHTSKY_BORTLE_KEY = 'solargraphyBortle', NIGHTSKY_BORTLE_ON_KEY = 'solargraphyBortleOn';
try { const v = parseInt(localStorage.getItem(NIGHTSKY_BORTLE_KEY), 10); if (v >= 1 && v <= 9) _nightSkyBortle.manual = v; } catch (e) { /* blocked: the default */ }
try { _nightSkyBortle.on = localStorage.getItem(NIGHTSKY_BORTLE_ON_KEY) === '1'; } catch (e) { /* blocked: off */ }
// The Mag ≤ slider follows the checkbox and Real world: with both on 6+ (the scale's limit rules,
// the slider can still lower it), else 6 (NIGHTSKY_MAG_DEFAULT; the last step can still be chosen
// by hand); set on loading and whenever either is switched, its range with it. Held by Equipment,
// the value goes to the sky outside the field (_nightSkyMagHold.sky) and the slider stays the field's.
const NIGHTSKY_MAG_DEFAULT = 6;
function _nightSkyMagSliderReset() {
  const v = nightSkyAtmosphereOn && _nightSkyBortle.on ? NIGHTSKY_MAG_LIMIT_OFF : NIGHTSKY_MAG_DEFAULT;
  _nightSkyMagRangeSync();
  if (_nightSkyMagHold.on) _nightSkyMagHold.sky = v;
  else document.getElementById('nightSkyMagLimit').value = String(v);
  try { _nightSkyUpdateMagReadout(); } catch (e) { /* before Night Sky is set up: the readout follows on its first drawing */ }
}
_nightSkyMagSliderReset();
function _nightSkyBortleEnable(on) {
  _nightSkyBortle.on = !!on;
  if (on && typeof _nightSkyTownGlowEnable === 'function' && !_nightSkyBortle.dir) {   // the scale on: Glow toward towns with it
    _nightSkyBortle.dir = true;
    try { localStorage.setItem(NIGHTSKY_TOWN_GLOW_KEY, '1'); } catch (e) { /* blocked: this page only */ }
  }
  try { localStorage.setItem(NIGHTSKY_BORTLE_ON_KEY, on ? '1' : '0'); } catch (e) { /* blocked: this page only */ }
  _nsAtmCache.key = null;
  _nightSkyMagSliderReset();
  _nightSkyBortleSyncUI();
  if (nightSkyActive) drawNightSky();
}
function _nightSkyBortleSet(c) {
  c = Math.max(1, Math.min(9, Math.round(c)));
  _nightSkyBortle.manual = c;
  _nightSkyBortle.overrideAt = _nightSkyLocKey();   // also while the map's tile is still coming in
  try { localStorage.setItem(NIGHTSKY_BORTLE_KEY, String(c)); } catch (e) { /* blocked: this page only */ }
  _nsAtmCache.key = null;
  _nightSkyBortleSyncUI();
  if (nightSkyActive) drawNightSky();
}
// The row is rewritten only when what it shows changes (drawNightSky calls this every frame)
let _nightSkyBortleShown = '';
function _nightSkyBortleSyncIfChanged() {
  const q = _nightSkySkySQM();
  if ([q.sqm, q.cls, q.source, nightSkyAtmosphereOn, _nightSkyBortle.on].join('|') !== _nightSkyBortleShown) _nightSkyBortleSyncUI();
}
function _nightSkyBortleSyncUI() {
  const q = _nightSkySkySQM(), atm = nightSkyAtmosphereOn, on = atm && _nightSkyBortle.on;
  _nightSkyBortleShown = [q.sqm, q.cls, q.source, atm, _nightSkyBortle.on, _nightSkyBortle.dir].join('|');
  const chk = document.getElementById('chkNightSkyBortle');
  chk.checked = _nightSkyBortle.on; chk.disabled = !atm;
  document.getElementById('nightSkyBortleValue').textContent = String(q.cls);
  document.getElementById('nightSkyBortleInfo').textContent = q.sqm.toFixed(2) + ' · ' + q.source;
  for (const seg of document.querySelectorAll('#nightSkyBortleScale span')) seg.classList.toggle('on', Number(seg.dataset.cls) === q.cls);
  const row = document.getElementById('nightSkyBortleRow');
  row.classList.toggle('disabled', !on);
  row.classList.toggle('no-atm', !atm);
  row.title = `Bortle scale, class ${q.cls}: ${NIGHTSKY_BORTLE_NAMES[q.cls - 1]}, night sky ${q.sqm.toFixed(2)} mag/arcsec² (${q.source}). `
    + 'Light pollution for Real world: the sky\'s brightness and colour, the stars and the Milky Way. '
    + (_nightSkyBortle.on ? 'Untick for a rural sky (class 3) with stars to mag 6.' : 'Off: a rural sky (class 3), stars to mag 6; tick for this place\'s light pollution.');
  document.getElementById('btnNightSkyBortleDown').disabled = !on || q.cls <= 1;
  document.getElementById('btnNightSkyBortleUp').disabled = !on || q.cls >= 9;
  // Glow toward towns: on only with the class from the map; with a class set by hand it shows off but
  // stays clickable (a click brings the map's class back, _nightSkyTownGlowClick); greyed where the
  // map has no value
  const tg = document.getElementById('btnNightSkyTownGlow'), shown = _nightSkyBortle.dir && q.source === 'map';
  tg.classList.toggle('on', shown); tg.setAttribute('aria-checked', String(shown));
  tg.disabled = !on || typeof _nightSkyMapSQM() !== 'number';
}
// Glow toward towns (under the Bortle scale): the sky brighter toward the towns round the Location
// (lp-dir.js); on by default and switched on with the Bortle scale, remembered in the browser
const NIGHTSKY_TOWN_GLOW_KEY = 'nsTownGlow';
function _nightSkyTownGlowStored() {
  try { return localStorage.getItem(NIGHTSKY_TOWN_GLOW_KEY) !== '0'; } catch (e) { return true; }
}
function _nightSkyTownGlowEnable(on) {
  _nightSkyBortle.dir = !!on;
  try { localStorage.setItem(NIGHTSKY_TOWN_GLOW_KEY, on ? '1' : '0'); } catch (e) { /* blocked: this page only */ }
  _nsAtmCache.key = null;
  _nightSkyBortleSyncUI();
  if (nightSkyActive) drawNightSky();
}
_nightSkyBortle.dir = _nightSkyTownGlowStored();
// A click: with the class from the map the switch toggles; with a class set by hand it returns to the
// map's class (the hand-set one dropped) and turns the glow on
function _nightSkyTownGlowClick() {
  if (_nightSkySiteSQM().source !== 'map') {
    _nightSkyBortle.overrideAt = null;
    _nightSkyTownGlowEnable(true);
    return;
  }
  _nightSkyTownGlowEnable(!_nightSkyBortle.dir);
}
document.getElementById('btnNightSkyTownGlow').addEventListener('click', (e) => { if (!e.currentTarget.disabled) _nightSkyTownGlowClick(); });
document.getElementById('chkNightSkyBortle').addEventListener('change', (e) => _nightSkyBortleEnable(e.target.checked));
document.getElementById('btnNightSkyBortleDown').addEventListener('click', () => _nightSkyBortleSet(_nightSkySiteSQM().cls - 1));
document.getElementById('btnNightSkyBortleUp').addEventListener('click', () => _nightSkyBortleSet(_nightSkySiteSQM().cls + 1));
_nightSkyBortleSyncUI();
document.getElementById('btnNightSkyAtmosphere').addEventListener('click', () => _rwSwitch(_nightSkyAtmosphereToggle));   // on once all of it is prepared (gl-load.js)
function _nightSkyAtmosphereToggle() {
  nightSkyAtmosphereOn = !nightSkyAtmosphereOn;
  const btn = document.getElementById('btnNightSkyAtmosphere');
  btn.classList.toggle('on', nightSkyAtmosphereOn);
  btn.setAttribute('aria-checked', String(nightSkyAtmosphereOn));
  if (nightSkyAtmosphereOn) {
    _nsWater.on = !_nsWater.held;   // Real world comes with its Water (render-nightsky-water.js)
    if (_glLoadHung && !_rwLoad.told) { _rwLoad.told = true; _busyNote((_glLoadHung === 'atoll' ? 'ATOLL' : 'WATER') + ' LEFT OFF: LAST TIME IT DID NOT FINISH LOADING'); }
  }
  _nsAtmCache.key = null;
  _nightSkyMagSliderReset();
  _nightSkyBortleSyncUI();
  if (nightSkyActive) drawNightSky();
}
// The yellow bar above the time strip while Real world is off where it works (_nightSkyMagControlsOn:
// Planetarium, flat Sky Map), at any hour, as the Moon's light counts too; a click on its text is a
// click on the switch, its × hides it for the browser's session (sessionStorage: the tab's, also
// over reloads, until the tab or the browser is closed). Checked on every drawing of Night Sky.
var NIGHTSKY_ATM_HINT_KEY = 'solargraphyAtmHintClosed';   // var: drawNightSky may run before this line
var _nightSkyAtmHintClosed = false;
try { _nightSkyAtmHintClosed = sessionStorage.getItem(NIGHTSKY_ATM_HINT_KEY) === '1'; } catch (e) { /* storage blocked */ }
function _nightSkyAtmHintSync() {
  const el = document.getElementById('nightSkyAtmHint');
  const show = !_nightSkyAtmHintClosed && !nightSkyAtmosphereOn && !_rwLoad.on && _nightSkyMagControlsOn();
  if (el.hidden === show) el.hidden = !show;
}
document.getElementById('nightSkyAtmHintOn').addEventListener('click', () => document.getElementById('btnNightSkyAtmosphere').click());
document.getElementById('nightSkyAtmHintClose').addEventListener('click', () => {
  _nightSkyAtmHintClosed = true;
  try { sessionStorage.setItem(NIGHTSKY_ATM_HINT_KEY, '1'); } catch (e) { /* storage blocked: hidden till a reload */ }
  _nightSkyAtmHintSync();
});
document.querySelectorAll('#nightSkyStarScale .ns-btn').forEach(btn => btn.addEventListener('click', () => {
  nightSkyStarScale = parseInt(btn.dataset.scale, 10);
  document.querySelectorAll('#nightSkyStarScale .ns-btn').forEach(b => b.classList.toggle('active', b === btn));
  if (nightSkyActive) drawNightSky();
}));

// Display checkboxes just redraw - no state beyond their own checked value (read directly in
// drawNightSky() each time), same "read the checkbox live" approach as Eclipse's Display section.
['chkNightSkyStars', 'chkNightSkyMilkyWay', 'chkNightSkyDeepSky', 'chkNightSkyLines', 'chkNightSkyNames', 'chkNightSkyGrid', 'chkNightSkyEquatorial', 'chkNightSkyEcliptic']
  .forEach(id => document.getElementById(id).addEventListener('change', () => { if (nightSkyActive) drawNightSky(); }));

// ── NOW and HERE on the canvas (#nsNowHere, the time box's top row) ──
// The panel's SET NOW and SET HERE as chips. NOW, while the sky's moment is within NS_NOW_TOL_S of
// the real one: green when the animation runs at 1x (the sky keeps the real time), yellow otherwise
// (a still sky falls behind the clock); further off, grey. A tap while the animation runs also sets
// 1x, whatever the speed was, so the sky stays on the real time (a video's fixed speed stays).
// HERE is lit while Location is the place SET HERE last found (none yet: grey), blinks while it is
// looking, and shows a failure in red with the reason in its title.
const NS_NOW_TOL_S = 120;
const _nsHere = { lat: null, lon: null, busy: false, err: '' };
function _nsNowHereSync() {
  const now = document.getElementById('btnNsNow'), here = document.getElementById('btnNsHere');
  if (!now) return;
  const t = Date.UTC(nightSkyYear, nightSkyMonth - 1, nightSkyDay) + nightSkyHourUT * 3600e3;
  const near = Math.abs(t - Date.now()) <= NS_NOW_TOL_S * 1000;
  const live = near && _nightSkyAnimActive && Math.abs(_nightSkyAnimRateHps() * 3600 - 1) < 1e-9;
  now.classList.toggle('on', live); now.classList.toggle('still', near && !live);
  now.setAttribute('aria-pressed', String(near));
  now.title = live ? 'The sky runs on the real time (1x)'
    : near ? 'The real time, but the sky stands still (not 1x): it falls behind the clock. Play, then NOW, keeps it on time'
    : 'Set the real current date, time and time zone (SET NOW); while playing also 1x';
  const at = _nsHere.lat !== null && Math.abs(hemisphere * LAT - _nsHere.lat) < 0.01 && Math.abs(lonHemisphere * LONG - _nsHere.lon) < 0.01;
  here.classList.toggle('on', at && !_nsHere.busy); here.setAttribute('aria-pressed', String(at));
  here.classList.toggle('busy', _nsHere.busy);
  here.classList.toggle('err', !!_nsHere.err && !_nsHere.busy);
  here.title = _nsHere.err || (_nsHere.busy ? 'Locating…' : 'Set Location to this device\'s place, GPS or IP address (SET HERE)');
}
document.getElementById('btnNsNow').addEventListener('click', () => {
  if (_nightSkyAnimActive) _nightSkySetAnimSpeedIdx(0);   // 1x: the sky keeps the real time
  _nightSkySetNow();
});
document.getElementById('btnNsHere').addEventListener('click', () => {
  if (!_nsHere.busy) document.getElementById('btnLocSetHere').click();
});
{
  const sync = _nightSkySyncControls, apply = _locHereApply, info = _locHereInfo, icon = _nightSkySetPlayIcon, spd = _nightSkyUpdateSpeedBoxLabel;
  _nightSkySyncControls = function () { const r = sync.apply(this, arguments); _nsNowHereSync(); return r; };
  // Play / stop and every speed change: NOW's colour follows at once
  _nightSkySetPlayIcon = function () { const r = icon.apply(this, arguments); _nsNowHereSync(); return r; };
  _nightSkyUpdateSpeedBoxLabel = function () { const r = spd.apply(this, arguments); _nsNowHereSync(); return r; };
  _locHereApply = function (lat, lon) { _nsHere.lat = lat; _nsHere.lon = lon; _nsHere.err = ''; return apply.apply(this, arguments); };
  _locHereInfo = function (text, isErr) { _nsHere.err = isErr ? text : ''; const r = info.apply(this, arguments); _nsNowHereSync(); return r; };
  // SET HERE is disabled while it looks (controls.js): the chip blinks for as long
  const b = document.getElementById('btnLocSetHere');
  new MutationObserver(() => { _nsHere.busy = b.disabled; if (b.disabled) _nsHere.err = ''; _nsNowHereSync(); }).observe(b, { attributes: true, attributeFilter: ['disabled'] });
  setInterval(_nsNowHereSync, 5000);   // the real clock runs on: NOW greys once the sky falls behind
  _nsNowHereSync();
}
