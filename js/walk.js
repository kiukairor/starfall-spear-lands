// The Walk. Admiral Voss does not wait with a drawn sword. He stands under the Gate with his back to you, six stones in a row in front of
// him and no weapon in his hands, and asks you to walk with him. He is right in nearly everything he says. You answer him with your hands.
//   He speaks by the way you have walked beside him, never by the clock. Stop, and he stops. Walk away, and he says no more.
//   The attack keys only move your hand to the spear and away again, until he has said it all. Then: hold attack for one second.
//   flags.walked      it has happened; whoever falls in the fight comes back to the fight, not to the walk
//   vossHand(...)    after the fight (js/story.js): what he has in his fist. Afterwards he sits on the last stone of the row.
//   vossSits()        whether he is there at all (js/story.js flags.vossGone takes him away again)

const WALK = { on: false, stage: '', s: 0, i: 0, v: 0, t: 0, sayT: 0, dark: 0, touch: 0, hold: 0, view: null, man: null, world: null, film: null };
const WALK_A = { x: 109.3, z: 37.4 }, WALK_B = { x: 109.15, z: 14.4 }, WALK_LEN = WALK_A.z - WALK_B.z, WALK_PACE = 0.8;
const WALK_FIELD = { x: 105, z: 27.5 }; // where the built fight begins
const WALK_SLIT = { x: 108.5, z: 13.3, h: 2.5 }; // between the two of you
const WALK_STONES = [0, 1, 2, 3, 4, 5].map(i => ({ x: 112.7 + [0, 0.35, -0.1, 0.25, 0.05, -0.75][i], z: 36.6 - i * 4.62, h: i === 5 ? 0.52 : 2.35 + [0.25, -0.2, 0.4, 0, 0.15][i], a: [0.08, -0.12, 0.05, 0.16, -0.06, 0.3][i] }));
const WALK_SEAT = WALK_STONES[5];
const walkOwed = () => !!G.prog && !!G.planet && G.planet.id === 'pyra' && stepIs('voss') && !storyFlag('walked');
const slitDay = () => !!G.prog && !!G.prog.earth && !!G.prog.earth.dawn; // Earth has its morning: no more rain comes through, only light
const vossSits = () => !!G.prog && !!G.planet && G.planet.id === 'pyra' && stepPast('voss') && !fiveKeys() && !storyFlag('vossGone');
const slitOpen = () => !!G.prog && !!G.planet && G.planet.id === 'pyra' && (stepFrom('voss') || !!WALK.film);
// Somebody speaks, or the silence after it is not over yet: it begins when the voice ends.
const walkBusy = () => { if (Voice.now) { WALK.sayT = Math.max(WALK.sayT, G.time + (WALK.rest || 0) + 0.2); return true; } return G.time < WALK.sayT; };
function walkSay(line, rest = 0) { // no little bell before it, as other remarks have: he is standing next to you
  walkWords(line[0], line[1]); Voice.stop(); Voice.aside(line[0], line[1]); WALK.sayT = G.time + rest + (Voice.now ? 0.2 : Math.max(2.2, Voice.slow(line[1]))); WALK.rest = rest; WALK.said = true;
}

// His words stand where the words of a film stand, not in the corner with the notices.
function walkWords(who, text) {
  let el = document.getElementById('walk-say'); if (!el) { if (!who) return; el = document.createElement('div'); el.id = 'walk-say'; const css = document.createElement('style'); css.textContent = '#walk-say { position: fixed; left: 50%; bottom: 9.5vh; transform: translateX(-50%); width: min(74vw, 1050px); z-index: 8; text-align: center; pointer-events: none; opacity: 0; transition: opacity 0.7s; font-size: clamp(20px, 2vw, 31px); line-height: 1.32; font-weight: 500; color: #efe8d8; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95), 0 2px 18px rgba(0, 0, 0, 0.9); } #walk-say.on { opacity: 1; } #walk-say i { font-style: normal; }'; document.head.appendChild(css); document.body.appendChild(el); }
  if (!who) { if (WALK.words) { WALK.words = 0; el.classList.remove('on'); } return; } const c = CHARACTERS[who]; el.innerHTML = ''; const n = document.createElement('i'); n.style.color = c.color; n.textContent = c.name + ': '; const s = document.createElement('span'); s.textContent = fillName(text); el.append(n, s); el.classList.add('on'); WALK.words = G.time + Math.max(2.2, Voice.slow(text));
}
// While you walk (and while she explains the fifth stone), the day goes out of the world. What is left is the burning rim of the disc, behind you both, and the rain.
function walkDim(k) {
  const base = lookOf(G.planet).exp || 0.92; if (k < 0.004) { if (WALK.dim) { WALK.dim = false; R.renderer.toneMappingExposure = base; } return; } WALK.dim = true; const q = easeIO(clamp(k, 0, 1)), u = R.skyUniforms; R.renderer.toneMappingExposure = base * (1 + (gfxLevel().post ? -0.14 : 0.04) * q); // the film of js/mood.js deepens the shadows once more, so the day goes out less far than it would without it
  R.sun.intensity *= 1 - 0.78 * q; R.hemi.intensity *= 1 - 0.46 * q; if (R.scene.fog) R.scene.fog.color.multiplyScalar(1 - 0.72 * q); if (R.scene.background && R.scene.background.multiplyScalar) R.scene.background.multiplyScalar(1 - 0.72 * q); if (u) { u.top.value.multiplyScalar(1 - 0.72 * q); u.horizon.value.multiplyScalar(1 - 0.66 * q); }
  if (R.rim) { const p = G.player, x = p.x / PX, z = p.y / PX; R.rim.intensity = mix(R.rim.intensity, 1.5, q); R.rim.color.lerp(wkC.set('#ff9a5c'), q); R.rim.position.lerp(wkE.set(x + 3.5, 6.5, z - 14), q); }
}
const wkC = new THREE.Color();
// The same dusk for the mist of js/mood.js and the glow of js/gfx.js: without this the two better levels would be twice as bright as the plain ones, and nothing would be dark.
const walkGlow = () => 1 - 0.62 * easeIO(clamp(WALK.dusk || 0, 0, 1));
function walkAir(u) { const q = easeIO(clamp(WALK.dusk || 0, 0, 1)); if (q <= 0) return; u.air.value.x *= 1 - 0.78 * q; u.airCol.value.multiplyScalar(1 - 0.72 * q); u.airSun.value.multiplyScalar(1 - 0.72 * q); }

// ---------- What stands there ----------

// Rain out of a gap in the air, no wider than a hand: the slit itself, the threads of rain, the wet rock and the steam are one mesh and one shader.
const RAIN_GLSL = `uniform float T, k, wide, near, morn; varying vec2 seen; varying vec2 vQ; varying float vKind, vSeed; ${HZ_NOISE}`;
function makeSlit(steam = true, drops = 90) {
  const P = [], Q = [], E = [], I = [], quad = (kind, seed, x, z) => { const b = P.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x, 0, z); Q.push(u, v); E.push(kind, seed); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }, rnd = seededRandom(23);
  quad(3, 0, 0, 0); quad(0, 0, 0, 0); for (let i = 0; i < drops; i++) quad(1, rnd(), (rnd() - 0.5) * 0.12, 0.02 + rnd() * rnd() * 0.75); if (steam) for (let i = 0; i < 9; i++) quad(2, (i + rnd() * 0.6) / 9, (rnd() - 0.5) * 0.5, 0.1 + rnd() * 0.6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('e', new THREE.Float32BufferAttribute(E, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { T: SC_TIME, k: { value: 0 }, near: { value: 1 }, morn: { value: 0 }, wide: { value: 1 }, high: { value: WALK_SLIT.h }, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + `uniform float T, k, wide, high; attribute vec2 q, e; varying vec2 vQ, seen; varying float vKind, vSeed;
      float h2(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      void main() { vQ = q; vKind = e.x; vSeed = e.y; vec4 w = modelMatrix * vec4(position, 1.0), o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float gy = o.y + hillY(o.xz); w.y += hillY(w.xz);
        vec2 to = normalize(cameraPosition.xz - w.xz + vec2(1e-4)); vec3 side = vec3(to.y, 0.0, -to.x); seen = vec2(dot(to, normalize((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xz)) * 0.45, 0.0);
        if (e.x < 0.5) { float a = 0.5 + 0.5 * abs(dot(side, normalize((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz))); w.xyz += side * q.x * 0.42 * wide * a; w.y = gy + 0.25 + q.y * high; }
        else if (e.x < 1.5) { float s = fract(T * (0.62 + 0.3 * h2(e.y)) + e.y * 17.0), y0 = 0.4 + high * (0.35 + 0.62 * h2(e.y + 3.0)), y = y0 - (y0 + 0.02) * (s * (0.35 + 0.65 * s)); w.xyz += (modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz * s * 0.22 * (h2(e.y + 9.0) - 0.2); w.xyz += side * q.x * 0.0042; w.y = gy + y + q.y * (0.05 + 0.24 * s); vQ.y = q.y; vSeed = s; }
        else if (e.x < 2.5) { float s = fract(T * 0.13 + e.y); w.xyz += side * q.x * (0.12 + 0.42 * s) + vec3(sin(e.y * 30.0 + T * 0.4) * 0.25 * s, 0.0, 0.0); w.y = gy + s * 1.5 + (q.y - 0.5) * (0.3 + 0.9 * s); vSeed = s; }
        else { w.xyz = o.xyz + vec3(q.x * 1.5, 0.0, (q.y - 0.36) * 2.6); w.y = gy + 0.025; }
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: RAIN_GLSL + `
      void main() { vec3 day = mix(vec3(0.62, 0.72, 0.80), vec3(1.0, 0.76, 0.46), morn); vec4 c = vec4(0.0);
        if (vKind < 0.5) { float y = vQ.y, way = (n2(vec2(y * 4.3, 2.0)) - 0.5) * 0.17 + (n2(vec2(y * 17.0, 5.0)) - 0.5) * 0.045, x = abs(vQ.x - way), end = smoothstep(0.0, 0.16, y) * smoothstep(1.0, 0.62, y);
          float w = 0.004 + 0.105 * end * (0.35 + 0.65 * n2(vec2(y * 8.0 + step(way, vQ.x) * 31.0, 1.0 + T * 0.04)) + 0.45 * n2(vec2(y * 31.0 + step(way, vQ.x) * 13.0, 3.0))), core = smoothstep(w, w - 0.018, x), rim = exp(-abs(x - w) * 46.0) * (0.25 + 0.75 * end) * smoothstep(1.0, 0.93, y) * smoothstep(0.0, 0.03, y), halo = exp(-x * 5.5) * 0.075 * end * (1.0 - smoothstep(0.6, 1.0, x));
          // What stands behind it: a grey sky, a roof, one window with a light in it, a wet street. It moves as things do that are far behind a gap.
          float X = vQ.x * 0.42 + seen.x, roof = 0.60 + 0.05 * step(0.03, X) - 0.10 * step(0.16, X) + 0.07 * step(X, -0.10); vec3 far = mix(vec3(0.190, 0.232, 0.270), vec3(0.105, 0.136, 0.170), y); far = mix(vec3(0.026, 0.032, 0.042), far, smoothstep(roof - 0.012, roof + 0.012, y));
          far += vec3(0.95, 0.52, 0.20) * smoothstep(0.022, 0.012, abs(X + 0.012)) * smoothstep(0.034, 0.024, abs(y - 0.47)); float wet = smoothstep(0.27, 0.22, y); far = mix(far, vec3(0.062, 0.078, 0.095) + vec3(0.50, 0.26, 0.10) * smoothstep(0.03, 0.0, abs(X + 0.012 + 0.008 * sin(y * 90.0 + T))) * n2(vec2(X * 30.0, y * 60.0 + T)), wet);
          far = mix(far, mix(vec3(1.0, 0.80, 0.52) * (0.95 - 0.35 * y), vec3(0.20, 0.145, 0.10) + vec3(0.62, 0.40, 0.20) * wet, smoothstep(roof + 0.012, roof - 0.012, y)), morn); // Earth has its morning
          c = vec4(far * core + day * (rim * 0.34 + halo * (1.0 + 1.2 * morn)), clamp(core + rim * 0.5 + halo, 0.0, 1.0)); }
        else if (vKind < 1.5) { float a = smoothstep(1.0, 0.2, abs(vQ.x)) * smoothstep(0.0, 0.3, vQ.y) * smoothstep(1.0, 0.7, vQ.y) * smoothstep(0.0, 0.08, vSeed); c = vec4(day * 1.15, a * 0.55); }
        else if (vKind < 2.5) { float r = length(vec2(vQ.x, vQ.y * 2.0 - 1.0)), n = n2(vQ * 2.3 + vec2(vSeed * 9.0, -T * 0.5)); c = vec4(vec3(0.50, 0.46, 0.46), smoothstep(1.0, 0.1, r) * n * 0.20 * smoothstep(0.0, 0.15, vSeed) * smoothstep(1.0, 0.45, vSeed)); }
        else { vec2 p = vec2(vQ.x, vQ.y * 2.0 - 0.9); float r = length(p * vec2(1.0, 0.8)), n = n2(p * 3.0 + 7.0), wet = smoothstep(0.95, 0.35, r + (n - 0.5) * 0.7), line = exp(-abs(p.x) * 9.0) * smoothstep(1.0, 0.0, abs(p.y)), rip = smoothstep(0.8, 1.0, n2(p * 11.0 + T * 3.0)); c = vec4(day * (line * 0.34 + rip * 0.10) * wet, wet * (0.62 + 0.3 * line)); }
        if (vKind > 0.5) c.a *= vKind > 2.5 ? 1.0 - 0.75 * morn : 1.0 - morn; gl_FragColor = vec4(c.rgb, c.a * k * near);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.material.userData.glow = true; return m;
}
function buildWalk(planet) {
  WALK.view = null; WALK.man = null; WALK.world = null; if (planet.id !== 'pyra') { walkOff(); return; }
  const st = [], rnd = seededRandom(66);
  for (const [i, o] of WALK_STONES.entries()) { const low = i === 5, g = low ? stoneBox(1.35, o.h + 0.5, 0.8, 0.07, 31) : sculpt(new THREE.BoxGeometry(0.92, o.h + 0.6, 0.46, 5, 12, 3), 0.075, 1.5, 40 + i); st.push(placed(g, o.x, o.h / 2 - 0.25, o.z, (rnd() - 0.5) * 0.05, o.a + Math.PI / 2, (rnd() - 0.5) * (low ? 0.02 : 0.09))); addCollider({ x: o.x * PX, y: o.z * PX, r: low ? 26 : 17 }); }
  const m = new THREE.Mesh(mergeAll(st), scanMaterial('#4a3d40', 'stone', 1.7, { roughness: 0.93 })); m.castShadow = m.receiveShadow = true; R.world.add(m);
  const slit = makeSlit(GFX.quality !== 'light', GFX.quality === 'light' ? 40 : 90); slit.position.set(WALK_SLIT.x, 0, WALK_SLIT.z); slit.rotation.y = 0.35; slit.visible = false; R.world.add(slit);
  WALK.view = { stones: m, slit }; WALK.world = R.world; walkOff();
}

// ---------- The man ----------

const VOSS_LOOK = { weapon: 'none', figure: 'man', face: 'voss', skin: '#cfa98f', shirt: '#b9b6ae', pants: '#2c2a30', hair: 'crop', hairColor: '#aaa69e', beard: 'short', wear: ['coat', 'long', 'belt'], over: '#8f8c86', trim: '#6f2c2e', under: '#5c5a58', boots: '#1d1b20', build: { chest: 0.6, jaw: 0.6, brow: 0.8 } };
// Thin black leather, laid over a hand in the pose it has now. One mesh for each hand.
function gloveOver(model, s) {
  if (model.userData.kind !== 'human') return null; const g = gripBones(model.userData, s), H = g.hand; if (!H) return null; model.updateMatrixWorld(true);
  const inv = H.matrixWorld.clone().invert(), at = o => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv), list = [], b = (f, i) => model.userData.bones[model.userData.base.ids.indexOf(f + s + i)], O = new THREE.Vector3(), cap = (p, q, r0, r1) => { const d = q.clone().sub(p), l = d.length(); if (l < 1e-4) return; const c = new THREE.CylinderGeometry(r1, r0, l, 9, 1), m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(AXIS_Y, d.divideScalar(l)), new THREE.Vector3(1, 1, 1)); list.push(c.applyMatrix4(m), new THREE.SphereGeometry(r1, 9, 7).translate(q.x, q.y, q.z)); };
  const one = H.getWorldScale(new THREE.Vector3()).x || 1, r = 1 / one;
  for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) { const p = [1, 2, 3].map(i => b(f, i)); if (!p[0] || !p[1] || !p[2]) continue; const [a, c, d] = p.map(at), e = d.clone().add(d.clone().sub(c).multiplyScalar(0.8)), w = f === 'thumb' ? 0.0135 : f === 'pinky' ? 0.0095 : 0.0112; cap(O, a, 0.024 * r, w * 1.7 * r); cap(a, c, w * 1.15 * r, w * 1.06 * r); cap(c, d, w * 1.06 * r, w * r); cap(d, e, w * r, w * 0.9 * r); }
  const back = at(g.fore); cap(O.clone().lerp(back, 0.22), O, 0.036 * r, 0.031 * r); if (!list.length) return null; const m = new THREE.Mesh(mergeAll(list), new THREE.MeshStandardMaterial({ color: '#19171d', roughness: 0.62, metalness: 0.05 })); m.castShadow = true; H.add(m); return m;
}
function vossMan() { // built when people can be drawn, and again when better ones have arrived
  const V = WALK.view; if (!V || !HUMANS.version) return null; if (WALK.man && WALK.man.v === HUMANS.version) return WALK.man;
  if (WALK.man) WALK.man.m.removeFromParent(); const m = makeHumanoid(VOSS_LOOK); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.visible = false; R.world.add(m); return (WALK.man = { v: HUMANS.version, m, gloves: false });
}
const wkV = new THREE.Vector3(), wkE = new THREE.Vector3(), wkQ = new THREE.Vector3();
function armTo(m, i, elbow, hand, k) { // elbow and hand in the body's own space (it faces +z, its right is -x)
  const u = m.userData; if (!u.elbows || !u.hands || k <= 0) return; const fore = u.elbows[i].parent; swingBone(fore.parent, fore, wkE.set(...elbow).applyMatrix4(m.matrixWorld), k); swingBone(fore, u.hands[i], wkV.set(...hand).applyMatrix4(m.matrixWorld), k);
}
function legTo(m, s, knee, foot) { // the same for a leg: so that he sits on this stone, and not on the seat of a car
  const u = m.userData, b = id => u.bones[u.base.ids.indexOf(id + s)], a = b('upLeg'), c = b('leg'), d = b('foot'), e = b('toe'); if (!a || !c || !d) return; swingBone(a, c, wkE.set(...knee).applyMatrix4(m.matrixWorld), 1); swingBone(c, d, wkV.set(...foot).applyMatrix4(m.matrixWorld), 1); if (e) swingBone(d, e, wkV.set(foot[0] * 1.15, foot[1] - 0.05, foot[2] + 0.2).applyMatrix4(m.matrixWorld), 1);
}
// Rain that is heard: one even bed of noise and single drops on stone. By the slit it depends on how near you are; the last picture says it itself (SLITRAIN.film).
const SLITRAIN = { g: null, k: 0, drop: 0, film: null };
function rainSound(dt) {
  const c = AUDIO.ctx; if (!c || c.state !== 'running' || !NATURE.out) return; const S = WALK.view && WALK.world === R.world ? WALK.view.slit : null, P = R.camera.position;
  const k = SLITRAIN.k = SLITRAIN.film !== null ? SLITRAIN.film : S && S.visible && G.planet.id === 'pyra' && !G.flight && !slitDay() ? S.material.uniforms.k.value * Math.pow(clamp(1 - Math.hypot(P.x - WALK_SLIT.x, P.z - WALK_SLIT.z) / 17, 0, 1), 1.3) : 0;
  if (!SLITRAIN.g) {
    if (k <= 0) return; const s = c.createBufferSource(), lay = (type, f, q, vol) => { const b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = vol; s.connect(b).connect(g).connect(SLITRAIN.g); };
    SLITRAIN.g = c.createGain(); SLITRAIN.g.gain.value = 0; s.buffer = AUDIO.noise; s.loop = true; lay('bandpass', 1900, 0.5, 0.085); lay('highpass', 5200, 0.6, 0.03); lay('lowpass', 420, 0.5, 0.045); s.start();
  }
  if (k > 0) { const o = noiseOut(); if (o !== SLITRAIN.out) { SLITRAIN.g.disconnect(); SLITRAIN.g.connect(SLITRAIN.out = o); } } // on the field, or in a film: the outlet of the moment (js/nature.js)
  SLITRAIN.g.gain.setTargetAtTime(k, c.currentTime, 0.4);
  if (k > 0.12 && (SLITRAIN.drop -= dt) <= 0) { SLITRAIN.drop = rnd2(0.09, 0.42) / (0.4 + k); const f = rnd2(900, 2300); voice('sine', f, f * 1.7, rnd2(0.03, 0.06), 0.028 * k * rnd2(0.4, 1), 0, rnd2(-0.6, 0.6), 0.003); }
}
function viewWalk(dt) {
  rainSound(dt); if (WALK.on) { GUIDE.idle = 0; GUIDE.want = null; } // nobody repeats the goal while he speaks
  const V = WALK.view; if (!V || WALK.world !== R.world) return; const want = WALK.on || WALK.film ? 1 : 0; WALK.dark += (want - WALK.dark) * Math.min(1, dt * 0.55); { const to = want || (stepIs('keys') && (PED.film || G.dialogue) ? (PED.film === 'still' ? 0.97 : PED.held ? 0.92 : 0.72) : 0); WALK.dusk = (WALK.dusk || 0) + (to - (WALK.dusk || 0)) * Math.min(1, dt * 0.7); walkDim(WALK.dusk); } if (WALK.words && !Voice.now && G.time > WALK.words) walkWords('');
  const S = V.slit, open = slitOpen(), sk = S.material.uniforms.k; sk.value += ((open ? 1 : 0) - sk.value) * Math.min(1, dt * 1.2); S.visible = sk.value > 0.01; S.material.uniforms.morn.value = slitDay() ? 1 : 0; S.material.uniforms.near.value = clamp((Math.hypot(R.camera.position.x - WALK_SLIT.x, R.camera.position.z - WALK_SLIT.z) - 2.2) / 1.4, 0, 1); // it never stands in the lens
  if (WALK.glove && WALK.glove.g.visible) { handLight(); WALK.lit = true; } else if (WALK.lit) { WALK.lit = false; R.lantern.color.set('#9fe8ff'); }
  const here = walkOwed() || WALK.on || WALK.film || vossSits(); if (!here) { if (WALK.man) WALK.man.m.visible = false; return; } if (!FHANDS.ask) askHands();
  const M = vossMan(); if (!M) return; const m = M.m, W = WALK, sits = vossSits() || W.film === 'sit'; m.visible = !(W.film === 'gone');
  if (Math.hypot(R.camera.position.x - WALK_B.x, R.camera.position.z - 26) > 90) { m.visible = false; return; }
  if (sits) {
    m.position.set(WALK_SEAT.x - 0.12, 0, WALK_SEAT.z + 0.02); m.rotation.y = -Math.PI / 2 + 0.25; if (m.userData.kind !== 'human') return; animateHuman(m, { speed: 0, idle: 'Idle_Loop' }, viewTime() * 0.6); { const u = m.userData, H = u.bones[u.base.ids.indexOf('hips')]; m.updateMatrixWorld(true); H.getWorldPosition(wkV); m.position.y += WALK_SEAT.h + 0.10 - (wkV.y - m.position.y); } m.updateMatrixWorld(true); const low = m.position.y, at = (x, y, z) => [x, y - low, z]; { const u = m.userData, b = u.bones[u.base.ids.indexOf('spine')]; if (b) { b.rotation.x += 0.30; b.updateMatrixWorld(true); } }
    for (const s of [-1, 1]) legTo(m, s < 0 ? 'R' : 'L', at(s * 0.17, WALK_SEAT.h + 0.10, 0.46), at(s * 0.16, 0.10, 0.44 + s * 0.05));
    armTo(m, 0, at(-0.30, WALK_SEAT.h + 0.32, 0.14), at(-0.17, WALK_SEAT.h + 0.215, 0.42), 1); armTo(m, 1, at(0.30, WALK_SEAT.h + 0.32, 0.12), at(0.19, WALK_SEAT.h + 0.205, 0.40), 1); const h = m.userData.head && m.userData.head.parent; if (h) h.rotation.x += 0.30; palmUp(m, 1);
  } else {
    const q = W.at || (W.at = { x: WALK_A.x, z: WALK_A.z, a: Math.PI }); m.position.set(q.x, 0, q.z); m.rotation.y = q.a; if (m.userData.kind !== 'human') return; animateHuman(m, { speed: W.v, idle: 'Idle_Loop' }, viewTime()); m.updateMatrixWorld(true);
    const F = W.finger ? Math.sin(clamp(viewAge(W.finger) / 2.1, 0, 1) * Math.PI) : 0, f = clamp(F * 1.6, 0, 1), r = W.reach || 0, back = W.draws ? 1 - clamp(W.draws * 2, 0, 1) : 1; // hands behind him; one finger; one glove in the rain
    armTo(m, 1, [mix(0.31, 0.30, r), mix(1.13, 1.10, r), mix(-0.14, 0.10, r)], [mix(0.03, 0.30, r), mix(0.98, 1.16, r), mix(-0.2, 0.50, r)], back); armTo(m, 0, [mix(-0.31, -0.33, f), mix(1.13, 1.12, f), mix(-0.14, 0.02, f)], [mix(-0.05, -0.46, f), mix(0.95, 1.34, f), mix(-0.21, 0.16, f)], back);
    if (F > 0.05) { const g = gripBones(m.userData, 'R'), index = ['indexR1', 'indexR2', 'indexR3'].map(id => m.userData.bones[m.userData.base.ids.indexOf(id)]); for (const b of g.fist) if (!index.includes(b.bone)) b.bone.quaternion.slerp(b.q, f * 0.9); }
    if (r > 0.02) palmUp(m, r, 'L'); if (W.look) lookTowards(m, W.look.x, W.look.y, W.look.z, W.look.k, -1);
  }
  if (!M.gloves) { M.gloves = true; for (const s of ['R', 'L']) gloveOver(m, s); }
}
// A palm turned to the sky.
function palmUp(m, k, side = 'R') {
  const g = gripBones(m.userData, side), b = f => m.userData.bones[m.userData.base.ids.indexOf(f + side + 1)], a = b('index'), c = b('pinky'), d = b('middle'); if (!g.hand || !a || !c || !d) return; m.updateMatrixWorld(true);
  const o = g.hand.getWorldPosition(new THREE.Vector3()), f = d.getWorldPosition(new THREE.Vector3()).sub(o).normalize(), s = a.getWorldPosition(new THREE.Vector3()).sub(c.getWorldPosition(new THREE.Vector3())).normalize(), n = s.clone().cross(f).normalize().multiplyScalar(side === 'L' ? -1 : 1); // this points out of the palm when the fingers go forward
  const F = new THREE.Vector3(0, -0.12, 1).transformDirection(m.matrixWorld), U = new THREE.Vector3(0, 1, 0), S = F.clone().cross(U).normalize(), A = new THREE.Matrix4().makeBasis(f, n, f.clone().cross(n)), B = new THREE.Matrix4().makeBasis(F, U.addScaledVector(F, -U.dot(F)).normalize(), F.clone().cross(U)), Q = new THREE.Quaternion().setFromRotationMatrix(B.multiply(A.transpose())); void S;
  setWorldQuat(g.hand, new THREE.Quaternion().slerp(Q, k || 1).multiply(g.hand.getWorldQuaternion(new THREE.Quaternion()))); g.hand.updateMatrixWorld(true);
}

// ---------- The walk itself ----------

function walkOff() { // hands the hero, the camera and the friends back
  walkWords(''); if (G.holdHero === walkHold) G.holdHero = null; if (CV.cam === walkCam) { CV.cam = null; R.cam.pos.copy(R.camera.position); R.cam.ready = false; if (G.player) R.cam.yaw = G.player.angle; }
  if (WALK.on) { G.hush = false; scoreRelease(); document.body.classList.remove('look-out'); } friendsStand();
  if (WALK.gun && G.prog && G.prog.weapons.includes(WALK.gun)) equipWeapon(WALK.gun, false); Object.assign(WALK, { on: false, stage: '', s: 0, i: 0, v: 0, t: 0, sayT: 0, hold: 0, reach: 0, finger: 0, draws: 0, look: null, at: null, gun: null, lines: null, side: 0, going: 0, film: null, beside: 0, stepT: 0, fresh: false });
}
function friendsSit() { // one finger, and they sit
  if (zapWith()) WALK.zap = true; if (kilnWith()) WALK.kiln = true;
}
function friendsStand() { if (BD.mode === 'sit') { BD.mode = ''; BD.planet = ''; } if (DG.mode === 'sit') dragonRests({ x: DG.x, z: DG.z, y: DG.y }); WALK.zap = WALK.kiln = false; }
function stepSitting(dt) {
  if (WALK.zap) { const x = 107.2 * PX, y = 40.4 * PX, d = dist(BD.x, BD.y, x, y); if (BD.mode !== 'sit') { buddyTo('sit', BD.x, BD.y); }
    if (d > 8) { const a = Math.atan2(y - BD.y, x - BD.x), v = Math.min(d * 2.2, 150); BD.x += Math.cos(a) * v * dt; BD.y += Math.sin(a) * v * dt; BD.a = lerpAngle(BD.a || 0, Math.PI / 2 - a, Math.min(1, dt * 7)); BD.speed = v; buddyClip(v > 60 ? 'run' : 'walk'); } else { BD.speed = 0; BD.a = lerpAngle(BD.a || 0, Math.PI, Math.min(1, dt * 4)); buddyClip('sit'); } }
  if (WALK.kiln) { const x = 101.8, z = 36.4, age = kilnAge(); if (DG.mode !== 'sit') { DG.puffing = null; dragonTo('sit', { x: DG.x, z: DG.z, y: DG.y, a: DG.a }); } const d = Math.hypot(DG.x - x, DG.z - z);
    if (d > 0.6 || DG.y > 0.25) { dragonClip('fly'); if (d > 0.6) flyTowards(x, z, clamp(d * 0.45 - 0.4, 0, 9), age === 3 ? 14 : 9, dt, 2.6); else { DG.y = Math.max(0, DG.y - dt * 2.4); } } else { DG.y = 0; DG.roll *= Math.pow(0.02, dt); DG.pitch *= Math.pow(0.02, dt); DG.a = lerpAngle(DG.a, 2.6, Math.min(1, dt * 1.6)); dragonClip(hasClip('sit') ? 'sit' : 'idle', false, 0.5); } }
}
// Nobody else is on this field while the two of you talk.
function walkClears() {
  const near = (x, y) => x / PX > 88 && y / PX < 68; G.enemies = G.enemies.filter(e => e.dead || e.storyBoss || !near(e.x, e.y)); G.packs = G.packs.filter(q => !near(q.x, q.y)); G.raidT = Math.max(G.raidT || 0, 90); G.combatT = 0;
}
function stepWalk(dt) {
  if (WALK.on && (!walkOwed() || !WALK.view)) walkOff();
  if (!walkOwed() || !WALK.view || WALK.world !== R.world || G.kart || G.warping) return; const W = WALK, p = G.player, x = p.x / PX, z = p.y / PX, d = Math.hypot(x - WALK_A.x, z - WALK_A.z);
  if (d < 60) walkClears(); const sat = W.zap || W.kiln; if (W.finger && !W.on && d > 45) { if (sat) friendsStand(); } /* you have turned round and gone somewhere else: they come with you, and sit down again when you are back */ else if (W.finger && (W.on || sat || d < 32)) friendsSit(); if (W.zap || W.kiln) stepSitting(dt); if (!W.at) W.at = { x: WALK_A.x, z: WALK_A.z, a: Math.PI };
  if (W.fresh === false && stepIs('voss') && !G.prog.story.flags.vossHail && !remarksBusy()) { G.prog.story.flags.vossHail = true; remark(VOSS_BACK); } // on the radio, as you land
  if (W.on || G.cine || G.dialogue || p.hp <= 0) return;
  if (d < 13 && !W.finger && z > WALK_A.z - 3) { W.finger = G.time; W.fresh = true; friendsSit(); sfx('step'); }
  const near = Math.hypot(x - W.at.x, z - W.at.z); if (near > (W.stage ? 3.2 : 4.0)) return;
  // From here the way is his. The keys still move you, but only along it.
  W.on = true; if (!W.lines) { W.lines = vossOpens(currentStep().walk); W.stage = 'greet'; W.t = 0; W.i = 0; W.say = 0; const s = G.prog.weapons.filter(id => WEAPONS[id].cls === 'spear').sort((a, b) => WEAPONS[b].tier - WEAPONS[a].tier)[0]; if (s && WEAPONS[G.prog.equipped].cls !== 'spear') { W.gun = G.prog.equipped; equipWeapon(s, false); } }
  if (G.grabbed) dropGrabbed(); toggleSneak(false); p.atkT = -1; p.dashT = 0; W.side = clamp(x - W.at.x, -2.0, -1.25); W.camT = 0; W.back = 0; G.holdHero = walkHold; CV.cam = walkCam; G.hush = true; scoreHush(1e4); document.body.classList.add('look-out'); input.keys.delete(' '); AIM.fire = false;
}
function walkHold(dt) { // called instead of the hero's own step
  const W = WALK, p = G.player, q = W.at; if (!walkOwed() || !q) { walkOff(); return; } W.t += dt; W.camT += dt; p.invuln = Math.max(p.invuln || 0, 0.5); p.kbx = p.kby = 0; p.atkT = -1; p.recoil = 0; p.dashT = 0; G.combatT = 0;
  walkAskStep(dt); const hx = p.x / PX, hz = p.y / PX, fire = held(' ') || AIM.fire, fwd = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0), lat = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  if (W.stage === 'drawn') { walkDrawn(dt, p, q, hx, hz); return; }
  // Beside him, and never far in front of him.
  W.side = clamp(W.side + lat * 0.8 * dt, -2.1, -1.2); const gap = hz - (q.z + 0.1), room = W.stage === 'walk' || W.stage === 'greet' ? 0.5 : 0.35; let v = fwd > 0 ? clamp((gap + room) * 1.7, 0, 2.0) : fwd < 0 ? -2.1 : 0; if (W.stage === 'greet' && fwd > 0) v = clamp(gap * 1.4, 0, 1.6);
  W.going = v > 0.15 ? 0.7 : Math.max(0, W.going - dt); const nz = Math.max(WALK_B.z - 0.35, hz - v * dt), want = q.x + W.side; let nx = hx + (want - hx) * Math.min(1, dt * (Math.abs(v) > 0.1 || lat ? 1.6 : 0)); p.x = nx * PX; p.y = nz * PX; keepOnLand(p);
  p.angle = lerpAngle(p.angle, v < -0.1 ? Math.PI / 2 : -Math.PI / 2 + (W.stage === 'lift' || W.stage === 'slit' ? 0.62 : 0.06), 1 - Math.pow(0.02, dt));
  if (hz - q.z > 9) { G.holdHero = null; CV.cam = null; R.cam.pos.copy(R.camera.position); R.cam.ready = false; R.cam.yaw = p.angle; W.on = false; G.hush = false; scoreRelease(); document.body.classList.remove('look-out'); return; } // you walk away; he stays where he is, and says nothing
  W.beside = Math.abs(gap) < 2.6;
  // An attack: the hand goes to the spear, and comes away again.
  if (W.stage !== 'lift') { if ((fire || p.bufAtk > 0) && G.time - (W.touch || -9) > 1.6) W.touch = G.time; p.bufAtk = 0; const u = G.time - (W.touch || -9); p.comboAt = u < 0.55 ? G.time - 1.2 : -9; }
  // Him.
  const go = W.stage === 'walk' && W.beside && W.going > 0 && W.s < WALK_LEN; W.v += ((go ? WALK_PACE : 0) - W.v) * Math.min(1, dt * (go ? 1.6 : 2.6)); if (W.stage === 'walk') { W.s = Math.min(WALK_LEN, W.s + W.v * dt); q.z = WALK_A.z - W.s; q.x = mix(WALK_A.x, WALK_B.x, W.s / WALK_LEN); if (W.v > 0.2 && (W.stepT -= dt * W.v) <= 0) { W.stepT = 0.62; vossStep(); } }
  const L = W.lines, w = L.length - 7, quiet = !walkBusy(), say = rest => { walkSay(L[W.i], rest); W.i++; };
  if (W.stage === 'greet') { if (W.t > 1.6 && quiet && W.beside) { if (W.i < w) say(0.9); else { say(0.7); W.stage = 'walk'; W.t = 0; G.kiln0 = 0; } } }
  else if (W.stage === 'walk') { const at = [2.4, 6.2, 12.2][W.i - w - 1]; if (at !== undefined && W.s >= at && quiet && W.beside) say([1.5, 1.9, 0][W.i - w - 1]); if (W.s >= WALK_LEN - 0.02 && quiet && W.i >= w + 4) { W.stage = 'slit'; W.t = 0; W.v = 0; } }
  else if (W.stage === 'slit') {
    q.a = lerpAngle(q.a, Math.PI + 0.62, Math.min(1, dt * 0.9)); const n = W.i - (w + 4); if (!W.beside) W.t = Math.min(W.t, 1.2); W.reach += ((W.t > 1.2 && n < 2 ? 1 : 0) - W.reach) * Math.min(1, dt * 1.7);
    if (n < 3) { if (quiet && W.beside && W.t > [3.4, 0, 0][n]) say([2.4, 2.0, 1.5][n]); } else if (n === 3 && quiet && W.beside) { W.i++; walkSay(pageSays('walk'), 0.9); } else if (n > 3 && quiet) { W.stage = 'lift'; W.t = 0; W.hold = 0; W.free = false; W.liftIdle = 0; W.liftHad = W.liftFar = false; input.keys.delete(' '); showLift(true); }
  } else if (W.stage === 'lift') {
    if (!fire || W.t > 1.5) W.free = true; p.bufAtk = 0; /* a key that was down already counts too, once the words can be read */ if (fire && W.free && W.beside) { W.hold += dt; p.comboAt = G.time; } else { W.hold = Math.max(0, W.hold - dt * 2); p.comboAt = -9; } liftBar(W.hold); liftHint(fire, dt);
    if (W.hold >= 1) { W.stage = 'drawn'; W.t = 0; W.draws = 0; showLift(false); AIM.fire = false; input.keys.delete(' '); walkSay(['voss', 'No. It is always no. Good. I would have thought less of you.'], 0.6); }
  }
}
function walkDrawn(dt, p, q, hx, hz) { // he turns, walks past you to the open field, and draws
  const W = WALK, T = W.t; p.comboAt = G.time; p.atkT = -1; const talk = walkBusy() && T < 9, to = T < 1.0 ? 0 : 1; if (to && !W.turnT) W.turnT = T; const d = Math.hypot(WALK_FIELD.x - q.x, WALK_FIELD.z - q.z), a = Math.atan2(WALK_FIELD.x - q.x, WALK_FIELD.z - q.z);
  if (to) { q.a = lerpAngle(q.a, d > 0.4 ? a : Math.atan2(hx - q.x, hz - q.z), Math.min(1, dt * 2.6)); const v = d > 0.3 ? 2.0 : 0; W.v += (v - W.v) * Math.min(1, dt * 2.2); q.x += Math.sin(a) * Math.min(d, W.v * dt); q.z += Math.cos(a) * Math.min(d, W.v * dt); if (W.v > 0.4 && (W.stepT -= dt * W.v) <= 0) { W.stepT = 0.78; vossStep(); } }
  p.angle = lerpAngle(p.angle, Math.atan2(q.z - hz, q.x - hx), Math.min(1, dt * 3)); if (d < 5) W.draws += dt * 0.5;
  if (d < 0.35 && !talk || T > 16) walkEnds();
}
function walkEnds() { G.prog.story.flags.walked = true; const p = G.player, gun = WALK.gun; showLift(false); walkOff(); p.angle = R.cam.yaw = Math.atan2(WALK_FIELD.z * PX - p.y, WALK_FIELD.x * PX - p.x); void gun; saveGame(); setGoal(true, 4); } // now the boss of js/story.js stands there
function walkSkip() { // the Captain's K: the talk is over, and he stands on the open field
  if (!walkOwed()) return false; if (!WALK.on) { WALK.finger = WALK.finger || G.time; } walkEnds(); return true;
}
function vossStep() { if (!AUDIO.ctx || !NATURE.out) return; hiss(0.09, 0.10, 'lowpass', 900, 260, 0, 0.12, 0.8); hiss(0.05, 0.05, 'bandpass', 2600, 1700, 0.03, 0.12, 0.9); }
// Low, behind the two of you, so that he and you are the same size against the disc.
const walkP = new THREE.Vector3(), walkL = new THREE.Vector3();
function walkCam(pos, look, dt) {
  const W = WALK, p = G.player, q = W.at, hx = p.x / PX, hz = p.y / PX; if (!q) return CAMERA_FOV; const s = clamp(W.s / WALK_LEN, 0, 1), y = terrainY(hx, hz), end = W.stage === 'slit' || W.stage === 'lift' ? clamp(W.t / 5, 0, 1) : W.stage === 'drawn' ? 1 : 0, e = easeIO(end), cx = (hx + q.x) / 2, cz = Math.max(hz, q.z);
  walkP.set(cx - 0.35 + 0.42 * e, y + mix(0.82, 1.22, e), cz + mix(6.4, 3.3, e)); walkL.set(cx + 0.15 - 0.09 * e, y + mix(2.55 + 0.5 * s, 1.72, e), cz - mix(4, 3, e));
  if (W.stage === 'drawn') { const k = easeIO(clamp((W.t - 0.8) / 2.6, 0, 1)), dx = q.x - hx, dz = q.z - hz, l = Math.hypot(dx, dz) || 1; wkQ.set(hx - dx / l * 2.7 + dz / l * 0.95, y + 1.55, hz - dz / l * 2.7 - dx / l * 0.95); const a0 = Math.atan2(walkP.x - hx, walkP.z - hz), a1 = Math.atan2(wkQ.x - hx, wkQ.z - hz), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), r = mix(Math.hypot(walkP.x - hx, walkP.z - hz), Math.hypot(wkQ.x - hx, wkQ.z - hz), k), a = a0 + da * k; walkP.set(hx + Math.sin(a) * r, mix(walkP.y, wkQ.y, k), hz + Math.cos(a) * r); walkL.lerp(wkQ.set(q.x, y + 1.35, q.z), k); }
  const k = W.camT < 0.05 ? 0 : 1 - Math.pow(W.stage === 'drawn' ? 0.004 : 0.09, dt || 0.016); if (!W.camP) { W.camP = pos.clone(); W.camL = pos.clone().add(R.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(6)); } if (W.camT < 0.05) { W.camP.copy(R.camera.position); W.camL.copy(R.camera.position).add(R.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(6)); W.fov = R.camera.fov; }
  W.camP.lerp(walkP, k); W.camL.lerp(walkL, k); W.fov = mix(W.fov || 50, 44, k * 0.6); pos.copy(W.camP); look.copy(W.camL); return W.fov;
}
// The one thing asked of you: a line of text, and a thin bar that fills while you hold.
function showLift(on) {
  let el = document.getElementById('lift-spear'); if (!el && on) { el = document.createElement('div'); el.id = 'lift-spear'; el.innerHTML = '<span></span><i></i>'; const css = document.createElement('style'); css.textContent = '#lift-spear { position: fixed; left: 50%; bottom: 13vh; transform: translateX(-50%); z-index: 30; padding: 8px 6px 12px; color: #e6dfd0; font-size: clamp(18px, 1.8vw, 25px); font-weight: 500; letter-spacing: 0.02em; text-shadow: 0 1px 10px #000, 0 0 3px #000; opacity: 0; transition: opacity 0.9s; pointer-events: none; } #lift-spear.on { opacity: 1; } #lift-spear.ask { bottom: 25vh; } #lift-spear { transition: opacity 0.9s, font-size 0.8s, color 0.8s; } #lift-spear.slow { font-size: clamp(24px, 2.5vw, 38px); color: #ffd592; animation: lift-slow 2.6s ease-in-out infinite; } @keyframes lift-slow { 50% { opacity: 0.6; } } #lift-spear.ask i { display: none; } #lift-spear i { position: absolute; left: 6px; right: 6px; bottom: 4px; height: 2px; background: #b08a4a; transform: scaleX(var(--h, 0)); transform-origin: 0 50%; }'; document.head.appendChild(css); document.body.appendChild(el); }
  if (!el) return; WALK.askT = 0; if (on) { el.classList.remove('ask', 'slow'); const s = el.querySelector('span'); if (s) s.textContent = `Lift the spear: hold ${K(' ')} or the left mouse button`; } el.classList.toggle('on', !!on); el.style.setProperty('--h', 0);
}
// R beside him: his voice goes on, and one line says what to do. The same line comes by itself, once, when somebody has stood still for a long time.
function walkAsk() {
  const W = WALK; if (W.stage === 'lift' || W.stage === 'drawn') return; showLift(true); const el = document.getElementById('lift-spear'), s = el && el.querySelector('span'); if (s) s.textContent = W.stage === 'slit' && W.beside ? 'Stand beside him and listen.' : `Walk beside him: hold ${K('w')}. If you stop, he stops.`; if (el) el.classList.add('ask'); W.askT = 5.5;
}
function walkAskStep(dt) { const W = WALK; if (W.askT > 0) { if ((W.askT -= dt) <= 0) showLift(false); } W.still = W.stage === 'walk' && W.going <= 0 ? (W.still || 0) + dt : 0; if (W.still > 14 && !W.asked && !walkBusy()) { W.asked = true; walkAsk(); } }
// He waits as long as you like. The line does not: after twenty seconds, or when somebody lets go too early, it grows; and whoever has stepped away from him, where holding does not count, is told to go back.
function liftHint(fire, dt) {
  const W = WALK, el = document.getElementById('lift-spear'), s = el && el.querySelector('span'); if (!s) return;
  if (W.liftHad && !fire) W.liftIdle = 99; W.liftHad = fire && W.free && W.beside; if (!W.liftHad) W.liftIdle += dt; el.classList.toggle('slow', W.liftIdle > 20);
  if (W.liftFar !== !W.beside) { W.liftFar = !W.beside; s.textContent = W.liftFar ? `Go back to him: hold ${K('w')}` : `Lift the spear: hold ${K(' ')} or the left mouse button`; }
}
function liftBar(k) { const el = document.getElementById('lift-spear'); if (el) el.style.setProperty('--h', clamp(k, 0, 1)); }

// ---------- After the fight ----------

function vossHand(extra, lines, done) {
  const W = WALK, p = G.player, S = WALK_SEAT, after = () => { done(); };
  if (!W.view || W.world !== R.world) { playDialogue([...extra, ...lines], after); return; }
  G.enemies = G.enemies.filter(e => e.dead); G.telegraphs.length = 0; G.projectiles.length = 0; G.combatT = 0; G.hush = true; scoreHush(1e4); stopMusic(); W.film = 'gone';
  const film = () => {
    const y = terrainY(S.x, S.z), hx = S.x - 3.0, hz = S.z + 1.5; p.x = hx * PX; p.y = hz * PX; p.angle = R.cam.yaw = Math.atan2(S.z - hz, S.x - hx); p.atkT = -1; p.dashT = 0; input.keys.clear(); AIM.fire = false; R.handsFree = true; W.film = 'sit'; let H = vossGlove(); const hand = { x: S.x - 0.72, y: y + 0.86, z: S.z + 0.1 }; H.g.position.set(hand.x, hand.y - hillAt(hand.x, hand.z), hand.z); H.g.rotation.y = -Math.PI / 2 + 0.25; H.g.visible = false; R.scene.add(H.g); W.glove = H;
    playCine([
      { dur: 8.6, fov: 36, start: () => filmSay(...lines[0]), at: (t, pos, look) => { const k = easeIO(t); pos.set(S.x - 5.6 + k * 0.3, y + 0.95, S.z + 4.4 - k * 0.5); look.set(S.x - 1.2, y + 1.2, S.z - 0.6); } },
      { dur: 4.8, fov: 30, start: () => filmSay(...lines[1]), at: (t, pos, look) => { const k = easeIO(t); pos.set(S.x - 2.9 + k * 0.12, y + 1.32, S.z - 1.3); look.set(S.x - 0.25, y + 1.02, S.z + 0.05); } },
      { dur: 13.5, fov: 21, start: () => { if (!H.fine && FHANDS.h) { const o = H.g; H = vossGlove(); H.g.position.copy(o.position); H.g.rotation.copy(o.rotation); R.scene.add(H.g); o.removeFromParent(); freeMade(o); W.glove = H; } H.g.visible = true; if (W.man) W.man.m.visible = false; W.film = 'gone'; }, tick: (t, dt) => { MOOD.thunder = 0; if (t > 0.10 && !H.said) { H.said = true; filmSay(...lines[2]); } { const k = clamp((t - 0.12) / 0.26, 0, 1); H.open(easeIO(k), t * 13.5, k); } },
        at: (t, pos, look) => { const k = easeIO(t); pos.set(hand.x - 0.62 + k * 0.05, hand.y + 0.34 + k * 0.03, hand.z + 0.30 - k * 0.04); look.set(hand.x - 0.06, hand.y + 0.0, hand.z + 0.01); } },
      { dur: 9.4, fov: 40, start: () => { H.g.visible = false; W.film = 'sit'; filmSay(...lines[3]); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(S.x + 1.5 - k * 0.1, y + 1.15 + k * 0.1, S.z - 1.7); look.set(S.x - 2.0, y + 1.25, S.z + 1.2); } },
      ...(lines[4] ? [{ dur: 9.2, fov: 40, start: () => { G.prog.story.flags.vossGone = true; p.x = (S.x - 2.2) * PX; p.y = (S.z + 2.9) * PX; p.angle = R.cam.yaw = Math.atan2(WALK_SLIT.z - S.z - 2.9, WALK_SLIT.x - S.x + 2.2); filmSay(...lines[4]); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(S.x - 1.4 - k * 0.25, y + 1.5, S.z + 1.9 - k * 0.3); look.set(WALK_SLIT.x, y + 1.7 + k * 0.5, WALK_SLIT.z); } }] : []), // R13: only rain, a hand wide. Whoever turns round finds the stone empty: he went first
    ], () => { H.g.removeFromParent(); returnHands(); freeMade(H.g); W.glove = null; W.film = null; R.handsFree = false; G.hush = false; scoreRelease(); R.cam.ready = false; after(); }, { rare: true });
  };
  if (extra.length) playDialogue(extra, film); else film();
}

// ---------- A closed fist, and nothing in it ----------

// A right hand in thin black leather, palm to the sky, lying on a knee. Palm +y, fingers +z, the thumb on the -x side.
const GLOVE_F = [[-0.031, 0.089, 0.041, 0.025, 0.021, 0.0102], [-0.0095, 0.094, 0.045, 0.029, 0.022, 0.0106], [0.0125, 0.090, 0.042, 0.027, 0.021, 0.0101], [0.0330, 0.081, 0.033, 0.020, 0.019, 0.0088]]; // x, knuckle z, three lengths, thickness
BODIES.voss_glove = { cell: 0.0031, soft: 0.009, hide: 'hide', sculpt(S) {
  const L = () => S.paint('#3a343c', { rough: 0.4, detail: 0.8 }), k = 0.007; S.bone('w', 0, 0, 0); L();
  S.block('w', [0, -0.004, 0.052], [0.040, 0.012, 0.040], 0.011, 0.01); S.ball('w', [-0.020, 0.006, 0.030], [0.018, 0.012, 0.026], 0.012, [0, 0.35, 0]); S.ball('w', [0.024, 0.005, 0.030], [0.013, 0.010, 0.028], 0.012); S.ball('w', [0, 0.003, 0.082], [0.036, 0.009, 0.011], 0.01); S.limb('w', [0, -0.004, 0.016], [0, -0.006, -0.045], 0.0255, 0.0275, 0.016);
  GLOVE_F.forEach(([x, z, a, b, c, r], i) => { S.bone(`f${i}a`, x, 0, z, 'w'); S.bone(`f${i}b`, x * 1.05, 0, z + a, `f${i}a`); S.bone(`f${i}c`, x * 1.08, 0, z + a + b, `f${i}b`); L(); S.limb(`f${i}a`, [x, -0.002, z - 0.008], [x * 1.05, 0, z + a], r * 1.1, r, k); S.limb(`f${i}b`, [x * 1.05, 0, z + a], [x * 1.08, 0, z + a + b], r, r * 0.95, k); S.limb(`f${i}c`, [x * 1.08, 0, z + a + b], [x * 1.09, 0, z + a + b + c], r * 0.95, r * 0.82, k); });
  S.bone('ta', -0.028, 0.002, 0.026, 'w'); S.bone('tb', -0.053, 0.006, 0.054, 'ta'); S.bone('tc', -0.066, 0.008, 0.081, 'tb'); L(); S.limb('ta', [-0.026, 0.002, 0.024], [-0.053, 0.006, 0.054], 0.0155, 0.0128, 0.012); S.limb('tb', [-0.053, 0.006, 0.054], [-0.066, 0.008, 0.081], 0.0125, 0.0112, k); S.limb('tc', [-0.066, 0.008, 0.081], [-0.073, 0.009, 0.103], 0.0112, 0.0092, k);
  S.paint('#0f0d12', { rough: 0.6, detail: 0 }); S.hoop('w', [0, -0.006, -0.040], 0.0275, 0.0026, 0.002, [Math.PI / 2, 0, 0]); // the hem of the glove
  return {};
} };
// Cloth close by: a skin swept along a line. at(u, a, s) says how far from the line it lies (metres) and how much light gets in there (0..1).
const crease = (x, y) => (Math.sin(x * 1.7 + 1.3 * Math.sin(y * 0.9 + 0.7)) + Math.sin(y * 1.3 + 1.7 * Math.sin(x * 1.1 + 2.1)) + 0.6 * Math.sin(x * 2.9 - y * 2.3 + 1.1)) / 2.6; // slow wandering, -1..1, so that no fold repeats
const foldAt = (p, sharp = 0.75) => Math.pow(Math.abs(Math.sin(p)), sharp); // round ridges, narrow valleys
function clothSkin(line, nu, na, at, mat, a0 = 0, a1 = Math.PI * 2) {
  const C = new THREE.CatmullRomCurve3(line.map(q => new THREE.Vector3(...q))), L = C.getLength(), closed = a1 - a0 > 6.28, P = [], K = [], I = [], X = new THREE.Vector3(1, 0, 0), c = new THREE.Vector3(), T = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), cols = closed ? na : na + 1;
  for (let i = 0; i <= nu; i++) { const u = i / nu; C.getPointAt(u, c); C.getTangentAt(u, T); side.copy(X).addScaledVector(T, -X.dot(T)).normalize(); up.crossVectors(T, side).normalize(); // up: away from the ground when the line runs towards +z
    for (let j = 0; j < cols; j++) { const a = a0 + (a1 - a0) * j / na, [r, k] = at(u, a, u * L), x = Math.cos(a) * r, y = Math.sin(a) * r; P.push(c.x + side.x * x + up.x * y, c.y + side.y * x + up.y * y, c.z + side.z * x + up.z * y); K.push(k, k, k); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) { const q = (j + 1) % (closed ? na : na + 9), A = i * cols + j, B = i * cols + q; I.push(A, B, A + cols, B, B + cols, A + cols); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
function vossCloth() { // his forearm: a sleeve that has been worn for years, its cuff turned up. Nothing of him behind the hand, only the dark stones below
  const g = new THREE.Group(), few = GFX.quality === 'light', n = few ? 0.5 : 1, S = THREE.DoubleSide, coat = scanMaterial('#93806f', 'cloth', 0.11, { roughness: 0.94, vertexColors: true, side: S }), red = scanMaterial('#9a2a2e', 'cloth', 0.1, { roughness: 0.7, vertexColors: true, side: S });
  const arm = [[0.012, 0.030, -0.42], [0.012, 0.002, -0.30], [0.006, -0.006, -0.18], [0.002, -0.008, -0.052]];
  // The sleeve: pushed together above the cuff, so the folds lie across and lean; smooth where it is stretched over the arm.
  g.add(clothSkin(arm, 170 * n | 0, 96 * n | 0, (u, a, s) => { const q = crease(a * 1.1 + 3, s * 9), w = s * 66 + 1.7 * Math.sin(a + 0.6) + q * 3.4, v = s * 118 - 1.3 * Math.sin(a - 0.9) + q * 5 + 2, on = clamp(0.35 + crease(a * 0.8 + 9, s * 14 + 4) * 1.3, 0, 1), f = foldAt(w, 0.62) * (0.45 + 0.55 * on), t = foldAt(v, 0.7) * on, loose = 0.4 + 0.6 * clamp(0.55 - 0.6 * Math.sin(a) + 0.35 * Math.cos(a), 0, 1), near = 0.4 + 0.6 * easeIO(clamp((u - 0.3) / 0.45, 0, 1)), A = 0.0105 * loose * near; return [0.0385 + (1 - u) * 0.013 + A * f + A * 0.28 * t, 1 - 0.68 * (1 - f) * (0.4 + 0.6 * loose * near) - 0.12 * (1 - t)]; }, coat));
  // The cuff: a second layer outside, thick at the hem, with its red cord.
  const cuff = [[0.006, -0.006, -0.158], [0.003, -0.008, -0.10], [0.002, -0.008, -0.046]], hem = a => 0.0012 * Math.sin(3 * a + 1) + 0.0010 * Math.sin(5 * a);
  g.add(clothSkin(cuff, 30 * n | 0, 72 * n | 0, (u, a) => { const f = foldAt(u * 2.2 + 1.3 * Math.sin(a + 0.4) + 0.4, 0.9), lip = Math.sqrt(clamp((1 - u) / 0.05, 0, 1)), in0 = Math.sqrt(clamp(u / 0.06, 0, 1)); return [0.0405 + 0.0095 * in0 * (0.55 + 0.45 * lip) + 0.0022 * f + hem(a), (0.62 + 0.38 * f) * (0.45 + 0.55 * in0)]; }, coat));
  g.add(clothSkin([[0.002, -0.008, -0.046], [0.002, -0.008, -0.075], [0.003, -0.008, -0.12]], 6, 48 * n | 0, (u, a) => [0.0445 - 0.004 * u + hem(a), 0.55 * Math.pow(1 - u, 2)], coat)); // its inside goes dark
  g.add(clothSkin([[0.0024, -0.008, -0.0590], [0.0024, -0.008, -0.0530]], 6, 72 * n | 0, (u, a) => [0.0496 + 0.0028 * Math.sin(u * Math.PI) + hem(a), 0.7 + 0.3 * Math.sin(u * Math.PI)], red));
  return g;
}
const handAt = new THREE.Vector3();
function handLight() { // the hour grows dark round his hand; one low light from the side, across the folds and along the fingers
  const H = WALK.glove, p = G.player, u = R.skyUniforms;
  R.sun.intensity *= 0.24; R.hemi.intensity *= 0.24; if (R.rim) R.rim.intensity *= 0.5; if (u) { u.top.value.multiplyScalar(0.7); u.horizon.value.multiplyScalar(0.7); }
  handAt.set(-0.20, 0.42, -0.26).applyEuler(H.g.rotation).add(H.g.position); R.lantern.position.copy(handAt); R.lantern.position.y += hillAt(H.g.position.x, H.g.position.z) - hillAt(p.x / PX, p.y / PX); R.lantern.intensity = 4; R.lantern.distance = 1.15; R.lantern.color.set('#e2e4ea'); // it ends before it reaches the stones
}
function palmFloor(F, spot) { // where the drops come to rest: the skin of the open hand under each of them
  const m = F.mesh.glove_r, P = m.geometry.attributes.position, v = new THREE.Vector3(), inv = new THREE.Matrix4(), top = spot.map(() => -1); F.pose('r', 'open'); F.root.parent.updateMatrixWorld(true); m.skeleton.update(); inv.copy(F.root.parent.matrixWorld).invert();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); m.boneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); spot.forEach((s, j) => { if (Math.hypot(v.x - s[0], v.z - s[2]) < 0.009 && v.y > top[j]) top[j] = v.y; }); }
  spot.forEach((s, j) => { if (top[j] > -0.5) s[1] = top[j] - 0.0004; });
}
function vossGlove() {
  const g = new THREE.Group(), F = borrowHands(g, '', 'glove'); let u = null; if (F) { F.r.position.set(0, 0, 0); F.r.rotation.set(0, 0, Math.PI); F.mesh.glove_r.material.color.setScalar(3.4); F.root.updateMatrixWorld(true); } else try { const m = makeSculpted('voss_glove'); u = m.userData; if (u.skin) u.skin.frustumCulled = false; g.add(m); } catch (e) { u = null; } g.add(vossCloth());
  // The rain that falls into it: threads, small rings where they land, and beads that stay.
  const P = [], Q = [], E = [], I = [], rnd = seededRandom(5), N = GFX.quality === 'light' ? 16 : 40; for (let i = 0; i < N; i++) for (const kind of [0, 1]) { if (kind && !(Math.abs(P[P.length - 12]) < 0.034 && P[P.length - 10] > 0.012 && P[P.length - 10] < 0.092)) continue; const b = P.length / 3, x = (rnd() - 0.5) * 0.17, z = -0.01 + rnd() * 0.19, s = rnd(); if (kind) { P.splice(b * 3); } for (const [c, d] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const px = kind ? P[(b - 4) * 3] : x, pz = kind ? P[(b - 4) * 3 + 2] : z; P.push(px, 0, pz); Q.push(c, d); E.push(kind, kind ? E[(b - 4) * 2 + 1] : s); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('q', new THREE.Float32BufferAttribute(Q, 2)); q.setAttribute('e', new THREE.Float32BufferAttribute(E, 2)); q.setIndex(I);
  const rain = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { T: { value: 0 }, k: { value: 1 }, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + 'uniform float T; attribute vec2 q, e; varying vec2 vQ; varying float vK, vS; void main() { vQ = q; vK = e.x; float s = fract(T * 0.75 + e.y * 7.0); vS = s; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz); vec2 to = normalize(cameraPosition.xz - w.xz); vec3 side = vec3(to.y, 0.0, -to.x); if (e.x < 0.5) { float f = min(s / 0.4, 1.0); w.y += 0.012 + (1.0 - f) * 0.75 + q.y * 0.075; w.xyz += side * q.x * 0.0011; } else { float r = 0.002 + max(0.0, s - 0.4) * 0.011; w.xz += vec2(q.x, q.y * 2.0 - 1.0) * r; w.y += 0.0115; } gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float k; varying vec2 vQ; varying float vK, vS; void main() { vec3 day = vec3(0.66, 0.76, 0.84); float a; if (vK < 0.5) a = step(vS, 0.4) * (1.0 - abs(vQ.x)) * smoothstep(0.0, 0.25, vQ.y) * smoothstep(1.0, 0.6, vQ.y) * 0.75; else { float r = length(vec2(vQ.x, vQ.y * 2.0 - 1.0)); a = step(0.4, vS) * smoothstep(0.62, 0.84, r) * smoothstep(1.0, 0.88, r) * smoothstep(0.75, 0.4, vS) * 0.4; } gl_FragColor = vec4(day, a * k); }' })); rain.frustumCulled = false; rain.renderOrder = 5; g.add(rain);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#4a5258', roughness: 0.04, metalness: 0.35, emissive: '#1a2228', emissiveIntensity: 0.4 }), 26), spot = []; for (let i = 0; i < 26; i++) spot.push([(rnd() - 0.5) * 0.062, 0.0085, 0.025 + rnd() * 0.055, 0.0007 + rnd() * 0.0012, 0.3 + rnd() * 0.65]); beads.frustumCulled = false; g.add(beads);
  const M4 = new THREE.Matrix4(), B = u && u.bones;
  const open = (k, t = 0, u1 = k) => { if (F) { F.pose('r', 'fist', 'open', u1); F.r.rotation.set(Math.sin(t * 9.1) * 0.006 + Math.sin(t * 14.7) * 0.004, 0, Math.PI + Math.sin(t * 1.1) * 0.012); }
    rain.material.uniforms.T.value = t; spot.forEach(([x, y, z, r, at], i) => { const s = r * clamp((k - at) * 5, 0, 1) || 1e-5; beads.setMatrixAt(i, M4.makeScale(s, s * 0.55, s).setPosition(x, y, z)); }); beads.instanceMatrix.needsUpdate = true;
    if (!B || !B.f0a) return; const shake = Math.sin(t * 9.1) * 0.010 + Math.sin(t * 14.7) * 0.006;
    for (let i = 0; i < 4; i++) { const f = 1 - easeIO(clamp(k * 1.45 - (3 - i) * 0.13, 0, 1)), rest = 0.16 + i * 0.06; B[`f${i}a`].rotation.set(-(1.38 * f + rest * (1 - f)) + shake, 0, (i - 1.4) * -0.05 * (1 - f)); B[`f${i}b`].rotation.x = -(1.62 * f + (rest + 0.12) * (1 - f)); B[`f${i}c`].rotation.x = -(0.95 * f + rest * (1 - f)); }
    const f = 1 - easeIO(clamp(k * 1.6, 0, 1)); B.ta.rotation.set(-0.55 * f - 0.05, 0.55 * f - 0.05, 0.25 * f); B.tb.rotation.set(-0.35 * f - 0.08, 0.75 * f, 0); B.tc.rotation.set(-0.15 * f - 0.08, 0.6 * f, 0);
  };
  if (F) palmFloor(F, spot); open(0, 0); return { g, open, said: false, fine: !!F };
}
