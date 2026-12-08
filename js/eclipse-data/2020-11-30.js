// ─── Eclipse data: 2020-11-30 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2020Nov30N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2020-11-30',
  kind: 'lunar',
  label: '2020 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2020, dayMonth: 11, dayDay: 30,
  t0UtcHours: 9 + 42 / 60 + 49.0 / 3600,   // greatest eclipse 09:42:49.0 UT (09:44:01.0 TD)
  deltaTSec: 72.0,
  contactsUt: { p1: '07:32:21', p4: '11:53:20' },
  penRadiusDeg: 1.1916, umbRadiusDeg: 0.651, axisDeg: 1.0288,
  gamma: -1.1309,
  penMag: 0.8285, umbMag: -0.2620,
  saros: 116, sarosMember: '58 of 73',
  moon: { ra: '04h28m46.6s', dec: '+20°44\'46.3"', sdDeg: (14 + 52.4 / 60) / 60, hpDeg: 0 + (54 + 35.1 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 21, hemisphere: 1, lon: 148, lonHemisphere: -1 },
});
