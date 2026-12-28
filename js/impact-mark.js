// ─── Impact mark: a place on the photo where something hit the can ─────────────────────────────
// A preset (presets.json) may carry `impact`: {x, y, from, until?, approx?, title, note?}. x, y: the place as
// a fraction of the scan's width and height (0..1, from its top left corner). from, until: local dates
// "YYYY-MM-DD" between which it happened (without `until` the day itself; approx: true
// marks that day as an estimate, '~29 Nov' in the label and 'around 29 Nov' in the hint). It does not change the
// calibration, so it is not one of `changes` (calib-segments.js) and starts no period.
// The photo shows a reticle with `title` and the dates, in Gallery and in the Analyzer's Image view
// (not in the split screen and not on the real image). The story (`note`) is the hint on hover or tap
// of the reticle and a row of the metadata popup.

const IMPACT_COLOR = '#ff5a36';
const IMPACT_R = 13;   // radius of the reticle's ring, canvas px

function _impactOf(key) {
  const p = typeof PRESETS !== 'undefined' && PRESETS && key ? PRESETS[key] : null;
  const m = p && p.impact, ok = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  return m && m.x >= 0 && m.x <= 1 && m.y >= 0 && m.y <= 1 && ok(m.from) && typeof m.title === 'string' ? m : null;
}
// The mark of the shown photo, or null.
function _impactLive() {
  if (!imgBitmap || splitActive || galleryState.layer === 2 || (currentMode === 'analyzer' && _anaView === 2)) return null;
  return _impactOf(imgGalleryKey);
}
function _impactUntil(m) { return typeof m.until === 'string' && m.until > m.from ? m.until : null; }
// "22 to 29 Nov", "28 Oct to 3 Nov", "29 Nov", an estimate with `about` before it ("~29 Nov")
function _impactWhen(m, about) {
  const u = _impactUntil(m);
  if (!u) return (m.approx === true ? about : '') + _calSegFmtDate(m.from);
  return (m.from.slice(0, 7) === u.slice(0, 7) ? Number(m.from.slice(8, 10)) : _calSegFmtDate(m.from)) + ' to ' + _calSegFmtDate(u);
}
function _impactHint(m) { return m.title + ' ' + _impactWhen(m, 'around ') + (m.note ? ': ' + m.note : ''); }

let _impactOpen = false;   // Gallery: the story is shown at the reticle (hover or tap)
function _impactDraw(W, H) {
  const m = _impactLive();
  if (!m) { _impactOpen = false; return; }
  const x = m.x * W, y = m.y * H, R = IMPACT_R;
  ctx.save();
  ctx.setLineDash([]);
  for (const [col, w] of [['rgba(0,0,0,0.75)', 4], [IMPACT_COLOR, 1.6]]) {   // on a dark outline
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {   // four arms, open in the middle
      ctx.moveTo(x + dx * 5, y + dy * 5); ctx.lineTo(x + dx * (R + 8), y + dy * (R + 8));
    }
    ctx.stroke();
  }
  ctx.fillStyle = IMPACT_COLOR;
  ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  // title and dates beside it, on the side with more room
  ctx.font = "11px 'Share Tech Mono'";
  ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  const right = x < W / 2, tx = x + (right ? 1 : -1) * (R + 12);
  ctx.textAlign = right ? 'left' : 'right';
  [[m.title, -13, IMPACT_COLOR], [_impactWhen(m, '~'), 0, '#ffffff']].forEach(([t, dy, col]) => {
    ctx.strokeText(t, tx, y - 8 + dy); ctx.fillStyle = col; ctx.fillText(t, tx, y - 8 + dy);
  });
  ctx.restore();
  if (_impactOpen && currentMode === 'gallery') _calSegHintBox(_impactHint(m), x, y + 34, W, H, IMPACT_COLOR);
}
// The mark's hint when (x, y) in canvas px lies on the reticle, else ''.
function _impactHit(x, y) {
  const m = x >= 0 ? _impactLive() : null;
  return m && Math.hypot(x - m.x * canvasLW, y - m.y * canvasLH) <= IMPACT_R + 8 ? _impactHint(m) : '';
}
// Gallery has no crosshair and no hover of its own (controls.js): the reticle opens its story here.
function _impactPointer(e) {
  if (currentMode !== 'gallery' || !_impactLive()) return;
  const r = container.getBoundingClientRect(), b = getImageBounds();
  const on = !(e.target.closest && e.target.closest('button, a, [role=button]'))
    && !!_impactHit((e.clientX - r.left - b.ox) * canvasLW / b.iw, (e.clientY - r.top - b.oy) * canvasLH / b.ih);
  if (on !== _impactOpen) { _impactOpen = on; container.style.cursor = on ? 'help' : 'default'; draw(); }
}
container.addEventListener('mousemove', _impactPointer);
container.addEventListener('click', _impactPointer);
container.addEventListener('mouseleave', () => {
  if (_impactOpen) { _impactOpen = false; if (currentMode === 'gallery') container.style.cursor = 'default'; draw(); }
});

// Row and story in the metadata popup, after the calibration changes (_calSegMeta empties the box).
function _impactMeta(key) {
  const box = document.getElementById('metaChanges'), m = _impactOf(key);
  if (!box || !m) return;
  const add = (cls, txt, to) => { const e = document.createElement('div'); e.className = cls; e.textContent = txt; to.appendChild(e); return e; };
  const row = add('meta-row', '', box), u = _impactUntil(m);
  add('meta-label', m.title, row);
  add('meta-val', (m.approx === true && !u ? '~' : '') + formatMetaDate(m.from) + (u ? ' to ' + formatMetaDate(u) : ''), row).style.color = IMPACT_COLOR;
  if (m.note) add('meta-note', m.note, box);
}
