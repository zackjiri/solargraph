// ─── Eclipse data: 2023-05-05 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2023May05N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2023-05-05',
  kind: 'lunar',
  label: '2023 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2023, dayMonth: 5, dayDay: 5,
  t0UtcHours: 17 + 22 / 60 + 51.7 / 3600,   // greatest eclipse 17:22:51.7 UT (17:24:05.0 TD)
  deltaTSec: 73.0,
  contactsUt: { p1: '15:14:10', p4: '19:31:41' },
  penRadiusDeg: 1.2375, umbRadiusDeg: 0.7089, axisDeg: 0.9947,
  gamma: -1.0349,
  penMag: 0.9636, umbMag: -0.0457,
  saros: 141, sarosMember: '24 of 73',
  moon: { ra: '14h48m23.5s', dec: '-17°14\'31.9"', sdDeg: (15 + 42.8 / 60) / 60, hpDeg: 0 + (57 + 40.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 17, hemisphere: -1, lon: 98, lonHemisphere: 1 },
});
