// The kiln dragon of Pyra. It hatches when the first gate seal breaks, has the size of a pony at the second and of a house at
// the third (time runs fast this close to the Gate), and in the last fight it lays lines of fire across the field, never on you.
// Afterwards it sleeps beside the landing pad.   prog.buddy.kiln: 0 egg, 1 hatchling, 2 pony, 3 grown

const DRAGON_NAME = 'Dracofour'; // the only place where its name is written: text, journal and captions read it from here
const DG = { mode: '', x: 0, z: 0, y: 0, a: 0, pitch: 0, roll: 0, vx: 0, vz: 0, k: 1, clip: '', puffT: 0, passes: [], lines: 0 };
const kilnAge = () => (G.prog && G.prog.buddy && G.prog.buddy.kiln) || 0;
const KILN_SCALE = [0.075, 0.075, 0.3, 1.0];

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
    const v = DG.view = new THREE.Group(), s = DG.body = g.scene; v.add(s); v.rotation.order = 'YXZ'; DG.fire = new KilnFire(s); DG.bones = DG.fire.bones;
    s.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; DG[/low/.test(o.name) ? 'low' : 'high'] = o; } });
    DG.mix = new THREE.AnimationMixer(s); DG.clips = g.animations; DG.clip = ''; DG.warm = 3; R.scene.add(v);
    DG.jets = [['#ff7a1a', 0.95, 9.5], ['#ffc45a', 0.55, 7]].map(([c, r, l]) => { const j = jet(R.scene, 0, 0, 0, r, c); j.userData.r = r; j.userData.l = l; j.visible = false; return j; });
    DG.puff = null; SF_ASSETS.kiln = null;
  }).catch(e => console.warn('The dragon could not be loaded.', e));
}
function dragonClip(name, once, fade = 0.25) {
  if (!DG.mix || (DG.clip === name && !once)) return; const c = THREE.AnimationClip.findByName(DG.clips, name); if (!c) return;
  const a = DG.mix.clipAction(c); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once; a.setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  if (DG.act && DG.act !== a) a.crossFadeFrom(DG.act, fade, false); DG.act = a; DG.clip = name; DG.fire.play(name); DG.clipT = 0; DG.rang = false;
}
function dragonRoar(k = 1) { if (!AUDIO.ctx || !NATURE.out) return; const p = kilnAge() < 3 ? 2.6 : 1; voice('sawtooth', 96 * p, 48 * p, 1.7, 0.2 * k, 0, 0, 0.08); voice('sawtooth', 143 * p, 61 * p, 1.5, 0.12 * k, 0.04, 0.2, 0.1); voice('square', 58 * p, 37 * p, 1.9, 0.1 * k, 0, -0.2, 0.12); hiss(1.9, 0.5 * k, 'bandpass', 700 * p, 180 * p, 0, 0, 0.7); if (p === 1) hiss(2.4, 0.5 * k, 'lowpass', 240, 70, 0.1, 0, 0.6); }

// Where the fire comes out, and which way it points.
const dgP = new THREE.Vector3(), dgD = new THREE.Vector3(), dgQ = new THREE.Quaternion(), DG_Z = new THREE.Vector3(0, 0, -1);
function dragonMouth() { const b = DG.bones.fire; b.getWorldPosition(dgP); dgD.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(dgQ)).normalize(); }
const dragonBreathes = () => DG.clip === 'flyact' || DG.clip === 'act' && DG.clipT > 0.8 && DG.clipT < 1.7;

function viewDragon(dt) {
  const want = G.planet.id === 'pyra' && G.prog.story.step >= STEP.voss - 3; if (want && !DG.load) loadDragon();
  const v = DG.view; if (!v) return; if (v.parent !== R.scene) { R.scene.add(v); for (const j of DG.jets) R.scene.add(j); }
  if (DG.warm > 0) { DG.warm--; v.visible = true; v.position.set(R.camera.position.x, -400, R.camera.position.z); DG.high.visible = DG.low.visible = true; return; } // drawn once out of sight, so that its first entrance does not stutter
  const on = want && !!DG.mode && !G.title; v.visible = on; for (const j of DG.jets) j.visible = false; viewFireLine(dt); if (!on) return;
  v.position.set(DG.x, DG.y, DG.z); v.rotation.set(DG.pitch, DG.a, DG.roll); v.scale.setScalar(DG.k);
  const c = R.camera.position, d = Math.hypot(c.x - DG.x, c.z - DG.z, c.y - DG.y - terrainY(DG.x, DG.z)) / Math.max(0.3, DG.k); DG.high.visible = d < 46; DG.low.visible = !DG.high.visible;
  DG.clipT = (DG.clipT || 0) + dt; if (DG.act) DG.act.timeScale = DG.pace || 1; DG.mix.update(dt); DG.fire.age(DG.look !== undefined ? DG.look : clamp(kilnAge() - 1, 0, 2)); DG.fire.update(dt);
  if (dragonBreathes()) {
    v.updateMatrixWorld(true); dragonMouth(); const flick = 0.85 + Math.random() * 0.3;
    for (const j of DG.jets) { j.visible = true; j.position.copy(dgP); j.quaternion.setFromUnitVectors(DG_Z, dgD); const r = j.userData.r * DG.k * flick; j.scale.set(r, r, j.userData.l * DG.k * flick); }
    if (Math.random() < 0.8) sparks((dgP.x + dgD.x * 5 * DG.k) * PX, (dgP.z + dgD.z * 5 * DG.k) * PX, '#ffb04a', 3, Math.max(0.2, dgP.y + dgD.y * 5 * DG.k), dgD.x, dgD.z, 1.2); flashLight((dgP.x + dgD.x * 6 * DG.k) * PX, (dgP.z + dgD.z * 6 * DG.k) * PX, '#ff9a3a', 7 * DG.k);
  }
  if (!DG.rang && (DG.clip === 'sneeze' && DG.clipT > 0.78 || DG.clip === 'happy' && DG.clipT > 1.45)) { DG.rang = true; v.updateMatrixWorld(true); dragonMouth(); smokeRing(dgP, dgD, DG.k); if (DG.clip === 'sneeze' && AUDIO.ctx && NATURE.out) { hiss(0.14, 0.5, 'highpass', 1800, 5200, 0, 0, 0.9); voice('triangle', 1100, 420, 0.12, 0.12, 0.02, 0, 0.004); } }
  if (DG.puff) { const q = DG.puff; q.t += dt; q.m.position.addScaledVector(q.d, dt * 1.1 * q.k); q.m.position.y += dt * 0.25 * q.k; q.m.scale.setScalar((0.5 + q.t * 1.5) * q.k); q.m.material.opacity = 0.75 * Math.max(0, 1 - q.t / 2.2); if (q.t > 2.2) { R.scene.remove(q.m); q.m.material.dispose(); DG.puff = null; } }
}
function smokeRing(p, d, k) {
  const m = new THREE.Mesh(geo('smoke-ring', () => new THREE.TorusGeometry(0.42, 0.13, 10, 28)), new THREE.MeshLambertMaterial({ color: '#e8dcd2', emissive: '#6a4a3a', transparent: true, opacity: 0.75, depthWrite: false })); m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); R.scene.add(m); DG.puff = { m, d: d.clone(), t: 0, k: Math.max(k, 0.16) };
}

// ---------- A line of fire on the ground ----------

function fireLine(x, z, dx, dz, len) {
  endFireLine(); const N = 44, pos = [], e = [], idx = []; // three ragged curtains, one behind the other
  for (let r = 0; r < 3; r++) for (let i = 0; i <= N; i++) { const s = i / N, o = (r - 1) * 0.55 + Math.sin(i * 1.7 + r * 2) * 0.12, X = x + dx * (s - 0.5) * len - dz * o, Z = z + dz * (s - 0.5) * len + dx * o; pos.push(X, 0, Z, X, 3.1 - Math.abs(r - 1) * 0.7, Z); e.push(s, 0, r, s, 1, r); if (i < N) { const q = (r * (N + 1) + i) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME, front: { value: 0 }, k: { value: 1 }, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + 'attribute vec3 e; varying vec3 vE; varying vec3 vW; void main() { vE = e; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float T, front, k; varying vec3 vE, vW; ${HZ_NOISE} void main() { float x = vE.x * 30.0 + vE.z * 7.0, y = vE.y, n = n2(vec2(x, y * 2.6 - T * 4.5)) * 0.5 + n2(vec2(x * 2.6, y * 5.0 - T * 8.0)) * 0.32 + n2(vec2(x * 6.0, y * 9.0 - T * 13.0)) * 0.18, near = smoothstep(1.2, 5.0, distance(vW, cameraPosition)), lit = smoothstep(front, front - 0.06, vE.x) * smoothstep(0.0, 0.04, vE.x) * smoothstep(1.0, 0.96, vE.x);
      float a = smoothstep(y * 0.95 + 0.12, y * 0.95 + 0.36, n) * (0.35 + 0.65 * near) * k * lit; vec3 c = mix(vec3(0.9, 0.12, 0.01), vec3(1.0, 0.46, 0.08), smoothstep(0.35, 0.9, a * (1.2 - y))); gl_FragColor = vec4(c * a * (0.7 - y * 0.3), 1.0); }` })); m.frustumCulled = false; m.material.userData.glow = true; R.scene.add(m);
  DG.line = { m, x, z, dx, dz, len, t: 0, front: 0, hit: new Set() }; return DG.line;
}
function endFireLine() { if (DG.line) { R.scene.remove(DG.line.m); DG.line.m.geometry.dispose(); DG.line.m.material.dispose(); DG.line = null; } }
function viewFireLine(dt) { const L = DG.line; if (!L) return; const u = L.m.material.uniforms; u.front.value = L.front * 1.08; u.k.value = clamp((5.4 - L.t) / 1.4, 0, 1); if (L.t > 5.4) endFireLine(); }

// ---------- What it does ----------

const DG_ARENA = { x: 108, z: 27 };
function dragonTo(mode, o) { Object.assign(DG, { mode, t: 0, pace: 1, look: undefined, k: KILN_SCALE[kilnAge()], pitch: 0, roll: 0 }, o); }
function stepDragon(dt) {
  const id = G.planet.id, p = G.player, px = p.x / PX, pz = p.y / PX;
  if (DG.world !== R.world) { DG.world = R.world; DG.mode = ''; DG.boss = null; DG.bed = false; endFireLine(); if (id === 'pyra') dragonCatchUp(); }
  G.kilnT = Math.max(0, (G.kilnT || 0) - dt); if (G.kilnT > 0 && !G.cine && Math.random() < dt * 22) sparks(p.x + Math.cos(p.angle) * 46 + rand(-14, 14), p.y + Math.sin(p.angle) * 46 + rand(-14, 14), '#ffa03a', 1, 1.2, 0, 0, 0.5);
  if (id !== 'pyra' || !kilnAge() || G.cine && !DG.film) return;
  DG.t += dt; const L = DG.line; if (L) { L.t += dt; lineBurns(L); }
  const age = kilnAge();
  if (!DG.mode) dragonTo(age < 3 ? 'follow' : storyOver() ? 'sleep' : 'circle', { x: px - 2, z: pz + 2, y: 0 });
  if (DG.mode === 'follow') followOnFoot(dt, px, pz, age);
  else if (DG.mode === 'circle') circleGate(dt);
  else if (DG.mode === 'pass') flyPass(dt);
  else if (DG.mode === 'drop') heavyLanding(dt);
  else if (DG.mode === 'sleep') sleepBeside(dt, px, pz);
  if (age === 3) helpWithVoss(dt);
}
// Old saves, and pages closed in the middle: it is as old as the seals say.
function dragonCatchUp() {
  const st = buddyState(), s = G.prog.story, seals = s.step === STEP.voss - 1 ? s.points.length : s.step >= STEP.voss ? 3 : 0;
  if (seals > (st.kiln || 0)) { const was = st.kiln || 0; st.kiln = seals; if (!was && !storyOver()) setTimeout(() => { if (G.running && G.planet.id === 'pyra') toast(`ARIA: "The egg on the Spire has hatched. It thinks you are its mother. Congratulations." ${DRAGON_NAME} is with you now.`, CHARACTERS.aria.color, 8000); }, 5000); }
}
function flyTowards(x, z, y, speed, dt, turn = 3) {
  const a = Math.atan2(x - DG.x, z - DG.z), d = Math.hypot(x - DG.x, z - DG.z), na = lerpAngle(DG.a, a, Math.min(1, dt * turn)), da = Math.atan2(Math.sin(a - DG.a), Math.cos(a - DG.a)); DG.a = na; const v = Math.min(speed, d * 2.4); DG.x += Math.sin(na) * v * dt; DG.z += Math.cos(na) * v * dt; DG.y += (y - DG.y) * Math.min(1, dt * 2.5); DG.roll += (clamp(-da * 0.5, -0.5, 0.5) - DG.roll) * Math.min(1, dt * 3); return d;
}
function followOnFoot(dt, px, pz, age) {
  const p = G.player, fight = G.combatT > 0, back = age === 1 ? 2.1 : 3.4, a = p.angle + (fight ? 1.9 : age === 1 ? 0.8 : 1.05), tx = px + Math.cos(a) * back, tz = pz + Math.sin(a) * back, d = Math.hypot(tx - DG.x, tz - DG.z), up = age === 1 ? 0.75 : 1.5;
  if (d > 30) { DG.x = tx; DG.z = tz; }
  if (d > (DG.moving ? 0.5 : 2.6)) { DG.moving = true; DG.idleT = 0; dragonClip('fly'); DG.pace = age === 1 ? 2.1 : 1.35; flyTowards(tx, tz, up + Math.sin(G.time * 5) * 0.08, 9.5, dt, 6); }
  else { DG.moving = false; DG.idleT = (DG.idleT || 0) + dt; DG.y += (0 - DG.y) * Math.min(1, dt * 5); DG.roll *= Math.pow(0.02, dt); DG.pace = 1; const look = Math.atan2(px - DG.x, pz - DG.z); DG.a = lerpAngle(DG.a, look, Math.min(1, dt * 3)); if (DG.clip === 'sneeze' && DG.clipT < 1.6 || DG.clip === 'act' && DG.clipT < 2.4) { /* let it finish */ } else if (DG.idleT > 9 && G.combatT <= 0) { DG.idleT = 0; dragonClip('sneeze', true); } else dragonClip(age === 1 ? 'sit' : 'idle'); }
  // Every ten seconds something small gets toasted.
  DG.toastT = (DG.toastT || 4) - dt; if (DG.toastT > 0) return;
  const e = G.enemies.filter(q => !q.dead && q.spawnT <= 0 && !q.type.boss && q.type.id !== 'dragonling' && q.aware && Math.hypot(q.x / PX - DG.x, q.y / PX - DG.z) < 7).sort((q, w) => q.hp - w.hp)[0]; if (!e) return;
  DG.toastT = 10; DG.a = Math.atan2(e.x / PX - DG.x, e.y / PX - DG.z); dragonClip('act', true, 0.1); DG.act.time = 0.55; DG.clipT = 0.55; setTimeout(() => { if (e.dead || !G.running) return; const n = Math.hypot(e.x / PX - DG.x, e.y / PX - DG.z) || 1; damageEnemy(e, { id: 'kiln', damage: 20, knockback: 60, burn: 8 }, (e.x / PX - DG.x) / n, (e.y / PX - DG.z) / n); sparks(e.x, e.y, '#ffa03a', 16, 1); sfx('boom', 0.25); }, 350);
}
const dragonCalms = e => (DG.mode === 'follow') && kilnAge() > 0 && Math.hypot(e.x / PX - DG.x, e.y / PX - DG.z) < 13;
function circleGate(dt) { DG.pace = 0.85; dragonClip('fly'); const w = 0.26, a = (DG.phase = (DG.phase === undefined ? 2.4 : DG.phase) + w * dt), r = 42, X = DG_ARENA.x - 4 + Math.cos(a) * r, Z = -20 + Math.sin(a) * r * 0.9, Y = 31 + Math.sin(a * 2.3) * 5; const k = Math.min(1, dt * (0.6 + DG.t)); DG.x += (X - DG.x) * k; DG.z += (Z - DG.z) * k; DG.y += (Y - DG.y) * Math.min(1, dt * 1.2); DG.a = lerpAngle(DG.a, Math.atan2(-Math.sin(a), Math.cos(a) * 0.9), Math.min(1, dt * 2)); DG.roll += (-0.42 - DG.roll) * Math.min(1, dt); DG.pitch *= Math.pow(0.1, dt); }
function sleepSpot() { // open ground near the pad, out of everybody's way: [x, z, angle]
  const s = shipPos(), sx = s.x / PX, sz = s.y / PX, folk = NPCS.filter(n => ZONE_BY_ID[n.zone].planet === 'pyra').map(npcPos), hit = (x, z) => blockedAt(x * PX, z * PX, 34) ? 1 : 0; let best = [sx + 12, sz, 0], bs = 1e9;
  for (let r = 9; r <= 26; r += 1) for (let i = 0; i < 36; i++) {
    const a = i / 36 * TAU, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; let n0 = r * 0.3 + Math.max(0, landD(x, z) + 5) * 4 + hit(x, z) * 9; if (n0 >= bs) continue; for (const f of folk) if (Math.hypot(f.x / PX - x, f.y / PX - z) < 6) n0 += 8;
    for (let w = 0; w < 8; w++) { const q = w / 8 * TAU, u = Math.sin(q), v = Math.cos(q); let n = n0; for (const [l, m] of [[4.4, 0], [3.2, 1.2], [3.2, -1.2], [1.6, 2], [1.6, -2], [-1, 2.2], [-1, -2.2], [-2.8, 1.4], [-2.8, -1.4], [-4.6, 0], [-6, 0]]) n += hit(x + u * l + v * m, z + v * l - u * m) * 3; if (n < bs) { bs = n; best = [x, z, q]; } }
  }
  return best;
}
function sleepBeside(dt, px, pz) {
  if (!DG.bed) { const q = sleepSpot(); DG.bed = true; DG.x = q[0]; DG.z = q[1]; DG.y = 0; DG.a = q[2]; addCollider({ x: q[0] * PX, y: q[1] * PX, r: 3.1 * PX }); keepOnLand(G.player); resolveCollision(G.player); }
  const d = Math.hypot(px - DG.x, pz - DG.z); if (d < 9 && !DG.peeked && (G.time > (DG.peekT || 0))) { DG.peeked = true; dragonClip('peek', true, 0.5); DG.peekT = G.time + 14; } else if (!(DG.clip === 'peek' && DG.clipT < 3)) dragonClip('sleep', false, 0.6); if (d > 14) DG.peeked = false;
}

// ---------- The last fight ----------

const DG_SAYS = ['ARIA: "Mind your head. Fire, coming in."', 'ARIA: "It is showing off. Let it."', 'ARIA: "Your spear is burning. That is the good kind of burning."'];
// He says it out loud, once each: what he believes, and what he is afraid of.
const VOSS_SAYS = [[0.5, 'They will all be back, next time around. That is what you never understood.'], [0.25, 'With the Heart I can ask again. And again. Until the answer is yes.']];
function helpWithVoss(dt) {
  const e = G.enemies.find(q => q.storyBoss && !q.dead && !q.echo && q.type.id === 'admiral_voss'); if (!e) { DG.boss = null; if (DG.mode === 'pass' || DG.mode === 'drop') return; return; }
  if (DG.boss !== e) { DG.boss = e; DG.at = [0.75, 0.5, 0.25]; DG.said = 0; DG.wait = 0; }
  DG.wait -= dt; if (e.spawnT > 0 || G.cine) return;
  const k = e.hp / e.maxHp, words = VOSS_SAYS[e.vossWords || 0]; if (words && k <= words[0]) { e.vossWords = (e.vossWords || 0) + 1; toast(`Voss: "${words[1]}"`, CHARACTERS.voss.color, 6500); }
  const adds = G.enemies.filter(q => !q.dead && q !== e && q.spawnT <= 0).length;
  if (DG.mode === 'circle' && (DG.at.length && k <= DG.at[0] || adds >= 2 && DG.wait <= 0)) { DG.at = DG.at.filter(q => q < k); startPass(e); }
}
function startPass(e) {
  const p = G.player, adds = G.enemies.filter(q => !q.dead && q !== e && q.spawnT <= 0), M = adds.length ? { x: adds.reduce((s, q) => s + q.x, 0) / adds.length / PX, z: adds.reduce((s, q) => s + q.y, 0) / adds.length / PX } : { x: mix(e.x, p.x, 0.35) / PX, z: mix(e.y, p.y, 0.35) / PX };
  const look = Math.atan2(e.y - p.y, e.x - p.x), n = DG.said, a = n === 0 ? look + Math.PI + 0.3 : look + (n % 2 ? 1 : -1) * 1.35; // first from behind him, straight at you and over your head; then across the field
  dragonTo('pass', { M, dx: Math.cos(a), dz: Math.sin(a), lit: false }); DG.wait = 26; if (n < 2) DG.wait = 20;
  const sera = R.sera || e.seraT !== undefined, say = n === 1 && sera ? 'Sera: "You have a DRAGON? I leave you alone for five minutes!"' : DG_SAYS[n % 3]; DG.said++; toast(say, n === 1 && sera ? '#ff9ab0' : CHARACTERS.aria.color, 5000); dragonRoar(1); sfx('rushUp', 0.4);
}
const PASS_SECS = 5.4, PASS_LEN = 21;
function flyPass(dt) {
  const u = DG.t / PASS_SECS, s = (u - 0.5) * 170, q = Math.min(1, Math.abs(s) / 85), h = 6.4 + 30 * Math.pow(q, 1.8), y0 = DG.y, x = DG.M.x + DG.dx * s, z = DG.M.z + DG.dz * s; if (DG.t <= dt * 1.5) { DG.x = x; DG.z = z; DG.y = h; }
  DG.k += (1.35 - DG.k) * Math.min(1, dt * 2); DG.x = x; DG.z = z; DG.y = h; DG.a = Math.atan2(DG.dx, DG.dz); DG.pitch = clamp((y0 - h) / Math.max(dt, 0.004) * 0.018, -0.5, 0.5); DG.roll = Math.sin(u * 7) * 0.12;
  const breath = s > -24 && s < 12; dragonClip(breath ? 'flyact' : 'fly', false, 0.2); DG.pace = 1.1;
  if (breath) { shakeCamera(5); if (!DG.lit) { DG.lit = true; const e = DG.boss; if (e && !e.dead && !e.cast && !(e.chargeT > 0)) { e.windT = 0; e.recT = Math.max(e.recT || 0, challenge() === CHALLENGE.breaker ? 0.9 : 2.2); G.telegraphs = G.telegraphs.filter(t => t.owner !== e); } // he looks up as well
    fireLine(DG.M.x, DG.M.z, DG.dx, DG.dz, PASS_LEN); G.kilnT = 8.5; dragonRoar(0.7); sfx('boom', 0.5); lesson('kiln', 'Your weapon burns for a while: hit something', 5); } }
  if (DG.line && DG.line.t < 3) { const f = clamp((s + 24 - 4) / 27, 0, 1); if (f > DG.line.front) { DG.line.front = f; const X = DG.M.x + DG.dx * (f - 0.5) * PASS_LEN, Z = DG.M.z + DG.dz * (f - 0.5) * PASS_LEN; if (Math.random() < 0.6) scorch(X * PX, Z * PX, 46); flashLight(X * PX, Z * PX, '#ff8a2a', 6); } }
  if (u >= 1) dragonTo('circle', { x: DG.x, z: DG.z, y: DG.y, phase: Math.atan2((DG.z + 20) / 0.9, DG.x - DG_ARENA.x + 4) });
}
function lineBurns(L) { // everybody in it but you and the Admiral
  if (L.t > 4.4) return; const x0 = (L.x - L.dx * L.len / 2) * PX, y0 = (L.z - L.dz * L.len / 2) * PX, x1 = x0 + L.dx * L.len * L.front * PX, y1 = y0 + L.dz * L.len * L.front * PX;
  for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && !e.type.boss && !L.hit.has(e) && distToSegment(e.x, e.y, x0, y0, x1, y1) < e.r + 44) { L.hit.add(e); damageEnemy(e, { id: 'kiln', damage: 60, knockback: 180, burn: 12 }, L.dx, L.dz); }
}
// Three ripostes: he is on one knee, and something very heavy lands behind him.
function dragonLands(e) {
  if (e.type.id !== 'admiral_voss' || !e.storyBoss || kilnAge() < 3 || !DG.view || DG.mode === 'drop' || !DG.mode) return false;
  const p = G.player, a0 = Math.atan2(e.y - p.y, e.x - p.x); let a = a0, best = 1e9; for (const o of [0.75, -0.75, 0.5, -0.5, 1.05, -1.05, 1.4, -1.4]) { const x = e.x / PX + Math.cos(a0 + o) * 6.4, z = e.y / PX + Math.sin(a0 + o) * 6.4, n = Math.abs(Math.abs(o) - 0.75) + (landD(x, z) > -2 ? 5 : 0) + (blockedAt(x * PX, z * PX, 90) ? 2 : 0); if (n < best) { best = n; a = a0 + o; } }
  if (best > 4) return false;
  dragonTo('drop', { gx: e.x / PX + Math.cos(a) * 6.4, gz: e.y / PX + Math.sin(a) * 6.4, a: Math.atan2(-Math.cos(a), -Math.sin(a)), e, down: false, away: false }); dragonRoar(1); return true;
}
function heavyLanding(dt) {
  const T = 0.85, t = DG.t;
  if (t < T) { const k = t / T, q = 1 - k; DG.x = DG.gx - Math.sin(DG.a) * 14 * q; DG.z = DG.gz - Math.cos(DG.a) * 14 * q; DG.y = 26 * q * q; DG.pitch = 0.35 * q; dragonClip(k > 0.55 ? 'land' : 'fly', k > 0.55, 0.15); return; }
  DG.x = DG.gx; DG.z = DG.gz; if (!DG.away) DG.y = 0; DG.pitch = 0;
  if (!DG.down) { DG.down = true; shakeCamera(26); shockwave(DG.x * PX, DG.z * PX, 1.4); sfx('impact', 1); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; puff((DG.x + Math.cos(a) * 3.4) * PX, (DG.z + Math.sin(a) * 3.4) * PX, '#b89a86', 0.3); } }
  if (!DG.away && t > T + 0.8 && DG.clip === 'land') { dragonClip('happy', true); dragonRoar(0.8); }
  if (!DG.away && t > T + 1 && (!(DG.e.brokenT > 0) || DG.e.dead)) { DG.away = true; DG.awayT = 0; dragonClip('takeoff', true); }
  if (DG.away) { DG.awayT += dt; const k = Math.max(0, DG.awayT - 0.55); DG.y = k * k * 9 + k * 3; DG.x = DG.gx + Math.sin(DG.a) * 0; if (DG.awayT > 1.5) dragonTo('circle', { x: DG.x, z: DG.z, y: DG.y, phase: Math.atan2((DG.z + 20) / 0.9, DG.x - DG_ARENA.x + 4) }); }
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

function dragonSeal(n, done) { // called when a gate seal breaks, with the number of broken ones
  const st = buddyState(), was = st.kiln || 0; st.kiln = Math.max(was, n); saveGame();
  if (n === 1 && was < 1) { dragonHatches(done); return; }
  if (n === 2 && was < 2) { DG.k = KILN_SCALE[2]; dragonTo('follow', { x: DG.x, z: DG.z, y: DG.y }); const a = G.player.angle + 2.6; DG.x = G.player.x / PX + Math.cos(a) * 3.4; DG.z = G.player.y / PX + Math.sin(a) * 3.4; burst(DG.x * PX, DG.z * PX, '#ffb060', 30, 1); dragonRoar(0.5); dragonClip('happy', true); toast(`ARIA: "${DRAGON_NAME} was the size of a cat a minute ago. Time runs fast this close to the Gate. Do not buy it shoes."`, CHARACTERS.aria.color, 8000); done(); return; }
  if (n === 3 && was < 3) { dragonGrown(done); return; }
  done();
}
function dragonHatches(done) {
  const u = DG.nest && DG.nest.userData, end = () => { DG.film = false; dragonTo('follow', { k: KILN_SCALE[1] }); const p = G.player, a = p.angle + 0.6; DG.x = p.x / PX + Math.cos(a) * 1.6; DG.z = p.y / PX + Math.sin(a) * 1.6; DG.y = 0.4; openEgg(1); R.cam.ready = false; banner(`${DRAGON_NAME} follows you`, 'Small, hungry and on fire'); toast('ARIA: "It thinks you are its mother. Congratulations."', CHARACTERS.aria.color, 6000); saveGame(); done(); };
  if (!DG.view || !u) { end(); return; }
  const g = DG.nest, x = g.position.x, z = g.position.z, y = terrainY(x, z), p = G.player, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }; let ca = 0, best = 1e9;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; let n = 0; for (let r = 1.5; r < 5; r += 0.7) if (blockedAt((x + Math.cos(a) * r) * PX, (z + Math.sin(a) * r) * PX, 14) || landD(x + Math.cos(a) * r, z + Math.sin(a) * r) > -0.3) n++; n += Math.abs(Math.atan2(Math.sin(a - 0.9), Math.cos(a - 0.9))) * 0.2; if (n < best) { best = n; ca = a; } }
  scoreHush(9); DG.film = true; G.enemies = G.enemies.filter(e => e.type.boss || Math.hypot(e.x / PX - x, e.y / PX - z) > 26); G.telegraphs.length = 0; p.dashT = 0; input.keys.clear();
  playCine([
    { dur: 4.4, fov: 38, start: () => { shakeCamera(16); sfx('impact', 0.6); }, tick: t => { u.egg.rotation.z = 0.16 + Math.sin(t * 60) * 0.09 * t * t + Math.sin(t * 23) * 0.05 * t; u.egg.rotation.x = Math.sin(t * 47) * 0.06 * t; u.u.k.value = 0.3 + 0.8 * t; if (t > 0.35) at('a', () => bell(196, 0.5)); if (t > 0.6) at('b', () => { bell(220, 0.5); burst(x * PX, z * PX, '#ffb060', 6, 0.8); }); if (t > 0.82) at('c', () => { bell(246.9, 0.6); burst(x * PX, z * PX, '#ffb060', 12, 0.9); }); },
      at: (t, pos, look) => { const k = easeIO(t), r = 4.2 - k * 1.3; pos.set(x + Math.cos(ca - 0.2 + k * 0.2) * r, y + 0.75 + k * 0.2, z + Math.sin(ca - 0.2 + k * 0.2) * r); look.set(x, y + 0.6, z); } },
    { dur: 5.2, fov: 30, start: () => { impactFlash(0.5); sfx('boom', 0.35); burst(x * PX, z * PX, '#ffc070', 50, 0.8); dragonTo('nest', { x, z, y: 0.42, a: Math.PI / 2 - ca, k: KILN_SCALE[1] * 1.15 }); dragonClip('sit', false, 0); }, tick: t => { openEgg(easeIO(clamp(t / 0.12, 0, 1))); DG.y = 0.42; if (t > 0.24) at('s', () => dragonClip('sneeze', true)); if (t > 0.62) at('h', () => { dragonClip('sit', false, 0.4); mrrp(0.8, 0.7); }); },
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
  const end = () => { DG.film = false; R.handsFree = false; R.heroReach = null; if (R.pylons) R.pylons.visible = true; dragonTo('circle', { phase: 2.4 }); DG.x = 90; DG.z = -10; DG.y = 34; R.cam.ready = false; saveGame(); done(); };
  if (!DG.view) { end(); return; }
  DG.film = true; scoreHush(8); G.enemies = G.enemies.filter(e => e.type.boss); G.telegraphs.length = 0; p.dashT = 0; input.keys.clear();
  playCine([
    // You, and behind you something is growing.
    { dur: 4.2, fov: 36, start: () => { dragonTo('film', { x: gx, z: gz, y: 0, a: face, k: 0.3, look: 1 }); dragonClip('idle'); p.angle = a + Math.PI; }, tick: t => { const k = easeIO(clamp((t - 0.15) / 0.6, 0, 1)); DG.k = mix(0.3, 1, k); DG.look = k > 0.6 ? 2 : 1; shakeCamera(2 + 6 * k); if (t > 0.2) at('g', () => { if (AUDIO.ctx && NATURE.out) { voice('sine', 34, 58, 2.6, 0.5, 0, 0, 0.6); hiss(2.6, 0.4, 'lowpass', 90, 400, 0, 0, 0.7); } }); if (t > 0.8) at('r', () => dragonRoar(0.9)); },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(px - Math.cos(a) * (3.1 + k * 1.2) + sx * sg * 0.9, y() + 1.25 - k * 0.45, pz - Math.sin(a) * (3.1 + k * 1.2) + sz * sg * 0.9); look.set(px + Math.cos(a) * 2, y() + 1.5 + k * 1.3, pz + Math.sin(a) * 2); } },
    // It remembers who was there when it was the size of a cat.
    { dur: 4.2, fov: 40, start: () => { if (R.pylons) R.pylons.visible = false; p.angle = a; R.handsFree = true; dragonClip('bow', true); scoreHush(20); if (AUDIO.ctx && NATURE.out) hiss(3, 0.18, 'lowpass', 300, 120, 0.4, 0, 0.7); }, tick: t => { DG.pace = t > 0.38 && t < 0.86 ? 0.35 : 1; DG.k = 1; DG.look = 2; R.heroReach = { k: easeIO(clamp((t - 0.24) / 0.2, 0, 1)), x: px + Math.cos(a) * 3, y: y() + 1.15, z: pz + Math.sin(a) * 3 }; if (t > 0.46) at('t', () => { bell(293.66, 0.7); bell(440, 0.5, 0.4); }); },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(px + Math.cos(a) * (0.9 + k * 0.3) + sx * sg * (4.4 - k * 0.9), y() + 1.2 + k * 0.15, pz + Math.sin(a) * (0.9 + k * 0.3) + sz * sg * (4.4 - k * 0.9)); look.set(px + Math.cos(a) * 1.5, y() + 1.2, pz + Math.sin(a) * 1.5); } },
    { dur: 2.1, fov: 60, start: () => { DG.pace = 1; dragonClip('takeoff', true); R.handsFree = false; R.heroReach = null; }, tick: (t, dt) => { const s = t * 2.1; if (s > 0.5) { at('w', () => { sfx('rushUp', 0.6); shakeCamera(14); for (let i = 0; i < 24; i++) { const q = i / 24 * TAU; puff((gx + Math.cos(q) * 3) * PX, (gz + Math.sin(q) * 3) * PX, '#b89a86', 0.3); } }); const k = s - 0.55; DG.y = Math.max(0, k * k * 2.6 + k * 1.5); } void dt; },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(px - Math.cos(a) * 3.6 + sx * sg * 2.4, y() + 0.7, pz - Math.sin(a) * 3.6 + sz * sg * 2.4); look.set(gx, y() + 2.4 + k * 3.4, gz); } },
    // Over your head and straight at the Gate.
    { dur: 5.6, fov: 52, title: DRAGON_NAME, cap: 'Four wings, one kiln, and a long memory', start: () => { DG.k = 1.5; dragonClip('fly', false, 0.1); scoreCue('victory', { soft: true }); GV.shine = 1.2; dragonRoar(0.9); }, tick: t => { const k = clamp(t * 1.05, 0, 1), e = 0.26 + 0.74 * k * (0.55 + 0.45 * k), q = t > 0.62 ? (t - 0.62) / 0.38 : 0; DG.x = 95 + e * 15 + q * q * 9; DG.y = 6.2 + e * 13.5; DG.z = 46 - e * 56 + q * q * 8; DG.a = Math.PI - 0.26 - q * 1.15; DG.pitch = -0.2; DG.roll = q * 0.75; dragonClip(t > 0.44 && t < 0.72 ? 'flyact' : 'fly', false, 0.2); },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(100, terrainY(100, 34) + 2.2 + k * 0.8, 38); const d = easeIO(clamp((t - 0.06) / 0.42, 0, 1)); look.set(mix(100, mix(105, 107, k), d), mix(62, 20, d), -30); } },
  ], () => { end(); toast('Dex: "Soldier. There is a dragon behind you. ... You know. Good. Carry on."', CHARACTERS.dex.color, 7000); }, { rare: true });
}
