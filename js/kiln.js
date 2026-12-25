// Pyra, the chapter in which you have nothing: no ship, no weapons, one egg. You carry ARIA's light in your hand, raise the
// little dragon, and he carries you home. This file plays the steps p_light to p_gate (js/story.js); the crash that begins it
// is js/crash.js, the way home js/ride.js, the ball game js/match.js.
//   kilnFlags(story, step)  what is true at a step: unarmed, zapOut, helmet, newShip (the one place that decides it)
//   remark([who, text]...)  things said in passing, one after the other, never two at once
//   ariaHeld()              her light is in your hand · lampsLeft() how many of its five lamps still burn
//   filmSay(who, text)      somebody speaks inside a film: voice and caption

const KN = { world: null, coals: [], carry: null, say: [], sayT: 0, lamp: null, lampK: 5, view: null };
const kilnChapter = () => stepFrom('p_light') && !stepPast('p_ride') && !storyFlag('crashAgain'); // on Pyra, with the wreck
const kilnSpot = () => (G.planet && G.planet.id === 'pyra' && kilnChapter() && !stepPast('p_leap') ? { x: WAKE.x * PX, y: WAKE.z * PX } : null); // a game saved beside the wreck goes on beside the wreck
const ariaHeld = () => !!G.prog && stepFrom('p_feed') && !stepPast('h_lumen') && !storyFlag('crashAgain') && !storyFlag('ariaBack');
const lampsLeft = () => (KN.lampK = currentStep().lamps === undefined ? 5 : stepIs('p_gate') && (buddyState().big || 0) > 0.5 ? 2 : currentStep().lamps);
const newLumen = () => !!G.prog && storyFlag('newShip');
const padEmpty = () => !!G.planet && !!G.prog && lumenComing() || !!G.planet && !!G.prog && !storyFlag('crashAgain') && !(typeof HC !== 'undefined' && HC.built === G.prog) && (G.planet.id === 'pyra' && kilnChapter() || G.planet.id === 'haven' && stepFrom('h_home') && !stepPast('h_lumen'));
function kilnFlags(s, step) {
  const f = s.flags, set = (k, on) => { if (on) f[k] = true; else delete f[k]; }, in_ = (a, b) => step >= STEP_AT[a] && step <= STEP_AT[b];
  set('unarmed', in_('p_light', 'h_lumen') && !f.crashAgain); set('newShip', step > STEP_AT.h_lumen); set('ariaBack', false);
  if (step > STEP_AT.p_point) f.zapOut = true; if (step > STEP_AT.p_match) f.helmet = true;
}

// ---------- Said in passing ----------

// Between two of them there is a breath of silence, and each belongs to its moment: what would come more than six seconds late is not said at all.
// Lines handed over together follow one another; their moment is the end of the line before. While the next task is announced (js/guide.js) nobody is late: it goes first.
// Two kinds of line are always said: what tells you what to do, and what a later line or the ending builds on. They carry a third thing in their table: is it still to be done, still true, still about this place?
// Such a line goes before everything that waits, is never too late, and falls away only when that is over.
const REMARK = { rest: 0.9, late: 6 };
function remark(...lines) {
  const q = KN.say, L = lines.filter(l => !l[2] || !q.some(w => w[1] === l[1])).map((l, i) => Object.assign([...l], { due: i ? null : G.time, on: G.planet.id })); let at = q.length;
  if (L.length && L[0][2]) for (at = 0; at < q.length && (q[at][2] || at && q[at].due === null);) at++;
  q.splice(at, 0, ...L);
}
const remarksBusy = () => KN.say.length > 0 || G.time < KN.sayT || !!Voice.now;
function stepRemarks() {
  if (Voice.now) KN.sayT = Math.max(KN.sayT, G.time + REMARK.rest); // the silence after a voice begins when it ends
  const q = KN.say, now = G.time, task = (GUIDE.want || GUIDE.task) && !G.cine && !G.dialogue && !G.flight, dt = Math.max(0, now - (KN.was ?? now)); KN.was = now; if (task) for (const l of q) if (l.due !== null) l.due = Math.min(l.due + dt, Math.max(l.due, now));
  if (!q.length || now < KN.sayT || Voice.now || G.cine || G.dialogue || G.flight || GUIDE.want) return;
  const toDo = l => l.on === G.planet.id && l[2](); let gone = false; KN.say = q.filter(l => { if (l.due !== null) gone = l[2] ? !toDo(l) : now - l.due > REMARK.late; else if (l[2]) return toDo(l); return !gone; });
  if (!KN.say.length) return; const [who, text] = KN.say.shift(); if (KN.say.length && KN.say[0].due === null) KN.say[0].due = Infinity; // its turn comes next, however long this one takes
  oddSay(who, text); KN.sayT = now + (Voice.now ? REMARK.rest : 1.2 + Voice.slow(text));
}
function filmSay(who, text) {
  const c = $('cine-cap'), n = CHARACTERS[who]; c.classList.remove('show', 'big'); void c.offsetWidth; c.innerHTML = ''; const b = document.createElement('i'); b.style.color = speakerColor(n.color); b.textContent = n.name + ': '; const s = document.createElement('span'); s.append(b, fillName(text)); c.appendChild(s); c.classList.add('show');
  const film = G.cine; if (film) { const s = film.shots[film.i], left = s.dur - film.t, need = Voice.heard(who, text) ? Voice.clip(who, text).secs + 0.35 : Voice.slow(text); if (need > left) film.pace = clamp(left / need, 0.35, 1); } // the picture waits for the voice, or, if nobody speaks it, for the reader
  return Voice.start(who, text, () => !!G.cine && G.cine === film, 1.2);
}

// ---------- ARIA's light in your hand ----------

function makeAriaLight() { // a round glass the size of a fist, five small lamps in a ring, one line of gold
  const g = new THREE.Group(), glass = new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.55, depthWrite: false }), rim = scanMaterial('#b57e34', 'paint', 1.2, { roughness: 0.4, metalness: 0.5 });
  const ball = mesh(geo('al-ball', () => new THREE.IcosahedronGeometry(0.062, 2)), glass, 0, 0, 0, g); ball.castShadow = false;
  const core = mesh(geo('al-core', () => new THREE.OctahedronGeometry(0.03, 0)), new THREE.MeshBasicMaterial({ color: '#f2fdff' }), 0, 0, 0, g); core.castShadow = false;
  mesh(geo('al-ring', () => new THREE.TorusGeometry(0.082, 0.011, 8, 26)), rim, 0, 0, 0, g); mesh(geo('al-cap', () => new THREE.CylinderGeometry(0.03, 0.045, 0.035, 10)), rim, 0, -0.072, 0, g);
  const lamps = []; for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i / 5 * TAU, l = mesh(geo('al-lamp', () => new THREE.SphereGeometry(0.017, 10, 8)), new THREE.MeshBasicMaterial({ color: '#d8f8ff' }), Math.cos(a) * 0.082, Math.sin(a) * 0.082, 0, g); l.castShadow = false; lamps.push(l); }
  const halo = glow('#9fe8ff', 0.7, 0, 0, 0, g, 0.6); halo.material = halo.material.clone(); g.userData = { lamps, core, glass, halo }; return g;
}
const knV = new THREE.Vector3(), knC = new THREE.Color(), KN_COOL = new THREE.Color('#9fe8ff'), KN_WARM = new THREE.Color('#ff9a4a');
function lightAriaLight(g, n, t) { // n lamps burn; the last one breathes
  const D = g.userData; D.lamps.forEach((l, i) => l.material.color.set(i < n ? '#d8f8ff' : '#18242c')); const k = n > 0 ? 0.5 + 0.1 * n + 0.08 * Math.sin(t * 2.4) : 0.05; D.core.material.color.set(n > 0 ? '#f2fdff' : '#1c2a34'); D.glass.opacity = 0.2 + 0.4 * k; D.glass.color.set(n > 0 ? '#9fe8ff' : '#2c3c46'); D.halo.material.opacity = 0.62 * k; D.halo.visible = n > 0; D.halo.scale.setScalar(0.45 + 0.1 * n);
}
function viewAriaLight(dt) {
  const on = ariaHeld() && !G.cine && R.hero && !G.kart && !(G.player.depth >= SWIM_DEPTH) || KN.lampFilm; if (!on) { if (KN.lamp) KN.lamp.visible = false; return; }
  if (!KN.lamp) KN.lamp = makeAriaLight(); const g = KN.lamp; if (g.parent !== R.scene) R.scene.add(g); g.visible = true; const p = G.player;
  if (KN.lampFilm) { g.position.set(KN.lampFilm.x, KN.lampFilm.y - hillAt(KN.lampFilm.x, KN.lampFilm.z), KN.lampFilm.z); g.scale.setScalar(KN.lampFilm.s || 1.3); }
  else if (firstPerson() || !R.hero.visible) { const c = R.camera; knV.set(-0.34, -0.23, -0.62).applyQuaternion(c.quaternion).add(c.position); knV.y += Math.sin(viewTime() * (p.moving ? 9 : 2)) * 0.008; g.position.copy(knV); g.position.y -= hillAt(knV.x, knV.z); g.quaternion.copy(c.quaternion); g.scale.setScalar(1); }
  else { const u = R.hero.userData, h = u.hands && u.hands[1]; if (h) { R.hero.updateMatrixWorld(true); h.getWorldPosition(knV); } else knV.set(p.x / PX, 0.9, p.y / PX); g.position.copy(knV); g.position.x += Math.cos(p.angle) * 0.08; g.position.z += Math.sin(p.angle) * 0.08; g.quaternion.copy(R.camera.quaternion); g.scale.setScalar(1.35); }
  lightAriaLight(g, KN.lampFilm && KN.lampFilm.n !== undefined ? KN.lampFilm.n : lampsLeft(), viewTime());
}
// On Pyra there is no sun: you walk in the light of what you carry and of who walks beside you. As he grows, so does the circle.
function viewKilnLight() {
  if (WALK.glove && WALK.glove.g.visible) return; // the one light over the empty hand: js/walk.js, handLight
  if (G.planet && G.planet.id === 'nocturne' && !G.title) { viewLanternLight(); return; }
  if (!G.planet || G.planet.id !== 'pyra' || G.title) { if (R.lantern.distance !== 18) { R.lantern.distance = 18; R.lantern.color.set('#9fe8ff'); } return; }
  const p = G.player, x = p.x / PX, z = p.y / PX, L = R.lantern, d = kilnWith() ? Math.hypot(DG.x - x, DG.z - z) : 99, small = kilnAge() === 1, warm = d < 16 ? clamp((kilnSize() - 0.05) * 1.5, small ? 0.42 : 0.4, 0.85) * (1 - d / 16 * 0.5) : 0, cool = ariaHeld() ? 0.35 + lampsLeft() * 0.13 : 0.55, k = warm / (warm + cool);
  L.color.copy(knC.copy(KN_COOL).lerp(KN_WARM, k)); L.distance = 17 + 22 * warm; L.intensity = (small ? 1.0 : 1.0 + warm * 2.2) * (0.96 + 0.04 * Math.sin(viewTime() * 7.3)); const m = d < 16 && !small ? k * 0.35 : 0; L.position.set(mix(x, DG.x, m), (small ? 3 : 2.7 + warm * 2.4) + hillAt(x, z), mix(z, DG.z, m));
}

// ---------- Glowing coals ----------

const COAL_AT = [[9.4, 28.6], [18.3, 31.4], [16.2, 36.2], [11.4, 37.6], [14.6, 42.4]], LEDGE = { x: 35.5, z: 10.2 };
function makeCoal(size = 1) {
  const g = new THREE.Group(), hot = mesh(geo('coal', () => { const q = sculpt(new THREE.IcosahedronGeometry(0.16, 2), 0.3, 3, 4); return q; }), new THREE.MeshBasicMaterial({ color: '#ff7a24' }), 0, 0, 0, g); hot.castShadow = false;
  const crust = mesh(geo('coal-crust', () => { const list = [], r = seededRandom(12); for (let i = 0; i < 9; i++) { const a = r() * TAU, b = Math.acos(r() * 2 - 1); list.push(placed(new THREE.IcosahedronGeometry(0.07 + r() * 0.03, 0), Math.sin(b) * Math.cos(a) * 0.125, Math.cos(b) * 0.125, Math.sin(b) * Math.sin(a) * 0.125, r() * 3, r() * 3)); } return mergeAll(list); }), scanMaterial('#2a2220', 'stone', 1, { roughness: 1 }), 0, 0, 0, g);
  const h = glow('#ff8a34', 1.5, 0, 0.05, 0, g, 0.8); h.material = h.material.clone(); g.scale.setScalar(size); g.userData = { hot, halo: h, crust }; return g;
}
function coalHeat(g, k) { g.userData.hot.material.color.set('#2a1a16').lerp(knC.set('#ff7a24'), k); g.userData.halo.material.opacity = 0.8 * k; g.userData.halo.visible = k > 0.03; }
// A crack in the ground with something hot in it: where coals come from.
function crackPatch(x, z, r, seed) {
  const list = [], q = seededRandom(seed); for (let i = 0; i < 5; i++) { let a = i / 5 * TAU + q() * 0.8, X = x, Z = z, w = 0.085 * r; for (let k = 0; k < 4; k++) { const l = r * (0.2 + q() * 0.16), nx = X + Math.cos(a) * l, nz = Z + Math.sin(a) * l, m = placed(new THREE.BoxGeometry(l * 1.1, 0.012, w), (X + nx) / 2, 0.02, (Z + nz) / 2, 0, -a, 0); list.push(m); X = nx; Z = nz; a += (q() - 0.5) * 1.3; w *= 0.66; } }
  const m = new THREE.Mesh(mergeAll(list), neon('#ff5a1a')); m.receiveShadow = false; return m;
}
function layCoals() {
  if (KN.coals.length && KN.coalWorld === R.world) return; KN.coals = []; KN.carry = null; KN.coalWorld = R.world;
  COAL_AT.forEach(([x, z], i) => { const g = makeCoal(), s = blockedAt(x * PX, z * PX, 20) ? freeSpot(x * PX, z * PX, 120) : null, X = s ? s.x / PX : x, Z = s ? s.y / PX : z; g.position.set(X, 0.16, Z); R.world.add(g, crackPatch(X, Z, 1.5, i + 3)); KN.coals.push({ g, x: X, z: Z, st: 'ready', t: 0 }); });
}
const nearestCoal = () => { const p = G.player, r = KN.coals.filter(c => c.st === 'ready'); return r.length ? r.reduce((a, b) => (Math.hypot(b.x - p.x / PX, b.z - p.y / PX) < Math.hypot(a.x - p.x / PX, a.z - p.y / PX) ? b : a)) : null; };
function handPoint() { const u = R.hero && R.hero.userData, h = u && u.hands && R.hero.visible && !firstPerson() ? u.hands : null, p = G.player; if (!h) return knV.set(p.x / PX + Math.cos(p.angle) * 0.6, 1.05, p.y / PX + Math.sin(p.angle) * 0.6); R.hero.updateMatrixWorld(true); h[1].getWorldPosition(knV); return knV; }
function viewCoals(dt) {
  if (KN.coalWorld !== R.world) { KN.coals = []; KN.carry = null; return; }
  for (const c of KN.coals) {
    if (c.st === 'held') { // from one hand to the other: it is hot
      const p = G.player, s = Math.sin(viewTime() * 9), h = Math.abs(Math.cos(viewTime() * 9)), f = 0.42; c.g.visible = true; c.g.position.set(p.x / PX + Math.cos(p.angle) * f - Math.sin(p.angle) * s * 0.24, 1.0 + h * 0.36, p.y / PX + Math.sin(p.angle) * f + Math.cos(p.angle) * s * 0.24); c.g.rotation.x += dt * 7; c.g.scale.setScalar(0.62); coalHeat(c.g, clamp((20 - c.t) / 8, 0.15, 1)); if (Math.random() < dt * 8) sparks(c.g.position.x * PX, c.g.position.z * PX, '#ffa04a', 1, 1.1, 0, 0, 0.3); }
    else if (c.st === 'cold') { c.g.visible = true; c.g.position.set(c.x, 0.16, c.z); c.g.scale.setScalar(1); coalHeat(c.g, clamp((c.t - 7) / 3, 0, 1)); }
    else if (c.st === 'ready') { c.g.visible = true; c.g.position.set(c.x, 0.17 + Math.sin(viewTime() * 2 + c.x) * 0.02, c.z); c.g.scale.setScalar(1.15); coalHeat(c.g, 0.85 + 0.15 * Math.sin(viewTime() * 3.1 + c.z)); if (Math.random() < dt * 2) sparks(c.x * PX, c.z * PX, '#ffa04a', 1, 0.3, 0, 0, 0.5); }
    else c.g.visible = false;
  }
}

// ---------- The steps ----------

OWN_STEPS.p_light = {
  at: () => WK.at && { x: WK.lamp.x * PX, y: WK.lamp.z * PX }, hint: () => 'Go to the blue light, and press ' + K('e') + '.',
  begin() { KN.beep = 2; },
  step(dt) {
    const L = WK.lamp, p = G.player, d = Math.hypot(p.x / PX - L.x, p.y / PX - L.z); if ((KN.beep -= dt) <= 0) { KN.beep = d > 14 ? 2.2 : 3.4; if (AUDIO.ctx && NATURE.out) { voice('sine', 1320, 1318, 0.18, 0.05, 0, 0, 0.01); voice('sine', 1760, 1758, 0.22, 0.04, 0.16, 0, 0.01); } R.rings.push({ x: L.x * PX, y: L.z * PX, r: 0, max: 70, life: 0.9, color: '#9fe8ff' }); }
    if (d < 2.5) G.nearPlace = { kind: 'odd', text: 'take ARIA\'s light', use: () => { G.player.angle = Math.atan2(L.z - p.y / PX, L.x - p.x / PX); sfx('quest'); bell(523.25, 0.6); bell(783.99, 0.5, 0.15); burst(L.x * PX, L.z * PX, '#bff4ff', 24, 1); WK.taken = true; completeStep(); } };
  },
};

OWN_STEPS.p_feed = {
  at: () => { if (KN.carry) return kilnWith() ? { x: DG.x * PX, y: DG.z * PX } : null; const c = nearestCoal(); return c && { x: c.x * PX, y: c.z * PX }; },
  hint: () => (KN.carry ? 'Hold still. He is coming!' : 'Walk over a glowing coal to pick it up.'),
  begin() { layCoals(); KN.eatT = 0; },
  step(dt) {
    const p = G.player, x = p.x / PX, z = p.y / PX, st = G.prog.story, need = currentStep().count; layCoals();
    for (const c of KN.coals) { if (c.st === 'cold' && (c.t += dt) > 10) { c.st = 'ready'; c.t = 0; } if (c.st === 'ready' && !KN.carry && !KN.eatT && Math.hypot(c.x - x, c.z - z) < 1.05) { c.st = 'held'; c.t = 0; KN.carry = c; sfx('pickup'); if (AUDIO.ctx && NATURE.out) hiss(0.5, 0.12, 'highpass', 3000, 5000, 0, 0, 0.7); if (!KN.hot) { KN.hot = 1; toast('Hot. Hot. Hot.', '#fff', 3500, true); } mrrpKiln(1.2); } }
    const c = KN.carry; if (c) {
      if ((c.t += dt) > 20) { c.st = 'cold'; c.t = 0; KN.carry = null; toast('It went cold. There are more.', '#fff', 4000, true); if (AUDIO.ctx && NATURE.out) hiss(0.8, 0.2, 'lowpass', 1800, 300, 0, 0, 0.7); return; }
      DG.lure = { x: x + Math.cos(p.angle) * 1.15, z: z + Math.sin(p.angle) * 1.15, face: true };
      if (kilnWith() && c.t > 0.7 && Math.hypot(DG.x - x, DG.z - z) < 2.1) { c.st = 'gone'; KN.carry = null; KN.eatT = 1.5; dragonDo('eat', 'happy', true); DG.lure = null; kilnChew(); const b = buddyState(); b.fed = Math.min(3, (b.fed || 0) + 1); st.count++; DG.puffShow = 1.1; saveGame(); }
    }
    if (KN.eatT > 0 && (KN.eatT -= dt) <= 0) { KN.eatT = 0; if (st.count >= need) completeStep(); else if (st.count === 1) setGoal(false, 0); }
  },
};
function mrrpKiln(k = 1) { if (!AUDIO.ctx || !NATURE.out) return; voice('sawtooth', 620, 880, 0.14, 0.05 * k, 0, 0, 0.02); voice('triangle', 700, 1040, 0.2, 0.09 * k, 0.05, 0, 0.02); }
function kilnChew() { if (AUDIO.ctx && NATURE.out) { for (let i = 0; i < 3; i++) hiss(0.09, 0.4, 'bandpass', 2600 - i * 300, 900, i * 0.17, 0, 1.4); voice('sine', 90, 60, 0.5, 0.3, 0.55, 0, 0.05); } burst(DG.x * PX, DG.z * PX, '#ffb060', 22, 0.4); sparks(DG.x * PX, DG.z * PX, '#ff9a3a', 18, 0.4, 0, 0, 1); flashLight(DG.x * PX, DG.z * PX, '#ff9a3a', 5); }

// Two imps come out for the coals. The first thing you ever fight without a weapon.
OWN_STEPS.p_point = {
  at: () => { const e = G.enemies.filter(q => q.lesson && !q.dead)[0]; return e && { x: e.x, y: e.y }; }, hint: () => `Look at an imp, then click, or press ${K('x')}.`,
  begin() {
    const p = G.player, x = p.x / PX, z = p.y / PX, left = Math.max(1, currentStep().count - G.prog.story.count), Z = ZONE_BY_ID.dragon_spire; G.enemies = G.enemies.filter(e => !e.lesson && !(e.type.id === 'imp' && dist(e.x, e.y, p.x, p.y) < 900)); KN.quietT = 0; KN.free = false; KN.after = 0; FR.said = 1;
    for (let i = 0; i < left; i++) { let s = null; for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3]) { const u = p.x + Math.cos(p.angle + a + (i - 0.5) * 0.34) * 300, v = p.y + Math.sin(p.angle + a + (i - 0.5) * 0.34) * 300; if (!blockedAt(u, v, 26) && walkLine(p.x, p.y, u, v) && clearLine(p.x, p.y, u, v)) { s = [u, v]; break; } } s = s || [p.x + 160, p.y + i * 60]; const e = makeEnemy(ENEMY_TYPES.imp, Z, s[0], s[1], { lesson: true, spawnT: 0.5 + i * 0.35 }); e.hp = e.maxHp = Math.max(8, Math.round(e.maxHp * 0.45)); e.face = Math.atan2(p.y - e.y, p.x - e.x); e.atkCd = 2.5; G.enemies.push(e); burst(s[0], s[1], '#ff9a4a', 16, 0.5); }
    sfx('tell', 0.7);
  },
  step(dt) {
    const p = G.player, st = G.prog.story, live = G.enemies.filter(e => e.lesson && !e.dead), down = currentStep().count - live.length; p.hp = Math.max(p.hp, maxHp() * 0.3);
    if (!KN.free) { KN.quietT += dt; if (FR.order || KN.quietT > 6) { if (!FR.order) { const s = currentStep(); remark([...s.say, () => currentStep() === s]); } KN.free = true; } } // until then he waits for your word
    if (down > st.count) { st.count = down; if (down === 1) { remark(['aria', 'Small, hungry, on fire, and on our side.']); KN.zapT = 2.6; } }
    if (KN.zapT > 0 && (KN.zapT -= dt) <= 0) sootyFriend();
    if (!live.length) { KN.after += dt; if (KN.after > 2.2 && !(KN.zapT > 0) && (!remarksBusy() || KN.after > 8)) { KN.zapT = 0; completeStep(); } }
  },
};
const kilnWaits = () => stepIs('p_point') && !KN.free; // he does not attack before you have told him to (js/dragon.js)
function sootyFriend() { // if you made a small electric friend on Glacius: it was asleep in the hold
  const b = buddyState(); G.prog.story.flags.zapOut = true; if (b.zap !== 4) return; const w = WK.at ? [WK.at.x + 0.6, WK.at.z - 1.8] : [G.player.x / PX, G.player.y / PX];
  buddyTo('follow', w[0] * PX, w[1] * PX); const s = freeSpot(BD.x, BD.y, 90, 10); if (s) { BD.x = s.x; BD.y = s.y; } BD.soot = 1; BD.fluff = 1.6; BD.tail = 2; buddyClip('startle', true); yelp(); sfx('thump', 0.6); burst(BD.x, BD.y, '#3a302c', 40, 0.8); for (let i = 0; i < 6; i++) puff(BD.x + rand(-20, 20), BD.y + rand(-20, 20), '#2a2422', 0.5); FR.ready.zap = 1;
  remark(['aria', 'Oh. The small one was asleep in the hold. It is not white any more.']); saveGame();
}

// The Dragon's Chair. He will not jump, but he cannot let a coal go.
const willNotJump = () => { const n = G.prog.story.count; return ['aria', 'He will not jump. Throw the coal. He cannot help himself.', () => stepIs('p_leap') && G.prog.story.count === n]; };
OWN_STEPS.p_leap = {
  at: () => ({ x: LEDGE.x * PX, y: LEDGE.z * PX }), hint: () => (KN.onLedge ? `Press ${K('e')} to throw the coal.` : 'Climb up to the ledge.'),
  begin() {
    KN.onLedge = false; KN.waitT = 0; if (!KN.ledge || KN.ledgeWorld !== R.world) { KN.ledgeWorld = R.world; KN.ledge = makeCoal(1.2); R.world.add(KN.ledge); }
    KN.ledge.position.set(LEDGE.x, 0.2, LEDGE.z); KN.ledge.visible = true;
    if (!PAWS.some(q => q.id === 'ledge' && q.world === R.world)) PAWS.push({ id: 'ledge', world: R.world, x: LEDGE.x * PX, y: LEDGE.z * PX, r: 230, when: () => stepIs('p_leap'), use: () => { if (KN.onLedge) throwCoal(); } });
  },
  step(dt) {
    const p = G.player, d = Math.hypot(p.x / PX - LEDGE.x, p.y / PX - LEDGE.z), near = d < 4.2; coalHeat(KN.ledge, 0.75 + 0.25 * Math.sin(G.time * (KN.waitT > 15 ? 12 : 3)));
    if (near && !KN.onLedge) { KN.onLedge = true; KN.waitT = 0; if (!KN.told) { KN.told = 1; remark(willNotJump()); } mrrpKiln(0.8); }
    if (d > 9) KN.onLedge = false; if (!KN.onLedge) return;
    DG.lure = { x: LEDGE.x + 1.3, z: LEDGE.z - 0.4, look: [LEDGE.x + 2, LEDGE.z - 9] }; KN.waitT += dt; // he looks down, and does not like it
    if (KN.waitT > 15) { KN.waitT = 4; remark(willNotJump()); }
    if (d < 4.4) G.nearPlace = { kind: 'odd', text: 'throw the coal over the edge', use: throwCoal };
  },
};
function throwCoal() {
  if (G.cine || !stepIs('p_leap')) return; const n = G.prog.story.count, st = G.prog.story, step = currentStep(); KN.ledge.visible = false; FR.waveT = 0;
  leapFilm(n, () => { st.count = n + 1; KN.ledge.visible = true; KN.waitT = 0; if (st.count >= step.count) { buddyState().kiln = Math.max(2, kilnAge()); dragonTo('follow', { x: DG.x, z: DG.z, y: DG.y, a: DG.a, k: DG.k }); completeStep(); } else { dragonTo('follow', { x: DG.x, z: DG.z, y: DG.y, a: DG.a, k: DG.k }); saveGame(); } });
}
// n: 0 he falls, and opens his wings · 1 he flies · 2 he comes back as big as a pony
function leapFilm(n, done) {
  const p = G.player, x0 = LEDGE.x, z0 = LEDGE.z, y0 = terrainY(x0, z0), far = [9, 13, 17][n], dir = 0.12, dx = Math.sin(dir), dz = -Math.cos(dir), small = kilnSize(), big = n === 2, D = [6.6, 4.6, 6.2][n], once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } };
  if (!DG.view) { done(); return; }
  p.x = (x0 - 1.1) * PX; p.y = (z0 + 0.7) * PX; p.angle = Math.atan2(dz, dx); input.keys.clear(); p.dashT = 0; R.cam.yaw = p.angle;
  const coal = makeCoal(1.1); R.scene.add(coal); DG.film = true; dragonTo('film', { x: x0 + 1.2, z: z0 - 0.1, y: 0, a: Math.atan2(dx, dz), k: small }); dragonClip('idle', false, 0.1);
  const T0 = 0.1, T1 = 0.24, T2 = [0.36, 0.34, 0.33][n], T3 = 0.84; // thrown · he jumps · wings open · back over your head
  const fall = Math.max([-2.0, -2.2, -2][n], 1.4 + Math.max(-4.6, terrainY(x0 + dx * far * 0.62, z0 + dz * far * 0.62)) - y0), S = { x: 0, y: 0, z: 0 }, gold = () => { const b = DG.bones && DG.bones.fire; if (b) { b.getWorldPosition(knV); return knV; } return knV.set(DG.x, DG.y + 0.4, DG.z); };
  const path = t => { // where he is, relative to the ledge
    if (t < T1) return [1.2, 0, 0]; if (t < T2) { const k = (t - T1) / (T2 - T1); return [1.2 + dx * far * 0.62 * k, 0.9 * Math.sin(Math.min(1, k * 3.4) * Math.PI) * (k < 0.3 ? 1 : 0) + fall * Math.pow(k, 1.9), dz * far * 0.62 * k]; }
    if (t < T3) { const k = (t - T2) / (T3 - T2), e = easeIO(k), a = e * (n === 1 ? Math.PI * 1.5 : Math.PI * 1.12), r = [5, 7.5, 8][n]; return [1.2 + dx * far * 0.62 + Math.sin(a) * r * 0.9, mix(fall, [4.4, 5.2, 7.5][n], Math.min(1, e * 1.35)), dz * far * 0.62 * (1 - e) - Math.sin(a * 0.5) * r * 0.5 + 3.4 * e]; }
    const k = easeIO((t - T3) / (1 - T3)), A = path(T3 - 1e-4), x = big ? 3.1 : 1.6, z = big ? 1.4 : 0.6; return [mix(A[0], x, k), mix(A[1], 0, k * k), mix(A[2], z, k)];
  };
  let lx = x0, lz = z0, ly = 0;
  const back = filmClears([[x0 - 4.6, z0 - 1.4, 3.6], [x0 - 2, z0 - 3.4, 3]]); // no rock between you and him
  const shot = { dur: D, fov: 50, start: () => { sfx('swing', 0.7); },
    tick: (t, dt) => {
      const q = path(t); DG.x = x0 + q[0]; DG.z = z0 + q[2]; DG.y = Math.max(q[1] < 0 ? -20 : 0, y0 + q[1] - hillAt(DG.x, DG.z)); S.y = q[1]; const vx = DG.x - lx, vz = DG.z - lz, vy = S.y - ly, h = Math.hypot(vx, vz); lx = DG.x; ly = S.y; lz = DG.z; const grow = big ? easeIO(clamp((t - 0.45) / 0.4, 0, 1)) : 0; DG.k = mix(small, KILN_SCALE[2], grow); DG.look = grow > 0.4 ? 1 : 0;
      if (t < T1) { dragonClip('idle', false, 0.1); DG.a = Math.atan2(dx, dz); DG.y = Math.abs(Math.sin(t * 60)) * 0.12 * (t > 0.12 ? 1 : 0); }
      else if (t < T2) { DG.pitch = n === 0 ? (t - T1) * 26 : 0.7; DG.roll = n === 0 ? (t - T1) * 11 : 0; if (n) dragonDo(t < T1 + 0.09 ? 'leap' : 'fly', 'fly', false, 0.1); at('j', () => mrrpKiln(1.6)); }
      else { DG.pace = 1.9 - (big ? 0.7 : 0); dragonClip(t > T3 + 0.06 ? 'land' : 'fly', t > T3 + 0.06, 0.12); if (h > 0.001) DG.a = lerpAngle(DG.a, Math.atan2(vx, vz), Math.min(1, dt * 9)); DG.pitch += (clamp(-vy / Math.max(h, 0.02), -0.8, 0.8) * 0.6 - DG.pitch) * Math.min(1, dt * 9); DG.roll += (0.35 * Math.sin(t * 9) - DG.roll) * Math.min(1, dt * 6);
        at('w', () => { sfx('rushUp', 0.5); shakeCamera(3); if (n === 0) filmSay('aria', 'He is flying! Look at him! He has dropped it. He has it again. He is flying!'); if (n === 0) scoreCue('victory', { soft: true }); if (big && AUDIO.ctx && NATURE.out) voice('sine', 40, 74, 2.2, 0.4, 0, 0, 0.4); }); }
      if (big && t > 0.96) at('l', () => { shakeCamera(16); sfx('thump', 1); shockwave(DG.x * PX, DG.z * PX, 0.8); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; puff((DG.x + Math.cos(a) * 1.5) * PX, (DG.z + Math.sin(a) * 1.5) * PX, '#8a766c', 0.3); } });
      // The coal: a long throw, down past the edge, and then it is in his mouth.
      const c = t - T0; if (t < T0) coal.position.set(p.x / PX + Math.cos(p.angle) * 0.4, 1.5 + t * 4, p.y / PX + Math.sin(p.angle) * 0.4); else if (t < T2 + 0.1) { const k = c * D; coal.position.set(x0 + dx * k * 5.4, 1.9 + 3.6 * k - 4.4 * k * k, z0 + dz * k * 5.4); } else { const g = gold(); coal.position.lerp(g, Math.min(1, dt * 14)); coal.position.y -= 0; }
      if (t > 0.985) coal.visible = false; coal.position.y -= 0; sparks(coal.position.x * PX, coal.position.z * PX, '#ffa04a', 1, Math.max(0.1, coal.position.y), 0, 0, 0.3);
    }, end: () => { },
    at: (t, pos, look) => { // from beside the ledge, a little over the abyss, so that both of you are in the picture
      shot.fov = mix(50, big ? 44 : 33, easeIO(clamp((t - T2) * 4, 0, 1)) * (1 - easeIO(clamp((t - T3) * 7, 0, 1)))); // the lens follows him: he is small
      const k = easeIO(t), s = big ? 0.94 : 1; pos.set(x0 - 5.5 * s + k * 0.5, y0 + (big ? 2.3 : 1.5) + k * 0.7, z0 - 1.2 + k * 1.6); const f = clamp((t - T1) * 6, 0, 1), y = y0 + (S.y > 0 ? S.y : S.y * 0.8); look.set(mix(x0 + 1.4, mix(x0 + 1, DG.x, 0.85), f), mix(y0 + 0.7, y + 0.5, f), mix(z0 - 2.6, mix(z0 - 1.5, DG.z, 0.85), f)); } };
  playCine([shot], () => { back(); R.scene.remove(coal); DG.film = false; DG.x = x0 + (big ? 3.1 : 1.6); DG.z = z0 + (big ? 1.4 : 0.6); DG.y = 0; DG.pitch = DG.roll = 0; DG.k = big ? KILN_SCALE[2] : small; DG.look = undefined; p.angle = Math.atan2(dz, dx); R.cam.ready = false; if (!big) kilnChew(); done(); }, { rare: true });
}

// The ball game belongs to js/match.js.
OWN_STEPS.p_match = {
  at: () => ({ x: 88 * PX, y: 104 * PX }), hint: () => !matchOn() ? KN.match ? 'Stay here. It goes on in a moment.' : 'Go to the round field in the Ember Wastes.' : MT.M && (MT.M.golden || MT.M.need === 1) ? 'The next goal wins. Click, or press SPACE, to kick.' : 'First to three goals. Click, or press SPACE, to kick.',
  begin() { KN.match = false; },
  step() {
    const p = G.player; if (KN.match || typeof startMatch !== 'function') return; if (Math.hypot(p.x / PX - 88, p.y / PX - 104) > 9.5) return; KN.match = true; const run = R.world;
    startMatch({ x: 88, z: 104, onEnd: () => { if (R.world !== run || !stepIs('p_match')) return; KN.match = false; G.prog.story.flags.helmet = true; completeStep(); } });
  },
  skip() { if (typeof matchSkip !== 'function' || !matchSkip()) completeStep(); },
};

// Time runs fast near the Gate: he grows with every step you take towards it, and never shrinks.
const RIM = { x: 112, z: 62 };
OWN_STEPS.p_gate = {
  at: () => ({ x: RIM.x * PX, y: RIM.z * PX }), hint: () => `${trailSay()}.`,
  begin() { const p = G.player; KN.gate0 = Math.max(30, Math.hypot(p.x / PX - RIM.x, p.y / PX - RIM.z)); KN.stage = Math.floor((buddyState().big || 0) * 4); },
  step(dt) {
    const p = G.player, b = buddyState(), d = Math.hypot(p.x / PX - RIM.x, p.y / PX - RIM.z), was = b.big || 0; b.big = Math.max(was, clamp((KN.gate0 - d) / (KN.gate0 - 7), 0, 1)); // the way there bends, so only getting nearer counts
    const s = Math.floor(b.big * 4); if (s > KN.stage) { KN.stage = s; sfx('thump', 0.3 + s * 0.12); shakeCamera(2 + s * 2); dragonRoar(0.35); GV.shine = 0.5; burst(DG.x * PX, DG.z * PX, '#ff9a4a', 16, 1); if (s === 2) remark(['aria', 'He was the size of a cat this morning. Do not buy him shoes. Two lamps.']); saveGame(); }
    if (d < 5.2 && kilnWith()) { b.big = 1; dragonGrown(() => { b.kiln = 3; saveGame(); completeStep(); }); }
  },
};

// ---------- Every frame ----------

function stepKiln(dt) { // before the friends move
  if (KN.world !== R.world) { KN.world = R.world; KN.say.length = 0; KN.carry = null; KN.zapT = 0; KN.told = 0; KN.match = false; }
  stepRemarks(); stepForge(); if (G.planet.id !== 'pyra' || G.cine || G.dialogue || !kilnChapter()) return;
  // The way down to the camp: his small cousins lower their heads, and then one who does not.
  const h = G.prog.kiln || (G.prog.kiln = {}); if (h.bow && h.brute && !stepIs('p_camp')) return; const p = G.player;
  for (const e of G.enemies) { if (e.dead) continue; const d = dist(e.x, e.y, p.x, p.y); if (e.type.id === 'syndicate_brute' && stepIs('p_camp')) e.tough = 0.4; // the first real fight without a weapon should be one
    if (!h.bow && e.bow > 0.8 && d < 560) { h.bow = 1; remark(['aria', 'They are bowing. Not to you. To him.']); } if (!h.brute && stepIs('p_camp') && e.type.id === 'syndicate_brute' && d < 620) { h.brute = 1; remark(['aria', 'A big one. Keep moving, and let him do the biting.', () => stepIs('p_camp') && !e.dead]); } }
}
function viewKiln(dt) {
  viewCoals(dt); viewWreck(dt); viewForge(dt); if (KN.ledge && KN.ledgeWorld === R.world && !stepIs('p_leap')) KN.ledge.visible = false;
}
function hudLamps() { const el = $('hud-lamps'); if (!el) return; const on = ariaHeld(), n = on ? lampsLeft() : -1; if (el._n === n) return; el._n = n; el.classList.toggle('hidden', !on); if (on) el.innerHTML = '<b>ARIA</b>' + Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); }
