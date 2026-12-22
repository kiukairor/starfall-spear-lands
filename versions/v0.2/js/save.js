// Progress persistence in localStorage.

const SAVE_KEY = 'spearlands.save.v1';
const SAVE_VERSION = 2;

function newProgress(avatar) {
  return {
    version: SAVE_VERSION,
    avatar,
    gold: 0,
    kills: 0,
    weapons: ['wooden_spear'],
    equipped: 'wooden_spear',
    potions: 1,
    maxHpLevel: 0,
    purse: false,
    owned: { [HOME_ZONE_ID]: true },
    zoneKills: {},
    thieves: [], // { zone, weapon }: master thieves hiding with stolen spears
    milestonesClaimed: 0,
    victory: false,
  };
}

function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data || !data.avatar || data.version > SAVE_VERSION) return null;
    // Fill in fields added after the save was written (v1 saves still load).
    const prog = Object.assign(newProgress(data.avatar), data, { version: SAVE_VERSION });
    prog.avatar = Object.assign(defaultAvatar(), data.avatar);
    prog.weapons = prog.weapons.filter(id => WEAPONS[id]);
    if (!prog.weapons.length) prog.weapons = ['wooden_spear'];
    if (!prog.weapons.includes(prog.equipped)) prog.equipped = prog.weapons[0];
    prog.owned = Object.fromEntries(Object.entries(prog.owned).filter(([id, v]) => v && ZONES.some(z => z.id === id)));
    prog.owned[HOME_ZONE_ID] = true;
    prog.thieves = prog.thieves.filter(t => WEAPONS[t.weapon] && ZONES.some(z => z.id === t.zone));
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
