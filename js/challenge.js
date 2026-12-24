// How hard the game is. Three settings, and one curve for each that rises with the danger tier of the place you are in
// (0 = home, 1-2 = Haven and the first snow, ... 6 = Pyra). Everything that hurts, warns or heals the hero asks here, so
// this is the only file to touch for balance. friends: how much of a fight Zapachou and the dragon take off you (js/friends.js). The setting is saved with the game (prog.difficulty) and can change any time.

const CHALLENGE = {
  gentle: { name: 'Stargazer', text: 'Story first. Slow, clear attacks, one enemy at a time, and you heal by yourself. Good for younger players.',
    //        home  1     2     3     4     5     6
    damage:  [0.22, 0.24, 0.24, 0.27, 0.32, 0.38, 0.44], // of an enemy's full strength
    tell:    [1.9,  1.8,  1.75, 1.65, 1.55, 1.45, 1.35], // how long every warning lasts, against the shortest
    slots:   [1, 1, 1, 1, 1, 2, 2],                      // how many may attack at the same moment
    breath:  [2.4,  2.2,  2.0,  1.8,  1.6,  1.4,  1.2],  // after a hit, seconds in which nobody starts a new attack
    hp:      [0.6,  0.6,  0.6,  0.65, 0.7,  0.72, 0.75],
    stand:   [1, 1.5, 1.1, 1, 1, 1, 1],                  // a boss is an event: how much longer it stands
    speed:   [0.82, 0.84, 0.86, 0.88, 0.9,  0.92, 0.94],
    mend:    [9, 9, 9, 8, 8, 7, 7],                      // % of full health a second, once left alone
    mendTo:  [1, 1, 1, 1, 1, 1, 1],
    kit:     [0.25, 0.25, 0.24, 0.22, 0.2, 0.18, 0.18],  // chance that a beaten enemy leaves a medkit
    mendWait: 2.5, invuln: 1.3, aim: 2.4, lose: [0, 0, 0, 0, 0, 0, 0], kits: 5, wake: 3, autoKit: 0.32, help: 0.16, bossKeeps: 0, raids: 3, pull: 0.35, friends: { pack: 1.3, boss: 1.3 } },
  explorer: { name: 'Explorer', text: 'A friendly start that asks more of you on every new world.',
    damage:  [0.32, 0.31, 0.4, 0.48, 0.53, 0.68, 0.82],
    tell:    [1.6,  1.5,  1.4,  1.27, 1.16, 1.07, 1.0],
    slots:   [1, 1, 1, 2, 2, 3, 3],
    breath:  [1.7,  1.5,  1.25, 0.95, 0.65, 0.4,  0.2],
    hp:      [0.75, 0.75, 0.82, 0.92, 1.0,  1.06, 1.12],
    stand:   [1, 1.6, 1.1, 1, 0.9, 1.15, 0.92],
    speed:   [0.88, 0.9,  0.94, 0.97, 1,    1,    1.03],
    mend:    [7, 6, 5.5, 4.5, 3.5, 3, 2.5],
    mendTo:  [1, 1, 1, 0.85, 0.7, 0.6, 0.5],
    kit:     [0.2, 0.18, 0.16, 0.13, 0.11, 0.09, 0.08],
    mendWait: 4.5, invuln: 0.9, aim: 1.4, lose: [0, 0, 0, 0.05, 0.05, 0.1, 0.1], kits: 3, wake: 2, autoKit: 0, help: 0.1, bossKeeps: 0.1, raids: 2, pull: 0.55, friends: { pack: 1, boss: 1 } },
  breaker: { name: 'Starbreaker', text: 'Fast, hard and crowded. Enemies read you if you repeat yourself. For people who like to earn it.',
    damage:  [0.75, 0.85, 0.92, 1.0,  1.05, 1.1,  1.15],
    tell:    [1.1,  1.0,  1.0,  1.0,  0.96, 0.93, 0.9],
    slots:   [1, 2, 2, 3, 3, 4, 4],
    breath:  [0.6, 0, 0, 0, 0, 0, 0],
    hp:      [1, 1, 1.05, 1.1, 1.15, 1.2, 1.25],
    stand:   [1, 1.35, 1, 1, 1, 1.1, 1],
    speed:   [1, 1, 1, 1, 1.03, 1.05, 1.08],
    mend:    [0, 0, 0, 0, 0, 0, 0],
    mendTo:  [0, 0, 0, 0, 0, 0, 0],
    kit:     [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05],
    mendWait: 99, invuln: 0.5, aim: 1, reads: true, lose: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], kits: 2, wake: 1, bossWake: [2, 2, 3], autoKit: 0, help: 0, bossKeeps: 1, raids: 0, pull: 1, friends: { pack: 0.75, boss: 0.65 } },
};
const CHALLENGE_DEFAULT = 'explorer';
const challenge = () => G.trial ? CHALLENGE.breaker : CHALLENGE[G.prog && G.prog.difficulty] || CHALLENGE[CHALLENGE_DEFAULT];

// The danger tier of the ground under the hero (the opening raid counts as home), or of the world ahead in flight.
function dangerHere() {
  if (G.flight) return clamp(PLANETS.indexOf(G.flight.to) + 1, 1, 6);
  if (!G.player || !G.zones.length || G.prologue) return 0;
  return clamp(zoneAt(G.player.x, G.player.y).tier, 0, 6);
}
const dial = (key, tier = dangerHere()) => challenge()[key][clamp(tier, 0, 6)];
const tellTime = () => dial('tell') + (buddyWarns() ? 0.3 : 0); // the small one hears it coming

// Falling again and again at the same step makes the blows softer (never on Starbreaker).
const fallsHere = () => (G.prog.falls && G.prog.falls.step === G.prog.story.step ? G.prog.falls.n : 0);
const mercy = () => 1 - Math.min(0.45, fallsHere() * challenge().help);
const bareSkin = () => (G.flight || !unarmed() ? 1 : challenge() === CHALLENGE.gentle ? 0.4 : 0.6); // a hero without weapons is let off lightly
const hurtAmount = dmg => Math.max(1, Math.round(dmg * dial('damage') * bareSkin() * (G.flight ? 1 : mercy())));

// Whose turn it is to attack. Shots count as attacks too, so on the first worlds one enemy at a time means just that.
const restNow = () => G.time < (G.breathT || 0);
function attackSlots() { return unarmed() ? 1 : dial('slots'); }
function attackersNow() {
  const one = attackSlots() < 3; // later on a boss and its guards may strike together
  return G.enemies.reduce((n, e) => n + (!e.dead && (e.windT > 0 || e.strikeT > 0 || (e.aimed && G.time - e.aimAt < 1.4) || (e.cast && one)) && (one || !e.type.boss) ? 1 : 0), 0);
}
const pressWait = () => { const c = challenge(), q = c === CHALLENGE.gentle ? PRESS.gentle : c === CHALLENGE.breaker ? PRESS.breaker : PRESS.explorer; return G.prologue ? 12 : q[G.planet.id] ?? 4; };
const turnFree = () => !restNow() && attackersNow() < attackSlots();

// Left alone for a moment, the hero's wounds close (a part of them, on the later worlds).
function mendHero(p, dt) {
  const c = challenge();
  if (p.hp <= 0 || G.time - (p.hurtAt ?? -99) < c.mendWait) return;
  const top = maxHp() * dial('mendTo'), boss = G.enemies.some(e => e.storyBoss && !e.dead);
  if (p.hp < top) p.hp = Math.min(top, p.hp + maxHp() * dial('mend') / 100 * (boss ? 0.45 : 1) * dt);
}

// A medkit gives back almost half of whatever your full health is.
const kitHeal = () => Math.max(ECONOMY.potionHeal, Math.round(maxHp() * 0.45));
function kitChance() {
  const low = G.player.hp < maxHp() * 0.5 && !G.prog.potions && challenge().help;
  return dial('kit') * (low ? 3 : 1);
}
function watchKits(p) {
  if (!(G.prog.potions > 0) || p.hp <= 0 || G.modal) return;
  if (p.hp < maxHp() * challenge().autoKit) { drinkPotion(); toast('ARIA used a medkit for you', '#6bff8a'); }
  else if (p.hp < maxHp() * 0.45) lesson('kit', `${K('h')} uses a medkit`, 4.5);
}

// ---------- Falling and getting up ----------

// The last quiet spots on your way: that is where you get up again.
const SAFE = { t: 0, list: [], planet: '' };
function markSafe(dt) {
  if (SAFE.planet !== G.planet.id) { SAFE.planet = G.planet.id; SAFE.list = []; }
  if ((SAFE.t -= dt) > 0) return;
  SAFE.t = 0.4;
  const p = G.player;
  if (G.prologue || p.depth > 0.3 || p.dashT > 0 || G.combatT > 0 || G.enemies.some(e => !e.dead && (e.storyBoss || e.aware) && dist(e.x, e.y, p.x, p.y) < 900)) return;
  const l = SAFE.list[SAFE.list.length - 1];
  if (l && dist(l.x, l.y, p.x, p.y) < 90) return;
  SAFE.list.push({ x: p.x, y: p.y });
  if (SAFE.list.length > 24) SAFE.list.shift();
}
// The shelter you rested at, if it is nearer than the last safe spot on your way.
function wakeSpot(fell) {
  if (onRoad()) return roadWake();
  if (onNocturne()) { const q = nightWake(); if (q) return q; } // js/ballroom.js
  const s = safeSpot(fell), r = restSpot();
  return r && (!s || dist(r.x, r.y, fell.x, fell.y) < dist(s.x, s.y, fell.x, fell.y)) && dist(r.x, r.y, fell.x, fell.y) < 60 * PX ? r : s;
}
function safeSpot(fell) {
  const step = currentStep(), z = stepZone(step), arena = step.type === 'boss' && z && z.planet === G.planet.id ? { x: z.cx + step.dx, y: z.cy + step.dy } : null;
  for (let i = SAFE.list.length - 1; i >= 0; i--) {
    const s = SAFE.list[i];
    if (arena && dist(s.x, s.y, arena.x, arena.y) < 640) continue; // you choose when the boss fight starts again
    if (dist(s.x, s.y, fell.x, fell.y) < 260) continue;
    if (G.enemies.some(e => !e.dead && dist(e.hx ?? e.x, e.hy ?? e.y, s.x, s.y) < 480)) continue;
    return s;
  }
  return null;
}

// Hard, but a fall must not make the next try harder: where the level has a row bossWake, whoever falls at a boss gets up with at least
// as many medkits as it says for the first, second, third ... fall at this boss. Gives back the half sentence about it.
function bossKits(n) {
  const w = challenge().bossWake, prog = G.prog; if (!w) return ''; prog.potions = Math.max(prog.potions || 0, w[clamp(n, 1, w.length) - 1]);
  return `, with ${['no', 'one', 'two', 'three', 'four', 'five'][prog.potions] || prog.potions} medkit${prog.potions === 1 ? '' : 's'}`;
}

function playerDied() {
  if (G.modal) return;
  const echo = !!G.trial; G.trial = null;
  const prog = G.prog, c = challenge(), fell = { x: G.player.x, y: G.player.y };
  const lost = echo ? 0 : Math.floor(prog.gold * dial('lose')), boss = G.enemies.find(e => e.storyBoss && !e.echo && !e.dead);
  prog.gold -= lost;
  G.player.hp = 0;
  const at = fallsHere() && prog.falls.boss, here = boss ? { id: boss.type.id, n: (at && at.id === boss.type.id ? at.n : 0) + 1 } : at || null;
  if (!echo) prog.falls = { step: prog.story.step, n: fallsHere() + 1, boss: here };
  const kits = boss ? bossKits(here.n) : '';
  if (boss) G.bossWound = { id: boss.type.id, left: boss.hp / boss.maxHp };
  saveGame();
  sfx('death');
  const again = !echo && prog.falls.n >= 2 && c !== CHALLENGE.gentle ? ' This is a hard one. You can make it easier.' : '';
  const soft = !echo && prog.falls.n >= 2 && c.help ? ' Your armor now takes more of each blow.' : '';
  showModal('You are down',
    `ARIA pulls you out. You get up close by, in full health${kits}.${boss && c.bossKeeps < 1 ? ` The ${boss.type.name} is still wounded.` : ''}${lost ? ` You dropped ${lost} credits.` : ' Nothing is lost.'}${soft}${again}`,
    'Get up', () => getUp(fell));
  offerEasier();
}

function getUp(fell) {
  const prog = G.prog, c = challenge(), spot = wakeSpot(fell), yaw = R.cam.yaw;
  G.projectiles = []; G.shots = []; G.telegraphs = []; G.hazards = []; G.charge = null; G.grenades = [];
  if (G.prologue) { // the raid goes on where it was: only the ones still standing come back at you
    const left = G.enemies.filter(e => e.raider && !e.dead);
    G.enemies = [];
    G.player = makePlayer();
    Object.assign(G.player, G.prologue.home || {});
    left.forEach((e, i) => { const a = -Math.PI / 2 + (i - (left.length - 1) / 2) * 0.8; Object.assign(e, { x: G.player.x + Math.cos(a) * 330, y: G.player.y + Math.sin(a) * 330, windT: 0, strikeT: 0, recT: 0, atkCd: 1.5, aimed: false }); keepOnLand(e); G.enemies.push(e); });
  } else {
    // Groups go back to what they were doing, still hurt; anyone who followed you home gives up.
    G.enemies = G.enemies.filter(e => !e.dead && e.pack && e.pack.id !== 'party' && e.hx !== undefined);
    for (const e of G.enemies) Object.assign(e, { x: e.hx, y: e.hy, aware: false, alert: 0, called: false, crumb: null, windT: 0, strikeT: 0, recT: 0, aimed: false, stunT: 0 });
    G.player = makePlayer(); if (onRoad()) { G.kart = null; CV.fly = null; LR.drop = 0; if (typeof humStopAll === 'function') humStopAll('drive-'); if (!convoyStands()) G.player.deck = 1; }
    if (spot) { G.player.x = spot.x; G.player.y = spot.y; }
    R.eclipse = null; R.storm = 0; R.renderer.toneMappingExposure = lookOf(G.planet).exp || 0.92;
  }
  prog.potions = Math.max(prog.potions, c.wake);
  G.player.invuln = 2.5; G.breathT = G.time + 2.5; G.crumbs = [];
  R.cam.ready = false; R.cam.yaw = yaw;
  if (G.prologue || currentStep().type === 'boss') { const t = G.prologue ? G.enemies[0] : questTarget(); if (t) R.cam.yaw = Math.atan2(t.y - G.player.y, t.x - G.player.x); }
  G.player.angle = R.cam.yaw;
  burst(G.player.x, G.player.y, '#9fe8ff', 26, 1.2);
  sfx('heal');
  saveGame();
}

// ---------- Choosing it ----------

function startKit(prog) { prog.potions = (CHALLENGE[prog.difficulty] || CHALLENGE[CHALLENGE_DEFAULT]).kits; }

// Three plain choices with one line about each; used on the new game page and in the pause menu.
function challengePicker(box, value, onPick) {
  box.innerHTML = '';
  const row = document.createElement('div'), note = document.createElement('p');
  row.className = 'challenge-row'; note.className = 'challenge-note';
  row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Difficulty');
  for (const id in CHALLENGE) {
    const b = document.createElement('button');
    b.className = 'choice challenge' + (id === value ? ' selected' : ''); b.dataset.level = id;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === value);
    b.textContent = CHALLENGE[id].name;
    b.onclick = () => { onPick(id); challengePicker(box, id, onPick); };
    row.appendChild(b);
  }
  note.textContent = CHALLENGE[value].text;
  box.append(row, note);
}
function setChallenge(id) {
  if (!G.prog || !CHALLENGE[id]) return;
  G.prog.difficulty = id;
  sfx('ui');
  saveGame();
}
