// ─── Eclipse data: 2019-07-16 partial lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Partial Lunar Eclipse of 2019 Jul 16"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2019Jul16P.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 21:31:54.8 TD = 21:30:43.5 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2019-07-16',
  kind: 'lunar',
  label: '2019 Partial Lunar Eclipse',
  type: 'partial',
  year: 2019, dayMonth: 7, dayDay: 16,
  t0UtcHours: 21 + 30 / 60 + 43.5 / 3600,
  deltaTSec: 71,
  contactsUt: { p1: '18:43:53', u1: '20:01:43', u4: '22:59:39', p4: '00:17:36' },
  penRadiusDeg: 1.19, umbRadiusDeg: 0.6655, axisDeg: 0.589,
  gamma: -0.643,
  penMag: 1.7037, umbMag: 0.6531,
  saros: 139, sarosMember: '22 of 81',
  moon: { ra: '19h44m00.3s', dec: '-21°52\'53.0"', sdDeg: (14 + 58.7 / 60) / 60, hpDeg: 0 + (54 + 58.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 22S 39E)
  greatestEclipse: { lat: 22, hemisphere: -1, lon: 39, lonHemisphere: 1 },
});
