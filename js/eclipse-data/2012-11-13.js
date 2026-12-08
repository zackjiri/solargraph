// ─── Eclipse data: 2012-11-13 total solar eclipse ──────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2012Nov13Tbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 22:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 19.00 to 25.00 TDT. Greatest Eclipse 22:11:48.4 UT, magnitude 1.0500.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2012-11-13',
  label: '2012 Total Solar Eclipse',
  type: 'total',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2012, dayMonth: 11, dayDay: 13,
  t0UtcHours: 22 - 66.8 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 66.8,
  be: {
    x:   [-0.183741, 0.5743387, 0.0000350, -0.0000097],
    y:   [-0.346760, -0.0940698, 0.0001483, 0.0000015],
    d:   [-18.24755, -0.010602, 0.000004],
    l1:  [0.537464, -0.0000229, -0.0000130],
    l2:  [-0.008650, -0.0000228, -0.0000130],
    mu:  [153.89781, 14.999868],
  },
  tanf1: 0.0047255, tanf2: 0.0047020,
  sunSemidiamDeg:  (16 + 9.9 / 60) / 60,   // 16'09.9"
  moonSemidiamDeg: (16 + 42.4 / 60) / 60,   // 16'42.4"
  saros: 133, sarosMember: '45 of 72',
  uvSign: 1,
  // NASA's Greatest Eclipse point (39°57.4'S, 161°20.2'W)
  greatestEclipse: { lat: 39 + 57.4 / 60, hemisphere: -1, lon: 161 + 20.2 / 60, lonHemisphere: -1 },
});
