// ─── Eclipse data: 2016-03-09 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2016Mar09Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 02:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid -1.00 to 5.00 TDT. Greatest Eclipse 01:57:11.5 UT, magnitude 1.0450.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2016-03-09',
  label: '2016 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2016, dayMonth: 3, dayDay: 9,
  t0UtcHours: 2 - 67.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 67.9,
  be: {
    x:   [-0.062525, 0.5502752, 0.0000046, -0.0000091],
    y:   [0.253833, 0.1721227, 0.0000171, -0.0000027],
    d:   [-4.37973, 0.015886, 0.000001],
    l1:  [0.538886, -0.0000704, -0.0000128],
    l2:  [-0.007235, -0.0000700, -0.0000127],
    mu:  [207.37216, 15.003969],
  },
  tanf1: 0.0047087, tanf2: 0.0046852,
  sunSemidiamDeg:  (16 + 6.5 / 60) / 60,   // 16'06.5"
  moonSemidiamDeg: (16 + 33.5 / 60) / 60,   // 16'33.5"
  saros: 130, sarosMember: '52 of 73',
  uvSign: 1,
  // NASA's Greatest Eclipse point (10°07.3'N, 148°47.6'E)
  greatestEclipse: { lat: 10 + 7.3 / 60, hemisphere: 1, lon: 148 + 47.6 / 60, lonHemisphere: 1 },
});
