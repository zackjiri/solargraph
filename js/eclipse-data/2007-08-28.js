// ─── Eclipse data: 2007-08-28 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2007Aug28T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2007-08-28',
  kind: 'lunar',
  label: '2007 Total Lunar Eclipse',
  type: 'total',
  year: 2007, dayMonth: 8, dayDay: 28,
  t0UtcHours: 10 + 37 / 60 + 21.1 / 3600,   // greatest eclipse 10:37:21.1 UT (10:38:27.0 TD)
  deltaTSec: 66.0,
  contactsUt: { p1: '07:53:40', u1: '08:51:16', u2: '09:52:21', u3: '11:22:22', u4: '12:23:28', p4: '13:20:57' },
  penRadiusDeg: 1.2677, umbRadiusDeg: 0.7399, axisDeg: 0.2127,
  gamma: -0.2145,
  penMag: 2.4526, umbMag: 1.4758,
  saros: 128, sarosMember: '40 of 71',
  moon: { ra: '22h26m50.4s', dec: '-09°57\'18.5"', sdDeg: (16 + 12.5 / 60) / 60, hpDeg: 0 + (59 + 29.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 10, hemisphere: -1, lon: 159, lonHemisphere: -1 },
});
