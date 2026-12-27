// The jump (v0.27). Space, on foot, on every world. Held longer it goes higher; the left click goes on striking.
//   p.hop    metres of the feet above the ground they would stand on (js/world.js hillAt + p.lift). 0 on the ground.
//   p.air    true between take-off and landing. p.hopV: metres a second, upwards.
// What it may never do is decided elsewhere and is not touched here: keepOnLand (js/world.js), the rails of the wagons, the doors of the Hall, the bars of the story. They
// do not know height, so no height helps anybody past them. Only solids with a KNOWN top (js/jumptops.js) can be cleared or stood on; whatever has none stops you as before.
const JUMP = { up: 7.6, rise: 22, top: 16, down: 33, fall: 17, cut: 0.48, grace: 0.13, memory: 0.16, reach: 0.35, step: 0.3, stand: 1.7, steer: 3.6, drift: 2.2, help: { gentle: 0.95, explorer: 0.75, breaker: 0.4 }, wave: 0.42, pool: 0.12, beam: 0.55,
  slam: { up: 0.55, hang: 0.07, down: 16, r: 1.9, most: 1.4, part: 0.55, other: 0.55, rest: 0.3, stun: 0.2 } }; // part: of what plain striking would have done in the same time; other: for everybody but the nearest
const HOP = { buf: 0, t: 0, cut: false, lead: 0, vx: 0, vy: 0, base: 0, cam: 0, dip: 0, dipV: 0, land: 9, hard: 0, soft: 0, left: 9, loud: 0, check: 0, free: null, freeT: 0, g: null, slam: 0, hang: 0, rest: 0, kind: 'grass', on: null, clip: null, spot: null, lag: 0, world: null, said: null, dt: 0.016, passed: 0 };

// ---------- Keys: "Space: jump" or, for old hands, "Space: strike" ----------
const SPACE_KEY = 'starfall.space', JUMP_OTHER = 'o'; // O lies under the right hand and is the same letter on every keyboard we know
let SPACE_IS = localStorage.getItem(SPACE_KEY) === 'strike' ? 'strike' : 'jump';
const jumpKey = () => (SPACE_IS === 'jump' ? ' ' : JUMP_OTHER), strikeKey = () => (SPACE_IS === 'jump' ? JUMP_OTHER : ' ');
const strikeHeld = () => held(strikeKey()) || AIM.fire;
const strikeCue = () => (SPACE_IS === 'jump' ? 'Click' : K(' ')); // what the "now!" of a fight shows
const strikeWords = (hand = 'Click') => (SPACE_IS === 'jump' ? hand : hand === 'Click' ? 'Click, or press SPACE,' : `${hand} or SPACE`);
const spaceLabel = () => (SPACE_IS === 'jump' ? `Space: jump \u00b7 ${K(JUMP_OTHER)}: strike` : `Space: strike \u00b7 ${K(JUMP_OTHER)}: jump`);
function toggleSpace() { SPACE_IS = SPACE_IS === 'jump' ? 'strike' : 'jump'; localStorage.setItem(SPACE_KEY, SPACE_IS); refreshHelp(); return SPACE_IS; }

// ---------- May one jump here? '' yes; a line: no, and this is why; null: no, and Space has a job of its own here ----------
const inAir = p => !!(p && p.air);
function jumpRefused() {
  const p = G.player; if (!p || G.kart || CV.fly || CV.hold || MN.carry || matchOn() || footballOn() || G.dialogueGrace > 0 || p.hp <= 0 || G.cine || G.dialogue || G.modal) return null;
  if (p.depth >= SWIM_DEPTH || p.dive > 0 || EJ.bell && EJ.bell.near || typeof bkHold === 'function' && G.holdHero === bkHold) return null; // Space dives, pulls the rope of the bell; the picture is being changed
  if (LW.quiet && (p.under || lwQuiet())) return 'Not now, they would hear you.';
  if (G.holdHero) return WALK.on || DRUM.on ? null : typeof blHeartHold === 'function' && G.holdHero === blHeartHold ? '' : typeof blClimbHold === 'function' && G.holdHero === blClimbHold ? 'You need both hands to hold on.' : 'Not now.';
  if (p.over) return 'You need both hands to hold on.';
  if (p.lift > 0.3 && !p.deck) return 'Not up here.';
  return '';
}
function jumpSay(line) { // never silent: a key that does nothing looks broken. Each line once a visit, then only the small sound.
  if (HOP.said === null || HOP.saidWorld !== R.world) { HOP.said = new Set(); HOP.saidWorld = R.world; }
  if (HOP.said.has(line)) { sfx('tick', 0.5); return; } HOP.said.add(line); toast(line, '#ece4d0', 2200, true);
}
function jumpPress() { // the key goes down
  if (moonHop()) return; const no = jumpRefused(); if (no === null) return; if (no) { jumpSay(no); return; }
  HOP.buf = JUMP.memory;
}

// ---------- What is under and in front of the feet ----------
// The top of a solid at a place, metres over the ground; 0 where there is none of it. js/jumptops.js knows the things.
const topThere = (c, x, y, feet) => jumpTopAt(c, x, y, feet);
function topNear(c, J, x, y) { // the nearest good place on top of a thing: [how far outside of it (pixels), x, y, height there]
  const dx = x - c.x, dy = y - c.y; if (J.spot) { const [u, v, o] = J.spot((dx * J.cos + dy * J.sin) / PX, (-dx * J.sin + dy * J.cos) / PX), gx = c.x + (u * J.cos - v * J.sin) * PX, gy = c.y + (u * J.sin + v * J.cos) * PX; return [o * PX, gx, gy, jumpTopAt(c, gx, gy)]; } if (!J.rect) { const l = Math.hypot(dx, dy) || 1, w = c.r * 0.55; return [l - c.r, c.x + dx / l * w, c.y + dy / l * w, J.top]; }
  const u = (dx * J.cos + dy * J.sin) / PX, v = (-dx * J.sin + dy * J.cos) / PX, a = clamp(u, -J.hx * 0.85, J.hx * 0.85), b = clamp(v, -J.hz * 0.5, J.hz * 0.5), gx = c.x + (a * J.cos - b * J.sin) * PX, gy = c.y + (a * J.sin + b * J.cos) * PX, o = Math.hypot(Math.max(0, Math.abs(u) - J.hx), Math.max(0, Math.abs(v) - J.hz)); return [o > 0 ? o * PX : -Math.min(J.hx - Math.abs(u), J.hz - Math.abs(v)) * PX, gx, gy, jumpTopAt(c, gx, gy)];
}
function solidsNear(x, y, f) { const cx = Math.floor(x / COLLIDE_CELL), cy = Math.floor(y / COLLIDE_CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) f(c); if (typeof lowsFor === 'function') lowsFor(x, y, f); /* Earth: js/jumpearth.js */ }
function jumpSupport(p) { // the highest thing the feet can stand on here: not more than an arm's reach above them
  let best = 0, on = null; const high = (p.hop || 0) + (p.air ? JUMP.reach : JUMP.step);
  solidsNear(p.x, p.y, c => { if (Math.abs(p.x - c.x) > c.r + 6 || Math.abs(p.y - c.y) > c.r + 6) return; const h = topThere(c, p.x, p.y, true); if (h > best && h <= high) { best = h; on = c; } });
  HOP.on = on; return best;
}
// Asked by resolveCollision (js/game.js) for the hero only: is this solid under their feet?
function hopOver(p, c) {
  if (!(p.hop > 0.02)) return false; const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, p.r / d), h = topThere(c, p.x + dx * k, p.y + dy * k); // the side of it that you would touch first
  const top = h || topThere(c, c.x, c.y); return top > 0 && p.hop > top - (p.air ? JUMP.reach : JUMP.step);
}
const hopPush = (d, min) => (HOP.soft > 0 ? Math.min(min, d + 210 * HOP.dt) : min); // out of what you came down in: you slide off, you do not jump sideways

// For the small friends (js/buddy.js): what they cannot hop over, and how high they are while they do.
function lowBlocked(x, y, r) { if (!walkable(x, y, r)) return true; let hit = false; solidsNear(x, y, c => { if (!hit && !(c.jump && c.jump.rect) && dist(x, y, c.x, c.y) < c.r + r) { const J = jumpThing(c); hit = !J || lowMost(J) > 1.45; } }); return hit; }
const lowMost = J => (J.most ??= J.g && !J.rect ? Math.max(J.top, ...[...J.g].map(q => parseInt(q, 36) * 0.05 * J.size)) : J.top); // its highest point: a stump with one tall splinter is walked round, not hopped over
function lowIn(x, y, r) { let got = null; solidsNear(x, y, c => { if (!got && !(c.jump && c.jump.rect) && dist(x, y, c.x, c.y) < c.r + r && jumpThing(c)) got = c; }); return got; } // the low thing they are over just now: over it yes, resting on it no
function lowAside(x, y, p) { // a place to rest that lies in a low thing: the nearest free one beside it, rather on your side
  const c = lowIn(x, y, 6); if (!c) return null; let best = null, bd = 1e9; for (let k = 1; k < 4; k++) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, X = c.x + Math.cos(a) * (c.r + 10 * k), Y = c.y + Math.sin(a) * (c.r + 10 * k), d = dist(X, Y, x, y) + 0.4 * dist(X, Y, p.x, p.y); if (d < bd && !blockedAt(X, Y, 7)) { bd = d; best = [X, Y]; } } return best || [p.x, p.y];
}
function lowUnder(b, dt) { // the feet are up before they reach the thing: it looks a seventh of a second ahead of itself. What it only runs past lifts nobody
  let up = 0; const vx = (b.vx || 0) * 0.15, vy = (b.vy || 0) * 0.15, l2 = vx * vx + vy * vy, go = b.speed >= 20 && l2 > 0; solidsNear(b.x, b.y, c => { if (c.jump && c.jump.rect) { const h = c.car || c.ship ? 0 : jumpTopAt(c, b.x, b.y); if (h < 1.5) up = Math.max(up, h); return; }
    const d = dist(b.x, b.y, c.x, c.y) - c.r, k = go ? clamp(((c.x - b.x) * vx + (c.y - b.y) * vy) / l2, 0, 1) : 0; if (d >= 2 && (!go || dist(b.x + vx * k, b.y + vy * k, c.x, c.y) - c.r > 4)) return; const J = jumpThing(c); if (!J || lowMost(J) > 1.45) return;
    up = Math.max(up, d < 2 ? Math.max(jumpTopAt(c, b.x, b.y), J.flat || !go ? 0 : J.top * 0.7) : J.top + 0.1); }); const h = b.hz || 0; return h + clamp(up - h, -5 * dt, 12 * dt);
}

// ---------- One step ----------
function jumpReset(p) { p.hop = 0; p.hopV = 0; p.air = false; Object.assign(HOP, { buf: 0, land: 9, soft: 0, loud: 0, left: 9, cam: 0, dip: 0, dipV: 0, slam: 0, rest: 0, g: null, free: null, check: 0, on: null, from: null, base: 0, clip: null }); }
function jumpUp(p) {
  const wade = p.depth || 0; p.hop = (p.hop || 0) - swimSink(p); p.hopV = JUMP.up * (wade > 0.3 ? 0.85 : 1); p.air = true; p.depth = 0; Object.assign(HOP, { buf: 0, t: 0, cut: false, lead: HOP.lead ^ 1, base: Math.max(0, p.hop), left: 9, soft: 0, slam: 0, passed: 0, clip: null, from: HOP.on });
  if (G.sneak) toggleSneak(false); G.prog.hops = (G.prog.hops || 0) + 1; HOP.kind = wade > 0.08 ? 'water' : jumpGround(p); sfx('hopUp', 1); hopDust(p, 0.45);
}
function jumpStep(dt) { // up and down. Before the hero's own step (updatePlayer).
  const p = G.player; HOP.dt = dt; if (HOP.world !== R.world) { const buf = HOP.buf; HOP.world = R.world; jumpReset(p); HOP.buf = buf; } if (CV.fly || G.kart) { if (p.air || p.hop || HOP.soft || HOP.rest || HOP.loud || HOP.buf) jumpReset(p); return; } /* none of its clocks may stand still for a whole ride: a soft push out of walls would last as long */
  yardStep(dt); floorStep(dt); hopTell(dt); HOP.t += dt; HOP.land += dt; HOP.left += dt; HOP.soft = Math.max(0, HOP.soft - dt); HOP.rest = Math.max(0, HOP.rest - dt); HOP.loud = Math.max(0, HOP.loud - dt);
  const rolling = p.dashT > 0; if (HOP.buf > 0) { const can = !p.air ? !rolling && HOP.rest <= 0 : HOP.left < JUMP.grace; if (can && jumpRefused() === '') jumpUp(p); else if (!rolling && HOP.rest <= 0) HOP.buf -= dt; }
  if (!p.air) { // standing on something: up and down with it, and off its edge
    if (!(p.hop > 0) && !HOP.on) return; const on = HOP.on, top = jumpSupport(p); if (top < p.hop - JUMP.step) { HOP.from = on; p.air = true; p.hopV = 0; HOP.t = 1; HOP.left = 0; HOP.base = p.hop; HOP.soft = 0.4; HOP.slam = 0; } else { p.hop += (top - p.hop) * (1 - Math.exp(-dt * 16)); if (!top && p.hop < 0.02) p.hop = 0; HOP.base = p.hop; return; }
  }
  let v = p.hopV; if (HOP.slam === 2) { if ((HOP.hang -= dt) > 0) v = 0; else v = -JUMP.slam.down; }
  else { if (!HOP.cut && v > 2 && !held(jumpKey())) { v *= JUMP.cut; HOP.cut = true; } v = Math.max(-JUMP.fall, v - (v > 1.6 ? JUMP.rise : v > -1.2 ? JUMP.top : JUMP.down) * dt); }
  p.hop += (v + p.hopV) / 2 * dt; p.hopV = v; slamWait(p, dt);
  const sink = p.hop < 0.3 ? waterDepthAt(p.x, p.y) : 0, floor = sink > 0.02 ? -swimSink({ depth: sink }) : jumpSupport(p);
  if (p.hop < floor && v > 0 && floor > 0) p.hop = floor; else if (p.hop <= floor && v <= 0) jumpLand(p, floor, v, sink);
}
function jumpLand(p, floor, v, sink) {
  const hard = clamp(-v / 13, 0.2, 1), slam = HOP.slam === 2; if (floor > p.hop) HOP.lag = Math.min(0.5, floor - p.hop); /* the last hand's breadth up onto it is drawn quickly, not at once */ p.air = false; p.hopV = 0; p.hop = Math.max(0, floor); if (!(sink > 0.02)) p.depth = 0; HOP.kind = sink > 0.08 ? 'water' : jumpGround(p);
  Object.assign(HOP, { land: 0, hard: slam ? 1 : hard, soft: 0.45, check: 1.2, base: p.hop, slam: slam ? 3 : 0, loud: 0.3, left: 9 }); if (slam || hard > 0.32) { sfx('hopDown', hard); hopDust(p, hard); } HOP.dipV -= 1.1 * hard;
  if (HOP.on && HOP.on.jump && HOP.on.jump.catch) HOP.rest = Math.max(HOP.rest, 0.25); /* a narrow place: a moment to find one's feet, also for those who still hold the key */ if (slam) slamHit(p);
}
function jumpAfter(dt) { // after the hero's own step: the ground may have risen or fallen under a jump, and nobody stays inside something
  const p = G.player, x = p.x / PX, z = p.y / PX, g = hillAt(x, z) + (p.lift || 0); if (HOP.loud > 0) G.noise = Math.max(G.noise || 0, 8 * PX);
  if (p.air && HOP.g !== null && Math.abs(g - HOP.g) < 0.5) { p.hop -= g - HOP.g; HOP.base -= g - HOP.g; } HOP.g = g;
  if (p.air || p.hop > 0 || G.kart || p.over) return; // on the ground now
  if ((HOP.freeT -= dt) <= 0 && HOP.check <= 0) { HOP.freeT = 0.2; if (!blockedAt(p.x, p.y, p.r * 0.6)) HOP.free = [p.x, p.y]; }
  if (HOP.check > 0 && (HOP.check -= dt) < 0.6) { if (!blockedAt(p.x, p.y, p.r * 0.6)) HOP.check = 0; else if (HOP.check <= 0 && HOP.free && dist(p.x, p.y, HOP.free[0], HOP.free[1]) < 6 * PX) { [p.x, p.y] = HOP.free; HOP.back = (HOP.back || 0) + 1; } }
}
{ const was = updatePlayer; updatePlayer = function (dt) { jumpStep(dt); was(dt); jumpAfter(dt); }; }
// Called by updatePlayer where the legs move the hero. vx, vy: where the keys want to go, pixels a second.
function hopMove(p, vx, vy, dt) {
  if (HOP.rest > 0) { vx *= 0.2; vy *= 0.2; }
  if (p.air) { const w = Math.hypot(vx, vy) > 1, k = 1 - Math.exp(-dt * (HOP.slam === 2 ? 9 : w ? JUMP.steer : JUMP.drift)); if (HOP.slam === 2) vx = vy = 0; HOP.vx += (vx - HOP.vx) * k; HOP.vy += (vy - HOP.vy) * k; } else { HOP.vx = vx; HOP.vy = vy; } // in the air you steer, but you do not turn on the spot
  if (p.air && !HOP.slam) hopHelp(p, dt); p.x += HOP.vx * dt; p.y += HOP.vy * dt;
}
// Coming down close beside the top of a stone or a crate you are drawn onto it, as if the foot had looked for it. Less of it on Starbreaker. Thin things (walls, posts) draw nobody, nor does what you have just left. What everybody wants to stand on (J.catch: the big letters) helps from the first moment: whoever jumps from close by does not sail over it.
function hopHelp(p, dt) {
  const far = (JUMP.help[G.prog.difficulty] ?? 0.75) * PX, up = Math.max(0, p.hopV), early = up >= 1, a = Math.max(0, up - 1.6), b = Math.min(up, 1.6), rise = a / JUMP.rise + b / JUMP.top, high = p.hop + a * (up + 1.6) / 2 / JUMP.rise + b * b / 2 / JUMP.top; let best = null, bd = 1e9; if (early && !LOWS.near.some(q => q.jump && q.jump.catch)) return; const lx = p.x + HOP.vx * 0.3, ly = p.y + HOP.vy * 0.3;
  for (const [x, y] of [[p.x, p.y], [lx, ly]]) solidsNear(x, y, c => { if (c.r < 0.3 * PX || c === HOP.from) return; const J = jumpThing(c); if (!J || J.sharp || J.loose || J.top < 0.2 || early && !J.catch) return; if (!J.rect && J.top > p.hop + JUMP.reach) return; const when = top => { const h = Math.max(0, (J.catch ? high : p.hop) - top), v = Math.max(0, -p.hopV); return (Math.sqrt(v * v + 2 * JUMP.down * h) - v) / JUMP.down + 0.03 + (J.catch ? rise : 0); }; let t = when(J.top), q = topNear(c, J, p.x + HOP.vx * t, p.y + HOP.vy * t); if (J.rect) { t = when(q[3]); q = topNear(c, J, p.x + HOP.vx * t, p.y + HOP.vy * t); } if (J.catch && q[0] > -0.12 * PX) for (const f of [0.8, 0.6, 0.4, 0.2]) { const w = topNear(c, J, p.x + HOP.vx * t * f, p.y + HOP.vy * t * f); w[0] = Math.max(0, w[0]); if (w[0] < q[0] - 2) q = w; } if (t > (J.catch ? 0.75 : 0.5) || !(q[3] > 0.2) || q[3] > (J.catch ? high : p.hop) + JUMP.reach || J.rect && HOP.vx * (q[1] - p.x) + HOP.vy * (q[2] - p.y) < 0.6 * Math.hypot(HOP.vx, HOP.vy) * Math.hypot(q[1] - p.x, q[2] - p.y) /* who runs along a row of cars does not want onto them */) return; if (q[0] < far && q[0] < bd) { bd = q[0]; best = { c, J, q, t }; } });
  if (!best || bd < (best.J.rect ? -0.12 * PX : -0.25 * best.c.r)) return; const { q: [, gx, gy], t } = best, k = 1 - Math.exp(-dt * 16); HOP.vx += ((gx - p.x) / t - HOP.vx) * k; HOP.vy += ((gy - p.y) / t - HOP.vy) * k; const s = Math.hypot(HOP.vx, HOP.vy), m = PLAYER.speed * 1.25; if (s > m) { HOP.vx *= m / s; HOP.vy *= m / s; }
}

// ---------- In a fight ----------
// A jump clears what runs or lies on the ground: rings of a stomp, burning pools, lava, the low laser grid. Blows, shots, charges and fire from below hit you as before.
const hopClear = (p, h) => (p.hop || 0) > h && (p.air || p.hop > 0.3);
function hopWave(p) { if (!hopClear(p, JUMP.wave)) return false; if (G.time > HOP.passed + 0.3) { HOP.passed = G.time; sfx('hopOver', 1); G.prog.waves = (G.prog.waves || 0) + 1; } return true; } // js/bosses.js: the ring runs through under your feet
// On a rock in the middle of a pack the small ones reach up as far as a tall one does, no farther: the middle of a wide rock is out of their reach. On Stargazer nobody does it: up there one may catch one's breath.
const REACH_UP = 48; // pixels: strikeOf (js/feel.js) of the heavy ones
{ const was = enemyStrike; enemyStrike = function (e, dt, dx, dy, d) {
  const p = G.player, S = !p.air && p.hop > 0.3 && HOP.on && G.prog.difficulty !== 'gentle' ? strikeOf(e.type) : null; if (!S || S.reach >= REACH_UP) return was(e, dt, dx, dy, d);
  const r = S.reach; S.reach = REACH_UP; try { return was(e, dt, dx, dy, d); } finally { S.reach = r; } }; }
function waveSoon(p) { return G.hazards.some(h => h.kind === 'wave' && !h.hit && h.t >= 0 && !h.fading && (d => d > h.r - 20 && d - h.r < h.speed * 0.32 + 14)(dist(h.x, h.y, p.x, p.y))); }
// A fresh press in the air with a blade, spear, axe or hammer: you come down hard. How much it does follows from how long the jump took, so that one who only does this is always slower than one who fights.
const airBlade = w => !isRanged(w) && !unarmed();
function slamWait(p, dt) {
  const w = currentWeapon(); if (!HOP.slam && p.bufAtk > 0 && HOP.t > 0.06 && HOP.left > 1 && airBlade(w) && !matchOn()) { HOP.slam = 1; p.bufAtk = 0; p.atkT = -1; p.fin = false; }
  if (HOP.slam === 1) { p.atkCd = Math.max(p.atkCd || 0, 0.05); if ((p.hop - HOP.base > JUMP.slam.up || p.hopV < 0.5) && !waveSoon(p)) { HOP.slam = 2; HOP.hang = JUMP.slam.hang; autoAim(p, w); sfx('swing', 0.9); } }
  else if (HOP.slam === 2) p.atkCd = Math.max(p.atkCd || 0, 0.05);
}
function strikeRate(w) { const n = comboLength(w), end = Math.max(w.cooldown * 1.3, Math.max(0.36, baseAttackDuration(w) * FEEL.finisher.slow) + 0.05); return w.cls === 'hammer' ? 1 / w.cooldown : (n - 1 + FEEL.finisher.damage) / ((n - 1) * w.cooldown + end); } // blows a second of somebody who simply goes on striking
function slamHit(p) {
  const S = JUMP.slam, w = currentWeapon(), k = Math.min(S.most, S.part * strikeRate(w) * (HOP.t + S.rest)), hit = Object.assign({}, w, { damage: w.damage * k, knockback: Math.max(240, w.knockback || 0), stun: Math.max(S.stun, w.cls === 'hammer' ? w.stun || 0 : 0) }), glow = w.glow || '#ffe0b0';
  p.swingId = (p.swingId || 0) + 1; p.combo = 0; p.comboAt = G.time; HOP.rest = S.rest; p.atkCd = Math.max(p.atkCd || 0, S.rest); p.dashCd = Math.max(p.dashCd || 0, S.rest * 0.8); let n = 0; HOP.dealt = k;
  const L = G.enemies.filter(e => !e.dead && !(e.spawnT > 0) && dist(p.x, p.y, e.x, e.y) <= S.r * PX + e.r).sort((a, b) => dist(p.x, p.y, a.x, a.y) - a.r - dist(p.x, p.y, b.x, b.y) + b.r), less = Object.assign({}, hit, { damage: hit.damage * S.other });
  for (const e of L) { const d = dist(p.x, p.y, e.x, e.y); damageEnemy(e, n ? less : hit, (e.x - p.x) / (d || 1), (e.y - p.y) / (d || 1), true); n++; }
  const cx = p.x + Math.cos(p.angle) * 26, cy = p.y + Math.sin(p.angle) * 26; R.rings.push({ x: cx, y: cy, r: 6, max: S.r * PX, life: 0.26, color: glow }); sparks(cx, cy, glow, n ? 16 : 9, 0.15, 0, 0, 1); shakeCamera(n ? 9 : 5); sfx('thump', 0.7); if (n) stopTime(0.045);
}

// ---------- The ground: dust and sounds ----------
function jumpGround(p) {
  const id = G.planet && G.planet.id; if (p.hop > 0.05 && HOP.on) return /crate|barrel|bench|table|cart/.test((HOP.on.low && HOP.on.low[0]) || HOP.on.what || '') ? 'wood' : 'stone';
  if (p.depth > 0.08) return 'water'; if (id === 'glacius') return typeof inHallNow === 'function' && inHallNow() || p.under ? 'stone' : onIce(p.x, p.y) ? 'ice' : 'snow';
  if (id === 'kesh') return p.deck ? 'wood' : 'sand'; if (id === 'pyra') return 'ash'; if (LAND.layout && LAND.layout.city) return 'stone';
  const k = groundKind(p); return k === 'grass' && id === 'verdant' ? 'mud' : k;
}
const HOP_DUST = { grass: ['#8d8a62', 4], mud: ['#5c523c', 5], sand: ['#d8b98a', 9], snow: ['#eef4fb', 9], ice: ['#dcecf8', 4], stone: ['#a8a092', 5], wood: ['#c8b090', 3], ash: ['#6a605a', 8], water: ['#dff4ff', 9] };
function hopDust(p, k) { // low, sideways and little: it says what one lands on
  const [c, n] = HOP_DUST[HOP.kind] || HOP_DUST.grass, top = Math.max(0, p.hop) + 0.06; for (let i = 0; i < Math.round(n * k) + 1; i++) puff(p.x + rand(-9, 9), p.y + rand(-9, 9), c, top);
  if (HOP.kind === 'water') { R.rings.push({ x: p.x, y: p.y, r: 4, max: 30 + 34 * k, life: 0.6, color: '#bfe8ff' }); if (k > 0.4) burst(p.x, p.y, '#dff4ff', 8, 0.1); } else if (k > 0.75) burst(p.x, p.y, c, 5, 0.08);
}
const HOP_FEET = {
  grass: v => { noise(0.12, 0.17 * v, 'bandpass', 1900, 600); noise(0.05, 0.1 * v, 'highpass', 3500, 2500, 0.02); }, mud: v => { noise(0.14, 0.24 * v, 'lowpass', 900, 220); noise(0.1, 0.09 * v, 'bandpass', 500, 1300, 0.05); },
  sand: v => noise(0.2, 0.24 * v, 'lowpass', 2100, 380), ash: v => { noise(0.18, 0.2 * v, 'lowpass', 1700, 300); noise(0.08, 0.08 * v, 'highpass', 3000, 2000, 0.03); },
  snow: v => { noise(0.07, 0.26 * v, 'bandpass', 2700, 1200); noise(0.1, 0.18 * v, 'bandpass', 1700, 700, 0.045); }, ice: v => { noise(0.05, 0.16 * v, 'highpass', 2600, 4200); tone('sine', 900, 620, 0.09, 0.05 * v); },
  stone: v => { noise(0.05, 0.24 * v, 'bandpass', 1300, 500); sample('stone2', 0.16 * v, 1.25); }, wood: v => { tone('triangle', 175, 92, 0.13, 0.26 * v); noise(0.05, 0.2 * v, 'lowpass', 1400, 400); }, water: v => { noise(0.22, 0.3 * v, 'lowpass', 2400, 350); noise(0.16, 0.14 * v, 'highpass', 2200, 3800, 0.04); },
};
SFX.hopUp = v => { (HOP_FEET[HOP.kind] || HOP_FEET.grass)(0.55 * v); noise(0.19, 0.15 * v, 'bandpass', 420, 1250, 0.02); }; // the push of the foot, then the cloth
SFX.hopDown = v => { (HOP_FEET[HOP.kind] || HOP_FEET.grass)(0.5 + 0.7 * v); tone('sine', 104, 42, 0.13 + 0.08 * v, 0.42 * v); };
SFX.hopOver = v => { noise(0.3, 0.3 * v, 'bandpass', 380, 1500); };

// ---------- The body (js/render3d.js asks, once a picture) ----------
// The legs come from the running clip, held at the widest stride, and go into it from wherever the stride was; the rest is laid over it.
function hopClip(st, u, speed) {
  const p = G.player; if (!p.air || p.hop < -0.2 && p.hopV < 0) { HOP.clip = null; return; } const a = u.anim, run = speed / (u.scale || 1) > 2.3;
  if (!HOP.clip) { const same = run && a && a.base && a.base.name === 'Sprint_Loop', t0 = same ? (a.t / a.base.duration) % 1 : HOP.lead ? 0.12 : 0.62, to = t0 <= 0.12 ? 0.12 : t0 <= 0.62 ? 0.62 : 1.12; HOP.clip = { run, t0, to, t: 0, side: to === 0.62 ? 0 : 1 }; }
  const C = HOP.clip; C.t += R.ldt || 0; if (C.run) { st.clip = 'Sprint_Loop'; st.clipT = (C.t0 + (C.to - C.t0) * (1 - Math.exp(-C.t * 20))) % 1; } else st.clip = 'Idle_Loop';
}
const hopBone = (u, id) => { const i = u.base && u.base.ids ? u.base.ids.indexOf(id) : -1; return i < 0 ? null : u.bones[i]; };
const HOP_X = new THREE.Vector3(), HOP_F = new THREE.Vector3();
function hopBody(m) {
  const p = G.player, u = m.userData; if (!u.bones || !p) return; HOP.show = clamp((HOP.show || 0) + (p.air ? 1 : -1) * (R.ldt || 0) / (p.air ? 0.07 : 0.1), 0, 1); const k = HOP.show; if (k <= 0) return;
  const v = p.air ? p.hopV : -6, up = clamp(v / JUMP.up, 0, 1), dn = clamp(-v / 7, 0, 1), mid = 1 - Math.max(up, dn), run = HOP.clip && HOP.clip.run ? 1 : 0, side = HOP.clip ? HOP.clip.side : 1, slam = HOP.slam === 2 ? 1 : 0;
  m.updateMatrixWorld(true); HOP_X.set(1, 0, 0).transformDirection(m.matrixWorld); HOP_F.set(0, 0, 1).transformDirection(m.matrixWorld);
  const bend = (id, a) => { const b = hopBone(u, id); if (b && Math.abs(a) > 0.004) turnBone(b, HOP_X, a * k); }, out = (id, a) => { const b = hopBone(u, id); if (b && Math.abs(a) > 0.004) turnBone(b, HOP_F, a * k); };
  bend('spine', (-0.05 * up + 0.10 * mid + 0.16 * dn + 0.3 * slam)); bend('spine1', 0.05 * mid + 0.08 * dn + 0.15 * slam); bend('head', -0.12 * dn - 0.1 * slam);
  for (const s of ['R', 'L']) { const first = (s === 'R') === !!side, g = first ? 1 : 0, w = run ? 0.35 : 1;
    bend('upLeg' + s, -(up * (g ? 0.75 : 0.1) + mid * (g ? 1.05 : 0.7) + dn * (g ? 0.55 : 0.35)) * w - 0.35 * slam); bend('leg' + s, (up * (g ? 1.05 : 0.25) + mid * (g ? 1.5 : 1.25) + dn * (g ? 0.6 : 0.5)) * w + 0.5 * slam); bend('foot' + s, (up * 0.55 + mid * 0.2 - dn * 0.12) * (run ? 0.6 : 1));
    const q = s === 'R' ? -1 : 1; out('arm' + s, q * (0.22 * up + 0.5 * mid + 0.62 * dn)); bend('arm' + s, -0.45 * up - 0.15 * mid); }
}
function hopKnees() { // the landing goes into the knees: down in a twentieth of a second, up again in a quarter
  const t = HOP.land, long = HOP.slam === 3 ? 0.34 : 0.24; if (G.player.air || t > long + 0.05) { if (t > 0.5 && HOP.slam === 3) HOP.slam = 0; return 0; } return HOP.hard * (HOP.slam === 3 ? 1.15 : 0.72) * (t < 0.05 ? t / 0.05 : 1 - easeIO((t - 0.05) / long));
}
// The spear in the strike from above: both hands high, the point down; then in the ground before you.
{ const was = holdSpear; holdSpear = function (model, weapon, w, ext, mood) {
  const down = HOP.slam === 2 ? 0 : HOP.slam === 3 && HOP.land < 0.3 ? 1 : -1; if (down < 0 || model !== R.hero || firstPerson()) return was(model, weapon, w, ext, mood);
  const u = model.userData, k = down ? 1 : clamp(1 - HOP.hang / JUMP.slam.hang, 0, 1); model.updateMatrixWorld(true); const sy = model.worldToLocal(gripBones(u, 'R').arm.getWorldPosition(gA)).y;
  gP.set(-0.10, down ? sy - 0.30 : sy + 0.34 * k, down ? 0.42 : 0.20); gDir.set(0.03, down ? -0.86 : mix(0.2, -0.80, k), down ? 0.50 : 0.60).normalize(); const len = spearGeometry(w, 0).length / PX + 0.15, s = down ? Math.min(len * 0.72, (gP.y + 0.05) / Math.max(0.3, -gDir.y)) : len * 0.62;
  weapon.position.copy(gP).addScaledVector(gDir, s); weapon.quaternion.setFromUnitVectors(AXIS_Z, gDir); gTip.copy(gP).addScaledVector(gDir, 0.4); const P = model.localToWorld(gP), T = model.localToWorld(gTip), D = gDir.transformDirection(model.matrixWorld); holdShaft(u, 'R', P, D); holdShaft(u, 'L', T, D, 1);
}; }
function hopArms(st) { if (HOP.slam === 2) { st.upper = 'Sword_Attack'; st.upperT = 0.16; } else if (HOP.slam === 3 && HOP.land < 0.3) { st.upper = 'Sword_Attack'; st.upperT = 0.34 + Math.min(1, HOP.land / 0.12) * 0.22; } } // blades, axes, hammers

// ---------- The camera: a third of the way and slowly. Through the eyes it goes all the way with you, or the picture would lie. ----------
function hopEye(first, rd) {
  const p = G.player, h = p.hop || 0; HOP.dipV += (-HOP.dip * 210 - HOP.dipV * 22) * Math.min(rd, 0.033); HOP.dip = clamp(HOP.dip + HOP.dipV * Math.min(rd, 0.033), -0.14, 0.05);
  const to = p.air ? HOP.base + (h - HOP.base) * 0.33 : h; HOP.cam += (to - HOP.cam) * (1 - Math.exp(-rd * 7)); return first ? h - (p.air ? 0 : HOP.lag) + HOP.dip : HOP.cam + HOP.dip * 0.35;
}
const hopShown = p => { HOP.lag *= Math.exp(-(R.ldt || 0) * 20); return p.hop ? p.hop - (p.air ? 0 : HOP.lag) : 0; };
// A soft dark spot under you while you are up: it says where you will come down, also where the sun throws no shadow.
function hopSpot(p) {
  const on = !!p && (p.air || p.hop > 0.05 && HOP.land < 0.1) && !G.cine && R.hero && R.hero.visible && !firstPerson(); let m = HOP.spot; if (!on) { if (m) m.visible = false; return; }
  if (!m || m.parent !== R.scene) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    if (!HOP.spotMat) HOP.spotMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m = HOP.spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), HOP.spotMat); m.renderOrder = 2; R.scene.add(m); }
  const h = Math.max(0, p.hop), low = jumpSupportQuiet(p), up = Math.max(0, h - low); m.visible = up > 0.04; m.position.set(p.x / PX, (p.lift || 0) + low + 0.035, p.y / PX); m.scale.setScalar(0.95 + up * 0.25); HOP.spotMat.opacity = clamp(up * 2.2, 0, 0.6) * (1 - 0.25 * Math.min(1, up));
}
function jumpSupportQuiet(p) { const on = HOP.on, h = jumpSupport(p); HOP.on = on; return h; }
