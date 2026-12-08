// ─── Eclipse data: 2030-06-15 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2030Jun15P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2030-06-15',
  kind: 'lunar',
  label: '2030 Partial Lunar Eclipse',
  type: 'partial',
  year: 2030, dayMonth: 6, dayDay: 15,
  t0UtcHours: 18 + 33 / 60 + 15.7 / 3600,   // greatest eclipse 18:33:15.7 UT (18:34:34.0 TD)
  deltaTSec: 78.0,
  contactsUt: { p1: '16:14:09', u1: '17:21:03', u4: '19:45:25', p4: '20:52:23' },
  penRadiusDeg: 1.2937, umbRadiusDeg: 0.7688, axisDeg: 0.7674,
  gamma: 0.7534,
  penMag: 1.4480, umbMag: 0.5025,
  saros: 140, sarosMember: '26 of 80',
  moon: { ra: '17h36m46.1s', dec: '-22°33\'45.8"', sdDeg: (16 + 39.2 / 60) / 60, hpDeg: 1 + (1 + 7.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: -1, lon: 82, lonHemisphere: 1 },
});
