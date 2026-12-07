// ─── Eclipse data: 2023-10-28 partial lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Partial Lunar Eclipse of 2023 Oct 28"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2023Oct28P.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 20:15:17.6 TD = 20:14:03.9 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2023-10-28',
  kind: 'lunar',
  label: '2023 Partial Lunar Eclipse',
  type: 'partial',
  year: 2023, dayMonth: 10, dayDay: 28,
  t0UtcHours: 20 + 14 / 60 + 3.9 / 3600,
  deltaTSec: 74,
  contactsUt: { p1: '18:01:47', u1: '19:35:18', u4: '20:52:39', p4: '22:26:20' },
  penRadiusDeg: 1.2692, umbRadiusDeg: 0.7326, axisDeg: 0.9363,
  gamma: 0.9471,
  penMag: 1.1181, umbMag: 0.122,
  saros: 146, sarosMember: '11 of 72',
  moon: { ra: '02h09m47.6s', dec: '+14°05\'01.8"', sdDeg: (16 + 9.7 / 60) / 60, hpDeg: 0 + (59 + 18.9 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 14N 52E)
  greatestEclipse: { lat: 14, hemisphere: 1, lon: 52, lonHemisphere: 1 },
});
