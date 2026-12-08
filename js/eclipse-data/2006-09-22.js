// ─── Eclipse data: 2006-09-22 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2006Sep22Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 12:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 9.00 to 15.00 TDT. Greatest Eclipse 11:40:11.2 UT, magnitude 0.9352.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2006-09-22',
  label: '2006 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2006, dayMonth: 9, dayDay: 22,
  t0UtcHours: 12 - 65.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 65.0,
  be: {
    x:   [-0.060656, 0.4405089, 0.0000037, -0.0000046],
    y:   [-0.431469, -0.2461279, 0.0000152, 0.0000029],
    d:   [0.26179, -0.015621, -0.000000],
    l1:  [0.569419, -0.0000079, -0.0000098],
    l2:  [0.023166, -0.0000079, -0.0000097],
    mu:  [1.81219, 15.004725],
  },
  tanf1: 0.0046593, tanf2: 0.0046361,
  sunSemidiamDeg:  (15 + 56.1 / 60) / 60,   // 15'56.1"
  moonSemidiamDeg: (14 + 41.9 / 60) / 60,   // 14'41.9"
  saros: 144, sarosMember: '16 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (20°38.8'S, 009°04.6'W)
  greatestEclipse: { lat: 20 + 38.8 / 60, hemisphere: -1, lon: 9 + 4.6 / 60, lonHemisphere: -1 },
});
