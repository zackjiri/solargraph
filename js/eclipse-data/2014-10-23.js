// ─── Eclipse data: 2014-10-23 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2014Oct23Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 22:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 19.00 to 25.00 TDT. Greatest Eclipse 21:44:31.7 UT, magnitude 0.8114.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2014-10-23',
  label: '2014 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2014, dayMonth: 10, dayDay: 23,
  t0UtcHours: 22 - 67.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 67.5,
  be: {
    x:   [0.402534, 0.5084842, 0.0000160, -0.0000064],
    y:   [1.021573, -0.1355323, 0.0000180, 0.0000016],
    d:   [-11.61851, -0.014199, 0.000003],
    l1:  [0.561016, -0.0001108, -0.0000106],
    l2:  [0.014784, -0.0001103, -0.0000106],
    mu:  [153.93080, 15.002650],
  },
  tanf1: 0.0047005, tanf2: 0.0046771,
  sunSemidiamDeg:  (16 + 4.6 / 60) / 60,   // 16'04.6"
  moonSemidiamDeg: (15 + 15.5 / 60) / 60,   // 15'15.5"
  saros: 153, sarosMember: '9 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (71°00.0'N, 097°00.0'W)
  greatestEclipse: { lat: 71 + 0.0 / 60, hemisphere: 1, lon: 97 + 0.0 / 60, lonHemisphere: -1 },
});
