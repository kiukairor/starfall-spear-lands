// Nocturne keeps its whole stage in one place, from the refuge to the tower, a hundred and fifty metres of it. Here everything is asked, in every picture:
// can you see it from there? What is too small for its distance or behind the lens is not drawn, and only what stands near throws a shadow.
// It uses the layers of a mesh and its castShadow, never .visible: that word belongs to the story.
//   stageNight()     from viewNocturne (js/case.js)      mesh.userData.where = [x, y, z, r]   a place for something that moves by itself (many at once)
//   mesh.userData.shaded             a rough copy throws its shadow for it (shadeStandIns): its castShadow is left alone
//   mesh.userData.inside = metres   behind walls: from further away it is not drawn, however large it is
const NSTAGE = { world: null, list: [], due: 0, on: 0, f: new THREE.Frustum(), m: new THREE.Matrix4(), v: new THREE.Vector3(), s: new THREE.Sphere(), b: new THREE.Box3() }, STAGE_OF = new WeakMap();
function stageMeasure(q) {
  const mt = q.material; if (mt && mt.transparent && !mt.depthWrite && mt.side === THREE.DoubleSide && mt.blending === THREE.AdditiveBlending) mt.forceSinglePass = true; // light on light: back and front need not be drawn one after the other
  const s = { mask: q.layers.mask, cast: q.castShadow, c: new THREE.Vector3(), r: 0, on: true, near: true, fixed: null }, w = q.userData.where; if (w) { s.fixed = w; s.r = w[3]; return s; }
  s.inside = q.userData.inside || 0; if (q.isSprite) { s.r = 0.5; return s; } if (q.isPoints) { if (q.geometry.attributes.k || s.inside) { s.k = q.geometry.attributes.k && q.geometry.attributes.k.array; q.geometry.computeBoundingSphere(); s.c.copy(q.geometry.boundingSphere.center); s.r = q.geometry.boundingSphere.radius + 2.5; } return s; } const g = q.geometry; if (!g || !g.attributes.position) return s; if (!g.boundingSphere) g.computeBoundingSphere(); const B = g.boundingSphere; if (!(B.radius > 0) || g === EMPTY_SHAPE) return s;
  if (!q.isInstancedMesh) { s.c.copy(B.center); s.r = B.radius; return s; }
  if (q.instanceMatrix.usage === THREE.DynamicDrawUsage) return s; const b = NSTAGE.b.makeEmpty(), S = NSTAGE.s; for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, NSTAGE.m); S.copy(B).applyMatrix4(NSTAGE.m); if (S.radius < 1e-3) continue; b.expandByPoint(NSTAGE.v.copy(S.center).addScalar(S.radius)); b.expandByPoint(NSTAGE.v.copy(S.center).addScalar(-S.radius)); } if (!b.isEmpty()) { b.getBoundingSphere(S); s.c.copy(S.center); s.r = S.radius; } return s;
}
function stageCollect() {
  const out = NSTAGE.list = [], walk = o => { for (const q of o.children) { if ((q.isMesh && !q.isSkinnedMesh || q.isSprite || q.isPoints) && !q.userData.stays) { let s = STAGE_OF.get(q); if (!s) STAGE_OF.set(q, s = stageMeasure(q)); if (s.r > 0) out.push([q, s]); } if (q.children.length) walk(q); } };
  walk(CS.g); for (const q of R.world.children) if (q !== CS.g && !q.isMesh && q !== R.hero) walk(q);
}
function stageNight() {
  if (NSTAGE.world !== R.world) { NSTAGE.world = R.world; NSTAGE.due = 0; } if (G.time > NSTAGE.due || G.time < NSTAGE.due - 5) { NSTAGE.due = G.time + 1.4; stageCollect(); }
  const cam = R.camera, C = cam.position, film = !!G.cine, zoom = Math.tan((cam.fov || 50) * Math.PI / 360) / 0.52, K = 55 * Math.min(1, gfxLevel().near ?? 1) * (film ? 1.5 : 1) / Math.max(0.3, zoom), sh = (film ? 2.4 : 1) * Math.min(1, gfxLevel().near ?? 1), v = NSTAGE.v, S = NSTAGE.s; NSTAGE.f.setFromProjectionMatrix(NSTAGE.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let n = 0;
  for (const [q, s] of NSTAGE.list) {
    let r = s.r; if (s.fixed) v.set(s.fixed[0], s.fixed[1], s.fixed[2]); else { const e = q.matrixWorld.elements; v.copy(s.c).applyMatrix4(q.matrixWorld); r *= Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); }
    const d = Math.hypot(v.x - C.x, v.z - C.z) - r, deep = s.inside && d > s.inside, near = s.cast && !deep && d < (11 + 12 * r) * sh * (s.near ? 1.07 : 1); let on = d < (10 + K * r) * (s.on ? 1.06 : 1) && !deep && !(q.isInstancedMesh && q.count === 0) && !(s.k && !s.k.some(k => k > 0.004)); s.on = on; s.near = near;
    if (on && !near && s.mask !== 4) { S.center.copy(v); S.center.y += hillAt(v.x, v.z); S.radius = r * 1.15 + 0.6; if (d > 0 && !NSTAGE.f.intersectsSphere(S)) on = false; }
    q.layers.mask = s.mask === 4 ? (near ? 4 : 0) : on || near ? s.mask : 0; if (s.cast) { if (q.userData.shaded) s.cast = s.near = false; else q.castShadow = near; } if (q.layers.mask) n++;
  } NSTAGE.on = n;
}
