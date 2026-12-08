// ─── Eclipse data: 2004-04-19 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2004Apr19Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 14:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 11.00 to 17.00 TDT. Greatest Eclipse 13:34:00.4 UT, magnitude 0.7367.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2004-04-19',
  label: '2004 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2004, dayMonth: 4, dayDay: 19,
  t0UtcHours: 14 - 64.6 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.6,
  be: {
    x:   [0.693210, 0.4646470, -0.0000097, -0.0000054],
    y:   [-0.922184, 0.2285186, -0.0000259, -0.0000028],
    d:   [11.41964, 0.013773, -0.000003],
    l1:  [0.562626, 0.0000781, -0.0000102],
    l2:  [0.016406, 0.0000777, -0.0000102],
    mu:  [30.24731, 15.003358],
  },
  tanf1: 0.0046549, tanf2: 0.0046317,
  sunSemidiamDeg:  (15 + 55.2 / 60) / 60,   // 15'55.2"
  moonSemidiamDeg: (15 + 1.7 / 60) / 60,   // 15'01.7"
  saros: 119, sarosMember: '65 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (62°00.0'S, 044°00.0'E)
  greatestEclipse: { lat: 62 + 0.0 / 60, hemisphere: -1, lon: 44 + 0.0 / 60, lonHemisphere: 1 },
});
