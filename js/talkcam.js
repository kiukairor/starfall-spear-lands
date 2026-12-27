// While you talk with somebody the camera comes closer, beside your shoulder, so that you see the face of the person who speaks.
// It glides over from whatever view you play in and back again. Radio voices (nobody there to look at) leave the view alone.
const TALK = { k: 0, pane: new THREE.Vector2(), who: null, side: 1, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 62, base: 0, h: new THREE.Vector3(), a: new THREE.Vector3(), q: new THREE.Quaternion(), cam: new THREE.PerspectiveCamera() };
function talkPartner() {
  const d = G.dialogue; if (!d || !d.lines || pageShip((d.lines[d.i] || [])[0]) || herLines() || G.cine || G.flight || G.kart || !G.running) return null;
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
  TALK.pane.y = 0; if (!TALK.k) return;
  const k = TALK.k * TALK.k * (3 - 2 * TALK.k), t = performance.now() / 1000; TALK.base = cam.fov;
  TALK.cam.position.copy(TALK.pos); TALK.cam.position.y += Math.sin(t * 0.7) * 0.004; TALK.cam.lookAt(TALK.look);
  cam.position.lerp(TALK.cam.position, k); cam.quaternion.slerp(TALK.cam.quaternion, k);
  TALK.pane.set(cam.position.distanceTo(TALK.look) - 0.3, k); /* whoever waits in a bus shelter was seen through its glass, with half a street mirrored on the face: the glass of the streets leaves out what is nearer than this (js/look-street.js) */
  cam.fov = TALK.base + (31 - TALK.base) * k; cam.updateProjectionMatrix(); TALK.shown = cam.fov; cam.updateMatrixWorld();
  if (k > 0.5 && R.hero) { const hx = G.player.x / PX - cam.position.x, hz = G.player.y / PX - cam.position.z; const lx = TALK.look.x - cam.position.x, lz = TALK.look.z - cam.position.z, l = Math.hypot(lx, lz) || 1; if (Math.hypot(hx, hz) < 0.55 || Math.abs(hx * lz - hz * lx) / l < 0.42 && hx * lx + hz * lz > 0 && Math.hypot(hx, hz) < l) R.hero.visible = false; } // your own back never hides the face you talk to
  if (k > 0.5 && R.aria && Math.hypot(R.aria.position.x - cam.position.x, R.aria.position.z - cam.position.z) < 1.1) R.aria.visible = false; // ARIA floats beside the hero's shoulder, just where the lens stands: her ring would sweep across the picture
}
// The usual cameras ease the lens from where it was: give them their own value back before they run.
const freeLens = () => { if (TALK.shown !== undefined && R.camera.fov === TALK.shown) R.camera.fov = TALK.base; TALK.shown = undefined; };

// ---------- No face drowns in the dark ----------
// Whoever speaks with you must be seen, also with dark skin before a dark tent. As the lens arrives, the finished picture is measured where the face is, and a soft warm lamp that falls on this one person is turned
// up just as far as it takes: never on a face that is bright enough, and once found it stays as it is until the talk is over. The picture is read without waiting for the graphics card (it hands the points over when it has them).
// A wrong measurement can do no harm: the first step is small, more is given only when the lamp has shown that it lights this face, and at its most (1.5) the palest face of the game stays far from white.
// Films and pictures with a light of their own put it out. Nocturne is left alone: there the dark is the story, and faces come out of it as lines.
const FACE_LIGHT = { want: 0.20, over: 0.1, first: 0.8, most: 1.5, on: null, old: null, k: 0, to: 0, n: 0, wait: 0, was: null, last: 0, lit: 0, lost: 0, pic: 0, sync: null, buf: null, n4: 0, p: new THREE.Vector3(), f: new THREE.Vector3() }; // want: how bright the lit side of a face is at least (two thirds of it are darker), as the root of the linear brightness, because that grows evenly with the lamp: 0.08 to 0.15 for each 1.0, measured on five people
function faceBox() { // where the face is on the canvas, in points from below left; null: outside
  const F = FACE_LIGHT, h = F.on.head, c = R.camera, p = F.p, s = F.on.scale || 1, gl = R.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const f = F.f.set(0, 0, 1).transformDirection(h.matrixWorld); h.getWorldPosition(p); p.y += hillAt(p.x, p.z) - 0.09 * s; p.addScaledVector(f, 0.09 * s); /* from the middle of the skull to nose and cheeks */ const d = p.distanceTo(c.position); p.project(c); const m = H / (2 * Math.tan(c.fov * Math.PI / 360) * d) * s, w = Math.round(0.10 * m), t = Math.round(0.11 * m), x = Math.round((p.x * 0.5 + 0.5) * W - w / 2), y = Math.round((p.y * 0.5 + 0.5) * H - t / 2);
  return w > 3 && t > 3 && x >= 0 && y >= 0 && x + w <= W && y + t <= H ? [x, y, Math.min(w, 160), Math.min(t, 176)] : null;
}
function faceAsk() { // hand the order over; the answer comes a few pictures later
  const F = FACE_LIGHT, gl = R.renderer.getContext(), q = faceBox(); if (!q || !gl.fenceSync) return; const n = q[2] * q[3] * 4;
  R.renderer.setRenderTarget(null); F.buf = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, F.buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ); // three or four times in a talk: a new one each time
  gl.readPixels(q[0], q[1], q[2], q[3], gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); F.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); F.n4 = n; F.lit = F.k; F.asked = F.on;
}
function faceAnswer() { // how bright the face is, as a root; -1: not there yet
  const F = FACE_LIGHT, gl = R.renderer.getContext(), st = gl.clientWaitSync(F.sync, 0, 0); if (st === gl.TIMEOUT_EXPIRED) return -1; gl.deleteSync(F.sync); F.sync = null; if (st === gl.WAIT_FAILED) return -1;
  const a = new Uint8Array(F.n4), l = []; let some = 0; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, F.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(F.buf); F.buf = null;
  const lin = v => Math.pow(v / 255, 2.2); for (let i = 0; i < a.length; i += 28) { some |= a[i] | a[i + 1] | a[i + 2]; l.push(0.21 * lin(a[i]) + 0.72 * lin(a[i + 1]) + 0.07 * lin(a[i + 2])); } l.sort((x, y) => x - y); if (!some) return -1; /* an empty canvas, not a dark face */ return Math.sqrt(l[Math.floor(l.length * 0.65)]);
}
function meterFace() {
  const F = FACE_LIGHT, dt = R.realDt || 0, off = !G.dialogue || !!G.cine || !!R.picture || typeof PAGE === 'object' && !!PAGE.film, v = TALK.k > 0.35 && !off && G.planet && G.planet.id !== 'nocturne' && !G.paused ? talkPartner() : null, u = v && v.model.userData;
  if (F.old && !(F.old.lamp.value = Math.max(0, F.old.lamp.value - dt * 3))) F.old = null;
  if (u && u.lamp && u !== F.on) { if (F.old) F.old.lamp.value = 0; F.old = F.on; const again = u.lampTalk === G.dialogue; Object.assign(F, { on: u, k: u.lamp.value, to: again ? u.lampTo : 0, n: again ? 9 : 0, wait: 0.15, was: null, lost: 0 }); if (F.old === u) F.old = null; } // two who speak in turn are measured once each
  if (!F.on) return; const to = off ? 0 : F.to; F.k = damp(F.k, to, 6, dt); if (Math.abs(F.k - to) < 0.004) F.k = to; F.on.lamp.value = F.k; if (off) { if (!F.k && !G.dialogue) F.on = null; return; } // half a second to come, half a second to go
  if (F.sync) { const l = faceAnswer(); if (l < 0 || F.asked !== F.on) { if (!F.sync && ++F.lost > 5) F.n = 9; return; } F.last = l; // the first answer sets a lamp by the colour of the skin, the next ones by what that lamp has done; a little too much stays, for a face that grows bright and dark again is seen more
    const more = F.want - l, slope = F.was && F.lit - F.was[0] > 0.1 ? clamp((l - F.was[1]) / (F.lit - F.was[0]), 0.05, 0.22) : 0.125; F.n++; if (F.was && F.lit - F.was[0] > 0.3 && l - F.was[1] < 0.02 * (F.lit - F.was[0])) { F.to = Math.min(F.to, 0.5); F.n = 9; } /* the lamp changes nothing there: something else stands before the face */ else if (more > 0.012 || more < -F.over && F.lit > 0) F.to = clamp(F.lit + more / slope, 0, F.was ? F.most : F.first); else F.n = 9; F.was = [F.lit, l]; F.wait = 0.05; if (u) { u.lampTalk = G.dialogue; u.lampTo = F.to; } return; }
  const pic = R.renderer.info.render.frame; if (F.n >= 3 || !u || pic === F.pic) return; F.pic = pic; F.wait -= dt; if (F.wait <= 0 && Math.abs(F.k - F.to) < 0.02 * Math.max(0.2, F.to) && (TALK.k > 0.97 || F.n === 0 && TALK.k > 0.6)) faceAsk();
}
