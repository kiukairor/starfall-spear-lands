// The jump on EARTH (v0.27). In the town nothing that stands in the way is a round solid, as on the other worlds: walls, benches and beds are drawn into the field of the open ground (LAND.d), and most of
// the small old things stop nobody at all. So here:
//   JUMP_EARTH   (js/jumptops.js) how high these things are, looked at from above in the finished town, by tools/v027-jump/earthtops.js
//   LOWS.near    what lies within a few steps of the hero: benches, beds and stools of the new streets, the benches in the station, the small old things, the cars that stand, and those that wait in the traffic
//   LOWS.cut     the field of the ground without the low boxes. Only for the hero, and only while their feet are off the ground; walls, water, cracks and holes stay in it, so nothing leads out of the town
// Everything here is a box with a turn: { x, y (pixels), jump: { rect, top, g, nu, nv, hx, hz, cos, sin } }.

const LOWS = { world: null, box: [], near: [], own: new WeakMap(), at: [1e9, 1e9], t: 0, cut: null, ease: 0, x0: 0, y0: 0, car: null, out: null, inn: 0, nod: 0, nodV: 0, tip: 0, tipV: 0, dip: 0, dipV: 0, honk: {} };
const lowsOn = () => LOWS.world !== null && LOWS.world === R.world && onEarth();
const lowBox = (x, z, cos, sin, [hx, hz, nu, nv, top, g, sharp], o) => Object.assign({ x: x * PX, y: z * PX, r: Math.hypot(hx, hz) * PX, low: [o.what, 1], jump: { rect: true, top, g, nu, nv, hx, hz, cos, sin, sharp: !!sharp } }, o);
function lowOf(q, x, z, cos, sin, T, o) { let b = LOWS.own.get(q); if (!b || b.row !== T) { b = lowBox(x, z, cos, sin, T, o); b.row = T; if (o.car) { b.jump.round = true; b.jump.sway = (u, v) => (LOWS.car === q ? LOWS.nod * u - LOWS.tip * v - LOWS.dip : 0); } LOWS.own.set(q, b); } b.x = x * PX; b.y = z * PX; b.jump.cos = cos; b.jump.sin = sin; return b; } // always the same box for the same thing: js/jump.js remembers what one stands on
const reachTo = p => (p.air ? JUMP.reach : JUMP.step);

// The field without the low boxes, only the squares round them: number of the square -> [as it was, without the boxes]. Reckoned once for every town, from the same rules as js/newtown.js and js/earthplan.js.
function lowsCut(B) {
  const f = LAND.d, n = LAND.n, S = LAND.step, out = new Map(), hall = B.filter(b => b.hall), street = B.filter(b => b.street); if (!B.length) return out;
  ntSolid(604, 409); const all = NT_SOLID, gone = new Set(street.map(b => b.of)); NT_SOLID = all.map(L => L.filter(q => !gone.has(q)));
  const mine = (b, x, z) => { const J = b.jump, dx = x - b.x / PX, dz = z - b.y / PX, u = Math.abs(dx * J.cos + dz * J.sin) - Math.max(b.hall ? 0 : 0.3, J.hx - 0.1), v = Math.abs(-dx * J.sin + dz * J.cos) - Math.max(b.hall ? 0 : 0.3, J.hz - 0.1); return (b.hall ? 0.3 : 0) - (u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)); }; // what this box alone would write here
  const open = (x, z) => { const w = ntWalk(x, z); return Math.max(w, -ntWall(x, z), w < 0 ? -ntSolid(x, z) : -9); }, inHall = (x, z) => { let d = earthBox(x, z, 575, 340, 36, 28, 0, 0); for (const q of EARTH_HALL_THINGS) if (!hall.some(b => b.of === q)) d = Math.max(d, -earthBox(x, z, q[1], q[2], q[3], q[4], 0, 0)); const r = Math.hypot(x - 575, z - 340); if (r > 14 && r < 21) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; d = Math.max(d, 0.9 - Math.hypot(x - 575 - Math.cos(a) * 17.2, z - 340 - Math.sin(a) * 17.2)); } return d + 0.3; };
  try { for (const b of B) { const r = b.r / PX + 1.3, x = b.x / PX, z = b.y / PX, list = b.cells = []; for (let j = Math.floor((z - r - LAND.lo) / S); j <= (z + r - LAND.lo) / S; j++) for (let i = Math.floor((x - r - LAND.lo) / S); i <= (x + r - LAND.lo) / S; i++) { if (i < 0 || j < 0 || i >= n || j >= n) continue; const k = j * n + i; if (!out.has(k) && Math.abs(f[k] - mine(b, LAND.lo + i * S, LAND.lo + j * S)) > 0.03) continue; /* something else is nearer, or counts more */ if (!out.has(k)) { const v = (b.hall ? inHall : open)(LAND.lo + i * S, LAND.lo + j * S); out.set(k, [f[k], Math.min(f[k], v)]); } const o = out.get(k); if (o[1] < o[0] - 0.01) list.push(k); } } } finally { NT_SOLID = all; }
  return out;
}
function lowsBegin() { // once for every arrival in the town
  LOWS.world = R.world; LOWS.near = []; LOWS.at = [1e9, 1e9]; LOWS.t = 0; LOWS.car = LOWS.out = null; const B = LOWS.box = []; if (typeof ntSolid !== 'function') { LOWS.cut = new Map(); return; }
  const lists = { a: LST_SOLID, b: LST_SOLID2, c: LST_SOLID3 };
  for (const id in JUMP_EARTH.boxes) { const [x, z, cos, sin, ...o] = JUMP_EARTH.boxes[id], hall = id[0] === 'h', of = hall ? EARTH_HALL_THINGS[+id.slice(1)] : lists[id[0]][+id.slice(1)]; if (of) B.push(lowBox(x, z, cos, sin, o, { what: hall ? 'bench' : 'stone', hall, street: !hall, of })); }
  LOWS.cut = lowsCut(B);
}
function lowsNear(p) { // a few times a second: what is close enough to jump on
  const x = p.x / PX, z = p.y / PX, L = LOWS.near = []; LOWS.at = [x, z]; LOWS.t = 0.4; for (const b of LOWS.box) if (Math.abs(b.x - p.x) < 9 * PX && Math.abs(b.y - p.y) < 9 * PX) L.push(b);
  if (typeof ETG !== 'undefined' && ETG.list) for (const q of ETG.list) { if (Math.abs(q.x - x) > 7 || Math.abs(q.z - z) > 7) continue; const T = JUMP_EARTH.forms[homeThing(q)]; if (T) { const b = lowOf(q, q.x, q.z, Math.cos(q.a), -Math.sin(q.a), T, { what: q.name === 'bin' ? 'tin' : q.name }); b.jump.lift = Math.max(0, q.y - earthY(q.x, q.z)); if (b.jump.lift + b.jump.top < 1.5) L.push(b); } }
  for (const c of WHEELS.world === R.world ? WHEELS.list : []) { if (Math.abs(c.x - x) > 9 || Math.abs(c.z - z) > 9 || c.dead) continue; const T = JUMP_EARTH.cars[c.k]; if (T) L.push(lowOf(c, c.x, c.z, Math.cos(c.h), Math.sin(c.h), T, { what: 'car', car: c })); }
  for (const c of typeof TR !== 'undefined' && TR.cars ? TR.cars : []) { if (Math.abs(c.x - x) > 12 || Math.abs(c.z - z) > 12) continue; const T = JUMP_EARTH.cars[c.kind]; if (T) L.push(lowOf(c, c.x, c.z, Math.cos(c.h), Math.sin(c.h), T, { what: 'car', car: c, drives: true })); }
}
const lowsStill = b => !b.drives || Math.abs(b.car.v) < 0.35; // nobody lands on a car that is on its way
function lowsFor(x, y, f) { if (lowsOn()) for (const b of LOWS.near) if (Math.abs(b.x - x) < b.r + 60 && Math.abs(b.y - y) < b.r + 60 && lowsStill(b)) f(b); }
const lowsHigh = (x, y) => { let h = 0; for (const b of LOWS.near) if (Math.abs(b.x - x) < b.r + 20 && Math.abs(b.y - y) < b.r + 20 && lowsStill(b) && (b.street || b.hall || b.car)) h = Math.max(h, jumpTopAt(b, x, y)); return h; }; // of what is solid; the small old things stop nobody

// The law of the ground for feet that are off it.
{ const was = keepOnLand; keepOnLand = function (ent, r = ent.r) {
  if (ent !== G.player || !lowsOn() || !(LOWS.cut && LOWS.cut.size)) return was(ent, r); const up = ent.air || ent.hop > 0.02; if (up) LOWS.ease = 0.35; else if (!(LOWS.ease > 0)) return was(ent, r);
  const f = LAND.d, cut = LOWS.cut, S = []; for (const b of LOWS.near) if (b.cells && Math.abs(b.x - ent.x) < b.r + 90 && Math.abs(b.y - ent.y) < b.r + 90) for (const k of b.cells) { const o = cut.get(k); if (f[k] !== o[0]) continue; S.push(k, f[k]); f[k] = o[1]; } // where the story has changed the ground since, its word counts
  let hit; try { hit = was(ent, r); } finally { for (let i = S.length - 2; i >= 0; i -= 2) f[S[i]] = S[i + 1]; } if (up || !S.length) return hit;
  const x = ent.x, y = ent.y; was(ent, r); const d = Math.hypot(ent.x - x, ent.y - y), m = 3.4 * PX * HOP.dt; if (d > m) { ent.x = x + (ent.x - x) / d * m; ent.y = y + (ent.y - y) / d * m; } return hit; // back on the ground beside a bench: out of it by walking, not in one step
}; }
// Round solids of the cars: they stop whoever stands on the ground; off the ground the shape of the car counts (lowsStop).
{ const was = hopOver; hopOver = function (p, c) { if (c.car && c.car.k && lowsOn() && JUMP_EARTH.cars[c.car.k] && !c.car.dead) return p.air || p.hop > 0.02 || !!LOWS.out && LOWS.out.car === c.car && G.time - LOWS.out.t < 0.1; return was(p, c); }; }
function lowsStop(p) { // the side of a car, the back of a bench: what is higher than the feet can go stops them
  if (!(p.air || p.hop > 0.02)) { lowsOut(p); return; } const dx = p.x - LOWS.x0, dy = p.y - LOWS.y0, l = Math.hypot(dx, dy), ux = l > 0.01 ? dx / l * 11 : 0, uy = l > 0.01 ? dy / l * 11 : 0, no = (x, y) => { const h = Math.max(lowsHigh(x, y), lowsHigh(x + ux, y + uy)); return h > 0 && p.hop < h - reachTo(p, h) - 0.02; };
  if (!no(p.x, p.y)) return; if (l > 0.01 && l < 60) { for (const [x, y] of [[p.x, LOWS.y0], [LOWS.x0, p.y], [LOWS.x0, LOWS.y0]]) if (!no(x, y)) { p.x = x; p.y = y; return; } }
  let b = null, d = 1e9; for (const q of LOWS.near) { if (!(q.street || q.hall || q.car)) continue; const J = q.jump, X = (p.x - q.x) / PX, Y = (p.y - q.y) / PX, u = X * J.cos + Y * J.sin, v = -X * J.sin + Y * J.cos, e = Math.max(Math.abs(u) - J.hx, Math.abs(v) - J.hz); if (e < d) { d = e; b = [q, u, v]; } } if (!b || d > 0.3) return; p.x = LOWS.x0; p.y = LOWS.y0; // inside something: not one step deeper, and out by the nearest side
  const [q, u, v] = b, J = q.jump, side = Math.abs(v) - J.hz > Math.abs(u) - J.hx, s = 3.2 * PX * HOP.dt, a = side ? 0 : Math.sign(u) || 1, c = side ? Math.sign(v) || 1 : 0; p.x += (a * J.cos - c * J.sin) * s; p.y += (a * J.sin + c * J.cos) * s;
}
// Feet on the street in the middle of a parked car: a film began while you stood on it. Its round solids do not push somebody who is that deep inside. Out by the nearest side with room.
function lowsOut(p) {
  let deep = false; for (const q of LOWS.near) { if (!q.car || q.drives || Math.abs(q.x - p.x) > q.r || Math.abs(q.y - p.y) > q.r) continue; const J = q.jump, X = (p.x - q.x) / PX, Y = (p.y - q.y) / PX, u = X * J.cos + Y * J.sin, v = -X * J.sin + Y * J.cos; if (Math.abs(u) > J.hx - 0.1 || Math.abs(v) > J.hz - 0.1) continue; deep = true; if (p.dashT > 0 || (LOWS.inn += HOP.dt) < 0.15) return; /* a roll that brushes a corner is the business of the round solids, as ever */ const G0 = LOWS.out && LOWS.out.car === q.car && G.time - LOWS.out.t < 0.2 ? LOWS.out : null;
    let best = null, d = 1e9; for (const [a, c] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const far = a ? J.hx - a * u : J.hz - c * v, x = p.x + (a * J.cos - c * J.sin) * (far + 0.45) * PX, y = p.y + (a * J.sin + c * J.cos) * (far + 0.45) * PX; if (G0 && (G0.side[0] !== a || G0.side[1] !== c)) continue; if (far < d && landD(x / PX, y / PX) < 0 && !blockedAt(x, y, 8)) { d = far; best = [a, c]; } }
    if (best) { LOWS.out = { car: q.car, t: G.time, side: best }; /* once chosen, that side; and its own round solids let go meanwhile */ const [a, c] = best, s = Math.min(d + 0.05, 4 * HOP.dt) * PX; p.x += (a * J.cos - c * J.sin) * s; p.y += (a * J.sin + c * J.cos) * s; } return; }
  if (!deep) LOWS.inn = 0;
}
function lowsStep(dt) { // before the hero moves
  if (!onEarth()) return; if (LOWS.world !== R.world) { if (!R.world || !LAND.layout || !LAND.layout.city) return; lowsBegin(); } const p = G.player; LOWS.t -= dt; LOWS.ease = G.kart ? 0 : Math.max(0, LOWS.ease - dt); if (LOWS.t < 0 || Math.hypot(p.x / PX - LOWS.at[0], p.y / PX - LOWS.at[1]) > 3) lowsNear(p); LOWS.x0 = p.x; LOWS.y0 = p.y;
  for (const b of LOWS.near) if (b.drives) { const c = b.car; b.x = c.x * PX; b.y = c.z * PX; b.jump.cos = Math.cos(c.h); b.jump.sin = Math.sin(c.h); }
  const top = !p.air && p.hop > 0.2 && HOP.on && HOP.on.car ? HOP.on : null; if (top && Math.hypot(HOP.vx, HOP.vy) < 1) { // a car is round at its rim: whoever stands still there takes half a step to the middle, or their feet would be beside the roof
    const J = top.jump, X = (p.x - top.x) / PX, Y = (p.y - top.y) / PX, u = X * J.cos + Y * J.sin, v = -X * J.sin + Y * J.cos, a = Math.sign(u) * Math.max(0, Math.abs(u) - J.hx + 0.3), b = Math.sign(v) * Math.max(0, Math.abs(v) - J.hz + 0.3), l = Math.hypot(a, b); if (l > 0.01) { const m = Math.min(l, 1.3 * dt) / l * PX; p.x -= (a * J.cos - b * J.sin) * m; p.y -= (a * J.sin + b * J.cos) * m; } }
  const on = top && top.drives ? top.car : null; if (on) { on.v = 0; on.a = 0; if (G.time > (on.onIt || 0)) { on.onIt = G.time + 4.5; on.what = 'you'; trafficHoot(on); } } // with somebody on the bonnet nobody drives off
}
{ const a = jumpStep, b = jumpAfter; jumpStep = function (dt) { lowsStep(dt); a(dt); }; jumpAfter = function (dt) { if (lowsOn()) lowsStop(G.player); b(dt); }; }

// ---------- Somebody lands on a car ----------
HOP_DUST.tin = ['#9aa0a6', 1]; HOP_FEET.tin = v => { tone('triangle', 128, 58, 0.2, 0.42 * v); noise(0.09, 0.3 * v, 'lowpass', 720, 170); noise(0.05, 0.1 * v, 'bandpass', 1500, 900, 0.03); }; // sheet metal over a hollow: dull, not bright
{ const was = jumpGround; jumpGround = function (p) { const o = p.hop > 0.05 && HOP.on; return o && o.jump && o.jump.rect ? (/car|tin/.test(o.what) ? 'tin' : /bench|crate|table/.test(o.what) ? 'wood' : 'stone') : was(p); }; }
{ const was = jumpLand; jumpLand = function (p, floor, v, sink) { was(p, floor, v, sink); const b = floor > 0.2 && HOP.on; if (b && b.car) carLanded(b, clamp(-v / 7, 0.4, 1)); }; }
function carLanded(b, k) { // it goes down on its springs on the side one stands on, and comes up again
  const p = G.player, c = b.car, J = b.jump, X = (p.x - b.x) / PX, Y = (p.y - b.y) / PX, u = X * J.cos + Y * J.sin, v = -X * J.sin + Y * J.cos; if (b.drives) { c.pitch = (c.pitch || 0) - 0.02 * k * Math.sign(u); return; }
  if (LOWS.car !== c) Object.assign(LOWS, { car: c, nod: 0, tip: 0, dip: 0, nodV: 0, tipV: 0, dipV: 0 }); LOWS.nodV -= 1.5 * k * u / J.hx; LOWS.tipV += 1.3 * k * v / J.hz; LOWS.dipV += 0.4 * k; /* its wheels are one piece with it: more than this and they would sink into the street */ if (G.time < (LOWS.honk.t || 0) && LOWS.honk.c === c) return; LOWS.honk = { c, t: G.time + 7 };
  if (c.k !== 'moped' && c.k !== 'trike') { const s = isToday(c.k); for (let i = 0; i < 3; i++) setTimeout(() => { if (lowsOn()) earthHorn(c.k, s ? 0.13 : 0.22, 1.5); }, 260 + i * (s ? 260 : 380)); } // nobody sits in it: it calls for its owner
}
// The picture of a standing car is laid once; while one rocks it is laid anew, with what its springs do (poseOf in js/wheelview.js).
{ const was = poseOf; poseOf = function (m, x, y, z, h, slope = 0, bank = 0, pitch = 0, roll = 0) { const c = LOWS.car; return c && x === c.x && z === c.z ? was(m, x, y - LOWS.dip, z, h, slope, bank, pitch + LOWS.nod, roll + LOWS.tip) : was(m, x, y, z, h, slope, bank, pitch, roll); }; }
{ const was = viewWheels; viewWheels = function (dt) {
  const L = LOWS; if (L.car) { const s = Math.min(dt, 0.033); for (const [a, v] of [['nod', 'nodV'], ['tip', 'tipV'], ['dip', 'dipV']]) { L[v] += (-150 * L[a] - 5.5 * L[v]) * s; L[a] += L[v] * s; } WHEELS.dirty = true; if (Math.abs(L.nod) + Math.abs(L.tip) + Math.abs(L.dip) < 0.0008 && Math.abs(L.nodV) + Math.abs(L.tipV) + Math.abs(L.dipV) < 0.008) { L.car = null; L.nod = L.tip = L.dip = 0; } }
  was(dt); }; }

// ---------- The Captain's list ----------
R10_EXTRAS.push({ tab: 'extras', name: 'Jumping: onto the bonnet of a taxi and over the seats behind you, on Earth', go: () => captainGo({ step: STEP_AT.e_lamps, planet: 'earth', set: g => { g.earth = g.earth || earthNew(); g.earth.done = Object.assign(g.earth.done || {}, { e_ticket: 1, e_lines: 1, e_bus: 1, e_plates: 1, e_cattle: 1 }); }, film: () => { captainAt(591, 391, 0); G.player.angle = R.cam.yaw = Math.atan2(393.65 - G.player.y / PX, 585.9 - G.player.x / PX); R.cam.ready = false; } }) });
