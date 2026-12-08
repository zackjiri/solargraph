// ─── Eclipse data: 2002-12-04 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2002Dec04Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 08:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 5.00 to 11.00 TDT. Greatest Eclipse 07:31:10.9 UT, magnitude 1.0244.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2002-12-04',
  label: '2002 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2002, dayMonth: 12, dayDay: 4,
  t0UtcHours: 8 - 64.4 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.4,
  be: {
    x:   [0.186190, 0.5532552, 0.0000145, -0.0000098],
    y:   [-0.354458, -0.1309131, 0.0001806, 0.0000022],
    d:   [-22.22650, -0.005297, 0.000006],
    l1:  [0.544165, 0.0000834, -0.0000125],
    l2:  [-0.001963, 0.0000830, -0.0000124],
    mu:  [302.48074, 14.997265],
  },
  tanf1: 0.0047437, tanf2: 0.0047201,
  sunSemidiamDeg:  (16 + 13.6 / 60) / 60,   // 16'13.6"
  moonSemidiamDeg: (16 + 21.5 / 60) / 60,   // 16'21.5"
  saros: 142, sarosMember: '22 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (39°27.4'S, 059°33.4'E)
  greatestEclipse: { lat: 39 + 27.4 / 60, hemisphere: -1, lon: 59 + 33.4 / 60, lonHemisphere: 1 },
});
