// ─── Eclipse data: 2029-06-12 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2029Jun12Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 04:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 1.00 to 7.00 TDT. Greatest Eclipse 04:05:00.3 UT, magnitude 0.4576.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2029-06-12',
  label: '2029 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2029, dayMonth: 6, dayDay: 12,
  t0UtcHours: 4 - 72.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 72.3,
  be: {
    x:   [-0.010734, 0.5247594, 0.0000101, -0.0000067],
    y:   [1.295406, -0.0176371, -0.0002058, 0.0000004],
    d:   [23.15931, 0.002590, -0.000005],
    l1:  [0.556661, -0.0001027, -0.0000104],
    l2:  [0.010471, -0.0001022, -0.0000103],
    mu:  [240.03554, 14.999201],
  },
  tanf1: 0.0046048, tanf2: 0.0045819,
  sunSemidiamDeg:  (15 + 45.0 / 60) / 60,   // 15'45.0"
  moonSemidiamDeg: (15 + 10.6 / 60) / 60,   // 15'10.6"
  saros: 118, sarosMember: '69 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (67°00.0'N, 066°00.0'W)
  greatestEclipse: { lat: 67 + 0.0 / 60, hemisphere: 1, lon: 66 + 0.0 / 60, lonHemisphere: -1 },
});
