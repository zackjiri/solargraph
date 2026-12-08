// ─── Eclipse data: 2016-03-23 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2016Mar23N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2016-03-23',
  kind: 'lunar',
  label: '2016 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2016, dayMonth: 3, dayDay: 23,
  t0UtcHours: 11 + 47 / 60 + 11.8 / 3600,   // greatest eclipse 11:47:11.8 UT (11:48:21.0 TD)
  deltaTSec: 70.0,
  contactsUt: { p1: '09:39:29', p4: '13:54:50' },
  penRadiusDeg: 1.1821, umbRadiusDeg: 0.6473, axisDeg: 1.0469,
  gamma: 1.1591,
  penMag: 0.7747, umbMag: -0.3118,
  saros: 142, sarosMember: '18 of 74',
  moon: { ra: '12h13m18.5s', dec: '-00°18\'21.3"', sdDeg: (14 + 46.0 / 60) / 60, hpDeg: 0 + (54 + 11.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 0, hemisphere: -1, lon: 175, lonHemisphere: -1 },
});
