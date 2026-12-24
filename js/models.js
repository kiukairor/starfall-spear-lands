// 3D model builders made from Three.js primitives (no asset files).
// Models face +Z; their right-hand side is -X. 1 metre = PX world units.

const PX = 40;
const SPEAR_SIDE = 10; // px: the spear runs alongside the right hand

// ---------- Caches ----------

const MAT_CACHE = {};
// Colours are managed properly (sRGB in, linear lighting, sRGB out), so materials light like real ones.
THREE.ColorManagement.legacyMode = false;
const EMISSIVE_BOOST = 1.7; // unlit "basic" parts are lights: a bit brighter than white so they glow after tone mapping

// Surface detail drawn on a canvas: near-white images that add texture to a material's own colour.
const SURFACE_TEX = {};
function surfaceTexture(kind) {
  if (SURFACE_TEX[kind]) return SURFACE_TEX[kind];
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  let seed = kind.length * 977 + 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  c.fillStyle = '#e8e8e8';
  c.fillRect(0, 0, S, S);
  const wrap = draw => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) draw(ox, oy); };
  const spots = (n, r0, r1, lo, hi, a) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * S, y = rnd() * S, r = r0 + rnd() * (r1 - r0), v = Math.round(lo + rnd() * (hi - lo));
      c.fillStyle = `rgba(${v},${v},${v},${a})`;
      wrap((ox, oy) => { c.beginPath(); c.arc(x + ox, y + oy, r, 0, Math.PI * 2); c.fill(); });
    }
  };
  if (kind === 'stone') {
    // Blotchy, grainy stone with lichen patches and a few fine cracks.
    spots(120, 8, 34, 140, 255, 0.2);
    spots(60, 4, 14, 120, 170, 0.22);
    spots(2600, 0.4, 1.3, 80, 255, 0.4);
    c.strokeStyle = 'rgba(70,65,60,0.3)';
    for (let i = 0; i < 5; i++) {
      let x = rnd() * S, y = rnd() * S;
      c.lineWidth = 0.5 + rnd() * 0.7;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 22; y += (rnd() - 0.5) * 22; c.lineTo(x, y); }
      c.stroke();
    }
  } else if (kind === 'bark') {
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S, w = 1 + rnd() * 4, v = 60 + rnd() * 120;
      c.fillStyle = `rgba(${v},${v},${v},0.45)`;
      c.beginPath(); c.moveTo(x, 0);
      for (let y = 0; y <= S; y += 16) c.lineTo(x + Math.sin(y * 0.05 + i) * 3, y);
      c.lineTo(x + w, S); c.lineTo(x + w, 0); c.fill();
    }
    spots(500, 0.6, 1.8, 60, 200, 0.4);
  } else if (kind === 'leaf') {
    // Small overlapping leaves: light tops, dark gaps.
    c.fillStyle = '#c4c4c4'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 1800; i++) {
      const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, l = 2.5 + rnd() * 4, v = 185 + rnd() * 70;
      c.fillStyle = `rgba(${v},${v},${v},0.8)`;
      wrap((ox, oy) => { c.beginPath(); c.ellipse(x + ox, y + oy, l, l * 0.45, a, 0, Math.PI * 2); c.fill(); });
    }
  } else if (kind === 'metal') {
    spots(40, 10, 30, 200, 255, 0.12);
    c.strokeStyle = 'rgba(70,75,80,0.5)'; c.lineWidth = 1.5;
    for (const p of [0, 128]) { c.beginPath(); c.moveTo(p, 0); c.lineTo(p, S); c.moveTo(0, p); c.lineTo(S, p); c.stroke(); }
    c.fillStyle = 'rgba(60,60,60,0.6)';
    for (const [x, y] of [[8, 8], [120, 8], [136, 8], [248, 8], [8, 120], [120, 120], [136, 136], [248, 248]]) { c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.6;
    for (let i = 0; i < 60; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = 4 + rnd() * 18; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  } else if (kind === 'cloth') {
    for (let y = 0; y < S; y += 2) { c.fillStyle = `rgba(150,150,150,${0.12 + rnd() * 0.06})`; c.fillRect(0, y, S, 1); }
    for (let x = 0; x < S; x += 2) { c.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.05})`; c.fillRect(x, 0, 1, S); }
    spots(60, 6, 22, 170, 255, 0.1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (kind === 'cloth') tex.repeat.set(3, 3);
  SURFACE_TEX[kind] = tex;
  return tex;
}

// Physically based materials. opts: basic (unlit, glowing), metal, rough (0..1), opacity,
// vc (use vertex colours, e.g. baked shading), side, tex (surface detail: stone, bark, leaf, metal, cloth).
function mat(color, opts = {}) {
  const kind = opts.basic ? 'b' : opts.metal ? 'm' : 's';
  const key = `${color}|${kind}|${opts.opacity ?? 1}|${opts.rough ?? ''}|${opts.vc ? 1 : 0}|${opts.side || 0}|${opts.tex || ''}`;
  if (!MAT_CACHE[key]) {
    const params = { color };
    if (opts.tex && !opts.basic) {
      params.map = surfaceTexture(opts.tex);
      const nm = typeof surfaceNormal === 'function' && surfaceNormal(opts.tex); // photo relief (js/scenery.js)
      if (nm) { params.normalMap = nm; params.normalScale = new THREE.Vector2(0.8, 0.8); }
    }
    if (opts.opacity !== undefined) { params.transparent = true; params.opacity = opts.opacity; params.depthWrite = false; }
    if (opts.vc) params.vertexColors = true;
    if (opts.side) params.side = opts.side;
    let m;
    if (opts.basic) {
      m = new THREE.MeshBasicMaterial(params);
      m.color.multiplyScalar(EMISSIVE_BOOST);
    } else if (opts.metal) {
      m = new THREE.MeshStandardMaterial(Object.assign(params, { metalness: 0.85, roughness: opts.rough ?? 0.32 }));
    } else {
      m = new THREE.MeshStandardMaterial(Object.assign(params, { metalness: 0, roughness: opts.rough ?? 0.85 }));
    }
    if (opts.tex) m.userData.tex = opts.tex;
    MAT_CACHE[key] = m;
  }
  return MAT_CACHE[key];
}
const metalMat = (color, rough) => mat(color, { metal: true, rough, tex: 'metal' });

// ---------- Organic shapes ----------
// Smooth value noise, used to sculpt rocks, foliage and weathered stone so nothing looks like a plain box or ball.
function hash3(x, y, z) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
const fbm3 = (x, y, z) => noise3(x, y, z) * 0.65 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.35;

// Smooth normals for geometry whose triangles don't share vertices (accumulated by position).
function smoothNormals(g) {
  const pos = g.attributes.position, acc = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const keyOf = i => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
  const idx = g.index;
  const tri = idx ? idx.count / 3 : pos.count / 3;
  for (let t = 0; t < tri; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    n.subVectors(c, b).cross(a.clone().sub(b));
    for (const i of [i0, i1, i2]) {
      const k = keyOf(i);
      const v = acc.get(k) || acc.set(k, new THREE.Vector3()).get(k);
      v.add(n);
    }
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = acc.get(keyOf(i)).clone().normalize();
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

// Push every vertex in or out along its direction from the centre by noise (amount = fraction of size).
function sculpt(g, amount, freq = 2.2, seed = 0) {
  const pos = g.attributes.position;
  g.computeBoundingSphere();
  const c = g.boundingSphere.center, R0 = g.boundingSphere.radius || 1;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().sub(c);
    const len = d.length() || 1;
    const k = 1 + amount * fbm3(v.x * freq / R0 + seed, v.y * freq / R0 + seed * 1.7, v.z * freq / R0 - seed);
    v.copy(c).addScaledVector(d, k);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  // Indexed shapes (boxes, cylinders) keep their crisp edges; icospheres get smooth shading.
  if (g.index) { g.computeVertexNormals(); return g; }
  return smoothNormals(g);
}

// A rounded, irregular blob (rocks, foliage clusters, bushes).
const lumpy = (r, amount = 0.22, seed = 1, detail = 2) => sculpt(new THREE.IcosahedronGeometry(r, detail), amount, 1.8, seed);
// Stone shapes with chipped, uneven surfaces: a box or cylinder with extra vertices, gently sculpted.
const stoneBox = (w, h, d, amount = 0.035, seed = 2) => sculpt(new THREE.BoxGeometry(w, h, d, 4, Math.max(2, Math.round(h * 4)), 4), amount, 3, seed);
const stoneCyl = (rt, rb, h, seg = 16, amount = 0.03, seed = 3) => sculpt(new THREE.CylinderGeometry(rt, rb, h, seg, Math.max(2, Math.round(h * 3))), amount, 3, seed);
// A cone with ragged edges (pine needles, mountains).
const raggedCone = (r, h, amount = 0.15, seed = 4) => sculpt(new THREE.ConeGeometry(r, h, 14, 5), amount, 2.6, seed);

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
  for (const [at, a] of [[0, 1], [0.08, 0.72], [0.18, 0.4], [0.32, 0.19], [0.5, 0.075], [0.72, 0.02], [1, 0]]) grad.addColorStop(at, `rgba(255,255,255,${a})`); // falls off like light does, without an edge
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
  const m = mat(color, { tex: 'bark', rough: 0.55 }); // the bark streaks read as strands of hair
  if (style !== 'mohawk') {
    const base = mesh(dome(HEAD_R + 0.014, 0.52, 28), m, 0, 0.012, -0.012, head);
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
  const metal = metalMat('#c8ccd0'), wood = mat('#6b4a2a');
  switch (kind) {
    case 'dagger': mesh(box(0.04, 0.04, 0.32), metal, 0, 0, 0.16, hand); break;
    case 'sword':
      if (o.scrap) { mesh(scrapShape(o.scrap), scrapMetal(), 0, 0, 0, hand).name = 'scrap'; break; } // raiders: js/raiders.js
      if (o.great) { // Voss's greatsword
        mesh(geo('greatsword', () => bladeBar([[0, 0.05], [0.25, 0.042], [0.95, 0.05], [1.2, 0.002]], 0.012)), metalMat('#d8dce4', 0.2), 0, 0, 0.1, hand); mesh(box(0.012, 0.016, 0.9), neon('#ff4a3a'), 0.008, 0, 0.6, hand); mesh(box(0.05, 0.34, 0.05), metalMat('#b8862e', 0.3), 0, 0, 0.09, hand);
        const gr = mesh(cyl(0.018, 0.018, 0.3, 8), mat('#3a1a1a'), 0, 0, -0.05, hand); gr.rotation.x = Math.PI / 2; mesh(sphere(0.035, 10, 8), metalMat('#b8862e', 0.3), 0, 0, -0.21, hand);
        break;
      }
      mesh(box(0.06, 0.03, 0.7), metal, 0, 0, 0.42, hand);
      mesh(box(0.24, 0.05, 0.05), mat('#8a6a2a'), 0, 0, 0.06, hand);
      break;
    case 'axe':
      mesh(box(0.05, 0.05, 0.85), wood, 0, 0, 0.35, hand);
      mesh(axeHead(), metal, 0, 0, 0.7, hand).rotation.x = -Math.PI / 2;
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
    case 'pipe': { const c = mesh(cyl(0.04, 0.04, 0.8, 6), metalMat('#8a8a8a'), 0, 0, 0.35, hand); c.rotation.x = Math.PI / 2; break; }
    case 'gun':
      mesh(box(0.1, 0.14, 0.55), metalMat('#2a2a30'), 0, 0.02, 0.2, hand);
      mesh(box(0.05, 0.05, 0.12), neon(o.accent || '#ff3a6a'), 0, 0.02, 0.5, hand);
      break;
    case 'hammer':
      mesh(box(0.05, 0.05, 0.9), metalMat('#3a3a40'), 0, 0, 0.38, hand);
      mesh(box(0.3, 0.26, 0.26), metalMat('#5a5a66'), 0, 0, 0.8, hand);
      break;
    case 'staff':
      mesh(cyl(0.035, 0.035, 1.6, 6), wood, 0, 0.6, 0.05, hand);
      if (o.staffLamp && typeof makeLantern === 'function') { const l = makeLantern(); l.scale.setScalar(1.5); l.position.set(0.1, 1.12, 0.05); mesh(cyl(0.012, 0.012, 0.16, 6), metalMat('#2c2824'), 0.06, 1.41, 0.05, hand).rotation.z = Math.PI / 2; hand.add(l); break; } // a keeper of lanterns carries a lantern
      mesh(sphere(0.11, 10, 8), mat(o.staffGlow || '#8fe9ff', { basic: true }), 0, 1.45, 0.05, hand);
      glow(o.staffGlow || '#8fe9ff', 0.7, 0, 1.45, 0.05, hand);
      break;
  }
}

// ---------- Body parts with natural shapes ----------

// A limb: rounded at both ends, tapering from rTop to rBottom, with a muscle bulge
// (bulge = extra radius fraction, at = where along the limb from the top, 0..1). Centred on its middle.
function limbGeo(rTop, rBottom, len, bulge = 0.08, at = 0.35, seg = 16) {
  return geo(`limb${rTop},${rBottom},${len},${bulge},${at},${seg}`, () => {
    const pts = [];
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0005, rBottom * Math.cos(a)), -len / 2 + rBottom * Math.sin(a))); }
    for (let i = 1; i < 10; i++) {
      const t = i / 10; // 0 = bottom, 1 = top
      const fromTop = 1 - t;
      const r = (rBottom + (rTop - rBottom) * t) * (1 + bulge * Math.exp(-((fromTop - at) ** 2) / 0.04));
      pts.push(new THREE.Vector2(r, -len / 2 + t * len));
    }
    for (let i = 0; i <= 5; i++) { const a = (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0005, rTop * Math.cos(a)), len / 2 + rTop * Math.sin(a))); }
    return new THREE.LatheGeometry(pts, seg);
  });
}

// A smooth body from a side profile [[radius, y], ...] turned around the Y axis.
const latheGeo = (key, profile, seg = 24) => geo(key, () => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg));

// Torso profile (radius, height) for a body of the given bulk: hips, waist, chest, shoulders, neck.
function torsoGeo(bulk, part) {
  const b = Math.min(1.45, bulk);
  if (part === 'hips') return latheGeo(`hips${b}`, [[0, 0.86], [0.09 * b, 0.87], [0.14 * b, 0.92], [0.158 * b, 0.99], [0.152 * b, 1.05], [0.142 * b, 1.09]]);
  return latheGeo(`chest${b}`, [[0.142 * b, 1.04], [0.13 * b, 1.12], [0.136 * b, 1.2], [0.158 * b, 1.3], [0.174 * b, 1.4], [0.176 * b, 1.47],
    [0.162 * b, 1.53], [0.12 * b, 1.575], [0.06, 1.6], [0.045, 1.62]]);
}

// A hand: palm, four fingers held together, and a thumb. It hangs down from the wrist (-Y).
function addHand(hand, m, size) {
  const palm = mesh(sphere(0.042 * size, 12, 10), m, 0, -0.035 * size, 0, hand);
  palm.scale.set(0.95, 1.15, 0.5);
  const fingers = mesh(capsule(0.03 * size, 0.04 * size, 10), m, 0, -0.085 * size, 0.004, hand);
  fingers.scale.set(1.25, 1, 0.55);
  fingers.rotation.x = 0.25;
  const thumb = mesh(capsule(0.012 * size, 0.035 * size, 8), m, 0.032 * size, -0.045 * size, 0.018, hand);
  thumb.rotation.z = 0.6;
}

// A boot: a shaft around the ankle, the foot pointing forward (+Z) and a darker sole.
function addBoot(knee, m, sole, size) {
  mesh(cyl(0.048 * size, 0.052 * size, 0.12, 14), m, 0, -0.36, 0.0, knee);
  const foot = mesh(sphere(0.06 * size, 14, 10), m, 0, -0.42, 0.05, knee);
  foot.scale.set(0.85, 0.62, 1.75);
  const s = mesh(box(0.1 * size, 0.025, 0.25 * size), sole, 0, -0.455, 0.05, knee);
  s.castShadow = true;
}

// Eyes with whites, a coloured iris, a pupil and an upper eyelid; eyebrows in the hair colour.
function addFace(head, o, skinMat) {
  const white = mat('#f2eee8', { rough: 0.3 });
  const iris = mat(o.eyes || '#3a2a1a', { rough: 0.25 });
  const pupil = mat('#0a0a0a', { rough: 0.2 });
  const lid = mat(shadeHex(o.skin, -0.06), { rough: 0.55 });
  const brow = mat(shadeHex(o.hairColor || '#2a1a10', -0.15));
  for (const side of [-1, 1]) {
    const ex = side * 0.042, ey = 0.016, ez = 0.104;
    mesh(sphere(0.018, 16, 12), white, ex, ey, ez, head).scale.set(1.3, 0.72, 0.5);
    mesh(sphere(0.0095, 14, 10), iris, ex, ey, ez + 0.0065, head).scale.set(1, 1, 0.4);
    mesh(sphere(0.0048, 10, 8), pupil, ex, ey, ez + 0.0095, head).scale.set(1, 1, 0.35);
    const l = mesh(capsule(0.006, 0.03, 8), lid, ex, ey + 0.012, ez + 0.002, head); // upper eyelid crease
    l.rotation.z = Math.PI / 2; l.scale.set(1, 1, 0.55);
    const b = mesh(capsule(0.005, 0.03, 6), brow, ex + side * 0.003, ey + 0.03, ez + 0.006, head);
    b.rotation.z = Math.PI / 2 + side * 0.12;
  }
  // Nose: bridge and tip with nostrils.
  const bridge = mesh(box(0.014, 0.046, 0.018), skinMat, 0, -0.008, 0.12, head);
  bridge.rotation.x = -0.28;
  mesh(sphere(0.014, 12, 10), skinMat, 0, -0.03, 0.13, head).scale.set(1.1, 0.85, 0.9);
  for (const side of [-1, 1]) mesh(sphere(0.008, 8, 6), skinMat, side * 0.012, -0.034, 0.124, head);
  // Lips.
  const lipMat = mat(shadeHex(o.skin, -0.22), { rough: 0.45 });
  const upper = mesh(capsule(0.0075, 0.026, 8), lipMat, 0, -0.06, 0.122, head);
  upper.rotation.z = Math.PI / 2; upper.scale.set(1, 1, 0.7);
  const lower = mesh(capsule(0.0085, 0.022, 8), lipMat, 0, -0.072, 0.119, head);
  lower.rotation.z = Math.PI / 2; lower.scale.set(1, 1, 0.75);
  // Ears with a darker inside.
  for (const side of [-1, 1]) {
    const e = mesh(sphere(0.03, 12, 10), skinMat, side * 0.118, 0.0, -0.005, head);
    e.scale.set(0.38, 1, 0.7);
    mesh(sphere(0.016, 8, 6), lid, side * 0.124, 0.0, 0.0, head).scale.set(0.3, 0.9, 0.6);
  }
}

// A jointed body: hips -> knees -> feet, shoulders -> elbows -> hands, neck and head.
// Options: scale, bulk, skin, shirt, pants, skeleton, robot, golem (rock body + glowing core), fur,
// cape, tail, eyes / glowEyes, snout, tusks, mask, ears, horns, beard, hair, hat, weapon, shield,
// accent (neon trim), armor (shoulder and chest plates), armsForward.
function makeHumanoid(o) {
  const figure = typeof humanFigure === 'function' ? humanFigure(o) : null;
  if (figure) return makeRealHuman(o, figure); // realistic body (js/humans.js)
  const root = makeClassicHuman(o); return neverHuman(o) ? root : bodyLater(root, () => makeHumanoid(o), true);
}
function makeClassicHuman(o) {
  const s = o.scale || 1, bulk = o.bulk || 1;
  const root = new THREE.Group();
  const body = pivot(0, 0, 0, root);
  body.scale.setScalar(s);
  // Skin is a little glossy, cloth is matte, robots are painted metal.
  const skin = o.robot ? metalMat(o.skin, 0.4) : mat(o.skin, { rough: 0.55 });
  const shirt = o.robot ? metalMat(o.shirt, 0.4) : mat(o.shirt, { rough: 0.9, tex: 'cloth' });
  const pants = o.robot ? metalMat(o.pants, 0.45) : mat(o.pants, { rough: 0.92, tex: 'cloth' });
  const bones = !!o.skeleton, metal = !!o.robot, stone = !!o.golem;
  const human = !bones && !metal && !stone && !o.fur;
  const accent = o.accent ? neon(o.accent) : null;
  const joint = metal ? metalMat('#3a3a40', 0.35) : null;
  const rock = r => geo(`rock${r}`, () => lumpy(r, 0.25, r * 10, 1));
  const lb = Math.min(1.35, bulk);
  const boot = mat(o.fur || bones || stone ? o.skin : shadeHex(o.pants, -0.55), { rough: 0.6 });
  const sole = mat('#1a1614', { rough: 0.9 });
  const leather = mat(metal ? '#3a3a40' : '#3a2a1e', { rough: 0.6 });

  // Legs: thigh + shin with a knee joint, and a foot.
  const legs = [], knees = [];
  const hipX = 0.092 * Math.min(1.4, bulk);
  for (const side of [-1, 1]) {
    const leg = pivot(side * hipX, 0.94, 0, body);
    const knee = pivot(0, -0.44, 0, leg);
    if (stone) {
      mesh(rock(0.13), pants, 0, -0.22, 0, leg).scale.set(0.9, 1.6, 0.9);
      mesh(rock(0.11), pants, 0, -0.2, 0, knee).scale.set(0.9, 1.7, 0.9);
    } else if (bones) {
      mesh(limbGeo(0.024, 0.02, 0.38, 0, 0.3, 8), skin, 0, -0.22, 0, leg);
      mesh(limbGeo(0.02, 0.018, 0.34, 0, 0.3, 8), skin, 0, -0.2, 0, knee);
    } else {
      mesh(limbGeo(0.082 * lb, 0.058 * lb, 0.34, 0.05, 0.3), pants, 0, -0.21, 0, leg);
      mesh(limbGeo(0.058 * lb, 0.042 * lb, 0.3, 0.12, 0.25), o.fur ? skin : pants, 0, -0.19, 0, knee);
    }
    if (joint) mesh(sphere(0.06, 12, 8), joint, 0, 0, 0, knee);
    if (accent && !bones) mesh(ring(0.06 * lb, 0.008), accent, 0, -0.08, 0, knee).rotation.x = Math.PI / 2;
    if (human || metal) addBoot(knee, boot, sole, lb);
    else { const foot = mesh(capsule(0.045 * lb, 0.14, 10), boot, 0, -0.43, 0.045, knee); foot.rotation.x = Math.PI / 2; foot.scale.set(1.05, 1, 0.75); }
    legs.push(leg); knees.push(knee);
  }

  // Pelvis, waist and chest: a smooth torso, wider at the shoulders and narrower at the waist.
  const chestW = 0.176 * Math.min(1.45, bulk);
  const depth = 0.66 * Math.sqrt(Math.min(1.5, bulk)) / Math.min(1.2, Math.sqrt(bulk));
  let chest = null;
  if (bones) {
    mesh(cyl(0.02, 0.02, 0.55, 6), skin, 0, 1.25, -0.03, body);
    mesh(sphere(0.09, 10, 8), skin, 0, 0.98, 0, body).scale.set(1.3, 0.6, 0.8);
    for (let i = 0; i < 4; i++) { const r = mesh(ring(0.1 - i * 0.008, 0.012), skin, 0, 1.18 + i * 0.08, 0, body); r.rotation.x = Math.PI / 2; r.scale.set(1.2, 0.8, 1); }
  } else if (stone) {
    mesh(rock(0.3), shirt, 0, 1.28, 0, body).scale.set(1.25 * bulk, 1.1, 0.85);
    mesh(rock(0.2), pants, 0, 0.98, 0, body).scale.set(1.2 * bulk, 0.8, 0.9);
  } else {
    mesh(torsoGeo(bulk, 'hips'), pants, 0, 0, 0, body).scale.z = depth;
    chest = mesh(torsoGeo(bulk, 'chest'), shirt, 0, 0, 0, body);
    chest.scale.z = depth;
    if (!o.fur) {
      // Belt with a buckle, and a collar.
      const belt = mesh(geo(`belt${chestW}`, () => new THREE.TorusGeometry(0.146 * Math.min(1.45, bulk), 0.018, 8, 28)), leather, 0, 1.06, 0, body);
      belt.rotation.x = Math.PI / 2; belt.scale.y = depth;
      mesh(box(0.05, 0.035, 0.012), metalMat('#c8b070', 0.3), 0, 1.06, 0.146 * Math.min(1.45, bulk) * depth + 0.012, body);
      if (human) {
        const collar = mesh(geo('collar', () => new THREE.TorusGeometry(0.062, 0.016, 8, 20)), shirt, 0, 1.585, 0.005, body);
        collar.rotation.x = Math.PI / 2 + 0.15;
      }
    }
  }
  const front = chestW * depth + 0.006;
  if (accent && !bones) {
    // A glowing V on the chest and a neon belt line.
    for (const side of [-1, 1]) { const v = mesh(box(0.016, 0.24, 0.01), accent, side * 0.058, 1.36, front - 0.008, body); v.rotation.z = side * 0.45; v.rotation.x = -0.12; }
    mesh(ring(0.15 * Math.min(1.45, bulk), 0.007), accent, 0, 1.08, 0, body).rotation.x = Math.PI / 2;
  }
  if (o.armor) {
    const am = metalMat(o.armor, 0.38);
    const plate = mesh(sphere(0.15, 18, 12), am, 0, 1.35, front - 0.07, body);
    plate.scale.set(1.15 * bulk, 1.2, 0.48);
    for (const side of [-1, 1]) { const pad = mesh(dome(0.09 * Math.sqrt(bulk), 0.42, 20), am, side * (chestW + 0.03), 1.49, 0, body); pad.scale.set(1.15, 0.6, 1.2); pad.rotation.z = -side * 0.35; }
  }
  if (metal) mesh(box(0.14, 0.05, 0.012), neon(o.eyes || '#ff4a2a'), 0, 1.36, front, body);
  if (stone || o.core) {
    mesh(new THREE.OctahedronGeometry(0.09 * Math.sqrt(bulk)), neon(o.core || '#ffb040'), 0, 1.3, front + (stone ? 0.1 : 0), body);
    glow(o.core || '#ffb040', 0.8, 0, 1.3, front + 0.15, body, 0.7);
  }
  if (o.cape) {
    // A cape that hangs from the shoulders and flares out a little.
    const cg = geo(`cape${chestW}`, () => { const g = new THREE.PlaneGeometry(chestW * 2.1, 0.98, 6, 8); const ps = g.attributes.position;
      for (let i = 0; i < ps.count; i++) { const t = (0.49 - ps.getY(i)) / 0.98; ps.setX(i, ps.getX(i) * (1 + t * 0.35)); ps.setZ(i, -t * 0.12 - Math.cos(ps.getX(i) * 14) * 0.012); }
      g.computeVertexNormals(); return g; });
    mesh(cg, mat(o.cape, { side: THREE.DoubleSide, rough: 0.85, tex: 'cloth' }), 0, 1.06, -chestW * depth - 0.03, body);
  }
  if (o.tail) { const t = mesh(limbGeo(0.045, 0.02, 0.5, 0, 0.3, 10), skin, 0, 0.88, -0.24, body); t.rotation.x = -1.1; }

  // Arms: upper arm + forearm with an elbow, and a hand. The hand pivot holds weapons.
  const arms = [], elbows = [], hands = [];
  for (const side of [-1, 1]) {
    const arm = pivot(side * (chestW + (stone ? 0.12 : 0.045)), 1.52, 0, body);
    const sleeve = bones || o.fur ? skin : shirt;
    if (stone) {
      mesh(sphere(0.08, 10, 8), pants, 0, 0, 0, arm);
      mesh(rock(0.1), shirt, 0, -0.15, 0, arm).scale.set(1, 1.6, 1);
    } else if (bones) {
      mesh(sphere(0.03, 8, 6), skin, 0, 0, 0, arm);
      mesh(limbGeo(0.02, 0.018, 0.24, 0, 0.3, 8), skin, 0, -0.15, 0, arm);
    } else {
      mesh(sphere(0.052 * lb, 16, 12), sleeve, -Math.sign(side) * 0.008, -0.02, 0, arm).scale.set(1, 1.1, 1.05); // deltoid
      mesh(limbGeo(0.049 * lb, 0.041 * lb, 0.22, 0.1, 0.4), sleeve, 0, -0.15, 0, arm);
    }
    const elbow = pivot(0, -0.3, 0, arm);
    elbow.rotation.x = -0.18;
    if (stone) mesh(rock(0.09), shirt, 0, -0.13, 0, elbow).scale.set(1, 1.6, 1);
    else if (bones) mesh(limbGeo(0.018, 0.016, 0.22, 0, 0.3, 8), skin, 0, -0.13, 0, elbow);
    else {
      // Forearm: sleeve rolled to mid-forearm, bare skin below (robots: all metal).
      // People wear long sleeves; creatures and robots show their arms.
      mesh(limbGeo(0.043 * lb, 0.033 * lb, 0.2, 0.12, 0.25), human ? sleeve : skin, 0, -0.13, 0, elbow);
      if (human) mesh(limbGeo(0.03 * lb, 0.028 * lb, 0.04, 0, 0.5, 12), skin, 0, -0.255, 0, elbow); // wrist
    }
    if (joint) mesh(sphere(0.05, 10, 8), joint, 0, 0, 0, elbow);
    if (accent && !bones) mesh(ring(0.044 * lb, 0.007), accent, 0, -0.2, 0, elbow).rotation.x = Math.PI / 2;
    const hand = pivot(0, -0.3, 0, elbow);
    if (human || metal) addHand(hand, metal ? joint : o.armor ? mat(shadeHex(o.armor, -0.4), { rough: 0.6 }) : skin, lb);
    else mesh(sphere(stone ? 0.08 : 0.042 * lb, 10, 8), skin, 0, -0.02, 0, hand).scale.set(0.9, 1.15, 0.8);
    arms.push(arm); elbows.push(elbow); hands.push(hand);
  }

  // Neck and head
  if (!stone) mesh(limbGeo(0.046 * lb, 0.05 * lb, 0.1, 0, 0.5, 14), skin, 0, 1.63, 0, body);
  const head = pivot(0, 1.74, 0, body);
  if (stone) {
    mesh(rock(0.13), skin, 0, -0.02, 0.02, head);
  } else if (metal) {
    mesh(box(0.22, 0.24, 0.24), metalMat(shadeHex(o.skin, -0.15), 0.35), 0, 0, 0, head);
  } else {
    // Skull, cheeks and a jaw that narrows to the chin.
    mesh(sphere(HEAD_R, 28, 20), skin, 0, 0.005, -0.005, head).scale.set(0.88, 1.06, 0.98);
    if (!bones && !o.snout) {
      const jaw = mesh(sphere(0.085, 20, 14), skin, 0, -0.06, 0.035, head);
      jaw.scale.set(1.0, 0.92, 0.95);
      mesh(sphere(0.032, 12, 10), skin, 0, -0.105, 0.08, head).scale.set(1.2, 0.9, 0.9); // chin
    }
  }
  const eyeMat = o.glowEyes ? mat(o.eyes, { basic: true }) : mat(bones && !o.eyes ? '#2a2420' : (o.eyes || '#1b1b1b'));
  if (metal) {
    mesh(box(0.18, 0.04, 0.012), eyeMat, 0, 0.02, 0.122, head);
    mesh(cyl(0.008, 0.008, 0.14, 4), joint, 0.07, 0.18, 0, head);
    mesh(sphere(0.02, 5, 4), neon(o.eyes || '#ff4a2a'), 0.07, 0.26, 0, head);
  } else if (human && !o.glowEyes && !o.snout && !o.mask) {
    addFace(head, o, skin);
  } else {
    const er = bones ? 0.032 : 0.017;
    for (const side of [-1, 1]) {
      if (!bones && !stone && !o.glowEyes) mesh(sphere(0.026, 10, 8), mat('#f4f0ea'), side * 0.045, 0.02, 0.1, head).scale.set(1, 0.7, 0.5);
      mesh(sphere(er, 10, 8), eyeMat, side * 0.045, 0.02, stone ? 0.12 : 0.112, head);
    }
    if (!bones && !o.snout && !stone) {
      mesh(cone(0.022, 0.06, 8), mat(shadeHex(o.skin, -0.08)), 0, -0.02, 0.135, head).rotation.x = Math.PI / 2;
      mesh(box(0.05, 0.008, 0.01), mat(shadeHex(o.skin, -0.35)), 0, -0.07, 0.11, head);
      for (const side of [-1, 1]) mesh(sphere(0.025, 8, 6), skin, side * 0.118, 0.0, 0, head).scale.set(0.5, 1, 0.8);
    }
  }
  if (o.snout) {
    mesh(capsule(0.05, 0.08, 12), skin, 0, -0.04, 0.13, head).rotation.x = Math.PI / 2;
    mesh(sphere(0.025, 8, 6), mat('#1b1b1b'), 0, -0.02, 0.22, head);
  }
  if (o.tusks) for (const side of [-1, 1]) mesh(cone(0.018, 0.08, 6), mat('#f5efd8'), side * 0.05, -0.06, 0.12, head);
  if (o.mask) { const mk = mesh(dome(HEAD_R + 0.01, 0.3, 20), mat('#2a2a2a'), 0, -0.03, 0.02, head); mk.rotation.x = 2.0; }
  if (o.ears === 'goblin') for (const side of [-1, 1]) { const e = mesh(cone(0.04, 0.16, 6), skin, side * 0.15, 0.03, 0, head); e.rotation.z = side * -1.3; }
  if (o.ears === 'wolf') for (const side of [-1, 1]) mesh(cone(0.04, 0.1, 5), skin, side * 0.07, 0.14, -0.02, head);
  if (o.horns) for (const side of [-1, 1]) { const h = mesh(cone(0.025, 0.12, 6), mat('#2a1a1a'), side * 0.07, 0.14, 0, head); h.rotation.z = -side * 0.35; }
  if (o.beard && o.beard !== 'none') {
    const bm = mat(o.hairColor || '#4a2f1b', { tex: 'bark', rough: 0.7 });
    if (o.beard === 'stubble') { const b = mesh(sphere(0.088, 16, 12), mat(shadeHex(o.skin, -0.25), { rough: 0.8 }), 0, -0.062, 0.034, head); b.scale.set(1.02, 0.94, 0.97); }
    if (o.beard === 'short') { const b = mesh(lumpyCached('beardS', 0.09, 0.1), bm, 0, -0.075, 0.04, head); b.scale.set(1.0, 0.95, 0.95); }
    if (o.beard === 'long') { const b = mesh(cone(0.08, 0.24, 14), bm, 0, -0.16, 0.07, head); b.rotation.x = Math.PI; mesh(lumpyCached('beardS', 0.09, 0.1), bm, 0, -0.075, 0.04, head); }
  }
  addHair(head, o.hair, o.hairColor || '#4a2f1b');
  addHat(head, o.hat, o.hatColor || '#5a4a3a', o);

  if (o.weapon) addHeldWeapon(hands[0], o.weapon, o);
  if (o.staff) addHeldWeapon(hands[0], 'staff', { staffGlow: '#ffd27a' });
  if (o.shield) {
    const sh = mesh(cyl(0.24, 0.24, 0.04, 20), metalMat(o.shield, 0.45), 0.07, -0.14, 0.03, elbows[1]);
    sh.rotation.z = Math.PI / 2;
    mesh(sphere(0.045, 8, 6), accent || metalMat('#c8ccd0'), 0.1, -0.14, 0.03, elbows[1]);
  }

  root.userData = { kind: 'humanoid', legs, knees, arms, elbows, hands, head, body, chest, armsForward: !!o.armsForward, height: 2.0 * s, seed: Math.random() * 10 };
  return root;
}
const lumpyCached = (key, r, amount) => geo(key, () => lumpy(r, amount, 3, 3));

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
  const m = metalMat(o.color), dark = mat(shadeHex(o.color, -0.4));
  mesh(sphere(0.26, 12, 8), m, 0, 0, 0, body).scale.y = 0.7;
  mesh(cyl(0.3, 0.3, 0.05, 12), dark, 0, 0, 0, body);
  mesh(sphere(0.08, 8, 6), neon(o.eye), 0, 0, 0.24, body);
  glow(o.eye, 0.45, 0, 0, 0.3, body, 0.8);
  const rotors = [];
  for (const side of [-1, 1]) {
    mesh(box(0.3, 0.04, 0.05), dark, side * 0.38, 0.05, 0, body);
    const r = pivot(side * 0.52, 0.1, 0, body);
    mesh(box(0.34, 0.01, 0.05), metalMat('#cccccc'), 0, 0, 0, r);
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

// A walking wreck: boiler torso hunched over a furnace, one crusher claw, one rotary cannon, bird legs.
function makeMech(o) {
  const root = new THREE.Group(), body = pivot(0, 0, 0, root), D = THREE.DoubleSide;
  const plate = mat(o.color, { rough: 0.55, tex: 'metal', side: D }), rust = mat('#7a4630', { rough: 0.9, tex: 'metal', side: D });
  const dark = mat('#2c2a2c', { rough: 0.6, side: D }), steel = mat('#8d9096', { rough: 0.35, metal: true }), hot = neon(o.accent);
  const L = (name, secs, m, x, y, z, parent, seg) => { const q = mesh(geo('mech-' + name, () => loftGeometry(secs, seg || 14)), m, x, y, z, parent); q.castShadow = true; return q; };
  const top = pivot(0, 1.45, 0, body);
  mesh(cyl(0.3, 0.42, 0.35, 12), dark, 0, -0.02, 0, top);
  mesh(box(0.86, 0.26, 0.5), plate, 0, -0.2, -0.02, top);
  // Torso, lying along z: tank at the back, armoured prow in front.
  L('torso', [[-0.72, 0.02, 0.02, 0.02], [-0.7, 0.4, 0.4, 0.34, 2.4], [-0.3, 0.6, 0.6, 0.42, 2.6], [0.2, 0.68, 0.62, 0.46, 3], [0.52, 0.56, 0.46, 0.4, 3.4], [0.62, 0.4, 0.3, 0.3, 3.4], [0.6, 0.3, 0.2, 0.22, 3], [0.42, 0.28, 0.18, 0.2, 3]], plate, 0, 0.42, 0, top, 24);
  for (const z of [-0.45, -0.05]) L('band' + z, [[-0.05, 0.62, 0.62, 0.44, 2.7], [0.05, 0.64, 0.64, 0.45, 2.7]], rust, 0, 0.42, z, top, 24).scale.setScalar(1.05);
  // The furnace, behind bars.
  mesh(sphere(0.23, 14, 10), hot, 0, 0.4, 0.42, top).scale.z = 0.5;
  glow(o.accent, 1.5, 0, 0.4, 0.72, top, 0.55);
  for (let i = -2; i <= 2; i++) mesh(box(0.035, 0.44, 0.05), dark, i * 0.105, 0.41, 0.6, top);
  // A low head sunk between the shoulders, with one eye.
  const head = pivot(0, 0.98, 0.34, top);
  L('head', [[-0.3, 0.2, 0.12, 0.12, 3], [0.1, 0.23, 0.16, 0.13, 3], [0.34, 0.13, 0.06, 0.1, 3]], rust, 0, 0, 0, head);
  mesh(box(0.24, 0.045, 0.05), hot, 0, 0.03, 0.27, head);
  // Exhaust stacks and scrap bolted on.
  for (const [x, h, t] of [[-0.3, 0.7, 0.3], [-0.12, 0.5, 0.36], [0.28, 0.85, 0.24]]) { const e = mesh(cyl(0.075, 0.06, h, 10), dark, x, 1.05 + h * 0.3, -0.5, top); e.rotation.x = -t; }
  for (const [x, y, z, w, h, d, r] of [[0.5, 0.86, -0.1, 0.4, 0.05, 0.5, 0.5], [-0.62, 0.35, 0.1, 0.05, 0.42, 0.5, 0.1], [0.3, 0.05, 0.56, 0.3, 0.22, 0.05, 0.15]]) mesh(box(w, h, d), rust, x, y, z, top).rotation.z = -r;
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = pivot(side * 0.82, 0.68, 0.05, top);
    L('pad' + side, [[-0.36, 0.05, 0.05, 0.05], [-0.28, 0.24, 0.26, 0.12, 2.5], [0.12, 0.33, 0.36, 0.14, 2.5], [0.36, 0.2, 0.2, 0.1, 2.5]], side < 0 ? plate : rust, side * 0.06, 0.08, 0, arm).rotation.z = -side * 0.25;
    mesh(sphere(0.2, 12, 8), dark, 0, 0, 0, arm);
    mesh(cyl(0.1, 0.12, 0.5, 10), steel, side * 0.06, -0.3, 0, arm);
    const fore = pivot(side * 0.08, -0.55, 0.02, arm);
    fore.rotation.x = -1.0;
    mesh(sphere(0.17, 12, 8), dark, 0, 0, 0, fore);
    if (side < 0) {
      // Crusher: a heavy forearm with three hooked fingers.
      const f = L('fore', [[0, 0.17, 0.17, 0.17, 3], [0.3, 0.27, 0.25, 0.25, 3], [0.62, 0.3, 0.28, 0.28, 3], [0.7, 0.2, 0.2, 0.2, 3]], plate, 0, 0, 0, fore); f.rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const k = pivot(0, -0.68, 0, fore); k.rotation.y = i * TAU3 + 0.5;
        const c1 = mesh(cone(0.09, 0.5, 6), steel, 0, -0.17, 0.2, k); c1.rotation.x = Math.PI - 0.35;
        mesh(sphere(0.08, 8, 6), dark, 0, 0, 0.17, k);
      }
    } else {
      mesh(cyl(0.24, 0.2, 0.5, 14), rust, 0, -0.3, 0, fore);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; mesh(cyl(0.045, 0.045, 0.6, 8), steel, Math.cos(a) * 0.12, -0.8, Math.sin(a) * 0.12, fore); mesh(cyl(0.03, 0.03, 0.02, 8), hot, Math.cos(a) * 0.12, -1.105, Math.sin(a) * 0.12, fore); }
      mesh(cyl(0.18, 0.18, 0.06, 14), dark, 0, -0.95, 0, fore);
    }
    arms.push(arm);
  }
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = pivot(side * 0.44, 1.22, 0, body);
    mesh(sphere(0.2, 12, 8), dark, 0, 0, 0, leg);
    const th = L('thigh', [[0, 0.17, 0.2, 0.2, 3], [0.35, 0.2, 0.24, 0.2, 3], [0.66, 0.11, 0.12, 0.12, 3]], plate, side * 0.05, 0.02, 0.02, leg); th.rotation.x = Math.PI / 2 - 0.55;
    mesh(sphere(0.13, 10, 8), steel, side * 0.05, -0.55, 0.36, leg);
    const sh = L('shin', [[0, 0.1, 0.12, 0.12, 3], [0.3, 0.13, 0.17, 0.13, 3], [0.66, 0.08, 0.09, 0.09, 3]], rust, side * 0.05, -0.55, 0.36, leg); sh.rotation.x = Math.PI / 2 + 0.62;
    mesh(cyl(0.035, 0.035, 0.55, 8), steel, side * 0.05, -0.72, 0.06, leg).rotation.x = -0.5;
    for (const a of [-0.4, 0, 0.4]) { const t = L('toe', [[-0.1, 0.09, 0.09, 0.04, 3], [0.2, 0.08, 0.07, 0.04, 3], [0.42, 0.02, 0.01, 0.03]], dark, side * 0.05, -1.17, 0, leg); t.rotation.y = a; }
    legs.push(leg);
  }
  root.userData = { kind: 'mech', body, top, arms, head, legs, height: 2.75 };
  return root;
}
const TAU3 = Math.PI * 2 / 3;

function makeEnemyModel(type) {
  const o = type.model;
  let m = sculptedEnemy(type);
  if (m) return m;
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
  if (BOSS_KITS[type.id]) wearKit(m, BOSS_KITS[type.id]);
  if (o.size) {
    m.userData.body.scale.multiplyScalar(o.size);
    m.userData.height *= o.size;
  }
  return m;
}

// ---------- Player ----------

const BODY_BULK = { slim: 0.85, normal: 1, strong: 1.22 };

function makeHeroModel(av) {
  const m = makeHumanoid({
    skin: av.skin, shirt: av.outfit, pants: av.pants, hair: av.hair, hairColor: av.hairColor,
    eyes: av.eyes, hat: av.headgear, hatColor: av.headgearColor || shadeHex(av.outfit, -0.3),
    beard: av.beard, cape: av.cape && av.cape !== 'none' ? av.cape : null, realCape: true,
    accent: av.accent && av.accent !== 'none' ? av.accent : null,
    armor: av.suit === 'armor' ? shadeHex(av.outfit, 0.45) : null,
    bulk: BODY_BULK[av.body] || 1, weapon: 'none',
    figure: av.suit === 'armor' && !(NEW_FOLK.trooper && HUMANS.bases.man && HUMANS.bases.man.folk && HUMANS.bases.man.pieces.top_armor) ? 'trooper' : av.figure || 'man', face: av.face || 'a', plain: true, puff: av.suit === 'parka' ? 1 : 0,
    wear: { jacket: av.figure === 'woman' || HUMANS.bases.man && HUMANS.bases.man.folk ? ['jacket', 'belt'] : ['belt'], coat: ['coat'], worker: ['vest', 'belt'], parka: av.figure === 'woman' ? ['jacket', 'ruff'] : ['ruff'] }[av.suit] || [],
    over: { coat: shadeHex(av.outfit, -0.2), worker: shadeHex(av.outfit, -0.45) }[av.suit] || av.outfit,
  });
  return bodyLater(m, () => makeHeroModel(av)); // the clothes too depend on which bodies there are
}

// Distances (px) along the facing direction, measured from the spear's side line.
function spearGeometry(w, ext) {
  const tip = 30 + w.reach * (0.35 + 0.65 * ext);
  return { tip, length: 50 + w.reach * 0.8 };
}

// ---------- Outposts: terminals, the ship, quest objects, ARIA ----------

// The shop's display: a weapon drawing on dark glass, or a lock.
const SCREENS = {};
function terminalScreen(owned) {
  if (SCREENS[owned]) return SCREENS[owned];
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
  const c = cv.getContext('2d'), col = owned ? '#f2c46d' : '#d8604a';
  c.fillStyle = '#0a1016'; c.fillRect(0, 0, 256, 160);
  c.strokeStyle = c.fillStyle = col; c.lineWidth = 7; c.lineCap = 'round';
  if (owned) {
    c.beginPath(); c.moveTo(40, 122); c.lineTo(176, 54); c.stroke();
    c.beginPath(); c.moveTo(222, 31); c.lineTo(168, 36); c.lineTo(186, 71); c.fill();
  } else { c.fillRect(96, 74, 64, 50); c.beginPath(); c.arc(128, 74, 22, Math.PI, 0); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return (SCREENS[owned] = new THREE.MeshBasicMaterial({ map: t }));
}

function makeTerminal(owned, accent) {
  const g = new THREE.Group();
  const col = owned ? accent : '#ff4a4a';
  const base = metalMat(owned ? '#3a4250' : '#3a3a3e');
  mesh(cyl(1.0, 1.15, 0.25, 8), base, 0, 0.12, 0, g).receiveShadow = true;
  mesh(cyl(1.02, 1.02, 0.04, 8), mat('#d79a3c', { rough: 0.35, metal: 0.6 }), 0, 0.26, 0, g);
  mesh(cyl(0.92, 0.92, 0.05, 8), base, 0, 0.265, 0, g);
  mesh(box(0.7, 1.4, 0.5), base, 0, 0.95, -0.1, g);
  const screen = mesh(box(1.2, 0.75, 0.06), terminalScreen(owned), 0, 1.45, 0.25, g);
  screen.rotation.x = -0.35;
  mesh(box(1.26, 0.04, 0.08), neon(col), 0, 1.84, 0.13, g).rotation.x = -0.35;
  for (const side of [-1, 1]) {
    mesh(box(0.12, 2.6, 0.12), metalMat('#2a2e36'), side * 1.25, 1.3, -0.3, g);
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

// A hull skinned over cross-sections: [z, half width, top, bottom, squareness (2 = ellipse, more = boxier), y offset].
function loftGeometry(sections, seg = 28) {
  const pos = [], idx = [], uv = [], n = sections.length;
  for (const [z, w, top, bot, e = 2, oy = 0] of sections) for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 2 / e;
    pos.push(Math.sign(c) * Math.pow(Math.abs(c), q) * w, oy + Math.sign(s) * Math.pow(Math.abs(s), q) * (s > 0 ? top : bot), z);
    uv.push(Math.abs(i / seg - 0.5) * 3, z * 0.8);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
    const p = j * seg + i, q = j * seg + (i + 1) % seg;
    idx.push(p, q, p + seg, q, q + seg, p + seg);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A flat tapered blade (wing or fin): root and tip chords as [x, y, zFront, zBack, thickness].
function bladeGeometry(root, tip) {
  const pos = [], ring = ([x, y, f, b, t]) => [[x, y, f], [x, y + t, f * 0.55 + b * 0.45], [x, y, b], [x, y - t, f * 0.55 + b * 0.45]];
  const A = ring(root), B = ring(tip);
  const quad = (p, q, r, s) => pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(A[i], A[j], B[j], B[i]); }
  quad(B[0], B[1], B[2], B[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// Hull plates: thin dark joints with every plate a shade of its own, soot dragged back from the joints by nine thousand years of air.
function panelled(m, k = 1) {
  const n = m.clone();
  n.onBeforeCompile = sh => {
    m.onBeforeCompile(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 q = vec2(abs(vRest.x), vRest.z) * ${k.toFixed(2)}; float row = floor(q.y * 1.3), of = fract(sin(row * 12.9898) * 437.5); vec2 c = vec2(q.x * 2.1 + of, q.y * 1.3), f = abs(fract(c) - 0.5), w = fwidth(c);
        float seam = max(smoothstep(0.488 - w.x, 0.497, f.x) * (1.0 - smoothstep(0.1, 0.4, w.x)), smoothstep(0.49 - w.y, 0.497, f.y) * (1.0 - smoothstep(0.1, 0.4, w.y))), id = fract(sin(dot(floor(c), vec2(12.98, 78.2))) * 437.5);
        float soot = exp(-(1.0 - fract(c.y)) * 3.2) * (0.35 + 0.65 * fract(sin(floor(q.x * 34.0) * 91.7 + row) * 43.7));
        diffuseColor.rgb *= (0.84 + 0.28 * id) * (1.0 - 0.62 * seam) * (1.0 - 0.34 * soot); roughnessFactor = clamp(roughnessFactor + (id - 0.5) * 0.16 + seam * 0.3, 0.12, 1.0); }`);
  };
  n.customProgramCacheKey = () => m.customProgramCacheKey() + 'pan' + k;
  return n;
}

// The Lumen: a long Ancient courier, white hull and gold leading edges, wings swept forward like a diving bird.
// repaired: it flies · torn: the side (-1, 1) of a wing that came off (js/crash.js)
function makeShipModel(repaired, torn = 0, mended = false) {
  const g = new THREE.Group();
  const D = THREE.DoubleSide;
  // Nine thousand years old: scratched paint over metal, not plastic.
  const old = (c, size, o) => scanMaterial(c, 'paint', size, Object.assign({ side: D }, o)), hull = panelled(old(mended ? '#ece5d6' : repaired ? '#c2baa8' : '#7d7568', 2.4, { roughness: repaired ? 0.55 : 0.9, metalness: 0.15 }));
  const dark = panelled(old('#565b64', 1.6, { roughness: 0.55, metalness: 0.3 }), 2.2), deep = mat('#1b1e24', { rough: 0.8 }), gold = old(repaired ? '#b57e34' : '#6d5a3c', 1.2, { roughness: 0.5, metalness: 0.35 });
  const light = repaired ? neon('#8fd0ff') : mat('#23262c', { rough: 0.6 });
  mesh(cyl(4.6, 4.9, 0.16, 40), mat('#5c5f62', { rough: 0.9, tex: 'stone' }), 0, 0.08, 0, g).receiveShadow = true;
  const ship = pivot(0, 1.55, 0, g);
  ship.rotation.z = repaired ? 0 : 0.14;
  ship.rotation.x = repaired ? 0 : -0.05;
  mesh(geo('ship-hull', () => loftGeometry([[4.6, 0.02, 0.02, 0.02, 2, -0.12], [4.2, 0.16, 0.08, 0.07, 2, -0.11], [3.0, 0.42, 0.24, 0.17, 2.1, -0.06], [1.6, 0.66, 0.44, 0.3, 2.3], [0.2, 0.86, 0.56, 0.4, 2.6], [-1.3, 0.92, 0.58, 0.42, 2.8], [-2.5, 0.72, 0.46, 0.34, 2.6], [-3.1, 0.5, 0.32, 0.24, 2.4], [-3.12, 0.02, 0.02, 0.02]])), hull, 0, 0, 0, ship);
  mesh(geo('ship-belly', () => loftGeometry([[3.4, 0.05, 0.05, 0.1], [2.2, 0.4, 0.12, 0.2, 2.6], [-1.6, 0.62, 0.2, 0.24, 3], [-2.9, 0.3, 0.1, 0.12]])), dark, 0, -0.26, 0, ship);
  mesh(geo('ship-glass', () => loftGeometry([[2.75, 0.03, 0.03, 0.03, 2, 0.2], [2.2, 0.24, 0.17, 0.1, 2, 0.24], [1.4, 0.36, 0.3, 0.1, 2, 0.33], [0.5, 0.34, 0.27, 0.1, 2, 0.42], [-0.3, 0.08, 0.06, 0.05, 2, 0.52]])), mat('#0c1a26', { rough: 0.06, metal: 0.6 }), 0, 0, 0, ship);
  for (const side of [-1, 1]) {
    const W = (name, r, t, m) => mesh(geo(`ship-${name}${side}`, () => bladeGeometry([side * r[0], ...r.slice(1)], [side * t[0], ...t.slice(1)])), m, 0, 0, 0, ship);
    if (side !== torn) W('wing', [0.7, -0.05, 0.5, -2.5, 0.12], [4.1, -0.42, 1.5, 0.55, 0.03], hull);
    if (side !== torn) W('edge', [0.7, -0.05, 0.62, 0.36, 0.05], [4.15, -0.42, 1.62, 1.4, 0.02], gold);
    if (side !== torn) W('flap', [0.9, -0.05, -1.9, -2.75, 0.09], [2.5, -0.2, -0.75, -1.25, 0.04], dark);
    W('fin', [0.55, 0.3, -1.3, -2.9, 0.05], [1.15, 1.5, -2.7, -3.5, 0.02], hull);
    W('finedge', [0.55, 0.3, -1.2, -1.45, 0.03], [1.15, 1.52, -2.62, -2.8, 0.015], gold);
    mesh(geo('ship-pod', () => loftGeometry([[0.5, 0.06, 0.06, 0.06], [0.3, 0.24, 0.24, 0.24], [-1.2, 0.33, 0.33, 0.33], [-2.4, 0.27, 0.27, 0.27], [-2.5, 0.2, 0.2, 0.2]], 20)), dark, side * 1.12, -0.12, -0.9, ship);
    // Engine: a gold lip around a dark throat with light deep inside, ribs, and a nozzle of petals.
    const px = side * 1.12, tor = (r, t, z, m) => mesh(geo(`ship-ring${r}-${t}`, () => new THREE.TorusGeometry(r, t, 8, 26)), m, px, -0.12, z, ship);
    tor(0.235, 0.036, -0.6, gold); mesh(geo('ship-throat', () => new THREE.CylinderGeometry(0.2, 0.05, 0.34, 20, 1, true).rotateX(Math.PI / 2)), mat('#1b1e24', { rough: 0.8, side: D }), px, -0.12, -0.72, ship); mesh(geo('ship-core', () => new THREE.SphereGeometry(0.075, 12, 8)), light, px, -0.12, -0.78, ship);
    for (const [z, r] of [[-1.3, 0.312], [-1.62, 0.326], [-1.94, 0.334]]) tor(r, 0.018, z, deep);
    mesh(geo('ship-nozzle', () => new THREE.CylinderGeometry(0.29, 0.21, 0.42, 14, 1, true).rotateX(Math.PI / 2)), mat('#3a3128', { rough: 0.45, metal: 0.55, side: D }), px, -0.12, -3.42, ship);
    mesh(cyl(0.2, 0.2, 0.05, 18), light, px, -0.12, -3.34, ship).rotation.x = Math.PI / 2;
    mesh(geo('ship-strut', () => new THREE.BoxGeometry(0.62, 0.09, 0.9)), dark, side * 0.76, -0.12, -1.9, ship).rotation.z = side * 0.06;
    // Light runs along the hull in one thin line, and out to the tips of the wings.
    W('inlay', [0.885, 0.045, 0.6, -1.9, 0.02], [0.93, 0.045, 0.3, -1.7, 0.02], light);
    if (side !== torn) W('vein', [1.0, 0.018, -0.28, -0.34, 0.03], [3.9, -0.385, 1.13, 1.09, 0.02], light);
    if (repaired && side !== torn) glow(side < 0 ? '#ff5a4a' : '#6affa0', 0.55, side * 4.12, -0.42, 1.0, ship, 0.9);
    // Underneath: pipes, vents and a skid bay.
    mesh(geo('ship-pipe', () => new THREE.CylinderGeometry(0.035, 0.035, 3.2, 8).rotateX(Math.PI / 2)), gold, side * 0.3, -0.5, -0.5, ship); mesh(geo('ship-bay', () => new THREE.BoxGeometry(0.26, 0.05, 1.1)), deep, side * 0.46, -0.44, 0.5, ship);
    for (let i = 0; i < 4; i++) mesh(geo('ship-vent', () => new THREE.BoxGeometry(0.34, 0.035, 0.07)), deep, side * 0.42, 0.415 - i * 0.004, -1.5 - i * 0.17, ship).rotation.z = -side * 0.34;
    if (repaired) glow('#7fc0ff', 1.5, side * 1.12, -0.12, -3.5, ship, 0.7);
    const leg = mesh(box(0.1, 1.1, 0.16), dark, side * 0.75, -0.85, 0.9, ship);
    leg.castShadow = true;
    mesh(box(0.1, 1.1, 0.16), dark, side * 0.75, -0.85, -1.7, ship);
    if (!repaired) mesh(geo('ship-scar', () => new THREE.CircleGeometry(0.34, 9)), mat('#17140f', { rough: 1, side: D }), side * 0.5, 0.52, -0.6 - side * 0.7, ship).rotation.x = -Math.PI / 2 + 0.1;
  }
  if (mended) mendShip(ship);
  packParts(ship); oneShadow(ship, 'lumen' + !!repaired + torn);
  g.userData.ship = ship;
  return g;
}

const PYLON_COLORS = { 'ice pylon': '#8fe9ff', 'toxic pump': '#7dff4a', 'sun obelisk': '#ffd23a', 'gate seal': '#c04aff' };

// Hover-kart: low chassis, four chunky wheels, neon underglow. userData.wheels spin with speed.
function makeKartModel(color) {
  const g = new THREE.Group();
  const body = metalMat(color), dark = metalMat('#22252c'), acc = neon('#5ff0ff');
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
    const hub = mesh(cyl(r * 0.45, r * 0.45, 0.24, 8), metalMat('#c8ccd6'), 0, 0, 0, w);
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

// A skip-stone: a flat river stone that skips over the ground. The warm one has a coal inside and finds its target.
function makeSkipStone(kind) {
  const g = new THREE.Group(), warm = kind === 'hunter';
  const m = mesh(geo('skip-stone', () => { const q = lumpy(0.24, 0.12, 5, 2).clone(); q.scale(1, 0.32, 0.86); q.computeVertexNormals(); return q; }), scanMaterial(warm ? '#6a4a3a' : '#8c949a', 'stone', 0.7, { roughness: 0.6 }), 0, 0.08, 0, g);
  m.rotation.z = 0.12;
  glow(warm ? '#ff9a3a' : '#cfe0ea', warm ? 0.9 : 0.5, 0, 0.08, 0, g, warm ? 0.6 : 0.25);
  return g;
}

// A ribbon crate: a present somebody left on the road. A dark wooden chest with a lid, red ribbon both ways, and a big bow on top.
function makeItemBox() {
  const g = new THREE.Group(), cube = new THREE.Group(), wood = scanMaterial('#8a5a30', 'planks', 0.8, { roughness: 0.8 }), lid = scanMaterial('#a87440', 'planks', 0.8, { roughness: 0.75 }), cloth = mat('#c02a2e', { rough: 0.6 }), a = 0.3;
  mesh(box(2 * a, 2 * a, 2 * a), wood, 0, 0, 0, cube);
  mesh(box(2 * a + 0.07, 0.14, 2 * a + 0.07), lid, 0, a - 0.04, 0, cube);
  for (const [w, h, y] of [[0.02, 2 * a + 0.01, 0], [0.09, 0.16, a - 0.035]]) { mesh(box(2 * a + w, h, 0.13), cloth, 0, y, 0, cube); mesh(box(0.13, h, 2 * a + w), cloth, 0, y, 0, cube); }
  const loop = geo('crate-loop', () => new THREE.TorusGeometry(0.115, 0.036, 8, 18)), top = a + 0.05;
  for (const s of [-1, 1]) {
    const q = mesh(loop, cloth, s * 0.135, top + 0.085, 0, cube); q.rotation.set(0, 0, s * 0.42); q.scale.set(1.25, 0.72, 1.9);
    const e = mesh(box(0.22, 0.016, 0.085), cloth, s * 0.15, top + 0.012, 0.11, cube); e.rotation.set(0, -s * 0.75, -s * 0.12);
  }
  mesh(geo('crate-knot', () => new THREE.SphereGeometry(0.058, 12, 8)), cloth, 0, top + 0.05, 0, cube);
  packParts(cube);
  g.add(cube);
  glow('#ffd98a', 1.5, 0, 0, 0, g, 0.22);
  g.traverse(o => { o.castShadow = false; });
  g.userData.cube = cube;
  return g;
}

function makeGarage() {
  const g = new THREE.Group();
  mesh(cyl(1.6, 1.7, 0.1, 6), metalMat('#3a3e48'), 0, 0.05, 0, g).receiveShadow = true;
  mesh(ring(1.55, 0.04), neon('#ff4adf'), 0, 0.12, 0, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    mesh(box(0.12, 2.2, 0.12), metalMat('#2a2e36'), s * 1.5, 1.1, -1.2, g);
    mesh(box(0.05, 1.9, 0.05), neon('#ff4adf'), s * 1.5, 1.1, -1.12, g);
  }
  mesh(box(3.2, 0.3, 0.4), metalMat('#2a2e36'), 0, 2.25, -1.2, g);
  mesh(box(2.4, 0.16, 0.05), neon('#ff4adf'), 0, 2.25, -0.98, g);
  return g;
}

function makeAria() {
  const g = new THREE.Group();
  // A small Ancient lens: a dark shell in two halves, a quiet light between them.
  const shell = scanMaterial('#6f6a62', 'metal', 0.4, { metalness: 0.7, roughness: 0.42 });
  for (const s of [1, -1]) mesh(geo('aria-shell' + s, () => new THREE.SphereGeometry(0.115, 24, 10, 0, TAU, s > 0 ? 0 : Math.PI * 0.56, Math.PI * 0.44)), shell, 0, s * 0.012, 0, g);
  mesh(sphere(0.085, 16, 12), neon('#6fd8e6'), 0, 0, 0, g);
  const ring = mesh(geo('aria-ring', () => new THREE.TorusGeometry(0.185, 0.009, 8, 40)), shell, 0, 0, 0, g);
  glow('#5ff0ff', 0.5, 0, 0, 0, g, 0.32);
  g.userData.ring = ring;
  return g;
}

// ---------- Scenery (instanced) ----------

// A decor part is a geometry with its local transform baked in, plus a material.
// shade: bake soft shadowing into vertex colours. 'ground' darkens parts close to the ground,
// 'foliage' darkens the underside of leaves. Unlit (basic) parts are left alone.
// A picture of a cluster of leaves on a transparent background, near-white so the material colour tints it.
let LEAF_TEX = null;
// Sprays of real leaves (photographed, CC0) once they are decoded; the drawn ones until then.
const LEAF_PHOTO = {};
function leafPhoto(key) {
  if (LEAF_PHOTO[key]) return LEAF_PHOTO[key];
  const t = LEAF_PHOTO[key] = new THREE.CanvasTexture(leafTexture().image);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (window.SF_ASSETS && SF_ASSETS[key]) imageFromAsset(key).then(i => i && swapImage(t, i));
  return t;
}
function leafTexture() {
  if (LEAF_TEX) return LEAF_TEX;
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  let seed = 4711;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 300; i++) {
    // Denser in the middle, thinning out towards the edge so each card has a ragged outline.
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 225;
    const x = S / 2 + Math.cos(a) * rr, y = S / 2 + Math.sin(a) * rr;
    const len = 34 + rnd() * 26, wid = len * (0.3 + rnd() * 0.16), rot = rnd() * Math.PI * 2;
    const v = Math.round(185 + rnd() * 70 - (rr / 225) * 20);
    c.save();
    c.translate(x, y); c.rotate(rot);
    const gr = c.createLinearGradient(-len / 2, 0, len / 2, 0);
    gr.addColorStop(0, `rgb(${v * 0.7 | 0},${v * 0.72 | 0},${v * 0.68 | 0})`);
    gr.addColorStop(1, `rgb(${v},${Math.min(255, v * 1.02) | 0},${v * 0.94 | 0})`);
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(-len / 2, 0);
    c.quadraticCurveTo(0, -wid, len / 2, 0);
    c.quadraticCurveTo(0, wid, -len / 2, 0);
    c.fill();
    c.strokeStyle = `rgba(60,60,50,0.35)`; // midrib
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(-len / 2, 0); c.lineTo(len / 2.2, 0); c.stroke();
    c.restore();
  }
  LEAF_TEX = new THREE.CanvasTexture(cv);
  LEAF_TEX.encoding = THREE.sRGBEncoding;
  LEAF_TEX.anisotropy = 4;
  return LEAF_TEX;
}

// n leaf cards scattered through an ellipsoid crown (radii rx, ry, rz), each card about "size" metres.
function leafCards(n, rx, ry, rz, size, seedBase) {
  return geo(`leafcards${n},${rx},${ry},${rz},${size},${seedBase}`, () => {
    const pos = [], nor = [], uv = [], idx = [];
    let seed = seedBase * 7919 + 17;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      // Mostly near the surface of the crown, some inside to fill it.
      d.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
      if (d.lengthSq() > 1 || d.lengthSq() < 0.01) { i--; continue; }
      d.normalize();
      const r = 0.55 + 0.45 * Math.sqrt(rnd());
      const cx = d.x * rx * r, cy = d.y * ry * r, cz = d.z * rz * r;
      e.set(rnd() * Math.PI, rnd() * Math.PI * 2, rnd() * Math.PI);
      q.setFromEuler(e);
      const s = size * (0.75 + rnd() * 0.5), base = pos.length / 3;
      for (const [ux, uy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(ux * s / 2, uy * s / 2, 0).applyQuaternion(q);
        pos.push(cx + v.x, cy + v.y, cz + v.z);
        // Normal: away from the crown's centre (a little of the card's own facing for variety).
        const nx = cx + v.x, ny = cy + v.y, nz = cz + v.z, l = Math.hypot(nx / rx, ny / ry, nz / rz) || 1;
        nor.push(nx / rx / l, ny / ry / l, nz / rz / l);
        uv.push((ux + 1) / 2, (uy + 1) / 2);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  });
}

function decorPart(geometry, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, around = 0, basic = false, opacity, inst = false,
  metal: isMetal = false, rough, side, shade = 'ground', tex, leaves = false } = {}) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.scale.set(sx, sy, sz);
  o.updateMatrix();
  const g = geometry.clone();
  g.applyMatrix4(o.matrix);
  if (around) g.applyMatrix4(new THREE.Matrix4().makeRotationY(around));
  const vc = !basic && opacity === undefined && shade !== 'none';
  if (vc) {
    const pos = g.attributes.position, nor = g.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i);
      let k = 0.5 + 0.5 * Math.min(1, Math.max(0, h / 0.9)) ** 0.7; // contact shadow near the ground
      if (shade === 'foliage' && nor) k = (0.72 + 0.28 * k) * (0.74 + 0.26 * (nor.getY(i) * 0.5 + 0.5)); // darker underneath
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  let material;
  if (leaves) {
    const pic = tex || 'leaf_tree', key = `${color}|${pic}|leafcard`;
    if (!MAT_CACHE[key]) {
      material = MAT_CACHE[key] = new THREE.MeshStandardMaterial({ color, map: leafPhoto(pic), alphaTest: 0.42,
        side: THREE.DoubleSide, roughness: 0.78, vertexColors: true });
      // Both sides of a card use the crown's outward normal, so the back of a card is not dark.
      material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')).replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        // Leaves right in front of the eye thin out instead of filling the picture.
        { float nd = length(vViewPosition); if (nd < uLeafNear && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.3, 1.0, nd / uLeafNear)) discard; }`); leafLight(sh); };
      material.customProgramCacheKey = () => 'leafcard';
    }
    material = MAT_CACHE[key];
    return { geometry: g, material, inst, shade, leaves: true };
  }
  if (inst) {
    material = basic ? new THREE.MeshBasicMaterial({ color: 0xffffff })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough ?? 0.85, metalness: isMetal ? 0.85 : 0, vertexColors: vc });
  } else {
    material = mat(color, { basic, opacity, vc, metal: isMetal, rough, side, tex });
  }
  return { geometry: g, material, inst, shade };
}

// A tent of old canvas over a ridge pole: the cloth hangs through between the poles, one flap is thrown back, ropes, pegs, a bedroll. Opening towards +z.
function tentParts(P) {
  const L = 1.12, W = 1.02, H = 1.58, rnd = seededRandom(77), pos = [], uv = [], idx = [], sheet = (nu, nv, at) => { const o = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } };
  for (const s of [-1, 1]) sheet(12, 8, (u, v) => { const hang = Math.sin(Math.PI * u), fold = Math.sin(u * 21 + s) * 0.022 * v + (rnd() - 0.5) * 0.016; return [s * (W * v ** 0.94 - 0.13 * hang * Math.sin(Math.PI * v) + fold), v > 0.99 ? 0.01 + 0.03 * rnd() : (H - 0.11 * hang * (1 - v)) * (1 - v) + 0.02, mix(-L, L, u)]; });
  sheet(8, 6, (u, v) => [mix(-1, 1, u) * W * v ** 0.94, H * (1 - v) + 0.01, -L + 0.05 + 0.10 * Math.sin(Math.PI * u) * v]); // the back wall
  sheet(5, 6, (u, v) => [mix(-0.03, -W * 0.97, u) * v ** 0.94, H * 0.985 * (1 - v) + 0.01, L - 0.02 - 0.05 * Math.sin(u * 9) * v]); // the flap that hangs down
  sheet(3, 6, (u, v) => [mix(0.62 * W, W * 1.06, u) * v ** 0.94, H * 0.985 * (1 - v) + 0.01, L + 0.02 + (1 - u) * 0.30 * v + 0.03 * Math.sin(v * 11)]); // the one thrown back
  const cloth = new THREE.BufferGeometry(); cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cloth.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cloth.setIndex(idx); cloth.computeVertexNormals();
  const line = (a, b, r) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, D.length(), 6); g.translate(0, D.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize())); g.translate(...a); return g.toNonIndexed(); }, sticks = [];
  for (const z of [-L, L]) { sticks.push(line([-0.04, 0, z], [0.03, H + 0.17, z], 0.032)); sticks.push(line([0, H + 0.02, z], [0, 0.02, z * 1.95], 0.009), line([0, 0, z * 1.95], [0, 0.17, z * 1.99], 0.02)); } sticks.push(line([0, H - 0.01, -L - 0.1], [0, H - 0.01, L + 0.1], 0.024));
  for (const s of [-1, 1]) for (const z of [-0.7, 0.05, 0.75]) sticks.push(line([s * W * 0.74, H * 0.28, z], [s * (W + 0.45), 0.02, z * 1.1], 0.007), line([s * (W + 0.45), 0, z * 1.1], [s * (W + 0.49), 0.14, z * 1.1], 0.016));
  const roll = new THREE.CylinderGeometry(0.13, 0.13, 0.78, 10); roll.rotateZ(Math.PI / 2); roll.translate(0.1, 0.15, -0.72); const mat_ = new THREE.BoxGeometry(1.3, 0.04, 1.9); mat_.translate(0, 0.03, -0.05);
  return [P(cloth, '#75664d', { side: THREE.DoubleSide, tex: 'cloth', rough: 0.98 }), P(THREE.BufferGeometryUtils.mergeBufferGeometries(sticks), '#3b2d1f', { rough: 0.95 }), P(THREE.BufferGeometryUtils.mergeBufferGeometries([roll.toNonIndexed(), mat_.toNonIndexed()]), '#33291f', { rough: 1 })];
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

  // Trees: a sculpted, slightly bent trunk and clusters of irregular leaf masses, darker underneath.
  const trunk = sculpt(new THREE.CylinderGeometry(0.1, 0.19, 1.8, 9, 6), 0.1, 2, 5);
  // The crown is made of many leaf cards (pictures of leaf clusters with see-through gaps), like trees in
  // most games; their normals point away from the crown's centre so the light wraps softly around it.
  const branch = (len, r, x, y, z, rz, ry) => P(sculpt(new THREE.CylinderGeometry(r * 0.5, r, len, 6, 3), 0.12, 2, 20 + x * 10), '#5b4331', { x, y, z, rz, ry, rough: 0.95 });
  D.tree = { tall: true, collide: 18, parts: [P(trunk, '#5b4331', { y: 0.9, rough: 0.95 }), branch(0.9, 0.07, 0.32, 1.75, 0, -0.85, 0), branch(0.8, 0.06, -0.28, 1.85, 0.1, 0.8, 0.4), branch(0.7, 0.05, 0.05, 2.1, -0.3, 0.2, 1.4),
    P(leafCards(76, 1.25, 0.95, 1.25, 1.02, 1), '#5a7436', { y: 2.3, shade: 'foliage', leaves: true }),
    P(leafCards(30, 0.7, 0.55, 0.7, 0.85, 2), '#4f6a30', { x: 0.55, y: 1.85, z: 0.3, shade: 'foliage', leaves: true })] };
  const pineTiers = (col, snow) => {
    const out = [P(sculpt(new THREE.CylinderGeometry(0.08, 0.15, 1.2, 7, 4), 0.08, 2, 6), '#4e3523', { y: 0.6, rough: 0.95 })];
    [[1.0, 1.25, 1.05], [0.82, 1.1, 1.65], [0.62, 0.95, 2.25], [0.4, 0.8, 2.8]].forEach(([r, h, y], i) => {
      out.push(P(raggedCone(r, h, 0.16, i + 1), col, { y, ry: i * 0.7, shade: 'foliage' }));
      if (snow) out.push(P(raggedCone(r * 0.72, h * 0.42, 0.2, i + 7), '#a3b2c4', { y: y + h * 0.3, ry: i * 0.7 + 0.3, shade: 'foliage', rough: 0.7 }));
    });
    return out;
  };
  D.pine = { tall: true, collide: 16, parts: pineTiers('#2b4e33') };
  D.snowpine = { tall: true, collide: 16, parts: [...pineTiers('#2a463a', true), P(lumpy(0.9, 0.15, 9, 1), '#8fa0b4', { y: 0.02, sy: 0.12, rough: 0.7 })] };
  // Palm: a curved trunk made of segments, and drooping, double-sided fronds.
  const palm = [];
  for (let i = 0; i < 5; i++) palm.push(P(C(0.1 - i * 0.008, 0.13 - i * 0.008, 0.6, 7), '#8a6e52', { x: i * i * 0.012, y: 0.3 + i * 0.56, rz: -i * 0.035, rough: 0.95 }));
  const frond = (() => { const g = new THREE.PlaneGeometry(1.8, 0.7, 10, 4); g.rotateX(-Math.PI / 2); const ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) { const t = (ps.getX(i) + 0.9) / 1.8, zz = ps.getZ(i);
      ps.setY(i, -0.7 * t * t + 0.3 * t - Math.abs(zz) * 0.35); ps.setZ(i, zz * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08))); ps.setX(i, ps.getX(i) + 0.9); }
    g.computeVertexNormals(); return g; })();
  for (let i = 0; i < 8; i++) palm.push(P(frond, i % 2 ? '#4a8a3a' : '#3f7c32', { x: 0.2, y: 2.75, rz: i % 2 ? 0.15 : -0.1, around: (i / 8) * Math.PI * 2, side: THREE.DoubleSide, shade: 'none', tex: 'leaf' }));
  palm.push(P(lumpy(0.16, 0.2, 5, 1), '#5a4430', { x: 0.2, y: 2.72 }));
  D.palm = { tall: true, collide: 12, parts: palm };
  D.deadtree = { tall: true, collide: 12, parts: [P(sculpt(new THREE.CylinderGeometry(0.012, 0.2, 2.6, 7, 7), 0.14, 2.4, 8), '#4f4336', { y: 1.3, rough: 0.95 }),
    P(sculpt(new THREE.CylinderGeometry(0.006, 0.07, 1.2, 5, 4), 0.15, 2, 9), '#4f4336', { x: 0.32, y: 1.65, rz: -0.95 }), P(sculpt(new THREE.CylinderGeometry(0.006, 0.06, 1.0, 5, 4), 0.15, 2, 10), '#4f4336', { x: -0.26, y: 1.45, rz: 0.9 })] };
  D.bush = { collide: 0, parts: [P(leafCards(42, 0.75, 0.42, 0.6, 0.6, 11), '#4c6b30', { y: 0.36, shade: 'foliage', leaves: true, tex: 'leaf_bush' }),
    P(leafCards(16, 0.42, 0.3, 0.4, 0.5, 12), '#46622e', { x: 0.45, y: 0.26, z: 0.1, shade: 'foliage', leaves: true, tex: 'leaf_bush' })] };
  D.rock = { collide: 22, parts: [P(lumpy(0.6, 0.34, 14), '#7a766e', { y: 0.26, sy: 0.62, rough: 0.92 }), P(lumpy(0.3, 0.34, 15), '#8a867c', { x: 0.48, y: 0.12, z: 0.22, sy: 0.7, rough: 0.92 })] };
  D.flower = { collide: 0, shadow: false, parts: [P(C(0.015, 0.015, 0.3, 4), '#3a7a2a', { y: 0.15 }), P(S(0.09, 6, 4), '#ffffff', { y: 0.33, inst: true })] };
  D.grass = { collide: 0, shadow: false, parts: [P(K(0.05, 0.4, 3), '#4a7a2a', { y: 0.2 }), P(K(0.05, 0.32, 3), '#5a8a32', { x: 0.1, y: 0.16, rz: -0.3 }), P(K(0.05, 0.3, 3), '#4a7a2a', { x: -0.1, y: 0.15, rz: 0.3 })] };
  D.fence = { collide: 0, parts: [P(B(0.1, 0.8, 0.1), '#8b6a3a', { x: -0.8, y: 0.4 }), P(B(0.1, 0.8, 0.1), '#8b6a3a', { x: 0.8, y: 0.4 }), P(B(1.7, 0.08, 0.06), '#a07a4a', { y: 0.6 }), P(B(1.7, 0.08, 0.06), '#a07a4a', { y: 0.3 })] };
  const fern = [];
  for (let i = 0; i < 5; i++) fern.push(P(B(0.7, 0.03, 0.18), '#2e7a2e', { x: 0.3, y: 0.18, rz: 0.4, around: (i / 5) * Math.PI * 2 }));
  D.fern = { collide: 0, shadow: false, parts: fern };
  D.mushroom_small = { collide: 0, parts: [P(C(0.05, 0.06, 0.26, 6), '#f0e0c0', { y: 0.13 }), P(S(0.17, 8, 6), '#d8403a', { y: 0.28, sy: 0.6 })] };
  D.mushroom_giant = { tall: true, collide: 20, parts: [P(sculpt(new THREE.CylinderGeometry(0.22, 0.34, 1.9, 12, 5), 0.06, 2, 16), '#ece0cc', { y: 0.95 }), P(lumpy(1.1, 0.12, 17, 3), '#9446c8', { y: 1.95, sy: 0.42, rough: 0.6 }), P(S(0.18, 8, 6), '#f6d8ff', { x: 0.5, y: 2.3, basic: true }), P(S(0.14, 8, 6), '#f6d8ff', { x: -0.4, y: 2.3, z: 0.3, basic: true })] };
  D.tent = { tall: true, collide: 40, parts: tentParts(P) };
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
  const foam = r => P(new THREE.RingGeometry(r * 0.975, r, 48), '#cfe4ea', { y: -0.055, rx: -Math.PI / 2, opacity: 0.2 });
  D.pond = { collide: 0, shadow: false, hazard: 'water', hazardRadius: 96, depth: 1.15, parts: [P(C(2.4, 2.4, 0.02, 28), '#3a7ab0', { y: -0.07, opacity: 0.62 }), foam(2.4)] };
  D.lake = { collide: 0, shadow: false, hazard: 'water', hazardRadius: 168, depth: 1.8, parts: [P(C(4.2, 4.2, 0.02, 40), '#2f6aa0', { y: -0.07, opacity: 0.65 }), foam(4.2),
    P(C(0.28, 0.28, 0.01, 8), '#4a8a3a', { x: 2.7, y: -0.05, z: 1.2 }), P(C(0.22, 0.22, 0.01, 8), '#5a9a44', { x: -1.8, y: -0.05, z: 2.8 }), P(C(0.25, 0.25, 0.01, 8), '#4a8a3a', { x: 0.6, y: -0.05, z: -3.2 })] };
  D.snowman = { collide: 16, parts: [P(S(0.5), '#ffffff', { y: 0.45 }), P(S(0.35), '#ffffff', { y: 1.1 }), P(S(0.25), '#ffffff', { y: 1.58 }), P(K(0.05, 0.25, 5), '#ff8a2a', { y: 1.58, z: 0.3, rx: Math.PI / 2 })] };
  D.ice_crystal = { tall: true, collide: 20, parts: [P(new THREE.OctahedronGeometry(0.5), '#1d3350', { y: 1.0, sy: 2.2, rough: 0.08 }), P(new THREE.OctahedronGeometry(0.3), '#24405f', { x: 0.5, y: 0.6, sy: 2, rz: -0.4, rough: 0.08 })] };
  const reeds = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.3; reeds.push(P(C(0.02, 0.02, 1.1, 4), '#6a7a3a', { x: Math.cos(a) * 0.2, y: 0.55, z: Math.sin(a) * 0.2 })); reeds.push(P(C(0.05, 0.05, 0.2, 5), '#6a4a2a', { x: Math.cos(a) * 0.2, y: 1.05, z: Math.sin(a) * 0.2 })); }
  D.reeds = { collide: 0, shadow: false, parts: reeds };
  const ribbed = (r0, r1, h) => { const g = new THREE.CylinderGeometry(r0, r1, h, 24, 6); const ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) { const a = Math.atan2(ps.getZ(i), ps.getX(i)); const k = 1 + 0.08 * Math.cos(a * 8); ps.setX(i, ps.getX(i) * k); ps.setZ(i, ps.getZ(i) * k); }
    g.computeVertexNormals(); return g; };
  // Saguaro: ribbed, dusty green, arms that bend up, a flower on some tips.
  const rib = (r, h, n = 9) => {
    const g = new THREE.CapsuleGeometry(r, h, 5, n * 2), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), k = 1 + 0.13 * Math.cos(Math.atan2(z, x) * n); q.setX(i, x * k); q.setZ(i, z * k); }
    g.computeVertexNormals();
    return g;
  };
  const elbow = (r, R) => new THREE.TorusGeometry(R, r, 8, 7, Math.PI / 2);
  const CG = '#62754f', CG2 = '#6e8058';
  D.cactus = { tall: true, collide: 14, parts: [P(rib(0.2, 1.9), CG, { y: 1.02, rough: 0.9 }),
    P(rib(0.115, 0.62, 7), CG2, { x: 0.46, y: 1.5, rough: 0.9 }), P(elbow(0.115, 0.28), CG2, { x: 0.18, y: 1.2, rz: -Math.PI / 2, rough: 0.9 }),
    P(rib(0.1, 0.4, 7), CG2, { x: -0.42, y: 1.16, rough: 0.9 }), P(elbow(0.1, 0.24), CG2, { x: -0.18, y: 0.95, rz: Math.PI, rough: 0.9 }),
    P(S(0.06, 7, 5), '#e88aa8', { x: 0.46, y: 1.95 }), P(S(0.07, 7, 5), '#f2b8a0', { x: 0.05, y: 2.2 })] };
  D.skull = { collide: 0, parts: [P(S(0.16, 8, 6), '#efe9d6', { y: 0.13 }), P(B(0.05, 0.05, 0.03), '#1a1a1a', { x: 0.06, y: 0.16, z: 0.14 }), P(B(0.05, 0.05, 0.03), '#1a1a1a', { x: -0.06, y: 0.16, z: 0.14 })] };
  D.tombstone = { collide: 14, parts: [P(stoneBox(0.55, 0.7, 0.16, 0.05, 18), '#8a8a86', { y: 0.35, rough: 0.95 }), P(stoneCyl(0.275, 0.275, 0.16, 14, 0.04, 19), '#8a8a86', { y: 0.7, rx: Math.PI / 2, rough: 0.95 }), P(stoneBox(0.7, 0.06, 0.4, 0.04, 20), '#5a5a50', { y: 0.03, z: 0.2 })] };
  const tower = [P(C(1.3, 1.45, 4, 10), '#9a9a94', { y: 2 }), P(K(1.6, 1.6, 10), '#3a5ab0', { y: 4.8 })];
  for (let i = 0; i < 8; i++) tower.push(P(B(0.35, 0.4, 0.3), '#8a8a84', { x: 1.25, y: 4.15, around: (i / 8) * Math.PI * 2 }));
  D.tower = { tall: true, collide: 55, parts: tower };
  // A war banner: heavy cloth in folds on a cross bar, a gold border, the pale star of the Syndicate, a tail cut by many winds.
  const fold = (z, y) => 0.05 * Math.sin(z * 17 + y * 1.4) * (0.35 + 0.65 * clamp((2.5 - y) / 1.6, 0, 1)) + 0.02 * Math.sin(z * 31 + y * 5);
  const sheet = (z0, z1, y0, y1, nz, ny, off, cut = 0) => { // both sides, z0..z1 wide, hanging from y1 to y0
    const pos = [], idx = []; for (const s of [1, -1]) { const b = pos.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) { const z = mix(z0, z1, i / nz), m = (z - 0.42) / 0.36, low = y0 + cut * (1 - Math.abs(m)) + (cut ? 0.05 * Math.sin(z * 41) : 0), y = mix(low, y1, j / ny); pos.push(fold(z, y) + s * off, y, z); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = b + j * (nz + 1) + i, c = a + 1, d = a + nz + 1, e = d + 1; if (s > 0) idx.push(a, d, c, c, d, e); else idx.push(a, c, d, c, e, d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const star = () => { const pos = [], n = 16; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const p = k => { const a = k / n * TAU + Math.PI / 2, r = k % 2 ? 0.055 : k % 4 ? 0.12 : 0.21, z = 0.42 + Math.cos(a) * r, y = 1.86 + Math.sin(a) * r; return [fold(z, y) + s * 0.016, y, z]; }, c = [fold(0.42, 1.86) + s * 0.016, 1.86, 0.42]; pos.push(...c, ...(s > 0 ? [...p(i + 1), ...p(i)] : [...p(i), ...p(i + 1)])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g; };
  D.banner = { collide: 0, parts: [P(C(0.035, 0.05, 2.9, 7), '#3a2a1e', { y: 1.45 }), P(C(0.022, 0.022, 0.86, 6), '#3a2a1e', { y: 2.56, z: 0.4, rx: Math.PI / 2 }), P(sheet(0.06, 0.78, 0.95, 2.54, 22, 9, 0.006, 0.3), '#8e2020'),
    P(THREE.BufferGeometryUtils.mergeBufferGeometries([sheet(0.06, 0.12, 1.0, 2.54, 3, 9, 0.011), sheet(0.72, 0.78, 1.0, 2.54, 3, 9, 0.011), sheet(0.06, 0.78, 2.4, 2.47, 22, 1, 0.011)]), '#c89a3c'), P(star(), '#e6d8b8'), P(S(0.06, 8, 6), '#d8a848', { y: 2.95 })] };
  D.lava = { collide: 0, shadow: false, hazard: 'lava', hazardRadius: 52, parts: [P(C(1.4, 1.4, 0.04, 18), '#ff6a1a', { y: 0.02, basic: true }), P(C(0.75, 0.75, 0.05, 14), '#ffc04a', { y: 0.03, x: -0.2, basic: true }), P(C(1.55, 1.55, 0.02, 18), '#2a1a16', { y: 0.01 })] };
  // --- Ancient ruins ---
  D.pillar = { tall: true, collide: 18, parts: [P(stoneCyl(0.35, 0.4, 3.2, 18, 0.025, 21), '#c2b9a2', { y: 1.6, rough: 0.92 }), P(stoneBox(0.95, 0.25, 0.95, 0.05, 22), '#aaa18a', { y: 3.3, rough: 0.92 }), P(stoneBox(1.0, 0.2, 1.0, 0.05, 23), '#aaa18a', { y: 0.1, rough: 0.92 }), P(B(0.06, 1.2, 0.06), '#5ff0ff', { y: 1.8, z: 0.38, basic: true })] };
  D.arch = { tall: true, collide: 20, parts: [P(stoneBox(0.6, 3.2, 0.6, 0.03, 24), '#b2a991', { x: -1.2, y: 1.6, rough: 0.92 }), P(stoneBox(0.6, 3.2, 0.6, 0.03, 25), '#b2a991', { x: 1.2, y: 1.6, rough: 0.92 }), P(stoneBox(3.1, 0.6, 0.7, 0.025, 26), '#a29a82', { y: 3.4, rough: 0.92 }), P(B(1.6, 0.06, 0.06), '#5ff0ff', { y: 3.1, z: 0.36, basic: true })] };
  D.rune_stone = { collide: 16, parts: [P(stoneBox(0.7, 1.3, 0.3, 0.06, 27), '#76766e', { y: 0.65, rz: 0.06, rough: 0.95 }), P(B(0.3, 0.06, 0.02), '#5ff0ff', { y: 0.9, z: 0.16, basic: true }), P(B(0.06, 0.4, 0.02), '#5ff0ff', { y: 0.6, z: 0.16, basic: true }), P(B(0.25, 0.06, 0.02), '#5ff0ff', { y: 0.35, z: 0.16, basic: true })] };
  D.obelisk = { tall: true, collide: 22, parts: [P(B(1.2, 0.3, 1.2), '#a89878', { y: 0.15 }), P(stoneCyl(0.3, 0.5, 4.2, 4, 0.02, 28), '#c2b28a', { y: 2.4, ry: Math.PI / 4, rough: 0.9 }), P(K(0.32, 0.6, 4), '#ffd23a', { y: 4.8, ry: Math.PI / 4, basic: true })] };
  // Black claws of rock that lean together over a glowing heart.
  const claw = (r, h, bend, seed) => { const g = sculpt(new THREE.ConeGeometry(r, h, 9, 9), 0.13, 3.1, seed), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = (q.getY(i) + h / 2) / h; q.setX(i, q.getX(i) + bend * k * k); } g.computeVertexNormals(); return g; };
  D.void_spire = { tall: true, collide: 16, parts: [P(claw(0.42, 3.5, 0.75, 31), '#1a161c', { x: -0.3, y: 1.7, rough: 0.6 }), P(claw(0.32, 2.3, 0.6, 32), '#1c181e', { x: 0.42, y: 1.1, z: 0.12, ry: 2.6, rough: 0.6 }), P(claw(0.24, 1.4, 0.45, 33), '#18141a', { x: 0.05, y: 0.65, z: -0.42, ry: 4.5, rough: 0.6 }),
    P(new THREE.OctahedronGeometry(0.13).scale(0.8, 2.2, 0.8), '#5a2a9a', { x: 0.1, y: 1.15, z: 0.05, basic: true }), P(claw(0.07, 0.7, 0.12, 34), '#2a1a3a', { x: 0.2, y: 0.3, z: -0.2, rz: -0.3, basic: true })] };
  // --- Tech and scrap ---
  const scrap = [P(B(1.2, 0.5, 0.9), '#6a5a4a', { y: 0.25, ry: 0.4 }), P(B(0.6, 0.4, 0.6), '#8a8070', { x: 0.5, y: 0.6, ry: 1.1, rz: 0.3 }), P(C(0.15, 0.15, 1.4, 6), '#5a5a60', { x: -0.4, y: 0.5, rz: 1.1 }), P(new THREE.TorusGeometry(0.3, 0.07, 5, 10), '#3a3a3a', { x: 0.2, y: 0.25, z: 0.6, rx: 1.2 })];
  D.scrap_pile = { collide: 26, parts: scrap };
  D.wreck = { tall: true, collide: 34, parts: [P(B(1.4, 1.2, 2.4), '#5a5f6a', { y: 0.55, rz: 0.25, ry: 0.3 }), P(B(0.4, 1.6, 0.4), '#4a4f58', { x: 0.9, y: 0.9, rz: -0.5 }), P(B(0.5, 0.12, 0.06), '#ff6a1a', { y: 0.9, z: 1.22, basic: true }), P(C(0.3, 0.3, 0.8, 8), '#3a3e46', { x: -0.6, y: 1.2, rx: 1.2 })] };
  D.antenna = { tall: true, collide: 12, parts: [P(C(0.06, 0.12, 4.2, 6), '#7a7f8a', { y: 2.1 }), P(B(0.9, 0.06, 0.06), '#7a7f8a', { y: 3.4 }), P(B(0.6, 0.06, 0.06), '#7a7f8a', { y: 3.0 }), P(S(0.1, 6, 4), '#ff3a3a', { y: 4.25, basic: true }), P(C(0.5, 0.6, 0.2, 8), '#4a4f58', { y: 0.1 })] };
  D.neon_lamp = { collide: 8, parts: [P(C(0.05, 0.08, 2.4, 6), '#3a3e46', { y: 1.2 }), P(B(0.5, 0.06, 0.08), '#3a3e46', { x: 0.2, y: 2.4 }), P(B(0.4, 0.08, 0.16), '#ffd9a0', { x: 0.35, y: 2.34, basic: true })] };
  D.cryo_tank = { tall: true, collide: 20, parts: [P(C(0.5, 0.55, 0.3, 12), '#5a6a7a', { y: 0.15 }), P(C(0.45, 0.45, 1.8, 12), '#8fe9ff', { y: 1.2, opacity: 0.55 }), P(C(0.5, 0.5, 0.25, 12), '#5a6a7a', { y: 2.2 }), P(C(0.2, 0.2, 1.2, 8), '#bff8ff', { y: 1.2, basic: true })] };
  D.solar_panel = { collide: 18, parts: [P(C(0.05, 0.05, 1.0, 5), '#5a5f6a', { y: 0.5 }), P(B(1.4, 0.05, 0.9), '#1a2a5a', { y: 1.05, rx: -0.5 }), P(B(1.46, 0.03, 0.95), '#7a7f8a', { y: 1.02, rx: -0.5 })] };
  D.hex_crate = { collide: 16, parts: [P(B(0.8, 0.7, 0.8), '#4a505a', { y: 0.35 }), P(B(0.83, 0.08, 0.83), '#b8863a', { y: 0.5 }), P(B(0.6, 0.55, 0.6), '#4a505a', { x: 0.2, y: 0.97, ry: 0.6 })] };
  D.barrier = { collide: 0, parts: [P(B(1.8, 0.8, 0.3), '#5a5f6a', { y: 0.4 }), P(B(1.8, 0.1, 0.32), '#c8862e', { y: 0.65 }), P(B(0.3, 1.0, 0.36), '#3a3e46', { x: -0.9, y: 0.5 }), P(B(0.3, 1.0, 0.36), '#3a3e46', { x: 0.9, y: 0.5 })] };
  D.pod = { collide: 22, parts: [P(S(0.8, 12, 10), '#c8ccd6', { y: 0.5, sz: 1.4, rx: 0.4 }), P(S(0.4, 10, 8), '#5ff0ff', { y: 0.75, z: 0.55, opacity: 0.6 }), P(C(1.2, 1.4, 0.15, 12), '#5a5a5a', { y: 0.05 })] };
  // Surface detail: stone for ruins and rocks, bark for trunks, leaves for foliage, metal for tech.
  const STONE = ['void_spire', 'pillar', 'arch', 'rune_stone', 'obelisk', 'tombstone', 'rock', 'tower', 'skull'];
  const TECH = ['scrap_pile', 'wreck', 'antenna', 'neon_lamp', 'cryo_tank', 'solar_panel', 'hex_crate', 'barrier', 'pod', 'barrel'];
  const BARK = ['#5b4331', '#4e3523', '#4f4336', '#8a6e52', '#6b4a2a', '#5a3a22', '#3a2a1e'];
  for (const name in D) for (const part of D[name].parts) {
    const m = part.material;
    if (part.inst || part.leaves || !m.isMeshStandardMaterial || m.transparent) continue;
    const hex = '#' + m.color.getHexString();
    let tex = null, metalLook = false;
    if (part.shade === 'foliage' && !STONE.includes(name)) tex = BARK.includes(hex) ? 'bark' : hex.startsWith('#e') || hex.startsWith('#f') ? 'stone' : 'leaf';
    else if (STONE.includes(name)) tex = 'stone';
    else if (BARK.includes(hex)) tex = 'bark';
    else if (TECH.includes(name)) { tex = 'metal'; metalLook = true; }
    if (!tex) continue;
    const key = `${hex}|decor|${tex}|${m.roughness}|${m.vertexColors}`;
    const nm = typeof surfaceNormal === 'function' ? surfaceNormal(tex) : null;
    part.material = MAT_CACHE[key] || (MAT_CACHE[key] = Object.assign(m.clone(), { map: surfaceTexture(tex) }, nm ? { normalMap: nm } : {}));
    if (metalLook && !part.material.userData.painted) { part.material.userData = { painted: true }; part.material.metalness = 0.15; part.material.roughness = 0.6; part.material.color.lerp(new THREE.Color('#8d8a80'), 0.25).multiplyScalar(1.35); } // painted metal: bare metal in a dark sky is a black hole
  }
  return D;
}
