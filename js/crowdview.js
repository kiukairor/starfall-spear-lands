// EARTH, everybody on foot (pictures; the rules are in js/crowd.js). Within about 25 m a person has a body of their own, from a pool that is built
// once and handed on; farther away they are a dark coat under an umbrella, all of them one instanced mesh. The umbrella is the same
// near and far, and the coat dissolves over the body that takes its place, so nobody sees the change.

const CV2 = { bodies: [], coats: null, tops: null, world: null, hv: -1, buildT: 0, pickT: 0 };
const CROWD_LOOKS = [
  { figure: 'man', skin: '#c69a7a', shirt: '#6a665c', pants: '#36383e', hair: 'short', hairColor: '#2e2722', beard: 'stubble', wear: ['coat', 'scarf'], trim: '#4d3a34' },
  { figure: 'woman', skin: '#d4a88a', shirt: '#7a7468', pants: '#3a383e', hair: 'bun', hairColor: '#4a372a', wear: ['coat', 'long'], trim: '#5a4a3a' },
  { figure: 'stout', skin: '#b88a6a', shirt: '#5a5a58', pants: '#403e3c', hair: 'bald', hairColor: '#8a8680', beard: 'moustache', hat: 'brim', wear: ['coat', 'scarf'], trim: '#3a4a44', old: true },
  { figure: 'woman', skin: '#8a5c42', shirt: '#8a8070', pants: '#2a2c32', hair: 'bob', hairColor: '#17130f', wear: ['parka'], trim: '#3a3f44' },
  { figure: 'man', skin: '#7a4e38', shirt: '#74706a', pants: '#282a30', hair: 'short', hairColor: '#14110f', wear: ['jacket', 'scarf'], trim: '#5a5040' },
  { figure: 'woman', skin: '#caa088', shirt: '#6c6a70', pants: '#3e3a3a', hair: 'side', hairColor: '#9a958c', wear: ['coat', 'long', 'glasses'], trim: '#4a4448', old: true },
  { figure: 'man', skin: '#cfa284', shirt: '#7c7668', pants: '#1f2126', hair: 'tousled', hairColor: '#6a4a30', beard: 'short', wear: ['parka'], trim: '#4a4438' },
  { figure: 'woman', skin: '#b98262', shirt: '#6a6458', pants: '#393b40', hair: 'braids', hairColor: '#2a1c14', wear: ['jacket', 'scarf'], trim: '#6a4a3c' },
];

function umbrellaGeometry() { // eight ribs, cloth stretched between them, and the crook in the hand at 0, 0, 0
  const RIBS = 8, P = 4, rings = 5, n = RIBS * P, pos = [], col = [], idx = [], R0 = 0.56, H = 0.2, base = 0.70; /* high enough for the face under it */
  for (let r = 0; r <= rings; r++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, t = r / rings, s = Math.abs(Math.sin(a * RIBS / 2)), sag = s * t * t, q = R0 * Math.sin(t * 1.35) / Math.sin(1.35) * (1 - 0.07 * sag); pos.push(Math.cos(a) * q, base + H * Math.cos(t * 1.45) + 0.035 * sag * t - 0.012 * s * t, Math.sin(a) * q); const c = 0.72 + 0.28 * (1 - s) * t; col.push(c, c, c); }
  for (let r = 0; r < rings; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const cloth = new THREE.BufferGeometry(); cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cloth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cloth.setIndex(idx); cloth.computeVertexNormals();
  const tint = (g, c) => { const q = g.index ? g.toNonIndexed() : g, k = q.attributes.position.count; q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k * 3).fill(c), 3)); return q; };
  const L = [cloth.toNonIndexed(), tint(new THREE.CylinderGeometry(0.007, 0.007, 0.95, 5).translate(0, 0.45, 0), 2.2), tint(new THREE.CylinderGeometry(0.003, 0.006, 0.07, 5).translate(0, base + H + 0.03, 0), 2), tint(new THREE.TorusGeometry(0.035, 0.011, 5, 9, Math.PI).rotateX(Math.PI).translate(0.035, -0.03, 0), 3)];
  for (let i = 0; i < RIBS; i++) { const a = i / RIBS * TAU; L.push(tint(new THREE.BoxGeometry(0.3, 0.005, 0.005).rotateZ(0.42).translate(0.15, base - 0.0, 0).rotateY(-a), 2.4)); }
  return THREE.BufferGeometryUtils.mergeBufferGeometries(L);
}
function coatGeometry() { // somebody 1.72 m tall, seen from 25 m and more: coat, legs that walk, a head bent forward, one arm up at the crook
  const L = [], add = (g, limb, c) => { const q = g.index ? g.toNonIndexed() : g, k = q.attributes.position.count, C = new Float32Array(k * 3), m = new Float32Array(k).fill(limb); q.deleteAttribute('uv'); tmpColor.set(c); for (let i = 0; i < k; i++) { const s = 0.7 + 0.3 * (0.5 + 0.5 * q.attributes.normal.getY(i)); C[i * 3] = tmpColor.r * s; C[i * 3 + 1] = tmpColor.g * s; C[i * 3 + 2] = tmpColor.b * s; } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setAttribute('limb', new THREE.BufferAttribute(m, 1)); L.push(q); };
  const v = (x, y) => new THREE.Vector2(x, y), coat = new THREE.LatheGeometry([v(0.0, 0.56), v(0.24, 0.55), v(0.225, 0.75), v(0.2, 1.0), v(0.215, 1.2), v(0.22, 1.33), v(0.17, 1.42), v(0.085, 1.47), v(0.075, 1.5), v(0, 1.5)].map(q => q), 12); coat.scale(1, 1, 0.66); add(coat, 0, '#ffffff');
  add(placed(new THREE.SphereGeometry(1, 10, 8), 0, 1.6, 0.03, 0.2, 0, 0, 0.085, 0.115, 0.1), 3, '#b08a70'); add(placed(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI * 0.55), 0, 1.622, 0.012, -0.25, 0, 0, 0.096, 0.115, 0.112), 3, '#241d18');
  for (const s of [-1, 1]) { add(placed(new THREE.CylinderGeometry(0.075, 0.05, 0.62, 7), s * 0.095, 0.37, 0), s < 0 ? 1 : 2, '#26272b'); add(placed(new THREE.BoxGeometry(0.085, 0.07, 0.24), s * 0.095, 0.04, 0.045), s < 0 ? 1 : 2, '#14141a'); }
  add(placed(new THREE.CylinderGeometry(0.052, 0.045, 0.56, 7), 0.235, 1.07, 0.0, 0, 0, 0.1), 0, '#ffffff'); // the arm that hangs
  add(placed(new THREE.CylinderGeometry(0.045, 0.055, 0.3, 7), -0.215, 1.2, 0.07, -0.5, 0, -0.1), 0, '#ffffff'); add(placed(new THREE.CylinderGeometry(0.036, 0.045, 0.24, 7), -0.19, 1.1, 0.2, 1.1, 0, 0), 0, '#ffffff'); // and the arm that holds
  return THREE.BufferGeometryUtils.mergeBufferGeometries(L);
}
function crowdMeshes() {
  const max = 180;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.7 });
  m.onBeforeCompile = s => {
    // limb: 0 body, 1 and 2 legs, 3 in its own colour; the shapes of today (js/todayfar.js) add 8 x their colour (0 top, 1 trousers, 2 skin, 3 hair or hat, 4 second shade of the top, 7 own) and use 4 and 5 for the arms, 6 for the right forearm; behind the point: how much it hangs on it.
    // act: step, how far the legs go, how much of the shape has dissolved (+2: the right hand holds an umbrella). dress: four colours, each in one number.
    if (typeof EL !== 'undefined' && EL.u && EL.u.uGlow) { s.uniforms.uGlow = EL.u.uGlow; s.uniforms.uGlowK = EL.u.uGlowK; } else { s.uniforms.uGlow = { value: null }; s.uniforms.uGlowK = { value: new THREE.Vector3() }; } // the picture of all lamps on the ground (js/earthlook.js)
    s.vertexShader = `uniform sampler2D uGlow; uniform vec3 uGlowK; varying vec3 vLit;
      attribute float limb; attribute vec3 act; attribute vec4 dress; varying float vGone;
      vec3 cwTurn(vec3 p, vec2 at, float a, bool n) { vec3 c = n ? vec3(0.0) : vec3(0.0, at); float q = cos(a), r = sin(a); p -= c; p.yz = vec2(q * p.y - r * p.z, r * p.y + q * p.z); return p + c; }
      vec3 cwBend(vec3 p, bool n) { float m = mod(floor(limb), 8.0), w = fract(limb) * 1.02, up = step(1.5, act.z);
        if (m > 0.5 && m < 2.5) return cwTurn(p, vec2(0.9, 0.0), sin(act.x + (m > 1.5 ? 3.1416 : 0.0)) * act.y, n);
        if (m > 3.5) { float s = sin(act.x + (m > 4.5 && m < 5.5 ? 0.0 : 3.1416)) * act.y * 0.8, r = m > 4.5 && m < 5.5 ? 0.0 : up; if (m > 5.5) p = cwTurn(p, vec2(1.13, -0.03), -w * mix(0.12 + act.y * 0.5, 1.75, r), n); return cwTurn(p, vec2(1.42, -0.03), (m > 5.5 ? 1.0 : w) * mix(s, 0.05, r), n); } return p; }
      vec3 cwOpen(float c) { vec3 v = vec3(floor(c / 65536.0), floor(mod(c / 256.0, 256.0)), mod(c, 256.0)) / 255.0; return v * v; }
      ` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = cwBend(normal, true); vGone = act.z > 1.5 ? act.z - 2.0 : act.z;').replace('#include <begin_vertex>', 'vec3 transformed = cwBend(position, false); { vec3 g3 = texture2D(uGlow, (instanceMatrix[3].xz + 1.0) / 962.0).rgb; vLit = g3 * g3 * 16.0 * uGlowK.x * 0.13; vLit *= (0.45 + 0.55 * clamp(objectNormal.y * 0.7 + 0.5, 0.0, 1.0)) / (1.0 + 0.5 * vLit.x); }').replace('#include <color_vertex>', `#include <color_vertex>
        { float g = floor(limb / 8.0); if (g > 6.5 || abs(limb - 3.0) < 0.5 && limb < 3.5) vColor.xyz = color.xyz; else if (g > 0.5) vColor.xyz = color.xyz * cwOpen(g < 1.5 ? dress.x : g < 2.5 ? dress.y : g < 3.5 ? dress.z : dress.w); }`);
    s.fragmentShader = 'varying float vGone; varying vec3 vLit;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vLit;').replace('#include <color_fragment>', '#include <color_fragment>\n if (vGone > 0.001 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < vGone) discard;');
  }; m.customProgramCacheKey = () => 'crowd-coat';
  const own = !!window.passerFar, less = GFX.quality === 'light' || GFX.quality === 'low', A = (own ? less ? ['tall', 'woman'] : WALKERS.who : ['coat']).map(who => { const act = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), g = geo('crowd-coat-' + who, own ? () => passerFar(who) : coatGeometry).clone(); act.setUsage(THREE.DynamicDrawUsage); g.setAttribute('act', act); const q = new THREE.InstancedMesh(g, m, max); q.userData.act = act; return q; });
  const F = todayFarMeshes(m, max, GFX.quality !== 'high'); // two shapes of today: each is a call
  const B = new THREE.InstancedMesh(geo('crowd-umbrella', typeof lstBrollyForm === 'function' ? lstBrollyForm : umbrellaGeometry), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.1 }), max);
  { const u = B.material; u.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() {\n if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.8, 1.5, vViewPosition.z)) discard;'); }; u.customProgramCacheKey = () => 'crowd-top'; patchOccluder(u); } // nobody's umbrella hangs before the lens, or between it and you
  for (const q of [...A, ...F, B]) { q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.count = 0; q.receiveShadow = true; q.setColorAt(0, tmpColor.set('#fff')); q.instanceColor.setUsage(THREE.DynamicDrawUsage); } B.castShadow = !earthLite();
  CV2.coats = [...A, ...F]; CV2.olds = A.length; CV2.tops = B; R.world.add(...CV2.coats, B);
}

// ---------- Bodies by artist 2 (js/passer.js, assets/people.js): four of them make the whole crowd ----------
const WALKERS = { gl: null, ask: false, who: ['tall', 'woman', 'broad', 'granny'] };
// Which of the four somebody is: the same one far away and near.
function whoOf(w) { if (w.who === undefined) { w.who = w.woman ? ((typeof todayWho === 'function' && w.tone !== undefined ? TODAY_LOOKS[todayWho(w)].old : w.id % 4 === 1) ? 3 : 1) /* who is old is old in both years */ : w.woman === false ? (w.id % 3 === 1 ? 2 : 0) : [0, 1, 2, 1, 0, 3, 1, 2, 0, 1, 3, 2][w.id % 12]; w.woman = w.who === 1 || w.who === 3; } return w.who; }
const PASS_HAIR = ['#2e2722', '#4a372a', '#8a8680', '#17120f', '#6a4a30', '#9a958c'], PASS_SCARF = ['#4a2422', '#6e6450', '#55564e', '#2e3848', '#3a3430'], PASS_HATS = ['#262422', '#23262c', '#3c372f', '#2c282c'], PASS_SKIN = ['#ccc2b4', '#bfae9c', '#ab927c', '#866a55', '#5a4335', '#3d2c22']; // six steps, the same people as those of today (js/today.js)
function passersLoad() { if (WALKERS.ask || !window.SF_ASSETS || !SF_ASSETS.passer_tall || !window.PasserBy) return; WALKERS.ask = true; Promise.all(WALKERS.who.map(w => parseGlb('passer_' + w))).then(L => { WALKERS.gl = {}; L.forEach((g, i) => { WALKERS.gl[WALKERS.who[i]] = g; SF_ASSETS['passer_' + WALKERS.who[i]] = null; }); for (const b of CV2.bodies) { if (b.w) b.w.body = null; R.world.remove(b.model); freeMade(b.model); } CV2.bodies = []; }).catch(e => console.warn('people of the rainy town', e)); }
function passerWear(p, who, n, coat, tone) { const r = i => earthRnd(n * 5.3 + i, i * 2.7); p.set({ coat: cvC.set(coat).multiplyScalar(1.45), hat: r(2) < 0.72 ? 0 : 1 + Math.floor(r(3) * 2.99), carry: r(4) < 0.28 ? 1 : r(4) < 0.44 ? 2 : r(4) < 0.54 ? 3 : r(4) < 0.62 ? 4 : 0, scarf: r(5) < 0.6, scarfColor: PASS_SCARF[Math.floor(r(6) * 4.99)], hatColor: PASS_HATS[n % 4], hair: who === 'granny' ? '#a8a49c' : PASS_HAIR[Math.floor(r(7) * 5.99)], skin: PASS_SKIN[tone ?? Math.floor(r(8) * 5.99)] }); }
function passerBody(n) {
  const kind = [0, 1, 2, 1, 0, 3, 1, 2, 0, 1, 3, 2][n % 12], who = WALKERS.who[kind], p = new PasserBy(WALKERS.gl[who], { clone: THREE.SkeletonUtils.clone }), m = p.root, h = new THREE.Object3D(), b = { model: m, w: null, who: kind, woman: kind === 1 || kind === 3, coat: '#fff' }; m.updateMatrixWorld(true); p.bones.head.add(h); p.bones.head.getWorldQuaternion(cvQ0); h.quaternion.copy(cvQ0.invert());
  Object.assign(m.userData, { passer: p, elbows: p.bones.fore.map(f => ({ parent: f })), hands: p.bones.hand, head: h }); b.dye = hex => { p.set({ coat: cvC.set(hex || b.coat).multiplyScalar(1.45) }); const M = p.material; M.userData.dry ??= M.roughness; M.roughness = M.userData.dry * (hex ? 0.62 : 1); }; /* whoever plays has been out in the rain for longer than those who pass */ b.wear = w => { b.coat = w.coatHex || CROWD_COATS[w.coat]; passerWear(p, who, w.id, b.coat, w.tone); if (w.cage) { const i = w.id % 8; p.set({ carry: 0, hat: [0, 2, 0, 3, 0, 0, 2, 0][i], scarf: i % 3 === 1, hair: PASS_HAIR[i % 6], skin: PASS_SKIN[(i * 3 + 1) % 6] }); } p.umbrella(w.um >= 0 && earthNow() < 0.5); p.pockets(earthRnd(w.id, 8.1) < 0.55); p.snap(); }; stepAside(m, false, 1.8); return b; // the body dresses as whoever it becomes
}
const cvQ0 = new THREE.Quaternion();
// What somebody does who only stands: shifts the weight and looks at the watch, crosses the arms, or nothing. Each for a while, nobody in step with the next.
function manner(w, um) { const r = earthRnd(Math.floor(G.time / (8 + w.id % 5) + w.id * 0.37) * 1.7 + w.id, w.id * 0.9); return r < 0.4 ? 'wait' : r < 0.6 && !um ? 'shelter' : 'stand'; }
function drawPasser(b, w, dt) {
  const m = b.model, p = m.userData.passer, d = w.hd ?? 9; m.position.set(w.x, 0, w.z); m.rotation.y = w.a; m.scale.setScalar(w.tall); p.far = d > 11 && GFX.quality !== 'high' || d > 17; if (d > 24 && (CROWD.tick + w.id) % 2) { b.dt = (b.dt || 0) + dt; return; } dt += b.dt || 0; b.dt = 0;
  const band = w.band ?? 0, rain = G.rain ? G.rain.k : 0, up = w.look && w.look[2] > 20, um = w.um >= 0 && earthNow() < 0.5; p.mood(dawnK() > 0.5 ? 1 : [0, 0.5, 1][band]); p.umbrella(um);
  let c = w.v > 0.16 ? 'walk' : 'stand'; if (c === 'stand') { if (up) c = 'look_up'; else if (w.talks > G.time) c = band === 0 && w.id % 2 && !um ? 'grumble' : um ? 'stand' : 'talk'; else if (w.mode === 'talk') c = !um && Math.sin(G.time * 0.7 + (w.id % 2) * Math.PI) > 0 ? 'talk' : 'stand'; else if (w.mode === 'shelter' && !um) c = 'shelter'; else if (w.queue !== undefined || w.mode === 'wait' || w.mode === 'lamp') c = manner(w, um); } if (w.cage && w.kickT > 0) c = 'kick';
  if (c !== p.now) { p.play(c, { fade: 0.45 }); if (c !== 'walk') for (const n of p.fam) { const k = p.clips[n]; if (k.loop !== THREE.LoopOnce) k.time = w.id * 2.39 % k.getClip().duration; } else p.clips.walk.time = w.id * 0.41 % 1 * 1.1; } p.update(Math.min(dt, 0.1), w.v);
  if (w.mode === 'ask' && w.point) { m.updateMatrixWorld(true); const l = Math.hypot(w.point[0] - w.x, w.point[1] - w.z) || 1; cvT.set(w.x + (w.point[0] - w.x) / l * 9, 1.55 + Math.sin(G.time * 5) * 0.05, w.z + (w.point[1] - w.z) / l * 9); aimArm(m, 1, cvT, clamp((w.t0 = (w.t0 || 0) + dt) * 3, 0, 1)); } else w.t0 = 0;
  if (d < 22 && !up) { m.updateMatrixWorld(true); const L = w.look, s = Math.sin(w.a), q = Math.cos(w.a); if (L) lookTowards(m, L[0], 1.6 + hillAt(L[0], L[1]) - hillAt(w.x, w.z), L[1], 0.85, dt); else lookTowards(m, w.x + s * 3, 1.55 - w.down * 1.1, w.z + q * 3, 0.7, dt); }
}

const cvM = new THREE.Matrix4(), cvQ = new THREE.Quaternion(), cvE = new THREE.Euler(0, 0, 0, 'YXZ'), cvP = new THREE.Vector3(), cvS = new THREE.Vector3(), cvC = new THREE.Color(), cvH = new THREE.Vector3();
// Where the hand with the umbrella is, and how the umbrella leans: always a little back, for one should see the face under it; further when somebody passes or speaks.
function umbrellaOf(w) {
  const s = Math.sin(w.a), c = Math.cos(w.a), up = Math.max(w.lift, 1 - w.down), pair = w.mate && w.mode !== 'with' ? 0.2 : 0, sh = w.shake > 0 ? Math.sin(G.time * 42) * 0.09 * w.shake : 0, bob = w.v > 0.2 ? Math.sin(w.step * 4.4) * 0.012 : 0;
  cvH.set(w.x - c * (0.19 + pair) + s * 0.24, (1.15 + up * (WALKERS.gl ? 0 : 0.1) + bob) * w.tall, w.z + s * (0.19 + pair) + c * 0.24); cvE.set(-0.13 - up * 0.05 + sh, w.a, (pair ? 0 : 0.06 - up * 0.03) + sh * 0.7); return cvH;
}
function viewCrowd(dt) {
  if (CV2.world !== R.world) { CV2.world = R.world; CV2.bodies = []; crowdMeshes(); CV2.hv = HUMANS.version; CV2.buildT = 0; }
  passersLoad(); if (CV2.hv !== HUMANS.version) { for (const b of CV2.bodies) { R.world.remove(b.model); freeMade(b.model); if (b.w) b.w.body = null; } CV2.bodies = []; CV2.hv = HUMANS.version; }
  const most = crowdSize()[1], L = CROWD.list, B = CV2.bodies, dawn = earthNow() > 0.5;
  const [olds, news] = CV2.want || (CV2.want = [most, 0]), now = B.filter(b => b.today).length, today = now < news && (B.length - now >= olds || now * olds <= (B.length - now) * news), can = !today || STREET.pic && HUMANS.bases.man && HUMANS.bases.man.folk; if ((CV2.wantT = (CV2.wantT || 0) - dt) < 0 && WALKERS.gl) { CV2.wantT = 1; CV2.want = todayMost(most); }
  if (B.length < olds + news && can && HUMANS.ready && !G.kart && (!today || todayReady(now)) & (CV2.buildT -= dt) < 0) { /* & and not &&: sewn while the pause runs */ CV2.buildT = today ? (G.cine || G.dialogue ? 0.15 : 0.5) : WALKERS.gl ? 0.12 : 0.35; const i = B.length % CROWD_LOOKS.length, coat = CROWD_COATS[(B.length * 5 + 1) % CROWD_COATS.length], o = CROWD_LOOKS[i], nb = today ? todayBody(now) : WALKERS.gl ? passerBody(B.length - now) : { model: makeHumanoid(Object.assign({ weapon: 'none', over: coat, seed: B.length }, o)), w: null, coat, woman: o.figure === 'woman' }; nb.model.visible = false; R.world.add(nb.model); B.push(nb); } // one at a time, on foot: nobody notices
  if ((CV2.pickT -= dt) < 0) { CV2.pickT = 0.2; crowdBodies(L, B, most); }
  for (const b of B) { const w = b.w; if (w && (w.gone || w.off)) { b.w = null; w.body = null; } b.model.visible = !!b.w && !crowdBehind(b.w) && !crowdBetween(b.w); if (b.w) { crowdShade(b, b.w); drawBody(b, b.w, dt); lampOn(b, b.w.x, b.w.z, b.w.um >= 0, dt, b.w.id); } }
  const A = CV2.coats, U = CV2.tops, N = A.map(() => 0); let k = 0;
  for (const w of L) {
    w.fade = damp(w.fade || 0, w.body ? 1 : 0, 9, dt);
    if (w.fade < 0.97 && !w.noCoat && !crowdBetween(w)) { cvM.compose(cvP.set(w.x, 0, w.z), cvQ.setFromEuler(cvE.set(w.down * 0.05, w.a, 0)), cvS.setScalar(w.tall)); const now = w.now && A.length > CV2.olds, i = now ? CV2.olds + todayShape(w, A.length - CV2.olds) : CV2.olds > 1 ? whoOf(w) % CV2.olds : 0, q = A[i], n = N[i]; if (n < 180) { if (now) { cvM.scale(cvS.setScalar(q.userData.k)); q.userData.dress.setXYZW(n, ...todayFarDress(w)); } q.setMatrixAt(n, cvM); q.setColorAt(n, cvC.set(w.coatHex || CROWD_COATS[w.coat])); q.userData.act.setXYZ(n, w.step * 4.4, Math.min(0.5, w.v * (now ? 0.26 : 0.34)), w.fade + (now && w.um >= 0 && !dawn ? 2 : 0)); N[i]++; } }
    if (w.um >= 0 && !dawn && !crowdBetween(w)) { umbrellaOf(w); cvM.compose(cvH, cvQ.setFromEuler(cvE), cvS.setScalar(w.mate && w.mode !== 'with' ? 1.16 : 1)); U.setMatrixAt(k, cvM); U.setColorAt(k, cvC.set(CROWD_UMBRELLAS[w.um])); k++; }
  }
  U.count = k; A.forEach((q, i) => { q.count = N[i]; q.visible = N[i] > 0; q.userData.act.needsUpdate = true; if (q.userData.dress) q.userData.dress.needsUpdate = true; }); for (const q of [...A, U]) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; }
}
// Who gets a body: the nearest, whoever stands where the story needs them first. A body changes hands only where it is far or cannot be seen.
// The shadow of a body is a second call: only those near you throw one, but on Beautiful.
function crowdShade(b, w) { const on = GFX.quality === 'high' || (w.hd ?? 9) < (b.shade ? 11 : 9); if (b.shade === on) return; if (!b.casts) { b.casts = []; b.model.traverse(o => { if (o.isMesh && o.castShadow) b.casts.push(o); }); } b.shade = on; for (const o of b.casts) o.castShadow = on; }
// Whoever is behind the camera comes last, and is not drawn at all: a body costs a call wherever it stands. Their shadow does not reach into the picture from there.
function crowdBehind(w, m = 5) { const c = R.camera, e = c && c.matrixWorld.elements; return !!e && isFinite(e[8]) && -((w.x - c.position.x) * e[8] + (w.z - c.position.z) * e[10]) < -m; }
// In a talk nobody stands between the lens and whoever speaks: a back or an umbrella filled half the picture. The edge of the room that is left out lies outside of the picture, so nobody is seen to come or go there.
function crowdBetween(w) { const T = TALK; if (T.k < 0.45 || w.keep) return false; /* keep: whoever the story has put there stays */ const x = w.x - T.pos.x, z = w.z - T.pos.z; if (x * x + z * z > 9) return false; const dx = T.look.x - T.pos.x, dz = T.look.z - T.pos.z, l = Math.hypot(dx, dz) || 1, f = (x * dx + z * dz) / l; return f > -0.6 && f < l - 0.3 && Math.abs(x * dz - z * dx) / l < 0.6 + 0.52 * Math.max(0, f); }
// On Light a body of today is dear (Card, 25 Dec): beyond 14 m whoever wears today is one of the simple shapes of js/todayfar.js, all of them in one or two calls.
const crowdSimple = w => !!w.now && GFX.quality === 'light' && !!window.TODAY_SHAPES && (w.hd ?? 99) > (w.body ? 16 : 14);
// Whoever is this near and has no body of their own is one of the simple shapes, and here one sees that. Where one lands without a film they get one behind the cover, before it looks around (readyThen, js/earthwake.js; at its end every step would cost it three pictures more): the three nearest in any case, the others if their clothes are ready. The rest come while one plays.
const CROWD_CLOSE = 15, CROWD_SURE = 3, crowdBare = w => (w.hd ?? 99) < CROWD_CLOSE && !w.body && !w.ownModel && !crowdSimple(w), crowdLook = k => heroLook(todayAv(TODAY_LOOKS[k]));
function crowdClose() {
  const V = CV2; if (EWAKE.film || G.kart || EWAKE.world !== R.world) return; if (!WALKERS.gl || !STREET.pic || !HUMANS.ready) { if (READY.stage < 3) READY.last = [crowdClose]; return; } /* their files are still being unpacked: then at the end of the cover after all */ for (let i = 0; i < 9 && (!i || CROWD.first > 0 || CROWD.list.some(w => w.hd === undefined)); i++) stepCrowd(0.001); /* until everybody is there and it is known how near: those who wait in one place come last */
  if (V.world !== R.world) viewCrowd(0.001); V.want = todayMost(crowdSize()[1]); V.wantT = 1; /* how many of which kind: reckoned once a second otherwise, and behind the cover no second passes */
  for (let i = 0; i < 12; i++) {
    const w = CROWD.list.filter(crowdBare).sort((a, b) => a.hd - b.hd)[0], n = V.bodies.length, L = V.bodies.filter(b => b.today).map(b => b.lk), now = L.length; if (!w) break;
    if (!crowdSewn(todayNext(now))) { const k = w.look0 !== undefined ? -1 : TODAY_LOOKS.findIndex((q, k) => !L.includes(k) && (q.figure === 'woman') === !!w.woman && crowdSewn(k)); if (k >= 0) TODAY.next = k; else if (now >= CROWD_SURE) break; } // a passer-by takes whatever is ready: nobody has seen them yet
    V.buildT = V.pickT = -1; viewCrowd(0.001); if (V.bodies.length === n) break;
  }
  for (const w of CROWD.list) if (w.body) w.fade = 1; // the simple shape goes at once: otherwise it fades for a third of a second, and it would still stand inside the body when the cover opens
}
// Sewing takes 0.1 s for each of them, and behind the cover it costs just that, wherever one puts it: the card waits for the page there as well. So it is done before: on the title, when the last saved game stands on Earth (as js/newtown.js does with its streets), a piece in each picture (titleWork, js/ahead.js), the nearest to the landing first.
// Who comes without a title (a jump of the captain) gets the three nearest sewn in the pictures in which the cover only waits (crowdIdle, from earthWakeIdle, js/earthwake.js), a little in each: whole sets in one picture would hold up the next programs.
const CROWD_SEWS = { k: -1, ms: 11, title: [], n: -1, at: [557.5, 390.8] }, crowdSewn = k => folkSome(crowdLook(k), 0), crowdStand = (x, z) => { const far = q => Math.hypot(q.x - x, q.z - z); return WAITERS.filter(q => far(q) < CROWD_CLOSE && !(q.few && earthLite())).sort((a, b) => far(a) - far(b)); };
function crowdIdle() {
  const S = CROWD_SEWS; if (G.kart || !HUMANS.ready) return;
  if (S.k < 0) { const L = CROWD.world === R.world && CROWD.list.some(w => w.hd !== undefined) ? CROWD.list.filter(w => w.now && crowdBare(w)).sort((a, b) => a.hd - b.hd).map(w => w.look0 ?? w.lk) : strandNow() ? crowdStand(G.player.x / PX, G.player.y / PX).filter(q => !strandHome(q.part)).map(q => q.lk) : []; S.k = L.slice(0, CROWD_SURE).find(k => !crowdSewn(k)) ?? -1; if (S.k < 0) return; }
  if (folkSome(crowdLook(S.k), S.ms)) S.k = -1;
}
titleWork(1, 'clothes', ms => { // js/ahead.js
  const S = CROWD_SEWS; if (!titleEarth()) return; if (!HUMANS.ready) return 'wait'; if (S.n !== TITLEQ.n) { S.n = TITLEQ.n; S.title = crowdStand(...S.at).map(q => q.lk); }
  if (S.title.length && folkSome(crowdLook(S.title[0]), ms - 2)) S.title.shift(); return S.title.length ? 'more' : undefined; // a step can be 2 ms longer than what is left
});
function crowdBodies(L, B, most = 12) {
  const far = w => w.hd - (w.keep ? 8 : 0) + (w.hd > 7 && crowdBehind(w, 1) ? 14 : 0), C = L.filter(w => (w.hd ?? 99) < 30 && !w.ownModel && !crowdSimple(w)).sort((a, b) => far(a) - far(b)).slice(0, most), keep = new Set(C);
  for (const b of B) if (b.w && crowdSimple(b.w)) { b.w.fade = 0; b.w.body = null; b.w = null; b.model.visible = false; }
  for (const b of B) if (b.w && !keep.has(b.w) && (b.w.hd > 33 || crowdHidden(b.w.x, b.w.z, 32) || C.some(w => !w.body && w.hd < 10))) { b.w.body = null; b.w = null; }
  for (const w of C) if (!w.body) { const f = B.filter(b => !b.w && !b.today === !w.now), b = w.now ? todayFind(f, w) : f.find(q => q.who === whoOf(w)) || (WALKERS.gl && (w.hd ?? 9) > 12 ? null : f.find(q => q.woman === w.woman) || f[0]); if (!b) continue; b.w = w; w.body = b; b.lampW = null; if (b.wear) { b.wear(w); b.bib = null; continue; } if (w.over) continue; w.coatHex = b.coat; w.fade = w.fade || 0; }
}
const cvT = new THREE.Vector3(), cvB = new THREE.Vector3();
// The elbow stays low and close to the body, the forearm goes to the thing in the hand. ox, oz: away from the body.
function bentArm(m, i, pt, ox, oz, k = 0.97) { const u = m.userData; if (!u.elbows || !u.hands) return; const fore = u.elbows[i].parent, up = fore.parent; up.getWorldPosition(cvB); cvT.copy(cvB); cvT.y -= 0.3; cvT.x += ox * 0.09 - (pt.x - cvB.x) * 0.1; cvT.z += oz * 0.09 - (pt.z - cvB.z) * 0.1; swingBone(up, fore, cvT, k); swingBone(fore, u.hands[i], pt, k); }
function drawBody(b, w, dt) {
  if (b.model.userData.passer) { todayFace(b, w, w.hd ?? 9); return drawPasser(b, w, dt); }
  const m = b.model, d = w.hd ?? 9; m.position.set(w.x, 0, w.z); m.rotation.y = w.a; m.scale.setScalar(w.tall); if (d > 26 && (CROWD.tick + w.id) % 2) return;
  const talk = w.talks > G.time || w.mode === 'talk' && Math.sin(G.time * 0.7 + (w.id % 2) * Math.PI) > 0; animatePerson(m, 0, G.time + w.id, { speed: w.v, idle: w.act || (talk ? 'Idle_Talking_Loop' : 'Idle_Loop') });
  if (b.today) todayGait(b, w, d); const s = Math.sin(w.a), c = Math.cos(w.a);
  if (w.um >= 0 && earthNow() < 0.5) { m.updateMatrixWorld(true); bentArm(m, 0, umbrellaOf(w), -c, s); } if (b.today) { todayHands(b, w, d); todayFace(b, w, d); }
  if (w.mode === 'ask' && w.point) { m.updateMatrixWorld(true); const l = Math.hypot(w.point[0] - w.x, w.point[1] - w.z) || 1; cvT.set(w.x + (w.point[0] - w.x) / l * 9, 1.55 + Math.sin(G.time * 5) * 0.05, w.z + (w.point[1] - w.z) / l * 9); aimArm(m, 1, cvT, clamp((w.t0 = (w.t0 || 0) + dt) * 3, 0, 1)); } else w.t0 = 0;
  if (d < 22) { const L = w.look; if (L) lookTowards(m, L[0], L[2] || 1.6 + hillAt(L[0], L[1]) - hillAt(w.x, w.z), L[1], 0.85, dt); else lookTowards(m, w.x + s * 3, 1.55 - w.down * 1.5, w.z + c * 3, 0.9, dt); } // eyes on the wet stones
}
