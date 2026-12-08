// ─── Eclipse data: 2016-09-01 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2016Sep01Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 09:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 6.00 to 12.00 TDT. Greatest Eclipse 09:06:53.9 UT, magnitude 0.9736.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2016-09-01',
  label: '2016 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2016, dayMonth: 9, dayDay: 1,
  t0UtcHours: 9 - 68.1 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.1,
  be: {
    x:   [-0.161398, 0.5040619, -0.0000213, -0.0000063],
    y:   [-0.299654, -0.1481516, -0.0000259, 0.0000018],
    d:   [8.06331, -0.014802, -0.000002],
    l1:  [0.557947, 0.0001116, -0.0000105],
    l2:  [0.011731, 0.0001110, -0.0000104],
    mu:  [315.03156, 15.004543],
  },
  tanf1: 0.0046340, tanf2: 0.0046109,
  sunSemidiamDeg:  (15 + 51.0 / 60) / 60,   // 15'51.0"
  moonSemidiamDeg: (15 + 12.4 / 60) / 60,   // 15'12.4"
  saros: 135, sarosMember: '39 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (10°40.9'S, 037°45.7'E)
  greatestEclipse: { lat: 10 + 40.9 / 60, hemisphere: -1, lon: 37 + 45.7 / 60, lonHemisphere: 1 },
});
