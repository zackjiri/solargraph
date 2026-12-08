// ─── Eclipse data: 2026-02-17 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2026Feb17Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 12:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 9.00 to 15.00 TDT. Greatest Eclipse 12:11:54.1 UT, magnitude 0.9630.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2026-02-17',
  label: '2026 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2026, dayMonth: 2, dayDay: 17,
  t0UtcHours: 12 - 71.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 71.2,
  be: {
    x:   [0.322033, 0.4827116, -0.0000336, -0.0000049],
    y:   [-0.926964, 0.2355386, 0.0001168, -0.0000033],
    d:   [-11.87930, 0.014049, 0.000002],
    l1:  [0.557719, -0.0001181, -0.0000111],
    l2:  [0.011523, -0.0001175, -0.0000111],
    mu:  [356.51443, 15.001985],
  },
  tanf1: 0.0047320, tanf2: 0.0047085,
  sunSemidiamDeg:  (16 + 11.1 / 60) / 60,   // 16'11.1"
  moonSemidiamDeg: (15 + 32.4 / 60) / 60,   // 15'32.4"
  saros: 121, sarosMember: '61 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (64°43.0'S, 086°45.2'E)
  greatestEclipse: { lat: 64 + 43.0 / 60, hemisphere: -1, lon: 86 + 45.2 / 60, lonHemisphere: 1 },
});
