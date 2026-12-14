// ── Planetarium: follow the phone ─────────────────────────────────────────────────────────────
// A round button (#btnNightSkyFollow), Planetarium only, on a touch device with orientation
// sensors. On, the camera points where the back of the phone points (azimuth and elevation) and
// the horizon tilts with the screen (roll), so the sky on screen matches the sky behind the phone.
//
// The sensors: deviceorientation's alpha, beta, gamma (W3C, Z-X'-Y'' intrinsic; the earth frame x
// east, y north, z up, alpha counter-clockwise). North comes from Android's
// deviceorientationabsolute (alpha already from north) or from iOS's webkitCompassHeading
// (clockwise from north: of the phone's top edge while it lies within ~45° of horizontal, else
// of its back). iOS's plain alpha is smooth but has an arbitrary zero: the turn to the compass is
// smoothed slowly, so the gyro gives the motion and the compass the direction, except near the
// 45° switch, where the heading may be either. Both compasses read
// magnetic north (in Czechia about 5° east of true north); no correction is made, it is within a
// phone compass's own error (about 5-15°).
//
// iOS asks for permission (DeviceOrientationEvent.requestPermission, only from a tap, only over
// HTTPS). The camera's elevation keeps the drag's limits (just short of the nadir and the zenith). A drag
// on the sky, the picker, the search or leaving the Planetarium ends the following; pinch zoom
// stays. While a Catalog photo blocks the picker, the button is disabled the same way.
const NS_FOL_SMOOTH = 0.25;        // share of a new reading in the smoothed directions (per event)
const NS_FOL_OFFSET_SMOOTH = 0.03; // the same for iOS's gyro-to-compass offset
const NS_FOL_HEADING_SWITCH = 45;   // iOS: the heading is the top edge's below this tilt of it [deg], else the back's
const NS_FOL_HEADING_MARGIN = 12;   // no correction this near the switch [deg]
const NS_FOL_EL_MAX = Math.PI / 2 - 0.02;   // the drag handler's limits, up and down
let _nsFol = { angFix: null,
  on: false, src: null, fwd: null, up: null, offset: null, lastKey: '', waitTimer: 0,
};

function _nsFolAvailable() {
  return 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;
}
// the button's place: shown, disabled and placed with the Planetarium's other round buttons
function _nsFolSync() {
  const btn = document.getElementById('btnNightSkyFollow');
  if (!btn) return;
  const shown = _nsFolAvailable() && nightSkyActive && nightSkyTopView === 'visualization' && nightSkySubmode === 'planetarium'
    && !_nightSkyLeavingVis;   // on the way out of Visualization (render-nightsky.js) it counts as gone
  btn.style.display = shown ? 'flex' : 'none';
  document.body.classList.toggle('ns-follow-shown', shown);
  const blocked = document.getElementById('btnNightSkyPicker').disabled;   // a photo or star trails hold the view
  btn.disabled = blocked;
  if ((!shown || blocked) && _nsFol.on) _nsFolStop();
  if (!_nsFol.on) btn.title = blocked ? 'Unavailable while a Catalog photo is shown' : 'Follow the phone: point it at the sky';
}
function _nsFolSetButton(on) {
  const btn = document.getElementById('btnNightSkyFollow');
  btn.classList.toggle('active', on);
  btn.setAttribute('aria-pressed', String(on));
  btn.title = on ? 'Following the phone (tap to stop)' : 'Follow the phone: point it at the sky';
}
function _nsFolSay(text) {   // a short message in the button's tooltip bubble
  const btn = document.getElementById('btnNightSkyFollow');
  btn.title = text;
  if (typeof _tchTipShow === 'function') _tchTipShow(btn);
}

async function _nsFolStart() {
  if (_nsFol.on) return;
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {   // iOS 13+
    let res = 'denied';
    try { res = await DeviceOrientationEvent.requestPermission(); } catch (e) { /* not from a tap, or no HTTPS */ }
    if (res !== 'granted') { _nsFolSay('Motion sensors not allowed for this page'); return; }
  }
  // the picker's or the search's lock would hold the camera against the phone
  if (_nightSkyPicker.active || _nightSkyPicker.lock) _nightSkyPickerSetActive(false);
  if (typeof _nsSearchSetOpen === 'function') _nsSearchSetOpen(false);
  _nsFol.on = true; _nsFol.fwd = null; _nsFol.up = null; _nsFol.offset = null; _nsFol.lastKey = '';
  _nsFol.src = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  window.addEventListener(_nsFol.src, _nsFolOnEvent);
  _nsFolSetButton(true);
  // no reading with a north in 3 s: no compass here
  clearTimeout(_nsFol.waitTimer);
  _nsFol.waitTimer = setTimeout(() => {
    if (_nsFol.on && !_nsFol.fwd) { _nsFolStop(); _nsFolSay('No compass reading from this device'); }
  }, 3000);
}
function _nsFolStop() {
  if (!_nsFol.on) return;
  _nsFol.on = false;
  clearTimeout(_nsFol.waitTimer);
  window.removeEventListener(_nsFol.src, _nsFolOnEvent);
  _nsFolSetButton(false);
  if (_nightSkyPlanet3D.roll) { _nightSkyPlanet3D.roll = 0; _nightSkyUpdatePlanetCamera(); _nightSkyDrawSoon(); }   // a level view again
}

// The device's axes in the earth frame (x east, y north, z up): the columns of
// Rz(alpha) Rx(beta) Ry(gamma), W3C's Z-X'-Y'' (degrees).
function _nsFolAxes(a, b, g) {
  const D = Math.PI / 180;
  const cA = Math.cos(a * D), sA = Math.sin(a * D), cB = Math.cos(b * D), sB = Math.sin(b * D);
  const cG = Math.cos(g * D), sG = Math.sin(g * D);
  return {
    X: [cA * cG - sA * sB * sG, cG * sA + cA * sB * sG, -cB * sG],
    Y: [-cB * sA, cA * cB, sB],
    Z: [cA * sG + cG * sA * sB, sA * sG - cA * cG * sB, cB * cG],
  };
}
// alpha from north (degrees, counter-clockwise), or null while there is no north yet.
// iOS: the offset is a turn about the vertical between the gyro's frame and the compass's,
// measured on a direction, not on the angles. iOS's heading is the azimuth of the phone's top
// edge while that edge lies within about 45° of horizontal (flat, or on its side in landscape),
// else of its back (upright in portrait). So the same direction is taken from the whole rotation
// and compared. The angles themselves are not comparable: gamma only spans -90..90, so a phone on
// its side has its alpha jump by 180° as its back crosses the horizon, the rotation unchanged.
// Within 12° of the 45° switch the heading may be either: the offset is not corrected there
// (this is where it flips by 180° on leaning back over the zenith in portrait).
function _nsFolAlphaNorth(e) {
  if (e.alpha === null || e.beta === null || e.gamma === null) return null;
  if (e.type === 'deviceorientationabsolute' || (e.absolute && typeof e.webkitCompassHeading !== 'number')) return e.alpha;
  const h = e.webkitCompassHeading;
  if (typeof h !== 'number' || !(e.webkitCompassAccuracy >= 0)) return _nsFol.offset === null ? null : e.alpha + _nsFol.offset;
  const { Y, Z } = _nsFolAxes(e.alpha, e.beta, e.gamma);
  const topTilt = Math.asin(Math.min(1, Math.abs(Y[2]))) * 180 / Math.PI;   // the top edge from horizontal
  const byTop = topTilt < NS_FOL_HEADING_SWITCH;
  const ref = byTop ? [Y[0], Y[1]] : [-Z[0], -Z[1]];
  const azGyro = Math.atan2(ref[0], ref[1]) * 180 / Math.PI;   // clockwise from the gyro's north
  const off = ((azGyro - h) % 360 + 540) % 360 - 180;           // the turn, -180..180
  if (_nsFol.offset === null) _nsFol.offset = off;
  else if (Math.abs(topTilt - NS_FOL_HEADING_SWITCH) > NS_FOL_HEADING_MARGIN) {
    const d = ((off - _nsFol.offset + 540) % 360) - 180;          // the short way round
    _nsFol.offset += d * NS_FOL_OFFSET_SMOOTH;
  }
  return e.alpha + _nsFol.offset;
}
// The screen's rotation from the device's portrait frame (the sensors' frame), degrees.
// screen.orientation.angle is from the device's natural orientation, which on the iPad can be
// landscape (portrait then reads 90 or 270), so the angle (or window.orientation without it) is
// checked against the window's shape; where they disagree it is a quarter turn off, its sign the
// one that puts the screen's up skyward (X, Y the device's axes in the earth frame), kept while the
// reported angle stays the same.
function _nsFolScreenAngle(X, Y) {
  const wo = window.orientation, so = screen.orientation && screen.orientation.angle;
  const rep = typeof so === 'number' ? so : typeof wo === 'number' ? wo : 0;
  const tall = window.innerHeight >= window.innerWidth, side = Math.abs(rep) % 180 === 90;
  if (side !== tall) { _nsFol.angFix = null; return rep; }   // the shape agrees
  if (!_nsFol.angFix || _nsFol.angFix.rep !== rep) {
    const z = (a) => { const r = a * Math.PI / 180; return X[2] * Math.sin(r) + Y[2] * Math.cos(r); };
    const zp = z(rep + 90), zm = z(rep - 90);
    if (Math.abs(zp - zm) < 0.3) return zp >= zm ? rep + 90 : rep - 90;   // too close to tell: not kept
    _nsFol.angFix = { rep, ang: zp > zm ? rep + 90 : rep - 90 };
  }
  return _nsFol.angFix.ang;
}
function _nsFolOnEvent(e) {
  if (!_nsFol.on) return;
  if (_nightSkyPicker.active || _nightSkyPicker.lock) { _nsFolStop(); return; }   // a pick or a search took the view
  const a = _nsFolAlphaNorth(e);
  if (a === null) return;
  const D = Math.PI / 180;
  const { X, Y, Z } = _nsFolAxes(a, e.beta, e.gamma);
  const fwd = [-Z[0], -Z[1], -Z[2]];   // out of the back of the phone
  // the screen's up in the device frame: its top in portrait, a side in landscape
  const ang = _nsFolScreenAngle(X, Y) * D;
  const su = Math.sin(ang), cu = Math.cos(ang);
  const up = [X[0] * su + Y[0] * cu, X[1] * su + Y[1] * cu, X[2] * su + Y[2] * cu];
  const mix = (s, v) => {
    if (!s) return v;
    const m = [s[0] + (v[0] - s[0]) * NS_FOL_SMOOTH, s[1] + (v[1] - s[1]) * NS_FOL_SMOOTH, s[2] + (v[2] - s[2]) * NS_FOL_SMOOTH];
    const n = Math.hypot(m[0], m[1], m[2]) || 1;
    return [m[0] / n, m[1] / n, m[2] / n];
  };
  _nsFol.fwd = mix(_nsFol.fwd, fwd); _nsFol.up = mix(_nsFol.up, up);
  _nsFolApply();
}
function _nsFolApply() {
  const P = _nightSkyPlanet3D, f = _nsFol.fwd, u = _nsFol.up;
  const el = Math.max(-NS_FOL_EL_MAX, Math.min(NS_FOL_EL_MAX, Math.asin(Math.max(-1, Math.min(1, f[2])))));
  const az = Math.atan2(f[0], f[1]);
  // a hundredth of a degree: no redraw for the sensor's own noise
  const key = [az, el, u[0], u[1], u[2]].map((v) => Math.round(v * 5730)).join(',');
  if (key === _nsFol.lastKey) return;
  _nsFol.lastKey = key;
  if (typeof _nsAllskyMove === 'function') _nsAllskyMove();   // the photo overlay at its lower resolution
  P.camEl = el;
  P.camAz = az + 2 * Math.PI * Math.round((P.camAz - az) / (2 * Math.PI));   // no turn of 2 pi on the way
  P.roll = 0;
  _nightSkyUpdatePlanetCamera();   // the level basis, then the roll that puts the screen's up on it
  P.roll = Math.atan2(-_sd3Dot(u, P.RIGHT), _sd3Dot(u, P.UP));
  _nightSkyUpdatePlanetCamera();
  _nightSkyDrawSoon();
}

document.getElementById('btnNightSkyFollow').addEventListener('click', () => {
  if (_nsFol.on) _nsFolStop(); else _nsFolStart();
});
_nsFolSync();
