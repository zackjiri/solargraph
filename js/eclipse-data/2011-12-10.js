// ─── Eclipse data: 2011-12-10 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2011 Dec 10"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2011Dec10T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 14:32:56.5 TD = 14:31:49.0 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2011-12-10',
  kind: 'lunar',
  label: '2011 Total Lunar Eclipse',
  type: 'total',
  year: 2011, dayMonth: 12, dayDay: 10,
  t0UtcHours: 14 + 31 / 60 + 49.0 / 3600,
  deltaTSec: 68,
  contactsUt: { p1: '11:33:36', u1: '12:45:43', u2: '14:06:16', u3: '14:57:24', u4: '16:17:58', p4: '17:29:57' },
  penRadiusDeg: 1.2023, umbRadiusDeg: 0.6609, axisDeg: 0.3571,
  gamma: -0.3882,
  penMag: 2.186, umbMag: 1.1061,
  saros: 135, sarosMember: '23 of 71',
  moon: { ra: '05h08m33.9s', dec: '+22°33\'13.3"', sdDeg: (15 + 2.4 / 60) / 60, hpDeg: 0 + (55 + 11.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 23N 140E)
  greatestEclipse: { lat: 23, hemisphere: 1, lon: 140, lonHemisphere: 1 },
});
