// What do I do now? A child of seven should never have to ask twice. For every step of the story there is one short line, spoken
// by a friend (say in js/story.js), the same words written large for a moment beside the map (their only place on the screen), a trail of small lights along the ground to the place, and a
// "you did it" when it is done. R says it all again; so does the game itself after a while without progress, or a long pause.

const GUIDE = { want: null, wait: 0, shown: 0, idle: 0, key: '', best: 1e9, said: 0, pausedAt: 0, grid: null, field: null, path: [], pathT: 0, view: null, k: 0, flash: 0 };

// How to do it, in a handful of words.
function stepHint(step) {
  const e = K('e');
  switch (step.type) {
    case 'talk': return `Walk up to ${CHARACTERS[step.npc].name}, then press ${e}`;
    case 'kill': return 'Click, or press SPACE, to strike';
    case 'collect': return `Beat them, then walk over the ${step.item.toLowerCase()} to take it`;
    case 'reach': return trailSay();
    case 'activate': return `Stand next to it, press ${e}, and stay close`;
    case 'boss': return walkOwed() ? '' : 'Red ground is danger: roll away with SHIFT'; // Voss walks beside you first (js/walk.js)
    case 'ship': return `Walk up to the ship, then press ${e}`;
    case 'travel': return `Walk up to the ship, then press ${e}`;
    case 'own': { if (step.hint) return step.hint(); const o = OWN_STEPS[step.id] || {}; return o.hint ? o.hint() : ''; }
  }
  return '';
}

// ---------- The card and the voice ----------

const goalText = step => { const o = step.type === 'own' && OWN_STEPS[step.id]; return leadNow(step) || o && o.now && o.now() || step.text; }; // what the task is now: a step with several parts names the next one

// Asked for now, shown as soon as nobody speaks and no film runs.
function setGoal(speak = true, wait = 0.5) { GUIDE.want = { speak }; GUIDE.wait = wait; GUIDE.idle = 0; }
function showGoal(speak) {
  const step = goalStep(), pro = G.prologue; if (!pro && step === currentStep() && (step.type === 'done' || G.prog.story.step > STEP.keys)) return;
  if (hushed()) { GUIDE.want = { speak }; GUIDE.wait = 1; return; } const el = $('hud-quest'); el.classList.remove('now'); void el.offsetWidth; el.classList.add('now'); questBoxAt = -9; GUIDE.shown = 6; GUIDE.flash = 8;
  const say = pro ? PROLOGUE_SAY : step.say; if (speak && say) { const v = Voice.now; Voice.aside(say[0], say[1]); GUIDE.task = !!Voice.now && Voice.now !== v; }
}
const PROLOGUE_SAY = ['mira', 'Robots! Look around with the mouse, and click to hit them. You can do it, {name}!'];
function goalSmall() { $('hud-quest').classList.remove('now'); questBoxAt = -9; }
function guideReset() { CALLER.said = {}; Object.assign(GUIDE, { want: null, shown: 0, idle: 0, key: '', k: 0, path: [], field: null, pausedAt: 0, slowKey: '', slowT: 0 }); goalSmall(); clearTimeout(sayDone.t); clearTimeout(banner.t); $('did').classList.add('hidden'); $('flight-log').classList.add('hidden'); } // a game begins, or the ship leaves
function whatNow() { // R
  if (G.running && G.flight && !G.paused) { G.flight.helpTill = (G.flight.t || 0) + 7; return; } if (G.kart) G.kart.helpTill = G.kart.inT + 7; // the keys of the vehicle as well
  if (!G.running || G.cine || G.dialogue || G.flight || G.paused) return; if (WALK.on) { walkAsk(); return; } Voice.stop(); GUIDE.idle = 0; GUIDE.want = null; wakeHud(8); showGoal(true);
  if (!G.prologue && goalStep().type === 'done') toast('The story is over. Now you can fly wherever you like.', '#ffd98a');
}
// "Done", and what: never across a name card. It waits until that is gone.
function sayDone(text) {
  clearTimeout(sayDone.t); const rest = CARD.until - performance.now(); if (rest > 0) { sayDone.t = setTimeout(() => { if (G.running) sayDone(text); }, rest + 80); return; }
  $('did-text').textContent = titleText(text); const el = $('did'); el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => { el.classList.add('hidden'); questBoxAt = -9; }, 3600);
}
function cheer(step) {
  if (!step.win) return; if (step.reward && step.reward.key) { clearTimeout(sayDone.t); sayDone.t = setTimeout(() => { if (G.running && !CARD.next && performance.now() >= CARD.until) sayDone(step.win); }, 120); } else sayDone(step.win); // a Star Key has its own card: if that comes at once, it says it
  goalSmall(); GUIDE.shown = 0; if (AUDIO.ctx && NATURE.out) [523, 659, 784, 1047].forEach((f, i) => voice('triangle', f, f, 0.5, 0.13, i * 0.1, 0, 0.01));
}

// ---------- The story so far ----------

// Leading by the hand (js/breakin.js uses it on Stargazer and Explorer): no way made for 15 seconds, and the line comes again; for 40, and the view turns
// once to the place and comes back. key: what has to be done now; q: the mark, or null; busy: he is at it. A hand on the mouse or on the keys ends the turn at once.
const NUDGE = { key: '', t: 0, best: 1e9, said: 0, shown: 0, cam: null };
function leadOn(dt, key, q, busy) {
  const L = NUDGE, p = G.player, d = q ? dist(q.x, q.y, p.x, p.y) / PX : 0; if (key !== L.key) Object.assign(L, { key, t: 0, best: d, said: 0, shown: 0 }); else if (d < L.best - 1.5) { L.best = d; L.t = 0; } if (L.cam) { leadCam(dt); return; }
  if (busy) { L.t = Math.min(L.t, 8); return; } if (G.combatT > 0 || hushed() || G.modal || Voice.now) return; L.t += dt; if (L.t > 15 && !L.said) { L.said = 1; setGoal(false, 0); }
  if (L.t > 40 && !L.shown && q && lookMode() && !p.moving && G.time - (LOOK.handAt ?? -9) > 1) { L.shown = 1; setGoal(false, 0); leadLook(q); }
}
function leadLook(q) { // the view turns to the mark and comes back
  const L = NUDGE, x = q.x / PX, z = q.y / PX, e = R.camera.position; L.cam = { t: 0, y: R.cam.yaw, k: LOOK.tilt, a: angleTo(R.cam.yaw, Math.atan2(z - e.z, x - e.x)), up: clamp(Math.atan2(terrainY(x, z) + 1.2 - e.y, Math.hypot(x - e.x, z - e.z)), -0.5, 0.3) - LOOK.tilt };
}
function leadCam(dt) {
  const C = NUDGE.cam; C.t += dt; if (LOOK.handAt > G.time - 0.1 || G.cine || G.dialogue) { NUDGE.cam = null; return; } if (C.t < 3 && held('w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'q')) C.t = 3; const k = C.t < 3 ? easeIO(clamp(C.t / 1, 0, 1)) : 1 - easeIO(clamp((C.t - 3) / 0.9, 0, 1));
  R.cam.yaw = C.y + C.a * k; LOOK.tilt = C.k + C.up * k; if (C.t >= 3.9) NUDGE.cam = null;
}

function storySoFar() { const s = G.prog.story.step, c = storyChapters().findIndex(q => s >= q.first && s <= q.last); return c === 0 && s > STEP_AT.h_hum ? SHIP_STORY : CHAPTER_STORIES[clamp(c, 0, CHAPTER_STORIES.length - 1)]; }
// Three short sentences and the goal, spoken, when a game is taken up again.
function recapStory() {
  const s = G.prog.story.step; if (G.cine || G.prologue || G.dialogue) return; if (!s || s >= STEP.circle) { if (!s) setGoal(); return; }
  const step = currentStep(); playDialogue(step.say ? [storySoFar(), step.say] : [storySoFar()], () => setGoal(false, 0.2));
}
function guidePause(on) {
  if (on) { GUIDE.pausedAt = performance.now(); const pro = G.prologue, step = goalStep(); $('pause-goal').innerHTML = pro ? 'Beat the robots' : (guided() ? keyCaps : esc)(titleText(goalText(step)) + stepProgressText(step)); $('pause-hint').textContent = pro ? 'Click, or press SPACE, to strike' : [calmText(stepHint(step) || ''), tiedShown() ? tiedWords() : ''].filter(Boolean).join(' · ').replace(/([.!?]) · (?=[A-Z][^·]*$)/, '$1 '); refreshHelp(); $('pause-sofar').textContent = fillName(storySoFar()[1]); }
  else if (GUIDE.pausedAt && performance.now() - GUIDE.pausedAt > 20000) setGoal();
}

// ---------- Every frame ----------

function stepGuide(dt) {
  const g = GUIDE, st = G.prog.story, p = G.player;
  if (g.shown > 0 && (g.shown -= glassUp() ? 9 : dt) <= 0) { goalSmall(); /* never large in the round of the spyglass */ if (!G.prog.toldR) g.tellR = 1; }
  if (g.tellR && !Voice.now && !NOTE.now && !NOTE.list.length && !G.modal && !hushed() && !(G.combatT > 0)) { g.tellR = 0; G.prog.toldR = 1; toast(guided() ? `The guide can be switched off in the pause menu.` : `Press ${K('r')} whenever you do not know what to do.`, BONE, 8000); } // once in a whole game: the first time the task steps back into one line
  g.flash = Math.max(0, g.flash - dt);
  if (!Voice.now) g.task = false;
  g.rest = Voice.now ? REMARK.rest : Math.max(0, (g.rest || 0) - dt); // after a voice a breath of silence, then the goal
  if (g.want && (g.wait -= dt) <= 0 && (!g.rest || g.wait < -7) && !G.modal) { const w = g.want; g.want = null; showGoal(w.speak); }
  const t = G.prologue ? null : guideTarget(), key = `${st.step}:${st.count}:${st.points.length}:${G.enemies.length}`, d = t ? dist(t.x, t.y, p.x, p.y) : 0;
  if (key !== g.key) { g.key = key; g.idle = 0; g.best = d; } else if (d < g.best - 120) { g.best = d; g.idle = 0; }
  if (!(G.combatT > 0) && !G.kart && !G.prologue && (st.step < STEP.circle || goalElsewhere())) g.idle += dt; if (g.idle > 75) { g.idle = -60; setGoal(); }
  stepTrail(dt, t, d); stepSlow(dt); stepLeads(dt);
}
// Where to go: the quest marker, unless it is somewhere behind the prologue or the end of the story.
function guideTarget() { return G.prologue || G.trial || matchOn() || G.prog.story.step >= STEP.done && !goalElsewhere() ? null : questTarget(); }

// Twenty seconds without getting nearer: say where it is, seen from where you look, and what to press. In the words of somebody standing beside you.
function goalWhere(hint = '') { // hint: what the task says anyway; if that is another key ("Press 2. Hush the ghost."), nobody is told to press E
  if (GUIDE.idle < 20 || G.kart || G.combatT > 0) return ''; const t = guideTarget(); if (!t || !t.label) return ''; const p = G.player, d = dist(t.x, t.y, p.x, p.y) / PX, a = angleTo(R.cam.yaw, Math.atan2(t.y - p.y, t.x - p.x)), name = t.label.replace(/^The /, '');
  const person = Object.values(CHARACTERS).some(c => c.name && c.name.split(' ').includes(name)) || (R.npcViews || []).some(v => v.model.visible && Math.hypot(v.model.position.x - t.x / PX, v.model.position.z - t.y / PX) < 1.5), side = Math.abs(a) < 0.7 ? 'ahead of you' : Math.abs(a) > 2.4 ? 'behind you' : a > 0 ? 'on your right' : 'on your left';
  if (d < 2 && !person || t.label === 'Here') return ''; if (t.look) return `${t.label} is ${side}.`; /* to look at, not to walk to */ return `${t.label} is ${d < 2 ? 'close,' : Math.round(d) + ' metres away,'} ${side}.` + (person && (!hint || hint.toLowerCase().includes(`press ${K('e')}`.toLowerCase())) ? ` Walk up close, then press ${K('e')}.` : '');
}

// ---------- Why am I slow? ----------
// Nothing may slow the hero without saying so. One line in one place, the most lasting reason first. A key pressed by accident (V) is
// also explained aloud, once in a game.
const SNEAK_SAY = [['mira', 'You are sneaking now, {name}. That is quiet, but slow. Press V to stand up and run.'], ['aria', 'You are sneaking, {name}. Very quiet, and very slow. Press V to stand up and run.']];
function slowReason() {
  const p = G.player; if (G.kart || G.flight || G.cine || p.dashT > 0) return null;
  if (G.sneak) return ['sneak', `Sneaking: <kbd>${K('v')}</kbd> to stand up`];
  if (p.slowT > 0) return ['ice', 'Frozen legs: slow for a moment'];
  if (p.depth >= SWIM_DEPTH) { const t = diveHint(); return t && ['swim', t]; } // js/dive.js
  if (p.depth > 0.25) return ['wade', 'Water slows you down'];
  if (focusing()) return ['look', 'Looking closer: let go of the right button to run'];
  return null;
}
// Where crouching is the task itself (the panther of Verdant) nothing may stand before it.
const stillScene = () => !!G.running && G.planet && G.planet.id === 'verdant' && currentStep().id === 'v_cub';
function stepSlow(dt) {
  const g = GUIDE, p = G.player, moving = held('w', 'a', 's', 'd', 'arrowup', 'arrowdown'), r = slowReason(), key = r ? r[0] : ''; if (key !== g.slowKey) { g.slowKey = key; g.slowT = 0; g.slowSeen = 0; }
  // How to stand up: four seconds after crouching, again whenever somebody has crept twenty seconds with nobody near to creep up on, and on R.
  if (key === 'sneak') { g.slowSeen += dt; if (hudAwake() || g.slowSeen > 24 && moving && !(G.combatT > 0) && !stillScene()) g.slowSeen = Math.min(g.slowSeen, hudAwake() ? 3 : 0); }
  document.body.classList.toggle('creeping', key === 'sneak' && stillScene());
  const el = $('slow-chip'), show = r && (key === 'sneak' ? g.slowSeen < 4 : moving && (g.slowT += dt) > (key === 'look' ? 0.8 : 0.15) || g.slowT > 0.8); el.classList.toggle('hidden', !show); if (show && el._html !== r[1]) el.innerHTML = el._html = r[1];
  if (key !== 'sneak' || G.prog.sneakTold || G.dialogue || G.modal) return; if (moving) g.slowT += dt;
  if (g.slowT > 0.7 && !Voice.now) { G.prog.sneakTold = 1; Voice.aside(...SNEAK_SAY[storyFlag('aria') ? 1 : 0]); }
}

// ---------- The trail ----------
// The land as squares of one metre, each free or not; then the number of steps from every square to the goal. From wherever you
// stand, the way is downhill. Everything is worked out a little at a time, so no frame waits for it.

// What the way is made of, world by world. kind: 0 fireflies, 1 footprints, 2 blown sand, 3 sparks. gap: metres between two, n: how many at most.
// Each one has its own place in the world and stays there: it wakes when the way leads over it and goes out when it does not.
// A slow wave of light runs through them towards the goal, so that you see which way is forward.
const TRAIL = { from: 2.2, max: 44, looks: {
  haven: { kind: 0, gap: 1.7, n: 28, size: 0.26, color: '#ffce7a', say: 'Follow the fireflies' }, verdant: { kind: 0, gap: 1.9, n: 24, size: 0.22, color: '#d8c47a', cold: '#aebcd0', say: 'Follow the fireflies' },
  glacius: { kind: 1, gap: 0.74, n: 44, size: 0.19, color: '#ffb454', dark: '#1b2a44', say: 'Follow the footprints' }, kesh: { kind: 2, gap: 1.5, n: 30, size: 0.9, color: '#f0cf9a', say: 'Follow the sand in the wind' },
  nocturne: { kind: 0, gap: 2.6, n: 18, size: 0.30, color: '#aebcd0', slow: 0.55, say: 'Follow the pale lights' }, morning: { kind: 0, gap: 1.9, n: 24, size: 0.34, color: '#ff9238', slow: 0.7, say: 'Follow the fireflies' }, // pale lights cannot be seen on pale stone by day
  pyra: { kind: 3, gap: 1.5, n: 30, size: 0.20, color: '#ff7a2c', say: 'Follow the sparks' }, earth: { kind: 0, gap: 2.4, n: 20, size: 0.19, color: '#ffce7a', say: 'Follow the lights' } /* only for who is guided */ } };
const trailLook = () => TRAIL.looks[G.planet && (G.planet.id === 'nocturne' && morningCame() ? 'morning' : G.planet.id)] || TRAIL.looks.haven, trailSay = () => trailLook().say;
function trailGrid() {
  const g = GUIDE, n = Math.ceil(WORLD.width / PX), key = `${G.prog.story.step}:${goalStep().id}`; let q = g.grid;
  if (!q || q.world !== R.world || q.key !== key) q = g.grid = { world: R.world, key, n, free: new Uint8Array(n * n), at: 0, done: false };
  // Where two pieces of ground meet there is a seam without any width: you step over it, but a point exactly on it counts as blocked. So a blocked square is asked again six centimetres to either side.
  const shut = (x, y) => blockedAt(x, y, 20) && blockedAt(x + 2.4, y + 2.4, 20) && blockedAt(x - 2.4, y - 2.4, 20);
  for (let k = 0; k < 1200 && q.at < n * n; k++, q.at++) q.free[q.at] = shut((q.at % n + 0.5) * PX, (Math.floor(q.at / n) + 0.5) * PX) ? 0 : 1;
  if (!q.done && q.at >= n * n) { q.done = true; g.field = null; } return q.done ? q : null;
}
function trailField(q, tx, tz) {
  const n = q.n, F = new Int16Array(n * n).fill(-1), line = new Int32Array(n * n); let a = 0, b = 0;
  for (let r = 1.5; r < 9 && !b; r += 1.5) for (let j = Math.floor(tz - r); j <= tz + r; j++) for (let i = Math.floor(tx - r); i <= tx + r; i++) if (i >= 0 && j >= 0 && i < n && j < n && q.free[j * n + i] && Math.hypot(i + 0.5 - tx, j + 0.5 - tz) <= r) { F[j * n + i] = 0; line[b++] = j * n + i; }
  while (a < b) { const c = line[a++], i = c % n, j = (c - i) / n; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + u, y = j + v, e = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || F[e] >= 0 || !q.free[e]) continue; F[e] = F[c] + 1; line[b++] = e; } }
  return { F, tx, tz, q };
}
function trailWay(f, x, z) { // corners of the way from (x, z), as far as the lights reach
  const { F, q } = f, n = q.n, val = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? -1 : F[j * n + i]); let i = Math.floor(x), j = Math.floor(z);
  if (val(i, j) < 0) { let bd = 9; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) if (val(i + u, j + v) >= 0 && Math.hypot(u, v) < bd) { bd = Math.hypot(u, v); var ni = i + u, nj = j + v; } if (bd === 9) return []; i = ni; j = nj; }
  const cells = [[x, z]]; for (let k = 0; k < 90 && val(i, j) > 0; k++) {
    let b = val(i, j), bi = i, bj = j; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const w = val(i + u, j + v); if (w >= 0 && w < b && (!u || !v || val(i + u, j) >= 0 && val(i, j + v) >= 0)) { b = w; bi = i + u; bj = j + v; } }
    if (bi === i && bj === j) break; i = bi; j = bj; cells.push([i + 0.5, j + 0.5]);
  }
  const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(l / 0.45); for (let k = 1; k < m; k++) if (val(Math.floor(a[0] + (b[0] - a[0]) * k / m), Math.floor(a[1] + (b[1] - a[1]) * k / m)) < 0) return false; return true; };
  const out = [cells[0]]; for (let a = 0; a < cells.length - 1;) { let b = Math.min(cells.length - 1, a + 40); while (b > a + 1 && !clear(cells[a], cells[b])) b--; out.push(cells[b]); a = b; } return out;
}
// Through the town no lights lead (R13), but for those who want to be guided: along the way the town itself knows (js/earthtale.js), for a car along the streets. Looked for again only when somebody has left it.
function townTrail(dt, t, d) {
  if (typeof TL !== 'undefined' && TL.on) { const g = GUIDE, L = TL.P, on = guided() && !TL.end; g.k += clamp((on ? 1 : 0) - g.k, -dt * 2, dt * 1.5); g.town = null; if (!on || (g.pathT -= dt) > 0) return; g.pathT = 0.2; g.path = []; for (let i = 3; i < 48; i += 3) { const q = L[(Math.round(TL.s) + i) % L.length], x = q.x + TL.ox, z = q.z + TL.oz; g.path.push([x, z, terrainY(x, z) + q.y]); } trailPlaces(); return; } // the race with the luggage: round the station
  if (guided() && typeof JW !== 'undefined' && JW.guide && G.kart && (JW.bus && JW.bus.phase === 'home' || lastWay())) { const g = GUIDE, q = JW.guide; g.k += clamp(1 - g.k, 0, dt * 1.5); g.town = null; if ((g.pathT -= dt) > 0) return; g.pathT = 0.2; g.path = [[G.player.x / PX, G.player.y / PX]].concat(q.P.slice(q.i + 2, q.i + 32)); trailPlaces(); return; } // the bus: under its wires
  const g = GUIDE, p = G.player, jump = guided() && earthJob === 'e_jump' && G.kart && !G.kart.hall && !BLADE.open, ja = jump && leafA(p.x / PX, p.y / PX); if (jump && ja > -125 && ja < 60 && Math.abs(leafB(p.x / PX, p.y / PX)) < 9) { g.k += clamp(1 - g.k, 0, dt * 1.5); g.town = null; if ((g.pathT -= dt) > 0) return; g.pathT = 0.2; g.path = [[p.x / PX, p.y / PX]]; for (let a = ja + 6; a < Math.min(BLADE.far + 12, ja + 56); a += 4) g.path.push([BLADE.x + BLADE.c * a, BLADE.z + BLADE.s * a, hillAt(BLADE.x + BLADE.c * a, BLADE.z + BLADE.s * a) + (a > 0 && a < BLADE.tip ? a / BLADE.tip * BLADE.high : a > BLADE.tip && a < BLADE.far ? 2 : 0)]); trailPlaces(); return; } // straight over the raised bridge, not back to the mark behind it
  const goal = jump ? { x: BLADE.x - BLADE.c * 112, z: BLADE.z - BLADE.s * 112 } : guided() && t && d > 90 && G.planet.id === 'earth' && (!TALE.running || lastWay()) && townGoal(); if (goal && !jump) Object.assign(goal, { x: t.x / PX, z: t.y / PX }); /* to the one who waits there, not to the spot beside */ g.k += clamp((goal ? 1 : 0) - g.k, -dt * 2, dt * 1.5); if (!goal) { g.town = null; return; } if ((g.pathT -= dt) > 0) return; g.pathT = 0.2;
  const x = p.x / PX, z = p.y / PX; let W = g.town; if (!W || W.world !== R.world || W.kart !== G.kart || Math.hypot(W.x - goal.x, W.z - goal.z) > 2 || W.off > (G.kart ? 8 : 4) && G.time > W.at + 1.5) W = g.town = { world: R.world, kart: G.kart, x: goal.x, z: goal.z, P: helpWay(x, z, goal) || [], i: 0, off: 0, at: G.time };
  let best = 1e9, at = W.i; for (let i = Math.max(0, W.i - 3); i + 1 < W.P.length && i < W.i + 25; i++) { const [a, b] = W.P[i], [c, e] = W.P[i + 1], l = (c - a) ** 2 + (e - b) ** 2 || 1, k = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / l, 0, 1), m = Math.hypot(a + (c - a) * k - x, b + (e - b) * k - z); if (m < best - 0.01) { best = m; at = i; } }
  W.i = at; W.off = best; const P = [[x, z]]; let run = 0; for (let i = at + 1; i < W.P.length && run < 60; i++) { const q = P[P.length - 1]; run += Math.hypot(W.P[i][0] - q[0], W.P[i][1] - q[1]); P.push(W.P[i]); } g.path = P; trailPlaces();
}
function stepTrail(dt, t, d) {
  t = t && (t.go || (t.look || t.high ? null : t)); if (t) d = dist(t.x, t.y, G.player.x, G.player.y); if (LAND.layout.city) { townTrail(dt, t, d); return; } // nobody needs to look at its 921,600 squares
  const g = GUIDE, q = trailGrid(), boss = G.enemies.some(e => e.storyBoss && !e.dead), on = q && t && !boss && d > 90;
  const want = on ? (G.combatT > 0 ? 0.25 : 1) : 0; g.k += clamp(want - g.k, -dt * 2, dt * 1.5); if (!on) return;
  if (!g.field || g.field.q !== q || Math.hypot(g.field.tx - t.x / PX, g.field.tz - t.y / PX) > 2) { g.field = trailField(q, t.x / PX, t.y / PX); g.pathT = 0; }
  if ((g.pathT -= dt) <= 0) { g.pathT = 0.2; g.path = stairWay(g.field) || trailWay(g.field, G.player.x / PX, G.player.y / PX); trailPlaces(); }
}
// On the winding stair of the citadel the way is the stair itself, down to its foot, and the lights lie on its steps. (Seen from above, the straight way would lead over the parapet.)
function stairWay(f) {
  if (!(G.planet && G.planet.id === 'nocturne') || typeof MN === 'undefined' || !(MN.u > 0.1)) return null; const y = u => CITADEL.arena[3] + CITADEL.tower[4] * stairRise(u) / 3, P = [[G.player.x / PX, G.player.y / PX, y(MN.u)]];
  for (let u = Math.min(MN.u, 2.94) - 0.03; u > 0; u -= 0.03) { const [x, z] = stairAt(u); P.push([x, z, y(u)]); } const [x, z] = stairAt(0); return P.concat(trailWay(f, x, z));
}
function trailPlaces() { // which lights belong to the way as it is now: keep those that still lie on it, add where there is a gap, let the others go out
  const g = GUIDE, L = trailLook(), P = g.path, list = g.lights && g.lightsOf === R.world ? g.lights : []; g.lights = list; g.lightsOf = R.world; for (const q of list) q.on = false;
  let left = TRAIL.from, run = 0, n = 0, side = 1;
  for (let i = 0; i + 1 < P.length && n < L.n; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az) || 1e-6, ux = (bx - ax) / l, uz = (bz - az) / l; while (left <= run + l && n < L.n) {
      const f = left - run, x = ax + ux * f, z = az + uz * f; let q = null, best = L.gap * 0.62; for (const o of list) { const d = Math.hypot(o.x - x, o.z - z); if (!o.on && d < best) { best = d; q = o; } }
      if (!q && list.length < TRAIL.max) { const w = L.kind === 1 ? 0.13 * -side : L.kind === 0 ? (Math.random() - 0.5) * 1.1 : (Math.random() - 0.5) * 0.7, qx = x - uz * w, qz = z + ux * w, ya = P[i][2], y = ya !== undefined && P[i + 1][2] !== undefined ? ya + (P[i + 1][2] - ya) * f / l : terrainY(qx, qz);
        q = { x: qx, z: qz, y, a: Math.atan2(uz, ux) + (L.kind === 1 ? side * -0.1 : 0), seed: Math.random(), side: -side, k: 0, tilt: (terrainY(qx + ux * 0.16, qz + uz * 0.16) - terrainY(qx - ux * 0.16, qz - uz * 0.16)) / 0.32, lean: (terrainY(qx - uz * 0.1, qz + ux * 0.1) - terrainY(qx + uz * 0.1, qz - ux * 0.1)) / 0.2 }; list.push(q); }
      if (q) { q.on = true; q.left = left; side = q.side; } n++; left += L.gap;
    } run += l;
  }
  g.reach = n * L.gap;
}
const TRAIL_U = { T: { value: 0 }, wave: { value: 0 }, bright: { value: 1 }, look: { value: new THREE.Vector4() }, color: { value: new THREE.Color() }, cold: { value: new THREE.Color() }, dark: { value: new THREE.Color() }, bare: { value: new THREE.Vector3() } };
function trailMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: TRAIL_U, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    vertexShader: `attribute vec4 at, how; attribute vec2 lie; uniform float T, wave, bright; uniform vec4 look; uniform vec3 bare, color, cold; varying vec2 vUv; varying vec4 vK; varying vec3 vC;
      void main() { // at: place, way from you; how: direction, seed, strength, left or right foot; look: kind, size, pace
        float s = how.y, t = T * look.z; vec3 c = at.xyz, o; vUv = position.xy * 2.0; float w = at.w - wave, lit = exp(-w * w * 0.16);
        vec2 dir = vec2(cos(how.x), sin(how.x)); vC = mix(color, cold, step(length(c.xz - bare.xy), bare.z)); float far = length(cameraPosition - c), grow = look.y * (1.0 + 0.35 * (bright - 1.0));
        if (look.x < 0.5) { // a firefly on its own small round
          c += vec3(sin(t * 0.9 + s * 40.0) + 0.5 * sin(t * 2.1 + s * 17.0), 0.0, cos(t * 0.7 + s * 23.0) + 0.5 * cos(t * 1.7 + s * 31.0)) * 0.30; c.y += 0.55 + 0.30 * s + 0.22 * sin(t * 1.3 + s * 50.0);
          float own = smoothstep(-0.35, 0.5, sin(t * 1.15 + s * 60.0)); vK = vec4(how.z * (0.45 * own + 0.6 + 1.1 * lit), 0.0, s, 0.0);
        } else if (look.x < 1.5) { vK = vec4(how.z, lit, s, how.w); }
        else if (look.x < 2.5) { float go = fract(t * 0.38 + s); c.xz += dir * (go - 0.5) * 2.4; c.y += 0.10 + 0.10 * s; vK = vec4(how.z * sin(go * 3.14159) * (0.5 + 0.7 * lit), go, s, 0.0); }
        else { float go = fract(t * 0.30 + s); c.xz += dir * (go - 0.4) * 1.9 + vec2(-dir.y, dir.x) * 0.16 * sin(t * 3.0 + s * 30.0); c.y += 0.08 + go * (0.25 + 0.6 * s); vK = vec4(how.z * smoothstep(0.0, 0.12, go) * (1.0 - go) * (0.55 + 0.9 * lit), go, s, 0.0); }
        if (look.x > 0.5 && look.x < 1.5) { vec2 q = position.xy * vec2(1.75, 0.82) * look.y * 2.0; o = c + vec3(dir.x * q.x - dir.y * q.y, 0.025 + lie.x * q.x + lie.y * q.y, dir.y * q.x + dir.x * q.y); }
        else if (look.x > 1.5 && look.x < 2.5) { vec3 ax = vec3(dir.x, 0.0, dir.y), si = normalize(cross(ax, normalize(cameraPosition - c))); o = c + ax * position.x * grow * 2.4 + si * position.y * grow * 0.42; }
        else { float r = clamp(grow * 1.9, far * 0.022, far * 0.046) * 2.0; o = c + (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * r; }
        vK.x *= bright; gl_Position = projectionMatrix * viewMatrix * vec4(o, 1.0);
      }`,
    fragmentShader: `uniform vec4 look; uniform vec3 dark; uniform float T; varying vec2 vUv; varying vec4 vK; varying vec3 vC;
      float egg(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return length(q); }
      void main() {
        float r = length(vUv); vec3 c; float a;
        if (look.x < 0.5 || look.x > 2.5) { float core = smoothstep(0.24, 0.07, r), halo = max(0.0, 1.0 - r); halo *= halo; c = (mix(vC, vec3(1.0, 0.97, 0.86), 0.55) * core * 1.6 + vC * halo * 0.9) * vK.x; a = core * min(1.0, vK.x) * 0.9; }
        else if (look.x < 1.5) { // the sole of a boot: ball and heel, a waist between them, pressed into the snow
          vec2 p = vUv; p.y *= vK.w; float d = min(egg(p, vec2(0.34, 0.05), vec2(0.58, 0.72)), egg(p, vec2(-0.60, -0.04), vec2(0.34, 0.54))); d = min(d, egg(p, vec2(-0.2, 0.0), vec2(0.42, 0.42))); float tread = 0.82 + 0.18 * step(0.5, fract(p.x * 4.5));
          float inside = smoothstep(1.0, 0.86, d), rim = smoothstep(1.22, 1.0, d) - inside; a = inside * 0.62 * min(1.0, vK.x); c = dark * a * tread + vC * inside * (0.10 + 0.75 * vK.y) * vK.x + vec3(0.75, 0.85, 1.0) * max(0.0, rim) * 0.10 * vK.x; if (inside + rim < 0.01) discard; }
        else { float y = vUv.y + 0.5 * sin(vUv.x * 2.4 + vK.z * 20.0 + T * 2.0) * 0.6, m = exp(-y * y * 9.0) * (1.0 - vUv.x * vUv.x), g = 0.55 + 0.45 * sin(vUv.x * 21.0 + vUv.y * 13.0 + vK.z * 90.0 - T * 9.0) * sin(vUv.x * 9.0 - vK.z * 40.0); a = clamp(m * g * vK.x * 0.62, 0.0, 0.8); c = vC * a; }
        gl_FragColor = vec4(c, a);
      }` });
}
// Where the guardians of Verdant walk ahead, they are the way: no lights, no arrow. R brings both back, and so does standing about for long.
const walkedAhead = () => G.planet && G.planet.id === 'verdant' && LINE.leads && LINE.list.length > 0 && !hudAwake() && GUIDE.idle < 25;
function viewTrail() { // called while a picture of the world is drawn
  const g = GUIDE; g.own = clamp((g.own ?? 1) + (walkedAhead() ? -1 : 1) * (R.dt || 0) * 0.8, 0, 1); const show = G.running && !G.title && !G.cine && !G.dialogue && !G.warping && g.k * g.own > 0.02 && !!g.lights && g.lightsOf === R.world && g.lights.length > 0;
  if (!g.view) {
    if (!show) return; const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); geo.index = q.index; geo.attributes.position = q.attributes.position;
    for (const [k, w] of [['at', 4], ['how', 4], ['lie', 2]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(TRAIL.max * w), w));
    const m = new THREE.Mesh(geo, trailMaterial()); m.frustumCulled = false; m.renderOrder = 5; g.view = m;
  }
  if (g.view.parent !== R.scene) R.scene.add(g.view); g.view.visible = show; if (!show) return;
  const L = trailLook(), U = TRAIL_U, A = g.view.geometry.attributes, dt = R.dt || 0, b = typeof lookFx !== 'undefined' && L.cold ? lookFx.bare : null, shine = Math.min(1, g.flash); let n = 0;
  U.T.value = G.time; U.bright.value = (1 + shine * 1.6) * (LW.quiet && kindly() ? 2.1 : 1); /* in the dark Hall they have to be seen on a dim screen, too */ U.wave.value = (G.time * (4.2 + 2 * shine)) % ((g.reach || 40) + 10) - 4; U.look.value.set(L.kind, L.size, L.slow || 1, 0); U.color.value.set(L.color); U.cold.value.set(L.cold || L.color); U.dark.value.set(L.dark || '#000000'); U.bare.value.set(b ? b.x : 0, b ? b.z : 0, b ? b.r : 0);
  for (let i = g.lights.length - 1; i >= 0; i--) { const q = g.lights[i]; q.k += clamp((q.on ? 1 : 0) - q.k, -dt * 0.9, dt * 1.4); if (!q.on && q.k <= 0) g.lights.splice(i, 1); }
  for (const q of g.lights) { if (n >= TRAIL.max) break; const e = Math.max(0, Math.min(1, ((g.reach || 40) + TRAIL.from - q.left) / 8)); A.at.setXYZW(n, q.x, q.y, q.z, q.left); A.how.setXYZW(n, q.a, q.seed, q.k * g.k * g.own * e, q.side); A.lie.setXY(n, q.tilt, q.lean); n++; }
  g.view.geometry.instanceCount = n; A.at.needsUpdate = A.how.needsUpdate = A.lie.needsUpdate = true;
}

// ---------- Somebody wants you: no sign over the head, a lantern in the hand ----------
// Whoever has something for you holds a lit lantern. From twelve metres they turn to you, lift it, wave it and call you once.
const CALLER = { sees: 13, far: 60, said: {} };
function lampPicture() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(0.12, 'rgba(255,170,84,0.75)'); r.addColorStop(0.4, 'rgba(255,120,40,0.20)'); r.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function handLamp() {
  const g = new THREE.Group(), iron = [new THREE.CylinderGeometry(0.075, 0.085, 0.03, 10).translate(0, -0.29, 0), new THREE.ConeGeometry(0.085, 0.07, 10).translate(0, -0.075, 0), new THREE.TorusGeometry(0.045, 0.008, 6, 14).translate(0, -0.02, 0)];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; iron.push(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 5).translate(Math.cos(a) * 0.07, -0.19, Math.sin(a) * 0.07)); }
  const cage = new THREE.Mesh(geo('handlamp', () => mergeAll(iron)), mat('#2c2621', { rough: 0.5, metal: 0.6 })), core = new THREE.Mesh(geo('handlamp-core', () => new THREE.CylinderGeometry(0.045, 0.05, 0.14, 8).translate(0, -0.20, 0)), CALLER.core || (CALLER.core = (() => { const m = new THREE.MeshBasicMaterial({ fog: false }); m.color.set('#ff8e34').multiplyScalar(1.9); return m; })()));
  const halo = new THREE.Sprite(CALLER.halo || (CALLER.halo = new THREE.SpriteMaterial({ map: lampPicture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }))); CALLER.halo.color.setRGB(2.8, 1.45, 0.6); halo.position.y = -0.2; halo.renderOrder = 5;
  cage.castShadow = false; g.add(cage, core, halo); g.userData.halo = halo; return g;
}
const callP = new THREE.Vector3(), callD = new THREE.Vector3(), callS = new THREE.Vector3(), callE = new THREE.Vector3(), callH = new THREE.Vector3();
function viewCaller(npc, model, np, d) { // after the pose of the picture has been set
  const u = model.userData, dt = R.ldt || 0, m = d / PX, wants = m < CALLER.far && !G.prologue && npcMarker(npc.id) === '!', c = u.call || (wants ? (u.call = { k: 0, up: 0, t: 0, lamp: handLamp() }) : null); if (!c) return wants;
  c.k += clamp((wants ? 1 : 0) - c.k, -dt * 1.5, dt * 2); c.lamp.visible = c.k > 0.01; if (c.lamp.parent !== R.world) R.world.add(c.lamp); if (!c.lamp.visible) return wants;
  if (m > CALLER.sees && c.up < 0.01 && c.k > 0.99 && (c.n = (c.n || 0) + 1) % 4) return wants; // far away nobody waves: the lamp follows the hand in every fourth picture
  const near = wants && m < CALLER.sees && m > 2.6 && !G.dialogue && !G.cine; c.t = near ? c.t + dt : 0; c.up += clamp((near ? 1 : 0) - c.up, -dt * 1.6, dt * 1.8);
  const a = model.rotation.y, fx = Math.sin(a), fz = Math.cos(a), base = hillAt(np.x / PX, np.y / PX) + (model.position.y || 0), hands = u.kind === 'human' && u.bones && u.base && u.base.sockets, tall = u.height || 1.75;
  if (hands) {
    model.updateMatrixWorld(true); const wave = Math.sin(viewTime() * 4.6) * 0.15 * clamp(3.4 - c.t, 0.12, 1), k = easeIO(c.up);
    if (k > 0.01) { // measured from this person's own shoulder and arm: out to the side, a little forward, above the head at the top of the wave
      const q = gripBones(u, 'L'), S = q.arm.getWorldPosition(callS), L = S.distanceTo(q.fore.getWorldPosition(callE)) + callE.distanceTo(q.hand.getWorldPosition(callH)), o = 0.62 + wave * 1.6, y = Math.sqrt(Math.max(0.1, 0.92 - o * o - 0.09));
      callP.set(S.x + (fz * o + fx * 0.3) * L, S.y + y * L, S.z + (fz * 0.3 - fx * o) * L); callD.set(fz * wave * 1.2, 1, -fx * wave * 1.2); holdShaft(u, 'L', callP, callD, k);
    }
    const talks = G.dialogue && G.dialogue.lines && G.dialogue.lines.some(l => l[0] === npc.id); c.down = clamp((c.down || 0) + (talks ? dt : -dt) * 2.2, 0, 1); const low = easeIO(c.down); // you have come: whoever speaks puts the lamp down beside them and has both hands free
    closeFist(u, 'L', 0.9 * (1 - low)); model.updateMatrixWorld(true); u.hands[1].getWorldPosition(callP); if (low > 0) callP.lerp(callD.set(np.x / PX + fz * 0.5 + fx * 0.1, (model.position.y || 0) + 0.33, np.y / PX - fx * 0.5 + fz * 0.1), low); c.lamp.position.copy(callP); c.lamp.rotation.set(Math.sin(viewTime() * 2.1) * 0.06 * (1 - low), a, wave * 0.8 * k);
  } else { c.lamp.position.set(np.x / PX + fz * 0.55, 0.33, np.y / PX - fx * 0.55); c.lamp.rotation.set(0, 0, 0); } // no hand to hold it: it stands on the ground beside them
  const far = R.camera.position.distanceTo(callD.set(c.lamp.position.x, c.lamp.position.y + base, c.lamp.position.z)); c.lamp.userData.halo.scale.setScalar(Math.max(1.25, far * 0.055) * c.k * (0.96 + 0.05 * Math.sin(viewTime() * 9 + np.x)));
  const key = npc.id + currentStep().id; if (near && c.t > 0.7 && !CALLER.said[key] && !Voice.now && !(G.combatT > 0) && !G.paused && !(G.kart) && !GUIDE.want && !hushed()) { CALLER.said[key] = 1; if (canPlay()) { voice('triangle', 1320, 1260, 0.5, 0.05, 0, 0); voice('triangle', 1980, 1890, 0.35, 0.03, 0.09, 0); } Voice.tell(npc.id, '{name}. Over here.'); }
  return wants;
}

// ---------- An easier game, offered at the moment it is wanted ----------
function offerEasier() {
  const n = fallsHere(), ids = Object.keys(CHALLENGE), i = ids.indexOf(G.prog.difficulty), b = $('modal-easier'); const can = n >= 2 && i > 0; b.classList.toggle('hidden', !can); if (!can) return;
  b.textContent = 'Make it easier, and get up'; b.onclick = () => { b.classList.add('hidden'); setChallenge(ids[i - 1]); $('modal-btn').click(); };
}
