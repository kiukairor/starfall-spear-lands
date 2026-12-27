// Captain's mode: a grown-up types a code and may then go anywhere, whatever has been finished: every world, every step of the
// story, every boss, film and flight, up to the last one. It is not a secret kept from anybody who reads this file, only a lock
// that a child does not open by accident.
//
// The hero of the normal game is never touched: this mode has a save of its own (SAVE_SLOT in js/save.js), made from a copy, and
// the title screen always goes back to the normal one.
//   captainPanel()     the list of places (L)
//   captainSkip()      ends whatever is going on now: a film, a talk, a flight, a fight, a puzzle (K)
//   captainGo(place)   builds the story as if everything before had been done, and puts you there

const CAPTAIN_KEY = 'starfall.captain.v1', CAPTAIN_PASS = 'starfall.pass', CAPTAIN_SET = 'starfall.captain.set';
const CAPTAIN_LOCK = '1n8enyx';
const CAP = { open: false, was: false, tab: 'worlds', run: 0, set: Object.assign({ sera: 'home', page: 'keep', safe: true }, JSON.parse(localStorage.getItem(CAPTAIN_SET) || '{}')) };
const captainHash = t => { let h = 0x1f3d5b79; const s = 'spear lands ' + t.toLowerCase().replace(/[^a-z0-9]/g, ''); for (let k = 0; k < 300; k++) for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); };
const captainKnown = () => localStorage.getItem(CAPTAIN_PASS) === CAPTAIN_LOCK;
const captainOn = () => !!(G.prog && G.prog.captain);

// ---------- The story as if you had played it ----------

const CAPTAIN_ARMS = { haven: ['scrap_spear'], glacius: ['pulse_spear', 'ion_repeater'], verdant: ['cryo_lance', 'frost_carbine'], kesh: ['plasma_katana', 'sun_bow'], nocturne: ['solar_lance', 'rail_gun'], pyra: ['shadow_edge', 'plasma_launcher'], earth: ['shadow_edge', 'plasma_launcher'] };
function captainPlanet(i) { // where you stand when step i begins
  const st = MAIN_QUEST[i]; if (i >= STEP.morning) return 'haven'; if (i === STEP.circle) return 'pyra';
  return st.type === 'travel' || st.type === 'own' && !stepPlanet(st) ? captainPlanet(i - 1) : stepPlanet(st) || START_PLANET;
}
function captainProg(step, planet) {
  const mine = CAP.hero || newHeroAvatar(), g = newProgress(Object.assign(defaultAvatar(), mine)), reached = new Set(['haven', planet]);
  if (!g.avatar.name) g.avatar.name = 'Captain';
  MAIN_QUEST.forEach((s, i) => {
    if (i >= step) return; if (s.type === 'travel') reached.add(s.planet); const r = s.reward || {};
    if (r.key) { g.story.keys++; g.vigor += 10; } if (r.flag) g.story.flags[r.flag] = true; if (r.gadget && GADGETS[r.gadget]) { g.gadgets.push(r.gadget); g.gadget = r.gadget; }
  });
  const chapter = PLANETS.map(p => p.id).filter(id => reached.has(id));
  if (step > STEP_AT.h_lumen) g.story.flags.page = CAP.set.page; if (step > STEP.voss) g.story.flags.walked = true; // what was done with the folded page (js/page.js)
  g.captain = 1; g.prologue = 'done'; g.story.step = step; g.planet = planet; g.unlocked = PLANETS.map(p => p.id).concat(step > STEP.voss ? ['earth'] : []); g.flown = chapter; g.gold = 600 + 700 * chapter.length; g.potions = 5; g.maxHpLevel = Math.min(5, chapter.length - 1);
  g.difficulty = CAP.level || CHALLENGE_DEFAULT; g.guide = CAP.guide ?? (CAP.level === 'breaker' ? 0 : 1);
  g.weapons = chapter.flatMap(id => CAPTAIN_ARMS[id]).filter(id => WEAPONS[id]); g.space = { seen: {}, won: {}, trips: chapter.length - 1, downed: 0 };
  for (const e of SPACE_STORY) if (reached.has(e.planet) && MAIN_QUEST.findIndex(s => s.type === 'travel' && s.planet === e.planet) < step) { g.space.seen[e.id] = g.space.won[e.id] = true; if (WEAPONS[e.reward]) g.weapons.push(e.reward); if (e.id === 'blacksun') g.space.sera = CAP.set.sera; }
  g.weapons = [...new Set(g.weapons)]; const near = CAPTAIN_ARMS[planet]; g.equipped = g.weapons.includes(near[0]) ? near[0] : 'scrap_spear';
  g.hotbar = [...new Set(['scrap_spear', g.equipped, ...near.filter(id => g.weapons.includes(id)), ...g.weapons])].slice(0, 9).sort((a, b) => g.weapons.indexOf(a) - g.weapons.indexOf(b));
  if (step >= STEP_AT.g_look) g.anom = { date: 1, on: 1 }; g.buddy = { zap: step > STEP_AT.g_thief ? 4 : 0, kiln: kilnAt(step) }; if (step > STEP.voss) g.gateSeen = 1;
  g.story.at = MAIN_QUEST[step].id; kilnFlags(g.story, step); chapterCatchUp(g, step, true); if (step > STEP_AT.e_lamps && g.earth && g.earth.done) Object.assign(g.earth.done, { e_plates: 1, e_bus: 1, e_match: 1, e_cattle: 1, e_bell: 1 }, step > STEP_AT.e_under ? { e_search: 1 } : {}); /* five lamps are out by then, or the last one asks for nobody */ if (step > STEP_AT.e_413) { if (step < STEP.done) g.earth.dawn = 1; g.earth.trueFifth = 2; g.story.keys++; g.vigor += 10; } if (step > STEP.voss) g.story.flags.vossGone = true;
  if (step >= STEP.done) { g.victory = true; g.story.flags.victory = true; g.thanked = g.asked = 1; }
  return g;
}

// ---------- Going there ----------

// Whatever is running is brought to its own end first (a film gives the hands, the music and the light back when it is over), but
// on a copy, so that nothing of it is ever written into the normal game.
function captainSettle() {
  if (!G.running) return; saveGame(); SAVE_SLOT = CAPTAIN_KEY; G.prog = JSON.parse(JSON.stringify(G.prog)); G.prog.captain = 1; G.paused = false; G.kart = null;
  for (let n = 0; n < 60 && (G.cine || G.dialogue || G.flight); n++) {
    if (G.flight) { const F = G.flight; F.onArrive = () => { G.warping = false; }; if (F.road) { rattleQuit(); endPrism(true); } else { if (F.last) scoreClock(0); arriveFlight(true); } }
    else if (G.cine) endCine(); else { G.dialogue.i = G.dialogue.lines.length; nextDialogueLine(); }
  }
  walkOff(); fifthOff(); dropPicture(); SLITRAIN.film = null; returnHands(); G.holdHero = null; CV.cam = null; R.heroPose = null; document.body.classList.remove('look-out'); showLift(false); PED.film = PED.hold = false; PED.held = null;
  G.warping = false; G.prologue = null; G.hush = false; G.firstMorning = false; G.clearNight = 0; G.landT = 0; G.trial = null; R.shipFall = 0; R.handsFree = false; R.ariaAt = null; R.heroNod = 0; R.heroHide = false; R.camera.up.set(0, 1, 0); R.camera.rotation.order = 'XYZ'; DG.film = false; HC.film = false; KN.say.length = 0;
  scoreRelease(); scoreClock(0); cloudWhite(0, 0.8); nightfall(0); Voice.stop(); document.body.classList.remove('on-white', 'cine', 'bigmap'); MAPV.big = false; hideScreen('modal-screen'); hideScreen('pause-screen'); hideScreen('flight-hud'); hideScreen('dialogue');
}
// Open ground about d pixels from a point, in sight of it; and turn to face it.
function captainStand(x, y, d) {
  if (onRoad() && !convoyStands()) { const p = G.player; p.angle = R.cam.yaw = Math.atan2(y - p.y, x - p.x); R.cam.ready = false; return; } // on the convoy you stay where you are, and look there
  let best = null, bs = 1e9; for (let r = Math.max(50, d * 0.6); r < d * 1.5 + 60; r += 24) for (let i = 0; i < 32; i++) {
    const a = i / 32 * TAU, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (blockedAt(u, v, 24) || landD(u / PX, v / PX) > -1.2) continue;
    const s = Math.abs(r - d) + (clearLine(u, v, x + Math.cos(a) * 60, y + Math.sin(a) * 60) ? 0 : 400) + Math.abs(Math.sin(a) - 1) * 30; if (s < bs) { bs = s; best = [u, v]; }
  }
  const p = G.player; if (best) { p.x = best[0]; p.y = best[1]; } p.angle = R.cam.yaw = Math.atan2(y - p.y, x - p.x); LOOK.tilt = -0.02; R.cam.ready = false; G.currentZone = zoneAt(p.x, p.y);
}
const CAPTAIN_NEAR = { talk: 210, reach: 420, boss: 640, kill: 520, collect: 520, activate: 260, ship: 240, travel: 200, own: 150 };
function captainFace() { const t = questTarget(); if (t) captainStand(t.x, t.y, CAPTAIN_NEAR[currentStep().type] || 260); }

// place: { step, planet?, set?(prog), film?(), to? }. Without a film the step begins the way it does in the game. to: the film is a flight to this world.
function captainGo(o) {
  if (CAP.look) { CAP.look(o); return; } if (!captainKnown() || earthWaits(o.planet || captainPlanet(o.step), () => captainGo(o))) return; const run = ++CAP.run, normal = loadSaveFrom(SAVE_KEY); if (normal) { CAP.hero = normal.avatar; CAP.level = CAP.level || normal.difficulty; }
  if (captainOn()) { CAP.level = G.prog.difficulty; CAP.guide = G.prog.guide; } closeCaptain(); captainSettle(); SAVE_SLOT = CAPTAIN_KEY; hideScreen('menu-screen');
  const planet = o.planet || captainPlanet(o.step), g = captainProg(o.step, planet); if (o.set) o.set(g); CAP.quiet = true; startGame(g); CAP.quiet = false;
  if (!G.cine && !G.prologue) captainFace(); saveGame();
  const go = f => setTimeout(() => { if (CAP.run === run && G.running && captainOn()) f(); }, 60);
  if (o.film) go(o.film); else if (!G.cine && !G.prologue) go(() => { if (o.step < STEP.circle && G.prog.story.step === o.step) startStep(o.step); }); // (K may have been faster)
}
function captainArrive(id) { // a world the way the story reaches it: the landing, the welcome, and its first step
  if (id === START_PLANET) return captainGo({ step: 0 }); if (id === 'earth') return captainGo({ step: STEP_AT.to_earth, planet: 'pyra', to: 'earth', film: () => travelTo('earth') }); /* through the Gate, not across space */ const i = MAIN_QUEST.findIndex(s => s.type === 'travel' && s.planet === id);
  captainGo({ step: i, planet: id, film: () => arrivalShot(() => storyOnArrive(id)) });
}
const captainFlight = id => captainGo({ step: MAIN_QUEST.findIndex(s => s.type === 'travel' && s.planet === id), to: id, film: () => travelTo(id) });
const captainAt = (x, z, d) => captainStand(x * PX, z * PX, d * PX);
// The town with four of its worn places mended (js/earthhome.js); and the town as one finds it, at the edge of the market square, where the old town shows through.
const captainEdge = () => captainGo({ step: STEP_AT.e_lamps, planet: 'earth', set: g => { g.earth = g.earth || earthNew(); g.earth.done = Object.assign(g.earth.done || {}, { e_ticket: 1 }); }, film: () => { captainAt(434, 396, 5); G.player.angle = R.cam.yaw = 2.35; R.cam.ready = false; } });
const captainToday = () => captainGo({ step: STEP_AT.e_lamps, planet: 'earth', set: g => { g.earth = g.earth || earthNew(); g.earth.done = Object.assign(g.earth.done || {}, { e_ticket: 1 }, { e_lines: 1, e_bus: 1, e_plates: 1, e_cattle: 1 }); }, film: () => { captainAt(600.1, 411.1, 5); G.player.angle = R.cam.yaw = 0.64; R.cam.ready = false; } }); // the first look goes down the new avenue, not to the old station; and it is far enough from Awa: her new head takes some seconds to be made (js/faces.js)

// ---------- What there is to see ----------

const CAPTAIN_FILMS = [
  ['The first night: robots attack Haven', () => captainGo({ step: 0, set: g => { g.prologue = 'raid'; } })],
  ['The giant walker steps over the village', () => captainGo({ step: 0, film: () => { G.prologue = { state: 'cine', wave: 9, taught: {} }; harrowMorning(prologueWon); } })],
  ['The walker falls', () => captainGo({ step: STEP_AT.h_titan, film: () => { const s = MAIN_QUEST[STEP_AT.h_titan], z = ZONE_BY_ID[s.zone]; captainStand(z.cx + s.dx, z.cy + s.dy, 260); summonHarrow(); harrowFalls(completeStep); } })],
  ['Glacius: the calendar that is wrong', () => captainGo({ step: STEP_AT.g_brann, film: () => { captainAt(HALL.arch.x, HALL.arch.z, 3); calendarScene(anomState(G.prog)); } })],
  ['Glacius: the little electric friend', () => captainGo({ step: STEP_AT.g_thief })],
  ['Glacius: the way out, and the eye', () => captainGo({ step: STEP_AT.g_out })],
  ['Glacius: only the wave and the eye', () => captainGo({ step: STEP_AT.g_look, film: () => { captainAt(108, 32.6, 1); hallFilm(); } })],
  ['Kesh: the jump from the Lumen', () => captainArrive('kesh')],
  ['Kesh: the Wyrm looks at you', () => captainGo({ step: STEP_AT.k_back, film: () => wyrmLooks(completeStep) })],
  ['Kesh: the big brake, and the first night ever', () => captainGo({ step: STEP_AT.k_still, film: () => nightFilm(completeStep) })],
  ['Pyra: the crash, and the egg opens', () => captainFlight('pyra')],
  ['Pyra: the leap from the Dragon\'s Chair', () => captainGo({ step: STEP_AT.p_leap })],
  ['Pyra: he grows with every step to the Gate', () => captainGo({ step: STEP_AT.p_camp, film: () => { captainAt(89, 98, 1); buddyState().big = 0; G.ownKey = ''; startStep(STEP_AT.p_gate); } })],
  ['Pyra: you ride home', () => captainGo({ step: STEP_AT.p_ride })],
  ['Haven: the night they build your ship', () => captainGo({ step: STEP_AT.h_lumen, film: () => { startStep(STEP_AT.h_lumen); const s = shipPos(); captainStand(s.x, s.y, 260); setTimeout(() => { if (stepIs('h_lumen') && captainOn() && !G.cine) { const o = ownStep(); if (o.talk) o.talk('tobi'); } }, 400); } })],
  ['Haven: the folded page, and what you do with it', () => captainGo({ step: STEP_AT.h_lumen + 1, set: g => { delete g.story.flags.page; }, film: () => { const s = shipPos(); captainStand(s.x, s.y, 200); wakesAndAsks(MAIN_QUEST[STEP_AT.h_lumen].done, () => {}); } })],
  ['Pyra: he stands under the Gate and does not draw', () => captainGo({ step: STEP.voss, film: () => { const p = G.player; p.x = 109 * PX; p.y = 50 * PX; p.angle = R.cam.yaw = -Math.PI / 2; R.cam.ready = false; } })],
  ['Pyra: the empty hand', () => captainGo({ step: STEP.voss, set: g => { g.story.flags.walked = true; }, film: () => { captainAt(105, 24, 1); completeStep(); } })],
  ['Pyra: the Void Gate', () => captainGo({ step: STEP.voss, film: () => { captainAt(PED.x, PED.z, 8); gateReveal(); } })],
];
const CAPTAIN_END = [
  ['1 · The keys and the stones', () => captainGo({ step: STEP.keys })],
  ['1b · The same with four keys, and everything after it', () => captainGo({ step: STEP.keys, set: g => { g.story.keys = 4; if (g.earth) g.earth.trueFifth = 0; } })],
  ['2 · The ship comes to fetch you', () => captainGo({ step: STEP.circle, film: () => { const q = pedAt(0, 4.2); captainAt(q[0], q[1], 1.5); lumenComes(); } })],
  ['3 · The last flight', () => captainGo({ step: STEP.circle, film: () => travelTo('haven') })],
  ['The Hill: the fourth world, on the last flight', () => captainGo({ step: STEP.circle, film: () => { travelTo('haven'); hillNow(); } })],
  ['4 · The star that fell', () => captainGo({ step: STEP.circle, planet: 'haven' })],
  ['5 · The morning after', () => captainGo({ step: STEP.morning })],
  ['6 · The very last film', () => captainGo({ step: STEP.morning, film: () => { G.prog.thanked = 1; G.prog.victory = true; G.prog.story.flags.victory = true; circleCloses(() => startStep(STEP.done)); } })],
];
const CAPTAIN_EXTRAS = [
  ['After the story: Haven, free to go anywhere', () => captainGo({ step: STEP.done })],
  ['The apple orchard and its letter', () => captainGo({ step: STEP.done, set: g => { g.pages = Object.keys(PAGES).filter(id => id !== 'haven'); }, film: () => captainAt(ORCHARD.x, ORCHARD.y, 6) })],
  ['Drive a kart on Haven', () => captainGo({ step: STEP.done, film: () => { const q = garagePos(); captainStand(q.x, q.y, 220); startKart(Infinity, true); } })],
  ['Football against the fire imps', () => captainGo({ step: STEP_AT.p_match, film: () => captainAt(MATCH.x, MATCH.z, 8.5) })],
  ['Dive in Mirror Lake: eight things to find', () => captainGo({ step: STEP.done, film: () => captainAt(105, 14, 12.8) })],
  ['Kesh: a raid on the convoy, on foot', () => captainGo({ step: STEP_AT.k_race, film: () => { startStep(STEP_AT.k_race); setTimeout(() => { if (onRoad()) raidWave(); }, 900); } })],
  ['Kesh: a raid on the convoy, in a sail buggy', () => captainGo({ step: STEP_AT.k_buggy, film: () => { startStep(STEP_AT.k_buggy); takeBuggy(LR.arms[0]); } })],
  ['Kesh: race Skid to the Needle', () => captainGo({ step: STEP_AT.k_race, film: () => raceSkid() })],
  ['Kesh: the same race, the other way round', () => captainGo({ step: STEP_AT.k_race, film: () => startRace('needle', { back: true }) })],
  ['Kesh: drive along the back of the Wyrm', () => captainGo({ step: STEP_AT.k_back, film: () => ridesTheWyrm() })],
  ['Kesh after its story: stop the convoy whenever you like', () => captainGo({ step: STEP.done, planet: 'kesh' })],
  ['The Prism Run: a race on a road of light', () => captainGo({ step: STEP_AT.n_shade, planet: 'haven', set: g => { g.anom = { date: 1, on: 1, cracks: { haven: 2, glacius: 2 } }; }, film: () => startRace('first', {}, () => 0) })],
];
const captainBosses = () => MAIN_QUEST.map((s, i) => [s, i]).filter(([s]) => s.boss || s.id === 'k_boss').map(([s, i]) => [`${ENEMY_TYPES[s.boss || 'syndicate_captain'].name}`, () => captainGo({ step: i }), PLANET_BY_ID[captainPlanet(i)].name]);
const captainFlights = () => SPACE_STORY.map(e => [e.title, () => captainFlight(e.planet), `the flight to ${PLANET_BY_ID[e.planet].name}`]);

const CAPTAIN_TABS = [['worlds', 'Worlds'], ['story', 'Story, step by step'], ['boss', 'Bosses'], ['films', 'Films'], ['flights', 'Flights'], ['end', 'The ending'], ['extras', 'Extras']];
function captainList() {
  if (CAP.tab === 'worlds') return [...PLANETS, PLANET_BY_ID.earth].map(p => [worldTitle(p.id), () => captainArrive(p.id), `${p.name}. ${p.desc}`]).concat([['MogeLi, where the old town shows through', captainEdge, 'The market square is one of the ten places that have worn thin.'], ['MogeLi, four places mended', captainToday, 'The station, the market, the kiln and the meadow are closed again.']]);
  if (CAP.tab === 'story') return storyChapters().flatMap(c => [[c.title], ...MAIN_QUEST.slice(c.first, c.last + 1).map((s, k) => [s.text, () => captainGo({ step: c.first + k })])]);
  return { boss: captainBosses(), films: CAPTAIN_FILMS, flights: captainFlights(), end: CAPTAIN_END, extras: CAPTAIN_EXTRAS }[CAP.tab].concat(R10_EXTRAS.filter(q => q.tab === CAP.tab).map(q => [q.name, q.go, '', q.own])).sort((a, b) => /^Speed test/.test(b[0]) - /^Speed test/.test(a[0]));
}
function captainDraw() {
  const known = captainKnown(), box = $('captain-list'); $('captain-code').classList.toggle('hidden', known); $('captain-all').classList.toggle('hidden', !known); if (!known) return;
  $('captain-tabs').innerHTML = CAPTAIN_TABS.map(([id, t]) => `<button class="tab${CAP.tab === id ? ' active' : ''}" data-tab="${id}">${t}</button>`).join('');
  box.innerHTML = ''; box.className = CAP.tab;
  for (const [t, go, small, own] of captainList()) {
    const el = document.createElement(go ? 'button' : 'h3'); el.textContent = t; if (small) { const s = document.createElement('small'); s.textContent = small; el.appendChild(s); }
    if (go) { el.className = 'btn'; el.onclick = () => { el.blur(); sfx('ui'); go(); }; if (G.title && !own) { el.onpointerenter = el.onfocus = () => captainAim(() => captainWhere(go)); el.onpointerleave = () => clearTimeout(CAP.aimT); } } if (go && CAP.tab === 'story' && captainOn() && MAIN_QUEST[G.prog.story.step].text === t) el.classList.add('primary'); box.appendChild(el);
  }
  box.scrollTop = 0; const here = box.querySelector('.primary'); if (here) box.scrollTop = here.offsetTop - box.offsetTop - 120;
  $('captain-safe').textContent = `Nothing can hurt you: ${CAP.set.safe ? 'on' : 'off'}`; $('captain-sera').textContent = `Sera, the other pilot: ${CAP.set.sera === 'home' ? 'came home' : 'was lost'}`; $('captain-page').textContent = `The folded page: ${{ show: 'shown to ARIA', keep: 'kept', tear: 'torn out' }[CAP.set.page]}`;
  if (!$('captain-land')) { const el = document.createElement('p'); el.id = 'captain-land'; el.style.cssText = 'margin:6px 0 0;font-size:14px;user-select:text'; $('captain-all').appendChild(el); } setText($('captain-land'), LANDED.text);
  $('captain-mine').classList.toggle('hidden', !loadSaveFrom(SAVE_KEY)); $('captain-skip').classList.toggle('hidden', !captainOn()); $('captain-back').textContent = captainOn() ? 'Leave Captain\'s mode' : 'Close';
}
// On the title: what is under the pointer, or chosen with the keys, is got ready from now on (titleAim, js/ahead.js). Whoever only passes over it on the way to another one changes nothing.
function captainAim(where) { clearTimeout(CAP.aimT); CAP.aimT = setTimeout(() => { const s = CAP.open && G.title && where(); if (s) titleAim(s); }, 250); }
// The game an entry of the list would begin, without beginning it. An entry that does anything else than captainGo says so (own) and is not asked.
function captainWhere(go) { let o = null; CAP.look = q => { o = o || q; }; try { go(); } finally { CAP.look = null; } if (!o) return null; const planet = o.planet || captainPlanet(o.step), g = captainProg(o.step, planet); if (o.set) o.set(g); if (o.to) g.planet = o.to; return g; }
function captainPanel() {
  if (CAP.open) return; CAP.open = true; CAP.was = G.paused; G.paused = true; if (document.pointerLockElement) { LOOK.skipPause = performance.now(); document.exitPointerLock(); }
  hideScreen('pause-screen'); captainDraw(); $('captain-word').value = ''; $('captain-no').textContent = ''; showScreen('captain-screen'); if (!captainKnown()) $('captain-word').focus(); else titleAim(loadSaveFrom(CAPTAIN_KEY));
}
function closeCaptain() { if (!CAP.open) return; CAP.open = false; clearTimeout(CAP.aimT); titleAim(null); hideScreen('captain-screen'); if (document.activeElement) document.activeElement.blur(); G.paused = !!G.modal; updatePauseButtonSafe(); }
const updatePauseButtonSafe = () => { if (G.running) updatePauseButton(); };
function captainTry() {
  if (captainHash($('captain-word').value) !== CAPTAIN_LOCK) { $('captain-no').textContent = 'That is not the code.'; sfx('ui', 0.5); return; }
  localStorage.setItem(CAPTAIN_PASS, CAPTAIN_LOCK); $('captain-word').blur(); sfx('quest'); captainDraw(); captainLabels();
}
function captainLabels() { $('btn-captain').firstChild.textContent = captainKnown() ? 'Captain\'s mode: go anywhere' : 'Captain\'s code'; $('pause-captain').textContent = captainKnown() ? 'Captain\'s mode: go anywhere' : 'Captain\'s code'; }

// ---------- What the last landing cost ----------

// One line of numbers under the list (L), only in this mode: how many programs the graphics card had to get for the last landing, how long the game waited for them, and how long the picture stood still
// in all. And whether this machine makes programs in the background: two small ones that no store can know are drawn once, the first as soon as it is begun, the second 2.5 seconds after. If both take
// as long, beginning early does not help here. (Drawn, not only asked for: some machines do the work only when something is drawn.)
const LANDED = { now: null, hook: false, text: '' };
{ const load = window.loadPlanet; window.loadPlanet = function (id) { if (captainOn() && !G.title && R.renderer && !navigator.webdriver) landCount(PLANET_BY_ID[id].name); return load.apply(this, arguments); }; }
function landCount(name) {
  const gl = R.renderer.getContext(), L = LANDED.now = { cost: new Map(), t: performance.now(), stop: 0, still: 0, n: 0, since: 0, pics: 0 }; LANDED.text = `${name}: still counting, look again in ten seconds.`;
  if (!LANDED.hook) {
    LANDED.hook = true; const ask = gl.getProgramParameter; gl.getProgramParameter = function (q, k) { const t = performance.now(), v = ask.call(gl, q, k), N = LANDED.now; if (N && q) N.cost.set(q, (N.cost.get(q) || 0) + performance.now() - t); return v; };
    document.addEventListener('visibilitychange', () => { if (LANDED.now) LANDED.now.t = performance.now(); }); // a hidden window gets no pictures: that is no stop
  }
  const tick = () => {
    if (LANDED.now !== L) return; const t = performance.now(), d = t - L.t; L.t = t; L.stop = Math.max(L.stop, d); if (d > 100) L.still += d; if (L.cost.size !== L.n || !L.pics) { L.n = L.cost.size; L.since = t; } if (++L.pics < 120 || t - L.since < 5000) { requestAnimationFrame(tick); return; }
    LANDED.now = null; const c = [...L.cost.values()], s = ms => (ms / 1000).toFixed(2) + ' s'; LANDED.text = `${name}, ${GFX.quality}: ${c.length} programs, waited ${s(c.reduce((a, b) => a + b, 0))} (dearest ${s(Math.max(0, ...c))}), picture still ${s(L.still)}, longest ${s(L.stop)}.`; landProbe();
  };
  requestAnimationFrame(tick);
}
function landProbe() {
  const r = R.renderer, was = LANDED.text, S = new THREE.Scene(), C = new THREE.PerspectiveCamera(50, 1, 0.1, 10), T = new THREE.WebGLRenderTarget(4, 4), px = new Uint8Array(4), box = new THREE.BoxGeometry(1, 1, 1), all = [];
  C.position.z = 3; S.environment = R.scene.environment; S.fog = R.scene.fog; S.add(new THREE.HemisphereLight(), new THREE.DirectionalLight(), new THREE.DirectionalLight(), new THREE.PointLight(), new THREE.PointLight());
  const fresh = () => { const z = Math.random().toFixed(8), m = new THREE.MeshStandardMaterial(), o = new THREE.Mesh(box, m); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace(/\}\s*$/, `gl_FragColor.r += gl_FragCoord.x * ${z}e-9; }`); }; m.customProgramCacheKey = () => 'land' + z; all.push(m); return o; };
  const work = (o, f) => { const old = r.getRenderTarget(), t = performance.now(); S.add(o); r.setRenderTarget(T); try { f(); } finally { r.setRenderTarget(old); S.remove(o); } return performance.now() - t; };
  const draw = o => { r.readRenderTargetPixels(T, 0, 0, 1, 1, px); return work(o, () => { r.render(S, C); r.readRenderTargetPixels(T, 0, 0, 1, 1, px); }).toFixed(0) + ' ms'; }; // the first look waits until the pictures before it are through
  draw(fresh()); const at = draw(fresh()), o = fresh(); work(o, () => r.compile(S, C)); r.getContext().flush();
  setTimeout(() => { const ok = READY.off || READY.open, late = ok && draw(o); /* behind a cover the question would wait for every program that has just been begun (js/ready.js) */ for (const m of all) m.dispose(); box.dispose(); T.dispose(); if (ok && LANDED.text === was) LANDED.text += ` A new one at once ${at}, begun 2.5 s before ${late}.`; }, 2500);
}

// ---------- Skipping ----------

function captainSkip() {
  if (!captainOn() || CAP.open || G.paused && !G.modal) return; sfx('ui', 0.6);
  if (G.modal) { $('modal-btn').click(); return; }
  if (G.cine) { endCine(); return; }
  if (G.flight) { const F = G.flight; if (F.inside) insideSkip(F); else if (F.road) { if (F.race !== 'flat' && (F.free || F.board || F.opts.cup !== undefined || F.race === 'star')) rattleSkip(F); else endPrism(true); } else { if (F.last) scoreClock(0); arriveFlight(true); } return; }
  if (G.dialogue) { G.dialogue.i = G.dialogue.lines.length; nextDialogueLine(); return; }
  if (G.warping || G.bossDoneT > 0) { CAP.due = performance.now() + 4000; return; } // in the dark between two worlds: the press is kept, and taken as soon as there is something to skip
  if (G.prologue) { const pr = G.prologue; if (pr.state === 'hush') pr.next = 9; else { G.enemies = []; pr.wave = prologueWaves().length - 1; pr.next = 0; } return; }
  if (matchSkip()) return;
  stepSkip();
}
function stepSkip() { // what K does for a single step, and what "Do it for me" does (js/leads.js)
  const step = currentStep(), st = G.prog.story, at = stepPlanet(step); if (G.planet.id === 'earth' && !EARTH_STEPS.includes(step.id) && earthStep()) { OWN_STEPS[earthStep()].skip(); return; } if (step.type === 'done') { toast('The story is over. Press ' + K('l') + ' to go somewhere else.', '#ffd98a'); return; }
  if (step.type === 'travel') { travelTo(step.planet); return; }
  if (at && at !== G.planet.id) { captainGo({ step: st.step }); return; }
  if (step.id === 'voss' && walkSkip()) return; if (step.type === 'boss') { const b = G.enemies.find(e => e.storyBoss && !e.dead); if (b) killEnemy(b); else { G.bossCd = 2; completeStep(); } return; }
  if (step.type === 'own') { const o = ownStep(); if (o && o.skip) o.skip(); else completeStep(); return; }
  if (step.type === 'activate') { G.charge = null; st.points = step.points.map((_, i) => i); completeStep(); return; }
  if (step.count) st.count = step.count; completeStep();
}
function captainKey(k) { // true: this key was for the captain
  if (SPT.on) { if (k === 'escape') sptStop(); return true; }
  if (CAP.open) { if (k === 'escape' || k === 'l') closeCaptain(); return true; }
  if (!captainOn()) return false; if (k === 'l') { captainPanel(); return true; } if (k === 'k') { captainSkip(); return true; } return false;
}
function stepCaptain() { // every frame
  const on = captainOn() && G.running; if (CAP.chip !== on) { CAP.chip = on; $('captain-chip').classList.toggle('hidden', !on); }
  if (!on) { CAP.due = 0; return; } if (CAP.due && !G.warping && !(G.bossDoneT > 0)) { const late = performance.now() > CAP.due; CAP.due = 0; if (!late) captainSkip(); }
  setText($('captain-chip'), `Captain's mode   ${K('l')} go anywhere   ${K('k')} skip`);
  if (CAP.set.safe && G.player && !G.modal) G.player.hp = maxHp();
}
const captainSafe = () => captainOn() && CAP.set.safe;

function initCaptain() {
  const keep = () => { localStorage.setItem(CAPTAIN_SET, JSON.stringify(CAP.set)); captainDraw(); sfx('ui', 0.5); };
  if (!$('captain-page')) { const b = document.createElement('button'); b.id = 'captain-page'; b.className = 'btn'; $('captain-sera').after(b); b.onclick = () => { const l = ['keep', 'show', 'tear']; CAP.set.page = l[(l.indexOf(CAP.set.page) + 1) % 3]; keep(); }; }
  $('btn-captain').onclick = captainPanel; $('pause-captain').onclick = captainPanel; $('captain-ok').onclick = captainTry; $('captain-close').onclick = closeCaptain; $('captain-shut').onclick = closeCaptain;
  $('captain-word').addEventListener('keydown', e => { if (e.key === 'Enter') captainTry(); else if (e.key === 'Escape') closeCaptain(); });
  $('captain-tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { CAP.tab = b.dataset.tab; captainDraw(); sfx('ui', 0.5); } };
  $('captain-safe').onclick = () => { CAP.set.safe = !CAP.set.safe; keep(); }; $('captain-sera').onclick = () => { CAP.set.sera = CAP.set.sera === 'home' ? 'lost' : 'home'; keep(); };
  $('captain-skip').onclick = () => { closeCaptain(); captainSkip(); };
  $('captain-mine').onclick = () => { const s = loadSaveFrom(SAVE_KEY); if (!s || earthWaits(s.planet, () => $('captain-mine').onclick())) return; CAP.run++; closeCaptain(); captainSettle(); SAVE_SLOT = CAPTAIN_KEY; hideScreen('menu-screen'); s.captain = 1; startGame(s); saveGame(); };
  $('captain-mine').onpointerenter = $('captain-mine').onfocus = () => captainAim(() => loadSaveFrom(SAVE_KEY)); $('captain-mine').onpointerleave = () => clearTimeout(CAP.aimT);
  $('captain-back').onclick = () => { const leave = captainOn(); closeCaptain(); if (leave) { captainSettle(); quitToMenu(); } };
  $('captain-lock').onclick = () => { const leave = captainOn(); closeCaptain(); if (leave) { captainSettle(); quitToMenu(); } localStorage.removeItem(CAPTAIN_PASS); localStorage.removeItem(CAPTAIN_KEY); captainLabels(); };
  captainLabels();
}
