// ─── Eclipse data: 2014-04-15 total lunar eclipse ──────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2014Apr15T.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2014-04-15',
  kind: 'lunar',
  label: '2014 Total Lunar Eclipse',
  type: 'total',
  year: 2014, dayMonth: 4, dayDay: 15,
  t0UtcHours: 7 + 45 / 60 + 38.9 / 3600,   // greatest eclipse 07:45:38.9 UT (07:46:48.0 TD)
  deltaTSec: 69.0,
  contactsUt: { p1: '04:53:40', u1: '05:58:19', u2: '07:06:46', u3: '08:24:34', u4: '09:33:02', p4: '10:37:33' },
  penRadiusDeg: 1.2266, umbRadiusDeg: 0.6952, axisDeg: 0.2863,
  gamma: -0.3017,
  penMag: 2.3182, umbMag: 1.2907,
  saros: 122, sarosMember: '56 of 75',
  moon: { ra: '13h33m21.1s', dec: '-10°02\'59.8"', sdDeg: (15 + 30.9 / 60) / 60, hpDeg: 0 + (56 + 56.4 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 10, hemisphere: -1, lon: 116, lonHemisphere: -1 },
});
