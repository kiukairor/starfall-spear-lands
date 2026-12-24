// greenqueen.js : the Queen of Verdant on the stage (her body: js/queenbody.js + assets/queen.js). Until it is unpacked, or if it ever
// fails, js/greenfolk.js draws the plain one.
//   q.clip = { name, then }   ill · lift_head · torn · wings_open · stand · bow · rest; queenPlay(q, name, then) sets it
//   q.grey (1 the colour is gone, 0 all of it is back)      q.look = { x, z }: she follows it, slowly
const QUEENB = { ask: null, gltf: null, Q: null };
function loadQueen() {
  if (QUEENB.ask || !window.SF_ASSETS || !SF_ASSETS.queen || !window.QueenBody) return; QUEENB.ask = parseGlb('queen').then(g => { SF_ASSETS.queen = null; QUEENB.gltf = g; QUEENB.Q = new QueenBody(g); queenRain(QUEENB.Q); }).catch(e => console.warn('The Queen keeps her simple shape', e));
}
// Rain runs over her: thin threads of water that find their way down the bone and the wet fur.
const QRAIN = { uRain: { value: 1 } };
function queenRain(Q) {
  const m = Q.material, f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); Object.assign(s.uniforms, QRAIN); s.vertexShader = 'varying vec3 vRp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRp = position;');
    s.fragmentShader = `varying vec3 vRp; uniform float uRain; float qrH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float qrain(vec3 p, float tm) { float a = atan(p.x, p.z + 0.4) * 34.0 + 0.9 * sin(p.y * 9.0 + p.x * 14.0), i = floor(a), h = qrH(vec2(i, 3.0)), x = abs(fract(a) - 0.5), run = fract(p.y * (0.55 + 0.4 * h) + tm * (0.10 + 0.22 * h) + h * 7.0), th = smoothstep(0.26, 0.06, x) * step(0.42, h); return th * (0.35 + 0.65 * smoothstep(0.16, 0.0, run)); }\n` + s.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { float w = qrain(vRp, uTime) * uRain * (1.0 - smoothstep(14.0, 34.0, vViewPosition.z)); roughnessFactor = mix(roughnessFactor, 0.06, w * 0.9); diffuseColor.rgb *= 1.0 - 0.35 * w; totalEmissiveRadiance += vec3(0.16, 0.19, 0.21) * w * (0.25 + diffuseColor.rgb * 1.6); }`); };
  m.customProgramCacheKey = () => 'queen1rain'; m.needsUpdate = true;
}
function queenPlay(q, name, then) { q.clip = { name, then: then || null }; }
{ const plain = GF_BODY.queen; GF_BODY.queen = q => {
  loadQueen(); const Q = QUEENB.Q; if (!Q) { const b = plain(q); b.waits = () => !!QUEENB.Q; return b; }
  const b = { g: new THREE.Group(), tall: 11, Q, at: '' }, eye = new THREE.Vector3(); b.g.add(Q.root); b.free = () => Q.root.removeFromParent(); b.colour = (i, k) => Q.colour(i, k); Q.now = ''; Q.lookAt = null;
  b.pose = (o, dt, t) => {
    const c = o.clip || { name: 'ill' }; if (b.at !== c.name) { b.at = c.name; Q.play(c.name, { then: c.then || undefined, fade: Q.now ? 0.9 : 0 }); }
    if (!b.five) Q.heal(1 - o.grey); else Q.bloom(clamp((1 - o.grey - 0.8) / 0.2, 0, 1)); if (o.look) { eye.set(o.look.x, hillAt(o.look.x, o.look.z) + 1.5, o.look.z); Q.look(eye); } else Q.look(null);
    QRAIN.uRain.value = 1 - (GREEN.rich || 0); Q.update(dt, Math.hypot(o.x - R.camera.position.x, o.z - R.camera.position.z));
  };
  return b; }; }
