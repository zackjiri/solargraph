// ─── Eclipse data: 2010-12-21 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2010Dec21T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2010-12-21',
  kind: 'lunar',
  label: '2010 Total Lunar Eclipse',
  type: 'total',
  year: 2010, dayMonth: 12, dayDay: 21,
  t0UtcHours: 8 + 16 / 60 + 57.1 / 3600,   // greatest eclipse 08:16:57.1 UT (08:18:04.0 TD)
  deltaTSec: 67.0,
  contactsUt: { p1: '05:29:21', u1: '06:32:38', u2: '07:40:48', u3: '08:53:09', u4: '10:01:19', p4: '11:04:28' },
  penRadiusDeg: 1.2538, umbRadiusDeg: 0.7118, axisDeg: 0.3119,
  gamma: 0.3214,
  penMag: 2.2807, umbMag: 1.2561,
  saros: 125, sarosMember: '48 of 72',
  moon: { ra: '05h57m17.3s', dec: '+23°44\'47.8"', sdDeg: (15 + 52.1 / 60) / 60, hpDeg: 0 + (58 + 14.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 24, hemisphere: 1, lon: 125, lonHemisphere: -1 },
});
