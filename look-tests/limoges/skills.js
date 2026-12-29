// What Shiyo learns in the little game, you learn in real life. Three skills. They stay in the browser.
const KEY = 'starfall-skills'; let have = []; try { have = JSON.parse(localStorage.getItem(KEY)) || []; } catch { }
export const LIST = { feet: ['Quick feet', 'You run faster, and you dodge further.', 'Finish land 2'], heart: ['Big heart', 'One more life in every fight.', 'Finish land 3'], leaf: ['The leaf', 'In a fight, press L. It opens and knocks everybody down.', 'Beat King Tick'] };
export const Skills = { has: k => have.includes(k), give(k) { if (have.includes(k)) return false; have.push(k); try { localStorage.setItem(KEY, JSON.stringify(have)); } catch { } return true; }, get all() { return [...have]; } };
