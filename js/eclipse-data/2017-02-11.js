// ─── Eclipse data: 2017-02-11 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2017Feb11N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2017-02-11',
  kind: 'lunar',
  label: '2017 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2017, dayMonth: 2, dayDay: 11,
  t0UtcHours: 0 + 43 / 60 + 52.9 / 3600,   // greatest eclipse 00:43:52.9 UT (00:45:03.0 TD)
  deltaTSec: 70.0,
  contactsUt: { p1: '22:34:16', p4: '02:53:26' },
  penRadiusDeg: 1.2505, umbRadiusDeg: 0.7103, axisDeg: 0.9928,
  gamma: -1.0254,
  penMag: 0.9884, umbMag: -0.0354,
  saros: 114, sarosMember: '59 of 71',
  moon: { ra: '09h38m22.6s', dec: '+13°03\'10.1"', sdDeg: (15 + 49.7 / 60) / 60, hpDeg: 0 + (58 + 5.6 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 13, hemisphere: 1, lon: 8, lonHemisphere: -1 },
});
