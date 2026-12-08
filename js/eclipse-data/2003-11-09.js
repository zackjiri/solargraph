// ─── Eclipse data: 2003-11-09 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2003Nov09T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2003-11-09',
  kind: 'lunar',
  label: '2003 Total Lunar Eclipse',
  type: 'total',
  year: 2003, dayMonth: 11, dayDay: 9,
  t0UtcHours: 1 + 18 / 60 + 33.5 / 3600,   // greatest eclipse 01:18:33.5 UT (01:19:38.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '22:16:59', u1: '23:32:50', u2: '01:07:34', u3: '01:29:32', u4: '03:04:15', p4: '04:20:08' },
  penRadiusDeg: 1.1816, umbRadiusDeg: 0.6434, axisDeg: 0.3891,
  gamma: -0.4319,
  penMag: 2.1139, umbMag: 1.0178,
  saros: 126, sarosMember: '45 of 72',
  moon: { ra: '02h55m37.1s', dec: '+16°19\'48.8"', sdDeg: (14 + 43.8 / 60) / 60, hpDeg: 0 + (54 + 3.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 16, hemisphere: 1, lon: 24, lonHemisphere: -1 },
});
