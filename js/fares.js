// EARTH, fares: in a cab or a three-wheeler people hold out an arm at the edge of the pavement. Stop beside them and they get in, name a place by what stands there,
// talk all the way and judge the ride at the end by how much they were thrown about. No money is shown: their own street grumbles a little less.

const FARE = { t: 4, wait: null, who: null, last: null };
const FARE_PLACES = [['market', 'the market'], ['stationdoor', 'the station'], ['cathedral', 'the cathedral'], ['kiln', 'the kiln'], ['garden', 'the garden'], ['customs', 'the customs house'], ['pagoda', 'the pagoda'], ['seafront', 'the sea front'], ['avenue', 'the avenue'], ['arcade', 'the arcade'], ['cabin', 'the bridge keeper']];
const fareTaxi = k => k && !earthJob && !k.hall && !k.job && (k.kind === 'cab' || k.kind === 'trike') && !G.cine && dawnK() >= 0;
const fareSmooth = [7.2, 5.6, 4.8]; // metres a second and second one may be thrown about, by level
function fareDrop() { const F = FARE.wait; FARE.wait = null; if (F && F.w && typeof crowdDrop === 'function') crowdDrop(w => w === F.w); }
function fareStand(x, z, k) { // a place at the edge of the pavement ahead, where the lane is wide enough to stop
  const c = Math.cos(k.course), s = Math.sin(k.course); for (let i = 0; i < 14; i++) { const d = rand(48, 105), o = rand(-30, 30), X = x + c * d - s * o, Z = z + s * d + c * o, p = lanePoint(X, Z, 5.5); if (p.d > 25 || p.s < 9 || p.s > p.l.len - 9) continue; const q = alongLane(p.l, p.s); for (let e = 1; e < 9; e += 0.4) { const a = q.x - Math.sin(q.h) * e, b = q.z + Math.cos(q.h) * e; if (landD(a, b) > -0.85) break; if (pavementAt(a, b) && landD(a, b) < -0.9) { if (Math.hypot(a - x, b - z) < 38) break; return { x: a, z: b, rx: q.x, rz: q.z }; } } } return null;
}
function stepFares(dt) {
  if (typeof crowdPut !== 'function') return; const k = roadRide(), x = G.player.x / PX, z = G.player.y / PX, F = FARE.who; if (F) return stepFare(F, k, x, z, dt); if (!fareTaxi(k)) { if (FARE.wait) fareDrop(); return; }
  const W = FARE.wait; if (!W) { if ((FARE.t -= dt) > 0) return; FARE.t = 2; const q = fareStand(x, z, k); if (!q) return; const w = crowdPut({ x: q.x, z: q.z, a: Math.atan2(q.rx - q.x, q.rz - q.z), keep: true }); FARE.wait = { w, x: q.x, z: q.z, t: 0, by: 0 }; return; }
  const d = Math.hypot(W.x - x, W.z - z), v = Math.abs(k.speed) / PX; W.t += dt; W.w.mode = 'ask'; W.w.point = [x, z]; W.w.t = 2; if (d < 9) W.by = 1; if (W.by && d > 28 || d > 135 || W.w.gone || W.t > 75 && d > 14) { fareDrop(); FARE.t = 14; return; }
  if (d < 5.2 && v < 0.6) { W.in = (W.in || 0) + dt; k.pull = true; if (W.in > 0.9) { fareDrop(); fareIn(k, x, z, W.w); } } else W.in = 0;
}
// One person from the kerb to the door: the voice fits whoever stood there (street3 a man, street4 a woman), and so do the stories.
const fareSay = (F, id) => { if (typeof EW !== 'undefined' && EW[id]) remark([F.me, EW[id][1]]); };
function fareIn(k, x, z, w) {
  const P = earthPlaces(), L = FARE_PLACES.filter(([id]) => { const d = P[id] && Math.hypot(P[id].x - x, P[id].z - z); return id !== FARE.last && d > 110 && d < 420; }), to = L[Math.floor(Math.random() * L.length)] || FARE_PLACES[0], q = P[to[0]], g = routeOf(streetWay(x, z, q.x, q.z)); const woman = !!w && (whoOf(w), !!w.woman); FARE.last = to[0]; FARE.who = { k, to, x: g.at[0], z: g.at[1], g, t: 0, rough: 0, ax: 0, ay: 0, chat: 16, me: woman ? 'street4' : 'street3', woman, lines: woman ? shuffled(['E074', 'E075', 'E078']) : ['E074', Math.random() < 0.5 ? 'E076' : 'E077'], v0: k.speed / PX, c0: k.course }; if (canPlay()) { hiss(0.09, 0.25, 'lowpass', 380, 120, 0.1, 0.3, 0.8); voice('triangle', 140, 70, 0.12, 0.14, 0.1, 0.3); }
  if (to[0] === 'market' && typeof EW !== 'undefined') fareSay(FARE.who, 'E073'); else remark([FARE.who.me, to[1][0].toUpperCase() + to[1].slice(1) + ', please.', () => !!FARE.who]);
}
function stepFare(F, k, x, z, dt) {
  F.t += dt; if (k !== F.k) { FARE.who = null; FARE.t = 20; if (!k || !k.broke) earthProg().fares = earthProg().fares || 0; return; } if (earthJob) { FARE.who = null; return; }
  const v = k.speed / PX, along = Math.abs(v - F.v0) / Math.max(dt, 1e-3), side = Math.abs(angleOff(F.c0, k.course) * v) / Math.max(dt, 1e-3); F.v0 = v; F.c0 = k.course; F.ax += (Math.min(along, 40) - F.ax) * Math.min(1, dt * 4); F.ay += (Math.min(side, 40) - F.ay) * Math.min(1, dt * 4); const a = Math.hypot(F.ax, F.ay); if (a > fareSmooth[easyWay()]) { F.rough += dt; if (F.lines.includes('E074') && !remarksBusy()) { F.lines.splice(F.lines.indexOf('E074'), 1); fareSay(F, 'E074'); } }
  JW.guide = null; F.g = stepCoDriver(F.g, k, dt, () => routeOf(streetWay(x, z, F.x, F.z))); F.chat -= dt; if (F.chat < 0 && !remarksBusy() && F.lines.length) { const g = F.g, turn = g.turns.find(t => !t.done && t.i > g.i); if (turn && (turn.i - g.i) * 2 < 90) F.chat = 2; else { const id = F.lines.find(q => q !== 'E074'); if (id) { F.lines.splice(F.lines.indexOf(id), 1); fareSay(F, id); } F.chat = 24; } }
  const d = Math.hypot(F.x - x, F.z - z); if (d < 26 && !F.near) { F.near = true; turnSay('near'); } if (d < 14) k.pull = k.pull || Math.abs(v) < 0.6; if (d < 14 && Math.abs(v) < 0.5) { F.in = (F.in || 0) + dt; if (F.in < 0.7) return; const E = earthProg(); FARE.who = null; FARE.t = 12; E.fares = (E.fares || 0) + 1; fareSay(F, F.rough > Math.max(2.2, F.t * 0.09) ? 'E079' : 'E080'); if (typeof moodFare === 'function') moodFare(earthPiece(x, z)); if (typeof crowdPut === 'function') { const w = crowdPut({ x: x - Math.sin(k.heading) * 1.9, z: z + Math.cos(k.heading) * 1.9, a: k.heading, keep: false, woman: F.woman }); w.mode = 'walk'; } if (canPlay()) hiss(0.09, 0.3, 'lowpass', 420, 120, 0.2, 0.3, 0.8); saveGame(); } else F.in = 0;
}
