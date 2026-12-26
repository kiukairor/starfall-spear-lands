// LOOK 1, the side release that shows one face, one ship and one street, made as well as we can, beside what the game has today.
// look.html loads all the files of the game and then this one. No title, no story, and no save: look.html gives the page a store of its own that is thrown away with it.
// Everything is drawn by the game's own renderer and its own chain of pictures (js/gfx.js: renderScene), so what is seen here is what the game would show.
//
//   lookRoom({ id, name, at, views, lights, acts, async build(api) -> { now, old, cam, walk, update(dt, api) }, light(api) })
//     id      'face', 'ship' or 'street' (keys 1, 2, 3). Called again with the same id it takes the place of the room that was there; what it leaves out stays (the old side, for instance).
//     build   once, when the room is first entered. now: the new thing, old: the old one (left out: the game's own, which this file brings). Both are hung into api.scene and shown in turn (key O).
//     cam     { at: [x, y, z], yaw, pitch, dist, fov, near, far, low, high }: the camera turns round `at` (drag), between near and far (wheel), between low and high (pitch, radians). yaw 0 looks from +Z.
//     views   [{ name, ...cam }]: places to stand, key V goes round them. The first one is where one begins.
//     walk    instead of cam: { x, z, yaw, eye, speed, ground(x, z) -> height, free(x, z) -> may one stand there }: W A S D, drag turns the head.
//     lights  ['Lamp at night', 'Grey daylight', ...]: key L goes round them, api.lightNo says which.
//     light   sets lamps, sky, fog and film for old and new alike; called after build and whenever O, L or the graphics level change. What it put there before is taken away first. Keep the NUMBER of lamps the same
//             in all lights (intensity 0 is out): another number means another program for every material, and a stop of a second.
//     work    true: the new thing is not ready yet; the room then shows the old one and says so.
//     acts    [{ key: 'c', name: 'Canopy', run(api) }]: further keys of the room. Taken already: 1 2 3 O P L V G H F M, W A S D and the arrows.
//     update  every picture, dt in seconds; also while the old side is shown (api.old).
const LKR = { rooms: {}, order: ['face', 'ship', 'street'], now: null, id: '', old: false, bare: false, ts: 0, town: { state: 'none', wait: [] }, drag: null, keys: new Set(), yaw: 0, pitch: 0, dist: 1, moved: 0, ms: 0, sec: { n: 0, t: 0, fps: 0 }, wipe: 0 };
const lookE = id => document.getElementById(id);

function lookRoom(def) { LKR.rooms[def.id] = Object.assign({}, LKR.rooms[def.id], { work: false }, def); }

// ---------- What a room is given ----------
function lookApi(q) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.03, 600), lamps = new THREE.Group(); scene.add(lamps); scene.background = new THREE.Color('#0b0d11');
  const api = {
    scene, camera: cam, lamps, renderer: R.renderer, time: 0, dt: 0, lightNo: 0, room: q, film: {}, sunAt: new THREE.Vector3(0.4, 0.6, 0.5),
    get old() { return lookOld(q); }, get level() { return GFX.quality; }, get lite() { return GFX.quality === 'light'; }, get hidden() { return LKR.bare; }, get canvas() { return R.renderer.domElement; },
    // Light from far away. o: { shadow: half the width of the lit square in metres, at: [x, y, z] its middle, size: points of the shadow picture, soft }
    sun(color, power, x, y, z, o = {}) {
      const l = new THREE.DirectionalLight(color, power), at = o.at || [0, 0, 0], d = o.far || 30; l.position.set(x, y, z).normalize().multiplyScalar(d).add(tmpV.set(...at)); l.target.position.set(...at); lamps.add(l, l.target); api.sunAt.set(x, y, z).normalize();
      if (o.shadow) { l.castShadow = true; const s = l.shadow, h = o.shadow, m = o.size || gfxLevel().shadow; s.mapSize.set(m, m); Object.assign(s.camera, { left: -h, right: h, top: h, bottom: -h, near: 0.1, far: d * 2 }); s.bias = o.bias ?? -0.0004; s.normalBias = o.normalBias ?? 0.02; s.radius = o.soft ?? 2; }
      return l;
    },
    // A lamp near by. o: { reach, decay, cone: half angle in radians, edge: 0 to 1, to: [x, y, z], shadow: true, size }
    lamp(color, power, x, y, z, o = {}) {
      const l = o.cone ? new THREE.SpotLight(color, power, o.reach || 0, o.cone, o.edge ?? 0.5, o.decay ?? 2) : new THREE.PointLight(color, power, o.reach || 0, o.decay ?? 2); l.position.set(x, y, z); lamps.add(l); if (o.cone) { l.target.position.set(...(o.to || [0, 0, 0])); lamps.add(l.target); }
      if (o.shadow) { l.castShadow = true; const m = o.size || (o.cone ? 1024 : 512); l.shadow.mapSize.set(m, m); l.shadow.camera.near = 0.05; l.shadow.camera.far = o.reach || 20; l.shadow.bias = o.bias ?? -0.0008; l.shadow.normalBias = o.normalBias ?? 0.01; l.shadow.radius = o.soft ?? 3; } return l;
    },
    // The light of the surroundings, which every material mirrors: a sky of three colours (linear values may be above 1) and bright spots in it: { dir: [x, y, z], size: 0 to 1, color, power }. show: it is also what one sees behind everything (without the spots; lamps: true shows them too).
    sky(top, horizon, ground, spots = [], o = {}) { lookEnv(api, lookDome(top, horizon, ground, spots), o, o.show && !o.lamps && spots.length ? lookDome(top, horizon, ground, []) : null); api.liteSky = [top, horizon, ground, spots[0]]; return scene.environment; },
    // The same from a little scene of your own (panels of light, a room, a street), photographed from [x, y, z].
    env(s, o = {}) { lookEnv(api, s, o); return scene.environment; },
    fog(color, thick, low = 0.12) { scene.fog = color === null ? null : new THREE.Fog(color, 0, 100); api.air = color === null ? null : [thick, low]; },
    // The last pass: exp (exposure), sat, con (contrast), lift [r, g, b], gain [r, g, b], tone [depth of the shadows, how cold, how quiet the colours], shade (colour of the shadows), blur: { at: metres that are sharp, much: 0 to 1 }, glow, edge (dark corners)
    look(o) { Object.assign(api.film, o); },
    // Files. Pictures and models have to come as base64 inside a script, as everything in assets/ does: a page opened from a folder may not hand other pictures to the graphics card.
    load: src => lookLoad(src), model: name => parseGlb(name),
    picture(data, o = {}) { return new Promise((ok, no) => new THREE.TextureLoader().load(data, t => { if (o.color !== false) t.encoding = THREE.sRGBEncoding; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = o.flipY ?? true; t.anisotropy = Math.min(8, R.renderer.capabilities.getMaxAnisotropy()); ok(t); }, undefined, no)); },
    wait(text) { lookCover(text); }, view(i) { lookView(i); }, relight() { lookLamps(q); }, say(who, text) { return Voice.start(who, text, null, 6); }, level_(q) { setQuality(q, true); },
  };
  return api;
}
const LOOK_FILES = {};
function lookLoad(src) { return LOOK_FILES[src] || (LOOK_FILES[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => no(new Error('not there: ' + src)); document.head.appendChild(s); })); }

function lookDome(top, horizon, ground, spots) {
  const C = c => (Array.isArray(c) ? new THREE.Color(...c) : new THREE.Color(c)), s = new THREE.Scene(), n = spots.length, u = { top: { value: C(top) }, hor: { value: C(horizon) }, gro: { value: C(ground) }, dir: { value: spots.map(q => new THREE.Vector4(...new THREE.Vector3(...q.dir).normalize().toArray(), 1 - (q.size ?? 0.05))) }, col: { value: spots.map(q => C(q.color).multiplyScalar(q.power ?? 4)) } };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, hor, gro; ${n ? `uniform vec4 dir[${n}]; uniform vec3 col[${n}];` : ''} varying vec3 vDir;
      void main() { vec3 d = normalize(vDir), c = d.y > 0.0 ? mix(hor, top, pow(d.y, 0.55)) : mix(hor, gro, pow(-d.y, 0.4));
        ${n ? `for (int i = 0; i < ${n}; i++) { float k = dot(d, dir[i].xyz); c += col[i] * smoothstep(dir[i].w, mix(dir[i].w, 1.0, 0.5), k); }` : ''}
        gl_FragColor = vec4(c, 1.0); }` })));
  return s;
}
function lookEnv(api, s, o, seen) { // photographs the little scene and keeps the picture as the light of the surroundings; the picture before it goes back
  const P = LKR.pmrem || (LKR.pmrem = new THREE.PMREMGenerator(R.renderer)), was = api.envRt, r = R.renderer, exp = r.toneMappingExposure, t = r.getRenderTarget(); api.envRt = onFlatGround(() => P.fromScene(s, o.blur ?? 0.02, 0.1, 100)); r.setRenderTarget(t); r.toneMappingExposure = exp;
  if (was) was.dispose(); api.scene.environment = api.envRt.texture; if (o.show) { if (api.dome) { api.scene.remove(api.dome); } { const d = seen || s; api.dome = d.children.length === 1 ? d.children[0] : d; } api.dome.frustumCulled = false; api.dome.renderOrder = -10; api.dome.traverse(m => { m.frustumCulled = false; }); api.scene.add(api.dome); } else if (api.dome) { api.scene.remove(api.dome); api.dome = null; }
}

// ---------- Going from room to room ----------
async function lookGo(id) {
  const def = LKR.rooms[id]; if (!def || LKR.busy) return; let q = def.made; LKR.busy = id; lookCover(q ? '' : def.wait || `${def.name} …`);
  try {
    if (!q) { await lookBreath(); q = { def, api: null, view: 0 }; q.api = lookApi(q); Object.assign(q, await def.build(q.api)); if (!q.old && def.before) q.old = await def.before(q.api); for (const k of ['now', 'old']) if (q[k] && q[k].isObject3D && !q[k].parent) q.api.scene.add(q[k]); def.made = q; lookStand(q, 0); }
    if (lookOld(q) && def.town) await lookTown();
    LKR.now = q; LKR.id = id; lookLamps(q); lookSides(q); await lookBreath(); await lookWarm(q);
  } catch (e) { console.error('Look 1, room ' + id + ':', e); lookCover(`This room could not be built: ${e.message}`); LKR.busy = ''; return; }
  LKR.busy = ''; lookCover(null); lookLine();
}
const lookBreath = (n = 2) => new Promise(ok => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
// All programs of a room are made behind the cover, side by side where the browser can do that.
async function lookWarm(q) {
  if (lookInTown()) return; const r = R.renderer, gl = r.getContext(), S = q.api.scene, ext = gl.getExtension('KHR_parallel_shader_compile'), was = r.getRenderTarget(), check = r.debug.checkShaderErrors; r.debug.checkShaderErrors = false;
  r.setRenderTarget(POST.rt); try { r.compile(S, q.api.camera); } catch (e) { console.warn('warm', e); } finally { r.setRenderTarget(was); r.debug.checkShaderErrors = check; } if (ext) { const t = performance.now(); while (performance.now() - t < 15000 && r.info.programs.some(p => p.program && !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR))) await lookBreath(1); }
  lookDraw(q, 0); lookDraw(q, 0); gl.getError(); await lookBreath(1);
}
function lookSides(q) { const old = lookOld(q), town = old && q.def.town; if (q.now && q.now !== q.old) q.now.visible = !old; if (q.old && q.old.isObject3D && q.old !== q.now) q.old.visible = old && !town; GFX.shadowDue = true; }
function lookLamps(q) {
  const A = q.api; for (const l of [...A.lamps.children]) { if (l.shadow && l.shadow.map) l.shadow.map.dispose(); A.lamps.remove(l); } A.film = {}; A.air = null; A.scene.fog = null; if (q.def.light) q.def.light(A); GFX.shadowDue = true;
  if (A.liteSky) { const [t, h, g, s] = A.liteSky, C = c => (Array.isArray(c) ? new THREE.Color(...c) : new THREE.Color(c)); lightSky({ top: { value: C(t) }, horizon: { value: C(h) }, ground: { value: C(g) }, sunColor: { value: s ? C(s.color).multiplyScalar((s.power ?? 4) * (s.size ?? 0.05) * 2) : new THREE.Color(0) }, sunDir: { value: s ? new THREE.Vector3(...s.dir).normalize() : new THREE.Vector3(0, 1, 0) } }); }
}
async function lookFlip() { // key O
  const q = LKR.now; if (!q || LKR.busy || q.def.work) return; LKR.old = !LKR.old;
  if (LKR.old && q.def.town && LKR.town.state !== 'here') { LKR.busy = 'town'; try { await lookTown(); } catch (e) { console.error(e); LKR.old = false; } LKR.busy = ''; lookCover(null); }
  lookSides(q); lookLamps(q); lookLine();
}

// ---------- Standing, turning, walking ----------
function lookStand(q, i) { const V = q.def.views || q.views, c = Object.assign({}, q.cam, V && V[i]); q.view = i; if (q.walk && !q.pos) q.pos = { x: q.walk.x, z: q.walk.z, yaw: q.walk.yaw || 0, pitch: 0 }; if (V && V[i] && q.walk) Object.assign(q.pos, V[i]); q.want = { yaw: 0, pitch: 0.05, dist: 2, fov: 32, near: 0.3, far: 20, low: -0.3, high: 1.3, ...c, at: [...(c.at || [0, 1, 0])] }; if (!q.is) q.is = { ...q.want, at: [...q.want.at] }; else { const t = Math.PI * 2; q.is.yaw = q.want.yaw + ((q.is.yaw - q.want.yaw + Math.PI) % t + t) % t - Math.PI; } }
function lookView(i) { const q = LKR.now, V = q && (q.def.views || q.views); if (V) { lookStand(q, (i + V.length) % V.length); lookLine(); } }
function lookEye(q, dt) {
  const c = q.api.camera, W = q.walk, asp = window.innerWidth / window.innerHeight; if (c.aspect !== asp) c.aspect = asp;
  if (W) { const P = q.pos, K = LKR.keys, f = (K.has('w') || K.has('arrowup') ? 1 : 0) - (K.has('s') || K.has('arrowdown') ? 1 : 0), s = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0), v = (W.speed || 1.7) * (K.has('shift') ? 2.6 : 1), sn = Math.sin(P.yaw), cs = Math.cos(P.yaw); P.yaw += ((K.has('arrowright') ? 1 : 0) - (K.has('arrowleft') ? 1 : 0)) * dt * 1.4;
    const l = Math.hypot(f, s) || 1, k = 1 - Math.exp(-dt * 9); P.vx = (P.vx || 0) + ((sn * f + cs * s) / l * v * (f || s ? 1 : 0) - (P.vx || 0)) * k; P.vz = (P.vz || 0) + ((-cs * f + sn * s) / l * v * (f || s ? 1 : 0) - (P.vz || 0)) * k; const may = lookInTown() ? lookTownFree : W.free || (() => true), nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
    if (may(nx, nz)) { P.x = nx; P.z = nz; } else if (may(nx, P.z)) P.x = nx; else if (may(P.x, nz)) P.z = nz; P.step = (P.step || 0) + Math.hypot(P.vx, P.vz) * dt; const y = (W.ground ? W.ground(P.x, P.z) : 0); P.y = P.y === undefined ? y : P.y + (y - P.y) * (1 - Math.exp(-dt * 12)); // yaw 0 looks to -Z, turning right is positive
    c.position.set(P.x, P.y + (W.eye || 1.65) + Math.sin(P.step * 4.1) * 0.012, P.z); c.rotation.set(P.pitch, -P.yaw, 0, 'YXZ'); if (c.fov !== (W.fov || 58) || c.lookAspect !== asp) { c.fov = W.fov || 58; c.lookAspect = asp; c.updateProjectionMatrix(); } c.updateMatrixWorld(); return; }
  const a = q.is, b = q.want, k = 1 - Math.exp(-dt * 7); for (const n of ['yaw', 'pitch', 'dist', 'fov']) a[n] += (b[n] - a[n]) * k; for (let i = 0; i < 3; i++) a.at[i] += (b.at[i] - a.at[i]) * k; const y = Math.sin(a.pitch) * a.dist, h = Math.cos(a.pitch) * a.dist;
  c.position.set(a.at[0] + Math.sin(a.yaw) * h, Math.max(b.floor ?? 0.05, a.at[1] + y), a.at[2] + Math.cos(a.yaw) * h); c.up.set(0, 1, 0); c.lookAt(a.at[0], a.at[1], a.at[2]); c.fov = a.fov * (asp < 1 ? 1.35 : 1); c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---------- Every picture ----------
function lookFrame(ts) {
  requestAnimationFrame(lookFrame); const L = LKR, gap = ts - L.ts; if (GFX.quality === 'light' && gap < 25.5 && gap >= 0) return; L.ts = ts; const dt = Math.min(0.05, Math.max(0, gap / 1000 || 0)), q = L.now; L.sec.n++; L.sec.t += Math.min(gap, 1000) || 0; if (L.sec.t > 700) { L.sec.fps = Math.round(L.sec.n * 1000 / L.sec.t); L.sec.n = L.sec.t = 0; lookTag(); }
  if (L.town.state === 'building') { window.frame(ts); return; } if (!q || L.busy) return; q.api.time += dt; q.api.dt = dt; lookStep(q, dt, ts);
}
function lookStep(q, dt, ts) {
  if (lookInTown()) { lookEye(q, dt); if (q.update) q.update(dt, q.api); lookTownFrame(q, ts); return; }
  R.realDt = dt; SC_TIME.value += dt; GFX.clock += dt; lookEye(q, dt); if (q.update) q.update(dt, q.api); if (q.old && q.old.lookStep) q.old.lookStep(dt, q.api); lookDraw(q, dt);
}
const lookOld = (q = LKR.now) => LKR.old || !!q && !!q.def.work; // is the old side shown?
const lookInTown = () => lookOld() && !!LKR.now && !!LKR.now.def.town && LKR.town.state === 'here';
function lookDraw(q) { // a room of its own: the game's picture of another place (R.picture, js/hill.js), on flat ground
  const A = q.api; if (A.dome) A.dome.position.copy(A.camera.position); const run = G.running, exp = R.renderer.toneMappingExposure, air = FOGU.a.slice(); G.running = false; LKR.draw = A; R.renderer.toneMappingExposure = A.film.exp ?? exp; if (A.air) { FOGU.a[0] = A.air[0]; FOGU.a[1] = A.air[1]; } FOGU.a[3] = 0;
  R.picture = { scene: A.scene, camera: A.camera, sun: A.sunAt }; try { onFlatGround(() => timeCard(drawPicture)); } finally { R.picture = null; LKR.draw = null; G.running = run; R.renderer.toneMappingExposure = exp; FOGU.a.set(air); }
}
// The film of a room, laid over the numbers of the last pass (js/mood.js fills them in every picture).
{ const was = window.moodUniforms; window.moodUniforms = function (u) {
  const A = LKR.draw, F = A && A.film; if (!F) { was(u); return; } was(u); u.night.value = F.night ?? 0; u.air.value.x = 0; const keep = LKR.keep || (LKR.keep = { s: u.saturation.value, c: u.contrast.value, l: u.lift.value.clone(), g: u.gain.value.clone() });
  u.saturation.value = F.sat ?? 1; u.contrast.value = F.con ?? 1.04; u.lift.value.set(...(F.lift || [0, 0, 0])); u.gain.value.set(...(F.gain || [1, 1, 1])); if (F.tone) u.tone.value.set(F.tone[0], F.tone[1], F.tone[2], 0); else u.tone.value.set(0, 0, 1, 0); if (F.shade) u.shadeCol.value.set(F.shade); u.bright.value.z = F.edge ?? 0.3; if (F.glow !== undefined) u.strength.value *= F.glow;
}; }
{ const was = window.drawAll; window.drawAll = function () { const u = POST.comp.uniforms, k = LKR.keep; if (!LKR.draw && k) { u.saturation.value = k.s; u.contrast.value = k.c; u.lift.value.copy(k.l); u.gain.value.copy(k.g); LKR.keep = null; } was.apply(this, arguments); }; }
{ const was = window.moodPano; window.moodPano = function () { if (!LKR.draw) was(); }; } // the sky of the town is not painted while one is in a room

// ---------- The old street: the town of the game, as it stands ----------
function lookTown() {
  const T = LKR.town; if (T.state === 'here') return Promise.resolve(); return new Promise((ok, no) => {
    T.wait.push(ok); if (T.state !== 'none') return; T.state = 'fetching'; const say = setInterval(() => { let a = 0, b = 0; for (const [n, mb] of Object.entries(EARTH_FILES)) { b += mb; if (ELD.got[n]) a += mb; } lookCover(T.state === 'fetching' ? `The old avenue, as it is in the game: ${Math.round(a / b * 100)} %` : 'The old avenue is being built: ten seconds, only once'); }, 200);
    lookCover('The old avenue, as it is in the game'); earthFetch(() => { T.state = 'building'; const g = captainProg(STEP_AT.e_lamps, 'earth'); g.captain = 1; g.guide = 0; g.earth = g.earth || earthNew(); g.earth.done = Object.assign(g.earth.done || {}, { e_ticket: 1 }, Object.fromEntries(HOME_IDS.filter(id => id !== 'corner').map(id => [id, 1]))); // every street that can come home has done so: the best the old one has to show
      CAP.quiet = true; { const D = DECOR_DEFS, make = window.buildDecorDefs; window.buildDecorDefs = () => D; for (const p of PLANETS) landField(p.id); prepareZones(); window.buildDecorDefs = make; } readyLand('earth', () => { G.prog = g; G.player = G.player || makePlayer(); startGame(g); CAP.quiet = false; }, g); const t0 = performance.now(), look = () => { if (G.running && R.world && !READY.hold && !READY.building && READY.open || performance.now() - t0 > 90000) { clearInterval(say); T.state = 'here'; T.ms = performance.now() - t0; for (const f of T.wait.splice(0)) f(); } else requestAnimationFrame(look); }; look(); });
  });
}
const lookTownFree = (x, z) => !blockedAt(x * PX, z * PX, 14) && landD(x, z) < -0.3;
function lookTownFrame(q, ts) { // the whole game goes on in the town, only that nobody plays: the camera is ours, the hero is nowhere to be seen
  const P = q.pos, p = G.player; p.x = P.x * PX; p.y = P.z * PX; p.vx = p.vy = 0; p.hp = p.maxHp || p.hp; p.angle = R.cam.yaw = P.yaw - Math.PI / 2; R.heroHide = true; input.keys.clear(); G.running = true; G.paused = false; if (R.beacon) R.beacon.visible = false; window.frame(ts);
}
{ const was = window.updateCamera; window.updateCamera = function (dt) { if (!lookInTown()) return was(dt); const P = LKR.now.pos, c = R.camera; c.position.set(P.x, hillAt(P.x, P.z) + 1.65, P.z); c.rotation.set(P.pitch, -P.yaw, 0, 'YXZ'); if (Math.abs(c.fov - 58) > 0.01) { c.fov = 58; c.updateProjectionMatrix(); } R.cam.pos.copy(c.position); R.cam.ready = true; }; }
{ const was = window.syncHero; window.syncHero = function () { was.apply(this, arguments); if (LKR.now) for (const k of ['hero', 'aria', 'weapon']) if (R[k]) R[k].visible = false; }; }
{ const was = window.renderOverlay; window.renderOverlay = function () { if (!window.LOOK_PAGE) was(); }; }
// Nobody tells a story here: no talk, no remark, no notice, no film, no music.
for (const n of ['playDialogue', 'remark', 'toast', 'banner', 'startStep', 'startMusic', 'saveGame', 'setGoal', 'recapStory', 'storyUpdate', 'updateMusic', 'showMenu', 'placeName', 'playCine']) if (typeof window[n] === 'function') window[n] = function () {};
Voice.aside = Voice.radio = function () { return 0; };

// ---------- The old face and the old ship ----------
async function lookOldFace() { // Awa as she stands at the bus shelter
  while (!HUMANS.ready && !HUMANS.failed) await lookBreath(3); const f = STRANDED.folk.awa, m = onGlass(strandModel(f)), g = new THREE.Group(); g.add(m); let t = 0; const cp = new THREE.Vector3();
  g.lookStep = (dt, api) => { if (!g.visible) return; t += dt; animatePerson(m, 0, t, { speed: 0, idle: 'Idle_Loop' }); m.updateMatrixWorld(true); cp.copy(api.camera.position); lookTowards(m, cp.x, cp.y, cp.z, 0.8, dt); }; g.model = m; return g;
}
async function lookOldShip() { loadShip(); while (NS.load && !NS.g) await lookBreath(3); const g = makeNewShip('mended'), s = g.userData.ship; g.lookStep = () => {}; g.ship = s; return g; }

// ---------- The three rooms, until the new things come ----------
function lookBlank(text, h, r) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#8b8f94'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#23262a'; x.font = '600 46px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillText(text, 256, 80); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g; }
function lookFloor(r, color) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.55 })); m.receiveShadow = true; return m; }
lookRoom({ id: 'face', name: 'Awa', work: true, wait: 'One face', lights: ['Lamp at night', 'Grey daylight', 'By her telephone'],
  views: [{ name: 'As in a talk', at: [0, 1.52, 0], yaw: 0.45, pitch: 0.02, dist: 1.5, fov: 31 }, { name: 'Three metres', at: [0, 1.42, 0], yaw: 0.3, pitch: 0.02, dist: 3, fov: 31 }, { name: 'From the side', at: [0, 1.52, 0], yaw: 1.5, pitch: 0.02, dist: 1.3, fov: 31 }, { name: 'Very close', at: [0, 1.55, 0], yaw: 0.25, pitch: 0, dist: 0.62, fov: 31 }],
  before: lookOldFace, async build(api) { api.scene.add(lookFloor(6, '#3a3d42')); const g = lookBlank('AWA, NEW', 1.7, 0.14); return { now: g, cam: { near: 0.4, far: 6, low: -0.5, high: 0.9 } }; },
  light(api) {
    const n = api.lightNo; if (n === 0) { api.sky([0.012, 0.018, 0.035], [0.05, 0.045, 0.05], [0.012, 0.011, 0.012], [{ dir: [1, 0.8, 0.9], size: 0.03, color: '#ffc58a', power: 7 }, { dir: [-1, 0.15, -0.6], size: 0.02, color: '#86b4ff', power: 3 }], { show: true }); }
    if (n === 1) api.sky([0.62, 0.68, 0.76], [0.46, 0.49, 0.53], [0.12, 0.12, 0.12], [{ dir: [0.3, 1, 0.4], size: 0.3, color: '#ffffff', power: 0.35 }], { show: true }); if (n === 2) api.sky([0.008, 0.011, 0.02], [0.022, 0.024, 0.032], [0.006, 0.006, 0.008], [{ dir: [-1, 0.2, -1], size: 0.03, color: '#ff9c50', power: 2.4 }], { show: true });
    api.lamp('#ffb877', n === 0 ? 11 : 0, 1.5, 3.3, 1.5, { cone: 0.7, edge: 0.8, to: [0, 1.5, 0], reach: 9, shadow: true }); api.lamp('#9fc4ff', n === 0 ? 3 : n === 2 ? 1.2 : 0, -1.8, 2.2, -1.7, { reach: 8 }); api.lamp('#cfe2ff', n === 2 ? 0.34 : 0, 0.02, 1.33, 0.36, { reach: 2 }); api.sun('#eef3ff', n === 1 ? 0.8 : 0, 0.4, 1, 0.6, { shadow: 1.6, at: [0, 1.2, 0] }); api.look({ exp: n === 1 ? 0.95 : 1.05, sat: 1, con: 1.05 });
  } });
lookRoom({ id: 'ship', name: 'The Lumen', work: true, wait: 'One ship', views: [{ name: 'From the front, left', yaw: 0.7, pitch: 0.16, dist: 13 }, { name: 'From the side', yaw: Math.PI / 2, pitch: 0.06, dist: 13 }, { name: 'From behind', yaw: 2.6, pitch: 0.2, dist: 13 }, { name: 'Close by', yaw: 0.4, pitch: 0.12, dist: 5.5 }], lights: ['Evening on the field', 'In space'],
  before: lookOldShip, async build(api) { api.scene.add(lookFloor(60, '#26282a')); return { now: lookBlank('LUMEN, NEW', 2, 2), cam: { at: [0, 1.4, 0], fov: 34, near: 2.5, far: 40, low: -0.05, high: 1.4 } }; },
  light(api) { const n = api.lightNo; api.sky(n ? [0.004, 0.005, 0.01] : [0.10, 0.15, 0.28], n ? [0.006, 0.007, 0.012] : [0.62, 0.42, 0.30], n ? [0.004, 0.004, 0.006] : [0.05, 0.05, 0.055], [{ dir: [-0.6, n ? 0.5 : 0.18, -0.8], size: 0.02, color: '#ffd2a0', power: n ? 40 : 14 }, { dir: [0.6, 0.9, 0.5], size: 0.12, color: '#cfe0ff', power: n ? 0.2 : 0.9 }], { show: true }); api.sun('#ffc998', n ? 4 : 2.6, -0.6, n ? 0.5 : 0.28, -0.8, { shadow: 9, at: [0, 1, 0] }); api.sun('#a8c4ff', 0.5, 0.6, 0.5, 0.8); api.look({ exp: 1, sat: 1, con: 1.05 }); } });
lookRoom({ id: 'street', name: 'The avenue', town: true, work: true, at: { x: 604, z: 408 }, wait: 'One street', async build(api) {
  const x0 = 604, z0 = 408, g = new THREE.Group(), box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); }; g.add(lookFloor(90, '#33363a')); g.children[0].position.set(x0, 0, z0);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const a = 0.6, u = i * 11 - 6, v = s * 13, h = 11 + (i * 7 + s * 3) % 5; box(10, h, 10, x0 + Math.cos(a) * u - Math.sin(a) * v, h / 2, z0 + Math.sin(a) * u + Math.cos(a) * v, '#8f8a80'); g.children[g.children.length - 1].rotation.y = -a; } return { now: g, walk: { x: x0, z: z0, yaw: 2.2, eye: 1.65, free: (x, z) => Math.hypot(x - x0, z - z0) < 60 } }; },
  light(api) { api.sky([0.05, 0.09, 0.22], [0.30, 0.30, 0.38], [0.04, 0.04, 0.05], [{ dir: [-0.8, 0.08, -0.5], size: 0.05, color: '#ffb27c', power: 1.6 }], { show: true }); api.sun('#a9c0ff', 0.7, 0.3, 1, 0.2, { shadow: 40, at: [604, 0, 408], far: 60 }); api.fog('#3b4152', 0.004); api.look({ exp: 1.05, sat: 1.02, con: 1.05 }); } });

// ---------- The page ----------
function lookCover(text) { const c = lookE('look-cover'); if (text === null) { c.classList.remove('on'); return; } c.classList.add('on'); lookE('look-wait').textContent = text; }
function lookTag() { const q = LKR.now; if (!q) return; lookE('look-name').textContent = q.def.name; lookE('look-side').textContent = q.def.work ? 'as it is in the game today; the new one is in work' : LKR.old ? 'old: as it is in the game today' : 'new'; const f = lookE('look-fps'); if (f) f.textContent = `${LKR.sec.fps} pictures a second${SPEED.gpu ? `, card ${SPEED.gpu.toFixed(1)} ms` : ''}`; }
function lookLine() {
  const q = LKR.now, L = lookE('look-line'); if (!q) return; const D = q.def, k = (key, name, on) => `<button data-k="${key}"${on ? ' class="on"' : ''}><kbd>${key === ' ' ? 'Space' : key.toUpperCase()}</kbd>${name}</button>`, V = D.views || q.views, W = q.walk;
  L.innerHTML = LKR.order.map((id, i) => k(String(i + 1), LKR.rooms[id].name, id === LKR.id)).join('') + '<i></i>' + (D.work ? '' : k('o', LKR.old ? 'Old, show new' : 'New, show old', LKR.old)) + (window.lookPicture ? k('p', lookPicture() ? 'Picture: new' : 'Picture: old') : '') + (D.lights && !(lookOld(q) && D.town) ? k('l', D.lights[q.api.lightNo]) : '') + (V ? k('v', V[q.view].name) : '') + (D.acts || q.acts || []).map(a => k(a.key, typeof a.name === 'function' ? a.name(q.api) : a.name)).join('') + '<i></i>' + (W ? '<span><kbd>W A S D</kbd>walk, <kbd>Drag</kbd>look</span>' : '<span><kbd>Drag</kbd>turn, <kbd>Wheel</kbd>nearer</span>') + k('g', gfxLevel().name) + k('h', 'Hide this') + '<span id="look-fps"></span>'; lookTag();
}
function lookKey(k) {
  const q = LKR.now, i = '123'.indexOf(k); if (i >= 0) { lookGo(LKR.order[i]); return true; } if (k === 'h') { LKR.bare = !LKR.bare; document.body.classList.toggle('bare', LKR.bare); return true; } if (!q || LKR.busy) return false;
  const own = (q.def.acts || q.acts || []).find(a => a.key === k); if (own) { own.run(q.api); lookLine(); return true; } const n = q.def.lights;
  if (k === 'o') lookFlip(); else if (k === 'p' && window.lookPicture) { lookPicture(!lookPicture()); lookLine(); } else if (k === 'l' && n) { q.api.lightNo = (q.api.lightNo + 1) % n.length; lookLamps(q); lookLine(); } else if (k === 'v') lookView(q.view + 1);
  else if (k === 'g') { const L = ['high', 'mid', 'low', 'light']; lookLevel(L[(L.indexOf(GFX.quality) + 1) % 4]); } else return false; return true;
}
function lookLevel(id) { GFX.auto = false; GFX.quality = id; GFX.scale = 1; applyQuality(); SPEED.gpu = 0; if (LKR.now) lookLamps(LKR.now); lookLine(); }
function lookHands() { // before anybody else: the game itself hears no key and no click on this page
  const eat = e => { e.stopImmediatePropagation(); }, name = e => (/^Key[A-Z]$/.test(e.code) ? (e.key.length === 1 && /[a-z]/i.test(e.key) ? e.key : e.code.slice(3)) : /^Digit\d$/.test(e.code) ? e.code.slice(5) : e.key).toLowerCase(), walk = e => (/^Key[WASD]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase());
  addEventListener('keydown', e => { eat(e); if (e.ctrlKey || e.metaKey || e.altKey) return; LKR.keys.add(walk(e)); if (/^arrow|^ $/.test(e.key.toLowerCase())) e.preventDefault(); if (e.repeat) return; if (LKR.now && LKR.now.walk && 'wasd'.includes(walk(e))) return; lookKey(name(e)); }, true);
  addEventListener('keyup', e => { eat(e); LKR.keys.delete(walk(e)); }, true); addEventListener('blur', () => { LKR.keys.clear(); LKR.drag = null; }, true); const cv = R.renderer.domElement;
  const wake = () => { if (typeof AUDIO === 'object' && !AUDIO.ctx && typeof initAudio === 'function') try { initAudio(); } catch (e) { /* silent */ } if (AUDIO.ctx && AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume(); };
  for (const n of ['mousedown', 'mouseup', 'mousemove', 'click', 'contextmenu']) addEventListener(n, e => { if (e.target === cv || n !== 'click') { if (n === 'contextmenu') e.preventDefault(); if (!(e.target.closest && e.target.closest('#look-line')) || n !== 'click') eat(e); } }, true);
  addEventListener('pointerdown', e => { wake(); const b = e.target.closest && e.target.closest('#look-line button'); if (b) { LKR.press = b.dataset.k; return; } if (e.target !== cv) return; LKR.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); }, true);
  addEventListener('pointermove', e => { const D = LKR.drag, q = LKR.now; if (!D || D.id !== e.pointerId || !q) return; const dx = e.clientX - D.x, dy = e.clientY - D.y; D.x = e.clientX; D.y = e.clientY; const h = window.innerHeight; if (q.walk) { q.pos.yaw -= dx / h * 1.5; q.pos.pitch = clamp(q.pos.pitch + dy / h * 1.2, -1.2, 1.2); } else { const w = q.want; w.yaw -= dx / h * 4; w.pitch = clamp(w.pitch + dy / h * 2.6, w.low, w.high); } }, true);
  const up = e => { if (LKR.press) { const b = e.target.closest && e.target.closest('#look-line button'), k = LKR.press; LKR.press = null; if (b && b.dataset.k === k) { b.blur(); lookKey(k); } } LKR.drag = null; document.body.classList.remove('dragging'); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('wheel', e => { eat(e); e.preventDefault(); const q = LKR.now; if (!q || q.walk) return; const w = q.want; w.dist = clamp(w.dist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), w.near, w.far); }, { capture: true, passive: false });
}
function lookBegin() { // from look.html, when every file is there
  if (!window.LOOK_PAGE) return; useLand('haven'); DECOR_DEFS = buildDecorDefs(); initRenderer(); samePrograms(R.renderer); lookHands(); resizeRenderer(); addEventListener('resize', resizeRenderer); initUi(); G.planet = PLANET_BY_ID.earth; applyLook(G.planet); LOOK.never = true; GFX.auto = false; if (LIGHT.weak || LIGHT.asked) { LIGHT.asked = 0; GFX.quality = 'light'; } applyQuality();
  document.body.classList.remove('opening'); const m = /[#&?]room=(\w+)/.exec(location.href), old = /[#&?]old\b/.test(location.href), l = /[#&?]level=(\w+)/.exec(location.href); if (l && GFX_LEVELS[l[1]]) lookLevel(l[1]); if (old) LKR.old = true; requestAnimationFrame(lookFrame); lookGo(m && LKR.rooms[m[1]] ? m[1] : 'face');
}
