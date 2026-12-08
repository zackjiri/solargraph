// ─── Eclipse data: 2027-02-20 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2027Feb20N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2027-02-20',
  kind: 'lunar',
  label: '2027 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2027, dayMonth: 2, dayDay: 20,
  t0UtcHours: 23 + 12 / 60 + 50.5 / 3600,   // greatest eclipse 23:12:50.5 UT (23:14:06.0 TD)
  deltaTSec: 76.0,
  contactsUt: { p1: '21:12:20', p4: '01:13:19' },
  penRadiusDeg: 1.2881, umbRadiusDeg: 0.7489, axisDeg: 1.0542,
  gamma: -1.0480,
  penMag: 0.9266, umbMag: -0.0569,
  saros: 143, sarosMember: '19 of 73',
  moon: { ra: '10h14m23.8s', dec: '+09°47\'16.3"', sdDeg: (16 + 26.8 / 60) / 60, hpDeg: 1 + (0 + 21.5 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 10, hemisphere: 1, lon: 15, lonHemisphere: 1 },
});
