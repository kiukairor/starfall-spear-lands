// Exploring: how you look at the world (over the shoulder, first person), who lives in it and what they notice,
// and the places worth finding.

// ---------- Looking around ----------

const VIEW_KEY = 'starfall.view', LOOK_KEY = 'starfall.look';
const LOOK = { tilt: -0.02, len: 2.6, bob: 0, crouch: 0, locked: false, skipPause: 0, speed: Number(localStorage.getItem(LOOK_KEY)) || 1, kickUp: 0, side: 0.5, hand: 1, handT: 0, rise: 0, aimX: 0, aimY: 0, over: false };
const lookMode = () => (R.cam.mode === 'shoulder' || R.cam.mode === 'first') && !G.kart && !CV.cam;
const firstPerson = () => R.cam.mode === 'first' && !footballOn() && !G.kart && !G.cine && !CV.cam; // where a scene has a camera of its own, you are in the picture
const focusing = () => (input.dragging || glassUp()) && lookMode() && !screenOpen() && !G.cine; // right button held: look closer, aim steadier, walk slower
const screenOpen = () => G.paused || G.modal || G.shopZone || G.arsenal || G.journal || G.starMap || G.dialogue || G.warping || !G.running || G.title || G.flight && !G.flight.inside;

function setView(mode, say = true) {
  R.cam.mode = CAMERA_MODES[mode] ? mode : 'shoulder';
  localStorage.setItem(VIEW_KEY, R.cam.mode);
  R.cam.ready = false;
  if (!lookMode() && document.pointerLockElement) { LOOK.skipPause = performance.now(); LOOK.letGo = true; document.exitPointerLock(); }
  if (!lookMode()) LOOK.want = LOOK.want && G.running;
  if (say) toast(CAMERA_MODES[R.cam.mode].label);
  const b = $('pause-view'); if (b) b.textContent = `View: ${CAMERA_MODES[R.cam.mode].label}`;
}

function turnView(dx, dy) {
  const k = 0.0023 * LOOK.speed * (R.camera.fov / 62); if (dx || dy) LOOK.handAt = G.time; // whoever turns the view has it: nothing that helps pulls against a hand (js/watch.js, js/guide.js)
  R.cam.yaw += dx * k;
  LOOK.tilt = clamp(LOOK.tilt - dy * k, -1.1, R.cam.mode === 'first' ? 1.1 : 0.7);
}

// While you play, the browser captures the mouse: it has no edge to run into. Windows that need a pointer give it
// back and take it again when they close; Esc gives it back and pauses.
const viewCanvas = document.getElementById('game');
const canCapture = () => lookMode() && !screenOpen() && !document.pointerLockElement && !!viewCanvas.requestPointerLock;
function captureMouse() {
  if (!canCapture()) return;
  LOOK.askedAt = performance.now();
  try { const q = viewCanvas.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (err) { /* the mouse still works without the lock */ }
}
window.addEventListener('mousedown', e => {
  if (e.target !== viewCanvas) return;
  if (LOOK.locked && G.dialogue) { advanceDialogue(); return; } // the conversation box cannot be clicked while the mouse is captured
  if (!canCapture()) return;
  // Clicking to take the mouse back is not an attack (unless this browser never captures it).
  if (LOOK.works && G.running && !G.cine) e.stopPropagation();
  LOOK.want = LOOK.clicked = true;
  captureMouse();
}, true);
document.addEventListener('pointerlockerror', () => { LOOK.want = false; if (LOOK.clicked && !LOOK.works) LOOK.never = true; });
document.addEventListener('pointerlockchange', () => {
  const on = document.pointerLockElement === viewCanvas, now = performance.now();
  if (on) { LOOK.works = LOOK.want = true; LOOK.fresh = 2; }
  // The browser keeps Esc for itself while the mouse is captured: treat its release as the pause key.
  if (!on && LOOK.locked && !LOOK.letGo) {
    LOOK.escAt = now; LOOK.want = false;
    if (G.running && !screenOpen() && !G.cine) togglePause(true);
  }
  LOOK.locked = on; LOOK.letGo = false;
  document.body.classList.toggle('mouse-in', on);
});
window.addEventListener('mousemove', e => {
  if (!lookMode() || screenOpen() || G.cine) return;
  if (LOOK.fresh > 0) { LOOK.fresh--; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 60) return; } // some browsers report a jump when the capture starts
  if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return; // now and then a browser reports a wild jump
  turnView(e.movementX, e.movementY);
});
// Called every frame: windows get the pointer, and the game takes it back afterwards.
function releaseMouse() {
  const open = screenOpen() && !G.dialogue;
  if (LOOK.locked && open) { LOOK.skipPause = performance.now(); LOOK.letGo = true; document.exitPointerLock(); }
  else if (LOOK.want && !LOOK.locked && canCapture() && performance.now() - (LOOK.askedAt || 0) > 1500 && performance.now() - LOOK.skipPause > 150 && document.hasFocus()) captureMouse();
  const hint = !LOOK.never && canCapture() && !G.cine && !G.prologue && performance.now() - (LOOK.askedAt || 0) > 400;
  if (hint !== LOOK.hint) { LOOK.hint = hint; $('mouse-hint').classList.toggle('hidden', !hint); }
}

// Where the crosshair points on the ground plan: the nearest enemy along the middle of the view, or a point far ahead.
function updateLookAim() {
  const p = G.player, cx = R.camera.position.x * PX, cy = R.camera.position.z * PX, fx = Math.cos(R.cam.yaw), fy = Math.sin(R.cam.yaw), w = currentWeapon();
  const lead = (p.x - cx) * fx + (p.y - cy) * fy, reach = lead + (isRanged(w) ? w.range : meleeReach(w) + 60);
  let best = null, bt = reach;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const dx = e.x - cx, dy = e.y - cy, t = dx * fx + dy * fy, s = Math.abs(-dx * fy + dy * fx);
    if (t < lead * 0.5 || t > bt || s > e.r + (isRanged(w) ? 6 : 26)) continue;
    bt = t; best = e;
  }
  const t = best ? bt : Math.max(reach, lead + 420);
  AIM.x = best && isRanged(w) ? best.x * 0.5 + (cx + fx * t) * 0.5 : cx + fx * t; AIM.y = best && isRanged(w) ? best.y * 0.5 + (cy + fy * t) * 0.5 : cy + fy * t;
  AIM.sx = window.innerWidth / 2; AIM.sy = window.innerHeight / 2;
  AIM.onGround = true; LOOK.over = !!best;
}

// Moving and facing in the two close views: W/S/A/D move, the mouse turns. Returns the walking direction.
function lookMove(p, busy, dt) {
  const fwd = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0), side = (held('d') ? 1 : 0) - (held('a') ? 1 : 0);
  const turn = (held('arrowright') ? 1 : 0) - (held('arrowleft') ? 1 : 0);
  if (turn) R.cam.yaw += turn * 2.3 * dt;
  const f = cameraForward();
  let mx = f.x * fwd - f.y * side, my = f.y * fwd + f.x * side;
  const len = Math.hypot(mx, my);
  if (len) { mx /= len; my /= len; if (fwd < 0) { mx *= 0.72; my *= 0.72; } }
  if (footballOn()) { const q = LOOK.legs || (LOOK.legs = { x: 0, y: 0 }), k = 1 - Math.exp(-dt * 15); q.x += (mx - q.x) * k; q.y += (my - q.y) * k; if (!len && Math.hypot(q.x, q.y) < 0.04) q.x = q.y = 0; p.angle = fbFace(p.angle, len ? Math.atan2(my, mx) : null, dt); return { mx: q.x, my: q.y }; } LOOK.legs = null; // a body has weight: a tenth of a second to start, to turn and to stop
  const aim = Math.atan2(AIM.y - p.y, AIM.x - p.x), acting = strikeHeld() || p.bufAtk > 0 || p.atkT >= 0 || p.recoil > 0;
  LOOK.fightT = acting ? 1.4 : Math.max(0, (LOOK.fightT || 0) - dt);
  if (busy) { /* a swing keeps its direction */ }
  else if (R.cam.mode === 'first') p.angle = acting ? aim : R.cam.yaw;
  else if (acting || LOOK.fightT > 0 || G.combatT > 0) p.angle = lerpAngle(p.angle, acting ? aim : R.cam.yaw, 1 - Math.pow(acting ? 1e-9 : 1e-5, dt));
  else if (len) p.angle = lerpAngle(p.angle, Math.atan2(my, mx), 1 - Math.pow(1e-4, dt));
  return { mx, my };
}

// The camera sits behind a shoulder, or in the hero's eyes. It never enters rock or walls: it slides in, changes shoulder, or
// looks over the head. Posts and trunks are too thin to matter: it only avoids stopping inside one.
function camHit(x, y, z) { // 0 free, 1 something thin, 2 solid
  if (LAND.layout.cam) { const h = LAND.layout.cam(x, y, z); if (h !== undefined) return h; } // R12 hall: walls, floors and vaults
  if (terrainY(x, z) + 0.22 >= y || (R.roof && caveDist(x, z) < 1.4 && y > hillAt(x, z) + 2.75)) return 2;
  if (G.player.deck === 2 && SMOKE.on && x < SMOKE.x - 8.1 && x > SMOKE.x - 10.9) { const dz = Math.abs(z - SMOKE.z), up = y - hillAt(G.player.x / PX, G.player.y / PX); if (dz < 3.1 && up < 2.1 || Math.abs(dz - 2.1) < 0.62 && up < 6) return 2; } // the boiler and the chimneys of Old Smoke
  const px = x * PX, py = z * PX, cx = Math.floor(px / COLLIDE_CELL), cy = Math.floor(py / COLLIDE_CELL);
  let hit = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) {
    if ((c.tall || y < hillAt(x, z) + 0.9) && dist(px, py, c.x, c.y) < c.r * (c.r > 60 ? 0.95 : 0.7) + 7) { if (c.r > 24) return 2; hit = 1; }
  }
  return hit;
}
function camRay(x, y, z, dx, dy, dz, max) {
  let thin = 0, last = 0, out = -9;
  for (let s = 0.2; s <= max; s += 0.12) {
    const h = camHit(x + dx * s, y + dy * s, z + dz * s);
    if (h === 2) return Math.max(0.15, (thin || s) - 0.28);
    if (h) last = thin = thin || s; else { if (thin) out = s; thin = 0; }
  }
  return thin || max - out < 0.9 ? Math.max(0.15, last - 0.28) : max; // never right behind a pillar either: it would fill the picture
}
function lookCamera(dt) {
  const p = G.player, c = R.cam, rd = R.realDt || dt, ball = footballOn(), first = R.cam.mode === 'first' && !ball, cam = R.camera; if (ball) fbTurnView(rd);
  const yaw = c.yaw, tilt = LOOK.tilt + LOOK.kickUp, fx = Math.cos(yaw), fz = Math.sin(yaw), cp = Math.cos(tilt), sp = Math.sin(tilt);
  LOOK.kickUp *= Math.pow(0.0005, rd);
  LOOK.crouch += ((G.sneak ? 1 : 0) - LOOK.crouch) * Math.min(1, rd * 9);
  const x = p.x / PX, z = p.y / PX, base = hillAt(x, z) + (p.lift || 0) + hopEye(first, rd) - swimSink(p) * (p.dive > 0 ? 1 : 0.92), rolled = clamp(1 - (G.time - (p.dashAt ?? -9)) / 0.42, 0, 1), dip = Math.sin(rolled * Math.PI);
  const sc = (R.hero && R.hero.userData.scale) || 1, eye = (1.62 - 0.42 * LOOK.crouch) * (0.6 + 0.4 * sc);
  let px, py, pz;
  if (first) {
    const run = R.hero.userData.moving ?? 0, ph = R.hero.userData.phase || 0;
    LOOK.bob += (clamp(run, 0, 1) - LOOK.bob) * Math.min(1, rd * 8);
    const by = Math.abs(Math.sin(ph)) * 0.045 * LOOK.bob, bx = Math.sin(ph) * 0.02 * LOOK.bob;
    px = x + fx * 0.06 - fz * bx; pz = z + fz * 0.06 + fx * bx; py = base + eye + by - dip * 0.75;
  } else {
    // Anchor beside the head, then back along the view until something is in the way.
    let side = LOOK.side, big = 0;
    for (const e of G.enemies) if (!e.dead && (e.type.boss || e.warlord)) big = Math.max(big, 1 - dist(e.x, e.y, p.x, p.y) / 900);
    c.frame.big += (big - c.frame.big) * Math.min(1, rd * 2);
    const want = 0.52 * (c.zoom < 0.8 ? 0.9 : 1) * (1 - 0.6 * (LOOK.match || 0)) + c.frame.big * 0.38; // a boss stays in clear view beside you
    LOOK.match = (LOOK.match || 0) + ((ball ? 1 : 0) - (LOOK.match || 0)) * Math.min(1, rd * 2.5); // football: higher, further back and nearly behind the hero, so that you see the ball at your feet, whoever comes, and the goal
    const room = LOOK.room = (LOOK.room || 0) + (Math.max(kilnRoom(), giantRoom()) - (LOOK.room || 0)) * Math.min(1, rd * 1.6); // a dragon as big as a house: further back and lower, so that his head is in the picture
    const over = LOOK.aloft = (LOOK.aloft || 0) + ((p.deck === 2 && SMOKE.on ? clamp((-2.6 - x + SMOKE.x) / 2.4, 0, 1) * clamp(Math.cos(yaw) * 2, 0, 1) : 0) - (LOOK.aloft || 0)) * Math.min(1, rd * 3); // Old Smoke: with the boiler behind you the camera looks over it, between the chimneys
    LOOK.calm = (LOOK.calm || 0) + ((G.combatT > 0 || c.frame.big > 0.05 || LOOK.match > 0.05 ? 0 : 1) - (LOOK.calm || 0)) * Math.min(1, rd * 1.4); // mood: nobody after you, then the hero is small and the land is large
    const dMax = (2.75 + 0.6 * LOOK.calm) * c.zoom + c.frame.big * 2.1 + (p.dashT > 0 ? 0.3 : 0) + LOOK.match * 2.9 + room * 2.6 - over * 0.7, ay = base + eye + 0.16 - dip * 0.35 + LOOK.match * 1.25 - room * 0.45 + over * 1.75;
    const probe = h => {
      let free = want;
      for (let s = 0.1; s <= want + 0.25; s += 0.07) if (camHit(x - fz * s * h, base + eye, z + fx * s * h)) { free = Math.max(0, s - 0.3); break; }
      return { free, d: camRay(x - fz * free * h, ay, z + fx * free * h, -fx * cp, -sp, -fz * cp, dMax) };
    };
    // The right shoulder, unless a wall leaves no room there and the left one has it.
    let at = probe(LOOK.hand);
    LOOK.handT = Math.max(0, LOOK.handT - rd);
    if (!LOOK.handT) {
      if (at.d < 1.6 || at.free < want * 0.4) { const o = probe(-LOOK.hand); if (o.d > at.d + 0.6 || (o.free > at.free + 0.25 && o.d > at.d - 0.2)) { LOOK.hand *= -1; LOOK.handT = 0.7; at = o; } }
      else if (LOOK.hand < 0) { const o = probe(1); if (o.d > dMax - 0.2 && o.free > want - 0.05) { LOOK.hand = 1; LOOK.handT = 0.7; at = o; } }
    }
    const goal = at.free * LOOK.hand;
    LOOK.side = side += (goal - side) * Math.min(1, rd * (at.free < Math.abs(side) ? 16 : 5));
    const ax = x - fz * side, az = z + fx * side;
    // A cliff right beside the lens would fill half the picture: come closer to the hero, slowly, where it is further away. In a gorge, rock on both sides, that would not help.
    let clear = dMax, slot = false; const lat = LOOK.tight > 0 ? 1.25 : 0.95;
    for (let s = 2.1; s <= dMax; s += 0.2) { const hx = ax - fx * cp * s, hz = az - fz * cp * s, hy = ay - sp * s - 0.35, r = terrainY(hx - fz * lat, hz + fx * lat) > hy, l = terrainY(hx + fz * lat, hz - fx * lat) > hy; if (r && l) slot = true; else if (r || l) { clear = s; break; } }
    LOOK.rock = clear < dMax ? (c.ready ? LOOK.rock || 0 : 1) + rd : 0; if (!c.ready) LOOK.tight = 0; if (LOOK.rock > 0.2) { clear = LOOK.tightAt = LOOK.tight > 0 ? Math.min(LOOK.tightAt, clear) : clear; LOOK.tight = 5; } else if ((LOOK.tight = Math.max(0, (LOOK.tight || 0) - (slot ? 0 : rd))) > 0) clear = Math.min(dMax, LOOK.tightAt); else clear = dMax; // having come closer it stays there until the rock has been behind for five seconds: no going to and fro
    LOOK.clear = LOOK.clear === undefined || !c.ready ? clear : LOOK.clear + (clear - LOOK.clear) * Math.min(1, rd * (clear < LOOK.clear ? 2.2 : 0.6));
    const d = Math.min(at.d, LOOK.clear);
    LOOK.len = d < LOOK.len ? d + (LOOK.len - d) * Math.pow(1e-9, rd) : LOOK.len + (d - LOOK.len) * Math.min(1, rd * 5);
    // Back against a wall: look over the head instead of through it.
    let up = clamp((1.45 - LOOK.len) / 0.9, 0, 1) * 0.72;
    while (up > 0.05 && camHit(ax - fx * cp * LOOK.len, ay + up + 0.1, az - fz * cp * LOOK.len)) up -= 0.12;
    LOOK.rise += (Math.max(0, up) - LOOK.rise) * Math.min(1, rd * 9);
    px = ax - fx * cp * LOOK.len; py = ay - sp * LOOK.len + LOOK.rise; pz = az - fz * cp * LOOK.len;
  }
  if (p.depth > SWIM_DEPTH) { cam.position.set(px, py, pz); dvCamera(cam); py = cam.position.y; }
  if (!c.ready) { c.pos.set(px, py, pz); c.ready = true; LOOK.sy = py; }
  if (!Number.isFinite(LOOK.sy)) LOOK.sy = py; // the camera of a car says ready too, without setting this height: who changed to the shoulder view at the wheel got out into a black picture (found by Night)
  LOOK.sy += (py - LOOK.sy) * Math.min(1, rd * 22);
  cam.position.set(px, first || Math.abs(py - LOOK.sy) > 0.5 ? (LOOK.sy = py) : LOOK.sy, pz);
  c.pos.copy(cam.position);
  const k = R.kick, back = Math.pow(0.0006, rd);
  cam.position.x += k.x * 0.45; cam.position.z += k.z * 0.45;
  k.x *= back; k.z *= back;
  let roll = first ? -Math.sin((R.hero.userData.phase || 0)) * 0.004 * LOOK.bob : 0, jy = 0, jx = 0;
  if (R.shake > 0) {
    const t = performance.now() / 1000, a = Math.min(1, R.shake / 22) ** 1.35;
    jx = wobble(t, 1) * a * 0.035; jy = wobble(t, 5) * a * 0.035; roll += wobble(t, 9) * a * 0.03;
    R.shake = Math.max(0, R.shake - rd * 26);
  }
  if (R.zoomPunch > 0) R.zoomPunch = Math.max(0, R.zoomPunch - R.realDt * 2.2);
  const a = yaw + jx, b = tilt + jy + (first ? 0 : (LOOK.room || 0) * 0.085 - (LOOK.match || 0) * 0.17 - (LOOK.aloft || 0) * 0.27);
  c.look.set(cam.position.x + Math.cos(a) * Math.cos(b), cam.position.y + Math.sin(b), cam.position.z + Math.sin(a) * Math.cos(b));
  cam.lookAt(c.look);
  if (roll) cam.rotateZ(roll);
  const fov = (first ? 74 : 62 + (LOOK.room || 0) * 9) + (p.dashT > 0 ? 7 : 0) - (G.focusT > 0 ? 5 : 0) - (R.zoomPunch || 0) * 5 - (glassUp() ? (first ? 74 : 62) - 21 : focusing() ? (isRanged(currentWeapon()) ? 26 : 16) : 0); // the spyglass sees a third
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, rd * 10); cam.updateProjectionMatrix(); }
  R.hero.visible = R.hero.visible && (first || LOOK.len > 0.62 || LOOK.rise > 0.45);
}

// In first person the hero's body steps aside for the hands in js/viewmodel.js.
function dressFirstPerson() {
  const first = firstPerson() && !G.dialogue && !G.kart && !G.title && !(G.cine) && G.player && !G.flight;
  if (!first || !R.hero) {
    hideViewModel(); // a voice on the radio leaves the lens where it is, behind your eyes: without this you saw your own head from inside. It is there again as soon as the lens has gone out to whoever speaks.
    if (R.hero && G.dialogue && firstPerson() && !G.title && !G.flight) { const c = R.camera.position, h = R.hero.position; if (Math.hypot(c.x - h.x, c.z - h.z) < 0.6 && c.y - h.y < 2.4) R.hero.visible = false; }
    return;
  }
  if (R.aria) R.aria.visible = false;
  R.hero.visible = false;
  if (underWater() || matchOn() || R.handsFree) hideViewModel(); else updateViewModel(G.player, currentWeapon()); // hands free for swimming, for football and for the moon
}

// ---------- Quiet and noise ----------

function updateNoise(dt, moving) {
  const p = G.player;
  let r = p.dashT > 0 ? 8.5 : moving ? (G.sneak ? 1.3 : 5.5) : 0.6;
  if (p.atkT >= 0 && p.atkT < 0.1) r = Math.max(r, isRanged(currentWeapon()) ? 21 : 9);
  if (G.kart) r = 14;
  G.noise = r * PX;
  // A trail of footsteps that hunters can follow round corners.
  const t = G.crumbs, l = t[t.length - 1];
  if (!l || dist(l.x, l.y, p.x, p.y) > 46) { t.push({ x: p.x, y: p.y }); if (t.length > 60) t.shift(); }
}
function toggleSneak(on = !G.sneak) {
  G.sneak = on;
  document.body.classList.toggle('sneaking', !!on);
}

// ---------- Who is out there ----------

const PACK_BACK = 1000; // seconds of play before a beaten pack is replaced (elites never are)
function planPacks(planet) {
  const L = LAYOUTS[planet.id], rnd = seededRandom(planet.id.length * 71 + 9), out = [];
  if (L.packs) L.packs.forEach((q, i) => out.push({ id: `${planet.id}${i}`, zone: q[0], kind: q[1], x: q[2] * PX, y: q[3] * PX, types: q[4], to: q[5] !== undefined ? { x: q[5] * PX, y: q[6] * PX } : null }));
  else for (const z of G.zones) {
    if (z.outpost) continue;
    const arena = MAIN_QUEST.filter(s => s.type === 'boss' && s.zone === z.id).map(s => [z.cx + s.dx, z.cy + s.dy]), inZ = (x, y) => zoneAt(x * PX, y * PX) === z;
    const sites = [];
    for (const r of L.rooms) if (inZ(r[0], r[1]) && !arena.some(a => dist(a[0], a[1], r[0] * PX, r[1] * PX) < 400)) { sites.push([r[0], r[1]]); if (r[2] > 14) sites.push([r[0] - r[2] * 0.6, r[1] + 5], [r[0] + r[2] * 0.6, r[1] - 6]); }
    for (const p of L.paths) { const k = 1 + 2 * Math.floor((p.length - 1) / 4); if (inZ(p[k], p[k + 1])) sites.push([p[k], p[k + 1]]); }
    const kinds = ['patrol', 'sleep', 'elite', 'sentry', 'ambush'], pool = z.enemies.length ? z.enemies : z.night;
    let n = 0;
    for (const [x, y] of sites) {
      if (n >= 5 || out.some(o => dist(o.x, o.y, x * PX, y * PX) < 520) || arena.some(a => dist(a[0], a[1], x * PX, y * PX) < 640)) continue;
      const kind = kinds[n % 5], a = pool[Math.floor(rnd() * pool.length)], b = pool[Math.floor(rnd() * pool.length)];
      out.push({ id: `${z.id}${n}`, zone: z.id, kind, x: x * PX, y: y * PX, types: kind === 'elite' ? [a] : kind === 'sentry' ? [b] : [a, b], to: null });
      n++;
    }
  }
  for (const q of out) { const o = { x: q.x, y: q.y, r: 40 }; keepOnLand(o, 40); q.x = o.x; q.y = o.y; q.members = null; q.z = ZONE_BY_ID[q.zone]; }
  return out;
}

const packCleared = q => { const c = G.prog.cleared[q.id]; return c !== undefined && (q.kind === 'elite' || (G.prog.playTime || 0) - c < PACK_BACK); };
function freeSpot(x, y, spread, r = 26) {
  for (let i = 0; i < 24; i++) {
    const a = rand(0, TAU), d = rand(0, spread) + (i > 12 ? 30 : 0), o = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r };
    keepOnLand(o, r);
    if (!blockedAt(o.x, o.y, r) && waterDepthAt(o.x, o.y) < 0.3) return o;
  }
  return null;
}
function makeHunter(typeId, z, x, y, elite = false, extra = {}) {
  const type = ENEMY_TYPES[typeId], e = makeEnemy(type, z, x, y, { spawnT: 0, ...extra });
  e.hp = e.maxHp = Math.round(e.maxHp * (elite ? 2.9 : 1.55));
  e.damage = Math.round(e.damage * (elite ? 1.45 : 1.25));
  e.gold *= elite ? 8 : 2.6;
  if (elite) { e.elite = true; e.guardT = Infinity; e.label = `${type.name} · veteran`; e.labelColor = '#ffc46a'; }
  return e;
}
function wakePack(q) {
  const night = !G.planet.alwaysNight && isNight() && q.z.night.length && q.kind !== 'elite' && Number(q.id.match(/\d+$/)[0]) % 2 === 1;
  const types = night ? q.types.map(() => pick(q.z.night)) : q.types;
  q.members = [];
  types.forEach((t, i) => {
    const s = freeSpot(q.x, q.y, i ? 70 : 12);
    if (!s) return;
    const e = makeHunter(t, q.z, s.x, s.y, q.kind === 'elite');
    Object.assign(e, { pack: q, hx: s.x, hy: s.y, leg: 0, waitT: rand(0, 2), alert: 0, aware: false, face: rand(0, TAU), face0: 0, turnSeed: rand(0, 9) });
    if (q.kind === 'sentry' || q.kind === 'elite' || q.kind === 'ambush') { // face the way people come
      let best = 0, bd = 0;
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; let d = 0; while (d < 500 && !blockedAt(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 4, true)) d += 40; if (d > bd) { bd = d; best = a; } }
      e.face = best;
    }
    e.face0 = e.face;
    q.members.push(e);
    G.enemies.push(e);
  });
}

function updateSpawning(dt) {
  G.spawnT -= dt;
  if (G.spawnT > 0) return;
  G.spawnT = 0.3;
  const p = G.player, here = zoneAt(p.x, p.y), boss = G.enemies.some(e => e.storyBoss);
  if (G.prologue || onRoad() || peacefulWorld()) return; // who comes at the convoy is decided in js/raiders.js
  for (const q of G.packs) {
    const d = dist(p.x, p.y, q.x, q.y);
    if (q.members) {
      if (q.members.every(e => e.dead)) { G.prog.cleared[q.id] = G.prog.playTime || 0; q.members = null; saveGame(); }
      else if (d > 3400 && !q.members.some(e => e.aware)) { for (const e of q.members) e.dead = true; q.members = null; }
    } else if (!boss && d < 2300 && !packCleared(q) && !(G.prog.owned[q.zone] && q.kind === 'ambush') && (d > 900 || !clearLine(p.x, p.y, q.x, q.y))) {
      if (d > 1100 && !bodiesReady(q.types.concat(isNight() ? q.z.night : [])) && (q.sleepT = (q.sleepT || 0) + 0.3) < 14) continue; // it sleeps on until the workers have made its bodies: made in a frame, one body costs half a second
      wakePack(q);
    }
  }
  for (const entry of G.prog.thieves) { // infiltrators who still hold one of your weapons
    const z = ZONE_BY_ID[entry.zone];
    if (z.planet === G.planet.id && distToZone(z, p.x, p.y) < 500 && !G.enemies.some(e => e.thiefEntry === entry)) spawnEnemy('infiltrator', z, { carryWeapon: entry.weapon, thiefEntry: entry, label: 'Infiltrator', labelColor: '#c08aff' });
  }
  if (G.raid && distToZone(G.raid.zone, p.x, p.y) < 500) spawnRaiders(G.raid.zone);
  // The story asks for enemies here and none are left nearby: a hunting party comes for you.
  const types = !boss && !G.raid && storyNeedsEnemies(here) ? storyEnemyTypes(here) || (here.enemies.length ? here.enemies : here.night) : null;
  if (types && !here.outpost && !G.enemies.some(e => !e.dead && e.zone === here.id && dist(e.x, e.y, p.x, p.y) < 1000)) {
    G.partyT = (G.partyT ?? 5) - 0.3;
    if (G.partyT <= 0 && !bodiesReady(types) && (G.partyWait = (G.partyWait || 0) + 0.3) < 14) G.partyT = 0.3;
    if (G.partyT <= 0) {
      G.partyWait = 0;
      G.partyT = 9;
      for (let n = 0, made = 0; n < 40 && made < 2; n++) {
        const a = rand(0, TAU), d = rand(420, 760), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (!walkable(x, y, 30) || blockedAt(x, y, 26) || zoneAt(x, y) !== here || (n < 25 && clearLine(p.x, p.y, x, y))) continue;
        const e = makeHunter(pick(types), here, x, y);
        e.pack = { id: 'party', kind: 'hunt', x, y, z: here, zone: here.id, members: [e] };
        Object.assign(e, { hx: x, hy: y, alert: 1, aware: true, lostT: 0, face0: 0, turnSeed: 0, leg: 0, waitT: 0 });
        G.enemies.push(e); made++;
      }
    }
  } else G.partyT = Math.min(G.partyT ?? 5, 5);
  G.enemies = G.enemies.filter(e => e.storyBoss || e.pack || e.raider || distToZone(ZONE_BY_ID[e.zone], p.x, p.y) < 1200);
}

function spawnPoint(z, minDist = 380, near = null) {
  const p = G.player;
  for (let tries = 0; tries < 90; tries++) {
    const x = near ? near.x + rand(-230, 230) : rand(z.x0 + 60, z.x0 + ZS - 60), y = near ? near.y + rand(-230, 230) : rand(z.y0 + 60, z.y0 + ZS - 60);
    if (dist(x, y, p.x, p.y) < (tries > 60 ? minDist * 0.5 : minDist) || !walkable(x, y, 30) || blockedAt(x, y, 24)) continue;
    return { x, y };
  }
  return null;
}

// Eyes and ears. An enemy fills up with suspicion, turns to look, then knows. Returns true once it is hunting you.
function noticePlayer(e, dt, dx, dy, d) {
  const q = e.pack, p = G.player;
  if (e.aware) {
    e.losT = (e.losT || 0) - dt;
    if (e.losT <= 0) { e.losT = 0.22; e.los = d < 1500 && clearLine(e.x, e.y, p.x, p.y); e.gap = e.los && !e.type.fly && !walkLine(e.x, e.y, p.x, p.y); if (!e.los || e.gap) e.crumb = lastSeenCrumb(e, e.gap); }
    e.lostT = e.los && d < 1150 && !(e.gap && !e.crumb && !e.type.ranged) ? 0 : (e.lostT || 0) + dt;
    if (e.lostT > 9 || d > 2000) { e.aware = false; e.alert = 0.3; e.lostT = 0; e.crumb = null; if (d < 1200) noticed(e, 0.2); }
    return true;
  }
  if (d > 1000) { e.alert = Math.max(0, e.alert - dt * 0.2); return false; }
  e.losT = (e.losT || 0) - dt;
  if (e.losT <= 0) { e.losT = 0.18 + Math.random() * 0.1; e.los = clearLine(e.x, e.y, p.x, p.y); }
  let gain = 0;
  const range = (q.kind === 'sentry' ? 720 : 560) * (G.sneak ? 0.55 : 1) * (isNight() && !e.type.night ? 0.75 : 1);
  if (e.los && q.kind !== 'sleep' && d < range && angleDiff(e.face, Math.atan2(dy, dx)) < 1.05) gain = 0.6 + 2.6 * (1 - d / range) ** 1.2;
  const heard = d < G.noise * (e.los ? 1 : 0.6) * (q.kind === 'sleep' ? 0.62 : 1);
  if (heard) { gain = Math.max(gain, q.kind === 'sleep' ? 2.2 : 1.8); e.ix = p.x; e.iy = p.y; }
  if (q.kind === 'ambush' && e.los && d < 300) gain = 9;
  if (d < e.r + p.r + 26 && !G.sneak) gain = 9;
  if (gain) { if (e.alert < 0.25 && e.alert + gain * dt >= 0.25) { noticed(e, 0.5); sfx('ui', 0.4); } e.alert += gain * dt; e.calmT = 1.6; if (e.los) { e.ix = p.x; e.iy = p.y; } }
  else if ((e.calmT = (e.calmT || 0) - dt) <= 0) e.alert = Math.max(0, e.alert - dt * 0.3);
  if (e.alert >= 1) { alarm(e); return true; }
  return false;
}
function lastSeenCrumb(e, gap) { for (let i = G.crumbs.length - 1; i >= 0; i--) { const c = G.crumbs[i]; if (dist(c.x, c.y, e.x, e.y) < 1300 && walkLine(e.x, e.y, c.x, c.y)) return c; } return gap ? null : e.crumb || null; }
// It has seen you: no sign in the air. The head snaps round, the eyes light up, one sharp sound. With k below 1: it has only heard something,
// or gives up; then the eyes glimmer for a moment and nothing else happens.
function noticed(e, k = 1) {
  if (k === 1) { e.face = Math.atan2(G.player.y - e.y, G.player.x - e.x); e.lean = 0; } const h = (e.type.fly || 0) + bodyHeight(e) * 0.9, a = e.face;
  R.flashes.push({ x: e.x + Math.cos(a) * e.r * 0.6, y: e.y + Math.sin(a) * e.r * 0.6, life: 0.14 + 0.1 * k, color: k < 1 ? '#c8b48a' : e.type.robot ? '#ff5a3a' : '#ffb27a', h, size: 0.4 + 0.5 * k });
}
function alarm(e, quiet = false) {
  if (e.aware) return;
  const first = !G.enemies.some(o => o.aware && !o.dead);
  e.aware = true; e.alert = 1; e.los = true; e.lostT = 0; e.atkCd = Math.max(e.atkCd, 0.35);
  if (!quiet) { noticed(e); sfx('tell', first ? 1 : 0.4); }
  // It calls the others in its group.
  if (e.pack.members) for (const o of e.pack.members) if (o !== e && !o.dead && !o.aware && dist(o.x, o.y, e.x, e.y) < 800) { o.alert = Math.max(o.alert, 0.7); o.ix = G.player.x; o.iy = G.player.y; o.calmT = 3; o.called = true; }
  if (e.pack.kind === 'ambush') lesson('ambush', 'Ambush! Give yourself room, then pick them apart', 4);
}

// What it does while it does not know about you.
function idleLife(e, dt) {
  const q = e.pack, go = (x, y, k) => { const d = dist(e.x, e.y, x, y) || 1; return d < 14 ? null : { mx: (x - e.x) / d * k, my: (y - e.y) / d * k }; };
  if (e.called) { e.alert += dt * 0.9; if (e.alert >= 1) { e.called = false; alarm(e, true); } }
  if (e.alert > 0.25) { // looks towards what it noticed, then goes to see
    if (e.ix === undefined) { e.ix = G.player.x; e.iy = G.player.y; } // woken by a blow, never saw you: without a place to look at it had no direction and nobody could see it
    const a = Math.atan2(e.iy - e.y, e.ix - e.x);
    e.face = lerpAngle(e.face, a, 1 - Math.pow(0.02, dt));
    return e.alert > 0.5 && q.kind !== 'sleep' && q.kind !== 'ambush' ? go(e.ix, e.iy, 0.3) || { mx: 0, my: 0 } : { mx: 0, my: 0 };
  }
  if (q.kind === 'patrol') {
    const b = q.to || { x: q.x + Math.cos(e.turnSeed) * 150, y: q.y + Math.sin(e.turnSeed) * 150 }, i = q.members ? q.members.indexOf(e) : 0;
    if (e.waitT > 0) { e.waitT -= dt; e.face += Math.sin(G.time * 0.9 + e.turnSeed) * 0.4 * dt; return { mx: 0, my: 0 }; }
    const t = e.leg ? { x: e.hx, y: e.hy } : { x: b.x + i * 34, y: b.y + i * 26 }, m = go(t.x, t.y, 0.36);
    e.legT = (e.legT || 0) + dt;
    if (!m || e.legT > 14) { e.leg ^= 1; e.legT = 0; e.waitT = rand(1.6, 3.4); return { mx: 0, my: 0 }; }
    return m;
  }
  const home = dist(e.x, e.y, e.hx, e.hy) > 40 ? go(e.hx, e.hy, 0.45) : null;
  if (home) { e.homeT = (e.homeT || 0) + dt; if (e.homeT < 20) return home; e.hx = e.x; e.hy = e.y; }
  e.homeT = 0;
  if (q.kind === 'sleep') { if (Math.random() < dt * 0.35 && dist(e.x, e.y, G.player.x, G.player.y) < 900) puff(e.x, e.y, '#9aa4ac', bodyHeight(e) * 0.8); }
  else e.face = lerpAngle(e.face, e.face0 + Math.sin(G.time * 0.45 + e.turnSeed) * (q.kind === 'ambush' ? 0.25 : 0.95), 1 - Math.pow(0.05, dt));
  return { mx: 0, my: 0 };
}

// A blow it did not see coming.
function sneakBonus(e) {
  if (!e.pack || e.aware || e.type.boss) return 1;
  slowMotion(0.35, 0.35);
  sfx('crit', 0.9);
  G.prog.sneaks = (G.prog.sneaks || 0) + 1;
  alarm(e, true);
  return e.elite ? 2.2 : 3;
}

// ---------- Places worth finding ----------

const PLACE_ICON = { shrine: 'Shrine', log: 'Recording', cache: 'Cache', vista: 'Lookout', rest: 'Shelter' };
const zoneFound = z => z.places.filter(q => G.prog.found[q.id]).length;
const placesLeft = z => z.places.length - zoneFound(z);
function updatePlaces() {
  const p = G.player;
  G.nearPlace = null;
  if (G.prologue || G.cine) return;
  for (const z of G.zones) for (const q of z.places) {
    const d = dist(p.x, p.y, q.x, q.y);
    if (d > 200) continue;
    if (!G.prog.found[q.id] && d < 165 && !blightHour() && !(onRoad() && (roadBusy() || !stepPast('k_run'))) && !G.enemies.some(e => e.aware && !e.dead && dist(e.x, e.y, p.x, p.y) < 700)) findPlace(z, q);
    if (d < 165) storyOnPlace(q);
    if (d < 100 && ((q.kind === 'cache' && !G.prog.opened[q.id]) || q.kind === 'rest')) G.nearPlace = q;
  }
  nearEcho();
  updateLetters();
}
// From the first whistle to the last word in the grove nobody points at a box in the grass: it is still there afterwards.
function blightHour() { const Q = GREEN.Q; return G.planet.id === 'verdant' && !!Q && Q.part !== 'wait' && currentStep().id === 'v_queen'; }
function findPlace(z, q) {
  const prog = G.prog;
  prog.found[q.id] = 1;
  let gain = '';
  if (q.kind === 'shrine') { prog.vigor = (prog.vigor || 0) + 5; G.player.hp = maxHp(); gain = '+5 health, for good'; burst(q.x, q.y, '#ffe0a0', 26, 1.4); }
  else if (q.kind === 'log') { const g = 20 + z.tier * 15; prog.gold += g; gain = `+${g} credits`; }
  else if (q.kind === 'vista') { revealMap(q.x / PX, q.y / PX, 46); gain = 'Map of the land around you'; }
  else if (q.kind === 'cache') gain = `Press ${K('e')} to open it`;
  else gain = `Press ${K('e')} to rest`;
  placeCard(PLACE_ICON[q.kind], q.name, q.text, gain);
  sfx('quest');
  const left = placesLeft(z);
  if (!left && !z.closed && !prog.owned[z.id]) setTimeout(() => { if (G.running && !prog.owned[z.id]) conquerZone(z); }, 3800);
  else saveGame();
}
function placeCard(kind, name, text, gain, n = 0) {
  if (n < 20 && (!$('did').classList.contains('hidden') || performance.now() < CARD.until)) { setTimeout(() => { if (G.running) placeCard(kind, name, text, gain, n + 1); }, 400); return; } // one large word at a time: first "Done" or the name card, then the place
  const el = $('place-card');
  el.innerHTML = '';
  for (const [c, t] of [['pc-kind', kind], ['pc-name', name], ['pc-text', text], ['pc-gain', gain]]) { const d = document.createElement('div'); d.className = c; d.textContent = t; el.appendChild(d); }
  el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(placeCard.t); placeCard.t = setTimeout(() => el.classList.remove('show'), 7000);
}
function usePlace(q) {
  const prog = G.prog, p = G.player;
  if (q.kind === 'echo') { startEcho(q.echo); return; }
  if (q.kind === 'odd') { q.use(); return; }
  if (q.kind === 'cache') {
    prog.opened[q.id] = 1;
    sfx('chest'); shakeCamera(4);
    burst(q.x, q.y, '#ffd98a', 30, 0.8);
    dropGold(q.x, q.y, q.gold || 60);
    for (let i = 0; i < (q.potion || 0); i++) dropPickup('potion', q.x, q.y);
    if (q.weapon && !prog.weapons.includes(q.weapon)) dropPickup('weapon', q.x, q.y, 0, q.weapon);
    saveGame();
  } else if (q.kind === 'rest') {
    p.hp = maxHp(); prog.rest = { planet: G.planet.id, id: q.id };
    prog.potions = Math.max(prog.potions, 2);
    sfx('heal'); burst(q.x, q.y, '#ffb45e', 20, 0.8);
    toast('Rested. If you fall close to here, you wake up here.', '#ffd98a');
    saveGame();
  }
}
function restSpot() {
  const r = G.prog.rest;
  if (!r || r.planet !== G.planet.id) return null;
  const q = G.zones.flatMap(z => z.places).find(o => o.id === r.id);
  return q && freeSpot(q.x, q.y + 60, 30, 18);
}

// ---------- What the places look like ----------

function makePlaceModel(q) {
  const g = new THREE.Group(), planet = G.planet.id, D = DECOR_DEFS;
  const decor = (kind, x, z, s = 1, ry = 0) => { const def = D[kitKind(kind, q.x, q.z || q.y)]; if (!def) return null; const h = new THREE.Group(); for (const p of def.parts) { const m = new THREE.Mesh(p.geometry, kind === 'tent' ? ashen(p.material, kind) : p.material); m.castShadow = def.shadow !== false; m.receiveShadow = true; h.add(m); } h.position.set(x, 0, z); h.scale.setScalar(s); h.rotation.y = ry; g.add(h); return h; };
  const stone = scanMaterial(shadeHex(ROCK_COL[planet], 0.05), 'stone', 2.2, { roughness: 0.95 }), dark = scanMaterial(shadeHex(ROCK_COL[planet], -0.28), 'stone', 1.6, { roughness: 0.9 });
  if (planet === 'glacius') return g; // R12: the Hall has built them all (js/hallbuild.js)
  if (q.id === 'g_ledge') { // ice, grown into pipes by the wind, tall in the middle
    const ice = new THREE.MeshStandardMaterial({ color: '#9fd4ea', roughness: 0.12, metalness: 0, emissive: '#1c5a80', emissiveIntensity: 0.35, flatShading: true }), pipes = new THREE.Group(), rnd = seededRandom(11);
    for (let i = 0; i < 26; i++) { const a = -1.45 + i / 25 * 2.9, ring = i % 3, k = Math.cos(a), h = 0.8 + 2.9 * Math.pow(Math.max(0, k), 1.3) * (0.75 + rnd() * 0.4) - ring * 0.35, r = 0.12 + rnd() * 0.11; const m = mesh(track(new THREE.CylinderGeometry(r * (0.75 + rnd() * 0.2), r * 1.25, h, 6)), ice, Math.sin(a) * (2.1 + ring * 0.3), h / 2 - 0.05, 1.3 - k * (2.1 + ring * 0.3), pipes); m.rotation.set((rnd() - 0.5) * 0.1, rnd() * 3, (rnd() - 0.5) * 0.1 - Math.sin(a) * 0.08); m.castShadow = m.receiveShadow = true; }
    g.add(packParts(pipes)); g.userData.light = glow('#9fe0ff', 2.6, 0, 1.2, -0.6, g, 0.4); g.rotation.y = -0.9;
    return g;
  }
  if (q.id === 'n_name' || q.id === 'n_tree') return g; // js/case.js and js/smallcases.js build these
  if (q.id === 'k_tent') return makeRoadTent(g); // js/longroad.js
  if (q.id === 'p_star') return makePedestals(g);
  if (q.id === 'p_egg') return makeEgg(g);
  if (q.kind === 'shrine') {
    // A ring of leaning stones around one that hums.
    const ring = new THREE.Group();
    for (let i = 0; i < 7; i++) { if (i === 5) continue; const a = i / 7 * TAU + 0.4, h = 0.7 + (i * 37 % 10) / 10 * 1.1; const m = mesh(geo('stone' + i, () => stoneBox(0.42, 1, 0.26, 0.07, 60 + i)), stone, Math.cos(a) * 2.1, h * 0.45, Math.sin(a) * 2.1, ring); m.scale.y = h; m.rotation.set(Math.sin(a) * 0.14, -a, Math.cos(a) * -0.14); }
    const c = mesh(geo('stone-main', () => stoneBox(0.62, 2.1, 0.42, 0.08, 71)), dark, 0, 1, 0, ring); c.rotation.y = 0.4; g.add(packParts(ring));
    g.userData.light = glow('#ffd9a0', 1.9, 0, 1.45, 0.05, g, 0.5);
    const r = new THREE.Mesh(geo('shrine-mark', () => new THREE.TorusGeometry(0.17, 0.018, 6, 28)), mat('#ffe2b0', { basic: true })); r.position.set(0.1, 1.45, 0.24); r.rotation.y = 0.4; g.add(r); g.userData.mark = r;
  } else if (q.kind === 'cache') {
    const wood = mat('#6b4a2e', { rough: 0.85, tex: 'bark' }), iron = metalMat('#6f6a60', 0.45);
    mesh(box(0.95, 0.42, 0.55), wood, 0, 0.23, 0, g);
    const lid = pivot(0, 0.44, -0.27, g); const l = mesh(geo('chest-lid', () => { const c = new THREE.CylinderGeometry(0.28, 0.28, 0.95, 12, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); return c; }), wood, 0, 0, 0.27, lid); l.rotation.x = -Math.PI / 2 * 0; l.scale.y = 1;
    for (const x of [-0.38, 0.38]) { mesh(box(0.07, 0.44, 0.58), iron, x, 0.23, 0, g); const b = mesh(geo('chest-band', () => { const c = new THREE.CylinderGeometry(0.295, 0.295, 0.07, 12, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); return c; }), iron, x, 0, 0.27, lid); void b; }
    mesh(box(0.13, 0.16, 0.05), metalMat('#d8a850', 0.3), 0, 0.42, 0.29, g);
    packTown(lid); g.userData.lid = lid; g.userData.gold = glow('#ffcf7a', 1.3, 0, 0.55, 0, g, 0.7);
    g.rotation.y = q.x * 0.013 % TAU;
    decor('barrel', -1.15, 0.2, 0.9, 1); decor('crate', 1.15, -0.35, 0.95, 0.5);
  } else if (q.kind === 'log') {
    decor(planet === 'glacius' || planet === 'haven' ? 'hex_crate' : 'crate', 0, 0, 1, 0.4);
    const pad = mesh(box(0.34, 0.03, 0.24), metalMat('#3a3d42', 0.4), 0.1, planet === 'glacius' || planet === 'haven' ? 1.2 : 0.74, 0.05, g); pad.rotation.set(0.25, 0.3, 0);
    const s = mesh(box(0.28, 0.01, 0.18), mat('#ffdf9a', { basic: true }), 0, 0.02, 0, pad); s.userData.screen = true;
    g.userData.light = glow('#ffd9a0', 0.9, 0.1, 1.3, 0.05, g, 0.45);
    decor('barrel', 1.0, 0.4, 0.95, 2);
  } else if (q.kind === 'vista') {
    // A cairn and a wind-torn flag at the best view around.
    const cairn = new THREE.Group();
    for (let i = 0; i < 9; i++) { const y = i * 0.17, r = 0.5 - i * 0.045; const m = mesh(geo('cairn' + i, () => lumpy(1, 0.3, 90 + i, 1)), i % 2 ? stone : dark, Math.sin(i * 2.4) * 0.08, y + 0.1, Math.cos(i * 1.7) * 0.08, cairn); m.scale.set(r, 0.15, r * 0.85); m.rotation.y = i * 1.3; }
    g.add(packParts(cairn));
    mesh(cyl(0.02, 0.028, 2.9, 6), mat('#5a4634', { rough: 0.9 }), 0.34, 1.45, 0, g);
    const f = new THREE.Mesh(geo('flag', () => { const p = new THREE.PlaneGeometry(1.6, 0.28, 26, 6), a = p.attributes.position, c = []; p.translate(0.8, 0, 0); // a tail torn by the wind, a pale stripe, sewn edges
      for (let i = 0; i < a.count; i++) { const x = a.getX(i), v = a.getY(i) / 0.14, w = x / 1.6; a.setY(i, a.getY(i) * (1 - 0.22 * w)); if (w > 0.6) a.setX(i, x - (1 - Math.abs(v)) * 0.4 * (w - 0.6) / 0.4 + 0.05 * Math.sin(v * 9) * (w - 0.6)); tmpColor.set(w < 0.04 || Math.abs(v) > 0.95 ? '#3a1214' : '#6b1f22').multiplyScalar(1 - 0.18 * w); c.push(tmpColor.r, tmpColor.g, tmpColor.b); }
      p.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return p; }), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 })); f.position.set(0.36, 2.6, 0); f.castShadow = true; g.add(f); g.userData.flag = f;
  } else {
    const c = decor('campfire', 0, 0, 1.1); for (const o of [...c.children]) if (o.material.isMeshBasicMaterial) o.removeFromParent(); // its two paper cones; the flames come in buildPlaces
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, m = mesh(geo('gf-stone', () => lumpy(0.16, 0.18, 5, 1)), dark, Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62, g); m.rotation.y = a * 3; }
    decor('tent', -1.9, -1.4, 1, 0.9);
    const log = mesh(cyl(0.16, 0.18, 1.5, 8), mat('#5a4434', { tex: 'bark', rough: 0.95 }), 1.2, 0.16, 0.5, g); log.rotation.set(Math.PI / 2, 0, 0.4);
    g.userData.fire = glow('#ff9a3a', 3.2, 0, 0.7, 0, g, 0.55);
  }
  return g;
}
// The Cold Hearth on Pyra: nothing burns there any more. A heap of coals that breathe a dark red, and a thread of smoke.
function coldHearth(x, z) {
  const g = new THREE.Group(), y = hillAt(x, z), heap = track(new THREE.IcosahedronGeometry(0.42, 4)), a = heap.attributes.position, rnd = seededRandom(31), bump = []; for (let i = 0; i < 26; i++) { const t = rnd() * TAU, r = Math.sqrt(rnd()) * 0.36; bump.push([Math.cos(t) * r, Math.sin(t) * r, 0.05 + rnd() * 0.05]); }
  for (let i = 0; i < a.count; i++) { const px = a.getX(i), pz = a.getZ(i); let h = Math.max(-0.2, a.getY(i)) * 0.22; for (const [bx, bz, s] of bump) { const d = Math.hypot(px - bx, pz - bz) / (s * 1.3); if (d < 1) h = Math.max(h, 0.05 + s * Math.sqrt(1 - d * d) + 0.09 * (1 - Math.hypot(bx, bz) / 0.42)); } a.setY(i, h); }
  const coals = new THREE.Mesh(heap, new THREE.ShaderMaterial({ uniforms: { time: SC_TIME }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float time; ${BL_NOISE} void main() { float n = bn(vP * vec3(17.0, 26.0, 17.0)), m = bn(vP * vec3(46.0, 40.0, 46.0)), air = bn(vec3(vP.xz * 3.6, time * 0.35)), low = 1.0 - smoothstep(0.05, 0.17, vP.y), r = 1.0 - smoothstep(0.16, 0.38, length(vP.xz)), hot = smoothstep(0.42, 0.78, low * 0.62 + n * 0.28 + air * 0.30) * r; vec3 c = mix(vec3(0.030, 0.024, 0.026), vec3(0.115, 0.098, 0.100), smoothstep(0.35, 0.85, m) * smoothstep(0.05, 0.16, vP.y)); c += vec3(0.62, 0.050, 0.006) * hot * (0.45 + 0.75 * air) + vec3(0.55, 0.16, 0.02) * pow(hot, 4.0) * m; gl_FragColor = vec4(c, 1.0); }` }));
  coals.position.set(x, y + 0.03, z); g.add(coals);
  const s = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1, 1, 10)).translate(0, 0.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { time: SC_TIME }, vertexShader: BL_SHEET,
    fragmentShader: `varying vec2 vU; varying float vS; uniform float time; ${BL_NOISE} void main() { float y = vU.y, way = (bn(vec3(vS, y * 2.6 - time * 0.42, 1.0)) - 0.5) * 0.8 * y + (bn(vec3(vS + 5.0, y * 6.5 - time * 0.75, 3.0)) - 0.5) * 0.25 * y, w = mix(0.05, 0.24, y), x = abs(vU.x - 0.5 + way) / w, a = (1.0 - smoothstep(0.1, 1.0, x)) * smoothstep(0.0, 0.08, y) * pow(1.0 - y, 1.3) * (0.35 + 0.9 * bn(vec3(vU.x * 9.0, y * 7.0 - time * 1.1, vS))); gl_FragColor = vec4(mix(vec3(0.34, 0.15, 0.11), vec3(0.36, 0.29, 0.29), smoothstep(0.0, 0.3, y)), a * 0.75); }` }), 1);
  s.setMatrixAt(0, new THREE.Matrix4().makeScale(0.9, 2.6, 2.2).setPosition(x, y + 0.12, z)); s.frustumCulled = false; g.add(s); return g;
}
function buildPlaces() {
  R.placeViews = [];
  for (const z of G.zones) for (const q of z.places) {
    const m = makePlaceModel(q); m.position.set(q.x / PX, 0, q.y / PX);
    m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const u = m.userData; packTown(m, [u.mark, u.light, u.lid, u.gold, u.fire, u.flag, ...u.keep || []]); m.traverse(o => { if (o.isMesh && o.material && !o.material.length) patchOccluder(o.material); });
    if (u.fire && q.id === 'p_fire') { u.flames = coldHearth(q.x / PX, q.y / PX); u.fire.material = glowMat('#8a1c08', 0.3); u.cold = 1; R.world.add(u.flames); }
    else if (u.fire) { const f = u.flames = blFlames(4, true), M = new THREE.Matrix4(), x = q.x / PX, z = q.y / PX, y = hillAt(x, z) + 0.1; f.material.uniforms.time = SC_TIME; f.material.uniforms.body.value = G.planet.id === 'verdant' ? 1 : 0; [[0, 0, 0.9, 1.25], [0.16, 0.1, 0.6, 0.8], [-0.17, 0.05, 0.62, 0.9], [0.03, -0.17, 0.62, 0.7]].forEach(([a, b, w, h], i) => f.setMatrixAt(i, M.makeScale(w, h, 1 + i * 1.7 + x % 5).setPosition(x + a, y, z + b))); R.world.add(f); }
    R.world.add(m); R.placeViews.push({ q, m });
  }
}
function syncPlaces() {
  const t = viewTime(), px = G.player.x, py = G.player.y;
  for (const { q, m } of R.placeViews || []) {
    const near = dist(q.x, q.y, px, py) < 3000 * gfxLevel().far, u = m.userData, found = G.prog.found[q.id];
    m.visible = near; if (u.flames) u.flames.visible = near;
    if (!near) continue;
    if (u.mark) u.mark.scale.setScalar(1 + Math.sin(t * 1.6) * 0.05);
    if (u.light) u.light.scale.setScalar((found ? 0.55 : 1) * (q.kind === 'shrine' ? 1.9 : 0.9) * (1 + Math.sin(t * 2.1) * 0.08));
    if (u.lid) { const open = G.prog.opened[q.id] ? 1 : 0; u.open = (u.open ?? open) + (open - (u.open ?? open)) * Math.min(1, R.ldt * 6); u.lid.rotation.x = -u.open * 1.9; u.gold.visible = !open || u.open < 0.98; }
    if (u.cold) u.fire.scale.setScalar(1.5 + Math.sin(t * 0.9) * 0.12);
    else if (u.fire) { u.fire.scale.setScalar(3 + Math.sin(t * 11) * 0.25 + Math.sin(t * 7.3) * 0.2); if (R.ldt > 0 && Math.random() < 0.12) sparks(q.x, q.y, '#ff9a3a', 1, 0.5, 0, 0, 0.4); }
    if (u.flag) { const a = u.flag.geometry.attributes.position, n = u.flag.geometry.attributes.normal; for (let i = 0; i < a.count; i++) { const x = a.getX(i); const y = a.getY(i), p = x * 6 - t * 7 + y * 1.6, q = x * 11 - t * 11 - y * 2; a.setZ(i, Math.sin(p) * 0.09 * x + Math.sin(q) * 0.03 * x); const s = 0.54 * x * Math.cos(p) + 0.09 * Math.sin(p) + 0.33 * x * Math.cos(q), l = 1 / Math.hypot(s, 1); n.setXYZ(i, -s * l, 0, l); } a.needsUpdate = n.needsUpdate = true; }
  }
}

// ---------- Map ----------
// The shape of the land, uncovered as you walk. N opens it large.

const MAPV = { cell: 2.5, n: 56, land: null, mask: null, id: '', big: false };
function seenGrid() {
  const P = G.prog.seen, id = G.planet.id, n = MAPV.n * MAPV.n;
  if (MAPV.id !== id) {
    MAPV.id = id; MAPV.grid = new Uint8Array(n); MAPV.dirty = true; MAPV.cell = WORLD.width / PX / MAPV.n; // 2.5 m, on Earth 17 m
    const s = P[id] || ''; for (let i = 0; i < s.length; i++) { const v = parseInt(s[i], 16) || 0; for (let b = 0; b < 4; b++) if (v & (1 << b)) MAPV.grid[i * 4 + b] = 1; }
    paintLand();
  }
  return MAPV.grid;
}
function revealMap(x, z, r) {
  const g = seenGrid(), c = MAPV.cell, w = Math.ceil(r / c), ci = Math.floor(x / c), cj = Math.floor(z / c);
  let ch = false;
  for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= MAPV.n || b >= MAPV.n || Math.hypot(i, j) * c > r) continue; const k = b * MAPV.n + a; if (!g[k]) { g[k] = 1; ch = true; } }
  if (ch) { MAPV.dirty = true; MAPV.save = true; }
}
function packSeen() {
  if (!MAPV.save || !MAPV.grid) return;
  MAPV.save = false;
  let s = ''; for (let i = 0; i < MAPV.grid.length; i += 4) s += (MAPV.grid[i] | MAPV.grid[i + 1] << 1 | MAPV.grid[i + 2] << 2 | MAPV.grid[i + 3] << 3).toString(16);
  G.prog.seen[MAPV.id] = s;
}
function paintLand() {
  const S = 420, W = WORLD.width / PX, c = MAPV.land = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data, col = G.zones.reduce((o, z) => { o[z.row * 2 + z.col] = new THREE.Color(THEMES[z.outpost ? 'outpost' : z.theme].ground); return o; }, []);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const wx = i / S * W, wz = j / S * W, v = landD(wx, wz), k = (j * S + i) * 4, q = (wx > ZM ? 1 : 0) + (wz > ZM ? 2 : 0), h = LAND.layout.city ? 0 : hillAt(wx, wz);
    if (v < 0) { const s = 1.5 + h * 0.06 + (waterDepthAt(wx * PX, wz * PX) > 0.1 ? -0.5 : 0), t = col[q] || col[0]; d[k] = Math.min(255, (t.r * 0.6 + 0.24) * 170 * s); d[k + 1] = Math.min(255, (t.g * 0.6 + 0.24) * 170 * s); d[k + 2] = Math.min(255, (t.b * 0.6 + 0.24 + (waterDepthAt(wx * PX, wz * PX) > 0.1 ? 0.3 : 0)) * 165 * s); d[k + 3] = 235; }
    else if (v < 0.9) { d[k] = 246; d[k + 1] = 236; d[k + 2] = 214; d[k + 3] = 235 * (1 - v / 0.9); }
  }
  x.putImageData(im, 0, 0);
}
// Points of the map canvas for each unit it is drawn in, so that lines and names are as fine as the screen can show (a small map for the round one).
const mapFine = size => Math.min(3, Math.max(1, (size > 300 ? Math.min(window.innerWidth, window.innerHeight) * 0.78 : 132 * UIK) * (window.devicePixelRatio || 1) / size));
// The round map is painted ten times a second. What must follow every picture is you and the way you look, always in its middle: an arrow of its own that the browser only turns.
function drawMinimap() {
  const road = !MAPV.big && onRoad() && rolling(), kind = MAPV.big ? 'big' : road ? 'road' : 'round', now = performance.now(); if (!road) { seenGrid(); revealMap(G.player.x / PX, G.player.y / PX, LAND.layout.city ? 42 : 13); }
  mapArrow(kind === 'round'); const look = kind + MAPV.id, gap = LIGHT.on ? 160 : kind === 'round' ? 98 : 0; if (look === MAPV.look && now - MAPV.at < gap) return; MAPV.look = look; MAPV.at = now;
  if (road) roadMap(); else paintMinimap(); // roadMap: js/roadpals.js
}
const MAP_YOU = ['<path d="M0 0 25.58 -15.68A30 30 0 0 1 25.58 15.68Z" fill="#fff" fill-opacity=".16"/><path d="M7 0-4.5 -4.5-2.4 0-4.5 4.5Z" fill="#fff"/>',
  '<path d="M0 0 22.82 -12.47A26 26 0 0 1 22.82 12.47Z" fill="#e8742c" fill-opacity=".22"/><path d="M10 0-5 -4.6-3 0-5 4.6Z" fill="none" stroke="#180b04" stroke-width="1.5"/><path d="M10 0-5 -4.6-3 0-5 4.6Z" fill="#f08a3c"/>']; // everywhere · on Earth: the smudge (js/earthmap.js)
function mapArrow(on, kind = 0) {
  let a = MAPV.arrow; if (!a) { a = MAPV.arrow = document.createElement('div'); a.id = 'map-you'; $('minimap').after(a); a.on = true; }
  if (a.kind !== kind) { a.kind = kind; a.innerHTML = `<svg viewBox="-87 -87 174 174" aria-hidden="true">${MAP_YOU[kind]}</svg>`; }
  if (a.on !== on) { a.on = on; a.style.display = on ? '' : 'none'; } if (!on) return;
  const w = lookMode() ? R.cam.yaw : G.player.angle; if (Math.abs(w - (a.w ?? 99)) > 0.004) { a.w = w; a.style.transform = `rotate(${w.toFixed(3)}rad)`; }
}
function paintMinimap() {
  const g = seenGrid(), S = 420, W = WORLD.width / PX;
  if (MAPV.dirty) {
    MAPV.dirty = false;
    const m = MAPV.maskC || (MAPV.maskC = document.createElement('canvas')); m.width = m.height = MAPV.n;
    const x = m.getContext('2d'), im = x.createImageData(MAPV.n, MAPV.n); for (let i = 0; i < g.length; i++) im.data[i * 4 + 3] = g[i] ? 255 : 0; x.putImageData(im, 0, 0);
    const v = MAPV.view || (MAPV.view = document.createElement('canvas')); v.width = v.height = S;
    const y = v.getContext('2d'); y.drawImage(MAPV.land, 0, 0); y.globalCompositeOperation = 'destination-in'; y.imageSmoothingEnabled = true; y.drawImage(m, 0, 0, S, S);
  }
  const c = $('minimap'), m = c.getContext('2d'), size = MAPV.big ? 640 : 174;
  const fine = mapFine(size), wide = Math.round(size * fine); if (c.width !== wide) c.width = c.height = wide;
  m.setTransform(fine, 0, 0, fine, 0, 0);
  m.clearRect(0, 0, size, size);
  const p = G.player, span = MAPV.big ? W + 8 : 62, sc = size / span, ox = MAPV.big ? W / 2 : p.x / PX, oy = MAPV.big ? W / 2 : p.y / PX;
  m.save();
  if (!MAPV.big) { m.beginPath(); m.arc(size / 2, size / 2, size / 2 - 2, 0, TAU); m.clip(); }
  m.fillStyle = MAPV.big ? 'rgba(14,16,20,0.86)' : 'rgba(14,16,20,0.5)'; m.fillRect(0, 0, size, size);
  const X = x => (x / PX - ox) * sc + size / 2, Y = y => (y / PX - oy) * sc + size / 2;
  m.drawImage(MAPV.view, X(0), Y(0), W * sc, W * sc);
  const dot = (x, y, r, col) => { m.fillStyle = col; m.beginPath(); m.arc(X(x), Y(y), r, 0, TAU); m.fill(); };
  const k = MAPV.big ? 1.5 : 1;
  m.textAlign = 'center';
  for (const z of G.zones) {
    if (z.outpost || seenAt(z.cx, z.cy)) dot(z.cx, z.cy, 3.6 * k, G.prog.owned[z.id] ? '#ffd98a' : '#8b8f96');
    for (const q of z.places) if (G.prog.found[q.id]) { m.save(); m.translate(X(q.x), Y(q.y)); m.rotate(Math.PI / 4); m.fillStyle = q.kind === 'cache' && !G.prog.opened[q.id] ? '#ffd98a' : '#fff3dc'; m.fillRect(-2.6 * k, -2.6 * k, 5.2 * k, 5.2 * k); m.restore(); if (MAPV.big) { m.font = "500 14px 'Barlow Condensed', sans-serif"; m.fillText(q.name, X(q.x), Y(q.y) - 9); } }
    if (MAPV.big) { m.font = "600 19px 'Barlow Condensed', sans-serif"; m.fillStyle = 'rgba(255,255,255,0.9)'; const n = zoneFound(z); if (z.outpost || seenAt(z.cx, z.cy) || n) m.fillText(z.outpost ? z.name : `${z.name} · ${n}/${z.places.length}`, X((z.col + 0.5) * ZS), Y((z.row + (z.row ? 0.97 : 0.05)) * ZS)); }
  }
  lakeMark(m, X, Y, k);
  const sp = shipPos(); m.fillStyle = '#fff'; { const x = X(sp.x), y = Y(sp.y); m.beginPath(); m.moveTo(x, y - 6 * k); m.lineTo(x + 4.5 * k, y + 5 * k); m.lineTo(x, y + 2.5 * k); m.lineTo(x - 4.5 * k, y + 5 * k); m.fill(); }
  for (const n of npcsHere()) { const q = npcPos(n); dot(q.x, q.y, 2.4 * k, npcMarker(n.id) === '!' ? '#ffd54a' : '#ffffff'); }
  for (const e of G.enemies) if (e.storyBoss || e.warlord || e.carryWeapon || (e.pack && e.aware && !e.dead)) dot(e.x, e.y, (e.storyBoss ? 4.5 : 2.8) * k, e.carryWeapon ? '#c08aff' : '#ff5a42');
  for (const [t, col] of [[questTarget(), '#ffd98a'], [waypointTarget(), '#ffffff']]) {
    if (!t) continue;
    let x = X(t.x), y = Y(t.y);
    const dx = x - size / 2, dy = y - size / 2, d = Math.hypot(dx, dy), mx = size / 2 - 9;
    if (!MAPV.big && d > mx) { x = size / 2 + dx / d * mx; y = size / 2 + dy / d * mx; }
    m.strokeStyle = col; m.lineWidth = 2.5 * k; m.beginPath(); m.arc(x, y, (5 + Math.sin(G.time * 5)) * k, 0, TAU); m.stroke();
  }
  // You, and the way you are looking (in the round map: mapArrow).
  if (MAPV.big) {
    const px = X(p.x), py = Y(p.y), a = lookMode() ? R.cam.yaw : p.angle;
    m.fillStyle = 'rgba(255,255,255,0.16)'; m.beginPath(); m.moveTo(px, py); m.arc(px, py, 30 * k, a - 0.55, a + 0.55); m.fill();
    m.save(); m.translate(px, py); m.rotate(a); m.fillStyle = '#fff'; m.beginPath(); m.moveTo(7 * k, 0); m.lineTo(-4.5 * k, -4.5 * k); m.lineTo(-2.4 * k, 0); m.lineTo(-4.5 * k, 4.5 * k); m.fill(); m.restore();
  }
  m.restore();
  if (!MAPV.big) { m.strokeStyle = 'rgba(255,255,255,0.4)'; m.lineWidth = 1.5; m.beginPath(); m.arc(size / 2, size / 2, size / 2 - 2, 0, TAU); m.stroke(); m.fillStyle = 'rgba(255,255,255,0.85)'; m.font = "600 13px 'Barlow Condensed', sans-serif"; m.fillText('N', size / 2, 14); }
}
const seenAt = (x, y) => { const g = seenGrid(), i = clamp(Math.floor(x / PX / MAPV.cell), 0, MAPV.n - 1), j = clamp(Math.floor(y / PX / MAPV.cell), 0, MAPV.n - 1); return !!g[j * MAPV.n + i]; };
function toggleMap(on = !MAPV.big) { MAPV.big = on; document.body.classList.toggle('bigmap', on); }

// Fields that saves from before this world lack.
function upgradeSave(prog) {
  for (const k of ['found', 'opened', 'cleared', 'seen']) if (!prog[k] || typeof prog[k] !== 'object') prog[k] = {};
  prog.vigor = prog.vigor || 0;
  anomState(prog); prog.buddy = prog.buddy || { zap: 0 };
  return prog;
}
