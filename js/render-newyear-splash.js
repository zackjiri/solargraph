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
  const N = cv.width = cv.height = 900, c = cv.getContext('2d'), R = N / 2, g = c.createRadialGradient(R, R, 0, R, R, R);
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
function _nysPaintStars(cv) {
  const W = cv.width = Math.min(2560, innerWidth), H = cv.height = Math.min(1600, innerHeight), c = cv.getContext('2d');
  let s = 20261; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const r = 0.4 + 0.9 * Math.pow(rnd(), 5);
    c.fillStyle = `rgba(${rnd() < 0.3 ? '255,226,190' : '215,228,255'},${(0.2 + 0.6 * rnd()).toFixed(2)})`;
    c.beginPath(); c.arc(W * rnd(), H * rnd(), r, 0, 6.2832); c.fill();
  }
}
function _nysOpen() {
  if (_nys.el) return;
  const el = document.createElement('div');
  el.id = 'newYearSplash';
  el.innerHTML = '<div class="day"></div><canvas class="stars"></canvas><div class="scene"><div class="glare"></div><img class="corona" src="img/eclipse/corona.png" alt="">'
    + '<div class="sun"><canvas></canvas><div class="moon"></div></div><div class="diamond"></div></div>'
    + '<div class="text" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><span class="pct">0 %</span><span class="esc">ESC TO STOP</span></div>';
  const at = (s) => el.querySelector(s);
  Object.assign(_nys, { el, done: {}, shown: 0, last: performance.now(),
    q: { day: at('.day'), stars: at('.stars'), glare: at('.glare'), corona: at('.corona'), moon: at('.moon'), diamond: at('.diamond'), text: at('.text'), pct: at('.pct') } });
  at('.diamond').style.transform = `translate(${NYS_DIR.map(v => `calc(var(--r) * ${-v})`).join()}) scale(0.2)`;
  _nysPaintSun(at('.sun canvas')); _nysPaintStars(_nys.q.stars);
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
  Q.day.style.opacity = (0.12 + 0.88 * Math.pow(1 - p, 0.6)).toFixed(3);
  Q.glare.style.opacity = (0.25 + 0.75 * Math.pow(1 - p, 0.7)).toFixed(3);
  Q.pct.textContent = n + ' %'; Q.text.setAttribute('aria-valuenow', n);
}
// All loaded: the Moon comes to the last sliver, then the totality. wait: as in _nyrStart
async function _nysTotality(wait) {
  for (const p in NYS_PARTS) _nysSet(p, 1);
  while (_nys.shown < 0.999) await wait(50);
  await wait(900);
  clearInterval(_nys.timer);
  const Q = _nys.q, D = Q.diamond, still = _nsStarsCalm.matches;   // no flash with reduced motion
  _nysMoon(0);
  if (!still) { D.style.opacity = 1; D.style.transform = D.style.transform.replace('scale(0.2)', 'scale(1)'); }
  await wait(550);
  Q.pct.textContent = '100 %'; Q.text.setAttribute('aria-valuenow', 100);
  D.style.opacity = 0;
  Q.day.style.opacity = 0; Q.glare.style.opacity = 0; Q.stars.style.opacity = 1;
  Q.corona.style.opacity = 1; Q.corona.style.transform = 'scale(1)';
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
