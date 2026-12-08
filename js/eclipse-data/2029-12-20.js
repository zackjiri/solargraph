// ─── Eclipse data: 2029-12-20 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2029Dec20T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2029-12-20',
  kind: 'lunar',
  label: '2029 Total Lunar Eclipse',
  type: 'total',
  year: 2029, dayMonth: 12, dayDay: 20,
  t0UtcHours: 22 + 41 / 60 + 54.3 / 3600,   // greatest eclipse 22:41:54.3 UT (22:43:12.0 TD)
  deltaTSec: 78.0,
  contactsUt: { p1: '19:42:53', u1: '20:55:17', u2: '22:15:05', u3: '23:08:45', u4: '00:28:34', p4: '01:40:51' },
  penRadiusDeg: 1.2006, umbRadiusDeg: 0.6586, axisDeg: 0.3498,
  gamma: -0.3811,
  penMag: 2.2008, umbMag: 1.1174,
  saros: 135, sarosMember: '24 of 71',
  moon: { ra: '05h56m59.0s', dec: '+23°05\'06.7"', sdDeg: (15 + 0.4 / 60) / 60, hpDeg: 0 + (55 + 4.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: 1, lon: 19, lonHemisphere: 1 },
});
