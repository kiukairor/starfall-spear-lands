// Grab an opponent's weapon and use it against them. Press G next to an armed enemy:
// it always works when they are below half health, stunned, frozen in time or facing away.
// A grabbed weapon has limited uses, hits its former owner's kind 50% harder, and G throws it.

const GRAB_RANGE = 80;
const GRAB_TEMPLATES = {
  sword: { cls: 'blade', label: 'Sword', damage: 15, reach: 86, arc: 2.0, cooldown: 0.4, knockback: 220, blade: '#d8dce0' },
  axe: { cls: 'axe', label: 'Axe', damage: 24, reach: 90, arc: 2.6, cooldown: 0.62, knockback: 360, blade: '#c8ccd0', handle: '#6b4a2a' },
  dagger: { cls: 'daggers', label: 'Knife', damage: 9, reach: 70, arc: 1.7, cooldown: 0.22, knockback: 120, blade: '#e0e0e0' },
  spear: { cls: 'spear', label: 'Spear', damage: 18, reach: 86, width: 14, cooldown: 0.45, knockback: 230, shaft: '#6b4a2a', tip: '#d8d8d8' },
  hammer: { cls: 'hammer', label: 'Hammer', damage: 30, reach: 70, aoe: 85, cooldown: 0.85, knockback: 420, stun: 0.6, head: '#5a5a66', glow: '#ff3a6a' },
  pipe: { cls: 'axe', label: 'Pipe', damage: 14, reach: 80, arc: 2.2, cooldown: 0.5, knockback: 260, blade: '#8a8a8a', handle: '#6a6a6a' },
  club: { cls: 'axe', label: 'Club', damage: 13, reach: 78, arc: 2.2, cooldown: 0.5, knockback: 300, blade: '#6b4a2a', handle: '#6b4a2a' },
  gun: { cls: 'gun', kind: 'pistol', label: 'Blaster', cooldown: 0.35, range: 430, speed: 950, knockback: 60 },
  staff: { cls: 'gun', kind: 'launcher', label: 'Staff', cooldown: 0.6, range: 390, speed: 620, aoe: 55, knockback: 160 },
  bow: { cls: 'gun', kind: 'bow', label: 'Bow', cooldown: 0.65, range: 520, speed: 1000, pierce: 1, knockback: 100 },
};
let grabCounter = 0;

function enemyWeaponKind(e) {
  const m = e.type.model;
  if (m.kind !== 'humanoid' || !m.weapon || m.weapon === 'none') return null;
  return GRAB_TEMPLATES[m.weapon] ? m.weapon : null;
}

function grabbable(e) { return !e.dead && e.spawnT <= 0 && !e.disarmed && !e.type.boss && !e.carryWeapon && !!enemyWeaponKind(e); }

// Build a temporary weapon from what the enemy was holding, scaled to the sector's danger.
function makeGrabbedWeapon(e) {
  const kind = enemyWeaponKind(e);
  const tpl = GRAB_TEMPLATES[kind];
  const z = ZONE_BY_ID[e.zone];
  const mul = 1 + 0.3 * Math.max(0, z.tier - 1);
  const w = Object.assign({}, tpl);
  const Rg = e.type.ranged;
  if (tpl.cls === 'gun') {
    w.damage = Math.round(Math.max(8, (Rg ? Rg.damage : 8) * (kind === 'bow' ? 1.6 : kind === 'staff' ? 1.5 : 1.3)) * mul);
    w.color = (Rg && Rg.color) || e.type.model.staffGlow || '#ff3a6a';
    if (Rg && Rg.slow) w.slow = Rg.slow;
    if (Rg && Rg.poison) w.poison = Rg.poison;
  } else {
    w.damage = Math.round(tpl.damage * mul);
  }
  if (e.type.model.staffGlow && kind === 'staff') w.color = e.type.model.staffGlow;
  w.name = `${e.type.name}'s ${tpl.label}`;
  w.desc = `Taken from a ${e.type.name}. +50% damage against ${e.type.name}s.`;
  w.id = `grab_${kind}_${++grabCounter}`;
  w.tier = z.tier;
  w.price = 0;
  w.grabbedFrom = e.type.id;
  return { w, uses: tpl.cls === 'gun' ? 30 : 22 };
}

// Best enemy to grab from: close, in front, armed.
function grabTarget() {
  const p = G.player;
  let best = null, bs = Infinity;
  for (const e of G.enemies) {
    if (!grabbable(e)) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > GRAB_RANGE + e.r) continue;
    const diff = angleDiff(p.angle, Math.atan2(e.y - p.y, e.x - p.x));
    if (diff > 1.4 && d > 45) continue;
    const score = d * (1 + diff);
    if (score < bs) { bs = score; best = e; }
  }
  return best;
}

// Chance a grab works: certain on weak, stunned or frozen enemies, likely from behind.
function grabChance(e) {
  if (e.hp < e.maxHp * 0.5 || e.stunT > 0 || timeFrozen()) return 1;
  const p = G.player;
  const facingAway = angleDiff(e.face, Math.atan2(p.y - e.y, p.x - e.x)) > 2.0;
  return facingAway ? 0.8 : 0.3;
}

function grabAction() {
  if (G.kart) return;
  const p = G.player;
  if ((G.grabCd || 0) > G.time) return;
  const e = grabTarget();
  if (e) {
    G.grabCd = G.time + 0.6;
    if (Math.random() < grabChance(e)) {
      if (G.grabbed) dropGrabbed();
      G.grabbed = makeGrabbedWeapon(e);
      e.disarmed = true;
      e.damage = Math.round(e.damage * 0.6);
      e.stunT = Math.max(e.stunT, 0.9);
      const d = dist(p.x, p.y, e.x, e.y) || 1;
      e.kbx += ((e.x - p.x) / d) * 300; e.kby += ((e.y - p.y) / d) * 300;
      p.atkT = -1;
      floater(e.x, e.y, 'DISARMED!', '#ffb040', 2.4);
      burst(e.x, e.y, '#ffb040', 12, 1.2);
      toast(`✋ You grabbed the ${G.grabbed.w.name}! ${G.grabbed.uses} hits left. ${K('g')} throws it.`, '#ffb040');
      sfx('grab');
    } else {
      floater(e.x, e.y, 'Too strong!', '#ff8a7a', 2.4);
      toast('They pushed you off. Weaken them below half health first, or grab them from behind.', '#ff8a7a');
      hurtPlayer(Math.max(1, Math.round(e.damage * 0.5)), e.x, e.y);
      sfx('hit');
    }
    return;
  }
  if (G.grabbed) { throwGrabbed(); return; }
  toast(`Nothing to grab. Get close to an armed enemy and press ${K('g')}.`, '#aaaaaa');
}

// Throw the grabbed weapon: one big piercing hit.
function throwGrabbed() {
  const p = G.player, g = G.grabbed;
  const target = gunTarget(p, 500, aimAssistCone() * 2);
  if (target) p.angle = Math.atan2(target.y - p.y, target.x - p.x);
  const w = { damage: Math.max(30, g.w.damage * 3), knockback: 450, grabbedFrom: g.w.grabbedFrom, aoe: 0 };
  G.shots.push({ x: p.x, y: p.y, vx: Math.cos(p.angle) * 820, vy: Math.sin(p.angle) * 820, life: 0.65, w, pierce: 1, hit: new Set(), color: '#ffb040', kind: 'thrown', model: g.w });
  G.grabbed = null;
  sfx('swing');
}

// Put the grabbed weapon down (when you pick one of your own), so you can take it again.
function dropGrabbed() {
  const g = G.grabbed;
  if (!g) return;
  G.grabbed = null;
  if (g.uses > 0) {
    dropPickup('grab', G.player.x, G.player.y, 0, null, false);
    G.pickups[G.pickups.length - 1].grab = g;
  }
}

// Called after every attack with a grabbed weapon.
function useGrabbed() {
  const g = G.grabbed;
  if (!g) return;
  g.uses--;
  if (g.uses <= 0) g.broken = true;
}

function updateGrabbed() {
  const g = G.grabbed;
  if (g && g.broken && G.player.atkT < 0) {
    toast(`💥 The ${g.w.name} broke`, '#ffb040');
    burst(G.player.x, G.player.y, '#aaaaaa', 10, 1.2);
    G.grabbed = null;
  }
}

// Armed enemies sometimes drop their weapon when they die.
function maybeDropEnemyWeapon(e) {
  if (!grabbable(Object.assign({}, e, { dead: false, spawnT: 0 })) || Math.random() > 0.22) return;
  dropPickup('grab', e.x, e.y, 0, null, false);
  G.pickups[G.pickups.length - 1].grab = makeGrabbedWeapon(e);
}
