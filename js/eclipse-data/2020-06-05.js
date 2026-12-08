// ─── Eclipse data: 2020-06-05 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2020Jun05N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2020-06-05',
  kind: 'lunar',
  label: '2020 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2020, dayMonth: 6, dayDay: 5,
  t0UtcHours: 19 + 25 / 60 + 2.0 / 3600,   // greatest eclipse 19:25:02.0 UT (19:26:14.0 TD)
  deltaTSec: 72.0,
  contactsUt: { p1: '17:45:50', p4: '21:04:03' },
  penRadiusDeg: 1.2653, umbRadiusDeg: 0.7399, axisDeg: 1.2285,
  gamma: 1.2406,
  penMag: 0.5683, umbMag: -0.4053,
  saros: 111, sarosMember: '67 of 71',
  moon: { ra: '16h58m25.5s', dec: '-21°27\'08.8"', sdDeg: (16 + 11.4 / 60) / 60, hpDeg: 0 + (59 + 25.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 21, hemisphere: -1, lon: 69, lonHemisphere: 1 },
});
