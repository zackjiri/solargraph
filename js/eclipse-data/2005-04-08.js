// ─── Eclipse data: 2005-04-08 hybrid solar eclipse ─────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2005Apr08Hbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 21:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 18.00 to 24.00 TDT. Greatest Eclipse 20:35:45.2 UT, magnitude 1.0074.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2005-04-08',
  label: '2005 Hybrid Solar Eclipse',
  type: 'hybrid',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2005, dayMonth: 4, dayDay: 8,
  t0UtcHours: 21 - 64.7 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.7,
  be: {
    x:   [0.350320, 0.4857737, -0.0000101, -0.0000068],
    y:   [-0.207422, 0.2575755, -0.0000367, -0.0000039],
    d:   [7.48629, 0.014899, -0.000002],
    l1:  [0.548547, 0.0001069, -0.0000115],
    l2:  [0.002398, 0.0001064, -0.0000115],
    mu:  [134.57384, 15.004043],
  },
  tanf1: 0.0046686, tanf2: 0.0046454,
  sunSemidiamDeg:  (15 + 58.2 / 60) / 60,   // 15'58.2"
  moonSemidiamDeg: (15 + 50.7 / 60) / 60,   // 15'50.7"
  saros: 129, sarosMember: '51 of 80',
  uvSign: 1,
  // NASA's Greatest Eclipse point (10°34.1'S, 118°58.9'W)
  greatestEclipse: { lat: 10 + 34.1 / 60, hemisphere: -1, lon: 118 + 58.9 / 60, lonHemisphere: -1 },
});
