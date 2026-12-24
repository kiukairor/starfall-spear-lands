// One handling core for everything with wheels, runners or a sail, the numbers of each vehicle, and what driving looks and sounds
// like. js/kart.js uses it on the worlds, js/race.js on every track.
//
//   driveStep(c, input, dt, V, ride)   moves the state c = { speed, heading, course, st, slide, drift, boostT, air, vy, ... } one step on
//     speed     in the vehicle's own unit (V.u of them make a metre), along the course, below zero backwards
//     heading   where the nose points;  course: where it really goes. The difference between the two is the weight.
//     input     { throttle: -1..1, steer: -1..1, drift: true|false }
//     ride      { top: factor, grip: factor, lane: null | { max, drift } }   lane: angles against a road that pulls the nose straight
//   It answers with a list of what happened: 'hop', 'turbo1', 'turbo2', 'land', 'air'. Whoever calls it makes the noise and the dust.

// top, boost, back: m/s · brake: m/s² · slow, turn, turnB: how fast the nose comes round (radians a second) at 5 m/s, at top speed, in a boost
// grip: how fast the path follows the nose · slip: how far the nose points into the bend in a slide
const VEHICLES = {
  kart: { u: 40, top: 14, boost: 21, back: 5.75, brake: 37.5, slow: 3.0, turn: 1.9, turnB: 1.5, grip: 12, slip: 0.44, coast: 0.55, stones: 3 },
  skiff: { u: 40, top: 17.5, boost: 22.5, back: 5.75, brake: 34, slow: 2.9, turn: 1.95, turnB: 1.6, grip: 6.5, slip: 0.46, coast: 0.62, stones: 0 }, // it floats: it takes longer to believe the wheel
  sail: { u: 40, top: 14, boost: 21, back: 5, brake: 26, slow: 2.6, turn: 1.7, turnB: 1.4, grip: 8, slip: 0.5, coast: 0.7, stones: 3 },
  toy: { u: 40, top: 14, boost: 21, back: 5.75, brake: 37.5, slow: 3.1, turn: 2.0, turnB: 1.6, grip: 10, slip: 0.46, coast: 0.5, stones: 0 },
};
const DRIVE = { g: 14, blue: 0.7, orange: 1.5, hop: 0.12, minDrift: 0.45 };
const newRide = (heading = 0) => ({ speed: 0, heading, course: heading, st: 0, slide: 0, drift: 0, slipA: 0, away: 0, unwind: 0, boostT: 0, boostK: 0, air: 0, vy: 0, airT: 0, hopT: 0, landT: 0, landK: 0 });

// Strong pull at the start, a long last stretch: half of top speed after half a second, 80 % after 1.2 s, all of it after 2.5 s.
const PULL = [[0, 0.95], [0.25, 1.12], [0.5, 0.72], [0.8, 0.2], [1, 0.1]];
function pullAt(u) { for (let i = 1; i < PULL.length; i++) if (u <= PULL[i][0]) { const a = PULL[i - 1], b = PULL[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return 0.1; }
function turnRate(V, v) { v = Math.abs(v); if (v < 2) return V.slow * v / 2; if (v < 5) return V.slow; if (v < V.top) return V.slow + (V.turn - V.slow) * (v - 5) / (V.top - 5); return V.turn + (V.turnB - V.turn) * Math.min(1, (v - V.top) / Math.max(0.1, V.boost - V.top)); }

const DID = [];
function driveStep(c, inp, dt, V, ride = {}) {
  DID.length = 0; if (!(dt > 0)) return DID;
  const U = V.u, top = V.top * (ride.top || 1), boost = V.boost * (ride.top || 1), flying = c.air > 0; let v = c.speed / U, u = v / top;

  // The wheel: a tap is a nudge, a hold is a turn, and letting go straightens quicker than turning in.
  const want = clamp(inp.steer, -1, 1), back = want === 0 || c.st !== 0 && Math.sign(want) !== Math.sign(c.st);
  c.st += clamp(want - c.st, -dt * (back ? 12 : 7), dt * (back ? 12 : 7));

  // A slide begins with a small hop, keeps its side, and is paid for when you let go.
  if (c.slide) {
    if (want && Math.sign(want) !== c.slide) c.away += dt; else c.away = 0;
    const flip = c.away > 0.5 && inp.drift; if (!inp.drift || u < 0.3 || flip) {
      const t = c.drift; if (t > DRIVE.blue && u >= 0.3) { c.boostT = Math.max(c.boostT, (t > DRIVE.orange ? 1.2 : 0.7) * (V.pay || 1)); c.boostK = 1; DID.push(t > DRIVE.orange ? 'turbo2' : 'turbo1'); }
      c.unwind = c.slide * c.slipA * 0.35; c.slide = 0; c.drift = 0; c.slipA = 0; c.away = 0;
    } else if (!flying) c.drift += dt;
  }
  if (!c.slide && inp.drift && want && u > DRIVE.minDrift && !flying) { c.slide = Math.sign(want); c.drift = 0.0001; c.away = 0; c.slipA = Math.abs(angleOff(c.course, c.heading)); c.hopT = DRIVE.hop; DID.push('hop'); }

  // Speed builds. Lifting is not braking. A boost hits at once and dies away slowly.
  c.boostT = Math.max(0, c.boostT - dt); c.boostK = Math.max(0, c.boostK - dt * 2);
  if (!flying) {
    const lim = c.slide ? top * 0.95 : top;
    if (c.boostT > 0) v += (boost - v) * (1 - Math.exp(-20 * dt));
    else if (inp.throttle > 0 && v >= 0) v = v > lim ? v + (lim - v) * Math.min(1, dt * 1.9) : Math.min(lim, v + pullAt(v / top) * top * inp.throttle * dt);
    else if (inp.throttle > 0) v += V.brake * 0.7 * dt;
    else if (inp.throttle < 0) v = v > 0 ? Math.max(-0.01, v - V.brake * dt) : Math.max(-V.back, v - V.back * 2 * dt);
    else { v *= Math.pow(V.coast, dt); if (Math.abs(v) < 0.25) v -= v * Math.min(1, dt * 4); }
  }

  // Direction.
  const w = turnRate(V, v) * (flying ? 0.2 : 1), grip = V.grip * (ride.grip || 1), L = ride.lane;
  if (c.slide && !flying) {
    const s = c.st * c.slide, k = Math.min(1, c.drift / 0.35); c.slipA += (V.slip + 0.1 * s - c.slipA) * Math.min(1, dt * 9);
    if (L) c.course += (c.slide * (L.drift * (0.55 + 0.45 * s)) - c.course) * Math.min(1, dt * 4); else c.course += c.slide * w * (0.3 + (0.38 + 0.42 * s) * k) * dt; // wide at first: that is what the boost pays for
    c.heading = c.course + c.slide * c.slipA;
  } else {
    if (L) c.heading += (c.st * L.max - c.heading) * Math.min(1, dt * 6); else c.heading += c.st * w * (v < -0.3 ? -1 : 1) * dt;
    if (c.unwind) { const d = c.unwind * Math.min(1, dt * 10); c.heading -= d; c.unwind = Math.abs(c.unwind) < 0.002 ? 0 : c.unwind - d; }
    if (!flying) c.course += angleOff(c.course, c.heading) * (1 - Math.exp(-(Math.abs(v) < 2 ? 40 : grip) * dt));
  }

  // Air.
  c.hopT = Math.max(0, c.hopT - dt); c.landT = Math.max(0, c.landT - dt);
  if (c.air > 0 || c.vy > 0) { if (!(c.airT > 0)) DID.push('air'); c.airT += dt; c.vy -= (ride.g || DRIVE.g) * dt; c.air += c.vy * dt; if (c.air <= 0 && c.vy <= 0) { c.air = 0; c.landK = clamp(-c.vy / 7, 0.2, 1.3); c.vy = 0; c.landT = 0.25; if (c.airT > 0.12) DID.push('land'); c.airT = 0; } else c.air = Math.max(0.001, c.air); }
  c.speed = v * U; return DID;
}
const angleOff = (a, b) => ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; // from a to b, the short way
const hopHeight = c => (c.hopT > 0 ? Math.sin(c.hopT / DRIVE.hop * Math.PI) * 0.08 : 0);
// Throws the vehicle you sit in up into the air, vy in m/s: a dune, a ramp.
function kartJump(vy) { const k = G.kart; if (!k || k.air > 0.05) return false; k.vy = vy; k.air = Math.max(k.air || 0, 0.001); return true; }

// ---------- Sounds that stay on ----------

// hum(id, { type, freq, gain, filter, ftype, q, rough, pan })   call it every frame; what is not called again falls silent by itself
//   type: sine, triangle, square, sawtooth, noise, engine (rough 0..1: how unevenly it runs).  freq in Hz, filter in Hz, gain about 0..0.3
const HUM = { on: new Map(), bus: null, tap: null };
function humBus() {
  if (HUM.bus) return HUM.bus; const c = AUDIO.ctx, b = HUM.bus = c.createGain(); b.gain.value = 1; b.connect(AUDIO.master); HUM.tap = c.createAnalyser(); HUM.tap.fftSize = 2048; b.connect(HUM.tap); return b;
}
function makeHum(o) {
  const c = AUDIO.ctx, h = { type: o.type, src: [], gain: c.createGain(), f: c.createBiquadFilter(), pan: c.createStereoPanner(), at: 0 };
  h.gain.gain.value = 0; h.f.type = o.ftype || (o.type === 'noise' ? 'bandpass' : 'lowpass'); h.f.connect(h.gain).connect(h.pan).connect(humBus());
  if (o.type === 'noise') { const s = c.createBufferSource(); s.buffer = AUDIO.noise; s.loop = true; s.connect(h.f); s.start(0, Math.random()); h.src.push(s); }
  else if (o.type === 'engine') { // a small motor: a rich tone, the same an octave up, and a beat at half its speed that makes it putter
    const n = 12, re = new Float32Array(n), im = new Float32Array(n), amp = [0, 1, 0.75, 0.5, 0.62, 0.3, 0.34, 0.2, 0.24, 0.12, 0.1, 0.08]; for (let i = 1; i < n; i++) { im[i] = amp[i] * Math.cos(i * 1.7); re[i] = amp[i] * Math.sin(i * 1.7); }
    const a = c.createOscillator(), b = c.createOscillator(), l = c.createOscillator(), beat = c.createGain(), bg = c.createGain(), dep = c.createGain(), soft = c.createWaveShaper(), curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 1.6);
    a.setPeriodicWave(c.createPeriodicWave(re, im)); b.type = 'sawtooth'; b.detune.value = 7; bg.gain.value = 0.3; l.type = 'triangle'; beat.gain.value = 0.7; dep.gain.value = 0.3; soft.curve = curve;
    a.connect(beat); b.connect(bg).connect(beat); l.connect(dep).connect(beat.gain); beat.connect(soft).connect(h.f); for (const q of [a, b, l]) q.start(); h.src.push(a, b, l); h.eng = { a, b, l, dep };
  } else { const s = c.createOscillator(); s.type = o.type || 'sine'; s.connect(h.f); s.start(); h.src.push(s); h.osc = s; }
  return h;
}
function hum(id, o) {
  const c = AUDIO.ctx; if (!c || AUDIO.muted || c.state !== 'running' || G.paused) return; let h = HUM.on.get(id); const now = performance.now();
  if (h && h.type !== o.type) { humStop(id); h = null; } if (!h) { if (!(o.gain > 0.0004)) return; HUM.on.set(id, h = makeHum(o)); } else if (now - h.at < 20) return; h.at = now;
  const t = c.currentTime, q = 0.035, to = (p, x) => { if (x !== undefined && isFinite(x)) p.setTargetAtTime(x, t, q); };
  if (h.osc) to(h.osc.frequency, o.freq); if (h.eng) { const f = o.freq || 60; to(h.eng.a.frequency, f); to(h.eng.b.frequency, f * 2); to(h.eng.l.frequency, f / 2); to(h.eng.dep.gain, 0.12 + 0.55 * (o.rough ?? 0.4)); }
  to(h.f.frequency, o.filter || (h.osc ? 6000 : 800)); to(h.f.Q, o.q ?? 0.8); to(h.pan.pan, clamp(o.pan || 0, -1, 1));
  const g = h.gain.gain; g.cancelScheduledValues(t); g.setTargetAtTime(Math.max(0, o.gain), t, q); g.setTargetAtTime(0, t + 0.2, 0.03); // nobody calls it any more: gone after a fifth of a second
}
function humStop(id) {
  const h = HUM.on.get(id); if (!h) return; HUM.on.delete(id); const c = AUDIO.ctx, t = c.currentTime, g = h.gain.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.025); for (const s of h.src) s.stop(t + 0.25); setTimeout(() => h.pan.disconnect(), 600);
}
const humStopAll = (start = '') => { for (const id of [...HUM.on.keys()]) if (id.startsWith(start)) humStop(id); };
// Every frame, also in the pause menu (js/audio.js): silence when nothing moves, and a big step back while somebody speaks.
function stepHum() {
  if (!HUM.bus) return; if (G.paused || AUDIO.muted || !G.running && !G.title) { if (HUM.on.size) humStopAll(); return; }
  const now = performance.now(); for (const [id, h] of HUM.on) if (now - h.at > 1500) humStop(id);
  const v = Voice.who || G.dialogue ? 0.34 : 1; if (v !== HUM.v) { HUM.v = v; HUM.bus.gain.setTargetAtTime(v, AUDIO.ctx.currentTime, 0.08); }
}

// ---------- What a vehicle sounds like ----------

// q: { kind, u: speed / top speed, throttle, slide: seconds, boost: 0|1, air, scrape: 0|1, ground: 'sand'|'stone'|'wood'|'ice'|'carpet'|'grass', bend: 0..1, extra: more wind }
const DSND = { rpm: 1, load: 0, gear: 0, flap: 0, creakT: 0 };
const GROUND_NOISE = { sand: [420, 0.09], grass: [360, 0.075], stone: [900, 0.075], wood: [1250, 0.07], ice: [2300, 0.04], carpet: [240, 0.05], glass: [1700, 0.06], water: [600, 0.08] };
function driveSound(q, dt) {
  const D = DSND, u = clamp(Math.abs(q.u), 0, 1.6), fast = clamp((u - 0.4) / 0.6, 0, 1.7), air = q.air ? 1 : 0, dirt = GROUND_NOISE[q.ground] || GROUND_NOISE.sand;
  // Two small steps on the way up, as if it changed gear.
  if (D.gear < 2 && u > [0.4, 0.74][D.gear]) D.gear++; else if (D.gear > 0 && u < [0.32, 0.66][D.gear - 1]) D.gear--;
  const rev = [1 + u * 2.1, 1.5 + (u - 0.36) * 1.65, 1.82 + (u - 0.7) * 1.7][D.gear] + air * 0.22 + (q.slide ? 0.08 : 0); D.rpm += (rev - D.rpm) * Math.min(1, dt * 13); D.load += ((q.boost ? 1.25 : q.throttle > 0 ? 1 : 0.25) * (air ? 0.6 : 1) - D.load) * Math.min(1, dt * 8);
  if (q.kind === 'kart') hum('drive-engine', { type: 'engine', freq: 56 * D.rpm, gain: 0.085 + 0.075 * D.load, filter: 260 + 620 * D.load * (0.4 + u), q: 1.1, rough: 0.75 - 0.5 * Math.min(1, u) });
  if (q.kind === 'skiff') hum('drive-engine', { type: 'triangle', freq: 98 * D.rpm, gain: 0.03 + 0.025 * u, filter: 700 });
  if (q.kind === 'toy') { // clockwork: a ratchet whose clicks speed up, and a thin whirr
    hum('drive-engine', { type: 'square', freq: 3 + 17 * Math.min(1.35, u), gain: 0.10 + 0.05 * D.load, filter: 2300 + 500 * u, ftype: 'bandpass', q: 1.4 }); hum('drive-whirr', { type: 'triangle', freq: 330 * D.rpm, gain: 0.010 + 0.016 * u, filter: 2600 });
  }
  if (q.kind === 'sail') { // no engine: canvas that pulls, a rope that creaks in a bend, wood that rumbles
    D.flap += dt * (7 + u * 9 + (q.boost ? 6 : 0)); const f = Math.pow(Math.abs(Math.sin(D.flap) * 0.7 + Math.sin(D.flap * 2.37) * 0.3), 3); hum('drive-canvas', { type: 'noise', gain: (0.05 + 0.2 * u) * f * (q.boost ? 1.7 : 1), filter: 420, ftype: 'lowpass', q: 0.6 });
    hum('drive-wood', { type: 'square', freq: 11 + 17 * u, gain: air ? 0 : 0.05 * Math.min(1, u * 1.4), filter: 150, q: 1.4 }); D.creakT -= dt; if (q.bend > 0.55 && D.creakT <= 0 && NATURE.out) { D.creakT = 1.1 + Math.random() * 1.6; CALLS.creak(1.3, 0); }
  }
  const main = q.kind === 'sail', wind = (main ? 0.05 + 0.17 * u : 0) + 0.13 * fast * fast + (q.extra || 0); hum('drive-wind', { type: 'noise', gain: wind * (0.9 + 0.1 * Math.sin(performance.now() / 310) + 0.08 * Math.sin(performance.now() / 137)), filter: (main ? 380 : 480) + 620 * Math.min(1.5, u) + (q.boost ? 300 : 0), q: 0.7 });
  hum('drive-wheels', { type: 'noise', gain: air || q.kind === 'skiff' ? 0 : dirt[1] * Math.min(1, u * 1.6), filter: dirt[0] * (0.7 + 0.5 * u), ftype: 'lowpass', q: 0.7 });
  const st = q.slide > DRIVE.orange ? 2 : q.slide > DRIVE.blue ? 1 : 0; hum('drive-slide', { type: 'noise', gain: q.slide && !air && q.ground !== 'carpet' ? [0.06, 0.075, 0.09][st] : 0, filter: (q.ground === 'sand' ? 900 : 1500) * [1, 1.3, 1.65][st], q: 2.2 });
  hum('drive-scrape', { type: 'noise', gain: q.scrape && !air ? 0.05 * Math.min(1, u * 1.5) : 0, filter: 760, q: 2.6 });
}
const canPlay = () => AUDIO.ctx && !AUDIO.muted && AUDIO.ctx.state === 'running' && NATURE.out;
function boostSound(kind, big) {
  if (!canPlay()) return; const v = big ? 1 : 0.75; hiss(big ? 0.75 : 0.5, 0.3 * v, 'bandpass', 420, 2600, 0, 0, 0.9); voice('sine', 105, 40, 0.34, 0.42 * v, 0, 0, 0.004);
  if (kind === 'sail') hiss(0.16, 0.5 * v, 'lowpass', 1800, 300, 0, 0, 0.7); if (kind === 'toy') { const o = voice('triangle', 180, 520, 0.6, 0.22 * v, 0, 0, 0.004), t = AUDIO.ctx.currentTime; o.frequency.cancelScheduledValues(t); for (let i = 0; i < 9; i++) o.frequency.setValueAtTime(190 + 260 * Math.abs(Math.sin(i * 1.4)) * (1 - i / 11) + i * 18, t + i * 0.055); }
}
function landSound(kind, k) { if (!canPlay()) return; voice('sine', 84, 38, 0.24, 0.34 * Math.min(1, k), 0, 0, 0.004); hiss(0.2, 0.13 * Math.min(1, k), 'lowpass', 700, 160, 0, 0, 0.6); if (kind === 'toy') for (let i = 0; i < 3; i++) voice('triangle', 900 + i * 260, 700, 0.05, 0.05 * k, i * 0.045, 0, 0.002); }
function hopSound(kind) { if (canPlay()) { hiss(0.09, 0.07, 'bandpass', 900, 1700, 0, 0, 1.2); void kind; } }
// The horn is a toy. G.honk = when it was last heard: whoever stands near may jump.
function hornSound(kind) {
  if (!canPlay()) return; if (kind === 'sail') { const o = voice('sawtooth', 174, 220, 0.75, 0.10, 0, 0, 0.09); void o; voice('sawtooth', 262, 330, 0.7, 0.05, 0.03, 0, 0.12); voice('triangle', 174, 220, 0.8, 0.16, 0, 0, 0.09); return; }
  if (kind === 'toy') { voice('triangle', 720, 1380, 0.11, 0.2, 0, 0, 0.004); voice('triangle', 1380, 640, 0.17, 0.18, 0.12, 0, 0.004); return; }
  if (kind === 'skiff') { chime(); return; } for (const [f, w] of [[392, 0], [494, 0.13]]) { voice('square', f, f, 0.16, 0.05, w, 0, 0.006); voice('triangle', f, f * 1.003, 0.18, 0.14, w, 0, 0.006); }
}
function honk() { const k = G.kart; if (performance.now() / 1000 - (DSND.honkAt || -9) < 0.35) return; DSND.honkAt = performance.now() / 1000; G.honk = G.time; hornSound(k ? k.kind : 'toy'); if (k && typeof scareHens === 'function') scareHens(G.player.x, G.player.y); }

// ---------- Dust: soft clouds that grow, drift and thin out. One draw call. ----------

function makeDust(scene, n = 200, hills = true) {
  const D = { n, i: 0, live: 0, list: [], p: new Float32Array(n * 3), a: new Float32Array(n * 4), c: new Float32Array(n * 3) }, g = D.g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(D.p, 3)); g.setAttribute('a4', new THREE.BufferAttribute(D.a, 4)); g.setAttribute('col', new THREE.BufferAttribute(D.c, 3)); g.setDrawRange(0, 0);
  D.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uHill: HILL_UNIFORM, H: { value: 600 }, L: { value: 1 } },
    vertexShader: `attribute vec4 a4; attribute vec3 col; uniform float H; varying vec3 vC; varying vec4 vA; ${HILL_GLSL} void main() { vec3 q = position; ${hills ? 'q.y += hillY(q.xz);' : ''} vC = col; vA = a4; vec4 m = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(a4.x * H / max(0.6, -m.z), 0.0, H * 0.55); vA.y *= smoothstep(0.7, 2.4, -m.z); }`,
    fragmentShader: `uniform float L; varying vec3 vC; varying vec4 vA; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
      void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), t = n(q * 2.3 + vA.z * 17.0) * 0.65 + n(q * 5.1 - vA.z * 9.0) * 0.35, a = smoothstep(1.0, 0.25, r + (t - 0.5) * 0.7) * vA.y; if (a < 0.004) discard; vec3 c = vC * L * (0.82 + 0.3 * t - 0.16 * q.y); gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` });
  D.o = new THREE.Points(g, D.mat); D.o.frustumCulled = false; D.o.renderOrder = 3; scene.add(D.o);
  const col = new THREE.Color(); D.put = (x, y, z, vx, vy, vz, size, life, color, alpha = 0.4, grow = 2.2) => { col.set(color); const q = { x, y, z, vx, vy, vz, size, life, max: life, r: col.r, g: col.g, b: col.b, alpha, grow, seed: Math.random() }; if (D.list.length < n) D.list.push(q); else { D.list[D.i % n] = q; D.i++; } };
  D.step = (dt, wx = 0, wz = 0) => {
    if (!D.list.length) { if (D.live) { g.setDrawRange(0, 0); D.live = 0; } return; } const drag = Math.pow(0.12, dt); let j = 0;
    for (const q of D.list) { q.life -= dt; if (q.life <= 0) continue; q.x += (q.vx + wx) * dt; q.y += q.vy * dt; q.z += (q.vz + wz) * dt; q.vx *= drag; q.vz *= drag; q.vy *= drag; const k = 1 - q.life / q.max, i = j * 3, e = j * 4; D.p[i] = q.x; D.p[i + 1] = q.y; D.p[i + 2] = q.z; D.c[i] = q.r; D.c[i + 1] = q.g; D.c[i + 2] = q.b; D.a[e] = q.size * (1 + q.grow * Math.sqrt(k)); D.a[e + 1] = q.alpha * Math.min(1, k * 9) * (1 - k) * (1 - k * 0.4); D.a[e + 2] = q.seed; D.list[j++] = q; }
    D.list.length = j; D.live = j; g.setDrawRange(0, j); for (const n2 of ['position', 'a4', 'col']) g.attributes[n2].needsUpdate = true;
    D.mat.uniforms.H.value = (R.renderer ? R.renderer.getDrawingBufferSize(DUSTV).y : 800) / (2 * Math.tan((DUST.fov || 60) * Math.PI / 360));
  };
  return D;
}
const DUST = { world: null, fov: 60 }, DUSTV = new THREE.Vector2();
// The dust of the world you are on (metres). js/convoy.js may use it too.
function rideDust(x, y, z, vx, vy, vz, size, life, color, alpha, grow) { if (DUST.scene !== R.scene) { DUST.scene = R.scene; DUST.world = makeDust(R.scene, 260); } DUST.world.put(x, y, z, vx, vy, vz, size, life, color, alpha, grow); }

// ---------- Streaks of air: few, thin, never in front of the driver ----------

function makeStreaks(scene, n, color, inner = 3.2, outer = 11, len = 60) {
  const S = { n, q: Array.from({ length: n }, () => [Math.random() < 0.5 ? -1 : 1, inner + Math.random() * (outer - inner), 0.25 + Math.random() * 3.6, Math.random() * len]), a: new Float32Array(n * 6), len }, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(S.a, 3));
  S.o = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); S.o.frustumCulled = false; S.o.visible = false; scene.add(S.o); S.k = 0;
  // x, y, z: the driver; a: the way they go; v: m/s; want: 0..1
  S.step = (dt, x, y, z, a, v, want) => { S.k += (want - S.k) * Math.min(1, dt * 5); S.o.visible = S.k > 0.02; if (!S.o.visible) return; S.o.material.opacity = 0.34 * S.k; const c = Math.cos(a), s = Math.sin(a), l = 0.4 + v * 0.09; S.q.forEach((q, i) => { q[3] -= v * dt * 1.2; if (q[3] < -9) q[3] += len; const f = q[3], r = q[0] * q[1], j = i * 6; S.a[j] = x + c * f - s * r; S.a[j + 1] = y + q[2]; S.a[j + 2] = z + s * f + c * r; S.a[j + 3] = x + c * (f + l) - s * r; S.a[j + 4] = y + q[2]; S.a[j + 5] = z + s * (f + l) + c * r; }); g.attributes.position.needsUpdate = true; };
  return S;
}
