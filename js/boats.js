// EARTH, the boats: low wooden motor boats tied up along the quays of the river and the Lagoon. Anybody may take one, as with the cars. A boat stays on the water, passes under every bridge between its piers,
// and lets you out where there is a quay beside it. The water lies at height 0, whatever the ground of the plan says there: k.lift brings the boat down to it.

const BOATS = { list: null, stones: null };
// How far from the water's edge, in metres: negative on the water.
function waterD(x, z) { let b = 1e9; for (const s of EARTH_WATER) for (let i = 1; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], t = clamp(((x - s[i]) * dx + (z - s[i + 1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - s[i] - dx * t, z - s[i + 1] - dz * t) - s[0]; if (d < b) b = d; } return Math.max(b, Math.hypot(x - 480, z - 480) - 425); } // well before the rim, where it falls
const boatLift = (x, z) => -hillAt(x, z);
// The stone of the bridges that stands in the water, at the height of a boat: shapes with straight sides, seen from above, made from the same numbers as the bridges themselves (js/earthpieces.js, js/earthmarks.js).
// The old bridge: piers with a sharp nose. The iron one: two piers with the feet of the bows. The arcade: one wide bow, solid wall on both sides of it. The small arches: where the deck comes down too low for a boat.
function boatStones() {
  if (BOATS.stones) return BOATS.stones; const L = [];
  for (const b of EARTH_BRIDGES) { const [w, , kind, x0, z0, x1, z1] = b, l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, q = w / 2 + 0.35, top = u => earthY(x0 + dx * u, z0 + dz * u);
    const add = P => { const W = P.map(([u, v]) => [x0 + dx * u - dz * v, z0 + dz * u + dx * v]), cx = W.reduce((a, e) => a + e[0], 0) / W.length, cz = W.reduce((a, e) => a + e[1], 0) / W.length; L.push({ x: cx, z: cz, r: Math.max(...W.map(e => Math.hypot(e[0] - cx, e[1] - cz))), W }); };
    const pier = (u, a, n) => add([[u - a, -q], [u, -q - n], [u + a, -q], [u + a, q], [u, q + n], [u - a, q]]), wall = (u, end) => { const s = Math.sign(end - u), e = q + 0.05 * Math.abs(end - u); const P = [[u, -q + 0.8], [u + s * 0.8, -q], [end, -e], [end, e], [u + s * 0.8, q], [u, q - 0.8]]; add(s > 0 ? P : P.reverse()); }; // a wall leans a little towards its opening, so whoever pushes against it slides that way
    if (kind === 'stone') for (let i = 1; i < 7; i++) pier(i * l / 7, 1.3, 2.1); if (kind === 'iron') for (const i of [1, 2]) pier(i * l / 3, 2, 1.7);
    if (kind === 'arcade') { wall(l / 2 - 15.6, 0); wall(l / 2 + 15.6, l); }
    if (kind === 'arch') { let a = l / 2, best = -9; for (let u = 0; u <= l; u += 0.25) if (waterD(x0 + dx * u, z0 + dz * u) < 0 && top(u) > best) { best = top(u); a = u; } let c = a; while (a > 1 && top(a) > 1.65) a -= 0.1; while (c < l - 1 && top(c) > 1.65) c += 0.1; wall(a, Math.max(0, a - 12)); wall(c, Math.min(l, c + 12)); } }
  return (BOATS.stones = L);
}
// How far inside such a stone, in metres: negative beside it, -9 far from all of them.
function boatStone(x, z) {
  let best = -9; for (const s of boatStones()) { if (Math.hypot(x - s.x, z - s.z) > s.r - best) continue; const W = s.W; let out = 1e9, most = -1e9;
    for (let i = 0; i < W.length; i++) { const [ax, az] = W[i], [bx, bz] = W[(i + 1) % W.length], ex = bx - ax, ez = bz - az, l = Math.hypot(ex, ez), t = clamp(((x - ax) * ex + (z - az) * ez) / (l * l), 0, 1); most = Math.max(most, ((x - ax) * ez - (z - az) * ex) / l); out = Math.min(out, Math.hypot(x - ax - ex * t, z - az - ez * t)); }
    best = Math.max(best, most <= 0 ? -most : -out); } return best;
}
const boatEdge = (x, z) => Math.max(waterD(x, z) + 0.4 /* posts stand along the walls */, boatStone(x, z) + 0.1);
function keepAfloat(e, r) { let hit = false; for (let n = 0; n < 4; n++) { const x = e.x / PX, z = e.y / PX, d = boatEdge(x, z) + r / PX; if (d <= 0) return hit; hit = true; const gx = boatEdge(x + 0.3, z) - boatEdge(x - 0.3, z), gz = boatEdge(x, z + 0.3) - boatEdge(x, z - 0.3), l = Math.hypot(gx, gz) || 1; e.x -= gx / l * d * PX; e.y -= gz / l * d * PX; } return hit; }
// Nobody hangs at a pier or in a corner of the quay: whoever holds W and does not come a metre and a half from the spot in 1.4 seconds is carried free. The water turns the bow to where the way is long and open, a little to the side one steers to, and draws the boat off the stone meanwhile; the engine waits.
function boatFree(k, p, inp, dt) {
  const x = p.x / PX, z = p.y / PX, B = k.eddy || (k.eddy = { x, z, t: 0, to: null }); if (Math.hypot(x - B.x, z - B.z) > 1.5 && B.to === null || !(inp.throttle > 0.2)) { B.x = x; B.z = z; B.t = 0; B.to = null; return; }
  if (B.to === null) { if ((B.t += dt) < 1.4) return; let best = -1e9; for (let i = -12; i < 12; i++) { const a = k.heading + i * TAU / 24, c = Math.cos(a), s = Math.sin(a); let far = 0; while (far < 16 && boatEdge(x + c * (far + 1), z + s * (far + 1)) < (far < 4 ? -0.2 : -1)) far += 1; const v = far - Math.abs(i) * 0.45 + (inp.steer && Math.sign(i) === Math.sign(inp.steer) ? 2 : 0); if (v > best) { best = v; B.to = a; } } B.t = 0; }
  const off = angleOff(k.heading, B.to); k.heading += clamp(off, -1.3 * dt, 1.3 * dt); k.course = k.heading; k.stuck = 0; k.speed = 0;
  let top = -1e9, X, Z; for (const a of [2, 0, -2]) { const q = x + Math.cos(k.heading) * a, e = z + Math.sin(k.heading) * a, d = boatEdge(q, e); if (d > top) { top = d; X = q; Z = e; } } let u = Math.cos(B.to), v = Math.sin(B.to); if (top > -1.35) { const gx = boatEdge(X + 0.3, Z) - boatEdge(X - 0.3, Z), gz = boatEdge(X, Z + 0.3) - boatEdge(X, Z - 0.3), l = Math.hypot(gx, gz) || 1; u = u * 0.7 - gx / l; v = v * 0.7 - gz / l; } const l = Math.hypot(u, v) || 1; p.x += u / l * 1.2 * PX * dt; p.y += v / l * 1.2 * PX * dt; if ((B.t += dt) > 4 || Math.abs(off) < 0.12) { B.x = x; B.z = z; B.t = 0; B.to = null; }
}
// Where they are tied up: beside a quay one can walk on, bow downstream, never two close together.
function boatPlan() {
  if (BOATS.list) return BOATS.list; const out = [], W = VEHICLES.boat.road; let id = 90000;
  EARTH_WATER.forEach((s, n) => { for (let i = 1; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], l = Math.hypot(dx, dz), h = Math.atan2(dz, dx); for (let q = 4; q < l - 3; q += 1.5) for (const e of [1, -1]) {
    const o = s[0] - W.wid / 2 - 0.35, px = -Math.sin(h) * e, pz = Math.cos(h) * e, x = s[i] + Math.cos(h) * q + px * o, z = s[i + 1] + Math.sin(h) * q + pz * o; if (waterD(x, z) > -W.wid / 2 - 0.15 || [-3, -1.5, 0, 1.5, 3].some(a => landD(x + Math.cos(h) * a, z + Math.sin(h) * a) < 0.25) ||  out.some(b => Math.hypot(b.x - x, b.z - z) < (n ? 45 : 60))) continue;
    let quay = false; for (let a = -4.4; a <= 4.4 && !quay; a += 0.4) for (const b of Math.abs(a) > 3 ? [0, 0.6, 1.2, 1.8, 2.4] : [1.4, 1.8, 2.2]) if (quayAt(x + Math.cos(h) * a + px * b, z + Math.sin(h) * a + pz * b, -0.55)) quay = true; if (!quay) continue;
    out.push({ id: id++, x, z, h: h + (earthRnd(id, 3) < 0.4 ? Math.PI : 0), k: 'boat', c: PAINTS.boat[id % PAINTS.boat.length], y: boatLift(x, z) }); } } });
  // One that would touch the stone of a bridge lies a little farther along the same quay. Its number stays: saved games know the boats by it.
  const stone = (x, z, h) => Math.max(...[-2.1, 0, 2.1].map(a => boatStone(x + Math.cos(h) * a, z + Math.sin(h) * a))); for (const b of out) if (stone(b.x, b.z, b.h) > -W.wid / 2 - 0.12) for (let i = 1; i < 60; i++) { const d = Math.ceil(i / 2) * (i % 2 ? 0.5 : -0.5), x = b.x + Math.cos(b.h) * d, z = b.z + Math.sin(b.h) * d; if (stone(x, z, b.h) > -W.wid / 2 - 0.4 || waterD(x, z) > -W.wid / 2 - 0.15 || [-3, 0, 3].some(a => landD(x + Math.cos(b.h) * a, z + Math.sin(b.h) * a) < 0.25) || !boatQuay(x, z, b.h)) continue; b.x = x; b.z = z; b.y = boatLift(x, z); break; }
  return (BOATS.list = out);
}
// What a boat can run into: other boats. The piers: boatStones. Whatever stands on the bridges above is no matter for it, and it is none for them.
function boatsNear(at) { const L = []; for (const c of WHEELS.list) if (c.k === 'boat' && Math.abs(c.x - at.x / PX) < 14 && Math.abs(c.z - at.y / PX) < 14) L.push({ x: c.x, z: c.z, h: c.h, kind: 'boat', v: 0 }); return L; }
// The nearest place on a quay beside the boat, or nothing: then you stay in it.
const quayAt = (x, z, d = -0.5) => landD(x, z) < d && waterD(x, z) > -0.3 && hillAt(x, z) < 3.4; // the edge of the water, not a bridge above it and not the high wall under the Hill
function boatQuay(x, z, h) { for (let r = 1.5; r < 5.8; r += 0.35) for (let i = 0; i < 24; i++) { const a = h + Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU / 24, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (quayAt(X, Z) && !blockedAt(X * PX, Z * PX, 12)) return [X, Z]; } return null; }
// E where there is no quay: a boot taps the wall of the river, and you stay in it.
let boatNoT = -9; function boatNo() { if (G.time - boatNoT < 1.5) return; boatNoT = G.time; if (canPlay()) { hiss(0.05, 0.1, 'lowpass', 700, 260, 0, 0, 0.7); hiss(0.05, 0.08, 'lowpass', 700, 260, 0.22, 0, 0.7); } G.kart.rollV += 0.25; }
