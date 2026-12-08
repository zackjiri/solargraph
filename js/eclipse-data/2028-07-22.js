// ─── Eclipse data: 2028-07-22 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2028Jul22Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 03:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 0.00 to 6.00 TDT. Greatest Eclipse 02:55:26.9 UT, magnitude 1.0560.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2028-07-22',
  label: '2028 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2028, dayMonth: 7, dayDay: 22,
  t0UtcHours: 3 - 72.1 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 72.1,
  be: {
    x:   [-0.154300, 0.5449941, -0.0000226, -0.0000095],
    y:   [-0.586380, -0.1746077, -0.0001022, 0.0000029],
    d:   [20.18231, -0.007974, -0.000005],
    l1:  [0.535236, -0.0000859, -0.0000123],
    l2:  [-0.010847, -0.0000854, -0.0000122],
    mu:  [223.37866, 15.001018],
  },
  tanf1: 0.0046016, tanf2: 0.0045786,
  sunSemidiamDeg:  (15 + 44.5 / 60) / 60,   // 15'44.5"
  moonSemidiamDeg: (16 + 24.3 / 60) / 60,   // 16'24.3"
  saros: 146, sarosMember: '28 of 76',
  uvSign: 1,
  // NASA's Greatest Eclipse point (15°34.4'S, 126°42.4'E)
  greatestEclipse: { lat: 15 + 34.4 / 60, hemisphere: -1, lon: 126 + 42.4 / 60, lonHemisphere: 1 },
});
