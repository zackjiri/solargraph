// ─── Eclipse data: 2007-03-19 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2007Mar19Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 03:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 0.00 to 6.00 TDT. Greatest Eclipse 02:31:52.1 UT, magnitude 0.8756.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2007-03-19',
  label: '2007 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2007, dayMonth: 3, dayDay: 19,
  t0UtcHours: 3 - 65.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 65.2,
  be: {
    x:   [-0.289838, 0.5086861, 0.0000213, -0.0000098],
    y:   [1.065542, 0.2812355, -0.0000534, -0.0000048],
    d:   [-0.74650, 0.015795, 0.000000],
    l1:  [0.536224, -0.0000546, -0.0000129],
    l2:  [-0.009865, -0.0000543, -0.0000129],
    mu:  [223.00266, 15.004283],
  },
  tanf1: 0.0046967, tanf2: 0.0046733,
  sunSemidiamDeg:  (16 + 4.0 / 60) / 60,   // 16'04.0"
  moonSemidiamDeg: (16 + 40.7 / 60) / 60,   // 16'40.7"
  saros: 149, sarosMember: '20 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (61°00.0'N, 055°00.0'E)
  greatestEclipse: { lat: 61 + 0.0 / 60, hemisphere: 1, lon: 55 + 0.0 / 60, lonHemisphere: 1 },
});
