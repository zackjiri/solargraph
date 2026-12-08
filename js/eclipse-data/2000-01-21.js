// ─── Eclipse data: 2000-01-21 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot1951/LE2000Jan21T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2000-01-21',
  kind: 'lunar',
  label: '2000 Total Lunar Eclipse',
  type: 'total',
  year: 2000, dayMonth: 1, dayDay: 21,
  t0UtcHours: 4 + 43 / 60 + 30.6 / 3600,   // greatest eclipse 04:43:30.6 UT (04:44:34.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '02:04:26', u1: '03:01:50', u2: '04:05:01', u3: '05:22:00', u4: '06:25:09', p4: '07:22:38' },
  penRadiusDeg: 1.2965, umbRadiusDeg: 0.7547, axisDeg: 0.2995,
  gamma: -0.2957,
  penMag: 2.3060, umbMag: 1.3246,
  saros: 124, sarosMember: '48 of 74',
  moon: { ra: '08h10m24.0s', dec: '+19°45\'29.3"', sdDeg: (16 + 33.7 / 60) / 60, hpDeg: 1 + (0 + 46.8 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 20, hemisphere: 1, lon: 68, lonHemisphere: -1 },
});
