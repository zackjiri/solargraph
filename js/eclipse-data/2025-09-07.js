// ─── Eclipse data: 2025-09-07 total lunar eclipse ──────────────────────────────────────────────
// Source: F. Espenak, NASA GSFC, "Total Lunar Eclipse of 2025 Sep 07"
// https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2025Sep07T.pdf (Danjon's rule, VSOP87/ELP2000-85).
// NASA publishes no polynomial elements for lunar eclipses; the figure's numbers are what the
// engine (js/render-eclipse-lunar.js) needs: the contact times, the radii of Earth's shadow, the
// Moon's least distance from the shadow axis (Axis) and its semi-diameter fix how far the Moon's
// centre is from the shadow's centre at any time, so every contact falls exactly on NASA's time.
// The Moon's place in the sky, its tilt and libration come from the Night Sky model.
// t (the slider) is hours since greatest eclipse, in UT.
window.ECLIPSE_EVENTS = window.ECLIPSE_EVENTS || [];
window.ECLIPSE_EVENTS.push({
  id: '2025-09-07',
  kind: 'lunar',
  label: '2025 Total Lunar Eclipse',
  type: 'total',
  year: 2025, dayMonth: 9, dayDay: 7,
  t0UtcHours: 18 + 11 / 60 + 43.1 / 3600,   // greatest eclipse 18:12:57.9 TD = 18:11:43.1 UT
  deltaTSec: 75,
  contactsUt: { p1: '15:28:21', u1: '16:27:02', u2: '17:30:41', u3: '18:52:47', u4: '19:56:26', p4: '20:55:00' },
  penRadiusDeg: 1.2655,   // Earth's penumbra, geocentric, at greatest eclipse
  umbRadiusDeg: 0.7364,   // Earth's umbra
  axisDeg: 0.2720,        // the Moon's centre from the shadow axis at greatest eclipse
  gamma: -0.2752,
  penMag: 2.3440, umbMag: 1.3619,
  saros: 128, sarosMember: '41 of 71',
  // geocentric, at greatest eclipse
  moon: { ra: '23h06m40.4s', dec: '-06°00\'08.9"', sdDeg: (16 + 9.8 / 60) / 60, hpDeg: (59 + 19.1 / 60) / 60 },
  sun:  { ra: '11h06m09.1s', dec: '+05°45\'47.5"', sdDeg: (15 + 52.4 / 60) / 60, hpDeg: 8.7 / 3600 },
  // the Moon in the zenith at greatest eclipse (NASA's catalog, whole degrees); the Catalog's
  // "Greatest" location and the map's mark use it
  greatestEclipse: { lat: 6, hemisphere: -1, lon: 87, lonHemisphere: 1 },
});
