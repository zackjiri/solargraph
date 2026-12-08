// ─── Eclipse data: 2021-12-04 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2021Dec04Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 08:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 5.00 to 11.00 TDT. Greatest Eclipse 07:33:28.2 UT, magnitude 1.0367.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2021-12-04',
  label: '2021 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2021, dayMonth: 12, dayDay: 4,
  t0UtcHours: 8 - 69.8 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 69.8,
  be: {
    x:   [0.025194, 0.5683012, 0.0000400, -0.0000092],
    y:   [-0.983559, -0.1315136, 0.0002212, 0.0000024],
    d:   [-22.27472, -0.005178, 0.000006],
    l1:  [0.537804, -0.0000160, -0.0000131],
    l2:  [-0.008292, -0.0000160, -0.0000131],
    mu:  [302.45218, 14.997278],
  },
  tanf1: 0.0047434, tanf2: 0.0047198,
  sunSemidiamDeg:  (16 + 13.6 / 60) / 60,   // 16'13.6"
  moonSemidiamDeg: (16 + 44.7 / 60) / 60,   // 16'44.7"
  saros: 152, sarosMember: '13 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (76°47.0'S, 046°09.7'W)
  greatestEclipse: { lat: 76 + 47.0 / 60, hemisphere: -1, lon: 46 + 9.7 / 60, lonHemisphere: -1 },
});
