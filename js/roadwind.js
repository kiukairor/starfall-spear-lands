// What makes the Long Road fast to look at: sand spraying off every wheel, torn smoke, streaks low over the ground, posts that
// whip past, ribbons that crack in the wind. The graphics card moves all of it; the processor only turns a few numbers.
// (js/convoy.js calls layWind once and viewWind every frame.)

const RW_U = { uPh: { value: 0 }, uT: DUST_U.uT, uPx: DUST_U.uPx, uSunC: DUST_U.uSunC, uLow: DUST_U.uLow, map: DUST_U.map, uHill: HILL_UNIFORM, uV: { value: 0 }, uCam: { value: new THREE.Vector3() }, uRun: { value: 0 }, uLit: { value: 1 } };
const RW = { mat: null, rows: [], snapped: new Set(), lap: -1, key: '' };
const RW_POST = { gap: 7.5, lap: 30, n: 26, from: -52, z: [51.6, 88.2] }; // two rows of old way-posts, one every 7.5 m; the pattern repeats every 30 m

// ---------- Trails: a stream of torn puffs from one or more places, blown backwards ----------

// streams: { at: [x, y, z], n, long, small, big, rise, wide, sand (0 soot, 1 sand), thick }
function trailShape(name, streams) {
  return geo('trail-' + name, () => {
    const P = [], A = [], B = [], C = [], r = seededRandom(name.length * 31 + streams.length);
    for (const s of streams) for (let i = 0; i < s.n; i++) { P.push(...s.at); A.push((i + r() * 1.7) / s.n, s.long, s.small, s.big); B.push(s.rise, s.wide, s.sand, s.thick); C.push(r(), r()); }
    const g = new THREE.BufferGeometry(), a = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); a('position', P, 3); a('a1', A, 4); a('a2', B, 4); a('a3', C, 2); return g;
  });
}
function trailMat() {
  return RW.mat || (RW.mat = new THREE.ShaderMaterial({ uniforms: RW_U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 a1, a2; attribute vec2 a3; uniform float uPh, uT, uPx, uV; varying float vA, vK, vS, vG; varying vec2 vR; ${HILL_GLSL}
    void main() { float k = fract(a1.x + uPh / a1.y), q = a3.x * 6.283; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz);
      w.x -= k * a1.y * (0.86 + 0.28 * a3.y); w.y += a2.x * pow(k, 0.62) + 0.45 * k * sin(uT * 1.3 + q + k * 8.0); w.z += (a3.y - 0.5) * 2.0 * a2.y * k + 0.5 * k * sin(uT * 1.9 + q * 2.0 + k * 6.0);
      vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; gl_PointSize = min(460.0, uPx * mix(a1.z, a1.w, pow(k, 0.7)) / max(0.5, -mv.z));
      vK = k; vS = a2.z; vG = a3.x; vA = smoothstep(0.0, 0.03, k) * pow(1.0 - k, 1.15) * a2.w * mix(1.0, uV, a2.z) * smoothstep(0.7, 3.2, -mv.z); float a = q + k * (1.0 + a3.y * 2.0); vR = vec2(cos(a), sin(a)); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uSunC, uLow; varying float vA, vK, vS, vG; varying vec2 vR; void main() { vec2 p = gl_PointCoord - 0.5, q = vec2(p.x * vR.x - p.y * vR.y, p.x * vR.y + p.y * vR.x) + 0.5; vec4 t = texture2D(map, clamp(q, 0.0, 1.0));
      float a = smoothstep(0.06 + 0.42 * vK, 0.5 + 0.42 * vK, t.a) * vA; if (a < 0.006) discard; float up = clamp(0.62 - p.y * 1.1, 0.0, 1.0) * (0.55 + 0.6 * t.r);
      vec3 soot = mix(vec3(0.016, 0.012, 0.012), uSunC * 0.24 + uLow * 0.05, up * up * (0.45 + 0.7 * vK)), sand = mix(uLow * 0.95, uSunC * 1.12, up); gl_FragColor = vec4(mix(soot, sand, vS), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }));
}
function windTrail(name, streams, parent) { const o = new THREE.Points(trailShape(name, streams), trailMat()); o.frustumCulled = false; o.renderOrder = 7; if (parent) parent.add(o); return o; }
// A cart looks along +z: exhaust at the pipe, sand from both rear wheels.
const CART_TRAIL = [{ at: [0.55, 2.7, 1.24], n: 50, long: 17, small: 0.55, big: 3.4, rise: 2.6, wide: 0.9, sand: 0, thick: 0.9 }, ...[-1, 1].map(s => ({ at: [s * 1.1, 0.35, -1.5], n: 16, long: 19, small: 0.9, big: 4.2, rise: 1.5, wide: 1.4, sand: 1, thick: 0.62 }))];
const SMOKE_TRAIL = [{ at: [0, 4.9, 0], n: 64, long: 44, small: 1.5, big: 9.5, rise: 6.5, wide: 2.6, sand: 0, thick: 1 }];
const TRUCK_TRAIL = [-1, 1].flatMap(s => [-5.5, 0, 5].map(x => ({ at: [x, -3.1, s * 3.7], n: 14, long: 26, small: 1.4, big: 6.5, rise: 2.2, wide: 2.4, sand: 1, thick: 0.6 })));
// Two pipes at the bow of Old Smoke: their smoke runs back along both sides of the deck.
const BOW_TRAIL = [-1, 1].map(s => ({ at: [7.9, 2.9, s * 3.1], n: 40, long: 19, small: 0.3, big: 1.7, rise: 1.3, wide: 0.5, sand: 0, thick: 0.8 }));
const BUGGY_TRAIL = [-1, 1].map(s => ({ at: [s * 0.95, 0.2, -0.7], n: 20, long: 15, small: 0.5, big: 3.0, rise: 1.1, wide: 1.1, sand: 1, thick: 0.6 }));

// ---------- Streaks of sand over the ground ----------

function sandStreaks(root) {
  const n = 260, P = new Float32Array(n * 12), S = new Float32Array(n * 16), I = [], r = seededRandom(5); for (let i = 0; i < n; i++) { const s = [r(), r(), r(), r()]; for (let k = 0; k < 4; k++) { P.set([k & 1, k >> 1 ? 1 : -1, 0], (i * 4 + k) * 3); S.set(s, (i * 4 + k) * 4); } const b = i * 4; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 4)); g.setIndex(I); const d = deckRect();
  const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uDeck: { value: new THREE.Vector4(d[0] - 2, d[1] - 1.6, d[2] + 2, d[3] + 1.6) } }, RW_U), transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 seed; uniform float uRun, uV, uT; uniform vec3 uCam; uniform vec4 uDeck; varying vec2 vQ; varying float vA, vD;
    void main() { bool air = seed.w > 0.72; float sp = air ? 1.0 + 0.45 * seed.z : 1.0, L = (air ? 5.0 : 2.2) + 7.0 * seed.z * seed.z, W = air ? 0.018 + 0.02 * seed.x : 0.03 + 0.11 * seed.x * seed.x;
      vec3 c; c.x = mod(seed.x * 96.0 - uRun * sp - uCam.x, 96.0) - 48.0 + uCam.x; float z = mod(seed.y * 56.0 - uCam.z, 56.0) - 28.0; c.z = uCam.z + sign(z) * pow(abs(z) / 28.0, 1.5) * 28.0; c.y = air ? 0.25 + 2.6 * fract(seed.z * 7.3) + 0.1 * sin(uT * 3.0 + seed.x * 20.0) : 0.05 + W;
      vec3 p = c + vec3((position.x - 0.5) * L, 0.0, 0.0), to = uCam - p, side = normalize(cross(vec3(1.0, 0.0, 0.0), to)); p += side * position.y * W; if (!air) p.y = max(p.y, 0.02);
      bool in_ = p.x > uDeck.x && p.x < uDeck.z && p.z > uDeck.y && p.z < uDeck.w; float d = length(to); vQ = vec2(position.x, position.y); vD = fract(seed.w * 13.7);
      vA = (in_ ? 0.0 : 1.0) * uV * smoothstep(1.4, 4.0, d) * (1.0 - smoothstep(26.0, 46.0, d)) * (air ? 0.34 : 0.62); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uSunC, uLow; varying vec2 vQ; varying float vA, vD; void main() { float a = sin(vQ.x * 3.1416) * (1.0 - vQ.y * vQ.y) * vA; if (a < 0.004) discard; gl_FragColor = vec4(vD < 0.42 ? uLow * 0.42 : uSunC * 1.25, a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; root.add(o); RW.streaks = o;
}

// ---------- The way-posts ----------

function postShape() {
  return geo('way-post', () => { const L = [], c = new THREE.Color(), add = (g, col) => { const q = g.index ? g.toNonIndexed() : g, k = q.attributes.position.count, C = new Float32Array(k * 3); q.deleteAttribute('uv'); c.set(col); for (let i = 0; i < k; i++) C.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); L.push(q); };
    add(new THREE.CylinderGeometry(0.075, 0.12, 2.1, 7).translate(0, 1.0, 0), '#6a4a30'); add(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 7).translate(0, 1.62, 0), '#e8d4a8'); add(new THREE.CylinderGeometry(0.102, 0.102, 0.12, 7).translate(0, 1.62, 0), '#b8432b'); add(new THREE.ConeGeometry(0.14, 0.2, 7).translate(0, 2.14, 0), '#a87a3c');
    const rag = new THREE.PlaneGeometry(0.9, 0.26, 3, 1).translate(-0.5, 1.92, 0), P = rag.attributes.position; for (let i = 0; i < P.count; i++) { const u = -P.getX(i); P.setZ(i, 0.12 * Math.sin(u * 5)); P.setY(i, P.getY(i) * 1 + (1.92 - P.getY(i)) * u * 0.7 - 0.06 * u); } add(rag, '#d6832f'); const g = mergeAll(L); g.computeVertexNormals(); return g; });
}
function layPosts(root) {
  RW.rows = RW_POST.z.map(z => { const m = new THREE.InstancedMesh(postShape(), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })), RW_POST.n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m); return m; }); RW.lap = -1; RW.key = ''; RW.snapped.clear();
}
function viewPosts() {
  const lap = Math.floor(CV.at / RW_POST.lap), off = CV.at - lap * RW_POST.lap, still = CV.want < 1 && G.roll.v < 1, key = [lap, still, RW.snapped.size].join(); RW.rows[0].visible = !LR.wyrm; for (const m of RW.rows) m.position.x = -off;
  if (key === RW.key) return; RW.key = key; const q = cvD; RW.rows.forEach((m, r) => { for (let i = 0; i < RW_POST.n; i++) { const id = i % 4 + r * 4, x = RW_POST.from + i * RW_POST.gap, hide = RW.snapped.has(r + ':' + (i + lap * 4)) || still && r && x - off > 42 && x - off < 90; q.position.set(x + (id * 7 % 5 - 2) * 0.16, hide ? -9 : 0, RW_POST.z[r] + (id * 3 % 4 - 1.5) * 0.14); q.rotation.set(0.05 * (id % 3 - 1), 0, 0.07 * (id * 5 % 4 - 1.5)); q.scale.setScalar(0.92 + 0.07 * (id % 4)); q.updateMatrix(); m.setMatrixAt(i, q.matrix); } m.instanceMatrix.needsUpdate = true; });
  q.scale.setScalar(1);
}
function snapPosts() { // through a post with the buggy: it breaks like a biscuit
  const k = G.kart; if (!k || (k.air || 0) > 1.6 || !RW.rows.length) return; const x = G.player.x / PX, z = G.player.y / PX, lap = Math.floor(CV.at / RW_POST.lap), off = CV.at - lap * RW_POST.lap;
  RW_POST.z.forEach((pz, r) => { if (Math.abs(z - pz) > 1.15 || !RW.rows[r].visible) return; const i = Math.round((x + off - RW_POST.from) / RW_POST.gap), id = r + ':' + (i + lap * 4), px = RW_POST.from + i * RW_POST.gap - off; if (i < 0 || i >= RW_POST.n || Math.abs(px - x) > 1.3 || RW.snapped.has(id)) return; if (RW.snapped.size > 40) RW.snapped.clear(); RW.snapped.add(id); sfx('thump', 0.5); kHiss(0.12, 0.3, 'bandpass', 2400, 900, 0, 0, 1.2); shakeCamera(4); sparks(px * PX, pz * PX, '#c89a62', 14, 1.1, -1, 0, 1.2); sandPuffs(px, pz, 3); });
}

// ---------- Ribbons ----------

function layRibbons(root) {
  const L = [], R0 = [], C = [], I = [], c = new THREE.Color(), N = 14, add = (x, y, z, len, wide, col) => { const b = L.length / 3, s = L.length * 0.37 % 6; c.set(col); for (let i = 0; i <= N; i++) for (const v of [-1, 1]) { L.push(x - 70, y, z); R0.push(i / N, v, len, wide + s * 10); C.push(c.r, c.g, c.b); } for (let i = 0; i < N; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
  for (const [x, y, a, b] of [[WAGON.arms + 5.2, 9.5, '#d6432b', '#f0d8a8'], [WAGON.jars + 5.2, 9.9, '#2b8088', '#f0c050'], [WAGON.prow - 1.6, 13.5, '#d6432b', '#f0c050']]) { add(x, y, 0, 4.4, 0.24, a); add(x, y - 0.5, 0, 3.4, 0.2, b); }
  for (const s of [-1, 1]) { add(WAGON.tail - 4.6, 2.95, s * 2.6, 1.7, 0.13, '#d6832f'); add(WAGON.shop - 4.8, 3.6, s * 2.72, 1.7, 0.13, '#2b8088'); add(WAGON.shop + 4.8, 3.6, s * 2.72, 1.7, 0.13, '#d6432b'); add(WAGON.arms + 2.2, 3.8, s * 5.1, 1.5, 0.12, '#f0c050'); add(WAGON.prow + 4.4, 1.0, s * 1.5, 1.6, 0.13, '#d6432b'); }
  const g = track(new THREE.BufferGeometry()), A = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); A('position', L, 3); A('normal', L.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3); A('rib', R0, 4); A('color', C, 3); g.setIndex(I);
  const m = track(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, emissive: '#7a4a20', emissiveIntensity: 0.18 })); m.onBeforeCompile = s => { s.uniforms.uRibT = DUST_U.uT; s.uniforms.uRibV = RW_U.uV; s.vertexShader = 'attribute vec4 rib; uniform float uRibT, uRibV;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float u = rib.x, sd = floor(rib.w), wd = fract(rib.w), l = rib.z, k = 0.25 + 0.75 * uRibV; transformed.x -= u * l * (0.2 + 0.8 * uRibV); transformed.y += rib.y * wd * (1.0 - 0.72 * u) - u * l * (0.92 - 0.82 * uRibV) + 0.09 * l * u * sin(u * 5.0 - uRibT * 11.0 * k + sd); transformed.z += 0.13 * l * u * sin(u * 7.0 - uRibT * 17.0 * k + sd * 1.7) + 0.05 * l * u * sin(u * 13.0 - uRibT * 29.0 * k + sd); }`); }; m.customProgramCacheKey = () => 'ribbon';
  const o = new THREE.Mesh(g, m); o.position.set(70, 0, CV.mid); o.frustumCulled = false; o.castShadow = true; root.add(o);
}

// ---------- Every frame ----------

function layWind(root) { sandStreaks(root); layPosts(root); layRibbons(root); }
function viewWind(dt) {
  const v = G.roll.v; RW_U.uPh.value = (RW_U.uPh.value + dt * (2.5 + v * 0.85)) % 1e5; RW_U.uRun.value = (RW_U.uRun.value + dt * v * 1.12) % 9600; RW_U.uV.value = clamp((v - 1) / 11, 0, 1); RW_U.uCam.value.copy(R.camera.position);
  RW.streaks.visible = v > 1; if (DG.line && DG.line.road && dt) { DG.line.x -= v * dt * 0.5; DG.line.m.position.x -= v * dt * 0.5; } viewPosts(); if (G.kart && G.kart.kind === 'sail' && R.kart && R.kartKind === 'sail') { if (!R.kart.userData.trail) buggyTrail(R.kart); R.kart.userData.trail.visible = !(G.kart.air > 0.2); } if (LR.skid && LR.skid.v) { if (!LR.skid.v.userData.trail) buggyTrail(LR.skid.v); } if (dt) snapPosts();
}
// The sand off the buggy's own wheels: hung on the model by the ride (js/longroad.js, roadBuggy).
function buggyTrail(v) { v.userData.trail = windTrail('buggy', BUGGY_TRAIL, v); return v; }
