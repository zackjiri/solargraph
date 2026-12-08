// ─── Eclipse data: 2015-04-04 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2015Apr04T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2015-04-04',
  kind: 'lunar',
  label: '2015 Total Lunar Eclipse',
  type: 'total',
  year: 2015, dayMonth: 4, dayDay: 4,
  t0UtcHours: 12 + 0 / 60 + 14.5 / 3600,   // greatest eclipse 12:00:14.5 UT (12:01:24.0 TD)
  deltaTSec: 69.0,
  contactsUt: { p1: '09:01:27', u1: '10:15:45', u2: '11:57:54', u3: '12:02:37', u4: '13:44:46', p4: '14:58:58' },
  penRadiusDeg: 1.1853, umbRadiusDeg: 0.6522, axisDeg: 0.4046,
  gamma: 0.4460,
  penMag: 2.0792, umbMag: 1.0008,
  saros: 132, sarosMember: '30 of 71',
  moon: { ra: '12h53m29.7s', dec: '-05°17\'20.2"', sdDeg: (14 + 49.9 / 60) / 60, hpDeg: 0 + (54 + 25.9 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 5, hemisphere: -1, lon: 179, lonHemisphere: -1 },
});
