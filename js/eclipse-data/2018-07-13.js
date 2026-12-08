// ─── Eclipse data: 2018-07-13 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2018Jul13Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 03:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 0.00 to 6.00 TDT. Greatest Eclipse 03:01:07.4 UT, magnitude 0.3365.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2018-07-13',
  label: '2018 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2018, dayMonth: 7, dayDay: 13,
  t0UtcHours: 3 - 68.7 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.7,
  be: {
    x:   [-0.099288, 0.5828128, -0.0000013, -0.0000099],
    y:   [-1.350764, -0.0332930, -0.0000770, 0.0000005],
    d:   [21.84532, -0.005937, -0.000005],
    l1:  [0.530187, -0.0000118, -0.0000128],
    l2:  [-0.015891, -0.0000118, -0.0000127],
    mu:  [223.57079, 15.000242],
  },
  tanf1: 0.0045988, tanf2: 0.0045759,
  sunSemidiamDeg:  (15 + 44.0 / 60) / 60,   // 15'44.0"
  moonSemidiamDeg: (16 + 42.8 / 60) / 60,   // 16'42.8"
  saros: 117, sarosMember: '69 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (68°00.0'S, 127°00.0'E)
  greatestEclipse: { lat: 68 + 0.0 / 60, hemisphere: -1, lon: 127 + 0.0 / 60, lonHemisphere: 1 },
});
