// ─── Eclipse data: 2010-01-15 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2010Jan15Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 07:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 4.00 to 10.00 TDT. Greatest Eclipse 07:06:32.8 UT, magnitude 0.9190.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2010-01-15',
  label: '2010 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2010, dayMonth: 1, dayDay: 15,
  t0UtcHours: 7 - 66.0 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.0,
  be: {
    x:   [-0.173224, 0.4845168, -0.0000400, -0.0000047],
    y:   [0.366408, 0.1404924, 0.0001171, -0.0000018],
    d:   [-21.12929, 0.007308, 0.000005],
    l1:  [0.574675, 0.0000372, -0.0000099],
    l2:  [0.028395, 0.0000370, -0.0000099],
    mu:  [282.67114, 14.997584],
  },
  tanf1: 0.0047545, tanf2: 0.0047308,
  sunSemidiamDeg:  (16 + 15.5 / 60) / 60,   // 16'15.5"
  moonSemidiamDeg: (14 + 44.3 / 60) / 60,   // 14'44.3"
  saros: 141, sarosMember: '23 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (1°37.4'N, 069°17.4'E)
  greatestEclipse: { lat: 1 + 37.4 / 60, hemisphere: 1, lon: 69 + 17.4 / 60, lonHemisphere: 1 },
});
