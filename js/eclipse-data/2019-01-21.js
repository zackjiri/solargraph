// ─── Eclipse data: 2019-01-21 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2019 Jan 21"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2019Jan21T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 05:13:27.1 TD = 05:12:16.0 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2019-01-21',
  kind: 'lunar',
  label: '2019 Total Lunar Eclipse',
  type: 'total',
  year: 2019, dayMonth: 1, dayDay: 21,
  t0UtcHours: 5 + 12 / 60 + 16.0 / 3600,
  deltaTSec: 71,
  contactsUt: { p1: '02:36:30', u1: '03:33:54', u2: '04:41:17', u3: '05:43:16', u4: '06:50:39', p4: '07:48:00' },
  penRadiusDeg: 1.3052, umbRadiusDeg: 0.7634, axisDeg: 0.3763,
  gamma: 0.3684,
  penMag: 2.1684, umbMag: 1.1953,
  saros: 134, sarosMember: '27 of 73',
  moon: { ra: '08h12m28.7s', dec: '+20°20\'13.1"', sdDeg: (16 + 42.1 / 60) / 60, hpDeg: 1 + (1 + 17.9 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 20N 75W)
  greatestEclipse: { lat: 20, hemisphere: 1, lon: 75, lonHemisphere: -1 },
});
