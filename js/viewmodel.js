// What you see of yourself in first person: two sculpted hands really closed round the weapon, sleeves that run on out of the
// picture, and the weapon itself. This replaces the third-person body while you look through the hero's eyes.
// The hands are modelled once round an upright bar (thumb up, knuckles away from you) and then laid on whatever is held.

SC_HIDES.skin = { bump: 0.0011, relief: 'h = scN(q * 420.0) * 0.45 + scN(q * vec3(190.0, 260.0, 190.0)) * 0.55;',
  paint: '{ float lum = dot(vColor, vec3(0.333)); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.0, 0.74, 0.66), diffuseColor.rgb, smoothstep(0.35, 0.8, lum)); } diffuseColor.rgb *= 0.84 + 0.16 * scN(q * 60.0) + 0.1 * scN(q * 240.0); diffuseColor.rgb *= mix(vec3(1.0), vec3(1.04, 0.9, 0.86), scN(q * 34.0 + 5.0)); float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 0.86, 0.78), rim * 0.5); roughnessFactor = clamp(roughnessFactor + 0.12 * (scN(q * 90.0) - 0.5), 0.3, 1.0);' };
SC_HIDES.cloth = { bump: 0.0016, relief: 'vec2 wv = vec2(atan(q.x, q.y) * 44.0, q.z * 640.0); float fine = smoothstep(1.35, 0.45, max(fwidth(wv.x), fwidth(wv.y))); h = (sin(wv.x) * 0.25 + sin(wv.y + step(0.0, sin(wv.x)) * 3.14) * 0.3) * fine + scN(q * vec3(70.0, 70.0, 34.0)) * 1.5;',
  paint: 'diffuseColor.rgb *= 0.74 + 0.26 * scN(q * vec3(60.0, 60.0, 22.0)) + 0.1 * h; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.22) * (0.5 + dot(diffuseColor.rgb, vec3(0.7))), 0.3 * smoothstep(0.45, 0.8, scN(q * 17.0 + 3.0))); float fz = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); diffuseColor.rgb += diffuseColor.rgb * fz * 0.35;' };

// A right hand round a bar of radius r along Y. trigger: the first finger lies along a gun's side.
function sculptHand(S, r, trigger) {
  const skin = [1, 0.93, 0.9], warm = '#ffd9c8', base = '#fff2ea', rosy = '#f6bfae';
  S.bone('hand', 0, 0, 0);
  const P = (p, c = base, rough = 0.56) => S.paint(c, { rough, detail: 0 });
  const at = (deg, R0, y) => { const a = deg * Math.PI / 180; return [Math.cos(a) * R0, y, -Math.sin(a) * R0]; };
  P();
  // Palm and back of the hand, the ball of the thumb, the heel and the wrist.
  S.block('hand', [r + 0.013, 0.001, 0.012], [0.0135, 0.040, 0.040], 0.0125, 0.012, [0, -0.12, 0]);
  S.limb('hand', [r + 0.004, 0.030, 0.048], [r - 0.004, 0.046, 0.022], 0.0165, 0.0125, 0.018);
  S.limb('hand', [r + 0.004, -0.028, 0.052], [r + 0.004, -0.030, 0.012], 0.0145, 0.0115, 0.016);
  S.limb('hand', [r + 0.010, 0.000, 0.052], [r + 0.012, -0.001, 0.094], 0.0225, 0.0185, 0.02);
  S.limb('hand', [r + 0.012, 0.010, 0.066], [r + 0.012, 0.006, 0.104], 0.0165, 0.0165, 0.016);
  // Four fingers: knuckle, two joints, tip, following the bar.
  const F = [[0.0335, 0.0098, 0], [0.0115, 0.0102, 5], [-0.0105, 0.0097, 3], [-0.0310, 0.0084, -6]];
  F.forEach(([y, f, o], i) => {
    const R0 = r + f * 0.96, dy = i === 0 ? -0.002 : i === 3 ? 0.003 : 0;
    const k = [r + 0.0125, y * 1.05, -0.026 - (i === 1 ? 0.003 : i === 3 ? -0.005 : 0)];
    P(0, base); S.limb('hand', [r + 0.013, y * 0.9, 0.02], k, 0.0105, f * 1.12, 0.012);
    if (i === 0 && trigger) {
      const a = [r + 0.004, y + 0.012, -0.058], b = [r - 0.006, y + 0.012, -0.084], c = [r - 0.014, y + 0.010, -0.098];
      S.limb('hand', k, a, f * 1.05, f * 0.95, 0.006); S.limb('hand', a, b, f * 0.93, f * 0.85, 0.004); S.limb('hand', b, c, f * 0.85, f * 0.76, 0.004);
      P(0, rosy); S.ball('hand', [k[0] + 0.004, k[1], k[2] - 0.002], f * 0.92, 0.01);
      return;
    }
    const p1 = at(88 + o, R0 + 0.0045, y + dy), p2 = at(158 + o, R0 + 0.0015, y + dy * 1.6), p3 = at(212 + o, R0, y + dy * 2);
    S.limb('hand', k, p1, f * 1.08, f * 1.0, 0.006); S.limb('hand', p1, p2, f * 0.98, f * 0.92, 0.0035); S.limb('hand', p2, p3, f * 0.92, f * 0.8, 0.0035);
    P(0, rosy); S.ball('hand', [k[0] + 0.0035, k[1], k[2] - 0.001], f * 0.95, 0.009); S.ball('hand', at(88 + o, R0 + 0.0062, y + dy), f * 0.9, 0.006);
    // The crease at the second joint and the nail.
    const cr = at(86 + o, R0 + f * 1.18 + 0.0045, y + dy); S.limb('hand', [cr[0], cr[1] - f * 0.7, cr[2]], [cr[0], cr[1] + f * 0.7, cr[2]], 0.0009, 0.0009, 0.0022, true);
  });
  // The thumb closes over the fingertips from the other side.
  const t0 = [r - 0.002, 0.043, 0.030], t1 = [-0.004, 0.052, r + 0.0135], t2 = [-(r + 0.0125), 0.047, 0.006], t3 = [-(r + 0.0145), 0.039, -0.014];
  P(0, base); S.limb('hand', t0, t1, 0.0138, 0.0118, 0.012); S.limb('hand', t1, t2, 0.0116, 0.0108, 0.005); S.limb('hand', t2, t3, 0.0108, 0.0088, 0.004);
  P(0, rosy); S.ball('hand', [t1[0] - 0.002, t1[1] + 0.003, t1[2] + 0.001], 0.0105, 0.008);
  P(0, '#ffe6dc', 0.3); S.paint('#ffe2d8', { rough: 0.28, detail: 0 }); S.ball('hand', [t3[0] - 0.0066, t3[1] + 0.0022, t3[2] + 0.0035], [0.0028, 0.0062, 0.0078], 0.0016, [0, 0.16, 0]);
  return { height: 0.2 };
}
// A forearm in a sleeve along +Z from the wrist (z = 0) to well past the elbow, with folds, a hem and a wrist unit or a strap.
function sculptSleeve(S, left) {
  S.bone('arm', 0, 0, 0);
  const cloth = c => S.paint(c, { rough: 0.95, detail: 0 });
  // Bare wrist inside the cuff.
  cloth('#ffffff');
  S.limb('arm', [0, 0, 0.032], [0, -0.006, 0.23], 0.0385, 0.049, 0.02);
  S.limb('arm', [0, -0.006, 0.23], [0, -0.02, 0.56], 0.049, 0.064, 0.05);
  for (let i = 0; i < 11; i++) { // cloth gathers in folds that never quite close
    const z = 0.065 + i * 0.034 + Math.sin(i * 2.7) * 0.009, a = i * 2.4, rr = 0.040 + z * 0.044;
    S.limb('arm', [Math.cos(a) * rr * 0.86, Math.sin(a) * rr * 0.86 - z * 0.03, z], [Math.cos(a + 1.35) * rr * 0.9, Math.sin(a + 1.35) * rr * 0.9 - z * 0.03, z + 0.022], 0.0088, 0.006, 0.026);
  }
  cloth('#b9bdc6');
  S.hoop('arm', [0, 0, 0.034], 0.036, 0.0062, 0.004, [Math.PI / 2, 0, 0]);
  S.hoop('arm', [0, 0, 0.050], 0.0392, 0.0028, 0.003, [Math.PI / 2, 0, 0]);
  if (left) { // ARIA's wrist unit
    S.paint('#2b3038', { rough: 0.45, metal: 0.6, detail: 0.8 });
    S.drum('arm', [0, -0.001, 0.098], 0.0475, 0.019, 0.005, 0.003, [Math.PI / 2, 0, 0]);
    S.block('arm', [0, 0.046, 0.098], [0.025, 0.009, 0.026], 0.005, 0.004);
    S.paint('#ffb35c', { rough: 0.3, glow: 1.1, detail: 0 }); S.block('arm', [0, 0.0535, 0.098], [0.017, 0.0032, 0.018], 0.002, 0.001);
  } else {
    S.paint('#4a3527', { rough: 0.7, detail: 0.6 });
    S.drum('arm', [0, -0.001, 0.106], 0.0462, 0.0085, 0.003, 0.003, [Math.PI / 2, 0, 0]);
    S.paint('#b8a27a', { rough: 0.35, metal: 0.9, detail: 0.6 }); S.block('arm', [0.012, 0.0455, 0.106], [0.008, 0.0045, 0.0105], 0.002, 0.002);
  }
  return { height: 0.5 };
}
const VM_HANDS = { grip: [0.0165, false], shaft: [0.021, false], gun: [0.018, true], fore: [0.034, false] };
for (const k in VM_HANDS) BODIES['hand_' + k] = { cell: 0.0031, soft: 0.02, reach: 0.17, hide: 'skin', sculpt: S => sculptHand(S, ...VM_HANDS[k]) };
BODIES.sleeve_R = { reach: 0.4, cell: 0.0058, soft: 0.03, hide: 'cloth', sculpt: S => sculptSleeve(S, false) };
BODIES.sleeve_L = { reach: 0.4, cell: 0.0058, soft: 0.03, hide: 'cloth', sculpt: S => sculptSleeve(S, true) };

// ---------- Drawing it ----------

const VM = { root: null, key: '', weapon: '', phase: 0, up: 0, sway: [0, 0], last: [0, 0], aim: 0, run: 0, land: 0, kick: 0, was: 0 };

// The same material, drawn in front of the world: hands and blades never sink into a wall or an enemy's chest.
const VM_MATS = new Map();
function nearMaterial(src, color) {
  const key = src.uuid + (color || '');
  if (VM_MATS.has(key)) return VM_MATS.get(key);
  const m = src.clone(), own = Object.prototype.hasOwnProperty.call(src, 'onBeforeCompile') ? src.onBeforeCompile : null, k0 = src.customProgramCacheKey();
  if (color) m.color.set(color);
  m.defines = Object.assign({}, m.defines, src.defines, { NO_HILL: '' }); // it hangs from your eyes, which already stand on the hill
  m.onBeforeCompile = (sh, ren) => {
    if (own) own(sh, ren);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = (gl_Position.z + gl_Position.w) * 0.12 - gl_Position.w;');
  };
  m.customProgramCacheKey = () => 'near' + k0;
  VM_MATS.set(key, m);
  return m;
}
function nearModel(g) {
  g.traverse(o => {
    o.frustumCulled = false; o.castShadow = false;
    if (o.isSprite) { o.material = o.material.clone(); o.material.defines = { NO_HILL: '' }; o.material.depthTest = false; o.scale.multiplyScalar(0.45); o.material.opacity *= 0.45; } else if (o.isMesh) o.material = nearMaterial(o.material);
  });
  return g;
}

// The modelled hands arrive a moment after the first picture; without them the sculpted ones are used.
const hasRig = () => !!(window.SF_ASSETS && SF_ASSETS.hands && THREE.GLTFLoader) && !VM.noRig;
function loadRig() {
  if (VM.asked || !hasRig()) return; VM.asked = true;
  parseGlb('hands').then(g => { VM.rig = new HandsRig(g); VM.key = ''; }).catch(e => { console.warn('The modelled hands could not be loaded.', e); VM.noRig = true; VM.key = ''; });
}
const handSkin = hex => HUMANS.bases.man && HUMANS.bases.man.folk ? '#' + folkSkin(hex).getHexString() : hex; // the same skin as the body has
function rigHands(root, av, suit, cloth) {
  const rig = VM.rig; rig.tint(suit ? '#4a4e58' : handSkin(av.skin), cloth); root.add(rig.root);
  if (!VM.rigged) { VM.rigged = true; const skin = nearMaterial(rig.m.skinR.material), wear = nearMaterial(rig.m.clothR.material); rig.m.skinR.material = rig.m.skinL.material = skin; rig.m.clothR.material = rig.m.clothL.material = wear; for (const k in rig.m) { rig.m[k].castShadow = false; rig.m[k].receiveShadow = true; } rig.tint(suit ? '#4a4e58' : handSkin(av.skin), cloth); }
}
function buildViewModel(av) {
  if (VM.root) { R.scene.remove(VM.root); freeMade(VM.gun, VM.gun2); }
  const root = VM.root = new THREE.Group(), suit = av.suit === 'armor';
  const skin = new THREE.Color(suit ? '#2c2f36' : av.skin), cloth = sunBleached(new THREE.Color(av.outfit)).getHexString().replace(/^/, '#');
  VM.arms = null; if (hasRig()) { loadRig(); if (VM.rig) rigHands(root, av, suit, cloth); } else { VM.arms = {};
  for (const s of ['R', 'L']) {
    const arm = { hands: {}, holder: new THREE.Group(), sleeve: new THREE.Group() };
    for (const k in VM_HANDS) {
      const m = new THREE.Mesh(buildSculpt('hand_' + k).geometry, nearMaterial(sculptMaterial('skin'), skin));
      m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.scale.set(s === 'L' ? -1.06 : 1.06, 1.06, 1.06);
      arm.hands[k] = m; arm.holder.add(m);
    }
    const sl = new THREE.Mesh(buildSculpt('sleeve_' + s).geometry, nearMaterial(sculptMaterial('cloth'), cloth));
    sl.frustumCulled = false; sl.receiveShadow = true;
    arm.sleeve.add(sl);
    root.add(arm.holder, arm.sleeve);
    VM.arms[s] = arm;
  } }
  VM.gun = new THREE.Group(); VM.gun2 = new THREE.Group();
  root.add(VM.gun, VM.gun2);
  VM.flash = glow('#ffffff', 0.34, 0, 0, 0, root, 1); VM.flash.material = VM.flash.material.clone(); VM.flash.material.defines = { NO_HILL: '' }; VM.flash.material.depthTest = false; VM.flash.visible = false;
  R.scene.add(root);
  VM.weapon = '';
}

const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3(), vM = new THREE.Matrix4(), vQ = new THREE.Quaternion(), vE = new THREE.Vector3();
const VM_ELBOW = { R: [0.36, -0.47, 0.06], L: [-0.36, -0.47, 0.02] };

// Lay a hand on a bar: P the middle of the fist, dir where the thumb points, both as seen from the eyes.
function vmHand(s, kind, P, dir, elbow = VM_ELBOW[s], knuckles = null) {
  if (VM.rig) { VM.rig.place(s, kind, P, dir, elbow, knuckles); return; } if (!VM.arms) return;
  const a = VM.arms[s];
  for (const k in a.hands) a.hands[k].visible = k === kind;
  vE.set(elbow[0], elbow[1], elbow[2]);
  vY.copy(dir).normalize();
  if (knuckles) vZ.copy(knuckles).negate(); else vZ.copy(vE).sub(P);
  vZ.addScaledVector(vY, -vZ.dot(vY)).normalize();
  vX.crossVectors(vY, vZ);
  a.holder.quaternion.setFromRotationMatrix(vM.makeBasis(vX, vY, vZ));
  a.holder.position.copy(P);
  a.holder.visible = true;
  // The sleeve starts at the wrist and points at the elbow; the wrist gives a little so the two always meet.
  const r = VM_HANDS[kind][0];
  vA.set((r + 0.012) * (s === 'L' ? -1 : 1), 0.006, 0.083).multiplyScalar(1.06).applyQuaternion(a.holder.quaternion).add(P);
  vC.copy(vE).sub(vA).normalize().addScaledVector(vZ, 0.35).normalize();
  a.sleeve.position.copy(vA).addScaledVector(vC, -0.028);
  vX.set(0, 1, 0).addScaledVector(vC, -vC.y).normalize(); vB.crossVectors(vX, vC);
  a.sleeve.quaternion.setFromRotationMatrix(vM.makeBasis(vB, vX, vC));
  a.sleeve.visible = true;
}
function vmHide(s) { if (VM.rig) { VM.rig.hide(s); return; } if (VM.arms) VM.arms[s].holder.visible = VM.arms[s].sleeve.visible = false; }

// Poses. Hand x (right), y (up), z (away), then where the weapon's far end points: x, y, away.
const VM_POSE = {
  blade: [0.235, -0.225, 0.43, -0.30, 0.86, 0.42], axe: [0.215, -0.29, 0.42, 0.13, 0.74, 0.66], hammer: [0.21, -0.32, 0.43, 0.11, 0.71, 0.70], daggers: [0.225, -0.225, 0.42, -0.16, 0.84, 0.52],
  spear: [0.215, -0.235, 0.30, -0.235, 0.115, 1], pistol: [0.125, -0.185, 0.46, -0.03, 0.02, 1], long: [0.135, -0.205, 0.33, -0.035, 0.035, 1], bow: [-0.02, -0.12, 0.50, 0, 0, 1],
};
const VM_AIM = { spear: [0.17, -0.165, 0.27, -0.16, 0.075, 1], pistol: [0.0, -0.118, 0.40, 0, 0.0, 1], long: [0.0, -0.132, 0.27, 0, 0.0, 1], bow: [0.07, -0.13, 0.64, 0, 0, 1], blade: [0.17, -0.2, 0.42, -0.5, 0.8, 0.35], axe: [0.2, -0.24, 0.42, -0.4, 0.84, 0.36], hammer: [0.2, -0.28, 0.42, -0.4, 0.8, 0.42], daggers: [0.17, -0.19, 0.42, -0.3, 0.8, 0.5] };
// Swings as keys: moment, then a pose as above.
const VM_SWING = {
  right: [[0, 0], [0.18, 0.34, -0.03, 0.34, 0.85, 0.75, -0.1], [0.34, 0.10, -0.07, 0.56, 0.15, 0.5, 1], [0.5, -0.22, -0.20, 0.50, -1, 0.05, 0.45], [0.68, -0.25, -0.27, 0.44, -1, -0.15, 0.25], [1, 0]],
  left: [[0, 0], [0.18, -0.20, -0.03, 0.40, -0.95, 0.6, 0.05], [0.34, 0.02, -0.08, 0.57, -0.3, 0.45, 1], [0.5, 0.30, -0.17, 0.50, 0.9, 0.2, 0.55], [0.68, 0.33, -0.25, 0.43, 0.95, 0.05, 0.3], [1, 0]],
  down: [[0, 0], [0.3, 0.17, 0.08, 0.32, -0.05, 0.9, -0.4], [0.42, 0.08, 0.0, 0.54, -0.05, 0.75, 0.75], [0.54, 0.04, -0.26, 0.56, -0.04, -0.12, 1], [0.74, 0.04, -0.28, 0.53, -0.04, -0.16, 1], [1, 0]],
};
const VM_K = new Float32Array(6), VM_B = new Float32Array(6);
function vmKeys(list, t, base) {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const a = list[i], b = list[i + 1], k = easeIO(clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1));
  for (let j = 0; j < 6; j++) { const u = a.length > 2 ? a[j + 1] : base[j], v = b.length > 2 ? b[j + 1] : base[j]; VM_K[j] = u + (v - u) * k; }
  return VM_K;
}

function updateViewModel(p, w) { poseViewModel(p, w); if (VM.rig) { if (p.recoil > 0.9 && !VM.pulled) VM.rig.pull(); VM.pulled = p.recoil > 0.9; VM.rig.update(R.realDt || 0.016); } }
function poseViewModel(p, w) {
  const av = G.prog.avatar, key = [av.skin, av.outfit, av.suit].join();
  if (!VM.root || VM.key !== key) { buildViewModel(av); VM.key = key; }
  const rd = R.realDt || 0.016, gun = isRanged(w), long = gun && w.kind !== 'pistol' && w.kind !== 'bow', cls = gun ? (w.kind === 'bow' ? 'bow' : long ? 'long' : 'pistol') : w.cls;
  if (VM.weapon !== w.id) {
    freeMade(VM.gun, VM.gun2); VM.gun.clear(); VM.gun2.clear();
    VM.gun.add(VM.model = nearModel(makeWeaponModel(w)));
    if (w.cls === 'daggers') VM.gun2.add(nearModel(makeWeaponModel(w)));
    VM.weapon = w.id; VM.up = 0;
  }
  VM.root.visible = true;
  // Follows the eyes exactly, then lags, sways and bobs a little on top.
  VM.root.position.copy(R.camera.position); VM.root.quaternion.copy(R.camera.quaternion);
  const dy = ((R.cam.yaw - VM.last[0] + Math.PI) % TAU + TAU) % TAU - Math.PI, dt = LOOK.tilt - VM.last[1];
  VM.last[0] = R.cam.yaw; VM.last[1] = LOOK.tilt;
  VM.sway[0] += (clamp(-dy * 1.1, -0.07, 0.07) - VM.sway[0]) * Math.min(1, rd * 9); VM.sway[1] += (clamp(-dt * 1.1, -0.06, 0.06) - VM.sway[1]) * Math.min(1, rd * 9);
  const swim = p.depth >= SWIM_DEPTH, busy = swim || G.charge && !G.charge.shown, t = attackPhase(p, w);
  VM.up += ((busy ? 0 : 1) - VM.up) * Math.min(1, rd * (busy ? 6 : 8));
  VM.aim += ((focusing() && !swim ? 1 : 0) - VM.aim) * Math.min(1, rd * 12);
  VM.kick += ((p.recoil || 0) - VM.kick) * Math.min(1, rd * 40);
  const run = LOOK.bob * (1 - VM.aim * 0.75), ph = R.hero.userData.phase || 0, roll = p.dashT > 0 ? 1 : 0;
  VM.run += (roll - VM.run) * Math.min(1, rd * 12);
  const bx = Math.sin(ph) * 0.016 * run + VM.sway[0] * 0.5, by = -Math.abs(Math.cos(ph)) * 0.017 * run + Math.sin(viewTime() * 1.7) * 0.0028 + VM.sway[1] * 0.4 - (1 - VM.up) * 0.42 - VM.run * 0.1;
  const A = VM_POSE[cls], Z = VM_AIM[cls];
  for (let j = 0; j < 6; j++) VM_B[j] = A[j] + (Z[j] - A[j]) * VM.aim;
  VM_B[1] -= (VM.model.userData.over || 0) * VM.aim; VM_B[2] += (VM.model.userData.ahead || 0) * VM.aim; // a scope would stand in the way: look over it
  let K = VM_B;
  const put = (g, k) => { vA.set(k[0] + bx, k[1] + by, -k[2]); vB.set(k[3] + VM.sway[0] * 2.2, k[4] + VM.sway[1] * 2 + Math.cos(ph * 2) * 0.012 * run, -k[5]).normalize(); };
  const P = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3();

  if (gun) {
    const rec = VM.kick, bow = cls === 'bow';
    put(0, K); P.copy(vA); D.copy(vB); P.z += rec * (long ? 0.05 : 0.07); P.y += rec * 0.012; D.y += rec * (long ? 0.07 : 0.17); D.normalize();
    // Barrel along D, sights up.
    vX.set(1, 0, 0).addScaledVector(D, -D.x).normalize(); vY.crossVectors(vX, D).multiplyScalar(1);
    const up = vY.y < 0 ? vY.negate() : vY, U = up.clone();
    VM.gun.position.copy(P);
    if (bow) { // held out in the left hand; the right hand draws the string of light
      const S = VM.bowR || (VM.bowR = new THREE.Vector3());
      vZ.copy(D).negate(); vX.crossVectors(U, vZ); VM.gun.quaternion.setFromRotationMatrix(vM.makeBasis(vZ.clone().negate(), U.clone(), vX.clone().negate().negate()));
      VM.gun.quaternion.setFromRotationMatrix(vM.makeBasis(vX.crossVectors(U, vZ).clone(), vZ.clone(), U.clone().negate()));
      Q.copy(P); vmHand('L', 'shaft', Q, U, VM_ELBOW.L, D);
      // While aiming, the drawing hand stays out of your eye.
      const draw = p.atkCd > 0 ? clamp(1 - p.atkCd / (w.cooldown || 1), 0, 1) : 1;
      S.copy(P).addScaledVector(D, -0.10 - 0.17 * draw * (1 - VM.aim * 0.5)); S.x += 0.012 + VM.aim * 0.02; vmHand('R', 'grip', S, U, VM_ELBOW.R, D);
    } else {
      const N = D.clone().negate(); // the gun's own +Y runs back along the barrel, +Z is up
      vX.crossVectors(N, U); VM.gun.quaternion.setFromRotationMatrix(vM.makeBasis(vX, N, U));
      Q.copy(U).addScaledVector(D, 0.24).normalize();
      vmHand('R', 'gun', P.clone().addScaledVector(U, -0.018), Q, VM_ELBOW.R, D);
      const f = VM.model.userData.fore;
      if (long && f) { const F = P.clone().addScaledVector(D, f).addScaledVector(U, VM.model.userData.foreY ?? 0.05); vmHand('L', 'fore', F, D, [-0.42, -0.5, -0.12]); }
      else { // the other hand closes round the first, from the left and a little lower
        vmHand('L', VM.rig ? 'cup' : 'fore', P.clone().addScaledVector(U, -0.034).addScaledVector(D, 0.012), Q, [-0.30, -0.5, -0.02], vA.copy(D).addScaledVector(vB.set(1, 0, 0), 0.55).normalize().clone());
      }
    }
    VM.flash.visible = p.recoil > 0.72; // a spark at the muzzle
    if (VM.flash.visible) { VM.flash.position.copy(P).addScaledVector(D, VM.model.userData.tip + 0.05).addScaledVector(U, VM.model.userData.boreY ?? 0.085); VM.flash.material.color.set(w.color).multiplyScalar(1.6); VM.flash.scale.setScalar(0.2 + Math.random() * 0.14); }
    return;
  }
  VM.flash.visible = false;
  if (w.cls === 'spear') {
    // Both fists on the shaft; a thrust slides the whole spear along its own line, pulled back a little first.
    const ext = t < 0 ? 0 : p.fin ? 0 : t < 0.14 ? -0.35 * Math.sin(t / 0.14 * Math.PI / 2) : spearExtension(p, w);
    put(0, K); P.copy(vA); D.copy(vB);
    if (p.fin && t >= 0) { // the finisher: a wide sweep
      const a = 1.15 - 2.5 * easeIO(clamp((t - 0.1) / 0.62, 0, 1)), k = Math.sin(clamp(t, 0, 1) * Math.PI);
      D.set(Math.sin(a) * k + D.x * (1 - k), 0.05 + 0.12 * (1 - k), -Math.cos(a) * k - (1 - k)).normalize(); P.x -= k * 0.08; P.z -= k * 0.1; P.y += k * 0.03;
    } else { P.addScaledVector(D, ext * 0.30); P.x -= Math.max(0, ext) * 0.06; P.y += Math.max(0, ext) * 0.03; }
    const len = VM.model.userData.length, gap = 0.36;
    // the tip sits well ahead of the leading hand, the butt runs back past you
    VM.gun.position.copy(P).addScaledVector(D, Math.min(1.12, len * 0.56)); VM.gun.quaternion.setFromUnitVectors(AXIS_Z, D);
    vmHand('R', 'shaft', P, D, [0.46, -0.40, 0.10]);
    vmHand('L', 'shaft', Q.copy(P).addScaledVector(D, gap), D, [-0.40, -0.44, -0.10]);
    return;
  }
  const lay = (g, s, k) => { // blade, axe and hammer: the far end runs up along the thumb
    put(0, k); P.copy(vA); D.copy(vB);
    g.position.copy(P);
    vY.copy(D).negate(); vZ.set(s === 'L' ? 0.5 : -0.5, 0.15, -1).addScaledVector(vY, -vZ.dot(vY)); vZ.addScaledVector(vY, -vZ.dot(vY)).normalize(); vX.crossVectors(vY, vZ);
    g.quaternion.setFromRotationMatrix(vM.makeBasis(vX, vY, vZ));
    vmHand(s, 'grip', P, D);
  };
  if (w.cls === 'daggers') {
    const jab = side => { const on = t >= 0 && (p.hand ? 'L' : 'R') === side ? Math.sin(Math.min(1, t * 1.5) * Math.PI) : 0, m = side === 'L' ? -1 : 1; VM_K.set([(K[0] - on * 0.13) * m, K[1] + on * 0.1, K[2] + on * 0.2, (K[3] - on * 0.25) * m, K[4] - on * 0.62, K[5] + on * 0.5]); return VM_K; };
    const base = VM_B.slice(); K = base;
    lay(VM.gun, 'R', jab('R')); lay(VM.gun2, 'L', jab('L'));
    return;
  }
  const heavy = w.cls === 'hammer' || w.cls === 'axe';
  if (t >= 0) K = vmKeys(p.fin || w.cls === 'hammer' ? VM_SWING.down : p.combo % 2 ? VM_SWING.left : VM_SWING.right, t, VM_B);
  lay(VM.gun, 'R', K);
  if (heavy) vmHand('L', 'grip', Q.copy(P).addScaledVector(D, w.cls === 'hammer' ? 0.23 : 0.19), D, [-0.40, -0.46, -0.02]); // two hands on anything heavy
  else vmHide('L');
}
function hideViewModel() { if (VM.root) VM.root.visible = false; }
// Made ahead of time (js/world.js calls this while the world loads), so the first look through the eyes does not stutter.
const viewModelBodies = () => hasRig() ? [] : [...Object.keys(VM_HANDS).map(k => 'hand_' + k), 'sleeve_R', 'sleeve_L'];
