// ─── Eclipse data: 2017-08-21 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2017Aug21Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 18:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 15.00 to 21.00 TDT. Greatest Eclipse 18:25:31.8 UT, magnitude 1.0306.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2017-08-21',
  label: '2017 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2017, dayMonth: 8, dayDay: 21,
  t0UtcHours: 18 - 68.4 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.4,
  be: {
    x:   [-0.129576, 0.5406409, -0.0000293, -0.0000081],
    y:   [0.485417, -0.1416394, -0.0000905, 0.0000021],
    d:   [11.86697, -0.013622, -0.000002],
    l1:  [0.542112, 0.0001241, -0.0000118],
    l2:  [-0.004025, 0.0001235, -0.0000117],
    mu:  [89.24545, 15.003937],
  },
  tanf1: 0.0046222, tanf2: 0.0045992,
  sunSemidiamDeg:  (15 + 48.7 / 60) / 60,   // 15'48.7"
  moonSemidiamDeg: (16 + 3.4 / 60) / 60,   // 16'03.4"
  saros: 145, sarosMember: '22 of 77',
  uvSign: 1,
  // NASA's Greatest Eclipse point (36°58.0'N, 087°40.3'W)
  greatestEclipse: { lat: 36 + 58.0 / 60, hemisphere: 1, lon: 87 + 40.3 / 60, lonHemisphere: -1 },
});
