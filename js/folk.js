// The people of v0.15: bodies, clothes, hair and headgear come as many small pieces on one skeleton (assets/folk.js) and are put
// together here into ONE mesh with ONE material per person, like js/people.js did for the older bodies. Load after js/stout.js.
//   material name in the file = "dye.stuff": the dye says which colour of the person is multiplied on, the stuff how it shines.
// A figure that is missing in the file, or switched off in NEW_FOLK (js/humans.js), falls back to the older body.
const DYE = { own: 0, skin: 1, eye: 2, hair: 3, top: 4, over: 5, bottom: 6, shoes: 7, trim: 8, under: 9, hat: 10, accent: 11, armor: 12, lash: 13, brow: 14 };
const STUFF = { plain: 0, skin: 1, eye: 2, hair: 3, cloth: 4, knit: 5, leather: 6, fur: 7, metal: 8, glass: 9, glow: 10, mouth: 11, lens: 12, poly: 13, nylon: 14, sole: 15 };
// roughness, metal, weave, what the shader does with it (0 nothing, 1 skin, 2 eye, 3 hair, 4 cloth, 5 glow)
const STUFF_LOOK = [[0.7, 0, 0, 0], [0.52, 0, 0, 1], [0.12, 0, 0, 2], [0.5, 0, 0, 3], [0.92, 0, 1, 4], [0.96, 0, 0.5, 4], [0.58, 0, 0, 0], [1, 0, 0, 4], [0.42, 0.9, 0, 0], [0.1, 0.35, 0, 0], [0.5, 0, 0.9, 5], [0.45, 0, 0, 6], [0.12, 0.2, 0.2, 5], [0.64, 0, 0, 0], [0.66, 0, 0, 0], [0.55, 0, 0, 0]].map(v => new THREE.Vector4(...v));
const FOLK = { sheet: null, sheetN: null, hides: { top_shirt: { hides: ['torso', 'arms', 'forearms'] }, top_jacket: { hides: ['torso', 'arms', 'forearms', 'top_shirt'] }, bottom_trousers: { hides: ['legs'] }, shoes_boots: { hides: ['feet'] } }, set: {}, pics: {}, cuts: new Map(), cover: { value: 0 }, fill: { value: 0 }, noStreet: Array.from({ length: 7 }, () => new THREE.Color(1, 1, 1)), streetOff: new THREE.Vector2(0, 0) }; // set: hair, beards and headgear for every head

// ---------- Reading the file ----------
const folkName = n => n.replace(/_primitive\d+$/, '').replace(/_\d+$/, '').replace(/\.\d+$/, '');
function folkStuff(name) {
  const [d, s] = String(name || 'own').toLowerCase().replace(/\s/g, '').split('.'), dye = DYE[d] ?? 0;
  return [dye, STUFF[s] ?? ({ skin: 1, eye: 2, hair: 3, lash: 3, brow: 3, mouth: 11, teeth: 11 }[d] ?? 0)];
}
// Turn one mesh into raw numbers in body space. at: matrix; bones: index of each bone of the mesh in the skeleton of the person (or null: head space).
function folkPiece(o, m, ix, base, name) { return sewAll(folkPieceSteps(o, m, ix, base, name)); }
function* folkPieceSteps(o, m, ix, base, name = '') {
  const g = o.geometry, a = g.attributes, n = a.position.count, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), [dy, st] = folkStuff(o.material.name), lens = /^hat_trooper/.test(name) && st === STUFF.glass, stuff = lens ? STUFF.lens : st, dye = lens ? DYE.accent : /^wear_belt/.test(name) && dy === DYE.trim ? DYE.shoes : /^lashes/.test(name) ? DYE.lash : /^brows/.test(name) ? DYE.brow : dy, p = folkRaw();
  const hang = a._hang, b = base.boneIx, ward = dye === DYE.skin ? (/^head/.test(name) ? 2 : 0) : dye === DYE.eye || stuff === STUFF.mouth ? 0 : 1;
  for (let i = 0; i < n; i++) {
    if ((i & 511) === 511) yield; v.fromBufferAttribute(a.position, i).applyMatrix4(m); p.pos.push(v.x, v.y, v.z);
    v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); p.nor.push(v.x, v.y, v.z);
    p.uv.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0);
    if (ix) for (const c of ['getX', 'getY', 'getZ', 'getW']) { p.si.push(ix[a.skinIndex[c](i)] || 0); p.sw.push(a.skinWeight[c](i)); }
    else { const w = hang ? hang.getX(i) * 0.65 : 0; p.si.push(b.head, b.spine2, 0, 0); p.sw.push(1 - w, w, 0, 0); }
    p.part.push(dye, stuff, ward === 2 && a.uv && Math.max(a.uv.getX(i), a.uv.getY(i)) > 0.501 ? 0 : ward, 0); p.move.push(0, 0, 0, 0);
  }
  for (let i = 0; i < g.index.count; i++) p.idx.push(g.index.getX(i));
  if (dye === DYE.under && /^top_(jacket|coat)/.test(name)) for (let t = 0, L = p.idx, k = p.idx = []; t < L.length; t += 3) if (Math.min(...[0, 1, 2].map(e => Math.abs(p.pos[L[t + e] * 3]))) < 0.07) k.push(L[t], L[t + 1], L[t + 2]); /* of the shirt under a jacket only the middle is ever seen; the rest would poke through */
  const mt = g.morphAttributes && g.morphAttributes.position; // whole faces, kept as differences
  if (mt && o.morphTargetDictionary) { p.morph = {}; for (const k in o.morphTargetDictionary) { const q = mt[o.morphTargetDictionary[k]], d = new Float32Array(n * 3), l = new THREE.Matrix3().setFromMatrix4(m); for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, i).applyMatrix3(l); d[i * 3] = v.x; d[i * 3 + 1] = v.y; d[i * 3 + 2] = v.z; } p.morph[k] = d; } }
  return folkTidy(p);
}
// Two materials on one mesh share one list of points: each keeps only its own.
function folkTidy(p) {
  const n = p.pos.length / 3, at = new Int32Array(n).fill(-1); let c = 0; for (const i of p.idx) if (at[i] < 0) at[i] = 1; for (let i = 0; i < n; i++) if (at[i] > 0) at[i] = c++; if (c === n) return p;
  const cut = (a, s) => { const q = new Float32Array(c * s); for (let i = 0; i < n; i++) if (at[i] >= 0) for (let e = 0; e < s; e++) q[at[i] * s + e] = a[i * s + e]; return q; };
  for (const [k, s] of FOLK_KEYS) p[k] = cut(p[k], s); for (const k in p.morph || {}) p.morph[k] = cut(p.morph[k], 3); p.idx = p.idx.map(i => at[i]); return p;
}
const folkRaw = () => ({ pos: [], nor: [], uv: [], si: [], sw: [], part: [], move: [], idx: [] });
const FOLK_KEYS = [['pos', 3], ['nor', 3], ['uv', 2], ['si', 4], ['sw', 4], ['part', 4], ['move', 4]];
function folkJoin(list) { return sewAll(folkJoinSteps(list)); }
function* folkJoinSteps(list) {
  const out = {}, n = list.reduce((s, p) => s + p.pos.length / 3, 0);
  for (const [k, size] of FOLK_KEYS) { const a = out[k] = new Float32Array(n * size); let o = 0; for (const p of list) { a.set(p[k], o); o += p[k].length; } yield; }
  out.idx = new Uint32Array(list.reduce((s, p) => s + p.idx.length, 0)); let o = 0, v = 0; for (const p of list) { for (let i = 0; i < p.idx.length; i++) out.idx[o++] = p.idx[i] + v; v += p.pos.length / 3; yield; }
  return out;
}
function folkAdd(set, name, p) { // two materials on one mesh arrive as two meshes: together again
  const q = set[name]; if (!q) { for (const [k] of FOLK_KEYS) p[k] = Float32Array.from(p[k]); p.idx = Uint32Array.from(p.idx); set[name] = p; return; } // small and tidy: they stay in memory
  const n = q.pos.length / 3, m = p.pos.length / 3, j = folkJoin([q, p]);
  if (q.morph || p.morph) { j.morph = {}; for (const k of new Set([...Object.keys(q.morph || {}), ...Object.keys(p.morph || {})])) { const d = new Float32Array((n + m) * 3); if (q.morph && q.morph[k]) d.set(q.morph[k]); if (p.morph && p.morph[k]) d.set(p.morph[k], n * 3); j.morph[k] = d; } }
  set[name] = j;
}
const isFolk = scene => { let y = false; scene.traverse(o => { if (o.isMesh && /^(head|body_head)/.test(o.name) || o.isGroup && /^(head|body_head)$/.test(o.name)) y = true; }); return y; };
function foldFolk(base) {
  const meshes = []; base.scene.updateMatrixWorld(true); base.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const main = meshes[0], names = main.skeleton.bones.map(b => b.name), back = new THREE.Matrix4().makeRotationFromQuaternion(base.frame.clone().invert());
  base.folk = true; base.boneNames = names; base.toBody = back; base.up = 1.83 / base.size.height; base.pieces = {}; base.faces = new Set(); base.boneIx = {};
  const B = findBones(base.scene); for (const id in B) base.boneIx[id] = Math.max(0, names.indexOf(B[id].name));
  for (const o of meshes) {
    const group = o.parent.isGroup && o.parent !== base.scene && !o.parent.isBone && /^[a-z]+(_[a-z0-9]+)*$/.test(o.parent.name) && !/arm|rig|skel|root/i.test(o.parent.name) ? o.parent.name : null;
    const name = folkName(group || o.name).replace(/^body_/, ''), ix = o.skeleton.bones.map(b => Math.max(0, names.indexOf(b.name)));
    const p = folkPiece(o, restOf(o, back), ix, base, name); folkAdd(base.pieces, name, p);
    if (/^head/.test(name) && p.morph) for (const k in p.morph) base.faces.add(k);
    if (o.material.map && !base.map && folkStuff(o.material.name)[0] === DYE.skin) { base.map = o.material.map; base.nor = o.material.normalMap; }
    if (o.material.map && !FOLK.sheet && folkStuff(o.material.name)[0] >= DYE.hair) { FOLK.sheet = o.material.map; FOLK.sheetN = o.material.normalMap; }
  }
  const h = base.sockets.head, hb = base.scene.getObjectByName(h.bone), x = Object.assign({}, base.scene.userData, main.userData); base.scene.traverse(o => { if (o.userData && o.userData.headR) Object.assign(x, o.userData); });
  base.headAt = x.headAt ? new THREE.Vector3(...x.headAt).applyMatrix4(back) : hb.localToWorld(h.pos.clone()).applyMatrix4(back); base.headR = x.headR || h.radius; base.extras = x;
  base.bind = main.bindMatrix.clone().multiply(restOf(main, back).invert());
  base.ball = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7).applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, main.matrixWorld).invert());
  base.look = { map: base.map || FOLK.pics['skin_' + base.kind], nor: base.nor || FOLK.pics['nor_' + base.kind], roots: FOLK.pics['roots_' + base.kind] };
  for (const o of meshes) if (o !== main) o.parent.remove(o);
  main.geometry = new THREE.BufferGeometry(); main.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); main.material = new THREE.MeshBasicMaterial(); delete main.morphTargetInfluences; delete main.morphTargetDictionary;
}
// The pictures lie beside the bodies: skin and normals of each figure, where hair grows on the head, and one sheet with everything one can wear.
async function loadFolkPics() {
  const load = (key, srgb) => new Promise(ok => {
    if (!SF_ASSETS['folk_' + key]) { ok(); return; }
    const im = new Image(); im.onerror = () => ok(); im.onload = () => { const t = new THREE.Texture(lightImage(im)); t.flipY = false; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (/^roots/.test(key)) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; FOLK.pics[key] = t; ok(); };
    im.src = 'data:image/webp;base64,' + SF_ASSETS['folk_' + key];
  });
  for (const k in SF_ASSETS.folk_pieces || {}) FOLK.hides[k] = SF_ASSETS.folk_pieces[k]; Object.assign(FOLK.hides, WEAR_HIDES);
  await Promise.all(['skin_man', 'skin_woman', 'ward'].map(k => load(k, true)).concat(['nor_man', 'nor_woman', 'roots_man', 'roots_woman', 'ward_nor'].map(k => load(k, false))));
  await loadStreetPics(); FOLK.sheet = FOLK.pics.ward || null; FOLK.sheetN = FOLK.pics.ward_nor || null;
}
// Hair, beards and headgear: one set for all heads, in sizes of the head (0 = middle of the skull).
async function loadFolkSet() {
  if (!SF_ASSETS.folk_hair) return;
  const g = await parseGlb('folk_hair'); g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => { if (!o.isMesh) return; const name = folkName(o.parent && o.parent.isGroup && o.parent !== g.scene && /_/.test(o.parent.name) ? o.parent.name : o.name); (FOLK.set[name] || (FOLK.set[name] = [])).push(o); if (o.material.map && !FOLK.sheet) { FOLK.sheet = o.material.map; FOLK.sheetN = o.material.normalMap; } });
}
// A piece of a person: from the body file, or from the common set put on this head.
function folkGet(base, name) { return sewAll(folkGetSteps(base, name)); }
function* folkGetSteps(base, name) {
  if (!FOLK_UNFIT.has(base.kind + ' ' + name) && base.pieces[name]) return base.pieces[name];
  const set = FOLK.set[name]; if (!set) return yield* makeWearSteps(base, name);
  const c = base.headAt, R = base.headR, m = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(base.frame.clone().invert())).scale(new THREE.Vector3(R, R, R)); // (the body's own upright is a degree or two off the file's)
  const own = {}; for (const o of set) { folkAdd(own, name, yield* folkPieceSteps(o, m.clone().multiply(o.matrixWorld), null, base, name)); yield; } // in base.pieces only when it is whole: somebody else may need it in between
  return base.pieces[name] = own[name];
}

// ---------- Faces ----------
// A whole face is a set of differences on the head (and on brows, lashes, eyes, teeth); beards follow the nearest point of the head.
function* folkFacedSteps(base, name, faces) {
  const p = yield* folkGetSteps(base, name); if (!p) return null;
  const list = Object.entries(faces).filter(([, w]) => w); if (!list.length) return p;
  let from = p, link = null;
  if (!p.morph) { if (!/^(beard|brows|lashes|eyes|mouth|teeth|face_)/.test(name)) return p; from = base.pieces.head; link = p.near || (p.near = yield* folkNearSteps(p, from)); }
  if (!from || !from.morph) return p;
  const pos = p.pos.slice(); let any = false;
  for (const [k, w] of list) { const d = from.morph[k]; if (!d) continue; any = true; for (let i = 0; i < pos.length / 3; i++) { const j = link ? link[i] : i; for (let c = 0; c < 3; c++) pos[i * 3 + c] += d[j * 3 + c] * w; } yield; }
  if (!any) return p;
  const q = Object.assign({}, p, { pos, nor: p.nor.slice() });
  if (p.morph) { // the light follows the new shape: old normals plus what the smooth surface changed
    const a = { pos: p.pos, idx: p.idx, nor: p.nor.slice() }, b = { pos, idx: p.idx, nor: p.nor.slice() }; yield* smoothSteps(a); yield* smoothSteps(b);
    for (let i = 0; i < pos.length; i += 3) { const x = p.nor[i] + b.nor[i] - a.nor[i], y = p.nor[i + 1] + b.nor[i + 1] - a.nor[i + 1], z = p.nor[i + 2] + b.nor[i + 2] - a.nor[i + 2], l = Math.hypot(x, y, z) || 1; q.nor[i] = x / l; q.nor[i + 1] = y / l; q.nor[i + 2] = z / l; }
  }
  return q;
}
function* folkNearSteps(p, head) {
  const cell = 0.02, grid = new Map(), H = head.pos, key = (x, y, z) => x + ',' + y + ',' + z, out = new Int32Array(p.pos.length / 3);
  for (let i = 0; i < H.length / 3; i++) { const k = key(Math.floor(H[i * 3] / cell), Math.floor(H[i * 3 + 1] / cell), Math.floor(H[i * 3 + 2] / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); if ((i & 1023) === 1023) yield; }
  for (let i = 0; i < out.length; i++) {
    if ((i & 63) === 63) yield;
    const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell); let best = 9, at = -1;
    for (let r = 1; r <= 4 && at < 0; r++) for (let u = a - r; u <= a + r; u++) for (let v = b - r; v <= b + r; v++) for (let w = c - r; w <= c + r; w++) { const l = grid.get(key(u, v, w)); if (l) for (const j of l) { const d = Math.hypot(H[j * 3] - x, H[j * 3 + 1] - y, H[j * 3 + 2] - z); if (d < best) { best = d; at = j; } } }
    out[i] = Math.max(0, at);
  }
  return out;
}
// Mouth and eyelids that move: the differences travel with the points (x, y, z, which of the two).
function* folkMovesSteps(base, name, p) {
  let src = p.morph, link = null; if (!src) { if (!/^(beard|lashes|mouth|teeth)/.test(name) || !base.pieces.head || !base.pieces.head.morph) return p; src = base.pieces.head.morph; link = p.near || (p.near = yield* folkNearSteps(p, base.pieces.head)); }
  const t = src.talk, b = src.blink; if (!t && !b) return p;
  const move = new Float32Array(p.pos.length / 3 * 4), len = (d, j) => d ? Math.hypot(d[j * 3], d[j * 3 + 1], d[j * 3 + 2]) : 0;
  for (let i = 0; i < p.pos.length / 3; i++) { const j = link ? link[i] : i, lt = len(t, j), lb = len(b, j), d = lt >= lb ? t : b; if (Math.max(lt, lb) < 1e-5) continue; move[i * 4] = d[j * 3]; move[i * 4 + 1] = d[j * 3 + 1]; move[i * 4 + 2] = d[j * 3 + 2]; move[i * 4 + 3] = lt >= lb ? 0 : 1; }
  return Object.assign({}, p, { move });
}

// ---------- Hair under headgear ----------
// How far out the inside of the headgear is in each direction from the middle of the skull; hair that would stick through is pressed in.
function* folkPressSteps(base, hair, hat) {
  const NU = 48, NV = 28, c = base.headAt, near = new Float32Array(NU * NV).fill(9), cellOf = (x, y, z, r) => { const u = Math.min(NU - 1, Math.floor((Math.atan2(x, z) / TAU + 0.5) * NU)), v = Math.min(NV - 1, Math.floor(Math.acos(clamp(y / r, -1, 1)) / Math.PI * NV)); return v * NU + u; };
  const P = hat.pos, I = hat.idx;
  for (let t = 0; t < I.length; t += 3) { if (t % 768 === 765) yield; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4 - a; b++) { const u = a / 4, v = b / 4, w = 1 - u - v, q = k => P[I[t] * 3 + k] * u + P[I[t + 1] * 3 + k] * v + P[I[t + 2] * 3 + k] * w, x = q(0) - c.x, y = q(1) - c.y, z = q(2) - c.z, r = Math.hypot(x, y, z), k = cellOf(x, y, z, r); if (r < near[k]) near[k] = r; } }
  yield; const wide = near.slice(); // one cell of margin, so that locks bend instead of being cut
  for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = v + dv; if (w < 0 || w >= NV) continue; const k = w * NU + (u + du + NU) % NU; if (near[k] < 9) wide[v * NU + u] = Math.min(wide[v * NU + u], near[k] + 0.004); }
  const pos = hair.pos.slice(), skull = base.headR * 0.8;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - c.x, y = pos[i + 1] - c.y, z = pos[i + 2] - c.z, r = Math.hypot(x, y, z) || 1, m = wide[cellOf(x, y, z, r)]; if (m < 9 && r > m - 0.004) { const k = Math.max(skull, m - 0.004 - 0.003 * Math.min(1, (r - m) / 0.05)) / r; pos[i] = c.x + x * k; pos[i + 1] = c.y + y * k; pos[i + 2] = c.z + z * k; } }
  return Object.assign({}, hair, { pos });
}

// ---------- The material ----------
const FOLK_VERT = 'attribute vec4 part; attribute vec4 move; uniform vec3 tint[15]; uniform vec4 stuffs[16]; uniform vec4 build; uniform float bodyUp, puff; uniform vec2 act; varying vec3 vTint, vBody; varying vec4 vLook; varying float vWard, vDye;';
const FOLK_SHAPE = `#include <begin_vertex>
  { int di = int(part.x + 0.5), si = int(part.y + 0.5); vTint = tint[di]; vLook = stuffs[si]; vWard = part.z; vDye = part.x; vBody = position * bodyUp;
    transformed += move.xyz * (move.w < 0.5 ? act.x : act.y);
    vec3 b = vBody; float mid = 1.0 - smoothstep(0.2, 0.27, abs(b.x)), low = 1.0 - smoothstep(1.44, 1.51, b.y), trunk = mid * low;
    float belly = exp(-pow((b.y - 1.1) / 0.13, 2.0)), hip = exp(-pow((b.y - 0.95) / 0.12, 2.0)), chest = exp(-pow((b.y - 1.36) / 0.14, 2.0));
    transformed.x += b.x * trunk * (build.x * belly * 0.22 + build.z * hip * 0.14 + build.y * chest * 0.16);
    transformed.z += b.z * trunk * (build.x * belly * (b.z > 0.0 ? 0.42 : 0.12) + build.z * hip * 0.12 + build.y * chest * 0.12);
    if (si != 1 && si != 3 || b.y < 1.45) transformed += normal * (1.0 - 2.0 * part.w) * build.w * 0.008 * (1.0 - mid) * low; // a lining (part.w = 1) goes the way of its cloth
  }`;
const FOLK_PARS = `varying vec3 vTint, vBody; varying vec4 vLook; varying float vWard, vDye; uniform sampler2D ward, wardN, street, streetN; uniform vec3 streetC[7]; uniform vec2 streetOn; uniform float cover, fill, lamp; uniform vec3 pool, poolD; uniform vec3 iris, hairTint, skinTint; uniform vec2 shave; uniform sampler2D roots; uniform vec4 irisAt; vec3 folkSoft, folkStrand; float folkThin, folkKind, sheet_l = 0.5, folkRoot = 0.0;
  uniform float noMark; // 1: our small star is left out (js/street.js, mark: false). On cap and woollen hat the next panel of the same cloth lies there instead (a panel of the cap is as wide as eleven ribs of the knit), on chest and sleeve the colour of the cloth
  vec2 plainHat(vec2 u) { if (vDye < 9.5 || vDye > 10.5 || !(u.y > 0.1465 && u.y < 0.1709 || u.y > 0.3188 && u.y < 0.3457)) return u; return u.x > 0.8105 && u.x < 0.8232 ? u + vec2(0.03057, 0.0) : u.x > 0.9893 ? u - vec2(0.03057, 0.0) : u; }
  bool starHere(vec2 u) { vec2 p = u * 2048.0, a = abs(p - vec2(267.0, 1412.5)), b = abs(p - vec2(574.0, 120.0)), c = abs(p - vec2(1366.0, 207.5)); return max(a.x, a.y) < 13.0 || max(b.x, b.y) < 13.0 || max(c.x, c.y) < 13.0; }\n`;
const FOLK_PAINT = `
  #ifdef FOLK_COARSE // Light: one point of the picture is half a centimetre of a body three metres away: no pores, no twill, no finest grain
  #define FINE(p) 0.5
  #else
  #define FINE(p) scN(p)
  #endif
  vec4 skinT = texture2D(map, vUv), wardT = texture2D(ward, vUv), sheet = vWard > 0.5 && vWard < 1.5 ? wardT : skinT; vec3 dyed = vTint; float wovenR = 0.0;
  if (streetOn.x > 0.5) { // street clothes have a picture of their own (js/street.js): brightness, roughness, and in alpha a scale of four colours
    vec4 sT = texture2D(street, vUv); vec2 sUx = dFdx(vUv), sUy = dFdy(vUv); if (noMark > 0.5 && vWard > 2.5) { vec2 sU = plainHat(vUv); if (sU.x != vUv.x) sT = textureGrad(street, sU, sUx, sUy); } if (vWard > 2.5) { float sl = dot(sT.rgb, vec3(0.299, 0.587, 0.114)), q = sT.a * 4.0 - 1.0; if (noMark > 0.5 && starHere(vUv)) q = 2.0; bool shoe = vDye > 6.5 && vDye < 7.5; vec3 c0 = shoe ? streetC[3] : vDye > 9.5 && vDye < 10.5 ? streetC[6] : streetC[0], c1 = shoe ? streetC[5] : streetC[2], c3 = shoe ? streetC[4] : streetC[1];
      sheet = vec4(vec3(sl * sl), 1.0); dyed = q < 1.0 ? mix(c0, c1, clamp(q, 0.0, 1.0)) : q < 2.0 ? mix(c1, vTint, q - 1.0) : mix(vTint, c3, q - 2.0); wovenR = (sT.r - sT.g) * 3.15; dyed += vec3(0.032, 0.0325, 0.0345) * (1.0 - smoothstep(0.0, 0.14, dot(dyed, vec3(0.3, 0.6, 0.1)))); // even black cloth gives back four parts in a hundred of the light
      if (streetOn.y > 0.001) { float drip = scN(vBody * vec3(26.0, 7.0, 26.0)) * 0.6 + FINE(vBody * 70.0) * 0.4, on = max(smoothstep(1.24, 1.50, vBody.y), smoothstep(0.42, 0.06, vBody.y) * 0.8), wet = streetOn.y * smoothstep(0.28, 0.62, on * 0.75 + drip * 0.5 - 0.12); dyed *= 1.0 - 0.42 * wet; wovenR -= (vLook.x + wovenR) * 0.45 * wet; } } } /* rain darkens shoulders, cap and hems, and they shine */
  folkKind = floor(vLook.w + 0.5);
  #ifndef FOLK_SOLID
  if (folkKind == 3.0) { vec2 tz = vec2(textureSize(ward, 0)), du = dFdx(vUv) * tz, dv = dFdy(vUv) * tz; float lod = max(0.0, 0.5 * log2(max(dot(du, du), dot(dv, dv)))), fine = step(12.5, vDye) * step(vDye, 13.5), a = clamp((sheet.a * (1.0 + 0.28 * lod * (1.0 - fine)) - mix(0.42, 0.5 + 0.12 * lod, fine)) / max(fwidth(sheet.a), 0.02) + 0.5, 0.0, 1.0); if (a < (cover > 0.5 ? 0.08 : 0.5)) discard; diffuseColor.a = cover > 0.5 ? a : 1.0; }
  #endif
  if (folkKind == 4.0) sheet.rgb = mix(sheet.rgb, vec3(0.55), max((vWard > 2.5 ? 0.0 : 0.5) * smoothstep(0.55, 0.15, sheet.g), vDye > 4.5 && vDye < 5.5 && vWard < 2.5 ? 0.85 * smoothstep(0.96, 0.84, vBody.y) : 0.0)); /* the shadows painted into the cloth stay light: the sun makes its own */
  diffuseColor.rgb *= sheet.rgb; sheet_l = sheet.g;
  if (folkKind == 2.0) { float ir = 1.0 - smoothstep(irisAt.z * 0.945, irisAt.z * 1.055, distance(vUv, irisAt.xy)); float wm = min(1.0, 0.06 + 3.8 * dot(skinTint, vec3(0.30, 0.59, 0.11))); /* the white follows the skin round it: the same white in every face glowed out of the dark ones */ diffuseColor.rgb = sheet.rgb * mix(vec3(0.62, 0.59, 0.56) * wm, iris * irisAt.w * min(1.0, wm * 1.6), ir); }
  else diffuseColor.rgb *= dyed;
  if (folkKind == 6.0) diffuseColor.rgb = mix(sheet.rgb * vec3(0.50, 0.46, 0.40), vec3(0.055, 0.016, 0.013) * (0.5 + sheet.r), smoothstep(0.06, 0.25, sheet.r - sheet.g)); // inside the mouth it is dark; teeth are not white
  if (vWard > 1.5 && vWard < 2.5) { vec3 rt = texture2D(roots, vUv * 2.0).rgb; folkRoot = clamp((rt.g * shave.x * 1.6 + rt.b - 0.85) / 0.5, 0.0, 1.0) * min(shave.x * 1.2, 0.8) + clamp((rt.r * 1.8 + rt.b - 1.05) / 0.4, 0.0, 1.0) * shave.y; diffuseColor.rgb = mix(diffuseColor.rgb, hairTint * (0.34 + 0.40 * rt.b), clamp(folkRoot, 0.0, 0.94)); }
  if (folkKind == 1.0) { // skin: pores from very close
    float po = FINE(vBody * 260.0) * 0.6 + FINE(vBody * 90.0) * 0.4, far = smoothstep(3.0, 0.6, length(vViewPosition)); diffuseColor.rgb *= 1.0 + (po - 0.5) * 0.10 * far; wovenR = (po - 0.5) * 0.14 * far;
  } else if (folkKind == 4.0) { // cloth: a weave from close by, and wear
    float wf = 0.0, twill = 0.0, wear = scN(vBody * 11.0) * 0.6 + FINE(vBody * 31.0) * 0.4 - 0.5;
    #ifndef FOLK_COARSE
    vec2 wq = vUv * 900.0; wf = 1.0 - smoothstep(0.25, 0.8, max(fwidth(wq.x), fwidth(wq.y))); twill = sin((wq.x + wq.y) * 6.283) * 0.6 + sin((wq.x - wq.y * 0.5) * 12.566) * 0.4;
    #endif
    diffuseColor.rgb *= 1.0 + twill * 0.12 * wf * vLook.z + wear * 0.22;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * 1.08, clamp(0.10 + 0.25 * wear, 0.0, 1.0)); wovenR += twill * 0.06 * wf - wear * 0.10;
  }`;
// Light on skin goes a little round the corner, red furthest, and shines through ears and nostrils; hair shines along its strands; wool has a soft edge.
const FOLK_LIGHT = `
  if (folkKind == 1.0) {
    vec3 w = vec3(0.20, 0.13, 0.11), nl = vec3(dot(folkSoft, directLight.direction), dot(mix(folkSoft, geometry.normal, 0.5), directLight.direction), dot(geometry.normal, directLight.direction));
    vec3 lit = saturate((nl + w) / (1.0 + w)); lit = mix(saturate(nl), lit, 0.75); vec3 back = directLight.color * pow(saturate(dot(geometry.viewDir, -normalize(directLight.direction + folkSoft * 0.35))), 2.5) * folkThin;
    reflectedLight.directDiffuse += directLight.color * lit * BRDF_Lambert(material.diffuseColor) + back * vec3(0.80, 0.30, 0.18) * material.diffuseColor * 0.45;
  } else if (folkKind == 3.0) {
    vec3 hv = normalize(directLight.direction + geometry.viewDir); float th = dot(folkStrand, hv), th2 = dot(normalize(folkStrand + geometry.normal * 0.18), hv), s1 = pow(sqrt(max(0.0, 1.0 - th * th)), 70.0), s2 = pow(sqrt(max(0.0, 1.0 - th2 * th2)), 18.0), wrap = saturate((dot(geometry.normal, directLight.direction) + 0.25) / 1.25);
    reflectedLight.directDiffuse += directLight.color * wrap * BRDF_Lambert(material.diffuseColor); reflectedLight.directSpecular += directLight.color * wrap * (vec3(0.011) * (s1 + 0.16 * s2) * (0.25 + 1.3 * sheet_l) + material.diffuseColor * (0.20 * s1 + 0.34 * s2));
  } else { reflectedLight.directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor); if (folkKind == 4.0) reflectedLight.directDiffuse += irradiance * material.diffuseColor * pow(1.0 - saturate(dot(geometry.normal, geometry.viewDir)), 3.0) * 0.35; }
}
void RE_IndirectDiffuse_Physical`;
function folkLights() {
  const c = THREE.ShaderChunk.lights_physical_pars_fragment, a = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometry.viewDir, geometry.normal, material.specularColor, material.specularF90, material.roughness );', b = /reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);\s*\}\s*void RE_IndirectDiffuse_Physical/;
  if (!c.includes(a) || !b.test(c)) throw new Error('light code of three.js has changed');
  return c.replace(a, 'if (folkKind != 3.0) ' + a).replace(b, FOLK_LIGHT);
}
const folkIris = x => x.eyeAt ? [x.eyeAt[0] / 2048, x.eyeAt[1] / 2048, x.irisR * x.eyeAt[2] / 2048] : x.iris || [0.5, 0.5, 0.2];
function folkMaterial(base, o, tints, extra) {
  const m = new THREE.MeshStandardMaterial({ map: base.look.map, normalMap: base.look.nor, metalness: 0, roughness: 1, envMapIntensity: 0.6, side: THREE.DoubleSide });
  if (GFX.quality === 'light') m.defines = Object.assign({}, m.defines, { FOLK_COARSE: 1 });
  m.shadowSide = THREE.DoubleSide; m.outside = true; m.alphaToCoverage = true; // the edges of hair are softened by the picture's own smoothing: nothing to sort
  const B = extra.build || {}, u = { tint: { value: tints }, stuffs: { value: STUFF_LOOK }, bodyUp: { value: base.up }, puff: { value: o.puff || 0 }, act: { value: new THREE.Vector2() }, build: { value: new THREE.Vector4(B.belly || 0, B.chest || 0, B.hips || 0, B.limbs || 0) },
    ward: { value: FOLK.sheet || base.look.map }, wardN: { value: FOLK.sheetN || base.look.nor }, street: { value: extra.street ? STREET.pic : FOLK.sheet || base.look.map }, streetN: { value: extra.street ? STREET.nor : FOLK.sheetN || base.look.nor }, streetC: { value: extra.street || FOLK.noStreet }, noMark: { value: extra.street && extra.street.plain ? 1 : 0 }, streetOn: { value: extra.street && STREET.pic ? STREET.on : FOLK.streetOff }, cover: FOLK.cover, fill: FOLK.fill, lamp: { value: 0 }, uLens: { value: 1 }, pool: { value: new THREE.Vector3() }, poolD: { value: new THREE.Vector3(0, 1, 0) }, iris: { value: extra.iris }, irisAt: { value: new THREE.Vector4(...folkIris(base.extras), 2.0) }, roots: { value: base.look.roots || base.look.map }, hairTint: { value: tints[DYE.hair] }, skinTint: { value: tints[DYE.skin] }, shave: { value: base.look.roots ? extra.shave : new THREE.Vector2() }, glowEye: { value: extra.glowEye || new THREE.Color(0, 0, 0) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = FOLK_VERT + '\n' + sh.vertexShader.replace('#include <begin_vertex>', FOLK_SHAPE)
      .replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace(/shadowWorldNormal \* directionalLightShadows\[ i \]\.shadowNormalBias/, 'shadowWorldNormal * (int(part.y + 0.5) == 3 || int(part.y + 0.5) == 7 ? 0.03 : directionalLightShadows[ i ].shadowNormalBias)')); // hair looks for its shadow a little outside: locks do not blacken each other
    sh.fragmentShader = FOLK_PARS + 'uniform vec3 glowEye;\n' + SC_NOISE + sh.fragmentShader.replace('void main() {', 'uniform float uLens;\nvoid main() {\n  if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uLens) discard;').replace('#include <map_fragment>', FOLK_PAINT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(vLook.x + wovenR, 1.0, min(folkRoot, 1.0)), 0.06, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;')
      .replace('#include <normal_fragment_maps>', `
        bool fur = vLook.x > 0.99; if (folkKind == 3.0 || fur) normal *= faceDirection; // locks (and the tufts of a fur) are lit as one mass, whichever side one sees
        folkSoft = normal; { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y; float dt = max(dot(T, T), dot(B, B)), sc = dt == 0.0 ? 0.0 : faceDirection * inversesqrt(dt);
          { vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, fall = up - normal * dot(up, normal), own = normalize(B + 1e-9); if (dot(own, fall) < 0.0) own = -own; folkStrand = normalize(normalize(fall + 1e-5) + own * 0.35); } /* hair falls: one band of light over all locks */ vec3 mapN = (vWard > 0.5 && vWard < 1.5 ? texture2D(wardN, vUv) : texture2D(normalMap, vUv)).xyz * 2.0 - 1.0; if (streetOn.x > 0.5) { vec3 sN = texture2D(streetN, vUv).xyz * 2.0 - 1.0; if (vWard > 2.5) { vec2 sU = noMark > 0.5 ? plainHat(vUv) : vUv; if (sU.x != vUv.x) sN = textureGrad(streetN, sU, s0, s1).xyz * 2.0 - 1.0; mapN = sN; } } if (folkKind == 2.0 || folkKind == 3.0 || fur) mapN = vec3(0.0, 0.0, 1.0); normal = normalize(T * (mapN.x * sc) + B * (mapN.y * sc) + normal * mapN.z); }
        { vec3 hp = (vBody / bodyUpF - headIn.xyz) / headIn.w; folkThin = folkKind == 1.0 ? clamp(smoothstep(0.62, 0.86, abs(hp.x)) * step(-0.75, hp.y) + 0.5 * smoothstep(0.88, 1.08, hp.z) * step(abs(hp.x), 0.3) + 0.12, 0.0, 1.0) : 0.0; }`)
      .replace('#include <lights_physical_pars_fragment>', folkLights())
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if (folkKind == 1.0) { material.specularColor = vec3(0.028 * (1.0 - 0.85 * min(folkRoot, 1.0))); } if (folkKind == 3.0) material.specularColor = min(vec3(0.012), material.diffuseColor * 0.12 + 0.001);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (folkKind == 5.0) totalEmissiveRadiance += vTint * vLook.z; if (folkKind == 2.0) totalEmissiveRadiance += glowEye;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n if (vWard > 2.5 && streetOn.x > 0.5) { float nap = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5); reflectedLight.indirectDiffuse += (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) / max(material.diffuseColor, vec3(0.004)) * nap * (vLook.x < 0.7 ? 0.075 : 0.040); } // woven cloth shines along its edges, and folds stay to be seen at night
 if (lamp < -0.001 && folkKind > 0.5 && folkKind < 3.5) { // somebody in a dark street (js/today.js): a little light on the face, as from the nearest window; below -1 it is the telephone in the hand, cold and from below
          bool tel = lamp < -1.0; float a = tel ? -lamp - 1.0 : -lamp, up = smoothstep(headIn.y - 1.7 * headIn.w, headIn.y - 1.0 * headIn.w, vBody.y / bodyUpF), ed = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0), ky = saturate((dot(normal, normalize(tel ? vec3(0.10, -0.55, 0.80) : vec3(0.42, 0.40, 0.80))) + 0.15) / 1.15);
          reflectedLight.indirectDiffuse += material.diffuseColor * a * up * (folkKind == 3.0 ? 0.3 : 1.0) * (0.18 + 0.82 * ky * ky) * (tel ? vec3(0.80, 0.93, 1.10) : vec3(1.0, 0.92, 0.80)); if (folkKind != 2.0) reflectedLight.indirectSpecular += a * up * ed * 0.10 * vec3(0.84, 0.93, 1.0); }
 if (pool.x > 0.001) { vec3 pd = normalize((viewMatrix * vec4(poolD, 0.0)).xyz); float pl = saturate((dot(normal, pd) + 0.25) / 1.25); reflectedLight.directDiffuse += material.diffuseColor * pool * (0.10 + 0.90 * pl * pl); if (folkKind != 2.0) reflectedLight.directSpecular += pool * 0.05 * (1.0 - roughnessFactor) * pow(saturate(dot(reflect(-normalize(vViewPosition), normal), pd)), 18.0); } // the street lamps round somebody (js/today.js, lampOn)
 if (folkKind > 0.5 && folkKind < 3.5) reflectedLight.indirectDiffuse += material.diffuseColor * fill * (0.35 + 0.65 * saturate(normal.z)) * vec3(1.0, 0.95, 0.9);
        #if NUM_DIR_LIGHTS > 0
        if (fill > 0.001) { // the lamp of a conversation: a big soft one from the sunny side, an edge of light from behind on the other, a spark in the eye
          float sd = directionalLights[0].direction.x < 0.0 ? -1.0 : 1.0; vec3 kd = normalize(vec3(sd * 0.62, 0.42, 0.66)), vd = normalize(vViewPosition), sn = folkKind == 1.0 ? folkSoft : normal;
          float ky = saturate((dot(sn, kd) + 0.22) / 1.22), ed = pow(1.0 - saturate(dot(sn, vd)), 3.0) * smoothstep(-0.15, 0.6, -sd * sn.x + 0.5 * sn.y);
          reflectedLight.indirectDiffuse += material.diffuseColor * fill * 2.6 * ky * ky * ky * vec3(1.0, 0.93, 0.84);
          reflectedLight.indirectSpecular += fill * ed * (folkKind == 3.0 ? 0.55 : folkKind == 1.0 ? 0.42 : 0.16) * vec3(0.86, 0.94, 1.0) * (0.25 + material.diffuseColor * 2.4);
          if (folkKind == 2.0) reflectedLight.indirectSpecular += fill * 9.0 * pow(saturate(dot(reflect(-vd, normal), normalize(kd + vec3(0.0, 0.18, 0.0)))), 260.0);
          if (lamp > 0.001) reflectedLight.indirectDiffuse += material.diffuseColor * lamp * (0.12 + ky * ky) * mix(0.3, 1.0, smoothstep(headIn.y - 2.4 * headIn.w, headIn.y - 0.9 * headIn.w, vBody.y / bodyUpF)) * vec3(1.0, 0.89, 0.74); // more of it for the face of one person who speaks in the dark (js/talkcam.js)
        }
        #endif`)
      .replace('#include <output_fragment>', `
        if (folkKind == 1.0 || folkKind == 3.0) { // the eye forgives a purple sky, but not a purple face: part of the light's colour is taken out, and pale skin never burns out
          vec3 bd = max(material.diffuseColor, vec3(0.004)), li = outgoingLight / bd; float ll = dot(li, vec3(0.3, 0.55, 0.15)); outgoingLight = bd * mix(li, vec3(ll) * vec3(1.03, 1.0, 0.96), clamp(0.18 + 2.6 * fill, 0.0, 0.6));
          float lum = dot(outgoingLight, vec3(0.3, 0.6, 0.1)), top = 0.27; if (folkKind == 1.0 && lum > top) outgoingLight *= (top + (lum - top) / (1.0 + (lum - top) * 2.8)) / lum;
        }
        gl_FragColor = vec4(outgoingLight, diffuseColor.a);`);
    sh.fragmentShader = 'uniform float bodyUpF; uniform vec4 headIn;\n' + sh.fragmentShader; Object.assign(sh.uniforms, { bodyUpF: { value: base.up }, headIn: { value: new THREE.Vector4(base.headAt.x, base.headAt.y, base.headAt.z, base.headR) } });
  };
  m.customProgramCacheKey = () => 'lensfolk'; /* stepping aside before the lens is built in (js/look.js, stepAside, knows it by the name): the hero, whoever has a name and the people in the street are one program, and one costs half a second on a card */ m.shape = u; return m;
}

// ---------- Dressing somebody ----------
const FOLK_BUSHY = new Set('brann voss ves'.split(' ')), FOLK_OLD = new Set('mira brann voss'.split(' '));
const FOLK_HAIR = { spiky: 'tousled', none: 'bald' }, FOLK_HATS = { crownhelm: 'crownhelm', horned: 'viking', pirate: 'hood', wizard: 'hood' };
// Pieces of the file that do not look right: the robe (torn hem), the man's scarf (sinks into his collar). js/wardrobe.js makes others.
const FOLK_UNFIT = new Set(['man top_robe', 'woman top_robe', 'man wear_scarf']);
const has = (base, n) => !!(base.pieces[n] || FOLK.set[n]) && !FOLK_UNFIT.has(base.kind + ' ' + n) || typeof WEAR !== 'undefined' && !!WEAR[n];
// The light version of a piece, if it covers the same body: one that is shorter by a hand would make a coat lose its tails far away.
function folkFar(base, k) {
  if (!has(base, k + '_lo')) return false; const a = folkGet(base, k), b = folkGet(base, k + '_lo'); if (b.reach === undefined) for (const p of [a, b]) { p.reach = 9; for (let i = 1; i < p.pos.length; i += 3) if (p.pos[i] < p.reach) p.reach = p.pos[i]; }
  return b.reach < a.reach + 0.12;
}
const firstOf = (base, ...n) => n.find(k => has(base, k));
// Who wears what: names of pieces, from the inside out.
function folkOutfit(base, o, figure) {
  const hood = o.hat === 'hood' || (o.wear || []).includes('hood'); // the long coat goes with a hood, or whoever chose it; everybody else wears the jacket
  const w = new Set(o.wear || []), L = ['head', 'eyes', 'mouth', 'teeth', FOLK_BUSHY.has(o.face) && has(base, 'brows_bushy') ? 'brows_bushy' : 'brows', 'lashes', 'hands', 'torso', 'arms', 'forearms', 'legs', 'feet'], add = (...n) => { const k = firstOf(base, ...n); if (k) L.push(k); return k; }, armor = NEW_FOLK.trooper && (figure === 'trooper' || !!o.armor);
  if (armor && has(base, 'top_armor')) { add('top_armor'); add('bottom_armor', 'bottom_trousers'); add(...(w.has('kicks') ? ['shoes_kicks'] : []), 'shoes_armor', 'shoes_boots'); }
  else {
    const street = Object.keys(STREET_TOPS).find(k => w.has(k)), coat = street ? STREET_TOPS[street] : w.has('robe') ? 'top_robe' : w.has('coat') ? o.plain || hood || w.has('long') ? 'top_coat' : 'top_jacket' : o.puff || w.has('parka') ? 'top_parka' : w.has('tails') ? 'top_tails' : w.has('jacket') ? 'top_jacket' : w.has('vest') ? 'top_vest' : null;
    add('top_shirt'); if (coat) add(coat, 'top_jacket');
    if (coat === 'top_coat') { w.add('belt'); if (!hood) w.add('cowl'); } /* a belt covers the seam at the waist of the long coat; its hood hangs down behind */ else if (coat === 'top_jacket' && (w.has('coat') || o.puff) && !hood && !w.has('scarf') && !w.has('ruff')) w.add('cowl');
    if (w.has('skirt')) add('bottom_skirt'); add(...(w.has('trackpants') ? ['bottom_track'] : w.has('loose') ? ['bottom_loose'] : []), 'bottom_trousers'); add(...(w.has('kicks') ? ['shoes_kicks'] : []), 'shoes_boots'); if (street) for (const k of ['belt', 'cowl', 'ruff', 'apron', 'pads']) w.delete(k); if (street === 'hoodie' && !o.cape && !hood && !w.has('pack') && !w.has('rucksack') && o.hat !== 'headscarf') add('top_hood'); /* the hood let down; a cape or a pack lies where it would hang */ // legs stay under a skirt: the hem swings
  }
  if (L.includes('top_robe') || L.includes('top_parka')) for (const k of ['belt', 'cowl', 'ruff', 'apron', 'scarf']) if (k !== 'scarf' || L.includes('top_parka')) w.delete(k); // these bring their own collar
  if (w.has('unbelted')) w.delete('belt'); if (o.cape) { w.delete('cowl'); const i = L.indexOf('top_parka'); if (i >= 0) L[i] = 'top_parka_cape'; } // the cape lies where a hood would hang
  if (L.includes('top_coat')) w.delete('apron'); // under a coat it would only show as a rag
  for (const k of ['belt', 'cowl', 'scarf', 'ruff', 'pack', 'rucksack', 'tote', 'phones', 'pads', 'apron']) if (w.has(k)) add('wear_' + (k === 'scarf' && base.kind === 'man' && L.some(q => /^top_(coat|jacket|vest|tails)/.test(q)) && typeof WEAR !== 'undefined' ? 'scarf_over' : k));
  if (w.has('glasses')) add('face_goggles', 'face_glasses'); if (o.mask) add('face_mask');
  const beard = ['short', 'long', 'moustache'].includes(o.beard) ? add('beard_' + o.beard, 'beard_short') : null;
  let hat = o.hat && o.hat !== 'none' ? FOLK_HATS[o.hat] || o.hat : w.has('hood') ? 'hood' : null; if (hat === 'visor' && figure === 'trooper' && !o.plain) hat = 'trooper';
  if (hat) hat = firstOf(base, 'hat_' + hat, ...(armor ? ['hat_trooper', 'hat_helmet'] : []));
  const style = FOLK_HAIR[o.hair] || o.hair || (base.kind === 'woman' ? 'bun' : 'short'), hair = style === 'bald' ? null : firstOf(base, 'hair_' + style, base.kind === 'woman' ? 'hair_bun' : 'hair_short', 'hair_short');
  const c = new THREE.Color(o.skin || '#b57f5a'), deep = 0.25 * c.r + 0.65 * c.g + 0.1 * c.b < 0.115, tile = o.old || FOLK_OLD.has(o.face) ? 'old' : deep ? 'deep' : '';
  return { list: L, hat, hair, cap: style !== 'bald' && has(base, 'hair_cap'), beard, tile, bald: style === 'bald' };
}
// How somebody usually looks at the world. A frown below zero is a raised, relaxed brow.
const FOLK_CALM = { frown: -0.55, smile: 0.15 }, FOLK_MOOD = { mira: { smile: 0.6, frown: -0.95 }, tobi: { smile: 0.55, frown: -0.7 }, kiri: { smile: 0.45, frown: -0.65 }, ilo: { smile: 0.4, frown: -0.7 }, zara: { smile: 0.35, frown: -0.5 }, sera: { smile: 0.25, frown: -0.6 }, dex: { smile: 0.1, frown: -0.15 }, brann: { frown: -0.1 }, ves: { smile: 0.1, frown: -0.2 }, voss: { frown: 0.4 }, warm: { smile: 0.55, frown: -0.9 }, grumpy: { frown: -0.15, smile: -0.05 }, tired: { frown: -1.15, smile: -0.12, blink: 0.34 }, amused: { frown: -1.15, smile: 0.95 }, elsewhere: { frown: -1.3, smile: 0.08, blink: 0.10 }, cold: { frown: -0.05, smile: -0.30, blink: 0.22 }, reading: { frown: -0.7, smile: 0.12, blink: 0.30 }, plain: { frown: -0.95, smile: 0.22 } }; // warm: for anybody whose look says temper: 'warm'
const folkRandom = o => seededRandom(Math.abs([...(String(o.skin) + o.shirt + o.hairColor + (o.seed ?? ''))].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) + 1);
function folkFaces(base, o) {
  const all = [...base.faces].filter(k => /^face_/.test(k)), r = folkRandom(o); if (!all.length) return {};
  const own = o.face && ['face_' + o.face, `face_${base.kind === 'woman' ? 'w' : 'm'}_${o.face}`].find(k => base.faces.has(k)); if (own) return Object.assign({ [own]: 1 }, FOLK_MOOD[o.temper] || FOLK_MOOD[o.face] || FOLK_CALM);
  const free = all.filter(k => /^face_[mw]_[a-z]$/.test(k)), L = free.length ? free : all, calm = o.glowEyes || o.mask ? {} : FOLK_CALM; if (o.plain) return Object.assign({}, calm);
  const a = L[Math.floor(r() * L.length)], b = L[Math.floor(r() * L.length)], t = r() * 0.5; return Object.assign(a === b ? { [a]: 1 } : { [a]: 1 - t, [b]: t }, calm);
}
// A heavy build is one more set of differences, on the body and on everything worn over it.
const folkCan = (base, morph) => Object.values(base.pieces).some(p => p.morph && p.morph[morph]);
function* folkGeometrySteps(p) {
  const g = new THREE.BufferGeometry(), n = p.pos.length / 3, F = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
  F('position', new Float32Array(p.pos), 3); F('normal', new Float32Array(p.nor), 3); F('uv', new Float32Array(p.uv), 2); yield; F('skinIndex', new Uint8Array(p.si), 4); F('skinWeight', new Float32Array(p.sw), 4); yield; F('part', new Uint8Array(p.part), 4); F('move', new Float32Array(p.move), 4); yield;
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(p.idx) : new Uint32Array(p.idx), 1)); g.userData.shared = true; g.userData.front = p.front || 0; return g;
}
// The same body without its lining, for its shadow: the same corners, a shorter list.
function folkBare(g) { if (!g.userData.front) return g; let b = g.userData.bare; if (!b) { b = g.userData.bare = new THREE.BufferGeometry(); for (const k in g.attributes) b.setAttribute(k, g.attributes[k]); b.setIndex(g.index); b.setDrawRange(0, g.userData.front); b.boundingSphere = g.boundingSphere; b.userData.shared = true; } return b; }
// Light, some steps away: corners that lie closer together than one can see become one, and there is no lining. A body of seven thousand triangles seventy points high has several triangles in each point of the picture, and each of them is painted.
const FOLK_STEP = { brow: 0.008, eye: 0.011, head: 0.016, body: 0.05 }; // metres. Brows, lashes and eyes are what makes a face: they keep more of their corners
const folkAfar = g => (g.userData.base ? g.userData.afar || (g.userData.afar = folkThinned(g.userData.base, g)) : g);
const folkSpeck = g => (g.userData.base ? g.userData.speck || (g.userData.speck = folkThinned(g.userData.base, g, 2.4)) : g); // beyond 25 m, forty points high: whoever has a name keeps a body as far as fifty metres
const folkShapes = cut => [cut.hi, cut.lo].flatMap(g => [g, g.userData.bare, g.userData.afar, g.userData.speck].filter(Boolean)); // every shape that belongs to one set of clothes: js/dress.js gives them back together
function folkThinned(base, g, wide) { return sewAll(folkThinnedSteps(base, g, wide)); }
function* folkThinnedSteps(base, g, wide = 1) {
  const A = g.attributes, P = A.position.array, N = A.normal.array, U = A.uv.array, K = A.part.array, up = base.up, n = A.position.count, to = new Uint32Array(n), place = new Uint32Array(n), at = new Map(), S = [], V = []; // S: places (one position, one hold on the bones), V: corners (a place in one cloth and one spot of its picture)
  const like = (a, b) => N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2];
  for (let i = 0; i < n; i++) {
    if ((i & 1023) === 1023) yield; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], head = y * up > 1.44 && Math.abs(x * up) < 0.17, dye = K[i * 4], look = dye === DYE.brow || dye === DYE.lash ? 2 : dye === DYE.eye ? 3 : head ? 1 : 0, c = (look === 2 ? FOLK_STEP.brow : look === 3 ? FOLK_STEP.eye : look ? FOLK_STEP.head : FOLK_STEP.body) * wide / up, key = (Math.floor(x / c) + 1024) * 4194304 + (Math.floor(y / c) + 1024) * 2048 + Math.floor(z / c) + 1024 + look * 8589934592;
    let L = at.get(key); if (!L) at.set(key, L = []); let s = L.find(q => like(S[q].own, i) > -0.3); if (s === undefined) { L.push(s = S.length); S.push({ own: i, x: 0, y: 0, z: 0, n: 0, v: [] }); } // the two sides of a cloth stay two
    const q = S[s]; q.x += x; q.y += y; q.z += z; q.n++; place[i] = s;
    let v = q.v.find(k => { const o = V[k].own; return K[o * 4] === K[i * 4] && K[o * 4 + 1] === K[i * 4 + 1] && K[o * 4 + 2] === K[i * 4 + 2] && Math.abs(U[o * 2] - U[i * 2]) + Math.abs(U[o * 2 + 1] - U[i * 2 + 1]) < 0.05; }); if (v === undefined) { q.v.push(v = V.length); V.push({ own: i, s, a: 0, b: 0, c: 0, u: 0, w: 0, n: 0 }); }
    const o = V[v]; o.a += N[i * 3]; o.b += N[i * 3 + 1]; o.c += N[i * 3 + 2]; o.u += U[i * 2]; o.w += U[i * 2 + 1]; o.n++; to[i] = v;
  }
  yield; const G = {}, m = V.length, I = g.index.array, end = g.userData.front || I.length, idx = [], seen = new Set(); for (const k in A) { const w = A[k].itemSize, from = A[k].array, b = G[k] = new from.constructor(m * w), bone = /^skin/.test(k); for (let q = 0; q < m; q++) { const o = bone ? S[V[q].s].own : V[q].own; for (let j = 0; j < w; j++) b[q * w + j] = from[o * w + j]; } yield; }
  V.forEach((o, q) => { const s = S[o.s], l = Math.hypot(o.a, o.b, o.c) || 1; G.position.set([s.x / s.n, s.y / s.n, s.z / s.n], q * 3); G.normal.set([o.a / l, o.b / l, o.c / l], q * 3); G.uv.set([o.u / o.n, o.w / o.n], q * 2); });
  yield; for (let i = 0; i < end; i += 3) { if (i % 6144 === 6141) yield; const a = place[I[i]], b = place[I[i + 1]], c = place[I[i + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), [q, w] = lo === a ? [b, c] : lo === b ? [c, a] : [a, b], k = (lo * 65536 + q) * 65536 + w; /* the same triangle the other way round is another one: a lock has two sides */ if (!seen.has(k)) { seen.add(k); idx.push(to[I[i]], to[I[i + 1]], to[I[i + 2]]); } }
  const out = new THREE.BufferGeometry(); for (const k in A) out.setAttribute(k, new THREE.BufferAttribute(G[k], A[k].itemSize, A[k].normalized)); out.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); out.boundingSphere = base.ball; out.userData.shared = true; return out;
}
// The skin of the face comes in three kinds side by side: young, old, deep.
function folkTile(p, tile) { const uv = p.uv.slice(); for (let i = 0; i < uv.length / 2; i++) if (p.part[i * 4 + 2] === 2) uv[i * 2 + (tile === 'old' ? 0 : 1)] += 0.5; return Object.assign({}, p, { uv }); }
// Clothes that sit better: a man's shoulders slope and are a little narrower, a scarf lies close to the neck (closer over a shirt than over a jacket).
const folkEase = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function folkFit(base, name, p, list) {
  const top = base.kind === 'man' && /^top_/.test(name), scarf = /^wear_scarf/.test(name), long = list.includes('top_coat') || list.includes('bottom_skirt'), legs = long && /^bottom_trousers/.test(name), tails = /^top_coat/.test(name); if (!top && !scarf && !legs && !tails) return p;
  const pos = p.pos.slice(), up = base.up, k = list.some(n => /^top_(jacket|coat|vest)/.test(n)) ? 0.84 : 0.73;
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]) * up, y = pos[i + 1] * up;
    if (tails) { const f = 1 + 0.07 * folkEase(0.98, 0.86, y); pos[i] *= f; pos[i + 2] *= f; }
    if (legs) { const f = 1 - 0.22 * folkEase(0.42, 0.62, y) * (1 - folkEase(0.86, 0.98, y)), c = Math.sign(pos[i]) * 0.1 / up; pos[i] = (pos[i] - c) * f + c; pos[i + 2] *= f; } /* slim thighs under a long coat: they do not come through when running */
    else if (top) { const s = folkEase(0.07, 0.19, x) * (1 - folkEase(0.27, 0.48, x)) * folkEase(1.2, 1.42, y); pos[i] -= Math.sign(pos[i]) * 0.024 * s / up; pos[i + 1] -= 0.026 * s / up; }
    else if (scarf) { const w = folkEase(1.30, 1.42, y), f = 1 - (1 - k) * w; pos[i] *= f; pos[i + 2] = (pos[i + 2] - 0.02) * f + 0.02; }
  }
  return Object.assign({}, p, { pos });
}
const folkKey = (base, fit, faces) => [base.kind, ...fit.list, fit.hair, fit.hat, fit.cap, fit.tile, JSON.stringify(faces)].join('|');
function folkCut(base, fit, faces) { // at once; what folkAhead has begun is only finished
  const key = folkKey(base, fit, faces); if (FOLK.cuts.has(key)) return FOLK.cuts.get(key); const B = FOLK.begun, mine = B && B.key === key && B.base === base; if (mine) FOLK.begun = null; return sewAll(mine ? B.work : folkCutSteps(base, fit, faces, key));
}
function* folkCutSteps(base, fit, faces, key) {
  const hidden = new Set(), shape = {}, worn = fit.hat === 'hat_trooper' ? [...fit.list, fit.hat] : [...fit.list, fit.hat, fit.hair];
  for (const k of worn) { const h = FOLK.hides[k] || {}; for (const q of h.hides || []) hidden.add(q.replace(/^body_/, '')); for (const q in h.morphs || {}) (shape[q] || (shape[q] = {}))[h.morphs[q]] = 1; } // ears lie flat under long hair, a shirt is drawn in under a vest
  if (fit.hat === 'hat_trooper') for (const k of ['eyes', 'brows', 'brows_bushy', 'lashes', 'teeth', fit.beard]) hidden.add(k);
  const done = new Map(); // near and far share most pieces: each is worked out once
  const make = function* (low) {
    const L = [], far = function* (k) { if (!low || !has(base, k + '_lo')) return false; yield* folkGetSteps(base, k); yield* folkGetSteps(base, k + '_lo'); return folkFar(base, k); };
    const made = function* (k, f) { let p = yield* folkFacedSteps(base, f, shape[k] ? Object.assign({}, faces, shape[k]) : faces); if (p) p = folkFit(base, f, p, fit.list); if (p && fit.tile && /^head/.test(f)) p = folkTile(p, fit.tile); yield; return p && (yield* folkMovesSteps(base, f, p)); }, get = function* (k) { const f = (yield* far(k)) ? k + '_lo' : k; if (done.has(f)) return done.get(f); const p = yield* made(k, f); done.set(f, p); yield; return p; };
    const hat = fit.hat && (yield* get(fit.hat)), soft = hat && /^hat_(cap|capback|beanie)$/.test(fit.hat), top = fit.list.find(k => /^top_(track|hoodie|puffer)$/.test(k)), parka = fit.list.find(k => /^top_parka/.test(k)) /* its long part swings with the thighs: what lies under it is left out, or it comes through in a step */, over = top && (q => (q && fit.hat === 'hat_headscarf' ? streetFlat(base, q) : q))(yield* get(top)), bare = function* (p) { const q = over ? yield* streetNeckSteps(base, p) : p; yield; return soft ? yield* streetUnderSteps(base, q, hat, 0.034) : q; }; for (const k of new Set(fit.list)) if (!hidden.has(k)) { const p = k === top ? over : yield* get(k); if (p) L.push(k === 'head' && (over || soft) ? yield* bare(p) : over && /^bottom_(track|loose|trousers)$/.test(k) ? yield* streetTuckSteps(base, p, over) : parka && /^bottom_/.test(k) ? yield* streetTuckSteps(base, p, yield* get(parka), 0.6) : p); yield; } if (fit.list.some(k => /^bottom_(track|loose)$/.test(k))) L.push(yield* get('wear_sock')); /* gathered trouser legs: one sees a sock */
    if (fit.cap) { const p = yield* get('hair_cap'); L.push(soft ? yield* streetUnderSteps(base, p, hat) : p); yield; }
    const flat = hat && (FOLK.hides[fit.hat] || {}).hair; if (hat) L.push(hat);
    if (fit.hair && flat !== false && !hidden.has('hair_*')) { const f = (yield* far(fit.hair)) ? fit.hair + '_lo' : fit.hair, h = yield* folkGetSteps(base, f); const pressed = flat && h.morph && h.morph[flat] && (yield* folkFacedSteps(base, f, { [flat]: 1 })); const lies = pressed ? fit.hat === 'hat_hood' ? yield* folkPressSteps(base, pressed, hat) : pressed : hat && (soft || /hood|helm|bandana|trooper|viking|crown|brim/.test(fit.hat)) ? yield* folkPressSteps(base, h, hat) : h; yield; L.push(soft ? yield* streetUnderSteps(base, lies, hat) : lies); yield; }
    const g = yield* folkGeometrySteps(yield* folkOutsideSteps(yield* folkJoinSteps(L.filter(Boolean)), base.up, fit.list.some(k => /robe/.test(k)))); g.boundingSphere = base.ball; if (low) { g.userData.base = base; if (GFX.quality === 'light') { yield; g.userData.afar = yield* folkThinnedSteps(base, g); } } return g;
  };
  const hi = yield* make(false), lo = yield* make(true), was = FOLK.cuts.get(key); if (was) { hi.dispose(); lo.dispose(); return was; } const cut = { hi, lo }; FOLK.cuts.set(key, cut); return cut;
}
// ---------- From outside only ----------
// Half of the triangles of a body lie on its far side, and with both sides painted each was worked out before the near side covered it: 0.24 ms of 0.54 for the hero on a small card. So the backs are left out, and where one can look inside (sleeves, collar, hood, the hem of a coat) the cloth gets a lining: the same triangles once more, the other way round.
// How deep one can look in follows from how wide the opening is. Locks and fur are single leaves with the light of the whole head on them: both sides, but no corners of their own.
// Under the clothes there is little to look into: a neck, a wrist, a shoe and the waist of trousers are lined for a hand's breadth, eyes and mouth not at all.
const FOLK_DEEP = [0.20, 0.10], FOLK_BARE = new Set([DYE.eye, DYE.lash, DYE.brow]);
const folkLeaf = si => { const q = STUFF_LOOK[si]; return !!q && (Math.round(q.w) === 3 || q.x > 0.99); };
function* folkOutsideSteps(p, up, robe) { // robe: whole panels of it are sewn in the wrong way round, light and all: it is lined from top to bottom
  const P = p.pos, N = p.nor, I = p.idx, K = p.part, n = P.length / 3, m = I.length / 3, { own, one, k } = yield* samePlacesSteps(P, up, 5000); // corners that lie in one place are one
  const top = new Uint32Array(k).map((v, i) => i), rootOf = (T, i) => { while (T[i] !== i) i = T[i] = T[T[i]]; return i; }, join = (T, a, b) => { a = rootOf(T, a); b = rootOf(T, b); if (a !== b) T[a] = b; }, far = (a, b) => { a = one[a] * 3; b = one[b] * 3; const x = P[a] - P[b], y = P[a + 1] - P[b + 1], z = P[a + 2] - P[b + 2]; return Math.sqrt(x * x + y * y + z * z) * up; };
  const size = 1 << (33 - Math.clz32(m * 3 | 1)), mask = size - 1, table = new Int32Array(size).fill(-1), EA = new Uint32Array(m * 3), EB = new Uint32Array(m * 3), EC = new Uint32Array(m * 3); let edges = 0; // every edge once, in the order they come, and how many triangles it has
  const edge = (i, j) => { if (i === j) return; if (i > j) { const w = i; i = j; j = w; } let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663), q; h = (h ^ h >>> 15) & mask; while ((q = table[h]) >= 0 && (EA[q] !== i || EB[q] !== j)) h = h + 1 & mask; if (q < 0) { table[h] = q = edges++; EA[q] = i; EB[q] = j; } EC[q]++; };
  const leaves = {}, leaf = new Uint8Array(m), turn = new Float32Array(m), sure = new Uint8Array(m), A = new Uint32Array(m), B = new Uint32Array(m), C = new Uint32Array(m); yield; for (let t = 0; t < m; t++) { if ((t & 1023) === 1023) yield; const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], s = K[a * 4 + 1], oa = A[t] = own[a], ob = B[t] = own[b], oc = C[t] = own[c]; leaf[t] = leaves[s] ?? (leaves[s] = folkLeaf(s) ? 1 : 0); join(top, oa, ob); join(top, ob, oc);
    const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], u = P[c * 3] - P[a * 3], v = P[c * 3 + 1] - P[a * 3 + 1], w = P[c * 3 + 2] - P[a * 3 + 2], q = y * w - z * v, r = z * u - x * w, o = x * v - y * u; turn[t] = q * (N[a * 3] + N[b * 3] + N[c * 3]) + r * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + o * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]); sure[t] = Math.abs(turn[t]) > 0.75 * Math.sqrt(q * q + r * r + o * o) ? 1 : 0;
    if (!leaf[t]) { edge(oa, ob); edge(ob, oc); edge(oc, oa); } }
  yield; const piece = new Uint32Array(k); for (let i = 0; i < k; i++) piece[i] = rootOf(top, i);
  // Which way a triangle looks: the way of its own light, if that is clear (robes have strips sewn in the wrong way round); in a sharp fold the way of most of its piece. Where the two disagree it is painted from both sides.
  yield; const yes = new Float64Array(k), all = new Float64Array(k); for (let t = 0; t < m; t++) { const r = piece[A[t]]; all[r] += Math.abs(turn[t]); yes[r] += Math.max(0, turn[t]); }
  const inside = (i, l) => { const d = K[i * 4]; return Math.round((STUFF_LOOK[K[i * 4 + 1]] || STUFF_LOOK[0]).w) === 6 || FOLK_BARE.has(d) ? 0 : l < 0.12 ? 0.03 : d === DYE.skin ? 0.05 : d === DYE.shoes ? 0.4 : d === DYE.bottom && P[i * 3 + 1] * up > 0.8 ? 0.14 : FOLK_DEEP[0] + FOLK_DEEP[1] * l; };
  // Openings: edges with a triangle on one side only. How far round, and from there how deep.
  yield; const rim = new Uint32Array(k).map((v, i) => i), round = new Float64Array(k), deep = new Float32Array(k); for (let e = 0; e < edges; e++) if (EC[e] === 1) join(rim, EA[e], EB[e]);
  yield; for (let e = 0; e < edges; e++) if (EC[e] === 1) round[rootOf(rim, EA[e])] += far(EA[e], EB[e]); for (let e = 0; e < edges; e++) if (EC[e] === 1) { const i = EA[e]; deep[i] = deep[EB[e]] = inside(one[i], round[rootOf(rim, i)]); }
  yield; const lo = new Float64Array(k * 3).fill(9), hi = new Float64Array(k * 3).fill(-9); for (let i = 0; i < n; i++) { const r = piece[own[i]] * 3; for (let j = 0; j < 3; j++) { const v = P[i * 3 + j] * up; if (v < lo[r + j]) lo[r + j] = v; if (v > hi[r + j]) hi[r + j] = v; } } const small = i => { const r = piece[own[i]] * 3; return Math.max(hi[r] - lo[r], hi[r + 1] - lo[r + 1], hi[r + 2] - lo[r + 2]) < 0.2; };
  yield; for (let i = 0; i < n; i++) { const d = K[i * 4]; if (d === DYE.trim || d >= DYE.top && d < DYE.lash && small(i) || robe && d >= DYE.top && d < DYE.lash && d !== DYE.shoes) deep[own[i]] = 9; } // belts, straps and pouches are single leaves in places
  const long = new Float64Array(m * 3).fill(-1); let more = true; const reach = (i, j, e) => { const a = deep[i], b = deep[j]; if (a <= 0 && b <= 0 || i === j) return; const l = long[e] < 0 ? long[e] = far(i, j) : long[e]; if (a - l > b + 0.002) { deep[j] = a - l; more = true; } else if (b - l > a + 0.002) { deep[i] = b - l; more = true; } };
  for (let pass = 0; more && pass < 60; pass++) { more = false; yield; for (let t = 0; t < m; t++) { if ((t & 4095) === 4095) yield; if (leaf[t]) continue; const a = A[t], b = B[t], c = C[t]; if (deep[a] <= 0.001 && deep[b] <= 0.001 && deep[c] <= 0.001) continue; reach(a, b, t * 3); reach(b, c, t * 3 + 1); reach(c, a, t * 3 + 2); } }
  const idx = [], out = { idx }, both = [], back = [], lined = [], at = new Int32Array(n).fill(-1), add = i => (at[i] < 0 ? (lined.push(i), at[i] = n + lined.length - 1) : at[i]);
  yield; for (let t = 0; t < m; t++) { if ((t & 2047) === 2047) yield; let a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; if (leaf[t]) { idx.push(a, b, c, a, c, b); continue; } const r = piece[A[t]], s = yes[r] / (all[r] || 1); const odd = turn[t] < 0 !== s < 0.5; if (sure[t] ? turn[t] < 0 : s < 0.5) { const w = b; b = c; c = w; } idx.push(a, b, c); if (odd) both.push(add(a), add(c), add(b)); else if (deep[A[t]] > 0 || deep[B[t]] > 0 || deep[C[t]] > 0) back.push(add(a), add(c), add(b)); }
  for (const i of both) idx.push(i); out.front = robe ? 0 : idx.length; for (const i of back) idx.push(i); // the lining comes last: what lies before it is there already, and most of it is never worked out
  for (const [key, size] of FOLK_KEYS) { yield; const from = p[key], to = out[key] = new Float32Array((n + lined.length) * size), s = key === 'nor' ? -1 : 1; to.set(from); for (let q = 0, o = n * size; q < lined.length; q++, o += size) { const i = lined[q] * size; for (let j = 0; j < size; j++) to[o + j] = from[i + j] * s; if (key === 'part') to[o + 3] = 1; } } return out;
}
// The material stays two-sided, so it stays the one program it was; the card alone is told to leave the backs out.
function folkBacks(renderer) { const put = () => { const s = renderer.state, was = s.setMaterial, cull = renderer.getContext().CULL_FACE; s.setMaterial = (m, cw) => { was(m, cw); if (m.outside) s.enable(cull); }; }; put(); renderer.domElement.addEventListener('webglcontextrestored', put); }
// Where the bones of a body stand goes to the graphics card once a picture, as a small texture. three.js sends it at the moment the body is drawn, and every time the card has to end what it is doing: ten people near by cost 0.4 of 3.3 ms
// that way (Tesla T4, level Fast, 26 December 2026). Those of all bodies in the picture sent together, before anything is drawn, cost next to nothing. It is the same picture's list of what will be drawn, so none is late and none is sent for nothing;
// whoever only throws a shadow into it is sent when that is drawn, as before.
function bonesFirst(renderer) { const put = () => { const M = renderer.shadowMap, was = M.render; M.render = function (lamps, scene) { const L = renderer.renderLists.get(scene, 0); for (const l of [L.opaque, L.transmissive, L.transparent]) for (const q of l) { const s = q.object.skeleton; if (s && s.boneTexture) renderer.initTexture(s.boneTexture); } return was.apply(this, arguments); }; }; put(); renderer.domElement.addEventListener('webglcontextrestored', put); } // the shadows are the first thing render() draws, the list is made just before
const folkBuild = (o, figure, heavy) => { const b = buildOf(o, figure); return b && heavy ? Object.assign({}, b, { belly: 0 }) : b; };
// The colours of somebody: the fifteen of the table, and the scale of the street clothes. Called again when a body gets other clothes of the same cut (js/today.js).
function folkColours(base, o, figure, fit) {
  const C = h => new THREE.Color(h), man = base.kind === 'man', w = o.wear || [], outer = w.some(k => ['coat', 'robe', 'jacket', 'vest', 'tails', 'parka', 'hood'].includes(k)) || o.puff, over = o.over || o.shirt || '#4a5d74';
  const cloth = (h, k = 1) => { const c = sunBleached(C(h)), l = 0.25 * c.r + 0.65 * c.g + 0.1 * c.b; return c.multiplyScalar((l > 0.22 ? (0.22 + (l - 0.22) * 0.5) / l : 1) * 0.68 * k / (base.extras.clothMean || 0.55)); }, skin = folkSkin(o.skin || '#b57f5a').multiplyScalar(1 / (base.extras.skinMean || 0.5)), hair = folkHair(o.hairColor || '#33241a'), T = Array.from({ length: 15 }, () => C('#ffffff'));
  T[DYE.skin] = skin; T[DYE.hair] = hair.clone().multiplyScalar(1 / (base.extras.clothMean || 0.55)); T[DYE.lash] = C('#1a120d').lerp(hair, 0.15).lerp(skin, 0.06); T[DYE.brow] = hair.clone().multiplyScalar(0.75 / (base.extras.clothMean || 0.55)); if (hair.g > 0.12) T[DYE.brow].lerp(skin, 0.4).multiplyScalar(0.8); T[DYE.top] = cloth(outer && man ? o.under || '#a89d8a' : o.shirt || '#8d8472'); T[DYE.over] = cloth(over); T[DYE.bottom] = cloth(o.pants || '#41372c'); T[DYE.shoes] = cloth(o.boots || '#3a2e24'); T[DYE.trim] = cloth(o.trim || '#5a4530'); T[DYE.under] = cloth(o.under || '#a89d8a'); T[DYE.hat] = cloth(o.hatColor || shadeHex(over, -0.1)); T[DYE.accent] = o.accent && o.accent !== 'none' ? C(o.accent) : C('#1c1d20'); T[DYE.armor] = cloth(o.armor || '#5a5a60');
  const street = fit.list.some(k => /^(top_(track|hoodie|puffer)|bottom_(track|loose)|shoes_kicks)$/.test(k)) || /^hat_(cap|capback|beanie)$/.test(fit.hat || '') ? streetColours(o, cloth) : null; if (fit.list.includes('bottom_track') && fit.list.includes('top_track')) T[DYE.bottom] = T[DYE.over].clone(); /* a suit is of one cloth; track trousers under another top have a colour of their own */ if (fit.list.includes('shoes_kicks')) T[DYE.shoes] = cloth(KICKS[(o.street || {}).kicks] ? o.street.kicks : KICKS_FIRST);
  if (fit.hat === 'hat_crown') T[DYE.hat] = cloth('#b48a3a', 1.25); else if (fit.hat === 'hat_viking') { T[DYE.hat] = cloth('#7c7f84'); T[DYE.trim] = cloth('#8a6f42'); T[DYE.under] = cloth('#cfc3a6'); }
  if (fit.list.includes('top_armor')) { const a = o.armor || shadeHex(over, 0.2); T[DYE.over] = cloth(a); T[DYE.under] = cloth('#34373a'); T[DYE.shoes] = cloth(shadeHex(a, -0.3)); T[DYE.trim] = cloth(o.trim || '#3f342a'); }
  return { T, street };
}
function folkWorn(base, o, figure) { // what somebody wears, and the shape of face and body
  const fit = folkOutfit(base, o, figure), heavy = figure === 'stout' ? 1 : folkCan(base, 'body_stout') ? clamp(((o.build && o.build.belly) || 0) * 0.55, 0, 1) : 0; return { fit, heavy, faces: Object.assign(folkFaces(base, o), heavy ? { body_stout: heavy } : null) };
}
// The clothes of somebody who is not needed yet: a few milliseconds of sewing a call, true when all of it is ready. After that makeHumanoid(o), with the very same o, finds them. One set at a time: whoever asks for another meanwhile waits.
// Whoever does not ask gets everything at once, as ever.
function folkAhead(o, least) { // least: so many ms a picture at least
  if (READY.on && !READY.open || typeof EWAKE === 'object' && EWAKE.dark) return true; // behind a cover and in the dark of a film nobody sees a stop: all at once
  return folkSome(o, undefined, least);
}
function folkSome(o, ms, least = 3) { // ms: so much of it now, also behind a cover (js/crowdview.js, crowdIdle); 0: only the question whether they are ready
  const figure = HUMANS.ready && humanFigure(o), base = figure && HUMANS.bases[figure]; if (!base || !base.folk) return true; const { fit, faces } = folkWorn(base, o, figure), key = folkKey(base, fit, faces); if (FOLK.cuts.has(key)) return true; if (ms === 0) return false;
  const t = performance.now(); let B = FOLK.begun; if (B && (B.key !== key || B.base !== base)) { if (t - B.at < 500) return false; B = null; } if (!B) B = FOLK.begun = { key, base, work: folkCutSteps(base, fit, faces, key), at: t, gap: 0 };
  const gap = t - B.at, most = ms || clamp(Math.min(gap, B.gap) / 6, least, 16); B.gap = gap; let r; do r = B.work.next(); while (!r.done && performance.now() - t < most); B.at = performance.now(); if (r.done) FOLK.begun = null; return r.done; // a sixth of the picture, the shorter of the last two: a slow machine must not wait for its people for ever, and after one long picture there comes no second
}
function dressFolk(base, root, o, figure) {
  let main = null; root.traverse(q => { if (q.isSkinnedMesh) main = q; });
  const { fit, heavy, faces } = folkWorn(base, o, figure), cut = folkCut(base, fit, faces), C = h => new THREE.Color(h);
  const { T, street } = folkColours(base, o, figure, fit);
  const m = folkMaterial(base, o, T, { street, shave: new THREE.Vector2(o.beard === 'stubble' ? 0.55 : fit.beard && fit.beard !== 'beard_moustache' ? 0.9 : figure !== 'woman' && !o.plain ? 0.2 : 0, fit.bald && (!fit.hat || o.plain) ? 0.4 : 1), build: o.plain && !o.build ? null : folkBuild(o, figure === 'trooper' ? 'man' : figure, heavy), iris: C(o.eyes && !o.glowEyes ? o.eyes : '#4a3423'), glowEye: o.glowEyes ? C(o.eyes).multiplyScalar(2.2) : null });
  if (o.build && o.wear && o.wear.includes('long')) m.outside = false; // a long coat on a body of another build (Voss, Oren, Colette): from below its hem showed a gap of one or two points; it keeps both sides
  main.geometry = cut.hi; main.material = m; main.bind(main.skeleton, base.bind); main.castShadow = false; main.receiveShadow = true; main.frustumCulled = true;
  const sh = new THREE.SkinnedMesh(folkBare(cut.lo), SHADOW_ONLY); /* a shadow is painted from both sides anyway: no lining */ sh.bind(main.skeleton, base.bind); sh.castShadow = true; sh.layers.set(2); sh.position.copy(main.position); sh.quaternion.copy(main.quaternion); sh.scale.copy(main.scale); main.parent.add(sh);
  LODS.push({ m: main, sh, lo: cut.lo, hi: cut.hi, at: 9.5, lost: 0 }); main.fit = fit; main.dye = more => { const c = folkColours(base, Object.assign({}, o, more), figure, fit), u = m.shape; c.T.forEach((q, i) => u.tint.value[i].copy(q)); if (c.street) { c.street.forEach((q, i) => u.streetC.value[i].copy(q)); u.noMark.value = c.street.plain ? 1 : 0; } }; return main;
}
// White hair is light grey: it has to leave room for its own light.
function folkHair(hex) { const c = new THREE.Color(hex), l = 0.25 * c.r + 0.65 * c.g + 0.1 * c.b; if (l < 0.02) c.lerp(new THREE.Color(0.031, 0.0225, 0.017), 0.88); return c.multiplyScalar(l > 0.2 ? (0.2 + (l - 0.2) * 0.55) / l : 1); } // and black hair is a very dark brown
// Skin never gets paper white or pitch black: light and dark tones are brought a little towards the middle.
function folkSkin(hex) {
  const c = new THREE.Color(hex), l = 0.25 * c.r + 0.65 * c.g + 0.1 * c.b, want = l > 0.16 ? 0.16 + (l - 0.16) * 0.36 : Math.max(l, 0.045); c.lerp(new THREE.Color(l, l, l), 0.12); return c.multiplyScalar(want / Math.max(l, 0.001)); // and a little less orange: the light of the game is warm already
}
// Everybody blinks; whoever is speaking moves the mouth with the loudness of the voice (js/voice.js).
function moveFace(u, time) {
  streetRain(time); if (u.kicks) streetStand(u, time);
  const gap = 2.6 + (u.seed % 3), t = (time + u.seed * 7) % gap, b = t < 0.16 ? Math.sin(t / 0.16 * Math.PI) : 0; u.act.y = b;
  const V = typeof Voice !== 'undefined' && u.who && Voice.who === u.who && Voice.level ? clamp(Voice.level() * 1.4, 0, 1) : 0; u.act.x += (V - u.act.x) * 0.45;
}
// For pictures with a see-through background (portraits, the creator): soft edges of hair must not make holes in what is behind them.
const onGlass = model => { model.traverse(o => { const at = o.isSkinnedMesh ? LODS.findIndex(l => l.m === o) : -1; if (at >= 0) { o.geometry = LODS[at].hi; LODS.splice(at, 1); } /* always seen from close by */ if (o.isSkinnedMesh && o.material.shape && o.material.alphaToCoverage) Object.assign(o.material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }); }); return model; };
// Turn neck and head towards a place in the world, as far as a neck goes; u.gaze remembers how far, so that it takes a moment.
const gazeP = new THREE.Vector3(), gazeF = new THREE.Vector3(), gazeU = new THREE.Vector3(), gazeL = new THREE.Vector3(), gazeQ = new THREE.Quaternion(), gazeR = new THREE.Quaternion();
function lookTowards(model, x, y, z, much, dt) {
  const u = model.userData, s = u.head, h = s && s.parent, n = h && h.parent; if (!n || !n.isBone) return; const g = u.gaze || (u.gaze = { a: 0, b: 0 });
  s.getWorldPosition(gazeP); gazeF.set(0, 0, 1).transformDirection(s.matrixWorld); gazeU.set(0, 1, 0);
  const yaw = Math.atan2(gazeF.x, gazeF.z), pitch = Math.asin(clamp(gazeF.y, -1, 1)); let a = 0, b = 0;
  if (much > 0) { const dx = x - gazeP.x, dy = y - gazeP.y, dz = z - gazeP.z; a = Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw)); if (Math.abs(a) > 1.7) a = 0; a = clamp(a, -1.05, 1.05) * much; b = clamp(Math.atan2(dy, Math.hypot(dx, dz)) - pitch, -0.45, 0.45) * much; }
  const k = dt < 0 ? 1 : 1 - Math.pow(0.02, dt); g.a += (a - g.a) * k; g.b += (b - g.b) * k; if (Math.abs(g.a) + Math.abs(g.b) < 0.004) return;
  for (const [bone, part] of [[n, 0.4], [h, 0.6]]) { gazeL.set(Math.cos(yaw), 0, -Math.sin(yaw)); gazeR.setFromAxisAngle(gazeU, g.a * part).multiply(gazeQ.setFromAxisAngle(gazeL, -g.b * part)); setWorldQuat(bone, gazeR.multiply(bone.getWorldQuaternion(gazeQ))); }
}
