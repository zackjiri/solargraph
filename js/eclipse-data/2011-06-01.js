// ─── Eclipse data: 2011-06-01 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2011Jun01Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 21:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 18.00 to 24.00 TDT. Greatest Eclipse 21:16:12.0 UT, magnitude 0.6011.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2011-06-01',
  label: '2011 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2011, dayMonth: 6, dayDay: 1,
  t0UtcHours: 21 - 66.4 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.4,
  be: {
    x:   [-0.202662, 0.5262728, 0.0000297, -0.0000066],
    y:   [1.205551, 0.0221959, -0.0001931, -0.0000002],
    d:   [22.09196, 0.005520, -0.000005],
    l1:  [0.556233, -0.0001026, -0.0000105],
    l2:  [0.010026, -0.0001021, -0.0000104],
    mu:  [135.53766, 14.999744],
  },
  tanf1: 0.0046112, tanf2: 0.0045882,
  sunSemidiamDeg:  (15 + 46.3 / 60) / 60,   // 15'46.3"
  moonSemidiamDeg: (15 + 13.4 / 60) / 60,   // 15'13.4"
  saros: 118, sarosMember: '68 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (68°00.0'N, 047°00.0'E)
  greatestEclipse: { lat: 68 + 0.0 / 60, hemisphere: 1, lon: 47 + 0.0 / 60, lonHemisphere: 1 },
});
