// ─── Eclipse data: 2000-02-05 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm1951/SE2000Feb05Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 13:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 10.00 to 16.00 TDT. Greatest Eclipse 12:49:23.0 UT, magnitude 0.5795.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2000-02-05',
  label: '2000 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2000, dayMonth: 2, dayDay: 5,
  t0UtcHours: 13 - 63.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 63.9,
  be: {
    x:   [0.329554, 0.5056857, -0.0000207, -0.0000061],
    y:   [-1.180892, 0.1052078, 0.0001530, -0.0000012],
    d:   [-16.02865, 0.012324, 0.000004],
    l1:  [0.568183, -0.0000963, -0.0000103],
    l2:  [0.021936, -0.0000958, -0.0000103],
    mu:  [11.51093, 15.000398],
  },
  tanf1: 0.0047433, tanf2: 0.0047197,
  sunSemidiamDeg:  (16 + 13.3 / 60) / 60,   // 16'13.3"
  moonSemidiamDeg: (15 + 1.4 / 60) / 60,   // 15'01.4"
  saros: 150, sarosMember: '16 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (70°00.0'S, 134°00.0'E)
  greatestEclipse: { lat: 70 + 0.0 / 60, hemisphere: -1, lon: 134 + 0.0 / 60, lonHemisphere: 1 },
});
