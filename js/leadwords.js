// The words of "Guide me" (js/leads.js), step by step: the ONE next thing in at most ten plain words, its key among them, and what is
// done already. Nothing here says what will happen. Where a light or a sound is the task itself, the words say so and the mark waits a little.
const heroNear = (q, m) => !!q && Math.hypot(G.player.x / PX - q.x, G.player.y / PX - q.z) < m;
const pressHere = what => `Press ${K('e')} ${what}`;

// ---------- Verdant ----------
const GREEN_TICKS = { v_cub: 'The panther', v_drum: 'The drums', v_lily: 'The hive', v_hide: 'The Silent Ones', v_itch: 'The moss-back' };
const greenDone = id => GREEN_FIVE.filter(q => q !== id && chapterHas(q)).map(q => GREEN_TICKS[q]);
const greenThere = () => GREEN.world === R.world && !!GREEN.cub; // the captain's jump asks before the first step
const drumWords = () => { const D = DRUM.R; return D.phase === 'answer' ? `Your turn. Press ${D.pat.map(b => K(b.low ? 'a' : 'd')).join(', ')}` : D.phase === 'right' ? 'Good. Listen again' : 'Listen to the drums'; };
Object.assign(LEADS, {
  v_nalu: { now: () => (G.nearNpc && G.nearNpc.id === 'nalu' ? pressHere('to talk to Chief Nalu') : 'Go to Chief Nalu'), skip: false },
  v_cub: { busy: () => greenThere() && !!GREEN.C && (GREEN.C.pass > 0 || G.sneak), done: () => greenDone('v_cub'), now() {
    if (!greenThere()) return ''; const C = GREEN.C || {}, q = GREEN.cub; if (C.pass || C.gone > 0) return C.pass ? 'Keep still. It walks past you' : 'Wait. It comes back'; if (!heroNear({ x: q.hx, z: q.hz }, 9)) return 'Go to the eyes in the ferns';
    return !G.sneak ? `Press ${K('v')} to crouch` : LINE.heroV > 0.35 ? 'Stop. Do not move' : 'Keep still. It comes closer'; } },
  v_drum: { busy: () => DRUM.on, done: () => greenDone('v_drum'), now: () => (DRUM.on ? drumWords() : greenThere() && heroNear(greenDrumAt(), 1.7) ? pressHere('to sit down and drum') : 'Go to the free drum') },
  v_lily: { busy: () => underWater(), done: () => (greenChapter().lily ? ['The blue lily', ...greenDone('v_lily')] : greenDone('v_lily')), now() {
    if (!greenThere()) return ''; const c = greenChapter(), H = GREEN.H; if (c.lily) return c.lily === 1 ? 'Carry the lily to the hive' : 'Look. They wake up'; if (!(H && H.saw) && !underWater()) return 'Go to the hive';
    const L = greenLake(), f = L && lakeFinds(L).find(o => o.id === 'vl_lily'), at = f && { x: f.x / PX, z: f.y / PX }; if (G.nearPlace && /lily/.test(G.nearPlace.text || '')) return pressHere('to pick the blue lily'); return !heroNear(at, 2.2) ? (G.player.depth > 0.6 ? 'Swim to the drone over the water' : 'Follow the drone to the lake') : `Hold ${K(' ')} to dive`; } },
  v_hide: { done: () => greenDone('v_hide'), at() { const q = redHood(); return greenThere() && heroNear(greenSpot('ring'), 9) && q && LED.t > 14 ? at2(q, 'The red light') : null; }, now() {
    if (!greenThere() || !heroNear(greenSpot('ring'), 9)) return 'Go to the Quiet Ring'; const q = redHood(); return q && heroNear(q, 1.7) ? pressHere('to kneel') : 'Go to a hood with a red light in it'; } },
  v_itch: { busy: () => !!GREEN.M && (GREEN.M.pulling > 0 || GREEN.M.kneel > 0), done: () => greenDone('v_itch'), now() {
    const M = GREEN.M, s = greenThere() && mossSpotNow(); if (M && M.kneel) return 'Look. It goes down'; if (M && M.on) return s && heroNear(s, 1.5) ? `Hold ${K('e')} to pull the thorn out` : 'Go to the thorn'; return G.nearPlace && G.nearPlace.text === 'climb' ? pressHere('to climb its tail') : M && M.tail > 0 && M.tail < 2.6 ? 'Wait. The tail comes down' : 'Go to its tail'; } },
  v_pot: { done: () => greenDone(''), now: () => (GREEN.Pt && GREEN.Pt.on ? 'Wait. They stand round the pot' : 'Go to the pot') },
  v_queen: { busy: () => !!GREEN.Q && !['wait', 'chase', 'drum', 'pull'].includes(GREEN.Q.part) || DRUM.on, now() {
    const Q = GREEN.Q; if (!Q || Q.part === 'wait') return 'Go to the Queen'; if (Q.part === 'chase') return Q.run || Q.after ? 'Look. The panther runs' : `Press ${K('x')} to whistle`; if (Q.part === 'drum') return DRUM.on ? drumWords() : Q.slowed ? 'Listen. She grows calm' : heroNear(Q.drumAt, 1.9) ? pressHere('to drum') : 'Go to your drum';
    if (Q.part === 'pull') return !Q.rope ? 'Wait. A vine comes down' : heroNear({ x: GREEN.vine.position.x, z: GREEN.vine.position.z }, 2.1) ? pressHere('to pull the vine') : 'Go to the vine'; if (Q.part === 'fight') return blightWords(); return 'Look at the Queen'; } },
});
function redHood() { const h = greenHero(); return GREEN.spores ? GREEN.spores.filter(q => q && !q.found && !lineHas(q)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0] : null; }
function blightWords() { return BLIGHT.act === 2 ? `Hold ${K('w')} to climb. Click to strike the threads` : BLIGHT.act === 3 ? 'Walk to the next colour. Stay in it' : blHeld() ? 'Click to strike the leg in the colour' : `Press ${K('x')} to call a guardian`; }

// ---------- Kesh, the Long Road ----------
const raiderNear = () => boarders().filter(q => q.raider && !q.hook)[0];
const armWords = what => (G.nearPlace && /buggy|Wyrm/.test(G.nearPlace.text || '') ? pressHere(what) : 'Go to the wooden arm at the rail');
Object.assign(LEADS, {
  k_drop: { busy: () => !!CV.fly, now: () => (LR.hatch ? (LR.hatch.t > 2 ? pressHere('to jump') : 'Wait for the green lamp') : 'Look. You fly down') },
  k_run: { done: () => (LR.wave >= 3 ? ['The raiders'] : []), now() { const e = LR.wave < 3 && raiderNear(); return e ? (heroNear({ x: e.x / PX, z: e.y / PX }, 3) ? 'Click to push the raider over the rail' : 'Go to the raider') : G.nearNpc && G.nearNpc.id === 'zara' ? pressHere('to talk to Zara') : 'Go along the wagons to the striped roof'; } },
  k_buggy: { now() { if (!G.kart) return armWords('to take the sail buggy'); const p = G.player, e = keshCarts().sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0], dx = e && (e.x - p.x) / PX; return !e ? 'Wait. More rust carts come' : dx > 3 ? `Hold ${K('w')} to catch up with the cart` : dx < -3 ? `Hold ${K('s')} and let the cart come` : `Hold ${K(e.y > p.y ? 'd' : 'a')} to push the cart off the road`; } },
  k_race: { now: () => (G.nearPlace && /^race Skid/.test(G.nearPlace.text || '') ? pressHere('to race Skid') : LR.skid && LR.skid.k ? 'Go to the orange flag at the rail' : 'Wait at the rail. Skid comes') },
  k_chains: { now() { const p = G.player, e = LR.hooks.reduce((b, q) => (!b || dist(q.x, q.y, p.x, p.y) < dist(b.x, b.y, p.x, p.y) ? q : b), null); return !e ? (LR.off >= 3 ? 'Look. The road is free' : 'Go to the right rail and wait') : heroNear({ x: e.x / PX, z: e.y / PX }, 2.6) ? 'Click to hit the hook' : 'Go to the hook at the rail'; } },
  k_boss: { now: () => (raxaHere() ? (LR.swerve && LR.swerve.horn ? 'The horn. Stand in the middle of the deck' : LR.acts && LR.acts.n === 2 ? 'Click to hit the red wheel' : `Click to hit Raxa. ${K('shift')} rolls away`) : G.nearPlace && G.nearPlace.text === 'swing over' ? pressHere('to swing over') : 'Go to the right rail of the buggy wagon') },
  k_back: { busy: () => LR.rose < 1, now: () => (LR.rose < 1 && !LR.wyrm ? 'Look out over the sand' : armWords('to drive onto the Wyrm')) },
  k_still: { now: () => (G.nearPlace && /brake/.test(G.nearPlace.text || '') ? `Hold ${K('e')} to pull the big brake` : 'Go to the big lever on the front wagon') },
  k_sky: { now: () => (nearMark(questTarget(), 3) ? pressHere('at the ship') : 'Go to the Lumen, your ship') },
});

// ---------- Nocturne, the stolen moon ----------
const GLOVE_NAMES = { dob: 'Dob', ottoline: 'The Countess', minna: 'Minna' };
const near2 = (x, z, m) => heroNear({ x, z }, m), spellWords = (n, what) => `Press ${K(n)} ${what}`;
Object.assign(LEADS, {
  n_ves: { skip: false, now: () => (nightBook().lantern ? 'Wait here for Lio' : G.nearNpc && G.nearNpc.id === 'ves' ? pressHere('to talk to Old Ves') : 'Go to Old Ves') },
  n_pond: { now: () => (G.nearPlace ? pressHere(`to ${G.nearPlace.text}`) : 'Follow the lights to the pond') },
  n_glove: { busy: () => underWater(), now: () => (G.nearPlace ? pressHere('to take the glove') : near2(POND.x, POND.z, 2) ? `Hold ${K(' ')} to dive` : 'Swim to the moon in the water') },
  n_three: { done: () => Object.keys(GLOVE_NAMES).filter(id => met(id) >= 9).map(id => GLOVE_NAMES[id]), now() {
    const q = nearestPerson(); if (!q) return ''; const m = met(q[0]), near = near2(q[1], q[2], 3.4), who = q[0] === 'minna' && m < 1 ? 'the cloth' : q[3].replace(/^The /, 'the ');
    if (q[0] === 'dob' && m === 1 && DOB.go) return 'Go with Dob to his ladder'; if (!near) return `Go to ${who}`; if (q[0] === 'dob' && m === 2 && knowsSpell('hush')) return spellWords('2', 'to hush the ghost'); if (q[0] === 'ottoline' && m === 1) return spellWords('1', 'to let it glow'); if (q[0] === 'minna' && m === 1) return spellWords('3', 'to lift the spare moon'); return q[0] === 'minna' ? pressHere('to lift the cloth') : pressHere(`to talk to ${who}`); } },
  n_trail: { at() { const b = nightBook(), w = wayAhead(); if (!b.trail || near2(NGATE.x, NGATE.z, 14)) { LEADS.n_trail.help = 0; return null; } if (LED.t > 8) LEADS.n_trail.help = 1; return LEADS.n_trail.help && w.next ? placeOf(w.next[0], w.next[1], 'Footprints') : null; }, now() { const b = nightBook(), gate = near2(NGATE.x, NGATE.z, 14); if (!b.trail) return near2(LADDER.x, LADDER.z, 6) ? spellWords('1', 'to let the footprints shine') : 'Go to the ladder'; return gate && !b.gate ? spellWords('3', 'to lift the gate') : 'Follow the silver footprints'; } },
  n_ball: { busy: () => BR.st === 'stop', now: () => (G.player.x > 51.5 * PX ? 'Go into the ballroom' : BR.st === 'stop' || BR.st === 'slow' ? 'Stop. Let go of all keys' : 'The music plays. Walk to the far door') },
  n_door: { now: () => (nightBook().keeper ? (G.nearPlace ? pressHere('to look at the clock') : 'Go to the clock') : DK.e && !DK.e.dead ? (heroNear({ x: DK.e.x / PX, z: DK.e.y / PX }, 14) ? `Click to hit. ${K('shift')} rolls away from his sword` : 'Go to the Doorkeeper') : 'Go to the clock room') },
  n_shade: { now: () => (SH.e && !SH.e.dead ? `${K('1')} shows the real Shade. Click to hit him` : G.nearPlace ? pressHere(`to ${G.nearPlace.text}`) : 'Go up the stair behind the clock') },
  n_moon: { now: () => (morningCame() ? 'Look. The sun comes up' : !nightBook().moonKey ? (G.nearPlace ? pressHere('to take the Star Key') : 'Go to the cloth on the table') : !MN.carry ? (G.nearPlace ? pressHere('to take the moon') : 'Go to the moon') : MN.u > 2.9 ? pressHere('to let the moon go') : 'Carry the moon up the stair') },
});

// ---------- Pyra, the Kiln ----------
const impNear = () => G.enemies.filter(q => q.lesson && !q.dead)[0];
Object.assign(LEADS, {
  p_light: { now: () => (G.nearPlace ? pressHere('to take ARIA\'s light') : 'Go to the blue light') },
  p_feed: { now: () => (KN.eatT > 0 ? 'Look. He eats' : KN.carry ? 'Stand still. He comes for the coal' : 'Walk over a glowing coal') },
  p_point: { now: () => (impNear() ? 'Look at an imp and click' : 'Wait here for a moment') },
  p_leap: { now: () => (KN.onLedge ? (G.nearPlace ? pressHere('to throw the coal') : 'Look. He thinks about it') : 'Climb up to the ledge') },
  p_match: { busy: () => matchOn(), now: () => (matchOn() ? 'Run to the ball. Click to kick it' : !near2(88, 104, 13) ? 'Go to the round field' : MT.mode === 'ask' ? 'Look. He asks for it' : G.nearPlace && /^play again/.test(G.nearPlace.text || '') ? pressHere('to play again') : 'Stay here. It goes on in a moment') },
  p_gate: { now: () => 'Follow the lights to the Gate' },
  p_ride: { now: () => (nearMark(questTarget(), 4) ? pressHere('to climb on Dracofour') : 'Go to Dracofour') },
  h_wrench: { busy: () => underWater(), now: () => (G.nearPlace && underWater() ? pressHere('to pick up the wrench') : G.player.depth < SWIM_DEPTH ? 'Swim to the middle of the pond' : nearMark(questTarget(), 1.6) ? `Hold ${K(' ')} to dive` : 'Swim to the shining thing') },
  h_lumen: { skip: false, now: () => (G.nearNpc && G.nearNpc.id === 'tobi' ? pressHere('to talk to Tobi') : 'Go to Tobi') },
});

// ---------- Limoges ----------
// Where to go is known already (earthGoal in js/earthtale.js); with the guide on it carries a mark and a name, and every job says its one next thing.
const LEAD_PLACES = { kiln: 'The old kiln', busstop: 'The bus stop', sidedoor: 'The side door of the station', cage: 'The ball court', cabin: 'The cabin at the bridge', quay: 'The quay', cattle: 'The cows', bell: 'The bell', leonie: 'The end of the road' };
const earthLead = () => { const g = G.planet.id === 'earth' && !TALE.running && earthGoal(); if (!g) return null; const J = EARTH_JOBS[g.id]; return { x: g.x * PX, y: g.z * PX, label: g.id === 'car' ? 'A car' : g.id === 'ship' ? 'The Lumen' : J ? (earthJob ? 'The next place' : LEAD_PLACES[J.place]) : 'The next place' }; };
const JOB_WORDS = {
  e_plates: () => (G.kart ? 'Drive to the sea. Gently, the plates may break' : 'Go to the van with the plates'),
  e_bus: () => (G.kart ? (JW.bus && JW.bus.phase === 'home' ? 'Drive the bus back to its stop' : 'Follow the bus') : JW.bus && JW.bus.phase === 'home' ? pressHere('at the bus to drive it') : 'Go to the bus'),
  e_lines: () => (G.kart ? 'Drive with them, three times round the station' : 'Go to something to drive'),
  e_match: () => 'Run into the ball. Click to kick it',
  e_jump: () => (G.kart ? 'Drive fast, straight over the raised bridge' : 'Go to a car'),
  e_forms: () => (G.kart ? 'Drive the boat past the lamps, slowly' : 'Go to the boat'),
  e_cattle: () => (EJ.herd && EJ.herd.fetch ? 'Go back to the cows' : 'Walk ahead slowly. The cows follow your light'),
  e_bell: () => (EJ.bell && EJ.bell.near ? `Hold ${K(' ')}. Let go when the bell comes` : 'Go to the end of the beam'),
  e_search: () => 'Follow the candles. Light them',
};
const leadEarth = own => () => { if (G.planet.id !== 'earth') return nearMark(questTarget(), 3) ? pressHere('at the ship') : 'Go to the ship'; const near = G.nearPlace && !G.kart; return own(near) || ''; };
const earthDone = () => JOB_IDS.filter(q => earthProg().done && earthProg().done[q]).slice(-2).map(q => LEAD_PLACES[EARTH_JOBS[q].place]);
Object.assign(LEADS, {
  e_ticket: { at: earthLead, now: leadEarth(near => (drove() ? 'Drive on. Follow the lights' : near ? pressHere(`to ${G.nearPlace.text}`) : 'Go to the car')) },
  e_lamps: { at: earthLead, busy: () => !!earthJob, done: earthDone, now: leadEarth(near => (earthJob ? JOB_WORDS[earthJob]() : near ? pressHere(`to ${G.nearPlace.text}`) : 'Follow the lights to the next lamp')) },
  e_under: { at: earthLead, busy: () => !!earthJob, done: earthDone, now: leadEarth(near => (earthJob ? JOB_WORDS[earthJob]() : near ? pressHere(`to ${G.nearPlace.text}`) : 'Follow the lights to the end of the road')) },
});
