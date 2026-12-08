// ─── Eclipse data: 2009-07-07 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2009Jul07N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2009-07-07',
  kind: 'lunar',
  label: '2009 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2009, dayMonth: 7, dayDay: 7,
  t0UtcHours: 9 + 38 / 60 + 36.2 / 3600,   // greatest eclipse 09:38:36.2 UT (09:39:43.0 TD)
  deltaTSec: 66.0,
  contactsUt: { p1: '08:37:51', p4: '10:39:20' },
  penRadiusDeg: 1.1734, umbRadiusDeg: 0.649, axisDeg: 1.342,
  gamma: -1.4915,
  penMag: 0.1562, umbMag: -0.9133,
  saros: 110, sarosMember: '71 of 72',
  moon: { ra: '19h08m08.0s', dec: '-23°51\'38.1"', sdDeg: (14 + 42.6 / 60) / 60, hpDeg: 0 + (53 + 59.3 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 24, hemisphere: -1, lon: 143, lonHemisphere: -1 },
});
