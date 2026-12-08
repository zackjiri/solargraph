// ─── Eclipse data: 2014-10-08 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2014Oct08T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2014-10-08',
  kind: 'lunar',
  label: '2014 Total Lunar Eclipse',
  type: 'total',
  year: 2014, dayMonth: 10, dayDay: 8,
  t0UtcHours: 10 + 54 / 60 + 35.1 / 3600,   // greatest eclipse 10:54:35.1 UT (10:55:44.0 TD)
  deltaTSec: 69.0,
  contactsUt: { p1: '08:15:36', u1: '09:14:48', u2: '10:25:09', u3: '11:23:59', u4: '12:34:19', p4: '13:33:39' },
  penRadiusDeg: 1.2786, umbRadiusDeg: 0.7451, axisDeg: 0.3824,
  gamma: 0.3826,
  penMag: 2.1456, umbMag: 1.1659,
  saros: 127, sarosMember: '42 of 72',
  moon: { ra: '00h55m07.2s', dec: '+06°18\'26.8"', sdDeg: (16 + 20.3 / 60) / 60, hpDeg: 0 + (59 + 57.9 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 6, hemisphere: 1, lon: 167, lonHemisphere: -1 },
});
