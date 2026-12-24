// kesh.js : how the models in kesh.glb come into the game. Plain script, needs three and (if there) the list LODS of js/sculpt.js.
//   parseGlb('kesh').then(keshLoad)   once; after that
//   keshCart()                        a rust cart: Group, looks along +z, userData { body, wheels, flag }, same places as makeCart()
//   keshRaider(person, i)             puts look i (0..3) on a man made by makeEnemyModel / makeRealHuman; call it BEFORE rimLight
//   keshSmoke()                       Old Smoke: Group, x forward, deck at y = 0, userData as makeSmoke()  (js/smokebody.js)
//   keshBuggy()                       the sail buggy without its cloth
const KESH = { ready: false, n: {}, look: 0 };
function keshLoad(g) {
  g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.name) KESH.n[o.name] = o; });
  g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.name === 'Kesh') { KESH.mat = KESH.mat || m; } if (m.name === 'Kesh_glow') m.emissiveIntensity = 1.6; if (m.map) m.map.anisotropy = 4; o.castShadow = m.name !== 'Kesh_glow'; o.receiveShadow = true; });
  KESH.ready = true; return KESH;
}
const keshLod = (m, lo, at) => { if (typeof LODS !== 'undefined' && lo) LODS.push({ m, lo, hi: m.geometry, at, lost: 0 }); return m; };
function keshPart(name, low, at = 16) { // a copy of one node; its far version takes over by itself
  const src = KESH.n[name], far = low && KESH.n[low], out = new THREE.Group(); out.name = name; out.position.copy(src.position); const list = o => o.isMesh ? [o] : o.children.filter(q => q.isMesh), F = far ? list(far) : [];
  for (const o of list(src)) { const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = o.castShadow; m.receiveShadow = true; const f = F.find(q => q.material.name === o.material.name); keshLod(m, f && f.geometry, at); out.add(m); } return out;
}
function keshCart() {
  const v = new THREE.Group(), body = new THREE.Group(), flag = keshPart('RustCart_flag', 'RustCart_low_flag'); body.add(...keshPart('RustCart_body', 'RustCart_low_body').children, flag); v.add(body);
  const wheels = ['FL', 'FR', 'BL', 'BR'].map(k => { const w = keshPart('RustCart_wheel' + k, 'RustCart_low_wheel' + k); if (k[1] === 'R') { const t = new THREE.Group(); t.rotation.y = Math.PI; t.add(...w.children); w.add(t); } v.add(w); return w; });
  v.userData = { kind: 'cart', height: 2.7, body, wheels, flag }; return v;
}
// mood: no sweet-shop wraps. Every strong colour is bleached to sand and grey; only red stays, faded.
function sandCloth(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec3 q = diffuseColor.rgb; float hi = max(q.r, max(q.g, q.b)), l = dot(q, vec3(0.3, 0.6, 0.1)), sat = (hi - min(q.r, min(q.g, q.b))) / max(hi, 0.001), red = step(q.g, q.r * 0.3) * step(q.b, q.r * 0.3); diffuseColor.rgb = 0.74 * mix(q, mix(l * vec3(1.06, 0.96, 0.80), vec3(0.24, 0.045, 0.03) * (0.4 + 2.0 * l), red), 0.8 * smoothstep(0.3, 0.65, sat)); }'); };
  m.customProgramCacheKey = () => 'sandcloth'; return m;
}
function keshRaider(person, i = KESH.look++) {
  const hi = KESH.n['Raider_' + (((i % 4) + 4) % 4)], lo = KESH.n['Raider_low_' + (((i % 4) + 4) % 4)]; let main = null; const all = []; person.traverse(o => { if (o.isSkinnedMesh) { all.push(o); if (!main && o.material.colorWrite !== false && !(o.layers.mask === 4)) main = o; } });
  if (!main) return person; const bones = hi.skeleton.bones.map(b => person.getObjectByName(b.name)); if (bones.some(b => !b)) return person;
  const sk = new THREE.Skeleton(bones, hi.skeleton.boneInverses), I = new THREE.Matrix4(), old = main.geometry; main.geometry = hi.geometry; main.material = sandCloth(hi.material.clone()); main.bind(sk, I); main.frustumCulled = false;
  for (const o of all) if (o !== main) { o.geometry = lo.geometry; o.bind(sk, I); o.frustumCulled = false; } // the shadow is cast by the light version
  let known = false; if (typeof LODS !== 'undefined') { for (const l of LODS) if (l.m === main) { l.hi = hi.geometry; l.lo = lo.geometry; known = true; } if (!known) keshLod(main, lo.geometry, 9.5); }
  void old; person.userData.raiderLook = i; return person;
}
