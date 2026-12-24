// Ribbon crates: one or more in every sector. Touch one and see what is inside: a bonus for a while
// (Time Freeze, Overdrive, Comet, ...). While driving a kart they hold skip-stones and boosts instead.

const BONUSES = {
  freeze: { name: 'Time Freeze', icon: '⏱️', color: '#8fd8ff', duration: 6, desc: 'Enemies and their shots stop. You keep moving and fighting.' },
  overdrive: { name: 'Overdrive', icon: '🔥', color: '#ff6a3a', duration: 8, desc: 'Double damage' },
  comet: { name: 'Comet', icon: '☄️', color: '#9fdcff', duration: 7, desc: 'Invincible and faster. Enemies you touch get hurt.' },
  magnet: { name: 'Credit Magnet', icon: '🧲', color: '#ffd54a', duration: 15, desc: 'Pulls in credits from far away, and they are worth double' },
  repair: { name: 'Full Repair', icon: '✚', color: '#6bff8a', desc: 'Heals you completely' },
  kart: { name: 'Hover-Kart', icon: '🏎️', color: '#ff4adf', duration: 35, desc: 'Drive a hover-kart for 35 seconds' },
  stone: { name: 'Skip-stone', icon: '🪨', color: '#c8d4dc', kart: true, desc: 'Skips straight ahead and bounces off walls' },
  warm_stone: { name: 'Warm Stone', icon: '♨️', color: '#ffa03a', kart: true, desc: 'Finds the nearest enemy by itself' },
  triple: { name: 'Pocketful of Stones', icon: '🪨🪨🪨', color: '#c8d4dc', kart: true, desc: 'Three skip-stones' },
  boost: { name: 'Tailwind', icon: '💨', color: '#ff8a3a', kart: true, desc: 'A burst of speed' },
};
// Weighted pools: one on foot, one in the kart.
const FOOT_POOL = { freeze: 3, overdrive: 3, comet: 2, magnet: 3, repair: 2, kart: 2 };
const KART_POOL = { stone: 4, warm_stone: 3, triple: 2, boost: 3, comet: 1, freeze: 1 };
const BOXES_PER_SECTOR = 1;
const BOX_RESPAWN = 25;

function weightedPick(pool) {
  const total = Object.values(pool).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const id in pool) { r -= pool[id]; if (r <= 0) return id; }
  return Object.keys(pool)[0];
}

// Called by loadPlanet: scatter boxes in every sector (not in water, not inside scenery).
function spawnBoxes() {
  G.boxes = [];
  for (const z of G.zones) {
    if (z.outpost || typeof kilnChapter === 'function' && G.prog && (kilnChapter() || stepIs('to_pyra')) && G.planet.id === 'pyra' || z.id === 'void_gate' && G.prog && G.prog.story && G.prog.story.step >= STEP.keys) continue; // no presents at the Gate once it matters, and none beside a wreck
    for (let n = 0, made = 0; n < 200 && made < BOXES_PER_SECTOR; n++) {
      const x = rand(z.x0 + 90, z.x0 + ZS - 90), y = rand(z.y0 + 90, z.y0 + ZS - 90);
      if (!walkable(x, y, 60) || blockedAt(x, y, 40) || waterDepthAt(x, y, z) > 0 || dist(x, y, z.cx, z.cy) < 150) continue;
      if (z.hazards.some(h => dist(x, y, h.x, h.y) < h.r + 30)) continue;
      if (G.planet.id === 'pyra' && Math.abs(x / PX - MATCH.x) < MATCH.L + 1.5 && Math.abs(y / PX - MATCH.z) < MATCH.W + 1.5) continue; // not in the middle of the football pitch
      G.boxes.push({ x, y, zone: z.id, active: true, respawnT: 0, seed: Math.random() * 10 });
      made++;
    }
  }
}

function dropBox(x, y, zone) {
  G.boxes.push({ x, y, zone, active: true, respawnT: 0, seed: Math.random() * 10, once: true });
}

function updateBoxes(dt) {
  const p = G.player;
  for (const b of G.boxes) {
    if (!b.active) {
      b.respawnT -= dt;
      if (b.respawnT <= 0 && !b.once) { b.active = true; puff(b.x, b.y, '#ffffff', 1.0); }
      continue;
    }
    if (G.roulette || dist(p.x, p.y, b.x, b.y) > (G.kart ? 46 : 36)) continue;
    b.active = false;
    b.respawnT = BOX_RESPAWN;
    burst(b.x, b.y, '#ff4adf', 10, 1.0);
    burst(b.x, b.y, '#5ff0ff', 10, 1.0);
    burst(b.x, b.y, '#ffd23a', 10, 1.0);
    sfx('box');
    startRoulette(G.kart ? KART_POOL : FOOT_POOL);
  }
  if (G.boxes.some(b => !b.active && b.once)) { const calm = G.boxes.calm; G.boxes = G.boxes.filter(b => b.active || !b.once); G.boxes.calm = calm; }
}

// The roulette spins for a moment like in a kart racer, then lands on a bonus.
function startRoulette(pool) {
  G.roulette = { t: 0, length: 1.0, result: weightedPick(pool), pool: Object.keys(pool), tick: 0 };
}

function updateRoulette(dt) {
  const r = G.roulette;
  if (!r) return;
  r.t += dt;
  r.tick -= dt;
  if (r.tick <= 0 && r.t < r.length) { r.tick = 0.07 + r.t * 0.08; sfx('tick', 0.5); }
  if (r.t >= r.length && !r.done) {
    r.done = true;
    grantBonus(r.result);
  }
  if (r.t >= r.length + 1.2) G.roulette = null;
}

function grantBonus(id) {
  const b = BONUSES[id];
  const p = G.player;
  sfx('bonus');
  banner(`${b.icon} ${b.name}`, b.desc);
  switch (id) {
    case 'repair':
      p.hp = maxHp();
      burst(p.x, p.y, '#6bff8a', 20, 1.2);
      break;
    case 'kart':
      startKart(b.duration);
      break;
    case 'stone': case 'warm_stone':
      addStones(id === 'warm_stone' ? 'hunter' : 'plain', 1);
      break;
    case 'triple':
      addStones('plain', 3);
      break;
    case 'boost':
      if (G.kart) { G.kart.boostT = 1.6; sfx('dash'); }
      break;
    case 'freeze':
      G.bonus.freeze = b.duration;
      sfx('freeze');
      break;
    default:
      G.bonus[id] = b.duration;
  }
}

function bonusActive(id) { return (G.bonus[id] || 0) > 0; }
const timeFrozen = () => bonusActive('freeze') && !G.cine; // scenes are never grey

function updateBonusTimers(dt) {
  for (const id in G.bonus) {
    if (G.bonus[id] <= 0) continue;
    G.bonus[id] -= dt;
    if (G.bonus[id] <= 0) {
      if (id === 'freeze') { sfx('unfreeze'); toast('⏱️ Time flows again', '#8fd8ff'); }
      else toast(`${BONUSES[id].icon} ${BONUSES[id].name} wore off`, '#aaaaaa');
    }
  }
  const p = G.player;
  // Comet: enemies you touch are hurt and thrown back.
  if (bonusActive('comet')) {
    const w = { damage: Math.round(28 * gadgetPower()), knockback: 650 };
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      e.cometT = (e.cometT || 0) - dt;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < e.r + p.r + 8 && e.cometT <= 0) {
        e.cometT = 0.35;
        damageEnemy(e, w, (e.x - p.x) / (d || 1), (e.y - p.y) / (d || 1));
      }
    }
    if (Math.random() < 0.5) puff(p.x, p.y, Math.random() < 0.3 ? '#ffffff' : '#8fd4ff', rand(0.3, 2));
  }
  if (bonusActive('overdrive') && Math.random() < 0.3) puff(p.x, p.y, '#ff6a3a', rand(0.5, 2));
}

// Rows for the HUD status box.
function bonusRows() {
  const rows = [];
  for (const id in G.bonus) {
    if (G.bonus[id] > 0) rows.push([BONUSES[id].color, `${BONUSES[id].icon} ${BONUSES[id].name} · ${Math.ceil(G.bonus[id])}s`]);
  }
  if (G.kart) {
    const k = G.kart;
    if (k.skiff) rows.push(['#7cc8ff', `The Captain's skiff · ${K(' ')} horn · ${K('shift')} hurry · ${K('e')} to get out`]); else if (k.kind === 'sail') rows.push(['#ffb45a', `Sail buggy · ${k.stones.length ? '🏺'.repeat(k.stones.length) : 'no pots, stay near the wagons'} · ${K('e')} under a wooden arm`]); else rows.push(['#ff4adf', `🏎️ Kart${k.t < 900 ? ` · ${Math.ceil(k.t)}s` : ''} · ${k.stones.map(s => (s === 'hunter' ? '♨️' : '🪨')).join('') || 'no skip-stones'} · ${K('e')} to get out`]);
  }
  return rows;
}
