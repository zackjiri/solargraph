// ─── Eclipse data: 2024-03-25 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2024Mar25N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2024-03-25',
  kind: 'lunar',
  label: '2024 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2024, dayMonth: 3, dayDay: 25,
  t0UtcHours: 7 + 12 / 60 + 45.2 / 3600,   // greatest eclipse 07:12:45.2 UT (07:13:59.0 TD)
  deltaTSec: 74.0,
  contactsUt: { p1: '04:53:11', p4: '09:32:18' },
  penRadiusDeg: 1.1803, umbRadiusDeg: 0.6457, axisDeg: 0.9564,
  gamma: 1.0609,
  penMag: 0.9557, umbMag: -0.1325,
  saros: 113, sarosMember: '64 of 71',
  moon: { ra: '12h20m41.3s', dec: '-01°12\'05.4"', sdDeg: (14 + 44.3 / 60) / 60, hpDeg: 0 + (54 + 5.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 1, hemisphere: -1, lon: 106, lonHemisphere: -1 },
});
