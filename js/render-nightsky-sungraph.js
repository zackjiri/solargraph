// ─── Night Sky: Sun Graph (third Visualization sub-mode, next to Sky Map and Planetarium) ───────
// The Analyzer's Sun Graph chart (_sgDraw, render-sungraph.js) drawn from a Night Sky source: the
// real calendar year of the selected local date, the Sun events of each date (core.js
// solarEventsOnDate, the same computation as the Visualization's info panel), and clock time at
// the Time zone offset all year, or with the DST button the Location's real clock with its summer
// time (_nsSgDstInfo). Sunlight-on-paper and CHMI are Solargraph
// layers and are not drawn. Added here: the Moon's hours above the horizon per local day, shaded by
// its illuminated fraction. The chart shares #sunGraphCanvas and #sgLegendWrap with the Analyzer's
// Sun Graph (never on screen at the same time); the info panel is Night Sky's own.

let _nsSgHoverDay = null;

// Days of a calendar year: d = 1..N <-> {year, month, day}, counted through the Julian Date, so the
// historical calendar works too (365/366, and 355 in 1582, which lost 5-14 October).
function _nsSgYearDays(year) {
  return Math.round(_skyToJulianDateUT(year + 1, 1, 1, 12) - _skyToJulianDateUT(year, 1, 1, 12));
}
function _nsSgDate(year, d) {
  const r = _skyFromJulianDateUT(_skyToJulianDateUT(year, 1, 1, 12) + d - 1);
  return { year: r.year, month: r.month, day: r.day };
}
function _nsSgDayIndex(year, month, day) {
  return Math.round(_skyToJulianDateUT(year, month, day, 12) - _skyToJulianDateUT(year, 1, 1, 12)) + 1;
}
function _nsSgMonthStarts(year) {
  const starts = [];
  for (let m = 1; m <= 12; m++) starts.push(_nsSgDayIndex(year, m, 1));
  return starts;
}

// True solar hour -> standard clock hour at the Time zone offset. eotMin: the equation of time at
// the event itself when the caller has it, otherwise the day's value at local solar noon.
function _nsSgEotNoon(year, d) {
  const c = _nsSgDate(year, d);
  return _solarSunAtJDE(_moonJDE(c.year, c.month, c.day, _solarNoonUT())).eotMin;
}
function _nsSgClock(trueH, year, d, eotMin) {
  const eot = eotMin !== undefined ? eotMin : _nsSgEotNoon(year, d);
  return trueH - eot / 60 - (lonHemisphere * LONG - _nightSkyTzHours() * 15) / 15;
}

// ── Daylight saving time: the DST button after the caption ──────────────────────────────────────
// On, the chart shows the Location's real clock through the year: per day d the offset of its IANA
// zone (tz-lookup.js) at local noon of that day; the zone's standard offset for the chart's year is
// the smallest of them, the DST delta = offset - standard. The base is the zone's standard offset
// when the Time zone field holds one of the zone's offsets that year (the field follows the date's
// offset after SET HERE), otherwise the typed field. Everything is computed at the field's offset
// as before and shifted per day by shifts[d] = base + delta - field, which steps on the switch days.
// The length view is unaffected. Off (the default, kept in memory), nothing changes.
const NS_SG_DST_TIP = 'Daylight saving time';
const NS_SG_DST_TIP_NONE = 'No daylight saving time here';
const NS_SG_DST_TIP_LOADING = 'Time zones loading';
const NS_SG_DST_TIP_UNKNOWN = 'Zone unknown to this browser';
const NS_SG_DST_TIP_UNAVAILABLE = 'Time zones unavailable';
const NS_SG_DST_MERGE_DK = 0.05;   // the Moon's k: at most ~0.03 apart over a day
const NS_SG_DST_BTN_W = 60, NS_SG_DST_BTN_GAP = 6;   // the button's width (CSS) and its gap after the caption
let _nsSgDstOn = false;
let _nsSgDstCache = { key: null, info: null };
// The grid's load: 'idle' -> 'loading' -> done, or 'failed'; after a failure one more try on a
// click of the button ('retried'), then the button stays disabled.
let _nsSgDstLoad = 'idle';
function _nsSgDstStartLoad() {
  const retry = _nsSgDstLoad === 'failed';
  _nsSgDstLoad = 'loading';
  _tzLoad().then((d) => {
    _nsSgDstLoad = d ? 'idle' : (retry ? 'retried' : 'failed');
    if (_nsSgActive()) _nsSgDraw();
  });
}
// {ok, reason} - ok: {zone, std, base, max, deltas[0..N+1], shifts[0..N+1]}; reason: the tooltip
// of the disabled button (retry: enabled, a click tries the load once more). The grid is loaded on
// the first need, then the chart redrawn.
function _nsSgDstInfo(year) {
  const g = _tzGrid.data;
  if (!g) {
    if (_nsSgDstLoad === 'idle') _nsSgDstStartLoad();
    if (_nsSgDstLoad === 'loading') return { ok: false, reason: NS_SG_DST_TIP_LOADING };
    return { ok: false, reason: NS_SG_DST_TIP_UNAVAILABLE, retry: _nsSgDstLoad === 'failed' };
  }
  const zone = _tzZoneAt(g, hemisphere * LAT, lonHemisphere * LONG);
  if (!zone) return { ok: false, reason: NS_SG_DST_TIP_NONE };   // at sea
  const tz = _nightSkyTzHours(), key = [year, zone, tz].join('|');
  if (_nsSgDstCache.key === key) return _nsSgDstCache.info;
  const N = _nsSgYearDays(year), offs = new Array(N + 2);
  let info = null;
  for (let d = 0; d <= N + 1; d++) {
    const c = _nsSgDate(year, d), t = new Date(0);
    t.setUTCFullYear(c.year, c.month - 1, c.day); t.setUTCHours(12);
    const o = _tzOffsetAt(zone, t.getTime() - tz * 3600000);   // local noon at the field's offset
    if (o === null) { info = { ok: false, reason: NS_SG_DST_TIP_UNKNOWN }; break; }
    offs[d] = o;
  }
  if (!info) {
    const std = Math.min(...offs), max = Math.max(...offs) - std;
    if (max <= 0) info = { ok: false, reason: NS_SG_DST_TIP_NONE };
    else {
      const base = offs.some(o => Math.abs(o - tz) < 1e-6) ? std : tz;
      const deltas = offs.map(o => o - std);
      info = { ok: true, zone, std, base, max, deltas, shifts: deltas.map(dl => base + dl - tz) };
    }
  }
  _nsSgDstCache = { key, info };
  return info;
}
// The per-day shifts [h] while DST is on and possible here, else null.
function _nsSgDstShifts(year) {
  if (!_nsSgDstOn) return null;
  const info = _nsSgDstInfo(year);
  return info.ok ? info.shifts : null;
}
// A series of clock-hour intervals per day (days[0..N+1], [[from, to, ...], ...], or with nested
// the galactic centre's [ivs per level]) on the DST clock: each day's own shifted by its shift, plus
// what its shift brings in from the day before or after, cut to 0..24.
function _nsSgDstDays(days, year, nested) {
  const sh = _nsSgDstShifts(year);
  if (!sh) return days;
  // Touching pieces (a day's tail and the next day's head now meet inside the plot) are merged, or
  // their two translucent fills would leave a seam: all of them in a series without k, the Moon's
  // when their k is within NS_SG_DST_MERGE_DK (the two halves of one night's Moon; k time-weighted).
  const one = (prev, cur, next, s) => {
    const out = [];
    const add = (list, off) => {
      if (list) for (const iv of list) {
        const a = Math.max(0, iv[0] + off), b = Math.min(24, iv[1] + off);
        if (b - a > 1e-9) out.push([a, b, ...iv.slice(2)]);
      }
    };
    add(prev, s - 24); add(cur, s); add(next, s + 24);
    out.sort((p, q) => p[0] - q[0]);
    const merged = [];
    for (const iv of out) {
      const last = merged[merged.length - 1];
      if (last && Math.abs(iv[0] - last[1]) < 1e-6 && (iv.length < 3 || Math.abs(iv[2] - last[2]) <= NS_SG_DST_MERGE_DK)) {
        if (iv.length >= 3) last[2] = (last[2] * (last[1] - last[0]) + iv[2] * (iv[1] - iv[0])) / (iv[1] - last[0]);
        last[1] = iv[1];
      } else merged.push(iv);
    }
    return merged;
  };
  const out = new Array(days.length);
  for (let d = 1; d < days.length - 1; d++) {
    const s = sh[d];
    out[d] = nested ? days[d].map((_, k) => one(days[d - 1] && days[d - 1][k], days[d][k], days[d + 1] && days[d + 1][k], s))
                    : one(days[d - 1], days[d], days[d + 1], s);
  }
  return out;
}
// An instant on day d at clock hour h (the field's offset) on the DST clock: {d, hour}, the day
// stepping over midnight.
function _nsSgDstAt(sh, d, h) {
  if (!sh) return { d, hour: h };
  let hour = h + sh[Math.max(0, Math.min(sh.length - 1, d))];
  if (hour >= 24) { hour -= 24; d++; } else if (hour < 0) { hour += 24; d--; }
  return { d, hour };
}
// The button: shown after the caption in the times view (placed by _sgDraw through the source's
// placeCaption), disabled with the reason as its tooltip.
// While disabled the button shows unpressed; the choice stays and applies again where it can.
function _nsSgDstSet(on) {
  _nsSgDstOn = !!on;
  if (_nsSgActive()) _nsSgDraw();
}
function _nsSgDstSync(year) {
  const b = document.getElementById('nsSgDstBtn'), info = _nsSgDstInfo(year);
  b.disabled = !info.ok && !info.retry;
  b.title = info.ok ? NS_SG_DST_TIP : info.reason;
  b.setAttribute('aria-pressed', String(info.ok && _nsSgDstOn));
}
document.getElementById('nsSgDstBtn').addEventListener('click', () => {
  if (_nsSgDstLoad === 'failed') _nsSgDstStartLoad();   // the one retry after a failed load
  _nsSgDstSet(!_nsSgDstOn);
});

// The Moon above the horizon (upper limb, refracted - the same rule as its rise/set) on each local
// day of a year: [[fromHour, toHour, k], ...] in clock hours 0..24, k = illuminated fraction at the
// middle of the interval. Altitude sampled every 15 min, crossings interpolated linearly (within a
// minute or two of the exact rise/set, plenty at one pixel per few minutes). Cached per year,
// place and Time zone.
const NS_SG_MOON_STEP_H = 0.25;
let _nsSgMoonCache = { key: null, days: null };
function _nsSgMoonDays(year) {
  const tz = _nightSkyTzHours();
  const key = [year, LAT, hemisphere, LONG, lonHemisphere, tz].join('|');
  if (_nsSgMoonCache.key === key) return _nsSgMoonCache.days;
  const N = _nsSgYearDays(year), n = Math.round(24 / NS_SG_MOON_STEP_H);
  const days = new Array(N + 2);   // with day 0 (31 Dec before) and N + 1, for the DST shift
  const jan1 = _skyToJulianDateUT(year, 1, 1, 0) - tz / 24;   // local midnight, as UT
  let prev = _moonElevAtJD(jan1 - 1).el;
  for (let d = 0; d <= N + 1; d++) {
    const start = jan1 + d - 1, ivs = [];
    let from = prev >= 0 ? 0 : null;
    for (let s = 1; s <= n; s++) {
      const h = s * NS_SG_MOON_STEP_H, el = _moonElevAtJD(start + h / 24).el;
      if ((prev >= 0) !== (el >= 0)) {
        const hx = h - NS_SG_MOON_STEP_H * el / (el - prev);
        if (el >= 0) from = hx; else { ivs.push([from, hx]); from = null; }
      }
      prev = el;
    }
    if (from !== null) ivs.push([from, 24]);
    for (const iv of ivs) {
      const r = _skyFromJulianDateUT(start + (iv[0] + iv[1]) / 48);
      iv.push(_moonPhase(_moonJDE(r.year, r.month, r.day, r.hourUT)).k);
    }
    days[d] = ivs;
  }
  _nsSgMoonCache = { key, days };
  return days;
}
// The same for one SOLAR day (true solar 0-24 h of date d), for the day strip, which is in true
// solar time: [[fromTrueHour, toTrueHour, k], ...]. Only the active day, cached by the last one.
let _nsSgMoonSolarCache = { key: null, ivs: null };
function _nsSgMoonSolarDay(year, d) {
  const key = [year, d, LAT, hemisphere, LONG, lonHemisphere].join('|');
  if (_nsSgMoonSolarCache.key === key) return _nsSgMoonSolarCache.ivs;
  const c = _nsSgDate(year, d), n = Math.round(24 / NS_SG_MOON_STEP_H);
  // UT of true solar 0h on that date (equation of time at local solar noon, as on the axis).
  const start = _skyToJulianDateUT(c.year, c.month, c.day, -_nsSgEotNoon(year, d) / 60 - lonHemisphere * LONG / 15);
  const ivs = [];
  let prev = _moonElevAtJD(start).el, from = prev >= 0 ? 0 : null;
  for (let s = 1; s <= n; s++) {
    const h = s * NS_SG_MOON_STEP_H, el = _moonElevAtJD(start + h / 24).el;
    if ((prev >= 0) !== (el >= 0)) {
      const hx = h - NS_SG_MOON_STEP_H * el / (el - prev);
      if (el >= 0) from = hx; else { ivs.push([from, hx]); from = null; }
    }
    prev = el;
  }
  if (from !== null) ivs.push([from, 24]);
  for (const iv of ivs) {
    const r = _skyFromJulianDateUT(start + (iv[0] + iv[1]) / 48);
    iv.push(_moonPhase(_moonJDE(r.year, r.month, r.day, r.hourUT)).k);
  }
  _nsSgMoonSolarCache = { key, ivs };
  return ivs;
}
// Astronomical night: the parts of each local day when the Sun is below -18 deg (on its true
// altitude, the same threshold as the bands). [[from, to], ...] in clock hours 0..24 per day. The
// Sun is sampled every 15 min with linear interpolation of the crossings, like the Moon. Cached
// per year, place and Time zone.
let _nsSgAstroNightCache = { key: null, days: null };
function _nsSgAstroNightDays(year) {
  const tz = _nightSkyTzHours();
  const key = [year, LAT, hemisphere, LONG, lonHemisphere, tz].join('|');
  if (_nsSgAstroNightCache.key === key) return _nsSgAstroNightCache.days;
  const N = _nsSgYearDays(year), n = Math.round(24 / NS_SG_MOON_STEP_H);
  const jan1 = _skyToJulianDateUT(year, 1, 1, 0) - tz / 24;
  const days = new Array(N + 2);   // with day 0 and N + 1, as the Moon's
  let prev = _nsSgSunDepth(jan1 - 1);
  for (let d = 0; d <= N + 1; d++) {
    const start = jan1 + d - 1, night = [];
    let from = prev > 0 ? 0 : null;
    for (let s = 1; s <= n; s++) {
      const h = s * NS_SG_MOON_STEP_H, v = _nsSgSunDepth(start + h / 24);
      if ((prev > 0) !== (v > 0)) {
        const hx = h - NS_SG_MOON_STEP_H * v / (v - prev);
        if (v > 0) from = hx; else { night.push([from, hx]); from = null; }
      }
      prev = v;
    }
    if (from !== null) night.push([from, 24]);
    days[d] = night;
  }
  _nsSgAstroNightCache = { key, days };
  return days;
}
function _nsSgSunDepth(jd) {   // > 0 while the Sun is deeper than -18 deg
  const r = _skyFromJulianDateUT(jd);
  return -18 - _nightSkySunAzElTrue(r.year, r.month, r.day, r.hourUT).el;
}
// Moonless night: astronomical night (above) AND the Moon below the horizon (the Moon-up
// intervals of _nsSgMoonDays) - the darkest sky the place gets. Same form, cached alike.
const NS_SG_MOONLESS_FILL = 'rgba(126,92,232,0.62)';
let showNightSkyMoonless = false;
let _nsSgMoonlessCache = { key: null, days: null };
function _nsSgMoonlessDays(year) {
  const tz = _nightSkyTzHours();
  const key = [year, LAT, hemisphere, LONG, lonHemisphere, tz].join('|');
  if (_nsSgMoonlessCache.key === key) return _nsSgMoonlessCache.days;
  const night = _nsSgAstroNightDays(year), moon = _nsSgMoonDays(year);
  const days = night.map((ivs, d) => _nsSgSubtract(ivs, moon[d]));   // night minus the Moon above the horizon
  _nsSgMoonlessCache = { key, days };
  return days;
}
// Intervals [[a, b], ...] minus intervals cut (only their first two fields are read).
function _nsSgSubtract(ivs, cut) {
  let free = ivs;
  for (const m of cut) {
    const next = [];
    for (const [a, b] of free) {
      if (m[1] <= a || m[0] >= b) { next.push([a, b]); continue; }
      if (m[0] > a) next.push([a, m[0]]);
      if (m[1] < b) next.push([m[1], b]);
    }
    free = next;
  }
  return free.filter(([a, b]) => b - a > 1e-6);
}
// The same for one SOLAR day (true solar 0-24 h of date d), for the day strip
// (astronomical night and Moonless night), as _nsSgMoonSolarDay. Only the active day, cached by
// the last one.
let _nsSgAstroNightSolarCache = { key: null, ivs: null };
function _nsSgAstroNightSolarDay(year, d) {
  const key = [year, d, LAT, hemisphere, LONG, lonHemisphere].join('|');
  if (_nsSgAstroNightSolarCache.key === key) return _nsSgAstroNightSolarCache.ivs;
  const c = _nsSgDate(year, d), n = Math.round(24 / NS_SG_MOON_STEP_H);
  const start = _skyToJulianDateUT(c.year, c.month, c.day, -_nsSgEotNoon(year, d) / 60 - lonHemisphere * LONG / 15);
  const night = [];
  let prev = _nsSgSunDepth(start), from = prev > 0 ? 0 : null;
  for (let s = 1; s <= n; s++) {
    const h = s * NS_SG_MOON_STEP_H, v = _nsSgSunDepth(start + h / 24);
    if ((prev > 0) !== (v > 0)) {
      const hx = h - NS_SG_MOON_STEP_H * v / (v - prev);
      if (v > 0) from = hx; else { night.push([from, hx]); from = null; }
    }
    prev = v;
  }
  if (from !== null) night.push([from, 24]);
  _nsSgAstroNightSolarCache = { key, ivs: night };
  return night;
}
function _nsSgMoonlessSolarDay(year, d) {
  return _nsSgSubtract(_nsSgAstroNightSolarDay(year, d), _nsSgMoonSolarDay(year, d));
}
// Galactic center: the parts of astronomical night (above) when the centre of the Milky Way (Sgr A*,
// J2000 RA 17h45m40s, Dec −29°00′28″, precessed and refracted as a star, _skyStarAzEl) stands at
// least 0°, 5° and 10° above the horizon - three nested levels, as the core is low and dimmed by the
// air from mid-northern latitudes (from 49° N it culminates at only ~12°). Per local day: [ivs ≥0°,
// ivs ≥5°, ivs ≥10°], each [[from, to], ...] in clock hours; its altitude sampled every 15 min,
// crossings interpolated. The core shows in moonlight too: on its own the series runs through the
// Moon's hours; with Moonless night on it keeps to Moonless night, drawn over it. One warm hue,
// denser the higher the level, so the best hours read as the strongest. Cached per year, place,
// Time zone and that choice.
const NS_SG_GC = { ra: 266.41683, dec: -29.00781 };
const NS_SG_GC_LEVELS = [0, 5, 10];
const NS_SG_GC_RGB = [236, 204, 148];
const NS_SG_GC_ALPHA = [0.32, 0.58, 0.88];
let showNightSkyGalCenter = false;
// The galactic centre keeps to Moonless night only while that is shown (it sits under Moon).
function _nsSgGcOnMoonless() {
  return showNightSkyMoonless && document.getElementById('chkNightSkyMoon').checked;
}
let _nsSgGcCache = { key: null, days: null, seasons: null };
// Clock-hour intervals of one day starting at jd0 when the centre is at least each level high.
function _nsSgGcUp(jd0) {
  const n = Math.round(24 / NS_SG_MOON_STEP_H), out = NS_SG_GC_LEVELS.map(() => []);
  const alt = (jd) => { const r = _skyFromJulianDateUT(jd); return _skyStarAzEl(NS_SG_GC.ra, NS_SG_GC.dec, r.year, r.month, r.day, r.hourUT).el; };
  const a = [];
  for (let s = 0; s <= n; s++) a.push(alt(jd0 + s * NS_SG_MOON_STEP_H / 24));
  NS_SG_GC_LEVELS.forEach((lv, k) => {
    let from = a[0] >= lv ? 0 : null;
    for (let s = 1; s <= n; s++) {
      if ((a[s - 1] >= lv) === (a[s] >= lv)) continue;
      const hx = (s - 1 + (lv - a[s - 1]) / (a[s] - a[s - 1])) * NS_SG_MOON_STEP_H;
      if (a[s] >= lv) from = hx; else { out[k].push([from, hx]); from = null; }
    }
    if (from !== null) out[k].push([from, 24]);
  });
  return out;
}
// Intervals a ∩ b.
function _nsSgIntersect(a, b) {
  const out = [];
  for (const [p, q] of a) for (const [r, t] of b) { const lo = Math.max(p, r), hi = Math.min(q, t); if (hi - lo > 1e-6) out.push([lo, hi]); }
  return out;
}
function _nsSgGcDays(year) {
  const tz = _nightSkyTzHours();
  const onMoonless = _nsSgGcOnMoonless();
  const key = [year, LAT, hemisphere, LONG, lonHemisphere, tz, onMoonless].join('|');
  if (_nsSgGcCache.key === key) return _nsSgGcCache;
  const N = _nsSgYearDays(year), dark = onMoonless ? _nsSgMoonlessDays(year) : _nsSgAstroNightDays(year);
  const jan1 = _skyToJulianDateUT(year, 1, 1, 0) - tz / 24;
  const days = new Array(N + 2), seasons = NS_SG_GC_LEVELS.map(() => ({ first: null, last: null }));
  for (let d = 0; d <= N + 1; d++) {   // with day 0 and N + 1, as the Moon's; the seasons within the year
    days[d] = _nsSgGcUp(jan1 + d - 1).map(ivs => _nsSgIntersect(dark[d], ivs));
    if (d >= 1 && d <= N) days[d].forEach((ivs, k) => { if (ivs.length) { if (seasons[k].first === null) seasons[k].first = d; seasons[k].last = d; } });
  }
  _nsSgGcCache = { key, days, seasons };
  return _nsSgGcCache;
}
// The same for the strip's SOLAR day, in its astronomical night or Moonless night.
function _nsSgGcSolarDay(year, d) {
  const c = _nsSgDate(year, d);
  const start = _skyToJulianDateUT(c.year, c.month, c.day, -_nsSgEotNoon(year, d) / 60 - lonHemisphere * LONG / 15);
  const dark = _nsSgGcOnMoonless() ? _nsSgMoonlessSolarDay(year, d) : _nsSgAstroNightSolarDay(year, d);
  return _nsSgGcUp(start).map(ivs => _nsSgIntersect(dark, ivs));
}
function _nsSgGcFill(k, emph) {
  const a = Math.min(1, NS_SG_GC_ALPHA[k] + (emph ? 0.12 : 0));
  return `rgba(${NS_SG_GC_RGB[0]},${NS_SG_GC_RGB[1]},${NS_SG_GC_RGB[2]},${a})`;
}

// Light yellow, the Moon's own disc colour; denser the fuller it is, and stronger when the Sun is
// off (strong) and its bands fade back.
function _nsSgMoonFill(k, emph, strong) {
  const a = strong ? (emph ? 0.40 : 0.15) + 0.70 * k : (emph ? 0.25 : 0.06) + 0.45 * k;
  return 'rgba(244,234,184,' + Math.min(1, a).toFixed(3) + ')';
}

// The Sun and the Moon at the selected instant, drawn as in the Planetarium at its minimum size
// (_nightSkyBodyMinR, no zoom). The two share the point (the Y axis is the time), so with both on
// only one disc shows, chosen by the Sun's horizon (the Planetarium's rule, _nightSkyDiscAboveHorizon):
//   Sun up   (day)   -> the Sun (with the Moon over it during a solar eclipse from this place)
//   Sun down (night) -> the Moon (greyed when it is down too)
// A single body on its own is greyed when it is below the horizon; the Sun alone still shows an
// eclipse. The Moon is turned as the
// observer sees it in the sky - its lit side towards the Sun and, at a lunar eclipse, Earth's
// shadow on it - from a small projection of the sky around the Moon (_nsSgMoonProject).
const NS_SG_BELOW_HORIZON_GREY = 'rgba(120,120,120,0.6)';
function _nsSgDrawBodies(ctx, x, y, sunOn, moonOn) {
  const r = _nightSkyBodyMinR();
  const Y = nightSkyYear, M = nightSkyMonth, D = nightSkyDay, H = nightSkyHourUT;
  const sun = _nightSkySunAzEl(Y, M, D, H), moon = _moonAzEl(Y, M, D, H);
  const sunUp = _nightSkyDiscAboveHorizon(sun.el, _skySunSemiDiamDeg(Y, M, D, H));
  const moonUp = _nightSkyDiscAboveHorizon(moon.el, _moonSemiDiamDeg(moon));
  // A solar eclipse from this place: the Sun's disc with the Moon over it (_nsSgSolarEclipse).
  const ecl = sunOn ? _nsSgSolarEclipse({ year: Y, month: M, day: D, hourUT: H }, r, x, y) : null;
  let drawSun = sunOn, drawMoon = moonOn;
  if (sunOn && moonOn) {
    if (sunUp) drawMoon = false; else drawSun = false;
  }
  if (drawSun) _nsSgDrawSunDisc(ctx, x, y, r, sunUp, ecl);
  if (drawMoon) {
    const project = _nsSgMoonProject(moon, x, y);
    const k = _moonPhase(_moonJDE(Y, M, D, H)).k;
    _moonDrawDisc(ctx, x, y, r, k, _moonBrightLimbAngle(moon, sun, project), _moonShadowOnDisc(moon, r, project));
    if (!moonUp) _nsSgGrey(ctx, x, y, r);
  }
}
// The same body on the day strip, at the selected instant: 150 % like the eclipse icons (the
// Sun with an eclipse over it), the Moon photorealistic (_moonDrawReal: the map, the lit side and
// Earth's shadow, turned as the observer sees it in the sky by _nsSgMoonProject). Only a body above
// the horizon: the Sun while it is up, else the Moon while it is up, else nothing (a night without
// the Moon has no icon). Returns [xLeft, xRight] it covers, or null.
function _nsSgStripBody(ctx, x, y, sunOn, moonOn) {
  const r = _nightSkyBodyMinR() * NS_SG_STRIP_ECL_SCALE;
  const Y = nightSkyYear, M = nightSkyMonth, D = nightSkyDay, H = nightSkyHourUT;
  const sun = _nightSkySunAzEl(Y, M, D, H), moon = _moonAzEl(Y, M, D, H);
  const sunUp = _nightSkyDiscAboveHorizon(sun.el, _skySunSemiDiamDeg(Y, M, D, H));
  const moonUp = _nightSkyDiscAboveHorizon(moon.el, _moonSemiDiamDeg(moon));
  const ecl = sunOn ? _nsSgSolarEclipse({ year: Y, month: M, day: D, hourUT: H }, r, x, y) : null;
  const drawSun = sunOn && sunUp, drawMoon = !drawSun && moonOn && moonUp;
  if (!drawSun && !drawMoon) return null;
  if (drawSun) _nsSgDrawSunDisc(ctx, x, y, r, true, ecl);
  if (drawMoon) {
    const project = _nsSgMoonProject(moon, x, y);
    // _moonDrawReal adds its light ('screen'): a dark disc under it keeps the tick and the strip's
    // day bands from showing through
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#0b0d12'; ctx.fill();
    _moonDrawReal(ctx, x, y, r, moon, sun, project, _moonShadowOnDisc(moon, r, project));
  }
  return [x - r, x + r];
}
function _nsSgGrey(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = NS_SG_BELOW_HORIZON_GREY; ctx.fill();
}
function _nsSgSunGlow(ctx, x, y, r) {
  const glR = r * NIGHTSKY_SUN_GLOW_RATIO;
  const g = ctx.createRadialGradient(x, y, 0, x, y, glR);
  g.addColorStop(0, 'rgba(232,160,32,0.60)'); g.addColorStop(1, 'rgba(232,160,32,0)');
  ctx.fillStyle = g; ctx.fillRect(x - glR, y - glR, glR * 2, glR * 2);
}
// The Sun's disc as in the Planetarium (glow only above the horizon, grey below it). ecl: the Moon
// over it - a dark disc clipped to the Sun, so a partial, annular or total eclipse reads directly.
function _nsSgDrawSunDisc(ctx, x, y, r, up, ecl) {
  if (up) _nsSgSunGlow(ctx, x, y, r);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#e8a020'; ctx.fill();
  if (ecl) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.arc(x + ecl.dx, y + ecl.dy, ecl.rM, 0, Math.PI * 2);
    ctx.fillStyle = _moonColors().dark; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  if (!up) _nsSgGrey(ctx, x, y, r);
}
// A solar eclipse as seen from this place at instant at ({year, month, day, hourUT}): the Moon's
// topocentric disc against the Sun's, from their separation and semi-diameters, scaled to a Sun
// drawn with radius rPx at (x, y) and turned as in the sky (_nsSgMoonProject around the Sun).
// {dx, dy, rM, sunUp}, or null when the discs don't touch.
function _nsSgSolarEclipse(at, rPx, x, y) {
  const sun = _nightSkySunAzEl(at.year, at.month, at.day, at.hourUT);
  const moon = _moonAzEl(at.year, at.month, at.day, at.hourUT);
  const sS = _skySunSemiDiamDeg(at.year, at.month, at.day, at.hourUT), sM = _moonSemiDiamDeg(moon);
  const a = _skyDomeUnitVec(sun.az, sun.el), b = _skyDomeUnitVec(moon.az, moon.el);
  const sep = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(a, b)))) / _MOON_D2R;
  if (sep >= sS + sM) return null;
  const project = _nsSgMoonProject(sun, x, y), p = project(moon.az, moon.el);
  let ux = 0, uy = 0;
  if (p) { const L = Math.hypot(p.x - x, p.y - y); if (L > 1e-9) { ux = (p.x - x) / L; uy = (p.y - y) / L; } }
  const k = rPx / sS;
  return { dx: ux * sep * k, dy: uy * sep * k, rM: sM * k, sunUp: _nightSkyDiscAboveHorizon(sun.el, sS) };
}

// Lunar calendar: the instants of the four principal phases (new Moon, first quarter, full Moon,
// last quarter) whose local date falls in the year, [{jd, q, d, hour}] - q = 0..3, d = day of the
// year and hour = clock hour at the Time zone. Each is where the Sun-Moon elongation in ecliptic
// longitude (_moonLongitudeElongation, 0-360 deg here) passes q*90 deg: a daily scan finds the
// crossing, bisection pins it to ~0.1 s. Cached per year and Time zone.
let _nsSgQuarterCache = { key: null, list: null };
function _nsSgQuarters(year) {
  const tz = _nightSkyTzHours();
  const key = year + '|' + tz;
  if (_nsSgQuarterCache.key === key) return _nsSgQuarterCache.list;
  const elong = (jd) => {
    const r = _skyFromJulianDateUT(jd);
    const e = _moonLongitudeElongation(_moonJDE(r.year, r.month, r.day, r.hourUT));
    return e < 0 ? e + 360 : e;
  };
  // Angle past the target, (-180, 180]: crosses 0 upwards at the event.
  const past = (e, target) => ((e - target + 540) % 360) - 180;
  const start = _skyToJulianDateUT(year, 1, 1, 0) - tz / 24 - 1, end = start + _nsSgYearDays(year) + 2;
  const list = [];
  let jdPrev = start, ePrev = elong(start);
  for (let jd = start + 1; jd <= end; jd += 1) {
    const e = elong(jd);
    for (let q = 0; q < 4; q++) {
      if (!(past(ePrev, q * 90) < 0 && past(e, q * 90) >= 0)) continue;
      let lo = jdPrev, hi = jd;
      for (let i = 0; i < 40 && hi - lo > 1e-6; i++) {
        const mid = (lo + hi) / 2;
        if (past(elong(mid), q * 90) < 0) lo = mid; else hi = mid;
      }
      const t = (lo + hi) / 2, loc = _skyFromJulianDateUT(t + tz / 24);
      if (loc.year === year) list.push({ jd: t, q, d: _nsSgDayIndex(loc.year, loc.month, loc.day), hour: loc.hourUT });
    }
    jdPrev = jd; ePrev = e;
  }
  _nsSgQuarterCache = { key, list };
  return list;
}
// The phase symbols at those points, the Planetarium's phase disc (_moonDrawDisc) at its minimum
// size: dark at new Moon, half lit at the quarters, full at full Moon - waxing lit on the right and
// waning on the left as seen from the northern hemisphere (mirrored for the southern). A new Moon
// that eclipses the Sun from this place shows as the eclipsed Sun (greyed when the Sun is down).
// A full Moon
// also carries Earth's shadow as it is at that instant (_moonShadowOnDisc), so a full Moon in
// eclipse shows it - penumbral, partial or total - turned as the observer would see it in the sky
// (_nsSgMoonProject). The full-Moon instant is opposition in longitude, a few minutes from the
// greatest eclipse (3-9 min for the eclipses of 2025-2026), so lunar eclipses need no calibration.
let showNightSkyLunarCalendar = false;
function _nsSgDrawQuarters(ctx, g, year, sh) {
  const r = _nightSkyBodyMinR(), south = hemisphere < 0;
  for (const q of _nsSgQuarters(year)) {
    const ev = Object.assign({}, q, _nsSgDstAt(sh, q.d, q.hour));   // on the DST clock with DST on
    const k = ev.q === 0 ? 0 : ev.q === 2 ? 1 : 0.5;
    const waxing = ev.q === 1;
    const angle = ev.q === 0 || ev.q === 2 ? 0 : ((waxing !== south) ? 0 : Math.PI);
    const x = g.dayCenter(ev.d), y = g.hourToY(ev.hour);
    let shadow = null;
    if (ev.q === 0) {
      // A solar eclipse from this place is drawn as the eclipsed Sun. At the new Moon: when the
      // discs overlap at that instant. With the calibration switch: at the eclipse's local maximum
      // with the Sun up (_nsSgEclipseMax), found anywhere within +-4 h - the eclipse may be over
      // here before the new Moon (2135 Oct 7 from Brno: maximum 07:35 UT, new Moon 08:51 UT);
      // with no visible part, an overlap at the new Moon still shows there, greyed.
      const at = _skyFromJulianDateUT(ev.jd);
      const jdMax = nightSkySolarEclipseAtMax ? _nsSgEclipseMax(ev.jd) : null;
      if (jdMax !== null) {
        const loc = _skyFromJulianDateUT(jdMax + _nightSkyTzHours() / 24);
        if (loc.year !== year) continue;
        const at = _nsSgDstAt(sh, _nsSgDayIndex(loc.year, loc.month, loc.day), loc.hourUT);
        const ex = g.dayCenter(at.d), ey = g.hourToY(at.hour);
        const ecl = _nsSgSolarEclipse(_skyFromJulianDateUT(jdMax), r, ex, ey);
        _nsSgDrawSunDisc(ctx, ex, ey, r, ecl.sunUp, ecl);
        continue;
      }
      const ecl = _nsSgSolarEclipse(at, r, x, y);
      if (ecl) { _nsSgDrawSunDisc(ctx, x, y, r, ecl.sunUp, ecl); continue; }
    }
    if (ev.q === 2) {
      const at = _skyFromJulianDateUT(ev.jd);
      const moon = _moonAzEl(at.year, at.month, at.day, at.hourUT);
      shadow = _moonShadowOnDisc(moon, r, _nsSgMoonProject(moon, x, y), at);
    }
    _moonDrawDisc(ctx, x, y, r, k, angle, shadow);
  }
}
// ── Eclipses on the day strip (with the lunar calendar) ─────────────────────────────────────────
// On the day of a solar or lunar eclipse the strip shows the eclipsed body, as on the chart, at the
// eclipse's maximum seen from this place and every 30 min from it, both ways, while the partial
// phase lasts: for the Sun while the Moon's disc overlaps it, for the Moon while it touches the
// umbra (a penumbral eclipse: only the maximum). Only the instants with the body above the horizon
// (_nightSkyDiscAboveHorizon); when no step falls in the visible part, one icon at its deepest
// instant. Icons at 150 % of the chart's, centred on the strip, at their true
// solar hour. Per eclipse (new or full Moon of the lunar calendar): [{jd, kind}] of the instants.
const NS_SG_STRIP_ECL_STEP = 0.5 / 24, NS_SG_STRIP_ECL_SCALE = 1.5;
let _nsSgStripEclCache = { key: null, map: new Map() };
function _nsSgStripEclInstants(q) {
  const key = [LAT, hemisphere, LONG, lonHemisphere].join('|');
  if (_nsSgStripEclCache.key !== key) _nsSgStripEclCache = { key, map: new Map() };
  const id = q.q + ':' + q.jd.toFixed(5);
  if (_nsSgStripEclCache.map.has(id)) return _nsSgStripEclCache.map.get(id);
  // depth(jd): > 0 while the phase lasts (solar: Moon over the Sun; lunar: Moon in the umbra),
  // pen(jd) > 0 while a lunar eclipse touches the penumbra; up(jd): the body above the horizon.
  let depth, pen = null, up;
  if (q.q === 0) {
    const r0 = _skyFromJulianDateUT(q.jd);
    if (Math.abs(_moonEclipticOfDate(_moonJDE(r0.year, r0.month, r0.day, r0.hourUT)).beta) > 1.6) { _nsSgStripEclCache.map.set(id, []); return []; }
    const sm = (jd) => {
      const r = _skyFromJulianDateUT(jd);
      const sun = _nightSkySunAzEl(r.year, r.month, r.day, r.hourUT), moon = _moonAzEl(r.year, r.month, r.day, r.hourUT);
      const sS = _skySunSemiDiamDeg(r.year, r.month, r.day, r.hourUT), sM = _moonSemiDiamDeg(moon);
      const sep = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(_skyDomeUnitVec(sun.az, sun.el), _skyDomeUnitVec(moon.az, moon.el))))) / _MOON_D2R;
      return { d: sS + sM - sep, up: _nightSkyDiscAboveHorizon(sun.el, sS) };
    };
    depth = (jd) => sm(jd).d; up = (jd) => sm(jd).up;
  } else {
    const r0 = _skyFromJulianDateUT(q.jd);
    if (Math.abs(_moonEclipticOfDate(_moonJDE(r0.year, r0.month, r0.day, r0.hourUT)).beta) > 1.6) { _nsSgStripEclCache.map.set(id, []); return []; }
    const ms = (jd) => {
      const r = _skyFromJulianDateUT(jd);
      const moon = _moonAzEl(r.year, r.month, r.day, r.hourUT), semi = _moonSemiDiamDeg(moon);
      const sh = _moonShadow(r.year, r.month, r.day, r.hourUT, moon);
      const sep = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(_skyDomeUnitVec(moon.az, moon.el), _skyDomeUnitVec(sh.az, sh.el))))) / _MOON_D2R;
      return { u: sh.umbraDeg + semi - sep, p: sh.penumbraDeg + semi - sep, up: _nightSkyDiscAboveHorizon(moon.el, semi) };
    };
    depth = (jd) => ms(jd).u; pen = (jd) => ms(jd).p; up = (jd) => ms(jd).up;
  }
  // the maximum: deepest within +-4 h of the new / full Moon (1-min scan, then +-1 min golden section)
  const f = pen || depth;
  let best = null, bestV = 0;
  for (let jd = q.jd - 4 / 24; jd <= q.jd + 4 / 24; jd += 1 / 1440) { const v = f(jd); if (v > bestV) { bestV = v; best = jd; } }
  const out = [];
  if (best !== null) {
    let lo = best - 1 / 1440, hi = best + 1 / 1440;
    for (let i = 0; i < 30; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) > f(b)) hi = b; else lo = a; }
    const jdMax = (lo + hi) / 2, kind = q.q === 0 ? 'sun' : 'moon';
    if (depth(jdMax) > 0) {
      for (const dir of [-1, 1]) {
        for (let k = dir < 0 ? 0 : 1; ; k++) {
          const jd = jdMax + dir * k * NS_SG_STRIP_ECL_STEP;
          if (depth(jd) <= 0) break;
          if (up(jd)) out.push({ jd, kind });
        }
      }
    } else if (up(jdMax)) out.push({ jd: jdMax, kind });   // penumbral only: the maximum
    // Visible only between the steps (an eclipse at sunset: 2028 Jan 26 from Brno is visible ~10
    // min before sunset, its maximum an hour after it): one icon at the deepest visible instant.
    // The Sun: _nsSgEclipseMax, where the chart puts it with ECLIPSE MAX; the Moon: a 1-min scan,
    // then the horizon crossing by bisection.
    if (!out.length && kind === 'sun') {
      const vis = _nsSgEclipseMax(q.jd);   // the chart's own instant
      if (vis !== null) out.push({ jd: vis, kind });
    } else if (!out.length) {
      let vis = null, visV = 0;
      for (let jd = q.jd - 4 / 24; jd <= q.jd + 4 / 24; jd += 1 / 1440) {
        const v = f(jd);
        if (v > visV && up(jd)) { visV = v; vis = jd; }
      }
      if (vis !== null) {
        for (const side of [-1, 1]) {   // deepest at the horizon: the last instant still up
          if (up(vis + side / 1440)) continue;
          let a = vis, b = vis + side / 1440;
          for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (up(m)) a = m; else b = m; }
          if (f(a) >= f(vis)) vis = a;
        }
        out.push({ jd: vis, kind });
      }
    }
    out.sort((a, b) => a.jd - b.jd);
  }
  _nsSgStripEclCache.map.set(id, out);
  return out;
}
// Draws the active day's eclipse icons on the strip; returns [xLeft, xRight] they cover, or null.
function _nsSgStripEclipses(ctx, g, year, d) {
  const c = _nsSgDate(year, d);
  // UT of true solar 0h on that date, as _nsSgMoonSolarDay
  const start = _skyToJulianDateUT(c.year, c.month, c.day, -_nsSgEotNoon(year, d) / 60 - lonHemisphere * LONG / 15);
  const qs = [];
  for (const y of [year - 1, year, year + 1]) for (const q of _nsSgQuarters(y)) {
    if ((q.q === 0 || q.q === 2) && q.jd > start - 0.5 && q.jd < start + 1.5) qs.push(q);
  }
  const R = _nightSkyBodyMinR() * NS_SG_STRIP_ECL_SCALE, y0 = g.laneY + g.recapH / 2;
  let xl = Infinity, xr = -Infinity;
  for (const q of qs) for (const ev of _nsSgStripEclInstants(q)) {
    const t = (ev.jd - start) * 24;
    if (t < 0 || t > 24) continue;
    const x = g.xh(t), at = _skyFromJulianDateUT(ev.jd);
    if (ev.kind === 'sun') {
      const ecl = _nsSgSolarEclipse(at, R, x, y0);
      _nsSgDrawSunDisc(ctx, x, y0, R, true, ecl);
    } else {
      const moon = _moonAzEl(at.year, at.month, at.day, at.hourUT), sun = _nightSkySunAzEl(at.year, at.month, at.day, at.hourUT);
      const project = _nsSgMoonProject(moon, x, y0);
      const k = _moonPhase(_moonJDE(at.year, at.month, at.day, at.hourUT)).k;
      _moonDrawDisc(ctx, x, y0, R, k, _moonBrightLimbAngle(moon, sun, project), _moonShadowOnDisc(moon, R, project, at));
    }
    xl = Math.min(xl, x - R); xr = Math.max(xr, x + R);
  }
  return xl < xr ? [xl, xr] : null;
}
// ── Thin crescent around the new Moon (with the lunar calendar) ──────────────────────────────────
// Odeh's criterion (2004, Experimental Astronomy 18, 39-64), fitted to 737 observations: at the best
// time - sunset + 4/9 of the lag to moonset in the evening, sunrise - 4/9 of the lag from moonrise in
// the morning (Yallop's) - from the topocentric, airless altitudes and elongation:
//   ARCV = Moon's altitude − Sun's altitude,  W = crescent width (′) = SD′ · (1 − cos ARCL),
//   V = ARCV − (−0.1018 W³ + 0.7319 W² − 6.3226 W + 7.1651)
//   A  V ≥ 5.65            visible by the naked eye
//   B  2.00 ≤ V < 5.65     visible with optical aid, could be seen by the naked eye
//   C  −0.96 ≤ V < 2.00    visible with optical aid only
//   D  V < −0.96           not visible even with optical aid (also a Moon setting before the Sun,
//                          rising after it)
// For every new Moon of the year: the evenings of the 0-3 days after it (sunset after the new Moon,
// within 3.6 days) and the mornings of the 0-3 days before (sunrise before it); a new Moon between
// sunrise and sunset gives its day both, two very young crescents. The marker sits at that day's
// best time to look, in the twilight after sunset or before sunrise, in the zone's colour
// (NS_SG_CRESCENT_COLORS); with no best time (the Moon down) on the sunset or sunrise. Moonset and moonrise
// by the upper limb with refraction (_moonElevAtJD), found in 5-min steps and bisected.
// Sunsets/sunrises from the app's shared Sun (_nightSkySunRiseSetOnLocalDay). Cached per year,
// place and Time zone.
const NS_SG_CRESCENT_COLORS = { A: '#50dc78', B: '#e8d040', C: '#e8902c', D: '#8a9098' };
// One medal per series (the evenings after a new Moon, or the mornings before it): the youngest
// crescent of the series that the eye can see (zone A or B), its metal by how young it is - gold
// under 24 h (a rare chance; the naked-eye records are around 15 h), silver under 36 h, bronze under
// 48 h, none older. Drawn as a ring round the marker in the metal's colour, set off by a dark edge,
// the dot itself keeping its zone's colour; the legend's table repeats the marker.
const NS_SG_CRESCENT_MEDALS = [[24, 'gold', '#f2c230'], [36, 'silver', '#d4dbe2'], [48, 'bronze', '#cd7f32']];
// The zones in the observer's words: for the legend's table, and as a sentence for its tooltip.
const NS_SG_CRESCENT_WORDS = { A: 'naked eye', B: 'binoculars, maybe naked eye', C: 'binoculars only', D: 'not visible' };
const NS_SG_CRESCENT_WORDS_FULL = { A: 'naked eye', B: 'with binoculars, maybe the naked eye', C: 'with binoculars only', D: 'not visible' };
const NS_SG_CRESCENT_MAX_DAYS = 3.6;
let _nsSgCrescentCache = { key: null, list: null };
function _nsSgCrescentZone(V) { return V >= 5.65 ? 'A' : V >= 2 ? 'B' : V >= -0.96 ? 'C' : 'D'; }
// Odeh's V at the instant jd (UT), with the parts it is made of.
function _nsSgCrescentV(jd) {
  const r = _skyFromJulianDateUT(jd), D2R = Math.PI / 180;
  const sun = _nightSkySunAzElTrue(r.year, r.month, r.day, r.hourUT), moon = _moonAzEl(r.year, r.month, r.day, r.hourUT);
  const s = _skyDomeUnitVec(sun.az, sun.el), m = _skyDomeUnitVec(moon.az, moon.elTrue);
  const arcl = Math.acos(Math.max(-1, Math.min(1, s[0] * m[0] + s[1] * m[1] + s[2] * m[2]))) / D2R;
  const arcv = moon.elTrue - sun.el, W = _moonSemiDiamDeg(moon) * 60 * (1 - Math.cos(arcl * D2R));
  const V = arcv - (-0.1018 * W ** 3 + 0.7319 * W ** 2 - 6.3226 * W + 7.1651);
  return { V, arcv, arcl, W };
}
// The Moon's upper limb crossing the horizon from jd towards jd + dir·12 h (dir +1 forwards for the
// evening's moonset, −1 backwards for the morning's moonrise); null if it is already below at jd.
function _nsSgCrescentLimbCross(jd, dir) {
  const el = (t) => _moonElevAtJD(t).el, step = 5 / 1440;
  if (el(jd) < 0) return null;
  let a = jd;
  for (let i = 1; i <= 144; i++) {
    const b = jd + dir * i * step;
    if (el(b) < 0) {
      let lo = a, hi = b;   // el(lo) >= 0 > el(hi)
      for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (el(mid) >= 0) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    }
    a = b;
  }
  return null;
}
function _nsSgCrescents(year) {
  const tz = _nightSkyTzHours();
  const key = [year, LAT, hemisphere, LONG, lonHemisphere, tz].join('|');
  if (_nsSgCrescentCache.key === key) return _nsSgCrescentCache.list;
  const N = _nsSgYearDays(year), list = [];
  const localNoon = (d) => { const c = _nsSgDate(year, d); return _skyToJulianDateUT(c.year, c.month, c.day, 12) - tz / 24; };
  const clockHour = (jd) => { const r = _skyFromJulianDateUT(jd + tz / 24); return r.hourUT; };
  for (const nm of _nsSgQuarters(year)) {
    if (nm.q !== 0) continue;
    // the day of the new Moon itself has both: its morning if the new Moon comes after sunrise,
    // its evening if it came before sunset
    for (const [k, eve] of [[-3, false], [-2, false], [-1, false], [0, false], [0, true], [1, true], [2, true], [3, true]]) {
      const d = nm.d + k;
      if (d < 1 || d > N) continue;
      const rs = _nightSkySunRiseSetOnLocalDay(localNoon(d));
      const sun = eve ? rs.set : rs.rise;
      if (!sun) continue;
      const age = sun.jd - nm.jd;   // days from the new Moon, > 0 in the evening
      if (eve ? (age <= 0 || age > NS_SG_CRESCENT_MAX_DAYS) : (age >= 0 || age < -NS_SG_CRESCENT_MAX_DAYS)) continue;
      const moonJd = _nsSgCrescentLimbCross(sun.jd, eve ? 1 : -1);   // moonset after / moonrise before
      let c = { V: -Infinity, arcv: null, arcl: null, W: null }, best = null, look = null;
      if (moonJd !== null) {
        best = sun.jd + (moonJd - sun.jd) * 4 / 9;
        c = _nsSgCrescentV(best);
        const b = _skyFromJulianDateUT(best), m = _moonAzEl(b.year, b.month, b.day, b.hourUT);
        look = { hour: clockHour(best), az: m.az, el: m.el };   // where to look then (refracted)
      }
      list.push({ d, kind: eve ? 'eve' : 'morn', nm: nm.jd, hour: clockHour(sun.jd), age, best, look, zone: _nsSgCrescentZone(c.V), medal: null, ...c });
    }
  }
  // the medal of each series: its youngest crescent seen by the eye (A, B)
  const series = new Map();
  for (const c of list) {
    if (c.zone !== 'A' && c.zone !== 'B') continue;
    const k = c.nm + c.kind, cur = series.get(k);
    if (!cur || Math.abs(c.age) < Math.abs(cur.age)) series.set(k, c);
  }
  for (const c of series.values()) {
    const m = NS_SG_CRESCENT_MEDALS.find(([h]) => Math.abs(c.age) * 24 < h);
    if (m) c.medal = { name: m[1], color: m[2] };
  }
  _nsSgCrescentCache = { key, list };
  return list;
}
function _nsSgDrawCrescents(ctx, g, year, sh) {
  const r = Math.max(3, 0.55 * _nightSkyBodyMinR());
  ctx.save();
  for (const c of _nsSgCrescents(year)) {
    // at the best time to look; with none (the Moon sets before the Sun / rises after it) on the
    // sunset / sunrise itself
    const at = _nsSgDstAt(sh, c.d, c.look ? c.look.hour : c.hour);   // on the DST clock with DST on
    const x = g.dayCenter(at.d), y = g.hourToY(at.hour);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = NS_SG_CRESCENT_COLORS[c.zone]; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    if (c.medal) {   // the series' medal: a 2 px ring in its metal right on the dot's edge, a dark edge outside it
      ctx.beginPath(); ctx.arc(x, y, r + 1.875, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 2.75; ctx.stroke();   // r+0.5 .. r+3.25
      ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = c.medal.color; ctx.lineWidth = 2; ctx.stroke();            // r+0.5 .. r+2.5
    }
  }
  ctx.restore();
}

// The instant (JD UT) of a solar eclipse's maximum seen from this place, near the new Moon jdNM,
// with the Sun above the horizon (the Planetarium's rule, _nightSkyDiscAboveHorizon): the greatest
// magnitude of the topocentric Moon against the Sun, searched over +-4 h in 1-min steps, then
// refined to ~1 s - by a golden-section search when the maximum lies inside the visible part, by
// bisection of sunrise/sunset when the eclipse is deepest at the horizon. null when no part of the
// eclipse happens with the Sun up (the calendar then keeps it at the new Moon, greyed).
let nightSkySolarEclipseAtMax = false;
let _nsSgEclipseMaxCache = { key: null, map: new Map() };
function _nsSgEclipseMax(jdNM) {
  const key = [LAT, hemisphere, LONG, lonHemisphere].join('|');
  if (_nsSgEclipseMaxCache.key !== key) _nsSgEclipseMaxCache = { key, map: new Map() };
  const hit = _nsSgEclipseMaxCache.map.get(jdNM);
  if (hit !== undefined) return hit;
  const res = _nsSgEclipseMaxSearch(jdNM);
  _nsSgEclipseMaxCache.map.set(jdNM, res);
  return res;
}
function _nsSgEclipseMaxSearch(jdNM) {
  // No solar eclipse anywhere on Earth with the Moon over ~1.6 deg from the ecliptic at new Moon.
  const r0 = _skyFromJulianDateUT(jdNM);
  if (Math.abs(_moonEclipticOfDate(_moonJDE(r0.year, r0.month, r0.day, r0.hourUT)).beta) > 1.6) return null;
  const at = (jd) => {
    const r = _skyFromJulianDateUT(jd);
    const sun = _nightSkySunAzEl(r.year, r.month, r.day, r.hourUT), moon = _moonAzEl(r.year, r.month, r.day, r.hourUT);
    const sS = _skySunSemiDiamDeg(r.year, r.month, r.day, r.hourUT), sM = _moonSemiDiamDeg(moon);
    const sep = Math.acos(Math.max(-1, Math.min(1, _sd3Dot(_skyDomeUnitVec(sun.az, sun.el), _skyDomeUnitVec(moon.az, moon.el))))) / _MOON_D2R;
    return { mag: (sS + sM - sep) / (2 * sS), up: _nightSkyDiscAboveHorizon(sun.el, sS) };
  };
  const mag = (jd) => { const a = at(jd); return a.up ? a.mag : -Infinity; };
  const step = 1 / 1440;
  let best = null, bestM = 0;   // only an actual overlap (magnitude > 0) counts
  for (let jd = jdNM - 4 / 24; jd <= jdNM + 4 / 24; jd += step) {
    const m = mag(jd);
    if (m > bestM) { bestM = m; best = jd; }
  }
  if (best === null) return null;
  // Deepest right at sunrise or sunset: the horizon crossing next to it, by bisection.
  for (const side of [-1, 1]) {
    if (mag(best + side * step) !== -Infinity) continue;
    let up = best, down = best + side * step;
    while (Math.abs(down - up) > 1 / 86400) {
      const mid = (up + down) / 2;
      if (at(mid).up) up = mid; else down = mid;
    }
    if (at(up).mag >= at(best + -side * step).mag) return up;
  }
  let lo = best - step, hi = best + step;   // golden-section search on the bracket
  const gr = (Math.sqrt(5) - 1) / 2;
  let c = hi - gr * (hi - lo), d = lo + gr * (hi - lo), fc = mag(c), fd = mag(d);
  while (hi - lo > 1 / 86400) {
    if (fc > fd) { hi = d; d = c; fd = fc; c = hi - gr * (hi - lo); fc = mag(c); }
    else { lo = c; c = d; fc = fd; d = lo + gr * (hi - lo); fd = mag(d); }
  }
  return (lo + hi) / 2;
}

// A small projection of the sky around a body ({az, el}), centred on (x, y): right = growing
// azimuth, up = towards the zenith - the body as the observer sees it in the sky.
function _nsSgMoonProject(moon, x, y) {
  const m = _skyDomeUnitVec(moon.az, moon.el), a = moon.az * _MOON_D2R;
  const right = [Math.cos(a), -Math.sin(a), 0];
  let up = [-m[2] * m[0], -m[2] * m[1], 1 - m[2] * m[2]];
  const ul = Math.hypot(up[0], up[1], up[2]) || 1;
  up = up.map(v => v / ul);
  return (az, el) => {
    const p = _skyDomeUnitVec(az, el), d = _sd3Dot(p, m);
    if (d <= 0) return null;
    return { x: x + 1000 * _sd3Dot(p, right) / d, y: y - 1000 * _sd3Dot(p, up) / d };
  };
}

function _nsSgActive() {
  return nightSkyActive && nightSkyTopView === 'visualization' && nightSkySubmode === 'sungraph';
}

function _nsSgSource() {
  const L = _nightSkyLocalDate();
  const year = L.year, N = _nsSgYearDays(year);
  const today = _nsSgDayIndex(L.year, L.month, L.day);
  const sunOn = document.getElementById('chkNightSkySun').checked;
  const moonOn = document.getElementById('chkNightSkyMoon').checked;
  const moonOnly = moonOn && !sunOn;   // Sun off: the Moon takes over the chart and the strip
  // Custom date marks the selected instant: its line, the Sun/Moon at it and its tick on the strip.
  const customOn = document.getElementById('chkNightSkyCustomDate').checked;
  const moonDays = moonOn ? _nsSgMoonDays(year) : null;
  const moonless = moonOn && showNightSkyMoonless ? _nsSgMoonlessDays(year) : null;
  const gc = showNightSkyGalCenter ? _nsSgGcDays(year) : null;   // within astronomical / Moonless night
  // DST (_nsSgDstInfo): the per-day shift of the times view, and its series on that clock; the
  // length view keeps the plain series.
  const dst = _nsSgDstInfo(year), sh = _nsSgDstShifts(year);
  _nsSgDstLastShifts = sh;   // for the readout and a click (_nsSgDstShiftAt)
  const shift = (d) => sh ? sh[Math.max(0, Math.min(N + 1, d))] : 0;
  const moonDaysT = moonDays && _nsSgDstDays(moonDays, year);
  const moonlessT = moonless && _nsSgDstDays(moonless, year);
  const gcDaysT = gc && _nsSgDstDays(gc.days, year, true);
  const eotNoon = new Array(N + 2);
  const clock = (trueH, d, eot) => {
    if (eot === undefined) eot = eotNoon[d] !== undefined ? eotNoon[d] : (eotNoon[d] = _nsSgEotNoon(year, d));
    return _nsSgClock(trueH, year, d, eot) + shift(d);
  };
  const tzLbl = (h) => 'UTC' + _fmtTimeZone(h);
  const dayLabel = (d) => { const c = _nsSgDate(year, d); return MONTH_NAMES[c.month - 1].toUpperCase() + ' ' + c.day; };
  return {
    solar: false, legendId: 'sgLegendWrap',
    nDays: N,
    monthStarts: () => _nsSgMonthStarts(year),
    // Equinoxes and solstices of the chart's year (_skySeasonsUT) on its clock: the zone, plus the
    // day's DST shift while DST is on.
    seasons: () => _skySeasonsUT(year).map((ut, k) => {
      let t = new Date(ut + _nightSkyTzHours() * 3600000);
      const s0 = shift(_nsSgDayIndex(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()));
      if (s0) t = new Date(t.getTime() + s0 * 3600000);
      const month = t.getUTCMonth() + 1, day = t.getUTCDate(), hour = t.getUTCHours() + t.getUTCMinutes() / 60;
      return { k, month, day, hour, doy: _nsSgDayIndex(t.getUTCFullYear(), month, day) + hour / 24 };
    }),
    events: (d) => {
      const c = _nsSgDate(year, d);
      return {
        day: solarEventsOnDate(c.year, c.month, c.day, 'day'), civ: solarEventsOnDate(c.year, c.month, c.day, 'civil'),
        naut: solarEventsOnDate(c.year, c.month, c.day, 'nautical'), astro: solarEventsOnDate(c.year, c.month, c.day, 'astro'),
      };
    },
    disp: clock,
    flatNoon: false, showNoon: sunOn,
    customDay: today,
    showCustom: customOn,
    hoverDay: _nsSgHoverDay,
    sunMarker: null,   // drawn by drawMarkers, as in the Planetarium
    dimBands: moonOnly && sgViewMode !== 'length',   // the length view has no Moon layer to give way to
    stripBands: !moonOnly,
    drawMarkers: (sunOn || moonOn) ? (ctx, g) => {
      ctx.save();
      ctx.beginPath(); ctx.rect(g.px0, g.py0, g.pw, g.ph); ctx.clip();
      if (moonOn && showNightSkyLunarCalendar) {
        if (showNightSkyThinCrescent) _nsSgDrawCrescents(ctx, g, year, sh);
        _nsSgDrawQuarters(ctx, g, year, sh);
      }
      if (customOn) { const at = _nsSgDstAt(sh, today, L.hour); _nsSgDrawBodies(ctx, g.dayCenter(at.d), g.hourToY(at.hour), sunOn, moonOn); }
      ctx.restore();
    } : null,
    dayLabel,
    showLabels: document.getElementById('chkNightSkyNames').checked,
    // The time strip (#nightSkyTimeWrap) sits over the bottom-left corner: keep the chart above it
    // (not in an exported image, render-export.js).
    // Hidden (landscape on a phone): the chart ends above the export button in the bottom right
    bottomPad: _nsExportBusy ? 0 : ((h) => {
      if (h) return h + 8;
      const ex = document.getElementById('btnNightSkyExport'), cv = document.getElementById('sunGraphCanvas');
      if (!ex || !ex.offsetWidth) return 0;
      const c = cv.getBoundingClientRect();
      return Math.max(0, Math.round(c.bottom - ex.getBoundingClientRect().top) + 4);
    })(document.getElementById('nightSkyTimeWrap').offsetHeight),
    lengthCaption: () => 'lengths · ' + year + ' · ' + LAT.toFixed(1) + '° ' + (hemisphere >= 0 ? 'N' : 'S'),
    caption: () => {
      const latStr = LAT.toFixed(1) + '° ' + (hemisphere >= 0 ? 'N' : 'S');
      // Short: the sub-mode wheel sits at the top right of the same row.
      // DST on: the standard offset / the summer one ("UTC+1:00 / +2:00", the button says DST)
      return year + ' · ' + latStr
           + ' · ' + LONG.toFixed(1) + '° ' + (lonHemisphere >= 0 ? 'E' : 'W')
           + ' · ' + (sh ? tzLbl(dst.base) + ' / ' + _fmtTimeZone(dst.base + dst.max) : tzLbl(_nightSkyTzHours()));
    },
    // The DST button after the caption (times view, on screen): its room on the caption's line,
    // then its place (null: hidden).
    captionKey: 'nsSgDst',
    captionExtraW: _nsExportBusy ? 0 : NS_SG_DST_BTN_W + NS_SG_DST_BTN_GAP,   // not in an exported image
    placeCaption: (p) => {
      if (_nsExportBusy) return;
      const b = document.getElementById('nsSgDstBtn');
      // only while this Sun Graph is on screen: leaving Night Sky redraws it once more after
      // exitNightSkySunGraph has hidden the button (exitNightSkyVisualization -> drawNightSky)
      b.hidden = !p || !document.getElementById('sgLegendWrap').classList.contains('ns-sungraph');
      // the info panel's button (top right, 52 px down) below the DST button where they would meet
      // (compact: the caption's line wraps under the switch and reaches past 52 px)
      const st = document.getElementById('nightSkyStatusWrap');
      st.style.top = !b.hidden && document.body.classList.contains('compact') && p.y + 7 + 6 > 52 ? Math.round(p.y + 7 + 6) + 'px' : '';
      if (b.hidden) return;
      _nsSgDstSync(year);
      b.style.left = Math.round(p.x + NS_SG_DST_BTN_GAP) + 'px';
      b.style.top = Math.round(p.y - 4 - 11) + 'px';   // the 22 px button centred on the caption (its middle ~4 px over the baseline)
    },
    drawExtra: (moonDays || gc) ? (ctx, g) => {
      const emph = _sgEmphBand === 'moon';
      ctx.save();
      ctx.beginPath(); ctx.rect(g.px0, g.py0, g.pw, g.ph); ctx.clip();
      for (let d = 1; d <= g.NDAYS; d++) {
        const x0 = Math.round(g.dayToX(d)), x1 = Math.round(g.dayToX(d + 1));
        if (x1 <= x0) continue;
        if (moonDays) for (const iv of moonDaysT[d]) {
          const yTop = g.hourToY(iv[1]), yBot = g.hourToY(iv[0]);
          ctx.fillStyle = _nsSgMoonFill(iv[2], emph, moonOnly);
          ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop);
        }
        if (moonless) {   // never overlaps the Moon's bands: the Moon is down there by definition
          ctx.fillStyle = _sgEmphBand === 'moonless' ? 'rgba(126,92,232,0.9)' : NS_SG_MOONLESS_FILL;
          for (const iv of moonlessT[d]) {
            const yTop = g.hourToY(iv[1]), yBot = g.hourToY(iv[0]);
            ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop);
          }
        }
        if (gc) gcDaysT[d].forEach((ivs, k) => {   // the three levels, the higher over the lower
          ctx.fillStyle = _nsSgGcFill(k, _sgEmphBand === 'gc' + NS_SG_GC_LEVELS[k]);
          for (const iv of ivs) ctx.fillRect(x0, g.hourToY(iv[1]), x1 - x0, g.hourToY(iv[0]) - g.hourToY(iv[1]));
        });
      }
      ctx.restore();
    } : null,
    // Length view: the Moon's hours above the horizon on each local day, a light-yellow column from
    // the bottom over the Sun's bands (denser the fuller the Moon, as its bands in the times view),
    // its top traced by a line so the curve reads over any band.
    // With Moonless night on, its hours hang from the top (24 h) down into the Night band, of
    // which they are a part, and with Galactic center on its three levels over them, from the top
    // too: the hours of Moonless night with the core at least 0, 5 and 10 deg up, nested.
    drawLengthExtra: (moonDays || gc) ? (ctx, g) => {
      const emph = _sgEmphBand === 'moon';
      const hours = (d) => moonDays ? moonDays[d].reduce((a, iv) => a + iv[1] - iv[0], 0) : 0;
      ctx.save();
      ctx.beginPath(); ctx.rect(g.px0, g.py0, g.pw, g.ph); ctx.clip();
      if (moonless) {
        ctx.fillStyle = _sgEmphBand === 'moonless' ? 'rgba(126,92,232,0.9)' : NS_SG_MOONLESS_FILL;
        for (let d = 1; d <= g.NDAYS; d++) {
          const x0 = Math.round(g.dayToX(d)), x1 = Math.round(g.dayToX(d + 1));
          const h = moonless[d].reduce((a, iv) => a + iv[1] - iv[0], 0);
          if (x1 > x0 && h > 0) ctx.fillRect(x0, g.hourToY(24), x1 - x0, g.hourToY(24 - h) - g.hourToY(24));
        }
      }
      if (gc) for (let d = 1; d <= g.NDAYS; d++) {
        const x0 = Math.round(g.dayToX(d)), x1 = Math.round(g.dayToX(d + 1));
        if (x1 <= x0) continue;
        gc.days[d].forEach((ivs, k) => {
          const h = ivs.reduce((a, iv) => a + iv[1] - iv[0], 0);
          if (h <= 0) return;
          ctx.fillStyle = _nsSgGcFill(k, _sgEmphBand === 'gc' + NS_SG_GC_LEVELS[k]);
          ctx.fillRect(x0, g.hourToY(24), x1 - x0, g.hourToY(24 - h) - g.hourToY(24));
        });
      }
      if (moonDays) for (let d = 1; d <= g.NDAYS; d++) {
        const x0 = Math.round(g.dayToX(d)), x1 = Math.round(g.dayToX(d + 1));
        if (x1 <= x0) continue;
        const ivs = moonDays[d], h = hours(d);
        if (h <= 0) continue;
        const k = ivs.reduce((a, iv) => a + iv[2] * (iv[1] - iv[0]), 0) / h;   // time-weighted
        ctx.fillStyle = _nsSgMoonFill(k, emph, false);
        ctx.fillRect(x0, g.hourToY(h), x1 - x0, g.hourToY(0) - g.hourToY(h));
      }
      if (moonDays) {
        ctx.strokeStyle = '#f4eab8'; ctx.lineWidth = emph ? 2 : 1.25;
        ctx.beginPath();
        for (let d = 1; d <= g.NDAYS; d++) {
          const x = (g.dayToX(d) + g.dayToX(d + 1)) / 2, y = g.hourToY(hours(d));
          if (d === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    } : null,
    // Legend Moon row for the active day: rise / set (times), or hours above the horizon (length).
    legendExtra: moonDays ? (d, lengthMode) => {
      const ml = moonless ? { moonless: _sgHM(moonless[d].reduce((a, iv) => a + iv[1] - iv[0], 0)) } : {};   // hours that day

      if (lengthMode) return Object.assign({ moon: _sgHM(moonDays[d].reduce((a, iv) => a + iv[1] - iv[0], 0)) }, ml);
      const c = _nsSgDate(year, d);
      const rs = _moonRiseSetCached(_skyToJulianDateUT(c.year, c.month, c.day, 12) - _nightSkyTzHours() / 24).moon;
      const hm = (ev) => ev ? _nightSkyFmtHM(_skyFromJulianDateUT(ev.jd).hourUT + _nightSkyTzHours() + shift(d)) : '—';   // on the chart's clock
      return Object.assign({ moon: hm(rs.rise) + ' / ' + hm(rs.set) }, ml);
    } : null,
    drawStripExtra: (ctx, g) => {
      // The Moon on the day strip: on the strip itself when it is alone (Sun off), otherwise on
      // its own thin lane above the strip, which keeps the Sun's bands alone and readable.
      if (moonDays) {
        const emph = _sgEmphBand === 'moon';
        const y0 = moonOnly ? g.laneY : g.thinY, h = moonOnly ? g.recapH : g.thinH;
        if (!moonOnly) {
          ctx.fillStyle = _sgShade(_SG_BANDS.night, _sgEmphBand === 'night');
          ctx.fillRect(g.px0, y0, g.pw, h);
        }
        for (const iv of _nsSgMoonSolarDay(year, g.activeDay)) {
          ctx.fillStyle = _nsSgMoonFill(iv[2], emph, true);
          ctx.fillRect(g.xh(iv[0]), y0, g.xh(iv[1]) - g.xh(iv[0]), h);
        }
        if (!moonOnly) { ctx.strokeStyle = g.border; ctx.lineWidth = 1; ctx.strokeRect(g.px0, y0, g.pw, h); }
      }
      // Moonless night on the strip itself (in its night part), in the strip's true solar time.
      if (moonless) {
        ctx.fillStyle = _sgEmphBand === 'moonless' ? 'rgba(126,92,232,0.9)' : NS_SG_MOONLESS_FILL;
        for (const iv of _nsSgMoonlessSolarDay(year, g.activeDay)) {
          ctx.fillRect(g.xh(iv[0]), g.laneY, g.xh(iv[1]) - g.xh(iv[0]), g.recapH);
        }
      }
      if (gc) _nsSgGcSolarDay(year, g.activeDay).forEach((ivs, k) => {   // Galactic center over it
        ctx.fillStyle = _nsSgGcFill(k, _sgEmphBand === 'gc' + NS_SG_GC_LEVELS[k]);
        for (const iv of ivs) ctx.fillRect(g.xh(iv[0]), g.laneY, g.xh(iv[1]) - g.xh(iv[0]), g.recapH);
      });
      // Eclipses on the strip, with the lunar calendar as on the chart; the date label keeps clear of them.
      const eclSpan = moonOn && showNightSkyLunarCalendar ? _nsSgStripEclipses(ctx, g, year, g.activeDay) : null;
      // The selected instant on the strip (true solar time), when the strip shows the selected day.
      const tSun = L.hour + shift(today) - clock(0, today);
      if (customOn && (sunOn || moonOn) && g.activeDay === today && tSun >= 0 && tSun <= 24) {
        const x = g.xh(tSun), top = (moonDays && !moonOnly) ? g.thinY : g.laneY;
        ctx.strokeStyle = sunOn ? '#e8a020' : '#f4eab8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, g.laneY + g.recapH); ctx.stroke();
        // the selected instant's body, as on the chart, over its tick (the label keeps clear of it too)
        const bs = _nsSgStripBody(ctx, x, g.laneY + g.recapH / 2, sunOn, moonOn);
        const spans = [eclSpan, bs].filter(Boolean);
        return spans.length ? { labelAvoid: spans } : null;
      }
      return eclSpan ? { labelAvoid: [eclSpan] } : null;
    },
    afterDraw: (activeDay) => {
      if (_nsSgCursorPt) _nsSgReadout(_nsSgCursorPt);   // keep the cursor's date/time on the readout
      // Legend: under the "Thin crescent" row (its swatch and label only) the active day's crescents
      // in the observer's words, as a small table: per crescent (one, or two on the day of a new Moon
      // between sunrise and sunset) two lines in three columns - when (eve / morn), the best time to
      // look and whether it can be seen (in the zone's colour); then how high and which way the
      // Moon is then and its age (before the new Moon negative, under an hour in minutes):
      //   eve   19:05   naked eye
      //         10° W   40 h
      // Each crescent's two lines sit on a light tint of its zone's colour (a subgrid block, so the
      // columns stay aligned across crescents). "—" with no crescent that day. The tooltip says it
      // in full, with the criterion's numbers.
      if (moonOn && showNightSkyLunarCalendar && showNightSkyThinCrescent) {
        const el = document.getElementById('sgLegendCrescent');
        el.textContent = ''; el.title = '';
        if (customOn) {
          const cs = _nsSgCrescents(year).filter(c => c.d === activeDay);
          const cell = (into, text) => { const s = document.createElement('span'); s.textContent = text; into.appendChild(s); return s; };
          if (!cs.length) cell(el, '—').className = 'ns-cres-none';
          cs.forEach((c, i) => {
            const eve = c.kind === 'eve', h = Math.round(Math.abs(c.age) * 24), min = Math.round(Math.abs(c.age) * 1440);
            const ageTxt = min < 60 ? min + ' min' : h + ' h';   // under an hour in minutes
            const block = document.createElement('div'), col = NS_SG_CRESCENT_COLORS[c.zone];
            block.className = 'ns-cres-block';
            block.style.background = col + '26';                  // the zone's colour at ~15 %
            el.appendChild(block);
            const kind = cell(block, eve ? 'eve' : 'morn');
            // the marker as in the chart: the zone's dot and, with a medal, its ring
            const dot = document.createElement('i');
            dot.className = 'ns-cres-dot'; dot.style.background = col;
            if (c.medal) { dot.style.boxShadow = `0 0 0 2px ${c.medal.color}, 0 0 0 3px rgba(0,0,0,0.75)`; dot.title = c.medal.name; }
            kind.prepend(dot);
            cell(block, c.look ? _sgHM(c.look.hour) : '—');
            cell(block, NS_SG_CRESCENT_WORDS[c.zone]).style.color = col;
            cell(block, '');
            cell(block, c.look ? Math.round(c.look.el) + '° ' + azimutToDir(c.look.az) : '—');
            cell(block, (eve ? '' : '−') + ageTxt);
            el.title += (i ? '\n' : '') + (eve ? 'Evening' : 'Morning') + ', ' + ageTxt + ' ' + (eve ? 'after' : 'before') + ' the new Moon: '
              + NS_SG_CRESCENT_WORDS_FULL[c.zone]
              + (c.medal ? ` - ${c.medal.name}: the youngest crescent of this ${eve ? 'evening' : 'morning'} series the eye can see` : '')
              + (c.look ? `, best at ${_sgHM(c.look.hour)} with the Moon ${Math.round(c.look.el)}° up in the ${azimutToDir(c.look.az)}`
                        : (eve ? ' - the Moon sets before the Sun' : ' - the Moon rises after the Sun'))
              + (isFinite(c.V) ? ` (Odeh V ${c.V.toFixed(2)}, zone ${c.zone}; Moon ${c.arcv.toFixed(1)}° above the Sun, ${c.arcl.toFixed(1)}° from it, crescent ${c.W.toFixed(2)}′ wide)` : '');
          });
        }
      }
      // legend: each level's season, first to last night; in the length view its hours that day
      if (gc) NS_SG_GC_LEVELS.forEach((lv, k) => {
        const sn = gc.seasons[k], el = document.getElementById('sgLegendGc' + lv);
        const what = (_nsSgGcOnMoonless() ? 'Moonless night' : 'Astronomical night, with or without the Moon,')
          + ' with the centre of the Milky Way at least ' + lv + '° up; the value is ';
        if (sgViewMode === 'length') {
          el.textContent = _sgHM(gc.days[activeDay][k].reduce((a, iv) => a + iv[1] - iv[0], 0));
          el.parentElement.title = what + 'its length that day';
        } else {
          el.textContent = sn.first === null ? '—' : dayLabel(sn.first) + ' – ' + dayLabel(sn.last);
          el.parentElement.title = what + 'the season, first to last night';
        }
      });
      // Info panel and legend transit for the active day, at the selected clock time.
      const c = _nsSgDate(year, activeDay);
      _nightSkyUpdateStatusPanel(_skyToJulianDateUT(c.year, c.month, c.day, L.hour) - _nightSkyTzHours() / 24);
      const trEl = document.getElementById('sgLegendTransit');
      if (trEl) {
        const noon = clock(12, activeDay);   // true solar noon on the clock
        const sun = _solarSunAtJDE(_moonJDE(c.year, c.month, c.day, noon - _nightSkyTzHours() - shift(activeDay)));
        const phi = effectiveLat() * hemisphere;
        const el = Math.asin(Math.sin(phi) * Math.sin(sun.dec) + Math.cos(phi) * Math.cos(sun.dec)) * 180 / Math.PI;
        trEl.textContent = _sgHM(noon) + ' / ' + el.toFixed(1) + '°';
      }
    },
    dstShift: shift,   // for the readout and a click (_nsSgReadout, _nsSgPointAt's callers)
    redraw: () => _nsSgDraw(),
    setHover: (d) => { _nsSgHoverDay = d; },
    isActive: _nsSgActive,
  };
}
function _nsSgDraw() {
  _sgDraw(document.getElementById('sunGraphCanvas'), _nsSgSource());
}

// ── Entering / leaving the sub-mode ─────────────────────────────────────────────────────────────
// Called by Visualization (enterNightSkyVisualization, _nightSkyCommitSubmode, and on leaving,
// exitNightSkyVisualization), which already shows the date/time controls, the info panel and the
// sub-mode wheel. Here: the chart replaces the sky canvas, the Display section keeps Labels, Custom
// date, Sun and Moon (CSS: .ns-sungraph), the legend drops the sunlight and CHMI rows and gains
// Moon, and the info panel moves below the sub-mode wheel on the right (the plot starts top-left).
// The time strip with Play is the same for all three sub-modes: a running animation keeps going
// across the switch and moves the Sun/Moon markers here. The top readout keeps Day and Time: the
// date and clock time under the cursor in the plot, otherwise the selected ones (_nsSgReadout);
// Az/Alt/Dir stay empty.
function enterNightSkySunGraph() {
  _nsSgHoverDay = null;
  _nsSgCursorPt = null;
  document.getElementById('nightSkyCanvas').style.display = 'none';
  document.getElementById('nightSkyFrameThumb').style.display = 'none';
  document.getElementById('sunGraphCanvas').style.display = 'block';
  document.getElementById('sgLegendWrap').style.display = 'flex';
  document.getElementById('sgViewSwitch').style.display = 'flex';
  ['sgLegendWrap', 'nightSkyDisplaySection', 'nightSkyStatusWrap', 'nightSkyTimeWrap']
    .forEach(id => document.getElementById(id).classList.add('ns-sungraph'));
  _nightSkyClearReadout();
  _nightSkyUpdateReadout();
  _sgFitCanvas();
}
function exitNightSkySunGraph() {
  if (!document.getElementById('sgLegendWrap').classList.contains('ns-sungraph')) return;
  document.getElementById('sunGraphCanvas').style.display = 'none';
  document.getElementById('sgLegendWrap').style.display = 'none';
  document.getElementById('sgViewSwitch').style.display = 'none';
  ['sgLegendWrap', 'nightSkyDisplaySection', 'nightSkyStatusWrap', 'nightSkyTimeWrap']
    .forEach(id => document.getElementById(id).classList.remove('ns-sungraph'));
  document.getElementById('nightSkyCanvas').style.display = 'block';
  document.getElementById('nsSgDstBtn').hidden = true;
  _nsSgHoverDay = null;
}

// The plot point under the cursor: {d, hour} (day of the year, clock hour at the Time zone), or
// null outside the plot.
function _nsSgPointAt(src, clientX, clientY) {
  const cv = document.getElementById('sunGraphCanvas');
  const r = cv.getBoundingClientRect(), L = src.layout, k = cv.offsetWidth / (r.width || 1);   // (two-finger zoom: back to logical)
  const x = (clientX - r.left) * k, y = (clientY - r.top) * k;
  if (x < L.px0 || x > L.px0 + L.pw || y < L.py0 || y > L.py0 + L.ph) return null;
  return {
    d: _sgDayAtX(L, src.nDays, x),   // the column under the cursor
    hour: Math.max(0, Math.min(24 - 1 / 3600, (L.py0 + L.ph - y) / L.ph * 24)),
  };
}
// Top readout Day/Time for a plot point (minutes: one pixel is a few minutes), or the selected
// date and time when p is null. _nsSgCursorPt keeps the point under the cursor, so a redraw that
// rewrote the readout with the selected time (every animation frame, via _nightSkySyncControls)
// puts the cursor's back (afterDraw).
let _nsSgCursorPt = null;
// The DST shift of a day of the shown year (0 with DST off), from the last draw.
let _nsSgDstLastShifts = null;
function _nsSgDstShiftAt(d) {
  const sh = _nsSgDstLastShifts;
  return sh ? sh[Math.max(0, Math.min(sh.length - 1, d))] : 0;
}
function _nsSgReadout(p) {
  if (!p) { _nightSkyUpdateReadout(); return; }
  const c = _nsSgDate(_nightSkyLocalDate().year, p.d);
  const t = Math.floor(p.hour * 60);
  document.getElementById('valDay').textContent = MONTHS[c.month - 1] + ' ' + c.day + ', ' + c.year;
  if (sgViewMode === 'length') { _nightSkyTimeReadout().text.nodeValue = '—'; return; }   // rows are durations
  _nightSkyTimeReadout().text.nodeValue = String(Math.floor(t / 60)).padStart(2, '0') + ':'
    + String(t % 60).padStart(2, '0') + ' ' + _nightSkyUtcLabel(_nightSkyTzHours() + _nsSgDstShiftAt(p.d));
}

// A click in the plot sets the Night Sky date (column) and clock time (row).
(function () {
  const cv = document.getElementById('sunGraphCanvas');
  cv.addEventListener('click', (e) => {
    const src = _sgActiveSrc;
    if (!_nsSgActive() || !src || !src.layout || src.isActive !== _nsSgActive) return;
    const p = _nsSgPointAt(src, e.clientX, e.clientY);
    if (!p) return;
    // The length view's rows are durations: there the click sets the date only. The row is on the
    // chart's clock: back to the Time zone field's (DST), the day stepping over midnight.
    let d = p.d, h = sgViewMode === 'length' ? _nightSkyLocalDate().hour : p.hour - _nsSgDstShiftAt(p.d);
    if (h < 0) { h += 24; d--; } else if (h >= 24) { h -= 24; d++; }
    const N = _nsSgYearDays(_nightSkyLocalDate().year);   // kept in the chart's year
    if (d < 1) { d = 1; h = 0; } else if (d > N) { d = N; h = 24 - 1 / 3600; }
    const c = _nsSgDate(_nightSkyLocalDate().year, d);
    _nightSkySetLocal(c.year, c.month, c.day, h);
    _nightSkySyncControls();
    _nsSgReadout(p);   // the cursor is still on that point
  });
  cv.addEventListener('mousemove', (e) => {
    const src = _sgActiveSrc;
    if (!_nsSgActive() || !src || !src.layout || src.isActive !== _nsSgActive) return;
    _nsSgCursorPt = _nsSgPointAt(src, e.clientX, e.clientY);
    _nsSgReadout(_nsSgCursorPt);
  });
  cv.addEventListener('mouseleave', () => { if (_nsSgActive()) { _nsSgCursorPt = null; _nsSgReadout(null); } });
  const container = document.getElementById('canvasContainer');
  if (container && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(function ro() { if (window._rszDefer && _rszDefer(ro)) return; if (_nsSgActive()) { _sgFitCanvas(); _nsSgDraw(); } }).observe(container);
    // Collapsing/expanding the time strip changes the room it takes.
    new ResizeObserver(() => { if (_nsSgActive()) _nsSgDraw(); }).observe(document.getElementById('nightSkyTimeWrap'));
  }
})();
document.getElementById('chkNightSkyCustomDate').addEventListener('change', () => { if (_nsSgActive()) _nsSgDraw(); });
// "Lunar calendar" switch under Moon (Sun Graph only, shown while Moon is on - the same sub-option
// pattern as Moon's path in Sky Map / Planetarium), with "Thin crescent" under it while it is on.
let showNightSkyThinCrescent = true;
function _nsSgUpdateLunarCalSubrow() {
  const moonOn = document.getElementById('chkNightSkyMoon').checked;
  const cal = moonOn && showNightSkyLunarCalendar;
  document.getElementById('nightSkyLunarCalSubrow').style.display = moonOn ? '' : 'none';
  document.getElementById('nightSkyThinCrescentSubrow').style.display = cal ? '' : 'none';
  document.getElementById('nightSkyEclipseCalRow').style.display = cal ? '' : 'none';
  document.getElementById('nightSkyMoonlessSubrow').style.display = moonOn ? '' : 'none';
  document.body.classList.toggle('ns-moonless', moonOn && showNightSkyMoonless);   // legend row
  document.body.classList.toggle('ns-gc', showNightSkyGalCenter);                   // legend rows
  document.body.classList.toggle('ns-crescent', cal && showNightSkyThinCrescent);   // thin crescent legend row
}
_nsSgUpdateLunarCalSubrow();
document.getElementById('chkNightSkyMoon').addEventListener('change', _nsSgUpdateLunarCalSubrow);
document.getElementById('btnNightSkyLunarCal').addEventListener('click', () => {
  showNightSkyLunarCalendar = !showNightSkyLunarCalendar;
  const btn = document.getElementById('btnNightSkyLunarCal');
  btn.classList.toggle('on', showNightSkyLunarCalendar);
  btn.setAttribute('aria-checked', String(showNightSkyLunarCalendar));
  _nsSgUpdateLunarCalSubrow();
  if (_nsSgActive()) _nsSgDraw();
});
// "Moonless night" switch under Moon (Sun Graph, both views, and the day strip): violet areas.
document.getElementById('btnNightSkyMoonless').addEventListener('click', () => {
  showNightSkyMoonless = !showNightSkyMoonless;
  const btn = document.getElementById('btnNightSkyMoonless');
  btn.classList.toggle('on', showNightSkyMoonless);
  btn.setAttribute('aria-checked', String(showNightSkyMoonless));
  _nsSgUpdateLunarCalSubrow();
  if (_nsSgActive()) _nsSgDraw();
});
// "Thin crescent" switch under Lunar calendar: Odeh's marks round each new Moon and their legend.
document.getElementById('btnNightSkyThinCrescent').addEventListener('click', () => {
  showNightSkyThinCrescent = !showNightSkyThinCrescent;
  const btn = document.getElementById('btnNightSkyThinCrescent');
  btn.classList.toggle('on', showNightSkyThinCrescent);
  btn.setAttribute('aria-checked', String(showNightSkyThinCrescent));
  _nsSgUpdateLunarCalSubrow();
  if (_nsSgActive()) _nsSgDraw();
});
// "Galactic center" checkbox, its own Display item (Sun Graph, both views, and the day strip): the
// hours of astronomical night (with Moonless night shown, of Moonless night) with the centre of the
// Milky Way at least 0°, 5° and 10° up.
document.getElementById('chkNightSkyGalCenter').addEventListener('change', (e) => {
  showNightSkyGalCenter = e.target.checked;
  _nsSgUpdateLunarCalSubrow();
  if (_nsSgActive()) _nsSgDraw();
});
document.getElementById('btnNightSkyEclipseCal').addEventListener('click', () => {
  nightSkySolarEclipseAtMax = !nightSkySolarEclipseAtMax;
  const btn = document.getElementById('btnNightSkyEclipseCal');
  btn.classList.toggle('at-max', nightSkySolarEclipseAtMax);
  btn.textContent = nightSkySolarEclipseAtMax ? 'NEW MOON' : 'ECLIPSE MAX';
  btn.title = nightSkySolarEclipseAtMax
    ? 'Place each solar eclipse of the lunar calendar at the new Moon again'
    : 'Place each solar eclipse of the lunar calendar at its maximum phase seen from this place with the Sun above the horizon, instead of at the new Moon';
  if (_nsSgActive()) _nsSgDraw();
});
