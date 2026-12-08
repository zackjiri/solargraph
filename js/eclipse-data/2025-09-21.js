// ─── Eclipse data: 2025-09-21 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2025Sep21Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 20:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 17.00 to 23.00 TDT. Greatest Eclipse 19:41:52.8 UT, magnitude 0.8551.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2025-09-21',
  label: '2025 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2025, dayMonth: 9, dayDay: 21,
  t0UtcHours: 20 - 71.1 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 71.1,
  be: {
    x:   [-0.390002, 0.4531641, 0.0000024, -0.0000064],
    y:   [-1.001816, -0.2521622, 0.0000456, 0.0000032],
    d:   [0.36472, -0.015600, -0.000000],
    l1:  [0.562492, 0.0000909, -0.0000102],
    l2:  [0.016273, 0.0000905, -0.0000102],
    mu:  [121.78191, 15.004772],
  },
  tanf1: 0.0046583, tanf2: 0.0046351,
  sunSemidiamDeg:  (15 + 55.9 / 60) / 60,   // 15'55.9"
  moonSemidiamDeg: (15 + 2.8 / 60) / 60,   // 15'02.8"
  saros: 154, sarosMember: '7 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (61°00.0'S, 154°00.0'E)
  greatestEclipse: { lat: 61 + 0.0 / 60, hemisphere: -1, lon: 154 + 0.0 / 60, lonHemisphere: 1 },
});
