// ─── Eclipse data: 2022-04-30 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2022Apr30Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 21:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 18.00 to 24.00 TDT. Greatest Eclipse 20:41:26.2 UT, magnitude 0.6396.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2022-04-30',
  label: '2022 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2022, dayMonth: 4, dayDay: 30,
  t0UtcHours: 21 - 70.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 70.0,
  be: {
    x:   [0.618108, 0.4753123, -0.0000015, -0.0000056],
    y:   [-1.028053, 0.2096392, -0.0000432, -0.0000027],
    d:   [14.97104, 0.012167, -0.000003],
    l1:  [0.561072, 0.0000848, -0.0000103],
    l2:  [0.014860, 0.0000843, -0.0000102],
    mu:  [135.70560, 15.002463],
  },
  tanf1: 0.0046420, tanf2: 0.0046189,
  sunSemidiamDeg:  (15 + 52.6 / 60) / 60,   // 15'52.6"
  moonSemidiamDeg: (15 + 4.0 / 60) / 60,   // 15'04.0"
  saros: 119, sarosMember: '66 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (62°00.0'S, 071°00.0'W)
  greatestEclipse: { lat: 62 + 0.0 / 60, hemisphere: -1, lon: 71 + 0.0 / 60, lonHemisphere: -1 },
});
