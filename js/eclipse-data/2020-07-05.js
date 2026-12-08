// ─── Eclipse data: 2020-07-05 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2020Jul05N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2020-07-05',
  kind: 'lunar',
  label: '2020 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2020, dayMonth: 7, dayDay: 5,
  t0UtcHours: 4 + 30 / 60 + 0.1 / 3600,   // greatest eclipse 04:30:00.1 UT (04:31:12.0 TD)
  deltaTSec: 72.0,
  contactsUt: { p1: '03:07:23', p4: '05:52:23' },
  penRadiusDeg: 1.2382, umbRadiusDeg: 0.7138, axisDeg: 1.3146,
  gamma: -1.3638,
  penMag: 0.3546, umbMag: -0.6436,
  saros: 149, sarosMember: '3 of 72',
  moon: { ra: '18h59m12.6s', dec: '-24°03\'16.2"', sdDeg: (15 + 45.6 / 60) / 60, hpDeg: 0 + (57 + 50.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 24, hemisphere: -1, lon: 66, lonHemisphere: -1 },
});
