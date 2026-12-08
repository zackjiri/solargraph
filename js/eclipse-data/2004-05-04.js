// ─── Eclipse data: 2004-05-04 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2004May04T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2004-05-04',
  kind: 'lunar',
  label: '2004 Total Lunar Eclipse',
  type: 'total',
  year: 2004, dayMonth: 5, dayDay: 4,
  t0UtcHours: 20 + 30 / 60 + 12.6 / 3600,   // greatest eclipse 20:30:12.6 UT (20:31:17.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '17:52:20', u1: '18:48:38', u2: '19:52:29', u3: '21:07:57', u4: '22:11:50', p4: '23:08:03' },
  penRadiusDeg: 1.2882, umbRadiusDeg: 0.7596, axisDeg: 0.3167,
  gamma: -0.3132,
  penMag: 2.2627, umbMag: 1.3035,
  saros: 131, sarosMember: '33 of 72',
  moon: { ra: '14h48m25.1s', dec: '-16°32\'22.7"', sdDeg: (16 + 32.0 / 60) / 60, hpDeg: 1 + (0 + 40.8 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 17, hemisphere: -1, lon: 51, lonHemisphere: 1 },
});
