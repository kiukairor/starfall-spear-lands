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
const scene = location.hash.slice(1);
setTimeout(() => {
  try {
    if (scene === 'menu') { return; }
    newHero();
    if (scene === 'outpost') {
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
}, 300);
