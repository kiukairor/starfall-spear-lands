// Outposts: one building per planet that you can name from its outline, an armoury stand and a kart shed.
// All are sculpted (js/sculpt.js) as single meshes: one draw call each. Units: 1 = 4 metres. Front towards +Z.

const HUB_OFFSET = { x: 70, y: -385, r: 118 };
const ring3 = (n, f, from = 0) => { for (let i = 0; i < n; i++) f(from + i / n * TAU, i); };

// Haven: a colony hall under a copper dome, with a tall comms mast.
BODIES.hub_haven = { cell: 0.036, hide: 'plaster', sculpt(S) {
  S.bone('b', 0, 0, 0); const W = () => S.paint('#cfc4ae', { rough: 0.8 }), C = () => S.paint('#b06a3a', { rough: 0.42, metal: 0.5 }), D = () => S.paint('#3a3a40', { rough: 0.5, metal: 0.4 }), L = () => S.paint('#ffc878', { glow: 1.6 });
  W(); S.drum('b', [0, 0.3, 0], 0.98, 0.32, 0.04, 0.02); C(); S.ball('b', [0, 0.6, 0], [0.98, 0.62, 0.98], 0.02); S.carve(q => q.cutBlock('b', [0, 0.28, 0], [1.2, 0.33, 1.2], 0.01)); D(); S.hoop('b', [0, 0.62, 0], 0.98, 0.045, 0.01); ring3(8, a => { let p = null; for (let k = 0; k < 5; k++) { const t = k / 4 * 1.45, q = [Math.cos(a + 0.39) * 0.99 * Math.cos(t), 0.61 + 0.63 * Math.sin(t), Math.sin(a + 0.39) * 0.99 * Math.cos(t)]; if (p) S.limb('b', p, q, 0.026, 0.026, 0.01); p = q; } });
  ring3(8, a => { if (Math.sin(a + 0.39) > 0.8) return; L(); S.block('b', [Math.cos(a) * 0.975, 0.36, Math.sin(a) * 0.975], [0.03, 0.12, 0.13], 0.03, 0.004, [0, -a, 0]); });
  W(); S.block('b', [0, 0.33, 0.98], [0.36, 0.36, 0.22], 0.05, 0.03); C(); S.limb('b', [-0.4, 0.7, 1.0], [0.4, 0.7, 1.0], 0.07, 0.07, 0.02); D(); S.block('b', [0, 0.25, 1.17], [0.21, 0.26, 0.05], 0.03, 0.01); L(); S.block('b', [0, 0.25, 1.215], [0.012, 0.22, 0.012], 0.004, 0.002); sides((i, g) => S.ball('b', [g * 0.29, 0.44, 1.21], 0.035, 0.003));
  D(); S.limb('b', [0, 1.15, 0], [0, 2.5, 0], 0.045, 0.014, 0.02); S.limb('b', [-0.24, 1.75, 0], [0.24, 1.75, 0], 0.013, 0.013, 0.01); S.limb('b', [-0.15, 2.05, 0], [0.15, 2.05, 0], 0.012, 0.012, 0.01); W(); S.ball('b', [0.2, 1.52, 0.06], [0.19, 0.19, 0.06], 0.01, [0.3, 0.5, 0]); C(); ring3(3, a => S.limb('b', [Math.cos(a) * 0.3, 1.18, Math.sin(a) * 0.3], [0, 1.5, 0], 0.018, 0.014, 0.01), 0.5);
  W(); S.drum('b', [-1.12, 0.2, 0.42], 0.3, 0.21, 0.03, 0.02); C(); S.ball('b', [-1.12, 0.41, 0.42], [0.31, 0.17, 0.31], 0.01); return {};
} };
// Glacius: a survey station on legs, above the snow, with a great dish.
BODIES.hub_glacius = { cell: 0.036, hide: 'plate', sculpt(S) {
  S.bone('b', 0, 0, 0); const W = () => S.paint('#d6dce2', { rough: 0.4, metal: 0.2 }), O = () => S.paint('#d8672a', { rough: 0.45, metal: 0.2 }), D = () => S.paint('#33383f', { rough: 0.5, metal: 0.5 }), L = () => S.paint('#ffcf8a', { glow: 1.7 });
  W(); S.limb('b', [-0.85, 0.8, 0], [0.85, 0.8, 0], 0.4, 0.4, 0.03); O(); for (const x of [-0.46, 0.46]) S.hoop('b', [x, 0.8, 0], 0.4, 0.04, 0.01, [0, 0, Math.PI / 2]); D(); for (const x of [-0.7, 0, 0.7]) for (const z of [-1, 1]) { S.limb('b', [x, 0.62, z * 0.2], [x * 1.12, 0.02, z * 0.52], 0.045, 0.04, 0.01); S.ball('b', [x * 1.12, 0.02, z * 0.52], [0.12, 0.035, 0.12], 0.01); }
  L(); for (const x of [-0.95, -0.7, -0.24, 0, 0.24, 0.7, 0.95]) S.block('b', [x, 0.88, 0.385], [0.075, 0.055, 0.03], 0.02, 0.003, [-0.2, 0, 0]);
  W(); S.drum('b', [0, 0.72, 0.5], 0.24, 0.3, 0.03, 0.02); O(); S.block('b', [0, 0.7, 0.73], [0.13, 0.22, 0.03], 0.02, 0.005); D(); for (let j = 0; j < 6; j++) S.block('b', [0, 0.4 - j * 0.075, 0.82 + j * 0.09], [0.18, 0.018, 0.05], 0.008, 0.003); sides((i, g) => S.limb('b', [g * 0.18, 0.66, 0.78], [g * 0.18, 0.24, 1.3], 0.014, 0.014, 0.005));
  D(); S.limb('b', [0.55, 1.1, -0.05], [0.55, 1.5, -0.05], 0.1, 0.06, 0.02); W(); S.ball('b', [0.55, 1.78, 0.08], [0.62, 0.62, 0.3], 0.01, [-0.55, 0.35, 0]); S.carve(q => q.cutBall('b', [0.62, 1.88, 0.26], [0.56, 0.56, 0.3])); D(); S.limb('b', [0.55, 1.75, 0.08], [0.72, 2.0, 0.5], 0.02, 0.014, 0.01); O(); S.ball('b', [0.72, 2.0, 0.5], 0.05, 0.005); D(); S.limb('b', [-0.8, 1.15, 0], [-0.8, 1.95, 0], 0.025, 0.01, 0.01); S.limb('b', [-0.92, 1.7, 0], [-0.68, 1.7, 0], 0.01, 0.01, 0.005); return {};
} };
// Verdant: a lodge grown inside a giant hollow tree, lanterns on its boughs.
BODIES.hub_verdant = { cell: 0.038, hide: 'wood', sculpt(S) {
  S.bone('b', 0, 0, 0); const B = () => S.paint('#5e4630', { rough: 0.95 }), M = () => S.paint('#5f8a3a', { rough: 1 }), T = () => S.paint('#8a5f34', { rough: 0.85 }), L = () => S.paint('#ffd070', { glow: 2 });
  B(); S.limb('b', [0, 0, -0.1], [0.05, 1.2, -0.1], 0.72, 0.46, 0.1); S.limb('b', [0.05, 1.2, -0.1], [-0.1, 2.0, -0.12], 0.45, 0.3, 0.1); ring3(9, (a, j) => S.limb('b', [Math.cos(a) * 0.5, 0.34, Math.sin(a) * 0.5 - 0.1], [Math.cos(a) * (1.15 + (j % 3) * 0.12), 0.0, Math.sin(a) * (1.0 + (j % 2) * 0.12) - 0.1], 0.2, 0.05, 0.14), 0.35);
  const boughs = [[-1.15, 2.15, 0.25], [1.05, 2.0, 0.3], [0.55, 2.55, -0.5], [-0.6, 2.65, -0.4]]; for (const q of boughs) S.limb('b', [-0.05, 1.7, -0.1], q, 0.2, 0.07, 0.12); M(); for (const q of boughs) { S.ball('b', [q[0], q[1] + 0.16, q[2]], [0.62, 0.27, 0.56], 0.14); S.ball('b', [q[0] * 1.25, q[1] + 0.02, q[2] + 0.18], [0.34, 0.18, 0.34], 0.14); } S.ball('b', [0, 2.72, 0], [0.7, 0.32, 0.62], 0.14);
  T(); S.drum('b', [0.03, 1.02, -0.08], 0.86, 0.035, 0.015, 0.02); ring3(14, a => S.limb('b', [Math.cos(a) * 0.82, 1.03, Math.sin(a) * 0.82 - 0.08], [Math.cos(a) * 0.82, 1.25, Math.sin(a) * 0.82 - 0.08], 0.014, 0.014, 0.005)); S.hoop('b', [0.03, 1.25, -0.08], 0.82, 0.018, 0.005);
  S.cutBall('b', [0, 0.32, 0.72], [0.26, 0.42, 0.34], 0.06); T(); S.hoop('b', [0, 0.36, 0.66], 0.3, 0.05, 0.03, [Math.PI / 2 - 0.1, 0, 0]); L(); S.block('b', [0, 0.3, 0.42], [0.19, 0.3, 0.02], 0.05, 0.004); S.ball('b', [0.3, 1.4, 0.32], [0.09, 0.12, 0.06], 0.004); S.ball('b', [-0.26, 1.48, 0.33], [0.08, 0.11, 0.06], 0.004);
  for (const [x, y, z] of [[-1.2, 1.6, 0.5], [1.1, 1.5, 0.5], [-0.72, 1.75, 0.55], [0.7, 1.72, 0.62]]) { T(); S.limb('b', [x, y, z], [x, y + 0.42, z - 0.12], 0.008, 0.008, 0.003); L(); S.ball('b', [x, y - 0.05, z], [0.065, 0.085, 0.065], 0.003); } return {};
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
  S.bone('b', 0, 0, 0); const K = () => S.paint('#5a5668', { rough: 0.9 }), R = () => S.paint('#2c2a40', { rough: 0.5, metal: 0.3 }), I = () => S.paint('#8a6a3a', { rough: 0.35, metal: 0.8 }), L = () => S.paint('#ffb050', { glow: 2.4 });
  K(); S.drum('b', [0, 0.16, 0], 0.86, 0.16, 0.04, 0.03); S.limb('b', [0, 0.2, 0], [0, 2.1, 0], 0.56, 0.3, 0.04); ring3(6, a => { S.limb('b', [Math.cos(a) * 0.84, 0.1, Math.sin(a) * 0.84], [Math.cos(a) * 0.46, 1.05, Math.sin(a) * 0.46], 0.1, 0.05, 0.05); S.limb('b', [Math.cos(a) * 0.84, 0.3, Math.sin(a) * 0.84], [Math.cos(a) * 0.84, 0.72, Math.sin(a) * 0.84], 0.075, 0.004, 0.03); }, 0.52);
  S.drum('b', [0, 2.14, 0], 0.46, 0.05, 0.02, 0.03); I(); ring3(8, a => S.limb('b', [Math.cos(a) * 0.35, 2.2, Math.sin(a) * 0.35], [Math.cos(a) * 0.35, 2.68, Math.sin(a) * 0.35], 0.022, 0.022, 0.006)); S.hoop('b', [0, 2.34, 0], 0.42, 0.014, 0.004); L(); S.ball('b', [0, 2.44, 0], [0.19, 0.24, 0.19], 0.01); R(); S.limb('b', [0, 2.7, 0], [0, 3.35, 0], 0.5, 0.01, 0.02); I(); S.ball('b', [0, 3.36, 0], 0.045, 0.01);
  L(); for (const [a, y, r] of [[1.0, 1.0, 0.44], [1.9, 1.35, 0.4], [1.35, 1.7, 0.35]]) S.block('b', [Math.cos(a) * r, y, Math.sin(a) * r], [0.045, 0.12, 0.04], 0.03, 0.004, [0, Math.PI / 2 - a, 0]); S.block('b', [0, 0.46, 0.57], [0.11, 0.22, 0.03], 0.05, 0.004); R(); S.limb('b', [0, 0.86, 0.52], [0, 0.68, 0.86], 0.24, 0.05, 0.03); I(); sides((i, g) => { S.limb('b', [g * 0.36, 0.3, 0.92], [g * 0.36, 0.86, 0.92], 0.022, 0.018, 0.005); }); L(); sides((i, g) => S.ball('b', [g * 0.36, 0.92, 0.92], [0.055, 0.075, 0.055], 0.003)); return {};
} };
// Pyra: a dug-in wedge of armour, with a siege gun pointed at the Gate.
BODIES.hub_pyra = { cell: 0.036, hide: 'plate', sculpt(S) {
  S.bone('b', 0, 0, 0); const A = () => S.paint('#5f5a50', { rough: 0.6, metal: 0.3 }), O = () => S.paint('#9a4a22', { rough: 0.55, metal: 0.3 }), D = () => S.paint('#26262a', { rough: 0.5, metal: 0.6 }), L = () => S.paint('#ffa04a', { glow: 1.8 });
  A(); S.block('b', [0, 0.3, -0.1], [1.12, 0.3, 0.7], 0.06, 0.02); S.block('b', [0, 0.32, 0.6], [1.0, 0.3, 0.2], 0.05, 0.08, [-0.55, 0, 0]); sides((i, g) => S.block('b', [g * 1.12, 0.28, -0.05], [0.18, 0.3, 0.62], 0.05, 0.06, [0, 0, g * 0.5])); S.block('b', [0, 0.72, -0.2], [0.66, 0.16, 0.46], 0.05, 0.03); O(); S.block('b', [0, 0.9, -0.2], [0.56, 0.035, 0.4], 0.02, 0.01); sides((i, g) => S.block('b', [g * 0.82, 0.615, 0.0], [0.1, 0.02, 0.5], 0.01, 0.005));
  L(); S.block('b', [0, 0.74, 0.262], [0.5, 0.03, 0.012], 0.008, 0.003); sides((i, g) => S.block('b', [g * 0.66, 0.36, 0.77], [0.15, 0.025, 0.02], 0.008, 0.003, [-0.55, 0, 0])); D(); S.block('b', [0, 0.27, 0.86], [0.24, 0.29, 0.1], 0.04, 0.02); O(); S.block('b', [0, 0.55, 0.92], [0.28, 0.03, 0.12], 0.015, 0.005);
  D(); S.drum('b', [0.1, 1.0, -0.25], 0.36, 0.09, 0.02, 0.01); A(); S.ball('b', [0.1, 1.2, -0.25], [0.34, 0.24, 0.4], 0.04); D(); S.limb('b', [0.1, 1.24, -0.05], [0.1, 1.95, 1.3], 0.11, 0.075, 0.01); S.limb('b', [0.1, 1.84, 1.1], [0.1, 1.98, 1.36], 0.12, 0.12, 0.01); O(); S.limb('b', [0.1, 1.36, 0.17], [0.1, 1.52, 0.48], 0.145, 0.135, 0.01); D(); for (const x of [-0.8, -0.62]) S.limb('b', [x, 0.5, -0.5], [x, 1.5, -0.55], 0.07, 0.06, 0.01); S.paint('#ff7a2a', { glow: 1.6 }); for (const x of [-0.8, -0.62]) S.ball('b', [x, 1.56, -0.55], [0.05, 0.02, 0.05], 0.003);
  S.paint('#8a7a58', { rough: 1 }); sides((i, g) => { for (let j = 0; j < 9; j++) S.ball('b', [g * (0.55 + (j % 5) * 0.2 + (j > 4 ? 0.1 : 0)), j > 4 ? 0.2 : 0.075, 1.18], [0.115, 0.075, 0.075], 0.02); }); return {};
} };
// The armoury: a dark stone stand, a tilted screen, two spears crossed over a shield. In metres.
BODIES.armory = { cell: 0.026, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const K = () => S.paint('#3c4048', { rough: 0.6, metal: 0.4 }), B = () => S.paint('#b98a44', { rough: 0.32, metal: 0.8 }), W = () => S.paint('#6b4a2e', { rough: 0.7 }), E = () => S.paint('#c8ced6', { rough: 0.25, metal: 0.9 });
  K(); S.drum('b', [0, 0.09, 0], 1.05, 0.1, 0.03, 0.02); B(); S.hoop('b', [0, 0.19, 0], 0.97, 0.022, 0.006); K(); S.limb('b', [0, 0.15, -0.12], [0, 1.0, -0.1], 0.3, 0.2, 0.08); S.block('b', [0, 1.2, 0.12], [0.64, 0.42, 0.045], 0.04, 0.05, [-0.42, 0, 0]); B(); for (const y of [-0.43, 0.43]) S.limb('b', [-0.6, 1.2 + y * 0.91, 0.12 - y * 0.41], [0.6, 1.2 + y * 0.91, 0.12 - y * 0.41], 0.022, 0.022, 0.006);
  sides((i, g) => { W(); S.limb('b', [g * -0.72, 0.25, -0.42], [g * 0.72, 2.45, -0.42], 0.026, 0.024, 0.004); E(); S.limb('b', [g * 0.735, 2.47, -0.42], [g * 0.86, 2.66, -0.42], 0.066, 0.01, 0.01); S.limb('b', [g * 0.72, 2.45, -0.42], [g * 0.9, 2.72, -0.42], 0.03, 0.006, 0.01); B(); S.ball('b', [g * 0.715, 2.44, -0.42], 0.045, 0.01); }); K(); S.ball('b', [0, 1.95, -0.36], [0.34, 0.38, 0.09], 0.01); B(); S.hoop('b', [0, 1.95, -0.34], 0.34, 0.03, 0.01, [Math.PI / 2, 0, 0]); S.block('b', [0, 1.95, -0.26], [0.085, 0.085, 0.03], 0.012, 0.008, [0, 0, 0.785]); return {};
} };
// Kart shed: a canvas roof on a steel frame, tools on the wall. In metres.
BODIES.shed = { cell: 0.032, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const K = () => S.paint('#454a52', { rough: 0.5, metal: 0.5 }), C = () => S.paint('#b4552c', { rough: 0.9 }), Y = () => S.paint('#d09a3a', { rough: 0.5, metal: 0.2 });
  S.paint('#55524c', { rough: 0.9 }); S.block('b', [0, 0.03, 0], [1.75, 0.05, 1.6], 0.02, 0.01); Y(); sides((i, g) => S.block('b', [g * 1.55, 0.082, 0.1], [0.045, 0.008, 1.3], 0.004, 0.002)); K(); for (const z of [-1.4, 1.2]) sides((i, g) => S.limb('b', [g * 1.65, 0.05, z], [g * 1.65, 2.2, z], 0.06, 0.055, 0.02)); for (const z of [-1.4, 1.2]) S.limb('b', [-1.65, 2.2, z], [1.65, 2.2, z], 0.05, 0.05, 0.03);
  C(); for (let j = 0; j < 9; j++) { const a = (j / 8 - 0.5) * 2.0; S.block('b', [Math.sin(a) * 2.02, 1.12 + Math.cos(a) * 1.5, -0.1], [0.27, 0.03, 1.55], 0.02, 0.05, [0, 0, -a * 0.86]); } K(); S.block('b', [0, 1.05, -1.45], [1.6, 0.75, 0.04], 0.02, 0.01); Y(); S.block('b', [0.75, 1.3, -1.38], [0.42, 0.28, 0.03], 0.02, 0.01); K(); for (let j = 0; j < 4; j++) S.limb('b', [0.48 + j * 0.18, 1.15, -1.33], [0.48 + j * 0.18, 1.42 + (j % 2) * 0.06, -1.33], 0.022, 0.03, 0.01); C(); S.block('b', [-0.95, 0.35, -1.15], [0.36, 0.3, 0.22], 0.03, 0.01); sides((i, g) => { S.paint('#1c1c1e', { rough: 0.9 }); }); for (let j = 0; j < 3; j++) S.hoop('b', [1.2, 0.16 + j * 0.19, -1.0], 0.24, 0.095, 0.02); S.paint('#ffd49a', { glow: 1.7 }); S.limb('b', [-0.5, 2.1, 0.0], [0.5, 2.1, 0.0], 0.035, 0.035, 0.004); return {};
} };

function sculptedProp(name, scale = 1) {
  const sc = buildSculpt(name), m = new THREE.Mesh(sc.geometry, sculptMaterial(sc.def.hide));
  m.scale.setScalar(scale); m.castShadow = m.receiveShadow = true;
  return m;
}
function buildHub(planet) {
  const z = outpostOf(planet.id), m = sculptedProp('hub_' + planet.id, 4);
  m.position.set((z.cx + HUB_OFFSET.x) / PX, 0, (z.cy + HUB_OFFSET.y) / PX);
  m.rotation.y = -0.12;
  R.world.add(m); R.hub = m;
}
// The armoury stand of a sector: lit when it is open to you, dark and barred until you hold the sector.
makeTerminal = function (owned) {
  const g = new THREE.Group();
  g.add(sculptedProp('armory'));
  const s = mesh(new THREE.PlaneGeometry(1.1, 0.66), terminalScreen(owned), 0, 1.222, 0.17, g); s.rotation.x = -0.42; s.castShadow = false;
  const holo = pivot(0, 2.9, 0, g); holo.visible = false; g.userData.holo = holo;
  return g;
};
makeGarage = function () { const g = new THREE.Group(); g.add(sculptedProp('shed')); return g; };

// Every outpost stands on its own planet's ground, among that planet's things.
(function () {
  const O = {
    haven: { ground: '#5f8a48', ground2: '#6f9a52', fog: '#c8ecff', kind: 'grass', grass: { base: '#3f7a2e', tip: '#7fb24e', density: 0.7 }, decor: { tree: 4, bush: 4, flower: 4, hex_crate: 2, neon_lamp: 2, solar_panel: 1, grass: 4 }, weather: 'leaves' },
    glacius: { ground: '#d2dde8', ground2: '#c4d2e0', fog: '#e8f0ff', kind: 'snow', decor: { snowpine: 5, rock: 2, hex_crate: 2, neon_lamp: 2, antenna: 1, ice_crystal: 1 }, weather: 'snow' },
    verdant: { ground: '#33682e', ground2: '#3f7836', fog: '#a0d0a0', kind: 'grass', grass: { base: '#1e5222', tip: '#5aa040', density: 0.8 }, decor: { palm: 3, fern: 6, bush: 4, flower: 3, neon_lamp: 1, hex_crate: 1 }, weather: 'leaves' },
    kesh: { ground: '#d8c07a', ground2: '#e4cc88', fog: '#f0e0b0', kind: 'sand', decor: { tent: 3, cactus: 3, barrel: 2, rock: 2, neon_lamp: 1, hex_crate: 1 }, weather: 'sand' },
    nocturne: { ground: '#45434a', ground2: '#393640', fog: '#4a4a6a', kind: 'rock', grass: { base: '#2e2a38', tip: '#6a5a7a', density: 0.3 }, decor: { deadtree: 4, neon_lamp: 4, fence: 2, rock: 2, tombstone: 1 }, weather: 'void' },
    pyra: { ground: '#43322c', ground2: '#523c36', fog: '#6a3a2a', kind: 'rock', decor: { rock: 4, barrier: 4, hex_crate: 3, barrel: 2, neon_lamp: 1 }, weather: 'embers' },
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
  P(); S.block('b', [0, 0.9, -1.0], [0.6, 0.022, 0.16], 0.014, 0.01, [0.16, 0, 0]); sides((i, g) => S.block('b', [g * 0.6, 0.86, -1.0], [0.018, 0.11, 0.18], 0.012, 0.008)); K(); S.block('b', [0, 0.56, -0.42], [0.22, 0.28, 0.06], 0.05, 0.02, [-0.18, 0, 0]); S.block('b', [0, 0.32, -0.12], [0.22, 0.05, 0.26], 0.04, 0.02); M(); S.block('b', [0, 0.48, -0.72], [0.17, 0.12, 0.14], 0.03, 0.01); for (let j = 0; j < 4; j++) S.block('b', [0, 0.6, -0.82 + j * 0.065], [0.15, 0.03, 0.016], 0.006, 0.004);
  K(); S.limb('b', [0, 0.42, 0.62], [0, 0.68, 0.42], 0.022, 0.02, 0.008); S.hoop('b', [0, 0.69, 0.41], 0.145, 0.02, 0.006, [-0.9, 0, 0]); return {};
} });
const makeKartWheels = makeKartModel;
makeKartModel = function (color) {
  const old = makeKartWheels(color), g = new THREE.Group(), id = 'kart_' + color;
  BODIES[id] = BODIES[id] || kartBody(color);
  g.add(sculptedProp(id));
  const { wheels, flames } = old.userData;
  for (const o of [...wheels, ...flames]) g.add(o);
  for (const f of flames) f.position.y = 0.5;
  g.userData = { wheels, flames };
  return g;
};
