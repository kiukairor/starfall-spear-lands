// LOOK 1, the side release that shows seventeen faces, one ship and two streets, made as well as we can, beside what the game has today.
// look.html loads all the files of the game and then this one. No title, no story, and no save: look.html gives the page a store of its own that is thrown away with it.
// Everything is drawn by the game's own renderer and its own chain of pictures (js/gfx.js: renderScene), so what is seen here is what the game would show.
//
//   lookRoom({ id, name, at, views, lights, acts, async build(api) -> { now, old, cam, walk, update(dt, api) }, light(api) })
//     title(pos)  another name at the top left for where one stands just now (optional).
//     name    stands at the top left, and beside the key of the room if there is no `tab` (a room that shows several things in turn: tab 'Faces', name of the one that is there now; then lookTag() and lookLine()).
//     id      'face', 'ship' or 'street' (keys 1, 2, 3). Called again with the same id it takes the place of the room that was there; what it leaves out stays (the old side, for instance).
//     build   once, when the room is first entered. now: the new thing, old: the old one (left out: the game's own, which this file brings). Both are hung into api.scene and shown in turn (key O).
//     cam     { at: [x, y, z], yaw, pitch, dist, fov, near, far, low, high }: the camera turns round `at` (drag), between near and far (wheel), between low and high (pitch, radians). yaw 0 looks from +Z.
//     views   [{ name, ...cam }]: places to stand, key V goes round them (with old: true only on the old side). The first one is where one begins.
//     walk    instead of cam: { x, z, yaw, eye, speed, ground(x, z) -> height, free(x, z) -> may one stand there }: W A S D, drag turns the head.
//     lights  ['Lamp at night', 'Grey daylight', ...]: key L goes round them, api.lightNo says which.
//     light   sets lamps, sky, fog and film for old and new alike; called after build and whenever O, L or the graphics level change. What it put there before is taken away first. Keep the NUMBER of lamps the same
//             in all lights (intensity 0 is out): another number means another program for every material, and a stop of a second.
//     work    true: the new thing is not ready yet; the room then shows the old one and says so.
//     relight(api)  a promise: a light that has to be built (the streets by night). Then key L puts the cover over it; lightNo0() says with which light the room begins (optional).
//     acts    [{ key: 'c', name: 'Canopy', run(api) }]: further keys of the room. when(api): only then. Taken already: 1 2 3 O P L V G H F M, W A S D and the arrows.
//     update  every picture, dt in seconds; also while the old side is shown (api.old).
const LKR = { rooms: {}, order: ['face', 'ship', 'street'], now: null, id: '', old: false, bare: false, ts: 0, town: { state: 'none', wait: [] }, drag: null, keys: new Set(), yaw: 0, pitch: 0, dist: 1, moved: 0, ms: 0, sec: { n: 0, t: 0, fps: 0 }, wipe: 0 };
const lookE = id => document.getElementById(id);

function lookRoom(def) { LKR.rooms[def.id] = Object.assign({}, LKR.rooms[def.id], { work: false }, def); }

// ---------- What a room is given ----------
function lookApi(q) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 600), lamps = new THREE.Group(); scene.add(lamps); scene.background = new THREE.Color('#0b0d11');
  const api = {
    scene, camera: cam, lamps, renderer: R.renderer, time: 0, dt: 0, lightNo: q.def.lightNo0 ? q.def.lightNo0() : 0, room: q, film: {}, sunAt: new THREE.Vector3(0.4, 0.6, 0.5),
    get old() { return lookOld(q); }, get level() { return GFX.quality; }, get lite() { return GFX.quality === 'light'; }, get hidden() { return LKR.bare; }, get canvas() { return R.renderer.domElement; },
    // Light from far away. o: { shadow: half the width of the lit square in metres, at: [x, y, z] its middle, size: points of the shadow picture, soft }
    sun(color, power, x, y, z, o = {}) {
      const l = new THREE.DirectionalLight(color, power), at = o.at || [0, 0, 0], d = o.far || 30; l.position.set(x, y, z).normalize().multiplyScalar(d).add(tmpV.set(...at)); l.target.position.set(...at); lamps.add(l, l.target); api.sunAt.set(x, y, z).normalize();
      if (o.shadow) { l.castShadow = true; const s = l.shadow, h = o.shadow, m = o.size || gfxLevel().shadow; s.mapSize.set(m, m); Object.assign(s.camera, { left: -h, right: h, top: h, bottom: -h, near: 0.1, far: d * 2 }); s.bias = o.bias ?? -0.0004; s.normalBias = o.normalBias ?? 0.02; s.radius = o.soft ?? 2; }
      return l;
    },
    // A lamp near by. It fades as (1 - distance / reach) squared, not as in nature: a small reach makes it a near one. o: { reach, decay, cone: half angle in radians, edge: 0 to 1, to: [x, y, z], shadow: true, size }
    lamp(color, power, x, y, z, o = {}) {
      const l = o.cone ? new THREE.SpotLight(color, power, o.reach || 0, o.cone, o.edge ?? 0.5, o.decay ?? 2) : new THREE.PointLight(color, power, o.reach || 0, o.decay ?? 2); l.position.set(x, y, z); lamps.add(l); if (o.cone) { l.target.position.set(...(o.to || [0, 0, 0])); lamps.add(l.target); }
      if (o.shadow) { l.castShadow = true; const m = o.size || (o.cone ? 1024 : 512); l.shadow.mapSize.set(m, m); l.shadow.camera.near = 0.05; l.shadow.camera.far = o.reach || 20; l.shadow.bias = o.bias ?? -0.0008; l.shadow.normalBias = o.normalBias ?? 0.01; l.shadow.radius = o.soft ?? 3; } return l;
    },
    // The light of the surroundings, which every material mirrors: a sky of three colours (linear values may be above 1) and bright spots in it: { dir: [x, y, z], size: 0 to 1, color, power }. show: it is also what one sees behind everything (without the spots; lamps: true shows them too).
    sky(top, horizon, ground, spots = [], o = {}) { lookEnv(api, lookDome(top, horizon, ground, spots), o, o.show && !o.lamps && spots.length ? lookDome(top, horizon, ground, []) : null); api.liteSky = [top, horizon, ground, spots[0]]; return scene.environment; },
    // The same from a little scene of your own (panels of light, a room, a street), photographed from [x, y, z].
    env(s, o = {}) { lookEnv(api, s, o); return scene.environment; },
    // One of three real places as light AND background: 'night' (a street), 'grey' (a square, no sun), 'dusk' (open land). Needs `air: true` in the room. o: { gain, seen (brightness of what one sees, as a share), turn (radians), tint, sat, cap (brightest lamp), ground (colour under the horizon, for a room with a ground of its own), strips: long soft lights that only shine and mirror and are not seen themselves: [{ at: [x, y, z], w, h, color, power }] }
    air(name, o = {}) { const S = new THREE.Scene(); S.add(lookAirDome(name, o, false)); for (const b of o.strips || []) { const m = new THREE.Mesh(lookFlat(), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.color || '#ffffff').multiplyScalar(b.power || 4), side: THREE.DoubleSide, toneMapped: false, fog: false })); m.scale.set(b.w, b.h, 1); m.position.set(...b.at); m.lookAt(0, 0, 0); if (b.roll) m.rotateZ(b.roll); S.add(m); } lookEnv(api, S, o); if (api.dome) scene.remove(api.dome); api.dome = lookAirDome(name, o, true); scene.add(api.dome); { const k = { night: [[0.02, 0.03, 0.07], [0.9, 0.75, 0.5], [0.55, 0.42, 0.25], '#ffca8a'], grey: [[1.5, 1.6, 1.7], [0.9, 0.9, 0.85], [0.4, 0.38, 0.35], '#ffffff'], dusk: [[0.6, 0.68, 0.95], [1.6, 1.4, 1.4], [0.35, 0.24, 0.2], '#ffd9c0'] }[name], g = (o.gain ?? 1) * 0.8; api.liteSky = [...k.slice(0, 3).map(c => c.map(x => x * g)), { dir: [0.4, 0.5, 0.6], size: 0.05, color: k[3], power: g }]; } return scene.environment; },
    // What one sees far behind (without it: the colours of sky() alone). Its own light on things comes from sky() or env().
    far(o) { if (api.dome) { api.scene.remove(api.dome); lookDrop(api.dome); } api.dome = o ? lookFar(o) : null; if (api.dome) api.scene.add(api.dome); return api.dome; },
    fog(color, thick, low = 0.12) { scene.fog = color === null ? null : new THREE.Fog(color, 0, 100); api.haze = color === null ? null : [thick, low]; },
    // The last pass: exp (exposure), sat, con (contrast), lift [r, g, b], gain [r, g, b], tone [depth of the shadows, how cold, how quiet the colours], shade (colour of the shadows), blur: { at: metres that are sharp, much: 0 to 1 }, glow, edge (dark corners)
    look(o) { Object.assign(api.film, o); },
    // Files. Pictures and models have to come as base64 inside a script, as everything in assets/ does: a page opened from a folder may not hand other pictures to the graphics card.
    load: src => lookLoad(src), model: name => parseGlb(name),
    picture(data, o = {}) { return new Promise((ok, no) => new THREE.TextureLoader().load(data, t => { if (o.color !== false) t.encoding = THREE.sRGBEncoding; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = o.flipY ?? true; t.anisotropy = Math.min(8, R.renderer.capabilities.getMaxAnisotropy()); ok(t); }, undefined, no)); },
    wait(text) { lookCover(text, Math.min(0.5, (LKR.part || 0) + 0.12)); }, view(i) { lookView(i); }, relight() { lookLamps(q); }, say(who, text) { return Voice.start(who, text, null, 6); }, level_(q) { setQuality(q, true); },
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
const LOOK_FINE = { dusk: 1 }, LOOK_SKY = {}; // the pictures of assets/look-air.js, once they are pictures
async function lookAir() {
  await lookLoad('assets/look-air.js'); const A = window.LOOK_AIR; for (const n in A) if (!LOOK_SKY[n]) { const t = {}; for (const k of ['light', 'back']) { const x = t[k] = await new Promise((ok, no) => new THREE.TextureLoader().load(`data:image/${k === 'light' ? 'png' : 'jpeg'};base64,${A[n][k]}`, ok, undefined, no)); x.wrapS = THREE.RepeatWrapping; x.generateMipmaps = false; x.minFilter = x.magFilter = k === 'light' ? THREE.NearestFilter : THREE.LinearFilter; } LOOK_SKY[n] = t; }
}
// Every light makes its sky anew; the ball and the flat piece are made once, or each change of light would leave one behind on the card.
const lookBall = () => LKR.ball || (LKR.ball = new THREE.SphereGeometry(40, 64, 40)), lookFlat = () => LKR.flat || (LKR.flat = new THREE.PlaneGeometry(1, 1));
const lookDrop = o => { if (o) o.traverse(m => { if (m.geometry && m.geometry !== LKR.ball && m.geometry !== LKR.flat) m.geometry.dispose(); }); }; // what was only photographed, or seen until now. Whoever uses the same shape again: the card gets it again by itself
function lookAirDome(name, o, seen) {
  const t = LOOK_SKY[name], g = o.gain ?? 1, tint = new THREE.Color(o.tint || '#ffffff').multiplyScalar(seen ? g * (o.seen ?? 1) : g), u = { map: { value: seen ? t.back : t.light }, base: { value: t.light }, tint: { value: tint }, turn: { value: o.turn || 0 }, sat: { value: o.sat ?? 1 }, cap: { value: o.cap ?? 60 }, gro: { value: o.ground ? new THREE.Color(...o.ground) : new THREE.Color(0, 0, 0) }, own: { value: o.ground ? 1 : 0 }, band: { value: o.band || 0 } };
  const m = new THREE.Mesh(lookBall(), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform highp sampler2D map, base; uniform vec3 tint, gro; uniform float turn, sat, cap, own, band; varying vec3 vDir;
      vec3 rgbe(vec2 p) { p = vec2(fract(p.x), clamp(p.y, 0.002, 0.998) * 0.5); return texture2D(base, p + vec2(0.0, 0.5)).rgb * exp2(floor(texture2D(base, p).r * 255.0 + 0.5) - 128.0); }
      void main() { vec3 d = normalize(vDir); vec2 q = vec2(fract((atan(d.x, d.z) + turn) / 6.2831853), 0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265); vec3 c;
        ${seen && LOOK_FINE[name] ? 'vec2 g = q * vec2(512.0, 256.0) - 0.5, f = fract(g), o = (floor(g) + 0.5) / vec2(512.0, 256.0), s = 1.0 / vec2(512.0, 256.0); c = mix(mix(rgbe(o), rgbe(o + vec2(s.x, 0.0)), f.x), mix(rgbe(o + vec2(0.0, s.y)), rgbe(o + s), f.x), f.y) * exp2((texture2D(map, vec2(q.x, max(1.0 - (1.0 - q.y) * 16.0 / 9.0, 0.002)), -20.0).rgb - 0.5) * 4.0);' : seen ? 'c = pow(texture2D(map, q, -20.0).rgb, vec3(2.2)); c = c / max(1.0 - c, vec3(0.12));' : 'vec2 p = vec2(q.x, clamp(q.y, 0.004, 0.996) * 0.5); c = texture2D(map, p + vec2(0.0, 0.5)).rgb * exp2(floor(texture2D(map, p).r * 255.0 + 0.5) - 128.0);'}
        c = min(c, vec3(cap)); c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, sat), 0.0) * tint; if (band > 0.0) { float g = dot(c, vec3(0.3, 0.6, 0.1)) / max(dot(tint, vec3(0.3, 0.6, 0.1)), 1e-4), y = max(d.y, 0.0), w = exp(-y * 9.0) * smoothstep(0.5, 2.4, g); c = mix(c * mix(1.0, 0.42, smoothstep(0.02, 0.6, y)), c * vec3(2.7, 1.45, 0.72), w * band); } if (own > 0.5) c = mix(c, gro, smoothstep(0.004, -0.012, d.y)); gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
// What stands behind the things, far away and never sharp: clouds, a line of hills, stars, or the lights of a street at night as a lens sees them that looks at somebody near. o: { clouds, hills, stars, town: 0 to 1 }
function lookFar(o) {
  const C = c => (Array.isArray(c) ? new THREE.Color(...c) : new THREE.Color(c)), u = { top: { value: C(o.top) }, hor: { value: C(o.horizon) }, gro: { value: C(o.ground) }, k: { value: new THREE.Vector4(o.clouds || 0, o.hills || 0, o.stars || 0, o.town || 0) }, glowD: { value: new THREE.Vector3(...(o.glowAt || [0, 0, -1])).normalize() }, glowC: { value: C(o.glow || [0, 0, 0]) }, day: { value: o.day || 0 }, T: { value: 0 } };
  const m = new THREE.Mesh(lookBall(), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 top, hor, gro, glowD, glowC; uniform vec4 k; uniform float day, T; varying vec3 vDir;
      float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + 1.0), f.x), f.y); }
      float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n1(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main() { vec3 d = normalize(vDir); float y = d.y, az = atan(d.x, d.z); vec3 c = mix(hor, top, smoothstep(-0.05, 0.75, y)), g = glowC * (0.7 * pow(max(dot(d, glowD), 0.0), 6.0) + 1.3 * pow(max(dot(d, glowD), 0.0), 60.0)); c += g;
        if (k.x > 0.0) { vec2 q = d.xz / (max(y, 0.0) + 0.16); float a = fb(q * 0.9 + 3.0), b = fb(q * 0.9 + 3.12); c = mix(c, mix(top * 0.75 + hor * 0.15, hor * 1.05 + g * 0.9, clamp(0.5 + (a - b) * 5.0, 0.0, 1.0)), k.x * smoothstep(0.42, 0.72, a) * smoothstep(0.0, 0.10, y)); }
        if (k.z > 0.0) { for (int l = 0; l < 2; l++) { vec3 q = d * (l == 0 ? 130.0 : 300.0); vec2 u2 = abs(d.y) > 0.75 ? q.xz : vec2(az * (l == 0 ? 130.0 : 300.0), q.y); vec2 i = floor(u2), f = fract(u2) - 0.5; float r = h1(i + float(l) * 17.0), s = smoothstep(0.985 - 0.02 * fb(d.xy * 4.0 + d.z * 3.0), 1.0, r); vec2 o2 = vec2(h1(i + 3.1), h1(i + 8.7)) - 0.5; c += s * mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.84, 1.0), h1(i + 5.5)) * exp(-dot(f - o2 * 0.7, f - o2 * 0.7) * 70.0) * (0.3 + 3.0 * h1(i + 1.3)) * k.z; } }
        if (k.y > 0.0) for (int l = 0; l < 3; l++) { float f = float(l), hh = 0.012 + (0.055 - 0.016 * f) * fb(vec2(cos(az), sin(az)) * (1.6 + f * 1.7) + f * 9.0) * 2.0 * k.y - 0.012 * f; c = mix(c, mix(hor * 0.82 + g * 0.35, gro, 0.22 + 0.3 * f), smoothstep(hh + 0.004, hh - 0.004, y)); }
        c = mix(c, gro, smoothstep(0.0, -0.04, y) * (1.0 - k.w));
        if (k.w > 0.0) { // a street out of focus: dark fronts, lit windows and lamps as large soft discs, their light on wet ground
          float up = fb(vec2(az * 1.7, 2.0)), roof = 0.30 + 0.24 * n1(vec2(floor(az * 2.4), 4.0)) + 0.05 * up; vec3 wall = mix(gro * 1.6, hor * 0.7, 0.35 + 0.4 * n1(vec2(az * 3.0, y * 5.0))); c = mix(c, wall, smoothstep(roof + 0.05, roof - 0.05, y) * 0.92);
          for (int l = 0; l < 3; l++) { float f = float(l), sc = 5.0 + f * 3.4; vec2 p = vec2(az, abs(y + 0.03)) * sc + f * 13.7; float low = step(y, -0.03); for (int e = 0; e < 4; e++) { vec2 o3 = vec2(mod(float(e), 2.0), floor(float(e) / 2.0)) - 0.5, i = floor(p + o3); vec2 at = i + 0.5 + 0.55 * (vec2(h1(i + f), h1(i + 31.0 + f)) - 0.5); float r = h1(i * 1.7 + f * 5.0); if (r < 0.52) continue;
              float hy = (at.y - f * 13.7) / sc, on = smoothstep(0.42, 0.06, hy), rad = 0.17 + 0.20 * h1(i + 71.0), dd = length((p - at) * vec2(cos(y), mix(1.0, 0.30, low))); vec3 col = r > 0.93 ? vec3(1.0, 0.10, 0.05) : r > 0.86 ? vec3(0.25, 1.0, 0.55) : r > 0.70 ? vec3(0.62, 0.80, 1.0) : vec3(1.0, 0.66, 0.34); c += col * on * (0.35 + 1.5 * pow(h1(i + 9.0), 3.0)) * smoothstep(rad, rad * 0.80, dd) * (0.72 + 0.4 * smoothstep(rad * 0.5, rad, dd)) * mix(1.0, 0.24, low) * k.w * mix(0.55, 0.05, day); } }
          c = mix(c, c * 0.5 + gro * 0.5, smoothstep(-0.05, -0.5, y)); }
        gl_FragColor = vec4(max(c, 0.0), 1.0); }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
function lookEnv(api, s, o, seen) { // photographs the little scene and keeps the picture as the light of the surroundings; the picture before it goes back
  const P = LKR.pmrem || (LKR.pmrem = new THREE.PMREMGenerator(R.renderer)), was = api.envRt, r = R.renderer, exp = r.toneMappingExposure, t = r.getRenderTarget(); api.envRt = onFlatGround(() => P.fromScene(s, o.blur ?? 0.02, 0.1, 100)); r.setRenderTarget(t); r.toneMappingExposure = exp;
  if (was) was.dispose(); if (!o.show || seen) lookDrop(s); api.scene.environment = api.envRt.texture; if (o.show) { if (api.dome) { api.scene.remove(api.dome); lookDrop(api.dome); } { const d = seen || s; api.dome = d.children.length === 1 ? d.children[0] : d; } api.dome.frustumCulled = false; api.dome.renderOrder = -10; api.dome.traverse(m => { m.frustumCulled = false; }); api.scene.add(api.dome); } else if (api.dome) { api.scene.remove(api.dome); lookDrop(api.dome); api.dome = null; }
}

// ---------- Going from room to room ----------
async function lookGo(id) {
  const def = LKR.rooms[id]; if (!def) return; if (LKR.busy) { LKR.next = id; return; } /* the last wish is kept (lookFrame) */ LKR.next = ''; let q = def.made; LKR.busy = id; lookCover(q ? '' : def.wait || `${def.name} …`, 0.08);
  try {
    if (!q) { await lookBreath(); q = { def, api: null, view: 0 }; q.api = lookApi(q); if (def.air) await lookAir(); lookCover(undefined, 0.15); await lookBreath(); Object.assign(q, await def.build(q.api)); lookCover(undefined, 0.5); await lookBreath(); if (!q.old && def.before) q.old = await def.before(q.api); for (const k of ['now', 'old']) if (q[k] && q[k].isObject3D && !q[k].parent) q.api.scene.add(q[k]); def.made = q; lookStand(q, 0); }
    if (lookOld(q) && def.town) await lookTown();
    LKR.now = q; LKR.id = id; lookLamps(q); lookSides(q); await lookBreath(); await lookWarm(q);
  } catch (e) { console.error('Look 1, room ' + id + ':', e); lookCover(`This room could not be built: ${e.message}`); LKR.busy = ''; return; }
  LKR.busy = ''; lookCover(null); lookLine();
}
const lookBreath = (n = 2) => new Promise(ok => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
// All programs of a room are made behind the cover: a few materials at a time (these side by side, where the browser can do that), so that the page can say how far it is.
async function lookWarm(q) {
  if (lookInTown()) return; const r = R.renderer, gl = r.getContext(), S = q.api.scene, ext = gl.getExtension('KHR_parallel_shader_compile'), check = r.debug.checkShaderErrors, all = new Map(), first = !q.warm;
  S.traverse(o => { if (o.material && !Array.isArray(o.material)) { if (!all.has(o.material)) all.set(o.material, []); all.get(o.material).push(o); } }); const M = first ? [...all.keys()] : [], n = M.length;
  for (let i = 0; i < n; i += 6) { lookCover(`Materials for the graphics card: ${i} of ${n}. The first time this takes a few seconds`, 0.5 + 0.35 * i / n); await lookBreath();
    const now = new Set(M.slice(i, i + 6)), was = r.getRenderTarget(); for (const [m, L] of all) if (!now.has(m)) for (const o of L) o.material = undefined;
    r.debug.checkShaderErrors = false; r.setRenderTarget(POST.rt); try { r.compile(S, q.api.camera); } catch (e) { console.warn('warm', e); } finally { r.setRenderTarget(was); r.debug.checkShaderErrors = check; for (const [m, L] of all) for (const o of L) o.material = m; }
    if (ext) { const t = performance.now(); while (performance.now() - t < 15000 && r.info.programs.some(p => p.program && !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR))) await lookBreath(1); } }
  if (first) { lookCover('The first picture', 0.87); await lookBreath(); } q.warm = true; lookDraw(q, 0); lookDraw(q, 0); gl.getError(); await lookBreath(1);
}
function lookSides(q) { const old = lookOld(q), town = old && q.def.town; if (q.now && q.now !== q.old) q.now.visible = !old; if (q.old && q.old.isObject3D && q.old !== q.now) q.old.visible = old && !town; GFX.shadowDue = true; }
function lookLamps(q) {
  const A = q.api; for (const l of [...A.lamps.children]) { if (l.shadow && l.shadow.map) l.shadow.map.dispose(); A.lamps.remove(l); } A.film = {}; A.haze = null; A.scene.fog = null; if (q.def.light) q.def.light(A); GFX.shadowDue = true;
  if (A.liteSky) { const [t, h, g, s] = A.liteSky, C = c => (Array.isArray(c) ? new THREE.Color(...c) : new THREE.Color(c)); lightSky({ top: { value: C(t) }, horizon: { value: C(h) }, ground: { value: C(g) }, sunColor: { value: s ? C(s.color).multiplyScalar((s.power ?? 4) * (s.size ?? 0.05) * 2) : new THREE.Color(0) }, sunDir: { value: s ? new THREE.Vector3(...s.dir).normalize() : new THREE.Vector3(0, 1, 0) } }); }
}
function lookStill(q) { // the picture as it stands now goes onto the cover while the light is made anew: copied in the same go in which it is drawn, later the card has forgotten it
  const c = R.renderer.domElement, s = lookE('look-still'); s.width = Math.min(1280, c.width); s.height = Math.round(s.width * c.height / c.width); lookDraw(q); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); lookE('look-cover').classList.add('light');
}
async function lookNextLight(q, i) { // key L
  const was = q.api.lightNo; q.api.lightNo = i; if (q.def.relight) { LKR.busy = 'light'; try { lookStill(q); } catch (e) { console.warn('Look 1, still', e); } const says = q.def.lights[i]; LKR.says = `The light changes: ${says[0].toLowerCase() + says.slice(1)} …`; lookCover(LKR.says, 0.1); try { await lookBreath(); await q.def.relight(q.api); q.warm = false; lookLamps(q); lookSides(q); await lookWarm(q); } catch (e) { console.error('Look 1, light:', e); q.api.lightNo = was; try { await q.def.relight(q.api); } catch (e2) { LKR.says = ''; lookCover('This light could not be made. Another room, and back here'); LKR.busy = ''; return; } } LKR.says = ''; LKR.busy = ''; lookCover(null); } else lookLamps(q); lookLine();
}
async function lookFlip() { // key O
  const q = LKR.now; if (!q || LKR.busy || q.def.work) return; LKR.old = !LKR.old;
  if (LKR.old && q.def.town && LKR.town.state !== 'here') { LKR.busy = 'town'; try { await lookTown(); } catch (e) { console.error(e); LKR.old = false; } LKR.busy = ''; lookCover(null); }
  lookSides(q); lookLamps(q); { const V = q.def.views || q.views; if (V && V[q.view] && V[q.view].old && !lookOld(q)) lookStand(q, 0); } lookLine();
}

// ---------- Standing, turning, walking ----------
function lookStand(q, i) { const V = q.def.views || q.views, c = Object.assign({}, q.cam, V && V[i]); q.view = i; if (q.walk && !q.pos) q.pos = { x: q.walk.x, z: q.walk.z, yaw: q.walk.yaw || 0, pitch: 0 }; if (V && V[i] && q.walk) Object.assign(q.pos, V[i]); q.want = { yaw: 0, pitch: 0.05, dist: 2, fov: 32, near: 0.3, far: 20, low: -0.3, high: 1.3, ...c, at: [...(c.at || [0, 1, 0])] }; if (!q.is) q.is = { ...q.want, at: [...q.want.at] }; else { const t = Math.PI * 2; q.is.yaw = q.want.yaw + ((q.is.yaw - q.want.yaw + Math.PI) % t + t) % t - Math.PI; } }
function lookView(i) { const q = LKR.now, V = q && (q.def.views || q.views); if (V) { const n = V.length, d = i < q.view ? -1 : 1; i = (i + n) % n; for (let k = 0; k < n && V[i].old && !lookOld(q); k++) i = (i + d + n) % n; lookStand(q, i); lookLine(); } } // a view with `old: true` is only there for the old thing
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
  requestAnimationFrame(lookFrame); if (LKR.next && !LKR.busy) { const id = LKR.next; LKR.next = ''; if (id !== LKR.id) lookGo(id); } const L = LKR, gap = ts - L.ts; if (GFX.quality === 'light' && gap < 25.5 && gap >= 0) return; L.ts = ts; const dt = Math.min(0.05, Math.max(0, gap / 1000 || 0)), q = L.now; if (gap > 90 || L.busy || !q) L.calm = performance.now() + 1500; /* something was being made: no number yet */ if (performance.now() < L.calm) SPEED.gpu = 0; L.sec.n++; L.sec.t += Math.min(gap, 1000) || 0; if (L.sec.t > 700) { L.sec.fps = Math.round(L.sec.n * 1000 / L.sec.t); L.sec.n = L.sec.t = 0; lookTag(); }
  if (L.town.state === 'building') { window.frame(ts); return; } if (!q || L.busy) return; q.api.time += dt; q.api.dt = dt; lookStep(q, dt, ts);
}
function lookStep(q, dt, ts) {
  if (lookInTown()) { lookEye(q, dt); if (q.update) q.update(dt, q.api); lookTownFrame(q, ts); return; }
  R.realDt = dt; SC_TIME.value += dt; GFX.clock += dt; lookEye(q, dt); if (q.update) q.update(dt, q.api); if (q.old && q.old.lookStep) q.old.lookStep(dt, q.api); lookDraw(q, dt);
}
const lookOld = (q = LKR.now) => LKR.old || !!q && !!q.def.work; // is the old side shown?
const lookInTown = () => lookOld() && !!LKR.now && !!LKR.now.def.town && LKR.town.state === 'here';
function lookDraw(q) { // a room of its own: the game's picture of another place (R.picture, js/hill.js), on flat ground
  const A = q.api; if (A.dome) { A.dome.position.copy(A.camera.position); A.dome.updateMatrixWorld(); } const run = G.running, exp = R.renderer.toneMappingExposure, air = FOGU.a.slice(); G.running = false; LKR.draw = A; R.renderer.toneMappingExposure = A.film.exp ?? exp; if (A.haze) { FOGU.a[0] = A.haze[0]; FOGU.a[1] = A.haze[1]; } FOGU.a[3] = 0;
  R.picture = { scene: A.scene, camera: A.camera, sun: A.sunAt }; const gate = READY.on; READY.on = false; /* the town, just built, still holds back what is new to it (js/ready.js) */ try { onFlatGround(() => timeCard(drawPicture)); } finally { READY.on = gate; R.picture = null; LKR.draw = null; G.running = run; R.renderer.toneMappingExposure = exp; FOGU.a.set(air); }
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
    T.wait.push(ok); if (T.state !== 'none') return; T.state = 'fetching'; const say = setInterval(() => { let a = 0, b = 0; for (const [n, mb] of Object.entries(EARTH_FILES)) { b += mb; if (ELD.got[n]) a += mb; } lookCover(T.state === 'fetching' ? `The old avenue, as it is in the game: ${Math.round(a / b * 100)} %` : 'The old avenue is being built: ten seconds or more, only once', T.state === 'fetching' ? 0.05 + 0.35 * a / b : 0.45); }, 200);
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
{ const was = window.drawPasser; window.drawPasser = function (b, w) { was.apply(this, arguments); if (!lookInTown()) return; const P = LKR.now.pos, near = Math.hypot(w.x - P.x, w.z - P.z) < 1.8; if (near) b.model.visible = false; else if (b.lookNear) b.model.visible = true; b.lookNear = near; }; } // nobody walks through the one who looks
{ const was = window.renderOverlay; window.renderOverlay = function () { if (!window.LOOK_PAGE) was(); }; }
// Nobody tells a story here: no talk, no remark, no notice, no film, no music.
for (const n of ['playDialogue', 'remark', 'toast', 'banner', 'startStep', 'startMusic', 'saveGame', 'setGoal', 'recapStory', 'storyUpdate', 'updateMusic', 'showMenu', 'placeName', 'playCine']) if (typeof window[n] === 'function') window[n] = function () {};
Voice.aside = Voice.radio = function () { return 0; };

// ---------- The old face and the old ship ----------
async function lookOldFace() { // Awa as she stands at the bus shelter
  while (!HUMANS.ready && !HUMANS.failed) await lookBreath(3); const f = STRANDED.folk.awa, m = onGlass(strandModel(f)), g = new THREE.Group(); g.add(m); let t = 0; const cp = new THREE.Vector3();
  g.lookStep = (dt, api) => { if (!g.visible) return; t += dt; animatePerson(m, 0, t, { speed: 0, idle: 'Idle_Loop' }); m.updateMatrixWorld(true); cp.copy(api.camera.position); lookTowards(m, cp.x, cp.y, cp.z, 0.8, dt); }; g.model = m; return g;
}
async function lookOldShip() { loadShip(); while (NS.load && !NS.g) await lookBreath(3); const g = makeNewShip('mended'), s = g.userData.ship; const L = s.userData.lumen, pad = g.children[0]; let up = null; g.lookStep = (dt, api) => { const n = api.lightNo === 1; if (n !== up) { up = n; pad.visible = !n; s.position.y = n ? 1.5 : 1.2; if (L) { if (n) L.flying(); else L.parked(); } } }; g.ship = s; return g; }

// ---------- The three rooms, until the new things come ----------
function lookBlank(text, h, r) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#8b8f94'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#23262a'; x.font = '600 46px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillText(text, 256, 80); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g; }
function lookFloor(r, color) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.55 })); m.receiveShadow = true; return m; }
lookRoom({ id: 'face', name: 'Awa', work: true, air: true, wait: 'The faces', lights: ['Street lamp at night', 'Grey daylight', 'By her telephone'],
  views: [{ name: 'As in a talk', at: [0, 1.50, 0], yaw: 0.42, pitch: 0.03, dist: 1.35, fov: 31 }, { name: 'Three metres', old: true, at: [0, 1.32, 0], yaw: 0.3, pitch: 0.03, dist: 3, fov: 31 }, { name: 'From the side', at: [0, 1.52, 0], yaw: 1.5, pitch: 0.02, dist: 1.2, fov: 31 }, { name: 'Very close', at: [0, 1.54, 0.02], yaw: 0.25, pitch: 0, dist: 0.72, fov: 31 }],
  before: lookOldFace, async build() { return { now: null, cam: { near: 0.4, far: 6, low: -0.4, high: 0.9 } }; }, light: lookFaceLight });
function lookFaceLight(api) { // the street at night, a day without sun, and the dark with nothing but a telephone
  const n = api.lightNo; if (n === 0) api.air('night', { gain: 0.16, seen: 2.6, turn: 2.6, sat: 0.62, tint: '#e6eeff', cap: 30 }); if (n === 1) api.air('grey', { gain: 1.2, seen: 0.27, turn: 1.1, sat: 0.8, tint: '#eef3ff' }); if (n === 2) api.air('night', { gain: 0.05, seen: 1.1, turn: 0.4, sat: 0.55, tint: '#dfe9ff', cap: 30 });
  api.lamp('#ffd2a0', n === 0 ? 9 : 0, 1.6, 3.1, 1.7, { cone: 0.7, edge: 0.8, to: [0, 1.45, 0], reach: 9, shadow: true }); api.lamp('#9fc4ff', n === 0 ? 2.6 : n === 2 ? 0.8 : 0, -1.7, 2.0, -1.6, { reach: 8 }); api.lamp('#cfe2ff', n === 2 ? 5 : 0, 0.03, 1.27, 0.38, { reach: 1.1 });
  api.sun('#f2f5ff', n === 1 ? 1.5 : 0, 0.35, 0.8, 0.9, { shadow: 1.4, at: [0, 1.2, 0] }); api.look({ exp: n === 1 ? 0.9 : 1.05, sat: 1, con: 1.05 });
}
lookRoom({ id: 'ship', name: 'The Lumen', work: true, air: true, wait: 'The ship', views: [{ name: 'From the front, left', yaw: 0.7, pitch: 0.13, dist: 13 }, { name: 'From the side', yaw: Math.PI / 2, pitch: 0.05, dist: 13 }, { name: 'From behind', yaw: 2.6, pitch: 0.16, dist: 13 }, { name: 'Close by', yaw: 0.4, pitch: 0.12, dist: 5.5 }], lights: ['On the field at dusk', 'In space'],
  before: lookOldShip, async build(api) { api.scene.add(api.field = lookField(160)); return { now: null, cam: { at: [0, 1.5, 0], fov: 34, near: 2.5, far: 40, low: -0.06, high: 1.4 } }; }, light: lookShipLight });
function lookShipLight(api) { // api.field: the ground, only there on the field
  const n = api.lightNo; if (api.field) api.field.visible = !n; const sun = n ? [-0.6, 0.35, 0.75] : [-0.976, 0.2, 0.22];
  if (n) { api.sky([0.004, 0.005, 0.010], [0.006, 0.007, 0.012], [0.010, 0.013, 0.022], [{ dir: sun, size: 0.012, color: '#fff0dc', power: 60 }, { dir: [0.9, -0.3, -0.4], size: 0.25, color: '#3d5f9c', power: 0.5 }]); api.far({ top: [0.002, 0.003, 0.006], horizon: [0.003, 0.004, 0.008], ground: [0.002, 0.003, 0.006], stars: 1 }); api.fog(null); }
  else { api.air('dusk', { gain: 0.13, seen: 0.8, turn: 5.18, sat: 0.9, tint: '#b9d2ff', band: 0.75, ground: [0.040, 0.030, 0.034], strips: [{ at: [-7, 9, 5], w: 14, h: 0.9, color: '#eaf1ff', power: 5 }, { at: [9, 6, -3], w: 12, h: 0.6, color: '#ffd9b4', power: 4 }] }); api.fog(new THREE.Color(0.040, 0.030, 0.034), 0.014, 0.05); }
  api.sun('#ffc08a', n ? 3.4 : 1.7, ...sun, { shadow: 9, at: [0, 1, 0], far: 40 }); api.sun('#a8c4ff', n ? 0.12 : 0.22, 0.7, 0.5, -0.6); api.look({ exp: 1, sat: 1, con: 1.05 });
}
function lookField(r) { // concrete slabs after rain: dark where water stands, joints, a painted ring
  const m = new THREE.MeshStandardMaterial({ color: '#4b4c4e', roughness: 0.85 }); m.onBeforeCompile = sh => {
    if (sh.uniforms.uHill) sh.uniforms.uEarthH = EARTH_H; sh.vertexShader = 'varying vec2 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = position.xz;');
    sh.fragmentShader = `varying vec2 vF; float fh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + 1.0), f.x), f.y); }\n` + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; { float far = length(vViewPosition), fine = 1.0 - smoothstep(8.0, 40.0, far), n = fn(vF * 0.35) * 0.6 + fn(vF * 1.1 + 3.0) * 0.3 + fn(vF * 4.3) * 0.1, g = fn(vF * 38.0) * 0.5 + fn(vF * 91.0) * 0.5; vec2 q = abs(fract(vF / 5.0 + 0.5) - 0.5) * 5.0; float w = max(fwidth(vF.x), fwidth(vF.y)), joint = 1.0 - smoothstep(0.012, 0.03 + w, min(q.x, q.y)); vec2 sl = floor(vF / 5.0 + 0.5);
      float wet = smoothstep(0.50, 0.62, n + 0.05 * joint), l = length(vF), ring = smoothstep(0.11 + w, 0.09, abs(l - 6.6)) * smoothstep(0.25, 0.5, fn(vF * 6.0) * 0.6 + g * 0.5); diffuseColor.rgb *= (0.82 + 0.26 * fh(sl)) * mix(1.0, 0.72 + 0.56 * g, fine) * (1.0 - 0.55 * joint); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.47, 0.40), ring * 0.7); diffuseColor.rgb *= mix(1.0, 0.42, wet); roughnessFactor = mix(0.86, 0.13, wet); }`); };
  m.customProgramCacheKey = () => 'look-field'; m.extensions = { derivatives: true }; const g = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2), m); g.receiveShadow = true; return g;
}
lookRoom({ id: 'street', name: 'The avenue', town: true, work: true, at: { x: 598.5, z: 416.8 }, wait: 'The streets', async build(api) {
  const x0 = 604, z0 = 408, g = new THREE.Group(), box = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); }; g.add(lookFloor(90, '#33363a')); g.children[0].position.set(x0, 0, z0);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const a = 0.6, u = i * 11 - 6, v = s * 13, h = 11 + (i * 7 + s * 3) % 5; box(10, h, 10, x0 + Math.cos(a) * u - Math.sin(a) * v, h / 2, z0 + Math.sin(a) * u + Math.cos(a) * v, '#8f8a80'); g.children[g.children.length - 1].rotation.y = -a; } return { now: g, walk: { x: 598.5, z: 416.8, yaw: 2.0, eye: 1.65, free: (x, z) => Math.hypot(x - x0, z - z0) < 60 } }; },
  light(api) { api.sky([0.05, 0.09, 0.22], [0.30, 0.30, 0.38], [0.04, 0.04, 0.05], [{ dir: [-0.8, 0.08, -0.5], size: 0.05, color: '#ffb27c', power: 1.6 }], { show: true }); api.sun('#a9c0ff', 0.7, 0.3, 1, 0.2, { shadow: 40, at: [604, 0, 408], far: 60 }); api.fog('#3b4152', 0.004); api.look({ exp: 1.05, sat: 1.02, con: 1.05 }); } });

// ---------- The page ----------
function lookCover(text, part) { // text: null takes the cover away, undefined leaves the words. part: how much of the way is really done, 0 to 1; it never goes back
  const c = lookE('look-cover'), u = lookE('look-part'), L = LKR; if (text === null) { c.classList.remove('on'); L.part = 0; u.style.transform = 'scaleX(0)'; setTimeout(() => { if (!c.classList.contains('on')) c.classList.remove('light'); }, 900); return; }
  c.classList.add('on'); if (!L.says) c.classList.remove('light'); if (text !== undefined) lookE('look-wait').textContent = L.says || text; /* one quiet line, whatever is being made */ if (part) L.part = Math.max(L.part || 0, part); u.style.transform = `scaleX(${L.part || 0})`;
}
function lookTag() { const q = LKR.now; if (!q) return; lookE('look-name').textContent = q.def.title ? q.def.title(q.pos) : q.def.name; const was = lookOld(q); lookE('look-mark').textContent = was ? 'OLD' : 'NEW'; document.body.classList.toggle('was', !!was); lookE('look-side').textContent = q.def.work ? 'as it is in the game today; the new one comes in the next version' : LKR.old ? 'as it is in the game today' : 'how it could be'; const f = lookE('look-fps'); if (f) f.textContent = performance.now() < LKR.calm ? '' : `${LKR.sec.fps} pictures a second${SPEED.gpu ? `, card ${SPEED.gpu.toFixed(1)} ms` : ''}`; }
function lookLine() {
  const q = LKR.now, L = lookE('look-line'); if (!q) return; const D = q.def, k = (key, name, on) => `<button data-k="${key}"${on ? ' class="on"' : ''}><kbd>${key === ' ' ? 'Space' : key.toUpperCase()}</kbd>${name}</button>`, V = D.views || q.views, W = q.walk;
  L.innerHTML = '<div>' + LKR.order.map((id, i) => k(String(i + 1), LKR.rooms[id].tab || LKR.rooms[id].name, id === LKR.id)).join('') + '<i></i>' + (D.work ? '' : k('o', LKR.old ? 'Back to the new' : 'See the old', LKR.old)) + '<i></i>' + (W ? '<span><kbd>W A S D</kbd>walk</span><span><kbd>Drag</kbd>look round</span>' : '<span><kbd>Drag</kbd>turn</span><span><kbd>Wheel</kbd>nearer</span>') + '</div><div class="less">' + (window.lookPicture ? k('p', lookPicture() ? 'Picture: new' : 'Picture: old') : '') + (D.lights && !(lookOld(q) && D.town) ? k('l', D.lights[q.api.lightNo]) : '') + (V ? k('v', V[q.view].name) : '') + (D.acts || q.acts || []).filter(a => !a.when || a.when(q.api)).map(a => k(a.key, typeof a.name === 'function' ? a.name(q.api) : a.name)).join('') + k('g', `Graphics: ${gfxLevel().name}`) + k('h', 'Hide all words') + '<span id="look-fps"></span></div>'; lookTag();
}
function lookKey(k) {
  if ('123o'.includes(k)) document.body.classList.add('met'); const q = LKR.now, i = '123'.indexOf(k); if (i >= 0) { lookGo(LKR.order[i]); return true; } if (k === 'h') { LKR.bare = !LKR.bare; document.body.classList.toggle('bare', LKR.bare); return true; } if (!q || LKR.busy) return false;
  const own = (q.def.acts || q.acts || []).find(a => a.key === k && (!a.when || a.when(q.api))); if (own) { own.run(q.api); lookLine(); return true; } const n = q.def.lights;
  if (k === 'o') lookFlip(); else if (k === 'p' && window.lookPicture) { lookPicture(!lookPicture()); lookLine(); } else if (k === 'l' && n && !lookInTown()) lookNextLight(q, (q.api.lightNo + 1) % n.length); else if (k === 'v') lookView(q.view + 1);
  else if (k === 'g') { const L = ['high', 'mid', 'low', 'light']; lookLevel(L[(L.indexOf(GFX.quality) + 1) % 4]); } else return false; return true;
}
function lookLevel(id) { GFX.auto = false; GFX.quality = id; GFX.scale = 1; applyQuality(); SPEED.gpu = 0; if (LKR.now) lookLamps(LKR.now); lookLine(); }
function lookHands() { // before anybody else: the game itself hears no key and no click on this page
  const eat = e => { e.stopImmediatePropagation(); }, name = e => (/^Key[A-Z]$/.test(e.code) ? (e.key.length === 1 && /[a-z]/i.test(e.key) ? e.key : e.code.slice(3)) : /^Digit\d$/.test(e.code) ? e.code.slice(5) : e.key).toLowerCase(), walk = e => (/^Key[WASD]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase());
  const wake = () => { try { const c = audioCtx(); if (c && c.state === 'suspended') c.resume(); } catch (e) { /* silent */ } };
  addEventListener('keydown', e => { eat(e); wake(); if (e.ctrlKey || e.metaKey || e.altKey) return; LKR.keys.add(walk(e)); if (/^arrow|^ $/.test(e.key.toLowerCase())) e.preventDefault(); if (e.repeat) return; if (LKR.now && LKR.now.walk && 'wasd'.includes(walk(e))) return; lookKey(name(e)); }, true);
  addEventListener('keyup', e => { eat(e); LKR.keys.delete(walk(e)); }, true); addEventListener('blur', () => { LKR.keys.clear(); LKR.drag = null; }, true); const cv = R.renderer.domElement; cv.requestPointerLock = null; // the town would catch the mouse at the first click
  for (const n of ['mousedown', 'mouseup', 'mousemove', 'click', 'contextmenu']) addEventListener(n, e => { if (e.target === cv || n !== 'click') { if (n === 'contextmenu') e.preventDefault(); if (!(e.target.closest && e.target.closest('#look-line')) || n !== 'click') eat(e); } }, true);
  addEventListener('pointerdown', e => { wake(); const b = e.target.closest && e.target.closest('#look-line button'); if (b) { LKR.press = b.dataset.k; return; } if (e.target !== cv) return; LKR.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); }, true);
  addEventListener('pointermove', e => { const D = LKR.drag, q = LKR.now; if (!D || D.id !== e.pointerId || !q) return; const dx = e.clientX - D.x, dy = e.clientY - D.y; D.x = e.clientX; D.y = e.clientY; const h = window.innerHeight; if (q.walk) { q.pos.yaw -= dx / h * 1.5; q.pos.pitch = clamp(q.pos.pitch + dy / h * 1.2, -1.2, 1.2); } else { const w = q.want; w.yaw -= dx / h * 4; w.pitch = clamp(w.pitch + dy / h * 2.6, w.low, w.high); } }, true);
  const up = e => { if (LKR.press) { const b = e.target.closest && e.target.closest('#look-line button'), k = LKR.press; LKR.press = null; if (b && b.dataset.k === k) { b.blur(); lookKey(k); } } LKR.drag = null; document.body.classList.remove('dragging'); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('wheel', e => { eat(e); e.preventDefault(); const q = LKR.now; if (!q || q.walk) return; const w = q.want; w.dist = clamp(w.dist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), w.near, w.far); }, { capture: true, passive: false });
}
function lookBegin() { // from look.html, when every file is there
  if (!window.LOOK_PAGE) return; useLand('haven'); DECOR_DEFS = buildDecorDefs(); initRenderer(); samePrograms(R.renderer); lookHands(); resizeRenderer(); addEventListener('resize', resizeRenderer); initUi(); G.planet = PLANET_BY_ID.earth; applyLook(G.planet); LOOK.never = true; GFX.auto = false; if (LIGHT.weak || LIGHT.asked) { LIGHT.asked = 0; GFX.quality = 'light'; } applyQuality();
  document.body.classList.remove('opening'); const m = /[#&?]room=(\w+)/.exec(location.href), old = /[#&?]old\b/.test(location.href), l = /[#&?]level=(\w+)/.exec(location.href); if (l && GFX_LEVELS[l[1]]) lookLevel(l[1]); if (old) LKR.old = true; requestAnimationFrame(lookFrame); lookGo(m && LKR.rooms[m[1]] ? m[1] : LKR.order.find(id => !LKR.rooms[id].work) || 'face'); setTimeout(() => document.body.classList.add('met'), 20000); // the first room with something new in it; the greeting goes by itself
}
