function newHero() {
  localStorage.clear(); $('btn-new').click();
  for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
  $('av-name').value = 'Nova';
  Object.assign(AvatarCreator.av, { hair: 'ponytail', hairColor: '#d85aa8', headgear: 'visor', suit: 'armor', accent: '#5ff0ff', outfit: '#2a3a6a', pants: '#2a2a3a', cape: 'none', skin: '#d09a6a', body: 'normal' });
  AvatarCreator.finish();
  G.prog.story.flags.aria = true; G.prog.story.flags.ship = true; G.prog.unlocked = PLANETS.map(p => p.id);
  G.prog.gold = 840; G.prog.kills = 57; G.prog.story.keys = 2;
  grantGadget('frag_grenade');
}
function settle(n = 60) { for (let i = 0; i < n; i++) { update(1 / 60); if (i % 5 === 0) render3d(1 / 12); } }
function spawn(z, ids, cx, cy) { ids.forEach((id, i) => { const e = makeEnemy(ENEMY_TYPES[id], z, cx + Math.cos(i * 1.7) * (90 + i * 25), cy + Math.sin(i * 1.7) * (90 + i * 25), { spawnT: 0 }); G.enemies.push(e); }); }
function freeze(k = 30) { for (let i = 0; i < k; i++) render3d(1 / 30); updateHud(); G.paused = true; }
const scene = location.hash.slice(1).replace('-low', '').replace(/-face\d?/, '');
if (location.hash.includes('-low')) { GFX.quality = 'low'; applyQuality(); }
function whenHumans(f) { const t0 = performance.now(); const iv = setInterval(() => { if (HUMANS.ready || HUMANS.failed || performance.now() - t0 > 90000) { clearInterval(iv); f(); } }, 150); }
whenHumans(() => { window.__cb = [performance.now(), HUMANS.ready, HUMANS.failed];
  try {
    if (scene === 'menu') { return; }
    if (scene === 'avatardark') {
      localStorage.clear(); $('btn-new').click();
      for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
      Object.assign(AvatarCreator.av, { skin: '#26140b', hair: 'braids', hairColor: '#1d1a17', beard: 'short', headgear: 'none', suit: 'jacket', outfit: '#d68a1e', cape: 'none' });
      AvatarCreator.buildOptions(); AvatarCreator.rebuildModel();
      return;
    }
    newHero();
    if (scene === 'chars') {
      const o = ZONE_BY_ID.haven_outpost;
      G.player.x = o.cx + 200; G.player.y = o.cy + 260;
      settle(5);
      const list = [makeHeroModel(Object.assign({}, G.prog.avatar, { skin: '#26140b', hair: 'short', hairColor: '#1d1a17', beard: 'short', outfit: '#3b6fd1', pants: '#3a3028', accent: 'none', headgear: 'none' })),
        makeHumanoid(Object.assign({ weapon: 'none' }, NPC_BY_ID.mira.model)),
        makeHeroModel(Object.assign({}, G.prog.avatar, { skin: '#e8b48a', hair: 'ponytail', hairColor: '#8a5a2b', beard: 'none', outfit: '#c23b3b', suit: 'armor', accent: '#5ff0ff', headgear: 'none' })),
        makeHumanoid(Object.assign({ weapon: 'none' }, NPC_BY_ID.nalu.model)),
        makeEnemyModel(ENEMY_TYPES.syndicate_thug)];
      const bx = o.cx / PX + 3, bz = o.cy / PX + 3;
      list.forEach((m, i) => { m.position.set(bx + (i - 2) * 0.9, 0, bz); m.rotation.y = 0.25 - i * 0.05; R.scene.add(m); });
      G.paused = true; updateHud();
      document.getElementById('hud').style.display = 'none';
      const zoom = location.hash.includes('face');
      const orig = render3d;
      const draw = () => { orig(1 / 60); if (zoom) { R.camera.position.set(bx - 1.6, 1.78, bz + 1.0); R.camera.lookAt(bx - 1.75, 1.7, bz); } else { R.camera.position.set(bx + 0.2, 1.75, bz + 3.4); R.camera.lookAt(bx, 1.15, bz); } R.camera.fov = zoom ? 30 : 40; R.camera.updateProjectionMatrix(); renderScene(); R.octx.clearRect(0, 0, 3000, 3000); };
      for (let k = 0; k < 4; k++) draw();
      render3d = () => draw();
    } else if (scene === 'people') {
      const o = ZONE_BY_ID.haven_outpost;
      G.player.x = o.cx + 200; G.player.y = o.cy + 260;
      settle(5);
      const av = G.prog.avatar;
      const P = JSON.parse(decodeURIComponent(location.search.slice(1) || '%5B%5D'));
      const defs = P.length ? P : [
        { figure: 'man', skin: '#26140b', hair: 'short', hairColor: '#1d1a17', beard: 'short', outfit: '#3b6fd1', pants: '#3a3028', suit: 'jacket', headgear: 'none', accent: 'none' },
        { figure: 'man', skin: '#f6d3b3', hair: 'long', hairColor: '#8a5a2b', beard: 'none', outfit: '#c23b3b', pants: '#2a3a6a', suit: 'jacket', headgear: 'none', accent: 'none' },
        { figure: 'woman', skin: '#6b4128', hairColor: '#4a2f1b', outfit: '#2a9a9a', pants: '#2a2a3a', suit: 'jacket', headgear: 'none', accent: 'none' },
        { figure: 'man', skin: '#c68a5c', hair: 'mohawk', hairColor: '#c4502d', beard: 'stubble', outfit: '#2b2b2b', pants: '#4a4a4a', suit: 'jacket', headgear: 'none', cape: '#8a1a2a', accent: 'none' },
        { suit: 'armor', outfit: '#8a2a3a', accent: '#ff3a6a', headgear: 'none' }];
      const list = defs.map(d => makeHeroModel(Object.assign({}, av, d)));
      const bx = o.cx / PX + 3, bz = o.cy / PX + 3;
      list.forEach((m, i) => { m.position.set(bx + (i - 2) * 0.95, 0, bz); m.rotation.y = 0.2 - i * 0.05; R.scene.add(m); });
      G.paused = true; updateHud();
      document.getElementById('hud').style.display = 'none';
      const zoom = location.hash.includes('face');
      const orig = render3d;
      let tt = 0;
      const draw = () => { tt += 1 / 30; list.forEach(m => m.userData.kind === 'human' && animatePerson(m, 0, tt + 2, { speed: 0 })); orig(1 / 60); if (zoom) { const fi = +(location.hash.match(/face(\d)/) || [0, 0])[1]; R.camera.position.set(bx + (fi - 2) * 0.95 + 0.1, 1.72, bz + 1.1); R.camera.lookAt(bx + (fi - 2) * 0.95, 1.62, bz); } else { R.camera.position.set(bx + 0.2, 1.6, bz + 4.2); R.camera.lookAt(bx, 1.0, bz); } R.camera.fov = zoom ? 30 : 40; R.camera.updateProjectionMatrix(); renderScene(); R.octx.clearRect(0, 0, 3000, 3000); };
      for (let k = 0; k < 30; k++) draw();
      render3d = () => draw();
    } else if (scene === 'edge' || scene === 'edge2' || scene === 'edge3') {
      const pid = scene === 'edge3' ? 'glacius' : 'haven';
      if (G.planet.id !== pid) loadPlanet(pid);
      G.player.x = 70; G.player.y = scene === 'edge3' ? 700 : 1300; G.player.angle = Math.PI - 0.3;
      if (scene === 'edge') { R.cam.mode = 'behind'; R.cam.yaw = G.player.angle; } else { R.cam.yaw = Math.PI - 0.5; R.cam.zoom = 1.4; }
      settle(60); G.enemies = []; freeze();
    } else if (scene === 'flight' || scene === 'flight2') {
      travelTo('glacius');
      AIM.lastMove = -99;
      const steps = scene === 'flight' ? 140 : 380;
      for (let i = 0; i < steps; i++) { updateFlight(1 / 30); }
      renderFlight();
    } else if (scene === 'journal') {
      G.prog.story.step = 3; G.prog.story.count = 1;
      settle(10); freeze(); G.paused = false; openJournal(true);
    } else if (scene === 'outpost') {
      G.prog.story.step = 7; // talk to Brann? we stay on Haven: use side quest markers
      G.prog.story.step = 2;
      const o = ZONE_BY_ID.haven_outpost;
      G.player.x = o.cx + 40; G.player.y = o.cy + 200; G.player.angle = -0.9;
      R.cam.yaw = -Math.PI / 2 - 0.5; R.cam.zoom = 1.25;
      settle(90); freeze();
    } else if (scene === 'ruins') {
      grantWeapon('energy_blade', false); G.prog.equipped = 'energy_blade';
      const z = ZONE_BY_ID.overgrown_ruins; loadPlanet('haven');
      G.player.x = z.cx + 120; G.player.y = z.cy + 230; G.player.angle = -Math.PI / 2;
      R.cam.mode = 'behind'; R.cam.yaw = -Math.PI / 2;
      settle(60); G.enemies = [];
      spawn(z, ['scrap_drone', 'scrap_bot', 'bio_slime', 'scrap_drone'], G.player.x, G.player.y - 170);
      G.player.atkT = attackDuration(currentWeapon()) * 0.5; G.player.swingId = 9;
      freeze();
    } else if (scene === 'boss') {
      grantWeapon('gravity_hammer', false); G.prog.equipped = 'gravity_hammer';
      loadPlanet('glacius'); G.prog.story.step = MAIN_QUEST.findIndex(s => s.boss === 'frost_colossus');
      G.prog.story.points = [0, 1, 2];
      const z = ZONE_BY_ID.frozen_lake;
      G.player.x = z.cx + 60; G.player.y = z.cy - 60; G.player.angle = -Math.PI / 2 - 0.3; G.clock = 60;
      R.cam.yaw = -Math.PI / 2 + 0.4; R.cam.zoom = 1.3;
      settle(30); G.enemies = [];
      const b = makeEnemy(ENEMY_TYPES.frost_colossus, z, G.player.x - 40, G.player.y - 230, { spawnT: 0, storyBoss: true, label: '☠ Frost Colossus', labelColor: '#ff6a5a' });
      b.hp = b.maxHp * 0.62; G.enemies.push(b);
      spawn(z, ['cryo_trooper', 'frost_wolf'], G.player.x + 80, G.player.y - 120);
      G.telegraphs.push({ x: G.player.x + 120, y: G.player.y + 40, r: 120, t: 0.5, max: 1, damage: 0 });
      for (let i = 0; i < 12; i++) enemyShot(b, Math.PI / 2 + (i / 11 - 0.5) * 0.9, b.type.ranged);
      for (let i = 0; i < 8; i++) { for (const pr of G.projectiles) { pr.x += pr.vx / 60; pr.y += pr.vy / 60; } }
      G.player.atkT = attackDuration(currentWeapon()) * 0.6; G.player.smashed = true;
      R.rings.push({ x: G.player.x, y: G.player.y - 70, r: 30, max: 92, life: 0.3, color: '#8a6aff' });
      freeze(6);
    } else if (scene === 'night') {
      grantWeapon('plasma_launcher', false); G.prog.equipped = 'plasma_launcher';
      loadPlanet('nocturne');
      const z = ZONE_BY_ID.grave_fields;
      G.player.x = z.cx + 100; G.player.y = z.cy + 200; G.player.angle = -Math.PI / 2;
      R.cam.yaw = -Math.PI / 2 - 0.3;
      settle(60); G.enemies = [];
      spawn(z, ['wraith', 'bone_sentinel', 'husk', 'skeleton_archer', 'night_bat'], G.player.x, G.player.y - 200);
      G.drone = { t: 10, x: G.player.x + 50, y: G.player.y, shootT: 1, a: 0 };
      G.shots.push({ x: G.player.x, y: G.player.y - 90, vx: 0, vy: -600, life: 1, w: WEAPONS.plasma_launcher, pierce: 0, hit: new Set(), color: '#c04aff', kind: 'launcher' });
      G.player.recoil = 0.6;
      freeze();
    } else if (scene === 'pyra') {
      grantWeapon('void_spear', false); G.prog.equipped = 'void_spear';
      loadPlanet('pyra');
      const z = ZONE_BY_ID.void_gate;
      G.player.x = z.cx - 50; G.player.y = z.cy - 120; G.player.angle = -Math.PI / 2; G.clock = 20;
      R.cam.yaw = -Math.PI / 2 + 0.2; R.cam.zoom = 1.2;
      settle(40); G.enemies = [];
      const b = makeEnemy(ENEMY_TYPES.admiral_voss, z, G.player.x, G.player.y - 210, { spawnT: 0, storyBoss: true, label: '☠ Admiral Kael Voss', labelColor: '#ff6a5a' });
      G.enemies.push(b); b.hp = b.maxHp * 0.8;
      spawn(z, ['syndicate_elite', 'mech_walker'], G.player.x, G.player.y - 160);
      G.shieldT = 3; G.player.atkT = 0.08;
      freeze();
    } else if (scene === 'dialogue') {
      G.prog.story.step = 5;
      const sp = shipPos(); G.player.x = sp.x - 150; G.player.y = sp.y + 160; G.player.angle = -0.4;
      R.cam.yaw = -0.5; R.cam.zoom = 0.9;
      settle(40);
      playDialogue([['voss', 'I am Admiral Kael Voss. The five Star Keys will be mine, and with them, the Void Heart.']]);
      advanceDialogue();
      freeze();
    } else if (scene === 'starmap') {
      settle(20); openStarMap(); STARMAP.sel = 3; renderStarMap(); freeze(2);
    } else if (scene === 'jungle') {
      grantWeapon('sun_bow', false); G.prog.equipped = 'sun_bow';
      loadPlanet('verdant');
      const z = ZONE_BY_ID.deep_jungle;
      G.player.x = z.cx - 120; G.player.y = z.cy + 220; G.player.angle = -Math.PI / 2; G.clock = 50;
      R.cam.mode = 'behind';
      settle(60); G.enemies = [];
      spawn(z, ['panther', 'lizardman', 'hive_drone', 'hive_drone'], G.player.x, G.player.y - 200);
      freeze();
    }
  } catch (e) { document.title = 'EXC ' + e.message; console.error(e); const pre = document.createElement('pre'); pre.style.cssText = 'position:fixed;top:0;left:0;color:red;z-index:99;background:#000'; pre.textContent = e.message + e.stack; document.body.appendChild(pre); }
  document.title += ' H=' + HUMANS.ready + '/' + HUMANS.failed;
});
if (location.hash === '#avatar') whenHumans(() => {
  localStorage.clear(); $('btn-new').click();
  for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
  Object.assign(AvatarCreator.av, { hair: 'ponytail', hairColor: '#4a2f1b', headgear: 'none', suit: 'armor', accent: '#5ff0ff', outfit: '#2a4a8a', pants: '#2a2a3a', cape: '#8a1a2a', skin: '#e8b48a', beard: 'none', body: 'normal' });
  AvatarCreator.rebuildModel(); AvatarCreator.yaw = 0.4;
  document.title += ' H=' + HUMANS.ready;
});
if (location.hash === '#lake') whenHumans(() => {
  try {
    newHero();
    const z = ZONE_BY_ID.whisper_woods;
    const lake = z.hazards.filter(h => h.kind === 'water').sort((a, b) => b.r - a.r)[0];
    document.title = 'lakes ' + z.hazards.filter(h => h.kind === 'water').length;
    G.player.x = lake.x + lake.r * 0.35; G.player.y = lake.y + lake.r * 0.2; G.player.angle = -Math.PI / 2;
    R.cam.yaw = -Math.PI / 2 - 0.6; R.cam.zoom = 0.9;
    settle(60);
    const e = makeEnemy(ENEMY_TYPES.cyber_wolf, z, lake.x - lake.r * 0.6, lake.y + 10, { spawnT: 0 }); G.enemies.push(e);
    const e2 = makeEnemy(ENEMY_TYPES.syndicate_thug, z, lake.x + lake.r * 0.95, lake.y + lake.r * 0.4, { spawnT: 0 }); G.enemies.push(e2);
    for (let i = 0; i < 20; i++) { G.player.x += 0; update(1/60); }
    freeze();
  } catch (err) { document.title = 'EXC ' + err.message + ' ' + (err.stack || '').split('\n')[1]; }
  document.title += ' H=' + HUMANS.ready + '/' + HUMANS.failed;
});
if (location.hash === '#kart' || location.hash === '#freeze') whenHumans(() => {
  try {
    newHero();
    const z = ZONE_BY_ID.scrap_fields;
    G.player.x = z.cx - 200; G.player.y = z.cy + 250; G.player.angle = -0.4;
    if (location.hash === '#kart') {
      startKart(Infinity, true); G.kart.speed = 520; G.kart.boostT = 0.5; G.kart.heading = -0.4;
      settle(40);
      G.enemies = []; spawn(z, ['scrap_bot', 'scrap_drone', 'syndicate_thug'], G.player.x + 260, G.player.y - 120);
      G.kart.shells = ['red', 'green']; throwShell(); for (let i = 0; i < 12; i++) update(1 / 60);
      freeze();
    } else {
      R.cam.zoom = 0.85;
      settle(40); G.enemies = [];
      spawn(z, ['syndicate_gunner', 'scrap_bot', 'syndicate_thug', 'scrap_drone'], G.player.x + 30, G.player.y - 140);
      const g = G.enemies[0]; g.hp = g.maxHp * 0.3; G.player.x = g.x - 20; G.player.y = g.y + 50; G.player.angle = Math.atan2(g.y - G.player.y, g.x - G.player.x);
      for (const e of G.enemies) { for (let i = 0; i < 3; i++) enemyShot(e, Math.atan2(G.player.y - e.y, G.player.x - e.x) + i * 0.2, ENEMY_TYPES.syndicate_gunner.ranged); }
      for (const pr of G.projectiles) { pr.x += pr.vx * 0.12; pr.y += pr.vy * 0.12; }
      grabAction();
      grantBonus('freeze'); G.roulette = null;
      settle(5);
      freeze();
    }
  } catch (err) { document.title = 'EXC ' + err.message + ' ' + (err.stack || '').split('\n')[1]; }
  document.title += ' H=' + HUMANS.ready + '/' + HUMANS.failed;
});
