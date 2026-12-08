// ─── Eclipse data: 2002-11-20 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2002Nov20N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2002-11-20',
  kind: 'lunar',
  label: '2002 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2002, dayMonth: 11, dayDay: 20,
  t0UtcHours: 1 + 46 / 60 + 35.5 / 3600,   // greatest eclipse 01:46:35.5 UT (01:47:40.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '23:34:28', p4: '03:58:46' },
  penRadiusDeg: 1.1927, umbRadiusDeg: 0.6532, axisDeg: 1.0139,
  gamma: -1.1126,
  penMag: 0.8600, umbMag: -0.2264,
  saros: 116, sarosMember: '57 of 73',
  moon: { ra: '03h42m30.3s', dec: '+18°39\'15.3"', sdDeg: (14 + 54.0 / 60) / 60, hpDeg: 0 + (54 + 40.9 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 19, hemisphere: 1, lon: 30, lonHemisphere: -1 },
});
