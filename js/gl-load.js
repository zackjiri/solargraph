// ─── Heavy things prepared in the background, and the bar that tells of it ──────────────────────
// The graphics card's programs (the Planetarium's sky, water and atoll, the globe of SELECT) are
// compiled while the page runs on: the browser is asked whether a program is done
// (KHR_parallel_shader_compile), never made to wait for it, as compiling can take a slow computer
// many seconds, on Windows above all. A browser without that extension compiles them one by one with
// a pause for the page between them. What uses them comes on when all of it is ready (_rwSwitch).
//  - The bar (#nightSkyBusy in Night Sky, #locPickBusy in SELECT; the look of Sky Dome's RENDERING):
//    what is being prepared and how much of it is done. Its dot is animated by CSS alone.
//  - A load that never came to its end (the page hung and was closed) is remembered
//    (GL_LOAD_KEY), and that part is left off the next time until it is switched on by hand.
const GL_LOAD_KEY = 'solargraphyGlLoading', GL_POLL_MS = 30;
const _glTimes = {};   // ms until each program was linked, from its group's start: for a look in the console
const _glPause = (ms) => new Promise((r) => setTimeout(r, ms || 0));

// list: {name: [fragment source, the samplers' names by unit]} -> {name: {pr, u, names}}. tick(done, of)
// after each. Throws when one is refused or the context is lost (live() throws then). Drivers finish a
// program at its first drawing, so each draws one pixel here and a fence tells when that is over
// (dry: left out, for a program whose samplers are not all plain 2D pictures).
async function _glPrograms(gl, vsSrc, list, live, tick, dry) {
  const ext = gl.getExtension('KHR_parallel_shader_compile'), out = {}, all = Object.keys(list), wait = new Map(), fences = new Set();
  let blank = null, n = 0;
  const count = () => { n++; if (tick) tick(n, all.length); };
  const t0 = performance.now();
  const start = (src) => {
    const sh = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, src);
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vsSrc)); gl.attachShader(pr, f); gl.linkProgram(pr);
    return { pr, f };
  };
  const finish = (name, { pr, f }) => {
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || gl.getProgramInfoLog(pr) || 'a program was refused');
    const u = {}, names = list[name][1];
    gl.useProgram(pr);
    for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(pr, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(pr, a); }
    names.forEach((n, i) => gl.uniform1i(u[n], i));
    out[name] = { pr, u, names }; _glTimes[name] = Math.round(performance.now() - t0);
    if (!dry) {
      if (!blank) {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, blank = gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      }
      names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, blank); });
      gl.activeTexture(gl.TEXTURE0);
      gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
      fences.add(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush();
    } else count();
  };
  const drawn = () => { for (const f of fences) if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(f); fences.delete(f); count(); } };
  for (const name of all) {
    const q = start(list[name][0]);
    gl.flush();
    await _glPause();
    live();
    if (ext) { wait.set(name, q); continue; }
    finish(name, q);
    await _glPause(); live();
  }
  while (wait.size || fences.size) {
    drawn();
    for (const [name, q] of wait) if (gl.getProgramParameter(q.pr, ext.COMPLETION_STATUS_KHR)) { wait.delete(name); finish(name, q); }
    if (wait.size || fences.size) { await _glPause(GL_POLL_MS); live(); }
  }
  if (blank) gl.deleteTexture(blank);
  return out;
}

// The parts being prepared: place ('night', 'globe') -> part -> {text, done, of}
const _busyParts = { night: new Map(), globe: new Map() };
let _busyNoteTimer = 0;
function _busySet(place, part, text, done, of) {   // text null: over
  const m = _busyParts[place];
  if (text === null) { if (!m.delete(part)) return; } else m.set(part, { text, done: done || 0, of: of || 0 });
  _busySync(place);
}
function _busySync(place) {
  const el = document.getElementById(place === 'night' ? 'nightSkyBusy' : 'locPickBusy');
  if (!el) return;
  let text = '', done = 0, of = 0;
  for (const [part, p] of _busyParts[place]) {
    if (!_busyWanted(place, part)) continue;
    if (!text || part === 'note') text = p.text;
    done += p.done; of += p.of;
  }
  if (text && place === 'night' && _rwLoad.on) {   // one run of the bar over all the parts
    text = 'PREPARING REAL WORLD'; done = of = 0;
    for (const [part, size, over] of [['sky', 2, !!_skyGl.gl], ['water', 7, _nsWater.ready]]) {
      const p = _busyParts.night.get(part);
      of += size; done += over ? size : p ? Math.min(size, p.done) : 0;
    }
  }
  el.style.display = text ? 'flex' : 'none';
  if (!text) return;
  const l = el.querySelector('.label');
  if (l.textContent !== text) l.textContent = text;
  el.querySelector('.bar').style.display = of ? '' : 'none';
  el.querySelector('.bar i').style.transform = `scaleX(${of ? Math.min(1, done / of) : 0})`;
}
// A part prepared for something not on the screen says nothing
function _busyWanted(place, part) {
  if (place === 'globe' || part === 'note') return true;
  if (part === 'lp') return nightSkyActive && nightSkyAtmosphereOn && _nightSkyBortle.on;
  return _rwLoad.on || (nightSkyActive && _nsWaterShown());
}
function _busyNote(text) {
  _busySet('night', 'note', text);
  clearTimeout(_busyNoteTimer);
  _busyNoteTimer = setTimeout(() => _busySet('night', 'note', null), 7000);
}

// ── Real world's switch ─────────────────────────────────────────────────────────────────────────
// On in the Planetarium: the view stays as it is until the sky's and the water's programs are ready,
// then both come at once; a click meanwhile calls it off. After RW_WAIT_MS it comes on with what is
// ready, and the rest joins when it is. The atoll, by far the heaviest, is not waited for: it is
// prepared after the water and joins it (_nsAtollLoad).
const RW_WAIT_MS = 30000;
const _rwLoad = { on: false, n: 0 };
function _rwReady() {
  if (nightSkySubmode !== 'planetarium' || document.body.classList.contains('light')) return true;
  const W = _nsWater, water = W.failed || W.held || W.ready;
  return (_skyGl.off || _skyGl.failed || !!_skyGl.gl) && !!water;
}
function _rwSwitch(apply) {
  if (_rwLoad.on) { _rwLoad.n++; _rwLoad.on = false; _rwSync(); return; }
  if (nightSkyAtmosphereOn || !nightSkyActive || _rwReady()) { apply(); return; }
  const n = ++_rwLoad.n, t0 = performance.now();
  _rwLoad.on = true;
  _busySet('night', 'rw', 'PREPARING REAL WORLD');
  _rwSync();
  _skyGlInit();
  if (!_nsWater.held) _nsWaterInit();
  const look = () => {
    if (_rwLoad.n !== n) return;
    if (nightSkyActive && !_rwReady() && performance.now() - t0 < RW_WAIT_MS) { setTimeout(look, GL_POLL_MS); return; }
    _rwLoad.on = false;
    if (nightSkyActive) apply();
    _rwSync();
  };
  setTimeout(look, GL_POLL_MS);
}
function _rwSync() {
  const b = document.getElementById('btnNightSkyAtmosphere');
  b.classList.toggle('loading', _rwLoad.on); b.setAttribute('aria-busy', String(_rwLoad.on));
  if (!_rwLoad.on) _busySet('night', 'rw', null);
  _busySync('night');
  _nightSkyAtmHintSync();
}

// ── A load that hung ────────────────────────────────────────────────────────────────────────────
const _glLoadHung = (() => { try { return localStorage.getItem(GL_LOAD_KEY); } catch (e) { return null; } })();
const GL_HANG_MS = 8000;
let _glMarked = 0;   // when this page made it
function _glLoadMark(part) {   // null: over
  _glMarked = part ? performance.now() : 0;
  try { if (part) localStorage.setItem(GL_LOAD_KEY, part); else localStorage.removeItem(GL_LOAD_KEY); } catch (e) { /* blocked: not remembered */ }
}
const _glLoadDone = () => { if (_glMarked) _glMarked = Infinity; };   // loaded, not drawn yet
// Closed or reloaded by a page still alive: forgotten, unless the load had been under way for long,
// as the screen may stand still while the page itself runs on
window.addEventListener('pagehide', () => { if (_glMarked && performance.now() - _glMarked < GL_HANG_MS) _glLoadMark(null); });
