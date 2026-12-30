// ── Night Sky Planetarium: fireworks at New Year's midnight (with Atoll) ──────────────────────────
// At 0:00 of 1 January, in the time shown (Location's Time zone), a low fan of white brushes and red
// comets is fired from the ring's islet at azimuth 29.5, 1.3 km away, and with it three golden trails
// rise and burst over it into round shells. Then a quick run of small bursts of many colours, and two
// huge blue ones high above them, which light up the sea and the land. The finale: three wide white palms
// over a red glow, and a salvo which grows together into one white wall and falls apart into glitter.
// Everything is a shot with one law of flight (_nsFwAt):
// fast at first, slowed by the air, drooping a little, never at rest, and out while it still flies; its
// tail flies after its head. No two fly alike: each has its own aim, strength, delay, arc and corkscrew.
// The bursts and the trails leave smoke, which drifts away and is seen where a burst lights it. The show runs in real time, whatever the speed of Play, slowed by
// NS_FW_PACE: from this far it looks slow and large. All its times below are before the slowing.
//  - When (_nsFwWatch): Play passes the midnight, or the time is set into its first minute.
//  - Everything is worked out from the time since the start, in metres in an upright plane at the
//    islet: x to the right, y above the sea (_nsFwPaint). It is drawn twice: into the sky, and into a
//    small picture (tFw), which the sea's shader mirrors in its waves (NS_FW_MIRROR).
// None with the system's reduced motion, except in the New Year macro (render-newyear.js), which was started for them.
const NS_FW_AZ = 29.5, NS_FW_DIST = 1290, NS_FW_END = 23, NS_FW_PACE = 0.72;   // deg, metres, seconds
const NS_FW_HALF = 350, NS_FW_TOP = 700, NS_FW_W = 768, NS_FW_H = 768, NS_FW_GAIN = 7, NS_FW_TREES = 7;   // the picture: x to +-HALF, y to TOP (m), px
const NS_FW_RED = [255, 62, 58], NS_FW_GOLD = [255, 178, 74], NS_FW_WHITE = [255, 240, 214], NS_FW_BLUE = [84, 100, 255], NS_FW_GREEN = [70, 235, 120], NS_FW_VIOLET = [190, 90, 255], NS_FW_PINK = [255, 110, 170];
// The fan: foot x, tip x, tip y of each comet (m); when the comets are fired, and when the brushes (s)
const NS_FW_FAN = [[-42, -122, 40], [-30, -92, 58], [-20, -62, 74], [-9, -28, 84], [3, 6, 92], [15, 42, 84], [27, 78, 74], [40, 110, 58], [52, 142, 40]];
const NS_FW_COMETS = [0, 2.4, 6.9, 10.6, 13.6], NS_FW_BRUSHES = [0, 1.2, 2.4, 3.6, 5.2, 6.9, 8, 10.6, 11.7, 12.6, 13.2, 13.8, 14.4];
// The shells: foot x, burst x and y, when it bursts (s), how far its stars fly (m), the kind, its colour
const NS_FW_SHELLS = [
  [-6, -84, 184, 3, 64, 'round', NS_FW_BLUE], [3, 3, 234, 2.7, 82, 'round', NS_FW_BLUE], [12, 88, 188, 3.3, 64, 'round', NS_FW_RED],
  [-20, -62, 150, 5.5, 40, 'quick', NS_FW_GREEN], [27, 70, 172, 5.8, 44, 'quick', NS_FW_VIOLET], [3, -6, 140, 6.1, 38, 'quick', NS_FW_GOLD], [-30, -112, 176, 6.4, 42, 'quick', NS_FW_RED], [40, 120, 142, 6.65, 40, 'quick', NS_FW_BLUE],
  [-9, -108, 400, 7, 208, 'grand', NS_FW_BLUE], [15, 34, 178, 7.5, 44, 'quick', NS_FW_GREEN], [-20, -44, 164, 7.8, 42, 'quick', NS_FW_PINK], [15, 110, 432, 8.1, 214, 'grand', NS_FW_BLUE], [40, 104, 168, 8.4, 42, 'quick', NS_FW_GOLD], [-30, -96, 148, 8.7, 40, 'quick', NS_FW_VIOLET],
  [-30, -170, 366, 10.6, 160, 'palm'], [3, 0, 424, 10.9, 172, 'palm'], [40, 170, 372, 11.2, 160, 'palm'],
  [-20, -58, 120, 10.7, 62, 'quick', NS_FW_RED], [27, 62, 126, 10.95, 62, 'quick', NS_FW_RED], [3, 2, 146, 11.2, 70, 'quick', NS_FW_RED],
  [3, 0, 250, 13.6, 190, 'salvo'], [-20, -120, 222, 13.75, 150, 'salvo'], [27, 122, 226, 13.88, 150, 'salvo'], [-9, -62, 330, 14, 160, 'salvo'], [15, 70, 336, 14.12, 160, 'salvo'],
  [-30, -172, 300, 14.24, 140, 'salvo'], [40, 176, 304, 14.35, 140, 'salvo'], [3, 4, 310, 14.5, 205, 'crown'],
  // round them, denser and denser: red in the middle, green on the left, violet on the right, gold between
  [3, -6, 150, 9.3, 62, 'cluster', NS_FW_RED], [-30, -136, 176, 9.7, 54, 'cluster', NS_FW_GREEN], [40, 138, 180, 10, 54, 'cluster', NS_FW_VIOLET], [-42, -188, 146, 10.3, 46, 'quick', NS_FW_GOLD], [52, 186, 142, 10.5, 46, 'quick', NS_FW_GOLD],
  [-30, -152, 196, 11.45, 58, 'cluster', NS_FW_GREEN], [40, 154, 200, 11.65, 58, 'cluster', NS_FW_VIOLET], [-20, -84, 128, 11.85, 44, 'quick', NS_FW_GOLD], [15, 24, 160, 12, 66, 'cluster', NS_FW_RED], [27, 98, 130, 12.2, 44, 'quick', NS_FW_GOLD],
  [-42, -204, 150, 12.35, 54, 'cluster', NS_FW_GREEN], [52, 206, 156, 12.5, 54, 'cluster', NS_FW_VIOLET], [-9, -46, 176, 12.65, 66, 'cluster', NS_FW_RED], [27, 74, 196, 12.8, 46, 'quick', NS_FW_GOLD], [-30, -124, 118, 12.9, 44, 'quick', NS_FW_PINK], [40, 134, 120, 13, 44, 'quick', NS_FW_BLUE],
  [-20, -90, 206, 13.1, 46, 'quick', NS_FW_GOLD], [15, 36, 122, 13.2, 48, 'quick', NS_FW_GOLD], [3, 0, 170, 13.35, 76, 'cluster', NS_FW_RED],
  [-42, -222, 160, 14.05, 56, 'cluster', NS_FW_GREEN], [52, 224, 164, 14.2, 56, 'cluster', NS_FW_VIOLET], [-9, -40, 124, 14.9, 72, 'cluster', NS_FW_RED], [15, 46, 130, 15.3, 72, 'cluster', NS_FW_RED], [3, 0, 150, 16, 84, 'cluster', NS_FW_RED]];
// Of each kind: how long it rises (s, 0: from the start of the show); its flash: how wide (in R), how
// bright, how fast it goes; the sky lit wide round it: the same and the colour; what it throws on the
// sea and the land: how much, how fast it goes, its colour
const NS_FW_KINDS = {
  round: { rise: 0, flash: [1.4, 0.6, 3.5], light: [0.011, 1.3, [1, 0.95, 0.9]] },
  quick: { rise: 1.3, flash: [1.8, 0.9, 5], light: [0.009, 3, null] },
  cluster: { rise: 1.4, flash: [2, 0.55, 1.5], light: [0.008, 1.5, null] },
  grand: { rise: 3.2, flash: [1.5, 1, 2.2], sky: [4, 0.42, 0.8, NS_FW_VIOLET], light: [0.045, 0.75, [0.75, 0.6, 1.25]] },
  palm: { rise: 2.6, flash: [1.2, 0.7, 2.5], light: [0.02, 0.9, [1, 0.9, 0.75]] },
  salvo: { rise: 1.8, flash: [1.1, 0.7, 1.6], light: [0.012, 0.6, [1, 0.96, 0.9]] },
  crown: { rise: 1.8, flash: [1.3, 0.9, 1.3], sky: [3.6, 0.45, 0.55, NS_FW_WHITE], light: [0.03, 0.5, [1, 0.96, 0.9]] },
};
// The smoke: its picture reaches x to +-SX, y to SY (m), and is SN px wide and high; how many puffs a burst
// leaves; the wind (m/s)
const NS_FW_SX = 420, NS_FW_SY = 760, NS_FW_SN = 320, NS_FW_WIND = 5;
const NS_FW_PUFFS = { round: 4, quick: 1, cluster: 3, grand: 6, palm: 5, salvo: 3, crown: 5 };
const _nsFw = { t0: null, jd: null, cv: null, shots: null, puffs: null, smoke: null, sprites: null, light: [0, 0, 0] };

function _nsFwOn() { return _nsFw.t0 !== null; }
function _nsFwT() { return NS_FW_PACE * (performance.now() - _nsFw.t0) / 1000; }
function _nsFwStart() { if (!_nsStarsCalm.matches || typeof _nyr !== 'undefined' && _nyr.on) _nsFw.t0 = performance.now(); }
// At every change of the time (_nightSkySyncControls)
function _nsFwWatch() {
  const F = _nsFw, jd = _skyToJulianDateUT(nightSkyYear, nightSkyMonth, nightSkyDay, nightSkyHourUT) + (typeof timeZoneHours !== 'undefined' ? timeZoneHours : 0) / 24, was = F.jd;
  if (jd === was) return;
  F.jd = jd;
  const since = (jd - _skyToJulianDateUT(_skyFromJulianDateUT(jd + 1e-8).year, 1, 1, 0)) * 86400, before = was === null ? -1 : since - (jd - was) * 86400;   // s since the midnight
  if (_nightSkyAnimActive ? before < -0.001 && since >= -0.001 && since < 86400 : since >= -0.001 && since < 60 && !(before >= -0.001 && before < 60)) { if (!_nsFwOn()) _nsFwStart(); }
  else if (_nsFwOn() && !_nightSkyAnimActive && (since < -0.001 || since >= 60)) F.t0 = null;   // the time was moved elsewhere
}

// All the shots of the show, the same every time: x, y where from; dx, dy how far; t0, life, tail (s);
// k: the slowing by the air, sag: the droop; c: colour, w: width (m), a: brightness, head: its light (m);
// fade: the share of its life in which it goes out; dot: a point of this radius (m) flies in front;
// glint: it glitters while it goes out; bend, wob, turns, ph: its arc and its corkscrew, in shares of the way;
// flick: how much its light flickers; sparks: how many its tail sheds in a second; n: the pieces its tail is drawn in
function _nsFwShots() {
  let s = 20270101; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, L = [], pm = (v) => v * (2 * rnd() - 1);   // pm: by chance from -v to v
  const add = (x, y, dx, dy, t0, life, tail, c, w, a, o) => L.push(Object.assign({ x, y, dx, dy, t0, life, tail, c, w, a, k: 1.9, sag: 0.12, head: 0, fade: 0.4, dot: 0, glint: 0, bend: 0, wob: 0, turns: 0, ph: 0, sparks: 0, n: 4, flick: 0 }, o));
  NS_FW_FAN.forEach(([x0, x1, y1], i) => {
    const dir = Math.atan2(x1 - x0, y1), far = Math.hypot(x1 - x0, y1);
    for (const t0 of NS_FW_COMETS) {
      const b = dir + pm(0.1), q = far * (1 + pm(0.17));
      add(x0, 0, q * Math.sin(b), 1.15 * q * Math.cos(b), t0 + 0.28 * rnd(), 3.4 * (1 + pm(0.15)), 1.6 * (1 + pm(0.3)), NS_FW_RED, 0.8 * (1 + pm(0.2)), 0.75 + pm(0.2),
        { k: 1.6 + pm(0.25), sag: 0.13 + pm(0.02), head: 6.5 + pm(1.5), bend: pm(0.05), wob: 0.004 + 0.006 * rnd(), turns: 2 + 3 * rnd(), ph: 6.28 * rnd(), sparks: 12, n: 9 });
    }
    for (const t0 of NS_FW_BRUSHES) {
      const aim = 0.7 * dir + pm(0.1), far = 30 + 14 * rnd(), late = 0.2 * rnd();   // each brush of a volley on its own
      for (let j = 0; j < 7; j++) {
        const b = aim + 0.34 * (j / 6 - 0.5) + pm(0.05), q = far * (0.75 + 0.4 * rnd());
        add(x0, 0, q * Math.sin(b), q * Math.cos(b), t0 + late + 0.14 * rnd(), 1.5 + 0.6 * rnd(), 0.6, NS_FW_WHITE, 0.7, 0.65 + 0.3 * rnd(), { bend: pm(0.07) });
      }
    }
  });
  // n stars fly to all sides of a ball of the radius R, seen from the side: most of them near its rim. No
  // ball is perfect: it is pushed out of shape (form), and each star has its own strength, start, brakes,
  // curl, length, thickness and end; one in nine is weak and falls short
  let form = null;
  const shape = () => { const q = [1, 2, 3, 5].map((n, i) => [n, [0.07, 0.06, 0.05, 0.04][i] * (0.4 + 0.6 * rnd()), 6.28 * rnd()]); form = (a) => q.reduce((s, [n, k, ph]) => s + k * Math.cos(n * a + ph), 1); };
  const ball = (x, y, R, n, tb, life, tail, c, w, o, rim) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + pm(0.55), weak = rnd() < 0.11, u = Object.assign({ k: 1.9, sag: 0.12 }, o), white = c === NS_FW_WHITE && R > 50;
      const r = R * Math.min(1.12, form(a) * (rim ? 0.9 + 0.2 * rnd() : Math.sqrt(1 - Math.pow(0.94 * rnd(), 2)) * ((white ? 0.6 : 0.76) + (white ? 0.48 : 0.3) * rnd()))) * (weak ? 0.45 + 0.3 * rnd() : 1);
      add(x + pm(0.03 * R), y + pm(0.03 * R), r * Math.cos(a), r * Math.sin(a), tb + 0.16 * rnd() * rnd(), life * (weak ? 0.5 + 0.3 * rnd() : 0.78 + 0.44 * rnd()), tail * (0.5 + rnd()), c, w * (0.65 + 0.7 * rnd()), 0.45 + 0.55 * rnd(), Object.assign(u, {
        k: u.k * (0.78 + 0.27 * rnd()), sag: u.sag * (0.65 + 0.4 * rnd()), bend: pm(white ? 0.15 : 0.085), wob: (white ? 0.045 : 0.022) * rnd() * rnd(), turns: 0.6 + 1.8 * rnd(), n: white ? 7 : 4, ph: 6.28 * rnd(), flick: white ? 0.55 * rnd() : 0.25 * rnd(), sparks: white && rnd() < 0.22 ? 5 : 0 }));
    }
  };
  NS_FW_SHELLS.forEach(([x0, x1, y1, tb, R, kind, col]) => {
    const rise = NS_FW_KINDS[kind].rise ? NS_FW_KINDS[kind].rise * (1 + pm(0.1)) : tb - 0.45 * rnd(), grand = kind === 'grand', quick = kind === 'quick', cluster = kind === 'cluster', thin = quick || cluster || kind === 'salvo' || kind === 'crown';
    // the arc and the corkscrew end in the place of the burst
    add(x0, 0, x1 - x0, y1, tb - rise, rise, (thin ? 0.4 : 1.4) * (1 + pm(0.25)), NS_FW_GOLD, thin ? 0.6 : grand ? 1.7 : 1.2 + pm(0.2), thin ? 0.5 : 0.75, { k: 0.8 + pm(0.15), sag: 0, head: thin ? 0 : (grand ? 10 : 7) + pm(1.5), lit: true,
      bend: (rnd() < 0.5 ? -1 : 1) * (0.02 + 0.035 * rnd()), wob: 0.002 + 0.003 * rnd(), turns: 2.5 + 3 * rnd(), ph: 6.28 * rnd(), sparks: thin ? 8 : grand ? 34 : 26, n: thin ? 5 : 14 });
    shape();
    if (quick) ball(x1, y1, R, 46, tb, 1.15, 0.35, col, 1.3, { k: 2.6, sag: 0.08, fade: 0.5 });
    else if (cluster) for (let i = 0; i < 11; i++) {   // one shell falls apart into many small bursts
      const a = i * 2.39996 + rnd(), d = R * Math.sqrt((i + 0.4) / 11);
      shape();
      ball(x1 + d * Math.cos(a), y1 + 0.8 * d * Math.sin(a), R * (0.26 + 0.12 * rnd()), 11, tb + 0.45 * rnd(), 1.7, 0.35, col, 1.7, { k: 2.6, sag: 0.08, fade: 0.6 });
    } else if (grand) {
      ball(x1, y1, R, 190, tb, 6.5, 0.5, col, 1.4, { k: 3.4, sag: 0.045, fade: 0.65, dot: 2.3 });
      ball(x1, y1, 0.5 * R, 80, tb, 2.6, 0.7, NS_FW_PINK, 1.6, { k: 2.6, sag: 0.08, fade: 0.6 });
    } else if (kind === 'palm') ball(x1, y1, R, 100, tb, 4.2, 1.5, NS_FW_WHITE, 1.8, { k: 2.6, sag: 0.08, fade: 0.5 });
    else if (thin) ball(x1, y1, R, 84, tb, 5.5, 0.9, NS_FW_WHITE, 1.7, { k: 3, sag: 0.06, fade: 0.75, dot: 1.1, glint: 1 });
    else {
      ball(x1, y1, R, 64, tb, 3.4, 0.8, NS_FW_WHITE, 0.9);
      ball(x1, y1, 1.02 * R, 32, tb, 2.8, 0.2, col, 1.5, {}, true);
    }
  });
  return L;
}
// The law of flight: where (m) the shot o is at the share e (0..1) of its life
function _nsFwAt(o, e) {
  const u = (1 - Math.exp(-o.k * e)) / (1 - Math.exp(-o.k)), side = 4 * e * (1 - e) * (o.bend + o.wob * Math.sin(o.ph + 6.283 * o.turns * e));
  return [o.x + o.dx * u - o.dy * side, o.y + o.dy * u + o.dx * side - o.sag * Math.hypot(o.dx, o.dy) * e * e];
}
function _nsFwChance(a, b) { return Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1; }
// The puffs of smoke, the same every time: x, y where and t0, life when; r0 to r1 how large (m); a: how dense
function _nsFwPuffs() {
  let s = 19991231; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, L = [];
  const add = (x, y, t0, life, r0, r1, a) => L.push({ x, y, t0, life: life * (0.85 + 0.3 * rnd()), r0, r1: r1 * (0.8 + 0.4 * rnd()), a: a * (0.7 + 0.6 * rnd()), rot: 6.28 * rnd(), spin: 0.12 * (rnd() - 0.5), up: 0.6 + 1.4 * rnd(), i: Math.floor(3 * rnd()) });
  for (const [, x, y, tb, R, kind] of NS_FW_SHELLS) for (let i = 0; i < NS_FW_PUFFS[kind]; i++) {
    const a = 6.28 * rnd(), d = 0.55 * R * Math.sqrt(rnd()); add(x + d * Math.cos(a), y + d * Math.sin(a), tb + 0.1 + 0.3 * rnd(), 9, 0.3 * R, 0.4 * R + 34, 0.3);
  }
  for (const o of _nsFw.shots) if (o.lit && o.head) for (let e = 0.08; e < 0.98; e += 0.04 + 0.02 * rnd()) { const p = _nsFwAt(o, e); add(p[0] + 4 * (rnd() - 0.5), p[1], o.t0 + e * o.life, 6, 6, 24, 0.09); }   // along the thick trails
  for (const t0 of NS_FW_BRUSHES) for (let i = 0; i < 3; i++) add(NS_FW_FAN[Math.floor(9 * rnd())][0], 8 + 14 * rnd(), t0 + 0.3 + 0.5 * rnd(), 8, 12, 46, 0.28);   // at the feet
  return L;
}
// The picture of the smoke at the time t: each puff in the light of the bursts round it
function _nsFwSmoke(t) {
  const F = _nsFw, C = _nsStarsClamp, N = NS_FW_SN;
  if (F.smoke && Math.abs(t - F.smokeT) < 0.045) return;   // it is slow, so 16 times in a second is enough
  F.smokeT = t;
  if (!F.shots) F.shots = _nsFwShots();
  if (!F.puffs) F.puffs = _nsFwPuffs();
  if (!F.sprites) F.sprites = [0, 1, 2].map(i => {   // three clumpy clouds, each in red, green and blue, to be added up to any colour
    const cloud = document.createElement('canvas'); cloud.width = cloud.height = 96; const c = cloud.getContext('2d');
    for (let j = 0; j < 30; j++) {
      const a = 6.28 * _nsFwChance(j, i), d = 27 * Math.sqrt(_nsFwChance(j, i + 5)), x = 48 + d * Math.cos(a), y = 48 + d * Math.sin(a), R = 8 + 12 * _nsFwChance(j, i + 9), g = c.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(0.5, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
    }
    return ['#f00', '#0f0', '#00f'].map(v => { const s = document.createElement('canvas'); s.width = s.height = 96; const q = s.getContext('2d'); q.drawImage(cloud, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = v; q.fillRect(0, 0, 96, 96); return s; });
  });
  if (!F.smoke) { F.smoke = document.createElement('canvas'); F.smoke.width = F.smoke.height = N; }
  const c = F.smoke.getContext('2d'), kx = N / (2 * NS_FW_SX), ky = N / NS_FW_SY, lamps = [];
  const lamp = (x, y, tb, R, v, a) => { const b = t - tb; if (b > 0 && b < 7) lamps.push([x, y, 1.5 * R + 30, v, a * (Math.exp(-1.8 * b) + 0.35 * Math.exp(-0.6 * b)) / 255]); };
  for (const [, x, y, tb, R, kind, col] of NS_FW_SHELLS) lamp(x, y, tb, R, kind === 'grand' ? NS_FW_VIOLET : kind === 'round' ? NS_FW_WHITE : col || NS_FW_WHITE, kind === 'quick' ? 0.7 : 1);
  for (const tb of NS_FW_BRUSHES) lamp(5, 14, tb, 60, [255, 214, 160], 0.45);
  const seen = 1 / (1 + 0.75 * Math.max(0, 255 * lamps.reduce((s, l) => s + l[4], 0) - 0.8));   // the more light, the less of it the eye lets in, so a salvo does not burn the smoke out
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, N, N); c.globalCompositeOperation = 'lighter';
  for (const o of F.puffs) {
    const s = t - o.t0; if (s <= 0 || s >= o.life) continue;
    const e = s / o.life, y = o.y + o.up * s, x = o.x + NS_FW_WIND * (0.5 + y / 400) * s, R = o.r0 + (o.r1 - o.r0) * Math.sqrt(e), a = o.a * C(s / 0.6) * (1 - e) * C((NS_FW_END - t) / 3), v = [0.05, 0.055, 0.075];
    for (const [lx, ly, far, col, k] of lamps) { const q = k / (1 + ((x - lx) ** 2 + (y - ly) ** 2) / (far * far)) ** 2; for (let i = 0; i < 3; i++) v[i] += q * col[i]; }
    const k = seen / (1 + 0.6 * seen * Math.max(...v)); for (let i = 0; i < 3; i++) v[i] *= k;
    c.setTransform(1, 0, 0, 1, (x + NS_FW_SX) * kx, N - y * ky); c.scale(kx, ky); c.rotate(o.rot + o.spin * s);
    for (let i = 0; i < 3; i++) if (a * v[i] > 0.003) { c.globalAlpha = Math.min(1, a * v[i]); c.drawImage(F.sprites[o.i][i], -1.6 * R, -1.6 * R, 3.2 * R, 3.2 * R); }
  }
}
// The show at the time t into c. at(x, y): a place in the plane in c's px, or null; m: px in a metre;
// fine: with the glow round the lines, for the sky
function _nsFwPaint(c, t, at, m, fine) {
  const F = _nsFw, C = _nsStarsClamp;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // the smoke, behind all: its picture laid over the plane
  const a0 = at(-NS_FW_SX, NS_FW_SY), a1 = at(NS_FW_SX, NS_FW_SY), a2 = at(-NS_FW_SX, 0);
  if (F.smoke && a0 && a1 && a2) {
    const n = NS_FW_SN; c.save(); c.globalAlpha = fine ? 1 : 0.6; c.transform((a1[0] - a0[0]) / n, (a1[1] - a0[1]) / n, (a2[0] - a0[0]) / n, (a2[1] - a0[1]) / n, a0[0], a0[1]); c.drawImage(F.smoke, 0, 0); c.restore();
  }
  c.lineCap = 'butt';   // round ends would show as beads where the pieces meet
  const glow = (p, r, v, a) => {
    if (!p || a < 0.004) return;
    const R = Math.max(2, r * m), g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
    for (let i = 0; i <= 8; i++) { const q = i / 8; g.addColorStop(q, `rgba(${v},${((1 - q) * (1 - q) / (1 + 6 * q * q)).toFixed(3)})`); }
    c.globalAlpha = Math.min(1, a); c.fillStyle = g; c.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
  };
  for (const o of F.shots || (F.shots = _nsFwShots())) {
    const s = t - o.t0, over = o.lit ? Math.max(0, s - o.life) : 0, N = fine ? o.n : Math.ceil(o.n / 2); if (s <= 0 || s >= o.life + (o.lit ? o.tail : 0)) continue;   // a rocket's tail goes out after its burst
    if (o.sparks && fine) {   // the sparks shed by the tail: they fly on a little and fall
      c.fillStyle = `rgb(${o.c})`;
      for (let i = Math.max(1, Math.ceil((s - 1.3) * o.sparks)); i <= Math.min(s, o.life) * o.sparks; i++) {
        const h = _nsFwChance(i, o.ph), h2 = _nsFwChance(i, o.ph + 3), b = s - i / o.sparks, q = b / (0.5 + 0.8 * h); if (q >= 1) continue;
        const e0 = i / o.sparks / o.life, z = _nsFwAt(o, e0), z1 = _nsFwAt(o, e0 + 0.01), d = 0.12 * (1 - Math.exp(-2 * b)) / (0.01 * o.life), p = at(z[0] + (z1[0] - z[0]) * d + 5 * (h2 - 0.5) * (0.4 + b), z[1] + (z1[1] - z[1]) * d + 3 * (h - 0.5) - 4.5 * b * b);
        if (!p) continue;
        const R = Math.max(0.55, (0.35 + 0.4 * h2) * m); c.globalAlpha = o.a * (1 - q) * (0.45 + 0.55 * _nsFwChance(i, Math.floor(t * 12))); c.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
      }
    }
    const e = Math.min(1, s / o.life), from = Math.max(0, s - o.tail) / o.life, P = [], glint = o.glint && e > 0.35 ? 0.35 + 1.1 * (Math.abs(Math.sin((Math.floor(t * 9 + o.dx) + o.dy) * 12.9898) * 43758.5453) % 1) : 1, out = o.lit ? 1 - over / o.tail : Math.min(1, glint * C((1 - e) / o.fade)) * (o.flick ? 1 - o.flick * _nsFwChance(Math.floor(t * 14 + o.ph), o.ph) : 1);
    if (out < 0.01) continue;
    for (let i = 0; i <= N; i++) P.push(at(..._nsFwAt(o, from + (e - from) * i / N)));
    // a line held at its least width is fainter for it
    const w = Math.max(fine ? 1 : 1.2, (fine ? 1 : 2.2) * o.w * m), al = o.a * out * Math.min(1, Math.sqrt(o.w * m / w));
    c.strokeStyle = `rgb(${o.c})`;
    for (let i = 0; i < N; i++) {
      const p = P[i], q = P[i + 1]; if (!p || !q) continue;
      const b = al * (i + 1) / N * (o.flick && N > 4 ? 0.3 + 0.7 * _nsFwChance(Math.floor((from + (e - from) * i / N) * o.life * 7), o.ph) : 1);   // a white ray's tail burns unevenly
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]);
      if (fine && N > 4) { c.globalAlpha = 0.14 * b * (i + 1) / N; c.lineWidth = (1 + 4 * (i + 1) / N) * w; c.stroke(); }   // the glow of a thick trail, thinner to its end
      c.globalAlpha = b; c.lineWidth = w * (0.4 + 0.6 * (i + 1) / N); c.stroke();
    }
    if (fine && N <= 4 && P[1] && P[N]) { c.globalAlpha = 0.12 * al; c.lineWidth = 5 * w; c.beginPath(); c.moveTo(P[1][0], P[1][1]); for (let i = 2; i <= N; i++) if (P[i]) c.lineTo(P[i][0], P[i][1]); c.stroke(); }
    if (o.dot && P[N]) {
      const R = Math.max(fine ? 0.9 : 1.2, o.dot * m), z = P[N];
      c.fillStyle = `rgb(${o.c})`;
      for (const [k, a] of fine ? [[2.4, 0.22], [1, 1]] : [[1.3, 1]]) { c.globalAlpha = a * out; c.beginPath(); c.arc(z[0], z[1], k * R, 0, 2 * Math.PI); c.fill(); }
    }
    if (o.head && !over) glow(P[N], o.head, o.c, out * (fine ? 1 : 0.6));
  }
  // the flash of each burst, and the sky lit wide round the largest
  for (const [, x, y, tb, R, kind, col] of NS_FW_SHELLS) if (t > tb) {
    const { flash: [wide, a, k], sky } = NS_FW_KINDS[kind], z = at(x, y), b = t - tb;
    glow(z, wide * R, kind === 'quick' || kind === 'cluster' ? col : NS_FW_WHITE, (fine ? a : 0.5 * a) * Math.exp(-b * k));
    if (kind !== 'cluster') glow(z, 0.3 * R, NS_FW_WHITE, (fine ? 1 : 0.6) * Math.exp(-b * (k + 0.5)));
    if (sky && fine) glow(z, sky[0] * R, sky[3], sky[1] * Math.exp(-b * sky[2]));
  }
  c.restore();
}
// Before the water is drawn: ends the show, and the picture for the mirror. true with a show on
function _nsFwPrepare() {
  const F = _nsFw;
  if (!_nsFwOn()) return false;
  const t = _nsFwT();
  if (t > NS_FW_END) { F.t0 = null; return false; }
  F.t = t;
  const cv = F.cv || (F.cv = document.createElement('canvas'));
  if (cv.width !== NS_FW_W) { cv.width = NS_FW_W; cv.height = NS_FW_H; }
  const c = cv.getContext('2d'), kx = NS_FW_W / (2 * NS_FW_HALF), ky = NS_FW_H / NS_FW_TOP;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, NS_FW_W, NS_FW_H);
  _nsFwSmoke(t);
  _nsFwPaint(c, t, (x, y) => [(x + NS_FW_HALF) * kx, NS_FW_H - y * ky], kx, false);
  // what falls on the sea and the land
  F.light = [0, 0, 0];
  const lit = (tb, [a, k, v]) => { if (t > tb) F.light = F.light.map((q, i) => q + a * v[i] * Math.exp(-(t - tb) * k)); };
  for (const tb of NS_FW_BRUSHES) lit(tb, [0.0015, 2.2, [1.2, 1, 0.8]]);
  for (const [, , , tb, , kind, col] of NS_FW_SHELLS) { const [a, k, v] = NS_FW_KINDS[kind].light; lit(tb, [a, k, v || col.map(q => q / 255)]); }
  return true;
}
// Into the sky, behind the Atoll's land
function _nsFwDraw(ctx, layout) {
  if (!_nsFwOn() || !_nsAtollOn() || !_nsWaterShown()) return;
  const az = NS_FW_AZ, R2D = 180 / Math.PI;
  const at = (x, y) => {
    const p = _nightSkyPlanetProject(layout, az + Math.atan(x / NS_FW_DIST) * R2D, Math.atan((y - NS_WATER_EYE) / Math.hypot(NS_FW_DIST, x)) * R2D);
    return p.visible ? [p.x, p.y] : null;
  };
  _nsFwPaint(ctx, _nsFw.t === undefined ? 0 : _nsFw.t, at, _nightSkyPlanet3D.FOCAL * layout.scale / NS_FW_DIST, true);
}
// The next frame of the show; while the time plays, Play draws them
function _nsFwNext() { if (_nsFwOn() && !_nightSkyAnimActive && _nsAtollOn() && _nsWaterShown()) _nightSkyDrawSoon(); }

// In the sea's shader (render-nightsky-water.js): the picture, met by the ray r from the water at P
const NS_FW_SAMPLE = `uniform sampler2D tFw; uniform float uFwOn;
vec3 fireworks(vec2 P, vec3 r, float lod) {
  const vec2 a = vec2(${Math.sin(NS_FW_AZ * Math.PI / 180).toFixed(7)}, ${Math.cos(NS_FW_AZ * Math.PI / 180).toFixed(7)}); vec2 b = vec2(a.y, -a.x);
  float f = dot(r.xy, a), left = ${NS_FW_DIST.toFixed(1)} - dot(P, a);
  if (f < 0.05 || left < 1.0) return vec3(0.0);
  vec2 q = vec2((dot(P, b) + dot(r.xy, b) / f * left) / ${(2 * NS_FW_HALF).toFixed(1)} + 0.5, 1.0 - r.z / f * left / ${NS_FW_TOP.toFixed(1)});
  if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) return vec3(0.0);
  return lin(textureLod(tFw, q, lod).rgb) * smoothstep(${NS_FW_TREES}.0, ${NS_FW_TREES + 9}.0, r.z / f * left);   // the islet's trees hide what is lower
}
`;
// The mirror: a light at the elevation e is met in the water at the same angle under the horizon, drawn
// out by the ripples in proportion to that angle, and no farther towards the viewer; so the light on
// the water grows with what flies up. sl, sg: the slopes in the pixel, and finer than it
const NS_FW_MIRROR = `  if (uFwOn > 0.0) {
    vec3 f = vec3(0.0); float fw = 0.0, dn = max(V.z, 0.0005), calm = min(1.0, 0.16 * dn / sqrt(uMss + 1e-6));
    for (int i = -9; i <= 9; i++) {
      vec2 q = calm * (sl + er * (float(i) + hash(gl_FragCoord.xy) - 0.5) * 0.24 * sg); vec3 n = normalize(vec3(-q, 1.0)); float cv = dot(V, n);
      if (cv < 0.0002) continue;
      float w = exp(-0.028 * float(i * i)) * cv; fw += w;
      vec3 r = reflect(d, n); if (r.z <= 0.0) continue;
      f += w * (0.02 + 0.98 * pow(1.0 - min(cv, 1.0), 5.0)) * smoothstep(0.7, 0.95, r.z / dn) * fireworks(P, r, 1.5);
    }
    c += uFwOn * f / max(fw, 1e-5);
  }
`;
