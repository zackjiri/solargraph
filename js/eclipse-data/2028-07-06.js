// ─── Eclipse data: 2028-07-06 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2028Jul06P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2028-07-06',
  kind: 'lunar',
  label: '2028 Partial Lunar Eclipse',
  type: 'partial',
  year: 2028, dayMonth: 7, dayDay: 6,
  t0UtcHours: 18 + 19 / 60 + 40.5 / 3600,   // greatest eclipse 18:19:40.5 UT (18:20:57.0 TD)
  deltaTSec: 77.0,
  contactsUt: { p1: '15:44:21', u1: '17:08:51', u4: '19:30:21', p4: '20:54:59' },
  penRadiusDeg: 1.2015, umbRadiusDeg: 0.6771, axisDeg: 0.7331,
  gamma: -0.7903,
  penMag: 1.4266, umbMag: 0.3892,
  saros: 120, sarosMember: '59 of 84',
  moon: { ra: '19h06m37.0s', dec: '-23°17\'16.4"', sdDeg: (15 + 9.9 / 60) / 60, hpDeg: 0 + (55 + 39.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: -1, lon: 86, lonHemisphere: 1 },
});
