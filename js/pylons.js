// The things a chapter asks you to wake, stop, light or break. One for each age, three of each:
// a tuning fork that holds a lake still, a pump with an iron heart, an obelisk with a bronze mirror, a seal held by claws of rock.
// userData.crystal is the part that turns; it stands still once the thing has stopped.
const PYLONS = {
  'ice pylon'(g, on) {
    const E = [], B = [], still = new THREE.Vector3();
    E.push(placed(new THREE.CylinderGeometry(0.8, 0.95, 0.24, 28), 0, 0.12, 0), placed(new THREE.CylinderGeometry(0.42, 0.66, 0.3, 24), 0, 0.38, 0));
    for (const s of [-1, 1]) { const pts = [[0.12, 0.5], [0.5, 0.8], [0.62, 1.35], [0.56, 2.1], [0.46, 2.85], [0.34, 3.35]].map(q => new THREE.Vector3(q[0] * s, q[1], 0)); E.push(taper(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.13, 10), 26, 10, t => 1.15 - 0.7 * t)); B.push(placed(new THREE.SphereGeometry(0.09, 14, 10), 0.33 * s, 3.4, 0)); for (const [x, y] of [[0.62, 1.35], [0.53, 2.35]]) B.push(placed(new THREE.TorusGeometry(0.135, 0.028, 8, 20), x * s, y, 0, Math.PI / 2, 0, 0)); }
    for (const y of [0.25, 0.52]) B.push(placed(new THREE.TorusGeometry(y < 0.4 ? 0.8 : 0.43, 0.03, 8, 40), 0, y, 0, Math.PI / 2)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.push(placed(new THREE.SphereGeometry(0.045, 10, 8), Math.cos(a) * 0.86, 0.26, Math.sin(a) * 0.86)); }
    mesh(mergeAll(E), scanMaterial('#e4e9ec', 'paint', 1.6, { roughness: 0.35 }), 0, 0, 0, g); mesh(mergeAll(B), scanMaterial('#c99a52', 'paint', 1.2, { roughness: 0.32, metalness: 0.85 }), 0, 0, 0, g);
    mesh(lumpy(1.15, 0.24, 41, 3), scanMaterial('#93a3b6', 'plaster', 1.2, { roughness: 0.9 }), 0.1, -0.12, 0.15, g).scale.y = 0.26;
    // Between the prongs: a drop of the lake that hangs still, or the same drop awake, ringing.
    const c = pivot(0, 2.05, 0, g), drop = mesh(geo('pylon-drop', () => { const q = lumpy(0.3, 0.16, 43, 3); q.scale(0.86, 1.35, 0.86); return q; }), new THREE.MeshStandardMaterial({ color: on ? '#c4f4ff' : '#4d8fb4', roughness: 0.08, metalness: 0.05, envMapIntensity: 1.8, emissive: on ? '#58d8ff' : '#143a55', emissiveIntensity: on ? 1.5 : 0.6 }), 0, 0, 0, c); void drop; void still;
    if (on) { for (const [r, y] of [[0.4, 0], [0.31, 0.3], [0.31, -0.3]]) mesh(new THREE.TorusGeometry(r, 0.012, 6, 40), neon('#a8f0ff'), 0, y, 0, c).rotation.x = Math.PI / 2; glow('#8fe9ff', 3.2, 0, 2.05, 0, g, 0.75); } return c;
  },
  'toxic pump'(g, on) {
    const I = [], P = []; I.push(placed(new THREE.CylinderGeometry(0.66, 0.66, 1.7, 26), 0, 1.15, 0, 0, 0, 0), placed(new THREE.SphereGeometry(0.66, 26, 10, 0, TAU, 0, Math.PI / 2), 0, 2.0, 0, 0, 0, 0, 1, 0.62, 1), placed(new THREE.CylinderGeometry(0.86, 0.92, 0.3, 8), 0, 0.15, 0));
    for (const y of [0.42, 1.15, 1.9]) I.push(placed(new THREE.TorusGeometry(0.675, 0.045, 6, 34), 0, y, 0, Math.PI / 2)); for (let i = 0; i < 30; i++) { const a = i % 15 / 15 * TAU; I.push(placed(new THREE.SphereGeometry(0.032, 6, 5), Math.cos(a) * 0.7, i < 15 ? 0.53 : 1.79, Math.sin(a) * 0.7)); }
    for (const s of [-1, 1]) { const q = [[0.55 * s, 1.7], [1.05 * s, 1.85], [1.2 * s, 1.35], [1.22 * s, 0.3], [1.3 * s, -0.3]].map(v => new THREE.Vector3(v[0], v[1], -0.12)); P.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 26, 0.15, 10)); P.push(placed(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 12), 1.2 * s, 1.2, -0.12), placed(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 12), 1.21 * s, 0.4, -0.12)); }
    P.push(placed(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 10), 0.1, 2.75, -0.1), placed(new THREE.ConeGeometry(0.26, 0.18, 12), 0.1, 3.3, -0.1));
    mesh(mergeAll(I), scanMaterial(on ? '#6b5138' : '#74502f', 'paint', 1.1, { roughness: 0.7, metalness: 0.55 }), 0, 0, 0, g); mesh(mergeAll(P), scanMaterial('#4d4a40', 'paint', 0.9, { roughness: 0.62, metalness: 0.6 }), 0, 0, 0, g);
    // The heart: a round window in front, and the wheel that turns while it drinks.
    const w = pivot(0, 1.22, 0.78, g), rim = [new THREE.TorusGeometry(0.46, 0.05, 8, 34)]; for (let i = 0; i < 5; i++) rim.push(placed(new THREE.CylinderGeometry(0.026, 0.034, 0.46, 6).translate(0, 0.23, 0), 0, 0, 0, 0, 0, i / 5 * TAU)); rim.push(placed(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 12), 0, 0, 0, Math.PI / 2)); mesh(mergeAll(rim), scanMaterial('#8a2f22', 'paint', 1.4, { roughness: 0.55, metalness: 0.4 }), 0, 0, 0, w);
    mesh(cyl(0.34, 0.34, 0.06, 24), on ? mat('#1a1f16', { rough: 0.3 }) : neon('#8dff4e'), 0, 1.22, 0.65, g).rotation.x = Math.PI / 2; if (!on) glow('#7dff4a', 3, 0, 1.2, 0.8, g, 0.7);
    if (on) for (let i = 0; i < 7; i++) { const a = i * 2.3; mesh(geo('pump-moss' + i % 2, () => { const q = lumpy(0.22, 0.35, 51 + i, 2); q.scale(1.3, 0.6, 1.3); return q; }), scanMaterial('#33481f', 'bark', 0.8, { roughness: 1 }), Math.cos(a) * 0.72, 0.32 + (i % 3) * 0.02, Math.sin(a) * 0.72, g); }
    w.userData.spin = on ? 0 : 1; const still = new THREE.Group(); still.userData.wheel = w; return on ? still : w;
  },
  'sun obelisk'(g, on) {
    const S = []; S.push(placed(sculpt(new THREE.BoxGeometry(1.7, 0.34, 1.7, 5, 1, 5), 0.03, 3, 61), 0, 0.15, 0), placed(sculpt(new THREE.BoxGeometry(1.25, 0.3, 1.25, 4, 1, 4), 0.03, 3, 62), 0, 0.46, 0)); const ob = new THREE.CylinderGeometry(0.30 * Math.SQRT1_2 * 1.42, 0.42 * Math.SQRT1_2 * 1.42, 2.5, 4, 8).toNonIndexed(); S.push(placed(ob, 0, 1.85, 0, 0, Math.PI / 4));
    mesh(mergeAll(S.map(q => q.index ? q.toNonIndexed() : q)), scanMaterial('#cfa468', 'stone', 2.4, { roughness: 0.93 }), 0, 0, 0, g);
    // Signs cut into every side: dark, until they fill with light.
    const G2 = [], rnd = seededRandom(9); for (let f = 0; f < 4; f++) for (let k = 0; k < 7; k++) { const y = 0.95 + k * 0.29, half = mix(0.292, 0.216, (y - 0.6) / 2.5), w = 0.1 + rnd() * 0.13, sh = rnd(), a = f * Math.PI / 2, o = (q, dx = 0, dy = 0) => G2.push(placed(q, Math.sin(a) * (half + 0.004) + Math.cos(a) * dx, y + dy, Math.cos(a) * (half + 0.004) - Math.sin(a) * dx, 0, a, 0)); if (sh < 0.3) { o(new THREE.TorusGeometry(0.062, 0.012, 4, 18)); o(new THREE.CircleGeometry(0.02, 8)); } else if (sh < 0.65) { o(new THREE.BoxGeometry(w, 0.022, 0.012), 0, 0.045); o(new THREE.BoxGeometry(w * 0.6, 0.022, 0.012), 0, -0.03); } else { o(new THREE.BoxGeometry(0.022, 0.15, 0.012), -0.05); o(new THREE.BoxGeometry(0.022, 0.09, 0.012), 0.04, -0.03); } }
    mesh(mergeAll(G2.map(q => q.index ? q.toNonIndexed() : q)), on ? neon('#ffd070') : mat('#6a4a28', { rough: 1 }), 0, 0, 0, g).castShadow = false;
    const c = pivot(0, 3.55, 0, g), B = [new THREE.TorusGeometry(0.44, 0.05, 8, 40), placed(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 36), 0, 0, 0, Math.PI / 2)]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.push(placed(new THREE.ConeGeometry(0.05, i % 2 ? 0.17 : 0.27, 5), Math.cos(a) * (0.56 + (i % 2 ? 0 : 0.05)), Math.sin(a) * (0.56 + (i % 2 ? 0 : 0.05)), 0, 0, 0, a - Math.PI / 2)); }
    mesh(mergeAll(B), scanMaterial(on ? '#ffc65a' : '#c08444', 'paint', 1.2, { roughness: 0.32, metalness: 0.45, emissive: on ? '#ff9a2a' : '#000000', emissiveIntensity: on ? 0.8 : 0 }), 0, 0, 0, c); mesh(cyl(0.035, 0.05, 0.5, 8), metalMat('#8a5a30', 0.5), 0, 3.12, 0, g); if (on) { for (const s of [-1, 1]) mesh(cyl(0.3, 0.3, 0.012, 32), neon('#ffe9a8'), 0, 0, s * 0.03, c).rotation.x = Math.PI / 2; glow('#ffd23a', 4, 0, 3.55, 0, g, 0.85); } return c;
  },
  'gate seal'(g, on) {
    const C = [], rnd = seededRandom(17); for (let i = 0; i < 5; i++) { // five claws of rock close over it like a hand
      const a = i / 5 * TAU + 0.3, k = 0.9 + rnd() * 0.25, pts = [[0.95, -0.2], [1.02, 0.6], [0.92, 1.4], [0.62, 2.15 * k], [0.22, 2.75 * k]].map(q => new THREE.Vector3(Math.cos(a) * q[0], q[1], Math.sin(a) * q[0])); C.push(sculpt(taper(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.24, 8), 22, 8, t => 1.25 - 1.12 * t), 0.07, 3.2, 70 + i)); }
    C.push(placed(lumpy(1.25, 0.22, 77, 3), 0, -0.1, 0, 0, 0, 0, 1, 0.3, 1)); mesh(mergeAll(C.map(q => q.index ? q.toNonIndexed() : q)), scanMaterial('#4b3f46', 'bark', 2.6, { roughness: 0.9 }), 0, 0, 0, g);
    const c = pivot(0, 1.42, 0, g);
    if (!on) { // a piece of the night behind the Gate, chained up with signs
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 22), new THREE.ShaderMaterial({ uniforms: { T: SC_TIME }, vertexShader: 'varying vec3 vN, vP, vV; void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: `uniform float T; varying vec3 vN, vP, vV; ${HZ_NOISE}
        void main() { vec3 p = normalize(vP); float a = atan(p.z, p.x), s = n2(vec2(a * 2.0 + p.y * 5.0 + T * 0.4, p.y * 4.0 - T * 0.25)), v = pow(1.0 - abs(s - 0.5) * 2.0, 5.0), f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.2); gl_FragColor = vec4(vec3(0.05, 0.01, 0.10) + vec3(0.62, 0.16, 0.95) * v * 1.2 + vec3(0.85, 0.35, 1.0) * f * 1.5, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` })); c.add(orb); hillLift(orb); const r = []; for (const [x, z] of [[1.2, 0.3], [-0.5, 1.1], [0.2, -0.8]]) r.push(placed(new THREE.TorusGeometry(0.6, 0.022, 5, 44), 0, 0, 0, x, 0, z)); mesh(mergeAll(r), scanMaterial('#8a6a4a', 'paint', 1, { roughness: 0.4, metalness: 0.8 }), 0, 0, 0, c); glow('#b04aff', 3.4, 0, 1.42, 0, g, 0.6);
    } else { const s = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.25 + rnd() * 0.55; s.push(placed(new THREE.TetrahedronGeometry(0.06 + rnd() * 0.09, 0), Math.cos(a) * d, (rnd() - 0.5) * 1.1, Math.sin(a) * d, rnd() * 3, rnd() * 3)); } mesh(mergeAll(s), mat('#2c1a3a', { rough: 0.15 }), 0, 0, 0, c); glow('#ff8a4a', 1.8, 0, 0.5, 0, g, 0.35); }
    return c;
  },
};
// A tube that gets thinner: k(t) along its length.
function taper(tube, segs, radial, k) {
  const p = tube.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3(), path = tube.parameters.path;
  for (let i = 0; i <= segs; i++) { path.getPointAt(i / segs, c); for (let j = 0; j <= radial; j++) { const q = i * (radial + 1) + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(k(i / segs)).add(c); p.setXYZ(q, v.x, v.y, v.z); } } tube.computeVertexNormals(); return tube;
}
// A shader of our own does not know the hills: put the thing at the true height each time it is drawn.
function hillLift(o) { const m = o.material; m.uniforms.uHill = HILL_UNIFORM; m.vertexShader = m.vertexShader.replace('void main() {', `${HILL_GLSL}\nvoid main() {`).replace('vec4 m = modelViewMatrix * vec4(position, 1.0);', 'vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(modelMatrix[3].xz); vec4 m = viewMatrix * w;'); }
function makePylon(what, active) {
  const g = new THREE.Group(), draw = PYLONS[what] || PYLONS['ice pylon'], c = draw(g, active); if (!c.parent && !c.userData.wheel) g.add(c); g.userData.crystal = c;
  if (what === 'toxic pump') g.userData.axis = 'z'; g.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial && !(o.material.isMeshBasicMaterial)) { o.castShadow = o.receiveShadow = true; } }); return g;
}
