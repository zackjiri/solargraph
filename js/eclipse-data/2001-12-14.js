// ─── Eclipse data: 2001-12-14 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2001Dec14Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 21:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 18.00 to 24.00 TDT. Greatest Eclipse 20:51:56.8 UT, magnitude 0.9681.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2001-12-14',
  label: '2001 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2001, dayMonth: 12, dayDay: 14,
  t0UtcHours: 21 - 64.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.3,
  be: {
    x:   [0.123687, 0.5289479, 0.0000021, -0.0000079],
    y:   [0.394625, -0.0813023, 0.0001457, 0.0000012],
    d:   [-23.25180, -0.002055, 0.000006],
    l1:  [0.559528, 0.0001185, -0.0000111],
    l2:  [0.013324, 0.0001179, -0.0000110],
    mu:  [136.27827, 14.996415],
  },
  tanf1: 0.0047508, tanf2: 0.0047272,
  sunSemidiamDeg:  (16 + 14.9 / 60) / 60,   // 16'14.9"
  moonSemidiamDeg: (15 + 30.3 / 60) / 60,   // 15'30.3"
  saros: 132, sarosMember: '45 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (0°38.1'N, 130°42.1'W)
  greatestEclipse: { lat: 0 + 38.1 / 60, hemisphere: 1, lon: 130 + 42.1 / 60, lonHemisphere: -1 },
});
