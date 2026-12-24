// smokebody.js : Old Smoke as a modelled truck (assets/oldsmoke.js). It has the measures of makeSmoke() in js/longroad.js: x forward,
// deck at y = 0, 16 x 7 m, and the same userData { wheels, chimneys, horn, rail }.
//   keshSmoke()   takes the place of makeSmoke(); while the model is not unpacked, or if it ever fails, it returns makeSmoke()
// The file is unpacked after the other models of Kesh (js/raiders.js) and wears their pictures: its own copies are closed at once.
// Load after js/longroad.js.
const SMOKE_MODEL = { asked: null };
function loadSmokeModel() {
  if (SMOKE_MODEL.asked || !KESH.ready || !window.SF_ASSETS || !SF_ASSETS.oldsmoke) return SMOKE_MODEL.asked;
  return SMOKE_MODEL.asked = parseGlb('oldsmoke').then(g => {
    SF_ASSETS.oldsmoke = null; const lent = { Kesh: KESH.mat }, own = new Set(), found = [], flag = KESH.n.RustCart_flag;
    for (const o of Object.values(KESH.n)) if (o.isMesh && o.material.name === 'Kesh_glow') lent.Kesh_glow = o.material; if (flag) flag.traverse(o => { if (o.isMesh) lent.Kesh_flag = o.material; });
    g.scene.updateMatrixWorld(true); g.scene.traverse(o => {
      if (o.isMesh) { const m = o.material, q = lent[m.name]; o.castShadow = m.name !== 'Kesh_glow'; if (q) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[k]) own.add(m[k]); o.material = q; m.dispose(); } }
      if (/^OldSmoke/.test(o.name)) found.push(o);
    });
    for (const t of own) { if (t.image && t.image.close) t.image.close(); t.dispose(); }
    for (const o of found) KESH.n[o.name] = o;
    if (onRoad() && CV.root && LR.truck && LR.truck.v.userData.plain) dressTruck(LR.truck);
  }).catch(e => console.warn('Old Smoke keeps its simple shape', e));
}
{ const f = loadKeshModels; loadKeshModels = function () { const q = f(); return q && q.then(loadSmokeModel); }; }
// When you leave Kesh the shapes go back too (keshRests gives back the pictures); they are sent again if you return.
{ const f = keshRests; keshRests = function () { f(); for (const [k, o] of Object.entries(KESH.n)) if (/^OldSmoke/.test(k)) o.traverse(q => { if (q.isMesh) q.geometry.dispose(); }); }; }
// What makeSmoke() has at the bow and the model does not: the two pipes its smoke comes from (BOW_TRAIL in js/roadwind.js) and the wheel
// nobody holds while Raxa fights. Same shapes and places as there, packed into one draw.
function smokeBow() {
  const g = new THREE.Group(), M = cvMats(), p = cvPut(g), K = scanMaterial('#4c423e', 'paint', 1.4, { metalness: 0.25, roughness: 0.8 }), rust = scanMaterial('#6d3b22', 'paint', 1.6, { metalness: 0.4, roughness: 0.7 }), red = scanMaterial('#a83020', 'paint', 1.4, { metalness: 0.3, roughness: 0.6 });
  for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.17, 0.2, 2.6, 12), K, 7.9, 1.2, s * 3.1); p(new THREE.CylinderGeometry(0.3, 0.17, 0.34, 12), rust, 7.9, 2.6, s * 3.1); for (const y of [0.5, 1.6]) p(new THREE.TorusGeometry(0.2, 0.05, 6, 16), red, 7.9, y, s * 3.1, Math.PI / 2); }
  p(new THREE.CylinderGeometry(0.1, 0.16, 1.1, 8), M.bronze, 7.0, 0.55, 0); p(new THREE.TorusGeometry(0.62, 0.05, 8, 26), M.bronze, 6.86, 1.35, 0, 0, Math.PI / 2, 0); for (let i = 0; i < 4; i++) p(new THREE.CylinderGeometry(0.028, 0.028, 1.6, 6), M.dark, 6.86, 1.35, 0, i * Math.PI / 4);
  packTown(g); return g;
}
// A game saved on the truck begins with the simple one: it changes clothes when the model is there. What rolls on the deck comes along.
function dressTruck(T) { if (T.rail || T.v.userData.chimneys.some(c => c.userData.fell)) return; const old = T.v, v = keshSmoke(); v.position.copy(old.position); v.rotation.copy(old.rotation); CV.root.add(v); for (const q of T.loose) v.add(q.v); T.v = v; T.trail = null; cvDrop(old); }
function keshSmoke() {
  if (!KESH.n.OldSmoke_body || !KESH.n.OldSmoke_low_body) { const v = makeSmoke(); v.userData.plain = true; return v; }
  const v = new THREE.Group(), part = (n, at = 34) => { const g = keshPart('OldSmoke_' + n, 'OldSmoke_low_' + n, at); v.add(g); return g; };
  part('body'); v.add(smokeBow()); const rail = part('rail'), chimneys = [part('chimneyL'), part('chimneyR')], horn = part('horn'), wheels = [0, 1, 2].flatMap(i => [part(`wheel${i}R`), part(`wheel${i}L`)]);
  thinShadows(v, 1.4); // the horn and the flag throw none
  Object.assign(v.userData, { wheels, chimneys, horn, rail }); return v;
}
