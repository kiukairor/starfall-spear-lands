// EARTH: the tut, and those who come because of it. Mischief on wheels brings wardens on mopeds with one amber lamp. They hurt nobody. They write.
//   tut(n, why)   n more displeasure: 'pavement' 'horn' 'bump' 'wrong' 'things' 'church'       tuts()   0..3, never shown as a number
// Signs, in this order: a whistle somewhere; an amber lamp that turns in the rain; the radio. Getting away: twelve seconds unseen, another car unseen, or over a seam: that is not her district.

const WA = { k: 0, list: [], unseen: 0, piece: -1, pave: 0, wrong: 0, writing: null, whistleT: 0, said: {}, calm: 0, lane: 0 };
const tuts = () => clamp(Math.ceil(WA.k - 0.001), 0, 3);
function tut(n, why) {
  if (G.cine || earthJob && jobs[earthJob] && jobs[earthJob].free && jobs[earthJob].free() === 'nowardens') return; const was = tuts(); WA.k = clamp(WA.k + n, 0, 3); WA.calm = 0; WA.why = why; WA.last = { x: G.player.x / PX, z: G.player.y / PX }; /* that is what was reported */ const now = tuts(); if (now > was) { WA.whistleT = 0.6; if (now === 1) radioSay('tut'); }
}
function dropWardens(calm) { for (const w of WA.list) w.leave = true; WA.k = 0; WA.unseen = 0; WA.found = false; WA.writing = null; if (calm) WA.list.length = 0; }
// whistle: far away it is thin, near it is sharp
function wardenWhistle(d = 60, pan = 0) { if (!canPlay()) return; const g = clamp(1.1 - d / 110, 0.12, 1) * 0.05; for (const t of [0, 0.34]) { voice('sine', 2350, 2480, t ? 0.42 : 0.2, g, t, pan, 0.02); voice('triangle', 2370, 2310, t ? 0.42 : 0.2, g * 0.5, t, pan, 0.02); hiss(t ? 0.4 : 0.18, g * 0.5, 'bandpass', 2400, 2500, t, pan, 6); } }

function mischief(k, dt) { // what a warden minds
  const x = G.player.x / PX, z = G.player.y / PX, v = Math.abs(k.speed) / PX; if (k.onPave && v > 2.5) { WA.pave += dt; if (WA.pave > 1.6) { WA.pave = -6; tut(1, 'pavement'); } } else WA.pave += clamp(-WA.pave, -dt * 0.7, dt);
  if (WHEELS.jobDrive) return; // on a job the town looks the other way: only what is done on purpose counts
  if ((WA.lane -= dt) <= 0) { WA.lane = 0.5; const c = earthPiece(x, z); if (c === 2 && v > 5) { let best = null; for (const l of earthLanes().list) { if (l.w < 20 || l.piece !== 2) continue; const P = l.pts; for (let i = 0; i + 3 < P.length; i += 2) { const d = segDist(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]); if (!best || d < best.d) best = { d, h: Math.atan2(P[i + 3] - P[i + 1], P[i + 2] - P[i]) }; } } if (best && best.d < 2 && Math.cos(k.heading - best.h) < -0.7) { WA.wrong += 0.5; if (WA.wrong > 4) { WA.wrong = -10; tut(1, 'wrong'); } } else WA.wrong = Math.max(0, WA.wrong - 0.25); } }
}
function heardHorn() { // your own horn; leaned on, or near the cathedral, somebody minds
  const p = earthPlaces().cathedral, d = Math.hypot(p.x - G.player.x / PX, p.z - G.player.y / PX), t = G.time; WA.horns = (WA.horns || []).filter(q => t - q < 12); WA.horns.push(t); for (const c of TR.cars) if (c.what === 'you' || Math.hypot(c.x - G.player.x / PX, c.z - G.player.y / PX) < 14) c.wait = Math.max(c.wait, 4.6); if (typeof say === 'function' && WA.horns.length > 1) say('horn', { x: G.player.x / PX, z: G.player.y / PX });
  if (d < 70) { tut(1, 'church'); radioSay('church'); } else if (WA.horns.length >= 5) { WA.horns.length = 0; tut(1, 'horn'); }
}

// ---------- One warden ----------

function sendWarden(colette) {
  const { nodes } = earthLanes(), x = G.player.x / PX, z = G.player.y / PX, piece = earthPiece(x, z), L = nodes.map((n, i) => ({ n, i, d: Math.hypot(n.x - x, n.z - z) })).filter(q => q.d > 45 && q.d < 190 && earthPiece(q.n.x, q.n.z) === piece && !(q.d < 100 && inSight(q.n.x, q.n.z))).sort((a, b) => a.d - b.d); if (!L.length) return false; const q = L[Math.floor(Math.random() * Math.min(3, L.length))].n;
  WA.list.push({ x: q.x, z: q.z, h: Math.atan2(z - q.z, x - q.x), v: 6, st: 0, roll: 0, piece, colette, way: null, wayT: 0, lamp: Math.random() * 6, stay: 0, turn: 0, far: 0, id: WA.list.length }); return true;
}
// Straight to you if she can see you, else along the streets; she knows them all. But she does not know where you are: she rides to the place where one of them saw you last, and from there to the next corners.
const wardenSees = (x, z, X, Z) => walkLine(x * PX, z * PX, X * PX, Z * PX); // walkLine wants the units of the game: given metres, it let her see through every wall within 30 m, and nothing at all beyond
const WARDEN_FAR = 45; // metres she can see at night in the rain
function wardenGoal(w, x, z) { // where to, as long as she does not see you
  const L = WA.last || (WA.last = { x, z }); if (w.no !== L) { w.no = L; w.look = null; } const g = w.look || L; if (Math.hypot(g.x - w.x, g.z - w.z) > 7) return [g.x, g.z];
  const N = earthLanes().nodes.filter(n => { const d = Math.hypot(n.x - L.x, n.z - L.z); return n !== w.look && d > 12 && d < 50 && earthPiece(n.x, n.z) === w.piece; }); w.look = N.length ? N[Math.floor(Math.random() * N.length)] : L; w.way = null; w.stay = 3; /* she stops and looks round */ return [w.look.x, w.look.z];
}
function wardenAim(w, tx, tz) {
  if (wardenSees(w.x, w.z, tx, tz)) { w.way = null; return [tx, tz]; }
  if (!w.way || w.wayT <= 0) { w.wayT = 2; w.way = streetWay(w.x, w.z, tx, tz); w.i = 0; }
  while (w.i < w.way.length - 1 && (Math.hypot(w.way[w.i][0] - w.x, w.way[w.i][1] - w.z) < 4 || wardenSees(w.x, w.z, w.way[w.i + 1][0], w.way[w.i + 1][1]))) w.i++; return w.way[w.i] || [tx, tz];
}
function stepWarden(w, dt) {
  const V = VEHICLES.moped, k = roadRide(), x = G.player.x / PX, z = G.player.y / PX, d = Math.hypot(x - w.x, z - w.z), mine = k ? Math.abs(k.speed) / PX : 0; w.lamp += dt * 7; w.wayT -= dt; w.stay -= dt;
  let tx = x, tz = z, top = (w.colette ? 14.6 : 11.8) + (d > 70 ? 2.5 : 0); if (w.leave) { if (!w.home) w.home = nodeNear(w.x + (w.x - x) * 2, w.z + (w.z - z) * 2); const n = earthLanes().nodes[w.home]; tx = n.x; tz = n.z; top = 8; if (d > 75 || Math.hypot(tx - w.x, tz - w.z) < 6 && !inSight(w.x, w.z)) return false; }
  if (!w.leave && !w.sees) [tx, tz] = wardenGoal(w, x, z);
  const gap = k && !w.leave ? VEHICLES[k.kind].road.wid / 2 + 1.1 : 2; if (!w.leave && w.sees && d < VEHICLES[k ? k.kind : 'moped'].road.len / 2 + 5 && k) { const c = Math.cos(k.heading), s = Math.sin(k.heading); tx = x + c * 0.3 + s * gap; tz = z + s * 0.3 - c * gap; if (landD(tx, tz) > -0.5) { tx = x + c * 0.3 - s * gap; tz = z + s * 0.3 + c * gap; } } // to your window
  const a = wardenAim(w, tx, tz), to = Math.hypot(a[0] - w.x, a[1] - w.z), last = !w.way && (w.sees || w.leave), e = angleOff(w.h, Math.atan2(a[1] - w.z, a[0] - w.x)); let want = Math.min(top, last ? Math.max(0, (to - 0.25) * 1.5) + (mine > 1 ? mine : 0) : 99, 4 + 9 * Math.max(0, 1 - Math.abs(e) * 0.9)); if (WA.writing === w || w.stay > 0) want = 0; for (const q of crowdNear(w.x + Math.cos(w.h) * 3, w.z + Math.sin(w.h) * 3, 3)) { void q; want = Math.min(want, 2.2); }
  w.v += clamp((want - w.v) * 3, -8, 4.2) * dt; const yr = clamp(e * 3.2, -1, 1) * Math.min(2.4, 6 / Math.max(2, w.v)); if (w.v > 0.2) w.h += yr * dt; const ent = w.ent || (w.ent = { r: 16 }); ent.x = (w.x + Math.cos(w.h) * w.v * dt) * PX; ent.y = (w.z + Math.sin(w.h) * w.v * dt) * PX; if (keepOnLand(ent, 16)) w.v *= 0.96; resolveCollision(ent); w.x = ent.x / PX; w.z = ent.y / PX;
  for (const c of TR.cars) if (Math.hypot(c.x - w.x, c.z - w.z) < 3 && w.v > 3) w.v *= 0.97; w.roll += (clamp(yr * w.v * 0.07, -0.5, 0.5) - w.roll) * Math.min(1, dt * 6); w.st = yr * 0.2; w.turn += w.v * dt / 0.24; w.d = d; void V; return true;
}
const TICKET_KINDS = { pavement: 1, horn: 1, bump: 1 };
function stepWardens(dt) {
  const k = roadRide(), x = G.player.x / PX, z = G.player.y / PX, E = earthProg(), piece = earthPiece(x, z), n = tuts(); if (k) mischief(k, dt); void TICKET_KINDS;
  if (WA.whistleT > 0 && (WA.whistleT -= dt) <= 0) { const w = WA.list.slice().sort((a, b) => a.d - b.d)[0]; wardenWhistle(w ? w.d : 80, w ? nearEar(w).pan : Math.random() - 0.5); }
  // over a seam: not her district
  if (WA.piece >= 0 && piece !== WA.piece && n > 0 && WA.list.length) { const w = WA.list.reduce((a, b) => (a.d < b.d ? a : b)); if (w.d < 60) roadLine('E083'); for (const q of WA.list) { q.leave = true; q.stay = 2.5; } WA.k = 0; WA.unseen = 0; WA.writing = null; } WA.piece = piece;
  if (n > 0 && !G.cine && !G.dialogue) { const need = n, have = WA.list.filter(w => !w.leave).length; if (have < need && (WA.sendT = (WA.sendT ?? 2.5) - dt) <= 0) { WA.sendT = 2.5; sendWarden(n === 3 && !WA.list.some(w => w.colette && !w.leave)); } }
  let seen = false, near = null; for (let i = WA.list.length - 1; i >= 0; i--) { const w = WA.list[i]; if (!stepWarden(w, dt)) { WA.list.splice(i, 1); continue; } if (w.leave) continue; w.sees = w.d < WARDEN_FAR && !(k && k.kind === 'boat') && wardenSees(w.x, w.z, x, z); if (w.sees) { seen = true; WA.last = { x, z }; if (!w.saw && w.d < 40) { w.saw = 1; wardenWhistle(w.d, nearEar(w).pan); } } if (!near || w.d < near.d) near = w; }
  if (n > 0 && !WA.writing) { if (seen) { WA.unseen = 0; WA.found = true; } else { WA.unseen += dt; if (WA.unseen > (WA.found ? 12 : 28)) dropWardens(); } WA.calm += dt; if (WA.calm > 90) dropWardens(); }
  // caught: standing beside one for two seconds. Four seconds of writing. The ticket goes under the wiper.
  const W = WA.writing; if (!W && near && k && k.kind !== 'boat' && near.d < 3 + VEHICLES[k.kind].road.len / 2 && Math.abs(k.speed) < 0.6 * PX) { WA.beside = (WA.beside || 0) + dt; if (WA.beside > 2) { WA.writing = near; WA.writeT = 4 + (WA.longer || 0); WA.beside = 0; if (!WA.said.stay) { WA.said.stay = 1; } if (near.colette || !E.tickets) roadLine('E081'); } } else if (!W) WA.beside = 0;
  if (W) { if (!k || Math.abs(k.speed) > 1.4 * PX) { WA.writing = null; WA.longer = Math.min(6, (WA.longer || 0) + 2); tut(1, 'away'); } else { const t0 = WA.writeT; WA.writeT -= dt; if (canPlay() && Math.floor(t0 * 5) !== Math.floor(WA.writeT * 5)) hiss(0.05, 0.03, 'highpass', 3800, 3000, 0, 0, 0.8); if (WA.writeT <= 0) { const c = WA.why; E.tickets++; k.tickets = (k.tickets || 0) + 1; WA.longer = 0; if (canPlay()) hiss(0.12, 0.12, 'bandpass', 1800, 900, 0, 0, 0.9); if (k.tickets >= 11) { roadLine('E084'); k.clamped = true; } else if (c !== 'bump' && E.tickets % 3 === 1) roadLine('E082'); dropWardens(); saveGame(); } } }
  if (k && k.clamped && Math.abs(k.speed) < 0.4 * PX && !WA.writing) { const kk = k; getOut(); const c = WHEELS.list[WHEELS.list.length - 1]; if (c && !G.kart) { c.clamp = true; void kk; } }
}
function viewWardens() {
  for (const w of WA.list) { putMoving({ kind: 'warden', x: w.x, z: w.z, y: 0, h: w.h, slope: tiltAt(w.x, w.z, w.h, 0.6), bank: 0, roll: w.roll, pitch: 0, st: w.st, turn: w.turn, paint: '#33404a', brake: w.v < 1 }); const a = 0.55 + 0.45 * Math.cos(w.lamp), y = hillAt(w.x, w.z); putGlow(w.x - Math.cos(w.h) * 0.62, y + 1.36, w.z - Math.sin(w.h) * 0.62, 1.15 * a, 0.56 * a, 0.06 * a, 2.1); putSweep(w.x, w.z, w.lamp * 0.5); if (w === WA.list[0]) { earthLight('tut', w.x + Math.cos(w.lamp) * 3.5, y + 2.4, w.z + Math.sin(w.lamp) * 3.5, 26, [7.5, 3.4, 0.4]); WA.lit = true; } }
  if (!WA.list.length && WA.lit) { WA.lit = false; earthLight('tut', null); } // her lamp runs along the walls ahead of her
  const w = WA.list[0]; if (w && canPlay()) { const q = nearEar(w), E = ENGINES.moped, u = w.v / 13; hum('warden', { type: 'engine', freq: E[0] + (E[1] - E[0]) * u, gain: q.k * 0.05, filter: 1500, q: 0.8, rough: 0.6, pan: q.pan }); }
}
