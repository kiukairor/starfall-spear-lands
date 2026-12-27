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
  if (e.cracks < CRACKS) { sparks(e.x, e.y, '#ffcf9a', 26, bodyHeight(e) * 0.6, 0, 0, 1.6); sfx('hitStone', 1); shakeCamera(9); return; }
  const heavy = dragonLands(e) ? 1.5 : 0;
  e.cracks = 0; e.brokenT = 4 + heavy; e.cast = null; e.windT = 0; e.strikeT = 0; e.chargeT = 0; e.recT = 4 + heavy;
  G.telegraphs = G.telegraphs.filter(t => t.owner !== e);
  cueNow(e, strikeCue());
  slowMotion(0.9, 0.2); impactFlash(0.5); shockwave(e.x, e.y, 1.4); shakeCamera(22); R.zoomPunch = 1;
  sparks(e.x, e.y, '#ffe2a0', 60, 1.6, 0, 0, 2.2); sfx('impact', 0.8);
  lesson('broken', 'It is broken: every blow does half as much again', 4);
}

// What skill and habit do to a blow (called from damageEnemy). Returns a factor.
function bladeSkill(e, w, counter) {
  let k = 1 + 0.03 * embers();
  if (e.brokenT > 0) k *= 1.5;
  if (e.shieldUp && !e.brokenT && w.id !== 'deflect' && !w.riposte && !counter) k *= wardOff(e);
  if (!challenge().reads || !w.id || w.riposte || w.id === 'deflect' || G.prog.hotbar.filter(Boolean).length < 2) return k; // with one weapon there is nothing to change to
  const r = G.read && G.time - G.read.at < 7 ? G.read : (G.read = { id: w.id, n: 0 });
  r.at = G.time;
  if (counter) { r.n = 0; return k; }
  if (r.id !== w.id) { const known = r.n >= READ_AT; G.read = { id: w.id, n: 1, at: G.time }; if (known) { sparks(e.x, e.y, '#fff2d8', 14, 1.4, 0, 0, 1.4); e.stagT = Math.max(e.stagT || 0, 0.3); return k * 1.7; } return k; }
  if (++r.n < READ_AT) return k;
  if (r.n === READ_AT || r.n % 6 === 0) { sparks(e.x, e.y, '#c9ced8', 10, 1.3, 0, 0, 0.8); sfx('parry', 0.6); lesson('read', 'They have read you. Change weapon or land a riposte', 5); }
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

Object.assign(WEAPONS, { first_light: { cls: 'spear', name: 'First Light', tier: 6, price: 4000, space: true, damage: 78, reach: 118, width: 20, cooldown: 0.36, knockback: 340, lifesteal: 0.04, burn: 14, shaft: '#2c2a34', tip: '#fff2cf', glow: '#ffe2a0', from: 'Given by the Echoes: beat every returned boss at its standing stone.', desc: 'Seven embers, one spear. The Ancients carried it when they closed the Gate the first time.' } });
for (const id in WEAPONS) WEAPONS[id].id = id;
const embers = () => ((G.prog && G.prog.embers) || []).length;
function echoHere() { // the arena on this world, once its boss is beaten
  if (onRoad()) return chapterOver() && !SMOKE.on ? { id: 'syndicate_captain', zone: roadZone(), x: 48.6 * PX, y: 68.1 * PX } : null; // js/firstnight.js
  if (G.planet.id === 'glacius') return G.prog.story.step > STEP_AT.g_out || (G.prog.story.flags || {}).colossusAwake ? { id: 'frost_colossus', zone: ZONE_BY_ID.frozen_lake, x: 41 * PX, y: 15.2 * PX } : null; // R12: out of work, on the north shore of the lake
  if (onNocturne()) return morningCame() ? { id: 'shade', zone: ZONE_BY_ID.black_citadel, x: 9.4 * PX, y: 45.5 * PX } : null; // the rock without a roof (js/ballroom.js)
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
      // A dark slab the Ancients set up, split by a line of light, with a ring that turns around what it remembers.
      const g = new THREE.Group(), done = key.endsWith('+'), hot = done ? '#ffe2a0' : '#ff6a4a', stone = mat('#4a474e', { rough: 0.72, tex: 'stone' });
      for (const [w, h, d, x, z, lean, turn] of [[1.0, 3.1, 0.42, 0, 0, 0.03, 0], [0.5, 1.2, 0.34, -1.05, 0.35, 0.16, 0.7], [0.42, 0.75, 0.3, 0.98, 0.5, -0.24, 1.9], [0.36, 0.5, 0.3, 1.5, -0.3, 0.5, 0.4]]) { const m = mesh(geo(`echo-slab${h}`, () => stoneBox(w, h, d, 0.07, Math.round(h * 31))), stone, x, h * (h > 2 ? 0.46 : 0.3), z, g); m.rotation.set(0.03, turn, lean); m.castShadow = m.receiveShadow = true; }
      for (const [w, h, y] of [[0.035, 0.9, 0.75], [0.035, 0.62, 2.5], [0.42, 0.03, 0.28]]) mesh(geo(`echo-line${h}${w}`, () => new THREE.BoxGeometry(w, h, 0.03)), neon(hot), 0, y, 0.235, g);
      const eye = mesh(new THREE.OctahedronGeometry(0.13), neon(hot), 0, 1.7, 0.42, g), halo = mesh(geo('echo-ring', () => new THREE.TorusGeometry(0.36, 0.022, 8, 40)), neon(hot), 0, 1.7, 0.42, g); eye.userData.eye = true; g.userData.halo = halo;
      glow(hot, 2.6, 0, 1.7, 0.5, g, 0.55); glow(hot, 3.4, 0, 0.25, 0.6, g, 0.22);
      g.position.set(q.x / PX, 0, q.y / PX); R.world.add(g); R.echo = g;
    }
  }
  if (R.echo) { R.echo.visible = !G.trial; const H = R.echo.userData.halo; if (H) H.rotation.set(Math.sin(G.time * 0.7) * 0.5, G.time * 0.9, 0); }
  const T = G.trial;
  if (!T) return;
  if (dist(p.x, p.y, T.x, T.y) > 900) { T.e.dead = true; T.e.quietDeath = true; T.e.hp = 0; G.trial = null; G.hazards = []; G.telegraphs = []; toast('The echo fades', '#c9ced8'); }
}
function nearEcho() {
  const p = G.player, q = !G.trial && !G.nearPlace && echoHere();
  if (q && G.prog.story.step > MAIN_QUEST.findIndex(s => s.boss === q.id) + 2 && dist(p.x, p.y, q.x, q.y) < 95 && !G.enemies.some(e => e.storyBoss && !e.dead)) G.nearPlace = { kind: 'echo', echo: q, name: ENEMY_TYPES[q.id].name };
}
function startEcho(q) {
  if (onRoad()) { roadEcho(); return; }
  const p = G.player, a = Math.atan2(q.y - p.y, q.x - p.x), type = ENEMY_TYPES[q.id];
  const e = spawnEnemy(q.id, q.zone, { storyBoss: true, echo: true, landed: true, label: `Echo of ${type.name}`, labelColor: '#ffb08a', spawnT: 1.4 }, { x: q.x + Math.cos(a) * 200, y: q.y + Math.sin(a) * 200 });
  if (!e) return;
  G.trial = { e, x: q.x, y: q.y };
  e.maxHp = e.hp = Math.round(e.maxHp * 2.1 * (1 + 0.55 * Math.max(0, 5 - q.zone.tier))); e.damage = Math.round(e.damage * 1.25);
  p.hp = maxHp(); sfx('boss'); shockwave(q.x, q.y, 1.2); shakeCamera(14); startMusic();
  toast('As strong as it ever was. Falling costs nothing here', '#ffb08a');
}
function echoBeaten(e) {
  const list = (G.prog.embers = G.prog.embers || []); G.trial = null; if (onRoad() && e.type.id === 'syndicate_captain') LR.raxaT = 0.8;
  if (list.includes(e.type.id)) { dropGold(e.x, e.y, 200); return; }
  list.push(e.type.id); dropGold(e.x, e.y, 600); saveGame();
  setTimeout(() => { if (!G.running) return; banner(`Ember ${list.length} of 7`, list.length < 7 ? 'All your blows do 3% more, for good' : 'They burn as one'); if (list.length >= 7) grantWeapon('first_light'); }, 1800);
}

// ---------- The last fight ----------

// Sera lives: Voss still has his shield, and only her guns can open it. You hold out until she comes, then strike. Sera is
// gone: so is the shield, and you fight him alone. A riposte goes through it either way.
const WARD_OPEN = () => challenge() === CHALLENGE.gentle ? 10 : 7.5;
function wardOff(e) {
  if (R.ward) R.ward.hit = 1;
  if ((e.wardT || 0) < G.time) { e.wardT = G.time + 1.4; sparks(e.x, e.y, '#9fd4ff', 16, bodyHeight(e) * 0.6, 0, 0, 1.2); sfx('parry', 0.7); }
  lesson('ward', 'His shield eats most of it. Stay alive until Sera breaks it', 5);
  return challenge() === CHALLENGE.gentle ? 0.45 : 0.28;
}
function updateWard(dt) {
  const e = G.enemies.find(q => q.seraT !== undefined && !q.dead);
  let W = R.ward;
  if (!e || (W && W.m.parent !== R.world)) { if (W) { R.world.remove(W.m); W.m.geometry.dispose(); W.m.material.dispose(); W.m.children[0].material.dispose(); R.ward = null; } if (!e) return; W = null; }
  if (!W) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME, k: { value: 0 }, hit: { value: 0 } },
      vertexShader: 'varying vec3 vP, vN, vV; void main() { vP = position; vN = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); vV = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float T, k, hit; varying vec3 vP, vN, vV; ' + HZ_NOISE + ' void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2), n = n2(vP.xy * 5.0 + vec2(T * 0.6, -T)) * 0.6 + n2(vP.zy * 11.0 + T) * 0.4, l = smoothstep(0.06, 0.0, abs(n - 0.5)); float torn = smoothstep(k * 1.25 - 0.1, k * 1.25 - 0.3, n); if (k < 0.01 || torn < 0.01) discard; vec3 c = mix(vec3(0.22, 0.5, 1.0), vec3(0.9, 0.95, 1.0), hit * 0.7 + l * 0.3); gl_FragColor = vec4(c * (f * 0.75 + l * (0.2 + hit * 0.7) + hit * 0.18 + 0.03) * torn, 1.0); }' }));
    // mood: a second skin of the same program, without colour, gives the bubble a depth after everything in it is drawn. Without it the mist of the last pass takes the distance behind the bubble and cuts it along the horizon.
    const M = m.material, skin = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ transparent: true, colorWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: M.uniforms, vertexShader: M.vertexShader, fragmentShader: M.fragmentShader })); skin.renderOrder = 7; m.add(skin);
    R.world.add(m); W = R.ward = { m, k: 0, hit: 0 };
  }
  e.openT = Math.max(0, (e.openT || 0) - dt); e.shieldUp = e.openT <= 0 && e.spawnT <= 0 && !(e.brokenT > 0);
  if (!e.shieldUp && e.wasUp) { sfx('boom', 0.8); shockwave(e.x, e.y, 0.9); sparks(e.x, e.y, '#9fd4ff', 50, 1.4, 0, 0, 1.9); cueNow(e, strikeCue()); }
  if (e.shieldUp && e.wasUp === false) sfx('warp', 0.35);
  e.wasUp = e.shieldUp;
  W.k += ((e.shieldUp ? 1 : 0) - W.k) * Math.min(1, dt * (e.shieldUp ? 3 : 9)); W.hit = Math.max(0, W.hit - dt * 4);
  const h = bodyHeight(e), x = e.x / PX, z = e.y / PX; W.m.position.set(x, hillAt(x, z) + h * 0.5, z); W.m.scale.set(h * 0.72, h * 0.66, h * 0.72);
  W.m.material.uniforms.k.value = W.k; W.m.material.uniforms.hit.value = W.hit;
}
function vossArrives(e) {
  if (G.trial || e.type.id !== 'admiral_voss' || !spaceLog().seen.blacksun) return;
  if (seraLost()) { e.maxHp = Math.round(e.maxHp * 0.7); e.hp = Math.min(e.hp, e.maxHp); e.unshielded = true; }
  else e.seraT = 6;
}
function updateSera(dt) {
  const e = G.enemies.find(q => q.storyBoss && !q.echo && !q.dead && q.type.id === 'admiral_voss'), S = R.sera;
  if (e && !e.metSera) { e.metSera = true; vossArrives(e); if (e.unshielded) setTimeout(() => toast('ARIA: "No shield. That is her doing, {name}. Make it count."'.replace('{name}', G.prog.avatar.name), '#9ff4ff'), 5200); }
  if (e && e.seraT !== undefined && !S && e.spawnT <= 0 && !G.cine && (e.seraT -= dt) < 0) {
    e.seraT = WARD_OPEN() + 8.5; const p = G.player, a = Math.atan2(p.y - e.y, p.x - e.x) + rand(-0.35, 0.35); // out of the sky behind him, over your head
    const m = new THREE.Mesh(buildSculpt('fighter').geometry); tintShip(m, '#7a3148'); m.scale.setScalar(1.5); glow('#ff6f8f', 3.4, 0, -0.1, -1.7, m, 0.9); jet(m, 0, -0.1, -1.55, 0.2, '#ff4a7a').scale.z = 2.4; m.castShadow = true; R.world.add(m);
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
  if (k > 0.5 && !S.done && !S.e.dead) { S.done = true; const e2 = S.e; if (!e2.invuln) { e2.openT = WARD_OPEN(); const was = e2.hp, mine = FR.by.hero, foe = [FR.foe, FR.foeT], fire = [e2.burnT, e2.dotDps, e2.dotColor, e2.dotBy], shot = Math.min(e2.maxHp * 0.02, e2.hp - e2.maxHp * HOLD_AT); if (shot > 0) damageEnemy(e2, { id: 'deflect', damage: shot, knockback: 0 }, Math.cos(S.a), Math.sin(S.a)); e2.hp = Math.max(e2.hp, Math.min(was, e2.maxHp * HOLD_AT)); FR.by.hero = mine; [FR.foe, FR.foeT] = foe; [e2.burnT, e2.dotDps, e2.dotColor, e2.dotBy] = fire; /* her shot sets nobody alight: that fire counted as yours and went below the tenth */ FR.by.sera = (FR.by.sera || 0) + was - e2.hp; /* she, too, leaves the last tenth to you */ if (!e2.dead) { e2.cast = null; e2.windT = 0; e2.recT = Math.max(e2.recT || 0, 1.8); G.telegraphs = G.telegraphs.filter(t => t.owner !== e2); } } }
  if (k > 1) { R.world.remove(S.m); S.m.material.dispose(); R.sera = null; }
}

function updateMastery(dt) {
  for (const e of G.enemies) if (e.brokenT > 0) { e.brokenT -= dt; if (Math.random() < 0.3) sparks(e.x + rand(-e.r, e.r), e.y + rand(-e.r, e.r), '#ffe2a0', 2, bodyHeight(e) * 0.7); }
  updateFlicker(dt); updateEchoes(dt); updateSera(dt); updateWard(dt);
}
