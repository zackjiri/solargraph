// ─── Calibration segments: a can turned during its exposure ────────────────────────────────────
// A preset (presets.json) may carry `changes`: a list, ordered by date, of the calibration keys that
// changed on a day of the exposure ({from, until?, approx?, note?, yaw_deg?, pitch_deg?, roll_deg?,
// horizon_mm?, radius_mm?}). The preset's own values hold from the start of the exposure; each
// change starts a new segment that takes the keys it lists and inherits the others from the segment
// before it. With `until` the change happened somewhere in from..until and the new values apply from
// `until`. The dates are local dates of the Location. period_default (1-based, absent = 1; the older
// name calib_default is read too) names the segment (period) that is active when the image loads.
//
// The calibration globals (core.js yawDeg, pitchDeg, rollDeg, horizonMm, radius, hScale) always hold
// the ACTIVE segment, the one chosen by the switch in the Calibration panel: the sliders edit it, and
// everything without a date (3D model, Sky Dome, grid, horizon) uses it; the cursor readout and the crosshair use the segment whose own days cover the pixel (_calSegPixel). Every
// day of the year belongs to a segment by its date (a day before the exposure to the first, a day
// after it to the last), and what belongs to a day (the Sun's paths on the photo, the Custom date
// path, the Sun Graph's days) runs through _calSegWith with that segment, so it does not change when
// the active segment does. An image without changes has
// no model (_calSegModel null) and every helper here is a no-op.

const CAL_SEG_KEYS = ['yaw_deg', 'pitch_deg', 'roll_deg', 'horizon_mm', 'radius_mm'];
// Colour of a period (segment) in the switch chips and the dividers: white for the active period,
// grey for the others. The dividers are always dashed on a dark outline, which keeps both readable
// on the scan and on the Sun Graph's light bands in either theme.
const CAL_SEG_ACTIVE_COLOR = '#ffffff';
const CAL_SEG_IDLE_COLOR = '#9a9a9a';
function _calSegColor(i) {
  const m = _calSegModel;
  return m && i === m.active ? CAL_SEG_ACTIVE_COLOR : CAL_SEG_IDLE_COLOR;
}
function _calSegRgba(i, a) {
  const h = _calSegColor(i);
  return 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + a + ')';
}
// { key: image key it belongs to, base: {values}, changes: [{from, until, note, own: {values}}],
//   active: index of the segment the globals hold, cur: index the globals hold right now }
let _calSegModel = null;
let _calSegDepth = 0;   // > 0 while _calSegWith has swapped another segment into the globals

function _calSegReadGlobals() {
  return { yaw_deg: yawDeg, pitch_deg: pitchDeg, roll_deg: rollDeg, horizon_mm: horizonMm, radius_mm: radius };
}
function _calSegWriteGlobals(v) {
  yawDeg = v.yaw_deg; pitchDeg = v.pitch_deg; rollDeg = v.roll_deg;
  horizonMm = v.horizon_mm; radius = v.radius_mm; hScale = radius / R;
}

// The model of the shown image, or null (an image without changes, or a model left from another image).
function _calSegLive() {
  const m = _calSegModel;
  if (!m) return null;
  return m.key === (typeof imgGalleryKey !== 'undefined' ? imgGalleryKey : null) ? m : null;
}

// Builds the model from a preset whose calibration is already in the globals (applyGalleryPreset,
// importPreset). key: the image the preset belongs to.
function _calSegInit(preset, key) {
  _calSegModel = null;
  const list = preset && Array.isArray(preset.changes) ? preset.changes : [];
  const changes = [];
  for (const c of list) {
    if (!c || typeof c.from !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(c.from)) continue;
    const own = {};
    for (const k of CAL_SEG_KEYS) if (typeof c[k] === 'number') own[k] = c[k];
    changes.push({
      from: c.from,
      until: typeof c.until === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.until) && c.until > c.from ? c.until : null,
      approx: c.approx === true,   // the date is a guess: 'around 25 Aug' / '~25 Aug' in the texts
      note: typeof c.note === 'string' ? c.note : '',
      cause: c.cause === 'dent' ? 'dent' : 'turn',   // what changed the projection: 'turned' / 'dented' in the texts
      own });
  }
  changes.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  if (changes.length) {
    // period_default (older name calib_default): the 1-based segment active when the image loads.
    const pd = Number.isInteger(preset.period_default) ? preset.period_default : preset.calib_default;
    const def = Number.isInteger(pd) ? Math.max(1, Math.min(changes.length + 1, pd)) : 1;
    _calSegModel = { key, base: _calSegReadGlobals(), changes, active: def - 1, cur: def - 1, def };
    if (def > 1) _calSegLoadUI(_calSegResolveRaw(_calSegModel)[def - 1]);
  }
  _calSegUpdateSwitch();
}
// Writes segment values into the globals, the sliders and their labels (no redraw).
function _calSegLoadUI(v) {
  _calSegWriteGlobals(v);
  const set = (id, x) => { const e = document.getElementById(id); if (e) e.value = x; };
  const lbl = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  const sg = (x) => (x >= 0 ? '+' : '') + x.toFixed(1);
  set('rngYaw', yawDeg); set('rngPitch', pitchDeg); set('rngRoll', rollDeg);
  set('rngHorizon', horizonMm); set('rngHScale', radius);
  lbl('lblYaw', sg(yawDeg) + '°'); lbl('lblPitch', sg(pitchDeg) + '°'); lbl('lblRoll', sg(rollDeg) + '°');
  lbl('lblHorizon', sg(horizonMm) + ' mm'); lbl('lblHScale', radius.toFixed(1) + ' mm');
}
function _calSegClear() {
  _calSegModel = null;
  _calSegUpdateSwitch();
}

// Puts the globals (slider edits) back into the active segment. A key of a later segment that the
// segment does not list itself stays inherited, so an edit of an earlier segment carries over.
function _calSegSync(m) {
  if (_calSegDepth > 0) return;
  const g = _calSegReadGlobals();
  if (m.active === 0) { m.base = g; return; }
  const ch = m.changes[m.active - 1];
  const prev = _calSegResolveRaw(m)[m.active - 1];
  for (const k of CAL_SEG_KEYS) {
    if (k in ch.own) ch.own[k] = g[k];
    else if (g[k] !== prev[k]) ch.own[k] = g[k];
  }
}
function _calSegResolveRaw(m) {
  const out = [Object.assign({}, m.base)];
  for (const ch of m.changes) out.push(Object.assign({}, out[out.length - 1], ch.own));
  return out;
}
// Full values of every segment (index 0 = the preset's own values).
function _calSegResolved() {
  const m = _calSegLive();
  if (!m) return null;
  _calSegSync(m);
  return _calSegResolveRaw(m);
}
// A string that changes whenever any segment or the active one changes: part of the cache keys of
// everything drawn per day. '' without a model.
function _calSegKey() {
  const segs = _calSegResolved();
  if (!segs) return '';
  const m = _calSegModel;
  return m.active + ':' + segs.map(s => CAL_SEG_KEYS.map(k => s[k]).join('/')).join(';')
    + ':' + m.changes.map(c => (c.until || c.from)).join(';');
}

// Runs fn with the globals set to segment idx and restores them. idx null (no model, or a day that
// is not in the exposure) or the segment the globals already hold: just runs fn.
function _calSegWith(idx, fn) {
  const m = _calSegLive();
  if (!m || idx === null || idx === undefined || idx === m.cur) return fn();
  const segs = _calSegResolved();
  if (!segs || !segs[idx]) return fn();
  const saved = _calSegReadGlobals(), savedH = hScale, savedCur = m.cur;
  _calSegDepth++;
  try {
    _calSegWriteGlobals(segs[idx]);
    m.cur = idx;
    return fn();
  } finally {
    yawDeg = saved.yaw_deg; pitchDeg = saved.pitch_deg; rollDeg = saved.roll_deg;
    horizonMm = saved.horizon_mm; radius = saved.radius_mm; hScale = savedH;
    m.cur = savedCur;
    _calSegDepth--;
  }
}

// ── Dates ───────────────────────────────────────────────────────────────────────────────────────
function _calSegPad(n) { return String(n).padStart(2, '0'); }
// Real calendar date "YYYY-MM-DD" of a day-of-year of the Solargraph views.
function _calSegDoyDate(doy) {
  const md = solarDoyToMonthDay(doy);
  return String(solarYearForDoy(solarWrapDoy(doy))).padStart(4, '0') + '-' + _calSegPad(md.month) + '-' + _calSegPad(md.day);
}
// "YYYY-MM-DD" -> day-of-year in the current layout (Feb 29 outside a leap layout -> Feb 28).
function _calSegDateDoy(s) {
  const mo = Number(s.slice(5, 7)), d = Number(s.slice(8, 10));
  return dayOfYear(mo, Math.min(d, solarMonthDays()[mo - 1]));
}
// "25 Aug"
function _calSegFmtDate(s) { return Number(s.slice(8, 10)) + ' ' + MONTH_NAMES[Number(s.slice(5, 7)) - 1]; }
// A change's date for a label: '~25 Aug' when it is approximate (approx: true, no until window)
function _calSegFmtChange(ch, s) { return (ch.approx && !ch.until ? '~' : '') + _calSegFmtDate(s); }
function _calSegDayBefore(s) {
  const t = new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)) - 1));
  return String(t.getUTCFullYear()).padStart(4, '0') + '-' + _calSegPad(t.getUTCMonth() + 1) + '-' + _calSegPad(t.getUTCDate());
}
function _calSegStart(ch) { return ch.until || ch.from; }
function _calSegInExposure(doy) {
  const exp = typeof currentExposure !== 'undefined' ? currentExposure : null;
  if (!exp) return true;
  return exp.startDoy <= exp.endDoy ? (doy >= exp.startDoy && doy <= exp.endDoy)
                                    : (doy >= exp.startDoy || doy <= exp.endDoy);
}
// Segment index of a day-of-year by its real date, or null without a model. A day before the
// exposure falls into the first segment and a day after it into the last (the nearest in time),
// since the dates compare in the exposure's own years (solarYearForDoy).
function _calSegForDoy(doy) {
  const m = _calSegLive();
  if (!m) return null;
  const d = solarWrapDoy(doy);
  const s = _calSegDoyDate(d);
  let idx = 0;
  m.changes.forEach((ch, i) => { if (s >= _calSegStart(ch)) idx = i + 1; });
  return idx;
}

// Which segment reads the photo pixel (x, y) under the cursor. Each segment turns the pixel into a
// day (the image's real one of the two, _chmiReadoutPreferredDoy); the segment counts when that day
// lies in the exposure and belongs to the segment itself. One such segment: the readout and the
// crosshair use it. Two or more (the bands of both overlap there): the active segment, as without
// changes. None, while some segment still lands on an exposure day of another segment: the pixel lies
// in the jump between the paths before and after a change, where the Sun never shone, so gap is true
// and the readout shows no day. None at all (outside the exposure): the active segment.
// Returns { seg: index or null (the active one), gap }.
function _calSegPixel(x, y) {
  const segs = _calSegResolved();
  if (!segs || segs.length < 2) return { seg: null, gap: false };
  const phi = effectiveLat();
  const own = [];
  let inExp = 0;
  for (let i = 0; i < segs.length; i++) {
    const a = _calSegWith(i, () => pixelToAzEl(x, y));
    if (!(Math.abs(a.beta_deg) < 180) || a.theta_deg < 0) continue;
    const sol = inverseSolar(a.azimut_world, a.theta_deg, phi);
    if (!sol) continue;
    const doy = _chmiReadoutPreferredDoy(sol.doy1, sol.doy2);
    if (!_calSegInExposure(doy)) continue;
    inExp++;
    if (_calSegForDoy(doy) === i) own.push(i);
  }
  if (own.length === 1) return { seg: own[0], gap: false };
  return { seg: null, gap: own.length === 0 && inExp > 0 };
}
// The result for the current cursor position (mouseX, mouseY), set by the Analyzer's mousemove.
let _calSegHover = { seg: null, gap: false };

// The other day of the year with the same declination (the Sun's path of Apr 21 is also the path of
// about Aug 22). Cached per year layout.
let _calSegTwinCache = { key: '', twin: null };
function _calSegTwinDoy(doy) {
  const exp = typeof currentExposure !== 'undefined' ? currentExposure : null;
  const key = [solarLeapLayout, solarYear, exp ? exp.startYear + '-' + exp.endYear + '-' + exp.startDoy : ''].join(',');
  if (_calSegTwinCache.key !== key) {
    const N = solarDaysInYear(), dec = new Array(N + 2), twin = new Array(N + 1);
    for (let d = 0; d <= N + 1; d++) dec[d] = sunDeclination(solarWrapDoy(d));
    const slope = (d) => Math.sign(dec[d + 1] - dec[d - 1]);
    for (let d = 1; d <= N; d++) {
      let best = d, bestDiff = Infinity;
      for (let e = 1; e <= N; e++) {
        if (slope(e) === slope(d)) continue;
        const diff = Math.abs(dec[e] - dec[d]);
        if (diff < bestDiff) { bestDiff = diff; best = e; }
      }
      twin[d] = best;
    }
    _calSegTwinCache = { key, twin };
  }
  return _calSegTwinCache.twin[solarWrapDoy(doy)] || doy;
}
// Segments a Sun's path of a month/day is drawn with on the photo: the segments of the days of the
// exposure the path belongs to (the date itself or its twin); when neither is in the exposure, the
// segment of the date itself (first before the exposure, last after it). Never the active segment.
function _calSegArcSegs(month, day) {
  if (!_calSegLive()) return [null];
  const doy = dayOfYear(month, day);
  const out = [];
  for (const d of [doy, _calSegTwinDoy(doy)]) {
    if (!_calSegInExposure(solarWrapDoy(d))) continue;
    const i = _calSegForDoy(d);
    if (i !== null && !out.includes(i)) out.push(i);
  }
  return out.length ? out : [_calSegForDoy(doy)];
}
// drawSunArc (core.js) of one of the fixed paths (drawAllSunArcs), per segment.
function _calSegDrawArc(W, H, month, day, style) {
  for (const i of _calSegArcSegs(month, day)) _calSegWith(i, () => drawSunArc(W, H, month, day, style));
}

// ── Hint text ───────────────────────────────────────────────────────────────────────────────────
const CAL_SEG_NAMES = { yaw_deg: 'yaw', pitch_deg: 'pitch', roll_deg: 'roll', horizon_mm: 'horizon', radius_mm: 'radius' };
function _calSegFmtVal(k, v) { return v.toFixed(1) + (k.endsWith('_deg') ? '°' : ' mm'); }
// The verb of a change by its cause: 'turned' (default) or 'dented' (cause: 'dent', the can's wall
// pressed in at the pinhole).
function _calSegVerb(ch) { return ch.cause === 'dent' ? 'dented' : 'turned'; }
// "Can turned 25 Aug: yaw 59.5° → 63.0°, roll -0.2° → -9.7°" (+ " · note"); "Can dented ..." by cause.
// model: the model to describe (the switch passes _calSegModel, which is not live yet while
// applyGalleryPreset runs, before imgGalleryKey is set); default the live one.
function _calSegHint(i, model) {
  const live = _calSegLive(), m = model || live;
  if (!m || !m.changes[i]) return '';
  const segs = m === live ? _calSegResolved() : _calSegResolveRaw(m);
  const ch = m.changes[i], a = segs[i], b = segs[i + 1];
  const diffs = CAL_SEG_KEYS.filter(k => a[k] !== b[k])
    .map(k => CAL_SEG_NAMES[k] + ' ' + _calSegFmtVal(k, a[k]) + ' → ' + _calSegFmtVal(k, b[k]));
  const when = ch.until ? _calSegFmtDate(ch.from) + ' to ' + _calSegFmtDate(ch.until) : (ch.approx ? 'around ' : '') + _calSegFmtDate(ch.from);
  return 'Can ' + _calSegVerb(ch) + ' ' + when + ': ' + (diffs.length ? diffs.join(', ') : 'no change') + (ch.note ? ' · ' + ch.note : '');
}

// ── Calibration panel switch ────────────────────────────────────────────────────────────────────
// The date part of each period's button ("to 24 Aug", "from 25 Aug"); the number goes in a chip.
function _calSegLabels(m) {
  const out = [];
  for (let i = 0; i <= m.changes.length; i++) {
    if (i === 0) out.push('to ' + _calSegFmtChange(m.changes[0], _calSegDayBefore(_calSegStart(m.changes[0]))));
    else out.push('from ' + _calSegFmtChange(m.changes[i - 1], _calSegStart(m.changes[i - 1])));
  }
  return out;
}
function _calSegUpdateSwitch() {
  const el = document.getElementById('calSegSwitch');
  if (!el) return;
  const m = _calSegModel;
  if (!m) { el.hidden = true; el.innerHTML = ''; return; }
  const labels = _calSegLabels(m);
  el.innerHTML = '';
  labels.forEach((txt, i) => {
    const b = document.createElement('button');
    b.className = 'ns-btn' + (i === m.active ? ' active' : '');
    const chip = document.createElement('span');
    chip.className = 'cal-seg-chip';
    chip.style.background = _calSegColor(i);
    chip.textContent = (i + 1) + ')';
    b.appendChild(chip);
    const t = document.createElement('span'); t.className = 'cal-seg-txt'; t.textContent = txt;   // the date, beside the number's cell
    b.appendChild(t);
    b.title = i === 0 ? 'Calibration from the start of the exposure' : _calSegHint(i - 1, m);
    b.addEventListener('click', () => _calSegSetActive(i));
    el.appendChild(b);
  });
  el.hidden = false;
}
// Loads segment i into the globals and the sliders; the sliders then edit it.
function _calSegSetActive(i) {
  const m = _calSegLive();
  if (!m || i === m.active || i < 0 || i > m.changes.length) return;
  const segs = _calSegResolved();
  m.active = i; m.cur = i;
  _calSegLoadUI(segs[i]);
  if (typeof refreshCalibLimits === 'function') refreshCalibLimits();
  _calSegUpdateSwitch();
  if (typeof show3DCulmination !== 'undefined' && show3DCulmination && typeof refreshSunTimeRange === 'function') refreshSunTimeRange();
  draw();
  if (typeof draw3D === 'function') draw3D();
  if (typeof sunGraphActive !== 'undefined' && sunGraphActive) drawSunGraph();
}

// Base values + `changes` for the preset export, in the presets.json format (each change lists the
// keys that differ from the segment before it), and the preset's period_default. null without a model.
function _calSegExport() {
  const m = _calSegLive(), segs = _calSegResolved();
  if (!m || !segs) return null;
  const changes = m.changes.map((ch, i) => {
    const o = { from: ch.from };
    if (ch.until) o.until = ch.until;
    if (ch.approx) o.approx = true;
    if (ch.cause === 'dent') o.cause = 'dent';
    if (ch.note) o.note = ch.note;
    for (const k of CAL_SEG_KEYS) if (segs[i + 1][k] !== segs[i][k]) o[k] = segs[i + 1][k];
    return o;
  });
  return { base: segs[0], changes, periodDefault: m.def || 1 };
}

// ── Divider on the photo: the Sun's path of the change day ──────────────────────────────────────
// Drawn with the old calibration on the first day of the change (where the old traces end) and with
// the new one on the day it applies from (where the new traces start); without `until` both are the
// same day. Both are dashed; the line drawn with the active period's calibration is white, the
// other grey (_calSegColor). The points are kept for the hover hint.
let _calSegPhotoLines = [];
function _calSegPathPoints(W, doy) {
  const delta = pathDeclination(doy), phi = effectiveLat();
  const segs = [];
  let seg = null;
  for (let hDeg = -180; hDeg <= 180; hDeg += 0.5) {
    const { el, beta } = sunPosition(hDeg * Math.PI / 180, delta, phi);
    let pos = null;
    if (el >= 0) {
      pos = azElToPixel(beta - yawDeg, el);
      if (pos && (pos.px < -20 || pos.px > W + 20)) pos = null;
    }
    if (!pos) { seg = null; continue; }
    if (!seg) { seg = []; segs.push(seg); }
    seg.push(pos);
  }
  return segs;
}
function _calSegDrawDividers(W, H) {
  _calSegPhotoLines = [];
  const m = _calSegLive();
  if (!m) return;
  const op = dispOpacity;
  m.changes.forEach((ch, i) => {
    const label = _calSegVerb(ch) + ' ' + _calSegFmtChange(ch, ch.from);
    [[i, ch.from], [i + 1, _calSegStart(ch)]].forEach(([segIdx, date], j) => {
      const doy = _calSegDateDoy(date);
      const lines = _calSegWith(segIdx, () => _calSegPathPoints(W, doy));
      const pts = lines.flat();
      if (pts.length < 2) return;
      _calSegPhotoLines.push({ change: i, pts });
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,' + Math.min(1, op * 0.7) + ')';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      for (const s of lines) { if (s.length < 2) continue; ctx.beginPath(); ctx.moveTo(s[0].px, s[0].py); for (const p of s) ctx.lineTo(p.px, p.py); ctx.stroke(); }
      ctx.strokeStyle = _calSegColor(segIdx);
      ctx.globalAlpha = Math.min(1, op * 1.1);
      ctx.lineWidth = 1.5;
      for (const s of lines) { if (s.length < 2) continue; ctx.beginPath(); ctx.moveTo(s[0].px, s[0].py); for (const p of s) ctx.lineTo(p.px, p.py); ctx.stroke(); }
      ctx.restore();
      // Edge labels on the new calibration's line (the second one), as the solstice/equinox labels.
      if (showLabels && j === 1) {
        ctx.save();
        ctx.font = "10px 'Share Tech Mono'";
        ctx.fillStyle = _calSegColor(segIdx);
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 2.5;
        const left = pts[0], right = pts[pts.length - 1];
        ctx.textAlign = 'left';
        const lx = Math.max(2, left.px + 4);
        ctx.strokeText(label, lx, left.py + 12); ctx.fillText(label, lx, left.py + 12);
        ctx.textAlign = 'right';
        const rx = Math.min(W - 2, right.px - 4);
        ctx.strokeText(label, rx, right.py + 12); ctx.fillText(label, rx, right.py + 12);
        ctx.restore();
      }
    });
  });
}
// Hover over the photo near a divider: the hint drawn next to the crosshair (no canvas title: the
// browser would show it again later as its own tooltip). Called right after drawCrosshair
// (render-2d.js draw / _draw2dHover).
function _calSegPhotoHover(W, H) {
  let best = null, bestD = 7;
  if (mouseX >= 0 && _calSegLive()) {
    for (const L of _calSegPhotoLines) {
      for (const p of L.pts) {
        const d = Math.hypot(p.px - mouseX, p.py - mouseY);
        if (d < bestD) { bestD = d; best = L; }
      }
    }
  }
  // inside the area of days the can did not expose (exposure-gap.js), its story
  // the reticle of an impact (impact-mark.js) goes first
  const hit = _impactHit(mouseX, mouseY);
  const text = hit || (best ? _calSegHint(best.change) : _expGapPhotoHit(mouseX, mouseY));
  if (text) _calSegHintBox(text, mouseX, mouseY, W, H, hit ? IMPACT_COLOR : best ? _calSegColor(best.change + 1) : EXP_GAP_LINE);
}
// A hint box on the photo beside the point (px, py), inside the canvas.
function _calSegHintBox(text, px, py, W, H, color) {
  ctx.save();
  ctx.font = "11px 'Share Tech Mono'";
  // a long hint wraps at word breaks to at most 360 px a line
  const maxW = Math.min(360, W - 24), lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (line && ctx.measureText(t).width > maxW) { lines.push(line); line = word; } else line = t;
  }
  lines.push(line);
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width)), LH = 14, bh = 4 + lines.length * LH;
  let x = px + 14, y = py - 14;   // y: baseline of the first line
  if (x + tw + 10 > W) x = Math.max(2, px - 14 - tw - 10);
  if (y - 16 < 0) y = py + 28;
  if (y - 13 + bh > H) y = Math.max(13, H - bh + 13);
  ctx.fillStyle = 'rgba(7,9,13,0.85)';
  ctx.fillRect(x, y - 13, tw + 10, bh);
  ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([]);
  ctx.strokeRect(x + 0.5, y - 12.5, tw + 9, bh - 1);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x + 5, y + i * LH));
  ctx.restore();
}

// ── Divider in the Sun Graph ────────────────────────────────────────────────────────────────────
// A vertical at the change day (with `until` a shaded band over from..until and the line at
// `until`), dashed, white when the period that starts there is the active one and grey otherwise;
// "can turned" (or "can dented") at its foot (the top right of the plot is under the info panel).
// The x positions are kept for the hover title.
let _calSegSgMarks = [];
function _calSegSgDraw(c, g) {
  _calSegSgMarks = [];
  const m = _calSegLive();
  if (!m) return;
  m.changes.forEach((ch, i) => {
    const d0 = _calSegDateDoy(ch.from), d1 = _calSegDateDoy(_calSegStart(ch));
    const x0 = g.dayToX(d0), x1 = g.dayToX(d1);
    const col = _calSegColor(i + 1);
    c.save();
    if (ch.until && x1 > x0) {
      c.fillStyle = _calSegRgba(i + 1, 0.18);
      c.fillRect(x0, g.py0, x1 - x0, g.ph);
    }
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3; c.setLineDash([6, 4]);
    c.beginPath(); c.moveTo(x1, g.py0); c.lineTo(x1, g.py0 + g.ph); c.stroke();
    c.strokeStyle = col; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x1, g.py0); c.lineTo(x1, g.py0 + g.ph); c.stroke();
    c.setLineDash([]);
    if (g.showLabels) {
      c.font = "10px 'Share Tech Mono', monospace";
      c.textBaseline = 'bottom';
      const txt = 'can ' + _calSegVerb(ch), tw = c.measureText(txt).width;
      const right = x1 + 4 + tw > g.px0 + g.pw;
      c.textAlign = right ? 'right' : 'left';
      const tx = right ? x1 - 4 : x1 + 4, ty = g.py0 + g.ph - 4;
      c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 2.5; c.strokeText(txt, tx, ty);
      c.fillStyle = col; c.fillText(txt, tx, ty);
    }
    c.restore();
    _calSegSgMarks.push({ change: i, x0: Math.min(x0, x1), x1: Math.max(x0, x1), py0: g.py0, ph: g.ph });
  });
}
(function () {
  const cv = document.getElementById('sunGraphCanvas');
  if (!cv) return;
  cv.addEventListener('mousemove', (e) => {
    const src = typeof _sgActiveSrc !== 'undefined' ? _sgActiveSrc : null;
    let text = '';
    if (src && src.solar) {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (_calSegLive()) for (const mk of _calSegSgMarks) {
        if (y >= mk.py0 && y <= mk.py0 + mk.ph && x >= mk.x0 - 4 && x <= mk.x1 + 4) { text = _calSegHint(mk.change); break; }
      }
      if (!text) text = _expGapSgHit(x, y);   // days the can did not expose (exposure-gap.js)
    }
    if (cv.title !== text) cv.title = text;
  });
})();

// ── Metadata popup ──────────────────────────────────────────────────────────────────────────────
// One row per change of the Gallery image's preset ("Can dented" ~Aug 25 2026) with its note under
// it. Read from PRESETS directly: the popup can open before the model is live.
function _calSegMeta(key) {
  const box = document.getElementById('metaChanges');
  if (!box) return;
  box.innerHTML = '';
  const pr = typeof PRESETS !== 'undefined' && PRESETS && key ? PRESETS[key] : null;
  const list = pr && Array.isArray(pr.changes) ? pr.changes.filter(c => c && typeof c.from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.from)) : [];
  list.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  for (const c of list) {
    const until = typeof c.until === 'string' && c.until > c.from ? c.until : null;
    const row = document.createElement('div');
    row.className = 'meta-row';
    const lab = document.createElement('span'); lab.className = 'meta-label';
    lab.textContent = 'Can ' + _calSegVerb(c);
    const val = document.createElement('span'); val.className = 'meta-val';
    val.textContent = until ? formatMetaDate(c.from) + ' to ' + formatMetaDate(until) : (c.approx === true ? '~' : '') + formatMetaDate(c.from);
    row.append(lab, val);
    box.appendChild(row);
    if (typeof c.note === 'string' && c.note) {
      const n = document.createElement('div');
      n.className = 'meta-note';
      n.textContent = c.note;
      box.appendChild(n);
    }
  }
}
