// The bodies: every creature, machine and monster, sculpted with the tool in sculpt.js.
// Measures are metres at scale 1; bodies face +Z and side 0 is their right hand (-X).

const BODIES = {};
const sides = f => { for (const i of [0, 1]) f(i, i ? 1 : -1); };

// Joints of a two-legged body. o: hip, chest, head heights, shoulder / elbow / hand / knee / ankle positions (right side mirrored).
function bipedBones(S, o) {
  S.bone('hips', 0, o.hip, o.hipZ || 0).bone('chest', 0, o.chest, o.chestZ || 0, 'hips').bone('head', 0, o.head[0], o.head[1], 'chest');
  sides((i, g) => {
    const m = p => [p[0] * g, p[1], p[2]];
    S.bone('armU' + i, ...m(o.sh), 'chest').bone('armF' + i, ...m(o.el), 'armU' + i).bone('hand' + i, ...m(o.ha), 'armF' + i);
    S.bone('legU' + i, ...m(o.lg), 'hips').bone('legL' + i, ...m(o.kn), 'legU' + i).bone('foot' + i, ...m(o.an), 'legL' + i);
  });
  return o.lg[1];
}
// A fist closed around the grip axis (Z through the hand): palm outside, fingers and thumb wrapped round.
function fist(S, i, g, r = 1, k = 0.014) {
  const [x, y, z] = S.at('hand' + i), b = 'hand' + i;
  S.ball(b, [x + g * 0.03 * r, y + 0.012 * r, z], [0.026 * r, 0.046 * r, 0.05 * r], 0.03);
  for (let f = 0; f < 4; f++) {
    const zz = z + (f - 1.5) * 0.026 * r;
    S.limb(b, [x + g * 0.028 * r, y - 0.034 * r, zz], [x - g * 0.02 * r, y - 0.034 * r, zz], 0.015 * r, 0.014 * r, k);
    S.limb(b, [x - g * 0.02 * r, y - 0.034 * r, zz], [x - g * 0.033 * r, y + 0.004 * r, zz], 0.014 * r, 0.013 * r, k);
  }
  S.limb(b, [x + g * 0.014 * r, y + 0.04 * r, z + 0.03 * r], [x - g * 0.03 * r, y + 0.024 * r, z + 0.012 * r], 0.017 * r, 0.014 * r, k);
}
// An open hand with claws. n fingers, len, claw colour already painted by the caller through paintClaw.
function claw(S, i, g, r, paintSkin, paintClaw, n = 3) {
  const [x, y, z] = S.at('hand' + i), b = 'hand' + i;
  paintSkin(); S.ball(b, [x, y, z], [0.05 * r, 0.06 * r, 0.045 * r], 0.04);
  for (let f = 0; f < n; f++) {
    const a = (f - (n - 1) / 2) * 0.55, dx = Math.sin(a) * g;
    paintSkin(); S.limb(b, [x + dx * 0.04 * r, y - 0.04 * r, z + 0.01], [x + dx * 0.11 * r, y - 0.12 * r, z + 0.03 * r], 0.022 * r, 0.017 * r, 0.02);
    paintClaw(); S.limb(b, [x + dx * 0.11 * r, y - 0.12 * r, z + 0.03 * r], [x + dx * 0.12 * r, y - 0.2 * r, z + 0.075 * r], 0.017 * r, 0.004, 0.008);
  }
  paintSkin(); S.limb(b, [x - g * 0.03 * r, y - 0.01, z + 0.02], [x - g * 0.07 * r, y - 0.05 * r, z + 0.07 * r], 0.02 * r, 0.015 * r, 0.02);
}

// ---------- Machines ----------

// A salvage bot: a diving-bell head sunk in a barrel chest, one shoulder plated with a road sign's worth of scrap.
function scrapBody(S, o) {
  const main = o.main, second = o.second, dark = '#2a2a2c', st = '#7c7f82';
  const leg = bipedBones(S, { hip: 0.74, chest: 0.95, head: [1.25, 0.05], sh: [0.27, 1.18, 0], el: [0.42, 0.95, -0.02], ha: [0.5, 0.7, 0.02], lg: [0.13, 0.7, 0], kn: [0.16, 0.4, 0.07], an: [0.16, 0.1, -0.02] });
  const P = (c, r = 0.55, m = 0.25) => S.paint(c, { rough: r, metal: m });
  P(dark, 0.6, 0.5); S.drum('hips', [0, 0.77, 0], 0.13, 0.07, 0.02); S.ball('hips', [0, 0.7, 0], [0.17, 0.08, 0.11], 0.03);
  P(main); S.block('chest', [0, 1.05, 0.0], [0.23, 0.19, 0.17], 0.09, 0.02); S.block('chest', [0, 0.92, 0.02], [0.17, 0.09, 0.14], 0.05, 0.03);
  P(second); S.block('chest', [0, 1.19, -0.02], [0.2, 0.05, 0.15], 0.03, 0.012); S.hoop('chest', [0, 1.225, 0.04], 0.125, 0.022, 0.008);
  P(dark, 0.6, 0.5); S.cutBlock('chest', [0, 1.02, 0.19], [0.11, 0.075, 0.05], 0.012);
  for (let j = -1; j <= 1; j++) S.block('chest', [0, 1.02 + j * 0.043, 0.158], [0.105, 0.011, 0.012], 0.005, 0.003, [0.5, 0, 0]);
  S.paint(o.eye, { glow: 1.6, rough: 0.4 }); S.ball('chest', [0.15, 1.13, 0.155], 0.02, 0.003);
  P(second); S.drum('chest', [-0.09, 1.12, -0.2], 0.055, 0.13, 0.02); S.drum('chest', [0.09, 1.09, -0.2], 0.055, 0.1, 0.02); // tanks
  P(dark, 0.6, 0.5); S.limb('chest', [-0.09, 1.25, -0.2], [-0.12, 1.36, -0.23], 0.022, 0.026, 0.006);
  // Head: a helmet with one big lens under a brow plate.
  P(main); S.ball('head', [0, 1.35, 0.05], [0.125, 0.125, 0.125], 0.02); S.block('head', [0, 1.29, 0.05], [0.1, 0.05, 0.1], 0.03, 0.02);
  P(second); S.block('head', [0, 1.43, 0.12], [0.1, 0.018, 0.07], 0.012, 0.008, [0.35, 0, 0]);
  P(dark, 0.5, 0.6); S.drum('head', [0.012, 1.36, 0.165], 0.074, 0.03, 0.01, 0.008, [Math.PI / 2, 0, 0]);
  S.cutBall('head', [0.012, 1.36, 0.215], [0.055, 0.055, 0.03], 0.004);
  S.paint(o.eye, { glow: 3.0, rough: 0.2 }); S.block('head', [0.012, 1.352, 0.19], [0.052, 0.009, 0.012], 0.004, 0.002); // one dim slit
  P(st, 0.4, 0.8); S.limb('head', [-0.1, 1.42, 0], [-0.13, 1.6, -0.05], 0.011, 0.006, 0.006); S.drum('head', [0.125, 1.35, 0.04], 0.04, 0.018, 0.008, 0.004, [0, 0, Math.PI / 2]);
  sides((i, g) => {
    const b = 'armU' + i, f = 'armF' + i;
    P(dark, 0.6, 0.5); S.ball(b, [g * 0.27, 1.18, 0], 0.07, 0.01);
    P(st, 0.4, 0.8); S.limb(b, [g * 0.29, 1.15, 0], [g * 0.42, 0.95, -0.02], 0.032, 0.03, 0.01);
    P(dark, 0.6, 0.5); S.ball(f, [g * 0.42, 0.95, -0.02], 0.048, 0.008);
    P(main); S.limb(f, [g * 0.435, 0.9, -0.01], [g * 0.485, 0.76, 0.012], 0.05, 0.062, 0.012); S.hoop(f, [g * 0.487, 0.752, 0.013], 0.055, 0.014, 0.006, [0.1, 0, g * 0.33]);
    P(dark, 0.55, 0.5); fist(S, i, g, 1.05, 0.008);
    // The big plate sits on the weapon side only.
    if (!i) { P(second); S.ball(b, [g * 0.31, 1.22, 0], [0.13, 0.1, 0.15], 0.01, [0, 0, 0.5]); S.carve(q => q.cutBlock(b, [g * 0.24, 1.09, 0], [0.16, 0.1, 0.3], 0.02, 0.01, [0, 0, 0.5])); }
    else { P(main); S.block(b, [g * 0.31, 1.24, 0], [0.075, 0.025, 0.08], 0.018, 0.008, [0, 0, -0.45]); }
    P(dark, 0.6, 0.5); S.ball('legU' + i, [g * 0.13, 0.7, 0], 0.07, 0.02);
    P(st, 0.4, 0.8); S.limb('legU' + i, [g * 0.13, 0.66, 0.01], [g * 0.16, 0.42, 0.07], 0.036, 0.034, 0.012);
    P(main); S.block('legU' + i, [g * 0.155, 0.56, 0.065], [0.052, 0.09, 0.03], 0.02, 0.01, [-0.25, 0, 0]);
    P(dark, 0.6, 0.5); S.drum('legL' + i, [g * 0.16, 0.4, 0.07], 0.052, 0.05, 0.012, 0.006, [0, 0, Math.PI / 2]);
    P(second); S.limb('legL' + i, [g * 0.16, 0.35, 0.05], [g * 0.16, 0.14, -0.01], 0.05, 0.068, 0.012);
    P(st, 0.4, 0.8); S.limb('legL' + i, [g * 0.16, 0.36, -0.03], [g * 0.16, 0.12, -0.07], 0.017, 0.017, 0.004);
    P(dark, 0.7, 0.4); S.block('foot' + i, [g * 0.16, 0.05, 0.045], [0.07, 0.045, 0.125], 0.03, 0.012); S.block('foot' + i, [g * 0.16, 0.09, -0.02], [0.05, 0.05, 0.05], 0.025, 0.012);
  });
  return leg;
}
BODIES.scrap_bot = { cell: 0.0135, soft: 0.022, hide: 'metal', sculpt: S => ({ type: 'biped', stance: 'one', leg: scrapBody(S, { main: '#6b3f26', second: '#3f2c24', eye: '#ff2f14' }), height: 1.62, hunch: 0.36, crouch: 0.17, stride: 0.6, gait: 1.25 }) };

// A sentry: narrow, upright, visored; built in a factory, not in a scrapyard.
BODIES.sentry_bot = { cell: 0.015, soft: 0.022, hide: 'metal', sculpt(S) {
  const W = '#d5dde4', D = '#2b3340', M = '#7e93a8', E = '#58d6ff';
  const leg = bipedBones(S, { hip: 1.0, chest: 1.22, head: [1.66, 0.02], sh: [0.3, 1.52, 0], el: [0.42, 1.22, -0.02], ha: [0.5, 0.94, 0.03], lg: [0.13, 0.96, 0], kn: [0.15, 0.53, 0.06], an: [0.15, 0.11, -0.03] });
  const P = (c, r = 0.42, m = 0.15) => S.paint(c, { rough: r, metal: m });
  P(D, 0.5, 0.5); S.block('hips', [0, 1.0, 0], [0.13, 0.08, 0.1], 0.04); S.limb('hips', [0, 1.0, 0], [0, 1.18, 0], 0.075, 0.08, 0.03);
  P(W); S.block('chest', [0, 1.42, 0.0], [0.24, 0.15, 0.15], 0.07, 0.02); S.block('chest', [0, 1.4, 0.13], [0.16, 0.12, 0.06], 0.045, 0.012, [-0.2, 0, 0]); S.block('chest', [0, 1.24, 0.02], [0.13, 0.06, 0.11], 0.04, 0.03);
  P(M); S.block('chest', [0, 1.44, -0.18], [0.17, 0.17, 0.07], 0.03, 0.01);
  S.paint(E, { glow: 2.4 }); S.block('chest', [0, 1.41, 0.196], [0.045, 0.012, 0.01], 0.006, 0.002); for (const s of [-1, 1]) S.block('chest', [s * 0.1, 1.5, -0.25], [0.012, 0.08, 0.008], 0.005, 0.002);
  P(D, 0.5, 0.5); S.limb('head', [0, 1.58, 0], [0, 1.68, 0.01], 0.055, 0.05, 0.02);
  P(W); S.block('head', [0, 1.78, 0.02], [0.095, 0.1, 0.13], 0.055, 0.01); P(M); S.block('head', [0, 1.88, -0.02], [0.03, 0.03, 0.12], 0.015, 0.012);
  P(D, 0.2, 0.7); S.block('head', [0, 1.775, 0.13], [0.085, 0.032, 0.035], 0.02, 0.004); S.paint(E, { glow: 3.2 }); S.block('head', [0, 1.775, 0.163], [0.07, 0.009, 0.008], 0.005, 0.002);
  sides((i, g) => {
    P(D, 0.5, 0.5); S.ball('armU' + i, [g * 0.3, 1.52, 0], 0.075, 0.01); S.limb('armU' + i, [g * 0.31, 1.48, 0], [g * 0.42, 1.22, -0.02], 0.045, 0.04, 0.01); S.ball('armF' + i, [g * 0.42, 1.22, -0.02], 0.055, 0.006);
    P(W); S.ball('armU' + i, [g * 0.345, 1.55, 0], [0.1, 0.11, 0.12], 0.008, [0, 0, g * -0.35]); S.block('armF' + i, [g * 0.46, 1.09, 0.0], [0.05, 0.11, 0.058], 0.028, 0.008, [0, 0, g * 0.28]);
    P(D, 0.55, 0.5); fist(S, i, g, 1.05, 0.008);
    S.ball('legU' + i, [g * 0.13, 0.96, 0], 0.08, 0.02); S.limb('legU' + i, [g * 0.135, 0.92, 0], [g * 0.15, 0.55, 0.05], 0.05, 0.045, 0.01);
    P(W); S.limb('legU' + i, [g * 0.145, 0.84, 0.035], [g * 0.15, 0.66, 0.06], 0.075, 0.058, 0.01);
    P(M); S.ball('legL' + i, [g * 0.15, 0.53, 0.075], [0.062, 0.075, 0.06], 0.006);
    P(W); S.limb('legL' + i, [g * 0.15, 0.42, 0.03], [g * 0.15, 0.18, -0.02], 0.068, 0.052, 0.012);
    P(D, 0.6, 0.4); S.block('foot' + i, [g * 0.15, 0.05, 0.05], [0.06, 0.05, 0.14], 0.035, 0.015);
  });
  return { type: 'biped', stance: 'rifle', leg, height: 1.95, crouch: 0.06, stride: 0.55 };
} };

// A scout drone: a heavy camera eye in a cracked shell, two ducted fans, a slung gun.
BODIES.drone = { cell: 0.0115, soft: 0.02, hide: 'metal', sculpt(S) {
  S.bone('body', 0, 0.25, 0).bone('gun', 0, 0.1, 0.02, 'body');
  const P = (c, r = 0.5, m = 0.2) => S.paint(c, { rough: r, metal: m }), D = '#26282c';
  P('#4e5254'); S.ball('body', [0, 0.27, -0.02], [0.21, 0.15, 0.24], 0.02); S.cutBlock('body', [0, 0.27, 0.27], [0.3, 0.3, 0.07], 0.01);
  P('#5a3424'); S.block('body', [0, 0.4, -0.05], [0.09, 0.025, 0.17], 0.015, 0.012, [0.08, 0, 0]); S.block('body', [0, 0.34, -0.25], [0.012, 0.1, 0.09], 0.008, 0.01, [0.5, 0, 0]);
  P(D, 0.45, 0.6); S.drum('body', [0, 0.26, 0.2], 0.128, 0.045, 0.02, 0.008, [Math.PI / 2, 0, 0]); S.cutBall('body', [0, 0.26, 0.28], [0.098, 0.098, 0.05], 0.006);
  S.paint('#ff4a2a', { glow: 3 }); S.ball('body', [0, 0.26, 0.225], [0.066, 0.066, 0.03], 0.002);
  sides((i, g) => {
    P(D, 0.5, 0.5); S.limb('body', [g * 0.16, 0.3, -0.02], [g * 0.36, 0.33, -0.02], 0.032, 0.026, 0.012);
    P('#4e5254'); S.hoop('body', [g * 0.47, 0.34, -0.02], 0.145, 0.028, 0.012); P(D, 0.5, 0.5); S.drum('body', [g * 0.47, 0.34, -0.02], 0.03, 0.03, 0.01); S.limb('body', [g * 0.33, 0.33, -0.02], [g * 0.61, 0.33, -0.02], 0.009, 0.009, 0.006);
  });
  P(D, 0.45, 0.6); S.block('gun', [0, 0.1, 0.06], [0.045, 0.04, 0.1], 0.018); S.limb('gun', [0, 0.1, 0.12], [0, 0.1, 0.33], 0.019, 0.016, 0.006); S.limb('gun', [0, 0.13, 0.0], [0, 0.2, -0.02], 0.022, 0.03, 0.01);
  S.paint('#ff6a3a', { glow: 1.6 }); S.ball('gun', [0, 0.1, 0.335], 0.012, 0.002);
  return { type: 'drone', height: 0.6, extra(u) {
    u.rotors = [-1, 1].map(g => { const r = pivot(g * 0.47, 0.09, -0.02, u.bones.body); r.userData.g = g; for (const a of [0, Math.PI / 2]) { const q = mesh(box(0.27, 0.005, 0.03), mat('#1a1c20', { rough: 0.6 }), 0, 0, 0, r); q.rotation.y = a; q.castShadow = false; } return r; });
  } };
} };

// The walking wreck: a furnace on legs. Used by the Breaker, the Mech Walker and the Scrap Titan.
function mechBody(S, o) {
  const P = (c, r = 0.55, m = 0.25) => S.paint(c, { rough: r, metal: m }), D = '#262628', T = '#84878a', X = Math.PI / 2;
  S.bone('hips', 0, 1.25, 0).bone('torso', 0, 1.42, 0, 'hips').bone('head', 0, 2.1, 0.42, 'torso');
  sides((i, g) => {
    S.bone('armU' + i, g * 0.78, 1.98, 0.02, 'torso').bone('armF' + i, g * 0.96, 1.5, -0.02, 'armU' + i);
    S.bone('legU' + i, g * 0.36, 1.2, 0, 'hips').bone('legL' + i, g * 0.42, 0.72, 0.3, 'legU' + i).bone('foot' + i, g * 0.42, 0.16, -0.06, 'legL' + i);
  });
  for (let j = 0; j < 3; j++) S.bone('fin0' + j, -0.99 + Math.sin(j * TAU3) * 0.15, 0.82, Math.cos(j * TAU3) * 0.15, 'armF0');
  S.bone('spin', 1.0, 0.9, 0.0, 'armF1');
  P(D, 0.6, 0.5); S.block('hips', [0, 1.2, 0], [0.34, 0.12, 0.2], 0.06); S.drum('hips', [0, 1.36, 0], 0.26, 0.09, 0.03, 0.02); P(o.second); S.block('hips', [0, 1.14, 0.18], [0.13, 0.17, 0.05], 0.03, 0.01, [-0.15, 0, 0]);
  // Torso: a boiler on its side with an armoured prow; the furnace shows between the bars.
  P(o.main); S.block('torso', [0, 1.85, 0.0], [0.56, 0.36, 0.44], 0.2, 0.03); S.block('torso', [0, 1.66, 0.3], [0.4, 0.2, 0.22], 0.08, 0.04, [0.25, 0, 0]);
  S.drum('torso', [0, 1.95, -0.42], 0.33, 0.42, 0.06, 0.03, [0, 0, X]);
  P(o.second); for (const x of [-0.3, 0, 0.3]) S.hoop('torso', [x, 1.95, -0.42], 0.33, 0.028, 0.01, [0, 0, X]);
  S.block('torso', [0, 2.2, 0.08], [0.44, 0.045, 0.34], 0.03, 0.012, [0.12, 0, 0]); S.block('torso', [-0.36, 1.98, 0.42], [0.14, 0.17, 0.03], 0.02, 0.006, [-0.1, -0.35, 0.08]);
  P(D, 0.7, 0.4); S.cutBall('torso', [0, 1.78, 0.52], [0.27, 0.24, 0.2], 0.02);
  S.paint(o.hot, { glow: 2.6 }); S.ball('torso', [0, 1.78, 0.36], [0.23, 0.2, 0.09], 0.004);
  P(D, 0.6, 0.6); for (let j = -2; j <= 2; j++) S.limb('torso', [j * 0.095, 1.58, 0.53], [j * 0.095, 2.0, 0.5], 0.02, 0.02, 0.004); S.hoop('torso', [0, 1.78, 0.49], 0.265, 0.034, 0.01, [X, 0, 0]);
  for (const [x, h, r] of [[-0.3, 0.62, 0.075], [-0.1, 0.42, 0.06], [0.3, 0.75, 0.085]]) { P(D, 0.75, 0.4); S.limb('torso', [x, 2.2, -0.42], [x * 1.1, 2.2 + h, -0.62], r * 0.8, r, 0.012); P(o.second); S.hoop('torso', [x * 1.08, 2.2 + h * 0.85, -0.59], r, 0.018, 0.004, [-0.3, 0, 0]); }
  S.paint(o.hot, { glow: 1.2 }); for (const s of [-1, 1]) S.block('torso', [s * 0.47, 1.7, 0.33], [0.05, 0.014, 0.012], 0.006, 0.002, [0, s * 0.6, 0]);
  // Head: a wedge between the shoulders, one eye slit.
  P(D, 0.6, 0.5); S.limb('head', [0, 2.12, 0.25], [0, 2.2, 0.42], 0.12, 0.1, 0.02);
  P(o.second); S.block('head', [0, 2.27, 0.42], [0.16, 0.1, 0.19], 0.05, 0.01); S.block('head', [0, 2.2, 0.56], [0.12, 0.07, 0.09], 0.04, 0.012); P(o.main); S.block('head', [0, 2.37, 0.44], [0.12, 0.025, 0.2], 0.015, 0.01, [0.15, 0, 0]);
  P(D, 0.3, 0.6); S.block('head', [0, 2.29, 0.6], [0.13, 0.03, 0.03], 0.014, 0.004); S.paint(o.hot, { glow: 3.4 }); S.block('head', [0, 2.29, 0.63], [0.11, 0.012, 0.01], 0.008, 0.002);
  sides((i, g) => {
    P(D, 0.6, 0.5); S.ball('armU' + i, [g * 0.72, 1.98, 0.02], 0.19, 0.03); S.limb('armU' + i, [g * 0.8, 1.9, 0], [g * 0.96, 1.5, -0.02], 0.11, 0.1, 0.02); S.drum('armF' + i, [g * 0.96, 1.5, -0.02], 0.13, 0.13, 0.03, 0.01, [0, 0, X]);
    P(i ? o.second : o.main); S.ball('armU' + i, [g * 0.86, 2.08, 0.02], [0.3, 0.24, 0.34], 0.012, [0, 0, g * -0.4]); S.carve(q => q.cutBlock('armU' + i, [g * 0.72, 1.78, 0], [0.42, 0.17, 0.6], 0.03, 0.015, [0, 0, g * -0.4]));
    P(T, 0.4, 0.8); S.limb('armU' + i, [g * 0.78, 1.82, -0.13], [g * 0.94, 1.55, -0.13], 0.028, 0.028, 0.006);
    P(o.main); S.limb('legU' + i, [g * 0.38, 1.18, 0.04], [g * 0.42, 0.78, 0.28], 0.18, 0.13, 0.02); P(D, 0.6, 0.5); S.ball('legU' + i, [g * 0.35, 1.2, 0], 0.17, 0.02); S.drum('legL' + i, [g * 0.42, 0.72, 0.3], 0.12, 0.15, 0.03, 0.01, [0, 0, X]);
    P(o.second); S.limb('legL' + i, [g * 0.42, 0.62, 0.23], [g * 0.42, 0.3, 0.02], 0.15, 0.1, 0.02); S.block('legL' + i, [g * 0.42, 0.74, 0.43], [0.1, 0.13, 0.03], 0.025, 0.012, [-0.2, 0, 0]);
    P(T, 0.4, 0.8); S.limb('legL' + i, [g * 0.42, 0.7, 0.12], [g * 0.42, 0.28, -0.12], 0.035, 0.035, 0.008);
    P(D, 0.65, 0.4); S.ball('foot' + i, [g * 0.42, 0.18, -0.04], 0.12, 0.02);
    for (const a of [-0.45, 0, 0.45]) S.limb('foot' + i, [g * 0.42 + Math.sin(a) * 0.06, 0.13, 0.02], [g * 0.42 + Math.sin(a) * 0.36, 0.055, Math.cos(a) * 0.36], 0.085, 0.052, 0.02); S.limb('foot' + i, [g * 0.42, 0.12, -0.08], [g * 0.42, 0.06, -0.3], 0.08, 0.05, 0.02);
  });
  // Right arm: a crusher with three hooked fingers. Left arm: a rotary cannon.
  P(o.main); S.limb('armF0', [-0.965, 1.4, -0.01], [-0.985, 0.98, 0.0], 0.16, 0.235, 0.02); P(o.second); S.hoop('armF0', [-0.985, 0.98, 0], 0.22, 0.045, 0.012); S.hoop('armF0', [-0.975, 1.2, 0], 0.2, 0.03, 0.01);
  for (let j = 0; j < 3; j++) { const a = j * TAU3, sx = Math.sin(a), cz = Math.cos(a), at = (r, y) => [-0.99 + sx * r, y, cz * r]; P(D, 0.6, 0.5); S.ball('fin0' + j, at(0.17, 0.84), 0.085, 0.012); P(T, 0.4, 0.8); S.limb('fin0' + j, at(0.2, 0.8), at(0.27, 0.56), 0.075, 0.06, 0.012); S.limb('fin0' + j, at(0.27, 0.56), at(0.12, 0.34), 0.06, 0.016, 0.014); }
  P(o.second); S.limb('armF1', [0.965, 1.42, 0], [0.99, 1.02, 0], 0.18, 0.2, 0.02); P(D, 0.6, 0.6); S.drum('armF1', [0.99, 1.0, 0], 0.21, 0.05, 0.02, 0.01);
  P(T, 0.4, 0.8); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; S.limb('spin', [1.0 + Math.cos(a) * 0.115, 0.98, Math.sin(a) * 0.115], [1.0 + Math.cos(a) * 0.115, 0.42, Math.sin(a) * 0.115], 0.038, 0.038, 0.006); } P(D, 0.6, 0.6); S.drum('spin', [1.0, 0.56, 0], 0.17, 0.035, 0.012, 0.006); S.drum('spin', [1.0, 0.8, 0], 0.17, 0.03, 0.012, 0.006);
  return { type: 'mech', height: 2.75, gait: 0.75, extra(u) { for (let j = 0; j < 3; j++) u.bones['fin0' + j].userData.ax = new THREE.Vector3(-Math.cos(j * TAU3), 0, Math.sin(j * TAU3)); glow(o.hot, 1.5, 0, 0.36, 0.62, u.bones.torso, 0.5); } };
}
BODIES.breaker = { cell: 0.026, soft: 0.05, hide: 'metal', sculpt: S => mechBody(S, { main: '#6a4228', second: '#382622', hot: '#ff6a22' }) };
BODIES.mech_walker = { cell: 0.026, soft: 0.05, hide: 'metal', sculpt: S => mechBody(S, { main: '#343a42', second: '#4a2220', hot: '#ff5a1a' }) };
BODIES.scrap_titan = { cell: 0.02, soft: 0.045, hide: 'metal', sculpt: S => mechBody(S, { main: '#6a4a30', second: '#4a261a', hot: '#ff7a22' }) };

// ---------- Beasts ----------

function beast(S, o) {
  const h = o.h || 0.62, P = (c, r = 0.9) => S.paint(c, { rough: r }), l = o.lean || 1;
  S.bone('hips', 0, h, -0.32).bone('chest', 0, h + 0.03, 0.12, 'hips').bone('neck', 0, h + 0.12, 0.34, 'chest').bone('head', 0, h + 0.3, 0.56, 'neck').bone('jaw', 0, h + 0.25, 0.62, 'head');
  [['FR', -1, 1], ['FL', 1, 1], ['BR', -1, 0], ['BL', 1, 0]].forEach(([n, g, f]) => S.bone('up' + n, g * 0.125 * l, h - 0.02, f ? 0.22 : -0.32, f ? 'chest' : 'hips').bone('lo' + n, g * 0.135 * l, h * 0.5, f ? 0.17 : -0.26, 'up' + n));
  S.bone('tail0', 0, h + 0.07, -0.55, 'hips').bone('tail1', 0, h + 0.03, -0.8, 'tail0');
  P(o.coat); S.ball('hips', [0, h + 0.0, -0.34], [0.135 * l, 0.165, 0.21], 0.1); S.ball('chest', [0, h + 0.0, 0.14], [0.165 * l, 0.215, 0.27], 0.14); S.limb('chest', [0, h + 0.05, -0.1], [0, h + 0.08, 0.2], 0.12 * l, 0.14 * l, 0.1);
  P(o.back); S.limb('chest', [0, h + 0.16, 0.24], [0, h + 0.13, -0.1], 0.085, 0.06, 0.08); S.limb('hips', [0, h + 0.13, -0.1], [0, h + 0.1, -0.46], 0.06, 0.06, 0.08);
  P(o.coat); S.limb('neck', [0, h + 0.08, 0.28], [0, h + 0.28, 0.5], 0.13 * l, 0.095, 0.1); if (o.mane) { P(o.back); S.limb('neck', [0, h + 0.14, 0.2], [0, h + 0.34, 0.44], 0.13, 0.08, 0.06); }
  // Head: skull, brow, muzzle, ears; the jaw hinges.
  P(o.coat); S.ball('head', [0, h + 0.33, 0.58], [0.092, 0.085, 0.115], 0.05); S.limb('head', [0, h + 0.325, 0.66], [0, h + 0.29, 0.84], 0.058, 0.036, 0.04);
  P('#17130f', 0.35); S.ball('head', [0, h + 0.308, 0.875], [0.024, 0.018, 0.016], 0.008); P(o.belly); S.limb('jaw', [0, h + 0.255, 0.64], [0, h + 0.238, 0.81], 0.04, 0.024, 0.02);
  S.paint('#efe6cf', { rough: 0.35, detail: 0 }); sides((i, g) => { S.limb('head', [g * 0.03, h + 0.275, 0.825], [g * 0.032, h + 0.235, 0.83], 0.009, 0.003, 0.004); S.limb('jaw', [g * 0.022, h + 0.25, 0.795], [g * 0.024, h + 0.28, 0.8], 0.007, 0.003, 0.004); });
  sides((i, g) => {
    P(o.back); S.limb('head', [g * 0.055, h + 0.385, 0.62], [g * 0.02, h + 0.355, 0.69], 0.026, 0.02, 0.03);
    if (o.round) { P(o.coat); S.ball('head', [g * 0.075, h + 0.41, 0.54], [0.034, 0.04, 0.016], 0.02); } else { P(o.back); S.limb('head', [g * 0.055, h + 0.39, 0.53], [g * 0.082, h + 0.51, 0.5], 0.036, 0.006, 0.025); }
    S.paint(o.eye, { glow: 2.8 }); S.ball('head', [g * 0.056, h + 0.348, 0.672], [0.012, 0.01, 0.014], 0.002);
  });
  [['FR', -1, 1], ['FL', 1, 1], ['BR', -1, 0], ['BL', 1, 0]].forEach(([n, g, f]) => {
    const x = g * 0.125 * l, z = f ? 0.2 : -0.36, u = 'up' + n, d = 'lo' + n, m = h * 0.5;
    P(o.coat); S.ball(u, [x, h - 0.06, z], f ? [0.07, 0.15, 0.09] : [0.082, 0.17, 0.125], 0.08); S.limb(u, [x, h - 0.12, z], [g * 0.135 * l, m, f ? 0.17 : -0.24], 0.07, 0.045, 0.05);
    P(o.belly); if (f) S.limb(d, [g * 0.135 * l, m, 0.17], [g * 0.135 * l, 0.07, 0.2], 0.043, 0.03, 0.03); else { S.limb(d, [g * 0.135 * l, m, -0.24], [g * 0.135 * l, m * 0.55, -0.42], 0.042, 0.03, 0.03); S.limb(d, [g * 0.135 * l, m * 0.55, -0.42], [g * 0.135 * l, 0.06, -0.36], 0.03, 0.028, 0.02); }
    P(o.back); S.ball(d, [g * 0.135 * l, 0.04, f ? 0.235 : -0.325], [0.048, 0.038, 0.068], 0.02); P('#1a1613', 0.4); for (const c of [-1, 0, 1]) S.limb(d, [g * 0.135 * l + c * 0.024, 0.032, (f ? 0.235 : -0.325) + 0.055], [g * 0.135 * l + c * 0.027, 0.012, (f ? 0.235 : -0.325) + 0.095], 0.011, 0.003, 0.005);
  });
  P(o.back); if (o.bushy) { S.limb('tail0', [0, h + 0.07, -0.52], [0, h + 0.03, -0.8], 0.045, 0.085, 0.05); S.limb('tail1', [0, h + 0.03, -0.8], [0, h + 0.05, -1.06], 0.085, 0.02, 0.05); } else { S.limb('tail0', [0, h + 0.07, -0.52], [0, h + 0.03, -0.82], 0.04, 0.03, 0.04); S.limb('tail1', [0, h + 0.03, -0.82], [0, h + 0.12, -1.15], 0.03, 0.018, 0.03); }
  return { type: 'quad', height: 1.1, droop: o.round ? 0.62 : 0.5 };
}
BODIES.frost_wolf = { cell: 0.0135, soft: 0.07, hide: 'fur', sculpt: S => beast(S, { coat: '#84929f', back: '#4a5868', belly: '#a7b2bc', eye: '#5fd8ff', mane: true, bushy: true }) };
BODIES.panther = { cell: 0.0135, soft: 0.07, hide: 'hide', sculpt: S => beast(S, { coat: '#1d1e25', back: '#121218', belly: '#2b2c36', eye: '#e8c46a', round: true, lean: 0.92, h: 0.6 }) };
// The cyber wolf keeps its bones and lost half its skin: plates over a dark frame, light in the joints.
BODIES.cyber_wolf = { cell: 0.0135, soft: 0.05, hide: 'metal', sculpt(S) {
  const r = beast(S, { coat: '#454b55', back: '#23262c', belly: '#2b2f36', eye: '#48c0ff', lean: 1.02 }), h = 0.62, P = (c, q = 0.35, m = 0.3) => S.paint(c, { rough: q, metal: m });
  P('#aeb8c2'); S.block('chest', [0, h + 0.2, 0.16], [0.1, 0.025, 0.17], 0.018, 0.012, [0.08, 0, 0]); S.block('hips', [0, h + 0.16, -0.32], [0.085, 0.022, 0.13], 0.016, 0.012, [-0.1, 0, 0]);
  sides((i, g) => { S.ball('up' + (i ? 'FL' : 'FR'), [g * 0.17, h - 0.03, 0.2], [0.035, 0.13, 0.1], 0.012); S.ball('up' + (i ? 'BL' : 'BR'), [g * 0.175, h - 0.05, -0.36], [0.035, 0.14, 0.12], 0.012); });
  S.block('head', [0, h + 0.4, 0.64], [0.055, 0.014, 0.1], 0.01, 0.01, [0.16, 0, 0]);
  S.paint('#48c0ff', { glow: 2 }); for (let j = 0; j < 4; j++) S.block(j < 2 ? 'chest' : 'hips', [0, h + 0.215 - Math.abs(j - 1) * 0.012, 0.04 - j * 0.11], [0.018, 0.02, 0.022], 0.008, 0.004); sides((i, g) => S.ball('up' + (i ? 'FL' : 'FR'), [g * 0.205, h - 0.03, 0.2], [0.006, 0.05, 0.014], 0.002));
  return r;
} };

// ---------- Two-legged creatures ----------

BODIES.lizardman = { cell: 0.0145, soft: 0.07, hide: 'scales', sculpt(S) {
  const G = '#3f7a4a', B = '#c9b877', D = '#234a34', P = (c, r = 0.5) => S.paint(c, { rough: r }), horn = () => S.paint('#d8c9a0', { rough: 0.4, detail: 0 });
  const leg = bipedBones(S, { hip: 0.92, chest: 1.12, head: [1.55, 0.13], sh: [0.23, 1.42, 0.03], el: [0.37, 1.16, -0.02], ha: [0.47, 0.9, 0.04], lg: [0.12, 0.88, 0], kn: [0.17, 0.53, 0.17], an: [0.17, 0.24, -0.11] });
  S.bone('jaw', 0, 1.6, 0.2, 'head'); [[0.88, -0.16], [0.72, -0.4], [0.55, -0.66], [0.42, -0.94]].forEach((t, i) => S.bone('tail' + i, 0, t[0], t[1], i ? 'tail' + (i - 1) : 'hips'));
  P(G); S.ball('hips', [0, 0.92, -0.01], [0.155, 0.12, 0.13], 0.08); S.ball('chest', [0, 1.33, 0.02], [0.2, 0.17, 0.145], 0.1); S.limb('chest', [0, 1.0, 0], [0, 1.22, 0.01], 0.12, 0.14, 0.09);
  P(B, 0.55); S.ball('chest', [0, 1.3, 0.1], [0.12, 0.15, 0.075], 0.03); S.ball('hips', [0, 1.02, 0.09], [0.085, 0.13, 0.05], 0.03);
  P(G); S.limb('head', [0, 1.45, 0.04], [0, 1.64, 0.14], 0.095, 0.078, 0.07);
  // Head: long snout, heavy brow, crest.
  S.ball('head', [0, 1.69, 0.17], [0.088, 0.085, 0.12], 0.04); S.limb('head', [0, 1.68, 0.25], [0, 1.645, 0.43], 0.066, 0.042, 0.04); P(B, 0.55); S.limb('jaw', [0, 1.61, 0.2], [0, 1.592, 0.41], 0.05, 0.032, 0.015); P(G);
  sides((i, g) => { P(D); S.limb('head', [g * 0.05, 1.755, 0.25], [g * 0.068, 1.765, 0.13], 0.024, 0.02, 0.02); S.paint('#ffd23a', { glow: 1.5, rough: 0.2 }); S.ball('head', [g * 0.07, 1.722, 0.225], 0.019, 0.003); S.paint('#0c0c08', { rough: 0.2, detail: 0 }); S.ball('head', [g * 0.085, 1.722, 0.232], [0.007, 0.015, 0.006], 0.001);
    horn(); S.limb('head', [g * 0.05, 1.76, 0.08], [g * 0.085, 1.84, -0.07], 0.022, 0.004, 0.01); for (const z of [0.3, 0.35, 0.4]) S.limb('head', [g * 0.043, 1.635, z], [g * 0.045, 1.6, z + 0.004], 0.008, 0.002, 0.003); });
  P('#b0482c'); for (let j = 0; j < 8; j++) { const t = j / 7, y = [1.8, 1.77, 1.7, 1.6, 1.52, 1.4, 1.24, 1.08][j], z = [0.12, 0.03, -0.02, -0.05, -0.1, -0.14, -0.15, -0.14][j]; S.limb(j < 4 ? 'head' : 'chest', [0, y, z], [0, y + 0.05 + 0.05 * Math.sin(t * 3.1), z - 0.075], 0.022, 0.004, 0.012); }
  sides((i, g) => {
    P(G); S.ball('armU' + i, [g * 0.225, 1.41, 0.03], [0.085, 0.09, 0.085], 0.06); S.limb('armU' + i, [g * 0.24, 1.38, 0.03], [g * 0.37, 1.16, -0.02], 0.062, 0.044, 0.04); S.limb('armF' + i, [g * 0.37, 1.16, -0.02], [g * 0.46, 0.94, 0.03], 0.052, 0.034, 0.03);
    S.paint('#6a4a2c', { rough: 0.8, detail: 0.3 }); S.limb('armF' + i, [g * 0.4, 1.1, -0.005], [g * 0.445, 0.985, 0.022], 0.056, 0.047, 0.006); P(G); fist(S, i, g, 1.05, 0.01);
    S.ball('legU' + i, [g * 0.125, 0.84, 0.02], [0.105, 0.16, 0.12], 0.08); S.limb('legU' + i, [g * 0.13, 0.8, 0.03], [g * 0.17, 0.53, 0.17], 0.1, 0.056, 0.05); S.limb('legL' + i, [g * 0.17, 0.53, 0.17], [g * 0.17, 0.24, -0.1], 0.06, 0.035, 0.03); S.limb('foot' + i, [g * 0.17, 0.24, -0.11], [g * 0.17, 0.06, 0.0], 0.036, 0.04, 0.02);
    for (const a of [-0.45, 0, 0.45]) { P(D); S.limb('foot' + i, [g * 0.17, 0.05, 0.0], [g * 0.17 + Math.sin(a) * 0.15, 0.035, Math.cos(a) * 0.15], 0.036, 0.026, 0.02); horn(); S.limb('foot' + i, [g * 0.17 + Math.sin(a) * 0.16, 0.035, Math.cos(a) * 0.16], [g * 0.17 + Math.sin(a) * 0.22, 0.015, Math.cos(a) * 0.22], 0.018, 0.004, 0.006); }
  });
  P(G); [[0.88, -0.1, 0.1], [0.72, -0.4, 0.08], [0.55, -0.66, 0.056], [0.42, -0.94, 0.036], [0.36, -1.28, 0.01]].reduce((a, b, i) => { S.limb('tail' + (i - 1), [0, a[0], a[1]], [0, b[0], b[1]], a[2], b[2], 0.05); return b; });
  // Harness and loincloth.
  S.paint('#5c3d24', { rough: 0.85, detail: 0.2 }); S.hoop('hips', [0, 0.97, 0.0], 0.142, 0.024, 0.006); for (let j = 0; j < 5; j++) S.limb('chest', [-0.17 + j * 0.075, 1.45 - j * 0.085, 0.09 + Math.sin(j * 0.75) * 0.085], [-0.095 + j * 0.075, 1.365 - j * 0.085, 0.09 + Math.sin((j + 1) * 0.75) * 0.085], 0.02, 0.02, 0.006);
  S.paint('#8a3a24', { rough: 0.95, detail: 0.2 }); S.block('hips', [0, 0.8, 0.135], [0.075, 0.17, 0.012], 0.01, 0.01, [0.06, 0, 0]);
  return { type: 'biped', stance: 'spear', leg, height: 1.92, hunch: 0.26, crouch: 0.14, stride: 0.58 };
} };

function skeletonBody(S, o) {
  const P = () => S.paint('#ddd2b4', { rough: 0.62 }), J = () => S.paint('#b8a888', { rough: 0.7 });
  const leg = bipedBones(S, { hip: 0.95, chest: 1.14, head: [1.6, 0.03], sh: [0.2, 1.45, 0], el: [0.33, 1.18, -0.02], ha: [0.42, 0.93, 0.03], lg: [0.1, 0.92, 0], kn: [0.12, 0.5, 0.04], an: [0.12, 0.09, -0.02] });
  S.bone('jaw', 0, 1.66, 0.05, 'head');
  P(); sides((i, g) => { S.ball('hips', [g * 0.085, 0.97, -0.01], [0.075, 0.085, 0.035], 0.02, [0.2, g * 0.6, g * 0.35]); }); S.ball('hips', [0, 0.93, -0.03], [0.05, 0.06, 0.03], 0.02);
  for (let j = 0; j < 9; j++) { const y = 1.0 + j * 0.056, z = -0.045 - Math.sin(j * 0.4) * 0.022; J(); S.ball(j < 2 ? 'hips' : 'chest', [0, y, z], [0.028, 0.021, 0.028], 0.01); P(); S.limb(j < 2 ? 'hips' : 'chest', [0, y, z - 0.02], [0, y - 0.015, z - 0.055], 0.011, 0.006, 0.006); }
  S.block('chest', [0, 1.36, 0.105], [0.02, 0.085, 0.01], 0.009, 0.008, [-0.12, 0, 0]);
  sides((i, g) => {
    for (let j = 0; j < 6; j++) { const y = 1.475 - j * 0.052, w = [0.095, 0.125, 0.142, 0.145, 0.135, 0.11][j], q = j < 5 ? 5 : 3; let a = [g * 0.015, y + 0.012, -0.065]; for (let n = 1; n <= q; n++) { const t = n / 5 * Math.PI * 0.97, b = [g * Math.sin(t) * w, y - n * 0.011, -0.065 + (1 - Math.cos(t)) * 0.083]; S.limb('chest', a, b, 0.0115, 0.0105, 0.006); a = b; } }
    S.limb('chest', [g * 0.02, 1.5, 0.08], [g * 0.19, 1.49, 0.0], 0.013, 0.014, 0.008); S.ball('chest', [g * 0.11, 1.41, -0.1], [0.055, 0.08, 0.012], 0.01, [0, g * 0.3, 0]);
    J(); S.ball('armU' + i, [g * 0.2, 1.455, 0], 0.031, 0.01); P(); S.limb('armU' + i, [g * 0.2, 1.45, 0], [g * 0.33, 1.18, -0.02], 0.02, 0.017, 0.012); J(); S.ball('armF' + i, [g * 0.33, 1.18, -0.02], 0.027, 0.01); P(); S.limb('armF' + i, [g * 0.322, 1.17, -0.025], [g * 0.405, 0.96, 0.022], 0.014, 0.012, 0.006); S.limb('armF' + i, [g * 0.35, 1.17, -0.01], [g * 0.43, 0.965, 0.038], 0.012, 0.013, 0.006); fist(S, i, g, 0.92, 0.006);
    J(); S.ball('legU' + i, [g * 0.1, 0.92, 0], 0.036, 0.012); P(); S.limb('legU' + i, [g * 0.105, 0.9, 0.005], [g * 0.12, 0.52, 0.04], 0.025, 0.022, 0.014); J(); S.ball('legL' + i, [g * 0.12, 0.5, 0.045], [0.037, 0.034, 0.036], 0.012); P(); S.limb('legL' + i, [g * 0.12, 0.49, 0.04], [g * 0.12, 0.1, -0.02], 0.023, 0.017, 0.01); S.limb('legL' + i, [g * 0.145, 0.46, 0.02], [g * 0.142, 0.1, -0.03], 0.01, 0.01, 0.006);
    S.ball('foot' + i, [g * 0.12, 0.055, -0.045], [0.026, 0.034, 0.04], 0.012); for (const x of [-1, 0, 1]) S.limb('foot' + i, [g * 0.12 + x * 0.014, 0.05, -0.01], [g * 0.12 + x * 0.028, 0.018, 0.13], 0.014, 0.011, 0.007);
  });
  // Skull: sockets, nose, cheekbones, teeth.
  J(); S.limb('head', [0, 1.52, -0.03], [0, 1.66, 0.0], 0.021, 0.021, 0.012); P(); S.ball('head', [0, 1.765, 0.0], [0.092, 0.1, 0.115], 0.02); S.block('head', [0, 1.69, 0.075], [0.052, 0.045, 0.04], 0.025, 0.03); sides((i, g) => { S.limb('head', [g * 0.075, 1.705, 0.06], [g * 0.04, 1.69, 0.105], 0.016, 0.014, 0.014); S.limb('head', [g * 0.02, 1.775, 0.11], [g * 0.072, 1.77, 0.085], 0.014, 0.013, 0.014); });
  S.paint('#1a120c', { rough: 1, detail: 0 }); sides((i, g) => S.cutBall('head', [g * 0.037, 1.738, 0.115], [0.026, 0.023, 0.035], 0.008)); S.cutBall('head', [0, 1.7, 0.125], [0.011, 0.017, 0.02], 0.005);
  sides((i, g) => { S.ball('head', [g * 0.037, 1.738, 0.066], [0.027, 0.024, 0.02], 0.003); S.paint(o.eye, { glow: 3.4 }); S.ball('head', [g * 0.037, 1.738, 0.089], 0.0105, 0.002); S.paint('#1a120c', { rough: 1, detail: 0 }); });
  P(); S.limb('jaw', [-0.052, 1.645, 0.055], [0, 1.612, 0.112], 0.017, 0.019, 0.01); S.limb('jaw', [0.052, 1.645, 0.055], [0, 1.612, 0.112], 0.017, 0.019, 0.01); sides((i, g) => S.limb('jaw', [g * 0.055, 1.7, 0.03], [g * 0.052, 1.645, 0.055], 0.012, 0.016, 0.008)); for (let j = -2; j <= 2; j++) { S.ball('head', [j * 0.014, 1.648, 0.113 - Math.abs(j) * 0.005], [0.006, 0.011, 0.006], 0.002); S.ball('jaw', [j * 0.013, 1.632, 0.117 - Math.abs(j) * 0.006], [0.006, 0.01, 0.006], 0.002); }
  return leg;
}
const bronze = S => S.paint('#8a5f2c', { rough: 0.42, metal: 0.75, detail: 0.6 }), rag = (S, c) => S.paint(c, { rough: 0.98, detail: 0 });
BODIES.bone_sentinel = { cell: 0.0115, soft: 0.02, hide: 'bone', sculpt(S) {
  const leg = skeletonBody(S, { eye: '#ff4a2a' });
  bronze(S); S.ball('head', [0, 1.8, -0.01], [0.114, 0.11, 0.136], 0.006); S.carve(q => q.cutBlock('head', [0, 1.71, 0.09], [0.074, 0.092, 0.2], 0.01).cutBlock('head', [0, 1.65, 0], [0.3, 0.07, 0.3], 0.01)); S.limb('head', [0, 1.9, 0.09], [0, 1.88, -0.13], 0.016, 0.02, 0.01); rag(S, '#7a1e1c'); for (let j = 0; j < 6; j++) S.limb('head', [0, 1.92, 0.08 - j * 0.042], [0, 1.985 - j * 0.012, 0.045 - j * 0.055], 0.016, 0.01, 0.014);
  bronze(S); S.ball('armU0', [-0.225, 1.475, 0], [0.085, 0.07, 0.085], 0.006); rag(S, '#5c1c1c'); S.block('hips', [0, 0.78, 0.07], [0.085, 0.16, 0.01], 0.008, 0.01, [0.05, 0, 0]); S.block('hips', [0, 0.78, -0.08], [0.095, 0.17, 0.01], 0.008, 0.01, [-0.08, 0, 0]); S.hoop('hips', [0, 0.97, 0], 0.115, 0.018, 0.006);
  // Round shield strapped to the left forearm.
  bronze(S); const c = [0.44, 1.07, 0.02]; S.drum('armF1', c, 0.25, 0.014, 0.012, 0.004, [0, 0, 1.24]); S.ball('armF1', [0.465, 1.078, 0.02], [0.055, 0.07, 0.07], 0.02); S.hoop('armF1', c, 0.245, 0.017, 0.005, [0, 0, 1.24]);
  return { type: 'biped', stance: 'one', leg, height: 1.95, hunch: 0.12, crouch: 0.08 };
} };
BODIES.skeleton_archer = { cell: 0.0115, soft: 0.02, hide: 'bone', sculpt(S) {
  const leg = skeletonBody(S, { eye: '#ffb03a' });
  rag(S, '#b08a4a'); S.ball('head', [0, 1.78, -0.02], [0.12, 0.13, 0.14], 0.01); S.carve(q => q.cutBall('head', [0, 1.72, 0.11], [0.085, 0.11, 0.1])); S.ball('chest', [0, 1.52, -0.02], [0.19, 0.05, 0.12], 0.02); S.limb('chest', [0, 1.55, -0.1], [0.03, 1.25, -0.15], 0.07, 0.035, 0.03);
  S.paint('#5c3d24', { rough: 0.85 }); S.limb('chest', [0.09, 1.2, -0.16], [-0.07, 1.52, -0.16], 0.045, 0.055, 0.01); rag(S, '#d8c08a'); for (let j = 0; j < 3; j++) S.limb('chest', [-0.06 - j * 0.02, 1.5, -0.15 - (j % 2) * 0.03], [-0.115 - j * 0.02, 1.66, -0.16 - (j % 2) * 0.03], 0.008, 0.012, 0.003);
  rag(S, '#8a5a2c'); S.block('hips', [0, 0.8, 0.07], [0.08, 0.15, 0.01], 0.008, 0.01, [0.05, 0, 0]); S.hoop('hips', [0, 0.97, 0], 0.115, 0.018, 0.006);
  return { type: 'biped', stance: 'bow', leg, height: 1.95, crouch: 0.06 };
} };

// Fur, muscle and claws: the yeti and the werewolf.
BODIES.yeti = { cell: 0.018, soft: 0.1, hide: 'fur', sculpt(S) {
  const F = () => S.paint('#909ba8', { rough: 0.95 }), K = () => S.paint('#50667d', { rough: 0.6, detail: 0.2 }), D = () => S.paint('#6b7c8e', { rough: 0.95 }), N = () => S.paint('#30383f', { rough: 0.35, detail: 0 });
  const leg = bipedBones(S, { hip: 0.78, chest: 1.0, head: [1.45, 0.14], sh: [0.33, 1.4, 0.03], el: [0.52, 1.05, 0], ha: [0.6, 0.66, 0.05], lg: [0.17, 0.74, 0], kn: [0.2, 0.42, 0.07], an: [0.2, 0.1, -0.02] });
  S.bone('jaw', 0, 1.47, 0.2, 'head');
  F(); S.ball('hips', [0, 0.8, 0], [0.25, 0.17, 0.2], 0.1); S.ball('chest', [0, 1.2, 0.0], [0.32, 0.27, 0.235], 0.16); D(); S.ball('chest', [0, 1.42, -0.1], [0.28, 0.16, 0.18], 0.12); K(); S.ball('chest', [0, 1.2, 0.15], [0.17, 0.13, 0.09], 0.05);
  F(); S.limb('head', [0, 1.42, 0.05], [0, 1.52, 0.16], 0.17, 0.13, 0.1); S.ball('head', [0, 1.58, 0.17], [0.135, 0.15, 0.13], 0.06); K(); S.ball('head', [0, 1.555, 0.26], [0.095, 0.1, 0.055], 0.03); S.ball('head', [0, 1.51, 0.305], [0.065, 0.045, 0.05], 0.03); S.limb('head', [-0.07, 1.625, 0.295], [0.07, 1.625, 0.295], 0.03, 0.03, 0.03); S.limb('jaw', [0, 1.455, 0.21], [0, 1.45, 0.31], 0.055, 0.05, 0.02); N(); S.ball('head', [0, 1.54, 0.35], [0.026, 0.018, 0.014], 0.01);
  S.paint('#979790', { rough: 0.35, detail: 0 }); sides((i, g) => { S.limb('jaw', [g * 0.036, 1.47, 0.335], [g * 0.042, 1.53, 0.36], 0.014, 0.004, 0.006); S.limb('head', [g * 0.1, 1.68, 0.14], [g * 0.21, 1.72, 0.12], 0.04, 0.03, 0.03); S.limb('head', [g * 0.21, 1.72, 0.12], [g * 0.24, 1.84, 0.19], 0.03, 0.005, 0.02); });
  sides((i, g) => {
    S.paint('#6fe0ff', { glow: 2.6 }); S.ball('head', [g * 0.043, 1.59, 0.313], 0.0145, 0.003); F();
    S.ball('armU' + i, [g * 0.34, 1.38, 0.0], [0.17, 0.18, 0.17], 0.1); S.limb('armU' + i, [g * 0.37, 1.33, 0], [g * 0.52, 1.05, 0], 0.125, 0.095, 0.07); S.limb('armF' + i, [g * 0.52, 1.05, 0], [g * 0.59, 0.72, 0.04], 0.115, 0.1, 0.06); S.limb('armF' + i, [g * 0.55, 0.95, -0.06], [g * 0.6, 0.72, -0.09], 0.08, 0.02, 0.05);
    claw(S, i, g, 1.75, K, N, 4);
    F(); S.limb('legU' + i, [g * 0.17, 0.74, 0], [g * 0.2, 0.42, 0.07], 0.16, 0.115, 0.08); S.limb('legL' + i, [g * 0.2, 0.42, 0.07], [g * 0.2, 0.14, 0], 0.125, 0.115, 0.06); K(); S.ball('foot' + i, [g * 0.2, 0.06, 0.08], [0.095, 0.06, 0.17], 0.03); N(); for (const x of [-1, 0, 1]) S.limb('foot' + i, [g * 0.2 + x * 0.052, 0.05, 0.22], [g * 0.2 + x * 0.058, 0.02, 0.29], 0.02, 0.005, 0.008);
  });
  return { type: 'biped', stance: 'claws', leg, height: 1.85, hunch: 0.3, crouch: 0.16, stride: 0.52, spread: 0.08 };
} };
BODIES.werewolf = { cell: 0.0155, soft: 0.085, hide: 'fur', sculpt(S) {
  const F = () => S.paint('#54463b', { rough: 0.95 }), D = () => S.paint('#2e2621', { rough: 0.95 }), L = () => S.paint('#85705c', { rough: 0.95 }), N = () => S.paint('#15110e', { rough: 0.35, detail: 0 });
  const leg = bipedBones(S, { hip: 0.95, chest: 1.16, head: [1.55, 0.17], sh: [0.25, 1.46, 0.05], el: [0.42, 1.14, 0], ha: [0.5, 0.82, 0.06], lg: [0.13, 0.91, 0], kn: [0.17, 0.55, 0.17], an: [0.17, 0.25, -0.12] });
  S.bone('jaw', 0, 1.62, 0.26, 'head').bone('tail0', 0, 0.95, -0.14, 'hips').bone('tail1', 0, 0.78, -0.34, 'tail0');
  F(); S.ball('hips', [0, 0.95, 0], [0.145, 0.12, 0.125], 0.08); S.limb('chest', [0, 1.02, 0], [0, 1.2, 0.02], 0.115, 0.14, 0.08); S.ball('chest', [0, 1.38, 0.03], [0.22, 0.18, 0.17], 0.11); D(); S.ball('chest', [0, 1.5, -0.05], [0.18, 0.12, 0.13], 0.08); S.limb('head', [0, 1.5, -0.02], [0, 1.7, 0.1], 0.13, 0.09, 0.07); L(); S.ball('chest', [0, 1.35, 0.13], [0.12, 0.14, 0.07], 0.04);
  F(); S.limb('head', [0, 1.52, 0.08], [0, 1.66, 0.18], 0.11, 0.09, 0.07); S.ball('head', [0, 1.71, 0.2], [0.095, 0.09, 0.11], 0.05); S.limb('head', [0, 1.695, 0.28], [0, 1.655, 0.46], 0.062, 0.04, 0.04); L(); S.limb('jaw', [0, 1.62, 0.25], [0, 1.598, 0.43], 0.045, 0.026, 0.015); N(); S.ball('head', [0, 1.676, 0.498], [0.026, 0.02, 0.016], 0.008);
  S.paint('#efe6cf', { rough: 0.35, detail: 0 }); sides((i, g) => { S.limb('head', [g * 0.034, 1.635, 0.44], [g * 0.036, 1.59, 0.447], 0.01, 0.003, 0.004); S.limb('head', [g * 0.038, 1.64, 0.38], [g * 0.04, 1.608, 0.384], 0.008, 0.003, 0.004); S.limb('jaw', [g * 0.026, 1.612, 0.415], [g * 0.028, 1.648, 0.42], 0.008, 0.003, 0.004); });
  sides((i, g) => {
    D(); S.limb('head', [g * 0.06, 1.775, 0.15], [g * 0.1, 1.93, 0.1], 0.04, 0.006, 0.025); S.limb('head', [g * 0.055, 1.765, 0.265], [g * 0.02, 1.735, 0.32], 0.026, 0.018, 0.025); S.paint('#ffc23a', { glow: 3 }); S.ball('head', [g * 0.052, 1.728, 0.297], [0.014, 0.011, 0.014], 0.002);
    F(); S.ball('armU' + i, [g * 0.255, 1.45, 0.04], [0.11, 0.115, 0.11], 0.07); S.limb('armU' + i, [g * 0.27, 1.4, 0.03], [g * 0.42, 1.14, 0], 0.08, 0.058, 0.05); S.limb('armF' + i, [g * 0.42, 1.14, 0], [g * 0.49, 0.87, 0.05], 0.075, 0.048, 0.04); D(); S.limb('armF' + i, [g * 0.44, 1.08, -0.04], [g * 0.5, 0.92, -0.05], 0.045, 0.012, 0.03); claw(S, i, g, 1.35, D, N, 4);
    F(); S.ball('legU' + i, [g * 0.13, 0.87, 0.02], [0.11, 0.16, 0.13], 0.08); S.limb('legU' + i, [g * 0.14, 0.82, 0.03], [g * 0.17, 0.55, 0.17], 0.1, 0.06, 0.05); S.limb('legL' + i, [g * 0.17, 0.55, 0.17], [g * 0.17, 0.25, -0.12], 0.066, 0.036, 0.03); S.limb('foot' + i, [g * 0.17, 0.25, -0.12], [g * 0.17, 0.07, -0.01], 0.038, 0.042, 0.02); D(); S.ball('foot' + i, [g * 0.17, 0.045, 0.05], [0.06, 0.042, 0.1], 0.03); N(); for (const x of [-1, 0, 1]) S.limb('foot' + i, [g * 0.17 + x * 0.034, 0.04, 0.13], [g * 0.17 + x * 0.038, 0.012, 0.19], 0.014, 0.003, 0.006);
  });
  D(); S.limb('tail0', [0, 0.95, -0.1], [0, 0.78, -0.34], 0.05, 0.075, 0.05); S.limb('tail1', [0, 0.78, -0.34], [0, 0.58, -0.5], 0.075, 0.015, 0.05);
  return { type: 'biped', stance: 'claws', leg, height: 1.95, hunch: 0.38, crouch: 0.2, stride: 0.68 };
} };

// The husk: a drained settler, all ribs and long arms, light where the eyes were.
BODIES.husk = { cell: 0.014, soft: 0.065, hide: 'hide', sculpt(S) {
  const K = () => S.paint('#74876a', { rough: 0.7 }), C = c => S.paint(c || '#3d3a4c', { rough: 0.98, detail: 0 }), W = () => S.paint('#4a5a42', { rough: 0.8 });
  const leg = bipedBones(S, { hip: 0.94, chest: 1.14, head: [1.55, 0.07], sh: [0.19, 1.44, 0.02], el: [0.33, 1.15, 0], ha: [0.41, 0.86, 0.04], lg: [0.1, 0.9, 0], kn: [0.12, 0.49, 0.04], an: [0.12, 0.08, -0.02] });
  S.bone('jaw', 0, 1.6, 0.1, 'head');
  C(); S.ball('hips', [0, 0.93, 0], [0.13, 0.1, 0.095], 0.05); K(); S.limb('chest', [0, 1.0, 0], [0, 1.18, 0], 0.08, 0.095, 0.05); S.ball('chest', [0, 1.33, 0.0], [0.155, 0.16, 0.1], 0.07); W(); sides((i, g) => { for (let j = 0; j < 4; j++) S.limb('chest', [g * 0.02, 1.37 - j * 0.045, 0.1], [g * 0.125, 1.35 - j * 0.052, 0.05], 0.011, 0.011, 0.012); });
  C('#4a4660'); S.ball('chest', [0.05, 1.41, -0.015], [0.16, 0.1, 0.115], 0.02, [0, 0, -0.5]); S.limb('chest', [0.13, 1.32, 0.08], [0.09, 1.1, 0.1], 0.03, 0.01, 0.02); S.limb('chest', [-0.02, 1.36, -0.1], [-0.06, 1.05, -0.12], 0.06, 0.015, 0.03);
  K(); S.limb('head', [0, 1.45, 0.02], [0, 1.6, 0.06], 0.045, 0.045, 0.03); S.ball('head', [0, 1.7, 0.07], [0.083, 0.105, 0.1], 0.03); S.ball('head', [0, 1.64, 0.12], [0.052, 0.05, 0.045], 0.03); S.limb('jaw', [0, 1.59, 0.09], [0, 1.545, 0.145], 0.036, 0.028, 0.012); S.paint('#120f0c', { rough: 1, detail: 0 }); S.cutBall('head', [0, 1.6, 0.16], [0.034, 0.03, 0.04], 0.01); sides((i, g) => S.cutBall('head', [g * 0.036, 1.7, 0.165], [0.024, 0.02, 0.026], 0.012)); S.ball('head', [0, 1.61, 0.115], [0.036, 0.03, 0.02], 0.004);
  sides((i, g) => {
    S.paint('#d8ff5a', { glow: 3 }); S.ball('head', [g * 0.036, 1.7, 0.145], 0.0115, 0.002); W(); S.limb('head', [g * 0.03, 1.79, 0.0], [g * 0.05, 1.68, -0.06], 0.02, 0.008, 0.02);
    K(); S.ball('armU' + i, [g * 0.19, 1.43, 0.01], 0.055, 0.04); S.limb('armU' + i, [g * 0.2, 1.42, 0.01], [g * 0.33, 1.15, 0], 0.038, 0.03, 0.03); S.ball('armF' + i, [g * 0.33, 1.15, 0], 0.035, 0.02); S.limb('armF' + i, [g * 0.33, 1.15, 0], [g * 0.4, 0.89, 0.035], 0.033, 0.024, 0.02); claw(S, i, g, 1.15, K, W, 4);
    C(); S.limb('legU' + i, [g * 0.1, 0.9, 0], [g * 0.12, 0.49, 0.04], 0.075, 0.05, 0.04); S.limb('legL' + i, [g * 0.12, 0.49, 0.04], [g * 0.12, 0.24, 0.0], 0.05, 0.05, 0.02); K(); S.limb('legL' + i, [g * 0.12, 0.3, 0.01], [g * 0.12, 0.08, -0.02], 0.032, 0.026, 0.01); S.ball('foot' + i, [g * 0.12, 0.035, 0.045], [0.042, 0.034, 0.105], 0.02);
  });
  return { type: 'biped', stance: 'grope', leg, height: 1.85, hunch: 0.24, crouch: 0.08, stride: 0.36, stagger: 0.28 };
} };

BODIES.sporeling = { cell: 0.0145, soft: 0.07, hide: 'hide', sculpt(S) {
  const F = () => S.paint('#d8c8a2', { rough: 0.75 }), G = () => S.paint('#8f7a5c', { rough: 0.85 }), leg = bipedBones(S, { hip: 0.42, chest: 0.6, head: [0.88, 0.02], sh: [0.19, 0.82, 0.03], el: [0.32, 0.62, 0], ha: [0.38, 0.4, 0.05], lg: [0.1, 0.38, 0], kn: [0.13, 0.22, 0.05], an: [0.13, 0.07, 0] });
  F(); S.ball('hips', [0, 0.47, 0], [0.2, 0.17, 0.18], 0.08); S.ball('chest', [0, 0.72, 0], [0.185, 0.2, 0.165], 0.1); S.limb('head', [0, 0.8, 0], [0, 1.02, 0.02], 0.15, 0.14, 0.05); G(); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU; S.limb('hips', [Math.cos(a) * 0.15, 0.52, Math.sin(a) * 0.13], [Math.cos(a) * 0.23, 0.33 - (j % 3) * 0.03, Math.sin(a) * 0.2], 0.03, 0.01, 0.03); }
  S.paint('#a8286a', { rough: 0.4 }); S.ball('head', [0, 1.12, -0.02], [0.47, 0.27, 0.45], 0.03); S.carve(q => q.cutBall('head', [0, 0.93, -0.01], [0.48, 0.2, 0.46])); S.paint('#e8d8b8', { rough: 0.8 });  S.drum('head', [0, 1.085, -0.01], 0.38, 0.02, 0.018, 0.02);
  for (let j = 0; j < 20; j++) { const a = j / 20 * TAU; S.limb('head', [Math.cos(a) * 0.13, 1.05, Math.sin(a) * 0.13], [Math.cos(a) * 0.4, 1.08, Math.sin(a) * 0.38], 0.01, 0.007, 0.006); }
  S.paint('#ffe9a0', { glow: 0.7 }); [[0.0, 1.38, 0.08, 0.075], [0.24, 1.29, 0.12, 0.05], [-0.22, 1.29, 0.16, 0.06], [0.1, 1.3, -0.26, 0.055], [-0.18, 1.32, -0.18, 0.045], [0.34, 1.19, -0.1, 0.04], [-0.37, 1.18, 0.02, 0.045]].forEach(p => S.ball('head', p.slice(0, 3), [p[3], p[3] * 0.45, p[3]], 0.01));
  S.paint('#17100a', { rough: 1, detail: 0 }); sides((i, g) => S.ball('head', [g * 0.062, 0.93, 0.142], [0.036, 0.045, 0.025], 0.004)); S.ball('head', [0, 0.845, 0.145], [0.055, 0.018, 0.02], 0.004); S.paint('#c8ff5a', { glow: 3 }); sides((i, g) => S.ball('head', [g * 0.062, 0.93, 0.162], 0.014, 0.002));
  sides((i, g) => { F(); S.limb('armU' + i, [g * 0.17, 0.82, 0.03], [g * 0.32, 0.62, 0], 0.055, 0.045, 0.05); S.limb('armF' + i, [g * 0.32, 0.62, 0], [g * 0.38, 0.42, 0.04], 0.045, 0.06, 0.03); claw(S, i, g, 1.1, F, G, 3); F(); S.limb('legU' + i, [g * 0.1, 0.38, 0], [g * 0.13, 0.22, 0.05], 0.09, 0.075, 0.05); S.limb('legL' + i, [g * 0.13, 0.22, 0.05], [g * 0.13, 0.08, 0.01], 0.075, 0.085, 0.04); G(); S.ball('foot' + i, [g * 0.13, 0.05, 0.05], [0.09, 0.05, 0.13], 0.03); });
  return { type: 'biped', stance: 'claws', leg, height: 1.45, stride: 0.42, gait: 1.7, crouch: 0.05 };
} };

BODIES.imp = { cell: 0.0145, soft: 0.06, hide: 'hide', veins: '#ff6a1c', sculpt(S) {
  const R0 = () => S.paint('#3a2f30', { rough: 0.75 }), D = () => S.paint('#221b1c', { rough: 0.7 }), H = () => S.paint('#ff6a1c', { glow: 2.4 });
  const leg = bipedBones(S, { hip: 0.72, chest: 0.92, head: [1.28, 0.1], sh: [0.2, 1.2, 0.02], el: [0.38, 0.95, -0.02], ha: [0.47, 0.68, 0.05], lg: [0.1, 0.69, 0], kn: [0.15, 0.4, 0.15], an: [0.15, 0.18, -0.1] });
  S.bone('jaw', 0, 1.33, 0.16, 'head'); [[0.72, -0.1], [0.55, -0.32], [0.55, -0.58]].forEach((t, i) => S.bone('tail' + i, 0, t[0], t[1], i ? 'tail' + (i - 1) : 'hips'));
  R0(); S.ball('hips', [0, 0.73, 0], [0.12, 0.09, 0.1], 0.06); S.ball('chest', [0, 1.1, 0.0], [0.19, 0.16, 0.13], 0.08); S.limb('chest', [0, 0.8, 0], [0, 0.98, 0], 0.075, 0.1, 0.06); H(); S.ball('chest', [0, 1.06, 0.115], [0.022, 0.07, 0.02], 0.006); S.limb('chest', [0, 1.09, 0.12], [0.09, 1.16, 0.1], 0.009, 0.004, 0.004); S.limb('chest', [0, 1.05, 0.12], [-0.09, 1.12, 0.1], 0.009, 0.004, 0.004);
  R0(); S.limb('head', [0, 1.2, 0.03], [0, 1.34, 0.1], 0.07, 0.07, 0.04); S.ball('head', [0, 1.43, 0.12], [0.13, 0.12, 0.13], 0.04); S.ball('head', [0, 1.375, 0.21], [0.075, 0.05, 0.06], 0.03); D(); S.limb('jaw', [0, 1.325, 0.15], [0, 1.31, 0.235], 0.05, 0.036, 0.012); S.paint('#8d8070', { rough: 0.4, detail: 0 }); for (let j = -2; j <= 2; j++) S.limb('head', [j * 0.026, 1.35, 0.252 - Math.abs(j) * 0.012], [j * 0.027, 1.315, 0.258 - Math.abs(j) * 0.012], 0.01, 0.002, 0.003);
  sides((i, g) => {
    S.paint('#fff0cc', { glow: 4.5 }); S.ball('head', [g * 0.056, 1.455, 0.228], [0.017, 0.012, 0.012], 0.003, [0, 0, g * 0.45]); D(); S.limb('head', [g * 0.08, 1.52, 0.1], [g * 0.17, 1.63, 0.05], 0.036, 0.024, 0.02); S.limb('head', [g * 0.17, 1.63, 0.05], [g * 0.15, 1.77, 0.12], 0.024, 0.004, 0.02); R0(); S.limb('head', [g * 0.12, 1.42, 0.09], [g * 0.27, 1.47, 0.02], 0.032, 0.005, 0.02);
    S.limb('armU' + i, [g * 0.19, 1.2, 0.02], [g * 0.38, 0.95, -0.02], 0.06, 0.036, 0.04); D(); S.limb('armF' + i, [g * 0.38, 0.95, -0.02], [g * 0.46, 0.72, 0.04], 0.044, 0.05, 0.03); claw(S, i, g, 1.35, D, H, 3);
    R0(); S.limb('legU' + i, [g * 0.1, 0.69, 0], [g * 0.15, 0.4, 0.15], 0.082, 0.048, 0.05); D(); S.limb('legL' + i, [g * 0.15, 0.4, 0.15], [g * 0.15, 0.18, -0.1], 0.05, 0.034, 0.03); S.limb('foot' + i, [g * 0.15, 0.18, -0.1], [g * 0.15, 0.05, 0.02], 0.036, 0.055, 0.02);
  });
  R0(); [[0.72, -0.06, 0.05], [0.55, -0.32, 0.036], [0.55, -0.58, 0.024], [0.74, -0.76, 0.012]].reduce((a, b, i) => { S.limb('tail' + (i - 1), [0, a[0], a[1]], [0, b[0], b[1]], a[2], b[2], 0.03); return b; }); H(); S.limb('tail2', [0, 0.72, -0.75], [0, 0.86, -0.83], 0.045, 0.004, 0.02);
  return { type: 'biped', stance: 'claws', leg, height: 1.7, hunch: 0.32, crouch: 0.2, stride: 0.7 };
} };

// Stone and ice: boulders held together by the light inside. Also the Frost Colossus.
function golemBody(S, o) {
  const A = (c = o.main, r = 0.9) => S.paint(c, { rough: r }), B = () => A(o.dark), H = () => S.paint(o.core, { glow: 2.8 });
  const leg = bipedBones(S, { hip: 0.8, chest: 1.02, head: [1.55, 0.16], sh: [0.42, 1.42, 0.0], el: [0.62, 1.05, 0], ha: [0.7, 0.62, 0.06], lg: [0.19, 0.78, 0], kn: [0.23, 0.44, 0.06], an: [0.23, 0.12, -0.02] });
  B(); S.block('hips', [0, 0.82, 0], [0.24, 0.12, 0.17], 0.07, 0.03, [0, 0.2, 0.05]); S.ball('hips', [0, 0.97, 0], [0.17, 0.12, 0.14], 0.04);
  A(); S.block('chest', [0, 1.32, -0.02], [0.35, 0.23, 0.22], 0.1, 0.04, [0.12, 0.08, 0.03]); S.block('chest', [-0.17, 1.4, 0.1], [0.17, 0.13, 0.13], 0.05, 0.02, [0.2, 0.3, 0.15]); S.block('chest', [0.19, 1.37, 0.1], [0.15, 0.15, 0.12], 0.05, 0.02, [0.1, -0.35, -0.2]); B(); S.block('chest', [0, 1.5, -0.13], [0.27, 0.12, 0.15], 0.06, 0.03, [0.35, 0, 0]);
  S.cutBall('chest', [0, 1.24, 0.22], [0.095, 0.12, 0.1], 0.02); H(); S.ball('chest', [0, 1.24, 0.15], [0.07, 0.09, 0.05], 0.004);
  A(); S.block('head', [0, 1.7, 0.2], [0.13, 0.13, 0.14], 0.05, 0.02, [0.1, 0, 0]); S.block('head', [0, 1.77, 0.3], [0.14, 0.036, 0.06], 0.02, 0.015, [0.3, 0, 0]); B(); S.block('head', [0, 1.61, 0.27], [0.095, 0.055, 0.08], 0.03, 0.015); sides((i, g) => { H(); S.ball('head', [g * 0.058, 1.71, 0.338], [0.032, 0.016, 0.014], 0.002, [0, 0, g * 0.25]); });
  sides((i, g) => {
    A(); S.block('armU' + i, [g * 0.47, 1.47, 0], [0.18, 0.16, 0.18], 0.07, 0.025, [0.2, 0.3 * g, g * -0.4]); B(); S.limb('armU' + i, [g * 0.48, 1.35, 0], [g * 0.62, 1.05, 0], 0.115, 0.1, 0.03); A(); S.limb('armF' + i, [g * 0.63, 1.0, 0], [g * 0.69, 0.76, 0.04], 0.13, 0.175, 0.03); S.block('armF' + i, [g * 0.72, 0.86, -0.02], [0.09, 0.15, 0.13], 0.05, 0.03, [0, 0, g * 0.2]);
    B(); S.block('hand' + i, [g * 0.7, 0.58, 0.05], [0.13, 0.12, 0.14], 0.06, 0.025, [0.1, 0.2, 0]); for (const f of [-1, 0, 1]) S.block('hand' + i, [g * 0.69 + f * 0.08, 0.46, 0.09], [0.035, 0.07, 0.045], 0.022, 0.012, [-0.4, 0, 0]);
    B(); S.limb('legU' + i, [g * 0.19, 0.76, 0], [g * 0.23, 0.46, 0.06], 0.14, 0.12, 0.03); A(); S.block('legL' + i, [g * 0.235, 0.3, 0.04], [0.14, 0.18, 0.14], 0.06, 0.025, [0.1, 0.15 * g, 0]); S.block('legL' + i, [g * 0.23, 0.47, 0.14], [0.09, 0.08, 0.05], 0.035, 0.015); B(); S.block('foot' + i, [g * 0.235, 0.075, 0.07], [0.15, 0.075, 0.2], 0.045, 0.02);
  });
  if (o.more) o.more(S, A, B, H);
  return leg;
}
const golemRig = leg => ({ type: 'biped', stance: 'slam', leg, height: 1.85, hunch: 0.22, crouch: 0.1, stride: 0.42, stagger: 0.1, spread: 0.06 });
BODIES.ruin_guardian = { cell: 0.018, soft: 0.03, hide: 'rock', veins: '#ff9a2a', sculpt: S => golemRig(golemBody(S, { main: '#a28c66', dark: '#75644a', core: '#ffb040', more(S2) { S2.paint('#c98f2e', { rough: 0.35, metal: 0.8 }); S2.hoop('head', [0, 1.81, 0.2], 0.135, 0.02, 0.008); for (const s of [-1, 1]) S2.block('head', [s * 0.15, 1.65, 0.17], [0.018, 0.13, 0.08], 0.012, 0.006); S2.block('hips', [0, 0.66, 0.17], [0.1, 0.15, 0.015], 0.012, 0.01, [0.05, 0, 0]); } })) };
BODIES.magma_brute = { cell: 0.018, soft: 0.035, hide: 'rock', veins: '#ff5a12', sculpt: S => golemRig(golemBody(S, { main: '#30262a', dark: '#1d1719', core: '#ff7a22', more(S2, A, B) { for (let j = 0; j < 7; j++) { B(); S2.limb('chest', [(j - 3) * 0.08, 1.52, -0.18], [(j - 3) * 0.12, 1.72 + (j % 2) * 0.1, -0.33], 0.055, 0.008, 0.02); } } })) };
BODIES.frost_colossus = { cell: 0.0165, soft: 0.03, hide: 'ice', veins: '#58c8ff', sculpt: S => golemRig(golemBody(S, { main: '#7fb2d2', dark: '#4a7da6', core: '#8fe9ff', more(S2, A, B) {
  // A crown of icicles, a glacier growing out of one shoulder, spikes along the forearms.
  A('#b8dcef', 0.2); for (let j = 0; j < 7; j++) { const a = (j - 3) * 0.42; S2.limb('head', [Math.sin(a) * 0.1, 1.79, 0.18 + Math.cos(a) * 0.02 - Math.abs(a) * 0.05], [Math.sin(a) * 0.24, 2.06 + (j === 3 ? 0.16 : (j % 2) * 0.07), 0.08 - Math.abs(a) * 0.1], 0.032, 0.004, 0.012); }
  for (const [x, y, z, X0, Y0, Z0, r] of [[-0.5, 1.55, -0.02, -0.72, 2.08, -0.12, 0.1], [-0.42, 1.55, 0.05, -0.46, 1.98, 0.1, 0.075], [-0.58, 1.5, 0.06, -0.92, 1.82, 0.12, 0.075], [-0.38, 1.55, -0.12, -0.34, 2.0, -0.28, 0.085], [0.5, 1.55, 0, 0.66, 1.84, -0.06, 0.07], [0, 1.55, -0.22, 0.05, 1.92, -0.45, 0.09]]) S2.limb(x < -0.3 ? 'armU0' : x > 0.3 ? 'armU1' : 'chest', [x, y, z], [X0, Y0, Z0], r, 0.006, 0.02);
  for (const g of [-1, 1]) for (let j = 0; j < 3; j++) S2.limb(g < 0 ? 'armF0' : 'armF1', [g * 0.72, 0.98 - j * 0.1, -0.06], [g * (0.96 - j * 0.03), 1.1 - j * 0.12, -0.16], 0.05, 0.005, 0.02); B(); for (let j = 0; j < 5; j++) S2.limb('head', [(j - 2) * 0.04, 1.58, 0.32], [(j - 2) * 0.045, 1.4 - (j % 2) * 0.05 - (j === 2 ? 0.05 : 0), 0.33], 0.025, 0.004, 0.012);
} })) };

// ---------- Many legs, wings and none ----------

BODIES.scorpion = { cell: 0.0155, soft: 0.035, hide: 'chitin', veins: '#5a3a18', sculpt(S) {
  const A = () => S.paint('#a8702c', { rough: 0.42 }), D = () => S.paint('#4c2e16', { rough: 0.4 }), L = () => S.paint('#d8a85a', { rough: 0.45 });
  S.bone('body', 0, 0.3, 0); const tp = [[0.36, -0.42], [0.56, -0.68], [0.84, -0.78], [1.1, -0.66], [1.24, -0.42]]; tp.forEach((t, i) => S.bone('tail' + i, 0, t[0], t[1], i ? 'tail' + (i - 1) : 'body'));
  A(); S.ball('body', [0, 0.32, 0.2], [0.23, 0.12, 0.2], 0.04); for (let j = 0; j < 5; j++) { (j % 2 ? D : A)(); S.ball('body', [0, 0.33 + Math.sin(j * 0.6) * 0.015, 0.06 - j * 0.115], [0.25 - j * 0.022, 0.115, 0.085], 0.012); }
  D(); S.block('body', [0, 0.4, 0.25], [0.1, 0.02, 0.1], 0.015, 0.02, [0.2, 0, 0]); sides((i, g) => { S.paint('#ff7a2a', { glow: 2.4 }); S.ball('body', [g * 0.05, 0.415, 0.32], 0.018, 0.003); S.ball('body', [g * 0.12, 0.37, 0.35], 0.011, 0.003); D(); S.limb('body', [g * 0.05, 0.3, 0.38], [g * 0.03, 0.26, 0.47], 0.035, 0.012, 0.015); });
  [...tp, [1.2, -0.16]].reduce((a, b, i) => { (i % 2 ? A : D)(); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = 0.095 - i * 0.008; S.limb('tail' + (i - 1), [0, mix(a[0], b[0], 0.15), mix(a[1], b[1], 0.15)], [0, mix(a[0], b[0], 0.85), mix(a[1], b[1], 0.85)], r, r * 0.92, 0.012); return b; });
  L(); S.ball('tail4', [0, 1.2, -0.14], [0.085, 0.085, 0.11], 0.015); D(); S.limb('tail4', [0, 1.19, -0.05], [0, 1.06, 0.1], 0.036, 0.004, 0.012); S.paint('#c8ff4a', { glow: 2 }); S.ball('tail4', [0, 1.075, 0.085], 0.014, 0.004);
  sides((i, g) => {
    S.bone('claw' + i, g * 0.2, 0.32, 0.3, 'body').bone('pinch' + i, g * 0.45, 0.32, 0.74, 'claw' + i);
    A(); S.limb('claw' + i, [g * 0.18, 0.31, 0.28], [g * 0.42, 0.36, 0.36], 0.06, 0.055, 0.02); S.limb('claw' + i, [g * 0.42, 0.36, 0.36], [g * 0.42, 0.33, 0.58], 0.058, 0.07, 0.02); S.ball('claw' + i, [g * 0.42, 0.33, 0.68], [0.12, 0.085, 0.15], 0.02); D(); S.limb('claw' + i, [g * 0.36, 0.33, 0.78], [g * 0.33, 0.33, 0.96], 0.05, 0.03, 0.02); S.limb('claw' + i, [g * 0.33, 0.33, 0.96], [g * 0.39, 0.32, 1.08], 0.03, 0.006, 0.015); S.limb('pinch' + i, [g * 0.47, 0.33, 0.76], [g * 0.52, 0.33, 0.93], 0.045, 0.03, 0.01); S.limb('pinch' + i, [g * 0.52, 0.33, 0.93], [g * 0.43, 0.32, 1.06], 0.03, 0.006, 0.015);
    for (let j = 0; j < 4; j++) { const z = 0.16 - j * 0.13, n = `leg${i}${j}`, f = (1.5 - j) * 0.16; S.bone(n, g * 0.2, 0.3, z, 'body'); D(); S.limb(n, [g * 0.2, 0.3, z], [g * 0.42, 0.5, z + f * 0.5], 0.036, 0.03, 0.015); A(); S.limb(n, [g * 0.42, 0.5, z + f * 0.5], [g * 0.62, 0.26, z + f], 0.032, 0.022, 0.012); D(); S.limb(n, [g * 0.62, 0.26, z + f], [g * 0.7, 0.0, z + f * 1.3], 0.022, 0.006, 0.01); }
  });
  return { type: 'scorpion', height: 1.3 };
} };

// Wasp-like hive creatures. The queen shares the plan with a crown, a longer body and a brood sac.
function waspBody(S, o) {
  const Y = () => S.paint(o.main, { rough: 0.38 }), D = () => S.paint(o.dark, { rough: 0.32 }), q = o.queen;
  S.bone('body', 0, 0.3, 0).bone('head', 0, 0.34, 0.24, 'body'); const ab = q ? [[0.26, -0.2], [0.14, -0.52], [-0.02, -0.86]] : [[0.27, -0.16], [0.18, -0.36], [0.08, -0.54]]; ab.forEach((a, i) => S.bone('abd' + i, 0, a[0], a[1], i ? 'abd' + (i - 1) : 'body'));
  D(); S.ball('body', [0, 0.31, 0.05], [0.135, 0.13, 0.175], 0.04); Y(); S.ball('body', [0, 0.38, 0.06], [0.1, 0.085, 0.13], 0.02); S.paint('#6a5420', { rough: 1 }); S.ball('body', [0, 0.36, 0.17], [0.09, 0.07, 0.05], 0.03);
  Y(); S.ball('head', [0, 0.35, 0.31], [0.092, 0.095, 0.08], 0.02); S.paint(o.eye, { rough: 0.15, glow: 0.8 }); sides((i, g) => S.ball('head', [g * 0.07, 0.375, 0.335], [0.042, 0.06, 0.048], 0.006, [0, 0, g * -0.3])); D();
  sides((i, g) => { S.limb('head', [g * 0.036, 0.43, 0.34], [g * 0.09, 0.56, 0.42], 0.011, 0.009, 0.006); S.limb('head', [g * 0.09, 0.56, 0.42], [g * 0.13, 0.55, 0.56], 0.009, 0.006, 0.005); S.limb('head', [g * 0.036, 0.28, 0.36], [g * 0.055, 0.21, 0.42], 0.024, 0.016, 0.01); S.limb('head', [g * 0.055, 0.21, 0.42], [g * 0.012, 0.17, 0.44], 0.016, 0.004, 0.008); });
  const seg = q ? [[0.27, -0.2, 0.08], [0.24, -0.34, 0.17], [0.17, -0.5, 0.215], [0.08, -0.67, 0.225], [-0.02, -0.84, 0.19], [-0.11, -0.98, 0.13]] : [[0.28, -0.14, 0.05], [0.25, -0.25, 0.115], [0.2, -0.36, 0.135], [0.13, -0.47, 0.12], [0.06, -0.57, 0.085]];
  seg.forEach(([y, z, r], j) => { const b = 'abd' + Math.min(2, Math.floor(j / (seg.length / 3))); (j % 2 ? D : Y)(); S.ball(b, [0, y, z], [r, r * 0.95, q ? 0.125 : 0.085], 0.012, [0.5, 0, 0]); if (q && j > 0 && j < 5) { S.paint('#d8ff6a', { glow: 1.1 }); sides((i, g) => S.ball(b, [g * r * 0.78, y - r * 0.42, z + 0.02], [0.05, 0.062, 0.05], 0.008)); } });
  const [ey, ez] = q ? [-0.16, -1.06] : [0.02, -0.64]; D(); S.limb('abd2', [0, ey + 0.03, ez + 0.03], [0, ey - (q ? 0.2 : 0.12), ez - (q ? 0.08 : 0.05)], q ? 0.06 : 0.034, 0.003, 0.02);
  sides((i, g) => { for (let j = 0; j < 3; j++) { const n = `leg${i}${j}`, z = 0.14 - j * 0.09; S.bone(n, g * 0.08, 0.24, z, 'body'); D(); S.limb(n, [g * 0.07, 0.24, z], [g * 0.22, 0.2, z + 0.06 - j * 0.03], 0.024, 0.018, 0.01); Y(); S.limb(n, [g * 0.22, 0.2, z + 0.06 - j * 0.03], [g * 0.25, 0.0, z - 0.02 - j * 0.05], 0.019, 0.012, 0.008); D(); S.limb(n, [g * 0.25, 0.0, z - 0.02 - j * 0.05], [g * 0.21, -0.12, z + 0.04 - j * 0.05], 0.012, 0.004, 0.006); } });
  if (q) { S.paint('#f0c048', { rough: 0.3, metal: 0.5 }); for (let j = 0; j < 7; j++) { const a = (j - 3) * 0.36; S.limb('head', [Math.sin(a) * 0.07, 0.43, 0.29], [Math.sin(a) * 0.17, 0.6 + (j === 3 ? 0.08 : (j % 2) * 0.03), 0.21], 0.02, 0.004, 0.01); } sides((i, g) => S.limb('body', [g * 0.1, 0.42, 0.02], [g * 0.28, 0.56, -0.12], 0.04, 0.005, 0.02)); }
  return { type: 'wasp', height: 0.75, extra(u) {
    const m = new THREE.Mesh(wingsShape(!!q), wingMaterial(o.wing)); m.castShadow = false; u.bones.body.add(m); u.wings = m;
  } };
}
const wingGeometry = (len, g) => geo(`wing${len}${g}`, () => { const s = new THREE.Shape(); s.moveTo(0, 0.02); s.bezierCurveTo(len * 0.3, 0.12, len * 0.8, 0.16, len, 0.03); s.bezierCurveTo(len * 1.02, -0.12, len * 0.6, -0.2, 0, -0.03); const q = new THREE.ShapeGeometry(s, 14); q.rotateX(-Math.PI / 2); if (g < 0) q.scale(-1, 1, 1); q.computeVertexNormals(); return q; });
// All four wings are one shape: every corner knows its hinge, how far the wing is swept back, its side and its place in the beat; the card does the beating.
const WING_BEAT = { value: 0 };
const wingsShape = q => geo('wings' + q, () => { const L = []; for (const g of [-1, 1]) for (const [k, len, a] of [[0, q ? 1.05 : 0.72, 0.35], [1, q ? 0.75 : 0.5, 0.85]]) { const w = wingGeometry(len, g).clone(), n = w.attributes.position.count, H = [], B = []; for (let i = 0; i < n; i++) { H.push(g * 0.07, 0.12, 0.05 - k * 0.09); B.push(g * a, g, k * 0.7); } w.setAttribute('hinge', new THREE.Float32BufferAttribute(H, 3)); w.setAttribute('beat', new THREE.Float32BufferAttribute(B, 3)); L.push(w); } const all = THREE.BufferGeometryUtils.mergeBufferGeometries(L); all.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.12, 0), q ? 1.2 : 0.85); for (const w of L) w.dispose(); return all; });
function wingMaterial(col) {
  const key = 'scwing' + col; if (MAT_CACHE[key]) return MAT_CACHE[key];
  const m = MAT_CACHE[key] = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.15, metalness: 0.2, depthWrite: false, emissive: col, emissiveIntensity: 0.22 });
  m.onBeforeCompile = sh => { sh.uniforms.wingBeat = WING_BEAT;
    sh.vertexShader = 'attribute vec3 hinge, beat; uniform float wingBeat;\nvec3 onWing(vec3 v) { float f = beat.y * (0.25 + sin(wingBeat + beat.z) * 0.75), c = cos(f), s = sin(f), d = cos(beat.x), e = sin(beat.x); v = vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); return vec3(d * v.x + e * v.z, v.y, d * v.z - e * v.x); }\n'
      + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = onWing(objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = onWing(transformed) + hinge;'); };
  m.customProgramCacheKey = () => 'wings'; return m;
}
BODIES.hive_drone = { cell: 0.0125, soft: 0.035, hide: 'chitin', veins: '#7a5a10', sculpt: S => waspBody(S, { main: '#d89a1e', dark: '#241a12', eye: '#c02a1a', wing: '#f6ecc0' }) };
BODIES.hive_queen = { cell: 0.0115, soft: 0.04, hide: 'chitin', veins: '#8aa020', sculpt: S => waspBody(S, { main: '#c4861a', dark: '#2a1626', eye: '#d02a4a', wing: '#ffe6a0', queen: true }) };

// The Sand Wyrm: a column of plated rings rising from the ground, a mouth that opens in three.
BODIES.sand_wyrm = { cell: 0.021, soft: 0.09, hide: 'chitin', veins: '#7a4a18', sculpt(S) {
  const n = 9, A = () => S.paint('#b98a48', { rough: 0.55 }), D = () => S.paint('#5e3d22', { rough: 0.6 }), B = () => S.paint('#dcc08a', { rough: 0.7 }), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([0, t * 2.05 - 0.15, -0.15 - Math.sin(t * Math.PI * 1.05) * 0.42 + t * t * 0.62]); }
  for (let i = 0; i < n; i++) S.bone('s' + i, ...pts[i], i ? 's' + (i - 1) : null);
  S.bone('head', ...pts[n], 's' + (n - 1));
  for (let i = 0; i < n * 2; i++) {
    const t = i / (n * 2), j = Math.floor(i / 2), a = pts[j], b = pts[j + 1], f = i % 2 / 2, c = [0, mix(a[1], b[1], f), mix(a[2], b[2], f)], ti = Math.atan2(b[2] - a[2], b[1] - a[1]), r = mix(0.36, 0.235, t);
    (i % 2 ? D : A)(); S.drum('s' + j, c, r * (i % 2 ? 0.94 : 1.04), 0.085, 0.05, 0.025, [ti, 0, 0]); B(); S.ball('s' + j, [0, c[1], c[2] + r * 0.62], [r * 0.6, 0.075, r * 0.45], 0.02, [ti, 0, 0]);
    if (i % 2 === 0) { D(); for (const s of [-1, 0, 1]) { const x = Math.sin(s * 0.75) * r, z = -Math.cos(s * 0.75) * r; S.limb('s' + j, [x * 0.9, c[1], c[2] + z * 0.9], [x * 1.45, c[1] + 0.13, c[2] + z * 1.42], 0.06, 0.006, 0.025); } }
  }
  const h = pts[n], hz = h[2]; A(); S.ball('head', [0, h[1] + 0.08, hz + 0.08], [0.26, 0.23, 0.3], 0.06); S.paint('#5a140c', { rough: 0.5 }); S.cutBall('head', [0, h[1] + 0.08, hz + 0.42], [0.17, 0.17, 0.26], 0.03); S.ball('head', [0, h[1] + 0.08, hz + 0.16], [0.17, 0.17, 0.06], 0.004);
  S.paint('#ffa030', { glow: 2.4 }); S.ball('head', [0, h[1] + 0.08, hz + 0.21], [0.06, 0.06, 0.03], 0.004);
  sides((i, g) => { for (const [x, y, z, r] of [[0.19, 0.2, 0.16, 0.026], [0.225, 0.13, 0.08, 0.02], [0.14, 0.265, 0.1, 0.018]]) S.ball('head', [g * x, h[1] + y, hz + z], r, 0.004); D(); S.limb('head', [g * 0.15, h[1] + 0.24, hz - 0.04], [g * 0.32, h[1] + 0.52, hz - 0.3], 0.07, 0.006, 0.03); S.limb('head', [g * 0.22, h[1] + 0.08, hz - 0.04], [g * 0.47, h[1] + 0.2, hz - 0.22], 0.06, 0.006, 0.03); S.paint('#ffa030', { glow: 2.4 }); });
  const J = [Math.PI / 2, Math.PI / 2 + TAU3, Math.PI / 2 - TAU3];
  J.forEach((a, i) => { const x = Math.cos(a), y = Math.sin(a), at = (r, z) => [x * r, h[1] + 0.08 + y * r, hz + z]; S.bone('jaw' + i, ...at(0.2, 0.22), 'head'); A(); S.limb('jaw' + i, at(0.2, 0.22), at(0.215, 0.46), 0.1, 0.075, 0.03); D(); S.limb('jaw' + i, at(0.215, 0.46), at(0.06, 0.68), 0.07, 0.012, 0.03); S.paint('#f0e2c0', { rough: 0.35, detail: 0 }); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const b = a + s * 0.3; S.limb('jaw' + i, [Math.cos(b) * 0.18, h[1] + 0.08 + Math.sin(b) * 0.18, hz + 0.3 + k * 0.08], [Math.cos(b) * 0.085, h[1] + 0.08 + Math.sin(b) * 0.085, hz + 0.34 + k * 0.08], 0.018, 0.003, 0.006); } });
  return { type: 'wyrm', n, height: 2.5, extra(u) { J.forEach((a, i) => { u.bones['jaw' + i].userData.ax = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0); }); } };
} };

BODIES.dragonling = { cell: 0.0165, soft: 0.07, hide: 'scales', veins: '#ff5a1a', sculpt(S) {
  const A = () => S.paint('#a02a1e', { rough: 0.45 }), D = () => S.paint('#3a1518', { rough: 0.5 }), B = () => S.paint('#e0a860', { rough: 0.55 }), H = () => S.paint('#e8d8b0', { rough: 0.4, detail: 0 });
  S.bone('body', 0, 0.55, 0).bone('neck', 0, 0.68, 0.3, 'body').bone('head', 0, 0.98, 0.58, 'neck').bone('jaw', 0, 0.95, 0.66, 'head'); [[0.52, -0.38], [0.42, -0.72], [0.36, -1.06], [0.38, -1.38]].forEach((t, i) => S.bone('tail' + i, 0, t[0], t[1], i ? 'tail' + (i - 1) : 'body'));
  A(); S.ball('body', [0, 0.57, 0.12], [0.2, 0.21, 0.28], 0.1); S.ball('body', [0, 0.54, -0.2], [0.155, 0.16, 0.24], 0.1); B(); S.ball('body', [0, 0.46, 0.1], [0.13, 0.13, 0.27], 0.03); A(); S.limb('neck', [0, 0.64, 0.24], [0, 0.84, 0.46], 0.14, 0.095, 0.08); S.limb('neck', [0, 0.84, 0.46], [0, 0.98, 0.56], 0.095, 0.085, 0.05); B(); S.limb('neck', [0, 0.56, 0.32], [0, 0.82, 0.53], 0.085, 0.05, 0.02);
  A(); S.ball('head', [0, 1.02, 0.62], [0.1, 0.09, 0.13], 0.04); S.limb('head', [0, 1.01, 0.7], [0, 0.98, 0.92], 0.068, 0.046, 0.035); D(); S.limb('jaw', [0, 0.945, 0.66], [0, 0.93, 0.88], 0.048, 0.03, 0.012); S.paint('#ff8a2a', { glow: 1.6 }); S.ball('jaw', [0, 0.965, 0.72], [0.034, 0.012, 0.09], 0.004);
  sides((i, g) => { S.paint('#ffd23a', { glow: 2.8 }); S.ball('head', [g * 0.076, 1.05, 0.7], [0.012, 0.015, 0.02], 0.003); D(); S.limb('head', [g * 0.06, 1.09, 0.72], [g * 0.08, 1.1, 0.58], 0.024, 0.024, 0.02); H(); S.limb('head', [g * 0.06, 1.09, 0.55], [g * 0.12, 1.2, 0.36], 0.032, 0.02, 0.015); S.limb('head', [g * 0.12, 1.2, 0.36], [g * 0.13, 1.31, 0.27], 0.02, 0.004, 0.012); for (const z of [0.78, 0.84, 0.9]) S.limb('head', [g * 0.043, 0.965, z], [g * 0.045, 0.925, z + 0.005], 0.009, 0.002, 0.003); });
  D(); [[1.0, 0.45], [0.88, 0.32], [0.82, 0.12], [0.78, -0.06], [0.74, -0.24], [0.66, -0.42]].forEach(([y, z], j) => S.limb(j < 2 ? 'neck' : 'body', [0, y - 0.04, z], [0, y + 0.08, z - 0.1], 0.03, 0.004, 0.015));
  A(); [[0.54, -0.3, 0.12], [0.42, -0.72, 0.075], [0.36, -1.06, 0.048], [0.38, -1.38, 0.028], [0.46, -1.62, 0.012]].reduce((a, b, i) => { S.limb('tail' + (i - 1), [0, a[0], a[1]], [0, b[0], b[1]], a[2], b[2], 0.05); return b; }); D(); S.block('tail3', [0, 0.46, -1.66], [0.09, 0.012, 0.1], 0.01, 0.01, [-0.3, 0.78, 0]);
  [['FR', -1, 1], ['FL', 1, 1], ['BR', -1, 0], ['BL', 1, 0]].forEach(([n0, g, f]) => { const z = f ? 0.22 : -0.24; S.bone('up' + n0, g * 0.14, 0.5, z, 'body'); A(); S.limb('up' + n0, [g * 0.14, 0.5, z], [g * 0.2, 0.3, z + 0.06], 0.075, 0.045, 0.05); S.limb('up' + n0, [g * 0.2, 0.3, z + 0.06], [g * 0.2, 0.13, z - 0.04], 0.042, 0.032, 0.02); H(); for (const x of [-1, 0, 1]) S.limb('up' + n0, [g * 0.2 + x * 0.025, 0.11, z - 0.03], [g * 0.2 + x * 0.045, 0.05, z + 0.05], 0.018, 0.004, 0.01); });
  sides((i, g) => { S.bone('wingA' + i, g * 0.15, 0.74, 0.08, 'body').bone('wingB' + i, g * 0.72, 0.92, 0.12, 'wingA' + i); A(); S.limb('wingA' + i, [g * 0.13, 0.7, 0.08], [g * 0.72, 0.92, 0.12], 0.055, 0.032, 0.03); D(); S.limb('wingB' + i, [g * 0.72, 0.92, 0.12], [g * 1.42, 0.86, -0.12], 0.03, 0.008, 0.015); S.limb('wingB' + i, [g * 0.72, 0.92, 0.12], [g * 1.18, 0.82, -0.5], 0.022, 0.006, 0.01); S.limb('wingB' + i, [g * 0.72, 0.92, 0.12], [g * 0.82, 0.8, -0.64], 0.022, 0.006, 0.01); H(); S.limb('wingB' + i, [g * 0.72, 0.94, 0.12], [g * 0.74, 1.04, 0.2], 0.018, 0.003, 0.01); });
  return { type: 'drake', height: 1.35, extra(u) { for (const i of [0, 1]) { const g = i ? 1 : -1, V = (b, tris) => skinFlap(u.bones[b + i], u.sc.bones.find(q => q.name === b + i).p, tris.map(t => [t[0] * g, t[1], t[2]]), '#7a2018'); V('wingB', [[0.72, 0.92, 0.12], [1.42, 0.86, -0.12], [1.18, 0.82, -0.5], [0.72, 0.92, 0.12], [1.18, 0.82, -0.5], [0.82, 0.8, -0.64]]); V('wingA', [[0.13, 0.7, 0.08], [0.72, 0.92, 0.12], [0.82, 0.8, -0.64], [0.13, 0.7, 0.08], [0.82, 0.8, -0.64], [0.1, 0.68, -0.32]]); } } };
} };
// Thin skin stretched between wing bones, sagging a little.
function skinFlap(bone, origin, tri, color) {
  const pos = [];
  for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = tri.slice(t, t + 3), N = 6, P = (i, j) => { const u = i / N, v = j / N, w = 1 - u - v, s = u * v * w * 2.2 + v * u * 0.12; return [a[0] * w + b[0] * u + c[0] * v - origin[0], a[1] * w + b[1] * u + c[1] * v - origin[1] - s, a[2] * w + b[2] * u + c[2] * v - origin[2] + u * v * 0.35]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { pos.push(...P(i, j), ...P(i + 1, j), ...P(i, j + 1)); if (i + j < N - 1) pos.push(...P(i + 1, j), ...P(i + 1, j + 1), ...P(i, j + 1)); } }
  const key = 'flap' + pos.length + tri[0].join() + tri[1].join(), g = geo(key, () => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); return smoothNormals(q); });
  const m = mesh(g, mat(color, { side: THREE.DoubleSide, rough: 0.6 }), 0, 0, 0, bone); m.frustumCulled = false; return m;
}

BODIES.night_bat = { cell: 0.0115, soft: 0.04, hide: 'fur', sculpt(S) {
  const F = () => S.paint('#3c2c46', { rough: 0.95 }), D = () => S.paint('#1d1424', { rough: 0.8 });
  S.bone('body', 0, 0.2, 0); F(); S.ball('body', [0, 0.19, -0.02], [0.095, 0.13, 0.1], 0.05); S.ball('body', [0, 0.31, 0.06], [0.082, 0.08, 0.085], 0.03); S.paint('#6a4a5c', { rough: 0.8 }); S.ball('body', [0, 0.285, 0.13], [0.04, 0.03, 0.03], 0.02); D(); S.ball('body', [0, 0.265, 0.13], [0.03, 0.013, 0.025], 0.004); S.paint('#f2ead2', { rough: 0.4, detail: 0 }); sides((i, g) => S.limb('body', [g * 0.018, 0.275, 0.148], [g * 0.019, 0.24, 0.15], 0.008, 0.002, 0.002));
  sides((i, g) => { D(); S.limb('body', [g * 0.045, 0.36, 0.05], [g * 0.1, 0.52, 0.03], 0.042, 0.006, 0.02); S.paint('#ff3a2a', { glow: 3.2 }); S.ball('body', [g * 0.036, 0.325, 0.133], 0.0115, 0.002); D(); S.bone('wingA' + i, g * 0.07, 0.25, 0, 'body').bone('wingB' + i, g * 0.36, 0.34, 0.03, 'wingA' + i); S.limb('wingA' + i, [g * 0.06, 0.24, 0], [g * 0.36, 0.34, 0.03], 0.022, 0.013, 0.015); S.limb('wingB' + i, [g * 0.36, 0.34, 0.03], [g * 0.78, 0.3, -0.06], 0.012, 0.004, 0.008); S.limb('wingB' + i, [g * 0.36, 0.34, 0.03], [g * 0.62, 0.27, -0.3], 0.01, 0.004, 0.006); S.limb('body', [g * 0.04, 0.09, -0.02], [g * 0.05, 0.02, 0.02], 0.014, 0.006, 0.01); });
  return { type: 'bat', height: 0.6, extra(u) { for (const i of [0, 1]) { const g = i ? 1 : -1, V = (b, t) => skinFlap(u.bones[b + i], u.sc.bones.find(q => q.name === b + i).p, t.map(p => [p[0] * g, p[1], p[2]]), '#4a2a52'); V('wingB', [[0.36, 0.34, 0.03], [0.78, 0.3, -0.06], [0.62, 0.27, -0.3]]); V('wingA', [[0.06, 0.24, 0], [0.36, 0.34, 0.03], [0.62, 0.27, -0.3], [0.06, 0.24, 0], [0.62, 0.27, -0.3], [0.06, 0.14, -0.14]]); } } };
} };

BODIES.wraith = { cell: 0.0155, soft: 0.09, hide: 'hide', veins: '#7fa0ff', sculpt(S) {
  const C = c => S.paint(c || '#5a6590', { rough: 0.95 }), B = () => S.paint('#cdd6ec', { rough: 0.6 });
  S.bone('hips', 0, 0.95, 0).bone('chest', 0, 1.1, 0, 'hips').bone('head', 0, 1.5, 0.05, 'chest'); [[0.85, -0.02], [0.6, -0.08], [0.35, -0.16]].forEach((t, i) => S.bone('tail' + i, 0, t[0], t[1], i ? 'tail' + (i - 1) : 'hips'));
  C(); S.ball('chest', [0, 1.3, 0], [0.18, 0.2, 0.13], 0.1); S.ball('head', [0, 1.62, 0.02], [0.14, 0.17, 0.155], 0.05); S.limb('head', [0, 1.72, -0.02], [0, 1.8, -0.17], 0.07, 0.01, 0.05); S.paint('#0a0c18', { rough: 1, detail: 0 }); S.cutBall('head', [0, 1.6, 0.15], [0.088, 0.115, 0.12], 0.02); S.ball('head', [0, 1.6, 0.06], [0.09, 0.115, 0.05], 0.004); S.paint('#cfe4ff', { glow: 3.4 }); sides((i, g) => S.ball('head', [g * 0.036, 1.625, 0.115], [0.018, 0.009, 0.01], 0.002, [0, 0, g * 0.35]));
  C(); S.limb('hips', [0, 1.2, 0], [0, 0.85, -0.02], 0.14, 0.17, 0.08); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, r = 0.13, len = 0.12 + (j * 7 % 5) * 0.06; let p = [Math.cos(a) * r, 0.9, Math.sin(a) * r - 0.02]; for (let k = 0; k < 3; k++) { const q = [Math.cos(a) * (r + 0.05 + k * 0.035), 0.62 - k * 0.24 + (k === 2 ? 0.2 - len : 0), Math.sin(a) * (r + 0.04 + k * 0.03) - 0.08 * (k + 1)]; C(k ? '#6e7cb0' : '#5a6590'); S.limb('tail' + k, p, q, 0.075 - k * 0.022, 0.053 - k * 0.022, 0.04); p = q; } }
  sides((i, g) => { S.bone('armU' + i, g * 0.18, 1.42, 0.02, 'chest').bone('armF' + i, g * 0.24, 1.14, 0.02, 'armU' + i); C(); S.limb('armU' + i, [g * 0.16, 1.42, 0.02], [g * 0.24, 1.14, 0.02], 0.075, 0.07, 0.05); S.limb('armF' + i, [g * 0.24, 1.14, 0.02], [g * 0.26, 0.92, 0.03], 0.06, 0.085, 0.03); S.limb('armF' + i, [g * 0.27, 0.95, 0.0], [g * 0.3, 0.72, -0.06], 0.06, 0.008, 0.04); B(); S.limb('armF' + i, [g * 0.25, 1.0, 0.03], [g * 0.265, 0.84, 0.045], 0.022, 0.028, 0.01); for (const f of [-1.5, -0.5, 0.5, 1.5]) S.limb('armF' + i, [g * 0.265 + f * 0.014, 0.84, 0.045], [g * 0.27 + f * 0.034, 0.66, 0.09], 0.012, 0.003, 0.006); });
  return { type: 'wraith', height: 1.85 };
} };

BODIES.bio_slime = { cell: 0.018, soft: 0.25, hide: 'gel', sculpt(S) {
  S.bone('body', 0, 0, 0).bone('top', 0, 0.3, 0, 'body'); const G = () => S.paint('#2fcf8e', { rough: 0.1, detail: 0 });
  G(); S.ball('body', [0, 0.16, 0], [0.46, 0.2, 0.44], 0.1); S.ball('top', [0, 0.36, 0], [0.33, 0.29, 0.31], 0.16); S.ball('top', [0.12, 0.56, -0.05], 0.1, 0.12); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + 0.3; S.ball('body', [Math.cos(a) * 0.42, 0.08, Math.sin(a) * 0.4], [0.13, 0.07, 0.12], 0.08); }
  S.paint('#0c2018', { rough: 0.1, detail: 0 }); sides((i, g) => S.ball('top', [g * 0.11, 0.43, 0.27], [0.042, 0.055, 0.03], 0.005)); S.cutBall('top', [0, 0.31, 0.34], [0.1, 0.028, 0.06], 0.02); S.paint('#e8ffd0', { glow: 1.5 }); sides((i, g) => S.ball('top', [g * 0.11 + 0.012, 0.448, 0.294], 0.012, 0.002));
  return { type: 'blob', height: 0.75 };
} };

// Which sculpted body each enemy uses. Enemies not listed keep their own (people use the motion-captured bodies).
const BODY_OF = {
  scrap_bot: 'scrap_bot', scrap_drone: 'drone', breaker: 'breaker', bio_slime: 'bio_slime', cyber_wolf: 'cyber_wolf', yeti: 'yeti', frost_wolf: 'frost_wolf', sentry_bot: 'sentry_bot',
  panther: 'panther', lizardman: 'lizardman', hive_drone: 'hive_drone', sporeling: 'sporeling', sand_scorpion: 'scorpion', ruin_guardian: 'ruin_guardian', skeleton_archer: 'skeleton_archer',
  husk: 'husk', night_bat: 'night_bat', wraith: 'wraith', bone_sentinel: 'bone_sentinel', werewolf: 'werewolf', imp: 'imp', magma_brute: 'magma_brute', dragonling: 'dragonling', mech_walker: 'mech_walker',
  scrap_titan: 'scrap_titan', frost_colossus: 'frost_colossus', hive_queen: 'hive_queen', sand_wyrm: 'sand_wyrm',
};
const BODY_SCALE = { scrap_bot: 1.32, breaker: 0.95, cyber_wolf: 1.12, frost_wolf: 1.1, panther: 1.12, yeti: 1.4, werewolf: 1.18, sentry_bot: 1.08, lizardman: 1.05, hive_drone: 1.25, sporeling: 0.95, sand_scorpion: 1.05, ruin_guardian: 1.32, magma_brute: 1.25, imp: 0.8,
  scrap_drone: 0.95, night_bat: 1.15, dragonling: 1.15, mech_walker: 1.0, scrap_titan: 1.95, frost_colossus: 2.5, hive_queen: 2.7, sand_wyrm: 2.1 };
function sculptedEnemy(type) {
  const b = BODY_OF[type.id];
  if (!b) return null;
  const o = type.model;
  return makeSculpted(b, { scale: BODY_SCALE[type.id] || 1, weapon: o.weapon, eyes: o.eyes, accent: o.accent });
}
// Sculpt the bodies a planet needs while the screen is covered, so none is made in the middle of a fight.
function prepareBodies(planet) {
  BODY_QUEUE.length = 0;
  const want = new Set();
  for (const z of ZONES) if (z.planet === planet.id) for (const id of [...(z.enemies || []), ...(z.night || [])]) want.add(id);
  for (const s of MAIN_QUEST) if (s.boss && ZONE_BY_ID[s.zone] && ZONE_BY_ID[s.zone].planet === planet.id) { want.add(s.boss); const m = ENEMY_TYPES[s.boss].boss; if (m && m.minion) want.add(m.minion); }
  if (planet.id === 'haven') want.add('breaker');
  if (planet.id === 'verdant') for (const id of ['panther', 'lizardman', 'hive_drone', 'sporeling', 'hive_queen']) want.add(id); // friends, not enemies: js/greenfolk.js
  const hands = viewModelBodies(), list = [...want].map(id => BODY_OF[id]);
  if (planet.id === 'haven') list.push('harrow_hull', 'harrow_thigh', 'harrow_shin');
  BODY_QUEUE = (R.cam && R.cam.mode === 'first' ? [...hands, ...list] : [...list, ...hands]).filter(b => b && !SCULPTS[b]);
}
let BODY_QUEUE = [];
// Are the bodies of these enemies made? If not, they move to the front of the queue.
function bodiesReady(types) {
  let ready = true;
  for (const t of types) { const b = BODY_OF[t]; if (!b || SCULPTS[b]) continue; ready = false; if (!askSculpt(b)) { const i = BODY_QUEUE.indexOf(b); if (i > 0) BODY_QUEUE.splice(i, 1); if (i !== 0) BODY_QUEUE.unshift(b); } }
  return ready;
}
// A few milliseconds of sculpting per frame.
function sculptNext(ms = 5) {
  while (BODY_QUEUE.length && SCULPTS[BODY_QUEUE[0]]) BODY_QUEUE.shift();
  if (!BODY_QUEUE.length) return;
  if (ms < 1000 && askSculpt(BODY_QUEUE[0])) { for (const b of BODY_QUEUE) askSculpt(b); return; } // the workers do it
  if (sculptSlice(BODY_QUEUE[0], ms)) BODY_QUEUE.shift();
}

// Shade: a dancer who stopped an evening. Very thin, a black coat with long tails, a hood, and under it a plain pale mask with two hollows.
BODIES.shade = { cell: 0.0145, soft: 0.06, hide: 'hide', sculpt(S) {
  const K = () => S.paint('#0d0c11', { rough: 0.85, detail: 0.6 }), C = () => S.paint('#15131a', { rough: 0.95, detail: 0.8 }), M = () => S.paint('#2a2730', { rough: 0.6, detail: 0.4 }), W = () => S.paint('#c9c0b0', { rough: 0.8, detail: 0.5 });
  const leg = bipedBones(S, { hip: 1.0, chest: 1.22, head: [1.62, 0.05], sh: [0.205, 1.53, 0], el: [0.33, 1.22, -0.02], ha: [0.41, 0.9, 0.04], lg: [0.095, 0.96, 0], kn: [0.115, 0.52, 0.05], an: [0.12, 0.1, -0.03] });
  // the coat: narrow shoulders, a waist, lapels, a bent back; a neckcloth that was white
  C(); S.ball('hips', [0, 0.99, 0], [0.12, 0.1, 0.095], 0.05); S.limb('chest', [0, 1.04, 0], [0, 1.26, 0], 0.092, 0.108, 0.05); S.ball('chest', [0, 1.4, -0.004], [0.165, 0.175, 0.112], 0.06); S.ball('chest', [0, 1.5, -0.045], [0.15, 0.1, 0.08], 0.06); M(); sides((i, g) => { S.limb('chest', [g * 0.075, 1.55, 0.07], [g * 0.018, 1.24, 0.115], 0.024, 0.01, 0.01); S.limb('chest', [g * 0.1, 1.5, 0.075], [g * 0.075, 1.42, 0.102], 0.012, 0.018, 0.012); }); S.paint('#6f685c', { rough: 0.95, detail: 0.7 }); S.ball('chest', [0, 1.525, 0.083], [0.030, 0.036, 0.022], 0.012); S.limb('chest', [0.004, 1.50, 0.1], [0.014, 1.41, 0.114], 0.018, 0.009, 0.010); K(); for (let j = 0; j < 4; j++) S.ball('chest', [0.028, 1.33 - j * 0.055, 0.112 - j * 0.004], 0.0085, 0.002);
  // hood, deep, with folds down to the shoulders; the mask far inside
  C(); S.ball('head', [0, 1.755, 0.012], [0.115, 0.155, 0.148], 0.03); S.carve(q => q.cutBall('head', [0, 1.725, 0.165], [0.074, 0.112, 0.13])); S.limb('head', [0, 1.85, -0.03], [0, 1.83, -0.17], 0.075, 0.02, 0.05); S.limb('head', [0, 1.875, 0.07], [0, 1.895, -0.02], 0.02, 0.04, 0.03); S.ball('chest', [0, 1.575, -0.015], [0.165, 0.055, 0.115], 0.035); S.ball('chest', [0, 1.6, -0.06], [0.1, 0.06, 0.075], 0.04); K(); S.ball('head', [0, 1.72, 0.03], [0.07, 0.1, 0.06], 0.004);
  // the tails of the coat, down to the ankles, in rags
  [[0.98, -0.06], [0.7, -0.14], [0.42, -0.22]].forEach((t, i) => S.bone('tail' + i, 0, t[0], t[1], i ? 'tail' + (i - 1) : 'hips')); C(); for (let j = 0; j < 8; j++) { const a = Math.PI + (j / 7 - 0.5) * 3.9; let p = [Math.sin(a) * 0.125, 1.04, Math.cos(a) * 0.1]; for (let k = 0; k < 3; k++) { const e = (j * 5 % 3) * 0.05, q = [Math.sin(a) * (0.165 + k * 0.04), 0.74 - k * 0.29 + (k === 2 ? e : 0), Math.cos(a) * (0.15 + k * 0.05)]; S.limb('tail' + k, p, q, 0.058 - k * 0.012, 0.05 - k * 0.019, 0.05); p = q; } }
  sides((i, g) => {
    C(); S.ball('armU' + i, [g * 0.2, 1.525, 0], [0.066, 0.062, 0.07], 0.03); S.limb('armU' + i, [g * 0.205, 1.52, 0], [g * 0.33, 1.22, -0.02], 0.052, 0.036, 0.03); S.limb('armF' + i, [g * 0.33, 1.22, -0.02], [g * 0.4, 0.97, 0.03], 0.036, 0.034, 0.02); M(); S.hoop('armF' + i, [g * 0.398, 0.975, 0.029], 0.037, 0.011, 0.004); W(); S.hoop('armF' + i, [g * 0.405, 0.95, 0.033], 0.03, 0.009, 0.004); S.paint('#b9b0a2', { rough: 0.8, detail: 0.3 }); fist(S, i, g, 0.95, 0.008);
    K(); S.limb('legU' + i, [g * 0.095, 0.96, 0], [g * 0.115, 0.52, 0.05], 0.068, 0.044, 0.04); S.limb('legL' + i, [g * 0.115, 0.52, 0.05], [g * 0.12, 0.13, -0.015], 0.044, 0.032, 0.02); S.limb('foot' + i, [g * 0.12, 0.05, -0.03], [g * 0.122, 0.032, 0.16], 0.04, 0.018, 0.02);
  });
  return { type: 'biped', stance: 'one', leg, height: 1.98, hunch: 0.14, crouch: 0.05, stride: 0.5, extra(u) { if (typeof shadeMask === 'function') shadeMask(u.bones.head); } };
} };
BODY_OF.shade = 'shade'; BODY_SCALE.shade = 1.4;
BODIES.egg = { cell: 0.015, soft: 0.2, hide: 'gel', sculpt(S) {
  S.bone('body', 0, 0, 0).bone('top', 0, 0.3, 0, 'body'); S.paint('#b8d83a', { rough: 0.15, detail: 0 }); S.ball('top', [0, 0.42, 0], [0.27, 0.38, 0.27], 0.05); S.paint('#5a3a1a', { rough: 0.6 }); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; S.limb('body', [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4], [Math.cos(a) * 0.25, 0.26, Math.sin(a) * 0.25], 0.06, 0.035, 0.04); S.limb('body', [Math.cos(a) * 0.25, 0.26, Math.sin(a) * 0.25], [Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2], 0.035, 0.012, 0.03); }
  return { type: 'blob', height: 0.85 };
} };
BODY_OF.hive_egg = 'egg'; BODY_SCALE.hive_egg = 1.1;

// Pieces of armour that make the two human bosses more than tall people. Origin: between the shoulders.
BODIES.kit_raxa = { cell: 0.013, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const P = (c, r = 0.45, m = 0.3) => S.paint(c, { rough: r, metal: m }), D = '#24242a';
  P('#2a282c', 0.7, 0.55); sides((i, g) => { S.ball('b', [g * 0.24, 0.0, 0], [0.13, 0.1, 0.13], 0.01, [0, 0, g * -0.4]); S.carve(q => q.cutBlock('b', [g * 0.2, -0.12, 0], [0.2, 0.08, 0.3], 0.01)); S.block('b', [g * 0.3, 0.07, 0], [0.07, 0.02, 0.1], 0.012, 0.01, [0, 0, g * -0.5]); });
  P(D, 0.5, 0.6); S.block('b', [0, -0.12, -0.19], [0.17, 0.18, 0.07], 0.04, 0.02); P('#5a1d1c', 0.9, 0); S.block('b', [0, -0.05, -0.26], [0.1, 0.12, 0.03], 0.02, 0.01); sides((i, g) => { P(D, 0.5, 0.6); S.limb('b', [g * 0.13, -0.05, -0.24], [g * 0.2, -0.38, -0.3], 0.062, 0.045, 0.015); S.paint('#ff8a3c', { glow: 2.6 }); S.ball('b', [g * 0.203, -0.4, -0.303], [0.034, 0.02, 0.034], 0.003); });
  // The shoulder cannon.
  P(D, 0.45, 0.6); S.limb('b', [-0.22, 0.02, -0.16], [-0.27, 0.24, -0.1], 0.045, 0.04, 0.02); S.block('b', [-0.27, 0.27, -0.06], [0.07, 0.065, 0.17], 0.025, 0.012); P('#5a1d1c', 0.9, 0); S.block('b', [-0.27, 0.335, -0.06], [0.05, 0.018, 0.13], 0.01, 0.006); P('#8f9298', 0.35, 0.8); S.limb('b', [-0.27, 0.27, 0.08], [-0.27, 0.27, 0.42], 0.038, 0.034, 0.008); P(D, 0.4, 0.6); S.limb('b', [-0.27, 0.27, 0.38], [-0.27, 0.27, 0.45], 0.05, 0.05, 0.006); S.paint('#ff7a2c', { glow: 3 }); S.ball('b', [-0.27, 0.27, 0.49], [0.026, 0.026, 0.02], 0.003); return {};
} };
BODIES.kit_voss = { cell: 0.013, hide: 'metal', sculpt(S) {
  S.bone('b', 0, 0, 0); const P = (c, r = 0.4, m = 0.3) => S.paint(c, { rough: r, metal: m }), I = '#44474d', A = '#5e4a2c', R0 = '#121015';
  sides((i, g) => { P(I, 0.55, 0.65); S.ball('b', [g * 0.25, 0.01, 0], [0.15, 0.1, 0.15], 0.01, [0, 0, g * -0.35]); S.carve(q => q.cutBlock('b', [g * 0.2, -0.12, 0], [0.22, 0.08, 0.3], 0.01)); P(A, 0.3, 0.8); S.hoop('b', [g * 0.255, -0.035, 0], 0.135, 0.016, 0.006, [0, 0, g * -0.12]); for (let j = 0; j < 3; j++) S.limb('b', [g * (0.25 + j * 0.045), 0.08 - j * 0.03, 0], [g * (0.33 + j * 0.07), 0.24 - j * 0.07, -0.05], 0.026, 0.004, 0.01); P(R0, 0.9, 0); S.limb('b', [g * 0.1, 0.02, -0.12], [g * 0.17, 0.2, -0.13], 0.03, 0.03, 0.03); S.limb('b', [g * 0.1, 0.02, -0.1], [g * 0.12, 0.13, 0.02], 0.025, 0.02, 0.03); });
  P(A, 0.3, 0.8); S.block('b', [0, -0.13, 0.135], [0.05, 0.06, 0.018], 0.012, 0.008, [-0.1, 0, 0.78]); S.paint('#ff6a2c', { glow: 3 }); S.ball('b', [0, -0.13, 0.158], 0.024, 0.003);
  // A broken ring of the Gate, carried like a halo.
  for (let j = 0; j < 26; j++) { const a = j / 26 * TAU + 0.2; if (j % 9 === 4) continue; const q = r => [Math.cos(a) * r, 0.34 + Math.sin(a) * r, -0.2]; P(j % 3 ? '#4a4038' : A, 0.4, 0.7); S.block('b', q(0.4), [0.026, 0.045, 0.02], 0.01, 0.004, [0, 0, a]); if (j % 3 === 0) { S.limb('b', q(0.43), q(0.55), 0.02, 0.003, 0.006); S.paint('#ff6a2c', { glow: 2.6 }); S.ball('b', q(0.365), 0.012, 0.002); } } P(A, 0.4, 0.7); S.limb('b', [0, -0.08, -0.16], [0, -0.05, -0.2], 0.03, 0.02, 0.01); return {};
} };
const BOSS_KITS = { syndicate_captain: 'kit_raxa', admiral_voss: 'kit_voss' };
function wearKit(v, name) {
  const u = v.userData;
  if (u.kind !== 'human') return v;
  const sc = buildSculpt(name), m = mesh(sc.geometry, sculptMaterial(sc.def.hide), 0, u.base.sockets.chest.shoulderY * 1.8 / u.base.size.height, 0, u.chest);
  m.receiveShadow = true;
  return v;
}

// ---------- Spacecraft (flight between planets) ----------
// Nose towards +Z.
BODIES.fighter = { cell: 0.034, hide: 'plate', sculpt(S) {
  S.bone('body', 0, 0, 0); const P = (c, r = 0.45, m = 0.35) => S.paint(c, { rough: r, metal: m }), D = '#30303a', RD = '#7c1c2c', L = '#5e5e68';
  P(L); S.limb('body', [0, 0, -1.1], [0, -0.02, 0.9], 0.36, 0.2, 0.06); S.limb('body', [0, -0.02, 0.8], [0, -0.1, 1.8], 0.18, 0.04, 0.1); P(D, 0.15, 0.6); S.ball('body', [0, 0.2, 0.42], [0.17, 0.13, 0.42], 0.02);
  // A tail carried high like a scorpion's, with a forked end.
  P(RD); S.limb('body', [0, 0.26, -0.3], [0, 0.62, -1.7], 0.13, 0.07, 0.06); S.limb('body', [0, 0.62, -1.7], [0, 0.5, -2.5], 0.07, 0.03, 0.03);
  sides((i, g) => {
    // Wings that reach forward and close like claws.
    P(D); S.block('body', [g * 0.72, 0.0, -0.5], [0.48, 0.05, 0.34], 0.03, 0.05, [0, g * 0.2, g * -0.12]); P(RD); S.limb('body', [g * 1.1, -0.08, -0.7], [g * 1.62, -0.2, 0.45], 0.17, 0.12, 0.06); S.limb('body', [g * 1.62, -0.2, 0.45], [g * 1.02, -0.32, 2.05], 0.12, 0.02, 0.06);
    P(L); S.limb('body', [g * 1.3, -0.02, -0.55], [g * 1.95, 0.12, -1.55], 0.1, 0.02, 0.05); P(RD); S.limb('body', [0, 0.52, -2.2], [g * 0.62, 0.74, -2.75], 0.07, 0.02, 0.04);
    P(D); S.limb('body', [g * 0.4, -0.12, -1.2], [g * 0.4, -0.12, 0.3], 0.19, 0.14, 0.03); S.limb('body', [g * 0.4, -0.12, 0.3], [g * 0.4, -0.12, 1.15], 0.045, 0.04, 0.01); S.paint('#ff5a3a', { glow: 3.5 }); S.ball('body', [g * 0.4, -0.12, -1.36], [0.13, 0.13, 0.06], 0.004); });
  S.paint('#ff4a5a', { glow: 3 }); S.ball('body', [0, -0.05, 1.3], [0.05, 0.03, 0.1], 0.004); return {};
} };
// The Syndicate frigate, in two halves so that it can break its back.
BODIES.frigate = { cell: 0.055, hide: 'plate', sculpt(S) {
  S.bone('aft', 0, 0, -1).bone('fore', 0, 0, 0.6); const P = (c, r = 0.55, m = 0.35) => S.paint(c, { rough: r, metal: m }), D = '#22222a', L = '#54545e', RD = '#701a28';
  P(L); S.block('aft', [0, 0, -1.6], [0.62, 0.34, 1.7], 0.12, 0.04); S.block('aft', [0, 0.36, -1.9], [0.4, 0.16, 1.1], 0.08, 0.03); P(D); S.block('aft', [0, 0.75, -2.3], [0.16, 0.34, 0.34], 0.05, 0.03); P(RD); S.block('aft', [0, 1.08, -2.2], [0.46, 0.1, 0.22], 0.04, 0.02); S.paint('#ffd0a0', { glow: 2.4 }); S.block('aft', [0, 1.09, -1.975], [0.36, 0.022, 0.02], 0.006, 0.003);
  P(L); S.limb('fore', [0, 0, 0.1], [0, -0.05, 2.2], 0.56, 0.32, 0.05); S.limb('fore', [0, -0.05, 2.2], [0, -0.16, 3.7], 0.32, 0.05, 0.1); P(RD); S.block('fore', [0, 0.36, 0.9], [0.12, 0.1, 1.0], 0.05, 0.03); P(D); S.block('fore', [0, -0.44, 1.1], [0.16, 0.14, 1.2], 0.05, 0.03);
  sides((i, g) => {
    P(RD); S.limb('aft', [g * 0.6, 0, -1.7], [g * 1.75, -0.35, -2.4], 0.3, 0.16, 0.08); S.limb('aft', [g * 1.75, -0.35, -2.4], [g * 2.0, -0.5, -0.5], 0.17, 0.03, 0.06); S.limb('aft', [g * 1.75, -0.35, -2.4], [g * 2.05, 0.9, -3.2], 0.15, 0.03, 0.06);
    P(D); S.limb('aft', [g * 0.36, -0.02, -3.5], [g * 0.36, -0.02, -2.6], 0.29, 0.32, 0.03); S.paint('#ff6a3a', { glow: 3.2 }); S.ball('aft', [g * 0.36, -0.02, -3.74], [0.2, 0.2, 0.06], 0.004);
    P(D); for (let j = 0; j < 7; j++) S.block(j < 4 ? 'aft' : 'fore', [g * (0.62 - Math.max(0, j - 3) * 0.05), 0.02, -2.8 + j * 0.62], [0.06, 0.26, 0.05], 0.02, 0.012); for (const [b, z] of [['aft', -0.6], ['fore', 1.2]]) { P(L); S.ball(b, [g * 0.34, 0.42, z], [0.15, 0.11, 0.15], 0.02); P(D); S.limb(b, [g * 0.34, 0.46, z + 0.05], [g * 0.36, 0.52, z + 0.52], 0.035, 0.03, 0.01); }
    for (const [y, dx, n0] of [[-0.16, 0, 0], [0.13, 0, 5], [0.44, -0.225, 9]]) for (let j = 0; j < (y > 0.4 ? 7 : 24); j++) { if ((j * 7 + n0) % 5 === 0 || (j + n0) % 11 > 8) continue; S.paint((j * 3 + n0) % 7 ? '#ffc890' : '#ff8a50', { glow: 1.6 + ((j * 5 + n0) % 4) * 0.35 }); const zz = -3.15 + j * 0.19, fr = zz > -0.35; S.block(fr ? 'fore' : 'aft', [g * ((fr ? 0.545 - (zz + 0.35) * 0.055 : 0.632) + dx), y, zz], [0.017, 0.016, 0.036], 0.003, 0.001); }
  });
  return { type: 'ship', height: 1.4 };
} };
