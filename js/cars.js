// Cars that behave like cars: a car stands where you left it, a hard crash breaks it, and another one stands a sector further on
// under a dusty sheet. The driving itself is in js/kart.js.
//   prog.cars = { planet: [{ x, y, h }] } parked cars, two on each world · prog.crashes · prog.driving = the one you sit in

const CARS = { world: null, list: [], broken: null, thupT: 0 };
const CAR_MAX = 2, HEAD_ON = Math.cos(40 * Math.PI / 180);
const carsHere = () => { const c = G.prog.cars || (G.prog.cars = {}); return c[G.planet.id] || (c[G.planet.id] = []); };
const bumperKart = () => (G.prog.crashes || 0) >= 5; // Tobi has had enough
// One place for the colour of every kart: made of bumper, pond green with a water lily, the paint of the prism race, or yours.
function carPaint(own) { return bumperKart() ? '#f07a1c' : (G.prog.found || {}).lk_lily ? '#5f8f5a' : G.prog.road && G.prog.road.wins ? '#6fc4e8' : (own && G.prog.avatar.accent && G.prog.avatar.accent !== 'none' ? G.prog.avatar.accent : '#c8402c'); }
function makeCar(own) {
  const g = makeKartModel(carPaint(own));
  if (bumperKart()) { const b = mat('#17181b', { rough: 0.95 }); for (const [w, h, d, x, y, z] of [[1.32, 0.17, 0.16, 0, 0.3, 1.36], [1.3, 0.17, 0.16, 0, 0.34, -1.08], [0.13, 0.15, 1.5, 0.66, 0.34, 0.1], [0.13, 0.15, 1.5, -0.66, 0.34, 0.1]]) mesh(box(w, h, d), b, x, y, z, g); }
  else if ((G.prog.found || {}).lk_lily) { const f = new THREE.Group(), w = mat('#fbeef4', { rough: 0.6 }); for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const q = mesh(geo('lily-leaf', () => new THREE.SphereGeometry(0.09, 8, 6).scale(0.42, 0.2, 1).translate(0, 0, 0.07)), w, 0, 0.03 + r * 0.03, 0, f); q.rotation.set(-0.35 - r * 0.45, i / 7 * TAU + r * 0.4, 0, 'YXZ'); } mesh(sphere(0.035, 8, 6), mat('#ffc83a'), 0, 0.07, 0, f); f.position.set(0, 0.42, 0.98); g.add(f); }
  return g;
}

// ---------- Standing cars ----------

function wallOf(x, y) { const c = { x, y, r: 30 }; addCollider(c); return c; }
function openWall(c) { if (!c) return; for (const [, list] of colliderGrid) { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); } }
function carSheet() { // a dusty sheet over something with four wheels
  return geo('car-sheet', () => { const g = new THREE.BoxGeometry(1.5, 1.0, 2.5, 14, 8, 22), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i) + 0.5, z = P.getZ(i); const top = Math.max(0.55, 1.02 - Math.abs(z + 0.35) * 0.42), k = 1 - y; x *= 0.78 + k * 0.32; z *= 0.88 + k * 0.16; y = y * top; const f = Math.sin(x * 9 + z * 7.5) * 0.035 * k + Math.sin(z * 13) * 0.02; P.setXYZ(i, x + f, Math.max(0.02, y + f * 0.6), z + f); } g.computeVertexNormals(); return g; });
}
function addCar(c) { c.wall = wallOf(c.x, c.y); CARS.list.push(c); return c; }
function dropCar(c) { openWall(c.wall); if (c.v) { c.v.removeFromParent(); freeMade(c.v); } CARS.list = CARS.list.filter(q => q !== c); }
function layCars() { // when you arrive on a world
  CARS.world = R.world; CARS.list = []; CARS.broken = null; const b = G.prog.driving; if (b && !G.kart) { delete G.prog.driving; if (b.w === G.planet.id && !onRoad()) { carsHere().push({ x: b.x, y: b.y, h: b.h }); while (carsHere().length > CAR_MAX) carsHere().shift(); } } // the game was closed at the wheel
  if (!onRoad()) for (const c of carsHere()) { const o = { x: c.x, y: c.y, r: 30 }; keepOnLand(o, 30); addCar({ x: o.x, y: o.y, h: c.h, rec: c, since: G.time - 100 }); }
  if (G.prologue || onRoad()) return; // nothing stays where it stands on moving sand
  for (const z of G.zones) if (!z.outpost) {
    let best = null; for (let i = 0; i < 24 && !best; i++) { const a = i * 2.4 + 0.7, r = 118 + i * 5, x = z.cx + Math.cos(a) * r, y = z.cy + Math.sin(a) * r; if (blockedAt(x, y, 58) || waterDepthAt(x, y, z) > 0 || z.hazards.some(h => dist(h.x, h.y, x, y) < h.r + 60) || (z.packs || []).some(q => dist(q.x, q.y, x, y) < 90)) continue; best = [x, y, a]; }
    if (best) addCar({ x: best[0], y: best[1], h: best[2] + Math.PI / 2, spare: z.id });
  }
}
const spareHidden = c => c.spare && G.planet.id === 'pyra' && kilnChapter(); // he would have to run behind it all the way
function stepCars(dt) {
  if (LAND.layout.city) { stepWheels(dt); return; } // Earth: js/wheels.js
  if (CARS.world !== R.world) layCars();
  const p = G.player, k = G.kart; CARS.thupT -= dt;
  if (k) { if (k.t === Infinity && k.kind === 'kart' && !onRoad()) G.prog.driving = { w: G.planet.id, x: p.x, y: p.y, h: k.heading }; if (k.cough > 0) { k.cough -= dt; if (Math.random() < dt * 24) puff(p.x + Math.cos(k.heading) * 30, p.y + Math.sin(k.heading) * 30, Math.random() < 0.6 ? '#4a4a50' : '#8a8a90', 0.6); } return; }
  if (G.prog.driving) delete G.prog.driving;
  if (G.cine || G.dialogue || p.depth >= SWIM_DEPTH) return;
  let near = null, nd = 104; for (const c of CARS.list) { if (spareHidden(c)) continue; const d = dist(p.x, p.y, c.x, c.y); if (d < nd) { nd = d; near = c; } }
  if (near && !G.nearPlace && !(typeof matchOn === 'function' && matchOn())) {
    G.nearPlace = { kind: 'odd', text: near.spare ? 'pull off the sheet and drive' : 'drive', use: () => takeCar(near) };
    if (near.rec && !near.greeted) { near.greeted = true; if (G.time - near.since > 45 && !G.prog.parkSaid && !storyFlag('unarmed')) { G.prog.parkSaid = 1; remark(['tobi', 'Parked where you left it. I checked. Karts do not move by themselves. Mostly.']); } }
  }
}
function takeCar(c) {
  const p = G.player; dropCar(c); if (c.rec) { const l = carsHere(), i = l.indexOf(c.rec); if (i >= 0) l.splice(i, 1); }
  if (c.spare) { CARS.sheet = { t: 0, x: c.x / PX, z: c.y / PX, h: c.h }; if (AUDIO.ctx && NATURE.out) hiss(0.7, 0.3, 'lowpass', 1500, 300, 0, 0, 0.6); for (let i = 0; i < 16; i++) puff(c.x + rand(-40, 40), c.y + rand(-40, 40), '#cfc2a4', rand(0.4, 1.2)); }
  p.x = c.x; p.y = c.y; p.angle = c.h; startKart(Infinity, false, !c.spare); G.kart.stones = ['plain', 'plain', 'plain']; saveGame();
}
function parkCar() { // you get out: it stays
  const p = G.player, k = G.kart, l = carsHere(), rec = { x: Math.round(p.x), y: Math.round(p.y), h: +k.heading.toFixed(2) }; l.push(rec);
  while (l.length > CAR_MAX) { const old = l.shift(), c = CARS.list.find(q => q.rec === old); if (c) dropCar(c); }
  addCar({ x: rec.x, y: rec.y, h: rec.h, rec, since: G.time, greeted: false }); const s = freeSpot(p.x + Math.cos(k.heading + 1.57) * 74, p.y + Math.sin(k.heading + 1.57) * 74, 10); if (s) { p.x = s.x; p.y = s.y; }
}

// ---------- Hitting things ----------

// Called by updateKart when something was in the way. (nx, ny) points away from it. A flat touch slides along it and is silent; the
// nose turns with the wall. Straight into it: a soft low knock below 85 % of the top speed, the end of the car above.
const FLAT_HIT = Math.sin(35 * Math.PI / 180);
function carHits(k, p, nx, ny, dt, inp = DRIVE_IN) {
  const top = (VEHICLES[k.kind] || VEHICLES.kart).top * PX, v = Math.abs(k.speed) / top, dir = Math.sign(k.speed) || 1, square = -(Math.cos(k.course) * nx + Math.sin(k.course) * ny) * dir, first = !(k.touchT > 0); k.touchT = 0.22;
  if (square > HEAD_ON && v > 0.85 && first && k.kind === 'kart' && !bumperKart() && dir > 0 && !(k.air > 0.4)) { crashCar(nx, ny); return; }
  let t = Math.atan2(nx, -ny); if (Math.abs(angleOff(k.course + (dir < 0 ? Math.PI : 0), t)) > Math.PI / 2) t += Math.PI; if (dir < 0) t += Math.PI; // along the wall, the way you were going
  if (square > HEAD_ON && v > 0.4 && first) { k.speed *= v > 0.55 ? 0.5 : 0.6; k.boostT = 0; if (v > 0.55) { k.cough = 2; softBump(k, 0.5 + 0.5 * v); } k.slide = 0; k.drift = 0; return; } // that was the warning
  if (square > 0) {
    const flat = square < FLAT_HIT ? 1 : clamp((0.95 - square) / (0.95 - FLAT_HIT), 0, 1), bend = Math.min(1, dt * 16 * flat); k.course += angleOff(k.course, t) * bend; k.heading += angleOff(k.heading, t) * Math.min(1, dt * 7 * flat);
    if (first && v > 0.2) { k.speed *= 0.85; sparks(p.x - nx * 26, p.y - ny * 26, '#ffd9a0', 2, 0.35, -ny * dir, nx * dir, 1); } if (v > 0.2) k.scrapeT = 0.12;
    if (square > HEAD_ON) k.speed *= Math.pow(0.04, dt); // pushing against a wall leads nowhere, quietly
    // Whoever only holds W is turned along the wall after a moment, so nobody is ever stuck.
    k.stuck += dt; if (k.stuck > 0.3 && square > 0.45 && inp.throttle > 0) { if (!k.turnTo || k.stuck < 0.4) k.turnTo = inp.steer || Math.sign(angleOff(k.heading, t)) || 1; const d = k.turnTo * dt * 2.8; k.heading += d; k.course += d; k.speed = Math.max(k.speed, 90); }
  }
}
function crashCar(nx, ny) {
  const p = G.player, k = G.kart, x = p.x, y = p.y, n = (G.prog.crashes = (G.prog.crashes || 0) + 1); G.kart = null; delete G.prog.driving; if (R.kart) R.kart.visible = false;
  if (CARS.broken) dropWreck(); CARS.broken = { x, y, h: k.heading, t: 0, wall: wallOf(x, y), paint: k.garage, roll: { x: x / PX, z: y / PX, a: k.heading + 0.9, v: 6.5, r: 0, y: 0.6, vy: 2.6 } };
  if (AUDIO.ctx && NATURE.out) { hiss(0.34, 0.75, 'bandpass', 900, 260, 0, 0, 0.6); voice('square', 88, 34, 0.3, 0.3, 0, 0, 0.002); hiss(0.6, 0.25, 'highpass', 3200, 1800, 0.05, 0, 0.8); } // one crunch, once
  shakeCamera(15); burst(x, y, '#8a8078', 34, 0.7); sparks(x + Math.cos(k.heading) * 34, y + Math.sin(k.heading) * 34, '#ffc06a', 30, 0.6, nx, ny, 2.2); flashLight(x, y, '#ffb050', 12);
  // You roll clear, and nothing hurts but your pride.
  let best = null; for (const s of [1, -1]) for (const a of [0.9, 0.5, 1.4]) { const q = Math.atan2(ny, nx) + s * a, X = x + Math.cos(q) * 120, Y = y + Math.sin(q) * 120; if (!best && !blockedAt(X, Y, 24)) best = q; } if (best === null) best = Math.atan2(ny, nx); p.x = x + Math.cos(best) * 40; p.y = y + Math.sin(best) * 40; p.kbx = p.kby = 0; p.atkT = -1;
  p.dashX = Math.cos(best); p.dashY = Math.sin(best); p.dashAt = G.time; p.dashFx = p.x; p.dashFy = p.y; p.dashT = PLAYER.dashTime; p.dashCd = PLAYER.dashCooldown; p.invuln = Math.max(p.invuln, 1.2); R.cam.ready = true;
  if (n === 1) remark(['tobi', 'I heard that from here. Leave it. There is another one further on.']); else if (n === 5) { remark(['tobi', 'Five karts. FIVE. I have built you one made of bumper.']); R.kart && R.kart.removeFromParent(); R.kart = null; repaintGarage(); }
  saveGame();
}
function repaintGarage() { if (!R.garage || !R.garageKart) return; R.garage.remove(R.garageKart); freeMade(R.garageKart); R.garageKart = makeCar(); R.garageKart.traverse(o => { o.castShadow = o.isMesh; }); packTown(R.garageKart); R.garage.add(R.garageKart); }
function dropWreck() { const b = CARS.broken; if (!b) return; openWall(b.wall); for (const o of [b.v, b.smoke, b.wheel]) if (o) { o.removeFromParent(); freeMade(o); } CARS.broken = null; }

// ---------- Drawn every frame ----------

function viewCars(dt) {
  if (LAND.layout.city) { viewWheels(dt); return; }
  if (CARS.world !== R.world) return; const cx = R.camera.position.x, cz = R.camera.position.z;
  for (const c of CARS.list) {
    const on = !spareHidden(c) && Math.hypot(cx - c.x / PX, cz - c.y / PX) < 62; if (!on) { if (c.v) c.v.visible = false; continue; }
    if (!c.v) { if (c.spare) { c.v = new THREE.Mesh(carSheet(), mat(G.planet.id === 'glacius' ? '#46505f' : '#a89c84', { rough: 0.98 })); c.v.castShadow = c.v.receiveShadow = true; } else { c.v = makeCar(true); c.v.traverse(o => { o.castShadow = o.isMesh; }); packTown(c.v); } R.world.add(c.v); c.v.position.set(c.x / PX, 0, c.y / PX); c.v.rotation.y = Math.PI / 2 - c.h; }
    c.v.visible = true;
  }
  const s = CARS.sheet; if (s) { if (!s.v) { s.v = new THREE.Mesh(carSheet(), mat(G.planet.id === 'glacius' ? '#46505f' : '#a89c84', { rough: 0.98 }).clone()); R.world.add(s.v); } s.t += dt; const k = clamp(s.t / 0.9, 0, 1); s.v.position.set(s.x - Math.cos(s.h) * k * 3.4, Math.sin(k * Math.PI) * 1.5, s.z - Math.sin(s.h) * k * 3.4); s.v.scale.set(1 + k * 0.2, Math.max(0.06, 1 - k * 0.95), 1 + k * 0.1); s.v.rotation.set(-k * 0.7, Math.PI / 2 - s.h, 0, 'YXZ'); if (s.t > 2.6) { s.v.removeFromParent(); CARS.sheet = null; } }
  const b = CARS.broken; if (!b) return; b.t += dt; const x = b.x / PX, z = b.y / PX;
  if (!b.v) {
    b.v = makeCar(true); b.v.traverse(o => { o.castShadow = o.isMesh; }); const w = b.v.userData.wheels && b.v.userData.wheels[0]; if (w) { b.wheel = w.clone(); w.visible = false; R.world.add(b.wheel); } b.v.rotation.order = 'YXZ'; R.world.add(b.v); if (typeof smokeColumn === 'function') { b.smoke = smokeColumn(x + Math.cos(b.h) * 0.8, z + Math.sin(b.h) * 0.8, 1.5, 6.5, { color: '#3a3a40', dense: 0.7 }); if (b.smoke && !b.smoke.parent) R.world.add(b.smoke); } }
  const q = Math.min(1, b.t / 0.35), e = 1 - Math.pow(1 - q, 3); b.v.position.set(x, 0.05 + 0.24 * Math.sin(q * Math.PI) + 0.06 * e, z); b.v.rotation.set(0.24 * e, Math.PI / 2 - b.h, 0.13 * e);
  const r = b.roll; if (b.wheel && r.v > 0.05) { r.v *= Math.pow(0.42, dt); r.vy -= 12 * dt; r.y += r.vy * dt; if (r.y < 0.26) { r.y = 0.26; r.vy = Math.abs(r.vy) > 1 ? -r.vy * 0.45 : 0; } const nx = r.x + Math.cos(r.a) * r.v * dt, nz = r.z + Math.sin(r.a) * r.v * dt; if (landD(nx, nz) < -0.3) { r.x = nx; r.z = nz; } else r.v = 0; r.r += r.v * dt * 4; r.lie = r.v < 0.7 ? Math.min(1, (r.lie || 0) + dt * 2) : 0; b.wheel.position.set(r.x, mix(r.y, 0.13, r.lie || 0), r.z); b.wheel.rotation.set(r.r, Math.PI / 2 - r.a, (r.lie || 0) * 1.5, 'YXZ'); }
}
