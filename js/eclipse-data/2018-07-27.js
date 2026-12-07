// ─── Eclipse data: 2018-07-27 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2018 Jul 27"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2018Jul27T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 20:22:54.3 TD = 20:21:43.5 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2018-07-27',
  kind: 'lunar',
  label: '2018 Total Lunar Eclipse',
  type: 'total',
  year: 2018, dayMonth: 7, dayDay: 27,
  t0UtcHours: 20 + 21 / 60 + 43.5 / 3600,
  deltaTSec: 71,
  contactsUt: { p1: '17:14:49', u1: '18:24:27', u2: '19:30:15', u3: '21:13:12', u4: '22:19:00', p4: '23:28:37' },
  penRadiusDeg: 1.1738, umbRadiusDeg: 0.6488, axisDeg: 0.1051,
  gamma: 0.1168,
  penMag: 2.6792, umbMag: 1.6087,
  saros: 129, sarosMember: '38 of 71',
  moon: { ra: '20h28m18.2s', dec: '-18°58\'10.6"', sdDeg: (14 + 42.7 / 60) / 60, hpDeg: 0 + (53 + 59.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 19S 56E)
  greatestEclipse: { lat: 19, hemisphere: -1, lon: 56, lonHemisphere: 1 },
});
