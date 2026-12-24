// Kart mode: drive a hover-kart from an outpost garage (or from a bonus box) to go much faster,
// ram enemies, drift for a mini-turbo and throw skip-stones (Space). E gets you out.

const KART = {
  maxSpeed: 560, boostSpeed: 840, accel: 950, brake: 1500, reverse: 230,
  turn: 2.5, driftTurn: 3.5, ramMin: 220, stoneSpeed: 720, maxStones: 5,
};
const GARAGE_OFFSET = { x: -285, y: -165 };

function garagePos() {
  const o = outpostOf(G.planet.id);
  return { x: o.cx + GARAGE_OFFSET.x, y: o.cy + GARAGE_OFFSET.y };
}

// duration: seconds (Infinity for a garage kart). Garage karts come with three grey skip-stones.
function startKart(duration = Infinity, fromGarage = false, quiet = false, kind = 'kart') { // kind: kart, skiff, sail, toy
  const p = G.player;
  if (G.grabbed) dropGrabbed();
  G.kart = { speed: 0, heading: p.angle, t: duration, stones: fromGarage ? ['plain', 'plain', 'plain'] : ['plain'], boostT: 0, drift: 0, garage: fromGarage, wheel: 0, kind, side: 0, air: false, hold: 0 };
  p.atkT = -1;
  burst(p.x, p.y, '#ff4adf', 16, 0.5);
  sfx('engine');
  if (quiet) return;
  toast(`🏎️ W/S to drive, A/D to steer, hold Shift to drift, SPACE throws skip-stones, ${K('e')} gets out`, '#ff8ae8');
}

function exitKart(reason) {
  if (G.kart && G.kart.skiff) { leaveSkiff(); return; }
  const p = G.player;
  if (reason === 'time') { burst(p.x, p.y, '#ff4adf', 16, 0.5); toast('🏎️ The kart ran out of power', '#ff8ae8'); } else if (G.kart && G.kart.t === Infinity) parkCar(); else burst(p.x, p.y, '#ff4adf', 16, 0.5);
  G.kart = null; delete G.prog.driving;
  p.dashCd = 0.3;
  sfx('ui');
}

function addStones(color, n) {
  if (!G.kart) return;
  for (let i = 0; i < n && G.kart.stones.length < KART.maxStones; i++) G.kart.stones.push(color);
}

function nearestCollider(x, y, r) {
  const cx = Math.floor(x / COLLIDE_CELL), cy = Math.floor(y / COLLIDE_CELL);
  let best = null, bd = Infinity;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) {
      const d = dist(x, y, c.x, c.y) - c.r;
      if (d < r && d < bd) { bd = d; best = c; }
    }
  }
  return best;
}

function updateKart(dt) {
  const k = G.kart, p = G.player;
  const throttle = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const steer = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);

  if (throttle > 0) k.speed += KART.accel * dt;
  else if (throttle < 0) k.speed -= (k.speed > 0 ? KART.brake : KART.accel * 0.6) * dt;
  else k.speed *= Math.pow(0.35, dt);
  const zone = zoneAt(p.x, p.y);
  let max = k.skiff ? (k.boostT > 0 ? SKIFF.boost : SKIFF.max) : k.boostT > 0 ? KART.boostSpeed : KART.maxSpeed;
  if (bonusActive('comet')) max *= 1.15;
  if (!k.skiff && waterDepthAt(p.x, p.y, zone) > 0) max *= 0.85; // it hovers over water, but drags a little
  k.boostT -= dt;
  if (k.boostT > 0) k.speed = Math.max(k.speed, KART.boostSpeed * 0.95);
  k.speed = clamp(k.speed, -KART.reverse, max);

  // Drift: hold Shift while turning fast. Release for a mini-turbo (longer drift = bigger boost).
  const drifting = held('shift') && steer !== 0 && k.speed > 260;
  if (drifting) {
    k.drift += dt;
    const col = k.drift > 1.4 ? '#ff8a2a' : k.drift > 0.7 ? '#5ff0ff' : '#ffffff';
    const bx = p.x - Math.cos(k.heading) * 30, by = p.y - Math.sin(k.heading) * 30;
    if (Math.random() < 0.8) burst(bx, by, col, 2, 0.15);
  } else if (k.drift > 0) {
    if (k.drift > 0.7) { k.boostT = k.drift > 1.4 ? 1.2 : 0.7; sfx('dash'); floater(p.x, p.y, k.drift > 1.4 ? 'SUPER TURBO!' : 'TURBO!', '#ff8a2a', 2.2); }
    k.drift = 0;
  }
  const grip = clamp(k.speed / 250, -1, 1);
  k.heading += steer * (drifting ? KART.driftTurn : KART.turn) * dt * grip;
  p.angle = k.heading;

  const ox = p.x, oy = p.y;
  p.x += Math.cos(k.heading) * k.speed * dt + p.kbx * dt;
  p.y += Math.sin(k.heading) * k.speed * dt + p.kby * dt;
  p.kbx *= Math.pow(0.001, dt); p.kby *= Math.pow(0.001, dt);
  const tx = p.x, ty = p.y;
  resolveCollision(p);
  k.touchT = (k.touchT || 0) - dt; const push = dist(tx, ty, p.x, p.y);
  if (push > 0.5) { carHits(k, p, (p.x - tx) / push, (p.y - ty) / push, dt); if (!G.kart) return; } // js/cars.js
  k.wheel += dist(ox, oy, p.x, p.y) / 14;
  if (k.boostT > 0 && Math.random() < 0.7) puff(p.x - Math.cos(k.heading) * 34, p.y - Math.sin(k.heading) * 34, '#ff8a2a', 0.35);

  // Ram enemies at speed.
  const sp = Math.abs(k.speed);
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    e.ramT = (e.ramT || 0) - dt;
    if (sp < KART.ramMin || e.ramT > 0) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > e.r + 26) continue;
    e.ramT = 0.5;
    const w = { damage: Math.round((10 + sp / 18) * gadgetPower()), knockback: 500 + sp };
    damageEnemy(e, w, Math.cos(k.heading), Math.sin(k.heading));
    k.speed *= e.type.boss ? 0.2 : 0.85;
    shakeCamera(7);
    sfx('crit', 0.8);
  }

  for (const h of zone.hazards) {
    if (h.kind === 'lava' && p.hazardT <= 0 && dist(p.x, p.y, h.x, h.y) < h.r) { p.hazardT = 0.5; hurtPlayer(8, h.x, h.y); }
  }
  p.hazardT -= dt;
  p.invuln -= dt;
  p.depth = 0;
  p.breath = BREATH;

  if (k.t !== Infinity) {
    k.t -= dt;
    if (k.t <= 0) exitKart('time');
  }
}

function throwStone() {
  const k = G.kart, p = G.player;
  if (k.skiff) { chime(); return; } // it has a horn, and the horn is polite
  if (!k.stones.length) { toast('No skip-stones left: drive through a ribbon crate', '#ff8ae8'); sfx('ui'); return; }
  const color = k.stones.shift();
  const speed = KART.stoneSpeed + Math.max(0, k.speed);
  G.stones.push({ x: p.x + Math.cos(k.heading) * 40, y: p.y + Math.sin(k.heading) * 40, vx: Math.cos(k.heading) * speed, vy: Math.sin(k.heading) * speed,
    color, life: 6, bounces: 3, spin: 0 });
  sfx('launch');
}

function updateStones(dt) {
  for (const s of G.stones) {
    s.life -= dt;
    s.spin += dt * 14;
    if (s.color === 'hunter') {
      // Home in on the closest enemy in range.
      let best = null, bd = 750;
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const d = dist(s.x, s.y, e.x, e.y);
        if (d < bd) { bd = d; best = e; }
      }
      if (best) {
        const sp = Math.hypot(s.vx, s.vy);
        const want = Math.atan2(best.y - s.y, best.x - s.x);
        const a = lerpAngle(Math.atan2(s.vy, s.vx), want, Math.min(1, dt * 5));
        s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp;
      }
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // Bounce off scenery and the edge of the map.
    const c = nearestCollider(s.x, s.y, 10);
    let bounced = false;
    if (c) {
      const d = dist(s.x, s.y, c.x, c.y) || 1;
      const nx = (s.x - c.x) / d, ny = (s.y - c.y) / d;
      const dot = s.vx * nx + s.vy * ny;
      if (dot < 0) { s.vx -= 2 * dot * nx; s.vy -= 2 * dot * ny; bounced = true; }
      s.x = c.x + nx * (c.r + 11); s.y = c.y + ny * (c.r + 11);
    }
    if (s.x < 10 || s.x > WORLD.width - 10) { s.vx = -s.vx; s.x = clamp(s.x, 10, WORLD.width - 10); bounced = true; }
    if (s.y < 10 || s.y > WORLD.height - 10) { s.vy = -s.vy; s.y = clamp(s.y, 10, WORLD.height - 10); bounced = true; }
    if (bounced) { s.bounces--; burst(s.x, s.y, '#ffffff', 4, 0.3); sfx('hit', 0.4); if (s.bounces < 0) s.life = 0; }
    if (Math.random() < 0.3) puff(s.x, s.y, s.color === 'hunter' ? '#ffb86a' : '#b8c4cc', 0.2);
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0 || dist(s.x, s.y, e.x, e.y) > e.r + 14) continue;
      const sp = Math.hypot(s.vx, s.vy) || 1;
      damageEnemy(e, { damage: Math.round(45 * gadgetPower()), knockback: 650 }, s.vx / sp, s.vy / sp);
      burst(s.x, s.y, s.color === 'hunter' ? '#ffa03a' : '#dfe8f0', 18, 0.4);
      R.rings.push({ x: s.x, y: s.y, r: 0, max: 60, life: 0.3, color: '#ffffff' });
      shakeCamera(6);
      sfx('boom', 0.6);
      s.life = 0;
      break;
    }
  }
  G.stones = G.stones.filter(s => s.life > 0);
}
