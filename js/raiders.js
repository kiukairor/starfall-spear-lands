// Who comes at the Long Sail: rust carts on the sand, boarders on the deck, and the jars of water they want. On Kesh nobody is beaten
// down: they are put off the convoy, tumble away over the sand, sit up in the dust far behind and shake a fist. Load after js/convoy.js.
//
// A rust cart is an enemy like any other (js/game.js), so weapons, friends and the health bar work on it; only its driving is done here.
// e.road says who thinks for an enemy on Kesh: 'cart', 'ride' (standing on a cart), 'hop' (in the air to the deck), 'jar' (carries water off);
// without it a boarder fights as raiders do everywhere.

// Every line spoken on the Long Road (design M01 to M73).
const sailing = () => !!(G.kart || LR.drop) || stepIs('k_buggy'); // in a buggy, on the way into one, or looking for the next
const KESH_SAYS = {
  M01: ['aria', 'Nothing down there stands still. So I cannot land. You will have to jump.'],
  M02: ['aria', 'Wait for the green lamp, then jump. I have done the sums twice.'],
  M03: ['aria', 'It is green. It has been green for some time.'],
  M04: ['zara', 'Something fell on my roof! If it is a customer, be gentle with it!'],
  M05: ['zara', 'Come to the middle wagon, my dear! Striped roof. Mind the raiders.'],
  M06: ['aria', 'Those carts have engines. This is the Sun Age. Nobody builds an engine for four thousand years.'],
  M07: ['aria', 'Do not fight them all. Push them over the side. The sand is soft.', () => boarders().length > 0],
  M08: ['zara', 'They want my jars! A raider with a jar cannot fight. Bump him!', () => RAID.jars.some(j => j.at === 'carry')],
  M09: ['zara', 'Zara. I sell everything, and I have never once stopped to do it.'],
  M10: ['zara', 'We keep ahead of the night. Forty years now. There is a Wyrm in the night.'],
  M11: ['zara', 'It eats anything that stands still. So nobody stands still. It is very good for business.'],
  M12: ['aria', 'Forty years without a night. Then nobody young here has ever seen a star.'],
  M13: ['zara', 'A what, my dear?'],
  M14: ['zara', 'Take a sail buggy. Push those rust carts off my road.', () => !G.kart && stepIs('k_buggy')],
  M15: ['zara', 'No engine. Engines are loud, and loud things get eaten. The wind is free. I checked.'],
  M16: ['zara', 'Three pots. My very worst. Throw them at somebody.', () => sailing()],
  M17: ['aria', 'Lean forward to pull ahead. Ease back to fall behind. The wind does the rest.', () => sailing()],
  M18: ['aria', 'Slide into them sideways. It is rude, and it works.', () => sailing()],
  M19: ['aria', 'The rock was not moving. We were.'],
  M20: ['zara', 'That was my nephew\'s buggy. He has another.'],
  M21: ['zara', 'That is three buggies. I am counting. I always count.'],
  M22: ['zara', 'This one has a mattress on the front. Do not thank me.'],
  M23: ['zara', 'Fished you out! That is what the net is for. You are the first to use it.'],
  M24: ['aria', 'A temple, far out on the right. Nine hundred steps. Built for a light that fell from the sky.'],
  M25: ['zara', 'Something shiny out on the sand! Quick, before it is behind us!'],
  M26: ['zara', 'Four carts gone and my road is quiet. I do not trust it.'],
  M27: ['raxa', 'Convoy! This is Captain Raxa. I want your water wagon.'],
  M28: ['raxa', 'My best rider against yours. To the Needle. The loser gives up a wagon.'],
  M29: ['zara', 'I do not have a best rider. ... I have you. Go on, my dear.'],
  M30: ['zara', 'Race Skid to the Needle. Please win. It is my wagon.'],
  M31: ['raxa', 'Skid! Take the short way! Rules are for people who stand in queues.'],
  M32: ['aria', 'He left the road. That is cheating. I have written it down.'],
  M33: ['zara', 'You won! He is giving you his hook. A good loser. I did not know they made those.'],
  M34: ['zara', 'You lost my wagon. I bought it back. The hook as well. Do not ask what with.'],
  M35: ['raxa', 'Fine. Then I will come and take it myself.'],
  M36: ['zara', 'Old Smoke has hooked us! Break the three chains!'],
  M37: ['aria', 'We are slowing down. Look behind us. The night is catching up.'],
  M38: ['zara', 'One! Hit the next hook!', () => stepIs('k_chains') && LR.off === 1],
  M39: ['zara', 'Two! We are picking up speed!', () => stepIs('k_chains') && LR.off === 2],
  M40: ['aria', 'The sand behind us is moving. Something very large is under it.'],
  M41: ['zara', 'All three! Now she is angry. Good.'],
  M42: ['aria', 'Use the hook. Swing over to Old Smoke. Captain Raxa is on the deck.'],
  M43: ['raxa', 'Hold on to something! Not that. That is mine.'],
  M44: ['aria', 'When her horn sounds, the deck tips. Her crew forgets to hold on.', () => !!raxaHere()],
  M45: ['raxa', 'Skid! The buggy! I am not losing. I am leaving.'],
  M46: ['raxa', 'I will be back four thousand years ago!'],
  M47: ['aria', 'She left her logbook. I will read it tonight. All of it. Twice.'],
  M48: ['aria', 'It is coming up, right beside us. That is the biggest thing I have ever counted.'],
  M49: ['aria', 'There, between the plates on its back. That is our Star Key.'],
  M50: ['zara', 'The Wyrm broke into the temple for that light. It has been angry ever since.'],
  M51: ['aria', 'Drive up its tail and along its back. Pull the key out.'],
  M52: ['zara', 'Drive ON it? Nobody has ever sold me an idea that bad. Go!'],
  M53: ['aria', 'It dived. It will come up again. It always comes up again.'],
  M54: ['aria', 'You have it! Stuck in there like a splinter, all these years.'],
  M55: ['zara', 'It is looking at us. It is not angry. I have never seen it not angry.'],
  M56: ['aria', 'Nobody is kind with a splinter in their back. Forty years. I am sorry, large one.'],
  M57: ['zara', 'The big brake is at the front. Nobody has pulled it in forty years. You do it.'],
  M58: ['zara', 'So that is what standing still is like. I do not think I can sell it.'],
  M59: ['zara', 'The sun is going down. It has never done that. Should somebody stop it?'],
  M60: ['aria', 'Let it go. It comes back. I have counted.'],
  M61: ['zara', 'Those little lights. All of them. Were they always there?'],
  M62: ['aria', 'Always. They were only waiting for you to stop.'],
  M63: ['aria', 'I have landed. On ground that does not move. I like Kesh very much now.'],
  M64: ['aria', 'Next is Nocturne. Take us up when you are ready.'],
  M65: ['zara', 'We drive again tomorrow, my dear. But slowly. And we stop for lunch.'],
  M66: ['zara', 'Smoke behind us! Rust carts!'],
  M67: ['zara', 'Raiders on the left!'],
  M68: ['zara', 'Raiders on the right!'],
  M69: ['zara', 'They are on the roof! Push them off!', () => boarders().length > 0],
  M70: ['zara', 'My mother\'s bell. She threw it in so that we would have a reason to come back.'],
  M71: ['zara', 'The one with the orange flag wants a race. They do that now. You started it.'],
  M72: ['aria', 'Kesh has changed while we were away. The bazaar has grown wheels.'],
  M73: ['aria', 'Dracofour has you. He thinks this is a game. Do not tell him otherwise.'],
  M74: ['zara', 'They have sent their cook! Mind the pan. And never try his soup.'],
};

const RAID = { world: null, mode: 'off', quiet: 5, n: 0, saved: 0, lost: 0, jars: [], fly: [], broom: 0, slate: '', calls: 0, first: null, dry: 0 };
ENEMY_TYPES.rust_cart = { id: 'rust_cart', name: 'Rust Cart', hp: 60, speed: 0, damage: 0, radius: 54, gold: 40, mass: 9, aggro: 0, color: '#4a3026', robot: true, cart: true, model: { kind: 'cart' } };
// The cook of the raiders: a head taller, hits hard with his pan, and does not fall over the rail for the first shove.
ENEMY_TYPES.raider_cook = Object.assign({}, ENEMY_TYPES.sand_raider, { id: 'raider_cook', name: 'Raider Cook', hp: 150, speed: 118, damage: 19, radius: 19, gold: 30, mass: 2.4, steals: undefined, model: Object.assign({}, ENEMY_TYPES.sand_raider.model, { scale: 1.24 }) });
const cookComes = () => (stepPast('k_buggy') && !(fallsHere() > 1) ? { gentle: 0, explorer: RAID.n % 2 === 0, breaker: 1 }[G.prog.difficulty] : 0);
const RAID_SIZE = { gentle: { carts: 1, crew: 2 }, explorer: { carts: 2, crew: 3 }, breaker: { carts: 3, crew: 5 } };
const raidSize = () => RAID_SIZE[G.prog.difficulty] || RAID_SIZE.explorer;
// Small sounds of the road, silent as long as there is no sound at all.
const kHiss = (...a) => { if (AUDIO.ctx && NATURE.out && !AUDIO.muted) hiss(...a); }, kVoice = (...a) => { if (AUDIO.ctx && NATURE.out && !AUDIO.muted) voice(...a); };
const asks = n => (onRoad() && keshLog().owes ? Math.ceil(n * 1.1) : n); // Zara lost a wagon in a race and somebody has to pay
const keshLog = () => { const k = G.prog.kesh || (G.prog.kesh = {}); k.said = k.said || {}; return k; };
function keshSay(id, ...more) { const L = [id, ...more].map(i => KESH_SAYS[i]); remark(...L); }
function keshOnce(id, ...more) { const s = keshLog().said; if (s[id]) return false; s[id] = 1; keshSay(id, ...more); return true; }
const keshCarts = () => G.enemies.filter(e => e.cart && !e.dead);
const boarders = () => G.enemies.filter(e => !e.dead && e.deck === 1 && !e.type.cart && !e.hook);
const raidLeft = () => G.enemies.reduce((n, e) => n + (!e.dead && e.raider ? 1 : 0), 0);
const underAwning = p => p.deck === 1 && Math.abs(p.x / PX - WAGON.shop) < 6.1 && !G.kart;
const roadZone = () => ZONE_BY_ID.dune_sea;

// ---------- Shapes ----------

// What raiders fight with: whatever lay about in the kitchen and in the engine room. One mesh each, along +z.
function scrapShape(kind) {
  return geo('scrap-' + kind, () => { const L = [], c = new THREE.Color(), add = (g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = placed(g.index ? g.toNonIndexed() : g, x, y, z, rx, ry, rz), k = q.attributes.position.count, C = new Float32Array(k * 3); c.set(col); for (let i = 0; i < k; i++) C.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); L.push(q); }, H = Math.PI / 2;
    if (kind === 'pan') { add(new THREE.CylinderGeometry(0.022, 0.028, 0.46, 8), '#8a4426', 0, 0, 0.16, H); add(new THREE.CylinderGeometry(0.2, 0.17, 0.07, 20), '#46464e', 0, 0, 0.56, 0, 0, H); add(new THREE.TorusGeometry(0.2, 0.016, 6, 22), '#8c8c96', 0.036, 0, 0.56, 0, H); }
    else if (kind === 'wrench') { add(new THREE.BoxGeometry(0.035, 0.08, 0.62), '#c4c8d0', 0, 0, 0.28); add(new THREE.TorusGeometry(0.1, 0.036, 6, 16, 4.7), '#c4c8d0', 0, 0, 0.69, 0, H, 0.8); add(new THREE.BoxGeometry(0.04, 0.1, 0.2), '#d8481e', 0, 0, 0.02); }
    else if (kind === 'pipe') { add(new THREE.CylinderGeometry(0.036, 0.036, 0.8, 10), '#b06a34', 0, 0, 0.34, H); add(new THREE.CylinderGeometry(0.052, 0.052, 0.1, 10), '#7a4426', 0, 0, 0.7, H); add(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 10), '#b06a34', 0, 0.09, 0.72); add(new THREE.TorusGeometry(0.075, 0.014, 6, 14), '#e0342a', 0, 0.2, 0.72, H); }
    else { add(new THREE.CylinderGeometry(0.02, 0.026, 0.62, 8), '#6b4a2a', 0, 0, 0.24, H); add(new THREE.BoxGeometry(0.03, 0.26, 0.035), '#d8b050', 0, 0, 0.56); for (const y of [-0.11, 0, 0.11]) add(new THREE.CylinderGeometry(0.004, 0.016, 0.28, 6), '#d8b050', 0, y, 0.71, H); }
    return mergeAll(L); });
}
const scrapMetal = () => JAW.scrap || (JAW.scrap = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.5 }));
// A shadow smaller than a hat costs a draw and nobody sees it from a moving wagon.
function thinShadows(v, r = 0.7) { v.traverse(o => { if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius < r) o.castShadow = false; }); return v; }

// The one place to swap a cart for a modelled one: a Group that looks along +z, its bed 1.05 m up at z -0.9.
// Raxa's flag: two cross eyes and a jaw full of teeth, on plum with a torn edge. Whoever sees it knows who is coming.
function jawFlag() {
  return JAW.m || (JAW.m = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: cityTexture('jaw-flag', 192, 128, (c, w, h) => { c.fillStyle = '#241a1c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(20,5,30,.3)'; for (let i = 0; i < 9; i++) c.fillRect(i * 22 + 4, 0, 7, h); c.fillStyle = '#b8431f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2 + s * 10, h / 2 - 8); c.lineTo(w / 2 + s * 58, h / 2 - 44); c.lineTo(w / 2 + s * 50, h / 2 - 4); c.fill(); } c.fillStyle = '#b3a283'; c.beginPath(); c.moveTo(w / 2 - 68, h / 2 + 12); for (let i = 0; i <= 8; i++) c.lineTo(w / 2 - 68 + i * 17, h / 2 + (i % 2 ? 34 : 10)); for (let i = 8; i >= 0; i--) c.lineTo(w / 2 - 68 + i * 17, h / 2 + (i % 2 ? 50 : 26)); c.fill(); }) }));
}
const JAW = {};
// The modelled things of Kesh (assets/kesh.js, js/kesh.js) are unpacked when you get there; until then, and if it ever fails, the shapes below do.
KESH.far = new WeakMap();
// The big one (js/wyrm.js) and the three pictures of its back for the race.
const WYRM_MODEL = { glb: null, road: null };
function loadWyrm() {
  if (!SF_ASSETS.wyrm) return; return parseGlb('wyrm').then(g => { SF_ASSETS.wyrm = null; const road = {}, wait = [];
    for (const k of ['color', 'normal', 'rough']) wait.push(new Promise((ok, no) => { road[k] = new THREE.TextureLoader().load('data:image/webp;base64,' + SF_ASSETS['wyrm_road_' + k], ok, undefined, no); SF_ASSETS['wyrm_road_' + k] = null; })); return Promise.all(wait).then(() => { WYRM_MODEL.road = road; WYRM_MODEL.glb = g; }); });
}
// Their pictures are large: when you leave Kesh the graphics card gets the room back.
function keshRests() { document.body.classList.remove('look-out'); CV.cam = null; CV.hold = false; CV.fly = null; LR.hatch = null; /* mood: whoever leaves above the hatch or in the jump takes neither the camera nor the hold along */ const done = new Set(), free = m => { for (const q of Array.isArray(m) ? m : [m]) if (q && !done.has(q)) { done.add(q); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (q[k]) q[k].dispose(); } }; for (const o of Object.values(KESH.n)) if (o.isMesh) free(o.material); if (WYRM_MODEL.glb) WYRM_MODEL.glb.scene.traverse(o => { if (o.isMesh) free(o.material); }); }
function loadKeshModels() {
  if (KESH.asked || !window.SF_ASSETS || !SF_ASSETS.kesh) return KESH.asked; const take = name => parseGlb(name).then(g => { keshLoad(g); g.scene.traverse(o => { if (o.isMesh) o.geometry.userData.shared = true; if (o.isMesh && o.material.name === 'Kesh_flag') { const m = o.material = jawFlag().clone(); m.map = m.map.clone(); m.map.flipY = false; m.map.needsUpdate = true; } }); SF_ASSETS[name] = null; });
  return KESH.asked = take('kesh').then(() => take('buggy')).then(loadWyrm).then(() => { if (onRoad() && CV.root && LR.arms) hangBuggies(); }).catch(e => console.warn('Kesh keeps its simple shapes', e));
}
function joinPlain(L) { const all = k => L.every(g => g.attributes[k]); for (const g of L) { for (const k of ['uv', 'color']) if (!all(k)) g.deleteAttribute(k); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); } return track(THREE.BufferGeometryUtils.mergeBufferGeometries(L)); }
// Things that stand still are one draw for each material, near and far.
function joinShapes(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), out = new THREE.Group(); g.traverse(o => { if (o.isMesh && o.geometry !== EMPTY_SHAPE) { const k = o.material.uuid + !!o.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); } });
  for (const L of by.values()) { const same = L.length > 1 && L.every(o => o.geometry.attributes.uv && !o.geometry.attributes.surf && !!o.geometry.attributes.color === !!L[0].geometry.attributes.color), at = (o, q) => plainShape(q).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!same) { for (const o of L) { const m = new THREE.Mesh(o.geometry, o.material); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); m.matrix.decompose(m.position, m.quaternion, m.scale); m.matrixAutoUpdate = true; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.customDepthMaterial = o.customDepthMaterial; out.add(m); } continue; }
    const m = new THREE.Mesh(joinPlain(L.map(o => at(o, o.geometry))), L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = true; KESH.far.set(m.geometry, joinPlain(L.map(o => { const q = LODS.find(l => l.m === o); return at(o, q ? q.lo : o.geometry); }))); out.add(m); }
  return out;
}
const farShapes = (v, at) => { v.traverse(o => { if (o.isMesh && KESH.far.has(o.geometry)) keshLod(o, KESH.far.get(o.geometry), at); }); return v; };
// A shape from the file with every number in plain floats, so that shapes can be joined (getX and its friends already undo the packing).
function plainShape(g) { const q = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { if (!['position', 'normal', 'uv', 'color'].includes(k)) continue; const n = a.itemSize, A = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) A[i * n + j] = (j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i)); q.setAttribute(k, new THREE.BufferAttribute(A, n)); } if (g.index) q.setIndex(Array.from(g.index.array)); return q; }
// Both wheels of an axle turn together: one draw. The far version comes along.
function keshAxle(a, low) {
  const key = 'axle' + a + (low ? 'low' : ''); if (KESH[key]) return KESH[key]; const L = []; for (const s of ['L', 'R']) { const q = KESH.n['RustCart_' + (low ? 'low_' : '') + 'wheel' + a + s]; if (!q) return null; for (const o of q.isMesh ? [q] : q.children) if (o.isMesh) { const g = plainShape(o.geometry); if (s === 'R') g.rotateY(Math.PI); L.push(g.translate(q.position.x, 0, 0)); } }
  const g = KESH[key] = THREE.BufferGeometryUtils.mergeBufferGeometries(L); g.userData.shared = true; return g;
}
function modelCart() {
  const v = new THREE.Group(), body = new THREE.Group(); body.add(...keshPart('RustCart_body', 'RustCart_low_body').children, keshPart('RustCart_flag', 'RustCart_low_flag')); v.add(body);
  const wheels = ['F', 'B'].map(a => { const q = KESH.n['RustCart_wheel' + a + 'L'], w = new THREE.Group(), m = new THREE.Mesh(keshAxle(a), KESH.mat); m.receiveShadow = true; keshLod(m, keshAxle(a, true), 16); w.add(m); w.position.set(0, q.position.y, q.position.z); v.add(w); return w; });
  v.userData = { kind: 'cart', height: 2.7, body, wheels }; return v;
}
const cartDriverSits = v => { const d = cvActor('sand_raider', m => { const own = m.getObjectByName('scrap'); if (own) own.removeFromParent(); /* both hands for the wheel, or for a fist */ }); d.position.set(0, CART_SEAT, -0.05); v.userData.body.add(d); v.userData.driver = d; thinShadows(v); windTrail('cart', CART_TRAIL, v); return v; };
function makeCart() {
  if (KESH.ready) return cartDriverSits(modelCart());
  const parts = geo('rust-cart', () => {
    const g = new THREE.Group(), M = cvMats(), rust = scanMaterial('#b0562c', 'paint', 1.1, { metalness: 0.25, roughness: 0.75 }), rust2 = scanMaterial('#7a4a36', 'paint', 1.1, { metalness: 0.25, roughness: 0.8 }), p = cvPut(g), K = scanMaterial('#54463e', 'paint', 1.2, { metalness: 0.2, roughness: 0.85 });
    p(new THREE.BoxGeometry(1.5, 0.28, 3.9), K, 0, 0.72, 0); p(new THREE.BoxGeometry(1.9, 0.1, 1.9), rust2, 0, 0.98, -0.95);
    for (const s of [-1, 1]) { p(new THREE.BoxGeometry(0.08, 0.5, 1.9), rust, s * 0.95, 1.2, -0.95, 0, 0, s * -0.08); p(new THREE.BoxGeometry(0.07, 0.42, 1.0), rust2, s * 0.8, 1.15, 0.75, 0, 0, s * 0.1); p(new THREE.BoxGeometry(0.5, 0.08, 1.3), rust, s * 1.12, 1.02, 1.1, 0.12, 0, s * -0.2); }
    p(new THREE.CylinderGeometry(0.46, 0.46, 1.5, 14), rust, 0, 1.12, 1.25, Math.PI / 2); for (const z of [0.62, 1.25, 1.9]) p(new THREE.TorusGeometry(0.47, 0.045, 6, 20), K, 0, 1.12, z); p(new THREE.SphereGeometry(0.44, 14, 10), rust2, 0, 1.12, 1.98);
    p(new THREE.CylinderGeometry(0.13, 0.15, 0.9, 10), K, 0.22, 1.85, 1.3, 0, 0, -0.12); p(new THREE.CylinderGeometry(0.12, 0.13, 0.5, 10), K, 0.4, 2.42, 1.26, 0.1, 0, -0.62); p(new THREE.CylinderGeometry(0.2, 0.13, 0.16, 10), rust, 0.56, 2.62, 1.24, 0.1, 0, -0.62);
    // A jaw of scrap in front.
    for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38; p(new THREE.ConeGeometry(0.1, 0.62, 5), i % 2 ? M.iron : rust, x, 0.62, 2.45 + 0.14 * Math.cos(x * 1.5), 1.9); } p(new THREE.BoxGeometry(2.2, 0.36, 0.12), rust2, 0, 0.72, 2.18, -0.25);
    for (const s of [-1, 1]) p(new THREE.SphereGeometry(0.13, 10, 8), M.lamp, s * 0.62, 1.12, 2.1);
    p(new THREE.BoxGeometry(0.7, 0.12, 0.5), M.dark, 0, 1.06, -0.02); p(new THREE.BoxGeometry(0.7, 0.5, 0.1), M.dark, 0, 1.32, -0.28, -0.15); p(new THREE.TorusGeometry(0.2, 0.025, 6, 18), M.iron, 0, 1.5, 0.52, -0.7);
    p(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 5), M.dark, -0.9, 1.9, -1.8); p(new THREE.PlaneGeometry(1.15, 0.76).rotateY(Math.PI / 2).translate(-0.9, 2.34, -2.38), jawFlag());
    packTown(g); return g.children;
  });
  const wheel = geo('rust-axle', () => { const g = new THREE.Group(), M = cvMats(), p0 = cvPut(g); for (const s of [-1, 1]) { const p = (q, m, x = 0, ...a) => p0(q, m, x + s * 1.08, ...a); p(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 22), scanMaterial('#4a403c', 'stone', 1, { roughness: 1 }), 0, 0, 0, 0, 0, Math.PI / 2); p(new THREE.CylinderGeometry(0.34, 0.34, 0.38, 14), scanMaterial('#c8883c', 'paint', 1, { metalness: 0.3, roughness: 0.7 }), 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p(new THREE.BoxGeometry(0.36, 0.08, 0.14), M.iron, 0, Math.cos(a) * 0.63, Math.sin(a) * 0.63, a); } } packTown(g); return g.children; });
  const v = new THREE.Group(), body = new THREE.Group(); const copy = (list, to) => { for (const o of list) { const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.layers.mask = o.layers.mask; to.add(m); } }; copy(parts, body); v.add(body);
  const wheels = [1.3, -1.2].map(z => { const w = new THREE.Group(); copy(wheel.filter(o => o.layers.mask & 1), w); w.position.set(0, 0.6, z); v.add(w); return w; });
  const driver = cvActor('sand_raider'); driver.position.set(0, CART_SEAT, -0.05); body.add(driver); thinShadows(v); windTrail('cart', CART_TRAIL, v); Object.assign(v.userData, { kind: 'cart', height: 2.7, body, wheels, driver }); return v;
}
{ const f = makeEnemyModel; makeEnemyModel = function (type) { return type.model.kind === 'cart' ? makeCart() : f(type); }; }
const CART_SEAT = 0.62;
// At the wheel, and never quiet about it: a fist for you, a wave for his friends, both arms when he is hit.
function cartDriver(d, e) {
  if (!d.userData.anim) return; // the simple body, until the real one is there (cvActor): it has nothing to move
  const t = viewTime() + e.seed * 7, c = e.cart, near = Math.hypot(e.x - G.player.x, e.y - G.player.y) < 26 * PX, w = t % 3.4, wave = c.reel > 0 || e.hurtT > 0 || near && w < 1.5; animateHuman(d, { speed: 0, clip: 'Driving_Loop', upper: wave ? (Math.floor(t / 3.4) % 2 && !(c.reel > 0) ? 'Spell_Simple_Shoot' : 'Sword_Attack') : undefined, upperT: wave ? 0.12 + 0.34 * Math.abs(Math.sin(w * 6.5)) : -1 }, viewTime());
  d.rotation.y = wave ? clamp(Math.sign(G.player.y - e.y) * -0.7, -0.7, 0.7) : 0; d.rotation.z = c.reel > 0 ? 0.3 * Math.sin(viewTime() * 22) : 0;
}
function viewCart(e, v) {
  const c = e.cart, u = v.userData, t = viewTime(), shake = 0.03 + (c.state === 'reel' ? 0.05 : 0); v.rotation.y = Math.PI / 2 - clamp(Math.atan2(c.vz, 13), -0.6, 0.6); v.scale.setScalar(1);
  if (u.driver && v.visible) cartDriver(u.driver, e); u.body.position.y = shake * Math.sin(t * 31 + e.seed) + 0.03 * Math.sin(t * 13); u.body.rotation.z = -c.vz * 0.02 + 0.02 * Math.sin(t * 17 + e.seed); for (const w of u.wheels) w.rotation.x = CV.at / 0.62;
  setFlash(v, e.hurtT > 0); if (R.dt > 0 && c.reel > 0 && Math.random() < R.dt * 24) roadPuff(e.x / PX - 1, e.y / PX + rand(-1, 1), 1.6);
}
const soot = (x, y, z, s = 1) => cloud(x, y, z, rand(0.9, 1.5) * s, 0.055, 0.045, 0.045, rand(1.4, 2.1), 1.6);
const roadPuff = (x, z, k = 1) => cloud(x, 0.3, z, rand(0.7, 1.3) * k, 0.92, 0.70, 0.45, rand(0.8, 1.4), 0.8);
// Smoke and dust that really cover what is behind them (the sparks of js/render3d.js only glow): a ring of 260 soft clouds, one draw.
const CLOUD = { n: 260, i: 0, view: null };
function buildClouds() {
  const n = CLOUD.n, g = track(new THREE.BufferGeometry()), A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; CLOUD.p = A('position', 3); CLOUD.c = A('tint', 3); CLOUD.k = A('age', 4); CLOUD.v = new Float32Array(n * 3); CLOUD.k.array.fill(9);
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: smokeTexture() }, uPx: DUST_U.uPx, uLight: { value: new THREE.Color(1, 1, 1) } }, transparent: true, depthWrite: false, vertexShader: `attribute vec3 tint; attribute vec4 age; uniform float uPx; varying float vA; varying vec3 vC; varying vec2 vR; void main() { float k = age.x; vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; if (k >= 1.0) gl_Position.z = 99.0;
    gl_PointSize = k >= 1.0 ? 0.0 : min(380.0, uPx * age.y * (0.5 + 1.5 * k) / max(0.4, -mv.z)); vA = smoothstep(0.0, 0.08, k) * pow(max(0.0, 1.0 - k), 1.3) * age.w * smoothstep(0.8, 3.0, -mv.z); vC = tint; vR = vec2(cos(age.z + k), sin(age.z + k)); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uLight; varying float vA; varying vec3 vC; varying vec2 vR; void main() { vec2 q = gl_PointCoord - 0.5; q = vec2(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x) + 0.5; float a = texture2D(map, clamp(q, 0.0, 1.0)).a * vA; if (a < 0.004) discard; gl_FragColor = vec4(vC * uLight * (0.8 + 0.35 * (1.0 - gl_PointCoord.y)), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }); const o = CLOUD.view = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; CV.root.add(o);
}
function cloud(x, y, z, size, r, g, b, life = 1.5, rise = 1, thick = 0.8) { if (!CLOUD.view) return; const i = CLOUD.i = (CLOUD.i + 1) % CLOUD.n; CLOUD.p.setXYZ(i, x, y, z); CLOUD.c.setXYZ(i, r, g, b); CLOUD.k.setXYZW(i, 0, size, Math.random() * TAU, thick); CLOUD.v.set([rand(-0.5, 0.5), rise * rand(0.6, 1.2), 1 / life], i * 3); }
function sandPuffs(x, z, n, size = 1.6, y = 0.4, spread = 1.4) { for (let i = 0; i < n; i++) cloud(x + rand(-spread, spread), y + Math.random() * 0.8, z + rand(-spread, spread), size * rand(0.7, 1.3), 0.92, 0.70, 0.45, rand(0.9, 1.7), 1.2); }
function viewClouds(dt) {
  if (!CLOUD.view) return; const P = CLOUD.p.array, K = CLOUD.k.array, V = CLOUD.v, run = G.roll.v * 0.72; CLOUD.view.material.uniforms.uLight.value.copy(R.sun.color).multiplyScalar(0.21 * R.sun.intensity + 0.25);
  if (dt) for (let i = 0; i < CLOUD.n; i++) { if (K[i * 4] >= 1) continue; K[i * 4] += dt * V[i * 3 + 2]; const k = K[i * 4]; P[i * 3] += (V[i * 3] - run * Math.min(1, k * 4)) * dt; P[i * 3 + 1] += V[i * 3 + 1] * dt; } CLOUD.p.needsUpdate = CLOUD.k.needsUpdate = CLOUD.c.needsUpdate = true;
}
const yell = () => { if (!AUDIO.ctx || AUDIO.muted) return; const f = rand(260, 420); voice('sawtooth', f * 1.25, f * 0.45, 0.55, 0.05, 0, 0, 0.02); voice('triangle', f * 1.3, f * 0.5, 0.6, 0.1, 0.02, 0, 0.02); };

// ---------- Jars and the slate ----------

const jarHome = i => ({ x: WAGON.jars - 0.6 + (i % 6 - 2.5) * 1.2, z: CV.mid + (i < 6 ? -2.25 : 2.25) });
function buildJars() {
  const prof = [[0, 0], [0.19, 0], [0.3, 0.16], [0.36, 0.42], [0.31, 0.68], [0.17, 0.83], [0.15, 0.9], [0.22, 0.97], [0.2, 0.98], [0.12, 0.92]].map(q => new THREE.Vector2(...q)), g = track(new THREE.LatheGeometry(prof, 22));
  const map = cityTexture('jar', 256, 256, (c, w) => { c.fillStyle = '#8a5a40'; c.fillRect(0, 0, w, w); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${i % 2 ? '90,40,20' : '150,110,80'},.08)`; c.fillRect(0, Math.random() * w, w, 2 + Math.random() * 6); } { const g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, 'rgba(20,14,12,.55)'); g.addColorStop(0.45, 'rgba(20,14,12,0)'); g.addColorStop(1, 'rgba(24,16,12,.7)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } c.strokeStyle = 'rgba(150,120,84,.75)'; c.lineWidth = 4; for (let x = -w; x < w * 2; x += 32) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + d * 110, 190); c.stroke(); } // soot, and the rope net it is carried in
    });
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), 12); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; CV.root.add(m); RAID.jarView = m;
  RAID.jars = Array.from({ length: 12 }, (_, i) => ({ i, ...jarHome(i), at: 'rack', y: 0.16 }));
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; RAID.slateC = c; RAID.slateT = track(new THREE.CanvasTexture(c)); RAID.slateT.encoding = THREE.sRGBEncoding; const s = mesh(track(new THREE.PlaneGeometry(1.62, 1.1)), new THREE.MeshStandardMaterial({ map: RAID.slateT, roughness: 0.9 }), WAGON.shop + 0.65, 1.9, CV.mid - 2.34, CV.root); s.receiveShadow = true;
  const f = new THREE.Group(), p = cvPut(f), M = cvMats(); f.position.set(WAGON.shop + 0.65, 1.9, CV.mid - 2.36); p(new THREE.BoxGeometry(1.76, 0.08, 0.08), M.bronze, 0, 0.58, 0); p(new THREE.BoxGeometry(1.76, 0.08, 0.08), M.bronze, 0, -0.58, 0); p(new THREE.BoxGeometry(0.08, 1.2, 0.08), M.bronze, -0.85, 0, 0); p(new THREE.BoxGeometry(0.08, 1.2, 0.08), M.bronze, 0.85, 0, 0); packTown(f); CV.root.add(f); RAID.slate = '';
}
// Chalk: on the left a jar and a smile with a stroke for each one saved, on the right a hand and a sour face for those that are gone.
function drawSlate() {
  const key = RAID.saved + '|' + RAID.lost + '|' + (keshLog().owes ? 1 : 0); if (RAID.slate === key || !RAID.slateC) return; RAID.slate = key; const c = RAID.slateC.getContext('2d'), W = 256, H = 192; c.fillStyle = '#26302e'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.025)'; c.fillRect(Math.random() * W, Math.random() * H, 60, 9); }
  c.strokeStyle = c.fillStyle = '#eee6d2'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(W / 2, 14); c.lineTo(W / 2 + 2, H - 14); c.stroke();
  const jar = x => { c.beginPath(); c.ellipse(x, 40, 13, 17, 0, 0, TAU); c.moveTo(x - 8, 20); c.lineTo(x + 8, 20); c.stroke(); }, face = (x, k) => { c.beginPath(); c.arc(x, 40, 17, 0, TAU); c.stroke(); c.beginPath(); c.arc(x - 6, 35, 2, 0, TAU); c.arc(x + 6, 35, 2, 0, TAU); c.fill(); c.beginPath(); if (k) c.arc(x, 42, 8, 0.2, Math.PI - 0.2); else c.arc(x, 53, 8, Math.PI + 0.3, -0.3); c.stroke(); };
  jar(38); face(84, 1); jar(168); face(214, 0); c.strokeStyle = '#d2664a'; c.beginPath(); c.moveTo(152, 58); c.lineTo(184, 22); c.stroke();
  const tally = (x0, n, col) => { c.strokeStyle = col; c.lineWidth = 5; n = Math.min(n, 30); for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), k = i % 5, x = x0 + (g % 2) * 52, y = 74 + Math.floor(g / 2) * 36; c.beginPath(); if (k < 4) { c.moveTo(x + k * 9, y + 1); c.lineTo(x + k * 9 - 2, y + 26); } else { c.moveTo(x - 6, y + 22); c.lineTo(x + 34, y + 4); } c.stroke(); } };
  tally(18, RAID.saved, '#eee6d2'); tally(146, RAID.lost, '#e08a70'); if (keshLog().owes) { c.fillStyle = '#f0c050'; c.font = '700 26px sans-serif'; c.fillText('+10%', 178, 178); } RAID.slateT.needsUpdate = true;
}

// ---------- A wave ----------

function newCart(side, x, crew, extra = {}) { // crew: types of the raiders on its back
  const z = roadZone(), e = makeEnemy(ENEMY_TYPES.rust_cart, z, x * PX, (CV.mid + side * rand(12, 17)) * PX, { spawnT: 0, face: 0 }); e.hp = e.maxHp = Math.round(60 * dial('hp', 4) * (fallsHere() > 1 || (keshLog().broke || 0) >= 2 ? 0.5 : 1)); e.deck = 0; e.road = 'cart'; e.raider = 1; e.aware = true; e.gold = 40;
  e.cart = Object.assign({ side, state: 'come', t: 0, vx: 0, vz: 0, bx: WAGON.jars, crew: [], jump: 0, bull: rand(3, 5), hits: 0, reel: 0 }, extra); G.enemies.push(e);
  crew.forEach((id, i) => { const r = makeEnemy(ENEMY_TYPES[id], z, e.x, e.y, { spawnT: 0, face: 0 }); Object.assign(r, { deck: 0, road: 'ride', raider: 1, aware: true, on: e, seat: i, alt: 1.05 }); e.cart.crew.push(r); G.enemies.push(r); }); return e;
}
// Where they board: on the hero's wagon, or by the jars if the hero sits under the awning.
function boardAt(n) { const p = G.player, x = p.x / PX; if (n % 2 === 0 || underAwning(p) || G.kart) return rand(80, 90); return clamp(x + rand(-3, 6), 36, 102); }
function raidWave(o = {}) {
  const S = raidSize(), carts = o.carts || S.carts; let crew = (o.crew || Array(S.crew).fill('sand_raider')).slice(); const side = o.side || (Math.random() < 0.5 ? -1 : 1); RAID.n++; RAID.live = true; RAID.t = 0; if (!o.crew && crew.length && cookComes()) crew[crew.length - 1] = 'raider_cook'; if (canPlay()) { const low = G.prog.found.lk_rung ? 0.62 : 1; for (let i = 0; i < 4; i++) { bell(880 * low, 0.34, i * 0.17); if (low < 1) bell(660 * low, 0.2, i * 0.17); } }
  for (let i = 0; i < carts; i++) { const s = carts > 1 && i % 2 ? -side : side, k = Math.ceil(crew.length / (carts - i)), c = (() => { const bx = o.x !== undefined ? o.x + i * 4 : boardAt(RAID.n + i); return newCart(s, Math.max(-34, Math.min(bx - 30, G.player.x / PX - 15)) - i * 7, crew.splice(0, k), { bx, only: o.only }); })(); if (o.set) Object.assign(c.cart, o.set); }
  if (!keshOnce('M06') && !o.quiet) keshSay('M66'); return true;
}
// How a quiet moment is counted: never less than eight seconds, never more than twenty-five.
function stepDirector(dt) {
  if (RAID.live && !raidLeft()) { RAID.live = false; RAID.quiet = rand(8, 13) * (RAID.mode === 'slow' ? 3 : 1); if (RAID.done) RAID.done(); }
  if (RAID.live) { RAID.t += dt; if (RAID.t > 80) for (const e of G.enemies) if (e.raider && !e.dead) { if (e.cart) { if (e.cart.state !== 'leave') { e.cart.state = 'leave'; e.cart.t = 0; } } else if (e.deck === 1 && !e.road && RAID.t > 110) e.road = 'jar'; } return; } if (RAID.mode === 'off' || G.cine || CV.want < 5 || SMOKE.on) return; if ((RAID.quiet -= dt) <= 0) raidWave(RAID.plan ? RAID.plan() : {});
}
function clearRaid() { for (const e of G.enemies) if (e.raider || e.cart) e.dead = true; G.enemies = G.enemies.filter(e => !e.dead); RAID.live = false; RAID.quiet = 6; for (const j of RAID.jars) if (j.at === 'carry') j.at = 'rack'; }

// ---------- What they think ----------

function roadMind(e, dt) {
  if (e.road === 'cart') { cartMind(e, dt); return true; } if (e.road === 'ride') { rideMind(e, dt); return true; } if (e.road === 'hop') { hopMind(e, dt); return true; }
  if (e.road === 'jar') return jarMind(e, dt); if (e.road === 'none') return true;
  if (e.raider && e.deck === 1 && !e.over && (G.kart || G.player.deck !== 1) && !G.cine && (e.awayT = (e.awayT || 0) + dt) > 2.2) { e.awayT = 0; e.road = 'jar'; } // nobody to fight up here: to the jars, and away, so that the next wave can come
  return false;
}
function cartMind(e, dt) {
  const c = e.cart, k = G.kart, p = G.player, side = c.side, edge = side > 0 ? CV.z1 + 0.8 : CV.z0 - 0.8; let X = e.x / PX, Z = e.y / PX, tx = c.bx, tz = edge + side * 9, vmax = 7, lat = 6; c.t -= dt; c.reel -= dt; const near = c.crew.some(r => !r.dead && r.road === 'ride');
  if (c.scare > 0) { c.scare -= dt; tz = edge + side * 17; lat = 11; }
  else if (c.state === 'come') { tz = edge + side * (9 + Math.sin(G.time * 0.7 + e.seed) * 2); vmax = tx - X > 16 ? 21 : 14; if (Math.abs(X - tx) < 4) { c.state = 'stalk'; c.t = c.only === 'road' ? rand(2, 3) : rand(0.5, 1.3); } }
  else if (c.state === 'stalk') { tx += Math.sin(G.time * 0.9 + e.seed) * 2.5; tz = edge + side * (7.5 + Math.sin(G.time * 1.3 + e.seed) * 1.8); if (c.t <= 0) { c.state = near && c.only !== 'road' ? 'board' : 'round'; c.t = rand(9, 13); if (c.state === 'board') callBoard(side); } }
  else if (c.state === 'board') { tz = edge + side * 3.1; lat = 5; if (Math.abs(Z - tz) < 1) { c.jump -= dt; if (c.jump <= 0) { const r = c.crew.find(q => !q.dead && q.road === 'ride'); if (r) { hopAboard(r, X + rand(-1, 1.6), side); c.jump = 0.5; } else { c.state = 'round'; c.t = rand(7, 11); } } } }
  else if (c.state === 'round') { // the driver stays about: beside the convoy, or beside your buggy
    if (k) { const hx = p.x / PX, hz = p.y / PX; tx = hx + 3.4; const s = Math.sign(Z - hz) || side; tz = hz + s * (X < hx + 1 ? 7.4 : 4.8); vmax = 9; c.bull -= dt; if (c.bull < 0) { tz = hz; lat = 8; if (c.bull < -1.3) c.bull = rand(4, 6.5) * (challenge() === CHALLENGE.gentle ? 1.6 : 1); } if (c.only !== 'road' && c.t < -14) c.state = 'leave'; if (Math.abs(tz - CV.mid) < 7) tz = CV.mid + (Math.sign(hz - CV.mid) || side) * 7.4; if ((Z - CV.mid) * (hz - CV.mid) < 0 && X > CV.x0 - 5) { tx = CV.x0 - 11; tz = CV.mid + (Math.sign(Z - CV.mid) || 1) * 8.6; vmax = 12; } else if (X < CV.x0 - 2 && (Z - CV.mid) * (hz - CV.mid) < 0) tx = X; }
    else { tx += Math.sin(G.time * 0.5 + e.seed) * 8; tz = edge + side * (8 + 3 * Math.sin(G.time * 0.8 + e.seed)); if (c.t <= 0) { if (near) { c.state = 'board'; callBoard(side); } else if (c.only === 'road') { c.state = 'stalk'; c.t = 3; } else c.state = 'leave'; } } }
  else if (c.state === 'leave') { tx = -60; tz = CV.mid + side * 20; vmax = 9; c.gone = (c.gone || 0) + dt; if (k && !c.fled && Math.hypot(p.x / PX - X, p.y / PX - Z) < 16) { c.state = 'round'; c.t = 6; c.gone = 0; } if (X < 71 - LAND.layout.flat || c.gone > 12) { e.dead = true; e.gone = true; for (const r of c.crew) if (r.road === 'ride') r.dead = r.gone = true; return; } }
  if (k && !(c.bull < 0) && !(c.scare > 0)) { const hx = p.x / PX, hz = p.y / PX, d = Z - hz, s = Math.sign(d) || side; if (X < hx - 0.4 && X > hx - 13 && Math.abs(d) < 7.6) { tz = hz + s * 8.2; lat = Math.max(lat, 9); if (Math.abs(tz - CV.mid) < 6.4) { tz = Z; tx = X - 9; } } } // never between the lens and your buggy
  for (const r of CV.props.rocks) if (!r.gone && r.x > X + 1 && r.x < X + 18 && Math.abs(r.z - Z) < 3.4) tz = Z + (Math.sign(Z - r.z) || 1) * 5; // round the rocks, if it can still steer
  for (const o of G.enemies) if (o !== e && o.cart && !o.dead && Math.abs(o.x / PX - X) < 4.6 && Math.abs(o.y / PX - Z) < 2.8) { tx += (X - o.x / PX > 0 ? 1 : -1) * 6; }
  if (c.stall > 0) { c.stall -= dt; tx = X - 14; tz = Z; vmax = 9; } const free = c.reel > 0 ? 0 : 1; c.vx += (clamp((tx - X) * 1.1, -vmax, vmax) - c.vx) * Math.min(1, dt * 2.4) * free; c.vz += (clamp((tz - Z) * 1.4, -lat, lat) - c.vz) * Math.min(1, dt * 3) * free; if (!free) c.vz *= Math.pow(0.35, dt);
  X += (c.vx + e.kbx / PX) * dt; Z += (c.vz + e.kby / PX) * dt; e.kbx *= Math.pow(0.01, dt); e.kby *= Math.pow(0.01, dt); e.x = X * PX; e.y = Z * PX; e.face = 0; roadKeep(e, 60); if (Math.abs(e.y / PX - Z) > 0.05 && c.reel > 0 && Math.abs(c.vz) > 4) { damageEnemy(e, { id: 'wagon', damage: 12, knockback: 0 }, 0, side); c.vz *= -0.5; sfx('thump'); }
  if (e.dead) return; for (const r of CV.props.rocks) if (!r.gone && r.solid && Math.hypot(r.x - X, r.z - Z) < r.s * r.solid + 1.5) { cartHitsRock(e, r); return; }
  if (k) cartMeets(e, dt); if (R.dt > 0) cartHum(e);
}
function callBoard(side) { if (!remarksBusy()) keshSay(boarders().length >= 3 ? 'M69' : side < 0 ? 'M67' : 'M68'); }
function cartHitsRock(e, r) { r.gone = true; r.dirty = true; sandPuffs(r.x, r.z, 16, 2.4, 0.6, 2); shockwave(e.x, e.y, 0.8); shakeCamera(14); sfx('boom'); sfx('thump'); e.hp = 0; killEnemy(e, -1, 0); }
// Buggy against cart: a slide throws it aside, a plain ram shoves it, and it shoves back.
function cartMeets(e, dt) {
  const c = e.cart, k = G.kart, p = G.player, dx = (e.x - p.x) / PX, dz = (e.y - p.y) / PX; c.hitT = (c.hitT || 0) - dt; if (Math.abs(dx) > 3.6 || Math.abs(dz) > 2.15 || c.hitT > 0) return;
  const s = Math.sign(dz) || 1, lat = roadSide(), into = lat * s, slide = (k.drift > 0 || k.hop > 0) && into > 2, high = (k.air || 0) > 0.7; c.hitT = 0.55; const mid = [p.x + dx * PX / 2, p.y + dz * PX / 2];
  if (high) { damageEnemy(e, { id: 'flat', damage: 80, knockback: 0 }, 0, s); if (typeof kartJump === 'function') kartJump(5); hardKnock(e.x, e.y, 0.8); }
  else if (slide || into > (kindly() ? 1.5 : 3.2)) { /* a soft push counts, too */ damageEnemy(e, { id: 'ram', damage: Math.round((slide ? 38 : 25) * gadgetPower()), knockback: 0 }, 0, s); c.vz = s * (slide ? 12 : 7); c.reel = slide ? 0.9 : 0.5; c.bull = rand(3.5, 6); if (slide) hardKnock(e.x, e.y, 0.6); keshLog().said.M18 = 1; }
  else { // it hit you
    p.kby -= s * 620; e.cart.vz = s * 3; c.bull = rand(4.5, 7); const kl = RAID.knocks = (RAID.knocks || []).filter(t => G.time - t < 10); kl.push(G.time); if (kl.length >= 3 && !kindly()) { RAID.knocks = []; buggyBreaks('cart'); } }
  sparks(mid[0], mid[1], '#ffb050', 22, 0.8, 0, s, 1); sandPuffs(mid[0] / PX, mid[1] / PX, 5); shakeCamera(slide ? 13 : 7); sfx('thump'); sfx('crit', slide ? 0.9 : 0.5); if (slide) G.hitStop = 0.05;
}
const roadSide = () => { const k = G.kart; return k ? (k.side !== undefined ? k.side : Math.sin(k.heading) * k.speed) / PX + 0 : 0; };
// What used to be a word in the air (BUMP, CRUNCH, CLANG): the sound that is there already, dust and splinters, a push of the camera, and for
// the hardest ones sixty milliseconds of stillness. k: 0.4 a knock, 1 the hardest.
function hardKnock(x, y, k = 0.6, metal = false) {
  shakeCamera(5 + 5 * k); sandPuffs(x / PX, y / PX, Math.round(4 + 8 * k), 1.4 + k, 0.4, 1 + k); if (metal) sparks(x, y, '#ffcf8a', Math.round(10 + 16 * k), 1.2, 0, 0, 1 + k * 0.6); else burst(x, y, '#8a5f3a', Math.round(6 + 10 * k), 1); if (k >= 0.8) stopTime(0.06);
}
function rideMind(e) { const c = e.on; if (!c || c.dead) { if (!e.dead) { e.hp = 0; killEnemy(e, -1, 0); } return; } e.x = c.x + (-0.55 - (e.seat % 2) * 0.85) * PX; e.y = c.y + (e.seat % 2 ? 0.45 : -0.4) * PX; e.alt = 1.05 + c.cart.crew.length * 0; e.face = lerpAngle(e.face, c.cart.side > 0 ? -1.2 : 1.2, 0.2); }
function hopAboard(e, x, side) { e.road = 'hop'; e.over = true; const z = CV.mid + side * rand(1.2, 1.9); e.hop = { t: 0, T: 0.62, x0: e.x, y0: e.y, h0: e.alt, x1: clamp(x, 35.5, 102) * PX, y1: z * PX }; sfx('dash', 0.4); }
function hopMind(e, dt) {
  const h = e.hop; h.t += dt; const k = Math.min(1, h.t / h.T); e.x = mix(h.x0, h.x1, k); e.y = mix(h.y0, h.y1, k); e.alt = mix(h.h0, h.h1 ?? CV.h, k) + Math.sin(k * Math.PI) * (h.arc ?? 1.3) - deckAt(e.x / PX, e.y / PX); e.face = Math.atan2(h.y1 - h.y0, h.x1 - h.x0);
  if (k < 1) return; delete e.alt; delete e.hop; e.over = false; e.deck = h.deck || 1; e.road = undefined; e.atkCd = 0.7; burst(e.x, e.y, '#e2bb84', 8, 0.15); sfx('land', 0.4); keshOnce('M07'); RAID.boarded = (RAID.boarded || 0) + 1;
  if (e.deck === 1 && e.type.id === 'sand_raider' && !e.fighter && (RAID.boarded % 2 === 0 || RAID.wantJar) && e.x / PX > 76.5 && boarders().filter(q => q.road === 'jar').length < 2) e.road = 'jar';
}
// A raider who wants a jar: walk up, lift, carry it slowly to the rail. A bump and the jar is safe.
function jarMind(e, dt) {
  const p = G.player, d = dist(e.x, e.y, p.x, p.y), J = e.jar, sp = e.type.speed * dial('speed', 4) / PX; e.windT = e.strikeT = 0; if (e.stunT > 0) { e.stunT -= dt; return true; }
  if (J && (d < e.r + p.r + 20 && !p.over && p.deck === 1 || e.hurtT > 0)) { J.at = 'back'; J.t = 0; J.from = [e.x / PX, 1.5, e.y / PX]; e.jar = null; e.road = undefined; e.stunT = 1.1; e.bumped = 1; RAID.saved++; keshLog().jars = (keshLog().jars || 0) + 1; G.prog.gold += 20; hardKnock(e.x, e.y, 0.4); sfx('coin'); sfx('thump', 0.6); return true; }
  let tx, tz, slow = 1;
  if (!J) { let best = null; for (const j of RAID.jars) if (j.at === 'rack' && (!j.want || j.want === e || j.want.dead)) { const q = Math.abs(j.x - e.x / PX) + Math.random() * 0.01; if (!best || q < best.q) best = { j, q }; } if (!best) { e.road = undefined; if (G.kart || p.deck !== 1) { overRail(e, 0, Math.sign(e.y / PX - CV.mid) || 1); return true; } return false; } const j = best.j; j.want = e; tx = j.x; tz = CV.mid + Math.sign(j.z - CV.mid) * 1.25; if (Math.hypot(tx - e.x / PX, tz - e.y / PX) < 0.35) { e.lift = (e.lift || 0) + dt; e.face = Math.atan2(j.z - tz, 0.01); e.atkAnim = 0.12; if (e.lift > 0.8) { e.jar = j; j.at = 'carry'; j.by = e; e.lift = 0; e.out = Math.sign(j.z - CV.mid); keshOnce('M08'); } return true; } }
  else { tx = e.x / PX > 86 ? 92.4 : 77.6; const at = Math.abs(tx - e.x / PX) < 0.6; tz = at ? CV.mid + e.out * 2.6 : CV.mid + e.out * 0.6; slow = 0.42; if (at && Math.abs(tz - e.y / PX) < 0.4) { J.at = 'gone'; RAID.lost++; jarFlies(J, e); e.dead = e.gone = true; RAID.leapers = (RAID.leapers || 0) + 1; e.out2 = e.out; sfx('dash', 0.4); return true; } }
  const mx = tx - e.x / PX, mz = tz - e.y / PX, l = Math.hypot(mx, mz) || 1, s = Math.min(l, sp * slow * dt); e.x += mx / l * s * PX + e.kbx * dt; e.y += mz / l * s * PX + e.kby * dt; e.kbx *= Math.pow(0.002, dt); e.kby *= Math.pow(0.002, dt); e.face = lerpAngle(e.face, Math.atan2(mz, mx), Math.min(1, dt * 9)); keepOnLand(e); return true;
}
// Raiders do not fight under the awning, and Zara's broom is quicker than it looks.
function awningRule(e, dt) {
  const p = G.player, x = e.x / PX - WAGON.shop; if (underAwning(p) && Math.abs(x) < 7) { e.atkCd = Math.max(e.atkCd, 0.6); e.windT = e.strikeT = 0; e.aimed = false; e.shootT = Math.max(e.shootT, 1); if (Math.abs(x) < 6.4) e.x += Math.sign(x || 1) * dt * 150; if (e.type.id === 'sand_raider' && !e.road && x > 0) e.road = 'jar'; }
  const z = npcPos(NPC_BY_ID.zara); if (RAID.broom <= 0 && dist(e.x, e.y, z.x, z.y) < 95) { RAID.broom = 14; sfx('swing'); sfx('thump'); hardKnock(e.x, e.y, 0.5); e.hp = 0; killEnemy(e, 0.2, e.y > z.y ? 1 : -1); }
}

// ---------- Over the rail ----------

// Called by roadKeep (js/convoy.js) when somebody is pushed against the rope: hard enough, and over they go.
function overRail(e, ox, oz) { if (e.dead || e.type.boss || !e.raider && !e.type.human) return false; e.hp = 0; e.sideX = ox; e.sideZ = oz; killEnemy(e, ox, oz); return true; }
// The body of somebody who leaves the game on Kesh (js/render3d.js asks before it lets it fall down). True: taken.
function takeView(e, v) {
  if (!onRoad() || !e.type || e.type.boss || G.cine && !v.visible) return false; if (!(e.hp <= 0) && !e.gone) return false; const y = e.y / PX, x = e.x / PX, base = e.alt !== undefined ? e.alt + deckAt(x, y) : deckAt(x, y); setFlash(v, false);
  if (e.cart) { if (e.gone) return false; const d = v.userData.driver; if (d) { v.userData.driver = null; const s = Math.sign(y - CV.mid) || 1; v.updateMatrixWorld(true); R.scene.attach(d); d.scale.setScalar(d.scale.x); RAID.fly.push({ v: d, x: d.position.x, y: 1.5, z: d.position.z, vx: 2.5, vz: (G.kart ? Math.sign(y - G.player.y / PX || 1) : s) * rand(2.5, 4), vy: 8.5, t: 0, spin: rand(6, 9) * (Math.random() < 0.5 ? 1 : -1), r: 0, seed: Math.random() * 9 }); yell(); } RAID.fly.push({ v, cart: 1, x, y: 0, z: y, vx: e.cart.vx - 3, vz: e.cart.vz * 0.6, t: 0 }); return true; } if (v.userData.kind !== 'human') return false;
  const on2 = e.deck === 2, mid = on2 ? SMOKE.z : CV.mid; let oz = e.sideZ || e.out2 || Math.sign((e.killY || 0) * 2 + (y - mid) / 3) || 1, ox = e.sideX || 0; const edge = ox ? 1.4 : base > 1 ? (on2 ? SMOKE.half[1] : 3) - (y - mid) * oz + 0.9 : 0.6, T = 0.55 + edge * 0.05;
  RAID.fly.push({ v, x, y: base, z: y, vx: ox ? ox * 5 : rand(-1, 1), vz: ox ? 0 : oz * Math.max(3.4, edge / T), vy: 4.4 + edge * 0.35, t: 0, spin: rand(5, 8) * (Math.random() < 0.5 ? 1 : -1), jar: e.gone && e.jar, r: 0, seed: Math.random() * 9 }); yell(); return true;
}
function jarFlies(J, e) { J.fly = { x: e.x / PX, y: CV.h + 1.4, z: e.y / PX, vx: 0, vy: 3, vz: e.out * 4.5 }; J.backT = 22; }
// Whoever is on the way over the rail when the world is left goes with it.
function raidersGone() { for (const f of RAID.fly) { R.scene.remove(f.v); freeView(f.v); } RAID.fly = []; }
function viewRaid(dt) {
  if (!RAID.jarView || RAID.world !== R.world) return; const v = G.roll.v, m = cvD, V = RAID.jarView; viewClouds(dt);
  for (let i = RAID.fly.length - 1; i >= 0; i--) { const f = RAID.fly[i]; f.t += dt; let gone = f.x < -45 || f.t > 14;
    if (f.cart) { f.vx += (-9 - f.vx) * dt * 0.9; f.x += f.vx * dt; f.z += f.vz * dt; f.vz *= Math.pow(0.4, dt); f.v.position.set(f.x, 0.05 * Math.abs(Math.sin(f.t * 21)), f.z); f.v.rotation.z = 0.12 * Math.sin(f.t * 9) + Math.min(0.2, f.t * 0.1); f.v.userData.wheels.forEach((w, k) => { w.rotation.x = CV.at / 0.62; if (k === 1) { w.position.x = 1.05 + f.t * 1.5; w.position.y = Math.max(0.6, 0.6 + 2.6 * f.t - 4 * f.t * f.t); w.rotation.z = f.t * 2; } }); if (dt && Math.random() < 0.9) soot(f.x + rand(-1, 1.5), 1.6, f.z + rand(-0.6, 0.6), 1.5); }
    else { const land = f.y <= 0.02 && f.vy < 0; if (!land) { f.vy -= 14 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.r += f.spin * dt; if (f.y <= (f.vy < 0 ? 0.02 : 0)) { f.y = 0; f.vy = -1; f.hit = f.t; sandPuffs(f.x, f.z, 7); } }
      else { const s = f.t - f.hit; f.x -= v * dt * (s < 2.2 ? 0.26 + 0.12 * s : Math.min(1, 0.52 + (s - 2.2) * 0.5)); // he rolls along for a while, so that everybody sees the fist
        f.z += f.vz * dt * Math.max(0, 1 - s * 2); f.roll = s < 0.8 ? f.spin * s * 1.2 : 0; if (dt && s < 0.9 && Math.random() < 0.8) roadPuff(f.x, f.z, 1); if (v < 1 && s > 5) gone = true; }
      const s = f.hit !== undefined ? f.t - f.hit : -1, up = s > 0.75; f.v.position.set(f.x, f.y - deckAt(f.x, f.z) + (up ? 0 : 0.5), f.z); f.v.rotation.set(up ? 0 : (s < 0 ? f.r : f.r + (f.roll || 0)), up ? 0 : f.v.rotation.y, 0, 'YXZ'); if (up) f.v.rotation.y = Math.PI / 2; const q = (f.t * 1.6 + f.seed) % 1; if (f.v.userData.anim) /* a driver who is thrown before his real body has come flies as he is */ animatePerson(f.v, up ? 1 - q : 0, viewTime(), up ? { speed: 0 } : { swim: true, speed: 1 }); f.v.visible = true; }
    if (gone) { R.scene.remove(f.v); freeView(f.v); RAID.fly.splice(i, 1); } }
  // The jars: in the rack, on a shoulder, on their way back, or gone.
  RAID.jars.forEach((j, i) => { let x = j.x, y = 0.17, z = j.z, r = 0, s = 1; if (j.at === 'carry') { const e = j.by; if (e.dead) { if (j.at === 'carry') { j.at = 'back'; j.t = 0; j.from = [e.x / PX, 1.2, e.y / PX]; RAID.saved++; G.prog.gold += 20; } } else { x = e.x / PX + Math.cos(e.face) * 0.1; z = e.y / PX + Math.sin(e.face) * 0.1; y = 1.62 + 0.03 * Math.sin(CV.t * 9); r = 0.2; } }
    if (j.at === 'back') { j.t += dt; const k = Math.min(1, j.t / 0.7), h = jarHome(i); x = mix(j.from[0], h.x, k); z = mix(j.from[2], h.z, k); y = mix(j.from[1], 0.17, k) + 1.3 * Math.sin(k * Math.PI); r = k * TAU; if (k >= 1) { j.at = 'rack'; j.want = null; sfx('land', 0.4); } }
    if (j.at === 'gone') { const f = j.fly; if (f) { if (f.y > 0.3) f.vy -= 13 * dt; else { f.vy = 0; f.y = 0.3; f.x -= v * dt; } f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt * (f.y > 0.3 ? 1 : 0); x = f.x; y = f.y - deckAt(f.x, f.z); z = f.z; r = CV.t * 4; if (f.x < -40) j.fly = null; } else s = 0.001; }
    m.position.set(x, y, z); m.rotation.set(0, i * 1.7, r); m.scale.setScalar(s); m.updateMatrix(); V.setMatrixAt(i, m.matrix); }); V.instanceMatrix.needsUpdate = true; drawSlate();
}
let cartHumAt = 0;
function cartHum(e) { const d = dist(e.x, e.y, G.player.x, G.player.y) / PX; if (RAID.humT !== G.time) { RAID.humT = G.time; RAID.humD = 99; } if (d < RAID.humD) { RAID.humD = d; const k = clamp(1 - d / 42, 0, 1), cam = R.cam.yaw, a = Math.atan2(e.y - G.player.y, e.x - G.player.x) - cam; hum('raid-cart', { type: 'sawtooth', freq: 46 + 9 * Math.sin(G.time * 7 + e.seed) + e.cart.vx, gain: 0.11 * k * k, filter: 260 + 500 * k, rough: 0.5, pan: Math.sin(a) * 0.7 }); cartHumAt = G.time; } }

// ---------- Every step ----------

function stepRaid(dt) {
  if (RAID.world !== R.world) { if (CV.world !== R.world) return; RAID.world = R.world; RAID.fly = []; RAID.live = false; RAID.quiet = 7; RAID.n = 0; RAID.saved = 0; RAID.lost = 0; RAID.done = null; RAID.knocks = []; buildJars(); buildClouds(); }
  const p = G.player; RAID.broom -= dt; stepDirector(dt); if (!keshLog().said.M74 && !remarksBusy() && boarders().some(e => e.type.id === 'raider_cook')) keshOnce('M74'); if (RAID.humT !== undefined && G.time - cartHumAt > 0.3) { humStop('raid-cart'); RAID.humT = undefined; }
  if (underAwning(p) && p.hp > 0 && p.hp < maxHp()) p.hp = Math.min(maxHp(), p.hp + maxHp() * 0.08 * dt);
  for (const e of boarders()) if (!e.over && !e.type.boss) awningRule(e, dt);
  for (const j of RAID.jars) if (j.at === 'gone' && (j.backT = (j.backT || 0) - dt) < 0) { j.at = 'rack'; j.want = null; } // Zara has more of them than she says
  if (rolling()) for (const q of G.pickups) if (!onDeck(q.x / PX, q.y / PX) && q.t > 0.4 && !SMOKE.on) { const d = dist(q.x, q.y, p.x, p.y) || 1, s = Math.min(d, 1000 * dt); q.x += (p.x - q.x) / d * s; q.y += (p.y - q.y) / d * s; } // coins on moving sand would be gone: they come to you
}
