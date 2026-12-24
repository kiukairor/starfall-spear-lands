// The hero's cape as real cloth: a small net of points held at the shoulders, pulled down by its weight and back by the wind of
// walking, kept out of the body and the legs. Everybody else wears the painted wave of js/humans.js.
const CLOTH = { nx: 15, ny: 12 };
const clothRest = () => CLOTH.rest || (CLOTH.rest = (() => {
  const { nx, ny } = CLOTH, P = new Float32Array(nx * ny * 3), L = [], id = (i, j) => j * nx + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = i / (nx - 1) * 2 - 1, t = j / (ny - 1), half = 0.205 + 0.10 * Math.sqrt(t) + 0.05 * t, wrap = u * (1.15 - 0.35 * t), fold = Math.cos(u * 11.5 + 0.7 * Math.sin(t * 2.2)) * (0.010 + 0.052 * t);
    P.set([Math.sin(wrap) / Math.sin(1.15 - 0.35 * t) * half, -t * (1.10 - 0.05 * u * u), Math.cos(wrap) * -0.1 + 0.07 * u * u - fold - t * 0.05], id(i, j) * 3);
  }
  const link = (a, b, k) => { const d = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); L.push(a, b, d, k); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (i + 1 < nx && j) link(id(i, j), id(i + 1, j), 1); if (j + 1 < ny) link(id(i, j), id(i, j + 1), 1);
    if (i + 1 < nx && j + 1 < ny) { link(id(i, j), id(i + 1, j + 1), 0.35); link(id(i + 1, j), id(i, j + 1), 0.35); }
    if (i + 2 < nx && j) link(id(i, j), id(i + 2, j), 0.16); if (j + 2 < ny) link(id(i, j), id(i, j + 2), 0.22);
  }
  const down = new Float32Array(nx * ny); for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const a = id(i, j) * 3, b = id(i, j - 1) * 3; down[id(i, j)] = down[id(i, j - 1)] + Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); }
  return { P, L: new Float32Array(L), down };
})());
function clothMaterial(color) {
  const m = new THREE.MeshStandardMaterial({ color: sunBleached(new THREE.Color(color)), side: THREE.DoubleSide, roughness: 0.86 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 rest; attribute float dip; varying vec3 vCape; varying float vDip;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCape = rest; vDip = dip;');
    sh.fragmentShader = 'varying vec3 vCape; varying float vDip;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wq = vCape.xy * vec2(70.0, 230.0); float wf = 1.0 - smoothstep(0.25, 0.8, max(fwidth(wq.x), fwidth(wq.y)));
      float wear = sin(vCape.x * 7.0 + sin(vCape.y * 9.0) * 1.7) * sin(vCape.y * 13.0 + sin(vCape.x * 4.0)) * 0.5, edge = max(vCape.y, abs(vCape.x) * 0.5 + 0.5), fw = fwidth(edge);
      diffuseColor.rgb *= (1.0 + sin((wq.x + wq.y) * 3.1416) * 0.12 * wf + wear * 0.10) * mix(1.0, 0.62, smoothstep(0.55, 1.05, vCape.y + wear * 0.1)); // dust and mud towards the hem
      float band = smoothstep(0.945 - fw, 0.945 + fw, edge), seam = smoothstep(0.006 + fw, 0.002, abs(edge - 0.945));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62 + vec3(0.05, 0.035, 0.012), band); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.42, 0.16), seam * 0.75); // a turned hem with one line of gold thread
      diffuseColor.rgb *= 1.0 - 0.55 * clamp(vDip, 0.0, 1.0); if (!gl_FrontFacing) diffuseColor.rgb *= 0.55; // no light in the folds, and a dark lining`);
  };
  m.customProgramCacheKey = () => 'cloth'; return m;
}
// parent: the socket on the chest; y, z: where the neck of the cape sits in it.
function makeCloth(color, parent, y, z, wide = 1) { // wide: narrower shoulders, narrower collar
  const { nx, ny } = CLOTH, R0 = clothRest(), X = nx * 2 - 1, Y = ny * 2 - 1, g = new THREE.BufferGeometry(), n = X * Y, rest = new Float32Array(n * 3), idx = [];
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { rest.set([i / (X - 1) * 2 - 1, j / (Y - 1), 0], (j * X + i) * 3); if (i && j) { const a = j * X + i; idx.push(a - X - 1, a - 1, a - X, a - X, a - 1, a); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('dip', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('rest', new THREE.BufferAttribute(rest, 3)); g.setIndex(idx);
  const mt = clothMaterial(color), m = new THREE.Mesh(g, mt); m.position.set(0, y, z); m.scale.x = wide; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; parent.add(m);
  // A rolled collar along the shoulders, and a round clasp at each end.
  const top = []; for (let i = 0; i < nx; i++) top.push(new THREE.Vector3(R0.P[i * 3] * 1.0, R0.P[i * 3 + 1] + 0.012, R0.P[i * 3 + 2] + 0.012)); const roll = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top), 36, 0.024, 8), rp = roll.attributes.position; for (let i = 0; i < rp.count; i++) { const k = Math.sin(i * 0.9) * 0.0025 + Math.sin(i * 0.37) * 0.003; rp.setXYZ(i, rp.getX(i), rp.getY(i) + k, rp.getZ(i) + k); } roll.computeVertexNormals();
  mesh(roll, scanMaterial('#' + sunBleached(new THREE.Color(color)).multiplyScalar(0.72).getHexString(), 'cloth', 3), 0, 0, 0, m).castShadow = true;
  for (const e of [0, nx - 1]) { const c = mesh(cyl(0.024, 0.027, 0.014, 18), metalMat('#c89a4a', 0.35), top[e].x, top[e].y + 0.002, top[e].z + 0.014, m); c.rotation.set(Math.PI / 2 - 0.25, 0, e ? -0.5 : 0.5); }
  const c = { m, parent, X, Y, pos: new Float32Array(nx * ny * 3), old: new Float32Array(nx * ny * 3), fine: new Float32Array(n * 3), fresh: true, wind: new THREE.Vector3(), at: new THREE.Vector3(), dt: 1 / 60, t: Math.random() * 9 }; relax(c); return c;
}
const CL = { m: new THREE.Matrix4(), i: new THREE.Matrix4(), v: new THREE.Vector3(), o: new THREE.Vector3(), c: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), legs: Array.from({ length: 6 }, () => new THREE.Vector3()) };
function relax(c) { drawCloth(c, clothRest().P, null); }
// One step. Points are kept relative to the feet of the wearer, so a jump across the map does not tear at them: moving is only wind.
function stepCloth(model, c, dt) {
  const u = model.userData, { nx, ny } = CLOTH, R0 = clothRest(), N = nx * ny, P = c.pos, Q = c.old; if (!(dt > 0)) return; let o = model; while (o) { if (!o.visible) return; o = o.parent; }
  model.updateWorldMatrix(true, false); c.parent.updateWorldMatrix(true, false); c.m.updateMatrix(); CL.m.multiplyMatrices(c.parent.matrixWorld, c.m.matrix); CL.o.setFromMatrixPosition(model.matrixWorld); const M = CL.m.elements, ox = CL.o.x, oy = CL.o.y, oz = CL.o.z;
  const put = k => { const x = R0.P[k * 3], y = R0.P[k * 3 + 1], z = R0.P[k * 3 + 2]; P[k * 3] = M[0] * x + M[4] * y + M[8] * z + M[12] - ox; P[k * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13] - oy; P[k * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14] - oz; };
  const vx = (ox - c.at.x) / dt, vy = (oy - c.at.y) / dt, vz = (oz - c.at.z) / dt, sp = Math.hypot(vx, vy, vz), k0 = sp > 40 ? 0 : Math.min(1, 8.5 / Math.max(sp, 0.01)); c.at.copy(CL.o);
  if (c.fresh || !(P[N * 3 - 1] < 9)) { for (let k = 0; k < N; k++) put(k); Q.set(P); c.fresh = false; c.wind.set(0, 0, 0); }
  c.wind.lerp(CL.v.set(-vx * k0, -vy * k0 * 0.6, -vz * k0), Math.min(1, dt * 9)); c.t += dt;
  const s = u.scale || 1, steps = dt > 0.024 ? 2 : 1, h = Math.min(dt, 0.05) / steps, W = c.wind, wsp = Math.hypot(W.x, W.z), air = 0.45, fall = u.afloat ? -9 : 0, gx = Math.sin(c.t * 0.7) * air, gz = Math.cos(c.t * 0.53 + 1) * air;
  // The body: an oval from the hips to the shoulders, and round knees and heels.
  CL.f.set(M[8], 0, M[10]).normalize(); CL.r.set(CL.f.z, 0, -CL.f.x); CL.c.setFromMatrixPosition(c.parent.matrixWorld).sub(CL.o); const sy = CL.c.y, H = u.hipsBone; H.updateWorldMatrix(true, false); const hp = CL.v.setFromMatrixPosition(H.matrixWorld).sub(CL.o), hx = hp.x, hy = hp.y, hz = hp.z;
  if (!c.legs) c.legs = ['legL', 'footL', 'legR', 'footR'].map(n => u.bones[u.base.ids.indexOf(n)]).filter(Boolean); c.legs.forEach((b, i) => { b.updateWorldMatrix(true, false); CL.legs[i].setFromMatrixPosition(b.matrixWorld).sub(CL.o); }); const nl = c.legs.length;
  for (let q = 0; q < steps; q++) {
    const kk = h / c.dt * Math.exp(-h * 1.1); c.dt = h; const a2 = h * h;
    for (let k = nx; k < N; k++) {
      const i = k * 3, j = (k / nx) | 0, col = k - j * nx, x = P[i], y = P[i + 1], z = P[i + 2], dx = (x - Q[i]) * kk, dy = (y - Q[i + 1]) * kk, dz = (z - Q[i + 2]) * kk, gust = Math.sin(c.t * 11 - j * 0.85 + col * 0.45) * wsp * 0.9 + Math.sin(c.t * 1.9 - j * 0.5 + col * 0.3) * 0.5, drag = 3.1;
      Q[i] = x; Q[i + 1] = y; Q[i + 2] = z;
      P[i] = x + dx + (fall * M[4] + (W.x + gx - dx / h) * drag + CL.r.x * gust) * a2; P[i + 1] = y + dy + (fall * M[5] + (W.y - dy / h) * drag * 0.5 + (u.afloat ? 0 : wsp * 0.5 - 9.8)) * a2; P[i + 2] = z + dz + (fall * M[6] + (W.z + gz - dz / h) * drag + CL.r.z * gust) * a2;
    }
    for (let k = 0; k < nx; k++) put(k);
    const L = R0.L;
    for (let it = 0; it < 5; it++) for (let e = 0; e < L.length; e += 4) {
      const a = L[e] * 3, b = L[e + 1] * 3, X = P[b] - P[a], Y = P[b + 1] - P[a + 1], Z = P[b + 2] - P[a + 2], d = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-4, f = (d - L[e + 2] * s) / d * L[e + 3], wa = a < nx * 3 ? 0 : b < nx * 3 ? 1 : 0.5, wb = b < nx * 3 ? 0 : 1 - wa;
      P[a] += X * f * wa; P[a + 1] += Y * f * wa; P[a + 2] += Z * f * wa; P[b] -= X * f * wb; P[b + 1] -= Y * f * wb; P[b + 2] -= Z * f * wb;
    }
    for (let k = nx; k < N; k++) {
      const i = k * 3; let x = P[i], y = P[i + 1], z = P[i + 2]; const t = clamp((y - hy) / Math.max(0.1, sy - hy), 0, 1), cx = mix(hx, CL.c.x, t), cz = mix(hz, CL.c.z, t);
      if (y > hy - 0.5 * s) { const lx = (x - cx) * CL.r.x + (z - cz) * CL.r.z, lz = (x - cx) * CL.f.x + (z - cz) * CL.f.z, A = (y > hy ? mix(0.235, 0.21, t) : 0.215) * s, B = (y > hy ? mix(0.205, 0.16, t) : 0.185) * s, d = Math.sqrt(lx * lx / (A * A) + lz * lz / (B * B)); if (d < 1) { const back = lz > 0 && Math.abs(lx) < A * 0.8 ? -1 : 1, g = 1 / Math.max(d, 0.08), nx2 = lx * g, nz2 = lz * g * back; x = cx + CL.r.x * nx2 + CL.f.x * nz2; z = cz + CL.r.z * nx2 + CL.f.z * nz2; } }
      else for (let l = 0; l < nl; l++) { const q2 = CL.legs[l], X = x - q2.x, Y = (y - q2.y) * 0.6, Z = z - q2.z, d = Math.sqrt(X * X + Y * Y + Z * Z), r = 0.12 * s; if (d < r) { const g = r / Math.max(d, 0.01); x = q2.x + X * g; z = q2.z + Z * g; } }
      if (y < 0.03 && !u.afloat) y = 0.03;
      const p = (k % nx) * 3, X = x - P[p], Y = y - P[p + 1], Z = z - P[p + 2], d = Math.sqrt(X * X + Y * Y + Z * Z), far = R0.down[k] * s * 1.03; if (d > far) { const g = far / d; x = P[p] + X * g; y = P[p + 1] + Y * g; z = P[p + 2] + Z * g; } // it never stretches
      P[i] = x; P[i + 1] = y; P[i + 2] = z;
    }
  }
  CL.i.copy(CL.m).invert(); drawCloth(c, P, CL.i.elements);
}
// From the coarse net to the fine one that is drawn: smooth curves between the points, then normals and the depth of the folds.
function drawCloth(c, P, I) {
  const { nx, ny } = CLOTH, { X, Y } = c, F = c.fine, g = c.m.geometry, pos = g.attributes.position.array, nor = g.attributes.normal.array, dip = g.attributes.dip.array, ox = CL.o.x, oy = CL.o.y, oz = CL.o.z;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = (j * nx + i) * 3, b = (j * 2 * X + i * 2) * 3; if (I) { const x = P[a] + ox, y = P[a + 1] + oy, z = P[a + 2] + oz; F[b] = I[0] * x + I[4] * y + I[8] * z + I[12]; F[b + 1] = I[1] * x + I[5] * y + I[9] * z + I[13]; F[b + 2] = I[2] * x + I[6] * y + I[10] * z + I[14]; } else { F[b] = P[a]; F[b + 1] = P[a + 1]; F[b + 2] = P[a + 2]; } }
  for (let j = 0; j < Y; j += 2) for (let i = 1; i < X; i += 2) { const k = j * X + i, l = k - 1, r = k + 1, l2 = i > 2 ? k - 3 : l, r2 = i < X - 2 ? k + 3 : r; for (let e = 0; e < 3; e++) F[k * 3 + e] = (F[l * 3 + e] + F[r * 3 + e]) * 0.5625 - (F[l2 * 3 + e] + F[r2 * 3 + e]) * 0.0625; }
  for (let j = 1; j < Y; j += 2) for (let i = 0; i < X; i++) { const k = j * X + i, l = k - X, r = k + X, l2 = j > 2 ? k - 3 * X : l, r2 = j < Y - 2 ? k + 3 * X : r; for (let e = 0; e < 3; e++) F[k * 3 + e] = (F[l * 3 + e] + F[r * 3 + e]) * 0.5625 - (F[l2 * 3 + e] + F[r2 * 3 + e]) * 0.0625; }
  pos.set(F);
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
    const k = j * X + i, l = (i ? k - 1 : k) * 3, r = (i < X - 1 ? k + 1 : k) * 3, t = (j ? k - X : k) * 3, b = (j < Y - 1 ? k + X : k) * 3, ax = F[r] - F[l], ay = F[r + 1] - F[l + 1], az = F[r + 2] - F[l + 2], bx = F[b] - F[t], by = F[b + 1] - F[t + 1], bz = F[b + 2] - F[t + 2];
    let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const d = Math.sqrt(x * x + y * y + z * z) || 1; x /= d; y /= d; z /= d; nor[k * 3] = x; nor[k * 3 + 1] = y; nor[k * 3 + 2] = z;
    const l3 = (i > 2 ? k - 3 : k - i) * 3, r3 = (i < X - 3 ? k + 3 : k - i + X - 1) * 3, q = k * 3; dip[k] = (((F[l3] + F[r3]) / 2 - F[q]) * x + ((F[l3 + 1] + F[r3 + 1]) / 2 - F[q + 1]) * y + ((F[l3 + 2] + F[r3 + 2]) / 2 - F[q + 2]) * z) * 22;
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.dip.needsUpdate = true;
}
