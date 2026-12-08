// ─── Eclipse data: 2013-05-10 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2013May10Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 00:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid -3.00 to 3.00 TDT. Greatest Eclipse 00:25:13.3 UT, magnitude 0.9544.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2013-05-10',
  label: '2013 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2013, dayMonth: 5, dayDay: 10,
  t0UtcHours: 0 - 67.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 67.0,
  be: {
    x:   [-0.175181, 0.5052871, 0.0000145, -0.0000059],
    y:   [-0.304301, 0.0888896, -0.0000958, -0.0000010],
    d:   [17.60547, 0.010701, -0.000004],
    l1:  [0.563690, 0.0000788, -0.0000100],
    l2:  [0.017446, 0.0000784, -0.0000100],
    mu:  [180.90349, 15.001661],
  },
  tanf1: 0.0046313, tanf2: 0.0046082,
  sunSemidiamDeg:  (15 + 50.4 / 60) / 60,   // 15'50.4"
  moonSemidiamDeg: (14 + 53.8 / 60) / 60,   // 14'53.8"
  saros: 138, sarosMember: '31 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (2°13.2'N, 175°27.9'E)
  greatestEclipse: { lat: 2 + 13.2 / 60, hemisphere: 1, lon: 175 + 27.9 / 60, lonHemisphere: 1 },
});
