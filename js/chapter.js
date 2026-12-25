// A chapter that lives in the save, not in the list of steps. Verdant and Nocturne (R11) keep what has happened there in one place,
// chapterOf('verdant') and chapterOf('nocturne'); the steps of the story only watch it. So a game that is long past these worlds
// still gets all of both, in its own time, and a friend made early counts when its step comes.
//   chapterOf(world)          the place in the save: { done: { v_cub: 1, ... }, ... }; put anything you like beside `done`
//   chapterMark(id)           something is done: remembered, and the story goes on if it stands there (else its card is shown)
//   chapterHas(id)            is it done?      chapterNext(world)  the first step not done yet, or null
//   chapterAdd(id), chapterCount(id)  for a step with a count (2 of 3)
//   chapterGoal(world, fn)    what the goal card shows while the story is elsewhere. fn() returns the id of a step, or an object
//                             { id?, text, say: [who, line], hint?, at: () => ({ x, y, label }) }, or null for the first step not done
//   goalStep()                the step the card, the voice and the lights on the ground speak of
//   handsTied(on)             no weapons here: click, Space and X all whistle (js/friends.js, unarmed())
//   smallScreen(id)           'verdant', 'nocturne', 'fight' or nothing: which parts of the screen are gone (style.css, [data-small])

const CHAPTER_KEY = { glacius: 'hall', verdant: 'green', nocturne: 'night', earth: 'earth' };
const CHAPTER_STEPS = {
  glacius: ['g_look', 'g_plan', 'g_watch', 'g_thief', 'g_night', 'g_vault', 'g_out'],
  verdant: ['v_nalu', 'v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch', 'v_pot', 'v_queen'],
  nocturne: ['n_ves', 'n_pond', 'n_glove', 'n_three', 'n_trail', 'n_ball', 'n_door', 'n_shade', 'n_moon'],
  earth: ['e_ticket', 'e_lamps', 'e_under', 'e_413', 'e_dawn'],
};
const chapterWorld = id => Object.keys(CHAPTER_STEPS).find(w => CHAPTER_STEPS[w].includes(id)) || null;
const HANDS = { tied: false, world: null }, CHAPTER_GOALS = {};

function chapterOf(world = G.planet.id) { if (world === 'earth') return earthProg(); const k = CHAPTER_KEY[world]; return G.prog[k] || (G.prog[k] = { done: {} }); }
const chapterHas = id => !!(G.prog && G.prog[CHAPTER_KEY[chapterWorld(id)]] || { done: {} }).done[id];
const chapterNext = world => CHAPTER_STEPS[world].find(id => !chapterHas(id)) || null;
// The story passes through this chapter now (not before it, not after it).
const chapterInStory = world => { const L = CHAPTER_STEPS[world], s = G.prog.story.step; return s >= STEP_AT[L[0]] && s <= STEP_AT[L[L.length - 1]]; };
const chapterLater = world => G.prog.story.step > STEP_AT[CHAPTER_STEPS[world][CHAPTER_STEPS[world].length - 1]] && !!chapterNext(world); // a game from before R11, back for the rest

function chapterMark(id) {
  const w = chapterWorld(id), c = chapterOf(w); if (c.done[id]) { if (!stepIs(id) || G.dialogue || G.cine) return false; completeStep(); return true; } /* done, and the story still stands here: it goes on */ c.done[id] = 1;
  if (stepIs(id)) { completeStep(); return true; }
  const st = MAIN_QUEST[STEP_AT[id]]; cheer(st); if (id !== 'v_queen') sfx('quest'); if (st.reward && st.reward.gold) { G.prog.gold += st.reward.gold; toast(`+${st.reward.gold} credits`, '#ffd54a'); }
  setGoal(true, 2.5); saveGame(); return true;
}
const chapterCount = id => (chapterOf(chapterWorld(id)).n || {})[id] | 0; // how far a step with a count is: 2 of 3
function chapterAdd(id) { const c = chapterOf(chapterWorld(id)); c.n = c.n || {}; c.n[id] = (c.n[id] | 0) + 1; saveGame(); return c.n[id]; }
// Every step the story has passed inside its own chapter is done (a jump of the captain, a save taken up in the middle).
function chapterCatchUp(prog, step, all) {
  for (const w in CHAPTER_STEPS) { const L = CHAPTER_STEPS[w], k = CHAPTER_KEY[w], last = STEP_AT[L[L.length - 1]]; if (step > last && !all) continue; const c = prog[k] || (prog[k] = w === 'earth' ? earthNew() : { done: {} }); for (const id of L) if (STEP_AT[id] < step) c.done[id] = 1; }
}

// ---------- The goal ----------

function chapterGoal(world, fn) { CHAPTER_GOALS[world] = fn; }
function goalStep() {
  const w = G.planet && G.planet.id; if (!w || !CHAPTER_STEPS[w] || !chapterLater(w)) return currentStep();
  const g = CHAPTER_GOALS[w] ? CHAPTER_GOALS[w]() : null, id = typeof g === 'string' ? g : g && g.id || !g && chapterNext(w), st = id && MAIN_QUEST[STEP_AT[id]] || { id: 'later', type: 'own', text: '' };
  return g && typeof g === 'object' ? Object.assign({}, st, g) : st;
}
const goalElsewhere = () => goalStep() !== currentStep(); // the card shows this world's own goal

// What the people of these two worlds say outside a step: CHAPTER_TALK.nalu = () => true when something was said.
const CHAPTER_TALK = {};
const chapterTalk = npcId => !!(CHAPTER_TALK[npcId] && CHAPTER_TALK[npcId]());

// ---------- Hands and screen ----------

function handsTied(on) { HANDS.tied = !!on; }
const peacefulWorld = () => !!G.planet && (G.planet.id === 'verdant' || G.planet.id === 'glacius' || G.planet.id === 'earth'); // nobody attacks here, by day or by night; no raids
const tiedHands = () => !!G.planet && HANDS.world === R.world && HANDS.tied;
// Whoever tries to strike with tied hands is told why: once on every world, once more after a minute if they go on trying, and then no more. When the weapon is back in the hand, that is said too, once for every time the story gives it back. Never over a film, a talk or another hint.
//   tiedTry(done)   a click, Space, Tab or the number of a weapon (js/friends.js, js/game.js); done: it did something useful all the same
const TIED = { of: null, w: '', was: false, on: {}, told: {}, back: '', n: 0 };
const tiedShown = () => tiedHands() && !G.prog.story.flags.unarmed; // locked in the ship is another matter (emptyHand)
const lessonFree = () => !G.cine && !G.dialogue && !G.modal && !G.flight && !hushed() && $('lesson').classList.contains('hidden') && !document.body.classList.contains('still');
function tiedWords() { // never a reason beyond what is there: the vine, the Hall
  const w = G.planet.id, back = 'Your weapon stays on your back', night = w === 'glacius' && hallState() !== 'visit' && hallState() !== 'after';
  if (w === 'verdant') return `${greenChapter().bow ? 'The vine holds your weapon.' : back + '.'} Nothing to fight here${chapterNext(w) ? ' yet' : ''}.`;
  if (w === 'glacius' && !night) return `${inHallNow() ? 'Not in the Hall' : 'Nobody fights here'}. ${back}.`;
  return w === 'earth' ? `Nobody fights here. ${back}.` : `${back} here.${!night && (zapWith() || kilnWith()) ? ` Click or ${K('x')}: your friends help.` : ''}`;
}
function tiedTry(done) {
  tiedStep(); if (!tiedShown() || MN.carry) return; const w = G.planet.id, now = G.time, T = TIED.on[w] || (TIED.on[w] = { n: 0, at: 0, tries: [] }); if (T.n > 1 || T.n && done) return;
  T.tries = T.tries.filter(t => now - t < 10); T.tries.push(now); if (T.n && (now - T.at < 60 || T.tries.length < 3) || !lessonFree()) return;
  T.n++; T.at = now; T.tries = []; lesson(`tied-${++TIED.n}`, tiedWords(), 7);
}
function tiedStep() {
  const w = G.planet.id, t = tiedShown(); if (TIED.of !== G.prog || TIED.w !== w) { if (TIED.of !== G.prog) { TIED.on = {}; TIED.told = {}; } TIED.of = G.prog; TIED.w = w; TIED.was = t; TIED.back = ''; }
  if (TIED.was && !t && !unarmed()) { const id = w + (chapterNext(w) || ''); if (!TIED.told[id]) TIED.back = id; } if (t) TIED.back = ''; TIED.was = t;
  if (TIED.back && lessonFree()) { TIED.told[TIED.back] = 1; TIED.back = ''; weaponsShown(5); lesson(`tied-${++TIED.n}`, 'Your weapon is back in your hand.', 5); }
}
const tiedLine = () => (tiedShown() ? 'Weapon: on your back here, for now.' : unarmed() ? '' : 'Weapon: in your hand.'); // for the pause menu: always how it is now
function smallScreen(id) { const v = id || ''; if (document.body.dataset.small !== v) document.body.dataset.small = v; }

// ---------- The hero crouches ----------
// There is no clip for it: after the body has taken its pose the hips go down, the feet stay where they are and the knees bend.
const HC_A = new THREE.Vector3(), HC_B = new THREE.Vector3(), HC_F = new THREE.Vector3(), HC_X = new THREE.Vector3(), HC_Q = new THREE.Quaternion(), HC_P = new THREE.Quaternion();
function turnBone(b, axis, angle) { b.parent.getWorldQuaternion(HC_P); HC_Q.setFromAxisAngle(axis, angle); b.quaternion.premultiply(HC_P.clone().invert().multiply(HC_Q).multiply(HC_P)); }
function heroCrouch(m, k) {
  const u = m.userData; if (k < 0.02 || !u.bones || !u.base || !u.base.ids) return; const at = id => u.bones[u.base.ids.indexOf(id)], hips = at('hips'); if (!hips || !at('upLegR')) return; k = Math.min(1, k); m.updateMatrixWorld(true);
  const legs = ['R', 'L'].map(s => { const t = at('upLeg' + s), c = at('leg' + s), f = at('foot' + s); return { t, c, f, p: f.getWorldPosition(new THREE.Vector3()), q: f.getWorldQuaternion(new THREE.Quaternion()) }; }); HC_F.set(0, 0, 1).transformDirection(m.matrixWorld); HC_X.set(1, 0, 0).transformDirection(m.matrixWorld);
  hips.getWorldPosition(HC_A); HC_A.y -= 0.44 * k * m.scale.y; HC_A.addScaledVector(HC_F, -0.1 * k); hips.parent.worldToLocal(HC_A); hips.position.copy(HC_A); m.updateMatrixWorld(true);
  for (const [i, l] of legs.entries()) { // two bones, the knee forwards and a little out
    const T = l.t.getWorldPosition(new THREE.Vector3()), C = l.c.getWorldPosition(new THREE.Vector3()), F0 = l.f.getWorldPosition(new THREE.Vector3()), a = T.distanceTo(C), b = C.distanceTo(F0), to = l.p.clone().sub(T), d = clamp(to.length(), 0.05, (a + b) * 0.995); to.normalize(); const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), out = HC_B.copy(HC_F).addScaledVector(HC_X, (i ? 1 : -1) * 0.35); out.addScaledVector(to, -out.dot(to)).normalize();
    swingBone(l.t, l.c, T.clone().addScaledVector(to, x).addScaledVector(out, h), 1); swingBone(l.c, l.f, l.p, 1); l.f.parent.getWorldQuaternion(HC_P); l.f.quaternion.copy(HC_P.invert().multiply(l.q)); l.f.updateMatrixWorld(true);
  }
  for (const [id, v] of [['spine', 0.26], ['spine1', 0.2], ['neck', -0.2], ['head', -0.16]]) { const b = at(id); if (b) { turnBone(b, HC_X, v * k); b.updateMatrixWorld(true); } }
}

// ---------- Every frame, before the friends move ----------

function stepChapter(dt) {
  const w = G.planet.id;
  if (HANDS.world !== R.world) { HANDS.world = R.world; HANDS.tied = w === 'verdant' || w === 'earth' || (w === 'nocturne' || w === 'glacius') && !!chapterNext(w); smallScreen(w === 'verdant' ? 'verdant' : w === 'earth' ? 'nocturne' : HANDS.tied ? w : ''); }
  if (w === 'verdant') stepVerdant(dt); else if (w === 'nocturne') stepNocturne(dt); else if (w === 'earth') stepEarthTale(dt); stepBreakin(dt);
  stepLine(dt); tiedStep();
}
function viewChapter(dt) { const w = G.planet && G.planet.id; if (w === 'verdant' || w === 'nocturne') shadeStandIns(dt); if (w === 'verdant') viewVerdant(dt); else if (w === 'nocturne') viewNocturne(dt); else if (w === 'earth') viewEarthTale(dt); if (w !== 'nocturne' && (LN.hudOn || CS.hudOn)) { hudPetals(); hudClues(); } viewBreakin(dt); viewLine(dt); } // the lantern and the clues do not travel with you

// Until a step is built it completes by itself. The real ones replace these: OWN_STEPS.v_cub = { at, hint, begin, step, skip }.
for (const id of ['v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch', 'v_pot', 'v_queen', 'n_pond', 'n_glove', 'n_three', 'n_trail', 'n_ball', 'n_door', 'n_shade', 'n_moon']) OWN_STEPS[id] = { at: () => null, step() { chapterMark(id); }, skip() { chapterMark(id); } };
for (const [id, who] of [['v_nalu', 'nalu'], ['n_ves', 'ves']]) OWN_STEPS[id] = { at: () => { const q = npcPos(NPC_BY_ID[who]); return { x: q.x, y: q.y, label: CHARACTERS[who].name }; }, hint: () => `Walk up to ${CHARACTERS[who].name}, then press ${K('e')}`, talk: n => n === who && chapterMark(id), skip() { chapterMark(id); } };
