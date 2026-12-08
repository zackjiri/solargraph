// ─── Eclipse data: 2004-10-14 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2004Oct14Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 03:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 0.00 to 6.00 TDT. Greatest Eclipse 02:59:18.1 UT, magnitude 0.9282.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2004-10-14',
  label: '2004 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2004, dayMonth: 10, dayDay: 14,
  t0UtcHours: 3 - 64.6 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.6,
  be: {
    x:   [0.477001, 0.4894685, 0.0000162, -0.0000068],
    y:   [0.918327, -0.2563441, -0.0000062, 0.0000038],
    d:   [-8.23847, -0.014859, 0.000002],
    l1:  [0.548246, -0.0001141, -0.0000117],
    l2:  [0.002097, -0.0001135, -0.0000116],
    mu:  [228.49931, 15.003593],
  },
  tanf1: 0.0046881, tanf2: 0.0046648,
  sunSemidiamDeg:  (16 + 2.2 / 60) / 60,   // 16'02.2"
  moonSemidiamDeg: (15 + 55.4 / 60) / 60,   // 15'55.4"
  saros: 124, sarosMember: '54 of 73',
  uvSign: 1,
  // NASA's Greatest Eclipse point (61°00.0'N, 154°00.0'W)
  greatestEclipse: { lat: 61 + 0.0 / 60, hemisphere: 1, lon: 154 + 0.0 / 60, lonHemisphere: -1 },
});
