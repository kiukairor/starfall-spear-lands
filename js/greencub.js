// greencub.js : the Night Panther's modelled body (assets/green.js, helper js/cubbody.js). Until it is unpacked, or if it ever fails, js/greenfolk.js draws the sculpted cat.
// It chooses its clip from what q does (v, low, sit, paw, look); mossClip(q, name, once, speed) from js/greenmoss.js plays one until told otherwise.
// Clips: stand walk prowl trot run stare slowblink bow crouch pounce swipe snarl cling offer sit lie sleep shake. pounce strikes at 0.70 s, swipe at 0.38 s.
const CUBB = { ask: null, g: null, B: null };
function loadCub() {
  if (CUBB.ask || !window.SF_ASSETS || !SF_ASSETS.night_panther || !THREE.GLTFLoader || !window.PantherBody) return;
  CUBB.ask = parseGlb('night_panther').then(g => { SF_ASSETS.night_panther = null; CUBB.B = new PantherBody(g); CUBB.B.material.roughness = 1.35; CUBB.g = CUBB.B.root; }).catch(e => console.warn('The panther keeps its simple shape', e));
}
{ const plain = GF_BODY.cub; GF_BODY.cub = q => { if (q !== GREEN.cub) return plain(q); loadCub(); if (!CUBB.g) { const b = plain(q); b.waits = () => !!CUBB.g; return b; } const b = { g: new THREE.Group(), tall: 1.0 }; b.g.add(CUBB.g); b.free = () => CUBB.g.removeFromParent(); b.pose = cubPose; return b; }; }
const cubV = new THREE.Vector3();
function cubPose(q, dt, t) {
  const B = CUBB.B, c = q.clip, v = q.v / q.size; if (c) { B.play(c.name); B.speed(c.name, c.speed || 1); }
  else if (v > 0.12) B.move(v, q.low > 0.2 && v < 2.2 ? 'prowl' : undefined); else if (q.paw > 0) B.play('offer'); else if (q.sit > 0.45) B.play(q.rest ? 'lie' : 'sit', { fade: 0.6 });
  else if (q.low > 0.7) B.play('crouch', { fade: 0.4 }); else if (q.low > 0.2) B.play('stare', { fade: 0.5 }); else if (!/slowblink|bow|shake/.test(B.now) || !B.clips[B.now].isRunning()) B.play('stand', { fade: 0.5 });
  const k = q.ember ?? 1, day = GREEN.rich || 0; B.ember(3 * k * (1 - 0.6 * day)); B.eyes(mix(3, 1.2, day) * clamp(k * 3, 0, 1));
  B.look(q.look ? cubV.set(q.look.x, q.look.y ?? hillAt(q.look.x, q.look.z) + 1.35, q.look.z) : null); B.reach = gfxLevel().near ?? 1; B.update(dt, Math.hypot(q.x - R.camera.position.x, q.z - R.camera.position.z) / q.size);
}
