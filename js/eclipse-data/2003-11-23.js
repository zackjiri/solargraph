// ─── Eclipse data: 2003-11-23 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2003Nov23Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 23:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 20.00 to 26.00 TDT. Greatest Eclipse 22:49:17.3 UT, magnitude 1.0379.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2003-11-23',
  label: '2003 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2003, dayMonth: 11, dayDay: 23,
  t0UtcHours: 23 - 64.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.5,
  be: {
    x:   [-0.197954, 0.5569003, 0.0000556, -0.0000100],
    y:   [-0.947818, -0.1739238, 0.0001991, 0.0000031],
    d:   [-20.40539, -0.008178, 0.000005],
    l1:  [0.537327, -0.0000032, -0.0000131],
    l2:  [-0.008767, -0.0000032, -0.0000130],
    mu:  [168.39499, 14.998540],
  },
  tanf1: 0.0047348, tanf2: 0.0047112,
  sunSemidiamDeg:  (16 + 11.8 / 60) / 60,   // 16'11.8"
  moonSemidiamDeg: (16 + 44.7 / 60) / 60,   // 16'44.7"
  saros: 152, sarosMember: '12 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (72°40.4'S, 088°26.9'E)
  greatestEclipse: { lat: 72 + 40.4 / 60, hemisphere: -1, lon: 88 + 26.9 / 60, lonHemisphere: 1 },
});
