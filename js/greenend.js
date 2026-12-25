// The end of Verdant: the pot with the five colours, the Queen who is being eaten by the ink, the one fight, and the morning after it.
//   part 1 'chase'  whistle: the panther runs, and the dark looks at him     part 2 'drum'  the slow rhythm, until her heart is slow
//   part 3 'pull'   the hive holds the pot over her: pull the vine           'pour'   she takes the five colours, and only she
//   'tear'  the ink leaves her in one piece and runs to the middle            'fight'  js/blight.js      'wave'  colour, over the whole world
//   'bow'   the shining stone, and then ten seconds without a word

const QUEEN = { big: 2.5, head: 9.6 }; // how big she is, and how far in front of her place her head lies (metres)
Object.assign(GREEN_SAYS, {
  V35: ['nalu', 'Five colours. Nobody has carried all five since my grandmother, and she had help.'],
  V36: ['aria', 'They are going in ahead of you. Stay inside their light.', () => !!GREEN.Q && GREEN.Q.part === 'wait'],
  V37: ['aria', 'The colour stops here. This is what is left when it has eaten. Scratches.', () => !chapterHas('v_queen') && nearGreen('queen', GREEN.bareR + 14)],
  V38: ['nalu', 'Whistle! The panther is fastest. Keep the dark looking at him.', () => !!GREEN.Q && GREEN.Q.part === 'chase' && !GREEN.Q.run && !GREEN.Q.after],
  V39: ['nalu', 'Now the drums. The slow one. Slow her heart.', () => !!GREEN.Q && GREEN.Q.part === 'drum' && !GREEN.Q.slowed],
  V40: ['nalu', 'The rope, Cloud-walker! Pull!'],
  V41: ['aria', 'It is coming out of her. Stand up. The vine has let go.'],
  V57: ['aria', 'Turn round. Look at it go.'],
  V58: ['nalu', 'She is standing. I have never seen her stand.'],
  V43: ['aria', 'She was lying on it. All this time she kept it from the ink.', () => !chapterHas('v_queen')],
  breathe: ['nalu', 'Take the stone, Cloud-walker. It fell from the sky. Nothing near it could finish. Not a storm. Not a dying.', () => !chapterHas('v_queen')],
  second: ['aria', 'The second key. This is the year I fell from the sky. She has lain on it since that night. I never looked down.', () => chapterHas('v_queen')],
  V44: ['nalu', 'It is not leaving you. It is staying with her. That is a different thing.'],
});
const greenPair = () => [[GREEN.cub, GUARD.cub], [GREEN.lizards[0], GUARD.lizard], [GREEN.drones[0], GUARD.drone], [GREEN.spores[0], GUARD.spore], [GREEN.moss, GUARD.moss]];

// ---------- The pot ----------

function greenPotBuild() {
  const p = greenSpot('pot'), g = new THREE.Group(), clay = mat('#2b2724', { rough: 0.42, metal: 0.35 }), dark = mat('#6b5333', { rough: 0.5, metal: 0.5 }), stone = mat('#4b4d47', { rough: 0.95 }), pot = GREEN.pot = new THREE.Group();
  mesh(geo('gf-pot', () => new THREE.LatheGeometry([[0.05, 0], [0.42, 0.04], [0.66, 0.3], [0.7, 0.58], [0.56, 0.86], [0.5, 0.94], [0.6, 1.04], [0.53, 1.04], [0.44, 0.93], [0.5, 0.84]].map(q => new THREE.Vector2(...q)), 30)), clay, 0, 0, 0, pot); for (const [r, y] of [[0.695, 0.44], [0.705, 0.52]]) { const t = mesh(geo('gf-band' + r, () => new THREE.TorusGeometry(r, 0.022, 6, 34)), dark, 0, y, 0, pot); t.rotation.x = Math.PI / 2; }
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); GREEN.potInk = { c, x, tex: new THREE.CanvasTexture(c), n: 0 }; potInk(chapterHas('v_pot') ? 5 : 0); const m = GREEN.potTop = mesh(new THREE.CircleGeometry(0.5, 28), track(new THREE.MeshStandardMaterial({ map: GREEN.potInk.tex, roughness: 0.12 })), 0, 0.82, 0, pot); m.rotation.x = -Math.PI / 2; pot.position.y = 0.3; g.add(pot); { const e = mesh(new THREE.CircleGeometry(0.62, 18), track(new THREE.MeshBasicMaterial({ color: '#ff6a1e' })), 0, 0.03, 0, g); e.rotation.x = -Math.PI / 2; track(e.geometry); GREEN.embers = e; glow('#ff7a2a', 2.2, 0, 0.25, 0, g, 0.5); } g.scale.setScalar(1.3);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4, s = mesh(geo('gf-stone3', () => lumpy(0.3, 0.12, 6, 2)), stone, Math.cos(a) * 0.5, 0.14, Math.sin(a) * 0.5, g); s.rotation.y = i * 2; } track(GREEN.potInk.tex); track(m.geometry); greenProp(g, p.x, p.z); GREEN.potRoot = g; g.visible = !chapterHas('v_queen');
  addCollider({ x: p.x * PX, y: p.z * PX, r: 0.75 * PX });
}
function potInk(n) { // n colours are in: they lie beside each other, and with the fifth they begin to turn
  const { x, tex } = GREEN.potInk; GREEN.potInk.n = n; x.fillStyle = '#0c1014'; x.fillRect(0, 0, 128, 128); const C = BLOBS.map(b => b[1]); for (let i = 0; i < n; i++) for (let k = 0; k < 26; k++) { const a = i / 5 * TAU + k * 0.12, r = 8 + k * 2.1; x.globalAlpha = 0.5; x.fillStyle = C[i]; x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 13, 0, TAU); x.fill(); } x.globalAlpha = 1; tex.needsUpdate = true;
}
const greenReady = () => greenCount() === 5 && !chapterHas('v_pot');
function stepPot(dt) {
  const p = greenSpot('pot'), h = greenHero(), d = Math.hypot(p.x - h.x, p.z - h.z), Q = GREEN.Pt || (GREEN.Pt = { t: 0 }); if (!greenReady()) return; if (Q.world !== R.world) { Q.world = R.world; Q.t = 0; Q.on = false; }
  if (!Q.on) { if (d < 5 && greenFree() && !G.player.over) { Q.on = true; Q.t = 0; const all = LINE.list.map(q => q.body); linePosts(all.map((b, i) => { const a = 0.7 + i * 0.78, r = b.kind === 'moss' ? 12.5 : 5.2, c = greenClear(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 0.2); return { x: c.x, z: c.z, a: a + Math.PI }; })); } return; }
  Q.t += dt; if ((linePosted() && Q.t > 0.8 || Q.t > 6) && greenFree() && !remarksBusy()) { Q.on = false; LINE.list.forEach((q, i) => { const s = LINE.posts && LINE.posts.spots[i]; if (s && Math.hypot(q.body.x - s.x, q.body.z - s.z) > 1) { q.body.x = s.x; q.body.z = s.z; } }); potFilm(); }
}
function potFilm() {
  const P = greenSpot('pot'), y = hillAt(P.x, P.z), back = filmClears([[P.x, P.z, 8]]), F = { t: 0, i: -1 }, pairs = greenPair(), act = { cub: 'paw', lizard: 'cheer', drone: 'honey', spore: 'sneeze', moss: 'corner' }, home = pairs.map(([b]) => ({ x: b.x, z: b.z, a: Math.atan2(P.z - b.z, P.x - b.x) })), a0 = Math.atan2(G.player.y / PX - P.z, G.player.x / PX - P.x);
  const drop = (b, c) => { // the colour flies in
    for (let k = 0; k < 16; k++) { const s = Math.random() * 0.4; R.particles.push({ x: b.x + (P.x - b.x) * s, y: 1.1 + Math.random() * 0.5, z: b.z + (P.z - b.z) * s, vx: (P.x - b.x) * 1.5 + rand(-0.4, 0.4), vy: rand(2, 3.4), vz: (P.z - b.z) * 1.5 + rand(-0.4, 0.4), life: 0.62, max: 0.62, size: rand(0.08, 0.17), color: new THREE.Color(c), grav: 9 }); }
  };
  const shot = (i, [b, c]) => ({ dur: b.kind === 'moss' ? 3.4 : 2.5, fov: 42, start: () => { F.i = i; F.did = false; F.t = 0; }, // it comes to the pot, lowers its head, and gives what it has
    tick: (t, dt) => { F.t += dt; for (const [q] of pairs) { q.v = 0; if (q !== b) q.act = 'stand'; } const big = b.kind === 'moss', h = home[i], near = big ? 1.4 : 1.0, go = clamp(F.t / 0.9, 0, 1), d = Math.hypot(P.x - h.x, P.z - h.z), s = Math.max(0, d - near - (big ? 5.6 : 0.6)) * easeIO(go); b.x = h.x + Math.cos(h.a) * s; b.z = h.z + Math.sin(h.a) * s; b.a = h.a; b.v = go < 1 && s > 0.05 ? 1.3 : 0; if (F.t > 0.8) { b.nodTo = big ? 0.9 : 0.75; b.nodT = 0.4; } if (b === GREEN.cub) mossClip(b, F.t > 0.75 && F.t < 3.4 && i === F.i ? 'offer' : null, true); if (b.kind === 'spore') b.shown = 1; if (b.kind === 'drone') b.up = damp(b.up, -0.2, 3, dt);
      if (!F.did && F.t > 1.25) { F.did = true; drop(b, c); gfVoice(b, 'glad'); setTimeout(() => { if (GREEN.world !== R.world) return; potInk(i + 1); bell([110, 131, 147, 165, 220][i], 0.7); burst(P.x * PX, P.z * PX, c, 18, 1.3); }, 460); } },
    at: (t, pos, look) => { const h = home[i], big = b.kind === 'moss', a = h.a + Math.PI, s = i % 2 ? 1 : -1, r = big ? 12 : 4.2, k = easeIO(t); pos.set(P.x + Math.cos(a + s * (1.9 - k * 0.2)) * r, y + (big ? 1.3 : 1.0) + k * 0.1, P.z + Math.sin(a + s * (1.9 - k * 0.2)) * r); overGround(pos); look.set(mix(P.x, b.x, 0.4), y + (big ? 3.4 : 1.3), mix(P.z, b.z, 0.4)); } });
  playCine([...pairs.map((q, i) => shot(i, q)), { dur: 6.6, fov: 42, start: () => { filmSay(...GREEN_SAYS.V35); F.t = 0; stormBolt(0.6); }, tick: (t, dt) => { F.t += dt; GREEN.potTop.rotation.z += dt * (1 + F.t * 2); if (dt && Math.random() < 0.5) puff((P.x + rand(-0.3, 0.3)) * PX, (P.z + rand(-0.3, 0.3)) * PX, BLOBS[Math.floor(Math.random() * 5)][1], 1.4); },
    at: (t, pos, look) => { const k = easeIO(t), a = a0 + 0.5 - k * 0.5; pos.set(P.x + Math.cos(a) * (2.0 + k * 3.6), y + 3.1 - k * 0.5, P.z + Math.sin(a) * (2.0 + k * 3.6)); look.set(P.x, y + 1.05, P.z); } }],
  () => { back(); potInk(5); pairs.forEach(([b], i) => { Object.assign(b, { x: home[i].x, z: home[i].z, v: 0, nodTo: 0, clip: null, up: b.kind === 'drone' ? 0 : b.up }); }); linePosts(null); R.cam.ready = false; R.cam.yaw = G.player.angle = Math.atan2(P.z - G.player.y / PX, P.x - G.player.x / PX); chapterMark('v_pot'); }, { hold: true, rare: true });
}

// ---------- The Queen ----------

function queenProps() { // the shining stone under her, and the vines the pot hangs on
  const q = greenSpot('queen'), g = GREEN.seat = new THREE.Group(), k = GREEN.key2 = makeStarKey(KEY_COLORS[1]); k.scale.setScalar(2.1); k.position.y = 0.95; k.visible = false; g.add(k); greenProp(g, q.x, q.z);
  const v = GREEN.vine = new THREE.Group(), leaf = mat('#3a5a2a', { rough: 0.9 }); mesh(geo('gf-vine', () => { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0.12, -1.6, 0.05], [-0.1, -3.2, 0], [0.06, -4.8, 0.04]].map(p => new THREE.Vector3(...p))); return new THREE.TubeGeometry(c, 26, 0.045, 7); }), leaf, 0, 0, 0, v); for (let i = 0; i < 9; i++) { const l = mesh(geo('gf-vleaf', () => { const b = new THREE.SphereGeometry(1, 8, 5); b.scale(0.05, 0.016, 0.13); b.translate(0, 0, 0.13); return b; }), leaf, 0, -0.5 - i * 0.48, 0, v); l.rotation.y = i * 2.4; } v.visible = false; greenProp(v, q.x, q.z);
}
const queenFace = () => { const s = greenSpot('queen'), c = greenSpot('heart'), a = Math.atan2(c.z - s.z, c.x - s.x); return { a, x: s.x + Math.cos(a) * QUEEN.head, z: s.z + Math.sin(a) * QUEEN.head }; }; // where her head lies
const mossRest = () => { const s = greenSpot('queen'), f = queenFace(); return { x: s.x + Math.cos(f.a + 0.62) * 13.5, z: s.z + Math.sin(f.a + 0.62) * 13.5, a: f.a + 0.35 }; }; // where the one lies who stays
function stepQueen(dt) {
  const q = GREEN.queen, done = chapterHas('v_queen'), s = greenSpot('queen'), c = greenSpot('heart'), h = greenHero(), d = Math.hypot(h.x - c.x, h.z - c.z); if (!GREEN.seat || !GREEN.seat.userData.far || GREEN.seat.userData.far.parent !== R.world) queenProps(); /* a prop hangs in its own frame, not in the world itself */ if (done) { q.on = true; GREEN.seat.visible = false; afterQueen(dt); return; }
  const Q = GREEN.Q || (GREEN.Q = { part: 'wait', t: 0, breath: 3, slow: 1 }); GREEN.key2.rotation.y = GREEN.t * 0.5; Q.t += dt; q.v = 0; if (!Q.free) q.look = d < 26 ? h : null;
  const black = Math.hypot(h.x - c.x, h.z - c.z) < GREEN.bareR - 1; if (black && !G.kart && (Q.thin = (Q.thin || 0) + dt) > 0.5) greenSay('V37'); const brave = chapterHas('v_pot');
  q.on = !!Q.seen || Q.part !== 'wait'; // nobody sees her before she has looked at him
  // She breathes, and with every breath the black reaches out.
  if (!['tear', 'fight', 'wave', 'bow', 'still'].includes(Q.part)) { if ((Q.breath -= dt) < 0) { Q.breath = 6.5 * Q.slow; Q.puff = 1; if (d < 34) { if (!green11('queenBreath', clamp(1.2 - d / 34, 0, 1), gfPan(q))) gfS(() => { const k = clamp(1.2 - d / 34, 0, 1); hiss(3.2, 0.34 * k, 'lowpass', 420, 90, 0, gfPan(q), 0.6); voice('sine', 58, 39, 2.8, 0.26 * k, 0, gfPan(q), 0.7); }); } } } Q.puff = Math.max(0, (Q.puff || 0) - dt / 2.6);
  if (!brave) return;
  if (Q.part === 'wait') { if (d < 24 && !Q.seen && greenFree()) { eyeFilm(); return; } if (d < 13.5 && greenFree() && Q.seen && !G.cine) { Q.part = 'chase'; Q.t = 0; Q.lizards = 1; Q.moss = 1; if (!Q.stage) greenStage(); remark(GREEN_SAYS.V38); } return; }
  if (Q.part === 'chase') { // the panther runs before her, and the black turns after him
    if (Q.run) { Q.run += dt; const b = GREEN.cub, a = Q.a0 + Q.run * 1.25, r = 9.5, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; b.on = true; b.busy = true; gfWalk(b, x, z, 12.5, dt, 14); q.look = b; Q.free = 1; if (Math.random() < dt * 9) puff(b.x * PX, b.z * PX, '#101218'); if (Q.run > 5.6) { Q.run = 0; Q.after = 0.01; gfVoice(b, 'glad'); } }
    else if (Q.after) { Q.after += dt; const st = Q.posts && Q.posts.cub; if (st) gfWalk(GREEN.cub, st.x, st.z, 5, dt); if (Q.after > 1.8) { Q.part = 'drum'; Q.t = 0; Q.free = 0; remark(GREEN_SAYS.V39); } }
    else if (Q.t > 13) { Q.t = 0; Voice.tell(...GREEN_SAYS.V38); } }
  else if (Q.part === 'drum') { // her heart is too fast; the drums slow it down
    const D = Q.drumAt; GREEN.lizards.forEach((b, i) => { const t = Q.stage[i]; if (Math.hypot(b.x - t.x, b.z - t.z) > 0.3) gfWalk(b, t.x, t.z, 4.6, dt); else { b.v = 0; b.act = 'stand'; gfTurn(b, Math.atan2(s.z - b.z, s.x - b.x), dt); b.drum = true; } });
    if (Q.slowed) { if ((Q.slowed += dt) > 2.4) { Q.part = 'pull'; Q.t = 0; Q.slow = 1.9; GREEN.drones.forEach(b => { b.busy = true; }); } }
    else if (!DRUM.on && greenFree() && Math.hypot(h.x - D.x, h.z - D.z) < 1.9 && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'drum', use: () => drumStart({ at: D, fire: s, who: GREEN.lizards, all: true, drums: [GREEN.drums[0], GREEN.drums[1], GREEN.stageDrum], lens: [4], fixed: [{ t: 0, low: true }, { t: 0.95, low: true }, { t: 1.9, low: false }, { t: 2.85, low: true }], win: DRUM_WINDOW[greenLevel()] + 0.05, done: () => { Q.slowed = 0.01; for (const b of GREEN.lizards) b.cheer = 1.4; } }) };
    if (!DRUM.on && !Q.slowed && Q.t > 16) { Q.t = 0; Voice.tell(...GREEN_SAYS.V39); } }
  else if (Q.part === 'pull') stepLift(dt, Q, q, s, h);
  else if (Q.part === 'pour') stepPour(dt, Q, q, s, h);
  else if (Q.part === 'wave') stepWave(dt, Q, q, s, h);
  else if (Q.part === 'bow') stepBow(dt, Q, q, s, h);
}
// Where everybody stands for the Queen: the guardians in a half circle behind you, the Drum Elders in a wider one, your drum in front of you.
function greenStage() {
  const Q = GREEN.Q, s = greenSpot('queen'), c = greenSpot('heart'), a0 = Q.side = Math.atan2(c.z - s.z, c.x - s.x), at = (a, r) => { const o = greenClear(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, 0.3); return { x: o.x, z: o.z, a: Math.atan2(s.z - o.z, s.x - o.x) }; };
  const spots = LINE.list.map((q, i) => (q.body.kind === 'moss' ? at(a0 - 0.62, 22) : at(a0 + [-0.36, -0.2, 0.2, 0.36][i % 4], 17.5))); Q.posts = {}; LINE.list.forEach((q, i) => { Q.posts[q.body.kind] = spots[i]; }); linePosts(spots, 'queen'); Q.stage = GREEN.lizards.map((_, i) => at(a0 + [0.5, 0.62, 0.76, -0.5, -0.64, -0.78][i], 13.4)); Q.drumAt = at(a0 + 0.02, 12.6);
  for (const b of GREEN.lizards) { lineLeave(b); b.sit = 0; if (Math.hypot(b.x - c.x, b.z - c.z) > 30) { const f = at(a0 + (b.home || 0) * 0.3, 24); b.x = f.x; b.z = f.z; } } GREEN.lizards.forEach((b, i) => { b.goal = Q.stage[i]; });
  const d = GREEN.stageDrum = gfDrumShape(0.42, 0.52, '#7a3a16'), w = { x: Q.drumAt.x + Math.cos(Q.drumAt.a) * 0.75, z: Q.drumAt.z + Math.sin(Q.drumAt.a) * 0.75 }; greenProp(d, w.x, w.z); GREEN.drums.push(d); [0, 1].forEach(i => { const b = Q.stage[i ? 3 : 0]; GREEN.drums[i].position.set(b.x + Math.cos(b.a) * 0.7, 0, b.z + Math.sin(b.a) * 0.7); });
}
const blightHint = () => (BLIGHT.act === 2 ? `Hold ${K('w')} to climb. Strike the threads.` : BLIGHT.act === 3 ? 'Walk from colour to colour. Stay in one while the heart beats.' : `${K('x')} calls a guardian. Strike a leg that is stuck in colour.`);
function greenWhistle() { // js/friends.js asks here first: true when the whistle was for this world
  const Q = GREEN.Q; if (G.planet.id !== 'verdant' || GREEN.world !== R.world) return false; whistleTune(true); FR.waveT = 0.7; for (const [i, q] of LINE.list.entries()) { q.body.nodTo = -0.4; q.body.nodT = 0.6; if (i < 2) setTimeout(() => { if (GREEN.world === R.world) gfVoice(q.body); }, 400 + i * 500); }
  if (Q && Q.part === 'chase' && !Q.run && !Q.after) { const c = greenSpot('heart'), b = GREEN.cub; Q.run = 0.01; Q.t = 0; Q.a0 = Math.atan2(b.z - c.z, b.x - c.x); gfVoice(b, 'glad'); lineLeave(b); return true; }
  if (LINE.list.length) for (const q of LINE.list) if (q.s === null) q.lost = 9; if (zapWith()) { BD.call = 2; mrrp(0.8); } if (kilnWith()) DG.call = 2; return true;
}
const POT_UP = 10.4; // how high the hive carries it: over her head
function stepLift(dt, Q, q, s, h) { // four of the hive fly in with the pot
  Q.lift = (Q.lift || 0) + dt; const P = greenSpot('pot'), T = queenFace(), k = easeIO(clamp((Q.lift - 1) / 5.2, 0, 1)), x = mix(P.x, T.x, k), z = mix(P.z, T.z, k), y = POT_UP * Math.min(1, k * 2.4) + Math.sin(Q.lift * 2) * 0.08; GREEN.potRoot.position.set(x, 0, z); GREEN.pot.position.y = 0.3 + y; GREEN.potAt = { x, y: 0.3 + y, z };
  GREEN.drones.forEach((b, i) => { if (i > 3) return; const a = i / 4 * TAU + 0.4, tx = x + Math.cos(a) * 1.3, tz = z + Math.sin(a) * 1.3; lineLeave(b); if (Q.lift < 1) { b.x = damp(b.x, tx, 5, dt); b.z = damp(b.z, tz, 5, dt); } else { b.x = tx; b.z = tz; } b.up = damp(b.up, y + 0.6, 6, dt); b.a = a + Math.PI; b.v = 2; b.act = 'walk'; }); q.look = { x, z };
  const vx = T.x + Math.cos(T.a) * 5.6, vz = T.z + Math.sin(T.a) * 5.6; GREEN.vine.visible = k > 0.96; GREEN.vine.position.set(vx, 5.9 + Math.sin(Q.lift * 1.5) * 0.05, vz); GREEN.vine.rotation.z = Math.sin(Q.lift * 1.1) * 0.05; if (k < 1) return; if (!Q.rope) { Q.rope = 1; Q.t = 0; Voice.tell(...GREEN_SAYS.V40); } if (Q.t > 14) { Q.t = 0; Voice.tell(...GREEN_SAYS.V40); }
  if (Math.hypot(h.x - vx, h.z - vz) < 2.1 && greenFree() && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'pull', use: () => { R.heroShrug = 1.1; sfx('dash'); pourFilm(); } };
}
// Five colours in one rope: what comes out of the pot. The top stays at the lip, the rope grows down, and at the end its top falls after it.
function pourShape() {
  const list = BLOBS.map(([, c], i) => { const pts = []; for (let j = 0; j <= 14; j++) { const v = j / 14, a = i / 5 * TAU + v * 7, r = 0.055 + v * 0.1; pts.push(new THREE.Vector3(Math.cos(a) * r, -v, Math.sin(a) * r)); } return dvTint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.075, 6), c, c); });
  const m = new THREE.Mesh(track(dvJoin(list)), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, emissive: '#ffffff', emissiveIntensity: 0.05 }))); m.castShadow = true; m.frustumCulled = false; return m;
}
function viewPour(t, P) {
  let m = GREEN.rope; if (t < 0.45 || t > 8.4) { if (m) m.visible = false; return; } if (!m || !m.userData.far || m.userData.far.parent !== R.world) { m = GREEN.rope = pourShape(); greenProp(m, P.x, P.z); } const top = P.y + 0.35, low = 3.0, a = clamp((t - 0.45) / 0.55, 0, 1), b = clamp((t - 7.3) / 0.8, 0, 1), y1 = mix(top, low, a * a), y0 = mix(top, low, b * b);
  m.visible = y0 - y1 > 0.05; m.position.set(P.x + 0.62 - 0.4 * b, y0, P.z); m.scale.set(1.3 + Math.sin(t * 9) * 0.1, Math.max(0.05, y0 - y1), 1.3 + Math.cos(t * 8) * 0.1); m.rotation.y = t * 4.2;
}
// The Queen's own colours: five parts of her, one after the other. The modelled Queen has a dial for each; the simple one only turns from grey.
function queenColour(q, k) { const b = q.body; q.grey = 1 - k; if (b && b.colour) for (let i = 0; i < 5; i++) b.colour(i, clamp(k * 5 - i, 0, 1)); }
// What is in the eye: far down a ring of embers that has not gone out, and in its wet skin the storm's light with somebody small standing before it, a light in his hand.
function eyeLight() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), rnd = seededRandom(17); x.translate(128, 128); x.lineCap = 'round';
  for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r0 = 46 + rnd() * 14, r1 = 62 + rnd() * 16, k = 0.10 + 0.34 * rnd() * (0.6 + 0.4 * Math.sin(a * 3 + 1)); x.strokeStyle = `rgba(255,${70 + Math.floor(rnd() * 70)},${10 + Math.floor(rnd() * 20)},${k})`; x.lineWidth = 1 + rnd() * 2.6; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.96); x.lineTo(Math.cos(a + 0.05) * r1, Math.sin(a + 0.05) * r1 * 0.96); x.stroke(); }
  const g = x.createRadialGradient(0, 0, 40, 0, 0, 92); g.addColorStop(0, 'rgba(255,80,16,0)'); g.addColorStop(0.45, 'rgba(255,84,18,0.20)'); g.addColorStop(1, 'rgba(255,60,10,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256);
  const o = document.createElement('canvas'); o.width = o.height = 256; const p = o.getContext('2d'); p.translate(128, 128); const w = p.createRadialGradient(-30, -34, 6, -30, -34, 62); w.addColorStop(0, 'rgba(172,192,200,0.50)'); w.addColorStop(0.6, 'rgba(120,142,152,0.22)'); w.addColorStop(1, 'rgba(90,110,120,0)'); p.fillStyle = w; p.fillRect(-128, -128, 256, 256); // the pale storm behind him, bent by the ball
  p.globalCompositeOperation = 'destination-out'; p.fillStyle = '#000'; p.beginPath(); p.ellipse(-30, 2, 60, 14, 0, 0, TAU); p.fill(); p.beginPath(); p.arc(-30, -47, 4.6, 0, TAU); p.fill(); p.beginPath(); p.moveTo(-36.5, -41); p.lineTo(-23.5, -41); p.lineTo(-25.5, -20); p.lineTo(-24.5, 2); p.lineTo(-29, 2); p.lineTo(-30, -16); p.lineTo(-31.5, 2); p.lineTo(-36, 2); p.lineTo(-34.5, -20); p.closePath(); p.fill(); p.lineWidth = 3.4; p.beginPath(); p.moveTo(-24.5, -38); p.lineTo(-15, -33); p.stroke();
  p.globalCompositeOperation = 'source-over'; const l = p.createRadialGradient(-13.5, -35, 0, -13.5, -35, 13); l.addColorStop(0, 'rgba(255,244,214,1)'); l.addColorStop(0.22, 'rgba(255,214,140,0.75)'); l.addColorStop(1, 'rgba(255,170,80,0)'); p.fillStyle = l; p.fillRect(-40, -62, 54, 54); x.drawImage(o, -128, -128);
  x.globalCompositeOperation = 'destination-in'; const e = x.createRadialGradient(0, 0, 96, 0, 0, 124); e.addColorStop(0, '#fff'); e.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = e; x.fillRect(-128, -128, 256, 256);
  const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); b.scale.setScalar(0.33); b.renderOrder = 7; R.scene.add(b); return b;
}
// The first time: nothing but an eye in the dark, and rain that runs over bone. It opens, and it finds you.
function eyeFilm() {
  const Q = GREEN.Q, s = greenSpot('queen'), q = GREEN.queen, y = hillAt(s.x, s.z), f = queenFace(), out = { x: Math.cos(f.a), z: Math.sin(f.a) }, side = { x: -out.z, z: out.x }, back = filmClears([[s.x, s.z, 15]]), E = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3(out.x * 0.62 - side.x * 0.78, 0, out.z * 0.62 - side.z * 0.78), aim = dt => { const B = q.body && q.body.Q; if (!B) return; B.point('nose', N); let nx = N.x - E.x, nz = N.z - E.z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const s1 = side.x * -nz + side.z * nx > 0 ? -1 : 1, wx = nx * 0.62 - nz * s1 * 0.78, wz = nz * 0.62 + nx * s1 * 0.78, m = 1 - Math.exp(-dt * 2.6); D.x += (wx - D.x) * m; D.z += (wz - D.z) * m; }, eye = () => { const B = q.body && q.body.Q; if (B) B.point('eye_l', E); else E.set(f.x, y + 4, f.z); return E; };
  for (const b of GREEN.lizards) b.away = 1; Q.seen = 1; q.on = true; q.look = null; scoreHush(9); greenSay('V36'); greenStage(); for (const { body: b } of LINE.list) { const t = Q.posts[b.kind]; if (t) Object.assign(b, { x: t.x, z: t.z, a: t.a, v: 0, act: 'stand' }); } GREEN.lizards.forEach((b, i) => { const t = Q.stage[i]; Object.assign(b, { x: t.x, z: t.z, a: t.a, v: 0, act: 'stand', away: 0 }); }); // they have gone in ahead of you
  const ball = eyeLight(); GREEN.eyeDark = 1;
  playCine([
    { dur: 6.6, fov: 13, start: () => { green11('heart', 0.9); }, tick: (t, dt) => { const e = eye(); aim(dt || 0.016); { const c = R.camera.position, l = Math.max(0.1, c.distanceTo(e)); ball.position.set(e.x + (c.x - e.x) / l * 0.21, e.y + (c.y - e.y) / l * 0.21, e.z + (c.z - e.z) / l * 0.21); } ball.material.opacity = (0.35 + 0.65 * smooth01(clamp((t - 0.40) / 0.2, 0, 1))) * (0.86 + 0.14 * Math.sin(t * 21)); q.look = t > 0.45 ? greenHero() : null; if (t > 0.5 && !Q.eyed) { Q.eyed = 1; green11('queenBreath', 1); gfS(() => { hiss(3.4, 0.3, 'lowpass', 380, 90, 0, 0, 0.6); voice('sine', 52, 36, 3, 0.24, 0, 0, 0.7); }); stormBolt(0.55); } }, at: (t, pos, look) => { const e = eye(), k = easeIO(t), d = 3.9 + k * 1.1, sx = 2.6 - k * 0.5; const w = Math.hypot(d, sx) / (Math.hypot(D.x, D.z) || 1); pos.set(e.x + D.x * w, Math.max(y + 0.6, e.y - 0.3), e.z + D.z * w); look.set(e.x, e.y + 0.03, e.z); } },
    { dur: 4.6, fov: 46, start: () => { GREEN.eyeDark = 0; ball.visible = false; }, tick: () => { q.look = greenHero(); }, at: (t, pos, look) => { const h = greenHero(), k = easeIO(t), a = Math.atan2(s.z - h.z, s.x - h.x), c = Math.cos(a), n = Math.sin(a); pos.set(h.x - c * (4.6 + k * 2.2) - n * 1.5, hillAt(h.x, h.z) + 1.0 + k * 0.5, h.z - n * (4.6 + k * 2.2) + c * 1.5); overGround(pos, 0.4); look.set(mix(h.x, s.x, 0.7), y + 4.2 + k * 2.4, mix(h.z, s.z, 0.7)); } }, // and how much of her there is
  ], () => { back(); GREEN.eyeDark = 0; ball.removeFromParent(); ball.material.map.dispose(); ball.material.dispose(); R.cam.ready = false; }, { hold: true, rare: true });
}
// Then the pot over her, and the light behind her.
function pourFilm() {
  const Q = GREEN.Q, s = greenSpot('queen'), c = greenSpot('heart'), q = GREEN.queen, y = hillAt(s.x, s.z), f = queenFace(), out = { x: Math.cos(f.a), z: Math.sin(f.a) }, side = { x: -out.z, z: out.x }, back = filmClears([[s.x, s.z, 15], [c.x, c.z, 12]]), h = greenHero(), E = new THREE.Vector3(), eye = () => { const B = q.body && q.body.Q; if (B) B.point('eye_l', E); else E.set(f.x, y + 4, f.z); return E; };
  Object.assign(Q, { part: 'pour', t: 0, p: 0 }); scoreHush(3); q.look = h; { const c = G.clock % DAY_CYCLE.length; G.clock += ((233 - c) + DAY_CYCLE.length) % DAY_CYCLE.length; Q.clock = G.clock; } // what follows happens in the hour before the sun comes up
  playCine([
    { dur: 3.4, fov: 26, start: () => { q.look = greenHero(); green11('queenBreath', 0.8); }, tick: (t, dt) => { GREEN.queen.look = greenHero(); }, at: (t, pos, look) => { const e = eye(), k = easeIO(t); pos.set(e.x + out.x * (5.4 - k * 1.7) + side.x * 1.6, Math.max(y + 0.7, e.y - 0.7 + k * 0.3), e.z + out.z * (5.4 - k * 1.7) + side.z * 1.6); look.copy(e); } },
    { dur: 3.6, fov: 44, tick: (t, dt) => stepPour(dt, Q, q, s, h), at: (t, pos, look) => { const k = easeIO(t), P = GREEN.potAt || f; pos.set(P.x + out.x * 8.5 - side.x * (6.5 - k), y + 1.2 + k * 0.6, P.z + out.z * 8.5 - side.z * (6.5 - k)); overGround(pos, 0.5); look.set(mix(P.x, s.x, 0.2), y + mix(8.4, 5.2, k), mix(P.z, s.z, 0.2)); } },
    { dur: 6.4, fov: 52, tick: (t, dt) => stepPour(dt, Q, q, s, h), at: (t, pos, look) => { const k = easeIO(t), a = f.a - 0.5 + k * 0.34, r = 21 + k * 3; pos.set(s.x + Math.cos(a) * r, y + 1.7 + k * 1.2, s.z + Math.sin(a) * r); overGround(pos, 0.5); look.set(s.x + out.x * 2, y + 6.2, s.z + out.z * 2); } },
  ], () => { back(); R.cam.ready = false; Q.p = Math.max(Q.p, 8.3); }, { hold: true, rare: true });
}
function stepPour(dt, Q, q, s, h) { // she drinks it, and for the first time you see what she is
  Q.p += dt; const t = Q.p, k = clamp(t / 1.1, 0, 1), P = GREEN.potAt || Object.assign({ y: POT_UP }, queenFace()); GREEN.pot.rotation.z = easeIO(k) * 2.25; GREEN.vine.position.y = 5.9 - easeIO(clamp(t / 0.5, 0, 1)) * 0.5; if (t > 1.6) GREEN.vine.visible = false; viewPour(t, P); queenColour(q, clamp((t - 1.4) / 6, 0, 1));
  if (t > 1 && t < 7.6) for (let i = 0; i < 4; i++) { const c = BLOBS[Math.floor(Math.random() * 5)][1], a = Math.random() * TAU; R.particles.push({ x: P.x + Math.cos(a) * 0.3, y: 3.1, z: P.z + Math.sin(a) * 0.3, vx: Math.cos(a) * rand(1, 3), vy: rand(0.5, 2.4), vz: Math.sin(a) * rand(1, 3), life: 0.9, max: 0.9, size: rand(0.08, 0.2), color: new THREE.Color(c), grav: 9 }); }
  if (t > 1.2 && !Q.hit) { Q.hit = 1; sfx('splash'); shakeCamera(4); gfVoice(q, 'glad'); gfS(() => [98, 147, 196, 247, 294].forEach((f, i) => { voice('triangle', f, f, 5, 0.07, i * 1.1, 0, 0.8); voice('sine', f * 2, f * 2, 4, 0.03, i * 1.1, 0, 1); })); }
  GREEN.drones.forEach((b, i) => { if (i < 4) b.up = damp(b.up, POT_UP - 0.6 + Math.sin(t * 2 + i) * 0.2, 2, dt); }); if (t > 8.2) GREEN.potRoot.visible = false; if (t > 9.4 && !G.cine && !remarksBusy() && greenFree()) { Q.part = 'tear'; Q.t = 0; tearFilm(); }
}
// The ink leaves her in one piece, and runs to the middle of the grove.
function tearFilm() {
  const Q = GREEN.Q, s = greenSpot('queen'), c = greenSpot('heart'), q = GREEN.queen, y = hillAt(c.x, c.z), f = queenFace(), out = { x: Math.cos(f.a), z: Math.sin(f.a) }, side = { x: -out.z, z: out.x }, back = filmClears([[s.x, s.z, 12], [c.x, c.z, 12]]), F = { t: 0 }, p = G.player; Voice.hush && Voice.hush(); scoreHush(5);
  const ink = (n, u) => { for (let i = 0; i < n; i++) { const k = Math.random() * u, w = rand(-1, 1) * (1.6 - k); R.particles.push({ x: mix(s.x, c.x, k) + side.x * w, y: Math.max(0.15, mix(3.6, 0.2, Math.min(1, k * 2.2)) + rand(-0.4, 0.4)), z: mix(s.z, c.z, k) + side.z * w, vx: out.x * rand(2, 7), vy: rand(-0.5, 1.4), vz: out.z * rand(2, 7), life: 0.9, max: 0.9, size: rand(0.25, 0.8), color: new THREE.Color('#050609'), grav: 7 }); } };
  playCine([
    { dur: 3.4, fov: 44, start: () => { stormBolt(1); queenPlay(q, 'torn', 'rest'); gfS(() => { hiss(5, 0.4, 'lowpass', 240, 60, 0, 0, 0.8); voice('sawtooth', 44, 31, 5, 0.2, 0, 0, 0.8); }); }, tick: (t, dt) => { F.t += dt; Q.puff = 1; ink(5, 0.25); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(s.x + out.x * (12 - k * 1.6) + side.x * 5, y + 1.3, s.z + out.z * (12 - k * 1.6) + side.z * 5); overGround(pos, 0.6); look.set(s.x, y + 4.4, s.z); } },
    { dur: 4.4, fov: 50, start: () => { filmSay(...GREEN_SAYS.V41); }, tick: (t, dt) => { F.t += dt; ink(8, 0.3 + t * 0.7); if (t > 0.5 && !F.free) { F.free = 1; greenChapter().bow = 0; burst(p.x, p.y, '#4f7a34', 10, 1.3); } }, at: (t, pos, look) => { const k = easeIO(t); pos.set(c.x + out.x * (8 + k) - side.x * 4, y + 2.6, c.z + out.z * (8 + k) - side.z * 4); overGround(pos); look.set(mix(s.x, c.x, 0.3 + k * 0.6), y + mix(2.6, 0.6, k), mix(s.z, c.z, 0.3 + k * 0.6)); } },
  ], () => { back(); R.cam.ready = false; greenFight(); }, { hold: true, rare: true });
}
function greenFight() {
  const Q = GREEN.Q, c = greenSpot('heart'); Q.part = 'fight'; Q.t = 0; queenColour(GREEN.queen, 1); GREEN.potRoot.visible = false; linePosts(null); lookFx.bare.painted = 0; for (const b of GREEN.lizards) b.drum = false;
  const done = at => { Q.part = 'wave'; Q.p = 0; Q.from = at && at.x !== undefined ? at : { x: c.x, z: c.z }; }; if (typeof blightStart === 'function') blightStart({ at: { x: c.x, z: c.z }, r: 17, side: Q.side, friends: { cub: GREEN.cub, lizards: GREEN.lizards, drones: GREEN.drones, spores: GREEN.spores, moss: GREEN.moss, queen: GREEN.queen }, done }); else done();
}
// The colour runs out over the whole world, and behind it it is morning.
const WAVE_R = 200;
// She rises: the lens sinks to the ground, goes back and looks up until all of her stands against the light. Nothing is written over it.
function wingsFilm() {
  const Q = GREEN.Q, q = GREEN.queen, s = greenSpot('queen'), c = greenSpot('heart'), f = queenFace(), out = { x: Math.cos(f.a), z: Math.sin(f.a) }, side = { x: -out.z, z: out.x }, far = 37, end = { x: s.x + out.x * far + side.x * 2.2, z: s.z + out.z * far + side.z * 2.2 }, back = filmClears([[s.x, s.z, 16], [c.x, c.z, 13], [mix(c.x, end.x, 0.6), mix(c.z, end.z, 0.6), 7], [end.x, end.z, 6]]), from = R.camera.position.clone(), y = hillAt(s.x, s.z), G0 = hillAt(end.x, end.z), h = greenHero(); G.player.angle = Math.atan2(s.z - h.z, s.x - h.x); let said = 0; GREEN.wings = 1; { const n = greenClear(h.x + side.x * 2.6 + out.x * 0.8, h.z + side.z * 2.6 + out.z * 0.8, 0.4); GREEN.naluAt = { x: n.x, z: n.z, a: Math.atan2(s.z - n.z, s.x - n.x) }; } /* she has come to stand beside you */
  const at = T => (t, pos, look) => { const w = T(t), k = easeIO(clamp(w / 5.4, 0, 1)), d = Math.max(0, w - 5.4) * 0.16; pos.set(mix(from.x, end.x, k) - out.x * d, mix(from.y, G0 + 0.75, easeIO(clamp(w / 3.4, 0, 1))), mix(from.z, end.z, k) - out.z * d); overGround(pos, 0.5); look.set(mix(s.x, s.x + out.x * 3, k), y + mix(5.5, 11.2, easeIO(clamp(w / 6, 0, 1))), mix(s.z, s.z + out.z * 3, k)); };
  playCine([{ dur: 10.6, fov: 52, tick: (t, dt) => stepWave(dt, Q, q, s, h), at: at(t => t * 10.6) }, { dur: 4.2, fov: 52, start: () => { said = 1; filmSay(...GREEN_SAYS.V58); }, tick: (t, dt) => stepWave(dt, Q, q, s, h), at: at(t => 10.6 + t * 4.2) }], () => { back(); GREEN.wings = 0; if (!said) Voice.tell(...GREEN_SAYS.V58); R.cam.ready = false; R.cam.yaw = G.player.angle; }, { hold: true, rare: true });
}
function stepWave(dt, Q, q, s, h) {
  Q.p += dt; const t = Q.p; if (!Q.sung) { Q.sung = 1; if (typeof scoreStrike !== 'function') greenSwell(); const c = greenSpot('heart'), a = Math.atan2(s.z - c.z, s.x - c.x); for (const [b, z] of [[GREEN.spores[0], 1.5], [GREEN.cub, 0.55], [GREEN.lizards[0], 1], [GREEN.drones[0], 1.2], [GREEN.moss, 5]]) { Object.assign(b, { busy: false, drum: false, on: true, clip: null, sit: 0, up: b.kind === 'drone' ? 0 : b.up }); lineJoin(b, z); } linePosts(LINE.list.map(({ body: b }) => { const [o, r] = { moss: [1.75, 17], cub: [-1.15, 7.5], lizard: [1.2, 8.5], drone: [-1.6, 9], spore: [-2.0, 11] }[b.kind] || [2, 9], g = greenClear(c.x + Math.cos(a + o) * r, c.z + Math.sin(a + o) * r, 0.4); return { x: g.x, z: g.z, a: Math.atan2(c.z - g.z, c.x - g.x) }; }), 'wave'); } /* they stand aside: nobody is in front of her, or of the colour that runs out */ Q.painted = 14 * easeIO(clamp(t / 4.2, 0, 1)) + (WAVE_R - 14) * Math.pow(clamp((t - 4) / 11, 0, 1), 1.4); GREEN.rich = Math.max(GREEN.rich || 0, easeIO(clamp((t - 4) / 11, 0, 1)));  queenColour(q, 1); for (const d of GREEN.drums) d.visible = false; // slowly in the grove; on the great chord it breaks out
  if (dt > 0 && Q.painted < 90) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = Q.painted, x = Q.from.x + Math.cos(a) * r, z = Q.from.z + Math.sin(a) * r; R.particles.push({ x, y: rand(0.1, 1.6), z, vx: Math.cos(a) * 3, vy: rand(1, 3), vz: Math.sin(a) * 3, life: 1.4, max: 1.4, size: rand(0.03, 0.08), color: new THREE.Color(BLOBS[Math.floor(Math.random() * 5)][1]), grav: 2 }); }
   if (t > 0.3 && !Q.look) { Q.look = 1; Voice.tell(...GREEN_SAYS.V57); } if (t > 4 && !Q.up) { Q.up = 1; q.look = null; queenPlay(q, 'lift_head', 'wings_open'); } if (t > 3 && t < 14 && Q.clock) { Q.clock += dt * 1.6; G.clock = Q.clock; } if (t > 9 && !Q.stood && (greenFree() || t > 12)) { Q.stood = 1; gfVoice(q, 'glad'); shakeCamera(5); wingsFilm(); }
  if (t > 9.5 && !Q.open) { Q.open = 1; queenPlay(q, 'wings_open', 'stand'); } if (Q.stood && t > 18 && !remarksBusy() && greenFree()) { Q.part = 'bow'; Q.t = Q.b = 0; }
}
function greenSwell() { gfS(() => { [98, 147, 196, 247, 294, 392, 494, 587, 784].forEach((f, i) => { voice('triangle', f, f, 9 - i * 0.4, 0.07, i * 0.6, (i % 2 ? 1 : -1) * 0.3, 0.9); voice('sine', f * 2, f * 2, 6, 0.028, i * 0.6 + 0.1, 0, 0.6); }); hiss(13, 0.08, 'bandpass', 300, 2600, 0, 0, 0.5); }); }
function stepBow(dt, Q, q, s, h) { // she lowers her head to you, and there lies what she kept from the ink
  Q.b += dt; const f = queenFace(), K2 = GREEN.key2; if (!Q.bowed) { Q.bowed = 1; q.look = h; queenPlay(q, 'bow', 'stand'); } K2.visible = Q.b > 1.4; const k = easeIO(clamp((Q.b - 1.4) / 2.4, 0, 1)), far = QUEEN.head + mix(-3, 3.4, k); K2.position.set(Math.cos(f.a) * far, 0.5 + Math.sin(k * Math.PI) * 0.6 + 0.5 * k, Math.sin(f.a) * far); K2.scale.setScalar(1.7);
  if (Q.b > 3.6 && !Q.said) { Q.said = 1; remark(GREEN_SAYS.V43, GREEN_SAYS.breathe); burst((s.x + Math.cos(f.a) * (QUEEN.head + 3.4)) * PX, (s.z + Math.sin(f.a) * (QUEEN.head + 3.4)) * PX, KEY_COLORS[1], 26, 1); }
  if (Q.b > 6.5 && (scoreRested() || Q.b > 40) && !remarksBusy() && greenFree() && G.player.depth < 0.3) { Q.part = 'still'; stayFilm(); }
}

// ---------- The one who stays ----------

function stayFilm() { // ten seconds without a word and without music
  const s = greenSpot('queen'), c = greenSpot('heart'), q = GREEN.queen, m = GREEN.moss, h0 = greenHero(), y = hillAt(c.x, c.z), f = queenFace(), out = { x: Math.cos(f.a), z: Math.sin(f.a) }, side = { x: -out.z, z: out.x }, back = filmClears([[s.x, s.z, 14], [c.x, c.z, 12]]), F = { t: 0 }, p = G.player, T = mossRest(); GREEN.naluAt = null; GREEN.key2.visible = false; scoreHush(18); if (typeof scoreScene === 'function') scoreScene('silence'); Voice.hush && Voice.hush();
  const H = { x: c.x + out.x * 1.5 - side.x * 2.2, z: c.z + out.z * 1.5 - side.z * 2.2 }; p.x = H.x * PX; p.y = H.z * PX; p.angle = f.a + Math.PI; p.lift = 0; p.over = false; const from = { x: H.x + out.x * 11 + side.x * 4.6, z: H.z + out.z * 11 + side.z * 4.6 }, rest = T.a;
  Object.assign(m, { x: from.x, z: from.z, low: 0, sit: 0, ear: null, look: null, clip: null, busy: false, a: Math.atan2(T.z - from.z, T.x - from.x) }); lineLeave(m); lineLeave(q);
  const pals = [GREEN.cub, GREEN.lizards[0], GREEN.drones[0], GREEN.spores[0]].map((b, i) => { const o = greenClear(H.x + out.x * 1.6 - side.x * (1.5 + i * 1.5), H.z + out.z * 1.6 - side.z * (1.5 + i * 1.5), 0.3); Object.assign(b, { x: o.x, z: o.z, v: 0, act: 'stand', sit: 0, low: 0, up: 0, nodTo: 0, look: null, tilt: 0, drum: false, busy: false, on: true, a: Math.atan2(s.z - o.z, s.x - o.x) }); return b; }); linePosts(null); q.look = null; queenPlay(q, 'rest');
  const W = 7.4, walk = dt => { F.t += dt; const k = clamp(F.t / W, 0, 1), e = easeIO(k), x = mix(from.x, T.x, e), z = mix(from.z, T.z, e); m.v = Math.hypot(x - m.x, z - m.z) / Math.max(dt, 0.001); m.x = x; m.z = z; m.act = m.v > 0.1 ? 'walk' : 'stand'; if (k > 0.86) m.a = lerpAngle(m.a, rest, Math.min(1, dt * 1.4)); for (const b of pals) b.look = m; if (k > 0.5) q.look = m; }, lie = dt => { F.t += dt; m.v = 0; m.act = 'sit'; m.a = lerpAngle(m.a, rest, Math.min(1, dt * 1.4)); m.rest = 1; m.sit = damp(m.sit, 1, 2, dt); if (F.t < W + 3) mossClip(m, 'liedown', true); q.look = m; };
  playCine([
    { dur: 5.0, fov: 42, tick: (t, dt) => walk(dt), at: (t, pos, look) => { const k = easeIO(t); pos.set(H.x + out.x * (7.5 - k) - side.x * 3.2, y + 1.15, H.z + out.z * (7.5 - k) - side.z * 3.2); overGround(pos, 0.6); look.set(mix(H.x, s.x, 0.4) + side.x * 1.6, y + 2.7, mix(H.z, s.z, 0.4) + side.z * 1.6); } }, // it walks past all of you
    { dur: 4.6, fov: 46, tick: (t, dt) => { if (F.t < W) walk(dt); else lie(dt); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(T.x + out.x * 9 + side.x * (7 - k), y + 2.0, T.z + out.z * 9 + side.z * (7 - k)); overGround(pos, 0.6); look.set(mix(T.x, s.x, 0.4), y + 2.8, mix(T.z, s.z, 0.4)); } }, // and lies down beside her
    { dur: 4.0, fov: 34, start: () => { m.look = greenHero(); }, tick: (t, dt) => { lie(dt); if (t > 0.25) mossClip(m, 'lookback', true); }, at: (t, pos, look) => { const e = mossWorld(m, 0, 2.2); pos.set(e.x + out.x * 5.2 - side.x * 3.4, y + 1.9, e.z + out.z * 5.2 - side.z * 3.4); overGround(pos, 0.6); look.set(e.x, y + 1.9, e.z); } },
    { dur: 2.6, fov: 40, start: () => { m.look = null; mossClip(m, 'rest'); }, tick: (t, dt) => { lie(dt); pals.forEach((b, i) => { b.low = damp(b.low, t > 0.1 + i * 0.15 ? 0.8 : 0, 3, dt); b.look = m; }); }, at: (t, pos, look) => { pos.set(H.x - out.x * 5.5 - side.x * 1.5, y + 1.7, H.z - out.z * 5.5 - side.z * 1.5); overGround(pos, 0.6); look.set(H.x - side.x * 1.6, y + 1.2, H.z - side.z * 1.6); } }, // and they lower their heads
    { dur: 6.0, fov: 48, start: () => { filmSay(...GREEN_SAYS.V44); if (typeof scoreScene === 'function') scoreScene('farewell'); }, tick: (t, dt) => lie(dt), at: (t, pos, look) => { const k = easeIO(t); pos.set(H.x + out.x * (8 + k * 3) + side.x * 1.5, y + 2.0 + k * 1.6, H.z + out.z * (8 + k * 3) + side.z * 1.5); overGround(pos); look.set(s.x, y + 3.4, s.z); } },
  ], () => { back(); stayEnd(T); }, { hold: true, rare: true });
}
function stayEnd(film) {
  const m = GREEN.moss, q = GREEN.queen; Object.assign(m, mossRest(), { v: 0, sit: 1, rest: 1, clip: null, act: 'sit', look: null, nodTo: 0, ear: null, busy: false, low: 0 }); Object.assign(q, { grey: 0, v: 0, look: null, clip: { name: 'rest' } }); queenColour(q, 1); GREEN.potRoot.visible = false; GREEN.vine.visible = false; GREEN.seat.visible = false; drumStop(true); GREEN.Q = null; lookFx.bare.painted = 0; GREEN.rich = 1; handsTied(true); smallScreen('verdant');
  LINE.list.length = 0; for (const [b, size] of [[GREEN.spores[0], 0.4], [GREEN.cub, 0.55], [GREEN.lizards[0], 1], [GREEN.drones[0], 1.2]]) { Object.assign(b, { busy: false, drum: false, up: 0, tilt: 0, grey: 0, y: 0, low: 0, on: true }); lineJoin(b, size); } for (const b of GREEN.drones) b.busy = false; const f = greenSpot('fire'); GREEN.drums.slice(0, 3).forEach((d, i) => { d.visible = true; const a = [Math.PI * 0.72, Math.PI * 1.02, Math.PI * 0.86][i]; d.position.set(f.x + Math.cos(a) * 1.55, 0, f.z + Math.sin(a) * 1.55); });
  if (GREEN.stageDrum) GREEN.stageDrum.visible = false; linePosts(null); LINE.gap = GREEN_GAP; GREEN.gapT = 0; R.cam.ready = false; greenChapter().bow = 1; chapterMark('v_queen'); GREEN.farewell = 40; if (film) remark(GREEN_SAYS.second);
}
// Afterwards they are always here.
function afterQueen(dt) {
  const m = GREEN.moss, q = GREEN.queen, h = greenHero(), A = GREEN.A || (GREEN.A = { k: 0 }); if (G.cine) return; const d = Math.hypot(h.x - m.x, h.z - m.z); q.look = d < 14 ? h : null; m.look = d < 12 ? h : null; m.sit = damp(m.sit, 1, 2, dt); m.rest = 1; m.v = q.v = 0; A.k = Math.max(0, A.k - dt * 0.3); m.nodTo = A.k * 0.7;
  if (d < 6 && greenFree() && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'lay a hand on it', use: () => { R.heroShrug = 0.6; A.k = 1; gfVoice(m, 'sigh'); } };
}
function stepGreenEnd(dt) { const Q = GREEN.Q; if (Q && Q.clock && Q.part) { G.clock = Math.max(Q.clock, Q.part === 'bow' || Q.part === 'still' ? G.clock : 0); if (Q.part !== 'wave' && Q.part !== 'bow' && Q.part !== 'still') G.clock = Q.clock; } if (typeof stepBlight === 'function') stepBlight(dt); if (G.cine) return; stepPot(dt); stepQueen(dt); }

function viewGreenEnd(dt) {
  const Q = GREEN.Q, s = greenSpot('heart'), u = GRASS.uniforms; R.camBack = damp(R.camBack || 0, Q && (Q.part === 'pour' || Q.part === 'pull' && Q.rope || Q.part === 'wave') ? 4.2 : 0, 1.6, dt); if (chapterHas('v_queen')) { if (Q && !Q.card) { Q.card = 1; $('hud-quest').classList.remove('hidden'); } lookFx.bare.k = 0; u.uBare.value.w = 0; return; }
  $('hud-quest').classList.toggle('hidden', !!Q && (Q.part === 'wave' || Q.part === 'bow' || Q.part === 'still' || Q.part === 'tear')); GREEN.bareR = GREEN.bareR ? damp(GREEN.bareR, blackR(), 0.35, dt) : blackR(); const w = Q && /wave|bow|still/.test(Q.part); Object.assign(lookFx.bare, w ? { x: Q.from.x, z: Q.from.z, painted: Q.painted } : { x: s.x, z: s.z, painted: 0 }, { r: GREEN.bareR, k: 1 }); lookFx.creep = Q ? 0.75 * Math.sin(Math.min(1, Q.puff || 0) * Math.PI) : 0; if (w && (Q.painted >= WAVE_R || Q.part !== 'wave')) lookFx.bare.k = 0;
  if (typeof viewBlight === 'function') viewBlight(dt); { const b = lookFx.bare; u.uBare.value.set(b.x, b.z, b.r, b.k); u.uPainted.value = b.painted; } // the grass comes back with the colour
}

Object.assign(OWN_STEPS, {
  v_pot: { at: () => at2(greenSpot('pot'), 'The pot'), hint: () => 'They know the way', skip() { if (G.cine) return; const p = greenSpot('pot'); if (greenCount() < 5) for (const id of greenPals) if (!chapterHas(id)) OWN_STEPS[id].skip(); linePosts(null); potInk(5); chapterMark('v_pot'); if (Math.hypot(greenHero().x - p.x, greenHero().z - p.z) > 40) captainStand(p.x * PX, p.z * PX, 4 * PX); } },
  v_queen: { at: () => { const Q = GREEN.Q, s = greenSpot('heart'); if (Q && Q.part === 'drum' && !DRUM.on && !Q.slowed) return at2(Q.drumAt, 'Your drum'); if (Q && Q.part === 'pull' && Q.rope) return { x: GREEN.vine.position.x * PX, y: GREEN.vine.position.z * PX, label: 'The vine' }; return Q && Q.part !== 'wait' ? null : at2(s, 'The Queen'); },
    now: () => (GREEN.Q && GREEN.Q.part === 'fight' ? 'Drive the Blight out of the grove' : ''),
    hint: () => { const Q = GREEN.Q || {}; return Q.part === 'chase' ? `${K('x')} · whistle!` : Q.part === 'drum' ? 'Drum with them, slowly' : Q.part === 'pull' ? 'Pull the vine' : Q.part === 'fight' ? blightHint() : Q.part === 'wait' || !Q.part ? 'Go in with the guardians' : ''; },
    skip() { // the pour, the last blow and the wave are always seen
      if (GREEN.world !== R.world || !GREEN.drums) return; const quiet = () => { KN.say.length = 0; if (Voice.now) Voice.stop(); };
      const Q = GREEN.Q || (GREEN.Q = { part: 'wait', t: 0, breath: 9, slow: 1 }), s = greenSpot('heart'), h = greenHero(); if (Q.part === 'tear' || Q.part === 'still') return; if (Q.part === 'fight') { if (typeof blightSkip === 'function') blightSkip(); return; } if (Q.part === 'pour') { Q.p = Math.max(Q.p, 7.4); quiet(); return; } if (Q.part === 'wave') { Q.p = Math.max(Q.p, 12); quiet(); return; } if (Q.part === 'bow') { Q.b = Q.b < 6 ? 6 : 41; quiet(); return; }
      drumStop(true); if (Math.hypot(h.x - s.x, h.z - s.z) > 12) { const c = greenClear(s.x - 3, s.z - 2, 0.5); G.player.x = c.x * PX; G.player.y = c.z * PX; G.player.angle = R.cam.yaw = Math.atan2(greenSpot('queen').z - c.z, greenSpot('queen').x - c.x); R.cam.ready = false; } if (!Q.stage) greenStage(); KN.say.length = 0; const T = queenFace(); Object.assign(Q, { lizards: 1, moss: 1, run: 0, seen: 1 }); GREEN.potRoot.visible = true; GREEN.potRoot.position.set(T.x, 0, T.z); GREEN.pot.position.y = POT_UP + 0.3; GREEN.potAt = { x: T.x, y: POT_UP + 0.3, z: T.z }; pourFilm(); } },
});
