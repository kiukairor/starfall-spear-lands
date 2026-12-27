// EARTH, the fixed names between the builders (R13-INTERFACE.md in the work folder says what each does). Loaded last before js/main.js.
// Real here: places, cityAt, cityKeep, lanes, rain, dawn, lamps and lit streets, the table of jobs. Everything in EARTH_LATER is a harmless stand-in
// until its builder writes a function of the same name in a file of their own: the stand-in then steps aside by itself.

// ---------- Places: the design's own spots; x, z is the nearest point where somebody can stand ----------
const EARTH_PLACES = {
  forecourt: [540, 387, 30], taxi: [573.5, 385, 8], station: [575, 340, 26], stationdoor: [564, 374, 7], sidedoor: [545, 350, 3], tower: [538, 389, 8], cityhall: [490.4, 537.4, 6], market: [390, 430, 40], hole: [385, 520, 50], hanging: [385, 520, 50], root: [430, 560, 4], cathedral: [610, 575, 40], belfry: [577, 556, 7],
  oldbridge: [700, 640, 35], bench: [688, 628, 2], bridge2: [589, 770, 32], kiln: [735, 470, 8], garden: [300, 440, 30], lawn: [650, 595, 8], busstop: [432.5, 467.5, 3], cage: [720, 250, 4], cagestairs: [717.6, 267.5, 2], laneroofs: [221.5, 509, 14], cabin: [665, 195, 4], quay: [455, 700, 5], customs: [400, 830, 12], cattle: [735, 668, 8], pagoda: [170, 498, 6], bell: [170, 505, 5], leonie: [432, 566, 2],
  leaf: [645, 221, 8], avenue: [776, 338, 40], zigzag: [726, 744, 20], arch: [344, 92, 10], seafront: [170, 206, 30], arcade: [473, 829, 20], hung: [880, 462, 38], steps: [455, 690, 6], landing: [656, 872, 5],
};
function earthPlaces() {
  if (EARTH.places) return EARTH.places; const P = EARTH.places = {}, L = LAND_CACHE.earth, on = (x, z) => sampleField(L.d, L.n, x, z) < -0.75, was = LAND.lo; LAND.lo = 0;
  for (const id in EARTH_PLACES) { const [x, z, r] = EARTH_PLACES[id]; let q = null; for (let d = 0; d < 60 && !q; d += 0.5) for (let a = 0, n = Math.max(1, Math.ceil(d * 6)); a < n && !q; a++) { const X = x + Math.cos(a / n * TAU) * d, Z = z + Math.sin(a / n * TAU) * d; if (on(X, Z)) q = [X, Z, d]; } P[id] = { id, x: q ? q[0] : x, z: q ? q[1] : z, r, piece: earthPiece(x, z), at: [x, z], moved: q ? q[2] : -1 }; }
  if (typeof EARTH_SEAT !== 'undefined') Object.assign(P.bench, { x: EARTH_SEAT.x, z: EARTH_SEAT.z }); LAND.lo = was; return P;
}

// ---------- The ground at a point ----------
const EARTH_GROUND = ['cobble', 'asphalt', 'granite', 'grass', 'plank', 'plate'], EARTH_PIECES = ['heart', 'fog', 'avenue', 'hill', 'lagoon', 'lanterns', 'necklace'];
// { piece 0-6, ground, lane: too narrow for a car, inside: one can stand here }. The answer is one object used again and again: read it, do not keep it.
const CITY_AT = { piece: 0, ground: 'cobble', lane: false, inside: true };
function cityAt(x, z) {
  const P = earthPlan(), N = P.N, k = clamp(Math.round(z), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1), o = CITY_AT, d = landD(x, z); o.piece = earthPiece(x, z); o.inside = d < 0;
  if (P.over[k] < 0) { const b = earthBridgeAt(x, z); if (!b) { o.ground = 'roof'; o.lane = true; return o; } o.ground = b ? EARTH_GROUND[b[1]] : 'plate'; o.lane = !!b && b[0] < 4; return o; }
  o.ground = P.hole[k] < 0 && P.what[k] === 1 && d < 0 ? 'gold' : P.hole[k] < 0 ? (P.what[k] === 2 ? 'water' : P.what[k] === 5 ? 'rail' : 'void') : EARTH_GROUND[P.kind[k]]; o.lane = d < 0 && earthNarrow(x, z); return o;
}
function earthBridgeAt(x, z) { let b = null, m = 1; for (const q of EARTH_BRIDGES) { const d = segDist(x, z, q[3], q[4], q[5], q[6]) - q[0] / 2; if (d < m) { m = d; b = q; } } return b; }
function earthNarrow(x, z) { let w = 0; for (const s of EARTH_STREETS) for (let i = 2; i + 3 < s.length; i += 2) if (Math.abs(x - s[i]) < 70 && Math.abs(z - s[i + 1]) < 70 && segDist(x, z, s[i], s[i + 1], s[i + 2], s[i + 3]) < s[0] / 2 + 0.5) w = Math.max(w, s[0]); return w > 0 && w < 4.8; }
// Keeps something round out of walls and cracks; true if it touched. ent.edge = [nx, ny] points away from what was touched.
function cityKeep(ent, r = ent.r) { const x = ent.x, y = ent.y, hit = keepOnLand(ent, r); if (hit) { const l = Math.hypot(ent.x - x, ent.y - y) || 1, e = ent.edge || (ent.edge = [0, 0]); e[0] = (ent.x - x) / l; e[1] = (ent.y - y) / l; } return hit; }

// ---------- The lanes for cars ----------
// EARTH.lanes = { nodes: [{ x, z, r, in: [lane], out: [lane] }], list: [{ id, from, to, pts: [x, z, x, z ...], len, w, speed, one, twin, piece, side }] }, metres, driving on the right.
// A lane ends short of its crossing (node.r); what comes next is in nodes[to].out. one: a single lane for both directions (narrow bridges): wait if somebody is on it.
function earthLanes() {
  if (EARTH.lanes) return EARTH.lanes;
  const L = []; for (const s of EARTH_STREETS) if (s[0] >= 6.9 && s[1] !== 3 && s[1] !== 4) L.push({ w: s[0], p: s.slice(2) }); for (const b of EARTH_BRIDGES) if (['iron', 'hung', 'plates', 'truss'].includes(b[2])) L.push({ w: b[0], p: b.slice(3), one: b[0] < 6, bridge: true });
  const C = [], up = [], find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, add = (line, s, x, z, big) => { C.push({ line, s, x, z, big }); up.push(up.length); return C.length - 1; };
  for (const l of L) { l.at = [0]; for (let i = 0; i + 3 < l.p.length; i += 2) l.at.push(l.at[l.at.length - 1] + Math.hypot(l.p[i + 2] - l.p[i], l.p[i + 3] - l.p[i + 1])); }
  const foot = (l, x, z) => { let best = null; for (let i = 0; i + 3 < l.p.length; i += 2) { const ax = l.p[i], az = l.p[i + 1], dx = l.p[i + 2] - ax, dz = l.p[i + 3] - az, q = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1), X = ax + dx * t, Z = az + dz * t, d = Math.hypot(x - X, z - Z); if (!best || d < best.d) best = { d, x: X, z: Z, s: l.at[i / 2] + Math.sqrt(q) * t }; } return best; };
  L.forEach((l, i) => { const n = l.p.length, E = [add(i, 0, l.p[0], l.p[1], 0), add(i, l.at[l.at.length - 1], l.p[n - 2], l.p[n - 1], 0)];
    L.forEach((m, j) => { if (j === i) return; for (const e of E) { const c = C[e], f = foot(m, c.x, c.z); if (f.d < m.w / 2 + 4.5) up[find(e)] = find(add(j, f.s, f.x, f.z, m.w)); }
      if (j > i) for (let a = 0; a + 3 < l.p.length; a += 2) for (let b = 0; b + 3 < m.p.length; b += 2) { const ax = l.p[a], az = l.p[a + 1], ux = l.p[a + 2] - ax, uz = l.p[a + 3] - az, bx = m.p[b], bz = m.p[b + 1], vx = m.p[b + 2] - bx, vz = m.p[b + 3] - bz, q = ux * vz - uz * vx; if (Math.abs(q) < 1e-6) continue; const t = ((bx - ax) * vz - (bz - az) * vx) / q, s = ((bx - ax) * uz - (bz - az) * ux) / q; if (t < 0 || t > 1 || s < 0 || s > 1) continue; const x = ax + ux * t, z = az + uz * t, A = add(i, l.at[a / 2] + Math.hypot(ux, uz) * t, x, z, l.w), B = add(j, m.at[b / 2] + Math.hypot(vx, vz) * s, x, z, m.w); up[find(A)] = find(B); } }); });
  // streets that end in the same square meet in its middle
  for (const s of EARTH_SQUARES) if (s[0] !== 3) { const I = C.map((c, i) => i).filter(i => earthBox(C[i].x, C[i].z, s[1], s[2], s[3], s[4], s[5], s[6]) < 1.5); for (let k = 1; k < I.length; k++) up[find(I[k])] = find(I[0]); }
  for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) if (Math.hypot(C[a].x - C[b].x, C[a].z - C[b].z) < 6) up[find(a)] = find(b);
  const nodes = [], id = {}, group = {}; C.forEach((c, i) => { (group[find(i)] = group[find(i)] || []).push(c); }); for (const g in group) { const G0 = group[g], big = Math.max(...G0.map(c => c.big)), K = G0.filter(c => c.big === big); id[g] = nodes.length; nodes.push({ x: K.reduce((s, c) => s + c.x, 0) / K.length, z: K.reduce((s, c) => s + c.z, 0) / K.length, r: clamp(Math.max(...G0.map(c => L[c.line].w)) / 2 + 1, 4, 13), in: [], out: [] }); }
  for (const q of nodes) if (landD(q.x, q.z) > -3) { let best = null; for (let d = 1; d < 16 && !best; d++) for (let a = 0; a < 24; a++) { const X = q.x + Math.cos(a / 24 * TAU) * d, Z = q.z + Math.sin(a / 24 * TAU) * d, w = landD(X, Z); if (w < -3 && (!best || w < best[2])) best = [X, Z, w]; } if (best) { q.x = best[0]; q.z = best[1]; } } // never inside a building
  const list = []; L.forEach((l, i) => { const S = C.map((c, k) => [c, k]).filter(q => q[0].line === i).sort((a, b) => a[0].s - b[0].s); for (let k = 0; k + 1 < S.length; k++) {
    const na = id[find(S[k][1])], nb = id[find(S[k + 1][1])]; if (na === nb) continue; const A = nodes[na], B = nodes[nb], mid = []; for (let v = 0; v < l.at.length; v++) if (l.at[v] > S[k][0].s + 3 && l.at[v] < S[k + 1][0].s - 3) mid.push([l.p[v * 2], l.p[v * 2 + 1]]);
    const c0 = S[k][0], c1 = S[k + 1][0], P = [[A.x, A.z], ...(Math.hypot(c0.x - A.x, c0.z - A.z) > 2.5 ? [[c0.x, c0.z]] : []), ...mid, ...(Math.hypot(c1.x - B.x, c1.z - B.z) > 2.5 ? [[c1.x, c1.z]] : []), [B.x, B.z]]; let len = 0; for (let v = 1; v < P.length; v++) len += Math.hypot(P[v][0] - P[v - 1][0], P[v][1] - P[v - 1][1]); if (len < 9) continue;
    const half = l.w / 2 - (l.bridge ? 0.5 : 1.9), n = l.one ? 1 : l.w >= 20 ? 2 : 1, wide = l.one ? 0 : Math.min(3.4, half / n), first = list.length;
    for (const dir of [1, -1]) for (let q = 0; q < n; q++) { const off = l.one ? 0 : wide * (q + 0.5), Q = dir > 0 ? P : P.slice().reverse(), from = dir > 0 ? na : nb, to = dir > 0 ? nb : na; const pts = earthOffset(Q, off, Math.min(nodes[from].r, len * 0.4), Math.min(nodes[to].r, len * 0.4)); const o = { id: list.length, from, to, pts, len: 0, w: l.w, speed: l.one ? 5 : l.w >= 20 ? 11 : l.w >= 9 ? 10 : 8, one: !!l.one, piece: earthPiece(pts[0], pts[1]), side: q, twin: 0 }; for (let v = 2; v < pts.length; v += 2) o.len += Math.hypot(pts[v] - pts[v - 2], pts[v + 1] - pts[v - 1]); list.push(o); nodes[from].out.push(o.id); nodes[to].in.push(o.id); }
    for (let q = 0; q < n; q++) { list[first + q].twin = first + n + q; list[first + n + q].twin = first + q; }
  } });
  return (EARTH.lanes = { nodes, list });
}
// A line moved to its right by off, and shortened at both ends.
function earthOffset(P, off, cut0, cut1) {
  const out = []; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(P.length - 1, i + 1)]; let ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz); if (lu) { ux /= lu; uz /= lu; } if (lv) { vx /= lv; vz /= lv; } if (!lu) { ux = vx; uz = vz; } if (!lv) { vx = ux; vz = uz; } let nx = -(uz + vz), nz = ux + vx; const l = Math.hypot(nx, nz) || 1, k = off / Math.max(0.6, l / 2); nx /= l; nz /= l; out.push([b[0] + nx * k, b[1] + nz * k]); }
  const trim = (Q, d) => { while (Q.length > 2) { const l = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); if (l > d) break; d -= l; Q.shift(); } const l = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) || 1, t = Math.min(0.8, d / l); Q[0] = [mix(Q[0][0], Q[1][0], t), mix(Q[0][1], Q[1][1], t)]; return Q; };
  trim(out, cut0); out.reverse(); trim(out, cut1); out.reverse(); return out.flat();
}

// ---------- The chapter's own store, rain, morning ----------
// prog.earth is made when it is first asked for; old saves do not have it and need nothing.
function earthProg() { const g = G.prog; return g.earth || (g.earth = { done: {}, mood: {}, seams: {}, tickets: 0, fares: 0, turns: {}, taken: [], cars: [], lit: {}, dawn: 0 }); }
// Rain comes in waves of about six minutes: drizzle, rain, now and then a downpour. Read only: k 0..1 how hard, grip the factor for wheels.
function stepEarth(dt) {
  if (earthJob && !G.dialogue && !G.cine) { // the job you said yes to: this is the ONLY place that calls step, in every step of the rules, never during a talk or a film
    const j = jobs[earthJob]; if (j && j.step) j.step(dt); const a = j && earthJob && (j.anchor ? j.anchor() : j.place && earthSpot(j.place)); // 60 m away from what it is about, for three seconds: put down
    if (a) { earthAway = Math.hypot(G.player.x / PX - a.x, G.player.y / PX - a.z) > (j.reach || 60) ? earthAway + dt : 0; if (earthAway > 3) jobDrop(); } }
  if (!G.kart && !G.cine && !G.dialogue && !G.nearNpc && (!G.nearPlace || G.nearPlace.text === 'ask the way')) for (const w of EARTH_WAYS) for (const up of [0, 1]) { const x = w[1 + up * 2], z = w[2 + up * 2]; if (Math.hypot(G.player.x / PX - x, G.player.y / PX - z) < 2.8) G.nearPlace = { kind: 'odd', text: w[5 + up], use: () => earthClimb(w, up) }; }
  const r = G.rain || (G.rain = { k: 0.5, grip: 0.9 }), t = G.time, want = dawnK() > 0.5 ? 0 : EARTH.rainFix !== undefined ? EARTH.rainFix : clamp(0.5 + 0.3 * Math.sin(t / 57) + 0.28 * Math.sin(t / 23 + 1.3) * Math.sin(t / 91), 0.12, 1);
  r.k += (want - r.k) * Math.min(1, dt * 0.35); r.grip = 1 - 0.2 * sstep(0.05, 1, r.k);
}
function earthClimb(w, down) { const p = G.player, x = down ? w[1] : w[3], z = down ? w[2] : w[4]; p.x = x * PX; p.y = z * PX; p.kbx = p.kby = 0; R.cam.ready = false; sfx('tick', 0.5); G.nearPlace = null; } // simple for now: you are there. A short climb comes with the stairs themselves
const dawnK = () => (G.planet && G.planet.id === 'earth' && G.prog.earth ? G.prog.earth.dawn || 0 : 0); // 0 night, 1 the morning afterwards

// ---------- Light in the streets ----------
// A row of numbers for the shader of the walls: for each block the share of lit windows, and whether its street has been given its light back.
function earthMoodPicture() { if (EC.mood) return EC.mood; const t = new THREE.DataTexture(new Uint8Array(256 * 275 * 4), 256, 275 /* all rows but the first: the shop fronts of 2026, homeTable in js/earthhome.js */, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; EC.mood = t; earthMoodFill(); return t; }
function earthMoodFill() { if (!EC.mood) return; const d = EC.mood.image.data, lit = (G.prog && G.prog.earth && G.prog.earth.lit) || {}; for (const b of EC.blocks || []) { const m = mood(b.piece), s = m < 0.3 ? mix(0.04, 0.09, m / 0.3) : m < 0.65 ? mix(0.12, 0.26, (m - 0.3) / 0.35) : 0.5; d[b.id * 4] = Math.round(clamp(Math.max(s, lit[b.id] ? 0.55 : 0), 0, 1) * 255); d[b.id * 4 + 1] = lit[b.id] ? 255 : 0; } homeTable(d); EC.mood.needsUpdate = true; }
const earthSpot = p => (typeof p === 'string' ? earthPlaces()[p] : p);
function streetLit(place, r = 60) { const q = earthSpot(place), L = earthProg().lit; for (const b of EC.blocks || []) if (b.pts.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < r)) L[b.id] = 1; earthMoodFill(); }
function lampSet(place, on = true) { const q = earthSpot(place), S = EARTH.jobLamps || (EARTH.jobLamps = {}), k = q.id || Math.round(q.x) + ',' + Math.round(q.z); if (on) S[k] = { x: q.x, z: q.z }; else delete S[k]; EARTH.lampsNew = true; }

// ---------- Jobs ----------
// jobs.e_bus = { place: 'busstop', begin(), step(dt), drop(), skip() } : filled by whoever builds the job. begin when you say yes, step in every picture, drop when you leave it, skip for the Captain.
let earthJob = null, earthAway = 0; // the job that runs, and for how long you have been too far from it
function jobStart(id) { if (earthJob) jobDrop(); earthJob = id; earthAway = 0; const j = jobs[id]; if (j && j.begin) j.begin(); }
function jobDrop() { const id = earthJob, j = jobs[id]; earthJob = null; if (j && j.drop) j.drop(); if (id && typeof jobLeft === 'function') jobLeft(id); } // jobLeft (js/earthtale.js) says that it waits for you
function jobDone(id) { const E = earthProg(); if (E.done[id]) return false; const j = jobs[id] || {}, q = j.place && earthSpot(j.place); if (earthJob === id) earthJob = null; E.done[id] = 1; if (q) { lampSet(j.place, false); streetLit(j.place); moodAdd(q.piece, 0.45); } for (let i = 0; i < 7; i++) moodAdd(i, 0.08); if (j.seam !== undefined) { E.seams[j.seam] = 1; earthMend(j.seam); } earthMoodFill(); radioSay('done_' + id); saveGame(); return true; }
const EARTH_EXTRAS = []; // { tab: 'extras', name, go }: what the Captain can start on Earth

// ---------- Stand-ins ----------
const EARTH_LATER = {
  // the People
  mood: p => clamp(0.12 + ((G.prog && G.prog.earth && G.prog.earth.mood[p]) || 0), 0, 1), moodAdd: (p, n) => { const m = earthProg().mood; m[p] = clamp((m[p] || 0) + n, 0, 0.88); }, say: () => {}, crowdNear: () => [], startUnder: done => setTimeout(done, 1000), startClimb: done => setTimeout(done, 1000), startRoom: done => setTimeout(done, 1000),
  seamFall: who => { const p = who || G.player, s = LAND.safe; p.x = s.x; p.y = s.y; },
  // the Wheels
  startRide: kind => { startKart(Infinity, false, true); return G.kart; }, tut: () => {}, tuts: () => 0, radioSay: () => {}, finaleDrive: done => setTimeout(done, 1000),
};
for (const k in EARTH_LATER) if (new Function(`return typeof ${k}`)() === 'undefined') globalThis[k] = EARTH_LATER[k];
