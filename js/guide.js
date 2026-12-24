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
    case 'boss': return 'Red ground is danger: roll away with SHIFT';
    case 'ship': return `Walk up to the ship, then press ${e}`;
    case 'travel': return `Walk up to the ship, then press ${e}`;
    case 'own': { if (step.hint) return step.hint(); const o = OWN_STEPS[step.id] || {}; return o.hint ? o.hint() : ''; }
  }
  return '';
}

// ---------- The card and the voice ----------

// Asked for now, shown as soon as nobody speaks and no film runs.
function setGoal(speak = true, wait = 0.5) { GUIDE.want = { speak }; GUIDE.wait = wait; GUIDE.idle = 0; }
function showGoal(speak) {
  const step = goalStep(), pro = G.prologue; if (!pro && step === currentStep() && (step.type === 'done' || G.prog.story.step > STEP.keys)) return;
  if (hushed()) { GUIDE.want = { speak }; GUIDE.wait = 1; return; } const el = $('hud-quest'); el.classList.remove('now'); void el.offsetWidth; el.classList.add('now'); questBoxAt = -9; GUIDE.shown = 6; GUIDE.flash = 8;
  const say = pro ? PROLOGUE_SAY : step.say; if (speak && say) Voice.aside(say[0], say[1]);
}
const PROLOGUE_SAY = ['mira', 'Robots! Look around with the mouse, and click to hit them. You can do it, {name}!'];
function goalSmall() { $('hud-quest').classList.remove('now'); questBoxAt = -9; }
function guideReset() { Object.assign(GUIDE, { want: null, shown: 0, idle: 0, key: '', k: 0, path: [], field: null, pausedAt: 0, slowKey: '', slowT: 0 }); goalSmall(); $('did').classList.add('hidden'); $('flight-log').classList.add('hidden'); } // a game begins, or the ship leaves
function whatNow() { // R
  if (!G.running || G.cine || G.dialogue || G.flight || G.paused) return; Voice.stop(); GUIDE.idle = 0; GUIDE.want = null; wakeHud(8); showGoal(true);
  if (!G.prologue && goalStep().type === 'done') toast('The story is over. Now you can fly wherever you like.', '#ffd98a');
}
function cheer(step) {
  if (!step.win) return; $('did-text').textContent = titleText(step.win); const el = $('did'); el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => { el.classList.add('hidden'); questBoxAt = -9; }, 3600);
  goalSmall(); GUIDE.shown = 0; if (AUDIO.ctx && NATURE.out) [523, 659, 784, 1047].forEach((f, i) => voice('triangle', f, f, 0.5, 0.13, i * 0.1, 0, 0.01));
}

// ---------- The story so far ----------

function storySoFar() { const s = G.prog.story.step, c = storyChapters().findIndex(q => s >= q.first && s <= q.last); return c === 0 && s > STEP_AT.h_hum ? SHIP_STORY : CHAPTER_STORIES[Math.max(0, c)]; }
// Three short sentences and the goal, spoken, when a game is taken up again.
function recapStory() {
  const s = G.prog.story.step; if (G.cine || G.prologue || G.dialogue) return; if (!s || s >= STEP.circle) { if (!s) setGoal(); return; }
  const step = currentStep(); playDialogue(step.say ? [storySoFar(), step.say] : [storySoFar()], () => setGoal(false, 0.2));
}
function guidePause(on) {
  if (on) { GUIDE.pausedAt = performance.now(); const pro = G.prologue, step = goalStep(); $('pause-goal').textContent = pro ? 'Beat the robots' : titleText(step.text) + stepProgressText(step); $('pause-hint').textContent = pro ? 'Click, or press SPACE, to strike' : calmText(stepHint(step) || ''); $('pause-sofar').textContent = fillName(storySoFar()[1]); }
  else if (GUIDE.pausedAt && performance.now() - GUIDE.pausedAt > 20000) setGoal();
}

// ---------- Every frame ----------

function stepGuide(dt) {
  const g = GUIDE, st = G.prog.story, p = G.player;
  if (g.shown > 0 && (g.shown -= dt) <= 0) goalSmall();
  g.flash = Math.max(0, g.flash - dt);
  if (g.want && (g.wait -= dt) <= 0 && (!Voice.now || g.wait < -7) && !G.modal) { const w = g.want; g.want = null; showGoal(w.speak); }
  const t = G.prologue ? null : guideTarget(), key = `${st.step}:${st.count}:${st.points.length}:${G.enemies.length}`, d = t ? dist(t.x, t.y, p.x, p.y) : 0;
  if (key !== g.key) { g.key = key; g.idle = 0; g.best = d; } else if (d < g.best - 120) { g.best = d; g.idle = 0; }
  if (!(G.combatT > 0) && !G.kart && !G.prologue && (st.step < STEP.circle || goalElsewhere())) g.idle += dt; if (g.idle > 75) { g.idle = -60; setGoal(); }
  stepTrail(dt, t, d); stepSlow(dt);
}
// Where to go: the quest marker, unless it is somewhere behind the prologue or the end of the story.
function guideTarget() { return G.prologue || G.trial || matchOn() || G.prog.story.step >= STEP.done && !goalElsewhere() ? null : questTarget(); }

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
function stepSlow(dt) {
  const g = GUIDE, p = G.player, moving = held('w', 'a', 's', 'd', 'arrowup', 'arrowdown'), r = slowReason(), key = r ? r[0] : ''; if (key !== g.slowKey) { g.slowKey = key; g.slowT = 0; }
  const el = $('slow-chip'), show = r && (key === 'sneak' || moving && (g.slowT += dt) > (key === 'look' ? 0.8 : 0.15) || g.slowT > 0.8); el.classList.toggle('hidden', !show); if (show && el._html !== r[1]) el.innerHTML = el._html = r[1];
  if (key !== 'sneak' || G.prog.sneakTold || G.dialogue || G.modal) return; if (moving) g.slowT += dt;
  if (g.slowT > 0.7 && !Voice.now) { G.prog.sneakTold = 1; Voice.aside(...SNEAK_SAY[storyFlag('aria') ? 1 : 0]); }
}

// ---------- The trail ----------
// The land as squares of one metre, each free or not; then the number of steps from every square to the goal. From wherever you
// stand, the way is downhill. Everything is worked out a little at a time, so no frame waits for it.

const TRAIL = { n: 40, gap: 1.15, from: 2.2 };
const trailSay = () => 'Follow the lights on the ground';
function trailGrid() {
  const g = GUIDE, n = Math.ceil(WORLD.width / PX), key = `${G.prog.story.step}:${goalStep().id}`; let q = g.grid;
  if (!q || q.world !== R.world || q.key !== key) q = g.grid = { world: R.world, key, n, free: new Uint8Array(n * n), at: 0, done: false };
  for (let k = 0; k < 1600 && q.at < n * n; k++, q.at++) q.free[q.at] = blockedAt((q.at % n + 0.5) * PX, (Math.floor(q.at / n) + 0.5) * PX, 20) ? 0 : 1;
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
function stepTrail(dt, t, d) {
  const g = GUIDE, q = trailGrid(), boss = G.enemies.some(e => e.storyBoss && !e.dead), on = q && t && !boss && d > 90;
  const want = on ? (G.combatT > 0 ? 0.25 : 1) : 0; g.k += clamp(want - g.k, -dt * 2, dt * 1.5); if (!on) return;
  if (!g.field || g.field.q !== q || Math.hypot(g.field.tx - t.x / PX, g.field.tz - t.y / PX) > 2) { g.field = trailField(q, t.x / PX, t.y / PX); g.pathT = 0; }
  if ((g.pathT -= dt) <= 0) { g.pathT = 0.2; g.path = trailWay(g.field, G.player.x / PX, G.player.y / PX); }
}
function trailPicture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.24, 'rgba(255,236,160,1)'); r.addColorStop(0.42, 'rgba(255,178,40,0.85)'); r.addColorStop(0.7, 'rgba(230,120,10,0.3)'); r.addColorStop(1, 'rgba(200,90,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function viewTrail() { // called while a picture of the world is drawn
  const g = GUIDE, show = G.running && !G.title && !G.cine && !G.dialogue && !G.warping && g.k > 0.02 && g.path.length > 1;
  if (!g.view) { if (!show) return; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: trailPicture(), transparent: true, depthWrite: false, fog: false, toneMapped: false }), TRAIL.n); m.frustumCulled = false; m.renderOrder = 5; g.view = m; g.m = new THREE.Matrix4(); g.q = new THREE.Quaternion(); g.s = new THREE.Vector3(); g.p = new THREE.Vector3(); }
  if (g.view.parent !== R.scene) R.scene.add(g.view); g.view.visible = show; if (!show) return;
  let n = 0, left = TRAIL.from + (G.time * 1.5) % TRAIL.gap, run = 0; const P = g.path, big = 1 + Math.min(1, g.flash) * 0.5, reach = TRAIL.n * TRAIL.gap; g.q.copy(R.camera.quaternion);
  for (let i = 0; i + 1 < P.length && n < TRAIL.n; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az); while (left <= run + l && n < TRAIL.n) {
      const f = (left - run) / l, x = ax + (bx - ax) * f, z = az + (bz - az) * f, fade = Math.min(1, (left - TRAIL.from) / 1.5, (reach - left) / 10), s = 0.34 * big * g.k * Math.max(0, fade) * (0.85 + 0.15 * Math.sin(G.time * 4 - left)) * (1 + left * 0.025);
      g.p.set(x, terrainY(x, z) + 0.28 + Math.sin(G.time * 2.2 + left * 0.9) * 0.07, z); g.m.compose(g.p, g.q, g.s.setScalar(s)); g.view.setMatrixAt(n++, g.m); left += TRAIL.gap;
    } run += l;
  }
  g.view.count = n; g.view.instanceMatrix.needsUpdate = true;
}

// ---------- An easier game, offered at the moment it is wanted ----------
function offerEasier() {
  const n = fallsHere(), ids = Object.keys(CHALLENGE), i = ids.indexOf(G.prog.difficulty), b = $('modal-easier'); const can = n >= 2 && i > 0; b.classList.toggle('hidden', !can); if (!can) return;
  b.textContent = 'Make it easier, and get up'; b.onclick = () => { b.classList.add('hidden'); setChallenge(ids[i - 1]); $('modal-btn').click(); };
}
