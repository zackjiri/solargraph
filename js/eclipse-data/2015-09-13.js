// ─── Eclipse data: 2015-09-13 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2015Sep13Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 07:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 4.00 to 10.00 TDT. Greatest Eclipse 06:54:11.4 UT, magnitude 0.7875.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2015-09-13',
  label: '2015 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2015, dayMonth: 9, dayDay: 13,
  t0UtcHours: 7 - 67.8 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 67.8,
  be: {
    x:   [-0.292896, 0.4821405, 0.0000017, -0.0000054],
    y:   [-1.061424, -0.1518178, 0.0000226, 0.0000016],
    d:   [3.89026, -0.015564, -0.000001],
    l1:  [0.568282, 0.0000258, -0.0000098],
    l2:  [0.022015, 0.0000257, -0.0000097],
    mu:  [285.97656, 15.004848],
  },
  tanf1: 0.0046473, tanf2: 0.0046242,
  sunSemidiamDeg:  (15 + 53.6 / 60) / 60,   // 15'53.6"
  moonSemidiamDeg: (14 + 43.0 / 60) / 60,   // 14'43.0"
  saros: 125, sarosMember: '54 of 73',
  uvSign: 1,
  // NASA's Greatest Eclipse point (72°00.0'S, 002°00.0'W)
  greatestEclipse: { lat: 72 + 0.0 / 60, hemisphere: -1, lon: 2 + 0.0 / 60, lonHemisphere: -1 },
});
