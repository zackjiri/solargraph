// ─── Eclipse data: 2003-05-16 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2003May16T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2003-05-16',
  kind: 'lunar',
  label: '2003 Total Lunar Eclipse',
  type: 'total',
  year: 2003, dayMonth: 5, dayDay: 16,
  t0UtcHours: 3 + 40 / 60 + 8.7 / 3600,   // greatest eclipse 03:40:08.7 UT (03:41:13.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '01:06:53', u1: '02:03:11', u2: '03:14:26', u3: '04:05:51', u4: '05:17:05', p4: '06:13:24' },
  penRadiusDeg: 1.298, umbRadiusDeg: 0.7707, axisDeg: 0.4212,
  gamma: 0.4123,
  penMag: 2.0747, umbMag: 1.1276,
  saros: 121, sarosMember: '55 of 84',
  moon: { ra: '15h30m43.0s', dec: '-18°35\'31.7"', sdDeg: (16 + 42.2 / 60) / 60, hpDeg: 1 + (1 + 18.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 19, hemisphere: -1, lon: 56, lonHemisphere: -1 },
});
