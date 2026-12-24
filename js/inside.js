// Places of their own on Earth: the cellars, the root, the room (js/under.js, js/root.js, js/room.js). Each has a scene, a floor one
// walks on and a camera over the shoulder; the town outside is not drawn meanwhile. It runs in the slot of a flight (G.flight), so
// pause, captions, sound and the Captain's K know it already.
//
//   goInside(id, def, done) -> F     done({ skipped }) once, back in the town
//     def.build(F)                   put things into F.scene; set F.P.x, y, z, F.yaw
//     def.floor(x, z, y, F)          height of the ground there, or null for a wall
//     def.step(F, dt)  def.view(F, dt)   def.help(F) for R   def.speed, def.jump, def.fog, def.light
//   leaveInside(F)                   fades out and ends it

const INSIDE = { r: 0.3 };
const insideOn = () => !!(G.flight && G.flight.inside);
function goInside(id, def, done = () => {}) {
  if (G.flight) return null; if (G.kart) exitKart('time'); const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.06, def.far || 160);
  const F = { road: true, inside: true, race: 'earth-' + id, caught: true, def, T: { quiet: false, shade: !!def.shade, half: 8 }, opts: {}, K: null, onDone: r => { G.earthIn = null; for (const [m, k] of F.own || []) { m.envMap = null; m.envMapIntensity = k; m.needsUpdate = true; } done({ skipped: !!r.skipped }); }, hills: HILL.slice(), scene: s, camera: cam, t: 0, run: 0, s: 0, foes: [], place: 1, ticks: 0, talk: { queue: [], t: 0.6, line: null, age: 0, n: 0, text: '' }, P: { x: 0, y: 0, z: 0, vy: 0, a: 0, v: 0, air: 0 }, yaw: 0, said: {}, tasks: [], zoom: 1 };
  G.flight = F; HILL.fill(0); hideScreen('hud'); F.sun = new THREE.DirectionalLight(def.sky || '#8fa4c0', def.sunK ?? 0); F.sun.position.set(-20, 60, 30); F.sunAt = F.sun.position.clone().normalize(); s.add(F.sun, F.sun.target); s.add(F.amb = new THREE.HemisphereLight(def.up || '#5a6a80', def.down || '#1a1512', def.amb ?? 0.35)); s.fog = new THREE.Fog(def.fog || '#05070a', def.near ?? 6, def.end ?? 40); s.background = new THREE.Color(def.fog || '#05070a');
  F.hero = makeHeroModel(G.prog.avatar); F.hero.traverse(o => { if (o.isMesh) o.castShadow = true; }); s.add(F.hero);
  F.aria = makeAriaLight(); F.aria.scale.setScalar(def.ariaSize || 0.8); s.add(F.aria); F.lamp = new THREE.PointLight(def.lampColor || '#a8dcff', def.lamp ?? 2.2, def.lampFar || 13, 1.6); s.add(F.lamp);
  // what stands around the hero is dark; the hero is not: the light of the town outside, on this body only, and given back at the end
  F.own = []; F.hero.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) if (m.isMeshStandardMaterial && !m.envMap && !F.own.some(q => q[0] === m)) { F.own.push([m, m.envMapIntensity]); m.envMap = R.scene.environment; m.envMapIntensity = def.hero ?? 0.6; m.needsUpdate = true; } });
  def.build(F); F.cy = F.P.y; F.cp = null; R.cam.yaw = F.yaw; LOOK.tilt = 0; G.earthIn = id;
  $('flight-hud').classList.remove('last', 'scene', 'quiet', 'racing'); $('flight-hud').classList.add('road'); $('flight-choice').classList.add('hidden'); $('flight-radio').classList.remove('on'); showScreen('flight-hud'); F.free = stepInside; cloudWhite(1); requestAnimationFrame(() => requestAnimationFrame(() => cloudWhite(0, 1.4))); input.keys.clear(); AIM.fire = false; G.hush = !!def.hush; return F;
}
function leaveInside(F, skipped) { if (F.leaving || F.done) return; F.leaving = 0.001; F.skipped = skipped; cloudWhite(1); }
const insideSay = (F, k, ...L) => { if (F.said[k]) return false; F.said[k] = 1; radio(F, L); return true; };
const insideQuiet = F => !F.talk.line && !F.talk.queue.length;
function insideHint(F, k, text) { if (F.said['h-' + k]) return; F.said['h-' + k] = 1; toast(text, '#fff', 4200, true); }
// One step of a body with a radius: straight on, or along the wall.
function insideWalk(F, dx, dz) {
  const P = F.P, f = F.def.floor, r = INSIDE.r, free = (x, z) => { const y = f(x, z, P.y, F); if (y === null || y - P.y > 0.55 && !P.air) return null; for (let i = 0; i < 6; i++) { const a = i * TAU / 6, q = f(x + Math.cos(a) * r, z + Math.sin(a) * r, P.y, F); if (q === null) return null; } return y; };
  for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) { if (!a && !b) continue; const y = free(P.x + a, P.z + b); if (y === null) continue; P.x += a; P.z += b; return y; } return null;
}
function stepInside(F, dt) {
  F.t += dt; F.run += dt; updateRadio(F, dt); if (F.skipT > 0) F.skipT -= dt; const D = F.def, P = F.P;
  if (F.leaving) { F.leaving += dt; if (F.leaving > 0.5) { endRace(!!F.skipped, 'inside'); } return; }
  if (!F.hold0) { // walking: W goes where the picture looks
    if (R.cam.mode === 'shoulder' || R.cam.mode === 'first') F.yaw = R.cam.yaw; let u = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0), v = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0); if (F.auto) [u, v] = F.auto(F, dt) || [0, 0]; const l = Math.hypot(u, v) || 1, sp = (D.speed || 3) * (held('shift') && !D.slow ? 1.5 : 1) * (F.slow || 1), c = Math.cos(F.yaw), s = Math.sin(F.yaw), tx = u || v ? (c * u - s * v) / l * sp : 0, tz = u || v ? (s * u + c * v) / l * sp : 0; P.vx = damp(P.vx || 0, tx, 9, dt); P.vz = damp(P.vz || 0, tz, 9, dt);
    if (D.move) D.move(F, dt, u, v, sp); else { const y = insideWalk(F, P.vx * dt, P.vz * dt), g = y ?? D.floor(P.x, P.z, P.y, F) ?? P.y; P.y = damp(P.y, g, 14, dt); }
    P.v = Math.hypot(P.vx, P.vz); if (P.v > 0.3) P.a = lerpAngle(P.a, Math.atan2(P.vz, P.vx), Math.min(1, dt * 10));
  } else { P.vx = P.vz = P.v = 0; }
  if (F.tasks.length) for (const q of F.tasks.slice()) { q.t -= dt; if (q.t <= 0) { F.tasks.splice(F.tasks.indexOf(q), 1); q.f(); } }
  D.step(F, dt); viewInside(F, dt);
}
const insideMove = (m, attack, t, o) => { if (m.userData.anim) animatePerson(m, attack, t, o); }; // as long as bodies are not loaded there is nothing to move
const insideLater = (F, t, f) => F.tasks.push({ t, f });
const inV = new THREE.Vector3(), inL = new THREE.Vector3(), inA = new THREE.Vector3();
function viewInside(F, dt) {
  const P = F.P, D = F.def, h = F.hero, cam = F.camera; h.position.set(P.x, P.y, P.z); h.rotation.y = Math.PI / 2 - P.a; const step = Math.floor((P.walked = (P.walked || 0) + P.v * dt) / 0.75); if (step !== F.stepN) { F.stepN = step; if (P.v > 0.4 && !P.air) sfx('step', Math.min(0.7, P.v / 6)); }
  if (h.userData.anim) animateHuman(h, F.pose || { speed: P.v, clip: P.air ? 'Jump_Loop' : undefined }, F.t); h.updateMatrixWorld(true);
  // ARIA: in the hand, like a full cup, unless she has gone ahead to show you something
  const u = h.userData, A = F.aria; if (F.ariaTo) { inA.copy(F.ariaTo); A.position.lerp(inA, Math.min(1, dt * 2.6)); A.position.y += Math.sin(F.t * 2.3) * 0.002; } else if (u.elbows && u.hands && !F.pose) { const fore = u.elbows[1].parent; rdV.set(0.12, 1.16, 0.62).applyMatrix4(h.matrixWorld); swingBone(fore, u.hands[1], rdV, 0.85); u.hands[1].getWorldPosition(inA); inA.y += 0.12; A.position.lerp(inA, Math.min(1, dt * 18)); } else { inA.set(P.x + Math.cos(F.yaw + 1) * 0.5, P.y + 1.45, P.z + Math.sin(F.yaw + 1) * 0.5); A.position.lerp(inA, Math.min(1, dt * 5)); }
  F.lamp.position.copy(A.position); F.lamp.position.y += 0.1;
  if (D.view) D.view(F, dt); if (F.shot) { F.shot(F, dt, cam); return; }
  // over the shoulder; where a wall is in the way the camera comes in close
  const yaw = F.yaw, tilt = LOOK.tilt, c = Math.cos(yaw), s = Math.sin(yaw); F.cy = damp(F.cy, P.y, 9, dt); const far = D.camFar || 2.9, side = D.camSide ?? 0.42; let ok = far; inL.set(P.x - s * side, F.cy + 1.5, P.z + c * side);
  if (!D.camOpen) for (let q = 0.3; q <= far; q += 0.15) { const x = inL.x - c * q, z = inL.z - s * q, g = D.floor(x, z, P.y, F); if (g === null || D.roof && D.roof(x, z, P.y, F) < F.cy + 1.55 - Math.sin(tilt) * q) { ok = Math.max(0.35, q - 0.3); break; } }
  F.zoom = damp(F.zoom, ok, ok < F.zoom ? 14 : 3, dt); const k = F.zoom * Math.cos(tilt); cam.position.set(inL.x - c * k, inL.y - Math.sin(tilt) * F.zoom + 0.12, inL.z - s * k); if (F.shake > 0) { F.shake = Math.max(0, F.shake - dt); cam.position.x += wobble(F.t, 1) * F.shake * 0.1; cam.position.y += wobble(F.t, 5) * F.shake * 0.1; }
  inV.set(inL.x + c * 4, inL.y + Math.sin(tilt) * 4, inL.z + s * 4); cam.up.set(0, 1, 0); cam.lookAt(inV); h.visible = F.zoom > 0.7;
}
// A flame that throws shadows: on High only, six small pictures for one candle.
function flameShade(l, far = 9) { if (GFX.quality !== 'high') return l; l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.12; l.shadow.camera.far = far; l.shadow.bias = -0.006; l.shadow.normalBias = 0.03; l.shadow.radius = 3; return l; }
// Rock, plaster, old wood: one material with a grain that needs no picture, wet where it is told to be.
function stoneMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: !!o.vc, color: o.color || '#8a7f70', roughness: o.rough ?? 0.9, metalness: 0, side: o.side || THREE.FrontSide, envMapIntensity: 0.12 }), fine = (o.fine || 1).toFixed(2), deep = (o.deep ?? 0.5).toFixed(2), wet = (o.wet || 0).toFixed(2), lite = GFX.quality === 'low'; m.userData.once = true;
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vStone;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vStone = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = (lite ? '#define LITE\n' : '') + 'varying vec3 vStone;\nfloat s1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }\nfloat s3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(s1(i), s1(i + vec3(1,0,0)), f.x), mix(s1(i + vec3(0,1,0)), s1(i + vec3(1,1,0)), f.x), f.y), mix(mix(s1(i + vec3(0,0,1)), s1(i + vec3(1,0,1)), f.x), mix(s1(i + vec3(0,1,1)), s1(i + vec3(1,1,1)), f.x), f.y), f.z); }\nmat3 sR = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64); float stoneH(vec3 p) { float h = s3(p * 1.3) * 0.55; p = sR * p; h += s3(p * 3.7) * 0.28;\n#ifndef LITE\n p = sR * p; h += s3(p * 9.1) * 0.1; h += s3(sR * p * 21.0) * 0.05; h -= smoothstep(0.7, 0.95, s3(vec3(p.x * 2.1, p.y * 7.0, p.z * 2.1))) * 0.12;\n#endif\n return h; }\n'
      + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec3 sP = vStone * ${fine}; float sH = stoneH(sP); diffuseColor.rgb *= 0.5 + 0.8 * sH; float sW = ${wet} * smoothstep(0.42, 0.7, s3(vStone * 0.6)); diffuseColor.rgb *= 1.0 - 0.45 * sW;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.16, sW * 0.85);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { float e = 0.03; vec3 g = vec3(stoneH(sP + vec3(e, 0, 0)) - sH, stoneH(sP + vec3(0, e, 0)) - sH, stoneH(sP + vec3(0, 0, e)) - sH) / e * ${deep} * (1.0 - 0.6 * sW); g = (viewMatrix * vec4(g, 0.0)).xyz; normal = normalize(normal - 0.35 * (g - dot(g, normal) * normal)); }`);
  }; m.customProgramCacheKey = () => 'stone' + fine + deep + wet + lite; return m;
}
// A flame: two crossed blades of light that lean where the air goes.
function flameMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, lean: { value: new THREE.Vector2(0, 0) } }, vertexShader: 'attribute vec4 at; uniform float t; uniform vec2 lean; varying vec2 vF; varying float vK; void main() { vF = uv; vK = at.w; float k = uv.y * uv.y, w = sin(t * 9.0 + at.x * 7.0) * 0.3 + sin(t * 23.0 + at.z * 5.0) * 0.18; vec4 q = viewMatrix * vec4(at.xyz + vec3(lean.x * k, uv.y * 0.15 * at.w, lean.y * k) * (1.0 + w * 0.35), 1.0); q.x += position.x * 0.05 * (1.0 + 0.2 * w) * step(0.001, at.w); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec2 vF; varying float vK; void main() { if (vK < 0.01) discard; float x = (vF.x - 0.5) * 2.0, w = sqrt(max(0.0, sin(3.1416 * pow(vF.y, 0.62)))) * (1.0 - vF.y * 0.35), a = smoothstep(1.0, 0.25, abs(x) / max(w, 0.02)); vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.86, 0.55), a * (1.0 - vF.y * 0.6)); c = mix(vec3(0.15, 0.3, 1.0), c, smoothstep(0.0, 0.16, vF.y)); gl_FragColor = vec4(c * a * 2.6, a); }' });
}
function flamesMesh(n) { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); g.instanceCount = n; const m = new THREE.Mesh(g, flameMat()); m.material.userData.once = true; m.frustumCulled = false; m.userData.at = at; return m; }
// Captain's K inside: the scene is over as if you had done it.
const insideSkip = F => { if (F.def.skip) F.def.skip(F); else leaveInside(F, true); };
