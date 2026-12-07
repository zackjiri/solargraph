// ─── Eclipse data: 2013-04-25 partial lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Partial Lunar Eclipse of 2013 Apr 25"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2013Apr25P.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 20:08:37.5 TD = 20:07:29.4 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2013-04-25',
  kind: 'lunar',
  label: '2013 Partial Lunar Eclipse',
  type: 'partial',
  year: 2013, dayMonth: 4, dayDay: 25,
  t0UtcHours: 20 + 7 / 60 + 29.4 / 3600,
  deltaTSec: 68,
  contactsUt: { p1: '18:03:41', u1: '19:54:04', u4: '20:21:04', p4: '22:11:23' },
  penRadiusDeg: 1.2778, umbRadiusDeg: 0.748, axisDeg: 1.0125,
  gamma: -1.0121,
  penMag: 0.9866, umbMag: 0.0148,
  saros: 112, sarosMember: '65 of 72',
  moon: { ra: '14h12m51.4s', dec: '-14°25\'34.2"', sdDeg: (16 + 21.4 / 60) / 60, hpDeg: 1 + (0 + 1.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 14S 57E)
  greatestEclipse: { lat: 14, hemisphere: -1, lon: 57, lonHemisphere: 1 },
});
