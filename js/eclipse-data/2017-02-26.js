// ─── Eclipse data: 2017-02-26 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2017Feb26Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 15:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 12.00 to 18.00 TDT. Greatest Eclipse 14:53:24.6 UT, magnitude 0.9922.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2017-02-26',
  label: '2017 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2017, dayMonth: 2, dayDay: 26,
  t0UtcHours: 15 - 68.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.3,
  be: {
    x:   [0.175935, 0.5253547, -0.0000062, -0.0000074],
    y:   [-0.425555, 0.1532535, 0.0000792, -0.0000021],
    d:   [-8.49165, 0.015261, 0.000002],
    l1:  [0.552489, -0.0001257, -0.0000115],
    l2:  [0.006300, -0.0001251, -0.0000115],
    mu:  [41.79895, 15.003085],
  },
  tanf1: 0.0047219, tanf2: 0.0046984,
  sunSemidiamDeg:  (16 + 9.0 / 60) / 60,   // 16'09.0"
  moonSemidiamDeg: (15 + 47.8 / 60) / 60,   // 15'47.8"
  saros: 140, sarosMember: '29 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (34°40.8'S, 031°11.5'W)
  greatestEclipse: { lat: 34 + 40.8 / 60, hemisphere: -1, lon: 31 + 11.5 / 60, lonHemisphere: -1 },
});
