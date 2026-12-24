// storm.js : Verdant before the forest is well again: a storm that does not move on. Giant old trees in the mist, a few shafts of light, rain, lightning; and the morning after it.
//   stormLight(k)      0 the storm, 1 the morning: the light of the world, everything between is allowed
//   stormBolt(k)       one flash with thunder after it (k: how near, 0..1)
//   stormBuild()       giants and shafts (from js/verdant.js, once per visit)     stepStorm(dt), viewStorm(dt)
const STORM = { t: 0, next: 9, bolt: 0, seq: null, k: -1, giants: [], beams: null, mats: null };
const STORM_LOOK = {
  dark: { top: '#0a1417', horizon: '#26332f', sun: '#b9cbbd', power: 1.75, fill: 0.5, ntop: '#02080a', nhor: '#101c1a', nsun: '#86aab4', npower: 1.0, nfill: 0.42, dusk: '#a89a78', sunY: 0.3, fog: [0.0150, 0.15], fogSun: 0.8, exp: 0.9, shade: [0.6, 0.62], sat: 0.86, con: 1.08 },
  day: { top: '#27485a', horizon: '#8c9aa2', sun: '#ffbe72', power: 3.0, fill: 0.80, ntop: '#02100f', nhor: '#14433a', nsun: '#8affd0', npower: 0.75, nfill: 0.55, dusk: '#ffb04a', sunY: 0.27, fog: [0.0085, 0.18], fogSun: 0.95, exp: 1.02, shade: [0.30, 0.40], sat: 1.0, con: 1.05 },
};
const stormA = new THREE.Color(), stormB = new THREE.Color();
function stormLight(k) {
  if (Math.abs(k - STORM.k) < 0.004) return; STORM.k = k; const L = LOOKS.verdant, a = STORM_LOOK.dark, b = STORM_LOOK.day, c = n => '#' + stormA.set(a[n]).lerp(stormB.set(b[n]), k).getHexString(), v = n => mix(a[n], b[n], k), w = n => a[n].map((q, i) => mix(q, b[n][i], k));
  Object.assign(L.day, { top: c('top'), horizon: c('horizon'), sun: c('sun'), power: v('power'), fill: v('fill') }); Object.assign(L.night, { top: c('ntop'), horizon: c('nhor'), sun: c('nsun'), power: v('npower'), fill: v('nfill') });
  L.dusk = c('dusk'); L.sunDir[0] = mix(0.34, 0.60, k); L.sunDir[2] = mix(-0.8, 0.69, k); L.sunDir[1] = v('sunY'); /* the morning comes up behind the Queen */ L.fog = w('fog'); L.fogSun = v('fogSun'); L.exp = v('exp'); L.shade = w('shade'); L.grade.sat = v('sat'); L.grade.con = v('con'); if (G.planet && G.planet.id === 'verdant' && POST.comp) applyLook(G.planet);
}
function stormBolt(k = 1) { if (STORM.seq) return; STORM.seq = { t: 0, k }; const far = (1 - k) * 2.4 + 0.25; if (!green11('thunder', 0.35 + 0.6 * k, rand(-0.6, 0.6), far * 330)) gfS(() => { hiss(0.5 + k * 0.4, 0.34 * k, 'lowpass', 2600, 300, far, rand(-0.6, 0.6), 0.7); hiss(4.2, 0.30 + 0.2 * k, 'lowpass', 220, 48, far + 0.08, rand(-0.4, 0.4), 0.9); hiss(3.0, 0.16, 'lowpass', 120, 40, far + 1.4, rand(-0.5, 0.5), 1.1); }); }
const FLASHES_KEY = 'starfall_flashes', FLASHES = { on: localStorage.getItem(FLASHES_KEY) !== '0' }; // pause menu: soft / off
const STORM_FLASH = [[0, 0], [0.09, 1], [0.24, 0.72], [0.9, 0]]; // one soft flash that swells and fades; never two within a second, nothing that flickers
function stepStorm(dt) {
  const day = GREEN.rich || 0; STORM.t += dt; stormLight(day); if (day > 0.4 || G.cine && !STORM.seq) { STORM.next = Math.max(STORM.next, 4); } else if ((STORM.next -= dt) < 0) { STORM.next = rand(20, 40); stormBolt(rand(0.15, 0.8)); }
  if (STORM.seq) { const q = STORM.seq; q.t += dt; let v = 0; for (let i = 1; i < STORM_FLASH.length; i++) if (q.t < STORM_FLASH[i][0]) { const [a, b] = [STORM_FLASH[i - 1], STORM_FLASH[i]]; v = mix(a[1], b[1], (q.t - a[0]) / (b[0] - a[0])); break; } STORM.bolt = FLASHES.on ? v * (0.3 + 0.55 * q.k) : 0; if (q.t > 1.1) { STORM.seq = null; STORM.bolt = 0; } }
}
function viewStorm(dt) {
  lookFx.bolt = STORM.bolt; R.lightning = STORM.bolt * 2.6; const B = STORM.beams, day = GREEN.rich || 0; { const l = gfxLevel(); for (const q of STORM.trees || []) { q.t.count = q.c.count = q.near + Math.round((q.all - q.near) * (l.far < 0.7 ? 0.35 : l.far < 0.9 ? 0.7 : 1)); q.t.castShadow = l.far > 0.7; } } if (B) { B.visible = !GREEN.wings; const u = B.material.uniforms; u.time.value = STORM.t; u.k.value = (0.30 - 0.14 * day) * (1 - 0.85 * nightAmount()); u.col.value.set(LOOKS.verdant.day.sun); u.k.value *= 1 + 2 * STORM.bolt; }
}

// ---------- The giants ----------
// One trunk: a tower of folded wood with roots like walls. Radius 1 at the height of a head, 14 high; the roots reach out to about 2.6.
function giantTrunk(seed) {
  const N = 44, H = 20, rnd = seededRandom(seed), folds = Array.from({ length: 8 }, (_, i) => ({ a: i / 8 * TAU + rnd() * 0.5, w: 0.10 + rnd() * 0.09, l: 0.55 + rnd() * 1.0 })), pos = [], idx = [], col = [], uv = [], twist = 0.6 + rnd() * 0.8, moss = rnd() * TAU, wood = [1, 0.96, 0.9], green = [0.42, 0.62, 0.30];
  for (let j = 0; j <= H; j++) { const v = j / H, y = 16 * Math.pow(v, 1.9), foot = Math.exp(-y * 1.25), up = mix(1, 0.7, smooth01(v)) + Math.max(0, v - 0.86) * 2.4;
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, b = a + y * 0.05 * twist; let f = 0; for (const q of folds) { const d = angleDiff(b, q.a) / (q.w * (1 + 0.5 * v)); f = Math.max(f, Math.exp(-d * d) * q.l); } const r = up * (1 + 0.07 * Math.sin(b * 7 + seed + y * 0.6) + 0.035 * Math.sin(b * 17 + y * 1.3)) + f * (0.13 * (1 - 0.6 * v) + 1.75 * foot), s = 0.30 + 0.70 * clamp((r / up - 0.92) / 0.32, 0, 1), m = clamp((Math.cos(a - moss) * 0.6 + Math.sin(b * 5 + y * 1.9) * 0.35 + foot * 1.1 - 0.12) * 1.6, 0, 0.85); pos.push(Math.cos(a) * r, y - 0.35, Math.sin(a) * r); for (let c = 0; c < 3; c++) col.push(s * mix(wood[c], green[c], m)); uv.push(i / N * 7, y * 0.62); } }
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  { const P = [], C = [], a0 = rnd() * TAU, base = pos.length / 3; for (let i = 0; i < 4; i++) woodShelf(P, C, 1.3 + i * 0.85 + rnd() * 0.4, a0 + i * 0.42 + rnd() * 0.3, 0.98, 0.52 - i * 0.06 + rnd() * 0.12, 0.09, seed + i * 3, [[0.72, 0.72, 0.70], [1.25, 1.28, 1.25], [1.75, 1.78, 1.70]]); for (let i = 0; i < P.length / 3; i++) { uv.push(P[i * 3] * 0.6, P[i * 3 + 2] * 0.6); idx.push(base + i); } for (const v of P) pos.push(v); for (const v of C) col.push(v); } // shelves of fungus, as wide as a table
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return track(g);
}
// Its crown, seen from far below: dark clouds of leaves with ragged lower edges, and a few ropes of root hanging out of them.
function giantCrown(seed) {
  const rnd = seededRandom(seed), list = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd(), r = i ? 2.2 + rnd() * 3.4 : 0; list.push(placed(sculpt(new THREE.IcosahedronGeometry(1, 2), 0.26, 2.2, seed + i), Math.cos(a) * r, 15.2 + rnd() * 2.6 - r * 0.22, Math.sin(a) * r, 0, rnd() * 6, 0, 2.3 + rnd(), 0.75 + rnd() * 0.5, 2.0 + rnd())); }
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = 1.3 + rnd() * 3.6, l = 3 + rnd() * 7; list.push(placed(new THREE.CylinderGeometry(0.035, 0.02, l, 4), Math.cos(a) * r, 15 - l / 2, Math.sin(a) * r)); } return track(mergeAll(list));
}
// Where they stand: beside the ways and clearings, never in them. The land itself says where nobody can walk.
function giantSpots() {
  const rnd = seededRandom(911), out = [], H = greenSpot('heart'), S = greenSpot('queen'), qa = Math.atan2(S.z - H.z, S.x - H.x), sky = (x, z) => Math.hypot(x - H.x, z - H.z) > 9 && Math.abs(angleTo(qa, Math.atan2(z - H.z, x - H.x))) < 0.42, ok = (x, z, r, gap) => !sky(x, z) && // behind the Queen the sky is open
     out.every(o => Math.hypot(o.x - x, o.z - z) > gap + r + o.r) && landD(x, z) > r * 1.55 + 0.4 && Math.hypot(x - shipPos().x / PX, z - shipPos().y / PX) > 17;
  for (let i = 0; i < 2600 && out.length < 34; i++) { const x = 4 + rnd() * 132, z = 4 + rnd() * 132, d = landD(x, z), r = 1.5 + rnd() * rnd() * 2.6; if (d > r * 2.4 + 5.5 || !ok(x, z, r, 5.5)) continue; out.push({ x, z, r, a: rnd() * TAU, h: 0.85 + rnd() * 0.45, k: out.length % 3 }); }
  for (let i = 0; i < 900 && out.length < 56; i++) { const a = rnd() * TAU, d = 78 + rnd() * 34, x = 70 + Math.cos(a) * d, z = 70 + Math.sin(a) * d, r = 3.2 + rnd() * 2.6; if (!sky(x, z) && out.every(o => Math.hypot(o.x - x, o.z - z) > 11 + r)) out.push({ x, z, r, a: rnd() * TAU, h: 0.9 + rnd() * 0.5, k: out.length % 3, far: 1 }); } return out;
}
function stormBuild() {
  STORM.world = R.world; STORM.k = -1; STORM.trees = []; stormLight(GREEN.rich || 0); const spots = STORM.giants = giantSpots(), wood = track(mat('#77695a', { tex: 'bark', rough: 0.94 }).clone()), leaf = track(new THREE.MeshStandardMaterial({ color: '#1f3020', roughness: 0.95 })), col = new THREE.Color(); wood.vertexColors = true; wood.normalScale.set(1.6, 1.6); patchOccluder(wood, true);
  for (let k = 0; k < 3; k++) { const L = spots.filter(s => s.k === k); if (!L.length) continue; const t = new THREE.InstancedMesh(giantTrunk(31 + k * 7), wood, L.length), c = new THREE.InstancedMesh(giantCrown(71 + k * 5), leaf, L.length); L.forEach((s, i) => { dummy.position.set(s.x, terrainY(s.x, s.z) - hillAt(s.x, s.z) - 0.4, s.z); dummy.rotation.set(0, s.a, 0); dummy.scale.set(s.r, s.r * s.h, s.r); dummy.updateMatrix(); t.setMatrixAt(i, dummy.matrix); c.setMatrixAt(i, dummy.matrix); t.setColorAt(i, col.setScalar(0.8 + (i % 5) * 0.08)); }); for (const m of [t, c]) { m.frustumCulled = false; m.receiveShadow = true; R.world.add(m); } t.castShadow = true; STORM.trees.push({ t, c, all: L.length, near: L.filter(s => !s.far).length }); }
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
