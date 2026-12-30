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
// They have their own canvas over the sky's (#nightSkyMeteorCanvas), so the sky is not drawn again.
const NS_MET_TAIL = 0.4;         // s, how long the trail behind the head takes to fade
const NS_MET_MAX = 300;          // at most this many at once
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
    vis: _nightSkyVisFactor(mag, _nightSkyAzOf(v), el), train: seen < 0 && s.v > 45 ? 1.2 - 0.4 * seen : 0 };
}
function _nsMetAt(m, t) {
  const k = m.v * t, p = [m.B[0] - m.d[0] * k, m.B[1] - m.d[1] * k, m.B[2] - m.d[2] * k], n = Math.hypot(p[0], p[1], p[2]) || 1;
  return [p[0] / n, p[1] / n, p[2] / n];
}
// Light along the flight, 0 to 1: a quicker end than beginning
function _nsMetLight(u) { return u <= 0 || u >= 1 ? 0 : Math.pow(u / 0.65, 0.7) * Math.pow((1 - u) / 0.35, 0.7 * 0.35 / 0.65); }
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
  ctx.lineCap = 'round';
  for (const m of _nsMet.list) {
    // slow meteors a little yellow, fast ones a little blue-green
    const f = Math.max(0, Math.min(1, (m.v - 30) / 40)), rgb = dark ? [255 - 45 * f, 244 + 9 * f, 214 + 34 * f].map(Math.round).join(',') : '0,0,0';
    const size = _nightSkyStarSize(m.mag), alpha = _nightSkyStarAlpha(m.mag) * m.vis, at = (t) => _nightSkyPlanetProjectRaw(layout, _nsMetAt(m, t));
    const stroke = (t0, t1, n, look) => {
      let a = at(t0);
      for (let i = 1; i <= n; i++) {
        const t = t0 + (t1 - t0) * i / n, b = at(t);
        if (a.visible && b.visible && Math.hypot(b.x - a.x, b.y - a.y) < w) {
          const [al, wd] = look(i / n, t);
          if (al > 0.004) {
            ctx.strokeStyle = 'rgba(' + rgb + ',' + Math.min(1, al * b.alpha).toFixed(3) + ')'; ctx.lineWidth = wd;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        a = b;
      }
    };
    if (m.train && m.t > m.T * 0.4) {   // a bright fast one leaves a glow for a second or two
      const g = m.t < m.T ? 1 : Math.max(0, 1 - (m.t - m.T) / m.train);
      stroke(m.T * 0.3, Math.min(m.t, m.T * 0.95), 10, (u, t) => [0.3 * g * g * _nsMetLight(t / m.T), size * 0.9]);
    }
    const tail = NS_MET_TAIL;
    if (m.t < m.T + tail) {
      const t1 = Math.min(m.t, m.T);
      stroke(Math.max(0, m.t - tail), t1, 18, (u, t) => { const age = 1 - (m.t - t) / tail; return [alpha * Math.pow(age, 1.5) * _nsMetLight(t / m.T), Math.max(0.7, size * 1.3 * (0.35 + 0.65 * age * _nsMetLight(t / m.T)))]; });
      const lit = m.t < m.T ? _nsMetLight(m.t / m.T) : 0, p = lit > 0 && m.mag < 1.5 ? at(m.t) : null;
      if (p && p.visible) {
        const R = size * (1.5 + Math.min(3, 0.6 * (1.5 - m.mag))), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R), al = alpha * lit * p.alpha;
        g.addColorStop(0, 'rgba(' + rgb + ',' + al.toFixed(3) + ')'); g.addColorStop(0.35, 'rgba(' + rgb + ',' + (al * 0.35).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 2 * Math.PI); ctx.fill();
      }
    }
  }
  ctx.restore();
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
  _nsMet.list = L.filter(m => m.t < m.T + Math.max(NS_MET_TAIL, m.train));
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
