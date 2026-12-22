// Core game simulation: state, input, combat, AI, thieves, raids, day/night.
// The simulation is 2D (x, y on the ground in px); js/render3d.js draws it in 3D.

const G = {
  prog: null,
  player: null,
  enemies: [],
  projectiles: [],
  pickups: [],
  running: false,
  paused: false,
  modal: false,
  time: 0,
  clock: 0,
  wasNight: false,
  spawnT: 0,
  incomeT: 0,
  saveT: 0,
  raidT: 0,
  raid: null,
  thiefCd: 0,
  currentZone: null,
  nearShop: null,
  nearLockedShop: null,
  shopZone: null,
};

const ZS = WORLD.zoneSize;
const ZONE_BY_ID = {};
const ZONE_GRID = [];
const COLLIDE_CELL = 200;
const colliderGrid = new Map();

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const angleDiff = (a, b) => Math.abs(((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI);

function seededRandom(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- World setup ----------

let DECOR_DEFS = null;
const FLOWER_COLORS = ['#ff6b8a', '#ffffff', '#ffd23f', '#b98cff', '#ff8a3a'];

function addCollider(c) {
  const key = `${Math.floor(c.x / COLLIDE_CELL)},${Math.floor(c.y / COLLIDE_CELL)}`;
  if (!colliderGrid.has(key)) colliderGrid.set(key, []);
  colliderGrid.get(key).push(c);
}

function blockedAt(x, y, r, tallOnly = false) {
  const cx = Math.floor(x / COLLIDE_CELL), cy = Math.floor(y / COLLIDE_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) {
      if ((!tallOnly || c.tall) && dist(x, y, c.x, c.y) < c.r + r) return true;
    }
  }
  return false;
}

function resolveCollision(ent) {
  const cx = Math.floor(ent.x / COLLIDE_CELL), cy = Math.floor(ent.y / COLLIDE_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) {
      const dx = ent.x - c.x, dy = ent.y - c.y;
      const d = Math.hypot(dx, dy), min = c.r + ent.r;
      if (d < min && d > 0.001) {
        ent.x = c.x + (dx / d) * min;
        ent.y = c.y + (dy / d) * min;
      }
    }
  }
}

function prepareZones() {
  DECOR_DEFS = buildDecorDefs();
  ZONES.forEach((z, i) => {
    ZONE_BY_ID[z.id] = z;
    (ZONE_GRID[z.row] = ZONE_GRID[z.row] || [])[z.col] = z;
    z.x0 = z.col * ZS;
    z.y0 = z.row * ZS;
    z.cx = z.x0 + ZS / 2;
    z.cy = z.y0 + ZS / 2;
    z.killsToConquer = 6 + z.tier * 3;
    z.maxAlive = 3 + z.tier;
    z.hazards = [];
    z.decorItems = [];
    addCollider({ x: z.cx, y: z.cy - 8, r: 55, tall: true }); // the shop

    const theme = THEMES[z.theme];
    const kinds = Object.keys(theme.decor);
    const total = kinds.reduce((s, k) => s + theme.decor[k], 0);
    const rnd = seededRandom(1234 + i * 97);
    let placed = 0;
    for (let n = 0; n < 260 && placed < 80; n++) {
      let roll = rnd() * total, kind = kinds[0];
      for (const k of kinds) { roll -= theme.decor[k]; if (roll <= 0) { kind = k; break; } }
      const def = DECOR_DEFS[kind];
      const size = 0.75 + rnd() * 0.6;
      const x = z.x0 + 50 + rnd() * (ZS - 100);
      const y = z.y0 + 50 + rnd() * (ZS - 100);
      if (dist(x, y, z.cx, z.cy) < 190) continue;
      const solid = def.collide * size;
      if (solid && blockedAt(x, y, solid + 30)) continue;
      z.decorItems.push({ x, y, kind, size, rot: rnd() * TAU, color: FLOWER_COLORS[Math.floor(rnd() * FLOWER_COLORS.length)] });
      if (solid) addCollider({ x, y, r: solid, tall: !!def.tall });
      if (def.hazard) z.hazards.push({ x, y, r: def.hazardRadius * size, kind: def.hazard });
      placed++;
    }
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

// ---------- Day / night ----------

function nightAmount() {
  const c = G.clock % DAY_CYCLE.length;
  if (c < DAY_CYCLE.duskStart) return 0;
  if (c < DAY_CYCLE.nightStart) return (c - DAY_CYCLE.duskStart) / (DAY_CYCLE.nightStart - DAY_CYCLE.duskStart);
  if (c < DAY_CYCLE.dawnStart) return 1;
  return 1 - (c - DAY_CYCLE.dawnStart) / (DAY_CYCLE.length - DAY_CYCLE.dawnStart);
}
const isNight = () => nightAmount() >= 0.5;

function clockLabel() {
  const c = G.clock % DAY_CYCLE.length;
  if (c < DAY_CYCLE.duskStart) return `☀️ Day · night in ${Math.ceil(DAY_CYCLE.duskStart - c)}s`;
  if (c < DAY_CYCLE.nightStart) return '🌇 Dusk';
  if (c < DAY_CYCLE.dawnStart) return `🌙 Night · dawn in ${Math.ceil(DAY_CYCLE.dawnStart - c)}s`;
  return '🌅 Dawn';
}

function updateDayNight(dt) {
  G.clock += dt;
  const night = isNight();
  if (night !== G.wasNight) {
    G.wasNight = night;
    if (night) banner('🌙 Night falls', 'Creatures of the night are coming out. They hit harder but drop more gold.');
    else banner('☀️ Dawn breaks', 'The night creatures burn away in the sunlight');
  }
  if (nightAmount() < 0.3) {
    for (const e of G.enemies) {
      if (e.night && !e.dead) { e.dead = true; burst(e.x, e.y, '#555555', 12); }
    }
  }
}

// ---------- Input ----------

const input = { keys: new Set(), dragging: false, lastX: 0 };

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (!e.repeat) onKeyPress(k);
  input.keys.add(k);
  if (G.running && [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', e => input.keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { input.keys.clear(); input.dragging = false; });

const gameCanvas = document.getElementById('game');
gameCanvas.addEventListener('mousedown', e => { input.dragging = true; input.lastX = e.clientX; });
window.addEventListener('mouseup', () => { input.dragging = false; });
window.addEventListener('mousemove', e => {
  if (!input.dragging || !G.running || G.paused) return;
  rotateCamera((e.clientX - input.lastX) * 0.006);
  input.lastX = e.clientX;
});
gameCanvas.addEventListener('wheel', e => {
  if (!G.running) return;
  e.preventDefault();
  zoomCamera(e.deltaY > 0 ? 1.1 : 0.9);
}, { passive: false });
gameCanvas.addEventListener('contextmenu', e => e.preventDefault());

const held = (...keys) => keys.some(k => input.keys.has(k));

function onKeyPress(k) {
  if (!G.running) return;
  if (G.modal) {
    if (k === 'enter') $('modal-btn').click();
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
  else if (k === 'shift') dash();
  else if (k === 'c') cycleCamera();
}

function togglePause(force) {
  const pause = force === undefined ? !G.paused : force;
  G.paused = pause;
  if (pause) showScreen('pause-screen'); else hideScreen('pause-screen');
}

// ---------- Lifecycle ----------

function maxHp() {
  return PLAYER.baseHp + G.prog.maxHpLevel * PLAYER.hpPerLevel;
}

function makePlayer() {
  const home = ZONE_BY_ID[HOME_ZONE_ID];
  return {
    x: home.cx, y: home.cy + 130, r: PLAYER.radius,
    angle: -Math.PI / 2, hp: maxHp(),
    atkT: -1, atkCd: 0, hitSet: new Set(),
    dashT: 0, dashCd: 0, dashX: 0, dashY: 0,
    kbx: 0, kby: 0, invuln: 0, hazardT: 0,
  };
}

function startGame(prog) {
  G.prog = prog;
  G.player = makePlayer();
  G.enemies = []; G.projectiles = []; G.pickups = [];
  G.running = true; G.paused = false; G.modal = false; G.shopZone = null;
  G.currentZone = null; G.time = 0; G.clock = 0; G.wasNight = false;
  G.spawnT = 0; G.incomeT = 0; G.saveT = 0; G.thiefCd = 60;
  G.raid = null; G.raidT = RAIDS.firstDelay;
  R.cam.ready = false;
  R.cam.yaw = -Math.PI / 2;
  R.particles.length = 0;
  R.floaters.length = 0;
  showScreen('hud');
  if (prog.kills === 0) {
    setTimeout(() => toast('Move with WASD and attack with SPACE. Press C to change the camera.', '#ffe9a8'), 1200);
    setTimeout(() => toast('Kill enough enemies in a land to conquer it and unlock its shop.', '#ffe9a8'), 5000);
    setTimeout(() => toast('Watch out for bandits: they steal your gold and run!', '#ffe9a8'), 9000);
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
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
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

function sortWeapons() {
  G.prog.weapons.sort((a, b) => WEAPONS[a].tier - WEAPONS[b].tier || WEAPONS[a].price - WEAPONS[b].price);
}

function grantWeapon(id, announce = true) {
  if (G.prog.weapons.includes(id)) return false;
  G.prog.weapons.push(id);
  sortWeapons();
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
  floater(p.x, p.y, `+${ECONOMY.potionHeal}`, '#6bff8a');
  burst(p.x, p.y, '#6bff8a', 14);
}

function dash() {
  const p = G.player;
  if (p.dashCd > 0) return;
  p.dashX = Math.cos(p.angle);
  p.dashY = Math.sin(p.angle);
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

// Turn toward the best enemy in front of the hero, so keyboard aiming feels fair.
function autoAim(p, w) {
  const reach = spearGeometry(w, 1).tip + 30;
  let best = null, bestScore = Infinity;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > reach + e.r) continue;
    const diff = angleDiff(p.angle, Math.atan2(e.y - p.y, e.x - p.x));
    if (diff > PLAYER.autoAimAngle) continue;
    const score = d * (1 + diff);
    if (score < bestScore) { bestScore = score; best = e; }
  }
  if (best) p.angle = Math.atan2(best.y - p.y, best.x - p.x);
}

function updatePlayer(dt) {
  const p = G.player;
  const w = currentWeapon();
  const fwd = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const side = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  let mx = 0, my = 0;
  if (R.cam.mode === 'behind') {
    // Tank controls: A/D turn, W/S walk forward/back.
    if (p.atkT < 0) p.angle += side * PLAYER.turnSpeed * dt;
    const k = fwd < 0 ? 0.6 : 1;
    mx = Math.cos(p.angle) * fwd * k;
    my = Math.sin(p.angle) * fwd * k;
  } else {
    // Camera-relative movement; the hero turns to face where they walk.
    const f = cameraForward();
    mx = f.x * fwd - f.y * side;
    my = f.y * fwd + f.x * side;
    const len = Math.hypot(mx, my);
    if (len) {
      mx /= len; my /= len;
      if (p.atkT < 0) p.angle = lerpAngle(p.angle, Math.atan2(my, mx), 1 - Math.pow(0.00002, dt));
    }
  }
  if (held('z')) rotateCamera(-1.8 * dt);
  if (held('x')) rotateCamera(1.8 * dt);

  const zone = zoneAt(p.x, p.y);
  let speed = PLAYER.speed;
  p.hazardT -= dt;
  for (const h of zone.hazards) {
    if (dist(p.x, p.y, h.x, h.y) > h.r) continue;
    if (h.kind === 'water') speed *= 0.55;
    if (h.kind === 'lava' && p.hazardT <= 0) { p.hazardT = 0.5; hurtPlayer(8, h.x, h.y); }
  }

  p.dashCd -= dt;
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.dashX * PLAYER.dashSpeed * dt;
    p.y += p.dashY * PLAYER.dashSpeed * dt;
  } else {
    const slow = p.atkT >= 0 ? 0.55 : 1;
    p.x += mx * speed * slow * dt;
    p.y += my * speed * slow * dt;
  }
  p.x += p.kbx * dt; p.y += p.kby * dt;
  const damp = Math.pow(0.001, dt);
  p.kbx *= damp; p.kby *= damp;
  resolveCollision(p);
  p.x = clamp(p.x, p.r, WORLD.width - p.r);
  p.y = clamp(p.y, p.r, WORLD.height - p.r);

  p.atkCd -= dt;
  if (held(' ') && p.atkCd <= 0 && p.atkT < 0) {
    autoAim(p, w);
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
  const raided = G.raid && G.raid.zone === zone;
  if (G.prog.owned[zone.id] && !raided) p.hp = Math.min(maxHp(), p.hp + PLAYER.regenInOwnedLand * dt);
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
      damageEnemy(e, w, cos, sin);
    }
  }
}

function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player;
  if (p.invuln > 0 || p.dashT > 0 || G.modal) return false;
  p.hp -= dmg;
  p.invuln = PLAYER.invulnTime;
  const d = dist(fromX, fromY, p.x, p.y) || 1;
  p.kbx += ((p.x - fromX) / d) * 260;
  p.kby += ((p.y - fromY) / d) * 260;
  shakeCamera(8);
  floater(p.x, p.y, `-${dmg}`, '#ff5a4a');
  burst(p.x, p.y, '#d8352a', 8);
  if (p.hp <= 0) playerDied();
  return true;
}

function playerDied() {
  const prog = G.prog;
  const lost = Math.floor(prog.gold * ECONOMY.deathGoldLoss);
  prog.gold -= lost;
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

function makeEnemy(type, zone, x, y, extra = {}) {
  const t = Math.max(0, zone.tier - 1);
  const nightMul = type.night ? 1.2 : 1;
  const hp = Math.round(type.hp * (1 + 0.18 * t) * nightMul);
  return Object.assign({
    type, zone: zone.id, x, y, r: type.radius, hp, maxHp: hp,
    damage: Math.round(type.damage * (1 + 0.12 * t)),
    gold: type.gold * (1 + 0.1 * t) * (type.night ? ECONOMY.nightGoldBonus : 1),
    night: !!type.night,
    kbx: 0, kby: 0, atkCd: 0, atkAnim: 0, shootT: rand(0.8, 1.6), hurtT: 0,
    burnT: 0, dotDps: 0, dotColor: null, slowT: 0, stunT: 0, spawnT: 0.5,
    face: rand(0, TAU), seed: rand(0, 10), wx: x, wy: y, wanderT: 0, strafe: Math.random() < 0.5 ? 1 : -1,
    fleeT: 0, carryGold: 0, carryWeapon: null, label: type.special ? type.name : null, dead: false,
  }, extra);
}

function spawnPoint(z, minDist = 380, near = null) {
  const p = G.player;
  for (let tries = 0; tries < 20; tries++) {
    const x = near ? clamp(near.x + rand(-180, 180), z.x0 + 60, z.x0 + ZS - 60) : rand(z.x0 + 60, z.x0 + ZS - 60);
    const y = near ? clamp(near.y + rand(-180, 180), z.y0 + 60, z.y0 + ZS - 60) : rand(z.y0 + 60, z.y0 + ZS - 60);
    if (dist(x, y, p.x, p.y) < minDist || blockedAt(x, y, 24)) continue;
    return { x, y };
  }
  return null;
}

function spawnEnemy(typeId, z, extra, near) {
  const pt = spawnPoint(z, near ? 200 : 380, near);
  if (!pt) return null;
  const e = makeEnemy(ENEMY_TYPES[typeId], z, pt.x, pt.y, extra);
  G.enemies.push(e);
  return e;
}

function stealableWeapons() {
  return G.prog.weapons.filter(id => id !== 'wooden_spear');
}

function updateSpawning(dt) {
  G.thiefCd -= dt;
  G.spawnT -= dt;
  if (G.spawnT > 0) return;
  G.spawnT = 0.5;
  const p = G.player;
  const here = zoneAt(p.x, p.y);
  const night = isNight();
  for (const z of ZONES) {
    if (!z.enemies.length || distToZone(z, p.x, p.y) > 500) continue;

    // Master thieves hide with your stolen spears, even in lands you own.
    for (const entry of G.prog.thieves) {
      if (entry.zone === z.id && !G.enemies.some(e => e.thiefEntry === entry)) {
        const e = spawnEnemy('master_thief', z, { carryWeapon: entry.weapon, thiefEntry: entry, label: 'Master Thief', labelColor: '#c08aff' });
        if (e) e.spawnT = 0;
      }
    }

    const raided = G.raid && G.raid.zone === z;
    if (raided) { spawnRaiders(z); continue; }
    if (G.prog.owned[z.id]) continue;

    const alive = G.enemies.reduce((n, e) => n + (e.zone === z.id && !e.type.special ? 1 : 0), 0);
    const cap = z === here ? z.maxAlive : Math.ceil(z.maxAlive / 2);
    if (alive >= cap) continue;
    let typeId = pick(night && z.night.length ? z.night : z.enemies);
    const thiefAround = G.enemies.some(e => e.type.id === 'master_thief');
    if (z.tier >= 2 && G.thiefCd <= 0 && !thiefAround && G.prog.thieves.length < 2 && stealableWeapons().length && Math.random() < 0.06) {
      typeId = 'master_thief';
      G.thiefCd = 120;
    }
    spawnEnemy(typeId, z, typeId === 'master_thief' ? { labelColor: '#c08aff' } : {});
  }
  // Forget enemies that are far away so the world stays light.
  G.enemies = G.enemies.filter(e => distToZone(ZONE_BY_ID[e.zone], p.x, p.y) < 900);
}

function fleeFrom(e, p, dx, dy, d) {
  if (d < 480) return { mx: -dx / d, my: -dy / d };
  return wander(e);
}

function wander(e) {
  const z = ZONE_BY_ID[e.zone];
  if (e.wanderT <= 0 || dist(e.x, e.y, e.wx, e.wy) < 10) {
    e.wanderT = rand(2, 5);
    e.wx = clamp(e.x + rand(-200, 200), z.x0 + 40, z.x0 + ZS - 40);
    e.wy = clamp(e.y + rand(-200, 200), z.y0 + 40, z.y0 + ZS - 40);
  }
  const wd = dist(e.x, e.y, e.wx, e.wy) || 1;
  return { mx: ((e.wx - e.x) / wd) * 0.35, my: ((e.wy - e.y) / wd) * 0.35 };
}

function updateEnemy(e, dt) {
  const t = e.type;
  const p = G.player;
  const z = ZONE_BY_ID[e.zone];
  e.hurtT -= dt;
  e.atkCd -= dt;
  e.atkAnim -= dt;
  e.wanderT -= dt;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }

  if (e.burnT > 0) {
    e.burnT -= dt;
    e.hp -= e.dotDps * dt;
    if (e.hp <= 0) { killEnemy(e); return; }
  }
  let speed = t.speed;
  if (e.slowT > 0) { e.slowT -= dt; speed *= 0.5; }

  const dx = p.x - e.x, dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const playerHere = zoneAt(p.x, p.y) === z;
  let move = { mx: 0, my: 0 };

  if (e.stunT > 0) {
    e.stunT -= dt;
  } else if (e.carryWeapon) {
    move = playerHere ? fleeFrom(e, p, dx, dy, d) : wander(e);
  } else if (e.fleeT > 0) {
    e.fleeT -= dt;
    move = fleeFrom(e, p, dx, dy, d);
    speed *= 1.1;
    if (e.fleeT <= 0) {
      if (d > 260 || !playerHere) {
        e.dead = true;
        burst(e.x, e.y, '#444444', 10);
        toast(`The ${t.name.toLowerCase()} escaped with ${e.carryGold} gold!`, '#ff8a7a');
        return;
      }
      e.fleeT = 2;
    }
  } else if (playerHere && d < t.aggro) {
    if (t.ranged) {
      const Rg = t.ranged;
      if (d > Rg.range * 0.85) move = { mx: dx / d, my: dy / d };
      else if (d < Rg.range * 0.5) move = { mx: -dx / d, my: -dy / d };
      else move = { mx: (-dy / d) * e.strafe * 0.6, my: (dx / d) * e.strafe * 0.6 };
      e.shootT -= dt;
      if (e.shootT <= 0 && d < Rg.range) {
        e.shootT = Rg.cooldown * rand(0.8, 1.2);
        e.atkAnim = 0.25;
        const dmg = Math.round(Rg.damage * (e.damage / t.damage));
        G.projectiles.push({ x: e.x, y: e.y, vx: (dx / d) * Rg.speed, vy: (dy / d) * Rg.speed, damage: dmg, kind: Rg.kind, color: Rg.color, r: Rg.kind === 'arrow' ? 5 : 8, life: Rg.range / Rg.speed + 0.4 });
      }
    } else {
      move = { mx: dx / d, my: dy / d };
    }
  } else if (e.raid) {
    const sd = dist(e.x, e.y, z.cx, z.cy + 120) || 1;
    if (sd > 120) move = { mx: (z.cx - e.x) / sd, my: (z.cy + 120 - e.y) / sd };
  } else {
    move = wander(e);
  }

  if (move.mx || move.my) e.face = lerpAngle(e.face, Math.atan2(move.my, move.mx), 1 - Math.pow(0.001, dt));
  if (playerHere && d < t.aggro && !e.fleeT && !e.carryWeapon) e.face = Math.atan2(dy, dx);
  e.x += (move.mx * speed + e.kbx) * dt;
  e.y += (move.my * speed + e.kby) * dt;
  const damp = Math.pow(0.002, dt);
  e.kbx *= damp; e.kby *= damp;
  if (!t.fly) resolveCollision(e);
  e.x = clamp(e.x, z.x0 + e.r, z.x0 + ZS - e.r);
  e.y = clamp(e.y, z.y0 + e.r, z.y0 + ZS - e.r);

  const canHit = !e.fleeT && !e.carryWeapon && e.stunT <= 0;
  if (canHit && d < e.r + p.r + 4 && e.atkCd <= 0) {
    e.atkCd = 0.9;
    e.atkAnim = 0.25;
    if (hurtPlayer(e.damage, e.x, e.y)) {
      if (t.lifesteal) e.hp = Math.min(e.maxHp, e.hp + e.damage * t.lifesteal);
      if (t.steals === 'gold') stealGold(e);
      if (t.steals === 'weapon') stealWeapon(e);
    }
  }
}

function stealGold(e) {
  const prog = G.prog;
  const z = ZONE_BY_ID[e.zone];
  let amount = Math.round(e.type.stealAmount * (1 + 0.15 * z.tier));
  if (prog.purse) amount = Math.round(amount / 2);
  amount = Math.min(prog.gold, amount);
  if (amount <= 0) return;
  prog.gold -= amount;
  e.carryGold = amount;
  e.fleeT = 8;
  floater(G.player.x, G.player.y, `-${amount} gold`, '#ffd54a', 2.6);
  toast(`A ${e.type.name.toLowerCase()} stole ${amount} gold! Catch them before they escape!`, '#ff8a7a');
}

function stealWeapon(e) {
  const prog = G.prog;
  const list = stealableWeapons();
  if (!list.length) return;
  const id = pick(list);
  prog.weapons.splice(prog.weapons.indexOf(id), 1);
  if (prog.equipped === id) prog.equipped = prog.weapons[prog.weapons.length - 1];
  e.carryWeapon = id;
  const entry = { zone: e.zone, weapon: id };
  prog.thieves.push(entry);
  e.thiefEntry = entry;
  banner(`Your ${WEAPONS[id].name} was stolen!`, `Hunt down the Master Thief in ${ZONE_BY_ID[e.zone].name}. They are marked on your map.`);
  saveGame();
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

function damageEnemy(e, w, dirX, dirY) {
  const crit = Math.random() < 0.1;
  const night = isNight();
  const bonus = 1 + (w.dayBonus && !night ? w.dayBonus : 0) + (w.nightBonus && night ? w.nightBonus : 0);
  const dmg = Math.round(w.damage * bonus * (crit ? 2 : 1) * rand(0.9, 1.1));
  e.hp -= dmg;
  e.hurtT = 0.1;
  e.kbx += (dirX * w.knockback) / e.type.mass;
  e.kby += (dirY * w.knockback) / e.type.mass;
  if (w.burn || w.poison) { e.burnT = 3; e.dotDps = w.burn || w.poison; e.dotColor = w.burn ? '#ff8a2a' : '#7dff4a'; }
  if (w.slow) e.slowT = w.slow;
  if (w.stun) e.stunT = w.stun;
  if (w.lifesteal) G.player.hp = Math.min(maxHp(), G.player.hp + dmg * w.lifesteal);
  floater(e.x, e.y, crit ? `${dmg}!` : `${dmg}`, crit ? '#ffd54a' : '#ffffff', 1.8);
  burst(e.x, e.y, e.type.color, 6);
  shakeCamera(crit ? 6 : 3);
  if (e.hp <= 0) killEnemy(e);
}

function dropGold(x, y, gold) {
  const coins = Math.min(6, gold);
  for (let i = 0; i < coins; i++) {
    const value = Math.floor(gold / (coins - i));
    gold -= value;
    dropPickup('coin', x, y, value);
  }
}

function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  const prog = G.prog;
  const z = ZONE_BY_ID[e.zone];
  prog.kills++;
  if (!prog.owned[z.id]) prog.zoneKills[z.id] = (prog.zoneKills[z.id] || 0) + 1;
  burst(e.x, e.y, e.type.color, 18);

  dropGold(e.x, e.y, Math.max(1, Math.round(e.gold * rand(0.8, 1.25))));
  if (e.carryGold) {
    dropGold(e.x, e.y, e.carryGold);
    toast(`You caught the thief! ${e.carryGold} gold recovered.`, '#6bff8a');
  }
  if (e.carryWeapon) {
    dropPickup('weapon', e.x, e.y, 0, e.carryWeapon);
    prog.thieves = prog.thieves.filter(t => t !== e.thiefEntry);
    banner('Thief defeated!', `Pick up your ${WEAPONS[e.carryWeapon].name}`);
    saveGame();
  }
  if (Math.random() < ECONOMY.potionDropChance) dropPickup('potion', e.x, e.y);
  if (Math.random() < ECONOMY.weaponDropChance) {
    const choices = Object.values(WEAPONS).filter(w => w.tier > 0 && w.tier <= z.tier && !prog.weapons.includes(w.id) && !G.pickups.some(pk => pk.weapon === w.id));
    if (choices.length) dropPickup('weapon', e.x, e.y, 0, pick(choices).id);
  }
  if (e.warlord) raidDefended();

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
    .filter(w => !prog.weapons.includes(w.id) && !G.pickups.some(pk => pk.weapon === w.id) && !prog.thieves.some(t => t.weapon === w.id))
    .sort((a, b) => a.tier - b.tier || a.price - b.price);
  if (unowned.length) {
    dropPickup('weapon', p.x + Math.cos(p.angle) * 50, p.y + Math.sin(p.angle) * 50, 0, unowned[0].id, true);
    banner(`${next} kills!`, 'A weapon reward has dropped in front of you');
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
    if (e.zone === z.id && !e.dead && !e.carryWeapon) { e.dead = true; burst(e.x, e.y, '#ffffff', 10); }
  }
  banner(`${z.name} conquered!`, `+${bonus} gold · New shop unlocked: ${z.shop.name}`);
  toast(`${z.name} now earns you ${z.tier * ECONOMY.incomePerTier} gold every ${ECONOMY.incomeInterval}s. Defend it from raids!`, '#ffd54a');
  shakeCamera(12);
  saveGame();
  if (!prog.victory && ZONES.every(zz => prog.owned[zz.id])) {
    prog.victory = true;
    saveGame();
    setTimeout(() => showModal('All lands are yours!',
      `${prog.avatar.name}, you have conquered every land with ${prog.kills} kills. Keep playing to defend your kingdom and collect every spear.`,
      'Keep playing'), 1500);
  }
}

// ---------- Raids ----------

function updateRaids(dt) {
  if (G.raid) {
    G.raid.timeLeft -= dt;
    if (G.raid.timeLeft <= 0) raidLost();
    return;
  }
  G.raidT -= dt;
  if (G.raidT > 0) return;
  G.raidT = rand(RAIDS.minInterval, RAIDS.maxInterval);
  const lands = ZONES.filter(z => G.prog.owned[z.id] && z.id !== HOME_ZONE_ID);
  if (!lands.length) return;
  const z = pick(lands);
  G.raid = { zone: z, timeLeft: RAIDS.defendTime, name: pick(WARLORD_NAMES), warlord: null, warlordHp: null };
  banner(`⚔️ ${G.raid.name} is raiding ${z.name}!`, `Kill the warlord within ${RAIDS.defendTime}s or you lose the land and its shop`);
}

function spawnRaiders(z) {
  const raid = G.raid;
  const near = { x: z.cx, y: z.cy + 150 };
  if (!raid.warlord || !G.enemies.includes(raid.warlord)) {
    const tier = Math.max(2, z.tier);
    const e = spawnEnemy('warlord', { ...z, tier }, { raid: true, warlord: true, label: `👑 ${raid.name}`, labelColor: '#ff6a5a', zone: z.id }, near);
    if (e) {
      if (raid.warlordHp) e.hp = raid.warlordHp;
      raid.warlord = e;
    }
  } else {
    raid.warlordHp = raid.warlord.hp;
  }
  const soldiers = G.enemies.filter(e => e.raid && !e.warlord).length;
  if (soldiers < RAIDS.soldiers) spawnEnemy('raider', { ...z, tier: Math.max(2, z.tier) }, { raid: true, zone: z.id }, near);
}

function endRaidEnemies() {
  for (const e of G.enemies) if (e.raid && !e.dead) { e.dead = true; burst(e.x, e.y, '#888888', 10); }
}

function raidDefended() {
  const raid = G.raid;
  if (!raid) return;
  const z = raid.zone;
  const bonus = 60 * Math.max(2, z.tier);
  G.prog.gold += bonus;
  endRaidEnemies();
  G.raid = null;
  banner(`${z.name} defended!`, `${raid.name} is defeated. +${bonus} gold`);
  saveGame();
}

function raidLost() {
  const raid = G.raid;
  const z = raid.zone;
  G.prog.owned[z.id] = false;
  G.prog.zoneKills[z.id] = Math.floor(z.killsToConquer / 2);
  endRaidEnemies();
  G.raid = null;
  banner(`${z.name} has fallen!`, `${raid.name} took the land and its shop. Conquer it again!`);
  saveGame();
}

// ---------- Projectiles, pickups, income ----------

function updateProjectiles(dt) {
  const p = G.player;
  for (const pr of G.projectiles) {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    const z = zoneAt(pr.x, pr.y);
    if (G.prog.owned[z.id] && !(G.raid && G.raid.zone === z)) { pr.life = 0; continue; }
    if (dist(pr.x, pr.y, p.x, p.y) < p.r + pr.r) {
      pr.life = 0;
      hurtPlayer(pr.damage, pr.x - pr.vx * 0.1, pr.y - pr.vy * 0.1);
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0);
}

function dropPickup(kind, x, y, value = 0, weapon = null, still = false) {
  const a = rand(0, TAU), s = still ? 0 : rand(60, 160);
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
    if (d < p.r + 14) {
      pk.taken = true;
      if (pk.kind === 'coin') {
        prog.gold += pk.value;
        floater(p.x + rand(-10, 10), p.y, `+${pk.value}`, '#ffd54a', 2.4);
      } else if (pk.kind === 'potion') {
        if (prog.potions < ECONOMY.maxPotions) { prog.potions++; toast('Found a health potion!', '#6bff8a'); }
        else { prog.gold += 10; floater(p.x, p.y, '+10', '#ffd54a', 2.4); }
      } else if (pk.kind === 'weapon') {
        if (!grantWeapon(pk.weapon)) prog.gold += WEAPONS[pk.weapon].tier * 30;
      }
    }
    if (pk.kind === 'coin' && pk.t > 40) pk.taken = true;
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

// ---------- Zones ----------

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
    if (dist(p.x, p.y, zz.cx, zz.cy) < 125) {
      if (G.prog.owned[zz.id]) G.nearShop = zz; else G.nearLockedShop = zz;
    }
  }
}

// ---------- Main loop ----------

function update(dt) {
  G.time += dt;
  updateDayNight(dt);
  updatePlayer(dt);
  updateZoneTracking();
  updateRaids(dt);
  updateSpawning(dt);
  for (const e of G.enemies) if (!e.dead) updateEnemy(e, dt);
  separateEnemies();
  G.enemies = G.enemies.filter(e => !e.dead);
  updateProjectiles(dt);
  updatePickups(dt);
  updateIncome(dt);
  G.saveT += dt;
  if (G.saveT > 15) { G.saveT = 0; saveGame(); }
}

let lastFrame = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0);
  lastFrame = ts;
  if (G.running) {
    if (!G.paused) update(dt);
    render3d(G.paused ? 0 : dt);
    updateHud();
  }
  requestAnimationFrame(frame);
}
