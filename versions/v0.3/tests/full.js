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

setTimeout(() => {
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
    check('warp started', G.warping === true);
    setTimeout(() => {
      try {
        check('arrived on Kesh', G.planet.id === 'kesh' && !G.warping);
        frameR();
        part2();
      } catch (e) { log.push('EXC ' + e.message + ' ' + e.stack); finish(); }
    }, 2200);
  } catch (e) { log.push('EXC ' + e.message + ' ' + e.stack); finish(); }
}, 300);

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

  frameR();
  log.push(`renderer calls: ${R.renderer.info.render.calls}, triangles: ${R.renderer.info.render.triangles}`);
  check('no JS errors overall', !window.__errs.length, JSON.stringify(window.__errs.slice(0, 5)));
  finish();
}

function finish() {
  log.unshift(fails ? `${fails} FAILED` : 'ALL PASS');
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = log.join('\n'); document.body.appendChild(pre);
}
