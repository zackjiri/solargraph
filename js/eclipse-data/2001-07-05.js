// ─── Eclipse data: 2001-07-05 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2001Jul05P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2001-07-05',
  kind: 'lunar',
  label: '2001 Partial Lunar Eclipse',
  type: 'partial',
  year: 2001, dayMonth: 7, dayDay: 5,
  t0UtcHours: 14 + 55 / 60 + 18.8 / 3600,   // greatest eclipse 14:55:18.8 UT (14:56:23.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '12:12:46', u1: '13:35:38', u4: '16:14:54', p4: '17:37:52' },
  penRadiusDeg: 1.1878, umbRadiusDeg: 0.6634, axisDeg: 0.666,
  gamma: -0.7287,
  penMag: 1.5475, umbMag: 0.4947,
  saros: 139, sarosMember: '21 of 81',
  moon: { ra: '18h59m16.6s', dec: '-23°24\'20.1"', sdDeg: (14 + 56.6 / 60) / 60, hpDeg: 0 + (54 + 50.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: -1, lon: 137, lonHemisphere: 1 },
});
