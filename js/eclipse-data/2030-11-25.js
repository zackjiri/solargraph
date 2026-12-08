// ─── Eclipse data: 2030-11-25 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2030Nov25Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 07:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 4.00 to 10.00 TDT. Greatest Eclipse 06:50:19.2 UT, magnitude 1.0468.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2030-11-25',
  label: '2030 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2030, dayMonth: 11, dayDay: 25,
  t0UtcHours: 7 - 77.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 77.3,
  be: {
    x:   [0.044200, 0.5787731, 0.0000157, -0.0000099],
    y:   [-0.392726, -0.0551896, 0.0001744, 0.0000008],
    d:   [-20.76100, -0.007989, 0.000005],
    l1:  [0.538213, -0.0000379, -0.0000130],
    l2:  [-0.007886, -0.0000377, -0.0000130],
    mu:  [288.27457, 14.998360],
  },
  tanf1: 0.0047361, tanf2: 0.0047125,
  sunSemidiamDeg:  (16 + 12.1 / 60) / 60,   // 16'12.1"
  moonSemidiamDeg: (16 + 41.7 / 60) / 60,   // 16'41.7"
  saros: 133, sarosMember: '46 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (43°36.8'S, 071°14.5'E)
  greatestEclipse: { lat: 43 + 36.8 / 60, hemisphere: -1, lon: 71 + 14.5 / 60, lonHemisphere: 1 },
});
