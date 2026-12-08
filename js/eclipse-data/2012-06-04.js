// ─── Eclipse data: 2012-06-04 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2012Jun04P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2012-06-04',
  kind: 'lunar',
  label: '2012 Partial Lunar Eclipse',
  type: 'partial',
  year: 2012, dayMonth: 6, dayDay: 4,
  t0UtcHours: 11 + 3 / 60 + 12.3 / 3600,   // greatest eclipse 11:03:12.3 UT (11:04:20.0 TD)
  deltaTSec: 68.0,
  contactsUt: { p1: '08:48:11', u1: '09:59:53', u4: '12:06:28', p4: '13:18:13' },
  penRadiusDeg: 1.2926, umbRadiusDeg: 0.7671, axisDeg: 0.839,
  gamma: 0.8247,
  penMag: 1.3183, umbMag: 0.3704,
  saros: 140, sarosMember: '25 of 80',
  moon: { ra: '16h51m37.6s', dec: '-21°39\'56.3"', sdDeg: (16 + 37.9 / 60) / 60, hpDeg: 1 + (1 + 2.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 22, hemisphere: -1, lon: 166, lonHemisphere: -1 },
});
