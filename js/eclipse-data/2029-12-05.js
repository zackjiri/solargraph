// ─── Eclipse data: 2029-12-05 partial solar eclipse ────────────────────────────────────────
// Besselian elements: https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2029Dec05Pbeselm.html
// Written by tools/eclipse-import.py from that page. t0 = 15:00:00.0 TDT; each element is a0 + a1*t + a2*t^2
// + a3*t^3, t = hours since t0, valid 12.00 to 18.00 TDT. Greatest Eclipse 15:02:44.9 UT, magnitude 0.8910.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2029-12-05',
  label: '2029 Partial Solar Eclipse',
  type: 'partial',   // global type of the event's path on Earth, independent of what's visible from any one location
  year: 2029, dayMonth: 12, dayDay: 5,
  t0UtcHours: 15 - 72.5 / 3600,   // t0 TDT - deltaT -> UT
  deltaTSec: 72.5,
  be: {
    x:   [-0.063748, 0.5766308, -0.0000036, -0.0000092],
    y:   [-1.059709, -0.0140158, 0.0002296, 0.0000000],
    d:   [-22.44545, -0.005054, 0.000006],
    l1:  [0.540641, 0.0000699, -0.0000129],
    l2:  [-0.005469, 0.0000695, -0.0000128],
    mu:  [47.30986, 14.997174],
  },
  tanf1: 0.0047446, tanf2: 0.0047209,
  sunSemidiamDeg:  (16 + 13.8 / 60) / 60,   // 16'13.8"
  moonSemidiamDeg: (16 + 34.3 / 60) / 60,   // 16'34.3"
  saros: 123, sarosMember: '54 of 70',
  uvSign: 1,
  // NASA's Greatest Eclipse point (68°00.0'S, 136°00.0'E)
  greatestEclipse: { lat: 68 + 0.0 / 60, hemisphere: -1, lon: 136 + 0.0 / 60, lonHemisphere: 1 },
});
