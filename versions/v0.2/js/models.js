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

const GEO_CACHE = {};
function geo(key, make) { return GEO_CACHE[key] || (GEO_CACHE[key] = make()); }
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sphere = (r, ws = 12, hs = 8) => geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const cyl = (rt, rb, h, seg = 10) => geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
const cone = (r, h, seg = 8) => geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));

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

function addHair(head, style, color) {
  if (!style || style === 'bald') return;
  const m = mat(color);
  mesh(box(0.46, 0.12, 0.44), m, 0, 0.22, -0.01, head);
  mesh(box(0.46, 0.34, 0.1), m, 0, 0.06, -0.2, head);
  if (style === 'long') mesh(box(0.46, 0.55, 0.1), m, 0, -0.22, -0.22, head);
  if (style === 'ponytail') { const t = mesh(box(0.12, 0.42, 0.12), m, 0, -0.08, -0.3, head); t.rotation.x = 0.35; }
  if (style === 'bun') mesh(sphere(0.13, 8, 6), m, 0, 0.24, -0.22, head);
  if (style === 'mohawk') mesh(box(0.08, 0.18, 0.5), m, 0, 0.34, -0.02, head);
  if (style === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const c = mesh(cone(0.08, 0.26, 5), m, -0.16 + i * 0.08, 0.36, -0.06 + (i % 2) * 0.1, head);
      c.rotation.z = (i - 2) * 0.25;
    }
  }
  if (style === 'braids') for (const s of [-1, 1]) mesh(box(0.08, 0.5, 0.08), m, s * 0.2, -0.25, -0.05, head);
}

function addHat(head, hat, color) {
  if (!hat || hat === 'none') return;
  const m = mat(color);
  switch (hat) {
    case 'headband': mesh(box(0.45, 0.07, 0.43), m, 0, 0.12, 0, head); break;
    case 'bandana': mesh(box(0.46, 0.16, 0.44), m, 0, 0.18, 0, head); mesh(box(0.08, 0.18, 0.08), m, 0, 0.05, -0.25, head); break;
    case 'hood':
      mesh(box(0.5, 0.2, 0.48), m, 0, 0.2, -0.02, head);
      mesh(box(0.5, 0.48, 0.1), m, 0, 0.0, -0.23, head);
      for (const s of [-1, 1]) mesh(box(0.06, 0.44, 0.46), m, s * 0.25, 0.0, -0.01, head);
      break;
    case 'helmet':
    case 'crownhelm':
      mesh(box(0.5, 0.28, 0.48), m, 0, 0.14, 0, head);
      for (const s of [-1, 1]) mesh(box(0.06, 0.36, 0.48), m, s * 0.25, -0.02, 0, head);
      mesh(box(0.06, 0.2, 0.06), m, 0, 0.0, 0.24, head);
      if (hat === 'crownhelm') for (let i = 0; i < 5; i++) mesh(cone(0.05, 0.16, 4), mat('#ffd54a'), -0.2 + i * 0.1, 0.36, 0.2, head);
      break;
    case 'horned':
    case 'viking':
      mesh(box(0.48, 0.2, 0.46), m, 0, 0.18, 0, head);
      for (const s of [-1, 1]) { const h = mesh(cone(0.06, 0.32, 6), mat('#f0e8d0'), s * 0.3, 0.32, 0, head); h.rotation.z = -s * 0.7; }
      break;
    case 'pirate': {
      const brim = mesh(cyl(0.38, 0.38, 0.05, 12), m, 0, 0.24, 0, head); brim.scale.z = 0.7;
      mesh(box(0.42, 0.22, 0.3), m, 0, 0.36, 0, head);
      mesh(box(0.1, 0.08, 0.02), mat('#ffffff'), 0, 0.38, 0.16, head);
      break;
    }
    case 'wizard': {
      const brim = mesh(cyl(0.4, 0.4, 0.04, 14), m, 0, 0.22, 0, head);
      brim.castShadow = true;
      const tip = mesh(cone(0.24, 0.7, 10), m, 0, 0.58, -0.04, head); tip.rotation.x = -0.15;
      break;
    }
    case 'mushroom': {
      const cap = mesh(sphere(0.48, 14, 10), m, 0, 0.26, 0, head); cap.scale.y = 0.55;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mesh(sphere(0.07, 6, 4), mat('#ffffff'), Math.cos(a) * 0.3, 0.4, Math.sin(a) * 0.3, head);
      }
      break;
    }
    case 'crown':
      mesh(cyl(0.2, 0.2, 0.1, 10), mat('#ffd54a'), 0, 0.27, 0, head);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(cone(0.04, 0.12, 4), mat('#ffd54a'), Math.cos(a) * 0.18, 0.37, Math.sin(a) * 0.18, head); }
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
    case 'staff':
      mesh(cyl(0.035, 0.035, 1.6, 6), wood, 0, 0.6, 0.05, hand);
      mesh(sphere(0.11, 10, 8), mat(o.staffGlow || '#8fe9ff', { basic: true }), 0, 1.45, 0.05, hand);
      break;
  }
}

function makeHumanoid(o) {
  const s = o.scale || 1, bulk = o.bulk || 1;
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  body.scale.setScalar(s);
  const skin = mat(o.skin), shirt = mat(o.shirt), pants = mat(o.pants);
  const bones = !!o.skeleton;

  const legs = [];
  const legW = bones ? 0.09 : 0.2 * Math.min(1.2, bulk);
  for (const side of [-1, 1]) {
    const leg = pivot(side * 0.13 * bulk, 0.8, 0, body);
    mesh(box(legW, 0.7, legW + 0.03), pants, 0, -0.35, 0, leg);
    if (!o.fur && !bones) mesh(box(legW + 0.04, 0.12, 0.3), mat(shadeHex(o.pants, -0.45)), 0, -0.74, 0.04, leg);
    legs.push(leg);
  }

  const torsoW = 0.56 * bulk, torsoD = 0.32 * Math.sqrt(bulk);
  if (bones) {
    mesh(box(0.08, 0.66, 0.08), skin, 0, 1.12, -0.04, body);
    for (let i = 0; i < 4; i++) mesh(box(0.38, 0.05, 0.2), skin, 0, 1.0 + i * 0.12, 0, body);
  } else {
    mesh(box(torsoW, 0.68, torsoD), shirt, 0, 1.14, 0, body);
    if (!o.fur) mesh(box(torsoW + 0.02, 0.08, torsoD + 0.02), mat('#3a2a1e'), 0, 0.84, 0, body);
  }
  if (o.cape) { const c = mesh(box(torsoW * 0.95, 0.95, 0.05), mat(o.cape), 0, 1.0, -torsoD / 2 - 0.05, body); c.rotation.x = 0.12; }
  if (o.tail) { const t = mesh(cyl(0.05, 0.1, 0.7, 6), skin, 0, 0.75, -torsoD / 2 - 0.25, body); t.rotation.x = -1.0; }

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = pivot(side * (torsoW / 2 + 0.1), 1.42, 0, body);
    const aw = bones ? 0.08 : 0.17 * Math.min(1.25, bulk);
    mesh(box(aw, 0.6, aw), bones || o.fur ? skin : shirt, 0, -0.28, 0, arm);
    mesh(sphere(0.1, 8, 6), skin, 0, -0.62, 0, arm);
    arms.push(arm);
  }

  const head = pivot(0, 1.72, 0, body);
  mesh(box(0.42, 0.42, 0.4), skin, 0, 0, 0, head);
  const eyeMat = o.glowEyes ? mat(o.eyes, { basic: true }) : mat(bones && !o.eyes ? '#2a2420' : (o.eyes || '#1b1b1b'));
  for (const side of [-1, 1]) mesh(box(bones ? 0.1 : 0.07, bones ? 0.1 : 0.07, 0.03), eyeMat, side * 0.1, 0.03, 0.205, head);
  if (!bones && !o.snout) mesh(box(0.06, 0.08, 0.05), mat(shadeHex(o.skin, -0.15)), 0, -0.05, 0.215, head);
  if (o.snout) {
    mesh(box(0.24, 0.18, 0.24), skin, 0, -0.08, 0.3, head);
    mesh(box(0.08, 0.06, 0.04), mat('#1b1b1b'), 0, -0.02, 0.43, head);
  }
  if (o.tusks) for (const side of [-1, 1]) mesh(cone(0.035, 0.14, 5), mat('#f5efd8'), side * 0.12, -0.12, 0.21, head);
  if (o.mask) mesh(box(0.44, 0.15, 0.05), mat('#2a2a2a'), 0, -0.1, 0.205, head);
  if (o.ears === 'goblin') for (const side of [-1, 1]) { const e = mesh(cone(0.08, 0.3, 5), skin, side * 0.3, 0.05, 0, head); e.rotation.z = side * -1.4; }
  if (o.ears === 'wolf') for (const side of [-1, 1]) mesh(cone(0.08, 0.2, 4), skin, side * 0.14, 0.3, -0.05, head);
  if (o.horns) for (const side of [-1, 1]) { const h = mesh(cone(0.05, 0.2, 5), mat('#2a1a1a'), side * 0.14, 0.28, 0, head); h.rotation.z = -side * 0.3; }
  if (o.beard && o.beard !== 'none') {
    const bm = mat(o.hairColor || '#4a2f1b');
    if (o.beard === 'stubble') mesh(box(0.43, 0.12, 0.05), mat(shadeHex(o.skin, -0.25)), 0, -0.15, 0.2, head);
    if (o.beard === 'short') mesh(box(0.42, 0.16, 0.1), bm, 0, -0.16, 0.19, head);
    if (o.beard === 'long') mesh(box(0.38, 0.34, 0.1), bm, 0, -0.26, 0.2, head);
  }
  addHair(head, o.hair, o.hairColor || '#4a2f1b');
  addHat(head, o.hat, o.hatColor || '#5a4a3a');

  const hand = pivot(0, -0.62, 0, arms[0]);
  addHeldWeapon(hand, o.weapon, o);
  if (o.shield) {
    const sh = mesh(cyl(0.3, 0.3, 0.06, 14), mat(o.shield), 0.1, -0.38, 0.06, arms[1]);
    sh.rotation.z = Math.PI / 2;
    mesh(sphere(0.06, 6, 4), mat('#c8ccd0'), 0.14, -0.38, 0.06, arms[1]);
  }

  root.userData = { kind: 'humanoid', legs, arms, head, body, armsForward: !!o.armsForward, height: 2.0 * s };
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

function makeEnemyModel(type) {
  const o = type.model;
  switch (o.kind) {
    case 'humanoid': return makeHumanoid(o);
    case 'quadruped': return makeQuadruped(o);
    case 'slime': return makeSlime(o);
    case 'crab': return makeCrab(o);
    case 'ghost': return makeGhost(o);
    case 'bat': return makeBat(o);
    case 'dragon': return makeDragon(o);
  }
  return makeSlime({ color: '#ff00ff' });
}

// ---------- Player ----------

const BODY_BULK = { slim: 0.85, normal: 1, strong: 1.22 };

function makeHeroModel(av) {
  return makeHumanoid({
    skin: av.skin, shirt: av.outfit, pants: av.pants, hair: av.hair, hairColor: av.hairColor,
    eyes: av.eyes, hat: av.headgear, hatColor: av.headgearColor || shadeHex(av.outfit, -0.3),
    beard: av.beard, cape: av.cape && av.cape !== 'none' ? av.cape : null,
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
  if (w.glow) mesh(sphere(0.09, 8, 6), mat(w.glow, { basic: true, opacity: 0.45 }), 0, 0, -0.15, g);
  return g;
}

// ---------- Shops ----------

function makeShop(owned, flagColor) {
  const g = new THREE.Group();
  const tint = c => (owned ? c : '#7a7a7a');
  mesh(box(2.4, 1.5, 1.8), mat(tint('#8b5a2b')), 0, 0.75, -0.2, g).receiveShadow = true;
  const roof = mesh(cone(1.9, 1.0, 4), mat(tint('#b8402e')), 0, 2.0, -0.2, g);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.8;
  for (let i = 0; i < 6; i++) {
    const a = mesh(box(0.42, 0.05, 0.7), mat(i % 2 ? '#f1e6c8' : tint('#d8553f')), -1.05 + i * 0.42, 1.45, 0.95, g);
    a.rotation.x = 0.35;
  }
  mesh(box(2.2, 0.8, 0.4), mat(tint('#6b4a2a')), 0, 0.4, 0.9, g);
  mesh(sphere(0.15, 8, 6), mat(owned ? '#ffd27a' : '#555555', { basic: owned }), 1.0, 1.1, 1.0, g);
  mesh(cyl(0.05, 0.05, 3.4, 6), mat('#3a2a1e'), 1.5, 1.7, 0.7, g);
  if (owned) mesh(box(0.04, 0.5, 0.8), mat(flagColor), 1.5, 3.1, 1.1, g);
  else mesh(box(0.5, 0.5, 0.15), mat('#c8a040'), 0, 1.0, 1.15, g);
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
  D.pond = { collide: 0, shadow: false, hazard: 'water', hazardRadius: 58, parts: [P(C(1.6, 1.6, 0.03, 20), '#3a7ab0', { y: 0.02, opacity: 0.85 }), P(C(1.75, 1.75, 0.02, 20), '#5a5a40', { y: 0.01 })] };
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
  return D;
}
