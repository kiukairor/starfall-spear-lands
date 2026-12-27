// EARTH, the small things of the street (an artist's models, 'earth_things' in assets/earthforms.js): fountain, poster columns, benches, café tables under the rain, crates of plates, bicycles, awnings.
// A list made once from the walls of the houses, the same every time; what lies within a few metres of you is put together into ONE mesh and made again as you walk. Those that stand free are solid (EARTH_SOLIDS).
const ETG = { list: null, T: {}, at: [-999, -999], mesh: null, job: null };
const EARTH_SMALL = ['bench', 'cafe_table', 'cafe_chair', 'chairs_stacked', 'bin', 'bollard', 'letter_box', 'drain', 'crate', 'plates', 'bicycle', 'awning', 'poster_column', 'fountain'];
// Terraces before a shop: [x, z, how many tables, 1 = still open]. The nearest wall counts.
const EARTH_CAFES = [[505, 384, 3, 1], [424, 455, 3, 0], [560, 548, 2, 0], [394, 818, 3, 1], [628, 212, 2, 0], [300, 470, 2, 0]];
function earthThing(name, x, y, z, a, sx = 1) { return { name, x, y, z, a, sx }; }
// The foot of the nearest wall: walk down the field of open ground until `off` metres are left; the angle looks away from the wall.
function earthFoot(x, z, off) {
  for (let i = 0; i < 60; i++) { const d = landD(x, z), e = 0.6, gx = landD(x + e, z) - landD(x - e, z), gz = landD(x, z + e) - landD(x, z - e), l = Math.hypot(gx, gz); if (l < 0.05 || d > 0) return null; if (Math.abs(d + off) < 0.06) return [x, z, Math.atan2(-gx, -gz)]; const s = clamp(-d - off, -1, 1.5) * 0.8; x += gx / l * s; z += gz / l * s; } return null;
}
// The wall nearest to a spot that somebody only guessed: where a radio plays behind a window (SETS13 in js/score13.js).
function earthAtWall(x, z) { for (let d = 0; d < 30; d += 0.5) for (let a = 0, n = Math.max(1, Math.ceil(d * 5)); a < n; a++) { const X = x + Math.cos(a / n * TAU) * d, Z = z + Math.sin(a / n * TAU) * d, l = landD(X, Z); if (l < -0.2 && l > -0.9) return [X, Z]; } return null; }
function earthThingList() {
  if (ETG.list) return ETG.list; /* js/earthhome.js adds the signs of today at the edges of the worn places: homeSigns */ if (typeof SETS13 !== 'undefined') for (const q of SETS13) { const w = earthAtWall(q[0], q[1]); if (w) { q[0] = Math.round(w[0]); q[1] = Math.round(w[1]); } }
  const L = ETG.list = [], rnd = seededRandom(77), P = earthPlan(), free = [], busy = (x, z, r) => free.some(q => { const m = q[2] + r; return Math.abs(q[0] - x) < m && Math.abs(q[1] - z) < m && Math.hypot(q[0] - x, q[1] - z) < m; }), put = (n, x, z, a, r = 0.5, dy = 0, sx = 1) => { L.push(earthThing(n, x, earthY(x, z) + dy, z, a, sx)); free.push([x, z, r]); };
  const pl = earthPlaces(); for (const id of ['bench', 'leonie', 'busstop', 'stationdoor', 'sidedoor', 'cagestairs', 'root', 'landing', 'cabin']) free.push([pl[id].x, pl[id].z, 3.2]);
  for (const [id, x, z, , , t] of EARTH_SOLIDS) if (id === 'fountain') put('fountain', x, z, t, 2.5); else if (id.startsWith('column')) put('poster_column', x, z, t, 1.6);
  for (const s of EARTH_SQUARES) if (s[0] === 3 && s[3] > 10) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, x = s[1] + Math.cos(a) * s[3] * 0.62, z = s[2] + Math.sin(a) * s[4] * 0.62; if (landD(x, z) < -2 && !busy(x, z, 1.2) && !(Math.abs(x - 528.5) < 3.6 && z > 405 && z < 456)) put('bench', x, z, Math.atan2(s[1] - x, s[2] - z), 1.2); }
  for (const [x, z, n, open] of EARTH_CAFES) { const f = earthFoot(x, z, 1.7); if (!f) continue; const dx = Math.cos(f[2]), dz = -Math.sin(f[2]); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.3, X = f[0] + dx * u, Z = f[1] + dz * u; if (landD(X, Z) > -1 || busy(X, Z, 0.8)) continue; put('cafe_table', X, Z, rnd() * 6, 1.1); if (open) for (const s of [-1, 1]) put('cafe_chair', X + dx * 0.72 * s, Z + dz * 0.72 * s, f[2] - s * Math.PI / 2 + (rnd() - 0.5) * 0.7, 0.3); else put('chairs_stacked', X + dx * 0.95, Z + dz * 0.95, f[2] + rnd(), 0.4); } }
  for (const [x, z, a] of EARTH_SHELTERS) put('today_shelter', x, z, a, 2.8);
  // where the water goes: a grate in the kerb; and by the corners of the wide roads a few iron posts
  for (const s of EARTH_STREETS) { if (s[1] > 1 || s[0] < 9) continue; let at = 9, side = 1; for (let i = 2; i + 3 < s.length; i += 2) { const ax = s[i], az = s[i + 1], l = Math.hypot(s[i + 2] - ax, s[i + 3] - az), dx = (s[i + 2] - ax) / l, dz = (s[i + 3] - az) / l, spot = (u, o, sd) => { const x = ax + dx * u - dz * o * sd, z = az + dz * u + dx * o * sd, k = Math.round(z) * P.N + Math.round(x); return Math.abs(P.road[k] + s[0] / 2 - Math.abs(o)) < 0.7 && P.hole[k] > 2 && !busy(x, z, 0.5) ? [x, z, Math.atan2(dz * sd, -dx * sd)] : null; };
      for (; at < l; at += 31) { const q = spot(at, s[0] / 2 - 1.9, side); if (q) put('drain', q[0], q[1], q[2], 0.8); side = -side; }
      if (s[0] > 18) for (const u0 of [15, l - 19]) for (const sd of [-1, 1]) if (l > 44) for (let k = 0; k < 4; k++) { const q = spot(u0 + k * 1.7, s[0] / 2 - 1.55, sd); if (q) put('bollard', q[0], q[1], 0, 0.4); } at -= l; } }
  // along the fronts of the houses
  for (const h of EC.houses) { const V = h.V, S = h.S, bays = Math.max(1, Math.round(h.w / S.bay)), per = h.w / bays, street = h.front !== 'back', open = h.shop && earthRnd(h.x, h.z) < 0.55; let s = 0;
    for (let i = 0; i + 1 < V.length; i++) { const a = V[i], b = V[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.05) continue; const dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, o = a.nx * -dz + a.nz * dx > 0 ? -1 : 1, nx = -dz * o, nz = dx * o, turn = Math.atan2(nx, nz);
      for (let c = Math.ceil(s / per - 0.5); (c + 0.5) * per < s + l; c++) { const t = (c + 0.5) * per - s; if (t < 0) continue; const x = a.x + dx * t, z = a.z + dz * t, q = earthRnd(x * 3.1, z * 1.7); if (!street || landD(x + nx * 1.6, z + nz * 1.6) > -1.2) continue;
        if (open && P.over[Math.round(z) * P.N + Math.round(x)] > 0.5) L.push(earthThing('awning', x + nx * 0.06, h.y0 + h.g0 * 0.90, z + nz * 0.06, turn, per / 3 * 0.96));
        const e = t + per * 0.5; if (q > 0.24 || e > l - 0.4) continue; const X = a.x + dx * e, Z = a.z + dz * e, w = (n, off, r, tw = 0) => { const px = X + nx * off, pz = Z + nz * off; if (!busy(px, pz, r) && landD(px, pz) < -0.15) put(n, px, pz, turn + tw, r); }, k = q / 0.24, j = (earthRnd(x, z) - 0.5);
        if (k < 0.24) w('bin', 0.42, 0.5, j); else if (k < 0.40) w('bicycle', 0.34, 1.2, Math.PI / 2 + j * 0.06); else if (k < 0.50) w('letter_box', 0.34, 0.6); else if (h.shop && k < 0.66) { w('chairs_stacked', 0.5, 0.6, j); } else if (k < 0.82) { w('crate', 0.5, 0.8, j * 0.5); if (j > 0) L.push(earthThing('plates', X + nx * 0.5, earthY(X, Z) + 0.52, Z + nz * 0.5, turn + j)); } else if (k < 0.92) w('plates', 0.5, 0.7, j); else w('bench', 0.45, 1.3); } s += l; } }
  return L;
}
// The corners of one form, read once from the artist's file.
function earthThingForm(name) {
  if (name.startsWith('today_')) return ETG.T[name] || (ETG.T[name] = homeThingForm(name)); const l = EARTH_SMALL.indexOf(name); if (ETG.T[l] === undefined) { const g = earthForm('earth_things', l, { ...EARTH_FK, plaster: [9, 1, 0, 0] }); if (g) R.disposables.pop(); ETG.T[l] = g ? { p: g.attributes.position.array, n: g.attributes.normal.array, c: g.attributes.color.array, k: g.attributes.aK.array, i: g.index.array, v: g.attributes.position.count } : null; } return ETG.T[l];
}
// What stands within reach of (x, z), and arrays of exactly the size it needs. Filled in portions: while you drive, no picture may wait for a whole street of tables.
function earthThingJob(x, z) {
  const far = earthLite() ? 24 : 58, L = [], T = []; let v = 0, n = 0; for (const q of earthThingList()) { const d = Math.max(Math.abs(q.x - x), Math.abs(q.z - z)); if (d >= (q.name === 'fountain' || q.name === 'poster_column' || q.name === 'today_shelter' || q.sign ? far * 1.8 : far)) continue; const nm = homeThing(q), t = nm && earthThingForm(nm); /* what stands there in the year of this street: js/earthhome.js */ if (t) { L.push(q); T.push(t); v += t.v; n += t.i.length; } }
  return { L, T, at: 0, v: 0, n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], p: new Float32Array(v * 3), N: new Int8Array(v * 3), u: new Float32Array(v * 2), c: new Uint8Array(v * 4), k: new Uint8Array(v * 4), i: v > 65535 ? new Uint32Array(n) : new Uint16Array(n) };
}
function earthThingFill(J, ms) { // true when it is complete
  const t0 = performance.now(); for (; J.at < J.L.length; J.at++) { if (ms && performance.now() - t0 > ms) return false;
    const q = J.L[J.at], T = J.T[J.at], c = Math.cos(q.a), s = Math.sin(q.a), v0 = J.v, P = J.p, N = J.N; for (let i = 0, a = v0 * 3; i < T.v; i++, a += 3) { const x = T.p[i * 3] * q.sx, z = T.p[i * 3 + 2], nx = T.n[i * 3], nz = T.n[i * 3 + 2]; P[a] = q.x + c * x + s * z; P[a + 1] = q.y + T.p[i * 3 + 1]; P[a + 2] = q.z - s * x + c * z; N[a] = c * nx + s * nz; N[a + 1] = T.n[i * 3 + 1]; N[a + 2] = c * nz - s * nx; }
    J.c.set(T.c, v0 * 4); J.k.set(T.k, v0 * 4); if (T.u) { J.u.set(T.u, v0 * 2); for (let i = 0, a = v0 * 4; i < T.v; i++, a += 4) if (J.k[a] === 6 && J.k[a + 1] === 8) J.k[a + 2] = q.part; } /* the screen over a shelter knows whose light it waits for */ for (let i = 0; i < T.i.length; i++) J.i[J.n + i] = T.i[i] + v0; J.v += T.v; J.n += T.i.length; [q.x, q.y, q.z].forEach((w, d) => { J.lo[d] = Math.min(J.lo[d], w - 3); J.hi[d] = Math.max(J.hi[d], w + (d === 1 ? 6 : 3)); }); } return true;
}
function earthThingShow(root, J) {
  if (ETG.mesh) { root.remove(ETG.mesh); ETG.mesh.geometry.dispose(); ETG.mesh = null; } if (!J.v) return; const g = new THREE.BufferGeometry(), B = (n, a, k, y) => g.setAttribute(n, new THREE.BufferAttribute(a, k, y)), lo = new THREE.Vector3(...J.lo), hi = new THREE.Vector3(...J.hi);
  B('position', J.p, 3); B('normal', J.N, 3, true); B('uv', J.u, 2); B('color', J.c, 4, true); B('aK', J.k, 4); g.setIndex(new THREE.BufferAttribute(J.i, 1)); g.boundingSphere = new THREE.Sphere(lo.clone().add(hi).multiplyScalar(0.5), lo.distanceTo(hi) / 2); { const b = g.boundingSphere.center; b.y -= earthHigh(b.x, b.z); } /* the question what is in view (js/world.js) puts the height of the ground on every ball, and these corners carry it already: a shelter that stood alone in the pack was never drawn */ ETG.mesh = new THREE.Mesh(g, earthWallMat()); root.add(ETG.mesh);
}
// ETG.at = [-999, -999] asks for all of it in this very picture (js/knock.js: what you knocked over must be gone from the street); so does a jump.
function earthThingStep(root) {
  const c = R.camera.position, far = Math.hypot(c.x - ETG.at[0], c.z - ETG.at[1]), now = far > 30; if (now || !ETG.job && far >= (earthLite() ? 6 : 9)) { ETG.at = [c.x, c.z]; ETG.job = earthThingJob(c.x, c.z); if (!now) return; }
  if (ETG.job && earthThingFill(ETG.job, now ? 0 : 1.2)) { earthThingShow(root, ETG.job); ETG.job = null; }
}
