// Captain Raxa on Old Smoke, in three acts, and every act uses the truck.
//   1  Steel and the horn: hold the middle when the deck tips.
//   2  She climbs onto the boiler and throws fire pots. Hit the red wheel three times: the steam blows her down.
//   3  Zara drives the whole convoy into the truck. The far rail breaks off, and now it is she who slides.
// (js/longroad.js calls raxaActs from stepSwerve.)

ENEMY_TYPES.steam_wheel = Object.assign({}, ENEMY_TYPES.smoke_hook, { id: 'steam_wheel', name: 'Red Wheel', radius: 26, color: '#ff5a3a', model: { kind: 'steam_wheel' } });
Object.assign(KESH_SAYS, {
  X1: ['raxa', 'Up here, hero! Let us see how well you dance.'],
  X2: ['aria', 'The red wheel on the boiler. Hit it!'],
  X3: ['zara', 'Hold on, my dear. I am going to drive into her.'],
  X4: ['raxa', 'My railing! Do you know what a railing costs?'],
});
function steamWheel() {
  const v = new THREE.Group(), g = new THREE.Group(), M = cvMats(), red = track(new THREE.MeshStandardMaterial({ color: '#d02818', emissive: '#ff3a14', emissiveIntensity: 0.5, roughness: 0.45, metalness: 0.3 })), p = cvPut(g);
  p(new THREE.CylinderGeometry(0.09, 0.12, 1.15, 10), M.iron, 0, 0.57, -0.1); const w = new THREE.Group(), q = cvPut(w); q(new THREE.TorusGeometry(0.5, 0.075, 10, 30), red, 0, 0, 0); for (let i = 0; i < 3; i++) q(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), red, 0, 0, 0, 0, 0, i / 3 * Math.PI); q(new THREE.SphereGeometry(0.12, 12, 10), M.bronze, 0, 0, 0.04);
  w.position.set(0, 1.2, 0.12); g.add(w); v.add(g); v.traverse(o => { if (o.isMesh) o.geometry.userData.own = 1; }); /* freeView (js/sculpt.js) gives them back */ Object.assign(v.userData, { kind: 'steam_wheel', height: 1.8, wheel: w, red }); return v;
}
{ const f = makeEnemyModel; makeEnemyModel = function (type) { return type.model.kind === 'steam_wheel' ? steamWheel() : f(type); }; }

const boilerTop = () => ({ x: (SMOKE.x - 8.7) * PX, y: SMOKE.z * PX });
// She jumps: from where she is to a place on the truck, heights over its deck.
function raxaLeaps(e, to, secs, arc, done) { e.road = 'none'; e.over = true; e.invuln = true; e.cast = null; e.windT = e.strikeT = e.chargeT = 0; LR.leap = { e, x: e.x, y: e.y, h: e.alt || 0, to, t: 0, T: secs, arc, done }; sfx('dash'); }
function stepLeap(dt) {
  const L = LR.leap; if (!L) return; L.t += dt; const k = Math.min(1, L.t / L.T), e = L.e; e.x = mix(L.x, L.to.x, k); e.y = mix(L.y, L.to.y, k); e.alt = mix(L.h, L.to.h || 0, k) + Math.sin(k * Math.PI) * L.arc; e.face = Math.atan2(L.to.y - L.y, L.to.x - L.x);
  if (k >= 1) { LR.leap = null; shakeCamera(8); sfx('land'); if (L.done) L.done(); }
}
const raxaDown = e => { delete e.alt; e.over = false; e.road = undefined; e.invuln = false; e.bossT = 1.2; };
function raxaActs(e, dt) {
  if (LR.acts && LR.acts.e !== e) endActs(); const A = LR.acts || (LR.acts = { e, n: e.hp < e.maxHp * 0.34 ? 2.5 : e.hp < e.maxHp * 0.67 ? 2.5 : 1, t: 0, pots: [] }), p = G.player, S = SMOKE; A.t += dt; stepLeap(dt); stepFirePots(A, dt); stepSteamWheel(A, dt);
  if (e.spawnT > 0 || G.cine || e.dead) return;
  if (A.n === 1 && e.hp <= e.maxHp * 0.66) { // up she goes
    A.n = 2; A.t = 0; e.hp = Math.min(e.hp, Math.round(e.maxHp * 0.66)); G.telegraphs = G.telegraphs.filter(t => t.owner !== e); LR.swerve.t = 99; LR.swerve.horn = 0; S.tip = 0; const b = boilerTop(); raxaLeaps(e, { x: b.x, y: b.y, h: 1.55 }, 0.9, 2.6, () => { sfx('boss'); shockwave(e.x + 40, e.y, 0.7); }); keshSay('X1', 'X2'); A.potT = 2.2; A.crewT = 3; A.crew = challenge() === CHALLENGE.gentle ? 1 : 3; A.thrown = 0;
    const w = makeEnemy(ENEMY_TYPES.steam_wheel, roadZone(), (S.x - 6.7) * PX, S.z * PX, { spawnT: 0, face: 0, deck: 2, road: 'none', hook: { n: 0, cd: 0, i: -1 }, label: 'Hit the red wheel!', labelColor: '#ff9a5a' }); w.hp = w.maxHp = 1e6; G.enemies.push(w); A.wheel = w;
  }
  if (A.n === 2 && !LR.leap) {
    e.face = Math.atan2(p.y - e.y, p.x - e.x); e.stunT = 0; e.atkAnim = A.potT < 0.35 ? 0.5 : 0; A.potT -= dt; if (A.potT < 0) { A.thrown++; const n = challenge() === CHALLENGE.gentle ? 1 : A.thrown % 3 === 0 ? 3 : 2; for (let i = 0; i < n; i++) throwFirePot(A, e, i ? rand(-2.6, 2.6) : 0, i ? rand(-2.2, 2.2) : 0, i * 0.22); A.potT = challenge() === CHALLENGE.breaker ? 1.9 : 2.7; }
    if (A.crew > 0 && (A.crewT -= dt) < 0 && G.enemies.filter(q => !q.dead && q.deck === 2 && q.raider).length < 2) { A.crew--; A.crewT = 5; const s = Math.random() < 0.5 ? -1 : 1, x = S.x + rand(1, 5), q = makeEnemy(ENEMY_TYPES.sand_raider, roadZone(), x * PX, (S.z + s * 4.6) * PX, { spawnT: 0, face: 0, raider: 1, aware: true, road: 'hop', over: true, fighter: 1, alt: 0.4 }); q.hop = { t: 0, T: 0.8, x0: q.x, y0: q.y, h0: 1.6, h1: S.h, x1: x * PX, y1: (S.z + s * 2) * PX, arc: 1.7, deck: 2 }; G.enemies.push(q); }
    if (A.t > 30 && A.wheel && !A.wheel.dead) A.wheel.hook.n = 3; // nobody has to stay here for ever
  }
  if (A.n === 2.5 && e.hp <= e.maxHp * 0.34) {
    A.n = 3; A.t = 0; e.hp = Math.min(e.hp, Math.round(e.maxHp * 0.34)); e.invuln = true; stopBoss(e, 3.2); LR.swerve.t = 99; LR.swerve.horn = 0; S.tip = 0; keshSay('X3'); A.ram = 0.01;
  }
  if (A.n === 3 && A.ram) { // the ram: closer, contact, and apart again
    A.ram += dt; const T = LR.truck; if (A.ram < 2.4) { T.at = [T.at[0], 79.4]; } if (!A.hit && (S.z < 79.95 || A.ram > 2.4)) { A.hit = 1; truckCrash(A, e); }
    if (A.hit && A.ram > 4.6) { A.ram = 0; T.at = [T.at[0], 83.6]; e.invuln = false; LR.swerve.t = 3.2; LR.swerve.force = 1; keshSay('X4'); }
  }
  if (A.n === 3 && !A.ram && Math.abs(S.tip) > 0.08 && LR.swerve && LR.swerve.horn && !(e.brokenT > 0) && !e.over) { // now it is she who slides
    e.y += LR.swerve.dir * 3.4 * PX * dt; stopBoss(e, 0.4); if (Math.abs(e.y / PX - S.z) > S.half[1] - 0.95 && A.slipAt !== LR.swerve.dir + LR.swerve.n) { A.slipAt = LR.swerve.dir + LR.swerve.n; e.brokenT = 3.6; stopBoss(e, 3.6); cueNow(e, strikeCue()); shakeCamera(8); sfx('impact', 0.6); slowMotion(0.5, 0.35); }
  }
}
function truckCrash(A, e) {
  const S = SMOKE, T = LR.truck, p = G.player; shakeCamera(30); sfx('boom'); sfx('thump'); sfx('crit'); G.hitStop = 0.1; kHiss(1.4, 0.5, 'bandpass', 700, 200, 0, 0, 0.7); for (let i = 0; i < 9; i++) sparks((S.x - 7 + i * 1.8) * PX, (CV.z1 + 0.6) * PX, i % 2 ? '#ffd080' : '#ff9a40', 14, 0.6 + S.h, 0, 1, 1.4); sandPuffs(S.x, CV.z1 + 1, 18, 3, 1, 6); hardKnock(S.x * PX, (S.z - 2) * PX, 1, true);
  if (!p.over) p.kby += 260; for (const q of G.enemies) if (!q.dead && q !== e && q.deck === 2 && !q.over) q.kby = 900; const r = T.v.userData.rail; if (r) T.rail = { t: 0 };
}
// The far rail comes off, turns over and stays behind on the sand. Called by viewSmoke.
function viewRailOff(T, dt) { const r = T.v.userData.rail, q = T.rail; if (!r || !q || !r.visible) return; q.t += dt; r.position.set(-0.5 * q.t - 9 * q.t * q.t, -Math.min(3.1, 4 * q.t * q.t), 2.4 * q.t); r.rotation.set(Math.min(1.5, q.t * 2.2), 0.25 * q.t, 0.1 * Math.sin(q.t * 9)); if (q.t > 2.2) r.visible = false; }
// Pots with a burning rag: a circle shows where they land.
function firePotShape() { return geo('fire-pot', () => new THREE.LatheGeometry([[0.02, -0.24], [0.16, -0.22], [0.25, -0.04], [0.22, 0.12], [0.1, 0.2], [0.13, 0.27]].map(q => new THREE.Vector2(...q)), 14)); }
function throwFirePot(A, e, dx, dz, wait) {
  const p = G.player, S = SMOKE, T = 1.35 * tellTime() + wait, x = clamp(p.x / PX + (p.vx || 0) / PX * 0.4 + dx, S.x - 5.4, S.x + 7.4), z = clamp(p.y / PX + (p.vy || 0) / PX * 0.4 + dz, S.z - 2.9, S.z + 2.9), m = new THREE.Mesh(firePotShape(), cvMats().clay); m.castShadow = true; R.scene.add(m); erupt(e, x * PX, z * PX, 58, 1.35 + wait, { k: 0.55, look: 'fire' }); A.pots.push({ m, x0: e.x / PX, z0: e.y / PX, x, z, t: -wait, T: T - wait }); sfx('dash', 0.4);
}
function stepFirePots(A, dt) {
  for (let i = A.pots.length; i--;) { const q = A.pots[i]; q.t += dt; const k = clamp(q.t / q.T, 0, 1), y = mix(2.9, 0.1, k) + Math.sin(k * Math.PI) * 2.3; q.m.visible = q.t > 0; q.m.position.set(mix(q.x0, q.x, k), y, mix(q.z0, q.z, k)); q.m.rotation.set(q.t * 7, 0, q.t * 5); if (dt && q.t > 0 && Math.random() < dt * 40) sparks(q.m.position.x * PX, q.m.position.z * PX, '#ffa040', 2, y, 0, 0, 0.5); if (k >= 1) { q.m.removeFromParent(); A.pots.splice(i, 1); } }
}
function stepSteamWheel(A, dt) {
  const w = A.wheel; if (!w || w.dead && w.gone) return; const h = w.hook, need = 3, was = h.n; h.cd -= dt; w.kbx = w.kby = 0; w.stunT = w.burnT = 0; if (w.hp < w.maxHp * (1 - Math.min(h.n, need) / need) - 0.5 || w.dead) { if (h.cd <= 0) { h.n++; h.cd = 0.4; } w.hp = Math.max(1, w.maxHp * (1 - h.n / need)); w.dead = false; }
  if (h.n > was) { sfx('parry', 0.8); shakeCamera(8); A.spin = 14; for (let i = 0; i < 10; i++) cloud(SMOKE.x - 7.6 + rand(-0.4, 0.8), SMOKE.h + rand(0.8, 2), SMOKE.z + rand(-1.6, 1.6), rand(0.8, 1.6), 0.95, 0.93, 0.9, rand(0.7, 1.2), 3); kHiss(0.7, 0.35, 'highpass', 1800, 3600, 0, 0, 0.8); }
  A.spin = (A.spin || 1) * Math.pow(0.2, dt); A.turn = (A.turn || 0) + A.spin * dt; w.turn = A.turn;
  if (h.n >= need && !A.blown) { A.blown = 1; w.dead = w.gone = true; const e = A.e; for (let i = 0; i < 46; i++) cloud(SMOKE.x - 8.6 + rand(-0.8, 2.4), SMOKE.h + rand(0.8, 3.4), SMOKE.z + rand(-2.4, 2.4), rand(1.6, 3.4), 0.96, 0.94, 0.9, rand(1, 2), 4); sfx('boom'); kHiss(2, 0.6, 'highpass', 1200, 4200, 0, 0, 0.5); shakeCamera(22); for (const q of A.pots) q.m.removeFromParent(); A.pots = []; G.telegraphs = G.telegraphs.filter(t => t.from !== e);
    raxaLeaps(e, { x: (SMOKE.x + 1.5) * PX, y: SMOKE.z * PX, h: 0 }, 1.0, 3.4, () => { raxaDown(e); e.brokenT = 4; stopBoss(e, 4); cueNow(e, strikeCue()); A.n = 2.5; if (LR.swerve) { LR.swerve.t = 9; LR.swerve.horn = 0; } }); }
}
function endActs() { const A = LR.acts; if (!A) return; for (const q of A.pots) q.m.removeFromParent(); if (A.wheel) A.wheel.dead = A.wheel.gone = true; LR.acts = LR.leap = null; }
// Not in the middle when the deck tips: over the side, one bounce on the sand, and back again. It costs a little and looks silly.
function truckOverboard(dir) {
  const p = G.player, S = SMOKE, x = clamp(p.x / PX, S.x - 5, S.x + 6.5); yelpHero();
  heroFlies({ x: (x - 1.5) * PX, y: (S.z + dir * 6.4) * PX, h: 0.2 }, 0.75, 1.1, () => { sandPuffs(p.x / PX, p.y / PX, 14, 2.4, 0.4, 1.6); shakeCamera(12); sfx('thump'); hardKnock(p.x, p.y, 0.5); p.hp = Math.max(1, p.hp - Math.round(maxHp() * (challenge() === CHALLENGE.gentle ? 0.04 : 0.1))); heroFlies({ x: x * PX, y: S.z * PX, h: S.h }, 1.0, 3.2, () => { p.deck = 2; }, { spin: 7 }); }, { spin: 5 });
}
// The one line on the screen says what to do now, not what the whole step is about.
OWN_STEPS.k_buggy.now = () => (G.kart ? 'Push the rust carts away!' : null);
OWN_STEPS.k_boss.now = () => { const e = raxaHere(), n = LR.acts ? LR.acts.n : 1; if (!e) return null; if (LR.swerve && LR.swerve.horn) return 'The horn! Stand in the middle!'; return n === 2 ? 'Hit the red wheel!' : n === 3 ? 'The rail is gone! Stay in the middle.' : 'Beat Captain Raxa!'; };
