// While you talk with somebody the camera comes closer, beside your shoulder, so that you see the face of the person who speaks.
// It glides over from whatever view you play in and back again. Radio voices (nobody there to look at) leave the view alone.
const TALK = { k: 0, who: null, side: 1, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 62, base: 0, h: new THREE.Vector3(), a: new THREE.Vector3(), q: new THREE.Quaternion(), cam: new THREE.PerspectiveCamera() };
function talkPartner() {
  const d = G.dialogue; if (!d || !d.lines || pageShip((d.lines[d.i] || [])[0]) || G.cine || G.flight || G.kart || !G.running) return null;
  const all = R.chair && R.chair.man && R.chair.g.parent && R.chair.g.visible ? [...R.npcViews, { npc: { id: 'voss' }, model: R.chair.man }] : R.npcViews, near = id => all.find(v => v.npc.id === id && v.model.visible && v.model.userData.kind === 'human' && (v.model.getWorldPosition(TALK.h), Math.hypot(TALK.h.x - G.player.x / PX, TALK.h.z - G.player.y / PX) < (PAGE.away ? 8.5 : 6))), now = (d.lines[d.i] || [])[0];
  return near(now) || TALK.who && d.lines.some(l => l[0] === TALK.who) && near(TALK.who) || d.lines.map(l => near(l[0])).find(Boolean) || null;
}
// Where the camera stands for this person; null if a wall leaves no room.
// Thin things that the map of walls does not know: the open leaves of the Hall's door, each a line on the ground from hinge to tip (js/hallbuild.js). Brann has his desk behind one of them.
// True if a leaf hides the face or one of the shoulders from a lens at x, z.
function talkHidden(H, x, z) {
  const L = R.hall && G.planet.id === 'glacius' && R.hall.leaves; if (!L) return false; const dx = x - H.x, dz = z - H.z, l = Math.hypot(dx, dz) || 1, side = (ax, az, bx, bz, px, pz) => (bx - ax) * (pz - az) - (bz - az) * (px - ax);
  for (const w of [0, 0.24, -0.24]) { const tx = H.x - dz / l * w, tz = H.z + dx / l * w; for (const [ax, az, bx, bz] of L) if (side(x, z, tx, tz, ax, az) * side(x, z, tx, tz, bx, bz) < 0 && side(ax, az, bx, bz, x, z) * side(ax, az, bx, bz, tx, tz) < 0) return true; }
  return false;
}
function talkSpot(model) {
  const u = model.userData, sc = u.scale || 1; u.head.getWorldPosition(TALK.h); const H = TALK.h, y0 = H.y + hillAt(H.x, H.z);
  const dx = G.player.x / PX - H.x, dz = G.player.y / PX - H.z, a0 = Math.atan2(dz, dx); let best = null;
  for (const turn of [0.5, 0.9, 1.3, 0.1]) { // beside your shoulder; further round only if something thin stands in the way there
    for (const s of [TALK.side, -TALK.side]) {
      const a = a0 + s * turn, x = Math.cos(a), z = Math.sin(a), free = camRay(H.x + x * 0.25, y0, H.z + z * 0.25, x, 0, z, 1.55) + 0.25, d = Math.min(1.65, free - 0.12); if (free >= 0.95 && talkHidden(H, H.x + x * d, H.z + z * d)) continue;
      if (!best || free > best.free + 0.35) best = { s, x, z, free };
    }
    if (best) break;
  }
  if (!best) return null;
  if (best.free < 0.95) return null;
  const d = Math.min(1.65, best.free - 0.12); TALK.side = best.s;
  TALK.a.set(H.x + best.x * d, y0 + 0.03, H.z + best.z * d);
  // The face stands a little to one side and above the text.
  const px = -best.z * best.s * 0.13, pz = best.x * best.s * 0.13; return { pos: TALK.a, look: { x: H.x + px, y: y0 - 0.27 * d / 1.65, z: H.z + pz } };
}
function talkCamera() {
  const cam = R.camera, rd = R.realDt || 0, v = talkPartner(), spot = v && talkSpot(v.model), want = spot ? 1 : 0;
  if (spot) {
    const jump = TALK.k < 0.02, e = jump ? 1 : 1 - Math.pow(0.004, rd); TALK.who = v.npc.id;
    TALK.pos.lerp(TALK.a.copy(spot.pos), e); TALK.look.lerp(TALK.h.set(spot.look.x, spot.look.y, spot.look.z), e);
  }
  TALK.k = clamp(TALK.k + (want ? rd / 0.75 : -rd / 0.55), 0, 1); if (!G.dialogue && !TALK.k) TALK.who = null;
  if (TALK.on !== !!want) document.body.classList.toggle('face-to-face', TALK.on = !!want);
  FOLK.fill.value = 0.16 * TALK.k; // a little light from beside the camera: no face drowns in its own shadow
  if (!TALK.k) return;
  const k = TALK.k * TALK.k * (3 - 2 * TALK.k), t = performance.now() / 1000; TALK.base = cam.fov;
  TALK.cam.position.copy(TALK.pos); TALK.cam.position.y += Math.sin(t * 0.7) * 0.004; TALK.cam.lookAt(TALK.look);
  cam.position.lerp(TALK.cam.position, k); cam.quaternion.slerp(TALK.cam.quaternion, k);
  cam.fov = TALK.base + (31 - TALK.base) * k; cam.updateProjectionMatrix(); TALK.shown = cam.fov; cam.updateMatrixWorld();
  if (k > 0.5 && R.hero) { const hx = G.player.x / PX - cam.position.x, hz = G.player.y / PX - cam.position.z; const lx = TALK.look.x - cam.position.x, lz = TALK.look.z - cam.position.z, l = Math.hypot(lx, lz) || 1; if (Math.hypot(hx, hz) < 0.55 || Math.abs(hx * lz - hz * lx) / l < 0.42 && hx * lx + hz * lz > 0 && Math.hypot(hx, hz) < l) R.hero.visible = false; } // your own back never hides the face you talk to
  if (k > 0.5 && R.aria && Math.hypot(R.aria.position.x - cam.position.x, R.aria.position.z - cam.position.z) < 1.1) R.aria.visible = false; // ARIA floats beside the hero's shoulder, just where the lens stands: her ring would sweep across the picture
}
// The usual cameras ease the lens from where it was: give them their own value back before they run.
const freeLens = () => { if (TALK.shown !== undefined && R.camera.fov === TALK.shown) R.camera.fov = TALK.base; TALK.shown = undefined; };
