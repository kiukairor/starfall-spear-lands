// The kart of Nocturne: an old soapbox of scorched wood and beaten iron, with a lamp on a crook and the key of a tower clock in its back.
// The toy worlds keep their tin kart (js/rides.js). makeNightKart({ burnt }) returns a group at once, as makeToyKart() does, with the same names in userData:
// wheels (front right, front left, rear right, rear left), front, steer, seat, key, move(k, dt), and lamp: the place of the flame.
// The shape is a list of numbers in assets/nightkart.js; how wood, iron, leather and rope look is worked out in the shader, there are no pictures.
const NKART = { head: null, data: null, glow: { value: 1 } };
const NK_LOOK = `
  varying vec4 vGrain; uniform float nkGlow; float nkH = 0.0, nkR = 0.8, nkM = 0.0; vec3 nkE = vec3(0.0);
  float nkh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float nkn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(nkh(i), nkh(i + vec3(1, 0, 0)), f.x), mix(nkh(i + vec3(0, 1, 0)), nkh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(nkh(i + vec3(0, 0, 1)), nkh(i + vec3(1, 0, 1)), f.x), mix(nkh(i + vec3(0, 1, 1)), nkh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  void nkLook(inout vec3 c) {
    float k = floor(vGrain.w + 0.01), ch = clamp((vGrain.w - k) / 0.9, 0.0, 1.0); vec3 q = vGrain.xyz + 40.0; float px = length(fwidth(vGrain.xyz)), fine = 1.0 - smoothstep(0.0025, 0.0085, px), a = nkn(q * vec3(5.0, 13.0, 13.0));
    if (k < 0.5) { // scorched wood: the grain runs along each board; where the fire sat it has cracked into small blocks with ash on their edges
      float g = nkn(q * vec3(7.0, 95.0, 95.0)), f = nkn(q * vec3(40.0, 240.0, 240.0)), b = nkn(q * vec3(19.0, 31.0, 31.0)), s = mix(0.5, g * 0.62 + f * 0.38, fine); vec2 u = vec2(q.x * 25.0 + b * 1.5, (q.y + q.z) * 33.0 + a * 1.9 + b * 0.9); float rw = floor(u.y); u.x = u.x * (0.62 + 0.75 * nkh(vec3(rw, 3.0, 7.0))) + nkh(vec3(rw, 9.0, 1.0)) * 5.0; vec2 w = abs(fract(u) - 0.5); float e = max(w.x, w.y) + 0.10 * (g - 0.5), z = nkn(q * vec3(2.3, 5.0, 5.0)), burn = smoothstep(0.46, 0.66, z * 0.60 + a * 0.12 + ch * 0.52), crack = smoothstep(0.40, 0.49, e);
      c *= 0.50 + 0.95 * s; c *= 1.0 - 0.68 * burn; c *= 1.0 - 0.60 * crack * burn * fine; c += vec3(0.026, 0.026, 0.027) * burn * smoothstep(0.20, 0.34, e) * (1.0 - crack) * smoothstep(0.42, 0.75, 0.5 * f + 0.5 * nkn(q * 23.0)) * fine * (0.4 + ch);
      nkR = mix(0.84, 0.66, burn * (1.0 - crack)); nkH = (0.0016 * s + 0.0042 * burn * (1.0 - crack * crack)) * fine; }
    else if (k < 1.5) { // beaten iron: dents of the hammer, scale, a little rust where the rain stands
      float d = nkn(q * 31.0), f = nkn(q * 140.0), r = smoothstep(0.60, 0.80, nkn(q * 9.0) * 0.6 + d * 0.4 + ch * 0.10); c *= 0.74 + 0.40 * d + 0.22 * (f - 0.5) * fine; c = mix(c, vec3(0.078, 0.036, 0.018) * (0.6 + 0.9 * f), r * 0.72); nkR = mix(0.36 + 0.20 * f, 0.86, r); nkM = 0.35 * (1.0 - r); nkH = 0.0042 * d * d; }
    else if (k < 2.5) { // leather: creases, cracks, rubbed pale where one sits
      float d = nkn(q * 15.0), v = abs(nkn(q * vec3(74.0, 96.0, 96.0)) - 0.5) * 2.0, f = nkn(q * 190.0), l = 1.0 - smoothstep(0.0, 0.16, v); c *= 0.66 + 0.60 * d; c *= 1.0 - 0.34 * l * fine * smoothstep(0.35, 0.65, nkn(q * 11.0 + 5.0)); c *= 1.0 - 0.45 * ch * smoothstep(0.4, 0.7, d); nkR = 0.56 + 0.28 * f; nkH = (0.0008 * smoothstep(0.0, 0.4, v) + 0.0034 * d + 0.0004 * f) * fine; }
    else if (k < 3.5) { float t = abs(fract(q.x * 30.0 + q.y * 2.0) - 0.5) * 2.0; c *= mix(0.72, 0.42 + 0.66 * smoothstep(0.0, 0.55, t) * (0.7 + 0.6 * nkn(q * vec3(160.0, 6.0, 160.0))), fine); nkR = 0.95; nkH = 0.004 * smoothstep(0.0, 0.8, t) * fine; }
    else { nkE = c * 0.95 * nkGlow; c *= 0.10; nkR = 0.25; }
  }`;
function nightKartLook() {
  if (MAT_CACHE['night-kart']) return MAT_CACHE['night-kart'];
  const m = MAT_CACHE['night-kart'] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.nkGlow = NKART.glow; s.vertexShader = 'attribute vec4 grain; varying vec4 vGrain;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGrain = grain;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NK_LOOK).replace('#include <color_fragment>', '#include <color_fragment>\n nkLook(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = nkR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = nkM;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dFdx(nkH) * r1 + dFdy(nkH) * r2)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += nkE;');
  };
  m.customProgramCacheKey = () => 'nightkart'; return m;
}
// One part (body, wheelF, wheelR, key, lamp, turn, col) of a state (whole, burnt, whole_far, burnt_far). What is not there in the burnt one is taken from the whole one, burnt.
function nightKartShape(state, part) {
  return geo('night-kart-' + state + '-' + part, () => {
    if (!NKART.data) { const t = atob(SF_ASSETS.nightkart), b = NKART.data = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); NKART.head = JSON.parse(SF_ASSETS['nightkart-head']); }
    const H = NKART.head, own = H[state].p[part], L = own || H[state.replace('burnt', 'whole')].p[part], q = new THREE.BufferGeometry(); if (!L) return q; const [n, ni, op, on, oc, og, ok, oi] = L, B = NKART.data.buffer, col = new Float32Array(n * 3), gr = new Float32Array(n * 4), C = new Uint8Array(B, oc, n * 3), G = new Int16Array(B, og, n * 3), K = new Uint8Array(B, ok, n * 2), c = new THREE.Color();
    for (let i = 0; i < n; i++) { c.setRGB(C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255).convertSRGBToLinear(); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; for (let j = 0; j < 3; j++) gr[i * 4 + j] = G[i * 3 + j] / 2500; gr[i * 4 + 3] = K[i * 2] + 0.9 * (own ? K[i * 2 + 1] / 200 : 0.75); }
    q.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(B, op, n * 3), v => v / 20000), 3)); q.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(B, on, n * 3), v => v / 127), 3)); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('grain', new THREE.BufferAttribute(gr, 4)); q.setIndex(new THREE.BufferAttribute(new Uint16Array(B, oi, ni), 1)); return q;
  });
}
// The whole one is drawn at once: every corner follows its moving part (wheel, key, lamp, steering wheel) as skin follows a bone.
function nightKartWhole(st, g, parts) {
  g.updateMatrixWorld(true); const bones = parts.map(p => p[1]), one = geo('night-kart-' + st + '-one', () => {
    const q = THREE.BufferGeometryUtils.mergeBufferGeometries(parts.map(([part, to, turn], k) => { const e = nightKartShape(st, part).clone(), n = e.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); if (turn) e.rotateY(Math.PI); e.applyMatrix4(to.matrixWorld); for (let i = 0; i < n; i++) { si[i * 4] = k; sw[i * 4] = 1; } e.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); e.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return e; }));
    q.computeBoundingSphere(); q.boundingSphere.radius *= 1.2; return q;
  }), m = new THREE.SkinnedMesh(one, nightKartLook()); m.castShadow = m.receiveShadow = true; m.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); return m;
}
function makeNightKart({ burnt = false, far = false } = {}) {
  const st = (burnt ? 'burnt' : 'whole') + (far ? '_far' : ''), g = new THREE.Group(), look = nightKartLook(), parts = [], put = (part, to, turn) => parts.push([part, to, turn]);
  put('body', g); nightKartShape(st, 'body'); const H = NKART.head[st], wheels = [[-0.62, 0.25, 0.72, 'wheelF'], [0.62, 0.25, 0.72, 'wheelF'], [-0.65, 0.29, -0.68, 'wheelR'], [0.65, 0.29, -0.68, 'wheelR']].map(([x, y, z, part]) => { const w = pivot(x, y, z, g); put(part, w, x < 0); return w; });
  const col = pivot(0, 0.845, 0.02, g), steer = new THREE.Group(); col.rotation.x = 0.5; put('col', col); put('turn', steer); steer.userData.act = true; col.userData.turn = steer; col.add(steer);
  const key = pivot(...H.key, g), hang = pivot(...H.lamp, g), lamp = new THREE.Group(); key.rotation.x = -0.14; put('key', key); lamp.position.y = -0.21; hang.add(lamp); if (!burnt) put('lamp', hang);
  if (burnt) for (const [part, to, turn] of parts) { const m = new THREE.Mesh(nightKartShape(st, part), look); m.castShadow = m.receiveShadow = true; if (turn) m.rotation.y = Math.PI; to.add(m); } // in pieces: a wheel comes off
  else g.add(nightKartWhole(st, g, parts));
  let t = 0, sway = 0, tip = 0, was = 0;
  g.userData = { wheels, front: wheels.slice(0, 2), steer, seat: { y: 0.04, z: -0.05 }, key, lamp, move(k, dt) { // the key runs down, the lamp swings behind what the kart does
    const v = Math.abs(k.speed || 0) / 60; t += dt; if (!burnt) key.rotation.z -= dt * (0.9 + v); const push = dt > 0 ? clamp((v - was) / dt, -6, 6) : 0; was = v; tip += (-0.05 * push - tip) * Math.min(1, dt * 3); sway += (-(steer.rotation.z || 0) * 0.45 - sway) * Math.min(1, dt * 2.4); const r = Math.min(1, 0.25 + v * 0.5);
    hang.rotation.set(tip + 0.05 * r * Math.sin(t * 5.3), 0, sway + 0.07 * r * Math.sin(t * 4.1 + 1.0)); NKART.glow.value = 0.92 + 0.05 * Math.sin(t * 11) + 0.05 * Math.sin(t * 17.3 + 2.0); } };
  return g;
}
