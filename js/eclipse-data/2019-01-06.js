// ─── Eclipse data: 2019-01-06 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2019Jan06Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 02:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid -1.00 to 5.00 TDT. Greatest Eclipse 01:41:28.8 UT, magnitude 0.7146.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2019-01-06',
  label: '2019 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2019, dayMonth: 1, dayDay: 6,
  t0UtcHours: 2 - 68.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.9,
  be: {
    x:   [0.128366, 0.5082368, -0.0000162, -0.0000058],
    y:   [1.144020, 0.0084234, 0.0001035, -0.0000000],
    d:   [-22.54493, 0.004848, 0.000006],
    l1:  [0.572720, 0.0000575, -0.0000101],
    l2:  [0.026431, 0.0000572, -0.0000100],
    mu:  [208.61531, 14.996737],
  },
  tanf1: 0.0047562, tanf2: 0.0047325,
  sunSemidiamDeg:  (16 + 15.9 / 60) / 60,   // 16'15.9"
  moonSemidiamDeg: (14 + 50.4 / 60) / 60,   // 14'50.4"
  saros: 122, sarosMember: '58 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (67°00.0'N, 154°00.0'E)
  greatestEclipse: { lat: 67 + 0.0 / 60, hemisphere: 1, lon: 154 + 0.0 / 60, lonHemisphere: 1 },
});
