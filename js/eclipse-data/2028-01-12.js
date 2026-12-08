// ─── Eclipse data: 2028-01-12 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2028Jan12P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2028-01-12',
  kind: 'lunar',
  label: '2028 Partial Lunar Eclipse',
  type: 'partial',
  year: 2028, dayMonth: 1, dayDay: 12,
  t0UtcHours: 4 + 12 / 60 + 56.7 / 3600,   // greatest eclipse 04:12:56.7 UT (04:14:13.0 TD)
  deltaTSec: 76.0,
  contactsUt: { p1: '02:07:37', u1: '03:45:00', u4: '04:41:00', p4: '06:18:18' },
  penRadiusDeg: 1.2981, umbRadiusDeg: 0.756, axisDeg: 0.9958,
  gamma: 0.9817,
  penMag: 1.0468, umbMag: 0.0662,
  saros: 115, sarosMember: '58 of 72',
  moon: { ra: '07h33m53.0s', dec: '+22°41\'18.3"', sdDeg: (16 + 35.1 / 60) / 60, hpDeg: 1 + (0 + 52.0 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: 1, lon: 61, lonHemisphere: -1 },
});
