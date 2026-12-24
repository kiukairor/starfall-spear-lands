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

const CHAPTER_KEY = { verdant: 'green', nocturne: 'night' };
const CHAPTER_STEPS = {
  verdant: ['v_nalu', 'v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch', 'v_pot', 'v_queen'],
  nocturne: ['n_ves', 'n_pond', 'n_glove', 'n_three', 'n_trail', 'n_ball', 'n_door', 'n_shade', 'n_moon'],
};
const chapterWorld = id => (CHAPTER_STEPS.verdant.includes(id) ? 'verdant' : CHAPTER_STEPS.nocturne.includes(id) ? 'nocturne' : null);
const HANDS = { tied: false, world: null }, CHAPTER_GOALS = {};

function chapterOf(world = G.planet.id) { const k = CHAPTER_KEY[world]; return G.prog[k] || (G.prog[k] = { done: {} }); }
const chapterHas = id => !!(G.prog && G.prog[CHAPTER_KEY[chapterWorld(id)]] || { done: {} }).done[id];
const chapterNext = world => CHAPTER_STEPS[world].find(id => !chapterHas(id)) || null;
// The story passes through this chapter now (not before it, not after it).
const chapterInStory = world => { const L = CHAPTER_STEPS[world], s = G.prog.story.step; return s >= STEP_AT[L[0]] && s <= STEP_AT[L[L.length - 1]]; };
const chapterLater = world => G.prog.story.step > STEP_AT[CHAPTER_STEPS[world][CHAPTER_STEPS[world].length - 1]] && !!chapterNext(world); // a game from before R11, back for the rest

function chapterMark(id) {
  const w = chapterWorld(id), c = chapterOf(w); if (c.done[id]) return false; c.done[id] = 1;
  if (stepIs(id)) { completeStep(); return true; }
  const st = MAIN_QUEST[STEP_AT[id]]; cheer(st); sfx('quest'); if (st.reward && st.reward.gold) { G.prog.gold += st.reward.gold; toast(`+${st.reward.gold} credits`, '#ffd54a'); }
  setGoal(true, 2.5); saveGame(); return true;
}
const chapterCount = id => (chapterOf(chapterWorld(id)).n || {})[id] | 0; // how far a step with a count is: 2 of 3
function chapterAdd(id) { const c = chapterOf(chapterWorld(id)); c.n = c.n || {}; c.n[id] = (c.n[id] | 0) + 1; saveGame(); return c.n[id]; }
// Every step the story has passed inside its own chapter is done (a jump of the captain, a save taken up in the middle).
function chapterCatchUp(prog, step, all) {
  for (const w in CHAPTER_STEPS) { const L = CHAPTER_STEPS[w], k = CHAPTER_KEY[w], last = STEP_AT[L[L.length - 1]]; if (step > last && !all) continue; const c = prog[k] || (prog[k] = { done: {} }); for (const id of L) if (STEP_AT[id] < step) c.done[id] = 1; }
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
const tiedHands = () => !!G.planet && HANDS.world === R.world && HANDS.tied;
function smallScreen(id) { const v = id || ''; if (document.body.dataset.small !== v) document.body.dataset.small = v; }

// ---------- Every frame, before the friends move ----------

function stepChapter(dt) {
  const w = G.planet.id;
  if (HANDS.world !== R.world) { HANDS.world = R.world; HANDS.tied = w === 'verdant' || w === 'nocturne' && !!chapterNext('nocturne'); smallScreen(w === 'verdant' ? 'verdant' : HANDS.tied ? 'nocturne' : ''); }
  if (w === 'verdant') stepVerdant(dt); else if (w === 'nocturne') stepNocturne(dt);
  stepLine(dt);
}
function viewChapter(dt) { const w = G.planet && G.planet.id; if (w === 'verdant') viewVerdant(dt); else if (w === 'nocturne') viewNocturne(dt); viewLine(dt); }

// Until a step is built it completes by itself. The real ones replace these: OWN_STEPS.v_cub = { at, hint, begin, step, skip }.
for (const id of ['v_cub', 'v_drum', 'v_lily', 'v_hide', 'v_itch', 'v_pot', 'v_queen', 'n_pond', 'n_glove', 'n_three', 'n_trail', 'n_ball', 'n_door', 'n_shade', 'n_moon']) OWN_STEPS[id] = { at: () => null, step() { chapterMark(id); }, skip() { chapterMark(id); } };
for (const [id, who] of [['v_nalu', 'nalu'], ['n_ves', 'ves']]) OWN_STEPS[id] = { at: () => { const q = npcPos(NPC_BY_ID[who]); return { x: q.x, y: q.y, label: CHARACTERS[who].name }; }, hint: () => `Walk up to ${CHARACTERS[who].name}, then press ${K('e')}`, talk: n => n === who && chapterMark(id), skip() { chapterMark(id); } };
