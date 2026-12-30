// ─── Stars and planets as light (Night Sky, Planetarium, Real world, dark theme) ────────────────
// With Real world on (_glowShown) a star is a point of light instead of a disc: a soft core whose
// strength and size grow with its brightness, a faint glow from magnitude 2.2 up and fine rays, as
// the eye sees them, from 1.5 up, each growing in gradually; a planet has four spikes in place of the
// rays. The colour is the star's own (B-V), paler for faint stars, which the eye sees without colour.
// Each look is one small image (_nsStarsSprite) by magnitude (1/8), colour, size and kind, kept with
// the others in a shared picture (_nsStarsPlace) and added to the sky ('lighter'). While the zoom
// moves, the images at hand are stretched; the sharp ones for the new size follow (_nsStarsLook).
// In the twilight (and a solar eclipse) a bright star or planet comes out as a tiny dot, grows and
// brightens as the sky darkens, and only then gets its rays or spikes (_nsStarsDusk).
// Twinkling: in the plain view the stars go to a canvas of their own over the sky
// (#nightSkyStarCanvas), painted about 30 times a second in real time, also while the time stands,
// so the sky under it is not drawn again. The land of the Atoll is cut out of it and the stars behind
// the Moon and the Sun are left out. The brightness changes more the longer the way through the air (airmass^1.5) and
// bright low stars flash in colours; planets shine steadily. With a presented photo, Equipment, star
// trails or the system's reduced motion the same stars are drawn still, into the sky itself.
const NS_STARS_MS = 30, NS_STARS_CORE_PX = 0.42, NS_STARS_OUT_EXP = 0.9;
const NS_STARS_PAGE_W = 2048, NS_STARS_PAGE_H = 1024, NS_STARS_PAGES = 4, NS_STARS_PAGES_MAX = 8;   // the shared picture's pages, made as needed; over 4 only when one drawing uses them all, then kept
const NS_STARS_STILL_MS = 160, NS_STARS_WARM_MS = 5, NS_STARS_STRETCH = 1.25;   // _nsStarsLook, _nsStarsWarm
const NS_STARS_CHROMA = [[255, 90, 60], [255, 190, 90], [120, 255, 170], [90, 140, 255]];
const NS_STARS_BV = [[-0.3, [150, 180, 255]], [0, [190, 210, 255]], [0.3, [235, 240, 255]], [0.6, [255, 244, 225]],
  [1.0, [255, 214, 165]], [1.5, [255, 180, 115]], [1.9, [255, 150, 85]]];
const NS_STARS_RAYS = (() => {   // direction, strength, length: uneven, the same for every star (they arise in the eye)
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, a = [];
  for (let i = 0; i < 14; i++) a.push({ t: (i + 0.6 * rnd()) / 14 * 2 * Math.PI, w: 0.3 + 0.45 * rnd(), l: 0.6 + 0.6 * rnd() });
  return a;
})();
const _nsStars = { list: [], calm: [], live: false, night: 6.5, down: 0, raf: 0, last: 0, sprites: new Map(), pages: [], page: 0, turn: 0, look: 0, next: 0, want: 0, scale: 0, still: 0, cols: [], colIds: new Map(), mask: null, maskOn: false };
const _nsStarsClamp = (x) => Math.max(0, Math.min(1, x));
const _nsStarsCalm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

function _nsStarsReal() { return nightSkySubmode === 'planetarium' && _glowShown(); }
function _nsStarsLive() {
  return _nsStarsReal() && _nightSkyFieldLimit === null && !_nightSkyActiveFrame && !_nsStarsCalm.matches
    && !(typeof _nsEq !== 'undefined' && _nsEq.shown.length) && !(typeof _nsTr !== 'undefined' && _nsTr.state === 'exposing');
}
function _nsStarsCol(rgb) {   // a colour's number
  const k = rgb.join();
  let i = _nsStars.colIds.get(k);
  if (i === undefined) { i = _nsStars.cols.push(rgb) - 1; _nsStars.colIds.set(k, i); }
  return i;
}
// The colour of a star of colour index bv, seen at magnitude em; kept on the star's own record o
function _nsStarsColOf(o, bv, em) {
  const step = Math.round(4 * Math.max(0.15, Math.min(1, (4.2 - em) / 3)));
  const kept = o.nsCol || (o.nsCol = []);
  if (kept[step] !== undefined) return kept[step];
  const T = NS_STARS_BV, b = Math.max(-0.3, Math.min(1.9, Number.isFinite(parseFloat(bv)) ? parseFloat(bv) : 0.4));
  let i = 1; while (b > T[i][0]) i++;
  const f = (b - T[i - 1][0]) / (T[i][0] - T[i - 1][0]);
  return (kept[step] = _nsStarsCol(T[i][1].map((c, j) => {
    const v = Math.round((T[i - 1][1][j] + f * (c - T[i - 1][1][j])) / 8) * 8;
    return Math.min(255, Math.round(235 + step / 4 * (v - 235)));
  })));
}
// The twilight: down is how many magnitudes the sky's limit is short of this place's dark night
function _nsStarsDuskSet() {
  _nsStars.night = _nightSkyTwilightLM(-30);
  _nsStars.down = Math.max(0, _nsStars.night - _nightSkyAtmLimit());
}
const NS_STARS_DOT = 4;   // the magnitude whose look an object has when it just comes out
// The magnitude an object of magnitude m is drawn as: NS_STARS_DOT when the limit has just reached it, its own at night
function _nsStarsDusk(m) {
  const S = _nsStars;
  if (S.down < 0.05 || m >= NS_STARS_DOT) return m;
  const grown = Math.pow(_nsStarsClamp(1 - S.down / (S.night - m)), 2);
  return NS_STARS_DOT + grown * (m - NS_STARS_DOT);
}
// A planet's spikes 0..1: Venus's from the Sun some 4° down, a fainter planet's later, all full from about 13°
function _nsStarsSpikes(m) {
  const t = _nsStarsClamp(1 - (_nsStars.down - 1) / (3.5 - 0.3 * m));
  return Math.round(16 * t * t * (3 - 2 * t)) / 16;
}
// A place for an image of n x n px: rows of images of about the same height. With all pages full the
// one not used for the longest time is emptied and its images are made again when needed; one used by
// the present drawing (S.turn) only at NS_STARS_PAGES_MAX, and _nsStarsBlitAll then makes up for it.
function _nsStarsPlace(n) {
  const S = _nsStars, W = NS_STARS_PAGE_W, H = NS_STARS_PAGE_H, h = Math.ceil((n + 1) / 16) * 16;
  for (;;) {
    let P = S.pages[S.page];
    if (!P) {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      P = S.pages[S.page] = { cv, ctx, img: ctx.createImageData(W, H), rows: new Map(), top: 0, keys: [], dirty: null, used: 0 };
    }
    let row = P.rows.get(h);
    if ((!row || row.x + n + 1 > W) && P.top + h <= H) { row = { x: 0, y: P.top }; P.top += h; P.rows.set(h, row); }
    if (row && row.x + n + 1 <= W) { const x = row.x; row.x += n + 1; return { P, x, y: row.y }; }
    let next = S.pages.length;
    if (next >= NS_STARS_PAGES) {
      let old = 0;
      S.pages.forEach((q, i) => { if (q.used < S.pages[old].used) old = i; });
      if (S.pages[old].used < S.turn || next >= NS_STARS_PAGES_MAX) next = old;
    }
    S.page = next;
    const N = S.pages[S.page];
    if (N) {
      for (const k of N.keys) { S.sprites.get(k).P = null; S.sprites.delete(k); }
      N.img.data.fill(0); N.ctx.clearRect(0, 0, W, H);
      N.rows.clear(); N.top = 0; N.keys = []; N.dirty = null;
    }
  }
}
// The new images into the pages' canvases, all at once: a canvas written to between two drawings from
// it would be copied each time
function _nsStarsFlush() {
  for (const P of _nsStars.pages) {
    if (!P.dirty) continue;
    const [x0, y0, x1, y1] = P.dirty;
    P.ctx.putImageData(P.img, 0, 0, x0, y0, x1 - x0, y1 - y0);
    P.dirty = null;
  }
}
function _nsStarsKey(m8, col, planet, g) { return (((m8 + 64) * 128 + Math.round(20 * g)) * 4096 + col) * 18 + (planet === false ? 0 : 1 + Math.round(16 * planet)); }
function _nsStarsMag8(mag) { return Math.round(8 * Math.max(-5, Math.min(7.5, mag))); }
// The look of magnitude mag at the size g: {P, x, y, n, half}, its page, place and width there in px,
// half its half-width in CSS px. planet: the strength of its spikes, false for a star
function _nsStarsSprite(mag, col, planet, g) {
  const S = _nsStars, m8 = _nsStarsMag8(mag), key = _nsStarsKey(m8, col, planet, g);
  const had = S.sprites.get(key);
  if (had) { had.P.used = S.turn; return had; }
  const C = _nsStarsClamp, m = m8 / 8;
  // the core's strength doubles with every magnitude (faster past 4, so the faint stars stay back and
  // the constellations stand out), its size grows too
  const P = Math.min(5.5, Math.pow(2, 3.9 - m) * Math.pow(0.68, Math.max(0, m - 4)));
  // zoomed out all of it shrinks, the core to NS_STARS_CORE_PX at the least, so the faint stars stay
  const G = Math.max(1, g), sg = Math.max(0.46 + 0.15 * Math.max(0, Math.min(3.9, 4.4 - m)), g < 1 ? NS_STARS_CORE_PX / g : 0);
  const glow = 0.16 * C((2.2 - m) / 2.6), ray = planet !== false ? 0 : 0.95 * C((1.5 - m) / 1.6), spike = planet ? planet * (0.45 + 0.55 * C((1 - m) / 4)) : 0;
  const len = planet ? (0.3 + 0.7 * planet) * (3 + 4.2 * C((1 - m) / 5.5)) : 2.6 + 2.4 * C((1.2 - m) / 2.7);
  // zoomed in the core grows more slowly than the rays, and the rays get thinner
  const soft = C((3 - m) / 2), cg = Math.pow(G, 0.45), rw = 0.16 / Math.pow(G, 0.8), sw = 0.2 / Math.pow(G, 0.8);
  const half = Math.ceil((spike ? 5 * len + 2 : ray ? 5.5 * len + 2 : glow ? 13 : 5) * (glow ? g : G)), d = Math.max(2, Math.min(3, window.devicePixelRatio || 1)), n = Math.ceil(2 * half * d);
  const at = _nsStarsPlace(n), P0 = at.P; P0.used = S.turn;
  const D = P0.img.data, k = S.cols[col].map(v => Math.pow(v / 255, 1.6));
  const rays = ray ? NS_STARS_RAYS.map(a => [Math.cos(a.t), Math.sin(a.t), a.w, len * a.l]) : [];
  const arm = (a, b) => Math.exp(-b * b / (sw * (0.5 + 0.9 * Math.exp(-Math.abs(a) / 2.5))) - Math.abs(a) / len);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = ((i + 0.5) / d - half) / g, py = ((j + 0.5) / d - half) / g, r2 = px * px + py * py, r = Math.sqrt(r2), rc = r * cg, q2 = rc * rc / (sg * sg);
    const e = C(1.15 * (1 - Math.pow(r * g / half, 2)));
    if (!e) continue;
    // a small peak in a skirt that falls off evenly, so a bright core has no edge
    let L = P * ((1 - soft) * Math.exp(-q2 / 2) + soft * (0.62 * Math.exp(-q2 / 1.15) + 0.38 * Math.exp(-rc / (0.95 * sg))));
    if (glow) L += glow / Math.pow(1 + r2 / 7, 1.6);
    for (const [ca, sa, w, l] of rays) {
      const al = px * ca + py * sa;
      if (al <= 0) continue;
      const ac = py * ca - px * sa;
      L += ray * w * Math.exp(-ac * ac / (rw * (0.6 + 0.4 * Math.exp(-al / 3))) - al / l);
    }
    if (spike) L += spike * (arm(px, py) + arm(py, px));
    L *= e;
    const v0 = 1 - Math.exp(-1.3 * L * k[0]), v1 = 1 - Math.exp(-1.3 * L * k[1]), v2 = 1 - Math.exp(-1.3 * L * k[2]), A = Math.max(v0, v1, v2), o = 4 * ((at.y + j) * NS_STARS_PAGE_W + at.x + i);
    if (A > 0.004) { D[o] = 255 * v0 / A; D[o + 1] = 255 * v1 / A; D[o + 2] = 255 * v2 / A; D[o + 3] = 255 * A; }
  }
  const b = P0.dirty || (P0.dirty = [at.x, at.y, at.x + n, at.y + n]);
  b[0] = Math.min(b[0], at.x); b[1] = Math.min(b[1], at.y); b[2] = Math.max(b[2], at.x + n); b[3] = Math.max(b[3], at.y + n);
  const s = { P: P0, x: at.x, y: at.y, n, half };
  S.sprites.set(key, s); P0.keys.push(key);
  return s;
}
// The size: Display's Star size and the zoom, zoomed in more slowly than the discs, zoomed out nearly
// as the sky itself, so that the Moon stays well above the stars in the whole-sky view
function _nsStarsGain() {
  const out = Math.pow(Math.min(1, _nightSkyPlanet3D.zoom), NS_STARS_OUT_EXP);
  return Math.max(0.2, Math.round(20 * _nightSkyStarScaleNow().f * out * Math.pow(_nightSkyStarZoomGain(), 0.6)) / 20);
}
// The size whose images are drawn, stretched to the size g wanted now. A zoom keeps the images at hand
// until it has stood still for NS_STARS_STILL_MS, or is NS_STARS_STRETCH away from them; then the new
// ones are made a few at a time (_nsStarsWarm). Another Star size and star trails take them at once.
function _nsStarsLook(g) {
  const S = _nsStars, scale = _nightSkyStarScaleNow().f, trails = typeof _nsTr !== 'undefined' && _nsTr.state === 'exposing';
  if (!S.look || S.scale !== scale || trails) { S.look = g; S.next = 0; }
  S.scale = scale;
  if (S.want === g) return;
  S.want = g;
  clearTimeout(S.still); S.still = 0;
  if (S.look === g) { S.next = 0; return; }
  if (S.live && !S.next && Math.max(g / S.look, S.look / g) > NS_STARS_STRETCH) S.next = g;
  S.still = setTimeout(_nsStarsStill, NS_STARS_STILL_MS);
}
function _nsStarsStill() {   // the zoom stands
  const S = _nsStars;
  S.still = 0;
  if (S.look === S.want) return;
  if (S.live && S.raf && S.list.length) S.next = S.want;   // the twinkling makes them
  else { S.look = S.want; S.next = 0; if (nightSkyActive) _nightSkyDrawSoon(); }
}
// The images of the size S.next for the stars shown, at most NS_STARS_WARM_MS at a time; with all of
// them made they take over, also for the planets, which are in the sky's own drawing
function _nsStarsWarm() {
  const S = _nsStars, t0 = performance.now();
  for (const s of S.list) {
    if (S.sprites.has(_nsStarsKey(_nsStarsMag8(s.m), s.col, false, S.next))) continue;
    _nsStarsSprite(s.m, s.col, false, S.next);
    if (performance.now() - t0 > NS_STARS_WARM_MS) return;
  }
  S.look = S.next; S.next = 0;
  if (S.look !== S.want && !S.still) S.next = S.want;
  _nightSkyDrawSoon();
}
function _nsStarsBlit(ctx, s, x, y, alpha, k) {
  const h = s.half * k;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(s.P.cv, s.x, s.y, s.n, s.n, x - h, y - h, 2 * h, 2 * h);
}
// Many stars at once, L of {x, y, a, k, m, col, s}: s the image for magnitude m and colour col. Those whose
// page was emptied by a later image of the same drawing get theirs anew in a further round, so none is left out
function _nsStarsBlitAll(ctx, L) {
  const S = _nsStars;
  while (L.length) {
    _nsStarsFlush();
    const left = [];
    for (const q of L) if (q.s.P) _nsStarsBlit(ctx, q.s, q.x, q.y, q.a, q.k); else left.push(q);
    if (left.length) { S.turn++; for (const q of left) q.s = _nsStarsSprite(q.m, q.col, false, S.look); }
    L = left;
  }
}
function _nsStarsPut(ctx, x, y, mag, col, alpha, g, planet) {
  const s = _nsStarsSprite(mag, col, planet, _nsStars.look);
  _nsStarsFlush();
  _nsStarsBlit(ctx, s, x, y, alpha, g / _nsStars.look);
}
// A field at a fainter limit (Equipment, a photo) gathers more light: its stars are that much brighter
function _nsStarsFieldGain() { return _nightSkyFieldLimit === null ? 0 : Math.max(0, Math.min(2, _nightSkyFieldLimit - 6.5)); }

// One star of the Planetarium (_nightSkyDrawPlanetStars): o its record (keeps the colour), id its
// Hipparcos number, em its magnitude as seen, a its opacity, el its altitude
function _nsStarsAdd(ctx, o, id, bv, x, y, em, a, el) {
  const own = em - _nsStarsFieldGain(), col = _nsStarsColOf(o, bv, own), g = _nsStars.g, m = _nsStarsDusk(own);
  if (_nsStars.live) { _nsStars.list.push({ x, y, em: m, col, a, m, X: _nightSkyAirmass(el), ph: (id * 0.6180339) % 1 * 1000, g }); return; }
  _nsStars.calm.push({ x, y, a, m, col, s: _nsStarsSprite(m, col, false, _nsStars.look), k: g / _nsStars.look });
}
// After a pass: its still stars into the sky, all their images being ready
function _nsStarsPassEnd(ctx) {
  const L = _nsStars.calm;
  if (!L.length) return;
  _nsStars.calm = [];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  _nsStarsBlitAll(ctx, L);
  ctx.restore();
}
// Before a pass of stars: whether it twinkles, the size, the twilight
function _nsStarsPass() { _nsStars.turn++; _nsStars.calm = []; _nsStars.live = _nsStarsLive(); _nsStars.g = _nsStarsGain(); _nsStarsLook(_nsStars.g); _nsStarsDuskSet(); }
// A planet, in its place among the Sun, the Moon and the other planets; returns the label's distance
function _nsStarsPlanet(ctx, x, y, planet, alpha) {
  const h = parseInt(planet.color.slice(1), 16), col = _nsStarsCol([h >> 16, h >> 8 & 255, h & 255].map(v => Math.round((v + 255) / 2)));
  const g = _nsStarsGain();
  _nsStarsLook(g); _nsStarsDuskSet();
  const m = planet.magnitude - _nsStarsFieldGain();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  _nsStarsPut(ctx, x, y, _nsStarsDusk(m), col, alpha, g, _nsStarsSpikes(m));
  ctx.restore();
  return 5;
}

// The Moon's glare: at its true size it is a few px wide, and without the glare it would look fainter
// than Venus. By its phase, the altitude and a lunar eclipse; none by day, and gone once the zoom
// shows the disc itself.
function _nsStarsMoonGlare(ctx, x, y, r, moon, alpha) {
  const T = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT], s = _nightSkyAtmState();
  if (!s || moon.el < 0) return;
  const k = _moonPhase(_moonJDE(...T)).k, night = _nsStarsClamp((2 - s.sun.el) / 10), ecl = s.moon && s.moon.ecl !== undefined ? s.moon.ecl : 1;
  const a = alpha * night * Math.pow(k, 0.7) * ecl * Math.pow(10, -0.24 * _nightSkyExtinctionMag(moon.el)) / (1 + Math.pow(r / 6, 3));
  if (a < 0.01) return;
  const R = r + 52 * Math.pow(k, 0.35), warm = _nsStarsClamp(moon.el / 20), c = [255, Math.round(205 + 38 * warm), Math.round(150 + 85 * warm)];
  const g = ctx.createRadialGradient(x, y, 0, x, y, R), core = 1.6 / (1 + Math.pow(r / 8, 2));
  for (let i = 0; i <= 24; i++) {
    const q = i * i / 576, d = q * R - r, L = d < 0 ? core : 1.4 / (1 + Math.pow(d / 2.4, 1.9));
    g.addColorStop(q, `rgba(${c},${(a * (1 - Math.exp(-L)) * (1 - q) * (1 - q)).toFixed(4)})`);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
}

// ── The twinkling canvas ────────────────────────────────────────────────────────────────────────
function _nsStarsBegin() { _nsStars.list = []; _nsStars.maskOn = false; }   // at the start of every drawing of Night Sky
// At the end of the Planetarium's drawing: the stars behind the Moon and the Sun out, the Atoll's land
// (still in the water's WebGL canvas) kept as the mask
function _nsStarsFinish(layout, w, h) {
  const S = _nsStars, T = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT];
  if (!S.list.length) return;
  const hide = (at, semi) => {
    const p = _nightSkyPlanetProject(layout, at.az, at.el);
    if (!p.visible) return;
    const r = _nightSkyPlanetDiscRadiusPx(layout, semi);
    S.list = S.list.filter(q => Math.hypot(q.x - p.x, q.y - p.y) > r);
  };
  if (document.getElementById('chkNightSkyMoon').checked) { const m = _moonAzEl(...T); hide(m, _moonSemiDiamDeg(m)); }
  if (document.getElementById('chkNightSkySun').checked) hide(_nightSkySunAzEl(...T), _skySunSemiDiamDeg(...T));
  if (_nsWater.drawn && _nsAtollOn() && _nsWaterShown()) {
    const g = S.mask || (S.mask = document.createElement('canvas')), src = _nsLandCanvas();
    if (g.width !== src.width || g.height !== src.height) { g.width = src.width; g.height = src.height; }
    const c = g.getContext('2d');
    c.clearRect(0, 0, g.width, g.height); c.drawImage(src, 0, 0);
    S.maskOn = true;
  }
}
function _nsStarsNoise(t, ph) {   // about -1..1, smooth, changing some 3 to 17 times a second
  const at = (x) => {
    const i = Math.floor(x), f = x - i, h = (n) => { const s = Math.sin((n + ph) * 127.1) * 43758.5453; return 2 * (s - Math.floor(s)) - 1; };
    const a = h(i); return a + f * f * (3 - 2 * f) * (h(i + 1) - a);
  };
  return 0.6 * at(t * 9) + 0.4 * at(t * 17 + 50) + 0.35 * at(t * 3.1 + 90);
}
function _nsStarsPaint(now) {
  const S = _nsStars, cv = document.getElementById('nightSkyStarCanvas'), sky = document.getElementById('nightSkyCanvas');
  const on = nightSkyActive && S.list.length > 0 && sky.style.display !== 'none';
  cv.style.display = on ? 'block' : 'none';
  if (!on) return false;
  S.last = now; S.turn++;
  if (cv.width !== sky.width || cv.height !== sky.height) { cv.width = sky.width; cv.height = sky.height; }
  if (cv.style.width !== sky.style.width) cv.style.width = sky.style.width;
  if (cv.style.height !== sky.style.height) cv.style.height = sky.style.height;
  const c = cv.getContext('2d'), d = sky._res || 1, t = now / 1000;
  c.setTransform(d, 0, 0, d, 0, 0);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  c.clearRect(0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'lighter';
  for (const s of S.list) {   // the looks first, so that the new images go to the shared picture at once
    const dm = Math.min(0.48, 0.046 * Math.pow(s.X, 1.5)) * _nsStarsNoise(t, s.ph);
    const flash = s.em < 2.5 && s.X > 1.8 ? Math.min(0.48, 0.14 * (s.X - 1.8)) * Math.abs(_nsStarsNoise(t * 0.8, s.ph + 333)) : 0;
    s.m = s.em + dm; s.flash = flash;
  }
  if (S.next) _nsStarsWarm();
  const L = [];
  for (const s of S.list) {
    const k = s.g / S.look, put = (col, a) => L.push({ x: s.x, y: s.y, a, k, m: s.m, col, s: _nsStarsSprite(s.m, col, false, S.look) });
    put(s.col, s.a * (1 - s.flash));
    if (s.flash > 0.03) put(_nsStarsCol(NS_STARS_CHROMA[Math.floor(t * 7 + s.ph) * 7919 % 4]), s.a * s.flash);
  }
  _nsStarsBlitAll(c, L);
  if (S.maskOn) {
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1;
    c.drawImage(S.mask, 0, 0, S.mask.width * _nsWater.px, S.mask.height * _nsWater.px);
  }
  return true;
}
function _nsStarsTick(now) {
  const S = _nsStars;
  S.raf = 0;
  const covered = typeof _locPick !== 'undefined' && _locPick.open;   // under the SELECT window
  if (!covered && now - S.last >= NS_STARS_MS - 2 && !_nsStarsPaint(now)) return;   // nothing twinkles: the next drawing starts it again
  S.raf = requestAnimationFrame(_nsStarsTick);
}
// At the end of every drawing: with the sky under it, so the two never part in a drag
function _nsStarsEnd() {
  if (_nsStarsPaint(performance.now()) && !_nsStars.raf) _nsStars.raf = requestAnimationFrame(_nsStarsTick);
}
if (_nsStarsCalm.addEventListener) _nsStarsCalm.addEventListener('change', () => { if (nightSkyActive) drawNightSky(); });
