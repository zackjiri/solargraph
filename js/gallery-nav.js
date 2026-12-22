// Gallery: the photo shown, named, and stepped without the list (#galNav over the canvas, bottom
// centre). ‹ and › (and the keyboard's ← →) go to the previous and next photo in the list's order,
// across generations: past a generation's last photo to the next one's first, back from a first
// photo to the previous one's last. The caption names the photo in three blocks, each its own
// colour: the generation, the photo's number and the view (raw scan, enhanced, split screen).
// A step goes through the list's own radio buttons, so the calibration, the address, the exposure
// and the CHMI data follow as after a click in the list, the view kept included (_galShowKeptView,
// controls.js). A click on a caption block steps it, after the last back to the first: the
// generation (to its first photo), the photo within the generation, the view (raw, enhanced, split).
const GAL_NAV_VIEW = { 0: 'raw scan', 1: 'enhanced', 2: 'split screen' };
// The Analyzer's Image view shows the same bar (body.view-ana-image, render-route.js). Its view block
// steps enhanced, raw scan, real image (the photo's L2 alone, no split screen), the views the photo
// has; every photo opens enhanced (_galShowKeptView, controls.js). A view step reloads only the
// picture, not the calibration (loadGalleryImage(true)). The Gallery's own view stays as it was.
const ANA_NAV_VIEW = { 1: 'enhanced', 0: 'raw scan', 2: 'real image' }, ANA_NAV_ORDER = [1, 0, 2];
let _anaView = 1;
function _galNavInAna() { return document.body.classList.contains('view-ana-image'); }
function _galNavLayers() {
  const gen = FILELIST && FILELIST.generations.find((g) => g.id === galleryState.genId);
  const im = gen && gen.images.find((i) => i.index === galleryState.imageIndex);
  return im ? im.layers : [1];
}
function _anaNavSetView(v) {
  if (v === _anaView && galleryState.layer === v) return;
  _anaView = v; galleryState.layer = v;
  loadGalleryImage(true);
}
// leaving the Image view (3D Model, Sun Graph, Sky Dome take the picture too): back to enhanced
function _anaNavRouteSync() {
  if (currentMode === 'analyzer' && !_galNavInAna() && _anaView !== 1) _anaNavSetView(1);
  _galNavSync();
}
// every photo in order: [{ genId, index }]
function _galNavAll() {
  if (!FILELIST) return [];
  return FILELIST.generations.flatMap((g) => g.images.map((im) => ({ genId: g.id, index: im.index })));
}
function _galNavPos() {
  return _galNavAll().findIndex((p) => p.genId === galleryState.genId && p.index === galleryState.imageIndex);
}
function _galNavView() {
  const v = document.querySelector('input[name="view"]:checked');
  return v ? parseInt(v.value, 10) : galleryState.layer;
}
// the view radio button for v, as a click on it would (does nothing when it is checked already)
function _galNavSetView(v) {
  const r = document.querySelector('input[name="view"][value="' + v + '"]');
  if (!r || r.disabled || r.checked) return;
  r.checked = true; r.dispatchEvent(new Event('change'));
}
function _galNavStep(d) {
  const all = _galNavAll(), to = all[_galNavPos() + d];
  if (!to) return;
  if (to.genId !== galleryState.genId) {
    const g = document.querySelector('input[name="generation"][value="' + to.genId + '"]');
    if (!g) return;
    g.checked = true; g.dispatchEvent(new Event('change'));   // builds its photos, loads the first
  }
  if (to.index !== galleryState.imageIndex) {
    const im = document.querySelector('input[name="image"][value="' + CSS.escape(String(to.index)) + '"]');
    if (im) { im.checked = true; im.dispatchEvent(new Event('change')); }
  }
}
// the generation and number blocks: the next radio button of the list's group, after the last the first
function _galNavCycle(name) {
  const all = [...document.querySelectorAll('input[name="' + name + '"]')].filter((r) => !r.disabled);
  if (all.length < 2) return;
  const i = all.findIndex((r) => r.checked), to = all[(i + 1) % all.length];
  to.checked = true; to.dispatchEvent(new Event('change'));
}
[['galNavGen', 'generation', 'Next generation (after the last, the first)'], ['galNavNum', 'image', 'Next photo of this generation (after the last, the first)']].forEach(([id, name, tip]) => {
  const el = document.getElementById(id);
  el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = tip;
  el.addEventListener('click', () => _galNavCycle(name));
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); _galNavCycle(name); } });
});
// the view block: the next view the photo has (raw, enhanced, split screen, raw again)
document.getElementById('galNavView').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); }
});
document.getElementById('galNavView').addEventListener('click', () => {
  if (_galNavInAna()) {
    const has = _galNavLayers(), i = ANA_NAV_ORDER.indexOf(_anaView);
    for (let k = 1; k <= 3; k++) {
      const v = ANA_NAV_ORDER[(i + k) % 3];
      if (has.includes(v)) { _anaNavSetView(v); return; }
    }
    return;
  }
  const now = _galNavView();
  for (let k = 1; k <= 3; k++) {
    const v = (now + k) % 3, r = document.querySelector('input[name="view"][value="' + v + '"]');
    if (r && !r.disabled) { _galNavSetView(v); return; }
  }
});
function _galNavSync() {
  const box = document.getElementById('galNav');
  const gen = FILELIST && FILELIST.generations.find((g) => g.id === galleryState.genId);
  if (!gen || galleryState.imageIndex === null) { box.hidden = true; return; }
  box.hidden = false;
  const view = document.querySelector('input[name="view"]:checked');
  document.getElementById('galNavGen').textContent = gen.label;
  document.getElementById('galNavNum').textContent = '#' + galleryState.imageIndex;
  const vb = document.getElementById('galNavView'), ana = _galNavInAna();
  vb.textContent = ana ? ANA_NAV_VIEW[_anaView] : (GAL_NAV_VIEW[view ? view.value : galleryState.layer] || '');
  vb.title = ana ? 'Next view: enhanced, raw scan, real image' : 'Next view: raw scan, enhanced, split screen';
  const i = _galNavPos(), n = _galNavAll().length;
  document.getElementById('btnGalNavPrev').disabled = i <= 0;
  document.getElementById('btnGalNavNext').disabled = i < 0 || i >= n - 1;
}
// every load of a photo or of its view passes through loadGalleryImage (controls.js)
{
  const load = loadGalleryImage;
  loadGalleryImage = function () { const r = load.apply(this, arguments); _galNavSync(); return r; };
}
document.getElementById('btnGalNavPrev').addEventListener('click', () => _galNavStep(-1));
document.getElementById('btnGalNavNext').addEventListener('click', () => _galNavStep(1));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.ctrlKey || e.metaKey || e.altKey || !(document.body.classList.contains('view-gallery') || _galNavInAna())) return;
  if (e.target instanceof Element && e.target.closest('input, select, textarea, [contenteditable], [role=slider], .wheel-track')) return;
  e.preventDefault();
  _galNavStep(e.key === 'ArrowLeft' ? -1 : 1);
});
