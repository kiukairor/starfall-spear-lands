// Verdant: nobody is beaten here. Five friends, each made in a way of its own, and each understood by watching:
//   the cub (crouch and keep still) · the lizard people (answer a drum, js/drum.js) · the hive (a blue lily from the bottom of the lake)
//   the sporelings (hide and seek) · the moss-back (climb it and scratch where the ear points)
// Whoever is a friend walks in the queue (js/line.js). Then the pot, the Queen and the cure: js/greenend.js. The flower that catches the
// Lumen: js/flower.js. What there is for the curious: js/greenmore.js.
// All of it lives in the save (chapterOf('verdant')): any order works, and a game that is long past this world still gets everything.

const GREEN_SAYS = {
  V11: ['aria', 'Too fast. It thinks you are chasing. Wait, and let it be the brave one.'],
  V12: ['aria', 'Do not move. I am not even breathing, and I do not breathe.'],
  V13: ['aria', 'It likes the bow. Of course it likes the bow.'],
  V15: ['kiri', 'They do not talk to people who cannot keep time. Listen first. Then answer.'],
  V16: ['kiri', 'Slower. Watch their heads. The head goes down on the low drum.'],
  V17: ['kiri', 'Huh. They never let me have a drum.'],
  V19: ['aria', 'It is showing you where the food is. It has been showing somebody for days.'],
  V20: ['aria', 'There. The blue one. Flowers that grow at the bottom of lakes. This world.'],
  V21: ['aria', 'Gold, all of them. That hum is the nicest thing I have heard in any age.'],
  V23: ['aria', 'Zapachou is pointing. He has never pointed before. He is very proud.'],
  V24: ['aria', 'Found one! It is delighted. I do not think they understand this game.'],
  V25: ['aria', 'Three out of three. They want to play again. They will always want to play again.'],
  V27: ['aria', 'Its ear is pointing. Left a bit. There.'],
  V28: ['aria', 'Not there. It sighed. I felt that sigh from up here.'],
  V29: ['aria', 'It has fallen over. It is fine. It is better than fine.'],
  V30: ['nalu', 'You went out alone. You have come back a parade.'],
  V31: ['aria', 'They are all crouching. Even the big one. It thinks it is hidden.'],
  V32: ['aria', 'They are waiting on the bank, in order of size. Do not laugh, you will swallow water.'],
  V33: ['aria', 'Stop more slowly next time. There are five of them behind you.'],
  V45: ['aria', 'They have left its place free. I am not going to say anything about that.'],
  pumps: ['aria', 'Pumps... In a time without machines. Voss was here before us.'],
};
const GREEN = { world: null, t: 0, cub: null, lizards: [], drones: [], spores: [], moss: null, queen: null };
const greenChapter = () => chapterOf('verdant');
const greenLevel = () => (challenge() === CHALLENGE.gentle ? 0 : challenge() === CHALLENGE.breaker ? 2 : 1); // 4 / 6 / 9 seconds, 3 / 4 / 5 beats ...
function greenSay(id) { const c = greenChapter(), s = c.said || (c.said = {}); if (s[id]) return false; s[id] = 1; remark(GREEN_SAYS[id]); return true; }
const greenHero = () => ({ x: G.player.x / PX, z: G.player.y / PX });
const greenFree = () => !G.cine && !G.dialogue && !G.flight && !G.aboard && !(G.landT > 0) && !G.kart;
const greenPals = ['v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch'];
const greenCount = () => greenPals.filter(chapterHas).length;

// Places, in metres. Each is moved a little if a tree happens to stand there.
const GREEN_AT = { cub: [73.4, 23.2], fire: [113, 16.4], hive: [120.6, 37.6], ring: [124, 86], moss: [97.6, 108.2], pot: [90.4, 101.6], queen: [118, 118] };
const GREEN_SPOT = {};
function greenSpot(key) { return GREEN_SPOT[key] || (GREEN_SPOT[key] = greenClear(...GREEN_AT[key], key === 'moss' || key === 'fire' ? 0.4 : 0.7)); }
function greenClear(x, z, r = 0.5) { for (let i = 0; i < 60; i++) { const a = i * 2.4, d = 0.16 * Math.sqrt(i) * (i ? 1.6 : 0), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!blockedAt(X * PX, Z * PX, r * PX) && waterDepthAt(X * PX, Z * PX) < 0.05) return { x: X, z: Z }; } return { x, z }; }
// Ferns where the cub hides, put there with the rest of the scenery (js/world.js, prepareZones).
function greenScenery() { const z = ZONE_BY_ID.deep_jungle, rnd = seededRandom(77), [cx, cz] = GREEN_AT.cub; for (let i = 0; i < 16; i++) { const a = rnd() * TAU, d = 0.5 + rnd() * 1.7; z.decorItems.push({ x: (cx + Math.cos(a) * d) * PX, y: (cz + Math.sin(a) * d) * PX, kind: 'fern', size: 0.9 + rnd() * 0.7, rot: rnd() * TAU, color: '#ffffff' }); } }

// Where Nalu and Kiri are, and when. Everybody else asks js/story.js.
function greenPos(n) {
  if (n.id !== 'nalu' && n.id !== 'kiri' || !G.prog || !G.planet || G.planet.id !== 'verdant') return null; const at = (x, z) => ({ x: x * PX, y: z * PX }), v = chapterHas; if (n.id === 'nalu' && GREEN.naluAt) return at(GREEN.naluAt.x, GREEN.naluAt.z); if (n.id === 'nalu' && !v('v_nalu')) { const f = naluFoot(); return at(f.x, f.z); }
  if (n.id === 'nalu') { if (v('v_itch') && !v('v_queen') && greenCount() === 5) { if (v('v_pot')) { const q = greenSpot('queen'), P = greenSpot('pot'), a = Math.atan2(P.z - q.z, P.x - q.x) + 0.62, c = GREEN.naluQ || (GREEN.naluQ = greenClear(q.x + Math.cos(a) * 10.5, q.z + Math.sin(a) * 10.5, 0.5)); return at(c.x, c.z); } const p = greenSpot('pot'); return at(p.x - 1.1, p.z - 1.2); } return null; }
  if (!v('v_nalu')) return null; if (!v('v_drum')) { const f = greenSpot('fire'); const q = greenClear(f.x - 0.6, f.z + 4.9, 0.4); return at(q.x, q.z); } return at(67.9, 31.6); // later she sits by the Spear in the Stump and reads the ground
}

// ---------- Everybody comes to life when the world is loaded ----------

function greenBuild() {
  GREEN.naluQ = null; loadMoss(); loadCub(); GREEN.rich = chapterHas('v_queen') ? 1 : 0; stormBuild();
  gfClear(); GREEN.world = R.world; GREEN.t = 0; for (const k in GREEN_SPOT) delete GREEN_SPOT[k]; Object.assign(GREEN, { C: null, L: null, H: null, M: null, P: null, Q: null, hold: null, props: [], walls: [], hat: null }); G.holdHero = null; drumStop(true);
  LINE.world = R.world; LINE.list.length = 0; LINE.posts = LINE.bank = null; LINE.trail = []; LINE.gap = 0; LINE.event = greenTogether; const p = G.player, v = chapterHas, h = greenHero(), near = i => ({ x: h.x - 2 - i * 1.3, z: h.z + 1.5 + (i % 2) }), over = v('v_queen');
  { const q = greenSpot('cub'); GREEN.cub = gfAdd('cub', q.x, q.z, { hx: q.x, hz: q.z, a: 2.4 }); }
  const f = greenSpot('fire'); GREEN.lizards = Array.from({ length: 6 }, (_, i) => { const a = -0.9 + i * 0.62 - 0.65, r = i % 2 ? 3.0 : 2.45; return gfAdd('lizard', f.x + Math.cos(a) * r, f.z + Math.sin(a) * r, { a: a + Math.PI, hx: f.x + Math.cos(a) * r, hz: f.z + Math.sin(a) * r, home: a, size: 0.8 + (i * 7 % 4) * 0.05, pack: i === 0 ? '#e07a2a' : null, drum: false }); });
  const hv = greenSpot('hive'); GREEN.drones = Array.from({ length: 6 }, (_, i) => gfAdd('drone', hv.x + 2, hv.z, { size: 0.8 + (i % 3) * 0.12, grey: over || v('v_lily') ? 0 : 1, turn: i / 6 * TAU, up: (i % 3) * 0.5 }));
  const g = greenSpot('ring'); GREEN.spores = Array.from({ length: 6 }, (_, i) => gfAdd('spore', g.x + Math.cos(i * 1.05) * 2.4, g.z + Math.sin(i * 1.05) * 2.4, { size: [0.4, 0.5, 0.46, 0.56, 0.44, 0.52][i], hide: i < 3, t: i * 0.7 }));
  { const m = greenSpot('moss'); GREEN.moss = gfAdd('moss', m.x, m.z, { a: 0.72 }); }
  { const q = greenSpot('queen'); GREEN.queen = gfAdd('queen', q.x, q.z, { a: Math.PI, size: over ? QUEEN.small : QUEEN.big, grey: over ? 0 : 1, up: over ? 0 : 1.3 }); }
  const joins = [[GREEN.spores[0], 'v_hide', 0.4], [GREEN.cub, 'v_cub', 0.55], [GREEN.lizards[0], 'v_drum', 1], [GREEN.drones[0], 'v_lily', 1.2], [GREEN.moss, 'v_itch', 5]]; let n = 0;
  for (const [q, id, size] of joins) if (v(id) && !(q.kind === 'moss' && over)) { Object.assign(q, near(n++)); if (q.kind === 'moss') { q.x -= 4; } q.grey = 0; lineJoin(q, size); }
  if (over) { const q = greenSpot('queen'); GREEN.moss.x = q.x - 1.4; GREEN.moss.z = q.z - 2.6; GREEN.moss.a = 0.2; GREEN.moss.sit = 1; GREEN.moss.rest = 1; GREEN.moss.act = 'sit'; LINE.gap = GREEN_GAP; }
  greenProps(); greenMoreBuild(); flowerBuild(); track(GREEN.hiveMat); track(GREEN.S.mat);
}
const GREEN_GAP = 5.2; // the place of the moss-back in the queue, once it has stayed behind

// What stands about: the drums and the fire, the hive, the mushrooms, the tree the moss-back has nearly rubbed flat, the pot.
function greenProp(g, x, z) { g.position.set(x, 0, z); g.traverse(o => { if (o.isMesh && !o.userData.bare) o.castShadow = o.receiveShadow = true; }); R.world.add(g); GREEN.props.push(g); return g; }
function greenProps() {
  const f = greenSpot('fire'), P = GREEN.P = {}; { const g = new THREE.Group(), stone = mat('#8a8578', { rough: 0.95 }), log = mat('#4a2f1c', { rough: 1 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, s = mesh(geo('gf-stone', () => lumpy(0.16, 0.18, 5, 1)), stone, Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62, g); s.rotation.y = a * 3; } for (let i = 0; i < 4; i++) { const l = mesh(geo('gf-log', () => new THREE.CylinderGeometry(0.07, 0.08, 0.9, 7)), log, 0, 0.14, 0, g); l.rotation.set(1.35, i * 0.8, 0, 'YXZ'); }
    P.flames = [0, 1, 2].map(i => { const m = mesh(geo('gf-flame', () => { const q = new THREE.ConeGeometry(0.16, 0.7, 7, 3, true); q.translate(0, 0.35, 0); return q; }), mat(['#ffb040', '#ff7a2a', '#ffe08a'][i], { basic: true }), 0, 0.1, 0, g); m.userData.bare = 1; return m; }); P.fire = glow('#ff9a40', 4.2, 0, 0.7, 0, g, 0.7); greenProp(g, f.x, f.z); }
  GREEN.drums = [0, 1, 2].map(i => { const a = [Math.PI * 0.72, Math.PI * 1.02, Math.PI * 0.86][i], r = 1.55, d = gfDrumShape(i === 2 ? 0.34 : 0.3, i === 2 ? 0.42 : 0.5 - i * 0.12, ['#3d6fb0', '#d0722a', '#a8286a'][i]); return greenProp(d, f.x + Math.cos(a) * r, f.z + Math.sin(a) * r); }); GREEN.lizards.forEach((q, i) => { if (i < 3) return; });
  greenHiveBuild(); greenShroomsBuild();
  { const m = greenSpot('moss'), at = mossWorld({ x: m.x, z: m.z, a: 0.72 }, 1.95, 0), g = new THREE.Group(), bark = mat('#6a5138', { rough: 1 }), t = mesh(geo('gf-rubbed', () => new THREE.CylinderGeometry(0.2, 0.34, 5.6, 10, 4)), bark, 0, 2.2, 0, g); t.position.set(0, 0, 0); t.geometry.boundingBox || t.geometry.computeBoundingBox(); const piv = pivot(0, 0, 0, g); g.remove(t); t.position.y = 2.5; piv.add(t); for (let i = 0; i < 7; i++) { const l = mesh(geo('gf-leafy', () => lumpy(0.7, 0.2, 9, 2)), mat('#5f8a3a', { rough: 1 }), Math.cos(i * 2.4) * 0.7, 5 + (i % 3) * 0.35, Math.sin(i * 2.4) * 0.7, piv); l.scale.y = 0.55; } P.rubbed = piv; piv.rotation.order = 'YXZ'; piv.rotation.y = Math.PI / 2 - 0.72; greenProp(g, at.x, at.z); }
  greenPotBuild();
  if (!chapterHas('v_itch')) { const M = GREEN.moss; for (const [lx, lz, r] of [[0, 0.9, 1.4], [0, -0.7, 1.4], [0, 2.4, 0.9], [0, -2.4, 0.5], [0, -3, 0.42], [1.7, 0.4, 0.7], [-1.9, 0.2, 1.1]]) { const w = mossWorld(M, lx, lz), c = { x: w.x * PX, y: w.z * PX, r: r * PX, full: r * PX }; addCollider(c); GREEN.walls.push(c); } }
}
const greenWalls = on => { for (const c of GREEN.walls) c.r = on ? c.full : -1e4; };

// ---------- 1. The cub: keep still ----------

function stepCub(dt) {
  const q = GREEN.cub; if (chapterHas('v_cub')) return; const C = GREEN.C || (GREEN.C = { k: 0, flee: 0, sniff: 0, seen: 0 }), h = greenHero(), d = Math.hypot(h.x - q.hx, h.z - q.hz), dn = Math.hypot(h.x - q.x, h.z - q.z), v = LINE.heroV, still = G.sneak && v < 0.35 && !G.kart, zap = zapWith();
  q.look = d < 16 && C.flee <= 0 ? h : null; q.peeks = !C.sniff && !still && C.k <= 0; q.tail = damp(q.tail || 0, C.sniff ? 0.6 : d < 30 ? 1.25 : 0.7, 3, dt); C.bloom = damp(C.bloom || 0, still && d < 14 ? 0.12 + C.k * 0.88 : 0, 4, dt);
  if (C.flee > 0) { C.flee -= dt; if (C.flee > 7.5) { const a = Math.atan2(q.z - h.z, q.x - h.x); gfWalk(q, q.x + Math.cos(a) * 3, q.z + Math.sin(a) * 3, 6.6, dt); q.low = 0; } else { q.on = Math.hypot(q.x - q.hx, q.z - q.hz) < 0.6 || lineSeen(q.x, q.z) && C.flee > 6; if (!q.on || C.flee < 6.4) { q.x = q.hx; q.z = q.hz; q.act = 'stand'; q.low = 1; } } if (C.flee <= 0) q.on = true; return; }
  const running = v > 3.4 && dn < 6.2 || dn < 1.8 && v > 1.4 && !C.sniff; if (running && !C.sniff) { C.flee = 10; C.k = 0; gfVoice(q, 'shy'); puff(q.x * PX, q.z * PX, '#dfe8d0'); greenSay('V11'); return; }
  if (C.sniff) { // at the boot: it smells it, looks up, and bats the bow
    C.sniff += dt; q.a = lerpAngle(q.a, gfToHero(q), Math.min(1, dt * 8)); q.low = damp(q.low, C.sniff < 1.5 ? 0.6 : 0, 6, dt); q.nodTo = C.sniff < 1.4 ? 0.7 + Math.sin(C.sniff * 14) * 0.18 : -0.35; q.act = 'stand'; q.v = 0; if (C.sniff < 1.5 && !q.clip) q.clip = { name: 'sniff' }; else if (C.sniff > 1.6 && q.clip && q.clip.name === 'sniff') q.clip = { name: 'reach', once: true };
    if (C.sniff > 2.0 && !C.bat) { C.bat = 1; q.paw = 1; gfVoice(q); bowSwing(); } if (C.sniff > 2.8 && C.bat === 1) { C.bat = 2; q.paw = 1; gfVoice(q, 'glad'); bowSwing(); burst(q.x * PX, q.z * PX, '#fff0b0', 12, 0.8); }
    if (C.sniff > 4.1) { q.clip = null; q.nodTo = 0; q.look = null; C.bloom = 0; lineJoin(q, 0.55); chapterMark('v_cub'); greenSay('V13'); } return;
  }
  if (still && d < 14) { C.k = Math.min(1, C.k + dt / ([4, 6, 9][greenLevel()] * (zap ? 0.5 : 1))); C.wait = (C.wait || 0) + dt; } else { if (C.k > 0.12) { gfVoice(q, 'shy'); C.back = 0.5; } if (v > 0.35 || !G.sneak) C.k = 0; }
  // Nearer in four small runs; between them the head goes up, and down.
  const n = Math.min(4, Math.floor(C.k * 4 + 1e-6)), f = C.k * 4 - n, goal = [0.12, 0.36, 0.62, 0.84, 1][C.k > 0 ? n : 0] * (C.k > 0 ? 1 : 0), stop = 0.95, R0 = Math.max(0.1, d - stop), a = Math.atan2(h.z - q.hz, h.x - q.hx), tx = q.hx + Math.cos(a) * R0 * goal, tz = q.hz + Math.sin(a) * R0 * goal, gap = Math.hypot(tx - q.x, tz - q.z);
  if (C.back > 0) { C.back -= dt; const b = Math.atan2(q.hz - q.z, q.hx - q.x); gfWalk(q, q.x + Math.cos(b) * 2, q.z + Math.sin(b) * 2, 4.5, dt); return; }
  if (gap > 0.12) { gfWalk(q, tx, tz, C.k > 0 ? Math.max(1.5, R0 * 0.5) : 3, dt); q.low = damp(q.low, 0.8, 8, dt); } else { q.act = 'stand'; q.v = 0; gfTurn(q, d < 18 ? gfToHero(q) : q.a, dt); q.low = damp(q.low, C.k > 0 && f > 0.55 ? 0.05 : d < 16 && Math.sin(GREEN.t * 0.9) > 0.5 && !still ? 0.35 : 1, 6, dt); }
  if (C.k >= 1 && gap < 0.4) { C.sniff = 0.01; greenSay('V12'); }
  if (d < 14 && !still && !C.told && (C.near = (C.near || 0) + dt) > 14) { C.told = 1; lesson('crouch', `${K('v')} · crouch down, and wait`, 9); }
}
// Small flowers open round a hero who keeps still, one after the other, and shut when they move.
function viewBlooms(dt) {
  const k = GREEN.C && GREEN.C.bloom || 0; if (!GREEN.blooms) { if (k < 0.02) return; const list = []; for (let i = 0; i < 6; i++) { const p = new THREE.SphereGeometry(0.06, 7, 5); p.scale(0.62, 0.22, 1); p.translate(0, 0, 0.07); p.rotateX(-0.5); p.rotateY(i / 6 * TAU); p.translate(0, 0.13, 0); list.push(dvTint(p, '#ffffff', '#fff4ff')); } const c = new THREE.SphereGeometry(0.034, 8, 6); c.translate(0, 0.14, 0); list.push(dvTint(c, '#ffc23a')); const s = new THREE.CylinderGeometry(0.008, 0.012, 0.14, 5); s.translate(0, 0.07, 0); list.push(dvTint(s, '#4f7a34')); const m = GREEN.blooms = new THREE.InstancedMesh(dvJoin(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 18); m.frustumCulled = false; m.receiveShadow = true; const col = new THREE.Color(); for (let i = 0; i < 18; i++) m.setColorAt(i, col.set(['#ff9ab8', '#9ac0ff', '#ffd98a', '#d8a0ff', '#ffffff'][i % 5])); }
  const m = GREEN.blooms; if (m.parent !== R.world) R.world.add(m); m.visible = k > 0.02; if (!m.visible) { GREEN.bloomAt = null; return; } const b = GREEN.bloomAt || (GREEN.bloomAt = greenHero());
  for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.55 + (i % 3) * 0.24 + i * 0.012, s = easeIO(clamp(k * 20 - i, 0, 1)) * (1 + (i % 4) * 0.18); dummy.position.set(b.x + Math.cos(a) * r, 0, b.z + Math.sin(a) * r); dummy.rotation.set(0, a, Math.sin(GREEN.t * 1.7 + i) * 0.1); dummy.scale.setScalar(Math.max(0.001, s)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true; dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
}

// ---------- 2. The lizard people: answer a drum ----------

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
    for (const q of GREEN.lizards) { q.cheer = 1.6; q.hop = 0.68; } gfVoice(GREEN.lizards[1], 'glad'); burst(at.x * PX, at.z * PX, '#ffb060', 22, 1);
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
  for (let i = 0; i < 9; i++) { const t = i / 8, r = 0.35 + 0.95 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.93), s = new THREE.TorusGeometry(Math.max(0.12, r), 0.24, 8, 26); s.rotateX(Math.PI / 2); s.scale(1, 0.92, 1); s.translate(Math.sin(i * 1.7) * 0.05, 0.2 + i * 0.33, Math.cos(i * 1.3) * 0.05); list.push(dvTint(s, i % 2 ? '#b8802a' : '#d8a040', i % 2 ? '#d09a3c' : '#f0c060', 0.12)); }
  const top = new THREE.SphereGeometry(0.34, 16, 10); top.translate(0, 3.05, 0); list.push(dvTint(top, '#d09a3c', '#f0c868', 0.1)); for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.4, y = 0.55 + i * 0.32, t = (y - 0.2) / 2.64, r = 0.35 + 0.95 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.93) + 0.17, h = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 6); h.rotateX(Math.PI / 2); h.rotateY(Math.PI / 2 - a); h.translate(Math.cos(a) * r, y, Math.sin(a) * r); list.push(dvTint(h, '#2a1808')); }
  const nest = new THREE.Mesh(dvJoin(list), M); g.add(nest); GREEN.honey = [0, 1, 2, 3, 4].map(i => { const a = i * 1.3 + 0.8, m = mesh(geo('gf-honey', () => { const s = new THREE.CapsuleGeometry(0.05, 0.4, 4, 8); s.translate(0, -0.25, 0); return s; }), mat('#ffb526', { rough: 0.15, glow: '#a05a00' }), Math.cos(a) * 1.42, 1.5 + (i % 3) * 0.3, Math.sin(a) * 1.42, g); return m; }); GREEN.hiveGlow = glow('#ffc850', 5.5, 0, 1.8, 0, g, 0); greenProp(g, q.x, q.z); GREEN.hiveK = done ? 1 : 0; for (const c of [{ x: q.x * PX, y: q.z * PX, r: 1.35 * PX }]) addCollider(c);
  const h = greenLake(); if (h) { FINDS.find(f => f.id === 'vl_lily').d = [2.5, 3.2, 3.8][greenLevel()]; h.finds = null; if (done || greenChapter().lily) G.prog.found.vl_lily = 1; }
}
function stepHive(dt) {
  const c = greenChapter(), done = chapterHas('v_lily'), q0 = greenSpot('hive'), h = greenHero(), L = greenLake(), H = GREEN.H || (GREEN.H = { t: 0, wake: 0, hum: 0 }), d = Math.hypot(h.x - q0.x, h.z - q0.z); H.t += dt; const lily = L && lakeFinds(L).find(f => f.id === 'vl_lily');
  GREEN.drones.forEach((q, i) => {
    if (lineHas(q) || q.busy) return; if (i === 0 && !done && !c.lily && lily) { // the one that keeps flying to the lake
      const T = 11, t = H.t % T, lake = { x: lily.x / PX, z: lily.y / PX }, there = d < 30 && Math.hypot(h.x - lake.x, h.z - lake.z) < 11; let to; if (there || t > 3 && t < 8.4) { to = lake; if (there) H.t = 5; } else to = { x: q0.x + 2.2, z: q0.z + 0.6 }; const gap = Math.hypot(to.x - q.x, to.z - q.z);
      if (gap > 0.3) gfWalk(q, to.x, to.z, Math.min(4.6, 1 + gap * 1.6), dt); else { q.v = 0; q.act = 'stand'; if (to === lake) { q.a += dt * 2.6; if (Math.random() < dt * 1.6) { gfVoice(q); R.rings.push({ x: lily.x, y: lily.y, r: 6, max: 60, life: 1.1, color: '#a8c8ff' }); } } else gfTurn(q, q.a + dt, dt); } q.up = damp(q.up, to === lake ? -0.35 + Math.sin(H.t * 3) * 0.12 : 0.4, 2, dt); q.grey = 0.72; return; }
    q.turn += dt * (done || H.wake ? 0.85 : 0.2) * (i % 2 ? 1 : 0.8); const r = 2.1 + (i % 3) * 0.55, x = q0.x + Math.cos(q.turn) * r, z = q0.z + Math.sin(q.turn) * r, a = q.turn + Math.PI / 2, g = Math.hypot(x - q.x, z - q.z); if (g > 1.4) gfWalk(q, x, z, 4, dt); else { q.x = x; q.z = z; q.a = lerpAngle(q.a, a, Math.min(1, dt * 5)); q.v = done ? 1.8 : 0.5; }
    q.up = (i % 3) * 0.55 + Math.sin(H.t * (done ? 2.2 : 0.7) + i * 2) * (done ? 0.35 : 0.15) - (done || H.wake ? 0 : 0.3); if (H.wake) q.grey = clamp(1 - (H.wake - i * 0.35) / 0.9, 0, 1); else if (!done) q.grey = 1;
  });
  if (H.wake) { H.wake += dt; if (H.wake > 3.6 && !done) { H.wake = 0; for (const q of GREEN.drones) q.grey = 0; lineJoin(GREEN.drones[0], 1.2); chapterMark('v_lily'); greenSay('V21'); } }
  GREEN.hiveK = damp(GREEN.hiveK, done || H.wake > 0.6 ? 1 : 0, 1.6, dt); if (done && d < 16 && (H.hum -= dt) < 0) { H.hum = 2.6; const k = clamp(1.1 - d / 16, 0, 1); gfS(() => { for (const f of [98, 147, 196]) voice('triangle', f, f * 1.01, 2.8, 0.05 * k, 0, gfPan({ x: q0.x, z: q0.z }), 0.8); }); }
  if (done || H.wake) return; if (d < 9) { H.saw = 1; greenSay('V19'); }
  if (!c.lily) { if (underWater() && lily && dist(G.player.x, G.player.y, lily.x, lily.y) < 6 * PX) { greenSay('V20'); } return; }
  if (d < 5.6 && greenFree()) { // the flower is given: one after another they turn to gold
    c.lily = 2; H.wake = 0.01; for (const q of GREEN.drones) { q.busy = false; } for (let i = 0; i < 6; i++) setTimeout(() => { if (GREEN.world === R.world) { const q = GREEN.drones[i]; gfVoice(q, 'glad'); burst(q.x * PX, q.z * PX, '#ffd25a', 12, 1.4); bell(392 * [1, 1.125, 1.25, 1.5, 1.667, 2][i], 0.35); } }, 300 + i * 350); saveGame(); }
}

// ---------- 4. The sporelings: hide and seek ----------

function shroomShape(rnd) { // it has the same hat as they have
  const list = [], s = new THREE.LatheGeometry([[0.1, 0], [0.13, 0.1], [0.1, 0.3], [0.09, 0.46]].map(q => new THREE.Vector2(...q)), 12); list.push(dvTint(s, '#c8b48e', '#e8dcc0', 0.1)); const c = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI * 0.55); c.scale(0.31, 0.2, 0.3); c.translate(0, 0.42, 0); list.push(dvTint(c, '#8a1f58', '#b83078', 0.08)); for (let i = 0; i < 7; i++) { const a = i * 2.4 + rnd() * 0.5, r = i ? 0.06 + 0.2 * (i / 7) : 0, q = new THREE.SphereGeometry(0.032 + rnd() * 0.018, 7, 5); q.translate(Math.cos(a) * r, 0.42 + 0.195 * Math.sqrt(Math.max(0, 1 - (r / 0.31) ** 2)), Math.sin(a) * r); list.push(dvTint(q, '#ffe9b0')); } return dvJoin(list);
}
function greenShroomsBuild() {
  const g = greenSpot('ring'), rnd = seededRandom(41), n = [6, 9, 12][greenLevel()], H = GREEN.S = { slots: [], found: 0, t: 0, phase: 'play' }; H.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }); H.geo = shroomShape(rnd);
  for (let i = 0; H.slots.length < n && i < 260; i++) { const a = rnd() * TAU, r = 2.4 + rnd() * 4.4, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; if (blockedAt(x * PX, z * PX, 16) || H.slots.some(s => Math.hypot(s.x - x, s.z - z) < 1.45)) continue; H.slots.push({ x, z, size: 0.9 + rnd() * 0.4 }); }
  const L = H.slots.length, pick = [...new Set([Math.floor(L * 0.12), Math.floor(L * 0.48), Math.floor(L * 0.83)])], names = chapterHas('v_hide') ? [] : pick; H.slots.forEach((s, i) => { s.who = names.indexOf(i); if (s.who >= 0) return; const m = s.m = new THREE.Mesh(H.geo, H.mat); m.rotation.y = rnd() * TAU; m.scale.setScalar(s.size); const w = new THREE.Group(); w.add(m); greenProp(w, s.x, s.z); });
}
function stepSpores(dt) {
  const S = GREEN.S, g = greenSpot('ring'), h = greenHero(), d = Math.hypot(h.x - g.x, h.z - g.z), done = chapterHas('v_hide'); S.t += dt; if (d > 45) return; const n = chapterCount('v_hide');
  if (!done && S.phase === 'play' && d < 9.5 && greenFree()) { S.phase = 'run'; S.runT = 0; for (const q of GREEN.spores) { q.hop = 0.34; gfVoice(q); } }
  if (S.phase === 'run' && (S.runT += dt) > 1.9) S.phase = 'hide';
  GREEN.spores.forEach((q, i) => {
    if (lineHas(q)) return; const slot = S.slots.find(s => s.who === i); q.t -= dt;
    if (!done && q.hide && slot && !q.found && S.phase !== 'play') { // it sits down and is a mushroom
      if (Math.hypot(slot.x - q.x, slot.z - q.z) > 0.12) { gfWalk(q, slot.x, slot.z, 5.4, dt); q.cheer = 0.1; return; } q.x = slot.x; q.z = slot.z; q.v = 0; q.act = 'stand'; q.y = damp(q.y, -0.86 * q.size, 9, dt); q.shy = true; gfTurn(q, gfToHero(q) + Math.PI, dt, 2);
      if ((q.gig = (q.gig ?? 1.5 + i) - dt) < 0) { q.gig = 2.6 + Math.random() * 1.3; q.wobT = 0.6; if (d < 14) gfVoice(q, 'giggle'); } q.wobT = Math.max(0, (q.wobT || 0) - dt); q.wob = q.wobT * 1.6; return; }
    q.y = damp(q.y, 0, 12, dt); q.wob = 0; q.shy = false;
    if (q.lap > 0) { q.lap -= dt; const a = Math.atan2(q.z - g.z, q.x - g.x) + 0.5, r = 3.6; gfWalk(q, g.x + Math.cos(a) * r, g.z + Math.sin(a) * r, 6.2, dt); q.cheer = 0.2; if (Math.random() < dt * 5) puff(q.x * PX, q.z * PX, '#ffd0ec'); if (q.lap <= 0 && done && q === GREEN.spores[0]) lineJoin(q, 0.4); return; }
    if (q.t < 0 || !q.goal) { q.t = 1 + Math.random() * 2.2; const a = Math.random() * TAU, r = Math.random() * 4; q.goal = Math.random() < 0.35 ? null : greenClear(g.x + Math.cos(a) * r, g.z + Math.sin(a) * r, 0.3); if (!q.goal && d < 14) { q.hop = 0.34; if (Math.random() < 0.4) gfVoice(q); } }
    if (q.goal && Math.hypot(q.goal.x - q.x, q.goal.z - q.z) > 0.2) gfWalk(q, q.goal.x, q.goal.z, 3, dt); else { q.v = 0; q.act = 'stand'; if (d < 12) gfTurn(q, gfToHero(q), dt); }
  });
  for (const s of S.slots) if (s.m && s.shake > 0) { s.shake -= dt; s.m.rotation.z = Math.sin(s.shake * 30) * 0.18 * s.shake; }
  if (done || S.phase !== 'hide' || !greenFree()) return; const near = S.slots.filter(s => Math.hypot(s.x - h.x, s.z - h.z) < 1.35 && !(s.who >= 0 && GREEN.spores[s.who].found)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
  if (near && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'look under it', use: () => shroomLook(near) };
}
function shroomLook(s) {
  const S = GREEN.S; if (s.who < 0) { s.shake = 0.6; sfx('ui', 0.5); const left = GREEN.spores.filter((q, i) => q.hide && !q.found); if (left.length) { const q = left[Math.floor(Math.random() * left.length)]; q.gig = 3; q.wobT = 0.9; setTimeout(() => { if (GREEN.world === R.world) gfVoice(q, 'giggle'); }, 420); } return; }
  const q = GREEN.spores[s.who]; if (q.found) return; q.found = true; q.hop = 0.68; q.lap = 3.4; gfVoice(q, 'glad'); burst(q.x * PX, q.z * PX, '#ff9ad0', 20, 0.9); const n = chapterAdd('v_hide'); setGoal(false, 0.2); if (n === 1) greenSay('V24');
  if (n >= 3) { chapterMark('v_hide'); greenSay('V25'); if (!GREEN.spores[0].found || GREEN.spores[0] !== q) { GREEN.spores[0].lap = Math.max(GREEN.spores[0].lap || 0, 1.2); } S.phase = 'over'; }
}

// ---------- 5. The moss-back: scratch it where the ear points ----------

const MOSS_ITCH = [[0.55, 0.27], [-0.5, -0.75], [0.35, -1.54]];
function stepMoss(dt) {
  const q = GREEN.moss, done = chapterHas('v_itch'); if (lineHas(q) || GREEN.Q && GREEN.Q.moss || chapterHas('v_queen')) return; const M = GREEN.M || (GREEN.M = { n: 0, k: 0, on: false, t: 0, fall: 0, tail: 0, wait: 0 }), h = greenHero(), p = G.player, l = mossLocal(q, h.x, h.z), d = Math.hypot(h.x - q.x, h.z - q.z), N = greenLevel() + 1; M.t += dt; q.act = 'stand'; q.v = 0;
  if (M.fall) { // over it goes, onto its right side, and there it stays for a while
    M.fall += dt; const k = clamp((M.fall - 0.35) / 1.05, 0, 1); q.fall = M.up ? damp(q.fall, 0, 1.6, dt) : k * k; if (!M.up) mossClip(q, M.fall < 2.55 ? 'fall' : 'happy', M.fall < 2.55); if (M.fall > 1.4 && !M.boom) { M.boom = 1; shakeCamera(16); sfx('boom', 0.6); for (let i = 0; i < 16; i++) puff((q.x + rand(-2.6, 2.6)) * PX, (q.z + rand(-2.6, 2.6)) * PX, '#d8e0b8', 0.3); shockwave(q.x * PX, q.z * PX, 0.6); gfVoice(q, 'glad'); q.thump = 0; greenSay('V29'); }
    if (M.fall > 3.2 && !done) chapterMark('v_itch'); if (M.fall > 7 && !M.up) { M.up = M.fall; gfVoice(q); mossClip(q, 'getup', true); } if (M.up && M.fall - M.up > 2.75) { q.fall = 0; q.lean = 0; q.ear = null; mossClip(q, null); lineJoin(q, 5); GREEN.M = null; } return; }
  if (done) { mossClip(q, null); lineJoin(q, 5); return; }
  // It rubs its side on a tree until somebody comes; then the tail unrolls to the ground.
  const want = d < 15 || M.on ? 1 : d > 24 ? 0 : M.tail > 0 ? 1 : 0; if (want) { if (!M.tail) { M.tail = 0.01; mossClip(q, 'lower', true); gfVoice(q); } M.tail += dt; } else if (M.tail) { M.tail = 0; M.raise = 2.4; mossClip(q, 'raise', true); } if (M.raise > 0) M.raise -= dt; const down = M.tail > 2.6;
  if (!want && !(M.raise > 0)) { mossClip(q, 'rub'); if (Math.random() < dt * 0.3 && d < 40) gfVoice(q); } q.lean = want ? 0 : Math.sin(M.t * TAU / 1.8) * 0.5; if (GREEN.P.rubbed) GREEN.P.rubbed.rotation.z = -0.36 - Math.max(0, q.lean) * 0.1;
  const spot = MOSS_ITCH[M.n], S = mossWorld(q, ...spot); q.ear = down ? S : null; q.look = d < 12 && !M.on ? h : null; if (down) { if (M.sighT > 0) M.sighT -= dt; else if (q.thump > 0.06) mossClip(q, 'thump', false, 0.6 + q.thump * 1.6); else mossClip(q, 'low'); } if (d > 34) return;
  if (!M.on) { // the tail is a stair: walk up, or press E and be there
    const up = () => { M.on = true; M.lift = 0; M.wz = undefined; greenWalls(false); };
    if (down && greenFree() && !p.over && l.z < -3.6 && l.z > MOSS.tail - 0.1 && Math.abs(l.x) < 0.8) up();
    else if (down && greenFree() && !G.nearPlace && !p.over && l.z < -1.6 && l.z > MOSS.tail - 1.9 && Math.abs(l.x) < 2.4) G.nearPlace = { kind: 'odd', text: 'walk up the tail', use: () => { up(); const w = mossWorld(q, 0, MOSS.tail + 0.2); p.x = w.x * PX; p.y = w.z * PX; p.angle = R.cam.yaw = q.a; M.walk = 1; } }; return; }
  if (CV.fly) return; // stepping off
  let { x: lx, z: lz } = l; if (M.walk) { lz = Math.min(-0.9, (M.wz ?? MOSS.tail + 0.2) + dt * 2.6); lx = 0; M.wz = lz; if (lz >= -0.9) { M.walk = 0; M.wz = undefined; } } // up the tail by itself
  if (lz < MOSS.tail) { M.on = false; p.lift = 0; p.over = false; greenWalls(true); return; }
  lz = Math.min(lz, MOSS.front); const wide = lz >= MOSS.back ? MOSS.wide : MOSS.tailWide; lx = clamp(lx, -wide, wide); const w = mossWorld(q, lx, lz); p.x = w.x * PX; p.y = w.z * PX; p.over = true; p.dashT = Math.min(p.dashT, 0.1); M.lift = damp(M.lift, Math.max(0, mossGround(lx, lz)) + (q.thump || 0) * Math.sin(M.t * 26) * 0.05, 16, dt); p.lift = M.lift;
  if (lz < MOSS.back) { q.thump = damp(q.thump || 0, 0, 6, dt); return; } if (!M.said && (M.up2 = (M.up2 || 0) + dt) > 1.4) { M.said = 1; greenSay('V27'); }
  const off = Math.hypot(lx - spot[0], lz - spot[1]), good = off < [0.75, 0.55, 0.45][greenLevel()], use = () => { R.heroShrug = 1.1; if (good) { M.k += 0.26; M.last = M.t; } else if (M.t - (M.sigh || -9) > 1.6) { M.sigh = M.t; M.sighT = 2.3; mossClip(q, null); mossClip(q, 'sigh', true); gfVoice(q, 'sigh'); q.nodTo = 0.5; q.nodT = 0.8; greenSay('V28'); M.k = Math.max(0, M.k - 0.1); } gfS(() => hiss(0.12, 0.2, 'bandpass', 2400, 900, 0, 0, 2)); };
  if (greenFree() && !M.walk) G.nearPlace = { kind: 'odd', hold: true, text: good ? 'scratch!' : 'scratch here', use }; if (good && held('e') && greenFree()) { M.k += dt * 0.55; M.last = M.t; if ((M.scr = (M.scr || 0) - dt) < 0) { M.scr = 0.2; R.heroShrug = 0.7; gfS(() => hiss(0.12, 0.16, 'bandpass', 2400, 900, 0, 0, 2)); burst(p.x, p.y, '#8fb04a', 3, M.lift + 0.1); } }
  if (M.t - (M.last || 0) > 1.2) M.k = Math.max(0, M.k - dt * 0.12); q.thump = damp(q.thump || 0, clamp(M.k, 0, 1), 5, dt); q.glad = q.thump; if (q.thump > 0.1 && (M.th = (M.th || 0) - dt * (0.6 + q.thump * 1.6)) < 0) { M.th = 1; sfx('thump', 0.3 + q.thump * 0.4); shakeCamera(1.5 + q.thump * 2.5); }
  if (M.k >= 1) { M.n++; M.k = 0; gfVoice(q, 'glad'); burst(p.x, p.y, '#c8f08a', 16, M.lift + 0.3); if (M.n < N) return; q.ear = null; M.fall = 0.01; M.on = false; q.thump = 0; const t = mossWorld(q, 2.7, -2.3), s = greenClear(t.x, t.z, 0.5); heroFlies({ x: s.x * PX, y: s.z * PX, h: 0 }, 0.7, 0.9, () => { p.lift = 0; p.over = false; }, { h0: M.lift }); }
}
const mossSpotNow = () => (GREEN.M && GREEN.M.on && !GREEN.M.fall && MOSS_ITCH[GREEN.M.n] ? mossWorld(GREEN.moss, ...MOSS_ITCH[GREEN.M.n]) : null);

// ---------- What they do together, and what is said about it ----------

function greenTogether(kind) {
  const n = LINE.list.length; if (kind === 'crouch' && n >= 2) greenSay('V31'); else if (kind === 'bank' && n >= 2) greenSay('V32'); else if (kind === 'stop' && n >= 3) { const c = greenChapter(); c.said = c.said || {}; if (n >= 5) greenSay('V33'); }
}

// ---------- Every frame and every picture ----------

function stepVerdant(dt) {
  if (GREEN.world !== R.world) greenBuild(); GREEN.t += dt; if (G.flight) return;
  stepStorm(dt); stepCub(dt); stepLizards(dt); stepHive(dt); stepSpores(dt); stepMoss(dt); stepGreenEnd(dt); stepFlower(dt); stepGreenMore(dt); drumStep(dt);
  if (LINE.gap && LINE.heroV > 1 && (GREEN.gapT = (GREEN.gapT || 0) + dt) > 2.5 && !remarksBusy()) greenSay('V45');
  const h = greenHero(), t = homeOf('verdant').t; if (LINE.list.length >= 3 && Math.hypot(h.x - t[0], h.z - t[1]) < 11 && !greenPos({ id: 'nalu' })) greenSay('V30');
}
function viewVerdant(dt) {
  lookFx.paper = 1; lookFx.pool = 1; GREEN.rich = damp(GREEN.rich || 0, chapterHas('v_queen') || GREEN.Q && GREEN.Q.painted > 2 ? 1 : 0, 0.5, dt); lookFx.rich = lookFx.day = GREEN.rich; viewStorm(dt); if (GREEN.world !== R.world) return; const P = GREEN.P, t = GREEN.t;
  if (P.flames) { P.flames.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 9 + i * 2) * 0.18 - i * 0.18, 0.8 + Math.sin(t * 11 + i * 3) * 0.25 + (i === 1 ? 0.25 : 0), 1 + Math.cos(t * 8 + i) * 0.18 - i * 0.18); m.rotation.y = t * 2 + i; }); P.fire.material.opacity = 0.5 + Math.sin(t * 13) * 0.08; }
  for (const d of GREEN.drums) { const s = d.userData.skin, k = s.userData.lit = Math.max(0, (s.userData.lit || 0) - dt * 3.4); s.material.emissive.set('#ffb040').multiplyScalar(k * 1.6); s.position.y = s.userData.y0 ?? (s.userData.y0 = s.position.y); s.position.y -= k * 0.02; }
  if (GREEN.hiveMat) { const k = GREEN.hiveK, g = mix(0.42, 1, k); GREEN.hiveMat.color.setRGB(mix(0.5, 1, k), mix(0.66, 1, k), mix(1.5, 1, k)); GREEN.hiveGlow.material.opacity = 0.3 * k; GREEN.honey.forEach((m, i) => { m.visible = k > 0.5; m.scale.y = 1 + Math.sin(t * 0.9 + i) * 0.25; }); }
  for (const v of R.npcViews) if (v.npc.id === 'nalu' || v.npc.id === 'kiri') { const q = npcPos(v.npc); v.model.position.x = q.x / PX; v.model.position.z = q.y / PX; }
  naluHands(); viewBlooms(dt); viewItch(dt); viewLily(dt); viewGreenEnd(dt); viewFlower(dt); viewGreenMore(dt); viewGreen(dt); viewDrum(dt); viewBlobs();
}
function viewItch(dt) { // small sparks where it itches, for whoever does not look at the ear
  const s = mossSpotNow(); if (!s || dt <= 0) return; if (Math.random() < dt * 9) R.particles.push({ x: s.x + rand(-0.18, 0.18), y: GREEN.M.lift + 0.1, z: s.z + rand(-0.18, 0.18), vx: 0, vy: rand(0.7, 1.5), vz: 0, life: 0.7, max: 0.7, size: 0.07, color: new THREE.Color('#fff27a'), grav: 0 });
}
function viewLily(dt) { // carried in the hand, like a lamp
  const on = greenChapter().lily === 1 && !chapterHas('v_lily') && !underWater() && !G.kart && !G.flight; let m = GREEN.flowerInHand; if (!on) { if (m) m.visible = false; return; }
  if (!m) { const list = []; lilyShape((g, a, b) => { const q = dvTint(g, a, b); list.push(q); return q; }, (pts, r, n = 10, s = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, s), '#3f7cff', '#bfe0ff'); m = GREEN.flowerInHand = new THREE.Group(); m.add(new THREE.Mesh(dvJoin(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#1a3a9a', emissiveIntensity: 0.7, side: THREE.DoubleSide }))); glow('#6fa0ff', 1.5, 0, 0.36, 0, m, 0.7); }
  if (m.parent !== R.scene) R.scene.add(m); m.visible = true; const p = G.player; m.position.set(p.x / PX + Math.cos(p.angle + 0.45) * 0.42, 1.02 + (p.lift || 0) - swimSink(p), p.y / PX + Math.sin(p.angle + 0.45) * 0.42);
}

// Five blobs of paint in the corner: grey until a friend is made. In the pot they run into one.
const BLOBS = [['v_cub', '#2c3350'], ['v_drum', '#e07a2a'], ['v_lily', '#f0b82e'], ['v_hide', '#d2305e'], ['v_itch', '#5f9a34']];
const BLOB_SHAPE = ['M20 4c8 1 15 7 14 16-1 8-8 15-16 13C9 32 3 25 4 17 5 9 12 3 20 4z', 'M17 5c7-3 17 2 18 11 1 7-4 9-6 14-3 6-13 6-19 1C4 26 2 19 6 13c3-4 6-6 11-8z', 'M22 4c9 2 13 10 11 18-2 7-9 13-17 11C8 32 4 26 5 18 6 11 13 2 22 4z', 'M16 4c6-1 9 3 13 7 5 5 7 11 3 17-4 6-13 7-20 4C5 29 3 22 5 15c2-6 6-10 11-11z', 'M21 5c7 0 13 5 13 13 0 7-3 13-10 15-8 2-17-1-19-9C3 16 6 9 13 6c3-1 5-1 8-1z'];
function viewBlobs() {
  let el = $('blobs'); const on = G.planet.id === 'verdant' && !G.flight && !G.cine && !G.title, key = on ? BLOBS.map(([id]) => +chapterHas(id)).join('') + +chapterHas('v_pot') : ''; if (!el) { el = document.createElement('div'); el.id = 'blobs'; $('hud').appendChild(el); } if (el._key === key) return; const was = el._key; el._key = key; el.classList.toggle('hidden', !on); if (!on) return; el.classList.toggle('one', chapterHas('v_pot'));
  el.innerHTML = BLOBS.map(([id, c], i) => `<svg viewBox="0 0 38 38" class="${chapterHas(id) ? 'on' : ''}" style="--c:${c}"><path d="${BLOB_SHAPE[i]}"/><path class="wet" d="${BLOB_SHAPE[i]}"/></svg>`).join(''); if (was && was !== key) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
}

// ---------- The steps of the story ----------

const at2 = (q, label) => Object.assign({ x: q.x * PX, y: q.z * PX }, label ? { label } : null);
Object.assign(OWN_NAMES, { v_cub: 'A tail in the ferns', v_drum: 'Drums', v_lily: 'The hive', v_hide: 'Giggling', v_itch: 'Not a hill', v_pot: 'The pot', v_queen: 'The Queen' });
const greenFriend = (id, f) => () => { if (chapterHas(id)) return; f(); chapterMark(id); };
Object.assign(OWN_STEPS, {
  v_nalu: { at: () => { const q = npcPos(NPC_BY_ID.nalu); return { x: q.x, y: q.y, label: CHARACTERS.nalu.name }; }, hint: () => `Walk up to Chief Nalu, then press ${K('e')}`, talk: n => n === 'nalu' && (naluTies(), true), skip() { greenChapter().bow = 1; chapterMark('v_nalu'); } },
  v_cub: { at: () => { const q = greenSpot('cub'), h = greenHero(); return Math.hypot(q.x - h.x, q.z - h.z) < 7 ? null : at2(q, 'Something in the ferns'); }, hint: () => `${K('v')} · crouch down. Then do not move.`, skip: greenFriend('v_cub', () => { GREEN.cub.on = true; GREEN.C = null; lineJoin(GREEN.cub, 0.55); }) },
  v_drum: { at: () => at2(greenDrumAt(), 'The free drum'), hint: () => (DRUM.on ? `${K('a')} for the low drum, ${K('d')} for the high drum` : `Press ${K('e')} at the free drum`), skip: greenFriend('v_drum', () => { drumStop(true); lineJoin(GREEN.lizards[0], 1); }) },
  v_lily: { at: () => { const c = greenChapter(), q = greenSpot('hive'), l = greenLake(), f = l && lakeFinds(l).find(o => o.id === 'vl_lily'); return !c.lily && f && (GREEN.H && GREEN.H.saw || underWater()) ? { x: f.x, y: f.y, label: 'The blue lily' } : at2({ x: q.x + 1.2, z: q.z + 3 }, 'The hive'); }, hint: () => (greenChapter().lily ? 'Carry the lily to the hive' : GREEN.H && GREEN.H.saw ? 'Swim to where the drone hovers. Hold SPACE and dive!' : 'Look at the hive'), skip: greenFriend('v_lily', () => { greenChapter().lily = 2; G.prog.found.vl_lily = 1; for (const q of GREEN.drones) { q.grey = 0; q.busy = false; } GREEN.hiveK = 1; lineJoin(GREEN.drones[0], 1.2); }) },
  v_hide: { at: () => { const g = greenSpot('ring'), h = greenHero(); return Math.hypot(g.x - h.x, g.z - h.z) < 6 ? null : at2(g, 'Giggling'); }, hint: () => `Listen, and look for the ones that wobble. Then press ${K('e')}`, skip: greenFriend('v_hide', () => { const c = greenChapter(); (c.n = c.n || {}).v_hide = 3; for (const q of GREEN.spores) { q.found = true; q.y = 0; q.shy = false; } GREEN.S.phase = 'over'; lineJoin(GREEN.spores[0], 0.4); }) },
  v_itch: { at: () => { const s = mossSpotNow(); if (s) return at2(s, 'It itches here'); return at2(mossWorld(GREEN.moss, 0, MOSS.tail - 0.6), 'Its tail'); }, hint: () => (GREEN.M && GREEN.M.on ? `Go where the ear points, and hold ${K('e')}` : 'Walk up its tail'), skip: greenFriend('v_itch', () => { const p = G.player; if (GREEN.M && GREEN.M.on) { p.lift = 0; p.over = false; const s = greenClear(...Object.values(mossWorld(GREEN.moss, 0, MOSS.tail - 1.2)), 0.5); p.x = s.x * PX; p.y = s.z * PX; } CV.fly = null; GREEN.M = null; Object.assign(GREEN.moss, { fall: 0, lean: 0, thump: 0, ear: null, clip: null }); greenWalls(false); lineJoin(GREEN.moss, 5); }) },
});
