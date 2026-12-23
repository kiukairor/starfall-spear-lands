// Headgear and the face mask made in code, for whatever the file of the people (assets/folk.js) does not bring along: shells that follow
// the measured skull with the hair pressed flat under them, with a rolled rim. They become part of the one mesh of a person. Load after js/folk.js.
// Units: 1 = radius of the head, 0 = middle of the skull, +Z = face. The brow is at 0.35, the ears at -0.2, the chin at -1.1.
const HG_TILE = { cloth: [0.008, 0.308, 0.090, 0.392], metal: [0.203, 0.308, 0.285, 0.392], plain: [0.497, 0.308, 0.578, 0.392], glass: [0.594, 0.308, 0.676, 0.392] };
const hgWave = t => Math.abs(((t % 2) + 2) % 2 - 1); // there and back again: no seam in the picture
const hgUv = (tile, s, t) => { const b = HG_TILE[tile]; return [mix(b[0], b[2], hgWave(s)), mix(b[1], b[3], hgWave(t))]; };
// The surface of a rounded egg in a direction. r: half width, height, depth; c: its middle; e: 2 = egg, more = fuller.
function hgOn(d, r, c, e = 2.4) {
  const k = Math.pow(Math.pow(Math.abs(d.x) / r[0], e) + Math.pow(Math.abs(d.y) / r[1], e) + Math.pow(Math.abs(d.z) / r[2], e), -1 / e); return new THREE.Vector3(c[0] + d.x * k, c[1] + d.y * k, c[2] + d.z * k);
}
function hgPiece(material, geometry) { const g = geometry.index ? geometry : THREE.BufferGeometryUtils.mergeVertices(geometry); return { geometry: g, material: { name: material }, matrixWorld: new THREE.Matrix4() }; }
// A net of points: at(i / nu, j / nv) gives the place, closed round in the first direction.
function hgNet(material, tile, nu, nv, at, rough = 5) {
  const P = [], U = [], I = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at((i % nu) / nu, j / nv); P.push(p.x, p.y, p.z); U.push(...hgUv(tile, i / nu * rough * 2, j / nv * rough * 0.5)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } // no seam in the light
  return hgPiece(material, g);
}
// A rounded band along a line; fat(t) = its half thickness.
function hgTube(material, tile, points, fat, closed, n = 48, m = 7) {
  const c = new THREE.CatmullRomCurve3(points, closed), F = c.computeFrenetFrames(n, closed), P = [], U = [], I = [], v = new THREE.Vector3(), w = m + 1;
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), f = typeof fat === 'function' ? fat(i / n) : fat; for (let j = 0; j <= m; j++) { const a = j / m * TAU; v.copy(F.normals[i]).multiplyScalar(Math.cos(a) * f).addScaledVector(F.binormals[i], Math.sin(a) * f).add(p); P.push(v.x, v.y, v.z); U.push(...hgUv(tile, i / n * 9, j / m)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return hgPiece(material, g);
}
const hgDir = (a, y) => { const h = Math.sqrt(Math.max(0, 1 - y * y)); return new THREE.Vector3(Math.sin(a) * h, y, Math.cos(a) * h); }; // a = 0 looks forward
// A cap from the crown down to the height low(a). Returns the shell and the line of its edge.
function hgCap(material, tile, r, c, low, nu = 40, nv = 12) {
  const edge = a => { let u = -0.99, o = 0.99; for (let k = 0; k < 18; k++) { const q = (u + o) / 2; if (hgOn(hgDir(a, q), r, c).y < low(a)) u = q; else o = q; } return Math.acos(u); };
  const E = Array.from({ length: nu }, (_, i) => edge(i / nu * TAU)), at = (s, t) => { const a = s * TAU, f = E[Math.round(s * nu) % nu] * t; return hgOn(hgDir(a, Math.cos(f)), r, c); };
  return { shell: hgNet(material, tile, nu, nv, at), line: E.map((_, i) => at(i / nu, 1)) };
}
const HEADGEAR = {
  // A soldier's helmet: free forehead, down over the ears, a strap under the chin.
  helmet() {
    const r = [1.0, 1.08, 1.2], c = [0, -0.02, -0.04], low = a => { const f = Math.cos(a), s = Math.abs(Math.sin(a)); return f > 0 ? mix(-0.24, 0.40, Math.pow(f, 0.8)) : mix(-0.24, -0.42, Math.pow(-f, 0.7)) - 0.02 * s; };
    const k = hgCap('hat.plain', 'metal', r, c, low), strap = [[0.93, -0.2, 0.05], [0.88, -0.62, 0.22], [0.62, -1.0, 0.52], [0, -1.19, 0.66], [-0.62, -1.0, 0.52], [-0.88, -0.62, 0.22], [-0.93, -0.2, 0.05]].map(p => new THREE.Vector3(...p));
    return [k.shell, hgTube('trim.leather', 'plain', k.line, 0.034, true), hgTube('trim.leather', 'plain', strap, 0.028, false, 30, 5)];
  },
  // Felt against the sun: a pinched crown, a leather band, a wide brim that rises at the sides and dips in front.
  brim() {
    const c = -0.03, rx = 0.93, rz = 1.10, y0 = a => 0.40 + 0.05 * Math.cos(a), on = (a, k, y) => new THREE.Vector3(Math.sin(a) * rx * k, y, c + Math.cos(a) * rz * k);
    const crown = (s, t) => { const a = s * TAU, h = Math.pow(t, 0.8), k = t < 0.72 ? mix(1.03, 0.90, t / 0.72) : 0.90 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.72) / 0.28, 2))), top = 0.86 + 0.05 * Math.cos(a), p = on(a, k, y0(a) + top * Math.min(1, h * 1.12)), dent = 0.20 * Math.exp(-Math.pow(p.x / 0.20, 2)) * folkEase(0.62, 0.95, t), pinch = 0.13 * Math.exp(-Math.pow((Math.abs(p.x) - 0.42) / 0.2, 2)) * folkEase(0.2, 0.8, p.z) * folkEase(0.45, 0.85, t); p.y -= dent + pinch; p.x *= 1 - 0.10 * folkEase(0.3, 0.9, p.z) * folkEase(0.4, 0.9, t); return p; };
    const edge = (a, k) => { const w = mix(1.0, 1.80, k) + 0.02 * Math.sin(a * 5) * k, p = on(a, w, y0(a) + 0.015); p.y += 0.24 * k * k * Math.pow(Math.abs(Math.sin(a)), 3) - 0.16 * k * Math.pow(Math.max(0, Math.cos(a)), 2) - 0.06 * k + 0.02 * Math.sin(a * 3 + 1) * k; return p; };
    const brim = (s, t) => { const a = s * TAU, top = t < 0.5, k = top ? t * 2 : 2 - t * 2, p = edge(a, k); p.y += (top ? 0.022 : -0.022) * (k > 0.98 ? 0.3 : 1); return p; };
    return [hgNet('hat.cloth', 'cloth', 44, 14, (s, t) => crown(s, 1 - t)), hgNet('hat.cloth', 'cloth', 52, 10, brim), hgTube('trim.leather', 'plain', Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU, p = on(a, 1.035, y0(a) + 0.07); return p; }), 0.045, true, 52, 6)];
  },
  // Riveted iron: a brow band, a ridge from front to back, a guard for the nose, two horns.
  viking() {
    const r = [0.99, 1.16, 1.19], c = [0, -0.04, -0.03], low = a => 0.33 - 0.27 * (1 - Math.cos(a)) * 0.5, k = hgCap('hat.metal', 'metal', r, c, low), out = [k.shell], v3 = p => new THREE.Vector3(...p);
    out.push(hgTube('trim.metal', 'metal', k.line.map(p => p.clone().multiplyScalar(1.012)), 0.06, true, 56, 7));
    const ridge = []; for (let i = 0; i <= 14; i++) { const f = mix(-1.12, 1.35, i / 14), d = new THREE.Vector3(0, Math.cos(f), -Math.sin(f)); ridge.push(hgOn(d, r, c).addScaledVector(d, 0.008)); } out.push(hgTube('trim.metal', 'metal', ridge, 0.05, false, 30, 6));
    out.push(hgTube('trim.metal', 'metal', [[0, 0.42, 1.13], [0, 0.16, 1.19], [0, -0.10, 1.25]].map(v3), t => 0.075 - 0.02 * t, false, 8, 6));
    for (const s of [-1, 1]) out.push(hgTube('under.plain', 'plain', [[s * 0.86, 0.34, 0], [s * 1.16, 0.42, 0.02], [s * 1.42, 0.68, 0.08], [s * 1.46, 1.02, 0.16], [s * 1.36, 1.28, 0.22]].map(v3), t => 0.155 * Math.pow(1 - t, 0.75) + 0.004, false, 22, 9), hgTube('trim.metal', 'metal', Array.from({ length: 10 }, (_, i) => new THREE.Vector3(s * 0.98, 0.37 + Math.cos(i / 10 * TAU) * 0.16, Math.sin(i / 10 * TAU) * 0.16)), 0.03, true, 20, 5));
    return out;
  },
  // A narrow gold circlet with eight points, the one in front the highest.
  crown() {
    const n = 64, r = [0.93, 1.0, 1.13], c = [0, 0, -0.03], base = 0.40, top = a => { const p = Math.pow(Math.abs(Math.cos(a * 4)), 2.2); return 0.66 + p * (0.20 + 0.10 * Math.pow(Math.max(0, Math.cos(a)), 6)); }, tilt = a => 0.05 * Math.cos(a);
    const ring = (s, t) => { const a = s * TAU, d = new THREE.Vector3(Math.sin(a) * r[0], 0, Math.cos(a) * r[2]), out = t < 0.5, h = out ? t * 2 : 2 - t * 2, y = mix(base, top(a), h) + tilt(a), k = (out ? 1.035 : 1.0) + h * 0.06; return new THREE.Vector3(c[0] + d.x * k, c[1] + y, c[2] + d.z * k); };
    const line = y => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return new THREE.Vector3(Math.sin(a) * r[0] * 1.03, y + tilt(a), c[2] + Math.cos(a) * r[2] * 1.03); }), out = [hgNet('hat.metal', 'metal', n, 8, ring), hgTube('hat.metal', 'metal', line(base), 0.032, true, 56, 6), hgTube('hat.metal', 'metal', line(0.62), 0.018, true, 56, 5)];
    const g = new THREE.SphereGeometry(0.055, 10, 7); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...hgUv('plain', u.getX(i), u.getY(i))); } g.scale(1, 1.25, 0.6); g.translate(0, 0.54 + tilt(0), c[2] + r[2] * 1.07); out.push(hgPiece('accent.glass', g)); return out;
  },
  // A pressure helmet, its dark visor pushed up over the forehead: one still sees who is inside.
  spacehelm() {
    const r = [1.17, 1.27, 1.38], c = [0, -0.10, 0.0], mid = -0.04, floor = -1.12, front = (s, f) => { const q = s * TAU, y = Math.sin(q), x = Math.cos(q); return new THREE.Vector3(Math.sin(f) * x, mid + Math.sin(f) * y, Math.cos(f)).normalize(); };
    const hole = s => { const q = s * TAU, x = Math.abs(Math.cos(q)) / 0.86, y = Math.abs(Math.sin(q)) / (Math.sin(q) > 0 ? 0.62 : 0.80); return Math.pow(Math.pow(x, 3) + Math.pow(y, 3), -1 / 3); }, at = (s, t) => { const p = hgOn(front(s, mix(hole(s), Math.PI - 0.001, t)), r, c, 2.2); p.y = Math.max(floor, p.y); return p; };
    const rim = Array.from({ length: 40 }, (_, i) => at(i / 40, 0)), neck = Array.from({ length: 24 }, (_, i) => new THREE.Vector3(Math.sin(i / 24 * TAU) * 0.98, floor, -0.02 + Math.cos(i / 24 * TAU) * 1.08));
    const visor = (s, t) => { const a = mix(-0.98, 0.98, s < 0.5 ? s * 2 : 2 - s * 2), y = mix(0.60, 0.93, t), k = s < 0.5 ? 1.075 : 1.035; const p = hgOn(hgDir(a, clamp(y - 0.10 * a * a, 0, 1)), r, c, 2.2); return p.sub(new THREE.Vector3(...c)).multiplyScalar(k).add(new THREE.Vector3(...c)); };
    const out = [hgNet('hat.plain', 'plain', 48, 16, at), hgTube('trim.leather', 'plain', rim, 0.05, true, 64, 7), hgTube('trim.metal', 'metal', neck, 0.10, true, 44, 8), hgNet('own.glass', 'glass', 40, 5, visor, 1)];
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.2, 0.22, 0.09, 18).rotateZ(Math.PI / 2); g.translate(s * 1.17, 0.12, 0.12); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...hgUv('metal', u.getX(i), u.getY(i))); out.push(hgPiece('trim.metal', g)); }
    return out;
  },
};
const HEADGEAR_RULES = { brim: { hair: 'under_hat' }, helmet: { hair: 'under_hat', morphs: { head: 'ears_in' } }, viking: { hair: 'under_hat', morphs: { head: 'ears_in' } }, crown: { hair: 'under_band' }, spacehelm: { hair: 'under_hat', hides: ['hair_*'], morphs: { head: 'ears_in' } } };
function makeHeadgear() { for (const k in HEADGEAR) if (!FOLK.set['hat_' + k]) { FOLK.set['hat_' + k] = HEADGEAR[k](); FOLK.hides['hat_' + k] = HEADGEAR_RULES[k]; } }
// A cloth over nose, mouth and chin: the lower half of the face itself, smoothed and lifted a few millimetres, so that it fits every face.
function makeFaceMask(base) {
  const h = base.pieces.head; if (!h || base.pieces.face_mask) return; const c = base.headAt, R = base.headR, n = h.pos.length / 3, keep = new Int32Array(n).fill(-1), at = i => [(h.pos[i * 3] - c.x) / R, (h.pos[i * 3 + 1] - c.y) / R, (h.pos[i * 3 + 2] - c.z) / R];
  const inside = i => { const [x, y, z] = at(i); return h.part[i * 4] === DYE.skin && y < -0.10 + 0.10 * Math.max(0, z - 0.7) - 0.12 * Math.abs(x) && y > -1.32 && z > -0.02 + 0.35 * Math.max(0, -0.9 - y); };
  const p = folkRaw(), from = []; for (let t = 0; t < h.idx.length; t += 3) { const q = [h.idx[t], h.idx[t + 1], h.idx[t + 2]]; if (!q.every(inside)) continue; for (const i of q) { if (keep[i] < 0) { keep[i] = from.length; from.push(i); } p.idx.push(keep[i]); } }
  if (!from.length) return; const m = from.length, key = new Map(), same = from.map(i => { const k = [0, 1, 2].map(e => Math.round(h.pos[i * 3 + e] * 5000)).join(); if (!key.has(k)) key.set(k, key.size); return key.get(k); }), X = Array.from({ length: key.size }, () => [0, 0, 0]), near = X.map(() => new Set()); // points on a seam move together
  from.forEach((i, j) => { X[same[j]] = [h.pos[i * 3], h.pos[i * 3 + 1], h.pos[i * 3 + 2]]; }); for (let t = 0; t < p.idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = same[p.idx[t + e]], b = same[p.idx[t + (e + 1) % 3]]; if (a !== b) { near[a].add(b); near[b].add(a); } }
  let Y = X.map(q => q.slice()); for (let k = 0; k < 34; k++) Y = Y.map((q, i) => { const s = [0, 0, 0]; for (const j of near[i]) for (let e = 0; e < 3; e++) s[e] += Y[j][e]; const l = near[i].size || 1; return q.map((v, e) => near[i].size ? mix(v, s[e] / l, 0.5) : v); });
  for (let j = 0; j < m; j++) { const i = from[j], y = Y[same[j]], N = [h.nor[i * 3], h.nor[i * 3 + 1], h.nor[i * 3 + 2]], d = Math.max(0, N.reduce((s, v, e) => s + (X[same[j]][e] - y[e]) * v, 0)) + 0.0045; // never inside the face
    p.pos.push(...y.map((v, e) => v + N[e] * d)); p.nor.push(...N); const [x, v] = at(i); p.uv.push(mix(HG_TILE.cloth[0], HG_TILE.cloth[2], clamp(x * 0.55 + 0.5, 0, 1)), mix(HG_TILE.cloth[1], HG_TILE.cloth[3], clamp(-v / 1.35, 0, 1))); for (let e = 0; e < 4; e++) { p.si.push(h.si[i * 4 + e]); p.sw.push(h.sw[i * 4 + e]); p.move.push(0); } p.part.push(DYE.hat, STUFF.cloth, 1, 0); }
  for (const [k] of FOLK_KEYS) p[k] = Float32Array.from(p[k]); p.idx = Uint32Array.from(p.idx); smoothPiece(p);
  if (h.morph) { p.morph = {}; for (const k in h.morph) if (/^face_/.test(k)) { const d = new Float32Array(m * 3); for (let j = 0; j < m; j++) for (let e = 0; e < 3; e++) d[j * 3 + e] = h.morph[k][from[j] * 3 + e]; p.morph[k] = d; } }
  base.pieces.face_mask = p;
}

// ---------- More haircuts ----------
// Made from the modelled ones: combed back and top knot from the bun, quiff and mohawk from the short cut, afro and puffs from the curls;
// braids and dreadlocks are slim strands that lie over the skull and hang. Every cut also comes light (_lo) and pressed flat (under_hat).
const HG_SKULL = [0.85, 0.92, 1.0], hgSkull = d => Math.pow(Math.pow(Math.abs(d.x) / HG_SKULL[0], 2.4) + Math.pow(Math.abs(d.y) / HG_SKULL[1], 2.4) + Math.pow(Math.abs(d.z) / HG_SKULL[2], 2.4), -1 / 2.4);
const hgEase = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hgRaw(name) { // one cut as plain numbers in sizes of the head, with the number of the lock each point belongs to
  const o = (FOLK.set[name] || []).find(q => folkStuff(q.material.name)[0] === DYE.hair); if (!o) return null; const g = o.geometry, n = g.attributes.position.count, v = new THREE.Vector3(), l = new THREE.Matrix3().setFromMatrix4(o.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), r = { P: [], N: [], U: [], H: [], I: Array.from(g.index.array), lock: new Int32Array(n), flat: {} };
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld); r.P.push([v.x, v.y, v.z]); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); r.N.push([v.x, v.y, v.z]); r.U.push([g.attributes.uv.getX(i), g.attributes.uv.getY(i)]); r.H.push(g.attributes._hang ? g.attributes._hang.getX(i) : 0); r.lock[i] = i; }
  for (const k in o.morphTargetDictionary || {}) { const q = g.morphAttributes.position[o.morphTargetDictionary[k]]; r.flat[k] = r.P.map((p, i) => { v.fromBufferAttribute(q, i).applyMatrix3(l); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; }); }
  const top = i => { while (r.lock[i] !== i) i = r.lock[i] = r.lock[r.lock[i]]; return i; }; for (let t = 0; t < r.I.length; t += 3) { const a = top(r.I[t]); r.lock[top(r.I[t + 1])] = a; r.lock[top(r.I[t + 2])] = a; } for (let i = 0; i < n; i++) r.lock[i] = top(i); return r;
}
const hgLocks = r => { const m = new Map(); r.lock.forEach((k, i) => { if (!m.has(k)) m.set(k, []); m.get(k).push(i); }); return m; };
// put(i, p, n) moves a point (return null to leave out its lock); the pressed shapes stay where they are.
function hgBend(r, put, keep = () => true) {
  const out = { P: [], N: [], U: [], H: [], I: [], flat: { under_band: [], under_hat: [] } }, at = new Int32Array(r.P.length).fill(-1), gone = new Set(); for (const [k, L] of hgLocks(r)) if (!keep(L, r, k)) gone.add(k);
  r.P.forEach((p, i) => { if (gone.has(r.lock[i])) return; const q = put(i, p.slice(), r.N[i].slice()); at[i] = out.P.length; out.P.push(q.p); out.N.push(q.n || r.N[i]); out.U.push(r.U[i]); out.H.push(q.h === undefined ? r.H[i] : q.h); for (const k in out.flat) out.flat[k].push(q.flat || (r.flat[k] ? r.flat[k][i] : p)); });
  for (let t = 0; t < r.I.length; t += 3) if (at[r.I[t]] >= 0) out.I.push(at[r.I[t]], at[r.I[t + 1]], at[r.I[t + 2]]); return out;
}
function hgHair(...parts) {
  const P = [], N = [], U = [], H = [], I = [], F = { under_band: [], under_hat: [] }; for (const q of parts) { if (!q) continue; const n = P.length / 3; q.P.forEach((p, i) => { P.push(...p); N.push(...q.N[i]); U.push(...q.U[i]); H.push(q.H[i]); for (const k in F) { const f = q.flat[k][i]; F[k].push(f[0] - p[0], f[1] - p[1], f[2] - p[2]); } }); for (const i of q.I) I.push(i + n); }
  const g = new THREE.BufferGeometry(), A = (a, s) => new THREE.Float32BufferAttribute(a, s); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('uv', A(U, 2)); g.setAttribute('_hang', A(H, 1)); g.setIndex(I); g.morphAttributes.position = [A(F.under_band, 3), A(F.under_hat, 3)];
  return [{ geometry: g, material: { name: 'hair' }, matrixWorld: new THREE.Matrix4(), morphTargetDictionary: { under_band: 0, under_hat: 1 } }];
}
const hgLen = p => Math.hypot(...p), hgOut = p => { const l = hgLen(p) || 1, d = { x: p[0] / l, y: p[1] / l, z: p[2] / l }; return { d, l, k: l / hgSkull(d) }; };
const hgMid = (L, r) => { const m = [0, 0, 0]; for (const i of L) for (let e = 0; e < 3; e++) m[e] += r.P[i][e] / L.length; return m; };
// The locks of the bun itself: whatever stands off the skull, and the tie with everything right around its foot.
function hgKnots(r) {
  const S = new Set(), c = [0, 0, 0], far = L => { const m = hgMid(L, r); return m[1] > 0 && hgOut(m).k > 1.14 ? m : null; }; for (const [k, L] of hgLocks(r)) { const m = far(L); if (m) { S.add(k); for (let e = 0; e < 3; e++) c[e] += m[e]; } }
  for (let e = 0; e < 3; e++) c[e] /= S.size || 1; for (const [k, L] of hgLocks(r)) { const m = hgMid(L, r); if (Math.hypot(m[0] - c[0], m[1] - c[1], m[2] - c[2]) < 0.58 && hgOut(m).k > 1.015) S.add(k); } return S;
}
// One strand along a line of points: sides, thickness at the start and the end, bulge = how much a plait swells.
function hgStrand(points, a, b, seg, sides, tile, bulge = 0, turns = 0) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), F = c.computeFrenetFrames(seg, false), o = { P: [], N: [], U: [], H: [], I: [], flat: { under_band: [], under_hat: [] } }, w = sides + 1, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPointAt(t), f = mix(a, b, t) * (1 + bulge * Math.abs(Math.sin(t * turns * Math.PI))) * (t > 0.97 ? 0.35 : 1); for (let j = 0; j <= sides; j++) { const q = j / sides * TAU; v.copy(F.normals[i]).multiplyScalar(Math.cos(q)).addScaledVector(F.binormals[i], Math.sin(q)); const P = [p.x + v.x * f, p.y + v.y * f, p.z + v.z * f], h = hgOut([p.x, p.y, p.z]).d, n = new THREE.Vector3(v.x + h.x * 0.6, v.y + h.y * 0.6, v.z + h.z * 0.6).normalize(); o.P.push(P); o.N.push([n.x, n.y, n.z]); o.U.push([mix(tile[0], tile[1], hgWave(j / sides * 2)), mix(tile[2], tile[3], hgWave(t * tile[4]))]); o.H.push(clamp((-0.9 - P[1]) / 1.2, 0, 0.9)); o.flat.under_band.push(P); const u = hgOut(P); o.flat.under_hat.push(P[1] > -0.05 && u.k > 0.98 ? P.map(e => e * 0.98 / u.k) : P); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const k = i * w + j; o.I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } return o;
}
const hgJoin = L => { const o = { P: [], N: [], U: [], H: [], I: [], flat: { under_band: [], under_hat: [] } }; for (const q of L) { if (!q) continue; const n = o.P.length; for (const k of ['P', 'N', 'U', 'H']) o[k].push(...q[k]); for (const k in o.flat) o.flat[k].push(...q.flat[k]); for (const i of q.I) o.I.push(i + n); } return o; };
const hgPush = (s, L, lo) => s.push(hgStrand(L, 0.082, 0.052, L.length - 1, lo ? 3 : 5, HG_LOCK)); // one of the three strands of a plait
const HG_LOCK = [0.770, 0.792, 0.012, 0.215, 2.6];
function hgDreads(low) {
  const R = seededRandom(77), out = [];
  for (const [deg, n] of [[14, 4], [36, 9], [58, 12], [78, 12], [98, 9]]) for (let i = 0; i < n; i++) {
    const a = (i + (deg % 4 ? 0.5 : 0) + (R() - 0.5) * 0.5) / n * TAU, th = (deg + (R() - 0.5) * 8) * Math.PI / 180, front = Math.cos(a), r1 = R(), r2 = R(), r3 = R(); if (th > (front > 0.55 ? 1.10 : front > -0.2 ? 1.25 : 1.95)) continue; // behind the hairline
    const d = new THREE.Vector3(Math.sin(a) * Math.sin(th), Math.cos(th), front * Math.sin(th)), k = hgSkull(d) * 0.97, p = [d.x * k, d.y * k, d.z * k], v = [d.x * 0.9, d.y * 0.7 + 0.1, d.z * 0.5 - 0.5], L = [p.slice()], steps = 11 + Math.floor(r1 * 3), st = 0.205;
    for (let s = 0; s < steps; s++) { const over = p[2] > -0.15 && p[1] > 0.25, goal = over ? [d.x * 0.35, -0.05, -1] : [d.x * 0.12 + (r2 - 0.5) * 0.12, -1, p[2] > -0.25 ? -0.55 : 0.02], q = over ? 0.55 : 0.42; for (let e = 0; e < 3; e++) v[e] = mix(v[e], goal[e], q); const l = hgLen(v); for (let e = 0; e < 3; e++) p[e] += v[e] / l * st;
      p[0] += Math.sin(s * 1.3 + r3 * 9) * 0.018; p[2] += Math.cos(s * 1.1 + r2 * 9) * 0.018; const lay = 1.05 + 0.10 * r3; if (p[1] > -0.75) { const u = hgOut(p); if (u.k < lay) for (let e = 0; e < 3; e++) p[e] *= lay / u.k; } else { const h = Math.hypot(p[0], p[2] + 0.1), m = 0.70 + 0.14 * r3; if (h < m) { p[0] *= m / h; p[2] = (p[2] + 0.1) * m / h - 0.1; } } L.push(p.slice()); }
    out.push(hgStrand(L, 0.062 + 0.022 * r2, 0.045, low ? 6 : 13, low ? 3 : 5, HG_LOCK, 0.10, 9 + r1 * 4));
  }
  return hgJoin(out);
}
const hgSlick = lo => { const r = hgRaw('hair_bun' + lo); if (!r) return null; const K = hgKnots(r); return hgBend(r, (i, p) => ({ p }), (L, q, k) => !K.has(k)); };
const MADE_CUTS = {
  slick: lo => hgHair(hgSlick(lo)),
  topknot: lo => { const r = hgRaw('hair_bun' + lo); if (!r) return null; const K = hgKnots(r), a = 0.62, C = Math.cos(a), S = Math.sin(a); return hgHair(hgBend(r, (i, p, n) => K.has(r.lock[i]) ? { p: [p[0], (p[1] * C - p[2] * S) - 0.10, p[1] * S + p[2] * C], n: [n[0], n[1] * C - n[2] * S, n[1] * S + n[2] * C] } : { p })); }, // the knot turned up to the crown
  braids: lo => { const s = []; for (const g of [-1, 1]) { const mid = new THREE.CatmullRomCurve3([[0.70, -0.28, -0.52], [0.78, -0.60, -0.52], [0.80, -1.00, -0.40], [0.78, -1.40, -0.08], [0.72, -1.80, 0.20], [0.68, -2.25, 0.30]].map(p => new THREE.Vector3(g * p[0], p[1], p[2]))), n = lo ? 9 : 30;
    for (let q = 0; q < 3; q++) hgPush(s, Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = mid.getPointAt(t), f = t * 9 * Math.PI + q * TAU / 3, w = mix(0.078, 0.045, t) * Math.min(1, t * 7 + 0.3) * (t > 0.93 ? 0.4 : 1); return [p.x + Math.sin(f) * w, p.y, p.z + Math.sin(f * 2) * w * 0.55]; }), lo); } return hgHair(hgSlick(lo), ...s); }, // three strands, over and under
  dreads: lo => hgHair(hgDreads(!!lo)),
  ring: lo => { const r = hgRaw('hair_crop' + lo) || hgRaw('hair_short' + lo); return r && hgHair(hgBend(r, (i, p) => ({ p })), null).length ? hgHair(hgBend(r, (i, p) => { const u = hgOut(p); return { p: p.map(e => e * (1 + 0.035 * hgEase(0.3, -0.3, p[1]))) }; }, (L, q) => { const m = hgMid(L, q); return m[1] < 0.34 + 0.05 * Math.sin(m[0] * 9 + m[2] * 7) && m[2] < 0.42; })) : null; }, // a fringe round a bald crown
  quiff: lo => { const r = hgRaw('hair_short' + lo); return r && hgHair(hgBend(r, (i, p) => { const w = hgEase(-0.15, 0.75, p[2]) * hgEase(0.25, 0.72, p[1]) * (1 - 0.5 * hgEase(0.3, 0.75, Math.abs(p[0]))), s = p[1] < 0.4 ? 1 - 0.05 : 1; return { p: [p[0] * s, p[1] + 0.34 * w, p[2] * s + 0.04 * w] }; })); },
  mohawk: lo => { const r = hgRaw('hair_short' + lo); return r && hgHair(hgBend(r, (i, p) => { const w = 1 - hgEase(0.10, 0.36, Math.abs(p[0])), u = hgOut(p), g = 1 + 0.42 * w * hgEase(0.98, 1.10, u.k); return { p: [p[0] * mix(1, 0.55, w), p[1] * g, p[2] * g] }; }, (L, q) => { const m = hgMid(L, q); return Math.abs(m[0]) < 0.30 && (m[1] > 0.35 || m[2] < -0.3); })); },
  afro: lo => { const r = hgRaw('hair_curly' + lo); return r && hgHair(hgBend(r, (i, p, n) => { const u = hgOut(p), w = 1 - 0.75 * hgEase(0.35, 0.95, p[2]) * (1 - hgEase(0.35, 0.8, p[1])), k = mix(Math.max(0.95, u.k), 0.95 + clamp((u.k - 0.95) / 0.30, 0, 1) * (0.42 + 0.08 * hgEase(0, 0.9, p[1])), w * hgEase(-0.95, -0.1, p[1])); return { p: p.map(e => e / u.k * k), n: [mix(n[0], u.d.x, 0.7), mix(n[1], u.d.y, 0.7), mix(n[2], u.d.z, 0.7)] }; })); },
  puffs: lo => { const r = hgRaw('hair_curly' + lo); if (!r) return null; const keep = new Set([...hgLocks(r).keys()].filter((k, i) => lo || i % 3 === 0)), ball = g => hgBend(r, (i, p) => { const u = hgOut(p), R = 0.30 + clamp(u.k - 0.95, 0, 0.6) * 0.62, q = [g * 0.72 + u.d.x * R, 0.80 + u.d.y * R, -0.42 + u.d.z * R]; return { p: q, n: [u.d.x, u.d.y, u.d.z], h: 0, flat: [g * 0.5 + u.d.x * 0.1, 0.55 + u.d.y * 0.1, -0.4 + u.d.z * 0.1] }; }, (L, q, k) => keep.has(k)); return hgHair(hgSlick(lo), ball(-1), ball(1)); },
};
function makeHaircuts() { for (const k in MADE_CUTS) for (const lo of ['', '_lo']) if (!FOLK.set['hair_' + k + lo]) { const q = MADE_CUTS[k](lo); if (q) FOLK.set['hair_' + k + lo] = q; } FOLK.hides.hair_afro = FOLK.hides.hair_afro || FOLK.hides.hair_curly; }
