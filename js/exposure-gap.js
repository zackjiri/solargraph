// ─── Unexposed days: a can taken down before it was found ──────────────────────────────────────
// A Gallery image's metadata (filelist.json) may carry `unexposed`: {from, until, note?}, local dates
// "YYYY-MM-DD". The can stopped exposing on `from` (its traces end on the day before, exposure_end)
// and was found on `until`. The days from..until belong to the year the can should have seen but
// did not, so the Analyzer marks them:
// - on the photo, with Sun's paths on: a pink half-transparent area between the Sun's paths of
//   `from` and `until`, edged by those two paths (dashed), labelled with Labels on;
// - in the Sun Graph: a pink hatched band over the same days, "not exposed" ("handled") at its foot;
// - a hint on hover over either (the story, with `note`), and rows in the metadata popup.
// Each path is drawn with the calibration of its own day (calib-segments.js), as the Sun's paths.

const EXP_GAP_FILL = 'rgba(255,105,180,0.26)';
const EXP_GAP_LINE = '#ff69b4';

// The `unexposed` record of the current Gallery image, or null (no metadata, an uploaded image).
function _expGapCurrent() {
  if (typeof currentExposure === 'undefined' || !currentExposure) return null;
  if (!FILELIST || galleryState.genId === null || galleryState.imageIndex === null) return null;
  const gen = FILELIST.generations.find(g => g.id === galleryState.genId);
  const img = gen && gen.images.find(i => i.index === galleryState.imageIndex);
  const u = img && img.metadata && img.metadata.unexposed;
  const ok = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  return u && ok(u.from) && ok(u.until) && u.from <= u.until ? u : null;
}
// What the days were: 'Not exposed' (taken down, absent cause) or 'Handled' (cause: 'handled',
// the can stayed and kept exposing while people moved it, so its traces after `from` are not the scene's).
function _expGapTitle(u) { return u.cause === 'handled' ? 'Handled' : 'Not exposed'; }
// "Not exposed 19 Feb to 13 Apr: <note>", "Handled 26 Feb to 5 May: <note>"
function _expGapHint(u) {
  return _expGapTitle(u) + ' ' + _calSegFmtDate(u.from) + ' to ' + _calSegFmtDate(u.until) + (u.note ? ': ' + u.note : '');
}

// ── Photo ───────────────────────────────────────────────────────────────────────────────────────
let _expGapPoly = null;   // the area's outline in canvas px, for the hover hint
function _expGapPath(W, date) {
  const doy = _calSegDateDoy(date);
  return _calSegWith(_calSegForDoy(doy), () => _calSegPathPoints(W, doy)).flat();
}
function _expGapDraw(W, H) {
  _expGapPoly = null;
  const u = _expGapCurrent();
  if (!u) return;
  const a = _expGapPath(W, u.from), b = _expGapPath(W, u.until);
  if (a.length < 2 || b.length < 2) return;
  const poly = a.concat(b.slice().reverse());
  _expGapPoly = poly;
  const op = Math.min(1, dispOpacity * 1.1);
  ctx.save();
  ctx.globalAlpha = op;
  ctx.fillStyle = EXP_GAP_FILL;
  ctx.beginPath();
  ctx.moveTo(poly[0].px, poly[0].py);
  for (const p of poly) ctx.lineTo(p.px, p.py);
  ctx.closePath();
  ctx.fill();
  // the two bounding paths, dashed on a dark outline as the period dividers
  for (const line of [a, b]) {
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(line[0].px, line[0].py); for (const p of line) ctx.lineTo(p.px, p.py); ctx.stroke();
    ctx.strokeStyle = EXP_GAP_LINE; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(line[0].px, line[0].py); for (const p of line) ctx.lineTo(p.px, p.py); ctx.stroke();
  }
  ctx.restore();
  // Edge labels inside the area: under the later path, above the earlier one
  if (showLabels) {
    ctx.save();
    ctx.font = "10px 'Share Tech Mono'";
    ctx.fillStyle = EXP_GAP_LINE;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 2.5;
    const put = (txt, p, align, dy) => {
      ctx.textAlign = align;
      const x = align === 'left' ? Math.max(2, p.px + 4) : Math.min(W - 2, p.px - 4);
      ctx.strokeText(txt, x, p.py + dy); ctx.fillText(txt, x, p.py + dy);
    };
    const tFrom = (u.cause === 'handled' ? 'handled from ' : 'no traces from ') + _calSegFmtDate(u.from), tUntil = 'found ' + _calSegFmtDate(u.until);
    const lowFirst = a[0].py >= b[0].py;   // which path runs lower on the photo
    const [lo, hi, tLo, tHi] = lowFirst ? [a, b, tFrom, tUntil] : [b, a, tUntil, tFrom];
    put(tLo, lo[0], 'left', -5); put(tLo, lo[lo.length - 1], 'right', -5);
    put(tHi, hi[0], 'left', 12); put(tHi, hi[hi.length - 1], 'right', 12);
    ctx.restore();
  }
}
// The hint text when (x, y) lies in the area, else ''.
function _expGapPhotoHit(x, y) {
  const poly = _expGapPoly;
  if (!poly || x < 0) return '';
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i], pj = poly[j];
    if ((pi.py > y) !== (pj.py > y) && x < (pj.px - pi.px) * (y - pi.py) / (pj.py - pi.py) + pi.px) inside = !inside;
  }
  const u = inside ? _expGapCurrent() : null;
  return u ? _expGapHint(u) : '';
}

// ── Sun Graph ───────────────────────────────────────────────────────────────────────────────────
let _expGapSgMark = null;
function _expGapSgDraw(c, g) {
  _expGapSgMark = null;
  const u = _expGapCurrent();
  if (!u) return;
  const x0 = g.dayToX(_calSegDateDoy(u.from)), x1 = g.dayToX(_calSegDateDoy(u.until) + 1);
  if (!(x1 > x0)) return;
  c.save();
  // hatched, not filled: the Sun Graph's own pink is "sunlight hitting a pinhole"
  c.beginPath(); c.rect(x0, g.py0, x1 - x0, g.ph); c.clip();
  c.strokeStyle = 'rgba(255,105,180,0.55)'; c.lineWidth = 1.5;
  c.beginPath();
  for (let t = x0 - g.ph; t < x1; t += 9) { c.moveTo(t, g.py0 + g.ph); c.lineTo(t + g.ph, g.py0); }
  c.stroke();
  c.restore(); c.save();   // the clip off for the edges and the label
  c.strokeStyle = EXP_GAP_LINE; c.lineWidth = 1; c.setLineDash([6, 4]);
  for (const x of [x0, x1]) { c.beginPath(); c.moveTo(x, g.py0); c.lineTo(x, g.py0 + g.ph); c.stroke(); }
  c.setLineDash([]);
  if (g.showLabels) {
    c.font = "10px 'Share Tech Mono', monospace";
    c.textBaseline = 'bottom'; c.textAlign = 'left';
    const txt = _expGapTitle(u).toLowerCase(), tx = x0 + 4, ty = g.py0 + g.ph - 4;
    c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 2.5; c.strokeText(txt, tx, ty);
    c.fillStyle = EXP_GAP_LINE; c.fillText(txt, tx, ty);
  }
  c.restore();
  _expGapSgMark = { x0, x1, py0: g.py0, ph: g.ph };
}
function _expGapSgHit(x, y) {
  const mk = _expGapSgMark;
  if (!mk || y < mk.py0 || y > mk.py0 + mk.ph || x < mk.x0 || x > mk.x1) return '';
  const u = _expGapCurrent();
  return u ? _expGapHint(u) : '';
}

// ── Metadata popup ──────────────────────────────────────────────────────────────────────────────
function _expGapMeta(m) {
  const row = document.getElementById('metaGapRow'), note = document.getElementById('metaGapNote');
  if (!row) return;
  const u = m && m.unexposed;
  row.style.display = u ? '' : 'none';
  note.style.display = u && u.note ? '' : 'none';
  if (!u) return;
  document.getElementById('metaGapLabel').textContent = _expGapTitle(u);
  document.getElementById('metaGap').textContent = formatMetaDate(u.from) + ' to ' + formatMetaDate(u.until);
  note.textContent = u.note || '';
}
