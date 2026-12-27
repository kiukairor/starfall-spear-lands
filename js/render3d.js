// Three.js renderer: per-planet scene (sky dome, terrain, scenery, outposts), entity models,
// effects (glow, shots, beams, shockwaves), camera modes and the 2D overlay
// (names, health bars, damage numbers, quest beacon and arrow).

const CAMERA_MODES = {
  shoulder: { label: 'Over the shoulder' },
  first: { label: 'First person' },
  action: { pitch: 0.29, dist: 8.4, label: 'Wide view' },
  angled: { pitch: 0.8, dist: 12, label: 'High view' },
  top: { pitch: 1.32, dist: 24, label: 'Top-down view' },
};
const CAMERA_ORDER = ['shoulder', 'first', 'action', 'angled', 'top'];
const CAMERA_FOV = 56;
const MAX_PARTICLES = 1200;

const R = {
  renderer: null, scene: null, camera: null,
  sun: null, hemi: null, lantern: null,
  world: null, disposables: [],
  views: new Map(),
  hero: null, heroKey: '', weapon: null, weapon2: null, weaponId: '', aria: null, droneView: null,
  corpses: [], dt: 0, npcHv: 0, terminals: {}, borders: {}, ship: null, shipKey: '', npcViews: [], pylons: null, pylonKey: '', beacon: null,
  sky: null,
  overlay: null, octx: null,
  particles: [], particleMesh: null,
  floaters: [], rings: [], flashes: [], swingSeen: 0,
  fx: null,
  weather: null, weatherKind: null, weatherOpacity: 0,
  cam: { mode: 'shoulder', yaw: -Math.PI / 2, zoom: 1, pos: new THREE.Vector3(), look: new THREE.Vector3(), ready: false, frame: { x: 0, z: 0, big: 0 } },
  shake: 0, kick: { x: 0, z: 0 }, zoomPunch: 0, realDt: 0.016, ldt: 0,
  skyColor: new THREE.Color('#bfe3ff'),
  skyTop: new THREE.Color('#4a8ad8'),
};

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpColor = new THREE.Color();
const tmpColor2 = new THREE.Color();
const dummy = new THREE.Object3D();

// ---------- Setup ----------

function initRenderer() {
  R.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: false, powerPreference: 'high-performance' });
  sendOnce(R.renderer.getContext()); // mood: js/mood.js
  R.renderer.debug.checkShaderErrors = !!window.SF_DEBUG; // asking after every program would make the card finish them one by one
  R.renderer.shadowMap.enabled = true;
  R.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  folkBacks(R.renderer); bonesFirst(R.renderer); // js/folk.js
  { const S = R.renderer.shadowMap, cast = S.render; S.render = (...a) => shadowBodies(() => cast.apply(S, a)); } // js/sculpt.js
  // Film-like tone mapping and correct colour output: natural colours instead of flat, clipped ones.
  R.renderer.outputEncoding = THREE.sRGBEncoding;
  R.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  R.renderer.toneMappingExposure = 0.95;

  R.scene = new THREE.Scene();
  R.scene.background = R.skyColor.clone();
  R.scene.fog = new THREE.Fog(R.skyColor.getHex(), 30, 90);
  R.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 900);

  R.hemi = new THREE.HemisphereLight(0xffffff, 0x4a5a3a, 0.75);
  R.scene.add(R.hemi);
  R.sun = new THREE.DirectionalLight(0xfff2d8, 0.85);
  R.sun.castShadow = true;
  R.sun.shadow.mapSize.set(2048, 2048);
  Object.assign(R.sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 120 });
  R.sun.shadow.bias = -0.0005;
  R.sun.shadow.normalBias = 0.02;
  R.scene.add(R.sun, R.sun.target);
  R.lantern = new THREE.PointLight(0x9fe8ff, 0, 18, 1.5);
  R.scene.add(R.lantern);

  buildSky();
  buildParticles();
  buildWeather();
  R.fx = new THREE.Group();
  R.scene.add(R.fx);
  R.beacon = makeBeacon();
  R.scene.add(R.beacon);
  R.wayBeacon = makeBeacon('#ffd54a');
  R.scene.add(R.wayBeacon);

  R.overlay = document.getElementById('overlay');
  R.octx = R.overlay.getContext('2d');
  initGfx();
  initFeel();
}

function resizeRenderer() {
  const w = window.innerWidth, h = window.innerHeight;
  R.renderer.setSize(w, h, false);
  R.camera.aspect = w / h;
  R.camera.updateProjectionMatrix();
  const dpr = Math.min(window.devicePixelRatio || 1, 2); // lettering is sharp on every graphics level: this sheet holds a few words and costs next to nothing
  R.overlay.width = w * dpr;
  R.overlay.height = h * dpr;
  R.overlay.style.width = w + 'px';
  R.overlay.style.height = h + 'px';
  R.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  resizeGfx(w, h);
}

// Geometries built for one planet are freed when you fly to the next one.
function track(geometry) { R.disposables.push(geometry); return geometry; }

// What a planet's scenery, buildings and townsfolk hold on the graphics card. Shapes and paints that are shared
// (GEO_CACHE, the scenery table, the human bodies) stay; everything made for this one world goes.

function freeWorld(world) {
  const keep = new Set(Object.values(GEO_CACHE).flatMap(q => (Array.isArray(q) ? q.map(o => o.geometry) : [q]))), used = new Set(Object.values(MAT_CACHE));
  for (const d of Object.values(DECOR_DEFS || {})) for (const p of d.parts) { keep.add(p.geometry); used.add(p.material); }
  for (const s of Object.values(SCULPTS)) keep.add(s.geometry);
  for (const g of Object.values(SC_LIGHT)) keep.add(g);
  for (const s of Object.values(SCENERY.parts || {})) for (const p of s.parts) keep.add(p.geometry);
  world.traverse(o => {
    if (o.isInstancedMesh) o.dispose(); // the per-instance positions
    if (o.isSkinnedMesh) { if (o.skeleton) o.skeleton.dispose(); return; }
    if (o.isMesh && !keep.has(o.geometry) && !o.geometry.userData.shared) o.geometry.dispose();
  });
}

// Things made for one moment (the weapon you put away, a present you took, the ship of a film): what nobody else uses goes back too.
function freeMade(...list) { for (const o of list) if (o) freeWorld(o); }

function buildWorld(planet) {
  if (EC.root) freeEarth(); // js/earthlook.js
  GRASS.uniforms.uBare.value.w = 0; R.camBack = 0;
  if (planet.id !== 'kesh') keshRests();
  if (R.world) {
    R.scene.remove(R.world);
    for (const g of R.disposables) g.dispose();
    freeWorld(R.world); R.world.clear(); // whoever remembers the old world by its root (to notice that there is a new one) no longer keeps all of it
  }
  raidersGone(); gfClear(); // js/raiders.js, js/greenfolk.js: whoever stands in the scene and in no list of this file stays behind with the old world
  for (const [ent, v] of R.views) { R.scene.remove(v); if (ent.type && ent.maxHp) freeView(v); else freeMade(v); }
  for (const c of R.fading || []) { R.scene.remove(c.v); freeView(c.v); }
  R.fading = [];
  for (const g of [...(R.props || []), ...R.debris || []]) R.scene.remove(g);
  R.props = []; R.debris = [];
  R.views.clear();
  for (const c of R.corpses) { R.scene.remove(c.v); freeView(c.v); }
  R.corpses = [];
  R.disposables = [];
  LODS.length = 0;
  hallSwitch(planet.id === 'glacius'); // js/halllight.js: before the first picture, so that nothing is made twice
  R.world = new THREE.Group();
  R.scene.add(R.world);
  R.terminals = {};
  R.borders = {};
  R.ship = null; R.shipKey = '';
  R.garage = null;
  R.pylons = null; R.pylonKey = '';
  R.npcViews = [];
  if (R.droneView) { R.scene.remove(R.droneView); R.droneView = null; }
  if (LAND.layout.city) { buildEarth(planet); buildNpcs(); buildPlaces(); applyLook(planet); R.lookFresh = true; R.weatherKind = null; R.weatherOpacity = 0; return; } // js/earthcity.js
  buildTerrain(planet);
  buildDecor();
  buildGrass();
  buildFlock(planet);
  buildNpcs();
  if (onRoad()) buildConvoy(); // Kesh drives: js/convoy.js
  else { buildLandmark(planet); if (planet.id !== 'glacius') { buildHub(planet); buildHouses(planet); } } // R12: Glacius is one house (js/hallbuild.js)
  buildPlaces();
  buildGate(planet); buildWreck(planet); buildMorning(); buildChair(); buildWalk(planet);
  applyLook(planet);
  buildGlacius();
  R.lookFresh = true;
  R.weatherKind = null;
  R.weatherOpacity = 0;
}

function buildNpcs() {
  for (const v of R.npcViews) { R.world.remove(v.model); freeMade(v.model); }
  R.npcViews = [];
  R.npcHv = HUMANS.version;
  for (const n of NPCS) {
    const z = ZONE_BY_ID[n.zone];
    if (z.planet !== G.planet.id || n.lazy) continue; // lazy: js/earthtale.js builds them when you come near
    const m = n.make ? n.make() : makeHumanoid(Object.assign({ weapon: 'none' }, n.model)); // make, own: somebody who is not built or does not stand like the others
    const p = npcPos(n);
    m.position.set(p.x / PX, 0, p.y / PX);
    m.rotation.y = Math.atan2(z.cx - p.x, z.cy + 200 - p.y); m.userData.who = n.id;
    R.world.add(m);
    R.npcViews.push({ npc: n, model: m });
  }
}

function buildParticles() {
  const im = sparkMesh(MAX_PARTICLES); // js/mood.js
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.setColorAt(0, tmpColor.set('#ffffff'));
  im.count = 0;
  im.frustumCulled = false;
  R.particleMesh = im;
  R.scene.add(im);
}

function buildWeather() {
  const n = 1100;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-25, 25);
    pos[i * 3 + 1] = rand(0, 16);
    pos[i * 3 + 2] = rand(-25, 25);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  R.weather = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.14, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  weatherMaterial(R.weather.material);
  R.weather.frustumCulled = false;
  R.scene.add(R.weather);
}

// ---------- Effects API used by the game ----------

function burst(x, y, color, n, h = 1.0) {
  tmpColor.set(color);
  for (let i = 0; i < n && R.particles.length < MAX_PARTICLES; i++) {
    const a = rand(0, TAU), s = rand(1.5, 5);
    const life = rand(0.3, 0.6);
    R.particles.push({ x: x / PX, y: h + rand(-0.3, 0.3), z: y / PX, vx: Math.cos(a) * s, vy: rand(1, 4), vz: Math.sin(a) * s, life, max: life, size: rand(0.06, 0.14), color: tmpColor.clone(), grav: 9 });
  }
}

function puff(x, y, color, h = 0.3) {
  if (R.particles.length >= MAX_PARTICLES) return;
  R.particles.push({ x: x / PX + rand(-0.2, 0.2), y: h, z: y / PX + rand(-0.2, 0.2), vx: 0, vy: 1.2, vz: 0, life: 0.45, max: 0.45, size: 0.12, color: new THREE.Color(color), grav: 0 });
}

// Damage numbers ('hit', 'big', 'crit'): off unless the player asks for them (pause menu). A hit is felt by weight, sound, sparks and the way the other one staggers (js/feel.js).
// Words in the air ('word') are gone for good: for "now" there is cueNow (js/ui.js), for the rest the sound and the picture that are there already.
const NUMBERS_KEY = 'starfall_numbers', NUMBERS = { on: localStorage.getItem(NUMBERS_KEY) === '1' };
function floater(x, y, text, color, h = 2.2, kind = '') {
  if (!NUMBERS.on || kind === 'word' || !/^[-+]?\d+$/.test(text)) return;
  const drift = kind ? rand(-1.1, 1.1) : 0;
  R.floaters.push({ x: x / PX, y: h, z: y / PX, vx: drift, text, color, kind, life: 0.9, age: 0 });
}

function shakeCamera(amount) { R.shake = Math.max(R.shake, amount); }

// ---------- Camera ----------

function cycleCamera() {
  const i = CAMERA_ORDER.indexOf(R.cam.mode);
  setView(CAMERA_ORDER[(i + 1) % CAMERA_ORDER.length]);
}

function rotateCamera(delta) {
  R.cam.yaw += delta;
}

function zoomCamera(factor) { R.cam.zoom = clamp(R.cam.zoom * factor, 0.55, 1.7); }

function cameraForward() { return { x: Math.cos(R.cam.yaw), y: Math.sin(R.cam.yaw) }; }

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
}

// Camera follow: while you walk, the view slowly swings round to where you are heading. Pause menu setting.
const FOLLOW_KEY = 'starfall.follow';
let CAMERA_FOLLOW = localStorage.getItem(FOLLOW_KEY) !== 'off';
function toggleFollow() {
  CAMERA_FOLLOW = !CAMERA_FOLLOW;
  localStorage.setItem(FOLLOW_KEY, CAMERA_FOLLOW ? 'on' : 'off');
  return CAMERA_FOLLOW;
}

// A push of the camera along a direction on the ground (metres), used for hits, recoil and landings.
function kickCamera(dx, dz, amount) {
  const k = R.kick;
  k.x += dx * amount; k.z += dz * amount;
  const l = Math.hypot(k.x, k.z);
  if (l > 0.7) { k.x *= 0.7 / l; k.z *= 0.7 / l; }
}

// Smooth pseudo-random wobble for shakes: reads as weight, not as jitter.
const wobble = (t, s) => Math.sin(t * 37 + s) * 0.5 + Math.sin(t * 61 + s * 2.3) * 0.3 + Math.sin(t * 97 + s * 4.1) * 0.2;

function updateCamera(dt) {
  if (G.cine) { cineCamera(dt); return; }
  if (CV.cam) { roadCamera(dt); return; } // js/convoy.js
  if (lookMode() || underWater()) { lookCamera(dt); return; }
  const p = G.player, c = R.cam;
  if (G.kart && c.mode !== 'top') { kartCamera(dt); return; } // js/kart.js
  R.ride = null;
  const m = CAMERA_MODES[c.mode];
  const low = c.mode === 'action' || !!G.kart;
  // In behind view the camera swings round behind the hero.
  if (c.mode === 'action' && CAMERA_FOLLOW && dt > 0 && !input.dragging) {
    const walking = held('w', 'arrowup') && p.atkT < 0;
    let d = ((p.angle - c.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    const fight = G.combatT > 0 ? 0.35 : 1;
    if (walking && Math.abs(d) > 0.12) c.yaw += clamp(d, -1.2, 1.2) * 1.15 * fight * dt;
  }
  const look = tmpV.set(p.x / PX, c.mode === 'action' ? 1.65 : 1.0, p.y / PX);
  let dist = m.dist * c.zoom, pitch = m.pitch;
  if (c.mode === 'action' && !G.kart) {
    // Look a little ahead, lean towards the fight, and step back when something huge is near.
    look.x += Math.cos(c.yaw) * 1.3; look.z += Math.sin(c.yaw) * 1.3;
    let sx = 0, sz = 0, n = 0, big = 0;
    for (const e of G.enemies) {
      const ex = (e.x - p.x) / PX, ez = (e.y - p.y) / PX, d2 = Math.hypot(ex, ez);
      if (e.dead || d2 > (e.storyBoss ? 16 : 9)) continue;
      const w = e.storyBoss ? 3 : 1;
      sx += ex * w; sz += ez * w; n += w;
      if (e.type.boss || e.warlord) big = Math.max(big, 1 - d2 / 22);
    }
    const f = c.frame;
    const ease = Math.min(1, dt * 1.8);
    f.x += ((n ? (sx / n) * 0.24 : 0) - f.x) * ease; f.z += ((n ? (sz / n) * 0.24 : 0) - f.z) * ease;
    f.big += (big - f.big) * ease;
    look.x += f.x; look.z += f.z;
    dist += f.big * 2.4 + Math.min(1.6, n * 0.25); pitch += f.big * 0.02;
    look.y += f.big * 0.7;
  }
  if (R.camBack > 0.01) { dist += R.camBack; look.y += R.camBack * 0.42; } // a step back, for something big overhead (js/greenend.js)
  if (R.zoomPunch > 0) { dist *= 1 - R.zoomPunch * 0.14; R.zoomPunch = Math.max(0, R.zoomPunch - R.realDt * 2.2); }
  let flat = Math.cos(pitch) * dist, height = Math.sin(pitch) * dist;
  look.y += hillAt(p.x / PX, p.y / PX);
  if (low) {
    // Slide in front of rock and trunks instead of going through them.
    for (let s = 0.6; s <= flat; s += 0.35) {
      const k = s / flat, x = look.x - Math.cos(c.yaw) * s, z = look.z - Math.sin(c.yaw) * s, y = look.y + height * k;
      if (terrainY(x, z) + 0.5 > y || (R.roof && caveDist(x, z) < 1.4 && y > hillAt(x, z) + 2.6)) { const q = Math.max(1.4, s - 0.7) / flat; flat *= q; height *= q; break; }
    }
  }
  const desired = tmpV2.set(look.x - Math.cos(c.yaw) * flat, look.y + height, look.z - Math.sin(c.yaw) * flat);
  if (low) desired.y = Math.max(desired.y, terrainY(desired.x, desired.z) + 0.6);
  if (!c.ready) { c.pos.copy(desired); c.look.copy(look); c.ready = true; }
  c.pos.lerp(desired, 1 - Math.pow(0.0008, dt));
  c.look.lerp(look, 1 - Math.pow(0.0004, dt));
  // A small field-of-view kick while dashing makes it feel faster.
  aimCamera(c, dt, CAMERA_FOV + (p.dashT > 0 ? 8 : 0) - (G.focusT > 0 ? 5 : 0), 10);
}
// The end of every such view: kicks and shakes on top, then look, then the width of the picture.
function aimCamera(c, dt, fov, quick, lean = 0) {
  R.camera.position.copy(c.pos);
  const k = R.kick, rd = R.realDt || dt;
  const back = Math.pow(0.0006, rd);
  R.camera.position.x += k.x; R.camera.position.z += k.z;
  k.x *= back; k.z *= back;
  let roll = lean;
  if (R.shake > 0) {
    const t = performance.now() / 1000, a = Math.min(1, R.shake / 22) ** 1.35;
    R.camera.position.x += wobble(t, 1) * a * 0.34;
    R.camera.position.y += wobble(t, 5) * a * 0.3;
    roll += wobble(t, 9) * a * 0.028;
    R.shake = Math.max(0, R.shake - rd * 26);
  }
  R.camera.lookAt(c.look);
  if (roll) R.camera.rotateZ(roll);
  if (Math.abs(R.camera.fov - fov) > 0.05) {
    R.camera.fov += (fov - R.camera.fov) * Math.min(1, rd * quick);
    R.camera.updateProjectionMatrix();
  }
}

// ---------- Lighting, sky and weather ----------

const WEATHER_LOOK = {
  snow: ['#ffffff', 0.14], embers: ['#ff8a2a', 0.12], spores: ['#c8a8ff', 0.1], leaves: ['#8ac850', 0.12],
  sand: ['#e8d8a0', 0.08], rain: ['#a8c8ff', 0.07], ash: ['#9a8a8a', 0.1], void: ['#c08aff', 0.11], cinders: ['#8d847e', 0.10], // mood: Pyra, grey ash coming down and a few embers going up
};

function updateAtmosphere(dt) {
  const theme = THEMES[(G.currentZone || G.zones[0]).theme];
  const p = G.player;
  const px = p.x / PX, pz = p.y / PX;
  updateLook(dt, px, pz, theme);
  updateHarrow(LIVE.on && !(R.harrow && R.harrow.ring !== undefined) ? 0 : dt); // the titan on its round far away walks on in a talk; near you it is part of the fight

  // Weather follows the current sector; fade out before switching type.
  const want = G.planet.id === 'verdant' ? greenWeather(theme.weather) : G.planet.id === 'pyra' && theme.weather ? 'cinders' : theme.weather;
  if (want !== R.weatherKind) {
    R.weatherOpacity = Math.max(0, R.weatherOpacity - dt * 1.5);
    if (R.weatherOpacity === 0) R.weatherKind = want;
  } else if (want) {
    R.weatherOpacity = Math.min(1, R.weatherOpacity + dt);
  }
  const kind = R.weatherKind;
  const wm = R.weather.material;
  wm.opacity = R.weatherOpacity * 0.9;
  R.weather.visible = !!kind && wm.opacity > 0;
  if (!R.weather.visible) return;
  const look = WEATHER_LOOK[kind];
  wm.color.set(look[0]);
  wm.size = look[1];
  R.weather.position.set(px, Math.max(0, R.camera.position.y - hillAt(px, pz) - 6) * 0, pz);
  R.weather.visible = !(LAND.dark > 0.5) && !(R.city && inHall(R.camera.position.x, R.camera.position.z, -1));
  // How it falls: speed, sway and pace. The graphics card moves every flake (weatherMaterial below).
  const D = WEATHER_DRIFT[kind] || WEATHER_DRIFT.snow, U = WEATHER_U;
  U.uFall.value.x = (U.uFall.value.x + D[0] * dt) % 50; U.uFall.value.y = (U.uFall.value.y + D[1] * dt) % 16;
  U.uMix.value.set(kind === 'cinders' ? 1 : 0, (U.uMix.value.y + 1.5 * dt) % 16, kind === 'snow' || kind === 'cinders' ? 1 : 0); U.uSway.value.set(D[2], D[3], D[4]); U.uPace.value = (viewTime() * D[5]) % TAU;
}
const WEATHER_DRIFT = { // metres a second sideways and up, then how far it sways in x, y and z, and how quickly
  snow: [1.7, -2.4, 0.4, 0, 0.3, 1], cinders: [0.6, -0.65, 0.7, 0, 0.5, 1], embers: [0, 1.6, 0.3, 0, 0, 2], spores: [0, 0, 0, 0.3, 0.4, 1], void: [0, 0.5, 0, 0.3, 0.4, 1],
  leaves: [0.8, -0.9, 0, 0, 0.5, 1], sand: [7, 0, 0, 0.13, 0, 3], rain: [1.5, -14, 0, 0, 0, 1], ash: [0, -0.6, 0.7, 0, 0, 1],
};
const WEATHER_U = { uMix: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector2() }, uSway: { value: new THREE.Vector3() }, uPace: { value: 0 } };
function weatherMaterial(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, WEATHER_U);
    s.vertexShader = 'uniform vec2 uFall; uniform vec3 uSway, uMix; uniform float uPace; varying float vHot;\n' + s.vertexShader.replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n gl_PointSize *= uMix.z > 0.5 ? 0.55 + 0.9 * fract(own * 3.7) : 1.0;').replace('#include <begin_vertex>', `
      float own = dot(position, vec3(7.1, 13.7, 3.3)); vHot = uMix.x * step(0.86, fract(own * 0.73));
      vec3 transformed = position + vec3(uFall.x, mix(uFall.y, uMix.y, vHot), 0.0) + uSway * vec3(cos(uPace + own), sin(uPace + own * 1.7), sin(uPace + own * 0.6));
      transformed.xz = mod(transformed.xz + 25.0, 50.0) - 25.0; transformed.y = mod(transformed.y, 16.0);`);
    // mood: round and soft instead of square; an ember burns
    s.fragmentShader = 'varying float vHot;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; diffuseColor.a *= smoothstep(0.5, 0.22, d); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(3.2, 0.95, 0.18), vHot); }`);
  };
  m.customProgramCacheKey = () => 'weather2';
}

// ---------- Entities ----------

function setFlash(model, on) { // a short glimmer along the edges; the blow itself is told by dust, sparks and the body (no white cut-outs)
  if (model.userData.flashing === on) return; model.userData.flashing = on;
  if (model.userData.rim) model.userData.rim.hitK.value = on ? (model.userData.scale > 1.9 ? 0.22 : 0.55) : 0;
}

// Walk phase advances with distance travelled so feet match speed.
function stepPhase(model, x, y) {
  const u = model.userData;
  const moved = u.lastX === undefined ? 0 : Math.hypot(x - u.lastX, y - u.lastY);
  u.lastX = x; u.lastY = y;
  u.phase = (u.phase || 0) + moved * 0.12;
  u.moving = clamp((u.moving || 0) * 0.85 + (moved > 0.5 ? 0.15 : 0), 0, 1);
  return u;
}

function animateModel(model, attack, time) {
  const u = model.userData;
  const ph = u.phase || 0, mv = u.moving || 0;
  const sw = Math.sin(ph) * 0.7 * mv;
  switch (u.kind) {
    case 'humanoid':
      u.legs[0].rotation.x = sw;
      u.legs[1].rotation.x = -sw;
      bendKnees(u, ph, mv);
      if (u.armsForward) {
        u.arms[0].rotation.x = -1.4 + sw * 0.2;
        u.arms[1].rotation.x = -1.4 - sw * 0.2;
      } else {
        u.arms[0].rotation.x = -sw * 0.8 - attack * 1.7;
        u.arms[1].rotation.x = sw * 0.8;
      }
      u.body.position.y = Math.abs(Math.sin(ph)) * 0.05 * mv;
      // Shoulders twist against the hips when walking, the body sways; at rest the chest breathes.
      u.body.rotation.y = -sw * 0.12;
      u.body.rotation.z = Math.sin(ph) * 0.025 * mv;
      u.head.rotation.y = sw * 0.1;
      if (u.chest) u.chest.scale.x = 1 + Math.sin(time * 2.2 + (u.seed || 0)) * 0.012 * (1 - mv);
      if (!u.armsForward && mv < 0.2) {
        u.arms[0].rotation.z = -0.06 - Math.sin(time * 1.4 + (u.seed || 0)) * 0.02;
        u.arms[1].rotation.z = 0.06 + Math.sin(time * 1.4 + (u.seed || 0)) * 0.02;
      }
      break;
    case 'quadruped':
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.tail.rotation.z = Math.sin(time * 10) * 0.4;
      u.body.rotation.x = -attack * 0.3;
      break;
    case 'slime': {
      const sq = 1 + Math.sin(time * 6 + (u.seed || 0)) * 0.1 + attack * 0.2;
      u.body.scale.set(sq * (u.baseScale || 1), (u.baseScale || 1) / sq, sq * (u.baseScale || 1));
      break;
    }
    case 'crab':
      u.claws[0].rotation.y = Math.sin(time * 6) * 0.3 - attack;
      u.claws[1].rotation.y = -Math.sin(time * 6) * 0.3 + attack;
      u.body.position.y = Math.abs(Math.sin(ph * 2)) * 0.04;
      break;
    case 'ghost':
      u.body.position.y = Math.sin(time * 2.5 + (u.seed || 0)) * 0.15;
      u.body.rotation.x = attack * 0.4;
      break;
    case 'bat':
      u.wings[0].rotation.z = Math.sin(time * 20) * 0.8;
      u.wings[1].rotation.z = -Math.sin(time * 20) * 0.8;
      u.body.position.y = Math.sin(time * 4) * 0.1;
      break;
    case 'bug':
      u.wings[0].rotation.z = Math.sin(time * 40) * 0.6;
      u.wings[1].rotation.z = -Math.sin(time * 40) * 0.6;
      u.body.position.y = Math.sin(time * 5 + (u.seed || 0)) * 0.12;
      u.body.rotation.x = attack * 0.5;
      break;
    case 'drone':
      u.rotors[0].rotation.y = time * 40;
      u.rotors[1].rotation.y = -time * 40;
      u.body.position.y = Math.sin(time * 3 + (u.seed || 0)) * 0.12;
      u.body.rotation.x = attack * 0.4;
      break;
    case 'mech':
      u.legs[0].rotation.x = sw * 0.6;
      u.legs[1].rotation.x = -sw * 0.6;
      u.body.position.y = Math.abs(Math.sin(ph)) * 0.08 * mv;
      // Heavy sway while walking; a blow is drawn back with the whole torso, then thrown.
      u.top.rotation.x = 0.08 + Math.sin(time * 1.7) * 0.02 - (u.wind || 0) * 0.32 + attack * 0.6;
      u.top.rotation.y = -sw * 0.18 - (u.wind || 0) * 0.45 + attack * 0.6;
      u.top.rotation.z = Math.sin(ph) * 0.05 * mv;
      u.arms[0].rotation.x = -0.15 + sw * 0.25 - (u.wind || 0) * 2.1 - attack * 0.9;
      u.arms[1].rotation.x = -0.2 - sw * 0.2 - (u.cast ? 0.65 : 0);
      u.head.rotation.y = Math.sin(time * 0.9 + (u.seed || 0)) * 0.3 * (1 - (u.wind || 0));
      break;
    case 'dragon':
      u.wings[0].rotation.z = Math.sin(time * 8) * 0.5;
      u.wings[1].rotation.z = -Math.sin(time * 8) * 0.5;
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.body.position.y = Math.sin(time * 3) * 0.1;
      break;
  }
}

// Knees bend while a leg swings forward, so the walk looks natural.
function bendKnees(u, ph, mv) {
  if (!u.knees) return;
  u.knees[0].rotation.x = (0.08 + 0.75 * Math.max(0, Math.cos(ph))) * mv;
  u.knees[1].rotation.x = (0.08 + 0.75 * Math.max(0, -Math.cos(ph))) * mv;
}

function heroKey(av) { return JSON.stringify(av); }

function attachWeapon(w) {
  const u = R.hero.userData;
  for (const o of [R.weapon, R.weapon2]) if (o) { o.removeFromParent(); freeMade(o); }
  R.weapon = oneShadow(makeWeaponModel(w), 'arm-' + w.id);
  R.weapon2 = null;
  if (w.cls === 'spear') R.hero.add(R.weapon);
  else if (u.kind === 'human' && isRanged(w)) u.points[0].add(R.weapon);
  else u.hands[0].add(R.weapon);
  if (w.cls === 'daggers') {
    R.weapon2 = oneShadow(makeWeaponModel(w), 'arm-' + w.id);
    u.hands[1].add(R.weapon2);
  }
}

function resetArm(arm) { arm.rotation.set(0, 0, 0); }

// Arm poses per weapon class. t is the attack progress 0..1 (or -1 when idle).
function poseHero(u, w, p, t) {
  const [right, left] = u.arms;
  resetArm(right); resetArm(left);
  const swing = (arm, side, k) => {
    // Raise the arm to the side, then sweep it around the body.
    arm.rotation.z = side * 1.35;
    arm.rotation.y = side * (-0.5 + k * 2.9);
  };
  if (w.cls === 'spear') {
    const ext = spearExtension(p, w);
    right.rotation.x = -1.05 - ext * 0.45;
    left.rotation.x = -0.85 - ext * 0.5;
    left.rotation.z = -0.35;
    R.weapon.position.set(-SPEAR_SIDE / PX, 1.18, spearGeometry(w, ext).tip / PX);
  } else if (w.cls === 'blade' || w.cls === 'axe' || w.cls === 'daggers') {
    const arm = w.cls === 'daggers' && p.hand ? left : right;
    const side = arm === right ? -1 : 1;
    if (t >= 0) {
      const k = t < 0.25 ? 0 : t < 0.8 ? (t - 0.25) / 0.55 : 1;
      swing(arm, side, k);
      if (t < 0.25) arm.rotation.z = side * 1.35 * (t / 0.25);
    } else {
      right.rotation.x = -0.45;
      if (w.cls === 'daggers') left.rotation.x = -0.45;
    }
    if (w.cls !== 'daggers' || t < 0) left.rotation.x = left.rotation.x || Math.sin(u.phase || 0) * 0.5 * (u.moving || 0);
  } else if (w.cls === 'hammer') {
    let rx = -0.5;
    if (t >= 0) rx = t < 0.5 ? -0.5 - 2.6 * (t / 0.5) : t < 0.62 ? -3.1 + 2.1 * ((t - 0.5) / 0.12) : -1.0;
    right.rotation.x = rx;
    left.rotation.x = rx;
    left.rotation.z = -0.25;
  } else {
    // Guns are held up and aimed; two-handed guns use the left hand as support.
    right.rotation.x = -1.5 + p.recoil * 0.25;
    if (w.kind !== 'pistol') { left.rotation.x = -1.3 + p.recoil * 0.2; left.rotation.z = -0.45; }
  }
}

function syncHero() {
  const p = G.player, prog = G.prog;
  const key = heroKey(prog.avatar) + HUMANS.version;
  if (R.heroKey !== key) {
    if (R.hero) { R.scene.remove(R.hero); freeMade(R.hero); }
    R.hero = makeHeroModel(prog.avatar);
    R.heroKey = key;
    R.weaponId = '';
    R.weapon = R.weapon2 = null;
    R.scene.add(R.hero);
  }
  const w = currentWeapon();
  if (R.weaponId !== w.id) {
    attachWeapon(w);
    R.weaponId = w.id;
  }
  const u = stepPhase(R.hero, p.x, p.y);
  R.hero.position.set(p.x / PX, (p.lift || 0) + hopShown(p) - swimSink(p), p.y / PX); hopSpot(p); // js/jump.js
  syncKart(u);
  if (G.kart) { syncHeroExtras(p); return; }
  const bare = R.handsFree || unarmed() && !G.grabbed || matchOn() || underWater(); R.weapon.visible = !bare; // nobody plays football or dives with a spear in the hand
  if (R.weapon2) R.weapon2.visible = !bare;
  if (G.aboard || R.heroHide || (G.landT > 0.3 && G.cine)) { R.hero.visible = false; return; } // still aboard
  R.hero.rotation.y = Math.PI / 2 - p.angle - heroTurns(R.ldt);
  if (u.kind === 'human') { syncRealHero(u, w, p); if (R.heroNod) nodHead(R.heroNod); if (R.heroReach) reachOut(R.heroReach); return; }
  u.legs[0].rotation.x = Math.sin(u.phase) * 0.7 * u.moving;
  u.legs[1].rotation.x = -Math.sin(u.phase) * 0.7 * u.moving;
  bendKnees(u, u.phase, u.moving);
  u.body.position.y = Math.abs(Math.sin(u.phase)) * 0.04 * u.moving;
  const t = attackPhase(p, w);
  poseHero(u, w, p, t);
  if (p.depth >= SWIM_DEPTH) {
    // Swimming strokes
    const k = viewTime() * 5;
    u.arms[0].rotation.set(-1.6 + Math.sin(k) * 0.6, 0, -0.5 + Math.cos(k) * 0.3);
    u.arms[1].rotation.set(-1.6 + Math.sin(k) * 0.6, 0, 0.5 - Math.cos(k) * 0.3);
    u.legs[0].rotation.x = Math.sin(k * 1.5) * 0.4;
    u.legs[1].rotation.x = -Math.sin(k * 1.5) * 0.4;
  }
  if ((w.cls === 'blade' || w.cls === 'axe' || w.cls === 'daggers') && t > 0.3 && R.swingSeen !== p.swingId) {
    R.swingSeen = p.swingId;
    addArc(p, w, p.fin ? 'spin' : 'arc');
  }
  R.hero.visible = true;
  syncHeroExtras(p);
}

// The realistic hero: walk/run cycles from the speed, upper-body moves for aiming and attacks.
function syncRealHero(u, w, p) {
  p = drawnHero(p, w); const t = attackPhase(p, w);
  const speed = modelSpeed(R.hero, viewTime());
  const melee = w.cls === 'blade' || w.cls === 'axe' || w.cls === 'daggers' || w.cls === 'hammer';
  const bare = (R.handsFree || unarmed() && !G.grabbed || matchOn() || underWater()) && !firstPerson(), eyes = firstPerson() && melee; // the arms are placed by firstPersonHold instead
  const st = { speed, idle: eyes || bare || LIVE.now > 0.6 && !(G.player.atkT >= 0) && !isRanged(w) ? 'Idle_Loop' : isRanged(w) ? 'Pistol_Idle_Loop' : w.cls === 'blade' || w.cls === 'daggers' ? 'Sword_Idle' : 'Idle_Loop' };
  if (p.depth >= SWIM_DEPTH) st.clip = speed > 0.4 ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop';
  else if (bare) { if (FR.waveT > 0.1 || R.heroShrug > 0) { st.upper = R.heroShrug > 0 ? 'Interact' : 'Punch_Jab'; st.upperT = R.heroShrug > 0 ? 1.1 - R.heroShrug : 0.7 - FR.waveT; } } // points at what it wants attacked, or looks at an empty hand
  else if (isRanged(w)) {
    st.upper = p.recoil > 0.05 ? 'Pistol_Shoot' : 'Pistol_Aim_Neutral';
    st.upperT = p.recoil > 0.05 ? (1 - p.recoil) * 0.5 : -1;
  } else if (w.cls === 'spear') {
    if (spearMix(p, speed, R.realDt).ready > 0.5) { st.upper = 'Pistol_Aim_Neutral'; st.upperT = -1; } // see holdSpear in grip.js
  } else if (eyes) { /* nothing to add */ } else if (melee && t >= 0) {
    st.upper = w.cls === 'daggers' ? (p.hand ? 'Punch_Cross' : 'Punch_Jab') : 'Sword_Attack';
    st.upperT = w.cls === 'daggers' ? t * 0.8 : 0.12 + t * 0.62;
  } else if (viewAge(p.hurtAt || -9) < 0.3) { st.upper = 'Hit_Chest'; st.upperT = -1; st.upperW = 0.6; }
  const rolled = viewAge(p.dashAt ?? -9) / 0.42;
  if (rolled < 1 && p.atkT < 0) {
    // A real roll, facing the way you go.
    st.clip = 'Roll'; st.clipT = 0.08 + rolled * 0.72; st.upper = null;
    R.hero.rotation.y = Math.PI / 2 - Math.atan2(p.dashY, p.dashX);
  }
  hopClip(st, u, speed); if (melee) hopArms(st);
  if (p.fin && t >= 0) R.hero.rotation.y += easeIO(clamp((t - 0.1) / 0.75, 0, 1)) * TAU; // the finisher spins
  animateHuman(R.hero, st, viewTime()); heroListens(R.hero, R.ldt); hopBody(R.hero); heroCrouch(R.hero, G.player.depth >= SWIM_DEPTH || inAir(G.player) ? 0 : Math.max(LOOK.crouch, DRUM.on ? 1 : 0, hopKnees())); wornWeapon(); if (DRUM.on) drumArms(R.hero);
  if (bare) holdLight(R.hero);
  else if (w.cls === 'spear') holdSpear(R.hero, R.weapon, w, p.fin ? 0.8 : spearExtension(p, w), SPEAR_MIX);
  else holdWeapon(R.hero, R.weapon, w, p, R.realDt);
  if (R.heroPose) R.heroPose(); // js/page.js
  if (footballOn()) fbHeroBody(); // js/match.js
  if (!bare && !isRanged(w) && w.cls !== 'hammer' && t > (p.fin ? 0.12 : w.cls === 'spear' ? 0.05 : 0.22) && R.swingSeen !== p.swingId) {
    R.swingSeen = p.swingId;
    addArc(p, w, p.fin ? 'spin' : w.cls === 'spear' ? 'thrust' : 'arc');
  }
  R.hero.visible = true;
  stepSounds(u, speed, p);
  syncHeroExtras(p);
}

// Seated pose and the model of the vehicle while driving: js/kart.js.
function syncKart(u) {
  if (!G.kart) {
    if (R.kart) R.kart.visible = false;
    if (R.heroLeans) { R.heroLeans = false; R.hero.rotation.set(0, R.hero.rotation.y, 0); }
    return;
  }
  R.heroLeans = true;
  syncRide(u);
}

// Shield bubble, comet light, ARIA.
function syncHeroExtras(p) {
  if (!R.shield) {
    R.shield = new THREE.Mesh(sphere(1.25, 20, 14), new THREE.MeshBasicMaterial({ color: '#5ff0ff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    R.scene.add(R.shield);
  }
  R.shield.visible = G.shieldT > 0;
  if (R.shield.visible) {
    R.shield.position.set(p.x / PX, 1.0 + (p.hop || 0), p.y / PX);
    R.shield.material.opacity = 0.18 + Math.sin(viewTime() * 12) * 0.06 + (G.shieldT < 1 ? Math.sin(viewTime() * 30) * 0.1 : 0);
  }
  // ARIA floats beside the hero once found.
  if (storyFlag('aria') && !G.firstMorning && !ariaHeld() && !wreckHere() && !LW.quiet) { // nobody takes a lamp along to a break-in: that night she is a voice in your ear
    if (!R.aria) { R.aria = thinShadows(makeAria()); R.scene.add(R.aria); }
    const a = p.angle - 1.15; // at your shoulder, ahead of the camera
    const tx = p.x / PX + Math.cos(a) * 0.95, tz = p.y / PX + Math.sin(a) * 0.95;
    R.aria.position.x += (tx - R.aria.position.x) * 0.08;
    R.aria.position.z += (tz - R.aria.position.z) * 0.08;
    R.aria.position.y = 1.95 + HOP.cam + Math.sin(viewTime() * 2) * 0.12;
    if (R.ariaAt) R.aria.position.copy(R.ariaAt);
    R.aria.userData.ring.rotation.x = viewTime() * 2;
    R.aria.userData.ring.rotation.y = viewTime() * 1.3;
    R.aria.visible = true;
  } else if (R.aria) R.aria.visible = false;
}

// Footsteps follow the walk cycle of the mocap clip.
function stepSounds(u, speed, p) {
  const a = u.anim;
  if (speed < 0.8 || !a || !a.base || p.depth > 0.1 || G.title || inAir(G.player)) return;
  const half = Math.floor((a.t / a.base.duration) * 2);
  if (half !== u.stepHalf) { u.stepHalf = half; sfx('step', Math.min(1, speed / 5)); if (speed > 4) puff(p.x, p.y, '#c8bca4', 0.05); }
}

function syncEntities() {
  const seen = new Set();
  const t = viewTime();
  for (const e of G.enemies) {
    let v = R.views.get(e);
    if (v && v.userData.hv !== HUMANS.version && e.type.model.kind === 'humanoid' && v.userData.kind !== 'sculpt') { R.scene.remove(v); freeView(v); v = null; }
    if (!v) {
      v = makeEnemyModel(onRoad() ? roadLook(e.type, (e.look ?? (e.look = raiderN++))) : e.type);
      if ((e.type.id === 'sand_raider' || e.type.id === 'raider_cook') && onRoad() && KESH.ready) keshRaider(v, e.type.id === 'raider_cook' ? 3 : e.look);
      rimLight(v, e); if (!e.storyBoss && !e.type.boss && !e.type.rooted && !((v.userData.height || 0) > 2.8)) stepAside(v); if (onRoad()) thinShadows(v);
      v.userData.hv = HUMANS.version;
      v.userData.seed = e.seed;
      v.userData.baseScale = e.type.model.size || 1;
      R.views.set(e, v);
      R.scene.add(v);
    }
    seen.add(e);
    if (e.hidden) { v.visible = false; continue; }
    stepPhase(v, e.x, e.y);
    v.position.set(e.x / PX, e.type.fly || -Math.min((e.depth || 0) * 1.0, 1.6), e.y / PX);
    v.rotation.y = Math.PI / 2 - e.face;
    v.scale.setScalar(e.spawnT > 0 ? Math.max(0.01, 1 - e.spawnT / (e.storyBoss ? 1.2 : 0.5)) : 1);
    if (e.dropT && e.spawnT > -0.1 && !e.landed) dropIn(e, v);
    else {
      // Bodies are detailed: far ones cast no shadow, and beyond the haze they are not drawn.
      const far = e.storyBoss ? 0 : dist(e.x, e.y, G.player.x, G.player.y) / PX, sh = far < (v.userData.noSh ? 20 : 22);
      v.visible = far < 72;
      if (sh === !!v.userData.noSh) {
        v.userData.noSh = !sh;
        v.traverse(o => { if (sh ? o.userData.hadSh : o.castShadow) { o.castShadow = sh; o.userData.hadSh = !sh; } });
      }
    }
    if (e.alt !== undefined) v.position.y = e.alt; // on a cart, or in the air (js/raiders.js)
    if (onRoad() && !e.type.boss && !e.cart && !G.cine && Math.hypot(v.position.x - R.camera.position.x, v.position.z - R.camera.position.z) < 1.5) { v.visible = false; continue; } // nobody's back in front of the lens
    if (e.turn !== undefined && v.userData.wheel) v.userData.wheel.rotation.z = e.turn;
    if (e.cart) { if (G.kart && !G.cine && Math.hypot(v.position.x - R.camera.position.x, v.position.z - R.camera.position.z) < 2.9) { v.visible = false; continue; } viewCart(e, v); continue; }
    if (e.type.rooted) {
      // The wyrm stands in the ground: it sinks and rises instead of shrinking, in a spray of sand.
      const want = e.spawnT > 0 ? Math.min(1, e.spawnT / 0.7) : e.buried > 0 ? 1 : 0;
      e.sink = (e.sink ?? want) + (want - (e.sink ?? want)) * Math.min(1, R.ldt * (want ? 7 : 13));
      v.scale.setScalar(1); v.position.y = -e.sink * v.userData.height * 1.25;
      if (R.ldt > 0 && Math.random() < 0.5) burst(e.x + rand(-34, 34), e.y + rand(-34, 34), '#d0a868', e.sink > 0.05 && e.sink < 0.95 ? 5 : 1, 0.15);
    }
    if (LIVE.on) e.atkAnim = Math.max(0, e.atkAnim - R.ldt); /* a blow comes to its end in the picture (nothing but drawing reads it) */ poseEnemy(e, v); if (e.bow !== undefined && e.type.id === 'dragonling') { v.rotation.order = 'YXZ'; v.rotation.x = easeIO(e.bow) * 0.42; v.position.y -= easeIO(e.bow) * 0.45; } // heads down for him
    if (v.userData.kind === 'human') animatePerson(v, Math.max(0, e.atkAnim / 0.25), t, { rest: e.rests, hurt: e.hurtT > LIVE.now || e.stagT > LIVE.now, wind: e.windT > 0 ? 1 - e.windT / e.windMax : 0, swim: (e.depth || 0) >= SWIM_DEPTH });
    else if (v.userData.kind === 'sculpt') {
      v.userData.aim = e.type.ranged ? clamp((0.75 - e.shootT) / 0.5, 0, 1) : 0;
      animateSculpt(v, Math.max(0, e.atkAnim / 0.25), t);
      if (v.userData.bow) { v.updateMatrixWorld(true); drawBow(v.userData); }
    } else animateModel(v, Math.max(0, e.atkAnim / 0.25), t);
    setFlash(v, e.hurtT > 0);
    if (e.disarmed && v.userData.weaponHand) v.userData.weaponHand.visible = false;
    else if (e.disarmed && v.userData.hands && v.userData.hands[0] && v.userData.hands[0].visible) (v.userData.hands[0].visible = false, v.userData.held && (v.userData.held.visible = false));
    if (e.burnT > 0 && R.ldt > 0 && Math.random() < 0.4) puff(e.x, e.y, e.dotColor || '#ff8a2a', 0.6 + Math.random());
    if (e.stunT > 0 && R.ldt > 0 && Math.random() < 0.2) puff(e.x, e.y, '#ffffa0', v.userData.height + 0.2);
  }
  for (const pk of G.pickups) {
    let v = R.views.get(pk);
    if (!v) {
      v = makePickupModel(pk);
      R.views.set(pk, v);
      R.scene.add(v);
    }
    seen.add(pk);
    layPickup(pk, v);
  }
  pressGrass();
  for (const pr of G.projectiles) {
    let v = R.views.get(pr);
    if (!v) {
      v = makeProjectileModel(pr.kind, pr.color);
      R.views.set(pr, v);
      R.scene.add(v);
    }
    seen.add(pr);
    v.position.set(pr.x / PX, (pr.h || 1.2) + overEdge(pr), pr.y / PX);
    v.rotation.y = Math.atan2(pr.vx, pr.vy);
  }
  for (const s of G.shots) {
    let v = R.views.get(s);
    if (!v) {
      if (s.kind === 'thrown') {
        v = new THREE.Group();
        const m = makeWeaponModel(s.model);
        m.rotation.x = Math.PI / 2;
        v.add(m);
        v.userData.spin = m;
      } else {
        v = makeProjectileModel(s.kind === 'launcher' ? 'orb' : s.kind === 'bow' ? 'lightarrow' : 'bolt', s.color);
      }
      R.views.set(s, v);
      R.scene.add(v);
    }
    seen.add(s);
    v.position.set(s.x / PX, 1.3 + overEdge(s), s.y / PX);
    v.rotation.y = Math.atan2(s.vx, s.vy);
    if (v.userData.spin) v.userData.spin.rotation.z = G.time * 25;
  }
  for (const g of G.grenades) {
    let v = R.views.get(g);
    if (!v) {
      v = new THREE.Group();
      mesh(sphere(0.12, 8, 6), mat('#3a3e46'), 0, 0, 0, v);
      v.userData.light = glow('#ff4a2a', 0.5, 0, 0.1, 0, v, 0.9);
      R.views.set(g, v);
      R.scene.add(v);
    }
    seen.add(g);
    v.position.set(g.x / PX, g.h, g.y / PX);
    v.userData.light.visible = Math.floor(g.t * 12) % 2 === 0;
  }
  for (const sh of G.stones) {
    let v = R.views.get(sh);
    if (!v) { v = makeSkipStone(sh.color); R.views.set(sh, v); R.scene.add(v); }
    seen.add(sh);
    v.position.set(sh.x / PX, 0.1, sh.y / PX);
    v.rotation.y = sh.spin; v.position.y = 0.1 + Math.abs(Math.sin(sh.life * 9)) * 0.28; // it skips
  }
  for (const [ent, v] of R.views) {
    if (seen.has(ent)) continue;
    R.views.delete(ent); if (takeView(ent, v)) continue; // on Kesh they go over the rail
    // People who die fall down and stay a moment before sinking away.
    if (v.userData.kind === 'human' && ent.hp !== undefined && ent.hp <= 0 && R.corpses.length < 12) {
      setFlash(v, false);
      R.corpses.push({ v, t: 0, vx: (ent.killX || 0) * 5, vz: (ent.killY || 0) * 5 });
    } else if (v.userData.kind === 'sculpt' && ent.hp <= 0 && v.visible && !ent.quietDeath && !BREAKS.has(v.userData.sc.def.hide) && (R.fading = R.fading || []).length < 14) {
      setFlash(v, false);
      R.fading.push({ v, t: 0, vx: (ent.killX || 0) * 5, vz: (ent.killY || 0) * 5, fly: v.position.y, side: Math.random() < 0.5 ? -1 : 1, big: ent.type.boss ? 1.8 : 1 });
    } else {
      if (ent.type && ent.hp <= 0 && v.visible && !ent.quietDeath) shatter(v, ent);
      R.scene.remove(v);
      if (ent.type && ent.maxHp) freeView(v); else freeMade(v); // a present, a weapon that lay there or was thrown
    }
  }
  for (let i = R.corpses.length - 1; i >= 0; i--) {
    const c = R.corpses[i];
    c.t += R.ldt;
    c.v.rotation.x = c.v.rotation.z = 0;
    c.v.position.x += c.vx * R.ldt; c.v.position.z += c.vz * R.ldt;
    c.vx *= Math.pow(0.02, R.ldt); c.vz *= Math.pow(0.02, R.ldt);
    animatePerson(c.v, 0, t, { dead: true, speed: 0 });
    if (c.t > 2.2) c.v.position.y -= R.ldt * 0.5;
    if (c.t > 4) { R.scene.remove(c.v); freeView(c.v); R.corpses.splice(i, 1); }
  }

  // Living things topple, then burn away from the top down.
  for (let i = (R.fading || []).length - 1; i >= 0; i--) {
    const c = R.fading[i], v = c.v, k = clamp(c.t / (0.34 * c.big), 0, 1);
    c.t += R.ldt;
    v.position.x += c.vx * R.ldt; v.position.z += c.vz * R.ldt; c.vx *= Math.pow(0.02, R.ldt); c.vz *= Math.pow(0.02, R.ldt);
    v.position.y = c.fly * (1 - k * k) + 0.12 * k; v.rotation.x = -0.35 * k; v.rotation.z = c.side * k * k * 1.35;
    let d = clamp((c.t - 0.3 * c.big) / (0.95 * c.big), 0, 1);
    if (c.big > 1.2) { // a giant coming down on the camera burns away before it fills the picture
      const h = v.userData.height || 3, y = hillAt(v.position.x, v.position.z) + v.position.y, a = v.rotation.z, q = v.rotation.y, cp = R.camera.position; let near = 99;
      for (const f of [0.2, 0.5, 0.85]) { const o = -Math.sin(a) * h * f; near = Math.min(near, Math.hypot(v.position.x + o * Math.cos(q) - cp.x, y + Math.cos(a) * h * f - cp.y, v.position.z - o * Math.sin(q) - cp.z)); }
      c.near = Math.max(c.near || 0, clamp((h * 0.55 + 1.2 - near) / 1.4, 0, 0.8)); d = Math.max(d, c.near * Math.min(1, c.t * 5));
    }
    v.userData.rim.dis.value = d * 1.25; v.userData.rim.rimK.value = 0.3;
    if (d > 0) v.userData.skin.castShadow = d < 0.5;
    if (d > 0 && d < 0.9 && R.ldt > 0) sparks(v.position.x * PX + rand(-22, 22) * c.big, v.position.z * PX + rand(-22, 22) * c.big, '#ff8a3a', 1, 0.3, 0, 0, 0.35);
    if (d >= 1) { R.scene.remove(v); freeView(v); R.fading.splice(i, 1); }
  }

  // Combat drone
  if (G.drone && !R.droneView) {
    R.droneView = makeDrone({ color: '#d8dce6', eye: '#5ff0ff' });
    R.scene.add(R.droneView);
  } else if (!G.drone && R.droneView) {
    R.scene.remove(R.droneView);
    R.droneView = null;
  }
  if (R.droneView) {
    R.droneView.position.set(G.drone.x / PX, 2.0, G.drone.y / PX);
    R.droneView.rotation.y = G.drone.a;
    animateModel(R.droneView, 0, t);
  }
}

// The four things nearest to the hero press the grass flat around them, so that nothing small is lost in it.
function pressGrass() {
  const L = GRASS.uniforms.uLie.value, p = G.player, dt = R.dt || 0, near = G.pickups.filter(q => !q.taken && q.t > 0.3).map(q => [Math.hypot(q.x - p.x, q.y - p.y), q]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1]);
  L.forEach((v, i) => { const q = near[i], x = q ? q.x / PX : 0, z = q ? q.y / PX : 0; if (!q || G.planet.id === 'glacius') { v.z = 0; return; } if (Math.hypot(v.x - x, v.y - z) > 0.3) v.z = q.pressed || 0; v.x = x; v.y = z; v.z = q.pressed = Math.min(1, v.z + dt * 2.5); });
}
// Things on the ground lie still, as things do. Every three seconds something on them catches the light; close by it can be heard.
function layPickup(pk, v) {
  if (pk.turn === undefined) { pk.turn = (pk.x * 0.7 + pk.y * 0.3) % TAU; pk.glint = 0.6 + (pk.turn % 1) * 1.5; }
  const p = G.player, d = dist(pk.x, pk.y, p.x, p.y) / PX, hop = pk.t < 0.42 ? Math.sin(pk.t / 0.42 * Math.PI) * 0.7 : 0, up = pk.kind === 'weapon' || pk.kind === 'grab' ? 0 : clamp((3 - d) / 2.4, 0, 1) * 0.75;
  v.position.set(pk.x / PX, 0.04 + Math.max(hop, up), pk.y / PX); v.rotation.y = pk.turn + (pk.t < 0.42 ? pk.t * 9 : 3.8);
  if (d > 30 || !(R.dt > 0) || (pk.glint -= R.dt) > 0) return; pk.glint = 3;
  R.flashes.push({ x: pk.x, y: pk.y, life: 0.2, color: pk.kind === 'quest' ? '#ffd9a0' : '#fff3dc', h: pk.kind === 'coin' ? 0.12 : 0.5, size: pk.kind === 'coin' ? 0.35 : 0.8 });
  if (d < 8 && pk.kind !== 'coin' && canPlay()) { const q = 0.035 * (1 - d / 10); voice('sine', 1568, 1560, 0.9, q, 0, 0); voice('sine', 2349, 2340, 0.7, q * 0.5, 0.07, 0); }
}
const pickupName = pk => (pk.kind === 'weapon' ? WEAPONS[pk.weapon].name : pk.kind === 'grab' ? pk.grab.w.name : pk.kind === 'quest' ? currentStep().item || '' : pk.kind === 'potion' ? 'Medkit' : '');
function makePickupModel(pk) {
  const g = new THREE.Group(), iron = metalMat('#3b3732'), brass = metalMat('#a9854a');
  if (pk.kind === 'coin') for (let i = 0; i < 3; i++) { const c = mesh(cyl(0.075, 0.075, 0.018, 16), coinMetal(), Math.cos(i * 2.1) * 0.085, 0.02 + i * 0.012, Math.sin(i * 2.1) * 0.085, g); c.rotation.set(i === 2 ? 0.7 : 0.06, 0, 0.05 * i); }
  else if (pk.kind === 'potion') { // a rolled bandage case: canvas, two straps, a cross of bone colour
    mesh(box(0.34, 0.2, 0.22), scanMaterial('#4d4636', 'cloth', 0.5, { roughness: 0.95 }), 0, 0.1, 0, g); for (const x of [-0.11, 0.11]) mesh(box(0.035, 0.212, 0.232), mat('#2b211a', { rough: 0.7 }), x, 0.1, 0, g);
    for (const [w, h] of [[0.036, 0.11], [0.11, 0.036]]) { mesh(box(w, h, 0.005), mat('#d8d0bf', { rough: 0.8 }), 0, 0.1, 0.113, g); mesh(box(w, 0.005, h), mat('#d8d0bf', { rough: 0.8 }), 0, 0.203, 0, g); }
  } else if (pk.kind === 'quest') { // what you were sent for: an iron-bound case, and light in its cracks
    mesh(box(0.42, 0.28, 0.3), scanMaterial('#5b4029', 'planks', 0.8, { roughness: 0.85 }), 0, 0.16, 0, g); mesh(box(0.4, 0.02, 0.306), neon('#ffc27a'), 0, 0.225, 0, g);
    for (const x of [-0.15, 0.15]) mesh(box(0.045, 0.3, 0.32), iron, x, 0.16, 0, g); mesh(box(0.09, 0.09, 0.03), brass, 0, 0.2, 0.158, g); glow('#ffb060', 1.5, 0, 0.25, 0, g, 0.42);
  } else {
    const w = pk.kind === 'grab' ? pk.grab.w : WEAPONS[pk.weapon], m = makeWeaponModel(w);
    if (w.cls === 'spear') { m.rotation.x = -0.4; m.position.set(0, 0.4, 0.8); } else { m.rotation.z = Math.PI / 2; m.position.set(0.4, 0.16, 0); }
    g.add(m); glow('#ffd9a0', 1.2, 0, 0.3, 0, g, 0.16);
  }
  return g;
}

function makeProjectileModel(kind, color) {
  const g = new THREE.Group();
  if (kind === 'arrow') {
    mesh(box(0.03, 0.03, 0.6), mat('#8a6a3a'), 0, 0, 0, g);
    const tip = mesh(cone(0.05, 0.12, 4), mat('#dddddd'), 0, 0, 0.34, g);
    tip.rotation.x = Math.PI / 2;
  } else if (kind === 'laser' || kind === 'bolt' || kind === 'lightarrow') {
    g.add(tracer(color, kind === 'lightarrow' ? 1.7 : kind === 'laser' ? 1.35 : 1.1)); glow(color, 0.5, 0, 0, 0, g, 0.8); // mood: a white-hot head and a tail that burns out, no coloured bar
  } else {
    mesh(sphere(0.18, 10, 8), neon(color), 0, 0, 0, g).castShadow = false;
    glow(color, 1.1, 0, 0, 0, g, 0.85);
  }
  return g;
}

// Terminals, the ship and quest pylons; rebuilt only when their state changes.
function syncOutposts() {
  const prog = G.prog;
  for (const z of G.zones) { if (z.closed) continue; // R12: snow nobody walks in
    const owned = !!prog.owned[z.id];
    const key = String(owned);
    const s = R.terminals[z.id];
    if (!s || s.key !== key) {
      if (s) { R.world.remove(s.group); freeMade(s.group); }
      const group = makeTerminal(owned, z.outpost ? '#5ff0ff' : '#ffd54a');
      group.position.set(z.cx / PX, 0, z.cy / PX);
      if (!onRoad() && !LAND.layout.city) R.world.add(group); // on Kesh the shop is a wagon, on Earth nothing stands there yet
      R.terminals[z.id] = { group, key };
    }
    R.terminals[z.id].group.userData.holo.rotation.y = viewTime() * 1.2;
    R.terminals[z.id].group.userData.holo.position.y = 2.9 + Math.sin(viewTime() * 2 + z.col) * 0.1;
  }

  if (!R.garage) {
    R.garage = makeGarage();
    R.garageKart = makeCar();
    R.garageKart.traverse(o => { o.castShadow = o.isMesh; }); packTown(R.garageKart); R.garage.add(R.garageKart);
    R.world.add(R.garage);
    const gp = garagePos();
    R.garage.position.set(gp.x / PX, 0, gp.y / PX);
    R.garage.rotation.y = 0.75;
  }
  R.garageKart.visible = !(G.kart && G.kart.garage);
  // Driving off, the camera starts under the garage's own roof: leave the roof out until it is clear.
  { const c = R.camera.position, g = R.garage.position; R.garage.visible = !onRoad() && !LAND.layout.city && G.planet.id !== 'glacius' && (!G.kart || Math.hypot(c.x - g.x, c.z - g.z) > 6.5); }
  const repaired = storyFlag('ship');
  loadShip(); const empty = padEmpty(), shipKey = String(repaired) + (repaired && newLumen()) + !!NS.g;
  if (R.shipKey !== shipKey && !(R.ship && (G.aboard || G.cine))) {
    if (R.ship) { R.world.remove(R.ship); freeMade(R.ship); }
    R.ship = shipFigure(repaired ? makeLumen() : NS.g ? makeNewShip('plain', true) : makeShipModel(false));
    const sp = shipPos();
    R.ship.position.set(sp.x / PX, 0, sp.y / PX);
    R.ship.rotation.y = -0.6;
    R.world.add(R.ship); shipAway(R.ship);
    R.shipKey = shipKey;
  }
  R.ship.userData.ship.visible = !empty && !PASS.alone && !(G.title && TITLE.own); /* js/fifth.js: that night she has not come yet */ syncYard(empty);
  if (empty) { /* nothing stands here now */ }
  else if (repaired && !G.aboard && hoverShip(R.ship)) { /* Kesh: she keeps pace with the convoy (js/longroad.js) */ }
  else if (repaired && !G.aboard) {
    // Coming in to land: down on its engines, dust rolling away.
    if (G.landT > 0) {
      G.landT -= R.dt; const k = clamp(G.landT / 4.6, 0, 1), sp = shipPos();
      R.shipFall = k * k * 26; R.ship.rotation.y = -0.6 + k * k * 1.6;
      if (k < 0.45 && R.dt > 0) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU; puff(sp.x + Math.cos(a) * rand(60, 170), sp.y + Math.sin(a) * rand(60, 170), '#cfc4b0', 0.3); }
      if (G.landT <= 0) { sfx('thump'); shakeCamera(8); }
    } else R.shipFall = 0;
    R.ship.userData.ship.position.y = 1.2 + R.shipFall; standShip(R.ship.userData.ship);
    R.ship.userData.ship.rotation.x = -(R.shipFall || 0) * 0.008;
  }
  else if (R.ldt > 0 && Math.random() < 0.15) { const sp = shipPos(); puff(sp.x + rand(-30, 30), sp.y + rand(-30, 30), '#555555', 1.5); }

  const pts = activationPoints();
  const pkey = pts.map(p => `${p.i}${p.done}`).join(',') + (pts[0] ? pts[0].what : '');
  if (R.pylonKey !== pkey) {
    if (R.pylons) { R.world.remove(R.pylons); freeMade(R.pylons); }
    R.pylons = new THREE.Group();
    for (const pt of pts) {
      const m = makePylon(pt.what, pt.done);
      m.position.set(pt.x / PX, 0, pt.y / PX);
      R.pylons.add(m);
    }
    R.world.add(R.pylons);
    R.pylonKey = pkey;
  }
  if (R.pylons) for (const m of R.pylons.children) m.userData.crystal.rotation[m.userData.axis || 'y'] = viewTime() * (m.userData.axis ? 1.1 : 0.7);

  // NPCs idle-breathe and turn towards the hero when close; the one you talk to gestures.
  if (R.npcHv !== HUMANS.version) buildNpcs();
  if (R.decorHv !== SCENERY.version) buildDecor();
  const talking = G.dialogue && G.dialogue.lines ? (G.dialogue.lines[G.dialogue.i] || [])[0] : null;
  for (const { npc, model } of R.npcViews) {
    model.visible = !G.prologue && !HC.film && !PASS.alone && npcVisible(npc); // everyone takes cover during the raid; some are not here yet
    if (!model.visible) continue;
    if (npc.own) { npc.own(model); continue; }
    if (npc.pose && npc.pose(model, R.dt)) continue; // js/earthtale.js: sitting, working
    const np = npcPos(npc);
    const d = dist(np.x, np.y, G.player.x, G.player.y);
    if (d < 260 || d < CALLER.sees * PX && npcMarker(npc.id) === '!') model.rotation.y = lerpAngle(model.rotation.y, Math.atan2(G.player.x - np.x, G.player.y - np.y), 0.1);
    if (model.userData.kind === 'human') animatePerson(model, 0, viewTime(), { speed: hallPace(npc.id), idle: talking === npc.id && d < 400 ? 'Idle_Talking_Loop' : 'Idle_Loop' });
    else model.userData.body.position.y = Math.sin(viewTime() * 2 + np.x) * 0.02;
    if (model.userData.kind === 'human' && model.userData.head && (d < 420 || model.userData.gaze)) { // and they look at you; in a conversation a little past you, towards the one who watches
      const h = G.player.x / PX, v = G.player.y / PX, y = hillAt(h, v) + 1.62 - hillAt(np.x / PX, np.y / PX), c = TALK.who === npc.id ? TALK.k * 0.6 : 0, q = R.camera.position; lookTowards(model, mix(h, q.x, c), mix(y, q.y - hillAt(np.x / PX, np.y / PX), c), mix(v, q.z, c), G.cine || d > 420 ? 0 : 0.85, R.ldt);
    }
    viewCaller(npc, model, np, d); // a lantern in the hand of whoever wants you: js/guide.js
  }

  // Quest beacon
  const target = matchOn() ? null : questTarget(); // while you play, the ball is the goal
  R.beacon.visible = !!target && !(target.look && (WT.k > 0.5 || target.label === FUSE.name)) /* in the glass the ring shows it, and the shine would stand right before the doors of the cupboard */ && !G.prologue && !G.title && !G.cine && !G.enemies.some(e => e.storyBoss && !e.dead);
  if (target) {
    placeBeacon(R.beacon, target, true); // js/mood.js
  }
  const way = waypointTarget();
  R.wayBeacon.visible = !!way;
  if (way) {
    placeBeacon(R.wayBeacon, way);
  }
}

function updateEffects(dt) {
  const list = R.particles;
  let n = 0;
  for (const pt of list) {
    pt.life -= dt;
    if (pt.life <= 0) continue;
    pt.vy -= pt.grav * dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
    if (pt.y < 0.05) { pt.y = 0.05; pt.vy = 0; pt.vx *= 0.8; pt.vz *= 0.8; }
    list[n++] = pt;
  }
  list.length = n;
  const im = R.particleMesh;
  for (let i = 0; i < n; i++) {
    const pt = list[i];
    setSpark(im, i, pt); // js/mood.js
    im.setColorAt(i, pt.color);
  }
  im.count = n;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;

  for (const f of R.floaters) {
    f.age += dt; f.life -= dt;
    if (f.kind) { f.x += f.vx * dt; f.y += (2.6 - f.age * 5.5) * dt; } else f.y += dt;
  }
  R.floaters = R.floaters.filter(f => f.life > 0);

  // Shockwave rings, muzzle flashes, slashes and beams live in R.fx.
  R.fx.clear();
  for (const r of R.rings) {
    r.life -= dt;
    r.r += (r.max - r.r) * Math.min(1, dt * 14);
    // One mesh for the whole life of a ring. A new material in every picture kept the cover of a landing up for its full twenty seconds: behind it no time passes, so the ring did not end, and every picture had something new (js/ready.js).
    const m = r.m || (r.m = new THREE.Mesh(geo('fx-ring', () => new THREE.RingGeometry(0.85, 1, 40)), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })));
    m.material.opacity = Math.max(0, r.life * 2);
    m.rotation.x = -Math.PI / 2;
    const s = Math.max(0.01, r.r / PX);
    m.scale.set(s, s, 1);
    m.position.set(r.x / PX, 0.15, r.y / PX);
    R.fx.add(m);
  }
  R.rings = R.rings.filter(r => r.life > 0);
  for (const f of R.flashes) {
    f.life -= dt;
    if (f.follow) { f.x = f.follow.x + Math.cos(f.follow.face) * 16; f.y = f.follow.y + Math.sin(f.follow.face) * 16; }
    const gap = clamp(Math.hypot(f.x / PX - R.camera.position.x, f.y / PX - R.camera.position.z) / 6, 0.22, 1); // no white-out when it happens in your face
    R.fx.add(glow(f.color, (f.big ? 5 : f.size || 1.3) * gap, f.x / PX, f.h || (f.big ? 1 : 1.3), f.y / PX, null, 0.9));
  }
  R.flashes = R.flashes.filter(f => f.life > 0);
  for (const b of G.beams) {
    const len = dist(b.x1, b.y1, b.x2, b.y2) / PX;
    const m = b.m || (b.m = new THREE.Mesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: b.color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    m.material.opacity = b.life / b.max;
    m.scale.set(0.12 * (b.life / b.max) + 0.03, 0.12 * (b.life / b.max) + 0.03, len);
    m.position.set((b.x1 + b.x2) / 2 / PX, 1.3, (b.y1 + b.y2) / 2 / PX);
    m.rotation.y = Math.atan2(b.x2 - b.x1, b.y2 - b.y1);
    R.fx.add(m);
  }
}

// ---------- 2D overlay ----------

function project(x, y, z) {
  tmpV.set(x, y + hillAt(x, z), z).project(R.camera);
  if (tmpV.z > 1 || tmpV.z < -1) return null;
  return { x: (tmpV.x + 1) / 2 * window.innerWidth, y: (1 - tmpV.y) / 2 * window.innerHeight };
}

const BONE = '#e6dfd0', BRASS = '#cda767';
function overlayText(c, text, x, y, color, size = 13, display = false) {
  size *= UIK;
  c.font = display ? `600 ${size}px 'Barlow Condensed', sans-serif` : `500 ${size + 2}px 'Barlow Condensed', system-ui, sans-serif`;
  if (!display) { if (G.dialogue && !G.cine) return; const q = labelPlace(x, y, c.measureText(text).width / 2, size); if (!q) return; ({ x, y } = q); }
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(6,7,10,0.72)';
  c.fillStyle = color;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
}

// What names and distances in the world must keep clear of: the round map, the goal with the clock under it, and the name of the area (or
// "You did it!") at the top. Read from the layout, not as seen: a card that is still sliding in would be measured too small.
let questBox = null, questBoxAt = -9, mapBox = null, topBox = null;
function hudQuestBox() {
  const now = performance.now() / 1000;
  if (!questBox || now - questBoxAt > 1) {
    questBoxAt = now; const side = $('hud-right'), place = el => { if (UIK !== 1) { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; } const x = side.offsetLeft + el.offsetLeft, y = side.offsetTop + el.offsetTop; return { left: x, right: x + el.offsetWidth, top: y, bottom: y + el.offsetHeight }; }, q = place($('hud-quest'));
    questBox = q; mapBox = MAPV.big ? null : place($('minimap'));
    const top = $('did').classList.contains('hidden') ? $('hud-zone') : $('did'), w = top.offsetWidth / 2; topBox = top.classList.contains('away') || top.id === 'hud-zone' && !top.classList.contains('on') ? null : { left: top.offsetLeft - w, right: top.offsetLeft + w, bottom: top.offsetTop + top.offsetHeight }; if (topBox && UIK !== 1) { const r = top.getBoundingClientRect(); topBox = { left: r.left, right: r.right, bottom: r.bottom }; }
  }
  return questBox;
}
// Where a label may stand: a little aside if it would touch, nowhere (null) if what it names is well behind the box.
function labelPlace(x, y, w, size) {
  const q = hudQuestBox(); for (const b of [mapBox, q]) if (b && x + w > b.left - 8 && x - w < b.right && y > b.top - 6 && y - size < b.bottom + 6) { const to = b.left - 8 - w; if (x - to > 170) return null; x = to; }
  if (topBox && x + w > topBox.left && x - w < topBox.right && y < topBox.bottom + size + 4) y = topBox.bottom + size + 4;
  return { x, y };
}

// A small sign at the edge of the screen for a goal that is out of sight. It leaves when the hero has been heading the right way for six
// seconds, and comes back after four seconds of standing still, when he goes astray, or on R.
const ARROW = { k: 1, t: 0, still: 0, key: '' };
function stepArrow(dt, target) {
  const p = G.player, A = ARROW, key = target ? target.label : ''; if (key !== A.key) { A.key = key; A.t = 0; A.k = 1; } if (!target) return;
  const v = Math.hypot(p.vx || 0, p.vy || 0) > 20 || held('w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'), on = v && Math.abs(angleDiff(Math.atan2(target.y - p.y, target.x - p.x), p.angle)) < 0.53; A.still = v ? 0 : A.still + dt;
  if (on) A.t += dt; else if (v) A.t = Math.max(0, A.t - dt * 2); if (A.still > 4) A.t = 0; const want = guided() || hudAwake() || A.t < 6 && !walkedAhead() ? 1 : 0; A.k += clamp(want - A.k, -dt * 0.8, dt * 2);
}
// Its chevron is drawn once and then put there as a small picture: two strokes on the full-screen layer in every picture took about 2.8 ms of a slow card, the picture takes nothing that can be measured. 64 points for 32, so that it is sharp on a fine screen.
let edgePic = null;
function edgeSign() {
  if (edgePic) return edgePic; const q = edgePic = document.createElement('canvas'), d = q.getContext('2d'); q.width = q.height = 64; d.scale(2, 2); d.translate(11, 16); d.lineCap = d.lineJoin = 'round';
  for (const w of [6, 2.6]) { d.lineWidth = w; d.strokeStyle = w > 3 ? 'rgba(6,7,10,0.65)' : BONE; d.beginPath(); d.moveTo(0, -9); d.lineTo(10, 0); d.lineTo(0, 9); d.stroke(); }
  return q;
}
const farSay = (label, m) => m > 60 ? `${label} · ${m} m` : label; // metres only when they mean something
function drawEdgeArrow(c, x, y, z, label, alpha = 1) {
  y += hillAt(x, z);
  const W = window.innerWidth, H = window.innerHeight;
  tmpV.set(x, y, z).applyMatrix4(R.camera.matrixWorldInverse);
  const behind = tmpV.z > 0;
  tmpV.set(x, y, z).project(R.camera);
  let nx = tmpV.x, ny = tmpV.y;
  if (behind) { nx = -nx; ny = -ny; }
  const onScreen = !behind && Math.abs(nx) < 0.92 && Math.abs(ny) < 0.88;
  if (onScreen) return false;
  const a = Math.atan2(-ny, nx);
  const m = Math.max(Math.abs(nx) / 0.92, Math.abs(ny) / 0.85, 0.001);
  const sx = (nx / m + 1) / 2 * W, sy0 = Math.min((1 - ny / m) / 2 * H, (nx / m + 1) / 2 * W < 360 ? H - 300 : H), box = hudQuestBox(), sy = sx > box.left - 90 && sy0 < box.bottom + 78 ? box.bottom + 78 : sy0; // clear of the map and the objective
  if (alpha <= 0.02) return true; c.save(); c.globalAlpha = 0.85 * alpha;
  c.save(); c.translate(sx, sy); c.rotate(a); c.drawImage(edgeSign(), -11, -16, 32, 32); c.restore(); c.globalAlpha = alpha;
  c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 7; c.font = `500 ${19 * UIK}px 'Barlow Condensed', system-ui, sans-serif`; const lw = c.measureText(label).width / 2 + 14;
  overlayText(c, label, clamp(sx, lw, W - lw), clamp(sy + (sy > H / 2 ? -22 : 32), 20, H - 10), BONE, 17); c.restore();
  return true;
}

function renderOverlay() {
  const c = R.octx;
  c.clearRect(0, 0, window.innerWidth, window.innerHeight);
  c.textAlign = 'center';
  if (G.cine) return;
  const camPos = R.camera.position, titled = performance.now() < CARD.until; // R12: while a large title stands there, the names wait
  const near = (x, z, d) => Math.hypot(x - camPos.x, z - camPos.z) < d;
  const p = G.player;

  for (const z of G.zones) { if (z.closed || titled) continue;
    const x = z.cx / PX, zz = z.cy / PX;
    if (G.prologue || onNocturne() && nightOpen() || Math.hypot(x - p.x / PX, zz - p.y / PX) > 13 || (G.enemies.some(e => e.aware && !e.dead))) continue;
    const s = project(x, 4.0, zz);
    if (!s) continue;
    const owned = G.prog.owned[z.id];
    if (!LAND.layout.city && (owned || G.planet.id !== 'verdant' || chapterHas('v_queen'))) overlayText(c, owned ? z.shop.name : `${z.shop.name} · locked`, s.x, s.y, owned ? BONE : '#a39c90', 14);
  }

  const target = G.prologue || matchOn() ? null : questTarget(), aimed = target && dist(p.x, p.y, target.x, target.y) / PX > (target.look ? 2 : target.close ? 0.5 : 8) ? target.label : ''; // one name is enough
  for (const { npc, model } of R.npcViews) {
    if (titled || !npcVisible(npc) || npc.lazy) continue; // no names over anybody on Earth
    const np = npcPos(npc);
    if (G.prologue || !near(np.x / PX, np.y / PX, 40)) continue;
    const s = project(np.x / PX, model.position.y + model.userData.height + 0.3, np.y / PX);
    if (!s) continue;
    const ch = CHARACTERS[npc.id];
    const wants = npcMarker(npc.id) === '!'; if (ch.name !== aimed && near(np.x / PX, np.y / PX, wants ? 22 : 12)) overlayText(c, ch.name, s.x, s.y - (wants ? 8 : 0), wants ? BRASS : BONE, wants ? 16 : 14);
  }

  for (const pk of G.pickups) if (pk.kind !== 'coin' && pk.t > 0.6 && dist(pk.x, pk.y, p.x, p.y) < 4 * PX) { const s = project(pk.x / PX, 0.75, pk.y / PX); if (s) overlayText(c, pickupName(pk), s.x, s.y, BONE, 14); }
  for (const e of G.enemies) {
    const v = R.views.get(e);
    if (!v || !near(e.x / PX, e.y / PX, 40)) continue;
    const top = (e.type.fly || 0) + v.userData.height + 0.25;
    const s = project(e.x / PX, top, e.y / PX);
    if (!s) continue;
    let y = s.y;
    if (e.hp < e.maxHp && !e.storyBoss && !e.dead) { // a thin line, for a moment after a blow
      if (e.seenHp !== e.hp) { e.seenHp = e.hp; e.barAt = G.time; } const f = clamp((2.6 - (G.time - e.barAt)) * 2, 0, 1);
      if (f > 0) { const bw = 30; c.globalAlpha = f; c.fillStyle = 'rgba(8,9,12,0.7)'; c.fillRect(s.x - bw / 2 - 1, y - 4, bw + 2, 4); c.fillStyle = '#b0402e'; c.fillRect(s.x - bw / 2, y - 3, bw * Math.max(0, e.hp / e.maxHp), 2); c.globalAlpha = 1; y -= 8; }
    }
    if (e.label && !e.storyBoss && !friendlyBeast(e)) { overlayText(c, e.label, s.x, y, BONE, 12); y -= 15; }
    if (e.carryGold) overlayText(c, `${e.carryGold} credits`, s.x, y, BRASS, 13);
    if (e.carryWeapon) overlayText(c, `${WEAPONS[e.carryWeapon].name}`, s.x, y, BRASS, 13);
  }

  // Grab hint over an armed enemy within reach
  let gt = !G.kart && !G.prologue && grabTarget();
  if (gt && grabChance(gt) < 0.6) gt = null;
  if (gt) {
    const v = R.views.get(gt);
    const s = v && project(gt.x / PX, (v.userData.height || 2) + 0.75, gt.y / PX);
    const sure = grabChance(gt) >= 1;
    if (s) overlayText(c, `${K('g')} · take its weapon`, s.x, s.y, sure ? BONE : '#a39c90', 14);
  }

  const hs = project(p.x / PX, 2.5, p.y / PX);

  // Activation progress ring
  if (G.charge) {
    const pt = activationPoints().find(a => a.i === G.charge.i);
    const s = pt && project(pt.x / PX, 3.8, pt.y / PX);
    if (s) {
      c.lineWidth = 6;
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.beginPath(); c.arc(s.x, s.y, 22, 0, TAU); c.stroke();
      c.strokeStyle = PYLON_COLORS[pt.what] || '#5ff0ff';
      c.beginPath(); c.arc(s.x, s.y, 22, -Math.PI / 2, -Math.PI / 2 + TAU * (G.charge.t / G.charge.need)); c.stroke();
    }
  }

  // Objective marker: label on the beacon, or an arrow at the screen edge. Not while somebody talks to you.
  if (target && !G.dialogue && !(target.look && WT.k > 0.4) && !G.enemies.some(e => e.storyBoss && !e.dead)) { // (in the spyglass the ring says it)
    const x = target.x / PX, z = target.y / PX;
    const meters = Math.round(dist(p.x, p.y, target.x, target.y) / PX);
    stepArrow(R.dt || 0, target);
    if (!drawEdgeArrow(c, x, target.high ? target.high - 1.2 : 1.5, z, farSay(target.label, meters), target.look || target.close ? 1 : ARROW.k)) {
      const s = project(x, target.high ?? (target.close ? 2.4 : 3.2), z), k = Math.max(ARROW.k, meters < 30 || target.look || target.close ? 1 : 0); // the name stands over the goal: near by, and while the sign is wanted
      if (s && meters > (target.look ? 2 : target.close ? 0 : 8) && k > 0.02) { c.globalAlpha = 0.85 * k; overlayText(c, farSay(target.label, meters), s.x, s.y, BONE, 16); c.globalAlpha = 1; }
    }
  }

  const way = waypointTarget();
  if (way) {
    const x = way.x / PX, z = way.y / PX;
    const meters = Math.round(dist(p.x, p.y, way.x, way.y) / PX);
    if (!drawEdgeArrow(c, x, 1.5, z, farSay(way.label, meters))) {
      const s = project(x, 4.6, z);
      if (s) overlayText(c, farSay(way.label, meters), s.x, s.y, BRASS, 14);
    }
  }

  for (const f of R.floaters) {
    const fs = project(f.x, f.y, f.z);
    if (!fs) continue;
    c.globalAlpha = Math.min(1, f.life * 2);
    const pop = f.kind ? 1 + Math.max(0, 0.16 - f.age) * (f.kind === 'crit' ? 4 : 2) : 1;
    const size = { crit: 26, big: 22, hit: 18 }[f.kind] || 15;
    overlayText(c, f.text, fs.x, fs.y, f.color, Math.round(size * pop), !!f.kind);
  }
  c.globalAlpha = 1;
  drawCrosshair(c); drawWatch(c);
}

// ---------- Frame ----------

function render3d(dt) {
  R.dt = dt; const live = R.ldt = liveStep(dt); // js/live.js: in a talk the rules stand still (dt = 0), the picture goes on (live)
  syncHero();
  syncEntities();
  syncOutposts();
  freeLens(); updateCamera(dt); talkCamera();
  dressFirstPerson();
  R.camera.updateMatrixWorld();
  syncPlaces();
  updateOccluder();
  updateAimPoint();
  updateAtmosphere(live);
  updateLand();
  updateLods();
  dimWorld(live);
  updateEffects(live); viewRides(R.realDt && live ? live : 0);
  syncTells();
  updateFeelGfx(live);
  updateGfx(live);
  diveLook(dt);
  if (R.picture) drawPicture(); /* js/hill.js */ else { timeCard(renderScene); meterFace(); } // js/talkcam.js
  renderOverlay();
}
