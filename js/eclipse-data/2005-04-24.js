// ─── Eclipse data: 2005-04-24 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2005Apr24N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2005-04-24',
  kind: 'lunar',
  label: '2005 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2005, dayMonth: 4, dayDay: 24,
  t0UtcHours: 9 + 54 / 60 + 50.6 / 3600,   // greatest eclipse 09:54:50.6 UT (09:55:55.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '07:52:06', p4: '11:57:44' },
  penRadiusDeg: 1.2415, umbRadiusDeg: 0.7114, axisDeg: 1.0496,
  gamma: -1.0885,
  penMag: 0.8650, umbMag: -0.1436,
  saros: 141, sarosMember: '23 of 73',
  moon: { ra: '14h06m23.1s', dec: '-13°54\'33.0"', sdDeg: (15 + 46.0 / 60) / 60, hpDeg: 0 + (57 + 51.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 14, hemisphere: -1, lon: 150, lonHemisphere: -1 },
});
