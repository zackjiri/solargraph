// ─── Eclipse data: 2020-06-21 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2020Jun21Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 07:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 4.00 to 10.00 TDT. Greatest Eclipse 06:40:06.0 UT, magnitude 0.9940.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2020-06-21',
  label: '2020 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2020, dayMonth: 6, dayDay: 21,
  t0UtcHours: 7 - 69.4 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 69.4,
  be: {
    x:   [0.154260, 0.5311528, 0.0000258, -0.0000069],
    y:   [0.136404, 0.0513871, -0.0001609, -0.0000008],
    d:   [23.43567, -0.000233, -0.000006],
    l1:  [0.552336, -0.0001223, -0.0000107],
    l2:  [0.006148, -0.0001217, -0.0000107],
    mu:  [284.53555, 14.999111],
  },
  tanf1: 0.0046009, tanf2: 0.0045780,
  sunSemidiamDeg:  (15 + 44.2 / 60) / 60,   // 15'44.2"
  moonSemidiamDeg: (15 + 24.0 / 60) / 60,   // 15'24.0"
  saros: 137, sarosMember: '36 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (30°31.2'N, 079°39.9'E)
  greatestEclipse: { lat: 30 + 31.2 / 60, hemisphere: 1, lon: 79 + 39.9 / 60, lonHemisphere: 1 },
});
