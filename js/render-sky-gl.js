// ─── The Planetarium's sky on the graphics card (Night Sky) ────────────────────────────────────
// The two layers of the Planetarium worked out per pixel, the sky's colour under Atmosphere
// (render-skyglow.js) and the Milky Way (render-milkyway.js), drawn by WebGL 2 shaders on a canvas of
// their own, off the page, which is then drawn into the Night Sky canvas where the processor's
// buffer would be. So the order of the layers, the clips (the horizon, a photo's field, Equipment's
// shapes) and the export stay as they are. The same tables and formulas as the processor's, at
// SKGL_PX canvas px per pixel instead of 3:
//  - The colour: the table fixed to the sky (_glowBuildLut) and the Moon's share on its coarse grid
//    (_glowMoonGrid), both made on the processor; the Moon's core and the Sun's aureole stay
//    gradients on the 2D canvas.
//  - The Milky Way: its five levels as textures, summed by their weights in each pixel (one set of
//    weights, or from the limit's grid with the Moon up, _mwLimitGrid), so no summed map is made.
// Without WebGL 2, or while its context is lost, _skyGlGlow and _skyGlMw return null and the
// processor draws (also with _skyGl.off = true, for comparison).
const SKGL_PX = 1;
const _skyGl = { off: false, failed: false, gl: null, cv: null, progs: null, tex: {}, keys: {} };

const SKGL_VS = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
// Shared: the canvas point of a pixel and the inverse fisheye (_glowDrawPlanetarium, _mwDrawPlanetarium)
const _skyGlHead = () => `#version 300 es
precision highp float; precision highp sampler2D;
uniform float uPx, uH, uKInv; uniform vec2 uAt; uniform vec3 uRt, uUp, uFw;
out vec4 o;
const float OUTER = ${NIGHTSKY_PLANET_FADE_OUTER.toFixed(8)}, INNER = ${NIGHTSKY_PLANET_FADE_INNER.toFixed(8)}, DEG = 57.29577951308232;
vec2 point() { return vec2(gl_FragCoord.x, uH - gl_FragCoord.y) * uPx; }
vec3 dir(vec2 p, float th, float len) {
  vec2 s = vec2(p.x - uAt.x, uAt.y - p.y) * uKInv, l = s * (len > 1e-6 ? sin(th) / len : 1.0);
  return l.x * uRt + l.y * uUp + cos(th) * uFw;
}
`;
const _skyGlGlowFS = () => _skyGlHead() + `
uniform sampler2D tLut, tMoon; uniform vec2 uSun; uniform float uDaz; uniform int uFull, uMoon;
vec3 four(sampler2D t, vec2 f, ivec2 last) {   // bilinear, the cell held inside the table
  ivec2 c = clamp(ivec2(floor(f)), ivec2(0), last - 1); vec2 k = f - vec2(c);
  return mix(mix(texelFetch(t, c, 0).rgb, texelFetch(t, c + ivec2(1, 0), 0).rgb, k.x),
    mix(texelFetch(t, c + ivec2(0, 1), 0).rgb, texelFetch(t, c + ivec2(1, 1), 0).rgb, k.x), k.y);
}
void main() {
  vec2 p = point(); float len = length(p - uAt) * uKInv;
  vec3 d = dir(p, min(OUTER, len), len);
  if (d.z < 0.0) d = vec3(d.xy / max(length(d.xy), 1e-9), 0.0);   // below the horizon: onto it (_glowOntoSky)
  float az = uFull == 1 ? atan(d.x, d.y) : abs(atan(d.x * uSun.y - d.y * uSun.x, dot(d.xy, uSun)));
  if (az < 0.0) az += 6.283185307179586;
  ivec2 n = textureSize(tLut, 0) - 1;
  vec3 c = four(tLut, vec2(min(az * DEG / uDaz, float(n.x)), min(d.z, 1.0) * float(n.y)), n);
  if (uMoon == 1) c += four(tMoon, p / ${GLOW_GRID_PX.toFixed(1)}, textureSize(tMoon, 0) - 1);
  o = vec4(clamp(c / 255.0, 0.0, 1.0), 1.0);
}`;
const _skyGlMwFS = () => _skyGlHead() + `
uniform sampler2D tMw, tMw5, tExt, tLimit; uniform mat3 uM; uniform vec3 uRgb; uniform float uStrength, uSlider;
uniform float uW[5]; uniform int uPerPixel, uExt;
void main() {
  o = vec4(0.0);
  vec2 p = point(); float th = length(p - uAt) * uKInv;
  if (th >= OUTER) return;
  vec3 d = dir(p, th, th);
  if (d.z < 0.0) return;
  float w[5] = uW;
  if (uPerPixel == 1) {   // the limit from its grid's nodes on the sky (_mwGridAt)
    vec2 f = (p / ${MW_BUF_PX.toFixed(1)} - 0.5) / ${MW_GRID_PX.toFixed(1)};
    ivec2 c = clamp(ivec2(floor(f)), ivec2(0), textureSize(tLimit, 0) - 2); vec2 k = f - vec2(c), s = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      ivec2 q = ivec2(i & 1, i >> 1); vec2 n = texelFetch(tLimit, c + q, 0).rg;
      s += (q.x == 1 ? k.x : 1.0 - k.x) * (q.y == 1 ? k.y : 1.0 - k.y) * n.g * vec2(n.r, 1.0);
    }
    float L = s.y > 0.0 ? s.x / s.y : uSlider;
    const float mag[5] = float[5](${MW_LEVEL_MAG.map((v) => v.toFixed(2)).join(', ')});
    for (int i = 0; i < 5; i++) w[i] = clamp(1.0 + (L - mag[i]) / ${MW_LEVEL_FADE.toFixed(2)}, 0.0, 1.0);
  }
  vec3 v = uM * d;
  const ivec2 N = ivec2(${MW_TEX_W}, ${MW_TEX_H});
  vec2 f = vec2(atan(v.y, v.x) / 6.283185307179586, 0.5 - atan(v.z, length(v.xy)) / 3.141592653589793);
  if (f.x < 0.0) f.x += 1.0;
  f = f * vec2(N) - 0.5; f.y = clamp(f.y, 0.0, float(N.y) - 1.001);
  ivec2 c = ivec2(floor(f)); vec2 k = f - vec2(c);
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 q = ivec2((c.x + (i & 1) + N.x) % N.x, c.y + (i >> 1));
    float b = ((i & 1) == 1 ? k.x : 1.0 - k.x) * ((i >> 1) == 1 ? k.y : 1.0 - k.y);
    sum += b * (dot(texelFetch(tMw, q, 0), vec4(w[0], w[1], w[2], w[3])) + texelFetch(tMw5, q, 0).r * w[4]);
  }
  float a = sum / 5.0 * uStrength * (th <= INNER ? 1.0 : 1.0 - (th - INNER) / (OUTER - INNER));
  if (uExt == 1) {
    float x = clamp(d.z, 0.0, 1.0) * ${MW_EXT_N.toFixed(1)}; int i = min(int(x), ${MW_EXT_N - 1});
    a *= mix(texelFetch(tExt, ivec2(i, 0), 0).r, texelFetch(tExt, ivec2(i + 1, 0), 0).r, x - float(i));
  }
  a = clamp(a, 0.0, 1.0);
  o = vec4(uRgb * a, a);
}`;

function _skyGlInit() {
  const S = _skyGl;
  if (S.off || S.failed) return null;
  if (S.gl) return S.gl;
  try {
    if (!S.cv) {
      S.cv = document.createElement('canvas');
      S.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.gl = null; S.failed = true; if (nightSkyActive) _nightSkyDrawSoon(); });
      S.cv.addEventListener('webglcontextrestored', () => { S.failed = false; if (nightSkyActive) _nightSkyDrawSoon(); });
    }
    const gl = S.cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error('no WebGL 2');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const make = (src, names) => {
      const pr = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, src), u = {};
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, SKGL_VS)); gl.attachShader(pr, fs); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(pr, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(pr, a); }
      names.forEach((n, i) => gl.uniform1i(u[n], i));
      return { pr, u, names };
    };
    S.progs = { glow: make(_skyGlGlowFS(), ['tLut', 'tMoon']), mw: make(_skyGlMwFS(), ['tMw', 'tMw5', 'tExt', 'tLimit']) };
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    S.tex = {}; S.keys = {};
    S.gl = gl;
    for (const n of ['tMoon', 'tLimit']) _skyGlTex(n, gl.RG32F, 1, 1, gl.RG, gl.FLOAT, new Float32Array(2));
  } catch (e) {
    console.warn('Planetarium: the sky drawn without the graphics card: ' + e.message);
    S.failed = true; S.gl = null;
  }
  return S.gl;
}
function _skyGlTex(name, inner, w, h, fmt, type, data) {
  const S = _skyGl, gl = S.gl;
  const isNew = !S.tex[name];
  if (isNew) S.tex[name] = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, S.tex[name]);
  if (isNew) for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data);
}
// The canvas for a w x h view (CSS px), the program and the fisheye's uniforms. fish: { cx, cy, kInv,
// Rt, U, F } (_skyGlFish)
function _skyGlBegin(name, w, h, fish) {
  const S = _skyGl, gl = S.gl, P = S.progs[name], u = P.u, W = Math.ceil(w / SKGL_PX), H = Math.ceil(h / SKGL_PX);
  if (S.cv.width !== W || S.cv.height !== H) { S.cv.width = W; S.cv.height = H; }
  gl.viewport(0, 0, W, H);
  gl.useProgram(P.pr);
  P.names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, S.tex[n]); });
  gl.uniform1f(u.uPx, SKGL_PX); gl.uniform1f(u.uH, H); gl.uniform1f(u.uKInv, fish.kInv); gl.uniform2f(u.uAt, fish.cx, fish.cy);
  gl.uniform3fv(u.uRt, fish.Rt); gl.uniform3fv(u.uUp, fish.U); gl.uniform3fv(u.uFw, fish.F);
  return u;
}
function _skyGlEnd() {
  const gl = _skyGl.gl;
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return _skyGl.cv;
}
function _skyGlFish(layout, C) {
  return { cx: layout.cx, cy: layout.cy, kInv: 1 / (layout.scale * C.FOCAL), Rt: C.RIGHT, U: C.UP, F: C.FWD };
}
// The sky's colour (_glowRender's buffer) as a canvas of w x h CSS px at SKGL_PX, or null
function _skyGlGlow(s, tkey, slot, w, h, fish, dirAt) {
  const S = _skyGl, gl = _skyGlInit();
  if (!gl) return null;
  const lut = _glowBuildLut(s, tkey, slot), T = slot.lut, mg = _glowMoonGrid(s, w, h, dirAt);
  if (S.keys.lut !== tkey) { _skyGlTex('tLut', gl.RGB32F, T.na, GLOW_LUT_NE, gl.RGB, gl.FLOAT, lut); S.keys.lut = tkey; }
  if (mg) _skyGlTex('tMoon', gl.RGB32F, mg.gw, mg.gh, gl.RGB, gl.FLOAT, mg.g);
  const u = _skyGlBegin('glow', w, h, fish), l = Math.hypot(s.sun.v[0], s.sun.v[1]) || 1;
  gl.uniform2f(u.uSun, s.sun.v[0] / l, s.sun.v[1] / l); gl.uniform1f(u.uDaz, T.daz);
  gl.uniform1i(u.uFull, T.full ? 1 : 0); gl.uniform1i(u.uMoon, mg ? 1 : 0);
  return _skyGlEnd();
}
// The Milky Way (_mwDraw's buffer) the same way. M: the horizon frame -> J2000; rgb 0..255; strength
// the opacity (0..1) at full brightness; ext the extinction table or null
function _skyGlMw(w, h, fish, dirAt, M, rgb, strength, ext) {
  const S = _skyGl, gl = _skyGlInit();
  if (!gl) return null;
  if (S.keys.mw !== _mwLevels) {
    const n = MW_TEX_W * MW_TEX_H, a = new Uint8Array(4 * n);
    for (let k = 0; k < 4; k++) { const l = _mwLevels[k]; for (let i = 0; i < n; i++) a[4 * i + k] = l[i]; }
    _skyGlTex('tMw', gl.RGBA8, MW_TEX_W, MW_TEX_H, gl.RGBA, gl.UNSIGNED_BYTE, a);
    _skyGlTex('tMw5', gl.R8, MW_TEX_W, MW_TEX_H, gl.RED, gl.UNSIGNED_BYTE, _mwLevels[4]);
    S.keys.mw = _mwLevels;
  }
  const E = ext || _mwExtinctionLUT();
  if (S.keys.ext !== E) { _skyGlTex('tExt', gl.R32F, MW_EXT_N + 1, 1, gl.RED, gl.FLOAT, E); S.keys.ext = E; }
  if (_mwPerPixel) {
    const g = _mwLimitGrid(Math.ceil(w / MW_BUF_PX), Math.ceil(h / MW_BUF_PX), dirAt), a = new Float32Array(2 * g.L.length);
    for (let i = 0; i < g.L.length; i++) { a[2 * i] = g.L[i]; a[2 * i + 1] = g.ok[i]; }
    _skyGlTex('tLimit', gl.RG32F, g.gw, g.gh, gl.RG, gl.FLOAT, a);
  }
  const u = _skyGlBegin('mw', w, h, fish);
  gl.uniformMatrix3fv(u.uM, true, [].concat(...M));
  gl.uniform3f(u.uRgb, rgb[0] / 255, rgb[1] / 255, rgb[2] / 255); gl.uniform1f(u.uStrength, strength);
  gl.uniform1f(u.uSlider, Math.min(99, _nightSkySliderLimit())); gl.uniform1fv(u.uW, _mwW);
  gl.uniform1i(u.uPerPixel, _mwPerPixel ? 1 : 0); gl.uniform1i(u.uExt, ext ? 1 : 0);
  return _skyGlEnd();
}
