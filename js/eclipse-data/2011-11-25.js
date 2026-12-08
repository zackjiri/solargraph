// ─── Eclipse data: 2011-11-25 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2011Nov25Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 06:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 3.00 to 9.00 TDT. Greatest Eclipse 06:20:18.0 UT, magnitude 0.9047.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2011-11-25',
  label: '2011 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2011, dayMonth: 11, dayDay: 25,
  t0UtcHours: 6 - 66.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.5,
  be: {
    x:   [-0.310050, 0.5729045, 0.0000206, -0.0000094],
    y:   [-1.027655, -0.0578810, 0.0002105, 0.0000008],
    d:   [-20.67680, -0.008100, 0.000005],
    l1:  [0.540622, 0.0000822, -0.0000128],
    l2:  [-0.005508, 0.0000818, -0.0000127],
    mu:  [273.29935, 14.998398],
  },
  tanf1: 0.0047360, tanf2: 0.0047124,
  sunSemidiamDeg:  (16 + 12.1 / 60) / 60,   // 16'12.1"
  moonSemidiamDeg: (16 + 32.6 / 60) / 60,   // 16'32.6"
  saros: 123, sarosMember: '53 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (69°00.0'S, 082°00.0'W)
  greatestEclipse: { lat: 69 + 0.0 / 60, hemisphere: -1, lon: 82 + 0.0 / 60, lonHemisphere: -1 },
});
