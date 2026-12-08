// ─── Eclipse data: 2012-05-20 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2012May20Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 00:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid -3.00 to 3.00 TDT. Greatest Eclipse 23:52:47.0 UT, magnitude 0.9439.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2012-05-20',
  label: '2012 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2012, dayMonth: 5, dayDay: 20,
  t0UtcHours: 0 - 66.7 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.7,
  be: {
    x:   [-0.002272, 0.5031812, 0.0000183, -0.0000057],
    y:   [0.485522, 0.0560536, -0.0001411, -0.0000006],
    d:   [20.22055, 0.008271, -0.000005],
    l1:  [0.566506, -0.0000312, -0.0000097],
    l2:  [0.020247, -0.0000311, -0.0000097],
    mu:  [180.85658, 15.000578],
  },
  tanf1: 0.0046204, tanf2: 0.0045974,
  sunSemidiamDeg:  (15 + 48.1 / 60) / 60,   // 15'48.1"
  moonSemidiamDeg: (14 + 43.3 / 60) / 60,   // 14'43.3"
  saros: 128, sarosMember: '58 of 73',
  uvSign: 1,
  // NASA's Greatest Eclipse point (49°05.6'N, 176°16.4'E)
  greatestEclipse: { lat: 49 + 5.6 / 60, hemisphere: 1, lon: 176 + 16.4 / 60, lonHemisphere: 1 },
});
