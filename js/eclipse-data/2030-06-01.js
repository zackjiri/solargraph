// ─── Eclipse data: 2030-06-01 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2030Jun01Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 06:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 3.00 to 9.00 TDT. Greatest Eclipse 06:27:55.6 UT, magnitude 0.9443.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2030-06-01',
  label: '2030 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2030, dayMonth: 6, dayDay: 1,
  t0UtcHours: 6 - 76.9 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 76.9,
  be: {
    x:   [-0.269346, 0.5056356, 0.0000191, -0.0000058],
    y:   [0.551976, 0.0210146, -0.0001586, -0.0000001],
    d:   [22.06130, 0.005582, -0.000006],
    l1:  [0.566149, -0.0000130, -0.0000097],
    l2:  [0.019911, -0.0000129, -0.0000097],
    mu:  [270.53992, 14.999707],
  },
  tanf1: 0.0046120, tanf2: 0.0045890,
  sunSemidiamDeg:  (15 + 46.4 / 60) / 60,   // 15'46.4"
  moonSemidiamDeg: (14 + 42.7 / 60) / 60,   // 14'42.7"
  saros: 128, sarosMember: '59 of 73',
  uvSign: 1,
  // NASA's Greatest Eclipse point (56°31.5'N, 080°04.5'E)
  greatestEclipse: { lat: 56 + 31.5 / 60, hemisphere: 1, lon: 80 + 4.5 / 60, lonHemisphere: 1 },
});
