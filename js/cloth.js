// Capes as real cloth. The upper rows lie on the shoulders: they are measured on the body that wears them, clothes and all, and move with chest, collarbones and arms
// (from the neck over both shoulders, in front to a clasp at each collarbone). Below them hangs a small net of points, pulled down by its weight and back by the wind of walking, kept out
// of the body, the arms and the legs.
const CLOTH = { nx: 15, ny: 14, pin: 4, fits: new Map(), due: [] }; // pin: rows that lie on the body
// The body around the shoulders as seen from a point inside the chest: how far out it goes in every direction. Everything in the space of the chest socket (x left, y up, z forward).
function shoulderMap(root, base, bones, chest, skin, size) {
  const clip = base.clips.Idle_Loop || Object.values(base.clips)[0], list = base.ids.map(id => bones[id]), was = list.map(b => b.quaternion.clone()), hips = bones.hips.position.clone(), q = new Float32Array(list.length * 4), hp = new THREE.Vector3();
  samplePose(clip, 0, true, q, hp); list.forEach((b, i) => b.quaternion.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]).normalize()); bones.hips.position.copy(hp); root.updateMatrixWorld(true); // standing, arms down: that is how one puts a cape on
  const seat = chest.matrixWorld.clone(); // where x is the line of the shoulders and y is up; the socket of the armored body stands askew, so there it is made anew
  if (!base.folk) { const p = id => bones[id].getWorldPosition(new THREE.Vector3()), l = p('armL'), r = p('armR'), X = l.clone().sub(r).setY(0).normalize(), Y = new THREE.Vector3(0, 1, 0); seat.makeBasis(X, Y, X.clone().cross(Y)).scale(new THREE.Vector3(size, size, size)).setPosition((l.x + r.x) / 2, (l.y + r.y) / 2 - 0.18 * size, (l.z + r.z) / 2); }
  const back = seat.clone().invert(), at = id => bones[id].getWorldPosition(new THREE.Vector3()).applyMatrix4(back), aL = at('armL'), aR = at('armR'), nk = at('neck'), hd = at('head'), J = { x: (aL.x - aR.x) / 2, y: (aL.y + aR.y) / 2, z: (aL.z + aR.z) / 2 }, top = J.y + 0.085, C = { x: (aL.x + aR.x) / 2, y: J.y - 0.11, z: mix(J.z, nk.z, 0.4) };
  const g = skin.geometry, a = g.attributes, S = skin.skeleton, X = base.boneIx, ok = new Set(['hips', 'upLegL', 'upLegR', 'spine', 'spine1', 'spine2', 'neck', 'shoulderL', 'shoulderR', 'armL', 'armR'].map(k => X[k])), folk = a.part.itemSize > 1, n = a.position.count, M = S.bones.map((b, i) => ok.has(i) ? new THREE.Matrix4().multiplyMatrices(back, b.matrixWorld).multiply(S.boneInverses[i]).multiply(skin.bindMatrix).elements : null);
  const Q = new Float32Array(n * 3).fill(99), P = a.position.array, si = a.skinIndex.array, sw = a.skinWeight.array, own = new Int16Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const d = folk ? a.part.array[i * 4] : a.part.array[i]; if (folk ? d === DYE.skin || d === DYE.hair || d === DYE.eye || d >= DYE.lash : d < 2 || d > 4 && d < 9) continue; // cloth and plates only: no skin, no hair
    let w = 0, b = -1; for (let e = 0; e < 4; e++) if (sw[i * 4 + e] > w) { w = sw[i * 4 + e]; b = si[i * 4 + e]; } if (!ok.has(b)) continue;
    let x = 0, y = 0, z = 0, all = 0; for (let e = 0; e < 4; e++) { const m = M[si[i * 4 + e]], v = sw[i * 4 + e]; if (!m || !v) continue; const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2]; x += (m[0] * px + m[4] * py + m[8] * pz + m[12]) * v; y += (m[1] * px + m[5] * py + m[9] * pz + m[13]) * v; z += (m[2] * px + m[6] * py + m[10] * pz + m[14]) * v; all += v; }
    Q[i * 3] = x / all; Q[i * 3 + 1] = y / all; Q[i * 3 + 2] = z / all; own[i] = b;
  }
  const A = MAP_A, E = MAP_E, m = new Float32Array(A * E), m0 = m, bk = new Float32Array(A * E), cell = (x, y, z) => { const r = Math.hypot(x, y, z) || 1e-4, u = ((Math.round(Math.atan2(x, -z) / TAU * A) % A) + A) % A, v = Math.round(Math.asin(y / r) / Math.PI * 36) + 4; return v < 0 || v >= E ? -1 : v * A + u; };
  const mark = (x, y, z, arm) => { if (y > top + 0.12) return; x -= C.x; y -= C.y; z -= C.z; const k = cell(x, y, z); if (k < 0) return; const r = Math.hypot(x, y, z); if (r > m[k]) m[k] = r; if (!arm && r > bk[k]) bk[k] = r; }, I = g.index.array, out = [at('foreArmL').sub(aL), at('foreArmR').sub(aR)].map(v => v.divideScalar(v.lengthSq())), isArm = i => { const e = own[i] === X.armL ? 0 : own[i] === X.armR ? 1 : -1, o = e ? aR : aL; return e >= 0 && (Q[i * 3] - o.x) * out[e].x + (Q[i * 3 + 1] - o.y) * out[e].y + (Q[i * 3 + 2] - o.z) * out[e].z > 0.3; };
  for (let t = 0; t < I.length; t += 3) { const i = I[t] * 3, j = I[t + 1] * 3, k = I[t + 2] * 3; if (Q[i] > 9 || Q[j] > 9 || Q[k] > 9 || Q[i + 1] < C.y - 0.08) continue; const s = Math.min(6, Math.ceil(Math.max(Math.hypot(Q[i] - Q[j], Q[i + 1] - Q[j + 1], Q[i + 2] - Q[j + 2]), Math.hypot(Q[i] - Q[k], Q[i + 1] - Q[k + 1], Q[i + 2] - Q[k + 2])) / 0.012)) || 1; const arm = isArm(I[t]) || isArm(I[t + 1]) || isArm(I[t + 2]); for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const p = u / s, o = v / s, e = 1 - p - o; mark(Q[i] * e + Q[j] * p + Q[k] * o, Q[i + 1] * e + Q[j + 1] * p + Q[k + 1] * o, Q[i + 2] * e + Q[j + 2] * p + Q[k + 2] * o, arm); } }
  const pass = (m, f) => { const c = m.slice(), get = (u, v) => c[clamp(v, 0, E - 1) * A + (u + A) % A]; for (let v = 0; v < E; v++) for (let u = 0; u < A; u++) m[v * A + u] = f(get, u, v); };
  for (const m of [bk, m0]) { for (let i = 0; i < 8; i++) pass(m, (g, u, v) => g(u, v) || (() => { let s = 0, k = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = g(u + x, v + y); if (q) { s += q; k++; } } return k ? s / k : 0; })()); // no holes
  pass(m, (g, u, v) => Math.max(g(u, v), g(u + 1, v), g(u - 1, v), g(u, v + 1), g(u, v - 1))); for (let i = 0; i < 2; i++) pass(m, (g, u, v) => (g(u, v) * 2 + g(u + 1, v) + g(u - 1, v) + g(u, v + 1) + g(u, v - 1)) / 6); }
  const far = (x, y, z) => farOut(m, x, y, z);
  const drop = (x, z) => { let y = J.y + 0.24; while (y > J.y - 0.2 && Math.hypot(x - C.x, y - C.y, z - C.z) > far(x - C.x, y - C.y, z - C.z)) y -= 0.004; return y; };
  // How wide and how deep the trunk is, for the cloth that hangs behind it; and how thick the sleeves are.
  let low = 0.45; const hp0 = at('hips'), trunk = [[0.2, 0.15], [0.215, 0.185], [0.21, 0.175]], sleeve = [], cap = [], leg = [], l0 = at('upLegL'), l1 = at('legL').sub(l0), s0 = new THREE.Vector3(), s1 = at('foreArmL').sub(aL), sl = s1.length(); s1.divideScalar(sl);
  for (let i = 0; i < n; i++) { const b = own[i]; if (b < 0) continue; const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; if (b === X.armL) { s0.set(x, y, z).sub(aL); const l = s0.dot(s1); if (l > -0.02 && l < sl * 0.9) (l > sl * 0.35 ? sleeve : cap).push(Math.sqrt(Math.max(0, s0.lengthSq() - l * l))); } else if (b !== X.armR) { if (b === X.upLegL) { s0.set(x, y, z).sub(l0); const l = s0.dot(l1) / l1.lengthSq(); if (l > 0.35) leg.push(Math.sqrt(Math.max(0, s0.lengthSq() - l * l * l1.lengthSq()))); } const l = Math.abs(y) < 0.09 ? 0 : Math.abs(y - hp0.y) < 0.1 ? 1 : y > hp0.y - 0.42 && y < hp0.y - 0.1 ? 2 : -1, t = trunk[l]; if (l < 0 && y < hp0.y - 0.45) low = Math.max(low, hp0.y - y); if (t) { t[0] = Math.max(t[0], Math.abs(x - (l ? hp0.x : 0))); t[1] = Math.max(t[1], (l ? hp0.z : 0) - z); } } } // at the chest, at the hips, below them (from the bone there)
  leg.sort((a, b) => a - b); sleeve.sort((a, b) => a - b); cap.sort((a, b) => a - b); const up = clamp((top - nk.y) / Math.max(0.05, hd.y - nk.y), 0, 1), res = { J, C, top, bk, head: hd.y, neck: nk.lerp(hd, up), far, drop, Q, own, si, sw, n, X, bones: S.bones, trunk: trunk.map(([a, b]) => [Math.min(0.3, a), Math.min(0.32, b)]), deep: Math.min(0.2, trunk[0][1]), arm: clamp(sleeve[Math.floor(sleeve.length * 0.75)] || 0.06, 0.05, 0.1), cap: clamp(cap[Math.floor(cap.length * 0.8)] || 0.07, 0.06, 0.11), rods: [[aL, at('foreArmL')], [aR, at('foreArmR')]], feet: at('footL').y, low, leg: clamp(leg[Math.floor(leg.length * 0.9)] || 0.1, 0.09, 0.2) };
  res.toBone = S.bones.map((b, i) => ok.has(i) ? new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(seat) : null); res.seat = chest.matrixWorld.clone().invert().multiply(seat);
  list.forEach((b, i) => b.quaternion.copy(was[i])); bones.hips.position.copy(hips); root.updateMatrixWorld(true); return res;
}
const MAP_A = 72, MAP_E = 23; // 5 degrees round and up, from 20 below the horizon to 90 above
function farOut(m, x, y, z) {
  const r = Math.sqrt(x * x + y * y + z * z) || 1e-4, u = Math.atan2(x, -z) / TAU * MAP_A + MAP_A, v = clamp(Math.asin(y / r) / Math.PI * 36 + 4, 0, MAP_E - 1.001), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, a = i % MAP_A, b = (i + 1) % MAP_A, o = j * MAP_A;
  return (m[o + a] * (1 - p) + m[o + b] * p) * (1 - q) + (m[o + MAP_A + a] * (1 - p) + m[o + MAP_A + b] * p) * q;
}
// Cut and place of the cape on this body: P all points of the net at rest, L the threads between them, pins which bones carry the upper rows, and the collar.
function capeCut(root, base, bones, chest, skin, key, size) {
  if (CLOTH.fits.has(key)) return CLOTH.fits.get(key);
  const B = shoulderMap(root, base, bones, chest, skin, size), { nx, ny, pin } = CLOTH, P = new Float32Array(nx * ny * 3), id = (i, j) => (j * nx + i) * 3, { J, C } = B, V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = 0.015, ends = base.folk ? 2.72 : 2.05;
  // The neckline: where the collar of whatever is worn below ends, round the neck to both collarbones.
  const ring = []; for (let i = 0; i < nx; i++) { const f = (i / (nx - 1) * 2 - 1) * ends, sx = Math.sin(f), cz = -Math.cos(f); let r = J.x * 0.47 + 0.004; while (r < J.x * (base.folk ? 0.58 : 0.8) && B.drop(B.neck.x + sx * r, B.neck.z + cz * r) > B.top + 0.016) r += 0.004; ring.push(r); }
  for (let i = 0; i < nx >> 1; i++) ring[i] = ring[nx - 1 - i] = Math.max(ring[i], ring[nx - 1 - i]);
  for (let k = 0; k < 2; k++) { const c = ring.slice(); for (let i = 0; i < nx; i++) ring[i] = Math.max(c[i], (c[Math.max(0, i - 1)] + c[i] * 2 + c[Math.min(nx - 1, i + 1)]) / 4); }
  const cc = V(C.x, C.y, C.z), rows = [], lay = ring.map((r, i) => { const f = (i / (nx - 1) * 2 - 1) * ends; return B.drop(B.neck.x + Math.sin(f) * r, B.neck.z - Math.cos(f) * r); });
  if (base.folk) { // a high or a narrow collar: at the nape the neckline is a cord from side to side and does not fall in behind it; in front it goes evenly down to the clasps, outside of the collar
    const c = nx >> 1, side = Math.round(1.55 / (2 * ends) * (nx - 1)), low = Math.min(lay[c - side], lay[c + side]) - 0.024;
    for (let i = c - side + 1; i < c + side; i++) lay[i] = Math.max(lay[i], low);
    const at = i => { const f = (i / (nx - 1) * 2 - 1) * ends; return B.drop(B.neck.x + Math.sin(f) * ring[i], B.neck.z - Math.cos(f) * ring[i]); }, down = (i, y) => { while (ring[i] < J.x * 0.78 && at(i) > y + 0.004) ring[i] += 0.004; lay[i] = Math.max(y, Math.min(lay[i], at(i))); };
    const chin = B.head - clamp(0.088 + (J.x - 0.14) * 1.7, 0.085, 0.17), end = (lay[0] + lay[nx - 1]) / 2; if (end > chin + 0.01) for (const i of [0, nx - 1]) { lay[i] = end; down(i, chin); } // no clasp at the mouth
    for (const g of [-1, 1]) for (let k = side + 1; k < c; k++) { const i = c + g * k, y = mix(lay[c + g * side], (lay[0] + lay[nx - 1]) / 2, (k - side) / (c - side)); if (lay[i] > y + 0.022) down(i, y); }
  }
  for (let i = 0; i < nx; i++) {
    const u = i / (nx - 1) * 2 - 1, f = u * ends, x = B.neck.x + Math.sin(f) * ring[i], z = B.neck.z - Math.cos(f) * ring[i], n0 = V(x, mix(lay[i], (lay[i] + lay[nx - 1 - i]) / 2, u * u * u * u), z).sub(cc), L0 = n0.length(); n0.divideScalar(L0);
    const g = u * 1.38, el = mix(0.45, 0.42, Math.abs(u)), n1 = V(Math.sin(g) * Math.cos(el), Math.sin(el), -Math.cos(g) * Math.cos(el)), w = n0.angleTo(n1), col = [];
    for (let j = 0; j < pin; j++) { const t = j / (pin - 1), d = n0.clone().multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(n1, Math.sin(t * w)).divideScalar(Math.sin(w)).normalize(); col.push(d.multiplyScalar((j ? B.far(d.x, d.y, d.z) : L0) + OUT)); }
    rows.push(col);
  }
  for (let k = 0; k < 3; k++) for (const col of rows) for (let j = 1; j < pin - 1; j++) { const m = col[j - 1].clone().add(col[j + 1]).multiplyScalar(0.5), l = m.dot(col[j]) / col[j].length(); if (l - 0.004 > col[j].length()) col[j].setLength(l - 0.004); } // cloth spans a hollow, it does not dip into it
  for (let j = 1; j < pin; j++) { const r = rows.map(c => c[j].length()); for (let i = 0; i < nx; i++) rows[i][j].setLength(Math.max(r[i], (r[Math.max(0, i - 1)] + r[Math.min(nx - 1, i + 1)]) / 2)); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < pin; j++) { const u = i / (nx - 1) * 2 - 1, p = rows[i][j]; p.setLength(p.length() + (1 - Math.cos(u * 11.5)) * [0, 0.003, 0.007, 0.011][j]); p.add(cc); P.set([p.x, p.y, p.z], id(i, j)); }
  // Below: straight down, opening into folds, both edges falling behind the arms; the hem is level.
  const hem = B.feet + 0.17;
  for (let i = 0; i < nx; i++) for (let j = pin; j < ny; j++) {
    const u = i / (nx - 1) * 2 - 1, t = ((j - pin + 1) / (ny - pin)) ** 1.18, o = id(i, pin - 1), e = Math.min(1, t * 2.1), k = e * e * (3 - 2 * e), wrap = u * (1.2 - 0.4 * t), half = J.x + 0.06 + 0.07 * Math.sqrt(t) + 0.05 * t, fold = Math.cos(u * 11.5 + 0.7 * Math.sin(t * 2.2)) * (0.012 + 0.046 * t);
    P.set([mix(P[o], C.x + Math.sin(wrap) / Math.sin(1.2 - 0.4 * t) * half, k), mix(P[o + 1], hem, t), mix(P[o + 2], J.z - Math.cos(wrap) * (B.deep - 0.02) + 0.06 * u * u - 0.03 - t * 0.04, k) - fold], id(i, j));
  }
  // Which bones carry the upper rows: those of the nearest piece of clothing, the arm only by half (cloth slides over a shoulder).
  const pins = { b: new Uint8Array(nx * pin * 4), v: new Float32Array(nx * pin * 16) }, at = V();
  for (let k = 0; k < nx * pin; k++) {
    const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2], W = new Map(), add = (b, w) => W.set(b, (W.get(b) || 0) + w); let best = 9, near = -1; for (let i = 0; i < B.n; i++) if (B.own[i] >= 0) { const d = (B.Q[i * 3] - x) ** 2 + (B.Q[i * 3 + 1] - y) ** 2 + (B.Q[i * 3 + 2] - z) ** 2; if (d < best) { best = d; near = i; } }
    if (near >= 0) for (let e = 0; e < 4; e++) { const b = B.si[near * 4 + e], w = B.sw[near * 4 + e]; if (!w) continue; const s = b === B.X.armL || b === B.X.shoulderL ? 'L' : b === B.X.armR || b === B.X.shoulderR ? 'R' : ''; if (!s) { add(B.toBone[b] ? b : B.X.spine2, w); continue; } const arm = b === B.X['arm' + s] ? 0.5 : 0; add(B.X['arm' + s], w * arm); add(B.X['shoulder' + s], w * (1 - arm)); }
    let all = 0; const L = [...W].filter(q => q[1] > 0.01).sort((a, b) => b[1] - a[1]).slice(0, 4); if (!L.length) L.push([B.X.spine2, 1]); for (const q of L) all += q[1]; L.forEach(([b, w], e) => { at.set(x, y, z).applyMatrix4(B.toBone[b]); w /= all; pins.b[k * 4 + e] = b; pins.v.set([at.x * w, at.y * w, at.z * w, w], (k * 4 + e) * 4); });
  }
  // Lifted, an arm pushes the cloth up. How near the upper arm may come to each of these points: never further away than it lies here, at rest.
  const near = pins.r = new Float32Array(nx * pin); for (let k = nx; k < nx * pin; k++) { const [a, b] = B.rods[k % nx > nx / 2 ? 0 : 1], d = b.clone().sub(a), w = clamp(at.fromArray(P, k * 3).sub(a).dot(d) / d.lengthSq(), 0, 1); near[k] = Math.max(0, Math.min(mix(B.cap + 0.012, B.arm + 0.012, Math.min(1, w * 1.8)), at.addScaledVector(d, -w).length() - 0.001)); }
  const L = [], link = (a, b, k) => { a *= 3; b *= 3; L.push(a / 3, b / 3, Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), k); }, at2 = (i, j) => j * nx + i;
  for (let j = pin - 1; j < ny; j++) for (let i = 0; i < nx; i++) {
    const low = j >= pin; if (i + 1 < nx && low) link(at2(i, j), at2(i + 1, j), 1); if (j + 1 < ny) link(at2(i, j), at2(i, j + 1), 1);
    if (i + 1 < nx && j + 1 < ny) { link(at2(i, j), at2(i + 1, j + 1), 0.35); link(at2(i + 1, j), at2(i, j + 1), 0.35); }
    if (i + 2 < nx && low) link(at2(i, j), at2(i + 2, j), i && i < nx - 3 ? 0.2 : 0.5); if (low && (!i || i === nx - 4)) link(at2(i, j), at2(i + 3, j), 0.4); // the edges are hemmed: they do not turn over
    if (j + 2 < ny) link(at2(i, j), at2(i, j + 2), 0.22);
  }
  const down = new Float32Array(nx * ny), long = new Float32Array(nx * ny); for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const a = id(i, j), b = id(i, j - 1), d = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); long[a / 3] = long[b / 3] + d; if (j >= pin) down[a / 3] = down[b / 3] + d; }
  const cut = { P, ends: [P[0], P[1], P[2], P[nx * 3 - 3], P[nx * 3 - 2], P[nx * 3 - 1]], L: new Float32Array(L), down, long, pins, B: { J, C, bk: B.bk, trunk: B.trunk.map(([a, b]) => [a + 0.012, b + 0.014]), legs: [Math.min(B.leg, 0.125) + 0.012, 0.1], seat: B.seat, low: B.leg > 0.13 ? clamp(B.low + 0.06, 0.5, 0.75) : 0.5, arm: B.arm + 0.004, cap: B.cap + 0.002, flat: !base.folk }, clasp: capeClasp(P, B, base.folk) }; CLOTH.fits.set(key, cut); return cut;
}
// Cloth lies on top of what it covers: in the depth of the picture (nowhere else) it is up to 3 cm nearer, so that no seam or button of a jacket comes through a fold. rest.z: how much.
function capeNear(sh) {
  sh.vertexShader = (/attribute vec3 rest/.test(sh.vertexShader) ? '' : 'attribute vec3 rest;\n') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 nr = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.03 * rest.z / max(0.1, length(mvPosition.xyz))), 1.0); if (nr.w > 0.05) gl_Position.z = nr.z / nr.w * gl_Position.w; }`);
}
function clothMaterial(color) {
  const m = new THREE.MeshStandardMaterial({ color: sunBleached(new THREE.Color(color)), side: THREE.DoubleSide, roughness: 0.86 });
  m.onBeforeCompile = sh => {
    capeNear(sh); sh.vertexShader = 'attribute float dip; varying vec3 vCape; varying float vDip;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCape = rest; vDip = dip;').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += normalize(mat3(modelMatrix) * normal) * 0.05 * rest.z;\n#endif\n#include <shadowmap_vertex>');
    sh.fragmentShader = 'varying vec3 vCape; varying float vDip;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wq = vCape.xy * vec2(70.0, 230.0); float wf = 1.0 - smoothstep(0.25, 0.8, max(fwidth(wq.x), fwidth(wq.y)));
      float wear = sin(vCape.x * 7.0 + sin(vCape.y * 9.0) * 1.7) * sin(vCape.y * 13.0 + sin(vCape.x * 4.0)) * 0.5, edge = max(vCape.y, abs(vCape.x) * 0.5 + 0.5), fw = fwidth(edge);
      diffuseColor.rgb *= (1.0 + sin((wq.x + wq.y) * 3.1416) * 0.12 * wf + wear * 0.10) * mix(1.0, 0.62, smoothstep(0.55, 1.05, vCape.y + wear * 0.1)); // dust and mud towards the hem
      float band = smoothstep(0.945 - fw, 0.945 + fw, edge), seam = smoothstep(0.006 + fw, 0.002, abs(edge - 0.945));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62 + vec3(0.05, 0.035, 0.012), band); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.42, 0.16), seam * 0.75); // a turned hem with one line of gold thread
      diffuseColor.rgb *= 1.0 - 0.55 * clamp(vDip, 0.0, 1.0); diffuseColor.rgb *= gl_FrontFacing ? 0.62 : 0.38; // no light in the folds, and a dark lining`);
  };
  m.customProgramCacheKey = () => 'cloth'; return m;
}
// The clasps at the collarbones and the chain between them, as one piece of metal in the space of the chest.
// On armor there is no chain (the helmet is in its place): the clasps sit on the plates of the shoulders.
function capeClasp(P, B, chain) {
  const { nx } = CLOTH, q = chain ? 0.16 : 0.9, list = [], put = (g, x, y, z, rx, ry, rz) => { list.push(g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)))); };
  const at = o => new THREE.Vector3(mix(P[o], P[o + nx * 3], q), mix(P[o + 1], P[o + nx * 3 + 1], q) + 0.004, mix(P[o + 2], P[o + nx * 3 + 2], q) + 0.014), a = at((nx - 1) * 3), b = at(0);
  for (const s of [1, -1]) { const ry = s * 0.5, rx = Math.PI / 2 - 0.55, { x: X, y: Y, z: Z } = s > 0 ? a : b; put(new THREE.CylinderGeometry(0.0185, 0.021, 0.008, 20), X, Y, Z, rx, ry, 0); put(new THREE.TorusGeometry(0.0165, 0.003, 6, 20).rotateX(Math.PI / 2).translate(0, 0.0045, 0), X, Y, Z, rx, ry, 0); put(new THREE.SphereGeometry(0.0085, 12, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.6, 1).translate(0, 0.004, 0), X, Y, Z, rx, ry, 0); }
  // The chain hangs a little and lies on whatever is below it.
  const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 8 - 1, p = b.clone().lerp(a, i / 16); p.y -= 0.004 + 0.026 * (1 - u * u); const Z = p.z; p.z += 0.004; while (p.z > Z - 0.03 && Math.hypot(p.x - B.C.x, p.y - B.C.y, p.z - 0.012 - B.C.z) > B.far(p.x - B.C.x, p.y - B.C.y, p.z - 0.012 - B.C.z)) p.z -= 0.002; p.z = mix(p.z, Z + 0.002, u * u * u * u); pts.push(p); }
  const line = new THREE.CatmullRomCurve3(pts), N = chain ? Math.max(9, Math.round(line.getLength() / 0.0105)) | 1 : 0, t = new THREE.Vector3(), turn = new THREE.Quaternion(), x1 = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < N; i++) { const p = line.getPointAt((i + 0.5) / N); line.getTangentAt((i + 0.5) / N, t); turn.setFromUnitVectors(x1, t); list.push(new THREE.TorusGeometry(0.0058, 0.0019, 5, 10).scale(1.25, 1, 1).rotateX(i % 2 ? 0.75 : -0.75).applyMatrix4(new THREE.Matrix4().compose(p, turn, new THREE.Vector3(1, 1, 1)))); }
  const g = THREE.BufferGeometryUtils.mergeBufferGeometries(list); g.userData.shared = true; g.userData.ends = [b, a]; return g;
}
// The collar, turned down over the shoulders: part of the same mesh as the cape, behind the points of the net. F: the fine net; pos, nor: where to write.
const COLLAR = { rows: 9, stand: [[-0.004, -0.010], [-0.006, 0.010], [-0.003, 0.024], [0.004, 0.029], [0.013, 0.023]], fall: [[0.42, 0.014], [0.72, 0.012], [1, 0.0095], [1, 0.001]] };
function drawCollar(F, X, { C, flat }, pos, nor, o0) { // on armor it lies flat
  const put = (i, k, x, y, z) => { const o = (o0 + k * X + i) * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; };
  for (let i = 0; i < X; i++) {
    const u = Math.abs(i / (X - 1) * 2 - 1), wide = flat ? 0.045 - 0.03 * u ** 4 : 0.05 - 0.006 * u, low = flat ? 0.3 - 0.28 * u ** 4 : 1 - 0.4 * u ** 6, a = i * 3, bx = F[a], by = F[a + 1], bz = F[a + 2]; let qx = bx - C.x, qz = bz - C.z + 0.02, k = 0; const l = Math.hypot(qx, qz) || 1; qx /= l; qz /= l;
    for (const [r, h] of COLLAR.stand) put(i, k++, bx + qx * r, by + h * (h > 0 ? low : 1), bz + qz * r);
    let j = 0, was = 0, len = 0, x = bx, y = by, z = bz; // along the cape, so far down as the collar is wide
    for (const [part, h] of COLLAR.fall) {
      const d = wide * part; for (;;) { const p = (j * X + i) * 3, q = p + X * 3; len = Math.hypot(F[q] - F[p], F[q + 1] - F[p + 1], F[q + 2] - F[p + 2]) || 1e-4; if (d <= was + len || j > 5) { const t = (d - was) / len; x = F[p] + (F[q] - F[p]) * t; y = F[p + 1] + (F[q + 1] - F[p + 1]) * t; z = F[p + 2] + (F[q + 2] - F[p + 2]) * t; break; } was += len; j++; }
      const ex = x - C.x, ey = y - C.y, ez = z - C.z, e = h / (Math.hypot(ex, ey, ez) || 1); put(i, k++, x + ex * e, y + ey * e, z + ez * e);
    }
  }
  gridNormals(pos, nor, o0, X, COLLAR.rows);
}
function gridNormals(F, nor, o, X, Y) {
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
    const k = o + j * X + i, l = (i ? k - 1 : k) * 3, r = (i < X - 1 ? k + 1 : k) * 3, t = (j ? k - X : k) * 3, b = (j < Y - 1 ? k + X : k) * 3, ax = F[r] - F[l], ay = F[r + 1] - F[l + 1], az = F[r + 2] - F[l + 2], bx = F[b] - F[t], by = F[b + 1] - F[t + 1], bz = F[b + 2] - F[t + 2];
    const x = bz * ay - by * az, y = bx * az - bz * ax, z = by * ax - bx * ay, d = Math.sqrt(x * x + y * y + z * z) || 1; nor[k * 3] = x / d; nor[k * 3 + 1] = y / d; nor[k * 3 + 2] = z / d;
  }
}
// chest: the socket on the chest; skin: the drawn body, with everything that is worn on it; size: of the wearer, 1 is a grown-up.
function makeCloth(color, chest, root, base, bones, skin, key, size) {
  const { nx, ny, pin } = CLOTH, cut = capeCut(root, base, bones, chest, skin, key, size), X = nx * 2 - 1, near = (i, j) => Math.max(clamp((0.96 - Math.abs(i / (X - 1) * 2 - 1)) * 5, 0, 1), clamp((j - 1) / 2, 0, 1)), Y = ny * 2 - 1, net = X * Y, n = net + X * COLLAR.rows, g = new THREE.BufferGeometry(), rest = new Float32Array(n * 3), idx = [];
  const quads = (o, w, h) => { for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) { const a = o + j * w + i; idx.push(a - w - 1, a - w, a - 1, a - w, a, a - 1); } }; quads(0, X, Y); quads(net, X, COLLAR.rows);
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const c = Math.min(nx - 1, i >> 1), a = (j >> 1) * nx + c, b = Math.min(ny - 1, (j + 1) >> 1) * nx + c, e = (ny - 1) * nx + c; rest.set([i / (X - 1) * 2 - 1, (cut.long[a] + cut.long[b]) / 2 / cut.long[e], near(i, j / 2)], (j * X + i) * 3); }
  for (const [k, s] of [['position', 3], ['normal', 3], ['dip', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('rest', new THREE.BufferAttribute(rest, 3)); g.setIndex(idx); g.userData.own = 1; // this net is one wearer's alone: freeView (js/sculpt.js) gives it back with the body
  const m = new THREE.Mesh(g, clothMaterial(color)); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; chest.add(m); m.matrixAutoUpdate = false; m.matrix.copy(cut.B.seat); mesh(cut.clasp, metalMat('#c89a4a', 0.35), 0, 0, 0, m).castShadow = true;
  const c = { m, parent: chest, cut, X, Y, pos: new Float32Array(nx * ny * 3), old: new Float32Array(nx * ny * 3), fine: new Float32Array(net * 3), fresh: true, due: 0, wind: new THREE.Vector3(), at: new THREE.Vector3(), dt: 1 / 60, t: Math.random() * 9, bones: skin.skeleton.bones }; c.clasp = m.children[0];
  for (let k = 0; k < COLLAR.rows; k++) for (let i = 0; i < X; i++) { rest.set([k / (COLLAR.rows - 1), i / X * 0.4, near(i, 0) * 1.1], (net + k * X + i) * 3); g.attributes.dip.array[net + k * X + i] = k < 2 ? 0.5 : k > COLLAR.rows - 2 ? 0.6 : 0; }
  drawCloth(c, cut.P, null);
  return c;
}
const HF = new THREE.Vector3(); // which way the hips look
const CL = { hull: new Float32Array(CLOTH.nx * CLOTH.ny), m: new THREE.Matrix4(), i: new THREE.Matrix4(), v: new THREE.Vector3(), o: new THREE.Vector3(), c: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), g: new THREE.Vector3(), up: new THREE.Vector3(), legs: Array.from({ length: 6 }, () => new THREE.Vector3()), arms: Array.from({ length: 6 }, () => new THREE.Vector3()) };
// The cape takes its step when the picture is drawn: only then arms and chest are where they will be seen (after the pose come the hands on the spear, the wheel, the lamp).
function clothDue(model, c, dt) { if (c.due > 0) moveCloth(c, c.due); c.due = dt; c.model = model; if (!c.listed) { c.listed = true; CLOTH.due.push(c); } } // not drawn since the last time? then that step is made first
function settleCloth(scene) {
  const D = CLOTH.due; for (let i = D.length - 1; i >= 0; i--) { const c = D[i]; let o = c.model; while (o.parent) o = o.parent; if (o !== scene && o.isScene) continue; D.splice(i, 1); c.listed = false; const dt = c.due; c.due = 0; if (o === scene) moveCloth(c, dt); }
}
// The capes of others move every second picture from 5 metres on, every third from 14; in between they go with the chest.
function moveCloth(c, dt) {
  const m = c.model, d = c.fresh || typeof R === 'undefined' || !R.camera || m === R.hero || m.parent !== R.scene ? 0 : m.position.distanceTo(R.camera.position); c.late = (c.late || 0) + dt; c.turn = (c.turn || 0) + 1; c.far = d > 5; if (c.far && c.turn % (d > 14 ? 3 : 2)) return;
  dt = Math.min(c.late, 0.06); c.late = 0; stepCloth(m, c, dt);
}
THREE.Scene.prototype.onBeforeRender = function (r, scene) { settleCloth(scene); }; // js/world.js has more to do here, and calls settleCloth too
// One step. Points are kept relative to the feet of the wearer, so a jump across the map does not tear at them: moving is only wind.
function stepCloth(model, c, dt) {
  const u = model.userData, { nx, ny, pin } = CLOTH, R0 = c.cut, N = nx * ny, F0 = nx * pin, A0 = F0 - nx, P = c.pos, Q = c.old; if (!(dt > 0)) return; let o = model; while (o) { if (!o.visible) return; o = o.parent; }
  model.updateWorldMatrix(true, false); c.parent.updateWorldMatrix(true, false); CL.m.multiplyMatrices(c.parent.matrixWorld, c.m.matrix); CL.o.setFromMatrixPosition(model.matrixWorld); const M = CL.m.elements, ox = CL.o.x, oy = CL.o.y, oz = CL.o.z;
  const put = k => { const x = R0.P[k * 3], y = R0.P[k * 3 + 1], z = R0.P[k * 3 + 2]; P[k * 3] = M[0] * x + M[4] * y + M[8] * z + M[12] - ox; P[k * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13] - oy; P[k * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14] - oz; };
  // The upper rows: carried by the bones, and lifted by the arms.
  if (!c.arms) c.arms = ['armL', 'foreArmL', 'handL', 'armR', 'foreArmR', 'handR'].map(n => u.bones[u.base.ids.indexOf(n)]); c.arms.forEach((b, i) => { b.updateWorldMatrix(true, false); CL.arms[i].setFromMatrixPosition(b.matrixWorld).sub(CL.o); }); const AR = CL.arms, s = u.scale || 1, pr = R0.pins.r;
  const lift = k => { const r = pr[k]; if (r < 0.02) return; const h = k % nx > nx / 2 ? 0 : 3, a = AR[h], b = AR[h + 1], i = k * 3, ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, w = clamp(((P[i] - a.x) * ux + (P[i + 1] - a.y) * uy + (P[i + 2] - a.z) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), X = P[i] - a.x - ux * w, Y = P[i + 1] - a.y - uy * w, Z = P[i + 2] - a.z - uz * w, d = Math.sqrt(X * X + Y * Y + Z * Z); if (d < r) { const g = r / Math.max(d, 0.02) - 1; P[i] += X * g; P[i + 1] += Y * g; P[i + 2] += Z * g; } };
  const pb = R0.pins.b, pv = R0.pins.v, hold = () => { for (let k = 0; k < F0; k++) { let x = 0, y = 0, z = 0; for (let e = k * 4; e < k * 4 + 4; e++) { const o = e * 4, w = pv[o + 3]; if (!w) break; const B = c.bones[pb[e]].matrixWorld.elements, a = pv[o], b = pv[o + 1], d = pv[o + 2]; x += B[0] * a + B[4] * b + B[8] * d + B[12] * w; y += B[1] * a + B[5] * b + B[9] * d + B[13] * w; z += B[2] * a + B[6] * b + B[10] * d + B[14] * w; } P[k * 3] = x - ox; P[k * 3 + 1] = y - oy; P[k * 3 + 2] = z - oz; } for (let k = nx; k < F0; k++) lift(k); };
  const vx = (ox - c.at.x) / dt, vy = (oy - c.at.y) / dt, vz = (oz - c.at.z) / dt, sp = Math.hypot(vx, vy, vz), k0 = sp > 40 ? 0 : Math.min(1, 8.5 / Math.max(sp, 0.01)); c.at.copy(CL.o);
  if (c.fresh || !(P[N * 3 - 1] < 9)) { for (let k = F0; k < N; k++) put(k); hold(); Q.set(P); c.fresh = false; c.wind.set(0, 0, 0); }
  c.wind.lerp(CL.v.set(-vx * k0, -vy * k0 * 0.6, -vz * k0), Math.min(1, dt * 9)); c.t += dt;
  const steps = dt > (c.far ? 0.045 : 0.024) ? 2 : 1, h = Math.min(dt, 0.05) / steps, W = c.wind, wsp = Math.hypot(W.x, W.z), air = 0.45, wet = u.afloat ? 2 : u.anim && u.anim.base && /^Swim/.test(u.anim.base.name) ? 1 : 0, fall = wet ? -9 : 0, weight = [9.8, 1.5, 0][wet], gx = Math.sin(c.t * 0.7) * air, gz = Math.cos(c.t * 0.53 + 1) * air;
  // The body: an oval from the hips to the shoulders, and round knees and heels.
  CL.f.set(M[8], 0, M[10]).normalize(); CL.r.set(CL.f.z, 0, -CL.f.x); CL.c.setFromMatrixPosition(CL.m).sub(CL.o); const sy = CL.c.y, H = u.hipsBone; H.updateWorldMatrix(true, false); const hp = CL.v.setFromMatrixPosition(H.matrixWorld).sub(CL.o), hx = hp.x, hy = hp.y, hz = hp.z;
  if (!c.legs) c.legs = ['upLegL', 'legL', 'footL', 'upLegR', 'legR', 'footR'].map(n => u.bones[u.base.ids.indexOf(n)]); c.legs.forEach((b, i) => { b.updateWorldMatrix(true, false); CL.legs[i].setFromMatrixPosition(b.matrixWorld).sub(CL.o); }); const K = CL.legs, LG = R0.B.legs, bk = R0.B.bk, BC = R0.B.C, bx = CL.f.x, bz = CL.f.z; CL.i.copy(CL.m).invert(); const N1 = CL.i.elements;
  { const l = K[0], r = K[3], d = Math.hypot(l.x - r.x, l.z - r.z) || 1; HF.set(-(l.z - r.z) / d, 0, (l.x - r.x) / d); if (HF.x * bx + HF.z * bz < 0.2) HF.copy(CL.f); }
  // Lying (swimming, rolling, fallen) the trunk is measured along the back and not from the ground up.
  const ax = CL.c.x - hx, ay = CL.c.y - hy, az = CL.c.z - hz, al = Math.sqrt(ax * ax + ay * ay + az * az) || 1, lying = ay / al < 0.6, V = CL.up.set(ax / al, ay / al, az / al), Fw = CL.g; if (lying) { Fw.set(M[8], M[9], M[10]); Fw.addScaledVector(V, -Fw.dot(V)).normalize(); } else Fw.set(bx, 0, bz); const fX = Fw.x, fY = Fw.y, fZ = Fw.z, sX = V.y * fZ - V.z * fY, sY = V.z * fX - V.x * fZ, sZ = V.x * fY - V.y * fX;
  const B0 = R0.B, [T0, T1, T2] = B0.trunk;
  for (let q = 0; q < steps; q++) {
    const kk = h / c.dt * Math.exp(-h * 1.1); c.dt = h; const a2 = h * h;
    for (let k = F0; k < N; k++) {
      const i = k * 3, j = (k / nx) | 0, col = k - j * nx, x = P[i], y = P[i + 1], z = P[i + 2], dx = (x - Q[i]) * kk, dy = (y - Q[i + 1]) * kk, dz = (z - Q[i + 2]) * kk, gust = Math.sin(c.t * 11 - j * 0.85 + col * 0.45) * wsp * 0.9 + Math.sin(c.t * 1.9 - j * 0.5 + col * 0.3) * 0.5, drag = 3.1;
      Q[i] = x; Q[i + 1] = y; Q[i + 2] = z;
      P[i] = x + dx + (fall * M[4] + (W.x + gx - dx / h) * drag + CL.r.x * gust) * a2; P[i + 1] = y + dy + (fall * M[5] + (W.y - dy / h) * drag * 0.5 + (wet ? 0 : wsp * 0.5) - weight) * a2; P[i + 2] = z + dz + (fall * M[6] + (W.z + gz - dz / h) * drag + CL.r.z * gust) * a2;
    }
    if (!q) hold();
    const L = R0.L;
    for (let it = 0; it < 5; it++) for (let e = 0; e < L.length; e += 4) {
      const a = L[e] * 3, b = L[e + 1] * 3, X = P[b] - P[a], Y = P[b + 1] - P[a + 1], Z = P[b + 2] - P[a + 2], d = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-4, f = (d - L[e + 2] * s) / d * L[e + 3], wa = a < F0 * 3 ? 0 : b < F0 * 3 ? 1 : 0.5, wb = b < F0 * 3 ? 0 : 1 - wa;
      P[a] += X * f * wa; P[a + 1] += Y * f * wa; P[a + 2] += Z * f * wa; P[b] -= X * f * wb; P[b + 1] -= Y * f * wb; P[b + 2] -= Z * f * wb;
    }
    for (let k = F0; k < N; k++) {
      const i = k * 3, row = (k / nx) | 0; let x = P[i], y = P[i + 1], z = P[i + 2]; const t = clamp((y - hy) / Math.max(0.1, sy - hy), 0, 1), cx = mix(hx, CL.c.x, t), cz = mix(hz, CL.c.z, t), fx0 = mix(HF.x, bx, t), fz0 = mix(HF.z, bz, t), fl = 1 / Math.sqrt(fx0 * fx0 + fz0 * fz0), fx = fx0 * fl, fz = fz0 * fl;
      if (lying) { const dx = x - hx, dy = y - hy, dz = z - hz, v = dx * V.x + dy * V.y + dz * V.z; if (v > -B0.low * s && v < al + 0.12 * s) { const lx = dx * sX + dy * sY + dz * sZ, lz = dx * fX + dy * fY + dz * fZ, t = clamp(v / al, 0, 1), below = clamp(-v / (0.25 * s), 0, 1), A = (v > 0 ? mix(T1[0], T0[0], t) : mix(T1[0], T2[0], below)) * s, B = (v > 0 ? mix(T1[1], T0[1], t) : mix(T1[1], T2[1], below)) * s; if (Math.abs(lx) < A && lz < 0.45 * s) { const back = -B * Math.sqrt(Math.sqrt(1 - (lx / A) ** 4)); if (lz > back) { const q = back - lz; x += fX * q; y += fY * q; z += fZ * q; } } } }
      else if (y > hy - B0.low * s) { const lx = (x - cx) * fz - (z - cz) * fx, lz = (x - cx) * fx + (z - cz) * fz, below = clamp((hy - y) / (0.25 * s), 0, 1), A = (y > hy ? mix(T1[0], T0[0], t) : mix(T1[0], T2[0], below)) * s, B = (y > hy ? mix(T1[1], T0[1], t) : mix(T1[1], T2[1], below)) * s, ea = lx * lx / (A * A), eb = lz * lz / (B * B), d = Math.sqrt(Math.sqrt(ea * ea + eb * eb)); if (d < 1) { const back = lz > 0 && Math.abs(lx) < A * 0.8 ? -1 : 1, g = 1 / Math.max(d, 0.08), nx2 = lx * g, nz2 = lz * g * back; x = cx + fz * nx2 + fx * nz2; z = cz - fx * nx2 + fz * nz2; } }
      if (row < pin + 3) { // the shoulder blades, as they were measured
        const X = x + ox, Y = y + oy, Z = z + oz, a = N1[0] * X + N1[4] * Y + N1[8] * Z + N1[12] - BC.x, b = N1[1] * X + N1[5] * Y + N1[9] * Z + N1[13] - BC.y, d = N1[2] * X + N1[6] * Y + N1[10] * Z + N1[14] - BC.z, l = Math.sqrt(a * a + b * b + d * d);
        if (l < 0.4 && l > 0.02 && d < 0.05 && b > l * -0.36) { const r = farOut(bk, a, b, d) + 0.012; if (l < r) { const g = r / l - 1; x += (M[0] * a + M[4] * b + M[8] * d) * g; y += (M[1] * a + M[5] * b + M[9] * d) * g; z += (M[2] * a + M[6] * b + M[10] * d) * g; } }
      }
      if (c.strap && y > hy) { const lz = (x - CL.c.x) * bx + (z - CL.c.z) * bz + 0.235 * s; if (lz < 0) { x -= bx * lz; z -= bz * lz; } } // under the weapon on the back it lies flat
      // Arms and legs: whatever hangs behind them stays behind them.
      const left = k % nx > nx / 2 ? 0 : 3, limb = row < pin + 6 ? AR : null;
      for (let e = 0; e < 4; e++) {
        const J1 = e < 2 ? limb : K; if (!J1 || e > 1 && row < pin + 2) continue; const h = left + (e & 1), a = J1[h], b = J1[h + 1], ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, w = clamp(((x - a.x) * ux + (y - a.y) * uy + (z - a.z) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), Y = y - a.y - uy * w, r = s * (e === 0 ? mix(B0.cap, B0.arm, Math.min(1, w * 1.8)) + Math.max(0, w - 0.7) * 0.04 : e === 1 ? B0.arm + 0.012 - 0.03 * w : e === 2 ? LG[0] : mix(LG[0], LG[1], w)); let X = x - a.x - ux * w, Z = z - a.z - uz * w;
        if (e < 2 && w > 0 && w < 1) { const o = (X * CL.r.x + Z * CL.r.z) * (left ? -1 : 1) - r; if (o > 0 && o < r) { const q = o * (left ? -0.6 : 0.6); X -= CL.r.x * q; Z -= CL.r.z * q; x -= CL.r.x * q; z -= CL.r.z * q; } } // an edge does not come round the elbow
        const d = Math.sqrt(X * X + Y * Y + Z * Z), ahead = X * fX + Y * fY + Z * fZ;
        if (e < 2 && d < r && Math.max(uy * uy, (ux * fX + uy * fY + uz * fZ) ** 2) < 0.3 * (ux * ux + uy * uy + uz * uz) || d >= r && ahead > 0 && ahead < 0.35 && e < 2 && row > pin && d * d - ahead * ahead < 0.5 * r * r) { const q = ahead + Math.sqrt(r * r - d * d + ahead * ahead); x -= fX * q; y -= fY * q; z -= fZ * q; } // an arm held out to the side, or a fast elbow that has gone past it: the cloth hangs behind the arm
        else if (d < r) { const turn = ahead > 0 ? 2 * ahead : 0, g = r / Math.max(d, 0.01); x = a.x + ux * w + (X - fX * turn) * g; y = a.y + uy * w + (Y - fY * turn) * g; z = a.z + uz * w + (Z - fZ * turn) * g; }
      }
      if (y < 0.03 && !wet) y = 0.03;
      const p = (A0 + k % nx) * 3, X = x - P[p], Y = y - P[p + 1], Z = z - P[p + 2], d = Math.sqrt(X * X + Y * Y + Z * Z), far = R0.down[k] * s * (row < pin + 5 ? 1.12 : 1.04); if (d > far) { const g = far / d; x = P[p] + X * g; y = P[p + 1] + Y * g; z = P[p + 2] + Z * g; } // it never stretches
      P[i] = x; P[i + 1] = y; P[i + 2] = z;
    }
  }
  drawCloth(c, P, CL.i.elements);
}
// From the coarse net to the fine one that is drawn: smooth curves between the points, then normals and the depth of the folds.
function drawCloth(c, P, I) {
  const { nx, ny } = CLOTH, { X, Y } = c, F = c.fine, g = c.m.geometry, pos = g.attributes.position.array, nor = g.attributes.normal.array, dip = g.attributes.dip.array, ox = CL.o.x, oy = CL.o.y, oz = CL.o.z;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = (j * nx + i) * 3, b = (j * 2 * X + i * 2) * 3; if (I) { const x = P[a] + ox, y = P[a + 1] + oy, z = P[a + 2] + oz; F[b] = I[0] * x + I[4] * y + I[8] * z + I[12]; F[b + 1] = I[1] * x + I[5] * y + I[9] * z + I[13]; F[b + 2] = I[2] * x + I[6] * y + I[10] * z + I[14]; } else { F[b] = P[a]; F[b + 1] = P[a + 1]; F[b + 2] = P[a + 2]; } }
  // Heavy cloth hangs over an arm like a sheet over a chair: it goes straight from one thing that holds it out to the next, down every column and, half as much, across (z: forward).
  if (I) {
    CL.side = Math.sign(F[(2 * X + X - 1) * 3] - F[2 * X * 3]) || 1; const top = CLOTH.pin - 1, low = ny - 2, H = CL.hull, at = (j, i) => (j * 2 * X + i * 2) * 3;
    for (let i = 0; i < nx; i++) {
      for (let j = top + 1; j < low; j++) { const k = at(j, i), y = F[k + 1]; let z = F[k + 2]; for (let a = Math.max(top, j - 5); a < j; a++) for (let e = j + 1; e <= Math.min(low, j + 5); e++) { const p = at(a, i), q = at(e, i), d = F[p + 1] - F[q + 1]; if (d < 0.05) continue; const t = (F[p + 1] - y) / d; if (t > 0 && t < 1) z = Math.min(z, F[p + 2] + (F[q + 2] - F[p + 2]) * t); } H[j * nx + i] = Math.max(-0.12, z - F[k + 2]) * 0.9; }
      for (let j = top + 1; j < low; j++) F[at(j, i) + 2] += H[j * nx + i];
    }
    for (let j = top + 1; j < top + 7; j++) {
      for (let i = 1; i < nx - 1; i++) { const k = at(j, i), x = F[k]; let z = F[k + 2]; for (let a = Math.max(0, i - 5); a < i; a++) for (let e = i + 1; e <= Math.min(nx - 1, i + 5); e++) { const p = at(j, a), q = at(j, e), d = F[q] - F[p]; if (d < 0.03) continue; const t = (x - F[p]) / d; if (t > 0 && t < 1) z = Math.min(z, F[p + 2] + (F[q + 2] - F[p + 2]) * t); } H[i] = Math.max(-0.05, z - F[k + 2]) * 0.55; }
      for (let i = 1; i < nx - 1; i++) F[at(j, i) + 2] += H[i];
    }
    for (let j = top + 1; j < top + 7; j++) for (let i = 0; i < nx; i++) { const k = at(j, i) + 2, u = X * 6, d = F[k] - (F[k - u] + F[k + u]) / 2; if (d < 0) F[k] -= Math.max(d * 0.5, -0.012); }
  }
  for (let j = 0; j < Y; j += 2) for (let i = 1; i < X; i += 2) { const k = j * X + i, l = k - 1, r = k + 1, l2 = i > 2 ? k - 3 : l, r2 = i < X - 2 ? k + 3 : r; for (let e = 0; e < 3; e++) F[k * 3 + e] = (F[l * 3 + e] + F[r * 3 + e]) * 0.5625 - (F[l2 * 3 + e] + F[r2 * 3 + e]) * 0.0625; }
  for (let j = 1; j < Y; j += 2) for (let i = 0; i < X; i++) { const k = j * X + i, l = k - X, r = k + X, l2 = j > 2 ? k - 3 * X : l, r2 = j < Y - 2 ? k + 3 * X : r; for (let e = 0; e < 3; e++) F[k * 3 + e] = (F[l * 3 + e] + F[r * 3 + e]) * 0.5625 - (F[l2 * 3 + e] + F[r2 * 3 + e]) * 0.0625; }
  if (I) for (const e of [1, 4]) { // an elbow swings back between two points of the net: the fine cloth goes round it
    const a = CL.arms[e], b = CL.arms[e - 1], h = CL.arms[e + 1], bx = a.x - (b.x + h.x) / 2, by = a.y - (b.y + h.y) / 2, bz = a.z - (b.z + h.z) / 2, k = 0.045 / Math.max(0.08, Math.sqrt(bx * bx + by * by + bz * bz)), x = a.x + bx * k + ox, y = a.y + by * k + oy, z = a.z + bz * k + oz, ex = I[0] * x + I[4] * y + I[8] * z + I[12], ey = I[1] * x + I[5] * y + I[9] * z + I[13], ez = I[2] * x + I[6] * y + I[10] * z + I[14], R = c.cut.B.arm + 0.012, i0 = e === 1 ? X >> 1 : 0, i1 = e === 1 ? X : X + 1 >> 1;
    for (let j = CLOTH.pin * 2 - 1; j < CLOTH.pin * 2 + 13; j++) for (let i = i0; i < i1; i++) { const q = (j * X + i) * 3, dx = F[q] - ex, dy = F[q + 1] - ey, d = R * R - dx * dx - dy * dy; if (d > 0) { const back = ez - Math.sqrt(d); if (F[q + 2] > back && F[q + 2] < ez + 0.4) F[q + 2] = back; } }
  }
  if (I) for (const s of [1, -1]) for (let j = CLOTH.pin * 2 - 1; j < CLOTH.pin * 2 + 17; j++) for (let n = 6; n >= 0; n--) { // nor does an edge turn over at the elbow
    const q = (j * X + (s > 0 ? X - 1 - n : n)) * 3, p = q - s * 3, d = (F[p] - F[q]) * s * CL.side; if (d > 0) F[q] = F[p]; if (d > -0.004) F[q + 2] = Math.max(F[q + 2], F[p + 2]);
  }
  pos.set(F); gridNormals(F, nor, 0, X, Y);
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const k = j * X + i, q = k * 3, l = (i > 2 ? k - 3 : k - i) * 3, r = (i < X - 3 ? k + 3 : k - i + X - 1) * 3; dip[k] = (((F[l] + F[r]) / 2 - F[q]) * nor[q] + ((F[l + 1] + F[r + 1]) / 2 - F[q + 1]) * nor[q + 1] + ((F[l + 2] + F[r + 2]) / 2 - F[q + 2]) * nor[q + 2]) * 22; }
  drawCollar(F, X, c.cut.B, pos, nor, X * Y);
  { // the clasps go with the two ends of the neckline
    const E = c.cut.ends, o = (X - 1) * 3, k = c.clasp; k.position.set((F[0] + F[o] - E[0] - E[3]) / 2, (F[1] + F[o + 1] - E[1] - E[4]) / 2, (F[2] + F[o + 2] - E[2] - E[5]) / 2);
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.dip.needsUpdate = true;
}
