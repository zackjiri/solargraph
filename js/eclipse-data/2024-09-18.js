// ─── Eclipse data: 2024-09-18 partial lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Partial Lunar Eclipse of 2024 Sep 18"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2024Sep18P.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 02:45:24.7 TD = 02:44:10.5 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2024-09-18',
  kind: 'lunar',
  label: '2024 Partial Lunar Eclipse',
  type: 'partial',
  year: 2024, dayMonth: 9, dayDay: 18,
  t0UtcHours: 2 + 44 / 60 + 10.5 / 3600,
  deltaTSec: 74,
  contactsUt: { p1: '00:41:02', u1: '02:12:48', u4: '03:15:35', p4: '04:47:18' },
  penRadiusDeg: 1.3003, umbRadiusDeg: 0.7697, axisDeg: 1.001,
  gamma: -0.9792,
  penMag: 1.0372, umbMag: 0.0848,
  saros: 118, sarosMember: '52 of 74',
  moon: { ra: '23h46m06.0s', dec: '-02°35\'26.8"', sdDeg: (16 + 42.8 / 60) / 60, hpDeg: 1 + (1 + 20.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 3S 42W)
  greatestEclipse: { lat: 3, hemisphere: -1, lon: 42, lonHemisphere: -1 },
});
