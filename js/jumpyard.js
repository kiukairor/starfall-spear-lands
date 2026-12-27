// (Heights here are metres over the ground: the shaders lift every model by the hill under it, js/world.js.)
// The old field wall on the road out of Haven (v0.27): the place where one learns to jump (js/jump.js). A dry stone wall lies across the way to the ruins, worn low where
// everybody climbs it; a gateway stands open beside it, so nobody ever has to jump. A hen of the Committee sits on it, shows how it is done, and guards something behind it.
const FWALL = {
  wall: [[24.1, 93.0], [30.4, 93.4]], low: 0.55, thick: 0.25, gate: [33.2, 93.4], // metres; low: how far along the wall its worn place is (0..1): there the lights of the way run over it
  bales: [[28.75, 91.0, 0.32, 1], [27.5, 90.65, -0.18, 2]], straw: [1.25, 0.5, 0.66], // x, z, turned by, how many on top of one another; one bale: long, high, deep
  home: [28.9, 92.3], push: 0, round: false, g: null, of: null, hen: null, stage: 0, t: 0, seen: 0, near: 99,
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
{ const was = buildWorld; buildWorld = function (planet) { yardSolids(); FWALL.g = null; floorSolids(); FLOOR.g = null; return was(planet); }; }

// ---------- What it looks like ----------
function yardStone(r, w, h, d) { // a field stone: a block that a hundred winters have rounded
  const g = THREE.BufferGeometryUtils.mergeVertices((q => { q.deleteAttribute('uv'); q.deleteAttribute('normal'); return q; })(new THREE.BoxGeometry(2, 2, 2, 3, 3, 3))), P = g.attributes.position, s = Array.from({ length: 6 }, () => r() * TAU);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), l = Math.hypot(x, y, z), k = mix(1, 1.32 / l, 0.55), n = 1 + 0.09 * Math.sin(x * 1.9 + s[0]) * Math.cos(z * 2.3 + s[1]) + 0.07 * Math.sin(y * 2.6 + s[2] + x); P.setXYZ(i, x * k * n * w / 2, y * k * n * h / 2, z * k * n * d / 2); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
// Several colours in one mesh: every mesh is drawn some eight times a picture (shadows, depth, light).
function yardDyed(parts) { return track(THREE.BufferGeometryUtils.mergeBufferGeometries(parts.map(([list, c]) => { const g = mergeAll(list), n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }))); }
const yardStuff = (key, size) => scanMaterial('#ffffff', key, size, { roughness: 0.98, vertexColors: true, side: THREE.DoubleSide });
function yardModel() {
  const r = seededRandom(927), all = new THREE.Group(), stones = [], moss = [], [a, b] = FWALL.wall, len = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = -Math.atan2(b[1] - a[1], b[0] - a[0]), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const lay = (list, g, x, y, z, rx, ry, rz) => { M4.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), one); g.applyMatrix4(M4); list.push(g); };
  for (let row = 0; row < 4; row++) for (let s = (row % 2) * -0.2; s < len;) { // rows of stones, the big ones below, a rough coping on top
    const w = (row ? 0.22 : 0.34) + r() * r() * 0.42, k = clamp((s + w / 2) / len, 0, 1), y = row * 0.19, top = yardHigh(k); s += w * 0.93; if (y > top - 0.06) continue; const last = y + 0.19 > top - 0.06, h = (last ? top - y : 0.2) * (0.94 + r() * 0.16), [x, z] = yardAt(k);
    lay(r() < (last ? 0.4 : 0.12) ? moss : stones, yardStone(r, w, h, 0.42 - row * 0.02 + r() * 0.07), x + (r() - 0.5) * 0.04, y + h / 2 - 0.02, z + (r() - 0.5) * 0.07, (r() - 0.5) * 0.14, turn + (r() - 0.5) * 0.24, (r() - 0.5) * 0.2);
  }
  for (const [k, o, w] of [[0.55, 0.62, 0.3], [0.7, -0.7, 0.24], [0.64, 0.95, 0.2], [0.2, 0.6, 0.26], [1.01, 0.5, 0.34]]) { const [x, z] = yardAt(k); lay(stones, yardStone(r, w, w * 0.6, w * 0.8), x + Math.sin(turn) * o, w * 0.17, z + Math.cos(turn) * o, r() * 0.3, r() * 6, r() * 0.3); } // what has come down
  mesh(yardDyed([[stones, '#5f584d'], [moss, '#4d5036']]), yardStuff('cliff', 0.7), 0, 0, 0, all);
  const wood = [], box = (x, y, z, w, h, d, rx, ry, rz) => lay(wood, new THREE.BoxGeometry(w, h, d).toNonIndexed(), x, y, z, rx, ry, rz), [gx, gz] = FWALL.gate;
  box(gx, 0.62, gz, 0.15, 1.3, 0.15, 0.03, 0.3, -0.05); box(b[0] + 0.32, 0.56, b[1], 0.15, 1.2, 0.15, -0.04, 0.1, 0.07); for (const o of [0, 0.2, 0.41, 0.6]) box(gx + 0.5 - o * 0.15, 0.05 + o * 0.03, gz - 1.15 + o, 2.1, 0.03, 0.12, 0.02, 0.24, 0.02); box(gx + 0.44, 0.1, gz - 0.85, 0.1, 0.03, 0.9, 0.02, 0.24, 0.02); // the leaf of the gate has lain in the grass for years
  const straw = [], cord = [], [L, H, D] = FWALL.straw; for (const [x, z, t, many] of FWALL.bales) for (let i = 0; i < many; i++) {
    const q = t + (i ? 0.12 : 0), y = i * H, cx = Math.cos(q), sx = Math.sin(q), at = (u, v) => [x + cx * u + sx * v, z - sx * u + cx * v], g = new THREE.BoxGeometry(L, H, D, 9, 5, 6).toNonIndexed(), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const X = P.getX(k), Y = P.getY(k), Z = P.getZ(k), n = 0.018 * Math.sin(X * 23 + Y * 17 + i) * Math.cos(Z * 29 - X * 11) - 0.03 * Math.pow(Math.max(Math.abs(X) / (L / 2) + Math.abs(Y) / (H / 2) - 1.55, 0) / 0.45, 2) - 0.022 * Math.exp(-Math.pow((Math.abs(X) - L * 0.24) / 0.035, 2)); P.setXYZ(k, X + Math.sign(X) * n, Y + (Y > 0 ? n : 0), Z + Math.sign(Z) * n); }
    g.computeVertexNormals(); lay(straw, g, x, y + H / 2, z, 0, q, 0);
    for (let k = 0; k < 420; k++) { const f = Math.floor(r() * 5), u = (r() - 0.5) * L, v = (r() - 0.5) * D, w = (r() - 0.5) * H, p = f < 2 ? [u, H * 0.5 * (f || i === many - 1 ? 1 : 0.9), v] : f < 4 ? [u, w, (f - 2.5) * D] : [(r() < 0.5 ? -1 : 1) * L / 2, w, v], [X, Z] = at(p[0], p[2]); lay(straw, new THREE.PlaneGeometry(0.006, 0.08 + r() * 0.12).toNonIndexed(), X, y + H / 2 + p[1], Z, (r() - 0.5) * 0.5, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.9); } // loose ends
    for (const u of [-0.24, 0.24]) { const [X, Z] = at(u * L, 0); lay(cord, new THREE.BoxGeometry(0.012, H * 0.985, D * 0.985).toNonIndexed(), X, y + H / 2, Z, 0, q, 0); }
  }
  for (let k = 0; k < 90; k++) { const t = r() * TAU, d = 0.5 + r() * 1.1; lay(straw, new THREE.PlaneGeometry(0.009, 0.14 + r() * 0.1).toNonIndexed(), 28 + Math.cos(t) * d * 1.3, 0.03, 90.9 + Math.sin(t) * d, 1.4 + r() * 0.3, r() * 6, r() * 3); } // and what lies about
  { const [x, z, y] = yardTop(), r = seededRandom(5); for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 0.15 + r() * 0.05; straw.push(placed(new THREE.PlaneGeometry(0.012, 0.13).toNonIndexed(), Math.cos(a) * d, 0.02 + r() * 0.05, Math.sin(a) * d, 1.3 + r() * 0.5, r() * 6, r()).translate(x, y, z)); } } // the hollow for the egg
  mesh(yardDyed([[straw, '#8d7a4c'], [cord, '#5a4630'], [wood, '#5c4b38']]), yardStuff('bark', 0.14), 0, 0, 0, all);
  all.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return all;
}
const yardTop = () => { const [x, z, , many] = FWALL.bales[1]; return [x, z, FWALL.straw[1] * many]; };
function yardNest() { // on the upper bale: a hollow in the straw, and one egg
  const g = new THREE.Group(), [x, z, y] = yardTop(); const egg = mesh(sphere(0.034, 16, 12), mat('#e8d3b4', { rough: 0.6 }), 0.01, 0.045, 0, g); egg.scale.set(1, 1.28, 1); egg.rotation.z = 1.2; egg.castShadow = false; g.userData.egg = egg; g.position.set(x, y, z); return g;
}

// ---------- The hen, who shows the way ----------
function yardHen() {
  const [x, z] = yardAt(FWALL.low), h = FWALL.hen = { x, z, y: yardHigh(FWALL.low) + 0.01, a: 0.5, ph: 0, peck: 0, t: 0, tx: x, tz: z, s: 1.04, home: [x, z], mood: 'peck', still: true, yard: true, committee: true }; FWALL.stage = 0; FWALL.t = 0;
  if (G.prog.yard) { h.still = false; h.y = 0; h.home = FWALL.home; [h.x, h.z] = h.home; FWALL.stage = 9; } HENS.list.push(h);
}
function henHop(h, x, z, y, up) { const t = (up + Math.sqrt(Math.max(0.1, up * up + 2 * 9 * (h.y - y)))) / 9; h.go = { x0: h.x, z0: h.z, y0: h.y, x, z, y, up, t: 0, d: t }; h.a = Math.atan2(x - h.x, z - h.z); cluck(0.9, 1.2); if (AUDIO.ctx) for (let i = 0; i < 4; i++) noise(0.05, 0.07, 'bandpass', 900, 500, i * 0.07); }
// No bush in the open gateway: it must look as open as it is.
function yardOpen() { const x = (FWALL.gate[0] + FWALL.wall[1][0] + 0.32) / 2, z = FWALL.wall[1][1]; for (const d of R.decor || []) if (d.kind === 'bush' || d.kind === 'fern') for (let o = 12; o < d.items.length * 16; o += 16) if (d.mats[o + 1] > -300 && Math.abs(d.mats[o] - x) < 1.7 && d.mats[o + 2] < z + 1.5 && d.mats[o + 2] > z - 5) { d.mats[o + 1] -= 600; (FWALL.gone = FWALL.gone || []).push([d.kind, +d.mats[o].toFixed(1), +d.mats[o + 2].toFixed(1)]); } LAND.seenFrom = null; }
function yardView(dt) { // pictures: also in films
  if (!yardHere() || !R.world) return; if (!FWALL.g || FWALL.of !== R.world) { FWALL.of = R.world; FWALL.g = yardModel(); R.world.add(FWALL.g); FWALL.nest = yardNest(); FWALL.g.add(FWALL.nest); FWALL.hen = null; yardOpen(); }
  { const p = G.player; FWALL.g.visible = !p || !!G.cine || Math.hypot(p.x / PX - FWALL.wall[1][0], p.y / PX - FWALL.wall[1][1]) < 80; }
  if (HENS.planet !== 'haven' || !HENS.mesh || G.prologue) return; if (!FWALL.hen || !HENS.list.includes(FWALL.hen)) yardHen(); FWALL.nest.userData.egg.visible = !G.prog.yard;
  const h = FWALL.hen, g = h.go; if (g) { g.t += dt; const k = Math.min(1, g.t / g.d); h.x = mix(g.x0, g.x, k); h.z = mix(g.z0, g.z, k); h.y = Math.max(k < 1 ? 0 : g.y, g.y0 + g.up * g.t - 4.5 * g.t * g.t); h.ph += dt * 30; if (k >= 1) { h.go = null; h.y = g.y; h.ph = 0; puff(h.x * PX, h.z * PX, '#cdb068', 0.1 + g.y); } }
}
{ const was = viewAnomaly; viewAnomaly = function (dt) { was(dt); yardView(dt); floorView(dt); }; }
// Nobody has to jump here: whoever keeps running straight at the wall goes along it after a second, to the open gateway. And who has walked round it is not told any more how to get over it.
function yardAlong(p, dt) {
  const Y = FWALL, x = p.x / PX, z = p.y / PX, [a, b] = Y.wall, end = b[0] + 0.32, zw = mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)), side = z > zw ? 1 : -1, m = moveIntent(p); if (Math.abs(z - zw) < 0.3 && x > end && !p.air && !(p.hop > 0.05)) Y.round = true;
  const at = !p.air && !(p.hop > 0.05) && !(p.dashT > 0) && x > a[0] - 0.2 && x < end + 0.56 && Math.abs(z - zw) < 0.74 && m.y * side < -0.5 * Math.hypot(m.x, m.y); Y.push = at ? Y.push + dt : 0; if (Y.push > 1) p.x += 1.9 * PX * dt;
}
function yardStep(dt) { // the little scene. From jumpStep, so only while one walks.
  if (!yardHere() || G.prologue || G.kart || !FWALL.hen) return; const p = G.player, x = p.x / PX, z = p.y / PX, h = FWALL.hen, [lx, lz] = yardAt(FWALL.low), d = FWALL.near = Math.hypot(x - lx, z - lz); if (d > 16) { FWALL.round = false; return; } yardAlong(p, dt);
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
  if (!yardHere() || !FWALL.hen || FWALL.near > 7.5 || FWALL.round || G.kart || G.combatT > 0) return ''; const over = G.player.y / PX < yardAt(FWALL.low)[1] - 0.2, k = K(jumpKey());
  if (!over) return (G.prog.hops || 0) < 6 ? `Press ${k} to jump over the wall` : ''; return !G.prog.yard && FWALL.stage >= 3 && FWALL.seen < 40 ? `Hold ${k} to jump up on the straw` : '';
}
LEADS.h_ruins = Object.assign(LEADS.h_ruins || {}, { now: yardSay });
// While a ring runs along the ground, and already while a boss lifts its foot for it, the card says what helps. Not for the blink of an eye only: long enough to be read.
const RING = { until: 0 };
{ const s = SIGNATURES.stomp, was = s.tell; s.tell = (e, a, T) => { was(e, a, T); RING.until = G.time + T + 2.2; }; }
function ringSay() {
  if (!guided() || G.kart || !G.player) return ''; if (RING.until > G.time + 9) RING.until = 0; if (G.hazards.some(h => h.kind === 'wave' && !h.hit && h.t >= 0 && !h.fading)) RING.until = Math.max(RING.until, G.time + 0.8);
  return RING.until > G.time ? `${K(jumpKey())} jumps over the ring` : '';
}
{ const was = leadNow; leadNow = s => ringSay() || was(s); }
{ const was = stepProgressText; stepProgressText = s => (guided() && !G.prologue && (ringSay() || s.id === 'h_ruins' && yardSay()) ? '' : was(s)); } // (0/4) are the machines: not behind a line that teaches the jump

// ---------- Pyra: "The Floor Is Lava" ----------
// Beside the way from the ship to the camp lies a pond of lava with six stumps of basalt in it. Nobody has to cross it. Each stone you land on begins to glow and to ring, one step higher
// every time; all six in a row, without a foot on the ground between, and the box on the middle one opens. The lava costs what lava costs everywhere on Pyra.
const FLOOR = { x: 22.5, z: 118.5, r: 3.35, stones: [], lit: 0, on: -1, g: null, of: null, told: false, box: null, open: 0, near: 99 };
{ const S = [[0, 0, 0.74, 0.5]]; for (let i = 0; i < 5; i++) { const a = 0.35 + i / 5 * TAU; S.push([Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0.64, 0.36 + (i % 3) * 0.05]); } FLOOR.stones = S.map(([x, z, r, top], i) => ({ x: FLOOR.x + x, z: FLOOR.z + z, r, top, i, lit: false, k: 0 })); }
const floorHere = () => !!G.planet && G.planet.id === 'pyra', FLOOR_NOTES = [262, 311, 349, 392, 466, 523];
function floorSolids() {
  if (!floorHere()) return; const F = FLOOR, X = F.x * PX, Y = F.z * PX, z = zoneAt(X, Y), out = o => dist(o.x, o.y, X, Y) < (F.r + 0.7) * PX;
  if (!z.hazards.some(h => h.pond)) { z.hazards.push({ x: X, y: Y, r: (F.r - 0.12) * PX, kind: 'lava', depth: 0, pond: true }); z.decorItems = z.decorItems.filter(d => !out(d)); z.colliders = z.colliders.filter(c => !out(c)); }
  for (const L of colliderGrid.values()) for (let i = L.length; i--;) if (out(L[i])) L.splice(i, 1);
  for (const s of F.stones) { addCollider({ x: s.x * PX, y: s.z * PX, r: s.r * PX, tall: false, top: s.top, what: 'stone' }); s.lit = false; s.k = 0; } F.lit = 0; F.on = -1; F.told = false;
}
function floorModel() {
  const F = FLOOR, r = seededRandom(41), g = new THREE.Group(), N = 72, pos = [0, 0.03, 0], uv = [0, 0], idx = [], rim = []; g.position.set(F.x, 0, F.z);
  for (let i = 0; i < N; i++) { const a = i / N * TAU, q = F.r + 0.10 * Math.sin(a * 5 + 1) + 0.07 * Math.sin(a * 11 + 2.2); pos.push(Math.cos(a) * q, 0.03, Math.sin(a) * q); uv.push(1, 0); idx.push(0, 1 + (i + 1) % N, 1 + i); }
  const G0 = new THREE.BufferGeometry(); G0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G0.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G0.setIndex(idx); // uv.x: 0 in the middle, 1 at the shore
  const m = new THREE.ShaderMaterial({ uniforms: { T: SC_TIME, S: { value: F.stones.map(s => new THREE.Vector3(s.x, s.z, s.r)) } }, vertexShader: 'varying vec3 vW; varying float vE; void main() { vE = uv.x; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `uniform float T; uniform vec3 S[6]; varying vec3 vW; varying float vE; ${HZ_NOISE}
      void main() { vec2 p = vW.xz * 1.5, q = p + 0.55 * vec2(n2(p * 1.2 + T * 0.05), n2(p * 1.2 + 7.0 - T * 0.04)); float c = n2(q * 1.5 + T * 0.03) * 0.6 + n2(q * 4.0 - T * 0.05) * 0.4, crack = smoothstep(0.105, 0.0, abs(c - 0.5)), near = smoothstep(0.80, 1.0, vE);
        for (int i = 0; i < 6; i++) near = max(near, 0.75 * smoothstep(S[i].z + 0.30, S[i].z - 0.05, distance(vW.xz, S[i].xy))); crack = mix(crack, 1.0, 0.25 * smoothstep(0.55, 0.9, n2(p * 0.7 - T * 0.02))); crack *= 1.0 - 0.75 * near;
        vec3 col = mix(vec3(0.075, 0.022, 0.014), vec3(0.95, 0.2, 0.02), crack) + vec3(1.0, 0.5, 0.1) * pow(crack, 4.0) * 0.9;
        gl_FragColor = vec4(col, 1.0);
        #include <encodings_fragment>
      }` });
  const pond = new THREE.Mesh(track(G0), track(m)); g.add(pond);
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + r() * 0.1, w = 0.24 + r() * 0.34; rim.push(yardStone(r, w, 0.12 + r() * 0.16, w * 0.8).applyMatrix4(new THREE.Matrix4().makeRotationY(-a + r()).setPosition(Math.cos(a) * (F.r + 0.12 + r() * 0.16), 0.03 + r() * 0.03, Math.sin(a) * (F.r + 0.12 + r() * 0.16)))); } // the crust of the shore
  for (const s of F.stones) { const n = s.i ? 7 : 10, R1 = s.r * 0.42; // a bundle of six-sided columns, as basalt breaks
    for (let k = 0; k < n; k++) { const a = k / (n - 1) * TAU + 0.3 * s.i, d = k === n - 1 ? 0 : s.r * 0.62, h = s.top + 0.35 - (k === n - 1 ? 0 : r() * 0.06), q = new THREE.CylinderGeometry(R1 * 0.95, R1 * 1.02, h, 6, 1).toNonIndexed(); q.deleteAttribute('uv'); q.computeVertexNormals(); rim.push(placed(q, s.x - F.x + Math.cos(a) * d, h / 2 - 0.35, s.z - F.z + Math.sin(a) * d, 0, 0.5 + s.i, 0)); } }
  const rock = mesh(mergeAll(rim), scanMaterial('#262222', 'cliff', 0.8, { roughness: 0.9 }), 0, 0, 0, g); rock.castShadow = rock.receiveShadow = true;
  F.glows = F.stones.map(s => { const q = glow('#ffb060', 1.9, s.x - F.x, s.top + 0.12, s.z - F.z, g, 0); q.material = q.material.clone(); return q; }); g.userData.heat = glow('#ff6a20', 7.5, 0, 0.5, 0, g, 0.16);
  const b = F.box = new THREE.Group(), iron = scanMaterial('#4a4038', 'metal', 0.6, { roughness: 0.6, metalness: 0.6 }), wood = scanMaterial('#5a4430', 'planks', 0.7, { roughness: 0.9 }); mesh(new THREE.BoxGeometry(0.44, 0.22, 0.3), wood, 0, 0.11, 0, b); for (const x of [-0.15, 0.15]) mesh(new THREE.BoxGeometry(0.035, 0.232, 0.31), iron, x, 0.112, 0, b);
  const lid = F.lid = new THREE.Group(); lid.position.set(0, 0.22, -0.15); mesh(new THREE.BoxGeometry(0.45, 0.07, 0.31), wood, 0, 0.035, 0.15, lid); for (const x of [-0.15, 0.15]) mesh(new THREE.BoxGeometry(0.036, 0.078, 0.32), iron, x, 0.036, 0.15, lid); b.add(lid); b.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  b.position.set(0.2, F.stones[0].top, -0.3); b.rotation.y = 0.5; g.add(b); F.open = G.prog.floor ? 1 : 0; return g;
}
function floorView(dt) {
  if (!floorHere() || !R.world) return; const F = FLOOR; if (!F.g || F.of !== R.world) { F.of = R.world; F.g = floorModel(); R.world.add(F.g); }
  const p = G.player, far = Math.hypot(p.x / PX - F.x, p.y / PX - F.z) > 70; F.g.visible = !far; if (far) return; F.open += clamp((G.prog.floor ? 1 : 0) - F.open, -dt, dt * 1.6); F.lid.rotation.x = -1.9 * easeIO(clamp(F.open, 0, 1));
  for (const s of F.stones) { s.k = Math.max(s.k - dt * 1.4, s.lit ? 0.42 : 0); F.glows[s.i].material.opacity = s.k * 0.75; }
}
function floorStep(dt) { // from jumpStep
  if (!floorHere() || G.kart) return; const F = FLOOR, p = G.player, x = p.x / PX, z = p.y / PX, d = F.near = Math.hypot(x - F.x, z - F.z); if (d > 12) { if (F.lit) floorOut(false); return; }
  if (!F.told && d < 6.5 && !G.prog.floor && !(G.combatT > 0) && !G.dialogue) { F.told = true; lesson('floor', `The floor is lava. Press ${K(jumpKey())}, and hop on all six stones`, 7); }
  if (p.air) { F.on = -1; return; } const s = p.hop > 0.2 ? F.stones.find(s => Math.hypot(x - s.x, z - s.z) < s.r + 0.14) : null; if (!s) { if (F.lit && !(p.hop > 0.2)) floorOut(d < F.r); return; } if (F.on === s.i) return; F.on = s.i;
  const fresh = !s.lit; s.lit = true; s.k = 1.3; if (fresh) F.lit++; if (canPlay()) for (const [m, v] of [[1, 0.12], [2, 0.05], [3.01, 0.025]]) voice('sine', FLOOR_NOTES[Math.min(5, F.lit - 1)] * m, FLOOR_NOTES[Math.min(5, F.lit - 1)] * m * 0.998, 1.4 / m, v, 0, 0, 0.004); sparks(s.x * PX, s.z * PX, '#ffb060', 7, s.top + 0.1, 0, 0, 0.8);
  if (F.lit === 6 && fresh) { chord([262, 349, 466, 698], 0.09, 0.5); for (const q of F.stones) q.k = 1.6; if (!G.prog.floor) { G.prog.floor = 1; G.prog.gold += 250; if (G.prog.potions < ECONOMY.maxPotions) G.prog.potions++; toast('The box on the middle stone springs open: 250 credits and a medkit.', '#ffc98a', 6000); sfx('pickup'); saveGame(); } else toast('All six. The stones ring.', '#ffc98a', 3000); F.done = true; }
}
function floorOut(burnt) { const F = FLOOR; if (challenge() === CHALLENGE.gentle && !F.done) return; /* on Stargazer what glows goes on glowing */ F.lit = 0; F.on = -1; F.done = false; for (const s of F.stones) s.lit = false; if (burnt && canPlay()) tone('sine', 196, 131, 0.35, 0.06); }

// ---------- Who comes from an older version, or begins on another world ----------
// The first quiet walk with a hero who has never jumped: one line, once. In the first chapter the wall on Haven says it, at a place where one can try it.
const HOPTELL = { t: 0 };
function hopTell(dt) {
  const p = G.player; if (G.prog.hops || G.prologue || G.lessons && G.lessons.jump || G.prog.story.step <= STEP_AT.h_ruins || G.combatT > 0) { HOPTELL.t = 0; return; }
  if (dist(p.x, p.y, HOPTELL.x || 0, HOPTELL.y || 0) > 2 && jumpRefused() === '') HOPTELL.t += dt; HOPTELL.x = p.x; HOPTELL.y = p.y;
  if (HOPTELL.t > 3 && $('lesson').classList.contains('hidden')) lesson('jump', `${K(jumpKey())} to jump \u00b7 hold it longer to jump higher`, 7);
}

// ---------- The Captain's list ----------
R10_EXTRAS.push(
  { tab: 'extras', name: 'Jump over the low wall and the hen, on Haven', go: () => captainGo({ step: STEP_AT.h_ruins, film: () => { captainAt(27.8, 97.8, 0.5); const p = G.player, [x, z] = yardAt(FWALL.low); p.angle = R.cam.yaw = Math.atan2(z * PX - p.y, x * PX - p.x); R.cam.ready = false; } }) },
  { tab: 'extras', name: 'Jump from stone to stone: the floor is lava, on Pyra', go: () => captainGo({ step: STEP_AT.p_camp, film: () => captainAt(FLOOR.x, FLOOR.z, 5.6) }) },
  { tab: 'extras', name: 'Jump over the waves of the Scrap Titan, on Haven', go: () => captainGo({ step: STEP_AT.h_titan }) },
);
