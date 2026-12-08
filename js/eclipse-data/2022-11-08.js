// ─── Eclipse data: 2022-11-08 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2022Nov08T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2022-11-08',
  kind: 'lunar',
  label: '2022 Total Lunar Eclipse',
  type: 'total',
  year: 2022, dayMonth: 11, dayDay: 8,
  t0UtcHours: 10 + 59 / 60 + 8.8 / 3600,   // greatest eclipse 10:59:08.8 UT (11:00:22.0 TD)
  deltaTSec: 73.0,
  contactsUt: { p1: '08:02:17', u1: '09:09:12', u2: '10:16:39', u3: '11:41:37', u4: '12:49:03', p4: '13:56:08' },
  penRadiusDeg: 1.2164, umbRadiusDeg: 0.6783, axisDeg: 0.2404,
  gamma: 0.2570,
  penMag: 2.4143, umbMag: 1.3589,
  saros: 136, sarosMember: '20 of 72',
  moon: { ra: '02h53m48.1s', dec: '+16°51\'06.7"', sdDeg: (15 + 17.7 / 60) / 60, hpDeg: 0 + (56 + 7.8 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 17, hemisphere: 1, lon: 169, lonHemisphere: -1 },
});
