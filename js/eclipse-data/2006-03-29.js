// ─── Eclipse data: 2006-03-29 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2006Mar29Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 10:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 7.00 to 13.00 TDT. Greatest Eclipse 10:11:17.6 UT, magnitude 1.0515.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2006-03-29',
  label: '2006 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2006, dayMonth: 3, dayDay: 29,
  t0UtcHours: 10 - 64.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.9,
  be: {
    x:   [-0.289882, 0.5060868, 0.0000182, -0.0000083],
    y:   [0.278988, 0.2789910, -0.0000386, -0.0000048],
    d:   [3.39884, 0.015557, -0.000001],
    l1:  [0.537001, 0.0000644, -0.0000127],
    l2:  [-0.009091, 0.0000641, -0.0000127],
    mu:  [328.79321, 15.004364],
  },
  tanf1: 0.0046826, tanf2: 0.0046593,
  sunSemidiamDeg:  (16 + 1.1 / 60) / 60,   // 16'01.1"
  moonSemidiamDeg: (16 + 34.9 / 60) / 60,   // 16'34.9"
  saros: 139, sarosMember: '29 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (23°08.9'N, 016°45.0'E)
  greatestEclipse: { lat: 23 + 8.9 / 60, hemisphere: 1, lon: 16 + 45.0 / 60, lonHemisphere: 1 },
});
