// ─── Eclipse data: 2027-07-18 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2027Jul18N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2027-07-18',
  kind: 'lunar',
  label: '2027 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2027, dayMonth: 7, dayDay: 18,
  t0UtcHours: 16 + 2 / 60 + 52.6 / 3600,   // greatest eclipse 16:02:52.6 UT (16:04:09.0 TD)
  deltaTSec: 76.0,
  contactsUt: { p1: '15:56:57', p4: '16:08:45' },
  penRadiusDeg: 1.1739, umbRadiusDeg: 0.6493, axisDeg: 1.4184,
  gamma: -1.5758,
  penMag: 0.0014, umbMag: -1.0680,
  saros: 110, sarosMember: '72 of 72',
  moon: { ra: '19h52m57.1s', dec: '-22°20\'25.5"', sdDeg: (14 + 43.0 / 60) / 60, hpDeg: 0 + (54 + 0.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 22, hemisphere: -1, lon: 121, lonHemisphere: 1 },
});
