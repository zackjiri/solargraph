// ─── Eclipse data: 2019-12-26 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2019Dec26Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 05:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 2.00 to 8.00 TDT. Greatest Eclipse 05:17:43.9 UT, magnitude 0.9701.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2019-12-26',
  label: '2019 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2019, dayMonth: 12, dayDay: 26,
  t0UtcHours: 5 - 69.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 69.2,
  be: {
    x:   [-0.140415, 0.5356086, -0.0000014, -0.0000071],
    y:   [0.424074, -0.0366552, 0.0001458, 0.0000006],
    d:   [-23.37347, 0.001407, 0.000006],
    l1:  [0.558906, 0.0001284, -0.0000112],
    l2:  [0.012685, 0.0001278, -0.0000111],
    mu:  [254.93678, 14.996271],
  },
  tanf1: 0.0047548, tanf2: 0.0047311,
  sunSemidiamDeg:  (16 + 15.7 / 60) / 60,   // 16'15.7"
  moonSemidiamDeg: (15 + 33.0 / 60) / 60,   // 15'33.0"
  saros: 132, sarosMember: '46 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (1°00.5'N, 102°14.8'E)
  greatestEclipse: { lat: 1 + 0.5 / 60, hemisphere: 1, lon: 102 + 14.8 / 60, lonHemisphere: 1 },
});
