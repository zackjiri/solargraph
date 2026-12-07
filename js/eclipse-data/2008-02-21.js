// ─── Eclipse data: 2008-02-21 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2008 Feb 21"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2008Feb21T.pdf. Fields as in 2025-09-07.js; the contact
// times are UT and may fall on the next UT day (render-eclipse-lunar.js reads them relative to
// greatest eclipse, 03:27:08.8 TD = 03:26:02.9 UT).
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2008-02-21',
  kind: 'lunar',
  label: '2008 Total Lunar Eclipse',
  type: 'total',
  year: 2008, dayMonth: 2, dayDay: 21,
  t0UtcHours: 3 + 26 / 60 + 2.9 / 3600,
  deltaTSec: 66,
  contactsUt: { p1: '00:36:37', u1: '01:43:18', u2: '03:01:09', u3: '03:50:54', u4: '05:08:45', p4: '06:15:35' },
  penRadiusDeg: 1.2339, umbRadiusDeg: 0.6948, axisDeg: 0.3802,
  gamma: -0.3992,
  penMag: 2.1451, umbMag: 1.1062,
  saros: 133, sarosMember: '26 of 71',
  moon: { ra: '10h14m48.5s', dec: '+10°28\'07.7"', sdDeg: (15 + 34.2 / 60) / 60, hpDeg: 0 + (57 + 8.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse, NASA's catalog (LEcat5/LE2001-2100.html: 10N 48W)
  greatestEclipse: { lat: 10, hemisphere: 1, lon: 48, lonHemisphere: -1 },
});
