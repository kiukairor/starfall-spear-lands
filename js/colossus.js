'use strict';
// The Colossus by the lake of Glacius. Three hundred years of cold grew round a stopped moment and stood guard over it.
// Broken basalt: every limb is a sheaf of six-sided columns that the frost has pushed apart. It stands bent, its arms
// hang to the snow, its head is turned to the water. One ember is left in its chest. When someone comes close it looks up, slowly.
// (Awake it is an enemy with a body of its own: js/creatures.js.)

const COLOSSUS = { x: 36.6, z: 15.6, front: 5, ember: new THREE.Vector4(0.0, 3.26, 0.52, 0) };

// One sheaf of columns from a to b: few and thick (n of them), as long as the limb, each broken off at its own height, now and then one crack right through.
function basaltSheaf(out, r, a, b, r0, r1, n, o = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), Y = B.clone().sub(A), len = Y.length(); Y.normalize(); const X = new THREE.Vector3(o.side || 0.13, 0.21, 1).cross(Y).normalize(), Z = X.clone().cross(Y), rag = o.rag === undefined ? 0.16 : o.rag, k3 = 0.577;
  let spots = n === 1 ? [[0, 0]] : n === 2 ? [[-0.5, 0], [0.5, 0]] : n === 3 ? [0, 1, 2].map(k => [k3 * Math.cos(k / 3 * TAU + 0.5), k3 * Math.sin(k / 3 * TAU + 0.5)]) : n === 4 ? [[-0.5, 0], [0.5, 0], [0, 0.866], [0, -0.866]] : [[0, 0], ...[0, 1, 2, 3, 4, 5].map(k => [Math.cos(k / 6 * TAU), Math.sin(k / 6 * TAU)])];
  const rot = o.rot === undefined ? r() * 1.05 : o.rot; spots = spots.map(([x, y]) => [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]); const reach = n === 1 ? 0.56 : Math.max(...spots.map(q => Math.hypot(q[0], q[1]))) + 0.56;
  spots.forEach(([sx, sy], no) => {
    const own = 0.70 + r() * 0.45, out1 = 1 + (r() - 0.5) * 0.22, t0 = -rag * r(), t1 = len + rag * (r() * 1.5 - 0.7), wob = [0, 1, 2, 3, 4, 5].map(() => 0.86 + r() * 0.26), tw = rot + 0.52 + (r() - 0.5) * 0.18, parts = [];
    if (o.hole && o.hole[0] === no) parts.push([t0, len * o.hole[1]], [len * o.hole[2], t1]); else if (r() < (o.crack === undefined ? 0.3 : o.crack) && t1 - t0 > 0.9) { const c = mix(t0, t1, 0.3 + r() * 0.4); parts.push([t0, c - 0.02], [c + 0.02, t1]); } else parts.push([t0, t1]);
    parts.forEach(([p, q], k) => {
      if (q - p < 0.08) return; const last = k === parts.length - 1, first = k === 0, slipX = (r() - 0.5) * 0.07, slipZ = (r() - 0.5) * 0.07, break1 = [(r() - 0.5) * (last ? 1.3 : 0.5), (r() - 0.5) * (last ? 1.3 : 0.5)], break0 = first ? [(r() - 0.5) * 0.7, (r() - 0.5) * 0.7] : break1;
      const ring = (t, tl, f, shrink) => { const w = mix(r0, r1, clamp(t / len, 0, 1.1)) / reach, cx = sx * w * out1 + slipX, cz = sy * w * out1 + slipZ, R1 = w * 0.56 * shrink; return [0, 1, 2, 3, 4, 5].map(i => { const an = tw + i / 6 * TAU, x = Math.cos(an) * R1 * wob[i], z = Math.sin(an) * R1 * wob[i], h = t + (tl[0] * x + tl[1] * z) * f; return A.clone().addScaledVector(X, cx + x).addScaledVector(Z, cz + z).addScaledVector(Y, h); }); };
      const e = Math.min(0.07, (q - p) * 0.2), L = [ring(p, break0, 1, 0.86), ring(p + e, break0, 1, 1), ring((p + q) / 2, [0, 0], 0, 0.97 + r() * 0.06), ring(q - e, break1, 1, 1), ring(q, break1, 1, last ? 0.80 : 0.90)], J = [1, 0.1, 0, 0.1, 1], l = Math.hypot(sx, sy);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const m = (i + 1) % 6, an = tw + (i + 0.5) / 6 * TAU, inw = n === 1 ? 1 : l < 0.1 ? -0.6 : (Math.cos(an) * sx + Math.sin(an) * sy) / l; out.shade = own * mix(0.12, 1, clamp(0.45 + inw * 0.75, 0, 1)) * (o.dark || 1); /* what looks into the sheaf is dark */ out.tri(L[j][i], L[j + 1][i], L[j + 1][m], J[j], J[j + 1], J[j + 1]); out.tri(L[j][i], L[j + 1][m], L[j][m], J[j], J[j + 1], J[j]); }
      out.shade = own * (o.dark || 1); for (let i = 1; i < 5; i++) { out.tri(L[4][0], L[4][i + 1], L[4][i], 0.4, 0.4, 0.4); out.tri(L[0][0], L[0][i], L[0][i + 1], 0.5, 0.5, 0.5); }
    });
  });
}
// A great plate that has split off: c its middle, n where it faces, up its long way, w and h half its size, t how thick.
function basaltPlate(out, r, c, n, up, w, h, t) {
  const C = new THREE.Vector3(...c), N = new THREE.Vector3(...n).normalize(), U = new THREE.Vector3(...up); U.addScaledVector(N, -U.dot(N)).normalize(); const S = U.clone().cross(N), P = 9, rad = Array.from({ length: P }, (_, i) => 0.80 + r() * 0.34), own = 0.85 + r() * 0.3;
  const ring = (d, f) => rad.map((q, i) => { const a = i / P * TAU + 0.2; return C.clone().addScaledVector(S, Math.cos(a) * w * q * f).addScaledVector(U, Math.sin(a) * h * q * f * (Math.sin(a) > 0.5 ? 1.0 + 0.25 * Math.sin(i * 5.0) : 1)).addScaledVector(N, d + 0.12 * Math.sin(i * 2.3) * t); }), L = [ring(-t / 2, 0.92), ring(-t * 0.3, 1), ring(t * 0.25, 0.98), ring(t / 2, 0.86)], J = [0.6, 0.5, 0.2, 0.5];
  out.shade = own; for (let j = 0; j < 3; j++) for (let i = 0; i < P; i++) { const m = (i + 1) % P; out.tri(L[j][i], L[j + 1][i], L[j + 1][m], J[j], J[j + 1], J[j + 1]); out.tri(L[j][i], L[j + 1][m], L[j][m], J[j], J[j + 1], J[j]); }
  const f = C.clone().addScaledVector(N, t * 0.62), b = C.clone().addScaledVector(N, -t * 0.5); for (let i = 0; i < P; i++) { const m = (i + 1) % P; out.shade = own * (0.88 + 0.24 * r()); out.tri(f, L[3][m], L[3][i], 0, 0.4, 0.4); out.shade = own * 0.5; out.tri(b, L[0][i], L[0][m], 0, 0.4, 0.4); }
}
function basaltMesh(build) { // triangles with flat normals that look away from the axis, and how near a joint every corner lies
  const pos = [], nor = [], jo = [], sh = [], u = new THREE.Vector3(), v = new THREE.Vector3(), out = { tri(a, b, c, ja, jb, jc) { u.subVectors(b, a); v.subVectors(c, a); u.cross(v); if (u.lengthSq() < 1e-12) return; u.normalize(); for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(u.x, u.y, u.z); } jo.push(ja, jb, jc); sh.push(out.shade, out.shade, out.shade); } }; out.shade = 1;
  build(out); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(jo, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(sh, 1)); return g;
}
function basaltMaterial(ember) {
  const rock = scanMaterial('#6a6f78', 'cliff', 2.6, { roughness: 0.9 }), m = new THREE.MeshStandardMaterial({ color: '#666c76', roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    rock.onBeforeCompile(s); s.uniforms.uEmber = { value: ember };
    s.vertexShader = 'attribute float aJ, aS; varying float vJ, vS; varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vJ = aJ; vS = aS; vB = position;');
    s.fragmentShader = `varying float vJ, vS; varying vec3 vB; uniform vec4 uEmber; ${HALL_NOISE}\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 wn = inverseTransformDirection(normal, viewMatrix); float a = n2(vB.xy * 1.7 + vB.z * 1.3), b = n2(vB.zy * 7.0 + vB.x * 5.0), c = n2(vB.xz * 19.0 + vB.y * 11.0);
        float snowy = smoothstep(0.50, 0.72, wn.y + 0.34 * (a - 0.5) + 0.24 * (b - 0.5)), frost = smoothstep(0.42, 0.95, vJ * 0.85 + 0.45 * (b - 0.5) + 0.3 * (c - 0.5) + 0.18 * (a - 0.5)), damp = smoothstep(1.3, 0.0, vB.y);
        diffuseColor.rgb = vec3(0.066, 0.072, 0.084) * (0.45 + 1.0 * smoothstep(0.01, 0.30, dot(diffuseColor.rgb, vec3(0.33)))); /* only the grain of the scan, not its lichen */ diffuseColor.rgb *= (0.62 + 0.75 * a) * (1.0 - 0.35 * damp) * vS; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.25, 0.32) * (0.6 + 0.6 * c), frost * 0.40 * min(1.0, vS + 0.25)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.355, 0.45) * (0.8 + 0.3 * b), snowy); roughnessFactor = mix(roughnessFactor, 0.55, frost * (1.0 - snowy)); roughnessFactor = mix(roughnessFactor, 0.95, snowy);
        vec3 to = uEmber.xyz - vB; float d = length(to); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.20, 0.035) * uEmber.w * (0.25 + 0.75 * max(dot(normalize(vRestN), to / d), 0.0)) * 16.0 * exp(-d * 3.0) / (0.12 + d);
        totalEmissiveRadiance += vec3(0.020, 0.040, 0.058) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5) * (1.0 - snowy); }`); };
  m.customProgramCacheKey = () => 'basalt'; return m;
}
function makeColossus() {
  const g = new THREE.Group(), E = COLOSSUS.ember, r = seededRandom(77), M = track(basaltMaterial(E)), P = {};
  const body = basaltMesh(o => {
    for (const s of [-1, 1]) { // the legs: bent under the weight, one foot in front of the other
      const f = s < 0 ? 0.42 : -0.30; basaltSheaf(o, r, [s * 0.88, -0.35, f], [s * 0.88, 1.36, f * 0.5 + 0.44], 0.50, 0.42, 4, { rag: 0.16 }); basaltSheaf(o, r, [s * 0.92, 1.16, f * 0.5 + 0.42], [s * 0.42, 2.55, -0.12], 0.44, 0.50, 3, { rag: 0.2 }); basaltSheaf(o, r, [s * 0.88, 0.04, f - 0.20], [s * 0.94, 0.10, f + 0.80], 0.34, 0.27, 2, { rag: 0.2, crack: 0 });
    }
    basaltSheaf(o, r, [0, 2.0, -0.20], [0, 3.15, 0.08], 0.60, 0.72, 4, { rag: 0.2 }); // the belly
    basaltSheaf(o, r, [0, 2.86, 0.0], [0, 4.34, 0.54], 0.88, 1.06, 7, { rag: 0.30, side: 0.02, rot: Math.PI / 6, crack: 0.15, hole: [COLOSSUS.front, -0.4, 0.66] }); // the chest, bowed forward; one column is gone, and there the ember lies
    for (const s of [-1, 1]) { // the shoulders have come down; the arms hang to the snow, and end in blunt stones instead of hands
      basaltSheaf(o, r, [s * 0.48, 4.34, 0.34], [s * 1.60, 3.62, 0.34], 0.50, 0.46, 2, { rag: 0.22, crack: 0 }); basaltSheaf(o, r, [s * 1.42, 3.86, 0.34], [s * 1.64, 2.30, 0.46], 0.42, 0.36, 3, { rag: 0.18, crack: 0.12 }); basaltSheaf(o, r, [s * 1.64, 2.52, 0.42], [s * 1.34, 0.30, 1.14], 0.38, 0.48, 4, { rag: 0.42, crack: 0.2 });
    }
    // On its back three great plates, like the roof of something that fell in.
    basaltPlate(o, r, [-0.62, 4.02, -0.44], [-0.38, 0.26, -1], [-0.22, 1, 0.12], 0.86, 1.42, 0.34); basaltPlate(o, r, [0.66, 3.80, -0.46], [0.42, 0.22, -1], [0.26, 1, 0.10], 0.80, 1.08, 0.32); basaltPlate(o, r, [0.04, 3.02, -0.66], [0.04, -0.10, -1], [0.06, 1, -0.06], 0.74, 0.98, 0.30);
    basaltSheaf(o, r, [0, 4.14, 0.40], [0.01, 4.02, 1.26], 0.36, 0.30, 1, { rag: 0.05, crack: 0, dark: 0.7 }); // the neck
  });
  P.body = new THREE.Mesh(track(body), M); g.add(P.body);
  const neck = P.head = new THREE.Group(); neck.position.set(0.02, 4.02, 1.50); neck.scale.setScalar(1.42); g.add(neck); // the head: small, heavy, a brow and a hollow where the eyes were
  const hr = seededRandom(19), one = { rag: 0.02, crack: 0, side: 0.5 }, head = basaltMesh(o => {
    basaltSheaf(o, hr, [0, 0.02, -0.52], [0, -0.03, 0.20], 0.36, 0.33, 1, { ...one, dark: 0.55 }); basaltSheaf(o, hr, [0, -0.25, -0.12], [0, -0.33, 0.47], 0.22, 0.165, 1, one); // the skull, and the long jaw under it
    basaltSheaf(o, hr, [-0.43, 0.17, 0.20], [0.42, 0.21, 0.19], 0.155, 0.145, 1, one); basaltSheaf(o, hr, [0, 0.12, 0.27], [0.0, -0.24, 0.40], 0.062, 0.075, 1, one); // the brow and the nose; to the left and the right of it two dark hollows
    for (const s of [-1, 1]) basaltSheaf(o, hr, [s * 0.335, 0.12, 0.10], [s * 0.25, -0.34, 0.24], 0.105, 0.085, 1, one);
  });
  P.skull = new THREE.Mesh(track(head), M); neck.add(P.skull);
  // The ember: a lump of old heat behind the broken front of the chest.
  const em = track(new THREE.ShaderMaterial({ uniforms: { uEmber: { value: E }, T: SC_TIME }, vertexShader: 'varying vec3 p, n, v; void main() { p = position; n = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); v = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform vec4 uEmber; uniform float T; varying vec3 p, n, v; ${HALL_NOISE} void main() { float a = n2(p.xy * 9.0 + p.z * 7.0), b = n2(p.zy * 23.0 + p.x * 9.0 - T * 0.03), k = smoothstep(0.62, 0.30, a * 0.7 + b * 0.3 + 0.10 * sin(T * 0.23 + a * 9.0)); vec3 c = mix(vec3(0.012, 0.005, 0.004), mix(vec3(0.30, 0.016, 0.003), vec3(0.80, 0.12, 0.014), k * k), smoothstep(0.25, 0.95, k)); gl_FragColor = vec4(c * uEmber.w * 1.0 + vec3(0.003), 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` })); const lump = P.lump = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.20, 2)), em); lump.scale.set(1.0, 1.35, 0.8); g.add(lump); lump.position.set(E.x, E.y, E.z); P.halo = glow('#7a1c06', 1.5, E.x, E.y, E.z + 0.22, g, 0.3); P.halo.material = P.halo.material.clone();
  // In the two hollows of the face lies a faint reflection of it: enough to feel looked at, never two lamps.
  P.eyes = [-1, 1].map(q => glow('#ff6a2a', 0.17, q * 0.165, -0.01, 0.30, neck, 0.2)); P.eyes[0].material = P.eyes[1].material = P.eyes[0].material.clone();
  g.userData = P; g.traverse(o => { if (o.isMesh) { o.castShadow = o !== lump; o.receiveShadow = true; } }); return g;
}
function viewColossus(px, pz, dt = 0.016) {
  const C = R.city, d = Math.hypot(px - COLOSSUS.x, pz - COLOSSUS.z), near = d < 130; if (!C.colossus) { if (!near) return; const v = C.colossus = makeColossus(); v.position.set(COLOSSUS.x, -0.12, COLOSSUS.z); v.rotation.y = Math.atan2(LAKE.x - COLOSSUS.x, LAKE.z - COLOSSUS.z) + 0.62; R.world.add(v); if (R.city.high) v.traverse(o => { if (o.isMesh && R.hall) o.layers.enable(MIRROR.layer); }); }
  const v = C.colossus; if (!(v.visible = near && !G.enemies.some(e => e.type.id === 'frost_colossus'))) return;
  const t = SC_TIME.value, see = d < 11 && G.running, h = v.userData.head, lake = -0.62, you = clamp(Math.atan2(Math.sin(Math.atan2(px - COLOSSUS.x, pz - COLOSSUS.z) - v.rotation.y), Math.cos(Math.atan2(px - COLOSSUS.x, pz - COLOSSUS.z) - v.rotation.y)), -1.1, 1.1), f = Math.min(1, dt * 0.55);
  C.look = (C.look || 0) + ((see ? 1 : 0) - (C.look || 0)) * f; C.turn = (C.turn === undefined ? lake : C.turn) + ((see ? you : lake) - (C.turn === undefined ? lake : C.turn)) * f; h.rotation.set(0.56 - 0.40 * C.look, C.turn, 0.10 * (1 - C.look));
  COLOSSUS.ember.w = 0.26 + 0.10 * Math.sin(t * 0.7) + 0.26 * C.look; v.userData.halo.material.opacity = 0.34 * COLOSSUS.ember.w; const eye = v.userData.eyes; eye[0].visible = eye[1].visible = d < 45; eye[0].material.opacity = 0.05 + 0.50 * C.look * (0.7 + COLOSSUS.ember.w * 0.6);
}
