// ─── Eclipse data: 2017-08-07 partial lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Partial Lunar Eclipse of 2017 Aug 07"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2017Aug07P.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 18:21:38.0 TD = 18:20:27.7 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2017-08-07',
  kind: 'lunar',
  label: '2017 Partial Lunar Eclipse',
  type: 'partial',
  year: 2017, dayMonth: 8, dayDay: 7,
  t0UtcHours: 18 + 20 / 60 + 27.7 / 3600,
  deltaTSec: 70,
  contactsUt: { p1: '15:50:02', u1: '17:22:55', u4: '19:18:10', p4: '20:50:56' },
  penRadiusDeg: 1.2003, umbRadiusDeg: 0.6745, axisDeg: 0.8024,
  gamma: 0.8668,
  penMag: 1.2886, umbMag: 0.2464,
  saros: 119, sarosMember: '62 of 83',
  moon: { ra: '21h10m53.1s', dec: '-15°25\'17.1"', sdDeg: (15 + 8.1 / 60) / 60, hpDeg: 0 + (55 + 32.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 15S 86E)
  greatestEclipse: { lat: 15, hemisphere: -1, lon: 86, lonHemisphere: 1 },
});
