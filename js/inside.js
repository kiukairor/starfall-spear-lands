// Places of their own on Earth: the cellars, the root, the room (js/under.js, js/root.js, js/room.js). Each has a scene, a floor one
// walks on and a camera over the shoulder; the town outside is not drawn meanwhile. It runs in the slot of a flight (G.flight), so
// pause, captions, sound and the Captain's K know it already.
//
//   goInside(id, def, done) -> F     done({ skipped }) once, back in the town
//     def.build(F)                   put things into F.scene; set F.P.x, y, z, F.yaw
//     def.floor(x, z, y, F)          height of the ground there, or null for a wall
//     def.eye(F, position)           may move the eye (kept over the water, say)
//     def.step(F, dt)  def.view(F, dt)   def.help(F) for R   def.speed, def.jump, def.fog, def.light
//   leaveInside(F)                   fades out and ends it

const INSIDE = { r: 0.3 };
const insideOn = () => !!(G.flight && G.flight.inside);
function insideShell(id, def) { const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.06, def.far || 160); return { road: true, inside: true, race: 'earth-' + id, caught: true, def, T: { quiet: false, shade: !!def.shade, half: 8 }, opts: {}, K: null, hills: HILL.slice(), scene: s, camera: cam, t: 0, run: 0, s: 0, foes: [], place: 1, ticks: 0, talk: { queue: [], t: 0.6, line: null, age: 0, n: 0, text: '' }, P: { x: 0, y: 0, z: 0, vy: 0, a: 0, v: 0, air: 0 }, yaw: 0, said: {}, tasks: [], zoom: 1 }; }
function insideFill(F) {
  const def = F.def, s = F.scene; F.sun = new THREE.DirectionalLight(def.sky || '#8fa4c0', def.sunK ?? 0); F.sun.position.set(-20, 60, 30); F.sunAt = F.sun.position.clone().normalize(); s.add(F.sun, F.sun.target); s.add(F.amb = new THREE.HemisphereLight(def.up || '#5a6a80', def.down || '#1a1512', def.amb ?? 0.35)); s.fog = new THREE.Fog(def.fog || '#05070a', def.near ?? 6, def.end ?? 40); s.background = new THREE.Color(def.fog || '#05070a');
  F.hero = makeHeroModel(G.prog.avatar); F.hero.traverse(o => { if (o.isMesh) o.castShadow = true; }); s.add(F.hero);
  F.aria = makeAriaLight(); F.aria.scale.setScalar(def.ariaSize || 0.8); s.add(F.aria); F.lamp = new THREE.PointLight(def.lampColor || '#a8dcff', def.lamp ?? 2.2, def.lampFar || 13, 1.6); s.add(F.lamp); if (def.back) { F.backL = new THREE.PointLight(def.lampColor || '#a8dcff', def.back, 1.9, 1); s.add(F.backL); } // where the lamp floats ahead of you, your own back would be a black shape
  if (!F.ahead) insideOwn(F); def.build(F);
}
// what stands around the hero is dark; the hero is not: the light of the town outside, on this body only, and given back at the end
const insideOwns = F => { const L = []; F.hero.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) if (m.isMeshStandardMaterial && !m.envMap && !L.some(q => q[0] === m)) L.push([m, o]); }); return L; };
function insideOwn(F) { F.own = insideOwns(F).map(([m]) => { const k = m.envMapIntensity; m.envMap = R.scene.environment; m.envMapIntensity = F.def.hero ?? 0.6; m.needsUpdate = true; return [m, k]; }); }
// Ready beforehand. While somebody still tells you about a place, it is built unseen (insideAhead), and its programs go to the graphics chip one at a time (insideAheadStep, once a picture, from the
// town and from every place of its own). goInside finds it in the pocket; without this the boat trip began with four seconds of white. A build must not touch the world outside while F.ahead
// is set: what it borrows from there it takes in F.late, a list of things to do at the start.
const POCKET = { F: null, key: '', L: [], next: 0, probes: [], town: [], world: null };
// The same for a thing in the town that is built long before anybody sees it (the football cage, what falls in a tremor, the hall of the race): its programs, one at a time, while one walks.
function townAhead(root, last) { /* last: it can wait until everything else is ready */ const Q = POCKET, L = []; if (Q.world !== R.world) { Q.world = R.world; Q.town = []; Q.next = performance.now() + 1500; /* fog and surroundings are there by then */ } root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m && m.visible) L.push(Object.assign([o, m], { last })); }); const at = last ? -1 : Q.town.findIndex(q => q.last); Q.town.splice(at < 0 ? Q.town.length : at, 0, ...L); }
const insideKey = id => { const E = earthProg(); return JSON.stringify([id, G.prog.avatar, GFX.quality, easyWay(), E.tries, E.forms, E.canal, R.world && R.world.uuid]); };
function insideAhead(id, def, also = []) {
  if (!R.renderer || typeof blGive !== 'function' || !HUMANS.ready) return; const key = insideKey(id), Q = POCKET; if (Q.F && Q.key === key) return; insideDrop(); const yaw = R.cam.yaw, F = insideShell(id, def); F.ahead = true; F.late = [];
  try { insideFill(F); } catch (e) { console.warn('ahead', id, e); F.scene.clear(); return; } finally { R.cam.yaw = yaw; } Q.F = F; Q.key = key; Q.next = 0; const done = new Set(), L = [], T = [];
  const put = (o, m) => { if (!m || !m.visible) return; const k = [m.uuid, !!o.isInstancedMesh, !!(o.isInstancedMesh && o.instanceColor), !!o.isSkinnedMesh].join(); if (done.has(k)) return; done.add(k); L.push([o, m]); for (const n in m) { const t = m[n]; if (t && t.isTexture && !done.has(t)) { done.add(t); if (!t.isRenderTargetTexture && t.version > 0 && t.image && t.image.complete !== false && !R.renderer.properties.get(t).__webglTexture) T.push(t); } } };
  const own = insideOwns(F), look = o => { for (const m of o.material ? [].concat(o.material) : []) if (!own.some(q => q[0] === m)) put(o, m); }; F.scene.traverse(look); for (const g of also) if (g) g.traverse(look);
  Q.probes = own.map(([m, o]) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = m.userData; c.envMap = R.scene.environment; L.push([Object.create(o, { material: { value: c } }), c]); return c; }); // your own body, as it will be lit there, without touching the one that stands in the town
  Q.L = L.concat(T);
}
function insideGive() { const Q = POCKET, S = R.scene, C = R.camera; R.scene = Q.F.scene; R.camera = Q.F.camera; try { blGive(Q.L); } finally { R.scene = S; R.camera = C; } }
// Is a program still in work on the card, whoever asked for it? One alone costs a picture of 0.05 s, three at a time stood in each other's way and held the game for 0.4 s. So what nobody waits for yet is asked for only when the card is free. A driver that does not say so within two seconds is not waited for.
const CARD_WORK = { done: new WeakSet(), since: 0 };
function cardBusy() {
  if (!BEGUN.ext || BEGUN.off) return false; const gl = R.renderer.getContext(), now = performance.now(); for (const P of R.renderer.info.programs) if (P.program && !CARD_WORK.done.has(P)) { if (gl.getProgramParameter(P.program, READY_DONE)) { CARD_WORK.done.add(P); continue; } if (!CARD_WORK.since) CARD_WORK.since = now; if (now - CARD_WORK.since < 2000) return true; CARD_WORK.done.add(P); } CARD_WORK.since = 0; return false;
}
function insideAheadStep() {
  const Q = POCKET, now = performance.now(); if (now < Q.next || !R.renderer || typeof blGive !== 'function' || typeof READY === 'object' && READY.on || TL.on) return; /* behind a cover everything is made anyway; and nothing is during the race, where a stop hurts */ if (Q.town.length && Q.world !== R.world) Q.town = []; if (Q.town.length && !G.flight && POST.rt) { const P = R.renderer.info.programs, n = P.length; if (cardBusy()) return; blGive(Q.town); Q.next = now + (P.length > n ? 250 : 60); return; }
  if (!Q.F) return; if (Q.F.world0 && Q.F.world0 !== R.world) { insideDrop(); return; } Q.F.world0 = R.world; if (!Q.L.length) return; Q.next = now + 40; insideGive();
}
function insideProbes(L) { for (const m of L) m.dispose(); L.length = 0; }
function insideDrop() { const Q = POCKET, F = Q.F; Q.F = null; Q.key = ''; Q.L = []; insideProbes(Q.probes); if (!F) return; F.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); const m = o.material; if (m && m.userData && m.userData.once) { if (m.map) m.map.dispose(); m.dispose(); } }); F.scene.clear(); }
function goInside(id, def, done = () => {}) {
  if (G.flight) return null; if (G.kart) exitKart('time'); const Q = POCKET, was = Q.F && Q.key === insideKey(id) ? Q.F : null; if (was) { while (Q.L.length) insideGive(); /* whoever talked fast: the rest at once, the chip works on several at a time */ const probes = Q.probes.splice(0); setTimeout(() => insideProbes(probes), 4000); Q.F = null; } else if (Q.F) insideDrop();
  const F = was || insideShell(id, def); F.hills = HILL.slice(); F.onDone = r => { G.earthIn = null; for (const [m, k] of F.own || []) { m.envMap = null; m.envMapIntensity = k; m.needsUpdate = true; } done({ skipped: !!r.skipped, left: !!F.left }); };
  G.flight = F; HILL.fill(0); hideScreen('hud'); if (was) { F.ahead = false; insideOwn(F); for (const f of F.late) f(); } else insideFill(F); F.cy = F.P.y; F.cp = null; R.cam.yaw = F.yaw; LOOK.tilt = 0; G.earthIn = id;
  $('flight-hud').classList.remove('last', 'scene', 'quiet', 'racing'); $('flight-hud').classList.add('road'); $('flight-choice').classList.add('hidden'); $('flight-radio').classList.remove('on'); showScreen('flight-hud'); F.free = stepInside; cloudWhite(1); requestAnimationFrame(() => requestAnimationFrame(() => cloudWhite(0, 1.4))); input.keys.clear(); AIM.fire = false; G.hush = !!def.hush; return F;
}
function leaveInside(F, skipped) { if (F.leaving || F.done) return; F.leaving = 0.001; F.skipped = skipped; cloudWhite(1); }
const insideSay = (F, k, ...L) => { if (F.said[k]) return false; F.said[k] = 1; radio(F, L); return true; };
// B: out again, whenever you like, and what you have reached is kept (def.keep). The line for it comes once at the beginning, and again with R.
//   def.leave: what it is called, 'go back up'; def.mark(F): changes when somebody gets further; whoever does not is helped as with R
function insideWays(F, dt) {
  const D = F.def, b = held('b') && !F.bWas; F.bWas = held('b'); if (D.keep && (F.keepT = (F.keepT || 0) - dt) < 0) { F.keepT = 1; D.keep(F); }
  if (D.leave) { if (b && F.t > 1 && !F.out && !F.hold0) { if (D.keep) D.keep(F); F.left = true; leaveInside(F); return; } if (F.t > (D.leaveT || 14) && insideQuiet(F)) insideHint(F, 'b', `${K('b')}: ${D.leave}. Nothing is lost.`); if (held('r')) F.said['h-b'] = 0; }
  if (D.mark && !F.hold0) { const m = D.mark(F), c = challenge(); if (m !== F.markWas) { F.markWas = m; F.markT = 0; } else if (insideQuiet(F) && (F.markT = (F.markT || 0) + dt) > (c === CHALLENGE.gentle ? 22 : c === CHALLENGE.breaker ? 120 : 55) * (D.markK || 1)) { F.markT = 0; F.markN = (F.markN || 0) + 1; if (D.still) D.still(F); else if (D.help) D.help(F); } }
}
// For whoever wants to be guided (js/leads.js): one line that stays, what to do now (def.lead), and the small light always ahead (def.help, or def.still where R only repeats a word).
function insideLead(F, dt) {
  const D = F.def, on = guided() && D.lead && !F.leaving && !F.out && !F.done, A = on && !F.hold0 && F.ariaTo, off = A ? angleOff(F.yaw, Math.atan2(A.z - F.P.z, A.x - F.P.x)) : 0; let w = on ? D.lead(F) : '';
  if (A && /^Follow the small light/.test(w) && (F.leadOff = Math.abs(off) > (F.leadOff ? 0.6 : 0.95))) w = w.replace('light', `light, ${Math.abs(off) > 2.3 ? 'behind you' : off > 0 ? 'on your right' : 'on your left'}`);
  // Three minutes and not one thing further: it can be done for you (where def.does says so; never what is a talk or a film).
  const got = F.H ? F.H.n : F.J ? Math.floor(F.J.s / 20) : F.level || 0; if (got !== F.gotWas) { F.gotWas = got; F.gotT = 0; } if (on && !F.hold0 && !F.talk.line) F.gotT = (F.gotT || 0) + dt; F.offer = on && D.does && F.gotT > 180; const wo = w + (F.offer && w ? '|' : '');
  if (wo !== F.leadHad) { F.leadHad = wo; F.leadWas = w; const q = $('inside-lead'); if (q) { q.innerHTML = keyCaps(w || '') + (wo !== w ? `<div class="lead-y"><kbd>${esc(K('y'))}</kbd>Do it for me</div>` : ''); q.classList.toggle('on', !!w); } }
  if (on && D.ahead && !F.hold0 && F.t > 3 && (D.live || !F.ariaTo || !F.ariaAt && Math.hypot(F.ariaTo.x - F.P.x, F.ariaTo.z - F.P.z) < 1.5)) D.ahead(F);
  if (A && !(F.turnT > 1.4)) { F.turnT = (F.turnT || 0) + dt; R.cam.yaw = F.yaw = F.yaw + off * Math.min(1, dt * 3); } // the first time you are turned to it; afterwards the words say where it is
}
const insideQuiet = F => !F.talk.line && !F.talk.queue.length;
function insideHint(F, k, text) { if (F.said['h-' + k] || guided() && F.def.lead && !/^(b|run|c)$/.test(k)) return; F.said['h-' + k] = 1; toast(text, '#fff', 4200, true); }
// One step of a body with a radius: straight on, or along the wall.
function insideWalk(F, dx, dz) {
  const P = F.P, f = F.def.floor, r = INSIDE.r, free = (x, z) => { const y = f(x, z, P.y, F); if (y === null || y - P.y > 0.55 && !P.air) return null; for (let i = 0; i < 6; i++) { const a = i * TAU / 6, q = f(x + Math.cos(a) * r, z + Math.sin(a) * r, P.y, F); if (q === null) return null; } return y; };
  for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) { if (!a && !b) continue; const y = free(P.x + a, P.z + b); if (y === null) continue; P.x += a; P.z += b; return y; }
  // Whoever stands against the wall less than a metre beside a passage slides into it; at a plain wall nothing happens.
  const l = Math.hypot(dx, dz); if (l < 1e-4) return null; const u = dx / l, v = dz / l; let to = 0; for (const s of [1, -1]) for (let w = 0.12; w < 1; w += 0.12) { const x = P.x - v * s * w, z = P.z + u * s * w; if (free(x, z) === null) break; if (free(x + u * 0.3, z + v * 0.3) !== null) { if (!to || w < Math.abs(to)) to = s * w; break; } }
  if (!to) return null; const k = Math.sign(to) * Math.min(l * 0.7, Math.abs(to)), y = free(P.x - v * k, P.z + u * k); if (y === null) return null; P.x -= v * k; P.z += u * k; return y;
}
function stepInside(F, dt) {
  F.t += dt; F.run += dt; updateRadio(F, dt); insideLead(F, dt); if (F.skipT > 0) F.skipT -= dt; const D = F.def, P = F.P;
  if (F.leaving) { F.leaving += dt; if (F.leaving > 0.5) { for (const p of F.lent || []) p.root.removeFromParent(); endRace(!!F.skipped, 'inside'); } return; }
  if (!F.hold0) { // walking: W goes where the picture looks
    if (R.cam.mode === 'shoulder' || R.cam.mode === 'first') F.yaw = R.cam.yaw; let u = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0), v = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0); if (F.auto) [u, v] = F.auto(F, dt) || [0, 0]; const l = Math.hypot(u, v) || 1, sp = (D.speed || 3) * (held('shift') && !D.slow ? 1.5 : 1) * (F.slow || 1), c = Math.cos(F.yaw), s = Math.sin(F.yaw), tx = u || v ? (c * u - s * v) / l * sp : 0, tz = u || v ? (s * u + c * v) / l * sp : 0; P.vx = damp(P.vx || 0, tx, 9, dt); P.vz = damp(P.vz || 0, tz, 9, dt);
    if (D.move) D.move(F, dt, u, v, sp); else { const y = insideWalk(F, P.vx * dt, P.vz * dt), g = y ?? D.floor(P.x, P.z, P.y, F) ?? P.y; P.y = damp(P.y, g, 14, dt); }
    P.v = Math.hypot(P.vx, P.vz); if (P.v > 0.3) P.a = lerpAngle(P.a, Math.atan2(P.vz, P.vx), Math.min(1, dt * 10));
  } else { P.vx = P.vz = P.v = 0; }
  if (F.tasks.length) for (const q of F.tasks.slice()) { q.t -= dt; if (q.t <= 0) { F.tasks.splice(F.tasks.indexOf(q), 1); q.f(); } }
  D.step(F, dt); insideWays(F, dt); viewInside(F, dt); insideAheadStep();
}
const insideMove = (m, attack, t, o) => { if (m.userData.anim) animatePerson(m, attack, t, o); }; // as long as bodies are not loaded there is nothing to move
// Rain as thin panes of light, moved and lit on the graphics card: faint where it is dark, bright where a lamp stands.
//   insideRain(F, { n, box: [wide, high], speed: down is plus, len, wide, k, at: [x, y, z] (else around the camera), color }); drawn by viewInside
function insideRain(F, o) {
  const n = earthLite() ? Math.round(o.n * 0.35) : o.n, S = new Float32Array(n * 12), C = new Float32Array(n * 8), I = new Uint32Array(n * 6), rnd = seededRandom(31); for (let i = 0; i < n; i++) { const s = [rnd(), rnd(), rnd()]; for (let k = 0; k < 4; k++) { S.set(s, (i * 4 + k) * 3); C.set([k % 2, k > 1 ? 1 : 0], (i * 4 + k) * 2); } I.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(S, 3)); g.setAttribute('corner', new THREE.BufferAttribute(C, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const L = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)), K = Array.from({ length: 4 }, () => new THREE.Vector3()), U = { T: { value: 0 }, at: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(o.box[0], o.box[1], o.box[0]) }, v: { value: new THREE.Vector4(o.speed, o.len || 0.4, o.wide || 0.006, o.k || 0.3) }, col: { value: new THREE.Color(o.color || '#9fb2c8') }, L: { value: L }, K: { value: K } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `uniform float T; uniform vec3 at, box; uniform vec4 v; uniform vec4 L[4]; uniform vec3 K[4]; attribute vec2 corner; varying vec4 vC; varying vec2 vQ;
    void main() { vec3 s = position; float sp = v.x * (0.8 + 0.4 * fract(s.x * 91.7)); vec3 p = s * box; p.y -= sp * T; p = mod(p - at + box * 0.5, box) - box * 0.5 + at; vec3 e = p - cameraPosition; float d = length(e); vec3 side = normalize(vec3(-e.z, 0.0001, e.x)); p += side * (corner.x - 0.5) * v.z * (1.0 + d * 0.12) + vec3(0.03, 1.0, 0.02) * (corner.y - 0.5) * v.y;
      vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 q = L[i].xyz - p; float r = max(L[i].w, 0.001); float f = clamp(1.0 - dot(q, q) / (r * r), 0.0, 1.0); c += K[i] * f * f / (1.0 + dot(q, q) * 0.35); }
      vC = vec4(c, smoothstep(0.9, 2.6, d) * smoothstep(box.x * 0.55, box.x * 0.3, d)); vQ = corner; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 col; uniform vec4 v; varying vec4 vC; varying vec2 vQ; void main() { float a = (1.0 - abs(vQ.x * 2.0 - 1.0)) * sin(vQ.y * 3.1416) * vC.a; gl_FragColor = vec4((col * v.w + vC.rgb * 0.55) * a, 1.0); }` });
  m.userData.once = true; const r = new THREE.Mesh(g, m); r.frustumCulled = false; r.renderOrder = 9; F.rains = F.rains || []; F.rains.push({ r, U, L, K, o, lamps: null }); (o.into || F.scene).add(r); return r;
}
function rainStep(F) {
  if (F.lampT) F.lampT.value = F.t; if (F.lampsAt) townLamps(F, 1 / 60);
  for (const q of F.rains || []) { if (!q.lamps) { q.lamps = []; F.scene.traverse(l => { if (l.isPointLight && l !== F.lamp) q.lamps.push(l); }); } const c = F.camera.position; q.U.T.value = F.t; if (q.o.at) q.U.at.value.set(...q.o.at); else q.U.at.value.copy(c);
    const near = q.lamps.filter(l => l.intensity > 0.05).sort((a, b) => a.getWorldPosition(insSit).distanceToSquared(c) - b.getWorldPosition(opnP).distanceToSquared(c)); for (let i = 0; i < 4; i++) { const l = near[i]; if (!l) { q.L[i].w = 0; q.K[i].set(0, 0, 0); continue; } l.getWorldPosition(insSit); q.L[i].set(insSit.x, insSit.y, insSit.z, Math.min(9, l.distance || 9)); q.K[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(Math.min(1.6, l.intensity * 0.3)); } }
}
// Sitting: the driver's legs, hands on the knees (the seat is 0.45 m over the feet, 0.26 m behind them).
function sitDown(m, t, look) { const u = m.userData; const a = u.anim, c = u.base && u.base.clips.Driving_Loop; if (!a || !c) return; const L = a.lastT; a.base = c; a.t = u.sitT || 0; a.fade = 0; a.lastT = u.sitL === undefined ? null : u.sitL; animateHuman(m, { speed: 0, clip: 'Driving_Loop' }, t * 0.4); u.sitT = a.t; u.sitL = a.lastT; a.lastT = L; m.updateMatrixWorld(true); // whoever stood a moment ago in the same frame sits now, without a cross-fade that never ends
  if (u.elbows && u.hands) for (const i of [0, 1]) { insSit.set(i ? 0.17 : -0.17, 0.6, 0.06).applyMatrix4(m.matrixWorld); aimArm(m, i, insSit, 0.95); } }
const insSit = new THREE.Vector3(), opnA = new THREE.Matrix4(), opnQ = new THREE.Quaternion(), opnP = new THREE.Vector3(), opnS = new THREE.Vector3();
// An open hand: the fingers go back to how the body was made, straight. side 'R' or 'L', k how far.
function openHand(m, side, k) {
  const u = m.userData; if (!u.bones || !u.base || k <= 0) return; if (!u.straight) { let sk = null; m.traverse(o => { if (o.isSkinnedMesh && (!sk || o.skeleton.bones.length > sk.bones.length)) sk = o.skeleton; }); u.straight = []; if (sk) u.base.ids.forEach((id, i) => { if (!/^(index|middle|ring|pinky|thumb)[RL]\d/.test(id)) return; const b = u.bones[i], n = sk.bones.indexOf(b), q = sk.bones.indexOf(b.parent); if (n < 0 || q < 0) return; opnA.copy(sk.boneInverses[n]).invert().premultiply(sk.boneInverses[q]); opnA.decompose(opnP, opnQ, opnS); u.straight.push([b, opnQ.clone(), id]); }); }
  for (const [b, q, id] of u.straight) if (id.replace(/\d/g, '').endsWith(side)) b.quaternion.slerp(q, k * (/^thumb/.test(id) ? 0.6 : 0.85));
}
// A hand that rests on its knee, palm down: for whoever sits and listens. Afterwards the arm lies as it would by itself, the elbow out and back. J: the bones; side 1 is the left (+x); k how far.
const hokS = new THREE.Vector3(), hokK = new THREE.Vector3(), hokW = new THREE.Vector3(), hokD = new THREE.Vector3(), hokP = new THREE.Vector3(), hokF = new THREE.Vector3(), hokA = new THREE.Vector3(), hokN = new THREE.Vector3(), hokT = new THREE.Vector3(), hokM = new THREE.Matrix4(), hokQ = new THREE.Quaternion(), hokR = new THREE.Quaternion(), hokX = [0, 1, 2].map(() => new THREE.Quaternion());
const hokBasis = (q, f, a) => { a.addScaledVector(f, -a.dot(f)).normalize(); hokN.crossVectors(f, a); return q.setFromRotationMatrix(hokM.makeBasis(f, a, hokN)); };
function handOnKnee(m, side, J, k = 1, back = 0.15, up = 0.1) {
  const L = [J.upper, J.fore, J.hand]; if (k < 1) L.forEach((b, i) => hokX[i].copy(b.quaternion));
  J.hip.getWorldPosition(hokT); J.knee.getWorldPosition(hokK); hokT.sub(hokK).normalize(); hokW.copy(hokK).addScaledVector(hokT, back); hokW.y += up; // the wrist
  J.upper.getWorldPosition(hokS); J.fore.getWorldPosition(hokP); J.hand.getWorldPosition(hokF); const a = hokS.distanceTo(hokP), b = hokP.distanceTo(hokF); hokD.copy(hokW).sub(hokS); const d = Math.min(hokD.length(), (a + b) * 0.995); hokD.normalize(); hokW.copy(hokS).addScaledVector(hokD, d);
  const c = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - c * c)); hokP.set(0.55 * side, -0.35, -0.75).transformDirection(m.matrixWorld); hokP.addScaledVector(hokD, -hokP.dot(hokD)).normalize(); hokP.multiplyScalar(h).addScaledVector(hokD, c).add(hokS); swingBone(J.upper, J.fore, hokP, 1); swingBone(J.fore, J.hand, hokW, 1);
  J.hand.getWorldPosition(hokP); J.mid.getWorldPosition(hokF).sub(hokP).normalize(); J.a.getWorldPosition(hokA).sub(J.b.getWorldPosition(hokP)); hokBasis(hokQ, hokF, hokA); // how the hand lies now: along the fingers, towards the thumb
  hokF.copy(hokT).negate(); hokF.y -= 0.22; hokF.normalize(); hokA.set(-side, 0, 0).transformDirection(m.matrixWorld); const t = hokBasis(new THREE.Quaternion(), hokF, hokA).multiply(hokQ.invert());
  J.hand.parent.getWorldQuaternion(hokR); J.hand.quaternion.premultiply(hokQ.copy(hokR).invert().multiply(t).multiply(hokR)); if (k < 1) L.forEach((o, i) => o.quaternion.copy(hokX[i].slerp(o.quaternion, k))); J.upper.updateMatrixWorld(true);
}
function handsOnKnees(m) { // the hero's, after sitDown
  const u = m.userData; if (!u.kneeJ) { const B = u.base && u.bones && Object.fromEntries(u.base.ids.map((id, i) => [id, u.bones[i]])); u.kneeJ = !B ? [] : ['R', 'L'].map(s => ({ upper: B['arm' + s], fore: B['foreArm' + s], hand: B['hand' + s], mid: B['middle' + s + '1'], a: B['index' + s + '1'], b: B['pinky' + s + '1'], hip: B['upLeg' + s], knee: B['leg' + s] })).filter(J => Object.values(J).every(Boolean)); }
  if (u.kneeJ.length < 2) return; m.updateMatrixWorld(true); u.kneeJ.forEach((J, i) => { handOnKnee(m, i ? 1 : -1, J); openHand(m, i ? 'L' : 'R', 0.75); });
}
const insideHuman = (m, o, t) => { if (m.userData.anim) animateHuman(m, o, t); };
const insideLater = (F, t, f) => F.tasks.push({ t, f });
const inV = new THREE.Vector3(), inL = new THREE.Vector3(), inA = new THREE.Vector3();
function viewInside(F, dt) {
  const P = F.P, D = F.def, h = F.hero, cam = F.camera; h.position.set(P.x, P.y, P.z); h.rotation.y = Math.PI / 2 - P.a; const step = Math.floor((P.walked = (P.walked || 0) + P.v * dt) / 0.75); if (step !== F.stepN) { F.stepN = step; if (P.v > 0.4 && !P.air) sfx('step', Math.min(0.7, P.v / 6)); }
  if (h.userData.anim) animateHuman(h, F.pose || { speed: P.v, clip: P.air ? 'Jump_Loop' : undefined }, F.t); h.updateMatrixWorld(true);
  // ARIA: in the hand, like a full cup, unless she has gone ahead to show you something
  const u = h.userData, A = F.aria; if (F.ariaTo) { inA.copy(F.ariaTo); A.position.lerp(inA, Math.min(1, dt * 2.6)); A.position.y += Math.sin(F.t * 2.3) * 0.002; } else if (u.elbows && u.hands && !F.pose) { const fore = u.elbows[1].parent; rdV.set(0.12, 1.16, 0.62).applyMatrix4(h.matrixWorld); swingBone(fore, u.hands[1], rdV, 0.85); u.hands[1].getWorldPosition(inA); inA.y += 0.12; A.position.lerp(inA, Math.min(1, dt * 18)); } else { inA.set(P.x + Math.cos(F.yaw + 1) * 0.5, P.y + 1.45, P.z + Math.sin(F.yaw + 1) * 0.5); A.position.lerp(inA, Math.min(1, dt * 5)); }
  F.lamp.position.copy(A.position); F.lamp.position.y += 0.1; if (F.ariaTo && guided() && F.def.lead) { inA.set(P.x, P.y + 1.6, P.z); const l = A.position.distanceTo(inA); F.lamp.position.lerpVectors(inA, A.position, Math.min(0.55, 1.5 / (l || 1))); } /* it goes ahead, but its light stays with you: nobody stands in the dark */ if (F.backL) F.backL.position.set(F.P.x - Math.cos(F.P.a) * 0.75 + Math.sin(F.P.a) * 0.45, (F.P.y || 0) + 1.95, F.P.z - Math.sin(F.P.a) * 0.75 - Math.cos(F.P.a) * 0.45);
  if (D.view) D.view(F, dt); if (F.shot) { F.shot(F, dt, cam); rainStep(F); return; }
  // over the shoulder; where a wall is in the way the camera comes in close
  const yaw = F.yaw, tilt = LOOK.tilt, c = Math.cos(yaw), s = Math.sin(yaw); F.cy = damp(F.cy, P.y, 9, dt); const far = D.camFar || 2.9, side = D.camSide ?? 0.42; let ok = far; inL.set(P.x - s * side, F.cy + 1.5, P.z + c * side);
  if (!D.camOpen) for (let q = 0.3; q <= far; q += 0.15) { const x = inL.x - c * q, z = inL.z - s * q, g = D.floor(x, z, P.y, F); if (g === null || D.roof && D.roof(x, z, P.y, F) < F.cy + 1.55 - Math.sin(tilt) * q) { ok = Math.max(0.35, q - 0.3); break; } }
  F.zoom = damp(F.zoom, ok, ok < F.zoom ? 14 : 3, dt); const k = F.zoom * Math.cos(tilt); cam.position.set(inL.x - c * k, inL.y - Math.sin(tilt) * F.zoom + 0.12, inL.z - s * k); if (F.shake > 0) { F.shake = Math.max(0, F.shake - dt); cam.position.x += wobble(F.t, 1) * F.shake * 0.1; cam.position.y += wobble(F.t, 5) * F.shake * 0.1; }
  if (D.eye) D.eye(F, cam.position); inV.set(inL.x + c * 4, inL.y + Math.sin(tilt) * 4, inL.z + s * 4); cam.up.set(0, 1, 0); cam.lookAt(inV); h.visible = F.zoom > 0.7;
  rainStep(F);
}
// A flame that throws shadows: on High only, six small pictures for one candle.
function flameShade(l, far = 9) { if (GFX.quality !== 'high') return l; l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.12; l.shadow.camera.far = far; l.shadow.bias = -0.006; l.shadow.normalBias = 0.03; l.shadow.radius = 3; return l; }
// Rock, plaster, old wood: one material with a grain that needs no picture, wet where it is told to be. With lay it also wears one of the
// town's own surfaces (js/earthlook.js: 0 cobbles, 1 asphalt, 2 paving, 3 planks, 4 plaster, 5 brick, 6 dressed stone, 7 slates), m metres wide;
// crag: metres between small broken blocks, each with a tilt of its own and dark seams between them, cut in the picture and not in the net.
// tri: from three sides, for round things; facet 0..1: broken faces instead of round ones; turn: boards the other way; tone 0..1 how much the grain changes the colour; calm 0..1 how much paler the stains of the picture are.
function stoneMat(o = {}) {
  const lay = o.lay !== undefined && typeof EL !== 'undefined' && EL.u ? o.lay : -1, m = new THREE.MeshStandardMaterial({ vertexColors: !!o.vc, color: o.color || '#8a7f70', roughness: o.rough ?? 0.9, metalness: 0, side: o.side || THREE.FrontSide, envMapIntensity: 0.12 }), F2 = v => (+v).toFixed(2), fine = F2(o.fine || 1), deep = F2(o.deep ?? 0.5), wet = F2(o.wet || 0), tone = F2(o.tone ?? 1), lite = earthLite(); m.userData.once = true;
  const M = F2(o.m || 2.2), L = F2(lay), pick = `vec4 sT; vec3 sG = vec3(0.0), sNw = normalize(vStN), sA = abs(sNw), sX = dFdx(vStone) / ${M}, sY = dFdy(vStone) / ${M}, sQ = vStone / ${M};\n` + (o.tri && !lite ? `{ vec3 b = pow(sA, vec3(5.0)); b /= b.x + b.y + b.z; vec4 a1 = textureGrad(uSt, vec3(sQ.zy, ${L}), sX.zy, sY.zy), a2 = textureGrad(uSt, vec3(sQ.xz, ${L}), sX.xz, sY.xz), a3 = textureGrad(uSt, vec3(sQ.xy, ${L}), sX.xy, sY.xy); sT = a1 * b.x + a2 * b.y + a3 * b.z; sG = vec3(0.0, a1.y * 2.0 - 1.0, a1.x * 2.0 - 1.0) * b.x + vec3(a2.x * 2.0 - 1.0, 0.0, a2.y * 2.0 - 1.0) * b.y + vec3(a3.xy * 2.0 - 1.0, 0.0) * b.z; }`
    : `if (sA.y > sA.x && sA.y > sA.z) { sT = textureGrad(uSt, vec3(sQ.${o.turn ? 'zx' : 'xz'}, ${L}), sX.${o.turn ? 'zx' : 'xz'}, sY.${o.turn ? 'zx' : 'xz'}); sG = ${o.turn ? 'vec3(sT.y * 2.0 - 1.0, 0.0, sT.x * 2.0 - 1.0)' : 'vec3(sT.x * 2.0 - 1.0, 0.0, sT.y * 2.0 - 1.0)'}; } else if (sA.x > sA.z) { sT = textureGrad(uSt, vec3(sQ.${o.up ? 'yz' : 'zy'}, ${L}), sX.${o.up ? 'yz' : 'zy'}, sY.${o.up ? 'yz' : 'zy'}); sG = ${o.up ? 'vec3(0.0, sT.x * 2.0 - 1.0, sT.y * 2.0 - 1.0)' : 'vec3(0.0, sT.y * 2.0 - 1.0, sT.x * 2.0 - 1.0)'}; } else { sT = textureGrad(uSt, vec3(sQ.${o.up ? 'yx' : 'xy'}, ${L}), sX.${o.up ? 'yx' : 'xy'}, sY.${o.up ? 'yx' : 'xy'}); sG = ${o.up ? 'vec3(sT.y * 2.0 - 1.0, sT.x * 2.0 - 1.0, 0.0)' : 'vec3(sT.xy * 2.0 - 1.0, 0.0)'}; }`);
  m.onBeforeCompile = s => { if (lay >= 0) s.uniforms.uSt = EL.u.uSt;
    s.vertexShader = 'varying vec3 vStone, vStN;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vec4 stP = vec4(transformed, 1.0); vStN = objectNormal;\n#ifdef USE_INSTANCING\n stP = instanceMatrix * stP; vStN = mat3(instanceMatrix) * vStN;\n#endif\n vStone = (modelMatrix * stP).xyz; vStN = mat3(modelMatrix) * vStN;');
    s.fragmentShader = (lite ? '#define LITE\n' : '') + (lay >= 0 ? '#define LAY\nuniform highp sampler2DArray uSt;\n' : '') + 'varying vec3 vStone, vStN;\nfloat s1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }\nfloat s3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(s1(i), s1(i + vec3(1,0,0)), f.x), mix(s1(i + vec3(0,1,0)), s1(i + vec3(1,1,0)), f.x), f.y), mix(mix(s1(i + vec3(0,0,1)), s1(i + vec3(1,0,1)), f.x), mix(s1(i + vec3(0,1,1)), s1(i + vec3(1,1,1)), f.x), f.y), f.z); }\nmat3 sR = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64); float stoneH(vec3 p) { float h = s3(p * 1.3) * 0.55; p = sR * p; h += s3(p * 3.7) * 0.28;\n#ifndef LITE\n p = sR * p; h += s3(p * 9.1) * 0.1; h += s3(sR * p * 21.0) * 0.05; h -= smoothstep(0.7, 0.95, s3(vec3(p.x * 2.1, p.y * 7.0, p.z * 2.1))) * 0.12;\n#endif\n return h; }\n' + (o.crag && !lite ? 'vec4 crag(vec3 q) { vec3 i = floor(q - 0.5), C = i; float d1 = 9.0, d2 = 9.0; for (int k = 0; k < 8; k++) { vec3 c = i + vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)), r = c + 0.1 + 0.8 * vec3(s1(c), s1(c + 17.0), s1(c + 31.0)) - q; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; C = c; } else if (d < d2) d2 = d; } float e = smoothstep(0.0, 0.09, sqrt(d2) - sqrt(d1)); return vec4((vec3(s1(C + 5.0), s1(C + 9.0), s1(C + 13.0)) - 0.5) * e, e); }\n' : '')
      + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec3 sP = vStone * ${fine}; float sH = stoneH(sP); diffuseColor.rgb *= mix(0.95, 0.5 + 0.8 * sH, ${tone});
#ifdef LAY
 ${pick} ${o.calm ? `sT.z = mix(0.5, sT.z, ${F2(1 - o.calm)});` : ''} diffuseColor.rgb *= 0.28 + 1.45 * sT.z; float sW = ${wet} * smoothstep(0.62, 0.3, sT.w * 0.7 + 0.3 * s3(vStone * 0.8));
#else
 float sW = ${wet} * smoothstep(0.42, 0.7, s3(vStone * 0.6));
#endif
 diffuseColor.rgb *= 1.0 - 0.45 * sW;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.16, sW * 0.85);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${o.facet ? `normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), ${F2(o.facet)}));` : ''} ${o.crag && !lite ? `{ float far = smoothstep(26.0, 8.0, length(vViewPosition)); vec3 wq = vStone * vec3(1.0, 0.6, 1.0) + 0.5 * vec3(s3(vStone * 1.3), s3(vStone * 1.3 + 7.0), s3(vStone * 1.3 + 13.0)) + 0.12 * vec3(s3(vStone * 6.0), s3(vStone * 6.0 + 7.0), s3(vStone * 6.0 + 13.0)); vec4 b1 = crag(wq / ${F2(o.crag)}); vec3 t = b1.xyz * 0.8; float sm = b1.w; if (far > 0.02) { vec4 b2 = crag(wq / ${F2(o.crag * 0.36)} + 5.3); t += b2.xyz * 0.6 * far; sm *= mix(1.0, b2.w, 0.5 * far); } normal = normalize(normal + (viewMatrix * vec4(t, 0.0)).xyz * (0.45 + 0.35 * far)); diffuseColor.rgb *= mix(0.72, 1.0, sm) * (0.92 + 0.3 * t.y); }` : ''} { float e = 0.03; vec3 g = vec3(stoneH(sP + vec3(e, 0, 0)) - sH, stoneH(sP + vec3(0, e, 0)) - sH, stoneH(sP + vec3(0, 0, e)) - sH) / e * ${deep} * (1.0 - 0.6 * sW); g = (viewMatrix * vec4(g, 0.0)).xyz; normal = normalize(normal - 0.35 * (g - dot(g, normal) * normal));
#ifdef LAY
 normal = normalize(normal + (viewMatrix * vec4(sG, 0.0)).xyz * ${F2(o.relief ?? 1)} * (1.0 - 0.7 * sW));
#endif
 }`);
  }; m.customProgramCacheKey = () => 'stone' + [o.crag || 0, o.facet || 0, fine, deep, wet, tone, L, M, o.tri ? 't' : '', o.turn ? 'r' : '', o.up ? 'u' : '', o.relief ?? 1, o.calm || 0, lite].join('|'); return m;
}
// Broken rock out of a round shape: every place belongs to the nearest of many crooked blocks, each with a face of its own, set in or out; out(p): which way
// is outwards. size: metres between blocks (flat ones, like beds of stone), amp: how far they stand out.
function breakRock(g, amp, size, out, loose = 0.1) { // loose: metres every point is shifted sideways first, or one sees the net it is made of
  const p = g.attributes.position, h = (a, b, c) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return q - Math.floor(q); }, v = new THREE.Vector3(), o = new THREE.Vector3(), sy = size * 1.35;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); out(o.copy(v)); { const a = Math.round(v.x * 99), b = Math.round(v.y * 99), c = Math.round(v.z * 99), q = loose * 2 * Math.max(1, Math.hypot(v.x, v.z) / 3), u = (h(a, b, c) - 0.5) * q; v.x -= o.z * u; v.z += o.x * u; v.y += (h(c, a, b) - 0.5) * loose * 2; } const X = v.x / size, Y = v.y / sy, Z = v.z / size, I = Math.floor(X), J = Math.floor(Y), K = Math.floor(Z); let d1 = 9, d2 = 9, f1 = 0, f2 = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const x = I + a, y = J + b, z = K + c, u = X - x - h(x, y, z), w = Y - y - h(y + 31, z, x), t = Z - z - h(z, x + 17, y), d = u * u + w * w * 1.3 + t * t; if (d >= d2) continue; const f = h(x + 5, y + 9, z + 2) - 0.5 + (u * (h(x, z, y + 3) - 0.5) + t * (h(z + 8, x, y) - 0.5)) * 1.1 + w * 0.75; if (d < d1) { d2 = d1; f2 = f1; d1 = d; f1 = f; } else { d2 = d; f2 = f; } }
    const e = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 9), k = f1 * (0.5 + 0.5 * e) + f2 * (0.5 - 0.5 * e) - 0.22 * (1 - e); p.setXYZ(i, v.x + o.x * k * amp, v.y + o.y * k * amp, v.z + o.z * k * amp);
  }
  g.computeVertexNormals(); const N = g.attributes.normal, seam = new Map(); for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 200) + '|' + Math.round(p.getY(i) * 200) + '|' + Math.round(p.getZ(i) * 200), j = seam.get(k); if (j === undefined) { seam.set(k, i); continue; } v.fromBufferAttribute(N, i).add(o.fromBufferAttribute(N, j)).normalize(); N.setXYZ(i, v.x, v.y, v.z); N.setXYZ(j, v.x, v.y, v.z); } return g; // the seam of the round shape is closed
}
const fromAxis = q => { const l = Math.hypot(q.x, q.z) || 1; q.set(q.x / l, 0, q.z / l); };
// The same cracked sky as over the town, and the town itself a long way off: roofs in three rows, windows, the glow of its lamps in the wet air.
function insideSky(F, k = 1) {
  if (typeof EARTH_SKY === 'undefined') return null; const m = new THREE.ShaderMaterial({ uniforms: { uOne: { value: 1 }, uT: { value: 0 }, uFlash: { value: k - 1 }, uFog: { value: F.scene.fog.color } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: EARTH_SKY.replace('c = mix(stars(d, uT * 0.004), uFog, smoothstep(-0.16, 0.0, d.y));', 'c = uFog;') }); // here the town goes on to the edge of what one sees
  m.userData.once = true; const q = F.skyDome = new THREE.Mesh(new THREE.SphereGeometry((F.def.far || 160) * 0.93, 24, 16), m); q.frustumCulled = false; q.renderOrder = -5; q.onBeforeRender = (r, s, c) => { m.uniforms.uT.value = F.t; q.position.copy(c.position); q.updateMatrixWorld(); q.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, q.matrixWorld); }; F.scene.add(q); return q;
}
// The town itself, hung under a place of its own: the same houses, ground and water that one walked between, moved so that (cx, cz) lies under 0, 0 and its
// ground there at height y. The quarter comes along, its street at height up. Nothing is copied but the places of the meshes.
function townReal(F, y, cx, cz, up) {
  if (earthLite() || !EC.root || !EL.u || !EL.u.uLp) return null; /* borrowed from the town outside: taken out before the scene gives its shapes back */ const old = F.end; F.end = () => { if (F.realTown) F.realTown.removeFromParent(); if (old) old(); }; const g = F.realTown = new THREE.Group(), dy = y - earthY(cx, cz), s = F.scene, put = (o, h) => { const m = new THREE.Mesh(o.geometry, o.material); m.position.set(-cx, h, -cz); m.frustumCulled = o.frustumCulled; m.renderOrder = o.renderOrder; m.receiveShadow = m.castShadow = false; g.add(m); };
  const mine = o => o.isMesh && !o.isInstancedMesh && o.material && (o.userData.town || o.userData.terrain || /^earth-(wall|ground|water)/.test(o.material.customProgramCacheKey ? o.material.customProgramCacheKey() : ''));
  for (const o of EC.root.children) if (o !== EQ.group && o.visible && mine(o)) put(o, dy); if (up !== undefined && EQ.group && !EQ.down) for (const o of EQ.group.children) if (o.isMesh && o.userData.quarter !== 'far') put(o, up - EARTH_SKYQ.y);
  s.add(g); g.updateMatrixWorld(true); const pit = mesh(new THREE.CircleGeometry(70, 40), new THREE.MeshBasicMaterial({ color: '#030406', fog: false }), 0, y - 13.5, 0, s); pit.rotation.x = -Math.PI / 2; pit.castShadow = false; pit.material.userData.once = true;
  F.lampsAt = { dy, cx, cz, next: 0 }; lampDots(F, EL.lamps.filter(l => l.k || earthProg().lit[l.b]).map(l => [l.x + l.dx * 0.92 * l.h - cx, l.y + 4.62 * l.h + dy, l.z + l.dz * 0.92 * l.h - cz, l.k || 1])); return g;
}
// Window after window: a ground that will not stop groaning gets a whole town out of bed. k 0..1; the nearest first.
function townWakes(k, cx, cz) {
  if (!EC.mood) return; const d = EC.mood.image.data; earthMoodFill(); for (const b of EC.blocks) { const r = Math.hypot(b.x - cx, b.z - cz), w = clamp((k * 520 - r) / 130, 0, 1) * (0.30 + 0.34 * earthRnd(b.id, 7)); d[b.id * 4] = Math.max(d[b.id * 4], Math.round(w * 255)); } EC.mood.needsUpdate = true;
}
// The town's walls know the ten lamps next to the camera: here the camera is somewhere else, so they are told.
function townLamps(F, dt) {
  const q = F.lampsAt, U = EL.u; U.uMirOn.value = 0; U.uT.value = (U.uT.value + dt) % 600; if ((q.next -= dt) > 0) return; q.next = 0.25; const c = F.camera.position, L = EL.lamps.filter(l => l.k || earthProg().lit[l.b]).map(l => [(l.x - q.cx - c.x) ** 2 + (l.z - q.cz - c.z) ** 2, l]).sort((a, b) => a[0] - b[0]), n = U.uLp.value.length;
  for (let i = 0; i < n; i++) { const l = L[i] && L[i][1]; if (!l) { U.uLp.value[i].set(0, -999, 0, 1); continue; } const k = (l.k || 1) * clamp(2 - 2 * i / n, 0, 1); U.uLp.value[i].set(l.x + l.dx * 0.92 * l.h - q.cx, l.y + 4.62 * l.h + q.dy, l.z + l.dz * 0.92 * l.h - q.cz, 24 * Math.max(1, l.h)); { const C = l.col || [9.5, 5.6, 2.35]; U.uLc.value[i].set(C[0] * k, C[1] * k, C[2] * k); } }
}
// The town seen from above: the real one, painted once out of the plan (roofs along the streets, yards, water, the cracks and what is mended of them,
// every lamp that burns now). y: how high its ground lies here, r: how far it reaches, cx, cz: which place of the town is under 0, 0.
function townBelow(F, y, r, cx, cz) {
  const W = earthLite() ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'); if (!x || !EC.blocks) return null; const k = W / (2 * r), rnd = seededRandom(77), X = u => (u - cx + r) * k, Z = v => (v - cz + r) * k, E = earthProg();
  x.fillStyle = '#262c36'; x.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(150,165,190,${rnd() * 0.05})`; x.fillRect(rnd() * W, rnd() * W, 2 + rnd() * 12, 1 + rnd() * 3); }
  for (const b of EC.blocks) { if (Math.hypot(b.x - cx, b.z - cz) > r + 90) continue; const P = b.pts, path = () => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(X(p[0]), Z(p[1])) : x.moveTo(X(p[0]), Z(p[1]))); x.closePath(); }; x.save(); path(); x.fillStyle = '#0d1014'; x.fill(); x.clip(); // the yard, dark; then the houses along the edge
    let run = 0, w = 6 + rnd() * 6, shade = rnd(); for (let i = 0; i < P.length; i++) { const a = P[i], q = P[(i + 1) % P.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < 0.01) continue; const dx = (q[0] - a[0]) / l, dz = (q[1] - a[1]) / l; for (let s = 0; s < l;) { const e = Math.min(l, s + w - run), v = 44 + shade * 34, warm = shade > 0.72; for (const [w0, f] of [[21, 0.62], [11, 1.18]]) { x.strokeStyle = `rgb(${v * f * (warm ? 1.12 : 0.94) | 0},${v * f | 0},${v * f * (warm ? 0.92 : 1.12) | 0})`; x.lineWidth = w0 * k; x.beginPath(); x.moveTo(X(a[0] + dx * s), Z(a[1] + dz * s)); x.lineTo(X(a[0] + dx * (e + 0.3)), Z(a[1] + dz * (e + 0.3))); x.stroke(); } if (e >= s + w - run - 0.001) { x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(X(a[0] + dx * e), Z(a[1] + dz * e), 1.1 * k, 0, TAU); x.fill(); run = 0; w = 6 + rnd() * 7; shade = rnd(); } else run += e - s; s = e; } }
    x.restore(); }
  const line = (L, from, col, wide) => { x.strokeStyle = col; x.lineWidth = Math.max(1, wide * k); x.lineCap = 'round'; x.beginPath(); for (let i = from; i + 1 < L.length; i += 2) i === from ? x.moveTo(X(L[i]), Z(L[i + 1])) : x.lineTo(X(L[i]), Z(L[i + 1])); x.stroke(); };
  for (const s of EARTH_WATER) { line(s, 1, '#04070b', s[0] * 2); line(s, 1, 'rgba(70,90,120,0.16)', s[0] * 1.2); } for (const s of EARTH_SEAMS) line(s, 1, '#010205', s[0] * 2); { const h = EARTH_HOLE, g = x.createRadialGradient(X(h[0]), Z(h[1]), 0, X(h[0]), Z(h[1]), h[2] * k * 1.15); g.addColorStop(0, '#000'); g.addColorStop(0.75, '#010204'); g.addColorStop(1, 'rgba(1,2,4,0)'); x.fillStyle = g; x.fillRect(X(h[0]) - h[2] * 1.2 * k, Z(h[1]) - h[2] * 1.2 * k, h[2] * 2.4 * k, h[2] * 2.4 * k); }
  x.globalCompositeOperation = 'lighter'; for (const id in EARTH_MENDS) if (E.seams && E.seams[id]) for (const [i, a, b] of EARTH_MENDS[id]) { const s = EARTH_SEAMS[i], L = s.slice(1 + a * 2, 3 + b * 2); if (L.length > 3) { line(L, 0, 'rgba(255,170,60,0.10)', 9); line(L, 0, 'rgba(255,190,90,0.75)', 0.9); } }
  const at = [], lamps = typeof EL !== 'undefined' && EL.lamps || []; for (const l of lamps) { const d = Math.hypot(l.x - cx, l.z - cz); if (d > r - 4) continue; const on = E.lit && E.lit[l.b] ? 1 : l.k || (l.s < 0.3 ? 0.4 : 0); if (!on) continue; at.push([l.x - cx, l.z - cz, on]); const R = 17 * k, g = x.createRadialGradient(X(l.x), Z(l.z), 0, X(l.x), Z(l.z), R); g.addColorStop(0, `rgba(255,186,110,${0.62 * on})`); g.addColorStop(0.3, `rgba(230,140,66,${0.24 * on})`); g.addColorStop(1, 'rgba(180,90,30,0)'); x.fillStyle = g; x.fillRect(X(l.x) - R, Z(l.z) - R, 2 * R, 2 * R); } x.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; const m = new THREE.MeshBasicMaterial({ map: t, fog: false }); m.userData.once = true; const o = new THREE.Mesh(new THREE.CircleGeometry(r, 64), m); o.rotation.x = -Math.PI / 2; o.position.y = y; F.scene.add(o); F.below = o;
  lampDots(F, at.map(l => [l[0], y + 1.6, l[1], l[2]])); return o;
}
// The lamps of a town seen from far away, a point of light each; now and then rain goes through one.
function lampDots(F, at) {
  const rnd = seededRandom(9), n = at.length, p = new Float32Array(n * 3), a = new Float32Array(n * 2); at.forEach((l, i) => { p.set([l[0], l[1], l[2]], i * 3); a.set([l[3], rnd()], i * 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2)); F.lampT = { value: 0 };
  const pm = new THREE.ShaderMaterial({ uniforms: { T: F.lampT, H: { value: innerHeight * Math.min(2, devicePixelRatio || 1) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 a; uniform float T, H; varying float vK; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(H * 2.6 / -q.z, 3.0, 60.0); vK = a.x * (0.82 + 0.18 * sin(T * (3.0 + a.y * 5.0) + a.y * 40.0)); }', fragmentShader: 'varying float vK; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float k = exp(-r * r * 9.0) + 0.16 * smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * k * vK * 1.5, 1.0); }' });
  pm.userData.once = true; const q = new THREE.Points(g, pm); q.frustumCulled = false; q.renderOrder = 6; F.scene.add(q); return q;
}
function townRing(F, y, r, h, seed = 3, x0 = 0, z0 = 0) {
  const W = earthLite() ? 1024 : 4096, H = W / 8, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), rnd = seededRandom(seed), u = H / 512; if (!x) return null;
  const glowAt = (X, Y, R, col, a) => { for (const d of [0, W, -W]) { const g = x.createRadialGradient(X + d, Y, 0, X + d, Y, R); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.35, `rgba(${col},${a * 0.32})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X + d - R, Y - R, 2 * R, 2 * R); } };
  const rows = [['#1d2430', 0.36, 0.2, 18, 0.2], ['#141a24', 0.5, 0.22, 26, 0.26], ['#0c1018', 0.68, 0.24, 40, 0.2]]; rows.forEach(([col, base, tall, w0, lit], k) => {
    for (let X = -20; X < W;) { const w = (w0 + rnd() * w0 * 1.6) * u, t = H * (base - tall * (0.25 + rnd() * 0.55)), kind = rnd(); x.fillStyle = col; x.fillRect(X, t, w + 1, H - t); x.beginPath(); if (kind < 0.62) { x.moveTo(X - 2 * u, t); x.lineTo(X + w * 0.5, t - w * (0.3 + rnd() * 0.25)); x.lineTo(X + w + 2 * u, t); } else if (kind < 0.8) { x.moveTo(X, t); x.lineTo(X + w * 0.16, t - w * 0.3); x.lineTo(X + w * 0.84, t - w * 0.3); x.lineTo(X + w, t); } x.fill(); if (rnd() < 0.6) x.fillRect(X + w * (0.2 + rnd() * 0.5), t - w * 0.42, 4 * u, w * 0.4);
      if (rnd() < 0.035) { const q = X + w / 2, T = t - H * 0.13; x.fillRect(q - 9 * u, T, 18 * u, t - T); x.beginPath(); x.moveTo(q - 10 * u, T); x.lineTo(q, T - H * 0.1); x.lineTo(q + 10 * u, T); x.fill(); }
      for (let Y = t + 7 * u; Y < H * (base + 0.1); Y += 11 * u) for (let q = X + 5 * u; q < X + w - 5 * u; q += 8 * u) if (rnd() < lit * 0.5) { x.fillStyle = `rgba(${rnd() < 0.8 ? '255,188,104' : '190,214,255'},${0.35 + rnd() * 0.6})`; x.fillRect(q, Y, 2.6 * u, 4.2 * u); } X += w; }
    for (let i = 0; i < 26; i++) glowAt(rnd() * W, H * (base + 0.06 + rnd() * 0.12), (34 + rnd() * 60) * u, '255,168,86', 0.2 + rnd() * 0.18); const g = x.createLinearGradient(0, H * (base - 0.05), 0, H * (base + 0.3)); g.addColorStop(0, 'rgba(40,48,62,0)'); g.addColorStop(1, `rgba(46,52,64,${0.5 - k * 0.1})`); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; });
  for (let i = 0; i < 420; i++) { const Y = H * (0.72 + 0.26 * rnd() ** 1.4), X = rnd() * W; x.fillStyle = '#0a0d13'; x.fillRect(X, Y - 9 * u, (20 + rnd() * 50) * u, 9 * u); x.fillStyle = `rgba(255,190,110,${0.3 + rnd() * 0.6})`; for (let q = 0; q < 4; q++) x.fillRect(X + rnd() * 40 * u, Y - 6 * u, 2.6 * u, 3.4 * u); } for (let i = 0; i < 60; i++) glowAt(rnd() * W, H * (0.74 + 0.24 * rnd()), (20 + rnd() * 46) * u, '255,160,80', 0.32);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }); m.userData.once = true; const q = F.town = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), m); q.position.set(x0, y + h / 2, z0); q.renderOrder = -4; q.frustumCulled = false; F.scene.add(q);
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: '#0b0e14', fog: false, depthWrite: false })); d.material.userData.once = true; d.rotation.x = -Math.PI / 2; d.position.set(x0, y + 0.1, z0); d.renderOrder = -4; F.scene.add(d); return q;
}
// A flame: two crossed blades of light that lean where the air goes.
function flameMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, lean: { value: new THREE.Vector2(0, 0) } }, vertexShader: 'attribute vec4 at; uniform float t; uniform vec2 lean; varying vec2 vF; varying float vK; void main() { vF = uv; vK = at.w; float k = uv.y * uv.y, w = sin(t * 9.0 + at.x * 7.0) * 0.3 + sin(t * 23.0 + at.z * 5.0) * 0.18; vec4 q = viewMatrix * vec4(at.xyz + vec3(lean.x * k, uv.y * 0.15 * at.w, lean.y * k) * (1.0 + w * 0.35), 1.0); q.x += position.x * 0.05 * (1.0 + 0.2 * w) * step(0.001, at.w); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec2 vF; varying float vK; void main() { if (vK < 0.01) discard; float x = (vF.x - 0.5) * 2.0, w = sqrt(max(0.0, sin(3.1416 * pow(vF.y, 0.62)))) * (1.0 - vF.y * 0.35), a = smoothstep(1.0, 0.25, abs(x) / max(w, 0.02)); vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.86, 0.55), a * (1.0 - vF.y * 0.6)); c = mix(vec3(0.15, 0.3, 1.0), c, smoothstep(0.0, 0.16, vF.y)); gl_FragColor = vec4(c * a * 2.6, a); }' });
}
function flamesMesh(n) { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); g.instanceCount = n; const m = new THREE.Mesh(g, flameMat()); m.material.userData.once = true; m.frustumCulled = false; m.userData.at = at; return m; }
// Captain's K inside: the scene is over as if you had done it.
const insideSkip = F => { if (F.def.skip) F.def.skip(F); else leaveInside(F, true); };
