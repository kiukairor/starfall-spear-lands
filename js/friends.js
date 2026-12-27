// The friends in a fight: Zapachou (js/buddy.js) and Dracofour (js/dragon.js). They look for enemies by themselves, go there, and
// beat them. The one you are not fighting is theirs. X whistles: every friend uses its strongest move on what you look at, then
// needs a rest. Everything they do is counted here, in shares of the target's full health, so it holds on every world.
//   friendFoe(who)   whom this friend attacks now (or null)    friendHit(e, who, share, o)   the blow itself
//   whistle()        X, and also left click and Space while you have no weapons (unarmed())
//   prog.buddy: wins  enemies Zapachou helped to beat · bosses · helps  fights the grown dragon helped in

const FRIEND = {
  zap: { name: 'Zapachou', color: '#a8ffe0', every: 3.5, share: [0.25, 0.34, 0.5], boss: 0.006, bigBoss: 0.03, rest: 20 },
  kiln: { name: DRAGON_NAME, color: '#ffb35c', every: 3, share: [0.3, 0.45, 0.45], boss: 0.01, bigBoss: 0.03, line: 1.3, lineBoss: 0.075, claw: 0.05, rest: 30 },
};
const FRIEND_FAR = 12 * PX, HOLD_AT = 0.1; // no friend takes a boss below a tenth: that part is yours
const FR = { by: { hero: 0, zap: 0, kiln: 0 }, ready: { zap: 1, kiln: 1 }, order: null, foe: null, foeT: -9, aim: {}, said: 0, ring: 0, ringCd: 0, fight: null };
// They keep up with you: when you do nearly everything yourself they strike more often, when they do too much they take their time.
function friendPace() {
  const f = FR.fight; if (!f) return 1; const all = f.hero + f.friends, c = challenge().friends, want = f.boss ? 0.3 * c.boss : 0.42 * c.pack, one = zapWith() && kilnWith() ? 1 : 0.6; if (all <= 0) return one;
  const s = f.friends / all / want; if (one < 1) return s < 0.85 ? 0.35 : 0.5; return s < 0.5 ? 0.45 : s < 0.85 ? 0.65 : s > 1.4 ? 2 : s > 1.1 ? 1.4 : 1;
}
const friendsBusy = m => m === 'match' || m === 'lake' || m === 'hall' || m === 'sit'; // js/match.js, js/dive.js and js/walk.js move them themselves
const unarmed = () => !!G.prog && (!!G.prog.story.flags.unarmed || tiedHands()); // locked in the ship, or tied shut (js/chapter.js)
const zapWith = () => BD.mode === 'follow' && buddyHere(); // running beside you now
const kilnWith = () => !!DG.mode && !friendsBusy(DG.mode) && DG.mode !== 'nest' && !DG.film && kilnAge() > 0 && dragonHere();
const zapLevel = () => { const b = buddyState(); return (b.wins || 0) >= 40 && (b.bosses || 0) >= 1 ? 3 : (b.wins || 0) >= 15 ? 2 : 1; };
const kilnRest = () => { const n = buddyState().helps || 0; return n >= 30 ? 20 : n >= 10 ? 25 : FRIEND.kiln.rest; };
const isBoss = e => !!(e.type.boss || e.storyBoss);
const friendlyBeast = e => e.type.id === 'dragonling' && kilnWith() && kilnAge() > 0; // family

// ---------- Whom they attack ----------

function friendFoes() { // awake, near you or marked by a blow; never somebody who has not seen you
  const p = G.player; return G.enemies.filter(e => {
    if (e.dead || e.spawnT > 0 || e.invuln || e.buried > 0 || e.carryWeapon || friendlyBeast(e) || e.held) return false;
    const d = dist(e.x, e.y, p.x, p.y), marked = G.time - (e.struckAt ?? -99) < 8; if (d > (marked || isBoss(e) ? 20 * PX : FRIEND_FAR)) return false;
    return marked || (e.pack ? !!e.aware : isBoss(e) || d < e.type.aggro);
  });
}
function heroFoe() { return FR.foe && !FR.foe.dead && G.time - FR.foeT < 3 ? FR.foe : null; }
function friendFoe(who) {
  const o = FR.order; if (o && !o.e.dead && G.time < o.until && !(o.e.held && isBoss(o.e))) return o.e;
  let list = friendFoes(); if (!list.length) return null;
  if (list.some(e => !isBoss(e))) list = list.filter(e => !isBoss(e)); // the guards first; the boss is yours
  const mine = heroFoe(), other = FR.aim[who === 'zap' ? 'kiln' : 'zap'];
  for (const skip of [mine, other]) if (list.length > 1 && skip && list.includes(skip)) list = list.filter(e => e !== skip);
  const p = G.player, back = e => angleDiff(p.angle, Math.atan2(e.y - p.y, e.x - p.x)) > 1.4 ? -90 : 0; // what comes from behind first
  return list.reduce((a, b) => (dist(b.x, b.y, p.x, p.y) + back(b) + (b === FR.aim[who] ? -120 : 0) < dist(a.x, a.y, p.x, p.y) + back(a) + (a === FR.aim[who] ? -120 : 0) ? b : a));
}

// ---------- The blow ----------

// share: of its full health. Returns the damage done. o: { stun, burn, dx, dy, big, line }
function friendHit(e, who, share, o = {}) {
  if (!e || e.dead || e.spawnT > 0 || e.invuln || G.cine && !G.cine.title) return 0;
  const F = FRIEND[who], boss = isBoss(e), c = challenge().friends;
  let dmg = share * (e.tough || 1) * e.maxHp * (boss ? c.boss : c.pack) * rand(0.93, 1.07); if (!boss && who === 'zap' && !kilnWith()) dmg *= 1.4; // alone it gives all it has
  if (e.hook) dmg = 40; // one blow at a hook, like everybody else (js/longroad.js)
  if (boss) { if (e.shieldUp && !o.line) dmg *= 0.3; const floor = e.maxHp * HOLD_AT; if (e.hp - dmg <= floor) { dmg = Math.max(0, e.hp - floor); holdDown(e, who); } }
  dmg = Math.min(dmg, e.hp); e.hp -= dmg; FR.by[who] += dmg; if (FR.fight) FR.fight.friends += dmg; e.hurtT = 0.07; e.friendBy = who; e.helpedBy = Object.assign(e.helpedBy || {}, { [who]: 1 }); e.struckAt = G.time;
  if (e.pack && !e.aware) alarm(e, true);
  const l = Math.hypot(o.dx || 0, o.dy || 0) || 1, kb = (o.push || 120) * (boss ? 0.1 : 1) / e.type.mass; e.kbx += (o.dx || 0) / l * kb; e.kby += (o.dy || 0) / l * kb;
  if (o.stun) { if (boss) stopBoss(e, o.stun); else { e.stunT = Math.max(e.stunT || 0, o.stun * (e.type.robot ? 1.6 : 1)); e.windT = 0; e.aimed = false; } }
  if (o.burn && !boss) { e.burnT = 3; e.dotDps = e.maxHp * (e.tough || 1) * o.burn / 3 * c.pack; e.dotColor = '#ff8a2a'; e.dotBy = who; }
  if (dmg >= 1) floater(e.x, e.y, `${Math.round(dmg)}`, F.color, 1.9 + (e.type.fly || 0), o.big || o.line || boss ? 'big' : 'hit');
  if (AUDIO.ctx && who === 'kiln') sfx('boom', o.big ? 0.4 : 0.22); sparks(e.x, e.y, F.color, o.big || o.line ? 30 : 14, 1.1, o.dx || 0, o.dy || 0, 1.2);
  if (e.hp <= 0) { killEnemy(e, o.dx || 0, o.dy || 0); }
  return dmg;
}
function stopBoss(e, secs) { // it forgets what it was doing
  e.cast = null; e.windT = 0; e.strikeT = 0; e.chargeT = 0; e.recT = Math.max(e.recT || 0, secs); G.telegraphs = G.telegraphs.filter(t => t.owner !== e);
}
// One tenth left: they hold it down, and the last blow is yours.
function holdDown(e, who) {
  if (e.held && G.time < e.held) return; e.held = G.time + 12; e.brokenT = 4.5; stopBoss(e, 4.5); FR.order = null;
  slowMotion(0.7, 0.3); shakeCamera(14); sfx('impact', 0.7); shockwave(e.x, e.y, 0.9); cueNow(e, strikeCue());
  FR.net = { e, t: 4.5 }; if (kilnAge() === 3) dragonLands(e);
  if (!e.heldOnce) { e.heldOnce = true; Voice.stop(); Voice.tell(...FR_LINES.hold); }
}
const FR_LINES = {
  hold: ['aria', 'They are holding him! The last blow is yours!'],
  zapGrows: ['aria', 'The small one is stronger. It knows it, too.'],
  kilnGrows: ['aria', 'He is growing again. On the inside, this time.'],
  shy: ['aria', 'They do not like each other. One is all static, the other is all fire. Give them a day.'],
};
function viewNet(dt) { // a net of sparks over whatever is held down
  const n = FR.net; if (!n) return; n.t -= dt; if (n.t <= 0 || n.e.dead) { if (!n.e.dead) n.e.held = Math.max(n.e.held || 0, G.time + 6); FR.net = null; return; }
  if (Math.random() < dt * 26) { const a = Math.random() * TAU, b = a + rand(1.6, 2.6), r = n.e.r + 26; arc(n.e.x + Math.cos(a) * r, n.e.y + Math.sin(a) * r, n.e.x + Math.cos(b) * r, n.e.y + Math.sin(b) * r); }
}

// ---------- What the game tells them ----------

function heroStruck(e, dmg) { const d = Math.max(0, Math.min(dmg, e.hp + dmg)); FR.by.hero += d; if (FR.fight) FR.fight.hero += d; FR.foe = e; FR.foeT = G.time; e.struckAt = G.time; } // called by damageEnemy
function friendsAtKill(e) { // called by killEnemy: everybody who helped learns something
  const b = buddyState(), h = e.helpedBy; if (FR.order && FR.order.e === e) FR.order = null;
  if (h && h.zap && !e.type.special) { const was = zapLevel(); b.wins = (b.wins || 0) + 1; if (isBoss(e)) b.bosses = (b.bosses || 0) + 1; if (zapLevel() > was) zapGrows(zapLevel()); }
  else if (h && h.zap && isBoss(e)) { const was = zapLevel(); b.bosses = (b.bosses || 0) + 1; if (zapLevel() > was) zapGrows(zapLevel()); }
}
function zapGrows(n) {
  banner(['', 'Spark', 'Crackle', 'Storm'][n], n === 2 ? 'Zapachou\'s bolt now jumps to a second enemy' : 'Zapachou\'s bolt now jumps to three'); BD.show = 2.2; BD.fluff = 1.5; BD.tail = 2.4; BD.glow = 4; buddyClip('happy', true); mrrp(1.5, 1.25); sfx('quest');
  shockwave(BD.x, BD.y, 0.5); burst(BD.x, BD.y, '#c8ffe8', 40, 0.8); if (!buddyState().toldUp) { buddyState().toldUp = 1; setTimeout(() => G.running && Voice.tell(...FR_LINES.zapGrows), 1600); } saveGame();
}
function kilnHelped() { // one more fight in which his fire counted
  const b = buddyState(), was = kilnRest(); b.helps = (b.helps || 0) + 1; if (kilnRest() === was || kilnAge() < 3) return;
  banner(DRAGON_NAME, `He is ready again after ${kilnRest()} seconds`); dragonRoar(0.7); setTimeout(() => G.running && Voice.tell(...FR_LINES.kilnGrows), 1400); saveGame();
}

// ---------- The whistle ----------

function whistleTarget() { // what you look at: the enemy nearest to the middle of the picture
  const p = G.player; let best = null, bs = 1e9; const a = lookMode() ? R.cam.yaw : p.angle;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || friendlyBeast(e)) continue; const d = dist(p.x, p.y, e.x, e.y), off = angleDiff(a, Math.atan2(e.y - p.y, e.x - p.x)); if (d > 26 * PX || off > (d < 5 * PX ? 1.3 : 0.75) || !clearLine(p.x, p.y, e.x, e.y)) continue;
    const s = d * (1 + off * 3.2) - (e.aware || isBoss(e) ? 260 : 0); if (s < bs) { bs = s; best = e; }
  }
  return best || (unarmed() ? friendFoes().sort((u, v) => dist(u.x, u.y, p.x, p.y) - dist(v.x, v.y, p.x, p.y))[0] || null : null); // a beginner looks at nothing in particular
}
function whistleTune(e) { if (!AUDIO.ctx || !NATURE.out) return; const f = e ? [1500, 2500] : [2300, 1650]; voice('sine', f[0], f[1], 0.16, 0.13, 0, 0, 0.01); voice('sine', f[1], f[1] * 1.06, 0.2, 0.11, 0.17, 0, 0.01); hiss(0.3, 0.03, 'highpass', 4000, 5200, 0, 0, 1); }
let whistleAt = -9;
function whistle(click) { // X. click: the left button or Space of a hero without weapons
  if (G.planet && G.planet.id === 'earth' && earthHands(click)) return; // js/earthjobs.js: the bell, the ball and the herd want it
  if (typeof matchAsk === 'function' && matchAsk()) return; if (typeof matchOn === 'function' && matchOn()) { matchWhistle(); return; }
  if (!G.player || G.cine || G.dialogue || G.prologue || G.player.depth >= SWIM_DEPTH) return; if (performance.now() / 1000 - whistleAt < (click ? 0.3 : 0.45)) return;
  whistleAt = performance.now() / 1000; const Z = zapWith(), D = kilnWith(), p = G.player;
  if (nightWhistle(click)) { if (click) tiedTry(); return; } // js/breakin.js
  if (G.planet.id === 'verdant') { if (Z && (nosePounce() || usePaw())) { whistleTune(true); return; } const run = GREEN.Q && GREEN.Q.part === 'chase'; if (greenWhistle()) { if (click && !run) tiedTry(); return; } } // the queue answers: js/greenend.js
  if (!Z && !D) { if (click) tiedTry(); if (unarmed()) emptyHand(); else toast('Nobody hears you. Not yet.', '#fff', 3000, true); return; }
  if (usePaw()) { whistleTune(true); return; }
  const e = whistleTarget(); if (click) tiedTry(!!e); if (!click || e) whistleTune(!!e); FR.waveT = 0.7;
  if (!e) { if (click) { emptyHand(); return; } FR.order = null; if (Z) { BD.call = 2; mrrp(0.8); } if (D) DG.call = 2; return; }
  FR.order = { e, until: G.time + 6 }; if (e.pack && !e.aware && !G.sneak) alarm(e, true); e.struckAt = G.time;
  if (!click && !G.kart) p.angle = Math.atan2(e.y - p.y, e.x - p.x);
  R.rings.push({ x: e.x, y: e.y, r: 60, max: 12, life: 0.35, color: '#ffe2a0' });
  let used = false;
  if (Z && FR.ready.zap >= 1) { BD.big = e; BD.boltT = 0; used = true; } else if (Z) BD.boltT = Math.min(BD.boltT || 0, 0.5);
  if (D && FR.ready.kiln >= 1 && !(e.held && isBoss(e))) { if (kilnAge() < 3) DG.big = e; else if (DG.mode !== 'pass' && DG.mode !== 'drop' && DG.mode !== 'ride') { startPass(e, true); } DG.puffT = 0; used = true; }
  else if (D && kilnAge() < 3 && G.time - (DG.puffAt ?? -9) > 1.05) DG.puffT = 0; // resting, but a small puff is always there
  if (!used && !D && Z) BD.fluff = 1.2;
}
function emptyHand() { // no weapon, nobody to send: the hero looks at a hand with nothing in it
  if (G.time - (FR.handT ?? -9) < 1.6) return; FR.handT = G.time; R.heroShrug = 1.1;
  if (!FR.said && !stepPast('p_point') && !tiedHands()) { FR.said = 1; toast('Your weapons are locked in the ship.', '#fff', 5000, true); }
}
// Places with a paw print of light: there the friends do what the place needs. { x, y, r, who, use() } while they are of use.
const PAWS = [];
function pawHere() { const p = G.player; return PAWS.find(q => q.world === R.world && dist(p.x, p.y, q.x, q.y) < (q.r || 120) && (!q.when || q.when())) || null; }
function usePaw() { const q = pawHere(); if (!q || G.time < (q.next || 0)) return false; q.next = G.time + 2.5; q.use(); return true; }

// ---------- Every frame ----------

function stepFriends(dt) {
  const p = G.player; if (FR.world !== R.world) { FR.world = R.world; FR.order = null; FR.aim = {}; FR.net = null; FR.foe = null; FR.fight = null; FR.ready.zap = FR.ready.kiln = 1; for (let i = PAWS.length; i--;) if (PAWS[i].world !== R.world) PAWS.splice(i, 1); }
  const gentle = challenge() === CHALLENGE.gentle ? 1.25 : 1; FR.ready.zap = Math.min(1, FR.ready.zap + dt / FRIEND.zap.rest * gentle); { const was = FR.ready.kiln; FR.ready.kiln = Math.min(1, was + dt / kilnRest() * gentle); if (was < 1 && FR.ready.kiln >= 1 && kilnWith()) FR.pulse = 1; }
  if (R.heroShrug > 0) R.heroShrug -= dt; FR.waveT = Math.max(0, (FR.waveT || 0) - dt); viewNet(dt);
  if (FR.order && (FR.order.e.dead || G.time > FR.order.until)) FR.order = null;
  // A fight begins with the first enemy that sees you, and ends when nobody is left: then it counts as one that he helped in.
  const foes = friendFoes(); if (foes.length) { if (!FR.fight) { FR.fight = { t: 0, kiln: false, auto: 0, hero: 0, friends: 0, boss: false }; BD.boltT = Math.min(BD.boltT || 0, 0.15); DG.puffT = Math.min(DG.puffT ?? 1, 0.3); } FR.fight.boss = foes.some(isBoss); FR.fight.t += dt; FR.fight.quiet = 0; } else if (FR.fight && (FR.fight.quiet = (FR.fight.quiet || 0) + dt) > 2.5) { if (FR.fight.kiln) kilnHelped(); if (FR.fight.friends > 0 && zapWith() && !(BD.idle > 0)) { buddyClip('victory', true); mrrp(1.2, 1.15); } FR.fight = null; }
  if (unarmed()) guardHero(dt, foes);
  // The grown one comes down by himself for a crowd, or when a fight has gone on for a while.
  if (FR.fight && kilnAge() === 3 && kilnWith() && DG.mode === 'sky' && FR.ready.kiln >= 1 && foes.length) { const many = foes.filter(e => dist(e.x, e.y, p.x, p.y) < 11 * PX).length; if (FR.fight.t > (many >= 2 ? 1 : 8)) startPass(friendFoe('kiln') || foes[0]); }
}
// Without a weapon: under forty per cent he draws a ring of fire around you, and nobody comes through.
function guardHero(dt, foes) {
  const p = G.player; FR.ringCd -= dt;
  if (FR.ring <= 0) { if (FR.ringCd <= 0 && kilnWith() && p.hp > 0 && p.hp < maxHp() * 0.4 && foes.some(e => dist(e.x, e.y, p.x, p.y) < 7 * PX)) { FR.ring = 3; FR.ringCd = 30; FR.rx = p.x; FR.ry = p.y; dragonRoar(0.6); sfx('boom', 0.5); toast(`${DRAGON_NAME} draws a ring of fire around you.`, FRIEND.kiln.color, 4000); } return; }
  FR.ring -= dt; const r = 3.1 * PX; p.invuln = Math.max(p.invuln, 0.2); for (let i = 0; i < 5; i++) { const a = Math.random() * TAU; sparks(FR.rx + Math.cos(a) * r, FR.ry + Math.sin(a) * r, '#ff9a3a', 3, 0.3, 0, 0, 0.9); if (Math.random() < 0.3) puff(FR.rx + Math.cos(a) * r, FR.ry + Math.sin(a) * r, '#6a4a3a', 0.4); }
  flashLight(FR.rx, FR.ry, '#ff9a3a', 4); if (Math.random() < 0.05) scorch(FR.rx, FR.ry, r);
  for (const e of G.enemies) { const d = dist(e.x, e.y, FR.rx, FR.ry); if (!e.dead && d < r + e.r) { const k = (r + e.r) / (d || 1); e.x = FR.rx + (e.x - FR.rx) * k; e.y = FR.ry + (e.y - FR.ry) * k; e.windT = 0; } }
}

// ---------- One ring each, by the health bar ----------

const FRIEND_FACE = {
  zap: '<path d="M4.500 10.500C3 6.500 4 3.500 5.500 3.200c1.300-.2 2.600 1.700 3.200 3.300a8 8 0 016.600 0c.6-1.600 1.900-3.500 3.200-3.300 1.500.3 2.500 3.300 1 7.300.7 1.100 1 2.300 1 3.500 0 4-3.800 6.800-8.500 6.800S3.500 18 3.500 14c0-1.200.3-2.400 1-3.500z"/><circle cx="8.700" cy="13" r="1.500" fill="#06251e"/><circle cx="15.300" cy="13" r="1.500" fill="#06251e"/>',
  kiln: '<path d="M3 9.500C2.500 5.500 4.200 3 5.800 2c.2 2.300 1.200 4 3 5a9 9 0 016.400 0c1.800-1 2.800-2.700 3-5 1.600 1 3.300 3.500 2.800 7.500-.3 2.300-1.700 3.800-2.700 5.500-.8 1.400-1 3-2.300 4.700-1 1.300-2.400 2.300-4 2.300s-3-1-4-2.300C6.700 18 6.500 16.400 5.700 15 4.700 13.300 3.300 11.800 3 9.500z"/><path d="M7 11l3 1.700-2.800.8zM17 11l-3 1.700 2.800.8z" fill="#3a1204"/>',
};
function hudFriends() {
  const el = $('hud-friends'); if (!el) return; const who = [zapWith() && 'zap', kilnWith() && 'kiln'].filter(Boolean), key = who.join() + K('x');
  if (el._key !== key) { el._key = key; el.innerHTML = who.map(w => `<i class="friend" data-who="${w}" style="--c:${FRIEND[w].color}"><svg viewBox="0 0 24 24" aria-hidden="true">${FRIEND_FACE[w]}</svg></i>`).join('') + (who.length ? `<kbd>${K('x')}</kbd>` : ''); }
  for (const i of el.querySelectorAll('.friend')) { const k = Math.round(FR.ready[i.dataset.who] * 40) / 40; if (i._k !== k) { i._k = k; i.style.setProperty('--k', k); i.classList.toggle('ready', k >= 1); } }
}
