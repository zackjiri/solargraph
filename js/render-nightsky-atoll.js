// ── Night Sky Planetarium: an atoll on the open water (Display "Atoll", under Water) ──────────────
// A ring of low islets round a lagoon with the viewer inside it, 3 m above the water, at whatever
// place Location holds: the ring 1.9 to 2.6 km from its centre AC, and a nearer islet 100 to 200 m
// to the north with a beach, a spit and a tongue of sand. On the tongue a telescope and a deck chair,
// on the spit a couple looking to azimuth 75.
//  - The sea (render-nightsky-water.js) gets a bottom: its colour by the depth, coral, the light the
//    waves gather on the sand, foam, a lower swell, and the islets in its mirror (NS_ATOLL_*).
//  - The land is a pass of its own over the sky and its objects (_nsAtollDraw), a ray through the
//    ground and the palms; the telescope with the chair and the couple each once more in a small window.
//  - Shapes that do not move are worked out once, when the atoll is first drawn: the skyline round
//    the horizon (tProf), the near islet's map (tIsle), the ring's (tRing, tRise), the palms (tPalm) and their outline (tSil).
//  - The couple is drawn large into a picture (tPpl), then only shrunk and lit; the telescope turns
//    about its mount's two axes to what it looks at (_nsScopeTarget).
// Nothing of it is prepared until Atoll is on. If the graphics card refuses it, the switch greys and
// the open water stays.
const NS_ATOLL_KEY = 'solargraphyAtoll';
try { _nsWater.atoll = localStorage.getItem(NS_ATOLL_KEY) === '1'; } catch (e) { /* blocked: off */ }
if (_glLoadHung === 'atoll') { _nsWater.atoll = false; try { localStorage.setItem(NS_ATOLL_KEY, '0'); } catch (e) { /* blocked */ } }   // the last time the page hung over it; the switch brings it back
function _nsAtollOn() { return _nsWater.atoll && !_nsWater.atollFailed; }

// The ground: the ring, the near islet, their sand and trees, metres (x east, y north)
// uZ is always 0: loops start from it, so that a compiler cannot unroll them. On Windows the shaders go
// through Direct3D's compiler, which puts every function in place of its call and is slow with branches
// inside loops: hence one call of the big functions (landCol, palms) and a loop's body as a function.
const NS_ATOLL_TEX = ['tLut', 'tMoon', 'tMw', 'tProf', 'tPalm', 'tSil', 'tIsle', 'tRing', 'tRise', 'tNz'];   // the land's textures
// Smooth noise: worked out, for the maps and the couple's picture; or read from a table of the same
// numbers (tNz, 512 x 512, then it repeats), for the colours: a tenth of the work, and of the compiling
const NS_AN = `float an(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ah(i), ah(i + vec2(1, 0)), f.x), mix(ah(i + vec2(0, 1)), ah(i + vec2(1, 1)), f.x), f.y); }`;
const NS_AN_TX = `uniform sampler2D tNz;
float an(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return textureLod(tNz, (i + f + 256.5) / 512.0, 0.0).r; }`;
const NS_ATOLL_SHAPE = `const vec2 AC = vec2(980.0, -1040.0);
float ah(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
${NS_AN}
vec2 ring(vec2 P) {   // from the rim's middle (+ outside), the land's half-width there
  vec2 q = P - AC; float r = length(q); vec2 u = q / max(r, 1.0);
  float R = 2200.0 + 420.0 * (an(u * 1.7 + 5.0) - 0.5) + 150.0 * (an(u * 6.0 + 9.0) - 0.5);
  float m = 0.7 * an(u * 5.3 + 2.3) + 0.3 * an(u * 15.0 + 7.1);
  return vec2(r - R, mix(-90.0, 125.0, smoothstep(0.34, 0.6, m)));
}
const vec2 BC = vec2(-22.0, 150.0);   // the near islet, its beach towards the viewer
float isle(vec2 P) {
  vec2 e = P - BC; float q = 62.0 * (1.0 - length(e / vec2(98.0, 66.0)));
  vec2 s0 = vec2(-62.0, -26.0), s1 = vec2(-150.0, -34.0), sd = s1 - s0; float h = clamp(dot(e - s0, sd) / dot(sd, sd), 0.0, 1.0);   // a sandbar off its western end
  float bar = mix(12.0, 5.0, h) - length(e - s0 - sd * h + vec2(0.0, 14.0 * h * h));
  float k = clamp(0.5 + (q - bar) / 24.0, 0.0, 1.0); q = mix(bar, q, k) + 12.0 * k * (1.0 - k);
  s0 = vec2(-4.0, 98.0); s1 = vec2(12.0, 41.0); sd = s1 - s0; h = clamp(dot(P - s0, sd) / dot(sd, sd), 0.0, 1.0);   // a tongue of sand from the beach towards the viewer
  bar = mix(14.0, 4.5, pow(h, 0.7)) - length(P - s0 - sd * h + vec2(9.0 * sin(h * 3.1416), 0.0));
  k = clamp(0.5 + (q - bar) / 20.0, 0.0, 1.0); q = mix(bar, q, k) + 10.0 * k * (1.0 - k);
  return q + 9.0 * (an(P * 0.045 + 2.0) - 0.5) + 2.2 * (an(P * 0.21) - 0.5) - 300.0 * smoothstep(230.0, 370.0, length(P));
}
float inlandR(vec2 P, out vec2 g) { g = vec2(-1e4, 0.0); if (dot(P, P) < 1.4e5) return isle(P); g = ring(P); return max(g.y - abs(g.x) + 16.0 * (an(P * 0.021) - 0.5) + 5.0 * (an(P * 0.09) - 0.5), -1e4); }   // g: ring(P); near the viewer only that it is inside
float sand(float q) { return q <= 0.0 ? 0.0 : 1.9 * (1.0 - exp(-q * 0.055)); }
float ground(vec2 P, float q, vec2 g) {   // height of the sand, below 0 the bottom; q, g: inlandR's
  if (q > 0.0) return sand(q);
  float d = -q, z = 1.15 * (1.0 - exp(-d / 26.0));
  if (dot(P, P) < 1.4e5) {   // the near islet's sand runs far out under the water, with bars on it, and ends in a slope
    float e = d + 16.0 * (an(P * 0.028 + 6.0) - 0.5) + 7.0 * (an(P * 0.11 + 1.0) - 0.5), bar = an(vec2(P.x * 0.035 + 0.5 * an(P * 0.05), P.y * 0.13));
    float sh = 0.24 * (1.0 - exp(-d / 1.6)) + (0.05 + 0.35 * smoothstep(3.0, 26.0, d)) * smoothstep(1.0, 8.0, d) * (0.35 + 1.2 * bar);
    z = mix(sh + 1.9 * smoothstep(9.0, 44.0, e), z, smoothstep(110.0, 170.0, d));
  }
  if (d < 400.0 && dot(P, P) > 1.4e5 && g.x > 0.0) return -(z + 45.0 * smoothstep(110.0, 230.0, d));
  return -(z + smoothstep(50.0, 420.0, d) * (1.6 + 6.5 * smoothstep(0.36, 0.74, 0.7 * an(P * 0.0042 + 3.0) + 0.3 * an(P * 0.013))));
}
float trees(vec2 P, float q) {   // the canopy over the sand
  float v = smoothstep(9.0, 20.0, q + 7.0 * (an(P * 0.13) - 0.5));
  if (v <= 0.0) return 0.0;
  float c = an(P * 0.17), f = an(P * 0.52 + 4.0);
  float palm = smoothstep(0.62, 0.9, an(P * 0.11 + 31.0));   // palms over the bushes
  if (dot(P, P) < 1.4e5) return v * (1.0 + 2.2 * an(P * 0.05 + 9.0) + 1.9 * c + 1.1 * f + 0.7 * an(P * 1.7) + 0.4 * an(P * 4.3 + 7.0));
  return v * (2.2 + 4.0 * an(P * 0.017 + 9.0) + 2.4 * c + 1.2 * f + 1.6 * palm);
}
`;
// ... with what is read from the maps made of it
// The ring's map: across, the azimuth round the horizon (_nsRingW texels); up, NS_RING_H distances from the
// ring's near edge to its far one. tRing: how far inland (inland) and the canopy over the sand; tRise: the slope, seen from
// the eye, that the land reaches up to this distance. It only grows with the distance, so where a ray meets
// the land is found by halving, without steps along it (ringHit).
const NS_RING_H = 256;
const _nsRingW = () => Math.min(8192, _nsWater.gl.getParameter(_nsWater.gl.MAX_TEXTURE_SIZE));
const NS_RING_SPAN = `vec2 ringSpan(vec2 er) { float b = dot(er, AC); return b + sqrt(b * b - dot(AC, AC) + vec2(1870.0 * 1870.0, 2630.0 * 2630.0)); }
`;
// tBed: the bottom round the whole atoll, NS_BED_N texels over NS_BED_M metres: its height, and how far
// outside the ring's edge (for the breakers). The near islet's own map (tIsle) is finer.
const NS_BED_N = 2048, NS_BED_M = 5800;
const NS_BED_AT = `vec2 bedAt(vec2 P) { return (P - AC) / ${NS_BED_M}.0 + 0.5; }
`;
const NS_ATOLL_WORLD = NS_ATOLL_SHAPE.replace(NS_AN, NS_AN_TX) + NS_BED_AT + `uniform sampler2D tProf; uniform vec3 uAmb, uSunL, uMoonL;
vec3 landTint() { return vec3(0.045, 0.075, 0.025) * (uAmb + 0.35 * uSunL + 0.35 * uMoonL); }
// how far the islets hide the sky in the direction r, seen from R metres out towards them
float hid1(vec4 p, float el, float R) {
  if (p.y < 1.0 || R > p.y) return 0.0;
  float top = max(p.x * p.y + 3.0, 0.05) / max(p.y - R, 25.0);
  return 1.0 - smoothstep(top * 0.65, top * 1.2, el);
}
float hidRow(float x, float el, float R, int row) {
  float i = floor(x);
  return mix(hid1(texelFetch(tProf, ivec2(int(i) & 4095, row), 0), el, R), hid1(texelFetch(tProf, ivec2((int(i) + 1) & 4095, row), 0), el, R), x - i);
}
float drop(float t) { return t * t / 1.46e7; }
// coconut palms: a ray at height a + b t over the distance t; row 0 the ring's, 1 the near islet's.
// (crown 1, trunk 0, nut 0.5; distance; tone; 1 where one stands)
uniform sampler2D tPalm, tSil, tIsle, tBed; uniform vec2 uSway;   // uSway: how far the crowns swing, m, the near islet's and the ring's (_nsSway)
vec4 isleT(vec2 P) { vec2 q = (P - vec2(-210.0, -60.0)) / vec2(360.0, 300.0); return any(greaterThan(abs(q - 0.5), vec2(0.498))) ? vec4(-1e4, 0.0, 0.0, 0.0) : textureLod(tIsle, q, 0.0); }
float groundT(vec2 P, out float od) { vec4 m = isleT(P); vec2 b = textureLod(tBed, bedAt(P), 0.0).rg; od = b.g; return m.x > -999.0 ? m.a : b.r; }   // od: outside the ring's edge
// one palm, the j-th from the ray's own cell. A function, left with return: with continue in a loop round
// another loop, a Windows computer (Direct3D, AMD) dropped the cells after it, and the palms came out cut
void palm1(int j, int i0, int Ni, float N, float x, int dp, bool nr, int nf, float a, float b, float px, inout vec4 best, inout float key) {
  int i = (i0 + j + Ni) % Ni, line = i + Ni * dp + (nr ? 0 : 650);
  vec4 A = texelFetch(tPalm, ivec2(0, line), 0); if (A.y < 1.0) return;   // offset in its cell, distance, height, lean
  float t = A.y, da = x - float(i) - A.x; da -= N * floor(da / N + 0.5);
  vec2 q = vec2(da / N * 2.0 * PI * t, a + t * b - drop(t)); float H = A.z;
  if (abs(q.x - 0.5 * A.w) > 5.6 + 0.5 * abs(A.w)) return;
  vec4 B = texelFetch(tPalm, ivec2(1, line), 0); q.y -= B.z;   // two numbers of its own, the ground
  if (q.y < 0.0 || q.y > H + 5.0) return;
  float lean = A.w + (nr ? uSway.x : uSway.y) * sin(uT * 0.9 + B.x * 40.0), fat = 0.3 * t * px;
  float y = q.y / H, cx0 = lean * y * y, tw = 0.13 + 0.10 * (1.0 - y) + 0.12 * exp(-q.y * 2.5) + fat * 0.4;
  if (y < 1.0 && abs(q.x - cx0) < tw && key < -0.2) { best = vec4(0.0, t, clamp(0.5 + 0.4 * (q.x - cx0) / tw + 0.25 * sin(q.y * 26.0) * exp(-t * px * 25.0) + 0.3 * (B.x - 0.5), 0.0, 1.0), 1.0); key = -0.2; }
  vec2 e = q - vec2(lean, H); if (dot(e, e) > 34.0) return;
  vec2 cn = vec2(abs(e.x + 0.05) - 0.17, e.y + 0.32); if (dot(cn, cn) < 0.025 && key < 0.1) { best = vec4(0.5, t, B.y, 1.0); key = 0.1; }
  for (int f = 0; f < nf; f++) {
    vec4 F = texelFetch(tPalm, ivec2(2 + f, line), 0);   // reach, rise, droop, towards the viewer
    float u = e.x / F.x; if (u < 0.0 || u > 1.0 || F.w < key) continue;
    float dy = e.y - F.y * u + F.z * u * u, w = 0.85 * sin(3.1416 * min(u * 0.83 + 0.13, 1.0)) + 0.03;
    if (dy > 0.22 * w + fat || dy < -w - fat) continue;
    float hf = fract(F.x * 9.7), v = abs(dy) / w, s = abs(fract((u * 4.1 - 0.45 * dy) * 6.5 + hf) - 0.5) * 2.0;   // the leaflets, apart towards their ends
    if (abs(dy) > 0.035 && s > mix(1.0 - 0.72 * v, 1.0, smoothstep(0.03, 0.11, t * px))) continue;
    best = vec4(1.0, t, clamp(0.42 + 0.3 * hf + 0.085 * F.y + 0.3 * dy + (abs(dy) < 0.035 ? 0.25 : 0.0), 0.0, 1.0), 1.0); key = F.w;
  }
}
vec4 palms(vec2 er, float a, float b, float px, int row) {
  bool nr = row == 1; float N = nr ? 130.0 : 900.0, x = fract(atan(er.x, er.y) / (2.0 * PI)) * N; int side = nr ? 2 : 1, nf = nr ? 19 : 12, i0 = int(floor(x)), Ni = int(N);
  for (int dp = 0; dp < (nr ? 5 : 2); dp++) {
    vec4 best = vec4(0.0); float key = -1e3;
    for (int j = -side; j <= side; j++) palm1(j, i0, Ni, N, x, dp, nr, nf, a, b, px, best, key);
    if (best.a > 0.0) return best;
  }
  return vec4(0.0);
}
float hid(vec3 r, float R) {
  if (r.z < -0.02 || r.z > 0.5) return 0.0;   // below the horizon (no Moon) or far above the trees
  float hl = max(length(r.xy), 1e-4), x = fract(atan(r.x, r.y) / (2.0 * PI)) * 4096.0 - 0.5, el = r.z / hl;
  float h = max(hidRow(x, el, R, 0), hidRow(x, el, R, 1));
  float tn = texelFetch(tProf, ivec2(int(x + 0.5) & 4095, 1), 0).z;
  if (R < 150.0) h = max(h, textureLod(tSil, vec2((x + 0.5) / 4096.0, clamp((max(tn, 95.0) + 8.0 - R) * el / 20.0, 0.004, 0.996)), 0.0).r);
  return h;
}
`;
// In the sea's own shader: the bottom, and the foam
const NS_ATOLL_BED = `  // the light coming up through the water: from the sandy bottom through its depth, and from the water itself
  float tilt = dot(sl, vec2(0.8, 0.6)) / sqrt(uMss + 1e-5), Dp = 0.02, D2 = 0.02;
  float st = sqrt(max(1.0 - V.z * V.z, 0.0)) / 1.33, ct = sqrt(1.0 - st * st), foot = px * sl2 / uEye;
  vec2 Pb = P; float od = -1e4;
  for (int i = 0; i < 2; i++) {   // the depth under the surface, then where the bent ray meets the bottom; in a loop for one call of groundT
    float o1, D1 = max(-groundT(Pb, o1), 0.02); if (i == 0) { Dp = D1; od = o1; Pb = P + er * Dp * st / ct - sl * Dp * 0.4; } else D2 = D1;
  }
  float near = exp(-foot * 1.5), nite = smoothstep(0.0, 0.01, uMoonL.g);
  float co = 0.5 * an(Pb * 0.075 + 11.0) + 0.5 * an(Pb * 0.24 + 3.0) + 0.25 * (an(Pb * 1.3) - 0.5) * near;
  co = smoothstep(0.62, 0.76, co) * smoothstep(0.36, 0.6, an(Pb * 0.011 + 21.0)) * smoothstep(0.7, 1.6, D2) * (1.0 - smoothstep(14.0, 25.0, D2));   // coral heads
  vec3 alb = mix(mix(vec3(0.88, 0.76, 0.56), vec3(0.76, 0.72, 0.63), smoothstep(0.3, 1.2, D2)) * (0.88 + 0.24 * an(Pb * 0.35)), vec3(0.20, 0.17, 0.09) * (0.6 + 0.9 * an(Pb * 2.1)), 0.9 * co);
  vec2 cp = Pb * 2.3; float ca = 0.0;   // the light gathered by the waves on the bottom
  if (near > 0.02) { vec2 w1 = vec2(an(cp + uT * 0.35), an(cp + 17.0 - uT * 0.3)) * 1.6;
    float a1 = 1.0 - abs(2.0 * an(cp * 1.1 + w1 + uT * 0.22) - 1.0), a2 = 1.0 - abs(2.0 * an(cp.yx * 1.4 - w1 - uT * 0.27) - 1.0); ca = (pow(a1 * a2, 4.0) * 1.7 - 0.18) * near * exp(-D2 * 0.2) * (1.0 - 0.7 * nite); }
  vec3 Tr = exp(-vec3(0.36, 0.046, 0.021) * D2 * (1.0 + 1.0 / ct));
  vec3 body = 0.8 * alb * (uAmb + (uSunL * max(uSunV.z, 0.0) + uMoonL * max(uMoonV.z, 0.0)) * (1.0 + ca)) * Tr;
  body += uBody * (0.72 + 0.56 * g) * exp(0.2 * tilt * smoothstep(0.0, 0.002, uMss)) * (1.0 - Tr);
  body = mix(body, dot(body, vec3(0.3, 0.5, 0.2)) * vec3(0.72, 0.95, 1.25), 0.8 * nite);   // colours fade to the eye at night
  vec3 lt = landTint();
`;
const NS_ATOLL_FOAM = `  // foam: the ocean breaking on the outer reef, a thin line on the beaches
  float fo = od > 0.0 ? smoothstep(95.0, 130.0, od) * (1.0 - smoothstep(160.0, 215.0, od)) * smoothstep(0.42, 0.62, an(vec2(dot(P, vec2(0.02, 0.013)), od * 0.05 + uT * 0.12)) * 0.6 + 0.4 * an(P * 0.11 + uT * 0.2)) : 0.0;
  fo = max(fo, 0.6 * (1.0 - smoothstep(0.03, 0.16, Dp + 0.05 * sin(uT * 0.8 + an(P * 0.05) * 9.0))));
  c = mix(c, vec3(0.8) * (uAmb + (0.06 + 0.74 * smoothstep(0.0, 0.45, uSunV.z)) * uSunL + uMoonL), fo * 0.85);
`;
// Shared by the land and the things on it: the looks into a pixel, and their sum as the screen shows it
const NS_ATOLL_PIXEL = `uniform int uLite;   // 1: a slow graphics card, fewer looks (_nsWaterPace)
ivec2 looks(vec2 at, out vec2 p0, out float px) {   // at: the pixel's middle; 2 x 3 looks at most
  p0 = vec2(at.x, uH - at.y) * uPx; px = uKInv * uPx; int nx = px > 4e-4 ? 2 : 1, ny = px > 1.2e-3 ? 3 : px > 4e-4 ? 2 : 1; if (uLite == 1) { nx = 1; ny = min(ny, 2); }
#ifdef THINGS
  if (uFine > 0) { vec2 s = vec2(p0.x - uAt.x, uAt.y - p0.y) * uKInv; float th = length(s); vec3 d = normalize((th > 1e-6 ? sin(th) / th : 1.0) * (s.x * uRt + s.y * uUp) + cos(th) * uFw);
    if (px < 1.5e-3 && dot(d, normalize(vec3(uFine == 2 ? mix(TS, TC, 0.5) : mix(OS, OC, 0.5), -1.9))) > (uFine == 2 ? 0.9986 : 0.99985)) { nx = max(nx, 2); ny = max(ny, px < 2e-4 ? 2 : 3); } }   // finer about the telescope
#endif
  return ivec2(nx, ny);
}
vec4 shown(vec4 sum, ivec2 n) {
  if (sum.a <= 0.0) return vec4(0.0);
  vec3 c = sum.rgb / sum.a; float al = sum.a / float(n.x * n.y);
  c = c / (1.0 + 0.18 * max(max(c.r, c.g), c.b));
  return vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)) * al, al);
}`;
// The islets: a ray through the ring's band against the canopy; drawn over the sky, the Sun and the stars
// The land's own program is things 2, the couple's constants; 1 the telescope and the chair, for _nsObjFS and
// _nsShdFS. uFine: 2 in the window round the telescope, 3 round the couple (_nsAtollThings), with their
// shadow and more looks to a pixel; 0 the whole view, without. They themselves are drawn over it (_nsObjFS).
// The telescope's shadow is worked out before, a texel for each look (_nsShdFS), and only read here, as
// with it inside Windows took many seconds more over this program.
const _nsLandFS = (things) => { const f = _nsWaterFS(true).replace('es', 'es' + (things ? '\n#define THINGS' : '') + (things === 2 ? '\n#define PEOPLE' : '')); return f.slice(0, f.indexOf('// the glitter of a light from L')) + `
${NS_RING_SPAN}uniform sampler2D tRing, tRise;
vec2 ringAt(vec2 er, float v) { return vec2(atan(er.x, er.y) / (2.0 * PI), (clamp(v, 0.0, 1.0) * ${NS_RING_H - 1}.0 + 0.5) / ${NS_RING_H}.0); }
vec4 ringT(vec2 P) {   // as isleT: inland, the canopy's top, the canopy
  float t = length(P); vec2 er = P / t, s = ringSpan(er), m = textureLod(tRing, ringAt(er, (t - s.x) / (s.y - s.x)), 0.0).rg; return vec4(m.x, sand(m.x) + m.y, m.y, 0.0);
}
float marchN(vec2 er, float sp, float ta, float tb) {
  float t = ta, dt = (tb - ta) / 120.0, z; bool hit = false;
  for (int i = uZ; i < 120; i++, t += dt) { z = uEye + t * sp; if (z > 9.0 && sp > 0.0) break; bool end = z < 0.0; if (end) { dt -= t + uEye / sp; t = -uEye / sp; z = 0.0; } vec4 m = isleT(er * t); if (m.x > 0.0 && z < m.y) { hit = true; break; } if (end) break; }
  if (!hit) return -1.0;
  float a = t - dt, e = t;
  for (int i = 0; i < 7; i++) { float m = 0.5 * (a + e); vec4 k = isleT(er * m); if (k.x > 0.0 && uEye + m * sp < k.y) e = m; else a = m; }
  return e;
}
float ringHit(vec2 er, float sp) {   // where the ray meets the ring, -1: nowhere
  vec2 at = ringAt(er, 0.0), s = ringSpan(er); float a = 0.0, e = 1.0;
  if (sp >= textureLod(tRise, ringAt(er, 1.0), 0.0).r) return -1.0;
  for (int i = uZ; i < 12; i++) { float m = 0.5 * (a + e); if (textureLod(tRise, vec2(at.x, (m * ${NS_RING_H - 1}.0 + 0.5) / ${NS_RING_H}.0), 0.0).r > sp) e = m; else a = m; }
  float t = mix(s.x, s.y, e); return uEye + t * sp - drop(t) < -0.02 ? -1.0 : t;   // in the water before it
}
#ifdef THINGS
uniform int uFine; uniform ivec2 uWin; uniform sampler2D tShd; ivec2 gSub;   // the window's corner; the look within its pixel
const vec2 TS = vec2(6.4, 49.0), TC = vec2(4.7, 48.4);   // the telescope, the chair
// at the tip of the sand, in their real size: a refractor on an equatorial mount set to the latitude, and a wooden beach chair
uniform vec3 uScA, uScD, uScT, uScE;   // the mount's polar and declination axes, the tube, its eyepiece
#ifdef PEOPLE
const vec2 OS = vec2(58.74, 120.44), OC = OS, CF = vec2(0.4384, 0.8988);   // a couple on the farther spit, at azimuth 26; CF: the way we look at them
const vec2 PF = vec2(0.96593, 0.25882);   // the way they look: azimuth 75
uniform vec2 uVD;   // the way their picture is taken; for the shadow the Sun's azimuth
// The fire beside them at night (render-nightsky-bonfire.js): uBon its light, FP its middle.
// What falls on a face n at p; soft, as the flames are as large as they are near
uniform vec3 uBon; const vec3 FP = vec3(59.786, 118.706, 0.78);
vec3 fireL(vec3 p, vec3 n, float soft) { vec3 v = FP - p; float d2 = dot(v, v); return uBon * max(dot(n, v) / sqrt(d2) + soft, 0.0) / (1.0 + soft) / (d2 + 0.9); }
// how much of it gets to the sand at p past the two
float fireSh(vec2 p) {
  vec2 d = FP.xy - p, e = vec2(PF.y, -PF.x); float l = length(d), s = 1.0; d /= max(l, 1e-3);
  for (int i = uZ; i < 2; i++) { vec2 c = OS + (i == 0 ? -0.37 * e - 0.12 * PF : 0.345 * e + 0.12 * PF) - p; float k = dot(c, d); if (k > 0.0 && k < l) { float w = 0.05 + 0.10 * k; s *= 1.0 - 0.8 * (1.0 - smoothstep(0.17 - w, 0.17 + w, abs(c.x * d.y - c.y * d.x))); } }
  return s;
}
const float TA = 132.0, TB = 136.5;
#else
const vec2 OS = TS, OC = TC, CF = vec2(-0.9, -0.436);   // where they stand, where the chair looks
const float TA = 46.8, TB = 51.0;
#endif
float bx(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float cp(vec3 p, vec3 a, vec3 b, float r) { vec3 d = b - a; p -= a; return length(p - d * clamp(dot(p, d) / dot(d, d), 0.0, 1.0)) - r; }
float cy(vec3 p, vec3 a, vec3 b, float r) { vec3 d = b - a; float l = length(d); d /= l; p -= a; float h = dot(p, d); vec2 q = vec2(length(p - d * h) - r, abs(h - 0.5 * l) - 0.5 * l); return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)); }
vec2 mn(vec2 a, float d, float m) { return d < a.x ? vec2(d, m) : a; }
vec2 scope(vec3 p) {   // (distance, 1 white, 2 black, 3 steel)
  vec2 h = vec2(1e3, 0.0); vec3 C = vec3(0.0, 0.0, 1.10), J = C + uScA * 0.24, T = J + uScD * 0.225, e = uScE;
  for (int i = 0; i < 3; i++) { float a = 0.4 + 2.0944 * float(i); vec2 f = vec2(cos(a), sin(a)); h = mn(h, cp(p, vec3(f * 0.06, 0.93), vec3(f * 0.50, 0.0), 0.021), 3.0); }
  h = mn(h, cy(p, vec3(0, 0, 0.47), vec3(0, 0, 0.485), 0.19), 2.0);
  h = mn(h, cy(p, vec3(0, 0, 0.90), vec3(0, 0, 1.05), 0.06), 2.0);
  h = mn(h, cy(p, C - uScA * 0.12, C + uScA * 0.205, 0.052), 1.0);
  h = mn(h, cy(p, J - uScD * 0.10, J + uScD * 0.13, 0.044), 1.0);
  h = mn(h, cp(p, J - uScD * 0.10, J - uScD * 0.46, 0.010), 3.0);
  h = mn(h, cy(p, J - uScD * 0.29, J - uScD * 0.35, 0.062), 2.0); h = mn(h, cy(p, J - uScD * 0.37, J - uScD * 0.43, 0.062), 2.0);
  h = mn(h, cy(p, T - uScT * 0.15 - uScD * 0.075, T + uScT * 0.15 - uScD * 0.075, 0.018), 2.0);
  h = mn(h, cy(p, T - uScT * 0.42, T + uScT * 0.36, 0.055), 1.0);
  h = mn(h, cy(p, T + uScT * 0.33, T + uScT * 0.56, 0.068), dot(p - T, uScT) > 0.552 && length(p - T - uScT * dot(p - T, uScT)) < 0.058 ? (uSunV.z > 0.0 && dot(uSunV, uScT) > 0.9990 ? 6.0 : 2.0) : 1.0);   // on the Sun with a filter before the lens
  h = mn(h, cy(p, T - uScT * 0.13, T - uScT * 0.10, 0.066), 2.0); h = mn(h, cy(p, T + uScT * 0.10, T + uScT * 0.13, 0.066), 2.0);
  h = mn(h, cy(p, T - uScT * 0.42, T - uScT * 0.56, 0.032), 2.0);
  h = mn(h, cy(p, T - uScT * 0.58 - e * 0.02, T - uScT * 0.58 + e * 0.10, 0.021), 2.0);
  h = mn(h, cy(p, T - uScT * 0.34 + e * 0.095, T - uScT * 0.14 + e * 0.095, 0.017), 2.0);
  return h;
}
float rail(vec3 m, float x, vec2 a, vec2 b) { vec2 d = b - a, q = m.yz - a; float l = length(d); d /= l; return bx(vec3(m.x - x, dot(q, d) - 0.5 * l, dot(q, vec2(-d.y, d.x))), vec3(0.012, 0.5 * l + 0.012, 0.022)) - 0.003; }
vec2 chair(vec3 p) {   // a deck chair: x across, y forward, z up; two crossed frames and a prop, the canvas hung loosely between them (4 wood, 5 canvas)
  vec3 m = vec3(abs(p.x), p.yz); const vec2 T = vec2(-0.56, 0.96), F = vec2(0.44, 0.02), G = vec2(0.50, 0.43), B = vec2(-0.54, 0.02);
  float h = min(rail(m, 0.300, F, T), rail(m, 0.268, B, G));
  h = min(h, rail(m, 0.330, vec2(-0.21, 0.63), vec2(-0.50, 0.05)));
  h = min(h, bx(vec3(p.x, p.yz - T), vec3(0.30, 0.013, 0.013)) - 0.004); h = min(h, bx(vec3(p.x, p.yz - G), vec3(0.27, 0.013, 0.013)) - 0.004);
  h = min(h, bx(vec3(p.x, p.yz - mix(F, T, 0.07)), vec3(0.30, 0.010, 0.016))); h = min(h, bx(vec3(p.x, p.yz - mix(B, G, 0.05)), vec3(0.33, 0.010, 0.016)));
  h = min(h, bx(vec3(m.x - 0.32, p.yz - vec2(-0.21, 0.63)), vec3(0.030, 0.008, 0.008)));   // the prop turns on a bolt at each side, nothing across the back
  float k = m.x / 0.235; vec2 q = p.yz + vec2(0.0, 0.022 * (1.0 - min(k * k, 1.0)) * smoothstep(1.0, 0.5, p.z)), a = T; float c = 1e3;   // the canvas also gives a little in its middle
  for (int i = 1; i <= 10; i++) { float s = float(i) / 10.0; vec2 b = mix(mix(T, vec2(-0.10, -0.20), s), mix(vec2(-0.10, -0.20), G, s), s), d = b - a, w = q - a; c = min(c, length(w - d * clamp(dot(w, d) / dot(d, d), 0.0, 1.0))); a = b; }
  vec2 e = vec2(c - 0.003, m.x - 0.235);
  return mn(vec2(h, 4.0), 0.92 * (min(max(e.x, e.y), 0.0) + length(max(e, 0.0))), 5.0);
}
#ifdef PEOPLE
float cn(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 d = b - a; p -= a; float h = clamp(dot(p, d) / dot(d, d), 0.0, 1.0); return length(p - d * h) - mix(ra, rb, h); }
float sm(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float el3(vec3 p, vec3 c, vec3 e) { p -= c; float k = length(p / e); return k < 1e-3 ? -min(e.x, min(e.y, e.z)) : k * (k - 1.0) / length(p / (e * e)); }
// x to the right, y the way they look, z up, the feet a little under the sand
// 10 his skin, 11 her skin, 12 blue shirt, 13 black top, 14 navy shorts, 15 her swim bottoms, 16 hair, 17 black gear, 18 lenses, 19 stubble, 20 grey metal, 21 red ring
float fold(vec2 q) { return an(q) - 0.5 + 0.5 * (an(q * 2.3 + 7.0) - 0.5); }
float fing(vec3 p, vec3 a, vec3 b, float r, float s) { float d = 1e3; for (int i = 0; i < 4; i++) { vec3 o = vec3(0.0, s * float(i), 0.0); d = min(d, cp(p, a + o, b + o, r)); } return d; }
float arm(vec3 p, vec3 S, vec3 E, vec3 W, float k) {   // upper arm, forearm with its muscle, the elbow
  float d = sm(cn(p, S, E, 0.050 * k, 0.040 * k), cn(p, E, W, 0.040 * k, 0.026 * k), 0.02);
  d = sm(d, el3(p, mix(S, E, 0.55) + vec3(0.0, -0.010, 0.0), vec3(0.046, 0.052, 0.10) * k), 0.03);
  return sm(d, el3(p, mix(E, W, 0.27), vec3(0.043, 0.046, 0.088) * k), 0.03);
}
float leg(vec3 m, float x, float zk, float k) {   // below the hip: thigh, the hollow of the knee, the two heads of the calf, tendon, heel
  float d = cn(m, vec3(0.9 * x, 0.0, zk + 0.38), vec3(x, 0.012, zk), 0.086 * k, 0.054 * k);
  d = sm(d, cn(m, vec3(x, 0.0, zk), vec3(x + 0.004, -0.012, 0.09), 0.052 * k, 0.030 * k), 0.03);
  d = sm(d, el3(m, vec3(x - 0.018, -0.026, zk - 0.13), vec3(0.036, 0.044, 0.105) * k), 0.025);
  d = sm(d, el3(m, vec3(x + 0.017, -0.024, zk - 0.115), vec3(0.034, 0.042, 0.095) * k), 0.025);
  d = sm(d, cp(m, vec3(x + 0.003, -0.036, 0.20), vec3(x + 0.004, -0.050, 0.05), 0.011 * k), 0.025);
  d = sm(d, el3(m, vec3(x + 0.004, -0.044, 0.040), vec3(0.033, 0.038, 0.042) * k), 0.02);
  d = sm(d, el3(m, vec3(x + 0.034 * k, -0.004, 0.085), vec3(0.012)), 0.02);
  return sm(d, cn(m, vec3(x + 0.004, -0.02, 0.045), vec3(x + 0.024, 0.15, 0.012), 0.036 * k, 0.030 * k), 0.02);
}
float shades(vec3 m, vec3 c) {   // sunglasses
  float d = el3(m, c, vec3(0.029, 0.012, 0.022)); d = min(d, cp(m, vec3(0.0, c.y + 0.012, c.z + 0.010), c + vec3(-0.02, 0.006, 0.010), 0.0035));
  return min(d, cp(m, c + vec3(0.026, -0.004, 0.010), vec3(0.079, 0.020, c.z + 0.008), 0.0035));
}
vec2 man(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz), q = vec3(p.x, p.y * 1.45, p.z); vec2 h;
  vec3 HL = vec3(-0.312, 0.05, 0.835), HR = vec3(0.350, 0.14, 0.822);
  float d = max(leg(m, 0.116, 0.50, 1.04), p.z - 0.80), bk = smoothstep(0.02, -0.06, p.y);
  d = min(d, sm(cn(p, vec3(0.0, 0.0, 1.44), vec3(0.0, 0.015, 1.64), 0.064, 0.057), cn(m, vec3(0.02, -0.015, 1.52), vec3(0.11, -0.005, 1.455), 0.040, 0.030), 0.04));
  d = min(d, arm(p, vec3(-0.215, 0.0, 1.40), vec3(-0.282, -0.032, 1.125), HL + vec3(0.0, -0.01, 0.065), 1.05));
  d = min(d, arm(p, vec3(0.215, 0.0, 1.40), vec3(0.285, -0.032, 1.125), HR + vec3(-0.012, -0.01, 0.060), 1.05));
  d = min(d, sm(el3(p, HL, vec3(0.022, 0.040, 0.048)), fing(p, HL + vec3(-0.004, -0.028, -0.025), HL + vec3(0.016, -0.024, -0.072), 0.0092, 0.0185), 0.012));
  d = min(d, sm(el3(p, HR, vec3(0.021, 0.040, 0.046)), fing(p, HR + vec3(0.006, -0.030, -0.018), HR + vec3(0.050, -0.026, -0.042), 0.0090, 0.0190), 0.010));
  h = vec2(d, 10.0);
  float hd = sm(el3(p, vec3(0.0, 0.012, 1.725), vec3(0.076, 0.094, 0.103)), el3(p, vec3(0.0, 0.035, 1.665), vec3(0.064, 0.072, 0.072)), 0.03);
  hd = sm(hd, cn(p, vec3(0.0, 0.100, 1.722), vec3(0.0, 0.122, 1.684), 0.009, 0.013), 0.022); hd = sm(hd, el3(p, vec3(0.0, 0.082, 1.612), vec3(0.028, 0.026, 0.022)), 0.03); hd = sm(hd, cp(p, vec3(-0.032, 0.092, 1.737), vec3(0.032, 0.092, 1.737), 0.009), 0.02);   // nose, chin, brow
  hd += 0.0022 * bk * (exp(-pow((p.z - 1.648) / 0.006, 2.0)) + exp(-pow((p.z - 1.622) / 0.006, 2.0)));   // the folds of the nape
  float ear = max(el3(m, vec3(0.081, 0.006, 1.700), vec3(0.013, 0.021, 0.034)), -el3(m, vec3(0.092, -0.002, 1.702), vec3(0.008, 0.012, 0.022)));
  h = mn(h, hd, 19.0); h = mn(h, ear, 10.0); h = mn(h, shades(m, vec3(0.034, 0.102, 1.712)), 17.0);
  float s = cn(q, vec3(0.0, 0.0, 0.94), vec3(0.0, 0.0, 1.31), 0.182, 0.196) * 0.75;
  s = sm(s, cn(p, vec3(-0.160, 0.0, 1.420), vec3(0.160, 0.0, 1.420), 0.064, 0.064), 0.10);
  s = sm(s, el3(m, vec3(0.085, -0.092, 1.315), vec3(0.062, 0.040, 0.095)), 0.05); s = sm(s, el3(m, vec3(0.080, 0.098, 1.305), vec3(0.075, 0.038, 0.065)), 0.05);
  s = sm(s, max(cn(m, vec3(0.205, -0.004, 1.392), vec3(0.274, -0.030, 1.17), 0.073, 0.078), 1.205 - p.z + 0.35 * (m.x - 0.26)), 0.03);
  s += 0.007 * bk * exp(-pow(p.x / 0.022, 2.0)) * smoothstep(1.0, 1.15, p.z);   // the spine
  s += 0.013 * fold(vec2(p.x * 5.0 + 1.3 * m.x * 6.0, p.z * 9.0 + m.x * 14.0)) * smoothstep(1.35, 1.02, p.z) + 0.006 * fold(p.xz * vec2(16.0, 7.0) + 3.0);
  s = max(s, 0.880 - p.z + 0.003 * sin(p.x * 17.0)); s = max(s, -(length(vec2(p.x, p.y * 1.1) - vec2(0.0, 0.012)) - 0.066 + 0.35 * (1.50 - p.z)));
  h = mn(h, s, 12.0);
  float b = min(cn(m, vec3(0.090, 0.0, 0.88), vec3(0.120, 0.008, 0.55), 0.108, 0.100), cn(q, vec3(0.0, 0.0, 0.86), vec3(0.0, 0.0, 0.95), 0.172, 0.158) * 0.75);
  b = sm(b, el3(m, vec3(0.072, -0.060, 0.865), vec3(0.078, 0.066, 0.080)), 0.05);
  b += 0.014 * fold(vec2(p.x * 13.0, p.z * 6.0 + m.x * 9.0)) + 0.003 * exp(-pow((p.z - 0.555) / 0.004, 2.0));
  h = mn(h, max(b, max(0.535 - p.z, p.z - 0.888)), 14.0);
  h = mn(h, min(cp(m, vec3(0.004, 0.128, 0.872), vec3(0.016, 0.128, 0.800), 0.0035), 1e3), 22.0);   // the string of the shorts
  vec3 w = p - HL - vec3(0.0, -0.008, 0.062); h = mn(h, max(abs(length(w.xy) - 0.031) - 0.004, abs(w.z) - 0.007), 17.0);   // a wrist band
  vec3 g = p - HL - vec3(0.010, 0.0, -0.115);   // swimming goggles by their strap
  h = mn(h, max(abs(length(g.yz * vec2(1.7, 1.0)) - 0.062) - 0.003, abs(g.x) - 0.005) * 0.6, 17.0);
  vec3 e = vec3(g.x, abs(g.y) - 0.036, g.z + 0.066); h = mn(h, el3(e, vec3(0.0), vec3(0.019, 0.031, 0.021)), 17.0); h = mn(h, el3(e, vec3(0.0), vec3(0.022, 0.025, 0.015)), 18.0);
  return h;
}
vec2 woman(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz), q = vec3(p.x, p.y * 1.35, p.z); vec2 h;
  vec3 HL = vec3(-0.327, -0.10, 0.807), HR = vec3(0.285, 0.07, 0.84);
  float d = sm(leg(m, 0.090, 0.47, 0.935), el3(m, vec3(0.089, 0.006, 0.645), vec3(0.071, 0.073, 0.170)), 0.03), bk = smoothstep(0.02, -0.06, p.y);
  d = sm(d, cn(q, vec3(0.0, -0.004, 0.87), vec3(0.0, 0.0, 1.05), 0.162, 0.121) * 0.78, 0.05);
  d += 0.004 * bk * exp(-pow(p.x / 0.014, 2.0)) * smoothstep(0.95, 1.0, p.z);
  d = min(d, sm(cn(p, vec3(0.0, 0.0, 1.34), vec3(0.0, 0.014, 1.51), 0.044, 0.040), cn(m, vec3(0.01, -0.01, 1.40), vec3(0.08, 0.0, 1.35), 0.030, 0.026), 0.04));
  d = min(d, arm(p, vec3(-0.165, 0.0, 1.30), vec3(-0.245, -0.032, 1.055), HL + vec3(0.012, -0.01, 0.052), 0.875));
  d = min(d, arm(p, vec3(0.165, 0.0, 1.30), vec3(0.250, -0.042, 1.050), HR + vec3(-0.004, -0.02, 0.050), 0.875));
  d = min(d, sm(el3(p, HL, vec3(0.018, 0.034, 0.040)), fing(p, HL + vec3(-0.005, -0.017, -0.012), HL + vec3(-0.046, -0.014, -0.034), 0.0076, 0.0180), 0.010));
  d = min(d, sm(el3(p, HR, vec3(0.019, 0.034, 0.040)), fing(p, HR + vec3(0.004, -0.024, -0.020), HR + vec3(0.034, -0.018, -0.052), 0.0078, 0.0160), 0.010));
  h = vec2(d, abs(p.x) < 0.22 && p.z < 0.900 + 0.16 * m.x && p.z > 0.770 + 0.86 * max(m.x - 0.025, 0.0) ? 15.0 : 11.0);
  { float f = el3(p, vec3(0.0, 0.032, 1.572), vec3(0.066, 0.080, 0.100)); f = sm(f, cn(p, vec3(0.0, 0.106, 1.580), vec3(0.0, 0.122, 1.552), 0.007, 0.010), 0.018); f = sm(f, el3(p, vec3(0.0, 0.082, 1.488), vec3(0.021, 0.021, 0.018)), 0.03);
    h = mn(h, f, 11.0); h = mn(h, shades(m, vec3(0.032, 0.104, 1.577)), 17.0); } h = mn(h, el3(m, vec3(0.072, 0.012, 1.560), vec3(0.009, 0.016, 0.027)), 11.0);
  float s = cn(q, vec3(0.0, 0.0, 1.01), vec3(0.0, 0.0, 1.23), 0.130, 0.156) * 0.78;
  s = sm(s, cn(p, vec3(-0.122, 0.0, 1.318), vec3(0.122, 0.0, 1.318), 0.050, 0.050), 0.08);
  s = sm(s, el3(m, vec3(0.066, -0.076, 1.235), vec3(0.046, 0.030, 0.075)), 0.04); s = sm(s, el3(m, vec3(0.062, 0.088, 1.205), vec3(0.062, 0.050, 0.060)), 0.06);
  s = sm(s, max(cn(m, vec3(0.160, -0.003, 1.296), vec3(0.234, -0.028, 1.12), 0.061, 0.066), 1.165 - p.z + 0.35 * (m.x - 0.21)), 0.03);
  s += 0.005 * bk * exp(-pow(p.x / 0.018, 2.0)) + 0.012 * fold(vec2(p.x * 7.0 + m.x * 5.0, p.z * 13.0 + m.x * 12.0)) * smoothstep(1.32, 1.05, p.z);
  s = max(s, 1.012 - p.z); s = max(s, -(length(p.xy - vec2(0.0, 0.01)) - 0.075 + 0.6 * (1.385 - p.z)));
  h = mn(h, s, 13.0);
  h = mn(h, cp(m, vec3(0.0, -0.045, 1.418), vec3(0.052, -0.006, 1.385), 0.0045), 13.0);
  float a = atan(p.x, -p.y - 0.01), k = el3(p, vec3(0.0, 0.010, 1.592), vec3(0.077, 0.088, 0.100)) + 0.0022 * sin(a * 34.0 + p.z * 24.0) + 0.002 * sin(a * 13.0);   // combed up into a bun
  vec3 u = p - vec3(0.004, -0.028, 1.718); float bun = el3(u, vec3(0.0), vec3(0.054, 0.050, 0.044)) + 0.0045 * sin(4.0 * atan(u.x, u.z) + 95.0 * length(u.xz)) + 0.004 * fold(u.xz * 45.0);
  k = sm(k, bun, 0.012);
  k = min(k, min(cp(p, vec3(0.030, -0.052, 1.520), vec3(0.034, -0.050, 1.475), 0.0020), cp(p, vec3(-0.038, -0.046, 1.520), vec3(-0.041, -0.044, 1.485), 0.0018)));
  k = min(k, min(cp(p, vec3(0.045, -0.03, 1.74), vec3(0.064, -0.03, 1.735), 0.0016), cp(p, vec3(-0.04, -0.03, 1.745), vec3(-0.056, -0.03, 1.748), 0.0016)));
  h = mn(h, k * 0.8, 16.0);
  vec3 w = p - HL - vec3(0.010, -0.008, 0.050); h = mn(h, max(abs(length(w.xy) - 0.024) - 0.003, abs(w.z) - 0.005), 17.0);
  vec3 c = p - HR - vec3(0.035, 0.02, -0.075); c.xy = vec2(0.5 * c.x - 0.866 * c.y, 0.866 * c.x + 0.5 * c.y); c /= 0.84; vec3 c0 = c; c.yz = vec2(0.866 * c.y - 0.5 * c.z, 0.5 * c.y + 0.866 * c.z);   // a large camera with a tele lens, held by its grip
  float cb = length(c - vec3(0.0, 0.08, 0.0)) - 0.24;
  if (cb > 0.05) h = mn(h, cb * 0.84, 17.0); else {
    h.x /= 0.84;
    h = mn(h, bx(c, vec3(0.066, 0.028, 0.046)) - 0.008, 17.0); h = mn(h, bx(c - vec3(-0.056, 0.022, -0.004), vec3(0.012, 0.022, 0.040)) - 0.008, 17.0);
    h = mn(h, bx(c - vec3(0.0, 0.004, 0.064), vec3(0.022, 0.026, 0.014)) - 0.006, 17.0); h = mn(h, cy(c, vec3(0.045, 0.0, 0.050), vec3(0.045, 0.0, 0.066), 0.012), 20.0);
    h = mn(h, bx(c - vec3(0.0, -0.036, -0.004), vec3(0.036, 0.002, 0.026)), 18.0);
    h = mn(h, cy(c, vec3(0.0, 0.03, 0.0), vec3(0.0, 0.165, 0.0), 0.038) + 0.0015 * smoothstep(0.0, 0.6, sin(c.y * 420.0)) * step(0.09, c.y) * step(c.y, 0.140), 17.0);
    h = mn(h, cy(c, vec3(0.0, 0.055, 0.0), vec3(0.0, 0.068, 0.0), 0.040), 20.0); h = mn(h, cy(c, vec3(0.0, 0.152, 0.0), vec3(0.0, 0.157, 0.0), 0.0395), 21.0);
    h = mn(h, max(cy(c, vec3(0.0, 0.162, 0.0), vec3(0.0, 0.205, 0.0), 0.047), 0.044 - length(c.xz) - 10.0 * step(c.y, 0.180)), 17.0);
    vec3 st = c0 - vec3(0.0, -0.01, -0.085); h = mn(h, max(abs(length(st.xz * vec2(1.0, 0.8)) - 0.068) - 0.003, abs(st.y) - 0.008) * 0.8, 17.0);   // its strap
    h.x *= 0.84;
  }
  return h;
}
vec2 things(vec3 p, vec2 g) {
  vec3 b = p - vec3(OS, g.x - 0.03); b = vec3(dot(b.xy, vec2(PF.y, -PF.x)), dot(b.xy, PF), b.z);
  float db = length(b - vec3(0, 0, 0.9)) - 1.15; if (db > 0.25) return vec2(db, 10.0);
  float dm = length(b.xy + vec2(0.36, 0.12)) - 0.43, dw = length(b.xy - vec2(0.42, 0.18)) - 0.56;
  vec2 h = dm > 0.08 ? vec2(dm, 10.0) : man(b + vec3(0.37, 0.12, 0)), w = dw > 0.08 ? vec2(dw, 11.0) : woman(b - vec3(0.345, 0.12, 0))   /* a step ahead */; h = mn(h, w.x, w.y); return vec2(h.x * 0.8, h.y);
}
vec3 pplCol(float m, vec3 p, vec2 g) {
  vec3 b = vec3(dot(p.xy - OS, vec2(PF.y, -PF.x)), dot(p.xy - OS, PF), p.z - g.x + 0.03), a = b + vec3(0.37, 0.12, 0), w = b - vec3(0.345, 0.12, 0);
  if (m > 21.5) return vec3(0.75); if (m > 20.5) return vec3(0.45, 0.02, 0.02); if (m > 19.5) return vec3(0.20);
  if (m > 18.5) return mix(vec3(0.72, 0.46, 0.34), vec3(0.42, 0.29, 0.23), (0.45 + 0.25 * an(a.xz * 260.0)) * smoothstep(1.785, 1.735, a.z) * smoothstep(1.615, 1.645, a.z) * smoothstep(0.045, 0.015, a.y))
    * (1.0 - vec3(0.10, 0.22, 0.24) * smoothstep(1.665, 1.645, a.z) * step(0.02, a.y)) * (1.0 - vec3(0.25, 0.55, 0.5) * smoothstep(0.024, 0.018, abs(a.x)) * smoothstep(0.007, 0.004, abs(a.z - 1.648)) * step(0.05, a.y));
  if (m > 17.5) return vec3(0.04, 0.14, 0.22); if (m > 16.5) return vec3(0.018);
  if (m > 15.5) { float s = an(vec2(atan(w.x, -w.y - 0.01) * 26.0 + w.z * 14.0, w.z * 9.0)); return mix(vec3(0.075, 0.035, 0.016), vec3(0.33, 0.18, 0.085), s * s); }
  if (m > 14.5) { float e = w.z - 0.770 - 0.86 * max(abs(w.x) - 0.025, 0.0); return vec3(0.62, 0.022, 0.030) * (0.72 + 0.28 * smoothstep(0.004, 0.009, min(e, 0.900 + 0.16 * abs(w.x) - w.z))); }
  if (m > 13.5) { float k = max(abs(abs(a.x) - 0.100) - 0.045, abs(a.z - 0.775) - 0.050); return vec3(0.016, 0.024, 0.075) * (1.0 - 0.45 * exp(-pow(k / 0.0025, 2.0)) - 0.4 * exp(-pow(a.x / 0.003, 2.0)) - 0.4 * exp(-pow((a.z - 0.560) / 0.003, 2.0))) + vec3(0.10) * smoothstep(0.009, 0.006, abs(a.y - 0.004)) * step(0.15, abs(a.x)); }
  if (m > 12.5) return vec3(0.022, 0.018, 0.022) * (1.0 + 0.6 * smoothstep(0.004, 0.0, abs(w.z - 1.030)));
  if (m > 11.5) return vec3(0.018, 0.17, 0.52) * (0.94 + 0.12 * an(a.xz * 220.0)) * (1.0 - 0.3 * smoothstep(0.004, 0.0, abs(a.z - 0.905)) - 0.25 * smoothstep(0.016, 0.012, length(a.xy * vec2(1.0, 1.1) - vec2(0.0, 0.012)) - 0.062) * step(1.44, a.z));
  // skin, a little redder at the elbows and heels, with tattoos on their arms
  vec3 c = m > 10.5 ? vec3(0.74, 0.47, 0.34) : vec3(0.70, 0.44, 0.31), q = m > 10.5 ? w : a; float ink;
  if (m > 10.5) c *= 1.0 - vec3(0.10, 0.62, 0.55) * smoothstep(0.022, 0.017, abs(q.x)) * smoothstep(0.008, 0.005, abs(q.z - 1.522)) * step(0.06, q.y);   // lips
  c = mix(c, c * vec3(1.02, 0.84, 0.80), exp(-pow((q.z - (m > 10.5 ? 1.05 : 1.12)) / 0.03, 2.0)) * step(0.2, abs(q.x)) + smoothstep(0.10, 0.03, q.z));
  ink = m > 10.5 ? step(q.x, -0.19) * smoothstep(1.075, 1.095, q.z) * smoothstep(1.175, 1.155, q.z) + step(0.2, q.x) * smoothstep(0.91, 0.925, q.z) * smoothstep(0.985, 0.97, q.z) : step(0.2, q.x) * smoothstep(1.03, 1.05, q.z) * smoothstep(1.175, 1.155, q.z) + step(q.x, -0.2) * smoothstep(1.06, 1.07, q.z) * smoothstep(1.12, 1.11, q.z);
  return mix(c, vec3(0.13, 0.12, 0.13), 0.75 * ink * smoothstep(0.42, 0.58, an(q.xz * 75.0 + q.y * 60.0)));
}
#else
vec2 things(vec3 p, vec2 g) {   // g: the ground under the two
  vec2 h = vec2(1e3, 0.0); vec3 a = p - vec3(OS, g.x), b = p - vec3(OC, g.y);
  float da = length(a - vec3(0, 0, 0.9)) - 1.15, db = length(b - vec3(0, 0, 0.5)) - 0.9;
  h = da > 0.25 ? vec2(da, 0.0) : scope(a);
  vec2 c = db > 0.25 ? vec2(db, 4.0) : chair(vec3(dot(b.xy, vec2(-CF.y, CF.x)), dot(b.xy, CF), b.z)); return mn(h, c.x, c.y);
}
#endif
vec2 thingsG() { return vec2(isleT(OS).y, isleT(OC).y) - 0.02; }
#ifdef PEOPLE
// The couple is drawn once, large (_nsPplFS), into tPpl: left the colour and the cover, right the normal and the shade between
// the parts; here only shrunk and lit. The picture stands at OS across our look; tPplS is
// their outline as the Sun sees it, for the shadow.
uniform sampler2D tPpl, tPplS;
vec4 pplTx(sampler2D T, vec2 q, float lod, float half_) { vec2 u = vec2((q.x + 1.05) / 2.1, q.y / 2.1); return min(u.x, u.y) < 0.004 || max(u.x, u.y) > 0.996 ? vec4(0.0) : textureLod(T, vec2(0.5 * (u.x + half_), u.y), min(lod, 6.0)); }
float thingsSh(vec3 p, vec3 l, vec2 g) {
  vec2 R = vec2(uVD.y, -uVD.x), a = vec2(dot(p.xy - OS, R), dot(p.xy - OS, uVD)); float z = p.z - g.x + 0.03, ly = dot(l.xy, uVD), s = 0.0; ly = (ly < 0.0 ? -1.0 : 1.0) * max(abs(ly), 0.10);
  for (int i = -1; i < 2; i++) { float k = (0.07 * float(i) - a.y) / ly; if (k > 0.0) s = max(s, pplTx(tPplS, vec2(a.x + k * dot(l.xy, R), z + k * l.z), log2(1.0 + k * 2.2), 0.0).a); }
  return 1.0 - s;
}
vec4 ppl(vec2 er, float sp, float px, out float t) {
  vec2 R = vec2(CF.y, -CF.x), g = thingsG(); t = dot(OS, CF) / dot(er, CF); vec2 q = vec2(dot(er * t - OS, R), uEye + t * sp - g.x + 0.03);
  float lod = max(0.0, log2(px * TA * 0.5 * float(textureSize(tPpl, 0).y) / 2.1)); vec4 A = pplTx(tPpl, q, lod, 0.0); if (A.a < 0.004) return vec4(0.0);
  vec4 N = pplTx(tPpl, q, lod, 1.0) / A.a; vec3 c = A.rgb / A.a, n = normalize(N.xyz * 2.0 - 1.0), dn = normalize(vec3(er, sp)); c *= c; float ao = N.w, day = smoothstep(-0.02, 0.03, uSunV.z);
  vec3 am = uAmb * (0.62 + 0.38 * n.z) + vec3(0.40, 0.34, 0.24) * (uSunL * max(uSunV.z, 0.0) * 0.9 + 0.35 * uAmb + 0.3 * uMoonL) * (0.62 - 0.38 * n.z);
  float rim = pow(1.0 - max(-dot(n, dn), 0.0), 2.5) * max(dot(dn, uSunV), 0.0) * day;   // the light round their edges against the sun
  return vec4(c * (am * ao + uSunL * (max(dot(n, uSunV), 0.0) * day * mix(1.0, ao, 0.5) + 0.35 * rim) + uMoonL * max(dot(n, uMoonV), 0.0) + fireL(vec3(er * t, uEye + t * sp), n, 0.35) * mix(1.0, ao, 0.6)), A.a);
}
#else
float thingsSh(vec3 p, vec3 l, vec2 g) { return 1.0; }   // landCol asks for it only for the couple; theirs is toolSh (_nsShdFS)
vec4 thingsHit(vec2 er, float sp, float px) {   // colour, distance (0: none)
  float t = TA, eps = max(0.0015, 0.32 * px * TA); vec2 g = thingsG(), h;
  vec3 dn = normalize(vec3(er, sp)), A = vec3(OS, g.x + 0.9 - uEye), B = vec3(OC, g.y + 0.5 - uEye);
  if (length(cross(dn, A)) > 1.2 && length(cross(dn, B)) > 0.95) return vec4(0.0);
  // along the ray to them, then the normal by four looks round the point: one loop for one call of things
  vec3 p, n = vec3(0.0); float ep = max(0.003, eps * 0.7); int k = -1;
  for (int i = uZ; i < 74; i++) {
    vec3 e = 0.5773 * (2.0 * vec3(((k + 3) >> 1) & 1, (k >> 1) & 1, k & 1) - 1.0), q = k < 0 ? vec3(er * t, uEye + t * sp) : p + e * ep; vec2 v = things(q, g);
    if (k < 0) { h = v; if (v.x < eps) { p = q; k = 0; } else { t += v.x * 0.9; if (t > TB || i > 69) return vec4(0.0); } }
    else { n += e * v.x; if (++k > 3) break; }
  }
  if (k < 4) return vec4(0.0);
  n = normalize(n);
  vec2 cq = p.xy - OC; float gr = an(vec2(dot(cq, vec2(-CF.y, CF.x)) * 60.0, (p.z - g.y) * 5.0 + dot(cq, CF) * 4.0));
  float sx = dot(cq, vec2(-CF.y, CF.x)), st = smoothstep(-0.12, 0.12, abs(fract(sx / 0.094) - 0.5) - 0.25);
  vec3 c = h.y > 5.5 ? vec3(0.72, 0.70, 0.62) : h.y > 4.5 ? mix(vec3(0.80, 0.74, 0.62), vec3(0.07, 0.20, 0.34), st) : h.y > 3.5 ? mix(vec3(0.30, 0.17, 0.08), vec3(0.52, 0.33, 0.17), gr) : h.y > 2.5 ? vec3(0.34, 0.35, 0.37) : h.y > 1.5 ? vec3(0.025) : vec3(0.80, 0.80, 0.78);
  float day = smoothstep(-0.02, 0.03, uSunV.z), dl = max(dot(n, uSunV), 0.0) * day;
  float gl = h.y > 3.5 ? 0.0 : 0.25 * pow(max(dot(reflect(vec3(er, sp), n), uSunV), 0.0), 40.0) * day;
  return vec4(c * (uAmb * (0.62 + 0.38 * n.z) + vec3(0.40, 0.34, 0.24) * (uSunL * max(uSunV.z, 0.0) * 0.9 + 0.35 * uAmb + 0.3 * uMoonL) * (0.62 - 0.38 * n.z) + uSunL * dl + uMoonL * max(dot(n, uMoonV), 0.0) + (h.y > 4.5 && h.y < 5.5 ? 0.22 * max(-dot(n, uSunV), 0.0) * day * uSunL : vec3(0.0))) + gl * uSunL, t);   // the sun glows through the canvas
}
#endif
#endif
vec3 landCol(vec2 er, float sp, float t, float px) {
  float z = uEye + t * sp - drop(t); vec2 P = er * t; bool nr = t < 370.0;
  vec4 m0 = nr ? isleT(P) : ringT(P); float q = m0.x, gd = sand(q), tr = m0.z, ep = max(nr ? 0.17 : 0.9, t * px * 0.7), h0 = gd + tr;
  float hx, hy; if (nr) { hx = isleT(P + vec2(ep, 0)).y; hy = isleT(P + vec2(0, ep)).y; } else { hx = ringT(P + vec2(ep, 0)).y; hy = ringT(P + vec2(0, ep)).y; }
  vec3 n = normalize(vec3(h0 - hx, h0 - hy, ep * 1.2));
  float veg = smoothstep(0.12, 0.5, tr), up = clamp((z - gd) / max(tr, 0.6), 0.0, 1.0), sx = dot(P, vec2(er.y, -er.x)), fine = exp(-t * px * 5.0);
  float hue = 0.45 * an(P * 0.06 + 2.0) + 0.3 * an(P * 0.6 + z * 0.9) + 0.25 * mix(0.5, an(vec2(sx * 5.0, z * 5.0)), fine);
  vec3 s = vec3(0.96, 0.83, 0.61) * (0.93 + 0.10 * an(P * 0.4) + 0.10 * (an(P * vec2(3.0, 7.0)) - 0.5) * fine);
  s *= mix(0.62, 1.0, smoothstep(0.04, 0.26, gd + 0.05 * sin(an(P * 0.05) * 9.0)));   // wet by the last waves; it stands still, as the land is kept as a picture (_nsAtollDraw)
  s = mix(s, vec3(0.17, 0.12, 0.07), 0.55 * smoothstep(0.52, 0.72, an(P * 1.6)) * exp(-pow((q - 7.5 - 2.5 * an(P * 0.12)) / 0.6, 2.0)));   // weed along the tide line
  s *= mix(1.0, 0.55 + 0.45 * smoothstep(0.35, 0.6, an(P * 0.55 + 40.0)), smoothstep(7.0, 12.0, q));   // the trees' shade
  vec3 g = mix(vec3(0.028, 0.058, 0.016), vec3(0.125, 0.165, 0.045), hue);
  float sh = mix(1.0, mix(0.25, 1.0, smoothstep(0.0, 0.8, up)) * (0.6 + 0.8 * (0.6 * an(vec2(sx * 0.45, z * 0.7)) + 0.4 * an(vec2(sx * 1.3, z * 1.9 + 5.0)))) * mix(1.0, 0.55 + 0.9 * an(vec2(sx * 3.4 + 0.6 * sin(z * 3.0), z * 3.6)), 0.8 * fine), veg);
  float dl = max(dot(n, uSunV), 0.0) * smoothstep(-0.02, 0.03, uSunV.z) + 0.25 * veg * max(dot(er, uSunV.xy), 0.0) * smoothstep(0.7, 1.0, up);
#ifdef THINGS
  vec2 qs = P - (uFine == 2 ? TS : OS), qc = P - (uFine == 2 ? TC : OC);
  if (uFine > 0 && nr && length(qs) < 8.0) {   // the two things' shadows
    if (dl > 0.0) dl *= mix(1.0, uFine == 2 ? texelFetch(tShd, (ivec2(gl_FragCoord.xy) - uWin) * ivec2(2, 3) + gSub, 0).r : thingsSh(vec3(P, gd + 0.01), uSunV, thingsG()), smoothstep(7.8, 5.5, length(qs)));
    sh *= 1.0 - 0.35 * exp(-dot(qc, qc) * 5.0) - 0.2 * exp(-dot(qs, qs) * 5.0);
  }
#endif
  vec3 fl = vec3(0.0);
#ifdef PEOPLE
  if (uBon.r > 0.0 && nr && length(P - FP.xy) < 40.0) fl = fireL(vec3(P, gd), n, 0.35) * fireSh(P);
#endif
  return mix(s, g, veg) * sh * (uAmb * (0.65 + 0.35 * n.z) + uSunL * dl + uMoonL * max(dot(n, uMoonV), 0.0) + fl);
}
vec3 palmCol(vec2 er, vec4 pm) {
  vec3 c = pm.x > 0.9 ? mix(vec3(0.028, 0.060, 0.016), vec3(0.135, 0.205, 0.05), pm.z) : pm.x > 0.4 ? mix(vec3(0.09, 0.12, 0.03), vec3(0.20, 0.12, 0.05), pm.z) : mix(vec3(0.07, 0.055, 0.04), vec3(0.27, 0.23, 0.18), pm.z);
  float day = smoothstep(-0.02, 0.03, uSunV.z), fr = -dot(er, uSunV.xy);
  return c * (0.75 * uAmb + uSunL * day * (0.28 + 0.4 * max(fr, 0.0) + 0.35 * uSunV.z + (pm.x > 0.9 ? 0.25 * max(-fr, 0.0) * pm.z : 0.0)) + 0.4 * uMoonL);
}
${NS_ATOLL_PIXEL}
// one look: its colour and cover into sum; t0, c0: the ground already met in the pixel
void look(vec2 p, float px, inout vec4 sum, inout float t0, inout vec3 c0) {
    vec2 s = vec2(p.x - uAt.x, uAt.y - p.y) * uKInv; float th = length(s);
    if (th > 2.96) { sum = vec4(-1e6); return; }   // beyond the picture: nothing in the whole pixel
    vec2 l = s * (th > 1e-6 ? sin(th) / th : 1.0);
    vec3 d = l.x * uRt + l.y * uUp + cos(th) * uFw; float hl = length(d.xy), sp = d.z / max(hl, 1e-4);
    if (sp > 0.32 || sp < -0.12) return;
    vec2 er = d.xy / hl; int xi = int(fract(atan(er.x, er.y) / (2.0 * PI)) * 4096.0);
    vec4 pn = texelFetch(tProf, ivec2(xi, 1), 0), pf = texelFetch(tProf, ivec2(xi, 0), 0);
    float t = -1.0; vec4 pm = vec4(0.0);
    if (t0 > 0.0) t = t0; else if (pn.y > 1.0 && sp < pn.x + 0.02) t = marchN(er, sp, max(pn.w - 3.0, 22.0), pn.w + 170.0);
    bool nearP = textureLod(tSil, vec2(atan(er.x, er.y) / (2.0 * PI), (sp + 0.055) / 0.375), 0.0).g > 0.0;   // only where one can stand
    for (int w = uZ; w < 2; w++) {   // the near islet and its palms, then the ring behind it
      if (w == 1) {
        if (!(t < 0.0 && pm.a < 0.5 && sp < 0.035 && sp > -0.008 && (pf.y > 1.0 || px < 4e-4))) break;
        if (pf.y > 1.0 && sp < pf.x + 0.0025) t = ringHit(er, sp);
      }
      if (w == 1 || nearP) pm = palms(er, uEye, sp, px, 1 - w);   // no continue here: see palm1
    }
    bool nl = t > 0.0 && t < 370.0, isP = pm.a > 0.5 && (t < 0.0 || pm.y < t + 3.0), have = nl && t0 > 0.0, fresh = nl && t0 < 0.0 && sp < pn.x - 4.0 * px;
    vec3 c, lc = c0;
    if (t > 0.0 && !have && (fresh || !isP)) lc = landCol(er, sp, t, px);
    if (fresh) { t0 = t; c0 = lc; }   // away from the skyline one look at the ground is enough for the pixel
    if (isP) { c = palmCol(er, pm); t = pm.y; } else if (t > 0.0) c = lc; else return;
    sum += vec4(mix(c, sky(vec3(er, 0.004)), 1.0 - exp(-t / 13000.0)), 1.0);
}
void main() {
  vec2 p0; float px; ivec2 n = looks(gl_FragCoord.xy, p0, px);
  vec4 sum = vec4(0.0); float t0 = -1.0; vec3 c0 = vec3(0.0);
  for (int k = uZ; k < n.x * n.y; k++) { gSub = ivec2(k % n.x, k / n.x); look(p0 + (vec2((float(k % n.x) + 0.5) / float(n.x), (float(k / n.x) + 0.5) / float(n.y)) - 0.5) * uPx, px, sum, t0, c0); }
  o = shown(sum, n);
}`; };
// The light the ground gets past the telescope and the chair, 2 x 3 texels to a pixel of their window: one
// for each look of the land's (looks), the same ray to the same ground
const _nsShdFS = () => { const f = _nsLandFS(1); return f.slice(0, f.indexOf('// one look: its colour')) + `
// The light the sand at P gets past the telescope and the chair, l towards the Sun: rods and two planes in
// their place, each by a formula, with no steps along the ray. They cast none on themselves.
float rodSh(vec3 p, vec3 l, vec3 a, vec3 b, float r) {
  vec3 d = b - a, w = p - a; float B = dot(d, l), E = dot(l, w), s = clamp((dot(d, w) - E * B) / max(dot(d, d) - B * B, 1e-5), 0.0, 1.0), t = max(s * B - E, 0.0), e = 0.006 + 0.004 * t;
  return smoothstep(r - e, r + e, length(w + t * l - s * d));
}
float clothSh(vec3 p, vec3 l, vec2 a, vec2 b) {   // the canvas between two of its heights
  vec2 d = b - a, n = vec2(-d.y, d.x); float k = dot(l.yz, n); if (abs(k) < 1e-4) return 1.0;
  float t = dot(a - p.yz, n) / k; if (t < 0.0) return 1.0;
  vec3 q = p + l * t; float s = dot(q.yz - a, d) / dot(d, d), e = 0.006 + 0.004 * t;
  return 1.0 - (1.0 - smoothstep(0.235 - e, 0.235 + e, abs(q.x))) * step(0.0, s) * step(s, 1.0);
}
float toolSh(vec3 P, vec3 l) {
  vec2 g = thingsG(); vec3 p = P - vec3(TS, g.x), J = vec3(0.0, 0.0, 1.10) + uScA * 0.24, T = J + uScD * 0.225; float r = 1.0;   // as in scope
  for (int i = uZ; i < 3; i++) { float a = 0.4 + 2.0944 * float(i); vec2 f = vec2(cos(a), sin(a)); r = min(r, rodSh(p, l, vec3(f * 0.06, 0.93), vec3(f * 0.50, 0.0), 0.021)); }
  r = min(r, rodSh(p, l, vec3(0, 0, 0.90), J, 0.052)); r = min(r, rodSh(p, l, J - uScD * 0.46, T, 0.030));
  r = min(r, rodSh(p, l, J - uScD * 0.29, J - uScD * 0.43, 0.062)); r = min(r, rodSh(p, l, T - uScT * 0.50, T + uScT * 0.56, 0.058));
  const vec2 A = vec2(-0.56, 0.96), M = vec2(-0.065, 0.2475), B = vec2(0.50, 0.43);   // the canvas: its top, middle, front, as in chair
  vec3 b = P - vec3(TC, g.y), m = vec3(dot(l.xy, vec2(-CF.y, CF.x)), dot(l.xy, CF), l.z); b = vec3(dot(b.xy, vec2(-CF.y, CF.x)), dot(b.xy, CF), b.z);
  for (int i = uZ; i < 2; i++) { float x = i == 0 ? 0.285 : -0.285; r = min(r, min(rodSh(b, m, vec3(x, 0.44, 0.02), vec3(x, A), 0.020), rodSh(b, m, vec3(x, -0.54, 0.02), vec3(x, B), 0.020))); }
  return min(r, min(clothSh(b, m, A, M), clothSh(b, m, M, B)));
}
void main() {
  o = vec4(1.0);
  ivec2 q = ivec2(gl_FragCoord.xy), sub = ivec2(q.x % 2, q.y % 3); vec2 p0; float px; ivec2 n = looks(vec2(q / ivec2(2, 3) + uWin) + 0.5, p0, px);
  if (sub.x >= n.x || sub.y >= n.y) return;
  vec2 p = p0 + (vec2((float(sub.x) + 0.5) / float(n.x), (float(sub.y) + 0.5) / float(n.y)) - 0.5) * uPx, s = vec2(p.x - uAt.x, uAt.y - p.y) * uKInv; float th = length(s); if (th > 2.96) return;
  vec2 l = s * (th > 1e-6 ? sin(th) / th : 1.0); vec3 d = l.x * uRt + l.y * uUp + cos(th) * uFw; float hl = length(d.xy), sp = d.z / max(hl, 1e-4); if (sp > 0.32 || sp < -0.12) return;
  vec2 er = d.xy / hl; vec4 pn = texelFetch(tProf, ivec2(int(fract(atan(er.x, er.y) / (2.0 * PI)) * 4096.0), 1), 0); if (pn.y <= 1.0 || sp >= pn.x + 0.02) return;
  float t = marchN(er, sp, max(pn.w - 3.0, 22.0), pn.w + 170.0); vec2 P = er * t; if (t < 0.0 || length(P - OS) >= 8.0) return;
  o = vec4(toolSh(vec3(P, sand(isleT(P).x) + 0.01), uSunV));
}`; };
// The sea round the atoll, every loop from uZ
const _nsAseaFS = () => _nsWaterFS(true).replace(/for \(int (\w) = (-?\d+);/g, 'for (int $1 = uZ + ($2);');
// The things themselves, over the land of the same window: 1 the telescope and the chair, 2 the couple
const _nsObjFS = (things) => { const f = _nsLandFS(things); return f.slice(0, f.indexOf('// one look: its colour')) + `
void look(vec2 p, float px, inout vec4 sum) {
  vec2 s = vec2(p.x - uAt.x, uAt.y - p.y) * uKInv; float th = length(s); if (th > 2.96) { sum = vec4(-1e6); return; }
  vec2 l = s * (th > 1e-6 ? sin(th) / th : 1.0);
  vec3 d = l.x * uRt + l.y * uUp + cos(th) * uFw; float hl = length(d.xy), sp = d.z / max(hl, 1e-4), at; vec2 er = d.xy / max(hl, 1e-4); vec4 a;
#ifdef PEOPLE
  if (sp >= 0.01 || sp <= -0.04 || dot(er, OS) <= 133.0) return;
  a = ppl(er, sp, px, at);
#else
  if (sp >= 0.01 || sp <= -0.075 || dot(er, OS) <= 0.0 || min(abs(er.x * OS.y - er.y * OS.x), abs(er.x * OC.y - er.y * OC.x)) >= 1.2) return;
  a = thingsHit(er, sp, px); at = a.a; a.a = at > 0.0 ? 1.0 : 0.0;
#endif
  if (a.a <= 0.0) return;
  vec4 pn = texelFetch(tProf, ivec2(int(fract(atan(er.x, er.y) / (2.0 * PI)) * 4096.0), 1), 0);
  float t = pn.y > 1.0 && sp < pn.x + 0.02 ? marchN(er, sp, max(pn.w - 3.0, 22.0), pn.w + 170.0) : -1.0;   // the sand before them
  if (t < 0.0 || at < t) sum += vec4(a.rgb * a.a, a.a);
}
void main() {
  vec2 p0; float px; ivec2 n = looks(gl_FragCoord.xy, p0, px); vec4 sum = vec4(0.0);
  for (int k = uZ; k < n.x * n.y; k++) look(p0 + (vec2((float(k % n.x) + 0.5) / float(n.x), (float(k / n.x) + 0.5) / float(n.y)) - 0.5) * uPx, px, sum);
  o = shown(sum, n);
}`; };
// Once: the maps, the palms of the near islet and the ring, and the near palms' outline for the reflections
// uMap 0: the near islet (tIsle); 1: the ring (tRing); 2: the bottom (tBed); 3: the noise's table (tNz).
// One program for all, as each needs the whole shape of the atoll, which is long to compile
const _nsMapsFS = () => `#version 300 es
precision highp float; out vec4 o; uniform int uZ, uMap;
${NS_ATOLL_SHAPE}${NS_RING_SPAN}
void main() {
  vec2 c = gl_FragCoord.xy, P, g; if (uMap == 3) { o = vec4(ah(floor(c) - 256.0)); return; }
  float a = c.x / ${_nsRingW()}.0 * 6.283185307; vec2 er = vec2(sin(a), cos(a)), s = ringSpan(er);
  P = uMap == 0 ? vec2(-210.0, -60.0) + c / vec2(2048.0, 1536.0) * vec2(360.0, 300.0) : uMap == 1 ? er * mix(s.x, s.y, (c.y - 0.5) / ${NS_RING_H - 1}.0) : AC + (c / ${NS_BED_N}.0 - 0.5) * ${NS_BED_M}.0;
  float q = inlandR(P, g), v = q > 0.0 && uMap < 2 ? trees(P, q) : 0.0, z = ground(P, q, g);
  o = uMap == 0 ? vec4(q, sand(q) + v, v, z) : uMap == 1 ? vec4(max(q, -1e3), v, 0.0, 1.0) : vec4(z, g.x > 0.0 ? abs(g.x) - g.y : -1e4, 0.0, 1.0);
}`;
const _nsRiseFS = () => `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; uniform int uZ; uniform sampler2D tRing;
${NS_ATOLL_SHAPE}${NS_RING_SPAN}
void main() {   // off the land a little under the water, so that the shore's edge is even
  float a = gl_FragCoord.x / ${_nsRingW()}.0 * 6.283185307, best = -1.0; vec2 s = ringSpan(vec2(sin(a), cos(a))); int x = int(gl_FragCoord.x), n = int(gl_FragCoord.y);
  for (int i = uZ; i <= n; i++) { vec2 m = texelFetch(tRing, ivec2(x, i), 0).rg; float t = mix(s.x, s.y, float(i) / ${NS_RING_H - 1}.0); best = max(best, ((m.x > 0.0 ? sand(m.x) + m.y : max(m.x * 0.1, -0.5)) - 3.0 + t * t / 1.46e7) / t); }
  o = vec4(best, 0.0, 0.0, 1.0);
}`;
const _nsPalmFS = () => `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; uniform int uZ; uniform sampler2D tProf, tIsle;
${NS_ATOLL_SHAPE}
void main() {
  int c = int(gl_FragCoord.x), l = int(gl_FragCoord.y); bool nr = l < 650; if (!nr) l -= 650;
  float N = nr ? 130.0 : 900.0, i = float(l % int(N)), dp = float(l / int(N)), k = i + 1000.0 * dp + (nr ? 77.0 : 0.0), h1 = ah(vec2(k, 3.0)), h2 = ah(vec2(k, 8.0)), h3 = ah(vec2(k, 15.0));
  o = vec4(0.0);
  if (h1 < (nr ? 0.38 + 0.03 * dp : 0.30 + 0.45 * an(vec2(i * 0.07, 4.0)))) return;   // in groups
  float of = 0.15 + 0.7 * h2, a = (i + of) / N, t = texelFetch(tProf, ivec2(int(a * 4096.0) & 4095, nr ? 1 : 0), 0).z; if (t < 1.0) return;
  t += nr ? h3 * 9.0 - 5.0 + 11.0 * dp : h3 * 14.0 - 4.0 + 14.0 * dp;
  float g = 14.0; if (nr) { vec2 q = (vec2(sin(a * 6.283185307), cos(a * 6.283185307)) * t - vec2(-210.0, -60.0)) / vec2(360.0, 300.0); g = any(greaterThan(abs(q - 0.5), vec2(0.498))) ? -1.0 : textureLod(tIsle, q, 0.0).x; } if (g < 7.0) return;
  if (c == 0) { o = vec4(of, t, 7.5 + 7.0 * h3, (h2 - 0.5) * 7.0); return; }
  if (c == 1) { o = vec4(h1, h2, sand(g) - 0.1, 1.0); return; }
  float f = float(c - 2), nf = nr ? 19.0 : 12.0, hf = ah(vec2(k, 30.0 + f)), hg = ah(vec2(k, 60.0 + f)), az = 2.4 * f + 0.8 * hf, el = mix(1.25, -0.5, (f + hg) / nf), L = 3.5 + 1.2 * hf, cx = sin(az) * cos(el) * L;
  if (abs(cx) < 0.7) cx = cx < 0.0 ? -0.7 : 0.7;
  o = vec4(cx, sin(el) * L, (0.45 + 0.3 * hg) * L, -cos(az) * cos(el));
}`;
// The couple as they stand now, 2 mm a texel (_nsPplSync)
const _nsPplFS = () => { const f = _nsLandFS(2).replace(NS_AN_TX, NS_AN); return f.slice(0, f.lastIndexOf('void main() {')) + `
uniform float uPW; uniform int uN;   // texels across one half, looks into each
void look(int k, bool nm, inout vec4 sum) {
    vec2 q = (gl_FragCoord.xy - vec2(nm ? uPW : 0.0, 0.0) + (uN > 1 ? vec2(float(k & 1), float(k >> 1)) * 0.5 - 0.25 : vec2(0.0))) / uPW * 2.1 - vec2(1.05, 0.03);
    vec3 a = vec3(OS + vec2(uVD.y, -uVD.x) * q.x, q.y), p; vec2 h; float y = -1.05;
    for (int i = uZ; i < 170; i++) { p = a + vec3(uVD * y, 0.0); h = things(p, vec2(0.0)); if (h.x < 0.0006 || y > 1.05) break; y += h.x * 0.85; }
    if (h.x > 0.003 || y > 1.05) return;
    // the normal by four looks round the point, then how much is before it, by three along the normal
    vec3 m = vec3(0.0), n = m; float ao = 1.0;
    for (int i = uZ; i < 7; i++) {
      vec3 e = 0.5773 * (2.0 * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.0); int j = i - 3; float s = 0.018 * float(j * j);
      if (i == 4) { n = normalize(m); if (!nm) break; }
      float v = things(i < 4 ? p + e * 0.0018 : p + n * s, vec2(0.0)).x;
      if (i < 4) m += e * v; else ao -= (s - min(v / 0.8, s)) * (j == 1 ? 9.0 : j == 2 ? 3.2 : 1.2);   // darker where parts meet
    }
    if (!nm) sum += vec4(sqrt(pplCol(h.y, p, vec2(0.0))), 1.0); else sum += vec4(n * 0.5 + 0.5, clamp(ao, 0.25, 1.0));
}
void main() {
  bool nm = gl_FragCoord.x > uPW; vec4 sum = vec4(0.0);
  for (int k = uZ; k < uN; k++) look(k, nm, sum);
  o = sum / float(uN);
}`; };
const _nsSilFS = () => { const f = _nsLandFS(); return f.slice(0, f.lastIndexOf('void main() {')) + `
void main() { float a = gl_FragCoord.x / 4096.0 * 2.0 * PI; o = vec4(palms(vec2(sin(a), cos(a)), gl_FragCoord.y / 128.0 * 20.0, 0.0, 0.003, 1).a, palms(vec2(sin(a), cos(a)), 3.0, gl_FragCoord.y / 128.0 * 0.375 - 0.055, 0.014, 1).a, 0.0, 1.0); }`; };
// Once: how high the islets stand round the horizon (the slope to their tops) and how far
const _nsProfFS = () => `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; uniform int uZ; uniform sampler2D tIsle, tRing;
${NS_ATOLL_SHAPE}${NS_RING_SPAN}
void main() {
  float a = gl_FragCoord.x / 4096.0, best = -1.0, at = 0.0, fr = 0.0, sr = 0.0; vec2 er = vec2(sin(a * 6.283185307), cos(a * 6.283185307)), s = ringSpan(er); bool nr = gl_FragCoord.y > 1.0;
  if (nr) s = vec2(22.0, 330.0);
  for (int i = uZ; i < 600; i++) {
    float k = float(i) / 600.0, t = mix(s.x, s.y, k); vec2 q = (er * t - vec2(-210.0, -60.0)) / vec2(360.0, 300.0), m;   // m: how far inland, the canopy
    if (nr && any(greaterThan(abs(q - 0.5), vec2(0.498)))) continue;
    m = nr ? textureLod(tIsle, q, 0.0).xz : textureLod(tRing, vec2(a, (k * ${NS_RING_H - 1}.0 + 0.5) / ${NS_RING_H}.0), 0.0).xy;
    if (m.x <= 0.0) continue;
    if (sr == 0.0) sr = t; if (fr == 0.0 && m.x > 13.0) fr = t;
    float h = (sand(m.x) + m.y - 3.0 - t * t / 1.46e7) / t; if (h > best) { best = h; at = t; }
  }
  o = vec4(best, at, fr, sr);
}`;

// Too much for this computer: off for this page, and remembered as off, so that the next start does not
// try it again by itself; the switch does
const NS_ATOLL_OFF = 'ATOLL OFF: TOO MUCH FOR THIS GRAPHICS CARD';
const NS_ATOLL_SLOW_MS = 25000;   // from then on the bar says that it is slow; it is waited for as long as it takes
const NS_ATOLL_STEPS = 54, NS_THINGS_STEPS = 4;   // the bar's: the land (7 programs, 47 slices of its pictures), then the programs of its things
const _nsAtollText = () => 'PREPARING ATOLL' + (_nsWater.slow ? ' · SLOW GRAPHICS, PLEASE WAIT' : '');
function _nsAtollGiveUp() {
  _nsWater.atollFailed = true;
  try { localStorage.setItem(NS_ATOLL_KEY, '0'); } catch (e) { /* blocked */ }
  _busyNote(NS_ATOLL_OFF);
}
// True when the land can be drawn; else its loading is started (in the background, gl-load.js) and the
// water is drawn without it meanwhile
function _nsAtollInit() {
  if (_nsWater.progs.land) return true;
  _nsAtollLoad();
  return false;
}
// The land's programs and its pictures, these in slices with a pause between them; then the
// telescope and the couple (_nsThingsLoad)
function _nsAtollLoad() {
  const S = _nsWater;
  if (S.atollLoad) return S.atollLoad;
  const n = S.n, live = _nsWaterLive(n), N = 12, of = NS_ATOLL_STEPS + NS_THINGS_STEPS;
  let done = 0;
  const show = () => _busySet('night', 'atoll', _nsAtollText(), done, of), tick = () => { done++; show(); };
  show();
  return S.atollLoad = (async () => {
    let gl = null;
    try {
      await _nsWaterLoad(); live();
      if (!S.ready) { _busySet('night', 'atoll', null); return; }   // no water, no atoll
      gl = S.gl;
      _glLoadMark('atoll');
      clearTimeout(S.slowIn);
      S.slowIn = setTimeout(() => { S.slow = true; const p = _busyParts.night.get('atoll'); if (p) _busySet('night', 'atoll', _nsAtollText(), p.done, p.of); }, NS_ATOLL_SLOW_MS);
      const Q = await _glPrograms(gl, SKGL_VS, { asea: [_nsAseaFS(), ['tLut', 'tMoon', 'tMw', 'tW0', 'tW1', 'tW2', 'tProf', 'tSil', 'tIsle', 'tFw', 'tBed', 'tNz']],
        land: [_nsLandFS(2), [...NS_ATOLL_TEX, 'tPplS', 'tShd']], maps: [_nsMapsFS(), []], prof: [_nsProfFS(), ['tIsle', 'tRing']], rise: [_nsRiseFS(), ['tRing']], palm: [_nsPalmFS(), ['tProf', 'tIsle']], sil: [_nsSilFS(), ['tProf', 'tPalm']] }, live, tick);
      _nsWaterTiles(Q.asea);
      for (const t of ['tFw', 'tPplS', 'tShd']) _nsWaterTex(t, gl.RGBA8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      // P's picture of W x H px in k slices, one a step; map: which of the maps
      const bake = async (name, P, W, H, fmt, filter, wrap, k, map) => {
        _nsWaterTex(name, fmt, W, H, fmt === gl.RG16F ? gl.RG : fmt === gl.R16F || fmt === gl.R8 ? gl.RED : gl.RGBA, fmt === gl.RGBA8 || fmt === gl.R8 ? gl.UNSIGNED_BYTE : gl.FLOAT, null, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); _nsWaterTarget(name);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        for (let i = 0; i < k; i++) {
          const x0 = Math.round(W * i / k), x1 = Math.round(W * (i + 1) / k);
          gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo[name]); gl.viewport(0, 0, W, H); gl.useProgram(P.pr); if (map !== undefined) gl.uniform1i(P.u.uMap, map);
          P.names.forEach((t, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, S.tex[t]); });
          gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, 0, x1 - x0, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
          gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.flush();
          tick();
          await _glPause(); live();   // the water may be drawn in between
        }
      };
      await bake('tNz', Q.maps, 512, 512, gl.R8, gl.LINEAR, gl.REPEAT, 1, 3);
      await bake('tIsle', Q.maps, 2048, 1536, gl.RGBA16F, gl.LINEAR, undefined, N, 0);
      await bake('tRing', Q.maps, _nsRingW(), NS_RING_H, gl.RG16F, gl.LINEAR, gl.REPEAT, 4, 1);
      await bake('tBed', Q.maps, NS_BED_N, NS_BED_N, gl.RG16F, gl.LINEAR, undefined, N, 2);
      await bake('tProf', Q.prof, 4096, 2, gl.RGBA16F, gl.LINEAR, gl.REPEAT, 1);
      await bake('tRise', Q.rise, _nsRingW(), NS_RING_H, gl.R16F, gl.LINEAR, gl.REPEAT, 4);
      await bake('tPalm', Q.palm, 21, 2450, gl.RGBA16F, gl.NEAREST, undefined, 1);
      await bake('tSil', Q.sil, 4096, 128, gl.RGBA8, gl.LINEAR, gl.REPEAT, N);
      S.ppl = { sun: 0, shadow: null, job: false };
      Object.assign(S.progs, Q); S.since = performance.now(); _glLoadDone();
      _nsThingsLoad();   // the same bar runs on
      if (nightSkyActive) _nightSkyDrawSoon();
      return;
    } catch (e) {
      if (S.n !== n) return;
      console.warn('Planetarium: no atoll, ' + e.message);
      if (gl) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      clearTimeout(S.slowIn); S.slow = false; _nsAtollGiveUp(); _glLoadMark(null);
    }
    _busySet('night', 'atoll', null);
    if (nightSkyActive) _nightSkyDrawSoon();
  })();
}
// The couple, then the telescope with the chair: their programs, one group after the other, as programs
// compiled at once hold each other up, and the couple's pictures. The land is drawn without each until
// then.
function _nsThingsLoad() {
  const S = _nsWater;
  if (S.thingsLoad) return;
  const gl = S.gl, n = S.n, live = _nsWaterLive(n);
  let at = 0;
  const tick = (d) => _busySet('night', 'atoll', _nsAtollText(), NS_ATOLL_STEPS + at + d, NS_ATOLL_STEPS + NS_THINGS_STEPS);
  tick(0);
  S.thingsLoad = (async () => {
    const part = async (load) => {
      try { await load(); if (nightSkyActive) _nightSkyDrawSoon(); } catch (e) {
        if (S.n !== n) return;
        console.warn('Planetarium: the atoll without some of its things, ' + e.message);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    };
    await part(async () => {
      const Q = await _glPrograms(gl, SKGL_VS, { ppl: [_nsPplFS(), []], obj3: [_nsObjFS(2), ['tProf', 'tIsle', 'tPpl']] }, live, tick);
      for (const [name, W] of [['tPpl', 128], ['tPplS', 512], ['tPplB', 128]]) {
        _nsWaterTex(name, gl.RGBA8, 2 * W, W, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); _nsWaterTarget(name);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      S.pplW = { tPpl: 128, tPplB: 128, tPplS: 512 };
      S.progs.ppl = Q.ppl;
      for (let i = 0; i < 4; i++) { _nsPplBake('tPpl', 128, 26, 4, 32 * i, 32 * (i + 1)); gl.flush(); await _glPause(); live(); }
      S.progs.obj3 = Q.obj3; S.since = performance.now();
    });
    if (S.n !== n) return;
    at = 2; tick(0);
    await part(async () => {
      Object.assign(S.progs, await _glPrograms(gl, SKGL_VS, { obj2: [_nsObjFS(1), ['tProf', 'tIsle', 'tNz']], shd2: [_nsShdFS(), ['tProf', 'tIsle']] }, live, tick));
      S.since = performance.now();
    });
    if (S.n !== n) return;
    clearTimeout(S.slowIn); S.slow = false; _busySet('night', 'atoll', null);
  })();
}
// What the telescope looks at: the object picked last (or found by the search) until it sets; else
// the Sun by day and the brightest object above the horizon by night. Its unit vector.
function _nsScopeTarget(s) {
  const S = _nsWater, now = [nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT];
  if (S.pick) {
    const p = S.pick.at ? S.pick.at(...now) : _skyStarAzEl(S.pick.ra, S.pick.dec, ...now);
    if (p.el >= 0) return { ...p, name: S.pick.label || 'picked point' };
    S.pick = null;
  }
  if (s.sun.el > -0.3) return { ..._nightSkySunAzEl(...now), name: 'Sun' };
  let best = null, bm = 99;
  const add = (mag, p, name) => { if (p.el < 1) return; const m = mag + _nightSkyExtinctionMag(p.el); if (m < bm) { bm = m; best = { az: p.az, el: p.el, name }; } };
  const i = Math.acos(Math.max(-1, Math.min(1, 2 * _moonPhase(_moonJDE(...now)).k - 1))) * 180 / Math.PI;   // the phase angle
  add(-12.73 + 0.026 * i + 4e-9 * i ** 4, _moonAzEl(...now), 'Moon');
  for (const q of _planetsAboveHorizon()) add(q.p.magnitude, q, q.p.name);
  if (!S.bright && _skyDataLoaded) S.bright = _skyStars.filter(q => q.mag < 1.6);
  for (const q of S.bright || []) if (q.mag < bm) add(q.mag, _skyStarAzEl(q.raDeg, q.decDeg, ...now), 'HIP ' + q.id);
  return best;
}
// Its German equatorial mount: a the polar axis, d the declination axis, t the tube. th turns d about
// a, de the tube about d. A new target is taken with the counterweight below; it is then followed
// across the meridian without turning the tube over (the head stands clear of the tripod for it).
// In view the mount slews to a new target in real time, else it is there at once.
// Rows y0 to y1 of a picture 2 W by W texels, n looks into each; closed with its smaller copies.
function _nsPplBake(name, W, az, n, y0, y1) {
  const S = _nsWater, gl = S.gl, P = S.progs.ppl, a = az * Math.PI / 180;
  if (y0 === 0 && S.pplW[name] !== W) { _nsWaterTex(name, gl.RGBA8, 2 * W, W, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); S.pplW[name] = W; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo[name]); gl.viewport(0, 0, 2 * W, W); gl.useProgram(P.pr); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, 2 * W, y1 - y0);
  gl.uniform2f(P.u.uVD, Math.sin(a), Math.cos(a)); gl.uniform1f(P.u.uPW, W); gl.uniform1i(P.u.uN, n); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (y1 === W) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.tex[name]); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
}
// The couple's picture for their height H in pixels: drawn anew, larger, when the zoom asks for it, beside the one shown,
// a strip a frame, and then it takes its place. Their outline for the shadow follows the Sun's azimuth.
function _nsPplSync(H) {
  const S = _nsWater, q = S.ppl, W = Math.max(128, Math.min(1024, 2 ** Math.ceil(Math.log2(2.4 * H))));
  q.sun = _nightSkySunAzEl(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT).az;
  if (q.shadow === null || Math.abs(((q.sun - q.shadow) % 360 + 540) % 360 - 180) > (_nightSkyAnimActive ? 2 : 0.3)) { _nsPplBake('tPplS', 256, q.sun, 1, 0, 256); q.shadow = q.sun; }
  if (W <= S.pplW.tPpl || q.job) return;
  let i = 0; const N = 24, step = () => {
    if (!S.gl || S.ppl !== q) return;   // the card was lost meanwhile
    _nsPplBake('tPplB', W, 26, 4, Math.round(W * i / N), Math.round(W * (i + 1) / N));
    if (++i < N) { requestAnimationFrame(step); return; }
    for (const o of [S.tex, S.fbo, S.pplW]) { const x = o.tPpl; o.tPpl = o.tPplB; o.tPplB = x; }
    q.job = false; _nightSkyDrawSoon();
  };
  q.job = true; step();
}
function _nsScopeAxes(s, step) {
  const S = _nsWater, la = LAT * Math.PI / 180, sg = hemisphere < 0 ? -1 : 1, a = [0, sg * Math.cos(la), Math.sin(la)], U = [0, -sg * Math.sin(la), Math.cos(la)];
  if (step || !S.scope) {
    const p = _nsScopeTarget(s), now = performance.now(), c = S.scope;
    if (p) {
      const v = _skyDomeUnitVec(p.az, Math.max(2, p.el)), dt = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
      const h = Math.atan2(-v[0], dt(v, U)), D = Math.asin(Math.max(-1, Math.min(1, dt(v, a))));
      const west = c && S.scopeSeen && c.name === p.name && c.lat === hemisphere * LAT ? c.west : h >= 0, T = 2 * Math.PI;
      let th = west ? h : h + Math.PI; const de = west ? D : Math.PI - D;
      if (c && S.scopeSeen) th += T * Math.round((c.th - th) / T);   // the short way round
      const q = S.scope = { th, de, t: now, name: p.name, west, lat: hemisphere * LAT };
      if (c && S.scopeSeen) {
        const e = Math.min(0.1, (now - c.t) / 1000), go = (x, y) => { const g = y - x, m = Math.max(0.9 * e, Math.abs(g) * (1 - Math.exp(-2.5 * e))); return Math.abs(g) <= m ? y : x + Math.sign(g) * m; };
        q.th = go(c.th, th); q.de = go(c.de, de);
        if (q.th !== th || q.de !== de) _nightSkyDrawSoon();
      }
    } else S.scope = c ? { ...c, t: now } : { th: 0.75, de: 0.25, t: now, name: null, west: true };
  }
  const { th, de } = S.scope, C = Math.cos, N = Math.sin, d = [C(th), N(th) * U[1], N(th) * U[2]], n = [-N(th), C(th) * U[1], C(th) * U[2]];
  return { a, d, t: n.map((x, i) => C(de) * x + N(de) * a[i]), e: n.map((x, i) => (C(de) < 0 ? -1 : 1) * (C(de) * a[i] - N(de) * x)) };   // e: where the eyepiece looks out
}
// The object picked last is the telescope's, also with the water out of view (at the top of every Planetarium draw)
function _nsScopePick() {
  const L = _nightSkyPicker.lock;
  if (L && (L.at || L.ra !== undefined)) _nsWater.pick = L;
}
// The palms swing in the wind with Waves at Light or Ripples: the near islet's, and the ring's only
// where the view is zoomed in on one of its islets, away from the near one. R: canvas px per radian.
const NS_SWAY_M = 0.12;
function _nsSway(R) {
  if (_nsWater.waves < 0.25) return [0, 0];
  const az = Math.atan2(_nightSkyPlanet3D.FWD[0], _nightSkyPlanet3D.FWD[1]) * 180 / Math.PI;
  return [NS_SWAY_M, NS_SWAY_M / 900 * R >= 0.35 && (az < -42 || az > 28) ? NS_SWAY_M : 0];
}
// Over the sky and its objects: the land, on the water drawn before. While the time plays, the land is kept
// as a picture (S.keep) and taken from it, as it costs more than all the rest and hardly changes: it is drawn
// anew when the view changes, when the telescope turns, and every 20 s of the sky's time for the light
// (not more often than every 4th drawing). The swinging palms are redrawn in their part of it alone
// (_nsSwayBox), once they have moved by a quarter of a pixel, also every 4th drawing at most. With the
// fireworks, whose light falls on the land, every drawing is a new one.
const NS_KEEP_S = 20, NS_KEEP_EVERY = 4;
function _nsAtollDraw(ctx, layout, w, h) {
  const S = _nsWater, C = _nightSkyPlanet3D;
  if (!S.drawn || !_nsAtollOn() || !_nsWaterShown()) return;
  const K = S.keep || (S.keep = { cv: document.createElement('canvas'), key: null, shown: false });
  K.shown = false;
  if (!_nightSkyAnimActive || _nsFwOn() || !S.progs.land) { K.key = null; _nsWaterDraw(ctx, layout, w, h, true); return; }
  const s = _nightSkyAtmState(), R = layout.scale * C.FOCAL, sway = _nsSway(R), jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const key = () => [S.n, w, h, S.px, layout.cx, layout.cy, R, ...C.RIGHT, ...C.UP, ...C.FWD, LAT, hemisphere, LONG, lonHemisphere, _nightSkyBortleKey(), ...sway, ['obj2', 'obj3', 'shd2'].map(p => !!S.progs[p]), S.pplW && S.pplW.tPpl, _mwShown()].join('|');
  _nsScopeAxes(s, true);   // it goes on turning to its target
  const gone = Math.abs(jd - K.jd) * 86400, turned = S.scopeSeen && Math.abs(S.scope.th - K.th) + Math.abs(S.scope.de - K.de) > 0.01;
  K.n++;
  if (K.key !== key() || turned || gone > 600 || (gone > (s.ecl ? 1 : NS_KEEP_S) && K.n >= NS_KEEP_EVERY)) {
    K.key = null;
    if (!_nsWaterDraw(ctx, layout, w, h, true)) return;
    if (K.cv.width !== S.cv.width || K.cv.height !== S.cv.height) { K.cv.width = S.cv.width; K.cv.height = S.cv.height; }
    const c = K.cv.getContext('2d'); c.clearRect(0, 0, K.cv.width, K.cv.height); c.drawImage(S.cv, 0, 0);
    Object.assign(K, { key: key(), jd, th: S.scope.th, de: S.scope.de, t: S.t, n: 0, sn: 0 });
    return;
  }
  const near = sway[0] / 96, far = sway[1] / 720;
  if (++K.sn >= NS_KEEP_EVERY && (S.t - K.t) * 0.9 * Math.max(near, far) * R / S.px >= 0.25) {
    const b = _nsSwayBox(layout, R, sway);
    if (b && _nsWaterDraw(ctx, layout, w, h, true, b)) {
      const [x, y, bw, bh] = b, c = K.cv.getContext('2d'), H = K.cv.height;
      c.save();
      for (const q of S.wins) { c.beginPath(); c.rect(0, 0, K.cv.width, H); c.rect(q[0], H - q[1] - q[3], q[2], q[3]); c.clip('evenodd'); }   // the telescope and the couple stay
      c.clearRect(x, H - y - bh, bw, bh); c.drawImage(S.cv, x, H - y - bh, bw, bh, x, H - y - bh, bw, bh);
      c.restore();
    }
    K.t = S.t; K.sn = 0;
  }
  K.shown = true;
  ctx.drawImage(K.cv, 0, 0, K.cv.width * S.px, K.cv.height * S.px);
}
// The canvas with the land as it was drawn last (for the stars' mask, render-nightsky-stars.js)
function _nsLandCanvas() { const S = _nsWater; return S.keep && S.keep.shown ? S.keep.cv : S.cv; }
// The part of the canvas with the swinging palms, from the horizon to over the highest crown: [x, y from
// below, width, height]; null when none is in view. Lower down their trunks stand all but still.
function _nsSwayBox(layout, R, sway) {
  const S = _nsWater, C = _nightSkyPlanet3D, W = S.cv.width, H = S.cv.height, rad = Math.PI / 180;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const add = (from, to, top) => {
    for (let i = 0; i <= 16; i++) for (const el of [0, top]) {
      const v = _skyDomeUnitVec(from + (to - from) * i / 16, el / rad), dt = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2], th = Math.acos(Math.max(-1, Math.min(1, dt(C.FWD))));
      if (th > 2) continue;
      const q = th / Math.max(1e-6, Math.sin(th)) * R / S.px, x = layout.cx / S.px + dt(C.RIGHT) * q, y = H - layout.cy / S.px + dt(C.UP) * q;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  };
  if (sway[0]) add(-40, 25, 0.18);
  if (sway[1]) { const az = Math.atan2(C.FWD[0], C.FWD[1]) / rad; add(az - 40, az + 40, 0.026); }
  x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(W, Math.ceil(x1) + 2); y1 = Math.min(H, Math.ceil(y1) + 2);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}
// Once more about the telescope with the chair, and about the couple, with them in it: the window
// each takes on the canvas of W x H px, from points round it (metres from the eye)
const NS_ATOLL_THINGS = [[2, [[-1.8, 48.7, -4.2], [14.4, 48.7, -4.2], [6.4, 40.8, -3], [6.4, 57, -3], [-1.8, 48.7, 0.4], [14.4, 48.7, 0.4]]],
  [3, [[50.7, 124.4, -3.6], [66.8, 116.5, -3.6], [55, 112.4, -3.3], [62.5, 128.5, -2.2], [50.7, 124.4, 0.4], [66.8, 116.5, 0.4]]]];
// The picture for the telescope's shadow, 2 x 3 texels a pixel of the window, made larger as needed;
// before the draw binds its textures, as this takes the place of one of them
function _nsShdTarget() {
  const S = _nsWater, gl = S.gl, [, , w, h] = S.win, z = S.shdSize;
  if (!S.fbo.tShd || z[0] < 2 * w || z[1] < 3 * h) {
    S.shdSize = S.fbo.tShd ? [Math.max(z[0], 2 * w), Math.max(z[1], 3 * h)] : [2 * w, 3 * h];
    _nsWaterTex('tShd', gl.R8, ...S.shdSize, gl.RED, gl.UNSIGNED_BYTE, null);
    if (!S.fbo.tShd) { _nsWaterTarget('tShd'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  }
}
function _nsAtollThings(ctx, layout, w, h, W, Hh, kInv) {
  const S = _nsWater, gl = S.gl, C = _nightSkyPlanet3D;
  S.wins = [];   // the windows drawn
  for (const [k, pts] of NS_ATOLL_THINGS) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [px, py, pz] of pts) {
      const l = Math.hypot(px, py, pz), dt = (a) => (a[0] * px + a[1] * py + a[2] * pz) / l, a = dt(C.RIGHT), b = dt(C.UP), th = Math.acos(Math.max(-1, Math.min(1, dt(C.FWD)))), q = th / Math.max(1e-6, Math.sin(th)) / kInv / S.px;
      if (th > 2) { x0 = 1e9; x1 = -1e9; break; }
      const x = layout.cx / S.px + a * q, y = Hh - layout.cy / S.px + b * q;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(W, Math.ceil(x1) + 2); y1 = Math.min(Hh, Math.ceil(y1) + 2);
    const seen = x1 > x0 && y1 > y0; if (k === 2) S.scopeSeen = seen;
    if (!S.progs['obj' + k]) continue;   // still being prepared
    if (seen && k === 3) _nsPplSync(1.8 / 134 / kInv / S.px);
    if (seen) {
      S.win = [x0, y0, x1 - x0, y1 - y0]; S.wins.push(S.win);
      if (k === 2) { _nsShdTarget(); _nsWaterDraw(ctx, layout, w, h, 'shd2'); }
      gl.scissor(x0, y0, x1 - x0, y1 - y0); _nsWaterDraw(ctx, layout, w, h, k); gl.scissor(x0, y0, x1 - x0, y1 - y0); _nsWaterDraw(ctx, layout, w, h, 'obj' + k);
    }
  }
}
document.getElementById('btnNightSkyAtoll').addEventListener('click', () => {
  _nsWater.atoll = !_nsWater.atoll;
  try { localStorage.setItem(NS_ATOLL_KEY, _nsWater.atoll ? '1' : '0'); } catch (e) { /* blocked: this page only */ }
  _nsWaterSync();
  if (nightSkyActive) drawNightSky();
});
_nsWaterSync();
