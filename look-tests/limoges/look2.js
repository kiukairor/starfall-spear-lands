// ONE switch for everything new in the pilot: the new look and the new fights, only in the places of the list PILOT.
// LOOK2 is fixed when the page loads. Default: on. "?look=old" switches it off, "?look=new" on again; the browser remembers it ("starfall-look2").
// The button "Look: new / old" in the top bar and the key L flip it and load the page again at the same place.
// Rule for every builder: new things ask look2For(place). With the switch off, and in every other place, the game is exactly the old one.
const KEY = 'starfall-look2';
export const PILOT = ['street', 'school', 'newyork'];   // Old town of Limoges, the school in Tokyo, New York 1989
PILOT.push('roof');   // wave 1: the roof of the tower in Tokyo (roof2.js)
PILOT.push('reunion');   // La Réunion: the beach, the lava, the old man's house
PILOT.push('liftoff');   // wave 1: the take-off in Kabylia, built again (liftoff2.js)
PILOT.push('darkhome');   // The Dark, Home: Beaubreuil by night, and again in the morning
PILOT.push('china');   // wave 1: the kiln town of 1650, rebuilt (china2.js)
PILOT.push('cell');   // wave 2: the cell of the dark, rebuilt (cell2.js)
PILOT.push('mafate');   // wave 2: Mafate, the hole in the mountains of La Réunion, rebuilt (mafate2.js)
PILOT.push('wish');   // wave 2: the city that waits, rebuilt (wish2.js)
PILOT.push('last', 'after', 'beaubreuil');   // wave 2: the quarter Beaubreuil by day (The Last Key, 4:13, and the normal visit), rebuilt (beau2.js)
PILOT.push('london');   // wave 2: the home in London on a grey morning with rain, rebuilt (london2.js)
PILOT.push('opening');   // the walk with Papi, the very beginning: the same street as 'street'
let on = true;
try { const s = localStorage.getItem(KEY); if (s === '0') on = false; } catch { }
try { const q = new URLSearchParams(location.search).get('look'); if (q === 'old') on = false; else if (q === 'new') on = true; } catch { }
try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { }
export const LOOK2 = on;
export const look2For = id => LOOK2 && PILOT.includes(id);
// the new fights (fight2.js, fight3.js) can also run in a place that has no new light yet: its name goes into this list, and its fights say `place: 'name'`
export const FIGHTS = ['tower'];   // the tower in Tokyo: lobby, floors 24 and 41, the leader
export const fight2For = id => LOOK2 && (PILOT.includes(id) || FIGHTS.includes(id));
// flip and load again. The place goes into the address (#place), so the same place opens, and "?look=" says which look
export function look2Flip(place) {
  try { localStorage.setItem(KEY, LOOK2 ? '0' : '1'); } catch { }
  const u = new URL(location.href); u.searchParams.set('look', LOOK2 ? 'old' : 'new'); if (place) u.hash = '#' + place;
  try { history.replaceState(null, '', u); } catch { } location.reload();
}
// the button and the key. o.place(): the name of the place now. o.busy(): true while L belongs to somebody else (a fight, the little console, a race)
export function look2Button(o = {}) {
  if (typeof document === 'undefined' || document.getElementById('look2')) return;
  const st = document.createElement('style'); st.textContent = '#look2{position:fixed;right:calc(max(18px,env(safe-area-inset-right)) + 262px);top:max(14px,env(safe-area-inset-top));font-size:13px;font-weight:500;color:rgba(255,255,255,.82);padding:10px;text-shadow:0 1px 6px #000;z-index:5;white-space:nowrap}#look2.new{color:#e9bb62}#look2.away{opacity:.5}.fight #look2,.racing #look2,.playing #look2,.flat #look2{display:none}@media(max-width:760px){#look2{right:max(18px,env(safe-area-inset-right));top:calc(max(14px,env(safe-area-inset-top)) + 34px)}}';
  document.head.append(st);
  const b = document.createElement('button'); b.id = 'look2'; b.type = 'button'; b.textContent = 'Look: ' + (LOOK2 ? 'new' : 'old'); b.className = LOOK2 ? 'new' : ''; b.setAttribute('aria-pressed', LOOK2);
  document.body.append(b);
  const place = () => { try { return o.place?.() || ''; } catch { return ''; } }, busy = () => { try { return !!o.busy?.(); } catch { return false; } };
  const show = () => { const p = place(), here = !p || PILOT.includes(p); b.classList.toggle('away', !here); b.title = (here ? 'Old look or new look' : 'The new look is not in this place yet') + ' · L'; };
  show(); setInterval(show, 700);
  b.onclick = () => { if (!busy()) look2Flip(place()); else b.blur(); };
  addEventListener('keydown', e => {
    if (e.code !== 'KeyL' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target, a = document.activeElement; for (const n of [t, a]) if (n && (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable)) return;
    if (document.body.classList.contains('fight') || busy()) return;
    look2Flip(place());
  });
}
