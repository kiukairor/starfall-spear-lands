// What the Hall of Old Things is made of: black stone, black iron, dull bronze and glass. Everything that stands still is built
// from small shapes and becomes one mesh (js/pack.js); its plan is HALL in js/hall.js, its lamps are numbers (js/halllight.js).
//   buildMuseum(high, flat)   the whole building; high: what is left out in the views from above
//   viewHall(dt)              every frame: the light, the lamps, the mirror in the floor, the glass

const hallStuff = {};
function hallPaints() {
  if (hallStuff.iron) return hallStuff;
  return Object.assign(hallStuff, {
    stone: hallStone('#48505d', 1.7, 0.72), dark: hallStone('#2a313c', 1.2, 0.0, 0.42), pale: hallStone('#5d6672', 1.0, 0.62),
    iron: scanMaterial('#222a35', 'paint', 1.4, { roughness: 0.46, metalness: 0.7 }), bronze: scanMaterial('#7a6238', 'paint', 1.1, { roughness: 0.5, metalness: 0.85 }), wood: scanMaterial('#5c4230', 'planks', 1.8, { roughness: 0.5 }),
    cloth: scanMaterial('#8a3a30', 'plaster', 1, { roughness: 0.95 }), paper: mat('#a89878', { rough: 0.9 }),
  });
}
// Great cut blocks, w metres long and h high (h 0: one piece), with a fine joint and a soft edge; the photographed plaster gives the grain.
function hallStone(color, w, h, rough = 0.66) {
  const m = scanMaterial(color, 'plaster', 1.6, { roughness: rough }).clone(), was = scanMaterial(color, 'plaster', 1.6, { roughness: rough }).onBeforeCompile; m.userData = { hall: 1 };
  m.onBeforeCompile = s => { was(s); s.fragmentShader = `${HZ_NOISE}\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
      { vec3 an = abs(vRestN), qa; vec2 u; vec3 tu, tv; if (an.y > 0.7) { u = vRest.xz; tu = vec3(1.0, 0.0, 0.0); tv = vec3(0.0, 0.0, 1.0); } else if (an.x > an.z) { u = vRest.zy; tu = vec3(0.0, 0.0, 1.0); tv = vec3(0.0, 1.0, 0.0); } else { u = vRest.xy; tu = vec3(1.0, 0.0, 0.0); tv = vec3(0.0, 1.0, 0.0); }
        diffuseColor.rgb = mix(diffuse * 0.85, diffuseColor.rgb, 0.42); float stain = n2(u * 0.23) * 0.6 + n2(u * vec2(1.9, 0.5)) * 0.4; diffuseColor.rgb *= 0.70 + 0.52 * stain;
        ${h ? `vec2 b = vec2(${w.toFixed(3)}, ${h.toFixed(3)}); float row = floor(u.y / b.y); vec2 c = vec2(u.x / b.x + 0.5 * mod(row, 2.0) + 0.22 * h1(vec2(row, 3.0)), u.y / b.y), id = floor(c), f = (fract(c) - 0.5) * b, e = b * 0.5 - abs(f); float fw = max(fwidth(u.x), fwidth(u.y)), j = min(e.x, e.y), near = 1.0 - smoothstep(0.02, 0.10, fw);
        diffuseColor.rgb *= 0.80 + 0.40 * h1(id) ; diffuseColor.rgb *= 1.0 - 0.72 * (1.0 - smoothstep(0.004, 0.012 + fw, j)) * min(1.0, 0.02 / max(fw, 0.001) + 0.15);
        vec3 bend = (tu * sign(f.x) * smoothstep(0.05, 0.0, e.x) + tv * sign(f.y) * smoothstep(0.05, 0.0, e.y) + tu * (h1(id + 7.0) - 0.5) * 0.10 + tv * (h1(id + 11.0) - 0.5) * 0.10) * near; normal = normalize(normal + (viewMatrix * vec4(bend * 0.75, 0.0)).xyz); roughnessFactor = clamp(roughnessFactor + 0.18 * (h1(id + 5.0) - 0.5), 0.12, 1.0);` : ''} }
      #include <emissivemap_fragment>`); };
  m.customProgramCacheKey = () => ['hallstone', w, h].join(); return m;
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
  high.add(packTown(S), packTown(T)); hallGlass(high); hallFloor(flat); hallLamps(high);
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
  for (const s of [-1, 1]) { const leaf = new THREE.Group(); leaf.position.set(E - 0.5, 0, 32 + s * (d.w / 2 + 0.1)); leaf.rotation.y = s * 0.12; const p = (m, a, b, c, e, f, g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(e, f, g); leaf.add(o); }; p(M.wood, 2.3, 4.6, 0.14, -1.2, 2.32, 0); for (const y of [0.5, 2.3, 4.1]) p(M.bronze, 2.34, 0.12, 0.2, -1.2, y, 0); for (const x of [-0.12, -2.26]) p(M.bronze, 0.12, 4.5, 0.2, x, 2.3, 0); add(new THREE.BoxGeometry(0.02, 0.02, 0.02), M.wood, E, -0.2, 32).parent.add(leaf); }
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
  const lantern = (x, y, z, s, bx, bz) => { for (const g of [cage, base]) add(g, M.bronze, x, y, z).scale.setScalar(s); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; add(bar, M.iron, x + Math.cos(a) * 0.29 * s, y, z + Math.sin(a) * 0.29 * s).scale.setScalar(s); } add(tube([[bx, y + 0.35, bz], [mix(bx, x, 0.5), y + 1.05 * s + 0.1, mix(bz, z, 0.5)], [x, y + 0.95 * s, z], [x, y + 0.55 * s, z]], 0.035, 12, 6), M.bronze); lamp(x, y, z, 0.17 * s); };
  for (const p of H.pillars) { const s = p.z < 32 ? 1 : -1; if (p.x > 64) lantern(p.x, 4.7, p.z + s * 1.25, 1.15, p.x, p.z + s * 0.4); else lantern(p.x - 0.9, 4.7, p.z + s * 1.25, 1.15, p.x - 0.3, p.z + s * 0.3); lantern(p.x, 4.1, p.z - s * 1.2, 0.8, p.x, p.z - s * 0.4); }
  for (const z of [24.4, 39.6]) lantern(124, 4.6, z, 1.1, 124, z < 32 ? 22.4 : 41.6); for (const z of [27.4, 36.6]) lantern(129.3, 4.9, z, 1.35, 128.4, z);
  // Tall cases along the north wall, desk cases between the pillars.
  for (const c of H.cases) {
    const x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, z0 = c.z - c.d / 2, z1 = c.z + c.d / 2, lo = c.low ? 0.72 : 0.78;
    slab(M.wood, x0, 0.08, z0, x1, lo, z1); slab(M.dark, x0 - 0.05, 0, z0 - 0.05, x1 + 0.05, 0.1, z1 + 0.05); slab(M.bronze, x0 - 0.04, lo, z0 - 0.04, x1 + 0.04, lo + 0.05, z1 + 0.04); slab(M.bronze, x0 - 0.03, c.h - 0.08, z0 - 0.03, x1 + 0.03, c.h, z1 + 0.03);
    for (const x of c.low ? [x0, (x0 + x1) / 2, x1] : [x0, x1]) for (const z of [z0, z1]) slab(M.bronze, x - 0.022, lo, z - 0.022, x + 0.022, c.h, z + 0.022);
    if (!c.low) { slab(M.wood, x0, c.h, z0, x1, c.h + 0.22, z1); if (c.n > 1) slab(M.cloth, x0 + 0.03, lo, z0 - 0.02, x1 - 0.03, c.h, z0 + 0.03); lamp(c.x - 0.4, c.h - 0.12, c.z + 0.1, 0.03, 0); lamp(c.x + 0.4, c.h - 0.12, c.z + 0.1, 0.03, 0); if (c.n) slab(M.paper, c.x - 0.22, 0.52, z1 + 0.005, c.x + 0.22, 0.66, z1 + 0.02); }
  }
  // Inside them, small old things: a pot, a globe, a bell, books, a boot, a clock. Nothing twice in a row.
  const things = [turn([[0, 0], [0.16, 0], [0.24, 0.16], [0.2, 0.36], [0.1, 0.44], [0.14, 0.5], [0, 0.5]], 16), new THREE.SphereGeometry(0.2, 16, 12).translate(0, 0.32, 0), turn([[0, 0.42], [0.06, 0.4], [0.12, 0.28], [0.16, 0.1], [0.24, 0], [0, 0.02]], 16), new THREE.BoxGeometry(0.34, 0.1, 0.26).translate(0, 0.05, 0), turn([[0, 0], [0.12, 0], [0.03, 0.06], [0.03, 0.3], [0.13, 0.36], [0.14, 0.54], [0, 0.44]], 14), new THREE.CylinderGeometry(0.19, 0.19, 0.08, 20).rotateX(Math.PI / 2).translate(0, 0.24, 0)], ink = [M.paper, M.bronze, M.pale, M.cloth, M.bronze, M.iron], rnd = seededRandom(11);
  for (const c of H.cases) { if (c.n === 3 || c.n === 11 || c.n === 1) continue; const n = c.low ? 5 : 3, y = c.low ? 0.77 : 0.83; for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * 6), o = add(things[k], ink[(k + Math.floor(rnd() * 3)) % 6], c.x + (i + 0.5 - n / 2) * c.w / n * 0.86, y, c.z + (rnd() - 0.5) * 0.2, 0, rnd() * 6); o.scale.setScalar(c.low ? 0.5 : 1.0 + rnd() * 0.7); } }
  // Case 3, the loaf. Case 11, the spear with the notch, and beside it a painting by a child.
  { const x = caseX(3); slab(M.wood, x - 0.4, 0.83, 17.9, x + 0.4, 0.88, 18.35); const l = add(new THREE.SphereGeometry(0.26, 18, 12), mat('#8a5a2e', { rough: 0.85 }), x, 1.0, 18.12); l.scale.set(1.25, 0.62, 0.8); }
  { const x = caseX(11), s = makeWeaponModel(WEAPONS.scrap_spear); s.scale.setScalar(0.86); s.rotation.set(0, 0, 1.42); s.position.set(x - 0.05, 1.62, 18.15); s.traverse(o => { o.castShadow = false; }); R.hall.spear = s; R.hall.group.add(s);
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
  // The cage round the stair; its gate is the grille.
  { const S = H.stair, x0 = S.x - 1.2, x1 = S.x + 1.2, z0 = 40.5, z1 = S.z0; const bars = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.16); for (let i = 0; i <= n; i++) add(new THREE.CylinderGeometry(0.018, 0.018, 2.5, 6), M.iron, mix(ax, bx, i / n), 1.25, mix(az, bz, i / n)); for (const y of [0.08, 1.2, 2.46]) slab(M.bronze, Math.min(ax, bx) - 0.03, y - 0.035, Math.min(az, bz) - 0.03, Math.max(ax, bx) + 0.03, y + 0.035, Math.max(az, bz) + 0.03); }; bars(x0, z0, x0, z1); bars(x1, z0, x1, z1); bars(x0, z0, x1, z0); for (const x of [x0, x1]) for (const z of [z0, z1]) { slab(M.iron, x - 0.07, 0, z - 0.07, x + 0.07, 2.7, z + 0.07); add(new THREE.SphereGeometry(0.1, 10, 8), M.bronze, x, 2.78, z); } }
  // Brann's desk with its drawer; the lockers of Lost Property behind it.
  { const d = H.desk; slab(M.wood, d.x - 1.2, 0, d.z - 0.4, d.x + 1.2, 0.98, d.z + 0.4); slab(M.bronze, d.x - 1.28, 0.98, d.z - 0.48, d.x + 1.28, 1.04, d.z + 0.48); slab(M.wood, d.x - 0.3, 0.62, d.z + 0.4, d.x + 0.3, 0.84, d.z + 0.44); add(new THREE.SphereGeometry(0.035, 8, 6), M.bronze, d.x, 0.73, d.z + 0.47); slab(M.paper, d.x + 0.4, 1.04, d.z - 0.15, d.x + 0.75, 1.07, d.z + 0.2); }
  for (let i = 0; i < 4; i++) { const x = 122.2 + i * 1.4; slab(M.iron, x - 0.62, 0.05, 22.5, x + 0.62, 2.35, 23.05); slab(M.bronze, x - 0.52, 0.2, 23.05, x + 0.52, 2.2, 23.09); slab(M.paper, x - 0.14, 1.75, 23.09, x + 0.14, 1.88, 23.1); }
  // The model of the Hall on its table, with the roof off.
  { const t = H.table; add(turn([[0, 0], [0.7, 0], [0.72, 0.1], [0.34, 0.24], [0.26, 0.6], [0.5, 0.84], [1.68, 0.88], [1.7, 0.96], [0, 0.96]], 28), M.wood, t.x, 0, t.z); const k = 1 / 26, q = (a, b, c, d2, h) => slab(M.pale, t.x + (a - 92) * k, 0.96, t.z + (b - 32) * k, t.x + (c - 92) * k, 0.96 + h, t.z + (d2 - 32) * k); q(56, 16.6, 128, 17.4, 0.07); q(56, 46.6, 128, 47.4, 0.07); q(119.6, 17, 120.4, 30, 0.07); q(119.6, 34, 120.4, 47, 0.07); q(127.6, 17, 128.4, 29.7, 0.07); q(127.6, 34.3, 128.4, 47, 0.07); for (const p of H.pillars) add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), M.bronze, t.x + (p.x - 92) * k, 1.04, t.z + (p.z - 32) * k); }
  // The Wave Room: instruments, a desk, the Ice Boat on its cradle, and the first case of all with a candle in it.
  { slab(M.wood, 58.6, 0.86, 37.0, 60.8, 0.94, 38.0); for (const x of [58.75, 60.65]) for (const z of [37.1, 37.9]) slab(M.wood, x - 0.04, 0, z - 0.04, x + 0.04, 0.86, z + 0.04); for (let i = 0; i < 3; i++) { const z = 24 + i * 1.6; add(tube([[58.4, 0, z - 0.4], [58.6, 1.4, z]], 0.03, 1, 5), M.bronze); add(tube([[58.4, 0, z + 0.4], [58.6, 1.4, z]], 0.03, 1, 5), M.bronze); add(tube([[59.1, 0, z], [58.6, 1.4, z]], 0.03, 1, 5), M.bronze); add(new THREE.CylinderGeometry(0.07, 0.1, 1.0, 12), M.bronze, 58.45, 1.55, z, 0, 0, 1.25); }
    const hull = new THREE.SphereGeometry(1, 20, 12, 0, TAU, Math.PI / 2, Math.PI / 2); const b = add(hull, M.wood, 60.6, 1.25, 41.6, 0, -0.16); b.scale.set(0.8, 0.75, 2.5); add(new THREE.TorusGeometry(1, 0.05, 6, 32).rotateX(Math.PI / 2), M.bronze, 60.6, 1.25, 41.6, 0, -0.16).scale.set(0.8, 1, 2.5); add(new THREE.CylinderGeometry(0.05, 0.07, 3.8, 8), M.wood, 60.6, 2.6, 41.4); for (const z of [-1.2, 1.2]) slab(M.iron, 59.9, 0, 41.6 + z - 0.08, 61.3, 0.6, 41.6 + z + 0.08); }
}

// ---------- Under the floor ----------

function hallVault(add, slab, turn, tube, M, T) {
  const V = HALL.vault, S = HALL.stair, r = V.r + 0.3, inside = g => { const i = g.index; if (i) for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); return g; };
  const open = 0.62; // half the width of the door to the stair, as an angle; it looks to the south-east
  const at = Math.atan2(S.z1 - 0.6 - V.z, S.x - 0.4 - V.x), th = Math.PI / 2 - at; // CylinderGeometry counts from +z towards +x
  add(inside(new THREE.CylinderGeometry(r, r, 4.4, 40, 1, true, 1.6, TAU - 0.88)), M.stone, V.x, V.y + 2.2, V.z, 0, 0, 0, T); add(inside(new THREE.CylinderGeometry(r, r, 1.6, 12, 1, true, 0.70, 0.92)), M.stone, V.x, V.y + 3.6, V.z, 0, 0, 0, T);
  add(inside(new THREE.LatheGeometry(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 1.08; return new THREE.Vector2(r * Math.cos(a), V.y + 4.4 + Math.sin(a) * 2.35); }), 40)), M.stone, V.x, 0, V.z, 0, 0, 0, T); add(inside(new THREE.CylinderGeometry(2.0, 2.05, 0.75, 32, 1, true)), M.bronze, V.x, -0.32, V.z, 0, 0, 0, T);
  add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), M.dark, V.x, V.y, V.z, 0, 0, 0, T); for (let i = 0; i < 8; i++) { const a = th + Math.PI + (i - 3.5) * 0.62, x = V.x + Math.sin(a) * (r - 0.12), z = V.z + Math.cos(a) * (r - 0.12); add(new THREE.CylinderGeometry(0.16, 0.18, 4.4, 10), M.dark, x, V.y + 2.2, z, 0, 0, 0, T); add(tube(Array.from({ length: 8 }, (_, k) => { const b = k / 7 * 1.05, q = (r - 0.12) * Math.cos(b); return [V.x + Math.sin(a) * q, V.y + 4.4 + Math.sin(b) * 2.25, V.z + Math.cos(a) * q]; }), 0.09, 14, 6), M.dark, 0, 0, 0, 0, 0, 0, T); }
  // The stair: twenty-four steps between two walls, open to the Lamp Room at its head.
  const n = 24, dz = (S.z0 - S.z1) / n, dy = V.y / n; for (let i = 0; i < n; i++) slab(M.dark, S.x - 1.05, dy * (i + 1) - 0.5, S.z0 - dz * (i + 1), S.x + 1.05, dy * (i + 1), S.z0 - dz * i + 0.04, T);
  for (const s of [-1, 1]) slab(M.stone, S.x + s * 1.2 - 0.17, V.y - 0.3, s < 0 ? 35.2 : 30.9, S.x + s * 1.2 + 0.17, -0.02, S.z0 + 0.1, T); slab(M.stone, S.x - 1.2, -0.9, 35.0, S.x + 1.2, -0.3, 40.6, T); for (let i = 0; i < 5; i++) slab(M.stone, S.x - 1.1, V.y + 2.9 + i * 0.85, 35.6 + i * 1.03, S.x + 1.1, V.y + 3.4 + i * 0.85, 36.9 + i * 1.03, T);
  add(tube([[S.x + 0.98, 0.95, S.z0], [S.x + 0.98, V.y + 0.95, S.z1]], 0.035, 1, 6), M.bronze, 0, 0, 0, 0, 0, 0, T); slab(M.dark, 90.4, V.y - 0.2, 30.9, 93.2, V.y - 0.005, 36.4, T); slab(M.stone, 91.6, V.y - 0.3, 30.9, 93.3, V.y + 3.4, 31.2, T); slab(M.stone, 90.9, V.y + 2.85, 31.0, 93.2, V.y + 3.4, 36.0, T); slab(M.stone, 90.8, -0.9, 44.55, 93.2, -0.02, 44.8, T);
  for (const [x, y, z, s] of [[92.78, -0.9, 41.4, 1], [91.22, -4.3, 37.6, -1]]) { R.hall.lamps.push([x, y, z, 0.11, 1]); add(turn([[0, 0.3], [0.2, 0.18], [0.21, 0.14], [0, 0.16]], 8), M.bronze, x, y, z, 0, 0, 0, T); add(turn([[0, -0.3], [0.1, -0.2], [0.18, -0.16], [0, -0.14]], 8), M.bronze, x, y, z, 0, 0, 0, T); add(tube([[x + s * 0.24, y + 0.1, z], [x + s * 0.12, y + 0.42, z], [x, y + 0.28, z]], 0.025, 8, 5), M.bronze, 0, 0, 0, 0, 0, 0, T); }
  // One case on a low round step.
  add(turn([[0, 0], [1.0, 0], [1.0, 0.12], [0.62, 0.14], [0.56, 0.9], [0.7, 1.0], [0.7, 1.06], [0, 1.06]], 28), M.dark, V.x, V.y, V.z, 0, 0, 0, T); add(turn([[0.62, 0], [0.66, 0.02], [0.66, 0.06], [0.6, 0.07]], 28), M.bronze, V.x, V.y + 1.05, V.z, 0, 0, 0, T); slab(M.paper, V.x - 0.16, V.y + 0.7, V.z + 0.56, V.x + 0.16, V.y + 0.9, V.z + 0.64, T);
}

// ---------- Glass ----------

const HALL_FOG = { value: new THREE.Vector4(0, 0, 0, 0) }; // the west wall: how high the breath stands (0..1), how much water runs down, how hard it was struck, seconds
function hallGlass(high) {
  const H = HALL, shell = (nx, nt, at) => { const P = [], U = [], I = []; for (let j = 0; j <= nx; j++) for (let i = 0; i <= nt; i++) { const q = at(j / nx, i / nt); P.push(q[0], q[1], q[2]); U.push(q[3], q[4]); } for (let j = 0; j < nx; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return { P, U, I }; };
  // The vault, from the ground on one side to the ground on the other, and the glass over the great door.
  const vault = shell(9, 72, (u, t) => { const [y, z] = hallArch(t, 0.02); return [mix(H.x0, H.x1, u), y, H.z + z, u * 72, t * 74]; });
  const end = (x, y0) => shell(20, 40, (u, t) => { const y = y0 + (H.rise - y0) * u, h = H.half * Math.pow(Math.max(0, 1 - Math.pow(y / H.rise, 2.4)), 1 / 2.4); return [x, y, H.z + h * (t * 2 - 1), h * (t * 2 - 1), y]; });
  const make = list => { const g = track(new THREE.BufferGeometry()), P = [], U = [], I = []; for (const q of list) { const n = P.length / 3; P.push(...q.P); U.push(...q.U); I.push(...q.I.map(i => i + n)); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const vert = 'varying vec2 vU; varying vec3 vN, vW; void main() { vU = uv; vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', line = 'float hgLine(float v, float w) { float f = fwidth(v), d = abs(fract(v - 0.5) - 0.5); return smoothstep(w + f, w, d) * min(1.0, w * 2.0 / max(f, 0.0001) + 0.25); }';
  const U = Object.assign({ low: { value: R.skyColor }, top: { value: R.skyTop }, fog: HALL_FOG }, hallUniforms());
  const roof = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true }, uniforms: U, vertexShader: vert, fragmentShader: `varying vec2 vU; varying vec3 vN, vW; uniform vec3 low, top; ${HZ_NOISE} ${HALL_ALIVE} ${line}
    void main() {
      vec3 V = cameraPosition - vW; float far = length(V); V /= far; vec3 N = normalize(vN); vec2 m = vec2(56.0, 32.0); bool gable = vW.x > 127.9 && vW.y > 9.9;
      bool out_ = abs(cameraPosition.z - 32.0) > 15.0 || cameraPosition.x > 128.0 || cameraPosition.x < 56.0; float f = pow(1.0 - abs(dot(V, N)), 3.0);
      // Thin iron bars: panes one metre wide, one and a half high.
      float bars = gable ? max(hgLine(vU.x / 1.5, 0.025), hgLine(vU.y / 1.5, 0.025)) : max(hgLine(vU.x, 0.028), hgLine(vU.y / 1.48, 0.024));
      // Snow lies on the crown and has slid away over some of the bays.
      float bay = floor((vW.x - 56.0) / 8.0), flat_ = gable ? 0.0 : smoothstep(16.0, 27.5, vW.y + 3.0 * h1(vec2(bay, step(32.0, vW.z)))), drift = n2(vW.xz * vec2(0.35, 0.5)) * 0.6 + n2(vW.xz * 1.7) * 0.4, snow = smoothstep(0.30, 0.44, flat_ * 0.8 + drift * 0.45 - 0.28);
      // Frost grows from the ground up, in ferns.
      float fern = n2(vec2(vW.x + vW.z, vW.y) * 2.3) * 0.5 + n2(vec2(vW.x - vW.z, vW.y * 1.3) * 7.0) * 0.32 + n2(vec2(vW.x + vW.z, vW.y) * 23.0) * 0.18, frost = smoothstep(0.42, 0.75, fern + 0.55 * smoothstep(6.5, 0.8, vW.y) - 0.18);
      vec3 l = vec3(clamp(vW.x, 65.0, 119.0), 3.0, vW.z < 32.0 ? 22.0 : 42.0); float warm = mix(hallLevel(l), hallLevel(vec3(l.x, 6.0, 32.0)), smoothstep(7.0, 9.0, vW.y));
      vec3 col; float a;
      if (out_) { // from the snow: gold behind frosted glass, brightest low down
        vec3 gold = vec3(1.0, 0.45, 0.12) * warm * (0.34 + 1.5 * exp(-max(vW.y - 1.0, 0.0) / 6.5) + 0.22 * smoothstep(7.5, 10.0, vW.y)) * (0.72 + 0.5 * n2(vW.xy * 0.5 + vW.z * 0.3));
        col = gold * (0.8 + 0.5 * frost) + low * (0.05 + 0.5 * f); a = 0.30 + 0.35 * frost + 0.25 * f; vec3 white = mix(top * 2.0, low, 0.55) * 0.62; white += vec3(1.0, 0.47, 0.13) * warm * 0.02; col = mix(col, white, snow); a = mix(a, 0.97, snow);
      } else { // from the hall: night above, and snow with a little blue in it
        float rime = n2(vec2(vW.x, vU.y) * 0.9) * 0.6 + n2(vec2(vW.x, vU.y) * 4.1) * 0.4, pane = h1(floor(vec2(vU.x, vU.y / 1.48))); col = mix(top * 1.6, low, 0.45 + 0.3 * rime) * (0.42 + 0.5 * rime + 0.22 * pane); col += vec3(1.0, 0.47, 0.13) * warm * (0.030 * exp(-max(vW.y - 6.0, 0.0) / 6.0) + 0.006) * (0.5 + rime); a = mix(0.10 + 0.5 * frost, 0.30 + 0.34 * rime + 0.10 * pane, smoothstep(7.0, 11.0, vW.y)) + 0.15 * f; vec3 under = mix(top * 1.4, low, 0.30) * 0.42; col = mix(col, under, snow); a = mix(a, 0.93, snow);
      }
      col = mix(col, out_ ? vec3(0.010, 0.013, 0.020) + vec3(0.05, 0.024, 0.007) * warm : vec3(0.006, 0.008, 0.013), bars * (1.0 - 0.7 * snow)); a = max(a, bars * 0.95);
      gl_FragColor = vec4(mix(col, low, out_ ? 1.0 - exp(-far * 0.0055) : 0.0), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const g1 = new THREE.Mesh(make([vault, end(H.x1 + 0.02, 9.9)]), roof); g1.renderOrder = 6; g1.frustumCulled = false; high.add(g1); R.hall.roof = g1;
  // The west wall: clear, so that the wave stands behind it; frost only along the iron. The breath of the keeper is painted here.
  const clear = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true }, uniforms: U, vertexShader: vert, fragmentShader: `varying vec2 vU; varying vec3 vN, vW; uniform vec3 low, top; uniform vec4 fog; ${HZ_NOISE} ${HALL_ALIVE}
    void main() {
      vec2 p = vec2(vW.z - 32.0, vW.y); vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(V.x), 3.0);
      float fern = n2(p * 2.1) * 0.5 + n2(p * 6.3 + 3.0) * 0.32 + n2(p * 21.0) * 0.18, e = min(min(abs(abs(p.x) - 6.0), abs(p.y - 0.4)), 15.0 * pow(max(0.0, 1.0 - pow(p.y / 30.0, 2.4)), 0.4167) - abs(p.x)), frost = smoothstep(0.50, 0.95, fern + 0.62 * exp(-max(e, 0.0) * 1.1) - 0.05);
      float edge = fog.x * 34.0 + 3.0 * (n2(p * 0.35 + fog.w * 0.05) - 0.5) + 1.2 * (n2(p * 1.3) - 0.5), mist = smoothstep(edge, edge - 5.0, p.y) * step(0.001, fog.x);
      float run = n2(vec2(p.x * 5.0 + n2(p * 0.7) * 1.5, p.y * 0.5 + fog.w * 1.7)), sheet = fog.y * smoothstep(0.45, 0.8, run + 0.25 * n2(vec2(p.x * 17.0, p.y * 1.5 + fog.w * 3.0)));
      vec3 col = low * (0.35 + 0.5 * frost) + vec3(1.0, 0.47, 0.13) * uHallP[0].w * 0.03 * frost; float a = 0.02 + 0.42 * frost + 0.22 * f;
      col = mix(col, low * 1.15 + vec3(0.03, 0.05, 0.06), sheet); a = mix(a, 0.55, sheet); col = mix(col, vec3(0.30, 0.38, 0.45) * (0.75 + 0.25 * fern), mist); a = mix(a, 0.96 - 0.10 * fern, mist);
      col += vec3(0.55, 0.70, 0.80) * fog.z; a = max(a, clamp(fog.z, 0.0, 1.0));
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
    s.fragmentShader = `varying vec4 vMir; varying vec3 vFl; uniform sampler2D tMir; uniform float uMirK[1]; ${HZ_NOISE}
      const vec4 GRV[${seg.length}] = vec4[${seg.length}](${seg.join(', ')});
      float segD(vec2 p, vec4 s) { vec2 d = s.zw - s.xy, q = p - s.xy; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
      float boxD(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
      float worn, wornEdge, stoneTone;\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vFl.xz; float side = abs(p.y - 32.0); bool nave = side < 5.2 && p.x > 64.0 && p.x < 120.0;
      vec2 cell = nave ? vec2(2.0) : vec2(1.5), c = p / cell, id = floor(c), fr = abs(fract(c) - 0.5) * cell; float fw = max(fwidth(p.x), fwidth(p.y)), joint = 1.0 - smoothstep(0.006, 0.006 + fw * 1.2, min(cell.x * 0.5 - fr.x, cell.y * 0.5 - fr.y)); joint *= min(1.0, 0.02 / max(fw, 0.001));
      stoneTone = h1(id); float cloud = n2(p * 0.7 + stoneTone * 9.0) * 0.6 + n2(p * 2.9) * 0.4, vein = pow(1.0 - abs(n2(p * 1.1 + vec2(n2(p * 2.3) * 1.6, stoneTone * 7.0)) * 2.0 - 1.0), 14.0) * step(0.35, h1(id + 3.0));
      vec3 stone = vec3(0.025, 0.031, 0.042) * (0.75 + 0.5 * stoneTone) * (0.7 + 0.6 * cloud) + vec3(0.05, 0.058, 0.07) * vein * 0.55; stone *= 1.0 - 0.75 * joint;
      float brass = (1.0 - smoothstep(0.03, 0.03 + fw, abs(side - 5.3))) * step(64.0, p.x) * step(p.x, 120.0); brass = max(brass, 1.0 - smoothstep(0.05, 0.05 + fw, abs(length(p - vec2(88.0, 32.0)) - 2.22)));
      float gd = 99.0; for (int i = 0; i < ${seg.length}; i++) gd = min(gd, segD(p, GRV[i])); gd = min(gd, abs(length(p - vec2(94.6, 42.6)) - 0.8)); gd += (n2(p * 3.1) - 0.5) * 0.05;
      worn = smoothstep(0.24, 0.14, gd); wornEdge = smoothstep(0.05, 0.0, abs(gd - 0.2)) * (1.0 - smoothstep(0.02, 0.09, fw)); stone = mix(stone, vec3(0.098, 0.102, 0.108) * (0.85 + 0.3 * cloud), worn) * (1.0 - 0.45 * wornEdge);
      stone = mix(stone, vec3(0.22, 0.145, 0.06), brass);
      // Where things stand on it, it is darker.
      vec2 q = vec2(abs(mod(p.x - 60.0, 8.0) - 4.0), min(abs(p.y - 26.0), abs(p.y - 38.0))); float ao = 1.0; if (p.x > 60.0 && p.x < 124.0) { ao *= smoothstep(0.55, 1.7, length(q)) * 0.7 + 0.3; ao *= mix(1.0, smoothstep(0.0, 0.8, boxD(vec2(mod(p.x - 64.0, 8.0), q.y), vec2(4.0, 0.0), vec2(1.8, 0.45))) * 0.6 + 0.4, step(p.x, 120.0)); }
      ao *= smoothstep(-0.1, 1.0, min(p.y - 18.6, 47.0 - p.y)) * 0.6 + 0.4; for (int i = 0; i < 6; i++) { float x = i < 4 ? 70.0 + 5.2 * float(i) : 107.4 + 5.2 * float(i - 4); ao *= smoothstep(0.0, 0.7, boxD(p, vec2(x, 42.7), vec2(0.31, 1.8))) * 0.6 + 0.4; } ao *= smoothstep(0.7, 1.9, length(p - vec2(112.0, 32.0))) * 0.55 + 0.45;
      diffuseColor.rgb = stone * ao;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.19 + 0.14 * cloud + 0.30 * worn + 0.15 * joint, 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = brass * 0.8;')
      .replace('#include <emissivemap_fragment>', `if (uMirK[0] > 0.0) { // what stands on the stone stands in it too, softly
        vec2 u = vMir.xy / vMir.w; u += (vec2(h1(id + 1.0), h1(id + 2.0)) - 0.5) * 0.0045 + (vec2(n2(p * 5.0), n2(p * 5.0 + 9.0)) - 0.5) * 0.003; float gl = 1.0 - clamp(normalize(cameraPosition - vFl).y, 0.0, 1.0), fres = 0.05 + 0.62 * pow(gl, 5.0);
        vec3 r = texture2D(tMir, u, 0.6).rgb * 0.34 + texture2D(tMir, u - vec2(0.0, 0.007), 1.6).rgb * 0.26 + texture2D(tMir, u - vec2(0.0, 0.019), 2.4).rgb * 0.22 + texture2D(tMir, u - vec2(0.0, 0.042), 3.2).rgb * 0.18;
        totalEmissiveRadiance += min(r, vec3(6.0)) * fres * uMirK[0] * (1.0 - 0.72 * worn) * (1.0 - 0.6 * joint) * (0.86 + 0.28 * stoneTone); }`);
  };
  m.customProgramCacheKey = () => 'hallfloor'; const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 0.9; o.onBeforeRender = hallMirror; flat.add(o); R.hall.floor = o;
  // The Oculus: thick old glass with a bronze star in it, cold light from below.
  const oc = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, extensions: { derivatives: true }, uniforms: Object.assign({ low: { value: R.skyColor }, key: { value: HALL_U.g }, tMir: MIRROR.tex, uMirK: { value: MIRROR.k }, uMirM: { value: MIRROR.m } }, hallUniforms()), vertexShader: 'uniform mat4 uMirM; varying vec3 vW; varying vec4 vMir; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; vMir = uMirM * vec4(vW, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `varying vec3 vW; varying vec4 vMir; uniform vec3 low; uniform vec4 key[2]; uniform sampler2D tMir; uniform float uMirK[1]; ${HZ_NOISE} void main() { vec2 p = vW.xz - vec2(88.0, 32.0); float r = length(p), a = atan(p.y, p.x), w = fwidth(r) + 0.004, star = 1.0 - smoothstep(0.02, 0.02 + w, abs(fract(a / 6.28318 * 8.0 + 0.5) - 0.5) * 6.28318 / 8.0 * r); star = max(star, 1.0 - smoothstep(0.025, 0.025 + w, abs(r - 1.05))); star *= step(0.32, r);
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
  const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(M.rt); r.clear(); r.render(scene, c); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; M.k[0] = 1;
}
function hallMirrorSees() { // who stands in the floor: the building, the lamps, the wave, the sky, the people near by
  const on = o => o && o.traverse(q => { if (q.layers.mask & 1) q.layers.enable(MIRROR.layer); }); for (const l of [R.hemi, R.sun, R.lantern, R.rim]) if (l) l.layers.enable(MIRROR.layer); R.scene.traverseVisible(o => { if (o.isLight) o.layers.enable(MIRROR.layer); });
  on(R.sky); on(R.city.high); on(R.lakeWave); on(R.hero); for (const v of R.npcViews) on(v.model);
}

// ---------- Lamps ----------

function hallLamps(high) {
  const L = R.hall.lamps, vert = `attribute vec4 lp; attribute float kind; varying vec3 vN, vV; varying float vK, vL; ${HALL_ALIVE} void main() { vec3 p = lp.xyz + position * lp.w * vec3(1.0, kind > 0.5 ? 1.35 : 1.0, 1.0); vN = position; vV = cameraPosition - p; vK = kind; vL = kind > 2.5 && uHallR.x < 199.0 ? 1.0 : hallLevel(lp.xyz); if (kind < 0.5) vL *= 0.6; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
  const mt = new THREE.ShaderMaterial({ uniforms: hallUniforms(), vertexShader: vert, fragmentShader: `varying vec3 vN, vV; varying float vK, vL; void main() { float f = max(dot(normalize(vN), normalize(vV)), 0.0); vec3 hot = mix(vec3(1.0, 0.33, 0.05) * 0.9, vec3(1.0, 0.60, 0.22) * 2.0, pow(f, 1.6)); if (vK > 2.5) hot = mix(vec3(1.0, 0.44, 0.10), vec3(1.0, 0.86, 0.62) * 3.2, f * f);
    gl_FragColor = vec4(hot * vL + vec3(0.012, 0.016, 0.022) * (1.4 - f), 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }` }); mt.userData.glow = true;
  const make = (list, g) => { const q = track(new THREE.InstancedBufferGeometry()); q.index = g.index; q.setAttribute('position', g.attributes.position); q.instanceCount = list.length; q.setAttribute('lp', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(0, 4))), 4)); q.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(list.map(l => l[4])), 1)); const o = new THREE.Mesh(q, mt); o.frustumCulled = false; high.add(o); return o; };
  make(L.filter(l => l[3] >= 0.1), new THREE.SphereGeometry(1, 14, 10)); make(L.filter(l => l[3] < 0.1), new THREE.OctahedronGeometry(1, 1));
  // The air round every lamp.
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => l.slice(0, 3)), 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(L.map(l => l[4]), 1)); g.setAttribute('size', new THREE.Float32BufferAttribute(L.map(l => l[3]), 1));
  const halo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ tall: { value: 540 } }, hallUniforms()), vertexShader: `attribute float kind, size; uniform float tall; varying float vL; ${HALL_ALIVE} void main() { vec4 mv = viewMatrix * vec4(position, 1.0); float s = kind > 2.5 ? 2.6 : kind > 1.5 ? 0.42 : kind > 0.5 ? size * 11.0 : 0.34; vL = (kind > 1.5 && kind < 2.5 ? 0.5 : kind < 0.5 ? 0.35 : 1.0) * (kind > 2.5 && uHallR.x < 199.0 ? 1.0 : hallLevel(position)); gl_PointSize = min(s * projectionMatrix[1][1] * tall / max(-mv.z, 0.3), 460.0); mv.xyz *= 1.0 - 0.25 / max(1.0, length(mv.xyz)); gl_Position = projectionMatrix * mv; if (vL < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'varying float vL; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); a = a * a * (0.25 + 0.75 * a); gl_FragColor = vec4(vec3(1.0, 0.45, 0.12) * a * 0.42 * vL, 1.0); }' })); halo.frustumCulled = false; halo.renderOrder = 8; high.add(halo); R.hall.halo = halo;
}

// ---------- Every frame ----------

function viewHall(dt) {
  if (!R.hall) return; const p = G.player, c = R.camera.position, x = p.x / PX, z = p.y / PX, near = hBox(c.x, c.z, 56, 17, 128, 47); hallLightStep(dt);
  LAND.still = (LAND.still || 0) + ((near < 0 ? 1 : 0) - (LAND.still || 0)) * Math.min(1, (R.realDt || 0.016) * 3); FOGU.a[0] *= 1 - 0.62 * LAND.still; if (R.hall.halo) R.hall.halo.material.uniforms.tall.value = POST.h || 540;
  if ((R.hall.seeT = (R.hall.seeT || 0) - 1) <= 0) { R.hall.seeT = 40; hallMirrorSees(); }
  // The key under its glass, while it is there: a small cold light in the vault.
  const lit = Math.hypot(x - 88, z - 32) < 40; HALL_U.g.set([88, HALL.vault.y + 1.9, 32, lit ? 5 : 0], 0); HALL_U.h.set([0.75, 0.86, 1.0, 0], 0);
}
