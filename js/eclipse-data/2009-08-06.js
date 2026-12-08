// ─── Eclipse data: 2009-08-06 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2009Aug06N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2009-08-06',
  kind: 'lunar',
  label: '2009 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2009, dayMonth: 8, dayDay: 6,
  t0UtcHours: 0 + 39 / 60 + 11.4 / 3600,   // greatest eclipse 00:39:11.4 UT (00:40:18.0 TD)
  deltaTSec: 66.0,
  contactsUt: { p1: '23:04:21', p4: '02:14:08' },
  penRadiusDeg: 1.1774, umbRadiusDeg: 0.6518, axisDeg: 1.2257,
  gamma: 1.3572,
  penMag: 0.4019, umbMag: -0.6661,
  saros: 148, sarosMember: '3 of 71',
  moon: { ra: '21h02m46.3s', dec: '-15°34\'32.6"', sdDeg: (14 + 45.9 / 60) / 60, hpDeg: 0 + (54 + 11.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 16, hemisphere: -1, lon: 9, lonHemisphere: -1 },
});
