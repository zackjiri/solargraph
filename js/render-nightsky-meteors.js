// ── Night Sky Planetarium: meteor showers (Display "Meteor showers", #chkNightSkyMeteors) ────────
// The radiants of the showers active on the date (window.IMO_SHOWERS, data/meteors/showers.js) and,
// while the time plays, their meteors.
// Rate: ZHR of the moment (the maximum's times the activity profile over solar longitude) * sin of the
// radiant's altitude * r^(limiting magnitude - 6.5), IMO's own formula turned round. The limiting
// magnitude is the sky's in each meteor's direction (_nightSkyAtmLimitAt: Bortle, twilight, the Moon), so
// a city loses the faint ones, which are most of them. With Atmosphere off it is 6.5, ZHR's own
// reference. The rate is for the whole sky, the view shows its part of it.
// Magnitudes: the shower's population (r times more meteors per magnitude) times the chance an
// observer notices one so far above the limit (_nsMetPerc).
// Path: a straight flight along the shower's direction through the layer it burns in, at the shower's
// velocity, seen in perspective, so a meteor near the radiant is short and slow, one 90° off long and fast.
// One hour of sky time brings one hour's meteors at any speed of Play; each flies in real time.
// Outbursts and storms (out in the data) come on top at their own moment, so the same year, night and
// place decide what is seen of them: the Leonids of 1966 over Arizona, not over Europe.
// Look (_nsMetLook): a faint one is a short, thin, white streak; with brightness come colour by velocity, a
// wake, an unsteady light, flares and, behind the fast ones, a green trail which glows on.
// They have their own canvas over the sky's (#nightSkyMeteorCanvas), so the sky is not drawn again.
const NS_MET_MAX = 300;          // at most this many at once
// Colours at full brightness by velocity (km/s): where it lights up, its head, the wake just behind it. Slow ones
// are yellow to orange (sodium), fast ones begin green (oxygen, high up) and turn blue-white (magnesium, iron).
const NS_MET_COLORS = [[20, [255, 208, 140], [255, 224, 170], [255, 170, 92]], [35, [255, 232, 186], [255, 244, 218], [255, 206, 140]],
  [50, [214, 255, 214], [250, 252, 246], [226, 240, 214]], [66, [150, 255, 176], [232, 244, 255], [178, 246, 206]]];
const NS_MET_OWN = { GEM: [[240, 255, 206], [250, 255, 232], [255, 226, 160]], PER: [[140, 255, 160], [255, 240, 236], [214, 246, 206]] };   // Geminids are whiter than their speed, Perseids go from green to a warm white
const NS_MET_GLOW = [104, 255, 84];   // the trail which glows on behind a bright fast one (oxygen)
const _nsMet = { list: [], ts: null, raf: 0, act: null, actKey: null, rates: null, ratesAt: -1e9, ratesKey: null, text: null };
function _nsMetOn() {
  return nightSkyActive && nightSkyTopView === 'visualization' && nightSkySubmode === 'planetarium'
    && document.getElementById('chkNightSkyMeteors').checked;
}
// The Sun's longitude (deg, J2000.0) at a JD, as the showers' maxima (_nsSgShowerPeakJD)
function _nsMetSunLon(jd) {
  const t = _skyFromJulianDateUT(jd), jde = _moonJDE(t.year, t.month, t.day, t.hourUT), T = (jde - 2451545) / 36525;
  return _skySunEclipticOfDate(jde).lambda - (5029.0966 * T + 1.11113 * T * T) / 3600;
}
function _nsMetWrap(d) { return ((d % 360) + 540) % 360 - 180; }
// Dates of the calendar (2027) as degrees of solar longitude from the shower's maximum
function _nsMetPrep(s) {
  if (s._d) return s._d;
  const at = (md) => { const [m, d] = md.split('-').map(Number); return _nsMetWrap(_nsMetSunLon(_skyToJulianDateUT(2027, m, d, 12)) - s.lon); };
  return (s._d = { from: at(s.act[0]) - 0.5, to: at(s.act[1]) + 0.5, drift: s.drift.map(([md, ra, dec]) => [at(md), ra, dec]) });
}
// A shower's outbursts, their maxima as JD: [{jd, zhr, h (width at half the peak, hours), year, est, pred, rad}]
function _nsMetOuts(s) {
  return s._o || (s._o = (s.out || []).map(([t, zhr, h, note, rad]) => {
    const year = parseInt(t, 10), q = t.split(/[-: ]/).map(Number);
    const jd = t.includes('L') ? _nsSgShowerPeakJD(year, parseFloat(t.split('L')[1])) : _skyToJulianDateUT(year, q[1], q[2], q[3] + q[4] / 60);
    return { jd, zhr, h, year, est: note === 'e', pred: note === 'p', rad: rad || null };
  }));
}
// The strongest outburst of a local year when it is above the usual maximum (not a prediction), for the Sun Graph
function _nsMetYearOut(s, year) {
  let best = null;
  for (const o of _nsMetOuts(s)) if (o.year === year && !o.pred && o.zhr > parseInt(s.zhr, 10) && (!best || o.zhr > best.zhr)) best = o;
  return best;
}
function _nsMetOutName(o) { return (o.pred ? 'predicted ' : '') + (o.zhr >= 1000 ? 'storm' : 'outburst'); }
// The showers active at the moment shown: [{s, zhr, a (opacity), burst, ra, dec}]
function _nsMetActive() {
  const jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT), key = Math.round(jd * 1440);   // 1 min
  if (_nsMet.actKey === key) return _nsMet.act;
  const lon = _nsMetSunLon(jd), out = [];
  for (const s of window.IMO_SHOWERS || []) {
    const p = _nsMetPrep(s), x = _nsMetWrap(lon - s.lon);
    const on = x > p.from && x < p.to;
    let share = 0;
    if (on) for (const [f, up, down] of s.prof) share += f * Math.pow(10, -(x < 0 ? up : down) * Math.abs(x));
    // an outburst over it: a bell curve in time, up to its own peak
    let zhr = parseInt(s.zhr, 10) * share, burst = null, bell = 0;
    for (const o of _nsMetOuts(s)) {
      const g = Math.exp(-4 * Math.LN2 * ((jd - o.jd) * 24 / o.h) ** 2), z = o.zhr * g;
      if (z > zhr && z >= 0.5) { zhr = z; burst = o; bell = g; }
    }
    if (!burst && (!on || s.minor && zhr < 0.5)) continue;
    const D = p.drift;   // the radiant between the table's days, held past its ends
    let i = 0;
    while (i < D.length - 2 && x > D[i + 1][0]) i++;
    const u = Math.max(0, Math.min(1, (x - D[i][0]) / (D[i + 1][0] - D[i][0])));
    // fading in over the first degree and out over the last, between them by how near the maximum is
    const edge = Math.min(1, x - p.from, p.to - x), near = (q) => Math.max(0, 1 + Math.log10(q) / 1.5);
    const a = Math.max(on ? edge * (0.25 + 0.75 * near(share)) : 0, burst ? 0.25 + 0.75 * near(bell) : 0);
    const own = burst && burst.rad;
    out.push({ s, zhr, a, burst, ra: own ? own[0] : D[i][1] + u * (D[i + 1][1] - D[i][1]), dec: own ? own[1] : D[i][2] + u * (D[i + 1][2] - D[i][2]) });
  }
  _nsMet.actKey = key;
  return (_nsMet.act = out);
}
function _nsMetRadiant(q) { return _skyStarAzEl(q.ra, q.dec, nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT); }
// The chance that an observer sees a meteor d mag brighter than the limit, the field of view included:
// Koschack & Rendtel (1990) as fitted in the R package vismeteor
function _nsMetPerc(d) {
  const x = d + 0.5;
  return x <= 0 ? 0 : 1 - Math.exp(-(0.003 * x + 0.0056 * x * x + 0.0014 * x ** 4));
}
// How far above the limit the seen meteors of population index r are: the cumulative shares by 0.1 mag
const _nsMetCdfs = {};
function _nsMetCdf(r) {
  if (_nsMetCdfs[r]) return _nsMetCdfs[r];
  const c = []; let sum = 0;
  for (let i = 0; i < 145; i++) c.push(sum += Math.pow(r, -(i + 0.5) / 10) * _nsMetPerc((i + 0.5) / 10));
  return (_nsMetCdfs[r] = c.map(v => v / sum));
}
// The share of the seen meteors at least d mag above the limit (the slider "Mag ≤" hides the rest)
function _nsMetShareTo(r, d) { return d <= 0 ? 1 : 1 - (_nsMetCdf(r)[Math.min(144, Math.round(d * 10) - 1)] || 0); }
function _nsMetLimit(v) { const L = _nightSkyAtmLimitAt(v); return L === Infinity ? 6.5 : L; }
// The sky by direction: 60 of them evenly over it, [limit, extinction]
function _nsMetSky() {
  const out = [];
  for (let i = 0; i < 60; i++) {
    const z = (i + 0.5) / 60, c = Math.sqrt(1 - z * z), a = i * 2.399963, v = [c * Math.sin(a), c * Math.cos(a), z];
    out.push([_nsMetLimit(v), _nightSkyExtinctionMag(Math.asin(z) * 180 / Math.PI)]);
  }
  return out;
}
// Rates now, renewed four times a second at most: [{q, az, el, dir, ref: per hour before the thinning, seen: per hour}]
// The dimming near the horizon is part of what a ZHR was measured through: k keeps a dark sky's rate at ZHR * sin h.
function _nsMetRates() {
  const now = performance.now(), key = [LAT, hemisphere, LONG, lonHemisphere, nightSkyAtmosphereOn, _nightSkyBortleKey(), _nightSkySliderLimit(),
    Math.round(_skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT) * 1440)].join('|');
  if (_nsMet.rates && (_nsMet.ratesKey === key || now - _nsMet.ratesAt < 250 && _nightSkyAnimActive)) return _nsMet.rates;
  const act = _nsMetActive(), sky = act.length ? _nsMetSky() : null, slider = _nightSkySliderLimit();
  const top = act.length ? Math.max(...sky.map(q => q[0])) + 0.2 : 0;   // drawn by lot for the darkest part of the sky, thinned elsewhere
  _nsMet.rates = act.map((q) => {
    const p = _nsMetRadiant(q), r = q.s.r, base = q.zhr * Math.max(0, Math.sin(p.el * Math.PI / 180));
    let k = 0, sum = 0;
    for (const [L, ext] of sky) { k += Math.pow(r, -ext); sum += Math.pow(r, L - ext - 6.5) * _nsMetShareTo(r, L - slider); }
    return { q, az: p.az, el: p.el, dir: _skyDomeUnitVec(p.az, p.el), top, ref: base * Math.pow(r, top - 6.5) * sky.length / k, seen: base * sum / k };
  });
  _nsMet.ratesAt = now; _nsMet.ratesKey = key;
  return _nsMet.rates;
}
function _nsMetPoisson(m) {
  if (m > 30) return Math.max(0, Math.round(m + Math.sqrt(m) * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())));
  let n = 0, p = Math.random(); const e = Math.exp(-m);
  while (p > e) { n++; p *= Math.random(); }
  return n;
}
// One meteor of a rate's shower, or null when this sky hides it. B: where it lights up, km from the
// observer (east, north, up; the Earth's curve in the height); it flies along -dir.
function _nsMetMake(R) {
  const s = R.q.s, z = Math.random(), c = Math.sqrt(1 - z * z), a = 2 * Math.PI * Math.random();
  const v = [c * Math.sin(a), c * Math.cos(a), z], el = Math.asin(z) * 180 / Math.PI;
  const C = _nsMetCdf(s.r), u = Math.random();
  let i = C.findIndex(q => q >= u); if (i < 0) i = C.length - 1;
  const seen = R.top - (i + Math.random()) / 10, L = _nsMetLimit(v), ext = _nightSkyExtinctionMag(el), mag = seen + ext;
  if (mag > _nightSkySliderLimit() || Math.random() >= _nsMetPerc(L - mag) / _nsMetPerc(R.top - seen)) return null;
  // the layer: the faster the higher; the brighter the longer
  const top = 78 + 0.55 * s.v, dh = Math.max(8, Math.min(35, 10 + 2 * (5 - seen))) * (0.8 + 0.4 * Math.random()), E = 6371;
  const mid = top - dh / 2, dist = Math.sqrt((E * z) ** 2 + 2 * E * mid + mid * mid) - E * z;
  const len = Math.min(180, dh / Math.max(0.08, R.dir[2]));
  return { d: R.dir, B: v.map((q, k) => q * dist + R.dir[k] * len / 2), v: s.v, T: len / s.v, t: 0, mag, code: s.code,
    vis: _nightSkyVisFactor(mag, _nightSkyAzOf(v), el), look: _nsMetLook(seen, s.v, s.code, len / s.v) };
}
// How a meteor of magnitude mag looks. b: 0 a faint one, 1 a bright one (0 mag), up to 2 a fireball (-4 and more).
// F: where on its way it is brightest; p: how steeply it gets there; wake: s, how long the light behind the head
// lasts; burn: how unevenly a bright one burns; glow, glowT: the green trail, how strong and how long (s); flares: [where, how strong, how wide, puffs];
// rip: unsteady light; C: its colours, paler the fainter it is, as the eye sees no colour in a faint light.
function _nsMetLook(mag, v, code, T) {
  const go = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, rnd = (a, b) => a + (b - a) * Math.random();
  const b = go(-mag, -4, 0) + go(-mag, 0, 4), fast = go(v, 38, 58), pick = Math.random();
  // a faint one is a crumb or a loose cluster of dust: brightest anywhere past a third; a bright solid one lasts nearly to its end
  const F = b < 0.4 ? rnd(0.38, 0.7) : pick < 0.25 ? rnd(0.5, 0.6) : rnd(0.66, 0.84) + 0.04 * (1 - fast);
  const flares = [], n = b < 0.75 ? 0 : b < 1.3 ? (pick > 0.62 ? 1 : 0) : 1 + (pick > 0.5) + (pick > 0.85);
  for (let i = 0; i < n; i++) flares.push([i ? rnd(0.35, 0.9) : Math.min(0.92, F + rnd(-0.04, 0.12)), rnd(0.35, 0.7) * Math.min(1.5, b), rnd(0.02, 0.045),
    b < 1.25 ? null : [0, 1, 2, 3].map(() => [rnd(-0.03, 0.035), rnd(-0.5, 0.5), rnd(0.7, 1.3), rnd(0.25, 0.5)])]);
  const burn = b < 0.75 ? null : [];   // the pieces it loses (_nsMetBurn), unevenly far apart
  if (burn) for (let c = rnd(0.06, 0.2); c < 0.95; c += rnd(0.06, 0.2)) burn.push([c, rnd(0.15, 0.75), rnd(0.035, 0.1)]);
  let k = NS_MET_COLORS.length - 2; while (k > 0 && v < NS_MET_COLORS[k][0]) k--;
  const A = NS_MET_COLORS[k], B = NS_MET_COLORS[k + 1], u = Math.max(0, Math.min(1, (v - A[0]) / (B[0] - A[0]))), sat = 0.12 + 0.88 * go(b, 0.1, 1);
  const C = (NS_MET_OWN[code] || [1, 2, 3].map(i => A[i].map((c, q) => c + (B[i][q] - c) * u))).map(c => c.map(q => 250 + (q - 250) * sat));
  const glow = fast * go(b, 0.7, 1.7), glowT = 0.35 + 0.85 * Math.max(0, b - 0.7), wake = Math.min(0.2, (0.055 + 0.07 * Math.min(1.4, b)) * (1.35 - 0.35 * fast));
  return { b, F, p: rnd(0.6, 1) + 0.25 * (b > 0.9), wake, glow, glowT, flares, burn, C, rip: b < 0.6 || burn ? 0 : rnd(0, 0.12), rf: rnd(5, 11), rp: rnd(0, 6.28),
    after: Math.max(4 * wake, glow > 0.05 ? 1.25 * glowT * Math.log(1.3 * glow / 0.05) + 0.3 : 0, n && b >= 1.25 ? 0.9 : 0) };
}
function _nsMetAt(m, t) {
  const k = m.v * t, p = [m.B[0] - m.d[0] * k, m.B[1] - m.d[1] * k, m.B[2] - m.d[2] * k], n = Math.hypot(p[0], p[1], p[2]) || 1;
  return [p[0] / n, p[1] / n, p[2] / n];
}
// How unevenly it burns: it loses its matter in pieces, each let go at once and burnt up on the way on, so the light
// rises steeply and falls slowly after it. E: [where, how much, how long it lasts]; about 0.6 to 1.5
function _nsMetBurn(E, u) {
  let m = 0.65;
  for (const [c, h, w] of E) m += h * Math.exp(-(((u - c) / (u < c ? 0.5 * w : w)) ** 2));
  return m * (1 + 0.07 * Math.sin(61 * u + 5 * Math.sin(17 * u)) + 0.05 * Math.sin(143 * u + 1.7));   // and a fine grain
}
// Light along the flight (u: 0 to 1), about 1 at its brightest, more in a flare
function _nsMetLight(K, u) {
  if (u <= 0 || u >= 1) return 0;
  let l = Math.pow(u / K.F, K.p) * Math.pow((1 - u) / (1 - K.F), K.p * (1 - K.F) / K.F) * (1 - K.rip * (0.5 + 0.5 * Math.sin(6.28 * K.rf * u + K.rp)));
  if (K.burn) l *= _nsMetBurn(K.burn, u);
  for (const [c, h, w] of K.flares) l += h * Math.exp(-(((u - c) / w) ** 2)) * Math.min(1, 12 * (1 - u));
  return l;
}
// A soft round light
function _nsMetSpot(c, x, y, R, rgb, a) {
  if (a <= 0.004) return;
  const G = c.createRadialGradient(x, y, 0, x, y, R);
  for (const [o, f] of [[0, 1], [0.12, 0.72], [0.3, 0.33], [0.55, 0.1], [0.8, 0.02], [1, 0]]) G.addColorStop(o, `rgba(${rgb},${Math.min(1, a * f).toFixed(3)})`);
  c.fillStyle = G; c.beginPath(); c.arc(x, y, R, 0, 6.2832); c.fill();
}
function _nsMetCanvas() {
  const cv = document.getElementById('nightSkyMeteorCanvas'), sky = document.getElementById('nightSkyCanvas');
  if (cv.width !== sky.width || cv.height !== sky.height) { cv.width = sky.width; cv.height = sky.height; cv.style.width = sky.style.width; cv.style.height = sky.style.height; }
  return cv;
}
function _nsMetDraw() {
  const cv = _nsMetCanvas(), ctx = cv.getContext('2d'), dpr = document.getElementById('nightSkyCanvas')._res || 1;
  cv.style.display = _nsMet.list.length ? 'block' : 'none';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = cv.width / dpr, h = cv.height / dpr;
  ctx.clearRect(0, 0, w, h);
  if (!_nsMet.list.length) return;
  const layout = _nightSkyPlanetLayout(w, h), dark = !document.body.classList.contains('light');
  ctx.save();
  _nightSkyClipToSky(ctx, layout);
  if (dark) ctx.globalCompositeOperation = 'lighter';
  for (const m of _nsMet.list) _nsMetDrawOne(ctx, layout, m, dark, w);
  ctx.restore();
}
// One meteor: the trail as a filled band with the light along it as a gradient (strokes one after another
// would show their joints), then its flares and its head
function _nsMetDrawOne(ctx, layout, m, dark, w) {
  const K = m.look, end = Math.min(m.t, m.T), at = (t) => _nightSkyPlanetProjectRaw(layout, _nsMetAt(m, t)), size = _nightSkyStarSize(m.mag), alpha = _nightSkyStarAlpha(m.mag) * m.vis;
  const css = (c) => dark ? c.map(Math.round).join(',') : '0,0,0', mix = (a, b, u) => a.map((q, i) => q + (b[i] - q) * u);
  const head = (u) => mix(K.C[0], K.C[1], Math.max(0, Math.min(1, (u - 0.1) / 0.45)));
  // from the head back to where it is dark, the points closer together near the head
  const back = K.glow > 0.05 ? 0 : Math.max(0, m.t - 5 * K.wake), N = K.b < 0.5 ? 10 : K.burn && _nsMet.list.length < 80 ? 56 : 22, P = [];   // less detail in a storm
  for (let i = 0; i <= N && end > back; i++) {
    const t = end - (end - back) * (i / N) ** (K.glow > 0.05 ? 1.25 : 1.8), q = at(t), L = P[P.length - 1];
    if (!q.visible || L && Math.hypot(q.x - L.x, q.y - L.y) > w) break;
    const u = t / m.T, a = m.t - t, l = _nsMetLight(K, u);
    const white = l * Math.exp(-a / K.wake), g = K.glow ? Math.max(0, K.glow * Math.min(1.35, l) * (1 - 0.75 * Math.max(0, (u - 0.75) / 0.25)) * (1 - Math.exp(-a / 0.2)) * Math.exp(-a / (K.glowT * (0.65 + 0.45 * Math.min(1.35, l)))) - 0.04) : 0;
    P.push({ x: q.x, y: q.y, u, a, white: white * q.alpha, g: g * q.alpha });
  }
  const A = P[0], Z = P[P.length - 1], dx = A ? Z.x - A.x : 0, dy = A ? Z.y - A.y : 0, len = Math.hypot(dx, dy);
  if (len > 0.5) {
    const nx = -dy / len, ny = dx / len, col = P.map(q => css(mix(mix(head(q.u), K.C[2], Math.min(1, 0.8 * q.a / K.wake)), NS_MET_GLOW, q.g / (q.g + q.white + 1e-6))));
    const band = (r, al) => {
      const G = ctx.createLinearGradient(A.x, A.y, Z.x, Z.y);
      let o = 0;
      P.forEach((q, i) => { o = Math.max(o, Math.min(1, ((q.x - A.x) * dx + (q.y - A.y) * dy) / (len * len))); G.addColorStop(o, `rgba(${col[i]},${Math.min(1, al * (q.white + q.g)).toFixed(3)})`); });
      const wd = (q) => r * (0.3 + 0.75 * Math.min(1.3, q.white + q.g));
      ctx.fillStyle = G; ctx.beginPath();
      P.forEach((q, i) => { const e = wd(q); if (i) ctx.lineTo(q.x + nx * e, q.y + ny * e); else ctx.moveTo(q.x + nx * e, q.y + ny * e); });
      for (let i = N; i >= 0; i--) if (P[i]) { const q = P[i], e = wd(q); ctx.lineTo(q.x - nx * e, q.y - ny * e); }
      ctx.fill();
    };
    if (K.b > 0.6) band(size * 1.7, 0.16 * alpha);
    band(Math.max(0.6, size * (0.4 + 0.03 * K.b)), alpha * (K.b < 0.5 ? 1.3 : 1));
  }
  // the clouds left by the flares of a fireball: white, then a moment of its wake's colour
  for (const [c, h, , puffs] of K.flares) for (const [s, off, k, al] of puffs || []) {
    const e = m.t - (c + s) * m.T; if (e < 0) continue;
    const q = at((c + s) * m.T), R = size * 4 * k * (1 + 0.6 * Math.min(1, e)), up = Math.min(1, e / 0.06) * h * al * alpha * q.alpha;
    if (!q.visible) continue;
    _nsMetSpot(ctx, q.x + off * R * 0.5, q.y - off * R * 0.35, R, css(K.C[1]), 0.8 * up * Math.exp(-e / 0.16));
    _nsMetSpot(ctx, q.x + off * R * 0.5, q.y - off * R * 0.35, 1.2 * R, css(K.glow > 0.3 ? NS_MET_GLOW : K.C[2]), 0.25 * up * (1 - Math.exp(-e / 0.16)) * Math.exp(-e / 0.45));
  }
  const l = m.t < m.T ? _nsMetLight(K, m.t / m.T) : 0, q = l > 0 ? at(m.t) : null;
  if (q && q.visible) {
    const c = css(head(m.t / m.T)), al = alpha * q.alpha;
    if (K.b > 0.45) _nsMetSpot(ctx, q.x, q.y, size * (1.6 + 1.7 * K.b * Math.min(1.8, l)), c, 0.55 * al * Math.min(1, l) * Math.min(1, K.b));
    _nsMetSpot(ctx, q.x, q.y, Math.max(1.4, size * (0.75 + 0.2 * K.b)), css(mix(head(m.t / m.T), [255, 255, 255], Math.min(1, 0.7 * K.b))), 1.4 * al * Math.min(1.2, l));
  }
}
// Every frame while the time plays (_nightSkyAnimFrame), then until the last one is gone. None over a
// presented photo, during a star trails exposure or under the SELECT window.
function _nsMetTick(ts) {
  if (typeof _nyr !== 'undefined' && _nyr.met) return;   // the New Year macro's own one (render-newyear.js)
  const L = _nsMet.list, dt = _nsMet.ts === null ? 0 : Math.max(0, Math.min(1, (ts - _nsMet.ts) / 1000));
  _nsMet.ts = ts;
  const on = _nsMetOn() && !_nightSkyActiveFrame && !(typeof _locPick !== 'undefined' && _locPick.open)
    && !(typeof _nsTr !== 'undefined' && _nsTr.state === 'exposing');
  if (!on) { if (L.length) { L.length = 0; _nsMetDraw(); } _nsMet.ts = null; return; }
  const had = L.length;
  for (const m of L) m.t += dt;
  _nsMet.list = L.filter(m => m.t < m.T + m.look.after);
  if (_nightSkyAnimActive && _skyDataLoaded) {
    const hours = dt * _nightSkyAnimRateHps();
    for (const R of _nsMetRates()) {
      if (R.el <= 0) continue;
      for (let n = Math.min(2000, _nsMetPoisson(R.ref * hours)); n > 0 && _nsMet.list.length < NS_MET_MAX; n--) {   // a storm in fast playback fills the limit
        const m = _nsMetMake(R);
        if (m) _nsMet.list.push(m);
      }
    }
    _nsMetReadout();
  }
  if (had || _nsMet.list.length) _nsMetDraw();
  if (!_nightSkyAnimActive) {
    if (_nsMet.list.length) { if (!_nsMet.raf) _nsMet.raf = requestAnimationFrame((t) => { _nsMet.raf = 0; _nsMetTick(t); }); }
    else _nsMet.ts = null;
  }
}
// The radiants, with Labels on: a ring with short rays and the shower's name, the stronger the nearer the maximum
function _nsMetDrawRadiants(ctx, layout) {
  if (!_nsMetOn() || !_nightSkyLabelsWanted()) return;
  const col = document.body.classList.contains('light') ? '#3a4a6a' : '#f2f6ff';
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  ctx.font = '10px Helvetica, Arial, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (const q of _nsMetActive()) {
    const p = _nsMetRadiant(q);
    if (p.el <= 0) continue;
    const c = _nightSkyPlanetProject(layout, p.az, p.el);
    if (!c.visible) continue;
    ctx.globalAlpha = q.a * c.alpha;
    ctx.beginPath(); ctx.arc(c.x, c.y, 3, 0, 2 * Math.PI);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r = i % 2 ? 9 : 12;
      ctx.moveTo(c.x + 6 * Math.cos(a), c.y + 6 * Math.sin(a)); ctx.lineTo(c.x + r * Math.cos(a), c.y + r * Math.sin(a));
    }
    ctx.stroke();
    ctx.fillText(q.s.name, c.x + 16, c.y);
  }
  ctx.restore();
}
// Large rates to two figures, they are not known better: 61 000
function _nsMetNum(n) {
  const p = n >= 1000 ? Math.pow(10, Math.floor(Math.log10(n)) - 1) : 1;
  return String(Math.round(n / p) * p).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
}
// Under the switch: each active shower's meteors per hour over the whole sky here and now
function _nsMetReadout() {
  const box = document.getElementById('nightSkyMeteorSubrow'), pl = nightSkySubmode === 'planetarium', on = _nsMetOn();
  document.getElementById('nightSkyMeteorRow').style.display = pl ? '' : 'none';
  box.style.display = on ? 'flex' : 'none';
  if (!on) return;
  const lines = _nsMetRates().filter(R => R.q.zhr >= 0.05).sort((a, b) => b.q.zhr - a.q.zhr)
    .map(R => [R.q.s.name + (R.q.burst ? ' ' + _nsMetOutName(R.q.burst) : ''), R.el <= 0 ? 'radiant down' : R.seen >= 0.95 ? _nsMetNum(R.seen) + '/h' : R.seen >= 0.05 ? '<1/h' : '0/h']);
  if (!lines.length) lines.push(['No shower active', '']);
  const text = lines.map(l => l.join('|')).join('\n');
  if (text === _nsMet.text) return;
  _nsMet.text = text;
  box.textContent = '';
  for (const l of lines) {
    const row = document.createElement('div');
    for (const t of l) { const s = document.createElement('span'); s.textContent = t; row.appendChild(s); }
    box.appendChild(row);
  }
}
document.getElementById('chkNightSkyMeteors').addEventListener('change', () => { if (nightSkyActive) drawNightSky(); if (!_nightSkyAnimActive) _nsMetTick(performance.now()); });
