// ─── Eclipse data: 2025-03-29 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2025Mar29Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 11:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 8.00 to 14.00 TDT. Greatest Eclipse 10:47:24.7 UT, magnitude 0.9378.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2025-03-29',
  label: '2025 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2025, dayMonth: 3, dayDay: 29,
  t0UtcHours: 11 - 71.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 71.0,
  be: {
    x:   [-0.402783, 0.5094100, 0.0000416, -0.0000084],
    y:   [0.965641, 0.2788346, -0.0000723, -0.0000048],
    d:   [3.56602, 0.015538, -0.000001],
    l1:  [0.535765, -0.0000533, -0.0000129],
    l2:  [-0.010321, -0.0000530, -0.0000128],
    mu:  [343.83157, 15.004364],
  },
  tanf1: 0.0046823, tanf2: 0.0046590,
  sunSemidiamDeg:  (16 + 1.1 / 60) / 60,   // 16'01.1"
  moonSemidiamDeg: (16 + 39.4 / 60) / 60,   // 16'39.4"
  saros: 149, sarosMember: '21 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (61°00.0'N, 077°00.0'W)
  greatestEclipse: { lat: 61 + 0.0 / 60, hemisphere: 1, lon: 77 + 0.0 / 60, lonHemisphere: -1 },
});
