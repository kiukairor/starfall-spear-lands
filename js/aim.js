// Mouse aiming: the hero faces the mouse cursor, left click attacks, a crosshair shows where shots go.
// Guns only get a tiny aim help, and shots spread when you move or keep the trigger held, so you can miss.
// Right-drag rotates the camera. Without a mouse, the hero aims where they face, as before.

const AIM = {
  sx: 0, sy: 0,          // cursor on screen
  x: 0, y: 0,            // cursor on the ground, in world px
  onGround: false,
  lastMove: -99,         // performance.now() / 1000 of the last mouse move
  fire: false,           // left button held
  heat: 0,               // extra spread from firing continuously
};
const AIM_IDLE = 6;      // seconds without moving the mouse before keyboard aiming takes over again
const AIM_HEIGHT = 0.9;  // the aim plane: about chest height, so pointing at an enemy's body hits it
const GUN_SPREAD = { pistol: 0.035, smg: 0.07, rifle: 0.012, shotgun: 0, rail: 0.006, launcher: 0.03, bow: 0.02 };
const AIM_ASSIST = { mouse: 0.05, keys: 0.14 }; // radians: guns lock on only this close to the aim line

const aimRay = new THREE.Raycaster();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -AIM_HEIGHT);
const aimNdc = new THREE.Vector2();
const aimHit = new THREE.Vector3();

function mouseAimActive() {
  if (!G.running || G.kart) return false;
  if (lookMode()) return true;
  return AIM.fire || performance.now() / 1000 - AIM.lastMove < AIM_IDLE;
}

// Called every frame after the camera moves: where the cursor touches the aim plane.
function updateAimPoint() {
  if (lookMode() && G.player && !G.title) { updateLookAim(); document.body.classList.toggle('aiming', !screenOpen()); return; }
  if (G.player) aimPlane.constant = -(AIM_HEIGHT + hillAt(G.player.x / PX, G.player.y / PX));
  aimNdc.set((AIM.sx / window.innerWidth) * 2 - 1, -(AIM.sy / window.innerHeight) * 2 + 1);
  aimRay.setFromCamera(aimNdc, R.camera);
  AIM.onGround = !!aimRay.ray.intersectPlane(aimPlane, aimHit);
  if (AIM.onGround) { AIM.x = aimHit.x * PX; AIM.y = aimHit.z * PX; }
  document.body.classList.toggle('aiming', mouseAimActive() && !G.paused);
}

// Turn the hero toward the cursor (not while a melee swing is under way).
function applyMouseAim(p, busy) {
  if (!mouseAimActive() || !AIM.onGround || busy) return;
  const d = dist(p.x, p.y, AIM.x, AIM.y);
  if (d > 12) p.angle = Math.atan2(AIM.y - p.y, AIM.x - p.x);
}

function aimAssistCone() { return mouseAimActive() ? AIM_ASSIST.mouse : AIM_ASSIST.keys; }

// How far off the shot can go: the gun's own spread, more when moving, more when the trigger is held.
function currentSpread(p, w) {
  const moving = held('w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright') ? 1 : 0;
  return ((GUN_SPREAD[w.kind] ?? 0.03) + moving * 0.06 + AIM.heat) * (focusing() ? 0.4 : 1);
}

function addRecoilHeat(w) {
  AIM.heat = Math.min(0.12, AIM.heat + (w.kind === 'smg' ? 0.012 : w.kind === 'shotgun' ? 0.02 : 0.03));
}

function updateAimHeat(dt) { AIM.heat = Math.max(0, AIM.heat - dt * 0.18); }

// Crosshair on the 2D overlay. Its gap shows the current spread; it turns red over an enemy.
function drawCrosshair(c) {
  if (!mouseAimActive() || G.paused || G.dialogue) return;
  const p = G.player;
  const w = currentWeapon();
  const x = AIM.sx, y = AIM.sy, look = lookMode();
  if (!isRanged(w) && look) {
    c.fillStyle = LOOK.over ? '#ffb08a' : 'rgba(255,255,255,0.75)';
    c.beginPath(); c.arc(x, y, LOOK.over ? 3 : 2.1, 0, TAU); c.fill();
    return;
  }
  if (!isRanged(w)) {
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 6, 0, TAU); c.stroke();
    return;
  }
  let over = look && LOOK.over;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    if (dist(AIM.x, AIM.y, e.x, e.y) < e.r + 8) { over = true; break; }
  }
  const range = look ? 0 : dist(p.x, p.y, AIM.x, AIM.y);
  const s = project(p.x / PX, AIM_HEIGHT, p.y / PX);
  const screenDist = look ? window.innerHeight * 0.9 : s ? Math.hypot(x - s.x, y - s.y) : 100;
  const gap = 5 + currentSpread(p, w) * screenDist * 0.5;
  const col = range > w.range ? 'rgba(160,170,180,0.7)' : over ? '#ff4a4a' : '#7ff4ff';
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    c.moveTo(x + dx * gap, y + dy * gap);
    c.lineTo(x + dx * (gap + 8), y + dy * (gap + 8));
  }
  c.stroke();
  c.fillStyle = col;
  c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill();
  if (range > w.range) overlayText(c, 'out of range', x, y + gap + 22, '#aab4be', 11);
}

const aimCanvas = document.getElementById('game');
aimCanvas.addEventListener('mousedown', e => {
  if (e.button === 0 && G.running && !G.paused) {
    AIM.fire = true; if (G.kart && G.running && !G.flight && !G.paused && !screenOpen() && !G.cine) throwStone(); // at the wheel a click is Space
    if (G.player) G.player.bufAtk = FEEL.buffer;
    AIM.lastMove = performance.now() / 1000;
  }
});
window.addEventListener('mouseup', e => { if (e.button === 0) AIM.fire = false; });
window.addEventListener('blur', () => { AIM.fire = false; });
aimCanvas.addEventListener('mousemove', e => {
  if (Math.abs(e.clientX - AIM.sx) + Math.abs(e.clientY - AIM.sy) > 1) AIM.lastMove = performance.now() / 1000;
  AIM.sx = e.clientX;
  AIM.sy = e.clientY;
});
