// Progress persistence in localStorage.

const SAVE_KEY = 'spearlands.save.v1';

function newProgress(avatar) {
  return {
    version: 1,
    avatar,
    gold: 0,
    kills: 0,
    weapons: ['wooden_spear'],
    equipped: 'wooden_spear',
    potions: 1,
    maxHpLevel: 0,
    owned: { [HOME_ZONE_ID]: true },
    zoneKills: {},
    milestonesClaimed: 0,
    victory: false,
  };
}

function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data || data.version !== 1 || !data.avatar) return null;
    // Fill in fields added after the save was written.
    const prog = Object.assign(newProgress(data.avatar), data);
    prog.weapons = prog.weapons.filter(id => WEAPONS[id]);
    if (!prog.weapons.length) prog.weapons = ['wooden_spear'];
    if (!WEAPONS[prog.equipped]) prog.equipped = prog.weapons[0];
    return prog;
  } catch (err) {
    console.warn('Could not read save', err);
    return null;
  }
}

function writeSave(prog) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(prog));
  } catch (err) {
    console.warn('Could not write save', err);
  }
}
