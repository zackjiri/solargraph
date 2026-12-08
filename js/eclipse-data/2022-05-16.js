// ─── Eclipse data: 2022-05-16 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2022May16T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2022-05-16',
  kind: 'lunar',
  label: '2022 Total Lunar Eclipse',
  type: 'total',
  year: 2022, dayMonth: 5, dayDay: 16,
  t0UtcHours: 4 + 11 / 60 + 28.8 / 3600,   // greatest eclipse 04:11:28.8 UT (04:12:42.0 TD)
  deltaTSec: 73.0,
  contactsUt: { p1: '01:32:07', u1: '02:27:53', u2: '03:29:03', u3: '04:53:56', u4: '05:55:07', p4: '06:50:48' },
  penRadiusDeg: 1.2854, umbRadiusDeg: 0.758, axisDeg: 0.2555,
  gamma: -0.2532,
  penMag: 2.3726, umbMag: 1.4137,
  saros: 131, sarosMember: '34 of 72',
  moon: { ra: '15h31m27.8s', dec: '-19°19\'40.4"', sdDeg: (16 + 29.9 / 60) / 60, hpDeg: 1 + (0 + 33.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 19, hemisphere: -1, lon: 64, lonHemisphere: -1 },
});
