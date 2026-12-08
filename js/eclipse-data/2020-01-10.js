// ─── Eclipse data: 2020-01-10 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2020Jan10N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2020-01-10',
  kind: 'lunar',
  label: '2020 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2020, dayMonth: 1, dayDay: 10,
  t0UtcHours: 19 + 9 / 60 + 59.2 / 3600,   // greatest eclipse 19:09:59.2 UT (19:11:11.0 TD)
  deltaTSec: 72.0,
  contactsUt: { p1: '17:07:45', p4: '21:12:19' },
  penRadiusDeg: 1.2669, umbRadiusDeg: 0.7248, axisDeg: 1.0549,
  gamma: 1.0726,
  penMag: 0.8956, umbMag: -0.1160,
  saros: 144, sarosMember: '16 of 71',
  moon: { ra: '07h26m45.8s', dec: '+23°00\'02.8"', sdDeg: (16 + 4.8 / 60) / 60, hpDeg: 0 + (59 + 0.8 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 23, hemisphere: 1, lon: 74, lonHemisphere: 1 },
});
