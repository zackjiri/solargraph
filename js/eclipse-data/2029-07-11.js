// ─── Eclipse data: 2029-07-11 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2029Jul11Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 16:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 13.00 to 19.00 TDT. Greatest Eclipse 15:36:05.7 UT, magnitude 0.2304.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2029-07-11',
  label: '2029 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2029, dayMonth: 7, dayDay: 11,
  t0UtcHours: 16 - 72.4 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 72.4,
  be: {
    x:   [-0.137212, 0.5252570, -0.0000092, -0.0000066],
    y:   [-1.427119, -0.1280404, -0.0000767, 0.0000019],
    d:   [22.00245, -0.005424, -0.000006],
    l1:  [0.548755, -0.0001269, -0.0000110],
    l2:  [0.002604, -0.0001263, -0.0000109],
    mu:  [58.60257, 15.000009],
  },
  tanf1: 0.0045994, tanf2: 0.0045765,
  sunSemidiamDeg:  (15 + 43.9 / 60) / 60,   // 15'43.9"
  moonSemidiamDeg: (15 + 35.3 / 60) / 60,   // 15'35.3"
  saros: 156, sarosMember: '2 of 69',
  uvSign: 1,
  // NASA's Greatest Eclipse point (64°00.0'S, 086°00.0'W)
  greatestEclipse: { lat: 64 + 0.0 / 60, hemisphere: -1, lon: 86 + 0.0 / 60, lonHemisphere: -1 },
});
