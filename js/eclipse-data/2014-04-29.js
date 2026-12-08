// ─── Eclipse data: 2014-04-29 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2014Apr29Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 06:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 3.00 to 9.00 TDT. Greatest Eclipse 06:03:25.5 UT, magnitude 0.9868.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2014-04-29',
  label: '2014 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2014, dayMonth: 4, dayDay: 29,
  t0UtcHours: 6 - 67.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 67.3,
  be: {
    x:   [0.185158, 0.5282668, -0.0000050, -0.0000072],
    y:   [-0.983525, 0.1221127, -0.0000473, -0.0000016],
    d:   [14.44979, 0.012658, -0.000003],
    l1:  [0.550556, 0.0001187, -0.0000111],
    l2:  [0.004377, 0.0001181, -0.0000111],
    mu:  [270.65601, 15.002755],
  },
  tanf1: 0.0046433, tanf2: 0.0046202,
  sunSemidiamDeg:  (15 + 52.9 / 60) / 60,   // 15'52.9"
  moonSemidiamDeg: (15 + 38.4 / 60) / 60,   // 15'38.4"
  saros: 148, sarosMember: '21 of 75',
  uvSign: 1,
  // NASA's Greatest Eclipse point (71°00.0'S, 131°00.0'E)
  greatestEclipse: { lat: 71 + 0.0 / 60, hemisphere: -1, lon: 131 + 0.0 / 60, lonHemisphere: 1 },
});
