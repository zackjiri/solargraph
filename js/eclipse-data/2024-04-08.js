// ─── Eclipse data: 2024-04-08 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2024Apr08Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 18:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 15.00 to 21.00 TDT. Greatest Eclipse 18:17:18.3 UT, magnitude 1.0566.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2024-04-08',
  label: '2024 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2024, dayMonth: 4, dayDay: 8,
  t0UtcHours: 18 - 70.6 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 70.6,
  be: {
    x:   [-0.318157, 0.5117105, 0.0000326, -0.0000085],
    y:   [0.219747, 0.2709586, -0.0000594, -0.0000047],
    d:   [7.58620, 0.014844, -0.000002],
    l1:  [0.535813, 0.0000618, -0.0000128],
    l2:  [-0.010274, 0.0000615, -0.0000127],
    mu:  [89.59122, 15.004084],
  },
  tanf1: 0.0046683, tanf2: 0.0046450,
  sunSemidiamDeg:  (15 + 58.2 / 60) / 60,   // 15'58.2"
  moonSemidiamDeg: (16 + 36.3 / 60) / 60,   // 16'36.3"
  saros: 139, sarosMember: '30 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (25°17.2'N, 104°08.3'W)
  greatestEclipse: { lat: 25 + 17.2 / 60, hemisphere: 1, lon: 104 + 8.3 / 60, lonHemisphere: -1 },
});
