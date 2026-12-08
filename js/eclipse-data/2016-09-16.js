// ─── Eclipse data: 2016-09-16 penumbral lunar eclipse ──────────────────────────────────────
// Source: F. Espenak, NASA GSFC, figure https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2016Sep16N.pdf
// and the lunar catalog (LEcat5). Written by tools/eclipse-import.py; fields as in 2025-09-07.js.
// The figure's numbers were read by eye and checked against the catalog (gamma, magnitudes,
// contacts from its durations). Contacts are UT and may fall on the next UT day.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2016-09-16',
  kind: 'lunar',
  label: '2016 Penumbral Lunar Eclipse',
  type: 'penumbral',
  year: 2016, dayMonth: 9, dayDay: 16,
  t0UtcHours: 18 + 54 / 60 + 16.8 / 3600,   // greatest eclipse 18:54:16.8 UT (18:55:27.0 TD)
  deltaTSec: 70.0,
  contactsUt: { p1: '16:54:40', p4: '20:53:57' },
  penRadiusDeg: 1.2795, umbRadiusDeg: 0.7491, axisDeg: 1.0568,
  gamma: -1.0548,
  penMag: 0.9080, umbMag: -0.0635,
  saros: 147, sarosMember: '9 of 71',
  moon: { ra: '23h40m27.3s', dec: '-03°15\'36.6"', sdDeg: (16 + 22.7 / 60) / 60, hpDeg: 1 + (0 + 6.7 / 60) / 60 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees)
  greatestEclipse: { lat: 3, hemisphere: -1, lon: 75, lonHemisphere: 1 },
});
