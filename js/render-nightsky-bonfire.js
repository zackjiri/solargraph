// ── Night Sky Planetarium: a fire on the beach at night (with Atoll) ──────────────────────────────
// Beside the couple on the farther spit, on their right and a little nearer to us, a wood fire burns
// every night: it grows through the nautical twilight and dies down through the morning's (NS_BON_SUN), at the time shown.
// Prefix _nsBon / NS_BON.
//  - Its light on the sand and on the couple is in the land's shader (uBon: landCol and ppl,
//    render-nightsky-atoll.js), with the shadows of the two.
//  - The flames, the embers and the sparks are on a small canvas of their own over the sky's, moved with
//    each drawing of the sky (_nsBonSync) and painted on between them, so the sky need not be drawn again.
// It burns still with the system's reduced motion.
const NS_BON = { x: 59.786, y: 118.706, z: 0.373 };   // metres from the eye's foot, east, north, up: the same place as FP in the shader
const NS_BON_E = [3.6, 1.42, 0.40];                  // its light, before it falls off (fireL)
const NS_BON_W = 3.6, NS_BON_UP = 2.5, NS_BON_DOWN = 0.7;   // the canvas: metres wide, over the sand and under
const NS_BON_SUN = [-6, -12];                         // the Sun's altitude at which it is lit, and at which it burns fully
const _nsBon = { cv: null, m: 0, lit: 0, raf: 0, key: '', spr: null };

// How strongly it burns now, 0 to 1
function _nsBonLit() {
  if (!_nsAtollOn() || !_nsWaterShown()) return 0;
  const el = _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT).el;
  return Math.max(0, Math.min(1, (NS_BON_SUN[0] - el) / (NS_BON_SUN[0] - NS_BON_SUN[1])));
}
const _nsBonT = () => _nsStarsCalm.matches ? 3.3 : performance.now() / 1000;
// The flicker of its light, round 1
const _nsBonFlick = (t) => 1 + 0.07 * Math.sin(9.1 * t) + 0.06 * Math.sin(14.7 * t + 1.3) + 0.05 * Math.sin(23.3 * t + 4) + 0.05 * Math.sin(3.7 * t + 2);
// For the shader, with each drawing of the land
function _nsBonLight() {
  const k = _nsBonLit() * (_nyr.step ? _nsBonFlick(_nsBonT()) : 1);   // still while the land is kept as a picture (_nsAtollDraw)
  return NS_BON_E.map(v => v * k);
}
function _nsBonSync(layout, w, h) {
  const B = _nsBon, C = _nightSkyPlanet3D, lit = _nsWater.progs && _nsWater.progs.land ? _nsBonLit() : 0, P = [NS_BON.x, NS_BON.y, NS_BON.z - NS_WATER_EYE], d = Math.hypot(...P);
  const p = lit > 0 ? _nightSkyPlanetProjectRaw(layout, P.map(v => v / d)) : null, m = C.FOCAL * layout.scale / d;   // m: px a metre
  B.lit = p && p.visible && p.x > -2 * m && p.x < w + 2 * m && p.y > -m && p.y < h + 3 * m ? lit : 0;
  if (!B.lit) { if (B.cv) B.cv.style.display = 'none'; return; }
  if (!B.cv) {
    B.cv = document.createElement('canvas'); B.cv.id = 'nightSkyBonfire'; B.cv.setAttribute('aria-hidden', 'true');
    document.getElementById('nightSkyMeteorCanvas').before(B.cv);
  }
  const k = document.getElementById('nightSkyCanvas')._res || 1, W = Math.max(8, Math.ceil(NS_BON_W * m * k)), H = Math.max(8, Math.ceil((NS_BON_UP + NS_BON_DOWN) * m * k));
  if (B.cv.width !== W || B.cv.height !== H) { B.cv.width = W; B.cv.height = H; }
  B.m = m * k;
  B.cv.style.cssText = `display:block;width:${W / k}px;height:${H / k}px;transform:translate(${(p.x - W / k / 2).toFixed(2)}px,${(p.y - NS_BON_UP * m).toFixed(2)}px)`;
  _nsBonPaint();
  if (!B.raf && !_nsStarsCalm.matches) B.raf = requestAnimationFrame(_nsBonNext);
}
function _nsBonNext() {
  const B = _nsBon; B.raf = 0;
  if (!B.lit || !nightSkyActive || !_nsWaterShown() || !_nsAtollOn()) { B.lit = 0; if (B.cv) B.cv.style.display = 'none'; return; }
  _nsBonPaint();
  B.raf = requestAnimationFrame(_nsBonNext);
}
// Soft round spots of the flames' colours, from the hot foot to the tip
function _nsBonSprites() {
  return _nsBon.spr || (_nsBon.spr = [[255, 226, 150], [255, 168, 62], [255, 104, 24], [214, 48, 10]].map(([r, g, b]) => {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 64;
    const q = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(0.35, `rgba(${r},${g},${b},0.55)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = q; c.fillRect(0, 0, 64, 64);
    return cv;
  }).concat((() => {   // the glow: falls off smoothly to nothing
    const N = 256, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = N;
    const img = c.createImageData(N, N), D = img.data;
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
      const q = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2); if (q >= 1) continue;
      D[i] = 255; D[i + 1] = 118; D[i + 2] = 38; D[i + 3] = 255 * 0.3 * Math.exp(-4.2 * q) * (1 - q) ** 2 + Math.random() - 0.5;
    }
    c.putImageData(img, 0, 0);
    return cv;
  })()));
}
function _nsBonPaint() {
  const B = _nsBon, c = B.cv.getContext('2d'), m = B.m, t = _nsBonT(), S = _nsBonSprites(), rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, B.cv.width, B.cv.height);
  c.setTransform(m, 0, 0, m, B.cv.width / 2, NS_BON_UP * m);   // in metres from its foot, y down
  const spot = (n, x, y, rx, ry, a) => { c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(S[n], x - rx, y - ry, 2 * rx, 2 * ry); };
  const f = _nsBonFlick(t);
  c.globalCompositeOperation = 'lighter';
  spot(4, 0, -0.5, 1.75, 1.75, 0.8 * B.lit * f);             // the air lit round it
  spot(2, 0, 0.02, 0.62, 0.13, 0.5 * B.lit);                 // the embers' bed
  // the wood
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = B.lit; c.lineCap = 'round';
  for (const [x0, y0, x1, y1, r] of [[-0.36, 0.03, 0.2, -0.15, 0.034], [0.37, 0.04, -0.17, -0.17, 0.036], [-0.16, 0.07, 0.3, 0.0, 0.03], [-0.1, 0.05, 0.04, -0.3, 0.028]]) {
    c.strokeStyle = '#1c0f08'; c.lineWidth = 2 * r; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = 'rgba(255,110,30,0.55)'; c.lineWidth = 0.5 * r; c.beginPath(); c.moveTo(x0 * 0.6 + x1 * 0.4, y0 * 0.6 + y1 * 0.4 + 0.6 * r); c.lineTo(x1, y1 + 0.6 * r); c.stroke();
  }
  // the tongues: each rises, narrows and goes out, then another in its place
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) {
    const T = 0.55 + 0.5 * rnd(i, 1), q = t / T + rnd(i, 2), n = Math.floor(q), u = q - n, x0 = (rnd(i, n % 97) + rnd(i + 50, n % 89) - 1) * 0.27, top = (0.95 - 2.1 * Math.abs(x0)) * (0.55 + 0.6 * rnd(i + 9, n % 83));
    const sway = 0.07 * u * Math.sin(5.1 * t + 3 * u + i) + 0.05 * u * Math.sin(2.3 * t), r = (0.15 - 0.11 * u) * (0.8 + 0.5 * rnd(i + 3, n % 71));
    spot(u < 0.22 ? 0 : u < 0.5 ? 1 : u < 0.8 ? 2 : 3, x0 * (1 - 0.65 * u) + sway, -0.05 - top * u, r, r * 1.9, 0.62 * B.lit * Math.min(1, u * 8) * Math.pow(1 - u, 0.7));
  }
  for (let i = 0; i < 9; i++) {   // the sparks
    const T = 1.6 + 1.6 * rnd(i, 21), q = t / T + rnd(i, 22), n = Math.floor(q), u = q - n;
    if (rnd(i + 31, n % 101) < 0.45) continue;
    const x = (rnd(i + 5, n % 79) - 0.5) * 0.3 + (rnd(i + 6, n % 73) - 0.4) * 0.8 * u + 0.05 * Math.sin(6 * t + 2 * i), y = -0.3 - 1.9 * u * (0.6 + 0.4 * rnd(i + 7, n % 67)), r = Math.max(0.012, 0.8 / m);
    spot(1, x, y, 2 * r, 2 * r, B.lit * (1 - u) * (0.7 + 0.3 * Math.sin(31 * t + i)));
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
