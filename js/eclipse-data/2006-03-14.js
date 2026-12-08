// ─── Eclipse data: 2006-03-14 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2006Mar14N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2006-03-14',
  kind: 'lunar',
  label: '2006 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2006, dayMonth: 3, dayDay: 14,
  t0UtcHours: 23 + 47 / 60 + 29.1 / 3600,   // greatest eclipse 23:47:29.1 UT (23:48:34.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '21:23:45', p4: '02:11:12' },
  penRadiusDeg: 1.1819, umbRadiusDeg: 0.6457, axisDeg: 0.9212,
  gamma: 1.0210,
  penMag: 1.0300, umbMag: -0.0604,
  saros: 113, sarosMember: '63 of 71',
  moon: { ra: '11h40m41.4s', dec: '+03°05\'18.1"', sdDeg: (14 + 45.1 / 60) / 60, hpDeg: 0 + (54 + 8.3 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 3, hemisphere: 1, lon: 6, lonHemisphere: 1 },
});
