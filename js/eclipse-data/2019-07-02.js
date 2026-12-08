// ─── Eclipse data: 2019-07-02 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2019Jul02Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 19:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 16.00 to 22.00 TDT. Greatest Eclipse 19:22:58.5 UT, magnitude 1.0459.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2019-07-02',
  label: '2019 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2019, dayMonth: 7, dayDay: 2,
  t0UtcHours: 19 - 69.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 69.0,
  be: {
    x:   [-0.215634, 0.5662070, 0.0000274, -0.0000088],
    y:   [-0.650709, 0.0106401, -0.0001272, -0.0000003],
    d:   [23.01295, -0.003187, -0.000005],
    l1:  [0.537650, -0.0000898, -0.0000120],
    l2:  [-0.008465, -0.0000894, -0.0000120],
    mu:  [103.97974, 14.999507],
  },
  tanf1: 0.0045984, tanf2: 0.0045755,
  sunSemidiamDeg:  (15 + 43.8 / 60) / 60,   // 15'43.8"
  moonSemidiamDeg: (16 + 14.9 / 60) / 60,   // 16'14.9"
  saros: 127, sarosMember: '58 of 82',
  uvSign: 1,
  // NASA's Greatest Eclipse point (17°23.3'S, 109°00.0'W)
  greatestEclipse: { lat: 17 + 23.3 / 60, hemisphere: -1, lon: 109 + 0.0 / 60, lonHemisphere: -1 },
});
