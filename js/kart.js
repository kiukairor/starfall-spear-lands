// Driving on the worlds: the kart from the shed, the toy kart, and on Kesh the sail buggy beside the convoy.
// The handling itself is one core for all of them (js/drive.js). W and S drive, A and D steer, Shift slides, Space (or a click)
// throws, F is the horn, E gets you out.

const KART = { maxSpeed: 560, boostSpeed: 840, ramMin: 220, stoneSpeed: 720, maxStones: 5, stoneBack: 6 }; // pixels a second; 40 pixels are a metre
const GARAGE_OFFSET = { x: -285, y: -165 };
const SAIL = { along: 9, across: 8, slide: 12, boost: 14, near: 8, potBack: 5 }; // m/s against the convoy, metres, seconds

function garagePos() {
  const o = outpostOf(G.planet.id);
  return { x: o.cx + GARAGE_OFFSET.x, y: o.cy + GARAGE_OFFSET.y };
}

// duration: seconds (Infinity for a kart that is yours). kind: kart, sail, toy (the table VEHICLES in js/drive.js).
function startKart(duration = Infinity, fromGarage = false, quiet = false, kind = 'kart') {
  const p = G.player, V = VEHICLES[kind] || VEHICLES.kart;
  if (G.grabbed) dropGrabbed();
  G.kart = { ...newRide(p.angle), kind, t: duration, stones: Array(V.stones).fill('plain'), stoneT: 0, garage: fromGarage, wheel: 0, side: 0, hold: 0, along: 0, across: 0, gh: hillAt(p.x / PX, p.y / PX), vg: 0, peak: 0, stuck: 0, scrapeT: 0, inT: 0 };
  p.atkT = -1; void quiet;
  startSound(kind);
  if (fromGarage || kind !== 'kart') burst(p.x, p.y, '#ffd9a0', 10, 0.5);
}
function startSound(kind) { // turning the key, once
  if (!canPlay()) return; if (kind === 'kart') { hiss(0.28, 0.1, 'bandpass', 300, 900, 0, 0, 1.2); voice('sawtooth', 46, 92, 0.32, 0.07, 0.04, 0, 0.05); } else if (kind === 'sail') { hiss(0.34, 0.34, 'lowpass', 900, 260, 0, 0, 0.6); } else if (kind === 'toy') for (let i = 0; i < 6; i++) hiss(0.025, 0.2, 'bandpass', 2200 + i * 160, 2400 + i * 160, i * 0.055, 0, 2);
}

function exitKart(reason) {
  if (typeof roadRide === 'function' && roadRide()) { if (reason) getOut(true); else leaveRide(); return; } // Earth: js/wheels.js
  if (G.kart && G.kart.kind === 'sail' && reason === undefined && typeof sailExitOk === 'function' && !sailExitOk()) return; // only at the ramp and under a wooden arm
  const p = G.player, sail = G.kart && G.kart.kind === 'sail'; humStopAll('drive-');
  if (sail) burst(p.x, p.y, '#e8c890', 10, 0.5); else if (reason === 'time') { burst(p.x, p.y, '#ff4adf', 16, 0.5); toast('🏎️ The kart ran out of power', '#ff8ae8'); } else if (G.kart && G.kart.t === Infinity) parkCar(); else burst(p.x, p.y, '#ff4adf', 16, 0.5);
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

// What the hands do. A click counts as Space; that is all the mouse is for at the wheel.
const driveKeys = () => ({ throttle: (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0), steer: (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0), drift: held('shift') });
const DRIVE_IN = { throttle: 0, steer: 0, drift: false };
function driveInput() { const q = driveKeys(); DRIVE_IN.throttle = q.throttle; DRIVE_IN.steer = q.steer; DRIVE_IN.drift = q.drift; return DRIVE_IN; }

// What just happened to the vehicle, made visible and audible: the same for all of them.
function rideNews(k, did, kind) {
  const p = G.player;
  for (const e of did) {
    if (e === 'hop') hopSound(kind);
    else if (e === 'turbo1' || e === 'turbo2') { boostSound(kind, e === 'turbo2'); shakeCamera(e === 'turbo2' ? 7 : 5); k.kick = 1; const c = Math.cos(k.heading), s = Math.sin(k.heading); for (let i = 0; i < (e === 'turbo2' ? 9 : 6); i++) rideDust(p.x / PX - c * 0.9, 0.35, p.y / PX - s * 0.9, -c * rand(2, 6) + rand(-2, 2), rand(0.4, 1.6), -s * rand(2, 6) + rand(-2, 2), 0.5, rand(0.5, 0.9), groundTint(), 0.5); }
    else if (e === 'land') { landSound(kind, k.landK); shakeCamera(4 + 3 * k.landK); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rideDust(p.x / PX + Math.cos(a) * 0.5, 0.15, p.y / PX + Math.sin(a) * 0.5, Math.cos(a) * 3.4 * k.landK, 0.5, Math.sin(a) * 3.4 * k.landK, 0.45, rand(0.4, 0.75), groundTint(), 0.42); } }
  }
}
// The colour of the dust and the noise of the wheels come from the ground of the sector.
const groundTint = () => (THEMES[(G.currentZone || G.zones[0]).theme] || {}).ground2 || '#a09070';
const THEME_GROUND = { desert: 'sand', temple: 'sand', snow: 'sand', ice: 'ice', lab: 'stone', outpost: 'stone', scrap: 'stone', den: 'stone', citadel: 'stone', volcano: 'stone', voidgate: 'stone', dragon: 'stone' };
const groundKind = p => (waterDepthAt(p.x, p.y) > 0 ? 'water' : onIce(p.x, p.y) ? 'ice' : THEME_GROUND[(G.currentZone || G.zones[0]).theme] || 'grass');

function updateKart(dt) {
  const k = G.kart, p = G.player, V = VEHICLES[k.kind] || VEHICLES.kart, inp = driveInput(); k.inT += dt; if (V.road) { updateRoad(dt, k, inp); return; } // js/wheels.js
  if (k.kind === 'sail') { updateSail(dt, inp); return; }
  const zone = zoneAt(p.x, p.y), wet = waterDepthAt(p.x, p.y, zone) > 0;
  const did = driveStep(k, inp, dt, V, { top: (wet ? 0.85 : 1) * (1 - 0.65 * clamp(k.hold || 0, 0, 1)), grip: onIce(p.x, p.y) ? 0.4 : 1 });
  p.angle = k.heading;

  const ox = p.x, oy = p.y;
  p.x += Math.cos(k.course) * k.speed * dt + p.kbx * dt;
  p.y += Math.sin(k.course) * k.speed * dt + p.kby * dt;
  p.kbx *= Math.pow(0.001, dt); p.kby *= Math.pow(0.001, dt);
  const tx = p.x, ty = p.y;
  resolveCollision(p);
  k.touchT = (k.touchT || 0) - dt; k.scrapeT -= dt; const push = dist(tx, ty, p.x, p.y);
  if (push > 0.5) { carHits(k, p, (p.x - tx) / push, (p.y - ty) / push, dt, inp); if (!G.kart) return; } // js/cars.js
  else k.stuck = Math.max(0, k.stuck - dt * 2);
  k.wheel += dist(ox, oy, p.x, p.y) / 14 * (k.speed < 0 ? -1 : 1);

  // The land under the wheels: over a crest, fast enough, and all four of them leave the ground.
  const h = hillAt(p.x / PX, p.y / PX), vg = (h - k.gh) / dt, moved = dist(ox, oy, p.x, p.y) < 60; if (k.air > 0 && moved) k.air = Math.max(0.001, k.air - (h - k.gh)); k.gh = h;
  if (moved && !(k.air > 0)) { k.vg += (vg - k.vg) * Math.min(1, dt * 12); k.peak = Math.max(k.vg, k.peak - dt * 2.2); if (k.peak > 1.1 && k.vg < k.peak * 0.45 && k.speed > V.top * PX * 0.72) { k.vy = Math.min(5.2, 2.2 + k.peak * 0.9); k.air = 0.001; k.peak = 0; } } else k.peak = 0;
  rideNews(k, did, k.kind);
  if (k.stones.length < V.stones && (k.stoneT += dt) > KART.stoneBack) { k.stoneT = 0; k.stones.push('plain'); sfx('tick', 0.5); }

  // Ram enemies at speed. Sideways in a slide hits hardest.
  const sp = Math.abs(k.speed);
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    e.ramT = (e.ramT || 0) - dt;
    if (sp < KART.ramMin || e.ramT > 0 || k.air > 1.2) continue;
    const d = dist(p.x, p.y, e.x, e.y), slide = k.slide ? 1.5 : 1;
    if (d > e.r + (k.slide ? 34 : 26)) continue;
    e.ramT = 0.5;
    const w = { damage: Math.round((10 + sp / 18) * gadgetPower() * slide), knockback: (500 + sp) * slide };
    damageEnemy(e, w, Math.cos(k.course), Math.sin(k.course));
    k.speed *= e.type.boss ? 0.2 : k.slide ? 0.95 : 0.88;
    shakeCamera(6);
    if (canPlay()) { voice('sine', 130, 52, 0.18, 0.4, 0, 0, 0.003); hiss(0.12, 0.2, 'bandpass', 700, 300, 0, 0, 0.8); }
  }

  for (const h of zone.hazards) {
    if (h.kind === 'lava' && p.hazardT <= 0 && !(k.air > 0.3) && dist(p.x, p.y, h.x, h.y) < h.r) { p.hazardT = 0.5; hurtPlayer(8, h.x, h.y); }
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

// ---------- The sail buggy: driven against the convoy ----------

// On Kesh the convoy stands still in the map and the desert runs underneath it (G.roll.v, js/convoy.js). So the buggy moves along
// the road and across it: x grows towards the sun. Left alone it keeps pace by itself.
function updateSail(dt, inp) {
  const k = G.kart, p = G.player, hold = clamp(k.hold || 0, 0, 1), slack = 1 - 0.7 * hold, back = inp.steer === 0 || k.st !== 0 && Math.sign(inp.steer) !== Math.sign(k.st), R0 = G.roll ? G.roll.v : 0; let did = '';
  k.st += clamp(inp.steer - k.st, -dt * (back ? 12 : 7), dt * (back ? 12 : 7)); k.boostT = Math.max(0, k.boostT - dt); k.boostK = Math.max(0, k.boostK - dt * 2); k.hopT = Math.max(0, k.hopT - dt); k.landT = Math.max(0, k.landT - dt);
  const fly = k.air > 0, turnOver = k.slide && inp.steer && Math.sign(inp.steer) !== k.slide;
  if (k.slide && (!inp.drift || !inp.steer || turnOver)) { if (k.drift > DRIVE.blue) { k.boostT = k.drift > DRIVE.orange ? 1.2 : 0.7; k.boostK = 1; did = k.drift > DRIVE.orange ? 'turbo2' : 'turbo1'; } k.slide = 0; k.drift = 0; }
  if (!k.slide && inp.drift && inp.steer && !fly) { k.slide = Math.sign(inp.steer); k.drift = 0.0001; k.hopT = DRIVE.hop; did = did || 'hop'; } if (k.slide && !fly) k.drift += dt;
  const along = (k.boostT > 0 ? SAIL.boost : inp.throttle * SAIL.along) * slack - 5 * hold, across = (k.slide ? k.slide * SAIL.slide : k.st * SAIL.across) * slack, ease = fly ? 0.6 : 1;
  k.along += (along - k.along) * (1 - Math.exp(-dt * ease * (k.boostT > 0 ? 9 : inp.throttle ? 2.4 : 1.5))); k.across += (across - k.across) * (1 - Math.exp(-dt * ease * (k.slide ? 6 : inp.steer ? 4.2 : 5)));
  k.speed = k.along * PX; k.side = k.across * PX;
  // The nose: into the bend, further than the way it goes, and never backwards.
  const nose = k.slide ? k.slide * 0.8 : k.st * 0.5 + k.across / SAIL.across * 0.12; k.heading += (nose - k.heading) * Math.min(1, dt * (k.slide ? 9 : 7)); k.course = Math.atan2(k.across, Math.max(4, R0 + k.along)); p.angle = k.heading;
  p.x += (k.speed + p.kbx) * dt; p.y += (k.side + p.kby) * dt; p.kbx *= Math.pow(0.004, dt); p.kby *= Math.pow(0.004, dt);
  const tx = p.x, ty = p.y; resolveCollision(p); besideDecks(p); k.scrapeT -= dt; k.touchT = (k.touchT || 0) - dt; const push = dist(tx, ty, p.x, p.y);
  if (push > 0.5) { const ny = (p.y - ty) / push; if (Math.abs(ny) > 0.5 && k.across * ny < 0) k.across *= Math.pow(0.02, dt); if (!(k.touchT > 0) && Math.abs(k.across) > 4) { k.across *= -0.3; softBump(k); } k.touchT = 0.22; k.scrapeT = 0.12; }
  if (k.air > 0 || k.vy > 0) { k.airT += dt; k.vy -= DRIVE.g * dt; k.air += k.vy * dt; if (k.air <= 0 && k.vy <= 0) { k.landK = clamp(-k.vy / 7, 0.2, 1.3); k.air = 0; k.vy = 0; k.landT = 0.25; if (k.airT > 0.12) rideNews(k, ['land'], 'sail'); k.airT = 0; } else k.air = Math.max(0.001, k.air); }
  k.wheel += (R0 + k.along) * dt / 0.42; if (did) rideNews(k, [did], 'sail'); if (k.stones.length < VEHICLES.sail.stones && (k.stoneT += dt) > SAIL.potBack) { if (typeof potsNear !== 'function' || potsNear(p)) { k.stoneT = 0; k.stones.push('pot'); sfx('tick', 0.5); } }
  p.hazardT -= dt; p.invuln -= dt; p.depth = 0; p.breath = BREATH;
}
// A wagon's deck is lifted by the shaders, a little wider than it is: wheels stay outside that, or they climb it.
function besideDecks(p, m = 1.15) {
  if (typeof CV === 'undefined' || !onRoad()) return; const rect = [[CV.x0 - 1.4, CV.z0 - 1.7, CV.x1 + 2.6, CV.z1 + 1.7]]; if (SMOKE.on) { const q = smokeRect(); rect.push([q[0] - 0.8, q[1] - 0.9, q[2] + 0.8, q[3] + 0.9]); }
  const x = p.x / PX, z = p.y / PX; for (const [a, b, c, d] of rect) { if (x < a - m || x > c + m || z < b - m || z > d + m) continue; const s = [x - (a - m), c + m - x, z - (b - m), d + m - z], i = s.indexOf(Math.min(...s)); if (i === 0) p.x = (a - m) * PX; else if (i === 1) p.x = (c + m) * PX; else if (i === 2) p.y = (b - m) * PX; else p.y = (d + m) * PX; }
}
// One soft low knock, at most every two seconds. Nothing else ever makes a noise when two things touch.
function softBump(k, f = 1) { shakeCamera(4 * f); if (CARS.thupT > 0) return; CARS.thupT = 2.2; if (canPlay()) { voice('sine', 92, 46, 0.2, 0.42 * f, 0, 0, 0.004); hiss(0.1, 0.12 * f, 'lowpass', 420, 120, 0, 0, 0.7); } }

function throwStone() {
  const k = G.kart, p = G.player; if (VEHICLES[k.kind].road) return; // Space is the handbrake there
  if (k.kind === 'sail') { if (typeof throwPot === 'function') throwPot(); return; } // js/convoy.js knows whom to throw at
  if (!k.stones.length) { sfx('ui'); return; } // one comes back every few seconds
  const color = k.stones.shift();
  const speed = KART.stoneSpeed + Math.max(0, k.speed);
  G.stones.push({ x: p.x + Math.cos(k.course) * 40, y: p.y + Math.sin(k.course) * 40, vx: Math.cos(k.course) * speed, vy: Math.sin(k.course) * speed,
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
    if (bounced) { s.bounces--; burst(s.x, s.y, '#ffffff', 4, 0.3); sfx('hitStone', 0.25); if (s.bounces < 0) s.life = 0; }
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

// ---------- Drawn every frame ----------

// One place for the look of every vehicle (js/rides.js holds the models). A model gives userData: wheels [pivot], front [pivot],
// steer (the wheel in the driver's hands), seat { y, z } (where the driver sits), and move(k, dt) for what flutters or turns.
function rideModel(kind) { return kind === 'sail' ? makeSailBuggy() : kind === 'toy' ? meltToy(makeToyKart(carPaint(true))) : makeCar(true); }

// What all of them share: sound, dust, sparks and the streaks of air. k: the ride, dt: real seconds.
function rideLook(k, dt) {
  const p = G.player, V = VEHICLES[k.kind] || VEHICLES.kart, sail = k.kind === 'sail', road = sail ? G.roll.v + k.along : Math.abs(k.speed) / PX, u = sail ? road / 25 : road / V.top, x = p.x / PX, z = p.y / PX, c = Math.cos(k.heading), s = Math.sin(k.heading);
  if (!(dt > 0)) return; const ground = sail ? 'sand' : groundKind(p), flying = k.air > 0, thin = ground === 'water' || ground === 'ice' ? 0.62 : 1, tint = ground === 'water' ? '#e8f4fa' : ground === 'ice' ? '#f4faff' : sail ? '#d9a566' : groundTint();
  driveSound({ kind: k.kind, u: sail ? 0.25 + road / 30 : u, throttle: DRIVE_IN.throttle, slide: k.slide ? k.drift : 0, boost: k.boostT > 0 ? 1 : 0, air: flying, scrape: k.scrapeT > 0, ground, bend: Math.abs(k.st) * Math.min(1, u) }, dt);
  // Dust behind the wheels, longer with speed, and a wall of it in a slide.
  const back = sail ? -G.roll.v : 0; k.dustT = (k.dustT || 0) + (flying ? 0 : dt * (k.slide ? 46 : 26 * clamp(u - 0.18, 0, 1.2)));
  while (k.dustT > 1) {
    k.dustT--; const e = Math.random() < 0.5 ? -1 : 1, bx = x - c * 0.75 - s * 0.55 * e, bz = z - s * 0.75 + c * 0.55 * e, out = k.slide ? -k.slide : 0, v = Math.min(9, road) * 0.16;
    if (k.slide) rideDust(bx, 0.16, bz, -c * v - s * out * rand(2, 5) + back, rand(0.5, 1.5), -s * v + c * out * rand(2, 5), rand(0.45, 0.75) * thin, rand(0.6, 1.15) * thin, tint, 0.5 * thin, 2.4);
    else rideDust(bx, 0.12, bz, -c * v + rand(-0.4, 0.4) + back, rand(0.25, 0.8), -s * v + rand(-0.4, 0.4), rand(0.22, 0.42), rand(0.45, 0.8) * (0.6 + 0.5 * u), tint, 0.3, 2.4);
  }
  if (k.slide && !flying) { const col = k.drift > DRIVE.orange ? '#ff8a2a' : k.drift > DRIVE.blue ? '#5cc8ff' : '#fff0d0', n = k.drift > DRIVE.blue ? 3 : 1; for (const e of [-1, 1]) if (Math.random() < dt * 60) sparks(p.x - c * 28 - s * 24 * e, p.y - s * 28 + c * 24 * e, col, n, 0.12, -c, -s, k.drift > DRIVE.blue ? 1 : 0.6); }
  if (k.boostT > 0 && Math.random() < dt * 40) puff(p.x - c * 36, p.y - s * 36, '#ff8a2a', 0.45 + (k.air || 0));
  if (DUST.world) { DUST.fov = R.camera.fov; DUST.world.mat.uniforms.L.value = 1 - 0.78 * nightAmount(); }
  if (!DUST.air || DUST.airIn !== R.scene) { DUST.airIn = R.scene; DUST.air = makeStreaks(R.scene, 64, '#fff2dc'); }
  DUST.air.step(dt, x, hillAt(x, z) + (k.air || 0), z, k.course || 0, road, clamp((u - 0.8) / 0.2, 0, 1) * 0.45 + (k.boostT > 0 ? 0.55 : 0));
}
// Called every frame from js/render3d.js, with and without a vehicle: the last dust settles by itself.
function viewRides(dt) { if (DUST.world && DUST.scene === R.scene) DUST.world.step(dt, G.roll ? -G.roll.v * 0.35 : 0, 0); if (!G.kart && DUST.air && DUST.air.o.visible) DUST.air.step(dt, 0, 0, 0, 0, 0, 0); rideKeys(); }

function syncRide(u) {
  if (VEHICLES[G.kart.kind].road) { syncRoad(u); return; } // js/wheelview.js
  const p = G.player, k = G.kart, dt = R.dt, V = VEHICLES[k.kind] || VEHICLES.kart; rideLook(k, dt);
  if (!R.kart || R.kartKind !== k.kind) { if (R.kart) { R.kart.removeFromParent(); freeMade(R.kart); } R.kart = rideModel(k.kind); R.kartKind = k.kind; R.kart.rotation.order = 'YXZ'; R.kart.traverse(o => { if (o.isMesh) o.castShadow = true; }); R.scene.add(R.kart); const J = R.kart.userData.jets || (R.kart.userData.jets = k.kind === 'kart' ? [-1, 1].map(e => jet(R.kart, e * 0.28, 0.5, -1.12, 0.15, '#ff9a4a')) : []); for (const j of J) j.visible = false; }
  const M = R.kart.userData, q = clamp(k.speed / (V.top * PX), -1, 1.5), ez = Math.min(1, dt * 9), was = k.lv || 0, land = k.landT > 0 ? Math.sin((1 - k.landT / 0.25) * Math.PI) * k.landK : 0; R.kart.visible = true;
  k.steer = k.st; k.lean = (k.lean || 0) + (k.st * Math.abs(q) * (k.slide ? 0.15 : 0.08) - (k.lean || 0)) * ez; if (dt > 0) k.squat = (k.squat || 0) + (clamp((k.speed - was) / Math.max(dt, 0.005) / 9000, -0.11, 0.11) + clamp((k.vy || 0) * 0.03, -0.12, 0.16) - (k.squat || 0)) * ez; k.lv = k.speed;
  const t = performance.now() / 1000, shiver = Math.sin(t * 83) * 0.002 * clamp(Math.abs(q) * 1.4 - 0.4, 0, 1), y = (k.air || 0) + hopHeight(k) + shiver - land * 0.07; // it trembles a little at full speed, the camera does not
  R.kart.position.set(p.x / PX, y, p.y / PX); R.kart.rotation.set(-(k.squat || 0) + land * 0.05, Math.PI / 2 - k.heading, k.lean + shiver * 2); R.kart.scale.set(1 + land * 0.04, 1 - land * 0.1, 1 + land * 0.04);
  for (const w of M.wheels || []) { w.rotation.order = 'YXZ'; w.rotation.x = k.wheel; } for (const w of M.front || (M.wheels || []).slice(0, 2)) w.rotation.y = -k.st * 0.42;
  for (const f of M.flames || []) f.visible = false; for (const j of M.jets) { j.visible = q > 0.25 || k.boostT > 0; j.scale.set(0.13, 0.13, (k.boostT > 0 ? 2.3 : 0.28 + 0.3 * Math.max(0, q)) * (0.85 + Math.random() * 0.3)); }
  if (M.move) M.move(k, dt);
  const seat = M.seat || KART_SEAT, human = u.kind === 'human'; R.hero.rotation.copy(R.kart.rotation); R.kart.updateMatrixWorld(true); R.hero.position.set(0, human ? seat.y : seat.y + 0.1, seat.z).applyMatrix4(R.kart.matrixWorld); // sits in it, leans with it
  if (human) driveKart(R.hero, R.kart, k.steer, viewTime());
  else { u.legs[0].rotation.set(-1.5, 0, 0.12); u.legs[1].rotation.set(-1.5, 0, -0.12); u.knees[0].rotation.x = u.knees[1].rotation.x = 1.3; u.arms[0].rotation.set(-1.0, 0, 0.15); u.arms[1].rotation.set(-1.0, 0, -0.15); u.elbows[0].rotation.x = u.elbows[1].rotation.x = -0.5; u.body.position.y = 0; }
  R.weapon.visible = false; if (R.weapon2) R.weapon2.visible = false; R.hero.visible = true;
}

// ---------- The camera behind a vehicle ----------

// It follows the way you go, not the nose, so in a slide you see the side of your own kart. It hangs back a little, looks into the
// bend, leans in with you, and it only shakes when something happens.
const KART_CAMERA = { pitch: 0.3, dist: 7.4 }, KV = new THREE.Vector3(), KL = new THREE.Vector3();
// How far a point is inside the convoy, or inside Old Smoke beside it, with room round them for a lens; below zero outside. Round at both ends, so that a lens swings round a corner and does not have to choose a side.
function wagonWall(x, z) { const round = (a, b, m, r) => r - Math.hypot(x - clamp(x, a + r, Math.max(a, b - r)), z - m); let d = round(CV.x0 - 2.8, CV.x1 + 3, CV.mid, 5.2); if (SMOKE.on) d = Math.max(d, round(SMOKE.x - SMOKE.half[0] - 1.8, SMOKE.x + SMOKE.half[0] + 1.8, SMOKE.z, SMOKE.half[1] + 1.5)); return d; }
function kartCamera(dt) {
  if (VEHICLES[G.kart.kind].road) { wheelCamera(dt); return; } // js/wheelview.js
  const k = G.kart, p = G.player, c = R.cam, V = VEHICLES[k.kind] || VEHICLES.kart, sail = k.kind === 'sail', x = p.x / PX, z = p.y / PX; let C = R.ride;
  if (!C || C.k !== k) C = R.ride = { k, yaw: c.ready ? c.yaw : k.heading, side: 0, zoom: 0, roll: 0, q: 1, gy: hillAt(x, z), in: c.ready ? 0 : 1, pos: c.pos.clone(), look: c.look.clone(), back: 0, lean: new THREE.Vector3() };
  const v = sail ? 0.45 + 0.4 * clamp((k.along + 9) / 18, 0, 1) : clamp(Math.abs(k.speed) / (V.top * PX), 0, 1), ask = sail && G.kartView, want = sail ? k.course * 0.4 : k.speed > 60 ? k.course + angleOff(k.course, k.heading) * 0.2 : k.heading, st = k.st * v;
  C.yaw = lerpAngle(C.yaw, want, 1 - Math.exp(-dt * (sail ? 4 : 3.4 + 5.4 * v))); C.side += (st - C.side) * Math.min(1, dt * 4); C.zoom += (k.boostK - C.zoom) * Math.min(1, dt * (k.boostK > C.zoom ? 14 : 4)); C.roll += (-(st * 0.02 + k.slide * 0.022) - C.roll) * Math.min(1, dt * 5); C.back += ((ask && ask.back ? ask.back / KART_CAMERA.dist - 1 : 0) - C.back) * Math.min(1, dt * 1.6);
  C.gy += (hillAt(x, z) - C.gy) * Math.min(1, dt * 11); C.in = Math.min(1, C.in + dt / 0.7); c.yaw = C.yaw;
  const dist = KART_CAMERA.dist * c.zoom * (1 + 0.1 * v + 0.12 * C.zoom + C.back), pitch = KART_CAMERA.pitch - 0.13 * v - (sail ? 0.055 : 0) + C.back * 0.22, fx = Math.cos(C.yaw), fz = Math.sin(C.yaw), rx = -fz, rz = fx, air = k.air || 0, dip = k.landT > 0 ? -0.15 * Math.min(1, k.landK) * Math.sin((1 - k.landT / 0.25) * Math.PI) : 0;
  const look = KL.set(x + fx * 2.6 * v + rx * C.side * 1.5, 1.15 + C.gy + air * 0.75 + dip * 0.6, z + fz * 2.6 * v + rz * C.side * 1.5);
  C.lean.x += ((ask && ask.towards ? clamp((ask.towards.x / PX - x) / 3, -4, 4) : 0) - C.lean.x) * Math.min(1, dt * 2); C.lean.z += ((ask && ask.towards ? clamp((ask.towards.y / PX - z) / 3, -4, 4) : 0) - C.lean.z) * Math.min(1, dt * 2); look.x += C.lean.x; look.z += C.lean.z;
  // Not through rock or a roof: slide closer, quickly in and slowly out.
  const flat = Math.cos(pitch) * dist, height = Math.sin(pitch) * dist, road = sail && typeof CV !== 'undefined' && onRoad(), ahead = road ? Math.hypot(look.x - x, look.z - z) : 0, ground = (X, Z) => terrainY(X, Z) - (road ? deckAt(X, Z) : 0) /* the wagons are taken care of below */; let q = 1; for (let s = ahead + 0.6; s <= flat; s += 0.35) { const X = look.x - fx * s, Z = look.z - fz * s, y = look.y + height * s / flat; if (ground(X, Z) + 0.5 > y || (R.roof && caveDist(X, Z) < 1.4 && y > hillAt(X, Z) + 2.6)) { q = Math.max(ahead + 1.6, s - 0.7) / flat; break; } }
  C.q += (q - C.q) * Math.min(1, dt * (q < C.q ? 16 : 2.4));
  const pos = KV.set(look.x - fx * flat * C.q - rx * C.side * 1.2, look.y + height * C.q - air * 0.3 + dip, look.z - fz * flat * C.q - rz * C.side * 1.2); pos.y = Math.max(pos.y, ground(pos.x, pos.z) + 0.6);
  if (road) { // beside the convoy the lens slides along the wagons and never climbs aboard; steering at them it stays behind you, because what you look at is no longer inside a wagon
    const dx = x - pos.x, dz = z - pos.z, l = Math.hypot(dx, dz) || 1, L = C.lens || (C.lens = {}), at = lensAlong(L, x, z, dx / l, dz / l, l, wagonWall, dt, pos.y, 4.2); pos.set(at[0], pos.y + L.up, at[1]); }
  if (C.in < 1) { const e = easeIO(C.in); pos.lerpVectors(C.pos, pos, e); look.lerpVectors(C.look, look, e); }
  c.pos.copy(pos); c.look.copy(look); c.ready = true; const u = sail ? 0.55 + v * 0.6 : Math.abs(k.speed) / (V.top * PX);
  aimCamera(c, dt, CAMERA_FOV + 16 * Math.min(1, u) + (k.boostT > 0 ? 9 : 0) - (G.focusT > 0 ? 5 : 0), k.boostT > 0 ? 9 : 5, C.roll);
}

// ---------- The first drive: pictures of four keys that go out as each is used ----------

const RIDE_ICONS = {
  go: '<path d="M12 20V5M6 11l6-6 6 6"/>', turn: '<path d="M4 9l-2 3 2 3M20 9l2 3-2 3M2 12h7M22 12h-7"/>',
  slide: '<path d="M5 20c0-9 3-13 13-14M14 2l4 4-4 4"/><path d="M4 15l-2 1M8 20l-1 2M9 12l-3-1" opacity=".8"/>', throw: '<circle cx="17" cy="7" r="4"/><path d="M4 20c2-5 5-8 8-10M3 14c1-2 3-4 5-5"/>',
};
const RIDE_KEYS = [
  ['go', () => K('w'), RIDE_ICONS.go, () => DRIVE_IN.throttle > 0 && Math.abs(G.kart.speed) > 60],
  ['turn', () => `${K('a')} ${K('d')}`, RIDE_ICONS.turn, () => DRIVE_IN.steer !== 0],
  ['slide', () => K('shift'), RIDE_ICONS.slide, () => !!G.kart.slide],
  ['throw', () => K(' '), RIDE_ICONS.throw, () => held(' ')],
];
const RIDE_GONE = {}; // until when a key that was used is still shown on its way out
function rideKeys() {
  document.body.classList.toggle('driving', !!G.kart); document.body.classList.toggle('road-busy', !!G.kart && G.kart.kind === 'sail' || typeof roadBusy === 'function' && roadBusy()); document.body.classList.toggle('road-boss', SMOKE.on);
  let el = document.getElementById('ride-keys'); const k = G.kart, done = G.prog && (G.prog.rideKeys || (G.prog.rideKeys = {})); let list = k && !G.cine && !G.dialogue && !G.flight ? RIDE_KEYS.filter(q => q[0] !== 'throw' || VEHICLES[k.kind].stones) : []; const idle = k && Math.abs(k.speed) < 25 && !DRIVE_IN.throttle; if (k) { k.stillT = idle ? k.stillT || k.inT : 0; if (k.stillT && k.inT - k.stillT > 6) k.helpTill = k.inT + 0.5; } // twenty seconds, and again for whoever stands still or presses R
  const again = k && k.helpTill > k.inT, on = again && list.length > 0 || list.some(q => !done[q[0]]) && k.inT < 20;
  if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'ride-keys'; $('hud').appendChild(el); }
  if (!on) { if (el.dataset.k !== '') { el.dataset.k = ''; el.classList.remove('on'); } return; }
  for (const q of list) if (!done[q[0]] && q[3]()) { done[q[0]] = 1; RIDE_GONE[q[0]] = performance.now() + 1300; sfx('tick', 0.6); }
  list = list.filter(q => again || !done[q[0]] || RIDE_GONE[q[0]] > performance.now()); const key = list.map(q => q[0] + (done[q[0]] && !again || 0)).join(); if (el.dataset.k === key) return; el.dataset.k = key; el.classList.add('on');
  el.innerHTML = list.map(q => `<div class="${done[q[0]] && !again ? 'used' : ''}"><svg viewBox="0 0 24 24">${q[2]}</svg><b>${q[1]()}</b></div>`).join('');
}
