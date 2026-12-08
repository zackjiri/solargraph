// ─── Eclipse data: 2000-12-25 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm1951/SE2000Dec25Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 18:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 15.00 to 21.00 TDT. Greatest Eclipse 17:34:52.8 UT, magnitude 0.7228.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2000-12-25',
  label: '2000 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2000, dayMonth: 12, dayDay: 25,
  t0UtcHours: 18 - 64.1 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.1,
  be: {
    x:   [0.278341, 0.5063128, -0.0000084, -0.0000058],
    y:   [1.120717, -0.0335585, 0.0001120, 0.0000005],
    d:   [-23.37238, 0.001449, 0.000007],
    l1:  [0.573092, 0.0000514, -0.0000100],
    l2:  [0.026820, 0.0000511, -0.0000100],
    mu:  [89.90812, 14.996197],
  },
  tanf1: 0.0047553, tanf2: 0.0047316,
  sunSemidiamDeg:  (16 + 15.7 / 60) / 60,   // 16'15.7"
  moonSemidiamDeg: (14 + 49.0 / 60) / 60,   // 14'49.0"
  saros: 122, sarosMember: '57 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (66°00.0'N, 074°00.0'W)
  greatestEclipse: { lat: 66 + 0.0 / 60, hemisphere: 1, lon: 74 + 0.0 / 60, lonHemisphere: -1 },
});
