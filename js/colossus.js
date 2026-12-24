'use strict';
// The Colossus by the lake of Glacius. Three hundred years of cold grew round a stopped moment and stood guard over it.
// Broken basalt: every limb is a sheaf of six-sided columns that the frost has pushed apart. It stands bent, its arms
// hang to the snow, its head is turned to the water. One ember is left in its chest. When someone comes close it looks up, slowly.
// (Awake it is an enemy with a body of its own: js/creatures.js.)

const COLOSSUS = { x: 36.6, z: 15.6, ember: new THREE.Vector4(0.0, 3.18, 0.44, 0) };

// One sheaf of columns from a to b: n columns in rings round the axis, each broken at its own height and cracked across.
function basaltSheaf(out, r, a, b, r0, r1, n, o = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), Y = B.clone().sub(A), len = Y.length(); Y.normalize(); const X = new THREE.Vector3(o.side || 0.13, 0.21, 1).cross(Y).normalize(), Z = X.clone().cross(Y), rag = o.rag === undefined ? 0.16 : o.rag;
  const spots = [[0, 0]]; for (let ring = 1; spots.length < n; ring++) for (let k = 0; k < ring * 6 && spots.length < n; k++) { const c = Math.floor(k / ring), f = (k % ring) / ring, a0 = c / 6 * TAU, a1 = (c + 1) / 6 * TAU; spots.push([ring * mix(Math.cos(a0), Math.cos(a1), f), ring * mix(Math.sin(a0), Math.sin(a1), f)]); }
  const reach = Math.max(...spots.map(s => Math.hypot(s[0], s[1]))) + 0.58, turn = r() * 1.05;
  for (const [sx, sy] of spots) {
    const own = 0.62 + r() * 0.62, out1 = 1.0 + (r() - 0.4) * 0.16; // every column has its own grey and stands a little out of the row
    const far = Math.hypot(sx, sy) / reach, t0 = -rag * r() * (0.3 + far), t1 = len + rag * (r() * 1.3 - 0.75) * (0.3 + far) + (o.tall ? o.tall(sx, sy, r) : 0), cuts = [t0]; for (let t = t0 + 0.35 + r() * 0.6; t < t1 - 0.22; t += 0.35 + r() * 0.75) cuts.push(t); cuts.push(t1);
    const wob = [0, 1, 2, 3, 4, 5].map(() => 0.90 + r() * 0.2);
    for (let k = 0; k < cuts.length - 1; k++) {
      const p = cuts[k] + 0.012, q = cuts[k + 1] - 0.012; if (o.hole && o.hole(sx, sy, (p + q) / 2 / len)) continue; const slipX = (r() - 0.5) * 0.045, slipZ = (r() - 0.5) * 0.045, last = k === cuts.length - 2, first = k === 0, tilt = [(r() - 0.5) * (last ? 0.9 : 0.12), (r() - 0.5) * (last ? 0.9 : 0.12)], tilt0 = [(r() - 0.5) * (first ? 0.6 : 0.12), (r() - 0.5) * (first ? 0.6 : 0.12)], tw = turn + (r() - 0.5) * 0.10;
      const ring = (t, tl, shrink) => { const w = mix(r0, r1, clamp(t / len, 0, 1.1)) / reach, cx = sx * w * 1.04 * out1 + slipX, cz = sy * w * 1.04 * out1 + slipZ, R1 = w * 0.545 * shrink; return [0, 1, 2, 3, 4, 5].map(i => { const an = tw + i / 6 * TAU, x = Math.cos(an) * R1 * wob[i], z = Math.sin(an) * R1 * wob[i], h = t + (tl ? tl[0] * x + tl[1] * z : 0); return A.clone().addScaledVector(X, cx + x).addScaledVector(Z, cz + z).addScaledVector(Y, h); }); };
      const e = Math.min(0.06, (q - p) * 0.2), L = [ring(p, tilt0, 0.90), ring(p + e, tilt0, 1), ring(q - e, tilt, 1), ring(q, tilt, last ? 0.82 : 0.90)], J = [1, 0.15, 0.15, 1];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const m = (i + 1) % 6, an = tw + (i + 0.5) / 6 * TAU, l = Math.hypot(sx, sy), inw = n === 1 ? 1 : l < 0.1 ? -0.6 : (Math.cos(an) * sx + Math.sin(an) * sy) / l; out.shade = own * mix(0.16, 1, clamp(0.45 + inw * 0.75, 0, 1)); /* what looks into the sheaf is dark */ out.tri(L[j][i], L[j + 1][i], L[j + 1][m], J[j], J[j + 1], J[j + 1]); out.tri(L[j][i], L[j + 1][m], L[j][m], J[j], J[j + 1], J[j]); }
      out.shade = own; for (let i = 1; i < 5; i++) { out.tri(L[3][0], L[3][i + 1], L[3][i], 0.5, 0.5, 0.5); out.tri(L[0][0], L[0][i], L[0][i + 1], 0.6, 0.6, 0.6); }
    }
  }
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
      const f = s < 0 ? 0.42 : -0.30; basaltSheaf(o, r, [s * 0.86, -0.25, f], [s * 0.88, 1.28, f * 0.5 + 0.42], 0.50, 0.40, 7, { rag: 0.10 }); basaltSheaf(o, r, [s * 0.90, 1.18, f * 0.5 + 0.40], [s * 0.44, 2.42, -0.10], 0.44, 0.46, 7); basaltSheaf(o, r, [s * 0.86, 0.06, f - 0.35], [s * 0.92, 0.12, f + 0.72], 0.36, 0.26, 7, { rag: 0.2 });
    }
    basaltSheaf(o, r, [0, 2.05, -0.18], [0, 3.05, 0.05], 0.62, 0.74, 13, { rag: 0.2 }); // the belly
    basaltSheaf(o, r, [0, 2.95, 0.0], [0, 4.30, 0.52], 0.86, 1.08, 19, { rag: 0.28, side: 0.02, hole: (x, y, t) => y < -1.5 && Math.abs(x) < 0.3 && t < 0.62 || y < -0.8 && y > -1 && t < 0.45 }); basaltSheaf(o, r, [0, 4.12, 0.42], [0.01, 3.98, 1.30], 0.42, 0.30, 7, { rag: 0.10, side: 0.5 }); // the chest, bowed forward
    for (const s of [-1, 1]) { // the shoulders have come down; the arms hang to the snow
      basaltSheaf(o, r, [s * 0.62, 4.28, 0.36], [s * 1.52, 3.66, 0.34], 0.52, 0.50, 7, { rag: 0.26 }); basaltSheaf(o, r, [s * 1.40, 3.80, 0.34], [s * 1.62, 2.36, 0.44], 0.44, 0.34, 7, { rag: 0.14 }); basaltSheaf(o, r, [s * 1.62, 2.46, 0.44], [s * 1.40, 0.98, 0.98], 0.36, 0.50, 7, { rag: 0.18 }); basaltSheaf(o, r, [s * 1.42, 1.06, 0.94], [s * 1.32, 0.42, 1.12], 0.44, 0.34, 7, { rag: 0.22 });
      for (let k = 0; k < 3; k++) basaltSheaf(o, r, [s * (1.16 + k * 0.17), 0.52, 1.16 + 0.05 * k], [s * (1.10 + k * 0.19), 0.02, 1.36 - 0.07 * k], 0.11, 0.07, 1, { rag: 0.08 });
    }
    // What has grown on its back in all this time: columns like the pipes of an organ, the tallest over one shoulder.
    const pipe = [[-1.02, 0.85], [-0.74, 1.35], [-0.47, 1.05], [-0.20, 1.22], [0.08, 0.80], [0.36, 0.92], [0.64, 0.50], [0.90, 0.30], [-0.86, 0.66], [-0.58, 0.95], [-0.30, 0.62], [0.0, 0.74], [0.28, 0.40]];
    pipe.forEach(([x, h], i) => basaltSheaf(o, r, [x, 3.55 - (i > 7 ? 0.35 : 0), -0.12 - (i > 7 ? 0.30 : 0)], [x * 1.10 + (r() - 0.5) * 0.08, 4.22 + h * 0.80 - (i > 7 ? 0.25 : 0), -0.34 - h * 0.20 - (i > 7 ? 0.32 : 0)], 0.27, 0.22, 1, { rag: 0.12 })); basaltSheaf(o, r, [-0.1, 2.9, -0.45], [-0.1, 4.15, -0.42], 0.72, 0.80, 10, { rag: 0.35 });
  });
  P.body = new THREE.Mesh(track(body), M); g.add(P.body);
  const neck = P.head = new THREE.Group(); neck.position.set(0.02, 3.98, 1.46); neck.scale.setScalar(1.22); g.add(neck); // the head: small, heavy, a brow and a hollow where the eyes were
  const hr = seededRandom(19), head = basaltMesh(o => {
    basaltSheaf(o, hr, [0, 0.10, -0.46], [0, -0.10, 0.40], 0.33, 0.235, 7, { rag: 0.12, side: 0.5 }); basaltSheaf(o, hr, [0, -0.16, -0.10], [0, -0.40, 0.36], 0.20, 0.13, 4, { rag: 0.06, side: 0.5 }); // the skull and the jaw, narrow towards the front
    for (const s of [-1, 1]) { basaltSheaf(o, hr, [s * 0.25, 0.02, 0.10], [s * 0.20, -0.30, 0.24], 0.085, 0.07, 1, { rag: 0.03 }); } // the brow and the cheeks
    basaltSheaf(o, hr, [-0.36, 0.17, 0.27], [0.35, 0.20, 0.25], 0.115, 0.105, 1, { rag: 0.03 }); basaltSheaf(o, hr, [0.02, 0.06, 0.34], [0.0, -0.20, 0.46], 0.07, 0.06, 1, { rag: 0.02 }); }); // one long stone for a brow, one for a nose; between them it is dark
  P.skull = new THREE.Mesh(track(head), M); neck.add(P.skull);
  // The ember: a lump of old heat behind the broken front of the chest.
  const em = track(new THREE.ShaderMaterial({ uniforms: { uEmber: { value: E }, T: SC_TIME }, vertexShader: 'varying vec3 p, n, v; void main() { p = position; n = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); v = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform vec4 uEmber; uniform float T; varying vec3 p, n, v; ${HALL_NOISE} void main() { float a = n2(p.xy * 9.0 + p.z * 7.0), b = n2(p.zy * 23.0 + p.x * 9.0 - T * 0.03), k = smoothstep(0.62, 0.30, a * 0.7 + b * 0.3 + 0.10 * sin(T * 0.23 + a * 9.0)); vec3 c = mix(vec3(0.012, 0.005, 0.004), mix(vec3(0.30, 0.016, 0.003), vec3(0.80, 0.12, 0.014), k * k), smoothstep(0.25, 0.95, k)); gl_FragColor = vec4(c * uEmber.w * 1.0 + vec3(0.003), 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` })); const lump = P.lump = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.20, 2)), em); lump.scale.set(1.0, 1.35, 0.8); g.add(lump); lump.position.set(E.x, E.y, E.z); P.halo = glow('#7a1c06', 1.5, E.x, E.y, E.z + 0.45, g, 0.3); P.halo.material = P.halo.material.clone();
  g.userData = P; g.traverse(o => { if (o.isMesh) { o.castShadow = o !== lump; o.receiveShadow = true; } }); return g;
}
function viewColossus(px, pz, dt = 0.016) {
  const C = R.city, d = Math.hypot(px - COLOSSUS.x, pz - COLOSSUS.z), near = d < 130; if (!C.colossus) { if (!near) return; const v = C.colossus = makeColossus(); v.position.set(COLOSSUS.x, -0.12, COLOSSUS.z); v.rotation.y = Math.atan2(LAKE.x - COLOSSUS.x, LAKE.z - COLOSSUS.z) + 0.62; R.world.add(v); if (R.city.high) v.traverse(o => { if (o.isMesh && R.hall) o.layers.enable(MIRROR.layer); }); }
  const v = C.colossus; if (!(v.visible = near && !G.enemies.some(e => e.type.id === 'frost_colossus'))) return;
  const t = SC_TIME.value, see = d < 11 && G.running, h = v.userData.head, lake = -0.62, you = clamp(Math.atan2(Math.sin(Math.atan2(px - COLOSSUS.x, pz - COLOSSUS.z) - v.rotation.y), Math.cos(Math.atan2(px - COLOSSUS.x, pz - COLOSSUS.z) - v.rotation.y)), -1.1, 1.1), f = Math.min(1, dt * 0.55);
  C.look = (C.look || 0) + ((see ? 1 : 0) - (C.look || 0)) * f; C.turn = (C.turn === undefined ? lake : C.turn) + ((see ? you : lake) - (C.turn === undefined ? lake : C.turn)) * f; h.rotation.set(0.56 - 0.40 * C.look, C.turn, 0.10 * (1 - C.look));
  COLOSSUS.ember.w = 0.42 + 0.16 * Math.sin(t * 0.7) + 0.40 * C.look; v.userData.halo.material.opacity = 0.34 * COLOSSUS.ember.w;
}
