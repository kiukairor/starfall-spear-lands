// The moon in both hands: from under the cloth, up the winding stair, and out of your hands into the round place without stars.
// Then the colour runs down the world from the top, the clock strikes twelve, and there is a morning.
//   morningCame()      the moon is up, for good (kept in the save: chapter step n_moon)
//   MN.carry           the hero holds it now        MN.night   how dark it is while the film runs (else null: the clock decides)
//   stairU(x, z)       how far up the stair a place is, in turns (0 to 3), nearest to where it was before
//   stairAt(u, off)    the place on the stair: [x, z]

const MN = { carry: false, night: null, day: 0, u: -1, top: false, hop: 0, V: null, film: null, slide: 0, y: 0, said: 0, ring: 0, dawn: false };
const MOON_DIR = new THREE.Vector3(0.36, 0.42, -0.84).normalize(), MOON_R = 0.55, MOON_WIDE = 0.095, COVER = { x: 21.6, z: 50.4 }, SITS = { x: 25.0, z: 40.6, a: Math.PI - 0.5 };
const morningCame = () => !!G.prog && !!(G.prog.night && G.prog.night.done && G.prog.night.done.n_moon);
const moonFree = () => !!G.prog && !!nightBook().moonKey && !morningCame(); // the cloth is gone

// ---------- The stair ----------

const stairR = u => { const [, , R0, W] = CITADEL.tower; return R0 - W / 2 - W * u; };
function stairAt(u, off = 0) { const [tx, tz] = CITADEL.tower, a = CITADEL.turn + u * TAU, r = stairR(u) + off; return [tx + Math.cos(a) * r, tz + Math.sin(a) * r, a + Math.PI / 2]; }
function stairU(x, z, last) {
  const [tx, tz] = CITADEL.tower, f = (((Math.atan2(z - tz, x - tx) - CITADEL.turn) / TAU) % 1 + 1) % 1; if (last === undefined) { const k = (CITADEL.tower[2] - CITADEL.tower[3] / 2 - Math.hypot(x - tx, z - tz)) / CITADEL.tower[3]; last = clamp(Math.round(k - f) + f, -0.05, 3); }
  let best = f - 1; for (let n = 0; n < 4; n++) if (Math.abs(f + n - last) < Math.abs(best - last)) best = f + n; return best;
}
// Nobody falls off, and nobody steps through a wall: the way is a ribbon, and you are kept on it.
function keepOnStair(o) {
  const [tx, tz, R0] = CITADEL.tower, x = o.x / PX, z = o.y / PX, r = Math.hypot(x - tx, z - tz); if (r > R0 + 0.25) { o.u = -1; return -1; }
  let u = stairU(x, z, o.u >= -0.1 ? o.u : undefined); if (u < -0.06) u = -0.06; if (o.u > 2.8 && u > 2.9 || o.u >= 2.99 && r < 1.5) { // the flat stone at the top
    if (r < 1.45 || Math.abs(u - 3) > 0.12 && r < 2.2) { o.u = 3; return 3; } if (u < 2.88 || r > 2.2) { const f = u - Math.floor(u); if (f > STAIR_END - 1.98 && f < 0.97) { o.u = 2 + f; } else { const k = Math.min(r, 2.1) / r; o.x = (tx + (x - tx) * k) * PX; o.y = (tz + (z - tz) * k) * PX; o.u = 3; return 3; } } }
  u = Math.min(u, 3); o.u = u; const want = u < 0.03 && z < tz - 6 ? Math.max(r, stairR(u) - 0.55) : clamp(r, Math.max(stairR(u) - 0.55, mix(CITADEL.top + 0.05, 1.5, clamp((u - STAIR_END) / 0.2, 0, 1))), stairR(u) + 0.55); if (Math.abs(want - r) > 0.001) { o.x = (tx + (x - tx) / r * want) * PX; o.y = (tz + (z - tz) / r * want) * PX; } return u; // where the bridge comes in there is no outer wall, but the second turn of the stair stands behind the first like one
}

// ---------- What it is made of ----------

// Its skin (assets/moon.js) is painted from numbers by tools/moonskin.js: old seas, highlands full of holes, a few young craters with bright rays.
function buildMoon(g) {
  const V = MN.V = {}; MN.carry = false; MN.night = null; MN.film = null; MN.dawn = false; MN.slide = moonFree() ? 9 : 0; MN.u = -1; MN.y = moonFree() ? 1.75 : 0.62; MN.sky = null; MN.hop = 0; MN.ghosts = 0;
  const pic = cityTexture('moon-skin', 1024, 512, (c, w, h) => { c.fillStyle = '#cfc6b2'; c.fillRect(0, 0, w, h); }); if (window.SF_ASSETS && SF_ASSETS.moon) { const im = new Image(); im.onload = () => { pic.image.getContext('2d').drawImage(im, 0, 0, 1024, 512); pic.needsUpdate = true; }; im.src = 'data:image/webp;base64,' + SF_ASSETS.moon; SF_ASSETS.moon = null; }
  const moon = V.moon = new THREE.Group(); V.ball = mesh(geo('mn-ball', () => new THREE.SphereGeometry(MOON_R, 40, 28)), new THREE.MeshBasicMaterial({ map: pic, color: new THREE.Color(1.34, 1.22, 0.98), fog: false }), 0, 0, 0, moon); V.ball.castShadow = false; V.halo = glow('#ffe6b0', 2.9, 0, 0, 0, moon, 0.4); V.halo.material = V.halo.material.clone(); V.halo2 = glow('#a8c0ff', 7, 0, 0, 0, moon, 0.2); V.halo2.material = V.halo2.material.clone(); g.add(moon);
  V.cloth = clothOver(MOON_R * 1.04, '#17151d'); V.cloth.position.set(COVER.x, 0.62, COVER.z); g.add(V.cloth); V.key = makeStarKey(KEY_COLORS[3]); V.key.scale.setScalar(0.55); g.add(V.key);
  const stone_ = mesh(geo('mn-stone', () => new THREE.CylinderGeometry(0.95, 1.05, 0.12, 9)), blackStone('near', { color: '#e4dcc8' }), CITADEL.tower[0], 0.06, CITADEL.tower[1], g); stone_.receiveShadow = true;
}

// ---------- The step ----------

OWN_STEPS.n_moon = {
  at: () => { if (morningCame()) return null; if (!nightBook().moonKey) return placeOf(COVER.x, COVER.z, 'The cloth'); if (!MN.carry) return placeOf(COVER.x, COVER.z, 'The moon'); if (MN.u > 2.6) return null; return MN.u > 0.05 ? null : placeOf(...stairAt(0), 'The stair'); },
  now: () => (morningCame() ? 'Watch the sun come up' : !nightBook().moonKey ? 'Take the Star Key off the cloth' : !MN.carry ? 'Take the moon in both hands' : MN.u > 2.9 ? 'Let go.' : 'Carry the moon up the stair'),
  hint: () => (morningCame() ? '' : MN.carry ? (MN.u > 2.9 ? `Press ${K('e')}. Open your hands.` : 'Walk up. It cannot fall. Nothing here can.') : `Walk to it, and press ${K('e')}.`),
  skip() { if (morningCame()) { MN.still = Math.min(MN.still || 0, 0.01); return; } /* in the quiet after the film: on, not the film again */ nightBook().moonKey = 1; if (!MN.V) { chapterMark('n_moon'); return; } const [tx, tz] = CITADEL.tower; G.player.x = tx * PX; G.player.y = (tz + 0.4) * PX; MN.u = G.player.u = 3; MN.carry = true; letGo(); }, // the morning is always seen
};
const moonAt = () => { const [x, z] = heroAt(), a = G.player.angle; return [x + Math.cos(a) * 0.3, z + Math.sin(a) * 0.3]; };
function stepMoon(dt) {
  const p = G.player, b = nightBook(), next = chapterNext('nocturne'), V = MN.V; if (!V || G.kart) return; MN.u = keepOnStair(p); if (LIO.mode === 'follow') stepLioStair(dt);
  if (b.moonKey) MN.slide += dt; nocturneSky(); if (MN.film) return;
  if (morningCame()) {
    if (MN.still > 0) { MN.still -= dt; if (MN.still > 0) return; MN.still = 0; } // ten seconds of the first morning in which nobody says anything, and the screen neither
    if (document.body.classList.contains('still')) { document.body.classList.remove('still'); nightScene(null); startMusic(); } if (stepIs('n_moon')) { completeStep(); return; }
    if (b.told && !b.told.N71 && MN.u >= 0 && MN.u < 1.7) nightOnce('N71', N.N71); return;
  }
  if (next !== 'n_moon') return; const free = !G.cine && !G.dialogue && !G.modal; if (!(BR.scene === 'moon')) quietNight(); if (MN.carry && MN.u > 1.95 && BR.scene !== 'moon') nightScene('moon');
  if (MN.carry) {
    // It pulls upwards: no running, and every jump is slow and high.
    MN.hop = Math.max(0, MN.hop - dt / 2.6); p.lift = 1.5 * Math.sin(Math.PI * MN.hop) + 0.05 + 0.03 * Math.sin(G.time * 1.7); p.dashCd = Math.max(p.dashCd || 0, 0.5); walkOnly(MN.u >= 0 ? 0.52 : 0.62, dt);
    if (free && MN.u > 2.9 /* as soon as the task says so */) G.nearPlace = { kind: 'odd', text: 'let go', use: letGo };
    for (const q of GH.list) { const s = q.st === 'seat' ? 1 : 0, on = s && Math.hypot(q.x - p.x / PX, q.z - p.y / PX) < 4.2 && Math.abs((q.u || 0) - MN.u) < 0.4; q.doff = (q.doff || 0) + ((on ? 1 : 0) - (q.doff || 0)) * Math.min(1, dt * 5); if (on && !q.greeted) { q.greeted = 1; if (AUDIO.ctx && NATURE.out) voice('sine', 520 + 30 * (q.i % 5), 500, 0.9, 0.025, 0, 0, 0.2); } }
  } else if (free) {
    if (!b.moonKey && nearHero(COVER.x, COVER.z, 2.6)) G.nearPlace = { kind: 'odd', text: 'take the Star Key', use: takeMoonKey };
    else if (b.moonKey && MN.slide > 2.4 && nearHero(COVER.x, COVER.z, 2.4)) G.nearPlace = { kind: 'odd', text: 'take the moon in both hands', use: takeMoon };
  }
}
// From the key to the bells nobody speaks and nothing plays.
function quietNight() { if (nightBook().moonKey && !MN.film) { KN.say.length = 0; if (SCORE.hushTill < SCORE.time + 1) scoreHush(3); } }
function walkOnly(k, dt) { // the hero moves only this share of the way (js/case.js runs after the hero has moved)
  const p = G.player; if (p.wx !== undefined && Math.hypot(p.x - p.wx, p.y - p.wy) < 60) { p.x = p.wx + (p.x - p.wx) * k; p.y = p.wy + (p.y - p.wy) * k; } p.wx = p.x; p.wy = p.y; p.wT = G.time;
}
function takeMoonKey() { const b = nightBook(); b.moonKey = 1; MN.slide = 0; R.heroShrug = 0.8; sfx('chest', 0.5); chord([784, 988, 1175], 0.1, 0.1); saveGame(); placeCard('It pulls', 'The Fourth Star Key', 'It was heavy enough to hold down a cloth. It was not holding down a cloth.'); }
function takeMoon() {
  if (MN.carry) return; MN.carry = true; LN.self = 0; G.player.lift = 0; R.handsFree = true; chord([196, 294, 392, 587], 0.09, 0.35); G.nearPlace = null; const n = ghostCount(); GH.list.forEach(q => { q.u = 0.12 + q.i * (2.7 / n); q.greeted = 0; });
  GH.seat = i => { const u = 0.12 + i * (2.7 / n); if (u > 2.85) return null; const [x, z] = stairAt(u, 0.72); return [x, 1.05, z]; }; LIO.show = 0; lesson('carry-moon', 'Walk. It cannot fall.', 4);
}
const moonHop = () => { if (MN.carry && MN.hop <= 0) { MN.hop = 1; if (AUDIO.ctx && NATURE.out) voice('sine', 180, 300, 1.6, 0.05, 0, 0, 0.4); } return MN.carry; }; // Space, while you hold it (js/game.js)
function stepLioStair(dt) { // two steps behind you, on the same ribbon
  const u = MN.u; if (u < 0.03) { LIO.stair = LIO.stair && u >= 0 ? LIO.stair : false; return; } const want = u >= 2.98 ? 2.88 : Math.max(0.0, u - 1.7 / (TAU * stairR(u))); LIO.u = LIO.stair ? LIO.u + clamp(want - LIO.u, -dt * 0.09, dt * 0.09) : want; LIO.stair = true;
}

// ---------- Letting go ----------

function letGo() {
  if (MN.film) return; const p = G.player, [tx, tz] = CITADEL.tower, H = CITADEL.arena[3] + CITADEL.tower[4], a = Math.atan2(MOON_DIR.z, MOON_DIR.x); G.nearPlace = null; p.x = tx * PX; p.y = tz * PX; p.angle = a; p.u = MN.u = 3; p.lift = 0; LIO.u = 2.9; LIO.stair = true; LIO.a = a; scoreHush(60); KN.say.length = 0; $('lesson').classList.add('hidden');
  const F = MN.film = { t: 0, up: 0, ink: 420, wide: 0, strokes: 0, at: 0, moon: [0, 0, 0], scale: 1 }; MN.night = 1; MN.day = 0; const D = MOON_DIR, back = [-Math.cos(a), -Math.sin(a)], side = [-Math.sin(a), Math.cos(a)], V3 = (o, f, s, y) => [tx + back[0] * f + side[0] * s + o[0], y, tz + back[1] * f + side[1] * s + o[1]], O = [0, 0], E = [1, 0];
  const cam = (A, B, L, M) => (t, pos, look) => { const k = easeIO(t), l2 = M || L; pos.set(mix(A[0], B[0], k), mix(A[1], B[1], k), mix(A[2], B[2], k)); look.set(mix(L[0], l2[0], k), mix(L[1], l2[1], k), mix(L[2], l2[2], k)); };
  const far = [tx + D.x * 60, H + 2 + D.y * 60, tz + D.z * 60], ves = npcPos(NPC_BY_ID.ves), vx = ves.x / PX, vz = ves.y / PX, say = q => () => filmSay(...q);
  const shots = [
    { dur: 5.5, fov: 40, start() { MN.carry = false; F.rise = 0; R.handsFree = false; chord([392, 494, 587, 784], 0.07, 0.6); }, at: cam(V3(O, -3.6, 1.7, H + 1.35), V3(O, -5.0, 2.3, H + 1.0), [tx, H + 2.05, tz], [tx, H + 3.0, tz]) },
    { dur: 6.5, fov: 50, at: cam(V3(O, 5.6, 1.2, H + 1.1), V3(O, 7.6, 1.6, H + 0.6), [tx + D.x * 6, H + 4.5, tz + D.z * 6], far) },
    { dur: 5.5, fov: 58, at: cam(V3(O, 12, 6, H + 9), V3(O, 15, 9, H + 7), [tx + D.x * 20, H + 12, tz + D.z * 20], [tx + 6, H - 6, tz - 8]) },
    { dur: 8.5, fov: 55, at: cam([6, 30, 82], [52, 21, 78], [30, 4, 40], [84, 0, 74]) },
    { dur: 6.8, fov: 40, start() { LN.film = { x: vx + 0.75, y: 2.0 + hillAt(vx, vz), z: vz - 0.75, s: 0.001, k: 2.6 }; filmSay(...N.N66); }, end() { LN.film = null; }, at: cam([vx + 2.5, 1.42 + hillAt(vx, vz), vz - 1.0], [vx + 2.0, 1.5 + hillAt(vx, vz), vz - 0.75], [vx, 1.62 + hillAt(vx, vz), vz]) }, // her face, and on it the light she had forgotten
    { dur: 8.0, fov: 44, otto: true, start: say(N.N67), at: cam([COACH.x - 7.4, 1.0 + hillAt(COACH.x, COACH.z), COACH.z + 2.9], [COACH.x - 6.0, 1.3 + hillAt(COACH.x, COACH.z), COACH.z + 2.3], [COACH.x, 3.0 + hillAt(COACH.x, COACH.z), COACH.z]) },
    { dur: 8.0, fov: 44, start: say(N.N68), at: cam([DOB.x - 3.6, 1.1 + hillAt(DOB.x, DOB.z), DOB.z - 3.0], [DOB.x - 3.0, 1.25 + hillAt(DOB.x, DOB.z), DOB.z - 2.6], [DOB.x, 1.6 + hillAt(DOB.x, DOB.z), DOB.z]) },
    { dur: 6.6, fov: 42, start: say(N.N69), at: cam([SHOP.x - 0.1, 1.45 + hillAt(SHOP.x, SHOP.z), SHOP.z + 3.9], [SHOP.x - 0.5, 1.45 + hillAt(SHOP.x, SHOP.z), SHOP.z + 3.4], [SHOP.x - 1.45, 1.36 + hillAt(SHOP.x, SHOP.z), SHOP.z + 0.9]) },
    { dur: 6.5, fov: 46, start() { F.sun = 0; G.player.angle = 0.05; LIO.a = 0.05; }, at: cam([tx - 5.6, H + 1.3, tz + 1.6], [tx - 4.6, H + 1.5, tz + 1.1], [tx + 20, H + 1.2, tz], [tx + 20, H + 2.4, tz]) },
    { dur: 4.4, fov: 34, start() { LIO.word = ' '; for (let k = 0; k < 4; k++) if (AUDIO.ctx && NATURE.out) hiss(0.16, 0.06, 'bandpass', 900, 700, 0.5 + k * 0.3, 0, 1.2); }, at: (t, pos, look) => { const L = LIO, h = hillAt(L.x, L.z); pos.set(L.x + 1.9, 1.15 + h, L.z - 1.0); look.set(L.x, 1.0 + h, L.z); } },
    { dur: 3.0, fov: 34, start() { LIO.word = '1'; LIO.show = 99; filmSay(...N.N70); }, at: (t, pos, look) => { const L = LIO, h = hillAt(L.x, L.z); pos.set(L.x + 1.9 - t * 0.1, 1.15 + h, L.z - 1.0); look.set(L.x, 1.02 + h, L.z); } },
    { dur: 6.0, fov: 46, at: cam([tx - 4.6, H + 1.5, tz + 1.1], [tx - 6.6, H + 2.0, tz + 1.8], [tx + 20, H + 2.4, tz], [tx + 20, H + 3.0, tz]) },
  ];
  F.starts = []; let s = 0; for (const q of shots) { F.starts.push(s); if (q.otto) F.otto = s; s += q.dur; const st = q.start; q.start = () => { F.shot = shots.indexOf(q); if (st) st(); }; q.tick = (t, dt) => { F.t = F.starts[F.shot] + t * q.dur; filmOfMorning(F, dt); }; }
  playCine(shots, () => {
    MN.film = null; MN.dawn = false; MN.night = null; GH.seat = null; LIO.word = ''; LIO.show = 0; LIO.mode = 'follow'; MN.carry = false; R.handsFree = false; G.clock = Math.ceil(G.clock / DAY_CYCLE.length) * DAY_CYCLE.length + 2; G.wasNight = false; scoreRelease(); handsTied(false); smallScreen('');
    nightBook().days = 1; R.cam.ready = false; R.cam.yaw = p.angle; chapterOf('nocturne').done.n_moon = 1; MN.still = 10; document.body.classList.add('still'); setTimeout(() => document.body.classList.remove('still'), 14000); saveGame(); R.lookFresh = true;
  }, { hold: true, skip: true, rare: true });
}
const ramp = (t, a, b) => easeIO(clamp((t - a) / (b - a), 0, 1));
function filmOfMorning(F, dt) {
  const t = F.t, S = F.starts, [tx, tz] = CITADEL.tower, H = CITADEL.arena[3] + CITADEL.tower[4]; F.up = Math.pow(clamp((t - 4.6) / (S[2] - 5.1), 0, 1), 2.2);
  if (F.up >= 1 && !F.home) { F.home = true; chord([196, 294, 392, 494, 587, 784], 0.12, 0.05); sfx('quest', 0.4); }
  // The sky, then the tower, then outwards over the land.
  if (t > S[2] - 0.2 && !MN.dawn) MN.dawn = true;
  F.ink = t < S[2] ? 430 : mix(430, 14, Math.pow(clamp((t - S[2]) / (S[3] - S[2] + 1.2), 0, 1), 0.55)); F.wide = Math.pow(clamp((t - S[3] + 0.6) / (S[4] - S[3]), 0, 1), 1.25) * 150; F.done = t > S[4];
  for (const v of R.npcViews) { const a = { ves: 1.25, minna: 0.9 }[v.npc.id]; if (a !== undefined) v.model.rotation.y = a; } // they all look the same way
  // Twelve strokes, from the Refuge, across the whole world.
  const first = S[2] + 1.6, gap = 2.35; if (F.strokes < 12 && t > first + F.strokes * gap) { F.strokes++; F.ring = 1; if (F.strokes === 1) nightScene('morning'); if (AUDIO.ctx && NATURE.out && typeof scoreScene !== 'function') { const f = F.strokes === 12 ? 82.4 : 110; for (const [m, v, d] of [[1, 0.26, 4.2], [2.0, 0.16, 3], [2.4, 0.11, 2.2], [3.0, 0.08, 1.7], [4.5, 0.045, 1.1], [5.3, 0.03, 0.8]]) voice('sine', f * m, f * m * 0.998, d, v, 0, 0, 0.006); hiss(0.08, 0.12, 'bandpass', 900, 500, 0, 0, 1.4); } }
  if (F.strokes && typeof scoreFollow === 'function') scoreFollow(t - first); // the orchestra follows the film
  // First a blue hour with a seam of light in the east, while they speak; with the great chord the sun itself, and the light runs over the land.
  MN.night = alongKeys(t, [[S[3], 1], [S[4], 0.68], [S[7], 0.50], [S[8] - 0.5, 0.40], [S[8] + 3, 0.10], [S[10], 0.03], [S[11] + 5, 0]]); MN.day = 1 - MN.night; MN.sunUp = alongKeys(t, [[S[3], -0.16], [S[4], -0.075], [S[8] - 1.5, 0.004], [S[8] + 0.6, 0.027], [S[8] + 6, 0.044], [S[11] + 6, 0.066]]); nocturneSky(); if (t > S[4] && !F.bow) { F.bow = true; GH.seat = null; GH.list.forEach(q => { q.st = 'drift'; q.doff = 0; }); }
}
// The sky over Nocturne: black with a round place without stars; then a moon in it; then days like anywhere else.
const SKY_NIGHT = [0.36, 0.42, -0.84], SKY_DAY = [0.93, 0.17, 0.12];
// From the first morning on the ink is gone, and Nocturne has the sky, the mist and the low sun of a real world (js/mood.js): black stone, wet grass, long gold light.
const MORNING_LOOK = {
  real: 1, cloud: ['#1d2330', '#b09a88'], gap: 1.05, front: [-0.9, 0, -0.4], air: [0.013, 0.20, 0.95], airLum: 0.52, tone: [0.16, 0.025, 0.98], shadeCol: '#16233c', rain: 0, wet: 0.3, leaf: 0.6, bolts: 0, low: 0.17,
  haze: '#75818f', fillSky: '#939eae', fillLand: '#4e4a3e', nightSky: '#5f7fb8', lit: 4, moonlit: false,
  day: { top: '#263a58', horizon: '#c98a58', sun: '#ffb066', power: 3.2, fill: 0.46 }, night: { top: '#03060f', horizon: '#17223a', sun: '#a9b6d8', power: 1.45, fill: 0.52 }, dusk: '#b86a3c',
  fog: [0.0076, 0.16], fogSun: 0.95, exp: 1.05, clouds: 0.46, stars: 1.2, band: 0.7, meteors: 0.2, sunSize: 1.7, grade: { lift: [-0.004, 0.0, 0.010], gain: [1.03, 1.0, 0.96], sat: 1.00, con: 1.08 }, shade: [0.5, 0],
}, NIGHT_LOOK = {};
function morningLook(on, quiet) {
  const L = LOOKS.nocturne; if (!!L.real === !!on) return; if (on) for (const k in MORNING_LOOK) { NIGHT_LOOK[k] = L[k]; L[k] = MORNING_LOOK[k]; } else for (const k in MORNING_LOOK) if (NIGHT_LOOK[k] === undefined) delete L[k]; else L[k] = NIGHT_LOOK[k];
  L.sunDir = [...SKY_NIGHT]; if (!on) { L.sink = 0; MN.sunUp = undefined; } if (!quiet && R.sky && onNocturne()) applyLook(G.planet);
}
// Numbers over time: [[second, value], ...], softly from one to the next.
function alongKeys(t, K) { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i + 1 < K.length; i++) if (t < K[i + 1][0]) return mix(K[i][1], K[i + 1][1], easeIO((t - K[i][0]) / (K[i + 1][0] - K[i][0]))); return K[K.length - 1][1]; }
function nocturneSky() {
  morningLook(morningCame() || MN.dawn); if (LOOKS.nocturne.real) { const L = LOOKS.nocturne; if (MN.sunUp === undefined) MN.sunUp = 0.17; if (MN.dawn) L.sink = 1e-9; else { L.sink = 0; MN.sunUp = Math.min(0.17, MN.sunUp + (R.dt || 0) * 0.0011); } L.sunDir[0] = SKY_DAY[0]; L.sunDir[1] = MN.sunUp; L.sunDir[2] = SKY_DAY[2]; return; } // the first sun takes its time
  { const L = LOOKS.nocturne, w = !morningCame() && !MN.dawn; L.ambient = w ? '#f2e9da' : undefined; L.below = w ? '#8d8474' : undefined; L.night.sun = '#fff3e0'; L.night.power = 1.7; L.night.fill = 0.2; } // as long as the only light is a lantern, everything a light falls on is warm
  const L = LOOKS.nocturne, came = morningCame(), day = MN.dawn ? MN.day : came ? 1 - nightAmount() : 0; L.moonlit = !came && !MN.dawn || (MN.dawn ? MN.day < 0.02 : nightAmount() > 0.98); for (let i = 0; i < 3; i++) L.sunDir[i] = mix(SKY_NIGHT[i], SKY_DAY[i], day > 0.02 ? 1 : 0);
}
function viewSky() {
  const u = R.skyUniforms, came = morningCame(), F = MN.film, up = came || F && F.home, L = LOOKS.nocturne; u.moonlit.value = L.moonlit ? 1 : 0; u.bodyA.value.set(MOON_DIR.x, up ? MOON_DIR.y : -1, MOON_DIR.z, up ? MOON_WIDE : 0.0001); u.hole.value.set(MOON_DIR.x, MOON_DIR.y, MOON_DIR.z, up ? 0 : MOON_WIDE * 1.12);
  u.starAmt.value = came || F ? 1.2 : 2.4;
}

// ---------- What it looks like ----------

function viewMoon(dt) {
  const V = MN.V; if (!V) return; const t = viewTime(), b = nightBook(), p = G.player, m = V.moon, F = MN.film; viewSky(); stepCloudSea(dt); { const c = R.camera.position, x = p.x / PX, z = p.y / PX, dx = Math.max(0, Math.min(Math.abs(x - BALLROOM.cx), Math.abs(c.x - BALLROOM.cx)) - 12), dz = Math.max(0, Math.min(Math.abs(z - BALLROOM.cz), Math.abs(c.z - BALLROOM.cz)) - 7.5), want = !morningCame() && BR.near && !F ? 1 - clamp(Math.hypot(dx, dz) / 1.4, 0, 1) : 0;
    BR.roof = damp(BR.roof || 0, want, R.cam.ready ? 2.4 : 60, dt); const k = BR.roof; if (k > 0.004) { lookFx.lid[0] = 58 * Math.pow(2.2 / 58, k); lookFx.lid[1] = 132 * Math.pow(11 / 132, k); lookFx.dim = Math.pow(0.11, k); } } // the dark under the roof: it comes as you step in and goes as you step out, never from one picture to the next
  const shadeUp = chapterHas('n_shade') || chapterNext('nocturne') === 'n_shade' || BR.near; // seen only from the arena on
  if (MN.carry) {
    const [x, z] = moonAt(), h = hillAt(p.x / PX, p.y / PX); m.visible = true; const fp = firstPerson() || !R.hero.visible; if (fp) { const c = R.camera; csV.set(0, -0.62, -1.25).applyQuaternion(c.quaternion).add(c.position); m.position.set(csV.x, csV.y - hillAt(csV.x, csV.z), csV.z); } else m.position.set(x, 2.32 + (p.lift || 0) + 0.04 * Math.sin(t * 1.9) + h - hillAt(x, z), z);
    m.scale.setScalar(fp ? 0.75 : 1); if (!fp) moonHands(R.hero, m.position, hillAt(m.position.x, m.position.z));
  } else if (F) {
    m.visible = !F.home; const [tx, tz] = CITADEL.tower, H = CITADEL.arena[3] + CITADEL.tower[4], d = 0.3 + 230 * F.up, size = Math.max(MOON_R, Math.min(1, F.up * 1.05) * d * MOON_WIDE); m.position.set(tx + MOON_DIR.x * d, H + 2.32 + (MOON_DIR.y * d) * Math.min(1, F.up * 3) + 2.0 * easeIO(clamp((F.t - 0.7) / 5.2, 0, 1)), tz + MOON_DIR.z * d); m.position.y -= hillAt(m.position.x, m.position.z); m.scale.setScalar(size / MOON_R);
    if (F.t < 2.2 && R.hero.visible) moonHands(R.hero, csW.set(tx, H + 2.3 - hillAt(tx, tz), tz), hillAt(tx, tz), 1 - F.t / 2.2);
  } else if (!morningCame() && (shadeUp || b.moonKey)) {
    const k = easeIO(clamp((MN.slide - 0.5) / 2.2, 0, 1)); MN.y = mix(0.62 + 0.05 * Math.max(0, Math.sin(t * 2.1)), 1.75 + 0.07 * Math.sin(t * 1.3), b.moonKey ? k : 0); m.visible = !!b.moonKey; m.position.set(COVER.x, MN.y, COVER.z); m.scale.setScalar(1);
  } else m.visible = false;
  V.ball.rotation.y = t * 0.06; V.halo.material.opacity = 0.5 + 0.05 * Math.sin(t * 2); 
  // The cloth: it bumps gently from below, then slides off by itself.
  const c = V.cloth, s = b.moonKey ? clamp(MN.slide / 1.7, 0, 1) : 0, k = s * s; c.visible = !morningCame() && !(MN.slide > 60); if (c.visible) { const bump = b.moonKey ? 0 : 0.05 * Math.max(0, Math.sin(t * 2.1)) + 0.02 * Math.max(0, Math.sin(t * 5.3)); c.position.set(COVER.x + k * 1.35, 0.62 + bump + 0.5 * Math.sin(Math.min(1, s * 1.4) * Math.PI) - k * 0.55, COVER.z + k * 0.5); c.scale.set(1 + k * 0.35, 1 - k * 0.86, 1 + k * 0.25); c.rotation.set(0.12 * Math.sin(k * 3), 0, -0.5 * Math.sin(s * Math.PI)); }
  V.key.visible = !b.moonKey; if (V.key.visible) { V.key.position.set(COVER.x, c.position.y + MOON_R + 0.12, COVER.z); V.key.rotation.set(0.35, t * 0.2, 0.2); }
  // The ink: all of it, or what the film has left of it, or half of it at night afterwards.
  const came = morningCame(), night = nightAmount(); lookFx.ink = F ? (F.done ? 0 : 1) : came ? 0 : 1; lookFx.scratch = F ? 1 - 0.6 * MN.day : 1; if (F) { lookFx.inkTop = F.ink; if (F.wide > 0) inkLight(CITADEL.tower[0], CITADEL.tower[1], F.wide); } // after the first morning the ink never comes back, not even at night
  viewBlackStone(); // js/blackstone.js
  if (m.visible) inkLight(m.position.x, m.position.z, F ? Math.max(9 * (1 - F.up * 4), m.scale.x * MOON_R * 2.6 + 0.6) : MN.carry ? 9 : 3.4, m.position.y + hillAt(m.position.x, m.position.z)); if (m.visible) lookFx.lights[lookFx.lights.length - 1].first = true; // the one thing in this world that shines keeps its colour all the way up
}
function moonHands(model, at, h, k = 1) { // both palms under it
  const u = model && model.userData; if (!u || !u.elbows || !u.hands || u.kind !== 'human') return; model.updateMatrixWorld(true); const a = G.player.angle, sx = -Math.sin(a), sz = Math.cos(a), r = MOON_R * 0.86; for (const [i, g] of [[0, 1], [1, -1]]) aimArm(model, i, csV.set(at.x + sx * g * r * 0.72, at.y + h - r * 0.62, at.z + sz * g * r * 0.72), k);
}
