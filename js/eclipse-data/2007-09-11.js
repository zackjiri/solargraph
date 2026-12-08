// ─── Eclipse data: 2007-09-11 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2007Sep11Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 13:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 10.00 to 16.00 TDT. Greatest Eclipse 12:31:19.1 UT, magnitude 0.7507.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2007-09-11',
  label: '2007 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2007, dayMonth: 9, dayDay: 11,
  t0UtcHours: 13 - 65.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 65.3,
  be: {
    x:   [-0.331084, 0.4538838, -0.0000105, -0.0000056],
    y:   [-1.101686, -0.2480757, 0.0000277, 0.0000031],
    d:   [4.58239, -0.015244, -0.000001],
    l1:  [0.562387, 0.0000830, -0.0000102],
    l2:  [0.016168, 0.0000826, -0.0000101],
    mu:  [15.81802, 15.004752],
  },
  tanf1: 0.0046449, tanf2: 0.0046217,
  sunSemidiamDeg:  (15 + 53.2 / 60) / 60,   // 15'53.2"
  moonSemidiamDeg: (15 + 0.5 / 60) / 60,   // 15'00.5"
  saros: 154, sarosMember: '6 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (61°00.0'S, 090°00.0'W)
  greatestEclipse: { lat: 61 + 0.0 / 60, hemisphere: -1, lon: 90 + 0.0 / 60, lonHemisphere: -1 },
});
