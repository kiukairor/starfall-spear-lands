// Combat feel: time control (hit-stop, slow motion), enemy attack tells, dodge timing, combos, deflecting shots,
// hit reactions, and the effects that go with them (blade arcs, sparks, debris, shockwaves, light flashes).
// Rules that change who gets hurt live in the first half; the second half only draws.

const FEEL = {
  comboGap: 0.65,        // seconds after a swing in which the next one continues the combo
  buffer: 0.28,          // a press this early still counts
  finisher: { damage: 1.7, knockback: 1.8, stun: 0.35, slow: 1.45 },
  focus: 1.15,           // seconds of slowed enemies after a perfect dodge
  focusScale: 0.2,
  counter: 2.2,          // seconds in which the next hit after a perfect dodge is doubled
};
const comboLength = w => (w.cls === 'daggers' ? 5 : 3);
const isCombo = w => w.cls !== 'gun' && w.cls !== 'hammer';

// ---------- Time ----------

function stopTime(s) { G.hitStop = Math.max(G.hitStop, s); }
function slowMotion(seconds, scale) { G.slowT = seconds; G.slowScale = scale; }
// Real seconds in, game seconds out.
function gameDt(dt) {
  if (G.slowT > 0) {
    G.slowT -= dt;
    return dt * mix(1, G.slowScale, Math.min(1, G.slowT * 6));
  }
  return dt;
}
const gameScale = dt => (G.slowT > 0 ? dt * mix(1, G.slowScale, Math.min(1, G.slowT * 6)) : dt); // the same, without using it up
// While a camera sequence holds the action, people still breathe and arriving enemies still land.
function holdScene(dt) {
  G.time += dt;
  for (const e of G.enemies) if (e.dropT && e.spawnT > 0) e.spawnT -= dt;
}
const enemyTime = () => (G.focusT > 0 ? mix(1, FEEL.focusScale, Math.min(1, G.focusT * 5)) : 1);

function updateFeel(dt) {
  const p = G.player;
  if (!G.prologue) updateMastery(dt);
  if (G.focusT > 0) { G.focusT -= dt; if (G.focusT <= 0) sfx('unfocus'); }
  G.counterT = Math.max(0, (G.counterT || 0) - dt);
  p.bufAtk = Math.max(0, (p.bufAtk || 0) - dt);
  if (p.bufDash > 0) { p.bufDash -= dt; if (p.dashCd <= 0) { p.bufDash = 0; dash(); } }
  if (G.bossDoneT > 0) { G.bossDoneT -= dt; if (G.bossDoneT <= 0) { if (currentStep().boss === 'scrap_titan') harrowFalls(completeStep); else completeStep(); } } // the story waits for the boss to finish falling
  G.combatT = Math.max(0, (G.combatT || 0) - dt);
  for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && dist(e.x, e.y, p.x, p.y) < 340 && !e.fleeT) { G.combatT = 2.5; break; }
}

// ---------- Hero: combos ----------

// Called when a melee swing starts: works out where in the combo it is.
function beginCombo(p, w) {
  const chain = isCombo(w) && G.time - (p.comboAt ?? -9) < FEEL.comboGap && p.comboId === w.id;
  p.combo = chain ? (p.combo + 1) % comboLength(w) : 0;
  p.comboId = w.id;
  p.fin = isCombo(w) && p.combo === comboLength(w) - 1;
  // Step into the swing, more when the target is just out of reach.
  const t = gunTarget(p, meleeReach(w) + 70, 0.7);
  const gap = t ? dist(p.x, p.y, t.x, t.y) - t.r - p.r : 60;
  const push = t ? clamp(gap * 6, 0, 420) : 130;
  p.kbx += Math.cos(p.angle) * push; p.kby += Math.sin(p.angle) * push;
}

// The weapon as it counts for this swing (finishers and counter-attacks hit harder).
function swingWeapon(p, w) {
  if (!p.fin) return w;
  const f = FEEL.finisher;
  return Object.assign({}, w, { damage: w.damage * f.damage, knockback: Math.max(260, w.knockback || 0) * f.knockback, stun: Math.max(f.stun, w.stun || 0), finisher: true });
}

function finisherHits(p, w) {
  const t = attackPhase(p, w);
  if (t < 0.22 || t > 0.8) return;
  const reach = (w.cls === 'spear' ? spearGeometry(w, 0.75).tip : w.reach) + 16;
  const sw = swingWeapon(p, w);
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || p.hitSet.has(e)) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > reach + e.r) continue;
    p.hitSet.add(e);
    damageEnemy(e, sw, (e.x - p.x) / (d || 1), (e.y - p.y) / (d || 1), true);
  }
}

// Shots struck by a swing fly back at whoever is in front of you.
function deflectShots(p, w) {
  const t = attackPhase(p, w);
  if (t < 0.05 || t > 0.85 || !G.projectiles.length) return;
  const reach = meleeReach(w) + 12, half = p.fin ? Math.PI : w.cls === 'spear' ? 0.75 : (w.arc || 2) / 2 + 0.25;
  for (const pr of G.projectiles) {
    if (pr.life <= 0) continue;
    const d = dist(p.x, p.y, pr.x, pr.y);
    if (d > reach || angleDiff(p.angle, Math.atan2(pr.y - p.y, pr.x - p.x)) > half) continue;
    if ((pr.x - p.x) * pr.vx + (pr.y - p.y) * pr.vy > 0) continue; // already flying away
    pr.life = 0;
    const back = Math.atan2(-pr.vy, -pr.vx);
    let a = back, best = 0.9;
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const ea = Math.atan2(e.y - pr.y, e.x - pr.x), df = angleDiff(back, ea);
      if (df < best) { best = df; a = ea; }
    }
    const dmg = Math.round(pr.damage * 2 * gadgetPower());
    G.shots.push({ x: pr.x, y: pr.y, vx: Math.cos(a) * 980, vy: Math.sin(a) * 980, life: 0.8, pierce: 0, hit: new Set(), color: '#bff8ff', kind: 'bolt',
      w: { id: 'deflect', damage: dmg, knockback: 260, stun: 0.3 } });
    sparks(pr.x, pr.y, '#d8fbff', 12, pr.h || 1.2, Math.cos(a), Math.sin(a), 1.4);
    flashLight(pr.x, pr.y, '#9fefff', 3);
    stopTime(0.045);
    sfx('parry');
    kickCamera(-Math.cos(a), -Math.sin(a), 0.1);
  }
}

// ---------- Hero: dodge ----------

function perfectDodge() {
  const p = G.player;
  if (G.focusT > 0) return;
  G.focusT = FEEL.focus;
  G.counterT = FEEL.counter;
  p.dashCd = 0.05;
  p.invuln = Math.max(p.invuln, 0.35);
  R.rings.push({ x: p.x, y: p.y, r: 0, max: 210, life: 0.5, color: '#7fefff' });
  shockwave(p.x, p.y, 0.7);
  sfx('focus');
  if (G.prog.kills < 60) lesson('counter', 'Perfect dodge: strike now for a riposte. Every kind of weapon has its own', 4);
}

// ---------- Enemies: attacks with a tell ----------

// How an enemy strikes: tell (seconds of warning), reach beyond its body, half angle, recovery.
function strikeOf(t) {
  if (t.strike) return t.strike;
  const heavy = t.mass >= 2.5;
  return (t.strike = {
    tell: t.boss ? 0.62 : heavy ? 0.72 : t.speed >= 160 ? 0.42 : 0.52,
    reach: t.boss ? 58 : heavy ? 48 : 34,
    half: t.boss || heavy ? 0.95 : 0.7,
    rest: t.boss ? 0.9 : heavy ? 1.15 : 0.65,
    lunge: t.boss ? 260 : heavy ? 240 : t.speed >= 160 ? 460 : 330,
    damage: t.boss ? 1.1 : heavy ? 1.35 : 1.3,
  });
}
// Returns a movement when the enemy is busy with an attack (or reeling), or null when it is free to act.
function enemyStrike(e, dt, dx, dy, d) {
  const t = e.type, S = strikeOf(t), p = G.player;
  if (e.stagT > 0) { e.stagT -= dt; return { mx: 0, my: 0 }; }
  if (e.windT > 0) {
    e.windT -= dt;
    // It follows you while raising the weapon, then commits to a direction.
    if (e.windT > e.windMax * 0.32) e.windA = lerpAngle(e.windA, Math.atan2(dy, dx), 1 - Math.pow(0.0005, dt));
    e.face = e.windA;
    if (e.windT <= 0) {
      e.windT = 0;
      e.strikeT = 0.15;
      e.atkAnim = 0.25;
      e.kbx += Math.cos(e.windA) * S.lunge; e.kby += Math.sin(e.windA) * S.lunge;
      sfx(t.mass >= 2.5 ? 'heavy' : 'swing', 0.5);
      resolveStrike(e, S);
    }
    return { mx: 0, my: 0 };
  }
  if (e.strikeT > 0) { e.strikeT -= dt; if (e.strikeT <= 0) { e.recT = S.rest; e.atkCd = S.rest + rand(0.25, 0.8); } return { mx: 0, my: 0 }; }
  if (e.recT > 0) { e.recT -= dt; e.face = lerpAngle(e.face, Math.atan2(dy, dx), 1 - Math.pow(0.2, dt)); return { mx: 0, my: 0 }; }
  if (e.fleeT > 0 || e.carryWeapon || e.chargeT > 0 || e.cast) return null;
  const near = d < e.r + p.r + S.reach * 0.75;
  if (near && !e.stepBack && e.atkCd <= 0 && !G.dialogue && (t.boss ? !restNow() : turnFree())) {
    PACK.t = 0; if (PACK.bold === e) { PACK.bold = null; e.stepBack = 2.5; } // one blow, and back to the others
    e.windMax = e.windT = offBeat(e, S.tell * rand(0.95, 1.1) * tellTime());
    e.windA = Math.atan2(dy, dx);
    R.flashes.push({ x: e.x + Math.cos(e.windA) * 10, y: e.y + Math.sin(e.windA) * 10, life: 0.12, color: '#ffb09a', h: (t.fly || 0) + bodyHeight(e) * 0.8 });
    sfx(t.mass >= 2.5 ? 'tellHeavy' : 'tell', 0.7);
    if (G.prologue && !G.prologue.taught.dodge) {
      G.prologue.taught.dodge = true;
      lesson('dodge', `It is about to strike: SHIFT rolls clear. Roll at the last moment to slow time`, 6.5);
      slowMotion(1.6, 0.35);
    }
    return { mx: 0, my: 0 };
  }
  // Waiting for a turn: circle just out of reach instead of leaning on the hero. After a while one of them comes in by itself (PRESS, js/data.js).
  const turn = e.atkCd <= 0 && turnFree() && !G.dialogue, bold = turn && !near && !t.boss && comesIn(e, dt, d);
  if (!t.boss && !t.ranged && d < 135 && (!turn || !near && !bold || e.stepBack > 0) && d < e.r + p.r + S.reach + 26) {
    if (e.stepBack > 0 && ((e.stepBack -= dt) <= 0 || d > e.r + p.r + S.reach + 6)) e.stepBack = 0; const out = e.stepBack ? -1.4 : d < e.r + p.r + S.reach * 0.7 ? -0.5 : 0;
    return { mx: (dx / d) * out - (dy / d) * e.strafe * 0.5, my: (dy / d) * out + (dx / d) * e.strafe * 0.5 };
  }
  return null;
}
// A pack that circles and circles looks broken: when nobody has struck for a while, the one whose turn it is steps in.
const PACK = { t: 0, at: -1, wait: 1, bold: null };
function comesIn(e, dt, d) {
  const w = pressWait(); if (w <= 0) return true; if (PACK.bold === e) return true; if (PACK.bold && !PACK.bold.dead && dist(PACK.bold.x, PACK.bold.y, G.player.x, G.player.y) < 260) return false;
  if (e.type.ranged || d > 160) return false; if (PACK.at > G.time) PACK.t = PACK.at = 0; if (PACK.at !== G.time) { if (G.time - PACK.at > 3) PACK.t = 0; PACK.at = G.time; PACK.t += dt; }
  if (PACK.t < w * PACK.wait) return false; PACK.t = 0; PACK.wait = rand(0.8, 1.2); PACK.bold = e; return true;
}
const bodyHeight = e => { const v = R.views.get(e); return v ? v.userData.height || 1.8 : 1.8; };

function resolveStrike(e, S) {
  const p = G.player, reach = e.r + p.r + S.reach;
  const inside = (x, y) => dist(e.x, e.y, x, y) < reach && angleDiff(e.windA, Math.atan2(y - e.y, x - e.x)) < S.half + 0.12;
  const rolled = G.time - (p.dashAt ?? -9) < 0.32;
  if (rolled && (inside(p.x, p.y) || inside(p.dashFx, p.dashFy))) { perfectDodge(); return; }
  if (!inside(p.x, p.y)) return;
  if (hurtPlayer(Math.round(e.damage * S.damage), e.x, e.y)) {
    if (e.type.lifesteal) e.hp = Math.min(e.maxHp, e.hp + e.damage * e.type.lifesteal);
    if (e.type.steals === 'gold') stealGold(e);
    if (e.type.steals === 'weapon') stealWeapon(e);
  }
}

// A hit throws light enemies off balance and breaks their attack; heavy ones only flinch at finishers.
function staggerEnemy(e, w, crit, melee) {
  const t = e.type, big = w.finisher || w.stun || crit;
  if (t.boss) return;
  if (t.mass >= 2.5 && !big) return;
  if (!melee && !big) { e.flinch = 0.6; return; }
  // Early in the wind-up a hit breaks the attack; past half way, or twice in a row, only a heavy blow does.
  if (e.windT > 0 && !big && ((e.guardT || 0) > G.time || e.windT < e.windMax * 0.55)) return;
  if (e.windT > 0) { e.windT = 0; e.guardT = G.time + 1.6; e.atkCd = Math.max(e.atkCd, 0.5); }
  e.stagT = Math.max(e.stagT || 0, big ? 0.42 : 0.15);
}

// ---------- Bosses: every special move is announced ----------

const CASTS = { volley: 0.65, nova: 0.8, charge: 0.75, summon: 0.6, blink: 0.35, slam: 0.45 };
const RESTS = { volley: 0.7, nova: 1.0, charge: 1.1, summon: 0.5, blink: 0, slam: 0.9 };

function beginCast(e, move, a) {
  const fast = (e.enraged ? 0.82 : 1) * tellTime();
  e.cast = { move, a, t: CASTS[move] * fast, max: CASTS[move] * fast };
  const T = e.cast.max;
  if (SIGNATURES[move]) SIGNATURES[move].tell(e, a, T);
  if (move === 'charge') G.telegraphs.push({ kind: 'lane', owner: e, x: e.x, y: e.y, a, len: e.type.speed * 3.2 * 0.8 + e.r, wide: e.r * 2.1, t: T, max: T });
  if (move === 'volley') G.telegraphs.push({ kind: 'fan', owner: e, x: e.x, y: e.y, a, r: 330, half: 0.5, t: T, max: T });
  if (move === 'nova') G.telegraphs.push({ kind: 'nova', owner: e, x: e.x, y: e.y, r: e.r + 90, t: T, max: T });
  R.flashes.push({ x: e.x, y: e.y, life: 0.16, color: '#ff9a7a', big: true });
  sfx('tellHeavy');
}
// While a move is being prepared. Returns true if the boss is busy.
function updateCast(e, dt) {
  const c = e.cast;
  if (!c) return false;
  c.t -= dt;
  e.face = lerpAngle(e.face, c.a, 1 - Math.pow(0.001, dt));
  if (c.t > 0) return true;
  e.cast = null;
  bossMove(e, c.move, c.a);
  e.recT = RESTS[c.move] * (e.enraged ? 0.75 : 1);
  return true;
}
// Half health: a roar that throws you back, then a faster fight.
function enrage(e) {
  e.enraged = true;
  e.cast = null; e.windT = 0; e.recT = 1.1;
  G.telegraphs = G.telegraphs.filter(t => t.owner !== e);
  const p = G.player, d = dist(p.x, p.y, e.x, e.y) || 1;
  if (d < 320) { p.kbx += ((p.x - e.x) / d) * 900; p.kby += ((p.y - e.y) / d) * 900; }
  R.rings.push({ x: e.x, y: e.y, r: 0, max: 380, life: 0.7, color: '#ff5a3a' });
  shockwave(e.x, e.y, 1.2);
  shakeCamera(24);
  stopTime(0.12);
  slowMotion(0.7, 0.3);
  sfx('roar');
  sparks(e.x, e.y, e.type.color, 50, 2, 0, 0, 2.4);
  toast(`${e.type.name} is enraged`, '#ff8a7a');
  changeArena(e);
  if (e.type.boss.minion) for (let i = 0; i < Math.min(2, dial('slots')); i++) spawnEnemy(e.type.boss.minion, ZONE_BY_ID[e.zone], {}, { x: e.x, y: e.y });
}

// ---------- Impact: everything that answers a hit ----------

const surfaceOf = t => (t.robot ? 'metal' : t.model.golem || t.model.skeleton ? 'stone' : 'flesh');

function impactFeedback(e, w, dirX, dirY, crit, melee, killed) {
  const h = (e.type.fly || 0) + Math.min(1.5, bodyHeight(e) * 0.6), big = w.finisher || crit || killed, s = surfaceOf(e.type);
  const x = e.x - dirX * e.r * 0.6, y = e.y - dirY * e.r * 0.6;
  sparks(x, y, s === 'metal' ? '#ffd08a' : s === 'stone' ? '#ffe9c8' : shadeHex(e.type.color, 0.45), big ? 20 : 9, h, dirX, dirY, big ? 1.7 : 1.1);
  R.flashes.push({ x, y, life: 0.07, color: w.glow || '#fff2d8', h, size: big ? 2.6 : 1.5 });
  if (s !== 'metal') for (let i = 0; i < (big ? 5 : 2); i++) puff(x + rand(-6, 6), y + rand(-6, 6), s === 'stone' ? '#a99f90' : '#8f8474', h + rand(-0.2, 0.2)); // dust out of the clothes
  e.lean = Math.min(1, (e.lean || 0) + (big ? 1 : 0.68)); e.leanX = dirX; e.leanY = dirY;
  if (!melee) { sfx(crit ? 'crit' : 'hit', 0.55); return; }
  stopTime(killed ? 0.085 : w.finisher ? 0.1 : crit ? 0.075 : e.type.mass >= 2.5 ? 0.055 : 0.045);
  shakeCamera(killed || w.finisher ? 11 : crit ? 8 : 4);
  kickCamera(dirX, dirY, big ? 0.3 : 0.13);
  if (big) { flashLight(x, y, w.glow || '#ffd8a0', 5); R.punch = Math.max(R.punch, 0.7); }
  sfx(s === 'metal' ? 'hitMetal' : s === 'stone' ? 'hitStone' : 'hitFlesh', big ? 1 : 0.75);
  if (w.finisher || crit) sfx('thump', 0.9);
}

// Kills: pieces fly, and the last enemy standing gets a slow, close moment.
function killFeedback(e, dirX = 0, dirY = 0) {
  const p = G.player;
  e.killX = dirX; e.killY = dirY;
  if (e.type.boss) {
    slowMotion(1.6, 0.16); stopTime(0.16); impactFlash(0.75); shockwave(e.x, e.y, 1.6);
    R.zoomPunch = 1; flashLight(e.x, e.y, '#fff0d0', 12); sfx('impact', 0.9);
    return;
  }
  const others = G.enemies.some(o => o !== e && !o.dead && o.spawnT <= 0 && !o.fleeT && dist(o.x, o.y, p.x, p.y) < 420);
  if (!others && dist(e.x, e.y, p.x, p.y) < 240 && (G.lastSlow || 0) < G.time - 6) {
    G.lastSlow = G.time;
    slowMotion(0.5, 0.22);
    R.zoomPunch = 1;
    shockwave(e.x, e.y, 0.5);
  }
}

// ---------- Effects ----------

const SPARK_MAX = 420;
function initFeel() {
  R.sparks = [];
  R.debris = [];
  R.punch = 0; R.rush = 0; R.flash = 0;
  R.wave = { x: 0, y: 0, t: 9, s: 0 };
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), m, SPARK_MAX);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.setColorAt(0, tmpColor.set('#fff'));
  im.count = 0; im.frustumCulled = false;
  R.sparkMesh = im;
  R.scene.add(im);
  R.fxLight = new THREE.PointLight('#ffffff', 0, 14, 1.6);
  R.scene.add(R.fxLight);
  R.tells = [];
  R.arcs = [];
  R.scorch = [];
}

// Streaks of light thrown along a direction (dx, dy; zero = all around).
function sparks(x, y, color, n, h = 1.1, dx = 0, dy = 0, power = 1, thin = 1) { // thin: how thick and how long, 1 is a blow in a fight
  if (!isHighGfx()) n = Math.ceil(n / 2);
  const base = Math.atan2(dy, dx), all = !dx && !dy;
  for (let i = 0; i < n && R.sparks.length < SPARK_MAX; i++) {
    const a = all ? rand(0, TAU) : base + (Math.random() + Math.random() - 1) * 1.1, v = rand(4, 13) * power, life = rand(0.16, 0.42);
    R.sparks.push({ x: x / PX, y: h + rand(-0.15, 0.15), z: y / PX, vx: Math.cos(a) * v, vy: rand(-1, 5) * Math.sqrt(power), vz: Math.sin(a) * v, life, max: life, w: rand(0.014, 0.034) * thin, l: thin,
      color: new THREE.Color(color).multiplyScalar(2.2) });
  }
}
function flashLight(x, y, color, power) {
  if (!R.fxLight) return;
  R.fxLight.color.set(color); R.fxLight.intensity = Math.max(R.fxLight.intensity, power);
  R.fxLight.position.set(x / PX, 1.6 + hillAt(x / PX, y / PX), y / PX);
}
function shockwave(x, y, s) { R.wave = { x: x / PX, y: y / PX, t: 0, s }; }
function impactFlash(a) { R.flash = Math.max(R.flash, a); }

// A crescent of light that follows a swing. kind: 'arc' (cut), 'spin' (finisher) or 'thrust'.
const ARC_FRAG = `uniform vec3 color; uniform float k, arc, flip, seed; varying vec2 vP;
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 127.1 + seed) * 43758.5), fract(sin((i + 1.0) * 127.1 + seed) * 43758.5), f); }
  void main() {
    float r = length(vP), a = atan(vP.y, vP.x) * flip;
    float u = a / arc + 0.5;
    if (u < 0.0 || u > 1.0) discard;
    float head = k * 1.9, tail = head - (arc > 5.0 ? 0.55 : 0.85);
    float body = smoothstep(tail, head, u) * step(u, head) * (1.0 - smoothstep(0.55, 1.0, k));
    float thin = arc > 5.0 ? 0.74 : mix(0.5, 0.82, u);                       // the crescent narrows behind the blade
    float band = smoothstep(thin, 0.97, r) * smoothstep(1.0, 0.985, r);
    float streak = 0.55 + 0.45 * n1(r * 34.0);
    float edge = pow(smoothstep(0.8, 0.99, r), 3.0);
    float al = body * band * streak;
    gl_FragColor = vec4(color * al * 0.55 + mix(color, vec3(1.0), 0.6) * edge * body * 1.25, 1.0);
  }`;
function addArc(p, w, kind) {
  let arcM = R.arcs.find(m => !m.visible);
  if (!arcM) {
    if (R.arcs.length > 7) return;
    arcM = new THREE.Group();
    const m = new THREE.Mesh(geo('arc-ring', () => new THREE.RingGeometry(0.3, 1, 64, 1)), new THREE.ShaderMaterial({ vertexShader: GROUND_VERT, fragmentShader: ARC_FRAG,
      uniforms: { uHill: HILL_UNIFORM, color: { value: new THREE.Color() }, k: { value: 0 }, arc: { value: 2 }, flip: { value: 1 }, seed: { value: 0 } },
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    const tilt = new THREE.Group();
    tilt.add(m); arcM.add(tilt);
    const st = new THREE.Mesh(geo('thrust', () => { const g = new THREE.ConeGeometry(1, 1, 8, 1, true); g.rotateZ(-Math.PI / 2); g.translate(0.5, 0, 0); return g; }),
      new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    arcM.add(st);
    arcM.userData = { m, tilt, st };
    R.arcs.push(arcM);
    R.scene.add(arcM);
  }
  const d = arcM.userData, col = w.glow || (w.cls === 'spear' ? '#bfeaff' : '#e8f4ff');
  arcM.visible = true;
  d.t = 0; d.kind = kind;
  d.dur = kind === 'thrust' ? 0.16 : kind === 'spin' ? 0.42 : 0.26;
  arcM.position.set(p.x / PX, 1.12, p.y / PX);
  arcM.rotation.y = -p.angle;
  d.m.visible = kind !== 'thrust'; d.st.visible = kind === 'thrust';
  if (kind === 'thrust') {
    d.len = (spearGeometry(w, 1).tip + 16) / PX;
    d.st.material.color.set(col).multiplyScalar(1.6);
    d.near = firstPerson() ? 1.3 : 0; // from the eyes the streak starts ahead of the hands, not in the lens
    d.st.position.set(0.3 + d.near, 0.06, SPEAR_SIDE / PX);
  } else {
    const reach = ((w.cls === 'spear' ? spearGeometry(w, 0.75).tip : w.reach) + (kind === 'spin' ? 16 : 6)) / PX;
    const u = d.m.material.uniforms;
    u.color.value.set(col); u.arc.value = kind === 'spin' ? TAU * 0.999 : (w.arc || 2) * 1.12; u.seed.value = Math.random() * 50;
    u.flip.value = kind === 'spin' ? 1 : p.combo % 2 ? -1 : 1;
    d.m.scale.setScalar(reach);
    d.tilt.rotation.x = kind === 'spin' ? 0.06 : (p.combo % 2 ? -0.42 : 0.42);
  }
}

// Breaks a creature or machine into its parts, thrown along the killing blow.
function shatter(view, e) {
  const parts = [];
  view.updateMatrixWorld(true);
  if (view.userData.kind === 'sculpt') {
    // Sculpted bodies break along their joints, each piece starting where it was.
    const u = view.userData, mt = sculptMaterial(u.sc.def.hide, u.sc.def.veins);
    for (const pc of sculptPieces(u.sc)) { const b = u.skin.skeleton.bones[pc.bone]; parts.push({ geometry: pc.geometry, material: mt, userData: {}, matrixWorld: b.matrixWorld }); }
  } else view.traverse(o => { if (o.isMesh && o.visible && !o.isSkinnedMesh && parts.length < 30) parts.push(o); });
  const dx = e.killX || 0, dz = e.killY || 0, big = e.type.boss ? 1.8 : 1;
  for (const o of parts) {
    const m = new THREE.Mesh(o.geometry, o.userData.baseMat || o.material);
    o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
    m.castShadow = true;
    const a = rand(0, TAU), v = rand(0.6, 2.6) * big;
    m.userData = { vx: Math.cos(a) * v + dx * rand(2, 6.5), vy: rand(2, 5.5) * Math.sqrt(big), vz: Math.sin(a) * v + dz * rand(2, 6.5), sx: rand(-9, 9), sy: rand(-9, 9), t: 0, life: rand(1.3, 2.2) * big, s: m.scale.clone() };
    R.scene.add(m);
    R.debris.push(m);
  }
  while (R.debris.length > 120) R.scene.remove(R.debris.shift());
}

// Cracked, burnt ground left by heavy blows.
function scorch(x, y, r) {
  let m = R.scorch.length < 14 ? null : R.scorch.shift();
  if (!m) {
    m = new THREE.Mesh(geo('scorch', () => new THREE.PlaneGeometry(2, 2, 14, 14)), new THREE.MeshBasicMaterial({ map: scorchTexture(), transparent: true, depthWrite: false, color: '#000000', polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2;
    R.scene.add(m);
  }
  m.position.set(x / PX, 0.035 + R.scorch.length * 0.0008, y / PX);
  m.rotation.z = rand(0, TAU);
  m.scale.setScalar(r / PX);
  m.userData.t = 0;
  m.visible = true;
  R.scorch.push(m);
}
let SCORCH_TEX = null;
function scorchTexture() {
  if (SCORCH_TEX) return SCORCH_TEX;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d'), rnd = seededRandom(5);
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 120);
  g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 15; i++) {
    let a = (i / 15) * TAU + rnd() * 0.3, x = 128, y = 128; c.lineWidth = 3.4;
    for (let k = 0; k < 7; k++) { const l = 8 + rnd() * 11; a += (rnd() - 0.5) * 0.7; c.beginPath(); c.moveTo(x, y); x += Math.cos(a) * l; y += Math.sin(a) * l; c.lineTo(x, y); c.stroke(); c.lineWidth *= 0.76; }
  }
  return (SCORCH_TEX = new THREE.CanvasTexture(cv));
}

// Ground warnings. One small shader draws them all: a bright edge and a fill that closes as the blow comes.
const TELL_FRAG = `uniform float k, half1, kind, len; uniform vec3 color; varying vec2 vP;
  void main() {
    float a = 0.0;
    if (kind < 0.5) {                                  // fan: a strike in front of the enemy
      float r = length(vP), an = abs(atan(vP.y, vP.x));
      if (r > 1.0 || an > half1) discard;
      float side = smoothstep(0.05, 0.0, (half1 - an) * r) , rim = smoothstep(0.93, 0.985, r);
      a = max(max(side, rim) * 0.85, step(r, k) * (0.22 + 0.5 * smoothstep(k - 0.25, k, r)));
      a *= smoothstep(0.12, 0.3, r);
    } else if (kind < 1.5) {                           // disc
      float r = length(vP); if (r > 1.0) discard;
      a = max(smoothstep(0.94, 0.99, r) * 0.9, step(r, k) * (0.18 + 0.45 * smoothstep(k - 0.2, k, r)));
    } else {                                           // lane: x 0..1 along the charge
      vec2 q = vP; if (q.x < 0.0 || abs(q.y) > 1.0) discard;
      float chev = step(0.5, fract(q.x * len * 0.5 - abs(q.y) * 0.45 - k * 2.0));
      a = max(smoothstep(0.86, 0.97, abs(q.y)) * 0.9, (0.14 + 0.2 * chev) * smoothstep(1.0, 0.7, q.x) + step(q.x, k) * 0.2);
    }
    gl_FragColor = vec4(color * (1.0 + k * k * 1.4), a * (0.55 + 0.45 * k));
    #include <encodings_fragment>
  }`;
function tellMesh(i) {
  if (R.tells[i]) return R.tells[i];
  const m = new THREE.Mesh(geo('tell-plane', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ vertexShader: GROUND_VERT, fragmentShader: TELL_FRAG,
    uniforms: { uHill: HILL_UNIFORM, k: { value: 0 }, half1: { value: 0.8 }, kind: { value: 0 }, len: { value: 1 }, color: { value: new THREE.Color('#ff4a26') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.rotation.order = 'YXZ';
  m.renderOrder = 2;
  R.scene.add(m);
  return (R.tells[i] = m);
}
function syncTells() {
  let n = 0;
  const put = (kind, x, y, a, sx, sy, k, half = 0.8) => {
    const m = tellMesh(n++), u = m.material.uniforms;
    m.visible = true;
    m.position.set(x / PX, 0.07, y / PX);
    m.rotation.set(-Math.PI / 2, -a, 0);
    m.scale.set(sx / PX, sy / PX, 1);
    u.kind.value = kind; u.k.value = clamp(k, 0, 1); u.half1.value = half; u.len.value = sx / PX;
  };
  for (const e of G.enemies) {
    if (!(e.windT > 0)) continue;
    const S = strikeOf(e.type), r = e.r + G.player.r + S.reach;
    put(0, e.x, e.y, e.windA, r, r, 1 - e.windT / e.windMax, S.half);
  }
  for (const t of G.telegraphs) {
    if (t.t > t.max) continue; // not announced yet
    const k = 1 - t.t / t.max;
    if (t.kind === 'lane') put(2, t.x, t.y, t.a, t.len, t.wide / 2, k);
    else if (t.kind === 'fan') put(0, t.x, t.y, t.a, t.r, t.r, k, t.half);
    else put(1, t.x, t.y, 0, t.r, t.r, k);
  }
  for (; n < R.tells.length; n++) R.tells[n].visible = false;
}

// A coloured edge light on every enemy, so they stand out from any background; it flares while one winds up.
function rimLight(view, e) {
  const u = { dis: { value: 0 }, rimCol: { value: new THREE.Color(e.night ? '#b46aff' : e.type.boss ? '#ff6a3a' : '#ff8a5a') }, rimK: { value: 0.5 }, hitK: { value: 0 } };
  view.userData.rim = u;
  view.traverse(o => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial || o.userData.rimmed) return; // (a driver came with his own)
    const src = o.material, m = src.clone();
    m.onBeforeCompile = (sh, r) => {
      if (src.onBeforeCompile) src.onBeforeCompile(sh, r);
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform vec3 rimCol; uniform float rimK, hitK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n { float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), gap = smoothstep(0.8, 6.0, length(vViewPosition)); totalEmissiveRadiance += rimCol * rimK * (0.25 + 0.75 * gap) * pow(edge, 2.6) + hitK * vec3(1.0, 0.5, 0.26) * (0.1 + 0.3 * gap + 1.1 * edge * edge * (0.45 + 0.55 * gap)); }');
    };
    const key = src.customProgramCacheKey();
    m.customProgramCacheKey = () => 'rim' + key;
    m.skinning = src.skinning;
    o.material = m;
    o.userData.rimmed = true;
  });
}

// Lean, recoil and wind-up of any enemy model, on top of its own animation.
const weakK = (e, dt) => { const w = !e.dead && !e.type.boss && !e.storyBoss && !e.type.rooted && !e.cart && e.spawnT <= 0 && e.hp > 0 && e.hp < e.maxHp * 0.25 ? 1 : 0; return (e.weak = clamp((e.weak || 0) + clamp(w - (e.weak || 0), -dt * 3, dt * 3), 0, 1)); };
function poseEnemy(e, v) {
  v.rotation.order = 'YXZ';
  const wind = e.windT > 0 ? 1 - e.windT / e.windMax : e.cast ? 1 - e.cast.t / e.cast.max : 0;
  const strike = e.strikeT > 0 ? 1 : 0;
  v.userData.wind = e.windT > 0 ? easeIO(wind) : 0; v.userData.cast = !!e.cast;
  e.leanNow = (e.leanNow || 0) + ((-0.3 * easeIO(wind) + strike * 0.42) - (e.leanNow || 0)) * Math.min(1, R.realDt * 22);
  const human = v.userData.kind === 'human' ? 0.45 : v.userData.kind === 'sculpt' ? 0.3 : 1;
  v.userData.castK = e.cast ? wind : 0;
  let rx = e.leanNow * human, rz = 0;
  if (e.lean > 0) {
    // Tip away from the blow, whichever side it came from.
    const f = Math.cos(e.face) * e.leanX + Math.sin(e.face) * e.leanY, s = -Math.sin(e.face) * e.leanX + Math.cos(e.face) * e.leanY;
    const k = e.lean * e.lean * 0.5 / Math.max(1, e.type.mass * 0.7);
    rx += f * k; rz += s * k;
    e.lean = Math.max(0, e.lean - R.dt * 4.2);
  }
  const w = weakK(e, R.dt); if (w > 0) { // under a quarter of its life: it sways, bends and now and then nearly falls; a machine sheds sparks and smoke
    const q = G.time * 2.1 + (e.x0 || (e.x0 = Math.random() * 9)), trip = Math.pow(Math.max(0, Math.sin(q * 0.55)), 14), side = Math.sin(q * 0.31) > 0 ? 1 : -1, big = 1 / Math.max(1, e.type.mass * 0.5);
    rx += w * (0.13 + 0.05 * Math.sin(q * 1.7) + 0.30 * trip * big); rz += w * (0.10 * Math.sin(q) + 0.22 * side * trip * big);
    if (R.dt > 0 && trip > 0.6 && e.tripAt !== Math.floor(q)) {
      e.tripAt = Math.floor(q); const h = (e.type.fly || 0) + bodyHeight(e) * 0.6; if (surfaceOf(e.type) === 'metal') { sparks(e.x, e.y, '#ffc27a', 7, h, 0, 0, 0.8, 0.7); for (let i = 0; i < 3; i++) puff(e.x + rand(-8, 8), e.y + rand(-8, 8), '#3a3632', h + 0.2 * i); } else for (let i = 0; i < 4; i++) puff(e.x + rand(-14, 14), e.y + rand(-14, 14), '#8f8474', 0.1);
    }
  }
  v.rotation.x = rx; v.rotation.z = rz;
  if (v.userData.rim) v.userData.rim.rimK.value = v.userData.kind === 'human' ? 0.55 + wind * 2.6 : v.userData.kind === 'sculpt' ? 0.14 + wind * 1.3 : 0.16 + wind * 0.9;
  if (e.cast || e.windT > 0) { const j = wind * 0.018; v.position.x += rand(-j, j); v.position.z += rand(-j, j); }
  if (e.recT > 0 && (e.type.boss || e.type.mass >= 2.5) && Math.random() < 0.12) puff(e.x + rand(-14, 14), e.y + rand(-14, 14), '#cfd8dc', bodyHeight(e) * 0.8);
}

// Enemies that arrive from the sky: a streak of light, then a landing.
function dropIn(e, v) {
  const secs = e.dropS || 0.5, k = clamp(e.spawnT / secs, 0, 1);
  v.scale.setScalar(1);
  v.position.y += (e.dropH ? 1 - (1 - k) * (1 - k) : k * k) * (e.dropH || 26);
  v.visible = e.spawnT < secs;
  if (v.visible && k > 0.05 && Math.random() < 0.8) sparks(e.x, e.y, '#ff8a5a', 3, v.position.y + 1.6, 0, 0, 0.4);
  if (e.spawnT <= 0.02 && !e.landed) {
    e.landed = true;
    R.rings.push({ x: e.x, y: e.y, r: 0, max: 90, life: 0.4, color: '#ff8a5a' });
    burst(e.x, e.y, '#b8a890', 16, 0.2);
    scorch(e.x, e.y, 46);
    const heavy = e.type.mass >= 2.5;
    shakeCamera(heavy ? 18 : 9);
    if (heavy) { shockwave(e.x, e.y, 0.8); flashLight(e.x, e.y, '#ff9a5a', 7); sfx('impact', 0.5); }
    sfx('land');
  }
}

function updateFeelGfx(dt) {
  SC_TIME.value += dt;
  syncHazards(dt);
  const rd = R.realDt || dt, p = G.player;
  // Sparks: stretched along their flight.
  const list = R.sparks, im = R.sparkMesh;
  let n = 0;
  for (const s of list) {
    s.life -= dt;
    if (s.life <= 0) continue;
    const drag = Math.pow(0.02, dt);
    s.vx *= drag; s.vz *= drag; s.vy -= 14 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.y < 0.04) { s.y = 0.04; s.vy = Math.abs(s.vy) * 0.4; }
    list[n++] = s;
  }
  list.length = n;
  for (let i = 0; i < n; i++) {
    const s = list[i], v = Math.hypot(s.vx, s.vy, s.vz), k = s.life / s.max;
    dummy.position.set(s.x, s.y, s.z);
    dummy.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz + 1e-4);
    dummy.scale.set(s.w * k, s.w * k, 0.04 * (s.l || 1) + v * 0.028 * k * (s.l || 1));
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    im.setColorAt(i, s.color);
  }
  dummy.scale.set(1, 1, 1);
  im.count = n;
  im.instanceMatrix.needsUpdate = true;
  im.instanceColor.needsUpdate = true;

  for (const a of R.arcs) {
    if (!a.visible) continue;
    const d = a.userData;
    d.t += dt;
    const k = d.t / d.dur;
    if (k >= 1) { a.visible = false; continue; }
    if (p && G.running) a.position.set(p.x / PX, 1.12, p.y / PX);
    if (d.kind === 'thrust') { const w = (d.near ? 0.07 : 0.16) * (1 - k) + 0.01; d.st.scale.set(Math.max(0.6, d.len - d.near) * Math.min(1, 0.5 + k * 2.4), w, w); d.st.material.opacity = 0.7 * (1 - k); }
    else d.m.material.uniforms.k.value = k;
  }

  for (let i = R.debris.length - 1; i >= 0; i--) {
    const m = R.debris[i], u = m.userData;
    u.t += dt; u.vy -= 15 * dt;
    m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt;
    if (m.position.y < 0.12) { m.position.y = 0.12; if (u.vy < -2) u.vy *= -0.35; else u.vy = 0; u.vx *= 0.7; u.vz *= 0.7; u.sx *= 0.6; u.sy *= 0.6; }
    m.rotateX(u.sx * dt); m.rotateY(u.sy * dt);
    const left = u.life - u.t;
    if (left < 0.5) m.scale.copy(u.s).multiplyScalar(Math.max(0.001, left * 2));
    if (left <= 0) { R.scene.remove(m); R.debris.splice(i, 1); }
  }
  for (const m of R.scorch) { m.userData.t += dt; m.material.opacity = clamp((16 - m.userData.t) / 5, 0, 0.8); m.visible = m.material.opacity > 0; }

  R.fxLight.intensity = R.fxLight.intensity < 0.03 ? 0 : R.fxLight.intensity * Math.pow(0.0004, rd);
  R.punch = Math.max(0, R.punch - rd * 3.4);
  R.flash = Math.max(0, R.flash - rd * 2.2);
  const dashing = G.title || !p ? 0 : p.dashT > 0 ? 1 : G.kart ? clamp((G.kart.speed - 380) / 460, 0, 1) * (G.kart.boostT > 0 ? 0.9 : 0.45) : 0;
  R.rush += (dashing - R.rush) * Math.min(1, rd * (dashing ? 22 : 7));
  if (!POST.comp) return;
  const u = POST.comp.uniforms;
  u.punch.value = R.punch; u.rush.value = R.rush;
  u.focus.value += ((G.focusT > 0 ? 1 : 0) - u.focus.value) * Math.min(1, rd * 9);
  const hp = p && G.running && !G.title ? p.hp / maxHp() : 1;
  u.danger.value = hp < 0.3 ? (0.55 + 0.35 * Math.sin(performance.now() / 260)) * (1 - hp / 0.3) + 0.2 : 0;
  u.flash.value.w = Math.min(0.9, R.flash);
  const w = R.wave;
  w.t += rd;
  if (w.t < 0.7) {
    tmpV.set(w.x, 0.8, w.y).project(R.camera);
    u.shock.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, w.t * 1.15, tmpV.z < 1 ? w.s * (1 - w.t / 0.7) : 0);
  } else u.shock.value.w = 0;
}
