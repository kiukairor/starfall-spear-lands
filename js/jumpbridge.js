// EARTH, job 5: a bridge with one end. The road leaf stands raised; the other half drifted off with the other tower. Something has to pass over it, at some speed.
//   leafOpen(true)   the leaf is down and crossing 9 is a road: called when the job is done, and by Streets when the town is built after that
// Measured along the leaf from its hinge: 0 the hinge, 11.3 the tip (6.5 m up), 29.4 the far edge. Anybody may try it, asked or not.

const BLADE = { x: 645, z: 221, a: Math.atan2(228.4 - 221, 653.6 - 645), tip: 11.3, high: 6.5, far: 29.4, half: 5.3, done: 0, sigh: -99, open: false, g: [7.4, 9.0, 9.81] };
BLADE.c = Math.cos(BLADE.a); BLADE.s = Math.sin(BLADE.a);
const leafA = (x, z) => (x - BLADE.x) * BLADE.c + (z - BLADE.z) * BLADE.s, leafB = (x, z) => -(x - BLADE.x) * BLADE.s + (z - BLADE.z) * BLADE.c;
function leafOpen(on) { // the land of the gap; Streets draw the leaf up or down
  BLADE.open = !!on; if (!on) { if (BLADE.was && BLADE.land === LAND.d) for (const [k, d] of BLADE.was) LAND.d[k] = d; BLADE.was = null; return; } if (BLADE.land !== LAND.d || !BLADE.was) { BLADE.was = new Map(); BLADE.land = LAND.d; } const N = LAND.n, H = (N - 1) / EARTH.S, L = BLADE, R0 = 38; for (let z = Math.floor((L.z - 8) * H); z < (L.z + R0) * H; z++) for (let x = Math.floor((L.x - 10) * H); x < (L.x + R0) * H; x++) { const X = x / H, Z = z / H, a = leafA(X, Z), b = leafB(X, Z), d = Math.max(Math.abs(b) - 5.5, -a - 4, a - 34), k = z * N + x; if (d < LAND.d[k]) { if (!BLADE.was.has(k)) BLADE.was.set(k, LAND.d[k]); LAND.d[k] = d; } }
}
const leafLift = (x, z) => { if (BLADE.open) return 0; const a = leafA(x, z), b = Math.abs(leafB(x, z)); return a > 0 && a < BLADE.tip && b < 6 ? a / BLADE.tip * BLADE.high : 0; };
function leafKeep(e, r) { // on the leaf its girders hold you; in the air nothing does
  const a = leafA(e.x / PX, e.y / PX), k = G.kart; if (BLADE.open || a < -1 || a > 40) return keepOnLand(e, r); const b = leafB(e.x / PX, e.y / PX), m = BLADE.half - r / PX; if (a < BLADE.tip + 0.5) { if (Math.abs(b) <= m) return false; const to = (Math.abs(b) - m) * Math.sign(b) * PX; e.x += BLADE.s * to; e.y -= BLADE.c * to; return true; } if (k && (k.air > 0.2 || a < BLADE.far)) return false; return keepOnLand(e, r);
}
function stepLeaf(k, dt) {
  const x = G.player.x / PX, z = G.player.y / PX, a = leafA(x, z), b = leafB(x, z), near = a > -14 && a < 60 && Math.abs(b) < 14; if (BLADE.open || k.hall) { if (k.lift === leafLift) k.lift = k.keep = null; return; } if (!near) { k.stick = false; if (k.fly === 1 && a > BLADE.far) { k.fly = 2; BLADE.done = 1.3; if (k.job !== 'e_bus') k.tough = false; } if (k.lift === leafLift) { k.lift = k.keep = null; k.airG = undefined; k.overGap = false; } return; }
  if (!k.lift) { k.lift = leafLift; k.keep = leafKeep; k.fly = 0; } const v = k.speed / PX, along = Math.cos(k.course - BLADE.a) * v, heavy = VEHICLES[k.kind].road.len > 6 || k.kind === 'tug';
  if (heavy && a > -7 && a < 2 && along > 0) { k.pull = true; if (G.time - BLADE.sigh > 40) { BLADE.sigh = G.time; roadLine('E130'); } } // not the bus
  k.stick = (easyWay() < 2 || helpOf('e_jump') > 0) && !heavy && earthJob === 'e_jump' && a > -14 && a < BLADE.far && along > 3; // on the two easier levels, and for whoever has fallen once, the old cab's pedal sticks: whoever has started gets over
  k.overGap = a > BLADE.tip && a < BLADE.far - 0.6; if (k.air > 0.4 && a > BLADE.tip - 1.5) { k.airG = BLADE.g[helpOf('e_jump') > 1 || easyWay() < 2 ? 0 : easyWay()]; if (!k.fly) { k.fly = 1; k.v0 = v; k.tough = true; roadNow('E131'); if (typeof scoreHush === 'function') scoreHush(2.4); } } else if (k.fly === 1 && !(k.air > 0)) { if (a > BLADE.far - 0.6) { k.fly = 2; BLADE.done = 1.3; } k.airG = undefined; if (k.job !== 'e_bus') k.tough = false; }
}
// The run-up is kept free of people: a car goes at a walk beside anybody who is nearer than a metre and a half, and nobody gets over at a walk. On the two easier levels, and for whoever has fallen once, they stand at the sides and watch.
function leafFree(dt) {
  if (!(dt > 0) || easyWay() > 1 && !(helpOf('e_jump') > 0)) return; for (const w of CROWD.list) { if (w.fixedPlace || w.mode === 'with') continue; const a = leafA(w.x, w.z), b = leafB(w.x, w.z), on = a > -3 && a < 40 && Math.abs(b) < 7; if (!on && (a < -124 || a > -3 || b < -2.5 || b > 4.9)) continue;
    const free = s => landD(w.x - BLADE.s * s * 1.2, w.z + BLADE.c * s * 1.2) < -0.3, s = on ? 0 : b < 1.2 && free(-1) || !free(1) && free(-1) ? -1 : free(1) ? 1 : 0, back = s ? 0 : -1, g = 1.9 * dt, dx = BLADE.c * back - BLADE.s * s, dz = BLADE.s * back + BLADE.c * s; // to the nearer side; from the leaf itself back into the street
    w.x += dx * g; w.z += dz * g; w.v = 1.9; w.a = Math.atan2(dx, dz); w.step += g; w.lift = 1; w.led = 0.3; }
}
// The roadway of the run-up is kept free of people while the job runs: a car goes at a walk beside anybody who is nearer than a metre and a half, and nobody gets over at a walk. On the hardest level only after the first
// fall in this job: the first go is as wild as the street is. Whoever stands in the roadway is led to a side once; after that its edge is like a wall: they go on along it, and wait with crossing until the job is over.
const LEAFP = { on: false, tries: 0 }, inLeafWay = (a, b) => a > -124 && (a > -3 ? a < 40 && Math.abs(b) < 7 : b > -2.6 && b < 3.45);
const leafFalls = () => (earthProg().tries || {}).e_jump || 0; // counted on every level (js/earthtale.js, jobTried); helpOf is always 0 on the hardest
function leafPeople(dt) {
  if (!(dt > 0)) return; const on = LEAFP.on = LEAFP.on || easyWay() < 2 || leafFalls() > LEAFP.tries; if (!on) return;
  for (const w of CROWD.list) {
    const x0 = w.leafX, z0 = w.leafZ; w.leafX = w.x; w.leafZ = w.z; if (w.fixedPlace || w.mode === 'with') continue; const a = leafA(w.x, w.z), b = leafB(w.x, w.z); if (!inLeafWay(a, b)) { w.leafT = 0; continue; }
    const a0 = x0 === undefined ? a : leafA(x0, z0), b0 = x0 === undefined ? b : leafB(x0, z0);
    if (!inLeafWay(a0, b0)) { // the step before this one was outside: it is held at the edge, and the feet with it
      const along = !inLeafWay(a, b0), to = along ? [a, b0] : [a0, b0], d = Math.hypot(a - a0, b - b0), left = along ? Math.abs(a - a0) : 0; w.x = w.leafX = BLADE.x + BLADE.c * to[0] - BLADE.s * to[1]; w.z = w.leafZ = BLADE.z + BLADE.s * to[0] + BLADE.c * to[1]; w.step -= d - left; w.v = left / dt; leafSide(w);
      { const da = along ? Math.sign(a - a0) : Math.sign(a0 - a), db = along ? Math.sign(b0 - b) * 0.6 : 0; crowdTurn(w, Math.atan2(BLADE.c * da - BLADE.s * db, BLADE.s * da + BLADE.c * db), dt * 7); } // in the middle of a crossing they only follow their nose: it is turned along the edge
      if (left < d * 0.4 && (w.leafT = (w.leafT || 0) + dt) > 0.5) { w.leafT = 0; w.side = -w.side; w.free = 3; } continue; // no way on: they turn round
    }
    const free = s => [1.2, 2.4].every(q => landD(w.x - BLADE.s * s * q, w.z + BLADE.c * s * q) < -0.3), way = a > -3 ? 0 : (w.leafGo = w.leafGo || (b < 0.4 ? (free(-1) ? -1 : 1) : free(1) ? 1 : -1)), back = way ? 0 : -1, g = 1.9 * dt, dx = BLADE.c * back - BLADE.s * way, dz = BLADE.s * back + BLADE.c * way; // led out: to the nearer side, from the leaf back into the street
    if (landD(w.x + dx * 0.5, w.z + dz * 0.5) > -0.3) { w.leafGo = -way; continue; } w.x = w.leafX = w.x + dx * g; w.z = w.leafZ = w.z + dz * g; w.v = 1.9; crowdTurn(w, Math.atan2(dx, dz), dt * 9); w.step += g; w.lift = 1; w.led = 0.1; leafSide(w);
  }
}
function leafSide(w) { if (w.mode === 'cross' || w.mode === 'look') w.mode = 'walk'; if (w.leafL === undefined) w.leafL = w.L; w.L = clamp(landD(w.x, w.z), w.leafL, -0.6); } // as near to the houses as it is here
function leafAsBefore() { LEAFP.on = false; LEAFP.tries = leafFalls(); for (const w of CROWD.list) { if (w.leafL !== undefined) w.L = w.leafL; w.leafL = w.leafX = w.leafZ = w.leafGo = undefined; } } // the job begins, is over or is put down
const stepPassed = dt => { if (BLADE.done > 0 && (BLADE.done -= dt) <= 0) leafPassed(); }; // also when the car did not survive its landing: a vessel has passed
function leafPassed() { if (earthProg().done.e_jump) return; leafAsBefore(); leafOpen(true); if (canPlay()) for (let i = 0; i < 4; i++) { voice('sine', 880, 874, 1.5, 0.07, i * 0.55, 0.3, 0.003); voice('sine', 2210, 2190, 0.7, 0.025, i * 0.55, 0.3, 0.002); } if (typeof EW !== 'undefined') remark(EW.E132); if (earthJob && earthJob !== 'e_jump') { const was = earthJob; void was; } jobDone('e_jump'); }
// The run-up begins in the street of the warehouses. Something with enough under its bonnet stands there.
function leafCar() { // it stands in the line itself, nose to the bridge: one only has to go straight on
  if (WHEELS.list.some(c => c.leaf && !c.dead)) return; const a = -116, b = 0.4, x = BLADE.x + BLADE.c * a - BLADE.s * b, z = BLADE.z + BLADE.s * a + BLADE.c * b;
  for (const c of WHEELS.list.slice()) if (!c.job && !c.leaf && Math.abs(leafB(c.x, c.z)) < 5.4 && leafA(c.x, c.z) > -128 && leafA(c.x, c.z) < 2 && Math.hypot(c.x - G.player.x / PX, c.z - G.player.y / PX) > 25) { if (c.rec) { const E = earthProg(); E.cars = E.cars.filter(q => q !== c.rec); } dropStanding(c); }
  if (WHEELS.list.some(c => Math.hypot(c.x - x, c.z - z) < 6) || roadRide() && Math.hypot(G.player.x / PX - x, G.player.y / PX - z) < 9) return; // the place is taken: later
  const c = addStanding({ x, z, h: BLADE.a, k: 'cab', c: PAINTS.cab[1] }, false); if (c) c.leaf = true;
}
// Who drives about somewhere else for fifteen seconds and comes no nearer stands at the beginning of the run-up again, nose to the bridge.
const LEAFW = { k: null, best: 0, t: 0, push: 0, x: 0, z: 0 };
function leafWay(dt) {
  const k = roadRide(); if (!k || k.kind === 'boat' || JW.cut || BLADE.done > 0) { LEAFW.k = null; return; } const x = G.player.x / PX, z = G.player.y / PX, a = leafA(x, z), b = Math.abs(leafB(x, z)), sx = BLADE.x - BLADE.c * 112, sz = BLADE.z - BLADE.s * 112, d = Math.hypot(sx - x, sz - z); stillHelp(k, dt); if (LEAFW.k !== k) Object.assign(LEAFW, { k, best: d, t: 0, push: 0, x, z });
  if (Math.hypot(x - LEAFW.x, z - LEAFW.z) > 2.5 || Math.abs(DRIVE_IN.throttle) < 0.2) { LEAFW.x = x; LEAFW.z = z; LEAFW.push = 0; } else LEAFW.push += dt;
  if (a > -135 && a < 60 && b < 9 || k.air > 0.1) { LEAFW.t = 0; LEAFW.best = d; } else if (d < LEAFW.best - 3) { LEAFW.best = d; LEAFW.t = 0; } else if (Math.abs(k.speed) > 0.5 * PX) LEAFW.t += dt; /* who only sits there is told what to do, not moved */
  if (LEAFW.t > backAfter() || LEAFW.push > backAfter() + 3) { LEAFW.t = LEAFW.push = 0; if (easyWay() < 2) turnSay('back'); cutBlack(() => { if (roadRide() !== k || earthJob !== 'e_jump') return; const o = WHEELS.list.some(c => c.leaf && !c.dead) ? -100 : -112, h = o - VEHICLES[k.kind].road.len / 2; void h; standAt(k, BLADE.x + BLADE.c * o, BLADE.z + BLADE.s * o, BLADE.a); LEAFW.k = null; }, 0.5); }
}
Object.assign(jobs.e_jump, {
  reach: 230, anchor: () => ({ x: BLADE.x - BLADE.c * 60, z: BLADE.z - BLADE.s * 60 }), free: () => true,
  begin() { if (BLADE.open) leafOpen(false); leafAsBefore(); leafCar(); WHEELS.jobDrive = true; if (G.rain.k > 0.72) wheelOnce('E096'); }, // in lighter rain it holds better
  step(dt) { if ((this.c = (this.c || 0) - dt) <= 0) { this.c = 1; for (let a = 8; a < 130; a += 16) trafficClear(BLADE.x - BLADE.c * a, BLADE.z - BLADE.s * a, 9, 1.6); trafficClear(674, 246, 14, 1.6); } leafPeople(dt); leafWay(dt); if (roadRide() || WHEELS.falling || JW.cut) { this.foot = this.told = 0; this.car = null; return; } if ((this.t = (this.t || 0) - dt) <= 0) { this.t = 6; leafCar(); }
    if ((this.foot = (this.foot || 0) + dt) > 2.5 && !this.told) { this.told = 1; const x = G.player.x / PX, z = G.player.y / PX, c = WHEELS.list.find(c => c.leaf && !c.dead), W = c && cityWay(x, z, c.x, c.z, 170); this.car = W && W.len < 150 ? c : carOnFoot(x, z) || (carForYou(0, 12) ? carOnFoot(x, z) : null); if (this.car) earthHelp(); } }, // the cab is broken, or left: the way to the next one is shown, once. On the far side of the water any car will do
  way() { const c = this.car; return roadRide() || !c || c.dead ? null : { x: c.x, z: c.z, by: RIDE_BY }; },
  drop() { WHEELS.jobDrive = false; leafAsBefore(); }, skip() { WHEELS.jobDrive = false; leafAsBefore(); leafOpen(true); jobDone('e_jump'); },
});

// ---------- What is seen of it: the steel leaf at 30 degrees, two red lamps at its lip, and the stone tower it hangs from ----------
function buildLeaf() {
  const L = BLADE.tip / Math.cos(BLADE.tilt = Math.atan2(BLADE.high, BLADE.tip)), p = shapePen(), S = '#2c3032', R1 = '#4a3428', W = '#262320', g = (BLADE.view = new THREE.Group()), o = { rough: 0.55, metal: 0.7 };
  const planks = (q, l, y, x = 10.7) => { const n = Math.round(l / 0.31); for (let i = 0; i < n; i++) q.box(x, 0.07, l / n - 0.025, 0, y, (i + 0.5) * l / n, ['#262320', '#2b2723', '#23211f', '#302a24', '#282521'][(i * 7) % 5], { rough: 0.5 }); for (const s of [1, -1]) q.box(0.55, 0.05, l, s * 1.05, y + 0.05, l / 2, '#3a3a38', { rough: 0.35, metal: 0.8 }); }; planks(p, L, 0); void W; // oak planks across, black with rain, and two worn plates of steel where the wheels go
  for (const s of [1, -1]) { p.box(0.3, 1.15, L, s * 5.5, 0.28, L / 2, S, o); p.box(0.62, 0.07, L, s * 5.5, 0.86, L / 2, R1, o); p.box(0.62, 0.07, L, s * 5.5, -0.28, L / 2, R1, o); for (let i = 0; i <= 8; i++) p.box(0.4, 1.0, 0.08, s * 5.5, 0.28, 0.12 + i * (L - 0.24) / 8, R1, o); p.box(0.34, 0.5, L * 0.98, s * 2.1, -0.34, L * 0.49, S, o); } // girders with stiffeners, two beams below
  for (let i = 0; i <= 6; i++) p.box(10.7, 0.42, 0.22, 0, -0.3, 0.15 + i * (L - 0.3) / 6, S, o); p.box(11.2, 0.2, 0.24, 0, 0, L - 0.06, '#7a6a3a', { rough: 0.5, metal: 0.5 }); // cross beams, and the worn lip
  for (const s of [1, -1]) { p.tube(0.05, 0.05, 0.8, s * 5.5, 1.25, L - 0.4, S, o); p.tube(0.17, 0.2, 0.34, s * 5.5, 1.78, L - 0.4, '#3a0d08', { rough: 0.3 }); }
  p.box(9.6, 1.7, 1.5, 0, -1.0, -0.9, '#3a3c3c', { rough: 0.8 }); // the weight that balances it, under the road
  BLADE.leaf = new THREE.Mesh(track(p.done()), wheelPaint(false)); BLADE.leaf.frustumCulled = false; g.add(BLADE.leaf);
  { const q = shapePen(), l = BLADE.far - BLADE.tip + 0.5; planks(q, l, 0, 10.6); for (const s of [1, -1]) { q.box(0.3, 0.75, l, s * 5.45, -0.3, l / 2, S, o); q.box(0.5, 0.07, l, s * 5.45, 0.08, l / 2, R1, o); } for (let i = 0; i <= 8; i++) q.box(10.6, 0.36, 0.2, 0, -0.32, 0.15 + i * (l - 0.3) / 8, S, o); BLADE.slide = new THREE.Mesh(track(q.done()), wheelPaint(false)); BLADE.slide.frustumCulled = false; BLADE.slide.matrixAutoUpdate = false; g.add(BLADE.slide); } // the other half does not rise: it is drawn back under its own road
  const rod = shapePen(); rod.box(0.11, 0.11, 1, 0, 0, 0.5, S, o); const R0 = track(rod.done()); BLADE.rods = [1, -1].map(s => { const m = new THREE.Mesh(R0, wheelPaint(false)); m.frustumCulled = false; m.userData.s = s; g.add(m); return m; });
  if (typeof earthPen === 'function' && typeof earthBascule !== 'function') { // Streets have two towers with a walk between them (js/earthpieces.js); this is the plain one: the tower stands over the road in the town's own granite: two legs against the houses, a beam with the wheels in it, a roof of slate
    const M = earthPen(), at = (a, b, y) => [BLADE.x + BLADE.c * a - BLADE.s * b, y, BLADE.z + BLADE.s * a + BLADE.c * b], y0 = earthY(BLADE.x, BLADE.z), col = [84, 82, 80], block = (a0, a1, b0, b1, lo, hi, c = col, k = EK.ash) => {
      const f = (P, Q) => { const w = Math.hypot(P[0] - Q[0], P[1] - Q[1]) / 3; earthQuad(M, at(...P, y0 + lo), at(...Q, y0 + lo), at(...Q, y0 + hi), at(...P, y0 + hi), [0, lo / 3], [w, lo / 3], [w, hi / 3], [0, hi / 3], c, k); }; f([a1, b0], [a0, b0]); f([a1, b1], [a1, b0]); f([a0, b1], [a1, b1]); f([a0, b0], [a0, b1]);
      const q = (y, up) => { const A = [at(a0, b0, y0 + y), at(a1, b0, y0 + y), at(a1, b1, y0 + y), at(a0, b1, y0 + y)]; if (!up) A.reverse(); const u = (a1 - a0) / 3, w = (b1 - b0) / 3; earthQuad(M, ...A, [0, 0], [u, 0], [u, w], [0, w], c, k); }; q(hi, false); q(lo, true); };
    for (const s of [1, -1]) { const b = [s * 5.75, s * 8.9].sort((x, y) => x - y); block(-5.2, -1.6, b[0], b[1], -2, 17); block(-5.5, -1.3, b[0] - 0.25, b[1] + 0.25, -2, 1.1); block(-5.45, -1.35, b[0] - 0.22, b[1] + 0.22, 10.2, 10.7); }
    block(-5.0, -1.8, -5.8, 5.8, 11.2, 17); block(-5.5, -1.3, -9.2, 9.2, 17, 17.5); block(-4.7, -2.1, -8.4, 8.4, 17.5, 18.3, [52, 54, 58]); const m = new THREE.Mesh(earthGeo(M), earthWallMat()); m.frustumCulled = false; g.add(m); }
  BLADE.world = R.world; BLADE.ang = BLADE.open ? 0 : 1; BLADE.set = -1; R.world.add(g);
}
function viewLeaf(dt) {
  if (!onEarth() || typeof R.world === 'undefined') return; if (BLADE.world !== R.world) buildLeaf(); const far = Math.hypot(R.camera.position.x - BLADE.x, R.camera.position.z - BLADE.z) > 330; BLADE.view.visible = !far; if (far) return;
  const to = BLADE.open ? 0 : 1; if (BLADE.ang !== to) { BLADE.ang = clamp(BLADE.ang + Math.sign(to - BLADE.ang) * dt / 6, 0, 1); if (canPlay()) hum('leaf', { type: 'noise', gain: 0.12 * clamp(1.4 - Math.hypot(R.camera.position.x - BLADE.x, R.camera.position.z - BLADE.z) / 70, 0, 1), filter: 210, q: 2.5 }); } // six seconds, and one hears the wheels
  const e = BLADE.ang * BLADE.ang * (3 - 2 * BLADE.ang), t = BLADE.tilt * e, y0 = 0.05; if (BLADE.set !== t) { BLADE.set = t; poseOf(wvR, BLADE.x, y0, BLADE.z, BLADE.a, Math.tan(t)); BLADE.leaf.matrixAutoUpdate = false; BLADE.leaf.matrix.copy(wvR); BLADE.leaf.matrixWorldNeedsUpdate = true; { const a = BLADE.tip - 0.25 + (BLADE.far - BLADE.tip + 1.2) * Math.min(1, e * 1.25), y = -0.02 - 0.62 * clamp(e * 9, 0, 1); poseOf(wvR, BLADE.x + BLADE.c * a, y, BLADE.z + BLADE.s * a, BLADE.a); BLADE.slide.matrix.copy(wvR); BLADE.slide.matrixWorldNeedsUpdate = true; }
    for (const m of BLADE.rods) { const s = m.userData.s, d = 9.6, A = [BLADE.x + BLADE.c * -1.7 - BLADE.s * s * 5.5, 13.6, BLADE.z + BLADE.s * -1.7 + BLADE.c * s * 5.5], a = d * Math.cos(t), B = [BLADE.x + BLADE.c * a - BLADE.s * s * 5.5, y0 + d * Math.sin(t) + 0.8, BLADE.z + BLADE.s * a + BLADE.c * s * 5.5]; m.position.set(...A); wvV.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.scale.set(1, 1, wvV.length()); m.quaternion.setFromUnitVectors(WV_Z, wvV.normalize()); m.matrixWorldNeedsUpdate = true; } }
  const L = BLADE.tip / Math.cos(BLADE.tilt) - 0.4, a = L * Math.cos(t) - 1.78 * Math.sin(t), y = y0 + L * Math.sin(t) + 1.78 * Math.cos(t); for (const s of [1, -1]) { const x = BLADE.x + BLADE.c * a - BLADE.s * s * 5.5, z = BLADE.z + BLADE.s * a + BLADE.c * s * 5.5, h = hillAt(x, z), k = 0.75 + 0.25 * Math.sin(G.time * 1.1); putGlow(x, h + y, z, 1.0 * k, 0.07 * k, 0.04 * k, 2.6); }
}
