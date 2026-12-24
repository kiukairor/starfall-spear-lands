// Photo-scanned scenery from Poly Haven (CC0): rocks, barrels and crates are real 3D scans, and the ground
// uses photos with relief (normal maps). Everything comes from assets/world.js; until it is decoded (or if it
// is missing) the sculpted versions from models.js are used.

const SCENERY = { ready: false, version: 0, ground: {} };

// Metres covered by one copy of each ground photo.
const GROUND_PHOTO = { grass: 7, mud: 4, sand: 8, rock: 6, snow: 5 };

// Scanned models replacing scenery parts: [asset, { w: width, h: height, x, y, z, ry }] in metres, the same
// footprint as the sculpted versions so collisions don't change. keep: sculpted parts to keep (neon trims).
const SCENERY_MODELS = {
  rock: { tint: '#b9b0a2', parts: [['moon_rock_03', { w: 1.3, h: 0.8 }], ['moon_rock_02', { w: 0.65, h: 0.45, x: 0.52, z: 0.25, ry: 1.2 }]] },
  barrel: { parts: [['Barrel_01', { w: 0.62, h: 0.8 }]] },
  crate: { parts: [['old_military_crate', { w: 0.85, h: 0.7, ry: 0.3 }]] },
  fern: { parts: [['fern_02', { w: 0.95, h: 0.5 }]], shadow: false },
  hex_crate: { parts: [['old_military_crate', { w: 0.9, h: 0.68 }], ['old_military_crate', { w: 0.7, h: 0.55, x: 0.12, y: 0.6, ry: 0.7 }]] },
};

// Give a texture a new picture of a different size: the GPU copy must be dropped and made again.
function swapImage(tex, image) {
  tex.userData.reloading = true;
  tex.dispose();
  tex.userData.reloading = false;
  tex.image = image;
  tex.needsUpdate = true;
}

const imageFromAsset = key => new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(lightImage(img));
  img.onerror = () => resolve(null);
  img.src = `data:image/${SF_ASSETS[key].startsWith('UklGR') ? 'webp' : 'jpeg'};base64,` + SF_ASSETS[key];
});

// A tiny stand-in image until the photo is decoded: neutral grey, or a flat normal.
function flatImage(r, g, b) {
  const c = document.createElement('canvas');
  c.width = c.height = 4;
  const x = c.getContext('2d');
  x.fillStyle = `rgb(${r},${g},${b})`;
  x.fillRect(0, 0, 4, 4);
  return c;
}

// The photo turned mostly grey (keeping a little of its own colour) with its brightness around "mean",
// so each sector's or material's own colours tint it.
function greyDetail(img, mean0 = 210, chroma = 0.3, contrast = 1.35) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  const data = x.getImageData(0, 0, c.width, c.height), d = data.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  const mean = sum / (d.length / 4);
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    const v = clamp(mean0 + (l - mean) * contrast, 40, 255), k = v / Math.max(1, l);
    for (let j = 0; j < 3; j++) d[i + j] = clamp(v + (d[i + j] * k - v) * chroma, 0, 255);
  }
  x.putImageData(data, 0, 0);
  return c;
}

// Ground photo for a kind of ground: { map, normal, metres, users }, or null if there is none.
// Materials get clones (each with its own repeat); "users" lets the decoded photo update all of them.
function groundPhoto(kind) {
  if (!window.SF_ASSETS || !SF_ASSETS['ground_' + kind + '_diff']) return null;
  if (SCENERY.ground[kind]) return SCENERY.ground[kind];
  const map = new THREE.Texture(flatImage(210, 210, 210)), normal = new THREE.Texture(flatImage(128, 128, 255));
  for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
  map.encoding = THREE.sRGBEncoding;
  const g = { map, normal, metres: GROUND_PHOTO[kind] || 6, users: [] };
  const refresh = base => { for (const t of g.users) if (t.source === base.source) swapImage(t, base.image); };
  imageFromAsset('ground_' + kind + '_diff').then(img => { if (img) { swapImage(map, greyDetail(img, 210, 0.35)); refresh(map); } });
  imageFromAsset('ground_' + kind + '_nor').then(img => { if (img) { swapImage(normal, img); refresh(normal); } });
  SCENERY.ground[kind] = g;
  return g;
}

function groundPhotoClone(g, tex, metres) {
  const t = tex.clone();
  t.repeat.set(metres / g.metres, metres / g.metres);
  t.anisotropy = Math.min(8, R.renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  g.users.push(t);
  t.addEventListener('dispose', () => { if (!t.userData.reloading) g.users = g.users.filter(u => u !== t); });
  return t;
}

// Photo stone, bark and metal for the sculpted scenery and props (models.js asks for them through
// surfaceTexture / surfaceNormal): the canvas pictures are replaced by photos once decoded.
const SURFACE_NOR = {};
function surfaceNormal(kind) {
  if (!window.SF_ASSETS || !SF_ASSETS['surf_' + kind + '_nor']) return null;
  if (SURFACE_NOR[kind]) return SURFACE_NOR[kind];
  const t = new THREE.Texture(flatImage(128, 128, 255));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  SURFACE_NOR[kind] = t;
  imageFromAsset('surf_' + kind + '_nor').then(img => { if (img) swapImage(t, img); });
  imageFromAsset('surf_' + kind + '_diff').then(img => {
    if (!img) return;
    const tex = surfaceTexture(kind);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    swapImage(tex, greyDetail(img, 218, 0.2, 1.2));
  });
  return t;
}

// One scanned model as a scenery part: geometry fitted to the footprint, and its own photo materials.
function scanPart(gltf, fit) {
  let src = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
  if (!src) return null;
  const g = src.geometry.clone();
  g.applyMatrix4(src.matrixWorld);
  g.computeBoundingBox();
  const b = g.boundingBox, size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
  g.translate(-mid.x, -b.min.y, -mid.z);
  const sxz = fit.w / Math.max(size.x, size.z), sy = fit.h / size.y;
  g.scale(sxz, sy, sxz);
  g.translate(0, -fit.h * 0.06, 0); // sit a little into the ground
  if (fit.ry) g.rotateY(fit.ry);
  g.translate(fit.x || 0, fit.y || 0, fit.z || 0);
  const m = src.material.clone();
  m.envMapIntensity = 0.7;
  if (m.transparent || m.alphaTest > 0 || (m.map && m.map.format === THREE.RGBAFormat && /fern/.test(m.name))) { m.transparent = false; m.alphaTest = 0.5; m.side = THREE.DoubleSide; }
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].anisotropy = 4;
  return { geometry: g, material: m, inst: false, shade: 'none' };
}

async function loadScenery() {
  if (!window.SF_ASSETS || !THREE.GLTFLoader) return;
  try {
    const parsed = {};
    for (const def of Object.values(SCENERY_MODELS)) for (const [key] of def.parts) {
      if (!parsed[key] && SF_ASSETS[key]) parsed[key] = await parseGlb(key);
    }
    SCENERY.parts = {};
    for (const [kind, def] of Object.entries(SCENERY_MODELS)) {
      const parts = def.parts.map(([key, fit]) => parsed[key] && scanPart(parsed[key], fit)).filter(Boolean);
      if (def.tint) for (const p of parts) p.material.color.set(def.tint);
      if (parts.length === def.parts.length) SCENERY.parts[kind] = { parts, keep: def.keep || [], shadow: def.shadow };
    }
    SCENERY.ready = true;
    SCENERY.version++;
    await loadWorldTrees(); SCENERY.version++;
    await loadIceWave(); await loadTowers(); await loadTemple(); await loadVoidGate(); lateLand(); await loadKeshModels();
  } catch (err) {
    console.warn('Scanned scenery could not be loaded, using the sculpted one.', err);
  }
}

// Swap the sculpted parts for the scans in the scenery table (called before building a planet's scenery).
function applyScenery() {
  if (!SCENERY.ready || !DECOR_DEFS) return;
  for (const [kind, s] of Object.entries(SCENERY.parts)) {
    const def = DECOR_DEFS[kind];
    if (!def || def.scanned) continue;
    def.parts = [...s.parts, ...s.keep.map(i => def.parts[i]).filter(Boolean)];
    if (s.shadow !== undefined) def.shadow = s.shadow;
    def.scanned = true;
  }
  const own = SCENERY.parts.rock, t = ROCK_TINT[G.planet && G.planet.id] || ROCK_TINT.haven;
  if (own) for (const p of own.parts) p.material.color.setRGB(t[0], t[1], t[2]);
  // The laboratory and the town of Glacius were built white: the same barriers, crates and masts, in enamel instead of old iron.
  const pale = G.planet && G.planet.id === 'glacius', enamel = new THREE.Color('#e4eaee');
  for (const kind in DECOR_DEFS) for (const part of DECOR_DEFS[kind].parts) {
    const m = part.material, u = m && m.userData; if (!u || !u.painted) continue;
    const c = u.own || (u.own = m.color.clone()), h = {}; c.getHSL(h); m.color.copy(c); if (pale) m.color.lerp(enamel, h.s > 0.35 ? 0.12 : h.l < 0.16 ? 0.45 : 0.86);
  }
}
const ROCK_TINT = { // the photographed boulders are brown: this brings them to the stone of the cliffs beside them
  haven: [0.46, 0.45, 0.42], glacius: [0.30, 0.36, 0.46], verdant: [0.52, 0.60, 0.42], kesh: [0.62, 0.44, 0.30], nocturne: [0.42, 0.41, 0.39], pyra: [0.44, 0.35, 0.33],
};

loadScenery().finally(() => { SCENERY.done = true; });
