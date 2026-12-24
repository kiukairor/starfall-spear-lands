'use strict';
// The star keys: old cut glass with a cold light caught inside, in a ring of worn gold. One for every world.
// They are siblings: the same hand cut them, every one has its own chips, its own colour and its own beat.
// makeStarKey(colour) returns a group: userData.body (its material has .color), .ring, .h (the halo) and .dead(on).

const KEY_CUT = { tip: 0.42, arm: 0.295, valley: 0.115, thick: 0.092, edge: 0.013 }, KEY_ROOM = { value: null }, KEY_ROOM_K = { value: 0 };

function keyBody(seed) {
  const r = seededRandom(700 + seed * 37), C = KEY_CUT, tri = [], F = [], at = (rad, a, z) => new THREE.Vector3(Math.sin(a) * rad, Math.cos(a) * rad, z), j = k => (r() - 0.5) * k;
  const face = (a, b, c) => tri.push(a, b, c), quad = (a, b, c, d) => { face(a, b, c); face(a, c, d); };
  // The outline: from every point down to the valley and up again, each edge in four pieces, here and there a chip.
  const rim = [], ridge = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, R0 = i ? C.arm : C.tip, cut = i === (1 + seed % 4) ? 0.052 : 0.012 + r() * 0.012, w = cut * 0.36; // one arm of each key has lost its point
    const V0 = at(C.valley, a - TAU / 10, 0), V1 = at(C.valley, a + TAU / 10, 0), T0 = at(R0 - cut * (0.7 + r() * 0.5), a, 0).add(at(w, a - Math.PI / 2, 0)), T1 = at(R0 - cut * (0.7 + r() * 0.5), a, 0).add(at(w, a + Math.PI / 2, 0));
    const run = (p, q) => { const o = []; for (const t of [0.27, 0.5, 0.76]) { const m = p.clone().lerp(q, t), deep = r() < 0.34 ? 0.010 + r() * 0.010 : r() * 0.0025; m.addScaledVector(at(1, a, 0), -deep * 0.4).lerp(new THREE.Vector3(0, 0, 0), deep * 2.2); o.push(m); } return o; };
    const L = [V0, ...run(V0, T0), T0], Q = [T1, ...run(T1, V1), V1]; F.push({ a, R0, cut, L, Q, up: [j(0.006), j(0.006)], z: C.thick * (0.94 + r() * 0.1) });
  }
  for (const s of [1, -1]) {
    const flat = F.map(f => at(0.050, f.a, s * f.z * 0.98)), low = F.map(f => at(0.041, f.a + TAU / 10, s * C.thick * 0.98)); // the little table in the middle
    F.forEach((f, i) => {
      const tip = at(f.R0 - f.cut * 1.5, f.a + f.up[s > 0 ? 0 : 1], s * (C.edge + f.cut * 0.42)), mid = flat[i].clone().lerp(tip, 0.55 + 0.1 * (r() - 0.5)); mid.z += s * 0.003 * r(); const e = p => new THREE.Vector3(p.x, p.y, s * C.edge);
      const put = (a, b, c) => s > 0 ? face(a, b, c) : face(a, c, b), before = low[(i + 4) % 5], after = low[i];
      const L = f.L.map(e), Q = f.Q.map(e);
      put(before, flat[i], L[0]); put(L[0], flat[i], L[1]); put(L[1], flat[i], mid); put(L[1], mid, L[2]); put(L[2], mid, L[3]); put(L[3], mid, tip); put(L[3], tip, L[4]);
      put(after, Q[4], flat[i]); put(Q[4], Q[3], flat[i]); put(Q[3], mid, flat[i]); put(Q[3], Q[2], mid); put(Q[2], Q[1], mid); put(Q[1], tip, mid); put(Q[1], Q[0], tip); put(L[4], tip, Q[0]);
      put(new THREE.Vector3(0, 0, s * C.thick), flat[i], before); put(new THREE.Vector3(0, 0, s * C.thick), after, flat[i]);
    });
  }
  for (const f of F) { const all = [...f.L, ...f.Q]; for (let k = 0; k < all.length - 1; k++) { const a = all[k], b = all[k + 1], z = C.edge, p = (q, h) => new THREE.Vector3(q.x, q.y, h); quad(p(a, z), p(b, z), p(b, -z), p(a, -z)); } }
  const pos = new Float32Array(tri.length * 3), n = new Float32Array(tri.length * 3), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < tri.length; i += 3) { u.subVectors(tri[i + 1], tri[i]); v.subVectors(tri[i + 2], tri[i]); u.cross(v).normalize(); v.copy(tri[i]).add(tri[i + 1]).add(tri[i + 2]); let o = [0, 1, 2]; if (u.dot(v) < 0) { u.negate(); o = [0, 2, 1]; } o.forEach((k, m) => { tri[i + k].toArray(pos, (i + m) * 3); u.toArray(n, (i + m) * 3); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
}

// What one sees in a facet: the room in its face, and through it the light inside, broken by the facets behind.
const KEY_GLSL = `uniform float uKeyOn, uKeyT, uRoomK; uniform vec3 uKeyTint; uniform samplerCube uRoom; varying vec3 vKp, vKv, vKn, vK0, vK1, vK2;
  float kH(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float kN(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1.0, 0.0)), f.x), mix(kH(i + vec2(0.0, 1.0)), kH(i + vec2(1.0, 1.0)), f.x), f.y); }
  vec3 keySees(vec3 o) { vec3 w = inverseTransformDirection(normalize(vK0 * o.x + vK1 * o.y + vK2 * o.z), viewMatrix); vec3 c = mix(vec3(0.010, 0.014, 0.022), vec3(0.16, 0.22, 0.32), smoothstep(-0.5, 0.9, w.y));
    #ifndef LITE
      #ifdef ENVMAP_TYPE_CUBE_UV
        c = textureCubeUV(envMap, w, 0.12).rgb * envMapIntensity;
      #endif
      if (uRoomK > 0.0) { c = textureCube(uRoom, w).rgb; c *= uRoomK * (1.0 + 2.0 * max(c.r, max(c.g, c.b))); }
    #endif
    return c; }
  // The back of the cut star at one place: how thick it is there, and which way that facet looks.
  float keyBack(vec2 p, out vec3 n) { float a = atan(p.x, p.y), k = floor(a / 1.2566371 + 0.5), m = k * 1.2566371; vec2 ax = vec2(sin(m), cos(m)), ay = vec2(ax.y, -ax.x); vec2 q = vec2(dot(p, ax), dot(p, ay)); float s = q.y < 0.0 ? -1.0 : 1.0, R = abs(k) < 0.5 ? ${KEY_CUT.tip} : ${KEY_CUT.arm};
    float H = ${KEY_CUT.thick} - ${KEY_CUT.edge}, gx = H / R, gy = (H - gx * ${(KEY_CUT.valley * Math.cos(Math.PI / 5)).toFixed(4)}) / ${(KEY_CUT.valley * Math.sin(Math.PI / 5)).toFixed(4)}; vec2 g = ax * gx + ay * (gy * s); n = normalize(vec3(g, 1.0)); return ${KEY_CUT.thick} - gx * q.x - gy * abs(q.y); }
  float keyCore(vec3 o, vec3 d, float len) { float t = clamp(-dot(o, d), 0.0, len); vec3 c = o + d * t; c.z *= 1.5; float r2 = dot(c, c); return 1.9 * exp(-r2 * 1900.0) + 0.34 * exp(-r2 * 210.0) + 0.05 * exp(-r2 * 34.0); }
  vec3 keyInside(vec3 p, vec3 v, vec3 n) { // p: on the facet; v: the look; both in the key's own space
    vec3 d = refract(v, n, 0.66), q = p + d * 0.004, bn = -n, col = vec3(0.0); float len = 0.004, lit = 0.0; 
    for (int i = 0; i < KEY_STEPS; i++) { q += d * KEY_STEP; len += KEY_STEP; float h = keyBack(q.xy, bn); if (abs(q.z) > h) { q -= d * KEY_STEP * 0.5; break; } }
    bn.z *= q.z < 0.0 ? -1.0 : 1.0; bn = normalize(bn);
    float beat = 0.62 + 0.38 * pow(0.5 + 0.5 * sin(uKeyT), 2.0); lit = keyCore(p, d, len);
    vec3 r = reflect(d, bn); float in2 = keyCore(q, r, 0.16);
    vec3 fade = pow(uKeyTint * 0.80 + 0.12, vec3(1.0 + len * 9.0));
    #ifdef LITE
      vec3 o = refract(d, -bn, 1.5); col = keySees(dot(o, o) > 0.0 ? o : r) * 0.7;
    #else
      vec3 a = refract(d, -bn, 1.44), b = refract(d, -bn, 1.50), c = refract(d, -bn, 1.57); // red bends less than blue
      col = vec3(keySees(dot(a, a) > 0.0 ? a : r).r, keySees(dot(b, b) > 0.0 ? b : r).g, keySees(dot(c, c) > 0.0 ? c : r).b) * 0.7;
    #endif
    float t = abs(d.z) > 0.02 ? -p.z / d.z : 0.0; vec2 m = (p + d * clamp(t, 0.0, len)).xy; float veil = kN(m * 26.0 + kN(m * 60.0) * 2.0), wisp = smoothstep(0.52, 0.86, veil) * (0.45 + 0.55 * kN(m * 95.0)); // old glass: a cloud that froze when it was poured
    vec3 lamp = mix(uKeyTint, vec3(1.0), 0.32), glowIn = lamp * (lit * 1.05 + in2 * 0.8) * beat; 
    return col * fade + uKeyOn * (glowIn + lamp * wisp * (0.05 + 0.75 * exp(-dot(m, m) * 34.0)) * (0.35 + 0.65 * beat) * 0.42) + uKeyTint * wisp * 0.010;
  }\n`;
function keyGlass(color, seed) {
  const tint = new THREE.Color(color), m = new THREE.MeshStandardMaterial({ color: tint.clone().multiplyScalar(0.05), roughness: 0.13, metalness: 0 }), on = { value: 1 }, T = { get value() { return SC_TIME.value * 0.95 + seed * 1.3; } }, u = { uKeyOn: on, uKeyT: T, uKeyTint: { value: tint }, uRoom: KEY_ROOM, uRoomK: KEY_ROOM_K };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vKp, vKv, vKn, vK0, vK1, vK2;\n' + sh.vertexShader.replace(/\}\s*$/, ' vKp = position; vKn = normal; vK0 = modelViewMatrix[0].xyz; vK1 = modelViewMatrix[1].xyz; vK2 = modelViewMatrix[2].xyz; { vec3 q = -vViewPosition; vKv = vec3(dot(vK0, q), dot(vK1, q), dot(vK2, q)); } }');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `#ifdef LITE\n#define KEY_STEPS 3\n#define KEY_STEP 0.05\n#else\n#define KEY_STEPS 11\n#define KEY_STEP 0.022\n#endif\n${KEY_GLSL}\nvoid main() {`).replace('#include <emissivemap_fragment>', `{ vec3 kn = normalize(vKn), kv = normalize(vKv); { vec2 hq = vKp.xy * 17.0 + vKn.xy * 9.0; kn = normalize(kn + 0.17 * vec3(kN(hq) - 0.5, kN(hq + 31.7) - 0.5, 0.0) + 0.05 * vec3(kN(hq * 3.7) - 0.5, kN(hq * 3.7 + 9.0) - 0.5, 0.0)); } /* polished by hand */ float f = 0.045 + 0.955 * pow(1.0 - clamp(-dot(kn, kv), 0.0, 1.0), 5.0); totalEmissiveRadiance += keyInside(vKp, kv, kn) * (1.0 - f) + keySees(reflect(kv, kn)) * f * uRoomK; }`);
  };
  m.customProgramCacheKey = () => 'starkey'; m.userData.keyOn = on; return m;
}

// The ring: a flat band, hammered, notched like a dial, dark in the notches and bright where thumbs have been.
function keyRing() {
  const P = [[0.424, -0.013], [0.432, -0.021], [0.453, -0.021], [0.461, -0.013], [0.461, 0.013], [0.453, 0.021], [0.432, 0.021], [0.424, 0.013], [0.424, -0.013]], N = 120, pos = [], col = [], idx = [], r = seededRandom(31);
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, notch = i % 5 === 2 ? 1 : 0, big = i % 24 === 0, w = Math.sin(a * 3.0 + 1.2) * 0.0014 + Math.sin(a * 7.0) * 0.0009, rub = 0.55 + 0.45 * Math.sin(a * 1.0 + 0.6) * Math.sin(a * 2.0 + 2.0); P.forEach((p, k) => { const face = k === 2 || k === 1 || k === 5 || k === 6, d = face ? (notch ? 0.0042 : 0) + (big ? -0.004 : 0) : 0, R0 = p[0] + w + (i === N ? 0 : 0), z = p[1] - Math.sign(p[1]) * d; pos.push(Math.sin(a) * R0, Math.cos(a) * R0, z); const c = (notch && face ? 0.42 : 0.66 + 0.34 * rub) * (0.92 + 0.08 * Math.sin(i * 12.9)); col.push(c, c * 0.985, c * 0.95); }); }
  const M = P.length; for (let i = 0; i < N; i++) for (let k = 0; k < M - 1; k++) { const a = i * M + k, b = a + M; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
let KEY_GOLD = null;
function makeStarKey(color) {
  const seed = Math.max(0, KEY_COLORS.indexOf(color)), g = new THREE.Group(), body = mesh(geo('star-key-' + seed, () => keyBody(seed)), keyGlass(color, seed), 0, 0, 0, g); body.castShadow = false;
  KEY_GOLD = KEY_GOLD || new THREE.MeshStandardMaterial({ color: '#b07a34', roughness: 0.34, metalness: 1, vertexColors: true, side: THREE.DoubleSide });
  const ring = mesh(geo('star-key-ring', keyRing), KEY_GOLD, 0, 0, 0, g); ring.rotation.x = 0.25; ring.castShadow = false;
  const h = glow(color, 1.1, 0, 0, 0, g, 0.16); h.material = h.material.clone();
  g.userData = { body, ring, h, dead(on) { body.material.userData.keyOn.value = on ? 0 : 1; h.visible = !on; } }; return g;
}

// The room around the key in its case, taken once: it is what the glass shows. One side of the cube in each picture.
const keyRoom = { rt: null, cam: null, n: 0, world: null };
function keyRoomStep(x, y, z, hide) {
  const K = keyRoom, r = R.renderer; if (LIGHT.on || !isHighGfx()) { KEY_ROOM_K.value = 0; return; } if (K.world !== R.world) { K.world = R.world; K.n = 0; KEY_ROOM_K.value = 0; }
  if (K.n < 6) {
    if (!K.rt) { K.rt = new THREE.WebGLCubeRenderTarget(192, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); K.cam = new THREE.CubeCamera(0.12, 90, K.rt); KEY_ROOM.value = null; }
    K.cam.position.set(x, y, z); K.cam.updateMatrixWorld(true); const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate, seen = hide.map(o => o.visible); r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; hide.forEach(o => { o.visible = false; });
    const mip = K.rt.texture.generateMipmaps; K.rt.texture.generateMipmaps = K.n === 5; r.setRenderTarget(K.rt, K.n); r.clear(); r.render(R.scene, K.cam.children[K.n]); K.rt.texture.generateMipmaps = mip; r.setRenderTarget(was);
    hide.forEach((o, i) => { o.visible = seen[i]; }); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; if (++K.n === 6) KEY_ROOM.value = K.rt.texture;
  }
  KEY_ROOM_K.value = K.n === 6 ? 1 : 0;
}
