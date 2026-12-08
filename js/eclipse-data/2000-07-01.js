// ─── Eclipse data: 2000-07-01 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm1951/SE2000Jul01Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 20:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 17.00 to 23.00 TDT. Greatest Eclipse 19:32:29.8 UT, magnitude 0.4768.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2000-07-01',
  label: '2000 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2000, dayMonth: 7, dayDay: 1,
  t0UtcHours: 20 - 64.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.0,
  be: {
    x:   [0.280727, 0.5838536, -0.0000104, -0.0000100],
    y:   [-1.277232, 0.0106109, -0.0000923, -0.0000003],
    d:   [23.04426, -0.003084, -0.000006],
    l1:  [0.530057, -0.0000181, -0.0000128],
    l2:  [-0.016000, -0.0000180, -0.0000127],
    mu:  [119.01208, 14.999533],
  },
  tanf1: 0.0045981, tanf2: 0.0045752,
  sunSemidiamDeg:  (15 + 43.8 / 60) / 60,   // 15'43.8"
  moonSemidiamDeg: (16 + 43.1 / 60) / 60,   // 16'43.1"
  saros: 117, sarosMember: '68 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (67°00.0'S, 109°00.0'W)
  greatestEclipse: { lat: 67 + 0.0 / 60, hemisphere: -1, lon: 109 + 0.0 / 60, lonHemisphere: -1 },
});
