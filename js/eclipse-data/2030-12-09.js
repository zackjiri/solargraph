// ─── Eclipse data: 2030-12-09 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2030Dec09N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2030-12-09',
  kind: 'lunar',
  label: '2030 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2030, dayMonth: 12, dayDay: 9,
  t0UtcHours: 22 + 27 / 60 + 32.9 / 3600,   // greatest eclipse 22:27:32.9 UT (22:28:51.0 TD)
  deltaTSec: 78.0,
  contactsUt: { p1: '20:07:56', p4: '00:47:09' },
  penRadiusDeg: 1.1816, umbRadiusDeg: 0.6403, axisDeg: 0.9652,
  gamma: -1.0731,
  penMag: 0.9416, umbMag: -0.1628,
  saros: 145, sarosMember: '12 of 71',
  moon: { ra: '05h07m19.2s', dec: '+21°55\'03.1"', sdDeg: (14 + 42.3 / 60) / 60, hpDeg: 0 + (53 + 58.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 22, hemisphere: 1, lon: 21, lonHemisphere: 1 },
});
