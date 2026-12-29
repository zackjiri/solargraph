// Touch stand-ins for what a mouse does by hovering, on any touch screen (both layouts). All of it
// only adds: a tap or a drag does what it did before.
// - Finger cursor: a finger held still on a canvas for TCH_HOLD_MS becomes a mouse cursor; until
//   it lifts, the canvas gets mouse moves (readouts, the Analyzer's crosshair, hover highlights)
//   instead of a drag, and lifting it leaves the values standing (no click).
// - Tooltips: a finger held on a button shows its title for TCH_TIP_MS, and the button does not fire.
// - Hover-only content: a stacked group of gallery markers on the Eclipse slider fans out on the
//   first tap; the second tap opens the photo.
// Pinch needs nothing here: every view that zooms by the wheel has its own pinch already.
const TCH_HOLD_MS = 450, TCH_SLOP_PX = 8, TCH_TIP_MS = 2500;
// Buttons that show a title on a long press; never the controls that are dragged
const TCH_TIP_SEL = 'button[title], [role=switch][title], .ns-btn[title], .eclipse-kind-tile[title], label[title]';
const TCH_TIP_NOT = 'input[type=range], .wheel-track, #nightSkyTimeStrip';

function _tchHoldState(dtMs, movedPx) {
  if (movedPx > TCH_SLOP_PX) return 'drag';
  return dtMs >= TCH_HOLD_MS ? 'cursor' : 'wait';
}
function _tchCoarse() { return matchMedia('(pointer: coarse)').matches; }

// ── Tooltip bubble ──
let _tchTipTimer = null;
function _tchTipShow(el) {
  const tip = document.getElementById('tchTip');
  tip.textContent = el.title;
  tip.style.display = 'block';
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2));
  const y = r.top - h - 8 >= 6 ? r.top - h - 8 : Math.min(innerHeight - h - 6, r.bottom + 8);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
  clearTimeout(_tchTipTimer);
  _tchTipTimer = setTimeout(_tchTipHide, TCH_TIP_MS);
}
function _tchTipHide() {
  clearTimeout(_tchTipTimer);
  document.getElementById('tchTip').style.display = 'none';
}

// ── One finger: hold for the cursor or the tooltip ──
// eatClick: the element held, whose next click (the one the lift sends) goes nowhere; only that
// element's, so a click from code elsewhere (the address switching the view) still goes through
const _tch = { id: null, x0: 0, y0: 0, t0: 0, timer: null, kind: null, el: null, cursor: false, eatClick: null };
function _tchSendMove(x, y) {
  const target = document.elementFromPoint(x, y);
  if (!target) return;
  const o = { clientX: x, clientY: y, bubbles: true, cancelable: true, view: window };
  target.dispatchEvent(new PointerEvent('pointermove', Object.assign({ pointerType: 'mouse', pointerId: 1, isPrimary: true }, o)));
  target.dispatchEvent(new MouseEvent('mousemove', o));
}
function _tchReset() {
  clearTimeout(_tch.timer);
  _tch.id = null; _tch.timer = null; _tch.kind = null; _tch.el = null; _tch.cursor = false;
}
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || !_tchCoarse()) return;
  if (_tch.id !== null) { _tchReset(); return; }   // a second finger: a pinch or a two-finger drag
  _tch.eatClick = null;
  const t = e.target;
  let kind = null, el = null;
  // (not a canvas that is a picture inside something tapped, as a Catalog tile: a slow tap opens it)
  if (t.tagName === 'CANVAS' && !t.closest('.catalog-tile, a, button')) { kind = 'cursor'; el = t; }
  else if (!t.closest(TCH_TIP_NOT) && (el = t.closest(TCH_TIP_SEL)) && el.title) kind = 'tip';
  if (!kind) return;
  Object.assign(_tch, { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), kind, el });
  _tch.timer = setTimeout(() => {
    if (_tch.kind === 'cursor') {
      // the view began a drag on the touch-down: end it as the browser would (pointercancel), so
      // the cursor's moves read values instead of turning the view
      _tch.cancelling = true;
      try { _tch.el.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', pointerId: _tch.id, isPrimary: true, clientX: _tch.x0, clientY: _tch.y0, bubbles: true })); }
      finally { _tch.cancelling = false; }
      _tch.cursor = true; _tchSendMove(_tch.x0, _tch.y0);
    }
    else if (_tch.kind === 'tip') { _tch.eatClick = _tch.el; _tchTipShow(_tch.el); }
  }, TCH_HOLD_MS);
}, true);
window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch' || e.pointerId !== _tch.id) return;
  if (_tch.cursor) {
    e.stopImmediatePropagation();   // the canvas's own drag stays put
    _tchSendMove(e.clientX, e.clientY);
    return;
  }
  const moved = Math.hypot(e.clientX - _tch.x0, e.clientY - _tch.y0);
  if (_tchHoldState(performance.now() - _tch.t0, moved) === 'drag') _tchReset();
}, true);
// Handlers that drag on touch events instead of pointer events (Sky Dome, the Orbit globe)
window.addEventListener('touchmove', (e) => { if (_tch.cursor) e.stopImmediatePropagation(); }, { capture: true, passive: true });
const _tchUp = (e) => {
  if (e.pointerType !== 'touch' || e.pointerId !== _tch.id || _tch.cancelling) return;
  if (_tch.cursor) _tch.eatClick = _tch.el;   // lifting the finger cursor is not a tap
  const eat = _tch.eatClick;
  if (eat) setTimeout(() => { if (_tch.eatClick === eat) _tch.eatClick = null; }, 600);   // no click came (a long press may send none)
  _tchReset();
};
window.addEventListener('pointerup', _tchUp, true);
window.addEventListener('pointercancel', _tchUp, true);
window.addEventListener('contextmenu', (e) => { if (_tch.cursor || _tch.eatClick) e.preventDefault(); }, true);

// ── Taps: the click after a long press goes nowhere ──
window.addEventListener('click', (e) => {
  if (_tch.eatClick && _tch.eatClick.contains(e.target)) {
    _tch.eatClick = null;
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
}, true);

// ── Night Sky's panels (Find, Equipment, Export): a touch on the sky closes them ──
// Only that: the touch neither picks nor turns the sky, and its click goes nowhere.
(function () {
  const sky = document.getElementById('nightSkyCanvas');
  if (!sky) return;
  const panels = () => [
    typeof _nsSearch !== 'undefined' && _nsSearch.open && (() => _nsSearchSetOpen(false)),
    typeof _nsEq !== 'undefined' && _nsEq.open && (() => _nsEqSetOpen(false)),
    typeof _nsExport !== 'undefined' && _nsExport.open && (() => _nsExportSetOpen(false)),
  ].filter(Boolean);
  let eat = false;
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.target !== sky) return;
    const close = panels();
    if (!close.length) return;
    e.stopPropagation(); e.preventDefault();
    close.forEach((f) => f());
    eat = true;
    setTimeout(() => { eat = false; }, 700);
  }, true);
  for (const type of ['pointermove', 'pointerup', 'click']) window.addEventListener(type, (e) => {
    if (!eat || e.target !== sky) return;
    e.stopPropagation(); e.preventDefault();
    if (type === 'click') eat = false;
  }, true);
})();

// ── Sliders over the view (the zoom sliders, the photo's opacity, the globe's height): a touch
// anywhere on the slider's control drags the value from where it is, without first hitting the thumb
// and without a jump to the touch. Along the slider's own axis: horizontal (right = more) or vertical
// (writing-mode vertical-lr; direction rtl puts the max at the top, the zoom sliders, ltr at the bottom) ──
function _tchRelSlider(input, area) {
  if (!input || !area) return;
  let t = null;
  area.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || input.offsetParent === null) { t = null; return; }
    if (e.target.closest('button')) { t = null; return; }   // a button in the same box keeps its tap
    e.preventDefault();
    // vertical by writing-mode, or taller than wide (older WebKit's appearance: slider-vertical, max at the top)
    const cs = getComputedStyle(input), wm = cs.writingMode.startsWith('vertical'), r = input.getBoundingClientRect();
    const vert = wm || r.height > r.width;
    t = { id: e.touches[0].identifier, x0: e.touches[0].clientX, y0: e.touches[0].clientY, v0: parseFloat(input.value), moved: false,
      vert, sign: vert && (!wm || cs.direction === 'rtl') ? -1 : 1 };
  }, { passive: false });
  area.addEventListener('touchmove', (e) => {
    if (!t) return;
    const f = [...e.touches].find((q) => q.identifier === t.id);
    if (!f) return;
    e.preventDefault();
    const min = parseFloat(input.min), max = parseFloat(input.max), r = input.getBoundingClientRect();
    const d = t.vert ? f.clientY - t.y0 : f.clientX - t.x0, len = Math.max(1, t.vert ? r.height : r.width);
    let v = t.v0 + t.sign * d / len * (max - min);
    const st = parseFloat(input.step);
    if (st > 0) v = min + Math.round((v - min) / st) * st;
    v = Math.max(min, Math.min(max, v));
    if (v === parseFloat(input.value)) return;
    input.value = String(v); t.moved = true;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, { passive: false });
  const end = () => { if (t && t.moved) input.dispatchEvent(new Event('change', { bubbles: true })); t = null; };
  area.addEventListener('touchend', end);
  area.addEventListener('touchcancel', end);
}
for (const [id, area] of [['nsGlobeDist', '.nsg-row'], ['nsGlobeFov', '.nsg-row'], ['nightSkyPlanetZoom', '#nightSkyPlanetZoomCtl'],
  ['skyMap3DZoom', '#skyMap3DZoomCtl'], ['theaterZoom', '#theaterZoomCtl'],
  ['nightSkyAllskyOpacity', '#nightSkyAllskyOpacityCtl'], ['locPickAltRange', '.lp-alt-scale'],
  ['locPickLonRange', '#locPickLonCtl'], ['eclMapTimeRange', '.emt-range']]) {
  const el = document.getElementById(id);
  if (el) _tchRelSlider(el, el.closest(area));
}
