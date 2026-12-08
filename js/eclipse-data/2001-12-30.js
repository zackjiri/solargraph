// ─── Eclipse data: 2001-12-30 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2001Dec30N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2001-12-30',
  kind: 'lunar',
  label: '2001 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2001, dayMonth: 12, dayDay: 30,
  t0UtcHours: 10 + 29 / 60 + 18.1 / 3600,   // greatest eclipse 10:29:18.1 UT (10:30:22.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '08:27:35', p4: '12:31:07' },
  penRadiusDeg: 1.2696, umbRadiusDeg: 0.7274, axisDeg: 1.0582,
  gamma: 1.0731,
  penMag: 0.8933, umbMag: -0.1155,
  saros: 144, sarosMember: '15 of 71',
  moon: { ra: '06h38m07.7s', dec: '+24°12\'18.7"', sdDeg: (16 + 7.4 / 60) / 60, hpDeg: 0 + (59 + 10.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 24, hemisphere: 1, lon: 157, lonHemisphere: -1 },
});
