// EARTH, everybody on foot (rules; the pictures are in js/crowdview.js). They walk along the walls at twelve past four in the rain, and nobody
// is in anybody's way for long. There is no map of their routes: they follow a line of equal distance to the walls through LAND.d, so they go
// round blocks, over bridges and along quays by themselves. People are never hit: they step aside, and where that is not enough they are moved.
//   CROWD.list  { id, x, z, a, v, side, L, mode, t, um, ... }   crowdNear(x, z, r)   crowdAsk(w, target)
//   modes: walk · cross (over the street) · look (over the edge, then back) · talk (to each other) · shelter · wait · ask (points the way) · with (under
//   the umbrella of somebody else) · fixed (put there by the story: crowdPut)

const CROWD = { list: [], fixed: [], id: 1, world: null, tick: 0, cars: null, hx: 0, hz: 0, hvx: 0, hvz: 0, hurry: 0, off: false };
const CROWD_SIZE = { high: [150, 12], mid: [130, 10], low: [70, 6] }; // everybody, and how many of them have a body of their own
const crowdSize = () => CROWD_SIZE[GFX.quality] || CROWD_SIZE.low;
const CROWD_R = 118, CROWD_OUT = 142; // metres round the hero
const CROWD_PIECE = [1, 0.75, 0.6, 0.8, 0.55, 0.9, 0.35]; // the heart is where they all end up

const cwG = [0, 0, 0];
// Distance to the walls (negative inside) and the direction towards them.
// A parked vehicle is a wall as well, for whoever walks along the houses: they go round it. Laid out in squares of 8 m twice a second.
const PARKED = { t: -9, at: new Map() }, ownStands = () => { const k = G.kart; return k && VEHICLES[k.kind] && VEHICLES[k.kind].road && Math.abs(k.speed || 0) < 0.1 * PX ? [{ k: k.kind, x: G.player.x / PX, z: G.player.y / PX, h: k.heading }] : []; }; // yours, too, while you stand with it
function parkedAt(x, z) { // metres to the nearest one that is parked (nobody at the wheel), negative inside, up to 9
  if (Math.abs(G.time - PARKED.t) > 0.5) { PARKED.t = G.time; const M = PARKED.at; M.clear(); if (WHEELS.world === R.world) for (const c of [...WHEELS.list, ...ownStands()]) { const V = c.k !== 'boat' && VEHICLES[c.k]; if (!V || Math.abs(c.x - CROWD.hx) > 190 || Math.abs(c.z - CROWD.hz) > 190) continue; const W = V.road, r = W.len / 2 + 3, q = { x: c.x, z: c.z, u: Math.cos(c.h), s: Math.sin(c.h), a: W.len / 2, b: W.wid / 2 }; for (let i = Math.floor((c.x - r) / 8); i <= (c.x + r) / 8; i++) for (let j = Math.floor((c.z - r) / 8); j <= (c.z + r) / 8; j++) { const k = i * 1000 + j, L = M.get(k); if (L) L.push(q); else M.set(k, [q]); } } }
  const L = PARKED.at.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)); let d = 9; if (L) for (const c of L) { const X = x - c.x, Z = z - c.z, a = Math.abs(X * c.u + Z * c.s) - c.a, b = Math.abs(Z * c.u - X * c.s) - c.b; d = Math.min(d, a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)); } return d;
}
const footD = (x, z) => { const d = parkedAt(x, z); return Math.max(landD(x, z), -0.35 - d * (d > 0 ? 1.7 : 1)); }; // much closer to a car than to a house, or they walk in the roadway
function crowdField(x, z) { const e = 0.6, d = footD(x, z), a = footD(x + e, z) - footD(x - e, z), b = footD(x, z + e) - footD(x, z - e), l = Math.hypot(a, b); cwG[0] = l > 0.02 ? a / l : 0; cwG[1] = l > 0.02 ? b / l : 0; cwG[2] = Math.min(1, l / (2 * e)); return d; }
// An edge ahead where the street has broken off: a crack, the rim, and no bridge over it.
function crowdEdge(x, z) { const P = earthPlan(), N = P.N, k = clamp(Math.round(z), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1); return P.hole[k] < 2.1 && P.over[k] > 0.4 && (P.what[k] === 1 || P.what[k] === 3); }
// Can the camera see a person there? Houses stand wherever there is neither street nor hole.
function crowdHidden(x, z, far = 95) {
  const c = R.camera && R.camera.position, p = G.player, cx = c && isFinite(c.x) && Math.hypot(c.x - p.x / PX, c.z - p.y / PX) < 60 ? c.x : p.x / PX, cz = cx === (c && c.x) ? c.z : p.y / PX, dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d > far) return true;
  if (cx === (c && c.x) && R.camera.matrixWorld) { const e = R.camera.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz) || 1; if ((dx * fx + dz * fz) / l < d * 0.42) return true; }
  const P = earthPlan(), N = P.N; for (let s = 3; s < d - 1; s += 1.5) { const X = Math.round(cx + dx * s / d), Z = Math.round(cz + dz * s / d); if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const k = Z * N + X; if (P.road[k] > 0.9 && P.hole[k] > 0.9 && P.over[k] > 0.5) return true; } return false;
}

// ---------- Who they are ----------

const CROWD_COATS = ['#2a2b2e', '#38322b', '#2e3128', '#20262f', '#3d3a35', '#2f2822', '#26282a', '#453c31', '#2b3134', '#333329', '#1d1f22', '#40352a'], CROWD_RED = '#4a2422'; // coats for a wet night, and in a whole street one in red (artist 2)
const CROWD_UMBRELLAS = ['#d8326a', '#159a86', '#1e2024', '#7ab33a', '#c8283a', '#22252a', '#1f9ad8', '#e9ecec', '#1c2026', '#e0508a']; // rose, turquoise, green, red, blue, white and three black; no yellow, that is the colour of the worn places
function newWalker(x, z, more) {
  const id = CROWD.id++, r = i => earthRnd(id * 3.7 + i, i * 1.9);
  return Object.assign({ id, x, z, a: r(1) * TAU, side: r(2) < 0.5 ? 1 : -1, L: -(0.72 + r(3) * 0.5), v: 0, pace: 0.9 + r(4) * 0.35, mode: 'walk', t: 0, step: r(5) * 9, age: 0, um: r(6) < 0.42 ? Math.floor(r(7) * CROWD_UMBRELLAS.length) : -1, coat: Math.floor(r(8) * CROWD_COATS.length), tall: 0.93 + r(9) * 0.13, still: 0, dodge: 0, dl: 0, lift: 0, down: 1, look: null, talks: 0, chat: -99, px: x, pz: z, chk: r(10) * 2, seen: -99, coatHex: id % 37 === 11 ? CROWD_RED : undefined, woman: r(11) < 0.5, thing: null }, more);
}
// Over the open ground of a square somebody is always going somewhere, not along the wall but straight through the rain.
function squareSpot() { const hx = CROWD.hx, hz = CROWD.hz, Q = EARTH_SQUARES.filter(s => Math.hypot(s[1] - hx, s[2] - hz) < 70 + Math.max(s[3], s[4])); if (!Q.length) return null; const s = Q[Math.floor(Math.random() * Q.length)], x = s[1] + (Math.random() * 2 - 1) * s[3], z = s[2] + (Math.random() * 2 - 1) * s[4], d = landD(x, z); return d < -5 && parkedAt(x, z) > 0.4 && !crowdEdge(x, z) && Math.hypot(x - hx, z - hz) > 7 && earthY(x, z) < 36 ? [x, z] : null; }
// The ground has a height under every roof, too: whoever was set down on one stood beside the football court without ever getting a body, a figure without a face.
const onRoof = (x, z) => earthHigh(x, z) - earthY(x, z) > 3;
// People stop where there is light: beside a lamp that burns, or before a lit window of a street that is home. They look out into the street. { x, z, a }, or null
function lampSpot() {
  if (typeof EL === 'undefined' || !EL.on) return null; const hx = CROWD.hx, hz = CROWD.hz, near = (x, z, m) => { const d = Math.hypot(x - hx, z - hz); return d > 6 && d < m; }, L = EL.on.filter(l => !l.job && !l.fixed && !l.f && !l.up && l.dx !== undefined && l.k > 0.5 && near(l.x, l.z, CROWD_R)) /* as far as people may appear in plain sight, or no light ahead of you ever gets anybody */, S = typeof EHOME === 'undefined' || !EHOME.lit ? [] : EHOME.lit.filter(q => near(q.x, q.z, CROWD_R) && homeAt(q.x, q.z)), n = Math.floor(Math.random() * (L.length + S.length)), side = Math.random() < 0.5 ? -1 : 1;
  let x, z, a; if (n < L.length) { const l = L[n], r = (0.8 + Math.random() * 0.9) * side, o = laneFar(l.x + l.dx * 0.5, l.z + l.dz * 0.5) > 1.7 ? 0.35 + Math.random() * 0.5 : -0.5; x = l.x + l.dx * o - l.dz * r; z = l.z + l.dz * o + l.dx * r; a = Math.atan2(l.dx, l.dz) - side * (0.2 + Math.random() * 0.7); } /* turned to the head of the lamp */ else if (S.length) { const q = S[n - L.length], r = side * (0.2 + Math.random() * q.l); x = q.x + q.nx * 1.15 + q.dx * r; z = q.z + q.nz * 1.15 + q.dz * r; a = Math.atan2(q.nx, q.nz) + (Math.random() - 0.5) * 2; } else return null;
  return footD(x, z) < -0.6 && laneFar(x, z) > 1.7 && !crowdEdge(x, z) && !onRoof(x, z) ? { x, z, a } : null;
}
// At the wheel (car, bus, tug, boat; on this world all of them are G.kart) the crowd stays where it is: people who kept gathering ahead made every drive a drive at a walk (js/wheels.js, careFor).
const atWheel = () => !!(G.kart || G.dragonRide);
// While you walk, new people belong in the street you are going to. The easiest place where nobody sees them appear is behind your back, and there they all went: the street ahead stayed empty.
const behindYou = (x, z) => !atWheel() && Math.hypot(CROWD.hvx, CROWD.hvz) > 1.5 && (x - CROWD.hx) * CROWD.hvx + (z - CROWD.hz) * CROWD.hvz < 0 && Math.random() < 0.92;
function crowdSpawn(first) {
  if (Math.random() < 0.5 && dawnK() < 0.5 && CROWD.list.filter(w => w.mode === 'lamp').length < crowdSize()[0] * 0.26) { const q = lampSpot(), here = q ? CROWD.list.filter(w => Math.abs(w.x - q.x) + Math.abs(w.z - q.z) < 5) : []; if (q && here.length < 2 && !here.some(w => Math.hypot(w.x - q.x, w.z - q.z) < 0.9) && (first || !behindYou(q.x, q.z) && crowdHidden(q.x, q.z))) { const w = newWalker(q.x, q.z, { mode: 'lamp', a: q.a, a0: q.a, t: 30 + Math.random() * 90 }); w.um = -1; CROWD.list.push(w); return w; } }
  if (Math.random() < 0.3 && CROWD.list.filter(w => w.sq && w.mode === 'cross').length < crowdSize()[0] * 0.14) { const q = squareSpot(); if (q && (first || !behindYou(q[0], q[1]) && crowdHidden(q[0], q[1])) && !CROWD.list.some(w => Math.abs(w.x - q[0]) + Math.abs(w.z - q[1]) < 3)) { const a = Math.random() * TAU, w = newWalker(q[0], q[1], { mode: 'cross', sq: true, to: a, a, mid: -3, t: 70 }); CROWD.list.push(w); return w; } }
  const go = !first && !atWheel() && Math.hypot(CROWD.hvx, CROWD.hvz) > 1.5 && Math.random() < 0.85 /* most come from where you are going */, L = CROWD.list, a = go ? Math.atan2(CROWD.hvz, CROWD.hvx) + (Math.random() - 0.5) * 1.2 : Math.random() * TAU, r = first ? 9 + Math.random() ** 1.5 * (CROWD_R - 9) : go && Math.random() < 0.5 ? 90 + Math.random() * (CROWD_R - 90) : 26 + Math.random() ** 1.6 * (CROWD_R - 26); // most of them where one can see them
  let x = CROWD.hx + Math.cos(a) * r, z = CROWD.hz + Math.sin(a) * r;
  if (x < 8 || z < 8 || x > 952 || z > 952 || !first && behindYou(x, z)) return null; const w = newWalker(x, z); let d = 9; for (let i = 0; i < 6; i++) { d = crowdField(x, z); const m = w.L - d; if (Math.abs(m) < 0.12) break; if (d > 6) return null; x += cwG[0] * m; z += cwG[1] * m; }
  if (Math.abs(d - w.L) > 0.3 || crowdEdge(x, z) || Math.random() > CROWD_PIECE[earthPiece(x, z)]) return null; if (!first && !crowdHidden(x, z)) return null; if (earthY(x, z) > 36 || onRoof(x, z)) return null;
  for (const q of L) if (Math.abs(q.x - x) + Math.abs(q.z - z) < 2.4) return null; w.x = w.px = x; w.z = w.pz = z; crowdField(x, z); w.a = Math.atan2(cwG[0] * w.side, -cwG[1] * w.side); L.push(w);
  if (moodBand(earthPiece(x, z)) > 0 && w.um >= 0 && Math.random() < 0.34 && dawnK() < 0.5) { const m = newWalker(x, z, { mode: 'with', um: -1, mate: w }); w.mate = m; L.push(m); } // two under one
  return w;
}
// Somebody who stands where the story needs them: crowdPut({ x, z, a, mode: 'fixed', um, act }). They are among the first to get a body.
function crowdPut(o) { const w = newWalker(o.x, o.z, Object.assign({ mode: 'fixed', um: -1, keep: true }, o)); CROWD.list.push(w); return w; }
// Queues: people who have been waiting since twelve minutes past four. For a taxi, for a bus. They keep their place.
const CROWD_QUEUES = [[{ x: 588.5, z: 390.8 }, 8, -Math.PI / 2, 0.6], // for a taxi: before the nose of the last bay and back over the square, away from the road: the taxi in it has to get out
  ['stationdoor', 4, 2.2, 1.6], [{ x: 437.2, z: 464.8 }, 5, 5.24, 1.4]]; // for the bus: behind Odile, up along the wall, out of everybody's lane; place, how many, which way the queue runs, how far from the place it starts
// Room to wait: no wall, and no car's way, over a crossing either. A queue in a lane holds up the whole town.
const queueRoom = (x, z) => footD(x, z) < -0.7 && laneFar(x, z) > 2.1;
let laneSegs = null;
function laneFar(x, z) { // metres to the nearest line that cars follow, up to 9
  if (!laneSegs) { const N = earthLanes(), S = laneSegs = [], add = P => { for (let i = 0; i + 3 < P.length; i += 2) S.push(P[i], P[i + 1], P[i + 2], P[i + 3]); }; for (const l of N.list) { const P = l.pts, n = P.length; add(P); for (const q of N.nodes[l.to].out) { const o = laneOf(q); if (o.id !== l.twin && o.to !== l.from) add([P[n - 2], P[n - 1], ...crossingCurve(l, o), o.pts[0], o.pts[1]]); } } }
  let b = 9; const S = laneSegs; for (let i = 0; i < S.length; i += 4) if (Math.abs(S[i] - x) < 40 && Math.abs(S[i + 1] - z) < 40) b = Math.min(b, segDist(x, z, S[i], S[i + 1], S[i + 2], S[i + 3])); return b;
}
function crowdQueues() {
  const P = earthPlaces(); for (const q of CROWD_QUEUES) { const c = q[0].x ? q[0] : P[q[0]]; if (!c) continue; const d = Math.hypot(c.x - CROWD.hx, c.z - CROWD.hz); if (q.on && !q.on.some(w => !w.gone && !w.off)) q.on = null; if (q.on && (d > 135 || dawnK() > 0.5)) { crowdDrop(w => q.on.includes(w)); q.on = null; } if (q.on || d > 100 || dawnK() > 0.5) continue;
    q.on = []; let a = q[2], best = -1; for (let i = 0; i < 12; i++) { const b = q[2] + i * TAU / 12; let n = 0; while (n < q[1] && queueRoom(c.x + Math.cos(b) * (q[3] + n * 0.92), c.z + Math.sin(b) * (q[3] + n * 0.92))) n++; if (n > best) { best = n; a = b; } if (n === q[1]) break; }
    for (let n = 0; n < Math.min(best, Math.ceil(q[1] * (crowdSize()[0] > 100 ? 1 : 0.7))); n++) { const w = crowdPut({ chance: n % 3 === 1 ? 0 : undefined /* the second in a queue lives in the present, at any hour */, x: c.x + Math.cos(a) * (q[3] + n * 0.92) + (n % 3 - 1) * 0.09, z: c.z + Math.sin(a) * (q[3] + n * 0.92) + (n % 2 - 0.5) * 0.12, keep: false, a: Math.atan2(-Math.cos(a), -Math.sin(a)) + (n % 3 - 1) * 0.12, L: -1 }); w.um = n % 2 ? -1 : n * 3 % 7; /* every second one goes without: one must see who waits there */ w.age = -1e9; w.queue = n; w.act2 = queueAct; q.on.push(w); } }
}
function queueAct(w, dt) { // now and then one turns half away, to the street or to the wall; nobody at the same time as the next
  w.a0 = w.a0 ?? w.a; if ((w.t -= dt) <= 0) { w.nth = (w.nth || 0) + 1; const r = earthRnd(w.id * 1.3, w.nth * 2.1); w.t = 5 + r * 13; w.turn = w.nth % 2 ? (earthRnd(w.nth, w.id) < 0.5 ? 1 : -1) * (0.35 + r * 0.8) : 0; } if (!w.look || w.hd > 4) crowdTurn(w, w.a0 + (w.turn || 0), dt * 1.1);
}
function crowdDrop(f) { CROWD.list = CROWD.list.filter(w => { if (!f(w)) return true; w.gone = true; if (w.mate) { if (w.mate.mode === 'with') { w.mate.mode = 'walk'; w.mate.um = w.um; } w.mate.mate = null; } return false; }); }
function crowdNear(x, z, r) { const L = []; for (const w of CROWD.list) { const dx = w.x - x, dz = w.z - z; if (dx * dx + dz * dz < r * r) L.push({ x: w.x, z: w.z, vx: Math.sin(w.a) * w.v, vz: Math.cos(w.a) * w.v, id: w.id, w }); } for (const q of CROWD.fixed) for (const c of q()) if (Math.hypot(c.x - x, c.z - z) < r) L.push(c); return L; }

// ---------- One step ----------
// The heading a: 0 looks along +z (as the models do), so forward is (sin a, cos a).

const crowdTurn = (w, a, k) => { w.a += Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)) * Math.min(1, k); };
function crowdCars() { // everything on wheels that moves near you: Wheels' list, or at least what the hero drives
  if (typeof WHEELS !== 'undefined' && WHEELS.moving) return WHEELS.moving; const v = Math.hypot(CROWD.hvx, CROWD.hvz); return G.kart && v > 0.6 ? [{ x: CROWD.hx, z: CROWD.hz, h: Math.atan2(CROWD.hvz, CROWD.hvx), v, len: 3, wid: 1.6, hero: true }] : [];
}
function stepCrowd(dt) {
  const p = G.player, hx = p.x / PX, hz = p.y / PX, S = crowdSize(); let L = CROWD.list;
  if (CROWD.world !== R.world) { CROWD.world = R.world; CROWD.list = L = []; CROWD.hx = hx; CROWD.hz = hz; CROWD.first = 900; }
  const jump = Math.hypot(hx - CROWD.hx, hz - CROWD.hz) > 12; if (jump) CROWD.first = 500; if (dt > 0) { const k = Math.min(1, dt * 8); CROWD.hvx += ((jump ? 0 : (hx - CROWD.hx) / dt) - CROWD.hvx) * k; CROWD.hvz += ((jump ? 0 : (hz - CROWD.hz) / dt) - CROWD.hvz) * k; } CROWD.hx = hx; CROWD.hz = hz;
  if (CROWD.off || G.cine && CROWD.first <= 0 && !G.cine.crowd) return;
  const roof = earthHigh(hx, hz) - earthY(hx, hz) > 6; // up here the street is far below
  // as many as belong here: fewer when the morning is still far and the rain is hard
  const want = S[0] * (dawnK() > 0.5 ? 0.9 : 0.72) * (1 - 0.18 * (G.rain ? G.rain.k : 0)); let n = CROWD.first > 0 ? 90 : 5; const till = CROWD.ms ? performance.now() + CROWD.ms : 0 /* js/earthwake.js spreads it over many pictures */; while (n-- > 0 && L.length < want && !(till && performance.now() > till)) { crowdSpawn(CROWD.first > 0); if (CROWD.first > 0) CROWD.first--; } if (L.length >= want) CROWD.first = 0;
  CROWD.cars = crowdCars(); if (CROWD.tick % 40 === 0) crowdQueues(); CROWD.tick++; CROWD.up = Math.max(0, (CROWD.up || 0) - dt); const rain = G.rain ? G.rain.k : 0, speed = Math.hypot(CROWD.hvx, CROWD.hvz); let gone = false;
  for (const w of L) {
    const dx = w.x - hx, dz = w.z - hz, d = w.hd = Math.hypot(dx, dz) + (roof ? w.cage || w.court !== undefined /* who waits at the football court: js/stranded.js */ ? 0 : 60 : w.court !== undefined ? 60 : 0); if (d > 55 && (CROWD.tick + w.id) % 4) continue; const h = d > 55 ? dt * 4 : dt; w.age += h;
    if (d > 42 && !w.keep && !atWheel() && speed > 1.5 && dx * CROWD.hvx + dz * CROWD.hvz < 0 && (CROWD.tick + w.id) % 24 === 0 && w.mode !== 'fixed' && crowdHidden(w.x, w.z)) { w.off = true; gone = true; continue; } // you have gone on: they are needed in the street you are coming to; but nobody goes while you look, and a queue stays whole
    if (!w.keep && (d > CROWD_OUT || w.age > 90 && d > 62 && (CROWD.tick + w.id) % 60 === 0 && crowdHidden(w.x, w.z, 125))) { w.off = true; gone = true; continue; }
    stepWalker(w, h, d, rain);
  }
  if (gone) crowdDrop(w => w.off);
  stepStreetTalk(dt);
}
const hasPassed = (c, w) => !TR.cars.includes(c) || c.back > 0 || (w.x - c.x) * Math.cos(c.h) + (w.z - c.z) * Math.sin(c.h) < -c.W.len / 2 - 0.4 || Math.hypot(w.x - c.x, w.z - c.z) > c.W.len / 2 + 9;
function lookUp(w) { const q = earthPlaces().hanging.at; w.look = [q[0], q[1], 95]; w.wantLift = 1; w.down = 0; }
// A vehicle that stands in the road, or is parked away from the houses, is solid for people on foot: they go along it to its nearer end, and on in the same direction along a whole queue. Your own they pass behind. Whoever is held up for ten seconds goes on straight, so that nobody sticks to a jam.
function roundCar(w, x0, z0, dt) {
  let held = false; const near = PARKED.at.get(Math.floor(w.x / 8) * 1000 + Math.floor(w.z / 8)), all = near && landD(w.x, w.z) < -1.1 ? [...CROWD.cars, ...near] : CROWD.cars; for (const c of all) { if (Math.abs(c.v || 0) >= 0.6) continue; const lies = c.h === undefined, u = lies ? c.u : Math.cos(c.h), q = lies ? c.s : Math.sin(c.h), ha = (lies ? c.a : (c.len || 3) / 2) + 0.3, hb = (lies ? c.b : (c.wid || 1.7) / 2) + 0.3, X = w.x - c.x, Z = w.z - c.z; if (Math.abs(X * u + Z * q) >= ha || Math.abs(Z * u - X * q) >= hb) continue;
    let a = (x0 - c.x) * u + (z0 - c.z) * q, b = (z0 - c.z) * u - (x0 - c.x) * q; if (Math.abs(a) < ha - 0.05 && Math.abs(b) < hb - 0.05) continue; /* it came to stand over them: out, wherever they were going */ held = true; if (w.held > 10) continue;
    const beside = Math.abs(b) >= hb - 0.05, g = Math.max(w.v, 0.9) * dt; if (beside) { if (!w.along) { const f = (w.x - x0) * u + (w.z - z0) * q, t = c.own ? -1 : Math.abs(f) > 0.35 * Math.hypot(w.x - x0, w.z - z0) ? Math.sign(f) : a < 0 ? -1 : 1; /* whoever comes round the end goes on, not back */ w.along = [u * t, q * t]; } b = Math.sign(b) * hb; a += (w.along[0] * u + w.along[1] * q < 0 ? -1 : 1) * g; } else { a = Math.sign(a) * ha; b += (b < 0 ? -1 : 1) * g; } w.x = c.x + a * u - b * q; w.z = c.z + a * q + b * u; }
  w.held = Math.max(0, (w.held || 0) + (held ? dt : -dt * 0.5)); w.free1 = held ? 0 : (w.free1 || 0) + dt; if (w.free1 > 1.5) w.along = null;
}
function stepWalker(w, dt, d, rain) {
  const band = moodBand(earthPiece(w.x, w.z)), dawn = dawnK() > 0.5, hx = CROWD.hx, hz = CROWD.hz; w.band = band; w.t -= dt; w.lift = damp(w.lift, w.wantLift || 0, 5, dt); w.wantLift = 0; w.look = null;
  if (w.mode === 'with') { const m = w.mate; if (!m || m.gone || m.off) { w.mode = 'walk'; w.um = 0; return; } const s = Math.sin(m.a), c = Math.cos(m.a); let x = m.x - c * 0.44 - s * 0.06, z = m.z + s * 0.44 - c * 0.06; const k = Math.min(1, dt * 7); if (parkedAt(x, z) < 0.1) { x = m.x - s * 0.5; z = m.z - c * 0.5; } /* past a parked car one goes behind the other */ w.x += (x - w.x) * k; w.z += (z - w.z) * k; w.a += Math.atan2(Math.sin(m.a - w.a), Math.cos(m.a - w.a)) * k; w.v = m.v; w.down = 0; w.step = m.step + 0.3; w.look = m.look; return; } // on the right, half a step behind
  if (w.led > 0) { w.led -= dt; return; } // js/wheels.js, makeRoom, is taking them out of the way of something that has waited for them. For 0.3 s after its last step they have no will of their own, or they walk back as fast as they are led away
  if (w.lets && ((w.letsT -= dt) < 0 || hasPassed(w.lets, w))) w.lets = null; // and then they let it go by, or they step before it again as soon as it rolls
  w.down = damp(w.down, dawn || band === 2 ? 0 : band === 1 ? 0.2 : w.now ? 0.3 : 0.55, 2, dt); /* heads may be down, but no face is hidden */ const X0 = w.x, Z0 = w.z; let wall = crowdField(w.x, w.z), gx = cwG[0], gz = cwG[1], gk = cwG[2], want = w.pace * (dawn ? 1 : band === 0 ? 1.42 : band === 1 ? 1.2 : 1.05) * (1 + rain * 0.2), aim = null, push = 0;
  // cars first: early, sideways, to the nearer wall
  let danger = 0; for (const c of CROWD.cars) { const rx = w.x - c.x, rz = w.z - c.z, q = Math.hypot(rx, rz); if (q > 6 + c.v * 2.4 || c.v < 0.6) continue; const ux = Math.cos(c.h), uz = Math.sin(c.h), on = rx * ux + rz * uz, off = Math.abs(rx * uz - rz * ux), half = (c.wid || 1.7) / 2 + 0.75; if (!(w.lets && c.car === w.lets) && on > -(c.len || 3) / 2 - 0.4 && on < 3 + c.v * 2.2 && off < half + 0.5) danger = Math.max(danger, 1 - on / (4 + c.v * 2.2)); if (off < half && Math.abs(on) < (c.len || 3) / 2 + 0.5) { const s = rx * -uz + rz * ux < 0 ? -1 : 1; push = 1; w.pushX = -uz * s; w.pushZ = ux * s; } if (q < 5 && c.v > 6.5 && rain > 0.22 && G.time - w.seen > 12) { w.seen = G.time; w.shake = 1.2; CROWD.splash = w; } }
  if (danger > 0 && w.mode !== 'fixed') { w.dodge = 1.1; if (w.mode === 'cross' && wall < -3) { /* nearly over: run on */ want = w.calm ? 1.55 : 3.4; } else if (w.mode !== 'cross') { w.dl = 0.45; } }
  w.dodge -= dt; w.shake = Math.max(0, (w.shake || 0) - dt);
  switch (w.mode) {
    case 'fixed': w.v = 0; if (d < 6 && !w.blind) w.look = [hx, hz]; if (CROWD.up > 0 && w.queue !== undefined) lookUp(w); if (w.act2) w.act2(w, dt); if (!w.keepA && w.look && d < 4) crowdTurn(w, Math.atan2(hx - w.x, hz - w.z), dt * 2); if (!push) return; break;
    case 'ask': want = 0; w.wantLift = 1; if (w.t < 0) { w.mode = 'walk'; w.point = null; } else if (w.point) crowdTurn(w, Math.atan2(w.point[0] - w.x, w.point[1] - w.z) - 0.35, dt * 4); break;
    case 'talk': want = 0; w.wantLift = 0.6; if (w.t < 0 || !w.pal || w.pal.mode !== 'talk') { w.mode = 'walk'; if (w.pal) { w.pal.mode = 'walk'; w.pal.pal = null; w.pal = null; } } else { crowdTurn(w, Math.atan2(w.pal.x - w.x, w.pal.z - w.z), dt * 4); w.look = [w.pal.x, w.pal.z]; } break;
    case 'look': want = 0; if (w.t < 0) { w.mode = 'walk'; w.side = -w.side; w.a += Math.PI; w.free = 3; } else w.down = 1; break;
    case 'shelter': want = wall < -0.5 ? 0.8 : 0; aim = Math.atan2(gx, gz); if (!want) { crowdTurn(w, Math.atan2(-gx, -gz), dt * 3); if (d < 7) w.look = [hx, hz]; } if (rain < 0.58 && w.t < 0) w.mode = 'walk'; break;
    case 'wait': want = 0; crowdTurn(w, Math.atan2(-gx, -gz), dt * 3); if (w.t < 0) w.mode = 'walk'; break;
    case 'lamp': want = 0; crowdTurn(w, w.a0 + Math.sin(G.time * 0.23 + w.id) * 0.35, dt * 1.5); if (w.t < 0) { w.mode = 'walk'; w.free = 1; } break; // in the light, with nowhere to go
    case 'cross': aim = w.to; w.mid = Math.min(w.mid, wall); /* how far out they have been */ want *= 1.15; if (w.calm) want = Math.min(want, 1.5); /* these look about them and do not run */ if (w.mid < -2 && wall > w.L - 0.1 || w.t < 0) { w.mode = 'walk'; w.free = 1; } if (danger > 0 && wall > -2.2) { w.mode = 'walk'; } break;
  }
  if (w.mode === 'walk') {
    const level = w.L + (w.dodge > 0 ? w.dl : 0) + (w.pass || 0); w.pass = damp(w.pass || 0, 0, 1.6, dt); w.free = (w.free || 0) - dt;
    const tx = -gz * w.side, tz = gx * w.side, k = clamp((level - wall) * 1.1, -1.2, 1.2); if (gk > 0.25) aim = Math.atan2(tx + gx * k, tz + gz * k); else aim = w.a;
    if (w.dodge > 0) want = Math.max(want, 2.1);
    if (w.free < 0 && crowdEdge(w.x + Math.sin(w.a) * 1.6, w.z + Math.cos(w.a) * 1.6)) { w.mode = 'look'; w.t = 2.5 + Math.random() * 5; want = 0; }
    // rain that falls harder: whoever has no umbrella stands under a doorway
    if (rain > 0.76 && w.um < 0 && !w.mate && w.dodge < 0 && Math.random() < dt * 0.6) { w.mode = 'shelter'; w.t = 8 + Math.random() * 10; }
    // over the street, now and then, where nothing comes
    if (w.dodge < 0 && Math.random() < dt / 24 && gk > 0.6) { let D = 9; for (let s = 2; s < 64; s += 1) { const q = footD(w.x - gx * s, w.z - gz * s); if (q > w.L && s > 3.4) { D = s; break; } if (s === 63) D = 99; } if (D < 64 && crowdClear(w.x - gx * D / 2, w.z - gz * D / 2, D) && !crowdEdge(w.x - gx * D * 0.8, w.z - gz * D * 0.8)) { w.mode = 'cross'; w.to = Math.atan2(-gx, -gz) + (Math.random() - 0.5) * 0.5; w.mid = 0; w.t = D / 0.8 + 3; } }
    // each other
    if ((CROWD.tick + w.id) % 5 === 0 && d < 60) for (const q of CROWD.list) { if (q === w || q === w.mate || q.mode === 'with') continue; const ex = q.x - w.x, ez = q.z - w.z, e = Math.hypot(ex, ez); if (e > 2.6 || e < 0.01) continue; const fx = Math.sin(w.a), fz = Math.cos(w.a); if (ex * fx + ez * fz < 0) continue;
      const meet = q.mode === 'walk' && Math.cos(q.a - w.a) < -0.4;
      if (meet && band === 2 && !w.mate && !q.mate && e < 1.7 && G.time - w.chat > 70 && G.time - q.chat > 70 && w.id % 3 && !dawnHurry()) { for (const [a, b] of [[w, q], [q, w]]) { a.mode = 'talk'; a.t = 9 + (w.id % 7) * 1.4; a.pal = b; a.chat = G.time; } break; } // almost civil: they stop
      w.pass = w.id < q.id || !meet ? -0.95 : 0.25; w.wantLift = 1; break; } // one goes round towards the street, the other keeps to the wall; the umbrella goes up over the other one
  }
  // the quarter in the sky goes up another hand, or a bell is heard: everybody stops, the umbrella goes back, and they look up
  if (CROWD.up > 0 && !push && w.mode !== 'cross' && w.dodge < 0 && w.mode !== 'ask') { want = 0; aim = null; lookUp(w); }
  if (danger > 0) w.lets = null; else if (w.lets) { want = 0; aim = null; w.chk = 2.4; w.wantLift = 1; }
  // you: they step aside, or look at you until you do
  const rx = w.x - hx, rz = w.z - hz, fast = Math.hypot(CROWD.hvx, CROWD.hvz);
  if (!G.kart && d < 2.6 && w.mode !== 'fixed' && !G.cine) { const fx = Math.sin(w.a), fz = Math.cos(w.a), ahead = -(rx * fx + rz * fz) / (d || 1); if (d < 3) w.look = [hx, hz];
    if (w.mode === 'walk' && ahead > 0.55 && d < 1.7) { if (fast < 0.6) { w.still += dt; if (w.still < 1.5) want = 0; else w.pass = -1.5; w.wantLift = 1; } else { w.pass = wall > -1.3 ? -1.1 : 0.4; want *= 0.7; } } else w.still = Math.max(0, w.still - dt);
    if (d < 0.62) { const s = (0.62 - d) / (d || 1); w.x += rx * s; w.z += rz * s; } } else w.still = 0;
  if (!w.look && d < 10 && d > 2 && !G.kart && w.id % 4 && Math.sin(G.time * 0.45 + w.id * 1.7) > -0.3) w.look = [hx, hz]; // a glance for whoever carries a spear through the rain
  if (push) { const s = Math.min(0.14, dt * 5); w.x += w.pushX * s; w.z += w.pushZ * s; w.lift = 1; w.look = [hx, hz]; }
  if (w.talks > G.time) { w.look = [hx, hz]; w.wantLift = 1; }
  if (aim !== null) crowdTurn(w, aim, dt * (w.dodge > 0 ? 9 : 4.5));
  w.v = damp(w.v, want, 6, dt); if (w.v > 0.02) { w.x += Math.sin(w.a) * w.v * dt; w.z += Math.cos(w.a) * w.v * dt; w.step += w.v * dt; }
  if (w.v > 0.2) roundCar(w, X0, Z0, dt);
  wall = w.held > 10 ? landD(w.x, w.z) : footD(w.x, w.z); const car = wall > -0.34 ? parkedAt(w.x, w.z) : 9, house = car < 0.5 ? -landD(w.x, w.z) : 9;
  if (car < 0.5 && house < 0.5 && car > -0.3) { // between a car and a wall one goes sideways, in the middle; where it closes, back
    const e = 0.3, gx = landD(w.x + e, w.z) - landD(w.x - e, w.z), gz = landD(w.x, w.z + e) - landD(w.x, w.z - e), l = Math.hypot(gx, gz) || 1, s = clamp((car - house) / 2, -2 * dt, 2 * dt); w.x -= gx / l * s; w.z -= gz / l * s; if (car + house < 0.12 && parkedAt(X0, Z0) - landD(X0, Z0) > car + house) { w.x = X0; w.z = Z0; }
  } else if (wall > -0.34) { const under = parkedAt(X0, Z0) < -0.05; /* somebody has parked where they stand: out, at a run, not in a hop */ crowdField(w.x, w.z); const s = under ? Math.min(wall + 0.34, 2.6 * dt) : wall + 0.34; w.x -= cwG[0] * s; w.z -= cwG[1] * s; if (landD(w.x, w.z) > -0.05 || !under && parkedAt(w.x, w.z) < -0.05) { w.x = X0; w.z = Z0; if (w.mode === 'cross') w.mode = 'walk'; } }
  if ((w.chk -= dt) < 0) { w.chk = 2.4; if (w.mode === 'walk' && w.still <= 0 && Math.hypot(w.x - w.px, w.z - w.pz) < 0.5) { w.stuck = (w.stuck || 0) + 1; w.side = -w.side; if (w.stuck > 2) w.age = 999; } else w.stuck = 0; w.px = w.x; w.pz = w.z; }
}
const dawnHurry = () => false;
function crowdClear(x, z, r) { for (const c of CROWD.cars || []) { const t = 3, ex = c.x + Math.cos(c.h) * c.v * t, ez = c.z + Math.sin(c.h) * c.v * t; if (segDist(x, z, c.x, c.z, ex, ez) < r / 2 + 3) return false; } return Math.hypot(x - CROWD.hx, z - CROWD.hz) > 6 || !G.kart; }

// ---------- When somebody says something ----------

const nearestWalker = (x, z, r, f) => { let b = null, m = r; for (const w of CROWD.list) { const d = Math.hypot(w.x - x, w.z - z); if (d < m && (!f || f(w))) { m = d; b = w; } } return b; };
function stepStreetTalk(dt) {
  if (G.dialogue) { CROWD.splash = null; return; } // whoever passes keeps quiet while somebody speaks with you
  const x = CROWD.hx, z = CROWD.hz; if (CROWD.splash) { const w = CROWD.splash; CROWD.splash = null; say('splashed', { x: w.x, z: w.z, who: w }); }
  if ((CROWD.talkT = (CROWD.talkT || 0) - dt) > 0) return; CROWD.talkT = 0.25; if (quietAt(x, z)) return; const w = nearestWalker(x, z, G.kart ? 4.5 : 3.4, q => q.mode !== 'fixed' && q.mode !== 'ask' && !(q.heard > G.time - 40)); if (!w) return; const at = { x: w.x, z: w.z, who: w };
  if (w.still > 0.7 && moodBand(earthPiece(x, z)) === 0 && !(G.time - (MOODS.line.E042 ?? -1e9) < SAY_LINE) && !remarksBusy() && G.time > MOODS.next) { w.heard = G.time; MOODS.last.sour = MOODS.line.E042 = G.time; MOODS.next = G.time + SAY_GAP; const B = MOODS.bag.sour; if (B && B.includes('E042')) B.splice(B.indexOf('E042'), 1); MOODS.said.push([Math.round(G.time), 'E042']); streetVoice('E042', at); return; } // you stand in the way
  if (dragonOut() && Math.hypot(DG.x - w.x, DG.z - w.z) < 12 && say('dragon', at)) { w.heard = G.time; return; }
  if (buddyOut() && Math.hypot(BD.x / PX - w.x, BD.y / PX - w.z) < 3 && Math.random() < 0.2 && say('zap', at)) { w.heard = G.time; return; }
  if (say('street', at)) w.heard = G.time; else if (!remarksBusy() && Math.random() < 0.3) { w.heard = G.time; mutter(at); }
}
const dragonOut = () => !!DG.mode && !!DG.view && DG.view.visible !== false, buddyOut = () => !!BD.mode && BD.mode !== 'lake';

// ---------- Asking the way ----------
// They stop, turn, and point with the whole arm for five seconds and as long as their sentence lasts. target [x, z] in metres is what one can see from here.
function crowdAsk(w, target, id) { w.mode = 'ask'; w.point = target; w.still = 0; const s = id ? Voice.slow(EW[id][1]) : 3; w.t = 5 + s; w.lift = 1; if (id) { MOODS.line[id] = G.time; streetVoice(id, { x: w.x, z: w.z, who: w }); } return w; }
