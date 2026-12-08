// ─── Eclipse data: 2002-05-26 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2002May26N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2002-05-26',
  kind: 'lunar',
  label: '2002 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2002, dayMonth: 5, dayDay: 26,
  t0UtcHours: 12 + 3 / 60 + 21.6 / 3600,   // greatest eclipse 12:03:21.6 UT (12:04:26.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '10:15:00', p4: '13:51:34' },
  penRadiusDeg: 1.2628, umbRadiusDeg: 0.7365, axisDeg: 1.1609,
  gamma: 1.1758,
  penMag: 0.6893, umbMag: -0.2888,
  saros: 111, sarosMember: '66 of 71',
  moon: { ra: '16h13m52.1s', dec: '-20°01\'35.6"', sdDeg: (16 + 8.5 / 60) / 60, hpDeg: 0 + (59 + 14.5 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 20, hemisphere: -1, lon: 179, lonHemisphere: 1 },
});
