// EARTH, the artists' models (assets/earthforms.js, written by tools/r13/form.py): unpacked into the same shape of data as everything built by hand, so that one material draws all of the town.
// earthForm('earth_quarter', 0, { rock: [11, 0, 0, 0], ... }, (x, y, z) => [x, y, z] or nothing, colour) -> geometry; earthFormMarks("earth_quarter") -> { name: [x, y, z, qx, qy, qz, qw] }
const EF = {};
function earthFormRead(key) {
  if (EF[key]) return EF[key]; if (!window.SF_ASSETS || !SF_ASSETS[key]) return null; const b = assetBuffer(key), v = new DataView(b), n = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n;
  const take = (T, c) => { const a = new T(b, o, c); o += Math.ceil(a.byteLength / 4) * 4; return a; }; for (const l of head.levels) { l.P = take(Uint16Array, l.v * 3); l.N = take(Int8Array, l.v * 3); l.C = take(Uint8Array, l.v * 3); l.K = take(Uint8Array, l.v); l.I = take(l.w === 2 ? Uint16Array : Uint32Array, l.i); } return (EF[key] = head);
}
const earthFormMarks = key => { const h = earthFormRead(key); return h ? h.marks : {}; };
function earthForm(key, level, kinds, place, paint) {
  const h = earthFormRead(key), l = h && h.levels[level]; if (!l) return null; const n = l.v, p = new Float32Array(n * 3), c = new Uint8Array(n * 4), k = new Uint8Array(n * 4), u = new Float32Array(n * 2), f = [0, 1, 2].map(d => (l.hi[d] - l.lo[d]) / 65535);
  for (let i = 0; i < n; i++) { const x = l.lo[0] + l.P[i * 3] * f[0], y = l.lo[1] + l.P[i * 3 + 1] * f[1], z = l.lo[2] + l.P[i * 3 + 2] * f[2], q = place ? place(x, y, z) : [x, y, z], m = h.mats[l.K[i]], K = kinds[m] || [3, 0, 0, 0]; p[i * 3] = q[0]; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = q[2]; const r = paint && paint(m, x, y, z, l.N[i * 3 + 1] / 127, [l.C[i * 3], l.C[i * 3 + 1], l.C[i * 3 + 2]]); const C = r ? r[0] : null, Q = r && r[1] || K; for (let d = 0; d < 3; d++) c[i * 4 + d] = C ? C[d] : l.C[i * 3 + d]; c[i * 4 + 3] = 255; for (let d = 0; d < 4; d++) k[i * 4 + d] = Q[d]; }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(l.N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(k, 4)); g.setIndex(new THREE.BufferAttribute(l.I, 1)); g.computeBoundingSphere(); return g;
}
// A model that stands somewhere: fine when near, simple when far, simple in the puddles. One call in each picture.
const EFM = { list: [], lamps: [], reach: [] }; // reach: [mesh, its twin in the puddles, ball round it, how far off it is still drawn, and in the puddles]
const EARTH_FK = { granite: [3, 2, 0, 0], rubble: [3, 2, 0, 16], plaster: [3, 0, 0, 80], brick: [3, 1, 0, 16], slate: [2, 0, 0, 0], wood: [3, 0, 0, 80], iron: [9, 0, 0, 0], copper: [9, 0, 0, 0], porcelain: [9, 0, 0, 0], rock: [11, 0, 0, 0], glass: [6, 3, 0, 0], lit: [6, 0, 0, 0], paint: [12, 0, 0, 0], oldwood: [13, 0, 0, 0], cloth: [14, 0, 0, 0], rust: [15, 0, 0, 0] };
function earthModel(root, key, x, y, z, dist, paint, a = 0, always = 0, low = null) { // low(u, v, w): how much deeper this corner lies than in the model
  const c = Math.cos(a), s = Math.sin(a), place = (u, v, w) => [x + c * u - s * w, y + v - (low ? low(u, v, w) : 0), z + s * u + c * w], add = (l, kind) => { const g = earthForm(key, l, EARTH_FK, place, paint); if (!g) return null; if (a) { const n = g.attributes.normal, N = new Int8Array(n.array); for (let i = 0; i < n.count; i++) { const u = n.array[i * 3], w = n.array[i * 3 + 2]; N[i * 3] = c * u - s * w; N[i * 3 + 2] = s * u + c * w; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); } const o = new THREE.Mesh(g, earthWallMat()); o.userData.town = 1; o.userData.quarter = kind; root.add(o); return o; };
  const make = lite => (lite && !always ? null : add(0, 'near')), q = { key, x, z, d: dist, D: dist, k: 1, near: make(earthLite()), far: add(1, 'far'), make: always ? null : make, lite: earthLite() }; if (q.near && q.far) q.far.visible = false; EFM.list.push(q); return q;
}
// The level has changed: d is how far off the near version is seen, D on the strong levels, k its part on the weak ones. The near version itself changes when one is close: both are kept, for the way back.
function earthModelLevel() { for (const q of EFM.list) q.d = q.D * (earthLite() ? q.k : 1); }
function earthModelSwap(c) {
  const L = earthLite(); for (const q of EFM.list) { if (!q.make || q.lite === L || Math.hypot(c.x - q.x, c.z - q.z) > q.d + 25) continue;
    const o = q.near; if (o) o.visible = false; q.near = q.other === undefined ? q.make(L) : q.other; q.other = o; q.lite = L; if (q.near) q.near.visible = false; if (q.far) q.far.visible = true; return; }
}
function earthModelStep() { const c = R.camera.position; earthModelSwap(c); for (const [o, q, b, far, mir] of EFM.reach) { const d = c.distanceTo(b.center) - b.radius; o.visible = d < far; if (q) q.visible = d < mir; } for (const q of EFM.list) { if (!q.near || !q.far && q.far !== null) continue; const n = Math.hypot(c.x - q.x, c.z - q.z) < q.d; if (q.near.visible !== n) { q.near.visible = n; if (q.far) q.far.visible = !n; } } }
