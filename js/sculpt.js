// Sculpted creatures. Each body is described as soft shapes attached to bones; the shapes melt into one another
// (a signed distance field), and the surface is turned into ONE smooth skinned mesh with baked shading.
// So a creature costs one draw call instead of thirty, has no visible joints, and bends properly.
// The first half is the sculpting tool, the second half moves the bodies. The bodies themselves are in creatures.js.

const SCULPTS = {};            // finished geometry by body name
const SC_STEP = 4;             // grid points per block side (blocks far from the surface are skipped)

class Sculpt {
  constructor(cell = 0.022, soft = 0.07) {
    this.cell = cell * 1.1; this.soft = soft; // soft: how far (m) a joint's bend spreads over the skin
    this.prims = []; this.bones = []; this.index = {};
    this.paint('#888888');
  }
  // A joint at a rest position in the body's own space (metres; faces +Z, right-hand side is -X).
  bone(name, x, y, z, parent = null) {
    this.index[name] = this.bones.length;
    this.bones.push({ name, p: [x, y, z], parent: parent === null ? -1 : this.index[parent] });
    return this;
  }
  at(name) { return this.bones[this.index[name]].p; }
  get last() { return this.prims[this.prims.length - 1]; } // its .far says what the light version makes of it: 'gone' or 'dot' (a ball at least one block thick)
  // Paint used by the shapes that follow. glow: gives off light. detail: strength of the surface pattern.
  paint(color, { rough = 0.7, metal = 0, glow = 0, detail = 1 } = {}) {
    const c = new THREE.Color(color);
    this.look = [c.r, c.g, c.b, rough, metal, glow, detail];
    return this;
  }
  add(t, bone, k, cut, f, rot) {
    let m = null;
    if (rot) { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])).transpose().elements; m = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]]; }
    this.prims.push({ t, b: this.index[bone], k, cut, m, look: this.look, x: f[0], y: f[1], z: f[2], a: f[3], c: f[4], d: f[5], e: f[6], g: f[7] });
    return this;
  }
  // A limb from a to b, thick ra at a and rb at b.
  limb(bone, a, b, ra, rb = ra, k = 0.04, cut = false) { return this.add(0, bone, k, cut, [a[0], a[1], a[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], ra, rb]); }
  ball(bone, p, r, k = 0.04, rot = null, cut = false) { return this.add(1, bone, k, cut, [p[0], p[1], p[2], r[0] ?? r, r[1] ?? r, r[2] ?? r, 0, 0], rot); }
  block(bone, p, h, round = 0.02, k = 0.01, rot = null, cut = false) { return this.add(2, bone, k, cut, [p[0], p[1], p[2], h[0] - round, h[1] - round, h[2] - round, round, 0], rot); }
  // A disc or barrel along its own Y axis (rotate it with rot).
  drum(bone, p, r, h, round = 0.01, k = 0.01, rot = null, cut = false) { return this.add(3, bone, k, cut, [p[0], p[1], p[2], r - round, h - round, 0, round, 0], rot); }
  hoop(bone, p, R0, r, k = 0.01, rot = null) { return this.add(4, bone, k, false, [p[0], p[1], p[2], R0, r, 0, 0, 0], rot); }
  // Cut only the shape added last (a visor opening in a helmet must not cut the head inside it).
  carve(f) { const n = this.prims.length; f(this); const own = this.prims.splice(n); this.prims[n - 1].own = own; return this; }
  cutBlock(bone, p, h, round = 0.01, k = 0.01, rot = null) { return this.block(bone, p, h, round, k, rot, true); }
  cutBall(bone, p, r, k = 0.02, rot = null) { return this.ball(bone, p, r, k, rot, true); }
}

function primDist(q, x, y, z) {
  let d = primRaw(q, x, y, z);
  if (q.own) for (const c of q.own) d = Math.max(d, -primRaw(c, x, y, z));
  return d;
}
function primRaw(q, x, y, z) {
  let px = x - q.x, py = y - q.y, pz = z - q.z;
  const m = q.m;
  if (m) { const a = m[0] * px + m[3] * py + m[6] * pz, b = m[1] * px + m[4] * py + m[7] * pz, c = m[2] * px + m[5] * py + m[8] * pz; px = a; py = b; pz = c; }
  switch (q.t) {
    case 0: {
      const l = q.a * q.a + q.c * q.c + q.d * q.d;
      let h = l > 0 ? (px * q.a + py * q.c + pz * q.d) / l : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
      px -= q.a * h; py -= q.c * h; pz -= q.d * h;
      return Math.sqrt(px * px + py * py + pz * pz) - (q.e + (q.g - q.e) * h);
    }
    case 1: {
      const ax = px / q.a, ay = py / q.c, az = pz / q.d, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
      if (k0 < 1e-4) return -Math.min(q.a, q.c, q.d);
      const bx = ax / q.a, by = ay / q.c, bz = az / q.d;
      return k0 * (k0 - 1) / Math.sqrt(bx * bx + by * by + bz * bz);
    }
    case 2: {
      const ax = Math.abs(px) - q.a, ay = Math.abs(py) - q.c, az = Math.abs(pz) - q.d;
      const mx = ax > 0 ? ax : 0, my = ay > 0 ? ay : 0, mz = az > 0 ? az : 0;
      return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(ax, ay, az), 0) - q.e;
    }
    case 3: {
      const ax = Math.sqrt(px * px + pz * pz) - q.a, ay = Math.abs(py) - q.c;
      const mx = ax > 0 ? ax : 0, my = ay > 0 ? ay : 0;
      return Math.sqrt(mx * mx + my * my) + Math.min(Math.max(ax, ay), 0) - q.e;
    }
    default: {
      const ax = Math.sqrt(px * px + pz * pz) - q.a;
      return Math.sqrt(ax * ax + py * py) - q.c;
    }
  }
}
function fieldAt(list, x, y, z) {
  let d = 1e3;
  for (let i = 0; i < list.length; i++) {
    const q = list[i], e = primDist(q, x, y, z), k = q.k;
    if (q.cut) {
      const h = Math.max(k - Math.abs(d + e), 0) / k;
      d = Math.max(d, -e) + h * h * k * 0.25;
    } else {
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
  }
  return d;
}

// Turn the shapes into a mesh (naive surface nets on a sparse grid). It pauses regularly (yield), so the work can be spread
// over many frames. It only uses the functions above and plain numbers: the same code runs in a worker, beside the game.
function* sculptArrays(P, nb, c, soft, reach, fine = c) { // fine: the cell of the full version; the light version must look for worn edges just as deep, or every thin plate counts as one edge and turns white (mood)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of P) {
    if (q.cut) continue;
    const r = q.t === 0 ? Math.max(q.e, q.g) : q.t === 1 ? Math.max(q.a, q.c, q.d) : q.t === 2 ? Math.hypot(q.a, q.c, q.d) + q.e : q.t === 3 ? Math.hypot(q.a, q.c) + q.e : q.a + q.c;
    const ends = q.t === 0 ? [[q.x, q.y, q.z], [q.x + q.a, q.y + q.c, q.z + q.d]] : [[q.x, q.y, q.z]];
    for (const p of ends) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); }
  }
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i] + c * 6) / c / SC_STEP) * SC_STEP + 1), O = lo.map(v => v - c * 3);
  const [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  const bx = Math.ceil(nx / SC_STEP), by = Math.ceil(ny / SC_STEP), bz = Math.ceil(nz / SC_STEP), lists = new Array(bx * by * bz);
  const Rb = c * SC_STEP * 0.5 * 1.7321 * 1.45;
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) { yield; for (let I = 0; I < bx; I++) {
    const X = O[0] + (I + 0.5) * SC_STEP * c, Y = O[1] + (J + 0.5) * SC_STEP * c, Z = O[2] + (K + 0.5) * SC_STEP * c;
    const near = P.filter(q => primDist(q, X, Y, Z) < Rb * 3.2 + q.k), dc = fieldAt(near, X, Y, Z), on = Math.abs(dc) < Rb * 1.25;
    if (on) lists[I + bx * (J + by * K)] = near;
    for (let k = K * SC_STEP; k < Math.min(nz, (K + 1) * SC_STEP); k++) for (let j = J * SC_STEP; j < Math.min(ny, (J + 1) * SC_STEP); j++) for (let i = I * SC_STEP; i < Math.min(nx, (I + 1) * SC_STEP); i++)
      F[id(i, j, k)] = on ? fieldAt(near, O[0] + i * c, O[1] + j * c, O[2] + k * c) : dc;
  } }
  const pos = [], cellV = new Map(), idx = [];
  const listAt = (x, y, z) => lists[clamp(Math.floor((x - O[0]) / c / SC_STEP), 0, bx - 1) + bx * (clamp(Math.floor((y - O[1]) / c / SC_STEP), 0, by - 1) + by * clamp(Math.floor((z - O[2]) / c / SC_STEP), 0, bz - 1))];
  for (let k = 0; k < nz - 1; k++) { yield; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0, o = id(i, j, k);
    const v0 = F[o], v1 = F[o + 1], v2 = F[o + nx], v3 = F[o + nx + 1], o2 = o + nx * ny, v4 = F[o2], v5 = F[o2 + 1], v6 = F[o2 + nx], v7 = F[o2 + nx + 1];
    mask = (v0 < 0) + (v1 < 0) + (v2 < 0) + (v3 < 0) + (v4 < 0) + (v5 < 0) + (v6 < 0) + (v7 < 0);
    if (mask === 0 || mask === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    const E = (a, b, x, y, z, ax) => { if ((a < 0) === (b < 0)) return; const t = a / (a - b); sx += x + (ax === 0 ? t : 0); sy += y + (ax === 1 ? t : 0); sz += z + (ax === 2 ? t : 0); n++; };
    E(v0, v1, 0, 0, 0, 0); E(v2, v3, 0, 1, 0, 0); E(v4, v5, 0, 0, 1, 0); E(v6, v7, 0, 1, 1, 0);
    E(v0, v2, 0, 0, 0, 1); E(v1, v3, 1, 0, 0, 1); E(v4, v6, 0, 0, 1, 1); E(v5, v7, 1, 0, 1, 1);
    E(v0, v4, 0, 0, 0, 2); E(v1, v5, 1, 0, 0, 2); E(v2, v6, 0, 1, 0, 2); E(v3, v7, 1, 1, 0, 2);
    cellV.set(o, pos.length / 3);
    pos.push(O[0] + (i + sx / n) * c, O[1] + (j + sy / n) * c, O[2] + (k + sz / n) * c);
  } }
  const strides = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) { yield; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k), a = F[o] < 0;
    for (let ax = 0; ax < 3; ax++) {
      if ((F[o + strides[ax]] < 0) === a) continue;
      const u = strides[(ax + 1) % 3], w = strides[(ax + 2) % 3];
      const A = cellV.get(o - u - w), B = cellV.get(o - w), C = cellV.get(o), D = cellV.get(o - u);
      if (A === undefined || B === undefined || C === undefined || D === undefined) continue;
      if (a) idx.push(A, B, C, A, C, D); else idx.push(A, C, B, A, D, C);
    }
  } }
  const n = pos.length / 3, nor = new Int16Array(n * 4), col = new Float32Array(n * 3), surf = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), h = c * 0.6;
  const db = new Float32Array(nb);
  for (let v = 0; v < n; v++) {
    if (v % 120 === 0) yield;
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const L = listAt(x, y, z) || P;
    let gx, gy, gz;
    for (let it = 0; it < 2; it++) {
      const a = fieldAt(L, x + h, y - h, z - h), b = fieldAt(L, x - h, y - h, z + h), e = fieldAt(L, x - h, y + h, z - h), f = fieldAt(L, x + h, y + h, z + h);
      gx = a - b - e + f; gy = -a - b + e + f; gz = -a + b - e + f;
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (it === 0) { const d = clamp(fieldAt(L, x, y, z), -c, c); x -= gx * d; y -= gy * d; z -= gz * d; }
    }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    nor[v * 4] = gx * 32767; nor[v * 4 + 1] = gy * 32767; nor[v * 4 + 2] = gz * 32767;
    // Baked shading in the folds, and worn edges where the surface bends sharply outwards.
    let occ = 0;
    for (const [s0, w] of [[0.03, 1.1], [0.07, 0.75], [0.14, 0.5]]) { const s = s0 * reach; occ += Math.max(0, s - fieldAt(L, x + gx * s, y + gy * s, z + gz * s)) / s * w; }
    const ao = clamp(1 - occ * 0.42, 0.22, 1), e0 = fine * 1.6, edge = clamp((fieldAt(L, x - gx * e0, y - gy * e0, z - gz * e0) + e0) / e0 * 1.5 - 0.08, 0, 1);
    // Paint: the nearest shape, with a narrow blend; bones: every near joint, with a wide one.
    let best = 1e9; db.fill(1e9);
    const look = [0, 0, 0, 0, 0, 0, 0]; let wsum = 0;
    for (const q of L) { if (q.cut) continue; q.now = primDist(q, x, y, z); if (q.now < best) best = q.now; if (q.now < db[q.b]) db[q.b] = q.now; }
    for (const q of L) { if (q.cut) continue; const w = Math.max(0, 1 - (q.now - best) / (c * 0.9)); if (w > 0) { wsum += w; for (let i = 0; i < 7; i++) look[i] += q.look[i] * w; } }
    for (let i = 0; i < 7; i++) look[i] /= wsum || 1;
    const lit = look[5] > 0.05 ? 1 : ao;
    col[v * 3] = look[0] * lit; col[v * 3 + 1] = look[1] * lit; col[v * 3 + 2] = look[2] * lit;
    surf[v * 4] = Math.round(clamp(look[3], 0, 1) * 255); surf[v * 4 + 1] = Math.round(clamp(look[4], 0, 1) * 255); surf[v * 4 + 2] = Math.round(clamp(look[5] / 8, 0, 1) * 255); surf[v * 4 + 3] = Math.round(clamp(edge * look[6] / 4 + 0.5, 0, 1) * 254);
    const ws = [];
    for (let b = 0; b < db.length; b++) { const w = 1 - (db[b] - best) / soft; if (w > 0) ws.push([w * w, b]); }
    ws.sort((a, b) => b[0] - a[0]);
    let t = 0; for (let i = 0; i < Math.min(4, ws.length); i++) t += ws[i][0];
    let left = 255; for (let i = Math.min(4, ws.length) - 1; i >= 0; i--) { const w = i ? Math.round(ws[i][0] / t * 255) : left; left -= w; si[v * 4 + i] = ws[i][1]; sw[v * 4 + i] = w; }
  }
  return { pos: new Float32Array(pos), nor, col, surf, si, sw, idx: n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx) };
}
function sculptGeometry(A) {
  const g = new THREE.BufferGeometry(), B = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
  B('position', A.pos, 3); B('normal', A.nor, 4, true); B('color', A.col, 3); B('surf', A.surf, 4, true); B('skinIndex', A.si, 4); B('skinWeight', A.sw, 4, true);
  g.setIndex(new THREE.BufferAttribute(A.idx, 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius *= 1.6;
  return g;
}

// ---------- Beside the game ----------
// One or two workers do the sculpting, so new bodies never cost a frame. If the browser does not allow them (or a body is
// needed at once), the same work happens in the main program. "name~" is the light version of a body, for the distance.
const SC_WORKERS = { list: null, asked: new Set(), turn: 0 };
function sculptWorkers() {
  if (SC_WORKERS.list) return SC_WORKERS.list;
  SC_WORKERS.list = [];
  try {
    const code = `const clamp = ${clamp}; const SC_STEP = ${SC_STEP}; ${primDist} ${primRaw} ${fieldAt} ${sculptArrays}
      onmessage = e => { const q = e.data, w = sculptArrays(q.P, q.nb, q.c, q.soft, q.reach, q.fine); let r; do r = w.next(); while (!r.done); const A = r.value; postMessage({ name: q.name, A }, Object.values(A).map(a => a.buffer)); };`;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    for (let i = 0; i < ((navigator.hardwareConcurrency || 2) >= 6 ? 2 : 1); i++) {
      const w = new Worker(url);
      w.onmessage = e => keepSculpt(e.data.name, e.data.A);
      w.onerror = () => { SC_WORKERS.list = []; SC_WORKERS.asked.clear(); };
      SC_WORKERS.list.push(w);
    }
  } catch (e) { SC_WORKERS.list = []; }
  return SC_WORKERS.list;
}
const SC_LOW = 2.3; // the light version has blocks this much larger
function sculptPlan(name) {
  const def = BODIES[name], S = Object.assign(new Sculpt(def.cell, def.soft), { reach: def.reach || 1 }), rig = def.sculpt(S) || {};
  return { def, S, rig };
}
const SC_PLANS = {}, planOf = name => SC_PLANS[name] || (SC_PLANS[name] = sculptPlan(name));
function keepSculpt(name, A) {
  const low = name.endsWith('~'), base = low ? name.slice(0, -1) : name, w = planOf(base);
  SC_WORKERS.asked.delete(name); delete SC_OPEN[name];
  if (low) { SC_LIGHT[base] = sculptGeometry(A); return; }
  if (!SCULPTS[base]) SCULPTS[base] = { geometry: sculptGeometry(A), bones: w.S.bones, rig: w.rig, def: w.def };
}
const SC_LIGHT = {}; // light versions by name
function askSculpt(name) {
  const W = sculptWorkers(), low = name.endsWith('~'), base = low ? name.slice(0, -1) : name;
  if (!W.length || !BODIES[base]) return false;
  if ((low ? SC_LIGHT[base] : SCULPTS[base]) || SC_WORKERS.asked.has(name)) return true;
  const { S } = planOf(base);
  SC_WORKERS.asked.add(name);
  // LIGHT: on the coarse grid a shaft thinner than a block vanishes (the crossed spears of the armoury): standing things get it just thick enough to stay.
  const c = S.cell * (low ? SC_LOW : 1), thin = q => { if (low && q.far === 'dot') return { a: Math.max(q.a, c * 0.95), c: Math.max(q.c, c * 0.95), d: Math.max(q.d, c * 0.95) }; const r = Math.max(q.e, q.g); return low && S.bones.length === 1 && q.t === 0 && !q.cut && r > 0 && r < c * 0.6 ? { e: q.e * c * 0.6 / r, g: q.g * c * 0.6 / r } : null; };
  W[SC_WORKERS.turn++ % W.length].postMessage({ name, P: S.prims.filter(q => !low || q.far !== 'gone').map(q => ({ ...q, now: 0, ...thin(q) })), nb: S.bones.length, c, soft: S.soft, reach: S.reach, fine: S.cell });
  return true;
}
// Far away the light version is drawn. size: metres of the thing itself.
const LODS = Object.assign([], { tick: 0 });
function lodFor(m, name, size) { LODS.push({ m, name, at: name === 'armory' ? 24 : 7 + size * 3.2, hi: m.geometry, lost: 0 }); return m; } // LIGHT: the armoury keeps its fine body longer, its coarse one has bronze where the dark screen and shield are
function updateLods() {
  const c = R.camera.position, k = gfxLevel().near * (G.cine ? 1.6 : 1);
  const town = GFX.quality === 'light' && !!G.planet && G.planet.id === 'earth'; // the wet streets of Limoges by night, where many people stand; under the sun of the other worlds one would miss their shadows
  if (++LODS.tick % 120 === 0) for (let i = LODS.length - 1; i >= 0; i--) { let o = LODS[i].m; while (o.parent) o = o.parent; if (o !== R.scene && ++LODS[i].lost > 2) { if (LODS[i].sh) LODS[i].sh.visible = true; LODS.splice(i, 1); } }
  for (const l of LODS) {
    const e = l.m.matrixWorld.elements, d = Math.hypot(e[12] - c.x, e[14] - c.z), far = d > l.at * k, lo = l.lo || SC_LIGHT[l.name];
    if (!lo) { if (far) askSculpt(l.name + '~'); else if (l.name && l.m.castShadow && !SC_WORKERS.asked.size) askSculpt(l.name + '~'); continue; } // close by it is only wanted for the shadow: after everything else
    l.m.geometry = far ? (town && d > 8 && lo.userData.base ? (d > (l.m.geometry === lo.userData.speck ? 23 : 25) ? folkSpeck(lo) : folkAfar(lo)) : lo) : l.hi; // js/folk.js: fewer corners, no lining
    if (l.sh) l.sh.visible = d < 8 || !town || earthNow() > 0.5; /* the morning after has a sun */ // Light: only people near the camera throw a shadow; it cost two more calls each, at any distance
  }
}
// Nobody sees in a shadow how fine a body is: while the shadows are drawn, everybody wears the light version, if it is there. The picture itself keeps the fine one, and there is no further call.
function shadowBodies(draw) {
  const worn = []; for (const l of LODS) { const lo = l.lo || SC_LIGHT[l.name]; if (lo && l.m.castShadow && l.m.geometry !== lo) { worn.push(l.m, l.m.geometry); l.m.geometry = lo; } }
  try { draw(); } finally { for (let i = 0; i < worn.length; i += 2) worn[i].geometry = worn[i + 1]; }
}

// ---------- Surfaces ----------
// One shader for every body; "hide" picks the fine pattern drawn into the relief.
const SC_NOISE = `
  float scH(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float scN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(scH(i), scH(i + vec3(1, 0, 0)), f.x), mix(scH(i + vec3(0, 1, 0)), scH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(scH(i + vec3(0, 0, 1)), scH(i + vec3(1, 0, 1)), f.x), mix(scH(i + vec3(0, 1, 1)), scH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  vec2 scCell(vec3 p) { vec3 i = floor(p), f = fract(p), s = floor(f - 0.5); float a = 9.0, b = 9.0; // the eight cells round the point: the other nineteen are too far away to matter
    for (int x = 0; x <= 1; x++) for (int y = 0; y <= 1; y++) for (int z = 0; z <= 1; z++) { vec3 g = vec3(x, y, z) + s; vec3 r = g + 0.5 + 0.38 * (vec3(scH(i + g), scH(i + g + 7.0), scH(i + g + 13.0)) - 0.5) * 2.0 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return sqrt(vec2(a, b)); }
`;
const SC_HIDES = {
  // relief(p): height; then lines that change colour, roughness or light. q = rest position in metres.
  metal: { bump: 0.004, relief: 'float n = scN(q * 9.0); vec3 pl = abs(fract(q * vec3(3.1, 3.7, 3.3) + 0.17) - 0.5); float seam = smoothstep(0.018, 0.004, min(pl.y, pl.z)); h = -seam * 0.9 + scN(q * 60.0) * 0.12 + n * 0.25;',
    paint: `float grime = smoothstep(0.35, 0.8, scN(q * 5.0) * 0.65 + scN(q * 19.0) * 0.35), chip = smoothstep(0.35, 0.62, vSurf.w * 1.25 + (scN(q * 38.0) - 0.5) * 0.9);
      diffuseColor.rgb *= mix(1.0, 0.5, grime * 0.75) * (1.0 - seam * 0.6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.4, 0.38), chip * (1.0 - step(0.05, vSurf.z)));
      if (vSurf.z < 0.05) { float g0 = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(vec3(g0), diffuseColor.rgb, 0.66) * 0.82; roughnessFactor = max(roughnessFactor, 0.46); } // sun-bleached paint, not plastic
      metalnessFactor = mix(metalnessFactor, 0.85, chip); roughnessFactor = clamp(mix(roughnessFactor + grime * 0.25, 0.38, chip), 0.1, 1.0);` },
  scales: { bump: 0.007, relief: 'vec2 ce = scCell(q * vec3(24.0, 20.0, 20.0)); h = smoothstep(0.02, 0.35, ce.y - ce.x);', paint: 'diffuseColor.rgb *= (0.62 + 0.5 * h) * (0.8 + 0.4 * scN(q * 6.0)); roughnessFactor = mix(0.85, roughnessFactor, h);' },
  fur: { bump: 0.012, relief: 'h = scN(q * vec3(46.0, 11.0, 34.0)) * 0.7 + scN(q * vec3(95.0, 20.0, 70.0)) * 0.4;', paint: 'diffuseColor.rgb *= 0.5 + 0.85 * h * (0.75 + 0.5 * scN(q * 4.0));' },
  hide: { bump: 0.004, relief: 'h = scN(q * 24.0) * 0.6 + scN(q * 58.0) * 0.4;', paint: 'diffuseColor.rgb *= 0.72 + 0.5 * scN(q * 7.0) * (0.6 + h * 0.6);' },
  bone: { bump: 0.0035, relief: 'h = scN(q * vec3(40.0, 14.0, 40.0)) * 0.7 + scN(q * 90.0) * 0.3;', paint: 'diffuseColor.rgb *= mix(vec3(0.5, 0.38, 0.26), vec3(1.0), smoothstep(0.15, 0.6, scN(q * 8.0) * 0.6 + h * 0.5));' },
  rock: { bump: 0.02, relief: 'vec2 ce = scCell(q * 4.4 + scN(q * 7.0) * 0.4); float crack = smoothstep(0.09, 0.015, ce.y - ce.x); h = scN(q * 13.0) * 0.6 + scN(q * 34.0) * 0.3 - crack * 0.9;',
    paint: 'diffuseColor.rgb *= (0.6 + 0.7 * scN(q * 9.0)) * (1.0 - crack * 0.6); totalEmissiveRadiance += veins * crack * smoothstep(0.38, 0.66, scN(q * 3.1 + 4.0)) * (1.1 + 0.5 * sin(scT * 2.2 + q.y * 5.0));' },
  ice: { bump: 0.02, relief: 'vec2 ce = scCell(q * 3.2); float crack = smoothstep(0.1, 0.0, ce.y - ce.x); h = ce.x * 1.1 + scN(q * 30.0) * 0.12;',
    paint: `float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.0); diffuseColor.rgb = mix(diffuseColor.rgb * 0.62, vec3(0.86, 0.95, 1.0), clamp(vSurf.w * 0.8 + crack * 0.35 + smoothstep(0.3, 0.9, normal.y) * 0.2, 0.0, 1.0));
      roughnessFactor = mix(0.14, 0.5, scN(q * 6.0)); totalEmissiveRadiance += veins * (fr * 0.5 + crack * 0.16 + 0.05);` },
  chitin: { bump: 0.004, relief: 'h = scN(q * vec3(16.0, 50.0, 16.0)) * 0.6;', paint: 'float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); diffuseColor.rgb *= 0.65 + 0.6 * scN(q * 6.0); diffuseColor.rgb += veins * fr * 0.5; roughnessFactor *= 0.7 + 0.5 * h;' },
  gel: { bump: 0.004, relief: 'h = scN(q * 9.0 + scT * 0.5);', paint: 'float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 1.6); totalEmissiveRadiance += diffuseColor.rgb * (0.25 + fr * 0.9 + 0.5 * smoothstep(0.55, 0.8, scN(q * 7.0 - vec3(0.0, scT * 0.4, 0.0)))); diffuseColor.rgb *= 0.5; roughnessFactor = 0.08;' },
};
// Buildings and ships are sculpted small and scaled up: finer grain, less wear, big plates or blocks.
SC_HIDES.plate = { bump: 0.004, relief: SC_HIDES.metal.relief.replace('vec3(3.1, 3.7, 3.3)', 'vec3(2.2, 3.4, 2.6)').replace('smoothstep(0.018, 0.004', 'smoothstep(0.012, 0.004'), paint: 'float grime = smoothstep(0.4, 0.8, scN(q * vec3(16.0, 5.0, 16.0)) * 0.6 + scN(q * 50.0) * 0.4); diffuseColor.rgb *= mix(1.0, 0.62, grime) * (1.0 - seam * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35, smoothstep(0.5, 0.9, vSurf.w)); roughnessFactor = clamp(roughnessFactor + grime * 0.2, 0.1, 1.0);' };
SC_HIDES.plaster = { bump: 0.004, relief: 'h = scN(q * 46.0) * 0.6 + scN(q * 110.0) * 0.4;', paint: 'diffuseColor.rgb *= 0.8 + 0.3 * scN(q * vec3(14.0, 4.0, 14.0)) + 0.08 * h; diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.16, q.y + scN(q * 18.0) * 0.08));' };
SC_HIDES.masonry = { bump: 0.007, relief: 'float an = atan(q.x, q.z) * 2.2, row = floor(q.y * 9.0); vec2 bk = abs(fract(vec2(an * 2.6 + mod(row, 2.0) * 0.5 + q.x * 1.3, q.y * 9.0)) - 0.5); float joint = smoothstep(0.42, 0.48, max(bk.x, bk.y)); h = scN(q * 40.0) * 0.5 - joint * 0.8;', paint: 'diffuseColor.rgb *= (0.72 + 0.4 * scN(vec3(floor(an * 2.6 + mod(row, 2.0) * 0.5 + q.x * 1.3), row, 1.0) * 3.7)) * (1.0 - joint * 0.45);' };
SC_HIDES.wood = { bump: 0.008, relief: 'h = scN(q * vec3(42.0, 7.0, 42.0)) * 0.7 + scN(q * 70.0) * 0.3;', paint: 'diffuseColor.rgb *= 0.55 + 0.75 * h;' };
const SC_TIME = { value: 0 }, SC_MATS = {};
function sculptMaterial(hide, veins = '#000000') {
  const key = hide + veins;
  if (SC_MATS[key]) return SC_MATS[key];
  const H = SC_HIDES[hide], m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 });
  const v = { value: new THREE.Color(veins).multiplyScalar(1.8) }, dis = { value: 0 }, glowK = m.userData.glowK = { value: 1 }, sc = scanCode(H); // glowK: how brightly its lamps burn (mood: half by day)
  const A = H.scan && scan(H.scan.use[0]), B = H.scan && scan(H.scan.metal[0]);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { veins: v, dis, glowK, scT: SC_TIME });
    if (A) Object.assign(sh.uniforms, { scA: A.d, scAn: A.n, scB: B.d, scBn: B.n });
    sh.vertexShader = 'attribute vec4 surf; varying vec4 vSurf; varying vec3 vRest, vRestN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = vec4(surf.xy, surf.z * 8.0, (surf.w * 1.00394 - 0.5) * 4.0); vRest = position; vRestN = normal;');
    sh.fragmentShader = 'uniform vec3 veins; uniform float dis, scT, glowK; varying vec4 vSurf; varying vec3 vRest;\n' + SC_NOISE + sc.pars + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 q = vRest; float h = 0.0; roughnessFactor = vSurf.x; metalnessFactor = vSurf.y;
        ${sc.read}
        ${H.relief}
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
          float far = clamp(1.0 - length(vViewPosition) / ${(H.far || 38).toFixed(1)}, 0.0, 1.0); float hx = dFdx(h) * ${H.bump.toFixed(4)}, hy = dFdy(h) * ${H.bump.toFixed(4)}; vec3 gr = sign(det) * (hx * r1 + hy * r2) * (1.0 - step(0.05, vSurf.z)) * far;
          gr += sign(det) * (dot(scSlope, dFdx(q)) * r1 + dot(scSlope, dFdy(q)) * r2) * scUnit * scRel;
          normal = normalize(abs(det) * normal - gr); }
        ${H.paint}
        ${sc.lay}
        totalEmissiveRadiance += vColor * vSurf.z * glowK; diffuseColor.rgb *= mix(1.0, glowK, step(0.05, vSurf.z));
        if (dis > 0.0) { float dn = scN(q * 11.0) * 0.7 + scN(q * 29.0) * 0.3 + (q.y - 0.8) * 0.18; if (dn < dis) discard; totalEmissiveRadiance += vec3(1.0, 0.42, 0.12) * 5.0 * smoothstep(0.09, 0.0, dn - dis); }`);
  };
  m.customProgramCacheKey = () => 'sculpt-' + hide;
  return (SC_MATS[key] = m);
}

// ---------- Making and moving a body ----------

const sv = Array.from({ length: 14 }, () => new THREE.Vector3()), sq = Array.from({ length: 6 }, () => new THREE.Quaternion()), sm1 = new THREE.Matrix4(), sm2 = new THREE.Matrix4();

// Build (once) and instantiate a body. def: { sculpt(S) -> rig settings, cell, soft, hide, veins }.
function buildSculpt(name) {
  while (!SCULPTS[name]) sculptSlice(name, 1e9);
  return SCULPTS[name];
}
// Work on one body for ms milliseconds; true once it is finished.
const SC_OPEN = {};
function sculptSlice(name, ms) {
  if (SCULPTS[name]) return true;
  let w = SC_OPEN[name];
  if (!w) { const { S } = planOf(name); w = SC_OPEN[name] = { run: sculptArrays(S.prims, S.bones.length, S.cell, S.soft, S.reach) }; }
  const end = performance.now() + ms;
  do {
    const r = w.run.next();
    if (r.done) { keepSculpt(name, r.value); return true; }
  } while (performance.now() < end);
  return false;
}
function makeSculpted(name, o = {}) {
  const sc = buildSculpt(name), s = o.scale || 1, root = new THREE.Group(), body = pivot(0, 0, 0, root), B = {}, list = [];
  body.scale.setScalar(s);
  for (const b of sc.bones) {
    const n = new THREE.Bone(), par = b.parent < 0 ? null : sc.bones[b.parent];
    n.position.set(b.p[0] - (par ? par.p[0] : 0), b.p[1] - (par ? par.p[1] : 0), b.p[2] - (par ? par.p[2] : 0));
    (par ? list[b.parent] : body).add(n);
    n.userData.rest = n.position.clone();
    B[b.name] = n; list.push(n);
  }
  const m = new THREE.SkinnedMesh(sc.geometry, sculptMaterial(sc.def.hide, o.veins || sc.def.veins));
  m.castShadow = true; m.receiveShadow = true;
  if (!sc.inverses) sc.inverses = sc.bones.map(b => new THREE.Matrix4().makeTranslation(-b.p[0], -b.p[1], -b.p[2]));
  body.add(m);
  if (sc.geometry.attributes.position.count > 2500) lodFor(m, name, (sc.rig.height || 1.8) * s);
  m.bind(new THREE.Skeleton(list, sc.inverses), new THREE.Matrix4());
  const u = root.userData = Object.assign({ kind: 'sculpt', body, bones: B, skin: m, sc, scale: s, height: (sc.rig.height || 1.8) * s, seed: Math.random() * 10, hands: [], t0: null }, { rig: sc.rig });
  if (sc.rig.type === 'biped') setupBiped(u, sc, o);
  if (sc.rig.extra) sc.rig.extra(u, o);
  return root;
}

function setupBiped(u, sc, o) {
  const p = n => new THREE.Vector3(...sc.bones.find(b => b.name === n).p);
  u.arm = [0, 1].map(i => {
    const S0 = p('armU' + i), E = p('armF' + i), H = p('hand' + i), C = p('chest');
    return { S: S0.clone().sub(C), l1: S0.distanceTo(E), l2: E.distanceTo(H), d1: E.clone().sub(S0).normalize(), d2: H.clone().sub(E).normalize(), T: new THREE.Vector3(), A: new THREE.Vector3(0, 0, 1), set: false };
  });
  for (const i of [0, 1]) u.hands.push(pivot(0, 0, 0, u.bones['hand' + i]));
  const kind = o.weapon && o.weapon !== 'none' ? o.weapon : null;
  u.weaponKind = kind;
  if (kind) creatureWeapon(u, kind, o);
}

// The hand of arm i goes to T (chest space, metres) with the fist's grip axis along A.
function reach(u, i, T, A) {
  const a = u.arm[i], B = u.bones, side = i ? 1 : -1;
  const to = sv[0].subVectors(T, a.S), D = clamp(to.length(), Math.abs(a.l1 - a.l2) + 0.02, (a.l1 + a.l2) * 0.985);
  to.normalize();
  const x = (a.l1 * a.l1 - a.l2 * a.l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, a.l1 * a.l1 - x * x));
  const pole = sv[1].set(side * 0.75, -0.55, -0.45); pole.addScaledVector(to, -pole.dot(to)).normalize();
  const E = sv[2].copy(to).multiplyScalar(x).addScaledVector(pole, y), up = sv[3].copy(E).normalize(), fo = sv[4].copy(to).multiplyScalar(D).sub(E).normalize();
  const q1 = sq[0].setFromUnitVectors(a.d1, up), q2 = sq[1].setFromUnitVectors(a.d2, fo);
  B['armU' + i].quaternion.copy(q1);
  B['armF' + i].quaternion.copy(sq[2].copy(q1).invert().multiply(q2));
  // Hand: the grip axis follows the weapon, the back of the hand follows the forearm.
  const basis = (m, z, d) => { const Z = sv[5].copy(z).normalize(), Y = sv[6].copy(d).addScaledVector(Z, -d.dot(Z)); if (Y.lengthSq() < 0.02) Y.set(side * 0.3, -1, 0).addScaledVector(Z, Z.y - side * 0.3 * Z.x); Y.normalize(); return m.makeBasis(sv[7].crossVectors(Y, Z), Y, Z); };
  basis(sm1, A, fo); basis(sm2, sv[8].set(0, 0, 1), a.d2);
  B['hand' + i].quaternion.copy(sq[3].copy(q2).invert().multiply(sq[4].setFromRotationMatrix(sm1.multiply(sm2.transpose()))));
}

// Hand positions for each way of fighting, relative to its shoulder and in arm lengths: [x (outwards), y, z], grip axis.
const STANCES = {
  one: { idle: [[0.05, -0.62, 0.42], [0.05, 0.62, 0.78]], run: [[0.2, -0.62, 0.05], [0, 0.35, 0.94]], wind: [[0.18, 0.55, -0.42], [0.1, 0.55, -0.8]], hit: [[-0.5, -0.3, 0.8], [0.5, -0.3, 0.8]], off: [[0.12, -0.72, 0.28], [0, 0, 1]] },
  spear: { idle: [[-0.02, -0.68, 0.05], [0.24, 0.2, 0.95]], run: [[0.05, -0.62, -0.02], [0.2, 0.32, 0.93]], wind: [[0.1, -0.3, -0.62], [0.2, 0.05, 0.97]], hit: [[-0.12, -0.28, 0.62], [0.16, -0.08, 0.98]], gap: 0.62 },
  rifle: { idle: [[-0.3, -0.46, 0.26], [0.32, -0.12, 0.93]], run: [[-0.25, -0.46, 0.22], [0.55, 0.35, 0.75]], wind: [[-0.28, -0.24, 0.3], [0.16, 0, 0.98]], hit: [[-0.28, -0.22, 0.2], [0.16, 0.1, 0.98]], gap: 0.4 },
  bow: { idle: [[-0.1, -0.52, 0.62], [0.3, 0.95, 0.1]], run: [[0, -0.55, 0.5], [0.35, 0.93, 0.1]], wind: [[-0.25, -0.05, 0.95], [0, 1, 0.05]], hit: [[-0.25, -0.05, 0.97], [0, 1, 0.05]] },
  claws: { idle: [[0.18, -0.68, 0.42], [0, 0, 1]], run: [[0.24, -0.66, 0.1], [0, 0, 1]], wind: [[0.4, 0.62, -0.3], [0, 0.6, 0.8]], hit: [[-0.55, -0.42, 0.72], [0, -0.7, 0.7]], off: [[0.3, -0.5, 0.45], [0, 0, 1]] },
  slam: { idle: [[0.22, -0.78, 0.22], [0, 0, 1]], run: [[0.24, -0.78, 0.1], [0, 0, 1]], wind: [[-0.08, 0.86, -0.12], [0, 0.3, 0.9]], hit: [[-0.18, -0.66, 0.66], [0, -0.6, 0.8]], both: true },
  grope: { idle: [[-0.05, -0.28, 0.72], [0, 0.5, 0.86]], run: [[-0.05, -0.1, 0.86], [0, 0.5, 0.86]], wind: [[0.3, 0.42, 0.35], [0, 0.6, 0.8]], hit: [[-0.35, -0.3, 0.86], [0, -0.4, 0.9]], both: true },
};
const stT = [new THREE.Vector3(), new THREE.Vector3()], stA = [new THREE.Vector3(), new THREE.Vector3()], stX = new THREE.Vector3();

function animateSculpt(model, attack, time) {
  const u = model.userData, r = u.rig;
  const dt = u.t0 === null ? 0.05 : clamp(time - u.t0, 0, 0.05);
  u.t0 = time;
  u.k = { dt, time, attack, wind: Math.max(u.wind || 0, u.castK || 0), ph: (u.phase || 0) * (r.gait || 1) / Math.sqrt(u.scale), mv: u.moving || 0, seed: u.seed || 0 };
  RIGS[r.type](u, u.k, u.bones, r);
}
const damp = (now, want, rate, dt) => now + (want - now) * (1 - Math.exp(-rate * dt));

const RIGS = {
  biped(u, k, B, r) {
    const { dt, time, ph, mv, wind, attack } = k, s = Math.sin(ph), c = Math.cos(ph), st = STANCES[r.stance] || STANCES.claws, busy = attack > 0 ? 1 : 0;
    const fast = busy ? 34 : wind > 0 ? 13 : 9;
    const L = u.arm[0].l1 + u.arm[0].l2, A = r.stride || 0.62;
    // Hips and spine: sway, lean into a run, coil on the wind-up and unwind through the blow.
    const crouch = (r.crouch || 0) + wind * 0.07 + mv * 0.02;
    B.hips.position.y = B.hips.userData.rest.y - crouch * r.leg + Math.abs(s) * 0.035 * mv * r.leg;
    B.hips.position.x = -s * 0.025 * mv;
    u.tw = damp(u.tw || 0, -wind * 0.6 * (st.both ? 0 : 1) + busy * 0.55 * (st.both ? 0 : 1), fast, dt);
    u.bend = damp(u.bend || 0, (r.hunch || 0) + mv * 0.16 - wind * (st.both ? 0.42 : 0.16) + busy * (st.both ? 0.62 : 0.34), fast, dt);
    B.hips.rotation.set(u.bend * 0.25, s * 0.14 * mv + u.tw * 0.35, 0);
    B.chest.rotation.set(u.bend * 0.75 + Math.sin(time * 1.9 + k.seed) * 0.022, -s * 0.24 * mv + u.tw * 0.65, Math.sin(ph) * 0.03 * mv);
    B.head.rotation.set(-u.bend * 0.8 + (r.nod || 0), -u.tw * 0.75 + Math.sin(time * 0.8 + k.seed) * 0.16 * (1 - wind) * (1 - mv), Math.sin(time * 1.1 + k.seed) * 0.04);
    if (B.jaw) B.jaw.rotation.x = 0.08 + Math.sin(time * 2.1 + k.seed) * 0.03 + Math.max(wind * 0.5, busy * 0.55);
    // Legs swing from the hip; knees fold as the foot comes through.
    for (const i of [0, 1]) {
      const g = i ? -1 : 1, sw = s * g, fold = Math.max(0, c * g);
      const stance = (r.stagger ?? 0.2) * (i ? -1 : 1) * (1 - mv), bend = crouch * 1.5;
      B['legU' + i].rotation.set(-sw * A * mv - stance - bend - u.bend * 0.25 - fold * 0.28 * mv, 0, (i ? 1 : -1) * (r.spread || 0.04));
      B['legL' + i].rotation.x = fold * 1.05 * mv + bend * 2 + Math.max(0, -stance) * 0.9;
      if (B['foot' + i]) B['foot' + i].rotation.x = sw * 0.35 * mv + stance * 0.5 - bend - fold * 0.35 * mv;
    }
    // Arms: hands move between poses; both hands reach the same weapon where it takes two.
    const pose = wind > 0.02 && !busy ? st.wind : busy ? st.hit : null, run = clamp(mv, 0, 1);
    for (const i of [0, 1]) {
      const a = u.arm[i], g = i ? 1 : -1, main = i === (r.stance === 'bow' ? 1 : 0) || st.both, T = stT[i], X = stA[i];
      const src = main ? pose : pose && st.off ? st.off : null;
      if (src) { T.fromArray(src[0]); X.fromArray(src[1]); }
      else { const id = !main && st.off ? st.off : st.idle, rn = !main && st.off ? st.off : st.run; for (let j = 0; j < 3; j++) { T.setComponent(j, mix(id[0][j], rn[0][j], run)); X.setComponent(j, mix(id[1][j], rn[1][j], run)); } if (!st.gap || i === 0) T.z += s * g * -0.26 * mv * (st.gap ? 0.2 : 1); T.y += Math.sin(time * 1.9 + k.seed + i) * 0.012; }
      T.multiplyScalar(L); T.x *= g; X.x *= -g;
      if (!a.set) { a.T.copy(T); a.A.copy(X); a.set = true; }
      const f = 1 - Math.exp(-fast * dt); a.T.lerp(T, f); a.A.lerp(X, f);
    }
    const abs = i => stX.copy(u.arm[i].T).add(u.arm[i].S);
    if (st.gap && u.weaponKind && u.hands[0].visible) {
      reach(u, 0, abs(0), u.arm[0].A);
      reach(u, 1, abs(0).addScaledVector(sv[9].copy(u.arm[0].A).normalize(), st.gap * L), u.arm[0].A);
    } else if (r.stance === 'bow') {
      reach(u, 1, abs(1), u.arm[1].A);
      // The string hand: at rest near the string, then drawn back to the cheek.
      u.draw = damp(u.draw || 0, wind > 0 ? wind : busy ? 0 : (u.aim || 0), busy ? 40 : 12, dt);
      reach(u, 0, abs(1).add(sv[9].set(-0.03, 0.0, -(0.2 + u.draw * 0.42) * L)), sv[10].set(0.2, 1, 0));
    } else for (const i of [0, 1]) reach(u, i, abs(i), u.arm[i].A);
    for (let i = 0; B['tail' + i]; i++) B['tail' + i].rotation.set((i ? 0.12 : -0.05) + mv * 0.05, Math.sin(time * 2.3 - i * 0.8 + k.seed) * (0.16 + mv * 0.1) - u.tw * 0.4, 0);
    if (r.after) r.after(u, k, B);
  },

  quad(u, k, B, r) {
    const { dt, time, ph, mv, wind, attack } = k, p2 = ph * 1.15, busy = attack > 0 ? 1 : 0;
    // A bounding run: hind legs push together, the back flexes, the front legs reach.
    u.low = damp(u.low || 0, wind * 0.16 - busy * 0.05, busy ? 30 : 12, dt);
    u.lunge = damp(u.lunge || 0, busy ? 1 : 0, busy ? 40 : 7, dt);
    const flex = Math.sin(p2) * mv;
    B.hips.position.y = B.hips.userData.rest.y - u.low * 0.6 + Math.sin(p2 + 0.6) * 0.055 * mv + Math.sin(time * 2 + k.seed) * 0.006;
    B.hips.rotation.x = flex * 0.13 + u.low * 0.7 - u.lunge * 0.22;
    B.chest.rotation.x = -flex * 0.24 + u.low * 0.35;
    B.neck.rotation.set((r.droop || 0) * (1 - wind * 0.4) + flex * 0.1 - u.low * 1.2 + (wind ? 0.15 : 0) + u.lunge * 0.45 + mv * 0.22, Math.sin(time * 0.9 + k.seed) * 0.22 * (1 - mv) * (1 - wind), 0);
    B.head.rotation.x = -B.neck.rotation.x * 0.62 - u.lunge * 0.35 + u.low * 0.5;
    B.jaw.rotation.x = 0.06 + mv * 0.12 + wind * 0.5 + (busy ? 0.75 * attack : 0);
    ['FR', 'FL', 'BR', 'BL'].forEach((n, i) => {
      const back = i > 1, o = p2 + (back ? Math.PI * 0.85 : 0) + (i % 2 ? 0.55 : 0), s = Math.sin(o), f = Math.max(0, Math.cos(o));
      B['up' + n].rotation.x = -s * 0.72 * mv - (back ? -1 : 1) * u.low * 1.1 - (back ? 0 : u.lunge * 0.7) - B.hips.rotation.x * 0.8;
      B['lo' + n].rotation.x = (back ? -1 : 1) * (f * 0.95 * mv + u.low * 1.9) * (back ? 1 : 1);
    });
    for (let i = 0; B['tail' + i]; i++) B['tail' + i].rotation.set((i ? 0.1 : 0.1 + mv * 0.45 - wind * 0.4), Math.sin(time * (2.2 + mv * 3) - i + k.seed) * 0.22, 0);
  },

  scorpion(u, k, B) {
    const { dt, time, ph, mv, wind, attack } = k, busy = attack > 0 ? 1 : 0;
    u.sting = damp(u.sting || 0, busy ? 1 : -wind * 0.6, busy ? 36 : 10, dt);
    B.body.position.y = B.body.userData.rest.y + Math.sin(ph * 2) * 0.02 * mv - wind * 0.05;
    for (let i = 0; i < 5; i++) B['tail' + i].rotation.x = (i === 0 ? 0 : 0.04) + u.sting * (i < 2 ? 0.42 : 0.2) + Math.sin(time * 1.6 + i * 0.5 + k.seed) * 0.035;
    for (const i of [0, 1]) {
      const g = i ? 1 : -1;
      B['claw' + i].rotation.set(-wind * 0.6 + busy * 0.2, g * (0.12 + Math.sin(time * 1.7 + i * 2 + k.seed) * 0.12 + wind * 0.45 - busy * 0.6), 0);
      B['pinch' + i].rotation.y = g * -(0.12 + Math.abs(Math.sin(time * 2.4 + i)) * 0.22 + wind * 0.5 - busy * 0.3);
      for (let j = 0; j < 4; j++) { const o = ph * 2.2 + (j % 2 ? Math.PI : 0) + i * Math.PI, l = B[`leg${i}${j}`]; l.rotation.set(0, Math.sin(o) * 0.34 * mv, g * Math.max(0, Math.cos(o)) * 0.34 * mv); }
    }
  },

  wasp(u, k, B) {
    const { dt, time, wind, attack, mv } = k, busy = attack > 0 ? 1 : 0;
    u.dive = damp(u.dive || 0, busy ? 1 : -wind * 0.7, busy ? 30 : 9, dt);
    u.body.position.y = Math.sin(time * 3.1 + k.seed) * 0.08 * u.scale;
    B.body.rotation.x = 0.12 + mv * 0.3 + u.dive * 0.2;
    B.head.rotation.set(-0.1 - mv * 0.2 + Math.sin(time * 1.3 + k.seed) * 0.08, Math.sin(time * 0.9 + k.seed) * 0.2, 0);
    for (let i = 0; i < 3; i++) B['abd' + i].rotation.x = -0.12 - u.dive * 0.52 + Math.sin(time * 2.2 - i * 0.6) * 0.06;
    for (const i of [0, 1]) for (let j = 0; j < 3; j++) B[`leg${i}${j}`].rotation.set(0.5 * mv + Math.sin(time * 2.6 + j) * 0.1 - u.dive * 0.7, 0, (i ? 1 : -1) * 0.12);
    WING_BEAT.value = time * 70 % TAU; // (js/creatures.js)
  },

  wyrm(u, k, B, r) {
    const { dt, time, wind, attack, mv } = k, busy = attack > 0 ? 1 : 0;
    u.strike = damp(u.strike || 0, busy ? 1 : -wind, busy ? 26 : 7, dt);
    u.body.position.y = Math.sin(time * 1.6 + k.seed) * 0.05 * u.scale;
    // A tall S that sways, draws back and strikes like a snake.
    for (let i = 0; i < r.n; i++) {
      const f = i / r.n, b = B['s' + i];
      b.rotation.set(Math.sin(time * 1.5 - i * 0.55 + k.seed) * 0.045 + u.strike * (i > r.n * 0.45 ? 0.16 : 0.03), Math.sin(time * 1.1 - i * 0.6 + k.seed) * (0.06 + mv * 0.05), 0);
    }
    B.head.rotation.x = -u.strike * 0.5 + Math.sin(time * 1.4) * 0.05;
    for (let i = 0; i < 3; i++) B['jaw' + i].rotation.set(0, 0, 0), B['jaw' + i].rotateOnAxis(B['jaw' + i].userData.ax, 0.12 + Math.sin(time * 2 + i) * 0.04 + Math.max(0, wind) * 0.75 + busy * 0.9 * attack);
  },

  drake(u, k, B) {
    const { dt, time, wind, attack, mv, ph } = k, busy = attack > 0 ? 1 : 0, f = Math.sin(time * 6.5 + k.seed);
    u.strike = damp(u.strike || 0, busy ? 1 : -wind, busy ? 26 : 8, dt);
    u.body.position.y = -f * 0.07 * u.scale;
    B.body.rotation.x = -0.2 + mv * 0.18;
    B.neck.rotation.set(0.1 + u.strike * 0.4, Math.sin(time + k.seed) * 0.2, 0); B.head.rotation.x = -0.05 - u.strike * 0.45; B.jaw.rotation.x = 0.1 + Math.max(wind * 0.6, busy * 0.8);
    for (const i of [0, 1]) { const g = i ? 1 : -1; B['wingA' + i].rotation.set(0, 0, g * (0.15 + f * 0.62)); B['wingB' + i].rotation.set(0, g * -0.1, g * (-0.1 + Math.sin(time * 6.5 + k.seed - 0.9) * 0.5)); }
    ['FR', 'FL', 'BR', 'BL'].forEach((n, i) => { B['up' + n].rotation.x = 0.55 + Math.sin(time * 2 + i) * 0.08 - (i < 2 ? wind * 0.8 : 0); });
    for (let i = 0; B['tail' + i]; i++) B['tail' + i].rotation.set(0.06, Math.sin(time * 1.9 - i * 0.7) * 0.2, 0);
  },

  bat(u, k, B) {
    const { time, wind, attack } = k, f = Math.sin(time * 15 + k.seed);
    u.body.position.y = -f * 0.06 + Math.sin(time * 3 + k.seed) * 0.08;
    B.body.rotation.x = 0.25 + wind * -0.5 + (attack > 0 ? 0.6 : 0);
    for (const i of [0, 1]) { const g = i ? 1 : -1; B['wingA' + i].rotation.set(0, 0, g * f * 0.75); B['wingB' + i].rotation.set(0, 0, g * Math.sin(time * 15 + k.seed - 0.8) * 0.65); }
  },

  drone(u, k, B) {
    const { dt, time, wind, attack, mv } = k;
    u.recoil = damp(u.recoil || 0, attack > 0 ? 1 : 0, 24, dt);
    u.body.position.y = Math.sin(time * 2.6 + k.seed) * 0.09;
    B.body.rotation.set(0.05 + mv * 0.28 - u.recoil * 0.4, 0, Math.sin(time * 1.7 + k.seed) * 0.09);
    B.gun.rotation.x = Math.sin(time * 1.3 + k.seed) * 0.12 - B.body.rotation.x * 0.7;
    for (const w of u.rotors) w.rotation.y = time * w.userData.g * 34;
  },

  blob(u, k, B) {
    const { time, wind, attack, mv, ph } = k, sq0 = 1 + Math.sin(time * 4 + k.seed) * 0.06 + Math.sin(ph * 3) * 0.12 * mv + wind * 0.28 - (attack > 0 ? 0.38 * attack : 0);
    B.body.scale.set(sq0, 1 / (sq0 * sq0 * 0.6 + 0.4), sq0);
    B.top.position.x = Math.sin(time * 2.1 + k.seed) * 0.03; B.top.rotation.x = attack > 0 ? 0.5 : -wind * 0.4;
  },

  wraith(u, k, B) {
    const { dt, time, wind, attack, mv } = k, busy = attack > 0 ? 1 : 0;
    u.body.position.y = Math.sin(time * 1.9 + k.seed) * 0.1;
    u.reachK = damp(u.reachK || 0, busy ? 1.2 : wind ? -0.9 : 0, busy ? 28 : 9, dt);
    B.chest.rotation.x = 0.16 + mv * 0.25 + u.reachK * 0.3; B.head.rotation.set(-0.1 - u.reachK * 0.2, Math.sin(time * 0.9 + k.seed) * 0.25, 0);
    for (const i of [0, 1]) { const g = i ? 1 : -1; B['armU' + i].rotation.set(-0.95 - u.reachK * 0.55 + Math.sin(time * 1.6 + i * 2) * 0.12, 0, g * 0.3); B['armF' + i].rotation.set(-0.55 + u.reachK * 0.35, 0, 0); }
    for (let i = 0; B['tail' + i]; i++) B['tail' + i].rotation.set(0.12 + mv * 0.22 + Math.sin(time * 2.2 - i * 0.9 + k.seed) * 0.12, 0, Math.sin(time * 1.7 - i * 0.8 + k.seed) * 0.14);
  },

  mech(u, k, B, r) {
    const { dt, time, wind, attack, mv } = k, ph = k.ph, s = Math.sin(ph), c = Math.cos(ph), busy = attack > 0 ? 1 : 0, casting = !!u.cast;
    const rate = busy ? 26 : 8, D = (key, v, q = rate) => (u[key] = damp(u[key] || 0, v, q, dt));
    const w = casting ? 0 : wind;
    B.hips.position.y = B.hips.userData.rest.y + Math.abs(s) * 0.09 * mv - D('dip', wind * 0.12 + (u.slump || 0) * 0.35);
    B.hips.position.x = -s * 0.05 * mv;
    B.torso.rotation.set(D('px', 0.06 - w * 0.26 + busy * 0.36 + (casting ? -0.12 * wind : 0) + (u.slump || 0) * 0.5) + Math.sin(time * 1.6) * 0.014, -s * 0.15 * mv + D('py', -w * 0.5 + busy * 0.6) + (u.aimY || 0), s * 0.045 * mv);
    B.head.rotation.set(0.05, Math.sin(time * 0.8 + k.seed) * 0.35 * (1 - wind), 0);
    B.armU0.rotation.set(D('a0', -0.12 + s * 0.2 * mv - w * 2.0 - busy * 1.25), 0, D('z0', w * -0.25)); B.armF0.rotation.set(D('f0', -0.45 - w * 0.5 + busy * 0.35), 0, 0);
    B.armU1.rotation.set(D('a1', -0.12 - s * 0.16 * mv - (casting ? 0.5 : 0)), 0, 0); B.armF1.rotation.set(D('f1', -0.7 - (casting ? 0.35 : 0)), 0, 0);
    if (B.spin) B.spin.rotation.y += dt * (casting ? 26 : 1.2);
    for (const i of [0, 1]) for (let j = 0; B[`fin${i}${j}`]; j++) { const b = B[`fin${i}${j}`]; b.rotation.set(0, 0, 0); b.rotateOnAxis(b.userData.ax, D('grab', -0.1 + w * 0.55 - busy * 0.35 + Math.sin(time * 1.3) * 0.05, 18)); }
    for (const i of [0, 1]) {
      const g = i ? -1 : 1, sw = s * g, fold = Math.max(0, c * g);
      B['legU' + i].rotation.x = -sw * 0.42 * mv - fold * 0.3 * mv - (u.dip || 0) * 1.1;
      B['legL' + i].rotation.x = fold * 0.6 * mv + (u.dip || 0) * 2.0; B['foot' + i].rotation.x = sw * 0.42 * mv - fold * 0.3 * mv - (u.dip || 0) * 0.9;
    }
  },
};

// ---------- Weapons made for creatures ----------
// Built around the grip: the fist closes on (0,0,0) and the weapon runs along +Z.
function creatureWeapon(u, kind, o) {
  const steel = mat('#9aa0a6', { metal: true, rough: 0.34 }), worn = mat('#6b6660', { metal: true, rough: 0.55 }), wood = mat('#5a4230', { rough: 0.85, tex: 'bark' }), wrap = mat('#4a3428', { rough: 0.95 });
  const h = u.hands[u.rig.stance === 'bow' ? 1 : 0], along = (m, z) => { m.rotation.x = Math.PI / 2; m.position.z = z; return m; };
  u.weaponHand = h;
  if (kind === 'pipe') {
    along(mesh(cyl(0.027, 0.027, 0.98, 10), worn, 0, 0, 0, h), 0.33);
    along(mesh(cyl(0.045, 0.045, 0.09, 10), steel, 0, 0, 0, h), 0.8);
    const el = mesh(cyl(0.034, 0.034, 0.2, 10), worn, 0, 0.07, 0.85, h); el.rotation.x = 0.1; // the elbow joint it was torn off with
    mesh(cyl(0.05, 0.05, 0.05, 10), steel, 0, 0.17, 0.86, h);
    along(mesh(cyl(0.032, 0.032, 0.2, 8), wrap, 0, 0, 0, h), 0);
  } else if (kind === 'spear') {
    along(mesh(cyl(0.021, 0.024, 2.1, 8), wood, 0, 0, 0, h), 0.34);
    const blade = mesh(geo('sc-leafblade', () => { const s = new THREE.Shape(); s.moveTo(0, 0.42); s.quadraticCurveTo(0.1, 0.14, 0.045, 0); s.lineTo(-0.045, 0); s.quadraticCurveTo(-0.1, 0.14, 0, 0.42); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 1 }); g.translate(0, 0, -0.006); g.rotateX(Math.PI / 2); return g; }), mat('#cfc6a8', { rough: 0.35, metal: false }), 0, 0, 1.36, h);
    blade.castShadow = true;
    along(mesh(cyl(0.032, 0.032, 0.14, 8), wrap, 0, 0, 0, h), 1.32);
    for (const s of [-1, 1]) { const f = mesh(cone(0.03, 0.2, 4), mat('#b8402a', { rough: 0.9 }), s * 0.035, -0.07, 1.26, h); f.rotation.x = Math.PI; } // feathers
  } else if (kind === 'sword') {
    const blade = mesh(geo('sc-sword', () => bladeBar([[0, 0.034], [0.55, 0.03], [0.74, 0.036], [0.92, 0.002]], 0.007)), worn, 0, 0, 0.1, h); blade.castShadow = true;
    mesh(box(0.04, 0.2, 0.035), steel, 0, 0, 0.085, h); along(mesh(cyl(0.017, 0.017, 0.2, 8), wrap, 0, 0, 0, h), -0.01); mesh(sphere(0.03, 10, 8), steel, 0, 0, -0.12, h);
  } else if (kind === 'gun') {
    const dark = mat('#23262c', { rough: 0.5, tex: 'metal' }), acc = neon(o.eyes || o.accent || '#ff3a6a');
    mesh(box(0.08, 0.13, 0.5), dark, 0, 0.09, 0.14, h); mesh(box(0.045, 0.16, 0.06), dark, 0, 0, 0, h).rotation.x = -0.12;
    along(mesh(cyl(0.032, 0.032, 0.46, 10), worn, 0, 0.1, 0, h), 0.6); along(mesh(cyl(0.05, 0.05, 0.1, 10), dark, 0, 0.1, 0, h), 0.82);
    along(mesh(cyl(0.04, 0.045, 0.24, 8), dark, 0, 0.02, 0, h), 0.42); // foregrip, where the left hand goes
    mesh(box(0.06, 0.12, 0.22), dark, 0, 0.05, -0.22, h); mesh(box(0.088, 0.018, 0.3), acc, 0, 0.12, 0.16, h); mesh(box(0.03, 0.05, 0.14), dark, 0, 0.18, 0.1, h);
  } else if (kind === 'bow') {
    // The bow stands along the grip axis; its string is pulled by the other hand.
    const b = pivot(0, 0, 0, h); b.rotation.x = Math.PI / 2; u.bow = b;
    mesh(geo('sc-bow', () => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 12 - 1; pts.push(new THREE.Vector3(0, t * 0.68, 0.0 - 0.24 * t * t + (Math.abs(t) > 0.85 ? (Math.abs(t) - 0.85) * 0.5 : 0))); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.017, 6); return g; }), mat('#cbbf9f', { rough: 0.6 }), 0, 0, 0, b);
    u.string = [-1, 1].map(s => { const m = mesh(cyl(0.004, 0.004, 1, 4), mat('#efe8d2'), 0, 0, 0, b); m.castShadow = false; m.userData.s = s; return m; });
    const ar = u.arrow = pivot(0, 0, 0, b); along(mesh(cyl(0.008, 0.008, 0.78, 6), wood, 0, 0, 0, ar), 0.36); along(mesh(cone(0.022, 0.09, 4), steel, 0, 0, 0, ar), 0.78);
  }
}
// The string and the arrow follow the pulling hand (called once the arms are placed).
function drawBow(u) {
  if (!u.bow || !u.bow.visible) return;
  const n = sv[11].setFromMatrixPosition(u.bones.hand0.matrixWorld);
  u.bow.worldToLocal(n);
  if (n.z > -0.17 || n.length() > 1.1) n.set(0, 0, -0.2);
  for (const m of u.string) { const e = sv[12].set(0, m.userData.s * 0.67, -0.19); m.position.copy(e).add(n).multiplyScalar(0.5); m.scale.y = e.distanceTo(n); m.quaternion.setFromUnitVectors(sv[13].set(0, 1, 0), e.sub(n).normalize()); }
  u.arrow.position.copy(n); u.arrow.quaternion.setFromUnitVectors(sv[12].set(0, 0, 1), sv[13].copy(n).negate().normalize());
}
// A flat blade along +Z: [[z, half width], ...] with a sharpened edge.
function bladeBar(prof, thick) {
  const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < prof.length - 1; i++) { const [z0, w0] = prof[i], [z1, w1] = prof[i + 1], t1 = i === prof.length - 2 ? 0.001 : thick;
    for (const s of [-1, 1]) for (const f of [-1, 1]) { const A = [s * thick, 0, z0], B0 = [0, f * w0, z0], C = [0, f * w1, z1], D = [s * t1, 0, z1]; if (s * f > 0) quad(A, B0, C, D); else quad(D, C, B0, A); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// ---------- Death ----------
// Machines, stone and bone break along their joints; living things collapse and burn away.
function sculptPieces(sc) {
  if (sc.pieces) return sc.pieces;
  const g = sc.geometry, si = g.attributes.skinIndex, idx = g.index.array, by = {};
  for (let i = 0; i < idx.length; i += 3) (by[si.getX(idx[i])] = by[si.getX(idx[i])] || []).push(idx[i], idx[i + 1], idx[i + 2]);
  sc.pieces = Object.entries(by).filter(([, t]) => t.length > 60).map(([b, t]) => {
    const map = new Map(), P = [], N0 = [], C = [], S0 = [], I = [], o = sc.bones[b].p;
    for (const v of t) {
      if (!map.has(v)) { map.set(v, map.size); const a = g.attributes; P.push(a.position.getX(v) - o[0], a.position.getY(v) - o[1], a.position.getZ(v) - o[2]); N0.push(a.normal.getX(v), a.normal.getY(v), a.normal.getZ(v)); C.push(a.color.getX(v), a.color.getY(v), a.color.getZ(v)); S0.push(a.surf.getX(v), a.surf.getY(v), 0, a.surf.getW(v)); }
      I.push(map.get(v));
    }
    const p = new THREE.BufferGeometry();
    p.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); p.setAttribute('normal', new THREE.Float32BufferAttribute(N0, 3)); p.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); p.setAttribute('surf', new THREE.Float32BufferAttribute(S0, 4)); p.setIndex(I);
    return { bone: +b, geometry: p };
  });
  return sc.pieces;
}
const BREAKS = new Set(['metal', 'rock', 'ice', 'bone']);

// Give back what one body holds on the graphics card (shared geometry stays).
function freeView(v) {
  v.traverse(o => {
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    if (o.isMesh && o.geometry.userData.own) o.geometry.dispose(); // made for this one alone: a cape (js/cloth.js), the hook, the red wheel
    if (o.isMesh && o.userData.rimmed) (o.userData.baseMat && o.material === FLASH_MAT ? o.userData.baseMat : o.material).dispose();
  });
}
