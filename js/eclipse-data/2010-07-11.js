// ─── Eclipse data: 2010-07-11 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2010Jul11Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 20:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 17.00 to 23.00 TDT. Greatest Eclipse 19:33:31.2 UT, magnitude 1.0580.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2010-07-11',
  label: '2010 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2010, dayMonth: 7, dayDay: 11,
  t0UtcHours: 20 - 66.2 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.2,
  be: {
    x:   [0.074148, 0.5572495, -0.0000272, -0.0000089],
    y:   [-0.717038, -0.1366573, -0.0001119, 0.0000024],
    d:   [22.03570, -0.005341, -0.000005],
    l1:  [0.534422, -0.0000908, -0.0000124],
    l2:  [-0.011657, -0.0000904, -0.0000123],
    mu:  [118.61430, 15.000075],
  },
  tanf1: 0.0045988, tanf2: 0.0045759,
  sunSemidiamDeg:  (15 + 43.9 / 60) / 60,   // 15'43.9"
  moonSemidiamDeg: (16 + 26.6 / 60) / 60,   // 16'26.6"
  saros: 146, sarosMember: '27 of 76',
  uvSign: 1,
  // NASA's Greatest Eclipse point (19°44.8'S, 121°52.4'W)
  greatestEclipse: { lat: 19 + 44.8 / 60, hemisphere: -1, lon: 121 + 52.4 / 60, lonHemisphere: -1 },
});
