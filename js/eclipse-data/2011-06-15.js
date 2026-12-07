// ─── Eclipse data: 2011-06-15 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2011 Jun 15"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2011Jun15T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 20:13:43.5 TD = 20:12:36.2 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2011-06-15',
  kind: 'lunar',
  label: '2011 Total Lunar Eclipse',
  type: 'total',
  year: 2011, dayMonth: 6, dayDay: 15,
  t0UtcHours: 20 + 12 / 60 + 36.2 / 3600,
  deltaTSec: 67,
  contactsUt: { p1: '17:24:37', u1: '18:22:57', u2: '19:22:29', u3: '21:02:42', u4: '22:02:14', p4: '23:00:41' },
  penRadiusDeg: 1.2504, umbRadiusDeg: 0.7256, axisDeg: 0.0875,
  gamma: 0.0897,
  penMag: 2.6868, umbMag: 1.6999,
  saros: 130, sarosMember: '34 of 72',
  moon: { ra: '17h35m32.3s', dec: '-23°13\'51.6"', sdDeg: (15 + 57.2 / 60) / 60, hpDeg: 0 + (58 + 33.0 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 23S 57E)
  greatestEclipse: { lat: 23, hemisphere: -1, lon: 57, lonHemisphere: 1 },
});
