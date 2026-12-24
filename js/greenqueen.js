// greenqueen.js : the Queen of Verdant on the stage (her body: js/queenbody.js + assets/queen.js). Until it is unpacked, or if it ever
// fails, js/greenfolk.js draws the plain one.
//   q.clip = { name, then }   ill · lift_head · torn · wings_open · stand · bow · rest; queenPlay(q, name, then) sets it
//   q.grey (1 the colour is gone, 0 all of it is back)      q.look = { x, z }: she follows it, slowly
const QUEENB = { ask: null, gltf: null, Q: null };
function loadQueen() {
  if (QUEENB.ask || !window.SF_ASSETS || !SF_ASSETS.queen || !window.QueenBody) return; QUEENB.ask = parseGlb('queen').then(g => { SF_ASSETS.queen = null; QUEENB.gltf = g; QUEENB.Q = new QueenBody(g); }).catch(e => console.warn('The Queen keeps her simple shape', e));
}
function queenPlay(q, name, then) { q.clip = { name, then: then || null }; }
{ const plain = GF_BODY.queen; GF_BODY.queen = q => {
  loadQueen(); const Q = QUEENB.Q; if (!Q) { const b = plain(q); b.waits = () => !!QUEENB.Q; return b; }
  const b = { g: new THREE.Group(), tall: 11, Q, at: '' }, eye = new THREE.Vector3(); b.g.add(Q.root); b.free = () => Q.root.removeFromParent(); b.colour = (i, k) => Q.colour(i, k); Q.now = ''; Q.lookAt = null;
  b.pose = (o, dt, t) => {
    const c = o.clip || { name: 'ill' }; if (b.at !== c.name) { b.at = c.name; Q.play(c.name, { then: c.then || undefined, fade: Q.now ? 0.9 : 0 }); }
    if (!b.five) Q.heal(1 - o.grey); else Q.bloom(clamp((1 - o.grey - 0.8) / 0.2, 0, 1)); if (o.look) { eye.set(o.look.x, hillAt(o.look.x, o.look.z) + 1.5, o.look.z); Q.look(eye); } else Q.look(null);
    Q.update(dt, Math.hypot(o.x - R.camera.position.x, o.z - R.camera.position.z));
  };
  return b; }; }
