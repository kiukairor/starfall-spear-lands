// Verdant: an old forest at night, in a storm, and something black that eats its colour. Five guardians carry five colours, and each of
// them has to be won in a way of its own, understood by watching:
//   the Night Panther (crouch and keep still) · the Drum Elders (answer their drums, js/drum.js) · the dying hive (a blue lily from the
//   bottom of the lake) · the Silent Ones (find the three that still have a heartbeat) · the moss-back (climb it, pull the thorns of ink)
// Whoever is won walks behind you (js/line.js). Then the pot, the Queen and the cure: js/greenend.js. The flower that catches the
// Lumen: js/flower.js. The storm: js/storm.js. What there is for the curious: js/greenmore.js.
// All of it lives in the save (chapterOf('verdant')): any order works, and a game that is long past this world still gets everything.

const GREEN_SAYS = {
  V10: ['aria', 'Eyes, in the ferns. Get down and keep still. It is deciding.', () => !chapterHas('v_cub')],
  V11: ['aria', 'Too fast. It was closer than you think. Wait.', () => !chapterHas('v_cub')],
  V12: ['aria', 'Do not move. I am not even breathing, and I do not breathe.', () => !chapterHas('v_cub')],
  V13: ['aria', 'It walked past you and did not strike. That is a yes.'],
  V15: ['kiri', 'They do not talk to people who cannot keep time. Listen first. Then answer.', () => !chapterHas('v_drum')],
  V16: ['kiri', 'Slower. Watch their heads. The head goes down on the low drum.', () => DRUM.on],
  V17: ['kiri', 'Huh. They never let me have a drum.'],
  V19: ['aria', 'It is showing you where the food is. It has been showing somebody for days.', () => !chapterHas('v_lily')],
  V20: ['aria', 'There. The blue one. Flowers that grow at the bottom of lakes. This world.', () => !greenChapter().lily],
  V21: ['aria', 'Gold, all of them. That hum is the nicest thing I have heard in any age.'],
  V22: ['aria', 'The Quiet Ring. Three of the Silent Ones still live. Find the ones that breathe.', () => !chapterHas('v_hide')],
  V23: ['aria', 'Zapachou has stopped. He will not go nearer. That one.', () => !!BD.lead && BD.lead.z === 'green'],
  V24: ['aria', 'It has lifted its hood. Red. I would kneel.'],
  V25: ['aria', 'All three. Nobody has been shown that light in my lifetime.'],
  V26: ['aria', 'That is not a hill. And something is in its back that should not be.', () => !chapterHas('v_itch') && nearGreen('moss', 40)],
  V27: ['aria', 'Its ear is turning. There. A thorn of ink, as long as you are.', () => !chapterHas('v_itch')],
  V29: ['aria', 'It is kneeling. Hold on to something.'],
  V30: ['nalu', 'You went out alone. You have come back with the forest behind you.'],
  V31: ['aria', 'They have lowered their heads. Not to me.'],
  V32: ['aria', 'They are waiting on the bank. None of them will drink that water.'],
  V45: ['aria', 'They have left its place free. I am not going to say anything about that.'],
  pumps: ['aria', 'Pumps. In an age without machines. Voss was here before us. He was trying to get under her.', () => !chapterHas('v_lily')],
};
const GREEN = { world: null, t: 0, cub: null, lizards: [], drones: [], spores: [], moss: null, queen: null, props: [], walls: [] };
const greenChapter = () => chapterOf('verdant');
const greenLevel = () => (challenge() === CHALLENGE.gentle ? 0 : challenge() === CHALLENGE.breaker && !stepYields() ? 2 : 1); // 4 / 6 / 9 seconds, 3 / 4 / 5 beats ...
function greenSay(id) { const c = greenChapter(), s = c.said || (c.said = {}); if (s[id]) return false; s[id] = 1; remark(GREEN_SAYS[id]); return true; }
const greenHero = () => ({ x: G.player.x / PX, z: G.player.y / PX });
const greenFree = () => !G.cine && !G.dialogue && !G.flight && !G.aboard && !(G.landT > 0) && !G.kart;
const greenPals = ['v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch'];
const greenCount = () => greenPals.filter(chapterHas).length;

// Places, in metres. Each is moved a little if a tree happens to stand there.
const GREEN_AT = { cub: [73.4, 23.2], fire: [113, 16.4], hive: [120.6, 37.6], ring: [124, 86], moss: [104, 113.4], pot: [90.4, 101.6], queen: [129, 130.2], heart: [115.5, 116] };
const GREEN_SPOT = {};
function greenSpot(key) { return GREEN_SPOT[key] || (GREEN_SPOT[key] = greenClear(...GREEN_AT[key], key === 'moss' || key === 'fire' ? 0.4 : 0.7)); }
const nearGreen = (key, d) => { const h = greenHero(), q = greenSpot(key); return Math.hypot(h.x - q.x, h.z - q.z) < d; };
function greenClear(x, z, r = 0.5) { for (let i = 0; i < 60; i++) { const a = i * 2.4, d = 0.16 * Math.sqrt(i) * (i ? 1.6 : 0), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!blockedAt(X * PX, Z * PX, r * PX) && waterDepthAt(X * PX, Z * PX) < 0.05) return { x: X, z: Z }; } return { x, z }; }
// Ferns where the cub hides, put there with the rest of the scenery (js/world.js, prepareZones).
// Great ferns stand where the way crosses the black for two, three and four guardians: half of each is still alive.
const EDGE_AT = [[120.1, 78.4], [116.8, 68.2], [118, 58.2]];
function greenScenery() { { const z = ZONE_BY_ID.hive_ridge || ZONE_BY_ID.spore_grove, r = seededRandom(9); for (const [x, y] of EDGE_AT) for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, u = s * (1.7 + r() * 2.4), v = (r() - 0.5) * 4.6; z.decorItems.push({ x: (x + u) * PX, y: (y + v) * PX, kind: 'fern', size: 1.5 + r() * 1.1, rot: r() * TAU, color: '#ffffff' }); } }
  const z = ZONE_BY_ID.deep_jungle, rnd = seededRandom(77), [cx, cz] = GREEN_AT.cub; for (const o of ZONES) if (o.planet === 'verdant') o.decorItems = o.decorItems.filter(d => !/bush|flower|rock|pillar|arch|rune_stone|pebbles/.test(d.kind) || Math.hypot(d.x / PX - cx, d.y / PX - cz) > 11); /* an open floor: nothing between you and what circles you */ for (let i = 0; i < 16; i++) { const a = rnd() * TAU, d = 0.5 + rnd() * 1.7; z.decorItems.push({ x: (cx + Math.cos(a) * d) * PX, y: (cz + Math.sin(a) * d) * PX, kind: 'fern', size: 0.9 + rnd() * 0.7, rot: rnd() * TAU, color: '#ffffff' }); } }

// Where Nalu and Kiri are, and when. Everybody else asks js/story.js.
function greenPos(n) {
  if (n.id !== 'nalu' && n.id !== 'kiri' || !G.prog || !G.planet || G.planet.id !== 'verdant') return null; const at = (x, z) => ({ x: x * PX, y: z * PX }), v = chapterHas; if (n.id === 'nalu' && GREEN.naluAt) return at(GREEN.naluAt.x, GREEN.naluAt.z); if (n.id === 'nalu' && !v('v_nalu')) { const f = naluFoot(); return at(f.x, f.z); }
  if (n.id === 'nalu') { if (v('v_itch') && !v('v_queen') && greenCount() === 5) { if (v('v_pot')) { const q = greenSpot('heart'), P = greenSpot('pot'), a = Math.atan2(P.z - q.z, P.x - q.x) + 0.5, c = GREEN.naluQ || (GREEN.naluQ = greenClear(q.x + Math.cos(a) * 14, q.z + Math.sin(a) * 14, 0.5)); return at(c.x, c.z); } const p = greenSpot('pot'); return at(p.x - 1.1, p.z - 1.2); } return null; }
  if (!v('v_nalu')) return null; if (!v('v_drum')) { const f = greenSpot('fire'); const q = greenClear(f.x - 0.6, f.z + 4.9, 0.4); return at(q.x, q.z); } return at(67.9, 31.6); // later she sits by the Spear in the Stump and reads the ground
}

// ---------- Everybody comes to life when the world is loaded ----------

function greenBuild() {
  GREEN.naluQ = GREEN.naluAt = null; GREEN.wings = GREEN.glory = GREEN.eyeDark = 0; loadMoss(); loadQueen(); GREEN.rich = chapterHas('v_queen') ? 1 : 0; stormBuild();
  gfClear(); GREEN.world = R.world; GREEN.t = 0; for (const k in GREEN_SPOT) delete GREEN_SPOT[k]; Object.assign(GREEN, { C: null, L: null, H: null, M: null, P: null, Q: null, S: null, bareR: 0, hold: null, props: [], walls: [] }); G.holdHero = null; drumStop(true);
  LINE.world = R.world; LINE.leads = true; LINE.ahead = null; LINE.list.length = 0; LINE.posts = LINE.bank = null; LINE.trail = []; LINE.gap = 0; LINE.event = greenTogether; const p = G.player, v = chapterHas, h = greenHero(), near = i => ({ x: h.x - 2 - i * 1.3, z: h.z + 1.5 + (i % 2) }), over = v('v_queen');
  { const q = greenSpot('cub'); GREEN.cub = gfAdd('cub', q.x, q.z, { hx: q.x, hz: q.z, a: 2.4, ember: 0.5 }); }
  const f = greenSpot('fire'); GREEN.lizards = Array.from({ length: 6 }, (_, i) => { const a = -0.9 + i * 0.62 - 0.65, r = i % 2 ? 3.2 : 2.6; return gfAdd('lizard', f.x + Math.cos(a) * r, f.z + Math.sin(a) * r, { a: a + Math.PI, hx: f.x + Math.cos(a) * r, hz: f.z + Math.sin(a) * r, home: a, size: 1.08 + (i * 7 % 4) * 0.05, pack: i === 0 ? '#7a3a16' : null, drum: false }); });
  const hv = greenSpot('hive'); GREEN.drones = Array.from({ length: 6 }, (_, i) => gfAdd('drone', hv.x + 2, hv.z, { size: 1.1 + (i % 3) * 0.14, grey: over || v('v_lily') ? 0 : 1, turn: i / 6 * TAU, up: (i % 3) * 0.6 }));
  GREEN.spores = [];
  { const m = greenSpot('moss'); GREEN.moss = gfAdd('moss', m.x, m.z, { a: 0.72 }); }
  { const q = greenSpot('queen'), c = greenSpot('heart'); GREEN.queen = gfAdd('queen', q.x, q.z, { a: Math.atan2(c.z - q.z, c.x - q.x), size: QUEEN.big, grey: over ? 0 : 1, clip: { name: over ? 'rest' : 'ill' } }); }
  greenRingBuild();
  const joins = [[GREEN.spores[0], 'v_hide', 1.5], [GREEN.cub, 'v_cub', 0.55], [GREEN.lizards[0], 'v_drum', 1], [GREEN.drones[0], 'v_lily', 1.2], [GREEN.moss, 'v_itch', 5]]; let n = 0;
  for (const [q, id, size] of joins) if (v(id) && !(q.kind === 'moss' && over)) { Object.assign(q, near(n++)); if (q.kind === 'moss') { q.x -= 4; } q.grey = 0; lineJoin(q, size); }
  if (over) { const t = mossRest(); Object.assign(GREEN.moss, t); GREEN.moss.sit = 1; GREEN.moss.rest = 1; GREEN.moss.act = 'sit'; LINE.gap = GREEN_GAP; }
  greenProps(); greenMoreBuild(); flowerBuild(); track(GREEN.hiveMat);
}
const GREEN_GAP = 8; // the place of the moss-back in the queue, once it has stayed behind

// What stands about: the drums and the fire, the hive, the mushrooms, the tree the moss-back has nearly rubbed flat, the pot.
function greenProp(g, x, z) { g.position.set(x, 0, z); g.traverse(o => { if (o.isMesh && !o.userData.bare) o.castShadow = o.receiveShadow = true; }); const far = g.userData.far = new THREE.Group(); far.add(g); R.world.add(far); GREEN.props.push(g); return g; }
// A drum forty metres off in the mist costs as much as one at your feet: small things are drawn only near the lens, and throw a shadow only close by.
const PROP_BOX = new THREE.Box3(), PROP_V = new THREE.Vector3();
function propsFar() {
  if (GREEN.world !== R.world) return; const c = R.camera.position; for (const g of GREEN.props) { const w = g.userData.far; if (!w || !w.parent) continue; let q = w.userData.cull; if (!q || q.n !== g.children.length) { g.updateMatrixWorld(true); const b = PROP_BOX.setFromObject(g); q = w.userData.cull = { n: g.children.length, r: b.isEmpty() ? 1 : b.getSize(PROP_V).length() / 2, near: null, cast: [] }; g.traverse(o => { if (o.isMesh && o.castShadow) q.cast.push(o); }); }
    const d = Math.hypot(c.x - g.position.x, c.z - g.position.z) - q.r, near = d < (q.near ? 27 : 24); w.visible = d < 34 + q.r * 5; if (near !== q.near) { q.near = near; for (const o of q.cast) if (!o.userData.shaded) o.castShadow = near; } }
}
// A hut of fifty thousand triangles needs only two thousand to throw its shadow: a rough copy of it (corners gathered in a grid) does that, all huts in one.
const SHADE_IN = { world: null, t: 0, seen: null, mat: null };
function roughCopy(geo, cells = 30) {
  if (!geo.boundingSphere) geo.computeBoundingSphere(); const p = geo.attributes.position, ix = geo.index, k = cells / (2 * geo.boundingSphere.radius), n = ix ? ix.count : p.count, at = new Map(), of = new Int32Array(p.count), sum = [], idx = [], had = new Set();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = (Math.round(x * k) + 512) * 1048576 + (Math.round(y * k) + 512) * 1024 + Math.round(z * k) + 512; let c = at.get(key); if (c === undefined) { at.set(key, c = at.size); sum.push(0, 0, 0, 0); } of[i] = c; sum[c * 4] += x; sum[c * 4 + 1] += y; sum[c * 4 + 2] += z; sum[c * 4 + 3]++; }
  for (let i = 0; i < n; i += 3) { const a = of[ix ? ix.getX(i) : i], b = of[ix ? ix.getX(i + 1) : i + 1], c = of[ix ? ix.getX(i + 2) : i + 2]; if (a === b || b === c || a === c) continue; const s = Math.min(a, b, c), l = Math.max(a, b, c), key = (s * 32768 + (a + b + c - s - l)) * 32768 + l; if (!had.has(key)) { had.add(key); idx.push(a, b, c); } }
  const pos = new Float32Array(at.size * 3); for (let c = 0; c < at.size; c++) for (let j = 0; j < 3; j++) pos[c * 3 + j] = sum[c * 4 + j] / sum[c * 4 + 3];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return track(g);
}
function shadeStandIns(dt) { // one kind of thing every second and a half, so that nothing stutters
  const S = SHADE_IN; if (S.world !== R.world) { S.world = R.world; S.t = 1; } if ((S.t -= dt) > 0 || G.cine) return; S.t = 1.5; const by = new Map(), see = (o, top) => { if (!o.isMesh || !o.castShadow || o.userData.shaded || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (n < 25000) return; const L = by.get(g) || []; L.push([o, top]); by.set(g, L); };
  for (const o of R.world.children) { if (!o.visible) continue; see(o, o); for (const q of o.children) see(q, o); }
  for (const [g, L] of by) { const alone = L.length < 2, still = alone ? [] : L.filter(([, top]) => !top.userData.wheels), /* one of a kind may move: its copy hangs on it */ geo = roughCopy(g), m = S.mat || (S.mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); R.world.updateMatrixWorld(true);
    if (still.length) { const q = new THREE.InstancedMesh(geo, m, still.length); still.forEach(([o], i) => q.setMatrixAt(i, o.matrixWorld)); q.frustumCulled = false; q.castShadow = true; R.world.add(q); }
    for (const [o, top] of L) { o.castShadow = false; o.userData.shaded = true; if (alone || top.userData.wheels) { const q = new THREE.Mesh(geo, m); q.castShadow = true; o.add(q); } } break; }
}
// What never moves against its neighbours becomes one thing: plain pieces share a mesh with their colours on the corners, the others one mesh for each material.
const STILL_MAT = {}, stillMat = r => STILL_MAT[r] || (STILL_MAT[r] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r }));
function meltStill(g, own = []) {
  g.updateMatrixWorld(true); const keep = new Set(own), inv = g.matrixWorld.clone().invert(), by = new Map(), walk = o => { for (const q of o.children) { if (keep.has(q)) continue; if (q.isMesh && q.visible && !q.isSkinnedMesh && !q.isInstancedMesh && !q.children.length && !Array.isArray(q.material) && !q.userData.bare) { const m = q.material, plain = m.isMeshStandardMaterial && !m.map && !m.normalMap && !m.bumpMap && !m.roughnessMap && !m.emissiveMap && !m.transparent && !m.vertexColors && m.side === THREE.FrontSide && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && m.metalness < 0.3 && m.emissiveIntensity * Math.max(m.emissive.r, m.emissive.g, m.emissive.b) < 0.05, k = plain ? stillMat(m.roughness < 0.6 ? 0.5 : 0.88) : m; if (!by.has(k)) by.set(k, []); by.get(k).push([q, plain]); } walk(q); } }; walk(g);
  for (const [m, list] of by) { if (list.length < 2) continue; const G = list.map(([q, plain]) => { const e = (q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, q.matrixWorld)), n = e.attributes.position.count; for (const k of Object.keys(e.attributes)) if (!['position', 'normal'].includes(k) && !(k === 'uv' && !plain) && !(k === 'color' && !plain && m.vertexColors)) e.deleteAttribute(k); e.userData = {}; e.clearGroups(); if (plain) { const a = new Float32Array(n * 3), f = q.material.color; for (let i = 0; i < n; i++) { a[i * 3] = f.r; a[i * 3 + 1] = f.g; a[i * 3 + 2] = f.b; } e.setAttribute('color', new THREE.BufferAttribute(a, 3)); } return e; }), one = THREE.BufferGeometryUtils.mergeBufferGeometries(G); if (!one) continue; g.add(new THREE.Mesh(track(one), m)); for (const [q] of list) q.removeFromParent(); }
  return g;
}
function greenProps() {
  const f = greenSpot('fire'), P = GREEN.P = {}; { const g = new THREE.Group(), stone = mat('#4a473f', { tex: 'stone', rough: 0.95 }), log = mat('#2a1c12', { tex: 'bark', rough: 1 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, s = mesh(geo('gf-stone', () => lumpy(0.16, 0.18, 5, 1)), stone, Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62, g); s.rotation.y = a * 3; } for (let i = 0; i < 4; i++) { const l = mesh(geo('gf-log', () => new THREE.CylinderGeometry(0.07, 0.08, 0.9, 7)), log, 0, 0.14, 0, g); l.rotation.set(1.35, i * 0.8, 0, 'YXZ'); }
    { const m = blFlames(5, true), M = new THREE.Matrix4(), y = hillAt(f.x, f.z) + 0.16; [[0, 0, 0.95, 1.5], [0.2, 0.1, 0.62, 0.95], [-0.2, 0.06, 0.66, 1.05], [0.04, -0.2, 0.7, 0.85], [-0.03, 0.22, 0.55, 0.7]].forEach(([x, z, w, h], i) => m.setMatrixAt(i, M.makeScale(w, h, 1 + i * 1.7).setPosition(f.x + x, y, f.z + z))); P.flames = m; g.add(m); } P.fire = glow('#ff8a30', 5.5, 0, 0.8, 0, g, 0.5); greenProp(meltStill(g, [P.fire, P.flames]), f.x, f.z); g.scale.setScalar(1.35); }
  GREEN.drums = [0, 1, 2].map(i => { const a = [Math.PI * 0.72, Math.PI * 1.02, Math.PI * 0.86][i], r = 1.55, d = gfDrumShape(i === 2 ? 0.34 : 0.3, i === 2 ? 0.42 : 0.5 - i * 0.12, ['#4a3524', '#5a3a22', '#38281c'][i]); return greenProp(d, f.x + Math.cos(a) * r, f.z + Math.sin(a) * r); }); GREEN.lizards.forEach((q, i) => { if (i < 3) return; });
  greenHiveBuild();
  { const m = greenSpot('moss'), at = mossWorld({ x: m.x, z: m.z, a: 0.72 }, 1.95, 0), g = new THREE.Group(), bark = mat('#6a5138', { rough: 1 }), t = mesh(geo('gf-rubbed', () => new THREE.CylinderGeometry(0.2, 0.34, 5.6, 10, 4)), bark, 0, 2.2, 0, g); t.position.set(0, 0, 0); t.geometry.boundingBox || t.geometry.computeBoundingBox(); const piv = pivot(0, 0, 0, g); g.remove(t); t.position.y = 2.5; piv.add(t); for (let i = 0; i < 7; i++) { const l = mesh(geo('gf-leafy', () => lumpy(0.7, 0.2, 9, 2)), mat('#5f8a3a', { rough: 1 }), Math.cos(i * 2.4) * 0.7, 5 + (i % 3) * 0.35, Math.sin(i * 2.4) * 0.7, piv); l.scale.y = 0.55; } P.rubbed = piv; piv.rotation.order = 'YXZ'; piv.rotation.y = Math.PI / 2 - 0.72; greenProp(g, at.x, at.z); g.visible = false; }
  greenPotBuild();
  if (!chapterHas('v_itch')) { const M = GREEN.moss; for (const [lx, lz, r] of [[0, 0.9, 1.4], [0, -0.7, 1.4], [0, 2.4, 0.9], [0, -2.4, 0.5], [0, -3, 0.42]]) { const w = mossWorld(M, lx, lz), R1 = r * M.size * PX, c = { x: w.x * PX, y: w.z * PX, r: R1, full: R1 }; addCollider(c); GREEN.walls.push(c); } }
  { const s = greenSpot('queen'), f = queenFace(); for (const [d, r] of [[-1, 6], [QUEEN.head - 1.8, 2.8]]) { const c = { x: (s.x + Math.cos(f.a) * d) * PX, y: (s.z + Math.sin(f.a) * d) * PX, r: r * PX }; addCollider(c); } } // the Queen
}
const greenWalls = on => { for (const c of GREEN.walls) c.r = on ? c.full : -1e4; };

// ---------- 1. The Night Panther: keep still ----------
// Two eyes and a line of blue embers circle you in the dark. Whoever crouches and does not move is circled closer and closer; at the end
// it walks past your shoulder, near enough to touch, and does not strike. Whoever runs sees the eyes go out.

// While you keep still the lens turns slowly after it, so that it is always there: beyond you, never behind the eye. A hand on the mouse is stronger.
function cubLens(C, q, h, on, dt, sp = 1.5) {
  if (Math.abs(angleTo(C.yaw ?? R.cam.yaw, R.cam.yaw)) > 0.012) C.own = 1.6; C.own = Math.max(0, (C.own || 0) - dt); C.pull = damp(C.pull || 0, on && !C.own && !G.cine ? 1 : 0, 1.2, dt);
  if (C.pull > 0.02) { R.cam.yaw = lerpAngle(R.cam.yaw, Math.atan2(q.z - h.z, q.x - h.x) + 0.2 * C.dir, Math.min(1, dt * sp * C.pull)); } C.yaw = R.cam.yaw;
}
function stepCub(dt) {
  const q = GREEN.cub; if (chapterHas('v_cub')) { q.ember = damp(q.ember ?? 1, 1, 2, dt); return; } const C = GREEN.C || (GREEN.C = { k: 0, gone: 0, ph: 0, dir: 1 }), h = greenHero(), d = Math.hypot(h.x - q.hx, h.z - q.hz), dn = Math.hypot(h.x - q.x, h.z - q.z), v = LINE.heroV, still = G.sneak && v < 0.35 && !G.kart, zap = zapWith();
  q.look = dn < 20 ? h : null; q.tail = damp(q.tail || 0, 0.5, 3, dt); q.size = GF_INFO.cub.size;
  if (C.gone > 0) { C.gone -= dt; q.ember = damp(q.ember, C.gone > 1.2 ? 0 : 0.6, 5, dt); if (C.gone > 7.4) { const a = Math.atan2(q.z - h.z, q.x - h.x); gfWalk(q, q.x + Math.cos(a) * 3, q.z + Math.sin(a) * 3, 7.5, dt); } else if (C.gone > 1.2) { q.on = false; q.x = q.hx; q.z = q.hz; } else q.on = true; return; }
  if (C.pass) { // past the shoulder
    C.pass += dt; C.yaw = R.cam.yaw; q.ember = damp(q.ember, 1, 2, dt); const P = C.way[C.at]; if (P) { q.low = damp(q.low, 0.1, 3, dt); if (gfWalk(q, P.x, P.z, 1.15, dt, 7) < 0.42) C.at++; if (C.at === 1 && !C.breath) { C.breath = 1; gfVoice(q, 'call'); } } else { q.v = 0; q.act = 'stand'; gfTurn(q, gfToHero(q), dt, 2.4); C.after = (C.after || 0) + dt; cubLens(C, q, h, true, dt, 2.2); if (C.after > 0.8 && !C.bow) { C.bow = 1; q.nodTo = 0.7; q.nodT = 1.4; mossClip(q, 'slowblink', true); } /* the sign of trust among cats */ if (C.after > 4.4) { mossClip(q, null); q.look = null; q.low = 0; q.free = false; lineJoin(q, 0.55); chapterMark('v_cub'); greenSay('V13'); } } return; }
  if (d < 17) greenSay('V10'); if (v > 3.4 && dn < (kindly() ? 3.5 : 7.5)) { C.gone = kindly() ? 4 : 8.2; if (!kindly()) C.k = 0; /* nothing that was won is lost */ gfVoice(q, 'shy'); greenSay('V11'); return; }
  if (d > 19) { if (!kindly()) C.k = 0; if (Math.hypot(q.x - q.hx, q.z - q.hz) > 0.4) gfWalk(q, q.hx, q.hz, 2.6, dt); else { q.v = 0; q.act = 'stand'; } q.low = damp(q.low, 0.8, 3, dt); q.ember = damp(q.ember, 0.5, 2, dt); return; }
  if (still) { const was = C.k; C.k = Math.min(1, C.k + dt / ([7, 9, 12][greenLevel()] * (zap ? 0.6 : 1))); if (was < 0.55 && C.k >= 0.55) greenSay('V12'); if (Math.floor(was * 3) < Math.floor(C.k * 3) && C.k < 1) stormBolt(0.45 + C.k * 0.3); } else C.k = Math.max(0, C.k - dt * (kindly() ? 0.04 : v > 0.35 ? 0.5 : 0.12)); // each flash shows it nearer than you thought
  if (C.k >= 1 && dn < 4) { const a = Math.atan2(h.z - q.z, h.x - q.x), s = { x: -Math.sin(a), z: Math.cos(a) }; const way = k => [[0.85 * k, -0.6], [0.8 * k, 0.6], [1.15 * k, 1.9]].map(([u, v]) => ({ x: h.x + s.x * u + Math.cos(a) * v, z: h.z + s.z * u + Math.sin(a) * v })), hard = w => w.filter(o => blockedAt(o.x * PX, o.z * PX, 12)).length, A = way(1), B = way(-1); C.pass = 0.01; C.at = 0; C.way = hard(B) < hard(A) ? B : A; q.free = true; return; }
  cubLens(C, q, h, still, dt);
  // Round you, on a ring that grows smaller.
  const R0 = mix(8.2, 2.5, easeIO(C.k)), now = Math.atan2(q.z - h.z, q.x - h.x), sp = still ? mix(1.7, 1.25, C.k) : 1.4, look = now + C.dir * Math.min(0.9, 1.6 / R0), tx = h.x + Math.cos(look) * R0, tz = h.z + Math.sin(look) * R0, was = Math.hypot(tx - q.x, tz - q.z); gfWalk(q, tx, tz, dn > R0 + 4 ? 3.4 : sp, dt, 4); if (blockedAt((q.x + Math.cos(q.a)) * PX, (q.z + Math.sin(q.a)) * PX, 14)) { C.jam = (C.jam || 0) + dt; if (C.jam > 0.8) { C.jam = 0; C.dir *= -1; } }
  q.low = damp(q.low, still ? 0.35 : 0.55, 3, dt); q.ember = damp(q.ember, 0.55 + 0.45 * C.k, 2, dt); if ((C.say = (C.say ?? 3) - dt) < 0) { C.say = 5 + Math.random() * 4; gfVoice(q); }
  if (d < 14 && !still && !C.told && (C.near = (C.near || 0) + dt) > 14) { C.told = 1; lesson('crouch', `${K('v')} · crouch down, and wait`, 9); }
}

// ---------- 2. The Drum Elders: answer a drum ----------

const greenDrumAt = () => { const f = greenSpot('fire'), a = Math.PI * 0.86; return { x: f.x + Math.cos(a) * 2.75, z: f.z + Math.sin(a) * 2.75, a: a + Math.PI }; };
function stepLizards(dt) {
  const f = greenSpot('fire'), done = chapterHas('v_drum'), h = greenHero(), d = Math.hypot(h.x - f.x, h.z - f.z), L = GREEN.L || (GREEN.L = { t: 0, i: 0 }); L.t += dt; if (GREEN.Q && GREEN.Q.lizards) return;
  GREEN.lizards.forEach((q, i) => { if (lineHas(q) || DRUM.on && DRUM.who.includes(q)) return; q.drum = i % 2 === 0; q.look = d < 9 ? h : null; if (Math.hypot(q.x - q.hx, q.z - q.hz) > 0.3) { gfWalk(q, q.hx, q.hz, 3, dt); return; } q.act = 'stand'; q.v = 0; gfTurn(q, q.home + Math.PI, dt); q.sit = damp(q.sit, d > 11 && i % 2 ? 1 : 0, 3, dt); });
  if (DRUM.on || d > 26) return;
  // They drum among themselves until somebody listens.
  if (L.t > 0.62) { L.t = 0; L.i = (L.i + 1) % 8; const b = 'l.h.llh.'[L.i]; if (b !== '.' && d > 3) { const q = GREEN.lizards[b === 'l' ? 2 : 4]; q.beat = 0.12; q.nodTo = b === 'l' ? 0.8 : -0.5; q.nodT = 0.2; drumSound(b === 'l', 0.35 * clamp(1.2 - d / 26, 0, 1)); const s = GREEN.drums[b === 'l' ? 0 : 1].userData.skin; s.userData.lit = 1; } }
  if (!chapterHas('v_drum') && d < 7.5) greenSay('V15'); const at = greenDrumAt(); if (greenFree() && Math.hypot(h.x - at.x, h.z - at.z) < 1.7 && !G.nearPlace) G.nearPlace = { kind: 'odd', text: done ? 'drum with them' : 'sit down and answer', use: greenDrum };
}
function greenDrum() {
  const f = greenSpot('fire'), at = greenDrumAt(), n = greenLevel() + 3, again = chapterHas('v_drum'), c = greenChapter(), more = again ? Math.min(3, 1 + (c.drummed || 0)) : 0;
  drumStart({ at, fire: f, who: GREEN.lizards, drums: GREEN.drums, lens: again ? [n - 1 + more, n + more] : [n - 2, n - 1, n], wrong: k => { if (k === 2) remark(GREEN_SAYS.V16); }, done: () => {
    for (const q of GREEN.lizards) q.cheer = 2.2; gfVoice(GREEN.lizards[1], 'glad'); burst(f.x * PX, f.z * PX, '#ff9a40', 34, 1.2); stormBolt(1); // the last beat falls on the thunder
    if (again) { c.drummed = (c.drummed || 0) + 1; const g = 40 + 30 * more; G.prog.gold += g; toast(`+${g} credits`, '#ffd54a'); sfx('coin'); saveGame(); return; } lineJoin(GREEN.lizards[0], 1); chapterMark('v_drum'); greenSay('V17'); setTimeout(() => { if (GREEN.world === R.world) greenSay('pumps'); }, 9000);
  } });
}

// ---------- 3. The hive: a flower from the bottom of the lake ----------

const greenLake = () => GREEN.lake && GREEN.lake.w === R.world ? GREEN.lake.h : (GREEN.lake = { w: R.world, h: G.zones.flatMap(z => z.hazards).find(h => h.name === 'lily') }).h;
FINDS.push({ id: 'vl_lily', lake: 'lily', a: 3.5, d: 3.2, say: 'pick the blue lily', shape: (add, tube) => lilyShape(add, tube, '#3f7cff', '#bfe0ff'), take: () => { greenChapter().lily = 1; sfx('quest'); bell(659, 0.6); bell(988, 0.4, 0.12); DV.later = null; } },
  { id: 'vl_lily2', lake: 'lily', a: 1.2, d: 2.4, say: 'pick the blue lily', shape: (add, tube) => lilyShape(add, tube, '#5a7cff', '#d8d0ff'), take: () => lilyMore() }, { id: 'vl_lily3', lake: 'lily', a: 5.4, d: 3, say: 'pick the blue lily', shape: (add, tube) => lilyShape(add, tube, '#4a90ff', '#c8f0ff'), take: () => lilyMore() },
  { id: 'vl_nose', lake: 'lily', a: 2.4, d: 3.7, say: 'look at the stone face', name: 'The Other Half', text: 'The lower half of the Sleeping Idol\'s face. The moss has kept the smile. The nose is much too big for it.', gain: '+5 health, for good', shape: noseShape, stay: 1, take: f => { placeCard('From the bottom of the lake', f.name, f.text, f.gain); G.prog.vigor = (G.prog.vigor || 0) + 5; G.player.hp = maxHp(); DV.later = { t: 3, run: () => Voice.tell('aria', 'Half a stone face, and what a nose. Whoever that is, I am sorry.') }; } });
function lilyMore() { const c = greenChapter(); c.lilies = (c.lilies || 0) + 1; bell(784, 0.5); toast('A blue lily. Somebody in the camp would look good with it.', '#a8c8ff', 6000); }
function lilyShape(add, tube, a, b) { for (const [n, r, tilt, y] of [[7, 0.2, 0.35, 0.3], [6, 0.16, 0.8, 0.33], [5, 0.11, 1.2, 0.36]]) for (let i = 0; i < n; i++) { const q = new THREE.SphereGeometry(1, 9, 6); q.scale(0.055, 0.016, r * 0.62); q.translate(0, 0, r * 0.6); q.rotateX(-tilt); q.rotateY(i / n * TAU + y * 9); q.translate(0, y, 0); add(q, a, b); } const c = new THREE.SphereGeometry(0.045, 10, 8); c.translate(0, 0.4, 0); add(c, '#ffe27a', '#fff6c8'); add(tube([[0, 0, 0], [0.03, 0.15, 0.01], [0, 0.3, 0]], 0.014), '#2f6a4a', '#4f9a6a'); for (const g of [0, 2.4, 4.4]) { const l = new THREE.SphereGeometry(1, 9, 5); l.scale(0.11, 0.012, 0.2); l.translate(0, 0.05, 0.18); l.rotateY(g); add(l, '#2f7a4f', '#58a86a'); } }
function noseShape(add) { const k = (x, y, z, a, b, c, rx = 0, rz = 0) => { const q = new THREE.SphereGeometry(1, 18, 12); q.scale(a, b, c); q.rotateX(rx); q.rotateZ(rz); q.translate(x, y, z); add(q, '#6f7466', '#a3a48c', 0.3); }; k(0, 0.28, 0, 0.62, 0.42, 0.42); k(0, 0.62, 0.42, 0.2, 0.34, 0.26, 0.3); k(-0.17, 0.5, 0.48, 0.13, 0.12, 0.14); k(0.17, 0.5, 0.48, 0.13, 0.12, 0.14); k(0, 0.22, 0.38, 0.32, 0.06, 0.1); k(0, 0.12, 0.36, 0.28, 0.07, 0.1); for (const s of [-1, 1]) k(s * 0.4, 0.4, 0.2, 0.2, 0.2, 0.18); const m = new THREE.SphereGeometry(1, 12, 8); m.scale(0.4, 0.06, 0.3); m.translate(-0.2, 0.69, -0.05); add(m, '#4f7a34', '#86b04a'); }
function greenHiveBuild() { // a tall nest of paper round the idol's stone, with a dark door in every storey
  const q = greenSpot('hive'), g = new THREE.Group(), done = chapterHas('v_lily'), M = GREEN.hiveMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), list = []; M.userData.own = 1;
  for (let i = 0; i < 9; i++) { const t = i / 8, r = 0.35 + 0.95 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.93), s = new THREE.TorusGeometry(Math.max(0.12, r), 0.24, 8, 26); s.rotateX(Math.PI / 2); s.scale(1, 0.92, 1); s.translate(Math.sin(i * 1.7) * 0.05, 0.2 + i * 0.33, Math.cos(i * 1.3) * 0.05); list.push(dvTint(s, i % 2 ? '#4a3018' : '#6a4a26', i % 2 ? '#7a5a30' : '#96703c', 0.2)); }
  const top = new THREE.SphereGeometry(0.34, 16, 10); top.translate(0, 3.05, 0); list.push(dvTint(top, '#6a4a26', '#96703c', 0.2)); for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.4, y = 0.55 + i * 0.32, t = (y - 0.2) / 2.64, r = 0.35 + 0.95 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.93) + 0.17, h = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 6); h.rotateX(Math.PI / 2); h.rotateY(Math.PI / 2 - a); h.translate(Math.cos(a) * r, y, Math.sin(a) * r); list.push(dvTint(h, '#2a1808')); }
  const nest = new THREE.Mesh(dvJoin(list), M); g.add(nest); GREEN.honey = [mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries([0, 1, 2, 3, 4].map(i => { const a = i * 1.3 + 0.8, q = new THREE.CapsuleGeometry(0.05, 0.4, 4, 8); q.translate(0, -0.25, 0); q.scale(1, 1 + (i % 3) * 0.12, 1); q.translate(Math.cos(a) * 1.42, 1.5 + (i % 3) * 0.3, Math.sin(a) * 1.42); return q; }))), mat('#ffb526', { rough: 0.15, glow: '#a05a00' }), 0, 0, 0, g)]; GREEN.honey[0].userData.bare = 1; GREEN.hiveGlow = glow('#ffc850', 5.5, 0, 1.8, 0, g, 0); greenProp(g, q.x, q.z); g.scale.setScalar(1.75); GREEN.hiveK = done ? 1 : 0; addCollider({ x: q.x * PX, y: q.z * PX, r: 2.3 * PX });
  const h = greenLake(); if (h) { FINDS.find(f => f.id === 'vl_lily').d = [2.5, 2.5, 3.8][greenLevel()]; h.finds = null; if (done || greenChapter().lily) G.prog.found.vl_lily = 1; }
}
function stepHive(dt) {
  const c = greenChapter(), done = chapterHas('v_lily'), q0 = greenSpot('hive'), h = greenHero(), L = greenLake(), H = GREEN.H || (GREEN.H = { t: 0, wake: 0, hum: 0 }), d = Math.hypot(h.x - q0.x, h.z - q0.z); H.t += dt; const lily = L && lakeFinds(L).find(f => f.id === 'vl_lily');
  GREEN.drones.forEach((q, i) => {
    if (lineHas(q) || q.busy) return; if (i === 0 && !done && !c.lily && lily) { // the one that keeps flying to the lake
      const T = 11, t = H.t % T, lake = { x: lily.x / PX, z: lily.y / PX }, there = d < 30 && Math.hypot(h.x - lake.x, h.z - lake.z) < 11; let to; if (there || t > 3 && t < 8.4) { to = lake; if (there) H.t = 5; } else to = { x: q0.x + 2.2, z: q0.z + 0.6 }; const gap = Math.hypot(to.x - q.x, to.z - q.z);
      if (gap > 0.3) gfWalk(q, to.x, to.z, Math.min(4.6, 1 + gap * 1.6), dt); else { q.v = 0; q.act = 'stand'; if (to === lake) { q.a += dt * 2.6; if (Math.random() < dt * 1.6) { gfVoice(q); R.rings.push({ x: lily.x, y: lily.y, r: 6, max: 60, life: 1.1, color: '#a8c8ff' }); } } else gfTurn(q, q.a + dt, dt); } q.up = damp(q.up, to === lake ? -0.35 + Math.sin(H.t * 3) * 0.12 : 0.4, 2, dt); q.grey = 0.72; return; }
    q.turn += dt * (done || H.wake ? 0.85 : 0.2) * (i % 2 ? 1 : 0.8); const r = 3.3 + (i % 3) * 0.6, x = q0.x + Math.cos(q.turn) * r, z = q0.z + Math.sin(q.turn) * r, a = q.turn + Math.PI / 2, g = Math.hypot(x - q.x, z - q.z); if (g > 1.8) gfWalk(q, x, z, 4, dt); else { q.x = x; q.z = z; q.a = lerpAngle(q.a, a, Math.min(1, dt * 5)); q.v = done ? 1.8 : 0.5; }
    q.up = (i % 3) * 0.55 + Math.sin(H.t * (done ? 2.2 : 0.7) + i * 2) * (done ? 0.35 : 0.15) - (done || H.wake ? 0 : 0.3); if (H.wake) q.grey = clamp(1 - (H.wake - i * 0.35) / 0.9, 0, 1); else if (!done) q.grey = 1;
  });
  if (H.wake) { H.wake += dt; if (H.wake > 3.6 && !done) { H.wake = 0; for (const q of GREEN.drones) q.grey = 0; lineJoin(GREEN.drones[0], 1.2); chapterMark('v_lily'); greenSay('V21'); } }
  GREEN.hiveK = damp(GREEN.hiveK, done || H.wake > 0.6 ? 1 : 0, 1.6, dt); if (done && d < 16 && (H.hum -= dt) < 0) { H.hum = 2.6; const k = clamp(1.1 - d / 16, 0, 1); gfS(() => { for (const f of [98, 147, 196]) voice('triangle', f, f * 1.01, 2.8, 0.05 * k, 0, gfPan({ x: q0.x, z: q0.z }), 0.8); }); }
  if (done || H.wake) return; if (d < 9) { H.saw = 1; greenSay('V19'); }
  if (!c.lily) { if (underWater() && lily && dist(G.player.x, G.player.y, lily.x, lily.y) < 6 * PX) { greenSay('V20'); } return; }
  if (d < 5.6 && greenFree()) { // the flower is given: one after another they turn to gold
    c.lily = 2; H.wake = 0.01; for (const q of GREEN.drones) { q.busy = false; } for (let i = 0; i < 6; i++) setTimeout(() => { if (GREEN.world === R.world) { const q = GREEN.drones[i]; gfVoice(q, 'glad'); burst(q.x * PX, q.z * PX, '#ffd25a', 12, 1.4); bell(392 * [1, 1.125, 1.25, 1.5, 1.667, 2][i], 0.35); } }, 300 + i * 350); saveGame(); }
}

// ---------- 4. The Silent Ones: find the three that still live ----------
// They stand in the Quiet Ring as they have always stood, tall and hooded. The ink has passed most of them: those are grey, and hollow.
// Three have a slow red light under the hood, and a heart that can be heard from near.

function greenRingBuild() {
  const g = greenSpot('ring'), rnd = seededRandom(41), n = [6, 9, 12][greenLevel()], S = GREEN.S = { slots: [], t: 0, beat: 0 }, done = chapterHas('v_hide'), L = silentShapes(), M = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, color: '#8f9296' })); patchOccluder(M); // a stone figure right before the lens may not hide the hero
  for (let i = 0; S.slots.length < n && i < 400; i++) { const a = rnd() * TAU, r = 2.6 + rnd() * 5.2, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; if (blockedAt(x * PX, z * PX, 18) || S.slots.some(s => Math.hypot(s.x - x, s.z - z) < 1.75)) continue; S.slots.push({ x, z, a: a + Math.PI + (rnd() - 0.5) * 0.9, size: 0.9 + rnd() * 0.32 }); }
  const N = S.slots.length, live = [...new Set([Math.floor(N * 0.12), Math.floor(N * 0.48), Math.floor(N * 0.83)])]; S.slots.forEach((s, i) => { s.who = live.indexOf(i); if (s.who >= 0) { GREEN.spores[s.who] = gfAdd('spore', s.x, s.z, { a: s.a, size: s.size, home: s, glow: done ? 0.6 : 0.4, shown: done ? 1 : 0, found: done }); return; }
    const w = s.m = new THREE.Group(), robe = new THREE.Mesh(L.robe, M), hood = new THREE.Mesh(L.hood, M); hood.position.y = 1.72; hood.rotation.x = 0.16; w.add(robe, hood); w.rotation.set(0, Math.PI / 2 - s.a, 0); w.scale.setScalar(s.size); s.hood = hood; greenProp(w, s.x, s.z); w.position.y = 0; addCollider(s.c = { x: s.x * PX, y: s.z * PX, r: 0.34 * PX }); });
}
function stepSpores(dt) {
  const S = GREEN.S, g = greenSpot('ring'), h = greenHero(), d = Math.hypot(h.x - g.x, h.z - g.z), done = chapterHas('v_hide'); S.t += dt; if (S.knee > 0 && (S.knee -= dt) <= 0) toggleSneak(false); if (d > 60) return; if (!done && d < 11) greenSay('V22'); let near = null, best = 9;
  GREEN.spores.forEach((q, i) => {
    if (lineHas(q) || q.busy || linePostOf(q)) return; const dh = Math.hypot(h.x - q.x, h.z - q.z); if (!q.found) { q.v = 0; q.act = 'stand'; q.shown = 0; q.glow = damp(q.glow, dh < 16 ? 0.62 : 0.3, 1.5, dt); if (dh < best) { best = dh; near = q; } return; }
    q.glow = damp(q.glow, 1, 1.5, dt); q.rise = (q.rise || 0) + dt; if (q.rise < 2.4) { q.shown = 1; gfTurn(q, gfToHero(q), dt, 1.6); return; }
    if (done && i === 0 && !chapterHas('v_queen') && q.rise > 3.2) { lineJoin(q, 1.5); return; } const a = i * 2.1 + 0.7, to = { x: g.x + Math.cos(a) * 1.5, z: g.z + Math.sin(a) * 1.5 }; if (Math.hypot(to.x - q.x, to.z - q.z) > 0.2) gfWalk(q, to.x, to.z, 1.3, dt, 3); else { q.v = 0; q.act = 'stand'; if (d < 14) gfTurn(q, gfToHero(q), dt, 1.5); }
  });
  if (near && best < 7) { const b = heartAt(GF.t + near.seed); if (b > 0.6 && !S.up) { S.up = 1; const k = clamp(1.15 - best / 7, 0, 1); gfS(() => { voice('sine', 58, 42, 0.24, 0.5 * k, 0, gfPan(near), 0.01); voice('sine', 96, 60, 0.1, 0.16 * k, 0, gfPan(near), 0.005); }); } if (b < 0.3) S.up = 0; } // the heart
  for (const s of S.slots) if (s.fall > 0) { s.fall = Math.min(1, s.fall + dt / 1.6); const k = s.fall * s.fall; s.m.scale.set(s.size * (1 + k * 0.35), s.size * (1 - k * 0.86), s.size * (1 + k * 0.35)); s.hood.rotation.x = 0.16 + k * 1.3; if (s.fall < 0.9 && Math.random() < dt * 16) puff(s.x * PX + rand(-14, 14), s.z * PX + rand(-14, 14), '#3a3a40', 1.4 * (1 - k)); }
  if (done || !greenFree()) return; const s = S.slots.filter(o => Math.hypot(o.x - h.x, o.z - h.z) < 1.75 && !o.fall && !(o.who >= 0 && GREEN.spores[o.who].found)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
  if (s && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'kneel', use: () => silentKneel(s) };
}
function silentKneel(s) {
  const p = G.player; p.angle = Math.atan2(s.z - p.y / PX, s.x - p.x / PX); if (!G.sneak) { toggleSneak(true); GREEN.S.knee = 1.9; } if (s.who < 0) { s.fall = 0.01; if (s.c) s.c.r = -1e4; gfS(() => hiss(1.4, 0.2, 'lowpass', 900, 140, 0, 0, 0.6)); return; } // nothing but a shell: it falls in on itself
  const q = GREEN.spores[s.who]; if (q.found) return; q.found = true; q.rise = 0; gfVoice(q, 'glad'); bell(220, 0.35); bell(330, 0.22, 0.5); const n = chapterAdd('v_hide'); setGoal(false, 0.2); if (n === 1) greenSay('V24'); if (n >= 3) { chapterMark('v_hide'); greenSay('V25'); }
}

// ---------- 5. The moss-back: pull the thorns of ink ----------

const MOSS_THORN = [[0.05, -0.30], [0.35, -1.35], [-0.45, 0.50]]; // on its back, where it cannot reach: across, along (the bones thorn1..3 of the model)
const mossT = new THREE.Vector3();
function viewThorns() { const M = GREEN.M, q = GREEN.moss; if (!q.body || q.body.plain) return; mossThorns(chapterHas('v_itch') ? 0 : greenLevel() + 1); for (let i = 0; i <= greenLevel(); i++) mossThornAt(i, M && M.out && M.out[i] || 0, GREEN.t + LIVE.t); const n = chapterHas('v_itch') ? null : M && M.out ? thornLeft() : 0; if (n !== null) { const w = mossWorld(q, MOSS_THORN[n][0], MOSS_THORN[n][1]), l = MOSSB.B.place(n, mossT); if (Math.hypot(w.x - R.camera.position.x, w.z - R.camera.position.z) < 26) lookLight(l.x || w.x, l.z || w.z, 2.6, '#8fb4dc', (l.y || 6) + 1.5, 0.8 + 0.15 * Math.sin((GREEN.t + LIVE.t) * 1.3)); } /* a cold light lies on the one that has to go */ }
const thornLeft = () => { const M = GREEN.M; if (!M || !M.out) return null; const n = [...Array(greenLevel() + 1).keys()].filter(i => !(M.out[i] >= 1)); if (!n.length) return null; const h = greenHero(), l = mossLocal(GREEN.moss, h.x, h.z); return n.sort((a, b) => Math.hypot(l.x - MOSS_THORN[a][0], l.z - MOSS_THORN[a][1]) - Math.hypot(l.x - MOSS_THORN[b][0], l.z - MOSS_THORN[b][1]))[0]; };
function stepMoss(dt) {
  const q = GREEN.moss, done = chapterHas('v_itch'); if (lineHas(q) || GREEN.Q && GREEN.Q.moss || chapterHas('v_queen')) return; const M = GREEN.M || (GREEN.M = { out: [], on: false, t: 0, kneel: 0, tail: 0 }), h = greenHero(), p = G.player, l = mossLocal(q, h.x, h.z), d = Math.hypot(h.x - q.x, h.z - q.z); M.t += dt; q.act = 'stand'; q.v = 0;
  M.out.forEach((k, i) => { if (k >= 1 && k < 2) M.out[i] = Math.min(2, k + dt * 0.9); });
  if (M.kneel) { // It goes down before you, one knee after the other, and lets out one breath that bends the trees.
    const T = M.kneel += dt, at = (k, t0, f) => { if (T > t0 && !M[k]) { M[k] = 1; f(); } }, dust = () => { shakeCamera(9); sfx('boom', 0.35); for (let i = 0; i < 12; i++) puff((q.x + rand(-4, 4)) * PX, (q.z + rand(-4, 4)) * PX, '#4a5246', 0.3); };
    q.look = null; if (T < 2.3) mossClip(q, 'pulled', true); else if (T < 6.0) mossClip(q, 'kneel', true, 1.35); else if (T < 12) mossClip(q, 'breath', true, 1.5); else mossClip(q, 'getup', true, 1.4);
    at('knee1', 3.3, dust); at('knee2', 4.4, dust); at('breath', 8.5, () => { gfVoice(q, 'sigh'); green11('mossBreath', 1); shakeCamera(5); GREEN.breeze = 1; }); if (T > 9.6 && !done) chapterMark('v_itch'); if (T > 15) { mossClip(q, null); q.sit = 0; q.ear = null; lineJoin(q, 5); GREEN.M = null; } return; }
  if (done) { mossClip(q, null); lineJoin(q, 5); return; }
  // It stands with its head low until somebody comes; then the tail unrolls to the ground.
  const want = d < 17 || M.on ? 1 : d > 27 ? 0 : M.tail > 0 ? 1 : 0; if (want) { if (!M.tail) { M.tail = 0.01; mossClip(q, 'lower', true); gfVoice(q); greenSay('V26'); } M.tail += dt; } else if (M.tail) { M.tail = 0; M.raise = 2.4; mossClip(q, 'raise', true); } if (M.raise > 0) M.raise -= dt; const down = M.tail > 2.6;
  if (!want && !(M.raise > 0)) { mossClip(q, null); q.nodTo = 0.6; if (Math.random() < dt * 0.15 && d < 45) gfVoice(q, 'sigh'); }
  const n = thornLeft(), spot = n === null ? null : MOSS_THORN[n]; q.ear = down && spot ? mossWorld(q, spot[0], spot[1]) : null; q.look = d < 14 && !M.on ? h : null; M.pained = Math.max(0, (M.pained || 0) - dt); if (down) mossClip(q, M.pained > 0 ? 'pulled' : M.pulling > 0 ? 'thump' : 'low', M.pained > 0); if (d > 38) return; const k = q.size;
  if (!M.on) { // the tail is a stair: walk up, or press E and be there
    const up = () => { M.on = true; M.lift = 0; M.wz = undefined; greenWalls(false); };
    if (down && greenFree() && !p.over && l.z < -3.6 && l.z > MOSS.tail - 0.1 && Math.abs(l.x) < 0.8) { up(); if (kindly()) { M.walk = 1; M.wz = Math.max(l.z, MOSS.tail + 0.2); } } // whoever steps on the tail is carried up it, as with the key
    else if (down && greenFree() && !G.nearPlace && !p.over && l.z < -1.6 && l.z > MOSS.tail - 1.9 && Math.abs(l.x) < 2.4) G.nearPlace = { kind: 'odd', text: 'climb', use: () => { up(); const w = mossWorld(q, 0, MOSS.tail + 0.2); p.x = w.x * PX; p.y = w.z * PX; p.angle = R.cam.yaw = q.a; M.walk = 1; } }; return; }
  if (CV.fly) return; // stepping off
  let { x: lx, z: lz } = l; if (M.walk) { lz = Math.min(-0.9, (M.wz ?? MOSS.tail + 0.2) + dt * 1.9); lx = 0; M.wz = lz; if (lz >= -0.9) { M.walk = 0; M.wz = undefined; } } // up the tail by itself
  if (lz < MOSS.tail) { M.on = false; p.lift = 0; p.over = false; greenWalls(true); return; }
  lz = Math.min(lz, MOSS.front); const wide = lz >= MOSS.back ? MOSS.wide : MOSS.tailWide; lx = clamp(lx, -wide, wide); const w = mossWorld(q, lx, lz); p.x = w.x * PX; p.y = w.z * PX; p.over = true; p.dashT = Math.min(p.dashT, 0.1); M.lift = damp(M.lift, Math.max(0, mossGround(lx, lz)) * k, 16, dt); p.lift = M.lift;
  if (lz < MOSS.back) return; if (!M.said && (M.up2 = (M.up2 || 0) + dt) > 1.2) { M.said = 1; greenSay('V27'); } if (n === null) return;
  const off = Math.hypot(lx - spot[0], lz - spot[1]) * k; M.pull = 0; if (off > 1.5) return; const c = M.out[n] || 0; if (greenFree() && !M.walk) G.nearPlace = { kind: 'odd', hold: true, text: 'hold on, and pull', use: () => { M.out[n] = Math.min(0.99, c + 0.08); R.heroShrug = 1; } };
  if (held('e') && greenFree()) { M.out[n] = c + dt / [1.6, 2.1, 2.6][greenLevel()]; p.angle = Math.atan2(mossWorld(q, spot[0], spot[1]).z - w.z, mossWorld(q, spot[0], spot[1]).x - w.x); const T = mossWorld(q, spot[0], spot[1]); R.heroReach = { x: T.x, y: hillAt(T.x, T.z) + (mossGround(spot[0], spot[1]) + 0.55 + c * 0.6) * k, z: T.z, k: 1 }; M.pulling = 0.1; if ((M.scr = (M.scr || 0) - dt) < 0) { M.scr = 0.42; shakeCamera(1.6 + c * 3); gfS(() => { hiss(0.5, 0.2, 'lowpass', 500, 160, 0, 0, 1); voice('sawtooth', 46 + c * 20, 40, 0.45, 0.10, 0, 0, 0.1); }); burst(T.x * PX, T.z * PX, '#0c0d14', 4, M.lift + 0.3); } }
  else if (c > 0 && c < 1 && !kindly()) M.out[n] = Math.max(0, c - dt * 0.12); if (M.pulling > 0 && (M.pulling -= dt) <= 0) R.heroReach = null;
  if (M.out[n] >= 1) { M.out[n] = 1; R.heroReach = null; M.pulling = 0; const T = mossWorld(q, spot[0], spot[1]); shakeCamera(10); gfVoice(q, 'sigh'); burst(T.x * PX, T.z * PX, '#0a0b12', 40, M.lift + 0.9); stormBolt(0.8); M.pained = 3.4; if (thornLeft() !== null) return; q.ear = null; M.kneel = 0.01; M.on = false; const t = mossWorld(q, 1.3, 4.4), s = greenClear(t.x, t.z, 0.5); heroFlies({ x: s.x * PX, y: s.z * PX, h: 0 }, 0.9, 0.9, () => { p.lift = 0; p.over = false; p.angle = R.cam.yaw = Math.atan2(q.z - p.y / PX, q.x - p.x / PX); }, { h0: M.lift }); }
}
const mossSpotNow = () => { const n = GREEN.M && GREEN.M.on && !GREEN.M.kneel ? thornLeft() : null; return n === null ? null : mossWorld(GREEN.moss, MOSS_THORN[n][0], MOSS_THORN[n][1]); };

// ---------- What they do together, and what is said about it ----------

function greenTogether(kind) { const n = LINE.list.length; if (kind === 'crouch' && n >= 2) greenSay('V31'); else if (kind === 'bank' && n >= 2) greenSay('V32'); }

// How far the black place reaches: it grows with the story and never with the clock, so nobody can lose by being slow.
const BLACK_R = [21, 29, 38, 48, 58, 66, 74]; // by the number of guardians; the last one when the pot is full
const blackR = () => BLACK_R[chapterHas('v_pot') ? 6 : greenCount()];

// ---------- Every frame and every picture ----------

// The orchestra's calls (js/score11.js). green11: one of its sounds, true if it is there.
function green11(name, v = 1, pan = 0, x) { if (typeof sfx11 === 'undefined' || !sfx11[name]) return false; sfx11[name](v, pan, x); return true; }
const GREEN_FIVE = ['v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch'];
function greenMusic(dt) {
  if (typeof scoreGuardian !== 'function') return; const M = GREEN.music || (GREEN.music = { n: -1 }), now = GREEN_FIVE.reduce((m, id, i) => m | (chapterHas(id) ? 1 << i : 0), 0); if (M.n < 0) scoreGuardians(now); else if (now !== M.n) GREEN_FIVE.forEach((id, i) => { if (now & 1 << i && !(M.n & 1 << i)) scoreGuardian(i + 1); }); M.n = now;
  if (GREEN.farewell > 0 && (GREEN.farewell -= dt) <= 0) scoreScene(null); if (sfx11.bed) { const c = greenSpot('heart'), h = greenHero(), d = Math.hypot(h.x - c.x, h.z - c.z), day = GREEN.rich || 0; sfx11.bed('storm', 1 - day); sfx11.bed('ink', day > 0.2 ? 0 : clamp((GREEN.bareR + 12 - d) / 18, 0, 1) * 0.8); }
}
function stepVerdant(dt) {
  if (GREEN.world !== R.world) greenBuild(); GREEN.t += dt; if (G.flight) return;
  stepStorm(dt); stepCub(dt); stepLizards(dt); stepHive(dt); stepSpores(dt); stepMoss(dt); stepGreenEnd(dt); stepFlower(dt); stepGreenMore(dt); drumStep(dt); greenMusic(dt);
  if (LINE.gap && LINE.heroV > 1 && (GREEN.gapT = (GREEN.gapT || 0) + dt) > 2.5 && !remarksBusy()) greenSay('V45');
  const h = greenHero(), t = homeOf('verdant').t; if (LINE.list.length >= 3 && Math.hypot(h.x - t[0], h.z - t[1]) < 11 && !greenPos({ id: 'nalu' })) greenSay('V30');
}
// A glow round whoever has joined: near you hardly there, and from forty metres the only thing one still sees of them.
const AURA = { cub: [2.6, 0.75], lizard: [2.6, 1.2], drone: [2.6, 0.1], spore: [2.8, 1.5], moss: [5.6, 2.3] };
function viewAuras() {
  const c = R.camera.position, day = GREEN.rich || 0; for (const q of [GREEN.cub, GREEN.lizards[0], GREEN.drones[0], GREEN.spores[0], GREEN.moss]) { const b = q && q.body; if (!b) continue; if (!b.aura || b.aura.parent !== b.g) { const [s, y] = AURA[q.kind]; b.aura = glow(GUARD[q.kind], s, 0, y, 0, b.g, 0); b.aura.material = b.aura.material.clone(); } const on = lineHas(q) || q.busy || linePostOf(q) ? 1 : 0, d = Math.hypot(q.x - c.x, q.z - c.z); q.auraK = damp(q.auraK || 0, on, 1.4, R.ldt); b.aura.material.opacity = q.auraK * (1 - 0.8 * day) * (0.10 + 0.55 * clamp((d - 6) / 30, 0, 1)); b.aura.visible = b.aura.material.opacity > 0.01; }
}
function viewVerdant(dt) {
  propsFar();
  const day = GREEN.rich || 0, film = !!G.cine; GREEN.sheet = damp(GREEN.sheet || 0, film ? 1 : 0, 3, dt); lookFx.paper = 0.5; lookFx.flat = 0.12 + 0.05 * day; /* mood: bark stays bark in the morning, too */ lookFx.few = 0.12 + (gfxLevel().near < 1 ? 0.4 : 0.05) * day; /* a full meadow costs a millisecond: only on Beautiful */ lookFx.sheet = GREEN.sheet; lookFx.damp = 1 - 0.85 * day; lookFx.pool = 1; lookFx.rich = lookFx.day = day; sculptMaterial('wood').userData.glowK.value = 1 - 0.82 * day; /* lanterns by day */ viewStorm(dt); if (GREEN.world !== R.world) return; const P = GREEN.P, t = GREEN.t + LIVE.t, h = greenHero();
  if (P.flames) { P.flames.material.uniforms.time.value = t; P.fire.material.opacity = 0.42 + Math.sin(t * 13) * 0.06; }
  for (const d of GREEN.drums) { const s = d.userData.skin, k = s.userData.lit = Math.max(0, (s.userData.lit || 0) - dt * 3.4); s.material.emissive.set('#ff9030').multiplyScalar(k * 1.8); s.position.y = s.userData.y0 ?? (s.userData.y0 = s.position.y); s.position.y -= k * 0.02; }
  if (GREEN.hiveMat) { const k = GREEN.hiveK, g = mix(0.42, 1, k); GREEN.hiveMat.color.setRGB(mix(0.4, 1.2, k), mix(0.44, 1.1, k), mix(0.6, 0.8, k)); GREEN.hiveGlow.material.opacity = 0.42 * k; GREEN.honey.forEach((m, i) => { m.visible = k > 0.5; }); }
  for (const v of R.npcViews) if (v.npc.id === 'nalu' || v.npc.id === 'kiri') { const q = npcPos(v.npc); v.model.position.x = q.x / PX; v.model.position.z = q.y / PX; }
  // Five lights in a black forest: every guardian carries its colour, and the ink does not like it.
  if (GREEN.potRoot && GREEN.potRoot.visible) { const p = greenSpot('pot'); lookLight(p.x, p.z, 5.2, '#ff9440', hillAt(p.x, p.z) + 0.7, 0.8 + 0.12 * Math.sin(t * 7) * Math.sin(t * 3.1)); }
  for (const q of [GREEN.cub, GREEN.lizards[0], GREEN.drones[0], GREEN.spores[0], GREEN.moss]) if (q && q.on && (lineHas(q) || q.busy || linePostOf(q)) && day < 0.9) lookLight(q.x, q.z, q.kind === 'moss' ? 8.5 : 5.4, GUARD[q.kind], hillAt(q.x, q.z) + (q.kind === 'moss' ? 4.4 : q.kind === 'cub' ? 1.0 : 1.5)); viewAuras(); if (!chapterHas('v_cub') && GREEN.cub.on) lookLight(GREEN.cub.x, GREEN.cub.z, 4.2, GUARD.cub, hillAt(GREEN.cub.x, GREEN.cub.z) + 1.1, 0.55 * GREEN.cub.ember);
  for (const q of GREEN.spores) if (q && !lineHas(q) && !linePostOf(q) && !q.busy) lookLight(q.x, q.z, q.found ? 5 : 2.2, GUARD.spore, hillAt(q.x, q.z) + 1.7, (q.glow || 0) * (0.35 + 0.65 * heartAt(GF.t + q.seed))); { const f = greenSpot('fire'), w = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3); if (Math.hypot(f.x - h.x, f.z - h.z) < 40) lookLight(f.x, f.z, 9, '#ff8630', hillAt(f.x, f.z) + 1.1, w * 1.3); } { const s = greenSpot('queen'), f = queenFace(); if (Math.hypot(h.x - s.x, h.z - s.z) < 60) { if (GREEN.queen.on) { GREEN.glory = damp(GREEN.glory || 0, GREEN.wings ? 1 : 0, 0.9, R.ldt); Object.assign(lookFx.pale, { x: s.x, y: hillAt(s.x, s.z) + 9 * GREEN.glory, z: s.z, r: 24 + 6 * day, k: (1 - 0.45 * day * (1 - GREEN.glory)) * (1 - 0.86 * (GREEN.eyeDark || 0)) }); lookLight(f.x + Math.cos(f.a) * 5 + Math.sin(f.a) * 3, f.z + Math.sin(f.a) * 5 - Math.cos(f.a) * 3, 5, '#c4ccd4', hillAt(s.x, s.z) + 7, 0.9 * (1 - day)); lookLight(s.x - Math.cos(f.a) * 9, s.z - Math.sin(f.a) * 9, 13, '#9db4d0', hillAt(s.x, s.z) + 17, 1.2 * (1 - day)); } } } // the storm sky behind her
  if (day < 0.9) lookLight(h.x, h.z, 3.6, '#1c2a1e', hillAt(h.x, h.z) + 1.7 + (G.player.lift || 0));
  if (GREEN.breeze > 0) { GREEN.breeze -= dt * 0.35; const q = GREEN.moss, f = mossWorld(q, 0, 2.6); if (dt > 0) for (let i = 0; i < 3; i++) { const a = q.a + rand(-0.6, 0.6); R.particles.push({ x: f.x, y: rand(0.4, 2.4), z: f.z, vx: Math.cos(a) * rand(6, 13), vy: rand(0, 1.6), vz: Math.sin(a) * rand(6, 13), life: 1.5, max: 1.5, size: rand(0.1, 0.3), color: new THREE.Color('#8a9a86'), grav: 0.4 }); } } GRASS.uniforms.uWind.value = 1.6 - 0.7 * day + 3 * Math.max(0, GREEN.breeze || 0);
  naluHands(); viewLily(dt); viewGreenEnd(R.dt || 0); /* the end and the Blight are part of the fight: they stand still in a talk */ viewFlower(dt); viewGreenMore(dt); viewGreen(dt); viewThorns(); viewDrum(dt);
}
function viewLily(dt) { // carried in the hand, like a lamp
  const on = greenChapter().lily === 1 && !chapterHas('v_lily') && !underWater() && !G.kart && !G.flight; let m = GREEN.flowerInHand; if (!on) { if (m) m.visible = false; return; }
  if (!m) { const list = []; lilyShape((g, a, b) => { const q = dvTint(g, a, b); list.push(q); return q; }, (pts, r, n = 10, s = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, s), '#3f7cff', '#bfe0ff'); m = GREEN.flowerInHand = new THREE.Group(); m.add(new THREE.Mesh(dvJoin(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#1a3a9a', emissiveIntensity: 0.7, side: THREE.DoubleSide }))); glow('#6fa0ff', 1.5, 0, 0.36, 0, m, 0.7); }
  if (m.parent !== R.scene) R.scene.add(m); m.visible = true; const p = G.player; m.position.set(p.x / PX + Math.cos(p.angle + 0.45) * 0.42, 1.02 + (p.lift || 0) - swimSink(p), p.y / PX + Math.sin(p.angle + 0.45) * 0.42);
}

const BLOBS = [['v_cub', GUARD.cub], ['v_drum', GUARD.lizard], ['v_lily', GUARD.drone], ['v_hide', GUARD.spore], ['v_itch', GUARD.moss]]; // the five colours; on the hero they are the buds of the vine (js/flower.js)

// ---------- The steps of the story ----------

const at2 = (q, label) => Object.assign({ x: q.x * PX, y: q.z * PX }, label ? { label } : null);
Object.assign(OWN_NAMES, { v_cub: 'Eyes in the ferns', v_drum: 'Drums', v_lily: 'The hive', v_hide: 'The Quiet Ring', v_itch: 'Not a hill', v_pot: 'The pot', v_queen: 'The Queen' });
const greenFriend = (id, f) => () => { if (chapterHas(id)) return; if (GREEN.world !== R.world) greenBuild(); /* K pressed before the first step */ f(); chapterMark(id); };
Object.assign(OWN_STEPS, {
  v_nalu: { at: () => { const q = npcPos(NPC_BY_ID.nalu); return { x: q.x, y: q.y, label: CHARACTERS.nalu.name }; }, hint: () => `Walk up to Chief Nalu, then press ${K('e')}`, talk: n => n === 'nalu' && (naluTies(), true), skip() { greenChapter().bow = 1; chapterMark('v_nalu'); } },
  v_cub: { at: () => { const q = greenSpot('cub'), h = greenHero(); return Math.hypot(q.x - h.x, q.z - h.z) < 7 ? null : at2(q, 'Eyes in the ferns'); }, hint: () => `${K('v')} · crouch down. Then do not move.`, skip: greenFriend('v_cub', () => { GREEN.cub.on = true; GREEN.cub.free = false; GREEN.cub.ember = 1; GREEN.C = null; lineJoin(GREEN.cub, 0.55); }) },
  v_drum: { at: () => at2(greenDrumAt(), 'The free drum'), hint: () => (DRUM.on ? `${K('a')} for the low drum, ${K('d')} for the high drum` : `Press ${K('e')} at the free drum`), skip: greenFriend('v_drum', () => { drumStop(true); lineJoin(GREEN.lizards[0], 1); }) },
  v_lily: { at: () => { const c = greenChapter(), q = greenSpot('hive'), l = greenLake(), f = l && lakeFinds(l).find(o => o.id === 'vl_lily'); return !c.lily && f && (GREEN.H && GREEN.H.saw || underWater()) ? { x: f.x, y: f.y, label: 'The blue lily' } : at2({ x: q.x + 1.2, z: q.z + 3 }, 'The hive'); }, hint: () => (greenChapter().lily ? 'Carry the lily to the hive' : GREEN.H && GREEN.H.saw ? 'Swim to where the drone hovers. Hold SPACE and dive!' : 'Look at the hive'), skip: greenFriend('v_lily', () => { greenChapter().lily = 2; G.prog.found.vl_lily = 1; for (const q of GREEN.drones) { q.grey = 0; q.busy = false; } GREEN.hiveK = 1; lineJoin(GREEN.drones[0], 1.2); }) },
  v_hide: { at: () => { const g = greenSpot('ring'), h = greenHero(); return Math.hypot(g.x - h.x, g.z - h.z) < 6 ? null : at2(g, 'The Quiet Ring'); }, hint: () => `Listen for a heart. Look for red under a hood. Then press ${K('e')}`, skip: greenFriend('v_hide', () => { const c = greenChapter(); (c.n = c.n || {}).v_hide = 3; for (const q of GREEN.spores) { q.found = true; q.rise = 9; q.shown = 1; } lineJoin(GREEN.spores[0], 0.4); }) },
  v_itch: { at: () => { const s = mossSpotNow(); if (s) return Object.assign(at2(s, 'The thorn'), { high: 1 }); /* on its back: the trail over the ground would lead down the tail again */ if (!GREEN.moss) return null; /* the captain's jump asks before the first picture */ return at2(mossWorld(GREEN.moss, 0, MOSS.tail - 0.6), 'Its tail'); }, hint: () => (GREEN.M && GREEN.M.on ? `Go to the thorn, and hold ${K('e')}` : 'Climb up its tail'), skip: greenFriend('v_itch', () => { const p = G.player; if (GREEN.M && GREEN.M.on) { p.lift = 0; p.over = false; const s = greenClear(...Object.values(mossWorld(GREEN.moss, 0, MOSS.tail - 1.2)), 0.5); p.x = s.x * PX; p.y = s.z * PX; } CV.fly = null; GREEN.M = null; R.heroReach = null; Object.assign(GREEN.moss, { sit: 0, ear: null, clip: null }); greenWalls(false); lineJoin(GREEN.moss, 5); }) },
});
