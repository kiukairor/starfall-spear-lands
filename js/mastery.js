// For people who like to get good at it. Four things: a riposte for every kind of weapon after a perfect dodge, bosses you
// can break with three of them, enemies on Starbreaker that read a player who repeats themselves, and the Echoes: every
// boss you have beaten waits in its arena for a rematch at full strength, with a prize for each and one for all seven.
// Also Sera's part in the last fight, which depends on what you told her above Pyra.

// ---------- Ripostes ----------

const RIPOSTES = { spear: 'IMPALE', blade: 'MOONCUT', daggers: 'FLICKER', hammer: 'QUAKE', gun: 'DEADEYE' };
const inReach = (x, y, r) => G.enemies.filter(e => !e.dead && e.spawnT <= 0 && !e.invuln && dist(x, y, e.x, e.y) < r + e.r);

// The double-damage hit after a perfect dodge has landed on e: now the weapon shows what it can do.
function riposte(e, w) {
  const p = G.player, cls = isRanged(w) ? 'gun' : w.cls, a = Math.atan2(e.y - p.y, e.x - p.x), cos = Math.cos(a), sin = Math.sin(a), half = Object.assign({}, w, { damage: w.damage * 0.9, finisher: true, riposte: true });
  if (!RIPOSTES[cls]) return;
  G.read = null;
  floater(p.x, p.y, RIPOSTES[cls], '#ffe2a0', 2.9, 'word');
  sfx('finisher', 1.1); flashLight(e.x, e.y, w.glow || '#ffe2a0', 7); stopTime(0.09); kickCamera(cos, sin, 0.35);
  if (cls === 'spear') { // straight through everyone behind them
    p.kbx += cos * 620; p.kby += sin * 620; p.invuln = Math.max(p.invuln, 0.3);
    for (const q of inReach(p.x, p.y, 330)) if (q !== e && distToSegment(q.x, q.y, p.x, p.y, p.x + cos * 330, p.y + sin * 330) < q.r + 26) damageEnemy(q, half, cos, sin, true);
    for (let i = 1; i < 7; i++) sparks(p.x + cos * i * 52, p.y + sin * i * 52, w.glow || '#d8fbff', 7, 1.1, cos, sin, 1.3);
  } else if (cls === 'blade') { // a full moon of steel: everyone near, and every shot in the air
    for (const q of inReach(p.x, p.y, 170)) if (q !== e) damageEnemy(q, half, (q.x - p.x) / (dist(q.x, q.y, p.x, p.y) || 1), (q.y - p.y) / (dist(q.x, q.y, p.x, p.y) || 1), true);
    for (const s of G.projectiles) if (dist(s.x, s.y, p.x, p.y) < 260) { s.life = 0; sparks(s.x, s.y, '#d8fbff', 6, 1.2); }
    R.rings.push({ x: p.x, y: p.y, r: 20, max: 190, life: 0.35, color: w.glow || '#d8fbff' }); shockwave(p.x, p.y, 0.6);
  } else if (cls === 'daggers') { G.flicker = { n: 4, t: 0.05, w: half, last: e }; p.invuln = Math.max(p.invuln, 0.8); }
  else if (cls === 'hammer') { // the ground gives way
    for (const q of inReach(e.x, e.y, 210)) { if (!q.type.boss) q.stunT = Math.max(q.stunT || 0, 1.9); if (q !== e) damageEnemy(q, half, (q.x - e.x) / (dist(q.x, q.y, e.x, e.y) || 1), (q.y - e.y) / (dist(q.x, q.y, e.x, e.y) || 1)); }
    R.rings.push({ x: e.x, y: e.y, r: 10, max: 250, life: 0.5, color: w.glow || '#ffd08a' }); scorch(e.x, e.y, 120); shockwave(e.x, e.y, 1.1); shakeCamera(20); sfx('boom');
  }
  if (e.type.boss && !e.dead) crackBoss(e);
}
// Two knives, four places at once.
function updateFlicker(dt) {
  const F = G.flicker, p = G.player;
  if (!F || (F.t -= dt) > 0) return;
  F.t = 0.11;
  const list = inReach(p.x, p.y, 300).sort((a, b) => (a === F.last) - (b === F.last) || dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y)), e = list[0];
  if (!e || F.n-- <= 0) { G.flicker = null; return; }
  const a = Math.atan2(e.y - p.y, e.x - p.x), r = e.r + p.r + 14, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r;
  burst(p.x, p.y, F.w.glow || '#ff8aa8', 8, 1);
  if (!blockedAt(x, y, p.r)) { p.x = x; p.y = y; p.angle = a + Math.PI; }
  F.last = e; damageEnemy(e, F.w, -Math.cos(a), -Math.sin(a), true); sfx('swing', 1.2);
}
// Three ripostes and a boss goes down on one knee: hit it with everything.
const CRACKS = 3;
function crackBoss(e) {
  if (e.brokenT > 0) return;
  e.cracks = (e.cracks || 0) + 1;
  if (e.cracks < CRACKS) { floater(e.x, e.y, `CRACK ${e.cracks}/${CRACKS}`, '#ffb35c', bodyHeight(e) * 0.8, 'word'); return; }
  e.cracks = 0; e.brokenT = 4; e.cast = null; e.windT = 0; e.strikeT = 0; e.chargeT = 0; e.recT = 4;
  G.telegraphs = G.telegraphs.filter(t => t.owner !== e);
  floater(e.x, e.y, 'BROKEN', '#ffe2a0', bodyHeight(e) * 0.9, 'word');
  slowMotion(0.9, 0.2); impactFlash(0.5); shockwave(e.x, e.y, 1.4); shakeCamera(22); R.zoomPunch = 1;
  sparks(e.x, e.y, '#ffe2a0', 60, 1.6, 0, 0, 2.2); sfx('impact', 0.8);
  lesson('broken', 'It is broken: every blow does half as much again', 4);
}

// What skill and habit do to a blow (called from damageEnemy). Returns a factor.
function bladeSkill(e, w, counter) {
  let k = 1 + 0.03 * embers();
  if (e.brokenT > 0) k *= 1.5;
  if (!challenge().reads || !w.id || w.riposte || w.id === 'deflect') return k;
  const r = G.read && G.time - G.read.at < 7 ? G.read : (G.read = { id: w.id, n: 0 });
  r.at = G.time;
  if (counter) { r.n = 0; return k; }
  if (r.id !== w.id) { const known = r.n >= READ_AT; G.read = { id: w.id, n: 1, at: G.time }; if (known) { floater(e.x, e.y, 'OFF GUARD', '#9ff4ff', 2.6, 'word'); return k * 1.7; } return k; }
  if (++r.n < READ_AT) return k;
  if (r.n === READ_AT || r.n % 6 === 0) { floater(e.x, e.y, 'READ', '#c9ced8', 2.6, 'word'); sfx('parry', 0.6); lesson('read', 'They have read you. Change weapon or land a riposte', 5); }
  return k * 0.55;
}
const READ_AT = 10;

// Starbreaker: blows come off the beat. The second attacker waits for your roll to end, and veterans hold a blow back.
function offBeat(e, tell) {
  if (!challenge().reads || e.type.boss) return tell;
  let t = tell;
  for (const o of G.enemies) if (o !== e && !o.dead && o.windT > 0) t = Math.max(t, o.windT + 0.42);
  if (e.elite && Math.random() < 0.4) t += 0.3;
  return Math.min(t, tell + 0.9);
}

// ---------- Echoes ----------

Object.assign(WEAPONS, { first_light: { cls: 'spear', name: 'First Light', tier: 6, price: 4000, space: true, damage: 78, reach: 118, width: 20, cooldown: 0.36, knockback: 340, lifesteal: 0.04, burn: 14, shaft: '#2c2a34', tip: '#fff2cf', glow: '#ffe2a0', desc: 'Seven embers, one spear. The Ancients carried it when they closed the Gate the first time.' } });
for (const id in WEAPONS) WEAPONS[id].id = id;
const embers = () => ((G.prog && G.prog.embers) || []).length;
function echoHere() { // the arena on this world, once its boss is beaten
  const i = MAIN_QUEST.findIndex(s => s.type === 'boss' && ZONE_BY_ID[s.zone].planet === G.planet.id), s = MAIN_QUEST[i];
  if (i < 0 || G.prog.story.step <= i) return null;
  const z = ZONE_BY_ID[s.zone];
  return { id: s.boss, zone: z, x: z.cx + s.dx, y: z.cy + s.dy };
}
function updateEchoes(dt) {
  const p = G.player, q = echoHere(), key = q ? q.id + ((G.prog.embers || []).includes(q.id) ? '+' : '') : '';
  if (R.echoKey !== G.planet.id + key || (R.echo && !R.echo.parent)) {
    if (R.echo) R.world.remove(R.echo);
    R.echoKey = G.planet.id + key; R.echo = null;
    if (q) {
      const g = new THREE.Group(), stone = scanMaterial('#4c463f', 'bark', 1.2, { roughness: 0.95 }), done = key.endsWith('+');
      for (const [w, h, x, z, lean, turn] of [[0.62, 2.3, 0, 0, 0.05, 0.3], [0.44, 1.3, -0.62, 0.22, 0.22, 0.9], [0.36, 0.8, 0.55, 0.3, -0.3, 1.7]]) { const m = mesh(geo(`echo-stone${h}`, () => { const q = new THREE.CylinderGeometry(w * 0.42, w * 0.72, h, 6, 5); const v = q.attributes.position; for (let i = 0; i < v.count; i++) { const n = Math.sin(v.getY(i) * 5 + Math.atan2(v.getZ(i), v.getX(i)) * 3) * 0.07; v.setX(i, v.getX(i) * (1 + n)); v.setZ(i, v.getZ(i) * (0.62 + n)); } q.computeVertexNormals(); return q; }), stone, x, h * 0.42, z, g); m.rotation.set(0.05, turn, lean); m.castShadow = m.receiveShadow = true; }
      const eye = mesh(new THREE.OctahedronGeometry(0.16), neon(done ? '#ffe2a0' : '#ff6a4a'), 0, 1.55, 0.3, g); eye.userData.eye = true;
      glow(done ? '#ffe2a0' : '#ff6a4a', 1.5, 0, 1.55, 0.36, g, 0.5);
      g.position.set(q.x / PX, hillAt(q.x / PX, q.y / PX), q.y / PX); R.world.add(g); R.echo = g;
    }
  }
  if (R.echo) R.echo.visible = !G.trial;
  const T = G.trial;
  if (!T) return;
  if (dist(p.x, p.y, T.x, T.y) > 900) { T.e.dead = true; T.e.quietDeath = true; T.e.hp = 0; G.trial = null; G.hazards = []; G.telegraphs = []; toast('The echo fades', '#c9ced8'); }
}
function nearEcho() {
  const p = G.player, q = !G.trial && !G.nearPlace && echoHere();
  if (q && dist(p.x, p.y, q.x, q.y) < 95 && !G.enemies.some(e => e.storyBoss && !e.dead)) G.nearPlace = { kind: 'echo', echo: q, name: ENEMY_TYPES[q.id].name };
}
function startEcho(q) {
  const p = G.player, a = Math.atan2(q.y - p.y, q.x - p.x), type = ENEMY_TYPES[q.id];
  const e = spawnEnemy(q.id, q.zone, { storyBoss: true, echo: true, landed: true, label: `Echo of ${type.name}`, labelColor: '#ffb08a', spawnT: 1.4 }, { x: q.x + Math.cos(a) * 200, y: q.y + Math.sin(a) * 200 });
  if (!e) return;
  G.trial = { e, x: q.x, y: q.y };
  e.maxHp = e.hp = Math.round(e.maxHp * 2.1 * (1 + 0.55 * Math.max(0, 5 - q.zone.tier))); e.damage = Math.round(e.damage * 1.25);
  p.hp = maxHp(); sfx('boss'); shockwave(q.x, q.y, 1.2); shakeCamera(14); startMusic();
  toast('As strong as it ever was. Falling costs nothing here', '#ffb08a');
}
function echoBeaten(e) {
  const list = (G.prog.embers = G.prog.embers || []); G.trial = null;
  if (list.includes(e.type.id)) { dropGold(e.x, e.y, 200); return; }
  list.push(e.type.id); dropGold(e.x, e.y, 600); saveGame();
  setTimeout(() => { if (!G.running) return; banner(`Ember ${list.length} of 7`, list.length < 7 ? 'All your blows do 3% more, for good' : 'They burn as one'); if (list.length >= 7) grantWeapon('first_light'); }, 1800);
}

// ---------- The last fight ----------

// Sera lives: she strafes Voss while you fight. Sera is gone: so is his shield.
function vossArrives(e) {
  if (G.trial || e.type.id !== 'admiral_voss' || !spaceLog().seen.blacksun) return;
  if (seraLost()) { e.maxHp = Math.round(e.maxHp * 0.7); e.hp = Math.min(e.hp, e.maxHp); e.unshielded = true; }
  else e.seraT = 9;
}
function updateSera(dt) {
  const e = G.enemies.find(q => q.storyBoss && !q.echo && !q.dead && q.type.id === 'admiral_voss'), S = R.sera;
  if (e && !e.metSera) { e.metSera = true; vossArrives(e); if (e.unshielded) setTimeout(() => toast('ARIA: "No shield. That is her doing, {name}. Make it count."'.replace('{name}', G.prog.avatar.name), '#9ff4ff'), 5200); }
  if (e && e.seraT !== undefined && !S && e.spawnT <= 0 && !G.cine && (e.seraT -= dt) < 0) {
    e.seraT = 17; const p = G.player, a = Math.atan2(p.y - e.y, p.x - e.x) + rand(-0.35, 0.35); // out of the sky behind him, over your head
    const m = new THREE.Mesh(buildSculpt('fighter').geometry); tintShip(m, '#7a3148'); m.scale.setScalar(1.5); glow('#ff6f8f', 3.4, 0, -0.1, -1.7, m, 0.9); m.castShadow = true; R.world.add(m);
    R.sera = { m, a, t: 0, e, hit: 0 }; sfx('warp', 0.5);
    toast(pick(['Sera: "Heads down!"', 'Sera: "This one is for the apple trees."', 'Sera: "On your left, wingmate."', 'Sera: "Admiral! Remember me?"']), '#ff9ab0');
  }
  if (!S) return;
  S.t += dt; const k = S.t / 2.6, d = (k - 0.5) * 130, x = S.e.x / PX + Math.cos(S.a) * d, z = S.e.y / PX + Math.sin(S.a) * d, h = 7 + Math.pow(Math.abs(k - 0.5) * 2, 2) * 22;
  S.m.position.set(x, h, z); S.m.rotation.set(0, Math.PI / 2 - S.a, 0, 'YXZ'); S.m.rotation.x = (0.5 - k) * 0.9; S.m.rotation.z = Math.sin(k * 6) * 0.3;
  if (k > 0.36 && k < 0.6 && (S.hit -= dt) < 0 && !S.e.dead) {
    S.hit = 0.07; const o = rand(-60, 60), bx = S.e.x + Math.cos(S.a) * (k - 0.5) * 700 + o * Math.sin(S.a), by = S.e.y + Math.sin(S.a) * (k - 0.5) * 700 - o * Math.cos(S.a);
    sparks(bx, by, '#ff9ab0', 16, 0.4, 0, 0, 1.5); scorch(bx, by, 26); flashLight(bx, by, '#ff9ab0', 5); shakeCamera(7); sfx('elaser', 0.5);
  }
  if (k > 0.5 && !S.done && !S.e.dead) { S.done = true; const e2 = S.e; if (!e2.invuln) { damageEnemy(e2, { id: 'deflect', damage: e2.maxHp * 0.035, knockback: 0 }, Math.cos(S.a), Math.sin(S.a)); if (!e2.dead) { e2.cast = null; e2.windT = 0; e2.recT = Math.max(e2.recT || 0, 1.8); G.telegraphs = G.telegraphs.filter(t => t.owner !== e2); } } }
  if (k > 1) { R.world.remove(S.m); S.m.material.dispose(); R.sera = null; }
}

function updateMastery(dt) {
  for (const e of G.enemies) if (e.brokenT > 0) { e.brokenT -= dt; if (Math.random() < 0.3) sparks(e.x + rand(-e.r, e.r), e.y + rand(-e.r, e.r), '#ffe2a0', 2, bodyHeight(e) * 0.7); }
  updateFlicker(dt); updateEchoes(dt); updateSera(dt);
}
