// EARTH on wheels: what stands at the kerb can be driven, is left where it is left, and breaks for good when it is driven into a wall. How each thing
// handles is a row of numbers in js/drive.js; what it looks like from outside is js/wheelshapes.js; traffic is js/traffic.js. Metres, unless it says PX.
//   startRide(kind, car)   sit in something: city cab van moped trike bus tug trolley boat. G.kart = the ride, as on every world
//   pavementAt(x, z)       the strip along the walls, behind the kerb        wheelGround(x, z)  what is under the wheels: { name, dry, wet }
//   WHEELS.moving          everything on wheels that moves near you, new in every step: { x, z, h, v, len, wid, own }
//   WHEELS.onE             a job may take the key E for itself while you drive: a function that says true

const WHEELS = { world: null, moving: [], lights: [], onE: null, honkAt: null, list: [], drawn: '', dirty: true, wrecks: [], care: 0, bodies: [], bumpT: 0 };
const RIDE_NAME = { city: 'the small car', cab: 'the cab', van: 'the van', moped: 'the moped', trike: 'the three-wheeler', bus: 'the bus', tug: 'the tug', trolley: 'the trolleybus', boat: 'the boat', etown: 'the small electric car', family: 'the family car', taxi: 'the taxi' };
const PAINTS = { city: ['#5d6b74', '#a89f88', '#3f4f44', '#5a2f30', '#6f7170', '#5b4c40'], cab: ['#77602e', '#6e592c', '#7d6632'], van: ['#6f7170', '#a89f88', '#3f4f44', '#5b4c40'], moped: ['#4a5a52', '#6a3c34', '#3c4450', '#7a7462'], trike: ['#5f7f68', '#8a6a3c', '#77705f'], bus: ['#6e2a24'], tug: ['#5a4a22'], trolley: ['#ffffff'], boat: ['#8a5c3a', '#7d5a40', '#8c6a48'], etown: ['#566a61', '#8b8a83', '#46201d', '#75582a', '#2e4357', '#1c1f24', '#5c6166'], family: ['#2b3a4d', '#83837d', '#48191b', '#2b2e33', '#253d33', '#5f646a', '#17191d'], taxi: ['#23272d', '#17191d', '#646a70'] };
const onEarth = () => !!(LAND.layout && LAND.layout.city);
const roadRide = () => (G.kart && VEHICLES[G.kart.kind] && VEHICLES[G.kart.kind].road ? G.kart : null);

// ---------- The ground under the wheels ----------

// dry, wet: what a tyre holds, 1 = dry asphalt. drum: how loud it drums. A mended crack is gold: dry and warm.
const WHEEL_GROUND = { asphalt: { dry: 1, wet: 1, drum: 0.05 }, cobble: { dry: 0.95, wet: 0.85, drum: 1 }, granite: { dry: 0.97, wet: 0.88, drum: 0.35 }, grass: { dry: 0.72, wet: 0.62, drum: 0.1 }, plank: { dry: 0.92, wet: 0.76, drum: 0.7 }, plate: { dry: 0.88, wet: 0.7, drum: 0.5 }, gold: { dry: 1.1, wet: 1.1, drum: 0 }, water: { dry: 1, wet: 1, drum: 0 }, hall: { dry: 0.94, wet: 0.94, drum: 0.1 } };
for (const k in WHEEL_GROUND) WHEEL_GROUND[k].name = k;
const cellOf = (x, z) => { const N = EARTH.S + 1; return clamp(Math.round(z), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1); };
function wheelGround(x, z) { const P = earthPlan(), k = cellOf(x, z); if (typeof EG !== 'undefined' && EG.list.length && earthAt(P.hole, x, z) < 0.6 && P.over[k] > 0 && P.what[k] !== 2 && cityAt(x, z).ground === 'gold') return WHEEL_GROUND.gold; if (P.over[k] < 0) { const b = earthBridgeAt(x, z); return WHEEL_GROUND[b ? EARTH_GROUND[b[1]] : 'plate']; } if (P.hole[k] < 0) return WHEEL_GROUND[P.what[k] === 2 ? 'water' : 'cobble']; return WHEEL_GROUND[EARTH_GROUND[P.kind[k]]] || WHEEL_GROUND.asphalt; }
// The kerb stands where js/earthcity.js draws it: 1.75 m from the edge of every street that is neither a square of slabs nor a lawn.
const KERB = { at: 1.75, high: 0.12 };
function pavementAt(x, z) { const P = earthPlan(), k = cellOf(x, z), q = P.kind[k]; if (P.over[k] < 0 || q === 2 || q === 3 || q > 3) return false; const d = earthAt(P.road, x, z); return d > -KERB.at && d < 1; }
const tyreGrip = g => mix(g.dry, g.wet, sstep(0.04, 0.4, G.rain ? G.rain.k : 0.5)) * (G.rain ? G.rain.grip : 0.9);

// ---------- Sitting in it ----------

function startRide(kind, car = {}) {
  const V = VEHICLES[kind]; if (!V || !V.road) { startKart(Infinity, false, true); return G.kart; }
  if (roadRide()) getOut(true); if (car.x !== undefined) { G.player.x = car.x * PX; G.player.y = car.z * PX; } if (car.h !== undefined) G.player.angle = car.h;
  startKart(Infinity, false, true, kind); const k = G.kart; Object.assign(k, { paint: car.c || pick(PAINTS[kind]), name: RIDE_NAME[kind], load: car.load || 0, dents: car.d || 0, worn: car.worn || 0, tickets: car.n || 0, loan: car.id, pitch: 0, pitchV: 0, roll: 0, rollV: 0, grip: 0.9, slope: 0, bank: 0, tiltX: 0, tiltZ: 0, heave: 0, heaveV: 0, vgs: 0, kerb: 0, deck: 0, sense: 0, ox: 0, oz: 0, felt: 0 }); if (V.road.hull) { k.keep = keepAfloat; k.lift = boatLift; } // js/boats.js
  if (kind === 'tug' && car.trailers !== 0) { const n = car.trailers || 3; k.trail = []; let x = G.player.x / PX - Math.cos(k.heading) * 1.3, z = G.player.y / PX - Math.sin(k.heading) * 1.3; for (let i = 0; i < n; i++) { x -= Math.cos(k.heading) * 1.35; z -= Math.sin(k.heading) * 1.35; k.trail.push({ x, z, h: k.heading, vs: 0, v: 0 }); x -= Math.cos(k.heading) * 0.95; z -= Math.sin(k.heading) * 0.95; } }
  return k;
}
// You get out: it stays. At speed it is braked first.
function leaveRide() { const k = G.kart; if (WHEELS.onE && WHEELS.onE(k)) return; if (k.stay) return; if (k.kind === 'boat' && !boatQuay(G.player.x / PX, G.player.y / PX, k.heading)) { boatNo(); return; } if (Math.abs(k.speed) > 1.6 * PX || k.air > 0.1) { k.leave = true; return; } getOut(); }
function getOut(quiet) {
  const k = G.kart, p = G.player, W = VEHICLES[k.kind].road, x = p.x / PX, z = p.y / PX, c = Math.cos(k.heading), s = Math.sin(k.heading); humStopAll('drive-'); G.kart = null; delete G.prog.driving; if (R.kart) R.kart.visible = false; if (R.aria) R.aria.visible = true;
  const rec = { x: +x.toFixed(2), z: +z.toFixed(2), h: +k.heading.toFixed(3), k: k.kind, c: k.paint }; if (k.dents) rec.d = +k.dents.toFixed(1); if (k.worn) rec.worn = k.worn; if (k.tickets) rec.n = k.tickets; if (k.loan !== undefined) rec.id = k.loan; if (k.job) rec.job = k.job;
  if (!k.gone && !(k.kind === 'trolley' && !k.job)) { const L = earthProg().cars; L.push(rec); while (L.length > 4) dropStanding(L.shift()); addStanding(rec, true); }
  if (quiet) return; let spot = k.kind === 'boat' ? boatQuay(x, z, k.heading) || [LAND.safe.x / PX, LAND.safe.y / PX] : null; const off = W.wid / 2 + 0.62, under = (X, Z) => TR.cars.concat(WHEELS.bodies === TR.cars ? [] : WHEELS.bodies || []).some(o => { const w = VEHICLES[o.kind].road, dx = X - o.x, dz = Z - o.z, h = o.h || 0; return Math.abs(dx * Math.cos(h) + dz * Math.sin(h)) < w.len / 2 + 0.45 && Math.abs(-dx * Math.sin(h) + dz * Math.cos(h)) < w.wid / 2 + 0.45; }), tries = [[0.3, -off], [0.3, off], [-W.len / 2 - 0.7, 0], [W.len / 2 + 0.7, 0], [-1, -off], [-1, off], [0.3, -off - 0.7], [0.3, off + 0.7]]; for (let r = 2.4; r < 9; r += 0.8) for (let i = 0; i < 10; i++) tries.push([Math.cos(i * 0.628) * (W.len / 2 + r - 1.4), Math.sin(i * 0.628) * (W.wid / 2 + r - 1.4)]); /* in a jam: further out, but never into another car */ if (!spot) for (const [a, b] of tries) { const X = x + c * a - s * b, Z = z + s * a + c * b; if (landD(X, Z) < -0.4 && !blockedAt(X * PX, Z * PX, 12) && !under(X, Z)) { spot = [X, Z]; break; } }
  if (spot) { p.x = spot[0] * PX; p.y = spot[1] * PX; } p.angle = k.heading; p.dashCd = 0.3; p.kbx = p.kby = 0; if (canPlay()) { hiss(0.07, 0.16, 'lowpass', 900, 200, 0, 0, 0.7); voice('sine', 120, 60, 0.09, 0.2, 0.05, 0, 0.002); }
}

// ---------- What stands at the kerb ----------

// Once per town: a car every so often along every street, half on the pavement, always the same ones. What you took is somewhere else now.
const PIECE_KINDS = [['city', 'city', 'city', 'van', 'city', 'moped'], ['city', 'van', 'city', 'moped'], ['cab', 'cab', 'city', 'van'], ['city', 'city', 'van', 'cab'], ['moped'], ['moped'], ['trike', 'city', 'trike', 'moped']];
// Where nobody parks: [x from, z from, x to, z to] in metres. The square and the street before the city hall, the station's forecourt, its garden.
const NO_PARKING = [[455, 440, 520, 527], [452, 518, 526, 545], [574, 370, 624, 394], [508, 400, 566, 456]];
const MARKET_BAYS = [[90113, 424.7, 421.0, 0.03], [90114, 424.7, 431.8, -0.04]]; // id, x, z, heading
function standingPlan() {
  if (EARTH.standing) return EARTH.standing; const L = earthLanes(), out = [], P = Object.values(earthPlaces()); let id = 0;
  const runUp = (x, z) => { const a = leafA(x, z), b = Math.abs(leafB(x, z)); return a > -135 && a < 2 && b < 5.2 || a > 27 && a < 75 && b < 6.5; }; // the way to the raised bridge and where one comes down
  const narrow = []; for (const l of L.list) if (l.one && l.w < 5.6) narrow.push([l.pts[0], l.pts[1]], [l.pts[l.pts.length - 2], l.pts[l.pts.length - 1]]); // before a bridge one car wide nobody parks
  const free = (x, z, h, W) => { if (NO_PARKING.some(q => x > q[0] && z > q[1] && x < q[2] && z < q[3]) || ironUnder(x, z, h, W) || runUp(x, z) || W.wid > 1 && narrow.some(q => Math.hypot(q[0] - x, q[1] - z) < 34)) return false; const c = Math.cos(h), s = Math.sin(h), e = W.len / 2 - W.wid / 2; if (W.wid > 1) for (const q of out) { const w = VEHICLES[q.k].road, a = Math.abs((q.x - x) * c + (q.z - z) * s), b = Math.abs(-(q.x - x) * s + (q.z - z) * c) - (W.wid + w.wid) / 2; if (a < (W.len + w.len) / 2 + 4 && b > 0.5 && b < 5.6 && w.wid > 1) return false; } // between two that face each other a van and a clumsy driver have room
     for (const a of [-e, 0, e]) if (landD(x + c * a, z + s * a) > -W.wid / 2 - 0.04) return false; for (const q of P) if (Math.hypot(q.x - x, q.z - z) < 5.5) return false; for (const n of L.nodes) if (Math.hypot(n.x - x, n.z - z) < n.r + 3.2) return false; for (const q of out) if (Math.hypot(q.x - x, q.z - z) < (W.len + VEHICLES[q.k].road.len) / 2 + 0.6) return false; return true; };
  const onLoop = new Set(); for (const l of trolleyLoop()) { onLoop.add(l.id); if (l.twin !== undefined) onLoop.add(l.twin); } // nobody parks in a narrow street the trolleybus has to get through
  for (const l of L.list) {
    if (l.one || l.w < 7.9 || l.w < 10.5 && onLoop.has(l.id)) continue; const two = l.w >= 10, last = L.list[l.id + 1], outer = !last || last.from !== l.from || last.to !== l.to || last.side <= l.side; if (!outer || !two && l.id > l.twin) continue; let s = 5 + earthRnd(l.id, 1) * 8;
    while (s < l.len - 6) { const q = alongLane(l, s), kinds = PIECE_KINDS[l.piece], r = earthRnd(id, 3), kind = kinds[Math.floor(earthRnd(id, 2) * kinds.length)], W = VEHICLES[kind].road; if (r < 0.62) { // to the right of the lane, as far as the wall allows
      const rx = -Math.sin(q.h), rz = Math.cos(q.h); let o = 0; while (o < 9 && landD(q.x + rx * o, q.z + rz * o) < -W.wid / 2 - 0.05) o += 0.1; o -= 0.08; const x = q.x + rx * o, z = q.z + rz * o, h = q.h + (earthRnd(id, 4) - 0.5) * 0.09 + (earthRnd(id, 6) < 0.16 ? Math.PI : 0); let across = 0; if (onLoop.has(l.id)) while (across < 14 && landD(q.x - rx * across, q.z - rz * across) < 0) across += 0.5; if (o - W.wid / 2 > 1.32 && (!onLoop.has(l.id) || o + across > 10.8) && free(x, z, h, W)) // a bus has to come past
        out.push({ id, x, z, h, k: kind, c: PAINTS[kind][Math.floor(earthRnd(id, 5) * PAINTS[kind].length)], nap: earthRnd(id, 7) < 0.05 && kind !== 'moped' }); }
      id++; s += 6 + earthRnd(id, 8) * 9; }
  }
  // mopeds in the lanes no car can enter
  EARTH_STREETS.forEach((t, i) => { if (t[0] > 4.8 || t[1] === 3) return; for (let j = 2; j + 3 < t.length; j += 2) { const ax = t[j], az = t[j + 1], bx = t[j + 2], bz = t[j + 3], l = Math.hypot(bx - ax, bz - az), h = Math.atan2(bz - az, bx - ax); if (earthPiece(ax, az) === 4) continue; for (let s = 6; s < l - 5; s += 17) { const n = 5000 + i * 100 + j * 10 + s, side = earthRnd(n, 1) < 0.5 ? -1 : 1, o = t[0] / 2 - 0.5; if (earthRnd(n, 2) > 0.55) continue; const x = ax + (bx - ax) * s / l - Math.sin(h) * o * side, z = az + (bz - az) * s / l + Math.cos(h) * o * side; if (free(x, z, h, VEHICLES.moped.road)) out.push({ id: n, x, z, h, k: 'moped', c: PAINTS.moped[n % 4] }); } } });
  // three mopeds where one had to walk a hundred metres to the next car
  [[451, 74], [451, 98], [416, 108]].forEach(([x, z], i) => { const p = lanePoint(x, z), q = alongLane(p.l, p.s), W = VEHICLES.moped.road; for (const e of [1, -1]) { const rx = -Math.sin(q.h) * e, rz = Math.cos(q.h) * e; let o = 0; while (o < 9 && landD(q.x + rx * o, q.z + rz * o) < -W.wid / 2 - 0.12) o += 0.1; o -= 0.1; const X = q.x + rx * o, Z = q.z + rz * o; if (o > 0.8 && free(X, Z, q.h, W)) { out.push({ id: 90100 + i, x: X, z: Z, h: q.h, k: 'moped', c: PAINTS.moped[i % 4] }); return; } } });
  // Two in the painted bays beside the market hall (js/earthhome.js), nose to the square: they stand there before and after its street is home.
  for (const [i, x, z, h] of MARKET_BAYS) out.push({ id: i, x, z, h, k: 'city', c: PAINTS.city[i % 6] });
  // Round the taxi rank, where one takes the first car: each stands so that straight on is street, not the corner of a house or another car. A little askew, as people park who do not care any more.
  const rank = earthPlaces().taxi, open = (c, h) => { const w = VEHICLES[c.k].road.wid / 2, a = Math.cos(h), b = Math.sin(h); for (let d = 2; d < 120; d += 0.5) { for (const o of [-w, 0, w]) if (landD(c.x + a * d - b * o, c.z + b * d + a * o) > -0.1) return d; for (const q of out) if (q !== c && Math.hypot(q.x - c.x - a * d, q.z - c.z - b * d) < w + 1.9) return d; } return 120; };
  for (const c of out) if (Math.hypot(c.x - rank.x, c.z - rank.z) < 95) { const W = VEHICLES[c.k].road, e = W.len / 2 - W.wid / 2; let best = null; for (let i = -5; i <= 5; i++) { const h = c.h + i * 0.06; if ([-e, 0, e].some(a => landD(c.x + Math.cos(h) * a, c.z + Math.sin(h) * a) > -W.wid / 2 - 0.02) || ironUnder(c.x, c.z, h, W)) continue; const m = open(c, h) - 60 * Math.abs(i * 0.06); if (!best || m > best[0]) best = [m, h]; } if (best) c.h = best[1]; }
  for (const b of boatPlan()) out.push(b);
  return (EARTH.standing = out);
}

// ---------- Cars of today ----------
// Where a street is in 2026 again (homeAt, js/earthhome.js) other bodies stand in the same places: which one and in what colour is as fixed as the old one. A car changes only while it is nobody's:
// in the third of a second in which the lamp over it is dark, or where you do not see it. What you have taken, pushed or broken, and what drives, keeps its body as long as it lives.
const TODAY_CARS = { city: ['etown', 'family', 'etown'], van: ['family', 'etown'], cab: ['taxi'], bus: ['family'] }, isToday = k => k === 'etown' || k === 'family' || k === 'taxi';
const inToday = (x, z) => typeof homeAt === 'function' && homeAt(x, z);
function todayOf(c) { // the car of today in the place of this one, or null: { k, c, x, z }
  if (c.today !== undefined) return c.today; c.today = null; const K = TODAY_CARS[c.k]; if (!K) return null; const cs = Math.cos(c.h), sn = Math.sin(c.h);
  for (const k of [K[Math.floor(earthRnd(c.id, 9) * K.length)], 'etown']) { const W = VEHICLES[k].road, e = W.len / 2 - W.wid / 2, P = { x: c.x, z: c.z, h: c.h, k }, wall = () => Math.max(...[-e, 0, e].map(a => landD(P.x + cs * a, P.z + sn * a))) + W.wid / 2 + 0.04;
    for (let i = 0; i < 12 && wall() > 0; i++) { const gx = landD(P.x + 0.5, P.z) - landD(P.x - 0.5, P.z), gz = landD(P.x, P.z + 0.5) - landD(P.x, P.z - 0.5), l = Math.hypot(gx, gz) || 1; P.x -= gx / l * 0.02; P.z -= gz / l * 0.02; } // a little wider: a little further from the wall
    if (wall() > 0 || ironUnder(P.x, P.z, c.h, W) || W.len > VEHICLES[c.k].road.len && EARTH.standing.some(q => q !== c && Math.hypot(q.x - P.x, q.z - P.z) < (W.len + VEHICLES[q.k].road.len) / 2 + 0.7)) continue; P.c = PAINTS[k][Math.floor(earthRnd(c.id, 10) * PAINTS[k].length)]; return (c.today = P); }
  return null;
}
const standsNow = c => { const t = inToday(c.x, c.z) && todayOf(c); return t ? { ...c, ...t } : c; };
function swapStanding(c, t) { for (const w of c.walls) dropWall(w); Object.assign(c, t); c.at0 = [c.x, c.z]; c.walls = wallsOf(c); WHEELS.dirty = true; WHEELS.swaps = (WHEELS.swaps || 0) + 1; }
// One taxi waits in the last of the three bays before the station, on the road, with a free way straight on (the two others: NT_CARS, js/newtown.js). Whoever takes it finds it there again later: it comes while you look elsewhere.
const RANK_TODAY = [{ id: 90201, x: 584.1, z: 393.65, h: 0, k: 'taxi', c: PAINTS.taxi[0] }];
function rankToday(now) { const E = earthProg(); for (const c of RANK_TODAY) if (inToday(c.x, c.z) && (now || !inSight(c.x, c.z)) && !WHEELS.list.some(q => q.id === c.id) && !E.taken.some(q => q.id === c.id) && !(G.kart && G.kart.loan === c.id)) { if (now) crowdDrop(w => w.queue === undefined && Math.hypot(w.x - c.x, w.z - c.z) < 3); /* the town is just being laid out, nobody sees it: whoever walks there goes, not the taxi */ if (!crowdNear(c.x, c.z, 3).length) addStanding(c, false); } }
function carsComeHome(all) { // while the light runs through a street in every step; otherwise now and then, for what nobody sees
  if (typeof EHOME === 'undefined') return; const run = EHOME.run; if (!run && !all) return; if (run && WHEELS.homing !== run) { WHEELS.homing = run; for (const c of WHEELS.list) { c.lamp = null; if (homePart(c.x, c.z) !== run.n) continue; let d = 34; for (const l of run.L) { const q = Math.hypot(l.x - c.x, l.z - c.z); if (q < d) { d = q; c.lamp = l; } } } }
  for (const c of WHEELS.list) { if (!TODAY_CARS[c.k] || !c.at0 || c.rec || c.dead || c.job || c.leaf || c.clamp || !(run && c.lamp && c.lamp.hs === 1) && !(all && inToday(c.x, c.z) && !inSight(c.x, c.z)) || Math.hypot(c.x - c.at0[0], c.z - c.at0[1]) > 0.4) continue; const p = standingPlan().find(q => q.id === c.id), t = p && todayOf(p); if (t) swapStanding(c, t); }
  if (all) rankToday(false);
}
// A point on a lane, s metres after its beginning.
function alongLane(l, s, o = {}) { const P = l.pts; for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], d = Math.hypot(dx, dz); if (s <= d || i + 5 >= P.length) { const t = s / (d || 1); o.x = P[i] + dx * t; o.z = P[i + 1] + dz * t; o.h = Math.atan2(dz, dx); return o; } s -= d; } return o; }
const wallsOf = c => { const W = VEHICLES[c.k].road, e = Math.max(0, W.len / 2 - W.wid / 2), n = Math.ceil(2 * e / (0.45 * W.wid)) + 1, L = []; /* close together: with two of them for a family car one ran through between them */ for (let i = 0; i < n; i++) { const a = n > 1 ? -e + 2 * e * i / (n - 1) : 0, w = { x: (c.x + Math.cos(c.h) * a) * PX, y: (c.z + Math.sin(c.h) * a) * PX, r: W.wid / 2 * PX, car: c }; addCollider(w); L.push(w); } return L; };
// openWall looks through the whole town; a wall of ours is in the one cell it was put into
function dropWall(w) { const L = colliderGrid.get(`${Math.floor(w.x / COLLIDE_CELL)},${Math.floor(w.y / COLLIDE_CELL)}`), i = L ? L.indexOf(w) : -1; if (i >= 0) L.splice(i, 1); }
function addStanding(rec, yours) { const c = { ...rec, rec: yours ? rec : null, since: G.time, at0: yours ? null : [rec.x, rec.z] }; if (c.k === 'boat') c.y = boatLift(c.x, c.z); c.walls = c.k === 'boat' ? [] : wallsOf(c); WHEELS.list.push(c); WHEELS.dirty = true; return c; }
function dropStanding(rec) { const c = WHEELS.list.find(q => q === rec || q.rec === rec); if (!c) return; for (const w of c.walls) dropWall(w); WHEELS.list = WHEELS.list.filter(q => q !== c); WHEELS.dirty = true; }
function layWheels() { // when you arrive in the town
  if (WHEELS.world === R.world) for (const c of WHEELS.list) for (const w of c.walls) dropWall(w); // laid out again in the same town: take the old ones away first
  if (typeof lastOff === 'function') lastOff(); WHEELS.world = R.world; WHEELS.falling = WHEELS.lost = null; WHEELS.list = []; WHEELS.wrecks = []; WHEELS.dirty = true; WHEELS.onE = null; const E = earthProg(), b = G.prog.driving; if (b && !G.kart) { delete G.prog.driving; if (b.w === 'earth' && b.k) E.cars.push({ x: b.x / PX, z: b.y / PX, h: b.h, k: b.k, c: b.c }); while (E.cars.length > 4) E.cars.shift(); }
  const gone = new Set([...E.taken.map(q => q.id), ...E.cars.map(q => q.id)]); if (typeof HOME_CARS !== 'undefined') Object.assign(HOME_CARS, TODAY_CARS); WHEELS.homing = null; for (const c of standingPlan()) if (!gone.has(c.id)) addStanding(standsNow(c), false); for (const c of E.cars) addStanding(c, true); rankToday(true); if (typeof layTraffic === 'function') layTraffic();
}
function borrow(c) {
  const p = G.player, E = earthProg(); dropStanding(c); if (c.rec) E.cars = E.cars.filter(q => q !== c.rec); else if (c.id !== undefined) E.taken.push({ id: c.id, t: Math.round(G.prog.playTime || 0) });
  p.x = c.x * PX; p.y = c.z * PX; p.angle = c.h; const k = startRide(c.k, c); if (c.job && c.job === earthJob) { k.job = c.job; k.tough = c.k === 'trolley'; WHEELS.jobDrive = true; } if (c.nap) wakeSleeper(); saveGame();
}
// What was borrowed and left alone for ten minutes, out of sight, stands at its old place again. With a ticket on it.
// What you left or broke in a street too narrow to pass it is towed away as soon as you are out of sight; a job that sets out has the way cleared before you.
function towAway(near = 55, now = false) {
  const E = earthProg(), x = G.player.x / PX, z = G.player.y / PX; for (const c of WHEELS.list) if (c.at0 && !c.rec && !c.dead && !c.job && Math.hypot(c.x - c.at0[0], c.z - c.at0[1]) > 0.4 && Math.hypot(c.x - x, c.z - z) > near && (now || !inSight(c.x, c.z))) { for (const w of c.walls) dropWall(w); [c.x, c.z] = c.at0; c.walls = wallsOf(c); WHEELS.dirty = true; } // pushed out into the road: its owner has put it back
  for (const c of WHEELS.list.filter(c => (c.rec || c.dead) && !c.job && !c.leaf && c.k !== 'boat')) { if (Math.hypot(c.x - x, c.z - z) < near || !now && inSight(c.x, c.z)) continue; const q = lanePoint(c.x, c.z); if (!q || q.l.w > 8.2 || q.d > q.l.w) continue; dropStanding(c.rec || c); WHEELS.wrecks = WHEELS.wrecks.filter(w => w !== c); if (c.rec) { E.cars = E.cars.filter(w => w !== c.rec); if (c.id !== undefined && !E.taken.some(t => t.id === c.id)) E.taken.push({ id: c.id, t: Math.round(G.prog.playTime || 0) }); } }
}
function returnBorrowed(dt) {
  carsComeHome(false); if ((WHEELS.backT = (WHEELS.backT || 0) - dt) > 0) return; WHEELS.backT = 9; towAway(); carsComeHome(true); const E = earthProg(), now = G.prog.playTime || 0, x = G.player.x / PX, z = G.player.y / PX;
  for (const t of E.taken.slice()) { if (now - t.t < 600 || roadRide() && G.kart.loan === t.id) continue; const c = standingPlan().find(q => q.id === t.id) || RANK_TODAY.find(q => q.id === t.id), mine = E.cars.find(q => q.id === t.id); if (!c || Math.hypot(c.x - x, c.z - z) < 150 || mine && Math.hypot(mine.x - x, mine.z - z) < 150) continue; if (mine) { dropStanding(mine); E.cars = E.cars.filter(q => q !== mine); } E.taken = E.taken.filter(q => q !== t); addStanding({ ...standsNow(c), n: 1 }, false); }
}
// One in twenty has somebody asleep on the back seat (lines E086 to E088, js/earthwords.js).
function wakeSleeper() { G.kart.nap = { t: 2.5, n: 0 }; }
function stepSleeper(k, dt) { const n = k.nap; if (!n) return; n.t -= dt; if (n.t <= 0 && n.n < 2 && !remarksBusy()) { roadLine(n.n ? 'E087' : 'E086'); n.n++; n.t = 14; } if (n.n > 0 && !n.hard && k.ax < -5 && k.brakeK > 0.8 && !remarksBusy()) { n.hard = 1; roadLine('E088'); } }

// ---------- Driving in the town ----------

const RB = { x: 0, y: 0, r: 0 }, bodyCircles = {};
function circlesOf(kind) { if (bodyCircles[kind]) return bodyCircles[kind]; const W = VEHICLES[kind].road, r = W.wid / 2, e = Math.max(0, W.len / 2 - r), n = e < 0.05 ? 1 : Math.ceil(2 * e / (r * 1.5)) + 1, L = []; for (let i = 0; i < n; i++) L.push(n > 1 ? -e + 2 * e * i / (n - 1) : 0); return (bodyCircles[kind] = { r, L }); }
// The iron posts round the square before the city hall (the list is made in js/earthhotel.js). They stand 1.4 m apart: a moped and whoever walks go between two of them. For anything wider
// two neighbours are one low wall, so that a car scrapes along a row and does not catch on every single post.
const IRON = { of: null, cells: null, r: 0.085, x: 0, z: 0, gap: 1.2 }, NO_POSTS = [];
function ironNear(x, z) { // [ax, az, bx, bz] from post to post, and every post alone, within four metres of here
  if (typeof earthPosts !== 'function') return NO_POSTS; const L = earthPosts(); if (IRON.of !== L) { IRON.of = L; IRON.cells = new Map(); const put = q => { const i0 = Math.floor(q[0] / 4), j0 = Math.floor(q[1] / 4); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (i0 + i) * 4096 + j0 + j; if (IRON.cells.has(k)) IRON.cells.get(k).push(q); else IRON.cells.set(k, [q]); } };
    L.forEach((q, n) => { put([q[0], q[1], q[0], q[1]]); for (let m = n + 1; m < L.length; m++) if (Math.abs(L[m][0] - q[0]) < 1.6 && Math.hypot(L[m][0] - q[0], L[m][1] - q[1]) < 1.6) put([q[0], q[1], L[m][0], L[m][1]]); }); }
  return IRON.cells.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)) || NO_POSTS;
}
// How far a round piece of a body (metres) has to go to be clear of the nearest of them: IRON.x and .z, or false.
function ironTouch(x, z, r) {
  let far = 0; for (const q of ironNear(x, z)) { const ux = q[2] - q[0], uz = q[3] - q[1], l = ux * ux + uz * uz; if (l > 0 && r * 2 < IRON.gap) continue; const t = l > 0 ? clamp(((x - q[0]) * ux + (z - q[1]) * uz) / l, 0, 1) : 0, X = x - q[0] - ux * t, Z = z - q[1] - uz * t, d = Math.hypot(X, Z), m = r + IRON.r; if (d < m && d > 0.001 && m - d > far) { far = m - d; IRON.x = X / d * far; IRON.z = Z / d * far; } }
  return far > 0;
}
const ironUnder = (x, z, h, W) => { const e = Math.max(0, W.len / 2 - W.wid / 2); for (const a of [-1, -0.5, 0, 0.5, 1]) if (ironTouch(x + Math.cos(h) * a * e, z + Math.sin(h) * a * e, W.wid / 2)) return true; return false; };
// Pushes a long body out of walls, posts, standing cars and moving ones: at every place along its side, so a bus can catch its tail. Answers { nx, ny, far, what, other } or null.
const TOUCH = { nx: 0, ny: 0, far: 0, turn: 0, car: null, other: null, iron: false, ov: 0 };
function touchBody(at, heading, kind, me, keep = keepOnLand) {
  const { r, L } = circlesOf(kind), R0 = r * PX, T = TOUCH, hull = kind === 'boat'; const high = !!me && me.air > 1.15; let dx = 0, dy = 0, turn = 0; T.car = T.other = null; T.iron = false; // high: over fences, bollards and parked cars
  T.ov = 0;
  for (let pass = 0; pass < 2; pass++) { const c = Math.cos(heading), s = Math.sin(heading); let any = false;
    for (const a of L) {
      const e = RB; e.x = at.x + c * a * PX; e.y = at.y + s * a * PX; e.r = R0; const x0 = e.x, y0 = e.y; keep(e, R0);
      const cx = Math.floor(e.x / COLLIDE_CELL), cy = Math.floor(e.y / COLLIDE_CELL); if (!high) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of colliderGrid.get(`${cx + i},${cy + j}`) || []) { if (hull) break; const X = e.x - q.x, Y = e.y - q.y, d = Math.hypot(X, Y), m = q.r + R0; if (d < m && d > 0.001) { e.x = q.x + X / d * m; e.y = q.y + Y / d * m; if (q.car) T.car = q.car; } }
      if (!high && !hull && !(me && me.hall) && ironTouch(e.x / PX, e.y / PX, r)) { e.x += IRON.x * PX; e.y += IRON.z * PX; T.iron = true; }
      for (const o of hull ? boatsNear(at) : WHEELS.bodies) { if (high || o === me || Math.abs(o.x - at.x / PX) > 14 || Math.abs(o.z - at.y / PX) > 14) continue; const O = circlesOf(o.kind), oc = Math.cos(o.h), os = Math.sin(o.h); for (const b of O.L) { const X = e.x - (o.x + oc * b) * PX, Y = e.y - (o.z + os * b) * PX, d = Math.hypot(X, Y), m = O.r * PX + R0; if (d < m && d > 0.001) { e.x += X / d * (m - d); e.y += Y / d * (m - d); T.other = o; } } }
      const ex = e.x - x0, ey = e.y - y0; if (ex * ex + ey * ey < 1e-4) continue; any = true; at.x += ex; at.y += ey; dx += ex; dy += ey; turn += a * (c * ey - s * ex) / PX;
    }
    if (!any) break;
  }
  const far = Math.hypot(dx, dy); if (far < 0.02) return null; T.nx = dx / far; T.ny = dy / far; T.far = far; T.turn = turn; return T;
}
// However steep and wet the street: whoever steps on it gets up it, slowly. Nobody hangs for ever on the hill where a walker has stopped them.
function climbOf(k, V, inp) {
  const W = V.road, s = k.slope, G1 = WHEELCORE.g * 0.85; if (s > 0 && inp.throttle > 0) return Math.min(s, (Math.min(roadPull(0) * V.top * W.pull * (1 - 0.22 * (k.load || 0)), 9 * k.grip) - 1.2) / G1);
  return s < 0 && inp.throttle < 0 && k.speed < 0.3 * PX ? Math.max(s, -(V.top * 0.16 * W.pull - 0.2) / G1) : s;
}
const CAR_ENDS = 8.6; // m/s straight into something: the end of a car (31 km/h)
const CAR_LIVES = [3, 2, 1]; // how many such hits it takes, by level. Before the last one the engine dies for a moment, and from then on the bonnet steams: one sees that it will not bear many more

// Wedged: between two walls, across a lane, behind a post. Whoever has wanted to go on for a while and has not come three metres from the spot is brought back to the road, slowly, as if the
// wheels had found their grip after all. Nobody mentions it. On the hardest level it takes much longer.
// Stuck, for whatever reason: twelve seconds of pushing without getting away, and the small line under the goal says what helps, once per place. After twenty-five it says that R does it. Only R ever moves anybody: in a short dark the
// vehicle then stands on the nearest free street, facing the way it leads; load, plates and time stay as they are. To and fro in a lane counts too, as long as it touches the walls.
const cannotFree = k => k.kind === 'boat' || k.hall || k.air > 0 || !!k.keep || k.limit === 0 || k.stay || k.pull || k.leave || k.dead > 0 || !!JW.cut;
function bogged(k, inp, x, z, hit, dt) {
  const B = k.bog || (k.bog = { x, z, X: x, Z: z, t: 0, still: 0, said: 0 }); if (Math.hypot(x - B.X, z - B.Z) > 3) { B.X = x; B.Z = z; B.still = 0; } if (Math.hypot(x - B.x, z - B.z) > 9) { B.x = x; B.z = z; B.t = B.said = 0; CW.stuck = ''; }
  if (CW.stuck && (CW.stuckT -= dt) < 0) CW.stuck = ''; if (cannotFree(k) || inp.throttle === 0) return; B.still += dt; if (hit || B.still > 2) B.t += dt; const say = t => { CW.stuck = t; CW.stuckT = 9; GUIDE.shown = Math.max(GUIDE.shown, 9); questBoxAt = -9; };
  if (B.said < 1 && B.t > 12) { B.said = 1; const T = k.toldAt || (k.toldAt = []); if (!T.some(q => Math.hypot(q[0] - x, q[1] - z) < 9)) { T.push([x, z]); say(`Stuck? ${K('s')} backs up, ${K('e')} lets you out.`); } } else if (B.said < 2 && B.t > 25) { B.said = 2; say(`Still stuck? ${K('r')} puts you back on the road.`); }
}
function freeRide() { // R, js/earthtale.js
  const k = roadRide(), B = k && k.bog; if (!B || B.t < 25 || cannotFree(k) || G.cine || G.dialogue) return false; const x = G.player.x / PX, z = G.player.y / PX; let Q = null, i = 0; if (JW.guide && (k.job || LD.on)) { Q = JW.guide.P; i = JW.guide.i; }
  else { const g = earthGoal() || earthPlaces().busstop; CW.lane = null; const P = roadFrom(x, z, g), at = P[CW.lane ? CW.lane.road : 1]; if (P.length < 4 || !at) return false; Q = routeOf(P).P; let d = 1e9; Q.forEach((q, j) => { const e = Math.hypot(q[0] - at[0], q[1] - at[1]); if (e < d) { d = e; i = j; } }); }
  k.bog = null; CW.stuck = ''; WHEELS.backs = (WHEELS.backs || 0) + 1; cutBlack(() => { if (roadRide() === k) { setBack(k, Q, Math.min(Q.length - 3, i + 2)); earthHelp(); } }, 0.3); return true;
}
function wayOut(k, inp, dt) {
  const p = G.player, x = p.x / PX, z = p.y / PX, S = k.outing; if (S) { if (S.t < 1) return; k.outing = null; k.wedge = null; }
  const W = k.wedge || (k.wedge = { x, z, t: 0, hit: 0 }); W.hit -= dt; if (Math.hypot(x - W.x, z - W.z) > 3) { W.x = x; W.z = z; W.t = 0; } if (inp.throttle !== 0 && W.hit > 0) W.t += dt; bogged(k, inp, x, z, W.hit > 0, dt); if (W.t < [11, 15, 50][easyWay()] || k.kind === 'boat' || k.hall || k.air > 0 || k.keep) return; W.t -= 4;
  const g = JW.guide, L = [], see = (X, Z, h) => { if (Math.hypot(X - x, Z - z) < 18) L.push([X, Z, h]); }; if (g && k.job) for (const j of [0, 1, 2, 3, 4, -1, -2, 5, 6, -3, -4, 7, 8]) { const i = g.i + j, P = g.P; if (i > 0 && i + 1 < P.length) see(P[i][0], P[i][1], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])); }
  const q = lanePoint(x, z, VEHICLES[k.kind].road.wid > 2.2 ? 5 : 0); if (q) for (const o of [0, 3, -3, 6, -6, 9, -9, 12]) { const a = alongLane(q.l, Math.max(0.1, q.s + o)); see(a.x, a.z, Math.abs(angleOff(k.heading, a.h)) > Math.PI / 2 && !k.job ? a.h + Math.PI : a.h); }
  for (const [X, Z, h] of L) { if (touchBody({ x: X * PX, y: Z * PX }, h, k.kind, k)) continue; const far = Math.hypot(X - x, Z - z), a = angleOff(k.heading, h); k.outing = { t: 0, T: Math.max(1.6, far / 1.5, Math.abs(a) / 0.5), x, z, X, Z, h: k.heading, a }; k.speed = 0; WHEELS.outs = (WHEELS.outs || 0) + 1; return; }
}
function updateRoad(dt, k, raw) {
  const p = G.player, V = VEHICLES[k.kind], W = V.road, inp = DRIVE_IN; inp.throttle = raw.throttle; inp.steer = raw.steer; inp.drift = raw.drift || held(' '); k.scrapeT -= dt; k.touchT = (k.touchT || 0) - dt; WHEELS.bumpT -= dt;
  if (k.leave) { inp.throttle = k.speed > 0 ? -1 : 0; inp.steer *= 0.5; if (Math.abs(k.speed) < 1.2 * PX && !(k.air > 0)) { k.speed = 0; getOut(); return; } }
  if (k.pull) { inp.throttle = k.speed > 0 ? -1 : 0; if (Math.abs(k.speed) < 0.6 * PX) { k.speed = 0; k.pull = false; } } // somebody has their hand on the red handle
  if (WHEELS.bot) WHEELS.bot(k, inp, dt); if (k.lead > 0 && k.job && typeof leadWheel === 'function') leadWheel(k, inp, JW.guide, k.lead); if (!inp.drift) k.shiftOff = false; else if (inp.throttle > 0.3 && Math.abs(k.speed) < 3 * PX && Math.abs(k.vgs || 0) < 1.5) k.shiftOff = true; if (k.shiftOff) inp.drift = false; /* started off with Shift held down: no handbrake until it is let go once */ if (k.limit === 0) { inp.throttle = k.speed > 6 ? -1 : 0; inp.drift = false; if (Math.abs(k.speed) < 0.3 * PX) k.speed = 0; } if (k.dead > 0) { k.dead -= dt; inp.throttle = 0; } if (k.stick && inp.throttle > -0.5) inp.throttle = 1; // limit 0: it is to stand still; stick: the pedal of an old cab
  wayOut(k, inp, dt); if (k.outing) { inp.throttle = inp.steer = 0; k.speed = 0; }
  let x = p.x / PX, z = p.y / PX; const ch = Math.cos(k.heading), sh = Math.sin(k.heading);
  if ((k.sense -= dt) <= 0) { k.sense = 0.05; const g = k.on = k.hall ? WHEEL_GROUND.hall : wheelGround(x, z); k.grip = W.hull ? 1 : k.hall ? g.dry : tyreGrip(g); const e = Math.max(1.2, W.L / 2); k.slope = W.hull ? 0 : (hillAt(x + ch * e, z + sh * e) - hillAt(x - ch * e, z - sh * e) + (k.lift ? k.lift(x + ch * 0.5, z + sh * 0.5) - k.lift(x - ch * 0.5, z - sh * 0.5) : 0) * 2 * e) / (2 * e); k.bank = W.hull ? 0 : (hillAt(x - sh, z + ch) - hillAt(x + sh, z - ch)) / 2; k.crowd = W.hull ? null : crowdNear(x, z, 9 + Math.abs(k.speed) / PX * 1.9); }
  k.will = inp.throttle; careFor(k, x, z, ch, sh, W, dt);
  const h0 = k.heading, vb = k.vy, did = driveStep(k, inp, dt, V, { grip: k.grip, slope: climbOf(k, V, inp), load: k.load, top: k.limit || 1, g: k.airG }), ox = p.x, oy = p.y; let ax = k.ax, ay = k.ay;
  roadMove(p, k, V, dt, h0); if (p.kbx || p.kby) { p.x += p.kbx * dt; p.y += p.kby * dt; p.kbx *= Math.pow(0.001, dt); p.kby *= Math.pow(0.001, dt); }
  if (k.hold2) k.hold2(k, p, dt); // a job's own rails: the wires, a quay
  const T = touchBody(p, k.heading, k.kind, k, k.keep || keepOnLand); if (T) { const was = k.speed; if (T.other || T.car) shoveCar(k, T, inp, dt); roadHit(k, p, T, dt, inp); if (!G.kart) return; if (k.wedge) k.wedge.hit = 1.5; ax += clamp((k.speed - was) / PX / dt, -60, 60); } else k.stuck = Math.max(0, k.stuck - dt * 2); if (W.hull) boatFree(k, p, inp, dt); // js/boats.js
  if (k.outing) { const S = k.outing; S.t = Math.min(1, S.t + dt / S.T); const e = easeIO(S.t); p.x = mix(S.x, S.X, e) * PX; p.y = mix(S.z, S.Z, e) * PX; k.heading = k.course = S.h + S.a * e; k.speed = 0; }
  if (k.trail) { x = p.x / PX; z = p.y / PX; trailStep(k.trail, x - Math.cos(k.heading) * 1.3, z - Math.sin(k.heading) * 1.3, k.heading, dt, k.grip); for (const t of k.trail) { const e = { x: t.x * PX, y: t.z * PX, r: 24 }; if (keepOnLand(e, 24)) { t.x = e.x / PX; t.z = e.y / PX; t.vs *= 0.3; } } }
  p.angle = k.heading; x = p.x / PX; z = p.y / PX; const went = dist(ox, oy, p.x, p.y) / PX; { const fwd = ((p.x - ox) * Math.cos(k.heading) + (p.y - oy) * Math.sin(k.heading)) / dt, over = Math.abs(k.speed) - Math.max(0, fwd * Math.sign(k.speed)); if (T && over > 0.4 * PX) k.speed -= Math.sign(k.speed) * over * Math.min(1, dt * 14); } // held by a wall: it does not say it drives
  k.wheel += went / 0.31 * (k.speed < 0 ? -1 : 1); k.way = (k.way || 0) + went;

  // Up and down: the springs feel every change of the slope; over a crest, fast enough, the wheels leave the ground.
  k.deck = k.lift ? k.lift(x, z) : 0; const h = W.hull ? 0 : hillAt(x, z) + k.deck, // deck: a raised road, metres above the ground
    v = Math.abs(k.speed) / PX; if (went < 1.6 && k.gh !== null) { const vg = (h - k.gh) / dt; if (k.air > 0) k.air = Math.max(0.001, k.air - (h - k.gh)); else { if (k.vgs - vg > 1.7 && v > 8.5 && k.vgs > -0.6) { k.vy = Math.max(0.3, k.vgs * 0.92); k.air = Math.max(0.001, k.gh - h); } } const kick = vg - k.vgs; k.heaveV -= clamp(kick, -3, 3) * Math.min(1, dt * 9) * 0.5; k.vgs += kick * Math.min(1, dt * 9); } k.gh = h;
  const front = pavementAt(x + ch * W.L / 2, z + sh * W.L / 2), rear = pavementAt(x - ch * W.L / 2, z - sh * W.L / 2), kerb = (front ? 1 : 0) + (rear ? 2 : 0); k.jolt = 0; if (!W.hull && !k.hall && kerb !== k.kerb && !(k.air > 0)) { if (v > 0.6) { const q = Math.min(1, v / 7); k.jolt = v; k.heaveV += 0.55 * q * (kerb > k.kerb ? 1 : -0.7); k.rollV += (Math.random() - 0.5) * 1.1 * q; k.speed *= 1 - 0.05 * q; kerbSound(q); if (v > 3) shakeCamera(1.6 + 1.6 * q); } k.kerb = kerb; } k.onPave = kerb > 0;
  const w0 = TAU * W.hz * 1.15; k.heaveV += (-w0 * w0 * k.heave - 2 * W.damp * w0 * k.heaveV) * dt; k.heave = clamp(k.heave + k.heaveV * dt, -0.13, 0.13); const tk = Math.min(1, dt * 9); k.tiltX += (k.slope - k.tiltX) * tk; k.tiltZ += (k.bank - k.tiltZ) * tk;
  k.nose = (k.nose || 0) + ((k.air > 0.3 ? clamp(k.vy / Math.max(6, v), -0.45, 0.4) : 0) - (k.nose || 0)) * Math.min(1, dt * (k.air > 0.3 ? 2.6 : 12)); // in the air it follows its own flight
  for (const e of did) if (e === 'land') { const q = k.landK = clamp((k.vgs - vb) / 7, 0.1, 1.5); landSound(k.kind, q); shakeCamera(3 + 5 * q); k.heaveV -= 1.1 * q; k.jolt = Math.max(k.jolt, 3 + 5 * q); }
  k.felt = Math.hypot(ax, ay); k.rideAx = ax; k.rideAy = ay; if (k.on && k.on.name !== k.wasOn) { if (k.on.name === 'plate' && v > 2 && canPlay()) plateRing(v); k.wasOn = k.on.name; }
  if (k.kind !== 'boat' && earthAt(earthPlan().hole, x, z) < -0.2 && earthPlan().over[cellOf(x, z)] > 0.6 && !(k.air > 0.2) && !(k.deck > 0.3) && !k.hall && (landD(x, z) > 0.4 || k.overGap)) { k.gone = true; intoSeam(k); return; }
  stepSleeper(k, dt); p.hazardT -= dt; p.invuln -= dt; p.depth = 0; p.breath = BREATH;
}
// Somebody stands there. The car holds back by itself, as anybody would: walking pace close beside people, somewhat faster past those on the pavement, and time to stop in front of them.
const carThere = (x, z) => parkedAt(x, z) < 0.1 || WHEELS.moving.some(c => Math.abs(c.v) < 0.6 && Math.abs((x - c.x) * Math.cos(c.h) + (z - c.z) * Math.sin(c.h)) < c.len / 2 + 0.1 && Math.abs((z - c.z) * Math.cos(c.h) - (x - c.x) * Math.sin(c.h)) < c.wid / 2 + 0.1); // the body of one that stands
// Somebody stands before a bumper that wants to move and has nowhere to go but where they are: they take the nearest free piece of pavement, at a walk.
function makeRoom(w, x, z, c, s, W, dt, way) {
  if (w.fixedPlace || !(dt > 0)) return; const at = (X, Z, e, f, m) => { const a = (X - x) * c + (Z - z) * s, b = Math.abs(-(X - x) * s + (Z - z) * c); return a > -W.len / 2 - e && a < W.len / 2 + f && b < W.wid / 2 + m; };
  const inWay = (X, Z) => at(X, Z, 0.4, way ? 0.4 : 7, 0.55) || !!way && way.some(q => Math.hypot(X - q[0], Z - q[1]) < q[2]); if (way && !inWay(w.x, w.z)) return; // way: the line it will take, and those of others that wait. In a bend that is not straight ahead, and whoever is beside it walks on
  let best = null, most = 1e9; const reach = (X, Z) => [0.3, 0.6, 0.9].every(k => { const u = mix(w.x, X, k), v = mix(w.z, Z, k); return landD(u, v) < -0.3 && !at(u, v, 0, 0, 0.1) && !carThere(u, v); }); // nobody walks through it to get out of its way, or through another one that stands
  if (w.room && w.led > 0 && !inWay(...w.room)) best = w.room; /* once chosen it stays, or they step to and fro between two */ else for (let r = 0.8; r < 7 && !best; r += 0.6) for (let i = 0; i < 16; i++) { const X = w.x + Math.cos(i * TAU / 16) * r, Z = w.z + Math.sin(i * TAU / 16) * r; if (landD(X, Z) > -0.45 || inWay(X, Z) || carThere(X, Z)) continue; const e = r - 0.05 * Math.min(6, -landD(X, Z)); if (e < most && reach(X, Z)) { most = e; best = [X, Z]; } }
  w.room = best; if (!best) return; w.led = 0.3; const dx = best[0] - w.x, dz = best[1] - w.z, d = Math.hypot(dx, dz) || 1, g = Math.min(d, 1.9 * dt); if (carThere(w.x + dx / d * g, w.z + dz / d * g) && !carThere(w.x, w.z)) { w.room = null; return; } w.x += dx / d * g; w.z += dz / d * g; w.v = g / dt; if (w.v > 0.2) w.a = Math.atan2(dx, dz); w.step += g; w.lift = 1; return true; // and stands still when it is there
}
// The last rule, whatever went wrong before it: nobody is ever under something that rolls. Whoever would be springs sideways, off its line, as people do.
function springAside(L, x, z, h, W, v, dt, car) {
  const c = Math.cos(h), s = Math.sin(h); for (const q of L) { const w = q.w; if (!w) continue; const X = w.x - x, Z = w.z - z, a = X * c + Z * s, b = -X * s + Z * c, side = W.wid / 2 + 0.34 - Math.abs(b), ahead = Math.abs(a) - W.len / 2; if (side <= 0 || ahead > 0.35 + v * 0.22 || a < 0 && ahead > 0.3) continue; let to = b < 0 ? -1 : 1; const free = t => { const X = w.x - s * t * (side + 0.05), Z = w.z + c * t * (side + 0.05); return landD(X, Z) < -0.2 && parkedAt(X, Z) > 0; }; if (!free(to)) { if (free(-to) && W.wid / 2 + Math.abs(b) < 1.3) to = -to; else { if (car) car.v = Math.max(0, car.v - 22 * dt); continue; } }
    const g = Math.min(to * b > 0 ? side : W.wid + 0.68 - side, 5.5 * dt); w.x -= s * to * g; w.z += c * to * g; w.lift = 1; w.dodge = 0.8; w.dl = 0.45; if (w.mode === 'cross') w.v = Math.max(w.v, 2.4); }
}
function careFor(k, x, z, ch, sh, W, dt) {
  const L = k.crowd; k.nearest = 99; if (!L || !L.length) return; if (Math.abs(k.speed) > 0.05 * PX) springAside(L, x, z, k.speed < 0 ? k.heading + Math.PI : k.heading, W, Math.abs(k.speed) / PX, dt, null); const v = k.speed / PX, dir = Math.abs(v) > 0.15 ? Math.sign(v) : k.will < 0 ? -1 : 1; let most = 99, slow = false; // whoever walks before the bumper for more than a second hears the engine and steps aside
  for (const q of L) { const X = q.x - x, Z = q.z - z, a = (X * ch + Z * sh), b = Math.abs(-X * sh + Z * ch) - W.wid / 2 - (q.r || 0.25), f = Math.abs(a) - W.len / 2 - (q.r || 0.25), gap = f > 0 && b > 0 ? Math.hypot(f, b) : Math.max(f, b); k.nearest = Math.min(k.nearest, gap); const front = a * dir > 0 && f > -0.7 && b < 0.3; if (gap < 1.5) most = Math.min(most, gap < 0.55 ? (front ? clamp((f - 0.25) * 5, 0, 1.4) : 1.4) : !front && pavementAt(q.x, q.z) ? mix(2.6, 6, (gap - 0.55) / 0.95) : mix(1.6, 3.2, (gap - 0.55) / 0.95)); if (front && f < 5 && b < 0.2 && Math.abs(k.will || 0) > 0.2 && Math.abs(v) < 3.4) slow = true; if (front && (f < 1.3 && Math.abs(v) < 1.6 || f < 5 && k.behind > 1.1) && Math.abs(k.will || 0) > 0.2 && q.w) makeRoom(q.w, x, z, ch * dir, sh * dir, W, dt); if (a * dir > 0) { const turn = Math.abs(k.yr || 0) * 0.5 * Math.abs(a) + 0.45; if (b < turn) most = Math.min(most, 1.4 + Math.sqrt(2 * 7.5 * Math.max(0, f - 1.2 - Math.abs(v) * 0.12))); } }
  k.behind = slow ? Math.min(2.5, (k.behind || 0) + dt) : Math.max(0, (k.behind || 0) - dt * 0.7);
  if (Math.abs(v) > most) { const n = Math.max(most, Math.abs(v) - 15 * dt); k.speed = dir * (k.nearest < 0.75 ? Math.min(n, Math.max(most, 1.45)) : n) * PX; k.cared = (k.cared || 0) + dt; if (Math.abs(v) > 3 && k.nearest < 2.6 && !(G.time - (WHEELS.peepAt || -9) < 5)) { WHEELS.peepAt = G.time; peep(k); } if (k.cared > 0.4) wheelOnce('E020'); }
}
// The words are in one table, js/earthwords.js (EW). A line is said by its number; nothing happens while the table is not there yet.
const roadLine = (...ids) => { const L = typeof EW !== 'undefined' ? ids.map(id => EW[id]).filter(Boolean) : []; if (L.length) remark(...L); }; // together: they stay together
const wheelSaid = id => !!(earthProg().said || {})[id];
const roadNow = id => { KN.say.length = 0; KN.sayT = 0; Voice.stop(); roadLine(id); }; // a line that is only true at this moment: everybody else is quiet
function wheelOnce(id, now) { const s = earthProg().said || (earthProg().said = {}); if (s[id]) return false; s[id] = 1; (now ? roadNow : roadLine)(id); return true; }

// Something was in the way. Along it: a scrape. Into it: a knock, a dent, a cough. Straight and fast into it: the end of this car.
// Weight: who leans on a car with the wheel straight and the foot down moves it, slowly, with a scrape. A bus moves nearly everything, a moped nothing; walls end it.
const TONNES = { etown: 1.3, family: 1.7, taxi: 1.7, moped: 0.15, trike: 0.4, city: 0.9, cab: 1.4, van: 2, tug: 1.5, boat: 1, trolley: 11, bus: 10 };
function shoveCar(k, T, inp, dt) {
  const dir = Math.sign(inp.throttle), push = -(Math.cos(k.heading) * T.nx + Math.sin(k.heading) * T.ny) * dir; if (Math.abs(inp.throttle) < 0.3 || push < 0.3 || Math.abs(k.speed) > 4 * PX || k.hall) return; const o = T.other || T.car, kind = o.kind || o.k, m = TONNES[k.kind] / (TONNES[k.kind] + (TONNES[kind] || 1)), d = 1.6 * m * m * push * dt, dx = -T.nx * d, dz = -T.ny * d, W = VEHICLES[kind] && VEHICLES[kind].road; if (!W || d < 0.0006) return;
  const c = Math.cos(o.h), s = Math.sin(o.h), e = (W.len - W.wid) / 2; for (const a of [-e, 0, e]) if (landD(o.x + dx + c * a, o.z + dz + s * a) > -W.wid / 2) return;
  if (T.other) { if (!TR.cars.includes(o)) return; o.x += dx; o.z += dz; o.fx += dx; o.fz += dz; o.s = Math.max(0.5, o.s + dx * c + dz * s); o.off += -dx * s + dz * c; o.shoved = G.time; } else { for (const w of o.walls) dropWall(w); o.x += dx; o.z += dz; if (o.rec) { o.rec.x = +o.x.toFixed(2); o.rec.z = +o.z.toFixed(2); } o.walls = wallsOf(o); WHEELS.dirty = true; } k.scrapeT = 0.12;
}
function roadHit(k, p, T, dt, inp) {
  const V = VEHICLES[k.kind], W = V.road, dir = Math.sign(k.speed) || 1, vx = Math.cos(k.course) * k.speed / PX, vy = Math.sin(k.course) * k.speed / PX, o = T.other, ox = o ? Math.cos(o.h) * o.v : 0, oy = o ? Math.sin(o.h) * o.v : 0, into = -((vx - ox) * T.nx + (vy - oy) * T.ny), first = !(k.touchT > 0), v = Math.hypot(vx, vy); k.touchT = 0.25;
  k.heading += clamp(T.turn / (W.len * W.len / 7), -0.09, 0.09);
  if (into <= 0) return; if (o && o.hit) o.hit(into, T.nx, T.ny); if (first && into > 1.2) WHEELS.hits = (WHEELS.hits || 0) + 1;
  const hard = first && into > CAR_ENDS && into > 0.72 * v && !W.hull && !k.tough && !(k.air > 0.5); if (hard) { k.worn = (k.worn || 0) + 1; if (k.worn >= CAR_LIVES[easyWay()]) { breakRide(T.nx, T.ny); return; } }
  const back = first ? Math.min(1.1, 0.1 * into) : 0, slow = clamp(1 - 0.35 * into / Math.max(v, 0.1), 0.2, 1), tx = vx + T.nx * (into + back), ty = vy + T.ny * (into + back), nv = Math.hypot(tx, ty) * (first ? slow : Math.pow(0.55, dt));
  if (nv > 0.15) { const a = Math.atan2(ty, tx), c = dir > 0 ? a : a + Math.PI; if (Math.abs(angleOff(k.heading, c)) < 1.7) { k.course = c; k.speed = dir * nv * PX; k.heading += angleOff(k.heading, c) * Math.min(1, dt * 5); } else k.speed = -dir * Math.min(nv, 0.6) * PX; } else k.speed = 0;
  if (first && into > 0.8) { k.dents += into > 3 ? into / 9 : 0; if (into > 4.5) { k.cough = 2.5; k.dead = hard ? 1.3 : 0.5; } roadKnock(into); k.pitchV -= dir * into * 0.09; k.rollV += (Math.random() - 0.5) * into * 0.12; if (T.iron && into > 1.5 && canPlay()) voice('triangle', 610, 480, 0.35, Math.min(0.2, into * 0.03), 0.01, 0, 0.001); shakeCamera(Math.min(9, 1 + into * 1.1)); if (into > 2.5) { sparks(p.x - T.nx * 30, p.y - T.ny * 30, '#ffc890', 3, 0.35, -T.ny * dir, T.nx * dir, 1); } } if (v > 1.5) k.scrapeT = 0.12;
  // Whoever only holds W is turned along the wall after a moment, so nobody is ever stuck.
  if (inp.throttle > 0 && into > 0.05) { k.stuck += dt; if (k.stuck > 0.7) { let t = Math.atan2(T.nx, -T.ny); if (Math.abs(angleOff(k.heading, t)) > Math.PI / 2) t += Math.PI; if (!k.turnTo || k.stuck < 0.75) k.turnTo = inp.steer ? Math.sign(inp.steer) : Math.sign(angleOff(k.heading, t)) || 1; k.heading += k.turnTo * dt * 1.1; k.course = k.heading; k.speed = Math.max(k.speed, 0.9 * PX); } }
}
function breakRide(nx, ny) { // steam, the horn stuck for two seconds, then silence. You get out and take another.
  const p = G.player, k = G.kart, x = p.x / PX, z = p.y / PX; G.kart = null; delete G.prog.driving; humStopAll('drive-'); if (R.kart) R.kart.visible = false; if (R.aria) R.aria.visible = true; const rec = { x, z, h: k.heading, k: k.kind, c: k.paint, d: 9, dead: true }; const c = addStanding(rec, false); c.dead = true; c.steam = 0; WHEELS.wrecks.push(c); while (WHEELS.wrecks.length > 3) dropStanding(WHEELS.wrecks.shift()); if (k.loan !== undefined) { const E = earthProg(); if (!E.taken.some(q => q.id === k.loan)) E.taken.push({ id: k.loan, t: Math.round(G.prog.playTime || 0) }); }
  if (canPlay()) { hiss(0.4, 0.7, 'bandpass', 760, 220, 0, 0, 0.6); voice('square', 74, 30, 0.32, 0.26, 0, 0, 0.002); hiss(0.9, 0.16, 'highpass', 3400, 1500, 0.06, 0, 0.8); stuckHorn(k.kind); } shakeCamera(14); sparks(p.x + Math.cos(k.heading) * 60, p.y + Math.sin(k.heading) * 60, '#ffc06a', 22, 0.6, nx, ny, 2);
  const s = [[nx, ny], [-ny, nx], [ny, -nx]].map(([a, b]) => freeSpot(p.x + a * PX * 2.4, p.y + b * PX * 2.4, 12)).find(Boolean); if (s) { p.x = s.x; p.y = s.y; } p.kbx = p.kby = 0; p.atkT = -1; p.invuln = Math.max(p.invuln, 1.2); R.cam.ready = true; lostRide(k); if (k.onBreak) k.onBreak(); saveGame();
}
// Into a seam. The dragon is always below: black, wings, and you stand where the road was still whole. In a job you stay near it, so nothing is lost but the car.
const FIRM = []; // the last whole places under your wheels, one each half second
function firmStep(k, dt) { if ((FIRM.t = (FIRM.t || 0) - dt) > 0 || k.air > 0 || k.hall) return; FIRM.t = 0.5; const x = G.player.x / PX, z = G.player.y / PX; if (landD(x, z) < -2.2 && !(k.deck > 0.3) && !(k.lift && k.lift(x, z) > 0)) { FIRM.push({ x, z }); if (FIRM.length > 14) FIRM.shift(); } }
function seamFall(who) {
  const p = who || G.player, x = p.x / PX, z = p.y / PX; let to = null; if (p === G.player) for (let i = FIRM.length - 1; i >= 0; i--) { const q = FIRM[i], d = Math.hypot(q.x - x, q.z - z); if (d > 9 && d < 90) { to = q; break; } } FIRM.length = 0;
  const s = to || (LAND.safe ? { x: LAND.safe.x / PX, z: LAND.safe.y / PX } : { x, z }), put = () => { p.x = s.x * PX; p.y = s.z * PX; }; if (p !== G.player || typeof cutBlack !== 'function') { put(); return; }
  if (canPlay()) for (let i = 0; i < 5; i++) hiss(0.42, 0.2 - i * 0.03, 'lowpass', 210 - i * 14, 90, 0.35 + i * 0.46, 0); cutBlack(put, 1.5);
}
function intoSeam(k) { G.kart = null; delete G.prog.driving; humStopAll('drive-'); if (R.kart) R.kart.visible = false; if (R.aria) R.aria.visible = true; WHEELS.falling = { t: 0, x: G.player.x / PX, z: G.player.y / PX, h: k.heading, k: k.kind, c: k.paint, v: k.speed / PX }; lostRide(k); if (k.onBreak) k.onBreak('seam'); if (earthJob === 'e_jump' && leafA(G.player.x / PX, G.player.y / PX) > 1) missed('e_jump'); seamFall(G.player); }

// ---------- Every step ----------

// Who follows you rides with you where there is a roof: the pet gets in at the door and out again with you.
function petRides(k, p) { if (typeof BD === 'undefined') return; const inside = !!k && (!roadShape(k.kind).seat || k.kind === 'boat'); if (inside && BD.mode === 'follow') { BD.mode = 'gone'; BD.rides = true; } else if (!inside && BD.rides) { BD.rides = false; if (BD.mode === 'gone' && BD.planet === G.planet.id) buddyTo('follow', p.x - Math.cos(p.angle) * 50, p.y - Math.sin(p.angle) * 50); } }
// The car is gone, broken or into a seam, and you are on foot in the open city: on the easier levels one stands within a minute's walk. Mostly it does already; if not, one is put into the nearest street that is out of sight.
const lostRide = k => { WHEELS.lost = easyWay() < 2 && !k.job ? { t: 3, n: 0 } : null; };
function stepLost(dt) {
  const o = WHEELS.lost; if (!o) return; if (roadRide() || earthJob || LD.on) { WHEELS.lost = null; return; } if (WHEELS.falling || G.cine || G.dialogue || JW.cut || (o.t -= dt) > 0) return;
  o.t = 3; if (carOnFoot(G.player.x / PX, G.player.y / PX) || carForYou(0, 12) || ++o.n > 6) WHEELS.lost = null;
}
function stepWheels(dt) { if (WHEELS.lost) stepLost(dt); if (WHEELS.falling && (WHEELS.falling.t += dt) > 5) WHEELS.falling = null;
  if (WHEELS.world !== R.world) layWheels(); const p = G.player, k = roadRide(), x = p.x / PX, z = p.y / PX; CARS.thupT -= dt; WHEELS.moving.length = 0;
  petRides(k, p); if (k) { const W = VEHICLES[k.kind].road; if (!W.hull) { const v = k.speed / PX, back = v < -0.1 || Math.abs(v) <= 0.1 && k.will < 0; WHEELS.moving.push({ x, z, h: back ? k.heading + Math.PI : k.heading, v: Math.max(Math.abs(v), Math.abs(k.will || 0) > 0.2 ? 0.9 : 0), len: W.len, wid: W.wid, own: true }); } // people read what you are about to do, also backwards
    if (!k.job) G.prog.driving = { w: 'earth', x: p.x, y: p.y, h: k.heading, k: k.kind, c: k.paint }; if (k.worn && !(k.cough > 0) && !(k.air > 0) && !W.hull && Math.random() < dt * 5) puff(p.x + Math.cos(k.heading) * W.len * 0.4 * PX, p.y + Math.sin(k.heading) * W.len * 0.4 * PX, '#8f9498', 0.45); if (k.cough > 0) { k.cough -= dt; if (Math.random() < dt * 20) puff(p.x + Math.cos(k.heading) * W.len * 0.42 * PX, p.y + Math.sin(k.heading) * W.len * 0.42 * PX, '#b8bcc0', 0.8); } }
  else { if (G.prog.driving) delete G.prog.driving; let near = null, nd = 9; if (!G.cine && !G.dialogue && !G.kart) for (const c of WHEELS.list) { if (c.dead || Math.abs(c.x - x) > 8 || Math.abs(c.z - z) > 8) continue; const W = VEHICLES[c.k].road, a = (x - c.x) * Math.cos(c.h) + (z - c.z) * Math.sin(c.h), b = -(x - c.x) * Math.sin(c.h) + (z - c.z) * Math.cos(c.h), d = Math.hypot(Math.max(0, Math.abs(a) - W.len / 2), Math.max(0, Math.abs(b) - W.wid / 2)); if (d < (c.k === 'boat' ? 1.9 : 1.25) && d < nd && !(c.k === 'boat' && waterD(x, z) < -0.35)) { nd = d; near = c; } } if (near && !G.nearPlace && !G.nearNpc) G.nearPlace = { kind: 'odd', text: near.clamp ? 'look at the clamp' : 'take ' + RIDE_NAME[near.k], use: () => (near.clamp ? sfx('ui') : borrow(near)) }; }
  if (typeof stepKnock === 'function') stepKnock(dt); if (k) firmStep(k, dt); if (typeof stepPassed === 'function') stepPassed(dt); if (k && typeof stepLeaf === 'function') stepLeaf(k, dt);
  if (typeof stepTraffic === 'function') stepTraffic(dt); if (typeof stepWardens === 'function') stepWardens(dt); if (typeof stepBus === 'function') stepBus(dt); if (typeof stepRadio === 'function') stepRadio(dt); returnBorrowed(dt); if (typeof stepFares === 'function') stepFares(dt); if (typeof stepLastDrive === 'function') stepLastDrive(dt);
}
