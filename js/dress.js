// "Change clothes" in the pause menu: the hero you play puts on something else, and everything else stays as it is. The page is the one on which a hero is made (js/avatar.js),
// with the rows that are clothes, hair and beard. "Done" puts it on and saves, "Cancel" and Esc change nothing. The game stands still all the while.
const DRESS = { on: false, btn: null, back: null, known: null }, DRESS_ROWS = new Set(['hair', 'hairColor', 'beard', /* second column */ 'headgear', 'suit', 'shoes', /* third: the colours, and the cape where one sees it without scrolling */ 'outfit', 'pants', 'cape', 'shoeColor', 'accent']);
// Why not now? Empty when the hero stands free on a world.
function dressWhy() {
  const p = G.player; if (!G.running || !p || !G.prog || !R.hero || p.hp <= 0) return 'not now';
  if (insideOn()) return 'not down here'; // the cellars and the root run as a flight of their own
  if (G.flight || G.warping) return 'not while you fly';
  if (G.kart) return 'get out first';
  if (G.cine || G.dialogue || G.modal || G.title || G.prologue || G.hush || G.holdHero || G.grabbed || R.heroHide || CV.cam) return 'not in this scene';
  if (BLIGHT.on || DRUM.on || FIFTH.film || bkOn() && (['night', 'out'].includes(hallState()) || BK.guest || BK.cut || BK.stand)) return 'not in this scene';
  if (G.planet.id === 'earth') { const f = earthProg().fin | 0; if (f > 0 && f < 5 && !earthProg().dawn) return 'not in this hour'; if (earthJob) return 'not during a job'; }
  if (G.combatT > 0 || G.enemies.some(e => !e.dead && !e.echo && (isBoss(e) || e.aware || dist(e.x, e.y, p.x, p.y) < 14 * PX) && dist(e.x, e.y, p.x, p.y) < 40 * PX)) return 'not in a fight';
  if (p.depth >= SWIM_DEPTH || p.dive > 0) return 'not in the water';
  return '';
}
function dressLabel() { const why = dressWhy(), b = DRESS.btn; if (!b) return; b.disabled = !!why; b.textContent = why ? `Change clothes: ${why}` : 'Change clothes'; }
function openDress() {
  if (DRESS.on || !G.paused || dressWhy()) return; DRESS.on = true; DRESS.known = new Set(FOLK.cuts.keys()); hideScreen('pause-screen'); DRESS.back.classList.remove('hidden');
  dressBehind(true); AvatarCreator.open(av => closeDress(av), G.prog.avatar, DRESS_ROWS); updatePauseButton(); sfx('ui', 0.5);
}
function dressBehind(on) { $('hud').style.visibility = on ? 'hidden' : ''; const s = $('avatar-screen').style; s.backdropFilter = s.webkitBackdropFilter = on ? 'blur(7px)' : ''; s.background = on ? 'rgba(6, 8, 12, 0.82)' : ''; } // nothing of the game reads through the page
function closeDress(av) {
  if (!DRESS.on) return; DRESS.on = false; if (!av) AvatarCreator.close(); AvatarCreator.release(); DRESS.back.classList.add('hidden'); dressBehind(false);
  const old = folkMeshOf(R.hero), was = old && [...FOLK.cuts].find(q => q[1].hi === old.geometry || q[1].lo === old.geometry);
  if (av && JSON.stringify(av) !== JSON.stringify(G.prog.avatar)) { G.prog.avatar = av; syncHero(); for (let i = LODS.length - 1; i >= 0; i--) if (LODS[i].m === old) LODS.splice(i, 1); saveGame(); if (was) DRESS.known.delete(was[0]); }
  for (const [key, cut] of [...FOLK.cuts]) if (!DRESS.known.has(key) && !LODS.some(l => l.m !== old && l.hi === cut.hi)) { for (const g of [cut.hi, cut.lo]) { g.dispose(); for (const k of [...CLOTH.fits.keys()]) if (k.startsWith(g.uuid)) { CLOTH.fits.get(k).clasp.dispose(); CLOTH.fits.delete(k); } } FOLK.cuts.delete(key); } // what was only tried on is given back
  DRESS.known = null; showScreen('pause-screen'); dressLabel(); updatePauseButton(); sfx('ui', 0.5);
}
function folkMeshOf(model) { let m = null; if (model) model.traverse(o => { if (o.isSkinnedMesh && o.fit) m = o; }); return m; }
{
  const at = $('pause-story'), b = DRESS.btn = document.createElement('button'); b.id = 'pause-dress'; b.className = 'btn'; b.textContent = 'Change clothes'; b.onclick = openDress; at.before(b);
  const c = DRESS.back = document.createElement('button'); c.id = 'av-cancel'; c.className = 'btn hidden'; c.textContent = 'Cancel'; c.onclick = () => closeDress(null); $('av-start').after(c);
  const pause = togglePause; togglePause = function (force) { if (DRESS.on) { closeDress(null); return; } pause(force); if (G.paused) dressLabel(); };
  const key = onKeyPress; onKeyPress = function (k, printed = k) { if (DRESS.on && k !== 'm' && printed !== 'm') { if (k === 'escape' && performance.now() - (LOOK.escAt || -9e9) >= 250) closeDress(null); return; } key(k, printed); };
}
