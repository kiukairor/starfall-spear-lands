// The end of Verdant: the pot with the five colours, the Queen in her grove of bare paper, the pour, and the one who stays.
// Nothing here can be lost. The friends go first; the hero helps each of them with the thing that was learned from it.
//   part 1 'chase'  whistle: the cub runs round her until she is dizzy      part 2 'drum'  the slow rhythm, until she sways to it
//   part 3 'pull'   the hive holds the pot over her: pull the vine          then 'pour', 'bow', and ten seconds without a word

const QUEEN = { big: 1.45, small: 0.42 };
Object.assign(GREEN_SAYS, {
  V35: ['nalu', 'Five colours. Nobody has carried all five since my grandmother, and she had help.'],
  V37: ['aria', 'The colour stops here. Somebody drew a forest and never painted it.'],
  V38: ['nalu', 'Whistle! The little one is fastest. Keep her eyes on him.'],
  V39: ['nalu', 'Now the drums. The slow one. Slow her down.'],
  V40: ['nalu', 'The rope, Cloud-walker! Pull!'],
  V41: ['aria', 'Turn round. Look at it go.'],
  V42: ['aria', 'That is how big she is. That is how big she always was.'],
  V43: ['aria', 'She was sitting on it. She has been keeping it warm for us.'],
  breathe: ['nalu', 'The forest breathes again! Take the shining stone, {name}. It fell from the sky. It was never ours.'],
  second: ['aria', 'The second Star Key! And this is the year I fell from the sky. I could almost wave at myself.'],
  V44: ['nalu', 'It is not leaving you. It is staying with her. That is a different thing.'],
});
const GROVE = { r: 21, x: 116.5, z: 117 }; // the bare paper: middle and radius
const greenPair = () => [[GREEN.cub, '#2c3350'], [GREEN.lizards[0], '#e07a2a'], [GREEN.drones[0], '#f0b82e'], [GREEN.spores[0], '#d2305e'], [GREEN.moss, '#5f9a34']];

// ---------- The pot ----------

function greenPotBuild() {
  const p = greenSpot('pot'), g = new THREE.Group(), clay = mat('#a4583a', { rough: 0.8 }), dark = mat('#6d3524', { rough: 0.9 }), stone = mat('#8a8578', { rough: 0.95 }), pot = GREEN.pot = new THREE.Group();
  mesh(geo('gf-pot', () => new THREE.LatheGeometry([[0.05, 0], [0.42, 0.04], [0.66, 0.3], [0.7, 0.58], [0.56, 0.86], [0.5, 0.94], [0.6, 1.04], [0.53, 1.04], [0.44, 0.93], [0.5, 0.84]].map(q => new THREE.Vector2(...q)), 30)), clay, 0, 0, 0, pot); for (const [r, y] of [[0.695, 0.44], [0.705, 0.52]]) { const t = mesh(geo('gf-band' + r, () => new THREE.TorusGeometry(r, 0.022, 6, 34)), dark, 0, y, 0, pot); t.rotation.x = Math.PI / 2; }
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); GREEN.potInk = { c, x, tex: new THREE.CanvasTexture(c), n: 0 }; potInk(chapterHas('v_pot') ? 5 : 0); const m = GREEN.potTop = mesh(new THREE.CircleGeometry(0.5, 28), track(new THREE.MeshStandardMaterial({ map: GREEN.potInk.tex, roughness: 0.12 })), 0, 0.82, 0, pot); m.rotation.x = -Math.PI / 2; pot.position.y = 0.3; g.add(pot);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4, s = mesh(geo('gf-stone3', () => lumpy(0.3, 0.12, 6, 2)), stone, Math.cos(a) * 0.5, 0.14, Math.sin(a) * 0.5, g); s.rotation.y = i * 2; } track(GREEN.potInk.tex); track(m.geometry); greenProp(g, p.x, p.z); GREEN.potRoot = g; g.visible = !chapterHas('v_queen');
  addCollider({ x: p.x * PX, y: p.z * PX, r: 0.75 * PX });
}
function potInk(n) { // n colours are in: they lie beside each other, and with the fifth they begin to turn
  const { x, tex } = GREEN.potInk; GREEN.potInk.n = n; x.fillStyle = '#cfe0dc'; x.fillRect(0, 0, 128, 128); const C = BLOBS.map(b => b[1]); for (let i = 0; i < n; i++) for (let k = 0; k < 26; k++) { const a = i / 5 * TAU + k * 0.12, r = 8 + k * 2.1; x.globalAlpha = 0.5; x.fillStyle = C[i]; x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 13, 0, TAU); x.fill(); } x.globalAlpha = 1; tex.needsUpdate = true;
}
const greenReady = () => greenCount() === 5 && !chapterHas('v_pot');
function stepPot(dt) {
  const p = greenSpot('pot'), h = greenHero(), d = Math.hypot(p.x - h.x, p.z - h.z), Q = GREEN.Pt || (GREEN.Pt = { t: 0 }); if (!greenReady()) return; if (Q.world !== R.world) { Q.world = R.world; Q.t = 0; Q.on = false; }
  if (!Q.on) { if (d < 5 && greenFree() && !G.player.over) { Q.on = true; Q.t = 0; const all = LINE.list.map(q => q.body); linePosts(all.map((b, i) => { const a = 0.7 + i * 0.78, r = b.kind === 'moss' ? 4.6 : 2.0, c = greenClear(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 0.2); return { x: c.x, z: c.z, a: a + Math.PI }; })); } return; }
  Q.t += dt; if ((linePosted() && Q.t > 0.8 || Q.t > 6) && greenFree() && !remarksBusy()) { Q.on = false; LINE.list.forEach((q, i) => { const s = LINE.posts && LINE.posts.spots[i]; if (s && Math.hypot(q.body.x - s.x, q.body.z - s.z) > 1) { q.body.x = s.x; q.body.z = s.z; } }); potFilm(); }
}
function potFilm() {
  const P = greenSpot('pot'), y = hillAt(P.x, P.z), back = filmClears([[P.x, P.z, 8]]), F = { t: 0, i: -1 }, pairs = greenPair(), act = { cub: 'paw', lizard: 'cheer', drone: 'honey', spore: 'sneeze', moss: 'corner' }, home = pairs.map(([b]) => ({ x: b.x, z: b.z, a: Math.atan2(P.z - b.z, P.x - b.x) })), a0 = Math.atan2(G.player.y / PX - P.z, G.player.x / PX - P.x);
  const drop = (b, c) => { // the colour flies in
    for (let k = 0; k < 16; k++) { const s = Math.random() * 0.4; R.particles.push({ x: b.x + (P.x - b.x) * s, y: 1.1 + Math.random() * 0.5, z: b.z + (P.z - b.z) * s, vx: (P.x - b.x) * 1.5 + rand(-0.4, 0.4), vy: rand(2, 3.4), vz: (P.z - b.z) * 1.5 + rand(-0.4, 0.4), life: 0.62, max: 0.62, size: rand(0.08, 0.17), color: new THREE.Color(c), grav: 9 }); }
  };
  const shot = (i, [b, c]) => ({ dur: b.kind === 'moss' ? 2.9 : 2.1, fov: 44, start: () => { F.i = i; F.did = false; F.t = 0; },
    tick: (t, dt) => { F.t += dt; for (const [q] of pairs) { q.v = 0; if (q !== b) q.act = 'stand'; } const h = home[i], near = b.kind === 'moss' ? 1.7 : 0.95, go = clamp(F.t / 0.7, 0, 1), ba = clamp((F.t - (b.kind === 'moss' ? 2.1 : 1.5)) / 0.6, 0, 1), k = easeIO(go) * (1 - easeIO(ba)), d = Math.hypot(P.x - h.x, P.z - h.z), s = Math.max(0, d - near - (b.kind === 'moss' ? 3.2 : 0.35)) * k; b.x = h.x + Math.cos(h.a) * s; b.z = h.z + Math.sin(h.a) * s; b.a = h.a; b.v = go < 1 || ba > 0 && ba < 1 ? 1.6 : 0;
      const on = F.t > 0.75 && F.t < 1.5; if (b.kind === 'cub') { if (F.t > 0.5 && F.t < 2.4) { if (!b.clip) b.clip = { name: 'reach', once: true }; } else b.clip = null; } else if (b.kind === 'lizard') { if (on) { b.cheer = 0.2; b.nodTo = Math.sin(F.t * 26) * 0.5; b.nodT = 0.1; } } else if (b.kind === 'drone') b.up = on ? 0.55 + Math.sin(F.t * 20) * 0.05 : damp(b.up, 0.2, 5, dt); else if (b.kind === 'spore') { b.nodTo = F.t < 0.95 ? -0.7 : 0.9; b.nodT = 0.2; } else mossClip(b, F.t > 0.35 && F.t < 2.7 ? 'give' : null, true, 1.35);
      if (!F.did && F.t > 1.0) { F.did = true; drop(b, c); gfVoice(b, b.kind === 'spore' ? 'squeak' : 'glad'); if (b.kind === 'spore') gfS(() => hiss(0.22, 0.4, 'highpass', 2600, 1400, 0, 0, 1)); setTimeout(() => { if (GREEN.world !== R.world) return; potInk(i + 1); bell(392 * [1, 1.125, 1.25, 1.5, 2][i], 0.6); burst(P.x * PX, P.z * PX, c, 14, 1.3); }, 420); } },
    at: (t, pos, look) => { const h = home[i], a = h.a + Math.PI, s = i % 2 ? 1 : -1, r = b.kind === 'moss' ? 6.8 : 3.4, k = easeIO(t); pos.set(P.x + Math.cos(a + s * (1.75 - k * 0.25)) * r, y + (b.kind === 'moss' ? 2.9 : 1.75) + k * 0.1, P.z + Math.sin(a + s * (1.75 - k * 0.25)) * r); look.set(mix(P.x, b.x, 0.34), y + (b.kind === 'moss' ? 1.5 : 0.95), mix(P.z, b.z, 0.34)); } });
  playCine([...pairs.map((q, i) => shot(i, q)), { dur: 5.2, fov: 42, start: () => { filmSay(...GREEN_SAYS.V35); for (const [b] of pairs) { b.cheer = 1.4; b.hop = 0.34; } F.t = 0; }, tick: (t, dt) => { F.t += dt; GREEN.potTop.rotation.z += dt * (1 + F.t * 2); if (dt && Math.random() < 0.5) puff((P.x + rand(-0.3, 0.3)) * PX, (P.z + rand(-0.3, 0.3)) * PX, BLOBS[Math.floor(Math.random() * 5)][1], 1.4); },
    at: (t, pos, look) => { const k = easeIO(t), a = a0 + 0.5 - k * 0.5; pos.set(P.x + Math.cos(a) * (2.0 + k * 3.6), y + 3.1 - k * 0.5, P.z + Math.sin(a) * (2.0 + k * 3.6)); look.set(P.x, y + 1.05, P.z); } }],
  () => { back(); potInk(5); pairs.forEach(([b], i) => { Object.assign(b, { x: home[i].x, z: home[i].z, v: 0, nodTo: 0, up: b.kind === 'drone' ? 0 : b.up }); }); linePosts(null); R.cam.ready = false; R.cam.yaw = G.player.angle = Math.atan2(P.z - G.player.y / PX, P.x - G.player.x / PX); chapterMark('v_pot'); }, { hold: true, rare: true });
}

// ---------- The Queen ----------

function queenProps() { // the shining seat, and the vines the pot hangs on
  const q = greenSpot('queen'), g = GREEN.seat = new THREE.Group(), k = GREEN.key2 = makeStarKey(KEY_COLORS[1]); k.scale.setScalar(2.1); k.position.y = 0.95; const s = mesh(geo('gf-seat', () => lumpy(1.0, 0.16, 8, 2)), mat('#8a8578', { rough: 0.95 }), 0, 0.12, 0, g); s.scale.set(1.5, 0.5, 1.5); g.add(k); greenProp(g, q.x, q.z);
  const v = GREEN.vine = new THREE.Group(), leaf = mat('#5a8a34', { rough: 0.9 }); mesh(geo('gf-vine', () => { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0.12, -1.6, 0.05], [-0.1, -3.2, 0], [0.06, -4.8, 0.04]].map(p => new THREE.Vector3(...p))); return new THREE.TubeGeometry(c, 26, 0.045, 7); }), leaf, 0, 0, 0, v); for (let i = 0; i < 9; i++) { const l = mesh(geo('gf-vleaf', () => { const b = new THREE.SphereGeometry(1, 8, 5); b.scale(0.05, 0.016, 0.13); b.translate(0, 0, 0.13); return b; }), leaf, 0, -0.5 - i * 0.48, 0, v); l.rotation.y = i * 2.4; } v.visible = false; greenProp(v, q.x, q.z);
}
function stepQueen(dt) {
  const q = GREEN.queen, c = greenChapter(), done = chapterHas('v_queen'), s = greenSpot('queen'), h = greenHero(), p = G.player, d = Math.hypot(h.x - s.x, h.z - s.z); if (!GREEN.seat || GREEN.seat.parent !== R.world) queenProps(); if (done) { GREEN.seat.visible = false; afterQueen(dt); return; }
  const Q = GREEN.Q || (GREEN.Q = { part: 'wait', t: 0, breath: 3, say: 0 }), look = GREEN.key2; look.rotation.y = GREEN.t * 0.5; Q.t += dt; q.look = d < 24 ? h : null; q.v = 0;
  if (d < 25 && (Q.thin = (Q.thin || 0) + dt) > 0.5) greenSay('V37'); const brave = chapterHas('v_pot');
  // She breathes out: a ring of white rolls over the ground and gently pushes you back.
  if (Q.part === 'wait' || Q.part === 'chase' && !Q.dizzy) { if ((Q.breath -= dt) < 0 && d < 20) { Q.breath = Q.part === 'chase' ? 7 : 4.6; Q.ring = 0.01; q.nodTo = 0.5; q.nodT = 0.7; gfS(() => { hiss(1.8, 0.34, 'lowpass', 900, 240, 0, 0, 0.6); voice('sine', 130, 82, 1.4, 0.12, 0, 0, 0.3); }); } }
  if (Q.ring) { const r0 = Q.ring; Q.ring += dt * 8.5; if (r0 < d && Q.ring >= d && d < 13 && !G.cine && !p.over) { const a = Math.atan2(h.z - s.z, h.x - s.x); p.kbx += Math.cos(a) * 330; p.kby += Math.sin(a) * 330; for (let i = 0; i < 10; i++) puff(p.x + rand(-20, 20), p.y + rand(-20, 20), '#ffffff', 0.2 + Math.random()); } if (Q.ring > 15) Q.ring = 0; }
  if (!brave) return;
  if (Q.part === 'wait') { if (d < 13.5 && greenFree()) { Q.part = 'chase'; Q.t = 0; Q.lizards = 1; Q.moss = 1; Q.breath = 6; greenStage(); remark(GREEN_SAYS.V38); } return; }
  if (Q.part === 'chase') { // the cub runs, and her head goes round with it
    if (Q.run) { Q.run += dt; const b = GREEN.cub, a = Q.a0 + Q.run * (Q.run < 0.6 ? 1.5 : 2.5), r = 4.4, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; b.on = true; gfWalk(b, x, z, 11.5, dt, 14); if (Q.run > 0.7) { b.x = damp(b.x, x, 9, dt); b.z = damp(b.z, z, 9, dt); } q.look = b; q.a += dt * 1.7 * clamp(Q.run - 0.5, 0, 1); if (Math.random() < dt * 9) puff(b.x * PX, b.z * PX, '#e8e4d8'); if (Q.run > 6.2) { Q.run = 0; Q.dizzy = 0.01; gfVoice(b, 'glad'); gfS(() => { for (let i = 0; i < 5; i++) voice('sine', 620 - i * 60, 700 - i * 60, 0.22, 0.09, i * 0.16, 0, 0.02); }); } }
    else if (Q.dizzy) { Q.dizzy += dt; q.tilt = Math.sin(Q.dizzy * 5) * 0.14; q.nodTo = Math.sin(Q.dizzy * 6) * 0.4; q.nodT = 0.2; const st = Q.posts && Q.posts.cub; if (st) gfWalk(GREEN.cub, st.x, st.z, 5, dt); if (Q.dizzy > 2.6) { Q.part = 'drum'; Q.t = 0; q.tilt = 0; remark(GREEN_SAYS.V39); } }
    else if (Q.t > 13) { Q.t = 0; Voice.tell(...GREEN_SAYS.V38); } }
  else if (Q.part === 'drum') { // she sways too fast; the drum slows her down
    const sway = DRUM.on ? 1.5 : 4.2; Q.sw = damp(Q.sw || 4.2, Q.slowed ? 1.1 : sway, 1.5, dt); Q.ph = (Q.ph || 0) + dt * Q.sw; q.tilt = Math.sin(Q.ph) * 0.13; q.x = s.x + Math.cos(q.a + 1.57) * Math.sin(Q.ph) * 0.35; q.z = s.z + Math.sin(q.a + 1.57) * Math.sin(Q.ph) * 0.35; const D = Q.drumAt; GREEN.lizards.forEach((b, i) => { const t = Q.stage[i]; if (Math.hypot(b.x - t.x, b.z - t.z) > 0.3) gfWalk(b, t.x, t.z, 4.6, dt); else { b.v = 0; b.act = 'stand'; gfTurn(b, Math.atan2(s.z - b.z, s.x - b.x), dt); b.drum = true; } });
    if (Q.slowed) { if ((Q.slowed += dt) > 2.4) { Q.part = 'pull'; Q.t = 0; q.tilt = 0; GREEN.drones.forEach(b => { b.busy = true; }); } }
    else if (!DRUM.on && greenFree() && Math.hypot(h.x - D.x, h.z - D.z) < 1.8 && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'drum', use: () => drumStart({ at: D, fire: s, who: GREEN.lizards, all: true, drums: [GREEN.drums[0], GREEN.drums[1], GREEN.stageDrum], lens: [4], fixed: [{ t: 0, low: true }, { t: 0.95, low: true }, { t: 1.9, low: false }, { t: 2.85, low: true }], win: DRUM_WINDOW[greenLevel()] + 0.05, done: () => { Q.slowed = 0.01; for (const b of GREEN.lizards) b.cheer = 1.4; } }) };
    if (!DRUM.on && !Q.slowed && Q.t > 16) { Q.t = 0; Voice.tell(...GREEN_SAYS.V39); } }
  else if (Q.part === 'pull') { stepLift(dt, Q, q, s, h); }
  else if (Q.part === 'pour') stepPour(dt, Q, q, s, h);
  else if (Q.part === 'bow') stepBow(dt, Q, q, s, h);
}
// Where everybody stands for the Queen: the queue in a half circle on your side, the lizard people in a wider one, your drum in front of you.
function greenStage() {
  const Q = GREEN.Q, s = greenSpot('queen'), h = greenHero(), a0 = Q.side = Math.atan2(h.z - s.z, h.x - s.x), at = (a, r) => { const c = greenClear(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, 0.3); return { x: c.x, z: c.z, a: Math.atan2(s.z - c.z, s.x - c.x) }; };
  const spots = LINE.list.map((q, i) => (q.body.kind === 'moss' ? at(a0 - 0.8, 12.6) : at(a0 + [-0.34, -0.22, 0.3, 0.42][i % 4], 9.6))); Q.posts = {}; LINE.list.forEach((q, i) => { Q.posts[q.body.kind] = spots[i]; }); linePosts(spots, 'queen'); Q.stage = GREEN.lizards.map((_, i) => at(a0 + [0.62, 0.8, 1.0, -0.86, -1.04, -1.22][i], 7.4)); Q.drumAt = at(a0 + 0.02, 7.6);
  for (const b of GREEN.lizards) { lineLeave(b); b.sit = 0; if (Math.hypot(b.x - s.x, b.z - s.z) > 30) { const f = at(a0 + (b.home || 0) * 0.3, 17); b.x = f.x; b.z = f.z; } } GREEN.lizards.forEach((b, i) => { b.goal = Q.stage[i]; });
  const d = GREEN.stageDrum = gfDrumShape(0.36, 0.46, '#e07a2a'), w = { x: Q.drumAt.x + Math.cos(Q.drumAt.a) * 0.75, z: Q.drumAt.z + Math.sin(Q.drumAt.a) * 0.75 }; greenProp(d, w.x, w.z); GREEN.drums.push(d); [0, 1].forEach(i => { const b = Q.stage[i ? 3 : 0]; GREEN.drums[i].position.set(b.x + Math.cos(b.a) * 0.7, 0, b.z + Math.sin(b.a) * 0.7); });
}
function greenWhistle() { // js/friends.js asks here first: true when the whistle was for this world
  const Q = GREEN.Q; if (G.planet.id !== 'verdant' || GREEN.world !== R.world) return false; whistleTune(true); FR.waveT = 0.7; for (const [i, q] of LINE.list.entries()) { q.body.hop = 0.34; setTimeout(() => { if (GREEN.world === R.world) gfVoice(q.body); }, 160 + i * 130); }
  if (Q && Q.part === 'chase' && !Q.run && !Q.dizzy) { const s = greenSpot('queen'), b = GREEN.cub; Q.run = 0.01; Q.t = 0; Q.ring = 0; Q.a0 = Math.atan2(b.z - s.z, b.x - s.x); gfVoice(b, 'glad'); lineLeave(b); return true; }
  if (LINE.list.length) for (const q of LINE.list) if (q.s === null) q.lost = 9; if (zapWith()) { BD.call = 2; mrrp(0.8); } if (kilnWith()) DG.call = 2; return true;
}
function stepLift(dt, Q, q, s, h) { // four of the hive fly in with the pot
  Q.lift = (Q.lift || 0) + dt; const P = greenSpot('pot'), k = easeIO(clamp((Q.lift - 1) / 4.6, 0, 1)), x = mix(P.x, s.x, k), z = mix(P.z, s.z, k), y = 5.4 * Math.min(1, k * 3) + Math.sin(Q.lift * 2) * 0.08; GREEN.potRoot.position.set(x, 0, z); GREEN.pot.position.y = 0.3 + y; GREEN.potAt = { x, y: 0.3 + y, z };
  GREEN.drones.forEach((b, i) => { if (i > 3) return; const a = i / 4 * TAU + 0.4, tx = x + Math.cos(a) * 1.15, tz = z + Math.sin(a) * 1.15; lineLeave(b); if (Q.lift < 1) { b.x = damp(b.x, tx, 5, dt); b.z = damp(b.z, tz, 5, dt); } else { b.x = tx; b.z = tz; } b.up = damp(b.up, y + 1.35 - 1.15 + 0.6, 6, dt); b.a = a + Math.PI; b.v = 2; b.act = 'walk'; }); q.nodTo = -0.5; q.nodT = 0.3; q.look = { x, z };
  const c = Math.cos(Q.side), t = Math.sin(Q.side), vx = s.x + c * 2.9, vz = s.z + t * 2.9; GREEN.vine.visible = k > 0.96; GREEN.vine.position.set(vx, 5.9 + Math.sin(Q.lift * 1.5) * 0.05, vz); GREEN.vine.rotation.z = Math.sin(Q.lift * 1.1) * 0.05; if (k < 1) return; if (!Q.rope) { Q.rope = 1; Q.t = 0; Voice.tell(...GREEN_SAYS.V40); } if (Q.t > 14) { Q.t = 0; Voice.tell(...GREEN_SAYS.V40); }
  if (Math.hypot(h.x - vx, h.z - vz) < 1.9 && greenFree() && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'pull!', use: () => { Q.part = 'pour'; Q.t = 0; Q.p = 0; R.heroShrug = 1.1; sfx('dash'); scoreHush(2); } };
}
// Five colours in one rope: what comes out of the pot. The top stays at the lip, the rope grows down, and at the end its top falls after it.
function pourShape() {
  const list = BLOBS.map(([, c], i) => { const pts = []; for (let j = 0; j <= 14; j++) { const v = j / 14, a = i / 5 * TAU + v * 7, r = 0.055 + v * 0.1; pts.push(new THREE.Vector3(Math.cos(a) * r, -v, Math.sin(a) * r)); } return dvTint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.075, 6), c, c); });
  const m = new THREE.Mesh(track(dvJoin(list)), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, emissive: '#ffffff', emissiveIntensity: 0.05 }))); m.castShadow = true; m.frustumCulled = false; return m;
}
function viewPour(t, P) {
  let m = GREEN.rope; if (t < 0.45 || t > 6) { if (m) m.visible = false; return; } if (!m || m.parent !== R.world) { m = GREEN.rope = pourShape(); greenProp(m, P.x, P.z); } const top = P.y + 0.35, low = 1.1, a = clamp((t - 0.45) / 0.5, 0, 1), b = clamp((t - 4.9) / 0.7, 0, 1), y1 = mix(top, low, a * a), y0 = mix(top, low, b * b);
  m.visible = y0 - y1 > 0.05; m.position.set(P.x + 0.62 - 0.4 * b, y0, P.z); m.scale.set(1 + Math.sin(t * 9) * 0.1, Math.max(0.05, y0 - y1), 1 + Math.cos(t * 8) * 0.1); m.rotation.y = t * 4.2;
}
function stepPour(dt, Q, q, s, h) { // twelve seconds, and you may look wherever you like
  Q.p += dt; const t = Q.p, k = clamp(t / 1.1, 0, 1), P = GREEN.potAt || { x: s.x, y: 5.7, z: s.z }; GREEN.pot.rotation.z = easeIO(k) * 2.25; GREEN.vine.position.y = 5.9 - easeIO(clamp(t / 0.5, 0, 1)) * 0.5; if (t > 1.6) GREEN.vine.visible = false; viewPour(t, P);
  if (t > 0.5 && t < 5.4) for (let i = 0; i < 5; i++) { const c = BLOBS[Math.floor(Math.random() * 5)][1], a = Math.random() * TAU, r = Math.random() * 0.35; R.particles.push({ x: P.x + Math.cos(a) * r + 0.4, y: P.y + 0.7, z: P.z + Math.sin(a) * r, vx: Math.cos(a) * 0.5, vy: 0, vz: Math.sin(a) * 0.5, life: 0.85, max: 0.85, size: rand(0.14, 0.3), color: new THREE.Color(c), grav: 13 }); }
  if (t > 1.2 && !Q.hit) { Q.hit = 1; for (const [, c] of greenPair()) burst(s.x * PX, s.z * PX, c, 16, 2.4); sfx('splash'); shakeCamera(5); gfVoice(q, 'glad'); greenSwell(); } if (t > 1.9 && !Q.look) { Q.look = 1; Voice.tell(...GREEN_SAYS.V41); }
  Q.painted = t < 1.2 ? 0 : (GROVE.r + 4) * Math.pow(clamp((t - 1.2) / 12, 0, 1), 0.86); if (Math.random() < dt * 8 && Q.painted > 1) { const a = Math.random() * TAU; puff((s.x + Math.cos(a) * Q.painted) * PX, (s.z + Math.sin(a) * Q.painted) * PX, BLOBS[Math.floor(Math.random() * 5)][1], 0.3); }
  const z = easeIO(clamp((t - 1.6) / 6.5, 0, 1)); q.size = mix(QUEEN.big, QUEEN.small, z); q.grey = 1 - easeIO(clamp((t - 1.2) / 3, 0, 1)); q.tilt = Math.sin(t * 7) * 0.05 * (1 - z); q.up = mix(1.3, 0.35, z); q.shine = Math.max(0, Math.sin(Math.min(1, t / 8) * Math.PI)) * 0.25; if (t > 7.4) { q.nodTo = 0.9; q.nodT = 0.4; } if (t > 7.6 && !Q.small) { Q.small = 1; Voice.tell(...GREEN_SAYS.V42); }
  GREEN.drones.forEach((b, i) => { if (i < 4) b.up = damp(b.up, 4.5 + Math.sin(t * 2 + i), 2, dt); }); GREEN.potRoot.visible = t < 9; if (t > 5.6) GREEN.pot.position.y += dt * 2.5; if (t > 13.4 && !remarksBusy()) { Q.part = 'bow'; Q.t = 0; Q.b = 0; }
}
function greenSwell() { gfS(() => { [196, 247, 294, 392, 494, 587, 784].forEach((f, i) => { voice('triangle', f, f, 5.5 - i * 0.3, 0.075, i * 0.55, (i % 2 ? 1 : -1) * 0.3, 0.6); voice('sine', f * 2, f * 2, 3, 0.03, i * 0.55 + 0.1, 0, 0.4); }); hiss(9, 0.07, 'bandpass', 500, 2600, 0, 0, 0.5); }); }
function stepBow(dt, Q, q, s, h) { // down from her seat; the key is pushed over to you
  Q.b += dt; const a = Math.atan2(h.z - s.z, h.x - s.x), far = Math.max(1.6, Math.min(4.2, Math.hypot(h.x - s.x, h.z - s.z) - 1.5)), k = easeIO(clamp((Q.b - 0.8) / 2.6, 0, 1)); q.up = damp(q.up, 0.05, 3, dt); if (Q.a === undefined) Q.a = a; q.a = lerpAngle(q.a, Q.a, Math.min(1, dt * 4)); q.x = s.x + Math.cos(Q.a) * (far - 0.75) * k; q.z = s.z + Math.sin(Q.a) * (far - 0.75) * k; q.v = k > 0 && k < 1 ? 1.4 : 0; q.nodTo = k > 0 && k < 1 ? 0.55 : Q.b > 4 && Q.b < 6 ? 0.95 : 0; q.nodT = 0.2;
  const K2 = GREEN.key2; K2.position.set(Math.cos(Q.a) * far * k, mix(0.95, 0.5, k), Math.sin(Q.a) * far * k); K2.scale.setScalar(mix(2.1, 1.3, k)); if (Q.b > 3.6 && !Q.said) { Q.said = 1; remark(GREEN_SAYS.V43, GREEN_SAYS.breathe); burst((s.x + Math.cos(Q.a) * far) * PX, (s.z + Math.sin(Q.a) * far) * PX, KEY_COLORS[1], 26, 1); }
  if (Q.b > 6 && !remarksBusy() && greenFree() && G.player.depth < 0.3) { Q.part = 'still'; stayFilm(); }
}

// ---------- The one who stays ----------

function stayFilm() { // ten seconds without a word and without music
  const s = greenSpot('queen'), q = GREEN.queen, m = GREEN.moss, h = greenHero(), y = hillAt(s.x, s.z), a = Math.atan2(h.z - q.z, h.x - q.x), side = { x: -Math.sin(a), z: Math.cos(a) }, out = { x: Math.cos(a), z: Math.sin(a) }, back = filmClears([[q.x, q.z, 13]]), F = {}; GREEN.key2.visible = false; scoreHush(16); Voice.hush && Voice.hush();
  const from = { x: h.x + out.x * 4 + side.x * 4.6, z: h.z + out.z * 4 + side.z * 4.6 }, to = { x: q.x + side.x * 2.3 - out.x * 0.5, z: q.z + side.z * 2.3 - out.z * 0.5 }, rest = Math.atan2(out.z, out.x) + 0.5; Object.assign(m, { x: from.x, z: from.z, fall: 0, lean: 0, low: 0, sit: 0, ear: null, look: null, clip: null, a: Math.atan2(to.z - from.z, to.x - from.x) }); lineLeave(m);
  const pals = [GREEN.cub, GREEN.spores[0], GREEN.lizards[0], GREEN.drones[0]].map((b, i) => { const c = greenClear(h.x + out.x * (0.6 + (i % 2) * 0.7) + side.x * (-2.3 + i * 0.95 + (i > 1 ? 1.3 : 0)), h.z + out.z * (0.6 + (i % 2) * 0.7) + side.z * (-2.3 + i * 0.95 + (i > 1 ? 1.3 : 0)), 0.2); Object.assign(b, { x: c.x, z: c.z, v: 0, act: 'stand', sit: 0, low: 0, up: 0, nodTo: 0, look: null, tilt: 0, drum: false, busy: false, a: Math.atan2(q.z - c.z, q.x - c.x) }); return b; }); linePosts(null); q.look = null; q.nodTo = 0; q.a = a;
  const T = 5.4, walk = dt => { F.t = (F.t || 0) + dt; const k = clamp(F.t / T, 0, 1), e = easeIO(k); const x = mix(from.x, to.x, e), z = mix(from.z, to.z, e); m.v = Math.hypot(x - m.x, z - m.z) / Math.max(dt, 0.001); m.x = x; m.z = z; m.act = m.v > 0.1 ? 'walk' : 'stand'; if (k > 0.86) m.a = lerpAngle(m.a, rest, Math.min(1, dt * 1.6)); for (const b of pals) b.look = m; q.look = m; }, lie = dt => { F.t += dt; m.v = 0; m.a = lerpAngle(m.a, rest, Math.min(1, dt * 1.6)); m.rest = 1; m.sit = damp(m.sit, 1, 2, dt); if (F.t < T + 2.7) mossClip(m, 'liedown', true); q.a = lerpAngle(q.a, rest, Math.min(1, dt * 1.4)); q.tilt = damp(q.tilt || 0, F.t > T + 1.6 ? -0.3 : 0, 2, dt); if (F.t > T + 1.6) { q.x = damp(q.x, to.x - side.x * 1.95, 1.5, dt); q.z = damp(q.z, to.z - side.z * 1.95, 1.5, dt); } q.look = null; };
  playCine([
    { dur: 5.0, fov: 46, tick: (t, dt) => walk(dt), at: (t, pos, look) => { const k = easeIO(t); pos.set(h.x + out.x * (4.6 - k * 0.6) - side.x * 2.6, y + 1.7, h.z + out.z * (4.6 - k * 0.6) - side.z * 2.6); look.set(mix(m.x, q.x, 0.45), y + 1.3, mix(m.z, q.z, 0.45)); } },
    { dur: 4.4, fov: 40, tick: (t, dt) => { if (F.t < T) walk(dt); else lie(dt); }, at: (t, pos, look) => { const k = t; pos.set(q.x + out.x * (5.4 - k * 0.5) - side.x * (2.6 - k * 0.5), y + 1.25, q.z + out.z * (5.4 - k * 0.5) - side.z * (2.6 - k * 0.5)); look.set(mix(q.x, m.x, 0.6), y + 1.0, mix(q.z, m.z, 0.6)); } },
    { dur: 4.0, fov: 34, start: () => { m.look = h; mossClip(m, 'lookback', true); }, tick: (t, dt) => { lie(dt); }, at: (t, pos, look) => { const f = mossWorld(m, 0, 2); pos.set(mix(h.x, f.x, 0.42), y + 1.5, mix(h.z, f.z, 0.42)); look.set(f.x, y + 1.55, f.z); } },
    { dur: 2.4, fov: 44, start: () => { m.look = null; mossClip(m, 'rest'); }, tick: (t, dt) => { lie(dt); pals.forEach((b, i) => { b.sit = damp(b.sit, t > 0.08 + i * 0.17 ? 1 : 0, 5, dt); b.look = m; }); }, at: (t, pos, look) => { pos.set(h.x - out.x * 5.2 + side.x * 1.2, y + 1.9, h.z - out.z * 5.2 + side.z * 1.2); look.set(h.x + out.x * 0.5, y + 0.8, h.z + out.z * 0.5); } },
    { dur: 5.6, fov: 46, start: () => { filmSay(...GREEN_SAYS.V44); }, tick: (t, dt) => lie(dt), at: (t, pos, look) => { const k = easeIO(t); pos.set(h.x + out.x * (5 + k * 1.5) + side.x * 1.4, y + 2.1 + k * 1.1, h.z + out.z * (5 + k * 1.5) + side.z * 1.4); look.set(q.x, y + 1.1, q.z); } },
  ], () => { back(); stayEnd(to, rest); }, { hold: true, rare: true });
}
function stayEnd(to, rest) {
  const m = GREEN.moss, q = GREEN.queen, s = greenSpot('queen'); Object.assign(m, { x: to ? to.x : s.x - 1.4, z: to ? to.z : s.z - 2.6, a: rest ?? 0.2, v: 0, sit: 1, rest: 1, clip: null, act: 'sit', look: null, nodTo: 0, fall: 0, ear: null }); Object.assign(q, { size: QUEEN.small, grey: 0, up: 0, shine: 0, v: 0, tilt: 0, nodTo: 0, look: null }); GREEN.potRoot.visible = false; GREEN.vine.visible = false; GREEN.seat.visible = false; drumStop(true); GREEN.Q = null; lookFx.bare.painted = 0;
  LINE.list.length = 0; for (const [b, size] of [[GREEN.spores[0], 0.4], [GREEN.cub, 0.55], [GREEN.lizards[0], 1], [GREEN.drones[0], 1.2]]) { b.busy = false; b.drum = false; b.up = 0; b.tilt = 0; b.grey = 0; b.y = 0; lineJoin(b, size); } for (const b of GREEN.drones) b.busy = false; const f = greenSpot('fire'); GREEN.drums.slice(0, 3).forEach((d, i) => { const a = [Math.PI * 0.72, Math.PI * 1.02, Math.PI * 0.86][i]; d.position.set(f.x + Math.cos(a) * 1.55, 0, f.z + Math.sin(a) * 1.55); });
  if (GREEN.stageDrum) GREEN.stageDrum.visible = false; linePosts(null); LINE.gap = GREEN_GAP; GREEN.gapT = 0; R.cam.ready = false; chapterMark('v_queen'); if (to) remark(GREEN_SAYS.second);
}
// Afterwards they are always here, and the big one likes to be scratched.
function afterQueen(dt) {
  const m = GREEN.moss, q = GREEN.queen, h = greenHero(), A = GREEN.A || (GREEN.A = { k: 0 }); if (G.cine) return; const d = Math.hypot(h.x - m.x, h.z - m.z), away = Math.atan2(q.z - m.z, q.x - m.x); q.tilt = -0.12; q.look = d < 9 ? h : null; m.look = d < 9 && !A.k ? h : null; m.sit = damp(m.sit, 1, 2, dt); m.v = q.v = 0; A.k = Math.max(0, A.k - dt * 0.3); m.thump = Math.min(1, A.k); m.glad = m.thump;
  if (d < 4.2 && greenFree() && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'scratch it', use: () => { R.heroShrug = 1; A.k = Math.min(1.4, A.k + 0.4); hiss(0.14, 0.2, 'bandpass', 2400, 900, 0, 0, 2); if (A.k > 1) { gfVoice(m, 'glad'); burst(m.x * PX, m.z * PX, '#c8f08a', 14, 2); } } };
}
function stepGreenEnd(dt) { if (G.cine) return; stepPot(dt); stepQueen(dt); }

function viewGreenEnd(dt) {
  const Q = GREEN.Q, s = greenSpot('queen'); R.camBack = damp(R.camBack || 0, Q && (Q.part === 'pour' || Q.part === 'pull' && Q.rope) ? 3.4 : 0, 1.6, dt); if (chapterHas('v_queen')) { lookFx.bare.k = 0; GRASS.uniforms.uBare.value.w = 0; return; }
  Object.assign(lookFx.bare, { x: s.x, z: s.z, r: GROVE.r, k: 1, painted: Q && Q.painted || 0 }); if (Q && Q.painted >= GROVE.r + 3.9) lookFx.bare.k = 0; { const b = lookFx.bare, u = GRASS.uniforms; u.uBare.value.set(b.x, b.z, b.r, b.k); u.uPainted.value = b.painted; } // the grass comes back with the colour
  if (Q && Q.ring && dt > 0) { if (!GREEN.ringMesh || GREEN.ringMesh.parent !== R.world) { const m = GREEN.ringMesh = new THREE.Mesh(track(new THREE.RingGeometry(0.93, 1, 64, 1)), track(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; R.world.add(m); } const m = GREEN.ringMesh; m.visible = true; m.position.set(s.x, 0.22, s.z); m.scale.setScalar(Q.ring); m.material.opacity = 0.75 * clamp(1.2 - Q.ring / 13, 0, 1); } else if (GREEN.ringMesh) GREEN.ringMesh.visible = false;
}

Object.assign(OWN_STEPS, {
  v_pot: { at: () => at2(greenSpot('pot'), 'The pot'), hint: () => 'Your friends will follow you to the pot', skip() { if (G.cine) return; const p = greenSpot('pot'); if (greenCount() < 5) for (const id of greenPals) if (!chapterHas(id)) OWN_STEPS[id].skip(); linePosts(null); potInk(5); chapterMark('v_pot'); if (Math.hypot(greenHero().x - p.x, greenHero().z - p.z) > 40) captainStand(p.x * PX, p.z * PX, 4 * PX); } },
  v_queen: { at: () => { const Q = GREEN.Q, s = greenSpot('queen'); if (Q && Q.part === 'drum' && !DRUM.on && !Q.slowed) return at2(Q.drumAt, 'Your drum'); if (Q && Q.part === 'pull' && Q.rope) return { x: GREEN.vine.position.x * PX, y: GREEN.vine.position.z * PX, label: 'The vine' }; return Q && ['chase', 'pour', 'bow'].includes(Q.part) ? null : at2(s, 'The Queen'); },
    hint: () => { const Q = GREEN.Q || {}; return Q.part === 'chase' ? `${K('x')} · whistle!` : Q.part === 'drum' ? 'Drum with them, slowly' : Q.part === 'pull' ? 'Pull the vine' : Q.part === 'pour' ? 'Look around you' : 'Go with your friends'; },
    skip() { // the pour is always seen
      const Q = GREEN.Q || (GREEN.Q = { part: 'wait', t: 0, breath: 9 }), s = greenSpot('queen'), h = greenHero(); if (Q.part === 'pour') { Q.p = Math.max(Q.p, 13); return; } if (Q.part === 'bow') { Q.b = Math.max(Q.b, 6); KN.say.length = 0; return; } if (Q.part === 'still') return;
      drumStop(true); if (Math.hypot(h.x - s.x, h.z - s.z) > 16) { const c = greenClear(s.x - 8, s.z - 4, 0.5); G.player.x = c.x * PX; G.player.y = c.z * PX; G.player.angle = R.cam.yaw = Math.atan2(s.z - c.z, s.x - c.x); R.cam.ready = false; } if (!Q.stage) greenStage(); KN.say.length = 0; Object.assign(Q, { part: 'pour', t: 0, p: 0, ring: 0, lizards: 1, moss: 1, run: 0 }); GREEN.potRoot.position.set(s.x, 0, s.z); GREEN.pot.position.y = 5.7; GREEN.potAt = { x: s.x, y: 5.7, z: s.z }; } },
});
