// ─── Eclipse data: 2001-06-21 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2001Jun21Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 12:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 9.00 to 15.00 TDT. Greatest Eclipse 12:03:41.9 UT, magnitude 1.0495.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2001-06-21',
  label: '2001 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2001, dayMonth: 6, dayDay: 21,
  t0UtcHours: 12 - 64.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.2,
  be: {
    x:   [0.010386, 0.5653832, 0.0000292, -0.0000087],
    y:   [-0.571883, 0.0551264, -0.0001340, -0.0000011],
    d:   [23.43977, -0.000183, -0.000006],
    l1:  [0.536971, -0.0000944, -0.0000121],
    l2:  [-0.009120, -0.0000939, -0.0000121],
    mu:  [359.56018, 14.999192],
  },
  tanf1: 0.0046005, tanf2: 0.0045775,
  sunSemidiamDeg:  (15 + 44.3 / 60) / 60,   // 15'44.3"
  moonSemidiamDeg: (16 + 17.6 / 60) / 60,   // 16'17.6"
  saros: 127, sarosMember: '57 of 82',
  uvSign: 1,
  // NASA's Greatest Eclipse point (11°15.5'S, 002°44.9'E)
  greatestEclipse: { lat: 11 + 15.5 / 60, hemisphere: -1, lon: 2 + 44.9 / 60, lonHemisphere: 1 },
});
