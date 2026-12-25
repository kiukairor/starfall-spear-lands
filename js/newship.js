// The Lumen since release 9: one file holds the ship and her wreck (assets/ship.js, helper in js/lumen.js). This is the only
// place that knows about it. Until it is loaded, or where it cannot be, the old ship of js/models.js stands in everywhere.

const NS = { g: null, load: false, wreck: null };
const shipBody = s => (s && s.userData.lumen) || null; // the LumenShip inside a ship pivot; nothing while the old one stands in
function loadShip() {
  if (NS.load) return; NS.load = true; if (!window.SF_ASSETS || !SF_ASSETS.lumen || !THREE.GLTFLoader || typeof LumenShip !== 'function') return;
  parseGlb('lumen').then(g => {
    g.scene.traverse(o => { if (o.isMesh) o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); }); // she moves her wings, and the hills lift her: one generous ball
    NS.g = g; if (WK.g && WK.g.parent) dressWreck();
  }).catch(e => console.warn('The new ship could not be loaded.', e));
}
// Every copy moves itself while somebody looks at it: gear, canopy, feathers, near and far.
function newBody(look) {
  const L = new LumenShip(NS.g, true), at = new THREE.Vector3(); let last = 0; L.look(look); L.down = true;
  const tick = (r, s, cam) => { const now = SC_TIME.value; if (now === last) return; const dt = clamp(now - last, 0, 0.1); last = now; L.distance(cam.position.distanceTo(at.setFromMatrixPosition(L.root.matrixWorld)) * (cam.isPerspectiveCamera ? cam.fov / 50 : 1)); L.update(dt); };
  L.root.traverse(o => { if (o.isMesh) { o.frustumCulled = true; o.onBeforeRender = tick; } }); return L;
}
// In the side of the old hull, rusted: the lid of a pot. Who mends a starship with a pot lid? The new one of js/lumen.js sits at the same place.
function potLid() {
  const g = geo('pot-lid', () => mergeAll([placed(new THREE.CylinderGeometry(0.27, 0.285, 0.03, 26), 0, 0.03, 0), placed(new THREE.SphereGeometry(0.255, 22, 7, 0, TAU, 0, 1.0), 0, 0.005, 0, 0, 0, 0, 1, 0.36, 1), placed(new THREE.TorusGeometry(0.275, 0.014, 6, 28), 0, 0.028, 0, Math.PI / 2), placed(new THREE.SphereGeometry(0.05, 12, 9), 0, 0.135, 0), ...[0.4, 2.5, 4.6].map(a => placed(new THREE.SphereGeometry(0.02, 7, 5), Math.cos(a) * 0.235, 0.05, Math.sin(a) * 0.235))]));
  const m = new THREE.Mesh(g, scanMaterial('#5a3420', 'plaster', 0.6, { roughness: 0.96, metalness: 0.15 })); m.position.set(0.685, 0.285, -0.36); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.63, 0.77, 0.04).normalize()); m.castShadow = m.receiveShadow = true; return m;
}
function makeNewShip(look, broken) { // the same shape as makeShipModel gives: a pad, and the ship on it as userData.ship
  const g = new THREE.Group(), ship = new THREE.Group(), L = newBody(look); mesh(cyl(4.6, 4.9, 0.16, 40), mat('#5c5f62', { rough: 0.9, tex: 'stone' }), 0, 0.08, 0, g).receiveShadow = true;
  g.add(ship); ship.add(L.root); if (look === 'plain') ship.add(potLid()); ship.position.y = 1.2; g.userData.ship = ship; ship.userData.lumen = L; L.parked();
  if (broken) { const dull = new Map(); L.glow(0, 0, 0, 0); L.canopy(true, true); ship.rotation.set(0.03, 0, 0.05); ship.position.y = 1.16; L.root.traverse(o => { if (o.isMesh && o.material.name === 'Lumen_hull') { if (!dull.has(o.material)) { const m = o.material.clone(); m.color.multiplyScalar(0.5); m.roughness = 1; dull.set(o.material, m); } o.material = dull.get(o.material); } }); return g; }
  for (const s of [-1, 1]) { glow('#7fc0ff', 1.5, s * 1.12, -0.12, -3.5, ship, 0.6); glow('#9fe8ff', 0.5, s * 4.12, -0.42, 1.0, ship, 0.8); } return g;
}
function shipLegs(ship, down, now) { // the one place where legs are drawn in or let down, for both ships
  const L = shipBody(ship); if (L) { if (L.down !== down || now) { L.down = down; L.gear(down, now); if (!down) L.canopy(false, now); } return; }
  ship.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height === 1.1) o.visible = down; });
}
// On the pad: she stands on her feet, and lets the ladder down when you come close.
function standShip(ship) {
  const L = shipBody(ship); if (!L) { ship.position.y += Math.sin(viewTime() * 1.5) * 0.08; return; }
  const p = G.player, s = shipPos(), near = dist(p.x, p.y, s.x, s.y) < 7.5 * PX && !(G.landT > 0) && !G.cine; if (G.landT > 0) shipLegs(ship, G.landT < 2.4, G.landT > 4.4); else if (!L.down) shipLegs(ship, true, true);
  if (near !== !!L.open) { L.open = near; L.canopy(near); }
}

function brokenShip() { // the last flight: she breaks behind the cockpit, and falls away in two halves
  const g = new THREE.Group(), L = newBody('mended'); L.flying(); L.split(true); g.add(L.root); return g;
}

// ---------- The wreck on Pyra ----------

function shipWreck() { return NS.g ? NS.wreck || (NS.wreck = new LumenWreck(NS.g)) : null; }
function wreckPiece(name) { const W = shipWreck(), P = W && W.pieces[name]; if (!P) return null; const n = P.node.clone(true), g = new THREE.Group(); n.position.set(0, 0, 0); n.quaternion.identity(); n.traverse(o => { if (/_(high|low)/.test(o.name)) o.visible = !/_low/.test(o.name); }); g.add(n); return g; }
function seeThrough(root) { // between you and the camera the wreck dissolves
  const M = new Map(); root.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.transparent) return; let m = M.get(o.material); if (!m) { M.set(o.material, m = o.material.clone()); if (o.material.onBeforeCompile) m.onBeforeCompile = o.material.onBeforeCompile; patchOccluder(m, true); } o.material = m; });
}
function dressWreck() { // the new wreck in the place of the old one
  const W = shipWreck(), g = WK.g; if (!W) return; g.clear(); g.add(W.root); W.root.position.set(0, 0, 0); W.aria.visible = false; for (const k in W.pieces) { const p = W.pieces[k]; p.node.visible = k !== 'wingL'; }
  WK.body = W; seeThrough(W.root); g.updateMatrixWorld(true); if (WK.lampG) { W.aria.getWorldPosition(WK.lampG.position); WK.lampG.position.y = Math.max(0.55, WK.lampG.position.y); WK.lampG.position.x += WK_DIR.x * 0.12; WK.lampG.position.z += WK_DIR.z * 0.12; }
  WK.wing.clear(); const w = wreckPiece('wingL'); w.quaternion.copy(W.pieces.wingL.lie.q); w.position.y = W.pieces.wingL.lie.p.y; seeThrough(w); WK.wing.add(w); WK.wing.position.y = 0; WK.wing.rotation.set(0, WK_YAW + 0.7, 0);
  if (WK.run) { const t = g.localToWorld(new THREE.Vector3(0, 0.6, -3.1)); WK.run.position.copy(t); }
}
