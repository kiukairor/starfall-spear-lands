// 3D model builders made from Three.js primitives (no asset files).
// Models face +Z; their right-hand side is -X. 1 metre = PX world units.

const PX = 40;
const SPEAR_SIDE = 10; // px: the spear runs alongside the right hand

// ---------- Caches ----------

const MAT_CACHE = {};
function mat(color, opts = {}) {
  const key = color + '|' + (opts.basic ? 'b' : 'l') + '|' + (opts.opacity ?? 1);
  if (!MAT_CACHE[key]) {
    const params = { color };
    if (opts.opacity !== undefined) { params.transparent = true; params.opacity = opts.opacity; params.depthWrite = false; }
    MAT_CACHE[key] = opts.basic ? new THREE.MeshBasicMaterial(params) : new THREE.MeshLambertMaterial(params);
  }
  return MAT_CACHE[key];
}
const FLASH_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });

// Soft additive glow sprites fake a bloom effect around neon parts, shots and explosions.
let GLOW_TEX = null;
const GLOW_MATS = {};
function glowTexture() {
  if (GLOW_TEX) return GLOW_TEX;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  GLOW_TEX = new THREE.CanvasTexture(c);
  return GLOW_TEX;
}
function glowMat(color, opacity = 0.9) {
  const key = color + opacity;
  if (!GLOW_MATS[key]) {
    GLOW_MATS[key] = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  }
  return GLOW_MATS[key];
}
function glow(color, size, x = 0, y = 0, z = 0, parent = null, opacity = 0.9) {
  const s = new THREE.Sprite(glowMat(color, opacity));
  s.scale.set(size, size, 1);
  s.position.set(x, y, z);
  if (parent) parent.add(s);
  return s;
}
const neon = color => mat(color, { basic: true });

const GEO_CACHE = {};
function geo(key, make) { return GEO_CACHE[key] || (GEO_CACHE[key] = make()); }
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sphere = (r, ws = 12, hs = 8) => geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const cyl = (rt, rb, h, seg = 10) => geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
const cone = (r, h, seg = 8) => geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));
// Rounded limb: a capsule of radius r whose straight part is len long.
const capsule = (r, len, seg = 10) => geo(`p${r},${len},${seg}`, () => new THREE.CapsuleGeometry(r, len, 4, seg));
// Top part of a sphere (frac = 0.5 gives a half dome): hair, helmets and hoods.
const dome = (r, frac, seg = 16) => geo(`d${r},${frac},${seg}`, () => new THREE.SphereGeometry(r, seg, 10, 0, Math.PI * 2, 0, Math.PI * frac));
const ring = (r, t) => geo(`r${r},${t}`, () => new THREE.TorusGeometry(r, t, 6, 20));

function mesh(geometry, material, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}

function pivot(x, y, z, parent) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Darken (amt < 0) or lighten (amt > 0) a #rrggbb colour, returning #rrggbb.
function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const t = amt < 0 ? 0 : 255, f = Math.abs(amt);
  const mix = c => Math.round(c + (t - c) * f);
  return '#' + [mix(n >> 16), mix((n >> 8) & 255), mix(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ---------- Humanoids (player, people and most monsters) ----------

// Head-local sizes: the skull is a sphere of radius HEAD_R centred on the head pivot.
const HEAD_R = 0.13;

function addHair(head, style, color) {
  if (!style || style === 'bald') return;
  const m = mat(color);
  if (style !== 'mohawk') {
    const base = mesh(dome(HEAD_R + 0.014, 0.52), m, 0, 0.012, -0.012, head);
    base.rotation.x = -0.42; // the hairline sits higher at the front than at the back
    base.scale.set(0.95, 1.1, 1.02);
  }
  if (style === 'long') { const h = mesh(capsule(0.07, 0.22), m, 0, -0.14, -0.08, head); h.scale.set(1.7, 1, 0.7); }
  if (style === 'ponytail') {
    mesh(sphere(0.045, 8, 6), m, 0, 0.0, -0.14, head);
    const t = mesh(capsule(0.035, 0.22), m, 0, -0.14, -0.17, head);
    t.rotation.x = 0.25;
  }
  if (style === 'bun') mesh(sphere(0.06, 10, 8), m, 0, 0.11, -0.11, head);
  if (style === 'mohawk') mesh(box(0.035, 0.08, 0.26), m, 0, 0.14, -0.01, head);
  if (style === 'spiky') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const c = mesh(cone(0.035, 0.12, 5), m, Math.cos(a) * 0.07, 0.14, Math.sin(a) * 0.07 - 0.02, head);
      c.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    }
  }
  if (style === 'braids') for (const s of [-1, 1]) mesh(capsule(0.025, 0.24), m, s * 0.11, -0.15, -0.03, head);
}

function addHat(head, hat, color, o = {}) {
  if (!hat || hat === 'none') return;
  const m = mat(color);
  const R0 = HEAD_R;
  switch (hat) {
    case 'headband': mesh(ring(R0 + 0.004, 0.014), m, 0, 0.05, 0, head).rotation.x = Math.PI / 2; break;
    case 'bandana': {
      const b = mesh(dome(R0 + 0.016, 0.45), m, 0, 0.02, -0.01, head);
      b.rotation.x = -0.3;
      mesh(sphere(0.03, 6, 4), m, 0, 0.02, -0.15, head);
      break;
    }
    case 'hood': {
      const h = mesh(dome(R0 + 0.04, 0.62), m, 0, 0.0, -0.025, head);
      h.rotation.x = -0.25;
      h.scale.set(1.05, 1.15, 1.1);
      mesh(cone(0.2, 0.25, 10), m, 0, -0.2, -0.04, head);
      break;
    }
    case 'helmet':
    case 'crownhelm':
    case 'horned':
    case 'viking': {
      const h = mesh(dome(R0 + 0.025, 0.55), m, 0, 0.0, 0, head);
      h.scale.set(1, 1.1, 1.05);
      mesh(ring(R0 + 0.025, 0.014), mat(shadeHex(color, -0.3)), 0, 0.0, 0, head).rotation.x = Math.PI / 2;
      if (hat === 'helmet' || hat === 'crownhelm') mesh(box(0.025, 0.09, 0.02), m, 0, -0.03, R0 + 0.02, head);
      if (hat === 'crownhelm') for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(cone(0.022, 0.08, 4), mat('#ffd54a'), Math.cos(a) * 0.1, 0.16, Math.sin(a) * 0.1, head); }
      if (hat === 'horned' || hat === 'viking') for (const s of [-1, 1]) { const hh = mesh(cone(0.03, 0.17, 6), mat('#f0e8d0'), s * 0.16, 0.09, 0, head); hh.rotation.z = -s * 0.9; }
      break;
    }
    case 'pirate':
      mesh(cyl(0.24, 0.24, 0.02, 16), m, 0, 0.1, 0, head).scale.z = 0.75;
      mesh(cyl(0.11, 0.13, 0.12, 12), m, 0, 0.17, 0, head);
      mesh(box(0.05, 0.04, 0.01), mat('#ffffff'), 0, 0.18, 0.12, head);
      break;
    case 'wizard':
      mesh(cyl(0.25, 0.25, 0.02, 16), m, 0, 0.09, 0, head);
      mesh(cone(0.13, 0.42, 12), m, 0, 0.31, -0.02, head).rotation.x = -0.12;
      break;
    case 'mushroom': {
      const cap = mesh(dome(0.3, 0.5, 18), m, 0, 0.06, 0, head);
      cap.scale.y = 0.75;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mesh(sphere(0.04, 6, 4), mat('#ffffff'), Math.cos(a) * 0.17, 0.22, Math.sin(a) * 0.17, head);
      }
      break;
    }
    case 'crown':
      mesh(cyl(0.11, 0.11, 0.05, 12), mat('#ffd54a'), 0, 0.13, 0, head);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(cone(0.02, 0.07, 4), mat('#ffd54a'), Math.cos(a) * 0.1, 0.18, Math.sin(a) * 0.1, head); }
      break;
    case 'visor':
      mesh(ring(R0 + 0.006, 0.016), m, 0, 0.04, 0, head).rotation.x = Math.PI / 2;
      mesh(box(0.2, 0.035, 0.02), neon(o.accent || '#5ff0ff'), 0, 0.025, R0 - 0.005, head);
      break;
    case 'spacehelm':
      mesh(sphere(R0 + 0.055, 18, 12), m, 0, 0.01, -0.005, head);
      { const v = mesh(dome(R0 + 0.06, 0.32), mat(o.accent || '#5ff0ff', { opacity: 0.7 }), 0, 0.02, 0.02, head); v.rotation.x = Math.PI / 2; v.scale.set(1, 1, 0.9); }
      mesh(cyl(0.01, 0.01, 0.12, 4), m, 0.13, 0.13, -0.05, head);
      mesh(sphere(0.018, 5, 4), neon(o.accent || '#5ff0ff'), 0.13, 0.2, -0.05, head);
      break;
  }
}

function addHeldWeapon(hand, kind, o) {
  const metal = mat('#c8ccd0'), wood = mat('#6b4a2a');
  switch (kind) {
    case 'dagger': mesh(box(0.04, 0.04, 0.32), metal, 0, 0, 0.16, hand); break;
    case 'sword':
      mesh(box(0.06, 0.03, 0.7), metal, 0, 0, 0.42, hand);
      mesh(box(0.24, 0.05, 0.05), mat('#8a6a2a'), 0, 0, 0.06, hand);
      break;
    case 'axe':
      mesh(box(0.05, 0.05, 0.85), wood, 0, 0, 0.35, hand);
      mesh(box(0.04, 0.32, 0.22), metal, 0, 0.12, 0.7, hand);
      break;
    case 'club': { const c = mesh(cyl(0.1, 0.05, 0.7, 7), wood, 0, 0, 0.32, hand); c.rotation.x = Math.PI / 2; break; }
    case 'spear': {
      const s = mesh(cyl(0.03, 0.03, 1.6, 6), wood, 0, 0, 0.5, hand); s.rotation.x = Math.PI / 2;
      const t = mesh(cone(0.06, 0.22, 6), metal, 0, 0, 1.38, hand); t.rotation.x = Math.PI / 2;
      break;
    }
    case 'bow': {
      const b = mesh(geo('bow', () => new THREE.TorusGeometry(0.42, 0.03, 5, 14, Math.PI)), wood, 0, 0, 0.08, hand);
      b.rotation.z = -Math.PI / 2;
      mesh(box(0.01, 0.84, 0.01), mat('#eeeeee'), 0, 0, 0.08, hand);
      break;
    }
    case 'pipe': { const c = mesh(cyl(0.04, 0.04, 0.8, 6), mat('#8a8a8a'), 0, 0, 0.35, hand); c.rotation.x = Math.PI / 2; break; }
    case 'gun':
      mesh(box(0.1, 0.14, 0.55), mat('#2a2a30'), 0, 0.02, 0.2, hand);
      mesh(box(0.05, 0.05, 0.12), neon(o.accent || '#ff3a6a'), 0, 0.02, 0.5, hand);
      break;
    case 'hammer':
      mesh(box(0.05, 0.05, 0.9), mat('#3a3a40'), 0, 0, 0.38, hand);
      mesh(box(0.3, 0.26, 0.26), mat('#5a5a66'), 0, 0, 0.8, hand);
      break;
    case 'staff':
      mesh(cyl(0.035, 0.035, 1.6, 6), wood, 0, 0.6, 0.05, hand);
      mesh(sphere(0.11, 10, 8), mat(o.staffGlow || '#8fe9ff', { basic: true }), 0, 1.45, 0.05, hand);
      glow(o.staffGlow || '#8fe9ff', 0.7, 0, 1.45, 0.05, hand);
      break;
  }
}

// A jointed, rounded body: hips -> knees -> feet, shoulders -> elbows -> hands, neck and head.
// Options: scale, bulk, skin, shirt, pants, skeleton, robot, golem (rock body + glowing core), fur,
// cape, tail, eyes / glowEyes, snout, tusks, mask, ears, horns, beard, hair, hat, weapon, shield,
// accent (neon trim), armor (shoulder and chest plates), armsForward.
function makeHumanoid(o) {
  const s = o.scale || 1, bulk = o.bulk || 1;
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  body.scale.setScalar(s);
  const skin = mat(o.skin), shirt = mat(o.shirt), pants = mat(o.pants);
  const bones = !!o.skeleton, metal = !!o.robot, stone = !!o.golem;
  const accent = o.accent ? neon(o.accent) : null;
  const joint = metal ? mat('#3a3a40') : null;
  const rock = r => geo(`rock${r}`, () => new THREE.DodecahedronGeometry(r, 0));
  const limbR = bones ? 0.022 : metal ? 0.05 : 0.062 * Math.min(1.35, bulk);
  const shoeMat = mat(o.fur || bones || stone ? o.skin : shadeHex(o.pants, -0.5));

  // Legs: thigh + shin with a knee joint, and a foot.
  const legs = [], knees = [];
  const hipX = 0.095 * Math.min(1.4, bulk);
  for (const side of [-1, 1]) {
    const leg = pivot(side * hipX, 0.94, 0, body);
    if (stone) mesh(rock(0.13), pants, 0, -0.22, 0, leg).scale.set(0.9, 1.6, 0.9);
    else mesh(capsule(limbR * 1.12, 0.3), pants, 0, -0.21, 0, leg);
    const knee = pivot(0, -0.44, 0, leg);
    if (stone) mesh(rock(0.11), pants, 0, -0.2, 0, knee).scale.set(0.9, 1.7, 0.9);
    else mesh(capsule(limbR * 0.9, 0.3), o.fur ? skin : pants, 0, -0.2, 0, knee);
    if (joint) mesh(sphere(limbR * 1.1, 8, 6), joint, 0, 0, 0, knee);
    if (accent && !bones) mesh(ring(limbR + 0.012, 0.008), accent, 0, -0.08, 0, knee).rotation.x = Math.PI / 2;
    const foot = mesh(capsule(0.045 * Math.min(1.3, bulk), 0.14, 8), shoeMat, 0, -0.43, 0.045, knee);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.05, 1, 0.75);
    legs.push(leg); knees.push(knee);
  }

  // Pelvis, waist and chest: wider at the shoulders, narrower at the waist.
  const chestW = 0.19 * bulk, chestD = 0.12 * Math.sqrt(bulk);
  if (bones) {
    mesh(cyl(0.02, 0.02, 0.55, 6), skin, 0, 1.25, -0.03, body);
    mesh(sphere(0.09, 8, 6), skin, 0, 0.98, 0, body).scale.set(1.3, 0.6, 0.8);
    for (let i = 0; i < 4; i++) { const r = mesh(ring(0.1 - i * 0.008, 0.012), skin, 0, 1.18 + i * 0.08, 0, body); r.rotation.x = Math.PI / 2; r.scale.set(1.2, 0.8, 1); }
  } else if (stone) {
    mesh(rock(0.3), shirt, 0, 1.28, 0, body).scale.set(1.25 * bulk, 1.1, 0.85);
    mesh(rock(0.2), pants, 0, 0.98, 0, body).scale.set(1.2 * bulk, 0.8, 0.9);
  } else {
    mesh(sphere(0.16, 12, 8), pants, 0, 0.97, 0, body).scale.set(1.15 * bulk, 0.75, 0.85 * Math.sqrt(bulk));
    const torso = mesh(cyl(chestW, chestW * 0.78, 0.5, 14), shirt, 0, 1.27, 0, body);
    torso.scale.z = chestD / chestW * 1.6;
    mesh(sphere(chestW, 14, 8), shirt, 0, 1.5, 0, body).scale.set(1, 0.42, chestD / chestW * 1.6);
    if (!o.fur) mesh(cyl(chestW * 0.8, chestW * 0.8, 0.05, 14), mat(metal ? '#3a3a40' : '#3a2a1e'), 0, 1.04, 0, body).scale.z = chestD / chestW * 1.6;
  }
  const front = chestD * 0.8 + 0.01;
  if (accent && !bones) {
    // A glowing V on the chest and a neon belt.
    for (const side of [-1, 1]) { const v = mesh(box(0.018, 0.26, 0.012), accent, side * 0.06, 1.33, front, body); v.rotation.z = side * 0.45; }
    mesh(ring(chestW * 0.82, 0.01), accent, 0, 1.07, 0, body).rotation.x = Math.PI / 2;
  }
  if (o.armor) {
    const am = mat(o.armor);
    mesh(sphere(0.14, 12, 8), am, 0, 1.32, front - 0.06, body).scale.set(1.2 * bulk, 1.25, 0.5);
    for (const side of [-1, 1]) mesh(dome(0.1 * Math.sqrt(bulk), 0.5), am, side * (chestW + 0.05), 1.5, 0, body).scale.set(1, 0.8, 1.1);
  }
  if (metal) mesh(box(0.14, 0.05, 0.012), neon(o.eyes || '#ff4a2a'), 0, 1.36, front, body);
  if (stone || o.core) {
    mesh(new THREE.OctahedronGeometry(0.09 * Math.sqrt(bulk)), neon(o.core || '#ffb040'), 0, 1.3, front + (stone ? 0.1 : 0), body);
    glow(o.core || '#ffb040', 0.8, 0, 1.3, front + 0.15, body, 0.7);
  }
  if (o.cape) { const c = mesh(box(chestW * 2, 0.95, 0.02), mat(o.cape), 0, 1.08, -chestD - 0.06, body); c.rotation.x = 0.1; }
  if (o.tail) { const t = mesh(capsule(0.045, 0.5), skin, 0, 0.88, -0.24, body); t.rotation.x = -1.1; }

  // Arms: upper arm + forearm with an elbow, and a hand. The hand pivot holds weapons.
  const arms = [], elbows = [], hands = [];
  for (const side of [-1, 1]) {
    const arm = pivot(side * (chestW + (stone ? 0.12 : 0.05)), 1.52, 0, body);
    mesh(sphere(limbR * 1.25, 10, 8), stone ? pants : bones || o.fur ? skin : o.armor ? mat(o.armor) : shirt, 0, 0, 0, arm);
    if (stone) mesh(rock(0.1), shirt, 0, -0.15, 0, arm).scale.set(1, 1.6, 1);
    else mesh(capsule(limbR, 0.2), bones || o.fur ? skin : shirt, 0, -0.15, 0, arm);
    const elbow = pivot(0, -0.3, 0, arm);
    elbow.rotation.x = -0.18;
    if (stone) mesh(rock(0.09), shirt, 0, -0.13, 0, elbow).scale.set(1, 1.6, 1);
    else mesh(capsule(limbR * 0.85, 0.18), bones || o.fur || metal ? skin : skin, 0, -0.13, 0, elbow);
    if (joint) mesh(sphere(limbR, 8, 6), joint, 0, 0, 0, elbow);
    if (accent && !bones) mesh(ring(limbR * 0.85 + 0.012, 0.008), accent, 0, -0.2, 0, elbow).rotation.x = Math.PI / 2;
    mesh(sphere(stone ? 0.08 : 0.042 * Math.min(1.3, bulk), 8, 6), metal ? joint : skin, 0, -0.3, 0, elbow).scale.set(0.9, 1.15, 0.8);
    arms.push(arm); elbows.push(elbow);
    hands.push(pivot(0, -0.3, 0, elbow));
  }

  // Neck and head
  if (!stone) mesh(cyl(0.045 * Math.min(1.3, bulk), 0.05 * Math.min(1.3, bulk), 0.12, 8), bones ? skin : skin, 0, 1.62, 0, body);
  const head = pivot(0, 1.74, 0, body);
  if (stone) {
    mesh(rock(0.13), skin, 0, -0.02, 0.02, head);
  } else if (metal) {
    mesh(box(0.22, 0.24, 0.24), mat(shadeHex(o.skin, -0.15)), 0, 0, 0, head);
  } else {
    mesh(sphere(HEAD_R, 16, 12), skin, 0, 0, 0, head).scale.set(0.9, 1.08, 0.98);
    mesh(sphere(0.06, 10, 8), skin, 0, -0.07, 0.05, head).scale.set(1.25, 0.9, 1.1); // jaw
  }
  const eyeMat = o.glowEyes ? mat(o.eyes, { basic: true }) : mat(bones && !o.eyes ? '#2a2420' : (o.eyes || '#1b1b1b'));
  if (metal) {
    mesh(box(0.18, 0.04, 0.012), eyeMat, 0, 0.02, 0.122, head);
    mesh(cyl(0.008, 0.008, 0.14, 4), joint, 0.07, 0.18, 0, head);
    mesh(sphere(0.02, 5, 4), neon(o.eyes || '#ff4a2a'), 0.07, 0.26, 0, head);
  } else {
    const er = bones ? 0.032 : 0.017;
    for (const side of [-1, 1]) {
      if (!bones && !stone && !o.glowEyes) mesh(sphere(0.026, 8, 6), mat('#f4f0ea'), side * 0.045, 0.02, 0.1, head).scale.set(1, 0.7, 0.5);
      mesh(sphere(er, 8, 6), eyeMat, side * 0.045, 0.02, stone ? 0.12 : 0.112, head);
    }
  }
  if (!bones && !o.snout && !metal && !stone) {
    mesh(cone(0.022, 0.06, 6), mat(shadeHex(o.skin, -0.08)), 0, -0.02, 0.135, head).rotation.x = Math.PI / 2;
    mesh(box(0.05, 0.008, 0.01), mat(shadeHex(o.skin, -0.35)), 0, -0.07, 0.11, head);
    for (const side of [-1, 1]) mesh(sphere(0.025, 6, 4), skin, side * 0.118, 0.0, 0, head).scale.set(0.5, 1, 0.8);
  }
  if (o.snout) {
    mesh(capsule(0.05, 0.08), skin, 0, -0.04, 0.13, head).rotation.x = Math.PI / 2;
    mesh(sphere(0.025, 6, 4), mat('#1b1b1b'), 0, -0.02, 0.22, head);
  }
  if (o.tusks) for (const side of [-1, 1]) mesh(cone(0.018, 0.08, 5), mat('#f5efd8'), side * 0.05, -0.06, 0.12, head);
  if (o.mask) { const mk = mesh(dome(HEAD_R + 0.01, 0.3), mat('#2a2a2a'), 0, -0.03, 0.02, head); mk.rotation.x = 2.0; }
  if (o.ears === 'goblin') for (const side of [-1, 1]) { const e = mesh(cone(0.04, 0.16, 5), skin, side * 0.15, 0.03, 0, head); e.rotation.z = side * -1.3; }
  if (o.ears === 'wolf') for (const side of [-1, 1]) mesh(cone(0.04, 0.1, 4), skin, side * 0.07, 0.14, -0.02, head);
  if (o.horns) for (const side of [-1, 1]) { const h = mesh(cone(0.025, 0.12, 5), mat('#2a1a1a'), side * 0.07, 0.14, 0, head); h.rotation.z = -side * 0.35; }
  if (o.beard && o.beard !== 'none') {
    const bm = mat(o.hairColor || '#4a2f1b');
    if (o.beard === 'stubble') { const b = mesh(sphere(0.064, 10, 8), mat(shadeHex(o.skin, -0.25)), 0, -0.07, 0.052, head); b.scale.set(1.28, 0.92, 1.12); }
    if (o.beard === 'short') { const b = mesh(sphere(0.068, 10, 8), bm, 0, -0.08, 0.055, head); b.scale.set(1.25, 1, 1.1); }
    if (o.beard === 'long') { const b = mesh(cone(0.075, 0.22, 10), bm, 0, -0.16, 0.07, head); b.rotation.x = Math.PI; }
  }
  addHair(head, o.hair, o.hairColor || '#4a2f1b');
  addHat(head, o.hat, o.hatColor || '#5a4a3a', o);

  if (o.weapon) addHeldWeapon(hands[0], o.weapon, o);
  if (o.staff) addHeldWeapon(hands[0], 'staff', { staffGlow: '#ffd27a' });
  if (o.shield) {
    const sh = mesh(cyl(0.24, 0.24, 0.04, 16), mat(o.shield), 0.07, -0.14, 0.03, elbows[1]);
    sh.rotation.z = Math.PI / 2;
    mesh(sphere(0.045, 6, 4), accent || mat('#c8ccd0'), 0.1, -0.14, 0.03, elbows[1]);
  }

  root.userData = { kind: 'humanoid', legs, knees, arms, elbows, hands, head, body, armsForward: !!o.armsForward, height: 2.0 * s };
  return root;
}

// ---------- Animals and creatures ----------

function makeQuadruped(o) {
  const s = o.scale || 1;
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  body.scale.setScalar(s);
  const m = mat(o.color), dark = mat(shadeHex(o.color, -0.3));
  mesh(box(0.42, 0.4, 0.95), m, 0, 0.6, 0, body);
  const head = pivot(0, 0.78, 0.55, body);
  mesh(box(0.34, 0.3, 0.34), m, 0, 0, 0.05, head);
  mesh(box(0.2, 0.16, 0.22), dark, 0, -0.06, 0.28, head);
  for (const side of [-1, 1]) {
    mesh(cone(0.07, 0.18, 4), m, side * 0.12, 0.22, -0.02, head);
    mesh(box(0.06, 0.05, 0.03), mat(o.eyes || '#ffcf3a', { basic: true }), side * 0.1, 0.05, 0.22, head);
  }
  const legs = [];
  for (const [x, z] of [[-0.14, 0.34], [0.14, 0.34], [-0.14, -0.34], [0.14, -0.34]]) {
    const leg = pivot(x, 0.45, z, body);
    mesh(box(0.11, 0.45, 0.11), dark, 0, -0.22, 0, leg);
    legs.push(leg);
  }
  const tail = mesh(cyl(0.03, 0.07, 0.5, 5), m, 0, 0.72, -0.62, body);
  tail.rotation.x = -0.9;
  if (o.neon) {
    mesh(box(0.06, 0.03, 0.9), neon(o.neon), 0, 0.81, 0, body);
    for (const side of [-1, 1]) mesh(box(0.02, 0.05, 0.5), neon(o.neon), side * 0.215, 0.62, 0.05, body);
  }
  root.userData = { kind: 'quadruped', legs, body, tail, height: 1.1 * s };
  return root;
}

function makeSlime(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  mesh(sphere(0.42, 14, 10), mat(o.color, { opacity: 0.88 }), 0, 0.32, 0, body).scale.y = 0.78;
  mesh(sphere(0.12, 8, 6), mat('#ffffff', { opacity: 0.5 }), -0.15, 0.5, 0.15, body);
  for (const side of [-1, 1]) mesh(sphere(0.055, 6, 4), mat('#111111'), side * 0.13, 0.42, 0.34, body);
  root.userData = { kind: 'slime', body, height: 0.8 };
  return root;
}

function makeCrab(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color), dark = mat(shadeHex(o.color, -0.25));
  mesh(sphere(0.45, 12, 8), m, 0, 0.32, 0, body).scale.set(1.1, 0.45, 0.8);
  const claws = [];
  for (const side of [-1, 1]) {
    const c = pivot(side * 0.42, 0.3, 0.35, body);
    mesh(sphere(0.16, 8, 6), m, 0, 0, 0.1, c).scale.set(1, 0.7, 1.4);
    mesh(box(0.05, 0.05, 0.18), dark, side * -0.06, 0.05, 0.28, c);
    claws.push(c);
    for (let i = 0; i < 3; i++) { const l = mesh(box(0.35, 0.04, 0.04), dark, side * 0.5, 0.18, -0.15 + i * 0.15, body); l.rotation.z = side * -0.5; }
    mesh(cyl(0.02, 0.02, 0.18, 4), dark, side * 0.1, 0.52, 0.2, body);
    mesh(sphere(0.05, 6, 4), mat('#111111'), side * 0.1, 0.62, 0.2, body);
  }
  root.userData = { kind: 'crab', body, claws, height: 0.8 };
  return root;
}

function makeGhost(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color, { opacity: 0.7 });
  mesh(sphere(0.38, 14, 10), m, 0, 1.25, 0, body);
  const tail = mesh(cone(0.38, 0.9, 12), m, 0, 0.72, 0, body);
  tail.rotation.x = Math.PI;
  for (const side of [-1, 1]) {
    mesh(box(0.09, 0.14, 0.03), mat('#1a2a4a', { basic: true }), side * 0.12, 1.3, 0.36, body);
    const a = mesh(box(0.1, 0.35, 0.1), m, side * 0.38, 1.0, 0.1, body); a.rotation.z = side * 0.5;
  }
  root.userData = { kind: 'ghost', body, height: 1.7 };
  return root;
}

function makeBat(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color);
  mesh(sphere(0.2, 10, 8), m, 0, 0, 0, body);
  const wings = [];
  for (const side of [-1, 1]) {
    const w = pivot(side * 0.15, 0, 0, body);
    mesh(box(0.6, 0.02, 0.32), mat(shadeHex(o.color, 0.15)), side * 0.3, 0, -0.02, w);
    wings.push(w);
    mesh(cone(0.05, 0.14, 4), m, side * 0.09, 0.2, 0.02, body);
    mesh(box(0.05, 0.05, 0.02), mat('#ff3a3a', { basic: true }), side * 0.07, 0.05, 0.19, body);
  }
  root.userData = { kind: 'bat', body, wings, height: 0.6 };
  return root;
}

function makeDragon(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color), dark = mat(shadeHex(o.color, -0.3));
  mesh(sphere(0.5, 12, 8), m, 0, 0.7, 0, body).scale.set(0.9, 0.75, 1.4);
  const neck = mesh(box(0.22, 0.22, 0.5), m, 0, 0.95, 0.65, body); neck.rotation.x = -0.6;
  const head = pivot(0, 1.15, 0.9, body);
  mesh(box(0.34, 0.28, 0.48), m, 0, 0, 0.1, head);
  for (const side of [-1, 1]) {
    mesh(box(0.06, 0.06, 0.03), mat('#ffe14a', { basic: true }), side * 0.12, 0.06, 0.32, head);
    const h = mesh(cone(0.04, 0.22, 5), mat('#f0e8d0'), side * 0.1, 0.2, -0.1, head); h.rotation.x = -0.8;
  }
  const wings = [];
  for (const side of [-1, 1]) {
    const w = pivot(side * 0.3, 1.0, 0, body);
    mesh(box(1.1, 0.03, 0.6), dark, side * 0.55, 0, 0, w);
    wings.push(w);
  }
  const tail = mesh(cone(0.18, 1.0, 8), m, 0, 0.6, -0.95, body);
  tail.rotation.x = -Math.PI / 2;
  const legs = [];
  for (const [x, z] of [[-0.25, 0.3], [0.25, 0.3], [-0.25, -0.3], [0.25, -0.3]]) {
    const leg = pivot(x, 0.45, z, body);
    mesh(box(0.14, 0.45, 0.14), dark, 0, -0.22, 0, leg);
    legs.push(leg);
  }
  root.userData = { kind: 'dragon', body, wings, legs, height: 1.6 };
  return root;
}

function makeDrone(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color), dark = mat(shadeHex(o.color, -0.4));
  mesh(sphere(0.26, 12, 8), m, 0, 0, 0, body).scale.y = 0.7;
  mesh(cyl(0.3, 0.3, 0.05, 12), dark, 0, 0, 0, body);
  mesh(sphere(0.08, 8, 6), neon(o.eye), 0, 0, 0.24, body);
  glow(o.eye, 0.45, 0, 0, 0.3, body, 0.8);
  const rotors = [];
  for (const side of [-1, 1]) {
    mesh(box(0.3, 0.04, 0.05), dark, side * 0.38, 0.05, 0, body);
    const r = pivot(side * 0.52, 0.1, 0, body);
    mesh(box(0.34, 0.01, 0.05), mat('#cccccc'), 0, 0, 0, r);
    rotors.push(r);
  }
  root.userData = { kind: 'drone', body, rotors, height: 0.5 };
  return root;
}

function makeBug(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color), dark = mat(shadeHex(o.color, -0.5));
  mesh(sphere(0.22, 10, 8), m, 0, 0, 0.18, body);
  const abd = mesh(sphere(0.3, 10, 8), m, 0, -0.05, -0.28, body);
  abd.scale.set(0.9, 0.85, 1.3);
  for (let i = 0; i < 3; i++) mesh(box(0.5, 0.04, 0.06), dark, 0, 0.0, -0.18 - i * 0.14, body).scale.x = 1.1 - i * 0.2;
  mesh(sphere(0.15, 8, 6), dark, 0, 0.05, 0.42, body);
  for (const side of [-1, 1]) {
    mesh(sphere(0.06, 6, 4), neon('#ff3a2a'), side * 0.08, 0.1, 0.52, body);
    const ant = mesh(cyl(0.01, 0.01, 0.3, 4), dark, side * 0.06, 0.25, 0.5, body);
    ant.rotation.x = 0.6;
    const st = mesh(cone(0.04, 0.2, 5), dark, 0, -0.1, -0.7, body);
    st.rotation.x = -Math.PI / 2;
  }
  if (o.crown) for (let i = 0; i < 5; i++) mesh(cone(0.03, 0.12, 4), mat('#ffd54a'), -0.08 + i * 0.04, 0.2, 0.42, body);
  const wings = [];
  for (const side of [-1, 1]) {
    const w = pivot(side * 0.1, 0.18, 0.05, body);
    mesh(box(0.55, 0.01, 0.24), mat(o.wing, { opacity: 0.55 }), side * 0.28, 0, 0, w);
    wings.push(w);
  }
  root.userData = { kind: 'bug', body, wings, height: 0.6 };
  return root;
}

function makeMech(o) {
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  const m = mat(o.color), dark = mat(shadeHex(o.color, -0.4)), acc = neon(o.accent);
  mesh(box(0.9, 0.6, 0.8), m, 0, 1.5, 0, body);
  mesh(box(0.5, 0.16, 0.06), acc, 0, 1.6, 0.41, body);
  glow(o.accent, 0.6, 0, 1.6, 0.48, body, 0.6);
  mesh(box(0.3, 0.3, 0.3), dark, 0, 1.95, 0.1, body);
  for (const side of [-1, 1]) {
    mesh(box(0.2, 0.2, 0.8), dark, side * 0.6, 1.6, 0.25, body);
    mesh(cyl(0.06, 0.06, 0.3, 6), acc, side * 0.6, 1.6, 0.7, body).rotation.x = Math.PI / 2;
  }
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = pivot(side * 0.32, 1.2, 0, body);
    mesh(box(0.2, 0.6, 0.24), dark, 0, -0.3, 0.1, leg).rotation.x = -0.3;
    mesh(box(0.16, 0.6, 0.2), m, 0, -0.85, 0.05, leg);
    mesh(box(0.34, 0.1, 0.5), dark, 0, -1.15, 0.1, leg);
    legs.push(leg);
  }
  root.userData = { kind: 'mech', body, legs, height: 2.2 };
  return root;
}

function makeEnemyModel(type) {
  const o = type.model;
  let m;
  switch (o.kind) {
    case 'humanoid': m = makeHumanoid(o); break;
    case 'quadruped': m = makeQuadruped(o); break;
    case 'slime': m = makeSlime(o); break;
    case 'crab': m = makeCrab(o); break;
    case 'ghost': m = makeGhost(o); break;
    case 'bat': m = makeBat(o); break;
    case 'dragon': m = makeDragon(o); break;
    case 'drone': m = makeDrone(o); break;
    case 'bug': m = makeBug(o); break;
    case 'mech': m = makeMech(o); break;
    default: m = makeSlime({ color: '#ff00ff' });
  }
  if (o.size) {
    m.userData.body.scale.multiplyScalar(o.size);
    m.userData.height *= o.size;
  }
  return m;
}

// ---------- Player ----------

const BODY_BULK = { slim: 0.85, normal: 1, strong: 1.22 };

function makeHeroModel(av) {
  return makeHumanoid({
    skin: av.skin, shirt: av.outfit, pants: av.pants, hair: av.hair, hairColor: av.hairColor,
    eyes: av.eyes, hat: av.headgear, hatColor: av.headgearColor || shadeHex(av.outfit, -0.3),
    beard: av.beard, cape: av.cape && av.cape !== 'none' ? av.cape : null,
    accent: av.accent && av.accent !== 'none' ? av.accent : null,
    armor: av.suit === 'armor' ? shadeHex(av.outfit, 0.45) : null,
    bulk: BODY_BULK[av.body] || 1, weapon: 'none',
  });
}

// Distances (px) along the facing direction, measured from the spear's side line.
function spearGeometry(w, ext) {
  const tip = 30 + w.reach * (0.35 + 0.65 * ext);
  return { tip, length: 50 + w.reach * 0.8 };
}

// Spear with its tip at z = 0, shaft running back along -Z.
function makeSpearModel(w) {
  const g = new THREE.Group();
  const L = spearGeometry(w, 0).length / PX;
  const shaft = mesh(cyl(0.028, 0.028, L, 6), mat(w.shaft), 0, 0, -L / 2 - 0.15, g);
  shaft.rotation.x = Math.PI / 2;
  const head = w.glow ? mat(w.tip, { basic: true }) : mat(w.tip);
  const tipCone = (x, z, r = 0.06, h = 0.3) => { const c = mesh(cone(r, h, 6), head, x, 0, z, g); c.rotation.x = Math.PI / 2; };
  if (w.style === 'trident') {
    const bar = mesh(box(0.44, 0.05, 0.05), head, 0, 0, -0.38, g);
    bar.castShadow = true;
    for (const x of [-0.2, 0, 0.2]) {
      mesh(box(0.035, 0.035, 0.3), head, x, 0, -0.22, g);
      tipCone(x, -0.02, 0.045, 0.14);
    }
  } else if (w.style === 'halberd') {
    tipCone(0, -0.15);
    mesh(box(0.03, 0.4, 0.34), head, 0, 0.18, -0.45, g);
    mesh(box(0.03, 0.14, 0.1), head, 0, -0.1, -0.45, g);
  } else {
    tipCone(0, -0.15);
  }
  if (w.glow) {
    mesh(box(0.035, 0.035, 0.5), neon(w.glow), 0, 0, -0.55, g);
    glow(w.glow, 0.55, 0, 0, -0.15, g);
  }
  return g;
}

// Hand-held weapons (everything except spears). The grip sits in the hand and the weapon
// extends along the hand's -Y axis, i.e. along the arm. userData.tip is the far end.
function makeWeaponModel(w) {
  if (w.cls === 'spear') return makeSpearModel(w);
  const g = new THREE.Group();
  const dark = mat('#2a2a30'), steel = mat('#8a8f9a');
  const glowCol = w.glow || w.color;
  let tip = 0.6;
  if (w.cls === 'blade' || w.cls === 'daggers') {
    const L = (w.reach - (w.cls === 'daggers' ? 40 : 35)) / PX;
    mesh(box(0.05, 0.2, 0.05), dark, 0, -0.02, 0, g);
    mesh(box(0.22, 0.04, 0.07), steel, 0, -0.13, 0, g);
    const bm = w.glow ? neon(w.blade) : mat(w.blade);
    mesh(box(0.06, L, 0.02), bm, 0, -0.15 - L / 2, 0, g);
    if (w.glow) for (let i = 1; i <= 3; i++) glow(w.glow, 0.32, 0, -0.15 - (L * i) / 3.5, 0, g, 0.55);
    tip = 0.15 + L;
  } else if (w.cls === 'axe') {
    mesh(box(0.05, 1.0, 0.05), mat(w.handle || '#5a3a22'), 0, -0.4, 0, g);
    const hm = w.glow ? neon(w.blade) : mat(w.blade);
    mesh(box(0.04, 0.34, 0.36), hm, 0, -0.78, 0.16, g);
    if (w.glow) glow(w.glow, 0.6, 0, -0.78, 0.2, g, 0.6);
    tip = 0.95;
  } else if (w.cls === 'hammer') {
    mesh(box(0.06, 1.1, 0.06), dark, 0, -0.45, 0, g);
    mesh(box(0.5, 0.32, 0.32), mat(w.head), 0, -1.0, 0, g);
    mesh(box(0.52, 0.06, 0.34), neon(w.glow), 0, -1.0, 0, g);
    glow(w.glow, 0.8, 0, -1.0, 0, g, 0.6);
    tip = 1.1;
  } else {
    const acc = neon(w.color);
    const len = { pistol: 0.3, smg: 0.5, rifle: 0.95, shotgun: 0.7, rail: 0.95, launcher: 0.85, bow: 0.1 }[w.kind] || 0.4;
    if (w.kind === 'bow') {
      const b = mesh(geo('lightbow', () => new THREE.TorusGeometry(0.5, 0.025, 5, 16, Math.PI)), mat('#c8a060'), 0, -0.05, 0, g);
      b.rotation.y = Math.PI / 2;
      mesh(box(0.012, 0.012, 1.0), acc, 0, -0.05, 0, g);
      glow(w.color, 0.4, 0, -0.1, 0, g, 0.6);
    } else {
      const thick = w.kind === 'launcher' ? 0.16 : w.kind === 'shotgun' ? 0.09 : 0.06;
      const barrel = mesh(cyl(thick, thick, len, 8), dark, 0, -len / 2, 0.02, g);
      barrel.castShadow = true;
      mesh(box(0.12, 0.22, 0.2), dark, 0, 0.0, -0.06, g);
      mesh(box(0.025, len * 0.8, 0.03), acc, 0, -len / 2, thick + 0.03, g);
      if (w.kind === 'rail') for (let i = 0; i < 3; i++) mesh(geo('railring', () => new THREE.TorusGeometry(0.09, 0.02, 5, 12)), acc, 0, -0.25 - i * 0.25, 0.02, g).rotation.x = Math.PI / 2;
      if (w.kind === 'shotgun') mesh(cyl(thick, thick, len, 8), dark, 0, -len / 2, -0.1, g);
      if (w.kind === 'smg' || w.kind === 'rifle') mesh(box(0.05, 0.08, 0.18), dark, 0, -0.15, -0.14, g);
      if (w.kind === 'launcher') glow(w.color, 0.5, 0, -len, 0.02, g, 0.7);
    }
    tip = len;
  }
  g.userData.tip = tip;
  return g;
}

// ---------- Outposts: terminals, the ship, quest objects, ARIA ----------

function makeTerminal(owned, accent) {
  const g = new THREE.Group();
  const col = owned ? accent : '#ff4a4a';
  const base = mat(owned ? '#3a4250' : '#3a3a3e');
  mesh(cyl(1.0, 1.15, 0.25, 8), base, 0, 0.12, 0, g).receiveShadow = true;
  mesh(cyl(1.02, 1.02, 0.04, 8), neon(col), 0, 0.26, 0, g);
  mesh(box(0.7, 1.4, 0.5), base, 0, 0.95, -0.1, g);
  const screen = mesh(box(1.2, 0.75, 0.06), neon(owned ? shadeHex(accent, -0.5) : '#3a1010'), 0, 1.45, 0.25, g);
  screen.rotation.x = -0.35;
  mesh(box(1.26, 0.04, 0.08), neon(col), 0, 1.84, 0.13, g).rotation.x = -0.35;
  for (const side of [-1, 1]) {
    mesh(box(0.12, 2.6, 0.12), mat('#2a2e36'), side * 1.25, 1.3, -0.3, g);
    mesh(box(0.05, 2.3, 0.05), neon(col), side * 1.25, 1.35, -0.22, g);
  }
  const holo = pivot(0, 2.9, 0, g);
  mesh(geo('holoring', () => new THREE.TorusGeometry(0.55, 0.03, 6, 28)), mat(col, { basic: true, opacity: 0.7 }), 0, 0, 0, holo).rotation.x = Math.PI / 2;
  mesh(new THREE.OctahedronGeometry(0.28), mat(col, { basic: true, opacity: 0.6 }), 0, 0, 0, holo);
  glow(col, 1.8, 0, 0, 0, holo, 0.5);
  const beam = mesh(cyl(0.5, 0.15, 1.0, 12, true), mat(col, { basic: true, opacity: 0.15 }), 0, 2.35, 0, g);
  beam.castShadow = false;
  g.userData.holo = holo;
  return g;
}

function makeShipModel(repaired) {
  const g = new THREE.Group();
  const hull = mat(repaired ? '#d8dce6' : '#8a8a8a'), dark = mat('#3a3e4a');
  const acc = neon(repaired ? '#5ff0ff' : '#4a5a5a');
  // Landing pad
  mesh(cyl(4.2, 4.4, 0.18, 6), mat('#4a505a'), 0, 0.09, 0, g).receiveShadow = true;
  mesh(geo('padring', () => new THREE.TorusGeometry(4.0, 0.06, 4, 6)), acc, 0, 0.2, 0, g).rotation.x = Math.PI / 2;
  const ship = pivot(0, 1.2, 0, g);
  ship.rotation.z = repaired ? 0 : 0.12;
  mesh(box(1.6, 0.8, 4.2), hull, 0, 0, 0, ship);
  const nose = mesh(cone(0.8, 1.8, 4), hull, 0, 0, 2.9, ship);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.y = Math.PI / 4;
  const cockpit = mesh(sphere(0.62, 14, 10), mat('#5ff0ff', { opacity: 0.6 }), 0, 0.38, 1.4, ship);
  cockpit.scale.set(0.9, 0.6, 1.5);
  for (const side of [-1, 1]) {
    const wing = mesh(box(2.6, 0.12, 1.8), hull, side * 1.9, -0.1, -0.6, ship);
    wing.rotation.y = side * 0.35;
    mesh(box(2.4, 0.05, 0.08), acc, side * 1.9, -0.02, 0.2, ship).rotation.y = side * 0.35;
    mesh(box(0.12, 0.9, 1.0), dark, side * 3.0, 0.3, -1.1, ship);
    const eng = mesh(cyl(0.38, 0.45, 1.3, 10), dark, side * 0.95, 0, -2.4, ship);
    eng.rotation.x = Math.PI / 2;
    mesh(cyl(0.3, 0.3, 0.05, 10), neon(repaired ? '#6ab0ff' : '#222'), side * 0.95, 0, -3.06, ship).rotation.x = Math.PI / 2;
    if (repaired) glow('#6ab0ff', 1.6, side * 0.95, 0, -3.2, ship, 0.8);
    const leg = mesh(box(0.12, 1.1, 0.12), dark, side * 0.7, -0.8, 0.8, ship);
    leg.castShadow = true;
    mesh(box(0.12, 1.1, 0.12), dark, side * 0.7, -0.8, -1.4, ship);
  }
  mesh(box(0.1, 0.8, 1.2), hull, 0, 0.75, -1.6, ship);
  mesh(box(0.05, 0.6, 0.06), acc, 0, 0.8, -1.0, ship);
  g.userData.ship = ship;
  return g;
}

const PYLON_COLORS = { 'ice pylon': '#8fe9ff', 'toxic pump': '#7dff4a', 'sun obelisk': '#ffd23a', 'gate seal': '#c04aff' };

function makePylon(what, active) {
  const g = new THREE.Group();
  const col = PYLON_COLORS[what] || '#5ff0ff';
  mesh(cyl(0.7, 0.9, 0.4, 6), mat('#6a6a70'), 0, 0.2, 0, g);
  mesh(box(0.5, 2.0, 0.5), mat('#7a7a80'), 0, 1.3, 0, g);
  for (const side of [-1, 1]) mesh(box(0.06, 1.6, 0.52), active ? neon(col) : mat('#3a3a40'), side * 0.25, 1.3, 0, g);
  const crystal = mesh(new THREE.OctahedronGeometry(0.45), active ? neon(col) : mat(shadeHex(col, -0.6)), 0, 2.9, 0, g);
  crystal.scale.y = 1.6;
  if (active) glow(col, 3, 0, 2.9, 0, g, 0.8);
  g.userData.crystal = crystal;
  return g;
}

// Hover-kart: low chassis, four chunky wheels, neon underglow. userData.wheels spin with speed.
function makeKartModel(color) {
  const g = new THREE.Group();
  const body = mat(color), dark = mat('#22252c'), acc = neon('#5ff0ff');
  mesh(box(1.0, 0.22, 1.7), body, 0, 0.32, 0.05, g);
  const nose = mesh(box(0.9, 0.16, 0.5), body, 0, 0.3, 1.0, g);
  nose.rotation.x = 0.25;
  mesh(box(1.1, 0.1, 0.2), dark, 0, 0.26, 1.28, g);
  mesh(box(0.55, 0.36, 0.45), dark, 0, 0.55, -0.35, g); // seat back
  mesh(box(0.5, 0.08, 0.5), dark, 0, 0.45, -0.1, g);
  const wheelRing = mesh(ring(0.15, 0.025), dark, 0, 0.72, 0.45, g);
  wheelRing.rotation.x = -0.9;
  mesh(cyl(0.025, 0.025, 0.4, 6), dark, 0, 0.6, 0.6, g).rotation.x = 0.7;
  mesh(box(1.1, 0.05, 0.3), body, 0, 0.85, -0.75, g); // spoiler
  for (const s of [-1, 1]) mesh(box(0.05, 0.35, 0.05), dark, s * 0.4, 0.66, -0.75, g);
  for (const s of [-1, 1]) {
    mesh(box(0.04, 0.04, 1.4), acc, s * 0.51, 0.3, 0.05, g);
    mesh(cyl(0.08, 0.1, 0.25, 8), dark, s * 0.25, 0.45, -0.95, g).rotation.x = Math.PI / 2;
  }
  const wheels = [];
  for (const [x, z, r] of [[-0.58, 0.72, 0.22], [0.58, 0.72, 0.22], [-0.6, -0.6, 0.27], [0.6, -0.6, 0.27]]) {
    const w = pivot(x, r, z, g);
    const t = mesh(cyl(r, r, 0.22, 14), dark, 0, 0, 0, w);
    t.rotation.z = Math.PI / 2;
    const hub = mesh(cyl(r * 0.45, r * 0.45, 0.24, 8), mat('#c8ccd6'), 0, 0, 0, w);
    hub.rotation.z = Math.PI / 2;
    wheels.push(w);
  }
  const under = mesh(box(1.0, 0.01, 1.8), mat(color, { basic: true, opacity: 0.35 }), 0, 0.03, 0, g);
  under.castShadow = false;
  glow(color, 2.4, 0, 0.1, 0, g, 0.35);
  const flames = [];
  for (const s of [-1, 1]) flames.push(glow('#ff8a2a', 0.6, s * 0.25, 0.45, -1.15, g, 0.9));
  g.userData = { wheels, flames };
  return g;
}

function makeShellModel(color) {
  const g = new THREE.Group();
  const shell = mesh(dome(0.22, 0.5, 14), mat(color === 'red' ? '#e83a3a' : '#3ac85a'), 0, 0.02, 0, g);
  shell.scale.y = 0.85;
  mesh(cyl(0.23, 0.23, 0.06, 14), mat('#ffffff'), 0, 0.03, 0, g);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(sphere(0.05, 6, 4), mat('#ffffff'), Math.cos(a) * 0.12, 0.17, Math.sin(a) * 0.12, g); }
  glow(color === 'red' ? '#ff4a4a' : '#4aff6a', 0.9, 0, 0.1, 0, g, 0.5);
  return g;
}

// Floating "?" box with a rainbow face, like in kart racers.
let BOX_MAT = null;
function makeItemBox() {
  if (!BOX_MAT) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const grad = x.createLinearGradient(0, 0, 128, 128);
    ['#ff4adf', '#ffd23a', '#5ff0ff', '#7dff4a'].forEach((col, i) => grad.addColorStop(i / 3, col));
    x.fillStyle = grad;
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.fillRect(8, 8, 112, 112);
    x.strokeStyle = '#ffffff';
    x.lineWidth = 8;
    x.strokeRect(6, 6, 116, 116);
    x.font = 'bold 92px system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 6;
    x.strokeStyle = 'rgba(0,0,0,0.5)';
    x.strokeText('?', 64, 70);
    x.fillStyle = '#ffffff';
    x.fillText('?', 64, 70);
    BOX_MAT = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.92 });
  }
  const g = new THREE.Group();
  const cube = new THREE.Mesh(box(0.62, 0.62, 0.62), BOX_MAT);
  g.add(cube);
  glow('#ffffff', 1.6, 0, 0, 0, g, 0.35);
  g.userData.cube = cube;
  return g;
}

function makeGarage() {
  const g = new THREE.Group();
  mesh(cyl(1.6, 1.7, 0.1, 6), mat('#3a3e48'), 0, 0.05, 0, g).receiveShadow = true;
  mesh(ring(1.55, 0.04), neon('#ff4adf'), 0, 0.12, 0, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    mesh(box(0.12, 2.2, 0.12), mat('#2a2e36'), s * 1.5, 1.1, -1.2, g);
    mesh(box(0.05, 1.9, 0.05), neon('#ff4adf'), s * 1.5, 1.1, -1.12, g);
  }
  mesh(box(3.2, 0.3, 0.4), mat('#2a2e36'), 0, 2.25, -1.2, g);
  mesh(box(2.4, 0.16, 0.05), neon('#ff4adf'), 0, 2.25, -0.98, g);
  return g;
}

function makeAria() {
  const g = new THREE.Group();
  mesh(sphere(0.16, 12, 10), neon('#bff8ff'), 0, 0, 0, g);
  const ring = mesh(geo('aria-ring', () => new THREE.TorusGeometry(0.28, 0.025, 6, 24)), neon('#5ff0ff'), 0, 0, 0, g);
  glow('#5ff0ff', 1.0, 0, 0, 0, g, 0.8);
  g.userData.ring = ring;
  return g;
}

// ---------- Scenery (instanced) ----------

// A decor part is a geometry with its local transform baked in, plus a material.
function decorPart(geometry, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, around = 0, basic = false, opacity, inst = false } = {}) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.set(sx, sy, sz);
  o.updateMatrix();
  const g = geometry.clone();
  g.applyMatrix4(o.matrix);
  if (around) g.applyMatrix4(new THREE.Matrix4().makeRotationY(around));
  const material = inst ? (basic ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshLambertMaterial({ color: 0xffffff })) : mat(color, { basic, opacity });
  return { geometry: g, material, inst };
}

// collide / hazard radii are in px at size 1. hazard: 'lava' hurts, 'water' slows.
// tall: blocks the behind-the-shoulder camera.
function buildDecorDefs() {
  const P = decorPart;
  const D = {};
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
  const K = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
  const S = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);

  D.tree = { tall: true, collide: 18, parts: [P(C(0.15, 0.2, 1.2), '#6b4a2a', { y: 0.6 }), P(S(0.95), '#3d7a33', { y: 1.9 }), P(S(0.6), '#4f9440', { y: 2.55, x: 0.2 })] };
  D.pine = { tall: true, collide: 16, parts: [P(C(0.12, 0.15, 0.8, 6), '#5a3a22', { y: 0.4 }), P(K(0.95, 1.7), '#2e5a3a', { y: 1.4 }), P(K(0.65, 1.2), '#356a42', { y: 2.3 })] };
  D.snowpine = { tall: true, collide: 16, parts: [P(C(0.12, 0.15, 0.8, 6), '#5a3a22', { y: 0.4 }), P(K(0.95, 1.7), '#2e5040', { y: 1.4 }), P(K(0.65, 1.2), '#f4f8ff', { y: 2.3 }), P(C(0.9, 0.95, 0.1, 8), '#f4f8ff', { y: 0.62 })] };
  const palm = [P(C(0.1, 0.17, 2.7, 6), '#8a6a4a', { y: 1.35, rz: 0.08 })];
  for (let i = 0; i < 6; i++) palm.push(P(B(1.5, 0.05, 0.34), '#3a8a3a', { x: 0.65, y: 2.6, rz: -0.4, around: (i / 6) * Math.PI * 2 }));
  palm.push(P(S(0.12, 6, 4), '#6a4a2a', { x: 0.12, y: 2.55 }));
  D.palm = { tall: true, collide: 12, parts: palm };
  D.deadtree = { tall: true, collide: 12, parts: [P(C(0.1, 0.2, 2.0, 6), '#5a4a3a', { y: 1.0 }), P(C(0.05, 0.07, 0.9, 5), '#5a4a3a', { x: 0.3, y: 1.6, rz: -0.9 }), P(C(0.04, 0.06, 0.7, 5), '#5a4a3a', { x: -0.25, y: 1.4, rz: 0.9 })] };
  D.bush = { collide: 0, parts: [P(S(0.5), '#3f7d36', { y: 0.32 }), P(S(0.38), '#4a8a3e', { x: 0.45, y: 0.28 }), P(S(0.36), '#3a7032', { x: -0.4, y: 0.26, z: 0.1 })] };
  D.rock = { collide: 22, parts: [P(new THREE.DodecahedronGeometry(0.6), '#7d7a74', { y: 0.3, sy: 0.7 }), P(new THREE.DodecahedronGeometry(0.3), '#8f8c85', { x: 0.45, y: 0.15, z: 0.2, sy: 0.7 })] };
  D.flower = { collide: 0, shadow: false, parts: [P(C(0.015, 0.015, 0.3, 4), '#3a7a2a', { y: 0.15 }), P(S(0.09, 6, 4), '#ffffff', { y: 0.33, inst: true })] };
  D.grass = { collide: 0, shadow: false, parts: [P(K(0.05, 0.4, 3), '#4a7a2a', { y: 0.2 }), P(K(0.05, 0.32, 3), '#5a8a32', { x: 0.1, y: 0.16, rz: -0.3 }), P(K(0.05, 0.3, 3), '#4a7a2a', { x: -0.1, y: 0.15, rz: 0.3 })] };
  D.fence = { collide: 0, parts: [P(B(0.1, 0.8, 0.1), '#8b6a3a', { x: -0.8, y: 0.4 }), P(B(0.1, 0.8, 0.1), '#8b6a3a', { x: 0.8, y: 0.4 }), P(B(1.7, 0.08, 0.06), '#a07a4a', { y: 0.6 }), P(B(1.7, 0.08, 0.06), '#a07a4a', { y: 0.3 })] };
  const fern = [];
  for (let i = 0; i < 5; i++) fern.push(P(B(0.7, 0.03, 0.18), '#2e7a2e', { x: 0.3, y: 0.18, rz: 0.4, around: (i / 5) * Math.PI * 2 }));
  D.fern = { collide: 0, shadow: false, parts: fern };
  D.mushroom_small = { collide: 0, parts: [P(C(0.05, 0.06, 0.26, 6), '#f0e0c0', { y: 0.13 }), P(S(0.17, 8, 6), '#d8403a', { y: 0.28, sy: 0.6 })] };
  D.mushroom_giant = { tall: true, collide: 20, parts: [P(C(0.25, 0.32, 1.9, 8), '#f0e0c8', { y: 0.95 }), P(S(1.1, 14, 10), '#a04ad8', { y: 1.95, sy: 0.45 }), P(S(0.18, 6, 4), '#f6d8ff', { x: 0.5, y: 2.3, basic: true }), P(S(0.14, 6, 4), '#f6d8ff', { x: -0.4, y: 2.3, z: 0.3, basic: true })] };
  D.tent = { tall: true, collide: 40, parts: [P(K(1.25, 1.7, 4), '#a0643a', { y: 0.85, ry: Math.PI / 4 }), P(B(0.5, 0.8, 0.05), '#3a2410', { y: 0.4, z: 0.9 })] };
  const pal = [];
  for (let i = 0; i < 5; i++) { pal.push(P(C(0.1, 0.1, 1.5, 6), '#6a4a2a', { x: -0.8 + i * 0.4, y: 0.75 })); pal.push(P(K(0.1, 0.25, 6), '#6a4a2a', { x: -0.8 + i * 0.4, y: 1.62 })); }
  D.palisade = { collide: 0, parts: pal };
  D.campfire = { collide: 10, shadow: false, parts: [P(B(0.8, 0.1, 0.12), '#5a3418', { y: 0.06, ry: 0.5 }), P(B(0.8, 0.1, 0.12), '#5a3418', { y: 0.06, ry: -0.5 }), P(K(0.22, 0.5, 6), '#ff8a2a', { y: 0.3, basic: true }), P(K(0.12, 0.35, 6), '#ffe14a', { y: 0.3, basic: true })] };
  D.barrel = { collide: 12, parts: [P(C(0.3, 0.3, 0.75, 10), '#8a5a2a', { y: 0.38 }), P(C(0.31, 0.31, 0.05, 10), '#3a3a3a', { y: 0.6 }), P(C(0.31, 0.31, 0.05, 10), '#3a3a3a', { y: 0.15 })] };
  D.crate = { collide: 16, parts: [P(B(0.75, 0.75, 0.75), '#a07a4a', { y: 0.38 }), P(B(0.78, 0.08, 0.78), '#6a4a2a', { y: 0.74 })] };
  D.crystal = { collide: 10, shadow: false, parts: [P(new THREE.OctahedronGeometry(0.3), '#b08aff', { y: 0.55, sy: 2, basic: true }), P(new THREE.OctahedronGeometry(0.2), '#d0b8ff', { x: 0.3, y: 0.35, sy: 2, rz: -0.3, basic: true })] };
  D.shell = { collide: 0, shadow: false, parts: [P(K(0.16, 0.12, 7), '#f0b0b8', { y: 0.05 })] };
  // Water sits slightly below the ground: the terrain is dug into a basin under it (see buildTerrain),
  // so you wade in at the shore and sink deeper towards the middle. depth is in metres.
  const foam = r => P(new THREE.RingGeometry(r * 0.93, r, 40), '#e8f6ff', { y: -0.055, rx: -Math.PI / 2, opacity: 0.45 });
  D.pond = { collide: 0, shadow: false, hazard: 'water', hazardRadius: 96, depth: 1.15, parts: [P(C(2.4, 2.4, 0.02, 28), '#3a7ab0', { y: -0.07, opacity: 0.62 }), foam(2.4)] };
  D.lake = { collide: 0, shadow: false, hazard: 'water', hazardRadius: 168, depth: 1.8, parts: [P(C(4.2, 4.2, 0.02, 40), '#2f6aa0', { y: -0.07, opacity: 0.65 }), foam(4.2),
    P(C(0.28, 0.28, 0.01, 8), '#4a8a3a', { x: 2.7, y: -0.05, z: 1.2 }), P(C(0.22, 0.22, 0.01, 8), '#5a9a44', { x: -1.8, y: -0.05, z: 2.8 }), P(C(0.25, 0.25, 0.01, 8), '#4a8a3a', { x: 0.6, y: -0.05, z: -3.2 })] };
  D.snowman = { collide: 16, parts: [P(S(0.5), '#ffffff', { y: 0.45 }), P(S(0.35), '#ffffff', { y: 1.1 }), P(S(0.25), '#ffffff', { y: 1.58 }), P(K(0.05, 0.25, 5), '#ff8a2a', { y: 1.58, z: 0.3, rx: Math.PI / 2 })] };
  D.ice_crystal = { tall: true, collide: 20, parts: [P(new THREE.OctahedronGeometry(0.5), '#bff3ff', { y: 1.0, sy: 2.2, opacity: 0.8 }), P(new THREE.OctahedronGeometry(0.3), '#d8f8ff', { x: 0.5, y: 0.6, sy: 2, rz: -0.4, opacity: 0.8 })] };
  const reeds = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.3; reeds.push(P(C(0.02, 0.02, 1.1, 4), '#6a7a3a', { x: Math.cos(a) * 0.2, y: 0.55, z: Math.sin(a) * 0.2 })); reeds.push(P(C(0.05, 0.05, 0.2, 5), '#6a4a2a', { x: Math.cos(a) * 0.2, y: 1.05, z: Math.sin(a) * 0.2 })); }
  D.reeds = { collide: 0, shadow: false, parts: reeds };
  D.cactus = { tall: true, collide: 14, parts: [P(C(0.22, 0.26, 1.7, 8), '#4c8a3c', { y: 0.85 }), P(C(0.11, 0.11, 0.55, 6), '#4c8a3c', { x: 0.38, y: 1.15 }), P(C(0.11, 0.11, 0.3, 6), '#4c8a3c', { x: 0.25, y: 0.9, rz: Math.PI / 2 }), P(C(0.1, 0.1, 0.45, 6), '#4c8a3c', { x: -0.35, y: 0.95 }), P(C(0.1, 0.1, 0.25, 6), '#4c8a3c', { x: -0.22, y: 0.75, rz: Math.PI / 2 })] };
  D.skull = { collide: 0, parts: [P(S(0.16, 8, 6), '#efe9d6', { y: 0.13 }), P(B(0.05, 0.05, 0.03), '#1a1a1a', { x: 0.06, y: 0.16, z: 0.14 }), P(B(0.05, 0.05, 0.03), '#1a1a1a', { x: -0.06, y: 0.16, z: 0.14 })] };
  D.tombstone = { collide: 14, parts: [P(B(0.55, 0.7, 0.16), '#8a8a8a', { y: 0.35 }), P(C(0.275, 0.275, 0.16, 12), '#8a8a8a', { y: 0.7, rx: Math.PI / 2 }), P(B(0.7, 0.06, 0.4), '#5a5a50', { y: 0.03, z: 0.2 })] };
  const tower = [P(C(1.3, 1.45, 4, 10), '#9a9a94', { y: 2 }), P(K(1.6, 1.6, 10), '#3a5ab0', { y: 4.8 })];
  for (let i = 0; i < 8; i++) tower.push(P(B(0.35, 0.4, 0.3), '#8a8a84', { x: 1.25, y: 4.15, around: (i / 8) * Math.PI * 2 }));
  D.tower = { tall: true, collide: 55, parts: tower };
  D.banner = { collide: 0, parts: [P(C(0.04, 0.04, 2.6, 5), '#3a2a1e', { y: 1.3 }), P(B(0.04, 0.9, 0.6), '#b8302e', { y: 2.0, z: 0.32 }), P(S(0.07, 6, 4), '#ffd54a', { y: 2.65 })] };
  D.lava = { collide: 0, shadow: false, hazard: 'lava', hazardRadius: 52, parts: [P(C(1.4, 1.4, 0.04, 18), '#ff6a1a', { y: 0.02, basic: true }), P(C(0.75, 0.75, 0.05, 14), '#ffc04a', { y: 0.03, x: -0.2, basic: true }), P(C(1.55, 1.55, 0.02, 18), '#2a1a16', { y: 0.01 })] };
  // --- Ancient ruins ---
  D.pillar = { tall: true, collide: 18, parts: [P(C(0.35, 0.4, 3.2, 10), '#c8c0a8', { y: 1.6 }), P(B(0.95, 0.25, 0.95), '#b0a890', { y: 3.3 }), P(B(1.0, 0.2, 1.0), '#b0a890', { y: 0.1 }), P(B(0.06, 1.2, 0.06), '#5ff0ff', { y: 1.8, z: 0.38, basic: true })] };
  D.arch = { tall: true, collide: 20, parts: [P(B(0.6, 3.2, 0.6), '#b8b098', { x: -1.2, y: 1.6 }), P(B(0.6, 3.2, 0.6), '#b8b098', { x: 1.2, y: 1.6 }), P(B(3.1, 0.6, 0.7), '#a8a088', { y: 3.4 }), P(B(1.6, 0.06, 0.06), '#5ff0ff', { y: 3.1, z: 0.36, basic: true })] };
  D.rune_stone = { collide: 16, parts: [P(B(0.7, 1.3, 0.3), '#7a7a72', { y: 0.65, rz: 0.06 }), P(B(0.3, 0.06, 0.02), '#5ff0ff', { y: 0.9, z: 0.16, basic: true }), P(B(0.06, 0.4, 0.02), '#5ff0ff', { y: 0.6, z: 0.16, basic: true }), P(B(0.25, 0.06, 0.02), '#5ff0ff', { y: 0.35, z: 0.16, basic: true })] };
  D.obelisk = { tall: true, collide: 22, parts: [P(B(1.2, 0.3, 1.2), '#a89878', { y: 0.15 }), P(C(0.3, 0.5, 4.2, 4), '#c8b890', { y: 2.4, ry: Math.PI / 4 }), P(K(0.32, 0.6, 4), '#ffd23a', { y: 4.8, ry: Math.PI / 4, basic: true })] };
  D.void_spire = { tall: true, collide: 16, parts: [P(K(0.45, 3.4, 5), '#2a1a3a', { y: 1.7 }), P(K(0.2, 1.4, 5), '#c04aff', { x: 0.4, y: 0.7, rz: -0.3, basic: true }), P(new THREE.OctahedronGeometry(0.2), '#e0b0ff', { y: 3.5, basic: true })] };
  // --- Tech and scrap ---
  const scrap = [P(B(1.2, 0.5, 0.9), '#6a5a4a', { y: 0.25, ry: 0.4 }), P(B(0.6, 0.4, 0.6), '#8a8070', { x: 0.5, y: 0.6, ry: 1.1, rz: 0.3 }), P(C(0.15, 0.15, 1.4, 6), '#5a5a60', { x: -0.4, y: 0.5, rz: 1.1 }), P(new THREE.TorusGeometry(0.3, 0.07, 5, 10), '#3a3a3a', { x: 0.2, y: 0.25, z: 0.6, rx: 1.2 })];
  D.scrap_pile = { collide: 26, parts: scrap };
  D.wreck = { tall: true, collide: 34, parts: [P(B(1.4, 1.2, 2.4), '#5a5f6a', { y: 0.55, rz: 0.25, ry: 0.3 }), P(B(0.4, 1.6, 0.4), '#4a4f58', { x: 0.9, y: 0.9, rz: -0.5 }), P(B(0.5, 0.12, 0.06), '#ff6a1a', { y: 0.9, z: 1.22, basic: true }), P(C(0.3, 0.3, 0.8, 8), '#3a3e46', { x: -0.6, y: 1.2, rx: 1.2 })] };
  D.antenna = { tall: true, collide: 12, parts: [P(C(0.06, 0.12, 4.2, 6), '#7a7f8a', { y: 2.1 }), P(B(0.9, 0.06, 0.06), '#7a7f8a', { y: 3.4 }), P(B(0.6, 0.06, 0.06), '#7a7f8a', { y: 3.0 }), P(S(0.1, 6, 4), '#ff3a3a', { y: 4.25, basic: true }), P(C(0.5, 0.6, 0.2, 8), '#4a4f58', { y: 0.1 })] };
  D.neon_lamp = { collide: 8, parts: [P(C(0.05, 0.08, 2.4, 6), '#3a3e46', { y: 1.2 }), P(B(0.5, 0.06, 0.08), '#3a3e46', { x: 0.2, y: 2.4 }), P(B(0.4, 0.08, 0.16), '#bff8ff', { x: 0.35, y: 2.34, basic: true }), P(C(0.06, 0.06, 0.3, 6), '#5ff0ff', { y: 1.0, basic: true })] };
  D.cryo_tank = { tall: true, collide: 20, parts: [P(C(0.5, 0.55, 0.3, 12), '#5a6a7a', { y: 0.15 }), P(C(0.45, 0.45, 1.8, 12), '#8fe9ff', { y: 1.2, opacity: 0.55 }), P(C(0.5, 0.5, 0.25, 12), '#5a6a7a', { y: 2.2 }), P(C(0.2, 0.2, 1.2, 8), '#bff8ff', { y: 1.2, basic: true })] };
  D.solar_panel = { collide: 18, parts: [P(C(0.05, 0.05, 1.0, 5), '#5a5f6a', { y: 0.5 }), P(B(1.4, 0.05, 0.9), '#1a2a5a', { y: 1.05, rx: -0.5 }), P(B(1.42, 0.02, 0.04), '#5ff0ff', { y: 1.08, z: 0.2, rx: -0.5, basic: true })] };
  D.hex_crate = { collide: 16, parts: [P(B(0.8, 0.7, 0.8), '#4a505a', { y: 0.35 }), P(B(0.82, 0.05, 0.82), '#5ff0ff', { y: 0.5, basic: true }), P(B(0.6, 0.55, 0.6), '#4a505a', { x: 0.2, y: 0.97, ry: 0.6 })] };
  D.barrier = { collide: 0, parts: [P(B(1.8, 0.8, 0.3), '#5a5f6a', { y: 0.4 }), P(B(1.8, 0.08, 0.32), '#ffb040', { y: 0.65, basic: true }), P(B(0.3, 1.0, 0.36), '#3a3e46', { x: -0.9, y: 0.5 }), P(B(0.3, 1.0, 0.36), '#3a3e46', { x: 0.9, y: 0.5 })] };
  D.pod = { collide: 22, parts: [P(S(0.8, 12, 10), '#c8ccd6', { y: 0.5, sz: 1.4, rx: 0.4 }), P(S(0.4, 10, 8), '#5ff0ff', { y: 0.75, z: 0.55, opacity: 0.6 }), P(C(1.2, 1.4, 0.15, 12), '#5a5a5a', { y: 0.05 })] };
  return D;
}
