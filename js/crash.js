// The Lumen falls on Pyra: the film, and what is left of her beside the Stone Egg.
//   crashFilm(done, again)  the whole fall; again: only remembered, at the furrow, after the story
//   crashDue(planetId)      does the next arrival end like this?
//   smokeColumn(...)        a column of smoke as one moving sheet: the camp, the wreck, a broken kart

const WK = { world: null, at: null, lamp: { x: 13.0, z: 31.3 }, g: null, wing: null, taken: false };
const WK_C = { x: 14.8, z: 26.7 }, WK_DIR = { x: -0.359, z: 0.933 }, WK_YAW = Math.atan2(-0.359, 0.933), WAKE = { x: 18.4, z: 25.4 }, FURROW = { x: 19.3, z: 20.4 };
const crashDue = id => id === 'pyra' && (stepIs('to_pyra') || storyFlag('crashAgain'));
const wreckHere = () => !!G.planet && G.planet.id === 'pyra' && !!G.prog && stepFrom('p_light') && !stepPast('h_lumen') && !storyFlag('crashAgain');

function smokeColumn(x, z, w, h, { color = '#3a3336', dense = 0.8, embers = 0, lean = 0.22 } = {}) {
  const g = track(new THREE.PlaneGeometry(1, 1, 6, 14)); g.translate(0, 0.5, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { T: SC_TIME, S: { value: new THREE.Vector4(w, h, dense, embers) }, lean: { value: lean }, c: { value: new THREE.Color(color) }, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + 'uniform vec4 S; uniform float lean, T; varying vec2 vQ; varying float vD; void main() { vec3 b = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; b.y += hillY(b.xz); vec2 d = normalize(cameraPosition.xz - b.xz + vec2(0.001)); float y = position.y, k = S.x * (0.16 + 0.84 * pow(y, 0.75)); vec3 p = b + vec3(d.y, 0.0, -d.x) * position.x * k + vec3(0.0, y * S.y, 0.0) + vec3(0.8, 0.0, 0.45) * lean * S.y * y * y; p.x += sin(y * 5.0 - T * 0.5) * S.x * 0.06 * y; vQ = vec2(position.x + 0.5, y); vD = distance(cameraPosition, p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform float T; uniform vec4 S; uniform vec3 c; varying vec2 vQ; varying float vD; ${HZ_NOISE} void main() { vec2 q = vec2(vQ.x * 2.4, vQ.y * S.y / S.x * 1.5 - T * 0.34); float n = n2(q) * 0.55 + n2(q * 2.3 + 4.0) * 0.3 + n2(q * 5.0 - T * 0.2) * 0.15, e = 1.0 - pow(abs(vQ.x * 2.0 - 1.0), 1.7);
      float a = smoothstep(0.28, 0.62, n * (0.5 + 0.75 * e)) * e * smoothstep(1.0, 0.35, vQ.y) * smoothstep(0.0, 0.03, vQ.y) * S.z; vec3 k = c * (0.55 + 0.9 * n); k += vec3(1.0, 0.34, 0.08) * 0.5 * smoothstep(0.16, 0.0, vQ.y) * S.w;
      vec2 g = vec2(vQ.x * 13.0, vQ.y * S.y * 1.6 - T * 2.6); vec2 id = floor(g); float s = step(0.93, h1(id)) * smoothstep(0.34, 0.05, length(fract(g) - 0.5)) * e * smoothstep(0.75, 0.1, vQ.y) * S.w; gl_FragColor = vec4(k + vec3(1.0, 0.55, 0.16) * s * 2.2, max(a, s) * smoothstep(0.4, 3.0, vD)); 
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` })); m.position.set(x, 0, z); m.frustumCulled = false; m.renderOrder = 2; return m;
}

// ---------- What lies there afterwards ----------

function tornWing() { // the wing that came off, as a thing of its own, centred on its middle
  const g = new THREE.Group(), D = THREE.DoubleSide; if (!GEO_CACHE['ship-wing1']) makeShipModel(true); const hull = panelled(scanMaterial('#c2baa8', 'paint', 2.4, { side: D, roughness: 0.55, metalness: 0.15 })), gold = scanMaterial('#b57e34', 'paint', 1.2, { side: D, roughness: 0.5, metalness: 0.35 }), dark = scanMaterial('#565b64', 'paint', 1.6, { side: D, roughness: 0.55, metalness: 0.3 });
  for (const [n, m] of [['wing', hull], ['edge', gold], ['flap', dark], ['vein', mat('#23262c', { rough: 0.6 })]]) mesh(geo(`ship-${n}1`, () => null), m, -2.4, 0.2, 0.2, g); return g;
}
function wreckModel() { // makeShipModel without its right wing, nose down in the rock
  const root = makeShipModel(true, 1), ship = root.userData.ship, g = new THREE.Group(); root.remove(ship); g.add(ship); g.userData.ship = ship; return g;
}
function furrowMesh() { // a long scar: black glass in the middle, thrown-up rock on both sides
  const list = [], edge = [], r = seededRandom(7), pts = [[21.6, 14.8], [20.6, 17.0], [19.3, 19.6], [17.9, 22.0], [16.7, 24.0], [15.7, 25.9]];
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az), w = 1.5 + 0.35 * Math.sin(i * 2); list.push(placed(new THREE.BoxGeometry(w, 0.02, l * 1.12), (ax + bx) / 2, 0.012, (az + bz) / 2, 0, a, 0)); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const t = (k + r()) / 5, o = w * 0.5 + 0.12 + r() * 0.35, h = 0.14 + r() * 0.24; edge.push(placed(sculpt(new THREE.IcosahedronGeometry(1, 1), 0.35, 2, i * 9 + k), ax + (bx - ax) * t + Math.cos(a) * s * o, h * 0.3, az + (bz - az) * t - Math.sin(a) * s * o, r(), r() * 3, r(), h * 1.7, h, h * 1.7)); } }
  const g = new THREE.Group(), a = new THREE.Mesh(mergeAll(list), mat('#2b2226', { rough: 0.3 })), b = new THREE.Mesh(mergeAll(edge), scanMaterial('#191519', 'stone', 2, { roughness: 1 })); a.receiveShadow = true; b.castShadow = b.receiveShadow = true; g.add(a, b); return g;
}
function buildWreck(planet) { // called when a world is built (js/render3d.js)
  WK.world = null; WK.at = null; WK.g = WK.wing = WK.smoke = WK.body = null; if (planet.id !== 'pyra' || !G.prog) return; WK.world = R.world;
  if (stepFrom('p_light') && !storyFlag('crashAgain')) { WK.furrow = furrowMesh(); R.world.add(WK.furrow); }
  if (G.title || wreckHere()) placeWreck();
  // The camp's fire is the first friendly thing you see from the Spire, and shows a child the way (js/kiln.js: "Follow the smoke").
  R.world.add(smokeColumn(25.5, 106.5, 8.5, 48, { color: '#5a5054', dense: 0.85, embers: 1, lean: 0.3 }));
}
function placeWreck() {
  const g = WK.g = wreckModel(), s = g.userData.ship; s.position.set(0, 0.86, 0); s.rotation.set(0.15, 0, -0.24, 'YXZ'); g.position.set(WK_C.x, 0, WK_C.z); g.rotation.y = WK_YAW; R.world.add(g); WK.at = WK_C;
  const w = WK.wing = tornWing(); w.position.set(7.3, 0.95, 31.8); w.rotation.set(0.2, 0.9, 1.05); R.world.add(w);
  const rnd = seededRandom(21), bits = []; for (let i = 0; i < 16; i++) { const t = rnd(), o = (rnd() - 0.5) * 5; bits.push(placed(new THREE.BoxGeometry(0.12 + rnd() * 0.4, 0.03, 0.1 + rnd() * 0.3), mix(20.6, 13.6, t) + o * 0.93, 0.05 + rnd() * 0.04, mix(17, 29, t) + o * 0.36, rnd() * 0.4, rnd() * 6, rnd() * 0.4)); }
  const m = new THREE.Mesh(mergeAll(bits), scanMaterial('#8c8474', 'paint', 1, { roughness: 0.6, metalness: 0.3 })); m.castShadow = true; R.world.add(m);
  WK.smoke = smokeColumn(15.7, 24.3, 2.6, 11, { color: '#2c2628', dense: 0.8, embers: 0.6, lean: 0.12 }); R.world.add(WK.smoke);
  // Its last running light, and ARIA's own light in the nose.
  WK.run = glow('#9fe8ff', 0.9, WK_C.x - 3.2, 1.25, WK_C.z - 0.6, R.world, 0.9); WK.run.material = WK.run.material.clone(); WK.lampG = makeAriaLight(); WK.lampG.position.set(WK.lamp.x, 0.75, WK.lamp.z - 0.35); WK.lampG.scale.setScalar(2.1); R.world.add(WK.lampG);
  dressWreck();
  for (const [k, r] of [[3.6, 26], [2.4, 34], [1.1, 40], [-0.4, 44], [-1.9, 42], [-3.2, 34]]) addCollider({ x: (WK_C.x + WK_DIR.x * k) * PX, y: (WK_C.z + WK_DIR.z * k) * PX, r }); for (const k of [1.5, 2.7, 3.7]) addCollider({ x: (WK_C.x - WK_DIR.z * k + WK_DIR.x * 0.4) * PX, y: (WK_C.z + WK_DIR.x * k + WK_DIR.z * 0.4) * PX, r: 22 }); addCollider({ x: 7.3 * PX, y: 31.8 * PX, r: 40 });
}
function viewWreck(dt) {
  if (WK.world !== R.world) return; const near = stepIs('p_light') && !WK.taken; if (WK.run && WK.body) { WK.run.material.opacity = WK.body.flicker(viewTime()) ? 0.95 : 0.06; const c = R.camera.position, far = Math.hypot(c.x - WK_C.x, c.z - WK_C.z) > 40; if (far !== WK.wide) { WK.wide = far; WK.body.far(far); } } else if (WK.run) { const f = Math.sin(viewTime() * 3.1) + Math.sin(viewTime() * 7.7) * 0.6 + Math.sin(viewTime() * 23) * 0.3; WK.run.material.opacity = f > 0.2 ? 0.95 : 0.08; }
  if (WK.lampG) { WK.lampG.visible = near; if (near) { WK.lampG.quaternion.copy(R.camera.quaternion); lightAriaLight(WK.lampG, 5, viewTime()); WK.lampG.userData.halo.scale.setScalar(1.5 + 0.5 * Math.sin(viewTime() * 2.6)); } }
  // Long afterwards, at the scar: you may see it again.
  if (stepPast('h_lumen') && !G.cine && !(G.combatT > 0) && !G.nearPlace && Math.hypot(G.player.x / PX - FURROW.x, G.player.y / PX - FURROW.z) < 2.6) G.nearPlace = { kind: 'odd', text: 'remember the crash', use: () => crashFilm(() => { R.cam.ready = false; }, true) };
}

// ---------- The film ----------

// The Gate reaches for the ship: five long fingers of light, revealed from the ring outwards.
function gateHand(to) {
  const pos = [], e = [], idx = [], N = 40, p = new THREE.Vector3(), q = new THREE.Vector3(), s = new THREE.Vector3(), eye = new THREE.Vector3(to.x - 8, to.y + 3, to.z + 16), from = new THREE.Vector3(GATE.x, GATE.y, GATE.z);
  for (let f = 0; f < 5; f++) { const a = -0.3 + f * 0.62, r = 5.5, tip = new THREE.Vector3(to.x + Math.cos(a) * r, to.y + Math.sin(a) * r - 1.5, to.z + 2.5 - (f === 0 ? 3 : 0)), mid = new THREE.Vector3((from.x + to.x) / 2 + Math.cos(a) * 17, (from.y + to.y) / 2 + 9 + Math.sin(a) * 15, (from.z + to.z) / 2), c = new THREE.CatmullRomCurve3([from, mid, new THREE.Vector3(tip.x + Math.cos(a) * 3.5, tip.y + Math.sin(a) * 3.5, tip.z - 9), tip, new THREE.Vector3(to.x + Math.cos(a) * 1.4, to.y + Math.sin(a) * 1.4, to.z + 5)]), b = pos.length / 3;
    for (let i = 0; i <= N; i++) { const t = i / N; c.getPoint(t, p); c.getTangent(t, q); s.subVectors(eye, p).cross(q).normalize().multiplyScalar(mix(2.6, 0.5, Math.pow(t, 0.6))); pos.push(p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z); e.push(t, 0, t, 1); if (i < N) { const k = b + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME, k: { value: 0 }, a: { value: 1 } }, vertexShader: 'attribute vec2 e; varying vec2 vE; void main() { vE = e; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float T, k, a; varying vec2 vE; ${HZ_NOISE} void main() { float s = abs(vE.y - 0.5) * 2.0, n = n2(vec2(vE.x * 22.0 - T * 3.5, vE.y * 3.0)), l = pow(1.0 - s, 1.8) * (0.5 + 0.9 * n) + pow(1.0 - s, 9.0) * 0.9, on = smoothstep(k, k - 0.09, vE.x); vec3 c = mix(vec3(0.62, 0.32, 1.0), vec3(0.95, 0.86, 1.0), pow(1.0 - s, 5.0)); gl_FragColor = vec4(c * l * on * a * (0.6 + 1.6 * smoothstep(k - 0.16, k - 0.02, vE.x)), 1.0); }` })); m.frustumCulled = false; m.material.userData.glow = true; return m;
}

function crashFilm(done, again) {
  const p = G.player, was = { x: p.x, y: p.y, angle: p.angle }, root = makeLumen(false), ship = root.userData.ship, W = { bank: 0, spin: 0, off: 0, n: 0, ax: 0, x: 60, y: 58, z: 40 }; root.remove(ship); shipLegs(ship, false, true); if (shipBody(ship)) shipBody(ship).flying().wing(false).wing(true); // cut now, so that nothing stands still when the handle goes
  const y0 = terrainY(13, 32), fx = new THREE.Group(), trail = [], once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, V = THREE.Vector3;
  R.scene.add(fx); fx.add(ship); const flames = [-1, 1].map(s => jet(ship, s * 1.12, -0.12, -3.4, 0.27, '#4aa4ff')), fire = [0, 1, 2].map(i => glow(['#ffb46a', '#ff7a2a', '#ffd9a0'][i], [7, 12, 4][i], 0, 0, -1.5 - i, ship, 0)); fire.forEach(f => { f.material = f.material.clone(); });
  engineFit(ship, flames); const tail = new THREE.Mesh(new THREE.ConeGeometry(1.5, 46, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#9feaff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); tail.visible = false; fx.add(tail);
  // Ash: big dark torn sprites rushing up past the ship.
  const ash = [], rnd = seededRandom(9); for (let i = 0; i < 46; i++) { const m = new THREE.SpriteMaterial({ map: smokeTexture(), color: new THREE.Color(i % 5 === 0 ? '#6a3a2c' : '#3a3438').multiplyScalar(0.7 + rnd() * 0.6), transparent: true, opacity: 0, depthWrite: false, rotation: rnd() * TAU, fog: false }), s = new THREE.Sprite(m); s.scale.setScalar(14 + rnd() * 22); s.userData = { a: rnd() * TAU, r: 7 + rnd() * 26, z: rnd() * 90, k: 0.35 + rnd() * 0.5 }; s.visible = false; fx.add(s); ash.push(s); }
  const pal = new V(70, 66, 74), hand = gateHand(pal); fx.add(hand); if (!WK.furrow || !WK.furrow.parent) { WK.furrow = furrowMesh(); R.world.add(WK.furrow); } if (!WK.g) { WK.taken = false; placeWreck(); } const late = [WK.g, WK.wing, WK.smoke, WK.run, WK.lampG, WK.furrow]; for (const o of late) o.visible = false; WK.world = null;
  const wing = NS.g ? wreckPiece('wingL') : tornWing(); wing.visible = false; fx.add(wing);
  const set = (x, y, z, yaw, pitch, roll) => { ship.position.set(x, y - hillAt(x, z), z); ship.rotation.set(pitch, yaw, roll, 'YXZ'); }, fires = k => fire.forEach((f, i) => { f.material.opacity = k * [0.75, 0.45, 0.9][i] * (0.8 + Math.random() * 0.4); });
  const A = new V(23.4, 9.2 + y0 * 0, 9.8), B = new V(20.5, 1.0, 17.2), C = new V(17.8, 1.0, 22.1), E = new V(WK_C.x, 0.86, WK_C.z), sky = new V(49, 66, -56), v = new V(), once2 = () => { const ok = W.n < 1 || W.off / W.n < 0.42; return ok; };
  G.enemies = G.enemies.filter(e => Math.hypot(e.x / PX - 15, e.y / PX - 28) > 34); G.telegraphs.length = 0; input.keys.clear(); p.dashT = 0; stopMusic(); G.hush = true; scoreHush(40); DG.film = true; DG.mode = ''; BD.mode = ''; R.heroHide = true; if (R.aria) R.aria.visible = false; openEgg(0); if (DG.nest) DG.nest.userData.u.k.value = 0.3;
  p.x = WAKE.x * PX; p.y = WAKE.z * PX; p.angle = Math.atan2(31 - WAKE.z, 13 - WAKE.x); G.currentZone = zoneAt(p.x, p.y);
  const N = DG.nest ? DG.nest.position : { x: 12, z: 33 }, ny = terrainY(N.x, N.z), end = () => {
    R.scene.remove(fx); for (const s of ash) s.material.dispose(); hand.geometry.dispose(); tail.geometry.dispose(); freeMade(ship); R.heroHide = false; DG.film = false; G.hush = false; R.camera.up.set(0, 1, 0); nightfall(0); scoreRelease(); for (const o of late) o.visible = true; WK.world = R.world; openEgg(1); document.body.classList.remove('red-alert'); R.cam.ready = false; R.handsFree = false;
    if (again) { p.x = was.x; p.y = was.y; p.angle = was.angle; for (const o of [WK.g, WK.wing, WK.smoke, WK.run, WK.lampG]) o.visible = false; DG.mode = ''; startMusic(); done(); return; }
    delete G.prog.story.flags.crashAgain; const b = buddyState(); b.kiln = 1; b.fed = 0; b.big = 0; delete G.prog.story.flags.zapOut; R.cam.yaw = p.angle; dragonTo('follow', { x: WAKE.x - 1.2, z: WAKE.z + 1.1, y: 0 }); keepOnLand(p); startMusic(); done();
  };
  // Two bounces, or only one if you held her level.
  const hop = () => (once2() ? 0.9 : 2.6);
  playCine([
    // Pyra fills the view, and the Gate reaches out.
    { dur: 4.2, fov: 54, start: () => { filmSay('aria', 'It is pulling. It wants my heart. Hold on to something!'); GV.film = [0.7, 1, 0, 0]; if (AUDIO.ctx && NATURE.out) { voice('sine', 38, 62, 4, 0.5, 0.4, 0, 1.2); voice('sawtooth', 76, 118, 3.6, 0.06, 0.6, 0, 1.4); hiss(4.2, 0.3, 'bandpass', 300, 1500, 0, 0, 0.6); } },
      tick: t => { const k = easeIO(t); hand.material.uniforms.k.value = 0.15 + 0.95 * easeIO(clamp(t / 0.62, 0, 1)); const j = t > 0.62 ? (t - 0.62) * 7 : 0; set(pal.x + Math.sin(t * 40) * 0.12 * j, pal.y + 0.6 - j * 1.1, pal.z + 2 - k * 1.5 - j * 1.5, Math.atan2(GATE.x - pal.x, GATE.z - pal.z) * 0.86, 0.1 + j * 0.12, Math.sin(t * 9) * 0.12 + j * 0.35); flames.forEach(f => f.scale.set(0.3, 0.3, (t > 0.62 ? Math.random() < 0.5 ? 0.2 : 2.2 : 2.2) * (0.8 + Math.random() * 0.4))); if (t > 0.6) { at('grab', () => { sfx('impact', 0.7); shakeCamera(18); impactFlash(0.35); }); R.shake = Math.max(R.shake, 8); fires((t - 0.6) * 1.2); } },
      at: (t, pos, look) => { const k = easeIO(t); pos.set(pal.x - 7.5 + k * 2.5, pal.y + 4.4 - k * 1.2, pal.z + 15 - k * 2); look.set(mix(pal.x + 5, pal.x + 2, k), pal.y - 1.5 - k * 1.5, pal.z - 14); } },
    // Yours: she spins, and you try to keep her level. It cannot go wrong.
    { dur: 6.0, fov: 62, cap: `${K('a')} ${K('d')} or the mouse: keep her level`, start: () => { hand.visible = false; for (const s of ash) s.visible = true; Voice.start('aria', 'Nose up! Keep her level!', () => !!G.cine, 1.2); W.bank = 1.5; AIM.lastMove = -1e9; if (AUDIO.ctx && NATURE.out) hiss(6, 0.75, 'bandpass', 420, 1900, 0, 0, 0.5); sfx('fall'); },
      tick: (t, dt) => {
        let ax = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0); if (!ax && performance.now() / 1000 - AIM.lastMove < 3) ax = clamp(((AIM.sx / window.innerWidth) * 2 - 1) * 1.6, -1, 1); if (ax) W.ax = 1;
        const T = t * 6; W.spin += ((Math.sin(T * 1.7) * 3.4 + Math.sin(T * 0.8 + 1) * 2.2) * (1 - 0.3 * t) + ax * 7.5 - W.bank * (W.ax ? 1.6 : 0.4)) * dt; W.spin *= Math.pow(0.35, dt); W.bank += W.spin * dt; if (W.bank > Math.PI) W.bank -= TAU; if (W.bank < -Math.PI) W.bank += TAU; W.off += Math.abs(W.bank) * dt; W.n += dt;
        const y = 58 - t * 12, x = 60, z = 40; set(x, y, z, Math.PI + 0.2, 0.42 + Math.sin(T * 2.3) * 0.08, W.bank); W.x = x; W.y = y; W.z = z; fires(0.5 + 0.5 * t); flames.forEach(f => f.scale.set(0.24, 0.24, Math.random() < 0.6 ? 0.2 : 1.6)); R.shake = Math.max(R.shake, 5 + t * 7);
        for (const s of ash) { const q = s.userData; q.z -= dt * (42 + 26 * t); if (q.z < -14) { q.z += 100; q.a = Math.random() * TAU; } s.position.set(x + Math.cos(q.a) * q.r, y + Math.sin(q.a) * q.r * 0.8 - q.z * 0.42, z - q.z); s.material.opacity = q.k * clamp((90 - q.z) / 30, 0, 1) * clamp((q.z + 14) / 12, 0, 1) * Math.min(1, t * 9); }
        if (Math.random() < dt * 16) R.particles.push({ x: x + rand(-1, 1), y: y - hillAt(x, z), z: z + 2, vx: rand(-3, 3), vy: rand(4, 9), vz: rand(8, 16), life: 0.6, max: 0.6, size: rand(0.06, 0.16), color: new THREE.Color('#ffb060'), grav: 0 });
      },
      at: (t, pos, look) => { pos.set(W.x + Math.sin(W.bank * 0.35) * 2.4, W.y + 4.6, W.z + 11.5 - t * 1.2); look.set(W.x, W.y - 1.6, W.z - 8); } },
    // From the ground, the way the first star fell: the same place in the picture, and then she skips like a flat stone.
    { dur: 7.6, fov: 52, cap: 'Tonight one of our own stars fell.', start: () => { for (const s of ash) s.visible = false; GV.film = null; tail.visible = true; sfx('fall'); fire.forEach(f => f.scale.multiplyScalar(1.5)); flames.forEach(f => { f.visible = false; }); },
      tick: (t, dt) => {
        const s = t * 7.6, ya = WK_YAW, hopY = hop(); let hit = false;
        if (s < 1.75) { const k = s / 1.75; v.lerpVectors(sky, A, k * k * 0.5 + k * 0.5); set(v.x, v.y + hillAt(v.x, v.z), v.z, ya, 0.75, k * 14); fires(1); tail.position.copy(v); tail.position.y += 0; tail.quaternion.setFromUnitVectors(new V(0, 1, 0), TK.a.subVectors(sky, A).normalize()); tail.translateY(23); tail.material.opacity = 0.55; }
        else if (s < 2.05) { at('rim', () => { tail.visible = false; sfx('impact', 1); impactFlash(0.6); shakeCamera(24); burst(A.x * PX, A.z * PX, '#8a6a5a', 60, 8); sparks(A.x * PX, A.z * PX, '#ffb060', 50, 8, 0, 1, 2.6); }); const k = (s - 1.75) / 0.3; v.lerpVectors(A, B, k); set(v.x, v.y + hillAt(v.x, v.z), v.z, ya, 0.3, 14 + k * 1.6); fires(0.9); }
        else if (s < 2.85) { at('b1', () => { hit = true; W.wing = 0; wing.visible = true; if (shipBody(ship)) shipBody(ship).bones.wingL.scale.setScalar(0.001); late[5].visible = true; }); const k = (s - 2.05) / 0.8; v.lerpVectors(B, C, k); v.y += Math.sin(k * Math.PI) * hopY; set(v.x, v.y + hillAt(v.x, v.z), v.z, ya + Math.sin(k * 3) * 0.1, 0.1 - k * 0.2, mix(15.6, 5 * Math.PI, k)); fires(0.8 - 0.3 * k); }
        else { at('b2', () => { hit = true; }); const k = 1 - Math.pow(1 - clamp((s - 2.85) / 1.35, 0, 1), 2.4); v.lerpVectors(C, E, k); set(v.x, v.y + hillAt(v.x, v.z), v.z, ya, mix(-0.1, 0.15, k), mix(0.1, -0.24, k)); fires(Math.max(0, 0.5 - k * 0.6)); if (k < 0.97) { for (let i = 0; i < 4; i++) sparks((v.x + WK_DIR.x * 2) * PX, (v.z + WK_DIR.z * 2) * PX, '#ffb060', 3, 0.3, WK_DIR.x + rand(-0.6, 0.6), WK_DIR.z, 1.6); R.shake = Math.max(R.shake, 12 * (1 - k)); } if (s > 4.1) at('still', () => { sfx('thump', 0.8); WK.smoke.visible = true; if (AUDIO.ctx && NATURE.out) for (let i = 0; i < 9; i++) voice('triangle', 1900 - i * 90, 1700 - i * 90, 0.05, 0.05, 0.4 + i * i * 0.045, (i % 3 - 1) * 0.3, 0.002); }); }
        if (hit) { sfx('impact', 0.9); shakeCamera(24); shockwave(v.x * PX, v.z * PX, 1.2); burst(v.x * PX, v.z * PX, '#6a5048', 60, 0.8); sparks(v.x * PX, v.z * PX, '#ffb060', 60, 0.8, WK_DIR.x, WK_DIR.z, 2.4); }
        if (W.wing !== undefined && W.wing < 1.6) { W.wing += dt; const k = Math.min(1, W.wing / 1.6), x = mix(B.x, 7.3, k), z = mix(B.z, 31.8, k); wing.position.set(x, 1.2 + Math.abs(Math.sin(k * Math.PI * 1.5)) * 3.4 * (1 - k * 0.5), z); wing.rotation.set(k * 3, k * 9, 1.05 + (1 - k) * 13); if (k >= 1) { at('wing', () => { sfx('thump', 0.7); shakeCamera(8); wing.visible = false; late[1].visible = true; }); } }
        for (let i = 0; i < 2; i++) if (s > 2 && Math.random() < 0.6) { const a = Math.random() * TAU, d = rand(1, 7); R.particles.push({ x: 15 + Math.cos(a) * d, y: rand(1, 5), z: 28 + Math.sin(a) * d, vx: 0.3, vy: -0.5, vz: 0.1, life: 1.6, max: 1.6, size: rand(0.04, 0.09), color: new THREE.Color(Math.random() < 0.3 ? '#ff8a3a' : '#6a6062'), grav: 0 }); }
        if (s > 5.6 && DG.nest) { const u = DG.nest.userData, q = (s - 5.6) / 2; u.egg.rotation.z = 0.16 + Math.sin(s * 26) * 0.11 * q; u.u.k.value = 0.3 + 0.8 * q; at('knock', () => bell(196, 0.5)); if (q > 0.6) at('knock2', () => bell(233, 0.5)); }
      },
      at: (t, pos, look) => { const s = t * 7.6, k = easeIO(clamp((s - 4.4) / 2.6, 0, 1)), q = clamp(s / 2.1, 0, 1); pos.set(mix(9.9, 10.6, k), y0 + mix(1.35, 1.0, k), mix(38.4, 36.2, k)); look.set(mix(mix(21, 17, q), N.x + 0.35, k), y0 + mix(mix(17, 2.4, 1 - Math.pow(1 - q, 1.6)), 0.75, k), mix(18, N.z - 0.2, k)); } },
    // It opens.
    { dur: 3.6, fov: 32, start: () => { impactFlash(0.4); sfx('boom', 0.35); burst(N.x * PX, N.z * PX, '#ffc070', 50, 0.8); if (DG.view) { DG.k = KILN_SCALE[1] * 1.15; dragonTo('nest', { x: N.x, z: N.z, y: 0.42, a: Math.atan2(10.6 - N.x, 36.2 - N.z), k: KILN_SCALE[1] * 1.15, look: 0 }); dragonClip('sit', false, 0); } late.forEach((o, i) => { if (i !== 4) o.visible = true; }); ship.visible = false; }, tick: t => { openEgg(easeIO(clamp(t / 0.16, 0, 1))); if (t > 0.45) at('chirp', () => { mrrpKiln(1.4); }); },
      at: (t, pos, look) => { const k = easeIO(t), r = 2.6 - k * 0.5, a = Math.atan2(36.2 - N.z, 10.6 - N.x); pos.set(N.x + Math.cos(a) * r, ny + 0.98, N.z + Math.sin(a) * r); look.set(N.x, ny + 0.8, N.z); } },
    // Black. Metal ticks as it cools. You open your eyes, on your back, and somebody very small is looking at you, upside down.
    { dur: 7.4, fov: 40, start: () => { nightfall(1); if (AUDIO.ctx && NATURE.out) for (let i = 0; i < 6; i++) voice('triangle', 1500 - i * 70, 1380 - i * 70, 0.05, 0.06, 0.15 + i * 0.24 + (i % 2) * 0.05, 0.2, 0.002); R.camera.up.set(0, -1, 0); if (DG.view) { dragonTo('nest', { x: WAKE.x, z: WAKE.z + 0.62, y: 0.0, a: Math.PI, k: KILN_SCALE[1], look: 0 }); dragonClip('idle', false, 0); } },
      tick: t => { const s = t * 7.4; nightfall(s < 1.5 ? 1 : s < 2.0 ? 1 - (s - 1.5) * 1.5 : s < 2.35 ? 0.25 + (s - 2.0) * 2.0 : clamp(1 - (s - 2.35) * 1.6, 0, 1)); DG.a = Math.PI + Math.sin(s * 1.3) * 0.12; flashLight((WAKE.x - 0.5) * PX, (WAKE.z - 0.7) * PX, '#ffc08a', 11); if (s > 3.9) at('sneeze', () => dragonClip('sneeze', true, 0.15)); if (s > 5.7) at('after', () => { dragonClip('idle', false, 0.3); mrrpKiln(0.9); }); if (s > 4.6) at('card', () => { const c = $('cine-cap'); c.classList.remove('show'); void c.offsetWidth; c.innerHTML = ''; const b = document.createElement('b'), e = document.createElement('span'); b.textContent = G.planet.name; e.textContent = 'The Kiln'; c.append(b, e); c.classList.add('show', 'big'); scoreCue('victory', { soft: true }); }); if (s > 6.9) nightfall((s - 6.9) * 2); },
      end: () => { R.camera.up.set(0, 1, 0); },
      at: (t, pos, look) => { const k = easeIO(clamp((t - 0.3) / 0.7, 0, 1)), y = terrainY(WAKE.x, WAKE.z); pos.set(WAKE.x, y + 0.2, WAKE.z - 0.12); look.set(WAKE.x + Math.sin(t * 5) * 0.01, y + 0.44 + k * 0.02, WAKE.z + 0.34); } },
  ], end, { rare: true });
}
