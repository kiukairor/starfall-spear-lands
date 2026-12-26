// Haven, with a dragon and without a ship: the landing in the meadow, the building site on the pad, the night in which everybody
// builds, and the moment ARIA wakes up in the new Lumen. Finding the wrench at the bottom of the pond belongs to js/dive.js.

const HC = { yard: null, world: null, crew: [], film: false };
const MEADOW = { x: 26.5, z: 113.6 }; // south of the colony, where there is room for four wings

// ---------- The new Lumen ----------

// The one place where a ship is made for showing: the old one until the build night, the mended one from then on.
function makeLumen(mended = newLumen()) { return NS.g ? makeNewShip(mended ? 'mended' : 'plain') : makeShipModel(true, 0, mended); }
// Washed, with three bright patches, seams of gold and the lid of a pot. Called by makeShipModel.
const HULL_ROWS = [[4.2, 0.16, 0.08, 0.07, 2, -0.11], [3.0, 0.42, 0.24, 0.17, 2.1, -0.06], [1.6, 0.66, 0.44, 0.3, 2.3, 0], [0.2, 0.86, 0.56, 0.4, 2.6, 0], [-1.3, 0.92, 0.58, 0.42, 2.8, 0], [-2.5, 0.72, 0.46, 0.34, 2.6, 0]];
function hullPoint(z, a, out = 0) { // a point on the old hull: a is the angle round it, 0 to the right, up at a quarter turn
  let i = 0; while (i < HULL_ROWS.length - 2 && z < HULL_ROWS[i + 1][0]) i++; const p = HULL_ROWS[i], q = HULL_ROWS[i + 1], t = clamp((p[0] - z) / (p[0] - q[0]), 0, 1), m = k => mix(p[k], q[k], t), n = 2 / m(4), c = Math.cos(a), s = Math.sin(a);
  return new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), n) * (m(1) + out), Math.sign(s) * Math.pow(Math.abs(s), n) * ((s > 0 ? m(2) : m(3)) + out) + m(5), z);
}
function hullPatch(z0, z1, a0, a1, m, seam, ship) {
  const N = 10, M = 8, pos = [], idx = [], edge = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const v = hullPoint(mix(z0, z1, i / N), mix(a0, a1, j / M), 0.016); pos.push(v.x, v.y, v.z); if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, m, 0, 0, 0, ship);
  for (let i = 0; i <= N; i++) edge.push(hullPoint(mix(z0, z1, i / N), a0, 0.018)); for (let j = 1; j <= M; j++) edge.push(hullPoint(z1, mix(a0, a1, j / M), 0.018)); for (let i = 1; i <= N; i++) edge.push(hullPoint(mix(z1, z0, i / N), a1, 0.018)); for (let j = 1; j < M; j++) edge.push(hullPoint(z0, mix(a1, a0, j / M), 0.018));
  const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true, 'centripetal'), 72, 0.02, 6, true); mesh(t, seam, 0, 0, 0, ship);
}
function mendShip(ship) {
  const D = THREE.DoubleSide, seam = mat('#ffc85a', { rough: 0.25, metal: 0.85, emissive: '#8a5a10' }), paint = c => mat(c, { rough: 0.5, metal: 0.1, side: D });
  hullPatch(2.6, 1.5, 0.12, 0.95, paint('#e2622e'), seam, ship); hullPatch(0.6, -0.9, 2.15, 2.95, paint('#3f9a92'), seam, ship); hullPatch(-1.4, -2.3, 0.5, 1.45, paint('#e8b63a'), seam, ship);
  const ringAt = z => { const l = []; for (let i = 0; i < 40; i++) l.push(hullPoint(z, i / 40 * TAU + 0.02, 0.012)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, true, 'centripetal'), 80, 0.017, 6, true), seam, 0, 0, 0, ship); }; ringAt(1.05); ringAt(-1.15);
  // The lid of the best soup pot on Haven, riveted on.
  const at = hullPoint(1.9, 0.62, 0.0), lid = new THREE.Group(), tin = mat('#d8dde2', { rough: 0.28, metal: 0.85 }); lid.position.copy(at); lid.rotation.set(0, 0, 0.62 - Math.PI / 2 + 0.12); ship.add(lid);
  mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.035, 26), tin, 0, 0.035, 0, lid); mesh(new THREE.SphereGeometry(0.26, 22, 8, 0, TAU, 0, 1.0).scale(1, 0.42, 1), tin, 0, 0.0, 0, lid); mesh(new THREE.TorusGeometry(0.285, 0.014, 6, 30).rotateX(Math.PI / 2), seam, 0, 0.03, 0, lid); mesh(new THREE.SphereGeometry(0.055, 12, 10), mat('#3a2418', { rough: 0.6 }), 0, 0.16, 0, lid);
}

// ---------- The building site ----------

const yardOn = () => padEmpty() && G.planet.id === 'haven';
function yardSkeleton() { // ribs on trestles, a keel, plates in heaps: the drawing of a ship, in wood and steel
  const g = new THREE.Group(), steel = mat('#8a9098', { rough: 0.45, metal: 0.6 }), wood = mat('#8a6238', { rough: 0.9, tex: 'wood' }), plate = mat('#c8bfae', { rough: 0.6, metal: 0.2 }), rope = mat('#d8c49a', { rough: 1 }), B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const S = new THREE.Group(); S.position.y = 1.55; g.add(S);
  if (NS.g) { // the ship they are going to build: ribs, a keel, and on each side a hoop of bent wood
    S.position.y = 1.2; const line = (l, m, r) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, false, 'centripetal'), l.length * 3, r, 6), m, 0, 0, 0, S), both = (l, m, r) => { line(l, m, r); line(l.map(v => new THREE.Vector3(-v.x, v.y, v.z)), m, r); };
    [3.9, 3.2, 2.5, 1.8, 1.1, 0.4, -0.3, -1.0, -1.7, -2.4, -3.0].forEach((z, i) => { for (const l of shipRibs(z)) both(l, i % 3 === 1 ? wood : steel, 0.026); }); both(shipHoop(), wood, 0.05); mesh(B(0.12, 0.1, 6.9), steel, 0, -0.42, 0.5, S);
  } else {
  mesh(B(0.14, 0.12, 6.6), steel, 0, -0.36, 0.3, S); for (const y of [0.1, 0.42]) for (const s of [-1, 1]) mesh(B(0.05, 0.05, 4.4), steel, s * (0.8 - y * 0.5), y, -0.5, S);
  for (const z of [3.0, 2.1, 1.2, 0.3, -0.6, -1.5, -2.4]) { const l = []; for (let i = 0; i < 28; i++) l.push(hullPoint(z, i / 28 * TAU + 0.05, -0.02)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, true, 'centripetal'), 56, 0.035, 6, true), z > 1 || z < -2 ? wood : steel, 0, 0, 0, S); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const b = mesh(B(3.3, 0.05, 0.09), wood, s * 2.35, -0.18, 0.7 - i * 0.75, S); b.rotation.z = s * -0.1; b.rotation.y = s * -0.24; } mesh(B(0.07, 0.07, 1.9), wood, s * 3.7, -0.36, 0.2, S); }
  }
  for (const z of [2.2, -0.2, -2.2]) { mesh(B(2.6, 0.12, 0.14), wood, 0, NS.g ? 0.72 : 1.06, z, g); for (const s of [-1, 1]) for (const q of [-1, 1]) { const l = mesh(B(0.09, 1.12, 0.09), wood, s * 1.15 + q * 0.16, 0.55, z + q * 0.16, g); l.rotation.z = q * -0.26 * s; l.rotation.x = q * 0.2; } }
  // Heaps, crates, a ladder that leans on nothing much.
  const rnd = seededRandom(4); for (let i = 0; i < 9; i++) { const p = mesh(B(1.0 + rnd() * 0.7, 0.05, 0.7 + rnd() * 0.5), i % 4 === 1 ? mat('#3f9a92', { rough: 0.5 }) : i % 4 === 3 ? mat('#e2622e', { rough: 0.5 }) : plate, 3.1 + rnd() * 0.5, 0.2 + i * 0.055, 2.6 + rnd() * 0.5, g); p.rotation.y = rnd() * 1.4; }
  for (const [x, z, r] of [[-3.2, 2.9, 0.3], [-3.5, 2.0, 0.9], [-2.9, -2.9, 0.1]]) { const c = mesh(B(0.8, 0.62, 0.8), wood, x, 0.45, z, g); c.rotation.y = r; } mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 20), rope, -3.2, 0.82, 2.9, g).rotation.x = Math.PI / 2;
  const ladder = new THREE.Group(); for (const s of [-1, 1]) mesh(B(0.07, 3.2, 0.07), wood, s * 0.24, 1.6, 0, ladder); for (let i = 0; i < 8; i++) mesh(B(0.46, 0.05, 0.05), wood, 0, 0.35 + i * 0.36, 0, ladder); ladder.position.set(1.75, 0.1, -1.4); ladder.rotation.set(0.0, Math.PI / 2, 0); ladder.rotation.order = 'YXZ'; ladder.rotation.x = -0.36; g.add(ladder);
  for (const [x, z] of [[3.9, -2.4], [-3.9, -0.4], [2.6, 3.9]]) { mesh(cyl(0.035, 0.05, 2.5, 8), steel, x, 1.25, z, g); mesh(new THREE.SphereGeometry(0.13, 12, 10), neon('#ffd08a'), x, 2.52, z, g); glow('#ffb45a', 1.5, x, 2.52, z, g, 0.55); }
  packParts(g); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}
function syncYard() { // called with the pad (js/render3d.js)
  const on = yardOn() && !HC.film; if (!on) { if (HC.yard) HC.yard.visible = false; return; }
  if (!HC.yard || HC.world !== R.world) { HC.world = R.world; HC.yard = yardSkeleton(); const s = shipPos(); HC.yard.position.set(s.x / PX, 0.08, s.y / PX); HC.yard.rotation.y = -0.6; R.world.add(HC.yard); }
  HC.yard.visible = true;
}

// ---------- Coming home ----------

function rideLanded() {
  loadPlanet('haven'); R.cam.ready = false; G.warping = false; G.landT = 0; G.flightLog = null; G.clock = DAY_CYCLE.duskStart - 14; G.wasNight = false;
  const p = G.player, done = () => { DG.film = false; R.heroHide = false; R.handsFree = false; RID.seat = null; if (RID.hero) RID.hero.removeFromParent(); KN.lampFilm = null; HENS.list.forEach(h => { h.still = false; h.walk = 0; h.t = 1; }); p.x = (MEADOW.x + 7) * PX; p.y = (MEADOW.z + 5.9) * PX; p.angle = R.cam.yaw = Math.atan2(105.8 - p.y / PX, 30.2 - p.x / PX); R.cam.ready = false; DG.bed = null; dragonTo('sleep', { x: MEADOW.x, z: MEADOW.z, y: 0, a: HC.landA || 0, k: 1 }); DG.bed = [MEADOW.x, MEADOW.z, HC.landA || 0]; HC.home = true; startMusic(); completeStep(); saveGame(); remark(['mira', 'It is not sleeping in the barn. Tobi, tell it. It is not sleeping in the barn.']); };
  if (!DG.view) { done(); return; }
  landingAtHome(done);
}
function landingAtHome(done) {
  const h = rideHero(), V3 = THREE.Vector3, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, y = (x, z) => terrainY(x, z), p = G.player;
  const roof = new V3(35.1, 4.7, 96.0), tobi = makeHumanoid(Object.assign({ weapon: 'none' }, NPCS.find(n => n.id === 'tobi').model)); tobi.position.copy(roof); R.scene.add(tobi);
  const P0 = new V3(96, 47, 172), P1 = new V3(64, 25, 137), P2 = new V3(37.5, 11.5, 98.5), P3 = new V3(24, 15, 84), P4 = new V3(39, 9, 101), E = new V3(MEADOW.x, 0, MEADOW.z), wayIn = new THREE.CatmullRomCurve3([P0, P1, P2, P3]), v = new V3(), w = new V3(); let last = null;
  const face = (yaw, pitch, roll) => { DG.a = yaw; DG.pitch = pitch; DG.roll = roll; }, fly = (a, b, k, hk = 0) => { v.lerpVectors(a, b, k); DG.x = v.x; DG.z = v.z; DG.y = Math.max(0, v.y + hk); }, along = (t, bank) => { wayIn.getPoint(t, v); wayIn.getTangent(t, w); DG.x = v.x; DG.z = v.z; DG.y = v.y; face(Math.atan2(w.x, w.z), clamp(-w.y, -0.5, 0.5) * 0.7, bank); };
  HC.landA = Math.atan2(E.x - P4.x, E.z - P4.z);
  DG.film = true; dragonTo('film', { x: P0.x, z: P0.z, y: P0.y, a: 0, k: 1 }); dragonClip('fly', false, 0); R.scene.add(h); h.visible = true; R.heroHide = true; R.handsFree = true; RID.seat = seatRider; if (R.aria) R.aria.visible = false;
  p.x = (MEADOW.x + 7) * PX; p.y = (MEADOW.z + 5.9) * PX; p.angle = Math.atan2(105.8 - p.y / PX, 30.2 - p.x / PX); G.enemies = G.enemies.filter(e => Math.hypot(e.x / PX - MEADOW.x, e.y / PX - MEADOW.z) > 30); if (HENS.planet !== 'haven' || !HENS.list.length) setHens();
  const hens = HENS.list.filter(q => q.committee); hens.forEach((q, i) => { q.still = true; q.x = MEADOW.x + 0.5 - i * 0.75; q.z = MEADOW.z + 0.4 + (i % 2) * 0.7; q.a = i * 2; q.ph = 0; q.y = 0; });
  const tick = (f) => (t, dt) => { f(t, dt); if (tobi.visible) { const s = G.time * 1; animateHuman(tobi, { speed: 0, clip: 'Idle_Loop' }, SC_TIME.value); tobi.position.y = roof.y + Math.abs(Math.sin(SC_TIME.value * 5.2)) * 0.32; tobi.rotation.y = Math.atan2(DG.x - roof.x, DG.z - roof.z); tobi.updateMatrixWorld(true); for (const i of [0, 1]) aimArm(tobi, i, new V3((i ? 1 : -1) * (0.5 + 0.35 * Math.sin(SC_TIME.value * 10.4 + i * 1.2)), 2.7, 0.15).applyMatrix4(tobi.matrixWorld)); } };
  const back = filmClears([[25.2, 121.8, 4.5], [25.6, 118, 3.5]]), clear = () => { back(); tobi.removeFromParent(); freeMade(tobi); nightfall(0); cloudWhite(0); done(); };
  playCine([
    // Down out of the evening, on wings.
    { dur: 6.2, fov: 58, title: 'Haven', cap: 'Home, at supper time', start: () => { if (AUDIO.ctx && NATURE.out) hiss(6, 0.3, 'bandpass', 260, 700, 0, 0, 0.6); }, tick: tick(t => { along(0.02 + t * 0.44, Math.sin(t * 5) * 0.12); DG.pace = 0.8; }),
      at: (t, pos, look) => { wayIn.getTangent(0.02 + t * 0.44, w); const b = Math.sin(t * 1.8) * 3; pos.set(DG.x - w.x * 13 + w.z * (3 + b), DG.y + hillAt(DG.x, DG.z) + 5.2 - t * 1.2, DG.z - w.z * 13 - w.x * (3 + b)); look.set(DG.x + w.x * 12, DG.y + hillAt(DG.x, DG.z) + 0.5 - t, DG.z + w.z * 12); } },
    // Somebody has been standing on the roof all day.
    { dur: 4.2, fov: 46, tick: tick(t => { along(0.42 + t * 0.44, -0.15); DG.pace = 1.1; if (t > 0.5) at('over', () => { sfx('rushUp', 0.5); shakeCamera(7); }); }),
      at: (t, pos, look) => { const g = y(roof.x, roof.z), k = easeIO(t); pos.set(roof.x - 1.9 - k * 0.3, g + roof.y + 1.35, roof.z - 2.7 - k * 0.4); wayIn.getPoint(clamp(0.42 + t * 0.44, 0, 0.62), v); look.set(mix(roof.x + 1.2, v.x, 0.32), mix(g + roof.y + 1.7, v.y + hillAt(v.x, v.z), 0.4), mix(roof.z + 2, v.z, 0.32)); } },
    // He lands the way he always lands. The Committee leaves.
    { dur: 5.2, fov: 62, start: () => { tobi.visible = false; dragonClip('fly', false, 0); }, tick: tick((t, dt) => {
      const s = t * 5.2, T = 1.55; if (s < T) { const k = s / T; fly(P4, E, k, Math.sin(k * Math.PI) * 2.2); face(HC.landA, 0.25 - k * 0.5, 0.12 * (1 - k)); if (s > T - 0.5) at('land', () => dragonClip('land', true, 0.15)); } else {
        at('hit', () => { shakeCamera(28); sfx('impact', 1); sfx('thump', 1); shockwave(E.x * PX, E.z * PX, 1.4); burst(E.x * PX, E.z * PX, '#8a9a5a', 60, 0.8); burst(E.x * PX, E.z * PX, '#6a5238', 50, 0.6); for (let i = 0; i < 6; i++) setTimeout(() => cluck(1.4, 1 + Math.random() * 0.6), i * 110); });
        const k = clamp((s - T) / 0.9, 0, 1); DG.x = E.x + Math.sin(HC.landA) * 1.4 * (1 - Math.pow(1 - k, 3)) - Math.sin(HC.landA) * 1.4; DG.z = E.z + Math.cos(HC.landA) * 1.4 * (1 - Math.pow(1 - k, 3)) - Math.cos(HC.landA) * 1.4; DG.y = Math.abs(Math.sin(k * Math.PI * 1.5)) * 0.5 * (1 - k); face(HC.landA, 0.16 * (1 - k), 0); if (s > T + 1.4) at('proud', () => dragonClip('happy', true, 0.3)); }
      const run = clamp((s - T + 0.12) * 5.4, 0, 60); hens.forEach((q, i) => { if (run <= 0) { q.peck = Math.max(0, Math.sin(s * 9 + i * 2)); return; } if (q.sx === undefined) { q.sx = q.x; q.sz = q.z; } const c = clamp(run / 3 - i * 0.12, 0, 1), lx = 24.4 - i * 0.12, lz = 118.4, d = Math.max(0, run - 2.5 - i * 0.75); q.peck = 0; q.x = mix(q.sx, lx, c) - 0.5 * d; q.z = mix(q.sz, lz, c) + 0.8 * d; q.a = Math.atan2(-0.4, 0.9); q.ph += dt * 26; }); drawHens(); }),
      at: (t, pos, look) => { const g = y(E.x, E.z), k = easeIO(t), cx = 25.4 - k * 0.5, cz = 121.6 + k * 0.5; pos.set(cx, Math.max(g + 0.9 + k * 0.3, y(cx, cz) + 0.6), cz); look.set(mix(30, E.x - 0.8, clamp(t * 3, 0, 1)), mix(g + 6, g + 2.7, clamp(t * 3.2, 0, 1)), mix(107, E.z, clamp(t * 3, 0, 1))); }, end: () => { hens.forEach(q => { delete q.sx; delete q.sz; }); } },
    // And in your hand it is dark.
    { dur: 3.8, fov: 37, start: () => { h.visible = false; RID.seat = null; R.heroHide = false; dragonClip('idle', false, 0.3); DG.x = E.x; DG.z = E.z; DG.y = 0; DG.pitch = DG.roll = 0; scoreHush(5); }, tick: tick(() => { const c = Math.cos(p.angle), s = Math.sin(p.angle), px = p.x / PX, pz = p.y / PX; KN.lampFilm = { x: px + c * 0.52 + s * 0.12, y: y(px, pz) + 1.18, z: pz + s * 0.52 - c * 0.12, s: 1.25, n: 0 }; }),
      at: (t, pos, look) => { const c = Math.cos(p.angle), s = Math.sin(p.angle), px = p.x / PX, pz = p.y / PX, k = easeIO(t), g = y(px, pz); pos.set(px + c * (1.75 - k * 0.2) + s * 1.0, g + 1.52, pz + s * (1.75 - k * 0.2) - c * 1.0); look.set(px + c * 0.3, g + 1.4, pz + s * 0.3); }, end: () => { KN.lampFilm = null; } },
  ], clear, { rare: true });
}

// ---------- The night everybody built ----------

OWN_STEPS.h_lumen = {
  at: () => npcPos(NPCS.find(n => n.id === 'tobi')), hint: () => `Walk up to Tobi, and press ${K('e')}.`,
  begin() { HC.asked = false; }, step() {},
  talk(id) { if (id !== 'tobi') return false; buildNight(() => completeStep()); return true; },
  skip() { completeStep(); },
};
const HC_CREW = 'tobi:plate mira:pot brann:beam kiri:crate zara:plate oren:coil'.split(' ').map(q => q.split(':')); // who carries what
function crewLoad(kind) { // what somebody carries, in front of the chest
  const g = new THREE.Group(), wood = mat('#8a6238', { rough: 0.9, tex: 'wood' });
  if (kind === 'pot') { const c = mat('#b8643a', { rough: 0.35, metal: 0.7 }); mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.3, 24), c, 0, 0, 0, g); mesh(new THREE.TorusGeometry(0.25, 0.018, 8, 28).rotateX(Math.PI / 2), c, 0, 0.15, 0, g); for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 16), c, s * 0.28, 0.05, 0, g); mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 24), mat('#d8dde2', { rough: 0.28, metal: 0.85 }), 0, 0.17, 0, g); mesh(new THREE.SphereGeometry(0.04, 10, 8), mat('#3a2418'), 0, 0.21, 0, g); }
  else if (kind === 'beam') { mesh(new THREE.BoxGeometry(2.4, 0.14, 0.14), wood, 0, 0.35, -0.3, g); }
  else if (kind === 'crate') { mesh(new THREE.BoxGeometry(0.5, 0.38, 0.4), wood, 0, 0, 0, g); }
  else if (kind === 'coil') { mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 22), mat('#d8c49a', { rough: 1 }), 0, 0, 0, g); }
  else { const q = mesh(new THREE.BoxGeometry(0.95, 0.7, 0.04), mat('#c8bfae', { rough: 0.6, metal: 0.2 }), 0, 0.05, 0.04, g); q.rotation.x = -0.12; }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function dustSheet() { // canvas over something large; k 0 lies on it, 1 is on the ground behind it
  const g = new THREE.PlaneGeometry(9.6, 8.6, 60, 54); g.rotateX(-Math.PI / 2); const P = g.attributes.position, hull = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), ax = Math.abs(x), body = z < 4.3 && z > -3.6 ? 1 : 0, w = 0.95 * Math.pow(clamp(1 - Math.pow((z + 0.6) / 4.9, 2), 0, 1), 0.5); const wing = z < 1.4 && z > -2.6 ? 1.18 - ax * 0.09 : 0, h = Math.max(body && ax < w ? 2.15 - ax * ax * 0.35 : 0, ax < 4.2 ? wing : 0); hull[i] = h; }
  const at = (ix, iz) => hull[clamp(iz, 0, 54) * 61 + clamp(ix, 0, 60)], soft = new Float32Array(P.count); for (let iz = 0; iz <= 54; iz++) for (let ix = 0; ix <= 60; ix++) { let m = 0; for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const d = Math.hypot(a, b) * 0.16; m = Math.max(m, at(ix + a, iz + b) - d * 1.35); } soft[iz * 61 + ix] = Math.max(0.03, m) + 0.05 + 0.03 * Math.sin(ix * 1.1 + Math.sin(iz * 0.5) * 2) + 0.025 * Math.sin(iz * 1.3); }
  for (let i = 0; i < P.count; i++) P.setY(i, soft[i]); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b9ad94', roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.y0 = soft; return m;
}
function pullSheet(m, k) { // it slides off backwards and falls together
  const P = m.geometry.attributes.position, y0 = m.userData.y0; for (let i = 0; i < P.count; i++) { const f = clamp(k * 2.2 - (Math.floor(i / 61) / 54) * 0.6, 0, 1); P.setY(i, y0[i] * (1 - f * 0.92) + Math.sin(f * Math.PI) * 0.7 + 0.04); } P.needsUpdate = true; m.position.z = m.userData.z0 - Math.cos(m.rotation.y) * k * k * 9; m.position.x = m.userData.x0 - Math.sin(m.rotation.y) * k * k * 9; if (k > 0.55) m.geometry.computeVertexNormals();
}
// Before you fly back to the Gate, Mira stands by the ship. She says it once: when you stand there, when you talk to her, or over the radio as you leave.
const ONE_DAY = ['mira', 'She wanted one more day with you, {name}. She has had twelve. That is all it is.'];
const oneDayOpen = () => stepIs('to_pyra2') && !G.prog.story.flags.oneDay;
function oneDaySaid() { G.prog.story.flags.oneDay = true; return ONE_DAY; }
function goodbyePos(n) { if (n.id !== 'mira' || !G.prog || !G.planet || G.planet.id !== 'haven' || !stepIs('to_pyra2')) return null; const s = shipPos(), a = -0.6 + 1.02; return { x: s.x + Math.sin(a) * 6.6 * PX, y: s.y + Math.cos(a) * 6.6 * PX }; }
function stepGoodbye(dt) {
  const v = G.planet.id === 'haven' && stepIs('to_pyra2') && R.npcViews && R.npcViews.find(q => q.npc.id === 'mira'); if (v) { const q = npcPos(v.npc); v.model.position.set(q.x / PX, 0, q.y / PX); }
  if (!oneDayOpen() || G.planet.id !== 'haven' || G.cine || G.dialogue || G.flight || G.warping) return; const q = goodbyePos({ id: 'mira' }), near = q && dist(q.x, q.y, G.player.x, G.player.y) < 11 * PX;
  HC.byeT = near && !GUIDE.want && !remarksBusy() ? (HC.byeT || 0) + dt : 0; if (HC.byeT > 1.2) remark(oneDaySaid());
}
// Captain Raxa's logbook: leather, a hand's breadth, one page with a folded corner. She wrote eleven strokes on it, in rows of five.
function logbook() {
  const g = new THREE.Group(), leather = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.8, emissive: '#24120a' }), W = 0.2, H = 0.27, paper = cityTexture('logbook', 256, 344, (c, w, h) => {
    c.fillStyle = '#d9c9a2'; c.fillRect(0, 0, w, h); const r = seededRandom(11), shade = c.createLinearGradient(0, 0, w, 0); shade.addColorStop(0, 'rgba(60,34,12,.5)'); shade.addColorStop(0.18, 'rgba(60,34,12,0)'); shade.addColorStop(1, 'rgba(60,34,12,.16)'); c.fillStyle = shade; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a1a12'; c.lineCap = 'round'; c.lineWidth = 1.7; for (let i = 0; i < 9; i++) { let x = 30, y = 40 + i * 17; const end = i === 8 ? 120 : 206 + r() * 22; while (x < end) { const word = 12 + r() * 26; c.beginPath(); c.moveTo(x, y); for (let q = x; q < Math.min(x + word, end); q += 3.4) c.lineTo(q, y + (r() - 0.5) * 7); c.stroke(); x += word + 7; } }
    c.lineWidth = 4; for (let i = 0; i < 11; i++) { const g5 = Math.floor(i / 5), k = i % 5, x = 42 + g5 * 66; c.beginPath(); if (k < 4) { c.moveTo(x + k * 11, 226 + r() * 5); c.lineTo(x + k * 11 + 2, 268 + r() * 5); } else { c.moveTo(x - 8, 260); c.lineTo(x + 42, 232); } c.stroke(); }
    c.fillStyle = '#b9a67c'; c.beginPath(); c.moveTo(w, h - 52); c.lineTo(w - 52, h); c.lineTo(w - 46, h - 46); c.fill(); c.fillStyle = 'rgba(30,18,10,.9)'; c.beginPath(); c.moveTo(w, h - 52); c.lineTo(w, h); c.lineTo(w - 52, h); c.fill();
  });
  const sheet = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.95 }), edge = mat('#cdbb92', { rough: 1 });
  mesh(new THREE.BoxGeometry(W + 0.012, 0.012, H + 0.012), leather, W / 2, -0.014, 0, g); mesh(new THREE.BoxGeometry(W, 0.022, H), [edge, edge, sheet, edge, edge, edge], W / 2, 0.002, 0, g);
  const lid = new THREE.Group(); lid.position.y = 0.014; mesh(new THREE.BoxGeometry(W + 0.012, 0.01, H + 0.012), leather, W / 2, 0.006, 0, lid); mesh(new THREE.PlaneGeometry(W - 0.01, H - 0.01).rotateX(Math.PI / 2), edge, W / 2, 0, 0, lid); g.add(lid);
  g.scale.setScalar(0.74); g.userData.lid = lid; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function buildNight(done) {
  const s = shipPos(), S = { x: s.x / PX, z: s.y / PX }, y0 = terrainY(S.x, S.z), p = G.player, was = { x: p.x, y: p.y, c: G.clock }, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, yaw = -0.6, V3 = THREE.Vector3;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), L = (a, b) => [S.x + fx * a + rx * b, S.z + fz * a + rz * b]; // a: forward along the ship, b: to its side
  const yard = yardSkeleton(), ship = makeLumen(true), sheet = dustSheet(), body = shipBody(ship.userData.ship), piece = wreckPiece('wingL') || crewLoad('plate'), crew = HC_CREW.map(([id, load]) => { const m = makeHumanoid(Object.assign({ weapon: 'none' }, NPCS.find(n => n.id === id).model)), l = crewLoad(load); R.scene.add(m, l); return { id, m, l, x: 0, z: 0, a: 0, sp: 0, hold: true }; }), who = id => crew.find(c => c.id === id);
  for (const o of [yard, ship]) { o.position.set(S.x, 0, S.z); o.rotation.y = yaw; R.scene.add(o); } yard.position.y = 0.08; sheet.position.set(S.x, 0.1, S.z); sheet.userData.x0 = S.x; sheet.userData.z0 = S.z; sheet.rotation.y = yaw; R.scene.add(sheet); if (!body) piece.scale.set(2.6, 2.2, 2); else { body.glow(0, 0, 0, 0); body.lamps(0); } R.scene.add(piece); ship.visible = sheet.visible = false;
  const lamps = [[2.2, 5.0], [2.0, -4.8], [-3.4, 4.4], [-3.6, -4.2]].map(([a, b]) => { const [x, z] = L(a, b), g = glow('#ffb45a', 5, x, 2.4, z, R.scene, 0.9); g.material = g.material.clone(); return g; });
  const weld = glow('#fff0c0', 1.6, 0, 0, 0, R.scene, 0), zapOn = buddyState().zap === 4 && !!BD.view;
  HC.film = true; DG.film = true; dragonTo('film', { x: S.x, z: S.z + 30, y: 22, a: 0, k: 1 }); BD.mode = zapOn ? 'match' : ''; G.enemies = G.enemies.filter(e => Math.hypot(e.x / PX - S.x, e.y / PX - S.z) > 26); input.keys.clear(); if (R.aria) R.aria.visible = false; scoreCue('ride', { hold: true });
  const stand = (c, a, b, ta, tb) => { [c.x, c.z] = L(a, b); const [tx, tz] = L(ta, tb); c.a = Math.atan2(tx - c.x, tz - c.z); c.sp = 0; };
  const show = (t2, wave) => { for (const c of crew) { c.m.position.set(c.x, 0, c.z); c.m.rotation.y = c.a; animateHuman(c.m, { speed: c.sp, idle: c.talk ? 'Idle_Talking_Loop' : 'Idle_Loop' }, SC_TIME.value); c.l.visible = c.hold && c.m.visible; if (c.hold && c.m.visible) { c.m.updateMatrixWorld(true); for (const i of [0, 1]) aimArm(c.m, i, new V3((i ? 1 : -1) * 0.24, 1.12, 0.6).applyMatrix4(c.m.matrixWorld), 0.95); c.l.position.set(0, 1.18, 0.52).applyMatrix4(c.m.matrixWorld); c.l.rotation.y = c.a; } if (c.point) { c.m.updateMatrixWorld(true); aimArm(c.m, 0, c.point, 1); } } };
  const walk = (c, i, T, speed) => { // round and round between the heap and the ship
    const R0 = 5.4 + (i % 3) * 0.7, w = speed * T / R0 + i * 1.05, a = (i % 2 ? 1 : -1) * w; c.x = S.x + Math.cos(a) * R0; c.z = S.z + Math.sin(a) * R0; const d = i % 2 ? 1 : -1; c.a = Math.atan2(-Math.sin(a) * d, Math.cos(a) * d); c.sp = Math.min(3.4, speed); };
  const hero = (a, b, ta, tb) => { const [x, z] = L(a, b), [tx, tz] = L(ta, tb); p.x = x * PX; p.y = z * PX; p.angle = Math.atan2(tz - z, tx - x); };
  const night = k => { const n = nightAmount(); for (const g of lamps) g.material.opacity = (0.25 + 0.65 * n) * (0.93 + Math.random() * 0.07) * k; };
  // Before dawn. The others are asleep, the ship is under its canvas. Tobi with the logbook, Mira beside him with ARIA's dark light; you are where the camera is.
  // open: the book 0..1, up: he looks at you 0..1, hand: hers on the book 0..1. F(f, r, y): so far in front of him, so far to the side where Mira stands.
  const TB = [5.5, 0.55], TF = [0.985, 0.17], F = (f, r, h) => { const [x, z] = L(TB[0] + TF[0] * f - TF[1] * r, TB[1] + TF[1] * f + TF[0] * r); return new V3(x, y0 + h, z); }, eye = new V3();
  const page = () => { if (HC.book) return; HC.book = logbook(); R.scene.add(HC.book); R.heroHide = true; R.lantern.color.set('#ffb067'); yard.visible = piece.visible = false; ship.visible = false; sheet.visible = true; DG.y = 0; [DG.x, DG.z] = L(-6.4, 3.4); DG.a = yaw + 0.5; dragonClip('idle', false, 0); if (body) body.heat(0); };
  const readPage = (t, open, up, hand, cam, eyes) => { // eyes: seen with Tobi's own eyes, so his head is out of the way
    G.clock = DAY_CYCLE.dawnStart - 4; night(1); weld.material.opacity = 0; const lamp = F(0.95, -0.75, 0); p.x = lamp.x * PX; p.y = lamp.z * PX; for (const c of crew) { c.m.visible = c.id === 'tobi' || c.id === 'mira'; c.hold = c.talk = false; c.point = null; c.sp = 0; }
    const T = who('tobi'), M = who('mira'), B = HC.book, m = F(-0.12, 0.56 - hand * 0.08, 0), f = F(3, 0, 0), o = F(2.4, 0.2, 0); if (!B) return; [T.x, T.z] = L(TB[0], TB[1]); T.a = Math.atan2(f.x - T.x, f.z - T.z); M.x = m.x; M.z = m.z; M.a = Math.atan2(o.x - m.x, o.z - m.z); const skull = T.m.userData.head && T.m.userData.head.parent; if (skull && skull.isBone) skull.scale.setScalar(eyes ? 0.001 : 1); show(t);
    T.m.updateMatrixWorld(true); M.m.updateMatrixWorld(true); B.rotation.set(0.5, T.a + Math.PI, 0, 'YXZ'); B.userData.lid.rotation.z = Math.PI * open * 0.96;
    const lower = (m, i, x, y, z, k = 1) => { const u = m.userData; if (u.elbows && u.hands) swingBone(u.elbows[i].parent, u.hands[i], new V3(x, y, z).applyMatrix4(m.matrixWorld), k); }; // the upper arm hangs, the forearm carries
    for (const i of [0, 1]) lower(T.m, i, (i ? 1 : -1) * (0.09 + 0.06 * open), 1.1, 0.5);
    T.m.updateMatrixWorld(true); const hands = T.m.userData.hands; if (hands) B.position.copy(hands[0].getWorldPosition(new V3())).add(hands[1].getWorldPosition(eye)).multiplyScalar(0.5); else B.position.set(0, 1.08, 0.36).applyMatrix4(T.m.matrixWorld); // the book lies in his hands, wherever they are
    B.updateMatrixWorld(true); B.position.copy(B.localToWorld(eye.set(-0.1 * (1 - open), 0.03, -0.05))); B.updateMatrixWorld(true); lower(M.m, 1, 0.16, 1.2, 0.6); M.m.updateMatrixWorld(true); const l = new V3(0.2, 1.1, 0.4).applyMatrix4(M.m.matrixWorld); if (M.m.userData.hands) M.m.userData.hands[1].getWorldPosition(l); if (hand > 0 && T.m.userData.elbows && M.m.userData.hands) { // her hand on his shoulder
      const near = T.m.userData.elbows.map(e => e.parent.parent.getWorldPosition(new V3())).sort((a, b) => a.distanceTo(M.m.position) - b.distanceTo(M.m.position))[0]; near.y += 0.07; near.addScaledVector(new V3(Math.sin(T.a), 0, Math.cos(T.a)), -0.05);
      const fore = M.m.userData.elbows[0].parent, arm = fore.parent, tip = M.m.userData.hands[0], a = arm.getWorldPosition(new V3()), e = fore.getWorldPosition(new V3()), w = tip.getWorldPosition(new V3()), up2 = a.distanceTo(e), low = e.distanceTo(w), way = near.clone().sub(a), d = clamp(way.length(), 0.05, (up2 + low) * 0.99), q = (up2 * up2 - low * low + d * d) / (2 * d); way.normalize();
      const down = new V3(0, -1, 0).addScaledVector(way, way.y).normalize(); swingBone(arm, fore, a.clone().addScaledVector(way, q).addScaledVector(down, Math.sqrt(Math.max(0, up2 * up2 - q * q))), hand); swingBone(fore, tip, near, hand); }
    eye.lerpVectors(B.position, cam, up); eye.y -= hillAt(eye.x, eye.z) * up; lookTowards(T.m, eye.x, eye.y, eye.z, 1, -1); lookTowards(M.m, mix(B.position.x, T.x, up), mix(B.position.y, 1.3, up), mix(B.position.z, T.z, up), 0.9, -1);
    KN.lampFilm = { x: l.x, y: l.y + 0.13 + hillAt(l.x, l.z), z: l.z, s: 1.3, n: 0 };
  };
  const leavePage = () => { if (HC.book) { HC.book.removeFromParent(); freeMade(HC.book); HC.book = null; } KN.lampFilm = null; R.heroHide = false; R.lantern.color.set('#9fe8ff'); for (const c of crew) { c.m.visible = true; const u = c.m.userData.head; if (u && u.parent && u.parent.isBone) u.parent.scale.setScalar(1); } };
  const back = filmClears([[S.x, S.z, 11], ...[[13, 9, 6], [9, 6, 5], [9, -7, 6], [12, -10, 5]].map(([a, b, r]) => [...L(a, b), r])]);
  const end = () => {
    leavePage(); back(); for (const o of [yard, ship, sheet, piece, weld, ...lamps, ...crew.flatMap(c => [c.m, c.l])]) o.removeFromParent(); sheet.geometry.dispose(); freeMade(yard, ship, ...crew.flatMap(c => [c.m, c.l])); HC.film = false; DG.weld = null; HC.built = G.prog; G.prog.story.flags.newShip = true; DG.film = false; BD.mode = ''; DG.world = null; KN.lampFilm = null; nightfall(0); G.clock = 4; G.wasNight = false; const [x, z] = L(5.4, 3.4); p.x = x * PX; p.y = z * PX; keepOnLand(p); p.angle = R.cam.yaw = Math.atan2(S.z - z, S.x - x); R.cam.ready = false; scoreRelease(); done();
  };
  playCine([
    // Dusk. He brings the first piece.
    { dur: 6.4, fov: 50, start: () => { dragonClip('fly', false, 0); sfx('rushUp', 0.4); hero(3.2, 5.6, 0, 0); }, tick: (t, dt) => {
        G.clock = mix(DAY_CYCLE.duskStart + 4, DAY_CYCLE.nightStart - 2, t); const k = easeIO(clamp(t / 0.72, 0, 1)), [hx, hz] = L(-5.2, 0); DG.x = mix(S.x - 26, hx, k); DG.z = mix(S.z - 34, hz, k); DG.y = mix(25, 0, k) + Math.sin(k * Math.PI) * 2; DG.a = Math.atan2(S.x - DG.x, S.z - DG.z); DG.pitch = 0.18 * (1 - k); DG.pace = 1.3; if (t > 0.64) at('l', () => dragonClip('land', true, 0.2)); if (t > 0.72) at('h', () => { shakeCamera(14); sfx('thump', 0.9); burst(DG.x * PX, DG.z * PX, '#8a7a5a', 40, 0.6); }); if (t > 0.86) at('i', () => dragonClip('idle', false, 0.3));
        piece.visible = true; const drop = clamp((t - 0.66) / 0.08, 0, 1), [qx, qz] = L(-2.4, 3.2); piece.position.set(mix(DG.x + Math.sin(DG.a) * 1.4, qx, drop), mix(DG.y - 0.6, 0.35, drop), mix(DG.z + Math.cos(DG.a) * 1.4, qz, drop)); piece.rotation.set(1.3 * drop, DG.a + 0.4, 0.2);
        crew.forEach((c, i) => { stand(c, [4.6, 3.6, 1.6, 5.4, 2.8, 0.2][i], [4.4, 6.0, 5.6, 1.4, -5.2, -5.6][i], -4, 0); c.hold = i > 1; }); const c = who('tobi'); c.point = new V3(DG.x, DG.y + 1, DG.z); c.talk = true; show(t); night(1); },
      at: (t, pos, look) => { const k = easeIO(t), [x, z] = L(10.6 - k * 1.4, 6.4 - k); pos.set(x, Math.max(y0 + 1.5 + k * 0.3, terrainY(x, z) + 0.9), z); look.set(mix(DG.x, S.x, 0.55), y0 + mix(6.4, 2.2, k), mix(DG.z, S.z, 0.55)); } },
    // Everybody gives what they have.
    { dur: 6.0, fov: 34, start: () => { piece.visible = false; filmSay('mira', 'This was my best soup pot. Now it is a piece of a starship. Mind you bring it back.'); hero(5.2, 1.0, 3, 3); }, tick: (t, dt) => {
        G.clock = mix(DAY_CYCLE.nightStart + 2, DAY_CYCLE.nightStart + 6, t); const m = who('mira'), b = who('tobi'); crew.forEach((c, i) => { if (c !== m && c !== b) walk(c, i, t * 6 + 3, 1.4); }); stand(m, 5.2, 3.0, 6.6, 3.9); stand(b, 6.75, 4.0, 5.2, 3.0); m.hold = t < 0.82; m.talk = false; b.hold = t >= 0.82; b.point = null; b.talk = false; if (t > 0.8) at('give', () => bell(523, 0.35)); b.l.visible = false; show(t); if (b.hold) { const q = m.l; q.visible = true; q.position.set(0, 1.18, 0.52).applyMatrix4(b.m.matrixWorld); q.rotation.y = b.a; b.l.visible = false; } DG.x = L(-5.2, 0)[0]; DG.z = L(-5.2, 0)[1]; DG.y = 0; night(1); },
      at: (t, pos, look) => { const k = easeIO(t), [x, z] = L(7.7 - k * 0.2, 1.1 + k * 0.15), [tx, tz] = L(5.8, 3.5); pos.set(x, y0 + 1.55, z); look.set(tx, y0 + 1.32, tz); } },
    // A very small flame, from a very large dragon. Where he welds, the seam stays gold.
    { dur: 7.0, fov: 36, start: () => { filmSay('tobi', 'Dragon! Weld here. Small flame. SMALL flame!'); yard.visible = false; ship.visible = true; hero(-2.2, 6.6, 0, 2); dragonClip('peek', false, 0.2); }, tick: (t, dt) => {
        G.clock = mix(DAY_CYCLE.nightStart + 8, DAY_CYCLE.nightStart + 16, t); const [dx, dz] = L(0.6, -5.4); DG.x = dx; DG.z = dz; DG.y = 0; DG.a = Math.atan2(S.x + fx * 0.6 - dx, S.z + fz * 0.6 - dz); const big = t > 0.24 && t < 0.34; if (big) at('big', () => { flashLight(S.x * PX, S.z * PX, '#ffb040', 30); sfx('boom', 0.5); shakeCamera(7); dragonRoar(0.4); }); const [wx, wz] = L(-0.2 + t * 1.4, -0.98); weld.position.set(wx, body ? 1.6 : 1.95, wz); if (body) body.heat(t < 0.24 ? 0 : t < 0.9 ? 1 : 1 - (t - 0.9) * 5); const on = big ? 3.2 : t > 0.42 && t < 0.9 ? 0.8 + Math.random() * 0.5 : 0; weld.material.opacity = Math.min(1, on); DG.weld = on ? { x: wx, y: body ? 1.6 : 1.95, z: wz, w: big ? 1.5 : 0.12 + Math.random() * 0.05 } : null; weld.scale.setScalar(0.6 + on * 0.9); if (on && Math.random() < 0.7) sparks(wx * PX, wz * PX, '#ff9a30', big ? 26 : 9, body ? 1.6 : 1.95, rx * -0.6, rz * -0.6, big ? 1.5 : 0.8, 0.34); if (t > 0.42) at('w', () => { if (AUDIO.ctx && NATURE.out) hiss(3.2, 0.22, 'bandpass', 3200, 4200, 0, 0, 3); });
        crew.forEach((c, i) => walk(c, i, t * 7 + 12, 1.4)); const b = who('tobi'); stand(b, 2.9, -2.6, 0.4, -1); b.hold = false; b.talk = true; b.point = new V3(wx, 1.9, wz); if (big) { b.x += fx * 0.5; b.z += fz * 0.5; } who('mira').hold = false; show(t); night(1); lamps[1].material.opacity = 0; /* it hangs right in front of the camera */ },
      at: (t, pos, look) => { const k = easeIO(t), [x, z] = L(3.8 - k * 0.7, 3.4 - k * 0.5), [tx, tz] = L(0.3, -2.6); pos.set(x, y0 + 3.0, z); look.set(tx, y0 + 2.0, tz); } }, // over the wing, into his face
    // The battery bay has a volunteer.
    ...(zapOn ? [{ dur: 4.0, fov: 30, start: () => { mrrp(1); weld.material.opacity = 0; dragonClip('idle', false, 0.3); }, tick: (t, dt) => {
        G.clock = mix(DAY_CYCLE.nightStart + 18, DAY_CYCLE.nightStart + 24, t); const [x, z] = L(-1.9, 0); if (body) body.heat(0.4 * (1 - t)); BD.planet = G.planet.id; BD.x = x * PX; BD.y = z * PX; BD.z = body ? 1.72 : 2.02; BD.a = body ? yaw + 0.7 : yaw; BD.fluff = 1.5 + 0.5 * Math.sin(SC_TIME.value * 31); BD.charge = 1; if (BD.clip !== 'sit') buddyClip('sit'); const zz = Math.sin(t * 26) > 0.4; BD.glow = zz ? 4 : 1.6; BD.tail = 1.7; if (zz && Math.random() < 0.5) { sparks(BD.x, BD.y, '#a8ffe0', 7, 2.4, 0, 0, 0.9, 0.3); } for (let i = 1; i < 5; i++) if (t > i * 0.2) at('z' + i, () => { sparkAt(BD.x, BD.y, body ? 2.0 : 2.3, 0.5); BD.fluff = 1.9; });
        crew.forEach((c, i) => { walk(c, i, t * 4 + 22, 1.4); c.talk = false; c.point = null; c.hold = true; }); show(t); night(Math.sin(t * 26) > 0.4 ? 1.3 : 0.6); },
      at: (t, pos, look) => { const k = easeIO(t), [x, z] = body ? L(0.5 - k * 0.3, 2.5 - k * 0.2) : L(-4.4 + k * 0.4, 1.9), [tx, tz] = L(-1.9, 0); pos.set(x, y0 + 2.75, z); look.set(tx, y0 + (body ? 2.0 : 2.3), tz); }, end: () => { BD.fluff = 1; BD.z = 0; } }] : []),
    // All night. The moons do not wait.
    { dur: 6.6, fov: 56, start: () => { ship.visible = false; sheet.visible = true; yard.visible = false; BD.mode = ''; filmSay('tobi', 'Funny. I am putting back parts I have never seen. And I know where they all go.'); hero(3.4, -5.4, 0, 0); }, tick: (t, dt) => {
        G.clock = mix(DAY_CYCLE.nightStart + 14, DAY_CYCLE.dawnStart + 5, easeIO(t)); weld.material.opacity = 0; const n = (t * 3.2) % 1, up = t * 3.2 < 3, [hx, hz] = L(-9, -4); DG.x = hx - 18 * Math.sin(n * Math.PI); DG.z = hz - 26 * Math.sin(n * Math.PI); DG.y = up ? 24 * Math.sin(n * Math.PI) : 0; DG.a = n < 0.5 ? Math.PI + 0.6 : 0.6; dragonClip(DG.y > 0.5 ? 'fly' : 'idle', false, 0.2); DG.pace = 2; crew.forEach((c, i) => { walk(c, i, t * 26, 3.2); c.hold = (Math.floor(t * 5 + i) % 2) === 0; c.talk = false; c.point = null; }); show(t); night(1); },
      at: (t, pos, look) => { const [x, z] = L(13 - t * 1.2, 9 - t * 0.8); pos.set(x, Math.max(y0 + 2.6, terrainY(x, z) + 1.8), z); look.set(S.x, y0 + 5.4 - t * 1.4, S.z); } },
    // The page. ARIA is dark, so somebody else can say it: Tobi reads what she folded away. No music, one lantern. (the turn of the story; long enough for a slow voice)
    { dur: 9.2, fov: 30, start: () => { scoreHush(60); page(); filmSay('tobi', 'Before I put her light in. This was in the old hold. Captain Raxa\'s logbook. One page is folded down.'); }, tick: t => readPage(t, easeIO(clamp((t - 0.66) / 0.26, 0, 1)), t < 0.3 ? 1 - easeIO(clamp((t - 0.18) / 0.12, 0, 1)) : 0, 0, F(1.9, -0.9, 1.3)),
      at: (t, pos, look) => { const k = easeIO(t); pos.copy(F(2.25 - k * 0.3, -1.15 + k * 0.2, 1.36)); look.copy(F(0, 0.26, 1.12)); } },
    { dur: 11.4, fov: 42, start: () => filmSay('tobi', '"Turn eleven. Same farm, same farmer, same old ship. The Admiral says: do not hate the farmer. The farmer never knows."'), tick: t => readPage(t, 1, 0, 0, F(1.9, 0, 1.3), true),
      at: (t, pos, look) => { const k = easeIO(t); const B = HC.book; if (!B) return; const flat = v => { B.localToWorld(v); v.y += hillAt(v.x, v.z); return v; }; pos.copy(flat(new V3(0.06 + k * 0.02, 0.62 - k * 0.07, -0.24))); look.copy(flat(new V3(0.06 + k * 0.02, 0, 0.015))); } }, // with his eyes: eleven strokes, and room for one more
    { dur: 10.2, fov: 27, start: () => filmSay('tobi', '"It is the ship that asks for the day back. Each time she gets it, the worlds are thinner." ... What farmer?'), tick: t => readPage(t, 1, easeIO(clamp((t - 0.63) / 0.06, 0, 1)), 0, F(1.7, 0, 1.32)),
      at: (t, pos, look) => { const k = easeIO(t); pos.copy(F(1.85 - k * 0.45, -0.06, 1.42)); look.copy(F(0, 0.1 - k * 0.08, 1.17)); } }, // he looks up, at you
    { dur: 9.0, fov: 30, start: () => filmSay('mira', 'Close it, Tobi. Put her light in. She folded that page herself. She will get to it.'), tick: t => readPage(t, 1 - easeIO(clamp((t - 0.16) / 0.16, 0, 1)), 0, easeIO(clamp((t - 0.02) / 0.12, 0, 1)), F(1.7, 0, 1.32)),
      at: (t, pos, look) => { const k = easeIO(t); pos.copy(F(2.1 - k * 0.2, 0.75, 1.4)); look.copy(F(0, 0.34, 1.2)); }, end: leavePage },
    // Morning. One pull.
    { dur: 7.0, fov: 44, title: 'The Lumen', cap: 'Built in one night, by everybody', start: () => { graceNow(90, 0.7); /* mood: the clouds tear open */ ship.visible = true; sheet.visible = true; if (body) body.heat(0); scoreCue('victory', { hold: true }); hero(5.6, 4.6, 0, 0); dragonClip('idle', false, 0.2); }, tick: (t, dt) => {
        G.clock = mix(DAY_CYCLE.dawnStart + 8, DAY_CYCLE.length + 3, t); const k = clamp((t - 0.12) / 0.32, 0, 1); if (k > 0) at('pull', () => { sfx('swing', 0.8); if (AUDIO.ctx && NATURE.out) hiss(1.6, 0.4, 'lowpass', 1600, 260, 0, 0, 0.6); }); if (k < 1) pullSheet(sheet, k); else sheet.visible = false; const [hx, hz] = L(-7.4, 1.5); DG.x = hx; DG.z = hz; DG.y = 0; DG.a = yaw; if (t > 0.5) at('roar', () => { dragonClip('happy', true, 0.3); });
        const A = [[4.8, 3.4], [5.6, 2.2], [1.6, 5.2], [3.2, 4.6], [-0.4, 5.6], [0.6, 6.4]]; crew.forEach((c, i) => { stand(c, A[i][0], A[i][1], 0, 0); c.hold = false; c.talk = false; if (t > 0.4) { c.m.updateMatrixWorld(true); } }); show(t); if (t > 0.42) crew.forEach((c, i) => { for (const j of [0, 1]) aimArm(c.m, j, new V3((j ? 1 : -1) * (0.45 + 0.2 * Math.sin(SC_TIME.value * 9 + i)), 2.6, 0.1).applyMatrix4(c.m.matrixWorld), i % 3 === 2 ? 0 : 1); }); night(1 - t); },
      at: (t, pos, look) => { const k = easeIO(t), [x, z] = L(8.6 - k * 1.8, -4.6 - k * 1.4); pos.set(x, y0 + 1.5 + k * 1.1, z); look.set(S.x, y0 + 1.75, S.z); } },
    // Her light goes into the nose. Three seconds of nothing at all.
    { dur: 10.4, fov: 30, start: () => { scoreHush(12); sheet.visible = false; filmSay('tobi', 'Here goes. Wake up, old ship. Please wake up.'); hero(5.0, -1.8, 3.6, 0); }, tick: (t, dt) => {
        const s2 = t * 10.4, [nx, nz] = L(body ? 4.05 : 3.5, 0), ny = y0 + (body ? 1.04 : 1.63); G.clock = 4; night(0); crew.forEach((c, i) => { stand(c, [4.9, 6.4, 4.0, 6.0, 1.2, 0.2][i], [0.95, 2.0, 3.6, 3.4, 5.8, 6.4][i], 3.4, 0); c.hold = false; c.talk = false; c.point = i === 0 && s2 < 3 ? new V3(nx, 1.6, nz) : null; }); show(t);
        const n = s2 < 6.6 ? 0 : s2 < 8.0 ? 1 : Math.min(5, 1 + Math.floor((s2 - 8.0) / 0.28)); if (n >= 1) at('n1', () => { bell(523.25, 0.7); }); if (n >= 2) at('n2', () => bell(587.33, 0.5)); if (n >= 3) at('n3', () => bell(659.25, 0.5)); if (n >= 4) at('n4', () => bell(783.99, 0.5)); if (n >= 5) at('n5', () => { bell(1046.5, 0.8); GFX.pulse = 1; burst(nx * PX, nz * PX, '#bff4ff', 30, 1.6); if (AUDIO.ctx && NATURE.out) voice('sine', 60, 118, 2.2, 0.3, 0, 0, 0.5); });
        const into = easeIO(clamp((s2 - 0.4) / 2.2, 0, 1)); KN.lampFilm = { x: mix(L(4.6, 0.75)[0], nx, into), y: mix(y0 + 1.35, ny, into), z: mix(L(4.6, 0.75)[1], nz, into), s: 1.5, n }; if (body) { body.lamps(n); body.glow(n >= 5 ? 1 : 0, n >= 5 ? 1 : 0, n ? 1 : 0, clamp((s2 - 8) / 1.4, 0, 1)); if (into >= 1) KN.lampFilm = null; } },
      at: (t, pos, look) => { const k = easeIO(clamp(t * 1.4, 0, 1)), [x, z] = L(6.9 - k * 0.5, -2.3 + k * 0.25), [tx, tz] = L(3.7, 0.25); pos.set(x, y0 + (body ? 1.5 : 1.75), z); look.set(tx, y0 + (body ? 1.25 : 1.6), tz); }, end: () => { KN.lampFilm = null; } },
  ], end, { rare: true });
}
