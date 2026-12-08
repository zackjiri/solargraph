// ─── Eclipse data: 2004-10-28 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2004Oct28T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2004-10-28',
  kind: 'lunar',
  label: '2004 Total Lunar Eclipse',
  type: 'total',
  year: 2004, dayMonth: 10, dayDay: 28,
  t0UtcHours: 3 + 4 / 60 + 6.7 / 3600,   // greatest eclipse 03:04:06.7 UT (03:05:11.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '00:07:17', u1: '01:14:45', u2: '02:23:51', u3: '03:44:20', u4: '04:53:26', p4: '06:01:03' },
  penRadiusDeg: 1.213, umbRadiusDeg: 0.6764, axisDeg: 0.2655,
  gamma: 0.2846,
  penMag: 2.3637, umbMag: 1.3081,
  saros: 136, sarosMember: '19 of 72',
  moon: { ra: '02h10m32.6s', dec: '+13°26\'29.6"', sdDeg: (15 + 15.1 / 60) / 60, hpDeg: 0 + (55 + 58.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 13, hemisphere: 1, lon: 50, lonHemisphere: -1 },
});
