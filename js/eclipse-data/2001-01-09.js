// ─── Eclipse data: 2001-01-09 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2001Jan09T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2001-01-09',
  kind: 'lunar',
  label: '2001 Total Lunar Eclipse',
  type: 'total',
  year: 2001, dayMonth: 1, dayDay: 9,
  t0UtcHours: 20 + 20 / 60 + 35.4 / 3600,   // greatest eclipse 20:20:35.4 UT (20:21:40.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '17:45:04', u1: '18:42:27', u2: '19:50:05', u3: '20:51:07', u4: '21:58:45', p4: '22:56:06' },
  penRadiusDeg: 1.3063, umbRadiusDeg: 0.7642, axisDeg: 0.3803,
  gamma: 0.3720,
  penMag: 2.1618, umbMag: 1.1889,
  saros: 134, sarosMember: '26 of 73',
  moon: { ra: '07h25m08.0s', dec: '+22°22\'46.0"', sdDeg: (16 + 43.0 / 60) / 60, hpDeg: 1 + (1 + 21.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 22, hemisphere: 1, lon: 57, lonHemisphere: 1 },
});
