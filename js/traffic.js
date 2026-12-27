// EARTH: the others on the road. Up to twelve of them near you, on the lanes of js/earthlink.js, driving on the right, each a grown car with a length and a weight.
// They keep their distance, slow for bends, give way at crossings (every one of them believes they came from the right), stop for people, hoot when they are kept waiting, and then go round.
// They are put on the road and taken off it where you cannot see it.
//   trafficOff(secs)      the road empties in front of you: for a job or the last drive      trafficClear(x, z, r, secs)  a circle no car enters
//   TR.cars               { kind, x, z, h, v, st, lane, ... }          TR.loop   the trolleybus' round, as a list of lanes

const TR = { cars: [], max: 12, off: 0, clear: [], spawnT: 0, loop: null, id: 0, busy: new Map(), hum: 0 };
const PIECE_CARS = [['city', 'city', 'van', 'city', 'cab'], ['cab', 'city', 'van', 'bus'], ['cab', 'cab', 'city', 'van'], ['city', 'cab', 'van', 'city'], ['moped'], ['moped'], ['trike', 'moped', 'trike', 'city']];
const trafficOff = secs => { TR.off = Math.max(TR.off, secs); };
const trafficClear = (x, z, r, secs = 1) => { const q = TR.clear.find(c => Math.hypot(c.x - x, c.z - z) < 1); if (q) { q.r = r; q.t = secs; } else TR.clear.push({ x, z, r, t: secs }); };
function layTraffic() { TR.cars = []; TR.busy.clear(); TR.clear = []; TR.off = 0; TR.spawnT = 0; WHEELS.bodies = TR.cars; TR.first = true; }

// ---------- The way: a lane, the curve over a crossing, the next lane ----------

// The curve from the end of one lane to the beginning of the next, as points a metre apart.
function crossingCurve(a, b) {
  const P = a.pts, Q = b.pts, n = P.length, x0 = P[n - 2], z0 = P[n - 1], h0 = Math.atan2(z0 - P[n - 3], x0 - P[n - 4]), x1 = Q[0], z1 = Q[1], h1 = Math.atan2(Q[3] - z1, Q[2] - x1), d = Math.hypot(x1 - x0, z1 - z0), k = d * 0.42, out = [], m = Math.max(2, Math.ceil(d));
  for (let i = 1; i < m; i++) { const t = i / m, s = 1 - t, a3 = s * s * s, b3 = 3 * s * s * t, c3 = 3 * s * t * t, d3 = t * t * t; out.push(a3 * x0 + b3 * (x0 + Math.cos(h0) * k) + c3 * (x1 - Math.cos(h1) * k) + d3 * x1, a3 * z0 + b3 * (z0 + Math.sin(h0) * k) + c3 * (z1 - Math.sin(h1) * k) + d3 * z1); }
  clearOfWalls(out, 1); return out;
}
// Points that run too close to the corner of a house move out into the street, and their neighbours with them, so the line stays a line.
function clearOfWalls(P, ends = 0, need = 2.5) {
  const n = P.length / 2, mx = new Float32Array(n), mz = new Float32Array(n); for (let i = 0; i < n; i++) { let x = P[i * 2], z = P[i * 2 + 1]; for (let k = 0; k < 6; k++) { const d = landD(x, z); if (d < -need) break; const e = 0.7, gx = landD(x + e, z) - landD(x - e, z), gz = landD(x, z + e) - landD(x, z - e), l = Math.hypot(gx, gz); if (l < 0.5) break; const t = Math.min(0.7, d + need) / l; x -= gx * t; z -= gz * t; } mx[i] = x - P[i * 2]; mz[i] = z - P[i * 2 + 1]; }
  for (let k = 0; k < 3; k++) for (const M of [mx, mz]) { const o = M.slice(); for (let i = 0; i < n; i++) { const s = (o[Math.max(0, i - 1)] + o[i] + o[Math.min(n - 1, i + 1)]) / 3; M[i] = Math.abs(o[i]) > Math.abs(s) ? o[i] : s; } }
  for (let i = 0; i < n; i++) { const f = ends ? Math.min(1, (i + 1) / 3, (n - i) / 3) : 1; P[i * 2] += mx[i] * f; P[i * 2 + 1] += mz[i] * f; } return P;
}
const laneEnd = l => { const P = l.pts, n = P.length; return Math.atan2(P[n - 1] - P[n - 3], P[n - 2] - P[n - 4]); }, laneStart = l => Math.atan2(l.pts[3] - l.pts[1], l.pts[2] - l.pts[0]);
const laneOf = q => (typeof q === 'number' ? earthLanes().list[q] : q), deadEnd = l => !earthLanes().nodes[l.to].out.some(q => { const o = laneOf(q); return o.to !== l.from && Math.abs(angleOff(laneEnd(l), laneStart(o))) < 1.9; });
// Where somebody goes next: rather straight on, never straight back if there is any other way, a long bus never round a hairpin.
function nextLane(c, l) {
  if (c.loop) { const i = (c.at + 1) % c.loop.length; c.at = i; return c.loop[i]; }
  const N = earthLanes().nodes[l.to].out.map(q => (typeof q === 'number' ? earthLanes().list[q] : q)), long = VEHICLES[c.kind].road.len > 6; let best = null, bw = -1; for (const o of N) { if (o === l) continue; const back = o.id === l.twin || o.to === l.from, t = Math.abs(angleOff(laneEnd(l), laneStart(o))), bad = long && (t > 1.9 || o.w < 7.5 || deadEnd(o)); const w = (bad ? 0.0001 : back ? 0.001 : t < 0.5 ? 1.3 : t < 2 ? 0.8 : 0.08) * (0.3 + Math.random()) * (o.piece === l.piece ? 1 : 0.5) * (narrowWire(o) ? 1e-7 : 1); if (w > bw) { bw = w; best = o; } } return best;
}
// A lane too narrow for the trolleybus and anybody else (the second bridge and the street to it): the others leave it to the bus. And the steel bridges one car wide are yours: nobody drives onto them, so nobody meets you there.
const narrowWire = l => { if (!TR.narrow) { TR.narrow = new Set(); for (const o of earthLanes().list) if (o.one && o.w < 5.6) TR.narrow.add(o.id); for (const o of trolleyLoop()) if (o.w < 7.5) { TR.narrow.add(o.id); if (o.twin !== undefined) TR.narrow.add(o.twin); } } return TR.narrow.has(l.id) || herdShut(l); };
// path: points a car follows, [x, z, ...] with p.s: metres driven on it. It always reaches at least one crossing ahead.
function pushLane(c, l) { const a = c.lanes[c.lanes.length - 1], P = c.path, add = Q => { for (let i = 0; i < Q.length; i += 2) { const n = P.length; if (n && Math.hypot(Q[i] - P[n - 2], Q[i + 1] - P[n - 1]) < 0.05) continue; c.sum.push(n ? c.sum[c.sum.length - 1] + Math.hypot(Q[i] - P[n - 2], Q[i + 1] - P[n - 1]) : 0); P.push(Q[i], Q[i + 1]); } }; if (a) { const from = c.sum[c.sum.length - 1]; add(crossingCurve(a.l, l)); a.end = from; add(l.pts.slice(0, 2)); c.lanes.push({ l, start: c.sum[c.sum.length - 1], end: Infinity }); } else c.lanes.push({ l, start: 0, end: Infinity }); add(l.pts); c.lanes[c.lanes.length - 1].end = c.sum[c.sum.length - 1]; }
function pathAt(c, s, o) { const S = c.sum, P = c.path, n = S.length; let i = c.seg; while (i > 0 && S[i] > s) i--; while (i < n - 2 && S[i + 1] < s) i++; o.i = i; const t = (s - S[i]) / (S[i + 1] - S[i] || 1), x0 = P[i * 2], z0 = P[i * 2 + 1], dx = P[i * 2 + 2] - x0, dz = P[i * 2 + 3] - z0; o.x = x0 + dx * t; o.z = z0 + dz * t; o.h = Math.atan2(dz, dx); return o; }
const TWA = {}, TWB = {}, TWC = {};

function addTraffic(kind, lane, s, loop, at) {
  const V = VEHICLES[kind], W = V.road, c = { id: ++TR.id, kind, paint: pick(PAINTS[kind]), path: [], sum: [], lanes: [], seg: 0, s, v: 0, st: 0, h: 0, x: 0, z: 0, off: 0, offTo: 0, wait: 0, mood: Math.random(), turn: 0, roll: 0, pitch: 0, sense: Math.random() * 0.1, gap: 99, brake: false, slope: 0, bank: 0, hurt: 0, loop, at, pace: 0.88 + Math.random() * 0.2, hoot: 4 + Math.random() * 6, W, V, age: 0 };
  pushLane(c, lane); const n = nextLane(c, lane); if (!n) return null; pushLane(c, n); const q = pathAt(c, s, TWA); c.fx = q.x; c.fz = q.z; c.h = q.h; c.x = q.x - Math.cos(q.h) * W.L / 2; c.z = q.z - Math.sin(q.h) * W.L / 2; c.v = lane.speed * 0.8; // fx, fz: the front axle, which runs on the line; x, z: the middle of the body
  c.hit = (into, nx, ny) => trafficHit(c, into, nx, ny); TR.cars.push(c); return c;
}

// ---------- Eyes ----------

// Metres of free road ahead on this car's own way, and how fast what is there goes. Looks at the other cars, at what stands in the lane, at you, at everybody on foot.
function lookAhead(c, reach) {
  const W = c.W, half = W.wid / 2, front = (W.len - W.L) / 2; let best = reach, speed = 0, what = null; c.blocker = null; const near = [], R0 = reach + 12;
  for (const o of TR.cars) if (o !== c && Math.abs(o.x - c.x) < R0 && Math.abs(o.z - c.z) < R0) near.push(o); const k = roadRide(), p = G.player, px = p.x / PX, pz = p.y / PX, me = Math.hypot(px - c.x, pz - c.z) < R0 && !(k && k.kind === 'boat'); // a boat passes below
  for (let d = front + 0.2; d < reach + front && d - front < best; d += 1.1) {
    const q = pathAt(c, c.s + d, TWB), sx = -Math.sin(q.h), sz = Math.cos(q.h), x = q.x + sx * c.off, z = q.z + sz * c.off, gap = d - front;
    for (const o of near) { const w = VEHICLES[o.kind].road, a = (x - o.x) * Math.cos(o.h) + (z - o.z) * Math.sin(o.h), b = -(x - o.x) * Math.sin(o.h) + (z - o.z) * Math.cos(o.h); if (Math.abs(a) < w.len / 2 + 0.3 && Math.abs(b) < w.wid / 2 + half * 0.92 + 0.1) { const f = Math.cos(o.h - q.h); if (f < -0.3 && gap > 3 && !c.offTo) continue; if (gap < best) { best = gap; speed = Math.max(0, o.v * f); what = 'car'; c.blocker = o; } } }
    if (me) { if (k) { const w = VEHICLES[k.kind].road, a = (x - px) * Math.cos(k.heading) + (z - pz) * Math.sin(k.heading), b = -(x - px) * Math.sin(k.heading) + (z - pz) * Math.cos(k.heading); if (Math.abs(a) < w.len / 2 + 0.4 && Math.abs(b) < w.wid / 2 + half + 0.25 && gap < best) { best = gap; speed = Math.max(0, k.speed / PX * Math.cos(k.course - q.h)); what = 'you'; } } else if (Math.hypot(x - px, z - pz) < half + 0.95 && gap < best) { best = Math.max(0, gap - 1.2); speed = 0; what = 'foot'; } }
    for (const o of TR.still) if (Math.abs(o.x - x) < 8 && Math.abs(o.z - z) < 8) { const w = VEHICLES[o.k].road, a = (x - o.x) * Math.cos(o.h) + (z - o.z) * Math.sin(o.h), b = -(x - o.x) * Math.sin(o.h) + (z - o.z) * Math.cos(o.h); if (Math.abs(a) < w.len / 2 + 0.3 && Math.abs(b) < w.wid / 2 + half + 0.12 && gap < best) { best = gap; speed = 0; what = 'still'; } }
    const shy = c.creep > 0 ? 0.2 : 0.8; for (const o of c.folk || []) { const t = Math.min(2, gap / Math.max(2, c.v)), X = o.x + (o.vx || 0) * t, Z = o.z + (o.vz || 0) * t; if ((Math.hypot(x - o.x, z - o.z) < half + shy || Math.hypot(x - X, z - Z) < half + shy - 0.1 || o.w && o.w.mode === 'cross' && gap < 16 && segDist(x, z, o.x, o.z, o.x + (o.vx || 0) * 2.4, o.z + (o.vz || 0) * 2.4) < half + 0.7) && gap < best) { best = Math.max(0, gap - 1.4); speed = 0; what = 'foot'; } }
    if (TR.ship && Math.hypot(x - TR.ship.x, z - TR.ship.z) < 4.6 + half && gap < best) { best = gap; speed = 0; what = 'still'; }
    for (const o of TR.clear) if (Math.hypot(x - o.x, z - o.z) < o.r && gap < best && Math.hypot(c.x - o.x, c.z - o.z) > o.r) { best = gap; speed = 0; what = 'clear'; }
  }
  c.what = what; c.gapV = speed; return best;
}
// Can this car go round what stands in front of it, with its middle `off` metres to the side of its lane?
function roomBeside(c, off) { const W = c.W, half = W.wid / 2; for (let d = 1; d < c.gap + W.len + 11; d += 1.5) { const q = pathAt(c, c.s + d, TWC), x = q.x - Math.sin(q.h) * off, z = q.z + Math.cos(q.h) * off; if (landD(x, z) > -half - 0.1 || TR.ship && Math.hypot(x - TR.ship.x, z - TR.ship.z) < 4.8 + half) return false; for (const o of TR.cars) if (o !== c && o !== c.blocker) { const w = VEHICLES[o.kind].road, f = (o.x - x) * Math.cos(q.h) + (o.z - z) * Math.sin(q.h), b = Math.abs(-(o.x - x) * Math.sin(q.h) + (o.z - z) * Math.cos(q.h)), on = Math.cos(o.h - q.h) < 0; if (b < half + w.wid / 2 + 0.2 && f > -w.len / 2 - 1 && f < w.len / 2 + 1 + (on ? o.v * 2.5 : 0)) return false; if (o.offTo && on && Math.hypot(o.x - c.x, o.z - c.z) < 20) return false; } for (const o of TR.still) if (Math.hypot(o.x - x, o.z - z) < half + VEHICLES[o.k].road.wid / 2 + 0.3) return false; const k = roadRide(); if (Math.hypot(G.player.x / PX - x, G.player.y / PX - z) < half + (k ? VEHICLES[k.kind].road.wid / 2 + 0.4 : 1)) return false; for (const o of c.folk || []) if (Math.hypot(o.x - x, o.z - z) < half + 1) return false; } return true; }

// ---------- One of them, one step ----------

// How deep the body of this car stands in somebody who does not step aside by themselves: cows, people who keep their place, you on foot. Forwards or backwards: a car whose way turns back on itself is drawn tail first, and there nobody looks.
function deepIn(c, x, z, h) {
  const W = c.W, u = Math.cos(h), s = Math.sin(h); let n = 0; const see = (X, Z, r) => { const a = Math.abs((X - x) * u + (Z - z) * s) - W.len / 2 - r, b = Math.abs((Z - z) * u - (X - x) * s) - W.wid / 2 - r; if (a < 0 && b < 0) n += Math.min(-a, -b); };
  for (const o of c.folk || []) if (!o.w || o.w.mode === 'fixed' || o.w.v < 0.1) see(o.x, o.z, o.w ? 0.2 : 0.5); if (!G.kart && !G.dragonRide) see(G.player.x / PX, G.player.y / PX, 0.25); return n;
}
function driveTraffic(c, dt) {
  const V = c.V, W = c.W, here = c.lanes.find(q => c.s < q.end) || c.lanes[c.lanes.length - 1], l = here.l; c.age += dt; c.hurt -= dt; c.line = null;
  if (c.lanes[c.lanes.length - 1].end - c.s < 70) { const n = nextLane(c, c.lanes[c.lanes.length - 1].l); if (n) pushLane(c, n); }
  if ((c.sense -= dt) <= 0) {
    c.sense = 0.09; c.folk = crowdNear(c.x + Math.cos(c.h) * 8, c.z + Math.sin(c.h) * 8, 22); c.gap = lookAhead(c, 7 + c.v * 2.6);
    // how fast through what comes: the sharpest bend within braking distance
    let lim = Math.min(V.top * 0.94, l.speed * c.pace); if (c.loop) lim = Math.min(V.top, Math.max(9.5, l.speed * 1.12)) * c.pace; for (let d = 0; d < 4 + c.v * c.v / 5; d += 2) { const a = pathAt(c, c.s + d, TWA).h, b = pathAt(c, c.s + d + 3.5, TWB).h, r = Math.abs(angleOff(a, b)) / 3.5; if (r > 0.02) lim = Math.min(lim, Math.sqrt(2.1 / r + 2 * 2.2 * d)); } c.lim = c.pace === 0 ? 0 : Math.max(2.2, lim);
    c.dodge = 0; for (const o of TR.cars) if (o !== c && Math.cos(o.h - c.h) < -0.6) { const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * Math.cos(c.h) + dz * Math.sin(c.h), aside = Math.abs(-dx * Math.sin(c.h) + dz * Math.cos(c.h)) + c.off, need = (W.wid + o.W.wid) / 2 + 0.35; if (ahead > -W.len && ahead < 26 && aside < need) { let g = Math.min(0.75, (need - aside) / 2 + 0.1); while (g > 0.05) { const q = pathAt(c, c.s + 5, TWC), x = q.x - Math.sin(q.h) * g, z = q.z + Math.cos(q.h) * g; if (landD(x, z) < -W.wid / 2 - 0.08 && !blockedAt(x * PX, z * PX, W.wid / 2 * PX)) break; g -= 0.12; } c.dodge = Math.max(c.dodge, g); c.lim = Math.min(c.lim, 6.5); } }
    const e = W.L / 2, X = Math.cos(c.h), Z = Math.sin(c.h); c.slope = (hillAt(c.x + X * e, c.z + Z * e) - hillAt(c.x - X * e, c.z - Z * e)) / (2 * e); c.bank = (hillAt(c.x - Z, c.z + X) - hillAt(c.x + Z, c.z - X)) / 2;
    // the crossing: one at a time, whoever asked first; who has been kept waiting too long goes anyway, slowly
    const to = here.l.to, left = here.end - c.s - (W.len - W.L) / 2; c.stopAt = null; if (left > -1 && left < 6 + c.v * c.v / 4) { const B = TR.busy.get(to) || (TR.busy.set(to, []), TR.busy.get(to)), mine = B.find(b => b.c === c); if (!mine) { if (c.empty || c.patience > 9 || !B.some(b => crossPaths(c, b.c))) { B.push({ c, t: 0 }); c.patience = 0; } else { c.stopAt = left; c.patience = (c.patience || 0) + 0.09; } } }
  }
  c.jam = c.what === 'you' && c.v < 1.2 && c.gap < 6 ? (c.jam || 0) + dt : Math.max(0, (c.jam || 0) - dt * 0.4); if (c.back > 0) { backTraffic(c, dt); return; }
  if (c.jam > (WHEELS.jobDrive ? 4 : 7) && !c.empty && !(c.after > 1)) { c.jam = 2; c.backs = (c.backs || 0) + 1; c.back = Math.min(44, 8 * c.backs) + Math.random() * 4; return; } // you two creep to and fro and nobody gets by: it gives you more road every time
  if (c.v < 0.1 && c.wait > (c.what === 'you' ? 6 : 9) && c.what && c.what !== 'clear' && c.what !== 'foot' && !c.empty && !c.offTo && !(c.after > 0)) { c.back = 6 + Math.random() * 5; return; } if (c.v < 0.1 && c.what === 'clear' && c.wait > 5 && !c.empty && !(c.after > 0)) { c.back = 16 + Math.random() * 8; c.rest = 25; return; } /* a stretch is kept clear for you: it does not stand at its edge in your way, it goes back a little and waits there */ c.after = Math.max(0, (c.after || 0) - dt);
  let want = c.after > 0 ? 0 : c.lim ?? 6; const v = c.v, rest = c.sum[c.sum.length - 1] - c.s; if (rest < 12) want = Math.min(want, Math.max(0, rest - 2) * 0.6); let a; if (c.stopAt !== null && c.stopAt !== undefined && c.stopAt < 3 + v * v / 5) want = Math.min(want, c.stopAt < 0.8 ? 0 : Math.sqrt(2 * 3 * Math.max(0, c.stopAt - 0.5)));
  if (c.hurt > 0 && !c.empty) want = 0; const safe = c.what === 'foot' ? 1.6 : 1.5, room = c.gap - safe; if (c.gap < 60 && c.what) want = Math.min(want, room <= 0 ? 0 : Math.max(0, Math.min(c.gapV + room / 1.3, Math.sqrt(c.gapV * c.gapV + 2 * 4.2 * room)))); c.gap = Math.max(0, c.gap - (v - (c.gapV || 0)) * dt);
  if (c.empty && c.what === 'you' && roadRide() && c.pace !== 0 && c.wait > 1.2) want = Math.max(want, 1.3); // nobody at the wheel: it waits for no car, it pushes
  if (c.creep > 0) { want = Math.min(want, 1.4); if (c.what === 'foot' && c.wait > 3 && c.v < 0.5) { c.line = []; for (let d = -W.len / 2; d < (W.len - W.L) / 2 + 6; d++) { const q = pathAt(c, c.s + d, TWB); c.line.push([q.x - Math.sin(q.h) * c.off, q.z + Math.cos(q.h) * c.off, W.wid / 2 + 0.75]); } const lines = TR.cars.flatMap(o => o.line || []); /* of everything that waits: or two of them send people to and fro */ for (const o of c.folk || []) if (o.w) { const w = o.w.mode === 'with' && o.w.mate || o.w; if (makeRoom(w, c.x, c.z, Math.cos(c.h), Math.sin(c.h), W, dt, lines)) { w.lets = c; w.letsT = 8; } } } } // it creeps past them, and they make room: whoever is on its way goes first for three seconds, then it does
  a = clamp((want - v) * 2.4, c.gap < 0.9 * v || c.what === 'foot' && c.gap < v * 1.4 ? -11 : -5.2, 2.7 * (1 - 0.6 * v / V.top)); c.v = Math.max(0, v + a * dt); if (want < 0.05 && c.v < 0.25) c.v = 0; c.brake = a < -0.7 || c.v < 0.1; c.a = (c.a || 0) + (a - (c.a || 0)) * Math.min(1, dt * 6);
  // kept waiting: the horn, a word through the window, then round it
  c.creep = Math.max(0, (c.creep || 0) - dt); if (c.what === 'foot' && c.wait > 3) c.creep = 5; if (c.v < 0.4 && want < 0.4 && !(c.hurt > 0)) { c.wait += dt; if (c.wait > 3 && c.what && c.what !== 'clear') { c.hoot -= dt; if (c.hoot <= 0 || c.wait - dt <= 3) { c.hoot = 7 + Math.random() * 9; if (c.what !== 'foot' || c.wait > 5) trafficHoot(c); } if ((c.what !== 'foot' || c.wait > 6) && c.wait > 4.5 && !c.offTo && c.sense <= dt) for (const o of [-(W.wid / 2 + 1.6), -(W.wid / 2 + 2.4), W.wid / 2 + 1.6, -(W.wid / 2 + 3.4)]) if ((o !== c.tried || G.time > c.again) && roomBeside(c, o)) { c.offTo = o; c.pull = 0; c.round = c.s + c.gap + W.len + 8; c.sense = 0; break; } } } else c.wait = Math.max(0, c.wait - dt * (c.v > 2 ? 9 : 0.5));
  if (c.offTo && c.s > c.round) { c.offTo = 0; } const side = c.offTo || c.dodge || 0; c.off += clamp(side - c.off, -1, 1) * Math.min(1, dt * 1.6) * Math.min(1, 0.25 + c.v * 0.4); if (c.offTo && c.v < 0.1 && (c.pull += dt) > 9) { c.tried = c.offTo; c.again = G.time + 12; c.offTo = 0; } /* pulling out takes five seconds from standing: it gets nine for each side, however long it has waited before */
  const old = c.v > 0.05 && [c.s, c.seg, c.fx, c.fz, c.h, c.x, c.z]; c.s += c.v * dt; while (c.seg < c.sum.length - 2 && c.sum[c.seg + 1] < c.s) c.seg++;
  // the front runs on the line, the back follows: a long thing cuts its corners and swings, as it does
  const f = pathAt(c, c.s, TWA), L = W.L, tx = f.x - Math.sin(f.h) * c.off, tz = f.z + Math.cos(f.h) * c.off, h0 = c.h; if (c.v > 0.05) { const bx = c.fx - Math.cos(c.h) * L, bz = c.fz - Math.sin(c.h) * L; { const ex = tx - c.fx, ez = tz - c.fz, e = Math.hypot(ex, ez), m = 2.2 * c.v * dt + 0.004, k = e > m ? m / e : 1; c.fx += ex * k; c.fz += ez * k; } /* pulls out at an angle: it does not hop sideways after standing */ c.h += angleOff(c.h, Math.atan2(c.fz - bz, c.fx - bx)); c.x = c.fx - Math.cos(c.h) * L / 2; c.z = c.fz - Math.sin(c.h) * L / 2; }
  if (c.folk && c.v > 0.2) springAside(c.folk, c.x, c.z, c.h, W, c.v, dt, c);
  if (old && !c.empty) { const n = deepIn(c, c.x, c.z, c.h); if (n > 0 && n > deepIn(c, old[5], old[6], old[4]) + 0.001) { [c.s, c.seg, c.fx, c.fz, c.h, c.x, c.z] = old; c.v = 0; c.what = 'foot'; c.gap = 0; c.wait += dt; } } // not one centimetre further into them
  const yr = angleOff(h0, c.h) / dt; c.st += (clamp(Math.atan(yr * L / Math.max(1.5, c.v)), -0.6, 0.6) - c.st) * Math.min(1, dt * 8); c.roll += (clamp(yr * c.v * (W.roll || 0.012), -0.09, 0.09) - c.roll) * Math.min(1, dt * 4); c.pitch += (clamp(-c.a * (W.dip || 0.006), -0.05, 0.05) - c.pitch) * Math.min(1, dt * 5); c.turn += c.v * dt / 0.31;
  const B = TR.busy.get(l.from); if (B && c.s > here.start + W.len * 0.6) { const i = B.findIndex(b => b.c === c); if (i >= 0) B.splice(i, 1); }
  if (c.seg > 60) { const cut = c.seg - 20; c.path.splice(0, cut * 2); c.sum.splice(0, cut); c.seg -= cut; while (c.lanes.length > 2 && c.lanes[0].end < c.s - 15) c.lanes.shift(); }
}
// Nose to nose and nobody gives way: this one does. It rolls back some metres, grumbling, and lets the other go first.
function backTraffic(c, dt) {
  const W = c.W, co = Math.cos(c.h), si = Math.sin(c.h), X = c.x - co * (W.len / 2 + 0.9), Z = c.z - si * (W.len / 2 + 0.9), px = G.player.x / PX, pz = G.player.y / PX, k = roadRide(), full = (o, w, h) => { const a = (X - o.x) * Math.cos(h) + (Z - o.z) * Math.sin(h), b = -(X - o.x) * Math.sin(h) + (Z - o.z) * Math.cos(h); return Math.abs(a) < w.len / 2 + 0.7 && Math.abs(b) < w.wid / 2 + W.wid / 2; };
  let stop = c.s < 2 || landD(X, Z) > -W.wid / 2 - 0.1 || TR.cars.some(o => o !== c && full(o, o.W, o.h)) || TR.still.some(o => full(o, VEHICLES[o.k].road, o.h)) || (k ? full({ x: px, z: pz }, VEHICLES[k.kind].road, k.heading) : Math.hypot(px - X, pz - Z) < W.wid / 2 + 1); for (const o of c.folk || []) if (Math.hypot(o.x - X, o.z - Z) < W.wid / 2 + (o.w ? 0.7 : 1.3)) { stop = true; if (o.w) makeRoom(o.w, c.x, c.z, -co, -si, W, dt); } if ((c.sense -= dt) <= 0) { c.sense = 0.15; c.folk = crowdNear(X, Z, 9); }
  if (stop) for (const o of TR.cars) if (o !== c && (!o.empty || o.v < 0.1 && o.wait > 8) && !(o.back > 1) && Math.cos(o.h - c.h) > 0.3 && full(o, o.W, o.h)) { o.back = 7; o.backs = (o.backs || 0) + 1; } // and whoever stands behind it, too
  c.v = 0; c.a = 0; c.brake = false; if (!stop) { const g = (1.6 + Math.min(1.2, (c.backs || 0) * 0.4)) * dt; c.s -= g; c.back -= g; c.x -= co * g; c.z -= si * g; c.fx -= co * g; c.fz -= si * g; c.turn -= g / 0.31; while (c.seg > 0 && c.sum[c.seg] > c.s) c.seg--; } else c.back -= dt * 2;
  if (c.back <= 0) { const q = pathAt(c, c.s, TWA); c.off = -(c.fx - q.x) * Math.sin(q.h) + (c.fz - q.z) * Math.cos(q.h); c.back = 0; c.wait = 2; c.after = c.rest || 5; c.rest = 0; c.sense = 0; }
}
// Do two ways over the same crossing touch? Those who only pass each other need not wait.
function crossPaths(a, b) { for (let i = 0; i < 26; i += 2) { const p = pathAt(a, a.s + i, TWB), x = p.x, z = p.z; for (let j = 0; j < 22; j += 2) { const q = pathAt(b, b.s + j, TWC); if (Math.hypot(q.x - x, q.z - z) < (a.W.wid + b.W.wid) / 2 + 0.35) return true; } } return false; }
function trafficHoot(c) { const q = nearEar(c); if (q.k > 0.05) earthHorn(c.kind, 0.25 + 0.5 * c.mood, q.k * 0.8, q.pan); WHEELS.hooted = (WHEELS.hooted || 0) + 1; if (q.d < 24 && c.what === 'you' && typeof say === 'function') say('driver', { x: c.x, z: c.z }); }
function nearEar(c) { const e = R.camera ? R.camera.position : { x: G.player.x / PX, z: G.player.y / PX }, dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz), y = R.cam ? R.cam.yaw : 0; return { d, k: clamp(1.15 - d / 65, 0, 1) ** 2, pan: d < 0.5 ? 0 : clamp((-Math.sin(y) * dx + Math.cos(y) * dz) / d, -1, 1) * 0.8 }; }
// Somebody drove into it: it stands, it has a dent, and its driver has an opinion.
function trafficHit(c, into, nx, ny) { if (into < 0.7) return; c.hurt = Math.max(c.hurt, clamp(into * 0.7, 1, 4.5)); c.v *= 0.2; c.pitch += into * 0.004; if (into > 1.6 && !(c.hitAt > G.time - 4)) { c.hitAt = G.time; setTimeout(() => { if (TR.cars.includes(c)) trafficHoot(c); }, 500); if (typeof say === 'function') say('driver', { x: c.x, z: c.z }); if (typeof tut === 'function' && into > 3) tut(1, 'bump'); } void nx; void ny; }

// ---------- All of them ----------

const inSight = (x, z) => { const p = R.camera.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), y = R.cam.yaw; return d < 28 || d < 118 && (dx * Math.cos(y) + dz * Math.sin(y)) / d > 0.35; };
function spawnTraffic(px, pz) {
  const { list } = earthLanes(), first = TR.first; for (let t = 0; t < 14; t++) {
    const l = list[Math.floor(Math.random() * list.length)], s = 3 + Math.random() * Math.max(1, l.len - 6), q = alongLane(l, s, TWA), d = Math.hypot(q.x - px, q.z - pz); if (d < (first ? 26 : 45) || d > 150 || !first && inSight(q.x, q.z)) continue; if (TR.cars.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 20) || TR.clear.some(c => Math.hypot(c.x - q.x, c.z - q.z) < c.r + 10) || TR.still.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 8) || crowdNear(q.x + Math.cos(q.h) * 5, q.z + Math.sin(q.h) * 5, 9).some(o => Math.hypot(o.vx || 0, o.vz || 0) > 0.2 && landD(o.x, o.z) < -1.6 || Math.hypot(o.x - q.x, o.z - q.z) < 4)) continue; if (narrowWire(l) || l.one && TR.cars.some(c => c.lanes[0].l.id === l.twin)) continue;
    let kind = pick(PIECE_CARS[l.piece]); if (kind === 'bus' && (l.w < 8 || TR.cars.some(c => c.kind === 'bus'))) kind = 'city'; return addTraffic(homeCar(kind), l, s); /* what drives is of today: js/earthhome.js */
  }
}
// The trolleybus' round: market, station, the steel plates, the avenue, the hung bridge, over the Hill, the second bridge, along the hole, the market again.
const TROLLEY_ROUND = [[437, 473], [568, 397], [608, 413], [647, 444], [684, 537], [678, 584], [605, 700], [518, 668]];
function laneWay(A, B) { const { nodes, list } = earthLanes(), D = nodes.map(() => 1e9), from = nodes.map(() => null), Q = new Set([A]); D[A] = 0; while (Q.size) { let m = null; for (const q of Q) if (m === null || D[q] < D[m]) m = q; Q.delete(m); if (m === B) break; for (const o of nodes[m].out) { const l = typeof o === 'number' ? list[o] : o, w = D[m] + l.len * (l.w < 8 ? 2.5 : 1) + (from[m] && Math.abs(angleOff(laneEnd(from[m]), laneStart(l))) > 1.9 ? 120 : 0); if (w < D[l.to]) { D[l.to] = w; from[l.to] = l; Q.add(l.to); } } } const L = []; for (let n = B; n !== A && from[n]; n = from[n].from) L.unshift(from[n]); return L; }
// The nearest point of any lane; and the way along the streets between two points, for somebody who knows them all and need not keep to a side: [[x, z], ...]
function lanePoint(x, z, wide = 0) { let b = null; for (const l of earthLanes().list) { if (l.w < wide) continue; const P = l.pts; let s = 0; for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], q = dx * dx + dz * dz || 1, t = clamp(((x - P[i]) * dx + (z - P[i + 1]) * dz) / q, 0, 1), X = P[i] + dx * t, Z = P[i + 1] + dz * t, d = Math.hypot(x - X, z - Z), len = Math.sqrt(q); if (!b || d < b.d) b = { d, l, s: s + len * t, x: X, z: Z, i }; s += len; } } return b; }
function streetWay(x0, z0, x1, z1) {
  const A = lanePoint(x0, z0), B = lanePoint(x1, z1), N = earthLanes().nodes, out = [[A.x, A.z]], along = (l, s0, s1) => { const d = Math.sign(s1 - s0) || 1; for (let s = s0; d > 0 ? s < s1 : s > s1; s += 6 * d) { const q = alongLane(l, Math.max(0, s)); out.push([q.x, q.z]); } }; if (A.l === B.l || A.l.id === B.l.twin) { const e = A.l === B.l ? B.s : A.l.len - B.s; along(A.l, A.s, e); out.push([B.x, B.z]); return out; }
  let best = null; for (const [n, c, e] of [[A.l.to, A.l.len - A.s, A.l.len], [A.l.from, A.s, 0]]) for (const [m, k, f] of [[B.l.from, B.s, 0], [B.l.to, B.l.len - B.s, B.l.len]]) { const L = n === m ? [] : laneWay(n, m); if (n !== m && !L.length) continue; const len = c + k + L.reduce((a, l) => a + l.len + 8, 0); if (!best || len < best.len) best = { len, L, e, f, n, m }; } if (!best) return [[x1, z1]];
  along(A.l, A.s, best.e); out.push([N[best.n].x, N[best.n].z]); for (const l of best.L) { along(l, 0, l.len); out.push([N[l.to].x, N[l.to].z]); } along(B.l, best.f, B.s); out.push([B.x, B.z]); return out;
}
const nodeNear = (x, z) => { const N = earthLanes().nodes; let b = 0, d = 1e9; N.forEach((n, i) => { const q = Math.hypot(n.x - x, n.z - z); if (q < d) { d = q; b = i; } }); return b; };
function trolleyLoop() { if (TR.loop) return TR.loop; const N = TROLLEY_ROUND.map(q => nodeNear(q[0], q[1])), L = []; for (let i = 0; i < N.length; i++) L.push(...laneWay(N[i], N[(i + 1) % N.length])); return (TR.loop = L); }

// A car of before does not drive any more, it stands in a worn place: one that still does goes home as soon as nobody looks.
const strayed = c => !c.loop && c.lanes.length > 0 && !!TODAY_CARS[c.kind] && typeof homeAt === 'function';
function stepTraffic(dt) {
  const p = G.player, x = p.x / PX, z = p.y / PX, k = roadRide(); TR.off -= dt; for (const c of TR.clear) c.t -= dt; TR.clear = TR.clear.filter(c => c.t > 0); for (const [n, B] of TR.busy) for (let i = B.length - 1; i >= 0; i--) { B[i].t += dt; if (B[i].t > 16 || !TR.cars.includes(B[i].c)) B.splice(i, 1); void n; }
  { const s = shipPos(); TR.ship = s ? { x: s.x / PX, z: s.y / PX } : null; } // nobody drives through your ship
  TR.still = WHEELS.list.filter(c => (c.rec || c.dead) && c.k !== 'boat' && Math.abs(c.x - x) < 170 && Math.abs(c.z - z) < 170);
  if (k && k.hall) { TR.cars.length = 0; return; }
  for (let i = TR.cars.length - 1; i >= 0; i--) { const c = TR.cars[i], d = Math.hypot(c.x - x, c.z - z); if (c.keep) continue; if (d > 175 || (c.wait > 12 || strayed(c) || TR.off > 0 || c.s > c.sum[c.sum.length - 1] - 3) && !inSight(c.x, c.z) && d > 22) TR.cars.splice(i, 1); }
  const max = Math.round(TR.max * (TR.off > 0 ? 0 : 1)); if (TR.first) { for (let i = 0; i < max * 2 && TR.cars.length < max; i++) spawnTraffic(x, z); TR.first = false; } else if ((TR.spawnT -= dt) <= 0) { TR.spawnT = 0.6; if (TR.cars.length < max) spawnTraffic(x, z); }
  for (const c of TR.cars) { driveTraffic(c, dt); WHEELS.moving.push({ x: c.x, z: c.z, h: c.h, v: c.what === 'foot' && c.wait > 2.5 ? Math.max(0.9, c.v) : c.v, len: c.W.len, wid: c.W.wid, own: false, car: c }); }
  if (!k && !G.cine) for (const c of TR.cars) { if (p.hop > 0.3 && Math.abs(c.v) < 0.35) continue; /* js/jumpearth.js: over its bonnet, or on it */ const W = c.W, dx = x - c.x, dz = z - c.z, e = Math.cos(c.h), s = Math.sin(c.h), a = dx * e + dz * s, b = -dx * s + dz * e, ha = W.len / 2 + 0.42, hb = W.wid / 2 + 0.42; if (Math.abs(a) < ha && Math.abs(b) < hb) { const sa = ha - Math.abs(a), sb = hb - Math.abs(b); if (sb < sa) { const m = Math.sign(b || 1) * sb; p.x -= s * m * PX; p.y += e * m * PX; } else { const m = Math.sign(a || 1) * sa; p.x += e * m * PX; p.y += s * m * PX; c.v = 0; } keepOnLand(p, p.r); } }
}
// Whoever stands in the road has the camera in the road as well: a car that drives through it is not drawn for that moment, else the picture is nothing but paint.
function roundTheEye(c, e) {
  const W = c.W, dx = e.x - c.x, dz = e.z - c.z, u = Math.cos(c.h), q = Math.sin(c.h), high = W.wid > 2.2 ? 3.4 : W.wid > 1.95 ? 2.6 : 1.8;
  return Math.abs(dx * u + dz * q) < W.len / 2 + 0.3 && Math.abs(dz * u - dx * q) < W.wid / 2 + 0.3 && e.y - hillAt(e.x, e.z) < high;
}
function viewTraffic(dt) {
  const e = R.camera.position; let n = 0; const L = TR.cars.map(c => [Math.hypot(c.x - e.x, c.z - e.z), c]).sort((a, b) => a[0] - b[0]); for (const [d, c] of L) { if (d > 170) continue; c.idle = c.kind === 'taxi' && c.v < 0.3 ? Math.min(2, (c.idle || 0) + dt) : Math.max(0, Math.min(1.6, c.idle || 0) - 2 * dt); /* a taxi that waits: after a second its driver reads or looks out of the window */ if (d > 9 || !roundTheEye(c, e)) putMoving({ kind: c.kind, num: 700 + c.id, waits: Math.max(0, (c.idle - 1) * 5 | 0), empty: c.empty, x: c.x, z: c.z, y: 0, h: c.h, slope: c.slope, bank: c.bank, pitch: c.pitch, roll: c.roll, st: c.st, turn: c.turn, paint: c.paint, brake: c.brake, door: c.door });
    if (n < 2 && canPlay() && d < 60) { const q = nearEar(c), E = ENGINES[c.kind], u = clamp(c.v / c.V.top, 0, 1), wet = G.rain ? G.rain.k : 0.5; hum('car-tyres' + n, { type: 'noise', gain: q.k * Math.min(1, c.v / 8) * (0.05 + 0.07 * wet), filter: 1300 + 1500 * u, ftype: 'bandpass', q: 0.5, pan: q.pan }); hum('car-eng' + n, { type: E[2] ? 'engine' : 'triangle', freq: E[0] + (E[1] - E[0]) * ((u * 3) % 1 * 0.5 + 0.2 + 0.3 * u), gain: q.k * E[3] * 0.55, filter: E[4] * 0.8, q: 0.8, rough: E[2], pan: q.pan }); n++; } }
  void dt;
}
