// The big brake at the bow of the Long Sail, the first night anybody there has ever seen, the Last Well, and Kesh as it is afterwards: it rolls
// again, slowly, and stops whenever you like. Load after js/longroad.js.

const WELL = { x: 58, z: 96, r: 6.7, ship: [77, 98] };
const LEVER = { x: 103.6, z: 70.9 };
const PLANK = { x: 70.4, z0: 72.3, z1: 80 };

function layNight() {
  const g = LR.wellV = new THREE.Group(), p = cvPut(g), M = cvMats(), r = seededRandom(12), stone = scanMaterial('#c9a878', 'stone', 1.4, { roughness: 0.95 }), old = scanMaterial('#a5835a', 'stone', 1.2, { roughness: 0.95 });
  g.position.set(WELL.x, 0, WELL.z); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + 0.05 * r(); if (i === 19 || i === 20) continue; p(new THREE.BoxGeometry(1.0 + r() * 0.5, 0.34 + r() * 0.3, 0.75 + r() * 0.25, 2, 2, 2), i % 3 ? stone : old, Math.cos(a) * (WELL.r + 0.75), 0.12, Math.sin(a) * (WELL.r + 0.75), 0.06 * r(), -a + Math.PI / 2 + 0.12 * r(), 0.08 * (r() - 0.5)); }
  for (const s of [-0.55, 0.55]) p(new THREE.BoxGeometry(0.5, 2.6, 0.5), old, -2.4 + s * 3.2, 1.2, WELL.r + 1.1); p(new THREE.BoxGeometry(4.6, 0.4, 0.62), stone, -2.4, 2.65, WELL.r + 1.1); packTown(g);
  for (const [x, z, s, a] of [[-7.6, -3.4, 1.7, 0.4], [-8.8, 1.2, 1.35, 2.1], [6.6, 5.6, 1.5, 4]]) for (const q of DECOR_DEFS.palm.parts) { const m = new THREE.Mesh(q.geometry, q.material); m.position.set(x, 0, z); m.rotation.y = a; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); if (q.inst) m.userData.inst = 1; }
  LR.wellGlow = ownGlow('#8fd0ff', 5, 0, 0.6, 0, g, 0.0); CV.root.add(g);
  // While the convoy rolls the well is not there yet: a round of the same running sand lies over it.
  const c = new THREE.Color(THEMES.desert.ground).lerp(new THREE.Color(THEMES.desert.ground2), 0.5), G0 = track(new THREE.CircleGeometry(WELL.r + 1.4, 48).rotateX(-Math.PI / 2).translate(WELL.x, 0.035, WELL.z)), P = G0.attributes.position, n = P.count, W = groundPhoto('sand') ? groundPhoto('sand').metres : 6, col = new Float32Array(n * 3), bl = new Float32Array(n * 2), uv = G0.attributes.uv; for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); uv.setXY(i, P.getX(i) / W, P.getZ(i) / W); } G0.setAttribute('color', new THREE.BufferAttribute(col, 3)); G0.setAttribute('blend', new THREE.BufferAttribute(bl, 2));
  const lid = LR.wellLid = new THREE.Mesh(G0, terrainMaterial('sand', ROCK_COL.kesh)); lid.receiveShadow = true; lid.renderOrder = 1.5; lid.frustumCulled = false; R.world.add(lid);
  // The gangplank, down from the shop.
  const k = LR.plank = new THREE.Group(), q = cvPut(k); for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15; q(new THREE.BoxGeometry(2.1, 0.07, 0.46), i % 3 ? M.pale : M.plank, 0, 0, u * 7.2); } for (const s of [-0.95, 0.95]) q(new THREE.BoxGeometry(0.12, 0.14, 7.3), M.dark, s, -0.06, 3.6); for (const s of [-1.02, 1.02]) { for (let i = 0; i < 5; i++) q(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 6), M.dark, s, 0.42, 0.3 + i * 1.65); q(cvLine([s, 0.8, 0.3], [s, 0.8, 6.9], 0.03, 5), M.rope); } packTown(k); CV.root.add(k);
  // The people of the convoy. While it rolls they work; when it stops they walk out on the sand.
  const P1 = [['man', '#8a5a3c', '#b8783a', '#4a3a2c', { hair: 'crop', hairColor: '#241812', wear: ['vest', 'belt'], over: '#2b8088', trim: '#c9a24a' }, 101.0, 68.7, 0], ['woman', '#a8744e', '#d6a24a', '#5a3b28', { hair: 'braids', hairColor: '#2c1a12', wear: ['skirt', 'belt'], over: '#b8432b', trim: '#e0c890' }, 88.8, 70.6, 2], ['man', '#6e4630', '#a8432b', '#3a3026', { hair: 'none', beard: 'short', hairColor: '#8a7a68', wear: ['jacket'], over: '#7a5a3a', trim: '#c9a24a' }, 47.4, 68.6, 1.2], ['woman', '#8f6040', '#35519a', '#4a3a2c', { hair: 'bob', hairColor: '#1c1410', wear: ['scarf', 'belt'], over: '#35519a', trim: '#e6cfa6', scale: 0.82 }, 77.6, 71.6, 4.4]];
  LR.folk = P1.map(([figure, skin, shirt, pants, o, x, z, a], i) => { const m = makeHumanoid(Object.assign({ weapon: 'none', figure, skin, shirt, pants, build: {} }, o)); m.traverse(q => { if (q.isMesh) q.castShadow = true; }); CV.root.add(m); return { m, home: [x, z, a], x, z, a, i, go: 0, out: [[74.5, 84.5, 1.2], [68.2, 86, 2.2], [66, 82.5, 2.6], [72.4, 87.5, 0.6]][i] }; });
  LR.come = 0; LR.pull = 0; LR.sunset = 0; CV.hush = 0; showStand(convoyStands());
}
function showStand(on) { CV.still = on; LR.wellV.visible = on; LR.wellLid.visible = !on; LR.plank.visible = on; for (const z of G.zones) for (const h of z.hazards) if (h.name === 'well') { h.off = !on; } if (on) for (const o of CV.props.rocks) if (Math.hypot(o.x - WELL.x, o.z - WELL.z) < 13 || Math.hypot(o.x - WELL.ship[0], o.z - WELL.ship[1]) < 10) { o.gone = true; o.dirty = true; } if (on) moveRoad(0, true); }
function setStand(on) { const k = keshLog(); k.stop = on; CV.want = on ? 0 : cruise(); CV.sails = on ? 0 : 1; if (!on) CV.ease = 1.4; showStand(on); placeShip(); for (const f of LR.folk) { f.go = on ? 1 : 0; const q = on ? f.out : f.home; f.x = q[0]; f.z = q[1]; f.a = q[2]; } }
function standHero() { const p = G.player; p.x = 71.6 * PX; p.y = 83 * PX; p.deck = 0; p.over = false; p.lift = 0; p.angle = R.cam.yaw = Math.atan2(WELL.ship[1] - 83, WELL.ship[0] - 71.6); R.cam.ready = false; for (const f of LR.folk) { f.go = 1; [f.x, f.z, f.a] = f.out; } }
// On and off the deck by the gangplank. Called by roadKeep for the hero and for whoever walks with the hero.
function plankKeep(ent, q) {
  const x = ent.x / PX, z = ent.y / PX, dx = x - PLANK.x, h = u => 3 * (1 - clamp((u - 73.1) / 6.6, 0, 1)); if (ent.deck === undefined) ent.deck = onDeck(x, z) ? 1 : 0;
  if (ent.deck !== 3) { if (Math.abs(dx) < 1.15 && (ent.deck === 1 && z > CV.z1 - q - 0.06 && z < 75 || ent.deck === 0 && z > 78.4 && z < PLANK.z1 - 0.4)) ent.deck = 3; else return false; }
  const X = clamp(dx, -0.85, 0.85); let Z = z; if (z < PLANK.z0) ent.deck = 1; else if (z > PLANK.z1) ent.deck = 0; ent.x = (PLANK.x + X) * PX; ent.y = Z * PX; if (ent === G.player) ent.lift = ent.deck === 3 ? h(Z) - deckAt(PLANK.x + X, Z) : 0; return ent.deck === 3;
}

// ---------- The lever ----------

const brakeFree = () => stepIs('k_still') || chapterOver() && !SMOKE.on;
function stepNight(dt) {
  const p = G.player, near = brakeFree() && p.deck === 1 && !p.over && !G.kart && Math.hypot(p.x / PX - LEVER.x, p.y / PX - LEVER.z) < 3.4;
  if (near && !G.nearPlace) G.nearPlace = { kind: 'odd', hold: true, text: convoyStands() ? 'let the brake go' : 'pull the big brake', use() { } };
  const on = near && held('e') && !G.dialogue; if (on) { if (!LR.pull) { sfx('grab'); LR.groan = 0; } LR.pull += dt / 2; p.angle = lerpAngle(p.angle, Math.atan2(LEVER.z - p.y / PX, LEVER.x - p.x / PX), Math.min(1, dt * 8)); shakeCamera(1.5 + 3 * LR.pull); if ((LR.groan -= dt) < 0) { LR.groan = 0.42; kVoice('sawtooth', 70 + 50 * LR.pull, 60 + 60 * LR.pull, 0.4, 0.08, 0, 0.2, 0.05); } if (LR.pull >= 1) { LR.pull = 0; LR.thrown = 1; brakePulled(); } }
  else if (LR.pull > 0) { LR.pull = 0; sfx('parry', 0.8); hardKnock(LEVER.x * PX, LEVER.z * PX, 0.6, true); }
}
function brakePulled() { if (stepIs('k_still')) { nightFilm(() => completeStep()); return; } if (convoyStands()) sailsUp(); else sailsDown(); }
function scream(secs, k = 1) { if (!AUDIO.ctx || AUDIO.muted) return; kHiss(secs, 0.5 * k, 'bandpass', 2300, 420, 0, 0, 5); kHiss(secs, 0.4 * k, 'bandpass', 1300, 240, 0.05, 0.3, 6); kHiss(secs * 1.1, 0.5 * k, 'lowpass', 700, 90, 0, 0, 0.8); kVoice('sawtooth', 310, 74, secs, 0.05 * k, 0, -0.3, 0.1); }
// The short way, for later visits: no film.
function sailsDown() { clearRaid(); RAID.mode = 'off'; scream(4); setStand(true); CV.ease = 0.8; LR.come = 6; if (LR.skid) LR.skid.away = 0.01; if (LR.wyrm) LR.wyrm.want = 0; G.player.deck = 1; saveGame(); }
function sailsUp() { CV.ease = 0.5; setStand(false); CV.ease = 0.5; RAID.mode = 'slow'; RAID.quiet = 20; LR.come = 0; LR.dive = 0; kHiss(1.6, 0.4, 'lowpass', 900, 240, 0, 0, 0.8); saveGame(); setTimeout(() => { CV.ease = 1.4; }, 9000); }

// ---------- The first night ----------

const ahead = (x, y, z, size, vx, life = 2.4) => { cloud(x, y, z, size, 0.95, 0.76, 0.52, life, 0.5, 0.85); if (CLOUD.v) CLOUD.v[CLOUD.i * 3] = vx; };
function nightFilm(done) {
  const p = G.player, V = CV.v, brake = V.brake; clearRaid(); RAID.mode = 'off'; if (LR.wyrm) LR.wyrm.want = 0; if (LR.skid) LR.skid.away = 0.01; G.pickups = []; onDeckAt(102.5, 70.9); p.angle = 0; if (BD.mode === 'follow') { BD.x = 101.9 * PX; BD.y = 71.5 * PX; } keshLog().stop = true; LR.sunset = 1; CV.night = 0; let t0 = 0, dusty = 0; const sun = v => { CV.night = v; };
  playCine([
    { dur: 2.8, fov: 44, start: () => { sfx('grab'); scream(5.5, 0.7); LR.lean = 0; }, tick: (t, dt) => { LR.lean = easeIO(clamp((t - 0.25) / 0.6, 0, 1)); if (t > 0.3) { CV.ease = 16 / 6.5 / 4; CV.want = 0; shakeCamera(6); if (dt) for (const [x, z] of [[96, 66.5], [100.4, 73.5], [104, 73.4]]) if (Math.random() < 0.7) sparks(x * PX, z * PX, '#ffb050', 5, 0.3, -1, 0, 1.2); } }, at: (t, pos, look) => { pos.set(106.0 - 0.3 * t, 5.0, 67.6 + 0.3 * t); look.set(103.1, 4.35, 70.9); } },
    { dur: 6.6, fov: 50, start: () => { CV.sails = 0; scream(5, 1); }, tick: (t, dt) => { shakeCamera(5 * (1 - t)); t0 += dt; if (dt && t < 0.75) for (let i = 0; i < 2; i++) { const [x, z] = pick(V.spots); sparks(x * PX, z * PX, '#ffb050', 3, 0.3, -1, 0, 1); } if (t > 0.3 && dt) { dusty = mix(-6, 128, (t - 0.3) / 0.7); for (let i = 0; i < 6; i++) ahead(dusty - rand(0, 22), rand(0.3, 4.4), rand(60, 86), rand(3, 5.5), 16); } }, at: (t, pos, look) => { const k = easeIO(t); pos.set(122 - 5 * k, 2.6 + 1.2 * k, 88 - 3 * k); look.set(88, 5.4, 69); } },
    { dur: 5.4, fov: 54, start: () => { CV.hush = 1; humStopAll2('convoy-'); scoreHush(9); G.roll.v = Math.min(G.roll.v, 0.8); }, tick: (t, dt) => { if (dt && t < 0.4) for (let i = 0; i < 2; i++) ahead(rand(96, 124), rand(0.4, 3), rand(56, 86), rand(3, 5), 9 * (1 - t), 3); if (t > 0.5 && !LR.tick) { LR.tick = 1; if (AUDIO.ctx && !AUDIO.muted) for (const [d, f] of [[0, 1400], [0.5, 1150], [0.85, 1320], [1.6, 980], [2.0, 1210]]) kVoice('triangle', f, f * 0.7, 0.05, 0.05, d, rand(-0.5, 0.5), 0.002); } if (t > 0.62 && LR.tick < 2) { LR.tick = 2; filmSay(...KESH_SAYS.M58); } }, at: (t, pos, look) => { const k = easeIO(t); pos.set(98.2 + 0.7 * k, 5.6, 72.7 - 0.5 * k); look.set(112, 3.9, 69.6); } },
    { dur: 6.2, fov: 44, start: () => { showStand(true); LR.wellV.visible = true; }, tick: t => { for (const f of LR.folk) { const u = clamp((t - f.i * 0.1) / 0.66, 0, 1); f.scripted = 1; const s = f.i * 0.9; if (u < 0.72) { const q = u / 0.72, z = mix(73.2, 80.4, q); f.x = PLANK.x + 0.2 * (f.i % 2 ? 1 : -1); f.z = z; f.y = Math.max(0, 3 * (1 - (z - 73.1) / 6.6)); f.a = 0; f.walk = 1.1; } else { const q = (u - 0.72) / 0.28; f.y = 0; f.x = mix(PLANK.x, f.out[0], q * 0.6); f.z = mix(80.4, f.out[1], q * 0.6); f.a = Math.atan2(f.out[0] - PLANK.x, f.out[1] - 80.4); f.walk = q < 1 ? 0.8 : 0; } void s; } }, at: (t, pos, look) => { const k = easeIO(t); pos.set(75.6 - k, 1.5, 88.4 - 0.8 * k); look.set(70.2, 1.7, 77); } },
    { dur: 12.5, fov: 40, start: () => { for (const f of LR.folk) { f.scripted = 0; [f.x, f.z, f.a] = f.out; f.y = 0; f.go = 2; f.face = 1; } filmSay(...KESH_SAYS.M59); const q = G.player; q.x = 74.6 * PX; q.y = 88.6 * PX; q.deck = 0; q.angle = -0.45; if (BD.mode === 'follow') { BD.x = 73.9 * PX; BD.y = 89.4 * PX; } }, tick: t => { sun(0.62 * easeIO(clamp(t / 0.92, 0, 1))); if (t > 0.5 && LR.tick < 3) { LR.tick = 3; filmSay(...KESH_SAYS.M60); } }, at: (t, pos, look) => { const k = easeIO(t); pos.set(66.4 + 0.8 * k, 1.75, 91.4); look.set(66.4 + 20, 3.4 - 0.6 * k, 91.4 - 9.6); } },
    { dur: 11.4, fov: 50, tick: t => { sun(0.62 + 0.38 * easeIO(clamp(t / 0.6, 0, 1))); if (t > 0.27 && LR.tick < 4) { LR.tick = 4; filmSay(...KESH_SAYS.M61); } if (t > 0.69 && LR.tick < 5) { LR.tick = 5; filmSay(...KESH_SAYS.M62); if (AUDIO.ctx && !AUDIO.muted) [523, 659, 784, 1047, 1319].forEach((f, i) => { kVoice('sine', f, f, 3.2, 0.05, 0.4 + i * 0.35, rand(-0.6, 0.6), 0.4); }); } }, at: (t, pos, look) => { const k = easeIO(clamp(t * 1.15, 0, 1)); pos.set(67.2, 1.75 - 0.35 * k, 91.4 + 1.2 * k); look.set(67.2 + 19, 2.8 + 11 * k, 91.4 - 9.6 - 3 * k); } },
    { dur: 6.4, fov: 46, start: () => { LR.come = 6; CV.hush = 0; filmSay(...KESH_SAYS.M63); }, at: (t, pos, look) => { const w = WELL.ship; pos.set(64.4 + 1.5 * t, 2.0, 106.8 - t); look.set(mix(68, w[0] - 4, 0.6), 2.4 + 7 * (1 - easeIO(Math.min(1, t * 1.15))), w[1] - 2); } },
  ], () => { LR.sunset = 0; LR.tick = 0; CV.hush = 0; CV.ease = 1.4; LR.lean = 1; LR.come = 0; setStand(true); CV.night = 1; G.roll.v = 0; G.player.over = false; standHero(); done(); }, { rare: true });
  void brake;
}
const humStopAll2 = q => { for (const id of ['wheels', 'wind']) humStop(q + id); };

// ---------- Every frame ----------

function viewNight(dt) {
  if (LR.come > 0 && !G.paused) { LR.come = Math.max(0, LR.come - (R.realDt || 0)); if (R.dt >= 0 && Math.random() < 0.5 && LR.come < 3.4) { const a = Math.random() * TAU; cloud(WELL.ship[0] + Math.cos(a) * 4, 0.4, WELL.ship[1] + Math.sin(a) * 4, rand(2, 3.4), 0.7, 0.62, 0.55, 1.6, 0.9, 0.6); } if (LR.come <= 0) { sfx('thump'); shakeCamera(6); } }
  const lean = LR.sunset ? LR.lean || 0 : LR.pull > 0 ? 0.32 * LR.pull + 0.012 * Math.sin(CV.t * 40) : convoyStands() ? 1 : 0; LR.leanV = LR.leanV === undefined ? lean : LR.leanV + (lean - LR.leanV) * Math.min(1, (R.realDt || 0.016) * 9); const B = CV.v.brake; if (B) { B.rotation.z = 0.42 - 0.95 * LR.leanV; const w = B.userData.web; if (w && w.visible && LR.leanV > 0.8) w.visible = false; }
  LR.plank.position.set(PLANK.x, 3.0 - 3.0, 73.1); if (LR.plank.visible) { const Lh = 3.0; LR.plank.position.set(PLANK.x, Lh - deckAt(PLANK.x, 73.1), 73.1); LR.plank.rotation.x = Math.atan2(3, 6.6); } LR.wellGlow.material.opacity = 0.35 * CV.night;
  passBy(G.paused ? 0 : R.dt || 0);
  const cam = R.camera.position, p = G.player; for (const f of LR.folk) {
    const far = Math.hypot(cam.x - f.x, cam.z - f.z) > 46; f.m.visible = !far; if (far) continue; let sp = f.walk && f.scripted ? f.walk : 0; if (!f.scripted) f.y = 0; const y = f.scripted ? (f.y || 0) - deckAt(f.x, f.z) : 0; f.m.position.set(f.x, y, f.z); if (f.home[0] === f.x && f.i === 3 && !convoyStands()) { f.a = Math.atan2(p.x / PX - f.x, p.y / PX - f.z); }
    f.m.rotation.y = lerpAngle(f.m.rotation.y, f.go === 2 || convoyStands() && !f.scripted ? 1.1 - 0.3 * f.i : f.a, 0.12); if (f.m.userData.kind === 'human') animatePerson(f.m, 0, viewTime() + f.i * 1.7, { speed: LIVE.on ? 0 : sp }); }
}

// ---------- Kesh after its chapter ----------

function stepAfterwards(dt) {
  if (LR.echo) { LR.dt = dt; stepRoadEcho(); return; }
  if (convoyStands()) return; LR.visit -= dt; if (LR.visit < 0) { // something turns up beside the convoy every minute or two
    LR.visit = rand(75, 130); if (!LR.skid && (!LR.wyrm || LR.last === 'wyrm')) { LR.last = 'skid'; skidComes(); if (!keshOnce('M71') && AUDIO.ctx && !AUDIO.muted) { kVoice('sawtooth', 392, 392, 0.2, 0.05, 0.6, 0.3, 0.01); kVoice('sawtooth', 392, 392, 0.3, 0.05, 0.9, 0.3, 0.01); } LR.skidT = 50; } else if (!LR.wyrm) { LR.last = 'wyrm'; wyrmRises(44, false); LR.wyrmT = 55; } }
  if (LR.skid && !LR.skid.away) { if (LR.skidT !== undefined && (LR.skidT -= dt) < 0) LR.skid.away = 0.01; if (skidNear(4.5) && !G.nearPlace && !G.kart && G.player.deck === 1) G.nearPlace = { kind: 'odd', text: 'race the orange flag', use: () => raceSkid(true) }; }
  if (LR.wyrm && LR.wyrm.want > 0) { if ((LR.wyrmT = (LR.wyrmT ?? 55) - dt) < 0) LR.wyrm.want = 0; const a = armHere(); if (LR.wyrm.up > 0.9 && a && a.s < 0) G.nearPlace = { kind: 'odd', text: 'drive along the Wyrm', use: () => ridesTheWyrm() }; }
}
Object.assign(OWN_STEPS, {
  k_still: { at: () => deckMark(LEVER.x - 1.4, LEVER.z), hint: () => 'Hold E at the big lever on the front wagon.', begin() { RAID.mode = 'off'; clearRaid(); if (LR.wyrm) LR.wyrm.want = 0; LR.stillT = 3; }, step(dt) { if ((LR.stillT -= dt) < 0 && !LR.called2) { LR.called2 = 1; } } },
  k_sky: { at: () => { const s = shipPos(); return onRoad() || G.planet.id !== 'nocturne' ? { x: s.x, y: s.y } : null; }, hint: () => 'Walk to the Lumen and press E.', step() { if (!onRoad() || G.cine || remarksBusy()) return; const p = G.player, z = npcPos(NPC_BY_ID.zara), s = shipPos(); if (dist(p.x, p.y, z.x, z.y) < 150 || dist(p.x, p.y, s.x, s.y) < 520 && keshLog().said.M64b) keshOnce('M65'); if (dist(p.x, p.y, s.x, s.y) > 700) keshLog().said.M64b = 1; }, begin() { if (onRoad() && !convoyStands()) { CV.night = 1; G.roll.v = 0; setStand(true); standHero(); } } },
});
// E at the Lumen in step k_sky, on whatever world: the first flight towards Nocturne. If nobody has been to the toy box yet, it tears (js/flat.js).
function skyFrom() {
  if (!stepIs('k_sky')) return false; if (G.warping || G.cine) return true; const tear = RATTLE && !(G.prog.rattle && G.prog.rattle.seen);
  completeStep(); const go = () => leaveFor('nocturne'); if (!tear) { travelTo('nocturne'); return true; }
  $('lesson').classList.add('hidden'); guideReset(); saveGame(); takeOff('nocturne', () => { G.warping = true; startFlat(() => startRattle(() => { G.warping = false; go(); })); }); return true;
}

// Four of the old places of Kesh lie out on the sand and pass by, one at a time, until somebody drives through them. The Last Well stands still.
const PASSERS = ['k_bones', 'k_dune', 'k_dial', 'k_glass'];
function movePlace(id, x, z) { const v = (R.placeViews || []).find(o => o.q.id === id); if (!v) return null; v.q.x = x * PX; if (z !== undefined) v.q.y = z * PX; v.m.position.set(x, 0, v.q.y / PX); return v; }
function passBy(dt) {
  movePlace('k_oasis', convoyStands() ? WELL.x + 3.4 : -400, WELL.z - WELL.r - 2.6); const s = LR.pass, p = G.player; if (convoyStands() || !stepFrom('k_buggy') || SMOKE.on) { if (s) { movePlace(s.id, -400); LR.pass = null; } return; }
  if (!s) { if ((LR.passT = (LR.passT ?? 50) - dt) > 0 || G.dialogue || G.cine) return; const left = PASSERS.filter(id => !G.prog.found[id]); if (!left.length) { LR.passT = 1e9; return; } LR.passT = rand(120, 170); LR.pass = { id: pick(left), x: 168, z: CV.mid + (Math.random() < 0.5 ? -1 : 1) * rand(19, 24) }; if (!remarksBusy()) keshSay('M25'); return; }
  s.x -= G.roll.v * dt; const v = movePlace(s.id, s.x, s.z); if (!s.glint) { s.glint = ownGlow('#fff0b0', 5, 0, 3, 0, CV.root, 0.9); } s.glint.position.set(s.x, 2.6 + 0.4 * Math.sin(CV.t * 3), s.z); s.glint.scale.setScalar(4.5 + 1.5 * Math.sin(CV.t * 6));
  const got = G.prog.found[s.id]; if (v && !got && G.kart && Math.hypot(p.x / PX - s.x, p.y / PX - s.z) < 6.5) { const z = roadZone(), q = v.q; findPlace(z, q); if (q.kind === 'cache') usePlace(Object.assign({}, q, { x: p.x, y: p.y })); s.got = 1; sandPuffs(s.x, s.z, 12, 2); }
  if (s.x < -60 || s.got) { cvDrop(s.glint); movePlace(s.id, -400); LR.pass = null; }
}

// Raxa's echo: her truck comes back out of the dust, all light, and you swing over once more (js/mastery.js).
function roadEcho() { if (convoyStands()) { toast('She only comes to a convoy that moves', '#ffb08a'); return; } if (LR.echo || SMOKE.on) return; LR.echo = 1; clearRaid(); RAID.mode = 'off'; if (LR.skid) LR.skid.away = 0.01; if (LR.wyrm) LR.wyrm.want = 0; smokeComes(54, 83.6); toast('Old Smoke comes back. Swing over from the buggy wagon', '#ffb08a'); }
function stepRoadEcho() {
  const p = G.player, x = p.x / PX, z = p.y / PX; if (!SMOKE.on) { LR.echo = 0; return; } if (LR.fell || LR.echo === 2 && !raxaHere() && !(LR.raxaT > 0) && !CV.fly) { LR.fell = false; LR.echo = 0; G.trial = null; smokeGoes(); RAID.mode = 'slow'; RAID.quiet = 20; return; }
  if (raxaHere()) { LR.echo = 2; stepSwerve(LR.dt || 0); } else if (LR.echo === 1 && p.deck === 1 && !p.over && Math.abs(SMOKE.x - 54) < 5 && x > 48 && x < 62.5 && z > 70.9) G.nearPlace = { kind: 'odd', text: 'swing over', use: swingOver };
}

// K in Captain's mode: whatever runs is tidied away, the hero stands on the convoy, and the next step begins.
function roadTidy() {
  document.body.classList.remove('look-out'); CV.fly = null; CV.cam = null; CV.hold = false; LR.hatch = null; LR.drop = null; LR.hoist = null; LR.swing = null; LR.swerve = null; SMOKE.tip = 0; LR.raxaT = 0; LR.racing = false; if (G.kart) { G.kart = null; LR.wasKart = false; if (typeof humStopAll === 'function') humStopAll('drive-'); }
  for (const c of LR.chains) cvDrop(c.m); LR.chains = []; for (const e of LR.hooks || []) { e.dead = e.gone = true; } LR.hooks = []; clearRaid(); G.enemies = G.enemies.filter(e => !e.dead && !e.storyBoss); if (SMOKE.on) smokeGoes(); LR.dark = 0; CV.want = cruise(); const p = G.player; if (p.deck !== 1 || p.over || p.lift) onDeckAt(62, 70); p.over = false; p.lift = 0; p.hp = Math.max(p.hp, 40);
}
for (const id of ['k_drop', 'k_run', 'k_buggy', 'k_race', 'k_chains', 'k_boss', 'k_back']) OWN_STEPS[id].skip = () => { roadTidy(); if (id === 'k_drop') keshLog().jumped = 1; completeStep(); };
OWN_STEPS.k_still.skip = () => { roadTidy(); if (LR.wyrm) LR.wyrm.want = 0; CV.night = 1; G.roll.v = 0; setStand(true); standHero(); completeStep(); };
OWN_STEPS.k_sky.skip = () => { skyFrom(); };
