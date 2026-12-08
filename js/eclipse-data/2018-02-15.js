// ─── Eclipse data: 2018-02-15 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2018Feb15Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 21:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 18.00 to 24.00 TDT. Greatest Eclipse 20:51:24.7 UT, magnitude 0.5991.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2018-02-15',
  label: '2018 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2018, dayMonth: 2, dayDay: 15,
  t0UtcHours: 21 - 68.6 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.6,
  be: {
    x:   [0.363616, 0.4990506, -0.0000212, -0.0000059],
    y:   [-1.157544, 0.1283331, 0.0001267, -0.0000014],
    d:   [-12.46405, 0.014080, 0.000003],
    l1:  [0.568275, -0.0000923, -0.0000103],
    l2:  [0.022008, -0.0000918, -0.0000102],
    mu:  [131.48074, 15.001822],
  },
  tanf1: 0.0047340, tanf2: 0.0047104,
  sunSemidiamDeg:  (16 + 11.4 / 60) / 60,   // 16'11.4"
  moonSemidiamDeg: (14 + 59.4 / 60) / 60,   // 14'59.4"
  saros: 150, sarosMember: '17 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (71°00.0'S, 001°00.0'E)
  greatestEclipse: { lat: 71 + 0.0 / 60, hemisphere: -1, lon: 1 + 0.0 / 60, lonHemisphere: 1 },
});
