// Two-finger zoom of the canvas's content where a view has no zoom of its own: the image of the
// Gallery and the Analyzer (#mainCanvas, not split) and the Sun Graph (#sunGraphCanvas, both).
// Spreading two fingers zooms in about the point between them, moving them pans; the canvas is
// scaled by a CSS transform, so the bars, buttons, legends and readouts over it keep their size.
// Back to 1 near 1 (CZ_SNAP), on another view, or when the canvas area resizes. The views with their
// own pinch (globe, Planetarium, Sky Map, Sky Dome, 3D model, Eclipse's sky) are not touched.
// Pointer mapping: getImageBounds() (core.js) and the Sun Graph's handlers read the transformed
// boxes, so the readout, the crosshair and a tap land on the same point of the picture.
const CZ_MAX = 6, CZ_SNAP = 1.04;
const _cz = { el: null, s: 1, tx: 0, ty: 0, g: null };
// the canvas this view zooms, or null
function _czTarget() {
  if (typeof _locPick !== 'undefined' && _locPick.open) return null;
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) return document.getElementById('sunGraphCanvas');
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive) {
    const sg = document.getElementById('sunGraphCanvas');
    return sg && getComputedStyle(sg).display !== 'none' ? sg : null;   // Night Sky's Sun Graph only
  }
  if ((typeof theaterMode3D !== 'undefined' && theaterMode3D) || (typeof skyDomeActive !== 'undefined' && skyDomeActive)
    || (typeof eclipseActive !== 'undefined' && eclipseActive) || (typeof splitActive !== 'undefined' && splitActive)) return null;
  return document.getElementById('mainCanvas');
}
function _czApply() {
  const el = _cz.el;
  if (!el) return;
  el.style.transformOrigin = '0 0';
  el.style.transform = _cz.s === 1 ? '' : `translate(${_cz.tx}px, ${_cz.ty}px) scale(${_cz.s})`;
}
function _czReset() {
  if (_cz.el) { _cz.el.style.transform = ''; }
  _cz.el = null; _cz.s = 1; _cz.tx = 0; _cz.ty = 0; _cz.g = null;
}
// the zoom now on el: { s, tx, ty } (1, 0, 0 when it is not the zoomed one)
function _czOf(el) {
  return _cz.el === el && _cz.s !== 1 ? _cz : { s: 1, tx: 0, ty: 0 };
}
(function () {
  const box = document.getElementById('canvasContainer');
  const mid = (t, r) => [((t[0].clientX + t[1].clientX) / 2) - r.left, ((t[0].clientY + t[1].clientY) / 2) - r.top];
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  box.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2) return;
    const el = _czTarget();
    if (!el) return;
    if (_cz.el !== el) { _czReset(); _cz.el = el; }
    const r = box.getBoundingClientRect(), [mx, my] = mid(e.touches, r);
    // the content point under the fingers' middle, kept there while they move
    _cz.g = { d: dist(e.touches), s: _cz.s, px: (mx - _cz.tx) / _cz.s, py: (my - _cz.ty) / _cz.s };
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!_cz.g || e.touches.length !== 2) return;
    e.preventDefault();
    const r = box.getBoundingClientRect(), [mx, my] = mid(e.touches, r);
    const s = Math.max(1, Math.min(CZ_MAX, _cz.g.s * dist(e.touches) / _cz.g.d));
    // the content may not leave a gap at the box's edges
    const w = box.clientWidth, h = box.clientHeight;
    _cz.s = s;
    _cz.tx = Math.min(0, Math.max(w - w * s, mx - _cz.g.px * s));
    _cz.ty = Math.min(0, Math.max(h - h * s, my - _cz.g.py * s));
    _czApply();
  }, { passive: false });
  box.addEventListener('touchend', (e) => {
    if (!_cz.g || e.touches.length >= 2) return;
    _cz.g = null;
    if (_cz.s < CZ_SNAP) _czReset();
  }, { passive: true });
  window.addEventListener('hashchange', _czReset);
  new ResizeObserver(() => { if (_cz.el) _czReset(); }).observe(box);
})();
