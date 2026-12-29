// ─── The flat map of SELECT ─────────────────────────────────────────────────────────────────────
// The second look of the Location's window (#locPickProj next to its ×: globe | map, remembered in
// localStorage solargraphyLocPickMap): the same layers, places, pins and picking on a flat map in the
// Miller cylindrical projection, meridians vertical, so the time zones stand as upright bands.
//  - The whole height of the canvas is always filled: at zoom 1 the world is as high as the canvas,
//    or up to LPM_CROP higher when that lets its width reach both sides too. In a canvas higher than
//    wide (a phone upright) only a part of the width shows: it opens at the Location, the height is
//    locked, a finger or the slider at the bottom (#locPickLonCtl, its middle the Location) moves it
//    sideways, round and round (the map is cut 180° from its centre, never at a fixed edge).
//  - A canvas wide enough for the whole world opens with Greenwich in the middle.
//  - _locPickView returns the map's view (V.flat) and _locPickProject / _locPickUnproject follow it, so
//    whatever is drawn through them works on both. The surface is drawn by the globe's shader
//    (render-locpick-gl.js, uFlat); without WebGL 2 there is no map, only the globe.
//  - Not for the Eclipse map, which stays on the globe.
// The view's state is the globe's: lon0, lat0 (the canvas's centre) and zoom.
const LPM_YMAX = 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * Math.PI / 2));   // the pole's y [the Earth's radii]
const LPM_CROP = 1.15;
const LPM_KEY = 'solargraphyLocPickMap';
_locPick.flat = false;
try { _locPick.flat = localStorage.getItem(LPM_KEY) === '1'; } catch (e) { /* storage blocked */ }

function _locPickMapOn() { return _locPick.flat && !_locPick.ecl && !_locPickGl.failed && !_locPickGl.off; }
function _locPickMapY(lat) { return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * D2R_LP)); }
function _locPickMapLat(y) { return 2.5 * (Math.atan(Math.exp(0.8 * y)) - Math.PI / 4) / D2R_LP; }
function _locPickMapWrap(d) { return ((d + 180) % 360 + 360) % 360 - 180; }
// px per radian of longitude at zoom 1
function _locPickMapR0(w, h) {
  const r = h / (2 * LPM_YMAX);
  return Math.max(r, Math.min(r * LPM_CROP, w / (2 * Math.PI)));
}
// The view, V its globe's fields; lat0 is kept where the map covers the canvas from top to bottom
function _locPickMapView(V, w, h) {
  const R = _locPickMapR0(w, h) * _locPick.zoom, lim = Math.max(0, LPM_YMAX - h / 2 / R);
  let yc = _locPickMapY(_locPick.lat0);
  if (Math.abs(yc) > lim) { yc = Math.sign(yc) * lim; _locPick.lat0 = _locPickMapLat(yc); }
  return Object.assign(V, { flat: true, R, yc, lon0: _locPick.lon0 });
}
// z: 1 at the centre's meridian to 0.5 at the map's sides (the labels prefer the higher)
function _locPickMapProject(V, p) {
  const d = _locPickMapWrap(Math.atan2(p[1], p[0]) / D2R_LP - V.lon0);
  return { x: V.cx + V.R * d * D2R_LP, y: V.cy - V.R * (_locPickMapY(Math.asin(Math.max(-1, Math.min(1, p[2]))) / D2R_LP) - V.yc), z: 1 - Math.abs(d) / 360 };
}
function _locPickMapUnproject(V, x, y) {
  const u = (x - V.cx) / V.R, v = V.yc - (y - V.cy) / V.R;
  if (Math.abs(u) > Math.PI || Math.abs(v) > LPM_YMAX) return null;
  return { lat: _locPickMapLat(v), lon: _locPickMapWrap(V.lon0 + u / D2R_LP) };
}
// The map's box on the canvas [CSS px], no larger than the canvas
function _locPickMapBox(V) {
  const x0 = Math.max(0, V.cx - Math.PI * V.R), y0 = Math.max(0, V.cy - (LPM_YMAX - V.yc) * V.R);
  return { x0, y0, x1: Math.min(2 * V.cx, V.cx + Math.PI * V.R), y1: Math.min(2 * V.cy, V.cy + (LPM_YMAX + V.yc) * V.R) };
}
// The Earth's outline as a path: the disc, or the map's box
function _locPickOutline(ctx, V) {
  ctx.beginPath();
  if (!V.flat) { ctx.arc(V.cx, V.cy, V.R, 0, Math.PI * 2); return; }
  const b = _locPickMapBox(V);
  ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
}
// Whether a small label at (x, y) is too near the globe's limb (the map has none)
function _locPickByLimb(V, x, y, share) { return !V.flat && Math.hypot(x - V.cx, y - V.cy) > share * V.R; }
// The canvas's centre moved by (dx, dy) CSS px of a drag, or put so that the place p lies at (x, y)
function _locPickMapMove(V, dx, dy) {
  _locPick.lon0 = _locPickMapWrap(_locPick.lon0 - dx / V.R / D2R_LP);
  _locPick.lat0 = _locPickMapLat(Math.max(-LPM_YMAX, Math.min(LPM_YMAX, V.yc + dy / V.R)));
}
function _locPickMapPlaceAt(V, p, x, y) {
  _locPick.lon0 = _locPickMapWrap(p.lon - (x - V.cx) / V.R / D2R_LP);
  _locPick.lat0 = _locPickMapLat(Math.max(-LPM_YMAX, Math.min(LPM_YMAX, _locPickMapY(p.lat) + (y - V.cy) / V.R)));
}
// The zoom slider's anchor: the Location while it is on the canvas, else the canvas's centre
function _locPickMapZoomTo(zoom) {
  const cv = document.getElementById('locPickCanvas'), w = cv.clientWidth, h = cv.clientHeight;
  const s = _locPickProject(_locPickView(w, h), _locPickVec(lonHemisphere * LONG, hemisphere * LAT));
  const on = s.x >= 0 && s.y >= 0 && s.x <= w && s.y <= h;
  _locPickZoomAt(zoom, on ? s.x : w / 2, on ? s.y : h / 2);
}
function _locPickMapGraticule(ctx, V) {
  const step = V.R >= 2000 ? 5 : V.R >= 800 ? 10 : 30, b = _locPickMapBox(V);
  const lines = (major) => {
    ctx.beginPath();
    for (let lat = -90 + step; lat < 90; lat += step) {
      if ((lat === 0) !== major) continue;
      const y = V.cy - V.R * (_locPickMapY(lat) - V.yc);
      ctx.moveTo(b.x0, y); ctx.lineTo(b.x1, y);
    }
    for (let lon = -180; lon < 180; lon += step) {
      if ((lon === 0) !== major) continue;
      const x = V.cx + V.R * _locPickMapWrap(lon - V.lon0) * D2R_LP;
      ctx.moveTo(x, b.y0); ctx.lineTo(x, b.y1);
    }
    ctx.stroke();
  };
  ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(200,220,240,0.16)'; lines(false);
  ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(200,220,240,0.34)'; lines(true);
}

// ── The switch, the opening view, the sideways slider ───────────────────────────────────────────
// The whole map: Greenwich in the middle where all of its width shows, else the Location
function _locPickMapHome() {
  const cv = document.getElementById('locPickCanvas'), w = cv.clientWidth, h = cv.clientHeight;
  _locPick.zoom = 1;
  _locPick.lat0 = hemisphere * LAT;
  _locPick.lon0 = w && w >= 0.98 * 2 * Math.PI * _locPickMapR0(w, h) ? 0 : lonHemisphere * LONG;
}
// Globe or map: zoomed in, the place at the centre and the scale there stay; else the whole Earth
function _locPickMapSet(on) {
  if (on === _locPick.flat) return;
  const cv = document.getElementById('locPickCanvas'), w = cv.clientWidth, h = cv.clientHeight, near = _locPick.zoom > 1.2;
  const V = _locPickView(w, h), cos = Math.cos(Math.min(80, Math.abs(_locPick.lat0)) * D2R_LP);
  _locPickCenterAnim = null;
  _locPick.flat = on; _locPick.moving = false; _locPick.hover = null;
  try { localStorage.setItem(LPM_KEY, on ? '1' : '0'); } catch (e) { /* storage blocked */ }
  if (near && w && h) {
    const z = on ? V.R * cos / _locPickMapR0(w, h) : V.R / cos / (0.44 * Math.min(w, h));
    _locPick.zoom = Math.max(LOC_PICK_ZOOM_MIN, Math.min(LOC_PICK_ZOOM_MAX, z));
  } else if (on) _locPickMapHome();
  else { _locPick.zoom = 1; _locPick.lon0 = lonHemisphere * LONG; _locPick.lat0 = Math.max(-89, Math.min(89, hemisphere * LAT)); }
  _locPickPreview(null);
  _locPickRequest();
}
// The controls as they should be now (every draw; writes only what changed)
function _locPickMapSync(w, h) {
  const on = _locPickMapOn(), win = document.getElementById('locPickWin'), box = document.getElementById('locPickProj');
  if (box.hidden !== !!_locPickGl.failed) box.hidden = !!_locPickGl.failed;
  for (const b of box.querySelectorAll('button')) {
    const p = String((b.dataset.proj === 'map') === on);
    if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p);
  }
  if (win.classList.contains('flat') !== on) {
    win.classList.toggle('flat', on);
    document.getElementById('locPickHint').textContent = (on ? 'drag to move' : 'drag to turn') + ' · wheel to zoom · click to set';
    document.getElementById('locPickAlt').title = on ? 'Zoom of the map: drag, double click for the whole map' : 'Height above the ground: drag to zoom, double click for the whole Earth';
  }
  const slide = on && h > w;
  if (win.classList.contains('lon-slide') !== slide) win.classList.toggle('lon-slide', slide);
  if (slide) {
    const r = document.getElementById('locPickLonRange'), v = _locPickMapWrap(_locPick.lon0 - lonHemisphere * LONG);
    if (Math.abs(Number(r.value) - v) > 0.06 && !(Math.abs(v) > 179.9 && Math.abs(Number(r.value)) > 179.9)) r.value = v;
  }
}
for (const b of document.querySelectorAll('#locPickProj button')) b.addEventListener('click', () => _locPickMapSet(b.dataset.proj === 'map'));
(function () {
  const r = document.getElementById('locPickLonRange');
  r.addEventListener('input', () => {
    _locPickCenterAnim = null;
    _locPick.lon0 = _locPickMapWrap(lonHemisphere * LONG + Number(r.value));
    _locPick.moving = true;
    _locPickRequest();
  });
  r.addEventListener('change', () => { _locPick.moving = false; _locPickRequest(); });
})();
