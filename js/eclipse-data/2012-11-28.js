// ─── Eclipse data: 2012-11-28 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2012Nov28N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2012-11-28',
  kind: 'lunar',
  label: '2012 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2012, dayMonth: 11, dayDay: 28,
  t0UtcHours: 14 + 32 / 60 + 59.1 / 3600,   // greatest eclipse 14:32:59.1 UT (14:34:07.0 TD)
  deltaTSec: 68.0,
  contactsUt: { p1: '12:14:59', p4: '16:50:59' },
  penRadiusDeg: 1.1811, umbRadiusDeg: 0.6406, axisDeg: 0.9774,
  gamma: -1.0869,
  penMag: 0.9155, umbMag: -0.1873,
  saros: 145, sarosMember: '11 of 71',
  moon: { ra: '04h20m01.1s', dec: '+20°27\'44.8"', sdDeg: (14 + 42.2 / 60) / 60, hpDeg: 0 + (53 + 57.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 20, hemisphere: 1, lon: 139, lonHemisphere: 1 },
});
