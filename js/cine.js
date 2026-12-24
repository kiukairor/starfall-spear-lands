// Camera sequences: the living title screen, the opening of a new game, and boss entrances.
// A shot is { dur, cap?, at(t, cam, look) } where t runs 0..1 and at() places the camera.

const easeIO = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// hold: keep the simulation still while it plays. skip: may be skipped with a key or click.
// rare: a scene worth seeing. Only Enter or Esc leaves it, not a stray click from the fight before.
function playCine(shots, onDone, { hold = true, skip = true, rare = false } = {}) {
  G.cine = { shots, i: 0, t: 0, onDone, hold, skip, rare, born: performance.now() };
  document.body.classList.add('cine'); $('hud-banner').classList.remove('show'); // a title does not come back after the film
  hideScreen('hud');
  skipHint();
  startShot();
}
function startShot() {
  const c = G.cine, s = c.shots[c.i], cap = $('cine-cap'); c.pace = 1;
  cap.classList.remove('show');
  void cap.offsetWidth;
  cap.innerHTML = '';
  if (s.title) { const h = document.createElement('b'); h.textContent = s.title; cap.appendChild(h); }
  if (s.cap) { const e = document.createElement('span'); e.textContent = s.cap; cap.appendChild(e); }
  cap.classList.toggle('big', !!s.title);
  if (s.cap || s.title) cap.classList.add('show');
  if (s.start) s.start(); // last, so that a line spoken here is not wiped away (filmSay)
}
function endCine() {
  const c = G.cine;
  if (!c) return;
  G.cine = null;
  document.body.classList.remove('cine');
  $('cine-cap').classList.remove('show');
  if (G.running) showScreen('hud');
  for (let i = c.i; i < c.shots.length; i++) if (c.shots[i].end) c.shots[i].end();
  if (c.onDone) c.onDone();
}
// A film that comes only once asks before it goes, and does not listen at all at first: that key press was meant for the talk
// before it. Its clock is the film that was really on the screen, so keys pressed while the machine was busy do not add up.
function skipCine() {
  const c = G.cine; if (!c || !c.skip) return;
  if (!c.rare || c.born < 0) { if (performance.now() - c.born > 350) endCine(); return; }
  const seen = c.seen || 0, tapping = seen - (c.tap ?? -9) < 1.2; c.tap = seen;
  if (seen < 2.5 || tapping && !c.ask && seen < 7) return;
  if (!c.ask || seen - c.ask > 3) { c.ask = seen; skipHint(); return; }
  if (seen - c.ask > 0.2) endCine();
}
// Rare films show no line at all but for a few seconds near the start, or when asked. Never on white.
function skipHint() {
  const c = G.cine, seen = c.seen || 0, asked = c.rare && c.ask && seen - c.ask < 3;
  const on = c.skip && (!c.rare || asked || seen > 2.5 && seen < 6.5) && !(+$('cloud').style.opacity > 0.25);
  setText($('cine-skip'), !on ? '' : asked ? `${K('enter')} again · skip` : `${K('enter')} · skip`);
}

const cineLook = new THREE.Vector3();
function cineCamera() {
  const c = G.cine, s = c.shots[c.i], cam = R.camera;
  s.at(Math.min(1, c.t / s.dur), cam.position, cineLook);
  if (R.shake > 0) {
    const t = performance.now() / 1000, a = Math.min(1, R.shake / 22);
    cam.position.x += wobble(t, 1) * a * 0.25; cam.position.y += wobble(t, 5) * a * 0.25;
    R.shake = Math.max(0, R.shake - R.realDt * 22);
  }
  cam.lookAt(cineLook);
  const fov = s.fov || CAMERA_FOV;
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function updateCine(dt) {
  const c = G.cine;
  if (!c) return;
  c.t += dt * (c.pace || 1); c.seen = (c.seen || 0) + Math.min(dt, 0.1); skipHint();
  const s = c.shots[c.i];
  if (s.tick) s.tick(Math.min(1, c.t / s.dur), dt);
  if (c.t < s.dur) return;
  if (s.end) s.end();
  if (++c.i >= c.shots.length) { c.i = c.shots.length; endCine(); return; }
  c.t = 0;
  startShot();
}
window.addEventListener('mousedown', e => { if (G.cine && !G.cine.rare && e.button === 0) skipCine(); });

// ---------- Title ----------
// The title is the game itself: your hero on the last planet you visited, looking at the horizon.

function openTitle(prog) {
  const fresh = !prog;
  G.title = true;
  G.prog = prog || newProgress(Object.assign(defaultAvatar(), { name: '', cape: '#8a1a2a', outfit: '#3a5a7a', pants: '#2a2a30' }));
  const keep = G.prog.planet;
  loadPlanet(keep);
  G.clock = fresh || !G.planet.alwaysNight ? 147.5 : 0; // dusk
  G.wasNight = true;
  // A ledge above the treetops, facing the landmark in the north.
  const p = G.player;
  p.x = WORLD.width * 0.5; p.y = 90; p.angle = -Math.PI / 2 + 0.2; p.lift = 9;
  buildLedge(p.x / PX, p.y / PX, p.lift);
  R.particles.length = 0;
  G.time = 0;
  updateZoneTrackingQuiet();
  document.body.classList.add('title');
}
function updateZoneTrackingQuiet() { G.currentZone = zoneAt(G.player.x, G.player.y); }

function renderTitle(dt) {
  G.time += dt;
  R.realDt = dt;
  const p = G.player, x = p.x / PX, z = p.y / PX, t = G.time;
  G.cine = G.cine || { title: true, shots: [{ dur: 1e9, fov: 46, at: (_, pos, look) => {
    // Low behind the hero, who stands right of centre; the camera breathes slowly.
    const s = Math.sin(G.time * 0.11), a = -Math.PI / 2 + s * 0.09, y = p.lift;
    pos.set(x - Math.cos(a) * 5.6 - 1.4, y + 0.85 + Math.sin(G.time * 0.17) * 0.1, z - Math.sin(a) * 5.6);
    look.set(x - 1.4 + s * 0.4, y + 2.5, z - 6);
  } }], i: 0, t: 0 };
  render3d(dt);
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
}
function closeTitle() {
  G.title = false;
  G.cine = null;
  document.body.classList.remove('title');
}

// ---------- Opening: the night the star fell ----------
// A new game starts inside the raid on Haven. It is not a step of the main quest, so old saves are unaffected:
// prog.prologue is 'raid' until it is won, then 'done' (saves from before it existed count as 'done').

// Starbreaker gets the crowd; everyone else meets them a few at a time.
const PROLOGUE_GENTLE = [{ types: ['scrap_bot'], hp: 1.2 }, { types: ['scrap_bot', 'scrap_drone'], hp: 1.1 }, { types: ['breaker'], hp: 1.0 }];
const PROLOGUE_CALM = [{ types: ['scrap_bot'], hp: 1.4 }, { types: ['scrap_bot', 'scrap_drone', 'syndicate_thug'], hp: 1.2 }, { types: ['breaker', 'scrap_drone'], hp: 1.25 }];
const PROLOGUE_CROWD = [
  { types: ['scrap_bot', 'scrap_bot'], hp: 1.5 },
  { types: ['scrap_bot', 'syndicate_thug', 'scrap_drone', 'scrap_bot'], hp: 1.35 },
  { types: ['breaker', 'scrap_bot', 'scrap_drone'], hp: 1.6 },
];

const prologueWaves = () => (challenge() === CHALLENGE.gentle ? PROLOGUE_GENTLE : challenge() === CHALLENGE.explorer ? PROLOGUE_CALM : PROLOGUE_CROWD);

function startPrologue() {
  const o = outpostOf('haven'), W = WORLD.width / PX, cx = o.cx / PX, cz = o.cy / PX;
  G.clock = 224; // the last of the night: dawn breaks when the raid is over
  G.wasNight = false;
  G.prologue = { state: 'cine', wave: -1, next: 0, taught: {} };
  const p = G.player;
  p.x = o.cx + 40; p.y = o.cy + 190; p.angle = -Math.PI / 2;
  R.cam.yaw = -Math.PI / 2;
  G.prologue.home = { x: p.x, y: p.y };
  const hx = p.x / PX, hz = p.y / PX;
  const shots = [
    { dur: 5.2, fov: 40, cap: 'The year is 3127. The Ancients ruled these stars once. Then, in a single night, they were gone.',
      at: (t, pos, look) => { const e = easeIO(t); pos.set(cx + 6, 7 + e * 2, cz - 8); look.set(cx - 34 + e * 12, 46 - e * 17, cz - 100); } },
    { dur: 5.2, fov: 34, cap: 'They left five Star Keys, and one gate that must never open.',
      at: (t, pos, look) => { const e = easeIO(t); pos.set(cx + 16 - e * 7, 9.5, cz - 14 - e * 5); look.set(W / 2 - 30, 30 - e * 5, cz - 170); } },
    fallingStarShot(hx, hz, cx, cz),
    { dur: 3.4, fov: 50, cap: 'And the Void Syndicate came to collect it.',
      start: () => { p.angle = -Math.PI / 2; prologueWave(0); },
      at: (t, pos, look) => { const e = easeIO(t); pos.set(hx - 3.2 + e * 1.2, 1.1 + e * 0.9, hz + 2.6 + e * 2.2); look.set(hx + 0.9, 1.5, hz - 3.2); } },
  ];
  playCine(shots, () => {
    if (G.prologue.wave < 0) prologueWave(0);
    if (R.fallStar) { R.scene.remove(R.fallStar); freeMade(R.fallStar); R.fallStar = null; }
    G.prologue.state = 'fight';
    R.cam.ready = false;
    banner('Defend Haven', 'Chapter 1 · The Fallen Star');
    startMusic(); setGoal(true, 1.2);
    lesson('move', `${['w', 'a', 's', 'd'].map(K).join(' ')} to move · mouse to aim · hold left click or SPACE to strike`, 7);
  });
}

// The star that falls on Haven. The opening shows it, and the end of the story shows it again: the same shot, the same words.
function fallingStarShot(hx, hz, cx, cz) {
  const fall = { from: new THREE.Vector3(cx - 26, 95, cz - 128), to: new THREE.Vector3(cx + 3, 0, cz - 34) };
  return { dur: 4.6, fov: 52, cap: 'Tonight one of their stars fell on Haven.',
    start: () => { R.fallStar = makeFallingStar(); sfx('fall'); },
    tick: t => {
      const k = Math.min(1, t / 0.72), s = R.fallStar;
      if (!s) return;
      s.position.lerpVectors(fall.from, fall.to, k * k * 0.6 + k * 0.4);
      s.userData.trail.lookAt(fall.from);
      if (k >= 1 && !s.userData.hit) {
        s.userData.hit = true; s.visible = false;
        impactFlash(1); shakeCamera(24); sfx('impact');
        R.rings.push({ x: fall.to.x * PX, y: fall.to.z * PX, r: 0, max: 900, life: 1.1, color: '#9fe8ff' });
        burst(fall.to.x * PX, fall.to.z * PX, '#bff4ff', 90, 2.5);
        sparks(fall.to.x * PX, fall.to.z * PX, '#8fe8ff', 60, 1.5, 0, 0, 3.2);
      }
    },
    end: () => { if (R.fallStar) { R.scene.remove(R.fallStar); freeMade(R.fallStar); R.fallStar = null; } },
    at: (t, pos, look) => { pos.set(hx + 1.7, 1.5, hz + 4.6 - t * 0.5); look.set(hx - 0.2 + t * 1.2, 4.6 - t * 2.4, hz - 14); } };
}

function makeFallingStar() {
  const g = new THREE.Group();
  glow('#e8fbff', 9, 0, 0, 0, g, 0.95);
  glow('#5fd8ff', 26, 0, 0, 0, g, 0.6);
  const trail = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ConeGeometry(1.5, 62, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#9feaff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.rotation.x = Math.PI / 2; m.position.z = 31;
  trail.add(m); g.add(trail);
  g.userData.trail = trail;
  g.position.set(0, 200, -200);
  R.scene.add(g);
  return g;
}

// They arrive in front of you, spread out, never behind your back; and never in a wall or behind one, or the raid would not end.
function raidSpot(k) {
  const p = G.player;
  for (let tries = 0; tries < 90; tries++) {
    const a = -Math.PI / 2 + k * 0.75 + rand(-0.2, 0.2) + (tries > 12 ? rand(-1.5, 1.5) : 0) + (tries > 40 ? rand(-1.7, 1.7) : 0), d = tries > 40 ? 70 + rand(0, 180) : 190 + rand(0, 60);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (!blockedAt(x, y, 30) && clearLine(p.x, p.y, x, y)) return [x, y];
  }
  return [p.x + 50, p.y];
}
// One that is stuck, out of sight or far away for a while drops in again, close by.
function findRaiders(dt) {
  const p = G.player;
  for (const e of G.enemies) {
    if (!e.raider || e.dead || e.spawnT > 0) continue;
    e.lostT = blockedAt(e.x, e.y, e.r * 0.7) || dist(e.x, e.y, p.x, p.y) > 460 || !clearLine(p.x, p.y, e.x, e.y) ? (e.lostT || 0) + dt : 0;
    if (e.lostT > 7) { [e.x, e.y] = raidSpot(0); e.lostT = 0; e.windT = 0; e.landed = false; e.spawnT = e.dropT = 0.9; e.face = Math.atan2(p.y - e.y, p.x - e.x); }
  }
}
function prologueWave(i) {
  const pr = G.prologue, w = prologueWaves()[i], z = outpostOf('haven'), p = G.player;
  pr.wave = i;
  w.types.forEach((id, k) => {
    const [x, y] = raidSpot(k - (w.types.length - 1) / 2);
    const e = makeEnemy(ENEMY_TYPES[id], z, x, y, { raider: true });
    e.hp = e.maxHp = Math.round(e.maxHp * w.hp);
    e.spawnT = e.dropT = 0.9 + k * 0.28;
    if (i === 0) e.guardT = Infinity; // the first ones finish their blow, so you learn what a warning looks like
    e.face = Math.atan2(p.y - y, p.x - x);
    G.enemies.push(e);
  });
}

function updatePrologue(dt) {
  const pr = G.prologue;
  if (pr && pr.state === 'hush') { // the music has stopped; only the ground speaks
    pr.next += dt;
    const beat = [1.6, 3.7, 5.6].filter(t => pr.next > t).length;
    if (beat > pr.beat) { pr.beat = beat; sfx('colossus', 0.12 + beat * 0.1); R.shake = Math.max(R.shake || 0, 1.5 + beat * 1.8); for (const b of G.pickups) if (b.vy !== undefined) b.vy = 0; }
    if (pr.next > 6.6) { pr.state = 'cine'; harrowMorning(prologueWon); }
    return;
  }
  if (!pr || pr.state !== 'fight') return;
  G.clock = 224; // hold the night until it is won
  const alive = G.enemies.filter(e => e.raider && !e.dead).length;
  if (alive) { pr.next = 1.1; findRaiders(dt); return; }
  pr.next -= dt;
  if (pr.next > 0) return;
  if (pr.wave + 1 < prologueWaves().length) {
    prologueWave(pr.wave + 1);
    if (pr.wave === 1) lesson('combo', 'Every third strike in a row is a finisher: it hits all around you', 6);
    if (pr.wave === 2) lesson('deflect', 'Strike a shot out of the air to send it back', 6);
    return;
  }
  // Won. But something heard the star fall, too.
  pr.state = 'hush'; pr.next = 0; pr.beat = 0; G.hush = true; stopMusic();
}
function prologueWon() {
  G.prologue = null; G.hush = false; R.cam.ready = false;
  G.prog.prologue = 'done';
  G.wasNight = false;
  G.prog.gold += 25;
  banner('Haven stands', 'Dawn breaks over the colony');
  sfx('quest');
  saveGame();
  setTimeout(() => { if (G.running) setGoal(true, 0); }, 3200);
}

// A short instruction in the lower third. Each is shown once per session.
function lesson(id, text, secs = 6) {
  G.lessons = G.lessons || {};
  if (G.lessons[id]) return;
  G.lessons[id] = true;
  const el = $('lesson');
  setText(el, text);
  el.classList.remove('hidden', 'show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), secs * 1000);
}

// ---------- Arrivals ----------
// The side of the landing pad with the fewest trees, houses and rocks in the way of a camera.
function clearView(ux, uz) {
  const things = G.zones.flatMap(z => z.decorItems || []).filter(d => d.kind !== 'grass' && Math.hypot(d.x / PX - ux, d.y / PX - uz) < 19);
  const houses = [...colliderGrid.values()].flat().filter(c => c.r > 26 && Math.hypot(c.x / PX - ux, c.y / PX - uz) < 20);
  let view = 2.06, far = 14.6, least = 1e9;
  for (const r of [14.6, 12, 10]) for (let i = 0; i < 24; i++) {
    const o = 2.06 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 24, cx = Math.cos(o), cz = Math.sin(o);
    let n = (14.6 - r) * 0.5 + i * 0.05;
    for (let f = 3; f <= r + 1; f += 0.8) { const u = ux + cx * f, v = uz + cz * f; if (blockedAt(u * PX, v * PX, 20)) n += 2; if (landD(u, v) > (f > r - 2 ? -1.6 : -0.4)) n += 4; }
    for (const d of things) {
      const dx = d.x / PX - ux, dz = d.y / PX - uz, along = dx * cx + dz * cz, off = Math.abs(dx * cz - dz * cx), def = DECOR_DEFS[d.kind] || {}, wide = d.kind === 'crag' ? d.size * 1.1 : def.tall ? 1.7 : def.collide ? 0.8 : 0;
      if (wide && along > 3 && along < r + 1.5 && off < wide + 0.5) n += 3 * (along > r - 5 ? 2 : 1);
    }
    for (const c of houses) { const dx = c.x / PX - ux, dz = c.y / PX - uz, along = dx * cx + dz * cz; if (along > 2 && along < r + 3 && Math.abs(dx * cz - dz * cx) < c.r / PX + 2.2) n += 9; }
    if (n < least) { least = n; view = o; far = r; }
  }
  return { view, far };
}
// Landing on a world: one slow look at its horizon and landmark, then down to the hero.
function arrivalShot(onDone) {
  if (onRoad()) { convoyArrival(onDone); return; } // the ship cannot land on a convoy that never stops
  const W = WORLD.width / PX, p = G.player, x = p.x / PX, z = p.y / PX, a = -Math.PI / 2;
  R.cam.yaw = p.angle = a;
  const ship = shipPos(), ux = ship.x / PX, uz = ship.y / PX, { view, far } = clearView(ux, uz);
  const city = onGlacius(); // the Bright Age shows its hall, its towers and the city behind them
  playCine([
    city ? { dur: 4.6, fov: 50, title: G.planet.name, cap: G.planet.desc,
      at: (t, pos, look) => { const k = easeIO(t); pos.set(135 - k * 14, 30 - k * 12, 142 - k * 15.5); look.set(99 - k * 3, 10 - k * 0.5, 101 - k * 3); } } :
    { dur: 2.8, fov: 46, title: G.planet.name, cap: G.planet.desc,
      at: (t, pos, look) => { const k = easeIO(t); pos.set(W * 0.5 - 7 + k * 9, 9.5 - k * 1.5, 6 - k * 4); look.set(W * 0.5 - 4 + k * 3, 17 - k * 1.5, -60); } },
    { dur: 2.6, fov: 44, at: (t, pos, look) => { const b = view - t * 0.06, r = far - t * 1.2; pos.set(ux + Math.cos(b) * r, 1.9, uz + Math.sin(b) * r); look.set(ux, 1.6 + (R.shipFall || 0) * 0.92, uz); } },
    { dur: 1.5, fov: 52, at: (t, pos, look) => { const k = 1 - Math.pow(1 - t, 3); pos.set(x + 2.4 * (1 - k), 2.2 + k * 1.6, z + 4 + k * 3.6); look.set(x, 1.6, z - 1.3 * k); } },
  ], () => { R.cam.ready = false; onDone(); });
}

// ---------- Boss entrances ----------
// name card over a slow push towards the boss, then back to you.
function bossEntrance(e) {
  if (e.type.id === 'scrap_titan' && !e.landed) { harrowDrop(e, () => { e.landed = true; bossEntrance(e); }); return; }
  const p = G.player;
  const ex = e.x / PX, ez = e.y / PX, a = Math.atan2(e.y - p.y, e.x - p.x);
  const base = deckAt(ex, ez), v = R.views.get(e), size = Math.max(2.6, v ? v.userData.height : (e.type.model.size || e.type.model.scale || 1.4) * 1.9), fly = e.type.fly || 0;
  if (!e.landed) e.spawnT = Math.max(e.spawnT, 0.9);
  e.face = a + Math.PI;
  // Take the side with a clear view; if there is none, film from above the rocks.
  let turn = 0.55, lift = 0, best = 1e9;
  for (const o of [0.55, -0.55, 0.9, -0.9, 0.2, 1.3, -1.3]) { let n = 0; for (const f of [2.75, 2.4, 2.05, 1.6]) if (blockedAt((ex + Math.cos(a + Math.PI + o) * size * f) * PX, (ez + Math.sin(a + Math.PI + o) * size * f) * PX, 50)) n++; if (n < best) { best = n; turn = o; } }
  if (best) lift = 2.2;
  playCine([{ dur: 3.1, fov: 44, title: e.type.name, cap: BOSS_TITLES[e.type.id] || 'Syndicate war machine',
    tick: (t, dt) => {
      e.spawnT = Math.max(0, e.spawnT - dt);
      if (!e.roared && t > 0.32) { e.roared = true; shakeCamera(20); sfx('roar'); shockwave(e.x, e.y, 1); R.rings.push({ x: e.x, y: e.y, r: 0, max: 260, life: 0.6, color: e.type.color }); }
    },
    at: (t, pos, look) => {
      const k = easeIO(t), r = size * (2.7 - k * 0.6), b = a + Math.PI + turn - Math.sign(turn) * k * 0.3;
      pos.set(ex + Math.cos(b) * r, base + 0.7 + size * 0.2 + fly * 0.5 + lift, ez + Math.sin(b) * r);
      look.set(ex, base + size * 0.6 + fly, ez);
    } }], () => { e.spawnT = 0; e.bossT = 1.4; R.cam.ready = false; R.cam.yaw = a; startMusic(); }, { hold: true });
}
const BOSS_TITLES = {
  scrap_titan: 'It swallowed the heart of a starship', frost_colossus: 'Three hundred years of ice around one stopped moment', hive_queen: 'The forest made her. Somebody else made her angry',
  sand_wyrm: 'It has slept under the temple since the Ancients left', syndicate_captain: 'Voss\'s right hand', shade: 'You were dead when you landed',
  admiral_voss: 'He will burn every world to hold one gate',
};
