// Ves's lantern (Nocturne): a circle of colour in a world of ink, three spells, and the dead lanterns along the paths.
//   LN.lit                 it burns      LN.r  radius of its circle now, in metres
//   castKey(n)             1 Glow, 2 Hush, 3 Lift; true if the lantern took the key (js/game.js, onKeyPress)
//   learnSpell(id)         the petal lights up
//   blowOut(who)           somebody blows it out · relight(how)  it burns again
//   LIFTS.push({ at, up, down })   something that shimmers and can be lifted · HUSHES.push(fn)  something that Hush means something to
//   silverPrints(list, kind)       marks that only the lantern shows, and Glow shows best
// The chapter's place in the save: nightBook() = { done, n, lamps: { index: 1 }, spells: { glow: 1 }, clues: { ... }, ... }

const LN = { lit: true, r: 5, k: 1, glow: 0, blue: 0, self: 0, rest: { glow: 0, hush: 0, lift: 0 }, shake: {}, outT: 0, held: null, up: null, world: null, at: new THREE.Vector3(), burn: [] };
const SPELLS = { glow: { key: 1, name: 'Glow', rest: 4, last: 6, tint: '#e8efff' }, hush: { key: 2, name: 'Hush', rest: 6, last: 1.6, tint: '#5f9cff' }, lift: { key: 3, name: 'Lift', rest: 5, last: 5, tint: '#ffb0e8' } };
// Drawn, for whoever does not read: a shining footprint, a sleeping face, something that goes up.
const SPELL_ICON = { glow: 'M20 5v5M6 11l4 3M34 11l-4 3M14 20c0-5 12-5 12 0 0 4-3 5-3 9h-6c0-4-3-5-3-9zM17 33h6', hush: 'M8 17q4 4 8 0M20 17q4 4 8 0M15 27q3 3 6 0M27 9h6l-6 6h6', lift: 'M20 6v17M12 14l8-8 8 8M9 28h22v6H9z' };
const LIFTS = [], HUSHES = [];
const onNocturne = () => !!G.planet && G.planet.id === 'nocturne';
function nightBook() { const n = chapterOf('nocturne'); for (const k of ['lamps', 'spells', 'clues']) n[k] = n[k] || {}; return n; }
const nightOpen = () => !!G.prog && !!chapterNext('nocturne'); // the moon is still missing
const nightLevel = () => (challenge() === CHALLENGE.gentle ? 0 : challenge() === CHALLENGE.breaker && !stepYields() ? 2 : 1);
const hasLantern = () => !!G.prog && onNocturne() && (chapterHas('n_ves') || !!nightBook().lantern);
const lanternHeld = () => hasLantern() && !G.kart && !(typeof MN !== 'undefined' && MN.carry) && !LN.hide;
const heroAt = () => [G.player.x / PX, G.player.y / PX];
const nearHero = (x, z, d) => Math.hypot(G.player.x / PX - x, G.player.y / PX - z) < d;
const chord = (list, vol = 0.12, step = 0.09, type = 'sine') => { if (AUDIO.ctx && NATURE.out) list.forEach((f, i) => { voice(type, f, f, 1.5, vol, i * step, 0, 0.008); voice('sine', f * 2.01, f * 2, 0.8, vol * 0.25, i * step, 0, 0.005); }); };

// ---------- The dead lanterns ----------
// The nine on the Citadel road, then fifteen along the other paths. Each one lit is one more than forty.

const DEAD_LAMPS = [[80.6, 14.7], [83.2, 19.0], [85.8, 16.9], [88.2, 20.5], [90.8, 18.0], [78.6, 19.7], [75.2, 20.2], [75.6, 24.6], [71.8, 25.9],
  [89.6, 107.6], [83.6, 101.0], [70.2, 106.4], [57.5, 113.4], [43.4, 99.8], [38.6, 115.2], [25.2, 112.6], [17.2, 94.4], [54.6, 125.4], [115.6, 84.2], [106.2, 72.4], [104.8, 57.6], [117.2, 45.4], [109.6, 29.8], [92.2, 47.2]];
const lampsLit = () => Object.keys(nightBook().lamps).length;
const lampPlace = i => LN.lamps && LN.lamps[i];
function lightLamp(i, how) {
  const b = nightBook(); if (b.lamps[i]) return; b.lamps[i] = 1; const q = DEAD_LAMPS[i], n = lampsLit(); if (LN.lamps) LN.lamps[i].t = 0;
  chord([262, 294, 330, 392, 440, 523, 587, 659, 784].slice(n % 5, n % 5 + 3), 0.13, 0.11); burst(q[0] * PX, q[1] * PX, '#ffcf8a', 22, 1.7);
  if (DEAD_LAMPS.slice(0, 9).every((_, k) => b.lamps[k]) && i < 9 && !anomState(G.prog).uses.n_row) rowBurns();
  if (n === DEAD_LAMPS.length) lampsAll();
  if (typeof lioCounts === 'function') lioCounts(n, i, how); saveGame();
}
function rowBurns() { // all nine on the Citadel road
  anomState(G.prog).uses.n_row = 1; setTimeout(() => { if (!G.running || !onNocturne()) return; dropGold(80 * PX, 17 * PX, 420); placeCard('Nine lanterns', 'The Citadel Road', 'They burn, all nine, for the first time in nine hundred years. The road looks as if it were expecting somebody.', '+420 credits'); sfx('quest'); }, 1500);
}
function lampsAll() { // the last of the twenty-four
  const p = G.prog; setTimeout(() => { if (!G.running) return; if (!p.weapons.includes('shadow_edge')) { p.weapons.push('shadow_edge'); if (p.hotbar && p.hotbar.length < 9) p.hotbar.push('shadow_edge'); } p.gold += 650; placeCard('Sixty-four lanterns', 'The Whole Map', 'Every dead lantern on Nocturne burns again. Lio found this under one of them and does not want it.', '+650 credits, and the Shadow Edge'); sfx('quest'); saveGame(); }, 5200);
}
function buildLamps(g) {
  const posts = [], r = seededRandom(8), glass = []; LN.lamps = [];
  DEAD_LAMPS.forEach(([x0, z0]) => {
    let x = x0, z = z0; for (let k = 0; k < 30 && landD(x, z) > -0.55; k++) { const e = 0.6, gx = landD(x + e, z) - landD(x - e, z), gz = landD(x, z + e) - landD(x, z - e), l = Math.hypot(gx, gz) || 1; x -= gx / l * 0.25; z -= gz / l * 0.25; } // never inside a wall
    const lean = (r() - 0.5) * 0.12, y = terrainY(x, z) - hillAt(x, z) - 0.05, turn = r() * TAU, put = (ge, X, Y, Z, rz = 0) => { ge.rotateZ(rz); ge.translate(X, Y, Z); ge.rotateY(turn); ge.rotateZ(lean); ge.translate(x, y, z); posts.push(ge.index ? ge.toNonIndexed() : ge); };
    put(new THREE.CylinderGeometry(0.035, 0.05, 2.1, 7), 0, 1.05, 0); put(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 8), 0, 0.05, 0); put(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 6), 0.22, 2.05, 0, Math.PI / 2); put(new THREE.TorusGeometry(0.14, 0.018, 5, 10, Math.PI / 2), 0.12, 1.94, 0, Math.PI / 2);
    put(new THREE.ConeGeometry(0.17, 0.13, 6), 0.44, 1.94, 0); put(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 6), 0.44, 1.56, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; put(new THREE.CylinderGeometry(0.009, 0.009, 0.32, 4), 0.44 + Math.cos(a) * 0.115, 1.72, Math.sin(a) * 0.115); }
    const at = new THREE.Vector3(0.44, 1.72, 0).applyAxisAngle(AXIS_Y, turn).applyAxisAngle(AXIS_Z, lean).add(new THREE.Vector3(x, y, z)); glass.push(at); LN.lamps.push({ x, z, at, t: 99 }); addCollider({ x: x * PX, y: z * PX, r: 0.14 * PX });
  });
  const m = new THREE.Mesh(track(mergeAll(posts)), mat('#2c2a34', { rough: 0.55 })); m.castShadow = m.receiveShadow = true; g.add(m);
  const n = DEAD_LAMPS.length, pane = LN.pane = new THREE.InstancedMesh(geo('row-pane', () => new THREE.CylinderGeometry(0.1, 0.085, 0.28, 6)), track(new THREE.MeshBasicMaterial()), n); pane.frustumCulled = false; g.add(pane);
  glass.forEach((p, i) => { pane.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); pane.setColorAt(i, new THREE.Color('#1a1820')); });
  LN.halo = lightPoints(glass.map(p => [p.x, p.y, p.z, 2.9]).concat(LN.lamps.map(q => [q.x, 0.14, q.z, 4.6])), '#ffb45e'); g.add(LN.halo);
}
// Many soft lights in one draw: list of [x, y, z, size]; userData.set(i, strength).
function lightPoints(list, color, colors) {
  const n = list.length, P = new Float32Array(n * 3), S = new Float32Array(n), K = new Float32Array(n), C = new Float32Array(n * 3), c = new THREE.Color(); list.forEach((q, i) => { P.set([q[0], q[1], q[2]], i * 3); S[i] = q[3]; c.set(colors ? colors[i] : color); C.set([c.r, c.g, c.b], i * 3); });
  const ge = track(new THREE.BufferGeometry()); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('size', new THREE.BufferAttribute(S, 1)); ge.setAttribute('k', new THREE.BufferAttribute(K, 1)); ge.setAttribute('tone', new THREE.BufferAttribute(C, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 600 }, uHill: HILL_UNIFORM, T: SC_TIME },
    vertexShader: `attribute float size, k; attribute vec3 tone; uniform float px, T; varying vec3 vC; ${HILL_GLSL}
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz); vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; gl_PointSize = k > 0.003 ? min(px * size / max(0.2, -mv.z), px) : 0.0; vC = tone * k * (0.93 + 0.07 * sin(T * 7.0 + position.x * 9.0)); }`,
    fragmentShader: 'varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (a * a * 0.75 + exp(-r * 7.0) * 0.8), 1.0); }' });
  const pts = new THREE.Points(ge, m); pts.frustumCulled = false; pts.onBeforeRender = () => { m.uniforms.px.value = R.renderer.domElement.height / (2 * Math.tan(R.camera.fov * Math.PI / 360)); };
  pts.userData.set = (i, v) => { if (Math.abs(K[i] - v) > 0.004) { K[i] = v; ge.attributes.k.needsUpdate = true; } }; return pts;
}

// ---------- The forty of the Refuge ----------

const REFUGE = { x: 106, z: 106 }, STRINGS = [[-11.2, -2.4, -1.6, -5.2], [-1.6, -5.2, 6.6, -5.6], [6.6, -5.6, 11.6, 1.8], [11.6, 1.8, 1.4, 10.2], [1.4, 10.2, -3.4, 7.8], [-3.4, 7.8, -12.0, 8.6], [-1.6, -5.2, 0.6, 2.2], [0.6, 2.2, 1.4, 10.2]]; // from pole to pole, metres from the middle
function buildForty(g) {
  const tones = ['#e07a2a', '#d8691f', '#e88a34', '#cf5f1c', '#e07a2a', '#d97026'], line = [], at = [], col = [], poles = new Map(); LN.pools = [];
  STRINGS.forEach((s, j) => { const A = [REFUGE.x + s[0], REFUGE.z + s[1]], B = [REFUGE.x + s[2], REFUGE.z + s[3]]; for (const q of [A, B]) poles.set(q.join(), q); let last = null;
    for (let i = 0; i <= 10; i++) { const k = i / 10, x = mix(A[0], B[0], k), z = mix(A[1], B[1], k), y = 3.7 - 4 * k * (1 - k) * 0.75; if (last) { const dx = x - last[0], dy = y - last[1], dz = z - last[2], l = Math.hypot(dx, dy, dz); line.push(placed(new THREE.CylinderGeometry(0.012, 0.012, l, 4).rotateX(Math.PI / 2).lookAt(new THREE.Vector3(dx, dy, dz)), x - dx / 2, y - dy / 2, z - dz / 2)); } last = [x, y, z]; if (i % 2) { at.push([x, y - 0.3, z]); col.push(tones[(j * 5 + i) % 6]); } }
    LN.pools.push([mix(A[0], B[0], 0.28), mix(A[1], B[1], 0.28), 4.6], [mix(A[0], B[0], 0.76), mix(A[1], B[1], 0.76), 4.6]); });
  for (const q of poles.values()) { line.push(placed(new THREE.CylinderGeometry(0.05, 0.08, 3.9, 7), q[0], 1.95, q[1])); addCollider({ x: q[0] * PX, y: q[1] * PX, r: 0.16 * PX }); }
  const m = new THREE.Mesh(mergeAll(line), mat('#3a3028', { rough: 0.8 })); m.castShadow = true; g.add(m);
  // Storm lanterns of black iron, every one with the same small flame.
  const pane = geo('storm-pane', () => { const q = new THREE.CylinderGeometry(0.105, 0.085, 0.27, 6, 5).toNonIndexed(), p = q.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const k = 0.35 + 1.0 * Math.exp(-Math.pow((p.getY(i) + 0.035) / 0.075, 2)); C.push(k, k * k * 0.9, k * k * k * 0.8); } q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return q; }), cage = geo('storm-cage', () => mergeOwn([placed(new THREE.CylinderGeometry(0.03, 0.15, 0.11, 6), 0, 0.19, 0), placed(new THREE.CylinderGeometry(0.115, 0.125, 0.045, 6), 0, -0.155, 0), placed(new THREE.TorusGeometry(0.05, 0.009, 5, 12), 0, 0.285, 0), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU; return placed(new THREE.CylinderGeometry(0.007, 0.007, 0.3, 4), Math.sin(a) * 0.105, 0, Math.cos(a) * 0.105); })]));
  const im = new THREE.InstancedMesh(pane, track(new THREE.MeshBasicMaterial({ vertexColors: true })), at.length), fr = new THREE.InstancedMesh(cage, mat('#17151a', { metal: true, rough: 0.6 }), at.length), c = new THREE.Color(); at.forEach((p, i) => { const M = new THREE.Matrix4().makeRotationY(i * 1.3).setPosition(...p); im.setMatrixAt(i, M); fr.setMatrixAt(i, M); im.setColorAt(i, c.set(col[i]).multiplyScalar(1.3)); }); im.frustumCulled = fr.frustumCulled = false; g.add(im, fr);
  const h = lightPoints(at.map(p => [...p, 1.3]), '', col); at.forEach((_, i) => h.userData.set(i, 0.2)); h.visible = morningCame(); g.add(h); LN.forty = { im, h };
}

// ---------- What only the lantern shows ----------

const SILVER_U = { L: { value: new THREE.Vector4(0, 0, 5, 0) }, M: { value: new THREE.Vector3(0, 0, 0) }, T: SC_TIME };
const PRINT_ART = {
  shoe(c, w) { c.beginPath(); c.moveTo(w * 0.5, w * 0.05); c.bezierCurveTo(w * 0.7, w * 0.18, w * 0.7, w * 0.4, w * 0.6, w * 0.56); c.bezierCurveTo(w * 0.57, w * 0.62, w * 0.43, w * 0.62, w * 0.4, w * 0.56); c.bezierCurveTo(w * 0.3, w * 0.4, w * 0.3, w * 0.18, w * 0.5, w * 0.05); c.fill(); c.beginPath(); c.moveTo(w * 0.4, w * 0.71); c.lineTo(w * 0.6, w * 0.71); c.quadraticCurveTo(w * 0.62, w * 0.93, w * 0.5, w * 0.94); c.quadraticCurveTo(w * 0.38, w * 0.93, w * 0.4, w * 0.71); c.fill(); }, // on tiptoe: hardly any heel
  step(c, w) { c.beginPath(); c.ellipse(w * 0.5, w * 0.34, w * 0.13, w * 0.27, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(w * 0.5, w * 0.84, w * 0.055, w * 0.055, 0, 0, TAU); c.fill(); }, // a dancing shoe with a thin heel
  paw(c, w) { c.beginPath(); c.ellipse(w * 0.5, w * 0.64, w * 0.2, w * 0.17, 0, 0, TAU); c.fill(); for (const [x, y] of [[0.24, 0.42], [0.41, 0.26], [0.6, 0.26], [0.77, 0.42]]) { c.beginPath(); c.ellipse(w * x, w * y, w * 0.08, w * 0.11, 0, 0, TAU); c.fill(); } },
  hand(c, w) { c.beginPath(); c.ellipse(w * 0.5, w * 0.68, w * 0.17, w * 0.2, 0, 0, TAU); c.fill(); for (const [x, y, a] of [[0.22, 0.52, -0.9], [0.36, 0.28, -0.2], [0.5, 0.2, 0], [0.63, 0.27, 0.2], [0.75, 0.42, 0.45]]) { c.beginPath(); c.ellipse(w * x, w * y, w * 0.05, w * 0.16, a, 0, TAU); c.fill(); } },
};
// list: [x, z, turn, size, y above the ground?, on a wall?]
function silverPrints(list, kind, g) {
  const n = list.length, P = new Float32Array(n * 12), U = new Float32Array(n * 8), N = new Float32Array(n * 4).map((_, i) => i >> 2), I = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, z, a, s = 0.34, y, wall], i) => { const Y = (y === undefined ? terrainY(x, z) + 0.045 : y); e.set(wall ? 0 : -Math.PI / 2, wall ? wall[0] : 0, wall ? a : -a - Math.PI / 2, 'YXZ'); q.setFromEuler(e); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([u, w], k) => { v.set(u * s / 2, w * s / 2, 0).applyQuaternion(q); P.set([x + v.x, Y + v.y, z + v.z], (i * 4 + k) * 3); U.set([(u + 1) / 2, (w + 1) / 2], (i * 4 + k) * 2); }); const b = i * 4; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); });
  const ge = track(new THREE.BufferGeometry()); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(U, 2)); ge.setAttribute('nr', new THREE.BufferAttribute(N, 1)); ge.setIndex(I);
  const tex = cityTexture('print-' + kind, 128, 128, (c, w) => { c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 16; PRINT_ART[kind](c, w); c.shadowBlur = 0; PRINT_ART[kind](c, w); });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: Object.assign({ pic: { value: tex }, all: { value: 0 } }, SILVER_U),
    vertexShader: 'attribute float nr; varying float vN; varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vW = position; vN = nr; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D pic; uniform vec4 L; uniform vec3 M; uniform float T, all; varying float vN; varying vec2 vUv; varying vec3 vW;
      void main() { float a = texture2D(pic, vUv).a, d = length(vW.xz - L.xy), k = (1.0 - smoothstep(L.z - 1.4, L.z, d)) * mix(0.13, 1.0, L.w); k = max(k, M.z > 0.0 ? 0.4 * (1.0 - smoothstep(M.z - 0.8, M.z, length(vW.xz - M.xy))) : 0.0); k = max(k, all);
        float tw = 0.75 + 0.25 * sin(T * 2.6 + vW.x * 5.0 + vW.z * 7.0), sp = step(0.985, fract(sin(dot(floor(vW.xz * 34.0), vec2(12.99, 78.23))) * 43758.5 + T * 0.12)); float run = pow(max(0.0, sin(T * 3.2 - vN * 0.62)), 6.0); vec3 c = mix(vec3(0.10, 0.34, 1.25), vec3(1.15, 1.45, 1.9), smoothstep(0.45, 1.0, a)); gl_FragColor = vec4((c * (tw + 1.1 * run) + vec3(1.6) * sp * a) * a * k, 1.0); }` }); // a light runs along them, the way the thief went
  const o = new THREE.Mesh(ge, m); o.frustumCulled = false; o.userData.inside = 34; if (g) g.add(o); return o; // from further away no lantern can show them
}

// ---------- Spells ----------

const knowsSpell = id => !!(G.prog && nightBook().spells[id]);
function learnSpell(id) {
  const b = nightBook(); if (b.spells[id]) return; b.spells[id] = 1; LN.fresh = { id, t: 6 }; relight('learn'); chord([523, 659, 784, 1047], 0.13, 0.1); sfx('quest'); const q = heroAt(); burst(q[0] * PX, q[1] * PX, SPELLS[id].tint, 34, 1.3);
  lesson('spell-' + id, `Press ${SPELLS[id].key}: ${SPELLS[id].name}`, 7); saveGame();
}
function petalNo(id) { LN.shake[id] = 0.45; sfx('ui', 0.4); return true; }
function castKey(n) {
  const id = Object.keys(SPELLS)[n - 1]; if (!id || !hasLantern()) return false; if (G.nearNpc && G.dialogue) return true;
  if (!knowsSpell(id) || typeof MN !== 'undefined' && MN.carry) return petalNo(id);
  if (!LN.lit) { petalNo(id); if (!LN.saidOut) { LN.saidOut = 1; toast(`Your lantern is out. Press ${K('e')} at one that burns.`, '#ffd98a'); } return true; }
  if (LN.rest[id] > 0) return petalNo(id);
  LN.rest[id] = SPELLS[id].rest + (id === 'glow' ? SPELLS.glow.last : 0); LN.cast = { id, t: 0 }; R.heroShrug = 0.7; SPELL_ACTS[id](); nightBook().casts = (nightBook().casts | 0) + 1; if (LN.fresh && LN.fresh.id === id) LN.fresh = null; return true;
}
const SPELL_ACTS = {
  glow() { LN.glow = SPELLS.glow.last * (kindly() && caseIs('n_trail') ? 5 : 1); /* long enough to walk along the prints */ const p = G.player; R.rings.push({ x: p.x, y: p.y, r: 30, max: 12 * PX, life: 1.1, color: '#e8efff' }); chord([784, 988, 1175, 1568, 1976], 0.08, 0.06); },
  hush() {
    LN.blue = SPELLS.hush.last; const p = G.player, [x, z] = heroAt(); R.rings.push({ x: p.x, y: p.y, r: 20, max: 8 * PX, life: 0.9, color: '#5f9cff' }); if (AUDIO.ctx && NATURE.out) { hiss(0.75, 0.16, 'bandpass', 3400, 2200, 0, 0, 0.9); voice('sine', 330, 196, 1.4, 0.08, 0.15, 0, 0.1); }
    let hit = hushGhosts(x, z, 8); for (const f of HUSHES) if (f(x, z)) hit = true;
    if (!hit) for (const v of R.npcViews) { const m = v.model; if (m.visible && nearHero(m.position.x, m.position.z, 5)) { floater(m.position.x * PX, m.position.z * PX, 'Haaah...', '#cfe0ff', 2.2, 'word'); voice('sine', 260, 150, 1.0, 0.07, 0.2, 0, 0.25); } }
  },
  lift() {
    const t = liftTarget(); chord([392, 494, 587, 784], 0.09, 0.07, 'triangle'); if (t) { t.t = 0; LN.up = t; if (t.up) t.up(); const q = t.at(); burst(q.x * PX, q.z * PX, '#ffb0e8', 18, (q.y || 0) + 0.4); }
    else { LN.self = 3; const [x, z] = heroAt(); burst(x * PX, z * PX, '#ffb0e8', 16, 0.4); }
  },
};
// The thing in front of you that shimmers.
function liftTarget() {
  const [x, z] = heroAt(), a = lookMode() ? R.cam.yaw : G.player.angle; let best = null, bs = 1.1;
  for (const q of LIFTS) { const o = q.at(); if (!o) continue; const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > (q.far || 9)) continue; const off = d < 1.2 || q.gate && kindly() /* the gate, wherever one looks */ ? 0 : Math.abs(angleDiff(a, Math.atan2(dz, dx))), s = off + d * 0.03; if (off < 0.75 + (o.r || 0) / Math.max(1, d) && s < bs) { bs = s; best = q; } }
  return best;
}

// ---------- Out, and lit again ----------

function blowOut(who, forced) {
  if (!LN.lit || !hasLantern() || typeof MN !== 'undefined' && MN.carry) return false; LN.lit = false; LN.outT = 0; LN.glow = 0; LN.forced = !!forced; LN.outs = (LN.outs || 0) + 1;
  if (AUDIO.ctx && NATURE.out) hiss(0.34, 0.3, 'bandpass', 1500, 500, 0, 0, 0.7); const [x, z] = heroAt(); for (let i = 0; i < 7; i++) puff(x * PX, z * PX, '#c8ccd8', 1.1 + i * 0.05); return true;
}
function relight(how) {
  if (LN.lit) return; LN.lit = true; LN.outT = 0; if (how !== 'learn') { chord([523, 784], 0.12, 0.07); if (AUDIO.ctx && NATURE.out) hiss(0.25, 0.14, 'highpass', 2500, 5200, 0, 0, 0.6); } const [x, z] = heroAt(); burst(x * PX, z * PX, '#ffcf8a', 16, 1.1);
}
// Is there colour at this place? (metres)
const litAt = (x, z) => LN.lit && hasLantern() && nearHero(x, z, LN.r) || LN.burn.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2]);

function stepLantern(dt) {
  for (const k in LN.rest) LN.rest[k] = Math.max(0, LN.rest[k] - dt); for (const k in LN.shake) LN.shake[k] = Math.max(0, LN.shake[k] - dt);
  LN.glow = Math.max(0, LN.glow - dt); LN.blue = Math.max(0, LN.blue - dt); if (LN.cast && (LN.cast.t += dt) > 1.2) LN.cast = null; if (LN.fresh && (LN.fresh.t -= dt) < 0) LN.fresh = null;
  const p = G.player; if (LN.self > 0) { LN.self = Math.max(0, LN.self - dt); const t = 3 - LN.self; p.lift = 2.5 * easeIO(clamp(t / 0.7, 0, 1)) * easeIO(clamp(LN.self / 0.8, 0, 1)); LN.wasUp = true; } else if (LN.wasUp) { LN.wasUp = false; p.lift = 0; sfx('land', 0.4); }
  const u = LN.up; if (u) { u.t += dt; const L = u.last || 5; u.h = (u.high || 3) * easeIO(clamp(u.t / 0.9, 0, 1)) * easeIO(clamp((L - u.t) / 0.7, 0, 1)); if (u.t >= L || !u.at()) { u.h = 0; LN.up = null; if (u.down) u.down(); } }
  if (!hasLantern()) return;
  if (!LN.lit) { LN.outT += dt; const wait = [4, 8, 1e9][nightLevel()]; if (LN.outT > (LN.forced ? Math.max(wait, 6) : wait)) relight('self'); }
  if (!G.cine && !G.dialogue && !G.kart && !G.nearPlace && !G.nearNpc && lanternHeld()) {
    const b = nightBook(); let best = -1, bd = 2.3; (LN.lamps || []).forEach((q, i) => { const d = Math.hypot(q.x - p.x / PX, q.z - p.y / PX); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && !b.lamps[best] && LN.lit) G.nearPlace = { kind: 'odd', text: 'light the dead lantern', use: () => { R.heroShrug = 0.8; lightLamp(best); } };
    else if (!LN.lit && (best >= 0 && b.lamps[best] || nearFlame())) G.nearPlace = { kind: 'odd', text: 'light your lantern again', use: () => { R.heroShrug = 0.8; relight('lamp'); } };
  }
}
const FLAMES = []; // other fires to light yours at: [x, z, radius]
const nearFlame = () => LN.pools && LN.pools.some(q => nearHero(q[0], q[1], 3)) || FLAMES.some(q => (typeof q === 'function' ? q() : nearHero(q[0], q[1], q[2])));

// ---------- What it looks like ----------

function makeLantern() { // six panes in an iron cage, a ring to hold it by, and a flame that has opinions
  const g = new THREE.Group(), iron = mat('#2c2824', { metal: true, rough: 0.62 }), list = [];
  list.push(placed(new THREE.ConeGeometry(0.105, 0.075, 6), 0, 0.125, 0), placed(new THREE.CylinderGeometry(0.075, 0.09, 0.022, 6), 0, -0.1, 0), placed(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 8), 0, 0.172, 0), placed(new THREE.TorusGeometry(0.042, 0.007, 6, 16), 0, 0.222, 0)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; list.push(placed(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 4), Math.cos(a) * 0.082, 0, Math.sin(a) * 0.082)); }
  const cage = mesh(geo('ln-cage', () => { const m = mergeAll(list); R.disposables.splice(R.disposables.indexOf(m), 1); return m; }), iron, 0, 0, 0, g); cage.castShadow = false;
  const glass = new THREE.MeshBasicMaterial({ color: '#ffc27a', transparent: true, opacity: 0.4, depthWrite: false }), pane = mesh(geo('ln-pane', () => new THREE.CylinderGeometry(0.079, 0.079, 0.18, 6, 1, true)), glass, 0, 0, 0, g); pane.castShadow = false;
  const flame = mesh(geo('ln-flame', () => { const q = new THREE.SphereGeometry(0.03, 10, 10), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) p.setXYZ(i, p.getX(i) * (1 - y / 0.045), y * 2.6, p.getZ(i) * (1 - y / 0.045)); } const C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = clamp((p.getY(i) + 0.03) / 0.108, 0, 1); C[i * 3] = 1; C[i * 3 + 1] = 0.52 + 0.46 * Math.sin(Math.min(1, k * 1.5) * Math.PI); C[i * 3 + 2] = 0.12 + 0.62 * Math.exp(-Math.pow((k - 0.32) / 0.2, 2)); p.setX(i, p.getX(i) * 0.62); p.setZ(i, p.getZ(i) * 0.62); } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); return q; }), new THREE.MeshBasicMaterial({ color: '#fff0c8', vertexColors: true }), 0, -0.028, 0, g); flame.castShadow = false; mesh(geo('ln-wax', () => new THREE.CylinderGeometry(0.026, 0.03, 0.045, 10)), mat('#d8cba8', { rough: 0.7 }), 0, -0.072, 0, g).castShadow = false;
  const halo = glow('#ffb45e', 0.9, 0, 0, 0, g, 0.6); halo.material = halo.material.clone(); g.userData = { glass, flame, halo }; return g;
}
const lnV = new THREE.Vector3(), lnC = new THREE.Color(), LN_WARM = new THREE.Color('#ffc791'), LN_TINT = new THREE.Color(), LN_SILVER = new THREE.Color('#dfe8ff'), LN_BLUE = new THREE.Color('#5f9cff'), LN_PINK = new THREE.Color('#ffb0e8');
function viewLantern(dt) {
  const p = G.player, x = p.x / PX, z = p.y / PX, on = lanternHeld() && !G.cine && R.hero && G.running || LN.film, carry = typeof MN !== 'undefined' && MN.carry;
  const want = !hasLantern() ? 0 : carry ? 9 : !LN.lit ? 0 : LN.blue > 0 ? 2.6 : LN.glow > 0 ? 12 : 5; LN.r += (want - LN.r) * Math.min(1, dt * (want > LN.r ? 4.5 : 9)); LN.k += ((LN.lit ? 1 : 0) - LN.k) * Math.min(1, dt * 9);
  if (!LN.held) { LN.held = makeLantern(); } const g = LN.held; if (g.parent !== R.scene) R.scene.add(g); g.visible = !!on; let inHand = false;
  if (on && !LN.film) {
    if (firstPerson() || !R.hero.visible) { const c = R.camera; lnV.set(-0.36, -0.27, -0.66).applyQuaternion(c.quaternion).add(c.position); lnV.y += Math.sin(viewTime() * (p.moving ? 9 : 2)) * 0.008; g.position.copy(lnV); g.position.y -= hillAt(lnV.x, lnV.z); g.scale.setScalar(1); g.rotation.set(0, -R.cam.yaw, Math.sin(viewTime() * 3.1) * 0.05); }
    else { const h = R.hero.userData.hands && R.hero.userData.hands[1]; if (h) { R.hero.updateMatrixWorld(true); h.getWorldPosition(lnV); } else lnV.set(x, 1.0, z); inHand = true; g.position.set(lnV.x + Math.cos(p.angle) * 0.05, lnV.y - 0.24, lnV.z + Math.sin(p.angle) * 0.05); g.scale.setScalar(1.25); g.rotation.set(Math.sin(viewTime() * 2.3) * 0.06, -p.angle, Math.sin(viewTime() * 3.1) * 0.08); }
  } else if (LN.film) { const F = LN.film, h = F.hand && R.hero && R.hero.userData.hands && R.hero.userData.hands[1]; if (h) { inHand = true; R.hero.updateMatrixWorld(true); aimArm(R.hero, 1, lnV.set(F.hand[0], F.hand[1] - hillAt(p.x / PX, p.y / PX), F.hand[2])); R.hero.updateMatrixWorld(true); h.getWorldPosition(lnV); g.position.set(lnV.x + Math.cos(p.angle) * 0.045, lnV.y - 0.235 * F.s, lnV.z + Math.sin(p.angle) * 0.045); } else g.position.set(F.x, F.y - hillAt(F.x, F.z), F.z); g.scale.setScalar(F.s || 1.3); g.rotation.set(0, h ? -p.angle + 0.3 : viewTime() * 0.2, Math.sin(viewTime() * 1.7) * 0.02); }
  if (R.hero) R.hero.userData.carries = inHand ? g : null; LN.at.copy(on ? g.position : lnV.set(x, 1.1, z)); if (inHand) LN.at.y += deckAt(x, z) - deckAt(LN.at.x, LN.at.z); /* its light goes with the feet too (handsOnDeck, js/world.js) */ const D = g.userData, fl = 0.92 + 0.08 * Math.sin(viewTime() * 11) * Math.sin(viewTime() * 3.7), c = lnC.copy(LN_WARM); if (LN.glow > 0) c.lerp(LN_SILVER, Math.min(1, LN.glow)); if (LN.blue > 0) c.copy(LN_BLUE); if (LN.cast && LN.cast.id === 'lift') c.lerp(LN_PINK, 1 - LN.cast.t / 1.2);
  D.glass.color.copy(c); D.glass.opacity = (0.05 + 0.18 * LN.k) * (LN.film ? 0.5 : 1); D.halo.material.color.copy(c); D.halo.material.opacity = 0.62 * LN.k * fl; D.halo.visible = LN.k > 0.02; D.halo.scale.setScalar(LN.glow > 0 ? 1.7 : LN.blue > 0 ? 0.5 : 0.95); D.flame.visible = LN.k > 0.1; D.flame.scale.set(1, (LN.blue > 0 ? 0.45 : 1) * fl, 1); D.flame.material.color.copy(c).lerp(lnC2.set('#ffffff'), 0.6);
  SILVER_U.L.value.set(x, z, Math.max(0.01, LN.r), clamp(LN.glow, 0, 1)); viewLamps(dt);
}
const lnC2 = new THREE.Color(), LAMP_DEAD = new THREE.Color('#1a1820'), LAMP_LIT = new THREE.Color('#ffcf8a');
function viewLamps(dt) {
  if (!LN.pane) return; const b = nightBook().lamps; let moved = false; LN.burn.length = 0; const day = typeof morningCame === 'function' && morningCame() ? nightAmount() : 1;
  LN.lamps.forEach((q, i) => { const on = !!b[i]; if (on) q.t += dt; const k = on ? clamp(q.t / 0.6, 0, 1) : 0; if (q.k !== k) { q.k = k; LN.pane.setColorAt(i, lnC.copy(LAMP_DEAD).lerp(LAMP_LIT, k)); moved = true; } LN.halo.userData.set(i, k * 0.42 * (0.4 + 0.6 * day)); LN.halo.userData.set(i + LN.lamps.length, k * 0.2 * day); if (k > 0) LN.burn.push([q.x, q.z, 4.6 * k]); });
  if (moved) LN.pane.instanceColor.needsUpdate = true; for (const q of LN.pools || []) LN.burn.push(q);
}
// The one lamp of the scene that really lights things stands in your lantern (called by viewKilnLight, after everything else has set it).
const inkLight = (x, z, r, y) => lookLight(x, z, r, null, y); // a light of the engraving; y: how high it hangs, without it a metre above the ground there
function viewLanternLight() {
  const L = R.lantern, carry = typeof MN !== 'undefined' && MN.carry; if (!hasLantern()) { L.color.set('#ffcf9a'); L.distance = 18; return; }
  L.color.copy(carry ? LN_SILVER : LN.blue > 0 ? LN_BLUE : LN.glow > 0 ? LN_SILVER : LN_WARM); const y = hillAt(LN.at.x, LN.at.z); L.position.set(LN.at.x, LN.at.y + y + (carry ? 0.6 : 0.5), LN.at.z); L.distance = Math.max(4, LN.r * 2.4); L.intensity = (carry ? 1.1 : LN.glow > 0 ? 1.1 : 0.85) * Math.max(LN.k, carry ? 1 : 0) * (LN.film && LN.film.k || 1) * (0.95 + 0.05 * Math.sin(viewTime() * 9.1)) + 0.05; if (typeof morningCame === 'function' && morningCame()) L.intensity *= nightAmount();
}

// ---------- The petals on the screen ----------

function spellUseful(id) { // would it do something, here and now?
  if (!knowsSpell(id) || !LN.lit || LN.rest[id] > 0) return false; const [x, z] = heroAt(); if (id === 'glow') return LN.glow <= 0 && (caseIs('n_trail') || !!(SH.e && !SH.e.dead)); if (id === 'hush') return GH.list.some(q => q.st !== 'none' && q.st !== 'seat' && !(q.sleep > 0) && Math.hypot(q.x - x, q.z - z) < 9);
  return LIFTS.some(l => { const q = l.at && l.at(); return q && Math.hypot(q.x - x, q.z - z) < Math.min(7, l.far || 7); });
}
function hudPetals() {
  let el = document.getElementById('petals'); const on = hasLantern() && nightOpen() && !G.cine && !MN.carry; if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'petals'; el.innerHTML = '<svg viewBox="0 0 60 80"><path d="M30 2v10M18 20l12-9 12 9zM18 24h24l-3 38H21zM16 66h28" /><ellipse id="petal-flame" cx="30" cy="46" rx="6" ry="11"/></svg>' + Object.entries(SPELLS).map(([id, s]) => `<i id="petal-${id}" style="--c:${s.tint}"><svg viewBox="0 0 40 40"><path d="${SPELL_ICON[id]}"/></svg><b>${s.key}</b></i>`).join(''); $('hud').appendChild(el); }
  if (LN.hudOn !== on) { LN.hudOn = on; el.classList.toggle('hidden', !on); } if (!on) return; el.classList.toggle('out', !LN.lit);
  for (const id in SPELLS) { const q = $('petal-' + id), s = SPELLS[id], use = spellUseful(id), full = s.rest + (id === 'glow' ? s.last : 0), key = `${knowsSpell(id) ? 1 : 0}${LN.rest[id] > 0 ? Math.ceil(LN.rest[id] / full * 24) : 0}${LN.shake[id] > 0 ? 's' : ''}${LN.fresh && LN.fresh.id === id ? 'n' : ''}${use ? 'u' : ''}`; if (q._k === key) continue; q._k = key; q.className = (knowsSpell(id) ? 'on' : '') + (LN.rest[id] > 0 ? ' rest' : '') + (LN.shake[id] > 0 ? ' no' : '') + (LN.fresh && LN.fresh.id === id ? ' new' : '') + (use ? ' use' : ''); q.style.setProperty('--k', LN.rest[id] > 0 ? 1 - LN.rest[id] / full : 1); }
}
