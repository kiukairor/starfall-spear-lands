// greenmoss.js : the moss-back's modelled body (assets/green.js). Until it is unpacked, or if it ever fails, js/greenfolk.js draws simple shapes.
//   mossClip(q, name, once)   play a clip of the model until told otherwise; mossClip(q, null): it chooses by itself from what q does
// Clips: stand walk trot rub lower low raise thump sigh fall happy getup liedown rest lookback crouch sit give bump.
const MOSSB = { ask: null, g: null };
function loadMoss() {
  if (MOSSB.ask || !window.SF_ASSETS || !SF_ASSETS.mossback || !THREE.GLTFLoader) return; MOSSB.ask = parseGlb('mossback').then(g => {
    SF_ASSETS.mossback = null; const root = new THREE.Group(), s = g.scene, M = Object.assign(MOSSB, { g: root, mix: new THREE.AnimationMixer(s), clips: g.animations, bones: {}, act: null, clip: '' }); root.add(s);
    s.traverse(o => { if (o.isBone) M.bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; M[/low/.test(o.name) ? 'low' : 'high'] = o; } }); if (M.low && M.high) M.low.material = M.high.material; if (M.high) { M.high.material.color.set('#6f7566'); M.high.material.roughness = 0.95; }
  }).catch(e => console.warn('The moss-back keeps its simple shape', e));
}
function mossPlay(name, once, speed = 1, fade = 0.3) {
  const M = MOSSB, c = THREE.AnimationClip.findByName(M.clips, name); if (!c) return; if (M.clip === name) { M.act.timeScale = speed; return; } const a = M.mix.clipAction(c); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once; a.setEffectiveWeight(1).setEffectiveTimeScale(speed).play(); if (M.act && M.act !== a) a.crossFadeFrom(M.act, fade, false); M.act = a; M.clip = name;
}
function mossClip(q, name, once, speed = 1) { if (q.clip && name && q.clip.name === name) { q.clip.speed = speed; return; } q.clip = name ? { name, once: !!once, speed } : null; }
{ const plain = GF_BODY.moss; GF_BODY.moss = q => { loadMoss(); if (!MOSSB.g) { const b = plain(q); b.plain = true; return b; } const b = { g: new THREE.Group(), tall: 3.3 }; b.g.add(MOSSB.g); b.free = () => MOSSB.g.removeFromParent(); b.pose = (o, dt, t) => mossModelPose(o, dt, t); return b; }; }
const mossAngle = (q, P) => clamp(angleTo(q.a, Math.atan2(P.z - q.z, P.x - q.x)), -1, 1);
function mossModelPose(q, dt, t) {
  const M = MOSSB, c = q.clip; if (c) mossPlay(c.name, c.once, c.speed);
  else if (q.jolt > 0.6 && M.clip !== 'bump' && q.v < 1) { mossPlay('bump', true, 1, 0.1); q.bumpT = 0.9; } else if (q.bumpT > 0) q.bumpT -= dt;
  else if (q.v > 2.3) mossPlay('trot', false, clamp(q.v / 4.5, 0.55, 1.9), 0.25); else if (q.v > 0.2) mossPlay('walk', false, clamp(q.v / 0.99, 0.6, 2.4), 0.25);
  else if (q.low > 0.45) mossPlay('crouch', false, 1, 0.35); else if (q.sit > 0.45) mossPlay(q.rest ? 'rest' : 'sit', false, 1, 0.7); else mossPlay('stand', false, 1, 0.35);
  M.mix.update(dt); const B = M.bones; q.neck = damp(q.neck || 0, q.look && !(q.clip && /fall|happy|getup|lookback/.test(q.clip.name)) ? -mossAngle(q, q.look) * 0.8 : 0, 3, dt); if (B.head) { B.head.rotation.y += q.neck; B.head.rotation.x += q.nod * 0.35; }
  if (q.ear && B.ear_l) { const l = mossLocal(q, q.ear.x, q.ear.z), a = Math.atan2(l.x, -l.z + 1.2), f = Math.sin(t * 8) * 0.09; B.ear_l.rotation.y += clamp(0.75 - a * 0.35, 0.2, 1.3) + f; B.ear_l.rotation.z += l.x > 0 ? 0.35 : 0.75; B.ear_r.rotation.y -= clamp(0.75 + a * 0.35, 0.2, 1.3) + f; B.ear_r.rotation.z -= l.x > 0 ? 0.75 : 0.35; }
  const far = Math.hypot(q.x - R.camera.position.x, q.z - R.camera.position.z) > 20 * gfxLevel().near; if (M.low && M.high) { M.low.visible = far; M.high.visible = !far; }
}
