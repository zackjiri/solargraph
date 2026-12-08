// ─── Eclipse data: 2008-02-07 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2008Feb07Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 04:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 1.00 to 7.00 TDT. Greatest Eclipse 03:55:05.0 UT, magnitude 0.9650.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2008-02-07',
  label: '2008 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2008, dayMonth: 2, dayDay: 7,
  t0UtcHours: 4 - 65.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 65.5,
  be: {
    x:   [0.412444, 0.4943076, -0.0000404, -0.0000064],
    y:   [-0.864250, 0.2144976, 0.0001394, -0.0000030],
    d:   [-15.51264, 0.012377, 0.000004],
    l1:  [0.557416, -0.0001246, -0.0000112],
    l2:  [0.011222, -0.0001240, -0.0000112],
    mu:  [236.47757, 15.000596],
  },
  tanf1: 0.0047417, tanf2: 0.0047181,
  sunSemidiamDeg:  (16 + 13.1 / 60) / 60,   // 16'13.1"
  moonSemidiamDeg: (15 + 35.2 / 60) / 60,   // 15'35.2"
  saros: 121, sarosMember: '60 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (67°34.6'S, 150°30.1'W)
  greatestEclipse: { lat: 67 + 34.6 / 60, hemisphere: -1, lon: 150 + 30.1 / 60, lonHemisphere: -1 },
});
