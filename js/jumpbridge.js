// EARTH, job 5: a bridge with one end. The road leaf stands raised; the other half drifted off with the other tower. Something has to pass over it, at some speed.
//   leafOpen(true)   the leaf is down and crossing 9 is a road: called when the job is done, and by Streets when the town is built after that
// Measured along the leaf from its hinge: 0 the hinge, 11.3 the tip (6.5 m up), 29.4 the far edge. Anybody may try it, asked or not.

const BLADE = { x: 645, z: 221, a: Math.atan2(228.4 - 221, 653.6 - 645), tip: 11.3, high: 6.5, far: 29.4, half: 5.3, done: 0, sigh: -99, open: false, g: [5.4, 7.2, 9.0] };
BLADE.c = Math.cos(BLADE.a); BLADE.s = Math.sin(BLADE.a);
const leafA = (x, z) => (x - BLADE.x) * BLADE.c + (z - BLADE.z) * BLADE.s, leafB = (x, z) => -(x - BLADE.x) * BLADE.s + (z - BLADE.z) * BLADE.c;
function leafOpen(on) { // the land of the gap; Streets draw the leaf up or down
  BLADE.open = !!on; if (!on) return; const N = LAND.n, H = (N - 1) / EARTH.S, L = BLADE, R0 = 38; for (let z = Math.floor((L.z - 8) * H); z < (L.z + R0) * H; z++) for (let x = Math.floor((L.x - 10) * H); x < (L.x + R0) * H; x++) { const X = x / H, Z = z / H, a = leafA(X, Z), b = leafB(X, Z), d = Math.max(Math.abs(b) - 5.5, -a - 4, a - 34), k = z * N + x; if (d < LAND.d[k]) LAND.d[k] = d; }
}
const leafLift = (x, z) => { if (BLADE.open) return 0; const a = leafA(x, z), b = Math.abs(leafB(x, z)); return a > 0 && a < BLADE.tip && b < 6 ? a / BLADE.tip * BLADE.high : 0; };
function leafKeep(e, r) { // on the leaf its girders hold you; in the air nothing does
  const a = leafA(e.x / PX, e.y / PX), k = G.kart; if (BLADE.open || a < -1 || a > 40) return keepOnLand(e, r); const b = leafB(e.x / PX, e.y / PX), m = BLADE.half - r / PX; if (a < BLADE.tip + 0.5) { if (Math.abs(b) <= m) return false; const to = (Math.abs(b) - m) * Math.sign(b) * PX; e.x += BLADE.s * to; e.y -= BLADE.c * to; return true; } if (k && (k.air > 0.2 || a < BLADE.far)) return false; return keepOnLand(e, r);
}
function stepLeaf(k, dt) {
  const x = G.player.x / PX, z = G.player.y / PX, a = leafA(x, z), b = leafB(x, z), near = a > -14 && a < 60 && Math.abs(b) < 14; if (BLADE.done > 0 && (BLADE.done -= dt) <= 0) leafPassed(); if (BLADE.open || k.hall) { if (k.lift === leafLift) k.lift = k.keep = null; return; } if (!near) { if (k.lift === leafLift) { k.lift = k.keep = null; k.airG = undefined; k.overGap = false; } return; }
  if (!k.lift) { k.lift = leafLift; k.keep = leafKeep; k.fly = 0; } const v = k.speed / PX, along = Math.cos(k.course - BLADE.a) * v, heavy = VEHICLES[k.kind].road.len > 6 || k.kind === 'tug';
  if (heavy && a > -7 && a < 2 && along > 0) { k.pull = true; if (G.time - BLADE.sigh > 40) { BLADE.sigh = G.time; roadLine('E130'); } } // not the bus
  k.overGap = a > BLADE.tip && a < BLADE.far - 0.6; if (k.air > 0.4 && a > BLADE.tip - 1.5) { k.airG = BLADE.g[easyWay()]; if (!k.fly) { k.fly = 1; k.v0 = v; k.tough = true; roadLine('E131'); if (typeof scoreHush === 'function') scoreHush(2.4); } } else if (k.fly === 1 && !(k.air > 0)) { if (a > BLADE.far - 0.6) { k.fly = 2; BLADE.done = 1.3; } k.airG = undefined; if (k.job !== 'e_bus') k.tough = false; }
}
function leafPassed() { if (earthProg().done.e_jump) return; leafOpen(true); if (canPlay()) for (let i = 0; i < 4; i++) { voice('sine', 880, 874, 1.5, 0.07, i * 0.55, 0.3, 0.003); voice('sine', 2210, 2190, 0.7, 0.025, i * 0.55, 0.3, 0.002); } if (typeof EW !== 'undefined') remark(EW.E132); if (earthJob && earthJob !== 'e_jump') { const was = earthJob; void was; } jobDone('e_jump'); }
// The run-up begins in the street of the warehouses. Something with enough under its bonnet stands there.
function leafCar() { const x = BLADE.x - BLADE.c * 120, z = BLADE.z - BLADE.s * 120; if (WHEELS.list.some(c => ['cab', 'city'].includes(c.k) && !c.dead && Math.hypot(c.x - x, c.z - z) < 70)) return; const p = lanePoint(x, z, 7), q = alongLane(p.l, p.s), W = VEHICLES.cab.road; let o = 0; while (o < 6 && landD(q.x - Math.sin(q.h) * o, q.z + Math.cos(q.h) * o) < -W.wid / 2 - 0.1) o += 0.1; addStanding({ x: q.x - Math.sin(q.h) * (o - 0.1), z: q.z + Math.cos(q.h) * (o - 0.1), h: Math.cos(q.h - BLADE.a) < 0 ? q.h + Math.PI : q.h, k: 'cab', c: PAINTS.cab[1] }, false); }
Object.assign(jobs.e_jump, {
  reach: 230, anchor: () => ({ x: BLADE.x - BLADE.c * 60, z: BLADE.z - BLADE.s * 60 }), free: () => true,
  begin() { leafCar(); WHEELS.jobDrive = true; if (G.rain.k > 0.72) earthOnce('E096'); }, // in lighter rain it holds better
  step(dt) { if (!roadRide()) { const f = WHEELS.falling; if (!f && (this.t = (this.t || 0) - dt) <= 0) { this.t = 6; leafCar(); } } },
  drop() { WHEELS.jobDrive = false; }, skip() { WHEELS.jobDrive = false; leafOpen(true); jobDone('e_jump'); },
});
