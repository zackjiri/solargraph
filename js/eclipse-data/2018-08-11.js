// ─── Eclipse data: 2018-08-11 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2018Aug11Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 10:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 7.00 to 13.00 TDT. Greatest Eclipse 09:46:19.2 UT, magnitude 0.7368.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2018-08-11',
  label: '2018 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2018, dayMonth: 8, dayDay: 11,
  t0UtcHours: 10 - 68.7 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 68.7,
  be: {
    x:   [0.367498, 0.5684941, -0.0000477, -0.0000096],
    y:   [1.093921, -0.1262929, -0.0001598, 0.0000021],
    d:   [15.21674, -0.012076, -0.000003],
    l1:  [0.531717, 0.0000338, -0.0000128],
    l2:  [-0.014369, 0.0000336, -0.0000127],
    mu:  [328.69614, 15.003078],
  },
  tanf1: 0.0046127, tanf2: 0.0045897,
  sunSemidiamDeg:  (15 + 46.8 / 60) / 60,   // 15'46.8"
  moonSemidiamDeg: (16 + 40.0 / 60) / 60,   // 16'40.0"
  saros: 155, sarosMember: '6 of 71',
  uvSign: 1,
  // NASA's Greatest Eclipse point (70°00.0'N, 174°00.0'E)
  greatestEclipse: { lat: 70 + 0.0 / 60, hemisphere: 1, lon: 174 + 0.0 / 60, lonHemisphere: 1 },
});
