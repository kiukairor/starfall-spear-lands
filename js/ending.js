// The end of the story, which is also its first morning. Five keys go home, the Lumen flies once more through the Gate, back
// over every age you have walked through, and the star that falls on Haven is the ship you are sitting in.
// The steps are in js/story.js (keys, circle, morning). Everything here can be skipped, left and reloaded at any moment.

const MOTIF_NOTES = [293.66, 440, 392, 329.63, 440]; // the tune of the game with its last note missing: the sixth pedestal stays silent
function bell(f, k = 1, when = 0) { if (!AUDIO.ctx || !NATURE.out) return; voice('sine', f, f, 3.4, 0.2 * k, when, 0, 0.006); voice('sine', f * 2.004, f * 2, 2.2, 0.07 * k, when, -0.15, 0.004); voice('triangle', f * 3.01, f * 3, 1.1, 0.025 * k, when, 0.2, 0.003); voice('sine', f / 2, f / 2, 4.2, 0.12 * k, when, 0, 0.05); }
// Put the music exactly where the picture needs it: a piece by name, from a given beat.
function scoreAt(name, beat) {
  scoreCue(name); const E = SCORE.live; if (!E || SCORE.state !== 'ready' || !AUDIO.musicOn) return;
  const now = AUDIO.ctx.currentTime; let P = scoreCurrent(); if (P && P.key === name && Math.abs(E.beatAt(P, now) - beat) < 0.5) return;
  if (P) E.stop(P, 0.25); P = E.start(scorePiece(name), { at: now + 0.06, from: beat, fadeIn: beat ? 0.2 : 0.02 }); P.key = name; P.id = name; SCORE.want = name; SCORE.level = 0; SCORE.done = null;
}
const FINALE = { clock: 0, home: 32, last: 139, all: 148, quiet: 212 }; // beats of that piece, see SCOREBOOK.finale

// ---------- Five keys, six pedestals ----------

function keysScene(done) {
  const v = PED.view, p = G.player; if (!v || G.planet.id !== 'pyra') { done(); return; }
  G.enemies = G.enemies.filter(e => e.dead); G.telegraphs.length = 0; G.combatT = 0;
  const own = trueFifth() > 0, N = keysToHome(), { keys, beams } = v.userData, stand = pedAt(0.0, 3.1), ax = Math.atan2(pedAt(0, -10)[1] - stand[1], pedAt(0, -10)[0] - stand[0]), y0 = terrainY(PED.x, PED.z), once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } };
  p.x = stand[0] * PX; p.y = stand[1] * PX; p.angle = R.cam.yaw = ax; p.dashT = 0; input.keys.clear(); AIM.fire = false;
  R.handsFree = true; PED.film = true; GV.film = [0.03, 0, 0, 0]; GV.heat = 0; scoreHush(120); stopMusic(); G.hush = true; // four bells, and then none
  const W = (lx, ly, lz, o) => { const q = pedAt(lx, lz); return o.set(q[0], y0 + ly, q[1]); };
  const out = i => 0.1 + i * 0.155, fly = 0.12, from = [0, 1.35, 3.1];
  const pose = (i, t) => { // out of your hands, once round you, then home
    const k = keys[i], a = i / 5 * TAU + t * 5.2, r = 0.25 + 1.05 * easeIO(clamp(t * 1.5, 0, 1)); k.visible = true; k.scale.setScalar(KEY_SIZE * (0.3 + 0.7 * easeIO(clamp(t * 2, 0, 1)))); k.position.set(from[0] + Math.cos(a) * r, from[1] + 0.15 + Math.sin(a * 1.3) * 0.22 + 0.35 * easeIO(t), from[2] + Math.sin(a) * r * 0.9); };
  playCine([
    { dur: 5.4, fov: 40, start: () => { sfx('charge', 0.4); }, tick: t => { for (let i = 0; i < N; i++) if (t > 0.1 + i * 0.09) { pose(i, (t - 0.1 - i * 0.09) * 1.1); at('n' + i, () => bell(MOTIF_NOTES[i] * 2, 0.22)); } },
      at: (t, pos, look) => { const k = easeIO(t); W(1.9 - k * 0.9, 1.3 + k * 0.12, -0.7 + k * 0.2, pos); W(-0.15, 1.5, 3.1, look); } },
    { dur: 10.4, fov: 48, tick: (t, dt) => {
      let home = 0;
      for (let i = 0; i < N; i++) {
        const s = PED.spots[i], q = (t - out(i)) / fly, k = keys[i];
        if (own && i === 4) { const e = easeIO(clamp((t - 0.05) / 0.4, 0, 1)); pose(4, 1 + t * 1.6); k.position.lerp(TK.a.set(0.34, 1.34, 2.72), e); k.scale.setScalar(mix(KEY_SIZE, fifthSize(0), e)); if (t > 0.3) R.heroPose = fifthArms; continue; } // the child's key goes nowhere by itself: it stays in your hands (js/fifth.js)
        if (q <= 0) { pose(i, 1 + t * 1.6); continue; }
        if (q < 1) { const e = easeIO(clamp(q, 0, 1)); if (!k.userData.go) k.userData.go = k.position.clone(); k.position.set(mix(k.userData.go.x, s[0], e), mix(k.userData.go.y, 1.62, e) + Math.sin(e * Math.PI) * 1.5, mix(k.userData.go.z, s[1], e)); const w = v.localToWorld(TK.a.copy(k.position)); sparks(w.x * PX, w.z * PX, KEY_COLORS[i], 2, w.y - y0, 0, 0, 0.3); continue; }
        k.position.set(s[0], 1.62, s[1]); if (i === 4 && !trueFifth()) { at('false', () => { sfx('impact', 0.16); falseKey(k, true); }); continue; } home++; // it lies there, and nothing rings
        at('home' + i, () => { bell(MOTIF_NOTES[i], 1); sfx('impact', 0.35); GV.shine = 1.4; shakeCamera(7); const w = v.localToWorld(TK.a.set(s[0], 0, s[1])); R.rings.push({ x: w.x * PX, y: w.z * PX, r: 0, max: 120, life: 0.8, color: KEY_COLORS[i] }); flashLight(w.x * PX, w.z * PX, KEY_COLORS[i], 6); if (AUDIO.ctx && NATURE.out) voice('sine', 46, 40, 2.6, 0.3, 0.55, 0, 0.1); });
        beams[i].material.opacity = Math.max(0.14, 1.4 - (q - 1) * 0.9);
      }
      GV.film = [0.05 + home * 0.06, 0, home, 0];
    }, at: (t, pos, look) => { const k = easeIO(t); W(1.9 - k * 0.4, 1.75 + k * 0.7, 6.3 + k * 2.6, pos); W(0.5 - k * 0.3, 1.9 + k * 2.1, -4 - k * 8, look); } },
    // The last one. Nothing falls on it, nothing sounds.
    { dur: 9.2, fov: 30, start: () => { scoreHush(120); PED.film = 'still'; if (own) { FIFTH.k = FIFTH.put = 0; fifthPlace(); R.heroPose = fifthArms; } }, tick: t => { if (own) { const e = easeIO(clamp((t - 0.3) / 0.42, 0, 1)); R.ariaAt = W(mix(-2.6, 0, e), mix(2.3, 1.78, e) + Math.sin(G.time * 1.6) * 0.02, mix(2.2, 0, e), R.ariaAt || new THREE.Vector3()); fifthKeys(); GV.film = [0.35 - 0.2 * e, 0, 4, 0]; return; } const e = easeIO(clamp((t - 0.3) / 0.42, 0, 1)); R.ariaAt = W(mix(-2.6, 0, e), mix(2.3, 1.78, e) + Math.sin(G.time * 1.6) * 0.02, mix(2.2, 0, e), R.ariaAt || new THREE.Vector3()); for (let i = 0; i < N; i++) { keys[i].position.set(PED.spots[i][0], 1.62, PED.spots[i][1]); beams[i].material.opacity = i < keysLit() ? 0.14 * (1 - 0.6 * e) : 0; } GV.film = [0.35 - 0.2 * e, 0, keysLit(), 0]; },
      at: (t, pos, look) => { const k = easeIO(t); W(1.0 - k * 0.45, 2.0 - k * 0.2, 2.9 - k * 0.5, pos); W(0, 1.45 + k * 0.08, 0, look); } },
    { dur: 1.2, fov: 34, at: (t, pos, look) => { const k = easeIO(t); W(-0.62 + k * 0.2, 1.72, 0.35 + k * 0.12, pos); W(0, 1.62, 3.1, look); } },
  ].slice(0, own ? 3 : 4), () => {
    if (own) { fifthTalks(done); return; } PED.film = false; keys.forEach((k, i) => { k.userData.go = null; k.visible = i < N; k.position.set(PED.spots[i][0], 1.62, PED.spots[i][1]); k.scale.setScalar(KEY_SIZE); beams[i].material.opacity = i < keysLit() ? 0.14 : 0; }); if (fiveKeys()) falseKey(keys[4], true);
    GV.film = [0.15, 0, keysLit(), 0]; PED.hold = true; PED.held = { world: R.world, k: 0 }; CV.cam = stonesCam; document.body.classList.add('look-out'); done();
  }, { rare: true });
}
// What she says there has a picture of its own: you, the stone that is hers, and her light on it. While she says who fell on your farm, only she is left in it; then you are beside her again.
const STONES_AT = new THREE.Vector3();
function stonesOff() { R.handsFree = false; R.ariaAt = null; PED.held = null; document.body.classList.remove('look-out'); if (CV.cam === stonesCam || CV.cam === fifthCam) { CV.cam = null; R.cam.ready = false; } }
function stonesCam(pos, look, dt) {
  const H = PED.held, d = G.dialogue; if (!PED.hold || !H || H.world !== R.world || !d && (H.gone = (H.gone || 0) + dt) > 1.5) { stonesOff(); return CAMERA_FOV; }
  const me = d ? d.lines.findIndex(l => l[1].startsWith('It is me.')) : -1, i = d ? d.i : 99, to = me < 0 ? 0 : i < me ? 0.35 * i / me : i < me + 3 && d.lines[i] && d.lines[i][0] === 'aria' ? 1 : 0.12; H.k += (to - H.k) * Math.min(1, dt * 0.55);
  const k = easeIO(clamp(H.k, 0, 1)), y0 = terrainY(PED.x, PED.z), at = (x, y, z, o) => { const q = pedAt(x, z); return o.set(q[0], y0 + y, q[1]); };
  at(mix(1.5, 1.0, k), 1.62, mix(4.95, 3.0, k), pos); at(mix(-0.42, 0.02, k), mix(1.18, 1.42, k), mix(1.2, 0, k), look); R.ariaAt = at(0, 1.78 + Math.sin(G.time * 1.6) * 0.02, 0, STONES_AT); return mix(40, 32, k);
}
// She does not let you walk back to the base for this: the Lumen comes down beside the pedestals.
function lumenSpot() {
  let best = null, bs = 1e9; for (let i = 0; i < 40; i++) for (const r of [8.5, 9.5, 11, 13]) { const a = i / 40 * TAU, x = PED.x + Math.cos(a) * r, z = PED.z + Math.sin(a) * r, ang = Math.abs(Math.atan2(Math.sin(a - 0.9), Math.cos(a - 0.9))); if (blockedAt(x * PX, z * PX, 4.7 * PX) || landD(x, z) > -4.6) continue; const s = ang * 3 + r * 0.4; if (s < bs) { bs = s; best = [x, z]; } }
  return best || [PED.x + 8, PED.z + 7];
}
const lumenWaits = id => id === 'pyra' && G.prog && G.prog.story && G.prog.story.step === STEP.circle;
function moveLumen() { const s = lumenSpot(), o = outpostOf('pyra'); SHIP_OFFSET.x = s[0] * PX - o.cx; SHIP_OFFSET.y = s[1] * PX - o.cy; if (R.ship) { R.world.remove(R.ship); freeMade(R.ship); R.ship = null; R.shipKey = ''; } }
function lumenComes() {
  PED.hold = false; stonesOff(); GV.film = null; G.hush = false; scoreRelease(); moveLumen(); G.landT = 5.4; const s = shipPos(), sx = s.x / PX, sz = s.y / PX, y = terrainY(sx, sz), p = G.player, px = p.x / PX, pz = p.y / PX, c = clearView(sx, sz), a = c.view, r = Math.min(c.far, 13.5);
  playCine([{ dur: 5.4, fov: 52, start: () => sfx('lift', 0.5), at: (t, pos, look) => { const k = easeIO(t); pos.set(sx + Math.cos(a + k * 0.12) * (r - k), y + 1.5, sz + Math.sin(a + k * 0.12) * (r - k)); look.set(sx, y + 2 + (R.shipFall || 0) * 0.7, sz); } }], () => {
    G.landT = 0; R.shipFall = 0; R.cam.ready = false; p.angle = R.cam.yaw = Math.atan2(sz - pz, sx - px); toast(fillName(`Go aboard, {name}. ${K('e')} at the Lumen.`), CHARACTERS.aria.color, 6000); saveGame();
  }, { rare: true });
}

// ---------- The last flight ----------

// Each age as you fly over it: the shape of its land, its colours, its light. sun: from where, and what colour.
const AGES = {
  pyra: { top: '#2a1a26', hor: '#d0643a', sun: '#ffb27a', dir: [-0.5, 0.2, 0.8], low: '#140c0e', mid: '#2e1c1a', high: '#5a4038', amp: 74, freq: 0.0052, ridge: 1, dune: 0, sea: 0.1, water: '#ff5a14', lava: 1, lights: 0, stars: 0.4, fog: 0.0013 },
  verdant: { top: '#146078', hor: '#b4cba0', sun: '#ffe0a0', dir: [0.5, 0.3, 0.8], low: '#1c4a20', mid: '#2f7030', high: '#79a840', amp: 52, freq: 0.0062, ridge: 0.15, dune: 0, sea: 0.34, water: '#2c7a7a', lava: 0, lights: 0, stars: 0.15, fog: 0.0008, leaf: 0.35 },
  kesh: { top: '#2a6ca0', hor: '#ffb878', sun: '#ffcb8a', dir: [-0.35, 0.24, 0.9], low: '#a86a3a', mid: '#d89a5a', high: '#f0c486', amp: 34, freq: 0.0046, ridge: 0, dune: 1, sea: 0, water: '#3a8a9a', lava: 0, lights: 0, stars: 0.2, fog: 0.0007 },
  nocturne: { top: '#0a0618', hor: '#54408c', sun: '#c4b2ff', dir: [0.4, 0.5, 0.76], low: '#130f22', mid: '#221b38', high: '#3c3260', amp: 50, freq: 0.0064, ridge: 0.5, dune: 0, sea: 0.2, water: '#1a1638', lava: 0, lights: 1, stars: 1, fog: 0.0010 },
  glacius: { top: '#18387e', hor: '#a8c0e6', sun: '#ffc094', dir: [-0.6, 0.18, 0.78], low: '#8fb2d4', mid: '#d4e4f2', high: '#ffffff', amp: 82, freq: 0.0050, ridge: 0.9, dune: 0, sea: 0.22, water: '#6fb4d8', lava: 0, lights: 0.25, stars: 0.4, fog: 0.0007 },
  haven: { top: '#120a30', hor: '#5c3f72', sun: '#c8b8ff', dir: [0.5, 0.5, -0.6], low: '#2c5a3c', mid: '#3c7044', high: '#62905a', amp: 34, freq: 0.0050, ridge: 0.1, dune: 0, sea: 0.12, water: '#2a2450', lava: 0, lights: 0, stars: 1.2, fog: 0.0009 }, // the evening of the first film
};
const LAND_Y = -58, LAND_BEND = 2600; // the ground lies this far below the ship and curves away with distance

const AGE_HGT = `uniform vec2 off; uniform vec4 shp; uniform float dune, leaf; uniform vec4 flat0; ${HZ_NOISE}
  const mat2 RO = mat2(0.8, 0.6, -0.6, 0.8);
  float fb(vec2 p) { float s = n2(p) * 0.5; p = RO * p * 2.03 + 7.1; s += n2(p) * 0.26; p = RO * p * 2.03 + 3.7; s += n2(p) * 0.14; p = RO * p * 2.03 + 1.9; return s + n2(p) * 0.07; }
  float hgt(vec2 w) { vec2 q = w * shp.y; float n = fb(q), r = 1.0 - abs(2.0 * fb(q * 0.8 + 9.0) - 1.0); r = pow(clamp(r, 0.0, 1.0), 2.6);
    float d = pow(0.5 + 0.5 * sin(q.y * 9.0 + q.x * 3.0 + 5.0 * n2(q * 1.3)), 1.8);
    float h = mix(n, r, shp.z); h = mix(h, h * 0.6 + d * 0.4, dune); h = max(h - shp.w, 0.0) * shp.x; float near = 1.0 - smoothstep(0.55, 1.0, length(w - flat0.xy) / flat0.z);
    return mix(h * (0.22 + 0.95 * smoothstep(24.0, 210.0, abs(w.x))), flat0.w + n2(w * 0.05) * 0.5, near) + leaf * step(0.4, h) * (1.0 - near) * (3.4 * n2(w * 0.11) + 1.6 * n2(w * 0.31)); }`;
function makeAgeLand() {
  const nx = 100, nz = 150, g = new THREE.PlaneGeometry(1900, 1700, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, 760), P = g.attributes.position; // finer near the ship
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 950, z = (P.getZ(i) + 90) / 1700; P.setX(i, 950 * Math.sign(x) * Math.pow(Math.abs(x), 1.6)); P.setZ(i, -90 + 1700 * Math.pow(clamp(z, 0, 1), 1.45)); }
  const u = { T: SC_TIME, off: { value: new THREE.Vector2() }, shp: { value: new THREE.Vector4() }, dune: { value: 0 }, leaf: { value: 0 }, flat0: { value: new THREE.Vector4(0, -1e6, 1, 0) }, lava: { value: 0 }, lights: { value: 0 }, fog: { value: 0.001 }, sunD: { value: new THREE.Vector3() }, day: { value: 1 }, town: { value: new THREE.Vector3(0, 1e6, 0) } };
  for (const k of ['top', 'hor', 'sun', 'low', 'mid', 'high', 'water']) u[k] = { value: new THREE.Color() };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, extensions: { derivatives: true },
    vertexShader: AGE_HGT + ` varying vec2 vW; varying vec3 vR; void main() { vec3 p = position; vW = vec2(p.x, p.z) + off; p.y = hgt(vW) + ${LAND_Y.toFixed(1)} - (p.x * p.x * 0.35 + p.z * p.z) / ${(LAND_BEND * 2).toFixed(1)}; vR = p - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float T, lava, lights, fog, day; uniform vec3 sunD, top, hor, sun, low, mid, high, water, town; varying vec2 vW; varying vec3 vR; ${AGE_HGT}
      void main() {
        float dist = length(vR), e = 1.2 + dist * 0.006, h = hgt(vW); vec3 v = vR / dist;
        vec3 n = normalize(vec3(h - hgt(vW + vec2(e, 0.0)), e, h - hgt(vW + vec2(0.0, e))));
        float g = n2(RO * vW * 0.35) * 0.55 + n2(RO * RO * vW * 1.1) * 0.45 * smoothstep(420.0, 60.0, dist), k = h / shp.x;
        n = normalize(n + vec3(g - 0.5, 0.0, n2(vW * 0.35 + 40.0) - 0.5) * 0.5 * smoothstep(900.0, 80.0, dist));
        vec3 c = mix(low, mid, smoothstep(0.0, 0.22, k + (g - 0.5) * 0.16)); c = mix(c, high, smoothstep(0.24, 0.62, k + (g - 0.5) * 0.25) * smoothstep(0.35, 0.8, n.y)); c *= 0.72 + 0.56 * g;
        float dl = max(dot(n, sunD), 0.0); vec3 L = c * (sun * dl * 1.9 + mix(hor, top, 0.45) * (0.35 + 0.35 * n.y) + 0.04) * day;
        float wet = smoothstep(0.35, 0.05, h);
        vec3 r = reflect(v, normalize(vec3((n2(vW * 0.22 + T * 0.4) - 0.5) * 0.12, 1.0, (n2(vW * 0.2 - T * 0.3) - 0.5) * 0.12)));
        vec3 W = mix(water * 0.55, mix(hor, top, clamp(r.y * 1.6, 0.0, 1.0)), 0.3 + 0.6 * pow(1.0 - max(-v.y, 0.0), 3.0)) * day + sun * pow(max(dot(r, sunD), 0.0), 220.0) * 3.0;
        float crust = smoothstep(0.42, 0.62, n2(vW * 0.09 + vec2(T * 0.05, 0.0)) * 0.6 + n2(vW * 0.31) * 0.4); W = mix(W, water * (2.6 - 2.3 * crust) + vec3(0.02), lava);
        L = mix(L, W, wet);
        float vein = smoothstep(0.045, 0.0, abs(n2(vW * 0.035) - 0.5)) * smoothstep(0.5, 0.0, k); L += water * vein * lava * 1.8;
        // Lanterns and windows: a few fields of small warm lights, thicker near a town.
        vec2 cell = floor(vW / 9.0), f = fract(vW / 9.0) - 0.5 - (vec2(h1(cell), h1(cell + 5.0)) - 0.5) * 0.5; float near = exp(-pow(length(vW - town.xy) / max(town.z, 1.0), 2.0));
        float on = step(1.0 - 0.055 * lights * smoothstep(0.45, 0.7, n2(cell * 0.09)) - 0.5 * near, h1(cell + 11.0)) * (1.0 - wet);
        L += vec3(1.0, 0.66, 0.3) * on * exp(-dot(f, f) * (60.0 + 6000.0 / (dist * 0.2 + 20.0))) * (2.4 + sin(T * 3.0 + h1(cell) * 40.0) * 0.4);
        float fg = 1.0 - exp(-dist * fog * (1.0 + 0.8 * exp(-max(h, 0.0) * 0.05))); vec3 air = mix(hor, top, clamp(v.y * 2.0 + 0.1, 0.0, 1.0)) + sun * 0.5 * pow(max(dot(v, sunD), 0.0), 9.0);
        gl_FragColor = vec4(mix(L, air, clamp(fg, 0.0, 1.0)), 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = -1; return m;
}
// The sky over it, with every star drawing its circle round the point you are flying to.
function makeAgeSky(u2) {
  const u = Object.assign({ stars: { value: 1 }, spin: { value: 1 }, k: { value: 1 }, turn: { value: 0 } }, u2);
  const m = new THREE.Mesh(new THREE.SphereGeometry(2700, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: u,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float T, stars, spin, k, turn, day; uniform vec3 top, hor, sun, sunD; varying vec3 vD; ${HZ_NOISE}
      float arcs(float r, float a, float n) { float q = r * n, id = floor(q), f = fract(q) - 0.5, h = h1(vec2(id, n)), len = mix(0.004, 0.10 + 0.4 * h, spin), many = 2.0 + floor(h * 5.0); float s = fract(a / 6.2831853 * many + h * 7.0 + turn * (0.6 + 0.4 * h)); return smoothstep(0.0, 0.004, s) * (1.0 - smoothstep(len * 0.5, len + 0.004, s)) * smoothstep(0.5, 0.05, abs(f)) * step(0.3, h1(vec2(id * 1.7, n * 2.0))); }
      void main() {
        vec3 d = normalize(vD); vec3 P = normalize(vec3(0.0, 0.36, 1.0)), X = normalize(cross(vec3(0.0, 1.0, 0.0), P)), Y = cross(P, X); float r = acos(clamp(dot(d, P), -1.0, 1.0)), a = atan(dot(d, Y), dot(d, X));
        float s = arcs(r, a, 42.0) + arcs(r, a, 97.0) * 0.6; vec3 sc = mix(vec3(0.62, 0.85, 1.0), vec3(1.0, 0.86, 0.62), h1(vec2(floor(r * 42.0), 3.0)));
        vec3 c = mix(hor, top, smoothstep(-0.05, 0.36, d.y)) * day; float su = max(dot(d, sunD), 0.0); c += sun * (pow(su, 1400.0) * 9.0 + pow(su, 60.0) * 0.5 + pow(su, 7.0) * 0.16) * day;
        float cl = smoothstep(0.5, 0.85, n2(vec2(d.x / (abs(d.y) + 0.12), d.z / (abs(d.y) + 0.12)) * 1.6 + T * 0.02) * 0.6 + n2(vec2(d.x, d.z) / (abs(d.y) + 0.12) * 4.0) * 0.4); c = mix(c, mix(hor, vec3(1.0), 0.35) * day, cl * 0.4 * smoothstep(0.0, 0.2, d.y));
        c += sc * s * (0.12 * stars + 0.95 * spin * (0.4 + 0.6 * stars)) * smoothstep(-0.02, 0.25, d.y);
        gl_FragColor = vec4(c, k);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = -4; return m;
}
// One thing to see on the way over: what each age is building, or guarding.
function ageMark(id) {
  const g = new THREE.Group(), rnd = seededRandom(id.length * 7 + 1); let o0 = null;
  const add = (geometry, material, x, y, z, ry = 0) => { o0 = o0 || [x, y, z]; const m = new THREE.Mesh(geometry, material); m.position.set(x - o0[0], y - o0[1], z - o0[2]); m.rotation.y = ry; m.frustumCulled = false; g.add(m); return m; };
  if (id === 'pyra') { LANDMARKS.volcano(add, rnd); g.position.set(-190, 34, 0); }
  if (id === 'kesh') { LANDMARKS.pyramid(add, rnd); g.position.set(120, -4, 0); g.rotation.y = 0.5; }
  if (id === 'nocturne') { LANDMARKS.citadel(add, rnd); g.position.set(-130, -4, 0); }
  if (id === 'haven') havenBelow(g, rnd);
  if (id === 'verdant') { // a hill with a face, scaffolds, and a nose that is too big
    const st = [], wood = [], S = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, k = 0.1) => st.push(placed(sculpt(new THREE.BoxGeometry(w, h, d, 5, 5, 4), k, 0.35, x + y), x, y, z, rx, ry, rz));
    st.push(placed(sculpt(new THREE.SphereGeometry(1, 28, 20), 0.12, 2.2, 4), 0, 4, 0, 0, 0, 0, 62, 20, 44), placed(sculpt(new THREE.SphereGeometry(1, 26, 22), 0.03, 3, 2), 0, 46, 0, 0, 0, 0, 20, 29, 21));
    S(0, 58, 16.5, 34, 5, 9, -0.12); S(0, 42.5, 25, 13, 22, 17, -0.42); S(0, 34.5, 31, 19, 8, 11); S(0, 25.6, 18, 17, 3.2, 6); S(0, 21.6, 17.2, 15, 3, 6); S(0, 14, 12, 18, 7, 12); S(-20.5, 43, 0, 4, 15, 8, 0, 0.3); S(20.5, 43, 0, 4, 15, 8, 0, -0.3);
    add(mergeAll(st), scanMaterial('#b4ac8c', 'plaster', 14, { roughness: 0.95 }), 0, 0, 0);
    const eyes = [placed(new THREE.SphereGeometry(4.2, 14, 10), -8.6, 50.4, 16.4, 0, 0, 0, 1.25, 0.62, 0.6), placed(new THREE.SphereGeometry(4.2, 14, 10), 8.6, 50.4, 16.4, 0, 0, 0, 1.25, 0.62, 0.6)]; add(mergeAll(eyes), mat('#24261c', { rough: 1 }), 0, 0, 0);
    for (const x of [-27, -18, 18, 27]) for (const z of [18, 26]) wood.push(placed(new THREE.CylinderGeometry(0.5, 0.6, 58, 5), x, 29, z)); for (let y = 10; y < 58; y += 9.5) for (const s of [-1, 1]) wood.push(placed(new THREE.BoxGeometry(11, 0.7, 10), s * 22.5, y, 22)); for (let i = 0; i < 6; i++) wood.push(placed(new THREE.BoxGeometry(0.5, 13, 0.5), (i % 2 ? 1 : -1) * 22, 14 + i * 8, 27, 0, 0, i % 4 < 2 ? 0.8 : -0.8));
    add(mergeAll(wood), mat('#6a4a2c', { rough: 0.95 }), 0, 0, 0);
    for (let i = 0; i < 10; i++) glow('#ffb050', 5 + rnd() * 3, (i % 2 ? 1 : -1) * (18 + rnd() * 9), 11 + Math.floor(i / 2) * 9.5, 27, g, 0.9);
    g.position.set(88, -4, 0); g.rotation.y = Math.PI + 0.5; g.scale.setScalar(1.35);
  }
  if (id === 'glacius') { // the domes, warm inside, and the lake
    const gl = [], rim = [], tw = [], win = []; for (const [x, z, r] of [[0, 0, 30], [48, 22, 19], [-42, 26, 21], [18, 48, 14]]) { gl.push(placed(new THREE.SphereGeometry(r, 26, 12, 0, TAU, 0, Math.PI / 2), x, 0, z)); rim.push(placed(new THREE.TorusGeometry(r, 0.9, 6, 48), x, 0.4, z, Math.PI / 2)); for (let i = 0; i < 6; i++) rim.push(placed(new THREE.TorusGeometry(r, 0.25, 4, 24, Math.PI), x, 0, z, 0, i / 6 * Math.PI)); for (let i = 0; i < 12; i++) { const a = rnd() * TAU, d = rnd() * r * 0.72, h = r * (0.18 + rnd() * 0.5) * (1 - d / r * 0.6); tw.push(placed(new THREE.BoxGeometry(2.6 + rnd() * 2, h, 2.6 + rnd() * 2), x + Math.cos(a) * d, h / 2, z + Math.sin(a) * d, 0, rnd())); for (let k = 2; k < h; k += 2.6) if (rnd() < 0.75) win.push(placed(new THREE.BoxGeometry(3.4, 0.9, 3.4), x + Math.cos(a) * d, k, z + Math.sin(a) * d, 0, rnd())); } }
    add(mergeAll(tw), mat('#4a5a70', { rough: 0.6 }), 0, 0, 0); add(mergeAll(win), neon('#ffbe6a'), 0, 0, 0); add(mergeAll(rim), metalMat('#c8d8e4', 0.3), 0, 0, 0);
    add(mergeAll(gl), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0); for (const [x, z, r] of [[0, 0, 80], [48, 22, 48], [-42, 26, 52]]) glow('#ffb45a', r, x, 10, z, g, 0.5);
    g.position.set(110, 0, 0);
  }
  g.visible = false; return g;
}

// Haven from above, on the night the story began: the same houses as down there, the fields, the path with its lamps, and one small light on it.
function havenBelow(g, rnd) {
  const lamp = [], head = [], crop = [], path = [], H = homeOf('haven'), town = new THREE.Group(), sc = buildSculpt('hub_haven'), skin = sculptMaterial(sc.def.hide);
  const pool = (x, z, size, k = 0.5, c = '#ff9a3c') => { const m = new THREE.Mesh(geo('pool', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), geoPool(c, k)); m.position.set(x, 0.35, z); m.scale.setScalar(size); m.frustumCulled = false; town.add(m); };
  for (const [x, z, s, a] of [[H.hub[0], H.hub[1], 1, H.hub[2]], ...H.houses, [15, 7, 0.6, 2.4], [-19, 9, 0.55, 2]]) {
    const m = new THREE.Mesh(sc.geometry, skin); m.scale.setScalar(4 * s); m.position.set(x, 0, z); m.rotation.y = a; m.frustumCulled = false; dressHub(m, 'haven'); m.traverse(o => { o.layers.set(0); o.frustumCulled = false; }); town.add(m);
    pool(x, z, 26 * s, 0.75); glow('#ffb45a', 9 * s, x, 2.2, z + 3.4 * s, town, 0.8);
  }
  const lampAt = (x, z) => { lamp.push(placed(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 5), x, 1.1, z)); head.push(placed(new THREE.BoxGeometry(0.34, 0.34, 0.34), x, 2.3, z)); glow('#ffcf8a', 3.4, x, 2.2, z, town, 0.95); pool(x, z, 9, 0.6, '#ffb060'); };
  let px = 0, pz = 3, yx = 0, yz = 0; for (let i = 0; i < 26; i++) { const a = Math.sin(i * 0.36) * 0.55, nx = px - Math.sin(a) * 2, nz = pz + Math.cos(a) * 1.9; path.push(placed(new THREE.BoxGeometry(1.5, 0.12, 2.5), (px + nx) / 2, 0.1, (pz + nz) / 2, 0, -a)); if (i % 5 === 1) lampAt(nx + (i % 2 ? 1.4 : -1.4), nz); px = nx; pz = nz; if (i === 12) { yx = nx; yz = nz; } }
  for (const [ox, oz, ry] of [[25, -8, 0.3], [27, 12, 0.3], [-29, -8, -0.2]]) for (let i = 0; i < 11; i++) for (let j = 0; j < 14; j++) if (rnd() < 0.93) { const u = (j - 6.5) * 1.05, v = (i - 5) * 1.25, q = 0.42 + rnd() * 0.22; crop.push(placed(new THREE.IcosahedronGeometry(1, 0), ox + u * Math.cos(ry) + v * Math.sin(ry), 0.2, oz - u * Math.sin(ry) + v * Math.cos(ry), rnd(), rnd() * 6, 0, 0.55, q, 0.42)); }
  const land = (l, m) => { const o = new THREE.Mesh(mergeAll(l), m); o.frustumCulled = false; town.add(o); }; land(lamp, mat('#3a3028', { rough: 0.8 })); land(head, neon('#ffd89a')); land(crop, mat('#4c6a34', { rough: 1 })); land(path, mat('#7d7a62', { rough: 1 }));
  // and there, on the path, somebody with a spear
  mesh(new THREE.CapsuleGeometry(0.24, 1.1, 4, 8), mat('#5a7ab8', { rough: 0.8 }), yx, 0.95, yz, town); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 5), mat('#e8d4a8'), yx + 0.42, 1.45, yz, town); pool(yx, yz, 11, 0.9, '#ffe0b0'); town.userData.you = glow('#fff0c8', 6, yx, 1.6, yz, town, 0.95);
  town.scale.setScalar(3.1); town.position.y = 0.3; town.rotation.y = Math.PI; g.add(town); g.userData.town = town;
  const r = new THREE.Group(); LANDMARKS.ring((q, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(q, m); o.rotation.y = ry; o.frustumCulled = false; r.add(o); return o; }, rnd); r.position.set(300, 10, 560); r.rotation.set(0.1, 0.5, 0.06); r.scale.setScalar(1.7); g.add(r);
  g.position.set(40, 0, 0);
}
const POOL_MATS = {};
function geoPool(c, k) { return POOL_MATS[c + k] || (POOL_MATS[c + k] = new THREE.MeshBasicMaterial({ map: glowTexture(), color: c, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); }

// Real trees over the land of an age. They stand still in the world and the shader puts them on the same ground the land shader draws.
const AGE_TREES = { verdant: ['verdant_trees', { a: 520, b: 460, c: 520 }, 2.1], haven: ['haven_trees', { a: 300, b: 320, c: 280 }, 2.8], glacius: ['pines', { a: 280, b: 280, c: 160 }, 2.2] };
function ageForest(id, u) {
  const [key, shapes, size] = AGE_TREES[id], lib = TREE_LIB[key], set = TREE_SETS.find(s => s.glb === key); if (!lib) return null;
  const m = treeMaterial(lib.material.clone(), set.cold, set.tone), f = m.onBeforeCompile, g = new THREE.Group(), rnd = seededRandom(id.length * 13 + 5), A = AGES[id], q = new THREE.Matrix4();
  const lit = { uLeafNear: { value: 0.01 }, uLeafSky: { value: new THREE.Color(A.hor).multiplyScalar(id === 'haven' ? 0.1 : 0.3) }, uLeafSun: { value: new THREE.Color(A.sun).multiplyScalar(id === 'haven' ? 0.1 : 0.5) }, uLeafDir: { value: new THREE.Vector3(...A.dir).normalize() } };
  m.onBeforeCompile = (sh, r) => {
    f(sh, r); Object.assign(sh.uniforms, lit, { off: u.off, shp: u.shp, dune: u.dune, leaf: u.leaf, flat0: u.flat0, ageFog: u.fog, ageDay: u.day, ageHor: u.hor });
    sh.vertexShader = AGE_HGT + sh.vertexShader.replace('#include <project_vertex>', `vec2 tp = instanceMatrix[3].xz; float zz = mod(tp.y - off.y, 1400.0) - 70.0; vec2 ww = vec2(tp.x, zz + off.y); float hh = hgt(ww);
      float grow = smoothstep(0.9, 1.6, hh) * step(0.36, n2(ww * 0.011 + 3.0)) * step(flat0.z * 0.5, length(ww - flat0.xy)); if (length(ww - flat0.xy) < flat0.z) grow *= step(0.45, n2(ww * 0.05));
      vec4 tq = instanceMatrix * vec4(transformed * grow, 1.0); tq.y += hh - 0.4 + ${LAND_Y.toFixed(1)} - (tp.x * tp.x * 0.35 + zz * zz) / ${(LAND_BEND * 2).toFixed(1)}; tq.z += zz - tp.y; vec4 mvPosition = modelViewMatrix * tq; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'uniform float ageFog, ageDay; uniform vec3 ageHor;\n' + sh.fragmentShader.replace('#include <output_fragment>', `outgoingLight = mix(outgoingLight * mix(0.35, 1.0, ageDay), ageHor * ageDay, 1.0 - exp(-length(vViewPosition) * ageFog * 1.4));
      #include <output_fragment>`);
  };
  m.customProgramCacheKey = () => 'agetree' + key;
  for (const k in shapes) {
    const im = new THREE.InstancedMesh(lib[`${set.name}_${k}_1`], m, shapes[k]); im.frustumCulled = false;
    for (let i = 0; i < shapes[k]; i++) { const s = size * (0.7 + rnd() * 0.7); im.setMatrixAt(i, q.makeRotationY(rnd() * TAU).scale(new THREE.Vector3(s, s, s)).setPosition((rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), 1.5) * 560, 0, rnd() * 1400)); }
    g.add(im);
  }
  g.visible = false; return g;
}
// The great planet over Haven, as you have seen it every evening.
function havenMoon() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: SC_TIME }, vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float T; varying vec3 vN, vV; ${HZ_NOISE} void main() { vec3 A = normalize(vec3(0.34, 0.92, 0.1)); float lat = dot(vN, A), w = n2(vec2(atan(vN.x, vN.z) * 3.0, lat * 9.0)); float b = n2(vec2(lat * 11.0 + w * 1.3, 2.0)) * 0.6 + n2(vec2(lat * 27.0 + w * 1.6, 9.0)) * 0.4;
      vec3 c = mix(vec3(0.42, 0.16, 0.30), vec3(0.92, 0.58, 0.46), smoothstep(0.25, 0.75, b)); float lit = smoothstep(-0.2, 0.9, dot(vN, normalize(vec3(0.75, 0.35, -0.55)))), e = max(dot(vN, vV), 0.0); c = c * (0.05 + 0.8 * lit) + vec3(0.7, 0.4, 0.5) * pow(1.0 - e, 3.0) * lit * 0.5;
      gl_FragColor = vec4(c, smoothstep(0.0, 0.12, e));
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }));
  m.scale.setScalar(360); m.position.set(-430, 230, 1700); m.renderOrder = -3; m.frustumCulled = false; m.visible = false; return m;
}

function lastLegs() {
  const home = seraHome(), lost = seraLost();
  return [
    { k: 'launch', age: 'pyra', radio: [['aria', 'Hold on, {name}. Nine thousand years, the other way.'], ['ilse', 'All colonies: stop what you are doing and look up. You will want to tell your children.'], home ? ['magpie', 'This is as far as wings go, wingmate. Bring soup.'] : lost ? ['aria', 'I am leaving her channel open. Just in case.'] : null].filter(Boolean) },
    trueFifth() ? { k: 'age', age: 'pyra', key: 4, out: 1, radio: [FIFTH_SAYS.pyra] } : // js/fifth.js
    fiveKeys() ? { k: 'age', age: 'pyra', key: 4, radio: [['aria', 'The fifth I leave here. He will find it. He always does. He needs something to hold.']] }
      : { k: 'age', age: 'pyra', radio: [['aria', 'Nothing to put down here. The fifth I threw furthest of all, the first time. Out of the circle. To somebody who looks after things.']] },
    { k: 'break', age: 'pyra', radio: [['', 1.9], ['aria', 'That was my hull. It has a long way to fall. Do not worry. It lands on a nice hill and waits for a colony.']] },
    { k: 'age', age: 'verdant', key: 1, beat: FINALE.home, radio: [lost ? ['aria', 'The second. I am looking down, this time. And there: that is your face they are carving.'] : ['aria', 'The second. I am looking down, this time. And there: that is your face they are carving. They have made your nose too big.'], ...(lost ? [['', 1.2], ['magpie', '...{name}? Is that you up there? Look how many there are now.'], ['aria', '... Whole hills of them.']] : [])] },
    { k: 'age', age: 'kesh', key: 2, beat: FINALE.home + 16, radio: [['aria', 'The third. They will build nine hundred steps for this. Wave at the masons.'], ['zara', 'I saw that, my dear. I will be selling pictures of it for four thousand years.']] },
    hillLeg(), // js/hill.js
    { k: 'age', age: 'glacius', key: 0, beat: FINALE.home + 48, radio: [['aria', 'Too far. I always overshoot. The first key, into the lake. Be nice to the Colossus. It gets lonely.'], ['brann', 'Unidentified light, this is Glacius Sec... no. Never mind. Hello, friend.']] },
    { k: 'home', age: 'haven', radio: [['', 5.5], ['aria', 'There is the farm. There is the path. And there, with the spear. Do you see?'], ['', 2.6], ['aria', 'You looked up. You look up every time. I never get used to it.'], ...(trueFifth() ? [['', 0.8]] : [['', 1.8], ['aria', 'This is your stop, {name}. Yours is the morning after. Mine is this one.']])] },
  ];
}
const LAST_FLIGHT = { id: 'circle', planet: 'haven', title: 'The Circle', pay: 0, missed: '' };
const lastFlightNow = to => (G.prog.story.step === STEP.circle || !!G.told) && to.id === 'haven'; // G.told: js/fifth.js
const AGE_SECS = 14.55; // four bars of the finale: every age gets one phrase of the tune

function openLastFlight(F) {
  if (trueFifth()) windowSoon(); /* js/fifth.js */ F.last = true; F.rocks = []; F.rockMesh.count = 0; F.rockMesh.visible = false; for (const r of F.rings) F.rel.remove(r); F.rings = []; F.planet.visible = false; F.planet.scale.setScalar(0.001);
  for (const a of F.allies) F.rel.remove(a.m); F.allies = [];
  const L = F.ageLand = makeAgeLand(), S = F.ageSky = makeAgeSky(L.material.uniforms); L.visible = S.visible = false; F.rel.add(L, S);
  F.hemi = F.scene.children.find(o => o.isHemisphereLight); F.fill = F.scene.children.filter(o => o.isDirectionalLight)[1];
  F.marks = {}; for (const id in AGES) { F.marks[id] = ageMark(id); F.rel.add(F.marks[id]); }
  F.woods = {}; for (const id in AGE_TREES) { const w = ageForest(id, L.material.uniforms); if (w) { F.woods[id] = w; F.rel.add(w); } }
  F.moon = havenMoon(); F.rel.add(F.moon);
  F.gate = makeGate(34); F.gate.visible = false; F.rel.add(F.gate); setGate(F.gate, 1, 0, 4);
  F.keys = KEY_COLORS.map(c => { const k = makeStarKey(c); k.visible = false; k.scale.setScalar(3); F.rel.add(k); return k; });
  F.cracks = []; F.scroll = 0; F.ageT = 0; F.white = 0; F.shell = 0;
  $('flight-hud').classList.add('last');
  F.trail = glow('#8fe0ff', 1, 0, 0, 0, F.ship, 0);
}
// Light goes up, one age becomes another, light goes down.
function enterAge(F, id, L) {
  const A = AGES[id], u = F.ageLand.material.uniforms; for (const k of ['top', 'hor', 'sun', 'low', 'mid', 'high', 'water']) u[k].value.set(A[k]);
  u.shp.value.set(A.amp, A.freq, A.ridge, A.sea); u.dune.value = A.dune; u.leaf.value = A.leaf || 0; u.lava.value = A.lava; u.lights.value = A.lights; u.fog.value = A.fog; u.town.value.set(0, 1e6, 0);
  F.ageSky.material.uniforms.stars.value = A.stars; F.age = id; F.ageT = 0; F.scroll = PLANETS.findIndex(p => p.id === id) * 5000 + 300; F.ageLand.visible = F.ageSky.visible = true; F.home.visible = F.air.visible = false;
  for (const k in F.marks) F.marks[k].visible = k === id; for (const k in F.woods) F.woods[k].visible = k === id; F.moon.visible = id === 'haven'; F.markZ = id === 'haven' ? 820 : 860;
  F.hemi.color.set(A.hor).lerp(FC.set(A.top), 0.35); F.hemi.groundColor.set(A.mid); F.sun.color.set(A.sun); F.sun.intensity = id === 'haven' || id === 'nocturne' ? 1.3 : 3;
  for (const c of F.cracks) F.rel.remove(c.g); F.cracks = [];
  const n = L.k === 'age' ? Math.max(2, crackWidth(id)) : 0; // storyCracks is over by now, but every age had at least two
  for (let i = 0; i < n; i++) { const g = new THREE.Group(), col = i % 2 ? '#b4ffe0' : '#ffc0d0'; g.add(new THREE.Mesh(geo('age-ring', () => new THREE.TorusGeometry(5.6, 0.1, 8, 72)), new THREE.MeshBasicMaterial({ color: col, fog: false }))); glow(col, 17, 0, 0, 0, g, 0.35); g.position.set(Math.sin(i * 2.4 + 0.6) * 7, Math.cos(i * 1.9) * 4, 430 + i * 300); F.rel.add(g); F.cracks.push({ g, i }); }
}
function ageFlash(F, k = 1) { F.white = Math.max(F.white, 1.15 * k); F.shake = Math.max(F.shake, 1.1 * k); sfx('warp', 0.5 * k); sfx('boom', 0.4 * k); if (AUDIO.ctx && NATURE.out) hiss(2.6, 0.5 * k, 'bandpass', 2400, 300, 0, 0, 0.6); }

const SHIP_LIGHT = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { T: SC_TIME }, vertexShader: '#include <skinning_pars_vertex>\n#include <morphtarget_pars_vertex>\nvarying vec3 vN, vV, vP; void main() { vec3 transformed = position, objectNormal = normal;\n#include <morphnormal_vertex>\n#include <morphtarget_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n vP = transformed; vN = normalMatrix * objectNormal; vec4 m = modelViewMatrix * vec4(transformed, 1.0); vV = -m.xyz; gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform float T; varying vec3 vN, vV, vP; ' + HZ_NOISE + ' void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5), s = n2(vec2(vP.x * 4.0 + vP.y * 7.0, vP.z * 1.2 + T * 4.0)), v = smoothstep(0.62, 0.9, n2(vec2(vP.x * 9.0 + vP.y * 5.0, vP.z * 0.7 + T * 2.2))); vec3 c = mix(vec3(0.03, 0.26, 0.58), vec3(0.45, 0.88, 1.0), clamp(f * 1.25 + s * 0.25, 0.0, 1.0)) + vec3(0.7, 0.9, 1.0) * v * 0.7 + vec3(0.35) * pow(f, 3.0); gl_FragColor = vec4(c, 0.62 + 0.38 * clamp(f + v, 0.0, 1.0));\n#include <encodings_fragment>\n}' });
// The dark half goes home the long way. What is left of the ship is light.
function breakHull(F) {
  const hull = F.hull = shipBody(F.model) ? brokenShip() : F.model.clone(true), dark = scanMaterial('#8a7a68', 'paint', 2, { roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide });
  if (!shipBody(F.model)) hull.traverse(o => { if (o.isSprite) o.visible = false; else if (o.isMesh) { if (o.material.isShaderMaterial) o.visible = false; else o.material = dark; } });
  hull.position.set(F.x, F.y, 0); hull.rotation.copy(F.ship.rotation); F.rel.add(hull); F.hullT = 0;
  const m = F.shellMat = SHIP_LIGHT(); m.userData.glow = true; F.model.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) o.material = m; }); if (shipBody(F.model)) shipBody(F.model).look('plain');
  F.halo = [glow('#dff6ff', 9, 0, 0.1, 0.2, F.ship, 0.55), glow('#5fd8ff', 24, 0, 0, -1, F.ship, 0.4)];
  ageFlash(F, 0.9); sfx('impact', 0.9); for (let i = 0; i < 3; i++) flightBoom(F, F.x + rand(-2, 2), F.y - 0.6, rand(-3, 3), 0.8);
}

function stepLastFlight(F, dt) {
  const L = F.plan[F.stage], u = F.ageLand.material.uniforms, S = F.ageSky.material.uniforms, mv = F.speed * dt; F.ageT += dt; F.planet.visible = false; F.air2.visible = false; F.markZ -= mv; F.scroll += mv;
  if (L.k === 'launch') { // up through the smoke of Pyra, and there it stands
    F.home.visible = false; F.air.visible = false; if (!F.ageLand.visible) { enterAge(F, 'pyra', { k: 'break' }); F.marks.pyra.visible = false; }
    const g = F.gate; g.visible = true; if (F.gateZ === undefined) F.gateZ = 1500;
    if (F.st > 11 && !radioBusy(F) || F.st > 34) F.goT = (F.goT || 0) + dt;
    if (F.goT > 0 && !F.rush) { F.rush = true; sfx('charge'); scoreSwell(0.85, { cut: true, hush: 0 }); }
    F.gateZ += ((F.goT ? -260 : 300 + 60 * Math.sin(F.t * 0.2)) - F.gateZ) * Math.min(1, dt * (F.goT ? 0.55 + F.goT * 0.9 : 0.33));
    g.scale.setScalar(2.4); g.position.set(0, mix(30, 0, clamp((1500 - F.gateZ) / 1300, 0, 1)), F.gateZ); g.rotation.set(0, Math.PI, 0); setGate(g, clamp(0.35 + (1500 - F.gateZ) / 1700, 0, 1), 0, 4, 0, F.goT ? 1 : 0); F.passed = F.gateZ < 6;
  } else F.gate.visible = false;
  // Time: fast when an age begins, and slowing down until you can see it.
  const run = clamp(1 - F.ageT / 5.5, 0, 1), A = AGES[F.age] || AGES.pyra, ang = run * run * 9, sd = TK.a.set(...A.dir).normalize(), c = Math.cos(ang), sn = Math.sin(ang);
  u.sunD.value.set(sd.x, sd.y * c - sd.z * sn * 0.35, sd.z * c + sd.y * sn * 0.35).normalize(); u.day.value = clamp(0.35 + 0.65 * c + (u.sunD.value.y > 0 ? 0 : -0.2), 0.12, 1); S.spin.value = 0.05 + 0.95 * Math.max(run, L.k === 'home' ? 0.25 : 0); S.turn.value -= dt * (0.02 + run * 0.6); F.sun.position.copy(u.sunD.value).multiplyScalar(400);
  u.off.value.set(0, F.scroll);
  const mk = F.marks[F.age]; if (mk && F.markZ !== undefined) { const b = mk.userData.base || (mk.userData.base = mk.position.clone()); mk.position.set(b.x, b.y + 4 + LAND_Y - b.x * b.x * 0.35 / (LAND_BEND * 2) - F.markZ * F.markZ / (LAND_BEND * 2), F.markZ + b.z); mk.rotation.x = clamp(F.markZ, 0, 600) / LAND_BEND; mk.visible = F.markZ > -160 && L.k !== 'launch'; } // lies on the bent ground
  if (mk && F.markZ !== undefined) u.flat0.value.set(mk.position.x, F.scroll + F.markZ, F.age === 'nocturne' ? 90 : 130, 3); else u.flat0.value.set(0, -1e6, 1, 0);
  if (L.k === 'home') { // slow, low, and almost there
    F.halo && F.halo[1].scale.setScalar(24 + 16 * clamp((F.st - 8) / 10, 0, 1));
    if (F.st > 9 && Math.random() < 0.7) flightFx(F, F.x + rand(-2.5, 2.5), F.y + rand(-0.6, 0.6), 2, '#9fe8ff', 2, 4, 0.8, 0.5);
  }
  // One key leaves for each age.
  if ((L.k === 'age' || L.k === 'hill') && L.key !== undefined) {
    const k = F.keys[L.key], t0 = 2.6, T = 3.4, t = F.ageT - t0;
    if (t > 0 && L.out) keyOut(F, k, t, dt); /* js/fifth.js */ else if (t > 0 && !F.keyDone) {
      if (!F.keyTo) { const b = mk.userData.base; F.keyTo = { x: b.x * 0.55, z: 40 }; k.visible = true; sfx('dash'); bell(MOTIF_NOTES[(5 - F.stage + 5) % 5] * 2, 0.7); }
      const e = clamp(t / T, 0, 1), gz = F.markZ - 30, gy = LAND_Y - gz * gz / (LAND_BEND * 2) + 3; k.position.set(mix(F.x, F.keyTo.x, e * e * 0.6 + e * 0.4), mix(F.y - 1, gy, e * e), mix(3, gz, Math.pow(e, 1.3))); k.rotation.y += dt * 6; k.scale.setScalar(3 + e * 6); k.userData.h.scale.setScalar(5 + Math.random());
      for (let i = 0; i < 3; i++) flightFx(F, k.position.x, k.position.y, k.position.z, KEY_COLORS[L.key], 1, 0.6, 2.2 + e * 4, 1.6);
      if (e >= 1) { F.keyDone = true; k.visible = false; flightFx(F, k.position.x, gy, gz, KEY_COLORS[L.key], 40, 40, 9, 1.6); flightFx(F, k.position.x, gy, gz, '#ffffff', 12, 12, 16, 0.7); sfx('impact', 0.5); bell(MOTIF_NOTES[(5 - F.stage + 5) % 5], 0.8); F.beam = glow(KEY_COLORS[L.key], 40, k.position.x, gy + 4, gz, F.rel, 0.9); F.beam.material = F.beam.material.clone(); }
    }
  }
  if (F.beam) { F.beam.position.z -= mv; F.beam.material.opacity *= Math.pow(0.55, dt); F.beam.scale.setScalar(40 + 10 * Math.sin(F.t * 5)); if (F.beam.position.z < -60) { F.rel.remove(F.beam); F.beam = null; } }
  // Your cracks: rings that close behind you.
  for (const q of F.cracks) {
    if (q.shut) { q.shut += dt; q.g.position.z -= mv * 0.15; q.g.scale.setScalar(Math.max(0.001, 1 - q.shut * 2.4)); continue; } q.g.position.z -= mv; q.g.rotation.z += dt * 0.7; if (q.g.position.z > 1) continue;
    q.shut = 0.001; const near = Math.hypot(q.g.position.x - F.x, q.g.position.y - F.y) < 7.4; bell(MOTIF_NOTES[q.i % 5] * 2, near ? 0.6 : 0.25); if (near) { payFlight(F, 40); flightFx(F, F.x, F.y, 2, '#ffe0ea', 26, 14, 0.9, 0.6); }
  }
  if (L.k === 'break' && !F.hull && !F.hullGone && F.st > 1.1) breakHull(F); // once: ARIA may still be speaking when the old hull is out of sight
  if (L.k === 'break' && F.st < 1.1) { F.shake = Math.max(F.shake, 0.3 + F.st * 0.7); if (Math.random() < 0.6) flightFx(F, F.x + rand(-3, 3), F.y - 0.4, rand(-3, 3), '#bfeaff', 3, 9, 0.8, 0.4); }
  if (F.hull) { F.hullT += dt; const t = F.hullT, h = F.hull; h.position.y -= (0.5 + t * 2.7) * dt; h.position.z -= (0.8 + t * 1.7) * dt; h.position.x -= dt * 0.7; h.rotation.x += dt * 0.22; h.rotation.z += dt * 0.42; if (t < 3.5 && Math.random() < 0.7) flightFx(F, h.position.x + rand(-2, 2), h.position.y + 0.4, h.position.z + rand(-3, 3), Math.random() < 0.4 ? '#ffb060' : '#8a7a70', 1, 1.4, 1.4, 1.3); if (t > 11) { F.rel.remove(h); F.hull = null; F.hullGone = true; } }
  if (L.k === 'hill') { stepHill(F, dt); if (F.hill.on) return; }
  if (F.halo) { F.halo[0].scale.setScalar(8.5 + Math.sin(F.t * 7) * 0.7); F.halo[1].scale.setScalar(22 + Math.sin(F.t * 3) * 2); if (Math.random() < 0.8) flightFx(F, F.x + rand(-2.6, 2.6), F.y + rand(-0.4, 0.3), -3.2, '#9feaff', 1, 0.7, 1.1, 1.5); for (const f of F.flame) f.jet.visible = false; }
}
function lastFlightHud(F, L) {
  const hud = $('flight-hud'); hud.classList.toggle('scene', L.k === 'break' || L.k === 'home' || L.k === 'hill'); hud.classList.toggle('quiet', L.k === 'launch' && F.st < 3.2);
  setText($('flight-to'), L.k === 'launch' ? 'The Void Gate' : L.k === 'age' ? AGE_NAME[L.age].replace(/^the /, 'The ') : ''); setText($('flight-stats'), ''); setText($('flight-count'), ''); $('flight-clock').classList.remove('on'); $('flight-foe').classList.remove('on'); $('flight-teach').classList.remove('on');
  setText($('flight-help'), F.skipT > 0 ? 'Press Enter again to skip this flight' : `Mouse or ${['w', 'a', 's', 'd'].map(K).join('')}: steer · Enter: skip`); $('flight-help').classList.toggle('ask', F.skipT > 0);
}
function lastSpeed(F) { const L = F.plan[F.stage]; return L.k === 'launch' ? (F.goT ? 190 : 74) : L.k === 'break' ? 60 : L.k === 'home' ? clamp((F.markZ - 128) * 0.17, 5, 120) : L.k === 'hill' ? 88 - 80 * easeIO(clamp((F.st - 3.6) / 2.6, 0, 1)) : 88; }
function lastCamera(F, dt, pos, look) {
  const L = F.plan[F.stage], b = L.k === 'break' ? easeIO(clamp(F.st / 1.6, 0, 1)) * (1 - easeIO(clamp((F.st - 10.4) / 1.8, 0, 1))) : 0; F.camB = b;
  if (b > 0) { const h = F.hull, d = h ? clamp((F.y - h.position.y) / 26, 0, 1) : 0; fv[3].set(F.x + 11.5, F.y + 4.6 + d * 2.4, 9.5 - d * 3); pos.lerp(fv[3], b); fv[3].set(F.x - 0.6, F.y - 0.9 - d * 9.5, -1.4 - d * 7); look.lerp(fv[3], b); }
  if (L.k === 'home') { const k = easeIO(clamp(F.st / 9, 0, 1)); pos.y += 3 * k; look.y -= 10.5 * k; look.x += 13 * k; }
  if (F.hill && F.hill.on) { F.hillFov = hillEye(F.hill.t, pos, look); return; }
  if (L.k === 'age' || L.k === 'hill') { const k = Math.sin(clamp(F.ageT / 12, 0, 1) * Math.PI); pos.y += 1.6 * k; look.y -= 5.5 * k; const m = F.marks[F.age]; if (m) look.x += clamp(m.position.x, -90, 90) * 0.055 * k; }
}
function lastLegOver(F, L, dt) {
  if (L.k === 'launch') return !!F.passed;
  if (L.k === 'hill') return hillOver(F);
  if (L.k === 'age') return F.st > AGE_SECS && !radioBusy(F);
  if (L.k === 'break') return F.st > AGE_SECS && !radioBusy(F); // four bars more, so that the tune goes on where it is
  const over = F.st > 12 && !radioBusy(F); if (over && !F.endAt) F.endAt = F.st; if (F.endAt) cloudWhite(easeIO(clamp((F.st - F.endAt - 0.2) / 1.5, 0, 1))); return F.endAt && F.st - F.endAt > 1.8;
}
function startLastLeg(F, L) {
  closeHill(F);
  radio(F, L.radio); if (L.k === 'launch') { G.hush = true; scoreHush(1e4); return; }
  F.keyDone = false; F.keyTo = null;
  if (L.k !== 'break') { ageFlash(F, 1); enterAge(F, L.age, L); }
  if (F.stage === 1) scoreAt('finale', FINALE.clock); else if (L.beat !== undefined) scoreAt('finale', L.beat);
  if (L.k === 'home') { scoreHush(1e4); scoreClock(0.55); }
}

// ---------- The first morning, seen from the other side ----------

// From her seat: one pane without a strut, the black sill under it with its hairline of gold, and our own light tearing past.
function cockpitGlass() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { T: SC_TIME, k: { value: 0.4 }, asp: { value: window.innerWidth / window.innerHeight } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform float T, k, asp; varying vec2 vP; ${HZ_NOISE} void main() {
      vec2 p = vP * vec2(asp, 1.0); vec2 c = p - vec2(0.0, 0.05); float r = length(c), a = atan(c.y, c.x);
      float s = n2(vec2(a * 26.0, r * 1.4 - T * 5.0)) * n2(vec2(a * 61.0, r * 3.0 - T * 9.0)), l = smoothstep(0.35, 1.5, r) * smoothstep(0.18, 0.6, s) * k;
      vec3 light = mix(vec3(0.35, 0.82, 1.0), vec3(1.0), smoothstep(0.5, 0.9, s)) * l * 1.7 + vec3(0.25, 0.6, 0.9) * smoothstep(0.9, 1.9, r) * k * 0.5;
      float f = -p.y - 0.84 + 0.13 * p.x * p.x + 0.035 * p.x * p.x * p.x * p.x, frame = smoothstep(-0.004, 0.004, f), edge = smoothstep(0.03, 0.0, abs(f)) * 0.5;
      vec3 metal = vec3(0.008, 0.009, 0.012) + vec3(0.95, 0.60, 0.22) * smoothstep(0.0045, 0.002, abs(f - 0.012)) * 0.7 + vec3(0.22, 0.55, 0.8) * edge * (0.35 + 0.8 * k) * (0.7 + 0.5 * n2(vec2(a * 9.0, T * 7.0)));
      float dim = mix(0.34, 0.0, smoothstep(0.1, 0.9, k)) + smoothstep(0.22, 1.25, r) * 0.6; // night, and in the middle the light that falls with the ship
      dim = min(dim, 0.9); gl_FragColor = vec4(mix(mix(vec3(0.012, 0.03, 0.07), light, clamp(l * 1.3 + 0.15 * k, 0.0, 1.0)), metal, frame), max(frame, max(dim, clamp(l * 0.75, 0.0, 0.9)))); }` })); m.frustumCulled = false; m.renderOrder = 999; return m;
}
function nodHead(k) { // the hero looks up; called after the body has taken its pose
  const s = R.hero && R.hero.userData.head, b = s && s.parent; if (!b || !k) return; R.hero.updateMatrixWorld(true);
  const left = TK.a.set(1, 0, 0).applyQuaternion(R.hero.quaternion), pq = b.parent.getWorldQuaternion(new THREE.Quaternion()), d = new THREE.Quaternion().setFromAxisAngle(left, -k); b.quaternion.premultiply(pq.clone().invert().multiply(d).multiply(pq));
}
function firstMorningSpot() { const o = outpostOf('haven'); return { x: o.cx + 40, y: o.cy + 190, cx: o.cx / PX, cz: o.cy / PX }; }
// Every other time the cloud in front of the glass is a storm; this once it is white (js/takeoff.js).
function dayWhite(k, secs) { cloudWhite(k, secs); $('cloud').style.background = 'radial-gradient(ellipse 95% 80% at 50% 45%, #ffffff 0%, #fbfaf7 55%, #f0eee9 100%)'; }
// The dragon's bed lies just where these cameras stand: that morning it is up in the air behind them, and comes down when the film is over.
function kilnUp(sx, sz, view) { if (dragonHere() && kilnAge() === 3) dragonRests({ x: sx + Math.cos(view) * 45, z: sz + Math.sin(view) * 45, y: 26 }); }
function landingFilm(done) {
  const p = G.player, prog = G.prog, H = firstMorningSpot(), { cx, cz } = H, hx = H.x / PX, hz = H.y / PX, hold = prog.equipped, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }; let glass = null;
  const from = new THREE.Vector3(cx - 26, 95, cz - 128), to = new THREE.Vector3(cx + 3, 0, cz - 34);
  if (trueFifth()) { passingFilm(done); return; } // js/fifth.js: the star does not fall
  G.enemies = []; G.packs = []; G.landT = 0; G.clock = 224; G.wasNight = true; p.x = H.x; p.y = H.y; p.angle = R.cam.yaw = -Math.PI / 2; p.dashT = 0; G.firstMorning = true; G.hush = true; if (R.aria) R.aria.visible = false; scoreHush(1e4); scoreClock(0);
  if (prog.weapons.includes('scrap_spear')) equipWeapon('scrap_spear', false);
  const star = fallingStarShot(hx, hz, cx, cz), tick2 = star.tick;
  const first = { dur: 7.6, fov: 30, // near enough that the end of the land stays out of the picture
    start: () => { G.clearNight = 1;  glass = cockpitGlass(); R.scene.add(glass); if (AUDIO.ctx && NATURE.out) { hiss(8.4, 0.5, 'bandpass', 420, 1500, 0, 0, 0.7); hiss(8.4, 0.25, 'highpass', 2600, 4200, 0.4, 0.3, 0.6); } },
    tick: t => { G.clock = 224; const u = glass.material.uniforms; u.k.value = 0.35 + 0.65 * t; u.asp.value = window.innerWidth / window.innerHeight; first.fov = mix(30, 8, easeIO(clamp((t - 0.3) / 0.48, 0, 1))); R.heroNod = 0.62 * easeIO(clamp((t - 0.72) / 0.14, 0, 1)); R.shake = Math.max(R.shake, 2.2 * t); },
    at: (t, pos, look) => { pos.lerpVectors(from, to, 0.34 + 0.34 * t); const k = easeIO(clamp(t / 0.5, 0, 1)); look.set(mix(cx + 3, hx, k), mix(-2, 1.35, k), mix(cz - 8, hz, k)); },
    end: () => { G.clearNight = 0; if (glass) { R.scene.remove(glass); glass.geometry.dispose(); glass.material.dispose(); glass = null; } R.heroNod = 0; } };
  star.start = (s => () => { s(); R.heroNod = 0.5; })(star.start);
  star.tick = (t, dt) => { G.clock = 224; tick2(t, dt); if (t > 0.74) dayWhite(easeIO(clamp((t - 0.74) / 0.16, 0, 1))); };
  star.end = (e => () => { e(); R.heroNod = 0; dayWhite(1); })(star.end);
  const morning = () => at('day', () => { G.clock = 3; G.wasNight = false; G.firstMorning = false; if (prog.weapons.includes(hold)) equipWeapon(hold, false); const s = shipPos(), a = Math.atan2(cz - s.y / PX, cx - s.x / PX); p.x = s.x + Math.cos(a) * 270; p.y = s.y + Math.sin(a) * 270; keepOnLand(p); p.angle = Math.atan2(s.y - p.y, s.x - p.x); R.lookFresh = true; R.mornView = clearView(s.x / PX, s.y / PX); kilnUp(s.x / PX, s.y / PX, R.mornView.view); });
  const S = () => { const s = shipPos(); return [s.x / PX, s.y / PX]; };
  playCine([
    first, star,
    // White. Then five words, and the note that was missing for the whole game is still missing.
    { dur: 2.4, fov: 40, start: () => { morning(); dayWhite(1); }, at: (t, pos, look) => { pos.set(cx, 9, cz + 14); look.set(cx, 3, cz); } },
    { dur: 7.4, fov: 40, cap: 'It was coming home.', start: () => { document.body.classList.add('on-white'); scoreAt('finale', FINALE.last); }, at: (t, pos, look) => { pos.set(cx, 9, cz + 14); look.set(cx, 3, cz); }, end: () => { document.body.classList.remove('on-white'); dayWhite(0, 3.4); } },
    // Day. She stands where she has always stood.
    { dur: 9.5, fov: 46, start: () => { morning(); scoreAt('finale', FINALE.all); }, at: (t, pos, look) => { const [sx, sz] = S(), { view, far } = R.mornView || (R.mornView = clearView(sx, sz)), k = easeIO(t), a = view - 0.35 + k * 0.5, r = Math.min(far, 13) - 1 + k * 3.5, y = terrainY(sx, sz); pos.set(sx + Math.cos(a) * r, y + 1.0 + k * k * 6.5, sz + Math.sin(a) * r); look.set(sx, y + 1.9 + k * 1.2, sz); } },
  ], () => { morning(); R.mornView = null; R.heroNod = 0; G.hush = false; G.firstMorning = false; document.body.classList.remove('on-white'); dayWhite(0, 0.6); R.cam.ready = false; R.cam.yaw = p.angle; prog.flown = [...new Set([...(prog.flown || []), 'haven'])]; G.currentZone = zoneAt(p.x, p.y); banner('The morning after', 'Haven, 3127'); scoreCue('finale', { soft: true }); done(); }, { rare: true });
}
// That morning they stand beside the ship, and there is soup.
const morningNow = () => G.prog && G.prog.story && G.planet && G.planet.id === 'haven' && !G.title && (G.prog.story.step === STEP.morning || G.prog.story.step === STEP.circle || R.mornWorld && R.mornWorld === R.world);
function morningPos(n) {
  const side = { tobi: -0.32, mira: 0.34, magpie: -0.62 }[n.id]; if (!side || !morningNow()) return null;
  const s = shipPos(), o = outpostOf('haven'), a = Math.atan2(o.cy - s.y, o.cx - s.x) + side, r = n.id === 'tobi' ? 250 : 262; return { x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r };
}
function buildMorning() { // a table, a pot, five bowls
  if (!morningNow()) return; R.mornWorld = R.world; const q = morningPos({ id: 'mira' }), t = morningPos({ id: 'tobi' }), x = (q.x * 0.62 + t.x * 0.38) / PX, z = (q.y * 0.62 + t.y * 0.38) / PX, g = new THREE.Group(), wood = mat('#7a5a3a', { tex: 'bark', rough: 0.9 }), clay = mat('#c89a6a', { rough: 0.8 });
  mesh(box(1.5, 0.07, 0.75), wood, 0, 0.72, 0, g); for (const [a, b] of [[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]]) mesh(cyl(0.04, 0.045, 0.7, 6), wood, a, 0.36, b, g);
  mesh(cyl(0.24, 0.19, 0.3, 18), metalMat('#4a4a50', 0.5), 0.1, 0.91, 0, g); mesh(cyl(0.21, 0.21, 0.02, 18), mat('#c8702a', { rough: 0.35 }), 0.1, 1.05, 0, g); for (let i = 0; i < 4; i++) mesh(cyl(0.11, 0.06, 0.07, 14), clay, -0.5 + (i % 2) * 0.24 + (i > 2 ? 0.95 : 0), 0.79, i < 2 ? -0.2 : 0.18, g);
  packTown(g); g.position.set(x, 0, z); g.rotation.y = Math.atan2(shipPos().x / PX - x, shipPos().y / PX - z); g.traverse(o => { o.castShadow = o.receiveShadow = true; }); R.world.add(g); addCollider({ x: x * PX, y: z * PX, r: 30 }); R.soup = { x: x * PX, y: z * PX };
}

// ---------- The circle closes ----------

// The picture goes to black (k = 1) and comes back.
function nightfall(k, secs = 0) { if (k > 0 && !G.running) return; /* a timer that is late: the title page is never black */ const el = $('nightfall'); el.style.transition = secs ? `opacity ${secs}s ease-in` : 'none'; el.style.opacity = k; }
// Whoever made the picture black or white (a fall, a flight, the dancers, a morning): with a new game and on the title page it is there again.
function pictureBack() { if (fifthBusy()) fifthOff(); /* js/fifth.js */ nightfall(0); cloudWhite(0); document.body.classList.remove('on-white'); }
function circleCloses(done) { if (trueFifth()) { lineEnds(done); return; } // js/fifth.js
  // the ship in the morning, black, and then what is still open: the Gate from far away, and rain (js/hill.js)
  const s = shipPos(), sx = s.x / PX, sz = s.y / PX, y = terrainY(sx, sz), { view, far } = clearView(sx, sz), r0 = Math.min(far, 12.5), long = 16; let gone = false;
  const rain = k => { SLITRAIN.film = k; }, seen = t => { if (R.picture) R.picture.at(t); };
  scoreAt('open', 0); G.hush = true; kilnUp(sx, sz, view);
  playCine([
    { dur: 8.5, fov: 44, tick: t => { if (t > 0.9 && !gone) { gone = true; nightfall(1, 0.75); } }, at: (t, pos, look) => { const k = easeIO(t), a = view + 0.3 - k * 0.35; pos.set(sx + Math.cos(a) * (r0 + k * 5), y + 1.5 + k * k * 8, sz + Math.sin(a) * (r0 + k * 5)); look.set(sx, y + 1.9 + k * 1.5, sz); } },
    { dur: 5.2, fov: 30, start: () => { rainPicture(); nightfall(1); requestAnimationFrame(() => nightfall(0, 1.2)); }, tick: t => { rain(Math.min(1, t * 2.5) * 0.7); seen(t * 5.2 / long); }, at: (t, pos, look) => { pos.set(sx + 9, y + 5, sz); look.set(sx, y + 2, sz); } },
    { dur: 10.8, fov: 30, title: 'Starfall', cap: 'For everyone who looks up', tick: t => { rain(0.7 * Math.min(1, (1 - t) * 6)); seen((5.2 + t * 10.8) / long); nightfall(t > 0.93 ? (t - 0.93) / 0.07 : 0); }, at: (t, pos, look) => { pos.set(sx + 9, y + 5, sz); look.set(sx, y + 2, sz); } },
  ], () => { dropPicture(); SLITRAIN.film = null; G.clock = 6; G.wasNight = false; G.hush = false; R.lookFresh = true; R.cam.ready = false; scoreRelease(); done(); nightfall(1); requestAnimationFrame(() => nightfall(0, 2.8)); }, { rare: true }); // no words after the last ones: black, and then a morning like any other
}

// ---------- Loading a save in the middle of it ----------

function endingOnLoad() {
  const s = G.prog.story.step, id = G.planet.id; if (s < STEP.keys) return;
  if (s === STEP.circle && id === 'haven') { landingFilm(() => { storyOnArrive('haven'); saveGame(); }); return; } // the page was closed during the film: it is never lost
  if (s === STEP.circle && id === 'pyra') { const q = pedAt(0, 4.2); G.player.x = q[0] * PX; G.player.y = q[1] * PX; keepOnLand(G.player); const p = shipPos(); G.player.angle = R.cam.yaw = Math.atan2(p.y - G.player.y, p.x - G.player.x); R.cam.ready = false; return; }
  if (s === STEP.keys && storyFlag('victory') && !G.prog.asked) setTimeout(() => { if (!G.running || G.cine || G.dialogue || G.flight || G.prog.asked) return; G.prog.asked = 1; playDialogue([['aria', '{name}. There is one thing at the Gate we never finished. I have been putting it off.']], () => { toast(`Objective: ${currentStep().text}`, '#5ff0ff'); saveGame(); }); }, 2600);
}

// He is still there, each time round: in this chair with a false key for whoever took five from him; on the last stone of the row for everybody else (js/walk.js).
const CHAIR = { x: 113.6, z: 60.4 };
function buildChair() {
  if (G.planet.id !== 'pyra' || !storyOver() || !fiveKeys() || storyFlag('vossGone')) return; const g = new THREE.Group(), st = scanMaterial('#4a3f44', 'stone', 1.6, { roughness: 0.9 });
  mesh(stoneBox(1.1, 0.5, 0.95, 0.06, 4), st, 0, 0.27, 0, g); mesh(stoneBox(1.05, 1.5, 0.26, 0.07, 5), st, 0, 0.95, -0.42, g); for (const s of [-1, 1]) mesh(stoneBox(0.2, 0.42, 0.9, 0.05, 6 + s), st, s * 0.56, 0.68, 0, g); packParts(g);
  mesh(new THREE.SphereGeometry(0.055, 14, 10), mat('#b8302a', { rough: 0.35 }), 0.85, 0.05, 0.5, g); g.position.set(CHAIR.x, 0, CHAIR.z); g.rotation.y = -0.5; g.traverse(o => { o.castShadow = o.receiveShadow = true; }); R.world.add(g); addCollider({ x: CHAIR.x * PX, y: CHAIR.z * PX, r: 28 }); R.chair = { g, v: -1 };
}
function viewChair() { // the man himself, as soon as people can be drawn; bent over what he holds
  const C = R.chair; if (!C || C.g.parent !== R.world || !HUMANS.version) return;
  if (C.v !== HUMANS.version) {
    C.v = HUMANS.version; if (C.man) C.g.remove(C.man); const m = C.man = makeHumanoid({ weapon: 'none', figure: 'man', face: 'voss', skin: '#cfa98f', shirt: '#b9b6ae', pants: '#2c2a30', hair: 'crop', hairColor: '#aaa69e', beard: 'short', wear: ['coat', 'belt'], over: '#b9b6ae', trim: '#6f2c2e', build: { chest: 0.6, jaw: 0.6, brow: 0.8 } });
    m.position.set(0, 0.06, 0.02); C.g.add(m); const k = makeStarKey('#ff7a3a'); k.scale.setScalar(0.42); k.position.set(0, 0.92, 0.42); k.rotation.x = -0.9; C.g.add(k);
  }
  if (C.man.userData.kind !== 'human') return; animateHuman(C.man, { speed: 0, clip: 'Driving_Loop' }, viewTime() * 0.3); const b = C.man.userData.head && C.man.userData.head.parent; if (b) b.rotation.x += 0.42;
}
// The ending can be seen again: from the empty pedestal, for whoever stands there after it is all over.
function flyAgain() { if (trueFifth()) { toldAgain(); return; } playDialogue([['aria', 'Again? Yes. I was hoping you would ask.']], () => { startStep(STEP.circle); lumenComes(); }); }
function stepEnding() {
  if (G.planet.id === 'pyra' && G.prog.story.step === STEP.done && !G.nearPlace && !G.cine && !G.dialogue && !G.warping && !(G.combatT > 0) && Math.hypot(G.player.x / PX - PED.x, G.player.y / PX - PED.z) < 2.2) G.nearPlace = { kind: 'odd', text: trueFifth() ? 'sit down with her' : 'fly through the Gate once more', use: flyAgain };
  if (G.planet.id !== 'pyra' || !storyOver() || G.prog.found.p_chair) return;
  if (trueFifth() && storyFlag('line') && Math.hypot(G.player.x / PX - WALK_SEAT.x, G.player.y / PX - WALK_SEAT.z) < 2.9 && !(G.combatT > 0)) { G.prog.found.p_chair = 1; placeCard('Recording', 'The Last Stone', 'Nobody sits here now. Where the rain fell, the rock is dry.', ''); saveGame(); return; }
  if (!fiveKeys()) { if (vossSits() && Math.hypot(G.player.x / PX - WALK_SEAT.x, G.player.y / PX - WALK_SEAT.z) < 2.9 && !(G.combatT > 0)) { G.prog.found.p_chair = 1; placeCard('Recording', 'The Last Stone', 'He sits with an open hand on his knee and does not look up. Rain falls into it.', ''); saveGame(); } return; }
  if (R.chair && Math.hypot(G.player.x / PX - CHAIR.x, G.player.y / PX - CHAIR.z) < 3.4 && !(G.combatT > 0)) { G.prog.found.p_chair = 1; placeCard('Recording', 'The Admiral\'s Chair', 'He sits with the fifth key in both hands and does not look up. On the ground beside him somebody has left an apple.', ''); saveGame(); }
}
