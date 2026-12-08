// ─── Eclipse data: 2028-01-26 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2028Jan26Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 15:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 12.00 to 18.00 TDT. Greatest Eclipse 15:07:46.5 UT, magnitude 0.9208.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2028-01-26',
  label: '2028 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2028, dayMonth: 1, dayDay: 26,
  t0UtcHours: 15 - 71.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 71.9,
  be: {
    x:   [-0.205226, 0.4742711, -0.0000377, -0.0000070],
    y:   [0.340278, 0.1738579, 0.0000968, -0.0000020],
    d:   [-18.72825, 0.010073, 0.000005],
    l1:  [0.574116, 0.0000420, -0.0000099],
    l2:  [0.027839, 0.0000418, -0.0000099],
    mu:  [41.89120, 14.998972],
  },
  tanf1: 0.0047501, tanf2: 0.0047264,
  sunSemidiamDeg:  (16 + 14.6 / 60) / 60,   // 16'14.6"
  moonSemidiamDeg: (14 + 45.1 / 60) / 60,   // 14'45.1"
  saros: 141, sarosMember: '24 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (2°57.5'N, 051°33.7'W)
  greatestEclipse: { lat: 2 + 57.5 / 60, hemisphere: 1, lon: 51 + 33.7 / 60, lonHemisphere: -1 },
});
