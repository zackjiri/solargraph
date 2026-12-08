// ─── Eclipse data: 2024-10-02 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2024Oct02Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 19:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 16.00 to 22.00 TDT. Greatest Eclipse 18:45:02.0 UT, magnitude 0.9326.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2024-10-02',
  label: '2024 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2024, dayMonth: 10, dayDay: 2,
  t0UtcHours: 19 - 70.8 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 70.8,
  be: {
    x:   [-0.067968, 0.4416168, 0.0000142, -0.0000049],
    y:   [-0.363180, -0.2435631, 0.0000339, 0.0000029],
    d:   [-3.98725, -0.015511, 0.000001],
    l1:  [0.570348, -0.0000002, -0.0000098],
    l2:  [0.024090, -0.0000002, -0.0000097],
    mu:  [107.73106, 15.004331],
  },
  tanf1: 0.0046734, tanf2: 0.0046501,
  sunSemidiamDeg:  (15 + 58.9 / 60) / 60,   // 15'58.9"
  moonSemidiamDeg: (14 + 41.8 / 60) / 60,   // 14'41.8"
  saros: 144, sarosMember: '17 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (21°57.1'S, 114°30.5'W)
  greatestEclipse: { lat: 21 + 57.1 / 60, hemisphere: -1, lon: 114 + 30.5 / 60, lonHemisphere: -1 },
});
