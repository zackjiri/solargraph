// ─── Eclipse data: 2002-06-24 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2002Jun24N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2002-06-24',
  kind: 'lunar',
  label: '2002 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2002, dayMonth: 6, dayDay: 24,
  t0UtcHours: 21 + 27 / 60 + 8.9 / 3600,   // greatest eclipse 21:27:08.9 UT (21:28:13.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '20:22:28', p4: '22:31:33' },
  penRadiusDeg: 1.2349, umbRadiusDeg: 0.7104, axisDeg: 1.387,
  gamma: -1.4439,
  penMag: 0.2095, umbMag: -0.7925,
  saros: 149, sarosMember: '2 of 72',
  moon: { ra: '18h13m25.9s', dec: '-24°47\'04.8"', sdDeg: (15 + 42.3 / 60) / 60, hpDeg: 0 + (57 + 38.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 25, hemisphere: -1, lon: 39, lonHemisphere: 1 },
});
