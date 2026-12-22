// Core game: state, input, simulation and world rendering.

const G = {
  prog: null,
  player: null,
  enemies: [],
  projectiles: [],
  pickups: [],
  particles: [],
  floaters: [],
  cam: { x: 0, y: 0 },
  shake: 0,
  running: false,
  paused: false,
  modal: false,
  time: 0,
  spawnT: 0,
  incomeT: 0,
  saveT: 0,
  currentZone: null,
  nearShop: null,
  nearLockedShop: null,
  shopZone: null,
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let VW = 0, VH = 0;
// World units are zoomed so the hero stays readable on any screen size.
let ZOOM = 1, viewW = 0, viewH = 0;

const ZS = WORLD.zoneSize;
const ZONE_BY_ID = {};
const ZONE_GRID = [];

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

function seededRandom(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function prepareZones() {
  const flowers = ['#ff6b8a', '#ffffff', '#ffd23f', '#b98cff'];
  ZONES.forEach((z, i) => {
    ZONE_BY_ID[z.id] = z;
    (ZONE_GRID[z.row] = ZONE_GRID[z.row] || [])[z.col] = z;
    z.x0 = z.col * ZS;
    z.y0 = z.row * ZS;
    z.cx = z.x0 + ZS / 2;
    z.cy = z.y0 + ZS / 2;
    z.killsToConquer = 6 + z.tier * 4;
    z.maxAlive = 3 + z.tier;
    const rnd = seededRandom(1234 + i * 97);
    z.decorItems = [];
    for (let n = 0; n < 80; n++) {
      const x = z.x0 + 30 + rnd() * (ZS - 60);
      const y = z.y0 + 30 + rnd() * (ZS - 60);
      if (dist(x, y, z.cx, z.cy) < 150) continue;
      const kind = z.decor[Math.floor(rnd() * z.decor.length)];
      z.decorItems.push({ x, y, kind, size: 10 + rnd() * 16, color: flowers[Math.floor(rnd() * flowers.length)] });
    }
    z.decorItems.sort((a, b) => a.y - b.y);
  });
}

function zoneAt(x, y) {
  const c = clamp(Math.floor(x / ZS), 0, WORLD.cols - 1);
  const r = clamp(Math.floor(y / ZS), 0, WORLD.rows - 1);
  return ZONE_GRID[r][c];
}

function distToZone(z, x, y) {
  const dx = Math.max(z.x0 - x, 0, x - (z.x0 + ZS));
  const dy = Math.max(z.y0 - y, 0, y - (z.y0 + ZS));
  return Math.hypot(dx, dy);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ---------- Input ----------

const input = { keys: new Set(), mouseX: 0, mouseY: 0, mouseDown: false };

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (!e.repeat) onKeyPress(k);
  input.keys.add(k);
  if (G.running && [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', e => input.keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });
window.addEventListener('mousemove', e => { input.mouseX = e.clientX; input.mouseY = e.clientY; });
canvas.addEventListener('mousedown', e => { if (e.button === 0) input.mouseDown = true; });
window.addEventListener('mouseup', e => { if (e.button === 0) input.mouseDown = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

const held = (...keys) => keys.some(k => input.keys.has(k));

function onKeyPress(k) {
  if (!G.running) return;
  if (G.modal) {
    if (k === 'enter' || k === ' ') $('modal-btn').click();
    return;
  }
  if (G.shopZone) {
    if (k === 'e' || k === 'escape') closeShop();
    return;
  }
  if (k === 'escape') { togglePause(); return; }
  if (G.paused) return;
  if (k === 'e' && G.nearShop) openShop(G.nearShop);
  else if (k === 'q') cycleWeapon();
  else if (k >= '1' && k <= '9') equipIndex(Number(k) - 1);
  else if (k === 'h') drinkPotion();
  else if (k === ' ' || k === 'shift') dash();
}

function togglePause(force) {
  const pause = force === undefined ? !G.paused : force;
  G.paused = pause;
  input.mouseDown = false;
  if (pause) showScreen('pause-screen'); else hideScreen('pause-screen');
}

// ---------- Lifecycle ----------

function resize() {
  const dpr = window.devicePixelRatio || 1;
  VW = window.innerWidth;
  VH = window.innerHeight;
  canvas.width = VW * dpr;
  canvas.height = VH * dpr;
  canvas.style.width = VW + 'px';
  canvas.style.height = VH + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ZOOM = clamp(Math.min(VW, VH) / 600, 1, 1.6);
  viewW = VW / ZOOM;
  viewH = VH / ZOOM;
}

function maxHp() {
  return PLAYER.baseHp + G.prog.maxHpLevel * PLAYER.hpPerLevel;
}

function makePlayer() {
  const home = ZONE_BY_ID[HOME_ZONE_ID];
  return {
    x: home.cx, y: home.cy + 110, r: PLAYER.radius,
    angle: -Math.PI / 2, hp: maxHp(),
    atkT: -1, atkAngle: 0, atkCd: 0, hitSet: new Set(),
    dashT: 0, dashCd: 0, dashX: 0, dashY: 0,
    kbx: 0, kby: 0, invuln: 0, walk: 0,
  };
}

function startGame(prog) {
  G.prog = prog;
  G.player = makePlayer();
  G.enemies = []; G.projectiles = []; G.pickups = []; G.particles = []; G.floaters = [];
  G.running = true; G.paused = false; G.modal = false; G.shopZone = null;
  G.currentZone = null; G.time = 0; G.spawnT = 0; G.incomeT = 0; G.saveT = 0;
  G.cam.x = G.player.x - viewW / 2;
  G.cam.y = G.player.y - viewH / 2;
  showScreen('hud');
  if (prog.kills === 0) {
    setTimeout(() => toast('Walk out of the Homestead and fight with your spear!', '#ffe9a8'), 1200);
    setTimeout(() => toast('Kill enough enemies in a land to conquer it and unlock its shop.', '#ffe9a8'), 4500);
  }
}

function saveGame() {
  if (G.prog) writeSave(G.prog);
}

function quitToMenu() {
  saveGame();
  G.running = false;
  G.paused = false;
  hideScreen('pause-screen');
  hideScreen('hud');
  ctx.clearRect(0, 0, VW, VH);
  showMenu();
}

// ---------- Weapons and items ----------

function currentWeapon() { return WEAPONS[G.prog.equipped]; }

function equipIndex(i) {
  const id = G.prog.weapons[i];
  if (id && id !== G.prog.equipped) {
    G.prog.equipped = id;
    toast(`Equipped ${WEAPONS[id].name}`);
  }
}

function cycleWeapon() {
  const list = G.prog.weapons;
  equipIndex((list.indexOf(G.prog.equipped) + 1) % list.length);
}

function grantWeapon(id, announce = true) {
  if (G.prog.weapons.includes(id)) return false;
  G.prog.weapons.push(id);
  G.prog.weapons.sort((a, b) => WEAPONS[a].tier - WEAPONS[b].tier || WEAPONS[a].price - WEAPONS[b].price);
  if (announce) toast(`New weapon: ${WEAPONS[id].name}! Press ${G.prog.weapons.indexOf(id) + 1} to equip it.`, '#7fe0ff');
  saveGame();
  return true;
}

function drinkPotion() {
  const p = G.player;
  if (G.prog.potions <= 0) { toast('No potions left. Buy some at a shop.', '#ff8a7a'); return; }
  if (p.hp >= maxHp()) return;
  G.prog.potions--;
  p.hp = Math.min(maxHp(), p.hp + ECONOMY.potionHeal);
  floater(p.x, p.y - 30, `+${ECONOMY.potionHeal}`, '#6bff8a');
  burst(p.x, p.y, '#6bff8a', 14);
}

function dash() {
  const p = G.player;
  if (p.dashCd > 0) return;
  let dx = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  let dy = (held('s', 'arrowdown') ? 1 : 0) - (held('w', 'arrowup') ? 1 : 0);
  if (!dx && !dy) { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
  const len = Math.hypot(dx, dy);
  p.dashX = dx / len; p.dashY = dy / len;
  p.dashT = PLAYER.dashTime;
  p.dashCd = PLAYER.dashCooldown;
}

// ---------- Player ----------

function attackDuration(w) { return clamp(w.cooldown * 0.7, 0.14, 0.3); }

function spearExtension(p, w) {
  if (p.atkT < 0) return 0;
  const t = p.atkT / attackDuration(w);
  return t < 0.35 ? Math.sqrt(t / 0.35) : 1 - (t - 0.35) / 0.65;
}

function updatePlayer(dt) {
  const p = G.player;
  const w = currentWeapon();
  let mx = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  let my = (held('s', 'arrowdown') ? 1 : 0) - (held('w', 'arrowup') ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len) { mx /= len; my /= len; p.walk += dt; }

  if (p.atkT < 0) p.angle = Math.atan2(input.mouseY / ZOOM + G.cam.y - p.y, input.mouseX / ZOOM + G.cam.x - p.x);

  p.dashCd -= dt;
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.dashX * PLAYER.dashSpeed * dt;
    p.y += p.dashY * PLAYER.dashSpeed * dt;
    if (Math.random() < 0.7) G.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: 10, color: 'rgba(255,255,255,0.5)' });
  } else {
    const slow = p.atkT >= 0 ? 0.55 : 1;
    p.x += mx * PLAYER.speed * slow * dt;
    p.y += my * PLAYER.speed * slow * dt;
  }
  p.x += p.kbx * dt; p.y += p.kby * dt;
  const damp = Math.pow(0.001, dt);
  p.kbx *= damp; p.kby *= damp;
  p.x = clamp(p.x, p.r, WORLD.width - p.r);
  p.y = clamp(p.y, p.r, WORLD.height - p.r);

  p.atkCd -= dt;
  if (input.mouseDown && p.atkCd <= 0 && p.atkT < 0) {
    p.atkT = 0;
    p.atkCd = w.cooldown;
    p.hitSet.clear();
  }
  if (p.atkT >= 0) {
    p.atkT += dt;
    if (p.atkT > attackDuration(w)) p.atkT = -1;
    else checkSpearHits(p, w);
  }

  p.invuln -= dt;
  if (G.prog.owned[zoneAt(p.x, p.y).id]) p.hp = Math.min(maxHp(), p.hp + PLAYER.regenInOwnedLand * dt);
}

function checkSpearHits(p, w) {
  const ext = spearExtension(p, w);
  if (ext < 0.3) return;
  const { tip } = spearGeometry(w, ext);
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  const ox = p.x - sin * SPEAR_SIDE, oy = p.y + cos * SPEAR_SIDE;
  const ax = ox + cos * 8, ay = oy + sin * 8;
  const bx = ox + cos * tip, by = oy + sin * tip;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || p.hitSet.has(e)) continue;
    if (distToSegment(e.x, e.y, ax, ay, bx, by) < e.r + w.width / 2) {
      p.hitSet.add(e);
      damageEnemy(e, w, cos, sin, bx, by);
    }
  }
}

function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player;
  if (p.invuln > 0 || p.dashT > 0 || G.modal) return;
  p.hp -= dmg;
  p.invuln = PLAYER.invulnTime;
  const d = dist(fromX, fromY, p.x, p.y) || 1;
  p.kbx += ((p.x - fromX) / d) * 260;
  p.kby += ((p.y - fromY) / d) * 260;
  G.shake = Math.max(G.shake, 8);
  floater(p.x, p.y - 28, `-${dmg}`, '#ff5a4a');
  burst(p.x, p.y, '#d8352a', 8);
  if (p.hp <= 0) playerDied();
}

function playerDied() {
  const prog = G.prog;
  const lost = Math.floor(prog.gold * ECONOMY.deathGoldLoss);
  prog.gold -= lost;
  input.mouseDown = false;
  saveGame();
  showModal('You have fallen!',
    `The enemies took ${lost} gold from you. Your lands, weapons and conquest progress are safe. Rest at the Homestead and try again.`,
    'Respawn at Homestead',
    () => {
      G.player = makePlayer();
      G.enemies = [];
      G.projectiles = [];
    });
}

// ---------- Enemies ----------

function spawnEnemy(z) {
  const p = G.player;
  const type = ENEMY_TYPES[z.enemies[Math.floor(Math.random() * z.enemies.length)]];
  for (let tries = 0; tries < 15; tries++) {
    const x = rand(z.x0 + 60, z.x0 + ZS - 60);
    const y = rand(z.y0 + 60, z.y0 + ZS - 60);
    if (dist(x, y, p.x, p.y) < 380) continue;
    G.enemies.push({
      type, zone: z.id, x, y, r: type.radius, hp: type.hp, maxHp: type.hp,
      kbx: 0, kby: 0, atkCd: 0, shootT: rand(0.8, 1.6), hurtT: 0, burnT: 0, burnDps: 0, slowT: 0,
      spawnT: 0.5, face: rand(0, TAU), seed: rand(0, 10), wx: x, wy: y, wanderT: 0, strafe: Math.random() < 0.5 ? 1 : -1,
      dead: false,
    });
    return;
  }
}

function updateSpawning(dt) {
  G.spawnT -= dt;
  if (G.spawnT > 0) return;
  G.spawnT = 0.5;
  const p = G.player;
  const here = zoneAt(p.x, p.y);
  for (const z of ZONES) {
    if (G.prog.owned[z.id] || !z.enemies.length) continue;
    const d = distToZone(z, p.x, p.y);
    if (d > 500) continue;
    const alive = G.enemies.reduce((n, e) => n + (e.zone === z.id ? 1 : 0), 0);
    const cap = z === here ? z.maxAlive : Math.ceil(z.maxAlive / 2);
    if (alive < cap) spawnEnemy(z);
  }
  // Forget enemies that are far away so the world stays light.
  G.enemies = G.enemies.filter(e => distToZone(ZONE_BY_ID[e.zone], p.x, p.y) < 900);
}

function updateEnemy(e, dt) {
  const t = e.type;
  const p = G.player;
  const z = ZONE_BY_ID[e.zone];
  e.hurtT -= dt;
  e.atkCd -= dt;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }

  if (e.burnT > 0) {
    e.burnT -= dt;
    e.hp -= e.burnDps * dt;
    if (Math.random() < 0.3) G.particles.push({ x: e.x + rand(-e.r, e.r), y: e.y + rand(-e.r, e.r), vx: 0, vy: -40, life: 0.4, max: 0.4, size: 4, color: '#ff8a2a' });
    if (e.hp <= 0) { killEnemy(e); return; }
  }
  let speed = t.speed;
  if (e.slowT > 0) { e.slowT -= dt; speed *= 0.5; }

  const dx = p.x - e.x, dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const playerHere = zoneAt(p.x, p.y) === z;
  let mx = 0, my = 0;

  if (playerHere && d < t.aggro) {
    e.face = Math.atan2(dy, dx);
    if (t.ranged) {
      const R = t.ranged;
      if (d > R.range * 0.85) { mx = dx / d; my = dy / d; }
      else if (d < R.range * 0.5) { mx = -dx / d; my = -dy / d; }
      else { mx = (-dy / d) * e.strafe * 0.6; my = (dx / d) * e.strafe * 0.6; }
      e.shootT -= dt;
      if (e.shootT <= 0 && d < R.range) {
        e.shootT = R.cooldown * rand(0.8, 1.2);
        G.projectiles.push({ x: e.x, y: e.y, vx: (dx / d) * R.speed, vy: (dy / d) * R.speed, damage: R.damage, kind: R.kind, color: R.color, r: R.kind === 'arrow' ? 4 : 7, life: R.range / R.speed + 0.4 });
      }
    } else {
      mx = dx / d; my = dy / d;
    }
  } else {
    e.wanderT -= dt;
    if (e.wanderT <= 0 || dist(e.x, e.y, e.wx, e.wy) < 10) {
      e.wanderT = rand(2, 5);
      e.wx = clamp(e.x + rand(-200, 200), z.x0 + 40, z.x0 + ZS - 40);
      e.wy = clamp(e.y + rand(-200, 200), z.y0 + 40, z.y0 + ZS - 40);
    }
    const wd = dist(e.x, e.y, e.wx, e.wy) || 1;
    mx = ((e.wx - e.x) / wd) * 0.35;
    my = ((e.wy - e.y) / wd) * 0.35;
    if (wd > 10) e.face = Math.atan2(my, mx);
  }

  e.x += (mx * speed + e.kbx) * dt;
  e.y += (my * speed + e.kby) * dt;
  const damp = Math.pow(0.002, dt);
  e.kbx *= damp; e.kby *= damp;
  e.x = clamp(e.x, z.x0 + e.r, z.x0 + ZS - e.r);
  e.y = clamp(e.y, z.y0 + e.r, z.y0 + ZS - e.r);

  if (d < e.r + p.r && e.atkCd <= 0) {
    e.atkCd = 0.8;
    hurtPlayer(t.damage, e.x, e.y);
  }
}

function separateEnemies() {
  const list = G.enemies;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
  }
}

function damageEnemy(e, w, dirX, dirY, hitX, hitY) {
  const crit = Math.random() < 0.1;
  const dmg = Math.round(w.damage * (crit ? 2 : 1) * rand(0.9, 1.1));
  e.hp -= dmg;
  e.hurtT = 0.1;
  e.kbx += (dirX * w.knockback) / e.type.mass;
  e.kby += (dirY * w.knockback) / e.type.mass;
  if (w.burn) { e.burnT = 3; e.burnDps = w.burn; }
  if (w.slow) e.slowT = w.slow;
  if (w.lifesteal) G.player.hp = Math.min(maxHp(), G.player.hp + dmg * w.lifesteal);
  floater(e.x, e.y - e.r - 6, crit ? `${dmg}!` : `${dmg}`, crit ? '#ffd54a' : '#ffffff');
  burst(clamp(hitX, e.x - e.r, e.x + e.r), clamp(hitY, e.y - e.r, e.y + e.r), e.type.color, 6);
  G.shake = Math.max(G.shake, crit ? 6 : 3);
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  const prog = G.prog;
  const z = ZONE_BY_ID[e.zone];
  prog.kills++;
  prog.zoneKills[z.id] = (prog.zoneKills[z.id] || 0) + 1;
  burst(e.x, e.y, e.type.color, 18);

  let gold = Math.max(1, Math.round(e.type.gold * rand(0.8, 1.25)));
  const coins = Math.min(5, gold);
  for (let i = 0; i < coins; i++) {
    const value = Math.floor(gold / (coins - i));
    gold -= value;
    dropPickup('coin', e.x, e.y, value);
  }
  if (Math.random() < ECONOMY.potionDropChance) dropPickup('potion', e.x, e.y);
  if (Math.random() < ECONOMY.weaponDropChance) {
    const choices = Object.values(WEAPONS).filter(w => w.tier > 0 && w.tier <= z.tier && !prog.weapons.includes(w.id) && !G.pickups.some(pk => pk.weapon === w.id));
    if (choices.length) dropPickup('weapon', e.x, e.y, 0, choices[Math.floor(Math.random() * choices.length)].id);
  }

  checkMilestones();
  if (!prog.owned[z.id] && prog.zoneKills[z.id] >= z.killsToConquer) conquerZone(z);
}

function checkMilestones() {
  const prog = G.prog;
  const next = ECONOMY.killMilestones[prog.milestonesClaimed];
  if (!next || prog.kills < next) return;
  prog.milestonesClaimed++;
  const p = G.player;
  const unowned = Object.values(WEAPONS)
    .filter(w => !prog.weapons.includes(w.id) && !G.pickups.some(pk => pk.weapon === w.id))
    .sort((a, b) => a.tier - b.tier || a.price - b.price);
  if (unowned.length) {
    dropPickup('weapon', p.x + Math.cos(p.angle) * 40, p.y + Math.sin(p.angle) * 40, 0, unowned[0].id);
    banner(`${next} kills!`, 'A weapon reward has dropped at your feet');
  } else {
    const bonus = 100 * prog.milestonesClaimed;
    prog.gold += bonus;
    banner(`${next} kills!`, `Reward: ${bonus} gold`);
  }
}

function conquerZone(z) {
  const prog = G.prog;
  prog.owned[z.id] = true;
  const bonus = z.tier * ECONOMY.conquestBonusPerTier;
  prog.gold += bonus;
  for (const e of G.enemies) {
    if (e.zone === z.id && !e.dead) { e.dead = true; burst(e.x, e.y, '#ffffff', 10); }
  }
  banner(`${z.name} conquered!`, `+${bonus} gold · New shop unlocked: ${z.shop.name}`);
  toast(`${z.name} now earns you ${z.tier * ECONOMY.incomePerTier} gold every ${ECONOMY.incomeInterval}s.`, '#ffd54a');
  G.shake = 12;
  saveGame();
  if (!prog.victory && ZONES.every(zz => prog.owned[zz.id])) {
    prog.victory = true;
    saveGame();
    setTimeout(() => showModal('All lands are yours!',
      `${prog.avatar.name}, you have conquered every land with ${prog.kills} kills. You can keep playing to collect every weapon.`,
      'Keep playing'), 1500);
  }
}

// ---------- Projectiles, pickups, effects ----------

function updateProjectiles(dt) {
  const p = G.player;
  for (const pr of G.projectiles) {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    if (G.prog.owned[zoneAt(pr.x, pr.y).id]) { pr.life = 0; continue; }
    if (dist(pr.x, pr.y, p.x, p.y) < p.r + pr.r) {
      pr.life = 0;
      hurtPlayer(pr.damage, pr.x - pr.vx, pr.y - pr.vy);
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0);
}

function dropPickup(kind, x, y, value = 0, weapon = null) {
  const a = rand(0, TAU), s = rand(60, 160);
  G.pickups.push({ kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, value, weapon, t: 0 });
}

function updatePickups(dt) {
  const p = G.player;
  const prog = G.prog;
  const damp = Math.pow(0.02, dt);
  for (const pk of G.pickups) {
    pk.t += dt;
    pk.x += pk.vx * dt; pk.y += pk.vy * dt;
    pk.vx *= damp; pk.vy *= damp;
    if (pk.t < 0.35) continue;
    const d = dist(pk.x, pk.y, p.x, p.y);
    if (d < 120 && pk.kind !== 'weapon') {
      pk.x += ((p.x - pk.x) / d) * 420 * dt;
      pk.y += ((p.y - pk.y) / d) * 420 * dt;
    }
    if (d < p.r + 12) {
      pk.taken = true;
      if (pk.kind === 'coin') {
        prog.gold += pk.value;
        floater(p.x + rand(-10, 10), p.y - 26, `+${pk.value}`, '#ffd54a');
      } else if (pk.kind === 'potion') {
        if (prog.potions < ECONOMY.maxPotions) { prog.potions++; toast('Found a health potion!', '#6bff8a'); }
        else { prog.gold += 10; floater(p.x, p.y - 26, '+10', '#ffd54a'); }
      } else if (pk.kind === 'weapon') {
        if (!grantWeapon(pk.weapon)) prog.gold += WEAPONS[pk.weapon].tier * 30;
      }
    }
    if (pk.kind === 'coin' && pk.t > 30) pk.taken = true;
  }
  G.pickups = G.pickups.filter(pk => !pk.taken);
}

function landIncome() {
  return ZONES.reduce((sum, z) => sum + (G.prog.owned[z.id] ? z.tier * ECONOMY.incomePerTier : 0), 0);
}

function updateIncome(dt) {
  G.incomeT += dt;
  if (G.incomeT < ECONOMY.incomeInterval) return;
  G.incomeT = 0;
  const income = landIncome();
  if (income > 0) {
    G.prog.gold += income;
    toast(`+${income} gold from your lands`, '#ffd54a');
  }
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = rand(60, 220);
    const life = rand(0.25, 0.55);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: rand(2, 5), color });
  }
}

function floater(x, y, text, color) {
  G.floaters.push({ x, y, text, color, life: 0.9 });
}

function updateEffects(dt) {
  for (const pt of G.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= 0.92; pt.vy *= 0.92;
    pt.life -= dt;
  }
  G.particles = G.particles.filter(pt => pt.life > 0);
  for (const f of G.floaters) { f.y -= 40 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter(f => f.life > 0);
}

// ---------- Zones and camera ----------

function updateZoneTracking() {
  const p = G.player;
  const z = zoneAt(p.x, p.y);
  if (z !== G.currentZone) {
    G.currentZone = z;
    if (G.prog.owned[z.id]) banner(z.name, z.id === HOME_ZONE_ID ? 'Home, sweet home' : 'Your land');
    else banner(z.name, `Tier ${z.tier} · Kill ${z.killsToConquer - (G.prog.zoneKills[z.id] || 0)} more enemies to conquer it`);
  }
  G.nearShop = null;
  G.nearLockedShop = null;
  for (const zz of ZONES) {
    if (dist(p.x, p.y, zz.cx, zz.cy) < 85) {
      if (G.prog.owned[zz.id]) G.nearShop = zz; else G.nearLockedShop = zz;
    }
  }
}

function updateCamera(dt) {
  const p = G.player;
  const tx = clamp(p.x - viewW / 2, Math.min(0, WORLD.width - viewW), Math.max(0, WORLD.width - viewW));
  const ty = clamp(p.y - viewH / 2, Math.min(0, WORLD.height - viewH), Math.max(0, WORLD.height - viewH));
  const k = 1 - Math.pow(0.0001, dt);
  G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
}

// ---------- Main update / render ----------

function update(dt) {
  G.time += dt;
  updatePlayer(dt);
  updateZoneTracking();
  updateSpawning(dt);
  for (const e of G.enemies) if (!e.dead) updateEnemy(e, dt);
  separateEnemies();
  G.enemies = G.enemies.filter(e => !e.dead);
  updateProjectiles(dt);
  updatePickups(dt);
  updateEffects(dt);
  updateIncome(dt);
  updateCamera(dt);
  G.shake = Math.max(0, G.shake - dt * 30);
  G.saveT += dt;
  if (G.saveT > 15) { G.saveT = 0; saveGame(); }
}

function inView(x, y, margin = 60) {
  return x > G.cam.x - margin && x < G.cam.x + viewW + margin && y > G.cam.y - margin && y < G.cam.y + viewH + margin;
}

function renderZones() {
  for (const z of ZONES) {
    if (z.x0 > G.cam.x + viewW || z.x0 + ZS < G.cam.x || z.y0 > G.cam.y + viewH || z.y0 + ZS < G.cam.y) continue;
    ctx.fillStyle = z.ground;
    ctx.fillRect(z.x0, z.y0, ZS, ZS);
    for (const d of z.decorItems) {
      if (!inView(d.x, d.y)) continue;
      ctx.save(); ctx.translate(d.x, d.y); drawDecor(ctx, d); ctx.restore();
    }
    const owned = G.prog.owned[z.id];
    if (!owned) {
      ctx.fillStyle = 'rgba(60,0,0,0.10)';
      ctx.fillRect(z.x0, z.y0, ZS, ZS);
    }
    ctx.strokeStyle = owned ? 'rgba(255,213,74,0.55)' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 6;
    ctx.setLineDash(owned ? [] : [24, 16]);
    ctx.strokeRect(z.x0 + 3, z.y0 + 3, ZS - 6, ZS - 6);
    ctx.setLineDash([]);
    drawShop(ctx, z.cx, z.cy, z.shop.name, owned, G.prog.avatar.outfit, G.time);
  }
}

function renderPickups() {
  for (const pk of G.pickups) {
    if (!inView(pk.x, pk.y)) continue;
    const bob = Math.sin(G.time * 5 + pk.x) * 2;
    if (pk.kind === 'coin') {
      ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.5;
      circle(ctx, pk.x, pk.y + bob, 5); ctx.fill(); ctx.stroke();
    } else if (pk.kind === 'potion') {
      ctx.fillStyle = '#e8473a'; circle(ctx, pk.x, pk.y + bob, 7); ctx.fill();
      ctx.fillStyle = '#ddd'; ctx.fillRect(pk.x - 2.5, pk.y + bob - 12, 5, 6);
    } else {
      ctx.save();
      ctx.shadowColor = '#7fe0ff'; ctx.shadowBlur = 16 + Math.sin(G.time * 6) * 6;
      ctx.fillStyle = 'rgba(127,224,255,0.25)';
      circle(ctx, pk.x, pk.y, 26); ctx.fill();
      ctx.restore();
      drawSpear(ctx, WEAPONS[pk.weapon], pk.x - 30, pk.y + bob - 10, -0.5, 0, G.time);
      ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#7fe0ff'; ctx.fillText(WEAPONS[pk.weapon].name, pk.x, pk.y + 38);
    }
  }
}

function renderPlayer() {
  const p = G.player;
  const w = currentWeapon();
  const ext = spearExtension(p, w);
  const flash = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0;
  drawSpear(ctx, w, p.x, p.y, p.angle, ext, G.time);
  drawAvatar(ctx, G.prog.avatar, p.x, p.y, p.angle, { walk: p.walk, thrust: ext, flash });
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.fillStyle = '#fff';
  ctx.strokeText(G.prog.avatar.name, p.x, p.y - 30);
  ctx.fillText(G.prog.avatar.name, p.x, p.y - 30);
}

function renderProjectiles() {
  for (const pr of G.projectiles) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    if (pr.kind === 'arrow') {
      ctx.strokeStyle = pr.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.fillStyle = '#ddd'; poly(ctx, [10, 0, 4, -3, 4, 3]); ctx.fill();
    } else {
      ctx.shadowColor = pr.color; ctx.shadowBlur = 14;
      ctx.fillStyle = pr.color; circle(ctx, 0, 0, pr.r); ctx.fill();
    }
    ctx.restore();
  }
}

function render() {
  ctx.fillStyle = '#15110d';
  ctx.fillRect(0, 0, VW, VH);
  const sx = (Math.random() - 0.5) * G.shake, sy = (Math.random() - 0.5) * G.shake;
  ctx.save();
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-G.cam.x + sx, -G.cam.y + sy);
  renderZones();
  renderPickups();

  const actors = G.enemies.filter(e => inView(e.x, e.y));
  actors.push(G.player);
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) {
    if (a === G.player) renderPlayer(); else drawEnemy(ctx, a, G.time);
  }

  renderProjectiles();
  for (const pt of G.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    circle(ctx, pt.x, pt.y, pt.size); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.fillStyle = f.color;
    ctx.strokeText(f.text, f.x, f.y); ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

let lastFrame = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0);
  lastFrame = ts;
  if (G.running) {
    if (!G.paused) update(dt);
    render();
    updateHud();
  }
  requestAnimationFrame(frame);
}
