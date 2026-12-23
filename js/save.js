// Progress persistence in localStorage.

const SAVE_KEY = 'starfall.save.v3';
let SAVE_SLOT = SAVE_KEY; // Captain's mode writes somewhere else (js/captain.js)
const SAVE_VERSION = 3;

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
    falls: null,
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
    prog.unlocked = prog.unlocked.filter(id => PLANET_BY_ID[id]);
    if (!PLANET_BY_ID[prog.planet] || !prog.unlocked.includes(prog.planet)) prog.planet = START_PLANET;
    prog.story.step = clamp(prog.story.step, 0, MAIN_QUEST.length - 1);
    return prog;
  } catch (err) {
    console.warn('Could not read save', err);
    return null;
  }
}

function writeSave(prog) {
  try {
    localStorage.setItem(SAVE_SLOT, JSON.stringify(prog));
  } catch (err) {
    console.warn('Could not write save', err);
  }
}
