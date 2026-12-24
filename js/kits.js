// What people use on each world is as old as that world: barriers, chests, jars, lamps and the shed where the kart is kept.
// The simulation knows one kind of each ("barrier", "hex_crate", ...) with one footprint; kitKind() says what it looks like here.
// Haven keeps the plain modern things. At the last camp on Pyra stands something from every age: everybody came.

const KIT_WORLDS = ['verdant', 'kesh', 'nocturne', 'glacius'], KIT_KINDS = new Set(['barrier', 'hex_crate', 'crate', 'barrel', 'neon_lamp', 'antenna']), KIT_OWN = { glacius: ['pillar', 'ice_crystal'], pyra: ['pillar'] };
function kitKind(kind, x = 0, y = 0) {
  let w = G.planet && G.planet.id;
  if (!KIT_KINDS.has(kind)) return KIT_OWN[w] && KIT_OWN[w].includes(kind) ? kitDef(kind, w) : kind;
  const n = Math.abs(Math.round(x * 7.3 + y * 3.1));
  if (w === 'pyra') { if (kind === 'barrier') return kitDef('barrier', 'pyra'); if (kind === 'antenna') return kitDef(kind, 'kesh'); w = [...KIT_WORLDS, 'haven'][n % 5]; }
  return KIT_WORLDS.includes(w) ? kitDef(kind, w) : kind;
}
function kitDef(kind, w) {
  const name = `${kind}_${w}`, base = DECOR_DEFS[kind];
  if (DECOR_DEFS[name]) return name;
  const draw = KITS[w][kind] || (kind === 'crate' && KITS[w].hex_crate); if (!draw) return kind;
  const parts = []; draw(kitPen(parts, w), kind === 'crate');
  DECOR_DEFS[name] = { collide: base.collide, tall: !!base.tall && kind !== 'neon_lamp', parts: fewerParts(parts) };
  return name;
}
// p(scan, colour, geometry, place): a part with a photographed surface; p.lit: one that shines.
function kitPen(parts, w = G.planet && G.planet.id) {
  const M = { wood: ['bark', 0.7, 0.9, 0], stone: ['stone', 1.4, 0.92, 0], clay: ['plaster', 0.9, 0.85, 0], brass: ['paint', 1.2, 0.36, 0.85], iron: ['paint', 0.9, 0.6, 0.6], enamel: ['paint', 1.4, 0.4, 0.05], cloth: ['weave', 1, 0.95, 0] };
  const p = (s, c, g, o = {}) => { c = kitWorn(w, c); /* js/mood.js */ const [k, size, roughness, metalness] = M[s], q = decorPart(g, c, o); q.material = scanMaterial(c, k, size, { vertexColors: true, roughness, metalness, side: o.side || THREE.FrontSide }); if (!q.geometry.attributes.color) q.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.geometry.attributes.position.count * 3).fill(1), 3)); parts.push(q); };
  p.push = q => parts.push(q); p.lit = (c, g, o = {}) => parts.push(decorPart(g, c, { ...o, basic: true }));
  return p;
}
const kBox = (w, h, d) => new THREE.BoxGeometry(w, h, d), kCyl = (a, b, h, s = 9) => new THREE.CylinderGeometry(a, b, h, s), kRing = (r, t, s = 20) => new THREE.TorusGeometry(r, t, 5, s), kTurn = (pts, s = 14) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), s);
const kWicker = (r0, r1, h, rows = 9) => kTurn([[0.01, 0.01], [r0, 0], ...Array.from({ length: rows * 3 }, (_, i) => { const t = i / (rows * 3 - 1), r = mix(r0, r1, Math.sin(t * 1.9) / Math.sin(1.9)); return [r + (i % 3 === 1 ? 0.022 : 0), t * h]; }), [r1 - 0.05, h], [0.02, h + 0.06]], 18);

const KITS = {
  verdant: { // logs, vines and baskets
    barrier(p) {
      for (let i = 0; i < 8; i++) { const x = -0.84 + i * 0.24, h = 0.94 + (i * 37 % 11) * 0.028, r = 0.112 + (i % 3) * 0.008, t = ((i * 53 % 9) - 4) * 0.012; p('wood', i % 2 ? '#8a6c4c' : '#7a5e42', kCyl(r * 0.94, r, h, 9), { x, y: h / 2, rz: t }); p('wood', '#c9a878', new THREE.ConeGeometry(r * 0.94, 0.2, 9), { x: x - t * h * 0.5, y: h + 0.1, rz: t }); }
      for (const [y, z] of [[0.3, 0.14], [0.72, -0.14]]) { p('wood', '#8f7350', kCyl(0.045, 0.05, 1.84, 7), { y, z, rz: Math.PI / 2 }); for (const x of [-0.6, -0.12, 0.36, 0.78]) p('cloth', '#5d7a38', kRing(0.075, 0.018, 10), { x, y, z, ry: Math.PI / 2 }); }
    },
    hex_crate(p, one) {
      p('wood', '#a98a58', kWicker(0.34, 0.42, 0.56), {}); for (const y of [0.16, 0.44]) p('wood', '#5c472e', kRing(y < 0.3 ? 0.4 : 0.435, 0.02, 24), { y, rx: Math.PI / 2 });
      if (one) return; p('wood', '#b89a68', kWicker(0.22, 0.29, 0.38, 7), { x: 0.55, z: 0.28 }); p('wood', '#94784c', kWicker(0.24, 0.27, 0.3, 6), { x: 0.05, y: 0.6, ry: 1 });
      for (let i = 0; i < 6; i++) p('cloth', i % 2 ? '#c24a2c' : '#d99a2e', new THREE.SphereGeometry(0.075, 9, 7), { x: 0.55 + Math.cos(i) * 0.12, y: 0.42 + (i === 5 ? 0.09 : 0), z: 0.28 + Math.sin(i) * 0.12 });
    },
    barrel(p) { p('wood', '#6f5638', kCyl(0.29, 0.31, 0.78, 12), { y: 0.39 }); p('cloth', '#d8c39a', kCyl(0.3, 0.3, 0.03, 16), { y: 0.795 }); for (const y of [0.14, 0.72]) p('cloth', '#5d7a38', kRing(0.31, 0.022, 18), { y, rx: Math.PI / 2 }); },
    neon_lamp(p) {
      p('wood', '#7a5e42', kCyl(0.045, 0.075, 2.3, 8), { y: 1.13, rz: 0.03 }); p('wood', '#7a5e42', kCyl(0.03, 0.045, 0.62, 7), { x: 0.2, y: 2.36, rz: -1.15 }); p('cloth', '#5d7a38', kRing(0.07, 0.018, 10), { x: -0.03, y: 2.18, rx: Math.PI / 2 });
      p('cloth', '#3d5a26', kCyl(0.008, 0.008, 0.2, 5), { x: 0.46, y: 2.36 }); p.lit('#ffcf86', new THREE.SphereGeometry(0.13, 12, 10), { x: 0.46, y: 2.13, sy: 1.15 }); for (let i = 0; i < 5; i++) p('wood', '#8f7350', kRing(0.142, 0.009, 16), { x: 0.46, y: 2.13, ry: i * Math.PI / 5, sy: 1.15 }); p('wood', '#5c472e', new THREE.ConeGeometry(0.12, 0.09, 9), { x: 0.46, y: 2.3 });
    },
  },
  kesh: { // sun-dried brick, bronze, cedar and clay
    barrier(p) {
      const wall = sculpt(new THREE.BoxGeometry(1.84, 0.78, 0.36, 9, 4, 2), 0.05, 3, 21); p('stone', '#c79a68', wall, { y: 0.38 }); for (const x of [-0.92, 0.92]) p('stone', '#b98a5a', sculpt(new THREE.CylinderGeometry(0.17, 0.25, 1.02, 7, 4), 0.05, 3, 22 + x), { x, y: 0.5 });
      p('wood', '#c2a25e', kCyl(0.085, 0.085, 1.7, 8), { y: 0.83, rz: Math.PI / 2 }); for (const x of [-0.6, 0, 0.6]) p('cloth', '#8a4a2a', kRing(0.09, 0.02, 12), { x, y: 0.83, ry: Math.PI / 2 });
    },
    hex_crate(p, one) {
      p('wood', '#8a5230', kBox(0.92, 0.46, 0.58), { y: 0.29 }); p('wood', '#9a5e38', kBox(0.98, 0.1, 0.64), { y: 0.57 }); for (const x of [-0.4, 0.4]) { p('brass', '#b07a3a', kBox(0.075, 0.6, 0.655), { x, y: 0.32 }); for (const z of [-0.22, 0.22]) p('wood', '#6a3c22', kBox(0.1, 0.08, 0.1), { x, y: 0.04, z }); } p('brass', '#c8924a', kCyl(0.09, 0.09, 0.02, 14), { y: 0.44, z: 0.3, rx: Math.PI / 2 });
      if (one) return; KITS.kesh.jar(p, 0.72, 0, 0.18, 1); KITS.kesh.jar(p, -0.12, 0.62, 0, 0.52);
    },
    jar(p, x = 0, y = 0, z = 0, s = 1) {
      p('clay', '#b5673c', kTurn([[0.01, 0], [0.13, 0], [0.24, 0.16], [0.29, 0.36], [0.24, 0.54], [0.12, 0.66], [0.1, 0.72], [0.145, 0.78], [0.13, 0.79], [0.08, 0.72], [0.01, 0.6]], 16), { x, y, z, sx: s, sy: s, sz: s }); p('clay', '#4a2c22', kTurn([[0.272, 0.27], [0.297, 0.36], [0.272, 0.46]], 16), { x, y: y + 0.004 * s, z, sx: s * 1.01, sy: s, sz: s * 1.01 });
      for (const g of [-1, 1]) p('clay', '#a85c34', new THREE.TorusGeometry(0.085, 0.02, 5, 10, Math.PI * 1.2), { x: x + g * 0.17 * s, y: y + 0.6 * s, z, rz: g > 0 ? -1.9 : 1.9 + Math.PI * 0.8, sx: s, sy: s, sz: s });
    },
    barrel(p) { KITS.kesh.jar(p, 0, 0, 0, 1.05); },
    neon_lamp(p) {
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; p('brass', '#a8743a', kCyl(0.022, 0.03, 1.5, 7), { x: Math.cos(a) * 0.16, y: 0.72, z: Math.sin(a) * 0.16, rz: Math.cos(a) * 0.2, rx: -Math.sin(a) * 0.2 }); } p('brass', '#b8823e', kRing(0.17, 0.016, 18), { y: 0.62, rx: Math.PI / 2 });
      p('brass', '#b8823e', kTurn([[0.02, 0], [0.13, 0.02], [0.25, 0.13], [0.3, 0.24], [0.27, 0.24], [0.2, 0.14], [0.02, 0.1]], 18), { y: 1.42 }); p.lit('#ff9a3c', new THREE.ConeGeometry(0.17, 0.46, 7), { y: 1.8 }); p.lit('#ffe08a', new THREE.ConeGeometry(0.1, 0.32, 6), { y: 1.76, x: 0.03 }); p.lit('#ffb04a', new THREE.ConeGeometry(0.08, 0.26, 6), { y: 1.72, x: -0.12, rz: 0.2 });
    },
    antenna(p) { // a standard of the sun
      p('stone', '#c79a68', kCyl(0.34, 0.44, 0.3, 8), { y: 0.15 }); p('wood', '#7a4a2c', kCyl(0.045, 0.06, 4, 8), { y: 2.1 }); p('brass', '#d09a4a', kCyl(0.42, 0.42, 0.04, 28), { y: 4.35, rx: Math.PI / 2 }); p('brass', '#e6b86a', kCyl(0.2, 0.2, 0.07, 20), { y: 4.35, rx: Math.PI / 2 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p('brass', '#d09a4a', new THREE.ConeGeometry(0.06, 0.24, 4), { x: Math.cos(a) * 0.53, y: 4.35 + Math.sin(a) * 0.53, rz: a - Math.PI / 2 }); }
      for (const g of [-1, 1]) p('cloth', g < 0 ? '#a8442a' : '#e2c08a', new THREE.PlaneGeometry(0.17, 1.3, 1, 6), { x: g * 0.15, y: 3.1, rz: g * 0.05, side: THREE.DoubleSide, shade: 'none' });
    },
  },
  nocturne: { // cut stone, wrought iron, oak
    barrier(p) {
      for (const x of [-0.86, 0.86]) { p('stone', '#7c7680', kBox(0.32, 1.0, 0.34), { x, y: 0.5 }); p('stone', '#8d8790', kBox(0.4, 0.09, 0.42), { x, y: 1.03 }); p('stone', '#7c7680', new THREE.SphereGeometry(0.13, 12, 9), { x, y: 1.18 }); }
      p('stone', '#6c6670', kBox(1.5, 0.2, 0.26), { y: 0.1 }); for (const y of [0.34, 0.86]) p('iron', '#4a4c54', kBox(1.44, 0.04, 0.05), { y }); for (let i = 0; i < 8; i++) { const x = -0.62 + i * 0.177; p('iron', '#4a4c54', kCyl(0.017, 0.017, 0.84, 6), { x, y: 0.6 }); p('iron', '#4a4c54', new THREE.ConeGeometry(0.036, 0.13, 4), { x, y: 1.08 }); }
    },
    hex_crate(p, one) {
      const lid = () => { const c = new THREE.CylinderGeometry(0.3, 0.3, 0.92, 14, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); c.rotateX(-Math.PI / 2); return c; };
      p('wood', '#6a4c34', kBox(0.92, 0.4, 0.6), { y: 0.22 }); p('wood', '#74553a', lid(), { y: 0.42, sy: 0.62 }); for (const x of [-0.36, 0, 0.36]) { p('iron', '#50525a', kBox(0.06, 0.42, 0.63), { x, y: 0.22 }); const b = lid(); b.scale(0.065, 1.05, 1.05); p('iron', '#50525a', b, { x, y: 0.42, sy: 0.62 }); } p('brass', '#b08a4a', kBox(0.13, 0.15, 0.04), { y: 0.42, z: 0.32 });
      if (one) return; p('wood', '#5e4430', kBox(0.5, 0.3, 0.38), { x: 0.74, y: 0.15, z: 0.1, ry: 0.5 }); for (let i = 0; i < 3; i++) p('cloth', ['#6a2a34', '#2c4a5e', '#8a7440'][i], kBox(0.34 - i * 0.02, 0.065, 0.25), { x: 0.74, y: 0.335 + i * 0.066, z: 0.1, ry: 0.5 + i * 0.35 });
    },
    barrel(p) { p('wood', '#6e5036', kTurn([[0.01, 0], [0.25, 0], [0.3, 0.2], [0.315, 0.4], [0.3, 0.6], [0.25, 0.8], [0.22, 0.8], [0.21, 0.76], [0.01, 0.76]], 16), {}); for (const [y, r] of [[0.1, 0.285], [0.28, 0.317], [0.52, 0.317], [0.7, 0.285]]) p('iron', '#50525a', kCyl(r, r, 0.05, 16), { y }); },
    neon_lamp(p) {
      p('iron', '#474a52', kCyl(0.13, 0.17, 0.26, 8), { y: 0.13 }); p('iron', '#474a52', kCyl(0.035, 0.055, 2.2, 8), { y: 1.3 }); for (const y of [0.32, 1.1, 2.2]) p('iron', '#474a52', kRing(0.055, 0.02, 12), { y, rx: Math.PI / 2 }); p('iron', '#474a52', kBox(0.44, 0.03, 0.035), { x: 0.2, y: 2.42 }); p('iron', '#474a52', new THREE.TorusGeometry(0.17, 0.014, 5, 14, Math.PI * 1.3), { x: 0.16, y: 2.24, rz: -0.6 });
      p.lit('#ffc06a', kCyl(0.115, 0.08, 0.27, 6), { x: 0.4, y: 2.13 }); p('iron', '#474a52', new THREE.ConeGeometry(0.17, 0.14, 6), { x: 0.4, y: 2.34 }); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; p('iron', '#474a52', kCyl(0.009, 0.009, 0.28, 4), { x: 0.4 + Math.sin(a) * 0.105, y: 2.13, z: Math.cos(a) * 0.105 }); } p('iron', '#474a52', kCyl(0.09, 0.05, 0.05, 6), { x: 0.4, y: 1.97 });
    },
  },
  glacius: { // white enamel, brass and warm light: a rich, late age that liked beautiful things
    pillar(p) { // a public clock column, buried to the knee in snow
      p('enamel', '#e4e8ea', kTurn([[0.5, 0], [0.5, 0.16], [0.36, 0.3], [0.27, 0.42], [0.25, 1.4], [0.235, 2.5], [0.3, 2.66], [0.42, 2.74], [0.42, 2.84], [0.02, 2.86]], 20)); for (const [y, r] of [[0.44, 0.275], [1.5, 0.255], [2.5, 0.25]]) p('brass', '#c99a52', kRing(r, 0.022, 24), { y, rx: Math.PI / 2 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; p('brass', '#c99a52', kCyl(0.011, 0.011, 1.0, 5), { x: Math.cos(a) * 0.253, y: 0.96, z: Math.sin(a) * 0.253 }); }
      p('brass', '#d8aa60', kTurn([[0.3, 0], [0.34, 0.08], [0.1, 0.3], [0.05, 0.5], [0.07, 0.56], [0.01, 0.66]], 16), { y: 2.84 }); p.lit('#ffdfae', kCyl(0.243, 0.243, 0.1, 20), { y: 2.0 }); p('enamel', '#f6f9fc', lumpy(0.46, 0.22, 77, 3), { y: 2.9, sy: 0.32 }); p('enamel', '#f4f8fc', lumpy(0.8, 0.25, 78, 3), { x: 0.16, y: 0.02, z: 0.1, sy: 0.34 });
    },
    ice_crystal(p) { // six-sided ice, dark at the root and white at the tip, with a flaw or two inside
      const rnd = seededRandom(12), all = []; for (let i = 0; i < 8; i++) { const a = i * 2.4 + rnd(), d = i ? 0.24 + rnd() * 0.3 : 0, h = i ? 0.9 + rnd() * 1.5 : 3.0, r = (i ? 0.13 : 0.3) + rnd() * 0.09, g = new THREE.CylinderGeometry(r * 0.72, r, h, 6, 5), q = g.attributes.position; for (let k = 0; k < q.count; k++) if (q.getY(k) > h * 0.49) { const c = Math.hypot(q.getX(k), q.getZ(k)) < 0.01; q.setY(k, h * 0.5 + (c ? r * 1.6 : q.getX(k) * 0.6)); if (!c) { q.setX(k, q.getX(k) * 0.98); } } all.push(placed(g, Math.cos(a) * d, h * 0.45, Math.sin(a) * d, Math.sin(a) * 0.42 * (i ? 1 : 0.1), 0, -Math.cos(a) * 0.42 * (i ? 1 : 0.1))); }
      const g = mergeAll(all.map(q => q.index ? q.toNonIndexed() : q)), q = g.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color(), lo = new THREE.Color('#0f2236'), hi = new THREE.Color('#5f83a6'); g.computeVertexNormals(); for (let k = 0; k < q.count; k++) { const t = clamp(q.getY(k) / 2.6, 0, 1), f = 0.5 + 0.5 * Math.sin(q.getY(k) * 7 + Math.floor(k / 6) * 1.7); c.copy(lo).lerp(hi, clamp(t * 1.05 + f * 0.22, 0, 1)); col.set([c.r, c.g, c.b], k * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = decorPart(g, '#ffffff', { opacity: 0.93, rough: 0.12 }); m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.material = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.93, roughness: 0.14, metalness: 0, envMapIntensity: 1.5, emissive: '#16405e', emissiveIntensity: 0.16 }); p.push(m);
    },
    barrier(p) {
      p('enamel', '#e9ecec', kBox(1.86, 0.16, 0.36), { y: 0.08 }); for (const x of [-0.88, 0.88]) { p('brass', '#c99a52', kCyl(0.055, 0.065, 1.0, 12), { x, y: 0.55 }); p('brass', '#d8aa60', new THREE.SphereGeometry(0.085, 12, 9), { x, y: 1.08 }); } p('brass', '#c99a52', kCyl(0.028, 0.028, 1.72, 8), { y: 0.95, rz: Math.PI / 2 });
      p('enamel', '#7fa9bd', kBox(1.62, 0.62, 0.05), { y: 0.56 }); for (const g of [-1, 1]) for (let i = 0; i < 3; i++) p('brass', '#c99a52', new THREE.TorusGeometry(0.62 - i * 0.17, 0.011, 4, 18, Math.PI), { y: 0.26, z: g * 0.032 }); p('enamel', '#f4f7fa', lumpy(0.2, 0.3, 31), { x: -0.55, y: 0.12, z: 0.24, sx: 1.8, sy: 0.4 });
    },
    hex_crate(p, one) {
      const box1 = (x, y, z, s, ry) => { const at = o => { const c = Math.cos(ry), q = Math.sin(ry), a = (o.x || 0) * s, b = (o.z || 0) * s; return { ...o, x: x + a * c + b * q, y: y + o.y * s, z: z - a * q + b * c, ry, sx: s, sy: s, sz: s }; };
        p('enamel', '#eceeec', kBox(0.86, 0.52, 0.62), at({ y: 0.4 })); p('enamel', '#d9673c', kBox(0.88, 0.05, 0.64), at({ y: 0.5 })); for (const a of [-1, 1]) for (const b of [-1, 1]) p('brass', '#c99a52', kCyl(0.035, 0.035, 0.56, 8), at({ x: a * 0.43, y: 0.4, z: b * 0.31 })); p('brass', '#c99a52', kRing(0.09, 0.016, 14), at({ y: 0.4, z: 0.32 })); p.lit('#a8e6ff', kCyl(0.26, 0.2, 0.03, 16), at({ y: 0.115 })); };
      box1(0, 0, 0, 1, 0); if (!one) box1(0.08, 0.62, 0, 0.72, 0.5);
    },
    barrel(p) { p('enamel', '#e6e9ea', kCyl(0.28, 0.3, 0.74, 16), { y: 0.39 }); for (const y of [0.06, 0.74]) p('brass', '#c99a52', kCyl(0.31, 0.31, 0.06, 16), { y }); p('brass', '#c99a52', new THREE.SphereGeometry(0.28, 14, 6, 0, TAU, 0, 1.57), { y: 0.76, sy: 0.35 }); },
    neon_lamp(p) {
      p('enamel', '#e6e9ea', kCyl(0.13, 0.18, 0.2, 14), { y: 0.1 }); p('brass', '#c99a52', kCyl(0.03, 0.05, 2.1, 10), { y: 1.2 }); for (const y of [0.24, 1.9]) p('brass', '#d8aa60', new THREE.SphereGeometry(0.065, 10, 8), { y }); p.lit('#ffe2b4', new THREE.SphereGeometry(0.17, 16, 12), { y: 2.38 }); p('brass', '#c99a52', kCyl(0.09, 0.05, 0.08, 12), { y: 2.22 }); p('brass', '#c99a52', new THREE.ConeGeometry(0.05, 0.14, 8), { y: 2.6 }); p('brass', '#c99a52', kRing(0.182, 0.01, 22), { y: 2.38 }); p('brass', '#c99a52', kRing(0.182, 0.01, 22), { y: 2.38, ry: Math.PI / 2 });
    },
  },
  pyra: { // nobody had built anything yet: stones, set side by side
    pillar(p) { // basalt, grown in six-sided columns; the fire is still in it
      for (const [x, z, h, r, a] of [[0, 0, 3.9, 0.36, 0], [0.55, 0.2, 2.7, 0.31, 0.5], [-0.5, 0.3, 2.1, 0.33, 0.2], [0.12, -0.55, 3.1, 0.3, 0.9], [-0.42, -0.36, 1.3, 0.28, 0.4], [0.62, -0.42, 0.8, 0.27, 0.1]]) { p('stone', h > 2.9 ? '#4a3f3e' : '#574a47', new THREE.CylinderGeometry(r * 0.94, r, h, 6), { x, y: h / 2 - 0.1, z, ry: a, rz: x * 0.05, rx: -z * 0.05 }); p('stone', '#6a5a55', new THREE.CylinderGeometry(r * 0.8, r * 0.95, 0.07, 6), { x: x - h * x * 0.05, y: h - 0.08, z: z - h * z * 0.05, ry: a }); }
      p.lit('#ff6a2a', new THREE.BoxGeometry(0.05, 1.5, 0.05), { x: 0.3, y: 0.7, z: 0.33, rz: 0.06 }); p.lit('#ff8a3a', new THREE.BoxGeometry(0.04, 0.9, 0.04), { x: -0.24, y: 0.45, z: 0.42, rz: -0.08 });
    },
    barrier(p) { for (let i = 0; i < 6; i++) { const h = [0.72, 1.02, 0.86, 1.1, 0.8, 0.94][i], x = -0.8 + i * 0.32, r = 0.2 + (i % 2) * 0.015; p('clay', i % 2 ? '#5a504e' : '#4c4442', new THREE.CylinderGeometry(r * 0.96, r, h, 6), { x, y: h / 2 - 0.03, z: (i % 2) * 0.06, ry: i * 0.4, rz: ((i * 31 % 7) - 3) * 0.018 }); } },
  },
};

// ---------- The shed for the kart ----------
// Same ground as before (3.5 by 3.2 m, open to +Z), made once per world and merged into a few draws.
const makeShed = makeGarage, SHEDS = {
  verdant(p) {
    for (const x of [-1.5, 1.5]) for (const z of [-1.35, 1.3]) p('wood', '#7a5e42', kCyl(0.09, 0.12, z < 0 ? 2.15 : 2.35, 9), { x, y: 1.1, z, rz: x * 0.03 });
    for (const z of [-1.35, 1.3]) p('wood', '#8a6c4c', kCyl(0.07, 0.07, 3.5, 8), { y: z < 0 ? 2.12 : 2.32, z, rz: Math.PI / 2 }); p('wood', '#8a6c4c', kCyl(0.07, 0.07, 3.3, 8), { y: 2.95, rx: Math.PI / 2 }); for (const z of [-1.35, 1.3]) p('wood', '#7a5e42', kCyl(0.05, 0.05, 0.8, 7), { y: 2.6, z });
    for (const g of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4, w = new THREE.BoxGeometry(0.62, 0.09, 3.5, 2, 1, 22), a = w.attributes.position; for (let k = 0; k < a.count; k++) if (a.getX(k) * g > 0.2) a.setX(k, a.getX(k) + g * (Math.sin(k * 12.9) * 0.09)); w.computeVertexNormals(); p('wood', ['#85703f', '#967c48', '#746034'][(i + (g > 0 ? 1 : 0)) % 3], w, { x: g * (0.22 + t * 1.6), y: 2.98 - t * 0.78 + 0.03 * i, rz: -g * 0.5, shade: 'none' }); }
    for (let i = 0; i < 9; i++) p('wood', '#6f5638', kCyl(0.1, 0.1, 3.05, 8), { x: 0, y: 0.02, z: -1.35 + i * 0.335, rz: Math.PI / 2, sx: 0.7 }); for (let i = 0; i < 7; i++) p('wood', '#8f7350', kCyl(0.035, 0.035, 2.95, 6), { y: 0.45 + i * 0.22, z: -1.36, rz: Math.PI / 2 });
    p.lit('#ffcf86', new THREE.SphereGeometry(0.12, 12, 9), { x: -1.2, y: 1.95, z: 1.3 });
  },
  kesh(p) {
    const wall = (w, h, d, o) => p('stone', '#c79a68', sculpt(new THREE.BoxGeometry(w, h, d, 6, 5, 6), 0.03, 2, 31), o);
    wall(0.34, 2.1, 3.1, { x: -1.6, y: 1.05 }); wall(0.34, 2.1, 3.1, { x: 1.6, y: 1.05 }); wall(3.4, 2.1, 0.34, { y: 1.05, z: -1.45 }); for (const x of [-1.6, 1.6]) p('stone', '#b98a5a', sculpt(new THREE.CylinderGeometry(0.22, 0.34, 2.45, 7, 4), 0.04, 2, 33), { x, y: 1.2, z: 1.45 });
    for (let i = 0; i < 6; i++) p('wood', '#8a5e3a', kCyl(0.055, 0.055, 3.9, 7), { y: 2.14, z: -1.3 + i * 0.52, rz: Math.PI / 2 });
    for (let i = 0; i < 7; i++) { const c = new THREE.PlaneGeometry(0.49, 3.5, 1, 8); c.rotateX(-Math.PI / 2); const a = c.attributes.position; for (let k = 0; k < a.count; k++) a.setY(k, -0.12 * Math.cos(a.getZ(k) * 2.4) - Math.max(0, a.getZ(k) - 1.4) * 0.9); c.computeVertexNormals(); p('cloth', i % 2 ? '#e8d6ae' : '#b0502e', c, { x: -1.47 + i * 0.49, y: 2.33, side: THREE.DoubleSide, shade: 'none' }); }
    p('clay', '#d8b684', kBox(3.1, 0.06, 3.0), { y: 0.03 }); KITS.kesh.jar(p, 2.05, 0, 1.0, 1); KITS.kesh.jar(p, 2.12, 0, 0.42, 0.7);
  },
  nocturne(p) {
    for (const x of [-1.55, 1.55]) { for (const z of [-1.35, 1.35]) { p('stone', '#7c7680', kBox(0.42, 2.1, 0.42), { x, y: 1.05, z }); p('stone', '#8d8790', kBox(0.52, 0.12, 0.52), { x, y: 2.12, z }); } p('stone', '#6e6872', kBox(0.24, 1.0, 2.4), { x, y: 0.5 }); }
    p('stone', '#6e6872', kBox(2.8, 2.1, 0.24), { y: 1.05, z: -1.4 }); for (const z of [1.35, -1.35]) { const s = new THREE.Shape(); s.moveTo(-1.78, 0); s.lineTo(1.78, 0); s.lineTo(0, 1.42); s.lineTo(-1.78, 0); const h = new THREE.Path(); h.moveTo(-1.3, -0.01); h.quadraticCurveTo(-1.0, 0.62, 0, 0.9); h.quadraticCurveTo(1.0, 0.62, 1.3, -0.01); if (z > 0) s.holes.push(h); p('stone', '#767078', new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }), { y: 2.16, z: z - 0.11, shade: 'none' }); }
    for (const g of [-1, 1]) for (let i = 0; i < 7; i++) p('clay', i % 2 ? '#4c505e' : '#565a68', kBox(0.42, 0.06, 3.3), { x: g * (0.17 + i * 0.262), y: 3.66 - i * 0.21, rz: -g * 0.62, shade: 'none' }); p('stone', '#8d8790', kBox(0.2, 0.14, 3.36), { y: 3.78, shade: 'none' });
    p('stone', '#5c5660', kBox(3.3, 0.08, 3.1), { y: 0.04 }); p('iron', '#474a52', kCyl(0.012, 0.012, 0.4, 5), { y: 2.84, z: 1.35 }); p.lit('#ffc06a', kCyl(0.115, 0.08, 0.26, 6), { y: 2.52, z: 1.35 }); p('iron', '#474a52', new THREE.ConeGeometry(0.16, 0.12, 6), { y: 2.7, z: 1.35 });
  },
  glacius(p) {
    p('enamel', '#e6e9ea', kBox(3.5, 0.1, 3.2), { y: 0.05 }); for (const x of [-1.6, 1.6]) for (const z of [-1.4, 0, 1.4]) { p('brass', '#c99a52', kCyl(0.05, 0.06, 1.9, 10), { x, y: 1.0, z }); p('brass', '#d8aa60', new THREE.SphereGeometry(0.085, 10, 8), { x, y: 1.96, z }); }
    for (const z of [-1.4, -0.47, 0.47, 1.4]) p('brass', '#c99a52', new THREE.TorusGeometry(1.6, 0.045, 6, 26, Math.PI), { y: 1.95, z, sy: 0.72, shade: 'none' }); { const v = new THREE.CylinderGeometry(1.58, 1.58, 2.86, 26, 1, true, 0, Math.PI); v.rotateX(-Math.PI / 2); v.rotateZ(Math.PI / 2); v.rotateY(0); const b = (v.computeBoundingBox(), v.boundingBox); if (b.max.y < 0.5) v.rotateZ(Math.PI); p('enamel', '#9fc2d2', v, { y: 1.95, sy: 0.72, side: THREE.DoubleSide, shade: 'none' }); }
    p('enamel', '#e6e9ea', kBox(3.1, 1.75, 0.08), { y: 0.95, z: -1.42 }); for (const x of [-1.6, 1.6]) p('enamel', '#e6e9ea', kBox(0.07, 0.75, 2.7), { x, y: 0.45 }); p('plaster', '#7f8da0', lumpy(1, 0.2, 41), { y: 3.0, sx: 0.95, sy: 0.17, sz: 1.35, shade: 'none' }); p.lit('#ffe2b4', new THREE.SphereGeometry(0.13, 14, 10), { y: 2.72, z: 1.42 });
  },
  pyra(p) { // the ribs of something large, and a hide
    for (const z of [-1.35, -0.45, 0.45, 1.35]) { p('clay', '#d8cbb0', new THREE.TorusGeometry(1.72, 0.085, 7, 22, Math.PI), { y: 0.1, z: z, sy: 1.45, shade: 'none' }); for (const x of [-1.72, 1.72]) p('clay', '#4c4442', lumpy(0.26, 0.3, 51 + z), { x, y: 0.1, z }); } p('wood', '#6a5442', kCyl(0.055, 0.055, 3.3, 7), { y: 2.63, rx: Math.PI / 2, shade: 'none' });
    for (let i = 0; i < 3; i++) { const h = new THREE.CylinderGeometry(1.8, 1.8, 0.98, 18, 4, true, 0.35 + (i % 2) * 0.1, Math.PI - 0.7), a = h.attributes.position; for (let k = 0; k < a.count; k++) { const s = 1 - 0.035 * Math.cos(a.getY(k) * 6.2); a.setX(k, a.getX(k) * s); a.setZ(k, a.getZ(k) * s); } h.rotateX(-Math.PI / 2); h.rotateZ(Math.PI / 2); h.computeVertexNormals(); const b = (h.computeBoundingBox(), h.boundingBox); if (b.max.y < 0.9) h.rotateZ(Math.PI); p('cloth', ['#8a5e40', '#70492f', '#94694a'][i], h, { y: 0.1, z: -0.92 + i * 0.92, sy: 1.45, side: THREE.DoubleSide, shade: 'none' }); }
    p('clay', '#4c4442', kCyl(1.9, 2.0, 0.08, 9), { y: 0.0 });
  },
};
makeGarage = function () {
  const w = G.planet && G.planet.id, draw = SHEDS[w]; if (!draw) return makeShed();
  const parts = [], g = new THREE.Group(); draw(kitPen(parts)); const defs = SHED_PARTS[w] || (SHED_PARTS[w] = fewerParts(parts));
  for (const q of defs) { const m = new THREE.Mesh(q.geometry, q.material); m.castShadow = m.receiveShadow = !q.material.isMeshBasicMaterial; g.add(m); }
  return g;
};
const SHED_PARTS = {};
