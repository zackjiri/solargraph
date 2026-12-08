// ─── Eclipse data: 2013-10-18 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2013Oct18N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2013-10-18',
  kind: 'lunar',
  label: '2013 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2013, dayMonth: 10, dayDay: 18,
  t0UtcHours: 23 + 50 / 60 + 16.9 / 3600,   // greatest eclipse 23:50:16.9 UT (23:51:25.0 TD)
  deltaTSec: 68.0,
  contactsUt: { p1: '21:50:41', p4: '01:49:47' },
  penRadiusDeg: 1.227, umbRadiusDeg: 0.6917, axisDeg: 1.0902,
  gamma: 1.1508,
  penMag: 0.7649, umbMag: -0.2718,
  saros: 117, sarosMember: '52 of 72',
  moon: { ra: '01h34m19.6s', dec: '+11°00\'12.3"', sdDeg: (15 + 29.3 / 60) / 60, hpDeg: 0 + (56 + 50.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 11, hemisphere: 1, lon: 2, lonHemisphere: -1 },
});
