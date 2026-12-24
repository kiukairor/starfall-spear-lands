// Fewer draws. A house, a street or a kart shed is built from many small shapes in a dozen paints; here all of it becomes one
// mesh. Every point carries its own colour and its own kind of surface (paint, planks, stone or plain; how metallic, how rough,
// how much it glows), and one material reads them. Its shadow is a second, bare mesh that only the shadow pass draws.

const PACK_SCAN = { paint: 0, metal: 0, plate: 0, planks: 1, wood: 1, bark: 1, stone: 2, masonry: 2, plaster: 2, weave: 2.5 };
let TOWN_MAT = null;
function townMaterial() {
  if (TOWN_MAT) return TOWN_MAT;
  const m = TOWN_MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 1 }), A = scan('paint'), B = scan('planks'), C = scan('stone');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { scA: A.d, scAn: A.n, scB: B.d, scBn: B.n, scC: C.d, scCn: C.n });
    sh.vertexShader = 'attribute vec4 tone, sort; varying vec4 vTone, vSort; varying vec3 vRest, vRestN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vRestN = normal; vTone = tone; vSort = sort;');
    sh.fragmentShader = 'varying vec4 vTone, vSort; varying vec3 vRest; uniform sampler2D scC, scCn;\n' + SCAN_PARS + sh.fragmentShader
      .replace('#include <map_fragment>', 'vec3 paint = vTone.rgb * vTone.rgb; diffuseColor.rgb *= paint;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSort.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSort.x;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (vSort.w < 0.72) { vec3 q = vRest * vTone.a * 3.0, w = pow(abs(normalize(vRestN)), vec3(6.0)), dx = dFdx(q), dy = dFdy(q); w /= w.x + w.y + w.z;
        if (vSort.w < 0.17) scRead(scA, scAn, q, dx, dy, w); else if (vSort.w < 0.5) scRead(scB, scBn, q, dx, dy, w); else scRead(scC, scCn, q, dx, dy, w);
        diffuseColor.rgb *= pow(max(scSurf.rgb, 0.0), vec3(1.5)); roughnessFactor = clamp(roughnessFactor * 0.6 + scSurf.a * 0.45, 0.14, 1.0);
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * (dot(scSlope, dFdx(vRest)) * r1 + dot(scSlope, dFdy(vRest)) * r2)); } else if (vSort.w < 0.92) diffuseColor.rgb *= scWeave(vRest, vRestN);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += paint * vSort.z * 2.0; diffuseColor.rgb *= 1.0 - step(0.45, vSort.z);');
  };
  m.customProgramCacheKey = () => 'town';
  return m;
}
const packable = m => m && !Array.isArray(m) && !m.transparent && !(m.alphaTest > 0) && (m.isMeshBasicMaterial ? !m.map : m.isMeshStandardMaterial && (m.userData.scan || m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey) && (!m.map || m.userData.tex) && !m.emissiveMap);
// Turn a group into one mesh and one shadow. keep: parts that move. Things that cannot join (glass, pictures, glows) stay as they are.
function packTown(g, keep = []) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), skip = new Set(keep.filter(Boolean)), found = [], mx = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
  const walk = o => { for (const q of o.children) { if (skip.has(q)) continue; if (q.isMesh && q.visible && !q.isSkinnedMesh && !q.isInstancedMesh && packable(q.material) && !q.geometry.attributes.surf) found.push(q); walk(q); } };
  walk(g);
  if (found.length < 2) return g;
  let n = 0, ni = 0, sn = 0, si = 0; for (const o of found) { const a = o.geometry, k = a.index ? a.index.count : a.attributes.position.count; n += a.attributes.position.count; ni += k; if (o.castShadow) { sn += a.attributes.position.count; si += k; } }
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), T = new Uint8Array(n * 4), S = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), SP = new Float32Array(sn * 3), SI = sn > 65535 ? new Uint32Array(si) : new Uint16Array(si);
  let p = 0, i = 0, sp = 0, sq = 0;
  const wet = G.planet && G.planet.id === 'verdant'; // no pale stone, no new baskets in the old wet forest
  for (const o of found) {
    const a = o.geometry, at = a.attributes, m = o.material, basic = m.isMeshBasicMaterial, sc = m.userData.scan, count = at.position.count; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx); const flip = mx.determinant() < 0;
    const kind = basic ? 3 : sc ? PACK_SCAN[sc[0]] ?? 0 : m.userData.tex ? PACK_SCAN[m.userData.tex] ?? 3 : 3, copies = sc ? 1 / sc[1] : 0.45, glow = basic ? 1 : (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * m.emissiveIntensity > 0.05 ? 0.2 : 0);
    for (let k = 0; k < count; k++) {
      v.fromBufferAttribute(at.position, k).applyMatrix4(mx); P.set([v.x, v.y, v.z], (p + k) * 3); if (o.castShadow) SP.set([v.x, v.y, v.z], (sp + k) * 3);
      v.fromBufferAttribute(at.normal, k).applyMatrix3(nm).normalize(); N[(p + k) * 4] = v.x * 127; N[(p + k) * 4 + 1] = v.y * 127; N[(p + k) * 4 + 2] = v.z * 127;
      c.copy(m.color); if (m.vertexColors && at.color) c.multiply(tmpColor.fromBufferAttribute(at.color, k)); if (wet && !basic) { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; if (l > 0.10) c.multiplyScalar((0.10 + (l - 0.10) * 0.22) / l); } const top = basic ? 2 : 1; // glowing paint may be brighter than white
      T[(p + k) * 4] = Math.min(255, Math.sqrt(c.r / top) * 255); T[(p + k) * 4 + 1] = Math.min(255, Math.sqrt(c.g / top) * 255); T[(p + k) * 4 + 2] = Math.min(255, Math.sqrt(c.b / top) * 255); T[(p + k) * 4 + 3] = Math.min(255, copies / 3 * 255);
      S[(p + k) * 4] = (basic ? 0 : m.metalness) * 255; S[(p + k) * 4 + 1] = (basic ? 1 : m.roughness) * 255; S[(p + k) * 4 + 2] = glow * 255; S[(p + k) * 4 + 3] = kind * 85;
    }
    const cnt = a.index ? a.index.count : count; for (let k = 0; k < cnt; k++) { const w = flip ? k - k % 3 + [0, 2, 1][k % 3] : k, id = a.index ? a.index.getX(w) : w; I[i + k] = p + id; if (o.castShadow) SI[sq + k] = sp + id; }
    p += count; i += cnt; if (o.castShadow) { sp += count; sq += cnt; }
  }
  const bare = o => { if (o.children.length) { o.geometry = EMPTY_SHAPE; o.visible = true; o.castShadow = false; o.isMesh = false; } else o.parent.remove(o); };
  for (let k = found.length - 1; k >= 0; k--) bare(found[k]);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); q.setAttribute('tone', new THREE.BufferAttribute(T, 4, true)); q.setAttribute('sort', new THREE.BufferAttribute(S, 4, true)); q.setIndex(new THREE.BufferAttribute(I, 1));
  const body = new THREE.Mesh(q, townMaterial()); body.receiveShadow = true; g.add(body);
  if (sn) { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(SP, 3)); s.setIndex(new THREE.BufferAttribute(SI, 1)); const o = new THREE.Mesh(s, SHADE_BARE); o.castShadow = true; o.layers.set(2); g.add(o); }
  return g;
}
const SHADE_BARE = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

// Scenery is drawn many at a time, one draw per part. Parts that differ only in colour become one part.
function fewerParts(parts) {
  const out = [], by = new Map();
  for (const p of parts) {
    const m = p.material, plain = m.isMeshStandardMaterial && !p.inst && !m.transparent && !(m.normalMap && p.shade === 'none') && !m.roughnessMap;
    if (!plain) { out.push(p); continue; }
    const k = [m.map && m.map.uuid, m.userData.scan && m.userData.scan.join(), m.side, m.alphaTest, m.metalness > 0.4, !!p.leaves, Object.keys(p.geometry.attributes).filter(q => q !== 'color').sort().join()].join('|');
    if (by.has(k)) by.get(k).push(p); else { by.set(k, [p]); out.push(by.get(k)); }
  }
  return out.map(q => {
    if (!Array.isArray(q)) return q; if (q.length === 1) return q[0];
    const first = q[0].material, m = first.vertexColors ? first : Object.assign(first.clone(), { vertexColors: true }), c = m.color;
    const list = q.map(p => { const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone(), n = g.attributes.position.count, a = p.material.vertexColors && g.attributes.color, col = new Float32Array(n * 3), t = p.material.color, r = [t.r / Math.max(0.004, c.r), t.g / Math.max(0.004, c.g), t.b / Math.max(0.004, c.b)]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) col[i * 3 + j] = r[j] * (a ? a.array[i * a.itemSize + j] : 1); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.morphAttributes = {}; return g; });
    const g = THREE.BufferGeometryUtils.mergeVertices(THREE.BufferGeometryUtils.mergeBufferGeometries(list), 1e-4);
    return Object.assign({}, q[0], { geometry: g, material: m });
  });
}

// One shadow for a thing made of several meshes that move together. key: things built again and again share it.
const SHADE_CACHE = {};
function oneShadow(g, key) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), list = [];
  g.traverse(o => { if (o.isMesh && o.castShadow && !o.isSkinnedMesh && !o.isInstancedMesh && !(o.material.alphaTest > 0)) list.push(o); });
  if (list.length < 2) return g;
  let q = key && SHADE_CACHE[key];
  if (!q) {
    const P = [], I = [], v = new THREE.Vector3(), mx = new THREE.Matrix4();
    for (const o of list) { const a = o.geometry, at = a.attributes.position, b = P.length / 3; mx.multiplyMatrices(inv, o.matrixWorld); for (let k = 0; k < at.count; k++) { v.fromBufferAttribute(at, k).applyMatrix4(mx); P.push(v.x, v.y, v.z); } const n = a.index ? a.index.count : at.count; for (let k = 0; k < n; k++) I.push(b + (a.index ? a.index.getX(k) : k)); }
    q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); if (key) { SHADE_CACHE[key] = q; q.userData.shared = true; }
  }
  for (const o of list) o.castShadow = false;
  const s = new THREE.Mesh(q, SHADE_BARE); s.castShadow = true; s.layers.set(2); s.userData.shade = true; g.add(s);
  return g;
}
