// Compact layout for phones (body.compact): the canvas takes the screen, the controls sit in a
// strip at the edge (landscape) or a bar on top (portrait), the side panels open as sheets and the
// info panels over the canvas start folded. The layout is chosen once at load: a touch screen
// whose shorter side is under CMP_MIN_SIDE CSS px gets it, unless the visitor picked Compact or
// Full by hand (localStorage solargraphyLayout); turning the phone or the on-screen keyboard
// never switches it. Everything in the desktop layout stays as it is.
const CMP_MIN_SIDE = 600;
const CMP_KEY = 'solargraphyLayout';

function _cmpDecide({ coarse, minSide, saved }) {
  if (saved === 'compact') return true;
  if (saved === 'full') return false;
  return !!coarse && minSide < CMP_MIN_SIDE;
}
function _cmpIsOn() { return document.body.classList.contains('compact'); }
function _cmpLandscape() { return innerWidth > innerHeight; }
function _cmpCoarse() { return matchMedia('(pointer: coarse)').matches; }
// Fullscreen of the page or an element: not on an iPhone (Safari gives it only to video), where
// the page runs full screen only from the Home Screen
function _cmpFsSupported() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }
function _cmpStandalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
// run from the Home Screen of an iPhone or iPad: body.cmp-standalone, for the extra gap under the
// status bar (--cmp-sat, --sa-top in style.css). Only there: iOS lays the status bar and its blurred
// band over the page; an app installed on a computer (Chrome, Edge, Safari's Dock) or on Android has
// its own title or status bar outside the page and needs no gap. (iPadOS reports a Mac, but with touch.)
function _cmpIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
document.body.classList.toggle('cmp-standalone', _cmpStandalone() && _cmpIOS());
// an iPad (not an iPhone): its status bar stays in landscape too, so the phone layout's landscape
// needs the gap there as well (body.cmp-tablet, style.css)
document.body.classList.toggle('cmp-tablet', _cmpStandalone() && _cmpIOS() && !/iPhone|iPod/.test(navigator.userAgent));
// the menu's copyright line: the year and the version from the page's own footer (.info-bar), the
// one place the version is written
{
  const t = document.querySelector('.info-bar').textContent, y = t.match(/©\s*(\d{4})/), v = t.match(/ver\.\s*([\w.\-]+)/);
  if (y) document.getElementById('cmpMenuYear').textContent = y[1];
  document.getElementById('cmpMenuVer').textContent = v ? v[1] : '';
}
function _cmpSaved() {
  try { const v = localStorage.getItem(CMP_KEY); return v === 'compact' || v === 'full' ? v : null; }
  catch (e) { return null; }
}
// Switches the layout: closes whatever compact opened, then lets every view re-measure its canvas
// (the same 'resize' the window sends), as the fullscreen code does (_appFsRelayout)
function _cmpApply(on) {
  if (typeof _cmpCloseAll === 'function') _cmpCloseAll();
  // a switch starts from the plain page: the app's fullscreen is one of the things that close
  if (document.body.classList.contains('app-fullscreen') && typeof _appFsSet === 'function') _appFsSet(false);
  document.body.classList.toggle('compact', !!on);
  _cmpSyncOrientation();
  if (typeof _cmpOnApply === 'function') _cmpOnApply(!!on);
  window.dispatchEvent(new Event('resize'));
}
function _cmpSetChoice(choice) {
  try { localStorage.setItem(CMP_KEY, choice); } catch (e) { /* private mode: this session only */ }
  _cmpApply(choice === 'compact');
}
// Turning the phone: the views' own resize listeners (registered before this file) have measured
// with the old orientation's strip and bar; when the class flips, one more resize lets them
// measure the new layout.
let _cmpOrientBusy = false;
function _cmpSyncOrientation() {
  const want = _cmpIsOn() && _cmpLandscape();
  if (document.body.classList.contains('cmp-landscape') === want) return;
  document.body.classList.toggle('cmp-landscape', want);
  if (_cmpOrientBusy) return;
  _cmpOrientBusy = true;
  try { window.dispatchEvent(new Event('resize')); } finally { _cmpOrientBusy = false; }
}
window.addEventListener('resize', _cmpSyncOrientation);

// ── The bar / strip and the mode menu ──
// The bar's buttons stand in for the header's (hidden in compact): modes, theme, time mode, globe,
// fullscreen. The menu shows the current choices; its items click the header's own controls, so
// every mode change still goes through one path.
const CMP_MODE_BTN = { gallery: 'btnModeGallery', analyzer: 'btnModeAnalyzer', eclipse: 'btnModeEclipse', 'night-sky': 'btnModeNightSky' };
function _cmpMode() {
  if (typeof nightSkyActive !== 'undefined' && nightSkyActive) return 'night-sky';
  if (typeof eclipseActive !== 'undefined' && eclipseActive) return 'eclipse';
  return typeof currentMode !== 'undefined' && currentMode === 'gallery' ? 'gallery' : 'analyzer';
}
// The left panel's button: Gallery's list of exposures (a stack of photos), Analyzer's 3D
// visualisation of the can with the Sun's path (a can), Eclipse's event panel (the eclipse)
const CMP_LEFT_ICO = {
  gallery: ['Exposures', '<rect x="7" y="3.5" width="13.5" height="11" rx="1.5"/><path d="M4 7.5v10a2 2 0 0 0 2 2h11"/><path d="M9.5 12l3-3 2.5 2.5 1.5-1.5 2 2"/>'],
  analyzer: ['3D visualisation and Sun path', '<ellipse cx="12" cy="6" rx="6.5" ry="2.5"/><path d="M5.5 6v12c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5V6"/><path d="M8 14.5l3-4 2.5 2 2.5-3"/>'],
  eclipse: ['Eclipse details', '<circle cx="10" cy="12" r="7"/><circle cx="14" cy="12" r="6" fill="currentColor" fill-opacity="0.35"/>'],
};
function _cmpSyncBar() {
  const mode = _cmpMode();
  document.getElementById('cmpModeLabel').textContent = mode.replace('-', ' ').toUpperCase();
  const left = typeof _cmpLeftPanel === 'function' ? _cmpLeftPanel() : null;
  const lb = document.getElementById('cmpBtnLeft');
  lb.style.display = left ? '' : 'none';
  if (left && lb.dataset.panel !== mode && CMP_LEFT_ICO[mode]) {   // the icon names the mode's own panel
    lb.dataset.panel = mode; lb.title = CMP_LEFT_ICO[mode][0]; lb.setAttribute('aria-label', lb.title);
    lb.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + CMP_LEFT_ICO[mode][1] + '</svg>';
  }
  if (document.body.classList.contains('cmp-panel-left') && _cmpSheet !== left) _cmpPanelClose();
  // the globe as the header's: gone in Gallery, locked with the calibration, ringed while open
  const hg = document.getElementById('btnHdrGlobe'), g = document.getElementById('cmpBtnGlobe');
  g.style.display = hg.style.display === 'none' ? 'none' : '';
  g.disabled = hg.disabled; g.title = hg.title;
  g.classList.toggle('locked', hg.classList.contains('locked')); g.classList.toggle('open', hg.classList.contains('open'));
  const fsBtn = document.getElementById('btnFullscreen');
  document.getElementById('cmpBtnFs').style.display = _cmpFsSupported() && fsBtn.style.display === 'flex' ? '' : 'none';
  document.getElementById('cmpLayoutToggle').classList.toggle('on', !_cmpIsOn() && _cmpCoarse());
  // the menu's current choices
  document.querySelectorAll('#cmpModeMenu [data-cmp-mode]').forEach((b) => b.classList.toggle('active', b.dataset.cmpMode === mode));
  const activeTime = document.querySelector('#timeModeMenu .time-mode-item.active');
  // the time choices only where they change something: the header shows its clock, not in Night Sky
  const timeShown = mode !== 'night-sky' && getComputedStyle(document.querySelector('.time-mode-wrap')).visibility !== 'hidden';
  document.querySelectorAll('#cmpModeMenu [data-cmp-time]').forEach((b) => b.classList.toggle('active', !!activeTime && b.dataset.cmpTime === activeTime.dataset.mode));
  document.getElementById('cmpMenuTime').style.display = timeShown ? '' : 'none';
  if (!timeShown) document.getElementById('cmpModeMenu').classList.remove('cmp-time-open');
  const th = document.getElementById('cmpMenuTheme'), thL = document.body.classList.contains('light') ? 'Dark theme' : 'Light theme';
  th.title = thL; th.setAttribute('aria-label', thL);
  const lay = document.getElementById('cmpMenuLayout');   // its text node only: the icon stays
  const t = [...lay.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || lay.appendChild(document.createTextNode(''));
  t.textContent = _cmpIsOn() ? 'Full layout' : 'Compact layout';
  document.getElementById('cmpMenuHome').style.display = !_cmpFsSupported() && !_cmpStandalone() ? '' : 'none';
}
function _cmpMenuOpen() {
  if (typeof _cmpPanelClose === 'function') _cmpPanelClose();   // an open sheet would cover the menu
  _cmpSyncBar();
  if (typeof _cmpMenuTreeSync === 'function') _cmpMenuTreeSync(true);
  document.getElementById('cmpModeMenu').classList.add('open');
  document.getElementById('cmpBtnMode').setAttribute('aria-expanded', 'true');
}
function _cmpMenuClose() {
  document.getElementById('cmpModeMenu').classList.remove('open', 'cmp-time-open');
  document.getElementById('cmpMenuTime').setAttribute('aria-expanded', 'false');
  document.getElementById('cmpBtnMode').setAttribute('aria-expanded', 'false');
}
function _cmpCloseAll() {
  _cmpMenuClose();
  if (typeof _cmpPanelClose === 'function') _cmpPanelClose();
}
document.getElementById('cmpBtnMode').addEventListener('click', (e) => {
  e.stopPropagation();
  if (document.getElementById('cmpModeMenu').classList.contains('open')) _cmpMenuClose(); else _cmpMenuOpen();
});
document.getElementById('cmpModeMenu').addEventListener('click', (e) => {
  const it = e.target.closest('.cmp-menu-item, #cmpMenuTheme, #cmpMenuTime');
  if (!it) return;
  if (it.id === 'cmpMenuTime') {   // the clock opens or closes the time choices under the head
    const m = document.getElementById('cmpModeMenu'), open = m.classList.toggle('cmp-time-open');
    it.setAttribute('aria-expanded', String(open)); return;
  }
  if (it.dataset.cmpMode) { _cmpPanelClose(); document.getElementById(CMP_MODE_BTN[it.dataset.cmpMode]).click(); }
  else if (it.dataset.cmpTime) { const t = document.querySelector('#timeModeMenu .time-mode-item[data-mode="' + it.dataset.cmpTime + '"]'); if (t) t.click(); }
  else if (it.id === 'cmpMenuTheme') {   // the menu stays: the new theme shows at once
    _cmpMenuKeep = true;   // (the header button's own click reaches the document's outside-click close)
    try { document.getElementById('btnTheme').click(); } finally { _cmpMenuKeep = false; }
    _cmpSyncBar(); return;
  }
  else if (it.id === 'cmpMenuLayout') { _cmpSetChoice(_cmpIsOn() ? 'full' : 'compact'); return; }
  _cmpMenuClose();
  _cmpSyncBar();
});
let _cmpMenuKeep = false;
document.addEventListener('click', (e) => {
  if (_cmpMenuKeep) return;
  if (!e.target.closest('#cmpModeMenu') && !e.target.closest('#cmpBtnMode')) _cmpMenuClose();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') _cmpCloseAll(); });
document.getElementById('cmpBtnGlobe').addEventListener('click', () => document.getElementById('btnHdrGlobe').click());
document.getElementById('cmpBtnFs').addEventListener('click', () => document.getElementById('btnFullscreen').click());
document.getElementById('cmpLayoutToggle').addEventListener('click', () => _cmpSetChoice('compact'));
// ── Side panels as sheets ──
// In compact the side panels leave the row and open over the canvas: in landscape from their own
// side, half the screen wide, the canvas still in view beside them; in portrait over the whole
// screen. One at a time. Closed by ✕, Escape, or a swipe toward the sheet's own edge.
const CMP_LEFT_PANELS = [['galleryPanel', 'Gallery'], ['can3dPanel', 'Pinhole can'], ['eclipsePanel', 'Eclipse']];
const CMP_SWIPE_PX = 60;
let _cmpSheet = null;   // the open sheet's element
function _cmpLeftPanel() {
  for (const [id] of CMP_LEFT_PANELS) {
    const el = document.getElementById(id);
    if (el && el.classList.contains('visible')) return el;
  }
  return null;
}
function _cmpSheetHead(el, title) {
  let head = el.querySelector(':scope > .cmp-sheet-head');
  if (!head) {
    head = document.createElement('div');
    head.className = 'cmp-sheet-head';
    head.innerHTML = '<span class="cmp-sheet-title"></span><button class="cmp-sheet-close" title="Close">✕</button>';
    head.querySelector('.cmp-sheet-close').addEventListener('click', () => _cmpPanelClose());
    el.prepend(head);
  }
  head.querySelector('.cmp-sheet-title').textContent = title;
}
function _cmpPanelOpen(side) {
  _cmpMenuClose();
  _cmpPanelClose();
  const el = side === 'left' ? _cmpLeftPanel() : document.getElementById('sidebar');
  if (!el) return;
  let title = 'Settings';
  if (side === 'left') {
    title = CMP_LEFT_PANELS.find(([id]) => id === el.id)[1];
    if (el.id === 'eclipsePanel') title = document.getElementById('eclipsePanelTitle').textContent || title;
  }
  _cmpSheetHead(el, title);
  el.classList.add('cmp-sheet');
  document.body.classList.add('cmp-panel-' + side);
  _cmpSheet = el;
  if (el.id === 'can3dPanel' && typeof theaterMode3D !== 'undefined' && theaterMode3D) draw3D();   // its own visualisation
}
function _cmpPanelClose() {
  if (_cmpSheet) _cmpSheet.classList.remove('cmp-sheet');
  _cmpSheet = null;
  document.body.classList.remove('cmp-panel-left', 'cmp-panel-right');
}
document.getElementById('cmpBtnLeft').addEventListener('click', () => {
  if (document.body.classList.contains('cmp-panel-left')) _cmpPanelClose(); else _cmpPanelOpen('left');
});
document.getElementById('cmpBtnRight').addEventListener('click', () => {
  if (document.body.classList.contains('cmp-panel-right')) _cmpPanelClose(); else _cmpPanelOpen('right');
});
// Swipe to close: a mostly horizontal drag of CMP_SWIPE_PX toward the sheet's own edge (in portrait
// the sheet covers the screen: the edge of the side it belongs to). Not from a slider, a wheel or a
// canvas inside the sheet, whose drags are their own.
{
  let x0 = null, y0 = 0;
  document.addEventListener('touchstart', (e) => {
    x0 = null;
    if (!_cmpSheet || e.touches.length !== 1 || !_cmpSheet.contains(e.target)) return;
    if (e.target.closest('input, select, textarea, canvas, .wheel-track')) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (x0 === null || !_cmpSheet) return;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    const toEdge = document.body.classList.contains('cmp-panel-left') ? -dx : dx;
    if (toEdge >= CMP_SWIPE_PX && Math.abs(dx) > 1.5 * Math.abs(dy)) _cmpPanelClose();
  }, { passive: true });
}

// A tap on the view beside an open sheet (the canvas column: the canvas, its buttons, the globe
// window) closes the sheet, and only that: the tap reaches nothing under it (no pin, no Location
// from the globe, no turn of the sky, no button)
{
  let eat = false;
  const inView = (e) => e.target instanceof Element && !!e.target.closest('.canvas-col') && !(_cmpSheet && _cmpSheet.contains(e.target));
  window.addEventListener('pointerdown', (e) => {
    if (!_cmpSheet || !document.body.classList.contains('compact') || !inView(e)) return;
    e.stopPropagation(); e.preventDefault();
    _cmpPanelClose();
    eat = true;
    setTimeout(() => { eat = false; }, 700);
  }, true);
  for (const type of ['pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click']) window.addEventListener(type, (e) => {
    if (!eat || !inView(e)) return;
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
    if (type === 'click') eat = false;
  }, { capture: true, passive: false });
}

// ── Info panels over the canvas ──
// Folded on entering compact into a round "i" in the corner where the panel sits; tapped open
// they become a bottom sheet (style.css). The panels' own collapse does both: the fold is the
// collapsed state, so the existing toggles and setters stay the one mechanism. Leaving compact
// puts back the states from before. A tap outside or a swipe down folds an open one again.
const CMP_FOLDS = [
  ['statusWrap', () => statusCollapsed, (c) => setStatusCollapsed(c)],
  ['imgLegendWrap', () => imgLegendCollapsed, (c) => setImgLegendCollapsed(c)],
  ['sgStatusWrap', () => sgStatusCollapsed, (c) => setSgStatusCollapsed(c)],
  ['sgLegendWrap', () => sgLegendCollapsed, (c) => setSgLegendCollapsed(c)],
  ['nightSkyStatusWrap', () => _nightSkyStatusCollapsed, (c) => _nightSkySetStatusCollapsed(c)],
  // the glow box keeps its fold in localStorage: a fold made by the compact layout is not stored
  ['locGlowWrap', () => _locGlow.collapsed, (c) => {
    let keep = null; try { keep = localStorage.getItem(LOC_GLOW_KEY); } catch (e) { /* blocked */ }
    _locGlowSetCollapsed(c);
    try { if (keep === null) localStorage.removeItem(LOC_GLOW_KEY); else localStorage.setItem(LOC_GLOW_KEY, keep); } catch (e) { /* blocked */ }
  }],
];
let _cmpFoldSaved = null;   // the panels' states from before compact
function _cmpFoldDefaults() {
  if (!_cmpFoldSaved) _cmpFoldSaved = CMP_FOLDS.map(([, get]) => get());
  for (const [, , set] of CMP_FOLDS) set(true);
}
function _cmpFoldRestore() {
  if (!_cmpFoldSaved) return;
  CMP_FOLDS.forEach(([, , set], i) => set(_cmpFoldSaved[i]));
  _cmpFoldSaved = null;
}
// (getClientRects, not offsetParent: an open sheet is position:fixed, whose offsetParent is null)
function _cmpFoldOpenWrap() {
  for (const [id] of CMP_FOLDS) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('collapsed') && el.getClientRects().length > 0) return el;
  }
  return null;
}
function _cmpFoldClose(el) {
  const f = CMP_FOLDS.find(([id]) => id === el.id);
  if (f) f[2](true);
}
document.addEventListener('click', (e) => {
  if (!_cmpIsOn()) return;
  for (const [id, get, set] of CMP_FOLDS) {
    const el = document.getElementById(id);
    if (el && !get() && el.getClientRects().length > 0 && !el.contains(e.target)) set(true);
  }
}, true);
{
  let y0 = null, wrap = null;
  document.addEventListener('touchstart', (e) => {
    y0 = null; wrap = null;
    if (!_cmpIsOn() || e.touches.length !== 1) return;
    const el = _cmpFoldOpenWrap();
    if (!el || !el.contains(e.target) || el.scrollTop > 0 || e.target.closest('input, canvas')) return;
    y0 = e.touches[0].clientY; wrap = el;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (y0 === null || !wrap) return;
    if (e.changedTouches[0].clientY - y0 >= CMP_SWIPE_PX) _cmpFoldClose(wrap);
    y0 = null; wrap = null;
  }, { passive: true });
}

// ── "Turn the phone for a larger view" ──
// In portrait the views of fixed proportions (the Gallery's photo, the Analyzer's image, a Sun
// Graph, Eclipse's PANORAMA, Sky Dome's Matrix) use a strip of the screen; a small hint says so
// until closed, once a session.
const CMP_HINT_KEY = 'cmpRotateHintClosed';
function _cmpFixedRatioView() {
  if (typeof _routeParts !== 'function') return false;
  const p = _routeParts().join('/').replace(/\/gen-\d+\/[^/]+$/, '');   // without the image
  return /^gallery\b/.test(p) || p === 'analyzer/image' || p === 'analyzer/sun-graph' || p === 'night-sky/visualization/sun-graph' ||
    p === 'eclipse/visualization/panorama' || p === 'analyzer/sky-dome/az-el-chart';
}
function _cmpRotateHintSync() {
  let closed = false;
  try { closed = sessionStorage.getItem(CMP_HINT_KEY) === '1'; } catch (e) { /* storage blocked */ }
  closed = closed || document.getElementById('cmpRotateHint').dataset.closed === '1';
  const on = _cmpIsOn() && !_cmpLandscape() && !closed && _cmpFixedRatioView();
  document.getElementById('cmpRotateHint').classList.toggle('on', on);
}
document.querySelector('#cmpRotateHint button').addEventListener('click', () => {
  try { sessionStorage.setItem(CMP_HINT_KEY, '1'); } catch (e) { /* storage blocked: closed until reload */ }
  document.getElementById('cmpRotateHint').classList.remove('on');
  document.getElementById('cmpRotateHint').dataset.closed = '1';
});
window.addEventListener('resize', _cmpRotateHintSync);
window.addEventListener('hashchange', () => setTimeout(_cmpRotateHintSync, 0));
setInterval(() => { if (_cmpIsOn()) _cmpRotateHintSync(); }, 1000);   // views switched by code, as the address follows them

// Keep the bar in step with whatever changes the mode or the header (clicks, the address, the
// fullscreen button's own visibility, the theme)
{
  const mo = new MutationObserver(() => _cmpSyncBar());
  for (const id of Object.values(CMP_MODE_BTN).concat(['btnHdrGlobe', 'btnFullscreen', 'galleryPanel', 'can3dPanel', 'eclipsePanel'])) mo.observe(document.getElementById(id), { attributes: true, attributeFilter: ['class', 'style', 'disabled'] });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', () => setTimeout(_cmpSyncBar, 0));
}
function _cmpOnApply(on) {
  if (on) _cmpFoldDefaults(); else _cmpFoldRestore();
  _cmpSyncBar(); _cmpRotateHintSync();
  if (typeof _cmpSyncSub === 'function') _cmpSyncSub();
  if (typeof _locPickBarFoldSync === 'function') _locPickBarFoldSync();   // render-locpick-bar.js
}

// ── The menu's sub-modes: under each mode its views (the wheels' names), one section open ──
// A route is the address after # (render-route.js); 'eclipse/visualization/@event' is the eclipse
// last opened (hidden while there is none). A name without a route only groups the ones under it.
const CMP_TREE = {
  analyzer: [['3D Model', 'analyzer/3d-model'], ['Image', 'analyzer/image'], ['Sun Graph', 'analyzer/sun-graph'],
    ['Sky Dome', null, [['Sky Map', 'analyzer/sky-dome/sky-map'], ['Az-El Chart', 'analyzer/sky-dome/az-el-chart'], ['Planetarium', 'analyzer/sky-dome/planetarium']]]],
  eclipse: [['Catalog', 'eclipse/catalog'],
    ['Visualization', null, [['Eclipse', 'eclipse/visualization/@event'], ['Planetarium', 'eclipse/visualization/planetarium'],
      ['Sky Map', 'eclipse/visualization/sky-map'], ['Panorama', 'eclipse/visualization/panorama']]]],
  'night-sky': [['Catalog', 'night-sky/catalog'],
    ['Visualization', null, [['Planetarium', 'night-sky/visualization/planetarium'], ['Sky Map', 'night-sky/visualization/sky-map'],
      ['Orbit', 'night-sky/visualization/orbit'], ['Sun Graph', 'night-sky/visualization/sun-graph']]]],
};
(function () {
  const menu = document.getElementById('cmpModeMenu');
  for (const [mode, items] of Object.entries(CMP_TREE)) {
    const btn = menu.querySelector('[data-cmp-mode="' + mode + '"]');
    const row = document.createElement('div'); row.className = 'cmp-menu-row';
    btn.before(row); row.appendChild(btn);
    const ar = document.createElement('button');
    ar.className = 'cmp-menu-arrow'; ar.dataset.cmpSect = mode; ar.title = 'Show or hide the views'; ar.setAttribute('aria-label', ar.title);
    ar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    row.appendChild(ar);
    const box = document.createElement('div'); box.className = 'cmp-menu-subs'; box.dataset.cmpSect = mode;
    const add = (list, depth) => {
      for (const [name, route, kids] of list) {
        const e = document.createElement(route ? 'button' : 'div');
        e.className = route ? 'cmp-menu-sub2' : 'cmp-menu-group'; e.textContent = name;
        e.style.paddingLeft = (28 + depth * 16) + 'px';
        if (route) { e.dataset.cmpRoute = route; e.setAttribute('role', 'menuitem'); }
        box.appendChild(e);
        if (kids) add(kids, depth + 1);
      }
    };
    add(items, 0);
    row.after(box);
  }
})();
function _cmpMenuTreeSync(openCurrent) {
  const menu = document.getElementById('cmpModeMenu'), mode = _cmpMode();
  const cur = typeof _routeViewParts === 'function' ? _routeViewParts().join('/') : '';
  const ev = typeof _eclipseActiveEvent !== 'undefined' && _eclipseActiveEvent ? _eclipseActiveEvent.id : null;
  for (const b of menu.querySelectorAll('[data-cmp-route]')) {
    const r = b.dataset.cmpRoute, isEv = r === 'eclipse/visualization/@event';
    if (isEv) b.style.display = ev ? '' : 'none';
    b.classList.toggle('active', isEv ? !!ev && cur.startsWith('eclipse/visualization/' + ev) : cur === r || cur.startsWith(r + '/'));
  }
  if (openCurrent) for (const sect of menu.querySelectorAll('.cmp-menu-subs')) {
    const on = sect.dataset.cmpSect === mode;
    sect.classList.toggle('open', on);
    menu.querySelector('.cmp-menu-arrow[data-cmp-sect="' + sect.dataset.cmpSect + '"]').classList.toggle('open', on);
  }
}
document.getElementById('cmpModeMenu').addEventListener('click', (e) => {
  const ar = e.target.closest('.cmp-menu-arrow');
  if (ar) {   // any section opens or closes by its arrow; the menu stays
    const sect = document.querySelector('#cmpModeMenu .cmp-menu-subs[data-cmp-sect="' + ar.dataset.cmpSect + '"]');
    ar.classList.toggle('open', sect.classList.toggle('open'));
    e.stopPropagation(); return;
  }
  const it = e.target.closest('[data-cmp-route]');
  if (!it) return;
  e.stopPropagation();
  let r = it.dataset.cmpRoute;
  if (r === 'eclipse/visualization/@event') r = 'eclipse/visualization/' + _eclipseActiveEvent.id;
  _cmpPanelClose(); _cmpMenuClose();
  location.hash = '#' + r;
}, true);

// ── Orbit's zoom panel (DIST, FIELD): folded to a "ZOOM" bar on a phone, a tap opens it ──
(function () {
  const p = document.getElementById('nsGlobeCamCtl');
  const b = document.createElement('button');
  b.id = 'cmpCamFold'; b.title = 'Show or hide the zoom'; b.setAttribute('aria-label', b.title);
  b.innerHTML = '<span>ZOOM</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  p.prepend(b); p.classList.add('cmp-folded');
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    b.setAttribute('aria-expanded', String(!p.classList.toggle('cmp-folded')));
    if (typeof drawNightSky === 'function') drawNightSky();   // the orientation rose sits under the panel
  });
})();

// ── The menu's icons (a proposal): one per item, at its left padding, so the indent stays ──
const CMP_ICO = {
  gallery: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  analyzer: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M5 16c3-7 11-7 14 0"/><circle cx="12" cy="10.5" r="1.6"/>',
  eclipse: '<circle cx="10" cy="12" r="7"/><circle cx="14" cy="12" r="6" fill="currentColor" fill-opacity="0.35"/>',
  'night-sky': '<path d="M15 4a8 8 0 1 0 5 13A7 7 0 0 1 15 4z"/><path d="M19 3v3M17.5 4.5h3"/>',
  '3d': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 17l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>',
  sungraph: '<path d="M3 20h18"/><path d="M4 18c3-12 13-12 16 0"/><path d="M7 18c2-7 8-7 10 0"/>',
  dome: '<path d="M3 18h18"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 11v7M8.5 12.5 12 18l3.5-5.5"/>',
  skymap: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3.5v17M3.5 12h17"/>',
  azel: '<path d="M4 4v16h16"/><path d="M6 18c3-10 9-10 12 0"/>',
  planetarium: '<path d="M3 17h18"/><path d="M5 17a7 7 0 0 1 14 0"/><circle cx="9" cy="13" r="0.8" fill="currentColor"/><circle cx="13.5" cy="11.5" r="0.8" fill="currentColor"/><circle cx="15.5" cy="14.5" r="0.8" fill="currentColor"/>',
  catalog: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
  vis: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  panorama: '<path d="M2.5 7c6 1.5 13 1.5 19 0v10c-6-1.5-13-1.5-19 0z"/><path d="M5 15l4-4 3 3 2-2 4 3"/>',
  orbit: '<circle cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-20 12 12)"/>',
  apparent: '<path d="M4 19h16"/><path d="M8 19l8-10v10"/><circle cx="7" cy="7" r="2"/>',
  mean: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  standard: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
  layout: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16v4"/>',
  about: '<path d="M4 5.5C7 4.5 9.5 4.5 12 6c2.5-1.5 5-1.5 8-.5v13c-3-1-5.5-1-8 .5-2.5-1.5-5-1.5-8-.5z"/><path d="M12 6v13"/>',
};
const CMP_ICO_FOR = {
  '[data-cmp-mode="gallery"]': 'gallery', '[data-cmp-mode="analyzer"]': 'analyzer', '[data-cmp-mode="eclipse"]': 'eclipse', '[data-cmp-mode="night-sky"]': 'night-sky',
  '[data-cmp-time="true"]': 'apparent', '[data-cmp-time="mean"]': 'mean', '[data-cmp-time="standard"]': 'standard',
  '#cmpMenuLayout': 'layout', '#cmpMenuReadme': 'about',
};
const CMP_ICO_ROUTE = [[/3d-model$/, '3d'], [/\/image$/, 'image'], [/sun-graph$/, 'sungraph'], [/sky-map$/, 'skymap'], [/az-el-chart$/, 'azel'],
  [/planetarium$/, 'planetarium'], [/catalog$/, 'catalog'], [/panorama$/, 'panorama'], [/orbit$/, 'orbit'], [/@event$/, 'eclipse']];
(function () {
  const menu = document.getElementById('cmpModeMenu');
  const put = (el, key) => {
    if (!el || !CMP_ICO[key] || el.querySelector(':scope > svg.cmp-ico')) return;
    el.insertAdjacentHTML('afterbegin', '<svg class="cmp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + CMP_ICO[key] + '</svg>');
  };
  for (const [sel, key] of Object.entries(CMP_ICO_FOR)) put(menu.querySelector(sel), key);
  for (const b of menu.querySelectorAll('[data-cmp-route]')) {
    const m = CMP_ICO_ROUTE.find(([re]) => re.test(b.dataset.cmpRoute)); if (m) put(b, m[1]);
  }
  for (const g of menu.querySelectorAll('.cmp-menu-group')) put(g, /dome/i.test(g.textContent) ? 'dome' : 'vis');
})();

// The canvas wheels carry the same icons (controls.js makeWheelPicker asks per label); in the phone
// layout every item shows its icon and only the centre one its name
const CMP_WHEEL_ICO = { 'image': 'image', '3d model': '3d', 'sun graph': 'sungraph', 'sky dome': 'dome', 'planetarium': 'planetarium',
  'sky map': 'skymap', 'az-el chart': 'azel', 'orbit': 'orbit', 'eclipse': 'eclipse', 'panorama': 'panorama', 'catalog': 'catalog', 'visualization': 'vis' };
function _cmpWheelIcon(label) {
  const k = CMP_WHEEL_ICO[String(label).trim().toLowerCase()];
  return k ? '<svg class="wheel-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + CMP_ICO[k] + '</svg>' : '';
}
for (const n of ['_modeWheel', '_eclipseSubWheel', '_eclSkyModeWheel', '_nightSkyTopWheel', '_nightSkySubmodeWheel', '_skyDomeProjWheel']) {
  try { const w = (0, eval)(n); if (w && typeof w.render === 'function') w.render(); } catch (e) { /* that wheel's script is absent */ }
}

// ── The view (the second level: Image, Sun Graph, Catalog...) as an icon top right ──
// The icon shows the current view with a chevron (it changes on a tap); a tap lists the mode's
// views (#cmpViewMenu) and a choice goes by the address. The mode's own wheel (third level)
// stays on the canvas.
const CMP_VIEWS = {
  analyzer: [['3D Model', '3d', 'analyzer/3d-model'], ['Image', 'image', 'analyzer/image'], ['Sun Graph', 'sungraph', 'analyzer/sun-graph'], ['Sky Dome', 'dome', 'analyzer/sky-dome']],
  eclipse: [['Catalog', 'catalog', 'eclipse/catalog'], ['Visualization', 'vis', 'eclipse/visualization']],
  'night-sky': [['Catalog', 'catalog', 'night-sky/catalog'], ['Visualization', 'vis', 'night-sky/visualization']],
};
const _cmpSvg = (k, cls) => '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + CMP_ICO[k] + '</svg>';
(function () {
  const b = document.createElement('button');
  b.id = 'cmpViewBtn'; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
  document.getElementById('cmpBtnMode').after(b);   // in the bar, always right after the menu
  const m = document.createElement('div');
  m.id = 'cmpViewMenu'; m.setAttribute('role', 'menu');
  document.body.appendChild(m);
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !m.classList.contains('open');
    if (open) {
      _cmpMenuClose(); _cmpPanelClose(); _cmpViewMenuFill();
      // the list hangs under the button (portrait) or beside it (landscape)
      const r = b.getBoundingClientRect();
      if (_cmpLandscape()) { m.style.left = Math.round(r.right + 6) + 'px'; m.style.top = Math.round(r.top) + 'px'; }
      else { m.style.left = Math.round(Math.max(8, Math.min(r.left, innerWidth - 198))) + 'px'; m.style.top = Math.round(r.bottom + 4) + 'px'; }
    }
    m.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
  });
  m.addEventListener('click', (e) => {
    const it = e.target.closest('[data-cmp-view]');
    if (!it) return;
    e.stopPropagation();
    _cmpViewMenuClose();
    let r = it.dataset.cmpView;
    if (r === 'eclipse/visualization') r += '/' + (typeof _eclipseActiveEvent !== 'undefined' && _eclipseActiveEvent ? _eclipseActiveEvent.id : 'planetarium');
    if (location.hash !== '#' + r) location.hash = '#' + r;
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#cmpViewMenu, #cmpViewBtn')) _cmpViewMenuClose(); });
})();
function _cmpViewMenuClose() {
  document.getElementById('cmpViewMenu').classList.remove('open');
  document.getElementById('cmpViewBtn').setAttribute('aria-expanded', 'false');
}
function _cmpViewCurrent() {
  const p = typeof _routeViewParts === 'function' ? _routeViewParts() : [];
  return p.length > 1 ? p[0] + '/' + p[1] : '';
}
function _cmpViewMenuFill() {
  const views = CMP_VIEWS[_cmpMode()] || [], cur = _cmpViewCurrent();
  document.getElementById('cmpViewMenu').innerHTML = '<div class="cmp-menu-label">View</div>' + views.map(([name, ico, r]) =>
    '<button class="cmp-menu-item' + (r === cur ? ' active' : '') + '" role="menuitem" data-cmp-view="' + r + '">' + _cmpSvg(ico, 'cmp-ico') + name + '</button>').join('');
}
function _cmpViewSync() {
  const b = document.getElementById('cmpViewBtn');
  const views = _cmpIsOn() ? CMP_VIEWS[_cmpMode()] : null, cur = _cmpViewCurrent();
  const v = views && views.find(([, , r]) => r === cur);
  document.body.classList.toggle('cmp-has-view', !!v);
  if (!v) { _cmpViewMenuClose(); return; }
  if (b.dataset.view !== cur) {
    b.dataset.view = cur;
    b.title = v[0] + ' · tap to change the view'; b.setAttribute('aria-label', b.title);
    b.innerHTML = _cmpSvg(v[1], 'cmp-view-ico') + '<svg class="cmp-view-more" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  }
}
window.addEventListener('hashchange', () => setTimeout(_cmpViewSync, 0));
setInterval(() => { if (_cmpIsOn()) _cmpViewSync(); }, 1000);

// ── Phone controls ──
// Portrait: the mode's own wheel (Planetarium/Sky Map, Sky Dome's projections, Eclipse's sky modes)
// stands in a row under the view's wheel (body.cmp-has-sub, its top in --cmp-sub-top); the
// controls along the bottom (Night Sky's time box, Eclipse's slider row) give the rotate hint its
// height (--cmp-bottom-used)
function _cmpSyncSub() {
  if (typeof _cmpViewSync === 'function') _cmpViewSync();
  const sub = [...document.querySelectorAll('#canvasContainer > .wheel-row')].some((e) => e.getClientRects().length);
  const on = _cmpIsOn() && !_cmpLandscape() && sub;
  if (document.body.classList.contains('cmp-has-sub') !== on) document.body.classList.toggle('cmp-has-sub', on);
  if (on) {
    const h = document.querySelector('.top-strip header');
    document.body.style.setProperty('--cmp-sub-top', Math.round(h.getBoundingClientRect().bottom) + 'px');
  }
  let used = 0;
  for (const id of ['nightSkyTimeWrap', 'eclipseSliderRow']) {
    const e = document.getElementById(id);
    if (e && e.getClientRects().length) used = Math.max(used, innerHeight - e.getBoundingClientRect().top);
  }
  const usedPx = Math.round(used) + 'px';
  if (document.body.style.getPropertyValue('--cmp-bottom-used') !== usedPx) {
    document.body.style.setProperty('--cmp-bottom-used', usedPx);
    // the Sky Maps are centred above these controls (_nightSkyLayout): redrawn when their height changes
    if (typeof nightSkyActive !== 'undefined' && nightSkyActive && typeof drawNightSky === 'function') drawNightSky();
    if (typeof eclipseActive !== 'undefined' && eclipseActive && eclipseSubView === 'sky' && typeof drawEclipseSky === 'function') drawEclipseSky();
  }
  // EQ lock (and Gallery): above the eclipse row's top, the Play button's speed label or the photo
  // markers over the slider (their count badges included), whichever is higher
  const er = document.getElementById('eclipseSliderRow'), cc = document.getElementById('canvasContainer');
  if (er && er.getClientRects().length) {
    let top = er.getBoundingClientRect().top;
    const sp = document.getElementById('eclipseSpeedBox');
    if (sp && sp.getClientRects().length) top = Math.min(top, sp.getBoundingClientRect().top);
    for (const m of document.querySelectorAll('#eclipseGalleryMarkers > .eclipse-gallery-marker')) {
      const b = m.querySelector('.eclipse-gallery-count');
      top = Math.min(top, (b || m).getBoundingClientRect().top);
    }
    const eqPx = Math.round(cc.getBoundingClientRect().bottom - top + 8) + 'px';
    if (document.body.style.getPropertyValue('--cmp-eq-bottom') !== eqPx) {
      document.body.style.setProperty('--cmp-eq-bottom', eqPx);
      // the eclipse scene is centred above these controls (_eclipseCentreY): redrawn when they move
      if (eclipseActive && eclipseSubView === 'visualization' && typeof drawEclipse === 'function')
        requestAnimationFrame(() => drawEclipse(parseFloat(document.getElementById('rngEclipseTime').value)));
    }
  }
}
for (const e of document.querySelectorAll('#canvasContainer > .wheel-row')) new MutationObserver(() => _cmpSyncSub()).observe(e, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
window.addEventListener('resize', () => _cmpSyncSub());
window.addEventListener('hashchange', () => setTimeout(_cmpSyncSub, 0));
setInterval(() => { if (_cmpIsOn()) _cmpSyncSub(); }, 1000);

// A filter row of buttons becomes a dropdown in compact; the buttons stay the state (a choice
// clicks its button, the list follows the buttons: which show, which is active)
function _cmpFilterSelect(group) {
  const sel = document.createElement('select');
  sel.className = 'cmp-filter-select'; sel.title = group.title; sel.setAttribute('aria-label', group.title);
  group.after(sel);
  const sync = () => {
    sel.textContent = '';
    for (const b of group.querySelectorAll('.ns-btn')) {
      if (b.hidden || b.style.display === 'none') continue;
      const o = document.createElement('option');
      o.value = b.dataset.type; o.textContent = b.textContent.trim(); o.selected = b.classList.contains('active');
      sel.appendChild(o);
    }
  };
  sel.addEventListener('change', () => { const b = group.querySelector('.ns-btn[data-type="' + sel.value + '"]'); if (b) b.click(); });
  new MutationObserver(sync).observe(group, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  sync();
}
document.querySelectorAll('.catalog-type-filter:not(#eclipseCatalogTypeFilter)').forEach(_cmpFilterSelect);
// The eclipse types as a dropdown of checkboxes (_eclipseCatalogTypeSet): any set of types, so the
// penumbral ones can be left out; ALL ticks every type. The types offered are the buttons shown
// (annular only with solar, penumbral only with lunar).
(function () {
  const group = document.getElementById('eclipseCatalogTypeFilter');
  if (!group) return;
  const wrap = document.createElement('div'); wrap.className = 'cmp-type-checks';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cmp-filter-select cmp-type-btn';
  btn.title = 'Eclipse types: tick the ones to show'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div'); list.className = 'cmp-type-list';
  wrap.append(btn, list); group.after(wrap);
  const shown = () => [...group.querySelectorAll('.ns-btn')].filter((b) => b.dataset.type !== 'all' && !b.hidden && b.style.display !== 'none').map((b) => [b.dataset.type, b.textContent.trim()]);
  const ticked = (types) => {   // the set in effect: the phone's ticks, else what the buttons mean
    if (_eclipseCatalogTypeSet) return types.filter((t) => _eclipseCatalogTypeSet.has(t));
    return types.filter((t) => (t === 'hybrid') || _eclipseTypePasses(t));
  };
  const sync = () => {
    const types = shown(), on = ticked(types.map(([t]) => t)), all = on.length === types.length;
    const off = types.filter(([t]) => !on.includes(t));
    btn.textContent = all ? 'ALL' : off.length === 1 && types.length > 2 ? 'ALL − ' + off[0][1] : types.filter(([t]) => on.includes(t)).map(([, n]) => n).join(', ');
    list.innerHTML = '<label><input type="checkbox" data-t="all"' + (all ? ' checked' : '') + '> ALL</label>'
      + types.map(([t, n]) => '<label><input type="checkbox" data-t="' + t + '"' + (on.includes(t) ? ' checked' : '') + '> ' + n + '</label>').join('');
  };
  const apply = (set) => { _eclipseCatalogTypeSet = set; sync(); _eclipseOnFiltersChanged(); };
  list.addEventListener('change', (e) => {
    const t = e.target.dataset.t, types = shown().map(([x]) => x);
    if (t === 'all') return apply(new Set(types));   // ALL ticks every type
    const set = new Set(ticked(types));
    if (e.target.checked) set.add(t); else set.delete(t);
    if (!set.size) set.add(t);   // at least one stays ticked
    apply(set);
  });
  btn.addEventListener('click', (e) => { e.stopPropagation(); btn.setAttribute('aria-expanded', String(wrap.classList.toggle('open'))); });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) { wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  new MutationObserver(sync).observe(group, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  sync();
})();
// Night Sky's time box height, for the round buttons that stand above it in portrait
(function () {
  const tw = document.getElementById('nightSkyTimeWrap');
  if (!tw) return;
  // --cmp-tb-h: the whole block (fold arrow, atmosphere note, box); --cmp-tbox-h: the box alone, for
  // the buttons on the right, beside the arrow and the note
  const box = document.getElementById('nightSkyTimeBox');
  const ro = new ResizeObserver(() => {
    const r = tw.getBoundingClientRect();
    document.body.style.setProperty('--cmp-tb-h', Math.round(r.height) + 'px');
    if (box) document.body.style.setProperty('--cmp-tbox-h', Math.round(r.bottom - box.getBoundingClientRect().top) + 'px');
  });
  ro.observe(tw); if (box) ro.observe(box);
})();
// The globe's modes and legend: shown, and put away by a button (this visit's choice)
(function () {
  const win = document.getElementById('locPickWin');
  if (!win) return;
  const b = document.createElement('button');
  b.id = 'cmpLpzToggle'; b.title = 'Show or hide the map modes and legend'; b.setAttribute('aria-label', b.title);
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="M2.5 12 12 17l9.5-5M2.5 16 12 21l9.5-5"/></svg>';
  win.appendChild(b);
  const LEG = ['locPickZoneLegend', 'locPickLpLegend', 'locPickDlLegend'];
  const sync = () => {   // the button only while one of the legends is there to put away
    // (put away = visibility hidden, so the display still says whether the layer has one)
    const any = LEG.some((id) => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none'; });
    if (b.hidden !== !any) b.hidden = !any;
  };
  b.addEventListener('click', () => {
    win.classList.toggle('cmp-lpz-off'); b.setAttribute('aria-pressed', String(!win.classList.contains('cmp-lpz-off')));
    if (typeof _locPickRequest === 'function') _locPickRequest();   // the scale bar goes with the legend
  });
  new MutationObserver(sync).observe(win, { attributes: true, attributeFilter: ['class'] });
  for (const id of LEG) { const e = document.getElementById(id); if (e) new MutationObserver(sync).observe(e, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
  sync();
})();

_cmpApply(_cmpDecide({ coarse: _cmpCoarse(), minSide: Math.min(innerWidth, innerHeight), saved: _cmpSaved() }));
