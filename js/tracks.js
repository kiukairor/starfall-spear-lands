// The tracks of the race engine (js/race.js), and the skins that dress them. A road is always the same ribbon of samples; a skin
// lays a surface on it, puts something at its edges, and builds what lies far away.
//
//   half: half the width · plan: the pieces (js/race.js) · foes: who else drives · rails: rails everywhere · soft: how fast beside the
//   road (0..1) and verge: how far out that goes; without soft and rails you can fall off · bank: how far the road leans in a bend
//   ground, dust, air, cam: what it sounds like, the colour behind the wheels, what flies past, where the camera sits
//   begin, step, view, finish, end: what only this track does

// ---------- Shapes used by several skins ----------

const vnH = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(vnH(i, j), vnH(i + 1, j), u), mix(vnH(i, j + 1), vnH(i + 1, j + 1), u), v); }
// The road as a real surface that takes light: cols points across, over metres beyond each edge, sinking by drop there.
// uv is in metres (across, along); rq is (-1..1 between the edges, metres along).
// tail: that many metres before the start, going down into the land, so that the first picture shows no cut edge.
function raceRoad(F, K, mt, { over = 0, drop = 0, cols = 2, lift = 0, tile = 1, tail = 0 } = {}) {
  const A = K.P[0], P = (tail ? [6, 5, 4, 3, 2, 1].map(i => { const d = i / 6 * tail, p = A.p.clone().addScaledVector(A.t, -d); p.y -= i * i * 0.05; return Object.assign({}, A, { p, s: A.s - d }); }) : []).concat(K.P), X = [], pos = [], nor = [], uv = [], rq = [], idx = []; for (let i = 0; i <= cols; i++) X.push(i / cols * 2 - 1); if (over) { X.unshift(-2); X.push(2); } const n = X.length;
  P.forEach((o, i) => { for (const q of X) { const out = Math.abs(q) > 1, x = out ? Math.sign(q) * (o.w + over) : q * o.w, y = out ? -drop : lift; pos.push(o.p.x + o.r.x * x + o.u.x * y, o.p.y + o.r.y * x + o.u.y * y, o.p.z + o.r.z * x + o.u.z * y); nor.push(o.u.x, o.u.y, o.u.z); uv.push(x / tile, o.s / tile); rq.push(x / o.w, o.s); } if (i && !o.gap && !P[i - 1].gap) for (let j = 1; j < n; j++) { const a = i * n + j; idx.push(a - n - 1, a - n, a - 1, a - n, a, a - 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('rq', new THREE.Float32BufferAttribute(rq, 2)); g.setIndex(idx);
  const o = new THREE.Mesh(g, mt); o.frustumCulled = false; o.receiveShadow = true; F.scene.add(o); return o;
}
// A material of the game with a few lines of its own for the paint of the road: they see rq and may change diffuseColor.
function roadPaint(mt, key, frag, uniforms = {}) {
  mt.onBeforeCompile = sh => { Object.assign(sh.uniforms, uniforms); sh.vertexShader = 'attribute vec2 rq; varying vec2 vRq;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRq = rq;'); sh.fragmentShader = `varying vec2 vRq; ${Object.keys(uniforms).map(k => `uniform float ${k};`).join(' ')} float rpH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float rpN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rpH(i), rpH(i + vec2(1.0, 0.0)), f.x), mix(rpH(i + vec2(0.0, 1.0)), rpH(i + vec2(1.0)), f.x), f.y); }\n` + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + frag); };
  mt.customProgramCacheKey = () => 'road-' + key; return mt;
}
// The land on both sides: a net of points that lies under the road and rises into whatever shape gives.
function raceLand(F, K, { cell = 7, pad = 260, sink = 0.5, blend = 34, shape, tint, mt }) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const S = K.P.filter((_, i) => i % 4 === 0); for (const o of S) { x0 = Math.min(x0, o.p.x); x1 = Math.max(x1, o.p.x); z0 = Math.min(z0, o.p.z); z1 = Math.max(z1, o.p.z); } x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = [], c = new THREE.Color(); let near = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cell, z = z0 + j * cell, a = j * (nx + 1) + i; let best = 1e12, bi = 0; const from = i ? Math.max(0, near - 14) : 0, to = i ? Math.min(S.length, near + 15) : S.length; for (let q = from; q < to; q++) { const p = S[q].p, d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = q; } } if (i % 6 === 0) for (let q = 0; q < S.length; q += 3) { const p = S[q].p, d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = q; } } near = bi; const o = S[bi], d = Math.sqrt(best), e = sstep(o.w + 1, o.w + blend, d), tilt = o.r.y * clamp((x - o.p.x) * o.r.x + (z - o.p.z) * o.r.z, -o.w - 6, o.w + 6) * (1 - sstep(o.w + 6, o.w + blend + 6, d)) - Math.abs(o.r.y) * 1.1, // it leans with the road
      y = o.p.y + tilt - sink - Math.min(1, Math.max(0, d - o.w) / 6) * sink + e * shape(x, z, d, o.s); pos.set([x, y, z], a * 3); uv.set([x, z], a * 2); tint(c, x, z, d - o.w, y - o.p.y); col.set([c.r, c.g, c.b], a * 3); if (i && j) idx.push(a - nx - 2, a - 1, a - nx - 1, a - nx - 1, a - 1, a); }
  F.landNet = { pos, x0, z0, cell, nx, nz }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, mt); o.frustumCulled = false; o.receiveShadow = true; F.scene.add(o); return o;
}
// The height of the land beside the road, for things that stand on it: read from the net of points.
const landUp = (F, x, z) => { const G2 = F.landNet, a = clamp((x - G2.x0) / G2.cell, 0, G2.nx - 0.001), b = clamp((z - G2.z0) / G2.cell, 0, G2.nz - 0.001), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, y = (p, q) => G2.pos[(q * (G2.nx + 1) + p) * 3 + 1]; return mix(mix(y(i, j), y(i + 1, j), f), mix(y(i, j + 1), y(i + 1, j + 1), f), g); };
function scatter(F, g, m, list, shadow = true) { // list: [x, y, z, size, turn, lean, tall]
  const im = new THREE.InstancedMesh(g, m, Math.max(1, list.length)); im.count = list.length; im.frustumCulled = false; im.castShadow = shadow; list.forEach(([x, y, z, k, r = 0, l = 0, t = 1], i) => { dummy.position.set(x, y, z); dummy.rotation.set(l, r, l * 0.6); dummy.scale.set(k, k * t, k); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); F.scene.add(im); return thinLater(F, im);
}
// Beside the road, side e, d metres beyond the edge, on the land.
const beside = (F, s, e, d) => { const o = F.K.P[clamp(Math.floor(s / RACE.step), 0, F.K.P.length - 1)], x = o.p.x + o.r.x * e * (o.w + d), z = o.p.z + o.r.z * e * (o.w + d); return [x, landUp(F, x, z), z]; };
const alongRoad = (K, gap, f, from = 20, to = K.len - 10) => { const out = []; let i = 0; for (let s = from; s < to; s += gap) { const o = K.P[Math.floor(s / RACE.step)]; if (o && !o.gap) f(out, o, s, i++); } return out; };
// Cloth that moves in the wind: the further from its pole (uv.x), the more.
function flutter(m, k = 0.22) { m.side = THREE.DoubleSide; m.onBeforeCompile = sh => { sh.uniforms.fT = SC_TIME; sh.vertexShader = 'uniform float fT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float ph = 0.0;\n#ifdef USE_INSTANCING\n ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.3;\n#endif\n transformed.z += sin(fT * 7.0 + uv.x * 5.0 + ph) * ${k.toFixed(2)} * uv.x; transformed.y += sin(fT * 4.3 + ph) * 0.05 * uv.x; }`); }; m.customProgramCacheKey = () => 'flutter' + k; return m; }
// A sky as a dome around the camera: three colours, a sun with a wide glow, and long thin clouds.
function skyDome({ top, mid, low, sun, dir, glowK = 1, cloud = 0.35, cloudColor = '#ffe6c8', star = 0 }) {
  const C = q => ({ value: new THREE.Color(q) }), o = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { T: SC_TIME, a: C(top), b: C(mid), c: C(low), s: C(sun), k: C(cloudColor), d: { value: new THREE.Vector3(...dir).normalize() }, g: { value: new THREE.Vector3(glowK, cloud, star) } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float T; uniform vec3 a, b, c, s, k, d, g; varying vec3 vD; ${HZ_NOISE}
      void main() { vec3 v = normalize(vD); float y = v.y, m = max(dot(v, d), 0.0); vec3 q = mix(c, b, smoothstep(-0.02, 0.16, y)); q = mix(q, a, smoothstep(0.10, 0.75, y));
        q += s * (pow(m, 900.0) * 14.0 + pow(m, 60.0) * 0.55 + pow(m, 7.0) * 0.30) * g.x; if (y > 0.01) { vec2 p = v.xz / (y + 0.13); float n = n2(p * vec2(1.4, 3.4) + T * 0.01) * 0.55 + n2(p * vec2(3.6, 8.0) + 4.0) * 0.3 + n2(p * 15.0) * 0.15; q = mix(q, k + s * pow(m, 5.0) * 0.8, smoothstep(0.50, 0.78, n) * g.y * smoothstep(0.0, 0.12, y)); }
        if (g.z > 0.0 && y > 0.0) { vec2 p = v.xz / (1.0 + y) * 90.0, i = floor(p); float r = h1(i); q += vec3(1.0, 0.95, 0.85) * step(0.965, r) * smoothstep(0.32, 0.05, length(fract(p) - 0.5)) * g.z * (0.6 + 0.4 * sin(T * 2.0 + r * 90.0)); }
        gl_FragColor = vec4(q, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` })); o.renderOrder = -10; o.frustumCulled = false; return o;
}
const lumpRock = (key, r, seed, sub = 2) => geo('race-rock-' + key, () => { const q = lumpy(r, 0.34, seed, sub); return q; });

// ---------- First Lane: the road of light through the cracks between the ages ----------

const PRISM_FRAG = `uniform float T, len, soft; varying vec2 vQ; varying vec3 vV; ${HZ_NOISE}
  vec3 age(float b, vec2 g) { // the land of one age, seen through the road like through deep water
    float n = n2(g * 0.045) * 0.6 + n2(g * 0.13 + 7.0) * 0.4, m = n2(g * 0.31 + 3.0);
    if (b < 0.5) { float v = pow(1.0 - abs(n2(g * 0.07) - 0.5) * 2.0, 9.0) + 0.6 * pow(1.0 - abs(n2(g * 0.17 + 5.0) - 0.5) * 2.0, 12.0); return vec3(0.20, 0.03, 0.02) * (0.6 + m) + vec3(1.7, 0.42, 0.08) * v; }
    if (b < 1.5) { float r = smoothstep(0.045, 0.01, abs(n - 0.5)); return mix(mix(vec3(0.01, 0.07, 0.03), vec3(0.07, 0.26, 0.06), m), vec3(0.20, 0.62, 0.50), r * 0.7); }
    if (b < 2.5) { float d = 0.5 + 0.5 * sin(g.y * 0.34 + g.x * 0.1 + n * 9.0); return mix(vec3(0.34, 0.14, 0.02), vec3(0.80, 0.44, 0.10), d * d); }
    if (b < 3.5) { vec2 c = floor(g * 0.55); float w = step(0.90, h1(c)) * smoothstep(0.45, 0.1, length(fract(g * 0.55) - 0.5)); return mix(vec3(0.03, 0.01, 0.12), vec3(0.13, 0.05, 0.36), n) + vec3(1.5, 0.95, 0.45) * w; }
    if (b < 4.5) { float c = pow(1.0 - abs(n2(g * 0.10 + 2.0) - 0.5) * 2.0, 14.0); return mix(vec3(0.02, 0.16, 0.32), vec3(0.16, 0.44, 0.66), n) + vec3(0.45, 0.6, 0.7) * c; }
    vec2 f = floor(g * vec2(0.09, 0.05)); float q = h1(f); return mix(mix(vec3(0.36, 0.10, 0.10), vec3(0.62, 0.28, 0.16), q), vec3(0.20, 0.26, 0.07), step(0.6, h1(f + 9.0))) * (0.7 + 0.4 * m) + vec3(0.14, 0.03, 0.09);
  }
  void main() {
    float b = (vQ.x * 0.5 + 0.5) * 6.0, id = clamp(floor(b), 0.0, 5.0), f = b - id, side = abs(vQ.x), fw = fwidth(b) + 0.002;
    vec3 v = normalize(vV); float dn = max(-v.z, 0.06); vec2 g = vec2(vQ.x * 8.4, vQ.y) + v.xy / dn * 26.0; g.y += T * 2.0;
    float far = smoothstep(0.05, 0.30, dn);
    vec3 L = vec3(0.0); // the light of the lane itself: far away the land melts into its colour
    if (id < 0.5) L = vec3(1.0, 0.16, 0.06); else if (id < 1.5) L = vec3(0.08, 0.62, 0.20); else if (id < 2.5) L = vec3(1.0, 0.52, 0.06); else if (id < 3.5) L = vec3(0.34, 0.12, 0.95); else if (id < 4.5) L = vec3(0.08, 0.58, 0.98); else L = vec3(1.0, 0.24, 0.42);
    vec3 c = mix(L * 0.62, age(id, g) * 0.95 + L * 0.10, far);
    float seam = min(f, 1.0 - f); c += vec3(1.0, 0.96, 0.9) * (smoothstep(fw * 1.6 + 0.018, 0.0, seam) * 0.42 + exp(-seam * 26.0) * 0.10);
    float rung = abs(fract(vQ.y / 12.0 + abs(vQ.x) * 0.16) - 0.5) * 12.0; c += L * smoothstep(0.32, 0.05, rung) * 0.42; // so that you feel the speed
    float shine = pow(1.0 - dn, 5.0); c += mix(L, vec3(1.0), 0.4) * shine * 0.22 + L * 0.12 * n2(vec2(vQ.x * 40.0, vQ.y * 0.6 - T * 3.0));
    c += vec3(1.0, 0.93, 0.86) * (smoothstep(0.968, 0.992, side) * 1.5 + exp(-(1.0 - side) * 30.0) * 0.5);
    float a = soft > 0.5 ? smoothstep(0.0, 0.03, vQ.y / len) * smoothstep(1.0, 0.45, vQ.y / len) * 0.94 : 1.0;
    gl_FragColor = vec4(c * a, a);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`;
function prismRibbon(P, half, len, soft) {
  const pos = [], q = [], R = [], Tn = [], U = [], idx = [];
  P.forEach((o, i) => { for (const e of [-1, 1]) { pos.push(o.p.x + o.r.x * e * half, o.p.y + o.r.y * e * half, o.p.z + o.r.z * e * half); q.push(e, o.s); R.push(o.r.x, o.r.y, o.r.z); Tn.push(o.t.x, o.t.y, o.t.z); U.push(o.u.x, o.u.y, o.u.z); } if (i && !o.gap && !P[i - 1].gap) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
  const g = new THREE.BufferGeometry(); for (const [n, a, z] of [['position', pos, 3], ['q', q, 2], ['r3', R, 3], ['t3', Tn, 3], ['u3', U, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, z)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: !!soft, depthWrite: !soft, extensions: { derivatives: true }, uniforms: { T: SC_TIME, len: { value: len }, soft: { value: soft ? 1 : 0 } },
    vertexShader: 'attribute vec2 q; attribute vec3 r3, t3, u3; varying vec2 vQ; varying vec3 vV; void main() { vQ = q; vec4 w = modelMatrix * vec4(position, 1.0); vec3 d = w.xyz - cameraPosition; mat3 M = mat3(modelMatrix); vV = vec3(dot(d, M * r3), dot(d, M * t3), dot(d, M * u3)); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: PRISM_FRAG });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
function prismTrim(F, K) {
  const pos = [], col = [], idx = [], c = new THREE.Color(), strip = (e, y0, y1, out, hue) => { K.P.forEach((o, i) => { const on = !o.gap && (hue !== 'rail' || o.rail); for (const y of [y0, y1]) { const w = 8.4 + out; pos.push(o.p.x + o.r.x * e * w + o.u.x * y, o.p.y + o.r.y * e * w + o.u.y * y, o.p.z + o.r.z * e * w + o.u.z * y); c.set(hue === 'rail' ? '#ffd9b0' : hue).multiplyScalar(hue === 'rail' ? 1.5 : y === y0 ? 0.3 : 1.1); col.push(c.r, c.g, c.b); } const p = K.P[i - 1]; if (i && on && !p.gap && (hue !== 'rail' || p.rail)) { const k = pos.length / 3 - 4; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }); };
  for (const e of [-1, 1]) { strip(e, -0.75, 0.02, 0.02, e < 0 ? '#ff5a3a' : '#ff9ab8'); strip(e, 0.62, 0.8, 0.25, 'rail'); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; F.scene.add(m);
  const posts = []; K.P.forEach((o, i) => { if (o.rail && i % 4 === 0) for (const e of [-1, 1]) posts.push([o, e, 8.4 + 0.25, 0]); });
  putAlong(F, geo('prism-post', () => new THREE.BoxGeometry(0.1, 1.3, 0.1)), metalMat('#4a4c58', 0.5), posts, 0.12);
  const A = ['verdant', 'kesh', 'nocturne', 'glacius', 'haven'], lamps = A.map(() => []); let n = 0; for (let s = 30; s < K.len - 40; s += 34) { const o = K.P[Math.floor(s / RACE.step)]; if (o.gap) continue; const e = n % 2 ? 1 : -1; lamps[n % 5].push([o, e, 8.4 + 0.85, e > 0 ? Math.PI : 0]); n++; }
  A.forEach((w, i) => { const d = DECOR_DEFS[w === 'haven' ? 'neon_lamp' : kitDef('neon_lamp', w)]; for (const q of d.parts) putAlong(F, q.geometry, q.material, lamps[i], 0, 1.5); });
  // Whatever else fell through: islands of every age, turning slowly.
  const rnd = seededRandom(31), isle = []; for (let s = 60; s < K.len; s += 62) { const o = K.P[Math.floor(s / RACE.step)], e = rnd() < 0.5 ? -1 : 1, d = 26 + rnd() * 46, up = -16 + rnd() * 30; isle.push({ x: o.p.x + o.r.x * e * d, y: o.p.y + up, z: o.p.z + o.r.z * e * d, r: rnd() * TAU, z0: 0.6 + rnd() * 0.9 }); }
  const rock = new THREE.InstancedMesh(geo('prism-isle', () => { const q = lumpy(4, 0.32, 61, 3), a = q.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0.5) a.setY(i, 0.5 + (a.getY(i) - 0.5) * 0.12); else a.setY(i, a.getY(i) * 1.5); q.computeVertexNormals(); return q; }), scanMaterial('#8a7a70', 'stone', 3, { roughness: 0.95 }), isle.length); rock.frustumCulled = false; F.scene.add(rock);
  const M = isle.map((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, q.r, 0); dummy.scale.setScalar(q.z0); dummy.updateMatrix(); rock.setMatrixAt(i, dummy.matrix); return dummy.matrix.clone(); });
  const kinds = ['tree', 'snowpine', 'palm', 'obelisk', 'deadtree', 'tombstone', 'mushroom_giant', 'arch'].filter(k => DECOR_DEFS[k]), lift = new THREE.Matrix4().makeTranslation(0, 0.75, 0);
  kinds.forEach((k, j) => { const list = M.filter((_, i) => i % kinds.length === j).map(q => q.clone().multiply(lift)); if (list.length) for (const [g2, m2] of treeOr(k)) { const im = new THREE.InstancedMesh(g2, m2, list.length); list.forEach((q, i) => im.setMatrixAt(i, q)); if (im.material.color) im.setColorAt && 0; im.frustumCulled = false; F.scene.add(im); } });
}
function treeOr(kind) { // the good trees where there are any
  const S = TREE_SETS.find(q => q.kind === kind && TREE_LIB[q.glb]); if (S) { const l = TREE_LIB[S.glb]; return [[l[`${S.name}_${Object.keys(S.shapes)[0]}_1`], l.material]]; }
  return DECOR_DEFS[kind].parts.filter(p => !p.inst).map(p => [p.geometry, p.material]);
}

function dressPrism(F, K) {
  const s = F.scene, L = lookOf(PLANET_BY_ID.glacius); s.add(new THREE.HemisphereLight('#c8d4ff', '#8a5a78', 1.5)); F.sky = flightSky(L); s.add(F.sky);
  F.ribbon = prismRibbon(K.P, 8.4, K.len, false); s.add(F.ribbon); prismTrim(F, K);
  // The world you leave behind you, and the one ahead at the end of the road.
  const globe = (pl, at, r) => { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: planetTexture(PLANET_BY_ID[pl]), roughness: 0.9 })), limb(r * 1.1, PLANET_BY_ID[pl].sky.top, true)); q.position.copy(at); s.add(q); return q; }, a0 = roadAt(K, 0), end = K.P[K.P.length - 1];
  globe('haven', a0.p.clone().addScaledVector(a0.t, -900).add(new THREE.Vector3(60, -120, 0)), 300); globe('glacius', end.p.clone().addScaledVector(end.t, 1500).add(new THREE.Vector3(0, 90, 0)), 420);
  const m = crackMesh('haven', 1.45, false), u = m.material.uniforms; m.scale.setScalar(13); m.position.copy(end.p).addScaledVector(end.t, 26); m.position.y += 13 * 0.62; m.lookAt(TK.a.copy(m.position).sub(end.t)); u.W.value = 1.5; const az = Math.atan2(end.t.x, end.t.z); u.az0.value = az - CRACK_VIEW.haven[5]; panoOf(CRACK_VIEW.haven[4], t => { u.pano.value = t; u.ready.value = 1; }); m.frustumCulled = false; s.add(m); glow('#ffe8d8', 60, m.position.x, m.position.y, m.position.z, s, 0.4);
  // Under every gap lies a whole other age.
  let n = 0; K.P.forEach((o, i) => { if (o.gap && !K.P[i - 1].gap) { const q = roadAt(K, o.s + (o.gl - o.s) / 2, newFrame()), id = [1, 2, 3][n++ % 3], w = new THREE.Mesh(new THREE.CircleGeometry(150, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { T: SC_TIME }, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: PRISM_FRAG.slice(PRISM_FRAG.indexOf('vec3 age(')).replace(/^/, `uniform float T; varying vec2 vP; ${HZ_NOISE}\n`).split('void main()')[0] + `void main() { float r = length(vP) / 150.0, w = r + (n2(vec2(atan(vP.y, vP.x) * 4.0, T * 0.2)) - 0.5) * 0.12; vec3 c = age(${id}.0, vP * 0.8) * 1.1 + vec3(1.0, 0.7, 0.75) * exp(-abs(w - 0.9) * 40.0) * 1.6; gl_FragColor = vec4(c, smoothstep(0.93, 0.88, w) + exp(-abs(w - 0.9) * 30.0)); }` })); w.position.copy(q.p); w.position.y -= 58; s.add(w); } });
}

// ---------- Tobi's three robots ----------

function robotDriver(name, color, tin = metalMat) {
  const g = new THREE.Group(), body = tin(color, 0.45), dark = tin('#33363f', 0.5);
  mesh(cyl(0.23, 0.27, 0.5, 14), body, 0, 0.72, -0.2, g); mesh(cyl(0.05, 0.05, 0.16, 8), dark, 0, 1.03, -0.2, g);
  const h = pivot(0, 1.24, -0.18, g); if (name === 'Bolt') { mesh(box(0.42, 0.32, 0.34), body, 0, 0, 0, h); mesh(cyl(0.012, 0.012, 0.26, 5), dark, 0.12, 0.28, 0, h); mesh(sphere(0.045, 8, 6), neon('#ffcf5a'), 0.12, 0.42, 0, h); } else if (name === 'Nut') { mesh(cyl(0.25, 0.25, 0.3, 6), body, 0, 0, 0, h); } else { mesh(sphere(0.24, 16, 12), body, 0, 0, 0, h); const cap = mesh(cyl(0.2, 0.25, 0.1, 14), mat('#7a5a3c', { rough: 0.95 }), 0, 0.17, 0, h); cap.rotation.x = 0.12; mesh(box(0.3, 0.025, 0.16), mat('#7a5a3c', { rough: 0.95 }), 0, 0.14, 0.24, h); }
  for (const s of [-1, 1]) { mesh(sphere(0.055, 10, 8), neon(name === 'Gerald' ? '#ffe9b8' : '#dff6ff'), s * 0.1, 0.03, name === 'Nut' ? 0.22 : 0.19, h); const a = mesh(cyl(0.035, 0.035, 0.56, 6), dark, s * 0.24, 0.78, 0.08, g); a.rotation.x = 1.25; }
  g.userData.head = h; return g;
}
const oneUse = m => { m.userData.once = true; return m; }; // a picture painted for one race: endRace gives it back
function namePlate(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#f6efe0'; x.fillRect(0, 0, 256, 64); x.fillStyle = color; x.fillRect(0, 54, 256, 10); x.fillStyle = '#2a2622'; x.font = '700 42px sans-serif'; x.textAlign = 'center'; x.fillText(text.toUpperCase(), 128, 43);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(geo('name-plate', () => new THREE.PlaneGeometry(1.05, 0.26)), oneUse(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.25 }))); m.position.set(0, 0.72, -1.2); m.rotation.y = Math.PI; return m;
}


// ---------- The tracks ----------

const ROBOTS = { bolt: ['Bolt', '#e8b830', 40.4], nut: ['Nut', '#58a848', 39.4], gerald: ['Gerald', '#5a88b8', 37.6] };
const robotFoe = (id, ride) => { const [name, color, base] = ROBOTS[id]; return { id, name, color, base, weave: id === 'nut', make: () => { const g = ride === 'toy' ? makeToyKart(color) : makeKartModel(color), d = robotDriver(name, color); g.add(d); if (ride !== 'toy') g.add(namePlate(name, color)); g.userData.head = d.userData.head; return g; }, act: robotAct, onPass: id === 'gerald' ? F => sayOnce(F, 'g2', ['tobi', 'You passed Gerald. He is waving. He waves at everybody.']) : null, onHit: id === 'gerald' ? F => sayOnce(F, 'g', ['tobi', 'Do not hit Gerald! He is doing his best!']) : null }; };
function robotAct(F, r) { const h = r.d.head; if (!h) return; h.rotation.y = r.spin > 0 ? F.t * 14 : clamp((F.x - r.x) * 0.06 * Math.sign(F.s - r.s || 1), -0.7, 0.7) + Math.sin(F.t * 2 + r.ph) * 0.14; }

const TRACKS = {
  first: { title: 'First Lane', ride: 'kart', half: 8.4, high: 0, dress: dressPrism, shade: false, ground: 'glass', foes: [robotFoe('bolt'), robotFoe('nut'), robotFoe('gerald')], cam: { back: 6.6, up: 2.7 }, plan: [
  [150, 0, 2, 'r'], [170, 48, -4, 'r'], [130, 0, 5, 'c'], [150, -55, 0, 'r'], [70, 0, 9, ''], [44, 0, 0, 'g'], [150, 0, -9, 'c'], [190, 70, -3, 'r'], [120, -28, 4, ''], [150, -60, 0, ''], [60, 0, 8, 'c'],
  [52, 0, 0, 'g'], [150, 18, -8, ''], [120, 40, 6, 'r'], [110, -46, 6, 'r'], [110, 46, -4, ''], [160, 0, -12, 'c'], [80, 0, 12, ''], [58, 0, 0, 'g'], [170, -72, -6, 'r'], [140, 30, 0, ''], [130, 40, 4, 'c'], [200, -20, 3, 'r'], [170, 0, 0, 'r'],
  ] },
};
