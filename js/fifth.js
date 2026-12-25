// THE FIFTH KEY (R13). Three heroes can stand at the stones, and the ending tells them apart by nothing but these:
//   fifthKey()    'true' the child's key · 'false' the one an old save took from Voss, it never rang true · '' four keys (R12's ending)
//   trueFifth()   0 nobody gave it · 1 the child on Earth gave it to somebody who had seen the end before · 2 it was given inside the story: ARIA has never gone round again with this hero
//                 (prog.earth.trueFifth, set in the room of the child, js/earthtale.js)
//   fiveKeys()    js/page.js: fifthKey() === 'false'. The fifth stays dark, and R12's ending for it stands as it was, until its owner has been on Earth
//   keysToHome()  how many keys fly to the stones · keysLit() how many of them ring
// The ending with the true key (STORY-BIBLE.md, 5(c) and section 7). Everything of js/ending.js, js/page.js, js/walk.js and js/hill.js stays; for this hero
// these scenes stand in the place of four of theirs:
//   fifthStone(done)      your hand puts it on its stone: hold E for three seconds. She says nothing. Then the disc fills, and one bell strikes once
//   passingFilm(done)     the farm at night: the star crosses the whole sky and does not fall; an ordinary dawn; and then the day after
//   lineEnds(done)        the ship on that day, a voice on the radio, and the last picture: a window
//   toldAgain()           at the stones, later: she tells it. Nothing in the story moves
// Whoever lets go of the key has lost nothing, and nobody says a word about it.
const trueFifth = () => (G.prog && G.prog.earth && G.prog.earth.trueFifth) | 0;
const fifthKey = () => (trueFifth() ? 'true' : G.prog && G.prog.story.keys >= 5 ? 'false' : '');
const keysToHome = () => (fifthKey() ? 5 : 4), keysLit = () => (trueFifth() ? 5 : 4);
// The words at the stones; those of the farm, the morning and afterwards are LASTWORDS in js/lastwords.js (STORY-BIBLE.md, 5(c)).
const FIFTH_SAYS = {
  stones: () => [['aria', 'Five. I have never seen five. I made sure of that.'],
    ['aria', 'Put the fifth in, and the first clock is whole for one stroke. Then this door lets us out, and never in.'],
    ['aria', 'It is me. It was always me. I fell on your farm nine thousand years ago. And also on the morning we met.'], pageSays('stones'),
    ['tobi', 'I said that! Forever AND last night. Nobody listens to the mechanic.'],
    ['aria', 'No first morning after this one. Nobody on my roof. I cannot do it, {name}. You will have to.']],
  thanks: ['aria', 'Thank you. Come with me as far as the morning. There is a hill on the way that I have never shown you.'],
  pyra: ['aria', 'The fifth. Furthest of all, out of the circle. A child will catch it. We have already said thank you.'],
};

const FIFTH = { film: null, k: 0, put: 0, fill: 0, fade: 0, face: null, stay: false, world: null, air: null, sun: false, told: false };
// Where you stand to do it (in the metres of the stones, js/gate.js), and the way the key goes: out of the hand, over the stone, down.
const FIFTH_AT = [2.40, -1.72], fifthV = new THREE.Vector3(), fifthW = new THREE.Vector3(), fifthC = new THREE.Color();
function fifthPlace() { const [x, z] = pedAt(...FIFTH_AT), [a, b] = pedAt(...PED.spots[4]), p = G.player; p.x = x * PX; p.y = z * PX; p.angle = R.cam.yaw = Math.atan2(b - z, a - x); p.dashT = 0; }
function fifthKeyAt(k, o) { const [sx, sz] = PED.spots[4], [hx, hz] = FIFTH_AT, l = Math.hypot(sx - hx, sz - hz), ux = (sx - hx) / l, uz = (sz - hz) / l, e = easeIO(k), a = mix(0.40, l, e); return o.set(hx + ux * a, mix(1.34, 1.62, e) + Math.sin(Math.PI * e) * 0.13 + Math.sin(viewTime() * 1.3) * 0.012 * (1 - e), hz + uz * a); }
const fifthSize = k => KEY_SIZE * mix(0.62, 1, easeIO(k));
// Both arms carry it and go with it as far as they reach. When it lies, they come down by themselves.
function fifthArms() {
  const v = PED.view, h = R.hero, u = h && h.userData; if (!v || !u || !u.elbows || !u.hands || u.kind !== 'human') return; const w = 1 - easeIO(clamp(FIFTH.put / 1.5, 0, 1)); if (w <= 0) return;
  v.localToWorld(FIFTH.k > 0.62 ? fifthKeyAt(0.62, fifthV) : fifthV.copy(v.userData.keys[4].position)); h.updateMatrixWorld(true); const a = G.player.angle, sx = -Math.sin(a), sz = Math.cos(a);
  for (const [i, g] of [[0, 1], [1, -1]]) aimArm(h, i, fifthW.set(fifthV.x + sx * g * 0.10, fifthV.y - 0.17, fifthV.z + sz * g * 0.10), w);
}
// A low wind and the hum of the ring, only while the key is in your hands. It goes out with every second you hold.
function fifthAir(k) {
  const c = AUDIO.ctx, on = c && NATURE.out && k !== null; if (!on) { const A = FIFTH.air; if (A && c) { A.g.gain.setTargetAtTime(0, c.currentTime, 0.12); A.s.stop(c.currentTime + 1.5); } FIFTH.air = null; return; }
  if (!FIFTH.air) { const s = c.createBufferSource(), g = c.createGain(), lay = (type, f, q, v) => { const b = c.createBiquadFilter(), a = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = v; s.connect(b).connect(a).connect(g); }; s.buffer = AUDIO.noise; s.loop = true; lay('bandpass', 95, 5, 0.75); lay('lowpass', 170, 0.6, 0.24); lay('bandpass', 420, 1.4, 0.05); g.gain.value = 0; g.connect(noiseOut()); s.start(); FIFTH.air = { s, g }; }
  FIFTH.air.g.gain.setTargetAtTime(k, c.currentTime, 0.18);
}
// The bell of the Long Night, once, and to its very end.
function fifthToll() {
  if (typeof nightToll === 'function' && nightToll(1)) return; if (!AUDIO.ctx || !NATURE.out) return; const f = 82.4;
  for (const [m, v, d] of [[1, 0.42, 13], [2.0, 0.24, 9.5], [2.4, 0.17, 7], [3.0, 0.12, 5.4], [4.5, 0.065, 3.4], [5.3, 0.04, 2.4], [0.5, 0.22, 12]]) voice('sine', f * m, f * m * 0.999, d, v, 0, 0, 0.006); hiss(0.08, 0.14, 'bandpass', 900, 500, 0, 0, 1.4);
}

const lineTime = l => (Voice.heard(...l) ? 0.4 : Voice.slow(fillName(l[1]))); // how long a line stands at least; a voice is heard to its end

// ---------- At the stones ----------

// While she says it: you with the key, seen from her stone; the two of you under the ring; her alone, where she says who fell; and what you have to do.
const fifthEye = (o, q) => { const s = pedAt(q[0], q[2]); return o.set(s[0], terrainY(PED.x, PED.z) + q[1], s[1]); };
const FIFTH_EYES = [[[4.35, 1.56, 0.62], [2.42, 1.44, -1.72], 33], [[5.6, 1.35, 4.0], [1.35, 1.72, -1.5], 40], [[2.95, 1.40, 3.35], [2.35, 2.62, -6.6], 41], [[1.05, 1.62, 3.1], [0.02, 1.42, 0], 32]];
function fifthTalks(done) { const v = PED.view; FIFTH.k = FIFTH.put = 0; v.userData.keys.forEach(k => { k.userData.go = null; }); fifthPlace(); R.handsFree = true; R.heroPose = fifthArms; PED.film = false; GV.film = [0.15, 0, 4, 0]; PED.hold = true; PED.held = { world: R.world, k: 0, i: -1, t: 0 }; FIFTH.face = 0; fifthKeys(); CV.cam = fifthCam; document.body.classList.add('look-out'); done(); }
function fifthCam(pos, look, dt) {
  const H = PED.held, d = G.dialogue; if (!PED.hold || !H || H.world !== R.world || !d && !G.cine && (H.gone = (H.gone || 0) + dt) > 1.5) { R.heroPose = null; stonesOff(); return CAMERA_FOV; }
  const n = d ? d.lines.length : 0, i = !d || d.i >= n - 1 ? 2 : [0, 1, 3, 3][d.i] ?? 1; if (H.i !== i) { H.i = i; H.t = 0; } H.t += dt; FIFTH.face = d || !G.cine ? 0 : FIFTH.face; const [a, b, fov] = FIFTH_EYES[i], k = 1 - Math.exp(-H.t * 0.16); fifthEye(pos, a); fifthEye(look, b);
  if (i !== 2) pos.lerp(fifthV.copy(look).setY(pos.y), 0.07 * k); R.ariaAt = fifthAria(0); return fov;
}
const FIFTH_LAMP = new THREE.Vector3();
function fifthAria(k) { // on her stone, and at last beside you
  fifthEye(FIFTH_LAMP, [mix(0, 1.62, k), mix(1.78, 1.74, k) + Math.sin(k * Math.PI) * 0.35 + Math.sin(G.time * 1.6) * 0.02, mix(0, -1.36, k)]); return FIFTH_LAMP;
}
function fifthKeys() { // four at home, one on its way
  const v = PED.view; if (!v) return; const { keys, beams } = v.userData, home = FIFTH.k >= 1; keys.forEach((k, i) => { k.visible = true; if (i < 4) { k.position.set(PED.spots[i][0], 1.62, PED.spots[i][1]); k.scale.setScalar(KEY_SIZE); beams[i].material.opacity = 0.075 * (1 - 0.8 * FIFTH.fill); } else { if (FIFTH.face !== null) fifthTurn(FIFTH.face); else fifthKeyAt(FIFTH.k, k.position); k.scale.setScalar(fifthSize(FIFTH.k)); beams[i].material.opacity = home ? 0.075 * clamp(FIFTH.put, 0, 1) * (1 - 0.8 * FIFTH.fill) : 0; } });
}
// While she speaks you look at her and hold it before you; then you turn to the stone (k from 0 to 1), and the key with you.
function fifthTurn(k) {
  const p = G.player, a = pedAt(0, 0), b = pedAt(...PED.spots[4]), x = p.x / PX, z = p.y / PX, a0 = Math.atan2(a[1] - z, a[0] - x), a1 = Math.atan2(b[1] - z, b[0] - x), key = PED.view.userData.keys[4], y = fifthKeyAt(0, key.position).y;
  p.angle = a0 + angleTo(a0, a1) * easeIO(clamp(k, 0, 1)); PED.view.worldToLocal(fifthV.set(x + Math.cos(p.angle) * 0.4, 0, z + Math.sin(p.angle) * 0.4)); key.position.set(fifthV.x, y, fifthV.z);
}
const FIFTH_HOLD = 3;
function fifthWords(on) { showLift(on); const el = document.getElementById('lift-spear'), s = el && el.querySelector('span'); if (on && s) s.textContent = `Put in the fifth key: hold ${K('e')}`; }
function fifthStone(done) {
  const v = PED.view, p = G.player; if (!v || !v.parent || G.planet.id !== 'pyra') { stonesOff(); done(); return; }
  const F = FIFTH.film = { t: 0, hold: 0, idle: 0, had: false, free: false, on: false, bell: false, said: false, face: 0 }; FIFTH.k = 0; FIFTH.put = 0; FIFTH.fill = 0; FIFTH.toll = 0; PED.film = 'still'; PED.hold = true; fifthPlace(); { const p = G.player, d = pedAt(1.4, -40); F.a0 = p.angle; F.a1 = Math.atan2(d[1] - p.y / PX, d[0] - p.x / PX); } input.keys.clear(); AIM.fire = false; R.handsFree = true; R.heroPose = fifthArms; scoreHush(1e4); stopMusic(); G.hush = true; GV.film = [0.03, 0, 4, 0];
  const eye = (a, b, k, pos, look) => { fifthEye(pos, a.map((q, i) => mix(q, b[0][i], k))); fifthEye(look, FIFTH_EYES[2][1].map((q, i) => mix(q, b[1][i], k))); };
  const back = [[2.70, 2.05, 10.2], [1.70, 3.9, -14]]; // how far the eye goes back while it fills, until the whole ring is in the picture and the square in front of it
  const wait = { dur: 1e9, fov: FIFTH_EYES[2][2], tick: (t, dt) => {
    F.t += dt; const down = held('e'); if (!down) F.free = true; if (F.t > 1.3 && !F.on) { F.on = true; fifthWords(true); } const holds = down && F.free && F.t > 1.3; // a key still down from the talk does not count
    F.hold = holds ? F.hold + dt : Math.max(0, F.hold - dt * 1.7); if (F.had && !holds) F.idle = 99; F.had = holds; if (!holds) F.idle += dt; // whoever waits long, or lets go too early, sees the line grow, and nothing else
    FIFTH.k = clamp(F.hold / FIFTH_HOLD, 0, 1); FIFTH.face = F.t < 1.2 ? F.t / 1.2 : null; if (FIFTH.face === null && F.t - dt < 1.2) G.player.angle = F.a0; fifthKeys(); R.ariaAt = fifthAria(0); const el = document.getElementById('lift-spear'); if (el && F.on) { el.style.setProperty('--h', FIFTH.k); el.classList.toggle('slow', F.idle > 20); } fifthAir(0.5 * (1 - easeIO(FIFTH.k)));
    if (FIFTH.k >= 1) { showLift(false); fifthAir(null); if (AUDIO.ctx && NATURE.out) { voice('sine', 210, 190, 0.09, 0.10, 0, 0.1, 0.002); hiss(0.05, 0.05, 'bandpass', 1400, 900, 0, 0.1, 1.2); } input.keys.delete('e'); wait.dur = G.cine.t; }
  }, at: (t, pos, look) => { eye(FIFTH_EYES[2][0], back, 0, pos, look); } };
  // It lies. For two seconds nothing at all happens. Then the light comes in from the rim, and when it is full, the bell.
  const FULL = 2.2 + 6.4, fills = { dur: FULL + 8.2, fov: FIFTH_EYES[2][2], tick: (t, dt) => {
    const s = t * fills.dur; FIFTH.k = 1; FIFTH.put += dt; fifthKeys(); R.ariaAt = fifthAria(0); G.player.angle = F.a0 + angleTo(F.a0, F.a1) * easeIO(clamp((s - 3.2) / 3.4, 0, 1)); /* and then you look up */ FIFTH.fill = clamp((s - 2.2) / (FULL - 2.2), 0, 1); GV.film = [0.03, 0, 4 + clamp(s / 2, 0, 1), 0]; if (s >= FULL && !F.bell) { F.bell = true; fifthToll(); if (G.cine) { G.cine.skip = true; G.cine.seen = Math.max(G.cine.seen || 0, 7); } }
    FIFTH.toll = Math.max(0, s - FULL); fills.fov = mix(FIFTH_EYES[2][2], 49, easeIO(clamp((s - 1) / (FULL - 1), 0, 1)));
  }, at: (t, pos, look) => { const s = t * fills.dur; eye(FIFTH_EYES[2][0], back, easeIO(clamp((s - 1) / (FULL + 2), 0, 1)), pos, look); } };
  const thanks = { dur: 12.5, fov: 30, start: () => { filmSay(...FIFTH_SAYS.thanks); }, tick: (t, dt) => { FIFTH.put += dt; FIFTH.toll += dt; fifthKeys(); FIFTH.fill = 1; F.face = t; R.ariaAt = fifthAria(easeIO(clamp((t - 0.04) / 0.34, 0, 1))); GV.film = [0.03, 0, 5, 0]; },
    at: (t, pos, look) => { const k = easeIO(t); fifthEye(pos, [3.02 + 0.10 * k, 1.60, -3.95 + 0.14 * k]); fifthEye(look, [2.22, 1.50, -1.72]); } };
  playCine([wait, fills, thanks], () => {
    showLift(false); fifthAir(null); R.heroPose = null; FIFTH.film = null; FIFTH.face = null; FIFTH.k = 1; FIFTH.put = 9; FIFTH.fill = 1; FIFTH.world = R.world; PED.film = false; PED.held = null; PED.hold = false; GV.film = null; if (CV.cam === fifthCam) CV.cam = null; document.body.classList.remove('look-out'); R.handsFree = false; R.ariaAt = null; R.cam.ready = false; done();
  }, { skip: false, rare: true });
}
// What the disc looks like while there is no film: full of light until you have flown through it.
function fifthSettle() { const on = !!G.prog && !!G.planet && G.planet.id === 'pyra' && trueFifth() && stepIs('circle'); if (!FIFTH.film) { FIFTH.fill = on ? 1 : 0; if (on) FIFTH.k = 1; else if (!PED.hold) { FIFTH.k = 0; FIFTH.face = null; } } return FIFTH.fill; }
// The light of the disc on the land: out of the Gate, low, warm white; every stone throws its shadow towards you.
// Only bodies with bones throw a shadow in this game: three.js gives the depth material of a rigid thing no view matrix, and the hills need it (js/world.js, patchHills). In this one light the five stones must have theirs, so they bring a material that asks for it; the paving they stand on is left out, it would only stripe itself.
const FIFTH_CAST = new THREE.ShaderMaterial({ vertexShader: 'varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: '#include <packing>\nvarying float vY; void main() { if (vY < 0.24) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' });
function fifthCast(on) { const v = PED.view; if (FIFTH.cast === (on ? v : null)) return; const old = FIFTH.cast; FIFTH.cast = on ? v : null; for (const g of [old, FIFTH.cast]) if (g) g.traverse(q => { if (q.isMesh && q.layers.mask === 4) q.customDepthMaterial = g === FIFTH.cast ? FIFTH_CAST : undefined; }); GFX.shadowDue = true; }
// For one stroke the first clock is whole: then its light reaches everybody who stands there, and ebbs away with the bell.
const fifthStroke = () => { const s = FIFTH.toll || 0; return FIFTH.film && s > 0 ? smooth01(clamp(s / 0.45, 0, 1)) * (s < 1.1 ? 1 : Math.exp(-(s - 1.1) / 2.3)) : 0; };
function viewFifth() {
  viewPass(); if (!CV.cam && herLines()) { CV.cam = lineCam; TALK.k = 0; } viewFreckle(twelfthFreckle() ? 1 : FRECKLE.k);
  const g = GV.g, here = GV.world === R.world && g; if (!here) return; const f = fifthSettle(), q = easeIO(clamp(f, 0, 1)) * (FIFTH.film ? 1 : 0.55); g.userData.u.fill.value = f; const st = fifthStroke(); g.userData.u.toll.value = st; fifthCast(q > 0); if (FIFTH.film) OCCLUDE.uHole.value.z = 0; /* nothing is cut open around you in this picture */ if (FIFTH.sun !== q > 0) { FIFTH.sun = q > 0; GFX.shadowDue = true; } if (q <= 0) return;
  const near = FIFTH.film && G.cine && G.cine.i === 2 ? 1 : 0, T = R.sun.target.position, dx = GATE.x - T.x, dz = GATE.z - T.z, l = Math.hypot(dx, dz) || 1, low = mix(0.42, 0.29, st), D = near ? 60 : Math.min(60, l * 0.92 / Math.cos(low)); /* from in front of the ring: neither it nor the rock behind it stands in this light */ R.sun.position.set(T.x + dx / l * D * Math.cos(low), T.y + D * Math.sin(low), T.z + dz / l * D * Math.cos(low)); if (st > 0.05 && (!LIGHT.on || GFX.frame % 2)) GFX.shadowDue = true; /* eight seconds, until she speaks */
  R.sun.color.lerp(fifthC.set('#ffe9c4'), Math.min(1, q * 3)); R.sun.intensity = mix(R.sun.intensity * (1 - Math.min(1, q * 6)), near ? 1.05 : 1.9, q) + 3.0 * st * (near ? 0.3 : 1); if (st > 0) R.sun.color.lerp(fifthC.set('#ffc98a'), 0.55 * st); R.hemi.intensity = mix(R.hemi.intensity, near ? 0.42 : 0.62, q) * (1 - 0.5 * st * (near ? 0 : 1)); R.hemi.color.lerp(fifthC.set('#d9d4cc'), q * 0.7); if (R.rim) { R.rim.intensity = mix(R.rim.intensity, 0.9, q); R.rim.color.lerp(fifthC.set('#fff0d4'), q); if (!near) { R.rim.intensity = mix(R.rim.intensity, 3.4, st); if (st > 0) { const u = Math.min(1, st * 3), gx = dx / l, gz = dz / l; R.rim.position.set(T.x + (gx * 0.50 + gz * 0.86 * u) * 14, T.y + mix(8, 2.6, u), T.z + (gz * 0.50 - gx * 0.86 * u) * 14); R.rim.target.position.copy(T); } /* low and from behind on the left, where the disc stands for you: it draws an edge down one side of whatever stands, and leaves the shadows on the paving */ } }
  if (R.scene.fog) R.scene.fog.color.lerp(fifthC.set('#4d4640'), 0.45 * q).lerp(fifthC.set('#8a6238'), 0.45 * st);
}

// ---------- Over the farm ----------

// The way of the star, in metres from the middle of the settlement. It comes down just as it always has, and then it does not: it goes up again, until it is one star among the others.
const PASS_WAY = [[-31, 118, -165], [-26, 95, -128], [-17.5, 64, -92], [-7, 45, -52], [5, 40, -10], [1, 46, 30], [-12, 62, 82], [-30, 96, 165], [-50, 138, 262], [-68, 182, 352]];
const PASS = { star: null, k: 0, on: false, alone: false, day: null, light: false /* she comes home that morning, and the story is still at the evening before */ }, passP = new THREE.Vector3();
const capOff = () => $('cine-cap').classList.remove('show');
function passAt(k, c, o) { const L = PASS_WAY, n = L.length - 1, u = clamp(k, 0, 0.99999) * n, i = Math.floor(u), f = u - i, q = j => L[clamp(j, 0, n)], g = d => { const A = q(i - 1)[d], B = q(i)[d], C = q(i + 1)[d], D = q(i + 2)[d]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); }; return o.set(c.cx + g(0), g(1), c.cz + g(2)); }
// From below, and as near as this one comes, its tail is light and no rod: a ribbon that always turns to the eye, bright in the middle, nothing at the edge, less and less behind.
function passStar() {
  const s = makeFallingStar(), old = s.userData.trail.children[0]; s.userData.trail.remove(old); old.geometry.dispose(); old.material.dispose();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 28), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vR; void main() { float t = uv.y; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 96.0 * t, 1.0); vec3 a = (modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz, s = cross(a, normalize(c.xyz)); float l = length(s); vR = vec2(position.x, t); c.xyz += s / max(l, 1e-4) * position.x * mix(4.6, 0.7, sqrt(t)) * smoothstep(0.02, 0.25, l); gl_Position = projectionMatrix * c; }',
    fragmentShader: 'varying vec2 vR; void main() { float x = abs(vR.x), t = vR.y, core = exp(-x * x * 90.0), air = exp(-x * x * 9.0) * (1.0 - smoothstep(0.8, 1.0, x)), a = (core * 0.80 * pow(1.0 - t, 2.4) + air * 0.20 * pow(1.0 - t, 3.2)) * smoothstep(0.0, 0.012, t); gl_FragColor = vec4(mix(vec3(0.34, 0.74, 0.95), vec3(0.94, 0.99, 1.0), core) * a, a); }' })); m.frustumCulled = false;
  s.userData.trail.add(m); return s;
}
// That one morning Haven has a clear sky, for the first time as long as anybody there can remember, and the sun stands where it stands when one has slept in.
const lineDay = () => !!G.prog && !!G.planet && G.planet.id === 'haven' && trueFifth() > 0 && (stepIs('morning') || PASS.light || !!G.told || !!FIFTH.day);
const mornC = new THREE.Color(), mornD = new THREE.Vector3();
// It lasts until somebody has sat down to the soup, and after the last picture until the evening of that same day.
function viewMorning() {
  if (PASS.light && !G.cine && !stepIs('circle')) PASS.light = false; const waits = lineDay() && !PASS.alone; if (waits && !G.cine && G.clock > 30) G.clock = 30; if (FIFTH.stay && (!G.planet || G.planet.id !== 'haven' || nightAmount() > 0.4)) FIFTH.stay = false;
  const full = waits || FIFTH.stay && !PASS.alone, k = PASS.day !== null ? PASS.day : waits ? 1 : full ? 1 - smooth01(clamp(nightAmount() / 0.4, 0, 1)) : 0; if (!(k > 0) || G.flight) return; const u = R.skyUniforms, T = R.sun.target.position, S = R.sun.position, d = passP.copy(S).sub(T).normalize();
  if (full) { d.lerp(mornD.set(-0.16, 0.52, -0.84).normalize(), k).normalize(); u.sunDir.value.copy(d); if (k < 1) GFX.shadowDue = true; } S.copy(T).addScaledVector(d, 60); if (full !== PASS.was) { PASS.was = full; GFX.shadowDue = true; }
  R.sun.color.lerp(mornC.set('#ffe6c2'), 0.8 * k); R.sun.intensity *= 1 + 0.12 * k; R.hemi.intensity *= 1 + 0.45 * k; R.hemi.color.lerp(mornC.set('#b9d2ea'), 0.5 * k);
  u.top.value.lerp(mornC.set('#3f7ab8'), 0.92 * k); if (u.cover) u.cover.value *= 1 - 0.55 * k; u.horizon.value.lerp(mornC.set('#dcc6a8'), 0.75 * k); if (R.scene.fog) R.scene.fog.color.lerp(mornC.set('#b9b4a6'), 0.6 * k);
}
// Its light runs over the farm: every fence and every blade of grass turns its shadow after it.
function viewPass() {
  viewMorning();   const s = PASS.star; if (!s || !PASS.on || !s.visible) return; const T = R.sun.target.position, d = passP.copy(s.position).sub(T), l = d.length(), q = smooth01(clamp(1.2 - l / 230, 0, 1)); if (q <= 0) return;
  d.normalize(); d.y = Math.max(d.y, 0.22); R.sun.position.copy(T).addScaledVector(d.normalize(), 60); R.sun.color.lerp(fifthC.set('#b4d8ea'), q); R.sun.intensity = mix(R.sun.intensity, 1.25, q); if (!LIGHT.on || GFX.frame % 2) GFX.shadowDue = true;
}
const crickets = (dt, F) => { if (AUDIO.ctx && NATURE.out && (F.cri = (F.cri ?? 1) - dt) < 0) { F.cri = 1.4 + Math.random() * 1.8; CALLS.cricket(0.9 + Math.random() * 0.5, Math.random() * 1.6 - 0.8); } };
function passingFilm(done, told) {
  const p = G.player, prog = G.prog, H = firstMorningSpot(), { cx, cz } = H, hx = H.x / PX, hz = H.y / PX, hold = prog.equipped, F = { t: 0, st: '', s: 0 }, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }; let glass = null;
  const from = new THREE.Vector3(cx - 26, 95, cz - 128), to = new THREE.Vector3(cx + 3, 0, cz - 34), V = passP;
  G.enemies = []; G.packs = []; G.landT = 0; G.clock = 224; G.wasNight = true; p.x = H.x; p.y = H.y; p.angle = R.cam.yaw = -Math.PI / 2; p.dashT = 0; G.firstMorning = true; PASS.alone = true; G.hush = true; if (R.aria) R.aria.visible = false; scoreHush(1e4); scoreClock(0); if (prog.weapons.includes('scrap_spear')) equipWeapon('scrap_spear', false);
  const said = () => !Voice.now && F.s > F.min, say = l => { F.s = 0; F.min = lineTime(l); filmSay(...l); };
  // Through the glass: the farm, the path, and a face that looks up. As every time, down to the last moment.
  const glassOut = () => { if (glass) { R.scene.remove(glass); glass.geometry.dispose(); glass.material.dispose(); glass = null; } };
  const dive = { dur: 1e9, fov: 30, start: () => { G.clearNight = 1; glass = cockpitGlass(); R.scene.add(glass); F.d = 0; F.up = 0; if (AUDIO.ctx && NATURE.out) hiss(14, 0.34, 'bandpass', 380, 900, 0, 0, 0.7); },
    tick: (t, dt) => { F.t += dt; F.s += dt; G.clock = 224; const u = glass.material.uniforms; u.asp.value = window.innerWidth / window.innerHeight; if (F.t > 0.7) at('down', () => { say(LASTWORDS.c6); F.st = 'down'; });
      if (F.st === 'down' && said()) { F.st = 'still'; F.s = 0; } if (F.st === 'still' && F.s > 2) { F.st = 'not'; say(LASTWORDS.c7); } if (F.st === 'not' && F.s > 1.1) F.up += dt / 3.4; // two seconds in which she could still do it
      F.d += dt * (F.up > 0 ? 0.030 : 0.034 * Math.exp(-F.t * 0.05)); const e = easeIO(clamp(F.up, 0, 1)); u.k.value = mix(0.35 + 0.4 * clamp(F.t / 9, 0, 1), 0.16, e); dive.fov = mix(mix(30, 8.5, easeIO(clamp((F.t - 1.6) / 4.6, 0, 1))), 46, e); R.heroNod = 0.62 * easeIO(clamp((F.t - 4.6) / 1.6, 0, 1)); R.shake = Math.max(R.shake, (1.2 * clamp(F.t / 8, 0, 1)) * (1 - e)); if (F.up >= 1) dive.dur = G.cine.t; },
    at: (t, pos, look) => { pos.lerpVectors(from, to, 0.30 + F.d); const e = easeIO(clamp(F.up, 0, 1)), k = easeIO(clamp(F.t / 4.4, 0, 1)); pos.y += 9 * e * e; look.set(mix(cx + 3, hx, k), mix(-2, 1.35, k), mix(cz - 8, hz, k)); if (e > 0) { V.copy(pos).add(TK.a.set(24, 16, 92)); look.sub(pos).normalize().lerp(V.sub(pos).normalize(), e).normalize().multiplyScalar(60).add(pos); } },
    end: () => { G.clearNight = 0; glassOut(); } };
  // From below, where the story began: the same place, the same second. It comes, it is over you, it goes on.
  const star = (k, dt) => { const s = PASS.star; if (!s) return; passAt(k, H, s.position); passAt(k - 0.03, H, V); s.userData.trail.lookAt(V); PASS.k = k; F.look = k; };
  const comes = { dur: 5.6, fov: 52, start: () => { PASS.star = passStar(); PASS.on = true; R.heroNod = 0.5; starOver(12); /* from the left to the right, loudest over your head (js/score13.js) */ }, tick: t => { G.clock = 224; star(0.10 + 0.36 * (t * 0.86 + t * t * 0.14)); R.heroNod = mix(0.42, 0.95, easeIO(t)); },
    at: (t, pos, look) => { pos.set(hx + 1.7, 1.5, hz + 4.6 - t * 0.5); passAt(PASS.k, H, V); const q = V.sub(pos).normalize().multiplyScalar(18).add(pos); look.set(hx - 0.2 + t * 1.2, 4.6 - t * 0.6, hz - 14).lerp(q, 0.82 * easeIO(clamp((t - 0.12) / 0.7, 0, 1))); } };
  const goes = { dur: 9.2, fov: 56, start: () => { F.turn = 0; }, tick: (t, dt) => { G.clock = 224; const s = t * goes.dur, k = 0.44 + 0.56 * (1 - Math.pow(1 - clamp(s / 6.6, 0, 1), 1.35)); star(k); if (PASS.star) { PASS.star.scale.setScalar(mix(1, 0.42, smooth01(clamp((k - 0.66) / 0.34, 0, 1)))); if (k > 0.98) PASS.on = false; } const a = easeIO(clamp((s - 0.1) / 2.2, 0, 1)); p.angle = -Math.PI / 2 + (Math.PI - 0.42) * a; R.heroNod = mix(0.75, 0.08, easeIO(clamp((s - 0.6) / 5.2, 0, 1))); if (s > 5.5) crickets(dt, F); },
    at: (t, pos, look) => { const k = easeIO(t), s = t * goes.dur, e = 1 - easeIO(clamp((s - 6.6) / 2.2, 0, 1)); pos.set(hx + 2.5 - k * 0.3, 1.2, hz - 5.0 + k * 0.4); look.set(hx + 4.6, mix(7.4, mix(12.6, 9.0, easeIO(clamp(s / 3.2, 0, 1))), e), hz + 26); }, end: () => { PASS.on = false; if (PASS.star) { R.scene.remove(PASS.star); freeMade(PASS.star); PASS.star = null; } } };
  // The spear goes up on the shoulder, and somebody walks home. The place stays; and then it is simply morning.
  const W = passHome(H), home = { dur: 22, fov: 38, start: () => { F.w = 0; F.s = 0; R.heroNod = 0; p.x = W.a[0] * PX; p.y = W.a[1] * PX; p.angle = W.face; R.heroPose = shoulderSpear; PASS.spear = 0; dayWhite(0); }, tick: (t, dt) => {
      const s = t * home.dur; PASS.spear = easeIO(clamp((s - 0.7) / 1.3, 0, 1)); if (s > 0.9) at('gave', () => { filmSay(...LASTWORDS.c8); F.min = lineTime(LASTWORDS.c8); F.c = 0; }); if (once.gave) { F.c += dt; if (!Voice.now && F.c > F.min + 1.2) at('capOff', capOff); } if (s > 2.0 && F.w < 1) { const v = 1.45 * clamp((s - 2.0) / 0.8, 0, 1); F.w = Math.min(1, F.w + v * dt / W.len); W.at(F.w, V); p.angle = Math.atan2(V.z * PX - p.y, V.x * PX - p.x); p.x = V.x * PX; p.y = V.z * PX; } R.heroHide = F.w >= 1;
      if (s > 13.4) at('dawn', () => scoreDawn(6.6)); const m = clamp((s - 13.2) / 6.6, 0, 1); const e = smooth01(m); G.clock = mix(224, 239.9, e); PASS.day = 0.62 * smooth01(clamp((s - 15) / 6, 0, 1)); if (m < 0.35) crickets(dt, F); else if (AUDIO.ctx && NATURE.out && (F.bird = (F.bird ?? 0) - dt) < 0) { F.bird = 0.8 + Math.random() * 1.5; CALLS.bird(1.1, Math.random() * 1.6 - 0.8); } if (s > 20.4) dayWhite(easeIO(clamp((s - 20.4) / 1.5, 0, 1))); },
    at: (t, pos, look) => { const k = t; pos.set(W.eye[0] + 0.5 * k, W.eye[1] + 0.12 * k, W.eye[2]); look.set(...W.look); }, end: () => { R.heroPose = null; R.heroHide = false; dayWhite(1); } };
  const morning = () => at('day', () => { G.clock = 14; G.wasNight = false; PASS.alone = false; PASS.day = null; PASS.light = !told; R.heroPose = null; R.heroHide = true; if (prog.weapons.includes(hold)) equipWeapon(hold, false); const s = shipPos(), a = Math.atan2(cz - s.y / PX, cx - s.x / PX); p.x = s.x + Math.cos(a) * 270; p.y = s.y + Math.sin(a) * 270; keepOnLand(p); p.angle = Math.atan2(s.y - p.y, s.x - p.x); R.lookFresh = true; SKY_PANO.sig = LIGHT_PANO.sig = null; R.mornView = clearView(s.x / PX, s.y / PX); });
  const S = () => { const s = shipPos(); return [s.x / PX, s.y / PX]; };
  const white = { dur: 2.6, fov: 40, start: () => { morning(); R.heroHide = true; dayWhite(1); G.landT = 0; }, tick: t => { if (t > 0.35) at('window', aheadWindow); /* js/ahead.js: built while nothing is to be seen */ }, at: (t, pos, look) => { pos.set(cx, 9, cz + 14); look.set(cx, 3, cz); }, end: () => { dayWhite(0, 1.8); } };
  // Day, and nobody has seen it yet. She comes down like anybody who comes home.
  const lands = { dur: 11.5, fov: 46, start: () => { morning(); R.heroHide = true; scoreAt('finale', FINALE.all); G.landT = 4.0; sfx('lift', 0.5); }, tick: t => { if (t > 0.13) at('stop', () => filmSay(...LASTWORDS.c9)); }, at: (t, pos, look) => { const [sx, sz] = S(), { view, far } = R.mornView || (R.mornView = clearView(sx, sz)), k = easeIO(t), a = view - 0.10 + k * 0.30, r = Math.min(far, 13) - 0.4 + k * 1.6, y = terrainY(sx, sz); pos.set(sx + Math.cos(a) * r, y + 1.0 + k * 1.5, sz + Math.sin(a) * r); look.set(sx, y + 2.1 + (R.shipFall || 0) * 0.50, sz); } };
  playCine(told ? [dive, comes, goes, home] : [dive, comes, goes, home, white, lands], () => {
    morning(); R.mornView = null; R.heroNod = 0; G.hush = false; G.firstMorning = false; PASS.alone = PASS.on = false; PASS.day = null; R.heroPose = null; R.heroHide = false; G.landT = 0; R.shipFall = 0; R.cam.ready = false; R.cam.yaw = p.angle; if (told) { done(); return; }
    dayWhite(0, 0.6); prog.flown = [...new Set([...(prog.flown || []), 'haven'])]; G.currentZone = zoneAt(p.x, p.y); banner('The morning after', 'Haven, 3127'); scoreCue('finale', { soft: true }); done();
  }, { rare: true });
}
// The way home: from where the hero stood, behind the first house. eye and look: the one picture that stays.
function passHome(H) {
  const hx = H.x / PX, hz = H.y / PX, P = [[hx, hz], [hx + 0.6, hz - 4], [hx + 2.6, hz - 8.6], [hx + 5.4, hz - 13], [hx + 9.4, hz - 16]]; let len = 0; for (let i = 0; i + 1 < P.length; i++) len += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  return { a: P[0], face: 1.2, len, eye: [hx - 3.4, 1.7, hz + 7.5], look: [hx + 2.8, 1.75, hz - 7], at(k, o) { const n = P.length - 1, u = clamp(k, 0, 0.99999) * n, i = Math.floor(u), f = u - i, q = j => P[clamp(j, 0, n)], g = d => { const A = q(i - 1)[d], B = q(i)[d], C = q(i + 1)[d], D = q(i + 2)[d]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); }; return o.set(g(0), 0, g(1)); } };
}
// The spear goes from the ground up on to the shoulder: the hand in front of the chest, the point behind and above (called when the body has taken its pose).
const spP = new THREE.Vector3(), spD = new THREE.Vector3(), spE = new THREE.Vector3();
function shoulderSpear() {
  const h = R.hero, m = R.weapon, u = h && h.userData, w = currentWeapon(), k = PASS.spear || 0; if (!m || !u || u.kind !== 'human' || w.cls !== 'spear') return; h.updateMatrixWorld(true);
  const sy = h.worldToLocal(gripBones(u, 'R').arm.getWorldPosition(spE)).y, len = spearGeometry(w, 0).length / PX + 0.15, q = Math.sin(k * Math.PI);
  spP.set(mix(-0.36, -0.17, k) - 0.05 * q, mix(sy - 0.3, sy - 0.22, k) + 0.05 * q, mix(0.2, 0.30, k) + 0.06 * q); spD.set(mix(-0.03, -0.05, k), mix(1, 0.62, k), mix(0.03, -0.80, k)).normalize(); const s = mix(len + 0.03 - (sy - 0.3), len * 0.66, k);
  m.position.copy(spP).addScaledVector(spD, s); m.quaternion.setFromUnitVectors(AXIS_Z, spD); const P = h.localToWorld(spP), D = spD.transformDirection(h.matrixWorld); holdShaft(u, 'R', P, D);
}

// ---------- The fifth key leaves the circle ----------

// Every other key goes down into its age. This one goes up, and somewhere up there it has just rained.
function keyOut(F, k, t, dt) {
  if (F.keyDone) { if (F.gap) { F.gapT += dt; const s = Math.max(0, 1 - F.gapT / 1.5); F.gap.scale.set(Math.max(0.001, s * s), 0.6 + 0.4 * s, 1); if (s <= 0) { F.rel.remove(F.gap); freeMade(F.gap); F.gap = null; } } return; }
  const T = 4.6, e = clamp(t / T, 0, 1), top = [F.outX, 92, 430]; if (!F.gap) { F.outX = F.x * 0.4 + 58; top[0] = F.outX; F.gapT = 0; k.visible = true; sfx('dash'); bell(MOTIF_NOTES[4] * 2, 0.7); const g = F.gap = new THREE.Group(); const a = glow('#ffd9a0', 1, 0, 0, 0, g, 0.95), b = glow('#fff1d6', 1, 0, 0, -1, g, 1), c = glow('#ffffff', 1, 0, 0, -2, g, 1); a.scale.set(120, 250, 1); b.scale.set(56, 225, 1); c.scale.set(20, 200, 1); g.position.set(...top); F.rel.add(g); }
  F.gap.scale.set(Math.max(0.001, smooth01(clamp((e - 0.42) / 0.4, 0, 1))), 1, 1); const u = Math.pow(e, 1.5);
  k.position.set(mix(F.x, top[0], u), mix(F.y - 1, top[1], Math.pow(e, 1.15)), mix(3, top[2], u)); k.rotation.y += dt * 6; k.scale.setScalar(3 + Math.sin(e * Math.PI * 0.8) * 13); k.userData.h.scale.setScalar(5 + Math.random());
  for (let i = 0; i < 3; i++) flightFx(F, k.position.x, k.position.y, k.position.z, KEY_COLORS[4], 1, 0.6, 2.2 + e * 4, 1.6);
  if (e >= 1) { F.keyDone = true; k.visible = false; flightFx(F, ...top, '#fff2d8', 26, 16, 12, 1.6); bell(MOTIF_NOTES[4], 0.8); }
}

// ---------- The morning after, and a voice ----------

// Asleep against the hull, like a dog at a door: behind her, out of the way of the soup. [x, z, angle] (js/dragon.js asks for it)
// Beside the nose of the ship, on the side from which the last pictures look: metres to the right of her and nearer than she is; turn: where his head lies. sr, sn: the small one, in the high grass behind his back.
const HULL = { r: 3.1, n: 5.3, turn: 4.4, sr: 6.2, sn: -1.75 };
function hullSpot(r, n) { const s = shipPos(), x = s.x / PX, z = s.y / PX; if (HULL.x !== x || HULL.z !== z) { HULL.x = x; HULL.z = z; HULL.view = clearView(x, z).view; } const a = Math.cos(HULL.view), b = Math.sin(HULL.view); return [x + b * r + a * n, z - a * r + b * n]; }
function hullBed() { const [x, z] = hullSpot(HULL.r, HULL.n), a = Math.cos(HULL.view), b = Math.sin(HULL.view), c = Math.cos(HULL.turn), d = Math.sin(HULL.turn); return [x, z, Math.atan2(b * c + a * d, -a * c + b * d)]; }
// Her three lines at the soup are not said to a face: her light in front of the hull, and behind it the first clear sky.
const herLines = () => lineDay() && stepIs('morning') && !!G.dialogue && !G.cine && (G.dialogue.lines[G.dialogue.i] || [])[0] === 'aria' && G.dialogue.lines.includes(LASTWORDS.c10);
const LINE_CAM = { t: 0 };
function lineCam(pos, look, dt) {
  if (!herLines()) { CV.cam = null; R.ariaAt = null; R.cam.ready = false; document.body.classList.remove('look-out'); LINE_CAM.t = 0; return CAMERA_FOV; }
  const s = shipPos(), sx = s.x / PX, sz = s.y / PX, y = terrainY(sx, sz), k = 1 - Math.exp(-(LINE_CAM.t += dt) * 0.05), a = 2.95 - 0.30 * k; document.body.classList.add('look-out'); pos.set(sx + Math.cos(a) * 5.7, y + 1.55 + 0.25 * k, sz + Math.sin(a) * 5.7); look.set(sx + 1.2, y + 2.5 + 0.5 * k, sz + 0.7);
  R.ariaAt = FIFTH_LAMP.set(sx - 3.5, y - terrainY(sx - 3.5, sz + 0.2) + 1.95 + Math.sin(G.time * 1.6) * 0.03, sz + 0.2); return 46;
}
// He breathes: on that morning one sees from far away that he only sleeps. In: the chest rises and the fire in his belly wakes a little. Out: it sinks, and a little smoke comes from the nostrils.
const KIP = { t: 1.2, list: null, next: 0, left: 0, rest: null }, KIP_T = 5.4, kipP = new THREE.Vector3(), kipD = new THREE.Vector3(), kipQ = new THREE.Quaternion();
function dragonNap(dt) {
  const N = KIP, on = DG.mode === 'sleep' && DG.clip === 'sleep' && kilnAge() === 3 && (lineDay() || !!FIFTH.stay), b = DG.fire.bones; if (!b || !b.chest || !b.neck1) return; const parts = [b.neck1, b.wA_w1L, b.wA_w1R, b.wB_w1L, b.wB_w1R, b.armUL, b.armUR].filter(q => q && q.parent === b.chest);
  if (!on) { DG.fire.nap.value = 0; if (N.rest) { b.chest.scale.copy(N.rest[0]); parts.forEach((q, i) => q.scale.copy(N.rest[i + 1])); N.rest = null; } if (N.list && N.list[0].parent) for (const q of N.list) q.removeFromParent(); return; }
  if (!N.rest) N.rest = [b.chest.scale.clone(), ...parts.map(q => q.scale.clone())]; N.t += dt; const u = N.t / KIP_T % 1, k = u < 0.40 ? easeIO(u / 0.40) : u < 0.48 ? 1 : u < 0.90 ? 1 - easeIO((u - 0.48) / 0.42) : 0, s = 1 + 0.085 * k; b.chest.scale.copy(N.rest[0]).multiplyScalar(s); parts.forEach((q, i) => q.scale.copy(N.rest[i + 1]).multiplyScalar(1 / s));
  const f = DG.fire.u.value; f.x += 0.30 * k; f.y += 0.55 * k; if (DG.fire.rim) DG.fire.rim.value.set(0.30, 0.10); DG.fire.nap.value = 1;
  if (!N.list) { const map = glowMat('#ffffff', 0.5).map; N.list = Array.from({ length: 14 }, () => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#f1ece4', transparent: true, opacity: 0, depthWrite: false, fog: false })); q.visible = false; q.userData.t = 9; return q; }); } if (N.list[0].parent !== R.scene) for (const q of N.list) R.scene.add(q);
  if (u > 0.50 && u < 0.80 && (N.next -= dt) <= 0 && dt > 0) {
    N.next = 0.17; N.left = 1 - N.left; const q = N.list.find(o => o.userData.t >= 2.6); if (q) { DG.view.updateMatrixWorld(true); b.fire.getWorldPosition(kipP); b.head.getWorldPosition(kipD).sub(kipP).negate().setY(0).normalize(); const o = q.userData, C = R.camera.position, l = Math.hypot(C.x - kipP.x, C.z - kipP.z) || 1, cx = (C.x - kipP.x) / l, cz = (C.z - kipP.z) / l; o.t = 0; o.r = 0.8 + Math.random() * 0.5; o.d = kipD.clone().multiplyScalar(0.5); o.d.x += cx * 0.7; o.d.z += cz * 0.7; q.position.copy(kipP); q.position.y += 0.42; q.position.x += cx * 0.75 + cz * (N.left ? 0.2 : -0.2); q.position.z += cz * 0.75 - cx * (N.left ? 0.2 : -0.2); }
  }
  for (const q of N.list) { const o = q.userData; o.t += dt; const a = o.t / 2.6; q.visible = a < 1; if (a >= 1) continue; const slow = Math.exp(-o.t * 1.6); q.position.addScaledVector(o.d, dt * 1.1 * slow); q.position.y += dt * (0.22 + 0.46 * (1 - slow)); q.position.x += dt * 0.10; q.scale.setScalar((0.45 + 1.7 * Math.sqrt(a)) * o.r); q.material.opacity = 0.72 * smooth01(clamp(a / 0.10, 0, 1)) * (1 - a) * (1 - a); }
}
const FRECKLE = { m: null, k: 0 };
// It has eleven freckles. That morning there is one more, and it stays.
const twelfthFreckle = () => !!G.prog && storyFlag('line');
function viewFreckle(k) {
  const b = BD.body && BD.body.freckles, F = FRECKLE; if (!b || !b[10]) return; if (!F.m) { F.m = new THREE.Group(); F.dot = mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ color: '#c8ffec', toneMapped: false }), 0, 0, 0, F.m); F.g = glow('#8effd6', 0.1, 0, 0, 0, F.m, 0.9); }
  const on = k > 0.001 && BD.view.visible; F.m.visible = on; if (!on) return; if (F.m.parent !== R.scene) R.scene.add(F.m); BD.view.updateMatrixWorld(true); const A = b[9] || b[10], B = b[10]; A.getWorldPosition(spP); B.getWorldPosition(spD); F.m.position.copy(spD).addScaledVector(spE.copy(spD).sub(spP), 0.9); F.m.scale.setScalar(k); F.g.material.opacity = 0.55 + 0.35 * Math.sin(viewTime() * 1.6);
}
const radioCrackle = () => { if (AUDIO.ctx && NATURE.out) { hiss(0.09, 0.22, 'highpass', 2600, 4200, 0, 0.1, 0.9); hiss(0.5, 0.07, 'bandpass', 1900, 1500, 0.12, 0.1, 0.8); hiss(0.05, 0.18, 'highpass', 3200, 2200, 0.7, 0.1, 0.9); } };
// A window on Earth (js/daywindow.js; until its picture is there: the rain in the Gate), the click of a lamp, one note, and the title. Black before and after.
function lastPictures() {
  const win = typeof dayPicture === 'function', off = win ? DAY_OFF + 3.5 : 5.2, long = win ? DAY_LEN : 17, click = win ? DAY_OFF : 6, s = shipPos(), y = terrainY(s.x / PX, s.y / PX), once = {}, show = sec => { if (R.picture) R.picture.at(win ? sec : sec / long); if (sec >= click && !once.n) { once.n = 1; scoreLastNote(); } }, at = (t, pos, look) => { pos.set(s.x / PX + 9, y + 5, s.y / PX); look.set(s.x / PX, y + 2, s.y / PX); };
  return [
    { dur: off, fov: 30, start: () => { if (win) { lastTitle(); dayPicture(); } else rainPicture(); nightfall(1); dayWhite(0); scoreWindow(click); requestAnimationFrame(() => nightfall(0, 1.2)); }, tick: t => show(t * off), at },
    { dur: long - off, fov: 30, title: 'Starfall', cap: 'For everyone who looks up', tick: t => { show(off + t * (long - off)); nightfall(t > 0.9 ? (t - 0.9) / 0.1 : 0); }, at },
  ];
}
function lineEnds(done) {
  const p = G.player, s = shipPos(), sx = s.x / PX, sz = s.y / PX, y = terrainY(sx, sz), { view, far } = clearView(sx, sz), r0 = Math.min(far, 12.5), once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, F = { bird: 0.5 }, first = !storyFlag('line'), V = passP;
  G.hush = true; FIFTH.day = true; scoreHush(1e4); FRECKLE.k = first ? 0 : 1; const bed = hullBed(), kiln = dragonHere() && kilnAge() === 3, zap = buddyHere();
  const beds = () => { if (kiln) { DG.film = true; DG.bed = bed; DG.peeked = true; KIP.t = 0; dragonClip('sleep', false, 0.01); /* he does not look up now, not even if he had just begun to */ dragonTo('sleep', { x: bed[0], z: bed[1], y: 0, a: bed[2] }); dragonClip('sleep', false, 0.1); } if (zap) { buddyTo('nap', p.x, p.y); BD.nap = 9; BD.nx = BD.x; BD.ny = BD.y; } };
  const lie = () => { if (!zap) return; const q = hullSpot(HULL.sr, HULL.sn); BD.x = q[0] * PX; BD.y = q[1] * PX; BD.z = 0; BD.a = -2.2; buddyClip('sleep'); }; // in the grass in front of its nose, where it is warm
  const birds = dt => { if (AUDIO.ctx && NATURE.out && (F.bird -= dt) < 0) { F.bird = 1.2 + Math.random() * 2.4; CALLS.bird(0.8, Math.random() * 1.6 - 0.8); } }, small = k => { V.set(BD.x / PX, terrainY(BD.x / PX, BD.y / PX) + BD.z + 0.12, BD.y / PX); return V; };
  const wide = (k, pos, look) => { const a = view + 0.22 - k * 0.24, r = r0 + 1.2 + k * 1.6; pos.set(sx + Math.cos(a) * r, y + 1.35 + k * 0.5, sz + Math.sin(a) * r); look.set(mix(sx, bed[0], 0.3), y + 1.95 + k * 0.25, mix(sz, bed[1], 0.3) + 0.6); };
  const talk = { dur: 24, fov: 44, tick: (t, dt) => { const q = t * talk.dur; birds(dt); lie(); if (q > 1.2) at('hiss', radioCrackle); if (q > 2.3) at('nine', () => filmSay(...LASTWORDS.c13)); F.w = once.idea ? F.w + dt : once.nine && !Voice.now && q > 2.4 + lineTime(LASTWORDS.c13) ? (F.w || 0) + dt : 0; if (!once.idea && F.w > 0.7) at('idea', () => { F.w = 0; filmSay(...LASTWORDS.c13b); }); if (once.idea && !Voice.now && F.w > lineTime(LASTWORDS.c13b)) F.e = (F.e || 0) + dt; if (F.e > 3) at('dark', () => nightfall(1, 0.75)); if (F.e > 3.9) talk.dur = G.cine.t; }, at: (t, pos, look) => { wide(0.4 + easeIO(t) * 1.2, pos, look); look.y += easeIO(clamp(t * 1.2 - 0.1, 0, 1)) * 1.6; } };
  playCine([
    { dur: 9, fov: 44, start: beds, tick: (t, dt) => { birds(dt); lie(); }, at: (t, pos, look) => wide(easeIO(t) * 0.4, pos, look) },
    ...(zap ? [{ dur: 7.5, fov: 24, tick: (t, dt) => { birds(dt); lie(); if (t > 0.42) { at('one', () => { if (first && AUDIO.ctx && NATURE.out) voice('sine', 1568, 1568, 1.4, 0.05, 0, 0, 0.02); }); FRECKLE.k = Math.max(FRECKLE.k, easeIO(clamp((t - 0.42) / 0.2, 0, 1))); } }, at: (t, pos, look) => { small(); const a = view - 0.32 - t * 0.12; look.copy(V); look.y += 0.12; pos.set(V.x + Math.cos(a) * 1.55, V.y + 0.34, V.z + Math.sin(a) * 1.55); } }] : []),
    talk, ...lastPictures(),
  ], () => { FIFTH.day = false; FIFTH.stay = true; DG.film = false; if (zap) BD.mode = 'follow'; dropPicture(); SLITRAIN.film = null; storyFlagSet('line'); FRECKLE.k = 1; G.clock = 14; G.wasNight = false; G.hush = false; R.lookFresh = true; R.cam.ready = false; scoreScene(null); scoreRelease(); done(); nightfall(1); requestAnimationFrame(() => nightfall(0, 2.8)); }, { rare: true });
}
const storyFlagSet = id => { G.prog.story.flags[id] = 1; };

// ---------- Later ----------

// At the stones, for whoever asks. She does not go round: she tells it. What is told looks like what was flown, and changes nothing.
function toldAgain() {
  playDialogue([LASTWORDS.c14], () => {
    const p = G.player, o = G.told = { x: p.x, y: p.y, a: p.angle, clock: G.clock }; nightfall(1, 1.2); windowSoon();
    setTimeout(() => { if (G.told !== o || !G.running) { toldOff(); return; } G.warping = true; startFlight(PLANET_BY_ID.haven, toldEnd); const tm = setInterval(() => { const F = G.flight; if (G.told !== o) { clearInterval(tm); return; } if (!F || !F.last || F.leg !== 'launch') return; clearInterval(tm); F.talk.queue.length = 0; F.talk.line = null; F.talk.t = 0; F.gateZ = 0; F.ship.visible = true; nextLeg(F); nightfall(0, 1.8); }, 60); }, 1300);
  });
}
const toldOff = () => { if (G.told) { G.told = null; nightfall(0); } };
function toldEnd() {
  loadPlanet('haven'); G.warping = false; R.cam.ready = false; nightfall(0); const o = G.told, home = () => { dropPicture(); G.told = null; G.hush = true; /* still in the story: whoever covers the making of a world tells no name here */ loadPlanet('pyra'); if (o) { const p = G.player; p.x = o.x; p.y = o.y; p.angle = R.cam.yaw = o.a; G.clock = o.clock; } G.hush = false; dayWhite(0); R.cam.ready = false; scoreScene(null); scoreRelease(); startMusic(); saveGame(); nightfall(1); requestAnimationFrame(() => nightfall(0, 2.8)); };
  passingFilm(() => { nightfall(1); playCine(lastPictures(), home, { rare: true }); }, true);
}
const fifthBusy = () => !!FIFTH.film || !!PASS.star || !!G.told || PASS.alone || PASS.light || PASS.day !== null || !!FIFTH.day || PED.hold && !!R.heroPose;
// Whoever leaves in the middle of any of it (the Captain, a new game) leaves nothing behind.
function fifthOff() {
  fifthAir(null); showLift(false); fifthCast(false); FIFTH.toll = 0; FIFTH.film = FIFTH.face = null; FIFTH.stay = false; FIFTH.k = FIFTH.put = FIFTH.fill = 0; G.told = null; FIFTH.day = false; PASS.on = PASS.alone = PASS.light = false; PASS.day = null; if (CV.cam === fifthCam || CV.cam === lineCam) { CV.cam = null; R.cam.ready = false; } if (PASS.star) { PASS.star.removeFromParent(); freeMade(PASS.star); PASS.star = null; } if (R.heroPose === fifthArms || R.heroPose === shoulderSpear) R.heroPose = null; R.handsFree = R.heroHide = G.firstMorning = DG.film = false; R.ariaAt = null; R.heroNod = 0; G.clearNight = 0; if (PED.hold) { PED.film = PED.hold = false; PED.held = null; GV.film = null; } document.body.classList.remove('look-out'); scoreScene(null);
}
// The child's hand, the bus and the lamp are asked for in time.
function windowSoon() { if (typeof earthFetch === 'function') earthFetch(() => { if (typeof dayReady === 'function') dayReady(); }); }

// Whoever had seen the end before Earth was there stands at the stones once more, with the key a child has held.
function stonesOnceMore() { const s = G.prog.story; s.flags.victory = 1; G.prog.asked = 1; s.step = STEP.keys; s.at = 'keys'; s.count = 0; s.points = []; saveGame(); travelTo('pyra'); }
// Mirror Lake: there is room for one more, and it stays free. A save that has found twelve keeps its twelve.
const elevenStay = () => !!G.prog && trueFifth() > 0 && storyFlag('line') && !twelveSpears();
