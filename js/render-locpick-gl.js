// ─── The globe's Earth on the graphics card (SELECT, the Eclipse map) ───────────────────────────
// The disc of render-locpick.js (land and sea by the coast's texture, the time zones, the light
// pollution, Daylight, the night, the limb) drawn by a WebGL 2 shader on its own canvas #locPickGl under #locPickCanvas,
// at the screen's resolution on every frame, moving or not; everything else stays on the 2D canvas
// over it. The same formulas and tables as _locPickDrawEarth, which remains for a browser without
// WebGL 2 (or a lost context) and for comparison (_locPickGl.off = true).
//  - Textures: the land share (_nsGlobeTex), the time zones' grid as it is (tz-lookup.js: base,
//    starts, tree, walked in the shader), a table per zone (colour, offset, the same date's veil,
//    the search's match), the light pollution's coarse grid and, zoomed in, its tiles (an array of
//    LPGL_LAYERS, those in view).
//  - While moving, when frames come late, the disc's resolution goes down a step (LPGL_SCALES) if
//    that helps (_locPickGlPace); at rest always full.
//  - Daylight (render-locpick-daylight.js): Day length, Sunrise and Sunset per pixel from the date's
//    hourly Sun table (_dlSunTable), step by step as _dlEventOne, so there is no grid between; the
//    lines from the value's slope on the screen. The year view from a table of its band per latitude
//    row and kind of clock changes (_locPickGlYear). The night: the four caps round the antisolar point.
//  - The areas of the time zones' labels are the only thing made per pixel on the CPU
//    (_locPickIndexSync): at rest, in slices of LPGL_SLICE_MS, dropped when the globe moves again.
const LPGL_SCALES = [1, 0.75, 0.55], LPGL_SLOW_MS = 24, LPGL_PACE_N = 20, LPGL_MAX_PX = 4000000;
const LPGL_LAYERS = 96, LPGL_TILE_N = 400;   // the light pollution's tiles: 10° of 1/40° cells
const LPGL_LP_FINE_PX = 1.6;                 // the tiles once a coarse cell spans this many CSS px
const LPGL_LABEL_PX = 160000, LPGL_SLICE_MS = 6;
const _locPickGl = { load: null, n: 0, asked: 0, off: false, on: false, gl: null, failed: false, cv: null, prog: null, u: null, tex: {}, key: null, lutKey: null,
  level: 0, waits: [], tried: 0, settled: false, layers: new Map(), tick: 0, wantKey: null, want: [] };
// The towns' lights in the night (over the time zones, the Eclipse map's too, and Daylight): the light pollution's coarse grid (0.1°) as a brightness
// 0 to 1 in one filtered texture with its smaller copies, warm and added over the night's shade, more
// with each step of the twilight; never full, so the layer stays the subject.
// The sky at LPGL_LIGHTS_SQM[0] mag/arcsec² or darker gives none, at [1] the most, between them
// the share to the power LPGL_LIGHTS_POW (only the towns shine, not all their surroundings)
const LPGL_LIGHTS_SQM = [21.6, 18.2], LPGL_LIGHTS_POW = 1.3;
const LPGL_LIGHTS_STEP = [0.08, 0.20, 0.27, 0.30];   // added after sunset, civil, nautical, astronomical twilight
const LPGL_SHADOW_A = 0.85;   // the Eclipse map: the Moon's shadow where the Sun is wholly covered (by its covered share elsewhere)
const LPGL_LIGHTS_RGB = [[255, 150, 60], [255, 236, 200]];   // the faint and the brightest
const LPGL_VS = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
const _locPickGlFS = () => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D; precision highp usampler2DArray;
uniform vec3 uE, uN, uC; uniform vec2 uAt, uMid; uniform int uFlat;   // uFlat: the map (render-locpick-map.js), uMid its centre's longitude [deg] and y
 uniform float uR, uQ, uH, uTexPx, uEcl; uniform vec3 uSea, uLand;
uniform int uMatch, uZones, uNZ, uLines, uDate, uHatch, uLp;   // uLp: 0 off, 1 coarse, 2 tiles, 3 tiles blended
uniform ivec2 uLpN; uniform vec4 uLpBox;               // the coarse grid: size; lon0, top, 1 / step
uniform sampler2D tLand, tLut, tLpRgb; uniform usampler2D tBase, tStarts, tTree, tLp, tLpIdx; uniform usampler2DArray tLpTiles;
uniform int uDl, uDlLocal, uDlPick, uNight, uDst, uLpHi; uniform float uDlOff, uLight, uDstPx;   // uDl: 1 sunrise, 2 sunset, 3 day length, 4 the year view
uniform vec4 uSun[51]; uniform vec3 uSubsolar;          // the Sun per UT hour from -13: sin, cos of the declination, sin of the horizon's altitude, equation of time
uniform int uLights; uniform vec4 uLightsBox; uniform sampler2D tLights;   // the towns' lights: lon0, top, 1 / width, 1 / height [deg]
uniform sampler2D tDlPal, tDst; uniform usampler2D tDlYear;
uniform int uShadow; uniform vec4 uBe, uBeL; uniform float uMu;   // the Moon's shadow: x, y, sin and cos of d; l1, l2, tan f1, tan f2; mu [rad]
out vec4 o;
const float DEG = 57.29577951308232, PI = 3.14159265358979, YMAX = ${LPM_YMAX.toFixed(8)};
vec3 at(vec2 p, out float rr) {   // latitude, longitude, the height toward the eye; rr over 1 off the Earth
  if (uFlat == 1) {
    vec2 q = (p - uAt) / uR; float y = uMid.y - q.y;
    rr = abs(q.x) > PI || abs(y) > YMAX ? 2.0 : 0.0;
    return vec3(2.5 * (atan(exp(0.8 * clamp(y, -YMAX, YMAX))) - PI / 4.0) * DEG, mod(uMid.x + q.x * DEG + 180.0, 360.0) - 180.0, 1.0);
  }
  float u = (p.x - uAt.x) / uR, v = -(p.y - uAt.y) / uR; rr = u * u + v * v;
  float z = sqrt(max(0.0, 1.0 - rr));
  vec3 P = u * uE + v * uN + z * uC;
  return vec3(atan(P.z, length(P.xy)) * DEG, atan(P.y, P.x) * DEG, z);
}
uint tree(uint i) { return texelFetch(tTree, ivec2(int(i & 2047u), int(i >> 11u)), 0).r; }
int zone(vec2 ll) {   // _tzIndexAt; at sea (or an unknown zone) uNZ + the nautical band 0..24
  float x = ll.y + 180.0, y = ll.x + 90.0;
  int ix = clamp(int(floor(x)), 0, 359), iy = clamp(int(floor(y)), 0, 179);
  uint s = texelFetch(tBase, ivec2(ix, iy), 0).r;
  if (s >= 32768u) {
    uint k = s - 32768u, off = texelFetch(tStarts, ivec2(int(k & 2047u), int(k >> 11u)), 0).r, b = 0u;
    vec2 f = vec2(x - float(ix), y - float(iy));
    for (int n = 0; n < 12; n++) {
      f *= 2.0; vec2 c = step(1.0, f); f -= c;
      s = tree(off + 4u * b + uint(c.y) * 2u + uint(c.x));
      if (s < 32768u) break;
      b = s - 32768u;
    }
  }
  if (s > 0u && s < 32768u && texelFetch(tLut, ivec2(int(s), 1), 0).r > 0.5) return int(s);
  return uNZ + int(clamp(floor(ll.y / 15.0 + 0.5), -12.0, 12.0)) + 12;
}
float hours(int z) { return texelFetch(tLut, ivec2(z, 1), 0).g * 63.75 - 12.0; }   // quarters from -12 h
uint lpCell(int x, int y) {   // a 1/40° cell from the tiles, 255 for none
  x = (x + 14400) % 14400; y = clamp(y, 0, 7199);
  uint l = texelFetch(tLpIdx, ivec2(x / 400, y / 400), 0).r;
  return l == 0u ? 255u : texelFetch(tLpTiles, ivec3(x % 400, y % 400, int(l) - 1), 0).r;
}
float lp(vec2 ll) {   // the stored value, -1 for none
  if (uLp > 1) {
    vec2 g = vec2((ll.y + 180.0) * 40.0, (90.0 - ll.x) * 40.0);
    uint near = lpCell(int(floor(g.x)), int(floor(g.y)));
    bool have = texelFetch(tLpIdx, ivec2(int(floor(g.x)) % 14400 / 400, clamp(int(floor(g.y)), 0, 7199) / 400), 0).r != 0u;
    if (have) {
      if (uLp == 3) {
        vec2 h = g - 0.5, c = floor(h), t = h - c; int x = int(c.x), y = int(c.y);
        uint a = lpCell(x, y), b = lpCell(x + 1, y), d = lpCell(x, y + 1), e = lpCell(x + 1, y + 1);
        if (a != 255u && b != 255u && d != 255u && e != 255u) return mix(mix(float(a), float(b), t.x), mix(float(d), float(e), t.x), t.y);
      }
      return near == 255u ? -1.0 : float(near);
    }
  }
  ivec2 c = ivec2(floor(vec2((ll.y - uLpBox.x) * uLpBox.z, (uLpBox.y - ll.x) * uLpBox.z)));
  if (c.x < 0 || c.y < 0 || c.x >= uLpN.x || c.y >= uLpN.y) return -1.0;
  uint v = texelFetch(tLp, c, 0).r;
  return v == 255u ? -1.0 : float(v);
}
// ── Daylight, as _dlEventOne (daylight-model.js)
vec4 sun(float h) { float x = h + 13.0; int i = clamp(int(floor(x)), 0, 49); return mix(uSun[i], uSun[i + 1], x - float(i)); }
float arc(float X) { return atan(sqrt(max(0.0, (1.0 - X) * (1.0 + X))), X) * 3.819718634205488; }
float halfDay(float sp, float cp, float base, float th) {
  vec4 s = sun(th - base); float X = (s.z - sp * s.x) / (cp * s.y);
  return X <= -1.0 ? 12.0 : X >= 1.0 ? 0.0 : arc(X);
}
float event(float sp, float cp, float base, float lh, float X, float sg) {
  if (X <= -1.0) return 12.0 + 12.0 * sg - base;
  if (X >= 1.0) return 12.0 - base;
  float t = 12.0 + sg * arc(X);
  t = 12.0 + sg * halfDay(sp, cp, base, t);
  t = 12.0 + sg * halfDay(sp, cp, base, t);
  return t - sun(t - base).w / 60.0 - lh;
}
int yearBand(int row, int z) {
  int k = uDlLocal == 1 ? int(texelFetch(tLut, ivec2(z, 2), 0).g * 255.0 + 0.5) : 0;
  return int(texelFetch(tDlYear, ivec2(clamp(row, 0, 360), k), 0).r);
}
int dlBand(float ut, float X, float lat, int z) {   // 250 polar day, 251 polar night
  if (uDl == 4) return yearBand(int(floor((lat + 90.0) * 2.0 + 0.5)), z);
  if (uDl == 3) return clamp(int(floor(ut)), 0, 23);
  if (X <= -1.0) return 250;
  if (X >= 1.0) return 251;
  return min(47, int(mod((ut + (uDlLocal == 1 ? hours(z) : uDlOff)) * 2.0, 48.0)));
}
float line(float d) { return clamp((0.5 - d) * uQ + 0.5, 0.0, 1.0); }   // 1 CSS px wide, d [CSS px] from its middle
void main() {
  vec2 p = vec2(gl_FragCoord.x / uQ, uH - gl_FragCoord.y / uQ);
  float rr; vec3 L = at(p, rr);
  float edge = clamp((1.0 - sqrt(rr)) * uR * uQ + 0.5, 0.0, 1.0);
  if (uFlat == 1) { vec2 q = (p - uAt) / uR; edge = clamp((min(PI - abs(q.x), YMAX - abs(uMid.y - q.y))) * uR * uQ + 0.5, 0.0, 1.0); }
  // what the lines take the slope of, before any return (the slopes need the pixel's neighbours)
  float ut = 0.0, X = 0.0, row = (L.x + 90.0) * 2.0 + 0.5, sunUp = 0.0;
  if (uDl > 0 && uDl < 4) {
    float sp = sin(L.x / DEG), cp = max(cos(L.x / DEG), 1e-5), lh = L.y / 15.0, base = sun(12.0 - lh).w / 60.0 + lh;
    vec4 s = sun(12.0 - base); X = (s.z - sp * s.x) / (cp * s.y);
    ut = uDl == 1 ? event(sp, cp, base, lh, X, -1.0) : uDl == 2 ? event(sp, cp, base, lh, X, 1.0)
      : event(sp, cp, base, lh, X, 1.0) - event(sp, cp, base, lh, X, -1.0);
  }
  if (uNight == 1 && uFlat == 1) sunUp = dot(vec3(cos(L.x / DEG) * vec2(cos(L.y / DEG), sin(L.y / DEG)), sin(L.x / DEG)), uSubsolar);
  else if (uNight == 1) { vec2 e = (p - uAt) / uR; sunUp = dot(e.x * uE - e.y * uN + L.z * uC, uSubsolar); }
  vec2 gu = vec2(dFdx(ut), dFdy(ut)), gX = vec2(dFdx(X), dFdy(X)), gr = vec2(dFdx(row), dFdy(row)), gs = vec2(dFdx(sunUp), dFdy(sunUp));
  if (uDl < 3) gu -= 24.0 * floor(gu / 24.0 + 0.5);   // over the date line the hour starts again
  if (edge <= 0.0) { o = vec4(0.0); return; }
  float f = textureLod(tLand, vec2((L.y + 180.0) / 360.0, (90.0 - L.x) / 180.0), 0.0).r;
  float hw = clamp(0.5 * uTexPx / max(L.z, 0.15), 0.03, 0.5);
  float a = smoothstep(0.5 - hw, 0.5 + hw, f);
  vec3 c = mix(uSea, uLand, a);
  int z = 0;
  if (uZones == 1 || uDlLocal == 1) z = zone(L.xy);
  if (uZones == 1) {
    vec4 t = texelFetch(tLut, ivec2(z, 0), 0);
    c = mix(c, t.rgb, mix(${LOC_PICK_ZONE_ALPHA.sea.toFixed(3)}, ${LOC_PICK_ZONE_ALPHA.land.toFixed(3)}, a) * uEcl);
    if (uHatch == 1 && t.a > 0.5 && mod(p.x + p.y, ${LOC_PICK_ZONE_HATCH_PX.toFixed(1)}) < ${(LOC_PICK_ZONE_HATCH_PX / 3).toFixed(1)}) c *= 0.62;
  }
  int cls = 0;
  if (uLp > 0) {
    float v = lp(L.xy);
    vec4 t = v < 0.0 ? vec4(0.0) : texelFetch(tLpRgb, ivec2(int(min(254.0, floor(v + 0.5))), 0), 0);
    cls = int(t.a * 255.0 + 0.5);
    if (v >= 0.0) c = mix(c, t.rgb, ${LOC_PICK_LP_ALPHA.toFixed(3)});
  }
  c *= 0.62 + 0.38 * L.z;
  const vec3 dark = vec3(6.0, 8.0, 12.0) / 255.0;
  vec3 tow = vec3(1.0 - uLight);   // the lines' and the picked hatching's: white, black in the light theme
  float hatch = mod(p.x + p.y, ${LOC_PICK_PICK_HATCH_PX.toFixed(1)}) < 1.0 ? mix(${LOC_PICK_PICK_HATCH_ALPHA.dark.toFixed(3)}, ${LOC_PICK_PICK_HATCH_ALPHA.light.toFixed(3)}, uLight) : 0.0;
  if (uLp > 0 && uLpHi > 0) c = cls == uLpHi ? mix(c, tow, hatch) : mix(c, dark, ${LOC_PICK_ZONE_DIM.toFixed(3)});
  if (uZones == 1) {
    if (uLines == 1) {
      float h = hours(z), k = 1.0, d = max(1.0 / uQ, 0.7), r2;
      for (int i = 0; i < 2; i++) {
        vec3 M = at(p + (i == 0 ? vec2(d, 0.0) : vec2(0.0, d)), r2);
        if (r2 > 1.0) continue;
        int m = zone(M.xy);
        if (m == z) continue;
        float hm = hours(m);
        if (uDate == 1 && abs(hm - h) > 12.0) continue;
        if (abs(hm - h) > 0.1) k = min(k, 0.45); else if (m < uNZ && z < uNZ) k = min(k, 0.8);
      }
      c *= k;
      if (uDate == 1 && abs(L.y) > 135.0) for (int i = 0; i < 4; i++) {   // 2 px wide: from either side
        vec3 M = at(p + (i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0)), r2);
        if (r2 <= 1.0 && abs(hours(zone(M.xy)) - h) > 12.0) c = vec3(0.0);
      }
    }
    vec4 t = texelFetch(tLut, ivec2(z, 1), 0);
    if (t.b > 0.5) c = mix(c, dark, ${LOC_PICK_ZONE_VEIL.toFixed(3)});
    if (t.a > 0.5) c = mix(c, dark, ${LOC_PICK_ZONE_DIM.toFixed(3)});
    if (uDst == 1) {   // the sign of the zone's state: its cell in the tile
      int k = int(texelFetch(tLut, ivec2(z, 2), 0).r * 255.0 + 0.5);
      if (k > 0) {
        ivec2 g = ivec2(floor(mod(p, ${LOC_PICK_ZONE_DST_CELL.toFixed(1)}) * uDstPx / ${LOC_PICK_ZONE_DST_CELL.toFixed(1)}));
        vec4 s = texelFetch(tDst, ivec2(g.x + (k - 1) * int(uDstPx), g.y), 0);
        c = mix(c, s.rgb, s.a);
      }
    }
  }
  if (uDl > 0) {
    int b = dlBand(ut, X, L.x, z);
    float cov = 0.0;
    if (uDl == 4) {
      float fr = fract(row); int r0 = int(floor(row)), r1 = fr < 0.5 ? r0 - 1 : r0 + 1;
      if (r1 >= 0 && r1 <= 360 && yearBand(r1, z) != b) cov = line(min(fr, 1.0 - fr) / max(length(gr) * uQ, 1e-9));
    } else {
      if (b < 250) {
        float T = uDl == 3 ? ut : (ut + (uDlLocal == 1 ? hours(z) : uDlOff)) * 2.0, n = floor(T + 0.5);
        float g = max(length(gu) * uQ * (uDl == 3 ? 1.0 : 2.0), 1e-9);
        if (uDl != 3 || (n >= 1.0 && n <= 23.0)) cov = line(abs(T - n) / g) * min(1.0, 0.7 / g);   // lines too dense to tell apart fade
      }
      if (uDl != 3) cov = max(cov, line(abs(abs(X) - 1.0) / max(length(gX) * uQ, 1e-9)));
    }
    if (uDlLocal == 1 && uLines == 1) for (int i = 0; i < 2; i++) {   // the zones' borders, where the band changes
      float d = max(1.0 / uQ, 1.0), r2;
      vec3 M = at(p + (i == 0 ? vec2(d, 0.0) : vec2(0.0, d)), r2);
      if (r2 > 1.0) continue;
      int m = zone(M.xy);
      if (m != z && dlBand(ut, X, L.x, m) != b) cov = 1.0;
    }
    vec4 t = texelFetch(tDlPal, ivec2(b, 0), 0);
    bool pick = uDlPick == 1 && t.a > 0.5;
    vec3 k = t.rgb;
    if (b >= 250 && mod(p.x + p.y, ${LOC_PICK_ZONE_HATCH_PX.toFixed(1)}) < 1.0) k = mix(k, vec3(1.0), 0.7);
    float al = uDlPick == 0 || pick ? ${LOC_PICK_DL_ALPHA.toFixed(3)} : ${LOC_PICK_DL_DIM_ALPHA.toFixed(3)};
    bool image = uDlLocal == 1 || uDl == 4;   // the lines in the band's own colour there, over all of it elsewhere
    if (image) { k = mix(k, tow, ${LOC_PICK_DL_LINE_MIX.toFixed(3)} * cov); al = mix(al, ${LOC_PICK_DL_ALPHA.toFixed(3)}, cov); }
    c = mix(c, k, al);
    if (pick && b < 250) c = mix(c, tow, hatch);
    if (!image) c = mix(c, tow, mix(0.35, 0.45, uLight) * cov);
  }
  bool found = uMatch == 1 && uZones == 1 && texelFetch(tLut, ivec2(z, 1), 0).a < 0.5;   // the search's match: no night over it
  if (uNight == 1 && !found) {
    float g = max(length(gs) * uQ, 1e-9);
    vec4 sh = vec4(${LOC_PICK_DL_NIGHT_H.map((h) => Math.sin(h * D2R_LP).toFixed(8)).join(', ')});
    vec4 cov = clamp((sh - sunUp) / g * uQ + 0.5, 0.0, 1.0);
    for (int i = 0; i < 4; i++) c = mix(c, dark, ${LOC_PICK_DL_NIGHT_A.toFixed(3)} * cov[i]);
    if (uLights == 1 && cov.x > 0.0) {
      vec2 g = vec2(L.y - uLightsBox.x, uLightsBox.y - L.x) * uLightsBox.zw;
      if (g.y > 0.0 && g.y < 1.0) {
        float lod = log2(max(1.0, DEG / (uR * uQ) * uLightsBox.z * float(textureSize(tLights, 0).x)));
        float t = textureLod(tLights, g, lod).r, k = dot(cov, vec4(${LPGL_LIGHTS_STEP.map(v => v.toFixed(3)).join(', ')})) * (0.62 + 0.38 * L.z);
        if (uMatch == 1 && uZones == 1 && texelFetch(tLut, ivec2(z, 1), 0).a > 0.5) k *= ${(1 - LOC_PICK_ZONE_DIM).toFixed(3)};   // outside the search's match
        vec3 s = mix(vec3(${LPGL_LIGHTS_RGB[0].map(v => (v / 255).toFixed(3)).join(', ')}), vec3(${LPGL_LIGHTS_RGB[1].map(v => (v / 255).toFixed(3)).join(', ')}), t);
        c += (1.0 - c) * s * t * k;
      }
    }
  }
  if (uShadow == 1) {   // as _eclipseLocalCirc and _eclipseObscuration (render-eclipse.js), for every pixel
    const float F = 1.0 - 1.0 / 298.257;
    vec2 s = normalize(vec2(cos(L.x / DEG), F * sin(L.x / DEG))) * vec2(1.0, F);
    float H = uMu + L.y / DEG, zeta = s.y * uBe.z + s.x * cos(H) * uBe.w;
    float m = length(uBe.xy - vec2(s.x * sin(H), s.y * uBe.w - s.x * cos(H) * uBe.z));
    float L1 = uBeL.x - zeta * uBeL.z, L2 = uBeL.y - zeta * uBeL.w, r1 = 0.5 * (L1 + L2), r2 = 0.5 * (L1 - L2), ob = 0.0;
    if (m <= abs(r1 - r2)) ob = min(1.0, r2 * r2 / (r1 * r1));
    else if (m < L1) {
      float a = (m * m - r2 * r2 + r1 * r1) / (2.0 * m), b = m - a;
      ob = (r1 * r1 * acos(clamp(a / r1, -1.0, 1.0)) - a * sqrt(max(0.0, r1 * r1 - a * a))
        + r2 * r2 * acos(clamp(b / r2, -1.0, 1.0)) - b * sqrt(max(0.0, r2 * r2 - b * b))) / (PI * r1 * r1);
    }
    c = mix(c, dark, ${LPGL_SHADOW_A.toFixed(3)} * ob * smoothstep(-0.1, 0.0, zeta));   // fades out past the terminator
  }
  if (uMatch == 1 && uZones == 1 && !found) for (int i = 0; i < 4; i++) {   // ... and a light outline round it
    float r2, a = (float(i) + 0.5) * PI / 2.0; vec3 M = at(p + 2.0 * vec2(cos(a), sin(a)), r2);
    if (r2 <= 1.0 && texelFetch(tLut, ivec2(zone(M.xy), 1), 0).a < 0.5) { c = vec3(1.0); break; }
  }
  o = vec4(c * edge, edge);
}`;
// The context when the program is ready, else null: its loading started in the background (gl-load.js).
// Meanwhile the disc is left out (_locPickGlHold), after LPGL_HOLD_MS the processor draws it.
const LPGL_HOLD_MS = 8000;
function _locPickGlHold() {
  const S = _locPickGl;
  return !!S.load && !S.gl && !S.failed && !S.off && performance.now() - S.asked < LPGL_HOLD_MS;
}
function _locPickGlInit() {
  const S = _locPickGl;
  if (!S.gl && !S.failed) _locPickGlLoad();
  return S.gl;
}
function _locPickGlLoad() {
  const S = _locPickGl;
  if (S.load) return;
  const n = S.n, live = () => { if (S.n !== n) throw new Error('the context was lost'); };
  S.asked = performance.now();
  setTimeout(() => { if (!S.gl && _locPick.open) _locPickRequest(); }, LPGL_HOLD_MS + 50);
  S.load = (async () => {
    try {
      if (!S.cv) {
        const cv = S.cv = document.createElement('canvas');
        cv.id = 'locPickGl';
        document.getElementById('locPickCanvas').before(cv);
        cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.n++; S.load = null; S.gl = null; S.failed = true; S.on = false; _busySet('globe', 'gl', null); if (_locPick.open) _locPickRequest(); });
        cv.addEventListener('webglcontextrestored', () => { S.failed = false; if (_locPick.open) _locPickRequest(); });
      }
      const gl = S.cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
      if (!gl) throw new Error('no WebGL 2');
      _busySet('globe', 'gl', 'PREPARING GLOBE');
      const TX = ['tLand', 'tLut', 'tLpRgb', 'tDlPal', 'tDst', 'tDlYear', 'tBase', 'tStarts', 'tTree', 'tLp', 'tLpIdx', 'tLpTiles', 'tLights'];
      const P = (await _glPrograms(gl, LPGL_VS, { globe: [_locPickGlFS(), TX] }, live, null, true)).globe;
      gl.bindVertexArray(gl.createVertexArray());
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      S.u = P.u;
      // a unit per texture, each with something in it: a sampler of the wrong type fails every draw
      S.tex = {}; S.units = {};
      TX.forEach((t, i) => {
        S.units[t] = i;
        if (t === 'tLpTiles') return;
        if (i < 5 || t === 'tLights') _locPickGlTex(gl, t, gl.RGBA8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        else _locPickGlTex(gl, t, gl.R8UI, 1, 1, gl.RED_INTEGER, gl.UNSIGNED_BYTE, new Uint8Array(1));
      });
      _locPickGlTiles(gl, 1, 1);
      Object.assign(S, { gl, landOf: null, tzOf: null, lpOf: null, lightsOf: null, lutKey: null, key: null, tilesOn: false, palKey: null, yearKey: null, year: null, dstKey: null });
      S.layers.clear();
    } catch (e) {
      if (S.n !== n) return;
      console.warn('Globe: drawn without the graphics card: ' + e.message);
      S.failed = true; S.gl = null;
    }
    _busySet('globe', 'gl', null);
    if (_locPick.open) _locPickRequest();
  })();
}
function _locPickGlTex(gl, name, fmt, w, h, f, type, data, linear) {
  const S = _locPickGl;
  gl.activeTexture(gl.TEXTURE0 + S.units[name]);
  if (S.tex[name]) gl.deleteTexture(S.tex[name]);
  gl.bindTexture(gl.TEXTURE_2D, S.tex[name] = gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, linear ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, f, type, data);
}
function _locPickGlTiles(gl, n, layers) {
  const S = _locPickGl;
  gl.activeTexture(gl.TEXTURE0 + S.units.tLpTiles);
  if (S.tex.tLpTiles) gl.deleteTexture(S.tex.tLpTiles);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, S.tex.tLpTiles = gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8UI, n, n, layers);
}
// The towns' lights: the coarse grid as brightness (LPGL_LIGHTS_*)
function _locPickGlLights(gl) {
  const S = _locPickGl, C = _lp.coarse, [d, b] = LPGL_LIGHTS_SQM, lut = new Uint8Array(256);
  if (S.lightsOf === C) return;
  for (let v = 0; v < LP_NODATA; v++) lut[v] = Math.round(255 * Math.pow(Math.max(0, Math.min(1, (d - LP_Q_MIN - v * LP_Q_STEP) / (d - b))), LPGL_LIGHTS_POW));
  const a = new Uint8Array(C.v.length);
  for (let i = 0; i < a.length; i++) a[i] = lut[C.v[i]];
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  _locPickGlTex(gl, 'tLights', gl.R8, C.nx, C.ny, gl.RED, gl.UNSIGNED_BYTE, a, true);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  S.lightsOf = C; S.key = null;
}
// The data in the shader's textures, each uploaded once as it comes in
function _locPickGlData(gl, offs, lpOn) {
  const S = _locPickGl, max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (S.landOf !== _nsGlobeTex) {
    const { w, h, data: T } = _nsGlobeTex, span = NS_GLOBE_LAND[0] - NS_GLOBE_OCEAN[0], a = new Uint8Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(255, Math.round((T[4 * i] - NS_GLOBE_OCEAN[0]) / span * 255)));
    _locPickGlTex(gl, 'tLand', gl.R8, w, h, gl.RED, gl.UNSIGNED_BYTE, a, true);
    S.landOf = _nsGlobeTex; S.key = null;
  }
  const G = offs ? _tzGrid.data : null;
  if (G && S.tzOf !== G) {
    const rows = (A) => { const h = Math.ceil(A.length / 2048), B = new A.constructor(2048 * h); B.set(A); return [h, B]; };
    const [sh, sd] = rows(G.starts), [th, td] = rows(G.tree);
    _locPickGlTex(gl, 'tBase', gl.R16UI, G.nx, G.ny, gl.RED_INTEGER, gl.UNSIGNED_SHORT, G.base);
    _locPickGlTex(gl, 'tStarts', gl.R32UI, 2048, sh, gl.RED_INTEGER, gl.UNSIGNED_INT, sd);
    _locPickGlTex(gl, 'tTree', gl.R16UI, 2048, th, gl.RED_INTEGER, gl.UNSIGNED_SHORT, td);
    S.tzOf = G; S.lutKey = null; S.key = null;
  }
  if (lpOn && S.lpOf !== _lp.coarse) {
    const C = _lp.coarse;
    if (C.nx > max || C.ny > max) return false;
    _locPickGlTex(gl, 'tLp', gl.R8UI, C.nx, C.ny, gl.RED_INTEGER, gl.UNSIGNED_BYTE, C.v);
    const L = _locPickLpLut().rgb, a = new Uint8Array(256 * 4);
    for (let b = 0; b < 255; b++) for (let k = 0; k < 3; k++) a[4 * b + k] = Math.round(L[3 * b + k]);
    for (let b = 0; b < 255; b++) a[4 * b + 3] = _locPickLpLut().cls[b];   // and its class
    _locPickGlTex(gl, 'tLpRgb', gl.RGBA8, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, a);
    S.lpOf = C; S.key = null;
  }
  return true;
}
// The table per zone, then per nautical band: its colour and hatching; whether the browser knows it,
// its offset, whether it is under the same date's veil or outside the search's match; its DST state
// (dst, _locPickZoneDstStates) and its kind of clock changes in the year view (Y, _locPickGlYear)
let _locPickGlMatchN = 0;
function _locPickGlLut(gl, offs, dst, Y) {
  const S = _locPickGl, G = _tzGrid.data, D = _locPickDays(G), M = typeof _tzs !== 'undefined' ? _tzs.match : null;
  if (S.match !== M) { S.match = M; _locPickGlMatchN++; }
  const key = [offs.sig, D.dateMs === null ? '' : D.sig, _locPickGlMatchN, dst ? dst.sig : '', Y ? Y.key : ''].join('|');
  if (S.lutKey === key) return;
  const nz = G.zones.length + 1, n = nz + 25, a = new Uint8Array(n * 12);
  for (let i = 1; i < n; i++) {
    const sea = i >= nz, h = sea ? i - nz - 12 : offs.off[i];
    if (h !== h) continue;
    const c = _locPickZoneRGB(h), o = 4 * i, q = 4 * (n + i);
    for (let k = 0; k < 3; k++) a[o + k] = Math.round(c[k]);
    a[o + 3] = Math.abs(h - Math.round(h)) > 1e-6 ? 255 : 0;
    a[q] = 255; a[q + 1] = Math.round((h + 12) * 4);
    a[q + 2] = D.dateMs !== null && _tzDayAt(D.dateMs, h) !== D.pinDay ? 255 : 0;
    a[q + 3] = M && !(M.kind === 'offset' ? h === M.value : M.zones.has(sea ? 0 : i)) ? 255 : 0;
  }
  for (let i = 1; i < nz; i++) {
    if (offs.off[i] !== offs.off[i]) continue;
    if (dst) a[4 * (2 * n + i)] = dst.codes[i];
    if (Y) a[4 * (2 * n + i) + 1] = Y.zone[i];
  }
  _locPickGlTex(gl, 'tLut', gl.RGBA8, n, 3, gl.RGBA, gl.UNSIGNED_BYTE, a);
  S.lutKey = key; S.nz = nz; S.key = null;
}
// Daylight's colours: per band code its colour and whether the legend picks it
function _locPickGlPal(gl, D, hi) {
  const S = _locPickGl, key = [D.mode, D.base, D.year ? 'y' : '', _locPickDlHiKey(hi)].join('|');
  if (S.palKey === key) return;
  const a = new Uint8Array(256 * 4), m = _locPickDlLocalPicked(hi), nb = D.year ? DL_YEAR_BANDS : D.mode === 'length' ? 24 : 48;
  for (let b = 0; b < 252; b++) {
    const c = b < nb ? (D.year ? _dlYearColor(b) : _dlColor(D.mode, b, D.base))
      : b === LOC_PICK_DL_PD ? LOC_PICK_DL_POLAR.day : b === LOC_PICK_DL_PN ? LOC_PICK_DL_POLAR.night : [0, 0, 0];
    a[4 * b] = c[0]; a[4 * b + 1] = c[1]; a[4 * b + 2] = c[2]; a[4 * b + 3] = m && m[b] ? 255 : 0;
  }
  _locPickGlTex(gl, 'tDlPal', gl.RGBA8, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, a);
  S.palKey = key; S.key = null;
}
// The year view's bands: a line per kind of clock changes (the zones that share a _dlYearZoneDst sig;
// line 0 none: the sea, and every place in UTC and the Location's time), a band code per latitude row
// (_dlYearExtreme). { key, zone: the line per zone index }
function _locPickGlYear(gl, D) {
  const S = _locPickGl, local = D.base === 'local', key = [D.mode, D.kind, D.year, local].join('|');
  if (S.yearKey === key) return S.year;
  const T = _dlYearTable(D.mode, D.year), G = _tzGrid.data, rows = DL_GRID.ny, kinds = [null], bySig = new Map(), zone = new Uint8Array(G.zones.length + 1);
  if (local) G.zones.forEach((z, i) => {
    const d = _dlYearZoneDst(z, D.year);
    if (!d) return;
    if (!bySig.has(d.sig) && kinds.length < 256) { bySig.set(d.sig, kinds.length); kinds.push(d); }
    zone[i + 1] = bySig.get(d.sig) || 0;
  });
  const a = new Uint8Array(rows * kinds.length);
  kinds.forEach((d, k) => {
    for (let r = 0; r < rows; r++) {
      const e = _dlYearExtreme(D.mode, D.kind, D.year, r, d), md = e ? T.md[e.day] : 0;
      a[k * rows + r] = e ? _dlYearBandOf(Math.floor(md / 100), md % 100) : T.none[r] === 1 ? LOC_PICK_DL_PD : LOC_PICK_DL_PN;
    }
  });
  _locPickGlTex(gl, 'tDlYear', gl.R8UI, rows, kinds.length, gl.RED_INTEGER, gl.UNSIGNED_BYTE, a);
  S.yearKey = key; S.key = null;
  return (S.year = { key, zone });
}
// The DST signs: a cell of each state side by side, at the screen's resolution; the middle one of
// 3 x 3 drawn, so what reaches over from the neighbours is in it
function _locPickGlDst(gl, res) {
  const S = _locPickGl, n = Math.round(LOC_PICK_ZONE_DST_CELL * res);
  if (S.dstKey === n) return;
  const cv = document.createElement('canvas'), c = LOC_PICK_ZONE_DST_CELL;
  cv.width = 3 * n; cv.height = n;
  const x = cv.getContext('2d');
  for (let t = 1; t <= 3; t++) x.drawImage(_locPickZoneDstGlyphs(t, 3 * c, 3 * c, n / c), n, n, n, n, (t - 1) * n, 0, n, n);
  _locPickGlTex(gl, 'tDst', gl.RGBA8, 3 * n, n, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(x.getImageData(0, 0, 3 * n, n).data.buffer));
  S.dstKey = n; S.key = null;
}
// The light pollution's tiles in view: those in memory to the graphics card, the others asked for at
// rest (loading and decoding them while moving would hold the frames up)
function _locPickGlLpTiles(gl, V, w, h) {
  const S = _locPickGl, vk = [V.R, !!V.flat, w, h, _locPick.lon0, _locPick.lat0].join('|');
  if (S.wantKey !== vk) {
    const want = new Set(), nx = 32, ny = 24;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const p = _locPickUnproject(V, w * i / nx, h * j / ny);
      if (p) want.add(_lpTileKey(Math.min(89.99, p.lat), Math.min(179.99, p.lon)));
    }
    S.wantKey = vk; S.want = [...want];
  }
  if (!S.tilesOn) { _locPickGlTiles(gl, LPGL_TILE_N, LPGL_LAYERS); S.tilesOn = true; S.layers.clear(); }
  S.tick++;
  let changed = false;
  for (const k of S.want) { const L = S.layers.get(k); if (L) L.used = S.tick; }
  for (const k of S.want) {
    if (S.layers.has(k)) continue;
    const t = _lp.tiles[k];
    if (!t) {
      if (!_locPick.moving && _lp.index && _lp.index.tiles.indexOf(k) >= 0 && !_lp.failed[_lpTileFile(k)])
        _lpLoadTile(k).then((r) => { if (r && _locPick.open) _locPickRequest(); });
      continue;
    }
    if (t.nx !== LPGL_TILE_N || t.ny !== LPGL_TILE_N) continue;
    let n = S.layers.size;
    if (n >= LPGL_LAYERS) {   // the longest unseen goes; none when all are in view (the coarse grid there)
      let old = null;
      for (const [q, L] of S.layers) if (L.used < S.tick && (!old || L.used < old[1].used)) old = [q, L];
      if (!old) break;
      n = old[1].n; S.layers.delete(old[0]);
    }
    gl.activeTexture(gl.TEXTURE0 + S.units.tLpTiles);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, n, LPGL_TILE_N, LPGL_TILE_N, 1, gl.RED_INTEGER, gl.UNSIGNED_BYTE, t.v);
    S.layers.set(k, { n, used: S.tick, x: Math.round((t.lon0 + 180) / 10), y: Math.round((80 - t.lat0) / 10) });
    changed = true;
  }
  if (changed) {
    const a = new Uint8Array(36 * 18);
    for (const L of S.layers.values()) a[L.y * 36 + L.x] = L.n + 1;
    _locPickGlTex(gl, 'tLpIdx', gl.R8UI, 36, 18, gl.RED_INTEGER, gl.UNSIGNED_BYTE, a);
    S.key = null;
  }
}
// The resolution while moving: after LPGL_PACE_N frames with a median wait (from the request to the
// frame) over LPGL_SLOW_MS a step down is tried, kept when the next ones come clearly sooner; else
// back up and no more tries (a display held at 30 frames a second, as a phone saving its battery)
function _locPickGlPace(wait) {
  const S = _locPickGl;
  if (S.settled) return;
  S.waits.push(wait);
  if (S.waits.length < LPGL_PACE_N) return;
  const med = S.waits.sort((a, b) => a - b)[LPGL_PACE_N >> 1];
  S.waits = [];
  if (S.tried && med > S.tried * 0.85) { S.level--; S.settled = true; return; }
  S.tried = 0;
  if (med <= LPGL_SLOW_MS) return;
  if (S.level < LPGL_SCALES.length - 1) { S.tried = med; S.level++; } else S.settled = true;
}
// Draws the disc; false when it cannot (the caller then draws it itself)
function _locPickGlDraw(w, h, V) {
  const S = _locPickGl, was = S.on;
  S.on = false;
  const gl = !S.off && _nsGlobeTex ? _locPickGlInit() : null;
  const dlZ = _locPickDlNeedsZones() && _locPick.dlBase === 'local', paint = _locPick.zones;
  const G = (paint || dlZ) && typeof _tzGrid !== 'undefined' ? _tzGrid.data : null, offs = G ? _tzModeOffsets(G) : null, lpOn = _locPickLpOn();
  if (!gl || !_locPickGlData(gl, offs, lpOn)) {
    if (S.cv) S.cv.style.display = 'none';
    if (was) { _locPickIndexDrop(); _locPick.cache.key = null; }
    return false;
  }
  S.on = true;
  if (S.cv.style.display) S.cv.style.display = '';
  const D = _locPick.dl ? _locPickDlState() : null, Y = D && D.year ? _locPickGlYear(gl, D) : null, hi = _locPickDlHiBand();
  if (D) _locPickGlPal(gl, D, hi);
  const dst = paint && offs && _locPick.zoneParts.dst ? _locPickZoneDstStates(_tzDateInstant()) : null;
  _locPick.dstSig = dst ? dst.sig : '';
  if (offs) _locPickGlLut(gl, offs, dst, Y && dlZ ? Y : null);
  const sun = _locPickDlNightOn() ? _locPickDlNightSubsolar(_tzDateInstant()) : null, lpHi = lpOn ? _locPickLpHiClass() || 0 : 0;
  const lights = !!sun && typeof _lp !== 'undefined' && !!_lp.coarse && Math.max(_lp.coarse.nx, _lp.coarse.ny) <= gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (lights) _locPickGlLights(gl);
  document.getElementById('locPickWin').classList.toggle('lights', lights);   // their source in the credit
  _locPick.dlNightDrawn = sun ? { s: sun, R: V.R } : null;
  const be = _locPick.ecl && typeof _eclMapShadowNow === 'function' ? _eclMapShadowNow() : null;   // render-eclipse-map.js
  const lt = document.body.classList.contains('light');
  if (_locPick.moving && _locPick.askedAt) _locPickGlPace(performance.now() - _locPick.askedAt);
  _locPick.askedAt = 0;
  const full = Math.min(Math.max(2, window.devicePixelRatio || 1), Math.sqrt(LPGL_MAX_PX / (w * h)));
  if (dst) _locPickGlDst(gl, full);
  const q0 = full * (_locPick.moving ? LPGL_SCALES[S.level] : 1), W = Math.max(1, Math.round(w * q0)), H = Math.max(1, Math.round(h * q0)), q = W / w;
  const fine = lpOn && _lp.coarse.step * D2R_LP * V.R > LPGL_LP_FINE_PX, smooth = fine && 0.025 * D2R_LP * V.R * q > LOC_PICK_LP_SMOOTH_PX;
  if (fine) _locPickGlLpTiles(gl, V, w, h);
  _locPick.lpFine = lpOn ? fine : null; _locPick.lpMode = lpOn ? (smooth ? 'smooth' : 'gradient') : null;
  const P = _locPick.zoneParts, key = [W, H, V.R, !!V.flat, _locPick.lon0, _locPick.lat0, !!offs, paint, lpOn, !!_locPick.ecl, P.dateLine, P.hatch,
    D ? D.key : '', _locPickDlHiKey(hi), sun, lights, lpHi, lt, be ? be.t : ''].join('|');
  if (S.key === key) return true;
  if (S.cv.width !== W || S.cv.height !== H) { S.cv.width = W; S.cv.height = H; }
  const u = S.u, O = NS_GLOBE_OCEAN, L = NS_GLOBE_LAND;
  gl.viewport(0, 0, W, H);
  gl.uniform3fv(u.uE, V.e); gl.uniform3fv(u.uN, V.n); gl.uniform3fv(u.uC, V.c);
  gl.uniform1i(u.uFlat, V.flat ? 1 : 0); gl.uniform2f(u.uMid, V.flat ? V.lon0 : 0, V.flat ? V.yc : 0);
  gl.uniform2f(u.uAt, V.cx, V.cy); gl.uniform1f(u.uR, V.R); gl.uniform1f(u.uQ, q); gl.uniform1f(u.uH, H / q);
  gl.uniform1f(u.uTexPx, _nsGlobeTex.w / (2 * Math.PI) / (q * V.R));
  gl.uniform1f(u.uEcl, _locPick.ecl ? LOC_PICK_ZONE_ALPHA.ecl : 1);
  gl.uniform3f(u.uSea, O[0] / 255, O[1] / 255, O[2] / 255); gl.uniform3f(u.uLand, L[0] / 255, L[1] / 255, L[2] / 255);
  gl.uniform1i(u.uMatch, S.match ? 1 : 0); gl.uniform1i(u.uZones, paint && offs ? 1 : 0); gl.uniform1i(u.uNZ, S.nz || 0);
  gl.uniform1i(u.uLines, _locPick.moving && S.level ? 0 : 1); gl.uniform1i(u.uDate, P.dateLine ? 1 : 0); gl.uniform1i(u.uHatch, P.hatch ? 1 : 0);
  gl.uniform1i(u.uLp, !lpOn ? 0 : !fine ? 1 : smooth ? 3 : 2);
  if (lpOn) { const C = _lp.coarse; gl.uniform2i(u.uLpN, C.nx, C.ny); gl.uniform4f(u.uLpBox, C.lon0, C.lat0 + C.ny * C.step, 1 / C.step, 0); }
  gl.uniform1i(u.uDl, !D ? 0 : D.year ? 4 : D.mode === 'length' ? 3 : D.mode === 'set' ? 2 : 1);
  gl.uniform1i(u.uDlLocal, D && dlZ && offs ? 1 : 0); gl.uniform1i(u.uDlPick, D && hi !== null ? 1 : 0); gl.uniform1f(u.uDlOff, D ? D.off : 0);
  if (D && !D.year) {
    const T = _dlSunTable(_dlEntry(D.D)), a = new Float32Array(4 * DL_TAB_N);
    for (let i = 0; i < DL_TAB_N; i++) { a[4 * i] = T.sd[i]; a[4 * i + 1] = T.cd[i]; a[4 * i + 2] = T.sh[i]; a[4 * i + 3] = T.eot[i]; }
    gl.uniform4fv(u.uSun, a);
  }
  gl.uniform1i(u.uNight, sun ? 1 : 0); if (sun) gl.uniform3fv(u.uSubsolar, sun);
  gl.uniform1i(u.uLights, lights ? 1 : 0);
  if (lights) { const C = _lp.coarse; gl.uniform4f(u.uLightsBox, C.lon0, C.lat0 + C.ny * C.step, 1 / (C.nx * C.step), 1 / (C.ny * C.step)); }
  gl.uniform1i(u.uShadow, be ? 1 : 0);
  if (be) { gl.uniform4f(u.uBe, be.x, be.y, Math.sin(be.d), Math.cos(be.d)); gl.uniform4f(u.uBeL, be.l1, be.l2, be.f1, be.f2); gl.uniform1f(u.uMu, be.mu); }
  gl.uniform1i(u.uDst, dst ? 1 : 0); gl.uniform1f(u.uDstPx, S.dstKey || 1);
  gl.uniform1i(u.uLpHi, lpHi); gl.uniform1f(u.uLight, lt ? 1 : 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  S.key = key;
  return true;
}

// ── The areas of the time zones' labels ─────────────────────────────────────────────────────────
// _locPick.veilSrc (offset, zone and area per pixel) and .zoneLabels as _locPickDrawEarth leaves them,
// at a lower resolution: only at rest and with the labels on
const _locPickIdx = { key: null, view: null, job: 0, jobKey: null };
function _locPickIndexDrop() {
  clearTimeout(_locPickIdx.job);
  Object.assign(_locPickIdx, { key: null, view: null, job: 0, jobKey: null });
  _locPick.veilSrc = _locPick.lpSrc = null; _locPick.zoneLabels = [];
}
function _locPickIndexSync(w, h, V) {
  const I = _locPickIdx, G = _locPick.zones && _locPick.zoneParts.labels && !_locPick.moving && typeof _tzGrid !== 'undefined' ? _tzGrid.data : null;
  if (!G) { if (I.key || I.jobKey || _locPick.veilSrc) _locPickIndexDrop(); return; }
  const offs = _tzModeOffsets(G), view = [w, h, !!V.flat, _locPick.lon0, _locPick.lat0, _locPick.zoom].join('|'), key = view + '|' + offs.sig;
  if (I.key === key || I.jobKey === key) return;
  clearTimeout(I.job); I.jobKey = null;
  // what there is of this view (another offset came in) stays until the new is made
  if (I.view !== view) { _locPickIndexDrop(); I.view = view; }
  const run = _locPickIndexRun(w, h, V, G, offs);
  I.jobKey = key;
  const step = () => {
    if (I.jobKey !== key) return;
    if (!_locPick.open) { I.jobKey = null; return; }
    if (!run.more(LPGL_SLICE_MS)) { I.job = setTimeout(step, 0); return; }
    I.jobKey = null; I.key = key;
    run.done();
    _locPickRequest();
  };
  I.job = setTimeout(step, 150);
}
function _locPickIndexRun(w, h, V, G, offs) {
  const B = V.flat ? _locPickMapBox(V) : { x0: Math.max(0, V.cx - V.R), y0: Math.max(0, V.cy - V.R), x1: Math.min(w, V.cx + V.R), y1: Math.min(h, V.cy + V.R) };
  const x0 = B.x0, y0 = B.y0, bw = B.x1 - x0, bh = B.y1 - y0, q = Math.min(2, Math.sqrt(LPGL_LABEL_PX / (bw * bh)));
  const sw = Math.max(1, Math.ceil(bw * q)), sh = Math.max(1, Math.ceil(bh * q)), n = sw * sh, list = _locPickOffsetList(offs);
  const oi = new Uint8Array(n).fill(255), zi = new Uint16Array(n), ids = new Int32Array(n).fill(-1), hs = new Float32Array(n), DEG = 1 / D2R_LP;
  const [ex, ey] = V.e, [nx, ny, nz] = V.n, [cx, cy, cz] = V.c, bands = [];
  for (let k = -12; k <= 12; k++) bands.push(list.index.get(k));
  const at = Array.from(offs.off, (v) => v === v ? list.index.get(v) : -1);
  let j = 0;
  const more = (budget) => {
    const t0 = performance.now();
    for (; j < sh; j++) {
      if (!(j & 7) && performance.now() - t0 > budget) return false;
      const v = -((y0 + (j + 0.5) / q) - V.cy) / V.R, rowLat = V.flat ? Math.max(-89.999, Math.min(89.999, _locPickMapLat(V.yc + v))) : 0;
      for (let i = 0, p = j * sw; i < sw; i++, p++) {
        const u = ((x0 + (i + 0.5) / q) - V.cx) / V.R, rr = u * u + v * v;
        let lat, lon;
        if (V.flat) { lat = rowLat; lon = _locPickMapWrap(V.lon0 + u * DEG); }
        else {
          if (rr > 1) continue;
          const z = Math.sqrt(1 - rr);
          lat = Math.asin(Math.max(-1, Math.min(1, v * nz + z * cz))) * DEG;
          lon = Math.atan2(u * ey + v * ny + z * cy, u * ex + v * nx + z * cx) * DEG;
        }
        let s = _tzIndexAt(G, lat, lon), k = s ? at[s] : -1;
        if (k < 0) { s = 0; k = bands[_tzNautical(lon) + 12]; }
        const zh = list.values[k];
        oi[p] = k; zi[p] = s; ids[p] = s || 100000 + Math.round(zh * 4); hs[p] = zh;
      }
    }
    return true;
  };
  const done = () => {
    const C = _locPick.cache, gen = C.gen = (C.gen || 0) + 1, Z = _locPickZoneLabels(ids, hs, sw, sh, q, x0, y0);
    _locPick.zoneLabels = Z.labels;
    _locPick.veilSrc = { gen, oi, zi, ci: Z.comp, la: null, lo: null, list: list.values, sw, sh, x0, y0, q, moving: false };
  };
  return { more, done };
}
// The offset [h] under canvas point (x, y) from the grid itself, null off the Earth
function _locPickGlOffsetAt(x, y) {
  const cv = document.getElementById('locPickCanvas'), G = typeof _tzGrid !== 'undefined' ? _tzGrid.data : null;
  const p = G ? _locPickUnproject(_locPickView(cv.clientWidth, cv.clientHeight), x, y) : null;
  return p ? _locPickZoneOffsetLL(G, _tzModeOffsets(G), p.lat, p.lon) : null;
}
