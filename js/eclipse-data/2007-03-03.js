// ─── Eclipse data: 2007-03-03 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2007Mar03T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2007-03-03',
  kind: 'lunar',
  label: '2007 Total Lunar Eclipse',
  type: 'total',
  year: 2007, dayMonth: 3, dayDay: 3,
  t0UtcHours: 23 + 20 / 60 + 53.2 / 3600,   // greatest eclipse 23:20:53.2 UT (23:21:59.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '20:18:11', u1: '21:30:20', u2: '22:44:12', u3: '23:57:33', u4: '01:11:24', p4: '02:23:37' },
  penRadiusDeg: 1.1891, umbRadiusDeg: 0.6513, axisDeg: 0.2884,
  gamma: 0.3175,
  penMag: 2.3188, umbMag: 1.2328,
  saros: 123, sarosMember: '52 of 73',
  moon: { ra: '10h57m52.2s', dec: '+06°56\'00.7"', sdDeg: (14 + 51.3 / 60) / 60, hpDeg: 0 + (54 + 31.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 7, hemisphere: 1, lon: 13, lonHemisphere: 1 },
});
