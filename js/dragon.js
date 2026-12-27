// The kiln dragon of Pyra. It hatches beside the wreck of your ship (js/crash.js), learns to fly on the Dragon's Chair, grows as
// big as a house on the way to the Gate (js/kiln.js) and carries you home (js/ride.js). From then on it goes where you go: it
// sleeps in your outposts, circles over every world, and comes down for one line of fire when you whistle (js/friends.js).
//   prog.buddy.kiln: 0 egg, 1 hatchling, 2 pony, 3 grown · fed: coals eaten · big: 0 to 1, how far it has grown on the way to the Gate

const DRAGON_NAME = 'Dracofour'; // the only place where its name is written: text, journal and captions read it from here
const DG = { mode: '', x: 0, z: 0, y: 0, a: 0, pitch: 0, roll: 0, vx: 0, vz: 0, k: 1, clip: '', puffT: 0, passes: [], lines: 0 };
const kilnAt = step => step < STEP_AT.p_light ? 0 : step <= STEP_AT.p_leap ? 1 : step <= STEP_AT.p_gate ? 2 : 3; // how old it is at a step of the story
const dragonHere = () => !!G.planet && kilnAge() > 0 && (G.planet.id === 'pyra' || kilnAge() === 3) && !G.prologue && !G.firstMorning && !storyFlag('crashAgain');
const kilnSize = () => { const b = buddyState(), a = kilnAge(); return a === 1 ? KILN_SCALE[1] * (1 + 0.12 * (b.fed || 0)) : a === 2 ? mix(KILN_SCALE[2], 0.74, b.big || 0) : KILN_SCALE[a]; };
const kilnAge = () => (G.prog && G.prog.buddy && G.prog.buddy.kiln) || 0;
const KILN_SCALE = [0.1, 0.14, 0.3, 1.0], KILN_WAR = 1.75, KILN_PASS = 1.55; // in the last fight it is as large as it seems: seen from below, over a field without anything to compare it with

// Its three fires: the cracks in the scales, the oven door with the throat, and the tail stone.
const KILN_CURVES = { // [seconds, oven]; 'stone' is the moment the stone catches
  act: { oven: [[0, 0.5], [0.15, 0.5], [0.7, 2.0], [0.85, 2.4], [1.7, 2.0], [2.4, 0.8]], stone: 1.0, len: 2.4 }, happy: { oven: [[0, 0.5], [0.4, 1.0], [1.3, 1.5], [1.6, 0.9], [2.6, 0.6]], len: 2.6 },
  sneeze: { oven: [[0, 0.5], [0.6, 1.8], [0.8, 2.2], [1.0, 0.5], [1.6, 0.5]], len: 1.6 }, takeoff: { oven: [[0, 0.5], [0.45, 1.4], [1.6, 0.8]], len: 1.6 },
  flyact: { hold: 2.2, stone: 0.2 }, fly: { hold: 0.75 }, sleep: { hold: 0.28, cracks: 0.55, sway: 0.1, T: 5 }, peek: { hold: 0.34, cracks: 0.55 }, sit: { hold: 0.7, sway: 0.15, T: 4 }, bow: { hold: 0.8 },
};
class KilnFire {
  constructor(root) {
    this.t = 0; this.clip = 'idle'; this.stone = 0; this.clock = 0; this.u = { value: new THREE.Vector3(1, 0.5, 0) }; this.bones = {}; const mats = new Map();
    root.traverse(o => {
      if (o.isBone) this.bones[o.name] = o; if (!o.isMesh) return; let m = mats.get(o.material);
      if (!m) {
        m = o.material.clone(); mats.set(o.material, m); this.material = m;
        m.onBeforeCompile = s => {
          s.uniforms.uFire = this.u;
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _oven; attribute float _stone; varying vec3 vFire;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFire = vec3(max(0.0, 1.0 - _oven - _stone), _oven, _stone);');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFire; uniform vec3 uFire;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fireK = dot(vFire, uFire); totalEmissiveRadiance *= fireK; totalEmissiveRadiance.g += totalEmissiveRadiance.r * 0.22 * clamp(fireK - 1.0, 0.0, 1.2);');
        }; m.customProgramCacheKey = () => 'kilnfire';
      }
      o.material = m;
    });
  }
  play(clip) { this.clip = clip; this.t = 0; }
  update(dt) {
    const at = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], easeIO((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
    const c = KILN_CURVES[this.clip] || {}; this.t += dt; this.clock += dt; const sway = Math.sin(this.clock * TAU / (c.T || 4)), oven = c.oven ? at(c.oven, this.t) : (c.hold || 0.5) + (c.sway || 0.12) * sway;
    if (c.stone !== undefined && this.t > c.stone && (!c.len || this.t < c.len)) this.stone = Math.min(1.7, this.stone + dt * 1.8); else this.stone = Math.max(0, this.stone - dt * 1.7 / 14);
    const u = this.u.value, k = Math.min(1, dt * 10); u.x += ((c.cracks || 0.9) + 0.22 * Math.max(0, oven - 0.6) + 0.08 * sway - u.x) * k; u.y += (oven - u.y) * k; u.z = this.stone * (0.93 + 0.07 * Math.sin(this.clock * 9));
  }
  age(n) { // a hatchling is nearly all belly: big head, small wings and stone, short neck
    const A = [{ head: 1.42, eye: 1.2, wing: 0.62, tail4: 0.92, tail5: 0.72, paw: 1.12, neck1: 0.92 }, { head: 1.16, eye: 1.08, wing: 0.82, tail5: 0.88 }, {}][n] || {}, b = this.bones, put = (k, s) => { if (b[k]) b[k].scale.setScalar(s || 1); };
    put('head', A.head); put('neck1', A.neck1); put('tail4', A.tail4); put('tail5', A.tail5); for (const s of 'LR') { for (const k of ['eye', 'lidU', 'lidD']) put(k + s, A.eye); put('hand' + s, A.paw); put('foot' + s, A.paw); for (const k of 'AB') put('w' + k + '_w1' + s, A.wing); }
  }
}

function loadDragon() {
  if (DG.load) return; DG.load = true;
  if (!window.SF_ASSETS || !SF_ASSETS.kiln || !THREE.GLTFLoader) return;
  parseGlb('kiln').then(g => {
    const v = DG.view = new THREE.Group(), s = DG.body = g.scene; v.add(s); v.rotation.order = 'YXZ'; DG.fire = typeof DracoBody === 'function' ? new DracoBody(s) : new KilnFire(s); DG.bones = DG.fire.bones;
    s.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; DG[/low/.test(o.name) ? 'low' : 'high'] = o; } });
    DG.mix = new THREE.AnimationMixer(s); DG.clips = g.animations; DG.clip = ''; DG.warm = 3; R.scene.add(v);
    DG.breath = makeBreath(); R.scene.add(DG.breath.m);
    DG.puff = null; SF_ASSETS.kiln = null;
  }).catch(e => console.warn('The dragon could not be loaded.', e));
}
const hasClip = name => !!DG.clips && !!THREE.AnimationClip.findByName(DG.clips, name);
const dragonDo = (name, old, once, fade) => dragonClip(hasClip(name) ? name : old, once, fade); // a move the older body does not know
function dragonAge() { const b = buddyState(); if (DG.look !== undefined) return DG.look; if (!DG.fire.look) return kilnAge() === 2 && (b.big || 0) > 0.55 ? 2 : clamp(kilnAge() - 1, 0, 2); return kilnAge() === 1 ? 0.14 * (b.fed || 0) : kilnAge() === 2 ? 0.9 + 1.0 * (b.big || 0) : 2; }
// What his eyes are on: the coal in your hand, then whoever he fights, then you.
function dragonGaze() { const f = DG.fire; if (!f.look) return; const p = G.player, e = FR.aim.kiln, L = DG.lure; if (DG.mode === 'sleep' || DG.film || G.flight) { f.look(null); return; } const s = speakerAt('dracofour'); if (s) { f.look(dgG.set(s.x, s.up, s.z), 0.9); return; } if (L) f.look(dgG.set(L.x, 1.1 + hillAt(L.x, L.z), L.z), 1); else if (DG.mode === 'roof') f.look(dgG.set(p.x / PX, 1.5, p.y / PX), 1); else if (e && !e.dead) f.look(dgG.set(e.x / PX, 1 + hillAt(e.x / PX, e.y / PX), e.y / PX), 1); else if (Math.hypot(DG.x - p.x / PX, DG.z - p.y / PX) < 14) f.look(dgG.set(p.x / PX, 1.5 + hillAt(p.x / PX, p.y / PX), p.y / PX), 0.8); else f.look(null); }
const dgG = new THREE.Vector3();
function dragonClip(name, once, fade = 0.25) {
  if (!DG.mix || (DG.clip === name && !once)) return; const c = THREE.AnimationClip.findByName(DG.clips, name); if (!c) return;
  if (!DG.act) DG.mix.stopAllAction(); // after a flight (js/ride.js) nobody knows his last movement any more: it went on for ever, and he slept with beating wings
  const a = DG.mix.clipAction(c); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once; a.setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  if (DG.act && DG.act !== a) a.crossFadeFrom(DG.act, fade, false); DG.act = a; DG.clip = name; DG.fire.play(name); DG.clipT = 0; DG.rang = false;
}
function dragonRoar(k = 1) { if (!AUDIO.ctx || !NATURE.out) return; const p = kilnAge() < 3 ? 2.6 : 1; voice('sawtooth', 96 * p, 48 * p, 1.7, 0.2 * k, 0, 0, 0.08); voice('sawtooth', 143 * p, 61 * p, 1.5, 0.12 * k, 0.04, 0.2, 0.1); voice('square', 58 * p, 37 * p, 1.9, 0.1 * k, 0, -0.2, 0.12); hiss(1.9, 0.5 * k, 'bandpass', 700 * p, 180 * p, 0, 0, 0.7); if (p === 1) hiss(2.4, 0.5 * k, 'lowpass', 240, 70, 0.1, 0, 0.6); }

// Where the fire comes out, and which way it points.
const dgP = new THREE.Vector3(), dgD = new THREE.Vector3(), dgQ = new THREE.Quaternion();
function dragonMouth() { const b = DG.bones.fire; b.getWorldPosition(dgP); dgD.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(dgQ)).normalize(); }
const dragonBreathes = () => DG.clip === 'flyact' || DG.clip === 'act' && DG.clipT > 0.8 && DG.clipT < 1.7;

function viewDragon(dt) {
  if (G.flight) return; // up there js/ride.js moves it
  const want = dragonHere() || DG.film || G.planet.id === 'pyra' && stepFrom('to_pyra'); if (want && !DG.load) loadDragon();
  const v = DG.view; if (!v) return; if (v.parent !== R.scene) R.scene.add(v, DG.breath.m);
  if (DG.warm > 0) { DG.warm--; v.visible = true; v.position.set(R.camera.position.x, -400, R.camera.position.z); DG.high.visible = DG.low.visible = true; return; } // drawn once out of sight, so that its first entrance does not stutter
  const on = want && !!DG.mode && !G.title; v.visible = on; viewFireLine(dt); if (!on) { DG.breath.hide(); return; }
  v.position.set(DG.x, DG.y, DG.z); v.rotation.set(DG.pitch, DG.a, DG.roll); v.scale.setScalar(DG.k);
  if (!DG.film && !G.cine && DG.y < 3 && Math.hypot(R.camera.position.x - DG.x, R.camera.position.z - DG.z) < 0.5 + 2.7 * DG.k) v.visible = false; // never look at the world from inside a dragon
  const c = R.camera.position, d = Math.hypot(c.x - DG.x, c.z - DG.z, c.y - DG.y - terrainY(DG.x, DG.z)) / Math.max(0.3, DG.k); DG.high.visible = d < 46; DG.low.visible = !DG.high.visible;
  if (LIVE.on && (DG.clip === 'run' || DG.clip === 'walk')) { dragonClip('idle', false, 0.4); DG.pace = 1; } // while somebody speaks he stands, and does not run on the spot; his next step brings the run back
  DG.clipT = (DG.clipT || 0) + dt; if (DG.act) DG.act.timeScale = DG.pace || 1; DG.mix.update(dt); DG.fire.age(dragonAge()); if (DG.fire.rim) { const dark = G.planet.id === 'pyra' ? 1 : nightAmount() * 0.5, a = kilnAge(); DG.fire.rim.value.set(dark * [0, 1.1, 1.0, 0.7][a], dark * [0, G.cine ? -0.25 : -0.52, 0.06, 0.08][a]); DG.fire.warm = dark * [0, 0.7, 0.45, 0.2][a]; } if (DG.fire.saddle) { DG.fire.saddle(kilnAge() === 3 && stepFrom('p_ride')); dragonGaze(); } DG.fire.update(dt); dragonNap(dt); /* js/fifth.js */
  if (dragonBreathes()) {
    v.updateMatrixWorld(true); dragonMouth(); const L = DG.line, low = DG.mode === 'pass' && L && L.t < 1.6; let len = 1.1 + 8.5 * DG.k;
    if (low) { const f = Math.min(1, L.front + 0.1), X = L.x + L.dx * (f - 0.5) * L.len, Z = L.z + L.dz * (f - 0.5) * L.len; dgD.set(X - dgP.x, 0.4 - dgP.y, Z - dgP.z); len = clamp(dgD.length() * 1.15, 6, 30); dgD.normalize(); } // over the field it goes where the ground is to burn
    const q = 1 / Math.max(dt, 0.004), mv = Math.min(1, 40 / Math.max(1, Math.hypot(DG.x - DG.lx, DG.z - DG.lz) * q)) * q; DG.breath.burn(true, dt, dgP, dgD, len, 0.12 + 0.95 * DG.k, (DG.x - DG.lx) * mv, 0, (DG.z - DG.lz) * mv);
    const at = len * 0.55; if (Math.random() < 0.8) sparks((dgP.x + dgD.x * at) * PX, (dgP.z + dgD.z * at) * PX, '#ffb04a', 3, Math.max(0.2, dgP.y + dgD.y * at), dgD.x, dgD.z, 1.2); flashLight((dgP.x + dgD.x * at) * PX, (dgP.z + dgD.z * at) * PX, '#ff9a3a', 5 + 6 * DG.k);
  } else if (DG.weld) { v.updateMatrixWorld(true); dragonMouth(); const w = DG.weld; dgD.set(w.x - dgP.x, w.y - dgP.y, w.z - dgP.z); const len = dgD.length(); dgD.normalize(); DG.breath.burn(true, dt, dgP, dgD, len * 1.05, w.w, 0, 0, 0); // a small flame, and it goes exactly there (js/homecoming.js)
  } else DG.breath.burn(false, dt, dgP, dgD, 1, 1); DG.lx = DG.x; DG.lz = DG.z;
  if (!DG.rang && (DG.clip === 'sneeze' && DG.clipT > 0.78 || DG.clip === 'happy' && DG.clipT > 1.45)) { DG.rang = true; v.updateMatrixWorld(true); dragonMouth(); smokeRing(dgP, dgD, DG.k); if (DG.clip === 'sneeze' && AUDIO.ctx && NATURE.out) { hiss(0.14, 0.5, 'highpass', 1800, 5200, 0, 0, 0.9); voice('triangle', 1100, 420, 0.12, 0.12, 0.02, 0, 0.004); } }
  if (DG.puff) { const q = DG.puff; q.t += dt; q.m.position.addScaledVector(q.d, dt * 1.1 * q.k); q.m.position.y += dt * 0.25 * q.k; q.m.scale.setScalar((0.5 + q.t * 1.5) * q.k); q.m.material.opacity = 0.75 * Math.max(0, 1 - q.t / 2.2); if (q.t > 2.2) { R.scene.remove(q.m); q.m.material.dispose(); DG.puff = null; } }
}
function smokeRing(p, d, k) {
  const m = new THREE.Mesh(geo('smoke-ring', () => new THREE.TorusGeometry(0.42, 0.13, 10, 28)), new THREE.MeshLambertMaterial({ color: '#e8dcd2', emissive: '#6a4a3a', transparent: true, opacity: 0.75, depthWrite: false })); m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); R.scene.add(m); DG.puff = { m, d: d.clone(), t: 0, k: Math.max(k, 0.16) };
}

// ---------- A line of fire on the ground ----------

const fireLineLook = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME, front: { value: 0 }, k: { value: 1 }, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + 'attribute vec3 e; varying vec3 vE; varying vec3 vW; void main() { vE = e; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float T, front, k; varying vec3 vE, vW; ${HZ_NOISE} void main() { float x = vE.x * 30.0 + vE.z * 7.0, y = vE.y, n = n2(vec2(x, y * 2.6 - T * 4.5)) * 0.5 + n2(vec2(x * 2.6, y * 5.0 - T * 8.0)) * 0.32 + n2(vec2(x * 6.0, y * 9.0 - T * 13.0)) * 0.18, near = smoothstep(1.2, 5.0, distance(vW, cameraPosition)), lit = smoothstep(front, front - 0.06, vE.x) * smoothstep(0.0, 0.04, vE.x) * smoothstep(1.0, 0.96, vE.x);
      float a = smoothstep(y * 0.95 + 0.12, y * 0.95 + 0.36, n) * (0.35 + 0.65 * near) * k * lit; vec3 c = mix(vec3(0.9, 0.12, 0.01), vec3(1.0, 0.46, 0.08), smoothstep(0.35, 0.9, a * (1.2 - y))); gl_FragColor = vec4(c * a * (0.7 - y * 0.3), 1.0); }` });
function fireLine(x, z, dx, dz, len) {
  endFireLine(); const N = 44, pos = [], e = [], idx = []; // three ragged curtains, one behind the other
  for (let r = 0; r < 3; r++) for (let i = 0; i <= N; i++) { const s = i / N, o = (r - 1) * 0.55 + Math.sin(i * 1.7 + r * 2) * 0.12, X = x + dx * (s - 0.5) * len - dz * o, Z = z + dz * (s - 0.5) * len + dx * o; pos.push(X, 0, Z, X, 3.1 - Math.abs(r - 1) * 0.7, Z); e.push(s, 0, r, s, 1, r); if (i < N) { const q = (r * (N + 1) + i) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, fireLineLook()); m.frustumCulled = false; m.material.userData.glow = true; R.scene.add(m);
  DG.line = { m, x, z, dx, dz, len, t: 0, front: 0, hit: new Set() }; return DG.line;
}
function endFireLine() { if (DG.line) { R.scene.remove(DG.line.m); DG.line.m.geometry.dispose(); DG.line.m.material.dispose(); DG.line = null; } }
function viewFireLine(dt) { const L = DG.line; if (!L) return; const u = L.m.material.uniforms; u.front.value = L.front * 1.08; u.k.value = clamp((5.4 - L.t) / 1.4, 0, 1); if (L.t > 5.4) endFireLine(); }

// ---------- What it does ----------

const DG_ARENA = { x: 108, z: 27 };
function dragonTo(mode, o) { Object.assign(DG, { mode, t: 0, pace: 1, look: undefined, road: 0, k: kilnSize(), pitch: 0, roll: 0 }, o); }
// Where the grown one is when nothing else is asked of it: around the Gate while Voss is there, asleep in your outpost, else over your head.
const nearArena = () => G.planet.id === 'pyra' && Math.hypot(G.player.x / PX - DG_ARENA.x, G.player.y / PX - DG_ARENA.z) < 46;
const kilnSleeps = () => (G.planet.id === 'pyra' || G.planet.id === 'haven') && !!zoneAt(G.player.x, G.player.y).outpost && !(G.combatT > 0);
function dragonRests(o) { dragonTo(kilnAge() < 3 ? 'follow' : stepIs('p_ride') ? 'wait' : nearArena() && !storyOver() ? 'circle' : 'sky', o); }
// How much room the camera should give him (0 to 1): all of it when he is a house beside you, or strikes in your fight.
function kilnRoom() {
  if (!kilnWith() || kilnAge() < 2 || G.kart || !DG.view) return 0; const p = G.player, d = Math.hypot(DG.x - p.x / PX, DG.z - p.y / PX);
  if (DG.mode === 'pass' || DG.mode === 'drop') return d < 34 ? 0.75 : 0; if (DG.mode !== 'follow' && DG.mode !== 'wait' || DG.y > 6) return 0; return clamp((DG.k - 0.34) / 0.5, 0, 1) * clamp((17 - d) / 6, 0, 1);
}
function stepDragon(dt) {
  const p = G.player, px = p.x / PX, pz = p.y / PX;
  if (DG.world !== R.world) { DG.world = R.world; DG.mode = ''; DG.fresh = true; DG.boss = null; DG.bed = null; DG.big = DG.puffing = null; DG.moving = false; endFireLine(); for (const b of BALLS.splice(0)) { b.m.removeFromParent(); b.c.removeFromParent(); } dragonCatchUp(); }
  if (BALLS.length) flyBalls(dt);
  G.kilnT = Math.max(0, (G.kilnT || 0) - dt); if (G.kilnT > 0 && !G.cine && Math.random() < dt * 22) sparks(p.x + Math.cos(p.angle) * 46 + rand(-14, 14), p.y + Math.sin(p.angle) * 46 + rand(-14, 14), '#ffa03a', 1, 1.2, 0, 0, 0.5);
  if (!dragonHere() || G.cine && !DG.film || friendsBusy(DG.mode) || DG.film) return;
  DG.t += dt; DG.call = Math.max(0, (DG.call || 0) - dt); const L = DG.line; if (L) { L.t += dt; if (DG.mode !== 'pass' && L.front < 1) { L.front = Math.min(1, L.front + dt * 1.5); const X = L.x + L.dx * (L.front - 0.5) * L.len, Z = L.z + L.dz * (L.front - 0.5) * L.len; if (Math.random() < 0.5) scorch(X * PX, Z * PX, 46); flashLight(X * PX, Z * PX, '#ff8a2a', 6); } lineBurns(L); } // breathed from the ground
  const age = kilnAge();
  if (!DG.mode) { if (age === 3 && kilnSleeps() && !stepIs('p_ride')) { DG.bed = sleepSpot(); dragonTo('sleep', { x: DG.bed[0], z: DG.bed[1], y: 0, a: DG.bed[2] }); } else if (age < 3) { const stays = !DG.fresh && Math.hypot(DG.x - px, DG.z - pz) < 30; DG.k = kilnSize(); DGW.spotT = 0; const [x, z] = stays ? [DG.x, DG.z] : dgwSpot(px, pz, 0.5, 2.5 + (age - 1) * (0.9 + DG.k * 6.6), 0, 0, 0); dragonRests({ x, z, y: stays ? DG.y : 0 }); } /* after a match he stays where he is; into a new world he comes on free ground */ else dragonRests({ x: px - 2, z: pz + 2, y: !stepIs('p_ride') ? 26 : 0 }); DG.fresh = false; }
  if (stepIs('p_ride') && age === 3 && (DG.mode === 'sky' || DG.mode === 'circle' || DG.mode === 'sleep')) dragonTo('wait', { k: DG.k, x: DG.x, z: DG.z, y: DG.y, come: false });
  if (DG.mode === 'follow') followOnFoot(dt, px, pz, age);
  else if (DG.mode === 'circle') { circleGate(dt); skyFire(dt); }
  else if (DG.mode === 'sky') { circleSky(dt, px, pz); skyFire(dt); }
  else if (DG.mode === 'home') flyHome(dt);
  else if (DG.mode === 'roof') onTheRoof(dt, px, pz); // js/hall.js
  else if (DG.mode === 'pass') flyPass(dt);
  else if (DG.mode === 'drop') heavyLanding(dt);
  else if (DG.mode === 'sleep') sleepBeside(dt, px, pz);
  else if (DG.mode === 'wait') waitForYou(dt, px, pz);
  if (age === 3) helpWithVoss(dt);
}
// Old saves, and pages closed in the middle: it is as old as the story says.
function dragonCatchUp() { const st = buddyState(); st.kiln = Math.max(st.kiln || 0, storyFlag('crashAgain') ? 0 : kilnAt(G.prog.story.step)); if (stepPast('p_feed')) st.fed = 3; if (stepPast('p_gate')) st.big = 1; }
function flyTowards(x, z, y, speed, dt, turn = 3, small = 0) { // small: how far he still has to go, when walls stand in his way (the pony); it slows down to turn, or it would circle round a corner
  const a = Math.atan2(x - DG.x, z - DG.z), d = Math.hypot(x - DG.x, z - DG.z), na = lerpAngle(DG.a, a, Math.min(1, dt * turn)), da = Math.atan2(Math.sin(a - DG.a), Math.cos(a - DG.a)); DG.a = na; const v = Math.min(speed, (small || d) * 2.4) * (small ? Math.max(0.2, Math.cos(a - na)) : 1); if (small) dgwMove(Math.sin(na) * v * dt, Math.cos(na) * v * dt, dt); else { DG.x += Math.sin(na) * v * dt; DG.z += Math.cos(na) * v * dt; } DG.y += (y - DG.y) * Math.min(1, dt * 2.5); DG.roll += (clamp(-da * 0.5, -0.5, 0.5) - DG.roll) * Math.min(1, dt * 3); return d;
}
// The hatchling cannot fly yet: it hops after you like a rabbit, over everything low in its way. The pony flies.
const kilnFlies = () => kilnAge() > 1;
function onFoot(d) { if (!hasClip('run')) { dragonClip('idle'); DG.pace = 2; return; } const v = Math.min(9, d * 4 + 0.6), run = v > 2.6; dragonClip(run ? 'run' : 'walk', false, 0.15); DG.pace = run ? 0.8 + v * 0.13 : 1.6; }
function hopTowards(tx, tz, speed, dt, eager = 4, left = -1) { // left: how far he still has to go, if he is to stop before the place
  const d = left < 0 ? Math.hypot(tx - DG.x, tz - DG.z) : left, [wx, wz] = dgwWay(tx, tz, dt), a = Math.atan2(wx - DG.x, wz - DG.z), v = Math.min(speed, d * eager + 0.6); DG.a = lerpAngle(DG.a, a, Math.min(1, dt * 11)); DG.hop = (DG.hop || 0) + dt * (4.2 + v * 0.55);
  dgwMove(Math.sin(a) * v * dt, Math.cos(a) * v * dt, dt); DG.y = Math.abs(Math.sin(DG.hop)) * (0.16 + v * 0.03) * (hasClip('run') ? 0.5 : 1) + DGW.lift; DG.pitch = -Math.cos(DG.hop) * 0.22 * Math.sign(Math.sin(DG.hop)); DG.roll = 0; return d;
}
function ponyTowards(tx, tz, y, speed, dt, turn, left = -1) { const d = left < 0 ? Math.hypot(tx - DG.x, tz - DG.z) : left, [wx, wz] = dgwWay(tx, tz, dt); flyTowards(wx, wz, y, speed, dt, turn, d + 1e-3); DG.y = Math.max(DG.y, DGW.lift); return d; }

// ---------- What stands in the way of the small one ----------
// He hops or flies over low things (their feet are under him: DGW.lift) and slides along everything else: walls, houses, trees, people, the edge of the land.
// Where he cannot see the place he wants to go to, he takes the way you have walked (COMPANY.way). What holds him for two seconds, or hides him from you, brings him back to you from behind the lens.
const DGW = { near: [], t: 0, via: null, lift: 0, held: 0, stuck: 0, near0: 1e9, gx: 0, gz: 0, lost: 0, backs: 0, path: null, rest: 0, findT: 0, fx: 0, fz: 0, over: false, go: 0, best: 0, chase: 0, side: 0, sideT: 0, slot: 0, better: 0, own: null, here: true, spotT: 0, o: { x: 0, y: 0, r: 0 }, b: { x: 0, y: 0, r: 0 }, w: [0, 0], s: [0, 0], world: null };
const DGW_LOW = { rock: 0.64, campfire: 0.55, crate: 0.78, scrap_pile: 0.93, tombstone: 0.98 }; // metres at size 1; what is not in this list he goes round
const dgwOver = c => { if (c.top) return c.top < 1.15 ? c.top : 0; /* js/jumptops.js */ if (!c.low || !DGW_LOW[c.low[0]]) return 0; const h = DGW_LOW[c.low[0]] * c.low[1]; return h < 1.15 ? h : 0; }; // 0: too high for him
function dgwTop(c) { // how high it really is in the picture
  if (c.top) return c.top; if (c.low.top === undefined) { let y = 0; const def = DECOR_DEFS[kitKind(c.low[0], c.x, c.y)] || DECOR_DEFS[c.low[0]]; for (const q of def ? def.parts : []) if (q.geometry && q.geometry.attributes.position) { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); y = Math.max(y, q.geometry.boundingBox.max.y); } c.low.top = clamp(Math.max(y, DGW_LOW[c.low[0]]) * c.low[1], 0, 1.6); }
  return c.low.top;
}
function dgwLook(px, pz) { // the solids round you and round him, five times a second
  const N = DGW.near; N.length = 0; const far = Math.hypot(DG.x - px, DG.z - pz) > 30, x0 = (far ? px : Math.min(px, DG.x)) - 13, x1 = (far ? px : Math.max(px, DG.x)) + 13, z0 = (far ? pz : Math.min(pz, DG.z)) - 13, z1 = (far ? pz : Math.max(pz, DG.z)) + 13, q = PX / COLLIDE_CELL;
  for (let i = Math.floor(x0 * q); i <= x1 * q; i++) for (let j = Math.floor(z0 * q); j <= z1 * q; j++) { const l = colliderGrid.get(`${i},${j}`); if (l) for (const c of l) N.push(c); }
}
const dgwBody = () => 0.1 + 1.15 * DG.k, dgwThin = () => Math.min(dgwBody(), 0.36); // the room he takes; as thin as he can make himself: he comes through wherever you do
// The rail of the big wagon and the closed doors of the Hall: only the game's own rule for the edge knows them (keepOnLand).
const dgwBars = () => LAND.layout && (LAND.layout.flat || LAND.layout.keep), dgwDeck = (x, z) => !LAND.layout || !LAND.layout.flat ? undefined : onDeck(x, z) ? 1 : onSmoke(x * PX, z * PX) ? 2 : 0;
function dgwBar(x, z, r) { const b = DGW.b; b.x = x * PX; b.y = z * PX; b.r = r * PX; b.deck = dgwDeck(x, z); keepOnLand(b, b.r); return Math.abs(b.x - x * PX) + Math.abs(b.y - z * PX) > 1; }
// 0 free, 1 something low, 2 something he cannot get over
function dgwHit(x, z, r) {
  if (landD(x, z) > -r || !DGW.over && dgwBars() && dgwBar(x, z, r)) return 2; let hit = 0; const X = x * PX, Y = z * PX, R0 = r * PX;
  for (const c of DGW.near) { const m = c.r + R0, dx = c.x - X, dy = c.y - Y; if (m > 0 && dx * dx + dy * dy < m * m) { if (!dgwOver(c)) return 2; hit = 1; } } return hit;
}
function dgwLine(ax, az, bx, bz, r) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35); for (let i = 1; i <= n; i++) if (dgwHit(ax + (bx - ax) * i / n, az + (bz - az) * i / n, r) === 2) return false; return true; }
function dgwPush(o, r) { // out of what he cannot get over
  for (let n = 0; n < 2; n++) for (const c of DGW.near) { const m = c.r + r * PX, dx = o.x - c.x, dy = o.y - c.y; if (m <= 0 || dx * dx + dy * dy >= m * m || dgwOver(c)) continue; const d = Math.hypot(dx, dy) || 1; o.x = c.x + dx / d * m; o.y = c.y + dy / d * m; }
  o.r = r * PX; keepOnLand(o, r * PX);
}
// When he runs and comes no nearer: the way round, from square to square (half a metre), the one nearest the goal first, 300 squares at most. The list of points, or null.
const DGW_8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function dgwFind(tx, tz, x0 = DG.x, z0 = DG.z, no = null) { // no(x, z): what stops somebody else (Zapachou, js/buddy.js)
  const r = dgwThin() * 0.8, wall = no || ((x, z) => dgwHit(x, z, r) === 2), key = (i, j) => (i + 64) * 128 + j + 64, from = new Map([[key(0, 0), null]]), open = [[0, 0, 0, 0]];
  for (let n = 0; n < 300 && open.length; n++) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const q = open[b], x = x0 + q[1] / 2, z = z0 + q[2] / 2; open[b] = open[open.length - 1]; open.pop();
    if (Math.hypot(tx - x, tz - z) < 0.75) { const L = [[tx, tz]]; for (let c = q; c; c = from.get(key(c[1], c[2]))) L.unshift([x0 + c[1] / 2, z0 + c[2] / 2]); return L; }
    for (const [u, v] of DGW_8) { const i = q[1] + u, j = q[2] + v, k = key(i, j), a = x0 + i / 2, c = z0 + j / 2; if (Math.abs(i) > 60 || Math.abs(j) > 60 || from.has(k) || wall(a, c) || u && v && wall((a + x) / 2, (c + z) / 2)) continue; from.set(k, q); const g = q[3] + (u && v ? 0.71 : 0.5); open.push([g + Math.hypot(tx - a, tz - c), i, j, g]); }
  }
  return null;
}
// The way to a place: straight if nothing stands between, else the last corner behind you that he can see. Gives the point he makes for.
const dgwCalm = () => { DGW.held = DGW.stuck = DGW.backs = 0; DGW.near0 = 1e9; DGW.path = null; };
function dgwWay(tx, tz, dt) {
  const W = DGW, w = W.w, p = G.player, d0 = W.path && W.via ? Math.hypot(W.via[0] - DG.x, W.via[1] - DG.z) + W.rest : Math.hypot(tx - DG.x, tz - DG.z); W.t -= dt; W.findT = Math.max(0, W.findT - dt);
  if (Math.abs(tx - W.gx) + Math.abs(tz - W.gz) > 1.5) { if (Math.abs(tx - W.gx) + Math.abs(tz - W.gz) > 4) W.go = W.t = 0; W.gx = tx; W.gz = tz; W.near0 = 1e9; W.path = null; } if (d0 < W.near0 - 0.25) { W.near0 = d0; W.stuck = 0; } else W.stuck += dt; // he runs, but he comes no nearer: that is held too
  if (W.stuck > 0.8 && !(W.findT > 0) && !W.ghost && d0 < 25) { W.findT = 1.5; dgwLook(p.x / PX, p.y / PX); W.path = dgwFind(tx, tz); if (W.path) { W.near0 = 0; for (let i = 1; i < W.path.length; i++) W.near0 += Math.hypot(W.path[i][0] - W.path[i - 1][0], W.path[i][1] - W.path[i - 1][1]); W.t = W.go = 0; } else { W.findT = Math.hypot(DG.x - W.fx, DG.z - W.fz) > 1.5 ? 0.8 : 4; W.fx = DG.x; W.fz = DG.z; } } // stuck goes on counting until he has come nearer on this way
  W.go = Math.max(0, W.go - dt); if (W.via && Math.hypot(W.via[0] - DG.x, W.via[1] - DG.z) < 0.5) W.t = 0;
  if (W.t <= 0) {
    W.t = 0.2; dgwLook(p.x / PX, p.y / PX); W.via = null; const r = dgwThin() * 0.7; const d = Math.hypot(tx - DG.x, tz - DG.z);
    if (Math.hypot(p.x / PX - DG.x, p.y / PX - DG.z) < 0.9) { W.go = 2; W.best = d; } else if (W.go > 0 && d < W.best - 0.15) { W.go = Math.max(W.go, 1); W.best = d; } // he is with you: from here he goes straight and slides along what is there, as long as he gets nearer
    const P = W.path; if (P) { let k = P.length - 1; while (k >= 0 && !dgwLine(DG.x, DG.z, P[k][0], P[k][1], r)) k--; if (k >= 0 && k < P.length - 1) { if (Math.hypot(P[k][0] - DG.x, P[k][1] - DG.z) < 0.4) k++; W.via = P[k]; W.rest = 0; for (; k < P.length - 1; k++) W.rest += Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); W.go = 0; } else W.path = null; }
    if (!W.path && !W.ghost && !(W.go > 0) && !dgwLine(DG.x, DG.z, tx, tz, r)) { const L = COMPANY.way; if (dgwLine(DG.x, DG.z, p.x / PX, p.y / PX, r)) W.via = [p.x / PX, p.y / PX]; else for (let i = L.length - 1, n = 0; i >= 0 && n < 16; i--, n++) if (dgwLine(DG.x, DG.z, L[i][0], L[i][1], r)) { W.via = Math.hypot(L[i][0] - DG.x, L[i][1] - DG.z) > 0.8 ? L[i] : L[i + 1] || [p.x / PX, p.y / PX]; break; } /* where he stands on your trail he goes on to its next point, seen or not: you walked there */ }
  }
  w[0] = W.via ? W.via[0] : tx; w[1] = W.via ? W.via[1] : tz; return w;
}
// One step. He slides along a wall like you; before a wall he turns to the side on which he gets on.
function dgwMove(dx, dz, dt) {
  const W = DGW, o = W.o, L = Math.hypot(dx, dz); if (L < 1e-6) return; const side = dgwDeck(DG.x, DG.z), yours = side === undefined || G.player.deck === 3 ? side : G.player.deck ?? dgwDeck(G.player.x / PX, G.player.y / PX); W.over = o.over = side !== yours; // you are off the wagon and he is not, or the other way round: he hops over the rail after you
  const ux = dx / L, uz = dz / L, x0 = DG.x, z0 = DG.z; let got = L;
  if (W.ghost) { DG.x += dx; DG.z += dz; } // a place of the story inside something solid
  else {
    const wide = dgwBody(), thin = dgwThin(), tight = thin < wide && dgwHit(x0, z0, wide) === 2;
    const go = (a, b, r) => { o.x = (x0 + a) * PX; o.y = (z0 + b) * PX; o.deck = side; dgwPush(o, r); let ex = o.x / PX - x0, ez = o.y / PX - z0; const l = Math.hypot(ex, ez); if (l > 1.6 * L) { ex *= 1.6 * L / l; ez *= 1.6 * L / l; } o.x = x0 + ex; o.y = z0 + ez; return ex * ux + ez * uz; }; // out of a wall never faster than he runs
    got = go(dx, dz, tight ? thin : wide); if (got < 0.3 * L && !tight && thin < wide) got = go(dx, dz, thin); if (got < 0.3 * L && W.held > 0.5) got = go(dx, dz, thin * 0.7); // as narrow as the line he sees along (dgwWay)
    W.sideT = Math.max(0, W.sideT - dt); if (got < 0.3 * L || W.sideT > 0 && got < 0.8 * L) { if (got < 0.3 * L) W.sideT = 0.4; W.side = W.side || ((DG.hop || 0) % 2 < 1 ? 1 : -1); go(dx * 0.2 - uz * L * W.side, dz * 0.2 + ux * L * W.side, thin); if (Math.hypot(o.x - x0, o.y - z0) < 0.4 * L) W.side = -W.side; } else if (got > 0.8 * L) W.side = 0; // a side once chosen he keeps for a moment, or he trembles before the wall
    if (dgwHit(o.x, o.y, thin * 0.6) < 2 || dgwHit(x0, z0, thin * 0.6) === 2) { DG.x = o.x; DG.z = o.y; } else got = 0;
  }
  W.held = Math.max(W.stuck - 1, got < 0.3 * L ? W.held + dt : W.held - dt * 2, 0);
  let up = 0; for (const c of W.near) if ((c.low || c.top) && dgwOver(c)) { const e = Math.hypot(DG.x - c.x / PX, DG.z - c.y / PX) - c.r / PX - 0.12; if (e < 0.75) up = Math.max(up, (dgwTop(c) + 0.06) * sstep(0.75, 0, e)); } W.lift += clamp(up - W.lift, -5 * dt, 14 * dt); W.over = false;
}
const dgwStand = () => { if (DGW.lift > 0) { if (dgwHit(DG.x, DG.z, 0.05) === 1) DG.y = Math.max(DG.y, DGW.lift); else DGW.lift = 0; } }; // he stopped on something low: then he stands on it
// Where he waits: beside the line of your eyes, where you see him. If something stands there: nearer, on the other side, at your side, behind you.
const DGW_SPOTS = []; for (const f of [1, 0.75, 0.55, 0.38, 1.3]) for (const q of [1, -1, 2, -2, 3.2, -3.2, 4.6, -4.6, 6]) DGW_SPOTS.push([q, f, Math.abs(q) * 0.5 + (q < 0 ? 0.3 : 0) + (f > 1 ? 4 : (1 - f) * 1.9)]); DGW_SPOTS.sort((a, b) => a[2] - b[2]);
function dgwFree(x, z, slim) { // room for all of him: he looks at you, so his tail lies on the far side. slim 1: his tail may touch, 2: only just room enough
  if (dgwHit(x, z, (slim > 1 ? dgwThin() : dgwBody()) + 0.05) || waterDepthAt(x * PX, z * PX) > 0.5) return false; const p = G.player, dx = x - p.x / PX, dz = z - p.y / PX, l = Math.hypot(dx, dz) || 1, t = 3 * DG.k; return dgwHit(x + dx / l * t, z + dz / l * t, slim ? 0 : 0.05 + 0.4 * DG.k) < 2 && dgwLine(p.x / PX, p.y / PX, x, z, dgwThin() * 0.7);
}
function dgwNook(px, pz) { // a narrow place: he looks for room for his whole body anywhere round you, and keeps what he finds
  for (const r of [4, 4.7, 3.3, 5.4, 2.6, 6.2, 7, 7.8, 2, 1.5]) for (let i = 0; i < 28; i++) { const a = R.cam.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 28, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (dgwFree(x, z, 1)) return [x, z]; } return null;
}
function dgwSpot(px, pz, side, back, ax, az, dt) {
  const W = DGW, s = W.s, at = i => { const q = DGW_SPOTS[i], a = R.cam.yaw + side * q[0], b = back * q[1]; s[0] = px + Math.cos(a) * b + ax * q[1]; s[1] = pz + Math.sin(a) * b + az * q[1]; return s; };
  if ((W.spotT -= dt) <= 0) {
    W.spotT = 0.25; if (W.world !== R.world) { Object.assign(W, { world: R.world, held: 0, lost: 0, slot: 0, own: null, via: null, ghost: false, lift: 0 }); } dgwLook(px, pz); const n = DGW_SPOTS.length, first = slim => { for (let i = 0; i < n; i++) { at(i); if (dgwFree(s[0], s[1], slim)) return i; } return n; }; let i = n; for (W.slim = 0; (i = first(W.slim)) === n && W.slim < 1;) W.slim++;
    if (W.own && (Math.hypot(W.own[0] - px, W.own[1] - pz) > 9 || !dgwFree(W.own[0], W.own[1], 1) || i < n && ++W.better > 3)) { W.own = null; W.better = 0; } if (!W.own && i === n) { W.own = dgwNook(px, pz); if (!W.own) { W.slim = 2; i = first(2); } } if (W.own) W.slim = 1;
    const keep = W.slot >= 0 && dgwFree(...at(W.slot), W.slim); if (W.own) W.slot = -1; else if (!keep) { W.slot = i < n ? i : -1; W.better = 0; } else if (i < W.slot) { if (++W.better > 3) { W.slot = i; W.better = 0; } } else W.better = 0; // a better place must be free for a second: he does not tremble between two
    W.here = dgwFree(DG.x, DG.z, W.slim); const hid = !dgwLine(px, pz, DG.x, DG.z, 0.05), far = Math.hypot(DG.x - px, DG.z - pz) > back + 13; W.lost = hid || far ? W.lost + 0.25 : Math.max(0, W.lost - 0.5);
  }
  if (W.own) { s[0] = W.own[0]; s[1] = W.own[1]; return s; } if (W.slot >= 0) return at(W.slot); s[0] = px; s[1] = pz; if (W.here) { s[0] = DG.x; s[1] = DG.z; } return s; // no room anywhere: he stays where he is, or comes to your feet
}
// Held, hidden or left behind: he comes round the corner behind you, the second time in a row from close by. Nobody sees him go or come, unless it takes too long.
function dgwBack(px, pz) {
  const W = DGW, L = COMPANY.way, gone = Math.hypot(DG.x - px, DG.z - pz) > 34, late = gone || Math.max(W.held, W.lost) > 5; if (!late && inPicture(DG.x, DG.z) && dgwLine(R.camera.position.x, R.camera.position.z, DG.x, DG.z, 0)) return false; dgwLook(px, pz);
  const ok = (x, z, seen) => dgwHit(x, z, dgwThin()) === 0 && (seen || !inPicture(x, z)) && dgwLine(px, pz, x, z, 0.05), put = (x, z) => { DG.x = x; DG.z = z; DG.y = kilnFlies() ? 0.75 + DG.k * 2.4 : 0; DG.moving = true; W.backs++; Object.assign(W, { held: 0, stuck: 0, path: null, near0: 1e9, lost: 0, t: 0, spotT: 0, lift: 0, side: 0, via: null }); return true; };
  for (let i = L.length - 1; i >= 0; i--) { const d = Math.hypot(L[i][0] - px, L[i][1] - pz); if (d > 12) break; if (d > (W.backs ? 1 : 2) && ok(L[i][0], L[i][1])) return put(L[i][0], L[i][1]); }
  for (const seen of late ? [false, true] : [false]) for (const r of W.backs ? [2, 1.5, 3, 4, 5, 6] : [6, 7.5, 5, 4, 3, 2]) for (const q of [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.6, -1.6, 2.4, -2.4]) { const a = R.cam.yaw + Math.PI + q, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (ok(x, z, seen)) return put(x, z); }
  return late ? put(px, pz) : false;
}
function followOnFoot(dt, px, pz, age) {
  const p = G.player, size = kilnSize(); DG.k += (size - DG.k) * Math.min(1, dt * 1.2); const k = DG.k, flies = kilnFlies();
  if (DG.big && (DG.big.dead || G.time > (DG.bigEnd || 0) && !FR.order)) DG.big = null; if (DG.big && !DG.bigEnd) DG.bigEnd = G.time + 7; if (!DG.big) DG.bigEnd = 0;
  DG.puffT = (DG.puffT ?? 1) - dt; if (DG.lure) { followLure(dt, px, pz); return; } DGW.noFoe = Math.max(0, (DGW.noFoe || 0) - dt); const foe = DG.call > 0 || DGW.noFoe > 0 || kilnWaits() || stepIs('p_match') && typeof matchHere === 'function' && matchHere() ? null : DG.big || friendFoe('kiln'); FR.aim.kiln = foe;
  // It goes to whoever it has picked, stops in front of them and blows.
  if (foe) {
    const ex = foe.x / PX, ez = foe.y / PX, off = foe.r / PX + 1.1 + k * 4.2, d = Math.hypot(DG.x - ex, DG.z - ez), face = Math.atan2(ex - DG.x, ez - DG.z); DG.idleT = 0;
    if (DG.puffing) { const q = DG.puffing; DG.a = lerpAngle(DG.a, face, Math.min(1, dt * 14)); DG.pitch *= Math.pow(0.01, dt); if (flies) DG.y += ((foe.type.fly ? 0.8 : 0) - DG.y) * Math.min(1, dt * 6); else DG.y = Math.max(0, DG.y - dt * 3); dgwStand(); if ((q.t -= dt) <= 0) { DG.puffing = null; kilnPuff(q.e, q.big); } return; }
    if (d > off + (DGW.held > 0.4 ? 5 : 0.8)) { DG.moving = true; if (flies) { dragonClip('fly'); DG.pace = 1.7; ponyTowards(ex, ez, 0.9 + k * 1.4, 13, dt, 9, d - off); } else { onFoot(d); hopTowards(ex, ez, 9.5, dt, 4, d - off); } if ((DGW.chase += dt) > 6) { DGW.noFoe = 3; DGW.chase = 0; } else if (DGW.held > 2 && dgwBack(px, pz)) { DGW.noFoe = 0.8; DGW.chase = 0; } return; } // something holds him: he blows from where he is, or comes back to you and tries again
    DG.moving = false; DGW.chase = 0; DG.a = lerpAngle(DG.a, face, Math.min(1, dt * 10)); DG.pitch *= Math.pow(0.02, dt); DG.roll *= Math.pow(0.02, dt); if (flies) DG.y += (0 - DG.y) * Math.min(1, dt * 5); else DG.y = Math.max(0, DG.y - dt * 3); dgwStand(); DG.pace = 1;
    if (DG.puffT <= 0) { const big = foe === DG.big && FR.ready.kiln >= 1; DG.puffT = FRIEND.kiln.every * friendPace(); DG.puffAt = G.time; DG.puffing = { e: foe, t: 0.34, big }; dragonClip('act', true, 0.08); if (DG.act) DG.act.time = 0.55; DG.clipT = 0.55; if (big) dragonRoar(0.7); }
    else if (!(DG.clip === 'act' && DG.clipT < 2)) dragonClip(age === 1 ? 'sit' : 'idle');
    return;
  }
  DG.puffing = null; const spark = zapWith() && !stepPast('h_wrench') ? 1 : 0; // for the first day the two friends keep their distance
  const back = age === 1 ? 2.5 + 1 * clamp((DG.hs || 0) / 3, 0, 1) : 3.4 + k * 6.6, hand = lookMode() ? LOOK.hand : 1, run = (DG.hs = mix(DG.hs || 0, Math.min(9, Math.hypot(px - (DG.hx ?? px), pz - (DG.hz ?? pz)) / Math.max(dt, 0.004)), Math.min(1, dt * 5))) > 1 ? 0.55 : 0, [tx, tz] = dgwSpot(px, pz, hand * (age === 1 ? 0.5 : 0.56), back, Math.cos(p.angle) * run * 2, Math.sin(p.angle) * run * 2, dt), // in front of you, where you can see him, on the side the camera looks past you, on free ground
    d = Math.hypot(tx - DG.x, tz - DG.z), up = 0.75 + k * 2.4; DG.hx = px; DG.hz = pz;
  if ((d > 34 || DGW.held > 2 || DGW.lost > 2) && dgwBack(px, pz)) return;
  if (d > (DG.moving ? DGW.here ? 0.5 : 0.12 : !DGW.here ? 0.3 : (run || age === 1 ? 1.1 : 2.2) + k)) { DG.moving = true; DG.idleT = 0; if (flies) { dragonClip('fly'); DG.pace = 1.6 - k * 0.7; ponyTowards(tx, tz, up + Math.sin(G.time * 5) * 0.08, 9.5, dt, 6); } else { onFoot(d); hopTowards(tx, tz, 8.6, dt); } return; }
  DG.moving = false; dgwCalm(); DGW.lift = 0; DG.idleT = (DG.idleT || 0) + dt; if (flies) DG.y += (0 - DG.y) * Math.min(1, dt * 5); else DG.y = Math.max(0, DG.y - dt * 3); DG.roll *= Math.pow(0.02, dt); DG.pitch *= Math.pow(0.02, dt); DG.pace = 1;
  const look = Math.atan2(px - DG.x, pz - DG.z); DG.a = lerpAngle(DG.a, look, Math.min(1, dt * 3));
  if (DG.clip === 'sneeze' && DG.clipT < 1.6 || DG.clip === 'act' && DG.clipT < 2.4 || DG.clip === 'happy' && DG.clipT < 2.6) { /* let it finish */ } else if (DG.clip === 'curious' && DG.clipT < 2.7) { /* his head on one side */ } else if (DG.idleT > (age === 1 ? 5 : 9) && G.combatT <= 0) { DG.idleT = 0; if (hasClip('curious') && (DG.turnN = (DG.turnN || 0) + 1) % 2) { dragonClip('curious', true, 0.3); mrrpKiln(0.7); } else { dragonClip('sneeze', true); if (zapWith()) BD.fluff = 1.5; } } else dragonDo(age === 1 && stepIs('p_leap') && Math.hypot(DG.x - LEDGE.x, DG.z - LEDGE.z) < 7 ? 'scared' : age === 1 ? 'sit' : 'idle', age === 1 ? 'sit' : 'idle');
}
// Something it wants, or a place it is told to stand on (js/kiln.js).
function followLure(dt, px, pz) {
  const L = DG.lure, d = Math.hypot(L.x - DG.x, L.z - DG.z), G0 = DGW; DG.puffing = null; G0.lureT = d > 0.35 && G0.held > 1.2 ? 3 : Math.max(0, (G0.lureT || 0) - dt);
  if (d > 0.35) { DG.moving = true; G0.ghost = G0.lureT > 0 || !L.face && d < 4 && dgwHit(L.x, L.z, 0.05) === 2; if (kilnFlies()) { dragonClip('fly'); DG.pace = 2.2; } else onFoot(d); if (kilnFlies()) ponyTowards(L.x, L.z, 0.9, 10, dt, 7); else hopTowards(L.x, L.z, 11, dt, 9); G0.ghost = false; return; } // the story waits for him: what holds him for a second, or a place inside something solid, he goes through as before
  DG.moving = false; DG.y = Math.max(0, DG.y - dt * 3); dgwStand(); DG.pitch *= Math.pow(0.02, dt); DG.roll *= Math.pow(0.02, dt); DG.pace = 1; const to = L.look || [px, pz]; DG.a = lerpAngle(DG.a, Math.atan2(to[0] - DG.x, to[1] - DG.z), Math.min(1, dt * 6)); if (!(DG.clip === 'happy' && DG.clipT < 2.4)) dragonDo(stepIs('p_leap') && kilnAge() === 1 ? 'scared' : 'idle', 'idle');
}
// One breath: on the one in front, and with the big one on everybody around it.
function kilnPuff(e, big) {
  if (e.dead) return; const age = kilnAge(), ex = e.x / PX, ez = e.y / PX, all = big ? G.enemies.filter(q => !q.dead && !friendlyBeast(q) && dist(q.x, q.y, e.x, e.y) < (2.2 + DG.k * 5) * PX + q.r) : [e];
  if (FR.fight) FR.fight.kiln = true; if (big) { FR.ready.kiln = 0; DG.big = null; shockwave(e.x, e.y, 0.8); shakeCamera(10); scorch(e.x, e.y, 80 + DG.k * 90); flashLight(e.x, e.y, '#ff9a3a', 9); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; sparks(e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 50, '#ffb04a', 3, 0.6, Math.cos(a), Math.sin(a), 1.3); } } else flashLight(e.x, e.y, '#ff9a3a', 5);
  for (const q of all) friendHit(q, 'kiln', isBoss(q) ? (big ? FRIEND.kiln.bigBoss : FRIEND.kiln.boss) : FRIEND.kiln.share[age - 1] * (big ? 2 : 1) * (q.elite ? 0.5 : 1), { burn: 0.12, dx: q.x / PX - DG.x, dy: q.y / PX - DG.z, push: big ? 420 : 160, big });
}
const dragonCalms = e => DG.mode && kilnAge() > 0 && (kilnAge() === 3 || Math.hypot(e.x / PX - DG.x, e.y / PX - DG.z) < 13);
function circleGate(dt) { DG.pace = 0.85; dragonClip('fly'); const w = 0.26, a = (DG.phase = (DG.phase === undefined ? 2.4 : DG.phase) + w * dt), war = !!(DG.boss && !DG.boss.dead), r = war ? 34 : 42, X = DG_ARENA.x - 4 + Math.cos(a) * r, Z = -20 + Math.sin(a) * r * 0.9, Y = (war ? 24 : 31) + Math.sin(a * 2.3) * 5; DG.k += ((war ? KILN_WAR : KILN_SCALE[3]) - DG.k) * Math.min(1, dt * 0.8); const k = Math.min(1, dt * (0.6 + DG.t)); DG.x += (X - DG.x) * k; DG.z += (Z - DG.z) * k; DG.y += (Y - DG.y) * Math.min(1, dt * 1.2); DG.a = lerpAngle(DG.a, Math.atan2(-Math.sin(a), Math.cos(a) * 0.9), Math.min(1, dt * 2)); DG.roll += (-0.42 - DG.roll) * Math.min(1, dt); DG.pitch *= Math.pow(0.1, dt); }
// High over your head, wherever that is: a shape against the sky.
function circleSky(dt, px, pz) {
  if (kilnSleeps() && DG.t > 2 && !FR.fight) { DG.bed = DG.bed || sleepSpot(); if (Math.hypot(px - DG.bed[0], pz - DG.bed[1]) < 55) { dragonTo('home', { k: DG.k, x: DG.x, z: DG.z, y: DG.y }); return; } }
  if (nearArena() && !storyOver()) { dragonTo('circle', { k: DG.k, x: DG.x, z: DG.z, y: DG.y, phase: Math.atan2((DG.z + 20) / 0.9, DG.x - DG_ARENA.x + 4) }); return; }
  if (DG.t > 1.2 && roofOver(px, pz)) { dragonTo('roof', { k: DG.k, x: DG.x, z: DG.z, y: DG.y, seat: false, offT: 0 }); return; } // Glacius: he does not fit through the door, so he lies down on the glass (js/hall.js)
  DG.pace = 0.9; if (!(DG.spitT > 0)) dragonClip('fly'); const w = 0.34, a = DG.phase = (DG.phase === undefined ? 1 : DG.phase) + w * dt, low = FR.fight ? 1 : 0, r = low ? 15 : 25, X = px + Math.cos(a) * r, Z = pz + Math.sin(a) * r, Y = (low ? 12.5 : 23) + Math.sin(a * 1.7) * (low ? 1.5 : 3), k = Math.min(1, dt * (0.5 + DG.t * 0.5)); if (Math.hypot(X - DG.x, Z - DG.z) > 120) { DG.x = X; DG.z = Z; }
  DG.k += (KILN_SCALE[3] * 1.15 - DG.k) * Math.min(1, dt); DG.x += (X - DG.x) * k; DG.z += (Z - DG.z) * k; DG.y += (Y - DG.y) * Math.min(1, dt * (low ? 2 : 1.1)); DG.a = lerpAngle(DG.a, Math.atan2(-Math.sin(a), Math.cos(a)), Math.min(1, dt * 2)); DG.roll += (-0.42 - DG.roll) * Math.min(1, dt); DG.pitch *= Math.pow(0.1, dt);
}
// Between two lines of fire he spits: one ball of fire, on somebody you are not fighting.
const BALLS = [];
function skyFire(dt) {
  DG.spitT = Math.max(0, (DG.spitT || 0) - dt); DG.puffT = Math.max(0, (DG.puffT ?? 1) - dt); if (G.cine || !DG.view) return; const e = friendFoe('kiln'); FR.aim.kiln = e; if (!e || DG.puffT > 0) return;
  DG.puffT = FRIEND.kiln.every * friendPace(); DG.spitT = 0.7; dragonClip('flyact', false, 0.1); spitAt(e);
}
function spitAt(e, then) { // a ball of fire for an enemy, or for anything with x and y
  if (AUDIO.ctx && NATURE.out) hiss(0.5, 0.3, 'bandpass', 420, 1100, 0, 0, 0.6);
  DG.view.updateMatrixWorld(true); dragonMouth(); const m = glow('#ff8a2a', 3.4, dgP.x, dgP.y, dgP.z, R.scene, 0.95), c = glow('#fff0c0', 1.5, 0, 0, 0, R.scene, 0.95), d = Math.hypot(dgP.x - e.x / PX, dgP.y, dgP.z - e.y / PX); BALLS.push({ m, c, e, then, t: 0, secs: clamp(d / 30, 0.35, 0.8), x: dgP.x, y: dgP.y, z: dgP.z, ex: e.x, ey: e.y });
}
function flyBalls(dt) {
  for (let i = BALLS.length; i--;) {
    const b = BALLS[i], e = b.e; b.t += dt; if (!e.dead) { b.ex = e.x; b.ey = e.y; } const k = Math.min(1, b.t / b.secs), x = mix(b.x, b.ex / PX, k), z = mix(b.z, b.ey / PX, k), y = mix(b.y, 0.9 + (e.type.fly || 0), k * k * 0.4 + k * 0.6); b.m.position.set(x, y, z); b.c.position.set(x, y, z); b.m.scale.setScalar(3 + Math.random() * 0.8);
    if (R.particles.length < 900) for (let n = 0; n < 2; n++) R.particles.push({ x, y, z, vx: rand(-1, 1), vy: rand(-0.5, 1.5), vz: rand(-1, 1), life: 0.45, max: 0.45, size: rand(0.1, 0.24), color: new THREE.Color(Math.random() < 0.5 ? '#ffb050' : '#ff6a20'), grav: 0 });
    if (k < 1 && G.planet && b.m.parent) continue; b.m.removeFromParent(); b.c.removeFromParent(); BALLS.splice(i, 1); if (k < 1) continue; if (b.then) b.then();
    burst(b.ex, b.ey, '#ff9a3a', 26, 0.8); sparks(b.ex, b.ey, '#ffd08a', 16, 0.7, 0, 0, 1.5); flashLight(b.ex, b.ey, '#ff9a3a', 9); scorch(b.ex, b.ey, 52); shakeCamera(3); if (FR.fight) FR.fight.kiln = true;
    if (!e.dead) friendHit(e, 'kiln', isBoss(e) ? FRIEND.kiln.boss : FRIEND.kiln.share[2] * (e.elite ? 0.5 : 1), { burn: 0.12, dx: b.ex / PX - b.x, dy: b.ey / PX - b.z, push: 190 });
  }
}
function flyHome(dt) { // down to its bed beside the landing pad
  const [x, z, a] = DG.bed, d = flyTowards(x, z, clamp(DG.t < 1 ? 20 : 20 - (DG.t - 1) * 5, 0.2, 20), 13, dt, 2.2); DG.k += (KILN_SCALE[3] - DG.k) * Math.min(1, dt); dragonClip(DG.y < 2 ? 'land' : 'fly', DG.y < 2, 0.3); if (!kilnSleeps()) { dragonTo('sky', { k: DG.k, x: DG.x, z: DG.z, y: DG.y }); return; }
  if (d < 1.2 && DG.y < 0.5 || DG.t > 14) { dragonTo('sleep', { x, z, y: 0, a }); shakeCamera(8); sfx('thump', 0.7); }
}
// On Pyra's rim: it stands beside you, one wing low, and looks at you.
function standFire(e) { // from where he stands
  FR.ready.kiln = 0; if (DG.mode !== 'wait') return; const x = e.x / PX, z = e.y / PX, dx = x - DG.x, dz = z - DG.z, l = Math.hypot(dx, dz) || 1; DG.come = false; DG.a = Math.atan2(dx, dz); dragonClip('act', true, 0.15); dragonRoar(0.8); sfx('boom', 0.6); shakeCamera(6); fireLine(x, z, -dz / l, dx / l, 15);
}
function waitForYou(dt, px, pz) {
  const far = Math.hypot(px - DG.x, pz - DG.z); // you ran off: he comes after you and lands beside you
  DG.farT = far > 5.2 ? (DG.farT || 0) + dt : 0; if ((far > 17 || DG.farT > 5) && !DG.come && stepIs('p_ride')) { DG.farT = 0; DG.come = [px, pz]; for (let i = 0; i < 16; i++) { const a = Math.atan2(DG.z - pz, DG.x - px) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4, x = px + Math.cos(a) * 4.7, z = pz + Math.sin(a) * 4.7; if (!blockedAt(x * PX, z * PX, 70) && walkable(x * PX, z * PX, 60) && walkLine(px * PX, pz * PX, x * PX, z * PX)) { DG.come = [x, z]; break; } } }
  if (DG.come) { const [x, z] = DG.come, d = Math.hypot(x - DG.x, z - DG.z); dragonClip('fly', false, 0.3); DG.pace = 1.1; flyTowards(x, z, clamp(d - 1, 0, 5), 15, dt, 4); if (d < 0.5) { DG.come = false; if (DG.y > 0.6) sfx('thump', 0.6); } return; }
  DG.y *= Math.pow(0.02, dt); DG.k = 1; DG.pitch *= Math.pow(0.02, dt); DG.roll *= Math.pow(0.02, dt); if (!(DG.clip === 'act' && DG.clipT < 2.4 || DG.clip === 'bow' && DG.clipT < 3.4)) dragonClip('idle', false, 0.5); if (DG.clip !== 'act') DG.a = lerpAngle(DG.a, Math.atan2(px - DG.x, pz - DG.z), Math.min(1, dt * 0.8)); }
function sleepSpot() { // open ground near the pad, out of everybody's way: [x, z, angle]
  if (lineDay()) return hullBed(); // js/fifth.js
  const s = shipPos(), sx = s.x / PX, sz = s.y / PX, folk = NPCS.filter(n => ZONE_BY_ID[n.zone].planet === G.planet.id).map(npcPos), hit = (x, z) => blockedAt(x * PX, z * PX, 34) ? 1 : 0; let best = [sx + 12, sz, 0], bs = 1e9;
  for (let r = 9; r <= 26; r += 1) for (let i = 0; i < 36; i++) {
    const a = i / 36 * TAU, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; let n0 = r * 0.3 + Math.max(0, landD(x, z) + 5) * 4 + hit(x, z) * 9; if (n0 >= bs) continue; for (const f of folk) if (Math.hypot(f.x / PX - x, f.y / PX - z) < 6) n0 += 8;
    for (let w = 0; w < 8; w++) { const q = w / 8 * TAU, u = Math.sin(q), v = Math.cos(q); let n = n0; for (const [l, m] of [[4.4, 0], [3.2, 1.2], [3.2, -1.2], [1.6, 2], [1.6, -2], [-1, 2.2], [-1, -2.2], [-2.8, 1.4], [-2.8, -1.4], [-4.6, 0], [-6, 0]]) n += hit(x + u * l + v * m, z + v * l - u * m) * 3; if (n < bs) { bs = n; best = [x, z, q]; } }
  }
  return best;
}
function sleepBeside(dt, px, pz) {
  if (!DG.bed) { const q = sleepSpot(); DG.bed = q; DG.x = q[0]; DG.z = q[1]; DG.y = 0; DG.a = q[2]; }
  const p = G.player, d = Math.hypot(px - DG.x, pz - DG.z), solid = 3.1 + p.r / PX; if (d < solid && !G.dialogue) { const l = d || 1; p.x = (DG.x + (px - DG.x) / l * solid) * PX; p.y = (DG.z + (pz - DG.z) / l * solid) * PX; }
  if (!kilnSleeps() && d > 16 || DG.call > 0) { dragonTo('sky', { x: DG.x, z: DG.z, y: 0.5, phase: Math.atan2(DG.z - pz, DG.x - px) }); dragonClip('takeoff', true, 0.2); sfx('rushUp', 0.4); DG.call = 0; return; }
  if (d < 9 && !DG.peeked && (G.time > (DG.peekT || 0))) { DG.peeked = true; dragonClip('peek', true, 0.5); DG.peekT = G.time + 14; } else if (!(DG.clip === 'peek' && DG.clipT < 3)) dragonClip('sleep', false, 0.6); if (d > 14) DG.peeked = false;
}

// ---------- The last fight ----------

const FIRST_BURN = ['voss', 'That hurt. Nothing has hurt me in eleven turns.'];
function helpWithVoss(dt) { // three lines come by themselves: at three quarters, at half and at a quarter of his health. The others are yours to whistle for.
  const e = G.enemies.find(q => q.storyBoss && !q.dead && !q.echo && q.type.id === 'admiral_voss'); if (!e) { DG.boss = null; return; }
  if (DG.boss !== e) { DG.boss = e; DG.at = [0.75, 0.5, 0.25]; DG.hits = [0.92, 0.62, 0.38, 0.18]; DG.hitWait = 5; DG.said = 0; DG.wait = 8; }
  DG.wait -= dt; DG.hitWait = (DG.hitWait ?? 5) - dt; if (e.spawnT > 0 || G.cine) return;
  if (DG.mode === 'sky' && nearArena()) dragonTo('circle', { k: DG.k, x: DG.x, z: DG.z, y: DG.y, phase: Math.atan2((DG.z + 20) / 0.9, DG.x - DG_ARENA.x + 4) });
  const k = e.hp / e.maxHp, adds = G.enemies.filter(q => !q.dead && q !== e && q.spawnT <= 0).length;
  if (DG.mode === 'circle' && DG.hitWait <= 0 && DG.hits.length && k <= DG.hits[0] && !e.cast && !(e.chargeT > 0) && !(e.held > G.time) && dragonLands(e, true)) { DG.hits = DG.hits.filter(q => q < k); DG.hitWait = 11; DG.wait = Math.max(DG.wait, 5); return; }
  if (DG.mode === 'circle' && DG.wait <= 0 && (DG.at.length && k <= DG.at[0] || adds >= 2 && FR.ready.kiln >= 1)) { DG.at = DG.at.filter(q => q < k); startPass(e); }
}
// It comes down for one line of fire. e: on whom (the middle of a crowd, if there is one). asked: you whistled.
function startPass(e, asked) {
  if (onRoad() && !isBoss(e)) { roadFire(e); return; } // js/roadpals.js
  if (stepIs('p_ride')) { standFire(e); return; } // he waits to be climbed on: he stays on the ground
  const p = G.player, near = G.enemies.filter(q => !q.dead && q.spawnT <= 0 && !friendlyBeast(q) && dist(q.x, q.y, e.x, e.y) < 7 * PX), boss = isBoss(e), n = DG.said = DG.said || 0, look = Math.atan2(e.y - p.y, e.x - p.x);
  let M = { x: e.x / PX, z: e.y / PX }, a = look + (n % 2 ? 1 : -1) * 1.35; // across the field, never along the line to you
  if (near.length > 1 && !boss) { let bn = 0; for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI, dx = Math.cos(q), dz = Math.sin(q); let c = 0; for (const o of near) if (Math.abs((o.x - e.x) * dz - (o.y - e.y) * dx) < o.r + 40) c++; if (c > bn) { bn = c; a = q; } } }
  if (e.vx === undefined && boss) M = { x: mix(e.x, p.x, 0.06) / PX, z: mix(e.y, p.y, 0.06) / PX };
  let ox = -Math.sin(a), oz = Math.cos(a); { const s = (M.x - p.x / PX) * ox + (M.z - p.y / PX) * oz < 0 ? -1 : 1, w = boss ? 7.5 : 5; ox *= s * w; oz *= s * w; } // his way lies behind them, seen from you: low, across the whole picture
  dragonTo('pass', { k: DG.k, M, e, dx: Math.cos(a), dz: Math.sin(a), ox, oz, lit: false }); DG.wait = asked ? 6 : 14; DG.said++; FR.ready.kiln = 0; dragonRoar(1); sfx('rushUp', 0.4);
}
const PASS_SECS = 5.4, PASS_LEN = 21;
function dragonUp() { const gate = nearArena() && !storyOver(), p = G.player; dragonTo(gate ? 'circle' : 'sky', { k: DG.k, x: DG.x, z: DG.z, y: DG.y, phase: gate ? Math.atan2((DG.z + 20) / 0.9, DG.x - DG_ARENA.x + 4) : Math.atan2(DG.z - p.y / PX, DG.x - p.x / PX) }); }
function flyPass(dt) {
  const u = DG.t / PASS_SECS, s = (u - 0.5) * 170, q = Math.min(1, Math.abs(s) / 85), h = 4.6 + 24 * Math.pow(q, 1.6), y0 = DG.y, x = DG.M.x + DG.ox + DG.dx * s, z = DG.M.z + DG.oz + DG.dz * s; if (DG.t <= dt * 1.5) { DG.x = x; DG.z = z; DG.y = h; }
  DG.k += (KILN_PASS - DG.k) * Math.min(1, dt * 2); DG.x = x; DG.z = z; DG.y = h; DG.a = Math.atan2(DG.dx, DG.dz); DG.pitch = clamp((y0 - h) / Math.max(dt, 0.004) * 0.018, -0.5, 0.5); DG.roll = Math.sin(u * 7) * 0.12;
  if (!DG.lit && DG.e && !DG.e.dead) { const q = Math.min(1, dt * 3); DG.M.x += (DG.e.x / PX - DG.M.x) * q; DG.M.z += (DG.e.y / PX - DG.M.z) * q; } const breath = s > -24 && s < 12; dragonClip(breath ? 'flyact' : 'fly', false, 0.2); DG.pace = 1.1;
  if (breath) { shakeCamera(5); if (!DG.lit) { DG.lit = true; const e = DG.boss || DG.e; if (e && isBoss(e) && !e.dead && !e.cast && !(e.chargeT > 0)) { e.windT = 0; e.recT = Math.max(e.recT || 0, challenge() === CHALLENGE.breaker ? 0.9 : 2.2); G.telegraphs = G.telegraphs.filter(t => t.owner !== e); } // he looks up as well
    const long = DG.road ? DG.len : PASS_LEN; fireLine(DG.M.x, DG.M.z, DG.dx, DG.dz, long); if (DG.road) { DG.line.road = 1; roadScare(DG.road); } G.kilnT = 8.5; dragonRoar(0.7); sfx('boom', 0.5); lesson('kiln', 'Your weapon burns for a while: hit something', 5); } }
  if (DG.line && DG.line.t < 3) { const f = clamp((s + 24 - 4) / 27, 0, 1); if (f > DG.line.front) { DG.line.front = f; const X = DG.line.x + DG.dx * (f - 0.5) * DG.line.len, Z = DG.line.z + DG.dz * (f - 0.5) * DG.line.len; if (Math.random() < 0.6) scorch(X * PX, Z * PX, 46); flashLight(X * PX, Z * PX, '#ff8a2a', 6); } }
  if (u >= 1) dragonUp();
}
function lineBurns(L) { // everybody in it but you
  if (L.t > 4.4) return; const x0 = (L.x - L.dx * L.len / 2) * PX, y0 = (L.z - L.dz * L.len / 2) * PX, x1 = x0 + L.dx * L.len * L.front * PX, y1 = y0 + L.dz * L.len * L.front * PX;
  for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !L.hit.has(e) && !friendlyBeast(e) && distToSegment(e.x, e.y, x0, y0, x1, y1) < e.r + 48) {
    L.hit.add(e); if (FR.fight) FR.fight.kiln = true; const boss = isBoss(e);
    if (boss && e.shieldUp) { e.openT = Math.max(e.openT || 0, 4); stopBoss(e, 1.6); cueNow(e, strikeCue()); shakeCamera(12); continue; } // it burns the shield off him
    friendHit(e, 'kiln', boss ? FRIEND.kiln.lineBoss : e.elite ? 0.5 : FRIEND.kiln.line, { line: true, stun: boss ? 1.4 : 0, dx: L.dx, dy: L.dz, push: 180, burn: 0.1 });
    if (boss && e.type.id === 'admiral_voss' && !e.echo && !e.burnt) { e.burnt = true; Voice.stop(); Voice.tell(...FIRST_BURN); }
  }
}
// Three ripostes: he is on one knee, and something very heavy lands behind him.
// blow: he comes for one blow with claw or tail, in the middle of the fight, and is gone again.
function dragonLands(e, blow) {
  if (onRoad() || !isBoss(e) || kilnAge() < 3 || !dragonHere() || !DG.view || DG.mode === 'drop' || !DG.mode || LAND.dark > 0.5) return false;
  const p = G.player, a0 = Math.atan2(e.y - p.y, e.x - p.x); let a = a0, best = 1e9; for (const o of [0.75, -0.75, 0.5, -0.5, 1.05, -1.05, 1.4, -1.4]) { const x = e.x / PX + Math.cos(a0 + o) * 7.4, z = e.y / PX + Math.sin(a0 + o) * 7.4, n = Math.abs(Math.abs(o) - 0.75) + (landD(x, z) > -2 ? 5 : 0) + (blockedAt(x * PX, z * PX, 90) ? 2 : 0); if (n < best) { best = n; a = a0 + o; } }
  if (best > 4) return false;
  dragonTo('drop', { k: 1.35, gx: e.x / PX + Math.cos(a) * 7.4, gz: e.y / PX + Math.sin(a) * 7.4, a: Math.atan2(-Math.cos(a), -Math.sin(a)), e, down: false, away: false, blow: blow ? 1 : 0 }); dragonRoar(1); sfx('rushUp', 0.4); return true;
}
function heavyLanding(dt) {
  const T = 0.85, t = DG.t;
  if (t < T) { const k = t / T, q = 1 - k; DG.x = DG.gx - Math.sin(DG.a) * 14 * q; DG.z = DG.gz - Math.cos(DG.a) * 14 * q; DG.y = 26 * q * q; DG.pitch = 0.35 * q; dragonClip(k > 0.55 ? 'land' : 'fly', k > 0.55, 0.15); return; }
  DG.x = DG.gx; DG.z = DG.gz; if (!DG.away) DG.y = 0; DG.pitch = 0;
  if (!DG.down) { DG.down = true; shakeCamera(26); shockwave(DG.x * PX, DG.z * PX, 1.4); sfx('impact', 1); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; puff((DG.x + Math.cos(a) * 3.4) * PX, (DG.z + Math.sin(a) * 3.4) * PX, '#b89a86', 0.3); } }
  if (DG.blow && !DG.away) { // he turns on his heel: the claw, or the tail
    const e = DG.e, tail = (DG.blowN || 0) % 2 === 1 && hasClip('tail_sweep'), B = t - T; if (DG.blow === 1 && B > 0.35) { DG.blow = 2; if (!e.dead) DG.a = Math.atan2(e.x / PX - DG.x, e.y / PX - DG.z); dragonDo(tail ? 'tail_sweep' : 'claw', 'act', true, 0.12); if (DG.act) DG.act.timeScale = 1.2; }
    if (DG.blow === 2 && B > (tail ? 1.0 : 0.85)) { DG.blow = 3; DG.blowN = (DG.blowN || 0) + 1; shakeCamera(18); sfx('impact', 0.9); if (!e.dead) { const dx = e.x / PX - DG.x, dz = e.y / PX - DG.z; friendHit(e, 'kiln', FRIEND.kiln.claw, { big: true, stun: 1.6, dx, dy: dz, push: 900 }); shockwave(e.x, e.y, 0.9); flashLight(e.x, e.y, '#ff9a3a', 12); burst(e.x, e.y, '#ffb35c', 34, 1.3); if (FR.fight) FR.fight.kiln = true;  }
      for (const q of G.enemies) if (q !== e && !q.dead && !friendlyBeast(q) && dist(q.x, q.y, DG.x * PX, DG.z * PX) < 8.5 * PX) friendHit(q, 'kiln', q.elite ? 0.4 : 0.8, { big: true, dx: q.x / PX - DG.x, dy: q.y / PX - DG.z, push: 500 }); }
    if (DG.blow === 3 && B > 1.7) { DG.blow = 4; dragonRoar(0.9); } if (B > 2.5) { DG.away = true; DG.awayT = 0; dragonClip('takeoff', true); } else return;
  }
  if (!DG.away && t > T + 0.8 && DG.clip === 'land') { dragonClip('happy', true); dragonRoar(0.8); }
  if (!DG.away && t > T + 1 && (!(DG.e.brokenT > 0) || DG.e.dead)) { DG.away = true; DG.awayT = 0; dragonClip('takeoff', true); }
  if (DG.away) { DG.awayT += dt; const k = Math.max(0, DG.awayT - 0.55); DG.y = k * k * 9 + k * 3; DG.x = DG.gx + Math.sin(DG.a) * 0; if (DG.awayT > 1.5) dragonUp(); }
}

// ---------- Egg, pony, house ----------

function makeEgg(g) { // a clutch of warm stones, and one that is not a stone
  const rnd = seededRandom(33), nest = [], glowing = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU * 2 + rnd() * 0.2, r = i < 13 ? 0.78 + rnd() * 0.12 : 1.05 + rnd() * 0.2; nest.push(placed(sculpt(new THREE.IcosahedronGeometry(0.15 + rnd() * 0.09, 2), 0.3, 3, i), Math.cos(a) * r, 0.04 + rnd() * 0.05, Math.sin(a) * r, rnd() * 3, rnd() * 3, 0, 1.2, 0.8, 1)); }
  for (let i = 0; i < 9; i++) { const a = rnd() * TAU, r = rnd() * 0.8; glowing.push(placed(new THREE.IcosahedronGeometry(0.1 + rnd() * 0.06, 0), Math.cos(a) * r, 0.06, Math.sin(a) * r, rnd() * 3)); }
  g.add(new THREE.Mesh(mergeAll(nest), scanMaterial('#4a3c3a', 'stone', 3, { roughness: 0.95 })), new THREE.Mesh(mergeAll(glowing), neon('#ff6a2a')));
  const egg = new THREE.Group(), pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI; pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(t) * (0.42 + 0.05 * Math.cos(t))), -Math.cos(t) * 0.56)); }
  const skin = scanMaterial('#8d7a72', 'plaster', 1.3, { roughness: 0.8 }), shell = skin.clone(), u = { k: { value: 0.3 } }; shell.side = THREE.DoubleSide; // the cracks open as k grows
  shell.onBeforeCompile = s => { skin.onBeforeCompile(s); Object.assign(s.uniforms, u, { eT: SC_TIME }); s.fragmentShader = 'uniform float k, eT;\n' + HZ_NOISE + '\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float a = atan(vRest.z, vRest.x), y = vRest.y; vec2 q = vec2(a * 2.6 + 9.0, y * 6.0); q += (vec2(n2(q * 3.0), n2(q * 3.0 + 7.0)) - 0.5) * 0.7; float c = min(abs(n2(q) - 0.5), abs(n2(q * 1.7 + 4.0) - 0.5) + 0.03), reach = smoothstep(k * 0.75, k * 0.75 - 0.25, abs(y + 0.12)); float l = smoothstep(0.012 + 0.05 * k, 0.0, c) * reach; totalEmissiveRadiance += vec3(1.0, 0.3, 0.04) * l * (0.6 + 2.2 * k) * (0.8 + 0.2 * sin(eT * 3.0)); }'); }; shell.customProgramCacheKey = () => 'egg';
  const half = (from, to) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.slice(from, to), 28), shell); m.castShadow = true; egg.add(m); return m; };
  const low = half(0, 8), top = half(7, 19); egg.position.set(0, 0.62, 0); egg.rotation.z = 0.16; g.add(egg); const L = glow('#ff7a2a', 1.9, 0, 0.55, 0, g, 0.35); g.userData = { light: L, keep: [egg], egg, low, top, u }; DG.nest = g; if (kilnAge() > 0) openEgg(1); return g;
}
function openEgg(k) { const u = DG.nest && DG.nest.userData; if (!u || !u.egg) return; u.top.position.set(-0.95 * k, -0.42 * k + 0.6 * Math.sin(k * Math.PI), -0.55 * k); u.top.rotation.set(-1.2 * k, 0, 1.7 * k); u.u.k.value = k >= 1 ? 0.08 : u.u.k.value; }

function dragonHatches(done) {
  const u = DG.nest && DG.nest.userData, end = () => { DG.film = false; dragonTo('follow', { k: KILN_SCALE[1] }); const p = G.player, a = p.angle + 0.6; DG.x = p.x / PX + Math.cos(a) * 1.6; DG.z = p.y / PX + Math.sin(a) * 1.6; DG.y = 0.4; openEgg(1); R.cam.ready = false; saveGame(); done(); };
  if (!DG.view || !u) { end(); return; }
  const g = DG.nest, x = g.position.x, z = g.position.z, y = terrainY(x, z), p = G.player, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }; let ca = 0, best = 1e9;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; let n = 0; for (let r = 1.5; r < 5; r += 0.7) if (blockedAt((x + Math.cos(a) * r) * PX, (z + Math.sin(a) * r) * PX, 14) || landD(x + Math.cos(a) * r, z + Math.sin(a) * r) > -0.3) n++; n += Math.abs(Math.atan2(Math.sin(a - 0.9), Math.cos(a - 0.9))) * 0.2; if (n < best) { best = n; ca = a; } }
  scoreHush(9); DG.film = true; G.enemies = G.enemies.filter(e => e.type.boss || Math.hypot(e.x / PX - x, e.y / PX - z) > 26); G.telegraphs.length = 0; p.dashT = 0; input.keys.clear();
  playCine([
    { dur: 4.4, fov: 38, start: () => { shakeCamera(16); sfx('impact', 0.6); }, tick: t => { u.egg.rotation.z = 0.16 + Math.sin(t * 60) * 0.09 * t * t + Math.sin(t * 23) * 0.05 * t; u.egg.rotation.x = Math.sin(t * 47) * 0.06 * t; u.u.k.value = 0.3 + 0.8 * t; if (t > 0.35) at('a', () => bell(196, 0.5)); if (t > 0.6) at('b', () => { bell(220, 0.5); burst(x * PX, z * PX, '#ffb060', 6, 0.8); }); if (t > 0.82) at('c', () => { bell(246.9, 0.6); burst(x * PX, z * PX, '#ffb060', 12, 0.9); }); },
      at: (t, pos, look) => { const k = easeIO(t), r = 4.2 - k * 1.3; pos.set(x + Math.cos(ca - 0.2 + k * 0.2) * r, y + 0.75 + k * 0.2, z + Math.sin(ca - 0.2 + k * 0.2) * r); look.set(x, y + 0.6, z); } },
    { dur: 5.2, fov: 30, start: () => { impactFlash(0.5); sfx('boom', 0.35); burst(x * PX, z * PX, '#ffc070', 50, 0.8); dragonTo('nest', { x, z, y: 0.42, a: Math.PI / 2 - ca, k: 0.115 }); dragonClip('sit', false, 0); }, tick: t => { openEgg(easeIO(clamp(t / 0.12, 0, 1))); DG.y = 0.42; if (t > 0.24) at('s', () => dragonClip('sneeze', true)); if (t > 0.62) at('h', () => { dragonClip('sit', false, 0.4); mrrp(0.8, 0.7); }); },
      at: (t, pos, look) => { const k = easeIO(t), r = 2.7 - k * 0.7; pos.set(x + Math.cos(ca + 0.1) * r, y + 0.95 - k * 0.1, z + Math.sin(ca + 0.1) * r); look.set(x, y + 0.78, z); } },
  ], end, { rare: true });
}
// The hero holds out a hand (called after the body has taken its pose).
function reachOut(q) {
  const u = R.hero && R.hero.userData; if (!u || !u.elbows || !q.k) return; R.hero.updateMatrixWorld(true); const fore = u.elbows[0].parent, pt = dgP.set(q.x, q.y, q.z);
  const aim = (bone, tip) => { const o = bone.getWorldPosition(new THREE.Vector3()), c = tip.getWorldPosition(new THREE.Vector3()).sub(o).normalize(), w = pt.clone().sub(o).normalize(), d = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(c, w), q.k), P = bone.parent.getWorldQuaternion(new THREE.Quaternion()); bone.quaternion.premultiply(P.clone().invert().multiply(d).multiply(P)); bone.updateMatrixWorld(true); };
  aim(fore.parent, fore); aim(fore, u.hands[0]);
}
function dragonGrown(done) {
  const p = G.player, px = p.x / PX, pz = p.y / PX, y = () => terrainY(px, pz); let a = 0, best = 1e9;
  const poles = activationPoints().map(q => [q.x / PX, q.y / PX]).filter(q => Math.hypot(q[0] - px, q[1] - pz) < 9), side = q => poles.reduce((s, o) => s + Math.sin(Math.atan2(o[1] - pz, o[0] - px) - q), 0);
  // Room for a house: the freest direction, with the seal neither in front nor behind.
  for (let i = 0; i < 36; i++) { const q = i / 36 * TAU, x = px + Math.cos(q) * 7, z = pz + Math.sin(q) * 7; let n = Math.max(0, landD(x, z) + 3.6) * 2 + (blockedAt(x * PX, z * PX, 110) ? 3 : 0) + (blockedAt(x * PX, z * PX, 40) ? 4 : 0) + (landD(px - Math.cos(q) * 4, pz - Math.sin(q) * 4) > -0.6 ? 3 : 0); for (const o of poles) n += Math.abs(Math.cos(Math.atan2(o[1] - pz, o[0] - px) - q)) * 3; if (n < best) { best = n; a = q; } }
  const D0 = 5.25, gx = px + Math.cos(a) * D0, gz = pz + Math.sin(a) * D0, face = Math.atan2(px - gx, pz - gz), sx = -Math.sin(a), sz = Math.cos(a), sg = side(a) > 0 ? -1 : 1, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } };
  const end = () => { DG.film = false; R.handsFree = false; R.heroReach = null; if (R.pylons) R.pylons.visible = true; dragonTo('wait', { x: gx, z: gz, y: 0, a: face, k: 1 }); if (DG.nestPole) DG.nestPole = null; R.cam.ready = false; saveGame(); done(); };
  if (!DG.view) { end(); return; }
  DG.film = true; scoreHush(8); G.enemies = G.enemies.filter(e => e.type.boss); G.telegraphs.length = 0; p.dashT = 0; input.keys.clear();
  playCine([
    // You, and behind you something is growing.
    { dur: 4.2, fov: 36, start: () => { dragonTo('film', { x: gx, z: gz, y: 0, a: face, k: 0.62, look: 1 }); dragonClip('idle'); p.angle = a + Math.PI; }, tick: t => { const k = easeIO(clamp((t - 0.15) / 0.6, 0, 1)); DG.k = mix(0.62, 1, k); DG.look = k > 0.3 ? 2 : 1; shakeCamera(2 + 6 * k); if (t > 0.2) at('g', () => { if (AUDIO.ctx && NATURE.out) { voice('sine', 34, 58, 2.6, 0.5, 0, 0, 0.6); hiss(2.6, 0.4, 'lowpass', 90, 400, 0, 0, 0.7); } }); if (t > 0.8) at('r', () => dragonRoar(0.9)); },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(px - Math.cos(a) * (3.1 + k * 1.2) + sx * sg * 0.9, y() + 1.25 - k * 0.45, pz - Math.sin(a) * (3.1 + k * 1.2) + sz * sg * 0.9); look.set(px + Math.cos(a) * 2, y() + 1.5 + k * 1.3, pz + Math.sin(a) * 2); } },
    // It remembers who was there when it was the size of a cat.
    { dur: 4.2, fov: 40, start: () => { if (R.pylons) R.pylons.visible = false; p.angle = a; R.handsFree = true; dragonClip('bow', true); scoreHush(20); if (AUDIO.ctx && NATURE.out) hiss(3, 0.18, 'lowpass', 300, 120, 0.4, 0, 0.7); }, tick: t => { DG.pace = t > 0.38 && t < 0.86 ? 0.35 : 1; DG.k = 1; DG.look = 2; R.heroReach = { k: easeIO(clamp((t - 0.24) / 0.2, 0, 1)), x: px + Math.cos(a) * 3, y: y() + 1.15, z: pz + Math.sin(a) * 3 }; if (t > 0.46) at('t', () => { bell(293.66, 0.7); bell(440, 0.5, 0.4); }); },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(px + Math.cos(a) * (0.9 + k * 0.3) + sx * sg * (4.4 - k * 0.9), y() + 1.2 + k * 0.15, pz + Math.sin(a) * (0.9 + k * 0.3) + sz * sg * (4.4 - k * 0.9)); look.set(px + Math.cos(a) * 1.5, y() + 1.2, pz + Math.sin(a) * 1.5); } },
    // Both of them, small, in front of the thing that did it.
    { dur: 3.6, fov: 44, title: DRAGON_NAME, cap: 'Four wings, one kiln, and a long memory', start: () => { DG.pace = 1; R.handsFree = false; R.heroReach = null; dragonClip('happy', true, 0.4); p.angle = Math.atan2(GATE.z - pz, GATE.x - px); GV.shine = 1.4; scoreCue('victory', { soft: true }); }, tick: t => { if (t > 0.42) at('roar', () => { dragonRoar(1); shakeCamera(10); }); },
      at: (t, pos, look) => { const k = easeIO(t), g = Math.atan2(GATE.z - pz, GATE.x - px), r = 8.5 + k * 2; pos.set(px - Math.cos(g) * r + Math.sin(g) * 3.2, y() + 1.5 + k * 1.2, pz - Math.sin(g) * r - Math.cos(g) * 3.2); look.set(px + Math.cos(g) * 14, y() + 4.6, pz + Math.sin(g) * 14); } },
  ], end, { rare: true });
}
