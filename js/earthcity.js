// EARTH, the drawing: outlines of blocks out of the plan (js/earthplan.js), about two thousand houses along them, the ground, the walls of the cracks, the water.
// Everything is made from numbers when you arrive; a block is one line in a list. All walls and roofs of a square of 160 m are one mesh with one material; what is near gets more (js/earthnear.js).

const EC = { CH: 160, blocks: null, houses: null, root: null, u: null };
// How the seven pieces build: floor height, floors, front width, bay width, depth, roof [kind, slope, overhang], colours of plaster and of roofs
const EARTH_STYLE = [
  { fh: 3.15, fl: [3, 5], w: [7, 13], bay: 2.5, dep: 11, roof: ['gable', 0.62, 0.45], tint: ['#8d857a', '#7c7a78', '#96897a', '#6f7072', '#857668', '#9a9184'], tile: ['#3d4046', '#6b4032', '#474a50', '#74463a'] },
  { fh: 2.9, fl: [2, 3], w: [5, 6.4], bay: 2.4, dep: 9, roof: ['gable', 0.7, 0.2], tint: ['#6e4a3c', '#7a5342', '#5f4237', '#74503f'], tile: ['#34363b', '#3c3e44'] },
  { fh: 3.6, fl: [5, 11], w: [12, 22], bay: 3.0, dep: 16, roof: ['flat', 0, 0.3], tint: ['#6c5448', '#7b6f62', '#8a7f70', '#5d4a42', '#776a5c'], tile: ['#33363a'] },
  { fh: 3.2, fl: [2, 3], w: [7, 9], bay: 2.8, dep: 11, roof: ['gable', 0.55, 0.5], tint: ['#8b8e92', '#7d8a94', '#96897c', '#8a949a', '#a09a8c', '#7a8078'], tile: ['#3c3f45', '#4b4440'] },
  { fh: 3.5, fl: [3, 4], w: [7, 12], bay: 2.6, dep: 11, roof: ['gable', 0.4, 0.35], tint: ['#8a5f4e', '#9a7b60', '#7d6a5e', '#a08a72', '#8f6a58'], tile: ['#6a4a3c', '#5f463b'] },
  { fh: 2.7, fl: [1, 2], w: [5, 8], bay: 1.8, dep: 8, roof: ['gable', 0.5, 0.9], tint: ['#3f342c', '#4a3c31', '#372f2a', '#51443a'], tile: ['#33363c', '#3a3d42'] },
  { fh: 3.3, fl: [3, 6], w: [9, 16], bay: 2.8, dep: 13, roof: ['flat', 0, 0.35], tint: ['#a39a8a', '#9a9488', '#8f938f', '#aa9c86', '#938a80'], tile: ['#44474b'] },
];

// ---------- Outlines ----------

// Every line where the field f crosses nought, as closed loops with the positive side on the left.
function earthLoops(f, N) {
  const next = new Int32Array(N * N * 2).fill(-1), T = (i, j) => 2 * (j * N + i), L = (i, j) => 2 * (j * N + i) + 1;
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const k = j * N + i, c = (f[k] > 0 ? 1 : 0) | (f[k + 1] > 0 ? 2 : 0) | (f[k + N + 1] > 0 ? 4 : 0) | (f[k + N] > 0 ? 8 : 0); if (!c || c === 15) continue;
    const t = T(i, j), b = T(i, j + 1), l = L(i, j), r = L(i + 1, j), go = (a, e) => { next[a] = e; };
    switch (c) { case 1: go(l, t); break; case 2: go(t, r); break; case 4: go(r, b); break; case 8: go(b, l); break; case 3: go(l, r); break; case 6: go(t, b); break; case 12: go(r, l); break; case 9: go(b, t); break; case 7: go(l, b); break; case 14: go(t, l); break; case 13: go(r, t); break; case 11: go(b, r); break; case 5: go(l, t); go(r, b); break; case 10: go(t, r); go(b, l); break; }
  }
  const pt = e => { const k = e >> 1, i = k % N, j = (k / N) | 0, v = f[k]; if (e & 1) { const w = f[k + N]; return [i, j + v / (v - w)]; } const w = f[k + 1]; return [i + v / (v - w), j]; };
  const out = []; for (let s = 0; s < next.length; s++) if (next[s] >= 0) { const p = []; let e = s, n = 0; while (e >= 0 && next[e] >= 0 && n++ < 60000) { p.push(pt(e)); const q = next[e]; next[e] = -1; e = q; } if (p.length > 5) out.push(p); }
  return out;
}
// Fewer points: nothing moves more than tol; a cut corner becomes a corner again.
function earthSimple(P, tol, corner) {
  const n = P.length, keep = new Uint8Array(n); let a = 0, far = 0; for (let i = 1; i < n; i++) { const d = Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]); if (d > far) { far = d; a = i; } } keep[0] = keep[a] = 1;
  const st = [[0, a], [a, n]]; while (st.length) { const [i, j] = st.pop(), p = P[i], q = P[j % n]; let m = 0, k = -1; for (let t = i + 1; t < j; t++) { const d = segDist(P[t][0], P[t][1], p[0], p[1], q[0], q[1]); if (d > m) { m = d; k = t; } } if (m > tol) { keep[k] = 1; st.push([i, k], [k, j]); } }
  let Q = P.filter((_, i) => keep[i]);
  if (corner) for (let pass = 0; pass < 2; pass++) for (let i = 0; i < Q.length && Q.length > 4; i++) {
    const m = Q.length, a0 = Q[(i + m - 1) % m], b = Q[i], c = Q[(i + 1) % m], d = Q[(i + 2) % m], l = Math.hypot(c[0] - b[0], c[1] - b[1]); if (l > corner) continue;
    const u = [b[0] - a0[0], b[1] - a0[1]], v = [d[0] - c[0], d[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), cr = u[0] * v[1] - u[1] * v[0]; if (lu < 1.5 || lv < 1.5) continue;
    if (Math.abs(cr) < 0.3 * lu * lv) { Q[i] = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]; Q.splice((i + 1) % m, 1); continue; }
    const t = ((c[0] - b[0]) * v[1] - (c[1] - b[1]) * v[0]) / cr, x = b[0] + u[0] * t, z = b[1] + u[1] * t; if (t < 0 || Math.hypot(x - b[0], z - b[1]) > corner * 1.6) continue; Q[i] = [x, z]; Q.splice((i + 1) % m, 1);
  }
  return Q;
}
const earthArea = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return -s / 2; }; // > 0: an outline, < 0: a yard inside

// ---------- Blocks and houses ----------

function earthBlocks() {
  if (EC.blocks) return EC.blocks;
  const P = earthPlan(), N = P.N, b = new Float32Array(N * N), calm = new Float32Array(N * N).fill(9); // the fronts along a crack are straight: they stand behind the furthest bite of its edge
  for (const s of EARTH_SEAMS) earthLine(calm, N, 1, s[0] + 0.72 * Math.min(4, 0.6 + s[0] * 0.55), s, 1, 9, 0); for (let k = 0; k < b.length; k++) b[k] = Math.min(P.road[k], calm[k], P.hole[k] - 0.02, P.solid[k] - 0.5, P.over[k] - 0.4);
  EC.b = b; EC.blocks = []; EC.houses = []; EARTH.tops = new Float32Array(N * N);
  for (const L of earthLoops(b, N)) {
    const pts = earthSimple(L, 0.14, 1.9), area = earthArea(pts); if (pts.length < 3 || Math.abs(area) < 26) continue;
    let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= pts.length; cz /= pts.length;
    const id = EC.blocks.length, piece = earthPiece(pts[0][0], pts[0][1]), B = { id, pts, area, x: cx, z: cz, piece }; EC.blocks.push(B); earthHouses(B, seededRandom(id * 31 + 7));
  }
  return EC.blocks;
}
// How far one can go in from the edge before one comes nearer to another edge.
function earthInset(x, z, nx, nz, k, depth) { let t = 1; for (; t < depth; t += 1) if (earthAt(EC.b, x + nx * t * k, z + nz * t * k) < t * 0.86 - 0.4) return Math.max(0.6, t - 1); return depth; }
function earthHouses(B, rnd) {
  const P = B.pts, n = P.length, S = EARTH_STYLE[B.piece], pick = a => a[Math.floor(rnd() * a.length)], len = [0]; let tot = 0; for (let i = 0; i < n; i++) { const q = P[(i + 1) % n]; tot += Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); len.push(tot); }
  if (tot < 14) return;
  const dir = i => { const a = P[(i + n) % n], q = P[(i + 1 + n) % n], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[0] - a[0]) / l, (q[1] - a[1]) / l]; };
  const corners = []; for (let i = 0; i < n; i++) { const a = dir(i - 1), b = dir(i), c = a[0] * b[0] + a[1] * b[1]; if (c < 0.82) corners.push(len[i]); }
  const near = s => corners.find(c => Math.abs(((s - c + tot * 1.5) % tot) - tot / 2) < 4.2);
  const cuts = []; let s = (corners[0] || 0) + 5.5, end = s + tot; while (s < end - 0.01) { cuts.push(s); let w = S.w[0] + rnd() * (S.w[1] - S.w[0]), t = s + w; const c = near(t); if (c !== undefined) { let k = c; while (k < s) k += tot; t = Math.max(k + 4.6, s + S.w[0] * 0.8); } if (end - t < S.w[0] * 0.75) t = end; s = Math.min(t, end); }
  const at = s => { s = ((s % tot) + tot) % tot; let i = 0; while (i < n - 1 && len[i + 1] <= s) i++; const d = dir(i), t = s - len[i]; return { x: P[i][0] + d[0] * t, z: P[i][1] + d[1] * t, i }; };
  const list = [];
  for (let c = 0; c < cuts.length; c++) {
    const s0 = cuts[c], s1 = c + 1 < cuts.length ? cuts[c + 1] : cuts[0] + tot, V = [], a = at(s0), b = at(s1 - 0.001);
    const ins = (x, z, d0, d1) => { let nx = d0[1] + d1[1], nz = -d0[0] - d1[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const k = Math.min(1.7, 1 / Math.max(0.5, nx * d1[1] - nz * d1[0])); return { x, z, nx: nx * k, nz: nz * k, t: earthInset(x, z, nx, nz, k, S.dep) }; };
    const da = dir(a.i), db = dir(b.i); V.push(ins(a.x, a.z, da, da)); let i = a.i, g = 0; for (let q = len[a.i + 1] - (((s0 % tot) + tot) % tot); q < s1 - s0 - 0.3 && g++ < 60; ) { i = (i + 1) % n; if (q > 0.3) V.push(ins(P[i][0], P[i][1], dir(i - 1), dir(i))); const e = P[(i + 1) % n]; q += Math.hypot(e[0] - P[i][0], e[1] - P[i][1]); } V.push(ins(b.x, b.z, db, db));
    let lo = 99, hi = -99; for (const v of V) { v.y = earthY(v.x, v.z); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    const w = s1 - s0, m = V[V.length >> 1], ox = (V[0].x + V[V.length - 1].x) / 2, oz = (V[0].z + V[V.length - 1].z) / 2, dd = dir(at((s0 + s1) / 2).i);
    const px = m.x + dd[1] * -2.5, pz = m.z + dd[0] * 2.5, front = earthAt(earthPlan().road, at((s0 + s1) / 2).x - dd[1] * 2, at((s0 + s1) / 2).z + dd[0] * 2) < 0.3 ? 'street' : earthAt(earthPlan().hole, at((s0 + s1) / 2).x - dd[1] * 2, at((s0 + s1) / 2).z + dd[0] * 2) < 0.3 ? 'cut' : 'back';
    const rh = 0.55 + 0.9 * earthRnd(B.id, c), fl = Math.round(S.fl[0] + (S.fl[1] - S.fl[0]) * clamp(rnd() * 0.7 + 0.3 * earthRnd(B.id, 3), 0, 1)), fh = S.fh * (0.95 + rnd() * 0.1), g0 = fh * (B.piece === 5 ? 1 : 1.18), y0 = Math.min(hi, lo + 2.2) + 0.12;
    list.push({ B, V, w, y0, lo: lo - 0.6, fh, g0, fl, eave: y0 + g0 + fh * (fl - 1) + 0.5, S, seed: Math.floor(rnd() * 255), tint: pick(S.tint), tile: pick(S.tile), front, x: ox, z: oz, shop: rnd() < (B.piece === 1 || B.piece === 3 ? 0.12 : 0.5), rnd: rh });
  }
  // the ridge: half the depth, or the middle of a thin block
  for (const h of list) { h.dep = Math.min(...h.V.map(v => v.t)); const full = h.dep >= S.dep - 0.5; h.rid = full ? S.dep / 2 : h.dep; h.full = full; h.top = h.eave + (S.roof[0] === 'flat' ? 0.7 : h.rid * S.roof[1]); h.slot = EC.houses.length; EC.houses.push(h); }
  list.forEach((h, i) => { h.prev = list[(i + list.length - 1) % list.length]; h.next = list[(i + 1) % list.length]; });
  const N = EARTH.S + 1, T = EARTH.tops; for (const h of list) for (let i = 0; i + 1 < h.V.length; i++) { const a = h.V[i], b = h.V[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), m = Math.ceil(l * 1.6) || 1, dm = h.full ? S.dep : h.rid; for (let u = 0; u <= m; u++) for (let t = 0; t <= dm; t += 0.6) { const f = u / m, x = mix(a.x + a.nx * t, b.x + b.nx * t, f), z = mix(a.z + a.nz * t, b.z + b.nz * t, f), k = Math.round(z) * N + Math.round(x); if (T[k] < h.eave) T[k] = h.eave; } }
}

// ---------- Meshes ----------

// A builder for one square of the city: position, normal, uv (bays, floors), colour + kind, more.
function earthPen() { return { p: [], n: [], u: [], c: [], k: [], i: [], v: 0 }; }
const EPV = [0, 0, 0];
function earthQuad(M, a, b, c, d, ua, ub, uc, ud, col, k) { // seen from outside: left low, right low, right high, left high
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]; let vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; if (vx * vx + vy * vy + vz * vz < 1e-6) { vx = c[0] - a[0]; vy = c[1] - a[1]; vz = c[2] - a[2]; }
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  for (const [q, w] of [[a, ua], [b, ub], [c, uc], [d, ud]]) { M.p.push(q[0], q[1], q[2]); M.n.push(nx * 127, ny * 127, nz * 127); M.u.push(w[0], w[1]); M.c.push(col[0], col[1], col[2], 255); M.k.push(k[0], k[1], k[2], k[3]); }
  M.i.push(M.v, M.v + 1, M.v + 2, M.v, M.v + 2, M.v + 3); M.v += 4;
}
const earthRGB = {}; const earthCol = h => earthRGB[h] || (earthRGB[h] = (c => [c >> 16, c >> 8 & 255, c & 255])(parseInt(h.slice(1), 16)));
// kinds of surface: 0 wall with windows, 1 ground floor, 2 roof, 3 bare wall, 4 back wall, 5 cut open (towards a crack)
function earthHouseMesh(M, h) {
  const V = h.V, S = h.S, [kind, slope, over] = S.roof, old = h.B.piece === 0 && h.seed * 0.618 % 1 < (Math.hypot(h.x - 385, h.z - 520) < 135 ? 0.62 : Math.hypot(h.x - 600, h.z - 575) < 80 ? 0.4 : 0.05), wall = old ? [[122, 110, 92], [136, 126, 110], [112, 96, 82], [104, 92, 80]][h.seed & 3] : earthCol(h.tint), tile = old && h.seed & 4 ? [104, 58, 42] : earthCol(h.tile), R = [h.seed, h.B.id & 255, h.B.id >> 8 | h.B.piece << 4 | (old ? 4 : 0)], y1 = h.y0 + h.g0, e = h.eave, rid = h.rid, flat = kind === 'flat', bays = Math.max(1, Math.round(h.w / S.bay)), per = bays / h.w; let s = 0;
  const cut = h.front === 'cut' && h.B.piece !== 4;
  for (let i = 0; i + 1 < V.length; i++) {
    const a = V[i], b = V[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), u0 = s * per, u1 = (s + l) * per; s += l; const lowv = (h.lo - h.y0) / h.g0;
    earthQuad(M, [a.x, h.lo, a.z], [b.x, h.lo, b.z], [b.x, y1, b.z], [a.x, y1, a.z], [u0, lowv], [u1, lowv], [u1, 1], [u0, 1], wall, [cut ? 5 : h.front === 'back' ? 4 : h.shop ? 1 : 0, ...R]);
    earthQuad(M, [a.x, y1, a.z], [b.x, y1, b.z], [b.x, e, b.z], [a.x, e, a.z], [u0, 1], [u1, 1], [u1, h.fl + 0.5 / h.fh], [u0, h.fl + 0.5 / h.fh], wall, [cut ? 5 : 0, ...R]);
    const I = (v, t, y) => [v.x + v.nx * t, y, v.z + v.nz * t], ra = Math.min(rid, a.t), rb = Math.min(rid, b.t), ow = over;
    if (flat) {
      const p = e + 0.75; earthQuad(M, I(a, 0, e), I(b, 0, e), I(b, 0, p), I(a, 0, p), [u0, 0], [u1, 0], [u1, 0.2], [u0, 0.2], wall, [3, ...R]); // the parapet
      earthQuad(M, I(b, 0.3, p), I(a, 0.3, p), I(a, 0.3, e), I(b, 0.3, e), [0, 0], [1, 0], [1, 0.2], [0, 0.2], wall, [3, ...R]); earthQuad(M, I(a, 0, p), I(b, 0, p), I(b, 0.3, p), I(a, 0.3, p), [0, 0], [1, 0], [1, 0.2], [0, 0.2], wall, [3, ...R]);
      const da = Math.min(S.dep, a.t), db = Math.min(S.dep, b.t); earthQuad(M, I(a, 0.3, e), I(b, 0.3, e), I(b, db, e), I(a, da, e), [0, 0], [l, 0], [l, db], [0, da], tile, [2, ...R]);
    } else {
      const ya = e + ra * slope, yb = e + rb * slope, yo = e - ow * slope; earthQuad(M, I(a, -ow, yo), I(b, -ow, yo), I(b, rb, yb), I(a, ra, ya), [0, 0], [l, 0], [l, (rb + ow) * 1.18], [0, (ra + ow) * 1.18], tile, [2, ...R]);
      earthQuad(M, I(b, -ow, yo - 0.12), I(a, -ow, yo - 0.12), I(a, 0, yo - 0.12), I(b, 0, yo - 0.12), [0, 0], [1, 0], [1, 0.2], [0, 0.2], wall, [3, ...R]); earthQuad(M, I(a, -ow, yo - 0.12), I(b, -ow, yo - 0.12), I(b, -ow, yo), I(a, -ow, yo), [0, 0], [1, 0], [1, 0.1], [0, 0.1], tile, [3, ...R]); // under the eave
      if (h.full) earthQuad(M, I(b, S.dep, e), I(a, S.dep, e), I(a, ra, ya), I(b, rb, yb), [0, 0], [l, 0], [l, rid * 1.18], [0, rid * 1.18], tile, [2, ...R]);
    }
    if (h.full || flat) { const da = flat ? Math.min(S.dep, a.t) : S.dep, db = flat ? Math.min(S.dep, b.t) : S.dep; if (h.full) earthQuad(M, I(b, db, h.lo), I(a, da, h.lo), I(a, da, e), I(b, db, e), [u1, 0], [u0, 0], [u0, (e - h.lo) / h.fh], [u1, (e - h.lo) / h.fh], wall, [4, ...R]); }
  }
  // gables, where a neighbour is lower
  for (const [v, q, side] of [[V[0], h.prev, 0], [V[V.length - 1], h.next, 1]]) {
    if (q.eave > h.eave + 0.2 && q.top > h.top + 0.2) continue; const low = Math.max(h.lo, Math.min(q.eave, h.eave) - 0.6), r = Math.min(rid, v.t), dep = h.full ? S.dep : r, ry = flat ? e + 0.75 : e + r * slope, F = [v.x, low, v.z], FE = [v.x, flat ? ry : e, v.z], RR = [v.x + v.nx * r, ry, v.z + v.nz * r], BE = [v.x + v.nx * dep, flat ? ry : e, v.z + v.nz * dep], BB = [v.x + v.nx * dep, low, v.z + v.nz * dep], w = q => [Math.hypot(q[0] - v.x, q[2] - v.z) / 3, (q[1] - low) / 3];
    if (side) { earthQuad(M, F, BB, BE, FE, w(F), w(BB), w(BE), w(FE), wall, [3, ...R]); if (!flat && h.full) earthQuad(M, FE, BE, RR, RR, w(FE), w(BE), w(RR), w(RR), wall, [3, ...R]); else if (!flat) earthQuad(M, FE, BE, RR, RR, w(FE), w(BE), w(RR), w(RR), wall, [3, ...R]); }
    else { earthQuad(M, BB, F, FE, BE, w(BB), w(F), w(FE), w(BE), wall, [3, ...R]); if (!flat) earthQuad(M, BE, FE, RR, RR, w(BE), w(FE), w(RR), w(RR), wall, [3, ...R]); }
  }
  // a chimney on the gable
  if (!flat && h.B.piece !== 5 && h.rnd > 0.75) { const v = V[0], q = V[1], l = Math.hypot(q.x - v.x, q.z - v.z) || 1, dx = (q.x - v.x) / l, dz = (q.z - v.z) / l, r = Math.min(rid, v.t) * 0.92, cx = v.x + v.nx * r + dx * 0.5, cz = v.z + v.nz * r + dz * 0.5, t = h.top + 1.1 + h.rnd * 0.5; earthPost(M, cx, cz, dx, dz, 0.45, 0.85, h.top - 1.4, t, wall, [3, ...R]); }
}
function earthPost(M, x, z, dx, dz, hw, hd, y0, y1, col, k, lid = k) { // an upright box
  const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, w]) => [x + dx * hw * u - dz * hd * w, z + dz * hw * u + dx * hd * w]); const H = (y1 - y0) / 3, uv = [[0, 0], [hw, 0], [hw, H], [0, H]];
  for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; earthQuad(M, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], ...uv, col, k); }
  earthQuad(M, [c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], ...uv, col, lid);
}
function earthGeo(M, keep) {
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(M.n), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(M.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(M.c), 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(M.k), 4)); g.setIndex(M.v > 65535 ? new THREE.BufferAttribute(new Uint32Array(M.i), 1) : new THREE.BufferAttribute(new Uint16Array(M.i), 1)); g.computeBoundingSphere(); return g;
}

// ---------- What the shaders read (the materials are in js/earthlook.js) ----------

function earthFieldPicture() { // street edge, hole, water, and what the ground is made of
  if (EC.field) return EC.field; const P = earthPlan(), N = P.N, a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { const r = P.road[k], h = P.hole[k], q = P.kind[k], w = P.what[k]; a[k * 4] = clamp(r * 16 + 128, 0, 255); a[k * 4 + 1] = clamp(h * 16 + 64, 0, 255); a[k * 4 + 2] = w === 2 ? clamp(h * 16 + 64, 0, 255) : 255; a[k * 4 + 3] = P.over[k] < 0.2 ? 0 : 255; b[k * 4] = q === 1 ? 255 : 0; b[k * 4 + 1] = q === 2 ? 255 : 0; b[k * 4 + 2] = q === 3 ? 255 : 0; b[k * 4 + 3] = q > 3 ? 255 : 0; }
  const T = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  return (EC.field = { a: T(a), b: T(b) });
}

// ---------- Building it ----------

function earthChunks() { const L = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) L.push({ i, j, x: (i + 0.5) * EC.CH, z: (j + 0.5) * EC.CH }); return L; }
function buildEarth(planet) {
  if (!G.prog.unlocked.includes('earth')) G.prog.unlocked.push('earth'); const T = window.EARTH_T = {}, now = () => performance.now(), t0 = now(); earthPlan(); const F = earthFieldPicture(); T.plan = now() - t0 | 0; EC.u = { uMood: { value: null }, uFa: { value: F.a }, uFb: { value: F.b } }; earthLookInit(); const root = EC.root = new THREE.Group(); R.world.add(root); earthBlocks(); T.blocks = now() - t0 | 0;
  const wall = earthWallMat(), ground = earthGroundMat(), pens = earthChunks().map(() => earthPen()); for (const h of EC.houses) earthHouseMesh(pens[clamp(Math.floor(h.z / EC.CH), 0, 5) * 6 + clamp(Math.floor(h.x / EC.CH), 0, 5)], h);
  earthChunks().forEach((c, k) => {
    if (pens[k].v) { const m = new THREE.Mesh(earthGeo(pens[k]), wall); m.userData.chunk = k; m.userData.town = 1; root.add(m); }
    const n = EC.CH / EARTH.HS, ps = [], nr = [], ix = [], x0 = c.i * EC.CH, z0 = c.j * EC.CH; let any = false;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * 4, z = z0 + j * 4; ps.push(x, earthY(x, z), z); const gx = (earthY(x + 4, z) - earthY(x - 4, z)) / 8, gz = (earthY(x, z + 4) - earthY(x, z - 4)) / 8, l = Math.hypot(gx, 1, gz); nr.push(-gx / l, 1 / l, -gz / l); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * 4 + 2, z = z0 + j * 4 + 2; if (Math.hypot(x - 480, z - 480) > EARTH.R + 12 || earthAt(earthPlan().hole, x, z) < -4) continue; any = true; const a = j * (n + 1) + i, b = a + 1, d = a + n + 1; ix.push(a, d, b, b, d, d + 1); }
    if (any) { const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, ground); m.receiveShadow = true; m.userData.terrain = true; m.renderOrder = 1; root.add(m); }
  });
  T.meshes = now() - t0 | 0; earthEdges(root); earthWater(root); earthDecks(root); earthSolids(root); EARTH.jobLamps = {}; earthPlaces(); earthLanes(); EC.u.uMood.value = earthMoodPicture(); earthMoodFill(); if (typeof leafOpen === 'function') leafOpen(!!earthProg().done.e_jump); earthLookBuild(root); R.world.updateMatrixWorld(true); T.all = now() - t0 | 0;
}
// The walls of everything that is a hole: broken masonry that goes down into the dark.
function earthEdges(root) {
  const P = earthPlan(), M = earthPen(), wet = earthPen(), col = [92, 88, 84];
  for (const L of earthLoops(P.hole, P.N)) { const Q = earthSimple(L, 0.1, 0); let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 4)); for (let k = 0; k < n; k++) { const x0 = mix(a[0], b[0], k / n), z0 = mix(a[1], b[1], k / n), x1 = mix(a[0], b[0], (k + 1) / n), z1 = mix(a[1], b[1], (k + 1) / n), w = P.what[Math.round((z0 + z1) / 2) * P.N + Math.round((x0 + x1) / 2)], y0 = earthY(x0, z0), y1 = earthY(x1, z1), dn = w === 2 ? -2 : w === 4 ? 14 : w === 5 ? 8 : 26, A = w === 2 ? -2 : y0 - dn, B = w === 2 ? -2 : y1 - dn, u = s / 3, v = (s + l / n) / 3; earthQuad(w === 2 ? wet : M, [x0, A, z0], [x1, B, z1], [x1, y1, z1], [x0, y0, z0], [u, w === 2 ? 0 : (A - y0) / 3], [v, w === 2 ? 0 : (B - y1) / 3], [v, w === 2 ? (y1 - B) / 3 : 0], [u, w === 2 ? (y0 - A) / 3 : 0], col, w === 2 ? [3, 0, 0, 0] : [10, 0, 0, 0]); s += l / n; } } }
  for (const m of [M, wet]) if (m.v) { const o = new THREE.Mesh(earthGeo(m), earthWallMat()); o.frustumCulled = false; root.add(o); }
}
function earthWater(root) {
  const m = new THREE.MeshStandardMaterial({ color: '#0a1016', roughness: 0.12, metalness: 0 }); m.defines.NO_HILL = '';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, EC.u); s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = 'uniform sampler2D uFa; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (texture2D(uFa, (vWp.xz + 0.5) / 961.0).b > 0.26) discard;'); };
  const g = track(new THREE.PlaneGeometry(960, 560)); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(480, 0, 680); root.add(o);
}
function earthDecks(root) {
  const M = earthPen(), col = [86, 84, 80]; for (const b of EARTH_BRIDGES) { const [w, , kind, x0, z0, x1, z1] = b, l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, n = Math.ceil(l / 2), q = w / 2; if (kind === 'step' || kind === 'gate') continue;
    for (let i = 0; i < n; i++) { const a = i / n * l, c = (i + 1) / n * l, P = (t, s, y) => { const x = x0 + dx * t - dz * s, z = z0 + dz * t + dx * s; return [x, earthY(x0 + dx * t, z0 + dz * t) + y, z]; }, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], k = [3, 0, 0, 0];
      earthQuad(M, P(a, q, 0.02), P(c, q, 0.02), P(c, -q, 0.02), P(a, -q, 0.02), ...uv, col, k); for (const s of [1, -1]) { const e = q * s, f = (q + 0.3) * s; if (s > 0) { earthQuad(M, P(a, f, -0.8), P(c, f, -0.8), P(c, f, 0.9), P(a, f, 0.9), ...uv, col, k); earthQuad(M, P(c, e, 0), P(a, e, 0), P(a, e, 0.9), P(c, e, 0.9), ...uv, col, k); earthQuad(M, P(a, f, 0.9), P(c, f, 0.9), P(c, e, 0.9), P(a, e, 0.9), ...uv, col, k); } else { earthQuad(M, P(c, f, -0.8), P(a, f, -0.8), P(a, f, 0.9), P(c, f, 0.9), ...uv, col, k); earthQuad(M, P(a, e, 0), P(c, e, 0), P(c, e, 0.9), P(a, e, 0.9), ...uv, col, k); earthQuad(M, P(c, f, 0.9), P(a, f, 0.9), P(a, e, 0.9), P(c, e, 0.9), ...uv, col, k); } } earthQuad(M, P(a, -q - 0.3, -0.8), P(c, -q - 0.3, -0.8), P(c, q + 0.3, -0.8), P(a, q + 0.3, -0.8), ...uv, col, k); } }
  root.add(new THREE.Mesh(earthGeo(M), earthWallMat()));
}
// A wall from a to b (metres), seen from its right-hand side, with openings [from, to, height] along it.
function earthWall(M, ax, az, bx, bz, y0, y1, holes, col, k) {
  const l = Math.hypot(bx - ax, bz - az), P = (t, y) => [mix(ax, bx, t / l), y, mix(az, bz, t / l)], put = (s, e, lo, hi) => { if (e - s > 0.01 && hi - lo > 0.01) earthQuad(M, P(s, lo), P(e, lo), P(e, hi), P(s, hi), [s / 3, (lo - y0) / 3], [e / 3, (lo - y0) / 3], [e / 3, (hi - y0) / 3], [s / 3, (hi - y0) / 3], col, k); };
  let at = 0; for (const [s, e, h] of holes) { put(at, s, y0, y1); put(s, e, y0 + h, y1); at = e; } put(at, l, y0, y1);
}
// The hall of the station, in simple form: outside, inside, two doors one walks through, a ceiling with the round opening of the dome.
function earthHall(M) {
  const H = EARTH_HALL, y = H.y, t = y + H.h, out = [128, 122, 114], inn = [150, 140, 122], cop = [104, 142, 128], W = EK.ash, B = EK.ash, d = H.door, s = H.side, X0 = 529, X1 = 621, Z0 = 302, Z1 = 370;
  earthWall(M, X0, Z1, X1, Z1, y, t, [[d[0] - X0, d[1] - X0, 6]], out, W); earthWall(M, X1, Z1, X1, Z0, y - 9, t, [], out, W); earthWall(M, X1, Z0, X0, Z0, y - 9, t, [], out, W); earthWall(M, X0, Z0, X0, Z1, y, t, [[s[0] - Z0, s[1] - Z0, 3.4]], out, W);
  earthWall(M, H.x1, H.z1, H.x0, H.z1, y, t, [[H.x1 - d[1], H.x1 - d[0], 6]], inn, B); earthWall(M, H.x0, H.z0, H.x1, H.z0, y, t, [], inn, B); earthWall(M, H.x0, H.z1, H.x0, H.z0, y, t, [[H.z1 - s[1], H.z1 - s[0], 3.4]], inn, B); earthWall(M, H.x1, H.z0, H.x1, H.z1, y, t, [], inn, B);
  earthWall(M, d[0], Z1, d[0], H.z1, y, y + 6, [], inn, B); earthWall(M, d[1], H.z1, d[1], Z1, y, y + 6, [], inn, B); earthWall(M, X0, s[0], H.x0, s[0], y, y + 3.4, [], inn, B); earthWall(M, H.x0, s[1], X0, s[1], y, y + 3.4, [], inn, B);
  const lid = (x0, z0, x1, z1, h) => earthQuad(M, [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 0], [1, 0], [1, 1], [0, 1], inn, B); lid(d[0], H.z1, d[1], Z1, y + 6); lid(X0, s[0], H.x0, s[1], y + 3.4);
  const cx = 575, cz = 340, r = 15, n = 32, edge = (a, x0, z0, x1, z1) => { const c = Math.cos(a), q = Math.sin(a), k = Math.min(c > 0 ? (x1 - cx) / c : c < 0 ? (x0 - cx) / c : 1e9, q > 0 ? (z1 - cz) / q : q < 0 ? (z0 - cz) / q : 1e9); return [cx + c * k, cz + q * k]; };
  earthHallInside(M); // js/earthstation.js
  const A = []; for (let i = 0; i < n; i++) A.push(i / n * TAU); for (const [x, z] of [[H.x0, H.z0], [H.x1, H.z0], [H.x1, H.z1], [H.x0, H.z1], [X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]]) A.push((Math.atan2(z - cz, x - cx) + TAU) % TAU); A.sort((a, b) => a - b);
  A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + TAU; if (b - a < 1e-4) return; const p = [cx + Math.cos(a) * r, cz + Math.sin(a) * r], q = [cx + Math.cos(b) * r, cz + Math.sin(b) * r], e = edge(a + 1e-5, H.x0, H.z0, H.x1, H.z1), f = edge(b - 1e-5, H.x0, H.z0, H.x1, H.z1), g = edge(a + 1e-5, X0, Z0, X1, Z1), h = edge(b - 1e-5, X0, Z0, X1, Z1), U = [[0, 0], [1, 0], [1, 1], [0, 1]], V = (v, h) => [v[0], h, v[1]];
    earthQuad(M, V(q, t), V(p, t), V(e, t), V(f, t), ...U, [120, 112, 98], [3, 0, 0, 80]); earthQuad(M, V(p, t + 0.8), V(q, t + 0.8), V(h, t + 0.8), V(g, t + 0.8), ...U, [70, 74, 80], EK.smooth); earthQuad(M, V(h, t), V(g, t), V(g, t + 0.8), V(h, t + 0.8), ...U, out, B);
    const u = a / TAU * 24, w = b / TAU * 24; earthQuad(M, V(p, t), V(q, t), V(q, t + 4), V(p, t + 4), [u, 0], [w, 0], [w, 1], [u, 1], inn, EK.pane); earthQuad(M, V(q, t), V(p, t), V(p, t + 4), V(q, t + 4), [w, 0], [u, 0], [u, 1], [w, 1], out, EK.archA);
    for (let k = 0; k < 8; k++) { const v0 = k / 8 * Math.PI / 2, v1 = (k + 1) / 8 * Math.PI / 2, D = (a, v, o) => [cx + Math.cos(a) * Math.cos(v) * (r + o), t + 4 + Math.sin(v) * (r + o), cz + Math.sin(a) * Math.cos(v) * (r + o)], gap = earthDomeGap((a + b) / 2, k); if (gap === 1) continue; if (gap) { const f = earthRnd(k, Math.round(a * 50)) < 0.5; earthQuad(M, D(b, v0, 0.5), D(a, v0, 0.5), f ? D(a, v1, 0.5) : D(b, v1, 0.5), f ? D(a, v1, 0.5) : D(b, v1, 0.5), ...U, cop, [9, 0, 0, 0]); earthQuad(M, D(a, v0, 0), D(b, v0, 0), f ? D(a, v1, 0) : D(b, v1, 0), f ? D(a, v1, 0) : D(b, v1, 0), ...U, [74, 82, 108], [9, 0, 0, 0]); continue; } earthQuad(M, D(b, v0, 0.5), D(a, v0, 0.5), D(a, v1, 0.5), D(b, v1, 0.5), ...U, cop, [9, 0, 0, 0]); earthQuad(M, D(a, v0, 0), D(b, v0, 0), D(b, v1, 0), D(a, v1, 0), ...U, [74, 82, 108], [9, 0, 0, 0]); } });
}
// Houses whose roofs one can walk on: a plain body, a parapet, planks from one to the next.
function earthRoofHouses(M) {
  const N = EARTH.S + 1; for (const [id, x, z, hx, hz, a, h] of EARTH_ROOFS) { const c = Math.cos(a), s = Math.sin(a), plank = hz < 2, y = earthY(x, z), col = id[0] === 'c' ? [108, 88, 74] : [64, 54, 46];
    if (plank) { earthPost(M, x, z, c, s, hx + 0.6, hz, h - 0.12, h, [120, 92, 62], [3, 0, 0, 0]); continue; }
    earthPost(M, x, z, c, s, hx, hz, y - 4, h, col, [0, Math.round(x) & 255, 0, 0], [2, 0, 0, 0]); const at = (u, v) => [x + c * u - s * v, z + s * u + c * v], open = EARTH_ROOFS.filter(q => q[4] < 2).map(q => [(q[1] - x) * c + (q[2] - z) * s, (q[2] - z) * c - (q[1] - x) * s]).filter(q => Math.abs(q[0]) < hx + 3 && Math.abs(q[1]) < hz);
    for (const v of [-1, 1]) { const p = at(0, v * (hz - 0.15)); earthPost(M, p[0], p[1], c, s, hx, 0.15, h, h + 0.85, col, [3, 0, 0, 0]); } // the parapet, open where a plank begins
    for (const u of [-1, 1]) { const gap = open.find(q => Math.sign(q[0]) === u), parts = gap ? [[-hz, gap[1] - 1.1], [gap[1] + 1.1, hz]] : [[-hz, hz]]; for (const [v0, v1] of parts) { const p = at(u * (hx - 0.15), (v0 + v1) / 2); earthPost(M, p[0], p[1], c, s, 0.15, (v1 - v0) / 2, h, h + 0.85, col, [3, 0, 0, 0]); } }
    for (let j = -hz; j <= hz; j += 0.6) for (let i = -hx; i <= hx; i += 0.6) { const p = at(i, j); EARTH.tops[Math.round(p[1]) * N + Math.round(p[0])] = h; } }
}
// A house with a gable to the street: middle, direction of its front, half width, half depth, foot, eave, ridge.
function earthGable(M, x, z, dx, dz, hw, hd, y0, y1, y2, wall, tile, k, over = 0.4) {
  const P = (u, w, y) => [x + dx * u - dz * w, y, z + dz * u + dx * w], W = Math.round(hw * 2 / 1.9) || 1, D = Math.round(hd * 2 / 1.9) || 1, F = (y1 - y0) / 2.7, U = (n, f) => [[0, 0], [n, 0], [n, f], [0, f]], Q = (a, b, n) => earthQuad(M, P(a[0], a[1], y0), P(b[0], b[1], y0), P(b[0], b[1], y1), P(a[0], a[1], y1), ...U(n, F), wall, k);
  Q([-hw, hd], [hw, hd], W); Q([hw, hd], [hw, -hd], D); Q([hw, -hd], [-hw, -hd], W); Q([-hw, -hd], [-hw, hd], D); const dy = (y2 - y1) / hw * over, b3 = [3, k[1], k[2], k[3]], b2 = [2, k[1], k[2], k[3]];
  earthQuad(M, P(-hw, hd, y1), P(hw, hd, y1), P(0, hd, y2), P(0, hd, y2), [0, 0], [1, 0], [0.5, 1], [0.5, 1], wall, b3); earthQuad(M, P(hw, -hd, y1), P(-hw, -hd, y1), P(0, -hd, y2), P(0, -hd, y2), [0, 0], [1, 0], [0.5, 1], [0.5, 1], wall, b3);
  earthQuad(M, P(hw + over, hd + over, y1 - dy), P(hw + over, -hd - over, y1 - dy), P(0, -hd - over, y2), P(0, hd + over, y2), ...U(3, 2), tile, b2); earthQuad(M, P(-hw - over, -hd - over, y1 - dy), P(-hw - over, hd + over, y1 - dy), P(0, hd + over, y2), P(0, -hd - over, y2), ...U(3, 2), tile, b2);
}
// The butchers' quarter, torn out of the ground and hanging over its own hole: broken rock below, leaning houses above, one window lit.
const EARTH_SKYQ = { y: 78, deep: 38 };
function earthQuarter(M) {
  const rnd = seededRandom(5), [cx, cz, hx, hz] = EARTH_HOLE, Y = EARTH_SKYQ.y, D = EARTH_SKYQ.deep, n = 64, rows = 12, wob = Array.from({ length: n }, () => 0.86 + rnd() * 0.2), R1 = [], stone = [74, 68, 62], dirt = [58, 47, 38];
  for (let j = 0; j <= rows; j++) { const t = j / rows, k = j === rows ? 0.03 : (1 - Math.pow(t, 1.7)) * (1 - 0.10 * t) + 0.05; R1.push(Array.from({ length: n }, (_, i) => { const a = i / n * TAU, w = wob[i] * (j ? 0.90 + rnd() * 0.17 : 1); return [cx + Math.cos(a) * hx * k * w, Y - D * t + (j && j < rows ? (rnd() - 0.5) * 2.2 : 0) - (j === rows ? rnd() * 7 : 0), cz + Math.sin(a) * hz * k * w]; })); }
  const nrm = (j, i) => { const p = R1[Math.max(0, j - 1)][i], q = R1[Math.min(rows, j + 1)][i], l = R1[j][(i + n - 1) % n], r = R1[j][(i + 1) % n], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = (Math.hypot(...c) || 1) * (c[0] * (R1[j][i][0] - cx) + c[2] * (R1[j][i][2] - cz) < 0 ? -1 : 1); return [c[0] / m, c[1] / m, c[2] / m]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const b = (i + 1) % n, v = M.v, c = j < 2 ? stone : j < 5 ? [70, 54, 42] : dirt, e = 0.8 + rnd() * 0.4; earthQuad(M, R1[j + 1][b], R1[j + 1][i], R1[j][i], R1[j][b], [0, 0], [1, 0], [1, 1], [0, 1], c.map(q => Math.min(255, q * e)), [11, 0, 0, 0]); [[j + 1, b], [j + 1, i], [j, i], [j, b]].forEach(([jj, ii], k) => { const w = nrm(jj, ii); for (let d = 0; d < 3; d++) M.n[(v + k) * 3 + d] = w[d] * 127; }); }
  for (let i = 0; i < 22; i++) { // cellars torn open: a floor, two walls, a vault above, sticking out of the rock
    const a = rnd() * TAU, d = 2.5 + rnd() * 8, k = (1 - Math.pow(d / D, 1.7)) * 0.93, x = cx + Math.cos(a) * hx * k, z = cz + Math.sin(a) * hz * k, y = Y - d - 2.4, c = Math.cos(a), s = Math.sin(a), br = rnd() < 0.5 ? [104, 62, 48] : [112, 102, 88], w = 1.5 + rnd(), l = 1.2 + rnd() * 1.6, Q = (u, v) => [x + c * u - s * v, z + s * u + c * v]; earthPost(M, x, z, c, s, l, w + 0.3, y - 0.3, y, br, [3, 1, 0, 16]); for (const v of [-w, w]) { const p = Q(-0.3 - rnd() * 0.6, v); earthPost(M, p[0], p[1], c, s, l * (0.6 + rnd() * 0.5), 0.2, y, y + 2.1, br, [3, 1, 0, 16]); } const t = Q(-0.6, 0); earthPost(M, t[0], t[1], c, s, l * 0.7, w + 0.3, y + 2.1, y + 2.5, br, [3, 1, 0, 16]); const m = Q(-l * 0.75, 0); earthPost(M, m[0], m[1], c, s, 0.1, w, y, y + 2.1, [14, 12, 11], [9, 0, 0, 0]); }
  for (let i = 0; i < 16; i++) { const a = rnd() * TAU, d = 1.2 + rnd() * 9, k = (1 - Math.pow(d / D, 1.7)) * 0.95, l = 1.5 + rnd() * 3.5, r = 0.10 + rnd() * 0.22, x = cx + Math.cos(a) * (hx * k + l * 0.4), z = cz + Math.sin(a) * (hz * k + l * 0.4); earthPost(M, x, z, Math.cos(a), Math.sin(a), l, r, Y - d - r * 2, Y - d, [52, 50, 48], [9, 0, 0, 0]); } // pipes
  for (const v of [-0.72, 0.72]) for (let t = 0; t < 7; t++) { const a = -0.62, c = Math.cos(a), s = Math.sin(a), u = hx * 0.86 + t * 1.5; earthPost(M, cx + c * u - s * v, cz + s * u * 0.9 + c * v, c, s, 0.8, 0.05, Y - 0.25 - t * t * 0.13, Y - 0.08 - t * t * 0.13, [120, 122, 126], [9, 0, 0, 0]); } // a tram rail that bends down into nothing
  for (let i = 0; i < n; i++) { const b = (i + 1) % n; earthQuad(M, [cx, Y, cz], [cx, Y, cz], R1[0][b], R1[0][i], [0, 0], [0, 0], [1, 1], [0, 1], [86, 84, 82], [3, 0, 0, 0]); }
  for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = 0.15 + rnd() * 0.7, x = cx + Math.cos(a) * hx * r, z = cz + Math.sin(a) * hz * r, l = 5 + rnd() * 13, y = Y - D * Math.pow(1 - r, 0.62) * 0.92 + 3; earthPost(M, x, z, 1, 0, 0.12 + rnd() * 0.2, 0.12 + rnd() * 0.2, y - l, y, [40, 32, 26], [3, 0, 0, 0]); } // roots and pipes
  const lean = [[96, 82, 66], [112, 100, 84], [84, 66, 52], [104, 92, 80], [90, 58, 46]], roof = [[74, 70, 68], [92, 60, 48], [66, 66, 70]];
  for (let j = -2; j <= 2; j++) for (let i = -8; i <= 8; i++) { const u = i * 6.1 + (j & 1) * 2 + rnd() * 1.2, v = j * 15 + (rnd() - 0.5) * 2; if ((u / (hx * 0.86)) ** 2 + ((v + Math.sign(v) * 5) / (hz * 0.9)) ** 2 > 1) continue; const h = 7.5 + rnd() * 5.5, hw = 2.7 + rnd() * 0.5, t = (rnd() - 0.5) * 0.12; earthGable(M, cx + u, cz + v, Math.cos(t), Math.sin(t) , hw, 4.4 + rnd(), Y - 0.5, Y + h, Y + h + 3.4 + rnd() * 1.6, lean[Math.floor(rnd() * 5)], roof[Math.floor(rnd() * 3)], [0, Math.floor(rnd() * 250), 255, 5]); if (rnd() < 0.4) earthPost(M, cx + u + 1.4, cz + v - 2, 1, 0, 0.4, 0.5, Y + h, Y + h + 4.6 + rnd(), [70, 52, 44], [3, 0, 0, 0]); }
  // the house at the edge, and its window: seen from the square before the station
  const a = Math.atan2(387 - cz, 540 - cx), ex = cx + Math.cos(a) * hx * 0.80, ez = cz + Math.sin(a) * hz * 0.80, dx = -Math.sin(a), dz = Math.cos(a); earthGable(M, ex, ez, -dx, -dz, 3.4, 4.6, Y - 1, Y + 11.5, Y + 16.5, [104, 90, 72], [80, 56, 46], [0, 77, 255, 5]); const s = [Math.cos(a), Math.sin(a)], W = (u, y, o) => [ex + s[0] * (4.6 + o) + dx * u, y, ez + s[1] * (4.6 + o) + dz * u];
  earthQuad(M, W(0.95, Y + 8.1, 0.12), W(-0.95, Y + 8.1, 0.12), W(-0.95, Y + 10.4, 0.12), W(0.95, Y + 10.4, 0.12), [0, 0], [1, 0], [1, 1], [0, 1], [255, 255, 255], [6, 0, 0, 0]); EARTH.window = { x: ex + s[0] * 5.4, y: Y + 9.2, z: ez + s[1] * 5.4 };
}
// Simple bodies of the great buildings, until their own models stand (js/earthmarks.js).
function earthSolids(root) {
  const H = { station: 9, tower: 67, market: 10, cathedral: 27, belfry: 62, kiln: 21, pagoda: 30, customs: 9 }, M = earthPen(), N = EARTH.S + 1;
  earthHall(M); earthRoofHouses(M); earthMarks(M);
  for (const [id, x, z, hx, hz, t] of EARTH_SOLIDS) { const y = earthY(x, z); if (id === 'pagoda' || id === 'customs') earthPost(M, x, z, Math.cos(t), Math.sin(t), hx, hz, y - 2, y + H[id], id === 'kiln' ? [130, 84, 60] : [104, 100, 96], [id === 'kiln' ? 3 : 4, 0, 0, 0], [2, 0, 0, 0]); for (let j = -hz; j <= hz; j++) for (let i = -hx; i <= hx; i++) { const k = Math.round(z + j) * N + Math.round(x + i); if (earthPlan().solid[k] < 0.4) EARTH.tops[k] = Math.max(EARTH.tops[k], y + H[id]); } }
  earthQuarter(M);
  const o = new THREE.Mesh(earthGeo(M), earthWallMat()); o.frustumCulled = false; o.userData.town = 1; root.add(o);
}
