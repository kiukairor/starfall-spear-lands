// blight.js : THE BLIGHT, the one fight of Verdant. Black ink that has eaten the grove tears itself out of the Queen and stands up in her shape.
// Here are its rules; how it looks and sounds is in js/blightfx.js. One law holds in all of it: BLACK HURTS, COLOUR HOLDS AND SHELTERS.
//   1 light   its legs fall where you were. A leg that comes down in colour turns to paint and sticks: strike it. X calls the next guardian's blow.
//   2 climb   the moss-back stands on one leg; you run up it, into the storm.
//   3 heart   inside the ink nothing makes a sound. Five colours lie on black water. Then one blow.
// The ground of the grove is its life: BLIGHT.paint (0..1) is what it has lost, and just as much of the ground has its colour back.
//   blightStart({ x, z, side, friends, done })   side: direction from the middle of the grove to the hero     startBlight({ at, friends }, done) is the same
//   stepBlight(dt), viewBlight(dt)                every step, every picture (for 16 seconds after done as well)
//   blightRunning(), BLIGHT.on, BLIGHT.act (0 it rises, 1, 2, 3), blightSkip() (one act further), blightStop() (gone at once)
//   blightWhistle(auto)                           X in the fight: true when it was used
const BLIGHT = { on: false, act: 0, paint: 0, patches: [], pools: [], drops: [], legs: [], wounds: [], after: 0 };
const BL_LEVEL = { //      gentle, explorer, breaker
  pull:   [5.5, 2.4, 1.2],   // a leg that comes down this near to wet colour is drawn into it (metres)
  stick:  [9, 6.2, 4.6],     // how long colour holds a leg (seconds)
  hits:   [2, 4, 5],         // blows until it tears
  gap:    [3.4, 2.2, 1.3],   // rest between two attacks
  self:   [3.5, 10, 1e9],    // a guardian does not wait longer than this for your whistle; on the hardest level it waits for ever: there you win with light, with your feet and with your friends, or not at all
  rest:   [6, 7.5, 8],       // between two guardians
  need:   [0.36, 0.42, 0.47],// so much of the grove must be back before the moss-back can bring it down
  tell:   [1.05, 1, 1],      // times tellTime()
  sweep:  [0.6, 0.85, 1.1],  // a leg along the ground (radians a second)
  drops:  [4, 7, 10],
  keep:   [1, 1, 0.5],       // of what you won in this act, after a fall
  climb:  [3.1, 2.7, 2.6],   // up its leg (metres a second)
  knot:   [2, 3, 5],
  swing:  [5.4, 4.2, 2.8],   // the other leg goes to and fro (seconds)
  beat:   [4.4, 3.3, 2.5],   // of the heart
  shelter:[1.5, 1.15, 0.95], // how far a colour on the black water reaches
};
const blv = k => BL_LEVEL[k][clamp(greenLevel(), 0, 2)];
// Stargazer and Explorer: nobody stays stuck. From the third fall on nothing that was won is lost again, every warning is longer, every blow lighter, and the guardians come sooner; a little more with each fall. Starbreaker gives nothing away: there you are told what you are missing, and offered an easier level.
const blMercy = () => (greenLevel() === 2 ? 0 : clamp(BLIGHT.falls - 2, 0, 4)), blKeep = () => (blMercy() ? 1 : blv('keep'));
const BL_KINDS = ['cub', 'lizard', 'drone', 'spore', 'moss'], BL_HUES = ['#2f6cff', '#ff8426', '#ffc93c', '#d77fe0', '#4fb84a']; // the Silent Ones' red is the rose of a flower here: a red pool would look like blood
const BL_SHARE = { friend: 0.08, tear: 0.0475, face: 0.01, light: 0.24, climb: 0.9 }; // guardians 5 x 8 % · the hero's part of act 1 at most 24 % · 90 % at the top of the climb · the last tenth is the hero's
const BL_SAYS = { V42: ['aria', 'Whistle. Each of them has one blow of colour in it.'], V56: ['aria', 'They have done what they can. The rest is yours.'] };
const BL_S = 2.4; // it has the Queen's shape, so many times her size
const BL_ROOM = 16.4, BL_SITES = 44, BL_GROUND = 20.5; // metres: how far you can go from the middle · how many patches the ground has · how far they reach
const BL_SCRIPT = [['stab', 'stab', 'rain'], ['sweep', 'stab', 'stab'], ['rain', 'stab', 'sweep'], ['lean', 'stab', 'rain'], ['cry', 'stab', 'lean', 'sweep', 'rain']];

// Places. The Blight stands at B and looks along f, at the hero; fwd and lat are metres in front of it and to its left.
const blAt = (fwd, lat) => ({ x: BLIGHT.B.x + BLIGHT.f.x * fwd + BLIGHT.f.z * lat, z: BLIGHT.B.z + BLIGHT.f.z * fwd - BLIGHT.f.x * lat });
const blLocal = (x, z) => { const dx = x - BLIGHT.B.x, dz = z - BLIGHT.B.z; return { fwd: dx * BLIGHT.f.x + dz * BLIGHT.f.z, lat: dx * BLIGHT.f.z - dz * BLIGHT.f.x }; };
function blInside(q, room = BL_ROOM) { const A = BLIGHT.at, d = Math.hypot(q.x - A.x, q.z - A.z); if (d > room) { q.x = A.x + (q.x - A.x) / d * room; q.z = A.z + (q.z - A.z) / d * room; } return q; }
const blS = fn => { if (typeof gfS === 'function') gfS(fn); };
const blFx = (name, ...a) => { const f = typeof BLFX === 'object' && BLFX[name]; if (f) return f(...a); };

function blightStart(o) {
  const at = o.at || o, side = o.side ?? Math.atan2(greenHero().z - at.z, greenHero().x - at.x), F = o.friends || {}, of = k => (Array.isArray(F) ? F.filter(b => b && b.kind === k) : [].concat(F[k + 's'] || F[k] || [])), f = { x: Math.cos(side), z: Math.sin(side) };
  blightStop(); const some = (a, b) => (a.length ? a : [].concat(b || []).filter(Boolean));
  Object.assign(BLIGHT, { on: true, act: 0, t: 0, actT: 0, paint: 0, by: { hero: 0, friend: 0 }, at: { x: at.x, z: at.z }, side, f, B: { x: at.x - f.x * 6, z: at.z - f.z * 6 }, done: o.done, world: R.world, rise: 0, patches: [], pools: [], drops: [], wounds: [], legs: [], move: null, moveT: 0, wait: 2.4, calls: 0, callT: 4.5, ready: 0, idle: 0, script: 0, slow: 0, blind: 0, face: 0, faceHits: 0, faceMade: 0, fear: 0, light: 0, green: null, down: null, falls: 0, swing: G.player.swingId || 0, said: {}, C: null, H: null, blow: null, after: 0, marks: {},
    fr: { cub: some(of('cub'), GREEN.cub)[0], lizards: some(of('lizard'), GREEN.lizards), drones: some(of('drone'), GREEN.drones), spores: some(of('spore'), GREEN.spores), moss: some(of('moss'), GREEN.moss)[0] } });
  const rnd = seededRandom(77); BLIGHT.sites = Array.from({ length: BL_SITES }, (_, i) => { const r = BL_GROUND * Math.sqrt((i + 0.5) / BL_SITES), a = i * 2.39996; return { x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r, r: BL_GROUND / Math.sqrt(BL_SITES) * (1.05 + rnd() * 0.4), open: false }; });
  for (const s of [1, -1]) { const q = blAt(6.5, s * 5.5); BLIGHT.legs.push({ side: s, x: q.x, z: q.z, y: 3.2, mode: 'hang', t: 0, tx: q.x, tz: q.z, hits: 0, hue: -1, left: 0, worth: 1 }); }
  const p = G.player; p.hp = maxHp(); p.invuln = Math.max(p.invuln, 1); if (typeof handsTied === 'function') handsTied(false); if (typeof smallScreen === 'function') smallScreen('fight'); blPosts(); blFx('start');
  const go = () => { if (!BLIGHT.on || BLIGHT.act) return; BLIGHT.rise = 1; blAct(1); }; if (!blFx('riseFilm', go)) go();
}
function startBlight(o, done) { blightStart({ at: o.at || o, side: o.side, friends: o.friends, done: done || o.done }); }
const blightRunning = () => BLIGHT.on;
function blAct(n) { document.body.dataset.blight = n; BLIGHT.act = n; BLIGHT.actT = 0; BLIGHT.won = 0; BLIGHT.marks[n] = BLIGHT.t; blFx('act', n); }
function blightStop() {
  const was = BLIGHT.on || BLIGHT.after > 0; if (G.holdHero === blClimbHold || G.holdHero === blHeartHold) { G.holdHero = null; const p = G.player; p.lift = 0; p.over = false; } Object.assign(BLIGHT, { on: false, act: 0, after: 0, down: null }); document.body.dataset.blight = ''; if (was) blFx('stop'); blFriendsFree();
}
const stopBlight = () => blightStop();

// ---------- Paint: its life ----------
// share: part of the whole grove; from: who did it; x, z: where the colour goes first; hue: one of the five
function blPaint(share, from, x, z, hue) {
  const B = BLIGHT; share = Math.min(share, 1 - B.paint); if (share <= 0) return 0; B.paint += share; B.by[from] += share; B.won += share; const n = Math.round(B.paint * BL_SITES);
  while (B.patches.length < n) { let best = null, bd = 1e9; for (const s of B.sites) { if (s.open) continue; const d = Math.hypot(s.x - x, s.z - z) + (Math.hypot(s.x - B.B.x, s.z - B.B.z) < 5 ? 40 : 0); if (d < bd) { bd = d; best = s; } } if (!best) break; best.open = true; B.patches.push({ x: best.x, z: best.z, r: best.r, hue, born: B.t, k: 0, site: best }); }
  return share;
}
function blUnpaint(to) { const B = BLIGHT, k = B.paint > 0 ? to / B.paint : 0; B.by.hero *= k; B.by.friend *= k; B.paint = to; while (B.patches.length > Math.round(to * BL_SITES)) { const q = B.patches.pop(); q.site.open = false; blFx('swallow', q); } }
const blOnColour = (x, z, more = 0) => BLIGHT.patches.some(q => Math.hypot(q.x - x, q.z - z) < q.r * 0.95 + more) || BLIGHT.pools.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.3 + more);
function blPool(x, z, hue, secs, r = 1.9) { const q = blInside({ x, z }); const o = { x: q.x, z: q.z, r, hue, left: secs, born: BLIGHT.t, k: 0 }; BLIGHT.pools.push(o); blFx('pool', o); return o; }

// ---------- Hurt, and falling ----------
function blHurt(dmg, x, z) {
  const p = G.player, B = BLIGHT; if (B.down || captainSafe() || p.invuln > 0 || p.dashT > 0 || G.modal || G.dialogue || G.cine) return false;
  if (G.shieldT <= 0 && p.hp - hurtAmount(dmg *= 1 - 0.15 * blMercy()) <= 0) { blFall(); return true; } return hurtPlayer(dmg, x * PX, z * PX);
}
function blFall() { // the ink closes over you; the nearest friend pulls you out. What the grove has won stays won (half of it on the hardest level)
  const B = BLIGHT, p = G.player; if (B.down) return; B.falls++; B.down = { t: 0, moved: false }; p.hp = 1; p.invuln = 9; p.atkT = -1; p.dashT = 0; p.kbx = p.kby = 0; G.prog.falls = { step: G.prog.story.step, n: fallsHere() + 1 }; blFx('fall');
}
function blStepDown(dt) {
  const B = BLIGHT, D = B.down, p = G.player; D.t += dt; p.kbx = p.kby = 0; p.atkT = -1; AIM.fire = false; p.bufAtk = 0;
  if (!D.moved && D.t > 1.0) { D.moved = true; p.hp = maxHp(); D.kits = bossKits(B.falls); blCancel(true); B.drops.length = 0;
    if (B.act === 1) { const keep = blKeep(); if (keep < 1 && B.won > 0) { const lose = B.won * (1 - keep); B.won -= lose; blUnpaint(B.paint - lose); } const q = blInside(blAt(19, 0), BL_ROOM - 1.2), c = greenClear(q.x, q.z, 0.5); p.x = c.x * PX; p.y = c.z * PX; p.angle = Math.atan2(B.B.z - c.z, B.B.x - c.x); B.wait = 3; B.callT = Math.min(B.callT, 3); if (R.cam) { R.cam.yaw = p.angle; R.cam.ready = false; } }
    else if (B.act === 2) { const C = B.C; C.again = C.fell === C.from ? (C.again || 1) + 1 : 1; C.fell = C.from; C.idle = 0; C.s = C.from; C.w = 0; C.back = 0; for (const o of C.list) { if (o.s > C.from) o.hits = o.kind === 'knot' ? 0 : o.hits; if (o.kind === 'swing') o.t = Math.random() * blv('swing'); } if (blKeep() < 1) { const lose = Math.max(0, B.paint - C.paint0) * 0.5; C.lost = (C.lost || 0) + lose; blUnpaint(B.paint - lose); } }
    else if (B.act === 3) { const H = B.H; blHeartTo(H, H.got ? H.lights[H.got - 1] : null); } }
  if (D.moved && !D.seen && D.t > 1.25) { D.seen = true; blFx('getUp'); }
  if (D.t > 2.1) { B.down = null; p.invuln = 1.6; const n = B.falls, tried = B.tried; B.tried = null; if (n >= 3 && greenLevel() > 0 && n % 3 === 0 && typeof showModal === 'function') { showModal('You are down', `Your friends pull you out of the ink${D.kits || ''}. This is a hard one. You can make it easier.`, 'Get up', () => { if (blightRunning()) blHint(tried); }); if (typeof offerEasier === 'function') offerEasier(); } else if (n >= 3) blHint(tried); }
}
// After the third fall: one line about what was used least in the last try.
function blHint(tried) {
  const B = BLIGHT, T = tried || { light: 0, dodge: 0, friend: 0 }, id = `blight_h${B.falls}`; if (typeof lesson !== 'function') return; if (B.act === 2) return lesson(id, `Wait until its leg has swung past, then ${K('w')}`, 6); if (B.act === 3) return lesson(id, 'Stand in the light while the heart beats', 6);
  const least = [['friend', T.friend * 1.4], ['light', T.light], ['dodge', T.dodge * 0.5]].sort((a, b) => a[1] - b[1])[0][0];
  lesson(id, least === 'friend' ? `${K('x')} calls the next guardian` : least === 'light' ? 'Lead its feet into the colour, then strike' : `Out of the shadow before it falls: ${K('shift')}`, 6);
}
const blTry = k => { const T = BLIGHT.tried || (BLIGHT.tried = { light: 0, dodge: 0, friend: 0 }); T[k]++; };

// ---------- Act 1: light ----------
const blHeld = () => BLIGHT.legs.some(L => L.mode === 'caught'); // some leg is stuck in colour
const blPace = () => (BLIGHT.slow > 0 ? 0.42 : 1); // the drums hold its heart back
const blTell = () => tellTime() * blv('tell') * (1 + 0.16 * blMercy());
function blLeg(L, mode, o) { L.mode = mode; L.t = 0; if (o) Object.assign(L, o); }
function blCancel(all) { const B = BLIGHT; for (const L of B.legs) if (all || L.mode !== 'caught') { if (L.mode !== 'hang') blLeg(L, 'lift'); L.pin = -1; } B.move = null; if (all) { B.face = 0; B.slow = 0; B.blind = 0; } }
function blNear(L) { return L; }
// One leg: raised over you, its shadow with you; the shadow stops; it falls.
function blStab(L, o = {}) { blLeg(L, 'aim', Object.assign({ follow: 1.15, tell: Math.max(0.85, 0.96 * blTell()), pin: -1, lure: null, dx: 0, dz: 0, worth: 1, hold: 1.15 }, o)); blFx('raise', L); }
function blStepLeg(L, dt0) {
  const B = BLIGHT, h = greenHero(), dt = dt0 * (L.mode === 'caught' || L.mode === 'down' ? 1 : blPace()); L.t += dt;
  if (L.mode === 'hang') { const q = blAt(6.6 + Math.sin(B.t * 0.5 + L.side) * 0.6, L.side * (5.6 + Math.sin(B.t * 0.37) * 0.5)); L.x = damp(L.x, q.x, 1.6, dt); L.z = damp(L.z, q.z, 1.6, dt); L.y = damp(L.y, 3.4 + Math.sin(B.t * 0.8 + L.side * 2) * 0.5, 1.6, dt); return; }
  if (L.mode === 'aim') { const goal = L.lure || (B.blind > 0 && B.lure) || h, v = goal === h ? 5.6 : 9, lead = goal === h && greenLevel() === 2 ? 0.35 : 0, gx = goal.x + L.dx + (B.vx || 0) * lead, gz = goal.z + L.dz + (B.vz || 0) * lead, d = Math.hypot(gx - L.tx, gz - L.tz), s = Math.min(v * dt, d);
    if (L.t < 0.05) { L.tx = mix(L.x, gx, 0.6); L.tz = mix(L.z, gz, 0.6); } else if (d > 0.01) { L.tx += (gx - L.tx) / d * s; L.tz += (gz - L.tz) / d * s; } const q = blReach({ x: L.tx, z: L.tz }); L.tx = q.x; L.tz = q.z; L.x = damp(L.x, L.tx, 4, dt); L.z = damp(L.z, L.tz, 4, dt); L.y = damp(L.y, 8.5, 2.4, dt);
    if (L.t > L.follow) { let best = null, bd = blv('pull'); for (const w of B.pools) { const e = Math.hypot(w.x - L.tx, w.z - L.tz) - w.r * 0.5; if (e < bd) { bd = e; best = w; } } if (best) { L.tx = best.x; L.tz = best.z; } blLeg(L, 'lock'); blFx('lock', L); } return; }
  if (L.mode === 'lock') { L.x = damp(L.x, L.tx, 6, dt); L.z = damp(L.z, L.tz, 6, dt); L.y = damp(L.y, 11, 2.5, dt); if (L.t >= L.tell) blLeg(L, 'fall', { y0: L.y }); return; }
  if (L.mode === 'fall') { const k = clamp(L.t / 0.15, 0, 1); L.x = L.tx; L.z = L.tz; L.y = L.y0 * (1 - k * k); if (k >= 1) blLand(L); return; }
  if (L.mode === 'down') { L.y = 0; if (L.t > L.hold) blLeg(L, 'lift'); return; }
  if (L.mode === 'caught') { L.y = 0; L.left -= dt; L.shake = damp(L.shake || 0, 0, 5, dt); if (L.left <= 0) blTear(L); return; }
  if (L.mode === 'lift') { L.y = damp(L.y, 6, 2.2, dt); if (L.t > 0.85) blLeg(L, 'hang'); return; }
  if (L.mode === 'lie') { const q = blAt(Math.cos(L.a0) * 12.5, Math.sin(L.a0) * 12.5); L.x = damp(L.x, q.x, 4, dt); L.z = damp(L.z, q.z, 4, dt); L.y = damp(L.y, 0, 4, dt); L.a = L.a0; if (L.t > L.tell) { blLeg(L, 'sweep'); blFx('sweep', L); } return; }
  if (L.mode === 'sweep') { const w = L.a, k = clamp(L.t / 0.35, 0, 1) * clamp((Math.abs(L.a1 - L.a) + 0.12) / 0.3, 0.25, 1); L.a += Math.sign(L.a1 - L.a0) * blv('sweep') * k * dt; const q = blAt(Math.cos(L.a) * 12.5, Math.sin(L.a) * 12.5); L.x = q.x; L.z = q.z; L.y = 0; blSweepHits(w, L.a); if ((L.a1 - L.a) * Math.sign(L.a1 - L.a0) <= 0) blLeg(L, 'down', { hold: 1.3 }); return; }
}
function blReach(q) { blInside(q, BL_ROOM + 0.4); const l = blLocal(q.x, q.z), d = Math.hypot(l.fwd, l.lat); if (d < 3.4) return blAt(l.fwd / (d || 1) * 3.4, l.lat / (d || 1) * 3.4); return q; }
function blLand(L) {
  const B = BLIGHT, h = greenHero(); L.y = 0; const w = B.pools.find(q => Math.hypot(q.x - L.x, q.z - L.z) < q.r + 0.7), hue = L.pin >= 0 ? L.pin : w ? w.hue : -1;
  if (Math.hypot(h.x - L.x, h.z - L.z) < 1.9) blHurt(34, L.x, L.z);
  if (hue >= 0) { if (w) w.left = Math.min(w.left, 0.6); blCatch(L, hue); } else { blLeg(L, 'down', { hold: 1.15 }); blFx('land', L); }
}
function blCatch(L, hue) { if (!(L.pin >= 0)) blTry('light'); blLeg(L, 'caught', { hue, hits: 0, left: blv('stick'), of: Math.max(1, Math.round(blv('hits') * (L.worth < 1 ? 0.75 : 1))), shake: 1 }); L.y = 0; BLIGHT.move = null; blFx('caught', L); if (L.gift) { blPaint(L.gift, 'friend', L.x, L.z, hue); L.gift = 0; } }
// The colour lets go: with a piece of it, as big as your blows made it.
function blTear(L) {
  const B = BLIGHT, k = clamp(L.hits / L.of, 0, 1), room = Math.max(0, BL_SHARE.light - B.light); let v = Math.min(room, BL_SHARE.tear * L.worth * k); if (B.calls > 4) v = Math.min(room, v * 0.75); if (v > 0) { B.light += blPaint(v, 'hero', L.x, L.z, L.hue); B.wounds.push({ leg: L.side, u: rand(0.35, 0.8), hue: L.hue, k: 0, size: k }); }
  blPool(L.x, L.z, L.hue, k >= 1 ? 6 : 3, 1.5); blLeg(L, 'lift'); L.pin = -1; blFx('tear', L, k); B.callT = Math.max(B.callT, blHeld() ? 0 : blv('rest')); B.ready = 0; B.wait = Math.max(B.wait, 1.6);
}
function blSweepHits(a0, a1) { // through it, or under its knee
  const h = greenHero(), l = blLocal(h.x, h.z), r = Math.hypot(l.fwd, l.lat); if (r < 4.9) return; const a = Math.atan2(l.lat, l.fwd), lo = Math.min(a0, a1) - 0.75 / r, hi = Math.max(a0, a1) + 0.75 / r; if (a > lo && a < hi) { const q = blAt(Math.cos(a - Math.sign(a1 - a0) * 0.2) * r, Math.sin(a - Math.sign(a1 - a0) * 0.2) * r); blHurt(26, q.x, q.z); }
}
// Its attacks, one at a time. A leg stuck in colour stops everything else.
const BL_MOVES = {
  stab() { const h = greenHero(), l = blLocal(h.x, h.z), L = BLIGHT.legs.find(q => q.side === (l.lat >= 0 ? 1 : -1)), two = greenLevel() > 0 && BLIGHT.calls >= 3 - greenLevel(); blStab(L); if (two) { const M = BLIGHT.legs.find(q => q !== L); blStab(M, { follow: 1.15 + (greenLevel() === 2 ? 0.55 : 0.9), worth: 1 }); } return () => BLIGHT.legs.every(q => q.mode === 'hang' || q.mode === 'lift' && q.t > 0.5); },
  sweep() { const h = greenHero(), l = blLocal(h.x, h.z), s = l.lat >= 0 ? -1 : 1, L = BLIGHT.legs.find(q => q.side === s); blLeg(L, 'lie', { a0: s * 1.3, a1: -s * 1.2, a: s * 1.3, tell: Math.max(1.1, 1.15 * blTell()) }); blFx('lie', L); return () => L.mode === 'hang' || L.mode === 'lift'; },
  rain() { const B = BLIGHT, n = blv('drops'), t0 = 1.5, tell = Math.max(0.95, 1.05 * blTell()), M = { t: 0, n: 0 }; blFx('rainRise', t0); return dt => { M.t += dt; while (M.n < n && M.t > t0 + M.n * 0.3) { const h = greenHero(), a = Math.random() * TAU, r = M.n % 3 === 0 ? 0 : 2 + Math.random() * 5, q = blReach({ x: h.x + Math.cos(a) * r + (B.vx || 0) * (M.n % 3 ? 0 : 0.3), z: h.z + Math.sin(a) * r + (B.vz || 0) * (M.n % 3 ? 0 : 0.3) }); const o = { x: q.x, z: q.z, t: 0, tell, r: 1.35 }; B.drops.push(o); blFx('drop', o); M.n++; } return M.n >= n && !B.drops.length; }; },
  lean() { // it comes down with all it is, along one line, and then lies there
    const B = BLIGHT, h = greenHero(), M = { t: 0, tell: Math.max(1.6, 1.75 * blTell()), hit: false }, l = blLocal(h.x, h.z); B.lean = { a: clamp(Math.atan2(l.lat, l.fwd), -0.85, 0.85), k: 0, tell: M.tell }; blFx('lean', B.lean); return dt => {
      M.t += dt; const N = B.lean; if (!N) return true; N.t = M.t; if (M.t > M.tell && !M.hit) { N.k = clamp((M.t - M.tell) / 0.38, 0, 1); N.k *= N.k; if (N.k >= 1) { M.hit = true; const q = blFaceAt(); blFx('leanLand', q); const g = greenHero(), w = blLocal(g.x, g.z), u = w.fwd * Math.cos(N.a) + w.lat * Math.sin(N.a), v = Math.abs(-w.fwd * Math.sin(N.a) + w.lat * Math.cos(N.a)); if (v < 2.7 && u < 14.5) blHurt(44, g.x - B.f.x, g.z - B.f.z); B.face = [4.4, 3.4, 2.7][greenLevel()]; B.faceHits = 0; } }
      return M.hit && B.face <= 0; }; },
  cry() { // the forest goes silent; then everything black screams. Stand on colour
    const B = BLIGHT, M = { t: 0, tell: Math.max(2.3, 2.1 * blTell()) }; B.cry = { t: 0, tell: M.tell }; blFx('cry', M.tell); const h = greenHero(); if (greenLevel() === 0 && !blOnColour(h.x, h.z, 3)) blPool(h.x + B.f.x * 1.5, h.z + B.f.z * 1.5, 2, 6, 2.2);
    return dt => { M.t += dt; if (!B.cry) return true; B.cry.t = M.t; if (M.t > M.tell * 0.62 && !B.zapped && typeof zapWith === 'function' && zapWith()) { B.zapped = 1; B.cry = null; B.face = 3; B.faceHits = 0; B.lean = { a: 0, k: 1, soft: 1 }; blFx('zap'); return true; }
      if (M.t < M.tell) return false; const g = greenHero(), safe = blOnColour(g.x, g.z); blFx('cryOut', safe); if (!safe) blHurt(36, B.B.x, B.B.z); B.cry = null; return true; }; },
};
const blFaceAt = () => { const N = BLIGHT.lean || { a: 0 }; return blAt(Math.cos(N.a) * 10.1, Math.sin(N.a) * 10.1); };
function blMoves(dt) {
  const B = BLIGHT; if (B.face > 0 && B.lean && B.lean.k >= 1 && !B.lean.soft) { const c = blFaceAt(), p = G.player, x = p.x / PX - c.x, z = p.y / PX - c.z, d = Math.hypot(x, z); if (d < 2.3) { const e = d < 0.3 ? [B.f.x, B.f.z] : [x / d, z / d], k = Math.min(1, dt * 12), q = blInside({ x: c.x + e[0] * 2.3, z: c.z + e[1] * 2.3 }, 16.4); p.x += (q.x - p.x / PX) * PX * k; p.y += (q.z - p.y / PX) * PX * k; } } // nobody stands inside its face
  if (B.face > 0) { B.face -= dt; if (B.face <= 0) { B.lean = null; blFx('faceUp'); B.wait = Math.max(B.wait, 1.4); } }
  if (B.move) { if (B.move(dt * blPace())) { B.move = null; B.wait = blv('gap'); } return; }
  if (blHeld() || B.face > 0 || B.green || B.fear > 0) return; if ((B.wait -= dt * blPace()) > 0) return;
  const S = BL_SCRIPT[Math.min(B.calls, 4)]; if (B.scriptOf !== B.calls) { B.scriptOf = B.calls; B.script = 0; } const name = S[B.script++ % S.length]; B.last = name; B.move = BL_MOVES[name]();
}
const blNeed = () => blv('need') - Math.max(0, BLIGHT.calls - 6) * 0.03 - blMercy() * 0.02;
// The guardians. X: the next one comes, each with another blow.
function blightWhistle(auto) {
  const B = BLIGHT; if (!B.on || B.act !== 1 || B.down || B.green || G.cine) return false; if (B.callT > 0 || blHeld() || B.face > 0) return false; if (!auto) blTry('friend');
  const all = B.calls >= 4, ready = all && B.paint >= blNeed(); const kind = ready ? 4 : B.calls % 4, gift = all ? 0.0125 : BL_SHARE.friend; B.ready = 0; B.idle = 0; B.auto = !!auto; blFx('call', kind, auto); if (kind === 4) { blGreen(); return true; }
  B.calls++; B.callT = blv('rest'); blCancel(false); B.cry = null; B.lean = null; const h = greenHero(), l = blLocal(h.x, h.z), near = B.legs.find(q => q.side === (l.lat >= 0 ? 1 : -1)), other = B.legs.find(q => q !== near), wait = secs => { B.wait = secs; };
  if (kind === 0) { blStab(near, { follow: 0.75, tell: Math.max(1.0, blTell()), pin: 0, gift }); wait(3); } // the panther: one leg, pinned where it falls
  if (kind === 1) { B.slow = [9, 7.5, 6.5][greenLevel()]; blPaint(gift, 'friend', h.x, h.z, 1); blPool(h.x, h.z, 1, 14, 2.1); wait(0.2); B.scriptOf = -1; blStab(near, { follow: 0.6 }); } // the drums: half its pace, and colour under your feet
  if (kind === 2) { const c = blReach(blInside({ x: h.x - B.f.x * 4.2, z: h.z - B.f.z * 4.2 })); B.blind = 6; B.lure = blPool(c.x, c.z, 2, 9, 2.2); blStab(near, { follow: 0.7, dx: B.f.z * near.side * 1.1, dz: -B.f.x * near.side * 1.1, gift, worth: 0.5 }); blStab(other, { follow: 1.15, dx: B.f.z * other.side * 1.1, dz: -B.f.x * other.side * 1.1, worth: 0.5 }); wait(3); } // the hive: it strikes at the light, not at you
  if (kind === 3) { B.legs.forEach((L, i) => { const q = blReach(blAt(9 + i, L.side * 4.2)); blLeg(L, 'lock', { tx: q.x, tz: q.z, tell: 0.95, pin: 3, gift: i ? 0 : gift, worth: 0.5 }); }); blFx('roots'); wait(3); } // the Silent Ones: roots take both legs
  return true;
}
function blGreen() { const B = BLIGHT; blCancel(true); B.cry = null; B.lean = { a: 0, k: 0, green: 1 }; B.green = { t: 0, hit: false, stage: 0 }; B.wait = 9; }
function blStepGreen(dt) { // the moss-back rams it, it falls; when it wants to rise, one leg stays under the moss-back
  const B = BLIGHT, Q = B.green, h = greenHero(); Q.t += dt;
  if (Q.stage === 0 && Q.t > 1.9) { Q.stage = 1; Q.t = 0; blFx('ram'); }
  if (Q.stage === 1) { B.lean.k = Math.pow(clamp(Q.t / 0.7, 0, 1), 2); const c = blFaceAt(); if (Math.hypot(h.x - c.x, h.z - c.z) < 3.4 && B.lean.k > 0.3) { const p = G.player; p.kbx += B.f.x * 500 * dt * 6; p.kby += B.f.z * 500 * dt * 6; } if (B.lean.k >= 1) { Q.stage = 2; Q.t = 0; B.face = [6, 5, 4.2][greenLevel()]; B.faceHits = 0; blFx('leanLand', c, true); blPaint(BL_SHARE.friend, 'friend', c.x, c.z, 4); } }
  if (Q.stage === 2 && B.face <= 0) { Q.stage = 3; Q.t = 0; const c = blFoot(); B.legs.forEach(L => { if (L.side === 1) blLeg(L, 'held', { tx: c.x, tz: c.z }); }); blFx('bridge'); }
  if (Q.stage === 3) { const L = B.legs.find(q => q.side === 1), c = blFoot(); L.x = damp(L.x, c.x, 5, dt); L.z = damp(L.z, c.z, 5, dt); L.y = damp(L.y, 0, 5, dt); if (Q.t > 1.2 && Math.hypot(h.x - c.x, h.z - c.z) < 2.4) blClimbStart(); else if (Q.t > 9 && greenLevel() === 0 || Q.t > 25) blClimbStart(); }
}
const blFoot = () => blInside(blAt(16.6, 4.2), 13.4);
// What your weapon can reach just now, and whether a swing is new.
function blTargets() { const B = BLIGHT, out = []; for (const L of B.legs) if (L.mode === 'caught' || L.mode === 'down') out.push({ x: L.x, z: L.z, r: 1.3, L }); if (B.face > 0) { const q = blFaceAt(); out.push({ x: q.x, z: q.z, r: 2.6, face: 1 }); } return out; }
function blStrike(targets) { // the target this swing meets, or null
  const p = G.player, B = BLIGHT; if (p.atkT < 0 || p.swingId === B.swing) return null; const w = currentWeapon(), far = isRanged(w), h = { x: p.x / PX, z: p.y / PX }, reach = far ? 13 : meleeReach(w) / PX + 0.35, open = greenLevel() === 0 ? 4 : far ? 0.4 : 1.35; let best = null, bd = 1e9;
  for (const t of targets) { const d = Math.max(0, Math.hypot(t.x - h.x, t.z - h.z) - t.r); if (d > reach) continue; if (d > 1.2 && angleDiff(p.angle, Math.atan2(t.z - h.z, t.x - h.x)) > open) continue; if (d < bd) { bd = d; best = t; } }
  if (best && attackPhase(p, w) < 0.18) { p.angle = Math.atan2(best.z - h.z, best.x - h.x); return null; } B.swing = p.swingId; return best;
}
function blStepLight(dt) {
  const B = BLIGHT, p = G.player, h = greenHero(), k = 1 - Math.exp(-dt * 5); if (B.px !== undefined && dt > 0) { B.vx = mix(B.vx || 0, clamp((h.x - B.px) / dt, -7, 7), k); B.vz = mix(B.vz || 0, clamp((h.z - B.pz) / dt, -7, 7), k); } B.px = h.x; B.pz = h.z;
  { const q = blReachHero(h); if (q) { p.x = q.x * PX; p.y = q.z * PX; } } B.slow = Math.max(0, B.slow - dt); B.blind = Math.max(0, B.blind - dt); if (!B.blind) B.lure = null;
  if (p.dashT > 0 && !B.dashed) blTry('dodge'); B.dashed = p.dashT > 0;
  for (const L of B.legs) blStepLeg(L, dt); blMoves(dt); if (B.green) blStepGreen(dt);
  if (B.act !== 1) return;
  for (let i = B.drops.length - 1; i >= 0; i--) { const o = B.drops[i]; o.t += dt * blPace(); if (o.t >= o.tell) { B.drops.splice(i, 1); blFx('splash', o); if (Math.hypot(h.x - o.x, h.z - o.z) < o.r + 0.15) blHurt(20, o.x, o.z); } }
  const hit = blStrike(blTargets()); if (hit) { if (hit.L) { const L = hit.L; if (L.mode === 'caught') { L.hits++; L.shake = 1; blFx('hit', L, L.hits / L.of); if (L.hits >= L.of) blTear(L); } else { blFx('hit', L, 0); if (B.light < BL_SHARE.light) B.light += blPaint(0.003, 'hero', L.x, L.z, 0); } } else if (hit.face) { B.faceHits++; blFx('hitFace', B.faceHits); if (B.faceHits <= 5 && B.light < BL_SHARE.light) B.light += blPaint(Math.min(BL_SHARE.face * (B.green ? 0.6 : 1), BL_SHARE.light - B.light), 'hero', hit.x, hit.z, Math.floor(Math.random() * 5)); } }
  if (unarmed() && blHeld()) { B.bare = (B.bare || 0) + dt; if (B.bare > 0.8) { B.bare = 0; const L = B.legs.find(q => q.mode === 'caught'); L.hits++; blFx('hit', L, L.hits / L.of); if (L.hits >= L.of) blTear(L); } } // without a weapon the friends do it
  if (!blHeld() && !B.green && B.face <= 0) { B.callT -= dt; if (B.callT <= 0) { if (!B.ready) { B.ready = 1; B.idle = 0; blFx('ready', B.calls >= 4 && B.paint >= blNeed() ? 4 : B.calls % 4); } B.idle += dt; if (Math.floor(B.idle / 9) > Math.floor((B.idle - dt) / 9)) blFx('remind', B.calls >= 4 && B.paint >= blNeed() ? 4 : B.calls % 4); if (B.idle > blv('self') * (1 - 0.2 * blMercy()) || B.fromSkip) blightWhistle(true); } }
  if (B.paint > 0.3 && !B.feared && !B.move && !blHeld() && !B.green && B.face <= 0 && typeof kilnWith === 'function' && kilnWith() && kilnAge() === 3) { B.feared = 1; B.fear = 6.5; blCancel(false); blFx('dragon', 1); } // his fire is the one thing it fears: it covers its face with both legs
  if (B.fear > 0) { B.fear -= dt; const t = 6.5 - B.fear; if (t > 2.2 && !B.guard) { B.guard = 1; B.legs.forEach(L => { const q = blAt(8.2, L.side * 1.7); blLeg(L, 'lock', { tx: q.x, tz: q.z, tell: 0.2, pin: 1, worth: 0.5, gift: 0, y: 5 }); }); } }
}
function blReachHero(h) { const B = BLIGHT, d = Math.hypot(h.x - B.at.x, h.z - B.at.z), l = blLocal(h.x, h.z), r = Math.hypot(l.fwd, l.lat); let q = null; if (d > BL_ROOM) q = blInside({ x: h.x, z: h.z }); if (r < 3.4) q = blAt(l.fwd / (r || 1) * 3.4, l.lat / (r || 1) * 3.4); return q; } // the black round the grove does not let you out, and nobody walks into it

// ---------- Act 2: climb ----------
// Its left leg, stretched under the moss-back like a bridge: foot, ankle, knee, shoulder, back, neck, crown. In front of it, height, to its left, thickness (metres), and where "up" is on its skin.
const BL_WAY = [[16.6, 0.0, 4.2, 0.45, 0.2, 1, 0], [14.4, 1.9, 4.7, 0.75, 0.55, 0.85, 0], [11.0, 4.9, 5.2, 0.95, 0.6, 0.8, 0], [7.2, 8.2, 4.8, 1.05, 0.5, 0.85, 0.05], [3.2, 10.5, 2.9, 1.25, 0.25, 0.95, 0.15], [0.2, 11.6, 1.2, 2.1, -0.1, 0.9, 0.45], [0.7, 13.1, 0.2, 1.45, -0.75, 0.6, 0.2], [1.9, 14.6, 0, 0.95, -0.85, 0.5, 0], [2.7, 15.8, 0, 0.82, -0.6, 0.8, 0], [4.2, 16.1, 0, 0.75, 0, 1, 0], [5.5, 16.05, 0, 0.62, 0.1, 1, 0]];
const blSway = h => { const t = BLIGHT.t, k = h / 16; return { fwd: Math.sin(t * 0.55) * 0.5 * k, lat: Math.sin(t * 0.41 + 1) * 0.75 * k, y: Math.sin(t * 0.73) * 0.2 * k }; };
const blCR = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
let BL_LEN = null; // how long the way is at every sixteenth of a piece
function blWayRaw(u, out) { // out: fwd, height, lat of the skin under your feet, thickness
  const n = BL_WAY.length - 1, i = clamp(Math.floor(u), 0, n - 1), t = clamp(u - i, 0, 1), P = j => BL_WAY[clamp(j, 0, n)], q = blQ; for (let k = 0; k < 7; k++) q[k] = blCR(P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k], t); const l = Math.hypot(q[4], q[5], q[6]) || 1; out[0] = q[0] + q[4] / l * q[3]; out[1] = q[1] + q[5] / l * q[3]; out[2] = q[2] + q[6] / l * q[3]; out[3] = q[3]; out[4] = q[5] / l; return out;
}
const blQ = [0, 0, 0, 0, 0, 0, 0], blA = [0, 0, 0, 0, 0], blB = [0, 0, 0, 0, 0];
function blWayLen() { if (BL_LEN) return BL_LEN; const n = (BL_WAY.length - 1) * 16; BL_LEN = [0]; let a = blWayRaw(0, [0, 0, 0, 0, 0]); for (let i = 1; i <= n; i++) { const b = blWayRaw(i / 16, [0, 0, 0, 0, 0]); BL_LEN.push(BL_LEN[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); a = b; } return BL_LEN; }
const blTop = () => blWayLen()[BL_LEN.length - 1];
function blU(s) { const T = blWayLen(); let i = 0; while (i < T.length - 2 && T[i + 1] < s) i++; return (i + clamp((s - T[i]) / Math.max(1e-4, T[i + 1] - T[i]), 0, 1)) / 16; }
// The point under your feet s metres up the way, w to the side: { x, y (over the ground of the grove), z, a: where the way goes, r }
function blWay(s, w = 0) {
  const q = blWayRaw(blU(s), blA), n = blWayRaw(blU(Math.min(s + 0.6, blTop())), blB), m = blSway(q[1]), g = blAt(q[0] + m.fwd, q[2] + m.lat), far = blAt(n[0] + m.fwd, n[2] + m.lat), a = Math.atan2(far.z - g.z, far.x - g.x), t = clamp(w / q[3], -0.95, 0.95), drop = q[3] * (1 - Math.sqrt(1 - t * t)) * Math.max(0.3, q[4]);
  return { x: g.x - Math.sin(a) * w, z: g.z + Math.cos(a) * w, y: q[1] + m.y - drop, a, r: q[3] };
}
function blClimbStart() {
  const B = BLIGHT, p = G.player, T = blTop(); B.green = null; B.lean = null; B.face = 0; B.move = null; B.drops.length = 0; blAct(2);
  const at = f => f * T; B.C = { s: 0.4, w: 0, best: 0, from: 0.4, paint0: B.paint, back: 0, t: 0, leap: 0, walk: 0, list: [{ kind: 'flow', a: at(0.10), s: at(0.40), side: 1, t: -1.2 }, { kind: 'knot', s: at(0.27), hits: 0 }, { kind: 'swing', s: at(0.42), t: 0 }, { kind: 'knot', s: at(0.56), hits: 0, friend: 1 }, { kind: 'swing', s: at(0.67), t: 1 }, { kind: 'flow', a: at(0.60), s: at(0.80), side: -1, t: 0 }, { kind: 'gust', s: at(0.78), a: at(0.74), t: 0 }, { kind: 'knot', s: at(0.90), hits: 0, last: 1 }] };
  p.hp = greenLevel() === 2 ? Math.max(p.hp, maxHp() * 0.7) : maxHp(); p.dashT = 0; p.kbx = p.kby = 0; G.holdHero = blClimbHold; const L = B.legs.find(q => q.side === 1); blLeg(L, 'held'); blFx('climb');
}
function blHands(dt) { // what js/game.js does for a free hero, while the fight holds them
  const p = G.player, w = currentWeapon(); p.dashCd -= dt; p.atkCd -= dt; p.invuln -= dt; p.kbx = p.kby = 0; if (p.dashT > 0) p.dashT -= dt; G.shieldT = Math.max(0, G.shieldT - dt); if (G.healT > 0) { G.healT -= dt; p.hp = Math.min(maxHp(), p.hp + (GADGETS.nano_heal.heal / GADGETS.nano_heal.duration) * dt); } watchKits(p); mendHero(p, dt);
  if (!unarmed() && (strikeHeld() || p.bufAtk > 0) && p.dashT <= 0 && p.atkCd <= 0 && p.atkT < 0) startAttack(p, w); if (p.atkT >= 0) { p.atkT += dt; if (p.atkT > attackDuration(w)) { p.atkT = -1; p.comboAt = G.time; p.fin = false; } }
}
const blKeys = () => ({ fwd: (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0), side: (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0) });
function blClimbHold(dt) {
  const B = BLIGHT, C = B.C, p = G.player; if (!C || B.act !== 2) return; blHands(dt); C.t += dt; if (B.down) { blClimbPut(C); return; } if (C.leap) { blLeap(dt); return; }
  const K = blKeys(), T = blTop(), gate = C.list.find(o => o.kind === 'knot' && !o.open && o.s > C.s - 0.2), stop = gate ? gate.s - 1.1 : T, still = !K.fwd || G.sneak, calm = greenLevel() === 0; let v = K.fwd * blv('climb') * (p.atkT >= 0 && gate && gate.s - C.s < 2.6 ? 0.45 : 1); if (p.dashT > 0) v = 8.5; if (K.fwd < 0) v *= 0.7;
  if (C.back > 0) { v = -C.back * 5; C.back = Math.max(0, C.back - dt * 2.2); } C.v = v; C.s = clamp(C.s + v * dt, 0.3, stop); C.w = clamp(C.w + K.side * 3.4 * dt, -0.95, 0.95); if (!K.side) C.w = damp(C.w, clamp(C.w, -0.62, 0.62), 2, dt); if (v > 0.2) C.walk += v * dt;
  // Nobody hangs here for ever: after the second fall at the same place, or twelve seconds of trying without a step gained, the moss-back holds the leg aside and tears the threads.
  if (C.s > C.best + 0.02) C.idle = 0; else if (K.fwd > 0 || p.atkT >= 0) C.idle = (C.idle || 0) + dt; const help = C.again >= 2 || C.idle > 12;
  const hurt = (dmg, back) => { const was = p.hp, a = blWay(C.s + 1, C.w); if (blHurt(dmg * 0.8, a.x, a.z) || calm && p.invuln <= 0 && p.dashT <= 0) { C.back = Math.max(C.back, back * (calm ? 0.4 : 1)); p.invuln = Math.max(p.invuln, 0.9); if (was !== p.hp) p.kbx = p.kby = 0; } };
  for (const o of C.list) {
    if (o.kind === 'flow') { if (C.s < o.a - 6 || C.s > o.s + 1) { o.on = false; continue; } o.t += dt; const wait = [2.6, 1.9, 1.35][greenLevel()], tell = Math.max(0.9, blTell()), run = (o.s - o.a) / 9 + 0.5; if (o.t < wait) { o.on = false; continue; } const t = o.t - wait; if (!o.on) { o.on = true; o.side = greenLevel() === 2 || Math.random() < 0.6 ? (C.w >= 0 ? 1 : -1) : -o.side; blFx('flow', o, tell); } o.tell = clamp(t / tell, 0, 1); o.head = o.s - (t - tell) * 9; if (t > tell && t < tell + run && Math.abs(o.head - C.s) < 0.9 && C.w * o.side > -0.12 && p.dashT <= 0) hurt(22, 0.8); if (t > tell + run) { o.t = 0; o.on = false; } } // ink runs down one side: be on the other
    if (o.kind === 'knot' && !o.open) { if (Math.abs(o.s - 1.1 - C.s) < 1.6) { if (C.idle > 12) o.hits = 99; if (o.friend && !o.asked) { o.asked = 1; if (typeof kilnWith === 'function' && kilnWith() && kilnAge() === 3) { o.burn = 1.6; blFx('dragon', 2, o); } else if (typeof zapWith === 'function' && zapWith()) { o.burn = 1.1; blFx('zapKnot', o); } } if (o.burn && (o.burn -= dt) <= 0) o.hits = 99; const q = blWay(o.s, 0), hit = blStrike([{ x: q.x, z: q.z, r: 0.8 }]); if (hit) { o.hits++; blFx('knotHit', o, o.hits / blv('knot')); } if (unarmed() && Math.random() < dt) o.hits++; if (o.hits >= blv('knot')) { o.open = true; C.from = o.s - 0.8; p.hp = Math.max(p.hp, Math.min(maxHp(), p.hp + maxHp() * [0.5, 0.3, 0.15][greenLevel()])); blFx('knotOpen', o); } } } // threads of ink across the way: cut them
    if (o.kind === 'swing') { const P = blv('swing'), was = o.x ?? 0; if (help && C.s > o.s - 3.4 && C.s < o.s + 1.2) { if (!o.held) { o.held = 1; blFx('holdLeg', o); } o.x = damp(o.x ?? 0, was < 0 ? -1.1 : 1.1, 5, dt); o.dx = 0; if (Math.abs(o.x) < 0.3) o.x = 0.3 * (was < 0 ? -1 : 1); continue; } o.held = 0; o.t += dt; o.x = Math.sin(o.t / P * TAU); o.dx = Math.cos(o.t / P * TAU); if (Math.abs(C.s - o.s) < 1.05 && Math.abs(o.x) < 0.2) hurt(34, 1.0); else if (Math.sign(was) !== Math.sign(o.x) && Math.abs(C.s - o.s) < 9) blFx('whoosh', o); } // the other leg goes to and fro across it
    if (o.kind === 'gust' && !o.done) { if (C.s < o.a) continue; o.t += dt; const tell = Math.max(1.4, 1.4 * blTell()); if (!o.on) { o.on = true; blFx('gust', tell); } o.k = o.t < tell ? -o.t / tell : 1; if (o.t > tell && o.t < tell + 1.3) { if (!still && p.dashT <= 0) { C.s = Math.max(C.from, C.s - (calm ? 2.2 : 6.5) * dt); if (!o.hurt && !calm) { o.hurt = 1; hurt(16, 0.6); } } } if (o.t > tell + 1.3) { o.t = 0; o.on = false; o.hurt = 0; o.k = 0; o.n = (o.n || 0) + 1; if (o.n > 1) o.done = true; } } // its wings: keep still, as the panther taught you
  }
  if (C.s > C.best) { C.best = C.s; const want = mix(C.paint0, BL_SHARE.climb, clamp(C.best / (T - 1.2), 0, 1)) - (C.lost || 0), q = blWay(C.s, 0); if (want > B.paint) blPaint(want - B.paint, 'hero', q.x, q.z, Math.floor(C.s) % 5); if (C.lost) C.lost = Math.max(0, C.lost - dt * 0.03); }
  if (C.s >= T - 1.3) { C.leap = 0.001; blFx('leap'); } blClimbPut(C);
}
function blClimbPut(C) { const p = G.player, q = blWay(C.s, C.w); p.x = q.x * PX; p.y = q.z * PX; p.lift = q.y; p.over = true; if (p.atkT < 0) p.angle = lerpAngle(p.angle, q.a, 0.25); p.depth = 0; C.q = q; }
function blLeap(dt) { const B = BLIGHT, C = B.C; C.leap += dt; blClimbPut(C); if (B.paint < BL_SHARE.climb) blPaint(BL_SHARE.climb - B.paint, 'hero', B.at.x, B.at.z, Math.floor(Math.random() * 5)); if (C.leap > 1.7) blHeartStart(); }

// ---------- Act 3: the heart ----------
// Black water without a shore. At its far end the heart, with everything in it that was ever a colour here. Local metres: x to the side, d still to go.
function blHeartStart() {
  const B = BLIGHT, p = G.player; blAct(3); B.H = { x: 0, d: 38, t: 0, beat: 0, wave: null, got: 0, lights: [[-2.6, 31], [2.6, 25], [-2.4, 19], [2.6, 13], [0.2, 7.5]].map(([x, d], i) => ({ x, d, hue: i, k: 0 })), look: 0, near: 0, still: 0 }; p.hp = maxHp(); p.dashT = 0; p.invuln = 1; p.atkT = -1; p.angle = B.side + Math.PI; G.holdHero = blHeartHold; Voice.tell(...BL_SAYS.V56); blFx('heart');
}
function blHeartTo(H, q) { H.x = q ? q.x : 0; H.d = q ? q.d : 38; H.wave = null; H.beat = 0; }
function blHeartHold(dt) {
  const B = BLIGHT, H = B.H, p = G.player; if (!H || B.act !== 3) return; blHands(dt); H.t += dt; p.over = true; if (B.down) return blHeartPut(H); if (B.blow) { p.atkT = Math.min(p.atkT, 0.1); return blHeartPut(H); }
  const K = blKeys(), calm = greenLevel() === 0, next = H.lights[H.got], R0 = blv('shelter'), len = Math.hypot(K.fwd, K.side) || 1; let v = (p.dashT > 0 ? 8 : 3.3) * (p.atkT >= 0 ? 0.4 : 1), mx = K.side / len, md = K.fwd / len;
  const goal = next || { x: 0, d: 1.9 }; if (K.fwd > 0 && !K.side) { const gx = goal.x - H.x, gd = H.d - goal.d, g = Math.hypot(gx, gd); if (g > 0.15 && (calm || gd > 0)) { mx = gx / g; md = Math.max(calm ? -1 : 0, gd / g); } else if (g <= 0.15) { mx = 0; md = next ? 0 : 0; } } // forwards is always towards the light
  H.push = Math.max(0, (H.push || 0) - dt * 2); if (H.push > 0) { mx = 0; md = -1; v = H.push * 7 * (calm ? 0.4 : 1); } H.x = clamp(H.x + mx * v * dt, -7, 7); H.d = clamp(H.d - md * v * dt, 1.8, 40); H.v = Math.hypot(mx, md) * v; if (H.v > 0.2 && !(H.push > 0)) p.angle = lerpAngle(p.angle, B.side + Math.PI + Math.atan2(mx, md) * 1, 0.2);
  const safe = H.lights.some((l, i) => i <= H.got && Math.hypot(l.x - H.x, l.d - H.d) < R0 + 0.1); H.safe = safe; if (next && Math.hypot(next.x - H.x, next.d - H.d) < R0 * 0.8) { H.got++; next.k = 1; p.hp = Math.min(maxHp(), p.hp + maxHp() * 0.2); blFx('colour', next, H.got); if (H.got === 5) { H.wave = null; blFx('stopped'); } }
  if (H.got < 5) { H.beat += dt; const P = blv('beat'); H.pull = clamp((H.beat - P + 0.9) / 0.9, 0, 1); if (H.beat > P) { H.beat = 0; H.wave = { r: 0 }; blFx('beat'); } if (H.wave) { const w = H.wave, was = w.r; w.r += dt * 15; const me = Math.hypot(H.x, H.d); if (was < me && w.r >= me && !safe && p.dashT <= 0 && !hopWave(p)) { H.push = 1; H.dim = 1; if (!calm) blHurt(24, p.x / PX - B.f.x, p.y / PX - B.f.z); p.kbx = p.kby = 0; blFx('washed'); } if (w.r > 46) H.wave = null; } }
  else { H.pull = damp(H.pull || 0, 0, 2, dt); H.still += dt; if (H.d < 4.4) { H.near += dt; const s = p.atkT >= 0 && p.swingId !== B.swing; if (s || H.near > (calm ? 5 : 14) || unarmed() && H.near > 1.5) { B.swing = p.swingId; blTheBlow(); } } }
  if (H.got < 5) B.swing = p.swingId || B.swing; H.dim = Math.max(0, (H.dim || 0) - dt * 0.6); blHeartPut(H);
}
function blHeartPut(H) { const B = BLIGHT, p = G.player, c = Math.cos(B.side), s = Math.sin(B.side); p.lift = BL_DEEP; p.depth = 0; p.x = (B.at.x + c * H.d + s * H.x) * PX; p.y = (B.at.z + s * H.d - c * H.x) * PX; } // high over the grove, in a place that is only drawn while you are in it: js/blightfx.js
const BL_DEEP = 70;

// ---------- The blow, one second of nothing, and the grove belongs to colour again ----------
function blTheBlow() { const B = BLIGHT; B.blow = { t: 0, quiet: 0 }; blFx('blow'); }
function blStepBlow(dt) {
  const B = BLIGHT, W = B.blow, was = W.t; W.t += dt; if (W.t < 0.55) return; if (was < 0.55) { W.quiet = 0; blFx('silence'); } W.quiet += dt; if (W.quiet >= 1.0) blEnd();
}
function blEnd() {
  const B = BLIGHT, p = G.player, c = blInside({ x: B.at.x + B.f.x * 5, z: B.at.z + B.f.z * 5 }), q = greenClear(c.x, c.z, 0.5), done = B.done; blPaint(1, 'hero', B.at.x, B.at.z, 4);
  if (G.holdHero === blHeartHold || G.holdHero === blClimbHold) G.holdHero = null; Object.assign(p, { x: q.x * PX, y: q.z * PX, lift: 0, over: false, kbx: 0, kby: 0, dashT: 0, atkT: -1, hp: maxHp(), invuln: 3, angle: Math.atan2(B.at.z - q.z, B.at.x - q.x) }); B.on = false; document.body.dataset.blight = ''; B.after = 16; B.act = 0; B.C = null; B.H = null; B.blow = null; B.time = B.t; G.prog.falls = null; blFriendsFree(true); if (typeof handsTied === 'function') handsTied(true); if (typeof smallScreen === 'function') smallScreen('verdant'); blFx('end'); B.done = null; if (done) done({ x: B.at.x, z: B.at.z });
}
function blightSkip() { // Captain's mode: one act further; the last blow and the silence are always seen
  const B = BLIGHT; if (!B.on || B.down) return false; if (B.act === 0) { if (G.cine) return false; B.rise = 1; blAct(1); return true; }
  if (B.act === 1) { blCancel(true); if (B.paint < 0.59) { const n = 0.59 - B.paint; blPaint(n * 0.6, 'friend', B.at.x, B.at.z, 1); blPaint(n * 0.4, 'hero', B.at.x + 3, B.at.z, 3); } B.calls = Math.max(4, B.calls); blClimbStart(); return true; }
  if (B.act === 2) { if (B.C.leap) return false; B.C.leap = 0.001; B.C.s = blTop() - 1.2; blFx('leap'); return true; }
  if (B.act === 3 && !B.blow) { const H = B.H; if (H.got < 5) { H.got = 5; H.lights.forEach(l => { l.k = 1; }); H.x = 0; H.d = 4; H.wave = null; blFx('stopped'); } else blTheBlow(); return true; } return false;
}
const skipBlight = () => blightSkip();

// ---------- The friends ----------
function blPosts() { // a wide half circle on your side of the grove
  const B = BLIGHT, F = B.fr, P = B.posts = new Map(), at = (a, r) => { const q = greenClear(B.at.x + Math.cos(B.side + a) * r, B.at.z + Math.sin(B.side + a) * r, 0.35); return { x: q.x, z: q.z }; };
  if (F.moss) P.set(F.moss, at(-1.42, 12.6)); if (F.cub) P.set(F.cub, at(0.42, 11)); F.lizards.forEach((b, i) => P.set(b, at(1.30 + i * 0.14, 14.6))); F.spores.forEach((b, i) => P.set(b, at(-1.86 - i * 0.13, 14.8))); F.drones.forEach((b, i) => P.set(b, at((i % 2 ? 1 : -1) * (1.05 + i * 0.09), 13.4)));
  for (const [b, q] of P) { b.blAt = null; b.x = q.x; b.z = q.z; b.a = Math.atan2(B.B.z - q.z, B.B.x - q.x); if (typeof lineLeave === 'function') lineLeave(b); b.busy = true; b.up = 0; b.sit = 0; b.low = 0; b.drum = false; }
}
function blFriendsFree(ring) { const B = BLIGHT, P = B.posts; if (!P) return; for (const [b, q] of P) { b.busy = false; b.drum = false; b.up = 0; b.y = 0; b.tilt = 0; b.v = 0; b.act = 'stand'; b.goal = null; if (ring) { b.x = q.x; b.z = q.z; b.a = Math.atan2(B.at.z - q.z, B.at.x - q.x); } } B.posts = null; }

function stepBlight(dt) {
  const B = BLIGHT; if (!B.on) { if (B.after > 0) { B.after -= dt; if (B.after <= 0) { B.after = 0; blFx('stop'); } } return; } if (B.world !== R.world) { blightStop(); return; } dt = Math.min(dt, 0.1); B.t += dt; B.actT += dt;
  for (const q of B.patches) q.k = Math.min(1, q.k + dt / 1.6); for (let i = B.pools.length - 1; i >= 0; i--) { const q = B.pools[i]; q.k = Math.min(1, q.k + dt / 0.5); q.left -= dt; if (q.left <= 0) B.pools.splice(i, 1); } for (const w of B.wounds) w.k = Math.min(1, w.k + dt / 1.2);
  if (B.down) { blStepDown(dt); if (B.act === 1) for (const L of B.legs) blStepLeg(L, dt); return; } if (G.cine) return; if (B.act === 1) blStepLight(dt); if (B.blow) blStepBlow(dt); blFx('step', dt);
}
{ const was = greenWhistle; greenWhistle = function () { if (!BLIGHT.on) return was(); if (blightWhistle()) { whistleTune(true); FR.waveT = 0.7; } else blFx('notYet'); return true; }; } // X belongs to the fight while it lasts
const blightClear = () => blightStop(); // when the world is left
// The fight never goes along: not into another world, not into the menu, whatever way the player leaves.
{ const leave = () => { if (BLIGHT.on || BLIGHT.after > 0 || typeof BLFX === 'object' && BLFX.on) { BLIGHT.after = Math.max(BLIGHT.after, 0.01); blightStop(); } else if (typeof blAheadDrop === 'function') { blAheadDrop(); blHoldDrop(); } }, load = loadPlanet, quit = quitToMenu; loadPlanet = function (...a) { leave(); return load.apply(this, a); }; quitToMenu = function (...a) { leave(); return quit.apply(this, a); }; }
