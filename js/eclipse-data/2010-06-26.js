// ─── Eclipse data: 2010-06-26 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2010Jun26P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2010-06-26',
  kind: 'lunar',
  label: '2010 Partial Lunar Eclipse',
  type: 'partial',
  year: 2010, dayMonth: 6, dayDay: 26,
  t0UtcHours: 11 + 38 / 60 + 27.2 / 3600,   // greatest eclipse 11:38:27.2 UT (11:39:34.0 TD)
  deltaTSec: 67.0,
  contactsUt: { p1: '08:57:24', u1: '10:16:58', u4: '12:59:50', p4: '14:19:31' },
  penRadiusDeg: 1.1988, umbRadiusDeg: 0.6743, axisDeg: 0.6558,
  gamma: -0.7091,
  penMag: 1.5773, umbMag: 0.5368,
  saros: 120, sarosMember: '58 of 84',
  moon: { ra: '18h21m11.8s', dec: '-24°00\'06.9"', sdDeg: (15 + 7.3 / 60) / 60, hpDeg: 0 + (55 + 29.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 24, hemisphere: -1, lon: 174, lonHemisphere: -1 },
});
