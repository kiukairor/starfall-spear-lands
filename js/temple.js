// The Sun Temple on the horizon of Kesh (and in its age of the last flight). Load after look.js; await loadTemple() before Kesh is built. Nothing else changes: it takes the place of LANDMARKS.pyramid.
const TEMPLE = { mesh: null, old: LANDMARKS.pyramid };
async function loadTemple() {
  if (TEMPLE.mesh || !window.SF_ASSETS || !SF_ASSETS.temple) return;
  const g = await parseGlb('temple'); g.scene.traverse(o => { if (o.isMesh) TEMPLE.mesh = o; });
}
LANDMARKS.pyramid = (add, rnd) => {
  if (!TEMPLE.mesh) return TEMPLE.old(add, rnd);
  const m = TEMPLE.mesh.material.clone(); m.color.setScalar(1.15); m.emissiveIntensity = 7; m.envMapIntensity = 0.8; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 8;
  // What glows: the sun, a line of light inside its ring, a fire in every bowl along the great stair.
  const f = [placed(new THREE.SphereGeometry(5.1, 24, 16), 0, 84.2, 0), placed(new THREE.TorusGeometry(9.05, 0.42, 6, 56), 0, 84.2, 0)];
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) f.push(placed(new THREE.ConeGeometry(0.95, 2.9, 5), s * (10.7 - 1.472 * k / 9), 56.2 * (k + 1) / 9 + 5.2, 71.3 - 61.5 * k / 9, 0, k));
  for (const o of [add(track(TEMPLE.mesh.geometry.clone()), track(m), 34, -4, -165, 0.22), add(mergeAll(f), neon('#ffc250'), 34, -4, -165, 0.22)]) if (o) o.rotation.y += Math.PI; // the last flight comes from the other side: the stair looks at the ship
};
