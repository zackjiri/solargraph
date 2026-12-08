// ─── Eclipse data: 2013-05-25 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2013May25N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2013-05-25',
  kind: 'lunar',
  label: '2013 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2013, dayMonth: 5, dayDay: 25,
  t0UtcHours: 4 + 9 / 60 + 57.7 / 3600,   // greatest eclipse 04:09:57.7 UT (04:11:06.0 TD)
  deltaTSec: 68.0,
  contactsUt: { p1: '03:53:15', p4: '04:26:49' },
  penRadiusDeg: 1.2934, umbRadiusDeg: 0.767, axisDeg: 1.562,
  gamma: 1.5350,
  penMag: 0.0157, umbMag: -0.9335,
  saros: 150, sarosMember: '1 of 71',
  moon: { ra: '16h09m09.8s', dec: '-19°24\'45.3"', sdDeg: (16 + 38.2 / 60) / 60, hpDeg: 1 + (1 + 3.5 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 19, hemisphere: -1, lon: 63, lonHemisphere: -1 },
});
