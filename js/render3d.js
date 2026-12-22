// Three.js renderer: per-planet scene (sky dome, terrain, scenery, outposts), entity models,
// effects (glow, shots, beams, shockwaves), camera modes and the 2D overlay
// (names, health bars, damage numbers, quest beacon and arrow).

const CAMERA_MODES = {
  action: { pitch: 0.29, dist: 8.4, label: 'Action view' },
  angled: { pitch: 0.8, dist: 12, label: 'High view' },
  top: { pitch: 1.32, dist: 24, label: 'Top-down view' },
  behind: { pitch: 0.3, dist: 6, label: 'Behind-the-shoulder view' },
};
const CAMERA_ORDER = ['action', 'behind', 'angled', 'top'];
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
  cam: { mode: 'action', yaw: -Math.PI / 2, zoom: 1, pos: new THREE.Vector3(), look: new THREE.Vector3(), ready: false, frame: { x: 0, z: 0, big: 0 } },
  shake: 0, kick: { x: 0, z: 0 }, zoomPunch: 0, realDt: 0.016,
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
  R.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: true });
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.renderer.shadowMap.enabled = true;
  R.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  const dpr = window.devicePixelRatio || 1;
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
  const keep = new Set(Object.values(GEO_CACHE)), used = new Set(Object.values(MAT_CACHE));
  for (const d of Object.values(DECOR_DEFS || {})) for (const p of d.parts) { keep.add(p.geometry); used.add(p.material); }
  for (const s of Object.values(SCULPTS)) keep.add(s.geometry);
  for (const s of Object.values(SCENERY.parts || {})) for (const p of s.parts) keep.add(p.geometry);
  world.traverse(o => {
    if (o.isInstancedMesh) o.dispose(); // the per-instance positions
    if (o.isSkinnedMesh) { if (o.skeleton) o.skeleton.dispose(); return; }
    if (o.isMesh && !keep.has(o.geometry) && !o.geometry.userData.shared) o.geometry.dispose();
  });
}

function buildWorld(planet) {
  if (R.world) {
    R.scene.remove(R.world);
    for (const g of R.disposables) g.dispose();
    freeWorld(R.world);
  }
  for (const v of R.views.values()) { R.scene.remove(v); freeView(v); }
  for (const c of R.fading || []) { R.scene.remove(c.v); freeView(c.v); }
  R.fading = [];
  for (const g of [...(R.props || []), ...R.debris || []]) R.scene.remove(g);
  R.props = []; R.debris = [];
  R.views.clear();
  for (const c of R.corpses) R.scene.remove(c.v);
  R.corpses = [];
  R.disposables = [];
  R.world = new THREE.Group();
  R.scene.add(R.world);
  R.terminals = {};
  R.borders = {};
  R.ship = null; R.shipKey = '';
  R.garage = null;
  R.pylons = null; R.pylonKey = '';
  R.npcViews = [];
  if (R.droneView) { R.scene.remove(R.droneView); R.droneView = null; }
  buildTerrain(planet);
  buildDecor();
  buildGrass();
  buildNpcs();
  buildLandmark(planet);
  buildHub(planet);
  applyLook(planet);
  R.lookFresh = true;
  R.weatherKind = null;
  R.weatherOpacity = 0;
}

function buildTerrain(planet) {
  const size = WORLD.zoneSize / PX;
  const W = WORLD.width / PX, H = WORLD.height / PX;
  // Wild land beyond the map: it carries on from the edge sectors, then rolls up into hills and
  // the ring of mountains, with a line of trees and rocks along the edge (see buildEdgeLand).
  const outside = THEMES[G.zones.find(z => !z.outpost).theme];
  buildEdgeLand(planet, W, H);
  const rnd = seededRandom(planet.id.length * 131);
  // Craggy mountains: a sculpted cone, rock at the bottom fading to lighter stone (or snow) at the top.
  const mg = track(ridgedPeak(planet.id.length));
  const mpos = mg.attributes.position, mcol = new Float32Array(mpos.count * 3);
  const low = new THREE.Color(shadeHex(outside.ground, -0.45)).lerp(new THREE.Color('#5a544c'), 0.35), rockLow = new THREE.Color(shadeHex(outside.ground, -0.6)).lerp(new THREE.Color('#4a4038'), 0.6);
  const high = new THREE.Color(planet.id === 'glacius' ? '#e8eef4' : shadeHex(outside.ground, 0.1)).lerp(new THREE.Color('#b8ac9a'), planet.id === 'glacius' ? 0 : 0.6);
  for (let i = 0; i < mpos.count; i++) {
    const up = mg.attributes.normal.getY(i), t = mpos.getY(i) + 0.5;
    // Ground colour on ledges, bare rock on the faces, pale summits.
    tmpColor.copy(low).lerp(lookC.copy(rockLow), clamp((0.62 - up) * 4, 0, 1)).lerp(high, clamp((t - 0.55) * 2.6 + (up - 0.5), 0, 1) * (planet.id === 'glacius' ? 1 : 0.7));
    mcol.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
  }
  mg.setAttribute('color', new THREE.BufferAttribute(mcol, 3));
  const mountains = new THREE.InstancedMesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false }), 70);
  // Each mountain sits fully outside the playable square (plus a margin for the camera).
  const halfDiag = Math.hypot(W, H) / 2;
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * TAU;
    const s = 14 + rnd() * 22;
    // Low in the north, where the landmark stands; higher everywhere else.
    const north = Math.max(0, -Math.sin(a)) ** 3;
    const sx = s * (0.8 + rnd() * 0.6), sy = s * (0.5 + rnd() * 0.6) * (1 - 0.6 * north);
    const r = halfDiag + Math.max(sx, s) + 24 + rnd() * 30;
    dummy.scale.set(sx, sy, s);
    const mx = W / 2 + Math.cos(a) * r, mz = H / 2 + Math.sin(a) * r;
    dummy.position.set(mx, sy / 2 - 1 + edgeHeight(mx, mz, W, H) * 0.85, mz);
    dummy.rotation.set(0, rnd() * TAU, 0);
    dummy.updateMatrix();
    mountains.setMatrixAt(i, dummy.matrix);
  }
  mountains.frustumCulled = false;
  R.world.add(mountains);

  for (const z of G.zones) {
    const th = THEMES[z.theme];
    const wet = z.hazards.some(h => h.kind === 'water');
    const seg = wet ? 72 : 24;
    const g = track(new THREE.PlaneGeometry(size, size, seg, seg));
    g.rotateX(-Math.PI / 2);
    const rn = seededRandom(777 + z.col * 31 + z.row * 17 + planet.id.length);
    const a = new THREE.Color(th.ground), b = new THREE.Color(th.ground2);
    const mud = new THREE.Color(shadeHex(th.ground, -0.45)).lerp(new THREE.Color('#6a5a3a'), 0.4);
    const colors = [];
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const n = (Math.sin(pos.getX(i) * 0.35 + z.col) + Math.cos(pos.getZ(i) * 0.3 + z.row)) * 0.25 + rn() * 0.5;
      tmpColor.copy(a).lerp(b, clamp(n, 0, 1));
      if (wet) {
        // Dig a basin under each lake, with a muddy shore.
        const depth = waterDepthAt(z.cx + pos.getX(i) * PX, z.cy + pos.getZ(i) * PX, z);
        if (depth > 0) {
          pos.setY(i, -depth - 0.05);
          tmpColor.lerp(mud, Math.min(1, 0.4 + depth * 1.5));
        }
      }
      // Neighbouring sectors run into each other over a few metres instead of meeting at a line.
      for (const nb of G.zones) {
        if (nb === z || Math.abs(nb.col - z.col) + Math.abs(nb.row - z.row) !== 1) continue;
        const near = size / 2 - (nb.col !== z.col ? pos.getX(i) * (nb.col - z.col) : pos.getZ(i) * (nb.row - z.row));
        if (near < 4) tmpColor.lerp(lookC.set(THEMES[nb.theme].ground).lerp(lookB.set(THEMES[nb.theme].ground2), 0.4), 0.5 * Math.pow(1 - near / 4, 1.2));
      }
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (wet) g.computeVertexNormals();
    const ground = new THREE.Mesh(g, groundMaterial(z.theme, size));
    ground.position.set(z.cx / PX, 0, z.cy / PX);
    ground.receiveShadow = true;
    R.world.add(ground);

    if (z.outpost) {
      // A metal plaza with neon rings around the terminal.
      const plazaTex = track(groundTexture('tile').clone());
      plazaTex.needsUpdate = true;
      plazaTex.repeat.set(4, 4);
      const plaza = new THREE.Mesh(track(new THREE.CylinderGeometry(8, 8.3, 0.12, 8)), new THREE.MeshStandardMaterial({ color: { haven: '#8a8478', glacius: '#8f9aa4', verdant: '#6f6a50', kesh: '#b89868', nocturne: '#55525e', pyra: '#544a44' }[planet.id], map: plazaTex, roughness: 0.7, metalness: 0.15 }));
      plaza.position.set(z.cx / PX, 0.06, z.cy / PX);
      plaza.receiveShadow = true;
      R.world.add(plaza);
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(7.8, 0.035, 4, 8)), mat('#d9a653', { rough: 0.35, metal: 0.7 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(z.cx / PX, 0.14, z.cy / PX);
      R.world.add(ring);
    }

    // Glowing sector borders: gold when owned, red when raided.
    const borderMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 });
    const edge = new THREE.Group();
    // Only between sectors: the outer edge of the map ends in hills and a tree line instead.
    const sides = [[0, -size / 2 + 0.1, size, 0.07, z.row > 0], [0, size / 2 - 0.1, size, 0.07, z.row < WORLD.rows - 1],
      [-size / 2 + 0.1, 0, 0.07, size, z.col > 0], [size / 2 - 0.1, 0, 0.07, size, z.col < WORLD.cols - 1]];
    for (const [x, zz, w, d, inner] of sides) {
      if (!inner) continue;
      const m = new THREE.Mesh(box(w, 0.04, d), borderMat);
      m.position.set(x, 0.04, zz);
      edge.add(m);
    }
    edge.position.copy(ground.position);
    R.world.add(edge);
    R.borders[z.id] = borderMat;
  }
}

// Height of the land outside the playable square (metres), d metres beyond its edge.
function edgeHeight(x, z, W, H) {
  const dx = Math.max(0, -x, x - W), dz = Math.max(0, -z, z - H);
  const d = Math.hypot(dx, dz);
  if (d <= 0) return -0.08;
  const n = Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.063) * 0.5 + Math.sin(x * 0.17 + z * 0.11) * 0.25 + Math.sin(x * 0.031 - z * 0.043) * 0.5;
  const rise = 8.5 * (1 - Math.exp(-Math.pow(Math.max(0, d - 1.5) / 42, 1.6))); // low hills, so the horizon stays open
  return rise * (0.8 + 0.35 * n) + Math.min(1, d / 6) * (0.35 + 0.3 * n);
}

function buildEdgeLand(planet, W, H) {
  const M = 140, seg = 140;
  const g = track(new THREE.PlaneGeometry(W + M * 2, H + M * 2, seg, seg));
  g.rotateX(-Math.PI / 2);
  g.translate(W / 2, 0, H / 2);
  const pos = g.attributes.position, colors = [];
  const c = new THREE.Color(), rockC = new THREE.Color(), high = new THREE.Color();
  const snowy = planet.id === 'glacius';
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = edgeHeight(x, z, W, H);
    pos.setY(i, h);
    // Colour: the nearest edge sector's ground, getting rockier (or snowier) as the hills rise.
    const zone = zoneAt(clamp(x, 0, W - 0.01) * PX, clamp(z, 0, H - 0.01) * PX);
    const th = THEMES[zone.theme];
    c.set(th.ground).lerp(tmpColor.set(th.ground2), 0.5 + 0.5 * Math.sin(x * 0.3 + z * 0.27));
    rockC.set(shadeHex(th.ground, -0.35)).lerp(tmpColor.set('#6a645a'), 0.45);
    high.set(snowy ? '#e8eef4' : shadeHex(th.ground, -0.15));
    c.lerp(rockC, clamp((h - 2) / 9, 0, 1) * 0.7);
    c.lerp(high, clamp((h - 5) / 6, 0, 1) * (snowy ? 1 : 0.5));
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const kind = GROUND_KIND[G.zones.find(z => !z.outpost).theme] || 'rock';
  const photo = kind !== 'tile' && groundPhoto(kind);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 });
  if (photo) {
    m.map = track(groundPhotoClone(photo, photo.map, W + M * 2));
    m.normalMap = track(groundPhotoClone(photo, photo.normal, W + M * 2));
  }
  const land = new THREE.Mesh(g, m);
  land.receiveShadow = true;
  R.world.add(land);

  // Trees, bushes and rocks just outside the edge, so the map ends in a natural tree line.
  R.edgeDecor = [];
  const rnd = seededRandom(planet.id.length * 977 + 5);
  const kindsFor = zone => {
    const ks = Object.keys(THEMES[zone.theme].decor || {}).filter(k => DECOR_DEFS[k] && !DECOR_DEFS[k].hazard &&
      (DECOR_DEFS[k].tall || ['rock', 'bush', 'fern', 'crystal', 'ice_crystal', 'scrap_pile', 'cactus', 'tombstone', 'mushroom_small', 'reeds'].includes(k)) && !['antenna', 'neon_lamp', 'tower', 'banner', 'tent', 'wreck'].includes(k));
    return ks.length ? ks : ['rock'];
  };
  const perim = 2 * (W + H), step = 1.6;
  for (let t = 0; t < perim; t += step) {
    // A point on the edge, then pushed outwards.
    let x, z, ox, oz;
    if (t < W) { x = t; z = 0; ox = 0; oz = -1; }
    else if (t < W + H) { x = W; z = t - W; ox = 1; oz = 0; }
    else if (t < 2 * W + H) { x = W - (t - W - H); z = H; ox = 0; oz = 1; }
    else { x = 0; z = H - (t - 2 * W - H); ox = -1; oz = 0; }
    for (let row = 0; row < 3; row++) {
      if (rnd() < 0.25) continue;
      const out = 1.2 + row * 3.2 + rnd() * 2.8, along = (rnd() - 0.5) * step;
      const px = x + ox * out + (oz !== 0 ? along : 0), pz = z + oz * out + (ox !== 0 ? along : 0);
      const zone = zoneAt(clamp(px, 0, W - 0.01) * PX, clamp(pz, 0, H - 0.01) * PX);
      const ks = kindsFor(zone);
      const k = rnd() < 0.3 ? 'rock' : ks[Math.floor(rnd() * ks.length)];
      const size = k === 'rock' ? 1.2 + rnd() * 2.2 : 0.9 + rnd() * 0.7 + row * 0.15;
      R.edgeDecor.push({ x: px * PX, y: pz * PX, h: edgeHeight(px, pz, W, H) - 0.05, kind: k, size, rot: rnd() * TAU, color: '#ffffff' });
    }
  }
}

function buildDecor() {
  applyScenery();
  R.decorHv = SCENERY.version;
  for (const m of R.world.children.filter(o => o.userData.decor)) { R.world.remove(m); m.dispose(); }
  const byKind = {};
  for (const z of G.zones) for (const d of z.decorItems) (byKind[d.kind] = byKind[d.kind] || []).push(d);
  for (const d of R.edgeDecor || []) if (DECOR_DEFS[d.kind]) (byKind[d.kind] = byKind[d.kind] || []).push(d);
  for (const kind in byKind) {
    const def = DECOR_DEFS[kind];
    const items = byKind[kind];
    for (const p of def.parts) {
      if (def.tall || def.shadow !== false) patchOccluder(p.material);
      const im = new THREE.InstancedMesh(p.geometry, p.material, items.length);
      items.forEach((d, i) => {
        dummy.position.set(d.x / PX, d.h || 0, d.y / PX);
        dummy.rotation.set(0, d.rot, 0);
        dummy.scale.setScalar(d.size);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (p.inst) im.setColorAt(i, tmpColor.set(d.color));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = def.shadow !== false && !p.material.isMeshBasicMaterial;
      im.receiveShadow = true;
      im.frustumCulled = false; // instances span the whole planet
      im.userData.decor = true;
      R.world.add(im);
    }
  }
}

function buildNpcs() {
  for (const v of R.npcViews) R.world.remove(v.model);
  R.npcViews = [];
  R.npcHv = HUMANS.version;
  for (const n of NPCS) {
    const z = ZONE_BY_ID[n.zone];
    if (z.planet !== G.planet.id) continue;
    const m = makeHumanoid(Object.assign({ weapon: 'none' }, n.model));
    const p = npcPos(n);
    m.position.set(p.x / PX, 0, p.y / PX);
    m.rotation.y = Math.atan2(z.cx - p.x, z.cy + 200 - p.y);
    R.world.add(m);
    R.npcViews.push({ npc: n, model: m });
  }
}

function buildParticles() {
  const im = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, emissive: 0x333333 }), MAX_PARTICLES);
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
  R.weather.frustumCulled = false;
  R.scene.add(R.weather);
}

// A tall light beam that marks the current objective.
function makeBeacon(color = '#5ff0ff') {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 30;
  g.add(beam);
  g.userData.beam = beam;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.025, 6, 48), mat(color, { basic: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.1;
  g.add(ring);
  g.userData.ring = ring;
  return g;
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

// kind: 'hit', 'big' and 'crit' are damage numbers that pop and arc; 'word' is a large call-out.
function floater(x, y, text, color, h = 2.2, kind = '') {
  const drift = kind && kind !== 'word' ? rand(-1.1, 1.1) : 0;
  R.floaters.push({ x: x / PX, y: h, z: y / PX, vx: drift, text, color, kind, life: 0.9, age: 0 });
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

const KART_CAMERA = { pitch: 0.3, dist: 7.4 };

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
  const p = G.player, c = R.cam;
  const m = G.kart && c.mode !== 'top' ? KART_CAMERA : CAMERA_MODES[c.mode];
  const low = c.mode === 'behind' || c.mode === 'action' || !!G.kart;
  // In behind view and while driving, the camera swings round behind the hero.
  if (c.mode === 'behind' || (G.kart && c.mode !== 'top')) c.yaw = lerpAngle(c.yaw, p.angle, 1 - Math.pow(G.kart ? 0.02 : 0.003, dt));
  else if (c.mode === 'action' && CAMERA_FOLLOW && dt > 0 && !input.dragging) {
    const walking = held('w', 'arrowup') && p.atkT < 0;
    let d = ((p.angle - c.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    const fight = G.combatT > 0 ? 0.35 : 1;
    if (walking && Math.abs(d) > 0.12) c.yaw += clamp(d, -1.2, 1.2) * 1.15 * fight * dt;
  }
  const look = tmpV.set(p.x / PX, c.mode === 'action' ? 1.65 : c.mode === 'behind' ? 1.7 : 1.0, p.y / PX);
  let dist = m.dist * c.zoom, pitch = m.pitch;
  if (G.kart && c.mode !== 'top') {
    // The faster you drive, the lower and closer the camera, looking further down the road; a boost throws it back.
    const v = clamp(G.kart.speed / KART.maxSpeed, 0, 1.5), b = G.kart.boostT > 0 ? 1 : 0;
    R.kartK = (R.kartK || 0) + (b - (R.kartK || 0)) * Math.min(1, (R.realDt || dt) * (b ? 7 : 2.5));
    dist *= 1 - 0.2 * Math.min(1, v) + 0.12 * R.kartK; pitch -= 0.13 * Math.min(1, v);
    look.x += Math.cos(p.angle) * 2.6 * v; look.z += Math.sin(p.angle) * 2.6 * v; look.y = 1.15;
    if (v > 0.75 && dt > 0) R.shake = Math.max(R.shake, 1.2 + v * 1.4 + R.kartK * 3);
  }
  if (c.mode === 'behind') {
    // Over-the-shoulder: aim slightly to the hero's right so they don't hide the view.
    look.x -= Math.sin(p.angle) * 0.7;
    look.z += Math.cos(p.angle) * 0.7;
  } else if (c.mode === 'action' && !G.kart) {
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
  if (R.zoomPunch > 0) { dist *= 1 - R.zoomPunch * 0.14; R.zoomPunch = Math.max(0, R.zoomPunch - R.realDt * 2.2); }
  let flat = Math.cos(pitch) * dist, height = Math.sin(pitch) * dist;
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
  const desired = tmpV2.set(look.x - Math.cos(c.yaw) * flat, look.y + height, look.z - Math.sin(c.yaw) * flat);
  if (low) desired.y = Math.max(desired.y, edgeHeight(desired.x, desired.z, WORLD.width / PX, WORLD.height / PX) + 1.2);
  if (!c.ready) { c.pos.copy(desired); c.look.copy(look); c.ready = true; }
  c.pos.lerp(desired, 1 - Math.pow(0.0008, dt));
  c.look.lerp(look, 1 - Math.pow(0.0004, dt));
  R.camera.position.copy(c.pos);
  const k = R.kick, rd = R.realDt || dt;
  const back = Math.pow(0.0006, rd);
  R.camera.position.x += k.x; R.camera.position.z += k.z;
  k.x *= back; k.z *= back;
  let roll = 0;
  if (R.shake > 0) {
    const t = performance.now() / 1000, a = Math.min(1, R.shake / 22) ** 1.35;
    R.camera.position.x += wobble(t, 1) * a * 0.34;
    R.camera.position.y += wobble(t, 5) * a * 0.3;
    roll = wobble(t, 9) * a * 0.028;
    R.shake = Math.max(0, R.shake - rd * 26);
  }
  R.camera.lookAt(c.look);
  if (roll) R.camera.rotateZ(roll);
  // A small field-of-view kick while dashing makes it feel faster.
  const fov = CAMERA_FOV + (p.dashT > 0 ? 8 : 0) + (G.kart ? Math.max(0, G.kart.speed) / 34 : 0) - (G.focusT > 0 ? 5 : 0);
  if (Math.abs(R.camera.fov - fov) > 0.05) {
    R.camera.fov += (fov - R.camera.fov) * Math.min(1, rd * 10);
    R.camera.updateProjectionMatrix();
  }
}

// ---------- Lighting, sky and weather ----------

const WEATHER_LOOK = {
  snow: ['#ffffff', 0.14], embers: ['#ff8a2a', 0.12], spores: ['#c8a8ff', 0.1], leaves: ['#8ac850', 0.12],
  sand: ['#e8d8a0', 0.08], rain: ['#a8c8ff', 0.07], ash: ['#9a8a8a', 0.1], void: ['#c08aff', 0.11],
};

function updateAtmosphere(dt) {
  const theme = THEMES[(G.currentZone || G.zones[0]).theme];
  const p = G.player;
  const px = p.x / PX, pz = p.y / PX;
  updateLook(dt, px, pz, theme);

  // Weather follows the current sector; fade out before switching type.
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
  const look = WEATHER_LOOK[kind];
  wm.color.set(look[0]);
  wm.size = look[1];
  R.weather.position.set(px, 0, pz);
  const arr = R.weather.geometry.attributes.position.array;
  const t = G.time;
  for (let i = 0; i < arr.length; i += 3) {
    if (kind === 'snow') { arr[i + 1] -= 2.2 * dt; arr[i] += Math.sin(t + i) * 0.4 * dt; }
    else if (kind === 'embers') { arr[i + 1] += 1.6 * dt; arr[i] += Math.sin(t * 2 + i) * 0.6 * dt; }
    else if (kind === 'spores' || kind === 'void') { arr[i + 1] += (kind === 'void' ? 0.5 : 0) * dt + Math.sin(t + i) * 0.3 * dt; arr[i + 2] += Math.cos(t * 0.7 + i) * 0.3 * dt; }
    else if (kind === 'leaves') { arr[i + 1] -= 0.9 * dt; arr[i] += 0.8 * dt; arr[i + 2] += Math.sin(t + i) * 0.5 * dt; }
    else if (kind === 'sand') { arr[i] += 7 * dt; arr[i + 1] += Math.sin(t * 3 + i) * 0.4 * dt; }
    else if (kind === 'rain') { arr[i + 1] -= 14 * dt; arr[i] += 1.5 * dt; }
    else if (kind === 'ash') { arr[i + 1] -= 0.6 * dt; arr[i] += Math.sin(t + i) * 0.7 * dt; }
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
  if (R.weapon) R.weapon.parent.remove(R.weapon);
  if (R.weapon2) R.weapon2.parent.remove(R.weapon2);
  R.weapon = makeWeaponModel(w);
  R.weapon2 = null;
  if (w.cls === 'spear') R.hero.add(R.weapon);
  else if (u.kind === 'human' && isRanged(w)) u.points[0].add(R.weapon);
  else u.hands[0].add(R.weapon);
  if (w.cls === 'daggers') {
    R.weapon2 = makeWeaponModel(w);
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
  CAPE.capeTime.value = G.time;
  const p = G.player, prog = G.prog;
  const key = heroKey(prog.avatar) + HUMANS.version;
  if (R.heroKey !== key) {
    if (R.hero) R.scene.remove(R.hero);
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
  const run = clamp(Math.hypot(p.x - (R.capeX ?? p.x), p.y - (R.capeY ?? p.y)) / PX / Math.max(R.dt, 0.004) / 8, 0, 1);
  if (R.dt > 0) { CAPE.capeRun.value += ((G.title ? 0.22 + 0.1 * Math.sin(G.time * 0.9) : run) - CAPE.capeRun.value) * Math.min(1, R.dt * 5); R.capeX = p.x; R.capeY = p.y; }
  R.hero.position.set(p.x / PX, (p.lift || 0) - Math.min(p.depth * 1.05, 1.75), p.y / PX);
  syncKart(u);
  if (G.kart) { syncHeroExtras(p); return; }
  R.weapon.visible = true;
  if (R.weapon2) R.weapon2.visible = true;
  if (G.landT > 0.3 && G.cine) { R.hero.visible = false; return; } // still aboard
  R.hero.rotation.y = Math.PI / 2 - p.angle;
  if (u.kind === 'human') { syncRealHero(u, w, p); return; }
  u.legs[0].rotation.x = Math.sin(u.phase) * 0.7 * u.moving;
  u.legs[1].rotation.x = -Math.sin(u.phase) * 0.7 * u.moving;
  bendKnees(u, u.phase, u.moving);
  u.body.position.y = Math.abs(Math.sin(u.phase)) * 0.04 * u.moving;
  const t = attackPhase(p, w);
  poseHero(u, w, p, t);
  if (p.depth >= SWIM_DEPTH) {
    // Swimming strokes
    const k = G.time * 5;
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
  const t = attackPhase(p, w);
  const speed = modelSpeed(R.hero, G.time);
  const melee = w.cls === 'blade' || w.cls === 'axe' || w.cls === 'daggers' || w.cls === 'hammer';
  const st = { speed, idle: isRanged(w) ? 'Pistol_Idle_Loop' : w.cls === 'blade' || w.cls === 'daggers' ? 'Sword_Idle' : 'Idle_Loop' };
  if (p.depth >= SWIM_DEPTH) st.clip = speed > 0.4 ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop';
  else if (isRanged(w)) {
    st.upper = p.recoil > 0.05 ? 'Pistol_Shoot' : 'Pistol_Aim_Neutral';
    st.upperT = p.recoil > 0.05 ? (1 - p.recoil) * 0.5 : -1;
  } else if (w.cls === 'spear') {
    if (spearMix(p, speed, R.realDt).ready > 0.5) { st.upper = 'Pistol_Aim_Neutral'; st.upperT = -1; } // see holdSpear in grip.js
  } else if (melee && t >= 0) {
    st.upper = w.cls === 'daggers' ? (p.hand ? 'Punch_Cross' : 'Punch_Jab') : 'Sword_Attack';
    st.upperT = w.cls === 'daggers' ? t * 0.8 : 0.12 + t * 0.62;
  } else if (G.time - (p.hurtAt || -9) < 0.3) { st.upper = 'Hit_Chest'; st.upperT = -1; st.upperW = 0.6; }
  const rolled = (G.time - (p.dashAt ?? -9)) / 0.42;
  if (rolled < 1 && p.atkT < 0) {
    // A real roll, facing the way you go.
    st.clip = 'Roll'; st.clipT = 0.08 + rolled * 0.72; st.upper = null;
    R.hero.rotation.y = Math.PI / 2 - Math.atan2(p.dashY, p.dashX);
  }
  if (p.fin && t >= 0) R.hero.rotation.y += easeIO(clamp((t - 0.1) / 0.75, 0, 1)) * TAU; // the finisher spins
  animateHuman(R.hero, st, G.time);
  if (w.cls === 'spear') holdSpear(R.hero, R.weapon, w, p.fin ? 0.8 : spearExtension(p, w), SPEAR_MIX);
  else holdWeapon(R.hero, R.weapon, w, p, R.realDt);
  if (!isRanged(w) && w.cls !== 'hammer' && t > (p.fin ? 0.12 : w.cls === 'spear' ? 0.05 : 0.22) && R.swingSeen !== p.swingId) {
    R.swingSeen = p.swingId;
    addArc(p, w, p.fin ? 'spin' : w.cls === 'spear' ? 'thrust' : 'arc');
  }
  R.hero.visible = true;
  stepSounds(u, speed, p);
  syncHeroExtras(p);
}

// Seated pose and kart model while driving.
function syncKart(u) {
  const p = G.player, k = G.kart;
  if (!k) {
    if (R.kart) R.kart.visible = false;
    return;
  }
  if (!R.kart) {
    R.kart = makeKartModel(G.prog.avatar.accent && G.prog.avatar.accent !== 'none' ? G.prog.avatar.accent : '#c8402c');
    R.scene.add(R.kart);
  }
  R.kart.visible = true;
  const bob = Math.sin(G.time * 18) * 0.015 * Math.min(1, Math.abs(k.speed) / 300);
  R.kart.position.set(p.x / PX, bob, p.y / PX);
  R.kart.rotation.y = Math.PI / 2 - k.heading;
  R.hero.rotation.y = Math.PI / 2 - k.heading;
  // It leans on its outer wheels, slides its tail out in a drift, squats when it accelerates.
  const st = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0), ez = Math.min(1, R.dt * 9), v = clamp(k.speed / KART.maxSpeed, -1, 1.5), was = k.lv || 0;
  k.lean = (k.lean || 0) + (st * v * (k.drift > 0 ? 0.16 : 0.07) - (k.lean || 0)) * ez;
  k.slip = (k.slip || 0) + ((k.drift > 0 ? st * 0.42 : st * v * 0.08) - (k.slip || 0)) * ez;
  k.squat = (k.squat || 0) + (clamp((k.speed - was) / Math.max(R.dt, 0.005) / 9000, -0.09, 0.09) - (k.squat || 0)) * ez; k.lv = k.speed;
  R.kart.rotation.z = k.lean; R.kart.rotation.x = -k.squat; R.kart.rotation.y -= k.slip; R.hero.rotation.y -= k.slip;
  if (R.dt > 0 && Math.abs(v) > 0.45 && Math.random() < Math.abs(v)) for (const s of [-1, 1]) puff(p.x - Math.cos(k.heading) * 26 - Math.sin(k.heading) * 20 * s, p.y - Math.sin(k.heading) * 26 + Math.cos(k.heading) * 20 * s, (THEMES[(G.currentZone || G.zones[0]).theme] || {}).ground2 || '#a09070', 0.12);
  if (R.dt > 0 && k.drift > 0) for (const s of [-1, 1]) sparks(p.x - Math.cos(k.heading) * 28 - Math.sin(k.heading) * 22 * s, p.y - Math.sin(k.heading) * 28 + Math.cos(k.heading) * 22 * s, k.drift > 1.4 ? '#ff8a2a' : k.drift > 0.7 ? '#7ad8ff' : '#fff0d0', 2, 0.1, -Math.cos(k.heading), -Math.sin(k.heading), 0.8);
  for (const wh of R.kart.userData.wheels) wh.rotation.x = k.wheel;
  for (const f of R.kart.userData.flames) { f.visible = k.boostT > 0; f.scale.setScalar(0.5 + Math.random() * 0.4); }
  R.hero.position.y = 0.12 + bob;
  R.hero.position.x -= Math.cos(k.heading) * 0.15;
  R.hero.position.z -= Math.sin(k.heading) * 0.15;
  if (u.kind === 'human') {
    R.hero.position.y = 0.02 + bob;
    animateHuman(R.hero, { speed: 0, clip: 'Driving_Loop' }, G.time);
    R.weapon.visible = false;
    if (R.weapon2) R.weapon2.visible = false;
    R.hero.visible = true;
    return;
  }
  u.legs[0].rotation.set(-1.5, 0, 0.12);
  u.legs[1].rotation.set(-1.5, 0, -0.12);
  u.knees[0].rotation.x = 1.3;
  u.knees[1].rotation.x = 1.3;
  u.arms[0].rotation.set(-1.0, 0, 0.15);
  u.arms[1].rotation.set(-1.0, 0, -0.15);
  u.elbows[0].rotation.x = -0.5;
  u.elbows[1].rotation.x = -0.5;
  u.body.position.y = 0;
  R.weapon.visible = false;
  if (R.weapon2) R.weapon2.visible = false;
  R.hero.visible = true;
}

// Shield bubble, Star Power colours, ARIA.
function syncHeroExtras(p) {
  if (!R.shield) {
    R.shield = new THREE.Mesh(sphere(1.25, 20, 14), new THREE.MeshBasicMaterial({ color: '#5ff0ff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    R.scene.add(R.shield);
  }
  R.shield.visible = G.shieldT > 0;
  if (R.shield.visible) {
    R.shield.position.set(p.x / PX, 1.0, p.y / PX);
    R.shield.material.opacity = 0.18 + Math.sin(G.time * 12) * 0.06 + (G.shieldT < 1 ? Math.sin(G.time * 30) * 0.1 : 0);
  }
  // Star Power: the hero flickers through rainbow colours.
  if (!R.starMat) R.starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const star = bonusActive('star');
  if (star) R.starMat.color.setHSL((G.time * 2) % 1, 1, 0.6);
  const starOn = star && Math.floor(G.time * 12) % 2 === 0;
  if (!!R.hero.userData.starOn !== starOn) {
    R.hero.userData.starOn = starOn;
    R.hero.traverse(o => {
      if (!o.isMesh) return;
      if (starOn) { o.userData.baseMat = o.userData.baseMat || o.material; o.material = R.starMat; }
      else if (o.userData.baseMat) o.material = o.userData.baseMat;
    });
  }

  // ARIA floats beside the hero once found.
  if (storyFlag('aria')) {
    if (!R.aria) { R.aria = makeAria(); R.scene.add(R.aria); }
    const a = p.angle + 2.3;
    const tx = p.x / PX + Math.cos(a) * 0.9, tz = p.y / PX + Math.sin(a) * 0.9;
    R.aria.position.x += (tx - R.aria.position.x) * 0.08;
    R.aria.position.z += (tz - R.aria.position.z) * 0.08;
    R.aria.position.y = 2.3 + Math.sin(G.time * 2) * 0.12;
    R.aria.userData.ring.rotation.x = G.time * 2;
    R.aria.userData.ring.rotation.y = G.time * 1.3;
    R.aria.visible = true;
  } else if (R.aria) R.aria.visible = false;
}

// Footsteps follow the walk cycle of the mocap clip.
function stepSounds(u, speed, p) {
  const a = u.anim;
  if (speed < 0.8 || !a || !a.base || p.depth > 0.1 || G.title) return;
  const half = Math.floor((a.t / a.base.duration) * 2);
  if (half !== u.stepHalf) { u.stepHalf = half; sfx('step', Math.min(1, speed / 5)); if (speed > 4) puff(p.x, p.y, '#c8bca4', 0.05); }
}

function syncEntities() {
  const seen = new Set();
  const t = G.time;
  for (const e of G.enemies) {
    let v = R.views.get(e);
    if (v && v.userData.hv !== HUMANS.version && e.type.model.kind === 'humanoid' && v.userData.kind !== 'sculpt') { R.scene.remove(v); freeView(v); v = null; }
    if (!v) {
      v = makeEnemyModel(e.type);
      rimLight(v, e);
      v.userData.hv = HUMANS.version;
      v.userData.seed = e.seed;
      v.userData.baseScale = e.type.model.size || 1;
      R.views.set(e, v);
      R.scene.add(v);
    }
    seen.add(e);
    stepPhase(v, e.x, e.y);
    v.position.set(e.x / PX, e.type.fly || -Math.min((e.depth || 0) * 1.0, 1.6), e.y / PX);
    v.rotation.y = Math.PI / 2 - e.face;
    v.scale.setScalar(e.spawnT > 0 ? Math.max(0.01, 1 - e.spawnT / (e.storyBoss ? 1.2 : 0.5)) : 1);
    if (e.dropT && e.spawnT > -0.1 && !e.landed) dropIn(e, v); else v.visible = true;
    if (e.type.rooted) {
      // The wyrm stands in the ground: it sinks and rises instead of shrinking, in a spray of sand.
      const want = e.spawnT > 0 ? Math.min(1, e.spawnT / 0.7) : e.buried > 0 ? 1 : 0;
      e.sink = (e.sink ?? want) + (want - (e.sink ?? want)) * Math.min(1, R.dt * (want ? 7 : 13));
      v.scale.setScalar(1); v.position.y = -e.sink * v.userData.height * 1.25;
      if (R.dt > 0 && Math.random() < 0.5) burst(e.x + rand(-34, 34), e.y + rand(-34, 34), '#d0a868', e.sink > 0.05 && e.sink < 0.95 ? 5 : 1, 0.15);
    }
    poseEnemy(e, v);
    if (timeFrozen()) { /* everything stands still */ }
    else if (v.userData.kind === 'human') animatePerson(v, Math.max(0, e.atkAnim / 0.25), t, { hurt: e.hurtT > 0 || e.stagT > 0, wind: e.windT > 0 ? 1 - e.windT / e.windMax : 0, swim: (e.depth || 0) >= SWIM_DEPTH });
    else if (v.userData.kind === 'sculpt') {
      v.userData.aim = e.type.ranged ? clamp((0.75 - e.shootT) / 0.5, 0, 1) : 0;
      animateSculpt(v, Math.max(0, e.atkAnim / 0.25), t);
      if (v.userData.bow) { v.updateMatrixWorld(true); drawBow(v.userData); }
    } else animateModel(v, Math.max(0, e.atkAnim / 0.25), t);
    setFlash(v, e.hurtT > 0);
    if (e.disarmed && v.userData.weaponHand) v.userData.weaponHand.visible = false;
    else if (e.disarmed && v.userData.hands && v.userData.hands[0] && v.userData.hands[0].visible) (v.userData.hands[0].visible = false, v.userData.held && (v.userData.held.visible = false));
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
      v = makeProjectileModel(pr.kind, pr.color);
      R.views.set(pr, v);
      R.scene.add(v);
    }
    seen.add(pr);
    v.position.set(pr.x / PX, pr.h || 1.2, pr.y / PX);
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
    v.position.set(s.x / PX, 1.3, s.y / PX);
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
  for (const b of G.boxes) {
    let v = R.views.get(b);
    if (!v) { v = makeItemBox(); R.views.set(b, v); R.scene.add(v); }
    seen.add(b);
    v.visible = b.active;
    v.position.set(b.x / PX, 1.0 + Math.sin(t * 2.5 + b.seed) * 0.15, b.y / PX);
    v.userData.cube.rotation.set(t * 0.7 + b.seed, t * 1.1, 0.3);
  }
  for (const sh of G.shells) {
    let v = R.views.get(sh);
    if (!v) { v = makeShellModel(sh.color); R.views.set(sh, v); R.scene.add(v); }
    seen.add(sh);
    v.position.set(sh.x / PX, 0.1, sh.y / PX);
    v.rotation.y = sh.spin;
  }
  for (const [ent, v] of R.views) {
    if (seen.has(ent)) continue;
    R.views.delete(ent);
    // People who die fall down and stay a moment before sinking away.
    if (v.userData.kind === 'human' && ent.hp !== undefined && ent.hp <= 0 && R.corpses.length < 12) {
      setFlash(v, false);
      R.corpses.push({ v, t: 0, vx: (ent.killX || 0) * 5, vz: (ent.killY || 0) * 5 });
    } else if (v.userData.kind === 'sculpt' && ent.hp <= 0 && v.visible && !ent.quietDeath && !BREAKS.has(v.userData.sc.def.hide) && (R.fading = R.fading || []).length < 14) {
      setFlash(v, false);
      R.fading.push({ v, t: 0, vx: (ent.killX || 0) * 5, vz: (ent.killY || 0) * 5, fly: v.position.y, side: Math.random() < 0.5 ? -1 : 1, big: ent.type.boss ? 1.8 : 1 });
    } else {
      if (ent.type && ent.hp <= 0 && v.visible) shatter(v, ent);
      R.scene.remove(v);
      if (ent.type) freeView(v);
    }
  }
  for (let i = R.corpses.length - 1; i >= 0; i--) {
    const c = R.corpses[i];
    c.t += R.dt;
    c.v.rotation.x = c.v.rotation.z = 0;
    c.v.position.x += c.vx * R.dt; c.v.position.z += c.vz * R.dt;
    c.vx *= Math.pow(0.02, R.dt); c.vz *= Math.pow(0.02, R.dt);
    animatePerson(c.v, 0, t, { dead: true, speed: 0 });
    if (c.t > 2.2) c.v.position.y -= R.dt * 0.5;
    if (c.t > 4) { R.scene.remove(c.v); freeView(c.v); R.corpses.splice(i, 1); }
  }

  // Living things topple, then burn away from the top down.
  for (let i = (R.fading || []).length - 1; i >= 0; i--) {
    const c = R.fading[i], v = c.v, k = clamp(c.t / (0.34 * c.big), 0, 1);
    c.t += R.dt;
    v.position.x += c.vx * R.dt; v.position.z += c.vz * R.dt; c.vx *= Math.pow(0.02, R.dt); c.vz *= Math.pow(0.02, R.dt);
    v.position.y = c.fly * (1 - k * k) + 0.12 * k; v.rotation.x = -0.35 * k; v.rotation.z = c.side * k * k * 1.35;
    const d = clamp((c.t - 0.3 * c.big) / (0.95 * c.big), 0, 1);
    v.userData.rim.dis.value = d * 1.25; v.userData.rim.rimK.value = 0.3;
    if (d > 0) v.userData.skin.castShadow = d < 0.5;
    if (d > 0 && d < 0.9 && R.dt > 0) sparks(v.position.x * PX + rand(-22, 22) * c.big, v.position.z * PX + rand(-22, 22) * c.big, '#ff8a3a', 1, 0.3, 0, 0, 0.35);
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

function makePickupModel(pk) {
  const g = new THREE.Group();
  if (pk.kind === 'coin') {
    const c = mesh(cyl(0.16, 0.16, 0.05, 6), neon('#ffd54a'), 0, 0, 0, g);
    c.rotation.x = Math.PI / 2;
    glow('#ffd54a', 0.5, 0, 0, 0, g, 0.5);
  } else if (pk.kind === 'potion') {
    mesh(box(0.3, 0.22, 0.2), mat('#eeeeee'), 0, 0, 0, g);
    mesh(box(0.08, 0.16, 0.21), neon('#ff3a3a'), 0, 0, 0, g);
    mesh(box(0.16, 0.06, 0.21), neon('#ff3a3a'), 0, 0, 0, g);
  } else if (pk.kind === 'quest') {
    mesh(new THREE.OctahedronGeometry(0.22), neon('#5ff0ff'), 0, 0.1, 0, g);
    glow('#5ff0ff', 1.4, 0, 0.1, 0, g, 0.8);
  } else {
    const grab = pk.kind === 'grab';
    const w = grab ? pk.grab.w : WEAPONS[pk.weapon];
    const s = makeWeaponModel(w);
    if (w.cls === 'spear') { s.rotation.x = -0.4; s.position.set(0, 0.4, 0.8); }
    else { s.rotation.z = Math.PI / 2; s.position.set(0.4, 0.3, 0); }
    g.add(s);
    const col = grab ? '#ffb040' : '#7fe0ff';
    const ring = new THREE.Mesh(geo('ring', () => new THREE.TorusGeometry(0.6, 0.05, 6, 24)), mat(col, { basic: true }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.3;
    g.add(ring);
    glow(col, 1.6, 0, 0, 0, g, 0.4);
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
    mesh(box(0.06, 0.06, kind === 'lightarrow' ? 0.9 : 0.55), neon(kind === 'bolt' || kind === 'lightarrow' ? '#ffffff' : color), 0, 0, 0, g).castShadow = false;
    glow(color, 0.7, 0, 0, 0, g, 0.9);
  } else {
    mesh(sphere(0.18, 10, 8), neon(color), 0, 0, 0, g).castShadow = false;
    glow(color, 1.1, 0, 0, 0, g, 0.85);
  }
  return g;
}

// Terminals, the ship and quest pylons; rebuilt only when their state changes.
function syncOutposts() {
  const prog = G.prog;
  for (const z of G.zones) {
    const owned = !!prog.owned[z.id];
    const key = String(owned);
    const s = R.terminals[z.id];
    if (!s || s.key !== key) {
      if (s) R.world.remove(s.group);
      const group = makeTerminal(owned, z.outpost ? '#5ff0ff' : '#ffd54a');
      group.position.set(z.cx / PX, 0, z.cy / PX);
      R.world.add(group);
      R.terminals[z.id] = { group, key };
    }
    R.terminals[z.id].group.userData.holo.rotation.y = G.time * 1.2;
    R.terminals[z.id].group.userData.holo.position.y = 2.9 + Math.sin(G.time * 2 + z.col) * 0.1;
    const m = R.borders[z.id];
    const raided = G.raid && G.raid.zone === z;
    if (raided) { m.color.set(Math.sin(G.time * 8) > 0 ? '#ff2a2a' : '#5a0000'); m.opacity = 0.95; }
    else if (owned) { m.color.set('#ffd9a0'); m.opacity = 0.16; }
    else { m.color.set('#ff7a5a'); m.opacity = 0.14; }
  }

  if (!R.garage) {
    R.garage = makeGarage();
    R.garageKart = makeKartModel('#c8402c');
    R.garage.add(R.garageKart);
    R.world.add(R.garage);
    const gp = garagePos();
    R.garage.position.set(gp.x / PX, 0, gp.y / PX);
    R.garage.rotation.y = 0.75;
  }
  R.garageKart.visible = !(G.kart && G.kart.garage);
  const repaired = storyFlag('ship');
  const shipKey = String(repaired);
  if (R.shipKey !== shipKey) {
    if (R.ship) R.world.remove(R.ship);
    R.ship = makeShipModel(repaired);
    const sp = shipPos();
    R.ship.position.set(sp.x / PX, 0, sp.y / PX);
    R.ship.rotation.y = -0.6;
    R.world.add(R.ship);
    R.shipKey = shipKey;
  }
  if (repaired) {
    // Coming in to land: down on its engines, dust rolling away.
    if (G.landT > 0) {
      G.landT -= R.dt; const k = clamp(G.landT / 4.6, 0, 1), sp = shipPos();
      R.shipFall = k * k * 26; R.ship.rotation.y = -0.6 + k * k * 1.6;
      if (k < 0.45 && R.dt > 0) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU; puff(sp.x + Math.cos(a) * rand(60, 170), sp.y + Math.sin(a) * rand(60, 170), '#cfc4b0', 0.3); }
      if (G.landT <= 0) { sfx('thump'); shakeCamera(8); }
    } else R.shipFall = 0;
    R.ship.userData.ship.position.y = 1.2 + R.shipFall + Math.sin(G.time * 1.5) * 0.08;
    R.ship.userData.ship.rotation.x = -(R.shipFall || 0) * 0.008;
  }
  else if (Math.random() < 0.15) { const sp = shipPos(); puff(sp.x + rand(-30, 30), sp.y + rand(-30, 30), '#555555', 1.5); }

  const pts = activationPoints();
  const pkey = pts.map(p => `${p.i}${p.done}`).join(',') + (pts[0] ? pts[0].what : '');
  if (R.pylonKey !== pkey) {
    if (R.pylons) R.world.remove(R.pylons);
    R.pylons = new THREE.Group();
    for (const pt of pts) {
      const m = makePylon(pt.what, pt.done);
      m.position.set(pt.x / PX, 0, pt.y / PX);
      R.pylons.add(m);
    }
    R.world.add(R.pylons);
    R.pylonKey = pkey;
  }
  if (R.pylons) for (const m of R.pylons.children) m.userData.crystal.rotation.y = G.time * 1.5;

  // NPCs idle-breathe and turn towards the hero when close; the one you talk to gestures.
  if (R.npcHv !== HUMANS.version) buildNpcs();
  if (R.decorHv !== SCENERY.version) buildDecor();
  const talking = G.dialogue && G.dialogue.lines ? (G.dialogue.lines[G.dialogue.i] || [])[0] : null;
  for (const { npc, model } of R.npcViews) {
    model.visible = !G.prologue; // everyone takes cover during the raid
    const np = npcPos(npc);
    const d = dist(np.x, np.y, G.player.x, G.player.y);
    if (d < 260) model.rotation.y = lerpAngle(model.rotation.y, Math.atan2(G.player.x - np.x, G.player.y - np.y), 0.1);
    if (model.userData.kind === 'human') animatePerson(model, 0, G.time, { speed: 0, idle: talking === npc.id && d < 400 ? 'Idle_Talking_Loop' : 'Idle_Loop' });
    else model.userData.body.position.y = Math.sin(G.time * 2 + np.x) * 0.02;
  }

  // Quest beacon
  const target = questTarget();
  R.beacon.visible = !!target && !G.prologue && !G.title && !G.cine;
  if (target) {
    R.beacon.userData.beam.visible = dist(target.x, target.y, G.player.x, G.player.y) > 220; // no pillar in your face
    R.beacon.position.set(target.x / PX, 0, target.y / PX);
    R.beacon.userData.ring.scale.setScalar(1 + Math.sin(G.time * 4) * 0.15);
  }
  const way = waypointTarget();
  R.wayBeacon.visible = !!way;
  if (way) {
    R.wayBeacon.position.set(way.x / PX, 0, way.y / PX);
    R.wayBeacon.userData.ring.scale.setScalar(1 + Math.sin(G.time * 4 + 1) * 0.15);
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

  for (const f of R.floaters) {
    f.age += dt; f.life -= dt;
    if (f.kind && f.kind !== 'word') { f.x += f.vx * dt; f.y += (2.6 - f.age * 5.5) * dt; } else f.y += dt;
  }
  R.floaters = R.floaters.filter(f => f.life > 0);

  // Shockwave rings, muzzle flashes, slashes and beams live in R.fx.
  R.fx.clear();
  for (const r of R.rings) {
    r.life -= dt;
    r.r += (r.max - r.r) * Math.min(1, dt * 14);
    const m = new THREE.Mesh(geo('fx-ring', () => new THREE.RingGeometry(0.85, 1, 40)), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: Math.max(0, r.life * 2), side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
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
    R.fx.add(glow(f.color, f.big ? 5 : f.size || 1.3, f.x / PX, f.h || (f.big ? 1 : 1.3), f.y / PX, null, 0.9));
  }
  R.flashes = R.flashes.filter(f => f.life > 0);
  for (const b of G.beams) {
    const len = dist(b.x1, b.y1, b.x2, b.y2) / PX;
    const m = new THREE.Mesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: b.life / b.max, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.scale.set(0.12 * (b.life / b.max) + 0.03, 0.12 * (b.life / b.max) + 0.03, len);
    m.position.set((b.x1 + b.x2) / 2 / PX, 1.3, (b.y1 + b.y2) / 2 / PX);
    m.rotation.y = Math.atan2(b.x2 - b.x1, b.y2 - b.y1);
    R.fx.add(m);
  }
}

// ---------- 2D overlay ----------

function project(x, y, z) {
  tmpV.set(x, y, z).project(R.camera);
  if (tmpV.z > 1 || tmpV.z < -1) return null;
  return { x: (tmpV.x + 1) / 2 * window.innerWidth, y: (1 - tmpV.y) / 2 * window.innerHeight };
}

function overlayText(c, text, x, y, color, size = 13, display = false) {
  c.font = display ? `italic 700 ${size}px 'Barlow Condensed', sans-serif` : `600 ${size + 2}px 'Barlow Condensed', system-ui, sans-serif`;
  c.lineWidth = display ? 4 : 3;
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(4,8,16,0.62)';
  c.fillStyle = color;
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
}

// An arrow at the edge of the screen pointing to an off-screen objective.
function drawEdgeArrow(c, x, y, z, label, color = '#5ff0ff') {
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
  const sx = (nx / m + 1) / 2 * W, sy = (1 - ny / m) / 2 * H;
  c.save();
  c.translate(sx, sy);
  c.rotate(a);
  c.fillStyle = color;
  c.shadowColor = color;
  c.shadowBlur = 12;
  c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.closePath(); c.fill();
  c.restore();
  overlayText(c, label, clamp(sx, 70, W - 70), clamp(sy + (sy > H / 2 ? -22 : 30), 20, H - 10), color, 12);
  return true;
}

function renderOverlay() {
  const c = R.octx;
  c.clearRect(0, 0, window.innerWidth, window.innerHeight);
  c.textAlign = 'center';
  if (G.cine) return;
  const camPos = R.camera.position;
  const near = (x, z, d) => Math.hypot(x - camPos.x, z - camPos.z) < d;
  const p = G.player;

  for (const z of G.zones) {
    const x = z.cx / PX, zz = z.cy / PX;
    if (G.prologue || Math.hypot(x - p.x / PX, zz - p.y / PX) > 13) continue;
    const s = project(x, 4.0, zz);
    if (!s) continue;
    const owned = G.prog.owned[z.id];
    overlayText(c, owned ? z.shop.name : `${z.shop.name} · locked`, s.x, s.y, owned ? '#ffffff' : '#ffb0a8', 16);
  }

  for (const { npc, model } of R.npcViews) {
    const np = npcPos(npc);
    if (G.prologue || !near(np.x / PX, np.y / PX, 40)) continue;
    const s = project(np.x / PX, model.userData.height + 0.3, np.y / PX);
    if (!s) continue;
    const ch = CHARACTERS[npc.id];
    if (near(np.x / PX, np.y / PX, 20)) overlayText(c, ch.name, s.x, s.y, '#ffffff', 16);
    const mk = npcMarker(npc.id);
    if (mk) overlayText(c, mk, s.x, s.y - 18 + Math.sin(G.time * 4) * 3, mk === '!' ? '#ffd54a' : '#aaaaaa', 22);
  }

  for (const e of G.enemies) {
    const v = R.views.get(e);
    if (!v || !near(e.x / PX, e.y / PX, 40)) continue;
    const top = (e.type.fly || 0) + v.userData.height + 0.25;
    const s = project(e.x / PX, top, e.y / PX);
    if (!s) continue;
    let y = s.y;
    if (e.hp < e.maxHp && !e.storyBoss) {
      const bw = 34;
      c.fillStyle = 'rgba(0,0,0,0.6)';
      c.fillRect(s.x - bw / 2, y - 4, bw, 5);
      c.fillStyle = e.night ? '#b04aff' : '#ff4a5a';
      c.fillRect(s.x - bw / 2, y - 4, bw * Math.max(0, e.hp / e.maxHp), 5);
      y -= 8;
    }
    if (e.label && !e.storyBoss) { overlayText(c, e.label, s.x, y, e.labelColor || '#ffffff', 12); y -= 15; }
    if (e.carryGold) overlayText(c, `${e.carryGold}`, s.x, y, '#ffd54a', 13);
    if (e.carryWeapon) overlayText(c, `${WEAPONS[e.carryWeapon].name}`, s.x, y, '#c08aff', 13);
  }

  // Grab hint over an armed enemy within reach
  let gt = !G.kart && !G.prologue && grabTarget();
  if (gt && grabChance(gt) < 0.6) gt = null;
  if (gt) {
    const v = R.views.get(gt);
    const s = v && project(gt.x / PX, (v.userData.height || 2) + 0.75, gt.y / PX);
    const sure = grabChance(gt) >= 1;
    if (s) overlayText(c, `${K('g')} · take its weapon`, s.x, s.y, sure ? '#7dff4a' : '#ffd27a', 13);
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

  // Objective marker: label on the beacon, or an arrow at the screen edge.
  const target = G.prologue ? null : questTarget();
  if (target) {
    const x = target.x / PX, z = target.y / PX;
    const meters = Math.round(dist(p.x, p.y, target.x, target.y) / PX);
    if (!drawEdgeArrow(c, x, 1.5, z, `${target.label} · ${meters} m`)) {
      const s = project(x, 3.2, z);
      if (s && meters > 8) overlayText(c, `${target.label} · ${meters} m`, s.x, s.y, '#ffd98a', 17);
    }
  }

  const way = waypointTarget();
  if (way) {
    const x = way.x / PX, z = way.y / PX;
    const meters = Math.round(dist(p.x, p.y, way.x, way.y) / PX);
    if (!drawEdgeArrow(c, x, 1.5, z, `${way.label} · ${meters} m`, '#ffd54a')) {
      const s = project(x, 4.6, z);
      if (s) overlayText(c, `${way.label} · ${meters} m`, s.x, s.y, '#ffd54a', 13);
    }
  }

  for (const f of R.floaters) {
    const fs = project(f.x, f.y, f.z);
    if (!fs) continue;
    c.globalAlpha = Math.min(1, f.life * 2);
    const pop = f.kind ? 1 + Math.max(0, 0.16 - f.age) * (f.kind === 'crit' ? 7 : 4) : 1;
    const size = { crit: 34, big: 27, hit: 20, word: 30 }[f.kind] || 16;
    overlayText(c, f.text, fs.x, fs.y, f.color, Math.round(size * pop), !!f.kind);
  }
  c.globalAlpha = 1;
  drawCrosshair(c);
}

// ---------- Frame ----------

function render3d(dt) {
  R.dt = dt;
  document.body.classList.toggle('time-frozen', G.running && timeFrozen());
  syncHero();
  syncEntities();
  syncOutposts();
  updateCamera(dt);
  R.camera.updateMatrixWorld();
  updateOccluder();
  updateAimPoint();
  updateAtmosphere(dt);
  dimWorld(dt);
  updateEffects(dt);
  syncTells();
  updateFeelGfx(dt);
  updateGfx(dt);
  renderScene();
  renderOverlay();
}
