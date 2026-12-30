// The New Year macro's opening (render-newyear.js): a total solar eclipse as the loading's bar. The Moon
// covers as large a part of the Sun as is loaded; with all of it the diamond ring flashes, the corona
// comes out and the film begins. Prefix _nys / NYS_.
//  - Each thing is a layer of its own, painted once and then only moved and faded by CSS transitions,
//    which the browser runs beside the page's scripts: the Moon goes on while the page is busy.
//  - The page is dark from its first moment (index.html's head, html.newyear-load in css/style.css).
//  - _nysSet(part, share): how much of a part of NYS_PARTS is done, 0 to 1.
const NYS_PARTS = { page: 4, files: 12, sky: 6, water: 12, atoll: 40, globe: 6, views: 20 };   // each part's share of the way
const NYS_MOON = 1.035, NYS_DIR = [0.86, -0.51];   // the Moon's radius in the Sun's; where it comes from (right, up)
const NYS_RATE = 0.16, NYS_TICK_MS = 500;          // the largest part of the Sun covered in a second; the Moon's one move (as long as its transition in style.css)
const NYS_KEPT = { willReadFrequently: true };     // the pictures stay in the page's memory: a reset of the graphics card (likely while a weak one loads the atoll) does not wipe them
const _nys = { el: null, q: null, done: {}, shown: 0, timer: 0, last: 0 };

// The part of the Sun covered with the centres d of its radii apart
function _nysCover(d) {
  const k = NYS_MOON;
  if (d >= 1 + k) return 0;
  if (d <= k - 1) return 1;
  const a = Math.acos((d * d + 1 - k * k) / (2 * d)), b = Math.acos((d * d + k * k - 1) / (2 * d * k));
  return (a + k * k * b - 0.5 * Math.sqrt((1 + k - d) * (d + 1 - k) * (d - 1 + k) * (d + 1 + k))) / Math.PI;
}
function _nysDist(p) {
  let a = NYS_MOON - 1, b = 1 + NYS_MOON;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (_nysCover(m) > p) a = m; else b = m; }
  return a;
}
function _nysMoon(d) {   // in shares of the Moon's own size, so a resize needs nothing
  _nys.q.moon.style.transform = NYS_DIR.map(v => (50 * v * d / NYS_MOON).toFixed(3) + '%').reduce((x, y) => `translate(${x},${y})`);
}
function _nysPaintSun(cv) {
  const N = cv.width = cv.height = 900, c = cv.getContext('2d', NYS_KEPT), R = N / 2, g = c.createRadialGradient(R, R, 0, R, R, R);
  for (const [at, col] of [[0, '#fff6cf'], [0.45, '#ffeaa0'], [0.75, '#ffd061'], [0.92, '#ffad38'], [1, '#f98a1e']]) g.addColorStop(at, col);
  c.fillStyle = g; c.fillRect(0, 0, N, N);
  let s = 4711; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {   // the grains
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,240,0.05)' : 'rgba(210,110,10,0.05)';
    c.beginPath(); c.arc(N * rnd(), N * rnd(), 4 + 9 * rnd(), 0, 6.2832); c.fill();
  }
  for (const [x, y, r] of [[0.33, 0.6, 13], [0.365, 0.612, 7], [0.61, 0.4, 9], [0.58, 0.395, 4]]) {   // sunspots
    const q = c.createRadialGradient(x * N, y * N, 0, x * N, y * N, r);
    q.addColorStop(0, 'rgba(70,25,0,0.85)'); q.addColorStop(0.45, 'rgba(90,35,0,0.75)'); q.addColorStop(0.6, 'rgba(190,95,15,0.45)'); q.addColorStop(1, 'rgba(200,110,20,0)');
    c.fillStyle = q; c.fillRect(x * N - r, y * N - r, 2 * r, 2 * r);
  }
}
// A picture of W x H px from f(x, y, o), which puts the colour (0..255) and the cover (0..1) into o; a
// grain of half a step each way keeps the smooth falls of light without rings
function _nysPixels(cv, W, H, f) {
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d', NYS_KEPT), img = c.createImageData(W, H), D = img.data, o = [0, 0, 0, 0];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    f(x, y, o);
    if (o[3] <= 0) continue;
    const n = Math.random();
    D[i] = o[0] + n; D[i + 1] = o[1] + n; D[i + 2] = o[2] + n; D[i + 3] = 255 * o[3] + Math.random() - 0.5;
  }
  c.putImageData(img, 0, 0);
  return c;
}
// The sky round the Sun: mid at the Sun, out far from it; wide: how far it goes, in the page's shorter side
function _nysPaintSky(cv, mid, out, wide) {
  const k = Math.min(1, 1600 / Math.max(innerWidth, innerHeight)), W = Math.max(1, Math.round(innerWidth * k)), H = Math.max(1, Math.round(innerHeight * k)), q = 1 / (wide * Math.min(W, H)) ** 2;
  return _nysPixels(cv, W, H, (x, y, o) => {
    const u = 1 / (1 + ((x - W / 2) ** 2 + (y - 0.46 * H) ** 2) * q);
    for (let j = 0; j < 3; j++) o[j] = out[j] + (mid[j] - out[j]) * u;
    o[3] = 1;
  });
}
// The few stars and planets seen in a totality: x, y in shares of the page, the radius
const NYS_STARS = [[0.27, 0.62, 1.9], [0.79, 0.24, 1.3], [0.12, 0.2, 1], [0.9, 0.7, 0.9], [0.64, 0.85, 0.8], [0.36, 0.1, 0.8], [0.06, 0.83, 0.7]];
function _nysPaintStars(cv) {
  const k = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.round(innerWidth * k), H = cv.height = Math.round(innerHeight * k), c = cv.getContext('2d', NYS_KEPT);
  for (const [x, y, r] of NYS_STARS) {
    const R = 5 * r * k, g = c.createRadialGradient(x * W, y * H, 0, x * W, y * H, R);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.18, 'rgba(240,246,255,0.7)'); g.addColorStop(0.4, 'rgba(210,226,255,0.12)'); g.addColorStop(1, 'rgba(200,220,255,0)');
    c.fillStyle = g; c.fillRect(x * W - R, y * H - R, 2 * R, 2 * R);
  }
}
// The glare round the Sun: one smooth fall of light from its limb outward
function _nysPaintGlare(cv) {
  const N = 900, S = 9 / N;
  _nysPixels(cv, N, N, (x, y, o) => {
    const d = Math.max(0, Math.hypot((x + 0.5) * S - 4.5, (y + 0.5) * S - 4.5) - 1), end = Math.max(0, 1 - d / 3.4), u = Math.exp(-d / 0.35);
    o[0] = 255; o[1] = 222 + 24 * u; o[2] = 165 + 50 * u;
    o[3] = (0.62 * Math.exp(-d / 0.13) + 0.38 / (1 + (d / 0.5) ** 1.7)) * end * end;
  });
}
// The inner corona close round the Moon (seen only within the Sun's disc, so its limb is at 1), brighter toward the last of the Sun, with the pink chromosphere there
const NYS_BEAD = NYS_DIR.map(v => -v / Math.hypot(...NYS_DIR));   // where the Sun's light goes last, on the limb
function _nysPaintRing(cv) {
  const N = 1000, S = 6 / N;
  _nysPixels(cv, N, N, (x, y, o) => {
    const X = (x + 0.5) * S - 3, Y = (y + 0.5) * S - 3, q = Math.hypot(X, Y), t = q - 1;
    if (t < -S || t > 1.4) { o[3] = 0; return; }
    const near = (1 + (X * NYS_BEAD[0] + Y * NYS_BEAD[1]) / q) / 2, side = 0.4 + 0.6 * near ** 2, d = Math.max(0, t);
    const L = side * (1.5 * Math.exp(-d / 0.035) + 0.42 * Math.exp(-d / 0.14) + 0.07 * Math.exp(-d / 0.45));
    const pink = near > 0.72 ? Math.min(1, (near - 0.72) * 5) * Math.exp(-d / 0.014) * (0.6 + 0.4 * Math.sin(37 * Math.atan2(Y, X))) : 0;
    o[0] = 255; o[1] = 250 - 120 * pink; o[2] = 244 - 95 * pink;
    o[3] = (1 - Math.exp(-L)) * Math.min(1, (t + S) / S) * Math.max(0, 1 - t / 1.4);
  });
}
// The last bead: overexposed as on a photograph, long along the limb, with smaller beads beside it, a
// wide bloom which spills over the Moon too, and fine uneven rays in it
function _nysPaintDiamond(cv) {
  const N = 1000, S = 6 / N, [bx, by] = NYS_BEAD, a0 = Math.atan2(by, bx);
  let s = 90211; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ray = [61, 23].map(n => Array.from({ length: n }, rnd));
  const rays = (a) => ray.reduce((v, T, i) => { const p = (a / 6.283185 + 0.5) * T.length, k = Math.floor(p), f = p - k, g = f * f * (3 - 2 * f); return v + 0.5 * (T[k % T.length] * (1 - g) + T[(k + 1) % T.length] * g); }, 0);
  const beads = [[-0.15, 0.014, 1.1], [-0.2, 0.008, 0.8], [-0.27, 0.005, 0.5], [0.145, 0.011, 1], [0.185, 0.014, 0.9], [0.24, 0.007, 0.6]].map(([a, r, l]) => [Math.cos(a0 + a), Math.sin(a0 + a), r, l]);
  _nysPixels(cv, N, N, (x, y, o) => {
    const X = (x + 0.5) * S - 3, Y = (y + 0.5) * S - 3, dx = X - bx, dy = Y - by, d = Math.hypot(dx, dy);
    const along = dy * bx - dx * by, out = dx * bx + dy * by, core = Math.hypot(along / 2, out);
    const end = Math.max(0, 1 - d / 1.9);
    if (!end) { o[3] = 0; return; }
    let L = 16 / (1 + (core / 0.042) ** 3) + 1.9 / (1 + (d / 0.12) ** 2.1) * (0.55 + 0.9 * rays(Math.atan2(dy, dx)) * Math.min(1, d / 0.12)) + 0.14 * Math.exp(-d / 0.55);
    for (const [px, py, r, l] of beads) { const e = (X - px) ** 2 + (Y - py) ** 2; if (e < 0.02) L += 3 * l / (1 + (e / (r * r)) ** 1.5); }
    const u = 1 - Math.exp(-L);
    o[0] = 255; o[1] = 236 + 19 * u; o[2] = 208 + 47 * u;   // white where it is bright, warmer in its falloff
    o[3] = u * end ** 1.5;
  });
}
// What stops the opening and the macro: Escape, or a tap or click on this text (render-newyear.js)
function _nysStopText() { return matchMedia('(pointer: coarse)').matches ? 'TAP TO STOP' : 'ESC TO STOP'; }
function _nysOpen() {
  if (_nys.el) return;
  const el = document.createElement('div');
  el.id = 'newYearSplash';
  el.innerHTML = '<canvas class="night"></canvas><canvas class="day"></canvas><canvas class="stars"></canvas><div class="scene"><canvas class="glare"></canvas><img class="corona" src="img/eclipse/corona.png" alt="">'
    + '<div class="sun"><canvas></canvas><div class="white"></div><div class="moon"></div></div><canvas class="ring"></canvas><canvas class="diamond"></canvas></div>'
    + '<div class="text" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><span class="pct">0 %</span><span class="slow"></span><span class="esc">' + _nysStopText() + '</span></div>';
  const at = (s) => el.querySelector(s);
  Object.assign(_nys, { el, done: {}, shown: 0, last: performance.now(),
    q: { day: at('.day'), stars: at('.stars'), sun: at('.sun canvas'), white: at('.white'), ring: at('.ring'), glare: at('.glare'), corona: at('.corona'), moon: at('.moon'), diamond: at('.diamond'), text: at('.text'), pct: at('.pct'), slow: at('.slow') } });
  at('.diamond').style.transformOrigin = NYS_BEAD.map(v => (50 + 100 / 6 * v).toFixed(2) + '%').join(' ');   // grows from the bead
  _nysPaintSun(_nys.q.sun); _nysPaintSky(_nys.q.day, [82, 138, 194], [12, 38, 78], 0.55); _nysPaintGlare(_nys.q.glare);
  for (const [f, q] of [[cv => _nysPaintSky(cv, [22, 49, 94], [7, 19, 44], 0.6), at('.night')], [_nysPaintStars, _nys.q.stars], [_nysPaintRing, _nys.q.ring], [_nysPaintDiamond, _nys.q.diamond]]) setTimeout(() => { if (_nys.el === el) f(q); }, 60);   // not seen yet: after the first picture
  _nysMoon(1 + NYS_MOON);
  document.body.appendChild(el);
  document.documentElement.classList.remove('newyear-load');
  _nys.timer = setInterval(_nysTick, NYS_TICK_MS);
}
function _nysSet(part, share) { _nys.done[part] = Math.max(_nys.done[part] || 0, Math.min(1, share)); }
function _nysTick() {
  const now = performance.now(), dt = Math.min(1, (now - _nys.last) / 1000), all = Object.values(NYS_PARTS).reduce((a, b) => a + b);
  _nys.last = now;
  let sum = 0;
  for (const p in NYS_PARTS) sum += NYS_PARTS[p] * (_nys.done[p] || 0);
  const was = _nys.shown, p = _nys.shown = Math.min(sum / all, _nys.shown + NYS_RATE * dt), Q = _nys.q, n = Math.min(99, Math.floor(100 * was + 1e-6));   // the number of where the Moon is now, not where it goes
  _nysMoon(_nysDist(Math.min(0.985, p)));   // the last sliver goes with the diamond ring
  Q.day.style.opacity = (0.15 + 0.85 * Math.pow(1 - p, 0.22)).toFixed(3);   // as in the sky: bright for long, dark only close to the totality
  Q.stars.style.opacity = Math.max(0, Math.min(1, (was - 0.95) / 0.05)).toFixed(3);   // from 95 % on
  Q.glare.style.opacity = (0.25 + 0.75 * Math.pow(1 - p, 0.5)).toFixed(3);
  Q.slow.textContent = _nsWater.slow ? 'SLOW GRAPHICS, THIS MAY TAKE A FEW MINUTES' : '';
  Q.pct.textContent = n + ' %'; Q.text.setAttribute('aria-valuenow', n);
}
// All loaded: the Moon comes to the last sliver, then the totality. wait: as in _nyrStart
async function _nysTotality(wait) {
  for (const p in NYS_PARTS) _nysSet(p, 1);
  while (_nys.shown < 0.999) await wait(50);
  await wait(900);
  clearInterval(_nys.timer);
  const Q = _nys.q, D = Q.diamond;
  Q.white.style.opacity = 1; Q.ring.style.opacity = 0.25;   // the sliver goes white and stays the brightest, the inner corona only shows
  await wait(650);
  if (!_nsStarsCalm.matches) D.classList.add('on');   // no flash with reduced motion
  await wait(300);
  _nysMoon(0); Q.ring.style.opacity = 1; Q.glare.style.opacity = 0;   // the sliver goes into the bead
  await wait(900);
  D.classList.add('off');
  await wait(350);
  Q.pct.textContent = '100 %'; Q.text.setAttribute('aria-valuenow', 100);
  Q.day.style.opacity = 0; Q.stars.style.opacity = 1;
  Q.corona.style.opacity = 1; Q.corona.style.transform = 'scale(1)';
  await wait(700);
  Q.ring.style.opacity = 0.35;
  await wait(3000);
}
// Away: fading over what is under it, or at once
function _nysClose(fade) {
  const el = _nys.el;
  document.documentElement.classList.remove('newyear-load');
  if (!el) return;
  clearInterval(_nys.timer);
  _nys.el = _nys.q = null;
  if (!fade) { el.remove(); return; }
  el.classList.add('out');
  setTimeout(() => el.remove(), 1500);
}
if (new URLSearchParams(location.search).has('newyear')) _nysOpen();
