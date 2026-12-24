// storm.js : Verdant before the forest is well again: a storm that does not move on. Giant old trees in the mist, a few shafts of light, rain, lightning; and the morning after it.
//   stormLight(k)      0 the storm, 1 the morning: the light of the world, everything between is allowed
//   stormBolt(k)       one flash with thunder after it (k: how near, 0..1)
//   stormBuild()       giants and shafts (from js/verdant.js, once per visit)     stepStorm(dt), viewStorm(dt)
const STORM = { t: 0, next: 9, bolt: 0, seq: null, k: -1, giants: [], beams: null, mats: null };
const STORM_LOOK = {
  dark: { top: '#0a1a1e', horizon: '#33443c', sun: '#ffa860', power: 2.6, fill: 0.44, ntop: '#02080a', nhor: '#12241f', nsun: '#7fb8c8', npower: 0.8, nfill: 0.4, dusk: '#ff7a30', sunY: 0.2, fog: [0.0135, 0.16], fogSun: 1.15, exp: 0.86, shade: [0.72, 0.6], sat: 0.96, con: 1.08 },
  day: { top: '#1b5f7c', horizon: '#c9d4c4', sun: '#ffe6b8', power: 3.0, fill: 1.0, ntop: '#02100f', nhor: '#14433a', nsun: '#8affd0', npower: 0.75, nfill: 0.55, dusk: '#ffb04a', sunY: 0.44, fog: [0.0085, 0.18], fogSun: 0.75, exp: 0.94, shade: [0.26, 0.36], sat: 0.92, con: 1.02 },
};
const stormA = new THREE.Color(), stormB = new THREE.Color();
function stormLight(k) {
  if (Math.abs(k - STORM.k) < 0.004) return; STORM.k = k; const L = LOOKS.verdant, a = STORM_LOOK.dark, b = STORM_LOOK.day, c = n => '#' + stormA.set(a[n]).lerp(stormB.set(b[n]), k).getHexString(), v = n => mix(a[n], b[n], k), w = n => a[n].map((q, i) => mix(q, b[n][i], k));
  Object.assign(L.day, { top: c('top'), horizon: c('horizon'), sun: c('sun'), power: v('power'), fill: v('fill') }); Object.assign(L.night, { top: c('ntop'), horizon: c('nhor'), sun: c('nsun'), power: v('npower'), fill: v('nfill') });
  L.dusk = c('dusk'); L.sunDir[1] = v('sunY'); L.fog = w('fog'); L.fogSun = v('fogSun'); L.exp = v('exp'); L.shade = w('shade'); L.grade.sat = v('sat'); L.grade.con = v('con'); if (G.planet && G.planet.id === 'verdant' && POST.comp) applyLook(G.planet);
}
function stormBolt(k = 1) { STORM.seq = { t: 0, k }; const far = (1 - k) * 2.4 + 0.25; gfS(() => { hiss(0.5 + k * 0.4, 0.34 * k, 'lowpass', 2600, 300, far, rand(-0.6, 0.6), 0.7); hiss(4.2, 0.30 + 0.2 * k, 'lowpass', 220, 48, far + 0.08, rand(-0.4, 0.4), 0.9); hiss(3.0, 0.16, 'lowpass', 120, 40, far + 1.4, rand(-0.5, 0.5), 1.1); }); }
const STORM_FLASH = [[0, 1], [0.05, 0.25], [0.11, 0.8], [0.17, 0.1], [0.26, 0.5], [0.5, 0]];
function stepStorm(dt) {
  const day = GREEN.rich || 0; STORM.t += dt; stormLight(day); if (day > 0.4 || G.cine && !STORM.seq) { STORM.next = Math.max(STORM.next, 4); } else if ((STORM.next -= dt) < 0) { STORM.next = rand(13, 34); stormBolt(rand(0.15, 0.8)); }
  if (STORM.seq) { const q = STORM.seq; q.t += dt; let v = 0; for (let i = 1; i < STORM_FLASH.length; i++) if (q.t < STORM_FLASH[i][0]) { const [a, b] = [STORM_FLASH[i - 1], STORM_FLASH[i]]; v = mix(a[1], b[1], (q.t - a[0]) / (b[0] - a[0])); break; } STORM.bolt = v * (0.35 + 0.65 * q.k); if (q.t > 0.5) { STORM.seq = null; STORM.bolt = 0; } }
}
function viewStorm(dt) {
  lookFx.bolt = STORM.bolt; R.lightning = STORM.bolt * 2.2; const B = STORM.beams, day = GREEN.rich || 0; if (B) { const u = B.material.uniforms; u.time.value = STORM.t; u.k.value = (0.30 - 0.14 * day) * (1 - 0.85 * nightAmount()); u.col.value.set(LOOKS.verdant.day.sun); }
}

// ---------- The giants ----------
// One trunk: a tower of folded wood with roots like walls. Radius 1 at the height of a head, 14 high; the roots reach out to about 2.6.
function giantTrunk(seed) {
  const N = 30, H = 15, rnd = seededRandom(seed), folds = Array.from({ length: 7 }, (_, i) => ({ a: i / 7 * TAU + rnd() * 0.5, w: 0.16 + rnd() * 0.12, l: 0.7 + rnd() * 0.9 })), pos = [], idx = [], col = [], twist = 0.5 + rnd() * 0.6;
  for (let j = 0; j <= H; j++) { const v = j / H, y = 14 * Math.pow(v, 1.7), foot = Math.exp(-y * 0.62), up = mix(1, 0.62, smooth01(v)) + Math.max(0, v - 0.86) * 2.6;
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, b = a + y * 0.05 * twist; let f = 0; for (const q of folds) { const d = Math.abs(angleDiff(b, q.a)); f = Math.max(f, Math.exp(-((d / q.w) ** 2)) * q.l); } const r = up * (1 + 0.10 * Math.sin(b * 7 + seed) + 0.05 * Math.sin(b * 13 + y)) + f * (0.10 + 1.7 * foot), s = 0.35 + 0.65 * clamp((r - 0.85) / 0.5, 0, 1); pos.push(Math.cos(a) * r, y - 0.35, Math.sin(a) * r); col.push(s, s, s); } }
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return track(g);
}
// Its crown, seen from far below: dark clouds of leaves with ragged lower edges, and a few ropes of root hanging out of them.
function giantCrown(seed) {
  const rnd = seededRandom(seed), list = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd(), r = i ? 2.2 + rnd() * 3.4 : 0; list.push(placed(sculpt(new THREE.IcosahedronGeometry(1, 2), 0.26, 2.2, seed + i), Math.cos(a) * r, 13.2 + rnd() * 2.6 - r * 0.22, Math.sin(a) * r, 0, rnd() * 6, 0, 2.3 + rnd(), 0.75 + rnd() * 0.5, 2.0 + rnd())); }
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = 1.3 + rnd() * 3.6, l = 3 + rnd() * 7; list.push(placed(new THREE.CylinderGeometry(0.035, 0.02, l, 4), Math.cos(a) * r, 13 - l / 2, Math.sin(a) * r)); } return track(mergeAll(list));
}
// Where they stand: beside the ways and clearings, never in them. The land itself says where nobody can walk.
function giantSpots() {
  const rnd = seededRandom(911), out = [], ok = (x, z, r, gap) => out.every(o => Math.hypot(o.x - x, o.z - z) > gap + r + o.r) && landD(x, z) > r * 1.55 + 0.4 && Math.hypot(x - shipPos().x / PX, z - shipPos().y / PX) > 17;
  for (let i = 0; i < 2600 && out.length < 34; i++) { const x = 4 + rnd() * 132, z = 4 + rnd() * 132, d = landD(x, z), r = 1.5 + rnd() * rnd() * 2.6; if (d > r * 2.4 + 5.5 || !ok(x, z, r, 5.5)) continue; out.push({ x, z, r, a: rnd() * TAU, h: 0.85 + rnd() * 0.45, k: out.length % 3 }); }
  for (let i = 0; i < 900 && out.length < 56; i++) { const a = rnd() * TAU, d = 78 + rnd() * 34, x = 70 + Math.cos(a) * d, z = 70 + Math.sin(a) * d, r = 3.2 + rnd() * 2.6; if (out.every(o => Math.hypot(o.x - x, o.z - z) > 11 + r)) out.push({ x, z, r, a: rnd() * TAU, h: 0.9 + rnd() * 0.5, k: out.length % 3, far: 1 }); } return out;
}
function stormBuild() {
  STORM.world = R.world; STORM.k = -1; stormLight(GREEN.rich || 0); const spots = STORM.giants = giantSpots(), wood = track(new THREE.MeshStandardMaterial({ color: '#5a4a38', vertexColors: true, roughness: 0.96 })), leaf = track(new THREE.MeshStandardMaterial({ color: '#2f4a2c', roughness: 0.95 })), col = new THREE.Color(); patchOccluder(wood, true);
  for (let k = 0; k < 3; k++) { const L = spots.filter(s => s.k === k); if (!L.length) continue; const t = new THREE.InstancedMesh(giantTrunk(31 + k * 7), wood, L.length), c = new THREE.InstancedMesh(giantCrown(71 + k * 5), leaf, L.length); L.forEach((s, i) => { dummy.position.set(s.x, terrainY(s.x, s.z) - hillAt(s.x, s.z) - 0.4, s.z); dummy.rotation.set(0, s.a, 0); dummy.scale.set(s.r, s.r * s.h, s.r); dummy.updateMatrix(); t.setMatrixAt(i, dummy.matrix); c.setMatrixAt(i, dummy.matrix); t.setColorAt(i, col.setScalar(0.8 + (i % 5) * 0.08)); }); for (const m of [t, c]) { m.frustumCulled = false; m.receiveShadow = true; R.world.add(m); } t.castShadow = true; }
  dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); stormBeams();
}
// Shafts of light that find a hole in the crowns: tall soft sheets that always turn their face to you.
function stormBeams() {
  const D = LOOKS.verdant.sunDir, flat = Math.hypot(D[0], D[2]), sx = D[0] / flat, sz = D[2] / flat, rnd = seededRandom(5), at = [...LAYOUTS.verdant.rooms.map(r => [r[0], r[1], r[2]]), [66, 30, 5], [104, 24, 5], [108, 46, 5], [36, 58, 5], [66, 110, 5], [118, 74, 5]], list = []; for (const [x, z, r] of at) for (let i = 0; i < (r > 9 ? 4 : 2); i++) { const a = rnd() * TAU, d = r * (0.25 + rnd() * 0.75); list.push([x + Math.cos(a) * d, z + Math.sin(a) * d, 1.1 + rnd() * 2.2, rnd()]); }
  const g = track(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(q => [q[0], hillAt(q[0], q[1]), q[1], q[2]])), 4)); g.setAttribute('ph', new THREE.InstancedBufferAttribute(new Float32Array(list.map(q => q[3])), 1)); g.instanceCount = list.length;
  const m = track(new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, k: { value: 0.2 }, col: { value: new THREE.Color('#ffc080') }, lean: { value: new THREE.Vector3(sx * 0.42, 1, sz * 0.42).normalize() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 at; attribute float ph; uniform vec3 lean; uniform float time; varying vec2 q; varying float f; void main() { vec3 foot = at.xyz - lean * 1.5, p = foot + lean * position.y * 34.0, side = normalize(cross(lean, cameraPosition - p)); p += side * position.x * at.w * mix(1.25, 0.7, position.y); q = vec2(position.x, position.y); float d = distance(cameraPosition.xz, at.xz); f = (0.55 + 0.45 * sin(time * 0.31 + ph * 40.0)) * smoothstep(2.0, 9.0, d) * smoothstep(95.0, 50.0, d); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float k, time; varying vec2 q; varying float f; void main() { float s = 1.0 - q.x * q.x; s *= s * (0.72 + 0.28 * sin(q.x * 9.0 + time * 0.2) * sin(q.x * 23.0)); gl_FragColor = vec4(col * s * f * k * smoothstep(0.0, 0.10, q.y) * (1.0 - smoothstep(0.45, 1.0, q.y)), 1.0); }' }));
  const b = STORM.beams = new THREE.Mesh(g, m); b.frustumCulled = false; b.renderOrder = 5; b.userData.noLift = 1; R.world.add(b);
}
