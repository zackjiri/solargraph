// ─── Lunar eclipses in Eclipse mode ────────────────────────────────────────────────────────────
// An event with kind: 'lunar' (js/eclipse-data/*.js) runs through this file instead of the solar
// Besselian engine; render-eclipse.js branches here (_eclIsLunar) for the circumstances, the
// slider, the tables, the drawing and the readout, and render-eclipse-map.js for the map. The
// Catalog, the slider and Play, Load gallery and the Display switches are the solar ones.
//
// Earth's shadow and the Moon: NASA publishes no polynomial elements for lunar eclipses, only the
// figure's numbers (contact times, the radii of the penumbra P and umbra U, the Moon's least
// distance a from the shadow axis, the Moon's semi-diameter s). The distance d(t) of the Moon's
// centre from the shadow's centre is fitted to them: the Moon runs a near-straight line, so
// d(t) = sqrt(a² + (ν·t)²) with t in hours since greatest eclipse, ν the speed. ν comes from each
// contact (P1/P4 at d = P + s, U1/U4 at U + s, U2/U3 at U − s) and is interpolated between them
// (_eclLunDist), so every contact falls exactly on NASA's time and greatest eclipse on a. The
// direction from the shadow's centre to the Moon comes from the Night Sky ephemeris (the Moon,
// Meeus ch. 47, against the point opposite the Sun), the length from d(t).
//
// In the sky: the Moon where Night Sky puts it for the Location (topocentric, refracted), drawn as
// Night Sky's photorealistic Moon (_moonDrawReal, render-moon.js) with its texture, libration and
// tilt at that instant and place, and Earth's shadow over it (penumbral grey, umbral copper). The
// shadow's centre is offset from the Moon by d(t) scaled to the Moon's topocentric size (as
// _moonShadow does), so the shadow keeps its size against the disc. The view follows the Moon
// as the solar view follows the Sun; the sky's colour comes from the Sun's altitude, the horizon
// from the Moon's.
//
// The map (globe button): for each contact the line where the Moon's centre is on the horizon
// (apparent altitude 0: the sublunar point's distance 90° − HP + 34′), its western half where the
// Moon rises, its eastern half where it sets; each half veils the side where the Moon is down, so
// the Earth darkens step by step from where the whole eclipse is seen to where none of it is.

// The Moon in the zenith at greatest eclipse (the Catalog's "Greatest eclipse" location, the map's
// mark): every event carries NASA's value (greatestEclipse, from the catalog LEcat5/LE2001-2100.html,
// whole degrees). Only an event without it gets the sublunar point from the ephemeris; for the 14
// events that agrees with NASA's after rounding.
function _eclLunZenithPoint(ev) {
  const g = _moonGeocentric(ev.year, ev.dayMonth, ev.dayDay, ev.t0UtcHours);
  const gmst = _skyGMSTDeg(_skyToJulianDateUT(ev.year, ev.dayMonth, ev.dayDay, ev.t0UtcHours));
  const lon = ((g.ra - gmst) % 360 + 540) % 360 - 180;
  return { lat: Math.abs(g.dec), hemisphere: g.dec < 0 ? -1 : 1, lon: Math.abs(lon), lonHemisphere: lon < 0 ? -1 : 1 };
}
for (const ev of window.ECLIPSE_EVENTS || []) if (ev.kind === 'lunar' && !ev.greatestEclipse) ev.greatestEclipse = _eclLunZenithPoint(ev);

function _eclIsLunar(ev) { ev = ev || (typeof _eclipseActiveEvent !== 'undefined' ? _eclipseActiveEvent : null); return !!ev && ev.kind === 'lunar'; }

const ECL_LUN_KEYS = ['p1', 'u1', 'u2', 'u3', 'u4', 'p4'];
const ECL_LUN_NAMES = { p1: 'penumbral eclipse begins', u1: 'partial eclipse begins', u2: 'total eclipse begins',
  u3: 'total eclipse ends', u4: 'partial eclipse ends', p4: 'penumbral eclipse ends' };
const ECL_LUN_REFRACTION_DEG = 34 / 60;   // the Moon's centre on the apparent horizon (map lines)

function _eclLunParse(s) { const [h, m, x] = s.split(':').map(Number); return h + m / 60 + (x || 0) / 3600; }
// The contacts as t (hours since greatest eclipse), missing ones absent; cached on the event
function _eclLunContacts(ev) {
  ev = ev || _eclipseActiveEvent;
  if (!ev._lun) {
    const c = {};
    // a contact past midnight UT reads as the next day's (an eclipse lasts at most ~6 h)
    for (const k of ECL_LUN_KEYS) if (ev.contactsUt[k]) {
      let d = _eclLunParse(ev.contactsUt[k]) - ev.t0UtcHours;
      if (d < -12) d += 24; else if (d > 12) d -= 24;
      c[k] = d;
    }
    const s = ev.moon.sdDeg, a = ev.axisDeg, P = ev.penRadiusDeg, U = ev.umbRadiusDeg;
    const D = { p1: P + s, p4: P + s, u1: U + s, u4: U + s, u2: U - s, u3: U - s };
    const knot = (k) => ({ t: c[k], nu: Math.sqrt(Math.max(0, D[k] * D[k] - a * a)) / Math.abs(c[k]) });
    ev._lun = {
      c,
      before: ['p1', 'u1', 'u2'].filter(k => c[k] !== undefined).map(knot),   // t ascending
      after: ['u3', 'u4', 'p4'].filter(k => c[k] !== undefined).map(knot),
    };
  }
  return ev._lun;
}
// Distance of the Moon's centre from the shadow's centre, degrees, geocentric
function _eclLunDist(t, ev) {
  ev = ev || _eclipseActiveEvent;
  const L = _eclLunContacts(ev), ks = t < 0 ? L.before : L.after;
  let nu = 0;
  if (ks.length) {
    if (t <= ks[0].t) nu = ks[0].nu;
    else if (t >= ks[ks.length - 1].t) nu = ks[ks.length - 1].nu;
    else for (let i = 1; i < ks.length; i++) if (t <= ks[i].t) {
      const f = (t - ks[i - 1].t) / (ks[i].t - ks[i - 1].t);
      nu = ks[i - 1].nu + f * (ks[i].nu - ks[i - 1].nu); break;
    }
  }
  return Math.hypot(ev.axisDeg, nu * t);
}
function _eclLunUmbralMag(t) { const ev = _eclipseActiveEvent, s = ev.moon.sdDeg; return (ev.umbRadiusDeg + s - _eclLunDist(t)) / (2 * s); }
function _eclLunPenumbralMag(t) { const ev = _eclipseActiveEvent, s = ev.moon.sdDeg; return (ev.penRadiusDeg + s - _eclLunDist(t)) / (2 * s); }
// Share of the Moon's disc inside the umbra (0..1)
function _eclLunUmbralCover(t) {
  const ev = _eclipseActiveEvent, r1 = ev.moon.sdDeg, r2 = ev.umbRadiusDeg, d = _eclLunDist(t);
  if (d >= r1 + r2) return 0;
  if (d <= r2 - r1) return 1;
  const d1 = (d * d - r2 * r2 + r1 * r1) / (2 * d), d2 = d - d1;
  const area = r1 * r1 * Math.acos(Math.max(-1, Math.min(1, d1 / r1))) - d1 * Math.sqrt(Math.max(0, r1 * r1 - d1 * d1))
             + r2 * r2 * Math.acos(Math.max(-1, Math.min(1, d2 / r2))) - d2 * Math.sqrt(Math.max(0, r2 * r2 - d2 * d2));
  return Math.max(0, Math.min(1, area / (Math.PI * r1 * r1)));
}

// ── The Moon and the shadow in the sky ────────────────────────────────────────────────────────
function _eclLunHourUT(t) { return _eclipseActiveEvent.t0UtcHours + t; }
function _eclLunLatSigned() { const m = LAT === 0 ? 0.1 : LAT === 90 ? 89.9 : LAT; return hemisphere * m; }
// The Moon for the Location at t: Night Sky's _moonAzEl (az from north through east, apparent el)
function _eclLunMoonAt(t) {
  const ev = _eclipseActiveEvent;
  return _moonAzEl(ev.year, ev.dayMonth, ev.dayDay, _eclLunHourUT(t));
}
function _eclLunMoonAltAt(t) { return _eclLunMoonAt(t).el; }
// Everything the drawing needs at t
function _eclLunSky(t) {
  const ev = _eclipseActiveEvent, h = _eclLunHourUT(t), D2R = Math.PI / 180;
  const moon = _moonAzEl(ev.year, ev.dayMonth, ev.dayDay, h);
  const g = _moonGeocentric(ev.year, ev.dayMonth, ev.dayDay, h);
  const sun = _skySunEclipticOfDate(g.jde);
  const anti = _moonEclToEq(_moonNorm360(sun.lambda + 180), 0, _moonMeanObliquityDeg(g.jde));
  // direction shadow centre -> Moon on the sky (east, north), from the ephemeris
  let dRa = g.ra - anti.ra; dRa = ((dRa + 540) % 360) - 180;
  let uE = dRa * Math.cos(g.dec * D2R), uN = g.dec - anti.dec;
  const L = Math.hypot(uE, uN) || 1; uE /= L; uN /= L;
  const semi = _moonSemiDiamDeg(moon), scale = semi / ev.moon.sdDeg, d = _eclLunDist(t);
  const shDec = moon.dec - d * scale * uN;
  const shRa = moon.ra - d * scale * uE / Math.cos(moon.dec * D2R);
  const lst = _skySiderealTimeHours(ev.year, ev.dayMonth, ev.dayDay, h, lonHemisphere * LONG), lat = _eclLunLatSigned();
  // The shadow lies on the Moon's surface: refraction lifts the Moon's image and its shadow together
  // (the disc's vertical squash is the renderer's). So the offset is taken between the TRUE positions
  // and laid off from the Moon's apparent one; refracting the shadow's centre on its own (it is ~1°
  // below the Moon, under the horizon as the Moon rises) slid it against the Moon near the horizon.
  const mT = _skyRaDecToAzElTrue(moon.ra, moon.dec, lst, lat), sT = _skyRaDecToAzElTrue(shRa, shDec, lst, lat);
  const tangent = (az, el) => { const v = _skyDomeUnitVec(az, el), ea = [Math.cos(az * D2R), -Math.sin(az * D2R), 0]; return { v, ea, ee: _sd3Cross(ea, v) }; };
  const T = tangent(mT.az, mT.el), sv = _skyDomeUnitVec(sT.az, sT.el), dz = _sd3Dot(sv, T.v);
  const X = _sd3Dot(sv, T.ea) / dz, Y = _sd3Dot(sv, T.ee) / dz;
  const A = tangent(moon.az, moon.el), w = [0, 1, 2].map(i => A.v[i] + X * A.ea[i] + Y * A.ee[i]), wl = Math.hypot(w[0], w[1], w[2]);
  const sh = { az: (Math.atan2(w[0], w[1]) / D2R + 360) % 360, el: Math.asin(w[2] / wl) / D2R };
  return { moon, sh, semi, scale, d, lst, rU: ev.umbRadiusDeg * scale, rP: ev.penRadiusDeg * scale };
}
// Runs fn with Night Sky's clock at the event's instant t (_moonDrawReal and the libration frame
// read it), then puts it back
function _eclLunWithTime(t, fn) {
  const ev = _eclipseActiveEvent;
  const sv = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT];
  nightSkyYear = ev.year; nightSkyMonth = ev.dayMonth; nightSkyDay = ev.dayDay; nightSkyHourUT = _eclLunHourUT(t);
  try { return fn(); } finally { [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT] = sv; }
}
// The Moon's map texture loads on first use: redraw Eclipse once it is in
let _eclLunTexWait = false;
function _eclLunAwaitTexture() {
  if (_eclLunTexWait || (typeof _moonMiniTex !== 'undefined' && _moonMiniTex)) return;
  _eclLunTexWait = true;
  let n = 0;
  const tick = () => {
    if (typeof _moonMiniTex !== 'undefined' && _moonMiniTex) {
      _eclLunTexWait = false;
      if (eclipseActive) {
        if (eclipseSubView === 'visualization') drawEclipse(parseFloat(document.getElementById('rngEclipseTime').value));
        else if (eclipseSubView === 'sky') drawEclipseSky();
        else _eclipseRenderCatalogGrid();
      }
      return;
    }
    if (++n < 50) setTimeout(tick, 200); else _eclLunTexWait = false;
  };
  setTimeout(tick, 200);
}

// ── Circumstances ─────────────────────────────────────────────────────────────────────────────
// Same shape as the solar engine's: c1/c4 the penumbral contacts, c2/c3 totality, u1/u4 the
// partial phase. The contacts are the same for every place; what the Location changes is whether
// the Moon is up (_eclipseBodyAltAt). Landing moment: greatest eclipse, or the instant nearest it
// with the Moon's whole disc up (_eclipseSeenNearest); when the disc never clears the horizon, the
// instant nearest it with the centre up.
function _eclLunRecompute() {
  const c = _eclLunContacts().c;
  const circ = { lunar: true, visible: true, c1: c.p1, c4: c.p4, c2: c.u2 !== undefined ? c.u2 : null, c3: c.u3 !== undefined ? c.u3 : null,
    u1: c.u1 !== undefined ? c.u1 : null, u4: c.u4 !== undefined ? c.u4 : null, tMax: 0, mMin: _eclipseActiveEvent.axisDeg, defaultT: 0 };
  _eclipseCircumstances = circ;
  const seenT = _eclipseSeenNearest(circ.c1, circ.c4, 0);
  if (seenT !== null) circ.defaultT = seenT;
  else if (_eclLunMoonAltAt(0) < 0 && _eclipseAnyVisibleIn(circ.c1, circ.c4)) {
    const w = _eclipseVisibleWindow(circ.c1, circ.c4);
    circ.defaultT = Math.max(w.start, Math.min(w.end, 0));
  }
  return circ;
}
function _eclLunPhaseAt(t, c) {
  if (c.c2 !== null && t >= c.c2 && t <= c.c3) return 'totality';
  if (c.u1 !== null && t >= c.u1 && t <= c.u4) return 'partial';
  if (t >= c.c1 && t <= c.c4) return 'penumbral';
  return 'no eclipse here';
}

// ── Slider fill: the Moon's light, penumbra grey, umbra dark, totality copper ────────────────
const ECL_LUN_FILL_MOON = [226, 224, 210], ECL_LUN_FILL_PEN = [128, 128, 124], ECL_LUN_FILL_UMB = [48, 30, 24];
const ECL_LUN_FILL_TOTAL = [168, 58, 24];
function _eclLunBuildSliderFill(circ) {
  const slider = document.getElementById('rngEclipseTime');
  if (!slider) return;
  const min = parseFloat(slider.min), max = parseFloat(slider.max), span = Math.max(0.0001, max - min);
  const rgb = (a) => 'rgb(' + a.map(Math.round).join(',') + ')';
  const colorAt = (t) => {
    if (circ.c2 !== null && t >= circ.c2 && t <= circ.c3) return rgb(ECL_LUN_FILL_TOTAL);
    const fu = Math.max(0, Math.min(1, _eclLunUmbralMag(t)));
    if (fu > 0) return rgb(_eclipseLerp3(ECL_LUN_FILL_PEN, ECL_LUN_FILL_UMB, fu));
    const fp = Math.max(0, Math.min(1, _eclLunPenumbralMag(t)));
    return rgb(_eclipseLerp3(ECL_LUN_FILL_MOON, ECL_LUN_FILL_PEN, fp));
  };
  const N = 120, stops = [], hz = [];
  for (let i = 0; i <= N; i++) {
    const t = min + span * i / N, pct = (i / N * 100).toFixed(2);
    stops.push(colorAt(t) + ' ' + pct + '%');
    hz.push((_eclLunMoonAltAt(t) >= 0 ? '#fff' : '#e84040') + ' ' + pct + '%');
  }
  const c = _eclLunContacts().c;
  const segs = ECL_LUN_KEYS.filter(k => c[k] !== undefined).map((k) => {
    const p = ((c[k] - min) / span * 100).toFixed(2);
    return `transparent calc(${p}% - 1px), #fff calc(${p}% - 1px), #fff calc(${p}% + 1px), transparent calc(${p}% + 1px)`;
  });
  slider.style.setProperty('--eclipse-fill',
    'linear-gradient(to right, ' + hz.join(',') + ') bottom / 100% 4px no-repeat, '
    + 'linear-gradient(90deg, ' + segs.join(', ') + ') top / 100% 100% no-repeat, '
    + 'linear-gradient(to right, ' + stops.join(',') + ') top / 100% 100% no-repeat');
}

// ── Tables ────────────────────────────────────────────────────────────────────────────────────
// Contacts: name, local time, the Moon's altitude there (red while it is down)
function _eclLunUpdateCircTable() {
  const table = document.getElementById('eclipseCircTable');
  if (!table || !_eclipseCircumstances) return;
  const c = _eclLunContacts().c;
  const row = (label, title, t) => {
    const alt = _eclLunMoonAltAt(t), red = alt < 0 ? ' style="color:var(--accent-red)"' : '';
    return `<div class="ecl-row" title="${title}, Moon at ${(alt >= 0 ? '+' : '') + alt.toFixed(1)}°"><span>${label}</span>`
      + `<span${red}>${_eclipseFmtUTC(t)}</span><span${red}>${(alt >= 0 ? '+' : '') + Math.round(alt)}°</span></div>`;
  };
  const rows = [];
  for (const k of ['p1', 'u1', 'u2']) if (c[k] !== undefined) rows.push(row(k.toUpperCase(), ECL_LUN_NAMES[k], c[k]));
  rows.push(row('Max', 'greatest eclipse', 0));
  for (const k of ['u3', 'u4', 'p4']) if (c[k] !== undefined) rows.push(row(k.toUpperCase(), ECL_LUN_NAMES[k], c[k]));
  table.innerHTML = rows.join('');
}
function _eclLunUpdateStatsTable() {
  const table = document.getElementById('eclipseStatsTable');
  if (!table || !_eclipseCircumstances) return;
  const ev = _eclipseActiveEvent, c = _eclipseCircumstances;
  const row = (label, val) => `<div class="ecl-row"><span>${label}</span><span>${val}</span></div>`;
  // durations: the part with the Moon up, as the solar ones
  const vis = (a, b) => (a === null || b === null || !_eclipseAnyVisibleIn(a, b)) ? '—'
    : (() => { const w = _eclipseVisibleWindow(a, b); return _eclipseFmtDuration(w.end - w.start); })();
  table.innerHTML = [
    row('Umbral magnitude', ev.umbMag.toFixed(3)),
    row('Penumbral magnitude', ev.penMag.toFixed(3)),
    row('Gamma', ev.gamma.toFixed(4)),
    row('Duration (penumbral)', vis(c.c1, c.c4)),
    row('Duration (partial)', vis(c.u1, c.u4)),
    row('Duration (totality)', vis(c.c2, c.c3)),
    row('Saros', ev.saros + (ev.sarosMember ? ' (' + ev.sarosMember + ')' : '')),
  ].join('');
}
// Catalog tile: the deepest phase seen from the Location
function _eclLunTileType(circ) {
  if (circ.c2 !== null && _eclipseAnyVisibleIn(circ.c2, circ.c3)) return 'Total lunar';
  if (circ.u1 !== null && _eclipseAnyVisibleIn(circ.u1, circ.u4)) return 'Partial lunar';
  return 'Penumbral lunar';
}

// ── Readout ───────────────────────────────────────────────────────────────────────────────────
function _eclLunUpdateReadout(t, moon) {
  const ev = _eclipseActiveEvent;
  const azDisp = hemisphere >= 0 ? moon.az : (moon.az + 180) % 360;
  document.getElementById('valAz').textContent = azDisp.toFixed(1) + '°';
  document.getElementById('valAlt').textContent = (moon.el >= 0 ? '+' : '') + moon.el.toFixed(1) + '°';
  document.getElementById('valDay').textContent = MONTH_NAMES[ev.dayMonth - 1] + ' ' + ev.dayDay;
  document.getElementById('valTime').textContent = _eclipseFmtUTC(t);
  document.getElementById('valDir').textContent = azimutToDir(azDisp);
  for (const id of ['eclMagSep', 'eclMagGroup', 'eclObscSep', 'eclObscGroup']) document.getElementById(id).style.display = '';
  document.getElementById('valEclMag').textContent = Math.max(0, _eclLunUmbralMag(t)).toFixed(3);
  document.getElementById('valEclObsc').textContent = (_eclLunUmbralCover(t) * 100).toFixed(1) + '%';
}

// ── Drawing ───────────────────────────────────────────────────────────────────────────────────
// Motion: Play running, or the slider moved within the last ECL_LUN_STILL_MS. The last frame in
// motion schedules one sharp redraw for when it has stopped.
const ECL_LUN_STILL_MS = 180;
let _eclLunScrubAt = 0, _eclLunSharpTimer = null;
document.getElementById('rngEclipseTime').addEventListener('input', () => { _eclLunScrubAt = performance.now(); });
function _eclLunMoving() {
  return (typeof eclipseAnimActive !== 'undefined' && eclipseAnimActive) || performance.now() - _eclLunScrubAt < ECL_LUN_STILL_MS;
}
function _eclLunSharpLater() {
  clearTimeout(_eclLunSharpTimer);
  _eclLunSharpTimer = setTimeout(() => {
    if (_eclLunMoving()) { _eclLunSharpLater(); return; }
    if (eclipseActive && eclipseSubView === 'visualization' && _eclIsLunar()) drawEclipse(parseFloat(document.getElementById('rngEclipseTime').value));
  }, ECL_LUN_STILL_MS + 20);
}
// The sky: Night Sky's Atmosphere model (render-skyglow.js _glowColorAt) for the eclipse's moment
// and the Location, so the twilight, the Bortle class and the moonlight are those Night Sky shows.
// _nightSkyAtmState only runs inside Night Sky, so the same state is built here (_eclLunAtmState).
// Its moonlight is the Moon's (Krisciunas & Schaefer, as in Night Sky) times the share of light the
// eclipse leaves on the disc (_eclLunEclipseLight, the same law as _nightSkyMoonEclipseLight but
// against this file's shadow, so the sky dims exactly as the drawn Moon does): bright round a full
// Moon, fainter through the penumbra, about 11 mag down in totality, when the stars come out.
// The moonlight is OFF (ECL_LUN_MOONLIGHT): computed right, but this view spans only ~2.5° round the
// Moon, all inside its glow, so the whole field turns pale blue and the Moon washes out, which does
// not read as believable here. The sky is the twilight, the night and the Bortle class alone; the
// moonlight code stays for a wider view (set ECL_LUN_MOONLIGHT to true).
const ECL_LUN_MOONLIGHT = false;
function _eclLunEclipseLight(S) {
  const sep = S.d * S.scale, semi = S.semi;
  if (sep >= S.rP + semi) return 1;
  let sum = 0;
  for (const [x, y] of NIGHTSKY_ECL_SAMPLES) {
    const d = Math.hypot(sep - x * semi, y * semi);
    if (d >= S.rP) { sum += 1; continue; }
    if (d <= S.rU) { sum += NIGHTSKY_ECL_UMBRA; continue; }
    const h = 2 * (d - S.rU) / (S.rP - S.rU);
    sum += Math.max(NIGHTSKY_ECL_UMBRA, (Math.acos(1 - h) - (1 - h) * Math.sqrt(Math.max(0, 2 * h - h * h))) / Math.PI);
  }
  return sum / NIGHTSKY_ECL_SAMPLES.length;
}
function _eclLunAtmState(t, S, moonlight) {
  const ev = _eclipseActiveEvent, h = _eclLunHourUT(t);
  const sun = _nightSkySunAzElTrue(ev.year, ev.dayMonth, ev.dayDay, h);
  const twiNL = _nsNLFromB(_nsBFromLM(_nightSkyTwilightNaturalLM(sun.el))), nightNL = _nsNLFromB(NIGHTSKY_NIGHT_B);
  const twiEx = Math.max(0, twiNL - nightNL);
  const s = { twiLM: _nightSkyTwilightLM(sun.el), twiNL, moon: null,
    skyNL: _nsNLFromB(_nightSkyTwilightB(sun.el, false)), nightNL,
    artNL: _nightSkyArtificialNL(), artMap: _nightSkyBortle.dir && _nightSkySkySQM().source === 'map',
    twiEx: twiEx > 0.01 * nightNL ? twiEx : 0, twiZen: _glowDirFactor(90 - sun.el, 90, sun.el),
    sun: { v: _skyDomeUnitVec(sun.az, sun.el), el: sun.el }, ecl: null };
  const m = S.moon;
  if (moonlight && m.el > 0) {
    const alpha = Math.abs(_moonPhase(_moonJDE(ev.year, ev.dayMonth, ev.dayDay, h)).i);
    const mag = -12.73 + 0.026 * alpha + 4e-9 * Math.pow(alpha, 4);
    const ecl = _eclLunEclipseLight(S);
    s.moon = { v: _skyDomeUnitVec(m.az, m.el), ecl, c: ecl * Math.pow(10, -0.4 * (mag + 16.57)) * Math.pow(10, -0.4 * NIGHTSKY_EXTINCTION_K * _nightSkyAirmass(m.el)) };
  }
  return s;
}
// The sky over the scene's rectangle [x0, x0 + w] × [y0, y0 + h] (unrotated scene px), sampled every
// ECL_LUN_SKY_PX and drawn smoothed; dirAt(x, y) the horizon-frame direction of a scene point.
// Cached for the same moment, place and view.
const ECL_LUN_SKY_PX = 10;
const _eclLunSkyBuf = { canvas: null, key: null };
function _eclLunPaintSky(ctx, s, key, x0, y0, w, h, dirAt) {
  const B = _eclLunSkyBuf, gw = Math.ceil(w / ECL_LUN_SKY_PX) + 1, gh = Math.ceil(h / ECL_LUN_SKY_PX) + 1;
  if (!B.canvas) B.canvas = document.createElement('canvas');
  if (B.key !== key) {
    B.canvas.width = gw; B.canvas.height = gh;
    const c = B.canvas.getContext('2d'), img = c.createImageData(gw, gh), d = img.data;
    const gZen = _glowZenFactor(s);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const v = dirAt(x0 + i * ECL_LUN_SKY_PX, y0 + j * ECL_LUN_SKY_PX);
      _glowOntoSky(v);
      const col = _glowColorAt(v, s, gZen), o = (j * gw + i) * 4;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    B.key = key;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  // grid point (i, j) sits at x0 + i·step: the bitmap's pixel centres on them
  ctx.drawImage(B.canvas, x0 - ECL_LUN_SKY_PX / 2, y0 - ECL_LUN_SKY_PX / 2, gw * ECL_LUN_SKY_PX, gh * ECL_LUN_SKY_PX);
  ctx.restore();
}

function _eclLunDraw(t, cv, updateReadout) {
  const RES = cv._res || 1, ctx = cv.getContext('2d');
  const W = cv.width / RES, H = cv.height / RES, D2R = Math.PI / 180;
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const ev = _eclipseActiveEvent;
  const S = _eclLunSky(t), moon = S.moon;
  const { H: hSun, deltaRad: decSun } = _eclipseSunGeom(t);
  const phi = LAT * hemisphere * D2R;
  const sunP = sunPosition(hSun, decSun, phi);
  const cx = W / 2, cy = H / 2, size = Math.min(W, H);
  // the solar view's zoom: the Sun's radius on this date (959.63″ at 1 au) would be
  // ECLIPSE_SUN_RADIUS_FRAC of the shorter side, the Moon drawn at its own size on that scale
  const sunSemi = 959.63 / 3600 / (_skySunEclipticOfDate(_moonJDE(ev.year, ev.dayMonth, ev.dayDay, _eclLunHourUT(t))).dist / 149597870.7);
  const pxPerDeg = size * ECLIPSE_SUN_RADIUS_FRAC / sunSemi, moonR = S.semi * pxPerDeg;
  const el0 = moon.el, az0 = moon.az, cosEl0 = Math.cos(el0 * D2R);
  // the sky onto the screen: the tangent plane at the Moon (gnomonic), x along rising azimuth, y up
  // along rising altitude. Holds at any altitude, the zenith too (the Catalog's "Greatest eclipse"
  // puts the Moon there), where steps of azimuth and altitude do not.
  const mv = _skyDomeUnitVec(az0, el0);
  const ea = [Math.cos(az0 * D2R), -Math.sin(az0 * D2R), 0], ee = _sd3Cross(ea, mv);
  const K = pxPerDeg * 180 / Math.PI;
  const projectV = (v) => {
    const dz = v[0] * mv[0] + v[1] * mv[1] + v[2] * mv[2];
    if (dz < 0.05) return null;
    return { x: cx + K * (v[0] * ea[0] + v[1] * ea[1] + v[2] * ea[2]) / dz, y: cy - K * (v[0] * ee[0] + v[1] * ee[1] + v[2] * ee[2]) / dz };
  };
  const project = (az, el) => projectV(_skyDomeUnitVec(az, el));
  const dirAt = (x, y) => {
    const X = (x - cx) / K, Y = -(y - cy) / K, v = [0, 1, 2].map(i => mv[i] + X * ea[i] + Y * ee[i]);
    const l = Math.hypot(v[0], v[1], v[2]);
    return v.map(c => c / l);
  };

  const on = (id, dflt) => { const e = document.getElementById(id); return e ? e.checked : dflt; };
  const showGrid = on('chkEclipseGrid', true), showLabels = on('chkEclipseLabels', false);
  const showEquatorial = on('chkEclipseEquatorial', true), showHorizon = on('chkEclipseHorizon', false);
  const showShadow = on('chkEclipseShadow', true), moonlight = ECL_LUN_MOONLIGHT;
  const btnEQLock = document.getElementById('btnEclipseEQLock');
  const eqLock = btnEQLock ? btnEQLock.classList.contains('active') : false;
  const atm = _eclLunAtmState(t, S, moonlight);
  const bg = _glowColorAt(_skyDomeUnitVec(az0, Math.max(0, el0)), atm, _glowZenFactor(atm));
  const bgCss = `rgb(${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])})`;
  ctx.fillStyle = bgCss; ctx.fillRect(0, 0, W, H);

  // parallactic angle at the Moon (as the solar view's at the Sun)
  const q = _eclipseParallacticAngle((S.lst * 15 - moon.ra) * D2R, moon.dec * D2R);
  const cosQ = Math.cos(q), sinQ = Math.sin(q);
  const rot = (x, y) => ({ x: -(x * cosQ + y * sinQ), y: -x * sinQ + y * cosQ });
  const northFlip = (eqLock && hemisphere < 0) ? Math.PI : 0;
  ctx.save();
  if (eqLock) { ctx.translate(cx, cy); ctx.rotate(-q + northFlip); ctx.translate(-cx, -cy); }
  // the sky, under the EQ lock's turn too (padded so the turned corners are covered)
  {
    const pad = eqLock ? Math.ceil((Math.hypot(W, H) - Math.min(W, H)) / 2) + ECL_LUN_SKY_PX : 0;
    const key = [ev.id, t, LAT, hemisphere, LONG, lonHemisphere, W, H, pad, moonlight, _nightSkyBortleKey()].join('|');
    _eclLunPaintSky(ctx, atm, key, -pad, -pad, W + 2 * pad, H + 2 * pad, dirAt);
  }

  const label = (text, x, y, align, fill, bgStyle) => {
    ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
    ctx.font = "10px 'Share Tech Mono', monospace"; ctx.textBaseline = 'middle'; ctx.textAlign = align;
    _eclipseLabelBg(ctx, text, x, y, bgStyle); ctx.fillStyle = fill; ctx.fillText(text, x, y);
    ctx.restore();
  };
  if (showGrid) {
    // altitude and azimuth lines as curves through the tangent plane (straight but for near the
    // zenith); azimuth every 0.5° of sky at the Moon, wider near the zenith where the lines converge
    const pad = eqLock ? Math.hypot(W, H) : 0, x0 = -pad, x1 = W + pad, y0 = -pad, y1 = H + pad;
    const span = Math.hypot(W, H) / 2 / pxPerDeg + 0.5;
    const stroke = (pts) => {
      ctx.beginPath(); let pen = false;
      for (const p of pts) {
        if (!p || p.x < x0 - 50 || p.x > x1 + 50 || p.y < y0 - 50 || p.y > y1 + 50) { pen = false; continue; }
        if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
        pen = true;
      }
      ctx.stroke();
    };
    const nearest = (pts, f) => { let b = null, bd = Infinity; for (const p of pts) { if (!p) continue; const d = f(p); if (d < bd) { bd = d; b = p; } } return b; };
    const azDisp = (a) => hemisphere >= 0 ? a : a + 180;
    for (let i = Math.ceil((el0 - span) / 0.5); i <= Math.floor(Math.min(89.9, el0 + span) / 0.5); i++) {
      const v = i * 0.5, hz = i === 0, pts = [];
      for (let a = 0; a <= 360; a += 0.25) pts.push(project(a, v));
      ctx.lineWidth = hz ? 1.5 : 1; ctx.strokeStyle = hz ? '#000' : 'rgba(32,160,232,0.65)';
      stroke(pts);
      if (showLabels) {
        const p = nearest(pts.filter(q => q && q.y > 14 && q.y < H - 8), q => Math.abs(q.x - 4));
        if (p && Math.abs(p.x - 4) < 40 && !(hz && showHorizon)) label(hz ? 'horizon' : v.toFixed(1) + '°', 4, p.y - 6, 'left', hz ? '#000' : 'rgba(140,205,245,0.95)', hz ? 'rgba(255,255,255,0.6)' : undefined);
      }
    }
    const steps = [0.5, 1, 2, 5, 10, 15, 30, 45, 90];
    const azStep = steps.find(st => st * cosEl0 >= 0.4) || 90;
    const azSpan = Math.min(180, span / Math.max(0.01, cosEl0) + azStep);
    const a0 = azDisp(az0);
    for (let i = Math.ceil((a0 - azSpan) / azStep); i <= Math.floor((a0 + azSpan) / azStep); i++) {
      const v = i * azStep, aw = hemisphere >= 0 ? v : v - 180, pts = [];
      for (let e = Math.max(-5, el0 - span); e <= Math.min(90, el0 + span); e += 0.02) pts.push(project(aw, e));
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(232,160,32,0.65)';
      stroke(pts);
      if (showLabels) {
        const p = nearest(pts.filter(q => q && q.x > 20 && q.x < W - 20), q => Math.abs(q.y - 12));
        if (p && Math.abs(p.y - 12) < 30) label((((v % 360) + 360) % 360).toFixed(1) + '°', p.x, 12, 'center', 'rgba(255,210,90,0.95)');
      }
    }
  }
  if (showEquatorial) {
    const gridR = size * 0.38;
    const rotPureQ = (x, y) => ({ x: x * cosQ - y * sinQ, y: x * sinQ + y * cosQ });
    const eqRot = eqLock ? rotPureQ : rot;
    const N = eqRot(0, -gridR), Sx = eqRot(0, gridR), E = eqRot(gridR, 0), Wx = eqRot(-gridR, 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx + Wx.x, cy + Wx.y); ctx.lineTo(cx + E.x, cy + E.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + N.x, cy + N.y); ctx.lineTo(cx + Sx.x, cy + Sx.y); ctx.stroke();
    if (showLabels) {
      const tip = eqRot(0, -(gridR + 14)), m = ctx.getTransform();
      const x = (m.a * (cx + tip.x) + m.c * (cy + tip.y) + m.e) / RES, y = (m.b * (cx + tip.x) + m.d * (cy + tip.y) + m.f) / RES;
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.font = "bold 13px 'Share Tech Mono', monospace"; ctx.fillStyle = '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', x, y);
      ctx.restore();
    }
  }

  // Earth's shadow: its centre on the screen, the radii at the Moon's own scale
  const shP = project(S.sh.az, S.sh.el);
  const shadow = { dx: shP.x - cx, dy: shP.y - cy, rU: S.rU * pxPerDeg, rP: S.rP * pxPerDeg };
  // Refraction flattens the Moon near the horizon (its image, the shadow on it included, is drawn
  // squashed about its centre, _moonDrawReal), so the outline is squashed the same way: its circles
  // become ellipses and the centre's offset from the Moon shrinks along the vertical
  const flat = _nightSkyRefrFlattening(moon.el, S.semi), up = _nightSkyUpAngle(project, moon.az, moon.el);
  const sq = (x, y) => {   // a point under that squash (_nightSkySquash about the Moon's centre)
    const dx = x - cx, dy = y - cy, c = Math.cos(up), sn = Math.sin(up);
    const a = (dx * c + dy * sn) * (flat < 0.999 ? flat : 1), b = -dx * sn + dy * c;
    return { x: cx + a * c - b * sn, y: cy + a * sn + b * c };
  };
  if (showShadow) {
    const ring = (rad) => {   // the squashed circle as a path; stroked unsquashed, so the line keeps its width
      ctx.save(); _nightSkySquash(ctx, cx, cy, flat, up);
      ctx.beginPath(); ctx.arc(shP.x - cx, shP.y - cy, rad, 0, Math.PI * 2);
      ctx.restore();
    };
    ctx.save();
    ctx.setLineDash([6, 5]); ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(215,215,210,0.6)';
    ring(shadow.rP); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,110,60,0.85)';
    ring(shadow.rU); ctx.stroke();
    ctx.setLineDash([]);
    const c0 = sq(shP.x, shP.y);
    ctx.beginPath(); ctx.arc(c0.x, c0.y, 3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,110,60,0.85)'; ctx.fill();
    ctx.restore();
    if (showLabels) {
      const m = ctx.getTransform();
      const at = (q, off) => ({ x: (m.a * q.x + m.c * (q.y - off) + m.e) / RES, y: (m.b * q.x + m.d * (q.y - off) + m.f) / RES });
      const u = at(sq(shP.x, shP.y - shadow.rU), 8), p = at(sq(shP.x, shP.y - shadow.rP), 8);
      label('umbra', u.x, u.y, 'center', 'rgba(245,150,110,0.95)');
      label('penumbra', p.x, p.y, 'center', 'rgba(225,225,220,0.95)');
    }
  }

  // The Moon: a disc of the sky's own colour hides the grid behind it, then the Moon as it looks
  _eclLunAwaitTexture();
  ctx.save(); _nightSkySquash(ctx, cx, cy, flat, up);
  ctx.beginPath(); ctx.arc(0, 0, moonR, 0, Math.PI * 2); ctx.fillStyle = bgCss; ctx.fill();
  ctx.restore();
  // in motion (Play, the slider dragged) the Moon at CSS px, a quarter of the work; sharp again once still
  const moving = _eclLunMoving();
  _eclLunWithTime(t, () => _moonDrawReal(ctx, cx, cy, moonR, moon, { az: sunP.az, el: sunP.el }, project, shadow, moving ? 1 : 0));
  if (moving && updateReadout) _eclLunSharpLater();

  if (showHorizon) {   // the half-plane below the horizon's line through the view (straight here)
    const BIG = 1e6, pts = [];
    for (let a = -90; a <= 90; a += 0.5) { const p = project(az0 + a, 0); if (p) pts.push(p); }
    if (pts.length > 1) {
      ctx.fillStyle = 'rgba(0,0,0,0.9)';
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (const p of pts) ctx.lineTo(p.x, p.y);
      const L = pts[pts.length - 1], F = pts[0];
      ctx.lineTo(L.x, L.y + BIG); ctx.lineTo(F.x, F.y + BIG); ctx.closePath(); ctx.fill();
    }
    // the geometric horizon (true altitude 0, ~0.48° above the apparent one), dashed, with both labelled
    const geo = [];
    for (let a = -90; a <= 90; a += 0.5) { const p = project(az0 + a, _eclipseApparentEl(0)); if (p) geo.push(p); }
    if (geo.length > 1) {
      ctx.save();
      ctx.setLineDash([6, 4]); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); geo.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      ctx.restore();
    }
    if (showLabels) {
      // at the right edge, clear of the altitude labels on the left (pre-rotation coordinates, as they are)
      const at = (ps) => { let b = null; for (const p of ps) if (!b || Math.abs(p.x - (W - 4)) < Math.abs(b.x - (W - 4))) b = p; return b; };
      const a = at(pts), g = at(geo);
      if (a) label('apparent horizon', W - 4, a.y - 6, 'right', '#000', 'rgba(255,255,255,0.6)');
      if (g) label('geometric horizon', W - 4, g.y - 6, 'right', '#fff', 'rgba(0,0,0,0.45)');
    }
  }
  ctx.restore();

  if (!updateReadout) return;
  _eclLunUpdateReadout(t, moon);
  const lbl = document.getElementById('eclipsePhaseLabel');
  if (lbl && _eclipseCircumstances) {
    const c = _eclipseCircumstances;
    lbl.textContent = _eclipseAnyVisible(c) ? _eclLunPhaseAt(t, c) : 'no eclipse here';
  }
}

// ── The map ───────────────────────────────────────────────────────────────────────────────────
const ECL_LUN_MAP_PEN = 'rgba(215,215,210,0.9)', ECL_LUN_MAP_UMB = 'rgba(232,120,70,0.95)';
const ECL_LUN_MAP_VEIL = 'rgba(6,8,12,0.13)';
// Per contact: the sublunar point and the horizon ring, split into the rising (west) and setting
// (east) halves, as unit vectors of the globe (_locPickVec); cached on the event
function _eclLunMapData(ev) {
  if (ev._lunMap) return ev._lunMap;
  const c = _eclLunContacts(ev).c, D2R = Math.PI / 180;
  const pole = _locPickVec(0, 90), out = [];
  for (const k of ECL_LUN_KEYS) {
    if (c[k] === undefined) continue;
    const h = ev.t0UtcHours + c[k];
    const g = _moonGeocentric(ev.year, ev.dayMonth, ev.dayDay, h);
    const gmst = _skyGMSTDeg(_skyToJulianDateUT(ev.year, ev.dayMonth, ev.dayDay, h));
    const lon = ((g.ra - gmst) % 360 + 540) % 360 - 180;
    const Sv = _locPickVec(lon, g.dec);
    const hp = Math.asin(6378.14 / g.dist) / D2R;
    const th = (90 - hp + ECL_LUN_REFRACTION_DEG) * D2R;
    let E = _sd3Cross(pole, Sv); const le = Math.hypot(E[0], E[1], E[2]); E = E.map(v => v / le);
    const Nn = _sd3Cross(Sv, E);
    const ring = [], rise = [];
    for (let i = 0; i <= 360; i++) {
      const a = i * D2R, cs = Math.cos(a), sn = Math.sin(a);
      const p = [0, 1, 2].map(j => Math.cos(th) * Sv[j] + Math.sin(th) * (cs * E[j] + sn * Nn[j]));
      ring.push(p);
      if (cs < 0) rise.push(p);   // west of the sublunar point: the Moon is rising there
    }
    // the halves as continuous lines (the ring starts on the setting side)
    const riseLine = rise, setA = [], setB = [];
    for (let i = 0; i <= 360; i++) { const cs = Math.cos(i * D2R); if (cs >= 0) (i < 180 ? setA : setB).push(ring[i]); }
    out.push({ key: k, umbral: k[0] === 'u', S: Sv, anti: Sv.map(v => -v), ring, rise: riseLine, set: setB.concat(setA) });
  }
  const g0 = ev.greatestEclipse;
  ev._lunMap = { lunar: true, lines: out, G: _locPickVec(g0.lonHemisphere * g0.lon, g0.hemisphere * g0.lat), mag: {} };
  return ev._lunMap;
}
function _eclLunMapDraw(ctx, V, w, h) {
  const ev = _eclipseActiveEvent, M = _eclLunMapData(ev);
  ctx.save();
  ctx.beginPath(); ctx.arc(V.cx, V.cy, V.R, 0, Math.PI * 2); ctx.clip();
  // veils: per contact, the side where the Moon is down (around the antipode of the sublunar point)
  const res = ctx.getTransform().a;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const Vp = Object.assign({}, V, { cx: V.cx * res, cy: V.cy * res, R: V.R * res });
  for (const L of M.lines) _eclMapFillZone(ctx, Vp, [L.ring], L.anti, ECL_LUN_MAP_VEIL);
  ctx.restore();
  ctx.lineJoin = 'round';
  for (const L of M.lines) {
    ctx.strokeStyle = L.umbral ? ECL_LUN_MAP_UMB : ECL_LUN_MAP_PEN;
    ctx.lineWidth = L.umbral ? 1.3 : 1.1;
    ctx.setLineDash([5, 3]); _locPickStrokeLines(ctx, V, [L.rise]);
    ctx.setLineDash([]); _locPickStrokeLines(ctx, V, [L.set]);
  }
  // labels: each half's name at its point nearest the view's centre that is still free
  ctx.font = "10px 'Share Tech Mono', monospace";
  const taken = [];
  const Lg = _eclLunMapLegendLayout(ctx, M, ev, h);
  taken.push({ x0: Lg.x0, y0: Lg.y0, x1: Lg.x0 + Lg.W, y1: Lg.y0 + Lg.H });
  const gS = _locPickProject(V, M.G);
  if (gS.z > 0) taken.push({ x0: gS.x - 8, y0: gS.y - 8, x1: gS.x + 8, y1: gS.y + 8 });
  const free = (b) => taken.every(q => b.x1 + 6 <= q.x0 || q.x1 + 6 <= b.x0 || b.y1 + 6 <= q.y0 || q.y1 + 6 <= b.y0);
  for (const L of M.lines) for (const half of [L.rise, L.set]) {
    const txt = L.key.toUpperCase(), wd = ctx.measureText(txt).width + 6;
    const cand = half.map(p => _locPickProject(V, p)).filter(s => s.z > 0.3).sort((a, b) => b.z - a.z);
    for (const s of cand) {
      const b = { x0: s.x - wd / 2, y0: s.y - 7, x1: s.x + wd / 2, y1: s.y + 7 };
      if (!free(b)) continue;
      taken.push(b); _eclMapLabel(ctx, txt, s.x, s.y, L.umbral ? '#f0a070' : '#e0e0da'); break;
    }
  }
  if (gS.z > 0) {
    ctx.beginPath(); ctx.arc(gS.x, gS.y, 5.5, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(gS.x, gS.y, 2, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.restore();
  _eclLunMapLegend(ctx, M, ev, h);
}
function _eclLunMapLegendLayout(ctx, M, ev, h) {
  const rows = [
    { kind: 'clear', text: 'Whole eclipse visible' },
    { kind: 'dark', text: 'None of it visible' },
    { kind: 'rise', text: 'Moonrise at a contact' },
    { kind: 'set', text: 'Moonset at a contact' },
    { kind: 'ge', text: 'Moon in the zenith at greatest' },
  ];
  const lineH = 15, pad = 8, x0 = 12, y0 = _locPickHeadTextBottom() + 8;
  ctx.font = "10px 'Share Tech Mono', monospace";
  const W = pad * 2 + 22 + Math.max(...rows.map(r => ctx.measureText(r.text).width));
  const H = pad * 2 + rows.length * lineH - 3;
  _eclMap.legendRows = rows.map(r => r.text);
  return { rows, x0, y0, W, H, lineH, pad };
}
function _eclLunMapLegend(ctx, M, ev, h) {
  const { rows, x0, y0, W, H, lineH, pad } = _eclLunMapLegendLayout(ctx, M, ev, h);
  _eclMapLegendBox = { x0, y0, x1: x0 + W, y1: y0 + H };
  ctx.fillStyle = 'rgba(7,9,13,0.72)'; ctx.fillRect(x0, y0, W, H);
  ctx.strokeStyle = 'rgba(160,200,240,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, H - 1);
  let y = y0 + pad + 5;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (const r of rows) {
    const sx = x0 + pad, sw = 16;
    if (r.kind === 'clear' || r.kind === 'dark') {
      ctx.fillStyle = r.kind === 'clear' ? 'rgba(220,226,232,0.85)' : 'rgba(40,44,52,0.95)';
      ctx.fillRect(sx, y - 4, sw, 8);
      ctx.strokeStyle = 'rgba(160,200,240,0.4)'; ctx.strokeRect(sx + 0.5, y - 3.5, sw - 1, 7);
    } else if (r.kind === 'ge') {
      ctx.beginPath(); ctx.arc(sx + sw / 2, y, 4.5, 0, Math.PI * 2); ctx.lineWidth = 1.3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.arc(sx + sw / 2, y, 1.6, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + sw, y);
      ctx.strokeStyle = ECL_LUN_MAP_UMB; ctx.lineWidth = 1.3;
      ctx.setLineDash(r.kind === 'rise' ? [5, 3] : []); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = '#d6dde5'; ctx.font = "10px 'Share Tech Mono', monospace";
    ctx.fillText(r.text, sx + sw + 6, y);
    y += lineH;
  }
}
