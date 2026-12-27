// The story of Kesh: the jump from the Lumen, the raiders on the deck, the sail buggy, Skid, the chains of Old Smoke, Captain Raxa at full
// speed, and the Wyrm. What comes after the brake is in js/firstnight.js. Load after js/raiders.js.
//
// The steps k_drop to k_sky are "own" steps (js/story.js). LR holds what stands or flies about on this visit; what a save remembers of Kesh is in
// G.prog.kesh (keshLog): said, jars, broke (lost buggies), owes (a lost race), pennant (a won one), stop (the convoy stands).

const LR = { world: null };
const HATCH = { x: 30.4, z: 70, h: 9.4 };
const ARMS = [[51.6, -1], [51.6, 1], [57.2, -1], [57.2, 1]];
const chapterOver = () => stepPast('k_sky') || !G.prog.story; // Kesh as it is after its chapter
const cruise = () => (chapterOver() ? 12 : 16);
const convoyStands = () => !!keshLog().stop;
// While somebody has to be fought off, the picture belongs to the road: health, one line, the keys (style.css, body.road-busy).
const roadBusy = () => onRoad() && !G.cine && !convoyStands() && (raidLeft() > 0 || SMOKE.on || !!LR.hatch || !!CV.fly || !!LR.racing || stepIs('k_drop') || stepIs('k_run'));
const crewLeft = () => G.enemies.reduce((n, e) => n + (!e.dead && e.raider && !e.cart ? 1 : 0), 0);
// Four sorts of cloth, so that a crowd of raiders is a crowd and not one raider four times.
const RAIDER_CLOTH = [{ hatColor: '#c04426', over: '#c89038', shirt: '#e2cfa0', scrap: 'pan' }, { hatColor: '#2f7f86', over: '#a8492a', shirt: '#d8c090', scrap: 'wrench' }, { hatColor: '#d8902c', over: '#6a4468', shirt: '#c8a878', scrap: 'pipe' }, { hatColor: '#5a4a86', over: '#d8c89a', shirt: '#a83e24', scrap: 'fork' }];
let raiderN = 0;
const roadLook = (type, k = raiderN++) => { if (type.id === 'raider_cook') return roadLook.cook || (roadLook.cook = Object.assign({}, type, { model: Object.assign({}, type.model, RAIDER_CLOTH.find(q => q.scrap === 'pan') || RAIDER_CLOTH[0], { scale: 1.24 }) })); if (type.id !== 'sand_raider' || !onRoad()) return type; const i = Math.abs(Math.floor(k)) % 4, L = roadLook.list || (roadLook.list = []); return L[i] || (L[i] = Object.assign({}, type, { model: Object.assign({}, type.model, RAIDER_CLOTH[i]) })); };
const cvActor = (id, then) => { const k = raiderN++, make = () => { const v = makeEnemyModel(roadLook(ENEMY_TYPES[id], k)); if (id === 'sand_raider' && KESH.ready) keshRaider(v, k); if (typeof rimLight === 'function') rimLight(v, { type: ENEMY_TYPES[id] }); v.traverse(o => { if (o.isMesh) o.castShadow = true; }); if (then) then(v); return v; }; return bodyLater(make(), make); };
const roadBuggy = own => { const v = typeof makeSailBuggy === 'function' ? makeSailBuggy(own) : plainBuggy(); v.traverse(o => { if (o.isMesh) o.castShadow = true; }); return v; };
function plainBuggy() { // in case the real one is not there
  const g = new THREE.Group(), M = cvMats(), p = cvPut(g); p(new THREE.BoxGeometry(1, 0.3, 2.2), M.plank, 0, 0.5, 0); p(new THREE.CylinderGeometry(0.04, 0.05, 3.4, 8), M.dark, 0, 2.2, 0.6); for (const [x, z] of [[0, 1.1], [-0.95, -0.7], [0.95, -0.7]]) p(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 18), M.bronze, x, 0.4, z, 0, 0, Math.PI / 2);
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.9, 0.5, 0, 3.8, 0.6, 1.1, 1, -1], 3)); s.computeVertexNormals(); p(s, new THREE.MeshStandardMaterial({ color: '#ecd3a4', side: THREE.DoubleSide })); g.userData.wheels = []; return g;
}
const onDeckAt = (x, z) => { const p = G.player; p.x = x * PX; p.y = z * PX; p.deck = 1; p.over = false; p.lift = 0; };

// ---------- What is built with the wagons ----------

// The deserter's tent: two poles, a line, a strip of striped cloth, and his boots.
function makeRoadTent(g) {
  const M = cvMats(), p = cvPut(g), cloth = track(new THREE.PlaneGeometry(1.7, 1.35, 6, 4)), T = new THREE.MeshStandardMaterial({ map: cityTexture('road-tent', 128, 128, (c, w) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8f8064' : '#5a332a'; c.fillRect(i * 16, 0, 16, w); } c.fillStyle = 'rgba(90,60,30,.18)'; for (let i = 0; i < 30; i++) c.fillRect((i * 37) % 128, (i * 53) % 128, 14, 5); }), side: THREE.DoubleSide, roughness: 0.95 });
  for (const s of [-1, 1]) { p(cloth, T, 0, 0.56, s * 0.42, s * -0.62, 0, 0); p(cvLine([s * 0.82, 0, 0], [s * 0.82, 1.2, 0], 0.03, 6), M.dark); } p(cvLine([-1.25, 0.05, 0], [-0.82, 1.14, 0], 0.012, 5), M.rope); p(cvLine([1.25, 0.05, 0], [0.82, 1.14, 0], 0.012, 5), M.rope); p(new THREE.BoxGeometry(1.4, 0.07, 0.5), M.ochre, 0, 0.05, 0);
  for (const s of [-1, 1]) p(new THREE.CylinderGeometry(0.075, 0.085, 0.3, 8), M.black, 1.02 + s * 0.09, 0.15, 0.5); p(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 8), M.bronze, -1.0, 0.05, 0.55); p(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 8), M.bronze, -0.84, 0.05, 0.62); g.userData.light = glow('#ffd98a', 1.4, 0, 0.6, 0.5, g, 0.3); return g;
}
function hangBuggies() { // the four on their arms are one shape each; the one you drive has moving parts
  const had = LR.arms; if (had) for (const a of had) cvDrop(a.v); const o = roadBuggy(false); o.userData = {}; LR.still = KESH.n.SailBuggy_hull ? joinShapes(packTown(o)) : packTown(o); LR.still.children.filter(q => q.material && q.material.isMeshBasicMaterial).forEach(q => q.removeFromParent()); /* wheel and pots throw no shadow of their own */ LR.arms = ARMS.map(([x, s], i) => { const v = farShapes(LR.still.clone(), 13); CV.root.add(v); return had ? Object.assign(had[i], { v }) : { x, s, v, back: 0 }; });
}
function layLongRoad() { // called at the end of buildConvoy
  const k = keshLog(), stand = !!k.stop || stepIs('k_sky'); Object.assign(LR, { world: R.world, t: 0, hatch: null, stage: '', drop: null, wasKart: false, pots: [], wreck: null, skid: null, chains: [], hooks: [], truck: null, bossT: 0, swerve: null, wyrm: null, temple: null, wave: 0, fell: false, less: 0, bow: 0, visit: 60, cam: null, sky: 0, dark: 0, lost: 0, waveOn: false });
  k.stop = stand; CV.want = stand ? 0 : cruise(); G.roll.v = CV.want; CV.sails = stand ? 0 : 1; CV.night = stand ? 1 : 0; CV.cam = null; CV.hold = false; SMOKE.on = false; SMOKE.tip = 0; RAID.mode = 'off'; RAID.plan = null;
  LR.arms = null; hangBuggies(); buildHatch(); layNight();
  const p = G.player; placeShip(); if (stand) standHero(); else { const w = roadWake(); onDeckAt(w.x / PX, w.y / PX); p.angle = Math.PI; }
  if (!stand && stepIs('k_drop')) enterHatch(); LR.fresh = true;
}
// The Lumen keeps pace behind the Tail, a rope ladder hanging down to it; when the convoy stands she stands beside the well.
function placeShip() { const o = outpostOf('kesh'), q = convoyStands() ? WELL.ship : [34.6, 70]; SHIP_OFFSET.x = q[0] * PX - o.cx; SHIP_OFFSET.y = q[1] * PX - o.cy; }
function hoverShip(root) { // from js/render3d.js, every frame. True: she flies, and stands on no ground
  if (!onRoad() || CV.world !== R.world) return false; const ship = root.userData.ship, s = shipPos(); LR.shipV = root; if (LR.pad !== root) { LR.pad = root; for (const c of root.children) if (c !== ship) c.visible = false; }
  if (LR.dressed !== root && shipBody(ship)) { LR.dressed = root; openBelly(ship); } const out = !convoyStands(); if (LR.belly) LR.belly.visible = out;
  if (!out && !(LR.come > 0)) { root.position.set(s.x / PX, -0.3, s.y / PX); return false; }
  const t = CV.t, H = LR.ramp.visible ? 1 : 0; LR.fore += (H - LR.fore) * (1 - Math.exp(-1.6 * clamp(t - (LR.foreT || 0), 0, 0.1))); LR.foreT = t; const f = LR.fore; let x = 21.5 + 2 * f, y = 11.6, z = 70, yaw = Math.PI / 2, pitch = 0;
  if (LR.come > 0) { const k = clamp(LR.come / 6, 0, 1), w = WELL.ship; x = w[0] - 30 * k * k; z = w[1] + 14 * k; y = 1.2 + 24 * k * k * (3 - 2 * k); yaw = Math.PI / 2 - 0.5 * k; }
  else { y += (LR.dive || 0) * 1 + 0.22 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 3.1) * (1 - f); z += 0.3 * Math.sin(t * 0.8) * (1 - f); pitch = 0.05; x -= (LR.dive || 0) * 0.8; LR.ladder.position.set(x - 21.5, y - 11.6, z); } // while somebody stands on the gangway she holds still and comes a little nearer
  shipLegs(ship, LR.come > 0 && LR.come < 2.6); if (shipBody(ship)) shipBody(ship).engines(0.6); root.position.set(x, 0, z); root.rotation.y = yaw; ship.position.set(0, y, 0); ship.rotation.set(pitch, 0, 0.03 * Math.sin(t * 0.9) * (1 - f)); return true;
}
// Under her belly she opens: two doors, and out of the opening slides a gangway, of the same porcelain as herself, with a lamp and a rail at its end. Afterwards a rope ladder hangs from there.
function buildHatch() { // what does not need her; gangway and doors are made of her own materials as soon as she stands there (openBelly)
  const g = LR.ramp = new THREE.Group(), M = cvMats(); g.position.set(HATCH.x, HATCH.h, HATCH.z); CV.root.add(g); LR.dressed = null; LR.fore = 0;
  LR.red = mesh(sphere(0.1, 14, 10), mat('#ff3a2a', { basic: true }).clone(), 0.43, 2.29, -0.8, g); LR.green = mesh(sphere(0.1, 14, 10), mat('#4aff6a', { basic: true }).clone(), 0.43, 2.05, -0.8, g); LR.glow = ownGlow('#ff4a3a', 1.7, 0.36, 2.2, -0.8, g, 0.9);
  const l = LR.ladder = new THREE.Group(), q = cvPut(l), A = [22.64, 11.08], C = [28.4, 4.2], B = [35.2, 0.4], at = (u, k) => (1 - u) * (1 - u) * A[k] + 2 * u * (1 - u) * C[k] + u * u * B[k]; for (const s of [-0.24, 0.24]) q(cvRope([0, 1, 2, 3, 4, 5, 6].map(i => [at(i / 6, 0), at(i / 6, 1), s]), 0.03, 24), M.rope);
  for (let i = 1; i < 27; i++) q(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 6), M.pale, at(i / 27, 0), at(i / 27, 1), 0, Math.PI / 2); packTown(l); l.position.set(0, 0, 70); CV.root.add(l); l.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
}
function bellyRows(rows, closed) { // a skin over rows of points
  const n = rows[0].length, P = [], I = []; for (const r of rows) for (const q of r) P.push(...q); for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < (closed ? n : n - 1); k++) { const a = i * n + k, b = i * n + (k + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function bellyMesh(list, m, to) { // her materials ask every point how much open sky it sees and how far the next light line is
  for (const g of list) { g.deleteAttribute('uv'); g.setAttribute('aShade', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(1), 2)); } const o = new THREE.Mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(list)), m); o.receiveShadow = !m.isMeshBasicMaterial; o.castShadow = m.name === 'Look_porcelain'; to.add(o); return o;
}
function openBelly(ship) {
  const M = shipBody(ship).mat, g = LR.ramp, high = x => 1.8 * Math.pow(1 - clamp((x + 6.2) / 5.3, 0, 1), 1.7), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wide = x => (0.34 + 0.56 * soft((x + 5.6) / 4)) * (x > 0.1 ? Math.pow(Math.max(0, 1 - Math.pow((x - 0.1) / 0.85, 3)), 1 / 3) : 1);
  const X = []; for (let i = 0; i <= 40; i++) X.push(-6.15 + 6.25 * i / 40); for (const a of [10, 20, 30, 40, 48, 56, 63, 69, 74, 78, 82, 85, 87.5, 89]) X.push(0.1 + 0.85 * Math.pow(Math.sin(a * Math.PI / 180), 2 / 3)); // close together where the end is round
  const thin = x => 1 - 0.45 * soft((x + 0.3) / 1.1), board = X.map(x => { const w = Math.max(wide(x), 0.02), y = high(x), e = Math.min(0.05, w * 0.4), d = 0.05 * Math.min(1, w / 0.6), k = thin(x); return [[w - e, 0], [w * 0.4, 0], [-w * 0.4, 0], [e - w, 0], [e * 0.3 - w, -0.012], [-w, -0.035], [e * 0.3 - w, -0.062], [e * 1.4 - w, -0.078], [-w * 0.5, -0.078 - d * 0.75], [0, -0.078 - d], [w * 0.5, -0.078 - d * 0.75], [w - e * 1.4, -0.078], [w - e * 0.3, -0.062], [w, -0.035], [w - e * 0.3, -0.012]].map(q => [x, y + q[1] * k, q[0]]); }); board.push(board[0].map(() => [0.95, -0.02, 0]));
  const edge = (d, up) => { const L = []; for (const s of [1, -1]) { const xs = X.filter(x => wide(x) > d + 0.03 && x < 0.95 - d); (s > 0 ? xs : xs.slice().reverse()).forEach(x => L.push([x, high(x) + up, s * (wide(x) - d)])); } return L; }, rail = -0.78;
  bellyMesh([bellyRows(board, true)], M.porcelain, g);
  const plates = []; for (let i = 0; i < 9; i++) { const a = -4.9 + i * 0.56, L = []; for (let k = 0; k < 5; k++) { const x = a + 0.535 * k / 4, w = wide(x) - 0.2; L.push([[x, high(x) + 0.008, w], [x, high(x) + 0.008, 0], [x, high(x) + 0.008, -w]]); } plates.push(bellyRows(L, false)); } bellyMesh(plates, M.ceramic, g);
  bellyMesh([cvRope(edge(0.1, 0.004), 0.009, 150), cvRope([[-3.3, high(-3.3), wide(-3.3) * -1 + 0.08], [-3.2, high(-3.2) + 0.6, -0.7], [-2.75, high(-2.75) + 0.95, -0.74], [-1.6, high(-1.6) + 0.98, rail], [-0.35, 0.98, rail], [-0.02, 0.86, rail], [0.06, 0.5, rail], [0.07, 0, rail]], 0.017, 60), ...[-2.2, -1.1].map(x => cvLine([x, high(x), -0.76], [x, high(x) + 0.96, -0.76], 0.01, 6))], M.gold, g);
  const head = new THREE.CapsuleGeometry(0.17, 0.3, 6, 16); head.scale(0.42, 1, 1); head.translate(0.5, 2.17, -0.8); bellyMesh([cvLine([0.5, 0, -0.8], [0.5, 1.9, -0.8], 0.022, 10), head], M.glass, g);
  const E = edge(-0.003, 0); bellyMesh([bellyRows([E.map(q => [q[0], q[1] - 0.026 * thin(q[0]), q[2]]), E.map(q => [q[0], q[1] - 0.044 * thin(q[0]), q[2]])], false)], M.light, g);
  // the opening: a black room behind a golden rim, a warm light on either side in it, two doors hanging down
  const b = LR.belly = new THREE.Group(), low = (x, z) => -0.447 + 0.015 * (z - 1.1) + 0.2 * x * x, zc = 1.15, rim = []; for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / 5; rim.push([0.42 * Math.sign(c) * Math.pow(Math.abs(c), e), zc + 0.66 * Math.sign(s) * Math.pow(Math.abs(s), e)]); }
  const ring = (k, d) => [...rim, rim[0]].map(q => { const x = q[0] * k, z = zc + (q[1] - zc) * k; return [x, low(x, z) - d, z]; }); bellyMesh([bellyRows([ring(0.02, 0.008), ring(0.5, 0.008), ring(1, 0.008)], false)], M.dark, b);
  const flap = s => { const L = []; for (let i = 0; i <= 14; i++) { const u = i / 7 - 1, z = zc + 0.6 * u, d = 0.40 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 6)), 1 / 6) + 0.005, at = (r, o) => [s * (0.425 + 0.30 * r + 0.1 * r * r + 0.95 * o), low(0.42, z) - 0.95 * r + 0.3 * o, z]; L.push([at(0, 0.012), at(d - 0.01, 0.012), at(d, 0), at(d - 0.01, -0.012), at(0, -0.012)]); } return L; }, lip = s => cvRope(flap(s).map(r => r[2]), 0.009, 40);
  const sides = [1, -1].map(s => { const f = bellyRows(flap(s), true); if (s > 0) f.index.array.reverse(), f.computeVertexNormals(); return f; }); bellyMesh(sides, M.porcelain, b);
  bellyMesh([cvRope(ring(1, 0.012), 0.014, 112), lip(1), lip(-1), cvLine([-0.4, low(0.4, 1.17) - 0.02, 1.17], [0.4, low(0.4, 1.17) - 0.02, 1.17], 0.016, 8)], M.gold, b); bellyMesh([1, -1].map(s => cvLine([s * 0.33, low(0.33, 0.7) - 0.016, 0.7], [s * 0.33, low(0.33, 1.6) - 0.016, 1.6], 0.012, 6)), M.warm, b); ship.add(b);
}

// ---------- The arrival: a jump ----------

// In place of the usual landing (js/cine.js): from far above, a line of dust and five sails; then the Lumen comes down behind them.
function convoyArrival(onDone) {
  const first = stepIs('to_kesh') || stepIs('k_drop'); G.landT = 0; R.shipFall = 0; if (stepIs('k_sky') && convoyStands()) { G.landT = 0; LR.come = 6; playCine([{ dur: 6.4, fov: 48, ...worldCard(), at: (t, pos, look) => { const w = WELL.ship; pos.set(w[0] + 15 - 3 * t, 2.2, w[1] + 13 - 2 * t); look.set(w[0] - 2, 2 + 9 * (1 - easeIO(Math.min(1, t * 1.2))), w[1]); } }], () => { LR.come = 0; R.cam.ready = false; standHero(); onDone(); }); return; }
  setStand(false); const p = G.player; enterHatch(); LR.dive = 34; R.heroHide = true;
  playCine([
    { dur: first ? 5.4 : 3.2, fov: 40, ...worldCard(), at: (t, pos, look) => { const k = easeIO(t); pos.set(-22 + 14 * k, 31 - 9 * k, 118 - 12 * k); look.set(64 + 10 * k, 2, 66); } },
    { dur: first ? 4.8 : 2.6, fov: 46, start: () => { if (first) filmSay(...KESH_SAYS.M01); }, tick: t => { LR.dive = 34 * Math.pow(1 - easeIO(t), 1.6); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(56 - 6 * k, 8.4 + k, 96 - 6 * k); look.set(32 + 3 * k, 8 + 17 * Math.pow(1 - k, 2), 70); } },
  ], () => { LR.dive = 0; R.heroHide = false; R.cam.ready = false; onDone(); });
  void p;
}
function enterHatch() {
  const p = G.player; LR.hatch = { t: 0 }; LR.dive = 0; CV.hold = true; p.x = HATCH.x * PX; p.y = HATCH.z * PX; p.deck = 0; p.over = true; p.lift = HATCH.h; p.angle = 0; R.cam.yaw = 0; LOOK.tilt = -0.2; CV.cam = hatchCam; LR.ramp.visible = true; LR.fore = 1; LR.ladder.visible = false;
}
const hatchCam = (pos, look) => { const h = LR.hatch, k = easeIO(clamp((h ? h.t : 9) / 3.2, 0, 1)); pos.set(HATCH.x - 3.9 - 0.4 * k, HATCH.h + 2.35 + 0.35 * k, HATCH.z + 2.3); look.set(HATCH.x + 8, HATCH.h - 2.2, HATCH.z - 0.6); return 60; };
const jumpCam = (pos, look, dt) => { const p = G.player, h = CV.fly ? CV.fly.h : 3, x = p.x / PX, z = p.y / PX, J = LR.jc || (LR.jc = [HATCH.x - 4.3, HATCH.h + 2.7, HATCH.z + 2.3]), k = 1 - Math.pow(0.05, dt || 0.016); J[0] += (x - 6.4 - J[0]) * k; J[1] += (h + 2.5 - J[1]) * k; J[2] += (z + 3.4 - J[2]) * k; pos.set(...J); look.set(x + 1.2, h + 0.9, z); return 62; };
function stepHatch(dt) {
  const h = LR.hatch, p = G.player; h.t += dt; p.x = HATCH.x * PX; p.y = HATCH.z * PX; p.lift = HATCH.h + 0.22 * Math.sin(CV.t * 1.3); p.hp = Math.max(1, p.hp); if (!R.cam.yawFree) R.cam.yaw = lerpAngle(R.cam.yaw, 0, Math.min(1, dt)); const green = h.t > 2; if (green && !h.said) { h.said = 1; if (AUDIO.ctx && !AUDIO.muted) { kVoice('sine', 880, 880, 0.18, 0.12, 0, 0, 0.01); kVoice('sine', 1318, 1318, 0.3, 0.12, 0.14, 0, 0.01); } }
  if (green) G.nearPlace = { kind: 'odd', text: 'jump!', use: jumpDown }; if (h.t > 10 && !h.late) { h.late = 1; if (!keshLog().jumped) keshSay('M03'); }
}
function jumpDown() { // E: onto the canvas, two bounces, and off it
  if (!LR.hatch) return; LR.hatch = null; LR.jc = null; CV.cam = jumpCam; const p = G.player, roof = CV.v.roof, sag = (k, u) => { roof.userData.k = k; roof.userData.u = u; roof.userData.w = 0; sfx('thump', 0.8); kHiss(0.3, 0.3, 'lowpass', 700, 180, 0, 0, 0.8); }; sfx('dash');
  heroFlies({ x: 37.4 * PX, y: 70.1 * PX, h: 5.55 }, 1.15, 1.9, () => { sag(1, 0); keshLog().jumped = 1; if (stepIs('k_drop')) Voice.tell(...KESH_SAYS.M04); heroFlies({ x: 38.2 * PX, y: 70 * PX, h: 5.6 }, 0.72, 1.7, () => { sag(0.6, 0.35); heroFlies({ x: 39.3 * PX, y: 70 * PX, h: 5.7 }, 0.46, 0.6, () => { sag(0.3, 0.8); heroFlies({ x: 42.2 * PX, y: 70 * PX, h: 3 }, 0.55, 0.35, jumped, { h0: 5.7 }); }, { h0: 5.6 }); }, { h0: 5.55 }); }, { h0: p.lift, spin: 0 });
}
function jumped() { CV.hold = false; const c = R.cam; CV.cam = null; c.pos.copy(R.camera.position); c.ready = false; c.yaw = 0; LR.ramp.visible = false; LR.ladder.visible = true; if (stepIs('k_drop')) completeStep(); else { if (G.prog.story.flags.keshNew) { delete G.prog.story.flags.keshNew; keshSay('M72'); } saveGame(); } }

// ---------- The arms, the ramp, and the sand ----------

const buggyFree = () => stepFrom('k_buggy') && !SMOKE.on && !convoyStands() && !stepIs('k_chains') && !stepIs('k_boss');
function armHere() { const p = G.player; if (p.deck !== 1 || p.over) return null; return LR.arms.find(a => a.back <= 0 && Math.abs(p.x / PX - a.x) < 1.7 && (p.y / PX - CV.mid) * a.s > 0.9); }
function takeBuggy(a) { // hop in, swing out, down, and already rolling
  if (LR.drop || CV.fly) return; if (stepIs('k_back')) { ridesTheWyrm(); return; } const p = G.player, z = CV.mid + a.s * 5.2; a.back = 16; LR.drop = { a, t: 0 }; sfx('ui'); LR.stage = 'drop'; if (AUDIO.ctx && !AUDIO.muted) { kVoice('triangle', 660, 655, 0.9, 0.16, 0, 0, 0.01); kVoice('triangle', 990, 985, 0.7, 0.08, 0.02, 0, 0.01); }
  if (!keshLog().said.M15) keshOnce('M15', 'M16'); const n = keshLog().broke || 0; if (n === 3) keshOnce('M21'); else if (n >= 5) keshOnce('M22');
  heroFlies({ x: a.x * PX, y: z * PX, h: 3.0 }, 0.5, 0.9, () => { heroFlies({ x: (a.x + 1) * PX, y: (CV.mid + a.s * 8.2) * PX, h: 0.02 }, 1.0, 0.1, () => { LR.drop = null; a.v.visible = false; p.deck = 0; p.angle = 0; LR.inAt = G.time; startKart(Infinity, false, true, 'sail'); LR.wasKart = true; LR.sandT = 0; sandPuffs(p.x / PX, p.y / PX, 14, 1.8); sfx('thump'); }, { h0: 3.0, spin: 0 }); LR.drop.go = 1; });
}
// E in a buggy: only where it can be hoisted up again. Asked by exitKart (js/kart.js).
function sailExitOk() {
  const p = G.player, x = p.x / PX, z = p.y / PX, k = G.kart; if (skidNear(6)) { raceSkid(); return false; } if (k && k.air > 0.3 || kindly() && G.time - (LR.inAt ?? -9) < 5) return false; /* E pressed twice: nobody climbs out of what he has just climbed into */ const a = LR.arms.find(q => Math.abs(x - q.x) < 3.4 && Math.abs(z - CV.mid - q.s * 6) < 4.6);
  if (a) { LR.hoist = a; return true; } if (x < 36 && Math.abs(z - CV.mid) < 7) { LR.hoist = 'ramp'; return true; } if (!(LR.rampT > G.time)) { LR.rampT = G.time + 4; toast('Drive under a wooden arm, or to the ramp at the back', '#ffe0a0', 3500); } return false;
}
function hoistUp() { const p = G.player, a = LR.hoist; LR.hoist = null; if (a && a.x) { a.back = Math.min(a.back, 1.4); heroFlies({ x: a.x * PX, y: (CV.mid + a.s * 1.7) * PX, h: 3 }, 0.75, 1.8, saveGame); } else heroFlies({ x: 36.2 * PX, y: 70 * PX, h: 3 }, 0.8, 1.6, saveGame); void p; }
// A broken buggy: the sail rips, a wheel rolls away, you fly, and the net is there.
function buggyBreaks(why) {
  const p = G.player, k = G.kart, L = keshLog(); if (!k || LR.drop) return; if ((L.broke || 0) >= 5) { p.kbx -= 500; p.kby += (p.y / PX > CV.mid ? 1 : -1) * 260; hardKnock(p.x, p.y, 0.4); sfx('bounce' in SFX ? 'bounce' : 'thump'); shakeCamera(8); return; } // the one with the mattress
  L.broke = (L.broke || 0) + 1; const x = p.x / PX, z = p.y / PX; G.kart = null; delete G.prog.driving; if (typeof humStopAll === 'function') humStopAll('drive-'); LR.wasKart = false; if (LR.wreck) cvDrop(LR.wreck.v); const v = roadBuggy(false); CV.root.add(v); LR.wreck = { v, x, z, t: 0, s: Math.sign(z - CV.mid) || 1 };
  shakeCamera(16); sparks(p.x, p.y, '#ffc06a', 26, 0.7, -1, 0, 1.6); sandPuffs(x, z, 18, 2.4, 0.6, 2); kHiss(0.34, 0.75, 'bandpass', 900, 260, 0, 0, 0.6); kVoice('square', 88, 34, 0.3, 0.3, 0, 0, 0.002); yelpHero(); hardKnock(p.x, p.y, 1);
  const n = L.broke, dragon = typeof kilnWith === 'function' && kilnWith() && kilnAge() === 3; heroFlies({ x: 30.4 * PX, y: 70 * PX, h: 1.7 }, 1.25, 7, () => { sfx('bounce' in SFX ? 'bounce' : 'thump'); heroFlies({ x: 36.4 * PX, y: 70 * PX, h: 3 }, 0.8, 2.6, () => { saveGame(); }, { h0: 1.7 }); }, { spin: 7 });
  setTimeout(() => { if (!G.running || !onRoad()) return; if (dragon && !L.said.M73) keshOnce('M73'); else if (!L.said.M23) { if (why === 'rock') keshOnce('M23', 'M19'); else keshOnce('M23'); } else if (why === 'rock' && !L.said.M19) keshOnce('M19'); else if (n === 2) keshOnce('M20'); }, 1500);
}
const yelpHero = () => { if (AUDIO.ctx && !AUDIO.muted) { kVoice('triangle', 520, 300, 0.5, 0.1, 0, 0, 0.02); } };
// The sand under a buggy: rocks, dunes, the deep sand at the edges, and the dark at the back.
function stepSand(dt) {
  const k = G.kart, p = G.player, x = p.x / PX, z = p.y / PX; LR.sandT += dt; const L = keshLog(); if (!L.said.M17 && LR.sandT > 1.2) keshOnce('M17'); if (!L.said.M18 && keshCarts().some(e => Math.hypot(e.x / PX - x, e.y / PX - z) < 16) && LR.sandT > 6) keshOnce('M18');
  const deep = Math.max(0, (20 - z) / 9, (z - 120) / 9); k.hold = clamp(deep, 0, 0.9); if (deep > 0) p.kby += (z < 70 ? 1 : -1) * 420 * Math.min(1.6, deep) * dt * 3;
  const top = (k.air || 0) > 0.75; LR.rockT = (LR.rockT || 0) - dt;
  if (!top) for (const r of CV.props.rocks) { if (r.gone) continue; const dx = r.x - x, dz = r.z - z, w = r.s * r.solid; if (Math.abs(dx) > w + 1.3 || Math.abs(dz) > w + 0.75) continue; r.gone = true; r.dirty = true; sandPuffs(r.x, r.z, 9, 2, 0.6, 1.4);
    if (Math.abs(dz) > w * 0.72 + 0.3) { p.kby -= Math.sign(dz || 1) * 420; r.gone = false; LR.rockT = 0.6; shakeCamera(6); sfx('thump'); sparks(p.x, p.y, '#ffd9a0', 6, 0.4, -1, 0, 1); r.z += Math.sign(dz || 1) * 0.6; } else { buggyBreaks('rock'); return; } }
  if (!(k.air > 0)) for (const K of CV.props.kinds) if (K.kind === 'dune') for (const d of K.list) if (x > d.x - 1.5 * d.s && x < d.x + 2.4 * d.s && Math.abs(z - d.z) < 2.6 * d.s && typeof kartJump === 'function') { kartJump(5.4 + d.s * 0.7); sandPuffs(x - 1, z, 6); }
  if (x < 13 && LR.bow <= 0) { LR.bow = 0.85; sandPuffs(x, z, 26, 4, 0.5, 4); sfx('boom', 0.5); shakeCamera(12); if (typeof kartJump === 'function') kartJump(8.5); keshOnce('M40'); } if (LR.bow > 0) { LR.bow -= dt; p.kbx = 1050; p.invuln = Math.max(p.invuln, 0.2); }
}
// Clay pots, at the nearest cart ahead or beside.
const potsNear = p => p.x / PX > CV.x0 - 6 && p.x / PX < CV.x1 + 6 && Math.abs(p.y / PX - CV.mid) < 11;
function throwPot() {
  const k = G.kart, p = G.player; if (!k || !k.stones.length) { sfx('ui'); return; } k.stones.shift(); k.stoneT = 0; let e = null, bd = 32; for (const c of keshCarts()) { const dx = (c.x - p.x) / PX, dz = (c.y - p.y) / PX, d = Math.hypot(dx, dz) + (dx < -4 ? 14 : 0); if (d < bd) { bd = d; e = c; } }
  const m = mesh(geo('road-pot', () => new THREE.LatheGeometry([[0, 0], [0.12, 0.01], [0.19, 0.13], [0.17, 0.25], [0.09, 0.33], [0.12, 0.38]].map(q => new THREE.Vector2(...q)), 14)), cvMats().clay, 0, -9, 0, CV.root); LR.pots.push({ m, e, t: 0, T: 0.3 + bd * 0.016, x: p.x / PX, z: p.y / PX, h: 1.2 + (k.air || 0), tx: p.x / PX + 14, tz: p.y / PX + (k.side || 0) / PX * 0.4 }); sfx('swing');
}
function viewPots(dt) {
  for (let i = LR.pots.length - 1; i >= 0; i--) { const q = LR.pots[i]; q.t += dt; const k = Math.min(1, q.t / q.T); if (q.e && !q.e.dead) { q.tx = q.e.x / PX; q.tz = q.e.y / PX; } const x = mix(q.x, q.tx, k), z = mix(q.z, q.tz, k), y = mix(q.h, 1.2, k) + Math.sin(k * Math.PI) * 2.2; q.m.position.set(x, y - deckAt(x, z), z); q.m.rotation.set(q.t * 9, 0, q.t * 7);
    if (k >= 1) { cvDrop(q.m); LR.pots.splice(i, 1); kHiss(0.18, 0.4, 'highpass', 2400, 1500, 0, 0, 0.8); kVoice('triangle', 900, 420, 0.12, 0.14, 0, 0, 0.002); burst(x * PX, z * PX, '#d88a52', 18, 1); if (q.e && !q.e.dead && !G.cine) { damageEnemy(q.e, { id: 'pot', damage: 25, knockback: 0 }, 1, 0); if (q.e.cart) { q.e.cart.reel = 0.5; q.e.cart.vz += rand(-3, 3); } hardKnock(x * PX, z * PX, 0.4); } } }
}

// ---------- Skid ----------

const skidNear = d => { const s = LR.skid, p = G.player; return !!s && s.k >= 1 && Math.hypot(p.x / PX - s.x, p.y / PX - s.z) < d + (G.kart ? 0 : 3); };
function skidModel() {
  if (typeof makeSkid === 'function') return makeSkid(); const v = roadBuggy(false), a = cvActor('sand_raider'); a.position.set(0, 0.1, -0.1); v.add(a); v.userData.rider = a; const M = cvMats(), p = cvPut(v); p(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 5), M.dark, -0.4, 1.7, -1); p(new THREE.PlaneGeometry(0.7, 0.42), mat('#ff8a1a', { side: THREE.DoubleSide }), -0.4, 2.7, -1.36, 0, Math.PI / 2); return v;
}
// beside the buggy, on the side away from the wagons
const skidBeside = () => ({ x: G.player.x / PX + 1.5, z: CV.mid + (G.player.y / PX > CV.mid ? 1 : -1) * Math.max(11.5, Math.abs(G.player.y / PX - CV.mid) + 3.6) });
function skidComes(at = { x: 63.5, z: 78.6 }) { if (LR.skid) return; const v = skidModel(); CV.root.add(v); LR.skid = { v, x: -30, z: at.z + 6, k: 0, at, t: 0 }; }
function viewSkid(dt) {
  const s = LR.skid; if (!s) return; s.t += dt; if (s.away) { s.x -= dt * 8 + s.away * dt * 6; s.away += dt; s.z += dt * 3; if (s.x < -40) { cvDrop(s.v); LR.skid = null; return; } } else { const tx = s.at.x + Math.sin(s.t * 0.6) * 1.2, tz = s.at.z + Math.sin(s.t * 0.9) * 0.5; s.x += clamp(tx - s.x, -14 * dt, 14 * dt); s.z += clamp(tz - s.z, -4 * dt, 4 * dt); if (Math.abs(tx - s.x) < 2) s.k = 1; }
  s.v.position.set(s.x, 0.03 * Math.abs(Math.sin(s.t * 13)), s.z); s.v.rotation.set(0, Math.PI / 2, 0.02 * Math.sin(s.t * 5)); const u = s.v.userData; for (const w of u.wheels || []) (w.children[0] || w).rotation.x = CV.at / 0.42; if (u.move) u.move({ speed: 360, st: 0, boostT: 0 }, dt); if (u.rider) animatePerson(u.rider, 0, viewTime(), { speed: 0, idle: 'Sitting_Idle_Loop' });
  if (dt && Math.random() < 0.6) roadPuff(s.x - 1.2, s.z, 0.8); if ((s.cough = (s.cough || 1) - dt) < 0) { s.cough = rand(1.2, 3.4); soot(s.x - 1.1, 1, s.z, 0.7); if (AUDIO.ctx && !AUDIO.muted) { const k = 0.09 * clamp(1 - Math.hypot(s.x - G.player.x / PX, s.z - G.player.y / PX) / 40, 0, 1); kVoice('sawtooth', 90, 44, 0.16, k, 0, 0, 0.004); kVoice('sawtooth', 74, 38, 0.14, k, 0.19, 0, 0.004); } }
}
function raceSkid(again) {
  if (LR.racing) return; LR.racing = true; const story = stepIs('k_race'), dir = again && Math.random() < 0.5 ? { back: true } : {}; clearRaid(); if (G.kart) { G.kart = null; delete G.prog.driving; } LR.wasKart = false; onDeckAt(60.4, 71.9); if (story) keshLog().said.M30 = 1;
  startRace('needle', dir, r => { LR.racing = false; LR.wasKart = false; onDeckAt(60.4, 71.9); G.player.angle = 0; R.cam.ready = false; const L = keshLog(), won = !!(r && r.won); if (LR.skid) { LR.skid.away = 0.01; }
    if (won) { G.prog.gold += story || L.owes ? 300 : 60 + 10 * Math.min(9, Math.floor(Math.random() * 10)); L.pennant = 1; if (L.owes) delete L.owes; sfx('coin'); } else if (story) L.owes = 1; RAID.slate = '';
    if (story) { if (won) keshSay('M33', 'M35'); else keshSay('M34', 'M35'); completeStep(); } else toast(won ? 'You won!' : 'Skid won. He looks pleased.', '#ffd98a'); saveGame(); });
}

// ---------- Old Smoke ----------

// The one place to swap the truck for a modelled one. Built relative to its deck (y = 0), x forward.
function makeSmoke() {
  const g = new THREE.Group(), rail = new THREE.Group(), far = cvPut(rail), M = cvMats(), p = cvPut(g), rust = scanMaterial('#6d3b22', 'paint', 1.6, { metalness: 0.4, roughness: 0.7 }), old = scanMaterial('#48291c', 'paint', 1.6, { metalness: 0.4, roughness: 0.8 }), K = scanMaterial('#4c423e', 'paint', 1.4, { metalness: 0.25, roughness: 0.8 }), deck = scanMaterial('#a8794c', 'planks', 1.5, { roughness: 0.95 }), deck2 = scanMaterial('#8a5f3c', 'planks', 1.5, { roughness: 0.95 }), red = scanMaterial('#a83020', 'paint', 1.4, { metalness: 0.3, roughness: 0.6 });
  for (let i = 0; i < 16; i++) p(new THREE.BoxGeometry(0.96, 0.12, 6.8), i % 5 === 2 ? rust : i % 2 ? deck : deck2, -7.5 + i, -0.07, 0); p(new THREE.BoxGeometry(15.6, 1.5, 6.5), old, 0, -0.95, 0); p(new THREE.BoxGeometry(14.8, 0.7, 4.2), K, 0, -2.0, 0);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) p(new THREE.BoxGeometry(2.4, 1.25, 0.14), i % 3 === 1 ? red : i % 2 ? rust : old, -6.6 + i * 2.62, -0.95 + 0.06 * (i % 2), s * 3.36, 0, 0, (i % 3 - 1) * 0.03); const P = s > 0 ? far : p; for (let i = 0; i <= 8; i++) P(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 6), K, -7.8 + i * 1.95, 0.47, s * 3.32); P(cvLine([-7.8, 0.86, s * 3.32], [7.8, 0.86, s * 3.32], 0.055, 6), rust); P(cvLine([-7.8, 0.45, s * 3.32], [7.8, 0.45, s * 3.32], 0.04, 6), rust); }
  // The jaw in front: a plough with teeth. Two lamps like eyes above it.
  for (const s of [-1, 1]) { const q = p(new THREE.BoxGeometry(3.9, 2.1, 0.28), rust, 9.3, -1.5, s * 1.5, 0, s * 0.86, 0); q.rotation.z = 0; for (let i = 0; i < 5; i++) p(new THREE.ConeGeometry(0.26, 1.1, 5), M.iron, 10.4 - i * 0.62, -2.5, s * (0.35 + i * 0.68), 0, 0, -1.9); p(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), K, 8.0, -0.6, s * 2.2, 0, 0, Math.PI / 2); p(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 18), M.lamp, 8.17, -0.6, s * 2.2, 0, 0, Math.PI / 2); }
  // The bow: horns, two pipes that smoke, a flag as big as a sail, and the wheel nobody holds while Raxa fights.
  for (const s of [-1, 1]) { const H = new THREE.TorusGeometry(1.5, 0.24, 9, 20, 2.2), a = H.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getY(i), a.getX(i)) / 2.2, r = Math.hypot(a.getX(i), a.getY(i)), k = 1.25 - 1.05 * clamp(t, 0, 1); const q = (r - 1.5) * k + 1.5; a.setXYZ(i, a.getX(i) / r * q, a.getY(i) / r * q, a.getZ(i) * k); } H.computeVertexNormals(); p(H, scanMaterial('#ead6a8', 'paint', 2, { roughness: 0.6 }), 8.5, 0.5, s * 2.6, 0.25 * s, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.5);
    p(new THREE.CylinderGeometry(0.17, 0.2, 2.6, 12), K, 7.9, 1.2, s * 3.1); p(new THREE.CylinderGeometry(0.3, 0.17, 0.34, 12), rust, 7.9, 2.6, s * 3.1); for (const y of [0.5, 1.6]) p(new THREE.TorusGeometry(0.2, 0.05, 6, 16), red, 7.9, y, s * 3.1, Math.PI / 2); p(new THREE.SphereGeometry(0.15, 10, 8), M.lamp, -7.7, 1.12, s * 3.32); p(new THREE.SphereGeometry(0.15, 10, 8), M.lamp, 3.9, 1.05, s * 3.32); }
  p(new THREE.CylinderGeometry(0.08, 0.11, 6.4, 8), M.dark, 7.7, 3.2, -1.9); { const F = new THREE.PlaneGeometry(3.0, 2.0, 10, 4).translate(-1.55, 5.2, -1.9), a = F.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + 0.16 * Math.sin(a.getX(i) * 2.4) * Math.min(1, -a.getX(i))); F.translate(7.7, 0, 0); F.computeVertexNormals(); p(F, jawFlag()); }
  p(new THREE.CylinderGeometry(0.1, 0.16, 1.1, 8), M.bronze, 7.0, 0.55, 0); p(new THREE.TorusGeometry(0.62, 0.05, 8, 26), M.bronze, 6.86, 1.35, 0, 0, Math.PI / 2, 0); for (let i = 0; i < 4; i++) p(new THREE.CylinderGeometry(0.028, 0.028, 1.6, 6), M.dark, 6.86, 1.35, 0, i * Math.PI / 4);
  // Scrap plates between the posts of the rail, and patches on the planks.
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) if ((i * 5 + (s > 0 ? 2 : 0)) % 3) (s > 0 ? far : p)(new THREE.BoxGeometry(1.45, 0.52 + 0.1 * (i % 3), 0.05), [rust, red, M.teal, old, M.ochre][(i * 3 + (s > 0 ? 1 : 0)) % 5], -6.8 + i * 1.95, 0.48, s * 3.38, 0, 0, 0.05 * (i % 3 - 1));
  for (const [x, z, w, d, a] of [[-4.4, 1.7, 1.5, 1.1, 0.1], [1.6, -1.8, 1.8, 1.2, -0.08], [4.9, 1.2, 1.2, 1.6, 0.2]]) p(new THREE.BoxGeometry(w, 0.03, d), rust, x, 0.005, z, 0, a, 0);
  // Behind: the engine house and its two chimneys. Between them the fire, behind bars, and two dials that say too much.
  p(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 22), K, -8.28, 0.62, 0, 0, 0, Math.PI / 2); p(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 22), M.lamp, -8.21, 0.62, 0, 0, 0, Math.PI / 2); for (const z of [-0.3, -0.1, 0.1, 0.3]) p(new THREE.BoxGeometry(0.05, 0.98, 0.06), K, -8.16, 0.62, z);
  for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), M.bronze, -8.42, 1.25, s * 1.35, 0, 0, Math.PI / 2 - 0.35); p(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), M.cream, -8.37, 1.26, s * 1.35, 0, 0, Math.PI / 2 - 0.35); p(new THREE.BoxGeometry(0.03, 0.26, 0.04), M.red, -8.33, 1.33, s * 1.35, s * 0.7, 0, -0.35); }
  p(new THREE.BoxGeometry(2.6, 2.0, 6.0), old, -9.2, -0.6, 0); p(new THREE.CylinderGeometry(1.1, 1.1, 5.4, 22), rust, -9.4, 0.7, 0, Math.PI / 2); for (const z of [-2, -0.7, 0.7, 2]) p(new THREE.TorusGeometry(1.12, 0.08, 6, 26), K, -9.4, 0.7, z);
  const chimney = z => { const c = new THREE.Group(), q = cvPut(c); q(new THREE.CylinderGeometry(0.42, 0.5, 4.4, 14), K, 0, 2.2, 0); q(new THREE.CylinderGeometry(0.62, 0.44, 0.5, 14), rust, 0, 4.5, 0); for (const y of [1.2, 2.6]) q(new THREE.TorusGeometry(0.48, 0.07, 6, 18), red, 0, y, 0, Math.PI / 2); packTown(c); c.position.set(-9.6, 1.2, z); return c; };
  packTown(g); packTown(rail); const C = [chimney(-2.1), chimney(2.1)]; g.add(rail, ...C); const horn = new THREE.Group(), h = cvPut(horn); h(new THREE.CylinderGeometry(0.42, 0.08, 1.3, 16, 1, true), M.bronze, 0, 0, 0, 0, 0, -Math.PI / 2); packTown(horn); horn.position.set(-7.4, 1.9, 2.6); g.add(horn);
  const wheel = geo('smoke-wheel', () => { const w = new THREE.Group(), q = cvPut(w); q(new THREE.CylinderGeometry(1.45, 1.45, 0.9, 26), K, 0, 0, 0, Math.PI / 2); q(new THREE.CylinderGeometry(0.8, 0.8, 0.96, 18), rust, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; q(new THREE.BoxGeometry(0.3, 0.22, 0.98), M.iron, Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0, 0, 0, a); } packTown(w); return w.children; }), wheels = [];
  for (const x of [-6, -1.6, 5.4]) for (const s of [-1, 1]) { const w = new THREE.Group(); for (const o of wheel) { const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = o.castShadow; m.layers.mask = o.layers.mask; w.add(m); } w.position.set(x, -2.0, s * 3.3); g.add(w); wheels.push(w); }
  Object.assign(g.userData, { wheels, chimneys: C, horn, rail }); return g; // the far rail can break off (js/oldsmoke.js)
}
function smokeComes(x, z) { if (!LR.truck) { const v = typeof keshSmoke === 'function' ? keshSmoke() : makeSmoke(); CV.root.add(v); LR.truck = { v, at: [x, z], t: 0, loose: [] }; SMOKE.x = -34; SMOKE.z = z + 5; for (let i = 0; i < 3; i++) { const q = new THREE.Group(), p = cvPut(q); p(i ? new THREE.CylinderGeometry(0.36, 0.36, 0.8, 18) : new THREE.BoxGeometry(0.8, 0.7, 0.8), i ? scanMaterial(i > 1 ? '#3f9a94' : '#d88a30', 'paint', 1.4, { roughness: 0.7 }) : cvMats().plank, 0, 0.4, 0); if (i) for (const y of [0.05, 0.4, 0.75]) p(new THREE.TorusGeometry(0.365, 0.035, 6, 18), cvMats().iron, 0, y, 0, Math.PI / 2); packTown(q); v.add(q); q.position.set(-5.5 + i * 1.5, 0, 0); LR.truck.loose.push({ v: q, z: 0, vz: 0 }); } } LR.truck.at = [x, z]; LR.truck.leave = 0; SMOKE.on = true; SMOKE.tip = 0; setDecks(); }
function smokeGoes() { endActs(); if (LR.truck) LR.truck.leave = 0.01; }
function viewSmoke(dt) {
  const T = LR.truck; if (!T) return; const S = SMOKE, x0 = S.x, z0 = S.z; T.t += dt; if (T.leave) { T.leave += dt; S.x -= dt * Math.min(15, 2 + T.leave * 4); S.z += dt * 1.2; if (S.x < -40) { cvDrop(T.v); LR.truck = null; S.on = false; S.tip = 0; setDecks(); return; } } else { S.x += clamp((T.at[0] - S.x) * 1.2, -13, 13) * dt; S.z += clamp((T.at[1] - S.z) * 1.4, -4, 4) * dt; }
  if (G.player.deck === 2 && !G.player.over) { const mx = (S.x - x0) * PX, mz = (S.z - z0) * PX; for (const q of [G.player, ...G.enemies.filter(o => o.deck === 2)]) { q.x += mx; q.y += mz; } } viewRailOff(T, dt); // whoever stands on it comes along
  const h = 0.05 * Math.sin(T.t * 11) + 0.04 * Math.sin(T.t * 17); T.v.position.set(S.x, h, S.z); T.v.rotation.x = Math.atan(S.tip); T.v.updateMatrixWorld(); for (const w of T.v.userData.wheels) w.rotation.z = -CV.at / 1.45; for (const q of T.loose) { q.vz += S.tip * -26 * dt * (Math.abs(S.tip) > 0.03 ? 1 : 0); q.vz *= Math.pow(0.12, dt); q.z = clamp(q.z + q.vz * dt, -2.7, 2.7); if (Math.abs(q.z) >= 2.7) q.vz = 0; q.v.position.z = q.z; }
  for (const c of T.v.userData.chimneys) { if (!c.userData.trail) c.userData.trail = windTrail('chimney', SMOKE_TRAIL, c); c.userData.trail.visible = !c.userData.fell; } if (!T.trail) { T.trail = windTrail('truck', TRUCK_TRAIL, T.v); windTrail('bow', BOW_TRAIL, T.v); }
  const d = Math.hypot(S.x - G.player.x / PX, S.z - G.player.y / PX), k = clamp(1.25 - d / 55, 0, 1); hum('raid-smoke', { type: 'sawtooth', freq: 31 + 3 * Math.sin(T.t * 5), gain: 0.16 * k, filter: 190 + 160 * k, rough: 0.6 });
}
// The chains: links on a sagging line from the truck to a hook in the rail.
const HOOKS = [[37.2, 73], [52.6, 73], [66.4, 73]];
ENEMY_TYPES.smoke_hook = { id: 'smoke_hook', name: 'The Hook', hp: 100, speed: 0, damage: 0, radius: 24, gold: 12, mass: 99, aggro: 0, color: '#c8a050', robot: true, special: true, hook: true, model: { kind: 'hook' } };
function makeHook() { const g = new THREE.Group(), M = cvMats(), p = cvPut(g), hot = mat('#ffb040', { basic: true }); p(new THREE.TorusGeometry(0.46, 0.13, 10, 22, 4.4), M.iron, 0, 0.75, 0.15, 0, Math.PI / 2, 2.6); p(new THREE.ConeGeometry(0.16, 0.5, 8), M.iron, 0, 0.42, -0.36, -2.4); p(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 10), M.iron, 0, 0.98, 0.6, 1.3); p(new THREE.TorusGeometry(0.2, 0.05, 8, 18), hot, 0, 0.75, 0.15, 0, Math.PI / 2); packTown(g); g.traverse(o => { if (o.isMesh) o.geometry.userData.own = 1; }); /* freeView (js/sculpt.js) gives them back */ Object.assign(g.userData, { kind: 'hook', height: 1.6 }); return g; }
{ const f = makeEnemyModel; makeEnemyModel = function (type) { return type.model.kind === 'hook' ? makeHook() : f(type); }; }
function linkMesh() { const g = new THREE.TorusGeometry(0.17, 0.05, 6, 12); g.scale(1.45, 1, 1); const m = new THREE.InstancedMesh(track(g), cvMats().iron, 44); m.frustumCulled = false; m.castShadow = true; CV.root.add(m); return m; }
const lkA = new THREE.Vector3(), lkB = new THREE.Vector3(), lkQ = new THREE.Quaternion(), lkX = new THREE.Vector3(1, 0, 0), lkR = new THREE.Quaternion();
function layChain(m, a, b, sag, whip = 0) { for (let i = 0; i < 44; i++) { const q = k => { const x = mix(a[0], b[0], k), z = mix(a[2], b[2], k); return [x, mix(a[1], b[1], k) - 4 * sag * k * (1 - k) + whip * Math.sin(k * 14 + CV.t * 22) * k, z]; }, u = q(i / 43), v = q(Math.min(1, (i + 1) / 43)), w = q(Math.max(0, (i - 1) / 43)); lkB.set(v[0] - w[0], v[1] - w[1], v[2] - w[2]).normalize(); cvD.position.set(u[0], u[1] - deckAt(u[0], u[2]), u[2]); cvD.quaternion.setFromUnitVectors(lkX, lkB).multiply(lkR.setFromAxisAngle(lkX, i % 2 ? Math.PI / 2 : 0)); cvD.scale.setScalar(1); cvD.updateMatrix(); m.setMatrixAt(i, cvD.matrix); } cvD.quaternion.identity(); m.instanceMatrix.needsUpdate = true; }
function viewChains(dt) {
  for (let i = LR.chains.length - 1; i >= 0; i--) { const c = LR.chains[i], a = [SMOKE.x + 7.6, 3.1, SMOKE.z - 3.0]; if (c.off) { c.off += dt; const k = Math.min(1, c.off / 0.9), b = [mix(c.x, a[0] + 3, k), Math.max(0.2, 3.7 + 2 * Math.sin(k * 3) - 4 * k), mix(c.z, a[2] - 1, k)]; layChain(c.m, a, b, 0.4, 0.5 * (1 - k)); if (c.off > 2.6) { cvDrop(c.m); LR.chains.splice(i, 1); } continue; }
    c.t += dt; const k = Math.min(1, c.t / 0.5), b = [mix(a[0], c.x, k), 3.75 + 5 * Math.sin(k * Math.PI) * (k < 1 ? 1 : 0), mix(a[2], c.z, k)]; layChain(c.m, a, b, 0.5 + 0.12 * Math.sin(CV.t * 9 + i), 0.02); }
}
function fireHook(i) { const [x, z] = HOOKS[i], c = { i, x, z, t: 0, m: linkMesh() }, round = LR.round; LR.chains.push(c); sfx('launch'); setTimeout(() => { if (!G.running || !onRoad() || !LR.hooks || LR.round !== round) return; /* the step began anew while it flew */ sfx('thump'); sfx('crit'); shakeCamera(12); sparks(x * PX, z * PX, '#ffc06a', 24, 0.8, 0, -1, 1); if (!stepIs('k_chains')) return; const e = makeEnemy(ENEMY_TYPES.smoke_hook, roadZone(), x * PX, (z - 0.35) * PX, { spawnT: 0, face: -Math.PI / 2, deck: 1, road: 'none', hook: { i, n: 0, c, cd: 0 }, label: 'Hit the hook!', labelColor: '#ffc040' }); e.hp = e.maxHp = 1e6; G.enemies.push(e); LR.hooks.push(e); }, 520); }
function stepHooks(dt) { // four blows each, whatever they are struck with
  const need = LR.hookNeed || 4; for (const e of LR.hooks) { const h = e.hook; h.cd -= dt; e.kbx = e.kby = 0; e.stunT = e.burnT = 0; const full = e.maxHp * (1 - h.n / need); if (e.hp < full - 0.5 || e.dead) { if (h.cd <= 0) { h.n++; h.cd = 0.24; sfx('parry', 0.7); shakeCamera(5); sparks(e.x, e.y, '#ffd080', 16, 0.9, 0, -1, 1); } e.hp = Math.max(1, e.maxHp * (1 - h.n / need)); if (h.n >= need && !e.done) { e.done = true; h.c.off = 0.01; h.c.x = e.x / PX; h.c.z = e.y / PX; e.dead = true; e.gone = true; sfx('boom', 0.6); hardKnock(e.x, e.y, 1, true); G.hitStop = 0.08; hookOff(); } else e.dead = false; } }
  LR.hooks = LR.hooks.filter(e => !e.done);
}
// Raxa's crew slides down the chain.
function crewSlides(i, id) { const T = SMOKE, [x, z] = HOOKS[i], e = makeEnemy(ENEMY_TYPES[id], roadZone(), (T.x + 6) * PX, (T.z - 2.4) * PX, { spawnT: 0, face: 0, raider: 1, aware: true, road: 'hop', over: true, fighter: 1, alt: 3.4 }); const x1 = clamp(x + rand(-2, 2.4), 35.5, 103); e.hop = { t: 0, T: 1.5, x0: e.x, y0: e.y, h0: 4.2, x1: x1 * PX, y1: (z - rand(1, 2.4)) * PX, arc: -0.5 }; G.enemies.push(e); kHiss(1.2, 0.16, 'bandpass', 1700, 2600, 0, 0, 3); return e; }

// ---------- Captain Raxa at full speed ----------

const raxaHere = () => G.enemies.find(e => e.storyBoss && !e.dead && e.type.id === 'syndicate_captain');
function swingOver() { // on the hook, from the mast of the Buggy deck
  if (CV.fly || !SMOKE.on) return; const p = G.player, line = LR.line || (LR.line = mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 1, 6).translate(0, 0.5, 0)), cvMats().rope, 0, -20, 0, CV.root)); line.frustumCulled = false; sfx('dash'); clearRaid(); G.player.hp = Math.max(p.hp, maxHp() * 0.6);
  CV.cam = (pos, look, dt) => { const f = CV.fly, h = f ? f.h : 3.4, x = p.x / PX, z = p.y / PX, J = LR.jc || (LR.jc = [x - 7, h + 3.2, z - 5]), k = 1 - Math.pow(0.1, dt || 0.016); J[0] += (x - 7.5 - J[0]) * k; J[1] += (h + 2.8 - J[1]) * k; J[2] += (z - 5.5 - J[2]) * k; pos.set(...J); look.set(x + 2, h + 1, z + 1); return 60; }; LR.jc = null; LR.swing = [60.2, 11.6, 74];
  heroFlies({ x: (SMOKE.x - 1.6) * PX, y: (SMOKE.z - 1.2) * PX, h: 3.4 }, 1.35, -1.1, () => { p.deck = 2; LR.swing = null; line.position.y = -20; CV.cam = null; R.cam.ready = false; R.cam.yaw = 0.2; raxaStands(LR.echo); });
}
function raxaStands(echo) {
  const z = roadZone(), id = 'syndicate_captain', e = makeEnemy(ENEMY_TYPES[id], z, (SMOKE.x + 4.6) * PX, SMOKE.z * PX, { storyBoss: !echo, label: ENEMY_TYPES[id].name, labelColor: '#ff6a5a', spawnT: 1.2, deck: 2, landed: true, aware: true }); e.maxHp = Math.round(e.maxHp * 1.25); const w = G.bossWound && G.bossWound.id === id ? G.bossWound : null; e.hp = w ? Math.round(e.maxHp * clamp(w.left + challenge().bossKeeps, 0.05, 1)) : e.maxHp; G.bossWound = null; G.enemies.push(e); LR.swerve = { t: 6, dir: 1, k: 0, n: 0 }; endActs(); sfx('boss');
  if (echo) { e.storyBoss = e.echo = true; e.label = `Echo of ${e.type.name}`; e.labelColor = '#ffb08a'; e.maxHp = e.hp = Math.round(e.maxHp * 2.1 * (1 + 0.55 * Math.max(0, 5 - z.tier))); e.damage = Math.round(e.damage * 1.25); G.trial = { e, x: e.x, y: e.y }; G.player.hp = maxHp(); startMusic(); return; }
  const go = () => { if (w) { e.spawnT = 0.9; e.bossT = 2.2; startMusic(); } else bossEntrance(e); }; if (!w && !keshLog().said.raxa) { keshLog().said.raxa = 1; playDialogue([['zara', 'Raxa never goes anywhere without her gunners. Good luck, hero.'], ['raxa', 'I went back four thousand years to hide, and still somebody finds me!']], go); } else go();
}
function stepSwerve(dt) { // the horn, and then the deck tips: whoever does not hold on goes over the side
  const s = LR.swerve, p = G.player, e = raxaHere(); if (!s || !e || !SMOKE.on) { SMOKE.tip *= Math.pow(0.05, dt); return; } if (p.deck !== 2) return; raxaActs(e, dt); s.t -= dt; const last = LR.acts && LR.acts.n === 3;
  if (s.t <= 0 && !s.horn) { s.horn = 1; s.n = (s.n || 0) + 1; s.dir = last ? 1 : Math.random() < 0.5 ? -1 : 1; if (AUDIO.ctx && !AUDIO.muted) for (const f of [110, 147, 165]) kVoice('sawtooth', f, f * 0.97, 1.05, 0.09, 0, s.dir * 0.4, 0.05); if (!keshOnce('M43')) keshOnce('M44'); LR.truck && (LR.truck.toot = 1); }
  if (s.horn && s.t < -1) { const u = -1 - s.t, k = u < 0.45 ? sstep(0, 0.45, u) : u < 2 ? 1 : 1 - sstep(2, 2.8, u); SMOKE.tip = -0.16 * s.dir * k; if (u < 0.05 && !s.creak) { s.creak = 1; shakeCamera(12); kHiss(1.6, 0.4, 'bandpass', 500, 220, 0, 0, 0.8); }
    if (k > 0.5) { if (!p.over) { p.y += s.dir * 2.1 * PX * dt; if (u > 0.45 && Math.abs(p.y / PX - SMOKE.z) > SMOKE.half[1] - 0.8) truckOverboard(s.dir); } for (const q of G.enemies) if (q !== e && !q.dead && q.deck === 2 && !q.over && !q.type.boss) q.kby = s.dir * 640; for (const c of G.pickups) if (onSmoke(c.x, c.y)) c.y += s.dir * 90 * dt; }
    if (u >= 2.8) { SMOKE.tip = 0; s.horn = 0; s.creak = 0; s.t = last ? rand(6, 7.5) : rand(12, 15); } }
}
const onSmoke = (x, y) => SMOKE.on && Math.abs(x / PX - SMOKE.x) < SMOKE.half[0] + 0.6 && Math.abs(y / PX - SMOKE.z) < SMOKE.half[1] + 0.6;
// The end: she is not beaten down, she leaves.
function raxaLeaves() {
  endActs();
  if (LR.echo) { for (const e of G.enemies) if (e.deck === 2) e.dead = true; LR.swerve = null; SMOKE.tip = 0; onDeckAt(55, 71.6); R.cam.ready = false; LR.echo = 0; smokeGoes(); RAID.mode = 'slow'; RAID.quiet = 20; saveGame(); return; }
  const p = G.player, S = SMOKE, raxa = cvActor('syndicate_captain'), a = { x: S.x + 3.4, z: S.z + 1.6, y: 0 }; R.scene.add(raxa); G.enemies = G.enemies.filter(e => e.type.boss || e.deck !== 2); for (const e of G.enemies) if (e.deck === 2) e.dead = true; G.hazards = []; G.telegraphs = []; G.projectiles = []; LR.swerve = null; SMOKE.tip = 0; G.combatT = 0;
  const C = LR.truck && LR.truck.v.userData.chimneys[1]; const skid = LR.skid || (skidComes({ x: S.x + 4, z: S.z + 6.6 }), LR.skid); skid.away = 0; skid.at = { x: S.x + 4.4, z: S.z + 6.4 }; skid.x = S.x - 22; skid.z = S.z + 9; const book = mesh(track(new THREE.BoxGeometry(0.42, 0.1, 0.56)), mat('#7a2a22', { rough: 0.8 }), 0, -9, 0, R.scene); book.castShadow = true; mesh(box(0.38, 0.07, 0.52), mat('#f0e2c0'), 0.02, 0, 0, book);
  const put = (x, y, z, r, o) => { raxa.position.set(x, y - deckAt(x, z), z); raxa.rotation.y = r; if (raxa.userData.kind === 'human') animatePerson(raxa, 0, performance.now() / 1000, o); }, hx = p.x / PX, hz = p.y / PX;
  playCine([
    { dur: 3.6, fov: 48, start: () => { filmSay(...KESH_SAYS.M45); sfx('boom'); shakeCamera(20); if (C) { C.userData.fell = 0.01; } }, tick: (t, dt) => { if (C && C.userData.fell) { C.userData.fell += dt; const f = C.userData.fell; C.rotation.x = Math.min(2.2, f * f * 1.4); C.position.y = 1.2 - Math.max(0, f - 0.9) * 5; if (Math.random() < 0.8) soot(S.x - 9.4, 5, S.z + 1.6, 2.4); if (Math.random() < 0.3) sparks((S.x - 9) * PX, (S.z + 1.5) * PX, '#ffb050', 5, 1, 0, 1, 1); } put(a.x, 3.4, a.z, Math.PI, { speed: 0 }); }, at: (t, pos, look) => { pos.set(S.x + 11 - 2 * t, 6.4, S.z - 7 + t); look.set(S.x - 2 - 2 * t, 4.8, S.z + 0.6); } },
    { dur: 4.4, fov: 46, start: () => filmSay(...KESH_SAYS.M46), tick: t => { const k = clamp((t - 0.12) / 0.22, 0, 1), s = LR.skid || skid, tx = s.x - 0.2, tz = s.z; if (k < 1) put(mix(a.x, tx, k), mix(3.4, 0.9, k) + Math.sin(k * Math.PI) * 1.5, mix(a.z + 1.4, tz, k), 0, { swim: true, speed: 1 }); else { put(tx - 0.75, 0.85, tz, Math.PI / 2, { speed: 0 }); if (t > 0.45 && !s.away) s.away = 0.01; } }, at: (t, pos, look) => { const s = LR.skid || skid; pos.set(S.x + 14, 3.2, S.z + 11); look.set(mix(S.x + 4, s.x, 0.5), 2.4, S.z + 5); } },
    { dur: 4.6, fov: 40, start: () => { filmSay(...KESH_SAYS.M47); R.scene.remove(raxa); freeView(raxa); }, tick: t => { const k = easeIO(clamp(t / 0.55, 0, 1)); SMOKE.tip = 0.12 * Math.sin(Math.min(1, t * 1.8) * Math.PI); const x = mix(S.x + 2, hx + 0.9, k), z = mix(S.z - 2, hz + 0.3, k); book.position.set(x, 0.09, z); book.rotation.y = 3 * k; }, at: (t, pos, look) => { pos.set(hx + 2.6 - 0.4 * t, 4.6, hz + 2.2); look.set(hx + 0.5, 3.7, hz); } },
  ], () => { raxa.removeFromParent(); cvDrop(book); SMOKE.tip = 0; if (LR.skid && !LR.skid.away) LR.skid.away = 0.01; onDeckAt(55, 71.6); p.angle = R.cam.yaw = 0.9; R.cam.ready = false; smokeGoes(); if (stepIs('k_boss')) completeStep(); else saveGame(); }, { rare: true });
}

// ---------- The Wyrm ----------

// The one place to swap the Wyrm: a back as long as the convoy, x forward, its top at y = 0. userData.eye(open), userData.head.
// Skin of a very old animal: rows of worn scales, light at the rim. One picture, tinted per part.
const WYRM_SKIN = {};
function wyrmSkin(color) {
  if (WYRM_SKIN[color]) return WYRM_SKIN[color]; const map = cityTexture('wyrm-skin', 512, 512, (c, w) => { const r = seededRandom(9); c.fillStyle = '#5c564c'; c.fillRect(0, 0, w, w); const n = 8, s = w / n; for (let j = -1; j < n * 2 + 1; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * s + s / 2, y = j * s * 0.5, l = 58 + ((i + n) * 7 + (j + 2) * 13) % 11 + r() * 4, g = c.createRadialGradient(x, y + s * 0.1, s * 0.08, x, y, s * 0.62); g.addColorStop(0, `hsl(44,8%,${l + 8}%)`); g.addColorStop(0.72, `hsl(60,8%,${l - 8}%)`); g.addColorStop(0.9, `hsl(44,26%,${l + 18}%)`); g.addColorStop(1, 'hsl(60,12%,20%)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, s * 0.56, s * 0.6, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '60,30,15' : '255,225,180'},${0.05 + r() * 0.1})`; c.beginPath(); c.arc(r() * w, r() * w, 1 + r() * 5, 0, TAU); c.fill(); } });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; const m = WYRM_SKIN[color] = new THREE.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: 0.12, roughness: 0.82 }); return m;
}
// All still meshes of a group as one mesh per material. Lengths of a body get as many scales as they need: about one a metre.
function bakeByMat(g) {
  g.updateMatrixWorld(true); const by = new Map(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert(); for (const o of g.children.slice()) { if (!o.isMesh) continue; o.updateMatrixWorld(true); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (o.material.map) { q.computeBoundingBox(); const b = q.boundingBox, U = q.attributes.uv, L = Math.max(b.max.x - b.min.x, 1), W = Math.max(b.max.z - b.min.z, 1), long = L > 40; for (let i = 0; i < U.count; i++) U.setXY(i, long ? U.getY(i) * 12 : U.getX(i) * Math.max(1, Math.round(W * 0.42)), long ? U.getX(i) * 4 : U.getY(i) * Math.max(1, Math.round(L * 0.3))); } const l = by.get(o.material) || []; l.push(q); by.set(o.material, l); g.remove(o); }
  for (const [m, l] of by) { const o = new THREE.Mesh(track(mergeAll(l)), m); o.castShadow = o.receiveShadow = true; g.add(o); }
}
function makeWyrm() {
  if (WYRM_MODEL.glb) { const W = new WyrmBody(WYRM_MODEL.glb), g = new THREE.Group(); g.add(W.root); g.userData = { head: W.head, body: W.root, eye: k => W.eye(k), key: W.key, spark: ownGlow('#58b8ff', 7, 6, 1.4, 0, g, 0.9), W, wake: sandWake() }; return g; }
  const g = new THREE.Group(), hide = wyrmSkin('#cc5c3a'), plate = wyrmSkin('#96392a'), pale = track(new THREE.MeshStandardMaterial({ color: '#e6cfa0', roughness: 0.6 })), body = new THREE.Group(), p = cvPut(body);
  const tube = new THREE.CylinderGeometry(5.2, 5.2, 132, 26, 60, true).rotateZ(-Math.PI / 2), P = tube.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Math.atan2(P.getZ(i), P.getY(i)), k = 1 - 0.55 * sstep(-20, -66, x) + 0.05 * Math.sin(x * 1.6), n = 1 + 0.03 * Math.sin(a * 9 + x * 0.4); P.setY(i, P.getY(i) * k * n); P.setZ(i, P.getZ(i) * k * n); } tube.computeVertexNormals(); p(tube, hide, 0, -5.4, 0);
  for (let i = 0; i < 30; i++) { const x = 58 - i * 4.1, k = 1 - 0.55 * sstep(-20, -66, x), q = new THREE.SphereGeometry(3.2, 16, 8, 0, TAU, 0, 1.15).scale(0.92, 0.42, 1.45); p(q, i % 2 ? plate : hide, x, -5.4 + 4.35 * k, 0, 0, 0, 0.14).scale.setScalar(k); for (const s of [-1, 1]) { p(new THREE.SphereGeometry(2.2, 12, 6, 0, TAU, 0, 1.2).scale(0.95, 0.35, 1.2), plate, x - 1.4, -5.4 + 3.5 * k, s * 3.5 * k, s * 0.75, 0, 0.1).scale.setScalar(k); if (i % 2) p(new THREE.ConeGeometry(0.75, 3.4, 6).scale(1, 1, 0.34), pale, x, -5.4 + 5.6 * k, s * 2.4 * k, s * 0.35, 0, 0.5).scale.setScalar(k); } } bakeByMat(body); g.add(body);
  { const N = new THREE.Group(), n = cvPut(N); for (let i = 0; i < 6; i++) { const k = i / 5; n(new THREE.SphereGeometry(5.0 - 0.5 * k, 22, 14).scale(0.62, 0.92, 1.02), i % 2 ? plate : hide, 56 + i * 2.35, -5.2 + 5.4 * k * k, 0, 0, 0, 0.3 * k); if (i % 2) for (const s of [-1, 1]) n(new THREE.ConeGeometry(0.7, 3, 6).scale(1, 1, 0.34), pale, 55.4 + i * 2.3, -0.9 + 5.4 * k * k, s * 2.2, s * 0.4, 0, 0.6); } bakeByMat(N); g.add(N); }
  const head = new THREE.Group(), h = cvPut(head); h(new THREE.SphereGeometry(5.8, 26, 18).scale(1.5, 0.82, 1.0), hide); h(new THREE.SphereGeometry(5.4, 24, 14, 0, TAU, 0, 1.4).scale(1.45, 0.8, 1.02), plate, -0.6, 0.7, 0, 0, 0, -0.06); h(new THREE.SphereGeometry(3.6, 24, 16).scale(1.5, 0.66, 1), hide, 6.4, -1.3, 0); h(new THREE.SphereGeometry(3.3, 24, 10, 0, TAU, 1.75, 1.4).scale(1.62, 0.78, 1.06), wyrmSkin('#f2d3a4'), 6.2, -1.35, 0); h(new THREE.SphereGeometry(5.7, 26, 10, 0, TAU, 1.95, 1.2).scale(1.5, 0.85, 1.0), wyrmSkin('#f2d3a4'), 0, -0.05, 0); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) h(new THREE.ConeGeometry(0.5, 3.2 - i * 0.3, 6), pale, -4.4 + i * 2.3, 3.7 - i * 0.35, s * (2.4 - i * 0.2), s * 0.5, 0, 0.8); h(new THREE.TorusGeometry(1.25, 0.5, 8, 20), plate, 3.2, 0.9, s * 4.45, 0, s * 0.25, 0); h(new THREE.SphereGeometry(0.4, 10, 8), cvMats().black, 11, -0.8, s * 1.1); } bakeByMat(head);
  const lids = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(3.2, 0.9, s * 4.3); e.rotation.y = s > 0 ? -0.25 : Math.PI + 0.25; const iris = cityTexture('wyrm-eye', 256, 256, (c, w) => { c.fillStyle = '#1a0d06'; c.fillRect(0, 0, w, w); const q = c.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2); q.addColorStop(0, '#ffe07a'); q.addColorStop(0.5, '#f0a02a'); q.addColorStop(0.85, '#a8440f'); q.addColorStop(1, '#2a1006'); c.fillStyle = q; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, TAU); c.fill(); c.strokeStyle = 'rgba(90,30,5,.35)'; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 26, w / 2 + Math.sin(a) * 26); c.lineTo(w / 2 + Math.cos(a) * 118, w / 2 + Math.sin(a) * 118); c.stroke(); } c.fillStyle = '#0a0503'; c.beginPath(); c.ellipse(w / 2, w / 2, 17, 78, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(w * 0.4, w * 0.32, 13, 0, TAU); c.fill(); });
    const ball = new THREE.Mesh(track(new THREE.SphereGeometry(1.15, 24, 16)), new THREE.MeshStandardMaterial({ color: '#2a1408', roughness: 0.15 })), disc = new THREE.Mesh(track(new THREE.SphereGeometry(1.18, 24, 12, 0, TAU, 0, 0.85)), new THREE.MeshStandardMaterial({ map: iris, emissive: '#ffffff', emissiveMap: iris, emissiveIntensity: 0.45, roughness: 0.1 })); { const U = disc.geometry.attributes.uv, Q = disc.geometry.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, 0.5 + Q.getX(i) / 1.8, 0.5 - Q.getZ(i) / 1.8); } disc.rotation.x = Math.PI / 2; e.add(ball, disc);
    const L = []; for (const u of [1, -1]) { const m = new THREE.Mesh(track(new THREE.SphereGeometry(1.27, 22, 10, 0, TAU, 0, Math.PI / 2)), hide); m.castShadow = true; m.userData.u = u; e.add(m); L.push(m); } lids.push(L); e.scale.setScalar(1.05); head.add(e); }
  head.position.set(70, 0.9, 0); g.add(head); g.userData = { head, body, eye(k) { for (const L of lids) for (const m of L) m.rotation.x = m.userData.u > 0 ? -0.15 - 1.25 * k + (Math.PI / 2) * 0.55 : Math.PI + 0.35 + 0.9 * k - 0.86; } }; g.userData.eye(1);
  g.userData.spark = ownGlow('#58b8ff', 7, 6, 1.4, 0, g, 0.9); const key = mesh(track(new THREE.OctahedronGeometry(0.7)), mat('#a8e4ff', { basic: true }), 6, 1.0, 0, g); g.userData.key = key; return g;
}
// The sand it pushes aside: a wave along each flank that swims with the body and always runs backwards.
function sandWake() {
  const V = [], U = [], I = [], N = 60, D = [[3.6, 0.2, 0], [6.3, 1.7, 0.3], [8.4, 0.9, 0.6], [13, 0.0, 1]]; for (const s of [-1, 1]) for (let i = 0; i <= N; i++) { const x = 72 - i * 2.35, w = sstep(70, 46, x) * (1 - 0.6 * sstep(-10, -66, x)); D.forEach(([d, y, e], j) => { V.push(x, y * w, s * d * (0.55 + 0.45 * w)); U.push(e, x); if (i && j) { const a = V.length / 3 - 1; I.push(a - 5, a - 1, a - 4, a - 4, a - 1, a); } }); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { c: { value: new THREE.Color('#f0c088') }, b: { value: new THREE.Color('#a8683a') } }]), vertexShader: 'uniform float wyT; varying vec2 q;\n#include <fog_pars_vertex>\n' + WyrmBody.SWIM + 'void main() { q = uv; vec3 p = position; p.z += wySwim(p.x).x; p.y *= 1.0 + 0.35 * sin(p.x * 0.21 + wyT * 3.0); vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n }', fragmentShader: `uniform float wyT; uniform vec3 c, b; varying vec2 q;\n#include <fog_pars_fragment>\n${HZ_NOISE} void main() { float n = n2(vec2(q.x * 7.0 - wyT * 2.0, q.y * 0.3 + wyT * 4.2)) * 0.6 + n2(vec2(q.x * 19.0 - wyT * 4.0, q.y * 0.9 + wyT * 9.0)) * 0.4, a = smoothstep(1.0, 0.35, q.x + (n - 0.5) * 0.7); gl_FragColor = vec4(mix(b, c, smoothstep(0.15, 0.75, n)), a);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    #include <fog_fragment>
    }` })); m.material.uniforms.wyT = WyrmBody.T; m.frustumCulled = false; m.renderOrder = 1; return m;
}
// The first time it comes up everybody looks: five seconds from between the wagons and the animal, low over the sand.
function wyrmGreets() {
  const p = G.player; if (keshLog().said.M48 || G.kart || CV.fly || CV.cam || CV.hold || G.dialogue || G.modal || G.cine || G.flight || p.deck !== 1 || p.over) return;
  const c = R.camera, a = c.position.clone(), b = c.getWorldDirection(new THREE.Vector3()).multiplyScalar(18).add(a), f0 = c.fov, far = Math.abs(p.x / PX - 86) > 16; let t = 0; CV.hold = true; input.keys.clear(); p.angle = -Math.PI / 2; document.body.classList.add('look-out');
  CV.cam = (pos, look, dt) => {
    t += dt || 0.016; const T = 5.4, k = far ? 1 : easeIO(clamp(Math.min(t / 0.9, (T - t) / 0.7), 0, 1)), s = clamp(t / T, 0, 1);
    pos.set(83 + 4 * s, 4.8 - 0.8 * s, 59.5); look.set(110, 3.8 + 1.6 * s, 54); pos.lerp(a, 1 - k); look.lerp(b, 1 - k);
    if (t >= T) { CV.cam = null; CV.hold = false; R.cam.pos.copy(a); R.cam.ready = false; document.body.classList.remove('look-out'); } return mix(f0, 62, k);
  };
}
function wyrmRises(z = 44, key = true) { if (LR.wyrm) return; const v = makeWyrm(); v.position.set(58, -13, z); CV.root.add(v); v.userData.key.visible = v.userData.spark.visible = key; LR.wyrm = { v, up: 0, want: 1, t: 0, z }; shakeCamera(14); sfx('boom', 0.6); }
function viewWyrm(dt) {
  const W = LR.wyrm; if (!W) return; W.t += dt; W.up += clamp(W.want - W.up, -dt * 0.22, dt * 0.2); const e = easeIO(clamp(W.up, 0, 1)), u = W.v.userData; W.v.position.set(58 + 2 * Math.sin(W.t * 0.3) + (W.dx || 0), mix(-13, 3.2, e) + 0.5 * Math.sin(W.t * 0.8), W.z); W.v.rotation.z = 0.012 * Math.sin(W.t * 0.6); u.head.rotation.set(0, (W.look || 0), 0.05 * Math.sin(W.t * 0.7)); u.spark.material.opacity = 0.6 + 0.35 * Math.sin(W.t * 5); if (u.W) { u.W.breathe(W.t); u.W.distance(Math.abs(R.camera.position.z - W.z)); } else u.key.rotation.y = W.t * 2; if (u.wake) { const k = u.wake; if (!k.parent) CV.root.add(k); k.position.set(W.v.position.x, 0.02, W.z); k.scale.y = Math.max(0.01, sstep(0.1, 0.8, e)); k.visible = e > 0.05; const q = WyrmBody.swim(6, W.t); u.spark.position.set(6, 1.4 + q[1], q[0]); }
  if (W.want <= 0 && W.up <= 0.001) { cvDrop(W.v); if (u.wake) cvDrop(u.wake); LR.wyrm = null; return; } if (dt && CV.want > 1) for (let i = 0; i < 5; i++) { const x = rand(-62, 66), s = Math.random() < 0.6 ? 1 : -1, z = u.wake ? WyrmBody.swim(x, W.t)[0] : 0; cloud(W.v.position.x + x, 0.6, W.z + z + s * (5.8 + rand(-0.6, 1.4)), rand(2, 3.8), 0.92, 0.70, 0.45, rand(1, 2), 1.8, 0.7); } if (dt && CV.want > 1 && W.up > 0.15) for (let i = 0; i < 3; i++) cloud(W.v.position.x + rand(56, 67), rand(0.6, 2.4), W.z + rand(-6, 7), rand(2.6, 5), 0.92, 0.70, 0.45, rand(1.4, 3), 1.6, 0.75); /* the bow wave where it goes down into the sand */ W.blink = (W.blink || 3) - dt; u.eye(W.blink < 0.24 && W.blink > 0 ? Math.abs(W.blink - 0.12) / 0.12 : W.lid ?? 1); if (W.blink < 0) W.blink = rand(3, 6);
}
function ridesTheWyrm() {
  if (LR.racing) return; LR.racing = true; const story = stepIs('k_back'); clearRaid(); LR.wasKart = false;
  startRace('wyrm', story ? {} : { calm: true }, r => { LR.racing = false; onDeckAt(96.6, 71.4); G.player.angle = 0; R.cam.ready = false; LR.wasKart = false; if (LR.wyrm) LR.wyrm.v.userData.key.visible = LR.wyrm.v.userData.spark.visible = false; if (!story) { if (r && !r.skipped) echoBeaten({ type: ENEMY_TYPES.sand_wyrm, x: G.player.x + 60, y: G.player.y }); saveGame(); return; } wyrmLooks(() => completeStep()); });
}
function wyrmLooks(done) { // one eye as large as a wheel; then a long breath, and it swims away
  if (!LR.wyrm) wyrmRises(50, false); const W = LR.wyrm; W.up = 0.75; W.want = 1; W.z = 54; W.dx = -28; W.v.userData.key.visible = W.v.userData.spark.visible = false; const p = G.player; onDeckAt(93.2, 67.2); p.angle = -1.0; let blew = 0; RAID.mode = 'off'; hum('raid-wyrm', { type: 'sine', freq: 38, gain: 0.14, filter: 200, rough: 0.2 });
  const eye = () => [103.2, 5.0, 58.4];
  playCine([
    { dur: 5.4, fov: 50, start: () => filmSay(...KESH_SAYS.M55), at: (t, pos, look) => { const e = eye(), k = easeIO(t); pos.set(91.0 - k * 0.4, 5.3, 71.4 + 0.3 * k); look.set(e[0] - 3 + k, 4.6, e[2]); } },
    { dur: 7.8, fov: 38, start: () => filmSay(...KESH_SAYS.M56), tick: t => { W.lid = t < 0.55 ? 1 : 1 - 0.5 * Math.sin((t - 0.55) / 0.45 * Math.PI); }, at: (t, pos, look) => { const e = eye(); pos.set(e[0] - 2.4 + t, 5.0, 68.6 - 0.8 * t); look.set(e[0], e[1] - 0.1, e[2]); } },
    { dur: 4.4, fov: 52, tick: (t, dt) => { if (t > 0.05 && !blew) { blew = 1; kHiss(3, 0.5, 'lowpass', 900, 160, 0, 0, 0.6); } if (blew && t < 0.5 && dt) for (let i = 0; i < 4; i++) cloud(111 + rand(0, 5), 4 + rand(0, 2), 55 + rand(-2, 4), rand(2, 4), 0.95, 0.78, 0.55, 2, 2.4, 0.8); if (t > 0.35) { W.want = 0; W.dx -= dt * 14; W.v.rotation.x = -0.5 * easeIO((t - 0.35) / 0.65); } }, at: (t, pos, look) => { pos.set(104 - 3 * t, 7.2 + t, 82); look.set(92 - 26 * easeIO(t), 2, 55); } },
  ], () => { humStop('raid-wyrm'); if (LR.wyrm) { LR.wyrm.want = 0; } R.cam.ready = false; onDeckAt(96.4, 70); p.angle = R.cam.yaw = 0; done(); }, { rare: true });
}

// ---------- The steps ----------

const deckMark = (x, z = 70) => ({ x: x * PX, y: z * PX });
Object.assign(OWN_NAMES, { k_drop: 'Jump!', k_run: 'Zara', k_buggy: 'A sail buggy', k_race: 'Skid', k_chains: 'A hook', k_boss: 'Old Smoke', k_back: 'A sail buggy', k_still: 'The big brake', k_sky: 'The Lumen' });
const nearestArm = () => { const p = G.player; let b = null; for (const a of LR.arms) { const d = Math.abs(p.x / PX - a.x) + (a.back > 0 ? 40 : 0) + Math.abs(p.y / PX - CV.mid - a.s * 2) * 0.5; if (!b || d < b.d) b = { d, a }; } return deckMark(b.a.x, CV.mid + b.a.s * 2); };
Object.assign(OWN_STEPS, {
  k_drop: { at: () => (LR.hatch ? null : deckMark(38)), hint: () => 'Wait for the green lamp, then jump.', begin() { if (!LR.hatch && !CV.fly) enterHatch(); }, step() { if (!LR.hatch && !CV.fly) enterHatch(); } },
  k_run: {
    at: () => { const p = npcPos(NPC_BY_ID.zara), e = LR.wave < 3 && G.player.x / PX > 58 && boarders().filter(q => q.raider && !q.hook)[0]; return e ? { x: e.x, y: e.y, label: 'Push him off!' } : { x: p.x, y: p.y }; }, hint: () => 'Go forward along the deck to the striped roof. Push raiders over the rail.',
    begin() { RAID.mode = 'off'; LR.wave = keshLog().said.zara ? 3 : 0; LR.waveT = 0.3; LR.less = 0; },
    step(dt) { // two waves on the way to Zara: the first at the Buggy deck, the second at the jars
      if (LR.wave === 0 && (LR.waveT -= dt) < 0) { LR.wave = 1; openCrack('kesh', 1, true); raidWave({ carts: 1, crew: Array(Math.max(1, 2 - LR.less)).fill('sand_raider'), side: 1, x: clamp(G.player.x / PX + 7, 50, 60) }); }
      else if (LR.wave === 1 && !crewLeft()) { if (LR.fell) { LR.fell = false; LR.less++; LR.wave = 0; LR.waveT = 3; } else { LR.wave = 2; LR.waveT = 3.5; } }
      else if (LR.wave === 2 && !LR.waveOn && (LR.waveT -= dt) < 0) { LR.waveOn = true; RAID.wantJar = 1; raidWave({ carts: raidSize().carts > 1 ? 2 : 1, crew: Array(Math.max(1, 2 - LR.less)).fill('sand_raider'), side: -1, x: 82, quiet: true }); }
      else if (LR.wave === 2 && LR.waveOn && !crewLeft()) { LR.waveOn = false; if (LR.fell) { LR.fell = false; LR.less++; LR.waveT = 3; } else { LR.wave = 3; sfx('quest'); } }
    },
    talk(id) { if (id !== 'zara') return false; if (LR.wave < 3) { playDialogue([KESH_SAYS.M08]); return true; } keshLog().said.zara = 1; completeStep(); return true; },
  },
  k_buggy: {
    at: () => { if (!G.kart) return nearestArm(); const p = G.player; let b = null; for (const e of keshCarts()) { const d = dist(e.x, e.y, p.x, p.y); if (!b || d < b.d) b = { d, e }; } return b ? { x: b.e.x, y: b.e.y, label: 'Push it away!' } : null; }, hint: () => 'Press E at a wooden arm. Slide into the rust carts with Shift.',
    begin() { RAID.mode = 'waves'; RAID.quiet = 5; LR.nag = 0; RAID.plan = () => (G.kart || G.prog.story.count ? { carts: 2, crew: G.kart ? [] : undefined, only: G.kart ? 'road' : undefined, x: G.player.x / PX + 5 } : { carts: Math.min(2, raidSize().carts) }); templePasses(); },
    step(dt) { if (G.prog.story.count >= 4) { if ((LR.fourT = (LR.fourT || 0) + dt) > 2.5) { LR.fourT = 0; completeStep(); } return; } LR.fourT = 0; /* a game closed in the second after the fourth cart waited for a fifth for ever */ if (!G.kart && !LR.drop && (LR.nag += dt) > 40) { LR.nag = 0; keshSay('M14'); } if (G.kart) { LR.nag = 0; if (!RAID.live) RAID.quiet = Math.min(RAID.quiet, 3.5); } const gone = G.kart && RAID.live && !keshCarts().length; LR.noCart = gone ? (LR.noCart || 0) + dt : 0; if (LR.noCart > (kindly() ? 5 : 12)) { LR.noCart = 0; raidWave(RAID.plan()); } /* raiders still aboard kept the next carts away for two minutes. They stay where they are and wait for you */ },
    kill(e) { const s = G.prog.story; if (!e.cart || s.count >= 4) return; s.count++; toast(`${s.count} of 4 carts chased off`, '#5ff0ff', 2500); sfx('coin'); saveGame(); if (s.count >= 4) { const at = R.landN; setTimeout(() => { if (G.running && R.landN === at && stepIs('k_buggy')) { keshSay('M26'); completeStep(); } }, 1200); } },
  },
  k_race: {
    at: () => (LR.skid && LR.skid.k ? { x: LR.skid.x * PX, y: LR.skid.z * PX } : deckMark(62.5, 72)), hint: () => 'Skid drives beside the convoy, with an orange flag. Press E beside him.',
    begin() { RAID.mode = 'waves'; RAID.plan = null; RAID.quiet = 13; LR.raceT = 3.2; LR.called = 0; }, step(dt) { LR.raceT -= dt; if (!LR.called && LR.raceT < 0 && !remarksBusy()) { LR.called = 1; keshSay('M27', 'M28', 'M29'); skidComes(G.kart && kindly() ? skidBeside() : undefined); } if (G.kart && skidNear(5.5)) LR.skid.met = 1; /* on Starbreaker one has to reach him first. Then he keeps beside the buggy there, too: whoever read the card a second late was past him, again and again */ const by = kindly() || LR.skid && LR.skid.met; if (G.kart && by && LR.skid && !LR.skid.away) { const q = skidBeside(); if ((q.z > CV.mid) === (LR.skid.at.z > CV.mid)) LR.skid.at = q; } else if (by && LR.skid && !LR.skid.away && (Math.abs(LR.skid.at.x - 63.5) > 1 || Math.abs(LR.skid.at.z - CV.mid) > 9)) LR.skid.at = { x: 63.5, z: LR.skid.at.z > CV.mid ? 78.6 : 61.4 }; /* whoever sits in the buggy is met there; whoever has lost it, at the rail of the same side, also when it was lost far out in the sand */ if (LR.skid && skidNear(4.5) && !G.nearPlace && !G.kart && G.player.deck === 1) G.nearPlace = { kind: 'odd', text: 'race Skid to the Needle', use: () => raceSkid() }; },
  },
  k_chains: {
    at: () => { const p = G.player; let b = null; for (const e of LR.hooks) { const d = dist(e.x, e.y, p.x, p.y); if (!b || d < b.d) b = { d, e }; } return b ? { x: b.e.x, y: b.e.y - 60 } : LR.wants ? deckMark(HOOKS[0][0], 71.5) : null; }, hint: () => 'Hit the hooks on the right side of the convoy until they let go.',
    begin() { RAID.mode = 'off'; clearRaid(); G.enemies = G.enemies.filter(e => !e.hook); LR.hooks = []; for (const c of LR.chains) cvDrop(c.m); LR.chains = []; LR.chainT = 0; LR.hookT = 2.4; LR.shot = 0; LR.crewT = 5; LR.hookNeed = 4; LR.deep = 0; LR.round = (LR.round || 0) + 1; LR.off = LR.had = clamp(G.prog.story.count | 0, 0, 3); LR.endT = 0; smokeComes(24, 85.5); if (AUDIO.ctx && !AUDIO.muted) for (const f of [98, 131]) kVoice('sawtooth', f, f, 1.6, 0.1, 0.6, 0.4, 0.05); },
    step(dt) {
      LR.chainT += dt; const three = 3 - LR.had; /* as many as were left when it began, however fast the first is broken */ if (LR.shot < three && SMOKE.x > 14 && (LR.hookT -= dt) < 0) { fireHook(LR.shot + LR.had); LR.shot++; LR.hookT = 0.8; } if (LR.fell) { LR.fell = false; LR.hookNeed = 2; } stepHooks(dt);
      if (LR.shot >= three) { const n = LR.off; LR.deep += dt; CV.want = n === 0 ? (LR.deep > 13 ? 9 : 12) : [9, 10.5, 13, 16][n] || cruise(); LR.dark = n === 0 && LR.deep > 13 ? 0.3 : 0.14 * (3 - n) / 3; if (LR.deep > 6 && !remarksBusy()) { if (!keshLog().said.M37) keshOnce('M37'); else if (LR.deep > 22 && n < 2) keshOnce('M40'); } if (LR.deep > 13 && n === 0 && Math.random() < dt * 0.5) shakeCamera(5); if (dt && LR.deep > 13 && Math.random() < 0.5) cloud(rand(4, 24), 0.5, rand(58, 82), rand(3, 5), 0.5, 0.36, 0.26, 2, 2, 0.7); }
      if (LR.off >= 3 && !G.dialogue && (LR.endT += dt) > 3) { LR.endT = -99; completeStep(); return; } // saved, or fallen, in the moment after the last hook: without this nothing ever ended the step
      const max = raidSize().crew + (LR.off ? 1 : 0), now = crewLeft(); if (LR.hooks.length && (LR.crewT -= dt) < 0 && now < max) { const p = G.player, e = LR.hooks.reduce((a, b) => (Math.abs(a.x - p.x) < Math.abs(b.x - p.x) ? a : b)); crewSlides(e.hook.i, LR.off === 2 && !LR.brute && challenge() !== CHALLENGE.gentle ? (LR.brute = 1, 'syndicate_brute') : pick(['syndicate_thug', 'syndicate_thug', 'syndicate_gunner'])); LR.crewT = now ? rand(3.5, 6) : rand(1.4, 2.6); }
    },
  },
  k_boss: {
    at: () => { const e = raxaHere(); return e ? { x: e.x, y: e.y, label: 'Captain Raxa' } : deckMark(55, 72); }, hint: () => (raxaHere() ? 'When the horn blows, stay in the middle of the deck.' : 'Go to the right rail of the buggy wagon and press E.'),
    begin() { RAID.mode = 'off'; CV.want = cruise(); LR.dark = 0; smokeComes(54, 83.6); LR.fell = false; },
    step(dt) { if (!LR.truck) smokeComes(54, 83.6); if (LR.fell) LR.fell = false; stepSwerve(dt); const p = G.player, x = p.x / PX, z = p.y / PX; if (!raxaHere() && !G.bossDoneT && p.deck === 1 && !p.over && Math.abs(SMOKE.x - 54) < 5 && x > 48 && x < 62.5 && z > 70.9) G.nearPlace = { kind: 'odd', text: 'swing over', use: swingOver }; },
    kill(e) { if (e.storyBoss) { LR.raxaT = 0.5; } },
  },
  k_back: {
    at: () => CV.cam ? null : nearestArm(), hint: () => 'Press E at a wooden arm, and drive up the back of the Wyrm.', begin() { RAID.mode = 'off'; LR.riseT = 2.2; LR.rose = 0; },
    step(dt) { LR.riseT -= dt; if (!LR.wyrm && LR.riseT < 0 && !LR.racing) { wyrmRises(); LR.riseT = 3; LR.rose = 1; LR.greet = 1.1; } if (LR.greet > 0 && (LR.greet -= dt) <= 0) wyrmGreets(); if (LR.rose === 1 && LR.riseT < 0 && !remarksBusy()) { LR.rose = 2; keshSay('M48', 'M49', 'M50'); LR.riseT = 9; } if (LR.rose === 2 && LR.riseT < 0 && !remarksBusy()) { LR.rose = 3; keshOnce('M52'); } },
  },
});
// The third hook is the last: the convoy leaps forward.
function hookOff() { const s = G.prog.story; if (LR.off >= 3) return; /* never a fourth of three */ LR.off++; s.count = LR.off; saveGame(); if (LR.off === 1) keshSay('M38'); else if (LR.off === 2) keshSay('M39'); else if (LR.off >= 3) { keshSay('M41'); CV.want = cruise(); LR.dark = 0; const at = R.landN; for (const e of G.enemies) if (e.raider && !e.dead && e.type.id !== 'rust_cart') { e.hp = 0; killEnemy(e, 0, 1); } setTimeout(() => { if (G.running && R.landN === at && stepIs('k_chains')) completeStep(); }, 1500); } }
function templePasses() { if (LR.temple || keshLog().said.M24 || typeof TEMPLE === 'undefined' || !TEMPLE.mesh) return; const v = new THREE.Group(); LANDMARKS.pyramid((g, m, x, y, z, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(0, y, 0); o.rotation.set(0, ry - 0.9, rz); o.frustumCulled = false; v.add(o); return o; }, seededRandom(4)); v.position.set(330, 0, 262); R.world.add(v); LR.temple = { v, x: 330 }; }

// ---------- Every frame ----------

function stepLongRoad(dt) {
  if (LR.world !== R.world || !G.prog || G.prologue) return; const p = G.player; LR.t += dt;
  if (LR.fresh && !G.cine && !G.dialogue) { LR.fresh = false; if (!LR.hatch && G.prog.story.flags.keshNew && LR.t > 0.5) { delete G.prog.story.flags.keshNew; keshSay('M72'); } if (chapterOver() && !convoyStands()) RAID.mode = 'slow'; }
  if (LR.hatch) { stepHatch(dt); return; } if (CV.fly) return;
  if (p.hp <= 0) LR.fell = true; if (LR.raxaT > 0 && (LR.raxaT -= dt) <= 0) { LR.raxaT = 0; raxaLeaves(); return; }
  for (const e of G.enemies) if (e.deck === undefined && !e.dead) { e.deck = SMOKE.on && raxaHere() ? 2 : onDeck(e.x / PX, e.y / PX) ? 1 : 0; if (e.deck === 2 && !e.type.boss) e.raider = 1; }
  for (const a of LR.arms) if (a.back > 0) a.back -= dt;
  if (G.kart) { LR.wasKart = true; p.deck = 0; stepSand(dt); } else if (p.deck === 0 && rolling() && !p.over && !LR.drop && p.hp > 0) { if (LR.hoist) hoistUp(); else { LR.hoist = 'ramp'; hoistUp(); } LR.wasKart = false; } else { LR.wasKart = false; LR.hoist = null; }
  if (!G.kart && (!G.nearPlace || G.nearPlace.kind !== 'odd' && (stepIs('k_buggy') || stepIs('k_back'))) && buggyFree()) { /* a chest stands at one of the arms: while the task is the arm, the arm comes first */ const a = armHere(); if (a) G.nearPlace = { kind: 'odd', text: stepIs('k_back') ? 'drive onto the Wyrm' : 'take the sail buggy', use: () => takeBuggy(a) }; }
  friendsOnDeck(); stepNight(dt); if (chapterOver()) stepAfterwards(dt);
}
// The small ones keep to the planks; the large one has the whole sky.
function friendsOnDeck() {
  const p = G.player; if (convoyStands()) return; if (BD.mode === 'follow' && !G.kart) { const x = BD.x / PX, z = BD.y / PX; if (p.deck === 1) { BD.x = clamp(x, CV.x0 + 0.5, CV.x1 - 1) * PX; const h = Math.max(0.3, deckHalf(BD.x / PX) - 0.35); BD.y = clamp(z, CV.mid - h, CV.mid + h) * PX; } else if (p.deck === 2) { const r = smokeRect(); BD.x = clamp(x, r[0] + 0.5, r[2] - 0.5) * PX; BD.y = clamp(z, r[1] + 0.5, r[3] - 0.5) * PX; } }
  if (DG.mode && !DG.film && kilnAge() === 3 && (DG.mode === 'sleep' || DG.mode === 'follow' || DG.mode === 'home' || DG.mode === 'wait' || DG.mode === 'drop')) dragonTo('sky', { k: DG.k, x: p.x / PX - 20, z: p.y / PX + 14, y: 16 });
}
function viewLongRoad(dt) {
  if (LR.world !== R.world) return; const p = G.player, t = CV.t; if (LR.hatch) LR.hatch.t = Math.max(LR.hatch.t, 0);
  LR.ramp.visible = !!LR.hatch || !!LR.dive || LR.ramp.visible && !!CV.fly; const y = HATCH.h + (LR.dive || 0) + 0.22 * Math.sin(t * 1.3); LR.ramp.position.set(HATCH.x - 0.8 * (LR.dive || 0), y, HATCH.z); const g = LR.hatch && LR.hatch.t > 2 || !LR.hatch; LR.red.material.color.set(g ? '#3a1410' : '#ff3a2a'); LR.green.material.color.set(g ? '#4aff6a' : '#123a18'); LR.glow.material.color.set(g ? '#5aff7a' : '#ff4a3a'); LR.glow.position.y = g ? 2.05 : 2.29; LR.glow.scale.setScalar(1.5 + 0.25 * Math.sin(t * 8));
  LR.ladder.visible = !LR.hatch && !LR.dive && !convoyStands() && !LR.ramp.visible; for (const a of LR.arms) { const D = LR.drop && LR.drop.a === a, k = a.back > 0 && !D ? clamp(1 - a.back / 1.4, 0, 1) : 1; a.v.visible = D || a.back < 1.4; if (D) { const h = CV.fly ? CV.fly.h : 3, go = LR.drop.go; a.v.position.set(go ? p.x / PX : a.x, go ? Math.max(0, h) : 2.9, go ? p.y / PX : CV.mid + a.s * 5.2); a.v.rotation.set(0, Math.PI / 2, 0); } else { a.v.position.set(a.x, mix(0.2, 2.9, k) + 0.05 * Math.sin(t * 2 + a.x), CV.mid + a.s * 5.2); a.v.rotation.set(0.04 * Math.sin(t * 1.7 + a.x), Math.PI / 2, 0.05 * Math.sin(t * 1.3 + a.s)); } }
  const w = LR.wreck; if (w) { w.t += dt; w.x -= (G.roll.v * 0.9) * dt * Math.min(1, w.t * 2); w.v.position.set(w.x, 0.4 + 1.5 * Math.max(0, Math.sin(Math.min(Math.PI, w.t * 4))), w.z); w.v.rotation.set(w.t * 3, Math.PI / 2, w.t * 5); if (dt && Math.random() < 0.7) roadPuff(w.x, w.z, 1.2); if (w.t > 6) { cvDrop(w.v); LR.wreck = null; } }
  viewPots(G.dialogue ? 0 : dt); /* a pot in the air waits like every other shot: nobody is hit while people talk */ viewSkid(dt); viewSmoke(dt); if (LR.chains.length) viewChains(dt); viewWyrm(dt);
  if (LR.swing && CV.fly && LR.line) { const f = CV.fly, x = p.x / PX, z = p.y / PX, a = lkA.set(...LR.swing), b = lkB.set(x, f.h + 1.9, z), L = LR.line, d = a.distanceTo(b); L.position.set(b.x, b.y - deckAt(b.x, b.z), b.z); L.scale.set(1, d, 1); L.quaternion.setFromUnitVectors(lkX.set(0, 1, 0), a.sub(b).normalize()); lkX.set(1, 0, 0); }
  const T = LR.temple; if (T) { T.x -= G.roll.v * 0.33 * dt; T.v.position.x = T.x; if (T.x < 190 && !G.dialogue && !remarksBusy()) keshOnce('M24'); if (T.x < -260) { R.world.remove(T.v); LR.temple = null; } }
  if (!LR.sunset) { const want = convoyStands() ? 1 : LR.dark || 0; CV.night += clamp(want - CV.night, -dt * 0.12, dt * 0.12); }
  viewNight(dt); convoySounds();
}
// Wind in the canvas, wheels on sand, a rope that creaks: never quite silent until somebody pulls the brake.
function convoySounds() {
  if (G.flight || G.paused || G.title) { humStop('convoy-wheels'); humStop('convoy-wind'); return; } const v = clamp(G.roll.v / 16, 0, 1.2), d = CV.fly ? 1 : 0, high = (G.player.lift || 0) > 5 ? 1.7 : 1; if (v < 0.03 || CV.hush > 0) { humStop('convoy-wheels'); humStop('convoy-wind'); return; }
  hum('convoy-wheels', { type: 'noise', gain: 0.05 * v / high, filter: 130 + 170 * v, ftype: 'lowpass', q: 0.8 }); hum('convoy-wind', { type: 'noise', gain: (0.018 + 0.012 * Math.sin(CV.t * 0.7) + 0.05 * d) * v * high, filter: 520 + 260 * Math.sin(CV.t * 0.43) + 500 * d, ftype: 'bandpass', q: 0.9 });
  if ((LR.creak = (LR.creak || 2) - (R.realDt || 0)) < 0) { LR.creak = rand(1.6, 5); kVoice('sawtooth', rand(150, 230), rand(120, 180), rand(0.2, 0.45), 0.012 * v, 0, rand(-0.6, 0.6), 0.08); }
}
