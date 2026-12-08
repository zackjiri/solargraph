// ─── Eclipse data: 2023-04-20 hybrid solar eclipse ─────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2023Apr20Hbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 04:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 1.00 to 7.00 TDT. Greatest Eclipse 04:16:44.8 UT, magnitude 1.0132.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2023-04-20',
  label: '2023 Hybrid Solar Eclipse',
  type: 'hybrid',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2023, dayMonth: 4, dayDay: 20,
  t0UtcHours: 4 - 70.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 70.3,
  be: {
    x:   [0.026967, 0.4950173, 0.0000137, -0.0000072],
    y:   [-0.427322, 0.2441985, -0.0000494, -0.0000037],
    d:   [11.41179, 0.013741, -0.000002],
    l1:  [0.546803, 0.0001216, -0.0000116],
    l2:  [0.000662, 0.0001210, -0.0000115],
    mu:  [240.24289, 15.003411],
  },
  tanf1: 0.0046549, tanf2: 0.0046318,
  sunSemidiamDeg:  (15 + 55.4 / 60) / 60,   // 15'55.4"
  moonSemidiamDeg: (15 + 53.6 / 60) / 60,   // 15'53.6"
  saros: 129, sarosMember: '52 of 80',
  uvSign: 1,
  // NASA's Greatest Eclipse point (9°35.7'S, 125°46.8'E)
  greatestEclipse: { lat: 9 + 35.7 / 60, hemisphere: -1, lon: 125 + 46.8 / 60, lonHemisphere: 1 },
});
