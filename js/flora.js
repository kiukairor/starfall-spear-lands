// Small plants and fruit that look like what they are from half a metre away: flowers with petals, mushrooms with gills, cattails, apples.
// They replace the balls on sticks of js/models.js. Same places, same footprints, no more draw calls than before. Load after js/kits.js.
const FLORA = { v: null };
function floraMesh(tris, cols) { // corners in threes (counted against the clock), one colour each
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tris.length / 3 * 2), 2)); if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); return g;
}
const floraCol = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// A leaf or petal: a strip that starts narrow, swells and ends in a point; it leaves the origin in direction a, rises and bends over. fat = where it is widest.
function floraBlade(P, C, o, a, len, wide, up, bend, c0, c1, seg = 3, fat = 0.5, cup = 0.25) {
  const ca = Math.cos(a), sa = Math.sin(a), row = t => { const r = Math.cos(up - bend * t * 0.5) * len * t, y = Math.sin(up - bend * t * 0.5) * len * t, w = wide * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * 0.94 + 0.06, 0, 1), Math.log(0.5) / Math.log(fat))), 0.8) * (t > 0.999 ? 0 : 1); return [-1, 0, 1].map(s => [o[0] + ca * r - sa * s * w, o[1] + y + Math.abs(s) * w * cup, o[2] + sa * r + ca * s * w]); };
  for (let i = 0; i < seg; i++) { const A = row(i / seg), B = row((i + 1) / seg), u = i / seg, v = (i + 1) / seg, k = (t, s) => c0.map((e, j) => (e + (c1[j] - e) * t) * (s ? 1 : 0.86)); for (const [p, q] of [[0, 1], [1, 2]]) { P.push(...A[p], ...A[q], ...B[p]); C.push(...k(u, p !== 1), ...k(u, q !== 1), ...k(v, p !== 1)); if (i < seg - 1) { P.push(...A[q], ...B[q], ...B[p]); C.push(...k(u, q !== 1), ...k(v, q !== 1), ...k(v, p !== 1)); } } }
}
function floraStem(P, C, a, b, r, c0, c1) { for (let i = 0; i < 3; i++) { const q = i / 3 * TAU, s = (i + 1) / 3 * TAU, at = (p, t) => [p[0] + Math.cos(t) * r, p[1], p[2] + Math.sin(t) * r]; P.push(...at(a, q), ...at(b, q), ...at(a, s), ...at(a, s), ...at(b, q), ...at(b, s)); C.push(...c0, ...c1, ...c0, ...c0, ...c1, ...c1); } }
// Light on thin things comes from above and through them: normals lean up.
function floraLight(g, up = 0.6) { g.computeVertexNormals(); const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.y += up; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
function floraTurn(points, col, seg, warp) { // turned on a lathe; col(t, a) and warp(x, y, z, t, a) by hand
  const g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), seg), p = g.attributes.position, c = new Float32Array(p.count * 3), n = points.length; for (let i = 0; i < p.count; i++) { const t = (i % n) / (n - 1), a = Math.floor(i / n) / seg * TAU; if (warp) p.setXYZ(i, ...warp(p.getX(i), p.getY(i), p.getZ(i), t, a)); c.set(col(t, a), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < n; j++) { const a = j, b = seg * n + j, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g.toNonIndexed();
}
const floraPart = (geometry, o = {}) => ({ geometry, material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.75, metalness: 0, side: o.side || THREE.FrontSide, envMapIntensity: o.env ?? 0.6 }), inst: !!o.inst, shade: 'ground' });
const floraMove = (g, x, y, z, s, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)));
const floraJoin = L => THREE.BufferGeometryUtils.mergeBufferGeometries(L);

// A tuft of three to four blossoms at different heights, one of them still half closed, over narrow leaves.
function floraFlower() {
  const P = [], C = [], Q = [], D = [], g0 = floraCol('#4d6a34'), g1 = floraCol('#7d9a4c'), y0 = floraCol('#c98f2c'), y1 = floraCol('#e8c25a'), w0 = [0.72, 0.72, 0.72], w1 = [1.05, 1.05, 1.05], R = seededRandom(91);
  for (const [x, z, h, s, n, shut] of [[0, 0, 0.34, 1, 9, 0], [0.13, 0.07, 0.25, 0.82, 8, 0.15], [-0.10, 0.10, 0.29, 0.75, 9, 0.05], [0.02, -0.13, 0.19, 0.6, 6, 0.95]]) {
    const top = [x * 1.35, h, z * 1.35]; floraStem(P, C, [x * 0.55, 0, z * 0.55], top, 0.0055, g0, g1); const r0 = R() * 6;
    for (let i = 0; i < n; i++) floraBlade(Q, D, top, r0 + (i + (R() - 0.5) * 0.35) / n * TAU, 0.085 * s * (0.9 + R() * 0.2), 0.021 * s * 9 / n, 0.32 + shut * 0.95 + R() * 0.12, 0.55 - shut * 0.4, w0, w1, 2, 0.62);
    if (!shut || shut < 0.5) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, r = 0.024 * s; P.push(top[0] + Math.cos(a) * r, top[1] + 0.006, top[2] + Math.sin(a) * r, top[0], top[1] + 0.022 * s, top[2], top[0] + Math.cos(b) * r, top[1] + 0.006, top[2] + Math.sin(b) * r); C.push(...y0, ...y1, ...y0); }
  }
  for (let i = 0; i < 7; i++) floraBlade(P, C, [(R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08], i * 2.4 + R(), 0.16 + R() * 0.12, 0.012, 1.15, 1.0, g0, g1, 3, 0.35);
  return [floraPart(floraLight(floraMesh(P, C)), { side: THREE.DoubleSide }), floraPart(floraLight(floraMesh(Q, D), 0.9), { side: THREE.DoubleSide, inst: true, rough: 0.6 })];
}
// One mushroom, foot at 0, about one unit high: a swollen foot, a ring of skin, a cap with a thin edge, gills below it.
function floraShroom(cap, foot, seed, seg = 14, flat = 0.5, warts = 0, bite = 0) { // bite: how much of the rim something has eaten
  const R = seededRandom(seed), c = floraCol(cap), f = floraCol(foot), d = c.map(e => e * 0.55), gill = floraCol('#cdbb9c'), dark = floraCol('#6d5c46'), lean = (x, y, z, t, a) => [x + 0.10 * y * y, y, z];
  const L = [floraTurn([[0.001, 0], [0.13, 0.0], [0.115, 0.12], [0.075, 0.32], [0.068, 0.60], [0.13, 0.57], [0.072, 0.66], [0.085, 0.80]], (t, a) => f.map(e => e * (t < 0.2 ? 0.55 + t * 2 : 0.92 + 0.1 * Math.sin(a * 5))), seg > 13 ? 11 : 5, lean)];
  const h = 0.40 * (1 - flat * 0.4), edge = a => 1 + 0.05 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 7 + seed * 2) - bite * Math.exp(-Math.pow((((a - seed) % TAU + TAU * 1.5) % TAU - Math.PI) / 0.45, 2)), hat = (x, y, z, t, a) => { const e = 1 + (edge(a) - 1) * hyp(x, z) / 0.5, q = lean(x * e, y - 0.05 * hyp(x, z) * Math.sin(a * 3 + seed), z * e, t, a); return q; };
  L.push(floraTurn([[0.44, 0.735], [0.495, 0.75], [0.50, 0.775], [0.455, 0.78 + h * 0.36], [0.35, 0.78 + h * 0.66], [0.2, 0.78 + h * 0.90], [0.001, 0.78 + h]], (t, a) => c.map((e, i) => mix(mix(f[i] * 0.9, e, clamp(t * 5, 0, 1)), d[i], 0.75 * Math.pow(t, 2.2)) * (0.9 + 0.12 * Math.sin(a * 11 + t * 9))), seg, hat));
  L.push(floraTurn([[0.07, 0.80], [0.26, 0.755], [0.44, 0.735]], (t, a) => gill.map((e, i) => mix(dark[i], e, 0.35 + 0.5 * t) * (Math.round(a / TAU * seg * (seg > 13 ? 2 : 1)) % 2 ? 0.8 : 1)), seg * (seg > 13 ? 2 : 1), hat).applyMatrix4(new THREE.Matrix4()));
  for (let i = 0; i < warts; i++) { const a = i * 2.4 + R(), r = 0.42 * Math.sqrt((i + 0.4) / warts), y = 0.78 + h * Math.sqrt(1 - Math.pow(r / 0.5, 2)) * 0.97, s = 0.03 + R() * 0.022, w = floraTurn([[0.001, 0.4], [0.7, 0.2], [1, -0.2]], () => floraCol('#d9cfb8'), 5); L.push(floraMove(w, Math.cos(a) * r + 0.10 * y * y, y, Math.sin(a) * r, s, Math.sin(a) * r * 1.6, 0, -Math.cos(a) * r * 1.6)); }
  return floraJoin(L);
}
const hyp = Math.hypot;
function floraCattails() {
  const P = [], C = [], L = [], a0 = floraCol('#59622f'), a1 = floraCol('#99924e'), R = seededRandom(17);
  for (let i = 0; i < 13; i++) floraBlade(P, C, [(R() - 0.5) * 0.36, -0.05, (R() - 0.5) * 0.36], i * 2.4 + R(), 0.9 + R() * 0.5, 0.016, 1.42 - R() * 0.12, 0.5 + R() * 0.7, a0, a1, 4, 0.25, 0.4);
  for (let i = 0; i < 4; i++) { const x = Math.cos(i * 1.7) * 0.13, z = Math.sin(i * 1.7) * 0.13, h = 1.05 + R() * 0.3, t = [x * 1.4, h + 0.16, z * 1.4]; floraStem(P, C, [x, 0, z], t, 0.007, a0, a1); L.push(floraMove(floraTurn([[0.001, 0], [0.7, 0.06], [1, 0.2], [1, 1.5], [0.7, 1.72], [0.001, 1.8]], q => floraCol('#5b3c22').map(e => e * (0.8 + 0.35 * q)), 7), t[0] * 0.98, h - 0.10, t[2] * 0.98, 0.036, 0, i, 0)); }
  const g = floraLight(floraMesh(P, C), 0.5); return [floraPart(floraJoin([g, ...L]), { side: THREE.DoubleSide })];
}
// An apple: shoulders, a hollow with its stalk, five soft corners below. Unit: radius 1.
function floraApple(red = '#a3261c', green = '#b9a03c') {
  const r = floraCol(red), g = floraCol(green), body = floraTurn([[0.001, -0.74], [0.22, -0.84], [0.55, -0.72], [0.86, -0.32], [1.0, 0.16], [0.9, 0.58], [0.58, 0.82], [0.28, 0.80], [0.001, 0.58]], (t, a) => { const s = clamp(0.35 + 0.55 * Math.sin(a + 0.6) + 0.25 * Math.sin(a * 9) + (t < 0.15 || t > 0.86 ? -0.7 : 0.15), 0, 1); return r.map((e, i) => mix(g[i], e, s)); }, 12, (x, y, z, t, a) => { const k = 1 + 0.045 * Math.cos(a * 5) * (1 - t); return [x * k, y, z * k]; });
  const P = [], C = [], b = floraCol('#4a3524'); floraStem(P, C, [0, 0.55, 0], [0.16, 1.18, 0.04], 0.06, b, b); floraBlade(P, C, [0.08, 0.92, 0.02], 0.6, 0.85, 0.22, 0.45, 0.9, floraCol('#4e6a2c'), floraCol('#7f9a44'), 3); return floraJoin([body, floraLight(floraMesh(P, C), 0.3)]);
}
function plantFlora() {
  if (FLORA.v === DECOR_DEFS || !DECOR_DEFS) return; FLORA.v = DECOR_DEFS; const D = DECOR_DEFS;
  D.flower.parts = floraFlower();
  D.reeds.parts = floraCattails();
  D.mushroom_small.parts = [floraPart(floraJoin([floraMove(floraShroom('#5e2a20', '#a3967c', 3, 12, 0.4, 4, 0.5), 0, -0.02, 0, 0.36), floraMove(floraShroom('#6b3a28', '#a3967c', 5, 10, 0.1, 0, 0.35), 0.17, -0.02, 0.07, 0.24, 0, 2, 0.12), floraMove(floraShroom('#54291f', '#968a70', 9, 7, 0, 0), -0.09, -0.02, 0.15, 0.17, 0.15, 4, 0)]), { rough: 1, env: 0.2 })];
  // The giants of Verdant: brown-violet caps on pale trunks, moist, with gills one can stand under. Their few points of light stay.
  const lit = D.mushroom_giant.parts.filter(p => p.material.isMeshBasicMaterial); D.mushroom_giant.parts = [floraPart(floraJoin([floraMove(floraShroom('#6d4a72', '#c9bda6', 21, 30, 0.55, 16), 0, -0.06, 0, 2.55), floraMove(floraShroom('#74506f', '#c2b59d', 23, 14, 0.2, 6), 0.52, -0.05, 0.34, 0.8, 0, 1, 0.1)]), { rough: 0.5 }), ...lit];
}
