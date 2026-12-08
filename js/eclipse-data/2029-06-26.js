// ─── Eclipse data: 2029-06-26 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2029Jun26T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2029-06-26',
  kind: 'lunar',
  label: '2029 Total Lunar Eclipse',
  type: 'total',
  year: 2029, dayMonth: 6, dayDay: 26,
  t0UtcHours: 3 + 22 / 60 + 5.3 / 3600,   // greatest eclipse 03:22:05.3 UT (03:23:22.0 TD)
  deltaTSec: 77.0,
  contactsUt: { p1: '00:34:34', u1: '01:32:18', u2: '02:31:08', u3: '04:13:01', u4: '05:11:50', p4: '06:09:42' },
  penRadiusDeg: 1.2535, umbRadiusDeg: 0.729, axisDeg: 0.0121,
  gamma: 0.0124,
  penMag: 2.8266, umbMag: 1.8436,
  saros: 130, sarosMember: '35 of 72',
  moon: { ra: '18h21m02.6s', dec: '-23°20\'06.9"', sdDeg: (16 + 0.4 / 60) / 60, hpDeg: 0 + (58 + 44.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: -1, lon: 50, lonHemisphere: -1 },
});
