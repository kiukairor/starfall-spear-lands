// The drowned court of Nocturne: the guests of an evening that never ended. Tall, thin, robed, crowned or veiled, and without faces.
// They cannot be hurt and they hurt nobody. They are cold, and your lantern is the only warm thing they have seen for nine hundred
// years: one long breath, and it is out. They drift slowly along their own lines and turn towards a light for at most eight metres.
// Hush gives them what they do not get: they bow their heads and sleep, standing.
//   hushGhosts(x, z, r)   true if somebody fell asleep     GH.seat = i => [x, y, z, a]   where each one stands instead (the stair, js/moonrise.js)

const GH = { list: [], world: null, seat: null, said: 0, t: 0 };
// Each line: from, to. The first twelve are always there; six more on the middle level, six more on the hard one.
const GHOST_LINES = [[62, 104, 67, 117], [59, 115, 66, 106], [47, 121, 54, 114], [31, 108, 39, 118], [28, 119, 34, 110], [13, 108, 21, 101], [111, 88, 121, 80], [104, 74, 113, 66], [99, 63, 108, 60], [112, 53, 116, 44], [114, 33, 122, 28], [87, 38, 94, 34],
  [37, 95, 42, 103], [26, 101, 33, 93], [49, 111, 43, 104], [124, 79, 117, 74], [106, 47, 101, 58], [101, 31, 110, 25],
  [70, 101, 74, 108], [16, 84, 24, 80], [56, 121, 49, 126], [97, 49, 91, 53], [126, 34, 119, 38], [96, 27, 91, 20]];
const GHOST_TALK = []; // they do not speak

function ghostCount() { return [12, 18, 24][nightLevel()]; }
function makeGhosts() {
  GH.list = GHOST_LINES.map(([x0, z0, x1, z1], i) => ({ i, a: [x0, z0], b: [x1, z1], k: (i * 0.37) % 1, dir: i % 2 ? 1 : -1, x: x0, z: z0, y: 1.1, face: 0, st: 'drift', t: 0, cd: 2 + i % 3, sleep: 0, cap: 0, puff: 0, seed: i * 2.1, squash: 0, wave: 0 }));
}
const gone = new THREE.Matrix4().makeScale(0, 0, 0);
// One of them, 2.5 m tall, feet at y = 0, looking along +z. Vertex colour g: how much of the cloth is left (it thins out towards the hem);
// attribute part: 0 always there, 1 veil, 2 crown, 3 high pointed hat, 4 wide collar. The poses are bent in the vertex shader.
function courtShape() {
  const P = [], C = [], K = [], I = [], M = [], add = (g, part, shade, thin, keep) => { g.computeVertexNormals(); const p = g.attributes.position, m = g.attributes.normal, ix = g.index.array, o = P.length / 3; for (let i = 0; i < p.count; i++) { const y = p.getY(i); P.push(p.getX(i), y, p.getZ(i)); M.push(m.getX(i), m.getY(i), m.getZ(i)); const f = thin ? clamp((y - 0.02) / 0.75, 0, 1) : 1; C.push(shade, f, 1); K.push(part); } for (let i = 0; i < ix.length; i += 3) { if (keep) { const q = [0, 1, 2].map(k => ix[i + k]), av = f => (p[f](q[0]) + p[f](q[1]) + p[f](q[2])) / 3; if (!keep(av('getX'), av('getY'), av('getZ'))) continue; } I.push(o + ix[i], o + ix[i + 1], o + ix[i + 2]); } };
  const N = 44, robe = [[0.50, 0], [0.47, 0.10], [0.40, 0.35], [0.325, 0.68], [0.255, 1.0], [0.195, 1.24], [0.180, 1.36], [0.196, 1.5], [0.225, 1.66], [0.235, 1.78], [0.205, 1.88], [0.115, 1.955], [0.072, 2.0], [0.066, 2.06]], skin = (prof, fold, flat, seed) => { const p = [], ix = []; prof.forEach(([r, y], j) => { const w = fold * Math.pow(1 - Math.min(1, y / 1.55), 0.8); for (let i = 0; i <= N; i++) { const a = i / N * TAU, f = 1 + w * (0.10 * Math.cos(a * 9 + seed) + 0.06 * Math.cos(a * 15 + 2 * seed + y * 1.4) + 0.05 * Math.sin(a * 4 + seed)); p.push(Math.sin(a) * r * f, y, Math.cos(a) * r * f * flat - (y < 1.2 ? 0.10 * (1 - y / 1.2) * (Math.cos(a) < 0 ? 1.4 : 0.2) : 0)); } }); for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); return q; };
  add(skin(robe, 1, 0.80, 0.4), 0, 0.78, true);
  // Sleeves that hang to the knees, hands folded somewhere inside them.
  for (const s of [-1, 1]) { const pts = [[0.215, 1.80, 0], [0.27, 1.60, 0.02], [0.265, 1.40, 0.07], [0.18, 1.26, 0.17], [0.07, 1.22, 0.215]].map(q => new THREE.Vector3(q[0] * s, q[1], q[2])), c = new THREE.CatmullRomCurve3(pts), t = new THREE.TubeGeometry(c, 12, 0.062, 10), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 11) / 12, m = c.getPointAt(Math.min(1, k)), g = 0.85 + 0.75 * k * k; p.setXYZ(i, m.x + (p.getX(i) - m.x) * g, m.y + (p.getY(i) - m.y) * g, m.z + (p.getZ(i) - m.z) * g); } add(t, 0, 0.74, false);
    const h = new THREE.PlaneGeometry(0.16, 0.62, 5, 8), q = h.attributes.position; for (let i = 0; i < q.count; i++) { const v = (0.31 - q.getY(i)) / 0.62, x = q.getX(i); q.setXYZ(i, s * (0.12 + 0.02 * v) + x * (0.75 + 0.5 * v), 1.24 - v * 0.60, 0.20 + 0.03 * Math.sin(x * 34) * v - 0.05 * v); } add(h, 0, 0.66, false); }
  // The head: a hood of cloth, and a hollow in it where a face should be.
  const skull = new THREE.SphereGeometry(1, 20, 16), sp = skull.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i); sp.setXYZ(i, x * 0.112, 2.185 + y * 0.165, z * 0.128 - (z > 0.55 ? (z - 0.55) * 0.10 : 0)); } add(skull, 0, 0.80, false);
  const hollow = new THREE.SphereGeometry(1, 14, 12); hollow.scale(0.068, 0.108, 0.05); hollow.translate(0, 2.165, 0.088); add(hollow, 0, 0.0, false);
  const veil = [[0.36, 1.32], [0.315, 1.5], [0.27, 1.7], [0.235, 1.84], [0.17, 1.98], [0.150, 2.10], [0.146, 2.22], [0.120, 2.33], [0.06, 2.385], [0.004, 2.395]], vq = skin(veil, 0.0, 0.92, 1), vp = vq.attributes.position; for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), y = vp.getY(i), z = vp.getZ(i), a = Math.atan2(x, z), w = clamp((2.0 - y) / 0.7, 0, 1); vp.setXYZ(i, x * (1 + 0.10 * w * Math.cos(a * 11)), y - 0.06 * w * Math.cos(a * 11), z * (1 + 0.10 * w * Math.cos(a * 11))); }
  add(vq, 1, 0.92, false, (x, y, z) => !(z > 0 && Math.abs(Math.atan2(x, z)) < 0.62 && y < 2.29));
  { const L = [new THREE.CylinderGeometry(0.128, 0.122, 0.045, 24, 1, true).translate(0, 2.29, -0.005)]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = i % 2 ? 0.10 : 0.19, c = new THREE.ConeGeometry(0.018, h, 5); c.translate(Math.sin(a) * 0.128, 2.31 + h / 2, Math.cos(a) * 0.128 - 0.005); L.push(c); } for (const g of L) add(g, 2, 0.62, false); }
  { const c = new THREE.CylinderGeometry(0.012, 0.125, 0.62, 18, 4, true); c.rotateX(-0.42); c.translate(0, 2.55, -0.14); add(c, 3, 0.7, false); const v = new THREE.PlaneGeometry(0.34, 1.15, 5, 10), q = v.attributes.position; for (let i = 0; i < q.count; i++) { const k = (0.575 - q.getY(i)) / 1.15, x = q.getX(i); q.setXYZ(i, x * (0.25 + 1.0 * k), 2.80 - 1.15 * k, -0.27 - 0.12 * Math.sin(k * 2.6) + 0.03 * Math.sin(x * 30) * k); } add(v, 3, 0.86, false); }
  { const c = new THREE.CylinderGeometry(0.30, 0.10, 0.20, 26, 1, true), q = c.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), up = q.getY(i) > 0 ? 1 : 0; q.setXYZ(i, q.getX(i), 2.0 + q.getY(i) * (Math.cos(a) > 0.55 ? 0.2 : 1) + 0.012 * up * Math.cos(a * 17), q.getZ(i) * 0.9 - 0.03); } add(c, 4, 0.9, false); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return g;
}
// cloth: how it is lit. The pose of each one: x bowed head and back, y kneeling, z leaning out to breathe, w which dress (0 to 3).
function courtCloth(o, stone_, whole) { // whole: a figure in one piece (court.glb), it has no parts to choose from
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide, vertexColors: true }, o)); m.userData.T = SC_TIME; m.userData.made = [o, stone_];
  m.onBeforeCompile = s => {
    s.uniforms.T_ = SC_TIME; s.vertexShader = 'attribute vec4 pose; ' + (whole ? 'const float part = 0.0;' : 'attribute float part;') + ' uniform float T_; varying float vThin;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vThin = color.g; vColor.rgb = vec3(color.r);').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float kind = floor(pose.w + 0.5); if (part > 0.5 && (kind > 4.5 ? abs(part - 3.0) < 0.5 : abs(part - 1.0 - kind) > 0.5)) transformed *= 0.0; else {
        float y = transformed.y, sway = ${stone_ ? '0.0' : '1.0'}, seed = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.4;
        transformed.x += sway * 0.035 * sin(T_ * 1.1 + y * 2.6 + seed) * (1.0 - smoothstep(0.2, 1.5, y)); transformed.z += sway * 0.05 * sin(T_ * 0.8 + y * 2.0 + seed * 1.7) * (1.0 - smoothstep(0.2, 1.5, y));
        float bend = pose.x * 0.95 + pose.z * 0.55 + pose.y * 0.35, k = smoothstep(1.25, 2.1, y) * bend; float dy = y - 1.25, cs = cos(k), sn = sin(k); if (dy > 0.0) { float z0 = transformed.z; transformed.y = 1.25 + dy * cs - z0 * sn; transformed.z = z0 * cs + dy * sn; }
        transformed.y -= pose.y * 0.62 * smoothstep(0.0, 1.2, y); transformed.xz *= 1.0 + pose.y * 0.32 * (1.0 - smoothstep(0.0, 1.0, y)); transformed.z += pose.y * 0.22 * smoothstep(0.1, 0.6, y) * (1.0 - smoothstep(0.7, 1.3, y)); } }`);
    s.fragmentShader = 'varying float vThin;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb *= 0.12;\n ${stone_ ? '' : 'if (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vThin * vThin * 1.15 * smoothstep(0.8, 2.3, length(vViewPosition))) discard;'}`);
  }; m.customProgramCacheKey = () => 'court' + (stone_ ? 1 : 0) + (whole ? 'w' : ''); return m;
}
const courtBody = () => geo('gh-court', courtShape);
function courtMesh(n, m, plain) { const ge = courtBody().clone(); track(ge); const pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); pose.setUsage(THREE.DynamicDrawUsage); ge.setAttribute('pose', pose); const o = new THREE.InstancedMesh(ge, track(m), n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; for (let i = 0; i < n; i++) o.setMatrixAt(i, gone); o.userData.pose = pose; if (!plain) { o.userData.dress = m.userData.made; COURT.sets.push(o); } return o; }
// The real figures (assets/court.js): crowned, veiled and horned, three draw calls for every set. The simple ones above keep the books (where, which pose)
// and are what you see until the picture data has arrived.
const COURT = { gltf: null, ask: null, sets: [] };
function askCourt() { if (COURT.ask || !window.SF_ASSETS || !SF_ASSETS.court) return; COURT.ask = parseGlb('court').then(g => { SF_ASSETS.court = null; COURT.gltf = g; }).catch(e => { COURT.failed = true; for (const o of COURT.sets) o.count = o.instanceMatrix.count; console.warn('The court stays simple:', e); }); }
function dressCourt(o) {
  const n = o.instanceMatrix.count, [col, stone_] = o.userData.dress; o.userData.parts = ['veiled', 'crowned', 'horned'].map((kind, k) => {
    let src = null; COURT.gltf.scene.traverse(q => { if (q.isMesh && q.name === 'Court_' + kind + (stone_ ? '_stone' : '')) src = q; }); const list = []; for (let i = 0; i < n; i++) if (i % 3 === k) list.push(i); if (!src || !list.length) return null;
    const S = src.material, m = track(courtCloth(Object.assign({}, col, { map: S.map, normalMap: S.normalMap, roughnessMap: S.roughnessMap, metalnessMap: S.metalnessMap, metalness: 1, roughness: 1 }), stone_, true)); if (!S.userData.kept) { S.userData.kept = true; if (S.map) S.map.encoding = THREE.sRGBEncoding; }
    const ge = track(new THREE.BufferGeometry()); ge.setIndex(src.geometry.index); for (const a in src.geometry.attributes) ge.setAttribute(a, src.geometry.attributes[a]); const pose = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4); pose.setUsage(THREE.DynamicDrawUsage); ge.setAttribute('pose', pose);
    const q = new THREE.InstancedMesh(ge, m, list.length); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = o.castShadow; q.receiveShadow = o.receiveShadow; q.userData = { list, pose, where: o.userData.where }; o.add(q); return q;
  }).filter(Boolean); o.count = 0; if (!o.userData.where) o.layers.disableAll(); o.userData.seen = [-1, -1];
}
function viewCourt() { // after everybody has moved
  if (!COURT.sets.length) return; askCourt(); if (!COURT.gltf) { if (bodySoon('court', COURT)) for (const o of COURT.sets) o.count = 0; return; }
  for (const o of COURT.sets) {
    if (!o.userData.parts) dressCourt(o); if (!o.visible) continue; const A = o.instanceMatrix, B = o.userData.pose, s = o.userData.seen; if (s[0] === A.version && s[1] === B.version) continue; s[0] = A.version; s[1] = B.version;
    for (const q of o.userData.parts) { const { list, pose } = q.userData, M = q.instanceMatrix; for (let j = 0; j < list.length; j++) { const i = list[j]; for (let k = 0; k < 16; k++) M.array[j * 16 + k] = A.array[i * 16 + k]; for (let k = 0; k < 4; k++) pose.array[j * 4 + k] = B.array[i * 4 + k]; } M.needsUpdate = pose.needsUpdate = true; }
  }
}
function buildGhosts(g) {
  const n = GHOST_LINES.length, body = courtMesh(n, courtCloth({ color: '#cdd6e6', emissive: '#707a88', emissiveIntensity: 0.07 })); body.castShadow = false; g.add(body); GH.V = { body };
}

// One long breath, out of a very cold place.
const longBreath = (pan = 0, k = 1) => { if (!AUDIO.ctx || !NATURE.out) return; if (eerie('courtBreath', k, pan)) return; hiss(1.6, 0.16 * k, 'bandpass', 900, 260, 0, pan, 0.9); hiss(1.9, 0.07 * k, 'lowpass', 500, 160, 0.1, pan, 0.8); voice('sine', 92, 74, 1.8, 0.07 * k, 0.05, pan, 0.4); };
function hushGhosts(x, z, r) { let n = 0; GH.list.slice(0, ghostCount()).forEach(q => { if (Math.hypot(q.x - x, q.z - z) < r && q.sleep <= 0 && q.st !== 'seat') { q.sleep = 12 + n * 0.3; q.st = 'sleep'; q.t = 0; n++; } }); if (n) { GH.slept = (GH.slept || 0) + n; if (typeof caseHush === 'function') caseHush(n); } return n > 0; }
const GH_BREATH = [2.2, 1.8, 1.4]; // seconds it takes them to draw it: long enough to step back
const GH_LURE = { x: 0, z: 0, on: false }; // Zapachou: they are fonder of him than of any lantern
function stepGhosts(dt) {
  if (GH.world !== R.world) { GH.world = R.world; makeGhosts(); } GH.t += dt; const p = G.player, hx = p.x / PX, hz = p.y / PX, peace = morningCame(), day = peace && nightAmount() < 0.5, lvl = nightLevel(), N = ghostCount();
  const home = Math.hypot(hx - REFUGE.x, hz - REFUGE.z) < 17, lure = zapWith() ? [BD.x / PX, BD.y / PX] : null, quiet = G.cine || G.dialogue || G.kart || home || p.depth > 0.6 || !!nightBook().tree && Math.hypot(hx - BELLTREE.x, hz - BELLTREE.z) < 14;
  for (const q of GH.list) {
    if (q.i >= N || day && !GH.seat) { q.st = 'none'; q.pond = 0; continue; } if (q.st === 'none') q.st = 'drift'; q.t += dt; q.cd -= dt; q.puff = Math.max(0, q.puff - dt * 2.2); q.wave = Math.max(0, q.wave - dt); q.cap += ((q.sleep > 0 || day || GH.seat ? 1 : 0) - q.cap) * Math.min(1, dt * 6);
    if (peace && !GH.seat) { // in the nights after: they stand round the pond and look at the moon in the water
      const a = q.i / N * TAU + 0.13, R1 = 9.6 + 1.1 * (q.i % 2), x = POND.x + Math.cos(a) * R1, z = POND.z + Math.sin(a) * R1; q.st = 'drift'; q.sleep = 0; if (!q.pond) { q.pond = 1; q.x = x; q.z = z; } q.x = x; q.z = z; q.face = Math.atan2(POND.z - z, POND.x - x); q.y = 1.05 + Math.max(0, terrainY(x, z) - hillAt(x, z)); q.pose = 0.35; continue;
    }
    if (GH.song && Math.hypot(q.a[0] - GH.song.x, q.a[1] - GH.song.z) < 60) { const a = q.i * 2.4, tx = GH.song.x + Math.cos(a) * (4.2 + q.i % 3 * 0.8), tz = GH.song.z + Math.sin(a) * (4.2 + q.i % 3 * 0.8), dx = tx - q.x, dz = tz - q.z, l = Math.hypot(dx, dz), v = Math.min(3.4, l); q.st = 'drift'; q.sleep = 0; if (l > 0.05) { q.x += dx / l * v * dt; q.z += dz / l * v * dt; } q.pose = l < 2 ? 0.45 : 0.1; q.face = lerpAngle(q.face, l < 2 ? Math.atan2(GH.song.z - q.z, GH.song.x - q.x) : Math.atan2(dz, dx), Math.min(1, dt * 3)); q.y += (1.05 + Math.max(0, terrainY(q.x, q.z) - hillAt(q.x, q.z)) - q.y) * Math.min(1, dt * 2.5); q.songs = true; continue; } if (q.songs) { q.songs = false; q.pose = 0; }
    if (GH.seat) { const s = GH.seat(q.i); if (s) { q.st = 'seat'; q.sleep = 0; const k = Math.min(1, dt * 1.6); q.x += (s[0] - q.x) * k; q.z += (s[2] - q.z) * k; q.y += (s[1] - q.y) * k; q.face = lerpAngle(q.face, Math.atan2(hz - q.z, hx - q.x), Math.min(1, dt * 3)); continue; } }
    if (q.st === 'seat') { q.st = 'drift'; q.t = 0; }
    const d = Math.hypot(hx - q.x, hz - q.z), mid = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], ground = Math.max(0, terrainY(q.x, q.z) - hillAt(q.x, q.z));
    if (q.sleep > 0 || day) { if (!day) { q.sleep -= dt; if (q.sleep <= 0) { q.st = 'drift'; q.t = 0; q.cd = 4; } } q.y += ((day ? 1.25 : 1.35) + ground + 0.06 * Math.sin(GH.t * 1.5 + q.seed) - q.y) * Math.min(1, dt * 2); continue; }
    const T = lure && Math.hypot(lure[0] - q.x, lure[1] - q.z) < 7 ? { x: lure[0], z: lure[1], zap: true } : !peace && !quiet && hasLantern() && LN.lit && d < 9 + lvl ? { x: hx, z: hz } : null, off = Math.hypot(q.x - mid[0], q.z - mid[1]), reach = 8 + Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]) / 2;
    if (q.st === 'blow') { // cheeks full: now is the moment to be somewhere else
      q.puff += dt * 2.2 + dt / GH_BREATH[lvl]; q.puff = Math.min(1, q.puff); q.face = lerpAngle(q.face, Math.atan2(hz - q.z, hx - q.x), Math.min(1, dt * 9)); if (q.t > GH_BREATH[lvl]) { q.st = 'away'; q.t = 0; q.cd = [16, 11, 7][lvl]; q.puff = 0; if (d < 2.9 && !quiet && blowOut('ghost')) { if (typeof caseBlown === 'function') caseBlown(); } }
    } else if (q.st === 'away') { const a = Math.atan2(q.z - hz, q.x - hx); q.x += Math.cos(a) * 1.5 * dt; q.z += Math.sin(a) * 1.5 * dt; q.face = lerpAngle(q.face, a, Math.min(1, dt * 4)); if (q.t > 3.4) { q.st = 'drift'; q.t = 0; } }
    else if (T && q.cd < 0 && off < reach) {
      const dx = T.x - q.x, dz = T.z - q.z, l = Math.hypot(dx, dz) || 1, v = T.zap ? 1.3 : [1.35, 2.0, 2.7][lvl]; if (q.st !== 'come') { q.st = 'come'; q.t = 0; if (AUDIO.ctx && NATURE.out && d < 14) voice('sine', 146, 139, 2.6, 0.05, 0, clamp((q.x - hx) / 10, -0.8, 0.8), 0.8); }
      if (l > (T.zap ? 1.4 : 1.5)) { q.x += dx / l * v * dt; q.z += dz / l * v * dt; } q.face = lerpAngle(q.face, Math.atan2(dz, dx), Math.min(1, dt * 5)); if (!T.zap && d < 2) { q.st = 'blow'; q.t = 0; if (AUDIO.ctx && NATURE.out) longBreath(clamp((q.x - hx) / 6, -0.7, 0.7)); }
    } else { // along the line, back and forth
      q.st = 'drift'; const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1; q.k += q.dir * 0.5 / L * dt; if (q.k > 1) { q.k = 1; q.dir = -1; } if (q.k < 0) { q.k = 0; q.dir = 1; } const tx = mix(q.a[0], q.b[0], q.k), tz = mix(q.a[1], q.b[1], q.k), dx = tx - q.x, dz = tz - q.z, l = Math.hypot(dx, dz), v = Math.min(0.9, l * 1.2); if (l > 0.01) { q.x += dx / l * v * dt; q.z += dz / l * v * dt; } q.face = lerpAngle(q.face, peace && d < 7 ? Math.atan2(hz - q.z, hx - q.x) : Math.atan2(dz || 0.01, dx || 0.01), Math.min(1, dt * 1.8)); if (peace && d < 6 && q.cd < 0) { q.cd = 9; q.wave = 1.6; }
    }
    q.y += (1.05 + ground + 0.16 * Math.sin(GH.t * 1.3 + q.seed) + (q.st === 'blow' ? 0.25 : 0) - q.y) * Math.min(1, dt * 2.5);
  }
}
const ghM = new THREE.Matrix4(), ghQ = new THREE.Quaternion(), ghP = new THREE.Vector3(), ghS = new THREE.Vector3(), ghE = new THREE.Euler();
function viewGhosts(dt) {
  const V = GH.V; if (!V) return; const pose = V.body.userData.pose, still = Math.min(1, dt * 1.7); for (const q of GH.list) {
    if (q.st === 'none' || GH.hide) { V.body.setMatrixAt(q.i, gone); continue; }
    const asleep = q.sleep > 0, bow = asleep ? 1 : q.pose || (q.st === 'seat' ? 0.12 + 0.55 * (q.doff || 0) : 0.06 + 0.05 * Math.sin((GH.t + LIVE.t) * 0.6 + q.seed)), kneel = q.st === 'seat' ? q.doff || 0 : 0, lean = q.st === 'blow' ? q.puff : q.st === 'come' ? 0.18 : 0;
    q.bow = (q.bow || 0) + (bow - (q.bow || 0)) * still; q.kneel = (q.kneel || 0) + (kneel - (q.kneel || 0)) * still; q.lean = (q.lean || 0) + (lean - (q.lean || 0)) * Math.min(1, dt * 3.4);
    ghE.set(0, Math.PI / 2 - q.face, 0, 'YXZ'); ghQ.setFromEuler(ghE); const tall = 0.94 + 0.16 * ((q.i * 0.618) % 1); ghP.set(q.x, q.y - 1.05 + 0.10 * (1 - q.kneel), q.z); ghS.set(1, tall, 1); V.body.setMatrixAt(q.i, ghM.compose(ghP, ghQ, ghS)); pose.setXYZW(q.i, q.bow, q.kneel, q.lean, q.i % 4);
  }
  V.body.instanceMatrix.needsUpdate = pose.needsUpdate = true;
}
