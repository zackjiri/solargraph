// ─── Eclipse data: 2018-01-31 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2018Jan31T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2018-01-31',
  kind: 'lunar',
  label: '2018 Total Lunar Eclipse',
  type: 'total',
  year: 2018, dayMonth: 1, dayDay: 31,
  t0UtcHours: 13 + 29 / 60 + 49.6 / 3600,   // greatest eclipse 13:29:49.6 UT (13:31:00.0 TD)
  deltaTSec: 71.0,
  contactsUt: { p1: '10:51:15', u1: '11:48:27', u2: '12:51:47', u3: '14:07:51', u4: '15:11:11', p4: '16:08:27' },
  penRadiusDeg: 1.2978, umbRadiusDeg: 0.7567, axisDeg: 0.3058,
  gamma: -0.3014,
  penMag: 2.2941, umbMag: 1.3155,
  saros: 124, sarosMember: '49 of 74',
  moon: { ra: '08h56m05.0s', dec: '+16°59\'44.1"', sdDeg: (16 + 35.2 / 60) / 60, hpDeg: 1 + (0 + 52.5 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 17, hemisphere: 1, lon: 161, lonHemisphere: 1 },
});
