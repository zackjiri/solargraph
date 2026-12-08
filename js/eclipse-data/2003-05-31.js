// ─── Eclipse data: 2003-05-31 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2003May31Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 04:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 1.00 to 7.00 TDT. Greatest Eclipse 04:08:18.0 UT, magnitude 0.9384.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2003-05-31',
  label: '2003 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2003, dayMonth: 5, dayDay: 31,
  t0UtcHours: 4 - 64.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.5,
  be: {
    x:   [-0.323877, 0.4938982, 0.0000546, -0.0000054],
    y:   [0.945216, 0.1263284, -0.0001692, -0.0000015],
    d:   [21.84598, 0.005746, -0.000004],
    l1:  [0.564384, -0.0000530, -0.0000098],
    l2:  [0.018156, -0.0000527, -0.0000098],
    mu:  [240.61102, 14.999792],
  },
  tanf1: 0.0046126, tanf2: 0.0045896,
  sunSemidiamDeg:  (15 + 46.5 / 60) / 60,   // 15'46.5"
  moonSemidiamDeg: (14 + 48.1 / 60) / 60,   // 14'48.1"
  saros: 147, sarosMember: '22 of 80',
  uvSign: 1,
  // NASA's Greatest Eclipse point (66°32.7'N, 024°30.7'W)
  greatestEclipse: { lat: 66 + 32.7 / 60, hemisphere: 1, lon: 24 + 30.7 / 60, lonHemisphere: -1 },
});
