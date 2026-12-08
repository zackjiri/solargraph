// ─── Eclipse data: 2021-11-19 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2021Nov19P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2021-11-19',
  kind: 'lunar',
  label: '2021 Partial Lunar Eclipse',
  type: 'partial',
  year: 2021, dayMonth: 11, dayDay: 19,
  t0UtcHours: 9 + 2 / 60 + 53.1 / 3600,   // greatest eclipse 09:02:53.1 UT (09:04:06.0 TD)
  deltaTSec: 73.0,
  contactsUt: { p1: '06:02:09', u1: '07:18:41', u4: '10:47:04', p4: '12:03:38' },
  penRadiusDeg: 1.1829, umbRadiusDeg: 0.6434, axisDeg: 0.4104,
  gamma: -0.4552,
  penMag: 2.0720, umbMag: 0.9742,
  saros: 126, sarosMember: '46 of 72',
  moon: { ra: '03h40m24.8s', dec: '+19°09\'15.5"', sdDeg: (14 + 44.5 / 60) / 60, hpDeg: 0 + (54 + 6.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 19, hemisphere: 1, lon: 139, lonHemisphere: -1 },
});
