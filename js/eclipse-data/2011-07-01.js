// ─── Eclipse data: 2011-07-01 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2011Jul01Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 09:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 6.00 to 12.00 TDT. Greatest Eclipse 08:38:23.9 UT, magnitude 0.0971.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2011-07-01',
  label: '2011 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2011, dayMonth: 7, dayDay: 1,
  t0UtcHours: 9 - 66.4 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.4,
  be: {
    x:   [-0.059304, 0.5355095, -0.0000039, -0.0000073],
    y:   [-1.502029, -0.0881827, -0.0000833, 0.0000014],
    d:   [23.12098, -0.002540, -0.000006],
    l1:  [0.547788, -0.0001272, -0.0000111],
    l2:  [0.001623, -0.0001266, -0.0000110],
    mu:  [314.05319, 14.999359],
  },
  tanf1: 0.0045990, tanf2: 0.0045761,
  sunSemidiamDeg:  (15 + 43.9 / 60) / 60,   // 15'43.9"
  moonSemidiamDeg: (15 + 38.6 / 60) / 60,   // 15'38.6"
  saros: 156, sarosMember: '1 of 69',
  uvSign: 1,
  // NASA's Greatest Eclipse point (65°00.0'S, 029°00.0'E)
  greatestEclipse: { lat: 65 + 0.0 / 60, hemisphere: -1, lon: 29 + 0.0 / 60, lonHemisphere: 1 },
});
