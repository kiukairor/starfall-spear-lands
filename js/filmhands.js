// Hands for the pictures that come close: the two that hold the folded page (js/page.js) and the empty one (js/walk.js).
// The model and its fingers: js/handbody.js. There is one pair; a film borrows it and gives it back.
const FHANDS = { ask: null, h: null, own: [] }, FHAND_BARE = [0.575, 0.298, 0.208], fhX = new THREE.Vector3(), fhY = new THREE.Vector3(), fhZ = new THREE.Vector3(), fhM = new THREE.Matrix4(), fhT = new THREE.Vector3(), fhQ = new THREE.Quaternion(), fhP = new THREE.Vector3();
function askHands() { // early enough: when the night on Haven begins, and when he stands under the Gate
  if (FHANDS.ask || !window.SF_ASSETS || !SF_ASSETS.film_hands || !window.FilmHands || !THREE.GLTFLoader) return; FHANDS.ask = parseGlb('film_hands').then(g => { FHANDS.h = new FilmHands(g); }).catch(() => {});
}
// left and right: 'bare', 'glove' or '' (not there). skin: the hero's own tone. Returns the pair, or null when it is not loaded (then the film does without).
function borrowHands(parent, left, right, skin) {
  const H = FHANDS.h; if (!H) { askHands(); return null; } H.reset(); for (const n in H.mesh) H.mesh[n].visible = n === left + '_l' || n === right + '_r';
  const m = Object.values(H.mesh)[0].material; m.color.set('#ffffff'); if (skin) { const c = skinColorFor(null, { userData: { skinAvg: new THREE.Color(...FHAND_BARE) } }, skin); m.color.setRGB(Math.min(1.25, c.r), Math.min(1.25, c.g), Math.min(1.25, c.b)); }
  parent.add(H.root); return H;
}
function returnHands() { for (const w of FHANDS.own) w.scale.setScalar(1); FHANDS.own.length = 0; const H = FHANDS.h; if (!H || !H.root.parent) return; H.root.removeFromParent(); for (const n in H.mesh) { const o = H.mesh[n]; o.geometry.dispose(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (o.material[k]) o.material[k].dispose(); } } // the graphics card gets its memory back; three sends it again when they are next needed
const hideOwnHand = w => { if (!FHANDS.own.includes(w)) FHANDS.own.push(w); w.scale.setScalar(0.01); }; // the body's simple hand makes room inside the sleeve
// Turn hand k so that its fingers run along f and its palm looks along n (world), then move it until the tip of finger t lies on p.
function pinHand(H, k, f, n, t, p) {
  fhZ.copy(f).normalize(); fhY.copy(n).multiplyScalar(-1).addScaledVector(fhZ, fhZ.dot(n)).normalize(); fhX.crossVectors(fhY, fhZ); fhM.makeBasis(fhX, fhY, fhZ); H[k].quaternion.copy(H[k].parent.getWorldQuaternion(fhQ).invert()).multiply(fhQ.setFromRotationMatrix(fhM)); H[k].updateWorldMatrix(true, true);
  H.tip(k, t, fhT); H[k].getWorldPosition(fhP).add(p).sub(fhT); H[k].parent.worldToLocal(fhP); H[k].position.copy(fhP); H[k].updateWorldMatrix(true, true);
}
