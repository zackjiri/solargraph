// ─── Eclipse data: 2015-09-28 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2015 Sep 28"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2015Sep28T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 02:48:16.8 TD = 02:47:07.5 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2015-09-28',
  kind: 'lunar',
  label: '2015 Total Lunar Eclipse',
  type: 'total',
  year: 2015, dayMonth: 9, dayDay: 28,
  t0UtcHours: 2 + 47 / 60 + 7.5 / 3600,
  deltaTSec: 69,
  contactsUt: { p1: '00:11:47', u1: '01:07:11', u2: '02:11:10', u3: '03:23:05', u4: '04:27:03', p4: '05:22:27' },
  penRadiusDeg: 1.3027, umbRadiusDeg: 0.7707, axisDeg: 0.3375,
  gamma: -0.3296,
  penMag: 2.2296, umbMag: 1.2764,
  saros: 137, sarosMember: '28 of 81',
  moon: { ra: '00h17m33.6s', dec: '+01°32\'03.7"', sdDeg: (16 + 44.5 / 60) / 60, hpDeg: 1 + (1 + 26.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 2N 44W)
  greatestEclipse: { lat: 2, hemisphere: 1, lon: 44, lonHemisphere: -1 },
});
