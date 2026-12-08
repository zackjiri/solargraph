// ─── Eclipse data: 2025-03-14 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2025Mar14T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2025-03-14',
  kind: 'lunar',
  label: '2025 Total Lunar Eclipse',
  type: 'total',
  year: 2025, dayMonth: 3, dayDay: 14,
  t0UtcHours: 6 + 58 / 60 + 41.7 / 3600,   // greatest eclipse 06:58:41.7 UT (06:59:56.0 TD)
  deltaTSec: 75.0,
  contactsUt: { p1: '03:57:24', u1: '05:09:33', u2: '06:25:59', u3: '07:31:23', u4: '08:47:48', p4: '10:00:01' },
  penRadiusDeg: 1.1899, umbRadiusDeg: 0.6537, axisDeg: 0.3171,
  gamma: 0.3484,
  penMag: 2.2595, umbMag: 1.1784,
  saros: 123, sarosMember: '53 of 73',
  moon: { ra: '11h38m23.0s', dec: '+02°40\'54.6"', sdDeg: (14 + 52.8 / 60) / 60, hpDeg: 0 + (54 + 36.8 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 3, hemisphere: 1, lon: 102, lonHemisphere: -1 },
});
