// ─── Eclipse data: 2009-01-26 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2009Jan26Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 08:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 5.00 to 11.00 TDT. Greatest Eclipse 07:58:38.6 UT, magnitude 0.9282.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2009-01-26',
  label: '2009 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2009, dayMonth: 1, dayDay: 26,
  t0UtcHours: 8 - 65.8 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 65.8,
  be: {
    x:   [0.099639, 0.4781968, -0.0000350, -0.0000055],
    y:   [-0.263844, 0.1763064, 0.0001254, -0.0000021],
    d:   [-18.64790, 0.010145, 0.000004],
    l1:  [0.571907, -0.0000697, -0.0000101],
    l2:  [0.025641, -0.0000693, -0.0000101],
    mu:  [296.86316, 14.999014],
  },
  tanf1: 0.0047498, tanf2: 0.0047262,
  sunSemidiamDeg:  (16 + 14.6 / 60) / 60,   // 16'14.6"
  moonSemidiamDeg: (14 + 51.6 / 60) / 60,   // 14'51.6"
  saros: 131, sarosMember: '50 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (34°04.6'S, 070°14.0'E)
  greatestEclipse: { lat: 34 + 4.6 / 60, hemisphere: -1, lon: 70 + 14.0 / 60, lonHemisphere: 1 },
});
