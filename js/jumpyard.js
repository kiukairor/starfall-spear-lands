// The old field wall on the road out of Haven (v0.27): the place where one learns to jump (js/jump.js). A dry stone wall lies across the way to the ruins, worn low where
// everybody climbs it; a gateway stands open beside it, so nobody ever has to jump. A hen of the Committee sits on it, shows how it is done, and guards something behind it.
const FWALL = {
  wall: [[24.1, 93.0], [30.4, 93.4]], low: 0.55, thick: 0.25, gate: [33.2, 93.4], // metres; low: how far along the wall its worn place is (0..1): there the lights of the way run over it
  bales: [[28.75, 91.0, 0.32, 1], [27.5, 90.65, -0.18, 2]], straw: [1.25, 0.5, 0.66], // x, z, turned by, how many on top of one another; one bale: long, high, deep
  home: [28.9, 92.3], g: null, of: null, hen: null, stage: 0, t: 0, seen: 0, near: 99,
};
const yardHere = () => !!G.planet && G.planet.id === 'haven', yardAt = k => [mix(FWALL.wall[0][0], FWALL.wall[1][0], k), mix(FWALL.wall[0][1], FWALL.wall[1][1], k)];
const yardHigh = k => mix(0.46, 0.72, smooth01(Math.abs(k - FWALL.low) / 0.24)) - 0.1 * smooth01((k - 0.9) / 0.1); // the height of the wall along its way

// ---------- What stands in the way ----------
function yardSolids() {
  if (!yardHere()) return; const put = (x, z, r, top) => addCollider({ x: x * PX, y: z * PX, r: r * PX, tall: false, top, what: top === FWALL.straw[1] || top === FWALL.straw[1] * 2 ? 'straw' : 'wall' });
  const [a, b] = FWALL.wall, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3); for (let i = 0; i <= n; i++) { const [x, z] = yardAt(i / n); put(x, z, FWALL.thick, yardHigh(i / n)); }
  for (const [x, z, r, many] of FWALL.bales) for (const k of [-0.3, 0, 0.3]) put(x + Math.cos(r) * k, z - Math.sin(r) * k, 0.36, FWALL.straw[1] * many);
  addCollider({ x: FWALL.gate[0] * PX, y: FWALL.gate[1] * PX, r: 6, tall: false }); addCollider({ x: (b[0] + 0.32) * PX, y: b[1] * PX, r: 6, tall: false }); // the two posts
}
{ const was = buildWorld; buildWorld = function (planet) { yardSolids(); FWALL.g = null; return was(planet); }; }

// ---------- What it looks like ----------
function yardStone(r, w, h, d) { // a field stone: a block that a hundred winters have rounded
  const g = THREE.BufferGeometryUtils.mergeVertices((q => { q.deleteAttribute('uv'); q.deleteAttribute('normal'); return q; })(new THREE.BoxGeometry(2, 2, 2, 3, 3, 3))), P = g.attributes.position, s = Array.from({ length: 6 }, () => r() * TAU);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), l = Math.hypot(x, y, z), k = mix(1, 1.32 / l, 0.55), n = 1 + 0.09 * Math.sin(x * 1.9 + s[0]) * Math.cos(z * 2.3 + s[1]) + 0.07 * Math.sin(y * 2.6 + s[2] + x); P.setXYZ(i, x * k * n * w / 2, y * k * n * h / 2, z * k * n * d / 2); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
function yardModel() {
  const r = seededRandom(927), all = new THREE.Group(), stones = [], moss = [], [a, b] = FWALL.wall, len = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = -Math.atan2(b[1] - a[1], b[0] - a[0]), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const lay = (list, g, x, y, z, rx, ry, rz) => { M4.compose(new THREE.Vector3(x, y + hillAt(x, z), z), Q.setFromEuler(E.set(rx, ry, rz)), one); g.applyMatrix4(M4); list.push(g); };
  for (let row = 0; row < 4; row++) for (let s = (row % 2) * -0.2; s < len;) { // rows of stones, the big ones below, a rough coping on top
    const w = (row ? 0.22 : 0.34) + r() * r() * 0.42, k = clamp((s + w / 2) / len, 0, 1), y = row * 0.19, top = yardHigh(k); s += w * 0.93; if (y > top - 0.06) continue; const last = y + 0.19 > top - 0.06, h = (last ? top - y : 0.2) * (0.94 + r() * 0.16), [x, z] = yardAt(k);
    lay(r() < (last ? 0.4 : 0.12) ? moss : stones, yardStone(r, w, h, 0.42 - row * 0.02 + r() * 0.07), x + (r() - 0.5) * 0.04, y + h / 2 - 0.02, z + (r() - 0.5) * 0.07, (r() - 0.5) * 0.14, turn + (r() - 0.5) * 0.24, (r() - 0.5) * 0.2);
  }
  for (const [k, o, w] of [[0.55, 0.62, 0.3], [0.7, -0.7, 0.24], [0.64, 0.95, 0.2], [0.2, 0.6, 0.26], [1.01, 0.5, 0.34]]) { const [x, z] = yardAt(k); lay(stones, yardStone(r, w, w * 0.6, w * 0.8), x + Math.sin(turn) * o, w * 0.17, z + Math.cos(turn) * o, r() * 0.3, r() * 6, r() * 0.3); } // what has come down
  mesh(mergeAll(stones), scanMaterial('#6d675b', 'stone', 0.8, { roughness: 0.95 }), 0, 0, 0, all); mesh(mergeAll(moss), scanMaterial('#59603a', 'stone', 0.8, { roughness: 1 }), 0, 0, 0, all);
  const wood = [], box = (x, y, z, w, h, d, rx, ry, rz) => lay(wood, new THREE.BoxGeometry(w, h, d).toNonIndexed(), x, y, z, rx, ry, rz), [gx, gz] = FWALL.gate;
  box(gx, 0.62, gz, 0.15, 1.3, 0.15, 0.03, 0.3, -0.05); box(b[0] + 0.32, 0.56, b[1], 0.15, 1.2, 0.15, -0.04, 0.1, 0.07); for (const o of [0, 0.2, 0.41, 0.6]) box(gx + 0.5 - o * 0.15, 0.05 + o * 0.03, gz - 1.15 + o, 2.1, 0.03, 0.12, 0.02, 0.24, 0.02); box(gx + 0.44, 0.1, gz - 0.85, 0.1, 0.03, 0.9, 0.02, 0.24, 0.02); // the leaf of the gate has lain in the grass for years
  mesh(mergeAll(wood), scanMaterial('#8a7a64', 'planks', 0.9, { roughness: 0.95 }), 0, 0, 0, all);
  const straw = [], cord = [], [L, H, D] = FWALL.straw; for (const [x, z, t, many] of FWALL.bales) for (let i = 0; i < many; i++) {
    const q = t + (i ? 0.12 : 0), y = i * H, cx = Math.cos(q), sx = Math.sin(q), at = (u, v) => [x + cx * u + sx * v, z - sx * u + cx * v], g = new THREE.BoxGeometry(L, H, D, 9, 5, 6).toNonIndexed(), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const X = P.getX(k), Y = P.getY(k), Z = P.getZ(k), n = 0.018 * Math.sin(X * 23 + Y * 17 + i) * Math.cos(Z * 29 - X * 11) - 0.03 * Math.pow(Math.max(Math.abs(X) / (L / 2) + Math.abs(Y) / (H / 2) - 1.55, 0) / 0.45, 2) - 0.022 * Math.exp(-Math.pow((Math.abs(X) - L * 0.24) / 0.035, 2)); P.setXYZ(k, X + Math.sign(X) * n, Y + (Y > 0 ? n : 0), Z + Math.sign(Z) * n); }
    g.computeVertexNormals(); lay(straw, g, x, y + H / 2, z, 0, q, 0);
    for (let k = 0; k < 420; k++) { const f = Math.floor(r() * 5), u = (r() - 0.5) * L, v = (r() - 0.5) * D, w = (r() - 0.5) * H, p = f < 2 ? [u, H * 0.5 * (f || i === many - 1 ? 1 : 0.9), v] : f < 4 ? [u, w, (f - 2.5) * D] : [(r() < 0.5 ? -1 : 1) * L / 2, w, v], [X, Z] = at(p[0], p[2]); lay(straw, new THREE.PlaneGeometry(0.006, 0.08 + r() * 0.12).toNonIndexed(), X, y + H / 2 + p[1], Z, (r() - 0.5) * 0.5, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.9); } // loose ends
    for (const u of [-0.24, 0.24]) { const [X, Z] = at(u * L, 0); lay(cord, new THREE.BoxGeometry(0.012, H * 0.985, D * 0.985).toNonIndexed(), X, y + H / 2, Z, 0, q, 0); }
  }
  for (let k = 0; k < 90; k++) { const t = r() * TAU, d = 0.5 + r() * 1.1; lay(straw, new THREE.PlaneGeometry(0.009, 0.14 + r() * 0.1).toNonIndexed(), 28 + Math.cos(t) * d * 1.3, 0.03, 90.9 + Math.sin(t) * d, 1.4 + r() * 0.3, r() * 6, r() * 3); } // and what lies about
  mesh(mergeAll(straw), scanMaterial('#a3823a', 'bark', 0.14, { roughness: 1, side: THREE.DoubleSide }), 0, 0, 0, all); mesh(mergeAll(cord), mat('#5a4630', { rough: 0.9 }), 0, 0, 0, all);
  all.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return all;
}
const yardTop = () => { const [x, z, , many] = FWALL.bales[1]; return [x, z, FWALL.straw[1] * many]; };
function yardNest() { // on the upper bale: a hollow in the straw, and one egg
  const g = new THREE.Group(), [x, z, y] = yardTop(), r = seededRandom(5), ring = []; for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 0.15 + r() * 0.05; ring.push(placed(new THREE.PlaneGeometry(0.012, 0.13).toNonIndexed(), Math.cos(a) * d, 0.02 + r() * 0.05, Math.sin(a) * d, 1.3 + r() * 0.5, r() * 6, r())); }
  mesh(mergeAll(ring), scanMaterial('#a3823a', 'bark', 0.14, { roughness: 1, side: THREE.DoubleSide }), 0, 0, 0, g); const egg = mesh(sphere(0.034, 16, 12), mat('#e8d3b4', { rough: 0.6 }), 0.01, 0.045, 0, g); egg.scale.set(1, 1.28, 1); egg.rotation.z = 1.2; egg.castShadow = true; g.userData.egg = egg; g.position.set(x, y + hillAt(x, z), z); return g;
}

// ---------- The hen, who shows the way ----------
function yardHen() {
  const [x, z] = yardAt(FWALL.low), h = FWALL.hen = { x, z, y: yardHigh(FWALL.low) + 0.01, a: 0.5, ph: 0, peck: 0, t: 0, tx: x, tz: z, s: 1.04, home: [x, z], mood: 'peck', still: true, yard: true, committee: true }; FWALL.stage = 0; FWALL.t = 0;
  if (G.prog.yard) { h.still = false; h.y = 0; h.home = FWALL.home; [h.x, h.z] = h.home; FWALL.stage = 9; } HENS.list.push(h);
}
function henHop(h, x, z, y, up) { const t = (up + Math.sqrt(Math.max(0.1, up * up + 2 * 9 * (h.y - y)))) / 9; h.go = { x0: h.x, z0: h.z, y0: h.y, x, z, y, up, t: 0, d: t }; h.a = Math.atan2(x - h.x, z - h.z); cluck(0.9, 1.2); if (AUDIO.ctx) for (let i = 0; i < 4; i++) noise(0.05, 0.07, 'bandpass', 900, 500, i * 0.07); }
function yardView(dt) { // pictures: also in films
  if (!yardHere() || !R.world) return; if (!FWALL.g || FWALL.of !== R.world) { FWALL.of = R.world; FWALL.g = yardModel(); R.world.add(FWALL.g); FWALL.nest = yardNest(); FWALL.g.add(FWALL.nest); FWALL.hen = null; }
  if (HENS.planet !== 'haven' || !HENS.mesh || G.prologue) return; if (!FWALL.hen || !HENS.list.includes(FWALL.hen)) yardHen(); FWALL.nest.userData.egg.visible = !G.prog.yard;
  const h = FWALL.hen, g = h.go; if (g) { g.t += dt; const k = Math.min(1, g.t / g.d); h.x = mix(g.x0, g.x, k); h.z = mix(g.z0, g.z, k); h.y = Math.max(k < 1 ? 0 : g.y, g.y0 + g.up * g.t - 4.5 * g.t * g.t); h.ph += dt * 30; if (k >= 1) { h.go = null; h.y = g.y; h.ph = 0; puff(h.x * PX, h.z * PX, '#cdb068', 0.1 + g.y); } }
}
{ const was = viewAnomaly; viewAnomaly = function (dt) { was(dt); yardView(dt); }; }
function yardStep(dt) { // the little scene. From jumpStep, so only while one walks.
  if (!yardHere() || G.prologue || G.kart || !FWALL.hen) return; const p = G.player, x = p.x / PX, z = p.y / PX, h = FWALL.hen, [lx, lz] = yardAt(FWALL.low), d = FWALL.near = Math.hypot(x - lx, z - lz); if (d > 16) return;
  const Y = FWALL, [tx, tz, ty] = yardTop(), [bx, bz] = Y.bales[0], before = z > lz; Y.t += dt; if (!before && d < 7) Y.seen += dt; if (h.vy !== undefined) return; // somebody has hit her: she comes down by herself
  if (!Y.stage && d < 6.5) { Y.stage = 1; Y.t = 0; h.a = Math.atan2(x - h.x, z - h.z); cluck(1.1); if (!(G.prog.hops > 2)) lesson('jump', `${K(jumpKey())} to jump \u00b7 hold it longer to jump higher`, 7); }
  if (Y.stage === 1 && (Y.t > 1.6 || d < 2.2)) { Y.stage = 2; Y.t = 0; henHop(h, lx - 0.3, lz - 1.2, 0, 2.6); } // over it, before your eyes
  if (Y.stage === 2 && !h.go && Y.t > 1.5) { Y.stage = 3; Y.t = 0; henHop(h, bx, bz, Y.straw[1], 3.6); }
  if (Y.stage === 3 && !h.go && Y.t > 1.7) { Y.stage = 4; Y.t = 0; henHop(h, tx, tz, ty + 0.02, 3.6); }
  if (Y.stage === 4 && !h.go && h.y < 0.1) { Y.stage = 2; Y.t = -2; } // knocked off: up again
  if (Y.stage === 4 && !h.go) { h.a = lerpAngle(h.a, Math.atan2(x - h.x, z - h.z), Math.min(1, dt * 4)); h.peck = 0; if (Y.t > 4 && d < 9 && !before) { Y.t = 0; cluck(0.7, 0.9); } }
  if (Y.stage < 9 && Math.hypot(x - tx, z - tz) < 0.85 && p.hop > ty - 0.12) { // you are up there: she leaves you the nest
    Y.stage = 9; h.go = null; h.still = false; h.home = FWALL.home; h.y = ty; h.vy = 2.4; h.kx = 1.3; h.kz = 1.2; cluck(1.5, 1.4); burst(h.x * PX, h.z * PX, '#f4f1ea', 8, 1.1); G.prog.yard = 1; const full = G.prog.potions >= ECONOMY.maxPotions; if (full) G.prog.gold += 10; else G.prog.potions++; sfx('pickup'); toast(full ? 'An egg, still warm. Your bag is full of medicine, so you sell it: 10 credits.' : 'An egg, still warm. It is as good as a medkit.', '#f2dcb8', 5500); saveGame();
  }
}
// What the card says on the two guided levels, instead of "Follow the lights". '' = nothing of its own.
function yardSay() {
  if (!yardHere() || !FWALL.hen || FWALL.near > 7.5 || G.kart || G.combatT > 0) return ''; const over = G.player.y / PX < yardAt(FWALL.low)[1] - 0.2, k = K(jumpKey());
  if (!over) return (G.prog.hops || 0) < 6 ? `Press ${k} to jump over the wall` : ''; return !G.prog.yard && FWALL.stage >= 3 && FWALL.seen < 40 ? `Hold ${k} to jump up on the straw` : '';
}
LEADS.h_ruins = Object.assign(LEADS.h_ruins || {}, { now: yardSay });
