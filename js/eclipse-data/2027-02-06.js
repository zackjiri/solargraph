// ─── Eclipse data: 2027-02-06 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2027Feb06Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 16:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 13.00 to 19.00 TDT. Greatest Eclipse 15:59:35.7 UT, magnitude 0.9281.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2027-02-06',
  label: '2027 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2027, dayMonth: 2, dayDay: 6,
  t0UtcHours: 16 - 71.6 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 71.6,
  be: {
    x:   [0.111743, 0.4664823, -0.0000325, -0.0000032],
    y:   [-0.273277, 0.2031840, 0.0001025, -0.0000025],
    d:   [-15.54794, 0.012383, 0.000004],
    l1:  [0.571927, -0.0000653, -0.0000101],
    l2:  [0.025661, -0.0000650, -0.0000100],
    mu:  [56.49306, 15.000512],
  },
  tanf1: 0.0047426, tanf2: 0.0047190,
  sunSemidiamDeg:  (16 + 13.1 / 60) / 60,   // 16'13.1"
  moonSemidiamDeg: (14 + 50.2 / 60) / 60,   // 14'50.2"
  saros: 131, sarosMember: '51 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (31°18.2'S, 048°28.1'W)
  greatestEclipse: { lat: 31 + 18.2 / 60, hemisphere: -1, lon: 48 + 28.1 / 60, lonHemisphere: -1 },
});
