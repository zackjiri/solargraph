// ─── Eclipse data: 2027-08-17 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2027Aug17N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2027-08-17',
  kind: 'lunar',
  label: '2027 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2027, dayMonth: 8, dayDay: 17,
  t0UtcHours: 7 + 13 / 60 + 43.3 / 3600,   // greatest eclipse 07:13:43.3 UT (07:14:59.0 TD)
  deltaTSec: 76.0,
  contactsUt: { p1: '05:24:29', p4: '09:03:03' },
  penRadiusDeg: 1.1769, umbRadiusDeg: 0.6503, axisDeg: 1.1544,
  gamma: 1.2797,
  penMag: 0.5456, umbMag: -0.5254,
  saros: 148, sarosMember: '4 of 71',
  moon: { ra: '21h43m58.8s', dec: '-12°24\'40.6"', sdDeg: (14 + 44.9 / 60) / 60, hpDeg: 0 + (54 + 7.8 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 12, hemisphere: -1, lon: 108, lonHemisphere: -1 },
});
