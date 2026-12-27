// The Harrow: a Syndicate walker as tall as a cathedral. It walks from world to world and digs for the stars of the Ancients.
// You see it on the first morning, when it steps over your home without noticing you. It crosses Haven's horizon after that.
// It carries the Scrap Titan in its belly, so you meet it again; and when the Titan dies, the Harrow falls, and its wreck stays
// on Haven for the rest of the game. The legs find their own footing: every foot is planted, and the body is carried by them.

const HARROW = { size: 18, hull: 58, speed: 7.5, swing: 1.7, thigh: 1.55, shin: 3.95 };

SC_HIDES.giant = Object.assign({}, SC_HIDES.plate, { bump: 0.05, far: 420, scan: { use: ['paint', 3.2, 18, 1.3, 1.25], metal: ['paint', 3.2, 18, 1.3, 1.25] },
  paint: SC_HIDES.plate.paint + ' diffuseColor.rgb *= 0.62 + 0.38 * smoothstep(-0.45, 0.2, q.y + 0.25 * scN(q * 5.0)); float run = smoothstep(0.62, 0.9, scN(q * vec3(26.0, 1.6, 26.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.07, 0.03), run * 0.6);' });
BODIES.harrow_hull = { cell: 0.03, hide: 'giant', sculpt(S) {
  S.bone('b', 0, 0, 0); const P = (c, r = 0.6, m = 0.35) => S.paint(c, { rough: r, metal: m }), K = '#4a4540', D = '#25252a', O = '#8a4a26', L = () => S.paint('#ffb45a', { glow: 2.4 });
  // Keel, shoulders, the long back with its spine of plates.
  P(K); S.block('b', [0, 0, -0.1], [0.46, 0.24, 0.92], 0.08, 0.05); S.block('b', [0, 0.2, -0.35], [0.36, 0.14, 0.62], 0.06, 0.04); P(O); for (let i = 0; i < 6; i++) S.block('b', [0, 0.36 - Math.abs(i - 2) * 0.012, -0.86 + i * 0.22], [0.3 - i * 0.012, 0.035, 0.095], 0.02, 0.01, [-0.16, 0, 0]);
  // The head: a heavy brow over two rows of eyes.
  P(K); S.limb('b', [0, 0.02, 0.7], [0, -0.08, 1.12], 0.3, 0.2, 0.08); S.block('b', [0, 0.1, 1.12], [0.3, 0.07, 0.26], 0.04, 0.05, [0.24, 0, 0]); P(D); S.block('b', [0, -0.08, 1.2], [0.22, 0.09, 0.14], 0.03, 0.03); L(); sides((i, g) => { S.block('b', [g * 0.1, -0.03, 1.345], [0.06, 0.02, 0.012], 0.006, 0.002); S.ball('b', [g * 0.17, -0.11, 1.31], 0.018, 0.002); S.ball('b', [g * 0.06, -0.12, 1.345], 0.016, 0.002); });
  // The belly: the furnace mouth that swallows whole hills, and the doors in front of it.
  P(D); S.drum('b', [0, -0.3, -0.1], 0.36, 0.16, 0.03, 0.04); S.hoop('b', [0, -0.46, -0.1], 0.33, 0.045, 0.02); S.paint('#ff7a22', { glow: 1.5 }); S.drum('b', [0, -0.45, -0.1], 0.25, 0.012, 0.004, 0.002); P(D); for (const a of [-0.16, 0, 0.16]) S.limb('b', [a, -0.475, -0.42], [a, -0.475, 0.22], 0.016, 0.016, 0.004);
  // Hips, chimneys, cranes and pods.
  P(D); sides((i, g) => { for (const z of [-0.72, 0.52]) { S.ball('b', [g * 0.58, 0.02, z], [0.17, 0.2, 0.2], 0.04); S.drum('b', [g * 0.7, 0.02, z], 0.17, 0.05, 0.02, 0.02, [0, 0, Math.PI / 2]); } });
  P(O); sides((i, g) => S.block('b', [g * 0.5, 0.06, -0.1], [0.07, 0.13, 0.36], 0.04, 0.03)); P(D); for (const [x, z, h] of [[-0.16, -0.78, 0.62], [0.05, -0.86, 0.78], [0.22, -0.74, 0.5]]) { S.limb('b', [x, 0.25, z], [x, 0.3 + h, z - 0.05], 0.06, 0.05, 0.02); S.hoop('b', [x, 0.3 + h, z - 0.05], 0.055, 0.014, 0.004); }
  P(K); S.block('b', [-0.2, 0.42, 0.42], [0.1, 0.12, 0.12], 0.02, 0.02); S.limb('b', [0.24, 0.3, 0.3], [0.34, 0.62, 0.72], 0.028, 0.018, 0.02); S.limb('b', [0.34, 0.62, 0.72], [0.36, 0.44, 1.0], 0.018, 0.012, 0.01); return {};
} };
BODIES.harrow_thigh = { cell: 0.028, hide: 'giant', sculpt(S) {
  S.bone('b', 0, 0, 0); const P = (c, r = 0.6, m = 0.35) => S.paint(c, { rough: r, metal: m }), l = HARROW.thigh;
  P('#4a4540'); S.limb('b', [0, 0, 0.05], [0, 0, l], 0.15, 0.105, 0.03); P('#8a4a26'); S.block('b', [0, 0.1, l * 0.45], [0.09, 0.06, l * 0.34], 0.03, 0.03); P('#25252a'); S.ball('b', [0, 0, l], 0.17, 0.03); S.drum('b', [0, 0, l], 0.14, 0.19, 0.02, 0.01, [0, 0, Math.PI / 2]); P('#8d9096', 0.3, 0.9); for (const x of [-0.09, 0.09]) S.limb('b', [x, -0.11, 0.2], [x, -0.1, l - 0.16], 0.026, 0.026, 0.01); return {};
} };
BODIES.harrow_shin = { cell: 0.03, hide: 'giant', sculpt(S) {
  S.bone('b', 0, 0, 0); const P = (c, r = 0.6, m = 0.35) => S.paint(c, { rough: r, metal: m }), l = HARROW.shin;
  P('#4a4540'); S.limb('b', [0, 0, 0], [0, 0, l * 0.55], 0.12, 0.13, 0.05); S.limb('b', [0, 0, l * 0.55], [0, 0, l - 0.2], 0.13, 0.075, 0.05); P('#8a4a26'); S.block('b', [0, 0.1, l * 0.3], [0.085, 0.05, l * 0.2], 0.03, 0.03); P('#25252a'); for (const k of [0.2, 0.55, 0.78]) S.hoop('b', [0, 0, l * k], 0.125, 0.026, 0.01, [Math.PI / 2, 0, 0]); P('#8d9096', 0.3, 0.9); S.limb('b', [0, -0.15, l * 0.1], [0, -0.13, l * 0.52], 0.028, 0.028, 0.01);
  // Four toes and a spike that bites into the ground.
  P('#25252a'); S.ball('b', [0, 0, l - 0.2], 0.13, 0.03); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.785, x = Math.cos(a), y = Math.sin(a); S.limb('b', [x * 0.05, y * 0.05, l - 0.2], [x * 0.3, y * 0.3, l - 0.09], 0.085, 0.07, 0.03); S.limb('b', [x * 0.3, y * 0.3, l - 0.09], [x * 0.4, y * 0.4, l + 0.01], 0.07, 0.02, 0.02); } S.limb('b', [0, 0, l - 0.2], [0, 0, l + 0.03], 0.08, 0.02, 0.02); return {};
} };

Object.assign(SFX, {
  // A foot the weight of a town, heard through the ground. vol is loudness by distance.
  colossus: v => { tone('sine', 44, 19, 2.2, 1.5 * v); tone('sine', 66, 26, 0.9, 0.8 * v); noise(1.6, 0.8 * v, 'lowpass', 240, 40); sample('deep', 1.0 * v, 0.42); noise(0.8, 0.22 * v, 'bandpass', 900, 200, 0.12); },
  hydraulics: v => { noise(1.4, 0.3 * v, 'bandpass', 260, 900); tone('sawtooth', 48, 74, 1.3, 0.12 * v); sample('metal2', 0.4 * v, 0.35, 0.3); },
  groan: v => { tone('sawtooth', 74, 31, 3.4, 0.28 * v); tone('sawtooth', 111, 44, 3.0, 0.16 * v); sample('metal1', 0.8 * v, 0.28); sample('clang', 0.5 * v, 0.3, 1.1); noise(3, 0.25 * v, 'bandpass', 420, 90); },
  horn: v => { if (AUDIO.ctx) hornCall(v); },
});
// Its voice: three low horns that swell, lean on each other and die away over the hills.
function hornCall(v) {
  const ctx = AUDIO.ctx, t = ctx.currentTime, f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(120, t); f.frequency.linearRampToValueAtTime(620, t + 1.3); f.frequency.linearRampToValueAtTime(160, t + 4.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55 * v, t + 0.9); g.gain.setValueAtTime(0.55 * v, t + 2.6); g.gain.exponentialRampToValueAtTime(0.001, t + 5);
  for (const [hz, d] of [[43.6, 0], [58.2, 3], [65.6, -4], [87.5, 5]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * 0.94, t); o.frequency.linearRampToValueAtTime(hz, t + 1.1); o.frequency.linearRampToValueAtTime(hz * 0.9, t + 5); o.detune.value = d * 3; const a = ctx.createGain(); a.gain.value = 0.3; o.connect(a).connect(f); o.start(t); o.stop(t + 5.1); }
  f.connect(g).connect(AUDIO.sfxGain);
}

const hv = Array.from({ length: 8 }, () => new THREE.Vector3()), HZ = new THREE.Vector3(0, 0, 1), HQ = new THREE.Quaternion(), HM = new THREE.Matrix4();
const HARROW_LEGS = [[1, 0.52], [-1, -0.72], [-1, 0.52], [1, -0.72]]; // side, place along the hull; also the order of the steps

function buildHarrow() {
  const s = HARROW.size, m = sculptMaterial('giant'), g = new THREE.Group(), body = new THREE.Group(), part = n => { const o = new THREE.Mesh(buildSculpt(n).geometry, m); o.scale.setScalar(s); o.receiveShadow = true; o.frustumCulled = false; return o; };
  g.add(body); body.add(part('harrow_hull'));
  // Small things of human size, so that you can tell how big it is: railings, ladders, rows of windows.
  const steel = scanMaterial('#3a3a3e', 'paint', 3, { metalness: 0.5, roughness: 0.6 }), lit = new THREE.MeshBasicMaterial({ color: '#ffc070' }), d = new THREE.Group(), add = (geo, mt, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); d.add(o); };
  lit.color.multiplyScalar(EMISSIVE_BOOST);
  for (const x of [-1, 1]) { for (let i = 0; i < 17; i++) add(new THREE.BoxGeometry(0.08, 1.2, 0.08), steel, x * 7.9, 4.9, -16 + i * 1.6); for (const y of [4.95, 5.45]) add(new THREE.BoxGeometry(0.07, 0.07, 26), steel, x * 7.9, y, -3.2); add(new THREE.BoxGeometry(1.6, 0.16, 26), steel, x * 7.4, 4.3, -3.2);
    for (let i = 0; i < 13; i++) for (const y of [-0.6, 1.2]) if ((i * 7 + (y > 0 ? 3 : 0) + (x > 0 ? 1 : 0)) % 5) add(new THREE.BoxGeometry(0.14, 0.7, 0.45), lit, x * (y > 0 ? 8.35 : 8.36), y, -14 + i * 1.9); for (let i = 0; i < 12; i++) add(new THREE.BoxGeometry(0.1, 0.06, 0.7), steel, x * 8.45, -3.4 + i * 0.62, 7.6); }
  add(new THREE.CylinderGeometry(0.06, 0.16, 11, 6), steel, -3.6, 14.6, 7.6); add(new THREE.CylinderGeometry(0.05, 0.1, 7, 6), steel, -2.4, 12.4, 8.2); for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(3 - i * 0.4, 0.08, 0.08), steel, -3.6, 13 + i * 1.5, 7.6);
  packParts(d); for (const o of d.children) { o.castShadow = false; o.frustumCulled = false; } body.add(d);
  const H = { g, body, lit, legs: [], pos: new THREE.Vector3(), yaw: 0, tilt: [0, 0], turn: 0, t: 0, next: 0, wait: 0, speed: HARROW.speed, y: HARROW.hull, power: 1, mode: 'walk', path: null, puffs: [], lampAt: new THREE.Vector3(), lampOn: 1 };
  for (const [side, z] of HARROW_LEGS) { const thigh = part('harrow_thigh'), shin = part('harrow_shin'); g.add(thigh, shin); H.legs.push({ side, z, thigh, shin, foot: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), k: 1 }); }
  // Red lights at its corners and the great lamp under its chin.
  H.red = [[-3.6, 20.2, 7.6], [8.6, 4.5, -16], [-8.6, 4.5, -16], [0.9, 20, -16.4]].map(p => glow('#ff3a2a', 3.4, ...p, body, 0.9));
  H.eyes = glow('#ffb45a', 13, 0, -1.2, 25, body, 0.75); H.fire = glow('#ff6a1a', 26, 0, -8.8, -1.8, body, 0.6);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1, 1, 28, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, T: SC_TIME },
    vertexShader: 'varying float vY; varying vec3 vN, vV; void main() { vY = -position.y; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * vec3(position.x, 0.0, position.z)); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float k; varying float vY; varying vec3 vN, vV; void main() { float e = pow(abs(dot(vN, vV)), 1.4); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * e * k * mix(0.2, 0.035, vY), 1.0); }' }));
  cone.frustumCulled = false; g.add(cone); H.cone = cone;
  H.pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ffdca0', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(H.pool);
  return H;
}
const floorAt = (x, z) => { const W = WORLD.width / PX; return x > LAND.lo && z > LAND.lo && x < W - LAND.lo && z < W - LAND.lo ? terrainY(x, z) : 0; };
function legHome(H, L, out, ahead = 0) { const c = Math.sin(H.yaw), s = Math.cos(H.yaw), side = L.side * 30, along = L.z * HARROW.size * 1.75 + ahead; return out.set(H.pos.x + c * along + s * side, 0, H.pos.z + s * along - c * side); }
function standHarrow(H, x, z, yaw) {
  H.pos.set(x, 0, z); H.yaw = yaw;
  H.legs.forEach((L, i) => { legHome(H, L, L.foot, (i - 1.5) * 9); L.foot.y = floorAt(L.foot.x, L.foot.z); L.k = 1; });
}

// The Harrow of this world, if there is one. mode: walk (along path), stand, fall, wreck.
function wantHarrow() { return G.planet && G.planet.id === 'haven' && !G.title && G.running && !G.prologue && G.prog.story.step <= STEP_AT.h_titan; }
const harrowWreck = () => G.planet && G.planet.id === 'haven' && !G.title && G.prog.story.step > STEP_AT.h_titan;
const HARROW_READY = () => ['harrow_hull', 'harrow_thigh', 'harrow_shin'].every(n => SCULPTS[n]);
const HARROW_GRAVE = { x: 196, z: 96, y: 7, yaw: 2.5, tilt: [0.12, 0.5] };

function summonHarrow() { if (!R.harrow || R.harrow.world !== R.world) { R.harrow = OPENER.harrow && OPENER.world === R.world ? OPENER.harrow : buildHarrow(); OPENER.harrow = null; /* the first time of all it was built ahead (js/ahead.js) */ R.harrow.world = R.world; R.world.add(R.harrow.g); } return R.harrow; }
function patrolHarrow(H, at = 0, r = 205) { // round the edge of the land, at the pace of weather
  const W = WORLD.width / PX / 2; H.mode = 'walk'; H.speed = 5.2; H.R = r; if (at === null) { H.ring = Math.atan2(H.pos.z - W, H.pos.x - W); H.R = Math.max(190, Math.hypot(H.pos.x - W, H.pos.z - W)); return; }
  H.ring = at; standHarrow(H, W + Math.cos(at) * r, W + Math.sin(at) * r, 0); H.yaw = Math.atan2(-Math.sin(at), Math.cos(at));
}

function footfall(H, L) {
  const c = R.camera.position, d = Math.hypot(L.foot.x - c.x, L.foot.z - c.z), v = clamp(34 / (d + 14), 0.05, 1);
  setTimeout(() => { if (R.harrow !== H) return; sfx('colossus', v); if (d < 260 && G.running && !G.dialogue) { const k = clamp(1 - d / 150, 0, 1); R.shake = Math.max(R.shake || 0, 1.5 + 19 * k * k); } }, Math.min(900, d * 2.6)); // sound is slow
  for (let i = 0; i < 9; i++) dustPuff(H, L.foot.x + rand(-7, 7), L.foot.y + rand(0, 2), L.foot.z + rand(-7, 7), rand(7, 13), rand(3, 6.5), i / 9 * TAU);
  if (G.running) R.rings.push({ x: L.foot.x * PX, y: L.foot.z * PX, r: 0, max: 620, life: 0.9, color: '#d8c0a0' });
}
function dustPuff(H, x, y, z, size, life, a, up = 1.6, dark = false) {
  if (H.puffs.length > 90) return;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexture(), color: dark ? '#2a2624' : LOOKS[G.planet.id].dusk, fog: dark, transparent: true, opacity: 0, depthWrite: false, rotation: Math.random() * TAU }));
  s.material.color.lerp(new THREE.Color(dark ? '#1c1a1a' : '#a48c70'), 0.8).multiplyScalar(dark ? 1 : 1.15 - 0.6 * nightAmount()); s.position.set(x, y, z); s.scale.setScalar(size); g_add(H, s);
  H.puffs.push({ s, life, t: 0, size, v: [Math.cos(a) * rand(3, 8), up * rand(0.5, 1.4), Math.sin(a) * rand(3, 8)], spin: rand(-0.3, 0.3), k: dark ? 0.55 : 0.5 });
}
const g_add = (H, s) => H.g.add(s);
let SMOKE_TEX = null;
function smokeTexture() { // a torn puff instead of a round blob
  if (SMOKE_TEX) return SMOKE_TEX;
  const S = 128, cv = document.createElement('canvas'), c = cv.getContext('2d'), rnd = seededRandom(99); cv.width = cv.height = S;
  for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 36, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = 8 + rnd() * 18 * (1 - r / 60), l = 150 + rnd() * 105 | 0, gr = c.createRadialGradient(x, y - q * 0.2, 0, x, y, q); gr.addColorStop(0, `rgba(${l},${l},${l},0.34)`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`); c.fillStyle = gr; c.fillRect(0, 0, S, S); }
  return (SMOKE_TEX = new THREE.CanvasTexture(cv));
}

const bez = t => t * t * (3 - 2 * t);
function updateHarrow(dt) {
  if (!G.planet || G.flight) return;
  if (R.harrow && R.harrow.world !== R.world) R.harrow = null;
  let H = R.harrow;
  if (!H) {
    if (!HARROW_READY()) return;
    if (harrowWreck()) { H = summonHarrow(); wreckHarrow(H); }
    else if (wantHarrow()) { H = summonHarrow(); patrolHarrow(H, 5.2); }
    else return;
  }
  if (H.mode === 'wreck') { if (H.fresh) smoulder(H, dt); return; }
  if (!dt) return;
  H.t += dt;
  if (H.mode === 'walk') {
    if (H.ring !== undefined) { const W = WORLD.width / PX / 2, r = H.R; H.ring += H.speed * dt / r; const tx = W + Math.cos(H.ring + 0.08) * r, tz = W + Math.sin(H.ring + 0.08) * r; H.yaw = Math.atan2(tx - H.pos.x, tz - H.pos.z); }
    else if (H.goal) { const dx = H.goal.x - H.pos.x, dz = H.goal.z - H.pos.z; if (Math.hypot(dx, dz) < H.speed * dt * 2) { H.goal = null; if (H.then) H.then(H); else H.mode = 'stand'; } else { const w = Math.atan2(dx, dz), dw = Math.atan2(Math.sin(w - H.yaw), Math.cos(w - H.yaw)); H.yaw += clamp(dw, -0.12 * dt, 0.12 * dt) * (H.snap ? 99 : 1); } }
    H.pos.x += Math.sin(H.yaw) * H.speed * dt; H.pos.z += Math.cos(H.yaw) * H.speed * dt;
    // One foot at a time: the one whose turn it is swings forward and comes down hard.
    H.wait -= dt;
    if (H.wait <= 0) { const L = H.legs[H.next]; H.next = (H.next + 1) % 4; if (L.k >= 1) { L.from.copy(L.foot); if (H.aim) { L.to.copy(H.aim); H.aim = null; } else legHome(H, L, L.to, H.speed * HARROW.swing * 2.2); L.to.y = floorAt(L.to.x, L.to.z); L.k = 0; const d = R.camera.position.distanceTo(L.foot); sfx('hydraulics', clamp(22 / (d + 12), 0, 0.8)); } H.wait = HARROW.swing * 1.02 * (7.5 / Math.max(4, H.speed)) ** 0.5; }
  }
  if (H.mode === 'stand' && G.player) {
    (H.eye = H.eye || new THREE.Vector3()).set(G.player.x / PX, 0, G.player.y / PX);
    if ((H.stamp = (H.stamp || 9) - dt) < 0 && !G.cine) { H.stamp = rand(11, 17); const L = H.legs[H.next]; H.next = (H.next + 1) % 4; L.from.copy(L.foot); L.to.copy(L.foot); L.k = 0; }
  }
  if (G.player && !G.cine && !G.dialogue) for (const L of H.legs) { const p = G.player, ax = p.x / PX - L.foot.x, az = p.y / PX - L.foot.z, d = Math.hypot(ax, az); if (d < 5 && L.foot.y < 6 && d > 0.01) { p.x += ax / d * (5 - d) * PX; p.y += az / d * (5 - d) * PX; } } // nobody stands inside a foot
  let mean = 0;
  for (const L of H.legs) {
    if (L.k < 1) {
      L.k = Math.min(1, L.k + dt / HARROW.swing);
      const t = L.k, h = t < 0.62 ? bez(t / 0.62) : t; L.foot.lerpVectors(L.from, L.to, bez(Math.min(1, t * 1.12)));
      L.foot.y += 17 * (t < 0.7 ? Math.sin(t / 0.7 * Math.PI / 2) : Math.cos((t - 0.7) / 0.3 * Math.PI / 2));
      if (L.k >= 1) { L.foot.copy(L.to); footfall(H, L); H.dip = 1; }
    }
    mean += Math.min(L.foot.y, 14) / 4;
  }
  H.dip = Math.max(0, (H.dip || 0) - dt * 1.3);
  if (H.mode === 'fall') { fallStep(H, dt); return; }
  // The body rides on its legs: it leans away from the lifted one and sinks a little when a foot lands.
  const up = H.legs.find(L => L.k < 1), lean = up ? Math.sin(up.k * Math.PI) * 0.035 : 0;
  H.tilt[0] += ((up ? -Math.sign(up.z) * lean * 0.7 : 0) - H.tilt[0]) * Math.min(1, dt * 1.6); H.tilt[1] += ((up ? up.side * lean : 0) - H.tilt[1]) * Math.min(1, dt * 1.6);
  poseHarrow(H, HARROW.hull + mean * 0.4 + Math.sin(H.t * 0.9) * 0.5 - Math.sin(H.dip * Math.PI) * 0.9);
  // Smoke from its chimneys, and the lamp: it searches the ground, or holds on something that moves.
  H.smoke = (H.smoke || 0) - dt; if (H.smoke < 0) { H.smoke = 0.42; hv[0].set([-2.9, 0.9, 4][H.next % 3], 19, -15).applyMatrix4(H.body.matrixWorld); dustPuff(H, hv[0].x, hv[0].y, hv[0].z, 5, 7, rand(0, TAU), 3.4, true); }
  puffs(H, dt);
  const T = hv[1]; if (H.eye) T.copy(H.eye); else { const a = H.t * 0.33; T.set(H.pos.x + Math.sin(H.yaw + Math.sin(a) * 0.7) * (52 + Math.sin(a * 1.7) * 16), 0, H.pos.z + Math.cos(H.yaw + Math.sin(a) * 0.7) * (52 + Math.sin(a * 1.7) * 16)); }
  if (!H.lampSet) { H.lampAt.copy(T); H.lampSet = true; } H.lampAt.lerp(T, Math.min(1, dt * (H.eye ? 1.4 : 1))); H.lampAt.y = floorAt(H.lampAt.x, H.lampAt.z) + 0.3;
  lampHarrow(H);
}
function puffs(H, dt) { H.puffs = H.puffs.filter(p => { p.t += dt; const k = p.t / p.life; if (k >= 1) { H.g.remove(p.s); p.s.material.dispose(); return false; } p.s.position.x += p.v[0] * dt * (1 - k); p.s.position.y += p.v[1] * dt; p.s.position.z += p.v[2] * dt * (1 - k); p.s.scale.setScalar(p.size * (1 + k * 2.4)); p.s.material.rotation += p.spin * dt; p.s.material.opacity = p.k * Math.min(1, k * 9) * (1 - k) * clamp((R.camera.position.distanceTo(p.s.position) - p.size * 0.45) / 16, 0, 1); return true; }); }
function lampHarrow(H) {
  const on = H.power * H.lampOn, a = hv[2].set(0, -3.4, 23).applyMatrix4(H.body.matrixWorld), to = H.lampAt, len = a.distanceTo(to), c = H.cone;
  c.visible = H.pool.visible = on > 0.01; c.position.copy(a); hv[3].copy(a).sub(to).normalize(); HQ.setFromUnitVectors(hv[4].set(0, 1, 0), hv[3]); c.quaternion.copy(HQ); c.scale.set(8.5, len, 8.5); c.material.uniforms.k.value = on * (0.35 + 0.65 * nightAmount() + 0.35);
  H.pool.position.copy(to); H.pool.scale.setScalar(12); H.pool.material.opacity = 0.55 * on;
  const blink = Math.sin(H.t * 2.6) > 0.2 ? 1 : 0.08; for (const r of H.red) r.material.opacity = 0.9 * blink * H.power; H.eyes.material.opacity = 0.75 * H.power; H.fire.material.opacity = (0.5 + 0.14 * Math.sin(H.t * 7)) * H.power; H.lit.color.set('#ffc070').multiplyScalar(EMISSIVE_BOOST * Math.max(0.02, H.power));
}
// Body first, then every leg from its hip to its foot: two bones and a knee that bends outwards and up.
function poseHarrow(H, y) {
  const s = HARROW.size; H.y = y;
  H.body.position.set(H.pos.x, y, H.pos.z); H.body.rotation.set(H.tilt[0], H.yaw, H.tilt[1], 'YXZ'); H.body.updateMatrixWorld(true);
  for (const L of H.legs) {
    const hip = hv[5].set(L.side * 0.7 * s, 0.02 * s, L.z * s).applyMatrix4(H.body.matrixWorld), a = HARROW.thigh * s, b = HARROW.shin * s, D = hv[6].copy(L.foot).sub(hip), d = clamp(D.length(), Math.abs(a - b) + 0.5, a + b - 0.5);
    D.normalize(); const out = hv[7].set(L.side * Math.cos(H.yaw), 0.9, -L.side * Math.sin(H.yaw)); out.addScaledVector(D, -out.dot(D)).normalize();
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), knee = hv[4].copy(hip).addScaledVector(D, a * ca).addScaledVector(out, a * sa);
    aimBone(L.thigh, hip, knee, out); aimBone(L.shin, knee, hv[3].copy(hip).addScaledVector(D, d), out);
  }
}
function aimBone(o, from, to, up) { o.position.copy(from); const z = hv[0].copy(to).sub(from).normalize(), x = hv[1].crossVectors(up, z).normalize(), y = hv[2].crossVectors(z, x); HM.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(HM); }

// ---------- The fall ----------
function fallStep(H, dt) {
  H.ft += dt; const T = H.ft, W = HARROW_GRAVE;
  // The lights go out in bursts; one knee gives; then the whole thing tips over and nothing can stop it.
  H.power = T < 2.2 ? (Math.sin(T * 31) + Math.sin(T * 13.7) > T - 0.9 ? 1 - T * 0.3 : 0.05) : 0;
  const k = clamp((T - 2.6) / 5.2, 0, 1), f = k * k * (0.45 + 0.55 * k), sag = clamp((T - 0.6) / 2, 0, 1);
  H.pos.x = mix(H.f0.x, W.x, f); H.pos.z = mix(H.f0.z, W.z, f); const y = mix(H.y0 - 5 * bez(sag), W.y, Math.pow(k, 2.6));
  H.yaw = H.yaw0 + (W.yaw - H.yaw0) * f; H.tilt[0] = mix(-0.1 * bez(sag), W.tilt[0], f); H.tilt[1] = mix(0.05 * bez(sag), W.tilt[1], f);
  H.legs.forEach((L, i) => { const kk = clamp((T - 3.0 - i * 0.45) / 3.6, 0, 1); hv[0].copy(L.f1); L.foot.lerpVectors(L.f0, hv[0], bez(kk)); L.foot.y += Math.sin(kk * Math.PI) * 16; });
  poseHarrow(H, y); puffs(H, dt); lampHarrow(H);
  if (!H.creak && T > 0.7) { H.creak = 1; sfx('groan', 0.8); } if (H.creak === 1 && T > 3) { H.creak = 2; sfx('groan', 1); }
  if (k >= 1 && !H.down) {
    H.down = true; impactFlash(0.25); shakeCamera(26); sfx('colossus', 1); sfx('impact', 1); setTimeout(() => sfx('colossus', 0.6), 700);
    for (let i = 0; i < 84; i++) { const a = i / 84 * TAU * 3, r = rand(6, 44); dustPuff(H, W.x + Math.cos(a) * r, rand(2, 16), W.z + Math.sin(a) * r, rand(20, 40), rand(8, 15), a, rand(1.5, 6)); }
    for (const p of H.puffs) { p.v[0] *= 3.6; p.v[2] *= 3.6; p.k = 0.8; }
  }
  if (T > 24) { wreckHarrow(H); H.fresh = 60; }
}
function graveFeet(H) { H.pos.set(HARROW_GRAVE.x, 0, HARROW_GRAVE.z); const y = H.yaw; H.yaw = HARROW_GRAVE.yaw; const r = H.legs.map((L, i) => { const v = legHome(H, L, new THREE.Vector3(), [16, -22, -30, 12][i]); v.y = [2, 0, 14, 1][i]; return v; }); H.yaw = y; return r; }
function fellHarrow() {
  const H = R.harrow; if (!H || H.mode === 'fall' || H.mode === 'wreck') return false;
  H.mode = 'fall'; H.ft = 0; H.f0 = H.pos.clone(); H.y0 = H.y; H.yaw0 = H.yaw; const dw = HARROW_GRAVE.yaw - H.yaw; H.yaw0 += Math.round(dw / TAU) * TAU;
  const keep = H.pos.clone(), to = graveFeet(H); H.pos.copy(keep); H.legs.forEach((L, i) => { L.f0 = L.foot.clone(); L.f1 = to[i]; L.k = 1; });
  return true;
}
function wreckHarrow(H) {
  const W = HARROW_GRAVE, feet = graveFeet(H); H.mode = 'wreck'; H.power = 0; H.pos.set(W.x, 0, W.z); H.yaw = W.yaw; H.tilt = [...W.tilt]; H.legs.forEach((L, i) => L.foot.copy(feet[i])); poseHarrow(H, W.y); H.t = 0; lampHarrow(H);
  for (const p of H.puffs) { H.g.remove(p.s); p.s.material.dispose(); } H.puffs = [];
}
function smoulder(H, dt) { if (!dt) return; H.fresh -= dt; H.smoke = (H.smoke || 0) - dt; if (H.smoke < 0 && H.fresh > 8) { H.smoke = 0.5; dustPuff(H, HARROW_GRAVE.x + rand(-9, 9), 12, HARROW_GRAVE.z + rand(-9, 9), 7, 7, rand(0, TAU), 3.4, true); } puffs(H, dt); if (H.fresh <= 0) H.fresh = 0; }

// ---------- The three times you meet it ----------

// 1. The first morning. The fight is over, the music stops. Something is coming, and it is not coming for you.
function harrowMorning(done) {
  for (const n of ['harrow_hull', 'harrow_thigh', 'harrow_shin']) buildSculpt(n);
  const p = G.player, hx = p.x / PX, hz = p.y / PX, H = summonHarrow(), way = Math.atan2(-0.62, 0.78), dx = Math.sin(way), dz = Math.cos(way), y0 = floorAt(hx, hz);
  H.ring = undefined; H.eye = null; H.lampSet = false; H.lampOn = 1; H.mode = 'walk'; H.speed = HARROW.speed; standHarrow(H, hx - dx * 134, hz - dz * 134, way); H.goal = { x: hx + dx * 260, z: hz + dz * 260 }; H.wait = 0.4; H.then = h => patrolHarrow(h, null);
  const face = Math.atan2(-dz, -dx); p.angle = face; p.aimT = 0;
  const ahead = (d, s = 0) => [hx + dx * d - dz * s, hz + dz * d + dx * s];
  // Where the camera kneels while the foot comes down: the first place that has no house or tree in front of it.
  const clear = ([d, s, k]) => { const [x, z] = ahead(d, s), [a, b] = ahead(-6, 9 * k); for (let i = 0; i < 15; i++) if (blockedAt((x + (a - x) * i / 18) * PX, (z + (b - z) * i / 18) * PX, i < 5 ? 60 : 24)) return false; return true; };
  const kneel = [[9, -4.5, 1], [9, 4.5, -1], [7, -2.5, 1], [7, 2.5, -1], [11, -2, 1], [11, 2, -1], [5, -6, 1], [5, 6, -1], [4, 0.5, 1], [4, -0.5, -1], [2.6, 1.4, 1], [2.6, -1.4, -1]], spot = kneel.find(clear) || kneel[8];
  const dawn = (t, dt) => { G.clock = Math.min(G.clock + dt * 0.62, 239.5); };
  playCine([
    // Behind the hero, close to the grass. Nothing but wind, and a shape that is too big to be a shape.
    { dur: 6.2, fov: 52, at: (t, pos, look) => { const [x, z] = ahead(4.4 + t * 0.5, 1.25); pos.set(x, y0 + 0.75, z); look.set(hx - dx * 40, y0 + 9 + bez(t) * 15, hz - dz * 40); } },
    // A foot. The ground jumps.
    { dur: 4.4, fov: 58, start: () => { const [x, z] = ahead(-9, 15 * spot[2]); H.aim = new THREE.Vector3(x, 0, z); H.wait = 0; for (const L of H.legs) if (L.k < 1) { L.k = 1; L.foot.copy(L.to); } H.next = 0; },
      at: (t, pos, look) => { const [x, z] = ahead(spot[0], spot[1]), [a, b] = ahead(-6, 9 * spot[2]), k = bez(clamp((t - 0.3) * 1.6, 0, 1)); pos.set(x, y0 + 1.5, z); look.set(a, y0 + 13 - k * 7.5, b); } },
    // From its own back: railings a person could lean on, and a whole colony between its legs.
    { dur: 5.2, fov: 52, cap: 'The Harrow. It walks from world to world, and it digs.', start: () => { H.eye = new THREE.Vector3(hx, 0, hz); },
      at: (t, pos, look) => { const m = hv[2].set(25 - t * 5, 25 - t * 3, -44 + t * 9).applyMatrix4(H.body.matrixWorld); pos.copy(m); hv[3].set(-3, -4, 12).applyMatrix4(H.body.matrixWorld); look.copy(hv[3]).lerp(hv[2].set(hx, 0, hz), 0.35 + 0.15 * t); } },
    // The lamp finds the hero. It looks. It decides.
    { dur: 5.0, fov: 40, start: () => { H.lampAt.set(hx + dz * 26, 0, hz - dx * 26); setTimeout(() => R.harrow === H && sfx('horn', 1), 1500); },
      at: (t, pos, look) => { const [x, z] = ahead(-3.6 - t * 0.4, 1.7 - t * 0.6); pos.set(x, y0 + 1.15, z); look.set(hx + dx * 1.5, y0 + 1.75 + bez(t) * 0.35, hz + dz * 1.5); } },
    { dur: 5.6, fov: 46, cap: 'It was not looking for us. It was looking for the star.', start: () => { H.eye = null; H.lampSet = false; standHarrow(H, hx + dx * 74, hz + dz * 74, way); },
      at: (t, pos, look) => { const [x, z] = ahead(-5.2 - t * 0.8, -1.5); pos.set(x, y0 + 1.25 + t * 0.5, z); look.set(hx + dx * 30, y0 + 9.5 + bez(t) * 2, hz + dz * 30); } },
  ].map(s => Object.assign({ tick: dawn }, s)), done, { rare: true });
}

// Where to stand with the camera behind somebody at (px, pz) who faces (ux, uz): the first [metres back, metres to the side] of
// the list with no mast, crate or rock in the picture. The scene must not depend on where the last blow was struck.
const FLAT = new Set(['grass', 'flower', 'fern', 'lake', 'pond', 'lava', 'reeds', 'mushroom_small', 'puddle']);
function openSide(px, pz, ux, uz, list) {
  const things = G.zones.flatMap(z => z.decorItems).filter(d => !FLAT.has(d.kind) && Math.hypot(d.x / PX - px, d.y / PX - pz) < 22);
  const free = ([back, side]) => { const x = px - ux * back + uz * side, z = pz - uz * back - ux * side; return things.every(d => { const dx = d.x / PX - x, dz = d.y / PX - z, f = dx * ux + dz * uz, s = Math.abs(dx * uz - dz * ux); return f < -1.4 || f > 15 || s > 1.5 + Math.max(0, f) * 0.22; }); };
  return list.find(free) || list[0];
}

// 2. The Scrap Fields. It has come back, it stands over you, and it opens.
function harrowDrop(e, then) {
  for (const n of ['harrow_hull', 'harrow_thigh', 'harrow_shin']) buildSculpt(n);
  summonHarrow();
  const p = G.player, H = R.harrow, ex = e.x / PX, ez = e.y / PX, y0 = floorAt(ex, ez), a = Math.atan2(ez - p.y / PX, ex - p.x / PX), ux = Math.cos(a), uz = Math.sin(a), px = p.x / PX, pz = p.y / PX;
  H.ring = undefined; H.then = null; H.mode = 'walk'; H.speed = HARROW.speed; H.eye = new THREE.Vector3(px, 0, pz); H.lampOn = 1;
  const w = Math.atan2(-ux, -uz); standHarrow(H, ex + ux * 46, ez + uz * 46, w); H.goal = { x: ex + ux * 4, z: ez + uz * 4 }; H.wait = 0.2; e.spawnT = e.dropT = 99; e.landed = false; e.hidden = true; e.dropH = 46; e.dropS = 1.2;
  const [b0, s0] = openSide(px, pz, ux, uz, [[5, -1.4], [5, 1.4], [3.8, -1.6], [3.8, 1.6], [6.4, -2.6], [6.4, 2.6]]);
  playCine([
    { dur: 5.6, fov: 56, at: (t, pos, look) => { pos.set(px - ux * b0 + uz * s0, y0 + 1.1, pz - uz * b0 - ux * s0); look.set(ex + ux * 16, y0 + 12 + bez(t) * 20, ez + uz * 16); } },
    { dur: 3.6, fov: 60, start: () => { H.goal = null; H.mode = 'stand'; sfx('horn', 0.7); setTimeout(() => sfx('hydraulics', 1), 900); },
      tick: t => { H.fire.scale.setScalar(26 + 16 * bez(clamp(t * 2 - 0.6, 0, 1))); if (t > 0.62 && e.hidden) { e.hidden = false; e.spawnT = e.dropT = 1.25; } },
      at: (t, pos, look) => { const k = bez(clamp((t - 0.55) * 2.6, 0, 1)); pos.set(ex - ux * 11 + uz * 5, y0 + 1.3, ez - uz * 11 - ux * 5); look.set(ex, y0 + mix(46, 3, k), ez); } },
  ], () => { e.hidden = false; e.spawnT = Math.min(e.spawnT, 0.5); then(); }, { rare: true });
}

// 3. The Titan was its heart.
function harrowFalls(done) {
  const H = R.harrow; if (!H || !HARROW_READY()) return done();
  if (H.mode !== 'stand') { const q = G.player; standHarrow(H, q.x / PX + 40, q.y / PX - 20, -1); H.mode = 'stand'; poseHarrow(H, HARROW.hull); }
  if (!fellHarrow()) return done();
  const p = G.player, px = p.x / PX, pz = p.y / PX, y0 = floorAt(px, pz), W = HARROW_GRAVE, a = Math.atan2(W.z - pz, W.x - px), ux = Math.cos(a), uz = Math.sin(a); p.angle = a; R.cam.yaw = a;
  const [b1, s1] = openSide(px, pz, ux, uz, [[4.6, 1.5], [4.6, -1.5], [3.6, 1.6], [3.6, -1.6], [6, 2.6], [6, -2.6], [3, 1.2], [3, -1.2]]);
  playCine([
    { dur: 3.0, fov: 64, at: (t, pos, look) => { pos.set(px - ux * b1 * 0.75 + uz * s1 * 0.8, y0 + 0.9, pz - uz * b1 * 0.75 - ux * s1 * 0.8); look.set(mix(px, H.pos.x, 0.7), y0 + 24 + t * 8, mix(pz, H.pos.z, 0.7)); } },
    { dur: 6.4, fov: 50, at: (t, pos, look) => { pos.set(px - ux * 17 - uz * 6, y0 + 7.5, pz - uz * 17 + ux * 6); hv[2].set(mix(px, H.pos.x, 0.8), 0, mix(pz, H.pos.z, 0.8)); look.set(hv[2].x, y0 + mix(26, 11, bez(t)), hv[2].z); } },
    { dur: 5.0, fov: 46, title: 'The Harrow has fallen', cap: 'It emptied eleven worlds. Haven was to be the twelfth.', at: (t, pos, look) => { pos.set(px - ux * b1 + uz * s1, y0 + 1.3 + t * 0.7, pz - uz * b1 - ux * s1); look.set(px + ux * 30, y0 + 7, pz + uz * 30); } },
  ], done, { rare: true });
}
