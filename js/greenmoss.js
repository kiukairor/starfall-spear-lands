// greenmoss.js : the moss-back's modelled body (assets/green.js, helper js/mossbody.js). Until it is unpacked, or if it ever fails, js/greenfolk.js draws simple shapes.
//   mossClip(q, name, once)   play a clip of the model until told otherwise; mossClip(q, null): it chooses by itself from what q does
//   mossThorns(n)             the thorns of ink that stick in its back and move with it (stepMoss in js/verdant.js says how far each one is out)
// Clips: stand walk trot rub lower low raise thump pulled kneel breath getup sigh liedown rest lookback crouch sit give bump.
const THORN_BIG = 1.55, MOSSB = { ask: null, g: null, B: null, thorn: null, held: [] };
function loadMoss() {
  if (MOSSB.ask || !window.SF_ASSETS || !SF_ASSETS.mossback || !THREE.GLTFLoader || !window.OldMoss) return; MOSSB.ask = Promise.all([parseGlb('mossback'), parseGlb('ink_thorn')]).then(([g, t]) => {
    SF_ASSETS.mossback = SF_ASSETS.ink_thorn = null; const B = MOSSB.B = new OldMoss(g); B.high.material.roughness = 0.9; MOSSB.g = B.root; MOSSB.thorn = t.scene; t.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = thornMaterial(o.material); } });
  }).catch(e => console.warn('The moss-back keeps its simple shape', e));
}
// Wet, black and shining, with a cold edge: the one thing up there that does not belong to it. It stays real where the world is only scratches.
function thornMaterial(old) {
  const m = new THREE.MeshStandardMaterial({ map: old.map, normalMap: old.normalMap, color: '#17191f', roughness: 0.07, metalness: 0.25, defines: { STANDARD: '', FIGURE: '' } });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float nv = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += vec3(0.42, 0.62, 0.92) * (1.5 * nv * nv * nv * nv + 0.10 * nv); }'); }; m.customProgramCacheKey = () => 'thorn1'; return m;
}
function mossClip(q, name, once, speed = 1) { if (q.clip && name && q.clip.name === name) { q.clip.speed = speed; return; } q.clip = name ? { name, once: !!once, speed } : null; }
{ const plain = GF_BODY.moss; GF_BODY.moss = q => { loadMoss(); if (!MOSSB.g) { const b = plain(q); b.plain = true; return b; } const b = { g: new THREE.Group(), tall: 3.3 }; b.g.add(MOSSB.g); b.free = () => { mossThorns(0); MOSSB.g.removeFromParent(); }; b.pose = (o, dt, t) => mossModelPose(o, dt, t); return b; }; }
const mossV = new THREE.Vector3(), mossE = new THREE.Vector3();
function mossPlay(name, speed = 1, fade = 0.45) { const B = MOSSB.B; if (B.now !== name) B.play(name, { fade }); B.speed(name, speed); }
function mossModelPose(q, dt, t) {
  const B = MOSSB.B, c = q.clip; if (c) mossPlay(c.name, c.speed, /pulled|thump/.test(c.name) ? 0.15 : 0.5);
  else if (q.jolt > 0.6 && B.now !== 'bump' && q.v < 1) { mossPlay('bump', 1, 0.1); q.bumpT = 0.9; } else if (q.bumpT > 0) q.bumpT -= dt;
  else if (q.v > 2.3) mossPlay('trot', clamp(q.v / 5.6, 0.55, 1.6), 0.25); else if (q.v > 0.2) mossPlay('walk', clamp(q.v / (0.99 * q.size), 0.6, 2.4), 0.25);
  else if (q.low > 0.45) mossPlay('crouch', 1, 0.35); else if (q.sit > 0.45) mossPlay(q.rest ? 'rest' : 'sit', 1, 0.7); else mossPlay('stand', 1, 0.5);
  B.look(q.look && !(c && /kneel|breath|getup|lookback|pulled|thump/.test(c.name)) ? mossV.set(q.look.x, (q.look.y ?? hillAt(q.look.x, q.look.z) + 1.4), q.look.z) : null); B.point(q.ear ? mossE.set(q.ear.x, hillAt(q.ear.x, q.ear.z) + 3 * q.size, q.ear.z) : null);
  B.reach = gfxLevel().near ?? 1; B.update(dt, Math.hypot(q.x - R.camera.position.x, q.z - R.camera.position.z) / q.size);
}
function mossThorns(n) { // 0..3 of them in its back
  const B = MOSSB.B; if (!B) return; for (let i = 0; i < 3; i++) if (!!B.held[i] !== (i < n)) { B.thorn(i, i < n ? MOSSB.thorn.clone() : null); if (i >= n) B.wound(i, 0); else B.held[i].scale.setScalar(THORN_BIG / GF_INFO.moss.size); }
}
function mossThornAt(i, k, t) { // k: 0 deep in, 1 out, 2 gone
  const B = MOSSB.B, o = B && B.held[i]; if (!o) return; const s = THORN_BIG / GF_INFO.moss.size, up = Math.min(k, 1); o.visible = k < 2; o.position.set(k > 0 && k < 1 ? Math.sin(t * 31) * 0.008 : 0, (up * 0.62 + Math.max(0, k - 1) * 2.2) * s, 0); o.rotation.z = o.rotation.z + (k > 1 ? 0.06 : 0); o.scale.setScalar(s * (k > 1 ? Math.max(0.01, 2 - k) : 1)); B.wound(i, clamp(1 - Math.max(0, k - 1), 0, 1) * (0.86 + 0.14 * Math.sin(t * 2.2 + i)));
}
