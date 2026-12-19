// Overlay of a presented calibrated photo over the Planetarium sky (Catalog entries with a `calib`
// block: an all-sky photo, or a framed one of kind 'frame', resolved when presented). A round
// button in the Planetarium's button row (#btnNightSkyAllskyOverlay), shown only while such a photo
// is presented, turns it on; the opacity slider beside it (#nightSkyAllskyOpacity, 0 to 1) shows
// while it is on. Both values stay for as long as the page
// is open, across presentations.
//
// Drawing (_nsAllskyDraw, called by _nightSkyDrawPlanetarium over the sky objects: stars, deep
// sky, Milky Way, planets, Sun, Moon, star trails; under the grids, constellation lines, labels and
// the marks, which _nightSkyDrawPlanetarium draws after it while _nsAllskyWillDraw()): the photo (`full`) is loaded once and kept as pixels, its longer
// side at most NS_ALLSKY_PHOTO_MAX. Every screen pixel gives a direction (_nightSkyPlanetPixelToAzEl)
// at the photo's time_utc, and _allskySkyToPhoto turns it into a photo pixel with the time shift of
// the frame that point was shot in, so the stars line up and the landscape may move by up to ~1°.
// That mapping is computed on a grid of nodes NS_ALLSKY_GRID output pixels apart and interpolated
// between them (it changes slowly); the photo is sampled bilinearly. Outside circle_px (all-sky)
// or the usable rectangle (framed: crop_px, else the whole image; _allskyFrameRect) the overlay is
// transparent, with a one-pixel soft edge. The result goes to an offscreen canvas at the canvas's own resolution at rest,
// NS_ALLSKY_MOVING_RES of it while the view is dragged, pinched or zoomed (_nsAllskyMove, called by
// the Planetarium's interaction), and is kept until the view changes, so the opacity slider and
// other redraws only blit it.

const NS_ALLSKY_PHOTO_MAX = 2048;   // px, the longer side of the kept copy of the photo
const NS_ALLSKY_GRID = 8;           // output px between the mapping's grid nodes
const NS_ALLSKY_REST_RES = 1;       // of the canvas's own resolution, at rest
const NS_ALLSKY_MOVING_RES = 1 / 3; // while the view moves
const NS_ALLSKY_REST_MS = 180;      // full resolution this long after the last move
const _nsAllsky = { on: false, opacity: 1.0, moving: false };
const _nsAllskyStats = { blits: 0, renders: 0 };   // counts, read by the tests
let _nsAllskyPhoto = null;   // { src, ready, w, h, data (RGBA), promise, cal, calFor }
let _nsAllskyOut = null;     // { key, canvas }: the last rendered overlay
let _nsAllskyRestTimer = 0;
let _nsAllskyFailedFrame = null;   // the presented frame whose photo could not be loaded (a new presentation clears it)

// The presented frame when it has a calibration (all-sky or framed), else null.
function _nsAllskyFrame() {
  const f = _nightSkyActiveFrame;
  return _nightSkyFrameCalibrated(f) ? f : null;
}
function _nsAllskyShown() {
  return nightSkyActive && nightSkyTopView === 'visualization' && nightSkySubmode === 'planetarium' && !!_nsAllskyFrame();
}

// Loads the photo once per source into a reduced copy whose pixels are kept; redraws when it is in.
function _nsAllskyLoad(src) {
  if (_nsAllskyPhoto && _nsAllskyPhoto.src === src) return _nsAllskyPhoto;
  const ph = { src, ready: false, failed: false, w: 0, h: 0, data: null, cal: null, calFor: null };
  ph.promise = new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (_nsAllskyPhoto !== ph) { resolve(false); return; }
      const k = Math.min(1, NS_ALLSKY_PHOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(2, Math.round(img.naturalWidth * k)), h = Math.max(2, Math.round(img.naturalHeight * k));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h);
      ph.data = g.getImageData(0, 0, w, h).data;
      ph.w = w; ph.h = h; ph.ready = true;
      _nsAllskyOut = null;
      if (_nsAllsky.on && _nsAllskyShown()) drawNightSky();
      resolve(true);
    };
    img.onerror = () => {
      ph.failed = true;
      if (_nsAllskyPhoto === ph) _nsAllskyPhoto = null;   // not cached: presenting the tile again retries
      const f = _nsAllskyFrame();
      if (f && _nsAllskySrc(f) === src) {
        _nsAllskyFailedFrame = f;
        _nsAllsky.on = false; _nsAllsky.moving = false; clearTimeout(_nsAllskyRestTimer);
        _nsAllskySyncUI();
      }
      resolve(false);
    };
    img.src = src;
  });
  _nsAllskyPhoto = ph;
  return ph;
}
// The image the overlay is drawn from: the calibration's own `image` (the photo the pins were set
// on, e.g. a crop without the print frame) or, without it, the entry's `full`.
function _nsAllskySrc(f) { return (f.calib && f.calib.image) || f.full; }
// Resolves (true) when the presented photo's pixels are in; false without a calibrated photo.
function _nsAllskyPhotoReady() {
  const f = _nsAllskyFrame();
  return f ? _nsAllskyLoad(_nsAllskySrc(f)).promise : Promise.resolve(false);
}

// The view moves (drag, pinch, wheel, zoom slider): the lower resolution until NS_ALLSKY_REST_MS
// after the last move, then one redraw at full resolution.
function _nsAllskyMove() {
  if (!_nsAllsky.on) return;
  _nsAllsky.moving = true;
  clearTimeout(_nsAllskyRestTimer);
  _nsAllskyRestTimer = setTimeout(() => {
    _nsAllsky.moving = false;
    if (_nsAllskyShown()) drawNightSky();
  }, NS_ALLSKY_REST_MS);
}

// The mapping of a w x h (CSS px) canvas rendered at W x H pixels: per grid node NS_ALLSKY_GRID
// output px apart, the photo pixel (in the kept copy's px) its direction falls on, NaN off the
// projection. It depends only on the view and the photo, so it is kept (_nsAllskyGrids) and a new
// video frame only samples again (_nsAllskySample).
const _nsAllskyGrids = new Map();
function _nsAllskyGrid(f, ph, w, h, W, H, key) {
  let g = _nsAllskyGrids.get(key);
  if (g) return g;
  if (ph.calFor !== f.calib) { ph.cal = _allskyScaled(f.calib, ph.w, ph.h); ph.calFor = f.calib; }
  const cal = ph.cal, rect = cal.kind === 'frame';
  const lat = f.latDeg, layout = _nightSkyPlanetLayout(w, h);
  const minEl = (Number.isFinite(cal.alt_edge) ? cal.alt_edge : -90) - 15;
  // a framed photo's nodes farther than one image size off it are dropped (near 90 deg from the
  // axis a rectilinear image runs off to infinity)
  const far = (p) => rect && (p[0] < -ph.w || p[0] > 2 * ph.w || p[1] < -ph.h || p[1] > 2 * ph.h);
  const S = NS_ALLSKY_GRID, sx = w / W, sy = h / H;
  const GW = Math.ceil((W - 1) / S) + 1, GH = Math.ceil((H - 1) / S) + 1;
  const GX = new Float64Array(GW * GH), GY = new Float64Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const n = j * GW + i;
    const hit = _nightSkyPlanetPixelToAzEl(layout, (i * S + 0.5) * sx, (j * S + 0.5) * sy);
    let p = hit && hit.el >= minEl ? _allskySkyToPhoto(cal, hit.az, hit.el, lat, true) : null;
    if (p && far(p)) p = null;
    GX[n] = p ? p[0] : NaN; GY[n] = p ? p[1] : NaN;
  }
  g = { GX, GY, GW, GH, W, H, S };
  if (_nsAllskyGrids.size >= 4) _nsAllskyGrids.delete(_nsAllskyGrids.keys().next().value);
  _nsAllskyGrids.set(key, g);
  return g;
}
// Samples a source image through the grid into the offscreen canvas out. src: { data (RGBA), w, h,
// lin: [a, bx, by] (source px = a * grid px + b), rect: [x0, y0, x1, y1] | null, circle: [x, y, r] }:
// outside the rectangle (or the circle) transparent, with a one-pixel soft edge; bilinear.
function _nsAllskySample(g, src, out) {
  const { GX, GY, GW, GH, W, H, S } = g, [la, lbx, lby] = src.lin;
  const img = new ImageData(W, H), buf = new Uint32Array(img.data.buffer);
  const data = src.data, pw = src.w, rowB = pw * 4, rect = src.rect;
  const [rx0, ry0, rx1, ry1] = rect || [0, 0, 0, 0];
  const circle = src.circle || [0, 0, 0], ccx = circle[0], ccy = circle[1], cr = circle[2];
  const rOut2 = (cr + 0.5) * (cr + 0.5), rIn2 = Math.max(0, cr - 0.5) * Math.max(0, cr - 0.5);
  const uMax = pw - 1 - 1e-6, vMax = src.h - 1 - 1e-6;
  for (let j = 0; j < H; j++) {
    const gj = Math.min(GH - 2, (j / S) | 0), fy = (j - gj * S) / S, row = j * W;
    for (let gi = 0; gi < GW - 1; gi++) {
      const a = gj * GW + gi, c = a + GW;
      const xa = GX[a], xb = GX[a + 1], xc = GX[c], xd = GX[c + 1];
      if (xa !== xa || xb !== xb || xc !== xc || xd !== xd) continue;   // NaN: off the projection
      const ya = GY[a], yb = GY[a + 1], yc = GY[c], yd = GY[c + 1];
      const u0 = (xa + (xc - xa) * fy) * la + lbx, v0 = (ya + (yc - ya) * fy) * la + lby;
      const du = ((xb + (xd - xb) * fy) * la + lbx - u0) / S, dv = ((yb + (yd - yb) * fy) * la + lby - v0) / S;
      const i0 = gi * S, i1 = gi === GW - 2 ? W : Math.min(W, i0 + S);
      let u = u0, v = v0;
      for (let i = i0; i < i1; i++, u += du, v += dv) {
        let al;
        if (rect) {   // distance inside the nearest edge of the usable rectangle
          const e = Math.min(u - rx0, rx1 - u, v - ry0, ry1 - v);
          if (e <= -0.5) continue;
          al = e >= 0.5 ? 255 : Math.round((e + 0.5) * 255);
        } else {
          const dx = u - ccx, dy = v - ccy, d2 = dx * dx + dy * dy;
          if (d2 >= rOut2) continue;
          al = d2 <= rIn2 ? 255 : Math.round((cr + 0.5 - Math.sqrt(d2)) * 255);
        }
        let x = u - 0.5, y = v - 0.5;   // pixel centres sit at half-integer coordinates
        x = x < 0 ? 0 : x > uMax ? uMax : x;
        y = y < 0 ? 0 : y > vMax ? vMax : y;
        const x0 = x | 0, y0 = y | 0, fx = x - x0, fz = y - y0;
        const k = (y0 * pw + x0) * 4, k2 = k + rowB;
        const w00 = (1 - fx) * (1 - fz), w10 = fx * (1 - fz), w01 = (1 - fx) * fz, w11 = fx * fz;
        const r = data[k] * w00 + data[k + 4] * w10 + data[k2] * w01 + data[k2 + 4] * w11;
        const gg = data[k + 1] * w00 + data[k + 5] * w10 + data[k2 + 1] * w01 + data[k2 + 5] * w11;
        const b = data[k + 2] * w00 + data[k + 6] * w10 + data[k2 + 2] * w01 + data[k2 + 6] * w11;
        buf[row + i] = ((al << 24) | ((b + 0.5) << 16) | ((gg + 0.5) << 8) | (r + 0.5)) >>> 0;
      }
    }
  }
  out = out || document.createElement('canvas');
  if (out.width !== W || out.height !== H) { out.width = W; out.height = H; }
  out.getContext('2d').putImageData(img, 0, 0);
  _nsAllskyStats.renders++;
  return out;
}
// The photo as a sample source (its usable rectangle or circle, in the kept copy's px).
function _nsAllskyPhotoSrc(ph) {
  const cal = ph.cal, rect = cal.kind === 'frame';
  return { data: ph.data, w: ph.w, h: ph.h, lin: [1, 0, 0], rect: rect ? _allskyFrameRect(cal) : null,
    circle: cal.circle_px || [ph.w / 2, ph.h / 2, Math.min(ph.w, ph.h) / 2] };
}

// ─── The video in the overlay ───────────────────────────────────────────────────────────────────
// While a tripod video's window is active (_nightSkyVideoWindow: the photo presented in Planetarium
// with video_start_utc / video_end_utc) and the entry says where its frame lies on the calibrated
// photo (videoToImage, catalog "video_to_image"), the overlay shows the video's frame at the sky's
// instant instead of the photo: the camera stood still, so the same mapping holds for every frame
// and the stars of the video turn with the sky. The video's time is the sky's place in the window
// times its duration. Playing (Play runs at the video's own speed) the video plays along and is
// pulled back when it drifts more than NS_ALLSKY_VIDEO_DRIFT_S off; stopped, it seeks to the instant
// and the overlay is drawn again once the frame is there. Each drawn frame is copied into pixels
// (_nsAllskyVideoCapture) and sampled through the kept grid; until the first frame the photo shows.
// An equatorial video (the camera followed the stars) keeps the photo.
const NS_ALLSKY_VIDEO_DRIFT_S = 0.3;
const NS_ALLSKY_VIDEO_BAR_MAX = 12;   // R+G+B: a column / row of the frame no brighter than this is a black bar
const _nsAllskyVid = { el: null, src: null, data: null, w: 0, h: 0, frameT: null, seeking: false, canvas: null, content: null };
// The picture inside a frame's black bars (letter- or pillarbox, e.g. the aurora video's 100 px at
// each side): from each edge inwards, the columns / rows whose brightest pixel (every 2nd sampled)
// is at most NS_ALLSKY_VIDEO_BAR_MAX, plus 1 px of the compressed transition. [x0, y0, x1, y1].
function _nsAllskyVideoContent(data, w, h) {
  const colMax = (x) => { let m = 0; for (let y = 0; y < h; y += 2) { const i = (y * w + x) * 4; m = Math.max(m, data[i] + data[i + 1] + data[i + 2]); } return m; };
  const rowMax = (y) => { let m = 0; for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; m = Math.max(m, data[i] + data[i + 1] + data[i + 2]); } return m; };
  const dark = NS_ALLSKY_VIDEO_BAR_MAX;
  let x0 = 0, x1 = w, y0 = 0, y1 = h;
  while (x0 < w / 3 && colMax(x0) <= dark) x0++;
  while (x1 > w * 2 / 3 && colMax(x1 - 1) <= dark) x1--;
  while (y0 < h / 3 && rowMax(y0) <= dark) y0++;
  while (y1 > h * 2 / 3 && rowMax(y1 - 1) <= dark) y1--;
  return [x0 ? x0 + 1 : 0, y0 ? y0 + 1 : 0, x1 < w ? x1 - 1 : w, y1 < h ? y1 - 1 : h];
}
function _nsAllskyVideoMode(f) {
  return !!(f.video && f.videoToImage && f.videoMount === 'tripod' && f.calib && f.calib.kind === 'frame'
    && _nightSkyVideoWindow());
}
// Seconds into the video for the sky's instant, or null before its duration is known.
function _nsAllskyVideoT(f) {
  const el = _nsAllskyVid.el, dur = el && isFinite(el.duration) && el.duration > 0 ? el.duration : null;
  if (!dur) return null;
  const jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT);
  const k = Math.max(0, Math.min(1, (jd - f.videoStartJD) / (f.videoEndJD - f.videoStartJD)));
  return Math.min(dur - 0.001, k * dur);
}
function _nsAllskyVideoRelease() {
  const v = _nsAllskyVid;
  if (!v.el) return;
  v.el.pause(); v.el.removeAttribute('src'); v.el.load();
  Object.assign(v, { el: null, src: null, data: null, w: 0, h: 0, frameT: null, seeking: false, content: null });
}
function _nsAllskyVideoCapture() {
  const v = _nsAllskyVid, el = v.el;
  if (!el || el.readyState < 2 || !el.videoWidth) return false;
  if (v.frameT === el.currentTime && v.data) return false;   // the same frame
  const w = el.videoWidth, h = el.videoHeight;
  const c = v.canvas || (v.canvas = document.createElement('canvas'));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(el, 0, 0, w, h);
  v.data = g.getImageData(0, 0, w, h).data; v.w = w; v.h = h; v.frameT = el.currentTime;
  if (!v.content) v.content = _nsAllskyVideoContent(v.data, w, h);   // once per video, from its first frame
  return true;
}
// Keeps the video at the sky's instant (called on every overlay draw in video mode).
function _nsAllskyVideoSync(f) {
  const v = _nsAllskyVid;
  if (v.src !== f.video) {
    _nsAllskyVideoRelease();
    const el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto';
    el.addEventListener('seeked', () => {
      if (v.el !== el) return;
      v.seeking = false;
      if (_nsAllskyVideoCapture() && _nsAllsky.on && _nsAllskyShown()) drawNightSky();
    });
    el.addEventListener('loadeddata', () => { if (v.el === el && _nsAllsky.on && _nsAllskyShown()) drawNightSky(); });
    el.src = f.video;
    Object.assign(v, { el, src: f.video });
  }
  const el = v.el, t = _nsAllskyVideoT(f);
  if (t === null || el.readyState < 1) return;
  if (_nightSkyAnimActive) {
    if (el.paused) { el.currentTime = t; el.play().catch(() => {}); }
    else if (Math.abs(el.currentTime - t) > NS_ALLSKY_VIDEO_DRIFT_S) el.currentTime = t;
    if (!el.seeking) _nsAllskyVideoCapture();
  } else {
    if (!el.paused) el.pause();
    if (Math.abs(el.currentTime - t) > 0.02) { if (!v.seeking) { v.seeking = true; el.currentTime = t; } }
    else if (!v.seeking) _nsAllskyVideoCapture();
  }
}
// The outline of the video's picture on the sky while the overlay shows it (else null): its rectangle
// inside the black bars (content), in calibration image px (scale * video px + offset), through
// the same outline as the photo's crop (_allskyFrameOutline, NIGHTSKY_FRAME_OUTLINE_N points).
// Cached per video picture and calibration.
let _nsAllskyVideoOutlineC = { key: null, outline: null };
function _nsAllskyVideoOutline(f) {
  const v = _nsAllskyVid, m = f.videoToImage;
  if (!_nsAllsky.on || !v.content || v.src !== f.video || f === _nsAllskyFailedFrame || !_nsAllskyVideoMode(f)) return null;
  const [x0, y0, x1, y1] = v.content;
  const rect = [m.scale * x0 + m.dx, m.scale * y0 + m.dy, m.scale * x1 + m.dx, m.scale * y1 + m.dy];
  const key = rect.join(',') + '|' + f.id;
  if (_nsAllskyVideoOutlineC.key !== key || _nsAllskyVideoOutlineC.cal !== f.calib) {
    const cal = Object.assign({}, f.calib, { crop_px: rect });
    _nsAllskyVideoOutlineC = { key, cal: f.calib, outline: _allskyFrameOutline(cal, _nightSkyFrameOutlineN(cal)) };
  }
  return _nsAllskyVideoOutlineC.outline;
}
// The current video frame as a sample source: grid px (the photo's kept copy) -> video px.
function _nsAllskyVideoSrc(f, ph) {
  const v = _nsAllskyVid, m = f.videoToImage;
  if (!v.data) return null;
  const k = ph.w / f.calib.image_size[0];   // kept copy px per calibration image px
  return { data: v.data, w: v.w, h: v.h, lin: [1 / (k * m.scale), -m.dx / m.scale, -m.dy / m.scale], rect: v.content || [0, 0, v.w, v.h] };
}

// The overlay is drawn on this frame: on, a calibrated photo presented and its pixels in (the
// first call starts loading them).
function _nsAllskyWillDraw() {
  const f = _nsAllskyFrame();
  if (!_nsAllsky.on || !f || f === _nsAllskyFailedFrame) return false;
  return _nsAllskyLoad(_nsAllskySrc(f)).ready;
}
// Draws the overlay on the Planetarium canvas (ctx in CSS px, w x h) when it is on and the
// presented calibrated photo is loaded; moving: the lower resolution.
function _nsAllskyDraw(ctx, w, h, moving) {
  const f = _nsAllskyFrame();
  if (!_nsAllsky.on || !f || f === _nsAllskyFailedFrame) { _nsAllskyVideoRelease(); return; }
  const ph = _nsAllskyLoad(_nsAllskySrc(f));
  if (!ph.ready) return;
  const video = _nsAllskyVideoMode(f);
  if (video) _nsAllskyVideoSync(f); else _nsAllskyVideoRelease();
  const dpr = Math.abs(ctx.getTransform().a) || 1;
  // a playing video renders every frame: the lower resolution then too
  const res = dpr * (moving || (video && _nightSkyAnimActive) ? NS_ALLSKY_MOVING_RES : NS_ALLSKY_REST_RES);
  const W = Math.max(2, Math.round(w * res)), H = Math.max(2, Math.round(h * res));
  const P = _nightSkyPlanet3D;
  const gkey = [_nsAllskySrc(f), f.id, f.latDeg, ph.w, ph.h, w, h, W, H, P.FOCAL, P.FWD, P.UP, P.RIGHT].join('|');
  const grid = _nsAllskyGrid(f, ph, w, h, W, H, gkey);
  if (ph.calFor !== f.calib) { ph.cal = _allskyScaled(f.calib, ph.w, ph.h); ph.calFor = f.calib; }
  const vsrc = video ? _nsAllskyVideoSrc(f, ph) : null;
  const key = gkey + '|' + (vsrc ? 'V' + _nsAllskyVid.frameT : 'P');
  if (!_nsAllskyOut || _nsAllskyOut.key !== key || f.calib !== _nsAllskyOut.cal) {
    const canvas = _nsAllskySample(grid, vsrc || _nsAllskyPhotoSrc(ph), _nsAllskyOut && _nsAllskyOut.canvas);
    _nsAllskyOut = { key, canvas, cal: f.calib };
  }
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, _nsAllsky.opacity));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(_nsAllskyOut.canvas, 0, 0, w, h);
  ctx.restore();
  _nsAllskyStats.blits++;
}

// The button and the slider: the button while a calibrated photo is presented in the Planetarium
// (one place left of the search), the slider beside it while the overlay is on.
function _nsAllskySyncUI() {
  const shown = _nsAllskyShown();
  const btn = document.getElementById('btnNightSkyAllskyOverlay');
  btn.style.display = shown ? 'flex' : 'none';
  btn.classList.toggle('active', _nsAllsky.on);
  btn.setAttribute('aria-pressed', String(_nsAllsky.on));
  const failed = !!_nsAllskyFrame() && _nsAllskyFrame() === _nsAllskyFailedFrame;
  btn.disabled = failed;
  btn.title = failed ? 'Photo could not be loaded' : _nsAllsky.on ? 'Hide the photo over the sky' : 'Lay the photo over the sky';
  document.getElementById('nightSkyAllskyOpacityCtl').style.display = shown && _nsAllsky.on ? 'flex' : 'none';
  if (!shown || !_nsAllsky.on) _nsAllskyVideoRelease();   // the overlay's video stops with it
  const rng = document.getElementById('nightSkyAllskyOpacity');
  if (Math.abs(parseFloat(rng.value) - _nsAllsky.opacity) > 1e-9) rng.value = _nsAllsky.opacity;
  document.getElementById('nightSkyAllskyOpacityVal').textContent = Math.round(_nsAllsky.opacity * 100) + '%';
}
document.getElementById('btnNightSkyAllskyOverlay').addEventListener('click', (e) => {
  e.stopPropagation();
  _nsAllsky.on = !_nsAllsky.on;
  if (!_nsAllsky.on) { _nsAllsky.moving = false; clearTimeout(_nsAllskyRestTimer); }
  _nsAllskySyncUI();
  if (nightSkyActive) drawNightSky();
});
document.getElementById('nightSkyAllskyOpacity').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  if (!Number.isFinite(v)) return;
  _nsAllsky.opacity = Math.max(0, Math.min(1, v));
  _nsAllskySyncUI();
  if (nightSkyActive) drawNightSky();
});
