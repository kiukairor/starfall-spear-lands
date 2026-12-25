// The root of the hanging quarter (4:13, the climb): eleven turns, each a layer of what lies under a street. Model: assets/earthroot.js, key "earth_root".
//   rootTurns(F)         puts foot, eleven turns and crown into F.scene; false if the model is not there (then js/root.js keeps its own core)
//   rootTurnsStep(F, dt) once a frame: fine near the climber, simple further off; candles
//   rootDrop(F, i)       stones and dust from turn i (0 to 10), with the stair that breaks behind you
//   rootTownStep(dt)     the whole root in the town, between the hole and the hanging quarter, in one piece and one call; builds itself, gone once it has been climbed
//   rootStand(F)         the lower turns with their stair, to stand somewhere else (the last cellar); a group, axis at 0, step at height 0 at angle 0; null without the model
const ROOT_K = { rock: 20, clay: 21, rubble: 22, ashlar: 23, brick: 24, tile: 25, woodv: 26, woodh: 27, iron: 28, glow: 29, void: 30, fibre: 31, wax: 32, glass: 33, water: 34 };
const ROOT_MATS = Object.fromEntries(Object.entries(ROOT_K).map(([k, v]) => ['root_' + k, [v, 0, 0, 0]]));
function rootMat(F, town) {
  const lite = F.rootLite = earthLite(), M = earthFormMarks('earth_root'), L = ['lamp_candles', 'lamp_door', 'lamp_window'].map(k => M[k] || [0, -99, 0]), lay = typeof EL !== 'undefined' && EL.u;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 0.12 }), U = F.rootU = { uRT: { value: 0 } }; m.userData.once = true; if (town) m.defines.NO_HILL = ''; /* its heights are the true ones */
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); if (lay) s.uniforms.uSt = EL.u.uSt;
    s.vertexShader = 'attribute vec4 aK; varying float vKd; varying vec3 vP, vN0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKd = aK.x; vP = position; vN0 = normal;');
    s.fragmentShader = (lite ? '#define LITE\n' : '') + (lay ? '#define LAY\nuniform highp sampler2DArray uSt;\n' : '') + `uniform float uRT; uniform mat3 normalMatrix; varying float vKd; varying vec3 vP, vN0; vec3 rN, rE; float rR;
      float s1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
      float s3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 q = (i.x + vec4(0, 1, 0, 1)) * 127.1 + (i.y + vec4(0, 0, 1, 1)) * 311.7, k = fract(sin(q + i.z * 74.7) * 43758.5), l = fract(sin(q + (i.z + 1.0) * 74.7) * 43758.5); vec2 m = mix(mix(k.xz, k.yw, f.x), mix(l.xz, l.yw, f.x), f.z); return mix(m.x, m.y, f.y); }
      vec4 crag(vec3 q) { vec3 i = floor(q - 0.5), C = i; float d1 = 9.0, d2 = 9.0; for (int k = 0; k < 8; k++) { vec3 c = i + vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)), r = c + 0.1 + 0.8 * vec3(s1(c), s1(c + 17.0), s1(c + 31.0)) - q; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; C = c; } else if (d < d2) d2 = d; } float e = smoothstep(0.0, 0.09, sqrt(d2) - sqrt(d1)); return vec4((vec3(s1(C + 5.0), s1(C + 9.0), s1(C + 13.0)) - 0.5) * e, e); }
      vec4 layer(vec2 q, vec2 dx, vec2 dy, float k) {
      #ifdef LAY
        return textureGrad(uSt, vec3(q, k), dx, dy);
      #else
        return vec4(0.5);
      #endif
      }
      vec3 bump(vec3 N, float h, float k) { vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, N), r2 = cross(N, sx); float d = dot(sx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2) * k; return normalize(abs(d) * N - g); }
      void rootLook(vec3 vc, float dc) {
        float kd = floor(vKd + 0.5), an = atan(vP.z, vP.x), rr = max(length(vP.xz), 0.5); vec3 N = normalize(vN0), p = vP, dx = dFdx(vP), dy = dFdy(vP), c = vc * vc, T = normalize(vec3(-vP.z, 0.0, vP.x)); rE = vec3(0.0); rR = 0.9; rN = N;
        vec2 q = vec2(an * 2.6, vP.y), qx = vec2(dot(dx, T) * 2.6 / rr, dx.y), qy = vec2(dot(dy, T) * 2.6 / rr, dy.y); /* the wall rolled flat */
        float g1 = s3(p * 2.1), g2 = s3(p * 9.3 + 4.0), run = smoothstep(0.46, 0.78, s3(vec3(q.x * 3.3, p.y * 0.42, 2.0)) * 0.7 + 0.3 * s3(vec3(q.x * 11.0, p.y * 0.9, 5.0))), up = max(N.y, 0.0), wet = 0.0, nr = smoothstep(16.0, 6.0, dc);
        if (kd < 21.5) { float clay = kd - 20.0, M = mix(2.9, 1.7, clay); vec3 b = pow(abs(N), vec3(5.0)); b /= b.x + b.y + b.z; vec3 sq = p / M, sx = dx / M, sy = dy / M; vec4 a1 = layer(sq.zy, sx.zy, sy.zy, 1.0), a2 = layer(sq.xz, sx.xz, sy.xz, 1.0), a3 = layer(sq.xy, sx.xy, sy.xy, 1.0), st = a1 * b.x + a2 * b.y + a3 * b.z;
          float bed = p.y + 0.22 * s3(p * 0.7 + 3.0) + 0.10 * p.x, sl = 0.6 * s3(vec3(p.x * 0.5, bed * 4.3, p.z * 0.5)) + 0.4 * s3(vec3(p.x * 1.7, bed * 13.0, p.z * 1.7)); c *= (0.60 + 0.72 * mix(sl, g1, 0.25)) * (0.42 + 1.15 * st.z); c = mix(c, c * vec3(1.24, 0.98, 0.74), smoothstep(0.42, 0.75, s3(vec3(p.x * 0.4, bed * 1.6, p.z * 0.4) + 11.0)) * 0.7); float vein = 1.0 - smoothstep(0.0, 0.03 + 0.05 * g2, abs(s3(p * vec3(0.8, 1.5, 0.8) + 0.4 * g1) - 0.5)); c = mix(c, vec3(0.19, 0.185, 0.17), 0.45 * vein * (1.0 - clay));
          rN = normalize(N + (vec3(0.0, a1.y * 2.0 - 1.0, a1.x * 2.0 - 1.0) * b.x + vec3(a2.x * 2.0 - 1.0, 0.0, a2.y * 2.0 - 1.0) * b.y + vec3(a3.xy * 2.0 - 1.0, 0.0) * b.z) * 1.5);
      #ifndef LITE
          vec3 wq = p * vec3(1.0, 1.35, 1.0) + 0.14 * vec3(s3(p * 1.3), s3(p * 1.3 + 7.0), s3(p * 1.3 + 13.0)) + 0.05 * vec3(s3(p * 7.0), s3(p * 7.0 + 7.0), s3(p * 7.0 + 13.0)); vec4 b1 = crag(wq / mix(0.78, 0.24, clay)); vec3 t = b1.xyz * 0.62; float sm = b1.w; if (nr > 0.02) { vec4 b2 = crag(wq / mix(0.27, 0.10, clay) + 5.3); t += b2.xyz * 0.6 * nr; sm *= mix(1.0, b2.w, 0.5 * nr); }
          rN = normalize(rN + t * (0.34 + 0.30 * nr) * (1.0 - 0.45 * clay)); if (clay > 0.5) { float pb = s3(p * 17.0); rN = bump(rN, (pb + 0.5 * s3(p * 39.0)) * 0.012 * nr, 1.0); c *= 0.72 + 0.5 * pb; } c *= mix(mix(0.80, 1.0, clay), 1.0, sm) * (0.92 + 0.3 * t.y);
      #endif
          wet = 0.35 + 0.65 * run; rR = 0.86; }
        else if (kd < 25.5) { float k = kd < 22.5 ? 6.0 : kd < 23.5 ? 2.0 : 5.0, m = kd < 22.5 ? 2.0 : kd < 23.5 ? 2.5 : kd < 24.5 ? 1.05 : 0.80; vec2 w = q; vec2 wx = qx, wy = qy; if (up > 0.7 || N.y < -0.7) { w = p.xz; wx = dx.xz; wy = dy.xz; } vec4 st = layer(w / m, wx / m, wy / m, k);
          float tl = kd > 24.5 ? 1.0 : 0.0, mort = kd > 23.5 ? smoothstep(0.42, 0.20, st.w) : 0.0; c *= (0.70 + 0.55 * g1) * (0.30 + 1.25 * st.z); vec3 sN = (T * (st.x * 2.0 - 1.0) + vec3(0.0, st.y * 2.0 - 1.0, 0.0)); rN = normalize(N + sN * mix(1.35, 0.55, tl));
          c = mix(c, vec3(0.055, 0.050, 0.042) * (0.6 + 0.8 * g2), mort * (0.55 + 0.35 * tl)); wet = 0.30 + 0.60 * run; rR = 0.84;
          if (tl > 0.5) { float gone = smoothstep(0.70, 0.735, mix(s3(vec3(floor(q / vec2(0.16, 0.057)) * vec2(0.45, 0.30), 3.0)), s1(vec3(floor(q / vec2(0.16, 0.057)), 3.0)), 0.30)); c = mix(c * (0.78 + 0.3 * step(0.5, g1)), vec3(0.115, 0.102, 0.085) * (0.6 + 0.8 * g2), gone); rN = normalize(mix(rN, bump(N, g2 * 0.02, 1.0), gone)); rR = mix(0.13 + 0.4 * mort, 0.9, gone); c = mix(c, c * vec3(0.62, 0.45, 0.27), 0.85 * smoothstep(0.36, 0.80, run * 0.8 + 0.4 * g2)); wet *= 0.4; }
          else if (kd > 23.5) { vec2 bq = floor(vec2(q.x / 0.21 + 0.5 * mod(floor(q.y / 0.075), 2.0), q.y / 0.075)); float gone = smoothstep(0.66, 0.70, s3(vec3(bq * vec2(0.42, 0.27), 6.0)) * 0.8 + 0.2 * s1(vec3(bq, 2.0))); c = mix(c, vec3(0.060, 0.050, 0.040) * (0.5 + 0.9 * g2), gone * 0.85); if (gone > 0.0) rN = normalize(mix(rN, bump(N, g2 * 0.03 + s3(p * 23.0) * 0.01, 1.0), gone)); c *= 1.0 - 0.45 * smoothstep(0.45, 0.75, s3(p * vec3(1.2, 0.7, 1.2) + 21.0)); }
          if (tl < 0.5) c = mix(c, vec3(0.030, 0.042, 0.018) * (0.6 + 0.8 * g2), 0.55 * smoothstep(0.50, 0.80, s3(p * 1.6 + 9.0) + 0.25 * up)); }
        else if (kd < 27.5) { vec3 w = kd < 26.5 ? vec3(an * rr * 34.0, p.y * 1.7, rr * 34.0) : vec3(p.y * 36.0, q.x * 1.7, rr * 30.0); float a = s3(w), b = s3(w * vec3(2.7, 1.9, 2.7) + 3.0), cr = smoothstep(0.80, 0.92, s3(w * vec3(1.3, 0.6, 1.3) + 9.0)); c *= (0.35 + 0.9 * a) * (0.75 + 0.5 * b) * (1.0 - 0.75 * cr); rN = bump(N, (a * 0.6 + b * 0.4 - cr) * 0.006 * nr, 1.0); wet = 0.45; rR = 0.7; }
        else if (kd < 28.5) { float a = s3(p * 38.0), b = s3(p * 11.0); c = mix(c, vec3(0.17, 0.060, 0.022) * (0.4 + a), smoothstep(0.42, 0.66, b * 0.6 + a * 0.4)); rN = bump(N, a * 0.0016 * nr, 1.0); rR = 0.45 + 0.4 * b; wet = 0.3; }
        else if (kd < 29.5) { float f = 0.88 + 0.12 * s3(vec3(uRT * 5.3, p.y * 3.0, 1.0)); float cu = s3(vec3(q.x * 21.0, p.y * 0.8, 3.0)); rE = c * vec3(1.9, 1.05, 0.42) * f * (0.55 + 0.75 * cu); c = vec3(0.0); }
        else if (kd < 30.5) { c *= 0.25; rR = 1.0; }
        else if (kd < 31.5) { float a = s3(vec3(q.x * 60.0, p.y * 9.0, rr * 60.0)); c *= 0.35 + 1.0 * a; rN = bump(N, a * 0.003 * nr, 1.0); wet = 0.25; }
        else if (kd < 32.5) { rR = 0.42; rE = c * vec3(0.9, 0.5, 0.2) * 0.12; }
        else if (kd < 33.5) { float rim = 1.0 - abs(dot(N, normalize(cameraPosition - vP))); c *= 0.5 + 0.7 * rim; rR = 0.10; }
        else { float a = s3(vec3(an * rr * 60.0, p.y * 1.4 + uRT * 6.5, 1.0)), b = s3(vec3(an * rr * 25.0, p.y * 3.0 + uRT * 6.1, 4.0)); float fl = step(0.05, abs(N.y - 1.0)); c *= mix(1.0, 0.25 + 1.2 * a * b, fl); rE = c * 0.10 * fl; rR = 0.06; }
        c = mix(c, c * 0.6, wet); if (kd < 28.5) rR = mix(rR, mix(0.60, 0.26, up), wet * smoothstep(0.30, 0.75, run * 0.7 + 0.4 * g1 + 0.5 * up)); if (kd < 24.5) { float ms = smoothstep(0.55, 0.9, N.y) * smoothstep(0.42, 0.62, g1); c = mix(c, vec3(0.034, 0.050, 0.014) * (0.6 + 0.9 * g2), 0.55 * ms); rR = mix(rR, 0.95, ms); }
        /* candles, a lantern, a window: their light on the stone round them */
        for (int i = 0; i < 3; i++) { vec3 lp = i == 0 ? vec3(${L[0].slice(0, 3).map(v => (+v).toFixed(3))}) : i == 1 ? vec3(${L[1].slice(0, 3).map(v => (+v).toFixed(3))}) : vec3(${L[2].slice(0, 3).map(v => (+v).toFixed(3))}); vec3 d = lp - vP; float l2 = dot(d, d); if (l2 > 12.0) continue; float f = 0.86 + 0.14 * s3(vec3(uRT * 4.1, float(i) * 7.0, 1.0)), w = max(1.0 - l2 / 12.0, 0.0); rE += c * vec3(1.0, 0.52, 0.19) * (1.9 * f * w * w / (0.05 + l2)) * (0.25 + 0.75 * max(dot(rN, d) / sqrt(l2), 0.0)); }
        diffuseOut = c;
      }\n`.replace('void rootLook(', 'vec3 diffuseOut;\n void rootLook(') + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n rootLook(vColor.rgb, length(vViewPosition)); diffuseColor.rgb = diffuseOut;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = rR;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normalMatrix * rN);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += rE;');
  }; m.customProgramCacheKey = () => 'root' + lite + !!lay + !!town; return m;
}
function rootTurns(F) {
  if (!earthFormRead('earth_root')) return false; const m = rootMat(F), T = F.turns = []; for (let i = 0; i < 13; i++) { const q = { u: i - 0.5, near: null, far: null }; for (const l of [0, 1]) { const g = earthForm('earth_root', i + l * 13, ROOT_MATS); if (!g) continue; const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = GFX.quality === 'high' && !l && i > 0 && i < 12; o.visible = l > 0; F.scene.add(o); q[l ? 'far' : 'near'] = o; } T.push(q); }
  rootTurnsStep(F, 0); return true;
}
// The level of the graphics can change while one stands there: all its pieces get a new material.
function rootRelook(F, L, town) { if (F.rootLite === earthLite()) return; const old = L[0].material, m = rootMat(F, town); for (const o of L) o.material = m; old.dispose(); }
function rootTurnsStep(F, dt) {
  rootRelook(F, F.turns.flatMap(q => [q.near, q.far])); const u = F.C ? F.C.u : 0, w = F.rootLite ? 1.3 : 2.6; F.rootU.uRT.value = (F.rootU.uRT.value + dt) % 600; for (const q of F.turns) { const n = Math.abs(q.u - u) < w; q.near.visible = n; q.far.visible = !n; }
  const B = F.rootBits; if (!B || !B.live) return; B.live = 0; for (let i = 0; i < B.n; i++) { const b = B.list[i]; if (!b || b.y < b.end) { ejM.makeTranslation(0, -300, 0); B.o.setMatrixAt(i, ejM); continue; } B.live++; b.t += dt; if (b.t > 0) { b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } ejM.compose(inA.set(b.x, b.y, b.z), ejQ.setFromEuler(ejE.set(b.t * b.w, b.t * b.w * 0.7, b.s * 9)), ejS.set(b.s, b.s * 0.7, b.s * 0.85)); B.o.setMatrixAt(i, ejM); } B.o.instanceMatrix.needsUpdate = true;
}
function rootDrop(F, i) {
  if (!F.turns || i < 0) return; let B = F.rootBits; if (!B) { const n = earthLite() ? 16 : 48; B = F.rootBits = { n, at: 0, list: [], live: 0, o: new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), stoneMat({ color: '#6a6258', deep: 0.5, fine: 2.2, wet: 0.4 }), n) }; B.o.frustumCulled = false; for (let k = 0; k < n; k++) { ejM.makeTranslation(0, -300, 0); B.o.setMatrixAt(k, ejM); } F.scene.add(B.o); }
  for (let k = 0; k < B.n / 3; k++) { const a = Math.random() * TAU, r = 2.7 + Math.random() * 0.7, v = 0.4 + Math.random() * 1.4, y = (i + a / TAU) * ROOT.rise + 2.4 + Math.random() * 1.2; B.list[B.at++ % B.n] = { x: Math.cos(a) * r, y, z: Math.sin(a) * r, vx: Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v, t: -Math.random() * 1.2, w: 2 + Math.random() * 5, s: 0.05 + 0.22 * Math.random() ** 3, end: y - 42 }; } B.live = 1;
}
const ROOT_TOWN = { x: 416.5, z: 548, o: null, of: null, t: 0 };
function rootTownStep(dt) {
  const T = ROOT_TOWN; if (!EC.root || !EQ.group) return; if (T.of !== EC.root) { if (!earthFormRead('earth_root')) return; T.of = EC.root; T.F = {}; const g = earthForm('earth_root', 26, ROOT_MATS); T.o = g && new THREE.Mesh(g, rootMat(T.F, true)); if (T.o) { T.o.position.set(T.x, earthY(430, 556), T.z); T.o.name = 'root'; T.o.receiveShadow = false; EC.root.add(T.o); const b = g.boundingSphere.center; b.y -= earthHigh(T.x + b.x, T.z + b.z); /* the test whether something is in the picture adds the height of the ground (js/world.js) */ } }
  const o = T.o; if (!o) return; const on = !EQ.down && EQ.sink < 0.001 && (earthProg().fin | 0) < 3 && dawnK() < 0.5; o.visible = on; if (!on) return; T.t = (T.t + dt) % 600; rootRelook(T.F, [o], true); T.F.rootU.uRT.value = T.t;
  const k = EQ.trem ? 1 + 2.2 * smoothK(EQ.trem.t, 0.6, 2) * (1 - smoothK(EQ.trem.t, EQ.trem.long - 2.4, EQ.trem.long)) : 1; o.rotation.set(0.0045 * k * Math.sin(T.t * 0.31), 0, 0.006 * k * Math.sin(T.t * 0.23 + 1)); // half a metre at the top
}
function rootStand(F) {
  if (!earthFormRead('earth_root')) return null; const m = rootMat(F), g = new THREE.Group(), all = []; for (let i = 0; i < 7; i++) { const q = earthForm('earth_root', i + (i > 4 || earthLite() && i > 2 ? 13 : 0), ROOT_MATS); if (q) { const o = new THREE.Mesh(q, m); o.receiveShadow = true; all.push(o); o.onBeforeRender = () => { F.rootU.uRT.value = G.time % 600; if (F.rootLite !== earthLite()) queueMicrotask(() => rootRelook(F, all)); /* not in the middle of a picture */ }; g.add(o); } }
  const n = 6 * ROOT.per, st = new THREE.InstancedMesh(stairStone(), stoneMat({ color: '#5f5a54', deep: 0.6, fine: 0.9, wet: 1, lay: 6, m: 1.9, tone: 0.9, relief: 1.3 }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(); for (let i = 0; i < n; i++) { const u = (i + 0.5) / ROOT.per, a = u * TAU, gone = ROOT.gaps.some(q => u > q[0] && u < q[1]); Q.setFromAxisAngle(U, -a); st.setMatrixAt(i, M.compose(V.set(Math.cos(a) * ROOT.r, gone ? -300 : u * ROOT.rise - 0.17, Math.sin(a) * ROOT.r), Q, S)); } st.frustumCulled = false; g.add(st); return g;
}
