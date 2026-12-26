// look-ship.js : the new Lumen. A cup from a town of porcelain that learned to fly: one hull, and on each side a handle.
// The form comes out of tools/look1-ship (one mathematical skin, from which panels, glass and light lines are cut), packed as assets/look-ship.js.
//   const L = new LookLumen(); scene.add(L.root);   root: nose +Z, engines at x ±1.12, y -0.12, z -3.4, feet at y -1.04, as with js/lumen.js
//   L.legs(down, now)  L.canopy(open, now)  L.petals(0..1)  L.glow(engine, line)  L.update(dt)  L.anchors
const LOOKSHIP = { got: null };
function lookShipParts() { // name -> { p: places, n: normals, i: triangles, f, fn: the same points lying flat in the hull (legs) }
  if (LOOKSHIP.got) return LOOKSHIP.got; const b = assetBuffer('lookShip'), v = new DataView(b), h = v.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), o0 = 4 + h, G = { piv: H.piv, part: {} };
  for (const [k, o, n, io, ni, isz, lo, sc, flat] of H.parts) {
    const q = new Uint16Array(b, o0 + o, n * 3), m = new Int16Array(b, o0 + o + n * 6, n * 3), p = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { p[i * 3 + a] = lo[a] + q[a * n + i] * sc[a]; N[i * 3 + a] = m[a * n + i] / 32767; }
    const P = G.part[k] = { p, n: N, o: new Uint8Array(b, o0 + o + n * 12 + (flat ? Math.ceil(n * 18 / 4) * 4 : 0), n), i: isz === 4 ? new Uint32Array(b, o0 + io, ni) : new Uint16Array(b, o0 + io, ni) }; if (flat) { const s = o0 + o + n * 12; P.f = new Float32Array(b.slice(s, s + n * 12)); P.fn = Float32Array.from(new Int16Array(b, s + n * 12, n * 3), x => x / 32767); }
  }
  SF_ASSETS.lookShip = null; return LOOKSHIP.got = G;
}
// Several parts, each on its own side or on both, as one piece for the card.
function lookShipGeo(names, both = true) {
  const D = lookShipParts(), G = D.part, L = [], pet = names.some(k => k.startsWith('petal')); for (const k of names) { if (!G[k]) continue; L.push([G[k], 1, D.piv[k]]); if (both && !k.startsWith('c:')) L.push([G[k], -1, D.piv[k]]); } let nv = 0, ni = 0; for (const [P] of L) { nv += P.p.length / 3; ni += P.i.length; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), sh = new Uint8Array(nv), ix = new Uint32Array(ni), flat = L.some(q => q[0].f), f = flat && new Float32Array(nv * 3), fn = flat && new Float32Array(nv * 3); const pv = pet && new Float32Array(nv * 3), px = pet && new Float32Array(nv * 3); let v = 0, t = 0;
  for (const [P, s, V] of L) { const c = P.p.length / 3; sh.set(P.o, v); if (pet && V) for (let i = 0; i < c; i++) { pv.set([V.at[0] * s, V.at[1], V.at[2]], (v + i) * 3); px.set([V.axis[0], V.axis[1] * s, V.axis[2] * s], (v + i) * 3); } for (let i = 0; i < c; i++) for (let a = 0; a < 3; a++) { const w = a ? 1 : s, x = (v + i) * 3 + a, y = i * 3 + a; p[x] = P.p[y] * w; n[x] = P.n[y] * w; if (flat) { f[x] = P.f[y] * w; fn[x] = (P.fn[y] - P.n[y]) * w; } } for (let i = 0; i < P.i.length; i += 3) { ix[t++] = v + P.i[i]; ix[t++] = v + P.i[i + (s < 0 ? 2 : 1)]; ix[t++] = v + P.i[i + (s < 0 ? 1 : 2)]; } v += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aShade', new THREE.BufferAttribute(sh, 1, true)); if (pet) { g.setAttribute('aPiv', new THREE.BufferAttribute(pv, 3)); g.setAttribute('aAx', new THREE.BufferAttribute(px, 3)); } g.setIndex(new THREE.BufferAttribute(ix, 1)); if (flat) { g.morphAttributes.position = [new THREE.BufferAttribute(f, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(fn, 3)]; g.morphTargetsRelative = true; } g.computeBoundingSphere(); return g;
}
// The soft light of the surroundings is worked out from a few colours (the library's blurred picture of thin bright lamps lays ribs over a large quiet body); the mirror image stays the photographed one.
const LOOKSHIP_AIR = { value: [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Vector3()) }; // sky, horizon, land; light 1: colour, direction; light 2: colour, direction
function lookShipAir(sky, hor, land, c1, d1, c2, d2) { const A = LOOKSHIP_AIR.value; [sky, hor, land, c1, d1, c2, d2].forEach((q, i) => A[i].set(...q)); A[4].normalize(); A[6].normalize(); }
function lookShipLit(m, more, below) { // below: she stands on her head under a wet floor, but is lit as she is above it
  m.onBeforeCompile = s => {
    s.uniforms.uAir = LOOKSHIP_AIR; s.vertexShader = 'attribute float aShade; varying float vShade;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShade = aShade;');
    let maps = THREE.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometry.normal )', 'lookAir( geometry.normal )'); if (below) maps = maps.replace('getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness )', 'lookDown( geometry.viewDir, geometry.normal, material.roughness )').replace('getIBLRadiance( geometry.viewDir, geometry.clearcoatNormal, material.clearcoatRoughness )', 'lookDown( geometry.viewDir, geometry.clearcoatNormal, material.clearcoatRoughness )');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', maps + `
      #if defined( RE_IndirectDiffuse )
        { float sh = vShade; iblIrradiance *= mix(vec3(0.30, 0.31, 0.34), vec3(1.0), sh); }
      #endif
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        { float so = clamp(vShade * 1.35 - 0.2, 0.06, 1.0); radiance *= so;
        #ifdef USE_CLEARCOAT
          clearcoatRadiance *= so;
        #endif
        }
      #endif`).replace('void main() {', `uniform vec3 uAir[7]; varying float vShade;
      vec3 lookAir(vec3 vn) { vec3 n = inverseTransformDirection(vn, viewMatrix);${below ? ' n.y = -n.y;' : ''} float u = n.y * 0.5 + 0.5; vec3 c = mix(uAir[2], uAir[0], smoothstep(0.0, 1.0, u)) + uAir[1] * (1.0 - n.y * n.y) * 0.55;
        float a = max(0.0, dot(n, uAir[4]) * 0.6 + 0.4), b = max(0.0, dot(n, uAir[6]) * 0.6 + 0.4); float w = 0.25 + 0.75 * smoothstep(-0.9, 0.4, n.y); return (c + (uAir[3] * a * a + uAir[5] * b * b) * w) * PI; }
      ${below ? `vec3 lookDown(vec3 v, vec3 n, float r) { vec3 q = normalize(mix(reflect(-v, n), n, r * r)); q = inverseTransformDirection(q, viewMatrix); q.y = -q.y; return textureCubeUV(envMap, q, r).rgb * envMapIntensity; }` : ''}
      void main() {`); if (below) s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= 0.0; reflectedLight.directSpecular *= 0.0;\n#ifdef USE_CLEARCOAT\n clearcoatSpecular *= 0.8;\n#endif'); if (more) more(s);
  }; m.customProgramCacheKey = () => 'lookship-lit' + (more ? m.name : '') + (below ? 'b' : ''); return m;
}
function lookShipThick(s, k) { s.vertexShader = 'attribute float aShade; varying float vShade;\n' + s.vertexShader.replace('#include <project_vertex>', `vShade = aShade; { vec4 q = modelViewMatrix * vec4(transformed, 1.0); transformed += normal * (${k} * aShade * max(-q.z - 3.0, 0.0)); }\n#include <project_vertex>`); } // a hairline never gets thinner than a point of the picture: else it breaks into dots far away
function lookShipPetals(open) { return s => { s.uniforms.uOpen = open; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aPiv, aAx; uniform float uOpen; vec3 petal(vec3 v) { float c = cos(uOpen), k = sin(uOpen); return v * c + cross(aAx, v) * k + aAx * dot(aAx, v) * (1.0 - c); }\n void main() {').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = petal(objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = aPiv + petal(transformed - aPiv);'); }; }
function lookShipStuff(below) { // the few materials she is made of
  const P = (o, k) => { const m = new THREE.MeshPhysicalMaterial(o); m.name = k; return lookShipLit(m, null, below); }, light = (c, power, k) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(power) }); m.name = k; m.userData.glow = true; m.userData.power = power; m.userData.cold = m.color.clone(); m.toneMapped = false; m.side = THREE.DoubleSide; if (k === 'Look_light') { m.onBeforeCompile = s => { lookShipThick(s, 0.0006); s.fragmentShader = 'varying float vShade;\n' + s.fragmentShader.replace('#include <output_fragment>', 'outgoingLight *= vShade * vShade;\n#include <output_fragment>'); }; m.customProgramCacheKey = () => 'lookship-light'; } return m; };
  const open = { value: 0 }, petal = lookShipPetals(open), pc = new THREE.MeshPhysicalMaterial({ color: '#0e0f12', roughness: 0.28, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.12, side: THREE.DoubleSide, name: 'Look_petal' }), pg = new THREE.MeshPhysicalMaterial({ color: '#e2a64c', roughness: 0.2, metalness: 1, name: 'Look_petalrim' });
  return { open, petal: lookShipLit(pc, petal, below), petalrim: lookShipLit(pg, petal, below),
    porcelain: P({ color: '#e6e2d8', roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 0.5 }, 'Look_porcelain'), glass: P({ color: '#050608', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.25 }, 'Look_glass'),
    dark: new THREE.MeshStandardMaterial({ color: '#07080a', roughness: 0.7, name: 'Look_dark' }), ceramic: P({ color: '#15161a', roughness: 0.32, metalness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 }, 'Look_ceramic'),
    gold: (() => { const m = new THREE.MeshStandardMaterial({ color: '#f0b35a', roughness: 0.3, metalness: 1, envMapIntensity: 1.5, name: 'Look_gold' }); m.onBeforeCompile = s => lookShipThick(s, 0.0005); m.customProgramCacheKey = () => 'lookship-gold'; return m; })(), light: light('#bfe4ff', 5.5, 'Look_light'), hot: light('#7fb4ff', 9, 'Look_hot'),
  };
}
class LookLumen {
  constructor() {
    const D = lookShipParts(), M = this.mat = lookShipStuff(), root = this.root = new THREE.Group(), all = Object.keys(D.part), has = (...w) => all.filter(k => w.some(q => k.endsWith('/' + q))); this.mesh = {}; this.at = { legs: 1, canopy: 0, petals: 0 }; this.want = { legs: 1, canopy: 0, petals: 0 };
    this.anchors = { engineL: [1.12, -0.12, -3.4], engineR: [-1.12, -0.12, -3.4], tipL: [4.19, 0.06, -1.5], tipR: [-4.19, 0.06, -1.5], aria: [0, -0.1, 3.95], cockpit: [0, 0.35, 0.95] };
    const add = (name, names, mat, o = {}) => { if (!names.length) return null; const m = new THREE.Mesh(lookShipGeo(names), M[mat]); m.name = name; m.castShadow = mat !== 'light' && mat !== 'hot'; m.receiveShadow = m.castShadow; Object.assign(m, o); (o.into || root).add(m); return this.mesh[name] = m; }, still = k => !/leg|petal|canopy|flap/.test(k);
    add('hull', all.filter(k => /porcelain\//.test(k) && still(k)), 'porcelain'); add('glass', all.filter(k => /^(glass|canopy)\//.test(k)), 'glass'); add('dark', all.filter(k => /^dark\//.test(k) || /\/dark$/.test(k)), 'dark'); add('gold', all.filter(k => /^gold\//.test(k)), 'gold'); add('light', all.filter(k => /^light\//.test(k)), 'light'); add('hot', all.filter(k => /^hot\//.test(k)), 'hot');
    add('petals', all.filter(k => /^petal\d+\/ceramic/.test(k)), 'petal'); add('petalrim', all.filter(k => /^petal\d+\/gold/.test(k)), 'petalrim'); add('legF', ['c:legF/porcelain'], 'porcelain'); add('soleF', ['c:legF/ceramic'], 'ceramic'); add('legB', ['legB/porcelain'], 'porcelain'); add('soleB', ['legB/ceramic'], 'ceramic');
  }
  legs(down, now) { this.want.legs = down ? 1 : 0; if (now) this.at.legs = this.want.legs; return this; }
  petals(k, now) { this.want.petals = k; if (now) this.at.petals = k; return this; }                       // 0 a closed bud, 1 wide open for flight
  glow(engine = 1, line = 1) { const M = this.mat; M.hot.color.copy(M.hot.userData.cold).multiplyScalar(engine); M.light.color.copy(M.light.userData.cold).multiplyScalar(line); return this; }
  update(dt) {
    const A = this.at, W = this.want, go = (k, s) => { A[k] += clamp(W[k] - A[k], -dt / s, dt / s); return A[k]; }, soft = x => x * x * x * (x * (6 * x - 15) + 10), l = go('legs', 1.6), f = soft(clamp(l * 1.25, 0, 1)), b = soft(clamp(l * 1.25 - 0.25, 0, 1));
    this.mat.open.value = 0.05 - soft(go('petals', 1.2)) * 0.42;
    for (const [k, v] of [['legF', f], ['soleF', f], ['legB', b], ['soleB', b]]) { const m = this.mesh[k]; if (m) { m.morphTargetInfluences[0] = 1 - v; if (k[0] === 's') m.visible = v > 0.02; } } return this;
  }
}

// ---------- Her room ----------
// What she mirrors: a sky, a dark land, and long soft lights. A glossy body lives from what stands around it.
function lookShipSky(top, horizon, ground, lights) {
  const s = top.isObject3D ? new THREE.Scene().add(top) : lookDome(top, horizon, ground, []); for (const [w, h, x, y, z, c, power, soft] of lights) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(power) }, s: { value: soft || 0.3 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 c; uniform float s; varying vec2 vUv; void main() { vec2 e = min(vUv, 1.0 - vUv); float a = s < 0.0 ? smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.6) * smoothstep(0.0, 0.25, e.x) : smoothstep(0.0, s * 0.5, e.x) * smoothstep(0.0, s * 0.5, e.y); gl_FragColor = vec4(c * a, 1.0); }' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } return s;
}
function lookShipNoShade() { const L = gfxLevel(); if (L.ao && !LOOKSHIP.ao) { LOOKSHIP.ao = [L, L.ao]; L.ao = 0; } } // the shade in corners is baked into her; the game's pass for it lays ribs over large quiet faces
{ const was = window.moodUniforms; window.moodUniforms = function (u) { if (LOOKSHIP.ao) { LOOKSHIP.ao[0].ao = LOOKSHIP.ao[1]; LOOKSHIP.ao = null; } was(u); }; }
function lookShipFloor() { // dark and a little wet: what stands on it shows through, the more the flatter one looks; far away it becomes the horizon
  const m = new THREE.MeshLambertMaterial({ color: '#17191c', transparent: true }), U = m.userData.U = { uFar: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;'); s.fragmentShader = 'uniform vec3 uFar, uGlow; varying vec3 vW;\n' + s.fragmentShader.replace('#include <output_fragment>', `#include <output_fragment>
    { float k = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), r = length(vW.xz), k2 = k * k, wet = 0.12 + 0.60 * k2 * k2 * k2; gl_FragColor.rgb += uGlow * exp(-r * r * 0.045); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFar, smoothstep(6.0, 60.0, r) * 0.96); gl_FragColor.a = (1.0 - wet) * (1.0 - smoothstep(16.0, 60.0, r)); }`); };
  m.customProgramCacheKey = () => 'lookship-floor'; const f = new THREE.Mesh(new THREE.CircleGeometry(70, 96).rotateX(-Math.PI / 2), m); f.receiveShadow = true; return f;
}
async function lookBeside(g, nose) { // somebody in front of her nose, feet on the wet ground, with a mirror image and a shadow at the feet; not in space
  while (!HUMANS.ready && !HUMANS.failed) await lookBreath(3); const all = new THREE.Group(), under = new THREE.Group(), two = [0, 1].map(() => onGlass(strandModel(Object.assign({}, STRANDED.folk.olivier)))); under.scale.y = -1; all.add(two[0], under); under.add(two[1]); all.position.set(0.25, 0, nose + 1.1); all.rotation.y = 1.9;
  const foot = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; void main() { q = position.xz / 0.62; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; void main() { float r = 1.0 - min(length(q), 1.0); gl_FragColor = vec4(0.0, 0.0, 0.0, 0.62 * r * r * (3.0 - 2.0 * r)); }' })); foot.position.y = 0.006; foot.renderOrder = 2; all.add(foot);
  g.add(all); return { on: false, all, go(dt, t, on) { all.visible = on; if (on) for (const m of two) animatePerson(m, dt, t, { speed: 0, idle: 'Idle_Loop' }); } };
}
function lookShipSpace() { // a blue world far below
  const g = new THREE.Group();
  const m = new THREE.ShaderMaterial({ uniforms: { sun: { value: new THREE.Vector3(-0.7, 0.6, -0.5).normalize() }, T: SC_TIME }, vertexShader: 'varying vec3 vN, vP; varying vec3 vV; void main() { vN = normalize(position); vP = vN; vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 sun; uniform float T; varying vec3 vN, vP; varying vec3 vV; ' + HZ_NOISE + ` float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main() { vec3 n = normalize(vN); float l = dot(n, sun), day = smoothstep(-0.12, 0.35, l), v = max(dot(n, normalize(vV)), 0.0); vec2 q = vec2(atan(vP.x, vP.y) * 5.0, vP.z * 6.0); float land = smoothstep(0.50, 0.58, fb(q * 1.3 + 3.0)), cl = smoothstep(0.45, 0.78, fb(q * 2.6 + fb(q * 1.7) * 1.6 + T * 0.004));
        vec3 c = mix(vec3(0.012, 0.045, 0.12), vec3(0.07, 0.085, 0.05), land); c = mix(c, vec3(0.62, 0.66, 0.72), cl * 0.85) * day * 1.05; float rim = pow(1.0 - v, 3.2); c += vec3(0.10, 0.30, 0.78) * rim * 1.5 * smoothstep(-0.25, 0.4, l); gl_FragColor = vec4(c, 1.0); }` });
  const w = new THREE.Mesh(new THREE.SphereGeometry(150, 96, 64), m); w.position.set(-72, -148, 6); g.add(w); g.visible = false; return g;
}
lookRoom({ id: 'ship', name: 'The Lumen', air: true, wait: 'The new Lumen', lights: ['Evening', 'Wet ground at night', 'In space'],
  views: [{ name: 'From the front, left', at: [0, 1.0, 0], yaw: 0.62, pitch: 0.12, dist: 13.5, fov: 34 }, { name: 'From the side', at: [0, 1.0, 0.3], yaw: Math.PI / 2, pitch: 0.05, dist: 14.5, fov: 34 }, { name: 'From behind', at: [0, 1.0, 0], yaw: 2.55, pitch: 0.2, dist: 13.5, fov: 34 }, { name: 'From above', at: [0, 1, 0], yaw: 0.9, pitch: 0.85, dist: 15, fov: 34 }, { name: 'Close by', at: [0.4, 1.25, 1.2], yaw: 0.75, pitch: 0.14, dist: 5, fov: 34 }],
  async build(api) {
    await api.load('assets/look-ship.js'); const L = new LookLumen(), g = new THREE.Group(), up = new THREE.Group(); up.position.y = 1.04; up.add(L.root); g.add(up); const floor = lookShipFloor(); api.scene.add(floor); const space = lookShipSpace(); api.scene.add(space);
    const under = new THREE.Group(); under.scale.y = -1; g.add(under); { const u = new THREE.Group(); u.position.y = 1.04; under.add(u); const N = lookShipStuff(true), of = m => Object.keys(L.mat).find(k => L.mat[k] === m); N.open = L.mat.open; { const q = lookShipPetals(L.mat.open); lookShipLit(N.petal, q, true); lookShipLit(N.petalrim, q, true); } for (const k in L.mesh) { const m = L.mesh[k], c = new THREE.Mesh(m.geometry, N[of(m.material)]); if (m.morphTargetInfluences) c.morphTargetInfluences = m.morphTargetInfluences; c.castShadow = c.receiveShadow = false; u.add(c); c.userData.of = m; } }
    let who = null; const S = { L, floor, sky: space, under, up, space: false, t: 0 }; LOOKSHIP.room = S;
    const acts = [{ key: 'c', name: () => (L.want.legs ? 'Legs in' : 'Legs out'), run() { L.legs(!L.want.legs); } }, { key: 'b', when: () => !S.space, name: () => (who && who.on ? 'Alone' : 'Someone beside her'), async run() { if (!who) who = await lookBeside(g, new THREE.Box3().setFromObject(L.root).max.z); who.on = !who.on; if (who.on && api.room.view === 4) api.view(0); lookLine(); } }];
    return { now: g, acts, cam: { at: [0, 1, 0], fov: 34, near: 2.2, far: 40, low: -0.02, high: 1.45 }, update(dt) { S.t += dt; L.update(dt); lookShipNoShade(); { const c = api.camera, a = api.room.is; c.near = a && a.dist > 9 ? (a.dist - 5.5) * 0.35 : clamp((a ? a.dist : 5) * 0.1, 0.03, 0.9); } /* a near start further away: finer depths */ if (who) who.go(dt, S.t, who.on && !S.space); const f = 1 - L.at.legs; up.position.y = 1.04 + (S.space ? 0 : f * f * (0.35 + Math.sin(S.t * 1.1) * 0.03)); under.children[0].position.y = up.position.y; for (const c of under.children[0].children) c.visible = c.userData.of.visible; } };
  },
  light(api) {
    const n = api.lightNo, S = LOOKSHIP.room; if (S) { S.space = n === 2; S.sky.visible = n === 2; S.floor.visible = n !== 2; S.under.visible = n !== 2; S.L.legs(n !== 2, true).petals(n === 2 ? 1 : 0.35, true); }
    const Q = [[[0.008, 0.012, 0.024], [0.105, 0.080, 0.072], [0.008, 0.008, 0.009], [[1.7, 34, 2.2, 9, 0, '#f2f5ff', 17, 0.5], [0.5, 34, -4.6, 9, 0, '#ffe9d2', 22, 0.5], [60, 3.4, 0, 2.6, 15, '#f0e4ec', 6, -1], [60, 2.4, 0, 2.2, -15, '#ffcaa0', 10, -1], [60, 3.0, 15, 2.4, 0, '#d6e0ff', 7, -1], [60, 3.0, -15, 2.4, 0, '#ffe2d0', 8, -1]],
        [[0.155, 0.165, 0.235], [0.085, 0.066, 0.078], [0.110, 0.092, 0.130], [0.30, 0.165, 0.10], [-0.94, 0.25, 0.3], [0.055, 0.075, 0.15], [0.8, 0.3, -0.3]], '#070c16', [0.022, 0.026, 0.040], [0.040, 0.030, 0.034]],
      [[0.003, 0.0045, 0.011], [0.013, 0.016, 0.028], [0.003, 0.003, 0.004], [[1.3, 34, 2.2, 9, 0, '#dce8ff', 10, 0.5], [60, 2.4, 0, 2.0, 15, '#c4d8ff', 3.6, -1], [60, 0.7, 0, 1.2, -15, '#ffc48c', 3.5, -1], [60, 2.2, 15, 2.0, 0, '#b4cfff', 4.5, -1], [60, 2.2, -15, 2.0, 0, '#d4e2ff', 3, -1]],
        [[0.066, 0.084, 0.130], [0.018, 0.024, 0.040], [0.055, 0.070, 0.115], [0.060, 0.082, 0.130], [0.6, 0.6, 0.6], [0.018, 0.022, 0.034], [-0.8, 0.1, -0.7]], '#0b0c0f', [0.016, 0.020, 0.030]],
      [[0.0012, 0.0016, 0.004], [0.002, 0.003, 0.006], [0.05, 0.115, 0.23], [[3.4, 3.4, -8, 7, -5, '#fff0dc', 160, 0.7], [16, 2.2, 7, 7, 8, '#9fc4ff', 1.6, 0.8], [60, 6, 0, -2.4, -15, '#6fb0ff', 1.6, 0.9], [60, 6, 0, -2.4, 15, '#6fb0ff', 1.2, 0.9]],
        [[0.010, 0.013, 0.024], [0.020, 0.032, 0.056], [0.050, 0.100, 0.185], [0.05, 0.07, 0.11], [0.7, 0.2, 0.9], [0, 0, 0], [0, 1, 0]], '#000000', [0, 0, 0]]][n];
    const air = [{ gain: 0.13, turn: 5.18, sat: 0.9, tint: '#b9d2ff', band: 0.75, ground: [0.026, 0.028, 0.042] }][n], place = 'dusk', night = { top: [0.0035, 0.007, 0.020], horizon: [0.030, 0.044, 0.085], ground: [0.004, 0.006, 0.011], stars: 0.8, hills: 1, clouds: 0.7, glow: [0.05, 0.045, 0.06], glowAt: [-0.5, 0.05, -0.8] };
    lookShipAir(...Q[4]); api.env(lookShipSky(air ? lookAirDome(place, air, false) : Q[0], Q[1], Q[2], Q[3]), { blur: 0.003 });
    if (air) { const far = Object.assign(air, { seen: 0.8 }), d = lookAirDome(place, far, true), w = lookAirDome(place, Object.assign(far, { ground: null }), true); w.geometry = new THREE.SphereGeometry(39.5, 64, 20, 0, TAU, 0, Math.PI / 2); w.scale.y = -1; w.renderOrder = -9; d.add(w); api.scene.add(api.dome = d); } // the same sky once more, upside down, below the wet floor
    else if (n === 1) { const d = lookFar(night), w = lookFar(night); w.geometry = new THREE.SphereGeometry(39.5, 64, 20, 0, TAU, 0, Math.PI / 2); w.scale.y = -1; w.renderOrder = -9; d.add(w); api.scene.add(api.dome = d); }
    else { const k = [0.0012, 0.0016, 0.004], d = lookFar({ top: k, horizon: k, ground: k, stars: 1 }); d.material.fragmentShader = d.material.fragmentShader.replace('c = mix(c, gro, smoothstep(0.0, -0.04, y) * (1.0 - k.w));', ''); api.scene.add(api.dome = d); } // in space there is no ground
    api.liteSky = [Q[0], Q[1], Q[2], null];
    if (S) { S.floor.material.color.set(Q[5]); S.floor.material.userData.U.uFar.value.setRGB(...(Q[7] || Q[1])); S.floor.material.userData.U.uGlow.value.setRGB(...Q[6]).multiplyScalar(0.35); }
    api.sun(['#ffc08a', '#bcd2ff', '#fff2e0'][n], [1.7, 0.4, 3.0][n], ...[[-0.9, 0.36, 0.42], [-0.7, 0.9, 0.55], [-0.7, 0.6, -0.5]][n], { shadow: 7.5, at: [0, 0.8, 0], soft: 4, size: 2048 }); api.sun(['#9dbcff', '#ffb878', '#5f94d8'][n], [0.25, 0.22, 0.5][n], ...[[0.7, 0.35, -0.5], [-0.05, 0.14, -1], [0.7, -0.8, -0.5]][n]); api.look({ exp: 1, sat: 1, con: 1.06, glow: 1 });
  } });
