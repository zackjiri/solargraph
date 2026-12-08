// ─── Eclipse data: 2009-02-09 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2009Feb09N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2009-02-09',
  kind: 'lunar',
  label: '2009 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2009, dayMonth: 2, dayDay: 9,
  t0UtcHours: 14 + 38 / 60 + 15.8 / 3600,   // greatest eclipse 14:38:15.8 UT (14:39:22.0 TD)
  deltaTSec: 66.0,
  contactsUt: { p1: '12:38:50', p4: '16:37:39' },
  penRadiusDeg: 1.2866, umbRadiusDeg: 0.7463, axisDeg: 1.0681,
  gamma: -1.0640,
  penMag: 0.8994, umbMag: -0.0882,
  saros: 143, sarosMember: '18 of 73',
  moon: { ra: '09h31m42.1s', dec: '+13°31\'37.2"', sdDeg: (16 + 24.8 / 60) / 60, hpDeg: 1 + (0 + 14.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 14, hemisphere: 1, lon: 144, lonHemisphere: 1 },
});
