// ─── Eclipse data: 2028-12-31 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2028 Dec 31"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2028Dec31T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 16:53:15.1 TD = 16:51:58.2 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2028-12-31',
  kind: 'lunar',
  label: '2028 Total Lunar Eclipse',
  type: 'total',
  year: 2028, dayMonth: 12, dayDay: 31,
  t0UtcHours: 16 + 51 / 60 + 58.2 / 3600,
  deltaTSec: 77,
  contactsUt: { p1: '14:03:49', u1: '15:07:35', u2: '16:16:19', u3: '17:27:40', u4: '18:36:24', p4: '19:40:02' },
  penRadiusDeg: 1.2511, umbRadiusDeg: 0.7089, axisDeg: 0.3153,
  gamma: 0.3258,
  penMag: 2.2742, umbMag: 1.2463,
  saros: 125, sarosMember: '49 of 72',
  moon: { ra: '06h46m08.4s', dec: '+23°19\'37.5"', sdDeg: (15 + 49.4 / 60) / 60, hpDeg: 0 + (58 + 4.3 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 23N 108E)
  greatestEclipse: { lat: 23, hemisphere: 1, lon: 108, lonHemisphere: 1 },
});
