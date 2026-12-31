// The case file on the phone: what you found, what ARIA thinks, and what you decided to write down. It stays when you leave.
const $ = i => document.getElementById(i), KEY = 'starfall-case'; const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const Kase = { ...{ title: '', victim: '', clues: [], who: '', stage: 0 }, ...load(),
  save() { try { localStorage.setItem(KEY, JSON.stringify({ title: this.title, victim: this.victim, clues: this.clues, who: this.who, stage: this.stage })); } catch { } this.draw(); },
  reset() { Object.assign(this, { title: '', victim: '', clues: [], who: '', stage: 0 }); this.save(); },
  open(title, victim) { this.title = title; this.victim = victim; this.save(); },
  has(id) { return this.clues.some(c => c.id === id); },
  // mine: true when you wrote your own idea and not hers
  add(c) { this.clues = this.clues.filter(q => q.id !== c.id).concat(c); this.save(); },
  get trust() { return this.clues.length ? this.clues.filter(c => !c.mine).length / this.clues.length : 1; },
  toggle(v) { const e = $('case'); const on = v ?? e.className !== 'on'; if (on && !this.title) return false; e.className = on ? 'on' : ''; $('casebtn').setAttribute('aria-expanded', on); return on; },
  draw() { const b = $('casebtn'); if (!b) return; b.className = this.title ? 'on' : ''; b.textContent = 'Case file' + (this.clues.length ? ' (' + this.clues.length + ')' : ''); $('ctitle').textContent = this.title; $('cvictim').textContent = this.victim; const L = $('clues'); L.textContent = ''; for (const c of this.clues) { const li = document.createElement('li'), h = document.createElement('b'), p = document.createElement('span'), w = document.createElement('i'); h.textContent = c.what; p.textContent = c.note; w.textContent = c.mine ? 'My idea. ARIA said: ' + c.aria : 'This is what ARIA thinks.'; w.className = c.mine ? 'mine' : ''; li.append(h, p, w); L.append(li); } if (!this.clues.length) { const li = document.createElement('li'); li.textContent = 'Nothing yet.'; L.append(li); } $('cwho').textContent = this.who || 'Nobody yet'; } };

// What Shiyo learns in the little game, you learn in real life. Three skills. They stay in the browser.
const SKEY = 'starfall-skills'; let have = []; try { have = JSON.parse(localStorage.getItem(SKEY)) || []; } catch { }
export const LIST = { feet: ['Quick feet', 'You run faster, and you dodge further.', 'Finish land 2'], heart: ['Big heart', 'One more life in every fight.', 'Finish land 3'], leaf: ['The leaf', 'In a fight, press L. It opens and knocks everybody down.', 'Beat King Tick'], wind: ['Second wind', 'Once in every fight, when you are beaten, you get up again.', 'Climb the mountain in Kabylia'] };
export const Skills = { has: k => have.includes(k), give(k) { if (have.includes(k)) return false; have.push(k); try { localStorage.setItem(SKEY, JSON.stringify(have)); } catch { } return true; }, get all() { return [...have]; } };
