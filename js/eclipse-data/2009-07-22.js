// ─── Eclipse data: 2009-07-22 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2009Jul22Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 03:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 0.00 to 6.00 TDT. Greatest Eclipse 02:35:18.1 UT, magnitude 1.0799.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2009-07-22',
  label: '2009 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2009, dayMonth: 7, dayDay: 22,
  t0UtcHours: 3 - 65.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 65.9,
  be: {
    x:   [0.240059, 0.5563975, -0.0000583, -0.0000100],
    y:   [-0.003283, -0.1774571, -0.0001346, 0.0000032],
    d:   [20.26424, -0.007873, -0.000004],
    l1:  [0.530426, 0.0000063, -0.0000128],
    l2:  [-0.015633, 0.0000063, -0.0000127],
    mu:  [223.38823, 15.001007],
  },
  tanf1: 0.0046013, tanf2: 0.0045784,
  sunSemidiamDeg:  (15 + 44.5 / 60) / 60,   // 15'44.5"
  moonSemidiamDeg: (16 + 42.7 / 60) / 60,   // 16'42.7"
  saros: 136, sarosMember: '37 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (24°13.3'N, 144°07.1'E)
  greatestEclipse: { lat: 24 + 13.3 / 60, hemisphere: 1, lon: 144 + 7.1 / 60, lonHemisphere: 1 },
});
