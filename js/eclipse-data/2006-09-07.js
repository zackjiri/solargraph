// ─── Eclipse data: 2006-09-07 partial lunar eclipse ────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2006Sep07P.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2006-09-07',
  kind: 'lunar',
  label: '2006 Partial Lunar Eclipse',
  type: 'partial',
  year: 2006, dayMonth: 9, dayDay: 7,
  t0UtcHours: 18 + 51 / 60 + 19.3 / 3600,   // greatest eclipse 18:51:19.3 UT (18:52:25.0 TD)
  deltaTSec: 65.0,
  contactsUt: { p1: '16:44:07', u1: '18:05:47', u4: '19:36:53', p4: '20:58:30' },
  penRadiusDeg: 1.3001, umbRadiusDeg: 0.771, axisDeg: 0.9473,
  gamma: -0.9262,
  penMag: 1.1329, umbMag: 0.1837,
  saros: 118, sarosMember: '51 of 74',
  moon: { ra: '23h06m35.5s', dec: '-06°44\'25.7"', sdDeg: (16 + 43.3 / 60) / 60, hpDeg: 1 + (1 + 22.3 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 7, hemisphere: -1, lon: 77, lonHemisphere: 1 },
});
