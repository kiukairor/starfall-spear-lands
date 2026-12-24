// The breath of a dragon: white-hot at the mouth, orange in the middle, torn and dark at the edges, and it hangs in the air behind him
// when he flies. One draw call: a stream of puffs that face you and are eaten away from the edges inwards.
//   const b = makeBreath(); scene.add(b.m)
//   b.burn(on, dt, from, dir, length, width, vx, vy, vz)   every frame; the last flames burn out by themselves after on = false

function makeBreath(n = 40, life = 0.62) {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4), rnd = seededRandom(71); g.index = q.index; g.setAttribute('position', q.attributes.position);
  for (let i = 0; i < n; i++) seed.set([i / n, rnd(), rnd(), rnd()], i * 4);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const u = { T: { value: 0 }, L: { value: 1 }, W: { value: 1 }, on: { value: 0 }, off: { value: 0 }, P: { value: new THREE.Vector3() }, D: { value: new THREE.Vector3(0, 0, 1) }, V: { value: new THREE.Vector3() }, uHill: HILL_UNIFORM };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: HILL_GLSL + `attribute vec4 seed; uniform float T, L, W, on, off; uniform vec3 P, D, V; varying vec2 vQ, vS; varying float vK;
      void main() {
        float c = T / ${life.toFixed(2)} + seed.x, k = fract(c), age = k * ${life.toFixed(2)}, id = floor(c); vK = k; vQ = position.xy * 2.0; vS = vec2(fract(seed.y + id * 0.618), fract(seed.z + id * 0.381));
        float e = 1.0 - pow(1.0 - k, 1.8), an = 6.2832 * vS.x, r = sqrt(vS.y); vec3 a = normalize(cross(D, vec3(0.0, 1.0, 0.002))), b = cross(a, D);
        vec3 w = P + D * L * e + (a * cos(an) + b * sin(an)) * r * W * (0.06 + 0.8 * e) - V * age; w.y += L * 0.07 * k * k;
        float s = W * (0.45 + 1.75 * e) * (0.75 + 0.5 * seed.w) * smoothstep(0.0, 0.06, k); w.y = max(w.y, s * 0.22); w.y += hillY(w.xz);
        vec4 v = viewMatrix * vec4(w, 1.0); vec2 d = (viewMatrix * vec4(D, 0.0)).xy; float l = length(d); vec2 x = l > 0.05 ? d / l : vec2(1.0, 0.0);
        v.xy += (x * position.x * (1.0 + 1.3 * l * (1.0 - 0.6 * k)) + vec2(-x.y, x.x) * position.y) * s; gl_Position = projectionMatrix * v; if (age > on || age < off) gl_Position = vec4(0.0, 0.0, 9.0, 1.0);
      }`,
    fragmentShader: `uniform float T; varying vec2 vQ, vS; varying float vK; ${HZ_NOISE}
      void main() {
        float r = length(vQ); if (r > 1.0) discard; vec2 q = vQ * vec2(1.1, 1.7) + vS * 19.0; q += (n2(q * 2.1 + T * 1.3) - 0.5) * 0.55;
        float n = n2(q * 1.9 - vec2(T * 3.0, 0.0)) * 0.55 + n2(q * 4.3 - vec2(T * 5.0, 0.0)) * 0.3 + n2(q * 9.5 - vec2(T * 8.0, 0.0)) * 0.15, body = 1.0 - r * r, cut = mix(0.10, 0.60, vK), a = smoothstep(cut, cut + 0.2, n * body * 1.55);
        float heat = a * (1.35 - 1.25 * vK) * (0.35 + 0.9 * body * n * 1.5);
        vec3 c = mix(vec3(0.05, 0.012, 0.008), vec3(0.85, 0.11, 0.01), smoothstep(0.03, 0.26, heat)); c = mix(c, vec3(1.0, 0.42, 0.05) * 1.35, smoothstep(0.24, 0.52, heat)); c = mix(c, vec3(1.0, 0.86, 0.5) * 2.1, smoothstep(0.55, 0.95, heat));
        float o = a * (1.0 - smoothstep(0.82, 1.0, vK)); gl_FragColor = vec4(c * o * 0.8, o * mix(0.38, 0.72, vK));
      }` }));
  m.frustumCulled = false; m.castShadow = false; m.visible = false; m.material.userData.glow = true;
  let was = false; return { m, hide() { m.visible = false; was = false; u.on.value = 0; }, burn(on, dt, from, dir, len, wide, vx = 0, vy = 0, vz = 0) {
    if (on) { if (!was || u.off.value > 0) { was = true; u.on.value = 0; u.off.value = 0; } } else { if (!was) { m.visible = false; return; } if ((u.off.value += dt) > life) { was = false; m.visible = false; return; } }
    u.T.value = (u.T.value + dt) % 620; u.on.value += dt; m.visible = true; if (on) { u.P.value.copy(from); u.D.value.copy(dir).normalize(); u.L.value = len; u.W.value = wide; } u.V.value.set(vx, vy, vz);
  } };
}
