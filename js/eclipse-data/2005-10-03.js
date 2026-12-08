// ─── Eclipse data: 2005-10-03 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2005Oct03Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 11:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 8.00 to 14.00 TDT. Greatest Eclipse 10:31:42.1 UT, magnitude 0.9576.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2005-10-03',
  label: '2005 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2005, dayMonth: 10, dayDay: 3,
  t0UtcHours: 11 - 64.8 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.8,
  be: {
    x:   [0.366100, 0.4554837, 0.0000091, -0.0000061],
    y:   [0.175817, -0.2508057, 0.0000075, 0.0000032],
    d:   [-4.09224, -0.015491, 0.000001],
    l1:  [0.562660, -0.0001022, -0.0000103],
    l2:  [0.016440, -0.0001017, -0.0000103],
    mu:  [347.75363, 15.004341],
  },
  tanf1: 0.0046740, tanf2: 0.0046508,
  sunSemidiamDeg:  (15 + 59.1 / 60) / 60,   // 15'59.1"
  moonSemidiamDeg: (15 + 5.2 / 60) / 60,   // 15'05.2"
  saros: 134, sarosMember: '43 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (12°53.5'N, 028°44.3'E)
  greatestEclipse: { lat: 12 + 53.5 / 60, hemisphere: 1, lon: 28 + 44.3 / 60, lonHemisphere: 1 },
});
