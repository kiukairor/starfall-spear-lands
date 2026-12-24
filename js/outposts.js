// Outposts: one building per planet that you can name from its outline, an armoury stand and a kart shed.
// All are sculpted (js/sculpt.js) as single meshes: one draw call each. Units: 1 = 4 metres. Front towards +Z.

const HUB_OFFSET = { x: 70, y: -385, r: 118 };
const ring3 = (n, f, from = 0) => { for (let i = 0; i < n; i++) f(from + i / n * TAU, i); };

// Haven: a colony hall under a copper dome, with a tall comms mast.
BODIES.hub_haven = { cell: 0.036, hide: 'plaster', sculpt(S) {
  S.bone('b', 0, 0, 0); const W = () => S.paint('#6f6a5e', { rough: 0.88 }), C = () => S.paint('#3f5148', { rough: 0.55, metal: 0.45 }), D = () => S.paint('#3a3a40', { rough: 0.5, metal: 0.4 });
  W(); S.drum('b', [0, 0.3, 0], 0.98, 0.32, 0.04, 0.02); C(); S.ball('b', [0, 0.6, 0], [0.98, 0.62, 0.98], 0.02); S.carve(q => q.cutBlock('b', [0, 0.28, 0], [1.2, 0.33, 1.2], 0.01)); D(); S.hoop('b', [0, 0.62, 0], 0.98, 0.045, 0.01); 
  W(); S.block('b', [0, 0.33, 0.98], [0.36, 0.36, 0.22], 0.05, 0.03); C(); S.limb('b', [-0.4, 0.7, 1.0], [0.4, 0.7, 1.0], 0.07, 0.07, 0.02); 
  W(); S.ball('b', [0.2, 1.52, 0.06], [0.19, 0.19, 0.06], 0.01, [0.3, 0.5, 0]); 
  W(); S.drum('b', [-1.12, 0.2, 0.42], 0.3, 0.21, 0.03, 0.02); C(); S.ball('b', [-1.12, 0.41, 0.42], [0.31, 0.17, 0.31], 0.01); return {};
} };
// Glacius: a survey station on legs, above the snow, with a great dish.
// (Glacius: see glacius.js)
// Verdant: a lodge grown inside a giant hollow tree, lanterns on its boughs.
BODIES.hub_verdant = { cell: 0.038, hide: 'wood', sculpt(S) {
  S.bone('b', 0, 0, 0); const B = () => S.paint('#62584a', { rough: 0.95 }), M = () => S.paint('#687650', { rough: 0.6 }), R = () => S.paint('#75644f', { rough: 0.7 }), T = () => S.paint('#766c5c', { rough: 0.85 }), L = () => S.paint('#ffd070', { glow: 2 }); // wet old moss, brown at the rim, and grey wood: no toy (mood)
  B(); S.limb('b', [0, 0, -0.1], [0.05, 1.2, -0.1], 0.72, 0.46, 0.1); S.limb('b', [0.05, 1.2, -0.1], [-0.1, 2.0, -0.12], 0.45, 0.3, 0.1); ring3(9, (a, j) => S.limb('b', [Math.cos(a) * 0.5, 0.34, Math.sin(a) * 0.5 - 0.1], [Math.cos(a) * (1.15 + (j % 3) * 0.12), 0.0, Math.sin(a) * (1.0 + (j % 2) * 0.12) - 0.1], 0.2, 0.05, 0.14), 0.35);
  const boughs = [[-1.15, 2.15, 0.25], [1.05, 2.0, 0.3], [0.55, 2.55, -0.5], [-0.6, 2.65, -0.4]]; for (const q of boughs) S.limb('b', [-0.05, 1.7, -0.1], q, 0.2, 0.07, 0.12); R(); for (const q of boughs) S.ball('b', [q[0], q[1] + 0.05, q[2]], [0.645, 0.15, 0.585], 0.05); M(); for (const q of boughs) { S.ball('b', [q[0], q[1] + 0.16, q[2]], [0.62, 0.27, 0.56], 0.14); S.ball('b', [q[0] * 1.25, q[1] + 0.02, q[2] + 0.18], [0.34, 0.18, 0.34], 0.14); } S.ball('b', [0, 2.72, 0], [0.7, 0.32, 0.62], 0.14);
  T(); S.drum('b', [0.03, 1.02, -0.08], 0.86, 0.035, 0.015, 0.02); ring3(14, a => S.limb('b', [Math.cos(a) * 0.82, 1.03, Math.sin(a) * 0.82 - 0.08], [Math.cos(a) * 0.82, 1.25, Math.sin(a) * 0.82 - 0.08], 0.014, 0.014, 0.005)); S.hoop('b', [0.03, 1.25, -0.08], 0.82, 0.018, 0.005);
  S.cutBall('b', [0, 0.32, 0.72], [0.26, 0.42, 0.34], 0.06); T(); S.hoop('b', [0, 0.36, 0.66], 0.3, 0.05, 0.03, [Math.PI / 2 - 0.1, 0, 0]); L(); S.block('b', [0, 0.3, 0.42], [0.19, 0.3, 0.02], 0.05, 0.004); S.ball('b', [0.3, 1.4, 0.32], [0.09, 0.12, 0.06], 0.004); S.ball('b', [-0.26, 1.48, 0.33], [0.08, 0.11, 0.06], 0.004);
  for (const [x, y, z] of [[-1.2, 1.6, 0.5], [1.1, 1.5, 0.5], [-0.72, 1.75, 0.55], [0.7, 1.72, 0.62]]) { T(); S.limb('b', [x, y, z], [x, y + 0.42, z - 0.12], 0.008, 0.008, 0.003).last.far = 'gone'; L(); S.ball('b', [x, y - 0.05, z], [0.065, 0.085, 0.065], 0.003).last.far = 'dot'; } return {}; // far away: no string, one bright dot
} };
// Kesh: adobe domes, a wind tower and striped awnings.
BODIES.hub_kesh = { cell: 0.036, hide: 'plaster', sculpt(S) {
  S.bone('b', 0, 0, 0); const A = () => S.paint('#d6ab74', { rough: 0.95 }), T = () => S.paint('#2f7f86', { rough: 0.35 }), W = () => S.paint('#5a3a22', { rough: 0.9 }), L = () => S.paint('#ffbf60', { glow: 1.7 });
  A(); S.block('b', [0, 0.42, -0.05], [0.72, 0.44, 0.62], 0.07, 0.04); T(); S.ball('b', [0, 0.95, -0.05], [0.56, 0.6, 0.56], 0.02); S.limb('b', [0, 1.5, -0.05], [0, 1.82, -0.05], 0.05, 0.006, 0.06); A(); S.hoop('b', [0, 0.9, -0.05], 0.58, 0.05, 0.02);
  S.block('b', [-1.02, 0.29, 0.05], [0.42, 0.31, 0.46], 0.06, 0.03); T(); S.ball('b', [-1.02, 0.63, 0.05], [0.33, 0.35, 0.33], 0.02); A(); S.block('b', [0.98, 0.95, -0.15], [0.27, 0.96, 0.27], 0.05, 0.03); S.block('b', [0.98, 1.95, -0.15], [0.32, 0.05, 0.32], 0.02, 0.02); sides((i, g) => { S.cutBlock('b', [0.98 + g * 0.11, 1.62, 0.1], [0.06, 0.2, 0.12], 0.02, 0.01); S.cutBlock('b', [0.98 + g * 0.26, 1.62, -0.15], [0.09, 0.2, 0.16], 0.02, 0.01); }); W(); for (const y of [0.75, 1.25, 1.82]) for (const x of [0.84, 1.12]) S.limb('b', [x, y, -0.5], [x, y, 0.22], 0.022, 0.022, 0.005); T(); S.ball('b', [0.98, 2.02, -0.15], [0.2, 0.2, 0.2], 0.01);
  W(); S.block('b', [0, 0.3, 0.57], [0.2, 0.3, 0.02], 0.04, 0.005); L(); S.ball('b', [-0.36, 0.5, 0.6], 0.045, 0.003); S.ball('b', [0.36, 0.5, 0.6], 0.045, 0.003); for (const x of [-1.18, -0.86]) S.block('b', [x, 0.36, 0.5], [0.06, 0.09, 0.015], 0.02, 0.003);
  for (const [x0, z0] of [[-1.0, 0.55], [0.98, 0.18]]) { for (let j = 0; j < 7; j++) { S.paint(j % 2 ? '#efe2c8' : '#b8342c', { rough: 0.95 }); S.block('b', [x0 - 0.42 + j * 0.14, 0.66, z0 + 0.3], [0.072, 0.014, 0.34], 0.006, 0.004, [0.32, 0, 0]); } W(); sides((i, g) => S.limb('b', [x0 + g * 0.44, 0, z0 + 0.6], [x0 + g * 0.44, 0.56, z0 + 0.6], 0.02, 0.018, 0.005)); S.block('b', [x0, 0.16, z0 + 0.38], [0.38, 0.16, 0.13], 0.02, 0.01); for (let j = 0; j < 5; j++) { S.paint(['#c8502c', '#e0a838', '#5a8a3a', '#8a3a5a', '#d8c090'][j], { rough: 0.8 }); S.ball('b', [x0 - 0.28 + j * 0.14, 0.35, z0 + 0.4], [0.06, 0.05, 0.08], 0.01); } } return {};
} };
// Nocturne: a slender stone lighthouse that keeps a flame against the dark.
BODIES.hub_nocturne = { cell: 0.038, hide: 'masonry', sculpt(S) {
  S.bone('b', 0, 0, 0); const K = () => S.paint('#55514c', { rough: 0.9 }), R = () => S.paint('#26252a', { rough: 0.5, metal: 0.3 }), I = () => S.paint('#8a6a3a', { rough: 0.35, metal: 0.8 }), L = () => S.paint('#ff9434', { glow: 1.1 });
  K(); S.drum('b', [0, 0.16, 0], 0.86, 0.16, 0.04, 0.03); S.limb('b', [0, 0.2, 0], [0, 2.1, 0], 0.56, 0.3, 0.04); ring3(6, a => { S.limb('b', [Math.cos(a) * 0.84, 0.1, Math.sin(a) * 0.84], [Math.cos(a) * 0.46, 1.05, Math.sin(a) * 0.46], 0.1, 0.05, 0.05); S.limb('b', [Math.cos(a) * 0.84, 0.3, Math.sin(a) * 0.84], [Math.cos(a) * 0.84, 0.72, Math.sin(a) * 0.84], 0.075, 0.004, 0.03); }, 0.52);
  S.drum('b', [0, 2.14, 0], 0.46, 0.05, 0.02, 0.03); I(); ring3(8, a => S.limb('b', [Math.cos(a) * 0.35, 2.2, Math.sin(a) * 0.35], [Math.cos(a) * 0.35, 2.68, Math.sin(a) * 0.35], 0.022, 0.022, 0.006)); S.hoop('b', [0, 2.34, 0], 0.42, 0.014, 0.004); L(); S.ball('b', [0, 2.44, 0], [0.19, 0.24, 0.19], 0.01); R(); S.limb('b', [0, 2.7, 0], [0, 3.35, 0], 0.5, 0.01, 0.02); I(); S.ball('b', [0, 3.36, 0], 0.045, 0.01);
  S.paint('#3b3835', { rough: 0.95 }); sides((i, g) => S.block('b', [g * 0.15, 0.9, 0.74], [0.19, 0.016, 0.27], 0.01, 0.006, [0.1, 0, g * -0.62])); I(); sides((i, g) => { S.limb('b', [g * 0.36, 0.3, 0.92], [g * 0.36, 0.86, 0.92], 0.022, 0.018, 0.005); }); L(); sides((i, g) => S.ball('b', [g * 0.36, 0.92, 0.92], [0.055, 0.075, 0.055], 0.003)); return {};
} };
// Pyra: a dug-in wedge of armour, with a siege gun pointed at the Gate.
BODIES.hub_pyra = { cell: 0.036, hide: 'plate', sculpt(S) {
  S.bone('b', 0, 0, 0); const A = () => S.paint('#2e2c2d', { rough: 0.6, metal: 0.3 }), O = () => S.paint('#43281f', { rough: 0.55, metal: 0.3 }), D = () => S.paint('#1b1b1e', { rough: 0.5, metal: 0.6 }), L = () => S.paint('#ffa04a', { glow: 1.8 });
  A(); S.block('b', [0, 0.3, -0.1], [1.12, 0.3, 0.7], 0.06, 0.02); S.block('b', [0, 0.32, 0.6], [1.0, 0.3, 0.2], 0.05, 0.08, [-0.55, 0, 0]); sides((i, g) => S.block('b', [g * 1.12, 0.28, -0.05], [0.18, 0.3, 0.62], 0.05, 0.06, [0, 0, g * 0.5])); S.block('b', [0, 0.72, -0.2], [0.66, 0.16, 0.46], 0.05, 0.03); O(); S.block('b', [0, 0.9, -0.2], [0.56, 0.035, 0.4], 0.02, 0.01); sides((i, g) => S.block('b', [g * 0.82, 0.615, 0.0], [0.1, 0.02, 0.5], 0.01, 0.005));
  L(); S.block('b', [0, 0.74, 0.262], [0.5, 0.03, 0.012], 0.008, 0.003); sides((i, g) => S.block('b', [g * 0.66, 0.36, 0.77], [0.15, 0.025, 0.02], 0.008, 0.003, [-0.55, 0, 0])); D(); S.block('b', [0, 0.27, 0.86], [0.24, 0.29, 0.1], 0.04, 0.02); O(); S.block('b', [0, 0.55, 0.92], [0.28, 0.03, 0.12], 0.015, 0.005);
  D(); S.drum('b', [0.1, 1.0, -0.25], 0.36, 0.09, 0.02, 0.01); A(); S.ball('b', [0.1, 1.2, -0.25], [0.34, 0.24, 0.4], 0.04); D(); S.limb('b', [0.1, 1.24, -0.05], [0.1, 1.95, 1.3], 0.11, 0.075, 0.01); S.limb('b', [0.1, 1.84, 1.1], [0.1, 1.98, 1.36], 0.12, 0.12, 0.01); O(); S.limb('b', [0.1, 1.36, 0.17], [0.1, 1.52, 0.48], 0.145, 0.135, 0.01); D(); for (const x of [-0.8, -0.62]) S.limb('b', [x, 0.5, -0.5], [x, 1.5, -0.55], 0.07, 0.06, 0.01); S.paint('#ff7a2a', { glow: 1.6 }); for (const x of [-0.8, -0.62]) S.ball('b', [x, 1.56, -0.55], [0.05, 0.02, 0.05], 0.003);
  S.paint('#403a34', { rough: 1 }); sides((i, g) => { for (let j = 0; j < 9; j++) S.ball('b', [g * (0.55 + (j % 5) * 0.2 + (j > 4 ? 0.1 : 0)), j > 4 ? 0.2 : 0.075, 1.18], [0.115, 0.075, 0.075], 0.02); }); return {};
} };
// The armoury: a dark stone stand, a tilted screen, two spears crossed over a shield. In metres.
BODIES.armory = { cell: 0.026, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const K = () => S.paint('#2c2f35', { rough: 0.6, metal: 0.4 }), B = () => S.paint('#7d6138', { rough: 0.32, metal: 0.8 }), W = () => S.paint('#6b4a2e', { rough: 0.7 }), E = () => S.paint('#c8ced6', { rough: 0.25, metal: 0.9 });
  K(); S.drum('b', [0, 0.09, 0], 1.05, 0.1, 0.03, 0.02); B(); S.hoop('b', [0, 0.19, 0], 0.97, 0.022, 0.006); K(); S.limb('b', [0, 0.15, -0.12], [0, 1.0, -0.1], 0.3, 0.2, 0.08); S.block('b', [0, 1.2, 0.12], [0.64, 0.42, 0.045], 0.04, 0.05, [-0.42, 0, 0]); B(); for (const y of [-0.43, 0.43]) S.limb('b', [-0.6, 1.2 + y * 0.91, 0.12 - y * 0.41], [0.6, 1.2 + y * 0.91, 0.12 - y * 0.41], 0.022, 0.022, 0.006);
  sides((i, g) => { W(); S.limb('b', [g * -0.72, 0.25, -0.42], [g * 0.72, 2.45, -0.42], 0.026, 0.024, 0.004); E(); S.limb('b', [g * 0.735, 2.47, -0.42], [g * 0.86, 2.66, -0.42], 0.066, 0.01, 0.01); S.limb('b', [g * 0.72, 2.45, -0.42], [g * 0.9, 2.72, -0.42], 0.03, 0.006, 0.01); B(); S.ball('b', [g * 0.715, 2.44, -0.42], 0.045, 0.01); }); K(); S.ball('b', [0, 1.95, -0.36], [0.34, 0.38, 0.09], 0.01); B(); S.hoop('b', [0, 1.95, -0.34], 0.34, 0.03, 0.01, [Math.PI / 2, 0, 0]); S.block('b', [0, 1.95, -0.26], [0.085, 0.085, 0.03], 0.012, 0.008, [0, 0, 0.785]); return {};
} };
// Kart shed: a canvas roof on a steel frame, tools on the wall. In metres.
BODIES.shed = { cell: 0.032, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const K = () => S.paint('#454a52', { rough: 0.5, metal: 0.5 }), C = () => S.paint('#413a30', { rough: 0.9 }), Y = () => S.paint('#5f4c30', { rough: 0.5, metal: 0.2 });
  S.paint('#55524c', { rough: 0.9 }); S.block('b', [0, 0.03, 0], [1.75, 0.05, 1.6], 0.02, 0.01); Y(); sides((i, g) => S.block('b', [g * 1.55, 0.082, 0.1], [0.045, 0.008, 1.3], 0.004, 0.002)); K(); for (const z of [-1.4, 1.2]) sides((i, g) => S.limb('b', [g * 1.65, 0.05, z], [g * 1.65, 2.2, z], 0.06, 0.055, 0.02)); for (const z of [-1.4, 1.2]) S.limb('b', [-1.65, 2.2, z], [1.65, 2.2, z], 0.05, 0.05, 0.03);
  C(); for (let j = 0; j < 9; j++) { const a = (j / 8 - 0.5) * 2.0; S.block('b', [Math.sin(a) * 2.02, 1.12 + Math.cos(a) * 1.5, -0.1], [0.27, 0.03, 1.55], 0.02, 0.05, [0, 0, -a * 0.86]); } K(); S.block('b', [0, 1.05, -1.45], [1.6, 0.75, 0.04], 0.02, 0.01); Y(); S.block('b', [0.75, 1.3, -1.38], [0.42, 0.28, 0.03], 0.02, 0.01); K(); for (let j = 0; j < 4; j++) S.limb('b', [0.48 + j * 0.18, 1.15, -1.33], [0.48 + j * 0.18, 1.42 + (j % 2) * 0.06, -1.33], 0.022, 0.03, 0.01); C(); S.block('b', [-0.95, 0.35, -1.15], [0.36, 0.3, 0.22], 0.03, 0.01); sides((i, g) => { S.paint('#1c1c1e', { rough: 0.9 }); }); for (let j = 0; j < 3; j++) S.hoop('b', [1.2, 0.16 + j * 0.19, -1.0], 0.24, 0.095, 0.02); S.paint('#ffd49a', { glow: 1.7 }); S.limb('b', [-0.5, 2.1, 0.0], [0.5, 2.1, 0.0], 0.035, 0.035, 0.004); return {};
} };

function sculptedProp(name, scale = 1) {
  const sc = buildSculpt(name), m = new THREE.Mesh(sc.geometry, sculptMaterial(sc.def.hide));
  m.scale.setScalar(scale); m.castShadow = m.receiveShadow = true;
  if (sc.geometry.attributes.position.count > 3000) lodFor(m, name, sc.geometry.boundingSphere.radius / 1.6 * scale);
  return m;
}

// The hard parts of a building, in metres: frames, doors, glass, pipes, rails. Real edges, so they stay sharp at arm's length.
// One mesh per material, made once per planet and shared by all its houses.
const HUB_PARTS = {}, HUB_TRIM = {
  haven(p, M, B, C) {
    // Porch: frame, two sliding leaves with pressed panels, kick plates, a lamp over the door, a step.
    const z = 4.8;
    p(B(2.3, 0.16, 0.3), M.steel, 0, 2.18, z); for (const g of [-1, 1]) { p(B(0.16, 2.12, 0.3), M.steel, g * 1.08, 1.06, z); p(B(0.96, 2.02, 0.07), M.paint, g * 0.5, 1.03, z + 0.02); for (const y of [0.52, 1.02]) p(B(0.7, 0.36, 0.05), M.paint, g * 0.5, y, z + 0.06); p(B(0.94, 0.2, 0.03), M.steel, g * 0.5, 0.14, z + 0.07); p(B(0.66, 0.42, 0.03), M.glass, g * 0.5, 1.6, z + 0.055); p(B(0.72, 0.05, 0.05), M.steel, g * 0.5, 1.84, z + 0.06); p(B(0.72, 0.05, 0.05), M.steel, g * 0.5, 1.36, z + 0.06); p(C(0.018, 0.018, 0.34), M.steel, g * 0.1, 1.02, z + 0.1);
      p(B(0.12, 0.3, 0.14), M.steel, g * 1.34, 1.86, z + 0.06); p(C(0.05, 0.05, 0.2), M.lamp, g * 1.34, 1.84, z + 0.14); }
    for (const g of [-1, 1]) { p(B(0.56, 0.5, 0.03), M.glass, g * 0.5, 1.58, z + 0.075); p(B(0.03, 0.5, 0.04), M.steel, g * 0.5, 1.58, z + 0.08); const a = Math.PI / 2 - g * 0.66; p(B(0.78, 0.92, 0.06), M.glass, Math.cos(a) * 3.95, 1.55, Math.sin(a) * 3.95, 0, Math.PI / 2 - a); for (const o of [-0.4, 0, 0.4]) p(B(0.05, 0.98, 0.08), M.steel, Math.cos(a) * 3.98 + Math.sin(a) * o, 1.55, Math.sin(a) * 3.98 - Math.cos(a) * o, 0, Math.PI / 2 - a); }
    p(B(2.7, 0.14, 0.9), M.stone, 0, 0.05, z + 0.5); p(B(3.1, 0.09, 1.1), M.stone, 0, -0.01, z + 0.8); p(B(1.0, 0.05, 0.08), M.lamp, 0, 2.31, z + 0.12); p(B(1.2, 0.09, 0.16), M.steel, 0, 2.36, z + 0.1);
    // Windows round the hall, each with a sill, a hood and a bar.
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; if (Math.sin(a) > 0.5) continue; const x = Math.cos(a), w = Math.sin(a), ry = Math.PI / 2 - a, q = (g, m, r, y, o = 0) => p(g, m, x * r + Math.cos(ry) * o, y, w * r - Math.sin(ry) * o, 0, ry); q(B(1.02, 0.96, 0.05), M.glass, 3.93, 1.5); for (const o of [-0.54, 0, 0.54]) q(B(o ? 0.1 : 0.05, 1.06, 0.12), M.steel, 3.95, 1.5, o); q(B(1.2, 0.09, 0.14), M.steel, 3.95, 2.02); q(B(1.34, 0.1, 0.3), M.stone, 3.99, 0.97); q(B(1.3, 0.05, 0.42), M.copper, 4.05, 2.12); }
    // Copper ribs on the dome, a gutter with two downpipes, footing stones.
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8 * 1.42; pts.push(new THREE.Vector3(Math.cos(a) * 3.99 * Math.cos(t), 2.4 + 2.51 * Math.sin(t), Math.sin(a) * 3.99 * Math.cos(t))); } p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.055, 6), M.copper, 0, 0, 0); }
    p(new THREE.TorusGeometry(4.1, 0.1, 8, 48), M.steel, 0, 2.44, 0, Math.PI / 2); for (const a of [0.42, 2.72]) { const x = Math.cos(a) * 4.1, w = Math.sin(a) * 4.1; p(C(0.06, 0.06, 2.4), M.steel, x, 1.22, w); for (const y of [0.4, 1.3, 2.1]) p(B(0.2, 0.05, 0.2), M.steel, x * 0.99, y, w * 0.99); }
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; if (Math.abs(a - Math.PI / 2) < 0.42) continue; p(B(1.02, 0.42 + (i % 3) * 0.05, 0.26), M.stone, Math.cos(a) * 3.98, 0.15, Math.sin(a) * 3.98, 0, Math.PI / 2 - a); }
    // Mast with crossbars and stays, a cooling unit at the side, a cable up the wall.
    p(C(0.05, 0.13, 5.4), M.steel, 0, 7.4, 0); for (const [y, l] of [[7.2, 1.9], [8.3, 1.2], [9.3, 0.7]]) { p(B(l, 0.045, 0.045), M.steel, 0, y, 0); for (const g of [-1, 1]) p(C(0.015, 0.015, 0.5), M.steel, g * l * 0.46, y + 0.2, 0); } p(new THREE.SphereGeometry(0.07, 8, 6), M.red, 0, 10.14, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, d = new THREE.Vector3(-Math.cos(a) * 1.7, 2.9, -Math.sin(a) * 1.7); p(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * 1.8, 4.7, Math.sin(a) * 1.8), new THREE.Vector3(0, 8.0, 0)), 1, 0.016, 4), M.steel, 0, 0, 0); }
    p(B(1.1, 0.95, 0.6), M.paint, 3.9, 0.55, -1.7, 0, 1.2); for (let i = 0; i < 6; i++) p(B(0.9, 0.035, 0.05), M.steel, 4.17, 0.25 + i * 0.12, -1.8, 0.4, 1.2); p(C(0.03, 0.03, 1.7), M.steel, 3.75, 1.6, -1.35);
  },
  verdant(p, M, B, C) {
    // Plank rail round the balcony, a round door in a carved frame, rope ladder and lantern hooks.
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = Math.cos(a) * 3.3 + 0.1, z = Math.sin(a) * 3.3 - 0.3; p(B(0.13, 1.0, 0.13), M.wood, x, 4.62, z, 0, -a); p(B(0.86, 0.1, 0.16), M.wood, Math.cos(a + 0.13) * 3.3 + 0.1, 5.1, Math.sin(a + 0.13) * 3.3 - 0.3, 0, Math.PI / 2 - a - 0.13); p(B(0.84, 0.06, 0.08), M.wood, Math.cos(a + 0.13) * 3.3 + 0.1, 4.66, Math.sin(a + 0.13) * 3.3 - 0.3, 0, Math.PI / 2 - a - 0.13); p(B(0.8, 0.07, 1.7), M.wood, Math.cos(a) * 2.75 + 0.1, 4.2, Math.sin(a) * 2.75 - 0.3, 0, Math.PI / 2 - a); }
    p(new THREE.TorusGeometry(1.12, 0.13, 8, 32), M.wood, 0, 1.36, 2.62); p(new THREE.CircleGeometry(1.08, 32), M.wood, 0, 1.36, 2.56); for (const x of [-0.6, -0.2, 0.2, 0.6]) p(B(0.05, 2 * Math.sqrt(1.1 - x * x), 0.05), M.steel, x, 1.36, 2.58); p(new THREE.CircleGeometry(0.28, 20), M.lamp, 0, 1.75, 2.6); for (const y of [0.85, 1.9]) p(B(1.7, 0.09, 0.05), M.steel, 0, y, 2.61);
    for (let j = 0; j < 9; j++) p(B(0.62, 0.07, 0.1), M.wood, 1.7, 0.4 + j * 0.45, 2.85 - j * 0.02); for (const g of [-0.3, 0.3]) p(C(0.02, 0.02, 4.2), M.wood, 1.7 + g, 2.2, 2.8);
  },
  kesh(p, M, B, C) {
    // Timber door with studs, shuttered windows, beam ends, awning poles, a tiled band under the big dome.
    p(B(1.75, 0.2, 0.3), M.wood, 0, 2.5, 2.5); for (const g of [-1, 1]) { p(B(0.18, 2.4, 0.26), M.wood, g * 0.86, 1.2, 2.5); for (let i = 0; i < 3; i++) p(B(0.24, 2.3, 0.08), M.wood, g * (0.13 + i * 0.25), 1.18, 2.46); for (const y of [0.5, 1.2, 1.9]) p(B(0.74, 0.08, 0.03), M.steel, g * 0.38, y, 2.52); }
    p(new THREE.TorusGeometry(0.1, 0.02, 6, 16), M.steel, 0.2, 1.25, 2.55); for (const x of [-1.9, 1.9]) { p(B(0.9, 1.1, 0.1), M.wood, x, 2.1, 2.26); for (let i = 0; i < 6; i++) p(B(0.74, 0.05, 0.06), M.wood, x, 1.7 + i * 0.16, 2.33, 0.5); p(B(1.1, 0.12, 0.3), M.stone, x, 1.5, 2.3); }
    for (let i = 0; i < 9; i++) p(C(0.09, 0.09, 0.6), M.wood, -2.4 + i * 0.6, 3.15, 2.4, Math.PI / 2); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; p(B(0.36, 0.3, 0.07), i % 2 ? M.tile : M.steel, Math.cos(a) * 2.42, 3.62, Math.sin(a) * 2.42 - 0.2, 0, Math.PI / 2 - a); }
    p(C(0.03, 0.03, 0.9), M.gold, 0, 7.5, -0.2); p(new THREE.SphereGeometry(0.13, 12, 8), M.gold, 0, 7.6, -0.2);
  },
  nocturne(p, M, B, C) {
    p(B(1.05, 2.1, 0.14), M.wood, 0, 1.25, 2.72); for (const g of [-1, 1]) p(B(0.2, 2.3, 0.4), M.stone, g * 0.64, 1.2, 2.66); p(B(1.6, 0.28, 0.44), M.stone, 0, 2.42, 2.66); for (const y of [0.7, 1.7]) p(B(0.95, 0.09, 0.05), M.steel, 0, y, 2.81); p(new THREE.TorusGeometry(0.1, 0.02, 6, 16), M.steel, 0.32, 1.2, 2.83); p(B(1.9, 0.2, 0.9), M.stone, 0, 0.08, 3.4);
    for (const [a, y, r] of [[1.0, 4.0, 1.86], [1.9, 5.4, 1.66], [1.35, 6.8, 1.47], [0.3, 5.2, 1.7], [2.8, 4.4, 1.8]]) { const x = Math.cos(a), w = Math.sin(a), ry = Math.PI / 2 - a; p(B(0.44, 1.0, 0.3), M.lamp, x * (r - 0.06), y, w * (r - 0.06), 0, ry); for (const g of [-0.29, 0.29]) p(B(0.14, 1.15, 0.4), M.stone, x * r + Math.cos(ry) * g, y, w * r - Math.sin(ry) * g, 0, ry); p(B(0.8, 0.16, 0.5), M.stone, x * r, y + 0.62, w * r, 0, ry); p(B(0.8, 0.14, 0.5), M.stone, x * r, y - 0.6, w * r, 0, ry); p(B(0.05, 1.0, 0.05), M.steel, x * (r + 0.12), y, w * (r + 0.12)); p(B(0.44, 0.05, 0.05), M.steel, x * (r + 0.12), y, w * (r + 0.12), 0, ry); }
    // Iron gallery round the lamp, a stair of iron rungs, window hoods.
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; p(C(0.025, 0.025, 0.9), M.steel, Math.cos(a) * 1.9, 9.15, Math.sin(a) * 1.9); } for (const y of [9.05, 9.58]) p(new THREE.TorusGeometry(1.9, 0.035, 6, 48), M.steel, 0, y, 0, Math.PI / 2); for (let j = 0; j < 14; j++) p(B(0.42, 0.04, 0.04), M.steel, 0, 3.4 + j * 0.38, -(2.15 - j * 0.068) - 0.12); for (const g of [-0.21, 0.21]) p(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(g, 3.2, -2.3), new THREE.Vector3(g, 8.6, -1.34)), 1, 0.03, 5), M.steel, 0, 0, 0);
  },
  pyra(p, M, B, C) {
    // Blast door, firing-slit shutters, bolts, handrails, cable runs, a ladder.
    p(B(2.3, 2.2, 0.16), M.steel, 0, 1.15, 3.86); for (const g of [-1, 1]) { p(B(0.96, 1.96, 0.12), M.paint, g * 0.5, 1.1, 3.95); for (const y of [0.45, 1.1, 1.75]) p(B(0.8, 0.1, 0.07), M.steel, g * 0.5, y, 4.03); p(B(0.3, 0.12, 0.1), M.lamp, g * 1.3, 2.0, 3.92); for (let i = 0; i < 6; i++) p(C(0.05, 0.05, 0.06), M.steel, g * 1.08, 0.3 + i * 0.36, 3.95, Math.PI / 2); }
    p(B(1.6, 0.06, 0.1), M.orange, 0, 2.3, 3.96); for (const g of [-1, 1]) { for (let i = 0; i < 5; i++) p(C(0.03, 0.03, 0.9), M.steel, g * (2.75 + i * 0.36), 2.9, 2.2 - i * 0.05); p(C(0.03, 0.03, 1.6), M.steel, g * 3.5, 3.34, 2.1, 0, 0, Math.PI / 2); } for (let j = 0; j < 6; j++) p(B(0.5, 0.05, 0.05), M.steel, -3.3, 0.5 + j * 0.36, 3.55 - j * 0.16); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[2, 0.1, 3.9], [2.2, 1.2, 3.7], [2.4, 2.4, 2.6], [1.2, 3.3, 1.2]].map(v => new THREE.Vector3(...v))), 16, 0.07, 6), M.steel, 0, 0, 0);
  },
};
function hubParts(id) {
  if (HUB_PARTS[id]) return HUB_PARTS[id];
  const g = new THREE.Group(), scanned = (c, key, m, extra) => scanMaterial(c, key, m, extra);
  const M = { steel: scanned('#5b5f64', 'paint', 1.4, { metalness: 0.55, roughness: 0.55 }), paint: scanned({ haven: '#4a3f33', pyra: '#33292a' }[id] || '#7d8890', 'paint', 1.6, { metalness: 0.2, roughness: 0.6 }), copper: scanned({ haven: '#38463f' }[id] || '#8c4f2c', 'paint', 2, { metalness: 0.6, roughness: 0.5 }), orange: scanned({ pyra: '#4a2a1e' }[id] || '#c45f28', 'paint', 2, { metalness: 0.15, roughness: 0.55 }), gold: scanned('#c09a4a', 'paint', 2, { metalness: 0.8, roughness: 0.35 }), stone: scanned({ haven: '#5d5a50' }[id] || '#8d8779', 'stone', 5, { roughness: 0.95 }), wood: scanned({ nocturne: '#4a3a34', verdant: '#6c6254' }[id] || '#6a4a30', 'planks', 2.2, { roughness: 0.85 }), tile: scanned('#2f7f86', 'paint', 1, { roughness: 0.3 }),
    glass: id === 'haven' ? new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6a22').multiplyScalar(0.85) }) : new THREE.MeshStandardMaterial({ color: '#2c3436', roughness: 0.14, metalness: 0, envMapIntensity: 1.6, emissive: '#6a4422', emissiveIntensity: 0.55 }), lamp: id === 'haven' ? new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6e26').multiplyScalar(1.7) }) : mat({ nocturne: '#c4702a' }[id] || '#ffc878', { basic: true }), lampSoft: mat('#c89a5a', { basic: true }), red: mat('#ff4a3a', { basic: true }) };
  const p = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); };
  HUB_TRIM[id](p, M, (x, y, z) => new THREE.BoxGeometry(x, y, z), (a, b, h) => new THREE.CylinderGeometry(a, b, h, 10));
  g.children.forEach(o => { o.castShadow = !o.material.isMeshBasicMaterial; }); packTown(g);
  return (HUB_PARTS[id] = g.children.map(o => { o.updateMatrix(); return [o.material.map ? o.geometry.applyMatrix4(o.matrix) : o.geometry, o.material, o.layers.mask === 4]; }));
}
function dressHub(m, id) {
  if (!HUB_TRIM[id]) return;
  for (const [geo, mt, shade] of hubParts(id)) { const o = new THREE.Mesh(geo, mt); o.scale.setScalar(0.25); o.castShadow = shade; o.receiveShadow = !shade; if (shade) o.layers.set(2); m.add(o); }
}
function buildHub(planet) {
  const z = outpostOf(planet.id), m = sculptedProp('hub_' + planet.id, 4);
  m.position.set((z.cx + HUB_OFFSET.x) / PX, 0, (z.cy + HUB_OFFSET.y) / PX);
  m.rotation.y = -0.12;
  dressHub(m, planet.id);
  R.world.add(m); R.hub = m; if (planet.id === 'haven') { m.updateMatrix(); hearthLight([m.matrix]); } // js/mood.js
}
// The armoury stand of a sector: lit when it is open to you, dark and barred until you hold the sector.
makeTerminal = function (owned) {
  const g = new THREE.Group();
  g.add(sculptedProp('armory'));
  const s = mesh(new THREE.PlaneGeometry(1.1, 0.66), terminalScreen(owned), 0, 1.222, 0.17, g); s.rotation.x = -0.42; s.castShadow = false;
  const holo = pivot(0, 2.9, 0, g); holo.visible = false; g.userData.holo = holo;
  return g;
};
makeGarage = function () { const g = new THREE.Group(); g.add(sculptedProp('shed')); mesh(box(3.52, 0.1, 3.22), scanMaterial('#8d867a', 'stone', 1.3, { roughness: 0.95 }), 0, 0.045, 0, g).receiveShadow = true; return g; };

// Every outpost stands on its own planet's ground, among that planet's things.
(function () {
  const O = {
    haven: { ground: '#36442d', ground2: '#414c31', fog: '#56606a', kind: 'grass', grass: { base: '#1c2e1c', tip: '#6f7044', density: 0.7 }, decor: { tree: 4, bush: 4, flower: 4, hex_crate: 2, neon_lamp: 2, solar_panel: 1, grass: 4 }, weather: 'leaves' },
    glacius: { ground: '#8e9fb5', ground2: '#7f90a8', fog: '#3c4f72', kind: 'snow', decor: { snowpine: 6, rock: 2 }, weather: 'snow' },
    verdant: { ground: '#33682e', ground2: '#3f7836', fog: '#a0d0a0', kind: 'grass', grass: { base: '#1e5222', tip: '#5aa040', density: 0.8 }, decor: { palm: 3, fern: 6, bush: 4, flower: 3, neon_lamp: 1, hex_crate: 1 }, weather: 'leaves' },
    kesh: { ground: '#a47f55', ground2: '#b38d60', fog: '#b07a52', kind: 'sand', decor: { tent: 3, cactus: 3, barrel: 2, rock: 2, neon_lamp: 1, hex_crate: 1 }, weather: 'sand' },
    nocturne: { ground: '#45434a', ground2: '#393640', fog: '#4a4a6a', kind: 'rock', grass: { base: '#2e2a38', tip: '#6a5a7a', density: 0.3 }, decor: { deadtree: 4, neon_lamp: 4, fence: 2, rock: 2, tombstone: 1 }, weather: 'void' },
    pyra: { ground: '#2e2a2a', ground2: '#3a3434', fog: '#3a2a26', kind: 'rock', decor: { rock: 4, barrier: 4, hex_crate: 3, barrel: 2, neon_lamp: 1 }, weather: 'embers' },
  };
  for (const id in O) {
    const t = 'outpost_' + id, o = O[id];
    THEMES[t] = o; GROUND_KIND[t] = o.kind; if (o.grass) GRASS_THEMES[t] = o.grass; THEME_MUSIC[t] = THEME_MUSIC.outpost;
  }
  for (const z of ZONES) if (z.outpost) z.theme = 'outpost_' + z.planet;
})();

// The kart: a low racer with a fat rear and an open engine. In metres, nose towards +Z.
const kartBody = c => ({ cell: 0.021, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const P = (q = c) => S.paint(q, { rough: 0.32, metal: 0.25 }), K = () => S.paint('#24262c', { rough: 0.55, metal: 0.4 }), W = () => S.paint('#ece6da', { rough: 0.4 }), M = () => S.paint('#a8adb5', { rough: 0.25, metal: 0.9 });
  K(); S.block('b', [0, 0.22, 0.05], [0.44, 0.045, 0.98], 0.03, 0.02); P(); S.limb('b', [0, 0.33, 0.35], [0, 0.25, 1.22], 0.24, 0.1, 0.05); S.block('b', [0, 0.18, 1.24], [0.56, 0.035, 0.15], 0.02, 0.03, [0.08, 0, 0]); W(); S.block('b', [0, 0.42, 0.85], [0.055, 0.03, 0.34], 0.02, 0.01, [0.17, 0, 0]);
  sides((i, g) => { P(); S.limb('b', [g * 0.42, 0.34, -0.5], [g * 0.4, 0.3, 0.42], 0.19, 0.12, 0.05); W(); S.block('b', [g * 0.535, 0.36, -0.12], [0.02, 0.03, 0.3], 0.01, 0.006); K(); S.limb('b', [g * 0.2, 0.28, 0.72], [g * 0.52, 0.22, 0.72], 0.03, 0.03, 0.01); S.limb('b', [g * 0.2, 0.3, -0.62], [g * 0.52, 0.27, -0.62], 0.04, 0.04, 0.01); M(); S.limb('b', [g * 0.24, 0.42, -0.72], [g * 0.28, 0.5, -1.12], 0.055, 0.08, 0.012); K(); S.ball('b', [g * 0.28, 0.5, -1.13], [0.055, 0.055, 0.04], 0.005); K(); S.limb('b', [g * 0.3, 0.5, -0.82], [g * 0.36, 0.86, -0.98], 0.025, 0.025, 0.01); S.paint('#ffe8b0', { glow: 2.2 }); S.ball('b', [g * 0.34, 0.3, 1.2], [0.055, 0.035, 0.05], 0.004); S.paint('#ff3a2a', { glow: 1.8 }); S.block('b', [g * 0.44, 0.4, -0.7], [0.07, 0.022, 0.02], 0.008, 0.003); });
  P(); S.block('b', [0, 0.9, -1.0], [0.6, 0.022, 0.16], 0.014, 0.01, [0.16, 0, 0]); sides((i, g) => S.block('b', [g * 0.6, 0.86, -1.0], [0.018, 0.11, 0.18], 0.012, 0.008)); K(); S.block('b', [0, 0.56, -0.42], [0.22, 0.28, 0.06], 0.05, 0.02, [-0.18, 0, 0]); S.block('b', [0, 0.36, -0.1], [0.22, 0.09, 0.27], 0.04, 0.02); M(); S.block('b', [0, 0.48, -0.72], [0.17, 0.12, 0.14], 0.03, 0.01); for (let j = 0; j < 4; j++) S.block('b', [0, 0.6, -0.82 + j * 0.065], [0.15, 0.03, 0.016], 0.006, 0.004);
  return {};
} });
const makeKartWheels = makeKartModel;
makeKartModel = function (color) {
  const old = makeKartWheels(color), g = new THREE.Group(), id = 'kart_' + color;
  BODIES[id] = BODIES[id] || kartBody(color);
  g.add(sculptedProp(id));
  const { wheels, flames } = old.userData;
  for (const o of [...wheels, ...flames]) g.add(o);
  for (const f of flames) f.position.y = 0.5;
  const steer = kartWheel(color); g.add(steer); g.userData = { wheels, flames, steer: steer.userData.turn };
  return g;
};
// The steering wheel turns, so it is a part of its own. It stands where the arms of a seated driver end, with its top leaning away.
const KART_SEAT = { y: 0.02, z: -0.05, turn: 0.72 }, KART_RIM = 0.185; // where the driver sits (metres, in the kart) and how far the wheel turns (radians)
const KART_GRIPS = [-1, 1].map(s => [new THREE.Vector3(s * KART_RIM * 0.87, KART_RIM * 0.5, 0), new THREE.Vector3(-s * 0.5, 0.87, 0)]);
function kartWheel(color) {
  const at = new THREE.Group(), turn = new THREE.Group(), p = new THREE.Group(), dark = metalMat('#1c1d22', 0.6), bright = metalMat('#a8adb5', 0.3);
  mesh(geo('kart-rim', () => new THREE.TorusGeometry(KART_RIM, 0.0165, 10, 44)), dark, 0, 0, 0, p); mesh(geo('kart-mark', () => new THREE.TorusGeometry(KART_RIM, 0.0185, 10, 6, 0.3)), metalMat(color), 0, 0, 0, p).rotation.z = Math.PI / 2 - 0.15;
  mesh(cyl(0.042, 0.05, 0.03, 18), dark, 0, 0, 0.012, p).rotation.x = Math.PI / 2; mesh(cyl(0.022, 0.022, 0.034, 14), metalMat(color), 0, 0, 0.004, p).rotation.x = Math.PI / 2;
  for (const a of [0, Math.PI, -Math.PI / 2]) { const m = mesh(box(KART_RIM - 0.03, 0.028, 0.008), bright, Math.cos(a) * KART_RIM * 0.56, Math.sin(a) * KART_RIM * 0.56, 0.008, p); m.rotation.z = a; }
  mesh(cyl(0.017, 0.028, 0.72, 14), dark, 0, 0, 0.375, at).rotation.x = -Math.PI / 2; mesh(cyl(0.034, 0.034, 0.09, 14), bright, 0, 0, 0.1, at).rotation.x = Math.PI / 2; // the column
  turn.add(packParts(p)); turn.userData.act = true; at.add(turn); at.position.set(0, 0.845, 0.02); at.rotation.x = 0.5; at.userData.turn = turn; return at;
}
// Seats a person in a kart and puts their hands on its wheel. steer: -1 left .. 1 right.
function driveKart(model, kart, steer, time) {
  const w = kart.userData.steer; if (w) w.rotation.z = steer * KART_SEAT.turn;
  if (model.userData.kind !== 'human') return; drivePose(model, time, steer); if (kart.userData.hull) legsAhead(model); if (w) { const d = columnDrop(model); w.parent.position.set(0, 0.845 - d, 0.02 - d * 0.8); } holdWheel(model, w, KART_GRIPS);
}
// In a boat-shaped hull there is no room below the seat: the legs lie stretched out in front, heels on the planks.
function legsAhead(model) {
  const u = model.userData; if (!u.base || !u.base.ids) return; const at = id => u.bones[u.base.ids.indexOf(id)], M = model.matrixWorld, v = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(M); model.updateWorldMatrix(true, true);
  for (const [s, side] of [['R', -1], ['L', 1]]) { const t = at('upLeg' + s), c = at('leg' + s), f = at('foot' + s); if (!t || !c || !f) return; swingBone(t, c, t.getWorldPosition(new THREE.Vector3()).add(v(side * 0.10, 0.10, 1)), 1); swingBone(c, f, c.getWorldPosition(new THREE.Vector3()).add(v(-side * 0.08, -0.20, 1)), 1); }
}
// A driver with lower shoulders sets the column lower: 0 .. 5 cm, measured once per body.
function columnDrop(model) {
  const u = model.userData; if (u.drop !== undefined || u.anim.fade > 0) return u.drop || 0; const a = gripBones(u, 'L').arm; if (!a) return 0; // (not while still sitting down)
  model.updateWorldMatrix(true, true); return (u.drop = clamp((1.03 - model.worldToLocal(a.getWorldPosition(new THREE.Vector3())).y) * 0.38, 0, 0.05));
}
// The driving clip, with the eyes on the road whatever the body, and a glance into the bend.
function drivePose(model, time, steer = 0) {
  const u = model.userData, s = u.head, b = s && s.parent; animateHuman(model, { speed: 0, clip: 'Driving_Loop' }, time); if (!b) return;
  model.updateWorldMatrix(true, true); const m = model.matrixWorld, up = new THREE.Vector3(0, 1, 0).transformDirection(m), left = new THREE.Vector3(1, 0, 0).transformDirection(m), face = new THREE.Vector3(0, 0, 1).transformDirection(s.matrixWorld);
  const nod = new THREE.Quaternion().setFromAxisAngle(left, clamp(Math.asin(clamp(face.dot(up), -1, 1)) + 0.07, -0.6, 0.6)), look = new THREE.Quaternion().setFromAxisAngle(up, -steer * 0.22);
  setWorldQuat(b, look.multiply(nod).multiply(b.getWorldQuaternion(new THREE.Quaternion()))); b.updateMatrixWorld(true);
}
