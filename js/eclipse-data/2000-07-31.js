// ─── Eclipse data: 2000-07-31 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm1951/SE2000Jul31Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 02:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid -1.00 to 5.00 TDT. Greatest Eclipse 02:13:03.7 UT, magnitude 0.6034.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2000-07-31',
  label: '2000 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2000, dayMonth: 7, dayDay: 31,
  t0UtcHours: 2 - 64.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.0,
  be: {
    x:   [0.065760, 0.5737811, -0.0000315, -0.0000097],
    y:   [1.222551, -0.0959557, -0.0001900, 0.0000015],
    d:   [18.21853, -0.010086, -0.000004],
    l1:  [0.531596, 0.0000506, -0.0000127],
    l2:  [-0.014469, 0.0000504, -0.0000126],
    mu:  [208.41013, 15.001978],
  },
  tanf1: 0.0046055, tanf2: 0.0045826,
  sunSemidiamDeg:  (15 + 45.4 / 60) / 60,   // 15'45.4"
  moonSemidiamDeg: (16 + 38.8 / 60) / 60,   // 16'38.8"
  saros: 155, sarosMember: '5 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (70°00.0'N, 060°00.0'W)
  greatestEclipse: { lat: 70 + 0.0 / 60, hemisphere: 1, lon: 60 + 0.0 / 60, lonHemisphere: -1 },
});
