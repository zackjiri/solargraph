// ─── Eclipse data: 2026-03-03 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2026Mar03T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2026-03-03',
  kind: 'lunar',
  label: '2026 Total Lunar Eclipse',
  type: 'total',
  year: 2026, dayMonth: 3, dayDay: 3,
  t0UtcHours: 11 + 33 / 60 + 37.0 / 3600,   // greatest eclipse 11:33:37.0 UT (11:34:52.0 TD)
  deltaTSec: 75.0,
  contactsUt: { p1: '08:44:22', u1: '09:50:00', u2: '11:04:26', u3: '12:02:45', u4: '13:17:10', p4: '14:22:59' },
  penRadiusDeg: 1.2361, umbRadiusDeg: 0.6983, axisDeg: 0.3596,
  gamma: -0.3765,
  penMag: 2.1838, umbMag: 1.1507,
  saros: 133, sarosMember: '27 of 71',
  moon: { ra: '10h56m15.0s', dec: '+06°24\'05.2"', sdDeg: (15 + 37.0 / 60) / 60, hpDeg: 0 + (57 + 18.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 6, hemisphere: 1, lon: 171, lonHemisphere: -1 },
});
