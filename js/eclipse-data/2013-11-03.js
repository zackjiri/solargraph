// ─── Eclipse data: 2013-11-03 hybrid solar eclipse ─────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2013Nov03Hbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 13:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 10.00 to 16.00 TDT. Greatest Eclipse 12:46:28.9 UT, magnitude 1.0159.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2013-11-03',
  label: '2013 Hybrid Solar Eclipse',
  type: 'hybrid',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2013, dayMonth: 11, dayDay: 3,
  t0UtcHours: 13 - 67.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 67.2,
  be: {
    x:   [0.183190, 0.5469478, 0.0000282, -0.0000083],
    y:   [0.294721, -0.1200753, 0.0000790, 0.0000017],
    d:   [-15.20965, -0.012636, 0.000003],
    l1:  [0.546301, -0.0001121, -0.0000120],
    l2:  [0.000143, -0.0001116, -0.0000120],
    mu:  [19.11060, 15.001325],
  },
  tanf1: 0.0047137, tanf2: 0.0046902,
  sunSemidiamDeg:  (16 + 7.4 / 60) / 60,   // 16'07.4"
  moonSemidiamDeg: (16 + 7.6 / 60) / 60,   // 16'07.6"
  saros: 143, sarosMember: '23 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (3°29.4'N, 011°41.9'W)
  greatestEclipse: { lat: 3 + 29.4 / 60, hemisphere: 1, lon: 11 + 41.9 / 60, lonHemisphere: -1 },
});
