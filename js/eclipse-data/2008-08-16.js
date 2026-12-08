// ─── Eclipse data: 2008-08-16 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2008Aug16P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2008-08-16',
  kind: 'lunar',
  label: '2008 Partial Lunar Eclipse',
  type: 'partial',
  year: 2008, dayMonth: 8, dayDay: 16,
  t0UtcHours: 21 + 10 / 60 + 6.1 / 3600,   // greatest eclipse 21:10:06.1 UT (21:11:12.0 TD)
  deltaTSec: 66.0,
  contactsUt: { p1: '18:24:50', u1: '19:36:05', u4: '22:44:13', p4: '23:55:21' },
  penRadiusDeg: 1.2141, umbRadiusDeg: 0.6875, axisDeg: 0.5302,
  gamma: 0.5646,
  penMag: 1.8366, umbMag: 0.8076,
  saros: 138, sarosMember: '29 of 83',
  moon: { ra: '21h45m41.8s', dec: '-12°55\'29.2"', sdDeg: (15 + 21.1 / 60) / 60, hpDeg: 0 + (56 + 20.5 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 13, hemisphere: -1, lon: 43, lonHemisphere: 1 },
});
