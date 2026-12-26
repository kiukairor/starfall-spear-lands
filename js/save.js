// Progress persistence in localStorage.

const SAVE_KEY = 'starfall.save.v3';
let SAVE_SLOT = SAVE_KEY; // Captain's mode writes somewhere else (js/captain.js)
const SAVE_VERSION = 8; // 4: story.at, the name of the step; 5: the new Kesh; 6: the new Verdant and Nocturne; 7: the new Glacius (oldGlacius in js/hall.js); 8: Earth

function newProgress(avatar) {
  const owned = {};
  for (const z of ZONES) if (z.outpost) owned[z.id] = true;
  return {
    version: SAVE_VERSION,
    avatar,
    gold: 0,
    kills: 0,
    weapons: ['scrap_spear'],
    equipped: 'scrap_spear',
    hotbar: ['scrap_spear'],
    gadgets: [],
    gadget: null,
    potions: 2,
    maxHpLevel: 0,
    purse: false,
    owned,
    zoneKills: {},
    found: {}, opened: {}, cleared: {}, seen: {}, vigor: 0, rest: null, // exploring: see js/explore.js
    thieves: [], // { zone, weapon }: infiltrators hiding with stolen weapons
    milestonesClaimed: 0,
    victory: false,
    planet: START_PLANET,
    unlocked: [START_PLANET],
    story: newStory(),
    playTime: 0,
    difficulty: CHALLENGE_DEFAULT, // js/challenge.js
    guide: 1, guideAsk: 0, // led by the hand (js/leads.js): on in a new game, but for Starbreaker (js/main.js)
    falls: null,
    earth: null, // the town at twelve past four (js/earthtale.js)
    green: null, night: null, // the chapters of Verdant and Nocturne (js/chapter.js)
    rattle: null, // the toy box: seen, cup, times... (js/rattle.js); null: never been there
    prologue: 'raid', // 'raid': the opening fight still has to be won; 'done'
  };
}

function loadSave() { return loadSaveFrom(SAVE_SLOT); }
function loadSaveFrom(slot) {
  try {
    const data = JSON.parse(localStorage.getItem(slot));
    if (!data || !data.avatar || data.version > SAVE_VERSION) return null;
    // Fill in fields added after the save was written.
    const prog = Object.assign(newProgress(data.avatar), data, { version: SAVE_VERSION });
    delete prog.newLevel; if (!data.difficulty) prog.newLevel = true; // saves from before there was a choice
    if (!CHALLENGE[prog.difficulty]) prog.difficulty = CHALLENGE_DEFAULT;
    if (data.guide === undefined) { prog.guide = 0; prog.guideAsk = 1; } // a game from before there was a guide: asked once
    if (!data.prologue) prog.prologue = 'done'; // saves from before the opening existed
    prog.avatar = calmColours(Object.assign(defaultAvatar(), data.avatar));
    prog.story = Object.assign(newStory(), data.story);
    prog.weapons = prog.weapons.filter(id => WEAPONS[id]);
    if (!prog.weapons.length) prog.weapons = ['scrap_spear'];
    if (!prog.weapons.includes(prog.equipped)) prog.equipped = prog.weapons[0];
    prog.hotbar = (data.hotbar || prog.weapons).filter(id => prog.weapons.includes(id)).slice(0, 9);
    if (!prog.hotbar.length) prog.hotbar = prog.weapons.slice(0, 9);
    prog.gadgets = prog.gadgets.filter(id => GADGETS[id]);
    if (!prog.gadgets.includes(prog.gadget)) prog.gadget = prog.gadgets[0] || null;
    prog.owned = Object.fromEntries(Object.entries(prog.owned).filter(([id, v]) => v && ZONE_BY_ID[id]));
    for (const z of ZONES) if (z.outpost) prog.owned[z.id] = true;
    prog.thieves = prog.thieves.filter(t => WEAPONS[t.weapon] && ZONE_BY_ID[t.zone]);
    prog.thieves = prog.thieves.filter(t => { if (ZONE_BY_ID[t.zone].planet !== 'verdant') return true; if (!prog.weapons.includes(t.weapon)) prog.weapons.push(t.weapon); return false; }); // nobody hides on Verdant any more: what a thief had there comes back
    prog.unlocked = prog.unlocked.filter(id => PLANET_BY_ID[id]);
    if (!PLANET_BY_ID[prog.planet] || !prog.unlocked.includes(prog.planet)) prog.planet = START_PLANET;
    prog.story = readStory(prog, data.version | 0);
    return prog;
  } catch (err) {
    console.warn('Could not read save', err);
    return null;
  }
}

// The step is kept by name (story.at) since version 4. Before that there was only a number, and Pyra had another chapter.
function readStory(prog, version) {
  const s = prog.story; let i = stepOfSave(s), id = MAIN_QUEST[i].id; const was = s.at || STEPS_V3[s.step | 0];
  // The old chapter of Kesh is gone: whoever stood in it gets the new one whole. The Star Key they may hold already is not given twice.
  if (/^k_(zara|stones|temple|wyrm|raxa)$/.test(was)) { s.flags.keshNew = true; if (was === 'k_raxa') s.flags.keshKey = true; }
  if (version < 5 && was === 'to_nocturne' && prog.planet !== 'nocturne') { i = stepIndex('k_sky'); id = 'k_sky'; s.flags.keshNew = true; } // the first flight to Nocturne is not what it was
  if (version < 5 && i > STEP_AT.k_sky) s.flags.keshNew = true;
  if (version < 6) { // Verdant and Nocturne are new. Whoever stood in the middle of one gets it whole, with credits for what was collected; whoever is past them finds them open (js/chapter.js)
    if (was === 'v_spores') prog.gold += 60 * (s.count | 0); if (was === 'n_shards') prog.gold += 50 * (s.count | 0);
    if (was === 'v_pumps') prog.gold += 240;
    const to = was === 'v_queen' ? 'v_cub' : null; // a game that stood before Shade stays there: all before him counts as done (healBook in js/case.js gives them lantern, spells and clues)
    if (to) { id = to; i = STEP_AT[to]; }
    chapterCatchUp(prog, i);
  }
  if (version < 7) oldGlacius(prog, was, i);
  if (id !== was || !s.at && i === STEP_AT.p_light) { s.count = 0; s.points = []; if (prog.buddy) prog.buddy.kiln = Math.min(prog.buddy.kiln || 0, i > STEP_AT.p_light ? 3 : 0); }
  if (!s.at && i === STEP_AT.p_light) s.flags.crashAgain = true; // the old chapter of Pyra is gone: they land in the new one (js/crash.js)
  if (!s.at && i >= STEP.voss) (prog.buddy = prog.buddy || { zap: 0 }).kiln = 3;
  if (s.side) { delete s.side.dex_mechs; delete s.side.zara_bounty; }
  s.step = i; s.at = id; return s;
}

function writeSave(prog) {
  try {
    prog.story.at = MAIN_QUEST[prog.story.step].id;
    localStorage.setItem(SAVE_SLOT, JSON.stringify(prog));
  } catch (err) {
    console.warn('Could not write save', err);
  }
}
