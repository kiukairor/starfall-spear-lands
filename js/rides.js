// What you sit in: the sail buggy of Kesh and the wind-up kart of Rattle, built here from simple shapes. (The kart from the shed is
// makeCar in js/cars.js, the skiff js/skiff.js.) Forward is +z, metres. rideModel in js/kart.js is the one place that chooses.
// userData: wheels and front (pivots that roll and steer), steer (the wheel in the driver's hands), seat, move(k, dt).

function spokedWheel(r, wide, wood, iron) { // a wooden wheel with an iron tyre
  const p = new THREE.Group(); mesh(geo(`tyre${r},${wide}`, () => new THREE.TorusGeometry(r - wide * 0.4, wide * 0.5, 8, 26).rotateY(Math.PI / 2)), iron, 0, 0, 0, p);
  mesh(cyl(r * 0.17, r * 0.17, wide * 2.1, 10), iron, 0, 0, 0, p).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) mesh(box(wide * 0.5, r * 1.8, wide * 0.55), wood, 0, 0, 0, p).rotation.x = i * Math.PI / 4;
  return packParts(p);
}
const SAIL_TEX = {};
function sailTexture(own = true) { // sewn from strips, sun-bleached, with two bands of rust red
  if (SAIL_TEX[own]) return SAIL_TEX[own]; const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'), rnd = seededRandom(7);
  x.fillStyle = own ? '#efdfba' : '#4a3a34'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(${150 + rnd() * 60 | 0},${110 + rnd() * 50 | 0},60,${0.05 + rnd() * 0.09})`; x.fillRect(0, i * 64, 256, 64); }
  x.fillStyle = own ? '#b8482a' : '#ff8a1a'; x.fillRect(0, 300, 256, 54); x.fillRect(0, 384, 256, 22); x.strokeStyle = 'rgba(80,50,20,0.55)'; x.lineWidth = 2; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(256, i * 64 + 4); x.stroke(); x.setLineDash([5, 6]); x.beginPath(); x.moveTo(0, i * 64 + 6); x.lineTo(256, i * 64 + 10); x.stroke(); x.setLineDash([]); }
  x.fillStyle = own ? '#d8c090' : '#a85a2a'; x.fillRect(150, 150, 54, 46); if (!own) { x.fillRect(40, 210, 70, 60); x.fillRect(20, 440, 90, 50); } x.strokeRect(150, 150, 54, 46); // one patch
  const t = SAIL_TEX[own] = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
// A triangle of cloth between a mast and a boom, a small net of points: belly, flutter and the crack when the wind takes it.
function sailCloth(w, h, own = true) {
  const X = 8, Y = 10, g = new THREE.BufferGeometry(), n = (X + 1) * (Y + 1), P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { U.set([i / X * (1 - j / Y * 0.94), j / Y], (j * (X + 1) + i) * 2); if (i && j) { const a = j * (X + 1) + i; I.push(a - X - 2, a - X - 1, a, a - X - 2, a, a - 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: sailTexture(own), emissive: '#ffffff', emissiveMap: sailTexture(own), emissiveIntensity: 0.16, side: THREE.DoubleSide, roughness: 0.92 })); m.castShadow = true; m.frustumCulled = false;
  m.userData.blow = (t, full, flap) => { for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const v = j / Y, u = i / X, half = 1 - v * 0.94, e = Math.sin(Math.PI * Math.min(1, u * 1.08)) * Math.sin(Math.PI * (0.12 + v * 0.8)), fl = Math.sin(t * 17 + u * 6 - v * 4) * 0.035 * flap * u + Math.sin(t * 29 + u * 9 + v * 7) * 0.016 * flap * u; P.set([(full * 0.42 * e + fl) * (0.6 + 0.4 * half), v * h, -u * w * half], (j * (X + 1) + i) * 3); } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  m.userData.blow(0, 1, 1); return m;
}
function makeSailBuggy(own = true) {
  if (KESH.n.SailBuggy_hull) return keshBuggy(own); // the modelled one (js/buggy.js); this one is for the time before it is unpacked
  const g = new THREE.Group(), hull = new THREE.Group(), wood = scanMaterial('#a87848', 'planks', 1.1, { roughness: 0.85 }), dark = scanMaterial('#6a4426', 'planks', 0.8, { roughness: 0.9 }), bronze = metalMat('#c08a48', 0.38), iron = metalMat('#4c443c', 0.6), rope = mat('#c8ab78', { rough: 1 }), red = mat('#a83c24', { rough: 0.85 });
  // A low hull like half a boat, pointed in front, wide behind.
  const shell = geo('buggy-hull', () => { const q = new THREE.BoxGeometry(1.0, 0.3, 2.3, 6, 2, 12), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i), y = a.getY(i), f = clamp((z + 0.1) / 1.25, 0, 1), w = 1 - f * f * 0.78, up = f * f * 0.2 + Math.max(0, -z - 0.7) * 0.16; a.setX(i, a.getX(i) * w * (y < 0 ? 0.74 : 1)); a.setY(i, y + up); } q.computeVertexNormals(); return q; });
  mesh(shell, wood, 0, 0.44, 0.1, hull); for (const s of [-1, 1]) { const r = mesh(geo('buggy-rail' + s, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.52, 0.66, -1.1], [0.53, 0.6, -0.4], [0.47, 0.62, 0.3], [0.28, 0.72, 0.9], [0.04, 0.82, 1.32]].map(q => new THREE.Vector3(q[0] * s, q[1], q[2]))), 18, 0.03, 7)), bronze, 0, 0, 0, hull); void r; }
  mesh(sphere(0.07, 12, 8), bronze, 0, 0.83, 1.35, hull); mesh(box(0.56, 0.44, 0.09), dark, 0, 0.76, -0.42, hull).rotation.x = -0.16; mesh(box(0.52, 0.09, 0.46), red, 0, 0.55, -0.12, hull);
  mesh(cyl(0.035, 0.035, 1.9, 8), iron, 0, 0.42, -0.72, hull).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { mesh(cyl(0.03, 0.03, 0.62, 7), bronze, s * 0.55, 0.5, -0.72, hull).rotation.z = s * 1.25; } // the long axle behind: it slides, it does not tip
  mesh(cyl(0.05, 0.065, 0.5, 9), bronze, 0, 0.6, 0.72, hull); // the foot of the mast
  for (const [x, z, a] of [[-0.3, 0.72, 0.6], [0.3, 0.72, -0.6]]) mesh(cyl(0.012, 0.012, 2.2, 5), rope, x * 0.6, 1.7, z - 0.0, hull).rotation.z = a * 0.38;
  for (let i = 0; i < 3; i++) mesh(geo('pot', () => new THREE.LatheGeometry([[0, 0], [0.09, 0.01], [0.14, 0.09], [0.13, 0.18], [0.07, 0.24], [0.085, 0.28]].map(q => new THREE.Vector2(...q)), 12)), mat('#b4683c', { rough: 0.9 }), 0.36 - i * 0.36, 0.6, -0.92, hull).userData.pot = i;
  const pots = hull.children.filter(o => o.userData.pot !== undefined); pots.forEach(o => { hull.remove(o); g.add(o); });
  // The basket on the right, for a frog with an umbrella.
  const basket = new THREE.Group(); mesh(geo('basket', () => new THREE.CylinderGeometry(0.27, 0.2, 0.3, 14, 1, true)), scanMaterial('#b8925a', 'weave', 0.5, { side: THREE.DoubleSide, roughness: 0.95 }), 0, 0.15, 0, basket); mesh(geo('basket-rim', () => new THREE.TorusGeometry(0.27, 0.028, 7, 20).rotateX(Math.PI / 2)), rope, 0, 0.3, 0, basket); mesh(cyl(0.2, 0.2, 0.03, 12), rope, 0, 0.02, 0, basket); basket.position.set(-0.78, 0.5, -0.18); basket.userData.keep = true;
  g.add(packParts(hull)); g.add(basket);
  const col = kartWheel('#c08a48'); g.add(col);
  // Three wheels: a small one in front, two tall ones behind.
  const wheels = [], front = []; for (const [x, z, r] of [[0, 1.12, 0.3], [-0.98, -0.72, 0.42], [0.98, -0.72, 0.42]]) { const w = pivot(x, r, z, g); w.add(spokedWheel(r, 0.1, wood, iron)); wheels.push(w); if (!x) front.push(w); }
  for (const s of [-1, 1]) mesh(box(0.035, 0.5, 0.05), bronze, s * 0.1, 0.5, 1.12, g).rotation.x = -0.2;
  // Mast, boom and sail turn together; the wind is always from behind.
  const rig = pivot(0, 0.8, 0.72, g); mesh(cyl(0.028, 0.045, 3.5, 9), wood, 0, 1.75, 0, rig); mesh(cyl(0.02, 0.03, 1.95, 8), wood, 0, 1.0, -0.95, rig).rotation.x = Math.PI / 2 - 0.05; mesh(sphere(0.05, 10, 8), bronze, 0, 3.52, 0, rig); const cloth = sailCloth(1.8, 2.35, own); cloth.position.set(0, 1.05, -0.03); rig.add(cloth);
  rig.rotation.y = 0.85;
  let t = 0, full = 0.8, tk = 1; /* userData.tack = -1: the sail goes over to the left */ g.userData = { wheels, front, steer: col.userData.turn, seat: { y: 0.06, z: -0.02 }, hull: true, basket, rig, cloth, move(k, dt) { t += dt * (0.7 + 0.5 * Math.min(2, Math.abs(k.speed) / 400)); const side = k.st * 0.4 + (k.slide || 0) * 0.25; full += ((k.boostT > 0 ? 1.5 : 0.75 + 0.25 * clamp(k.speed / 360, -1, 1)) - full) * Math.min(1, dt * (k.boostT > 0 ? 16 : 3)); tk += clamp((g.userData.tack || 1) - tk, -dt * 2.2, dt * 2.2); cloth.scale.x = Math.abs(tk) < 0.12 ? (tk < 0 ? -0.12 : 0.12) : tk; rig.rotation.y += (0.85 * tk - side - rig.rotation.y) * Math.min(1, dt * 4); cloth.userData.blow(t, full, k.boostT > 0 ? 1.8 : 1); pots.forEach((o, i) => { o.visible = i < (k.stones ? k.stones.length : 3); }); } };
  return meltToy(g);
}

// Painted tin: bright, a little shiny, and not a mirror of a dark room.
const TINS = {}, toyTin = (c, rough = 0.32) => TINS[c + rough] || (TINS[c + rough] = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.12, emissive: c, emissiveIntensity: 0.07 }));
// Many small plain pieces become one: everything that never moves against its neighbours is merged into a single mesh with its colours
// painted on the corners. What moves by itself (whatever the model names in userData) stays a thing of its own. A toy of forty pieces
// is then drawn in about ten, and so is its shadow. Call it before anything else hangs on the model.
const MELT = {}, meltMat = r => MELT[r] || (MELT[r] = (() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: 0.1 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor * 0.06;'); }; m.customProgramCacheKey = () => 'melt'; return m; })());
const tiny = q => { const g = q.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * q.matrixWorld.getMaxScaleOnAxis() < 0.36; }; // nobody sees the grain of a wheel this small
function meltToy(g) {
  const own = new Set([g]), find = (v, d) => { if (!v || d > 2) return; if (v.isObject3D) own.add(v); else if (Array.isArray(v)) v.forEach(q => find(q, d + 1)); }; g.traverse(o => { for (const k in o.userData) find(o.userData[k], 0); }); g.updateMatrixWorld(true);
  for (const n of own) {
    if (n.isMesh) continue; let far = 0; const at = n.getWorldPosition(new THREE.Vector3()), see = o => { for (const q of o.children) { if (own.has(q)) continue; if (q.isMesh) { if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); const b = q.geometry.boundingSphere; far = Math.max(far, b.center.clone().applyMatrix4(q.matrixWorld).distanceTo(at) + b.radius * q.matrixWorld.getMaxScaleOnAxis()); } see(q); } }; see(n); const small = n !== g && far < 0.52; // a wheel, a key, a head: one piece, one finish
    const by = new Map(), inv = n.matrixWorld.clone().invert(), gone = [], walk = o => { for (const q of o.children) { if (own.has(q)) continue; if (q.isMesh && q.visible && !q.isSkinnedMesh && !q.isInstancedMesh) {
      const m = q.material; if (!Array.isArray(m) && !q.children.length) { const plain = m.isMeshStandardMaterial && !m.transparent && small && m.side === THREE.FrontSide || m.isMeshStandardMaterial && !m.map && !m.emissiveMap && !m.normalMap && !m.transparent && !m.vertexColors && m.side === THREE.FrontSide && (!Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || tiny(q)) && (m.emissiveIntensity * Math.max(m.emissive.r, m.emissive.g, m.emissive.b) < 0.1), k = plain ? meltMat(small ? 0.5 : m.roughness < 0.62 ? 0.38 : 0.86) : m; if (!by.has(k)) by.set(k, []); by.get(k).push([q, plain]); } } walk(q); } }; walk(n);
    for (const [m, list] of by) {
      if (list.length < 2 && !list[0][1]) continue; const G = list.map(([q, plain]) => { const e = (q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, q.matrixWorld)), c = e.attributes.position.count; for (const k of Object.keys(e.attributes)) if (!['position', 'normal'].includes(k) && !(k === 'uv' && !plain) && !(k === 'color' && m.vertexColors && !plain)) e.deleteAttribute(k); e.userData = {}; e.clearGroups(); if (plain) { const a = new Float32Array(c * 3), f = q.material.color; for (let i = 0; i < c; i++) { a[i * 3] = f.r; a[i * 3 + 1] = f.g; a[i * 3 + 2] = f.b; } e.setAttribute('color', new THREE.BufferAttribute(a, 3)); } else if (!e.attributes.uv) e.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c * 2), 2)); return e; });
      const one = THREE.BufferGeometryUtils.mergeBufferGeometries(G); if (!one) continue; const o = new THREE.Mesh(one, m); o.castShadow = o.receiveShadow = true; for (const [q] of list) gone.push(q); n.add(o);
    }
    for (const q of gone) { let p = q.parent; p.remove(q); while (p && p !== n && !own.has(p) && !p.children.length) { const u = p.parent; u.remove(p); p = u; } }
  }
  return fuseToy(g);
}
// And then all of it in one: every corner remembers which moving part it belongs to and follows that part, the way skin follows a bone.
// Wheels, key, head and arms still turn by themselves, but the graphics card is asked once per toy instead of fifteen times.
const fuseMat = () => MELT.one || (MELT.one = (() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0.1 }); m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 fuse; varying vec4 vFuse;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFuse = fuse;'); s.fragmentShader = 'varying vec4 vFuse;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFuse.w;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor * 0.06 + vFuse.rgb;'); }; m.customProgramCacheKey = () => 'fuse'; return m; })());
function fuseToy(g) {
  g.updateMatrixWorld(true); const melted = new Set([MELT[0.38], MELT[0.5], MELT[0.86]]), parts = []; g.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material)) return; const m = o.material, lamp = m.isMeshBasicMaterial && !m.map && !m.transparent && m.side === THREE.FrontSide && !m.vertexColors; if (melted.has(m) || lamp) parts.push([o, lamp]); }); if (parts.length < 3) return g;
  const bones = [], G = parts.map(([o, lamp]) => { const n = o.parent; let b = bones.indexOf(n); if (b < 0) b = bones.push(n) - 1; const e = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), c = e.attributes.position.count, m = o.material, f = m.color, col = new Float32Array(c * 3), fu = new Float32Array(c * 4), si = new Uint16Array(c * 4), sw = new Float32Array(c * 4); for (let i = 0; i < c; i++) { si[i * 4] = b; sw[i * 4] = 1; if (lamp) { fu[i * 4] = f.r; fu[i * 4 + 1] = f.g; fu[i * 4 + 2] = f.b; } fu[i * 4 + 3] = lamp ? 1 : m.roughness; }
    if (!lamp) col.set(e.attributes.color.array); for (const k of Object.keys(e.attributes)) if (!['position', 'normal'].includes(k)) e.deleteAttribute(k); e.setAttribute('color', new THREE.BufferAttribute(col, 3)); e.setAttribute('fuse', new THREE.BufferAttribute(fu, 4)); e.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); e.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); e.userData = {}; e.clearGroups(); return e; });
  const one = THREE.BufferGeometryUtils.mergeBufferGeometries(G); if (!one) return g; one.computeBoundingSphere(); one.boundingSphere.radius *= 1.2; const o = new THREE.SkinnedMesh(one, fuseMat()); o.castShadow = o.receiveShadow = true; g.add(o); const sk = new THREE.Skeleton(bones), end = sk.dispose; sk.dispose = function () { end.call(this); one.dispose(); }; o.bind(sk); for (const [q] of parts) q.removeFromParent(); return g;
}
// A butterfly key, as every toy has one in its back. Turns about z; from behind it is the largest thing on a kart.
function toyKey(size = 1, color = '#d8b048') {
  const p = new THREE.Group(), m = toyTin(color, 0.3); for (const s of [-1, 1]) mesh(geo('toy-key', () => new THREE.TorusGeometry(0.17, 0.05, 9, 22)), m, s * 0.2, 0, 0, p).scale.set(1.12, 0.92, 1); mesh(cyl(0.055, 0.055, 0.16, 12), m, 0, 0, 0.04, p).rotation.x = Math.PI / 2;
  const q = new THREE.Group(), s = packParts(p); s.position.z = -0.24; q.add(s); mesh(cyl(0.038, 0.038, 0.34, 10), toyTin('#8a8478', 0.35), 0, 0, -0.08, q).rotation.x = Math.PI / 2; q.scale.setScalar(size); return q;
}
// A tin kart from a toy box: round, bright, a little scratched, wooden wheels, and a key behind the seat.
const STICKERS = {};
function faceSticker(id) {
  if (STICKERS[id]) return STICKERS[id]; const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), im = new Image(); c.width = c.height = 128; t.encoding = THREE.sRGBEncoding; const p = c.getContext('2d'); p.fillStyle = '#fdf6e4'; p.fillRect(0, 0, 128, 128); im.onload = () => { p.drawImage(im, 14, 14, 100, 100); t.needsUpdate = true; }; im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 48 48">${TOY_FACES[id]}</svg>`);
  return STICKERS[id] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 });
}
function makeToyKart(color, opts = {}) {
  const g = new THREE.Group(), b = new THREE.Group(), tin = toyTin(color, 0.32), cream = mat('#f4e6c8', { rough: 0.5 }), dark = toyTin('#3a332e', 0.6), wood = scanMaterial('#d8a868', 'planks', 0.5, { roughness: 0.75 }), gold = toyTin('#d8b048', 0.3);
  const body = geo('toy-body', () => { const q = new THREE.SphereGeometry(1, 26, 16), a = q.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const sq = v => Math.sign(v) * Math.pow(Math.abs(v), 0.72); x = sq(x) * 0.52; z = sq(z) * 1.18; y = y < 0 ? sq(y) * 0.14 : sq(y) * 0.27 * (z > 0.35 ? 1 : 0.9); if (y > 0.02 && z < 0.42 && z > -0.62 && Math.abs(x) < 0.4) y = 0.02; a.setXYZ(i, x, y, z); } q.computeVertexNormals(); return q; });
  mesh(body, tin, 0, 0.42, 0.02, b); mesh(geo('toy-band', () => new THREE.TorusGeometry(1, 0.035, 7, 40).rotateX(Math.PI / 2).scale(0.55, 1.1, 1.21)), cream, 0, 0.4, 0.02, b);
  mesh(box(0.56, 0.42, 0.1), tin, 0, 0.72, -0.46, b).rotation.x = -0.14; mesh(box(0.46, 0.08, 0.44), mat('#8a3a2c', { rough: 0.95 }), 0, 0.48, -0.16, b);
  for (const s of [-1, 1]) { mesh(sphere(0.1, 14, 10), cream, s * 0.3, 0.56, 0.98, b); mesh(cyl(0.075, 0.075, 0.02, 14), neon('#ffe6a8'), s * 0.3, 0.57, 1.075, b).rotation.x = Math.PI / 2; for (const z of [-0.6, 0, 0.6]) mesh(sphere(0.022, 8, 6), gold, s * 0.53, 0.5, z, b); }
  mesh(cyl(0.028, 0.028, 1.25, 8), dark, 0, 0.27, 0.72, b).rotation.z = Math.PI / 2; mesh(cyl(0.028, 0.028, 1.3, 8), dark, 0, 0.29, -0.68, b).rotation.z = Math.PI / 2; g.add(packParts(b));
  const wheels = []; for (const [x, z, r] of [[-0.62, 0.72, 0.25], [0.62, 0.72, 0.25], [-0.65, -0.68, 0.29], [0.65, -0.68, 0.29]]) { const w = pivot(x, r, z, g), q = new THREE.Group(); mesh(cyl(r, r, 0.19, 22), wood, 0, 0, 0, q).rotation.z = Math.PI / 2; mesh(cyl(r * 0.62, r * 0.62, 0.21, 18), tin, 0, 0, 0, q).rotation.z = Math.PI / 2; mesh(cyl(r * 0.2, r * 0.2, 0.25, 10), gold, 0, 0, 0, q).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; for (const s of [-1, 1]) mesh(sphere(r * 0.13, 8, 6), cream, s * 0.1, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, q); } w.add(packParts(q)); wheels.push(w); }
  const col = kartWheel('#d8b048'); g.add(col); const key = toyKey(opts.key || 1, opts.gold ? '#ffcf4a' : '#d8b048'); key.position.set(0, 0.82, -0.66); g.add(key);
  // A sticker for every toy you have beaten in a duel, on the tail, where the camera sees them.
  if (opts.stickers && opts.stickers.length) { const hull = new THREE.Mesh(body, tin), ray = new THREE.Raycaster(), Z = new THREE.Vector3(0, 0, 1); hull.position.set(0, 0.42, 0.02); hull.updateMatrixWorld(); opts.stickers.slice(0, 5).forEach((id, i) => { const [x, z] = [[-0.3, -0.76], [0.3, -0.76], [0, -0.98], [-0.27, -1.0], [0.27, -1.0]][i]; ray.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(hull)[0]; if (!h) return; const m = new THREE.Mesh(geo('toy-sticker', () => new THREE.CircleGeometry(0.125, 22)), faceSticker(id)); m.position.copy(h.point).addScaledVector(h.face.normal, 0.012); m.quaternion.setFromUnitVectors(Z, h.face.normal); g.add(m); }); }
  g.userData = { wheels, front: wheels.slice(0, 2), steer: col.userData.turn, seat: { y: 0.04, z: -0.05 }, key, move(k, dt) { key.rotation.z -= dt * (1.5 + Math.abs(k.speed || 0) / 60); } };
  return g;
}

// The horn: whatever has ears jumps. Hens scatter (js/hens.js); js/convoy.js and js/rattle.js ask G.honk.
function scareHens(x, y) {
  let n = 0; for (const h of HENS.list) { if (h.vote || h.still || h.walkway || h.vy !== undefined) continue; const dx = h.x - x / PX, dz = h.z - y / PX, d = Math.hypot(dx, dz); if (d > 9) continue; h.y = 0; h.vy = 2.2 + Math.random() * 1.8; h.kx = dx / (d || 1) * 3.2 + rand(-1, 1); h.kz = dz / (d || 1) * 3.2 + rand(-1, 1); h.walk = 0; if (n++ < 4) cluck(0.6, 1.2); }
}
