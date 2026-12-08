// ─── Eclipse data: 2000-07-16 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot1951/LE2000Jul16T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2000-07-16',
  kind: 'lunar',
  label: '2000 Total Lunar Eclipse',
  type: 'total',
  year: 2000, dayMonth: 7, dayDay: 16,
  t0UtcHours: 13 + 55 / 60 + 34.8 / 3600,   // greatest eclipse 13:55:34.8 UT (13:56:39.0 TD)
  deltaTSec: 64.0,
  contactsUt: { p1: '10:48:22', u1: '11:57:35', u2: '13:02:23', u3: '14:48:47', u4: '15:53:35', p4: '17:02:46' },
  penRadiusDeg: 1.174, umbRadiusDeg: 0.6495, axisDeg: 0.0271,
  gamma: 0.0302,
  penMag: 2.8375, umbMag: 1.7684,
  saros: 129, sarosMember: '37 of 71',
  moon: { ra: '19h44m54.2s', dec: '-21°13\'24.9"', sdDeg: (14 + 43.2 / 60) / 60, hpDeg: 0 + (54 + 1.2 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 21, hemisphere: -1, lon: 153, lonHemisphere: 1 },
});
