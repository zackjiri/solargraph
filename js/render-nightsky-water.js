// ── Night Sky Planetarium: open water below the horizon (Display "Water", under Real world) ──────
// In place of the grey ground, the sea as seen from 3 m above it, drawn per pixel by WebGL 2 on a
// canvas of its own and put under the sky (_nightSkyDrawPlanetSkyGround). It mirrors the
// Planetarium's own sky: its colour from the same table (_glowBuildLut), the Moon's share, the Milky
// Way, and as glitter the Sun, the Moon, the planets and the brightest stars.
//  - The waves: three tiles of a sea's spectrum, 26 m to 3 cm long, as much slope in each octave of
//    the wavelength, every wave with a random height and phase and its own speed (deep water with
//    surface tension); the slopes by an FFT on the graphics card. The tiles' sizes share no common
//    multiple and are turned, so no pattern repeats. Each keeps the slopes and their squares, so its
//    mipmaps give the slopes finer than a pixel as a spread, which widens the glitter.
//  - A pixel: the sky mirrored by Fresnel's share, averaged over the spread, and the light coming up
//    through the water; before it the air's haze, up to the horizon 6 km away.
// The waves move in real time while the time plays, at any speed of Play, and stand still otherwise.
// The Waves slider's left end is Off: calm water that stands still also then, so that a slow Play is
// drawn only as the sky turns (_nightSkyAnimSkipDraw).
// With Atoll on (render-nightsky-atoll.js) islets stand on it.
// Switched on with Real world, which starts off, so the switch is not remembered.
// Only with Real world on in the dark theme (_glowShown); a photo laid over the sky lies over the
// water too. Without WebGL 2 or float render targets the switch is greyed.
const NS_WATER_WAVES_KEY = 'solargraphyWaterWaves';
const NS_WATER_EYE = 3, NS_WATER_STARS = 24, NS_WATER_WIND = 0.7;
const NS_WATER_TILES = [{ N: 128, L: 131, lo: 3.6, hi: 26, rot: 0.31 }, { N: 128, L: 17.3, lo: 0.52, hi: 3.6, rot: 1.13 }, { N: 256, L: 2.77, lo: 0.03, hi: 0.52, rot: 2.21 }];
const NS_WAVES = [[0, 'Off'], [0.15, 'Calm'], [0.6, 'Light'], [1, 'Ripples']];   // the Waves slider's four positions
const _nsWater = { on: false, waves: NS_WAVES[1][0], t: 50, last: null, failed: false, gl: null, cv: null, progs: null, tex: {}, fbo: {}, keys: {}, bright: null, drawn: false, shown: '', atoll: false, atollFailed: false,
  ready: false, load: null, n: 0, since: 0, px: SKGL_PX, timed: {}, out: false, held: _glLoadHung === 'water', lite: false, eased: false, why: '', slow: false, slowIn: 0 };   // px: canvas px per pixel (_nsWaterPace); n: the contexts lost; held: left off after a load that hung; lite: fewer looks into a pixel; eased: once made lighter after a lost context; why: what is under the switches when there can be no water; slow: the bar tells of it
try {
  const v = parseFloat(localStorage.getItem(NS_WATER_WAVES_KEY)); if (v >= 0 && v <= 1) _nsWater.waves = NS_WAVES.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a)[0];   // the nearest position
} catch (e) { /* blocked: the defaults */ }

const _nsWaterOff = () => 'WATER AND ATOLL OFF: ' + (/WebGL/.test(_nsWater.why) ? 'NO WEBGL 2 IN THIS BROWSER' : 'TOO MUCH FOR THIS GRAPHICS CARD');
function _nsWaterCan() { return !_nsWater.failed && _glowShown(); }
function _nsWaterMoves() { return _nsWater.waves > 0; }   // Waves not Off
function _nsWaterShown() {
  return _nsWater.on && nightSkySubmode === 'planetarium' && _nsWaterCan();
}

// atoll: the sea round the atoll, with a bottom and the islets in its mirror
const _nsWaterFS = (atoll) => `#version 300 es
precision highp float; precision highp sampler2D;
uniform float uPx, uH, uKInv, uT, uMss, uEye; uniform vec2 uAt; uniform vec3 uRt, uUp, uFw;
uniform sampler2D tLut, tMoon, tMw; uniform mat3 uM; uniform float uMwS, uDaz; uniform vec2 uSun;
uniform int uFull, uMoon, uZ; uniform float uW[5];   // uZ: always 0 (render-nightsky-atoll.js)
uniform sampler2D tW0, tW1, tW2;                 // slopes and their squares, unit variance in all
uniform vec3 uL, uRot;                           // the tiles' sizes (m) and turns
uniform vec3 uSunV, uSunE, uMoonV, uMoonE, uBody;
uniform vec4 uStar[${NS_WATER_STARS}]; uniform int uStars;      // direction, strength
out vec4 o;
const float PI = 3.14159265358979;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 four(sampler2D t, vec2 f) {   // bilinear, the cell held inside the table
  ivec2 last = textureSize(t, 0) - 1, c = clamp(ivec2(floor(f)), ivec2(0), last - 1); vec2 k = clamp(f - vec2(c), 0.0, 1.0);
  return mix(mix(texelFetch(t, c, 0).rgb, texelFetch(t, c + ivec2(1, 0), 0).rgb, k.x),
    mix(texelFetch(t, c + ivec2(0, 1), 0).rgb, texelFetch(t, c + ivec2(1, 1), 0).rgb, k.x), k.y);
}
vec3 sky(vec3 r) {   // the Planetarium's own sky in the direction r
  float az = atan(r.x, r.y), z = clamp(r.z, 0.0, 1.0); if (az < 0.0) az += 2.0 * PI;
  float a = uFull == 1 ? az : abs(atan(r.x * uSun.y - r.y * uSun.x, dot(r.xy, uSun)));
  vec3 c = four(tLut, vec2(degrees(a) / uDaz, z * float(textureSize(tLut, 0).y - 1)));
  if (uMoon == 1) c += four(tMoon, vec2(az / (2.0 * PI), asin(z) / (0.5 * PI)) * vec2(textureSize(tMoon, 0) - 1));
  c = clamp(c / 255.0, 0.0, 1.0);
  if (uMwS > 0.0) {
    vec3 v = uM * r; vec2 q = vec2(atan(v.y, v.x) / (2.0 * PI), 0.5 - asin(clamp(v.z, -1.0, 1.0)) / PI);
    float b = textureLod(tMw, q, 2.5).r, m = 0.0;
    for (int i = 0; i < 5; i++) m += uW[i] * clamp(5.0 * b - float(i), 0.0, 1.0) / 5.0;   // _mwTone
    c = mix(c, vec3(0.60, 0.74, 0.96), clamp(m * uMwS * smoothstep(0.0, 0.35, r.z), 0.0, 1.0));
  }
  return lin(c);
}
${atoll ? NS_ATOLL_WORLD + NS_FW_SAMPLE : ''}// the glitter of a light from L: the share of facets with the slope that mirrors it here
float glint(vec3 V, vec3 L, vec2 slope, float s2) {
  if (L.z <= -0.01) return 0.0;
  vec3 h = normalize(L + V); if (h.z <= 0.02) return 0.0;
  vec2 q = -h.xy / h.z - slope;
  float c = clamp(dot(V, h), 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - c, 5.0);
  return F * exp(-dot(q, q) / s2) / (PI * s2) / (4.0 * max(V.z, 0.02) * h.z * h.z * h.z * h.z);
}
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void wave(sampler2D tx, vec2 P, vec2 dx, vec2 dy, float L, float a, vec2 er, float amp, inout vec2 sl, inout vec2 vr) {
  mat2 M = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec4 m = textureGrad(tx, M * P / L, M * dx / L, M * dy / L);
  vec2 v = max(m.zw - m.xy * m.xy, 0.0), e = M * er; e *= e;
  sl += amp * (m.xy * M); vr += amp * amp * vec2(dot(v, e), dot(v, e.yx));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) * uPx;
  vec2 s = vec2(p.x - uAt.x, uAt.y - p.y) * uKInv; float th = length(s);
  o = vec4(0.0);
  if (th > ${NIGHTSKY_PLANET_FADE_OUTER.toFixed(8)}) return;
  vec2 l = s * (th > 1e-6 ? sin(th) / th : 1.0);
  vec3 d = l.x * uRt + l.y * uUp + cos(th) * uFw;
  float px = uKInv * uPx, edge = d.z < 3.0 * px ? 1.0 : 0.0;   // a little under the sky, which is drawn over it
  if (edge <= 0.0) return;
  float dz = min(d.z, -uEye / 6200.0), R = uEye * length(d.xy) / -dz;
  vec2 P = d.xy * uEye / -dz, er = d.xy / max(length(d.xy), 1e-6);
  float sl2 = R * R + uEye * uEye;   // a pixel's reach on the water, along the view and across it
  vec2 dx = er * px * sl2 / uEye, dy = vec2(-er.y, er.x) * px * sqrt(sl2);
  // broad patches of more and less wind, drifting
  vec2 D = P + vec2(uT * 0.5, uT * 0.3);
  float g = 0.5 * noise(D * 0.021) + 0.3 * noise(D.yx * 0.067 + 7.7) + 0.2 * noise(D * 0.19 + 3.1);
  g = mix(smoothstep(0.2, 0.8, g), 0.5, smoothstep(400.0, 2200.0, R));
  float gust = sqrt(uMss * (0.5 + g));
  vec2 sl = vec2(0.0), vr = vec2(0.0);
  wave(tW0, P, dx, dy, uL.x, uRot.x, er, ${atoll ? '0.45 * ' : ''}sqrt(uMss), sl, vr);
  wave(tW1, P, dx, dy, uL.y, uRot.y, er, gust, sl, vr);
  wave(tW2, P, dx, dy, uL.z, uRot.z, er, gust * sqrt(0.5 + g), sl, vr);
  vr += 0.06 * uMss;   // the ripples finer than the tiles
  vec3 V = -d, c = vec3(0.0); float ws = 0.0, sg = sqrt(vr.x);
${atoll ? NS_ATOLL_BED : `  // the light coming up through the water: brighter on the faces turned to the light, and in patches
  float tilt = dot(sl, vec2(0.8, 0.6)) / sqrt(uMss + 1e-5);
  vec3 body = uBody * (0.72 + 0.56 * g) * exp(0.2 * tilt * smoothstep(0.0, 0.002, uMss));
  body += uBody * vec3(0.03, 0.13, 0.12) * pow(clamp(tilt * 0.5, 0.0, 1.5), 2.0);
`}  // The slopes finer than a pixel: five of them, along the view. Then in the same loop, for one call of
  // the big functions (Windows, see uZ): the sky at the horizon for the haze${atoll ? ', and the islets before the Sun and the Moon' : ''}
  vec3 haze = vec3(0.0); float hs = 0.0, hm = 0.0;
  for (int i = -2; i <= ${atoll ? 5 : 3}; i++) {
    vec3 r = ${atoll ? 'i == 4 ? uSunV : i == 5 ? uMoonV : ' : ''}vec3(er, 0.004); float w = 0.0, F = 0.0;
    if (i < 3) {
      vec2 q = sl + er * float(i) * 0.75 * sg; vec3 n = normalize(vec3(-q, 1.0));
      float cv = dot(V, n), wv = max(cv, 0.002);
      // a face turned away is hidden by the wave before it: taken as seen edge-on
      if (cv < 0.03) { n = normalize(n + V * (0.03 - cv)); cv = 0.03; }
      cv = min(cv, 1.0);
      w = exp(-0.28 * float(i * i)) * wv;
      r = reflect(d, n); r.z = abs(r.z); r = normalize(r);
      F = ${atoll ? '(0.02 + 0.98 * pow(1.0 - cv, 5.0)) * mix(0.45, 1.0, smoothstep(0.2, 1.8, Dp))' : '0.02 + 0.98 * pow(1.0 - cv, 5.0)'};
    }
${atoll ? `    float h = i == 3 ? 0.0 : hid(r, R); if (i == 4) hs = h; if (i == 5) hm = h;
    if (i < 4) {
      vec3 k = sky(r); if (i == 3) haze = k; else { c += w * (F * mix(k, lt, h) + (1.0 - F) * body); ws += w; }
    }` : `    vec3 k = sky(r); if (i == 3) haze = k; else { c += w * (F * k + (1.0 - F) * body); ws += w; }`}
  }
  c /= max(ws, 1e-4);
  float s2 = vr.x + vr.y + 0.00006 + px * px;
  c += uSunE * min(glint(V, uSunV, sl, s2), 400.0)${atoll ? ' * (1.0 - hs)' : ''} + uMoonE * min(glint(V, uMoonV, sl, s2), 400.0)${atoll ? ' * (1.0 - hm)' : ''};
  for (int i = 0; i < uStars; i++) c += vec3(0.62, 0.80, 1.0) * uStar[i].w * glint(V, uStar[i].xyz, sl, s2 + 0.0001);
${atoll ? NS_FW_MIRROR + NS_ATOLL_FOAM : ''}  // the haze of the air before it, the colour of the sky at the horizon
  c = mix(c, haze, 1.0 - exp(-R / 13000.0));
  c = c / (1.0 + 0.18 * max(max(c.r, c.g), c.b));
  vec3 e = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  e += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  o = vec4(e * edge, edge);
}`;
// The spectrum at the time uT: both slopes packed in one complex field (slope x + i slope y)
const NS_WATER_WAVE_FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tIn; uniform float uL, uT; out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); int N = textureSize(tIn, 0).x;
  vec2 k = vec2(q - ivec2(greaterThanEqual(q, ivec2(N / 2))) * N) * 6.283185307 / uL; float l = length(k);
  vec4 a = texelFetch(tIn, q, 0);   // a(k), a(-k)
  float w = mod(sqrt(9.81 * l + 0.000074 * l * l * l) * uT, 6.283185307), c = cos(w), s = -sin(w);
  vec2 h = vec2((a.x + a.z) * c - (a.y + a.w) * s, (a.x - a.z) * s + (a.y - a.w) * c);
  o = vec4(-k.x * h.y - k.y * h.x, k.x * h.x - k.y * h.y, 0.0, 1.0);
}`;
// One pass of the FFT (Stockham), along x or y
const NS_WATER_FFT_FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tIn; uniform int uSize, uY; out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); int N = textureSize(tIn, 0).x, i = uY == 1 ? q.y : q.x, h = uSize / 2;
  int e = (i / uSize) * h + i % h;
  vec2 a = texelFetch(tIn, uY == 1 ? ivec2(q.x, e) : ivec2(e, q.y), 0).xy;
  vec2 b = texelFetch(tIn, uY == 1 ? ivec2(q.x, e + N / 2) : ivec2(e + N / 2, q.y), 0).xy;
  float t = 6.283185307 * float(i % uSize) / float(uSize), c = cos(t), s = sin(t);
  o = vec4(a + vec2(b.x * c - b.y * s, b.x * s + b.y * c), 0.0, 1.0);
}`;
const NS_WATER_OUT_FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tIn; out vec4 o;
void main() { vec2 s = texelFetch(tIn, ivec2(gl_FragCoord.xy), 0).xy; o = vec4(s, s * s); }`;

// A tile's waves: a(k) and a(-k) of each, the same on every start
function _nsWaterSpectrum(T, seed) {
  const N = T.N, rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const a = new Float32Array(2 * N * N), out = new Float32Array(4 * N * N);
  let sum = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const kx = 2 * Math.PI / T.L * (i < N / 2 ? i : i - N), ky = 2 * Math.PI / T.L * (j < N / 2 ? j : j - N), k = Math.hypot(kx, ky), len = 2 * Math.PI / k;
    if (!k || len < T.lo || len >= T.hi || i === N / 2 || j === N / 2) continue;
    // round the wind, the longer the narrower; the ripples run nearly every way; long waves fade out
    const c2 = Math.cos((Math.atan2(ky, kx) - NS_WATER_WIND - T.rot) / 2) ** 2, sh = Math.min(1, Math.max(0, Math.log(9 / len) / 3));
    const A = Math.sqrt(((1 - sh) * c2 ** 4 + sh * (0.45 + 0.55 * c2)) * Math.exp(-((len / 13) ** 2))) / (k * k), o = 2 * (j * N + i);
    a[o] = A * gauss(); a[o + 1] = A * gauss(); sum += k * k * (a[o] ** 2 + a[o + 1] ** 2);
  }
  const q = Math.sqrt(Math.log(Math.min(T.hi, 13) / T.lo) / Math.log(26 / 0.03) / sum);   // its share of the slopes' variance
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, m = ((N - j) % N) * N + (N - i) % N;
    out[4 * o] = q * a[2 * o]; out[4 * o + 1] = q * a[2 * o + 1]; out[4 * o + 2] = q * a[2 * m]; out[4 * o + 3] = q * a[2 * m + 1];
  }
  return out;
}

function _nsWaterTarget(name) {   // a texture to draw into
  const S = _nsWater, gl = S.gl, f = S.fbo[name] = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.tex[name], 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('float render target refused');
}
function _nsWaterTiles(P) {
  const gl = _nsWater.gl;
  gl.useProgram(P.pr); gl.uniform3fv(P.u.uL, NS_WATER_TILES.map(T => T.L)); gl.uniform3fv(P.u.uRot, NS_WATER_TILES.map(T => T.rot));
}
// The context when the water is ready, else null: its loading started, the drawing asked for again
// once it is in
function _nsWaterInit() {
  const S = _nsWater;
  if (S.failed) return null;
  if (!S.ready) _nsWaterLoad();
  return S.ready ? S.gl : null;
}
// A context lost right after something of it came on: the card gave up over the work (Windows resets
// one that takes about 2 s). First all is made lighter and tried once more; then the atoll goes, then the
// water is drawn coarser, then no water.
function _nsWaterLost() {
  const S = _nsWater, soon = !S.ready || performance.now() - S.since < 20000;
  if (soon) {
    if (_nsAtollOn() && !S.eased) { S.eased = S.lite = true; S.px = Math.min(4, 2 * S.px); }
    else if (_nsAtollOn()) _nsAtollGiveUp();
    else if (S.px < 4) S.px *= 2;
    else { S.out = true; S.why = 'The graphics card gave up over the water'; }
  }
  clearTimeout(S.slowIn);
  Object.assign(S, { n: S.n + 1, slow: false, gl: null, ready: false, failed: true, load: null, atollLoad: null, thingsLoad: null, progs: null, timed: {} });
  for (const p of ['water', 'atoll', 'things']) _busySet('night', p, null);
  if (nightSkyActive) _nightSkyDrawSoon();
}
const _nsWaterLive = (n) => () => { if (_nsWater.n !== n) throw new Error('the context was lost'); };
function _nsWaterLoad() {
  const S = _nsWater;
  if (S.load) return S.load;
  const n = S.n, live = _nsWaterLive(n), of = 4 + NS_WATER_TILES.length, tick = (d) => _busySet('night', 'water', 'PREPARING WATER', d, of);
  return S.load = (async () => {
    let gl = null, said = '';   // said: the browser's own reason for giving no WebGL 2
    try {
      if (!S.cv) {
        S.cv = document.createElement('canvas');
        S.cv.addEventListener('webglcontextcreationerror', (e) => { said = e.statusMessage || ''; });
        S.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); _nsWaterLost(); });
        S.cv.addEventListener('webglcontextrestored', () => { if (S.out) return; S.failed = false; if (nightSkyActive) _nightSkyDrawSoon(); });
      }
      gl = S.cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
      if (!gl) throw new Error('no WebGL 2' + (said ? ' (' + said + ')' : ''));
      const full = !!gl.getExtension('EXT_color_buffer_float');
      if (!full && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render targets');
      _glLoadMark('water');
      tick(0);
      const progs = await _glPrograms(gl, SKGL_VS, { sea: [_nsWaterFS(), ['tLut', 'tMoon', 'tMw', 'tW0', 'tW1', 'tW2']],
        wave: [NS_WATER_WAVE_FS, ['tIn']], fft: [NS_WATER_FFT_FS, ['tIn']], out: [NS_WATER_OUT_FS, ['tIn']] }, live, tick);
      S.gl = gl; S.progs = progs;
      _nsWaterTiles(S.progs.sea);
      gl.bindVertexArray(gl.createVertexArray());
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      S.tex = {}; S.fbo = {}; S.keys = {};
      const an = gl.getExtension('EXT_texture_filter_anisotropic');
      for (const [i, T] of NS_WATER_TILES.entries()) {
        const spec = _nsWaterSpectrum(T, 11 + 101 * i);
        await _glPause(); live();
        _nsWaterTex('spec' + i, gl.RGBA32F, T.N, T.N, gl.RGBA, gl.FLOAT, spec);
        for (const p of ['a', 'b']) if (!S.tex[p + T.N]) { _nsWaterTex(p + T.N, full ? gl.RG32F : gl.RGBA16F, T.N, T.N, full ? gl.RG : gl.RGBA, gl.FLOAT, null); _nsWaterTarget(p + T.N); }
        _nsWaterTex('tW' + i, gl.RGBA16F, T.N, T.N, gl.RGBA, gl.FLOAT, null, gl.REPEAT);
        if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        _nsWaterTarget('tW' + i);
        tick(5 + i);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      for (const t of ['tMoon', 'tMw']) _nsWaterTex(t, gl.RGBA8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      S.ready = true; S.since = performance.now(); _glLoadDone();
    } catch (e) {
      if (S.n !== n) return;
      console.warn('Planetarium: no water, ' + e.message);
      S.why = gl ? 'This graphics card cannot draw them' : 'No WebGL 2: turn on graphics acceleration in the browser, or update its driver';
      S.failed = true; S.gl = null; _glLoadMark(null); _busyNote(_nsWaterOff());
    }
    _busySet('night', 'water', null);
    if (nightSkyActive) _nightSkyDrawSoon();
  })();
}
// wrap: gl.REPEAT for a filtered texture with mipmaps, left out for a table read by texel
function _nsWaterTex(name, inner, w, h, fmt, type, data, wrap) {
  const S = _nsWater, gl = S.gl, isNew = !S.tex[name];
  if (isNew) S.tex[name] = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, S.tex[name]);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, wrap ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, wrap ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
}
// The tiles' slopes at the waves' time
function _nsWaterWaves() {
  const S = _nsWater, gl = S.gl, P = S.progs;
  if (S.keys.t === S.t) return;
  const pass = (p, from, to) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo[to]); gl.bindTexture(gl.TEXTURE_2D, S.tex[from]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  gl.activeTexture(gl.TEXTURE0);
  NS_WATER_TILES.forEach((T, n) => {
    gl.viewport(0, 0, T.N, T.N);
    gl.useProgram(P.wave.pr); gl.uniform1f(P.wave.u.uL, T.L); gl.uniform1f(P.wave.u.uT, S.t);
    let a = 'a' + T.N, b = 'b' + T.N;
    pass(P.wave, 'spec' + n, a);
    gl.useProgram(P.fft.pr);
    for (const y of [0, 1]) {
      gl.uniform1i(P.fft.u.uY, y);
      for (let s = 2; s <= T.N; s *= 2) { gl.uniform1i(P.fft.u.uSize, s); pass(P.fft, a, b); [a, b] = [b, a]; }
    }
    gl.useProgram(P.out.pr); pass(P.out, a, 'tW' + n);
    gl.bindTexture(gl.TEXTURE_2D, S.tex['tW' + n]); gl.generateMipmap(gl.TEXTURE_2D);
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  S.keys.t = S.t;
}
// The Moon's share of the sky's colour (_glowMoonGrid) by azimuth and altitude, 10° x 7.5°; the
// Moon's core is left to its glitter
function _nsWaterMoonTable(s) {
  const NA = 37, NE = 13, s0 = Object.assign({}, s, { moon: null }), tint = _glowMoonTint(s), gZen = _glowZenFactor(s), out = new Float32Array(3 * NA * NE);
  for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) {
    const el = j / (NE - 1) * Math.PI / 2, az = i / (NA - 1) * 2 * Math.PI, v = [Math.cos(el) * Math.sin(az), Math.cos(el) * Math.cos(az), Math.sin(el)];
    const b = _glowColorAt(v, s0, gZen);
    out.set(_glowMoonTinted(_glowColorAt(v, s, gZen, GLOW_MOON_CORE_DEG).map((x, q) => x - b[q]), tint), 3 * (j * NA + i));
  }
  return { NA, NE, d: out };
}
// Before a program's first drawing: the time it takes at 1/16 of the pixels, less that of the
// measuring itself. Where a whole picture would take over NS_WATER_SLOW_MS, the land first gets fewer
// looks into a pixel (S.lite) and is measured again; if that is not enough, all gets coarser
// pixels (S.px, up to 4 canvas px each) to come near NS_WATER_MS. The best of up to five tries
// counts, so that a busy moment does not make the water coarse on a fast computer.
const NS_WATER_SLOW_MS = 200, NS_WATER_MS = 80, NS_WATER_PROBE = 4;
function _nsWaterPace(u, w, h) {
  const S = _nsWater, gl = S.gl, W = Math.ceil(w / NS_WATER_PROBE), H = Math.ceil(h / NS_WATER_PROBE), px = new Uint8Array(4);
  if (S.cv.width < W || S.cv.height < H) return;
  gl.viewport(0, 0, W, H); gl.uniform1f(u.uPx, NS_WATER_PROBE); gl.uniform1f(u.uH, H);
  const go = (draw) => { const t = performance.now(); if (draw) gl.drawArrays(gl.TRIANGLES, 0, 3); else gl.clear(gl.COLOR_BUFFER_BIT); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  go(true);   // the first one also sets the program up
  const own = Math.min(go(false), go(false));
  const best = () => { let ms = 1e9; for (let i = 0; i < 5 && ms > NS_WATER_SLOW_MS; i++) ms = Math.min(ms, (go(true) - own) * NS_WATER_PROBE ** 2); return ms; };
  let ms = best();
  if (ms > NS_WATER_SLOW_MS && u.uLite && !S.lite) { S.lite = true; gl.uniform1i(u.uLite, 1); ms = best(); }
  if (ms > NS_WATER_SLOW_MS) S.px = Math.max(S.px, Math.min(4, Math.ceil(Math.sqrt(ms / NS_WATER_MS))));
  S.paceMs = Math.max(S.paceMs || 0, ms);
}
// Draws the water into ctx (w x h CSS px), all the way under the sky's edge; true when drawn.
// land: the atoll's passes over the sky (render-nightsky-atoll.js), true the land, 2 and 3 the land round
// its things once more, 'obj2' and 'obj3' the things over it, 'shd2' the telescope's shadow for the land (2)
// box: with land true, only this part of the canvas (x, y from below, width, height), not put into ctx
function _nsWaterDraw(ctx, layout, w, h, land, box) {
  const S = _nsWater, s = _nightSkyAtmState(), C = _nightSkyPlanet3D, now = performance.now();
  // the waves' own time: real seconds while the time plays, none with Waves Off
  if (land) { /* the same instant */ } else if (_nsWaterMoves() && (_nightSkyAnimActive || _nsFwOn())) { if (S.last !== null) S.t += Math.min(0.1, (now - S.last) / 1000); S.last = now; } else S.last = null;
  const kInv = 1 / (layout.scale * C.FOCAL);
  if (!land) S.drawn = false;
  if (!s || C.camEl - Math.hypot(w, h) / 2 * kInv > 0.02) return false;   // the horizon below the view
  const gl = _nsWaterInit();
  if (!gl) return false;
  _nsWaterWaves();
  const atoll = _nsAtollOn() && _nsAtollInit();
  if (land && !atoll) return false;
  const win = !!land && land !== true, obj = typeof land === 'string';   // in a window; the things alone
  const P = land ? S.progs[obj ? land : 'land'] : atoll ? S.progs.asea : S.progs.sea, u = P.u, el = s.sun.el, light = s.ecl ? s.ecl.U : 1;   // light: the uncovered share in a solar eclipse
  const Y = nightSkyYear, Mo = nightSkyMonth, D = nightSkyDay, H = nightSkyHourUT;
  const tkey = [Y, Mo, D, H, LAT, hemisphere, LONG, lonHemisphere, _nightSkyBortleKey()].join('|');   // as _glowDraw's: the same table
  const slot = _glowSlot('ns'), lut = _glowBuildLut(s, tkey, slot), T = slot.lut;
  if (S.keys.sky !== tkey) {
    _nsWaterTex('tLut', gl.RGB32F, T.na, GLOW_LUT_NE, gl.RGB, gl.FLOAT, lut);
    const o = 3 * Math.round(0.84 * (GLOW_LUT_NE - 1)) * T.na, zen = [lut[o], lut[o + 1], lut[o + 2]];   // the sky high up
    if (s.moon) {
      const m = _nsWaterMoonTable(s), q = 3 * 8 * m.NA;
      _nsWaterTex('tMoon', gl.RGB32F, m.NA, m.NE, gl.RGB, gl.FLOAT, m.d);
      for (let i = 0; i < 3; i++) zen[i] += m.d[q + i];
    }
    S.zen = zen.map(v => Math.pow(Math.max(0, Math.min(1, v / 255)), 2.2));
    S.keys.sky = tkey;
  }
  const mw = _mwShown(), W5 = [0, 0, 0, 0, 0];
  if (mw) {
    if (S.keys.mw !== _mwMap) {
      _nsWaterTex('tMw', gl.R8, _mwMap.w, _mwMap.h, gl.RED, gl.UNSIGNED_BYTE, _mwMap.a, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D);
      S.keys.mw = _mwMap;
    }
    _mwLevelWeights(Math.min(_nightSkySkyLimit(), _nightSkyAtmLimitAt([0, 0, 1])), W5);
  }
  const fire = atoll && _nsFwOn();
  let W = Math.ceil(w / S.px), Hh = Math.ceil(h / S.px);
  if (S.cv.width !== W || S.cv.height !== Hh) { S.cv.width = W; S.cv.height = Hh; }
  gl.viewport(0, 0, W, Hh);
  gl.useProgram(P.pr);
  P.names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, S.tex[n]); });
  gl.uniform1f(u.uPx, S.px); gl.uniform1f(u.uH, Hh); gl.uniform1f(u.uKInv, kInv); gl.uniform2f(u.uAt, layout.cx, layout.cy);
  gl.uniform3fv(u.uRt, C.RIGHT); gl.uniform3fv(u.uUp, C.UP); gl.uniform3fv(u.uFw, C.FWD);
  gl.uniform1f(u.uT, S.t); gl.uniform1f(u.uEye, NS_WATER_EYE); gl.uniform1f(u.uMss, 0.00015 * Math.pow(130, S.waves));   // the slopes' variance
  const sl = Math.hypot(s.sun.v[0], s.sun.v[1]) || 1;
  gl.uniform2f(u.uSun, s.sun.v[0] / sl, s.sun.v[1] / sl); gl.uniform1f(u.uDaz, T.daz); gl.uniform1i(u.uFull, T.full ? 1 : 0); gl.uniform1i(u.uMoon, s.moon ? 1 : 0);
  gl.uniformMatrix3fv(u.uM, true, [].concat(..._mwHorizonToJ2000()));
  gl.uniform1f(u.uMwS, mw ? 0.34 * _mwGain() : 0); gl.uniform1fv(u.uW, W5);
  // The Sun's and the Moon's light in the glitter, set against the sky's brightness on the screen
  const up = Math.max(0, Math.min(1, (el + 0.9) / 1.2)), low = Math.max(0, Math.min(1, el / 12)), sE = up * (0.5 + 5 * low) * light;
  const st = _glowSunTint(el).map((v, i) => Math.pow(v / 255, 2.2) * [1, 0.35 + 0.65 * low, 0.12 + 0.88 * low][i] * sE);
  gl.uniform3fv(u.uSunV, s.sun.v); gl.uniform3fv(u.uSunE, st);
  const night = Math.max(0, Math.min(1, (-el - 2) / 8));
  let mE = [0, 0, 0];
  if (s.moon) { const e = 0.35 * Math.pow(_moonPhase(_moonJDE(Y, Mo, D, H)).k, 1.6) * night * (s.moon.ecl === undefined ? 1 : s.moon.ecl); mE = _glowMoonTint(s).map(c => c * e); }
  gl.uniform3fv(u.uMoonV, s.moon ? s.moon.v : [0, 0, -1]); gl.uniform3fv(u.uMoonE, mE);
  const Ed = Math.max(0, s.sun.v[2]) * light, z = fire ? S.zen.map((v, i) => v + _nsFw.light[i]) : S.zen;   // the light coming up through the water
  if (land) {   // where the telescope looks
    gl.uniform2fv(u.uSway, _nsSway(1 / kInv)); gl.uniform1i(u.uLite, S.lite ? 1 : 0);
    gl.uniform1i(u.uFine, !win ? 0 : land === 2 || land === 'obj2' || land === 'shd2' ? 2 : 3);
    if (win) gl.uniform2i(u.uWin, S.win[0], S.win[1]);
    gl.uniform2f(u.uVD, Math.sin(S.ppl.sun * Math.PI / 180), Math.cos(S.ppl.sun * Math.PI / 180));
    const q = _nsScopeAxes(s, land === true); gl.uniform3fv(u.uScA, q.a); gl.uniform3fv(u.uScD, q.d); gl.uniform3fv(u.uScT, q.t); gl.uniform3fv(u.uScE, q.e);
  }
  if (land) gl.uniform3fv(u.uBon, _nsBonLight());   // render-nightsky-bonfire.js
  if (atoll) {   // the light on the land and the bottom: the sky's, the Sun's, the Moon's
    const zm = (z[0] + z[1] + z[2]) / 3, tl = _glowSunTint(el).map((v, i) => Math.pow(v / 255, 2.2) * [1, 0.45 + 0.55 * low, 0.2 + 0.8 * low][i] * up * (0.4 + 0.75 * low) * light);
    gl.uniform3f(u.uAmb, 0.55 * z[0] + 0.4 * zm, 0.55 * z[1] + 0.4 * zm, 0.55 * z[2] + 0.4 * zm); gl.uniform3fv(u.uSunL, tl); gl.uniform3fv(u.uMoonL, mE.map(v => v * 0.12));
  }
  if (atoll && !land) {   // the New Year's fireworks, render-nightsky-fireworks.js
    if (fire) { _nsWaterTex('tFw', gl.RGBA8, NS_FW_W, NS_FW_H, gl.RGBA, gl.UNSIGNED_BYTE, _nsFw.cv, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); P.names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, S.tex[n]); }); }
    gl.uniform1f(u.uFwOn, fire ? NS_FW_GAIN : 0);
  }
  gl.uniform3f(u.uBody, (0.1 + 0.2 * night) * z[0] + 0.004 * Ed, (0.22 + 0.3 * night) * z[1] + 0.03 * Ed, (0.24 + 0.3 * night) * z[2] + 0.045 * Ed);
  // The planets and the stars to magnitude 1.6, as far as they are shown
  const L = [], add = (mag, p) => { if (p.el > 1) L.push([mag + _nightSkyExtinctionMag(p.el), p]); };
  if (night > 0) {
    if (!S.bright && _skyDataLoaded) S.bright = _skyStars.filter(q => q.mag < 1.6);
    if (S.bright && document.getElementById('chkNightSkyStars').checked) for (const q of S.bright) add(q.mag, _skyStarAzEl(q.raDeg, q.decDeg, Y, Mo, D, H));
    if (_planetsWanted()) for (const q of _planetsAboveHorizon()) if (q.p.magnitude < 1.6) add(q.p.magnitude, q);
  }
  L.sort((a, b) => a[0] - b[0]);
  const A = new Float32Array(4 * NS_WATER_STARS), n = Math.min(NS_WATER_STARS, L.length);
  for (let i = 0; i < n; i++) A.set([..._skyDomeUnitVec(L[i][1].az, L[i][1].el), night * 0.00022 * Math.pow(10, -0.3 * L[i][0])], 4 * i);
  gl.uniform4fv(u.uStar, A); gl.uniform1i(u.uStars, n);
  if (!win && !S.timed[atoll ? (land ? 'land' : 'asea') : 'sea']) {
    _nsWaterPace(u, w, h); S.timed[atoll ? (land ? 'land' : 'asea') : 'sea'] = true;
    if (S.gl !== gl) return false;
    W = Math.ceil(w / S.px); Hh = Math.ceil(h / S.px);
    if (S.cv.width !== W || S.cv.height !== Hh) { S.cv.width = W; S.cv.height = Hh; }
    gl.viewport(0, 0, W, Hh); gl.uniform1f(u.uPx, S.px); gl.uniform1f(u.uH, Hh);
    if (!_nsAtollOn() || land) _glLoadMark(null);   // drawn: the load came to its end
  }
  if (land === 'shd2') {
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo.tShd); gl.viewport(0, 0, 2 * S.win[2], 3 * S.win[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return true;
  }
  if (box) gl.scissor(...box);
  if (win || box) gl.enable(gl.SCISSOR_TEST);
  if (obj) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  const k = win || box ? 1 : Math.min(16, Math.max(S.eased ? 8 : 1, Math.ceil((S.paceMs || 0) / S.px ** 2 / 50)));
  if (k > 1) {   // a slow card gets it in strips, each a short task: Windows resets one that is long over a single task
    gl.enable(gl.SCISSOR_TEST);
    for (let i = 0; i < k; i++) { const y = Math.round(Hh * i / k); gl.scissor(0, y, W, Math.round(Hh * (i + 1) / k) - y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); }
  } else gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  if (win || box) return true;
  if (land) _nsAtollThings(ctx, layout, w, h, W, Hh, kInv);
  ctx.drawImage(S.cv, 0, 0, W * S.px, Hh * S.px);
  return (S.drawn = true);
}

// The rows in Display: the switch, greyed where no water can be drawn, and the waves under it while
// it is on. Checked on every drawing of Night Sky, rewritten only when something changes.
function _nsWaterSync() {
  const S = _nsWater, pl = nightSkySubmode === 'planetarium', can = _nsWaterCan(), on = S.on && can;
  const key = [pl, can, on, S.waves, S.failed, nightSkyAtmosphereOn, S.atoll, S.atollFailed].join('|');
  if (key === S.shown) return;
  S.shown = key;
  const row = document.getElementById('nightSkyWaterRow'), btn = document.getElementById('btnNightSkyWater');
  row.style.display = pl ? '' : 'none';
  btn.disabled = !can; btn.classList.toggle('on', on); btn.setAttribute('aria-checked', String(on));
  document.getElementById('nightSkyWaterHead').title = S.failed && S.why ? S.why
    : !nightSkyAtmosphereOn ? 'Water needs Real world, whose sky it mirrors'
      : !can ? 'Water is drawn in the dark theme only'
        : 'Open water below the horizon in place of the ground, mirroring this sky; the waves move while the time plays';
  const why = document.getElementById('nightSkyWaterWhy'); why.textContent = S.failed ? S.why : ''; why.style.display = why.textContent ? '' : 'none';
  const wl = document.getElementById('nightSkyWavesLine'); wl.style.display = on ? '' : 'none'; wl.classList.toggle('off', !_nsWaterMoves());
  const ab = document.getElementById('btnNightSkyAtoll'), aon = on && _nsAtollOn();
  ab.disabled = !on || S.atollFailed; ab.classList.toggle('on', aon); ab.setAttribute('aria-checked', String(aon));
  document.getElementById('nightSkyAtollLine').title = S.atollFailed ? 'The atoll was too much for this graphics card; reload the page to try it again' : !on ? 'Atoll needs Water'
    : 'A coral atoll round you on the water: a lagoon with sandy shallows, islets with palms, and a beach to the north. Zoom in there';
  const pill = document.getElementById('nightSkyWavesVal'), inp = document.getElementById('nightSkyWaves');
  const at = NS_WAVES.findIndex(q => q[0] === S.waves), part = at / (NS_WAVES.length - 1);
  inp.value = String(at); inp.setAttribute('aria-valuetext', NS_WAVES[at][1]);
  pill.textContent = NS_WAVES[at][1];
  pill.style.left = (100 * part) + '%';   // over the input's thumb, whatever the pill's width (wider on a phone)
  pill.style.transform = `translateX(${-100 * part}%)`;
  inp.setAttribute('aria-valuetext', pill.textContent);
}
document.getElementById('btnNightSkyWater').addEventListener('click', () => {
  _nsWater.held = false;
  _nsWater.on = !_nsWater.on;
  _nsWaterSync();
  if (nightSkyActive) drawNightSky();
});
document.getElementById('nightSkyWaves').addEventListener('input', (e) => {
  _nsWater.waves = NS_WAVES[Number(e.target.value)][0];
  try { localStorage.setItem(NS_WATER_WAVES_KEY, String(_nsWater.waves)); } catch (err) { /* blocked: this page only */ }
  _nsWaterSync();
  if (nightSkyActive) drawNightSky();
});
