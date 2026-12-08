// ─── Eclipse data: 2005-10-17 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2005Oct17P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2005-10-17',
  kind: 'lunar',
  label: '2005 Partial Lunar Eclipse',
  type: 'partial',
  year: 2005, dayMonth: 10, dayDay: 17,
  t0UtcHours: 12 + 3 / 60 + 22.4 / 3600,   // greatest eclipse 12:03:22.4 UT (12:04:27.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '09:53:27', u1: '11:35:18', u4: '12:31:16', p4: '14:13:16' },
  penRadiusDeg: 1.2656, umbRadiusDeg: 0.7305, axisDeg: 0.9656,
  gamma: 0.9796,
  penMag: 1.0585, umbMag: 0.0625,
  saros: 146, sarosMember: '10 of 72',
  moon: { ra: '01h27m54.3s', dec: '+10°15\'01.3"', sdDeg: (16 + 6.9 / 60) / 60, hpDeg: 0 + (59 + 8.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 10, hemisphere: 1, lon: 175, lonHemisphere: 1 },
});
