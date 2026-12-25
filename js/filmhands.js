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
function returnHands() { for (const w of FHANDS.own) w.scale.setScalar(1); FHANDS.own.length = 0; delete FHANDS.under_l; delete FHANDS.under_r; const H = FHANDS.h; if (!H || !H.root.parent) return; H.root.removeFromParent(); for (const n in H.mesh) { const o = H.mesh[n]; o.geometry.dispose(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (o.material[k]) o.material[k].dispose(); } } // the graphics card gets its memory back; three sends it again when they are next needed
const hideOwnHand = w => { if (!FHANDS.own.includes(w)) FHANDS.own.push(w); w.scale.setScalar(0.01); }; // the body's simple hand makes room inside the sleeve
// Turn hand k so that its fingers run along f and its palm looks along n (world), then move it until the tip of finger t lies on p.
function pinHand(H, k, f, n, t, p) {
  fhZ.copy(f).normalize(); fhY.copy(n).multiplyScalar(-1).addScaledVector(fhZ, fhZ.dot(n)).normalize(); fhX.crossVectors(fhY, fhZ); fhM.makeBasis(fhX, fhY, fhZ); H[k].quaternion.copy(H[k].parent.getWorldQuaternion(fhQ).invert()).multiply(fhQ.setFromRotationMatrix(fhM)); H[k].updateWorldMatrix(true, true);
  H.tip(k, t, fhT); H[k].getWorldPosition(fhP).add(p).sub(fhT); H[k].parent.worldToLocal(fhP); H[k].position.copy(fhP); H[k].updateWorldMatrix(true, true);
}
// Fingers under a flat thing: each one is bent just so far that its tip rests against the underside. under(v) says how far (metres) the place v lies below it.
function fingersUnder(H, k, thumb, under, gap = 0.006) {
  const A = { t: thumb }, v = new THREE.Vector3(); for (const q of 'imrq') A[q] = [30, 16, 10, { i: 2, m: 0, r: 1, q: 5 }[q]];
  for (const q of 'imrq') for (let a = 34; a > -34; a -= 3) { A[q][0] = a; A[q][1] = clamp(10 + a * 0.45, 3, 24); A[q][2] = clamp(5 + a * 0.25, 2, 12); H.pose(k, A); H[k].updateWorldMatrix(false, true); if (under(H.tip(k, q, v)) > gap && under(H.bones[q + '2_' + k].getWorldPosition(v)) > gap && under(H.bones[q + '1_' + k].getWorldPosition(v)) > gap * 0.7) break; }
  return A;
}
// Upper and lower arm, so that the wrist arrives at p and the elbow points to where pole says (world).
const fhS = new THREE.Vector3(), fhE = new THREE.Vector3(), fhW = new THREE.Vector3(), fhD = new THREE.Vector3(), fhK = new THREE.Vector3();
function reachArm(fore, wrist, p, pole) {
  fore.parent.getWorldPosition(fhS); fore.getWorldPosition(fhE); wrist.getWorldPosition(fhW); const a = fhS.distanceTo(fhE), b = fhE.distanceTo(fhW), D = clamp(fhD.copy(p).sub(fhS).length(), Math.abs(a - b) + 0.01, (a + b) * 0.995); fhD.normalize();
  const x = (a * a - b * b + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a * a - x * x)); fhK.copy(pole).addScaledVector(fhD, -pole.dot(fhD)).normalize().multiplyScalar(h).addScaledVector(fhD, x).add(fhS); swingBone(fore.parent, fore, fhK, 1); swingBone(fore, wrist, p, 1);
}
