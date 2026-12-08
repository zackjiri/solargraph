// ─── Eclipse data: 2020-12-14 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2020Dec14Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 16:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 13.00 to 19.00 TDT. Greatest Eclipse 16:13:29.8 UT, magnitude 1.0254.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2020-12-14',
  label: '2020 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2020, dayMonth: 12, dayDay: 14,
  t0UtcHours: 16 - 69.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 69.5,
  be: {
    x:   [-0.181827, 0.5633549, 0.0000217, -0.0000089],
    y:   [-0.269642, -0.0858121, 0.0001884, 0.0000015],
    d:   [-23.25776, -0.001986, 0.000006],
    l1:  [0.543881, 0.0000970, -0.0000126],
    l2:  [-0.002266, 0.0000966, -0.0000125],
    mu:  [61.26593, 14.996498],
  },
  tanf1: 0.0047502, tanf2: 0.0047266,
  sunSemidiamDeg:  (16 + 14.9 / 60) / 60,   // 16'14.9"
  moonSemidiamDeg: (16 + 23.7 / 60) / 60,   // 16'23.7"
  saros: 142, sarosMember: '23 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (40°20.1'S, 067°57.6'W)
  greatestEclipse: { lat: 40 + 20.1 / 60, hemisphere: -1, lon: 67 + 57.6 / 60, lonHemisphere: -1 },
});
