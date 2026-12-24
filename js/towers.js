// The pearl towers of Glacius: real floors in place of a painted wall. loadTowers() runs once; buildTowers() in js/glacius.js places them.
const TOWER_LIB = {}, TOWER_SIZE = { leaf_near: [44.2, 4.6], leaf_far: [95.2, 6.4], twins_near: [44.2, 4.4], twins_far: [102, 6.4], stack_near: [52.2, 4.6], stack_far: [106.6, 6.6] };
async function loadTowers() {
  if (TOWER_LIB.leaf_near || !window.SF_ASSETS || !SF_ASSETS.towers) return;
  const g = await parseGlb('towers'); g.scene.traverse(o => { if (o.isMesh) TOWER_LIB[o.name] = o; });
}
// list: { kind: 'leaf' | 'twins' | 'stack', far, x, y, z, turn, h, r } with h, r in metres as in buildTowers(). Everything becomes one mesh, one draw.
function towerMesh(list) {
  if (!TOWER_LIB.leaf_near) return null;
  let nv = 0, ni = 0; const parts = list.map(t => { const k = t.kind + (t.far ? '_far' : '_near'), g = TOWER_LIB[k].geometry; nv += g.attributes.position.count; ni += g.index.count; return [t, g, TOWER_SIZE[k]]; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = new Uint32Array(ni); let v = 0, i = 0;
  for (const [t, g, [H, R]] of parts) {
    // A floor stays at least 2.9 m high: a short tower stands deeper in the hill instead of being squeezed.
    const sy = Math.max(t.far ? 0.5 : 0.86, t.h / H), sx = t.r / R, y0 = t.y - (H * sy - t.h), c = Math.cos(t.turn), s = Math.sin(t.turn), { position: P, normal: N, uv: U, color: C } = g.attributes;
    for (let k = 0; k < g.index.count; k++) idx[i++] = g.index.getX(k) + v;
    for (let k = 0; k < P.count; k++, v++) {
      const x = P.getX(k) * sx, z = P.getZ(k) * sx, a = N.getX(k) / sx, b = N.getY(k) / sy, d = N.getZ(k) / sx, l = Math.hypot(a, b, d) || 1;
      pos.set([t.x + x * c + z * s, y0 + P.getY(k) * sy, t.z - x * s + z * c], v * 3); nor.set([(a * c + d * s) / l, b / l, (d * c - a * s) / l], v * 3); uv.set([U.getX(k), U.getY(k)], v * 2); col.set([C.getX(k), C.getY(k), C.getZ(k)], v * 3);
    }
  }
  const g = track(new THREE.BufferGeometry()); for (const [n, a, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.BufferAttribute(a, q)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = TOWER_LIB.leaf_near.material.clone(); m.color.set('#46566e'); m.emissiveIntensity = 2.0; m.envMapIntensity = 1.1; // art bible 2.2: dark glass and steel, the windows are the ember
  for (const k of ['map', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 8;
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; return o;
}
