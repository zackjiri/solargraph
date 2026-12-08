// ─── Eclipse data: 2023-10-14 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2023Oct14Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 18:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 15.00 to 21.00 TDT. Greatest Eclipse 17:59:29.5 UT, magnitude 0.9520.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2023-10-14',
  label: '2023 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2023, dayMonth: 10, dayDay: 14,
  t0UtcHours: 18 - 70.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 70.5,
  be: {
    x:   [0.169751, 0.4585480, 0.0000273, -0.0000049],
    y:   [0.334837, -0.2413668, 0.0000240, 0.0000030],
    d:   [-8.24419, -0.014888, 0.000001],
    l1:  [0.564311, -0.0000891, -0.0000103],
    l2:  [0.018083, -0.0000886, -0.0000103],
    mu:  [93.50170, 15.003533],
  },
  tanf1: 0.0046882, tanf2: 0.0046648,
  sunSemidiamDeg:  (16 + 2.0 / 60) / 60,   // 16'02.0"
  moonSemidiamDeg: (15 + 2.9 / 60) / 60,   // 15'02.9"
  saros: 134, sarosMember: '44 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (11°22.2'N, 083°06.1'W)
  greatestEclipse: { lat: 11 + 22.2 / 60, hemisphere: 1, lon: 83 + 6.1 / 60, lonHemisphere: -1 },
});
