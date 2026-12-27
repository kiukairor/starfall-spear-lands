// People as one piece. Every body becomes a single mesh with a single material: skin, clothes, hair and what they wear over
// it are parts of the same drawing. A person costs one draw call (and one simple shape for the shadow), so there can be more
// of them, and each can have an own build, face, haircut and clothes.
// Bodies are kept in one common space: metres, y up, facing +Z, x to their left.

const PART = { face: 0, skin: 1, top: 2, bottom: 3, shoes: 4, eye: 5, teeth: 6, beard: 7, hair: 8, cloth: 9, trim: 10, under: 11, vest: 12 };
// roughness, weave, no picture (plain colour), special: 1 hair, 2 glows, 3 skin
const PART_KIND = [[0.6, 0, 0, 3], [0.62, 0, 0, 3], [0.88, 1, 0, 0], [0.9, 1, 0, 0], [0.55, 0, 0, 0], [0.2, 0, 0, 0], [0.4, 0, 0, 0], [0.8, 0, 1, 1], [0.62, 0, 1, 1], [0.92, 0.6, 1, 0], [0.7, 0, 1, 0], [0.85, 0.7, 0, 0], [0.85, 0.7, 0, 0]];

// ---------- Raw pieces ----------
const rawPiece = () => ({ pos: [], nor: [], uv: [], si: [], sw: [], part: [], idx: [] });
function joinPieces(list) {
  const out = rawPiece();
  for (const p of list) {
    const o = out.pos.length / 3;
    for (const k of ['pos', 'nor', 'uv', 'si', 'sw', 'part']) { const a = out[k], b = p[k]; for (let i = 0; i < b.length; i++) a.push(b[i]); }
    for (let i = 0; i < p.idx.length; i++) out.idx.push(p.idx[i] + o);
  }
  return out;
}
function pieceGeometry(p) {
  const g = new THREE.BufferGeometry(), n = p.pos.length / 3, F = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
  F('position', new Float32Array(p.pos), 3); F('normal', new Float32Array(p.nor), 3); F('uv', new Float32Array(p.uv), 2);
  F('skinIndex', new Uint8Array(p.si), 4); F('skinWeight', new Float32Array(p.sw), 4); F('part', new Uint8Array(p.part), 1);
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(p.idx) : new Uint32Array(p.idx), 1));
  return g;
}
// A light copy: points that fall into the same small cube become one.
function lightPiece(p, cell) {
  const map = new Map(), to = new Int32Array(p.pos.length / 3), out = rawPiece();
  for (let i = 0; i < to.length; i++) {
    const c = p.part[i] <= 1 || p.part[i] >= 5 && p.part[i] <= 8 ? cell * 0.75 : cell;
    const key = Math.floor(p.pos[i * 3] / c) + ',' + Math.floor(p.pos[i * 3 + 1] / c) + ',' + Math.floor(p.pos[i * 3 + 2] / c) + ',' + p.part[i];
    if (!map.has(key)) {
      map.set(key, out.pos.length / 3);
      out.pos.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); out.nor.push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]); out.uv.push(p.uv[i * 2], p.uv[i * 2 + 1]);
      for (let k = 0; k < 4; k++) { out.si.push(p.si[i * 4 + k]); out.sw.push(p.sw[i * 4 + k]); }
      out.part.push(p.part[i]);
    }
    to[i] = map.get(key);
  }
  for (let t = 0; t < p.idx.length; t += 3) { const a = to[p.idx[t]], b = to[p.idx[t + 1]], c = to[p.idx[t + 2]]; if (a !== b && b !== c && a !== c) out.idx.push(a, b, c); }
  return out;
}

// The separate shells inside a piece (a jacket, its buttons, a tie...), each with its box.
function looseParts(p) {
  const n = p.pos.length / 3, par = new Int32Array(n), at = new Map(), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (let i = 0; i < n; i++) par[i] = i;
  for (let i = 0; i < n; i++) { const k = Math.round(p.pos[i * 3] * 20000) + ',' + Math.round(p.pos[i * 3 + 1] * 20000) + ',' + Math.round(p.pos[i * 3 + 2] * 20000); if (at.has(k)) par[find(i)] = find(at.get(k)); else at.set(k, i); }
  for (let t = 0; t < p.idx.length; t += 3) { par[find(p.idx[t])] = find(p.idx[t + 1]); par[find(p.idx[t + 1])] = find(p.idx[t + 2]); }
  const by = new Map(), to = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const r = find(i); let q = by.get(r); if (!q) by.set(r, q = Object.assign(rawPiece(), { lo: [9, 9, 9], hi: [-9, -9, -9], n: 0 }));
    to[i] = q.n++; copyPoint(p, i, q); for (let k = 0; k < 3; k++) { q.lo[k] = Math.min(q.lo[k], p.pos[i * 3 + k]); q.hi[k] = Math.max(q.hi[k], p.pos[i * 3 + k]); }
  }
  for (let t = 0; t < p.idx.length; t += 3) by.get(find(p.idx[t])).idx.push(to[p.idx[t]], to[p.idx[t + 1]], to[p.idx[t + 2]]);
  return [...by.values()];
}
function copyPoint(p, i, q) { for (let k = 0; k < 3; k++) { q.pos.push(p.pos[i * 3 + k]); q.nor.push(p.nor[i * 3 + k]); } q.uv.push(p.uv[i * 2], p.uv[i * 2 + 1]); for (let k = 0; k < 4; k++) { q.si.push(p.si[i * 4 + k]); q.sw.push(p.sw[i * 4 + k]); } q.part.push(p.part[i]); }
// The triangles of a piece for which every point passes the test.
function cutPiece(p, test) {
  const q = rawPiece(), to = new Int32Array(p.pos.length / 3).fill(-1), add = i => { if (to[i] < 0) { to[i] = q.pos.length / 3; copyPoint(p, i, q); } return to[i]; }, ok = i => test(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
  for (let t = 0; t < p.idx.length; t += 3) { const [a, b, c] = [p.idx[t], p.idx[t + 1], p.idx[t + 2]]; if (ok(a) && ok(b) && ok(c)) q.idx.push(add(a), add(b), add(c)); }
  return q;
}

// The side of a piece where edge(x, y, z) is above zero, cut along a clean line (triangles on the border are cut in two).
function clipPiece(p, edge) {
  const q = rawPiece(), n = p.pos.length / 3, to = new Int32Array(n).fill(-1), k = new Float32Array(n), cuts = new Map();
  for (let i = 0; i < n; i++) k[i] = edge(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
  const add = i => { if (to[i] < 0) { to[i] = q.pos.length / 3; copyPoint(p, i, q); } return to[i]; };
  const between = (i, j) => { // the point of the line from i (inside) to j (outside) where the edge is zero
    const key = i * n + j; if (cuts.has(key)) return cuts.get(key);
    const t = k[i] / (k[i] - k[j]), at = q.pos.length / 3, near = t < 0.5 ? i : j; cuts.set(key, at);
    for (let c = 0; c < 3; c++) { q.pos.push(p.pos[i * 3 + c] + (p.pos[j * 3 + c] - p.pos[i * 3 + c]) * t); q.nor.push(p.nor[i * 3 + c] + (p.nor[j * 3 + c] - p.nor[i * 3 + c]) * t); }
    for (let c = 0; c < 2; c++) q.uv.push(p.uv[i * 2 + c] + (p.uv[j * 2 + c] - p.uv[i * 2 + c]) * t);
    for (let c = 0; c < 4; c++) { q.si.push(p.si[near * 4 + c]); q.sw.push(p.sw[near * 4 + c]); } q.part.push(p.part[i]); return at;
  };
  for (let t = 0; t < p.idx.length; t += 3) {
    const f = [p.idx[t], p.idx[t + 1], p.idx[t + 2]], poly = [];
    for (let e = 0; e < 3; e++) { const a = f[e], b = f[(e + 1) % 3]; if (k[a] > 0) poly.push(add(a)); if (k[a] > 0 !== k[b] > 0) poly.push(k[a] > 0 ? between(a, b) : between(b, a)); }
    for (let e = 2; e < poly.length; e++) q.idx.push(poly[0], poly[e - 1], poly[e]);
  }
  return q;
}

// ---------- One mesh from the parts a body came in ----------
// From the numbers in the file to body space, through the skeleton at rest.
const restOf = (o, back) => new THREE.Matrix4().multiplyMatrices(back, o.skeleton.bones[0].matrixWorld).multiply(o.skeleton.boneInverses[0]).multiply(o.bindMatrix);
function onePiece(base) {
  const meshes = []; base.scene.updateMatrixWorld(true);
  base.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const main = meshes.reduce((a, b) => (b.skeleton.bones.length > a.skeleton.bones.length ? b : a)), names = main.skeleton.bones.map(b => b.name);
  const back = new THREE.Matrix4().makeRotationFromQuaternion(base.frame.clone().invert()), M = restOf(main, back);
  base.toBody = back; base.up = 1.83 / base.size.height;
  const kindOf = n => base.kind === 'man' ? (/Skin/.test(n) ? PART.face : /_Body/.test(n) ? PART.skin : /Top/.test(n) ? PART.top : /Bottom/.test(n) ? PART.bottom : /Footwear/.test(n) ? PART.shoes : /Eye/.test(n) ? PART.eye : /Teeth/.test(n) ? PART.teeth : /Beard/.test(n) ? PART.beard : -1)
    : base.kind === 'trooper' ? (/Visor/.test(n) ? PART.trim : PART.top) : PART.top;
  const atlas = base.kind === 'man' ? manAtlas(base, meshes, kindOf) : null, v = new THREE.Vector3(), nm = new THREE.Matrix3();
  base.pieces = {};
  for (const o of meshes) {
    const part = kindOf(o.material.name); if (part < 0) continue;
    const g = o.geometry, a = g.attributes, p = base.pieces[part] ? rawPiece() : (base.pieces[part] = rawPiece()), m = restOf(o, back), at = atlas && atlas[part], ix = o.skeleton.bones.map(b => Math.max(0, names.indexOf(b.name)));
    nm.getNormalMatrix(m);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m); p.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); p.nor.push(v.x, v.y, v.z);
      const u = a.uv.getX(i), w = a.uv.getY(i); if (at) p.uv.push(at[0] + clamp(u, 0.004, 0.996) * at[2], at[1] + clamp(w, 0.004, 0.996) * at[2]); else p.uv.push(u, w);
      for (const c of ['getX', 'getY', 'getZ', 'getW']) { p.si.push(ix[a.skinIndex[c](i)] || 0); p.sw.push(a.skinWeight[c](i)); }
      p.part.push(part);
    }
    for (let i = 0; i < g.index.count; i++) p.idx.push(g.index.getX(i));
    if (p !== base.pieces[part]) base.pieces[part] = joinPieces([base.pieces[part], p]);
  }
  // Where the skull is, in body space, and the skin a haircut grows from.
  const h = base.sockets.head, hb = base.scene.getObjectByName(h.bone); base.headAt = hb.localToWorld(h.pos.clone()).applyMatrix4(back); base.headR = h.radius;
  const P = base.pieces, dye = (q, part) => { q.part.fill(part); return q; };
  if (base.kind === 'man') {
    // The file has him in evening dress. Without the tie and the tails it is a work jacket over a shirt and a waistcoat.
    const all = looseParts(P[PART.top]), take = f => { const got = all.filter(q => !q.used && f(q)); got.forEach(q => { q.used = true; }); return got.length ? joinPieces(got) : rawPiece(); };
    P.tie = take(q => q.lo[1] > 1.5 && q.hi[1] < 1.58 || q.n === 99 || q.n === 13); P.under = dye(take(q => q.hi[1] > 1.6 && q.n < 400 || q.n === 88 || q.n === 24), PART.under); P.vest = dye(take(q => q.n === 124), PART.vest);
    const coat = take(() => true); P.tails = clipPiece(coat, (x, y) => Math.min(0.9 - y, 0.3 - Math.abs(x))); P[PART.top] = clipPiece(coat, (x, y) => Math.max(y - 0.87, Math.abs(x) - 0.3));
    base.scalp = P[PART.face];
  } else if (base.kind === 'woman') {
    hairOfWoman(base);
    const all = looseParts(P[PART.top]), out = { body: [], phones: [], puffs: [], glasses: [] };
    for (const q of all) out[q.n > 3000 && q.lo[1] > 1.35 ? 'phones' : q.n > 1500 && q.lo[1] > 1.25 ? 'puffs' : q.lo[1] > 1.41 && (q.n < 40 || q.n > 310 && q.n < 326) ? 'glasses' : 'body'].push(q);
    for (const k of ['phones', 'puffs', 'glasses']) P[k] = joinPieces(out[k]);
    P[PART.top] = joinPieces(out.body); for (let i = 0; i < P[PART.top].part.length; i++) P[PART.top].part[i] = PART.top;
    const near = (x, y, z) => Math.hypot(x / 0.112, (y - 1.52) / 0.152, z / 0.14) < 1; // her skull is only drawn as hair: keep the cap, let the two bunches be a style
    P.cap = cutPiece(P.puffs, near); P.puffs = cutPiece(P.puffs, (x, y, z) => !near(x, y, z)); P.cap.part.fill(PART.hair); P.puffs.part.fill(PART.hair);
    base.headAt.set(0, 1.53, -0.004); base.headR = 0.118;
  }
  base.boneIx = {}; const B = findBones(base.scene); for (const id in B) base.boneIx[id] = Math.max(0, names.indexOf(B[id].name));
  base.bind = main.bindMatrix.clone().multiply(M.clone().invert());
  base.cuts = {};
  base.ball = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7).applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, main.matrixWorld).invert()); // for "can the camera see this person"
  const src = main.material, map = atlas ? atlas.map : src.map, nor = atlas ? atlas.nor : src.normalMap;
  base.look = { map: base.kind === 'trooper' ? greyTexture(src.map, 150) : map, nor };
  for (const o of meshes) if (o !== main) o.parent.remove(o);
  main.geometry = new THREE.BufferGeometry(); main.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  main.material = new THREE.MeshBasicMaterial();
}
// All the pictures of the man on one sheet: face, top, trousers, shoes, eyes, teeth, and the tone of his hands.
function manAtlas(base, meshes, kindOf) {
  const S = 2048, make = fill => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, S, S); return [c, x]; };
  const [c, x] = make('#cccccc'), [cn, xn] = make('#8080ff'), spot = { [PART.face]: [0, 0, 1024], [PART.top]: [1024, 0, 1024], [PART.bottom]: [0, 1024, 1024], [PART.shoes]: [1024, 1024, 512], [PART.eye]: [1536, 1024, 128], [PART.teeth]: [1664, 1024, 128], [PART.skin]: [1792, 1024, 64], [PART.beard]: [1856, 1024, 64] }, out = {};
  for (const o of meshes) {
    const p = kindOf(o.material.name), q = spot[p]; if (!q || out[p]) continue;
    const m = o.material, cloth = p === PART.top || p === PART.bottom || p === PART.shoes;
    if (m.userData.skinAvg) base['tone' + p] = m.userData.skinAvg;
    if (m.map) x.drawImage(cloth ? greyTexture(m.map).image : m.map.image, q[0], q[1], q[2], q[2]);
    if (m.normalMap && q[2] >= 512) xn.drawImage(m.normalMap.image, q[0], q[1], q[2], q[2]);
    out[p] = [q[0] / S, q[1] / S, q[2] / S];
  }
  const T = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; return t; };
  const half = document.createElement('canvas'); half.width = half.height = 1024; half.getContext('2d').drawImage(cn, 0, 0, 1024, 1024);
  out.map = T(c, true); out.nor = T(half, false);
  return out;
}
// Her hair is painted on the same picture as the rest: find the points that carry it, so it can be fuller, flatter or longer.
function hairOfWoman(base) {
  const p = base.pieces[PART.top], P = base.palette; if (!P) return;
  for (let i = 0; i < p.part.length; i++) {
    const u = Math.min(P.w - 1, Math.floor(p.uv[i * 2] * P.w)), v = Math.min(P.h - 1, Math.floor(p.uv[i * 2 + 1] * P.h));
    if (P.cls[v * P.w + u] === 2 && p.pos[i * 3 + 1] > base.size.height * 0.8) p.part[i] = PART.hair;
  }
}

// ---------- Hair ----------
// A haircut is the scalp lifted off the skin. For each direction from the middle of the skull (x left, u up, f forward, in
// head sizes): how far inside the hairline, and how thick.
const bump3 = (x, y, z, k) => Math.sin(x * k + Math.sin(z * k * 0.7) * 1.3) * Math.sin(y * k * 1.1 + Math.sin(x * k * 0.9) * 1.1) * Math.sin(z * k * 0.95 + 1.7);
const HAIRLINE = (x, u, f, low) => { const e = u - ((low ? -0.25 : -0.08) + (low ? 0.66 : 0.52) * f) - 0.1 * sstep(0.3, 0.75, f) * sstep(0.28, 0.6, Math.abs(x)) + 0.035 * Math.sin(x * 23 + 1) * Math.sin(x * 9 + f * 13); return Math.abs(x) > 0.68 && f > -0.45 && u < 0.32 ? Math.min(e, 0.32 - u - 0.4) : e; };
const HAIRCUTS = {
  short: (x, u, f) => [HAIRLINE(x, u, f), 0.006 + 0.014 * clamp(u, 0, 1) + 0.004 * bump3(x, u, f, 14)],
  crop: (x, u, f) => [HAIRLINE(x, u, f), 0.003],
  long: (x, u, f) => [HAIRLINE(x, u, f, true), 0.013 + 0.014 * clamp(u, 0, 1)],
  slick: (x, u, f) => [HAIRLINE(x, u, f, true) - 0.05, 0.008 + 0.012 * clamp(-f, 0, 1) + 0.003 * Math.sin(x * 40)],
  quiff: (x, u, f) => [HAIRLINE(x, u, f), 0.005 + 0.048 * sstep(0.25, 0.95, u) * sstep(-0.55, 0.45, f) + 0.004 * bump3(x, u, f, 16)],
  side: (x, u, f) => [HAIRLINE(x, u, f), 0.007 + 0.034 * sstep(0.2, 0.8, u) * sstep(0.35, -0.5, x) * sstep(-0.8, 0.2, f)],
  afro: (x, u, f) => [HAIRLINE(x, u, f, true) + 0.02, 0.05 + 0.012 * u + 0.005 * bump3(x, u, f, 21)],
  curly: (x, u, f) => [HAIRLINE(x, u, f), 0.022 + 0.018 * clamp(u, 0, 1) + 0.013 * bump3(x, u, f, 13)],
  ring: (x, u, f) => [Math.min(HAIRLINE(x, u, f), 0.62 - u - 0.25 * Math.max(0, f)), 0.012 + 0.005 * bump3(x, u, f, 14)],
  mohawk: (x, u, f) => [Math.min(0.22 - Math.abs(x), u + 0.25 - 0.3 * f), 0.012 + 0.05 * clamp(u + 0.3, 0, 1)],
  hood: (x, u, f) => [Math.min(0.62 - f * 0.95 + 0.25 * Math.max(0, u), u + 1.55), 0.02 + 0.012 * clamp(-f, 0, 1) + 0.018 * sstep(0.35, 0.05, 0.62 - f * 0.95 + 0.25 * Math.max(0, u))],
};
const HAIR_BASE = { spiky: 'short', ponytail: 'slick', bun: 'slick', braids: 'long', topknot: 'crop', dreads: 'short', bob: 'long' };
function shellPiece(base, cut, part) {
  const p = base.scalp, c = base.headAt, R = base.headR, fn = HAIRCUTS[cut] || HAIRCUTS.short, n = p.pos.length / 3, lift = new Float32Array(n), out = rawPiece(), to = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const [edge, h] = fn((p.pos[i * 3] - c.x) / R, (p.pos[i * 3 + 1] - c.y) / R, (p.pos[i * 3 + 2] - c.z) / R);
    lift[i] = edge <= 0 ? -1 : Math.max(0.002, h) * Math.min(1, edge / 0.18) + 0.0022;
  }
  const add = i => {
    if (to[i] >= 0) return to[i];
    const h = Math.max(0.0008, lift[i]); to[i] = out.pos.length / 3;
    for (let k = 0; k < 3; k++) { out.pos.push(p.pos[i * 3 + k] + p.nor[i * 3 + k] * h); out.nor.push(p.nor[i * 3 + k]); }
    out.uv.push(0.9, 0.9); for (let k = 0; k < 4; k++) { out.si.push(p.si[i * 4 + k]); out.sw.push(p.sw[i * 4 + k]); } out.part.push(part);
    return to[i];
  };
  for (let t = 0; t < p.idx.length; t += 3) { const a = p.idx[t], b = p.idx[t + 1], d = p.idx[t + 2]; if (lift[a] > 0 || lift[b] > 0 || lift[d] > 0) out.idx.push(add(a), add(b), add(d)); }
  smoothPiece(out);
  return out;
}
// Long work that can pause: a function* that stops every few thousand corners. sewAll does all of it at once; js/folk.js (folkAhead) does a few milliseconds a call.
function sewAll(work) { let r = work.next(); while (!r.done) r = work.next(); return r.value; }
// Corners that lie in the same place are one: own[i] = the number of the place of corner i, one[q] = the first corner there, k = how many places. A table of numbers: with texts as keys this was a third of the time of dressing somebody.
function* samePlacesSteps(P, up, fine) {
  const n = P.length / 3, size = 1 << (33 - Math.clz32(n | 1)), mask = size - 1, T = new Int32Array(size).fill(-1), own = new Uint32Array(n), one = new Uint32Array(n), X = new Int32Array(n), Y = new Int32Array(n), Z = new Int32Array(n); let k = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 2047) === 2047) yield; const x = Math.round(P[i * 3] * up * fine), y = Math.round(P[i * 3 + 1] * up * fine), z = Math.round(P[i * 3 + 2] * up * fine); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791), q; h = (h ^ h >>> 15) & mask;
    while ((q = T[h]) >= 0 && (X[q] !== x || Y[q] !== y || Z[q] !== z)) h = h + 1 & mask; if (q < 0) { T[h] = q = k++; X[q] = x; Y[q] = y; Z[q] = z; one[q] = i; } own[i] = q;
  } return { own, one, k };
}
// Normals from the shape itself, shared by points in the same place.
function smoothPiece(p) { sewAll(smoothSteps(p)); }
function* smoothSteps(p) {
  const P = p.pos, I = p.idx, N = p.nor, n = P.length / 3, { own, k } = yield* samePlacesSteps(P, 1, 2000), A = new Float64Array(k * 3), hit = new Uint8Array(k);
  for (let t = 0; t < I.length; t += 3) {
    if (t % 6144 === 6141) yield; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let e = 0; e < 3; e++) { const q = own[I[t + e]], o = q * 3; hit[q] = 1; A[o] += nx; A[o + 1] += ny; A[o + 2] += nz; }
  }
  yield; for (let i = 0; i < n; i++) { const q = own[i], o = q * 3; if (!hit[q]) continue; const l = Math.hypot(A[o], A[o + 1], A[o + 2]) || 1; N[i * 3] = A[o] / l; N[i * 3 + 1] = A[o + 1] / l; N[i * 3 + 2] = A[o + 2] / l; }
}
// Any solid shape, tied to one bone (or two). m: its place in body space.
function solidPiece(g, m, part, bones) {
  const p = rawPiece(), q = g.clone().applyMatrix4(m), a = q.attributes, n = a.position.count;
  for (let i = 0; i < n; i++) { p.pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); p.nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); p.uv.push(0.9, 0.9); p.part.push(part); const w = typeof bones === 'function' ? bones(a.position.getX(i), a.position.getY(i), a.position.getZ(i)) : bones; for (let k = 0; k < 4; k++) { p.si.push(w[k] ? w[k][0] : 0); p.sw.push(w[k] ? w[k][1] : 0); } }
  if (q.index) for (let i = 0; i < q.index.count; i++) p.idx.push(q.index.getX(i)); else for (let i = 0; i < n; i++) p.idx.push(i);
  return p;
}
const pieceM = new THREE.Matrix4(), pieceE = new THREE.Euler(), pieceQ = new THREE.Quaternion();
const placeAt = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), pieceQ.setFromEuler(pieceE.set(rx, ry, rz)).clone(), new THREE.Vector3(sx, sy, sz));
function hairExtras(base, style) {
  const c = base.headAt, R = base.headR, tall = base.kind === 'woman' ? 0.9 : 1, w = [[base.boneIx.head, 1]], soft = (x, y) => { const t = sstep(-0.2, -1.6, (y - c.y) / R); return [[base.boneIx.head, 1 - 0.65 * t], [base.boneIx.spine2, 0.65 * t]]; }, L = [];
  const S = (r, x, y, z, sx, sy, sz) => L.push(solidPiece(new THREE.SphereGeometry(r * R, 12, 9), placeAt(c.x + x * R, c.y + y * tall * R, c.z + z * R, sx, sy, sz), PART.hair, w));
  // A tress: a chain of rounded links that follows the head and hangs on the back.
  const tress = (x, y, z, r, len, dx = 0, dz = 0, n = 5) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), q = r * (1 - 0.45 * t * t); L.push(solidPiece(new THREE.SphereGeometry(q * R, 8, 6), placeAt(c.x + (x + dx * t) * R, c.y + (y - len * t) * R, c.z + (z + dz * t) * R, 1, Math.max(1, len / n / r * 1.25), 1), PART.hair, soft)); } };
  if (style === 'ponytail') { S(0.3, 0, 0.28, -1.1); tress(0, 0.12, -1.32, 0.26, 1.9, 0, 0.1, 6); }
  if (style === 'bun') { S(0.42, 0, 0.55, -0.98, 1, 0.9, 0.85); }
  if (style === 'topknot') { const k = base.kind === 'woman' ? 0.36 : 0; S(0.3, 0, 1.12 - k, -0.25, 1, 1.15, 1); S(0.2, 0, 0.98 - k, -0.22, 1.2, 0.6, 1.2); }
  if (style === 'braids') for (const g of [-1, 1]) tress(g * 0.82, -0.35, -0.42, 0.17, 1.9, g * 0.12, 0.35, 8);
  if (style === 'dreads') for (let i = 0; i < 13; i++) { const a = -1.75 + i / 12 * 3.5, q = 1 + (i % 3) * 0.05; tress(Math.sin(a) * 0.93 * q, 0.15 + 0.12 * Math.cos(a), -Math.cos(a) * 0.98 * q + 0.05, 0.13, 1.35 + (i * 5 % 4) * 0.13, Math.sin(a) * 0.15, -0.05, 6); }
  if (style === 'long' || style === 'bob') for (let i = 0; i < 9; i++) { const a = -1.7 + i / 8 * 3.4; tress(Math.sin(a) * 0.9, 0.12, -Math.cos(a) * 0.9, 0.31, style === 'bob' ? 0.95 : 1.75, 0, 0.05, 4); }
  if (style === 'spiky') for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.2 + 0.55 * Math.sqrt(i / 14), x = Math.cos(a) * r, z = Math.sin(a) * r - 0.1, y = Math.sqrt(Math.max(0, 1.05 - r * r)); L.push(solidPiece(new THREE.ConeGeometry(0.17 * R, 0.62 * R, 5), placeAt(c.x + x * 1.12 * R, c.y + (y * 1.02 + 0.1) * tall * R, c.z + z * 1.12 * R, 1, 1, 1, z * 1.1, 0, -x * 1.1), PART.hair, w)); }
  return L;
}

// ---------- What they wear over it ----------
// Rings of cloth from the waist (or the shoulders) down, hung on hips and legs. The first ring tucks in under the belt: no gap.
function skirtPiece(base, y0, y1, r0, r1, open, part, folds = 7) {
  const lady = base.kind === 'woman'; if (lady) { r0 *= 0.82; r1 *= 0.96; }
  const p = rawPiece(), H = base.size.height / 1.83, nx = 40, ny = 10, b = base.boneIx, z0 = 0.012;
  for (const s of [1, 0]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const t = Math.max(0, j - 1) / (ny - 1), a = open + (i / nx) * (TAU - 2 * open), f = 1 + Math.sin(a * folds + 0.8) * 0.06 * t + Math.sin(a * (folds + 4) + t) * 0.02 * t, r = ((r0 + (r1 - r0) * Math.pow(t, 0.9)) * f - (s ? 0 : 0.008) + (lady ? 0.03 * Math.sin(Math.min(1, t * 1.9) * Math.PI) : 0)) * (j ? 1 : 0.6), y = (y0 + (y1 - y0) * t + (j ? 0 : 0.012)) * H;
    p.pos.push(Math.sin(a) * r * 1.05 * H, y, (Math.cos(a) * r * 0.9 + z0) * H); p.nor.push(Math.sin(a) * (s ? 1 : -1), 0.1, Math.cos(a) * (s ? 1 : -1)); p.uv.push(0.9, 0.9); p.part.push(part);
    const leg = clamp((1.0 - y / H) / (lady ? 0.24 : 0.42), 0, 1) * 0.92, lf = sstep(-0.07, 0.07, Math.sin(a) * r);
    p.si.push(b.hips, b.upLegL, b.upLegR, b.spine); p.sw.push((1 - leg) * (y / H > 1.05 ? 0.5 : 1), leg * lf, leg * (1 - lf), (1 - leg) * (y / H > 1.05 ? 0.5 : 0));
  }
  const V = nx + 1, N = V * (ny + 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * V + i, q = a + 1, c = a + V, d = c + 1; p.idx.push(a, c, q, q, c, d, N + a, N + q, N + c, N + q, N + d, N + c); }
  for (let i = 0; i < nx; i++) { const a = ny * V + i, q = a + 1; p.idx.push(a, N + a, q, q, N + a, N + q); }
  smoothPiece(p);
  return p;
}
// A second layer that follows the body: the points of a part inside a region, moved outwards.
function layerPiece(base, from, inside, lift, part) {
  const H = base.size.height / 1.83, out = clipPiece(base.pieces[from], (x, y, z) => inside(x / H, y / H, z / H)); out.part.fill(part);
  for (let i = 0; i < out.part.length; i++) { const o = i * 3, h = lift * clamp(inside(out.pos[o] / H, out.pos[o + 1] / H, out.pos[o + 2] / H) / 0.012, 0.3, 1); for (let q = 0; q < 3; q++) out.pos[o + q] += out.nor[o + q] * h; }
  return out;
}
function wearPieces(base, list) {
  const H = base.size.height / 1.83, b = base.boneIx, L = [], man = base.kind === 'man', neckY = man ? 1.545 : 1.345 * 1.1, chestY = man ? 1.36 : 1.3, W = { spine: [[b.spine2, 1]], neck: [[b.spine2, 0.6], [b.neck, 0.4]], hips: [[b.hips, 1]] };
  const ringAt = (y, z, rx, rz, tube, part, w, tilt = 0, lump = 0) => { const g = new THREE.TorusGeometry(1, tube / rx, 9, 30); if (lump) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = 1 + lump * bump3(a.getX(i), a.getY(i), a.getZ(i) * 4, 13); a.setXYZ(i, a.getX(i) * (1 + (q - 1) * 0.4), a.getY(i) * (1 + (q - 1) * 0.4), a.getZ(i) * q); } g.computeVertexNormals(); } L.push(solidPiece(g, placeAt(0, y * H, z * H, rx * H, rz * H, rx * H, Math.PI / 2 + tilt), part, w)); };
  if (list.some(q => q === 'coat' || q === 'robe' || q === 'skirt')) ringAt(1.1, 0.011, man ? 0.192 : 0.147, man ? 0.172 : 0.132, 0.011, PART.trim, W.hips);
  for (const what of list) {
    if (what === 'coat') { L.push(skirtPiece(base, 1.11, 0.5, 0.2, 0.31, 0.26, PART.cloth)); if (!man) L.push(layerPiece(base, PART.top, (x, y, z) => man ? y - 1.06 : Math.min(y - 1.0, 0.56 - Math.abs(x), 1.485 - y + (z < 0 ? 0.02 : -0.03)), 0.013, PART.cloth)); }
    if (what === 'robe') { L.push(skirtPiece(base, 1.11, 0.1, 0.19, 0.38, 0, PART.cloth, 9)); if (!man) L.push(layerPiece(base, PART.top, (x, y, z) => man ? y - 1.05 : Math.min(y - 1.0, 0.52 - Math.abs(x), 1.49 - y), 0.013, PART.cloth)); }
    if (what === 'jacket') L.push(layerPiece(base, PART.top, (x, y, z) => man ? -1 : Math.min(y - 0.99, 0.56 - Math.abs(x), 1.485 - y + (z < 0 ? 0.02 : -0.02), z > 0.03 && y > 1.24 ? Math.abs(x) - (y - 1.24) * 0.32 + 0.004 : 9), 0.014, PART.cloth));
    if (what === 'shirt') L.push(layerPiece(base, PART.top, (x, y, z) => man ? -1 : Math.min(y - 0.99, 0.34 - Math.abs(x), 1.48 - y + (z < 0 ? 0.01 : 0)), 0.006, PART.cloth));
    if (what === 'skirt') L.push(skirtPiece(base, 1.08, 0.42, 0.172, 0.34, 0, PART.cloth, 8));
    if (what === 'apron') L.push(layerPiece(base, PART.top, (x, y, z) => Math.min(z - 0.02, 0.13 - Math.abs(x), y - 1.0, 1.44 - y), 0.01, PART.trim), skirtPiece(base, 1.06, 0.6, 0.172, 0.21, 1.95, PART.trim, 3));
    if (what === 'vest') L.push(layerPiece(base, PART.top, (x, y, z) => Math.min(0.185 - Math.abs(x) + 0.03 * (y > 1.4 ? 0 : 1), y - 1.02, 1.5 - y, z > 0 ? Math.abs(x) - 0.028 - Math.max(0, y - 1.3) * 0.25 : 9), 0.013, PART.cloth));
    if (what === 'belt') { ringAt(man ? 1.045 : 1.07, 0.012, man ? 0.168 : 0.14, man ? 0.135 : 0.125, man ? 0.014 : 0.01, PART.trim, W.hips); L.push(solidPiece(new THREE.BoxGeometry(0.07, 0.085, 0.05), placeAt(0.15 * H, 1.0 * H, 0.06 * H, H, H, H, 0, 0.9), PART.trim, W.hips), solidPiece(new THREE.BoxGeometry(0.045, 0.04, 0.016), placeAt(0, 1.045 * H, 0.152 * H, H), PART.trim, W.hips)); }
    if (what === 'scarf') { ringAt(neckY, 0.0, 0.088, 0.09, 0.034, PART.trim, W.neck, 0.16, 0.12); ringAt(neckY - 0.035, 0.008, 0.1, 0.1, 0.03, PART.trim, W.neck, 0.22, 0.12); L.push(solidPiece(new THREE.BoxGeometry(0.075, 0.34, 0.016, 2, 6, 1), placeAt(0.055 * H, (chestY - 0.02) * H, (man ? 0.142 : 0.135) * H, H, H, H, -0.08, 0, 0.1), PART.trim, W.spine)); }
    if (what === 'ruff') { ringAt(neckY - 0.012, -0.012, 0.115, 0.112, 0.045, PART.trim, W.neck, 0.2, 0.4); }
    if (what === 'pack') { L.push(solidPiece(new THREE.BoxGeometry(0.3, 0.4, 0.15, 3, 4, 2), placeAt(0, (chestY - 0.05) * H, -0.2 * H, H), PART.cloth, W.spine), solidPiece(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 10), placeAt(0, (chestY + 0.2) * H, -0.19 * H, H, H, H, 0, 0, Math.PI / 2), PART.trim, W.spine)); }
    if (what === 'pads') for (const g of [-1, 1]) L.push(solidPiece(new THREE.SphereGeometry(0.085, 12, 8), placeAt(g * (man ? 0.185 : 0.14) * H, (man ? 1.5 : 1.42) * H, -0.02 * H, 1.05 * H, 0.75 * H, 1.1 * H), PART.trim, [[b[g > 0 ? 'shoulderL' : 'shoulderR'], 0.6], [b[g > 0 ? 'armL' : 'armR'], 0.4]]));
    if (what === 'hood' && man) L.push(shellPiece(base, 'hood', PART.cloth));
  }
  return L;
}

// ---------- The material ----------
const PERSON_MATS = { kinds: { value: PART_KIND.map(k => new THREE.Vector4(...k)) } };
const PERSON_VERT = `attribute float part; uniform vec3 tint[13]; uniform vec4 kinds[13]; uniform vec4 build, face; uniform vec2 dress; uniform float bodyUp; varying vec3 vTint, vBody; varying vec4 vKind;`;
const PERSON_SHAPE = `#include <begin_vertex>
  { int pi = int(part + 0.5); vTint = tint[pi]; vKind = kinds[pi]; vBody = position * bodyUp;
    vec3 b = vBody; float mid = 1.0 - smoothstep(0.2, 0.27, abs(b.x)), low = 1.0 - smoothstep(1.46, 1.53, b.y), trunk = mid * low;
    float belly = exp(-pow((b.y - 1.1) / 0.13, 2.0)), hip = exp(-pow((b.y - 0.95) / 0.12, 2.0)), chest = exp(-pow((b.y - 1.36) / 0.14, 2.0));
    transformed += normal * trunk * (build.x * belly * 0.085 * (0.45 + 0.55 * max(normal.z, 0.0)) + build.z * hip * 0.035);
    transformed.x += b.x * trunk * build.y * chest * 0.2; transformed.z += b.z * trunk * build.y * chest * 0.14;
    if (pi >= 1 && pi <= 4) transformed += normal * build.w * 0.013 * (1.0 - trunk);
    if (bodyUp > 1.05 ? pi == 9 : pi == 2 || pi == 3) transformed += normal * dress.x * (pi == 2 ? 1.0 : 0.45) * (0.014 + 0.016 * abs(sin(b.y * 40.0 + b.z * 2.0)));
    if (pi == 0 || pi == 5 || pi == 6 || pi == 7 || pi == 8) { // the face: jaw, nose, cheeks, brow
      float jaw = 1.0 - smoothstep(1.62, 1.7, b.y), up = smoothstep(1.53, 1.58, b.y);
      transformed.x *= 1.0 + up * (face.x * 0.16 * jaw + face.z * 0.09 * exp(-pow((b.y - 1.68) / 0.03, 2.0)));
      transformed.y -= face.x * 0.006 * jaw * up * smoothstep(0.06, 0.12, b.z);
      float ns = exp(-(b.x * b.x * 2600.0 + pow((b.y - 1.688) / 0.024, 2.0))) * smoothstep(0.1, 0.13, b.z);
      transformed.z += ns * face.y * 0.017; transformed.x *= 1.0 + ns * abs(face.y) * 0.25;
      transformed.z += face.w * 0.007 * exp(-pow((b.y - 1.742) / 0.014, 2.0)) * smoothstep(0.07, 0.11, b.z);
    }
    if (pi == 8) transformed += normal * dress.y;
  }`;
const PERSON_FRAG = `varying vec3 vTint, vBody; varying vec4 vKind; vec3 folkSoft, folkStrand; float folkThin, folkKind, sheet_l = 0.5;\n`;
const PERSON_PAINT = `#ifdef USE_MAP
    vec4 sheet = texture2D(map, vUv); if (vKind.z > 0.5) sheet = vec4(1.0); diffuseColor.rgb *= sheet.rgb;
  #endif
  diffuseColor.rgb *= vTint; float wovenR = 0.0; folkKind = vKind.w > 2.5 ? 1.0 : 0.0; folkThin = 0.2;
  if (vKind.w > 2.5) { // skin: pores, warmer where the blood is close
    float po = scN(vBody * 210.0) * 0.6 + scN(vBody * 70.0) * 0.4, far = smoothstep(9.0, 2.0, length(vViewPosition)); diffuseColor.rgb *= 1.0 + (po - 0.5) * 0.16 * far;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.09, 0.95, 0.91), smoothstep(0.35, 0.8, scN(vBody * 17.0)) * 0.7); wovenR = (po - 0.5) * 0.12;
  } else if (vKind.w > 0.5 && vKind.w < 1.5) { // hair: strands
    float an = atan(vBody.x, vBody.z + 0.01) * 22.0, st = scN(vec3(an, vBody.y * 18.0, 3.0)) * 0.6 + scN(vec3(an * 2.7, vBody.y * 26.0, 9.0)) * 0.4; diffuseColor.rgb *= 0.5 + 0.95 * st; wovenR = (0.5 - st) * 0.35;
  } else if (vKind.y > 0.0) { // cloth: a weave from close by, wear, and quilted seams if it is padded
    vec2 wq = (vKind.z > 0.5 ? vBody.xy * 300.0 + vBody.z * 210.0 : vUv * 430.0); float wf = 1.0 - smoothstep(0.25, 0.8, max(fwidth(wq.x), fwidth(wq.y)));
    float twill = sin((wq.x + wq.y) * 6.283) * 0.6 + sin((wq.x - wq.y * 0.5) * 12.566) * 0.4, wear = scN(vBody * 11.0) - 0.5;
    diffuseColor.rgb *= 1.0 + twill * 0.17 * wf * vKind.y + wear * 0.3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * 1.12, 0.12 + 0.14 * wear);
    diffuseColor.rgb *= 1.0 - 0.45 * padded * smoothstep(0.3, 0.0, abs(sin(vBody.y * 40.0 + vBody.z * 2.0))); wovenR = twill * 0.1 * wf - wear * 0.14;
  }`;
function personMaterial(base, map, o) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: base.look.nor, metalness: base.kind === 'trooper' ? 0.1 : 0, roughness: 1, envMapIntensity: 0.6 });
  const B = o.build || {}, T = o.tints, u = { tint: { value: T }, kinds: PERSON_MATS.kinds, bodyUp: { value: base.up }, padded: { value: o.puff || 0 }, dress: { value: new THREE.Vector2(o.puff || 0, o.fuller || 0) },
    build: { value: new THREE.Vector4(B.belly || 0, B.chest || 0, B.hips || 0, B.limbs || 0) }, face: { value: new THREE.Vector4(B.jaw || 0, B.nose || 0, B.cheeks || 0, B.brow || 0) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = PERSON_VERT + '\n' + sh.vertexShader.replace('#include <begin_vertex>', PERSON_SHAPE);
    sh.fragmentShader = PERSON_FRAG + 'uniform float padded;\n' + SC_NOISE + sh.fragmentShader.replace('#include <map_fragment>', PERSON_PAINT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vKind.x + wovenR, 0.12, 1.0);')
      .replace('#include <normal_fragment_maps>', 'folkSoft = normal; folkStrand = vec3(0.0, 1.0, 0.0);\n#include <normal_fragment_maps>').replace('#include <lights_physical_pars_fragment>', folkLights())
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (vKind.w > 1.5 && vKind.w < 2.5) totalEmissiveRadiance += vTint * 0.3;');
  };
  m.customProgramCacheKey = () => 'person';
  m.shape = u;
  return m;
}

// ---------- Dressing somebody ----------
const PERSON_TINT = (() => { const c = new THREE.Color(); return hex => c.set(hex).clone(); })();
// The same person always looks the same; strangers get a build of their own.
function buildOf(o, figure) {
  if (o.build) return o.build;
  if (o.plain || figure === 'trooper') return null;
  const r = seededRandom(Math.abs([...(String(o.skin) + o.shirt + o.hairColor + (o.seed ?? Math.random()))].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) + 1), q = k => (r() + r() - 1) * k;
  return { belly: Math.max(-0.2, q(0.9)), chest: q(0.9), hips: q(0.8), limbs: q(1), jaw: q(1.2), nose: q(1.3), cheeks: q(1), brow: q(1.2) };
}
function dressOne(base, root, o, figure) {
  let main = null; root.traverse(q => { if (q.isSkinnedMesh) main = q; });
  const style = o.hair || (figure === 'woman' ? 'side' : 'short'), wear = [...(o.wear || [])], man = base.kind === 'man', covered = man && (wear.includes('hood') || ['spacehelm', 'helmet', 'crownhelm', 'viking', 'horned', 'bandana', 'pirate', 'wizard'].includes(o.hat));
  if (o.hat === 'hood' && man && !wear.includes('hood')) wear.push('hood');
  const beard = man && ['short', 'long', 'stubble'].includes(o.beard), key = [figure === 'trooper' ? '' : style + (covered ? 'c' : ''), beard ? o.beard : '', wear.join('+')].join('|');
  let cut = base.cuts[key];
  if (!cut) {
    const L = [];
    const without = { tie: !wear.includes('tie'), tails: !wear.includes('tails'), phones: !wear.includes('phones'), glasses: !wear.includes('glasses'), puffs: style !== 'puffs', [PART.beard]: !beard };
    for (const k in base.pieces) if (!without[k]) L.push(base.pieces[k]);
    if (figure !== 'trooper' && style !== 'bald' && style !== 'puffs') { if (man) L.push(shellPiece(base, HAIR_BASE[style] || style, PART.hair)); if (!covered || style === 'long' || style === 'braids' || style === 'bob') L.push(...hairExtras(base, style)); }
    if (man && o.beard === 'long') { const c = base.headAt, R = base.headR; L.push(solidPiece(new THREE.ConeGeometry(0.42 * R, 1.25 * R, 14, 3), placeAt(c.x, c.y - 1.12 * R, c.z + 0.66 * R, 1, 1, 0.62, Math.PI - 0.12), PART.beard, [[base.boneIx.head, 1]])); }
    if (figure !== 'trooper') L.push(...wearPieces(base, wear));
    const p = joinPieces(L); cut = base.cuts[key] = { hi: pieceGeometry(p), lo: pieceGeometry(lightPiece(p, 0.032)) };
    for (const g of [cut.hi, cut.lo]) { g.userData.shared = true; g.boundingSphere = base.ball; }
  }
  const C = PERSON_TINT, white = new THREE.Color(1, 1, 1), tone = p => skinColorFor(base, { userData: { skinAvg: base['tone' + p] } }, o.skin || '#c68a5c'), cloth = h => sunBleached(C(h)), hair = C(o.hairColor || '#2a1a10');
  const T = man ? [tone(0), tone(1), cloth(o.shirt || '#3b6fd1'), cloth(o.pants || '#3a3028'), C(o.boots || '#2a2420'), white, white, hair, hair, cloth(o.over || o.hat === 'hood' && o.hatColor || o.cape || shadeHex(o.shirt || '#3b6fd1', -0.25)), cloth(o.trim || '#6a4a30'), cloth(o.under || '#c8bfae'), cloth(o.vest || shadeHex(o.pants || '#3a3028', 0.12))]
    : figure === 'woman' ? [white, white, white, white, white, white, white, hair, hair, cloth(o.over || o.cape || shadeHex(o.shirt || '#6a8a5a', -0.25)), cloth(o.trim || '#6a4a30'), white, white]
      : [white, white, cloth(o.armor || o.shirt || '#5a5a66'), white, white, white, white, white, white, white, C(o.accent && o.accent !== 'none' ? o.accent : '#8a4038').multiplyScalar(0.26), white, white]; // painted plates, dim lamps
  if (man && (wear.includes('coat') || wear.includes('robe'))) T[PART.top] = T[PART.cloth];
  const m = personMaterial(base, figure === 'woman' && base.palette ? womanTexture(base, o) : base.look.map, { tints: T, build: buildOf(o, figure), puff: o.puff || 0, fuller: figure === 'woman' ? { afro: 0.035, curly: 0.018, long: 0.006, bob: 0.008, crop: -0.012, slick: -0.006, quiff: 0.012 }[style] || 0 : 0 });
  if (figure === 'trooper') m.shape.kinds = { value: PART_KIND.map((k, i) => new THREE.Vector4(...(i === PART.top ? [0.6, 0, 0, 0] : i === PART.trim ? [0.15, 0, 1, 2] : k))) };
  else if (figure === 'woman') m.shape.kinds = { value: PART_KIND.map((k, i) => new THREE.Vector4(...(i === PART.top ? [0.72, 0, 0, 0] : k))) };
  main.geometry = cut.hi; main.material = m; main.bind(main.skeleton, base.bind);
  main.castShadow = false; main.receiveShadow = true; main.frustumCulled = true;
  const sh = new THREE.SkinnedMesh(cut.lo, SHADOW_ONLY); sh.bind(main.skeleton, base.bind); sh.castShadow = true; sh.layers.set(2);
  sh.position.copy(main.position); sh.quaternion.copy(main.quaternion); sh.scale.copy(main.scale); main.parent.add(sh);
  LODS.push({ m: main, lo: cut.lo, hi: cut.hi, at: 9.5, lost: 0 });
  return main;
}
const SHADOW_ONLY = new THREE.MeshBasicMaterial({ color: 0 });
