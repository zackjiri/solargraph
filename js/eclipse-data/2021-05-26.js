// ─── Eclipse data: 2021-05-26 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2021May26T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2021-05-26',
  kind: 'lunar',
  label: '2021 Total Lunar Eclipse',
  type: 'total',
  year: 2021, dayMonth: 5, dayDay: 26,
  t0UtcHours: 11 + 18 / 60 + 40.3 / 3600,   // greatest eclipse 11:18:40.3 UT (11:19:53.0 TD)
  deltaTSec: 72.0,
  contactsUt: { p1: '08:47:39', u1: '09:44:57', u2: '11:11:25', u3: '11:25:55', u4: '12:52:22', p4: '13:49:41' },
  penRadiusDeg: 1.2981, umbRadiusDeg: 0.7719, axisDeg: 0.488,
  gamma: 0.4774,
  penMag: 1.9540, umbMag: 1.0095,
  saros: 121, sarosMember: '56 of 84',
  moon: { ra: '16h14m37.8s', dec: '-20°44\'14.9"', sdDeg: (16 + 42.9 / 60) / 60, hpDeg: 1 + (1 + 20.5 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 21, hemisphere: -1, lon: 170, lonHemisphere: -1 },
});
