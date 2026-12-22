// Full test: plays through the whole story with a scripted "solver", then checks systems one by one.
const log = [];
let fails = 0;
const check = (name, ok, extra = '') => { log.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) fails++; };
const sim = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) update(dt); };
const frameR = () => { render3d(1 / 30); updateHud(); };
const drain = () => { let k = 0; while (G.dialogue && k++ < 200) { advanceDialogue(); advanceDialogue(); } };
const place = (x, y) => { G.player.x = x; G.player.y = y; G.player.kbx = G.player.kby = 0; };
const ensurePlanet = id => { if (G.planet.id !== id) { loadPlanet(id); storyOnArrive(id); drain(); } };
const invuln = () => { G.player.hp = maxHp(); G.player.invuln = 999; };

function solveStep() {
  const st = currentStep();
  const s = G.prog.story;
  const z = st.zone ? ZONE_BY_ID[st.zone] : null;
  switch (st.type) {
    case 'talk': {
      const n = NPC_BY_ID[st.npc];
      ensurePlanet(ZONE_BY_ID[n.zone].planet);
      const p = npcPos(n); place(p.x + 40, p.y + 30); sim(2);
      if (!G.nearNpc) return 'not near npc ' + st.npc;
      interact(); drain(); return null;
    }
    case 'kill': {
      ensurePlanet(z.planet); place(z.cx, z.cy + 200); sim(2);
      let guard = 0;
      while (currentStep() === st && guard++ < 100) {
        const e = makeEnemy(ENEMY_TYPES[pick(z.enemies.length ? z.enemies : z.night)], z, z.cx + 100, z.cy, { spawnT: 0 });
        G.enemies.push(e); killEnemy(e); drain();
      }
      return currentStep() === st ? 'kill stuck' : null;
    }
    case 'collect': {
      const zone = z || G.zones.find(zz => !zz.outpost && (zz.enemies.concat(zz.night)).some(t => !st.types || st.types.includes(t)));
      ensurePlanet(st.planet || zone.planet);
      const zz = z || G.zones.find(q => !q.outpost && (q.enemies.concat(q.night)).some(t => !st.types || st.types.includes(t)));
      place(zz.cx, zz.cy + 200); sim(2);
      let guard = 0;
      while (currentStep() === st && guard++ < 200) {
        const types = (st.types || zz.enemies.concat(zz.night)).filter(t => zz.enemies.concat(zz.night).includes(t));
        const e = makeEnemy(ENEMY_TYPES[pick(types)], zz, zz.cx + 100, zz.cy + 150, { spawnT: 0 });
        G.enemies.push(e); killEnemy(e);
        for (const pk of G.pickups.filter(q => q.kind === 'quest')) { pk.t = 1; place(pk.x, pk.y); updatePickups(0.01); }
        drain();
      }
      return currentStep() === st ? 'collect stuck' : null;
    }
    case 'reach': {
      ensurePlanet(z.planet); place(z.cx + st.dx, z.cy + st.dy + 20); invuln(); storyUpdate(0.016); drain();
      return currentStep() === st ? 'reach stuck' : null;
    }
    case 'activate': {
      ensurePlanet(z.planet); invuln();
      for (let i = 0; i < st.points.length; i++) {
        const [dx, dy] = st.points[i];
        place(z.cx + dx + 30, z.cy + dy + 30); sim(2);
        if (!G.nearPoint) return 'not near point ' + i;
        interact();
        for (let k = 0; k < 500 && G.charge; k++) { invuln(); place(z.cx + dx + 30, z.cy + dy + 30); sim(1, 1 / 30); }
        drain();
      }
      return currentStep() === st ? 'activate stuck ' + s.points.length : null;
    }
    case 'boss': {
      ensurePlanet(z.planet); invuln(); place(z.cx + st.dx + 150, z.cy + st.dy + 150);
      let boss = null;
      for (let k = 0; k < 30 && !boss; k++) { storyUpdate(0.016); boss = G.enemies.find(e => e.storyBoss && !e.dead); }
      if (!boss) return 'boss did not spawn';
      // Let the boss fight for a few seconds to exercise its moves.
      for (let k = 0; k < 600; k++) { invuln(); sim(1, 1 / 60); if (k % 60 === 0) frameR(); if (!G.enemies.includes(boss)) break; }
      if (G.enemies.includes(boss)) { boss.hp = 1; damageEnemy(boss, { damage: 50, knockback: 0 }, 1, 0); }
      drain();
      if (G.modal) $('modal-btn').click();
      drain();
      return currentStep() === st ? 'boss stuck' : null;
    }
    case 'ship': {
      ensurePlanet(START_PLANET); const sp = shipPos(); place(sp.x - 120, sp.y + 150); sim(2);
      if (!G.nearShip) return 'not near ship';
      interact(); drain(); return null;
    }
    case 'travel': {
      if (!G.prog.unlocked.includes(st.planet)) return 'planet locked ' + st.planet;
      loadPlanet(st.planet); storyOnArrive(st.planet); drain(); return null;
    }
  }
  return 'unknown ' + st.type;
}

function whenReady(f) { const t0 = performance.now(); const iv = setInterval(() => { if ((HUMANS.ready || HUMANS.failed) && SCENERY.ready || performance.now() - t0 > 90000) { clearInterval(iv); f(); } }, 150); }
whenReady(() => {
  try {
    check('no errors at boot', !window.__errs.length, JSON.stringify(window.__errs));
    localStorage.clear();
    $('btn-new').click();
    for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
    $('av-name').value = 'Nova';
    AvatarCreator.finish();
    check('game started on Haven', G.running && G.planet.id === 'haven');

    // Movement, attack and camera
    const p0 = { x: G.player.x, y: G.player.y };
    input.keys.add('w'); sim(30); input.keys.delete('w');
    check('W moves', dist(p0.x, p0.y, G.player.x, G.player.y) > 40, `moved ${Math.round(dist(p0.x, p0.y, G.player.x, G.player.y))}`);
    input.keys.add(' '); sim(3); check('space attacks', G.player.atkT >= 0); input.keys.delete(' '); sim(30);
    cycleCamera(); cycleCamera(); cycleCamera(); check('camera cycles', R.cam.mode === 'angled');

    // ---- Whole story ----
    let steps = 0, err = null;
    while (currentStep().type !== 'done' && steps < 60) {
      const before = G.prog.story.step;
      const st = currentStep();
      err = solveStep();
      frameR();
      if (err || G.prog.story.step === before) { check(`story step ${before} (${st.type}: ${st.text})`, false, err || 'no progress'); break; }
      steps++;
    }
    check('story completed', currentStep().type === 'done', `steps solved ${steps}, keys ${G.prog.story.keys}`);
    check('all 5 keys', G.prog.story.keys === 5);
    check('victory flag', G.prog.victory);
    check('all planets unlocked', PLANETS.every(pl => G.prog.unlocked.includes(pl.id)));
    check('ARIA and ship flags', storyFlag('aria') && storyFlag('ship'));
    check('grenade reward', G.prog.gadgets.includes('frag_grenade'));
    check('no errors during story', !window.__errs.length, JSON.stringify(window.__errs.slice(0, 5)));

    // ---- Real travel through the star map (uses the warp timer) ----
    loadPlanet('haven');
    const sp = shipPos(); place(sp.x - 120, sp.y + 150); sim(2);
    interact();
    check('star map opens', G.starMap === true);
    STARMAP.sel = PLANETS.findIndex(pl => pl.id === 'kesh'); renderStarMap(); starMapTravel();
    check('warp started', G.warping === true && !!G.flight);
    // The trip: steering moves the ship, a ring pays credits, flying the whole way lands you.
    const F = G.flight, gold0 = G.prog.gold;
    input.keys.add('a'); for (let i = 0; i < 20; i++) updateFlight(1 / 30); input.keys.delete('a');
    check('flight: A steers the ship', F.x > 3, F.x.toFixed(1));
    const ring = F.rings[0]; F.x = ring.position.x; F.y = ring.position.y; F.vx = F.vy = 0; F.z = ring.position.z - 1; updateFlight(1 / 60);
    check('flight: a ring pays credits', G.prog.gold === gold0 + FLIGHT.ringPay && F.got === 1);
    renderFlight();
    let guard = 0; while (G.flight && guard++ < 2000) updateFlight(1 / 30);
    check('flight: flying the whole way arrives', !G.flight && !G.warping);
    setTimeout(() => {
      try {
        check('arrived on Kesh', G.planet.id === 'kesh' && !G.warping);
        frameR();
        part2();
      } catch (e) { log.push('EXC ' + e.message + ' ' + e.stack); finish(); }
    }, 2200);
  } catch (e) { log.push('EXC ' + e.message + ' ' + e.stack); finish(); }
});

function part2() {
  // ---- Every weapon hits ----
  loadPlanet('glacius');
  const z = ZONE_BY_ID.snow_peaks;
  const bad = [];
  for (const id in WEAPONS) {
    grantWeapon(id, false);
    G.prog.equipped = id;
    G.enemies = []; G.shots = []; G.player.atkT = -1; G.player.atkCd = 0;
    place(z.cx, z.cy + 200); G.player.angle = -Math.PI / 2;
    const e = makeEnemy(ENEMY_TYPES.yeti, z, z.cx, z.cy + 200 - (WEAPONS[id].cls === 'gun' ? 200 : 50), { spawnT: 0 });
    e.hp = e.maxHp = 99999; e.type = Object.assign({}, e.type, { speed: 0, damage: 0 });
    G.enemies.push(e);
    input.keys.add(' ');
    for (let k = 0; k < 50; k++) { invuln(); update(1 / 60); if (k === 10) frameR(); }
    input.keys.delete(' ');
    if (e.hp >= 99999) bad.push(id);
  }
  check('every weapon damages', !bad.length, bad.join(','));

  // ---- Gadgets ----
  for (const id in GADGETS) grantGadget(id);
  const gres = {};
  for (const id in GADGETS) {
    G.enemies = []; G.gadgetCd = {}; G.shieldT = 0; G.healT = 0; G.drone = null;
    place(z.cx, z.cy + 200); G.player.angle = -Math.PI / 2;
    const e = makeEnemy(ENEMY_TYPES.yeti, z, z.cx, z.cy + 100, { spawnT: 0 });
    e.hp = e.maxHp = 99999; e.type = Object.assign({}, e.type, { speed: 0, damage: 0 });
    G.enemies.push(e);
    G.prog.gadget = id;
    G.player.hp = 50;
    useGadget();
    const shieldUp = G.shieldT > 0;
    for (let k = 0; k < 120; k++) { update(1 / 60); if (k === 20) frameR(); }
    gres[id] = id === 'nano_heal' ? G.player.hp > 50 : id === 'energy_shield' ? shieldUp : e.hp < 99999;
  }
  check('every gadget works', Object.values(gres).every(Boolean), JSON.stringify(gres));
  G.shieldT = 5; G.player.invuln = 0;
  check('shield blocks damage', hurtPlayer(10, 0, 0) === false);
  G.shieldT = 0;

  // ---- Every enemy model and every planet renders ----
  let modelErr = '';
  for (const id in ENEMY_TYPES) { try { makeEnemyModel(ENEMY_TYPES[id]); } catch (e) { modelErr += id + ':' + e.message + ' '; } }
  check('all enemy models build', !modelErr, modelErr);
  const calls = {};
  for (const pl of PLANETS) {
    loadPlanet(pl.id);
    for (const zz of G.zones) if (!zz.outpost) { for (const t of zz.enemies.concat(zz.night)) G.enemies.push(makeEnemy(ENEMY_TYPES[t], zz, zz.cx + rand(-200, 200), zz.cy + rand(-200, 200), { spawnT: 0 })); }
    place(G.zones[0].cx, G.zones[0].cy + 200);
    for (let k = 0; k < 5; k++) frameR();
    calls[pl.id] = R.renderer.info.render.calls;
  }
  check('all planets render', !window.__errs.length, JSON.stringify(calls));

  // ---- Side quest ----
  loadPlanet('haven');
  G.prog.story.side = {};
  const tobi = NPC_BY_ID.tobi, tp = npcPos(tobi);
  place(tp.x + 40, tp.y + 30); sim(2); interact(); drain();
  check('side quest offered', G.prog.story.side.tobi_scrap && G.prog.story.side.tobi_scrap.state === 'active');
  const sf = ZONE_BY_ID.scrap_fields;
  for (let i = 0; i < 12; i++) { const e = makeEnemy(ENEMY_TYPES.scrap_bot, sf, sf.cx, sf.cy, { spawnT: 0 }); G.enemies.push(e); killEnemy(e); }
  drain();
  place(tp.x + 40, tp.y + 30); sim(2); interact(); drain();
  check('side quest completed', G.prog.story.side.tobi_scrap.state === 'done');

  // ---- Thief and raid ----
  G.prog.weapons = ['scrap_spear', 'pulse_spear']; G.prog.equipped = 'pulse_spear'; G.prog.thieves = [];
  const wz = ZONE_BY_ID.whisper_woods;
  place(wz.cx, wz.cy + 200); G.player.invuln = 0; G.shieldT = 0;
  const th = makeEnemy(ENEMY_TYPES.infiltrator, wz, wz.cx, wz.cy + 210, { spawnT: 0 });
  G.enemies = [th]; th.atkCd = 0;
  for (let k = 0; k < 20 && !th.carryWeapon; k++) { G.player.invuln = 0; update(1 / 60); }
  check('infiltrator steals a weapon', th.carryWeapon === 'pulse_spear' && G.prog.thieves.length === 1);
  killEnemy(th);
  const wpk = G.pickups.find(q => q.kind === 'weapon');
  if (wpk) { wpk.t = 1; place(wpk.x, wpk.y); updatePickups(0.01); }
  check('weapon recovered', G.prog.weapons.includes('pulse_spear') && !G.prog.thieves.length);
  G.prog.owned.overgrown_ruins = true;
  G.raidT = 0; updateRaids(0.1);
  check('raid starts', !!G.raid);
  if (G.raid) {
    const rz = G.raid.zone; place(rz.cx, rz.cy + 150);
    for (let k = 0; k < 60; k++) { invuln(); update(1 / 30); }
    const wl = G.enemies.find(e => e.warlord);
    if (wl) killEnemy(wl);
    check('raid defended', !G.raid && G.prog.owned[rz.id]);
  }

  // ---- Death, save/load ----
  G.player.invuln = 0; G.shieldT = 0; G.player.dashT = 0;
  hurtPlayer(9999, G.player.x, G.player.y);
  check('death modal', G.modal);
  $('modal-btn').click();
  check('respawn at ship', !G.modal && G.player.hp === maxHp() && dist(G.player.x, G.player.y, shipPos().x, shipPos().y) < 300);
  saveGame();
  const loaded = loadSave();
  check('save/load', loaded && loaded.story.keys === 5 && loaded.weapons.length === G.prog.weapons.length && loaded.planet === G.planet.id);

  // ---- Night planet, day/night ----
  loadPlanet('nocturne');
  check('nocturne always night', nightAmount() === 1);
  loadPlanet('haven'); G.clock = 160;
  check('night on haven at 160s', isNight());

  // ---- v0.4: controls, hotbar, catalog ----
  check('AZERTY: physical KeyQ maps to q (cycle), KeyW to w', physicalKey({ code: 'KeyQ', key: 'a' }) === 'q' && physicalKey({ code: 'KeyW', key: 'z' }) === 'w' && physicalKey({ code: 'Digit2', key: 'é' }) === '2');
  loadPlanet('haven'); G.grabbed = null;
  G.prog.hotbar = G.prog.weapons.slice(0, 3);
  onKeyPress('2'); check('digit selects hotbar slot', G.prog.equipped === G.prog.hotbar[1]);
  onKeyPress('tab'); check('Tab opens arsenal', G.arsenal && !$('arsenal-screen').classList.contains('hidden'));
  ARSENAL_TAB = 'catalog'; renderArsenal(); onKeyPress('tab'); check('arsenal closes', !G.arsenal);
  G.waypoint = { zone: 'whisper_woods' }; const wt = waypointTarget(); check('waypoint guides to terminal', wt && wt.x === ZONE_BY_ID.whisper_woods.cx);
  G.waypoint = { zone: 'cryo_lab' }; check('waypoint on other planet points to ship', waypointTarget().label.includes('Glacius'));
  G.waypoint = null;

  // ---- lakes ----
  const lz = G.zones.find(zz => zz.hazards.some(h => h.kind === 'water'));
  const lake = lz && lz.hazards.filter(h => h.kind === 'water').sort((a, b) => b.depth - a.depth)[0];
  check('lakes exist on Haven', !!lake, lake ? `depth ${lake.depth.toFixed(2)} r ${Math.round(lake.r)}` : '');
  if (lake) {
    place(lake.x, lake.y); G.player.breath = BREATH; G.player.hp = maxHp();
    for (let k = 0; k < 60; k++) { G.player.invuln = 99; update(1 / 60); place(lake.x, lake.y); }
    check('player sinks in deep water', G.player.depth > SWIM_DEPTH, `depth ${G.player.depth.toFixed(2)}`);
    if (lake.depth > DROWN_DEPTH) {
      for (let k = 0; k < 60 * 8; k++) { update(1 / 60); place(lake.x, lake.y); }
      check('drowning hurts after breath runs out', G.player.hp < maxHp() && G.player.breath === 0);
    }
    place(lake.x + lake.r + 40, lake.y); sim(5); check('dry land: depth 0', G.player.depth === 0);
  }
  G.player.hp = maxHp();

  // ---- bonuses ----
  const bz = G.zones.find(zz => !zz.outpost);
  check('boxes spawned', G.boxes.length >= 6, `${G.boxes.length}`);
  const box0 = G.boxes[0]; place(box0.x, box0.y); update(1 / 60);
  check('touching a box starts the roulette', !!G.roulette && !box0.active);
  for (let k = 0; k < 140; k++) update(1 / 60);
  check('roulette ends', !G.roulette);
  G.enemies = []; place(bz.cx, bz.cy + 200);
  const fe = makeEnemy(ENEMY_TYPES.cyber_wolf, bz, bz.cx, bz.cy - 100, { spawnT: 0 }); G.enemies.push(fe);
  grantBonus('freeze'); const fx0 = fe.x, fy0 = fe.y;
  for (let k = 0; k < 60; k++) update(1 / 60);
  check('time freeze stops enemies', fe.x === fx0 && fe.y === fy0);
  G.bonus = {}; for (let k = 0; k < 30; k++) update(1 / 60);
  check('enemies move again after freeze', fe.x !== fx0 || fe.y !== fy0);
  grantBonus('star'); G.player.invuln = 0; check('star power blocks damage', hurtPlayer(20, 0, 0) === false);
  G.enemies = [fe]; fe.hp = fe.maxHp; place(fe.x, fe.y + 10); update(1 / 60); check('star power hurts on touch', fe.hp < fe.maxHp);
  G.bonus = {};
  grantBonus('overdrive'); check('overdrive active', bonusActive('overdrive')); G.bonus = {};

  // ---- kart ----
  G.enemies = []; place(bz.cx, bz.cy + 300); G.player.angle = -Math.PI / 2;
  startKart(Infinity, true);
  const k0 = { x: G.player.x, y: G.player.y };
  let top = 0;
  input.keys.add('w'); for (let k = 0; k < 60; k++) { update(1 / 60); top = Math.max(top, G.kart.speed); } input.keys.delete('w');
  const moved = dist(k0.x, k0.y, G.player.x, G.player.y);
  check('kart drives faster than walking', top > PLAYER.speed * 2, `top speed ${Math.round(top)} vs walk ${PLAYER.speed}, moved ${Math.round(moved)}`);
  frameR();
  const ke = makeEnemy(ENEMY_TYPES.yeti, bz, G.player.x + Math.cos(G.kart.heading) * 220, G.player.y + Math.sin(G.kart.heading) * 220, { spawnT: 0 });
  ke.type = Object.assign({}, ke.type, { speed: 0 }); G.enemies.push(ke);
  const hp0 = ke.hp; G.kart.speed = 0; G.kart.shells = ['red'];
  onKeyPress(' ');
  for (let k = 0; k < 60; k++) update(1 / 60);
  check('shell hits an enemy', ke.hp < hp0, `shells left ${G.kart ? G.kart.shells.length : '-'}`);
  frameR();
  onKeyPress('e'); check('E exits the kart', !G.kart);
  const gp = garagePos(); loadPlanet('haven'); place(gp.x + 20, gp.y + 20); sim(2);
  check('garage prompt', G.nearGarage); interact(); check('garage gives a kart with 3 shells', G.kart && G.kart.shells.length === 3); exitKart();

  // ---- grab ----
  const gz = ZONE_BY_ID.whisper_woods; G.enemies = []; place(gz.cx, gz.cy + 200); G.player.angle = -Math.PI / 2;
  const ge = makeEnemy(ENEMY_TYPES.syndicate_gunner, gz, gz.cx, gz.cy + 150, { spawnT: 0 }); G.enemies.push(ge);
  ge.hp = ge.maxHp * 0.4;
  onKeyPress('g');
  check('grab disarms a weakened enemy', ge.disarmed && G.grabbed && G.grabbed.w.cls === 'gun', G.grabbed ? G.grabbed.w.name : '');
  frameR();
  const uses0 = G.grabbed.uses;
  ge.hp = 9999; ge.maxHp = 9999; ge.type = Object.assign({}, ge.type, { speed: 0 });
  input.keys.add(' '); for (let k = 0; k < 40; k++) { G.player.invuln = 99; update(1 / 60); } input.keys.delete(' ');
  check('grabbed weapon is used and wears out', G.grabbed && G.grabbed.uses < uses0, `uses ${G.grabbed && G.grabbed.uses}`);
  check('grabbed weapon damages', ge.hp < 9999);
  G.enemies = []; onKeyPress('g'); check('G throws the grabbed weapon', !G.grabbed && G.shots.some(s => s.kind === 'thrown'));
  frameR();
  const sw = makeEnemy(ENEMY_TYPES.raider, gz, gz.cx, gz.cy + 150, { spawnT: 0 }); G.enemies = [sw]; sw.hp = sw.maxHp; sw.face = Math.atan2(G.player.y - sw.y, G.player.x - sw.x);
  check('healthy enemy facing you is hard to grab', grabChance(sw) < 0.5);

  frameR();
  log.push(`renderer calls: ${R.renderer.info.render.calls}, triangles: ${R.renderer.info.render.triangles}`);
  check('no JS errors overall', !window.__errs.length, JSON.stringify(window.__errs.slice(0, 5)));
  finish();
}

function finish() {
  log.unshift(fails ? `${fails} FAILED` : 'ALL PASS');
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = log.join('\n'); document.body.appendChild(pre);
}
