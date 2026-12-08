// ─── Eclipse data: 2002-06-10 annular solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2002Jun10Abeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 00:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid -3.00 to 3.00 TDT. Greatest Eclipse 23:44:17.4 UT, magnitude 0.9962.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2002-06-10',
  label: '2002 Annular Solar Eclipse',
  type: 'annular',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2002, dayMonth: 6, dayDay: 10,
  t0UtcHours: 0 - 64.3 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 64.3,
  be: {
    x:   [0.093963, 0.5274540, 0.0000403, -0.0000071],
    y:   [0.219018, 0.0931900, -0.0001593, -0.0000013],
    d:   [23.05547, 0.002795, -0.000006],
    l1:  [0.551656, -0.0001232, -0.0000108],
    l2:  [0.005491, -0.0001225, -0.0000107],
    mu:  [180.13342, 14.999263],
  },
  tanf1: 0.0046054, tanf2: 0.0045824,
  sunSemidiamDeg:  (15 + 45.1 / 60) / 60,   // 15'45.1"
  moonSemidiamDeg: (15 + 27.1 / 60) / 60,   // 15'27.1"
  saros: 137, sarosMember: '35 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (34°32.9'N, 178°37.1'W)
  greatestEclipse: { lat: 34 + 32.9 / 60, hemisphere: 1, lon: 178 + 37.1 / 60, lonHemisphere: -1 },
});
