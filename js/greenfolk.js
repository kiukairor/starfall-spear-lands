// Who lives on Verdant: the panther cub, the lizard people, the hive, the sporelings, the moss-back and the Queen. Nobody here can be
// hurt and nobody hurts. A creature is a plain object in metres; everything that is drawn hangs on it and can be swapped in one place.
//   gfAdd(kind, x, z, o)       kind: spore (a Silent One), cub (the Night Panther), lizard (a Drum Elder), drone, moss (the moss-back), queen
//   q: x, z, y (above the ground), a (which way it looks, like G.player.angle), act: 'stand' | 'walk' | 'crouch' | 'sit' | 'bank'
//      size, grey (0 to 1: the colour is gone), look ({ x, z } or null), low / sit (0 to 1, eased), hop, nod, cheer, beat, on (is it drawn)
//   gfWalk(q, x, z, speed, dt) goes there round trees and rocks; returns how far it still is
//   GF_BODY[kind](q)           makes the body: { g, pose(q, dt, t) }. The modelled ones of assets/ replace these.

const GF = { list: [], world: null, t: 0 };
const GF_INFO = { // len: how long it is in the queue; r: how wide; pitch: of its voice
  spore: { len: 1.0, r: 0.35, size: 1.0, pitch: 0.5 }, cub: { len: 1.8, r: 0.35, size: 1.3, pitch: 0.6 }, lizard: { len: 1.2, r: 0.4, size: 1.15, pitch: 0.6 },
  drone: { len: 1.4, r: 0.4, size: 1.25, pitch: 0.7, fly: 1.35 }, moss: { len: 11, r: 1.9, size: 1.95, pitch: 0.2 }, queen: { len: 8, r: 2, size: 2.0, pitch: 0.16 },
};
function gfAdd(kind, x, z, o) { const I = GF_INFO[kind], q = Object.assign({ kind, x, z, y: 0, a: 0, act: 'stand', v: 0, low: 0, sit: 0, hop: 0, nod: 0, jolt: 0, grey: 0, size: I.size, len: I.len, seed: Math.random() * 10, on: true, look: null }, o); GF.list.push(q); return q; }
function gfDrop(q) { if (!q) return; if (q.body) { q.body.g.removeFromParent(); freeView(q.body.g); if (q.body.free) q.body.free(); q.body = null; } GF.list = GF.list.filter(o => o !== q); }
function gfClear() { for (const q of [...GF.list]) gfDrop(q); }
const gfNear = (q, d) => dist(q.x, q.z, G.player.x / PX, G.player.y / PX) < d;
const gfToHero = q => Math.atan2(G.player.y / PX - q.z, G.player.x / PX - q.x);

// One step towards a place. What is in the way is walked round; fliers have nothing in their way.
function gfWalk(q, x, z, speed, dt, turn = 9) {
  const d = Math.hypot(x - q.x, z - q.z); if (d < 0.05) { q.v = 0; if (q.act === 'walk') q.act = 'stand'; return d; } const s = Math.min(speed * dt, d), a0 = Math.atan2(z - q.z, x - q.x), fly = GF_INFO[q.kind].fly || q.free, r = GF_INFO[q.kind].r * 0.8 * PX; let a = a0;
  if (!fly) { const ok = b => !blockedAt((q.x + Math.cos(b) * 0.6) * PX, (q.z + Math.sin(b) * 0.6) * PX, r); if (!ok(a0)) { const g = q.side || (q.side = Math.random() < 0.5 ? 1 : -1); for (const o of [0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) if (ok(a0 + o * g)) { a = a0 + o * g; q.side = Math.sign(o * g); break; } } else if (Math.random() < dt) q.side = 0; }
  q.x += Math.cos(a) * s; q.z += Math.sin(a) * s; q.v = s / Math.max(dt, 0.001); q.act = 'walk'; q.a = lerpAngle(q.a, a, Math.min(1, dt * turn)); return d - s;
}
const gfTurn = (q, a, dt, k = 6) => { q.a = lerpAngle(q.a, a, Math.min(1, dt * k)); };

// ---------- Their voices: no words, five sizes of creature ----------

const gfS = f => { if (AUDIO.ctx && NATURE.out && !AUDIO.muted && AUDIO.ctx.state === 'running') f(); };
const gfPan = q => { const a = Math.atan2(q.z - G.player.y / PX, q.x - G.player.x / PX) - R.cam.yaw; return clamp(Math.sin(a) * 0.8, -0.8, 0.8); };
const gfLoud = q => clamp(1.25 - dist(q.x, q.z, G.player.x / PX, G.player.y / PX) / 30, 0, 1);
function gfVoice(q, mood = 'call') { // 'call', 'glad' (it gives itself), 'shy' (it draws back), 'sigh'
  const k = gfLoud(q), p = gfPan(q); if (k <= 0) return;
  gfS(() => {
    if (q.kind === 'moss') { const d = mood === 'sigh' ? 3.6 : 2.4; hiss(d, 0.26 * k, 'lowpass', 420, 90, 0, p, 0.7); voice('sine', 62, 38, d, 0.34 * k, 0.05, p, 0.35); voice('triangle', mood === 'glad' ? 93 : 78, 52, d * 0.8, 0.16 * k, 0.1, p, 0.4); return; }
    if (q.kind === 'lizard') { voice('sawtooth', 96, mood === 'glad' ? 128 : 78, 0.7, 0.07 * k, 0, p, 0.08); voice('sine', 64, 58, 0.9, 0.16 * k, 0, p, 0.1); hiss(0.5, 0.05 * k, 'bandpass', 700, 420, 0.02, p, 2); return; }
    if (q.kind === 'drone') { [98, 147, 196].forEach((f, i) => voice('sawtooth', f, f * (mood === 'glad' ? 1.06 : 1), 1.4, 0.022 * k, i * 0.05, p, 0.4)); return; }
    if (q.kind === 'cub') { if (mood === 'shy') { hiss(0.7, 0.2 * k, 'bandpass', 2600, 1200, 0, p, 1.2); return; } hiss(1.1, 0.12 * k, 'lowpass', 380, 160, 0, p, 1); for (let i = 0; i < 11; i++) voice('sawtooth', 58 + (i % 2) * 5, 50, 0.07, 0.10 * k, i * 0.085, p, 0.02); return; } // breath and a growl deep in the chest
    if (q.kind === 'spore') { voice('sine', 110, 104, 2.2, 0.12 * k, 0, p, 0.7); voice('sine', 165, 156, 2.0, 0.07 * k, 0.15, p, 0.8); hiss(1.8, 0.05 * k, 'bandpass', 900, 500, 0, p, 3); return; }
    voice('sine', 52, 41, 3, 0.3 * k, 0, p, 0.6); hiss(2.8, 0.2 * k, 'lowpass', 300, 110, 0, p, 0.7);
  });
}

// ---------- Bodies ----------

Object.assign(STANCES, {
  gfCalm: { idle: [[0.2, -0.86, 0.12], [0, 0.4, 0.9]], run: [[0.2, -0.8, 0.12], [0, 0.4, 0.9]], wind: [[0.2, -0.8, 0.12], [0, 0.4, 0.9]], hit: [[0.2, -0.8, 0.12], [0, 0.4, 0.9]], both: true },
  gfCheer: { idle: [[0.34, 0.84, 0.1], [0, 0.4, 0.9]], run: [[0.34, 0.84, 0.1], [0, 0.4, 0.9]], wind: [[0.3, 0.86, 0.1], [0, 0.4, 0.9]], hit: [[0.3, 0.86, 0.1], [0, 0.4, 0.9]], both: true },
  gfDrum: { idle: [[0.0, -0.18, 0.72], [0.3, 1, 0]], run: [[0.0, -0.18, 0.72], [0.3, 1, 0]], wind: [[0, 0.05, 0.7], [0.3, 1, 0]], hit: [[-0.05, -0.62, 0.66], [0.3, 1, 0]], both: true },
  gfShy: { idle: [[-0.12, 0.42, 0.42], [0, 1, 0.3]], run: [[-0.12, 0.42, 0.42], [0, 1, 0.3]], wind: [[-0.12, 0.42, 0.42], [0, 1, 0.3]], hit: [[-0.12, 0.42, 0.42], [0, 1, 0.3]], both: true },
});
// The skin of a creature with two dials: grey (its colour is gone) and shine (a little light of its own, when it is glad).
function gfPaint(v) {
  const u = { gfGrey: { value: 0 }, gfShine: { value: 0 } };
  v.traverse(o => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial || o.userData.rimmed) return; const src = o.material, m = src.clone(); m.defines = Object.assign({}, m.defines, { FIGURE: '' });
    m.onBeforeCompile = (sh, r) => { if (src.onBeforeCompile) src.onBeforeCompile(sh, r); Object.assign(sh.uniforms, u); sh.fragmentShader = 'uniform float gfGrey, gfShine;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', '{ float gl = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gl * 1.15 + 0.03), gfGrey); totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(dot(totalEmissiveRadiance, vec3(0.33)) * 0.35), gfGrey) + diffuseColor.rgb * gfShine; }\n#include <lights_physical_fragment>'); };
    const key = src.customProgramCacheKey ? src.customProgramCacheKey() : ''; m.customProgramCacheKey = () => 'gf-' + key; o.material = m; o.userData.rimmed = true;
  });
  return u;
}
// The sculpted bodies (js/creatures.js) wear their own settings here: friendlier, and they can crouch and sit.
function gfSculpt(type, o = {}) {
  const T = ENEMY_TYPES[type], v = makeEnemyModel(o.bare ? Object.assign({}, T, { model: Object.assign({}, T.model, { weapon: 'none' }) }) : T), u = v.userData, paint = gfPaint(v), base = u.rig || {}; v.rotation.order = 'YXZ'; if (u.rig) u.rig = Object.assign({}, u.rig, o.rig); const rest = Object.assign({}, u.rig);
  return { g: v, u, paint, rest, tall: (u.height || 1.4) };
}
function gfPoseTwoLegs(b, q, dt, t) { // lizards and sporelings
  const { g: v, u, rest } = b, r = u.rig, B = u.bones; if (!B) return; stepPhase(v, q.x * PX / q.size, q.z * PX / q.size);
  r.stance = q.cheer > 0 ? 'gfCheer' : q.drum ? 'gfDrum' : q.shy ? 'gfShy' : 'gfCalm'; r.crouch = (rest.crouch || 0) + Math.max(q.low * 0.36, q.sit * 0.5); r.hunch = (rest.hunch || 0) + q.low * 0.5 + (q.sit > 0 ? q.sit * 0.12 : 0); r.nod = (rest.nod || 0) + q.nod * 0.62; r.spread = 0.04 + q.sit * 0.22;
  u.wind = 0; animateSculpt(v, q.beat > 0 ? 1 : 0, t); if (B.jaw && q.beat > 0) B.jaw.rotation.x = 0.1; if (q.look && B.head) { const a = angleTo(q.a, Math.atan2(q.look.z - q.z, q.look.x - q.x)); B.head.rotation.y = damp(q.neck || 0, -clamp(a, -0.9, 0.9), 6, dt); q.neck = B.head.rotation.y; }
}
const angleTo = (from, to) => ((to - from + Math.PI) % TAU + TAU) % TAU - Math.PI;
function gfPoseCat(b, q, dt, t) {
  const { g: v, u } = b, B = u.bones; if (!B) return; stepPhase(v, q.x * PX / q.size, q.z * PX / q.size); u.wind = 0; animateSculpt(v, 0, t); const L = Math.max(q.low, q.sit * 0.2), S = q.sit;
  B.hips.position.y -= L * 0.2 + S * 0.16; B.hips.rotation.x -= S * 0.5; B.neck.rotation.x += S * 0.35 - L * 0.12 + q.nod * 0.5; if (q.look) { const a = clamp(angleTo(q.a, Math.atan2(q.look.z - q.z, q.look.x - q.x)), -0.9, 0.9); q.neck = damp(q.neck || 0, -a, 6, dt); B.neck.rotation.y = q.neck; }
  ['FR', 'FL', 'BR', 'BL'].forEach((n, i) => { const back = i > 1, g = back ? -1 : 1; B['up' + n].rotation.x -= g * L * 0.95 + (back ? -S * 1.15 : -S * 0.5); B['lo' + n].rotation.x += g * L * 1.7 + (back ? -S * 1.5 : 0); });
  if (q.paw > 0) { const k = Math.sin(Math.min(1, q.paw) * Math.PI); B.upFR.rotation.x -= k * 1.25; B.loFR.rotation.x -= k * 0.5 * Math.sin(t * 16); }
  for (let i = 0; B['tail' + i]; i++) B['tail' + i].rotation.x += (q.tail || 0) * (i ? 0.16 : 0.75) + S * 0.2;
}
// The five colours. In the dark they are the only strong ones, and each guardian carries its own.
const GUARD = { cub: '#3f6cff', lizard: '#ff7420', drone: '#ffbe34', spore: '#ff2c34', moss: '#4fc24a' };
// Embers in the coat of the Night Panther: a broken line down its spine and tail.
function emberLine(B, b) {
  const m = new THREE.MeshBasicMaterial({ color: GUARD.cub }), rnd = seededRandom(12), put = (bone, list) => { if (!B[bone]) return; const g = list.map(([x, y, z, r]) => { const q = new THREE.OctahedronGeometry(r, 1); q.scale(0.55, 0.3, 1.5 + rnd()); q.rotateY((rnd() - 0.5) * 0.9); q.translate(x, y, z); return q; }), o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(g), m); o.userData.rimmed = true; o.frustumCulled = false; B[bone].add(o); };
  const row = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), (rnd() - 0.5) * 0.05)); put('neck', row(5, (k, x) => [x, mix(0.12, 0.27, k), mix(-0.03, 0.15, k), 0.012 + rnd() * 0.01])); put('chest', row(8, (k, x) => [x, mix(0.2, 0.225, Math.sin(k * 3.1)), mix(-0.2, 0.14, k), 0.013 + rnd() * 0.013])); put('hips', row(8, (k, x) => [x, mix(0.15, 0.19, k), mix(-0.16, 0.2, k), 0.013 + rnd() * 0.013])); put('tail0', row(5, (k, x) => [x * 0.4, mix(0.04, 0.0, k), mix(0.0, -0.24, k), 0.01 + rnd() * 0.008])); put('tail1', row(7, (k, x) => [x * 0.3, mix(0.03, 0.105, k), mix(-0.02, -0.34, k), 0.009 + rnd() * 0.008])); return m;
}
// A Silent One: a fungus as tall as a man, robed in its own stem, hooded by its cap. Under the hood it glows, slowly, like a heart.
function silentShapes() {
  if (GF.silent) return GF.silent; const rnd = seededRandom(61), robe = new THREE.LatheGeometry([[0.40, 0], [0.33, 0.05], [0.24, 0.22], [0.185, 0.55], [0.16, 0.95], [0.145, 1.3], [0.16, 1.55], [0.12, 1.72]].map(p => new THREE.Vector2(...p)), 30, 0, TAU), cap = new THREE.LatheGeometry([[0.005, 0.46], [0.09, 0.45], [0.19, 0.38], [0.27, 0.24], [0.325, 0.04], [0.35, -0.18], [0.345, -0.36], [0.31, -0.35], [0.27, -0.16], [0.2, 0.0], [0.1, 0.1]].map(p => new THREE.Vector2(...p)), 34), P = robe.attributes.position, Q = cap.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + 0.13 * Math.sin(a * 9 + y * 2.2) * (1 - y * 0.35) + 0.05 * Math.sin(a * 21 + y * 7); P.setXYZ(i, x * k + Math.sin(y * 2.1) * 0.03, y, z * k + y * y * 0.018); } // folds, and it leans forward a little
  for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), a = Math.atan2(z, x), low = clamp((0.1 - y) / 0.4, 0, 1), k = 1 + 0.05 * Math.sin(a * 11) * low + 0.07 * Math.sin(a * 3 + 1) * low; Q.setXYZ(i, x * k, y - low * (0.10 + 0.09 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 13)) + Math.max(0, z) * low * 0.42, z * k + low * 0.02); } // torn at the rim, higher over the face
  robe.computeVertexNormals(); cap.computeVertexNormals(); const strips = []; for (let i = 0; i < 9; i++) { const a = rnd() * TAU, l = 0.3 + rnd() * 0.5, s = new THREE.PlaneGeometry(0.035 + rnd() * 0.03, l, 1, 4); s.translate(0, -l / 2, 0); s.rotateY(-a + Math.PI / 2); s.translate(Math.cos(a) * 0.32, -0.36, Math.sin(a) * 0.32); strips.push(dvTint(s, '#2a1d1a', '#4a3a30')); }
  const gill = new THREE.CylinderGeometry(0.17, 0.26, 0.22, 26, 1, true); gill.translate(0, -0.06, 0); const core = new THREE.SphereGeometry(0.105, 14, 10); core.translate(0, 0.0, 0.02);
  return (GF.silent = { robe: dvTint(robe, '#2c2622', '#6f6152', 0.12), hood: dvJoin([dvTint(cap, '#12110e', '#373026', 0.12), ...strips]), gill: THREE.BufferGeometryUtils.mergeBufferGeometries([gill.toNonIndexed(), core.toNonIndexed()]) });
}
const heartAt = t => { const k = t % 1.7; return Math.exp(-(((k - 0.2) / 0.1) ** 2)) + 0.6 * Math.exp(-(((k - 0.52) / 0.13) ** 2)); };
function silentSkin() { const m = mat('#8f8a80', { tex: 'bark', rough: 0.95 }).clone(); m.vertexColors = true; m.side = THREE.DoubleSide; m.normalScale && m.normalScale.set(1.3, 1.3); m.defines = Object.assign({}, m.defines, { STANDARD: '', FIGURE: '' }); return m; } // the same fibres as the wood it grew from
function silentBody(q) {
  const S = silentShapes(), g = new THREE.Group(), lean = new THREE.Group(), hood = new THREE.Group(), skin = GF.silentMat || (GF.silentMat = silentSkin()), fire = new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.DoubleSide }); g.add(lean); hood.position.y = 1.74; lean.add(hood); for (const [geo_, m, p] of [[S.robe, skin, lean], [S.hood, skin, hood], [S.gill, fire, hood]]) { const o = new THREE.Mesh(geo_, m); o.castShadow = m === skin; o.receiveShadow = m === skin; p.add(o); }
  const lamp = glow(GUARD.spore, 1.7, 0, -0.12, 0.1, hood, 0); lamp.material = lamp.material.clone(); const b = { g, tall: 2.2, keep: 1, free() { fire.dispose(); lamp.material.dispose(); } }; b.pose = (o, dt, t) => { const v = clamp(o.v / 3, 0, 1), beat = heartAt(t + o.seed), k = (o.glow ?? 1) * (0.35 + 0.65 * beat); fire.color.set(GUARD.spore).multiplyScalar(0.02 + 1.5 * k); lamp.material.opacity = 0.4 * k; o.lift = damp(o.lift || 0, o.shown ?? 1, 2.4, dt); hood.rotation.set(0.12 - 0.62 * o.lift + o.nod * 0.5 + o.low * 0.75 + Math.sin(t * 0.7 + o.seed) * 0.03, 0, Math.sin(t * 0.5 + o.seed * 2) * 0.03); lean.rotation.set(v * 0.13 + o.low * 0.22, 0, Math.sin(t * 0.8 + o.seed) * 0.018 + Math.sin(t * 2.4 + o.seed) * 0.03 * v); lean.position.y = Math.sin(t * 2.4 + o.seed) * 0.03 * v - o.low * 0.08; }; return b;
}
const GF_BODY = {
  cub(q) { const b = gfSculpt('panther'), B = b.u.bones; if (B && !q.sleeps) b.embers = emberLine(B, b); b.pose = (o, dt, t) => { gfPoseCat(b, o, dt, t); if (b.embers) { const k = 0.35 + 0.65 * (o.ember ?? 1) * (0.75 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 1.1 + 1)); b.embers.color.set(GUARD.cub).multiplyScalar(3.4 * k); } }; return b; },
  lizard(q) { const b = gfSculpt('lizardman', { bare: true }); b.g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material.color.multiply(tmpColor.set('#6e6a50')); o.material.roughness *= 0.6; } }); /* wet and dark as an old olive tree */ if (q.pack) { const d = gfDrumShape(0.24, 0.34, q.pack); d.position.set(0, 0.06, -0.26); d.rotation.x = 1.2; if (b.u.bones) b.u.bones.chest.add(d); } b.pose = (o, dt, t) => gfPoseTwoLegs(b, o, dt, t); return b; },
  spore: q => silentBody(q),
  drone() { const b = gfSculpt('hive_drone', { }); b.pose = (q, dt, t) => { b.u.moving = clamp(q.v / 5, 0, 1); b.u.wind = 0; animateSculpt(b.g, 0, t); }; return b; },
  queen() { const b = gfSculpt('hive_queen'); b.g.children.forEach(o => o.scale.multiplyScalar(1.6)); b.pose = (q, dt, t) => { b.u.moving = clamp(q.v / 5, 0, 1); b.u.wind = 0; animateSculpt(b.g, 0, t); const B = b.u.bones; if (B && B.head) { B.head.rotation.x += q.nod * 0.9; if (q.look) { const a = clamp(angleTo(q.a, Math.atan2(q.look.z - q.z, q.look.x - q.x)), -1.25, 1.25); q.neck = damp(q.neck || 0, -a, 5, dt); B.head.rotation.y = q.neck; } } }; return b; },
  moss: () => mossBody(),
};
function gfDrumShape(r, h, color) { // a skin over a hollow log, with cords
  const g = new THREE.Group(), wood = mat('#30241a', { rough: 0.85 }), skin = mat('#8d7f62', { rough: 0.7 }); mesh(geo('gf-drum', () => new THREE.CylinderGeometry(1, 0.8, 1, 20, 1)), wood, 0, h / 2, 0, g).scale.set(r, h, r);
  const top = mesh(geo('gf-skin', () => new THREE.CylinderGeometry(1, 1, 0.05, 20)), skin.clone(), 0, h + 0.01, 0, g); top.scale.set(r * 1.03, 1, r * 1.03); top.userData.own = 1; g.userData.skin = top; const rim = mesh(geo('gf-rim', () => new THREE.TorusGeometry(1, 0.07, 6, 22)), mat(color, { rough: 0.7 }), 0, h - 0.02, 0, g); rim.rotation.x = Math.PI / 2; rim.scale.set(r * 1.02, r * 1.02, r * 1.02); // the colour: a band of dyed hide
  meltStill(g, [top]); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}

// The moss-back. Its shape as ground: the back is a meadow, the tail a ramp that lies on the floor. Metres, z forwards.
const MOSS = { wide: 0.6, front: 0.62, back: -2.05, tail: -5.1, tailWide: 0.42 };
const MOSS_PATH = [[-5.1, 0], [-4.91, 0.16], [-4.52, 0.42], [-4.13, 0.68], [-3.76, 0.97], [-3.39, 1.26], [-3.02, 1.57], [-2.67, 1.89], [-2.32, 2.22], [-1.99, 2.59], [-1.69, 2.62], [-1.2, 2.74], [-0.71, 2.81], [-0.2, 2.88], [0.32, 2.94], [0.83, 2.93], [0.9, 2.93]];
function mossGround(lx, lz) { // how high it is there with the tail down (the measured model), or -1 beside it
  if (lz < MOSS.tail || lz > MOSS.front || Math.abs(lx) > (lz >= MOSS.back ? MOSS.wide : MOSS.tailWide) + 0.05) return -1; const P = MOSS_PATH; for (let i = 1; i < P.length; i++) if (lz <= P[i][0]) return mix(P[i - 1][1], P[i][1], (lz - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) - (lz >= MOSS.back ? 0.1 * (lx / MOSS.wide) ** 2 : 0); return P[P.length - 1][1];
}
// One of them as they stand in the world. They step aside for the lens from the first picture on (js/look.js): when that came one picture later, each kind got its programs twice, 0.4 seconds a piece on a driver that has none of them yet.
function gfBuild(q) {
  const b = GF_BODY[q.kind](q); b.g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow && q.kind !== 'drone'; if (q.kind === 'moss' || q.kind === 'drone') for (const m of [o.material].flat()) patchOccluder(m, true); } });
  if (!GREEN_BIG.has(q.kind)) stepAside(b.g, q.kind === 'spore', (b.tall || 1.4) * q.size); return b; // as bodiesAside does for the guardians (js/company.js)
}
const mossSize = q => (q.kind === 'moss' ? q.size : GF_INFO.moss.size); // places on the moss-back are in units of its model; mossGround too
const mossLocal = (q, x, z) => { const c = Math.cos(q.a), s = Math.sin(q.a), dx = (x - q.x) / mossSize(q), dz = (z - q.z) / mossSize(q); return { z: dx * c + dz * s, x: dx * s - dz * c }; };
const mossWorld = (q, lx, lz) => { const k = mossSize(q), c = Math.cos(q.a) * k, s = Math.sin(q.a) * k; return { x: q.x + lz * c + lx * s, z: q.z + lz * s - lx * c }; };
function mossBody() { // simple shapes with the right measures, until js/greenmoss.js has the modelled one
  const g = new THREE.Group(), body = new THREE.Group(), fur = mat('#a3825c', { rough: 0.95 }), moss = mat('#6f9a34', { rough: 1 }), dark = mat('#241a16', { rough: 0.3 }), pink = mat('#c08a7a', { rough: 0.7 }); g.add(body);
  const ball = (m, x, y, z, a, b, c, p = body) => { const o = mesh(geo('gf-ball', () => new THREE.SphereGeometry(1, 22, 16)), m, x, y, z, p); o.scale.set(a, b, c); o.castShadow = o.receiveShadow = true; return o; };
  ball(fur, 0, 1.9, -0.25, 1.35, 1.15, 1.95); const top = mesh(geo('gf-moss-top', () => lumpy(1, 0.1, 11, 3)), moss, 0, 2.45, -0.25, body); top.scale.set(1.42, 0.68, 1.95); top.castShadow = top.receiveShadow = true;
  const legs = [[0.86, 0.75], [-0.86, 0.75], [0.9, -1.15], [-0.9, -1.15]].map(([x, z]) => { const l = pivot(x, 1.55, z, body); ball(fur, 0, -0.55, 0, 0.5, 0.95, 0.52, l); ball(fur, 0, -1.3, 0.12, 0.47, 0.25, 0.52, l); return l; });
  const head = pivot(0, 2.0, 1.45, body); ball(fur, 0, 0.18, 0.4, 0.66, 0.6, 0.62, head); ball(pink, 0, -0.02, 0.98, 0.5, 0.36, 0.36, head); ball(moss, 0, 0.68, 0.24, 0.42, 0.14, 0.36, head); for (const s of [-1, 1]) { ball(dark, s * 0.46, 0.3, 0.74, 0.12, 0.13, 0.1, head); ball(dark, s * 0.13, 0.12, 1.3, 0.05, 0.04, 0.03, head); }
  const ears = [1, -1].map(s => { const e = pivot(s * 0.5, 0.58, 0.18, head); ball(fur, 0, 0.24, 0, 0.16, 0.3, 0.07, e); return e; }), tail = pivot(0, 2.75, -1.6, body), t1 = mesh(geo('gf-tail', () => new THREE.BoxGeometry(1, 1, 1, 2, 1, 6)), moss, 0, 0, -1.9, tail); t1.scale.set(0.95, 0.3, 3.9); t1.castShadow = t1.receiveShadow = true; const len = Math.hypot(3, 2.6); tail.userData.down = Math.atan2(2.62, 3.0); t1.scale.z = len; t1.position.z = -len / 2;
  const b = { g, paint: null, tall: 3.2, body, legs, head, ears, tail }; b.pose = (q, dt, t) => mossPose(b, q, dt, t); return b;
}
// How it moves: a heavy walk, a crouch that is not much of one, a thumping leg, and the fall onto its side.
function mossPose(b, q, dt, t) {
  q.ph = (q.ph || 0) + q.v * dt * 1.35; const mv = q.mv = damp(q.mv || 0, clamp(q.v / 2.5, 0, 1), 5, dt), s = Math.sin(q.ph), f = q.fall || 0, th = q.thump || 0; q.thT = (q.thT || 0) + dt * (3 + th * 14);
  b.body.position.set((q.lean || 0) * 0.14, Math.abs(Math.cos(q.ph)) * 0.07 * mv - q.low * 0.16 - q.sit * 0.55 + f * 1.25, 0); b.body.rotation.set(s * 0.012 * mv + (q.push || 0) * 0.04, 0, s * 0.03 * mv + (q.lean || 0) * 0.13 + f * 2.75 + Math.sin(t * 0.7) * 0.006);
  b.legs.forEach((l, i) => { const o = q.ph + (i === 0 || i === 3 ? 0 : Math.PI), w = Math.sin(o) * 0.42 * mv; l.rotation.x = w * (1 - f) + (f > 0.4 ? Math.sin(t * 2.2 + i * 1.7) * 0.3 + (i < 2 ? -0.3 : 0.3) : 0) + (th > 0 && i === 3 ? (0.25 + Math.max(0, Math.sin(q.thT)) * 0.9) * Math.min(1, th * 2) : 0); l.scale.y = 1 - q.low * 0.1 - q.sit * 0.34 * (1 - f); });
  let ey = 0; if (q.look && f < 0.3) ey = -clamp(angleTo(q.a, Math.atan2(q.look.z - q.z, q.look.x - q.x)), -1, 1); q.neck = damp(q.neck || 0, ey, 3, dt); b.head.rotation.set(0.1 + Math.sin(t * 0.8) * 0.03 + q.nod * 0.4 + q.low * 0.25 - (q.glad || 0) * 0.3, q.neck, Math.sin(t * 0.6) * 0.03);
  b.ears.forEach((e, i) => { const g = i ? -1 : 1, P = q.ear; if (P) { const l = mossLocal(q, P.x, P.z), a = Math.atan2(l.x, l.z - 1.6); e.rotation.set(-0.95, 0, 0); e.rotation.z = -clamp(a - Math.sign(a) * Math.PI, -0.7, 0.7) + Math.sin(t * 9) * 0.07; } else e.rotation.set(Math.sin(t * 1.3 + i * 2) * 0.1, 0, -g * (0.55 + Math.max(0, Math.sin(t * 0.9 + i * 3) - 0.92) * 6)); });
  const up = Math.max(q.v > 0.3 ? 0.72 : 0, f, q.sit * 0.2); q.tailUp = damp(q.tailUp || 0, up, 3, dt); b.tail.rotation.x = -(b.tail.userData.down || 0) * (1 - q.tailUp * 0.62); b.tail.rotation.y = Math.sin(t * 1.1 + q.ph) * 0.12 * q.tailUp;
}

// ---------- Every picture ----------

// Nobody stands between the eye of the camera and the hero: whoever would, steps aside (only in the picture; js/line.js knows nothing of it).
function gfAside(q, c, dt) {
  const p = G.player, hx = p.x / PX - c.x, hz = p.y / PX - c.z, L = Math.hypot(hx, hz) || 1, dx = q.x - c.x, dz = q.z - c.z, along = (dx * hx + dz * hz) / L, off = (dx * hz - dz * hx) / L, on = !G.cine && !G.dialogue && L < 14 && along > -1 && along < L - 0.25 && !linePostOf(q);
  if (!q.lean_) q.lean_ = off >= 0 ? 1 : -1; if (Math.abs(off) > 0.6) q.lean_ = Math.sign(off); const need = on ? ({ drone: 2.3, lizard: 2.0, spore: 2.7, cub: 1.5, moss: 0 }[q.kind] ?? 1.2) * clamp((along + 1) / 1.5, 0, 1) * clamp((L - 0.25 - along) / 0.9, 0, 1) : 0;
  q.push = damp(q.push || 0, need > Math.abs(off) ? (need - Math.abs(off)) * q.lean_ : 0, 5, dt); q.px = hz / L * q.push; q.pz = -hx / L * q.push;
}
function viewGreen(dt) {
  const t = GF.t += dt, c = R.camera.position;
  for (const q of GF.list) {
    const far = Math.hypot(q.x - c.x, q.z - c.z), show = q.on && !G.flight && far < (q.kind === 'queen' ? 150 : q.kind === 'moss' ? (G.cine ? 150 : 78) : G.cine ? 80 : 50);
    if (!show) { if (q.body) q.body.g.visible = false; continue; }
    if (q.body && (q.body.plain && MOSSB.g || q.body.waits && q.body.waits())) { q.body.g.removeFromParent(); freeView(q.body.g); q.body = null; }
    if (!q.body) q.body = gfBuild(q);
    const b = q.body, g = b.g; if (g.parent !== R.scene) R.scene.add(g); g.visible = true;
    { const lim = (q.kind === 'queen' ? 70 : q.kind === 'moss' ? 42 : 20) * (G.cine ? 1 : gfxLevel().near), cast = far < lim + (b.casts ? 3 : 0); if (b.casts !== cast) { b.casts = cast; g.traverse(o => { if (!o.isMesh) return; if (o.userData.cast0 === undefined) o.userData.cast0 = o.castShadow; o.castShadow = cast && o.userData.cast0; }); } } // no shadow from far away
    if (q.kind === 'drone' && b.u && b.u.wings) b.u.wings.visible = far < 40;
    q.hop = Math.max(0, q.hop - dt); q.beat = Math.max(0, (q.beat || 0) - dt); q.cheer = Math.max(0, (q.cheer || 0) - dt); q.jolt = Math.max(0, q.jolt - dt * 3.4); q.nodV = q.nodTo || 0; q.nod = damp(q.nod, q.nodV, 22, dt); if (q.nodT > 0 && (q.nodT -= dt) <= 0) q.nodTo = 0; if (q.paw > 0) q.paw = Math.max(0, q.paw - dt);
    const I = GF_INFO[q.kind], fly = I.fly ? mix(I.fly, 0.32, Math.max(q.low, q.sit)) * 1 + (q.up || 0) : 0, j = Math.sin(q.jolt * Math.PI) * 0.16 * (q.kind === 'moss' ? 1.6 : 1), leap = q.hop > 0 ? Math.abs(Math.sin(q.hop / 0.34 * Math.PI)) * 0.34 : 0; if (q.kind === 'drone') g.castShadow = false;
    if (lineHas(q)) gfAside(q, c, dt); else q.px = q.pz = 0; g.position.set(q.x + Math.cos(q.a) * j + (q.px || 0), q.y + fly + leap, q.z + Math.sin(q.a) * j + (q.pz || 0)); if (q.kind === 'moss' && !G.cine) { const l = mossLocal(q, c.x, c.z); if (Math.abs(l.x) < 1.7 && l.z > -3 && l.z < 4 && c.y - hillAt(q.x, q.z) < 3.3 * q.size) g.visible = false; /* the eye is inside its coat */ } g.rotation.y = Math.PI / 2 - q.a; g.rotation.z = q.tilt || 0; const w = q.wob ? 1 + Math.sin(t * 24) * 0.06 * q.wob : 1; g.scale.set(q.size * w, q.size * (2 - w), q.size * w);
    if (b.paint) { b.paint.gfGrey.value = q.grey; b.paint.gfShine.value = (q.shine || 0) * 0.5; } { const v = q.v, look = q.look; if (LIVE.on) { q.v = 0; /* nobody walks on the spot */ const s = lineHas(q) && speakerAt(q.kind); if (s) q.look = { x: s.x, y: s.up, z: s.z }; } b.pose(q, dt, t); q.v = v; q.look = look; } // in a talk those who go with you look at whoever speaks
  }
}
