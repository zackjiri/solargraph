// ─── Eclipse data: 2026-08-28 partial lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Partial Lunar Eclipse of 2026 Aug 28"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2026Aug28P.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 04:14:04.4 TD = 04:12:49.0 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2026-08-28',
  kind: 'lunar',
  label: '2026 Partial Lunar Eclipse',
  type: 'partial',
  year: 2026, dayMonth: 8, dayDay: 28,
  t0UtcHours: 4 + 12 / 60 + 49.0 / 3600,
  deltaTSec: 75,
  contactsUt: { p1: '01:23:55', u1: '02:33:48', u4: '05:51:55', p4: '07:01:41' },
  penRadiusDeg: 1.2117, umbRadiusDeg: 0.684, axisDeg: 0.4647,
  gamma: 0.4964,
  penMag: 1.9645, umbMag: 0.9299,
  saros: 138, sarosMember: '30 of 83',
  moon: { ra: '22h26m06.3s', dec: '-09°18\'03.5"', sdDeg: (15 + 18.2 / 60) / 60, hpDeg: 0 + (56 + 9.9 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 9S 63W)
  greatestEclipse: { lat: 9, hemisphere: -1, lon: 63, lonHemisphere: -1 },
});
