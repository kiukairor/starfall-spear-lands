// The Prism Run: the cracks between the ages have joined end to end, and you can drive on them. Six lanes of colour side by side,
// and under each one the land of that age slides past. First Lane goes from Haven to Glacius, or the other way round.
// It runs in the place of a flight (G.flight with road: true): same pause, same radio, its own picture and its own rules.

const PRISM = { half: 8.4, step: 2, cruise: 40, boost: 57, g: 22, stones: 3, title: 'First Lane', prize: 300 };
// length in metres, turn to the right in degrees, climb in degrees, what is special: r = rails on both sides, g = no road at all, c = a crate with a stone
const PRISM_PLAN = [
  [150, 0, 2, 'r'], [170, 48, -4, 'r'], [130, 0, 5, 'c'], [150, -55, 0, 'r'], [70, 0, 9, ''], [44, 0, 0, 'g'], [150, 0, -9, 'c'], [190, 70, -3, 'r'], [120, -28, 4, ''], [150, -60, 0, ''], [60, 0, 8, 'c'],
  [52, 0, 0, 'g'], [150, 18, -8, ''], [120, 40, 6, 'r'], [110, -46, 6, 'r'], [110, 46, -4, ''], [160, 0, -12, 'c'], [80, 0, 12, ''], [58, 0, 0, 'g'], [170, -72, -6, 'r'], [140, 30, 0, ''], [130, 40, 4, 'c'], [200, -20, 3, 'r'], [170, 0, 0, 'r'],
];
const RIVALS = [['Bolt', '#e8b830', 40.4, 3], ['Nut', '#58a848', 39.4, -3], ['Gerald', '#5a88b8', 37.6, 6]];
const prismState = () => G.prog.road || (G.prog.road = { runs: 0, wins: 0, told: 0, fell: 0 });
const kartPaint = () => (prismState().wins ? '#6fc4e8' : null);

// ---------- The road itself ----------

function prismTrack() {
  const D = PRISM.step, P = [], p = new THREE.Vector3(), v = new THREE.Vector3(); let yaw = 0, pitch = 0, k = 0, climb = 0, s = 0; const crates = [];
  for (const [len, turn, up, f] of PRISM_PLAN) {
    const want = turn * Math.PI / 180 / len, n = Math.round(len / D); if (f === 'c') crates.push(s + len * 0.6);
    for (let i = 0; i < n; i++) {
      k += (want * 1.12 - k) * 0.07; climb += (up * Math.PI / 180 - climb) * 0.05; yaw -= k * D; pitch = climb;
      const T = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), R0 = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)), b = clamp(k * 21, -0.34, 0.34);
      const U0 = v.crossVectors(R0, T).normalize().clone(); if (U0.y < 0) U0.negate();
      P.push({ s, p: p.clone(), t: T, r: R0.clone().multiplyScalar(Math.cos(b)).addScaledVector(U0, -Math.sin(b)), u: U0.clone().multiplyScalar(Math.cos(b)).addScaledVector(R0, Math.sin(b)), k, gap: f === 'g', rail: f === 'r', gl: f === 'g' ? s + (n - i) * D : 0 });
      p.addScaledVector(T, D); s += D;
    }
  }
  return { P, len: s, crates };
}
const PF = { p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), k: 0 };
function roadAt(K, s, out = PF) { // the frame at a distance s along the road
  const P = K.P, q = clamp(s / PRISM.step, 0, P.length - 1.001), i = Math.floor(q), f = q - i, a = P[i], b = P[i + 1];
  for (const c of ['p', 't', 'r', 'u']) out[c].lerpVectors(a[c], b[c], f); if (s < 0) out.p.addScaledVector(a.t, s); if (s > K.len) out.p.addScaledVector(b.t, s - K.len);
  out.k = a.k; out.gap = a.gap; out.rail = a.rail; out.gl = a.gl; return out;
}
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
    vec3 v = normalize(vV); float dn = max(-v.z, 0.06); vec2 g = vec2(vQ.x * ${PRISM.half.toFixed(1)}, vQ.y) + v.xy / dn * 26.0; g.y += T * 2.0;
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
// Kerbs, rails and the lamps of every age that somebody has put up along the way.
function prismTrim(F, K) {
  const pos = [], col = [], idx = [], c = new THREE.Color(), strip = (e, y0, y1, out, hue) => { K.P.forEach((o, i) => { const on = !o.gap && (hue !== 'rail' || o.rail); for (const y of [y0, y1]) { const w = PRISM.half + out; pos.push(o.p.x + o.r.x * e * w + o.u.x * y, o.p.y + o.r.y * e * w + o.u.y * y, o.p.z + o.r.z * e * w + o.u.z * y); c.set(hue === 'rail' ? '#ffd9b0' : hue).multiplyScalar(hue === 'rail' ? 1.5 : y === y0 ? 0.3 : 1.1); col.push(c.r, c.g, c.b); } const p = K.P[i - 1]; if (i && on && !p.gap && (hue !== 'rail' || p.rail)) { const k = pos.length / 3 - 4; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }); };
  for (const e of [-1, 1]) { strip(e, -0.75, 0.02, 0.02, e < 0 ? '#ff5a3a' : '#ff9ab8'); strip(e, 0.62, 0.8, 0.25, 'rail'); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; F.scene.add(m);
  const posts = []; K.P.forEach((o, i) => { if (o.rail && i % 4 === 0) for (const e of [-1, 1]) posts.push([o, e, PRISM.half + 0.25, 0]); });
  putAlong(F, geo('prism-post', () => new THREE.BoxGeometry(0.1, 1.3, 0.1)), metalMat('#4a4c58', 0.5), posts, 0.12);
  const A = ['verdant', 'kesh', 'nocturne', 'glacius', 'haven'], lamps = A.map(() => []); let n = 0; for (let s = 30; s < K.len - 40; s += 34) { const o = K.P[Math.floor(s / PRISM.step)]; if (o.gap) continue; const e = n % 2 ? 1 : -1; lamps[n % 5].push([o, e, PRISM.half + 0.85, e > 0 ? Math.PI : 0]); n++; }
  A.forEach((w, i) => { const d = DECOR_DEFS[w === 'haven' ? 'neon_lamp' : kitDef('neon_lamp', w)]; for (const q of d.parts) putAlong(F, q.geometry, q.material, lamps[i], 0, 1.5); });
  // Whatever else fell through: islands of every age, turning slowly.
  const rnd = seededRandom(31), isle = []; for (let s = 60; s < K.len; s += 62) { const o = K.P[Math.floor(s / PRISM.step)], e = rnd() < 0.5 ? -1 : 1, d = 26 + rnd() * 46, up = -16 + rnd() * 30; isle.push({ x: o.p.x + o.r.x * e * d, y: o.p.y + up, z: o.p.z + o.r.z * e * d, r: rnd() * TAU, z0: 0.6 + rnd() * 0.9 }); }
  const rock = new THREE.InstancedMesh(geo('prism-isle', () => { const q = lumpy(4, 0.32, 61, 3), a = q.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0.5) a.setY(i, 0.5 + (a.getY(i) - 0.5) * 0.12); else a.setY(i, a.getY(i) * 1.5); q.computeVertexNormals(); return q; }), scanMaterial('#8a7a70', 'stone', 3, { roughness: 0.95 }), isle.length); rock.frustumCulled = false; F.scene.add(rock);
  const M = isle.map((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, q.r, 0); dummy.scale.setScalar(q.z0); dummy.updateMatrix(); rock.setMatrixAt(i, dummy.matrix); return dummy.matrix.clone(); });
  const kinds = ['tree', 'snowpine', 'palm', 'obelisk', 'deadtree', 'tombstone', 'mushroom_giant', 'arch'].filter(k => DECOR_DEFS[k]), lift = new THREE.Matrix4().makeTranslation(0, 0.75, 0);
  kinds.forEach((k, j) => { const list = M.filter((_, i) => i % kinds.length === j).map(q => q.clone().multiply(lift)); if (list.length) for (const [g2, m2] of treeOr(k)) { const im = new THREE.InstancedMesh(g2, m2, list.length); list.forEach((q, i) => im.setMatrixAt(i, q)); if (im.material.color) im.setColorAt && 0; im.frustumCulled = false; F.scene.add(im); } });
}
function treeOr(kind) { // the good trees where there are any
  const S = TREE_SETS.find(q => q.kind === kind && TREE_LIB[q.glb]); if (S) { const l = TREE_LIB[S.glb]; return [[l[`${S.name}_${Object.keys(S.shapes)[0]}_1`], l.material]]; }
  return DECOR_DEFS[kind].parts.filter(p => !p.inst).map(p => [p.geometry, p.material]);
}
const PB = new THREE.Matrix4(), PV = new THREE.Vector3();
function putAlong(F, g, m, list, y, size = 1) {
  if (!list.length) return; const im = new THREE.InstancedMesh(g, m, list.length); im.frustumCulled = false;
  list.forEach(([o, e, w, turn], i) => { PB.makeBasis(PV.copy(o.r).negate().clone(), o.u, o.t); PB.setPosition(o.p.x + o.r.x * e * w + o.u.x * y, o.p.y + o.r.y * e * w + o.u.y * y, o.p.z + o.r.z * e * w + o.u.z * y); if (turn) PB.multiply(sm1.makeRotationY(turn)); if (size !== 1) PB.scale(PV.setScalar(size)); im.setMatrixAt(i, PB); }); F.scene.add(im);
}

// ---------- The karts ----------

function robotDriver(name, color) {
  const g = new THREE.Group(), body = metalMat(color, 0.45), dark = metalMat('#33363f', 0.5);
  mesh(cyl(0.23, 0.27, 0.5, 14), body, 0, 0.72, -0.2, g); mesh(cyl(0.05, 0.05, 0.16, 8), dark, 0, 1.03, -0.2, g);
  const h = pivot(0, 1.24, -0.18, g); if (name === 'Bolt') { mesh(box(0.42, 0.32, 0.34), body, 0, 0, 0, h); mesh(cyl(0.012, 0.012, 0.26, 5), dark, 0.12, 0.28, 0, h); mesh(sphere(0.045, 8, 6), neon('#ffcf5a'), 0.12, 0.42, 0, h); } else if (name === 'Nut') { mesh(cyl(0.25, 0.25, 0.3, 6), body, 0, 0, 0, h); } else { mesh(sphere(0.24, 16, 12), body, 0, 0, 0, h); const cap = mesh(cyl(0.2, 0.25, 0.1, 14), mat('#7a5a3c', { rough: 0.95 }), 0, 0.17, 0, h); cap.rotation.x = 0.12; mesh(box(0.3, 0.025, 0.16), mat('#7a5a3c', { rough: 0.95 }), 0, 0.14, 0.24, h); }
  for (const s of [-1, 1]) { mesh(sphere(0.055, 10, 8), neon(name === 'Gerald' ? '#ffe9b8' : '#dff6ff'), s * 0.1, 0.03, name === 'Nut' ? 0.22 : 0.19, h); const a = mesh(cyl(0.035, 0.035, 0.56, 6), dark, s * 0.24, 0.78, 0.08, g); a.rotation.x = 1.25; }
  g.userData.head = h; return g;
}
function namePlate(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#f6efe0'; x.fillRect(0, 0, 256, 64); x.fillStyle = color; x.fillRect(0, 54, 256, 10); x.fillStyle = '#2a2622'; x.font = '700 42px sans-serif'; x.textAlign = 'center'; x.fillText(text.toUpperCase(), 128, 43);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.26), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.25 })); m.position.set(0, 0.72, -1.2); m.rotation.y = Math.PI; return m;
}

// ---------- The run ----------

function startPrism(to) {
  const from = G.planet.id, st = prismState(); SK.told = 1; if (G.kart) exitKart('time');
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.3, 4000), K = prismTrack(), L = lookOf(PLANET_BY_ID[to]);
  s.environment = R.scene.environment; s.add(new THREE.HemisphereLight('#c8d4ff', '#8a5a78', 1.5)); const sun = new THREE.DirectionalLight('#fff0dc', 2.8); sun.position.set(-420, 260, 90); s.add(sun);
  const F = { road: true, scene: s, camera: cam, sun, K, to: PLANET_BY_ID[to], s: 0, x: -3, v: 0, h: 0, y: 0, vy: 0, air: false, boostT: 0, drift: 0, stones: PRISM.stones, ticks: 0, pot: 0, t: 0, go: 0, fallT: 0, shake: 0, place: 4, done: false, shots: [], spin: 0, talk: { queue: [], t: 0.6, line: null, age: 0, n: 0, text: '' }, over: 0, onArrive: null, sky: flightSky(L), hits: 0 };
  s.add(F.sky); G.flight = F; HILL.fill(0); hideScreen('hud');
  F.ribbon = prismRibbon(K.P, PRISM.half, K.len, false); s.add(F.ribbon); prismTrim(F, K);
  // The world you leave behind you, and the one ahead at the end of the road.
  const globe = (pl, at, r) => { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: planetTexture(PLANET_BY_ID[pl]), roughness: 0.9 })), limb(r * 1.1, PLANET_BY_ID[pl].sky.top, true)); q.position.copy(at); s.add(q); return q; }, a0 = roadAt(K, 0), end = K.P[K.P.length - 1];
  F.globes = [globe(from, a0.p.clone().addScaledVector(a0.t, -900).add(new THREE.Vector3(60, -120, 0)), 300), globe(to, end.p.clone().addScaledVector(end.t, 1500).add(new THREE.Vector3(0, 90, 0)), 420)];
  // The way in and the way out: two cracks, as tall as towers.
  const gateAt = (pl, sc, frame, dz) => { const m = crackMesh(pl, 1.45, false), u = m.material.uniforms; m.scale.setScalar(sc); m.position.copy(frame.p).addScaledVector(frame.t, dz); m.position.y += sc * 0.62; m.lookAt(TK.a.copy(m.position).sub(frame.t)); u.W.value = 1.5; const az = Math.atan2(frame.t.x, frame.t.z); u.az0.value = az - CRACK_VIEW[pl][5]; panoOf(CRACK_VIEW[pl][4], t => { u.pano.value = t; u.ready.value = 1; }); m.frustumCulled = false; s.add(m); return m; };
  F.exit = gateAt(from, 13, { p: end.p, t: end.t }, 26); F.exitGlow = glow('#ffe8d8', 60, F.exit.position.x, F.exit.position.y, F.exit.position.z, s, 0.4);
  // Under every gap lies a whole other age.
  F.pits = []; K.P.forEach((o, i) => { if (o.gap && !K.P[i - 1].gap) { const q = roadAt(K, o.s + (o.gl - o.s) / 2, { p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3() }), id = [1, 2, 3][F.pits.length % 3], m = new THREE.Mesh(new THREE.CircleGeometry(150, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { T: SC_TIME }, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: PRISM_FRAG.slice(PRISM_FRAG.indexOf('vec3 age(')).replace(/^/, `uniform float T; varying vec2 vP; ${HZ_NOISE}\n`).split('void main()')[0] + `void main() { float r = length(vP) / 150.0, w = r + (n2(vec2(atan(vP.y, vP.x) * 4.0, T * 0.2)) - 0.5) * 0.12; vec3 c = age(${id}.0, vP * 0.8) * 1.1 + vec3(1.0, 0.7, 0.75) * exp(-abs(w - 0.9) * 40.0) * 1.6; gl_FragColor = vec4(c, smoothstep(0.93, 0.88, w) + exp(-abs(w - 0.9) * 30.0)); }` })); m.position.copy(q.p); m.position.y -= 58; s.add(m); F.pits.push(m); } });
  // You, and the three robots Tobi has built.
  const kart = (color) => { const g = new THREE.Group(), k = makeKartModel(color); g.add(k); g.userData.k = k; s.add(g); return g; };
  F.kart = kart(kartPaint() || (G.prog.avatar.accent && G.prog.avatar.accent !== 'none' ? G.prog.avatar.accent : '#c8402c')); F.hero = makeHeroModel(G.prog.avatar); F.kart.add(F.hero); F.hero.position.set(0, KART_SEAT.y, KART_SEAT.z); F.jets = [-1, 1].map(e => jet(F.kart, e * 0.28, 0.5, -1.1, 0.15, '#ff9a4a'));
  F.foes = RIVALS.map(([name, color, base, x], i) => { const m = kart(color), d = robotDriver(name, color); m.add(d); m.add(namePlate(name, color)); m.userData.k.traverse(o => { if (o.isMesh) o.castShadow = false; }); return { name, m, head: d.userData.head, base: base * [0.93, 1, 1.05][Object.values(CHALLENGE).indexOf(challenge())] || base, s: 7 + i * 3.2, x, lane: x, v: 0, y: 0, vy: 0, spin: 0, ph: i * 2, fallT: 0, passed: false }; });
  // Ticks: the hands of small clocks, laid out along the best line.
  const tk = [], rnd = seededRandom(12); for (let q = 70; q < K.len - 70; q += 46) { const x0 = (rnd() - 0.5) * 11, x1 = clamp(x0 + (rnd() - 0.5) * 7, -6.4, 6.4); for (let i = 0; i < 6; i++) { const at = q + i * 4.2, o = K.P[Math.floor(at / PRISM.step)]; if (o.gap || o.s + 6 > K.len) continue; tk.push({ s: at, x: mix(x0, x1, i / 5), got: false }); } }
  F.tick = tk; F.tickMesh = new THREE.InstancedMesh(geo('prism-tick', () => mergeAll([placed(new THREE.OctahedronGeometry(1, 0), 0, 0.26, 0, 0, 0, 0, 0.1, 0.42, 0.05), placed(new THREE.OctahedronGeometry(1, 0), 0.15, -0.05, 0, 0, 0, -1.2, 0.08, 0.26, 0.05), placed(new THREE.TorusGeometry(0.07, 0.03, 6, 12), 0, -0.1, 0)])), neon('#ffd888'), tk.length); F.tickMesh.frustumCulled = false; s.add(F.tickMesh);
  F.crates = K.crates.map((q, i) => { const m = makeItemBox(); s.add(m); return { s: q, x: [-4, 3.5, 0, 5, -2][i % 5], m, got: false }; });
  F.stoneMesh = [0, 1, 2].map(() => { const m = mesh(geo('prism-stone', () => lumpy(0.28, 0.2, 5, 1)), mat('#c8d4dc', { rough: 0.8 }), 0, 0, 0, s); m.visible = false; return m; });
  F.ring = new THREE.Mesh(geo('prism-ring', () => new THREE.TorusGeometry(2.2, 0.07, 8, 48)), neon('#7fe8ff')); F.ring.visible = false; s.add(F.ring); F.ringGlow = glow('#7fe8ff', 7, 0, 0, 0, F.ring, 0.5);
  const N = 260, sp = new Float32Array(N * 6), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); F.dust = Array.from({ length: N }, () => [Math.random() * TAU, 9 + Math.random() * 50, Math.random() * 180]); F.lines = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: '#ffe6d8', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); F.lines.frustumCulled = false; s.add(F.lines);
  $('flight-hud').classList.remove('last', 'scene', 'quiet'); $('flight-hud').classList.add('road'); $('flight-choice').classList.add('hidden'); $('flight-radio').classList.remove('on'); showScreen('flight-hud'); prismHud(true);
  G.hush = true; stopMusic(); radio(F, st.told ? [['aria', 'This road is made of every mistake we have carried from one age to another. It is rather pretty.']] : [['tobi', 'The cracks have joined up! You can DRIVE on them! I built three karts to test it. I gave them brains. Small brains.'], ['aria', 'This road is made of every mistake we have carried from one age to another. It is rather pretty.']]);
  F.hold = st.told ? 4.2 : 7; st.told = 1; st.runs++; stepPrism(F, 0.001); requestAnimationFrame(() => requestAnimationFrame(() => cloudWhite(0, 1.2))); return F;
}
// E beside the ribbon next to the kart shed.
function takePrism() {
  const to = G.planet.id === 'haven' ? 'glacius' : 'haven'; saveGame(); cloudWhite(1); sfx('rushUp', 0.7); G.warping = true;
  const F = startPrism(to); F.onArrive = () => { loadPlanet(to); const g = garagePos(), p = G.player; p.x = g.x + 130; p.y = g.y + 140; keepOnLand(p); p.angle = R.cam.yaw = Math.atan2(140, 130); R.cam.ready = false; G.warping = false; startMusic(); storyOnArrive(to); prismPrize(F); saveGame(); };
}
function prismPrize(F) {
  const st = prismState(), won = F.place === 1, first = won && !st.wins, pay = F.ticks * 2 + (first ? PRISM.prize : won ? 60 : 0); if (won) st.wins++; if (F.skipped) return; G.prog.gold += pay;
  setTimeout(() => banner(won ? 'First place' : ['', 'First', 'Second', 'Third', 'Fourth'][F.place] + ' place', `${PRISM.title} · ${F.ticks} ticks · +${pay} credits`), 3400);
  toast(won ? 'Tobi: "First place! Bolt is sulking. I did not know I had built sulking."' : F.foes[2].won ? 'Tobi: "Gerald beat you. GERALD. I am so proud of him. Sorry."' : 'Tobi: "So close! They are very small brains, but they never look at the view."', CHARACTERS.tobi.color, 6500);
  if (first) { if (R.kart) { R.scene.remove(R.kart); R.kart = null; } setTimeout(() => toast('Your karts are painted in the colours of Glacius now', '#6fc4e8', 5000), 2500); }
  setTimeout(() => toast('ARIA: "I brought the ship. You left it running."', CHARACTERS.aria.color, 5000), 7000);
}
function endPrism(skipped) {
  const F = G.flight; if (!F || F.done) return; F.done = true; F.skipped = skipped; G.hush = false; $('flight-hud').classList.remove('road'); hideScreen('flight-hud'); prismHud(false); cloudWhite(1); setTimeout(() => cloudWhite(0, 1.4), 120); G.flight = null;
  const keep = new Set([...Object.values(GEO_CACHE), ...Object.values(SCULPTS).map(q => q.geometry)]); for (const d of Object.values(DECOR_DEFS)) for (const q of d.parts) keep.add(q.geometry); for (const l of Object.values(TREE_LIB)) for (const q of Object.values(l)) keep.add(q);
  F.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) return; if (o.geometry && !o.isSprite && !keep.has(o.geometry) && !o.geometry.userData.keep) { let p = o, hero = false; while (p) { if (p === F.hero) hero = true; p = p.parent; } if (!hero) o.geometry.dispose(); } }); F.scene.clear(); showScreen('hud'); G.landT = 0; F.onArrive();
}

const PQ = { p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), k: 0 }, PM = new THREE.Matrix4(), PC = new THREE.Vector3(), PLK = new THREE.Vector3();
function placeKart(F, m, s, x, y, turn, lean = 0, squat = 0) { const f = roadAt(F.K, s, PQ); PM.makeBasis(PV.copy(f.r).negate().clone(), f.u, f.t); m.quaternion.setFromRotationMatrix(PM); m.position.copy(f.p).addScaledVector(f.r, x).addScaledVector(f.u, y); m.rotateY(-turn); m.rotateZ(lean); m.rotateX(squat); }
const sayOnce = (F, k, l) => { F.said = F.said || {}; if (!F.said[k]) { F.said[k] = 1; radio(F, [l]); } };
// One racer over the gaps: leaves the edge with just enough push to reach the other side.
function hop(o, f, dt, safe) { if (f.gap && !o.air && o.y <= 0) { const T = Math.max(0.3, (f.gl - o.s + 5) / Math.max(o.v, 1)); o.air = true; o.vy = PRISM.g / 2 * T; if (!safe && o.v < 19) o.vy *= 0.5; } if (o.air) { o.y += o.vy * dt; o.vy -= PRISM.g * dt; if (o.y <= 0 && !f.gap) { o.y = 0; o.air = false; return true; } } return false; }

function stepPrism(F, dt) {
  const K = F.K, st = prismState(), f = roadAt(K, F.s), gentle = challenge() === CHALLENGE.gentle; F.t += dt; updateRadio(F, dt); if (F.skipT > 0) F.skipT -= dt;
  // Three strokes of a clock, and go.
  if (F.hold > 0) { const was = Math.ceil(F.hold); F.hold -= dt; const now = Math.ceil(F.hold); if (now < was && now >= 1 && now <= 3) { bell(392, 0.6); F.count = now; F.countT = 1; } if (F.hold <= 0) { bell(784, 0.9); F.count = 0; F.countT = 1.2; G.hush = false; startMusic(); } }
  const run = F.hold <= 0; F.countT = Math.max(0, (F.countT || 0) - dt);
  const st1 = run && !F.over && F.fallT <= 0 ? (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0) : 0, drift = held('shift') && st1 && F.v > 22 && !F.air;
  if (drift) F.drift += dt; else { if (F.drift > 0.6) { F.boostT = F.drift > 1.3 ? 1.5 : 0.8; sfx('dash'); F.shake = 0.3; } F.drift = 0; }
  F.boostT -= dt; const want = !run ? 0 : F.over ? 48 : F.fallT > 0 ? 0 : held('s', 'arrowdown') ? 14 : F.boostT > 0 ? PRISM.boost : PRISM.cruise;
  if (!F.air) F.v += (want - F.v) * Math.min(1, dt * (want > F.v ? (F.boostT > 0 ? 3 : 1.15) : 1.6));
  F.h += ((F.over ? clamp(-F.x * 0.1, -0.3, 0.3) : st1 * (drift ? 0.44 : 0.30)) - F.h) * Math.min(1, dt * 5.5); F.s += F.v * Math.cos(F.h) * dt; F.x += Math.sin(F.h) * F.v * dt;
  if (!F.air && F.fallT <= 0) F.x -= f.k * F.v * F.v * dt * (gentle ? 0.15 : 0.42); // the bend pushes you out
  if (hop(F, f, dt, gentle)) { sfx('impact', 0.4); F.shake = 0.5; F.boostT = Math.max(F.boostT, 0.5); }
  // Edges: a rail holds you, no rail does not. Somebody else does.
  const edge = PRISM.half - 0.75;
  if (F.fallT <= 0) {
    if (f.rail || F.over || gentle && !f.gap && Math.abs(F.x) > edge && Math.abs(F.x) < edge + 0.4 && !held('shift')) { if (Math.abs(F.x) > edge) { F.x = Math.sign(F.x) * edge; F.h *= -0.3; if (f.rail && F.v > 12) { F.v *= 1 - dt * 0.9; F.scrape = (F.scrape || 0) - dt; if (F.scrape <= 0) { F.scrape = 0.25; sfx('hit', 0.3); F.shake = Math.max(F.shake, 0.16); } } } }
    else if (!F.air && Math.abs(F.x) > PRISM.half + 0.7 || F.air && F.y < -1.5) { F.fallT = 2; F.fy = 0; sfx('hurt', 0.5); }
  } else {
    const was = F.fallT; F.fallT -= dt; if (F.fallT > 1.05) { F.fy = (F.fy || 0) - (2 - F.fallT) * 26 * dt; } else if (was > 1.05) { F.air = false; F.y = 0; F.vy = 0; F.x = 0; F.h = 0; F.v = 0; F.fy = 6; while (roadAt(K, F.s).gap) F.s += 4; F.s += 3; chime(); cloudWhite(0.35); cloudWhite(0, 0.5); if (!F.saved) { F.saved = 1; radio(F, [['aria', 'Got you. I have never once dropped you.']], true); } st.fell++; }
    else { F.fy = Math.max(0, F.fy - 6.4 * dt); if (F.fallT <= 0) { F.fy = 0; F.v = 16; } }
  }
  // Ticks, crates, stones.
  const boostAt = 40; for (const q of F.tick) if (!q.got && Math.abs(q.s - F.s) < 1.8 && Math.abs(q.x - F.x) < 1.5 && F.y < 1.6 && F.fallT <= 0) { q.got = true; F.ticks++; sfx('coin', 0.5); if (F.ticks % boostAt === 0) { F.boostT = 1.8; sfx('dash'); } }
  for (const q of F.crates) if (!q.got && Math.abs(q.s - F.s) < 2.2 && Math.abs(q.x - F.x) < 1.9 && F.y < 1.8) { q.got = true; F.stones = Math.min(3, F.stones + 1); sfx('coin'); }
  F.sp = held(' '); if (F.sp && !F.spWas && run && !F.over && F.fallT <= 0) { const free = F.stoneMesh.find(m => !m.visible); if (F.stones && free) { F.stones--; free.visible = true; F.shots.push({ m: free, s: F.s + 2, x: F.x, h: F.h, v: F.v + 34, t: 2.2 }); sfx('launch'); } else if (!F.stones) sfx('ui'); } F.spWas = F.sp;
  for (const q of F.shots) { q.t -= dt; q.s += q.v * dt; const near = F.foes.filter(r => r.s > q.s - 3 && r.s < q.s + 40).sort((a, b) => a.s - b.s)[0]; q.x += near ? clamp(near.x - q.x, -9 * dt, 9 * dt) : 0; for (const r of F.foes) if (r.spin <= 0 && Math.abs(r.s - q.s) < 2.4 && Math.abs(r.x - q.x) < 1.6) { r.spin = 1.3; q.t = 0; F.hits++; sfx('crit', 0.7); if (r.name === 'Gerald') sayOnce(F, 'g', ['tobi', 'Do not hit Gerald! He is doing his best!']); } if (q.t <= 0) { q.m.visible = false; q.dead = 1; } }
  F.shots = F.shots.filter(q => !q.dead);
  // The others. They wait for nobody, but they never get too far away either.
  for (const r of F.foes) {
    const g = roadAt(K, r.s, PQ), gap = F.s - r.s, base = r.base * (1 + clamp(gap / (gap > 0 ? 150 : 260), -0.17, gentle ? 0.10 : 0.21)); r.spin -= dt; const w = !run ? 0 : r.spin > 0 ? 9 : base * (1 + 0.04 * Math.sin(F.t * 0.7 + r.ph)); if (!r.air) r.v += (w - r.v) * Math.min(1, dt * (r.spin > 0 ? 4 : 1.1));
    r.s += r.v * dt; r.lane = clamp(r.lane + Math.sin(F.t * (r.name === 'Nut' ? 1.3 : 0.5) + r.ph) * dt * (r.name === 'Nut' ? 5 : 1.6), -6.2, 6.2); r.x += (r.lane - r.x) * Math.min(1, dt * 1.4); hop(r, g, dt, true);
    if (Math.abs(r.s - F.s) < 2.3 && Math.abs(r.x - F.x) < 1.6 && Math.abs(r.y - F.y) < 1 && F.fallT <= 0 && run) { const d = Math.sign(F.x - r.x) || 1; F.x += d * dt * 7; r.lane -= d * dt * 9; r.x -= d * dt * 7; if (!(F.bump > F.t)) { F.bump = F.t + 0.5; sfx('hit', 0.5); F.shake = 0.25; } }
    if (!r.passed && run && F.t > 8 && gap > 4 && r.name === 'Gerald') { r.passed = true; if (!F.over) sayOnce(F, 'g2', ['tobi', 'You passed Gerald. He is waving. He waves at everybody.']); }
    if (!F.over && r.s >= K.len && !r.home) { r.home = 1; F.ahead = (F.ahead || 0) + 1; if (r.name === 'Gerald') r.won = true; }
  }
  F.place = 1 + (F.over ? F.ahead || 0 : F.foes.filter(r => r.home || r.s > F.s).length); if (!F.over && F.s >= K.len - 6) { F.place = 1 + F.foes.filter(r => r.home || r.s > F.s).length; F.ahead = F.place - 1; for (const r of F.foes) r.won = r.name === 'Gerald' && F.place > 1 && r.s > F.s; F.over = F.t; sfx(F.place === 1 ? 'quest' : 'ui'); if (F.place === 1) scoreCue('victory', { soft: true }); }
  if (F.over) { const w = clamp((F.s - K.len) / 30, 0, 1); if (w > 0.55) cloudWhite(clamp((w - 0.55) / 0.35, 0, 1)); if (F.s > K.len + 27) { endPrism(false); return; } }
  viewPrism(F, dt, st1, drift);
}
function viewPrism(F, dt, st1, drift) {
  const K = F.K, ez = Math.min(1, dt * 8), c = F.camera; F.lean = (F.lean || 0) + (st1 * (drift ? -0.15 : -0.07) - (F.lean || 0)) * ez; F.slip = (F.slip || 0) + ((drift ? st1 * 0.46 : 0) - (F.slip || 0)) * ez;
  placeKart(F, F.kart, F.s, F.x, F.y + (F.fy || 0), F.h + F.slip, F.lean, F.air ? clamp(-F.vy * 0.02, -0.2, 0.25) : 0);
  const kk = F.kart.userData.k; if (kk.userData.wheels) for (const w of kk.userData.wheels) w.rotation.x += F.v * dt * 3; if (kk.userData.flames) for (const q of kk.userData.flames) q.visible = false;
  for (const j of F.jets) j.scale.set(0.15, 0.15, (F.boostT > 0 ? 2.6 : 0.7) * (0.85 + Math.random() * 0.3)); F.steer = (F.steer || 0) + (st1 - (F.steer || 0)) * Math.min(1, dt * 8); driveKart(F.hero, kk, F.steer, F.t);
  for (const r of F.foes) { const e = roadAt(K, r.s, PQ); r.m.visible = Math.abs(r.s - F.s) < 420; if (!r.m.visible) continue; void e; placeKart(F, r.m, r.s, r.x, r.y, r.spin > 0 ? r.spin * 9.6 : (r.lane - r.x) * 0.12, 0, 0); r.head.rotation.y = r.spin > 0 ? F.t * 14 : clamp((F.x - r.x) * 0.06 * Math.sign(F.s - r.s || 1), -0.7, 0.7) + Math.sin(F.t * 2 + r.ph) * 0.14; }
  // Ticks near you turn; the ones you have are gone.
  let n = 0; for (const q of F.tick) { if (q.got || q.s < F.s - 12 || q.s > F.s + 230) continue; const e = roadAt(K, q.s, PQ); PM.makeBasis(PV.copy(e.r).negate().clone(), e.u, e.t); PM.setPosition(e.p.x + e.r.x * q.x + e.u.x * 0.95, e.p.y + e.r.y * q.x + e.u.y * 0.95, e.p.z + e.r.z * q.x + e.u.z * 0.95); PM.multiply(sm1.makeRotationY(F.t * 2.4 + q.s * 0.2)); F.tickMesh.setMatrixAt(n++, PM); } F.tickMesh.count = n; F.tickMesh.instanceMatrix.needsUpdate = true;
  for (const q of F.crates) { q.m.visible = !q.got && Math.abs(q.s - F.s) < 260; if (q.m.visible) { placeKart(F, q.m, q.s, q.x, 0.7 + Math.sin(F.t * 2) * 0.1, F.t); } }
  for (const q of F.shots) if (q.m.visible) { const e = roadAt(K, q.s, PQ); q.m.position.copy(e.p).addScaledVector(e.r, q.x).addScaledVector(e.u, 0.45 + Math.abs(Math.sin(q.t * 8)) * 0.7); q.m.rotation.x += dt * 14; }
  F.ring.visible = F.fallT > 0 && F.fallT < 1.25; if (F.ring.visible) { F.ring.position.copy(F.kart.position); F.ring.quaternion.copy(F.kart.quaternion); F.ring.rotateX(Math.PI / 2 + Math.sin(F.t * 3) * 0.2); F.ring.scale.setScalar(1 + Math.max(0, F.fallT - 1) * 6); }
  // The camera sits low behind you, looks into the bend and leans back when you boost.
  const f = roadAt(K, F.s), B = F.boostT > 0 ? 1 : 0; F.zoom = (F.zoom || 0) + (B - (F.zoom || 0)) * Math.min(1, dt * 3); const intro = F.hold > 0 ? easeIO(clamp((F.hold - 1.2) / 3.2, 0, 1)) : 0, back = 6.6 + F.zoom * 1.5 + intro * 8, up = 2.7 + intro * 5.5, sx = F.x * 0.82;
  F.cu = F.cu || new THREE.Vector3(0, 1, 0); F.cu.lerp(f.u, Math.min(1, dt * 5)).normalize(); const g = roadAt(K, F.s + 15, PQ);
  PC.copy(f.p).addScaledVector(f.t, -back).addScaledVector(f.r, sx + intro * 9).addScaledVector(F.cu, up + F.y * 0.75 + Math.min(0, F.fy || 0) * 0.12); PLK.copy(g.p).addScaledVector(g.r, F.x * 0.7).addScaledVector(F.cu, 1.1 + F.y * 0.8);
  F.shake = Math.max(0, F.shake - dt * 1.4); PC.x += (Math.random() - 0.5) * F.shake * 0.5; PC.y += (Math.random() - 0.5) * F.shake * 0.5; c.position.copy(PC); c.up.copy(F.cu).lerp(PV.set(0, 1, 0), 0.35).normalize(); c.lookAt(PLK); const fov = 64 + F.zoom * 13 + F.v * 0.06; if (Math.abs(c.fov - fov) > 0.05) { c.fov = fov; c.updateProjectionMatrix(); }
  F.sky.position.copy(c.position); F.exitGlow.material.opacity = 0.35 + 0.1 * Math.sin(F.t * 2);
  const a = F.lines.geometry.attributes.position, w = 0.6 + F.v * 0.09; F.dust.forEach((q, i) => { q[2] -= F.v * dt * 1.25; if (q[2] < -8) q[2] += 180; const e = q[2], x = Math.cos(q[0]) * q[1], y = Math.sin(q[0]) * q[1] + 3; for (const [j, z] of [[0, e], [1, e + w]]) a.setXYZ(i * 2 + j, f.p.x + f.r.x * x + f.u.x * y + f.t.x * z, f.p.y + f.r.y * x + f.u.y * y + f.t.y * z, f.p.z + f.r.z * x + f.u.z * y + f.t.z * z); }); a.needsUpdate = true;
  prismHud(true);
}
function prismHud(on) {
  let el = document.getElementById('prism-hud'); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'prism-hud'; el.innerHTML = '<div class="pr-place"><b></b><i></i></div><div class="pr-ticks"></div><div class="pr-stones"></div><div class="pr-bar"></div><div class="pr-count"></div><div class="pr-help"></div>'; document.body.appendChild(el); el.querySelector('.pr-bar').innerHTML = [...RIVALS.map(q => `<span style="background:${q[1]}"></span>`), '<span class="me"></span>'].join(''); }
  el.style.display = on ? '' : 'none'; const F = G.flight; if (!on || !F || !F.road) return; const q = c => el.querySelector(c), n = F.place, key = [n, F.ticks, F.stones, F.countT > 0 ? F.count : '', F.hold > 0, F.t < 24, F.skipT > 0].join();
  if (el.dataset.k !== key) { el.dataset.k = key; q('.pr-place b').textContent = n; q('.pr-place i').textContent = ['', 'st', 'nd', 'rd', 'th'][n]; q('.pr-ticks').textContent = `${F.ticks} ticks`; q('.pr-stones').textContent = F.stones ? `${F.stones} skip-stone${F.stones > 1 ? 's' : ''}` : 'no skip-stones'; q('.pr-count').textContent = F.countT > 0 ? (F.count || 'Go') : ''; q('.pr-help').textContent = F.skipT > 0 ? 'Press Enter again to leave the race' : F.t < 24 ? `${K('a')} ${K('d')} steer · ${K('shift')} in a bend: drift, then boost · ${K(' ')} skip-stone · Enter leave` : ''; }
  const bar = q('.pr-bar').children; F.foes.forEach((r, i) => { bar[i].style.left = clamp(r.s / F.K.len, 0, 1) * 100 + '%'; }); bar[3].style.left = clamp(F.s / F.K.len, 0, 1) * 100 + '%';
}

// ---------- On the ground: where the road touches a world ----------

const RD = { world: null, at: null, view: null };
const prismOpen = () => { const id = G.planet && G.planet.id, s = G.prog.story.step; return (id === 'haven' || id === 'glacius') && G.prog.unlocked.includes('glacius') && Object.values(anomState(G.prog).cracks).some(w => w >= 2) && !(s >= STEP.voss && s < STEP.done); };
function prismSpot() {
  const g = garagePos(), gx = g.x / PX, gz = g.y / PX, folk = [...npcsHere().map(npcPos), crackSpot(), shipPos()].map(q => (q.z !== undefined ? [q.x, q.z] : [q.x / PX, q.y / PX])), pad = G.planet.id === 'glacius' ? skiffPad() : null; let best = null, bs = -1e9;
  for (let i = 0; i < 40; i++) for (const r of [5.5, 7, 9]) { const a = i / 40 * TAU, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r; if (blockedAt(x * PX, z * PX, 60) || landD(x, z) > -1.8) continue; if (pad && Math.hypot(pad.x - x, pad.z - z) < 5) continue; const near = Math.min(...folk.map(q => Math.hypot(q[0] - x, q[1] - z)), 9); const sc = near - Math.abs(r - 7) * 0.3 - Math.abs(Math.atan2(Math.sin(a - 0.8), Math.cos(a - 0.8))) * 0.9; if (sc > bs) { bs = sc; best = [x, z]; } }
  return best || [gx + 6, gz + 4];
}
function viewPrismGate() { // six thin lanes that leave the ground and go up until you cannot see them
  if (RD.world !== R.world) { RD.world = R.world; RD.view = null; RD.at = null; } const on = prismOpen() && !G.title; if (RD.view) RD.view.visible = on && !G.cine; if (!on || RD.view) return;
  const [x, z] = RD.at = prismSpot(), o = outpostOf(G.planet.id), a = Math.atan2(z - o.cy / PX, x - o.cx / PX), P = [], half = 1.9, T0 = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); let d = 0, y = 0; const y0 = terrainY(x, z) + 0.25;
  for (let i = 0; i <= 90; i++) { const e = clamp(i / 26, 0, 1), up = 0.16 + e * e * (3 - 2 * e) * 1.0, t = T0.clone().multiplyScalar(Math.cos(up)); t.y = Math.sin(up); const r = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize(); P.push({ s: i * 1.6, p: new THREE.Vector3(x + T0.x * d, y0 + y, z + T0.z * d), t, r, u: new THREE.Vector3().crossVectors(r, t).normalize() }); d += Math.cos(up) * 1.6; y += Math.sin(up) * 1.6; }
  RD.view = prismRibbon(P, half, 144, true); RD.view.renderOrder = 4; R.world.add(RD.view); track(RD.view.geometry); glow('#ffe2d8', 3, x, 0.3, z, RD.view, 0.35);
}
function stepPrismGate() {
  if (!RD.at || RD.world !== R.world || !prismOpen() || G.kart || G.cine || G.dialogue || G.nearPlace || G.warping) return; const p = G.player;
  if (dist(p.x, p.y, RD.at[0] * PX, RD.at[1] * PX) < 130 && !(G.combatT > 0) && !G.enemies.some(e => e.storyBoss && !e.dead)) G.nearPlace = { kind: 'odd', text: 'drive the Prism Run', use: takePrism };
}
