// What the Hall of Old Things is made of: black stone, black iron, dull bronze and glass. Everything that stands still is built
// from small shapes and becomes one mesh (js/pack.js); its plan is HALL in js/hall.js, its lamps are numbers (js/halllight.js).
//   buildMuseum(high, flat)   the whole building; high: what is left out in the views from above
//   viewHall(dt)              every frame: the light, the lamps, the mirror in the floor, the glass

// Old velvet at the back of the cases: hung in soft folds, faded where the lamps have burned on it for three hundred years, worn bald in places.
function oldVelvet() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, envMapIntensity: 0.2 }); m.defines = Object.assign(m.defines || {}, { NO_HILL: '' });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vVel;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vVel = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vVel; ${HALL_NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vVel.xy; float hang = p.x * 7.0 + 1.6 * n2(vec2(p.x * 1.3, p.y * 0.5)) + 0.5 * n2(p * 2.0), fold = 0.5 + 0.5 * sin(hang * 3.1), nap = n2(vec2(p.x * 9.0, p.y * 2.2)) * 0.55 + n2(p * 34.0) * 0.45, worn = smoothstep(0.62, 0.86, n2(p * 1.7 + 5.0) * 0.7 + 0.3 * nap), faded = smoothstep(1.7, 2.65, p.y);
      vec3 cloth = mix(vec3(0.030, 0.0045, 0.0065), vec3(0.105, 0.014, 0.017), fold * fold) * (0.65 + 0.7 * nap); cloth = mix(cloth, vec3(0.115, 0.050, 0.032) * (0.6 + 0.6 * nap), 0.55 * worn + 0.35 * faded * fold); cloth *= 0.55 + 0.45 * smoothstep(0.78, 1.15, p.y);
      diffuseColor.rgb = cloth;`);
  };
  m.customProgramCacheKey = () => 'oldvelvet'; return m;
}
const hallStuff = {};
function hallPaints() {
  if (hallStuff.iron) return hallStuff;
  return Object.assign(hallStuff, {
    stone: hallStone('#48505d', 1.7, 0.72), dark: hallStone('#2a313c', 1.2, 0.0, 0.42), pale: hallStone('#5d6672', 1.0, 0.62),
    old: scanMaterial('#393026', 'paint', 0.8, { roughness: 0.58, metalness: 0.7 }), iron: scanMaterial('#222a35', 'paint', 1.4, { roughness: 0.46, metalness: 0.7 }), bronze: scanMaterial('#7a6238', 'paint', 1.1, { roughness: 0.5, metalness: 0.85 }), wood: scanMaterial('#5c4230', 'planks', 1.8, { roughness: 0.5 }),
    cloth: scanMaterial('#8a3a30', 'plaster', 1, { roughness: 0.95 }), velvet: oldVelvet(), paper: mat('#a89878', { rough: 0.9 }),
  });
}
// Great cut blocks, w metres long and h high (h 0: one piece), with a fine joint and a soft edge; the photographed plaster gives the grain.
function hallStone(color, w, h, rough = 0.66) {
  const m = scanMaterial(color, 'plaster', 1.6, { roughness: rough }).clone(), was = scanMaterial(color, 'plaster', 1.6, { roughness: rough }).onBeforeCompile; m.userData = { hall: 1 };
  m.onBeforeCompile = s => { was(s); s.uniforms.hsB = { value: new THREE.Vector2(w, h) }; s.fragmentShader = `uniform vec2 hsB; ${HALL_NOISE}\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
      { vec3 an = abs(vRestN), qa; vec2 u; vec3 tu, tv; if (an.y > 0.7) { u = vRest.xz; tu = vec3(1.0, 0.0, 0.0); tv = vec3(0.0, 0.0, 1.0); } else if (an.x > an.z) { u = vRest.zy; tu = vec3(0.0, 0.0, 1.0); tv = vec3(0.0, 1.0, 0.0); } else { u = vRest.xy; tu = vec3(1.0, 0.0, 0.0); tv = vec3(0.0, 1.0, 0.0); }
        diffuseColor.rgb = mix(diffuse * 0.85, diffuseColor.rgb, 0.42); float stain = n2(u * 0.23) * 0.6 + n2(u * vec2(1.9, 0.5)) * 0.4; diffuseColor.rgb *= 0.70 + 0.52 * stain;
        if (hsB.y > 0.0) { vec2 b = hsB; float row = floor(u.y / b.y); vec2 c = vec2(u.x / b.x + 0.5 * mod(row, 2.0) + 0.22 * h1(vec2(row, 3.0)), u.y / b.y), id = floor(c), f = (fract(c) - 0.5) * b, e = b * 0.5 - abs(f); float fw = max(fwidth(u.x), fwidth(u.y)), j = min(e.x, e.y), near = 1.0 - smoothstep(0.02, 0.10, fw);
        diffuseColor.rgb *= 0.80 + 0.40 * h1(id) ; diffuseColor.rgb *= 1.0 - 0.72 * (1.0 - smoothstep(0.004, 0.012 + fw, j)) * min(1.0, 0.02 / max(fw, 0.001) + 0.15);
        vec3 bend = (tu * sign(f.x) * smoothstep(0.05, 0.0, e.x) + tv * sign(f.y) * smoothstep(0.05, 0.0, e.y) + tu * (h1(id + 7.0) - 0.5) * 0.10 + tv * (h1(id + 11.0) - 0.5) * 0.10) * near; normal = normalize(normal + (viewMatrix * vec4(bend * 0.75, 0.0)).xyz); roughnessFactor = clamp(roughnessFactor + 0.18 * (h1(id + 5.0) - 0.5), 0.12, 1.0); } }
      #include <emissivemap_fragment>`); };
  m.customProgramCacheKey = () => 'hallstone'; return m;
}
// The cross section of the glass: height and distance from the middle, t 0..1 from the north side over the top to the south.
const hallArch = (t, out = 0) => { const a = t * Math.PI, c = Math.cos(a), s = Math.sin(a), k = 2 / 2.4; return [Math.pow(s, k) * (HALL.rise + out), -Math.sign(c) * Math.pow(Math.abs(c), k) * (HALL.half + out)]; };

function buildMuseum(high, flat) {
  const M = hallPaints(), S = new THREE.Group(), T = new THREE.Group(), H = HALL;
  const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, to = S) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); to.add(o); return o; };
  const slab = (m, x0, y0, z0, x1, y1, z1, to = S) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, to);
  const turn = (pts, n = 20) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), n);
  const tube = (pts, r, n = 14, k = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, k);
  R.hall = { lamps: [], group: high };
  hallFrame(add, slab, turn, tube, M); hallWalls(add, slab, turn, tube, M); hallThings(add, slab, turn, tube, M); hallVault(add, slab, turn, tube, M, T);
  S.traverse(o => { o.castShadow = false; o.receiveShadow = true; }); T.traverse(o => { o.castShadow = false; });
  high.add(hallJoin(packTown(S)), hallJoin(packTown(T))); hallGlass(high); hallFloor(flat); hallLamps(high); hallAir(high); hallBeam(high); hallIcicles(high);
}

// What packTown leaves over (cut stone, velvet) becomes one mesh per paint: two hundred and fifty draws less, and as many again in the floor's mirror.
function hallJoin(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), done = []; g.traverse(o => { const m = o.material; if (o === g || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !o.visible || !m || Array.isArray(m) || m.transparent || !o.layers.test(g.layers) || o.geometry.attributes.tone || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return; const k = by.get(m); if (k) k.push(o); else by.set(m, [o]); });
  for (const [m, list] of by) { if (list.length < 2) continue;
    const uv = !!m.map && list.every(o => o.geometry.attributes.uv), parts = list.map(o => { const a = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(a.attributes)) if (k !== 'position' && k !== 'normal' && !(uv && k === 'uv')) a.deleteAttribute(k); const mx = inv.clone().multiply(o.matrixWorld); a.applyMatrix4(mx); if (mx.determinant() < 0) { const ps = a.attributes; for (const k in ps) { const q = ps[k], n = q.itemSize; for (let i = 0; i < q.count; i += 3) for (let j = 0; j < n; j++) { const t = q.array[(i + 1) * n + j]; q.array[(i + 1) * n + j] = q.array[(i + 2) * n + j]; q.array[(i + 2) * n + j] = t; } } } return a; });
    const o = new THREE.Mesh(track(THREE.BufferGeometryUtils.mergeVertices(THREE.BufferGeometryUtils.mergeBufferGeometries(parts), 1e-4)), m); o.receiveShadow = list[0].receiveShadow; o.castShadow = false; g.add(o); done.push(...list); }
  for (const o of done) o.parent.remove(o); return g;
}

// ---------- The bones: pillars, arcades, the upper floor, the ribs ----------

function hallFrame(add, slab, turn, tube, M) {
  const H = HALL, by = HALL_BALCONY;
  // One pillar: a stone foot, a shaft of four rods round a core, bronze rings, a capital; above it the iron branches out like a tree.
  const foot = turn([[0, 0], [0.92, 0], [0.92, 0.34], [0.84, 0.4], [0.84, 0.86], [0.74, 0.94], [0.7, 1.06], [0.62, 1.1], [0.6, 1.2], [0, 1.2]], 8), core = new THREE.CylinderGeometry(0.4, 0.44, 17, 12), rod = new THREE.CylinderGeometry(0.115, 0.115, 17, 8);
  const ring = turn([[0.44, -0.12], [0.62, -0.1], [0.68, 0], [0.62, 0.1], [0.44, 0.12]], 20), cap = turn([[0.44, 0], [0.58, 0.06], [0.52, 0.18], [0.56, 0.5], [0.8, 1.0], [1.05, 1.22], [1.05, 1.36], [0, 1.4]], 16);
  for (const p of H.pillars) {
    add(foot, M.dark, p.x, 0, p.z, 0, Math.PI / 8); add(core, M.stone, p.x, 9.6, p.z); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; add(rod, M.iron, p.x + Math.cos(a) * 0.46, 9.6, p.z + Math.sin(a) * 0.46); }
    for (const y of [1.3, 4.0, by + 1.6, 12.6]) add(ring, M.bronze, p.x, y, p.z); add(cap, M.iron, p.x, 17.3, p.z);
    const s = p.z < H.z ? -1 : 1, top = t => { const [y, z] = hallArch(t, -0.35); return [y, H.z + z]; };
    for (const [t, dx] of [[s < 0 ? 0.42 : 0.58, 0], [s < 0 ? 0.2 : 0.8, 0], [s < 0 ? 0.33 : 0.67, 4], [s < 0 ? 0.33 : 0.67, -4]]) { const [y, z] = top(t), x = p.x + dx; if (x < H.x0 || x > H.x1) continue; add(tube([[p.x, 18, p.z], [p.x + dx * 0.12, 20.4, mix(p.z, z, 0.1)], [mix(p.x, x, 0.5), mix(20.4, y, 0.62), mix(p.z, z, 0.46)], [x, y, z]], 0.13, 12, 6), M.iron); }
  }
  // Ribs of the vault: two chords and a lattice between them, every eight metres; purlins along the hall.
  const n = 56; for (let x = H.x0; x <= H.x1; x += 8) {
    const end = x === H.x0 || x === H.x1, A = [], B = []; for (let i = 0; i <= n; i++) { const [y, z] = hallArch(i / n), [y2, z2] = hallArch(i / n, -0.95); A.push([x, y, H.z + z]); B.push([x, Math.max(0, y2), H.z + z2]); }
    add(tube(A, end ? 0.3 : 0.2, 72, 7), M.iron); add(tube(B, end ? 0.17 : 0.12, 72, 6), M.iron);
    for (let i = 1; i < n; i++) { const a = A[i], b = B[i + (i % 2 ? 1 : -1)]; if (!b) continue; const d = new THREE.Vector3(0, b[1] - a[1], b[2] - a[2]), l = d.length(), o = add(new THREE.BoxGeometry(0.07, l, 0.09), M.iron, x, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.rotation.x = Math.atan2(d.z, d.y); }
  }
  for (let k = 1; k < 20; k++) { const [y, z] = hallArch(k / 20), big = k === 10; add(new THREE.CylinderGeometry(big ? 0.16 : 0.075, big ? 0.16 : 0.075, H.x1 - H.x0, 6), M.iron, (H.x0 + H.x1) / 2, y, H.z + z, 0, 0, Math.PI / 2); }
  // Arcades: a round arch from pillar to pillar, and the upper floor on top of it.
  const sh = new THREE.Shape(); sh.moveTo(-4, 4.3); sh.lineTo(-3.42, 4.3); sh.absellipse(0, 4.3, 3.42, 2.45, Math.PI, 0, true); sh.lineTo(4, 4.3); sh.lineTo(4, by - 0.3); sh.lineTo(-4, by - 0.3); sh.closePath();
  const arch = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 18 }), edge = tube(Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (1 - i / 16); return [Math.cos(a) * 3.4, 4.3 + Math.sin(a) * 2.43, 0]; }), 0.07, 24, 6);
  for (const z of [26, 38]) for (let i = 0; i < 7; i++) { const x = 68 + i * 8, s = z < H.z ? 1 : -1; add(arch, M.stone, x, 0, z - 0.25); add(edge, M.bronze, x, 0, z + s * 0.3); for (const k of [-1, 1]) add(turn([[0.5, 0], [0.6, 0.12], [0.6, 0.3], [0, 0.3]], 8), M.dark, x + k * 4, 4.02, z); }
  for (const s of [-1, 1]) {
    const z0 = s < 0 ? 17.05 : 37.4, z1 = s < 0 ? 26.6 : 46.95, e = s < 0 ? z1 : z0; slab(M.dark, 64, by - 0.3, z0, 120, by, z1); slab(M.stone, 64, by - 0.55, e - 0.12, 120, by + 0.12, e + 0.12); slab(M.bronze, 64, by - 0.36, e - 0.15, 120, by - 0.3, e + 0.15);
    for (let x = 66.67; x < 120; x += 2.667) slab(M.iron, x - 0.09, by - 0.62, z0, x + 0.09, by - 0.3, z1);
    slab(M.bronze, 64, by + 1.08, e - 0.06, 120, by + 1.16, e + 0.06); slab(M.iron, 64, by + 0.2, e - 0.03, 120, by + 0.26, e + 0.03); for (let x = 64.25; x < 120; x += 0.5) slab(M.iron, x - 0.016, by + 0.12, e - 0.016, x + 0.016, by + 1.1, e + 0.016);
    // Upstairs: more cases, row behind row, dark. They go on out of sight.
    const w = s < 0 ? 19.1 : 44.9; for (let x = 65.6; x < 119; x += 2.4) { const h = 2.7 + 0.5 * Math.abs(Math.sin(x * 3.7)); slab(M.wood, x - 1, by, w - 0.45, x + 1, by + h, w + 0.45); slab(M.bronze, x - 1.04, by + h, w - 0.5, x + 1.04, by + h + 0.09, w + 0.5); R.hall.lamps.push([x + 0.2 * Math.sin(x), by + 1.5, w + s * -0.5, 0.035, 0]); }
  }
}

// ---------- Walls: the two sides, the glass end, the door end, the porch ----------

function hallWalls(add, slab, turn, tube, M) {
  const H = HALL, by = HALL_BALCONY, holed = (z, x0, x1, dx, dw) => { slab(M.stone, x0, 0, z - 0.35, dx - dw, 1.15, z + 0.35); slab(M.stone, dx + dw, 0, z - 0.35, x1, 1.15, z + 0.35); };
  // North and south: a stone foot, then iron and glass. One small door in each.
  holed(17, 56, 128, H.doors.coal.x, 1.05); holed(47, 56, 128, H.doors.ice.x, 1.05);
  for (const [z, D] of [[17, H.doors.coal], [47, H.doors.ice]]) { for (const s of [-1, 1]) slab(M.stone, D.x + s * 1.2 - 0.2, 0, z - 0.42, D.x + s * 1.2 + 0.2, 3.1, z + 0.42); slab(M.stone, D.x - 1.5, 2.8, z - 0.45, D.x + 1.5, 3.35, z + 0.45); slab(M.bronze, D.x - 1.0, 2.74, z - 0.3, D.x + 1.0, 2.8, z + 0.3); }
  for (const z of [17, 47]) { for (let x = 57; x < 128; x += 1) if (Math.abs(x - (z < 32 ? 118 : 58)) > 1.3) slab(M.iron, x - 0.03, 1.15, z - 0.05, x + 0.03, by - 0.3, z + 0.05); for (const y of [1.18, 3.2, 5.2, by - 0.35]) slab(M.iron, 56, y - 0.05, z - 0.07, 128, y + 0.05, z + 0.07); }
  // Outside, a buttress under every rib.
  for (let x = 56; x <= 128; x += 8) for (const s of [-1, 1]) { const z = 32 + s * 15.9; slab(M.stone, x - 0.55, -0.2, z - 0.8, x + 0.55, 5.4, z + 0.8); slab(M.dark, x - 0.68, 5.4, z - 0.92, x + 0.68, 5.75, z + 0.92); slab(M.stone, x - 0.4, 5.75, z - 0.55, x + 0.4, 8.2, z + 0.55); add(new THREE.ConeGeometry(0.62, 1.5, 4), M.dark, x, 8.95, z, 0, Math.PI / 4); }
  // The west end: glass from floor to roof. Two great mullions stand in line with the pillars, thinner ones between, and a wheel of iron in the head.
  const x = H.x0, W = v => { const [y] = [hallTop(x, 32 + v)]; return y; };
  for (const v of [-6, 6]) slab(M.iron, x - 0.22, 0, 32 + v - 0.2, x + 0.22, W(v), 32 + v + 0.2);
  for (const v of [-12, -9, -3, 0, 3, 9, 12]) slab(M.iron, x - 0.09, 0, 32 + v - 0.06, x + 0.09, Math.min(W(v), Math.abs(v) < 5 ? 19 : 99), 32 + v + 0.06);
  for (const [y, k] of [[0.35, 0.35], [4.2, 0.07], [8, 0.14], [12.4, 0.07], [16.6, 0.18]]) { const half = 15 * Math.pow(1 - Math.pow(y / 30, 2.4), 1 / 2.4); slab(y < 1 ? M.dark : M.iron, x - 0.14, y - k, 32 - half, x + 0.14, y + k, 32 + half); }
  const hub = 21.4; for (const r of [1.3, 4.6]) add(new THREE.TorusGeometry(r, r > 2 ? 0.13 : 0.1, 6, 48), M.iron, x, hub, 32, 0, Math.PI / 2); for (let i = 0; i < 55; i++) { const a = i / 55 * TAU + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0; if (big) add(tube([[x, hub + s * 1.3, 32 + c * 1.3], [x, hub + s * 4.6, 32 + c * 4.6]], 0.055, 1, 5), M.iron); add(new THREE.BoxGeometry(0.16, big ? 0.9 : 0.34, big ? 0.24 : 0.09), big ? M.bronze : M.iron, x + 0.06, hub + s * (big ? 3.95 : 4.3), 32 + c * (big ? 3.95 : 4.3), a - Math.PI / 2 > 0 ? -(a - Math.PI / 2) : 0); }
  // The east end: a front of stone with the great door, and glass above it.
  const E = H.x1, d = H.doors.great, dz = d.w / 2 + 0.2, face = new THREE.Shape(); face.moveTo(-15, 0); face.lineTo(-dz, 0); face.lineTo(-dz, d.h - dz); face.absarc(0, d.h - dz, dz, Math.PI, 0, true); face.lineTo(dz, 0); face.lineTo(15, 0); face.lineTo(14.7, 9.4); face.lineTo(-14.7, 9.4); face.closePath();
  add(new THREE.ExtrudeGeometry(face, { depth: 0.9, bevelEnabled: false, curveSegments: 20 }), M.stone, E - 0.45, 0, 32, 0, Math.PI / 2); slab(M.dark, E - 0.7, 9.4, 17, E + 0.9, 9.95, 47); slab(M.bronze, E - 0.62, 9.3, 17.1, E + 0.75, 9.4, 46.9);
  for (const [r, g, m] of [[dz + 0.25, 0.22, M.dark], [dz + 0.62, 0.16, M.pale], [dz + 0.95, 0.12, M.bronze]]) add(tube([[E + 0.5, 0, 32 - r], [E + 0.5, 1.6, 32 - r], [E + 0.5, d.h - dz, 32 - r], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [E + 0.5, d.h - dz + Math.sin(a) * r, 32 + Math.cos(a) * r]; }).slice(1, -1), [E + 0.5, d.h - dz, 32 + r], [E + 0.5, 1.6, 32 + r], [E + 0.5, 0, 32 + r]], g, 60, 7), m);
  for (const z of [18.4, 22.4, 26.4, 37.6, 41.6, 45.6]) { slab(M.pale, E + 0.4, 0, z - 0.42, E + 0.95, 8.6, z + 0.42); slab(M.dark, E + 0.35, 0, z - 0.55, E + 1.1, 0.9, z + 0.55); slab(M.dark, E + 0.35, 8.5, z - 0.55, E + 1.1, 9, z + 0.55); }
  for (const v of [-9, -6, -3, 0, 3, 6, 9, 12, -12]) slab(M.iron, E - 0.1, 9.9, 32 + v - 0.08, E + 0.1, W(v), 32 + v + 0.08); for (const y of [14, 18.6, 23.4]) { const half = 15 * Math.pow(1 - Math.pow(y / 30, 2.4), 1 / 2.4); slab(M.iron, E - 0.1, y - 0.1, 32 - half, E + 0.1, y + 0.1, 32 + half); }
  for (const s of [-1, 1]) { const leaf = new THREE.Group(); leaf.position.set(E - 0.5, 0, 32 + s * (d.w / 2 + 0.1)); leaf.rotation.y = s * 0.12; const p = (m, a, b, c, e, f, g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(e, f, g); leaf.add(o); }; p(M.wood, 2.3, 4.6, 0.14, -1.2, 2.32, 0); for (const y of [0.5, 2.3, 4.1]) p(M.bronze, 2.34, 0.12, 0.2, -1.2, y, 0); for (const x of [-0.12, -2.26]) p(M.bronze, 0.12, 4.5, 0.2, x, 2.3, 0); add(new THREE.BoxGeometry(0.02, 0.02, 0.02), M.wood, E, -0.2, 32).parent.add(leaf); { const x = E - 0.5, z = 32 + s * (d.w / 2 + 0.1); (R.hall.leaves = R.hall.leaves || []).push([x, z, x - 2.36 * Math.cos(0.12), z + s * 2.36 * Math.sin(0.12)]); } }
  { const t = cityTexture('hallname', 2048, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = '600 112px "Barlow Condensed", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = 'THE  HALL  OF  OLD  THINGS', gap = 26, all = [...s].reduce((q, k) => q + c.measureText(k).width + gap, -gap); let at = w / 2 - all / 2; c.textAlign = 'left'; for (const k of s) { c.fillStyle = '#ffffff'; c.fillText(k, at, h / 2); at += c.measureText(k).width + gap; } });
    const n = new THREE.Mesh(track(new THREE.PlaneGeometry(11.5, 0.9)), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, color: '#c9a050', roughness: 0.35, metalness: 0.7, emissive: '#c9a050', emissiveMap: t, emissiveIntensity: 0.05 })); n.position.set(E + 0.5, 7.9, 32); n.rotation.y = Math.PI / 2; R.hall.group.add(n); }
  // The inner wall, the porch between, and the wall over it.
  const I = 120, iz = H.doors.inner.w / 2, wall = new THREE.Shape(); wall.moveTo(-15, 0); wall.lineTo(-iz, 0); wall.lineTo(-iz, H.doors.inner.h - iz); wall.absarc(0, H.doors.inner.h - iz, iz, Math.PI, 0, true); wall.lineTo(iz, 0); wall.lineTo(15, 0); wall.lineTo(14.6, 9.2); wall.lineTo(-14.6, 9.2); wall.closePath();
  add(new THREE.ExtrudeGeometry(wall, { depth: 0.7, bevelEnabled: false, curveSegments: 18 }), M.stone, I - 0.35, 0, 32, 0, Math.PI / 2); slab(M.dark, I - 0.6, 9.2, 17.2, I + 0.6, 9.6, 46.8);
  for (const s of [-1, 1]) add(tube([[I + s * 0.4, 0, 32 - iz - 0.2], [I + s * 0.4, H.doors.inner.h - iz, 32 - iz - 0.2], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [I + s * 0.4, H.doors.inner.h - iz + Math.sin(a) * (iz + 0.2), 32 + Math.cos(a) * (iz + 0.2)]; }).slice(1, -1), [I + s * 0.4, H.doors.inner.h - iz, 32 + iz + 0.2], [I + s * 0.4, 0, 32 + iz + 0.2]], 0.15, 44, 7), M.bronze);
  slab(M.dark, I, 8.3, 17.2, E - 0.4, 8.7, 46.8); for (let v = 23.2; v < 42; v += 2.2) slab(M.wood, I + 0.3, 7.95, v - 0.16, E - 0.4, 8.35, v + 0.16); for (const z of [22, 42]) { slab(M.stone, I + 0.3, 0, z - 0.45, E - 0.4, 8.3, z + 0.45); slab(M.wood, I + 0.35, 0, z + (z < 32 ? 0.45 : -0.6), E - 0.45, 1.5, z + (z < 32 ? 0.6 : -0.45)); }
}

// ---------- What stands in it ----------

function hallThings(add, slab, turn, tube, M) {
  const H = HALL, lamp = (x, y, z, r, kind = 1) => R.hall.lamps.push([x, y, z, r, kind]);
  // Lanterns on the pillars: one to the nave on a bronze arm, a smaller one to the aisle.
  const cage = turn([[0.02, 0.62], [0.1, 0.56], [0.3, 0.4], [0.34, 0.34], [0.3, 0.32]], 8), base = turn([[0.3, -0.34], [0.33, -0.4], [0.16, -0.52], [0.05, -0.62], [0, -0.7]], 8), bar = new THREE.BoxGeometry(0.03, 0.72, 0.03);
  const lantern = (x, y, z, s, bx, bz) => { for (const g of [cage, base]) add(g, M.old, x, y, z).scale.setScalar(s); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; add(bar, M.iron, x + Math.cos(a) * 0.29 * s, y, z + Math.sin(a) * 0.29 * s).scale.setScalar(s); } add(tube([[bx, y + 0.35, bz], [mix(bx, x, 0.5), y + 1.05 * s + 0.1, mix(bz, z, 0.5)], [x, y + 0.95 * s, z], [x, y + 0.55 * s, z]], 0.035, 12, 6), M.old); lamp(x, y, z, 0.17 * s); };
  for (const p of H.pillars) { const s = p.z < 32 ? 1 : -1; if (p.x > 64) lantern(p.x, 4.7, p.z + s * 1.25, 1.15, p.x, p.z + s * 0.4); else lantern(p.x - 0.9, 4.7, p.z + s * 1.25, 1.15, p.x - 0.3, p.z + s * 0.3); lantern(p.x, 4.1, p.z - s * 1.2, 0.8, p.x, p.z - s * 0.4); }
  for (const z of [24.4, 39.6]) lantern(124, 4.6, z, 1.1, 124, z < 32 ? 22.4 : 41.6); for (const z of [27.4, 36.6]) lantern(129.3, 4.9, z, 1.35, 128.4, z);
  // Tall cases along the north wall, desk cases between the pillars.
  for (const c of H.cases) {
    const x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, z0 = c.z - c.d / 2, z1 = c.z + c.d / 2, lo = c.low ? 0.72 : 0.78;
    slab(M.wood, x0, 0.08, z0, x1, lo, z1); slab(M.dark, x0 - 0.05, 0, z0 - 0.05, x1 + 0.05, 0.1, z1 + 0.05); slab(M.bronze, x0 - 0.04, lo, z0 - 0.04, x1 + 0.04, lo + 0.05, z1 + 0.04); slab(M.bronze, x0 - 0.03, c.h - 0.08, z0 - 0.03, x1 + 0.03, c.h, z1 + 0.03);
    for (const x of c.low ? [x0, (x0 + x1) / 2, x1] : [x0, x1]) for (const z of [z0, z1]) slab(M.bronze, x - 0.022, lo, z - 0.022, x + 0.022, c.h, z + 0.022);
    if (!c.low) { slab(M.wood, x0, c.h, z0, x1, c.h + 0.22, z1); if (c.n > 1) slab(M.velvet, x0 + 0.03, lo, z0 - 0.02, x1 - 0.03, c.h, z0 + 0.03); lamp(c.x - 0.4, c.h - 0.12, c.z + 0.1, 0.03, 0); lamp(c.x + 0.4, c.h - 0.12, c.z + 0.1, 0.03, 0); if (c.n) slab(M.paper, c.x - 0.22, 0.52, z1 + 0.005, c.x + 0.22, 0.66, z1 + 0.02); }
  }
  // The three that one stops for.
  { // The wing hangs with its tip down; above, where it was torn off, the ribs are bent and the cables hang out. One wing, old and grey.
    const q = SHOWN_CASES.wing, w = tornWing(), g = new THREE.Group(), o3 = new THREE.Vector3(-2.4, 0.2, 0.2), rn = seededRandom(31); w.rotation.set(0, 0, -Math.PI / 2); g.add(w); g.rotation.set(0.10, Math.PI / 2 + 0.10, 0); g.position.set(q.x + 0.78, 2.50, q.z);
    const tear = `float wgH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float wgN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wgH(i), wgH(i + vec2(1.0, 0.0)), f.x), mix(wgH(i + vec2(0.0, 1.0)), wgH(i + 1.0), f.x), f.y); }
      float wgTear(vec3 p) { float e = p.x - 0.86 - 0.95 * wgN(vec2(p.z * 1.5, 3.0)) - 0.30 * wgN(vec2(p.z * 7.0, 9.0)) - 0.10 * wgN(vec2(p.z * 27.0, 1.0)); vec2 h = p.xz - vec2(2.55, -0.95); e = min(e, length(h * vec2(0.8, 1.2)) - 0.12 - 0.26 * wgN(p.xz * 3.3) - 0.07 * wgN(p.xz * 15.0)); h = p.xz - vec2(3.35, 0.1); return min(e, length(h) - 0.02 - 0.12 * wgN(p.xz * 6.0)); }\n`;
    const bare = scanMaterial('#ffffff', 'paint', Infinity); w.traverse(o => { if (!o.isMesh) return; const m0 = o.material, m = m0.userData.scan ? m0 : bare, c = m0.clone(), was = m.onBeforeCompile; c.color.multiplyScalar(0.40); c.roughness = 0.82; c.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('{ vec3 q = vRest * scK', 'if (scK > 0.0) { vec3 q = vRest * scK'); /* the plain cables share the program of the scanned plates: size 0 = no picture on them */ s.vertexShader = 'varying vec3 vWg;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWg = position;');
      s.fragmentShader = 'varying vec3 vWg;\n' + tear + s.fragmentShader.replace('#include <map_fragment>', 'float wgE = wgTear(vWg); if (wgE < 0.0) discard;\n#include <map_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float g1 = wgN(vWg.xz * 2.3), g2 = wgN(vWg.xz * vec2(1.3, 9.0)); diffuseColor.rgb *= 0.55 + 0.55 * g1 + 0.25 * g2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.075, 0.062), smoothstep(0.62, 0.86, wgN(vWg.xz * 5.0) * 0.6 + g2 * 0.4) * 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.36, 0.38), smoothstep(0.035, 0.0, wgE) * 0.8); normal = normalize(normal + (viewMatrix * vec4(wgN(vWg.xz * 3.0) - 0.5, wgN(vWg.zx * 3.0 + 7.0) - 0.5, 0.0, 0.0)).xyz * (0.35 + 0.9 * smoothstep(0.5, 0.0, wgE))); }'); }; c.customProgramCacheKey = () => 'tornwing' + (m.customProgramCacheKey ? m.customProgramCacheKey() : ''); c.side = THREE.DoubleSide; o.material = c; });
    const bones = new THREE.Group(), line = (pts, r, m, n = 16) => { const t = tube(pts, r, n, 6), b = new THREE.Mesh(t, m); b.position.copy(o3); bones.add(b); }; w.add(bones);
    for (let i = 0; i < 7; i++) { const z = 0.35 - i * 0.44, l = 0.35 + rn() * 0.5, by = (rn() - 0.5) * 0.7, bz = (rn() - 0.5) * 0.6; line([[2.7, -0.17, z * 0.72 + 0.12], [1.9, -0.10, z * 0.86 + 0.06], [1.35, -0.06, z], [1.05, -0.05 + by * 0.35, z + bz * 0.3], [1.05 - l * 0.55, -0.05 + by, z + bz]], 0.022 + 0.012 * (i % 2), M.iron); } // ribs
    for (const x of [1.5, 2.15]) line([[x, -0.08, 0.35], [x + 0.03, -0.11, -0.8], [x - 0.05, -0.08, -1.9]], 0.02, M.iron);
    for (let i = 0; i < 9; i++) { const z = 0.2 - i * 0.29, d = 0.5 + rn() * 1.3, s = (rn() - 0.5) * 0.35; line([[1.9, -0.07, z], [1.25, -0.09, z + s * 0.2], [0.80 - rn() * 0.12, -0.22, z + s * 0.6], [0.95, -0.36 - rn() * 0.1, z + s], [1.0 + d * 0.6, -0.36, z + s * 1.25], [1.0 + d, -0.33, z + s * 1.1]], 0.008 + rn() * 0.007, i % 3 ? M.dark : M.cloth, 26); } // cables
    g.traverse(o => { o.castShadow = false; }); hallJoin(g); R.hall.group.add(g); add(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8), M.iron, q.x + 0.15, 1.15, q.z + 0.16); add(new THREE.CylinderGeometry(0.42, 0.5, 0.06, 20), M.iron, q.x + 0.1, 0.84, q.z); for (const dx of [-0.75, 0.95]) add(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), M.iron, q.x + dx, 3.75, q.z); }
  { const q = SHOWN_CASES.flag, F = new THREE.PlaneGeometry(2.7, 1.8, 40, 24), a = F.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 1.35, v = 0.5 - a.getY(i) / 1.8, sag = 0.16 * (1 - Math.pow(Math.abs(Math.sin(u * 4.1 + 0.6)), 0.8)); a.setXYZ(i, u * (1.3 - 0.10 * v), 0.9 - v * 1.75 - sag * (0.4 + 0.6 * v) - 0.05 * Math.sin(u * 11) * v, 0.09 * Math.sin(u * 12 + v * 2.2) * (0.25 + v) + 0.05 * Math.sin(u * 27 + v * 5)); } F.computeVertexNormals(); track(F);
    const m = jawFlag().clone(); m.onBeforeCompile = s => { s.fragmentShader = `${HALL_NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n { vec2 u = vUv; float n = n2(u * vec2(9.0, 7.0)) * 0.6 + n2(u * vec2(31.0, 23.0)) * 0.4, rag = min(min(u.x, 1.0 - u.x) * 1.5, u.y * 1.2); if (rag < 0.10 * n || length((u - vec2(0.77, 0.36)) * vec2(1.5, 1.0)) < 0.035 + 0.05 * n || length((u - vec2(0.22, 0.17)) * vec2(1.5, 1.0)) < 0.09 * n) discard; float weave = 0.85 + 0.15 * sin(u.x * 900.0) * sin(u.y * 620.0); diffuseColor.rgb *= (0.65 + 0.7 * n) * weave; float burnt = smoothstep(0.09, 0.0, rag - 0.10 * n); diffuseColor.rgb *= 1.0 - 0.75 * burnt; }`); }; m.customProgramCacheKey = () => 'oldflag'; m.defines = Object.assign({}, m.defines, { USE_UV: '' });
    const f = new THREE.Mesh(F, m); f.position.set(q.x, 1.98, q.z - 0.02); f.rotation.y = Math.PI; f.userData.bare = true; R.hall.group.add(f); add(new THREE.CylinderGeometry(0.028, 0.028, 3.0, 8), M.wood, q.x, 2.9, q.z - 0.02, 0, 0, Math.PI / 2); }
  { const q = SHOWN_CASES.drawing, w = 1.32, h = 0.98, y = 1.62, f = new THREE.Group(); f.position.set(q.x, y, q.z - 0.05); f.rotation.set(0.12, Math.PI, 0); const pic = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), new THREE.MeshStandardMaterial({ map: kartPicture(), roughness: 0.92, alphaTest: 0.01, emissiveMap: kartPicture() }) /* nothing shines and nothing is cut out: with the same switches as the name over the door it needs no program of its own */); f.add(pic); R.hall.group.add(f); const F = new THREE.Group(); F.position.copy(f.position); F.rotation.copy(f.rotation); for (const s of [-1, 1]) { const b = (a, c, x, yy) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, c, 0.07), M.wood); o.position.set(x, yy, -0.01); F.add(o); }; b(w + 0.2, 0.1, 0, s * (h / 2 + 0.05)); b(0.1, h, s * (w / 2 + 0.05), 0); } add(new THREE.BoxGeometry(w, h, 0.03), M.wood, 0, -9, 0).parent.add(F); for (const s of [-1, 1]) add(tube([[q.x + s * 0.5, 0.8, q.z + 0.12], [q.x + s * 0.12, 2.25, q.z + 0.16]], 0.025, 1, 6), M.wood);
    // Beside it a wooden kart as long as a hand, one wheel gone, and a mitten.
    slab(M.cloth, q.x + 1.02, 0.86, q.z - 0.26, q.x + 1.36, 0.94, q.z - 0.10); for (const [dx, dz] of [[0.08, -0.28], [0.3, -0.28], [0.08, -0.08]]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12).rotateX(Math.PI / 2), M.iron, q.x + 1.0 + dx, 0.855, q.z + dz); add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), M.iron, q.x + 0.86, 0.84, q.z - 0.22); }
  // Inside them, small old things: a pot, a globe, a bell, books, a boot, a clock. Nothing twice in a row.
  const things = [turn([[0, 0], [0.16, 0], [0.24, 0.16], [0.2, 0.36], [0.1, 0.44], [0.14, 0.5], [0, 0.5]], 16), new THREE.SphereGeometry(0.2, 16, 12).translate(0, 0.32, 0), turn([[0, 0.42], [0.06, 0.4], [0.12, 0.28], [0.16, 0.1], [0.24, 0], [0, 0.02]], 16), new THREE.BoxGeometry(0.34, 0.1, 0.26).translate(0, 0.05, 0), turn([[0, 0], [0.12, 0], [0.03, 0.06], [0.03, 0.3], [0.13, 0.36], [0.14, 0.54], [0, 0.44]], 14), new THREE.CylinderGeometry(0.19, 0.19, 0.08, 20).rotateX(Math.PI / 2).translate(0, 0.24, 0)], clay = mat('#5c4030', { rough: 0.62 }), green = mat('#3d5a50', { rough: 0.55, metal: 0.3 }), bone = mat('#71654e', { rough: 0.5 }), ink = [clay, M.bronze, green, bone, M.bronze, M.iron], rnd = seededRandom(11); // fired clay, verdigris, yellowed bone
  for (const c of H.cases) { if (c.n === 3 || c.n === 11 || c.n === 1 || c.shown) continue; const n = c.low ? 5 : 3, y = c.low ? 0.77 : 0.83; for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * 6), o = add(things[k], ink[(k + Math.floor(rnd() * 3)) % 6], c.x + (i + 0.5 - n / 2) * c.w / n * 0.86, y, c.z + (rnd() - 0.5) * 0.2, 0, rnd() * 6); o.scale.setScalar(c.low ? 0.5 : 1.0 + rnd() * 0.7); } }
  // Case 3, the loaf. Case 11, the spear with the notch, and beside it a painting by a child.
  { const x = caseX(3); slab(M.wood, x - 0.4, 0.83, 17.9, x + 0.4, 0.88, 18.35); const l = add(new THREE.SphereGeometry(0.26, 18, 12), mat(hallAfter() ? '#6d6c62' : '#8a5a2e', { rough: 0.85 }), x, 1.0, 18.12); l.scale.set(1.25, 0.62, 0.8); }
  { const x = caseX(11), s = makeWeaponModel(WEAPONS.scrap_spear); s.scale.setScalar(0.86); s.rotation.set(0, 0, 1.42); s.position.set(x - 0.05, 1.62, 18.15); s.traverse(o => { o.castShadow = false; }); R.hall.spear = s; R.hall.group.add(s); if (hallAfter()) firstRust(s, slab, M);
    const pic = new THREE.Mesh(track(new THREE.PlaneGeometry(0.62, 0.46)), new THREE.MeshStandardMaterial({ map: childPicture(), roughness: 0.9 })); pic.position.set(x + 1.44, 1.7, 17.66); R.hall.group.add(pic); slab(M.wood, x + 1.09, 1.43, 17.58, x + 1.79, 1.97, 17.65); }
  // The Lamp Room: racks with four shelves of lamps, and more of them on chains under the ceiling.
  const lr = seededRandom(300), bulb = turn([[0, 0], [0.075, 0], [0.085, 0.03], [0.05, 0.06], [0.05, 0.09], [0, 0.09]], 8), hood = turn([[0.055, 0], [0.03, 0.05], [0, 0.06]], 8);
  const old = (x, y, z, s) => { add(bulb, lr() < 0.5 ? M.bronze : M.iron, x, y, z).scale.setScalar(s); add(hood, M.bronze, x, y + 0.235 * s, z).scale.setScalar(s); lamp(x, y + 0.155 * s, z, 0.052 * s, 2); };
  for (const q of H.shelves) { for (const z of [-1, 1]) for (const x of [-1, 1]) slab(M.iron, q.x + x * 0.27 - 0.03, 0, q.z + z * 1.75 - 0.03, q.x + x * 0.27 + 0.03, q.h, q.z + z * 1.75 + 0.03); for (let j = 0; j < 4; j++) { const y = 0.28 + j * 0.64; slab(M.wood, q.x - 0.3, y - 0.04, q.z - 1.8, q.x + 0.3, y, q.z + 1.8); for (let i = 0; i < 9; i++) old(q.x + (i % 2 ? 0.13 : -0.13) + (lr() - 0.5) * 0.05, y, q.z - 1.56 + i * 0.39, 1.0 + lr() * 0.7); } slab(M.wood, q.x - 0.02, 0.2, q.z - 1.75, q.x + 0.02, q.h, q.z + 1.75); }
  for (let i = 0; i < 84; i++) { const x = 66 + lr() * 52, z = 40 + lr() * 6, y = 3.4 + lr() * 2.6; if (Math.hypot(x - 92, z - 43) < 2.6) continue; slab(M.iron, x - 0.008, y + 0.24, z - 0.008, x + 0.008, HALL_BALCONY - 0.3, z + 0.008); old(x, y, z, 1.1 + lr() * 0.5); }
  // The Keeper's Lamp stands alone.
  { const k = H.keeper; add(turn([[0, 0], [1.25, 0], [1.25, 0.16], [0.95, 0.18], [0.95, 0.34], [0.42, 0.4], [0.32, 0.6], [0.3, 0.92], [0.44, 1.0], [0.44, 1.08], [0, 1.08]], 24), M.dark, k.x, 0, k.z); add(turn([[0.26, 0], [0.3, 0.04], [0.16, 0.1], [0.14, 0.16], [0.2, 0.2], [0, 0.2]], 18), M.bronze, k.x, 1.08, k.z); add(turn([[0.2, 0], [0.13, 0.08], [0.05, 0.12], [0.05, 0.2], [0, 0.2]], 18), M.bronze, k.x, 1.86, k.z); lamp(k.x, 1.56, k.z, 0.21, 3); }
  // The fuse cupboard.
  { const c = H.cupboard; slab(M.iron, c.x - 0.75, 0, c.z - 0.1, c.x + 0.75, 2.5, c.z + 0.5); for (const s of [-1, 1]) { slab(M.bronze, c.x + s * 0.37 - 0.32, 0.4, c.z - 0.16, c.x + s * 0.37 + 0.32, 2.3, c.z - 0.1); slab(M.iron, c.x + s * 0.06 - 0.02, 1.1, c.z - 0.24, c.x + s * 0.06 + 0.02, 1.5, c.z - 0.16); } for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.05, 0.05, 5, 8), M.bronze, c.x - 0.45 + i * 0.3, 4.9, c.z + 0.25); }
  fuseFront();
  // The cage round the stair; its gate is the grille.
  { const S = H.stair, x0 = S.x - 1.2, x1 = S.x + 1.2, z0 = 40.5, z1 = S.z0; const bars = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.16); for (let i = 0; i <= n; i++) add(new THREE.CylinderGeometry(0.018, 0.018, 2.5, 6), M.iron, mix(ax, bx, i / n), 1.25, mix(az, bz, i / n)); for (const y of [0.08, 1.2, 2.46]) slab(M.bronze, Math.min(ax, bx) - 0.03, y - 0.035, Math.min(az, bz) - 0.03, Math.max(ax, bx) + 0.03, y + 0.035, Math.max(az, bz) + 0.03); }; bars(x0, z0, x0, z1); bars(x1, z0, x1, z1); bars(x0, z0, x1, z0); for (const x of [x0, x1]) for (const z of [z0, z1]) { slab(M.iron, x - 0.07, 0, z - 0.07, x + 0.07, 2.7, z + 0.07); add(new THREE.SphereGeometry(0.1, 10, 8), M.bronze, x, 2.78, z); } }
  // Brann's desk with its drawer; the lockers of Lost Property behind it.
  { const d = H.desk; slab(M.wood, d.x - 1.2, 0, d.z - 0.4, d.x + 1.2, 0.98, d.z + 0.4); slab(M.bronze, d.x - 1.28, 0.98, d.z - 0.48, d.x + 1.28, 1.04, d.z + 0.48); slab(M.wood, d.x - 0.3, 0.62, d.z + 0.4, d.x + 0.3, 0.84, d.z + 0.44); add(new THREE.SphereGeometry(0.035, 8, 6), M.bronze, d.x, 0.73, d.z + 0.47); slab(M.paper, d.x + 0.4, 1.04, d.z - 0.15, d.x + 0.75, 1.07, d.z + 0.2); }
  for (let i = 0; i < 4; i++) { const x = 122.2 + i * 1.4; slab(M.iron, x - 0.62, 0.05, 22.5, x + 0.62, 2.35, 23.05); slab(M.bronze, x - 0.52, 0.2, 23.05, x + 0.52, 2.2, 23.09); slab(M.paper, x - 0.14, 1.75, 23.09, x + 0.14, 1.88, 23.1); }
  lamp(H.orrery.x, H.orrery.y, H.orrery.z, 0.3);
  // The model of the Hall on its table, with the roof off.
  { const t = H.table; add(turn([[0, 0], [0.7, 0], [0.72, 0.1], [0.34, 0.24], [0.26, 0.6], [0.5, 0.84], [1.68, 0.88], [1.7, 0.96], [0, 0.96]], 28), M.wood, t.x, 0, t.z); const k = 1 / 26, q = (a, b, c, d2, h) => slab(M.pale, t.x + (a - 92) * k, 0.96, t.z + (b - 32) * k, t.x + (c - 92) * k, 0.96 + h, t.z + (d2 - 32) * k); q(56, 16.6, 128, 17.4, 0.07); q(56, 46.6, 128, 47.4, 0.07); q(119.6, 17, 120.4, 30, 0.07); q(119.6, 34, 120.4, 47, 0.07); q(127.6, 17, 128.4, 29.7, 0.07); q(127.6, 34.3, 128.4, 47, 0.07); for (const p of H.pillars) add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), M.bronze, t.x + (p.x - 92) * k, 1.04, t.z + (p.z - 32) * k);
    const rib = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; rib.push([0, 1.02 + 0.50 * Math.sin(a), Math.cos(a) * 15 * k]); } for (let i = 0; i <= 9; i++) add(tube(rib, i % 9 ? 0.008 : 0.014, 20, 5), M.bronze, t.x + (56 + i * 8 - 92) * k, 0, t.z); for (const a of [0.5, 1.05, Math.PI / 2, 2.09, 2.64]) add(new THREE.CylinderGeometry(0.006, 0.006, 72 * k, 5).rotateZ(Math.PI / 2), M.bronze, t.x, 1.02 + 0.50 * Math.sin(a), t.z + Math.cos(a) * 15 * k); } // its ribs, in thin bronze
  // The Wave Room: instruments, a desk, the Ice Boat on its cradle, and the first case of all with a candle in it.
  { slab(M.wood, 58.6, 0.86, 37.0, 60.8, 0.94, 38.0); for (const x of [58.75, 60.65]) for (const z of [37.1, 37.9]) slab(M.wood, x - 0.04, 0, z - 0.04, x + 0.04, 0.86, z + 0.04); for (let i = 0; i < 3; i++) { const z = 24 + i * 1.6; add(tube([[58.4, 0, z - 0.4], [58.6, 1.4, z]], 0.03, 1, 5), M.bronze); add(tube([[58.4, 0, z + 0.4], [58.6, 1.4, z]], 0.03, 1, 5), M.bronze); add(tube([[59.1, 0, z], [58.6, 1.4, z]], 0.03, 1, 5), M.bronze); add(new THREE.CylinderGeometry(0.07, 0.1, 1.0, 12), M.bronze, 58.45, 1.55, z, 0, 0, 1.25); }
    const hull = new THREE.SphereGeometry(1, 20, 12, 0, TAU, Math.PI / 2, Math.PI / 2); const b = add(hull, M.wood, 60.6, 1.25, 41.6, 0, -0.16); b.scale.set(0.8, 0.75, 2.5); add(new THREE.TorusGeometry(1, 0.05, 6, 32).rotateX(Math.PI / 2), M.bronze, 60.6, 1.25, 41.6, 0, -0.16).scale.set(0.8, 1, 2.5); add(new THREE.CylinderGeometry(0.05, 0.07, 3.8, 8), M.wood, 60.6, 2.6, 41.4); for (const z of [-1.2, 1.2]) slab(M.iron, 59.9, 0, 41.6 + z - 0.08, 61.3, 0.6, 41.6 + z + 0.08); }
}

const hallAfter = () => G.prog.story.step > STEP_AT.g_out;
function firstRust(s, slab, M) { // one spot on the blade, and a card with a date beside it
  s.updateMatrixWorld(true); const v = new THREE.Vector3(), P = []; s.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) P.push(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).clone()); }); if (!P.length) return;
  const cx = P.reduce((t, q) => t + q.x, 0) / P.length, far = P.reduce((b, q) => Math.abs(q.x - cx) > Math.abs(b.x - cx) ? q : b), near = P.filter(q => q.distanceTo(far) < 0.3 && q.distanceTo(far) > 0.12), at = (near.length ? near : [far]).reduce((b, q) => q.z > b.z ? q : b), o = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 10, 6)), mat('#6b3216', { rough: 1 })); o.scale.set(1.3, 1, 0.35); o.position.copy(at); R.hall.group.add(o);
  slab(M.paper, at.x - 0.09, 0.84, 18.3, at.x + 0.09, 0.846, 18.42);
}
// The wave of the globe is the wave of the lake, a hand high. Its model may arrive after the Hall is built.
function globeWave(g) {
  if (g.userData.wave || !ICE.src) return; g.userData.wave = true; const geo = ICE.src.geometry, b = new THREE.Box3().setFromBufferAttribute(geo.attributes.position), k = 0.29 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
  const w = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#4a93a6', roughness: 0.2, emissive: '#0d3b48', emissiveIntensity: 0.9, side: THREE.DoubleSide })); w.scale.set(k, k * 1.35, k); w.position.set(-(b.min.x + b.max.x) / 2 * k, 0.175 - b.min.y * k * 1.35, -(b.min.z + b.max.z) / 2 * k); g.add(w);
}
// The globe that stood behind the key: it still snows in it, over a small Hall and a small wave.
const thinGlass = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN, vV; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vN, vV; void main() { vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); float f = pow(1.0 - max(dot(n, v), 0.0), 2.6), sky = smoothstep(0.86, 0.985, r.y) * 0.30 * (0.35 + 0.65 * smoothstep(0.012, 0.03, abs(r.x)) * smoothstep(0.012, 0.03, abs(r.z))) + 0.45 * smoothstep(0.985, 0.995, dot(r, normalize(vec3(0.6, 0.5, 0.62)))); gl_FragColor = vec4(vec3(0.16, 0.24, 0.32) * f + vec3(0.42, 0.52, 0.62) * sky, clamp(0.05 + 0.75 * f + 0.8 * sky, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }` }); // old thin glass: nothing in the middle, a cold rim, one window in it
function snowGlobe() { // stands on its foot at height 0; js/lampview.js puts it into the vault
  const g = new THREE.Group(); mesh(geo('globe-foot', () => new THREE.CylinderGeometry(0.15, 0.19, 0.12, 24)), mat('#3a2a1c', { rough: 0.5 }), 0, 0.06, 0, g); mesh(geo('globe-snow', () => new THREE.SphereGeometry(0.205, 24, 8, 0, TAU, Math.PI * 0.62, Math.PI * 0.38)), mat('#aebccb', { rough: 0.9 }), 0, 0.29, 0, g);
  const hut = mat('#c98a3c', { rough: 0.6, emissive: '#b5661c', glow: 0.9 }); mesh(geo('globe-hall', () => new THREE.CylinderGeometry(0.036, 0.036, 0.13, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2)), hut, 0.085, 0.185, 0.075, g).rotation.y = -0.5;
  const n = 70, r = seededRandom(12), A = new Float32Array(n * 3); for (let i = 0; i < A.length; i++) A[i] = r(); const sg = track(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(A, 3));
  const sn = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: SC_TIME }, vertexShader: 'uniform float T; void main() { float y = fract(position.y - T * (0.025 + 0.03 * position.x)), a = position.x * 40.0 + 0.4 * sin(T * 0.4 + position.z * 20.0), r = 0.19 * sqrt(position.z) * sqrt(max(0.0, 1.0 - pow(abs(y * 2.0 - 1.0), 2.0))); vec4 mv = modelViewMatrix * vec4(cos(a) * r, 0.13 + y * 0.34, sin(a) * r, 1.0); gl_PointSize = clamp(5.0 / -mv.z, 1.0, 5.0); gl_Position = projectionMatrix * mv; }', fragmentShader: 'void main() { if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(0.62, 0.70, 0.80, 0.85); }' })); sn.frustumCulled = false; g.add(sn);
  const ball = new THREE.Mesh(geo('globe-glass', () => new THREE.SphereGeometry(0.225, 36, 24)), thinGlass()); ball.position.y = 0.30; g.add(ball); ball.renderOrder = 4; g.scale.setScalar(1.15); g.traverse(o => { o.castShadow = false; }); globeWave(g); return g;
}

// ---------- Under the floor ----------

function hallVault(add, slab, turn, tube, M, T) {
  const V = HALL.vault, S = HALL.stair, r = V.r + 0.3, inside = g => { const i = g.index; if (i) for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); return g; };
  const open = 0.62; // half the width of the door to the stair, as an angle; it looks to the south-east
  const at = Math.atan2(S.z1 - 0.6 - V.z, S.x - 0.4 - V.x), th = Math.PI / 2 - at; // CylinderGeometry counts from +z towards +x
  add(inside(new THREE.CylinderGeometry(r, r, 4.4, 40, 1, true, 1.6, TAU - 1.30)), M.stone, V.x, V.y + 2.2, V.z, 0, 0, 0, T); add(inside(new THREE.CylinderGeometry(r, r, 1.6, 16, 1, true, 0.28, 1.34)), M.stone, V.x, V.y + 3.6, V.z, 0, 0, 0, T);
  add(inside(new THREE.LatheGeometry(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 1.08; return new THREE.Vector2(r * Math.cos(a), V.y + 4.4 + Math.sin(a) * 2.35); }), 40)), M.stone, V.x, 0, V.z, 0, 0, 0, T); add(inside(new THREE.CylinderGeometry(2.0, 2.05, 0.75, 32, 1, true)), M.bronze, V.x, -0.32, V.z, 0, 0, 0, T);
  add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), M.dark, V.x, V.y, V.z, 0, 0, 0, T); for (let i = 0; i < 8; i++) { const a = th + Math.PI + (i - 3.5) * 0.62, x = V.x + Math.sin(a) * (r - 0.12), z = V.z + Math.cos(a) * (r - 0.12); add(new THREE.CylinderGeometry(0.16, 0.18, 4.4, 10), M.dark, x, V.y + 2.2, z, 0, 0, 0, T); add(tube(Array.from({ length: 8 }, (_, k) => { const b = k / 7 * 1.05, q = (r - 0.12) * Math.cos(b); return [V.x + Math.sin(a) * q, V.y + 4.4 + Math.sin(b) * 2.25, V.z + Math.cos(a) * q]; }), 0.09, 14, 6), M.dark, 0, 0, 0, 0, 0, 0, T); }
  // The stair: twenty-four steps between two walls, open to the Lamp Room at its head.
  const n = 24, dz = (S.z0 - S.z1) / n, dy = V.y / n; for (let i = 0; i < n; i++) slab(M.dark, S.x - 1.05, dy * (i + 1) - 0.5, S.z0 - dz * (i + 1), S.x + 1.05, dy * (i + 1), S.z0 - dz * i + 0.04, T);
  for (const s of [-1, 1]) slab(M.stone, S.x + s * 1.2 - 0.17, V.y - 0.3, s < 0 ? 37.7 : 30.9, S.x + s * 1.2 + 0.17, -0.02, S.z0 + 0.1, T);
  // At the foot the wall steps back at an angle, so that the case is seen from the last steps.
  add(new THREE.BoxGeometry(2.3, 3.9, 0.34), M.stone, 89.94, V.y + 1.65, 37.10, 0, -Math.PI / 4, 0, T); add(new THREE.BoxGeometry(1.9, 0.55, 1.4), M.stone, 90.66, V.y + 3.12, 36.60, 0, -Math.PI / 4, 0, T); slab(M.dark, 88.9, V.y - 0.2, 35.0, 91.0, V.y - 0.006, 38.0, T); slab(M.stone, S.x - 1.2, -0.9, 35.0, S.x + 1.2, -0.3, 40.6, T); for (let i = 0; i < 5; i++) slab(M.stone, S.x - 1.1, V.y + 2.9 + i * 0.85, 35.6 + i * 1.03, S.x + 1.1, V.y + 3.4 + i * 0.85, 36.9 + i * 1.03, T);
  add(tube([[S.x + 0.98, 0.95, S.z0], [S.x + 0.98, V.y + 0.95, S.z1]], 0.035, 1, 6), M.bronze, 0, 0, 0, 0, 0, 0, T); slab(M.dark, 90.4, V.y - 0.2, 30.9, 93.2, V.y - 0.005, 36.4, T); slab(M.stone, 91.6, V.y - 0.3, 30.9, 93.3, V.y + 3.4, 31.2, T); slab(M.stone, 90.9, V.y + 2.85, 31.0, 93.2, V.y + 3.4, 36.0, T); slab(M.stone, 90.8, -0.9, 44.55, 93.2, -0.02, 44.8, T);
  for (const [x, y, z, s] of [[92.78, -0.9, 41.4, 1], [91.22, -3.25, 38.5, -1]]) { R.hall.lamps.push([x, y, z, 0.11, 1]); add(turn([[0, 0.3], [0.2, 0.18], [0.21, 0.14], [0, 0.16]], 8), M.bronze, x, y, z, 0, 0, 0, T); add(turn([[0, -0.3], [0.1, -0.2], [0.18, -0.16], [0, -0.14]], 8), M.bronze, x, y, z, 0, 0, 0, T); add(tube([[x + s * 0.24, y + 0.1, z], [x + s * 0.12, y + 0.42, z], [x, y + 0.28, z]], 0.025, 8, 5), M.bronze, 0, 0, 0, 0, 0, 0, T); }
  // One case on a low round step.
  add(turn([[0, 0], [1.0, 0], [1.0, 0.12], [0.62, 0.14], [0.56, 0.9], [0.7, 1.0], [0.7, 1.06], [0, 1.06]], 28), M.dark, V.x, V.y, V.z, 0, 0, 0, T); add(turn([[0.62, 0], [0.66, 0.02], [0.66, 0.06], [0.6, 0.07]], 28), M.bronze, V.x, V.y + 1.05, V.z, 0, 0, 0, T); slab(M.bronze, V.x - 0.15, V.y + 0.72, V.z + 0.56, V.x + 0.15, V.y + 0.88, V.z + 0.60, T);
}

// ---------- Glass ----------

const HALL_FOG = { value: new THREE.Vector4(0, 0, 0, 0) }; // the west wall: how high the breath stands (0..1), how much water runs down, how hard it was struck, seconds
const HB_V = new THREE.Vector3(), HALL_BEAST = { value: new THREE.Vector4(88, 32, 0, 0) }; // where the grown friend lies on the glass: x, z, how far the snow has melted round him (0..1)
function hallGlass(high) {
  const H = HALL, shell = (nx, nt, at) => { const P = [], U = [], I = []; for (let j = 0; j <= nx; j++) for (let i = 0; i <= nt; i++) { const q = at(j / nx, i / nt); P.push(q[0], q[1], q[2]); U.push(q[3], q[4]); } for (let j = 0; j < nx; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return { P, U, I }; };
  // The vault, from the ground on one side to the ground on the other, and the glass over the great door.
  const vault = shell(9, 72, (u, t) => { const [y, z] = hallArch(t, 0.02); return [mix(H.x0, H.x1, u), y, H.z + z, u * 72, t * 74]; });
  const end = (x, y0) => shell(20, 40, (u, t) => { const y = y0 + (H.rise - y0) * u, h = H.half * Math.pow(Math.max(0, 1 - Math.pow(y / H.rise, 2.4)), 1 / 2.4); return [x, y, H.z + h * (t * 2 - 1), h * (t * 2 - 1), y]; });
  const make = list => { const g = track(new THREE.BufferGeometry()), P = [], U = [], I = []; for (const q of list) { const n = P.length / 3; P.push(...q.P); U.push(...q.U); I.push(...q.I.map(i => i + n)); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const vert = 'varying vec2 vU; varying vec3 vN, vW; void main() { vU = uv; vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', line = 'float hgLine(float v, float w) { float f = fwidth(v), d = abs(fract(v - 0.5) - 0.5); return smoothstep(w + f, w, d) * min(1.0, w * 2.0 / max(f, 0.0001) + 0.25); }';
  const U = Object.assign({ low: { value: R.skyColor }, top: { value: R.skyTop }, fog: HALL_FOG, wave: HALL_W, eye: HALL_E, skin: HALL_S, beast: HALL_BEAST }, hallUniforms());
  const roof = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true }, uniforms: U, vertexShader: vert, fragmentShader: `varying vec2 vU; varying vec3 vN, vW; uniform vec3 low, top; uniform vec4 wave, beast; ${HALL_NOISE} ${HALL_ALIVE} ${line}
    void main() {
      vec3 V = cameraPosition - vW; float far = length(V); V /= far; vec3 N = normalize(vN); vec2 m = vec2(56.0, 32.0); bool gable = vW.x > 127.9 && vW.y > 9.9;
      bool out_ = abs(cameraPosition.z - 32.0) > 15.0 || cameraPosition.x > 128.0 || cameraPosition.x < 56.0; float f = pow(1.0 - abs(dot(V, N)), 3.0);
      // Thin iron bars: panes one metre wide, one and a half high.
      float bars = gable ? max(hgLine(vU.x / 1.5, 0.025), hgLine(vU.y / 1.5, 0.025)) : max(hgLine(vU.x, 0.028), hgLine(vU.y / 1.48, 0.024));
      // Snow lies on the crown and has slid away over some of the bays.
      float bay = floor((vW.x - 56.0) / 8.0), flat_ = gable ? 0.0 : smoothstep(15.0, 28.5, vW.y + 3.0 * h1(vec2(bay, step(32.0, vW.z)))), up = vU.y < 37.0 ? vU.y : 74.0 - vU.y; vec2 wind = vec2(vW.x + up * 0.55, up - vW.x * 0.12);
      float drift = n2(wind * vec2(0.22, 0.42)) * 0.5 + n2(wind * vec2(0.9, 0.30) + 4.0) * 0.28 + n2(vec2(vW.x * 2.6, up * 0.55)) * 0.14 + n2(wind * 3.7) * 0.08; // blown one way, combed downwards
      float sill = fract(up / 3.7), bank = gable ? 0.0 : smoothstep(0.10 + 0.34 * n2(vec2(vW.x * 0.45, floor(up / 3.7) * 7.0)), 0.0, sill) * smoothstep(9.0, 15.0, vW.y); // it stays lying above every iron rail
      float lay = max(flat_ * 1.02 + (drift - 0.5) * 1.15 - 0.30, bank * (0.35 + 0.9 * drift) - 0.12) * smoothstep(65.0, 71.0, vW.x + 3.0 * drift), snow = smoothstep(0.0, 0.30, lay) * (0.72 + 0.28 * smoothstep(0.2, 0.55, lay)), crust = smoothstep(0.0, 0.10, lay) * smoothstep(0.34, 0.10, lay); // none has fallen under the wave
      if (wave.z > 0.0) { float go = wave.z * 1.5 - 0.5 * h1(vec2(floor(vW.x * 0.6), step(32.0, vW.z))); snow *= 1.0 - smoothstep(0.0, 0.25, go * 30.0 - (vW.y - 9.0)) * step(0.0, go); } // struck: it slides off in sheets, from the eaves up
      // Somebody warm lies on the ridge (js/hall.js, onTheRoof): the snow melts round him, and the pane is clear.
      float lies = 0.0; if (beast.z > 0.0 && vW.y > 20.0) { lies = beast.z * smoothstep(8.6, 6.4, length((vW.xz - beast.xy) * vec2(0.80, 0.92)) + 3.0 * (drift - 0.5)); snow *= 1.0 - lies; }
      // Frost grows from the ground up, in ferns.
      float fern = n2(vec2(vW.x + vW.z, vW.y) * 2.3) * 0.5 + n2(vec2(vW.x - vW.z, vW.y * 1.3) * 7.0) * 0.32 + n2(vec2(vW.x + vW.z, vW.y) * 23.0) * 0.18, frost = smoothstep(0.42, 0.75, fern + 0.55 * smoothstep(6.5, 0.8, vW.y) - 0.18);
      vec3 l = vec3(clamp(vW.x, 65.0, 119.0), 3.0, vW.z < 32.0 ? 22.0 : 42.0); float warm = mix(hallLevel(l), hallLevel(vec3(l.x, 6.0, 32.0)), smoothstep(7.0, 9.0, vW.y));
      vec3 col; float a;
      if (out_) { // from the snow: gold behind frosted glass, brightest low down
        vec3 gold = vec3(1.0, 0.45, 0.12) * warm * (0.34 + 1.5 * exp(-max(vW.y - 1.0, 0.0) / 6.5) + 0.22 * smoothstep(7.5, 10.0, vW.y)) * (0.72 + 0.5 * n2(vW.xy * 0.5 + vW.z * 0.3));
        col = gold * (0.8 + 0.5 * frost) + low * (0.05 + 0.5 * f); a = 0.30 + 0.35 * frost + 0.25 * f; vec3 white = mix(top * 2.0, low, 0.62) * 0.98; white *= 0.70 + 0.62 * drift - 0.22 * crust; white += vec3(1.0, 0.47, 0.13) * warm * (0.012 + 0.10 * (1.0 - smoothstep(0.0, 0.4, lay))); col = mix(col, white, snow); a = mix(a, 0.97, snow);
      } else { // from the hall: night above, and snow with a little blue in it
        float rime = n2(vec2(vW.x, vU.y) * 0.9) * 0.6 + n2(vec2(vW.x, vU.y) * 4.1) * 0.4, pane = h1(floor(vec2(vU.x, vU.y / 1.48))); col = mix(top * 1.6, low, 0.45 + 0.3 * rime) * (0.42 + 0.5 * rime + 0.22 * pane); col += vec3(1.0, 0.47, 0.13) * warm * (0.030 * exp(-max(vW.y - 6.0, 0.0) / 6.0) + 0.006) * (0.5 + rime); a = mix(0.34 + 0.4 * frost, 0.30 + 0.34 * rime + 0.10 * pane, smoothstep(7.0, 11.0, vW.y)) + 0.15 * f; vec3 under = mix(top * 1.4, low, 0.30) * 0.42; col = mix(col, under, snow); a = mix(a, 0.93, snow);
        if (uHallR.z > 0.01) { // the green sky, caught in every pane: curtains that run from the door to the lake
          float w = vW.x + uHallR.w * 3.4, hang = n2(vec2(w * 0.085 + n2(vec2(w * 0.05, vW.z * 0.10)) * 2.2, 3.0)), ray = n2(vec2(w * 0.9 + n2(vec2(w * 0.3, 1.0)) * 2.0, vW.y * 0.05)), glow = smoothstep(0.34, 0.80, hang) * (0.35 + 1.15 * ray) * smoothstep(5.0, 13.0, vW.y);
          col += (vec3(0.020, 0.62, 0.37) + vec3(0.16, 0.02, 0.26) * smoothstep(0.55, 0.95, vW.y / 30.0) * ray) * uHallR.z * (glow * 1.15 + 0.05) * (0.50 + 0.55 * rime + 0.35 * pane); a = mix(a, max(a, 0.72), min(1.0, glow * uHallR.z * 0.6)); }
        a *= 1.0 - 0.93 * lies; col *= 1.0 - 0.80 * lies; // clear glass; what shines behind him is the sky (R.hall.behind)
      }
      col = mix(col, out_ ? vec3(0.010, 0.013, 0.020) + vec3(0.05, 0.024, 0.007) * warm : vec3(0.006, 0.008, 0.013), bars * (1.0 - 0.7 * snow)); a = max(a, bars * 0.95);
      gl_FragColor = vec4(mix(col, low, out_ ? 1.0 - exp(-far * 0.0055) : 0.0), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const g1 = new THREE.Mesh(make([vault, end(H.x1 + 0.02, 9.9)]), roof); g1.renderOrder = 6; g1.frustumCulled = false; high.add(g1); R.hall.roof = g1;
  // The piece of night behind the grown friend. A dark animal over dark glass is a stain; before the green sky one sees who it is.
  const behind = new THREE.Mesh(geo('hall-behind', () => new THREE.PlaneGeometry(1, 1)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign({ low: U.low, top: U.top, beast: HALL_BEAST }, hallUniforms()), vertexShader: 'varying vec2 vU; varying float vX; void main() { vU = uv * 2.0 - 1.0; vec4 w = modelMatrix * vec4(position, 1.0); vX = w.x; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec2 vU; varying float vX; uniform vec3 low, top; uniform vec4 beast; ${HALL_NOISE} ${HALL_ALIVE}
    void main() { float r = length(vU), w = vU.x * 9.0 + uHallR.w * 0.25, hang = n2(vec2(w * 0.30 + n2(vec2(w * 0.2, vU.y)) * 1.6, 3.0)), ray = n2(vec2(w * 2.6 + n2(vec2(w, 1.0)), vU.y * 0.9)), fold = smoothstep(0.22, 0.85, hang) * (0.45 + 0.9 * ray);
      vec3 col = mix(top * 1.6, low, 0.55) * 0.75 + vec3(0.030, 0.66, 0.42) * uHallR.z * (0.16 + 0.95 * fold); gl_FragColor = vec4(col, beast.z * smoothstep(1.0, 0.45, r) * smoothstep(55.0, 62.0, vX)); // not through the glass of the west wall
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` })); behind.renderOrder = 5; behind.frustumCulled = false; behind.visible = false; high.add(behind); R.hall.behind = behind;
  // The west wall: clear, so that the wave stands behind it; frost only along the iron. The breath of the keeper is painted here.
  const clear = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true }, uniforms: U, vertexShader: vert, fragmentShader: `varying vec2 vU; varying vec3 vN, vW; uniform vec3 low, top; uniform vec4 fog, wave, eye, skin; ${HALL_NOISE} ${HALL_ALIVE} ${KEEPER_GLSL}
    void main() {
      vec2 p = vec2(vW.z - 32.0, vW.y); vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(V.x), 3.0);
      float fern = n2(p * 2.1) * 0.5 + n2(p * 6.3 + 3.0) * 0.32 + n2(p * 21.0) * 0.18, e = min(min(abs(abs(p.x) - 6.0), abs(p.y - 0.4)), 15.0 * pow(max(0.0, 1.0 - pow(p.y / 30.0, 2.4)), 0.4167) - abs(p.x)), frost = smoothstep(0.50, 0.95, fern + 0.62 * exp(-max(e, 0.0) * 1.1) - 0.05);
      float edge = fog.x * 34.0 + 3.0 * (n2(p * 0.35 + fog.w * 0.05) - 0.5) + 1.2 * (n2(p * 1.3) - 0.5), mist = smoothstep(edge, edge - 5.0, p.y) * step(0.001, fog.x);
      float run = n2(vec2(p.x * 5.0 + n2(p * 0.7) * 1.5, p.y * 0.5 + fog.w * 1.7)), sheet = fog.y * smoothstep(0.45, 0.8, run + 0.25 * n2(vec2(p.x * 17.0, p.y * 1.5 + fog.w * 3.0)));
      vec3 col = low * (0.35 + 0.5 * frost) + vec3(1.0, 0.47, 0.13) * uHallP[0].w * 0.03 * frost; float a = 0.02 + 0.42 * frost + 0.22 * f;
      col = mix(col, low * 1.15 + vec3(0.03, 0.05, 0.06), sheet); a = mix(a, 0.55, sheet); ${LAKE_AT_GLASS}
      if (uHallR.z > 1.0) { float w = p.x + uHallR.w * 1.1, cur = smoothstep(0.40, 0.85, n2(vec2(w * 0.16 + n2(p * 0.09) * 2.0, 7.0))) * (0.4 + n2(vec2(w * 1.6, p.y * 0.06))) * smoothstep(5.0, 17.0, p.y); col = mix(col, vec3(0.016, 0.46, 0.28), 0.85 * min(1.0, cur)); a = max(a, min(0.75, cur * (uHallR.z - 1.0) * 0.55)); } // the green sky, in the last great pane
      col = mix(col, vec3(0.30, 0.38, 0.45) * (0.75 + 0.25 * fern), mist); a = mix(a, 0.96 - 0.10 * fern, mist);
      col = mix(col, vec3(0.50, 0.60, 0.68), clamp(fog.z, 0.0, 1.0)); a = max(a, clamp(fog.z, 0.0, 1.0));
      gl_FragColor = vec4(col, a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const g2 = new THREE.Mesh(make([end(H.x0 - 0.02, 0)]), clear); g2.renderOrder = 7; g2.frustumCulled = false; high.add(g2); R.hall.west = g2;
  // Cases, the vault's cover, the round glass in the floor.
  const box = [], add = g => box.push(g); for (const c of H.cases) add(placed(new THREE.BoxGeometry(c.w - 0.05, c.h - (c.low ? 0.8 : 0.88), c.d - 0.05), c.x, (c.h + (c.low ? 0.72 : 0.78)) / 2, c.z)); add(placed(new THREE.CylinderGeometry(0.52, 0.52, 0.95, 24, 1, true), H.vault.x, H.vault.y + 1.55, H.vault.z)); add(placed(new THREE.SphereGeometry(0.52, 24, 8, 0, TAU, 0, Math.PI / 2), H.vault.x, H.vault.y + 2.02, H.vault.z, 0, 0, 0, 1, 0.6, 1));
  const panes = new THREE.Mesh(mergeAll(box), new THREE.MeshStandardMaterial({ color: '#0c1218', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 0.8, depthWrite: false })); panes.renderOrder = 5; high.add(panes);
}

// ---------- The floor, and the mirror in it ----------

const MIRROR = { layer: 4, k: new Float32Array(1), m: new THREE.Matrix4(), cam: new THREE.PerspectiveCamera(), rt: null, tex: { value: null }, size: new THREE.Vector2() };
function hallFloor(flat) {
  const H = HALL, S = H.stair, sh = new THREE.Shape(); sh.moveTo(H.x0, -47); sh.lineTo(H.x1 + 0.5, -47); sh.lineTo(H.x1 + 0.5, -17); sh.lineTo(H.x0, -17); sh.closePath();
  const h1 = new THREE.Path(); h1.moveTo(S.x - 1.05, -S.z0); h1.lineTo(S.x - 1.05, -40.6); h1.lineTo(S.x + 1.05, -40.6); h1.lineTo(S.x + 1.05, -S.z0); h1.closePath(); const h2 = new THREE.Path(); h2.absarc(H.oculus.x, -H.oculus.z, H.oculus.r, 0, TAU, true); sh.holes.push(h1, h2);
  const g = track(new THREE.ShapeGeometry(sh, 40)); g.rotateX(-Math.PI / 2);
  const seg = [], W = H.grooves, f = v => v.toFixed(2); for (const k of ['walker', 'winder']) { const P = W[k].pts, n = P.length; for (let i = 0; i < (W[k].loop ? n : n - 1); i++) seg.push(`vec4(${[...P[i], ...P[(i + 1) % n]].map(f).join(', ')})`); }
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, metalness: 0, envMapIntensity: 0.35 }); m.defines = Object.assign(m.defines || {}, { NO_HILL: '' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tMir: MIRROR.tex, uMirK: { value: MIRROR.k }, uMirM: { value: MIRROR.m } });
    s.vertexShader = 'uniform mat4 uMirM; varying vec4 vMir; varying vec3 vFl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFl = position; vMir = uMirM * vec4(position, 1.0);');
    s.fragmentShader = `varying vec4 vMir; varying vec3 vFl; uniform sampler2D tMir; uniform float uMirK[1]; ${HALL_NOISE}
      const vec4 GRV[${seg.length}] = vec4[${seg.length}](${seg.join(', ')});
      float segD(vec2 p, vec4 s) { vec2 d = s.zw - s.xy, q = p - s.xy; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
      float boxD(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
      float worn, wornEdge, stoneTone;\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vFl.xz; float side = abs(p.y - 32.0); bool nave = side < 5.2 && p.x > 64.0 && p.x < 120.0;
      vec2 cell = nave ? vec2(2.0) : vec2(1.5), c = p / cell, id = floor(c), fr = abs(fract(c) - 0.5) * cell; float fw = max(fwidth(p.x), fwidth(p.y)), joint = 1.0 - smoothstep(0.006, 0.006 + fw * 1.2, min(cell.x * 0.5 - fr.x, cell.y * 0.5 - fr.y)); joint *= min(1.0, 0.02 / max(fw, 0.001));
      stoneTone = h1(id); float cloud = n2(p * 0.7 + stoneTone * 9.0) * 0.6 + n2(p * 2.9) * 0.4, vein = pow(1.0 - abs(n2(p * 1.1 + vec2(n2(p * 2.3) * 1.6, stoneTone * 7.0)) * 2.0 - 1.0), 14.0) * step(0.35, h1(id + 3.0));
      vec3 stone = vec3(0.029, 0.036, 0.050) * (0.75 + 0.5 * stoneTone) * (0.7 + 0.6 * cloud) + vec3(0.05, 0.058, 0.07) * vein * 0.55; stone *= 1.0 - 0.75 * joint;
      float brass = (1.0 - smoothstep(0.03, 0.03 + fw, abs(side - 5.3))) * step(64.0, p.x) * step(p.x, 120.0); brass = max(brass, 1.0 - smoothstep(0.05, 0.05 + fw, abs(length(p - vec2(88.0, 32.0)) - 2.22)));
      float gd = 99.0; for (int i = 0; i < ${seg.length}; i++) gd = min(gd, segD(p, GRV[i])); gd = min(gd, abs(length(p - vec2(94.6, 42.6)) - 0.8)); gd += (n2(p * 3.1) - 0.5) * 0.05;
      worn = smoothstep(0.24, 0.14, gd); wornEdge = smoothstep(0.05, 0.0, abs(gd - 0.2)) * (1.0 - smoothstep(0.02, 0.09, fw)); stone = mix(stone, vec3(0.052, 0.056, 0.062) * (0.75 + 0.5 * cloud), worn) * (1.0 - 0.45 * wornEdge);
      stone = mix(stone, vec3(0.22, 0.145, 0.06), brass);
      // Where things stand on it, it is darker.
      vec2 q = vec2(abs(mod(p.x - 60.0, 8.0) - 4.0), min(abs(p.y - 26.0), abs(p.y - 38.0))); float ao = 1.0; if (p.x > 60.0 && p.x < 124.0) { ao *= smoothstep(0.55, 1.7, length(q)) * 0.7 + 0.3; ao *= mix(1.0, smoothstep(0.0, 0.8, boxD(vec2(mod(p.x - 64.0, 8.0), q.y), vec2(4.0, 0.0), vec2(1.8, 0.45))) * 0.6 + 0.4, step(p.x, 120.0)); }
      ao *= smoothstep(-0.1, 1.0, min(p.y - 18.6, 47.0 - p.y)) * 0.6 + 0.4; for (int i = 0; i < 6; i++) { float x = i < 4 ? 70.0 + 5.2 * float(i) : 107.4 + 5.2 * float(i - 4); ao *= smoothstep(0.0, 0.7, boxD(p, vec2(x, 42.7), vec2(0.31, 1.8))) * 0.6 + 0.4; } ao *= smoothstep(0.7, 1.9, length(p - vec2(112.0, 32.0))) * 0.55 + 0.45;
      diffuseColor.rgb = stone * ao;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.19 + 0.14 * cloud + 0.30 * worn + 0.15 * joint, 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = brass * 0.8;')
      .replace('#include <emissivemap_fragment>', `if (uMirK[0] > 0.0) { // what stands on the stone stands in it too, softly
        vec2 u = vMir.xy / vMir.w; u += (vec2(h1(id + 1.0), h1(id + 2.0)) - 0.5) * 0.0045 + (vec2(n2(p * 5.0), n2(p * 5.0 + 9.0)) - 0.5) * 0.003; float gl = 1.0 - clamp(normalize(cameraPosition - vFl).y, 0.0, 1.0), fres = 0.075 + 0.72 * pow(gl, 4.0);
        vec3 r = texture2D(tMir, u, 0.6).rgb * 0.34 + texture2D(tMir, u - vec2(0.0, 0.007), 1.6).rgb * 0.26 + texture2D(tMir, u - vec2(0.0, 0.019), 2.4).rgb * 0.22 + texture2D(tMir, u - vec2(0.0, 0.042), 3.2).rgb * 0.18;
        totalEmissiveRadiance += min(r, vec3(2.4)) * fres * uMirK[0] * (1.0 - 0.72 * worn) * (1.0 - 0.6 * joint) * (0.86 + 0.28 * stoneTone); }`)
      .replace('#include <output_fragment>', 'float hm = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (hm > 0.26) outgoingLight *= (0.26 + 0.34 * (1.0 - exp((0.26 - hm) * 1.1))) / hm; // lamps lie on the stone as streaks, never as white pools\n#include <output_fragment>');
  };
  m.customProgramCacheKey = () => 'hallfloor'; const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 0.9; o.onBeforeRender = hallMirror; flat.add(o); R.hall.floor = o;
  // The Oculus: thick old glass with a bronze star in it, cold light from below.
  const oc = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, extensions: { derivatives: true }, uniforms: Object.assign({ low: { value: R.skyColor }, key: { value: HALL_U.g }, tMir: MIRROR.tex, uMirK: { value: MIRROR.k }, uMirM: { value: MIRROR.m } }, hallUniforms()), vertexShader: 'uniform mat4 uMirM; varying vec3 vW; varying vec4 vMir; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; vMir = uMirM * vec4(vW, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `varying vec3 vW; varying vec4 vMir; uniform vec3 low; uniform vec4 key[2]; uniform sampler2D tMir; uniform float uMirK[1]; ${HALL_NOISE} void main() { vec2 p = vW.xz - vec2(88.0, 32.0); float r = length(p), a = atan(p.y, p.x), w = fwidth(r) + 0.004, star = 1.0 - smoothstep(0.02, 0.02 + w, abs(fract(a / 6.28318 * 8.0 + 0.5) - 0.5) * 6.28318 / 8.0 * r); star = max(star, 1.0 - smoothstep(0.025, 0.025 + w, abs(r - 1.05))); star *= step(0.32, r);
      vec3 V = normalize(cameraPosition - vW); float f = 0.05 + 0.6 * pow(1.0 - abs(V.y), 5.0); vec3 col = vec3(0.035, 0.075, 0.09) * (0.6 + 0.6 * n2(p * 5.0)); float al = 0.22 + 0.12 * n2(p * 3.0);
      col = mix(col, vec3(0.05, 0.036, 0.018), star); al = max(al, star); if (cameraPosition.y > 0.0 && uMirK[0] > 0.0) { vec2 u = vMir.xy / vMir.w; col += texture2D(tMir, u, 1.5).rgb * f; al = min(1.0, al + f * 0.5); } gl_FragColor = vec4(col, al);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }`, side: THREE.DoubleSide });
  const e = new THREE.Mesh(track(new THREE.CircleGeometry(H.oculus.r, 48).rotateX(-Math.PI / 2)), oc); e.position.set(H.oculus.x, -0.01, H.oculus.z); e.renderOrder = 1; flat.add(e); R.hall.eye = e;
}
// The hall once more, seen from under the floor, at half the size: only what carries the mirror's layer is drawn.
const mirP = new THREE.Vector3(), mirT = new THREE.Vector3(), mirU = new THREE.Vector3(), mirPlane = new THREE.Plane(), mirC = new THREE.Vector4(), mirQ = new THREE.Vector4();
function hallMirror(r, scene, camera) {
  if (camera !== R.camera || !isHighGfx() || camera.position.y < 0.1 || !POST.w) { MIRROR.k[0] = 0; return; } const M = MIRROR, w = Math.max(64, Math.round(POST.w * 0.5)), h = Math.max(64, Math.round(POST.h * 0.5));
  if (!M.rt) { M.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); M.tex.value = M.rt.texture; } else if (M.rt.width !== w || M.rt.height !== h) M.rt.setSize(w, h);
  const c = M.cam; camera.updateMatrixWorld(); mirP.setFromMatrixPosition(camera.matrixWorld); mirT.set(0, 0, -1).transformDirection(camera.matrixWorld); mirU.set(0, 1, 0).transformDirection(camera.matrixWorld);
  c.position.set(mirP.x, -mirP.y, mirP.z); c.up.set(mirU.x, -mirU.y, mirU.z).negate(); c.up.set(mirU.x, -mirU.y, mirU.z); mirT.y *= -1; mirT.add(c.position); c.up.negate(); c.lookAt(mirT); c.near = camera.near; c.far = camera.far; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix); c.layers.set(M.layer);
  M.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  // Nothing from below the floor: the near plane is laid into it.
  mirPlane.set(mirU.set(0, 1, 0), 0.0).applyMatrix4(c.matrixWorldInverse); mirC.set(mirPlane.normal.x, mirPlane.normal.y, mirPlane.normal.z, mirPlane.constant); const e = c.projectionMatrix.elements; mirQ.set((Math.sign(mirC.x) + e[8]) / e[0], (Math.sign(mirC.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); mirC.multiplyScalar(2 / mirC.dot(mirQ)); e[2] = mirC.x; e[6] = mirC.y; e[10] = mirC.z + 1; e[14] = mirC.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; const halo = R.hall.halo && R.hall.halo.material.uniforms.tall, air = R.hall.air, tall = halo && halo.value; if (halo) halo.value = tall * 0.32; if (air) air.visible = false; r.setRenderTarget(M.rt); r.clear(); r.render(scene, c); r.setRenderTarget(was); if (halo) halo.value = tall; if (air) air.visible = true; r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; M.k[0] = 1;
}
function hallMirrorSees() { // who stands in the floor: the building, the lamps, the wave, the sky, the people near by
  const on = o => o && o.traverse(q => { if (q.layers.mask & 1) q.layers.enable(MIRROR.layer); }); for (const l of [R.hemi, R.sun, R.lantern, R.rim]) if (l) l.layers.enable(MIRROR.layer); R.scene.traverseVisible(o => { if (o.isLight) o.layers.enable(MIRROR.layer); });
  on(R.sky); on(R.city.high); on(R.lakeWave); on(R.hero); R.hall.spear.traverse(q => q.layers.disable(MIRROR.layer)); for (const v of R.npcViews) on(v.model);
}

// ---------- Lamps ----------

function hallLamps(high) {
  const L = R.hall.lamps, vert = `attribute vec4 lp; attribute float kind; varying vec3 vN, vV; varying float vK, vL; ${HALL_ALIVE} void main() { bool big = kind > 0.5 && kind < 1.5; float up = max(position.y, 0.0), beat = 1.0 + 0.05 * sin(uHallR.w * 9.0 + lp.x * 3.1 + lp.z) + 0.04 * sin(uHallR.w * 23.0 + lp.x); vec3 p = lp.xyz + position * lp.w * (big ? vec3(0.40 * (1.0 - 0.72 * up), 0.95 * beat, 0.40 * (1.0 - 0.72 * up)) : vec3(1.0, kind > 0.5 ? 1.35 : 1.0, 1.0)); vN = position; vV = cameraPosition - p; vK = kind; vL = kind > 2.5 && uHallR.x < 199.0 ? 1.0 : hallLevel(lp.xyz); if (kind < 0.5) vL *= 0.6; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
  const mt = new THREE.ShaderMaterial({ uniforms: hallUniforms(), vertexShader: vert, fragmentShader: `varying vec3 vN, vV; varying float vK, vL; void main() { float f = max(dot(normalize(vN), normalize(vV)), 0.0); vec3 hot = mix(vec3(1.0, 0.33, 0.05) * 0.9, vec3(1.0, 0.60, 0.22) * 2.0, pow(f, 1.6));
      if (vK > 2.5) { // the Keeper's Lamp: a globe of old glass, thick at its edge, and in it a woven mantle that glows
        vec3 rd = -normalize(vV) / vec3(1.0, 1.35, 1.0), c = vec3(0.0, -0.14, 0.0), r = vec3(0.30, 0.50, 0.30), o = (vN - c) / r, d = rd / r; float a = dot(d, d), b = dot(o, d), near = sqrt(max(dot(o, o) - b * b / a, 0.0)), e = 1.0 - f;
        hot = vec3(1.0, 0.45, 0.12) * (0.05 + 0.50 * exp(-1.5 * max(near - 1.0, 0.0))) * (1.0 - 0.45 * smoothstep(0.35, 0.95, vN.y)); // amber glass, sooty at the top
        if (near < 1.0) { vec3 m = o + d * (-b - sqrt(a * (1.0 - near * near))) / a; float w = 0.72 + 0.28 * sin(atan(m.z, m.x) * 22.0 + m.y * 3.0) * sin(m.y * 24.0); hot = mix(hot, vec3(1.0, 0.72, 0.36) * 1.45 * w * (0.62 + 0.38 * smoothstep(1.0, 0.2, near)) * (1.0 - 0.35 * smoothstep(0.2, 1.0, m.y)), smoothstep(1.0, 0.90, near)); }
        hot *= 1.0 - 0.55 * smoothstep(0.60, 0.80, e) * (1.0 - smoothstep(0.86, 0.97, e)); hot += vec3(1.0, 0.62, 0.30) * (0.12 + 0.50 * smoothstep(-0.5, 0.7, -vN.y + 0.5 * vN.x)) * smoothstep(0.80, 0.98, e); // the glass turns away: a dark ring, then its bright edge
        vec3 h = reflect(-normalize(vV), normalize(vN)); hot += vec3(0.55, 0.66, 0.85) * 0.5 * smoothstep(0.965, 0.985, dot(h, normalize(vec3(-0.35, 0.55, 0.76)))); // a window in it
      }
    gl_FragColor = vec4(hot * vL + vec3(0.012, 0.016, 0.022) * (1.4 - f), 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }` }); mt.userData.glow = true;
  const make = (list, g) => { const q = track(new THREE.InstancedBufferGeometry()); q.index = g.index; q.setAttribute('position', g.attributes.position); q.instanceCount = list.length; q.setAttribute('lp', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(0, 4))), 4)); q.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(list.map(l => l[4])), 1)); const o = new THREE.Mesh(q, mt); o.frustumCulled = false; high.add(o); return o; };
  make(L.filter(l => l[3] >= 0.1 && l[4] !== 3), new THREE.SphereGeometry(1, 14, 10)); make(L.filter(l => l[4] === 3), new THREE.SphereGeometry(1, 36, 24)); make(L.filter(l => l[3] < 0.1), new THREE.OctahedronGeometry(1, 1));
  // The air round every lamp.
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => l.slice(0, 3)), 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(L.map(l => l[4]), 1)); g.setAttribute('size', new THREE.Float32BufferAttribute(L.map(l => l[3]), 1));
  const halo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ tall: { value: 540 } }, hallUniforms()), vertexShader: `attribute float kind, size; uniform float tall; varying float vL; ${HALL_ALIVE} void main() { vec4 mv = viewMatrix * vec4(position, 1.0); float s = kind > 2.5 ? 2.6 : kind > 1.5 ? 0.42 : kind > 0.5 ? size * 11.0 : 0.34; vL = (kind > 1.5 && kind < 2.5 ? 0.5 : kind < 0.5 ? 0.35 : 1.0) * (kind > 2.5 && uHallR.x < 199.0 ? 1.0 : hallLevel(position)); gl_PointSize = min(s * projectionMatrix[1][1] * tall / max(-mv.z, 0.3), 460.0); mv.xyz *= 1.0 - 0.25 / max(1.0, length(mv.xyz)); gl_Position = projectionMatrix * mv; if (vL < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'varying float vL; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); a = a * a * (0.25 + 0.75 * a); gl_FragColor = vec4(vec3(1.0, 0.45, 0.12) * a * 0.42 * vL, 1.0); }' })); halo.frustumCulled = false; halo.renderOrder = 8; high.add(halo); R.hall.halo = halo;
}

// Dust that hangs in the light of the lamps, and the hero's breath in the cold (the last thirty points): one draw.
const COLDAIR = { at: { value: new THREE.Vector4(0, 0, 0, 9) }, to: { value: new THREE.Vector2(1, 0) }, t: 0 };
function hallAir(high) {
  const n = 730, k = 30, dn = 110, r = seededRandom(909), S = new Float32Array((n + k) * 4), g = track(new THREE.BufferGeometry()); for (let i = 0; i < S.length; i++) S[i] = r(); for (let i = n; i < n + k; i++) S[i * 4 + 3] = 2 + r(); for (let i = 0; i < dn; i++) S[i * 4 + 3] = 1.05 + 0.3 * r(); /* these hang in the beam of the vault */
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + k) * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 4));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ tall: { value: 540 }, mouth: COLDAIR.at, away: COLDAIR.to }, hallUniforms()), vertexShader: `attribute vec4 seed; uniform float tall; uniform vec4 mouth; uniform vec2 away; varying vec4 vC; ${HALL_ALIVE}
    void main() { float t = uHallR.w, s; vec3 p; bool air = seed.w > 1.5;
      if (air) { float a = clamp(mouth.w * 0.62 - seed.x * 0.22, 0.0, 1.0), go = 0.06 + 0.62 * sqrt(a); p = mouth.xyz + vec3(away.x * go, 0.10 * a + 0.05 * a * a, away.y * go) + (seed.xyz - 0.5) * (0.08 + 0.42 * a); s = 0.05 + 0.30 * a; vC = vec4(0.46, 0.56, 0.68, 0.021 * smoothstep(0.0, 0.10, a) * pow(1.0 - a, 1.5)); }
      else if (seed.w > 1.02) { float h = fract(seed.y - t * 0.006 * (0.4 + seed.z)), a = seed.z * 40.0 + t * 0.07 * (seed.x - 0.5), q = sqrt(seed.x) * mix(1.12, 0.5, h); p = vec3(88.0 + q * cos(a), -6.9 + 6.2 * h, 32.0 + q * sin(a)) + 0.10 * vec3(sin(t * 0.3 + a), 0.0, cos(t * 0.23 + a)); s = 0.008 + 0.012 * fract(seed.w * 31.0); vC = vec4(vec3(0.42, 0.66, 0.92) * (0.35 + 0.65 * fract(seed.w * 57.0)) * step(cameraPosition.y, 1.2), 1.0); }
      else { p = vec3(63.0 + 58.0 * seed.x, 0.3 + 8.5 * fract(seed.y - t * 0.004 * (0.4 + seed.w)), 25.5 + 13.0 * seed.z) + 0.5 * vec3(sin(t * 0.13 + seed.w * 40.0), sin(t * 0.21 + seed.x * 40.0), cos(t * 0.11 + seed.y * 40.0)); s = 0.012 + 0.016 * seed.w * seed.w; vC = vec4(0.0); }
      vec3 l = vec3(64.0 + 8.0 * floor((p.x - 64.0) / 8.0 + 0.5), 4.7, p.z < 32.0 ? 27.25 : 36.75), to = l - p; float glow = hallLevel(l) * smoothstep(7.0, 0.0, length(to)) / (0.5 + dot(to, to)); if (seed.w > 1.02 && !air) {} else if (air) vC.rgb += vec3(1.0, 0.5, 0.17) * glow * 1.6; else vC = vec4(vec3(1.0, 0.56, 0.24) * glow * 2.0 + vec3(0.03, 0.045, 0.06) * smoothstep(80.0, 58.0, p.x), 1.0);
      vec4 mv = viewMatrix * vec4(p, 1.0); float px = s * projectionMatrix[1][1] * tall / max(-mv.z, 0.4); vC.a *= air ? 1.0 : min(1.0, px / 1.4) * smoothstep(0.5, 1.6, -mv.z); gl_PointSize = max(px, air ? 1.0 : 1.4); gl_Position = projectionMatrix * mv; if (vC.a < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'varying vec4 vC; void main() { float a = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(vC.rgb * vC.a * a * a, 1.0); }' })); o.frustumCulled = false; o.renderOrder = 9; high.add(o); R.hall.air = o;
}
// The one beam of the vault: what light there is over the old glass in the floor falls on the case. A cone without a shadow, soft at its edges, with slow streaks in it.
function hallBeam(high) {
  const V = HALL.vault, g = track(new THREE.CylinderGeometry(0.62, 1.32, 6.35, 40, 1, true)); g.translate(V.x, V.y + 3.2, V.z);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: hallUniforms(), vertexShader: 'varying vec3 vW, vN; void main() { vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vW, vN; uniform vec4 uHallR; ${HALL_NOISE} void main() { vec3 v = normalize(cameraPosition - vW); float h = (vW.y + 7.0) / 6.35, a = atan(vW.z - 32.0, vW.x - 88.0), e = abs(dot(normalize(vN.xz), normalize(v.xz))); e = smoothstep(0.0, 0.95, e);
      float streak = 0.62 + 0.38 * n2(vec2(a * 5.0, uHallR.w * 0.05)) + 0.25 * n2(vec2(a * 13.0, 4.0 - uHallR.w * 0.07)), k = e * e * streak * smoothstep(0.0, 0.10, h) * mix(0.50, 1.15, smoothstep(0.1, 1.0, h)); vec3 c = mix(vec3(0.16, 0.30, 0.46), vec3(0.10, 0.52, 0.36), 0.7 * clamp(uHallR.z, 0.0, 1.0));
      gl_FragColor = vec4(c * k * 0.34 * smoothstep(0.3, 1.4, length(cameraPosition - vW)), 1.0); }` })); o.renderOrder = 8.5; high.add(o); R.hall.beam = o;
}
function viewBreath(dt, p) { // one breath every three seconds and a half, faster when running
  COLDAIR.t += dt * (Math.hypot(p.vx || 0, p.vy || 0) > 180 ? 1.7 : 1); COLDAIR.at.value.w += dt; if (COLDAIR.t < 3.5) return; COLDAIR.t = 0; const f = p.facing === undefined ? p.angle || 0 : p.facing, c = Math.cos(f), s = Math.sin(f); COLDAIR.at.value.set(p.x / PX + c * 0.15, (R.heroY || 0) + (p.lift || 0) / PX + 1.6, p.y / PX + s * 0.15, 0); COLDAIR.to.value.set(c, s);
}
// Icicles under every ledge of the front and along the lowest rail of the glass; long ones under the wave, where it has dripped once.
function hallIcicles(high) {
  const L = [], r = seededRandom(515), H = HALL, one = (x, y, z, l) => L.push(placed(new THREE.ConeGeometry(0.028 + l * 0.045, l, 6, 3, true).rotateX(Math.PI).translate(0, -l / 2, 0), x, y, z, (r() - 0.5) * 0.05, r() * 6, (r() - 0.5) * 0.05));
  for (let z = 17.2; z < 46.8; z += 0.16 + r() * 0.34) if (n2js(z * 0.7) > 0.32) one(H.x1 + 0.84, 9.42, z, 0.12 + Math.pow(r(), 2.4) * 1.25); for (const s of [-1, 1]) for (let x = 56.4; x < 127.6; x += 0.22 + r() * 0.5) if (n2js(x * 0.5 + s * 9) > 0.40) one(x, 8.72, H.z + s * 15.0, 0.12 + Math.pow(r(), 2.2) * (x < 72 ? 1.9 : 1.1));
  const m = new THREE.MeshStandardMaterial({ color: '#6f95a8', roughness: 0.08, metalness: 0, envMapIntensity: 1.5, transparent: true, opacity: 0.72, emissive: '#16303c', emissiveIntensity: 0.5 }), o = new THREE.Mesh(mergeAll(L), m); o.renderOrder = 6.5; high.add(o);
}
const n2js = v => { const h = q => { const s = Math.sin(q * 127.1) * 43758.5; return s - Math.floor(s); }, i = Math.floor(v), f = v - i; return mix(h(i), h(i + 1), f * f * (3 - 2 * f)); };

// ---------- Every frame ----------

function viewHall(dt) {
  if (!R.hall) return; { const B = HALL_BEAST.value, on = DG.mode === 'roof' && DG.seat; if (on && B.z < 0.01) { B.x = DG.x; B.y = DG.z; } if (on) { B.x += (DG.x - B.x) * Math.min(1, dt * 0.9); B.y += (DG.z - B.y) * Math.min(1, dt * 0.9); } B.z = clamp(B.z + dt * (on ? 0.22 : -0.10), 0, 1); const N = R.hall.behind; if (N && (N.visible = B.z > 0.01 && DG.mode === 'roof')) { const e = R.camera.position; HB_V.set(DG.x - e.x, DG.y - e.y, DG.z - e.z).normalize(); N.position.set(DG.x, DG.y, DG.z).addScaledVector(HB_V, 9); N.scale.set(46, 34, 1); N.lookAt(e); } } const p = G.player, c = R.camera.position, x = p.x / PX, z = p.y / PX, near = hBox(c.x, c.z, 56, 17, 128, 47); hallLightStep(dt);
  LAND.still = (LAND.still || 0) + ((near < 0 ? 1 : 0) - (LAND.still || 0)) * Math.min(1, (R.realDt || 0.016) * 3); FOGU.a[0] *= 1 - 0.62 * LAND.still; if (R.hall.halo) R.hall.halo.material.uniforms.tall.value = POST.h || 540;
  if ((R.hall.seeT = (R.hall.seeT || 0) - 1) <= 0) { R.hall.seeT = 40; hallMirrorSees(); }
  { const f = HALL_FOG.value; f.w = SC_TIME.value; f.x = HS.fog || 0; const s = HS.flood ? HS.flood.t : 99; f.z = s < 0.6 ? Math.min(1, s / 0.07) * (1 - sstep(0.2, 0.5, s)) : 0; /* one soft white third of a second, in the glass only */ f.y = s < 40 ? Math.min(1, Math.exp(-(s - 1) * 0.30)) : 0; if (HS.struck) HALL_W.value.z = Math.min(1, HALL_W.value.z + dt * 0.45); }
  if (R.hall.air) { R.hall.air.material.uniforms.tall.value = POST.h || 540; viewBreath(dt, p); }
  R.hall.beam.visible = R.camera.position.y < 0.6; // only for whoever is down there
  // The key under its glass, while it is there: a small cold light in the vault.
  const lit = Math.hypot(x - 88, z - 32) < 40, gone = chapterHas('g_vault');  HALL_U.g.set([88, HALL.vault.y + 1.9, 32, lit ? gone ? 6 : 17 : 0], 0); if (HS.green >= 0) HS.green += dt; const run = hallGreen(); HALL_U.r[2] = Math.max(MOOD.grace || 0, run * 0.6) + run * 1.7; HALL_U.h.set([0.75, 0.86, 1.0, 0], 0);
}

// The front of the fuse cupboard: two brass doors, a little window in the middle, a plate that says FUSES. When the lamps are out some
// light comes through the gap of the doors, round their edges and out of the window (js/lampview.js, viewFuses), so that one finds it in the
// dark. The same kind of material as the name over the great door, so the graphics card has nothing new to learn.
const FUSE = { name: 'The fuse cupboard', w: 1.5, h: 2.92, eyes: 1.72, front: 0.18 };
function fuseTexture(name, light) {
  const k = 200, W = FUSE.w * k, H = FUSE.h * k, Y = y => H - y * k, X = x => W / 2 + x * k;
  return cityTexture(name, W, H, c => {
    const box = (x0, y0, x1, y1) => c.rect(X(x0), Y(y1), (x1 - x0) * k, (y1 - y0) * k), fill = (s, ...b) => { c.fillStyle = s; c.beginPath(); box(...b); c.fill(); }; c.clearRect(0, 0, W, H);
    fill(light ? '#000' : '#2b333d', -0.75, 0, 0.75, 2.5); fill(light ? '#000' : '#33291a', -0.56, 2.54, 0.56, 2.9);
    for (const s of [-1, 1]) { const x0 = s < 0 ? -0.69 : 0.025, x1 = s < 0 ? -0.025 : 0.69; if (!light) { fill('#80653a', x0, 0.4, x1, 2.3); fill('#6b5330', x0 + 0.09, 0.52, x1 - 0.09, 1.36); c.strokeStyle = '#a98a52'; c.lineWidth = 3; c.beginPath(); box(x0 + 0.09, 0.52, x1 - 0.09, 1.36); c.stroke(); } }
    if (light) { // soft first, then the sharp line in it
      c.strokeStyle = '#ffb45a'; for (const [w, a] of [[26, 0.10], [14, 0.18], [5, 1]]) { c.lineWidth = w; c.globalAlpha = a; c.beginPath(); c.moveTo(X(0), Y(0.42)); c.lineTo(X(0), Y(2.28)); c.stroke(); c.globalAlpha = a * 0.55; c.lineWidth = w * 0.7; c.beginPath(); box(-0.705, 0.385, 0.705, 2.315); c.stroke(); } c.globalAlpha = 1;
    }
    fill(light ? '#0a0f06' : '#07080a', -0.36, 1.48, 0.36, 1.97); c.strokeStyle = light ? '#ffb45a' : '#b0905a'; c.globalAlpha = light ? 0.75 : 1; c.lineWidth = 6; c.beginPath(); box(-0.36, 1.48, 0.36, 1.97); c.stroke(); c.globalAlpha = 1;
    c.font = `600 ${0.27 * k}px "Barlow Condensed", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = light ? '#d89a4a' : '#e6dfd0'; c.fillText('F U S E S', X(0), Y(2.71)); if (!light) for (const s of [-0.5, 0.5]) { c.beginPath(); c.arc(X(s), Y(2.72), 4, 0, 7); c.fill(); }
  });
}
function fuseFront() {
  const c = HALL.cupboard, m = R.hall.fuses = new THREE.Mesh(track(new THREE.PlaneGeometry(FUSE.w, FUSE.h)), new THREE.MeshStandardMaterial({ map: fuseTexture('fusefront', false), alphaTest: 0.4, color: '#ffffff', roughness: 0.5, metalness: 0.45, emissive: '#ffffff', emissiveMap: fuseTexture('fuselight', true), emissiveIntensity: 0.12 }));
  m.position.set(c.x, FUSE.h / 2, c.z - FUSE.front); m.rotation.y = Math.PI; R.hall.group.add(m);
}
