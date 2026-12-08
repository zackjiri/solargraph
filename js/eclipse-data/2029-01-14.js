// ─── Eclipse data: 2029-01-14 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2029Jan14Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 17:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 14.00 to 20.00 TDT. Greatest Eclipse 17:12:34.7 UT, magnitude 0.8714.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2029-01-14',
  label: '2029 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2029, dayMonth: 1, dayDay: 14,
  t0UtcHours: 17 - 72.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 72.2,
  be: {
    x:   [-0.407345, 0.5081627, -0.0000396, -0.0000077],
    y:   [0.981051, 0.1455276, 0.0000923, -0.0000020],
    d:   [-21.16301, 0.007240, 0.000006],
    l1:  [0.562665, 0.0001189, -0.0000108],
    l2:  [0.016445, 0.0001183, -0.0000108],
    mu:  [72.69289, 14.997629],
  },
  tanf1: 0.0047541, tanf2: 0.0047304,
  sunSemidiamDeg:  (16 + 15.6 / 60) / 60,   // 16'15.6"
  moonSemidiamDeg: (15 + 20.6 / 60) / 60,   // 15'20.6"
  saros: 151, sarosMember: '15 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (64°00.0'N, 114°00.0'W)
  greatestEclipse: { lat: 64 + 0.0 / 60, hemisphere: 1, lon: 114 + 0.0 / 60, lonHemisphere: -1 },
});
