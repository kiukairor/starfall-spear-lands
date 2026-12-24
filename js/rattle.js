// Rattle, the toy box: a child's room at bedtime, as high as a toy sees it. The Shelf to drive about on, Sir Tock, the Bedtime Cup
// (three races of js/tracks-rattle.js), Lights Out, and the last run to the star. You never leave the kart. Everything here runs in
// the place of a flight, like every race: the Shelf itself is a short straight track on which you may drive where you like.
//
//   startRattle(onLeave)   puts you on the Shelf (or, in the middle of the Cup, where you were); onLeave() when you leave the toy box
//   G.prog.rattle          { seen, stage: 0..6, cup: 1 = the golden key is yours, medal, race: points of each race, lost, duels: {} }

const RATTLE_STEPS = ['r_wind', 'r_box', 'r_cup1', 'r_cup2', 'r_cup3', 'r_star'], CUP = ['shelf', 'carpet', 'bed'], CUP_POINTS = [6, 4, 3, 2, 1, 0], RTL = { onLeave: null, quit: false, first: false };
const rattleCup = () => !!(G.prog.rattle && G.prog.rattle.cup); // the golden key is on every kart of yours
const rattleProg = () => G.prog.rattle || (G.prog.rattle = { seen: 0, stage: 0, cup: 0 });
const inRattleStep = () => RATTLE_STEPS.indexOf(currentStep().id);
const rattleStage = () => { const i = inRattleStep(); return i >= 0 ? i : stepIs('r_flat') ? 0 : rattleProg().stage; };
function rattleDone(i) { const q = rattleProg(); q.stage = Math.max(q.stage, i + 1); storyMark(RATTLE_STEPS[i]); saveGame(); }
const TOCK = {
  halt: [['tock', 'Halt! Who drives upon the Shelf? State your name and your wh']],
  wound: [['tock', 'Wheels! Thank you. Sir Tock, Marshal of the Shelf. I run down. It is not a weakness.'], ['tock', 'Tonight is the Bedtime Cup. Three races. Shelf, carpet, bed. Then Lights Out.'], ['tock', 'At Lights Out everything stops. Those are the rules. The Hand made them.'], ['aria', 'Whose hand?'], ['tock', 'THE Hand. It winds us in the morning. Do keep up.']],
  phone: [['tobi', 'Hello? HELLO? Is that Bolt? And Nut? So THAT is where my karts went!'], ['tobi', 'Is Gerald there? Is he happy? Tell him I kept his charger.'], ['aria', 'Gerald is waving. He has made friends with a bear.']],
  goal: [['aria', 'The tin knight has run down. Turn the key in his back.'], ['tock', 'Drive into a striped tin. Something pops out. Use it wisely.'], ['tock', 'Race one! Down the Shelf to the floor. Mind the edge. It is a long way down.'], ['tock', 'Race two! Across the Carpet Sea. Watch for the train.'], ['tock', 'Last race! Under the Bed. It is dark, and it is nearly bedtime.'], ['aria', 'Look up. One of those stars is not a sticker. Drive into it.']],
  tower: [['tock', 'Or use it like that. That also works.']], start: [['tock', 'On the third tick, go! Go on the tick and you fly. Go early and you spin.']],
  first: ['tock', 'First! A fine drive. I would clap, but my arms only go up.'], other: ['tock', 'Not first. But you finished, and finishing is in the rules.'],
  cup: ['tock', 'The Bedtime Cup is yours! Here is the golden key. Do not wind yourself with it.'], medal: ['tock', 'The cup goes to another tonight. You get the tin medal. It is real tin.'],
  lights: ['tock', 'Lights Out! Good night, everybody. Come back when it is li'], dark: ['aria', 'They have all stopped. Even the knight.'],
  back: ['tock', 'You are back! Wind me, would you? Everybody else is too short.'], duel: ['tock', 'A duel! One toy, one kart, one track. I do love a duel.'],
  arrive: [['aria', 'We are on a shelf. The ship is the size of a shoe. I am the size of a button.'], ['aria', 'This place is not on my map. It is not in any age. It smells of crayons.']],
};

function startRattle(onLeave) {
  const q = rattleProg(); RTL.onLeave = onLeave || null; RTL.quit = false; RTL.away = false; RTL.first = !q.seen; q.seen = 1; storyMark('r_flat'); const n = rattleStage(); if (n === 5) starGo(); else startHome(); saveGame();
}
function leaveRattle() { const f = RTL.onLeave; RTL.onLeave = null; saveGame(); if (f) f(); if (G.flight && !G.flight.road && G.flight.talk && stepIs('to_nocturne')) radio(G.flight, [['aria', 'Hold on. We are our own size again. Next stop, Nocturne.']], true); }
const rattleQuit = () => { RTL.quit = true; RTL.onLeave = null; }; // the captain goes somewhere else

// ---------- The Cup ----------

const duckDown = (F, r) => { if (r.id === 'dabble' && !RTL.duck) { RTL.duck = 1; radio(F, [['aria', 'The duck is far ahead. Look at the key in its back. It is slowing down.']]); } };
const cupLost = q => (q.lost || 0) >= 2 ? 2 : 0;
function cupGo(i) {
  const q = rattleProg(); if (i === 0 || !q.race) q.race = []; if (RTL.quit) return;
  startRace(CUP[i], { cup: i, easy: cupLost(q), lines: i ? [TOCK.goal[2 + i]] : TOCK.start, hold: i ? 5.6 : 6.4 }, res => {
    if (RTL.quit) return; if (res.skipped && res.why !== 'skip') { startHome(); return; }
    if (!q.race[i]) cupScore(i, ['bolt', 'you', 'dabble', 'nut', 'button', 'gerald']); rattleDone(2 + i); if (i < 2) cupGo(i + 1); else starGo();
  });
}
function lightsGo() { // Captain's mode: the last metres of the last race, and then the lamp
  rattleProg().race = [{ bolt: 6, you: 4, dabble: 3, nut: 2, button: 1, gerald: 0 }, { you: 6, bolt: 4, button: 3, dabble: 2, nut: 1, gerald: 0 }]; cupGo(2); const F = G.flight; if (!F) return; F.hold = 0; F.goAt = 0; F.s = F.K.fin - 60; F.x = 0; F.c.speed = 36; F.run = 60; F.foes.forEach((r, i) => { r.s = F.s - 9 - i * 7; r.v = 36; }); radio(F, [], true);
}
function cupScore(i, order) { const q = rattleProg(), r = (q.race || (q.race = []))[i] = {}; order.forEach((id, k) => { r[id] = CUP_POINTS[k]; }); q.lost = order[order.length - 1] === 'you' ? (q.lost || 0) + 1 : 0; if (i === 2) { const T = cupTotals(q); RTL.won = Object.values(T).every(v => v <= T.you); if (RTL.won) q.cup = 1; else q.medal = 1; } saveGame(); }
const cupTotals = q => { const T = {}; for (const r of q.race || []) for (const id in r) T[id] = (T[id] || 0) + r[id]; return T; };
function starGo() { const last = rattleStage() === 5; startRace('star', { lines: [TOCK.goal[5]], hold: 4.2 }, () => { if (RTL.quit) return; if (last) { rattleDone(5); leaveRattle(); } else startHome(); }); }
function rattleSkip(F) { // the captain's key K
  if (F.free) { const n = rattleStage(); if (n >= 6) { F.go = 'leave'; F.goT = 0; } else if (n === 0) { homeWound(F); } else if (n === 1) homeTower(F); else homeStart(F, n - 2); return; }
  if (F.lights) { F.lights = 0; F.next(); return; } if (F.board) { F.next(); return; } endRace(true, 'skip');
}

// Faces for the board, so that nobody has to read a name.
const TOY_FACES = {
  you: '<circle cx="24" cy="24" r="19" fill="#3568b0"/><path d="M8 26a16 16 0 0 1 32 0z" fill="#f2e6cc"/><path d="M12 24h24v5H12z" fill="#2c2824"/><path d="M24 5v-4M20 1h8" stroke="#eebc3a" stroke-width="3"/>',
  bolt: '<rect x="7" y="12" width="34" height="28" rx="6" fill="#e8b830"/><circle cx="17" cy="25" r="5" fill="#2c2824"/><circle cx="31" cy="25" r="5" fill="#2c2824"/><path d="M24 12V4" stroke="#2c2824" stroke-width="3"/><circle cx="24" cy="4" r="3.5" fill="#c8372a"/>',
  nut: '<rect x="8" y="11" width="32" height="30" rx="14" fill="#58a848"/><circle cx="17" cy="25" r="5" fill="#2c2824"/><circle cx="31" cy="25" r="5" fill="#2c2824"/><path d="M14 11 10 4M34 11l4-7" stroke="#2c2824" stroke-width="3"/>',
  gerald: '<rect x="7" y="13" width="34" height="27" rx="8" fill="#5a88b8"/><circle cx="17" cy="25" r="5" fill="#2c2824"/><circle cx="31" cy="25" r="5" fill="#2c2824"/><path d="M6 12a18 12 0 0 1 36 0z" fill="#c8372a"/><path d="M18 34q6 4 12 0" stroke="#2c2824" stroke-width="2.5" fill="none"/>',
  dabble: '<circle cx="22" cy="24" r="17" fill="#f0b428"/><circle cx="26" cy="19" r="4" fill="#2c2824"/><path d="M32 24q14-2 14 4-8 5-15 3z" fill="#e8752a"/>',
  button: '<circle cx="11" cy="12" r="7" fill="#b07848"/><circle cx="37" cy="12" r="7" fill="#b07848"/><circle cx="24" cy="26" r="17" fill="#b07848"/><circle cx="17" cy="22" r="3" fill="#2c2824"/><circle cx="31" cy="22" r="3" fill="#2c2824"/><ellipse cx="24" cy="31" rx="7" ry="5" fill="#e0b98a"/><circle cx="24" cy="29" r="2.4" fill="#2c2824"/>',
};
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], pipSvg = n => `<svg viewBox="0 0 48 48">${(PIPS[n] || []).map(i => `<circle cx="${10 + (i % 3) * 14}" cy="${10 + Math.floor(i / 3) * 14}" r="4.6"/>`).join('')}</svg>`;
const parkToy = (F, r) => { if (r.park) return; const k = F.foes.indexOf(r); r.park = F.K.fin + 37 + [4, 0, 8, 1, 6][k % 5] * 1.3; r.parkX = [-5.2, 5.4, -4, 7.6, 3.6][k % 5]; };
// Behind the line: you roll out, the toys come and stand round you, and the points stand on dominoes.
function finishCup(F) {
  const i = F.opts.cup; F.stay = true; F.talk.queue.length = 0; const others = F.foes.slice().sort((a, b) => (a.home || 1e9) - (b.home || 1e9) || b.s - a.s).map(r => r.id); others.splice(F.place - 1, 0, 'you'); F.order = others; if (i !== undefined) cupScore(i, others); F.board = 0.001;
  F.next = () => { if (F.gone) return; F.gone = true; endRace(false); }; for (const r of F.foes) parkToy(F, r); if (F.tock) { F.tock.s = F.K.fin + 47; F.tock.x = 0; } F.stopS = F.K.fin + 31;
}
function stepBoard(F, dt) {
  const i = F.opts.cup, was = F.board; F.board += dt; const left = F.stopS - F.s; F.c.speed = left < 0.4 || F.still ? 0 : Math.min(Math.max(F.c.speed, 2.5), Math.sqrt(2 * 29 * left)); F.c.boostT = 0; F.x += (0 - F.x) * Math.min(1, dt * 0.8); const at = t => was < t && F.board >= t;
  if (at(0.7) && i !== 2) radio(F, [F.place === 1 ? TOCK.first : TOCK.other], true); if (at(1.3)) { drawBoard(F, i); $('flight-hud').classList.add('board'); } if (at(1.3) && i === 2) radio(F, [RTL.won ? TOCK.cup : TOCK.medal], true);
  if (F.lights) { stepLightsOut(F, dt); return; } const ready = F.board > 3.4; if (ready && !F.readyShown) { F.readyShown = 1; const b = document.querySelector('#prism-hud .pr-board'); if (b) b.classList.add('ready'); }
  if (ready && (F.hit && !F.hitGo || held('enter') || held('e')) || F.board > (i === 2 ? 6 : 8.5) && !radioBusy(F) || F.board > 12) { if (i === 2) { const b = document.querySelector('#prism-hud .pr-board'); if (b) b.remove(); F.lights = 0.001; F.lightStep = 0; } else F.next(); } F.hitGo = F.hit;
}
function drawBoard(F, i) {
  const h = document.getElementById('prism-hud'); if (!h) return; const one = i === undefined, q = rattleProg(), T = one ? {} : cupTotals(q), r = one ? {} : q.race[i], el = document.createElement('div'); el.className = 'pr-board'; const last = i === 2, top = Math.max(...Object.values(T)), list = F.order.slice().sort((a, b) => T[b] - T[a] || (a === 'you' ? -1 : b === 'you' ? 1 : 0));
  const sec = F.over || F.run, old = raceBests()[F.race], newBest = !old || sec < old, mine = `${Math.floor(sec / 60)}:${(sec % 60).toFixed(1).padStart(4, '0')}`; // a single race: your place and your time
  el.innerHTML = (last ? list : F.order).map((id, k) => `<div class="tile${id === 'you' ? ' me' : ''}${last && T[id] === top ? ' top' : ''}" style="animation-delay:${k * 0.13}s"><i>${k + 1}</i><svg viewBox="0 0 48 48">${TOY_FACES[id]}</svg>${one ? (id === 'you' ? `<hr><b class="time${newBest ? ' best' : ''}">${mine}</b>` : '') : `<hr>${pipSvg(r[id])}<b>${T[id]}</b>`}</div>`).join('') + `<p><span>${K(' ')}</span></p>`; h.classList.add('board'); h.appendChild(el); sfx('ui'); if (canPlay()) F.order.forEach((id, k) => clackSoundAt(k * 0.13 + 0.05));
}
const clackSoundAt = w => { voice('triangle', 1150, 760, 0.06, 0.12, w, 0, 0.001); hiss(0.04, 0.08, 'bandpass', 2400, 1700, w, 0, 2); };

// ---------- Lights Out ----------

const PC0 = new THREE.Color();
function stepLightsOut(F, dt) {
  const was = F.lights; F.lights += dt; const u = F.sky.userData.u, at = t => was < t && F.lights >= t;
  if (F.lightStep === 0) { if (at(0.05)) radio(F, [TOCK.lights], true); F.naps = F.naps || F.foes.slice().sort((a, b) => a.x - b.x); F.naps.forEach((r, i) => { if (at(0.35 + i * 0.6)) { r.nap = 1; F.napAt = r; if (canPlay()) for (let j = 0; j < 3; j++) voice('square', 760 - i * 40 - j * 90, 700 - i * 40 - j * 90, 0.02, 0.045, j * (0.09 + j * 0.05), 0, 0.001); } }); if (at(0.35 + F.naps.length * 0.6)) F.napAt = F.tock; if (F.lights > 3.5 && !radioBusy(F) || F.lights > 6) { F.lightStep = 1; F.lights = 0.001; darkNow(F, u); } return; }
  if (F.lightStep === 1) { if (F.lights > 1.5) { F.lightStep = 2; F.lights = 0.001; radio(F, [TOCK.dark], true); } return; } // a moment in which nothing is heard at all
  if (F.lightStep === 2) { const k = easeIO(clamp((F.lights - 0.3) / 1.8, 0, 1)); glowStarMat().color.set('#a8f0a0').multiplyScalar(0.03 + 1.3 * k); F.hemi.color.set('#7f9ad8').lerp(PC0.set('#8fe8a0'), k * 0.4); F.hemi.intensity = 0.2 + 0.34 * k; if (F.night) { const o = F.night.odd, q = clamp((F.lights - 1.5) / 1, 0, 1); o.visible = q > 0; o.scale.setScalar(Math.max(0.001, q * (1 + 0.16 * Math.pow(0.5 + 0.5 * Math.sin(F.lights * 2.6), 3)))); } if (F.lights > 3.6 && !radioBusy(F)) { F.lightStep = 3; F.next(); } }
}
function darkNow(F, u) {
  if (canPlay()) { voice('square', 190, 70, 0.05, 0.2, 0, 0, 0.001); hiss(0.05, 0.35, 'highpass', 1500, 3000, 0, 0, 0.8); hiss(0.3, 0.1, 'lowpass', 500, 90, 0.03, 0, 0.6); }
  G.hush = true; F.mute = true; F.still = true; stopMusic(); humStopAll(); u.lamp.value = 0; F.sun.color.set('#8fb0ff'); F.sun.intensity = 0.34; F.hemi.color.set('#7f9ad8'); F.hemi.groundColor.set('#20242e'); F.hemi.intensity = 0.2; if (F.night) { F.night.moon.material.color.set('#2a2218'); F.night.halo.visible = false; F.night.pl.intensity = 0; } F.scene.environmentIntensity = 0.12; F.dustL = 0.1; if (F.headlight) F.headlight.intensity = 0; F.dim = true; glowStarMat().color.set('#a8f0a0').multiplyScalar(0.03); F.sunset = true; const h = document.getElementById('prism-hud'); if (h) h.style.opacity = 0;
  if (F.blue) for (const q of F.blue) q.visible = false; for (const q of F.beams || []) q.visible = false; F.endLight = () => glowStarMat().color.set('#a8f0a0').multiplyScalar(1.25);
}
// Sir Tock comes to every start and every line. His arms only go up.
function marshal(F) {
  const m = TOY_MAKE.tock(); m.scale.setScalar(1.15); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); F.scene.add(m); F.tock = { m, d: m.userData, s: F.start + 13, x: -(roadAt(F.K, F.start + 13, PQ).w - 1.4), w: 90, up: 0 };
}
function viewMarshal(F, dt) {
  const q = F.tock; if (!q) return; q.m.visible = Math.abs(q.s - F.s) < 160; if (!q.m.visible) return; const gate = F.hold > 0 && F.count ? 1 : 0; tockMoves(F, q.m.userData, dt, q.up = q.up + ((F.hold > 0 ? (F.count % 2 || F.count === 2 ? 1 : 0.25) : F.stay && F.place === 1 && !F.still ? 1 : 0) - q.up) * Math.min(1, dt * 14)); void gate; placeOn(F, q.m, q.s, q.x, 0, F.stay ? Math.PI : Math.PI - Math.sign(q.x || 1) * 0.5);
}
function tockMoves(F, d, dt, up, frozen) {
  const says = F.talk.line && F.talk.line[0] === 'tock' && !F.still; if (F.still || frozen) { if (frozen) { d.head.rotation.x += (0.32 - d.head.rotation.x) * Math.min(1, dt * 3); d.arms.forEach((a, i) => { a.rotation.z += ((i ? 1 : -1) * 0.1 - a.rotation.z) * Math.min(1, dt * 2.5); }); } return; }
  const t = F.t; d.key.rotation.z -= dt * 2.2; d.head.rotation.x = says ? 0.10 * Math.sin(t * 17) : 0.02 * Math.sin(t * 2); d.head.rotation.y = says ? 0.16 * Math.sin(t * 3.1) : 0.24 * Math.sin(t * 0.7); d.arms[0].rotation.z = mix(-0.14, -2.9, up); d.arms[1].rotation.z = mix(0.14, 2.9, clamp(up * 1.2 - (says ? 0 : 0.2), 0, 1) * (F.stay || says && Math.sin(t * 2.3) > 0.3 ? 1 : 0)); d.plume.rotation.x = 0.1 * Math.sin(t * 5);
}

// ---------- The Shelf ----------

const SHELF = { len: 176, half: 13, gate: 124, tower: 111, tock: [50, -1.5], ride: { ...VEHICLES.toy, u: 1 } };
const HOME_FOLK = [['bolt', 60, 7.8, 2.6], ['nut', 76, 8.8, 0], ['gerald', 92, 7.6, 0], ['dabble', 70, -7.4, 3], ['button', 96, -8, 0]];
function homeLay(F, K) {
  const S = F.scene, rnd = seededRandom(21); F.sky = roomDome(); S.add(F.sky); roomLight(F); F.floorY = 0; const road = shelfRoad(); toyLayer(F, K, road, o => [-(o.w + 14), o.w + 2.6, 0], { cols: 4, thick: 1.6 });
  const books = []; for (let s = -2; s < K.len - 2;) { const t = 1.6 + rnd() * rnd() * 5, h = 13 + rnd() * 11, d = 7 + rnd() * 2.5; if (Math.abs(s - 34) < 7) { s = 41; continue; } books.push({ s: s + t / 2, x: -(SHELF.half + 2.6 + d / 2 + rnd() * 0.8), y: h / 2, k: [d, h, t * 0.97], c: pick(BOOKS), lean: 0, tip: rnd() < 0.05 ? 0.14 : 0 }); s += t; }
  for (let i = 0; i < 6; i++) books.push({ s: -4.2 - rnd() * 0.5, x: 1.5 + (rnd() - 0.5), y: 1.3 + i * 2.6, k: [27 - i * 1.2, 2.5, 8], c: BOOKS[(i * 3) % BOOKS.length], turn: (rnd() - 0.5) * 0.05 }); strew(F, toyShape('book', () => softBox(1, 1, 1, 0.03)), bookMat(), books);
  // The row of dominoes at the edge: each one may wobble, and the horn sends a wave down the whole row and back.
  F.dom = []; for (let s = 3; s < K.len - 3; s += 3.1) F.dom.push({ s, a: 0, v: 0 }); F.domM = [0, 1, 2, 3, 4].map(i => { const n = F.dom.filter((_, j) => j % 5 === i).length, m = new THREE.InstancedMesh(dominoGeo(), dominoMat(i), n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; S.add(m); return m; }); F.domDirty = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), rugMat.land); floor.geometry.attributes.uv.array.set([-2100, -2100, 2100, -2100, -2100, 2100, 2100, 2100]); S.add(floor);
  const far = []; for (let i = 0; i < 60; i++) { const a = rnd() * TAU, d = 60 + rnd() * 330; far.push([Math.cos(a) * d - 60, 0, Math.sin(a) * d + 90, 3 + rnd() * 5, rnd() * TAU]); } [[blockGeo(), blockMat(0)], [PROPS.rings(), toyMat()], [PROPS.drum(), toyMat()], [PROPS.bear(), toyMat('felt')], [PROPS.crayon(INK.orange), toyMat()]].forEach(([g, m], i) => scatter(F, g, m, far.filter((_, j) => j % 5 === i).map(q => i < 1 ? [q[0], q[3] * 1.3, ...q.slice(2)] : q), false));
  const deco = (g, m, s, x, k, turn, y = 0) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.scale.setScalar(k); S.add(q); placeOn(F, q, s, x, y, turn); return q; }; deco(PROPS.rings(), toyMat(), 24, -9.6, 0.62, 0); deco(PROPS.pencil(INK.green), toyMat(), 84, 1, 0.9, 1.1); deco(PROPS.button(INK.red), toyMat(), 40, 3.4, 0.6, 0); deco(PROPS.button(INK.teal), toyMat(), 82, -3.6, 0.55, 0); deco(PROPS.drum(), toyMat(), 108, -10.6, 0.62, 0.4); deco(PROPS.top(), toyMat(), 106, 10.4, 0.6, 0.3); deco(PROPS.reel(INK.violet), toyMat(), 30, 10.2, 0.7, 0);
  for (const [s, x, k, turn] of [[18.6, -10.2, 2.0, 0.5], [20.9, -11.6, 1.4, -0.3]]) { const g = makeItemBox(); g.scale.setScalar(k); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); S.add(g); placeOn(F, g, s, x, 0.46 * k, turn); } // two presents somebody has not opened yet
  F.solid = [[19.4, -10.8, 2.0], [24, -9.6, 1.9], [108, -10.6, 2], [106, 10.4, 1.3], [30, 10.2, 1.2]].map(([s, x, r]) => ({ s, x, r }));
  // The door you fell out of: a folded sheet of blue paper against the wall, white light in its creases.
  const paper = F.paper = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: '#27407a', emissive: '#1a2c58', emissiveIntensity: 0.5, roughness: 0.95, side: THREE.DoubleSide }); for (const [x, a] of [[-3, 0.5], [-1, -0.5], [1, 0.5], [3, -0.5]]) { const q = new THREE.Mesh(toyShape('fold', () => new THREE.PlaneGeometry(2.24, 9)), pm); q.position.set(x, 4.5, 0); q.rotation.y = a; q.castShadow = true; paper.add(q); } const dr = new THREE.Mesh(toyShape('folddoor', () => new THREE.PlaneGeometry(1.7, 3.8)), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d8').multiplyScalar(1.3) })); dr.position.set(0, 1.95, 0.62); paper.add(dr); paper.add(glow('#ffe8c0', 9, 0, 2, 1, null, 0.4)); S.add(paper); placeOn(F, paper, 34, -(SHELF.half + 1.4), 0, -Math.PI / 2 * 1 + 0.12, 0, 0.1);
  // The Lumen, as large as a shoe, on its side. The kart that came out of it is yours.
  const root = makeLumen(), ship = root.userData.ship; F.lumen = new THREE.Group(); ship.removeFromParent(); ship.position.set(0, 1.35, 0); ship.rotation.set(0, 0, 0.42); F.lumen.add(ship); F.lumen.add(F.lumenGlow = glow('#5ff0ff', 3.2, 0.3, 2.4, 1.6, null, 0.6)); S.add(F.lumen); placeOn(F, F.lumen, 14, 7.8, 0, 2.5); F.solid.push({ s: 14, x: 7.8, r: 3.4 }); F.lumen.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // Two tins and a string: the telephone.
  const tel = F.tel = new THREE.Group(), can = toyTin('#c8ccd2', 0.3); F.cans = [-1, 1].map(e => { const p = pivot(e * 1.1, 0.75, 0, tel); mesh(toyShape('can', () => new THREE.CylinderGeometry(0.72, 0.72, 1.5, 24, 1, true)), new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: 0.34, metalness: 0.3, side: THREE.DoubleSide }), 0, 0, 0, p); mesh(toyShape('canband', () => new THREE.CylinderGeometry(0.735, 0.735, 0.8, 24, 1, true)), mat(e > 0 ? INK.red : INK.teal, { rough: 0.8 }), 0, 0, 0, p); mesh(cyl(0.7, 0.7, 0.04, 20), can, 0, -0.72, 0, p); return p; }); const str = new THREE.CatmullRomCurve3([[1.1, 1.0, 0], [2.4, 0.4, 0.5], [4.4, 3.3, 1.4], [9, 14, 5], [22, 60, 20]].map(q => new THREE.Vector3(...q))); mesh(new THREE.TubeGeometry(str, 40, 0.06, 6), mat('#e8dcc0', { rough: 1 }), 0, 0, 0, tel); S.add(tel); placeOn(F, tel, 42, 9.4, 0, 0.3); F.solid.push({ s: 42, x: 9.4, r: 1.9 });
}
// Two books and a ruler. Everything beyond is one race. pict: what it looks like at the other end.
function homeGate(F, s, x, w, race, color) {
  const g = new THREE.Group(), bk = (e, c) => { const m = new THREE.Mesh(toyShape('book', () => softBox(1, 1, 1, 0.03)), toyTin(c, 0.6)); m.scale.set(1.5, 8.4, 5); m.position.set(e * (w / 2 + 0.75), 4.2, 0); m.castShadow = true; g.add(m); }; bk(-1, color); bk(1, shadeHex(color, -0.12)); const bar = new THREE.Mesh(toyShape('gatebar', () => softBox(1, 1.6, 0.4, 0.08)), scanMaterial('#e0b05a', 'bark', 2, { roughness: 0.6 })); bar.scale.x = w + 4.4; bar.position.y = 9.2; bar.castShadow = true; g.add(bar);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const p = c.getContext('2d'); p.fillStyle = '#f6eedc'; p.fillRect(0, 0, 256, 256); p.strokeStyle = color; p.lineWidth = 14; p.strokeRect(7, 7, 242, 242); p.lineWidth = 12; p.lineCap = 'round';
  if (race === 'shelf') { [['#c8372a', 40, 120], ['#3568b0', 78, 140], ['#eebc3a', 116, 105], ['#4f9a4a', 152, 132]].forEach(([f, X, H]) => { p.fillStyle = f; p.fillRect(X, 200 - H, 32, H); }); p.fillStyle = '#a8764a'; p.fillRect(26, 200, 204, 16); } else if (race === 'carpet') { p.fillStyle = '#2f8f94'; p.beginPath(); p.arc(128, 128, 78, 0, TAU); p.fill(); p.strokeStyle = '#f2e6cc'; p.lineWidth = 7; for (let i = -2; i < 3; i++) { p.beginPath(); p.ellipse(128, 128, 74, 20 + Math.abs(i) * 18, 0.6 + i * 0.12, 0, Math.PI); p.stroke(); } p.beginPath(); p.moveTo(190, 176); p.quadraticCurveTo(240, 196, 226, 226); p.stroke(); }
  else if (race === 'bed') { p.fillStyle = '#1e2444'; p.fillRect(14, 14, 228, 228); p.fillStyle = '#a8f0a0'; for (const [X, Y, r] of [[128, 96, 50], [66, 178, 26], [192, 184, 30]]) { p.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, d = i % 2 ? r * 0.45 : r; p.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); } p.fill(); } } else ['#ff5a3a', '#46d070', '#ffc04a', '#8a5cff', '#66d4ff'].forEach((f, i) => { p.strokeStyle = f; p.lineWidth = 15; p.beginPath(); p.arc(128, 250, 190 - i * 19, Math.PI * 1.1, Math.PI * 1.9); p.stroke(); });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const sg = new THREE.Mesh(toyShape('gatesign', () => softBox(3.4, 3.4, 0.24, 0.08)), toyMat()); sg.material = oneUse(new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); sg.position.set(0, 7.0, -0.35); sg.castShadow = true; g.add(sg);
  const best = raceBests()[race]; if (best) { const b = document.createElement('canvas'); b.width = 256; b.height = 80; const y = b.getContext('2d'); y.fillStyle = '#f6eedc'; y.fillRect(0, 0, 256, 80); y.fillStyle = '#2c2824'; y.font = '800 54px sans-serif'; y.textAlign = 'center'; y.fillText(`${Math.floor(best / 60)}:${String((best % 60).toFixed(1)).padStart(4, '0')}`, 128, 60); const bt = new THREE.CanvasTexture(b); bt.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(toyShape('besttile', () => new THREE.PlaneGeometry(3.2, 1)), oneUse(new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 }))); m.rotation.y = Math.PI; m.position.set(0, 9.2, -0.24); g.add(m); }
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(w, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2a8').multiplyScalar(1.15), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); veil.position.y = 4; g.add(veil); F.scene.add(g); placeOn(F, g, s, x, 0); F.gates.push({ g, s, x, w, race, veil, open: 0 });
}
function beginHome(F) {
  const n = F.stage = rattleStage(), S = F.scene; F.s = 10; F.x = 1; F.gates = []; F.tins = []; F.rolls = []; F.blocks = []; F.trick = []; F.item = null; F.pup = null; F.nextToy = () => F.stage <= 1 ? 'marble' : pick(['marble', 'spring', 'marble', 'spark']); F.folk = []; F.tune = 2.4; F.camA = 0; F.windT = 0; F.hold = 0;
  if (n >= 2 && n < 5) F.s = 84; else if (n >= 6 && !RTL.first) F.s = 22; const free = n >= 6; if (!free) homeGate(F, SHELF.gate, 0, 8.4, CUP[clamp(n - 2, 0, 2)], [INK.red, INK.teal, INK.violet][clamp(n - 2, 0, 2)]); else [['shelf', INK.red], ['carpet', INK.teal], ['bed', INK.violet], ['first', INK.orange]].forEach(([id, c], i) => homeGate(F, SHELF.gate, -10.05 + i * 6.7, 4.4, id, c)); for (const q of F.gates) q.open = n >= 2 ? 1 : 0;
  for (const x of [-4.4, 4.4]) { const m = makeTin(); S.add(m); placeOn(F, m, 82, x, 0, Math.PI); F.tins.push({ s: 82, x, m, shut: 0, ph: x }); }
  if (n < 2) { F.tower = []; [[4, 0], [3, 1], [2, 2], [1, 3]].forEach(([k, y]) => { for (let i = 0; i < k; i++) { const m = new THREE.Mesh(blockGeo(), blockMat((i * 2 + y) % 5)); m.castShadow = m.receiveShadow = true; S.add(m); const q = { m, s: SHELF.tower, x: (i - (k - 1) / 2) * 2.7, y: 1.3 + y * 2.6, a: (Math.random() - 0.5) * 0.16, vs: 0, vx: 0, vy: 0, w: 0, tip: 0 }; F.tower.push(q); placeOn(F, m, q.s, q.x, q.y, q.a); } }); }
  const tk = TOY_MAKE.tock(); tk.scale.setScalar(1.15); tk.traverse(o => { if (o.isMesh) o.castShadow = true; }); S.add(tk); F.knight = { id: 'tock', m: tk, d: tk.userData, s: SHELF.tock[0], x: SHELF.tock[1], r: 1.5, w: n === 0 || free ? 0 : 1e9, up: 0, turn: Math.PI, halt: n === 0 || free ? 0 : 2 }; F.folk.push(F.knight);
  HOME_FOLK.forEach(([id, s, x, R0], i) => { const m = TOY_MAKE[id](), g = new THREE.Group(); g.add(m); S.add(g); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); F.folk.push({ ...toyFoe(id), id, m: g, d: m.userData, hs: s, hx: x, s, x, R0, r: 1.3, w: n === 0 ? 70 + i * 24 : [4, 60, 88, 0, 40][i], ph: i * 2, v: 0, wind: 0.8, lead: 0, down: 0, spin: 0, y: 0, look: 0, turn: x > 0 ? 2.4 : -2.4, a: i }); });
  if (free) { const id = pick(HOME_FOLK.map(q => q[0]).filter(k => !(rattleProg().duels || {})[k])) || 'bolt', r = F.folk.find(q => q.id === id), fl = new THREE.Group(); mesh(cyl(0.035, 0.035, 2.6, 7), mat('#8a5a34', { rough: 0.8 }), 0, 1.3, 0, fl); const cl = mesh(toyShape('pennant', () => new THREE.PlaneGeometry(1.3, 0.62, 8, 3).translate(0.66, 0, 0)), flutter(new THREE.MeshStandardMaterial({ color: '#ff8a1a', side: THREE.DoubleSide, roughness: 0.9 }), 0.14), 0, 2.3, 0, fl); void cl; fl.position.set(-0.42, 0.5, -0.9); r.m.add(fl); r.duel = true; r.w = 1e9; }
  F.guide = new THREE.InstancedMesh(starShape('glow'), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23a').multiplyScalar(1.15) }), 9); F.guide.frustumCulled = false; S.add(F.guide);
  F.solid.push(...F.folk.map(q => ({ of: q, r: q.r }))); if (RTL.first && n === 0 && !RTL.fell) { RTL.fell = 1; F.c.air = 9; F.c.vy = 0; F.c.airT = 0.2; } // out of the door, and down
  if (free) radio(F, [['-', 0.8], TOCK.back]); else if (n === 0) radio(F, [['-', 0.8], ...TOCK.arrive]); else radio(F, [['-', 0.6], TOCK.goal[n]]); F.said30 = 0;
}
const homeGoal = F => { const n = F.stage; if (n >= 6) return null; if (n === 0) return F.knight.w <= 0 && F.knight.halt >= 2 ? F.knight : F.knight.halt ? null : F.knight; if (n === 1) return F.item || F.rolls.length ? { s: SHELF.tower, x: 0 } : F.tins.slice().sort((a, b) => Math.hypot(a.s - F.s, a.x - F.x) - Math.hypot(b.s - F.s, b.x - F.x))[0]; return F.gates[0]; };
function homeWound(F) {
  const q = F.knight; q.w = 1e9; q.halt = 2; q.up = 1; if (F.stage !== 0) return; F.stage = 1; if (inRattleStep() < 0) { F.cheer = 3.4; F.cheerText = 'You wound Sir Tock!'; } rattleDone(0); chime(); radio(F, TOCK.wound, true); F.ringAt = 0.5;
}
function homeTower(F, from) { // down it comes
  if (!F.tower || F.fell) return; F.fell = 0.001; const x0 = from ? from.x : 0; for (const q of F.tower) { q.vs = rand(5, 13); q.vx = Math.sign(q.x - x0 * 0.3 || Math.random() - 0.5) * rand(5, 12); q.vy = rand(2, 8); q.w = rand(-4, 4); } toyPop(F, F.tower[0].m.position, '#ffe0a0', 20); F.shake = 0.5; if (canPlay()) for (let i = 0; i < 9; i++) { voice('triangle', rand(200, 330), 150, 0.11, 0.2, i * 0.07 + rand(0, 0.05), rand(-0.5, 0.5), 0.002); hiss(0.05, 0.1, 'bandpass', 1300, 700, i * 0.08, 0, 1.4); }
  if (F.stage === 1) { F.stage = 2; if (inRattleStep() < 0) { F.cheer = 3.4; F.cheerText = 'You opened the gate!'; } rattleDone(1); F.ringAt = 0; radio(F, [...TOCK.tower, TOCK.goal[2]], true); }
}
function homeStart(F, i) { if (F.go) return; F.go = i; F.goT = 0.45; cloudWhite(1); }
const homePlace = (q, F) => placeOn(F, q.m, q.s, q.x, 0, q.turn);

function stepHome(F, dt) {
  F.t += dt; updateRadio(F, dt); if (F.skipT > 0) F.skipT -= dt; CARS.thupT -= dt; F.cheer = Math.max(0, (F.cheer || 0) - dt); const c = F.c, inp = driveInput(), K = F.K; if (F.bot) F.bot(F, inp);
  if (F.go !== undefined) { F.goT -= dt; inp.throttle = 1; inp.steer = 0; if (F.goT <= 0) { const g = F.go; endRace(true, 'go'); if (RTL.quit) return; if (g === 'leave') leaveRattle(); else if (g === 'cup') cupGo(0); else if (typeof g === 'string' && g.startsWith('duel-')) duelGo(g.slice(5)); else if (g === 'paper') startFlat(() => startHome(), true); else if (typeof g === 'string') startRace(g, { easy: 0 }, () => { if (!RTL.quit) startHome(); }); else cupGo(g); return; } }
  // You. The Shelf runs along s; x is to the right.
  const was = c.speed, did = driveStep(c, inp, dt, SHELF.ride, { top: F.topK || 1 }); F.v = Math.abs(c.speed); const co = Math.cos(c.course), si = Math.sin(c.course); F.s += co * c.speed * dt; F.x += si * c.speed * dt; F.spin = Math.max(0, F.spin - dt);
  for (const e of did) { if (e === 'hop') hopSound(); else if (e === 'turbo1' || e === 'turbo2') { boostSound('toy', e === 'turbo2'); F.shake = Math.max(F.shake, 0.18); } else if (e === 'land') { landSound('toy', c.landK); F.shake = Math.max(F.shake, 0.24 * c.landK); if (F.landBoost) { F.landBoost = 0; raceBoost(F, 1, true); } } }
  const bump = (n, deep) => { const v = -(co * n[0] + si * n[1]) * Math.sign(c.speed || 1), hard = v * F.v; if (hard > 3) { c.speed *= 1 - 0.55 * clamp(v, 0, 1); raceBump(F, clamp(hard / 14, 0.3, 0.9)); return true; } void deep; return false; };
  if (F.x > SHELF.half - 0.9) { F.x = SHELF.half - 0.9; if (bump([0, -1])) { const d = F.dom.reduce((a, b) => Math.abs(b.s - F.s) < Math.abs(a.s - F.s) ? b : a); d.v += 3.4; F.domDirty = true; } } if (F.x < -(SHELF.half + 1.2)) { F.x = -(SHELF.half + 1.2); if (F.stage >= 6 && Math.abs(F.s - 34) < 3.6 && F.go === undefined) { F.go = 'paper'; F.goT = 0.45; cloudWhite(1); } else bump([0, 1]); } /* through the paper door again */ if (F.s < 2.6) { F.s = 2.6; bump([1, 0]); }
  const end = SHELF.gate - 1.6; if (F.s > end) { const g = F.gates.find(q => q.open > 0.5 && Math.abs(F.x - q.x) < q.w / 2 - 0.2); if (!g || F.go !== undefined && !g) { F.s = end; bump([-1, 0]); } else if (F.go === undefined && F.s > SHELF.gate - 0.5) { if (F.stage >= 6) { F.go = g.race; F.goT = 0.4; cloudWhite(1); } else homeStart(F, F.stage - 2); } }
  for (const q of F.solid) { const o = q.of || q, ds = F.s - o.s, dx = F.x - o.x, d = Math.hypot(ds, dx) || 0.01, r = q.r + 0.85; if (d < r && c.air < 2) { F.s = o.s + ds / d * r; F.x = o.x + dx / d * r; bump([ds / d, dx / d]); if (q.of && q.of.w > 0 && !(q.of.look > 0)) { q.of.look = 1.4; if (q.of.id === 'dabble') quack(0.8); } } }
  if (F.tower && !F.fell && F.s > SHELF.tower - 2.6 && F.s < SHELF.tower + 2 && Math.abs(F.x) < 6.2) { F.s = SHELF.tower - 2.6; bump([-1, 0]); }
  F.hit = held(' ') || AIM.fire; F.use = F.hit && !F.hitWas; F.hitWas = F.hit; if (held('f') && !F.fWas) { honk(); F.honk = F.t; const n = F.dom.reduce((a, b, i) => Math.abs(b.s - F.s) < Math.abs(F.dom[a].s - F.s) ? i : a, 0); F.wave = { t: 0, n }; } F.fWas = held('f'); const x = held('x'); if (x && !F.xWas) { whistleTune(null); if (F.zap) { buddyClip('happy'); F.zapHappy = 2; } } F.xWas = x; if (F.zapHappy > 0 && (F.zapHappy -= dt) <= 0) buddyClip('sit');
  if ((F.use || F.botUse) && F.item === 'marble') { F.item = null; F.uses = 1; F.usedAt = F.t; const a = F.tower && !F.fell && co > 0.3 ? Math.atan2(-F.x + clamp(F.x, -3, 3), Math.max(4, SHELF.tower - F.s)) : c.course, b = Math.abs(angleOff(c.course, a)) < 0.7 ? a : c.course; roll(F, 'marble', null, F.s + Math.cos(b) * 2.2, F.x + Math.sin(b) * 2.2, Math.cos(b) * 27, Math.sin(b) * 27, Math.floor(Math.random() * 4)); (G.prog.rideKeys || (G.prog.rideKeys = {}))['r-item'] = 1; F.use = false; F.botUse = 0; }
  stepToys(F, dt); for (const q of F.rolls) if (F.tower && !F.fell && Math.abs(q.s - SHELF.tower) < 2.2 && Math.abs(q.x) < 6.6) { homeTower(F, q); q.gone = true; q.m.removeFromParent(); } for (const q of F.rolls) for (const r of F.folk) if (!q.gone && Math.hypot(r.s - q.s, r.x - q.x) < r.r + 0.6) { q.gone = true; q.m.removeFromParent(); clackSound(1); r.look = 1.6; r.hop = 1; }
  stepFolk(F, dt); stepNear(F, dt);
  // The telephone rings by itself once the talk is over.
  if (F.ringAt > 0 && F.stage === 1 && !radioBusy(F)) { F.ringAt += dt; if (F.ringAt > 1.0 && !F.ring1) { F.ring1 = 1; F.ringT = 2.2; } if (F.ringAt > 3.4) { F.ringAt = 0; radio(F, [...TOCK.phone, ['-', 0.5], TOCK.goal[1]]); } } if (F.ringT > 0) { const p = F.ringT; F.ringT -= dt; if (Math.floor(p * 9) !== Math.floor(F.ringT * 9) && p % 1.1 > 0.35 && canPlay()) { voice('triangle', 1860, 1830, 0.09, 0.12, 0, 0.3, 0.001); voice('sine', 2470, 2440, 0.12, 0.07, 0, 0.3, 0.001); } } F.cans.forEach((q, i) => { q.rotation.z = F.ringT > 0 ? Math.sin(F.t * 46 + i) * 0.13 : 0; q.position.y = 0.75 + (F.ringT > 0 ? Math.abs(Math.sin(F.t * 23)) * 0.1 : 0); });
  if (F.stage < 2 && !radioBusy(F)) { F.quiet = (F.quiet || 0) + dt; if (F.quiet > 30) { F.quiet = 0; if (F.stage === 1 || F.knight.halt >= 2) radio(F, [TOCK.goal[F.stage]]); } } else F.quiet = 0;
  if (G.flight !== F) return; viewHome(F, dt, inp, was);
}
function duelGo(id) { startRace(pick(CUP), { only: [id], lines: [TOCK.duel], hold: 5.2 }, res => { if (RTL.quit) return; if (res.won) { const q = rattleProg(); (q.duels || (q.duels = {}))[id] = 1; saveGame(); } startHome(); }); }
function stepFolk(F, dt) {
  const me = F.knight, d = Math.hypot(F.s - me.s, F.x - me.x); if (me.halt === 0 && (d < 27 || F.t > 26 && !radioBusy(F) && F.stage === 0) && !(F.stage === 0 && radioBusy(F) && d > 15)) { if (F.stage === 0) { me.halt = 1; me.w = 5; radio(F, TOCK.halt, true); } else { me.halt = 1; me.w = 5; } }
  if (me.halt === 1) { me.haltT = (me.haltT || 0) + dt; if (me.haltT > 1 && !radioBusy(F)) { me.halt = 2; me.w = 0; if (canPlay()) for (let i = 0; i < 5; i++) voice('square', 700 - i * 60, 640 - i * 60, 0.02, 0.05, i * (0.09 + i * 0.03), 0, 0.001); if (F.stage === 0) radio(F, [['-', 1], TOCK.goal[0]]); } }
  for (const q of F.folk) {
    q.look = Math.max(0, (q.look || 0) - dt); if (q.w > 0 && q.w < 1e8 && q !== me) q.w -= dt; const alive = q.w > 0; q.trick = Math.max(0, (q.trick || 0) - dt); if (q.hop > 0) q.hop -= dt * 2; const up = q.hop > 0 ? Math.sin(q.hop * Math.PI) * 0.5 : 0;
    if (q === me) { q.up += ((alive && (q.trick > 0 || q.halt === 1 || F.talk.line && F.talk.line[0] === 'tock' && F.talk.age < 1.6) ? 1 : 0) - q.up) * Math.min(1, dt * 9); const face = Math.atan2(F.x - q.x, F.s - q.s); if (alive) { q.turn += angleOff(q.turn, face) * Math.min(1, dt * 3); q.away = face + 2.5; } else if (q.away !== undefined) q.turn += angleOff(q.turn, q.away) * Math.min(1, dt * 1.1); tockMoves(F, q.d, dt, q.up, !alive); if (q.trick > 0) q.d.plume.rotation.x = Math.sin(F.t * 20) * 0.4; }
    else { if (alive && q.R0) { q.a += dt * 0.62; const s = q.hs + Math.cos(q.a) * q.R0, x = q.hx + Math.sin(q.a) * q.R0 * 0.8; q.turn += angleOff(q.turn, Math.atan2(x - q.x, s - q.s)) * Math.min(1, dt * 6); q.v = 2; q.s = s; q.x = x; for (const w of q.d.wheels) { w.rotation.order = 'YXZ'; w.rotation.x += dt * 7; } } if (alive) toyAct(F, q, dt); else if (q.d.head) q.d.head.rotation.x += (0.42 - q.d.head.rotation.x) * Math.min(1, dt * 3);
      if (q.trick > 0) { const k = q.trick; if (q.id === 'dabble') q.look = 2; if (q.id === 'nut') q.turn += dt * 9; if (q.id === 'bolt') { for (const w of q.d.wheels) { w.rotation.order = 'YXZ'; w.rotation.x += dt * 50; } if (Math.random() < dt * 40) F.dust.put(q.m.position.x, q.m.position.y + 0.2, q.m.position.z, rand(-3, 3), 1, rand(-3, 3), 0.4, 0.5, '#d8c8a8', 0.5, 2); } if (q.id === 'button') { q.hop = q.hop > 0 ? q.hop : 1; } if (q.id === 'gerald' && q.d.wave) q.d.wave.rotation.z = 0.7 + 0.6 * Math.sin(F.t * 18); void k; } }
    placeOn(F, q.m, q.s, q.x, up, q.turn);
  }
}
const DO_ICONS = { wind: '<circle cx="9" cy="12" r="4.2"/><circle cx="15.5" cy="12" r="0"/><path d="M13 12h8M18 12v4M21 12v3"/>', cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8"/>', ship: '<path d="M12 3c4 4 4 9 3 13H9C8 12 8 7 12 3zM9 13l-4 4 4 0M15 13l4 4-4 0M12 19v2"/>', duel: '<path d="M6 21V3M6 4l12 3-12 4"/>', paper: '<path d="M3 5l6 2 6-2 6 2v13l-6-2-6 2-6-2zM9 7v13M15 5v13"/>' };
function stepNear(F, dt) { // what E does here: turn a key, start the Cup, take a duel, go home
  let best = null, bd = 4.3; for (const q of F.folk) { const d = Math.hypot(q.s - F.s, q.x - F.x); if (d < bd && (q.w <= 0 && (q !== F.knight || q.halt >= 2) || q.duel || q === F.knight && F.stage >= 6 && q.w > 1e8 && !radioBusy(F))) { bd = d; best = { q, k: q.w <= 0 ? 'wind' : q.duel ? 'duel' : 'cup' }; } } if (!best && F.stage >= 6 && Math.hypot(14 - F.s, 7.8 - F.x) < 6) best = { q: F.lumen, k: 'ship' }; if (!best && F.stage >= 6 && Math.hypot(34 - F.s, SHELF.half + F.x) < 5) best = { q: F.paper, k: 'paper' }; if (F.go !== undefined) best = null;
  const e = best && (held('e') || F.botE); if (!best || F.near && F.near.q !== best.q) F.windT = 0; F.near = best; if (e) { const was = F.windT; F.windT += dt / 1.5; if (best.k === 'wind') { best.q.d.key.rotation.z += dt * 7; if (Math.floor(was * 15) !== Math.floor(F.windT * 15) && canPlay()) { const f = 900 + F.windT * 1500; voice('square', f, f * 0.8, 0.025, 0.09, 0, 0, 0.001); hiss(0.02, 0.1, 'bandpass', f * 1.6, f, 0, 0, 3); } } } else F.windT = Math.max(0, F.windT - dt * 1.6);
  if (F.windT >= 1) { F.windT = 0; const q = best.q; if (best.k === 'wind') { if (q === F.knight) { homeWound(F); if (F.stage >= 6) { q.trick = 1.5; radio(F, [TOCK.wound[1]], true); } } else { q.w = 90; q.trick = 2.4; if (q.id === 'dabble') quack(1.2); else if (q.id === 'bolt') boostSound('toy', false); else if (q.id === 'gerald') chime(); else hornSound('toy'); } } else if (best.k === 'duel') { F.go = 'duel-' + q.id; F.goT = 0.45; cloudWhite(1); } else if (best.k === 'cup') { F.go = 'cup'; F.goT = 0.45; cloudWhite(1); } else { F.go = best.k === 'paper' ? 'paper' : 'leave'; F.goT = 0.45; cloudWhite(1); } }
}
function viewHome(F, dt, inp, was) {
  F.lines.visible = false;
  const c = F.c, K = F.K, M = F.kart.userData.k.userData, u = F.v / 14, side = c.slide, ez = Math.min(1, dt * 8), B = c.boostT > 0 ? 1 : 0; F.lean = (F.lean || 0) + (c.st * (side ? 0.16 : 0.08) * Math.min(1, u) - (F.lean || 0)) * ez; F.dive = (F.dive || 0) + (clamp((was - c.speed) / Math.max(dt, 0.004) / 420, -0.07, 0.1) - (F.dive || 0)) * ez; const land = c.landT > 0 ? Math.sin((1 - c.landT / 0.25) * Math.PI) * c.landK : 0;
  placeOn(F, F.kart, F.s, F.x, c.air + hopHeight(c) - land * 0.07, c.heading, F.lean, F.dive); F.roll = (F.roll || 0) + c.speed * dt / 0.27; for (const w of M.wheels) { w.rotation.order = 'YXZ'; w.rotation.x = F.roll; } for (const w of M.front) w.rotation.y = -c.st * 0.42; if (M.move) M.move({ speed: F.v * 40, st: c.st, slide: side, boostT: c.boostT }, dt); driveKart(F.hero, F.kart.userData.k, c.st, F.t); F.kart.updateMatrixWorld();
  // Blocks that fall, dominoes that wobble, gates that light up.
  if (F.fell && F.tower) { F.fell += dt; for (const q of F.tower) { q.vy -= 26 * dt; q.y += q.vy * dt; q.s += q.vs * dt; q.x += q.vx * dt; q.tip += q.w * dt; const g = 1.3; if (q.y < g) { q.y = g; q.vy = Math.abs(q.vy) > 2 ? -q.vy * 0.35 : 0; q.vs *= 0.55; q.vx *= 0.6; q.w *= 0.4; q.tip += (Math.round(q.tip / (Math.PI / 2)) * Math.PI / 2 - q.tip) * 0.4; } const k = Math.abs(q.x) < 5.5 || F.fell > 4 ? clamp(1 - (F.fell - 1.5) / 0.8, 0.001, 1) : 1; q.m.scale.setScalar(k); q.m.visible = k > 0.01; placeOn(F, q.m, q.s, q.x, q.y, q.a, 0, q.tip); } if (F.fell > 5.5) { for (const q of F.tower) q.m.removeFromParent(); F.tower = null; } }
  for (const g of F.gates) { if (F.stage >= 2 && (F.fell === undefined || F.fell > 0.8)) g.open = Math.min(1, g.open + dt * 1.6); g.veil.material.opacity = g.open * (0.24 + 0.06 * Math.sin(F.t * 2.4 + g.x)); }
  if (F.wave) { const w = F.wave, p = w.t; w.t += dt * 46; const L = F.dom.length; for (let i = 0; i < L; i++) { const a = Math.abs(i - w.n), far = Math.max(w.n, L - w.n), back = 2 * far - a; if (a >= p && a < w.t || back >= p && back < w.t) { F.dom[i].v += 3; if (canPlay() && i % 2 === 0 && Math.abs(F.dom[i].s - F.s) < 60) { voice('triangle', 900 + (i * 53) % 500, 700, 0.03, 0.05, 0, 0.4, 0.001); } } } F.domDirty = true; if (w.t > 2 * L + 4) F.wave = null; }
  if (F.domDirty) { let on = false; F.dom.forEach((q, i) => { q.v += (-q.a * 90 - q.v * 4.5) * dt; q.a += q.v * dt; if (Math.abs(q.a) + Math.abs(q.v) > 0.004) on = true; else q.a = q.v = 0; const f = roadAt(K, q.s, PQ); PM.makeBasis(PV.copy(f.r).negate().clone(), f.u, f.t); PM.setPosition(f.p.x + f.r.x * (SHELF.half + 0.9), f.p.y, f.p.z + f.r.z * (SHELF.half + 0.9)); PM.multiply(sm1.makeRotationX(q.a)); F.domM[i % 5].setMatrixAt(Math.floor(i / 5), PM); }); for (const m of F.domM) m.instanceMatrix.needsUpdate = true; F.domDirty = on || !!F.wave; }
  // Stars on the wood lead to what comes next.
  const to = homeGoal(F), far = to ? Math.hypot(to.s - F.s, to.x - F.x) : 0; for (let i = 0; i < 9; i++) { const k = far > 7 ? ((i + F.t * 1.1) % 9) / 9 : 1, d = 3 + k * Math.min(26, far - 6), a = to ? Math.atan2(to.x - F.x, to.s - F.s) : 0, z = far > 7 ? 0.42 * Math.sin(k * Math.PI) : 0.0001; const f = roadAt(K, F.s + Math.cos(a) * d, PQ); PM.compose(PC.copy(f.p).addScaledVector(f.r, F.x + Math.sin(a) * d).addScaledVector(f.u, 0.09), RTQ.setFromEuler(RTE.set(-Math.PI / 2, 0, F.t + i)), PV.set(z, z, z * 0.3)); F.guide.setMatrixAt(i, PM); } F.guide.instanceMatrix.needsUpdate = true;
  F.lumenGlow.material.opacity = F.talk.line && F.talk.line[0] === 'aria' ? 0.75 + 0.25 * Math.sin(F.t * 14) : 0.4;
  // The camera of a world: behind you, low, looking a little into the bend.
  const cam = F.camera, want = c.speed < -1 ? F.camA : c.course; F.camA += angleOff(F.camA, want) * Math.min(1, dt * (side ? 2.6 : 4.2)); F.zoom = (F.zoom || 0) + (B - (F.zoom || 0)) * Math.min(1, dt * (B ? 7 : 3)); const a = F.camA, back = 6.5 + u * 0.7 + F.zoom, f = roadAt(K, F.s, PF); F.cy = (F.cy || 0) + (c.air - (F.cy || 0)) * Math.min(1, dt * 9);
  const cs = clamp(F.s - Math.cos(a) * back, 0.6, SHELF.gate + 1), cx = clamp(F.x - Math.sin(a) * back, -(SHELF.half + 1.4), SHELF.half + 7); const b = roadAt(K, cs, PQ); PC.copy(b.p).addScaledVector(b.r, cx).addScaledVector(b.u, 3.05 + F.cy * 0.8 + Math.max(0, 5 - Math.hypot(cs - F.s, cx - F.x)) * 0.5); const e = roadAt(K, F.s + Math.cos(a) * 6, PG); PLK.copy(e.p).addScaledVector(e.r, F.x + Math.sin(a) * 6).addScaledVector(e.u, 1.25 + F.cy * 0.8);
  F.shake = Math.max(0, F.shake - dt * 1.1); if (F.shake > 0) { const q = F.shake * F.shake * 2.4; PC.x += wobble(F.t, 1) * q; PC.y += wobble(F.t, 5) * q; } cam.position.copy(PC); cam.up.set(0, 1, 0); cam.lookAt(PLK); const fov = 60 + F.v * 0.4 + F.zoom * 8; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 9); cam.updateProjectionMatrix(); }
  thinOut(F); F.sky.position.copy(cam.position); F.sky.userData.u.E.value.set(clamp(cam.position.x * 0.12, -90, 90), 24, clamp((cam.position.z - 60) * 0.3, -60, 60)); F.sun.target.position.copy(f.p).addScaledVector(f.r, F.x).addScaledVector(f.t, 5); F.sun.position.copy(F.sun.target.position).addScaledVector(F.sunAt, 80); F.sun.target.updateMatrixWorld(); GFX.shadowDue = true;
  F.dust.step(dt); DUST.fov = cam.fov; F.dust.mat.uniforms.L.value = F.dustL ?? 1; if (side && c.air <= 0) { const q = F.kart.position; for (let i = 0; i < 1; i++) F.dust.put(q.x + rand(-0.5, 0.5), q.y + 0.1, q.z + rand(-0.5, 0.5), rand(-1, 1), rand(0.5, 1.4), rand(-1, 1), rand(0.3, 0.5), 0.6, '#cbb48c', 0.4, 2.4); }
  viewFriends(F, dt); driveSound({ kind: 'toy', u: Math.min(1.4, u) * 0.95, throttle: inp.throttle, slide: side ? c.drift : 0, boost: B, air: c.air > 0, ground: 'wood', bend: Math.abs(c.st) * Math.min(1, u), extra: 0.01 }, dt); lullaby(F, dt); raceHud(true); homeHud(F);
}
const RTQ = new THREE.Quaternion(), RTE = new THREE.Euler();
// A small tune of our own from a music box on some other shelf. Three beats, eight bars, and round again.
const LULL = [[0, 784, 262], [1, 659], [2, 698], [3, 784, 330], [5, 1047], [6, 988, 294], [7, 880], [8, 784], [9, 698, 247], [12, 698, 294], [13, 587], [14, 659], [15, 698, 349], [17, 880], [18, 784, 262], [19, 740], [20, 784], [21, 659, 330]];
function lullaby(F, dt) { const b = F.tune; F.tune += dt / 0.46; if (!canPlay() || F.ringT > 0) return; const v = Voice.who ? 0.16 : 0.34; for (const [t, f, low] of LULL) { const n = Math.ceil((b - 3 - t) / 26), at = 3 + t + Math.max(0, n) * 26; if (at >= b && at < F.tune) { musicNote(f, v); if (low) musicNote(low, v * 0.8); } } }
function homeHud(F) {
  const h = document.getElementById('prism-hud'); if (!h) return; let g = h.querySelector('.pr-goal'); if (!g) { g = document.createElement('div'); g.className = 'pr-goal'; h.appendChild(g); const d = document.createElement('div'); d.className = 'pr-do'; h.appendChild(d); }
  const text = F.cheer > 0 ? F.cheerText : F.stage < 6 ? (MAIN_QUEST.find(q => q.id === RATTLE_STEPS[F.stage]) || { text: ['Wind up the tin knight: hold E', 'Drive into a striped tin. Then press Space.', 'Race 1: down the Shelf to the floor', 'Race 2: across the Carpet Sea', 'Race 3: under the bed, before Lights Out'][F.stage] }).text : ''; const key = text + (F.cheer > 0); if (g.dataset.k !== key) { g.dataset.k = key; g.textContent = text.replace(/\bE\b/, K('e')).replace('Space', K(' ')); g.className = 'pr-goal' + (text ? ' on' : '') + (F.cheer > 0 ? ' won' : ''); }
  const d = h.querySelector('.pr-do'), k = F.near && F.go === undefined ? F.near.k : ''; if (d.dataset.k !== k) { d.dataset.k = k; d.className = 'pr-do' + (k ? ' on' : ''); if (k) d.innerHTML = `<svg viewBox="0 0 24 24">${DO_ICONS[k]}</svg><b>${K('e')}</b>`; } d.style.setProperty('--k', clamp(F.windT, 0, 1)); if (!F.item) { const it = h.querySelector('.pr-item'); if (it) toyHud(F, it); } else toyHud(F, h.querySelector('.pr-item'));
}
Object.assign(TRACKS, { home: { title: '', ride: 'toy', half: SHELF.half, high: 190, keys: false, items: false, ticks: false, quiet: true, ground: 'wood', dust: null, dress: homeLay, begin: beginHome, free: stepHome, foes: [], air: { n: 4 }, hold: () => 0, plan: [[SHELF.len, 0, 0, '']] } });
function startHome() { if (RTL.quit) return null; return startRace('home', {}, res => { if (RTL.quit || res.why === 'go') return; if (rattleStage() < 6) RTL.away = true; leaveRattle(); }); }

// ---------- From a world into the toy box, and back ----------

// A save that stands in the middle of the toy box opens there. Whoever left it by hand finds the way at the ship.
function rattleHere() { return RATTLE && (inRattleStep() >= 0 || stepIs('r_flat')); }
function flyToRattle() { if (G.flight || G.warping || G.cine) return false; const next = inRattleStep() >= 0 || stepIs('r_flat'); $('lesson').classList.add('hidden'); guideReset(); saveGame(); G.warping = true; stopMusic(); foldPicture(); setTimeout(() => startRattle(() => { G.warping = false; if (stepIs('to_nocturne') && next) leaveFor('nocturne'); else { startMusic(); R.cam.ready = false; } }), 950); return true; } // the picture folds, three seconds, no Flat Minute
for (const id of ['r_flat', ...RATTLE_STEPS]) OWN_STEPS[id] = { at: () => { const s = shipPos(); return { x: s.x, y: s.y }; }, hint: () => 'The toy box is still there. Press E at the ship.', begin() { RTL.wait = 1.2; }, step(dt) { if (G.flight || G.warping || G.cine || G.dialogue || RTL.away || G.paused) return; RTL.wait = (RTL.wait ?? 1.2) - dt; if (RTL.wait < 0) { RTL.wait = 1.2; flyToRattle(); } } };
const captainRattle = (n, go) => () => captainGo({ step: STEP.done, set: g => { g.rattle = { seen: 1, stage: 6, cup: 0 }; void n; }, film: () => { RTL.quit = false; RTL.onLeave = () => { G.warping = false; startMusic(); }; go(); } });
const R10_EXTRAS = [ // { tab, name, go }: what Captain's mode offers of the races and the toy box (js/captain.js)
  { tab: 'extras', name: 'The Needle Dash: a race with sails', go: () => captainGo({ step: STEP.done, film: () => startRace('needle', {}, () => 0) }) },
  { tab: 'extras', name: 'The Long Back: along the Wyrm', go: () => captainGo({ step: STEP.done, film: () => startRace('wyrm', { calm: true }, () => 0) }) },
  { tab: 'extras', name: 'The toy box: the Shelf', go: captainRattle(0, () => startHome()) },
  { tab: 'extras', name: 'The Bedtime Cup: all three races', go: captainRattle(0, () => cupGo(0)) },
  { tab: 'extras', name: 'Shelf Drop', go: captainRattle(0, () => startRace('shelf', {}, () => startHome())) },
  { tab: 'extras', name: 'Carpet Sea', go: captainRattle(0, () => startRace('carpet', {}, () => startHome())) },
  { tab: 'extras', name: 'Under the Bed', go: captainRattle(0, () => startRace('bed', {}, () => startHome())) },
  { tab: 'films', name: 'Rattle: Lights Out', go: captainRattle(0, () => lightsGo()) },
  { tab: 'extras', name: 'The last run to the star', go: captainRattle(0, () => starGo()) },
];
