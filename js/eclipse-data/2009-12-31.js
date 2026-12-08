// ─── Eclipse data: 2009-12-31 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2009Dec31P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2009-12-31',
  kind: 'lunar',
  label: '2009 Partial Lunar Eclipse',
  type: 'partial',
  year: 2009, dayMonth: 12, dayDay: 31,
  t0UtcHours: 19 + 22 / 60 + 39.2 / 3600,   // greatest eclipse 19:22:39.2 UT (19:23:46.0 TD)
  deltaTSec: 67.0,
  contactsUt: { p1: '17:17:08', u1: '18:52:43', u4: '19:52:41', p4: '21:28:11' },
  penRadiusDeg: 1.2997, umbRadiusDeg: 0.7575, axisDeg: 0.9921,
  gamma: 0.9765,
  penMag: 1.0556, umbMag: 0.0763,
  saros: 115, sarosMember: '57 of 72',
  moon: { ra: '06h45m22.4s', dec: '+24°01\'10.4"', sdDeg: (16 + 36.6 / 60) / 60, hpDeg: 1 + (0 + 57.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 24, hemisphere: 1, lon: 70, lonHemisphere: 1 },
});
