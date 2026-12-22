// Three.js renderer: scene, lighting, terrain, scenery, entity models, effects,
// camera modes and the 2D overlay (names, health bars, damage numbers).

const CAMERA_MODES = {
  angled: { pitch: 0.85, dist: 15, label: 'Angled view' },
  top: { pitch: 1.32, dist: 24, label: 'Top-down view' },
  behind: { pitch: 0.3, dist: 6, label: 'Behind-the-shoulder view' },
};
const CAMERA_ORDER = ['angled', 'top', 'behind'];
const NIGHT_SKY = new THREE.Color('#0a1028');
const MAX_PARTICLES = 900;

const R = {
  renderer: null, scene: null, camera: null,
  sun: null, hemi: null, lantern: null,
  views: new Map(),
  hero: null, heroKey: '', spear: null, spearId: '',
  shops: {}, borders: {},
  overlay: null, octx: null,
  particles: [], particleMesh: null,
  floaters: [],
  weather: null, weatherKind: null, weatherOpacity: 0,
  stars: null,
  cam: { mode: 'angled', yaw: -Math.PI / 2, zoom: 1, pos: new THREE.Vector3(), look: new THREE.Vector3(), ready: false },
  shake: 0,
  skyColor: new THREE.Color('#bfe3ff'),
};

const tmpV = new THREE.Vector3();
const tmpColor = new THREE.Color();
const dummy = new THREE.Object3D();

// ---------- Setup ----------

function initRenderer() {
  R.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: true });
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.renderer.shadowMap.enabled = true;
  R.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  R.scene = new THREE.Scene();
  R.scene.background = R.skyColor.clone();
  R.scene.fog = new THREE.Fog(R.skyColor.getHex(), 30, 90);
  R.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);

  R.hemi = new THREE.HemisphereLight(0xffffff, 0x4a5a3a, 0.75);
  R.scene.add(R.hemi);
  R.sun = new THREE.DirectionalLight(0xfff2d8, 0.85);
  R.sun.castShadow = true;
  R.sun.shadow.mapSize.set(2048, 2048);
  Object.assign(R.sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 120 });
  R.sun.shadow.bias = -0.0008;
  R.scene.add(R.sun, R.sun.target);
  R.lantern = new THREE.PointLight(0xffb060, 0, 16, 1.5);
  R.scene.add(R.lantern);

  buildTerrain();
  buildDecor();
  buildParticles();
  buildWeather();
  buildStars();

  R.overlay = document.getElementById('overlay');
  R.octx = R.overlay.getContext('2d');
}

function resizeRenderer() {
  const w = window.innerWidth, h = window.innerHeight;
  R.renderer.setSize(w, h, false);
  R.camera.aspect = w / h;
  R.camera.updateProjectionMatrix();
  const dpr = window.devicePixelRatio || 1;
  R.overlay.width = w * dpr;
  R.overlay.height = h * dpr;
  R.overlay.style.width = w + 'px';
  R.overlay.style.height = h + 'px';
  R.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function buildTerrain() {
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat('#2a6a9a'));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(WORLD.width / PX / 2, -0.05, WORLD.height / PX / 2);
  R.scene.add(sea);

  const size = WORLD.zoneSize / PX;
  for (const z of ZONES) {
    const th = THEMES[z.theme];
    const g = new THREE.PlaneGeometry(size, size, 24, 24);
    g.rotateX(-Math.PI / 2);
    const rnd = seededRandom(777 + z.col * 31 + z.row * 17);
    const a = new THREE.Color(th.ground), b = new THREE.Color(th.ground2);
    const colors = [];
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const n = (Math.sin(pos.getX(i) * 0.35 + z.col) + Math.cos(pos.getZ(i) * 0.3 + z.row)) * 0.25 + rnd() * 0.5;
      tmpColor.copy(a).lerp(b, clamp(n, 0, 1));
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    ground.position.set(z.cx / PX, 0, z.cy / PX);
    ground.receiveShadow = true;
    R.scene.add(ground);

    const borderMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 });
    const edge = new THREE.Group();
    for (const [x, zz, w, d] of [[0, -size / 2 + 0.1, size, 0.2], [0, size / 2 - 0.1, size, 0.2], [-size / 2 + 0.1, 0, 0.2, size], [size / 2 - 0.1, 0, 0.2, size]]) {
      const m = new THREE.Mesh(box(w, 0.04, d), borderMat);
      m.position.set(x, 0.03, zz);
      edge.add(m);
    }
    edge.position.copy(ground.position);
    R.scene.add(edge);
    R.borders[z.id] = borderMat;
  }
}

function buildDecor() {
  const defs = buildDecorDefs();
  const byKind = {};
  for (const z of ZONES) for (const d of z.decorItems) (byKind[d.kind] = byKind[d.kind] || []).push(d);
  for (const kind in byKind) {
    const def = defs[kind];
    const items = byKind[kind];
    for (const p of def.parts) {
      const im = new THREE.InstancedMesh(p.geometry, p.material, items.length);
      items.forEach((d, i) => {
        dummy.position.set(d.x / PX, 0, d.y / PX);
        dummy.rotation.set(0, d.rot, 0);
        dummy.scale.setScalar(d.size);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (p.inst) im.setColorAt(i, tmpColor.set(d.color));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = def.shadow !== false;
      im.receiveShadow = true;
      im.frustumCulled = false; // instances span the whole world
      R.scene.add(im);
    }
  }
}

function buildParticles() {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_PARTICLES);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.setColorAt(0, tmpColor.set('#ffffff'));
  im.count = 0;
  im.frustumCulled = false;
  R.particleMesh = im;
  R.scene.add(im);
}

function buildWeather() {
  const n = 900;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-25, 25);
    pos[i * 3 + 1] = rand(0, 16);
    pos[i * 3 + 2] = rand(-25, 25);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  R.weather = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.14, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  R.weather.frustumCulled = false;
  R.scene.add(R.weather);
}

function buildStars() {
  const n = 700;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), e = rand(0.08, 1.4);
    pos[i * 3] = Math.cos(a) * Math.cos(e) * 200;
    pos[i * 3 + 1] = Math.sin(e) * 200;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 200;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  R.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.2, color: 0xffffff, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  R.stars.frustumCulled = false;
  R.scene.add(R.stars);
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

function floater(x, y, text, color, h = 2.2) {
  R.floaters.push({ x: x / PX, y: h, z: y / PX, text, color, life: 0.9 });
}

function shakeCamera(amount) { R.shake = Math.max(R.shake, amount); }

// ---------- Camera ----------

function cycleCamera() {
  const i = CAMERA_ORDER.indexOf(R.cam.mode);
  R.cam.mode = CAMERA_ORDER[(i + 1) % CAMERA_ORDER.length];
  if (R.cam.mode === 'behind') R.cam.yaw = G.player.angle;
  toast(`📷 ${CAMERA_MODES[R.cam.mode].label}`);
}

function rotateCamera(delta) {
  if (R.cam.mode === 'behind') G.player.angle += delta;
  else R.cam.yaw += delta;
}

function zoomCamera(factor) { R.cam.zoom = clamp(R.cam.zoom * factor, 0.55, 1.7); }

function cameraForward() { return { x: Math.cos(R.cam.yaw), y: Math.sin(R.cam.yaw) }; }

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
}

function updateCamera(dt) {
  const p = G.player, c = R.cam, m = CAMERA_MODES[c.mode];
  if (c.mode === 'behind') c.yaw = lerpAngle(c.yaw, p.angle, 1 - Math.pow(0.003, dt));
  const lookH = c.mode === 'behind' ? 1.7 : 1.0;
  const look = tmpV.set(p.x / PX, lookH, p.y / PX);
  if (c.mode === 'behind') {
    // Over-the-shoulder: aim slightly to the hero's right so they don't hide the view.
    look.x -= Math.sin(p.angle) * 0.7;
    look.z += Math.cos(p.angle) * 0.7;
  }
  const dist = m.dist * c.zoom;
  let flat = Math.cos(m.pitch) * dist, height = Math.sin(m.pitch) * dist;
  if (c.mode === 'behind') {
    // Pull the camera in front of trees and walls so they don't block the view.
    for (let s = 0.5; s <= flat; s += 0.4) {
      if (blockedAt((look.x - Math.cos(c.yaw) * s) * PX, (look.z - Math.sin(c.yaw) * s) * PX, 6, true)) {
        const k = Math.max(2.2, s - 0.6) / flat;
        flat *= k; height *= k;
        break;
      }
    }
  }
  const desired = new THREE.Vector3(look.x - Math.cos(c.yaw) * flat, look.y + height, look.z - Math.sin(c.yaw) * flat);
  if (!c.ready) { c.pos.copy(desired); c.look.copy(look); c.ready = true; }
  const k = 1 - Math.pow(0.0008, dt);
  c.pos.lerp(desired, k);
  c.look.lerp(look, 1 - Math.pow(0.00005, dt));
  R.camera.position.copy(c.pos);
  if (R.shake > 0) {
    R.camera.position.x += rand(-1, 1) * R.shake * 0.02;
    R.camera.position.y += rand(-1, 1) * R.shake * 0.02;
    R.shake = Math.max(0, R.shake - dt * 30);
  }
  R.camera.lookAt(c.look);
  R.scene.fog.near = dist + 8;
  R.scene.fog.far = dist + 70 - 30 * nightAmount();
}

// ---------- Lighting, sky and weather ----------

function updateAtmosphere(dt) {
  const night = nightAmount();
  const theme = THEMES[(G.currentZone || ZONE_BY_ID[HOME_ZONE_ID]).theme];
  tmpColor.set(theme.fog).lerp(NIGHT_SKY, night);
  R.skyColor.lerp(tmpColor, 1 - Math.pow(0.2, dt));
  R.scene.background.copy(R.skyColor);
  R.scene.fog.color.copy(R.skyColor);

  R.hemi.intensity = 0.75 - 0.5 * night;
  R.hemi.color.setRGB(1 - 0.5 * night, 1 - 0.4 * night, 1 - 0.1 * night);
  R.sun.intensity = 0.85 - 0.6 * night;
  R.sun.color.setRGB(1 - 0.5 * night, 0.95 - 0.35 * night, 0.85 + 0.15 * night);
  const p = G.player;
  const px = p.x / PX, pz = p.y / PX;
  R.sun.position.set(px + 14 - 28 * night, 28, pz + 10);
  R.sun.target.position.set(px, 0, pz);
  R.lantern.intensity = 1.6 * night;
  R.lantern.position.set(px, 2.4, pz);

  R.stars.material.opacity = night;
  R.stars.position.copy(R.camera.position);

  // Weather follows the current land; fade out before switching type.
  const want = theme.weather;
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
  const look = { snow: ['#ffffff', 0.14], embers: ['#ff8a2a', 0.12], spores: ['#c8a8ff', 0.1], leaves: ['#8ac850', 0.12], sand: ['#e8d8a0', 0.08] }[kind];
  wm.color.set(look[0]);
  wm.size = look[1];
  R.weather.position.set(px, 0, pz);
  const arr = R.weather.geometry.attributes.position.array;
  const t = G.time;
  for (let i = 0; i < arr.length; i += 3) {
    if (kind === 'snow') { arr[i + 1] -= 2.2 * dt; arr[i] += Math.sin(t + i) * 0.4 * dt; }
    else if (kind === 'embers') { arr[i + 1] += 1.6 * dt; arr[i] += Math.sin(t * 2 + i) * 0.6 * dt; }
    else if (kind === 'spores') { arr[i + 1] += Math.sin(t + i) * 0.3 * dt; arr[i + 2] += Math.cos(t * 0.7 + i) * 0.3 * dt; }
    else if (kind === 'leaves') { arr[i + 1] -= 0.9 * dt; arr[i] += 0.8 * dt; arr[i + 2] += Math.sin(t + i) * 0.5 * dt; }
    else if (kind === 'sand') { arr[i] += 7 * dt; arr[i + 1] += Math.sin(t * 3 + i) * 0.4 * dt; }
    if (arr[i + 1] < 0) arr[i + 1] += 16;
    if (arr[i + 1] > 16) arr[i + 1] -= 16;
    if (arr[i] > 25) arr[i] -= 50;
    if (arr[i] < -25) arr[i] += 50;
    if (arr[i + 2] > 25) arr[i + 2] -= 50;
    if (arr[i + 2] < -25) arr[i + 2] += 50;
  }
  R.weather.geometry.attributes.position.needsUpdate = true;
}

// ---------- Entities ----------

function setFlash(model, on) {
  if (model.userData.flashing === on) return;
  model.userData.flashing = on;
  model.traverse(o => {
    if (!o.isMesh) return;
    if (on) { o.userData.baseMat = o.material; o.material = FLASH_MAT; }
    else if (o.userData.baseMat) o.material = o.userData.baseMat;
  });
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
      if (u.armsForward) {
        u.arms[0].rotation.x = -1.4 + sw * 0.2;
        u.arms[1].rotation.x = -1.4 - sw * 0.2;
      } else {
        u.arms[0].rotation.x = -sw * 0.8 - attack * 1.7;
        u.arms[1].rotation.x = sw * 0.8;
      }
      u.body.position.y = Math.abs(Math.sin(ph)) * 0.06 * mv;
      break;
    case 'quadruped':
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.tail.rotation.z = Math.sin(time * 10) * 0.4;
      u.body.rotation.x = -attack * 0.3;
      break;
    case 'slime': {
      const sq = 1 + Math.sin(time * 6 + (u.seed || 0)) * 0.1 + attack * 0.2;
      u.body.scale.set(sq, 1 / sq, sq);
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
    case 'dragon':
      u.wings[0].rotation.z = Math.sin(time * 8) * 0.5;
      u.wings[1].rotation.z = -Math.sin(time * 8) * 0.5;
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw;
      u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.body.position.y = Math.sin(time * 3) * 0.1;
      break;
  }
}

function heroKey(av) { return JSON.stringify(av); }

function syncHero() {
  const p = G.player, prog = G.prog;
  const key = heroKey(prog.avatar);
  if (R.heroKey !== key) {
    if (R.hero) R.scene.remove(R.hero);
    R.hero = makeHeroModel(prog.avatar);
    R.heroKey = key;
    R.spearId = '';
    R.scene.add(R.hero);
  }
  if (R.spearId !== prog.equipped) {
    if (R.spear) R.hero.remove(R.spear);
    R.spear = makeSpearModel(WEAPONS[prog.equipped]);
    R.spearId = prog.equipped;
    R.hero.add(R.spear);
  }
  const w = currentWeapon();
  const ext = spearExtension(p, w);
  const u = stepPhase(R.hero, p.x, p.y);
  R.hero.position.set(p.x / PX, 0, p.y / PX);
  R.hero.rotation.y = Math.PI / 2 - p.angle;
  u.legs[0].rotation.x = Math.sin(u.phase) * 0.7 * u.moving;
  u.legs[1].rotation.x = -Math.sin(u.phase) * 0.7 * u.moving;
  u.body.position.y = Math.abs(Math.sin(u.phase)) * 0.06 * u.moving;
  // Both hands on the spear; the thrust pushes the arms forward.
  u.arms[0].rotation.x = -1.05 - ext * 0.45;
  u.arms[1].rotation.x = -0.85 - ext * 0.5;
  u.arms[1].rotation.z = -0.35;
  R.spear.position.set(-SPEAR_SIDE / PX, 1.0, spearGeometry(w, ext).tip / PX);
  R.hero.visible = !(p.invuln > 0 && Math.floor(p.invuln * 20) % 2 === 0);
  if (p.dashT > 0) puff(p.x, p.y, '#ffffff', 0.4);
}

function syncEntities() {
  const seen = new Set();
  const t = G.time;
  for (const e of G.enemies) {
    let v = R.views.get(e);
    if (!v) {
      v = makeEnemyModel(e.type);
      v.userData.seed = e.seed;
      R.views.set(e, v);
      R.scene.add(v);
    }
    seen.add(e);
    stepPhase(v, e.x, e.y);
    v.position.set(e.x / PX, e.type.fly || 0, e.y / PX);
    v.rotation.y = Math.PI / 2 - e.face;
    v.scale.setScalar(e.spawnT > 0 ? 1 - e.spawnT / 0.5 : 1);
    animateModel(v, Math.max(0, e.atkAnim / 0.25), t);
    setFlash(v, e.hurtT > 0);
    if (e.burnT > 0 && Math.random() < 0.4) puff(e.x, e.y, e.dotColor || '#ff8a2a', 0.6 + Math.random());
    if (e.stunT > 0 && Math.random() < 0.2) puff(e.x, e.y, '#ffffa0', v.userData.height + 0.2);
  }
  for (const pk of G.pickups) {
    let v = R.views.get(pk);
    if (!v) {
      v = makePickupModel(pk);
      R.views.set(pk, v);
      R.scene.add(v);
    }
    seen.add(pk);
    v.position.set(pk.x / PX, 0.35 + Math.sin(t * 4 + pk.x) * 0.08, pk.y / PX);
    v.rotation.y = t * 2.5;
  }
  for (const pr of G.projectiles) {
    let v = R.views.get(pr);
    if (!v) {
      v = makeProjectileModel(pr);
      R.views.set(pr, v);
      R.scene.add(v);
    }
    seen.add(pr);
    v.position.set(pr.x / PX, 1.2, pr.y / PX);
    v.rotation.y = Math.atan2(pr.vx, pr.vy);
  }
  for (const [ent, v] of R.views) {
    if (!seen.has(ent)) { R.scene.remove(v); R.views.delete(ent); }
  }
}

function makePickupModel(pk) {
  const g = new THREE.Group();
  if (pk.kind === 'coin') {
    const c = mesh(cyl(0.16, 0.16, 0.05, 12), mat('#ffd54a'), 0, 0, 0, g);
    c.rotation.x = Math.PI / 2;
  } else if (pk.kind === 'potion') {
    mesh(sphere(0.18, 10, 8), mat('#e8473a'), 0, 0, 0, g);
    mesh(cyl(0.06, 0.06, 0.16, 6), mat('#dddddd'), 0, 0.2, 0, g);
  } else {
    const s = makeSpearModel(WEAPONS[pk.weapon]);
    s.rotation.x = -0.4;
    s.position.set(0, 0.4, 0.8);
    g.add(s);
    const ring = new THREE.Mesh(geo('ring', () => new THREE.TorusGeometry(0.6, 0.05, 6, 24)), mat('#7fe0ff', { basic: true }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.3;
    g.add(ring);
  }
  return g;
}

function makeProjectileModel(pr) {
  const g = new THREE.Group();
  if (pr.kind === 'arrow') {
    mesh(box(0.03, 0.03, 0.6), mat('#8a6a3a'), 0, 0, 0, g);
    const tip = mesh(cone(0.05, 0.12, 4), mat('#dddddd'), 0, 0, 0.34, g);
    tip.rotation.x = Math.PI / 2;
  } else {
    mesh(sphere(0.2, 10, 8), mat(pr.color, { basic: true }), 0, 0, 0, g);
    mesh(sphere(0.32, 10, 8), mat(pr.color, { basic: true, opacity: 0.35 }), 0, 0, 0, g);
  }
  return g;
}

function syncShops() {
  for (const z of ZONES) {
    const owned = !!G.prog.owned[z.id];
    const key = owned + G.prog.avatar.outfit;
    const s = R.shops[z.id];
    if (s && s.key === key) continue;
    if (s) R.scene.remove(s.group);
    const group = makeShop(owned, G.prog.avatar.outfit);
    group.position.set(z.cx / PX, 0, z.cy / PX);
    R.scene.add(group);
    R.shops[z.id] = { group, key };
  }
  for (const z of ZONES) {
    const m = R.borders[z.id];
    const raided = G.raid && G.raid.zone === z;
    if (raided) { m.color.set(Math.sin(G.time * 8) > 0 ? '#ff2a2a' : '#5a0000'); m.opacity = 0.9; }
    else if (G.prog.owned[z.id]) { m.color.set('#ffd54a'); m.opacity = 0.75; }
    else { m.color.set('#000000'); m.opacity = 0.35; }
  }
}

function updateParticles(dt) {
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
    dummy.position.set(pt.x, pt.y, pt.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(pt.size * (pt.life / pt.max));
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    im.setColorAt(i, pt.color);
  }
  im.count = n;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;

  for (const f of R.floaters) { f.y += 1.0 * dt; f.life -= dt; }
  R.floaters = R.floaters.filter(f => f.life > 0);
}

// ---------- 2D overlay ----------

function project(x, y, z) {
  tmpV.set(x, y, z).project(R.camera);
  if (tmpV.z > 1 || tmpV.z < -1) return null;
  return { x: (tmpV.x + 1) / 2 * window.innerWidth, y: (1 - tmpV.y) / 2 * window.innerHeight };
}

function overlayText(c, text, x, y, color, size = 13) {
  c.font = `bold ${size}px system-ui, sans-serif`;
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(0,0,0,0.7)';
  c.fillStyle = color;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
}

function renderOverlay() {
  const c = R.octx;
  c.clearRect(0, 0, window.innerWidth, window.innerHeight);
  c.textAlign = 'center';
  const camPos = R.camera.position;
  const near = (x, z, d) => Math.hypot(x - camPos.x, z - camPos.z) < d;

  for (const z of ZONES) {
    const x = z.cx / PX, zz = z.cy / PX;
    if (!near(x, zz, 45)) continue;
    const s = project(x, 3.9, zz);
    if (!s) continue;
    const owned = G.prog.owned[z.id];
    overlayText(c, owned ? z.shop.name : `🔒 ${z.shop.name}`, s.x, s.y, owned ? '#ffe9a8' : '#dddddd', 14);
  }

  for (const e of G.enemies) {
    const v = R.views.get(e);
    if (!v || !near(e.x / PX, e.y / PX, 40)) continue;
    const top = (e.type.fly || 0) + v.userData.height + 0.25;
    const s = project(e.x / PX, top, e.y / PX);
    if (!s) continue;
    let y = s.y;
    if (e.hp < e.maxHp) {
      const bw = 34;
      c.fillStyle = 'rgba(0,0,0,0.6)';
      c.fillRect(s.x - bw / 2, y - 4, bw, 5);
      c.fillStyle = e.night ? '#b04aff' : '#e8473a';
      c.fillRect(s.x - bw / 2, y - 4, bw * Math.max(0, e.hp / e.maxHp), 5);
      y -= 8;
    }
    if (e.label) { overlayText(c, e.label, s.x, y, e.labelColor || '#ffffff', 12); y -= 15; }
    if (e.carryGold) overlayText(c, `💰 ${e.carryGold}`, s.x, y, '#ffd54a', 13);
    if (e.carryWeapon) overlayText(c, `🗡 ${WEAPONS[e.carryWeapon].name}`, s.x, y, '#c08aff', 13);
  }

  const p = G.player;
  const s = project(p.x / PX, 2.5, p.y / PX);
  if (s && R.cam.mode !== 'behind') overlayText(c, G.prog.avatar.name, s.x, s.y, '#ffffff', 13);

  for (const f of R.floaters) {
    const fs = project(f.x, f.y, f.z);
    if (!fs) continue;
    c.globalAlpha = Math.min(1, f.life * 2);
    overlayText(c, f.text, fs.x, fs.y, f.color, 16);
  }
  c.globalAlpha = 1;
}

// ---------- Frame ----------

function render3d(dt) {
  syncHero();
  syncEntities();
  syncShops();
  updateCamera(dt);
  updateAtmosphere(dt);
  updateParticles(dt);
  R.renderer.render(R.scene, R.camera);
  renderOverlay();
}
