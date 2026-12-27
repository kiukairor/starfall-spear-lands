// The words of "Guide me" (js/leads.js), step by step: the ONE next thing in at most ten plain words, its key among them, and what is
// done already. Nothing here says what will happen. Where a light or a sound is the task itself, the words say so and the mark waits a little.
const heroNear = (q, m) => !!q && Math.hypot(G.player.x / PX - q.x, G.player.y / PX - q.z) < m;
const pressHere = what => `Press ${K('e')} ${what}`;
const signIs = re => !!G.nearPlace && re.test(G.nearPlace.text || ''); // "press E" stands here exactly when the game offers it: a reach of its own (1.7 m here, 1.75 m there) left whoever does what the line says standing before the thing
// The place at hand, if it belongs to the task: not the kart under its sheet, not a lamp on the way.
const taskPlace = () => { const q = G.nearPlace; return q && !/sheet|and drive|lantern|light it|sit down|play a/.test(q.text || '') ? q : null; };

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
  v_drum: { busy: () => DRUM.on, done: () => greenDone('v_drum'), now: () => (DRUM.on ? drumWords() : greenThere() && signIs(/^sit down/) ? pressHere('to sit down and drum') : 'Go to the free drum') },
  v_lily: { busy: () => underWater(), done: () => (greenChapter().lily ? ['The blue lily', ...greenDone('v_lily')] : greenDone('v_lily')), now() {
    if (!greenThere()) return ''; const c = greenChapter(), H = GREEN.H; if (c.lily) return c.lily === 1 ? 'Carry the lily to the hive' : 'Look. They wake up'; if (!(H && H.saw) && !underWater()) return 'Go to the hive';
    const L = greenLake(), f = L && lakeFinds(L).find(o => o.id === 'vl_lily'), at = f && { x: f.x / PX, z: f.y / PX }; if (G.nearPlace && /lily/.test(G.nearPlace.text || '')) return pressHere('to pick the blue lily'); return !heroNear(at, 2.2) ? (G.player.depth > 0.6 ? 'Swim to the drone over the water' : 'Follow the drone to the lake') : `Hold ${K(' ')} to dive`; } },
  v_hide: { done: () => greenDone('v_hide'), at() { const q = redHood(); if (!greenThere() || !heroNear(greenSpot('ring'), 9) || !q) return null; if (LED.t > 14) LEADS.v_hide.red = q; const r = LEADS.v_hide.red; /* once shown it stays until this one is found: the clock starts anew with every step towards it */ return r && !r.found && !lineHas(r) && GREEN.spores.includes(r) ? at2(r, 'The red light') : null; }, now() {
    if (!greenThere() || !heroNear(greenSpot('ring'), 9)) return 'Go to the Quiet Ring'; const q = redHood(); return q && heroNear(q, 1.75) && signIs(/^kneel/) ? pressHere('to kneel') : 'Go to a hood with a red light in it'; } },
  v_itch: { busy: () => !!GREEN.M && (GREEN.M.pulling > 0 || GREEN.M.kneel > 0), done: () => greenDone('v_itch'), now() {
    const M = GREEN.M, s = greenThere() && mossSpotNow(); if (M && M.kneel) return 'Look. It goes down'; if (M && M.on) return s && signIs(/^hold on, and pull/) ? `Hold ${K('e')} to pull the thorn out` : 'Go to the thorn'; return G.nearPlace && G.nearPlace.text === 'climb' ? pressHere('to climb its tail') : M && M.tail > 0 && M.tail < 2.6 ? 'Wait. The tail comes down' : 'Go to its tail'; } },
  v_pot: { done: () => greenDone(''), now: () => (GREEN.Pt && GREEN.Pt.on ? 'Wait. They stand round the pot' : 'Go to the pot') },
  v_queen: { at: () => (GREEN.Q && GREEN.Q.part === 'fight' ? blightMark() : null), busy: () => !!GREEN.Q && !['wait', 'chase', 'drum', 'pull'].includes(GREEN.Q.part) || DRUM.on, now() {
    const Q = GREEN.Q; if (!Q || Q.part === 'wait') return 'Go to the Queen'; if (Q.part === 'chase') return Q.run || Q.after ? 'Look. The panther runs' : `Press ${K('x')} to whistle`; if (Q.part === 'drum') return DRUM.on ? drumWords() : Q.slowed ? 'Listen. She grows calm' : signIs(/^drum/) ? pressHere('to drum') : 'Go to your drum';
    if (Q.part === 'pull') return !Q.rope ? 'Wait. A vine comes down' : signIs(/^pull/) ? pressHere('to pull the vine') : 'Go to the vine'; if (Q.part === 'fight') return blightWords(); return 'Look at the Queen'; } },
});
function redHood() { const h = greenHero(); return GREEN.spores ? GREEN.spores.filter(q => q && !q.found && !lineHas(q)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0] : null; }
// The fight for the grove (js/blight.js): what the card says and where the mark stands. Its shadow, its leg, its head; the climb; the light.
const blShadow = () => { const h = greenHero(); return BLIGHT.legs.some(L => /aim|lock|fall/.test(L.mode) && Math.hypot(L.tx - h.x, L.tz - h.z) < 2.6); };
function blightWords() {
  const B = BLIGHT, Q = B.green; if (!B.on || B.act === 0) return 'Look. It stands up'; if (B.down) return 'Your friends pull you out';
  if (B.act === 1) {
    if (Q) return Q.stage < 2 ? 'Look. The moss-back runs at it' : Q.stage === 2 ? 'Click to strike its head' : 'Go to the leg under the moss-back';
    if (B.face > 0) return 'Click to strike its head'; if (blHeld()) return 'Click to strike the leg in the colour'; if (blShadow()) return 'Run out of the shadow'; return B.callT > 0 ? 'Keep away from the shadows' : `Press ${K('x')} to call a guardian`;
  }
  if (B.act === 2) { const C = B.C, o = C.leap ? null : C.list.find(q => q.s > C.s - 0.6 && q.s - C.s < 3.2 && !q.open && !q.done); if (C.leap) return 'Look'; if (o && o.kind === 'knot' && o.s - C.s < 1.7) return 'Click to strike the threads'; if (C.list.some(q => q.kind === 'gust' && q.on && !q.done && C.s >= q.a)) return 'Stop. Hold on until the wind is over'; if (o && o.kind === 'swing' && !o.held && Math.abs(o.x) < 0.45) return 'Stop. Let its leg swing past'; return `Hold ${K('w')} to climb`; }
  const H = B.H; if (B.blow || !H) return 'Look'; if (H.got >= 5) return H.d < 4.4 ? 'Click to strike' : `Hold ${K('w')} to walk to the heart`; return H.safe && H.beat > blv('beat') * 0.45 ? 'Stay in the light until the heart beats' : `Hold ${K('w')} to walk to the next light`;
}
function blightMark() {
  const B = BLIGHT, Q = B.green; if (!B.on || B.act !== 1 || B.down) return null; const c = Q && Q.stage >= 3 ? blFoot() : (Q ? Q.stage === 2 : B.face > 0) ? blFaceAt() : null; if (c) return at2(c, Q && Q.stage >= 3 ? 'The leg' : 'Its head');
  const h = greenHero(), L = B.legs.filter(q => q.mode === 'caught').sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0]; return L ? at2(L, 'The leg') : null;
}

// ---------- Kesh, the Long Road ----------
// Beside the convoy the sand runs under the wheels: forwards and back is quicker and slower, left and right are the sides.
function driveTo(x, z, m, who) { const p = G.player, px = p.x / PX, pz = p.y / PX, dx = x - px, dz = z - pz; if (px > CV.x0 - 2 && px < CV.x1 + 3 && (pz > CV.mid) !== (z > CV.mid) && Math.abs(pz - CV.mid) > 5) return `Hold ${K('w')} to pass the front of the convoy`; if (px >= CV.x1 && dx < 0 && (Math.abs(pz - CV.mid) < 9 || (pz > CV.mid) !== (z > CV.mid) /* past the front, however far out: S would only lead back along the wrong side */) || px <= CV.x0 - 2 && x > CV.x0 - 2 && Math.abs(pz - CV.mid) < 7 && Math.hypot(dx, dz) >= m /* behind the last wagon: first out to the side, for W only pushes against it */) return `Hold ${K(z > CV.mid ? 'd' : 'a')} to steer to ${who}`; return Math.hypot(dx, dz) < m ? '' : Math.abs(dz) > Math.max(m * 0.6, Math.abs(dx)) ? `Hold ${K(dz > 0 ? 'd' : 'a')} to steer to ${who}` : dx > 0 ? `Hold ${K('w')} to catch up with ${who}` : `Hold ${K('s')} and let ${who} come`; }
const raiderNear = () => boarders().filter(q => q.raider && !q.hook)[0];
const armWords = what => (G.nearPlace && /buggy|Wyrm/.test(G.nearPlace.text || '') ? pressHere(what) : 'Go to the wooden arm at the rail');
Object.assign(LEADS, {
  k_drop: { busy: () => !!CV.fly, now: () => (LR.hatch ? (LR.hatch.t > 2 ? pressHere('to jump') : 'Wait for the green lamp') : 'Look. You fly down') },
  k_run: { at: () => { const e = LR.wave < 3 && raiderNear(); return e ? { x: e.x, y: e.y, label: 'Push him off!' } : null; }, done: () => (LR.wave >= 3 ? ['The raiders'] : []), now() { const e = LR.wave < 3 && raiderNear(); return e ? (heroNear({ x: e.x / PX, z: e.y / PX }, 3) ? 'Click to push the raider over the rail' : 'Go to the raider') : G.nearNpc && G.nearNpc.id === 'zara' ? pressHere('to talk to Zara') : nearMark(questTarget(), 9) ? 'Go to Zara' : 'Go along the wagons to the striped roof'; } },
  voss: { now: () => (!walkOwed() ? null : !WALK.on ? (WALK.at && heroNear(WALK.at, 9) ? 'Walk up to Voss' : 'Go to Voss. He stands under the Gate') : WALK.stage === 'lift' ? `Hold ${K(' ')} to lift your spear` : WALK.stage === 'drawn' || WALK.film ? '' : `Hold ${K('w')} and walk beside Voss`) },
  k_buggy: { now() { if (!G.kart) return armWords('to take the sail buggy'); const p = G.player, e = keshCarts().sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0], dz = e && (e.y - p.y) / PX; return !e ? 'Wait. More rust carts come' : (Math.abs(dz) > 5 || Math.abs(e.x - p.x) / PX > 3) && driveTo(e.x / PX, e.y / PX, 3, 'the cart') || `Hold ${K(dz > 0 ? 'd' : 'a')} to push the cart off the road`; } },
  k_race: { now: () => (G.nearPlace && /^race Skid/.test(G.nearPlace.text || '') ? pressHere('to race Skid') : LR.skid && LR.skid.k ? G.kart ? driveTo(LR.skid.x, LR.skid.z, 5.5, 'Skid') || pressHere('to race Skid') : 'Go to the orange flag at the rail' : G.kart ? 'Wait. Skid comes to you' : 'Wait at the rail. Skid comes') },
  k_chains: { now() { const p = G.player, e = LR.hooks.reduce((b, q) => (!b || dist(q.x, q.y, p.x, p.y) < dist(b.x, b.y, p.x, p.y) ? q : b), null); return !e ? (LR.off >= 3 ? 'Look. The road is free' : 'Go to the right rail and wait') : heroNear({ x: e.x / PX, z: e.y / PX }, 2.6) ? 'Click to hit the hook' : 'Go to the hook at the rail'; } },
  k_boss: { now: () => (raxaHere() ? (LR.swerve && LR.swerve.horn ? 'The horn. Stand in the middle of the deck' : LR.acts && LR.acts.n === 2 ? 'Click to hit the red wheel' : `Click to hit Raxa. ${K('shift')} rolls away`) : G.nearPlace && G.nearPlace.text === 'swing over' ? pressHere('to swing over') : 'Go to the right rail of the buggy wagon') },
  k_back: { busy: () => LR.rose < 1, now: () => (LR.rose < 1 && !LR.wyrm ? 'Look out over the sand' : armWords('to drive onto the Wyrm')) },
  k_still: { now: () => (G.nearPlace && /brake/.test(G.nearPlace.text || '') ? `Hold ${K('e')} to pull the big brake` : 'Go to the big lever on the front wagon') },
  k_sky: { now: () => (G.nearShip ? pressHere('at the ship') : 'Go to the Lumen, your ship') },
});

// ---------- Nocturne, the stolen moon ----------
const GLOVE_NAMES = { dob: 'Dob', ottoline: 'The Countess', minna: 'Minna' };
// On Starbreaker the lantern that Shade blew out does not light again by itself: one of the four lamps round him does it. The nearest, or nothing.
const deadLantern = () => { const [x, z] = heroAt(), d = l => Math.hypot(l.x - x, l.z - z); return SH.e && !SH.e.dead && !LN.lit && nightLevel() === 2 && SH.lamps.length ? SH.lamps.reduce((a, b) => (d(b) < d(a) ? b : a)) : null; };
const near2 = (x, z, m) => heroNear({ x, z }, m), spellWords = (n, what) => `Press ${K(n)} ${what}`;
Object.assign(LEADS, {
  n_ves: { skip: false, now: () => (nightBook().lantern ? 'Wait here for Lio' : G.nearNpc && G.nearNpc.id === 'ves' ? pressHere('to talk to Old Ves') : 'Go to Old Ves') },
  n_pond: { now: () => (taskPlace() ? pressHere(`to ${taskPlace().text}`) : 'Follow the lights to the pond') },
  n_glove: { busy: () => underWater(), now: () => (taskPlace() ? pressHere('to take the glove') : near2(POND.x, POND.z, 2) ? `Hold ${K(' ')} to dive` : 'Swim to the moon in the water') },
  n_three: { at() { const q = met('minna') < 1 && nearestPerson(), a = q && q[0] === 'minna' && CS.V && CS.V.spareAt; return a ? placeOf(a[0], a[1], 'The cloth') : null; }, done: () => Object.keys(GLOVE_NAMES).filter(id => met(id) >= 9).map(id => GLOVE_NAMES[id]), now() {
    const q = nearestPerson(); if (!q) return ''; const m = met(q[0]), near = near2(q[1], q[2], 3.4), who = q[0] === 'minna' && m < 1 ? 'the cloth' : q[3].replace(/^The /, 'the ');
    if (q[0] === 'dob' && m === 1 && DOB.go) return 'Go with Dob to his ladder'; if (!near) return `Go to ${who}`; if (q[0] === 'dob' && m === 2 && knowsSpell('hush')) return spellWords('2', 'to hush the ghost'); if (q[0] === 'ottoline' && m === 1) return spellWords('1', 'to let it glow'); if (q[0] === 'minna' && m === 1) return spellWords('3', 'to lift the spare moon'); return q[0] === 'minna' ? signIs(/cloth/) ? pressHere('to lift the cloth') : 'Go to the cloth' : pressHere(`to talk to ${who}`); } },
  n_trail: { at() { const b = nightBook(), w = wayAhead(); if (b.trail && near2(NGATE.x, NGATE.z, 14)) return b.gate ? placeOf(NGATE.x - 5, NGATE.z - 2, 'The gate') : placeOf(NGATE.x + 4, NGATE.z + 1.6, 'The gate'); if (!b.trail) { LEADS.n_trail.help = 0; return null; } if (LED.t > 8) LEADS.n_trail.help = 1; return LEADS.n_trail.help && w.next ? Object.assign(placeOf(w.next[0], w.next[1], 'Footprints'), { high: 1 }) /* the silver prints are the trail: no other lights beside them */ : null; }, now() { const b = nightBook(), gate = near2(NGATE.x, NGATE.z, 14); if (b.trail && gate) return !LN.lit ? 'Your lantern is out. Wait, it lights again' : near2(NGATE.x, NGATE.z, 6.5) && !(NGATE.h > 1.5) ? LN.rest.lift > 0 ? 'Wait. You can lift it again soon' : spellWords('3', 'to lift the gate') : NGATE.h > 1.5 ? 'Go through the gate' : 'Go to the gate'; if (!b.trail) return near2(LADDER.x, LADDER.z, 6) ? spellWords('1', 'to let the footprints shine') : 'Go to the ladder'; return gate && !b.gate ? spellWords('3', 'to lift the gate') : !LN.lit ? 'Your lantern is out. Wait, it lights again' : spellUseful('hush') ? spellWords('2', 'to make the ghost sleep') : LN.glow <= 0 && !gate ? (LN.rest.glow > 0 ? 'Wait. The footprints shine again soon' : spellWords('1', 'to let the footprints shine')) : 'Follow the silver footprints'; } },
  n_ball: { at: () => (G.player.x > 51.5 * PX ? placeOf(49, 24.5, 'The music') : placeOf(BALLROOM.x0, BALLROOM.cz, 'The far door')), busy: () => BR.st === 'stop', now: () => (G.player.x > 51.5 * PX ? 'Go into the ballroom' : BR.st === 'stop' || BR.st === 'slow' ? 'Stop. Let go of all keys' : 'The music plays. Walk to the far door') },
  n_door: { now: () => (nightBook().keeper ? (taskPlace() ? pressHere('to look at the clock') : 'Go to the clock') : DK.e && !DK.e.dead ? (heroNear({ x: DK.e.x / PX, z: DK.e.y / PX }, 14) ? `Click to hit. ${K('shift')} rolls away from his sword` : 'Go to the Doorkeeper') : 'Go to the clock room') },
  n_shade: { at: () => { const [x, z] = heroAt(), l = deadLantern(); return l ? placeOf(l.x, l.z, 'The lamp') : SH.e && !SH.e.dead || z > 38 && x < 30 ? null : placeOf(7, x < 12 && z > 26 ? 38.6 : 28, 'The stair'); }, now: () => (SH.e && !SH.e.dead ? deadLantern() ? (G.nearPlace && G.nearPlace.text === 'light it' ? pressHere('to light it') : 'Your lantern is out. Run to a lamp') : !LN.lit ? 'Your lantern is out. Keep away from him' : spellUseful('glow') ? spellWords('1', 'to see which Shade is real') : `Click to hit Shade. ${K('shift')} rolls away` : taskPlace() ? pressHere(`to ${taskPlace().text}`) : 'Go up the stair behind the clock') },
  n_moon: { at() { if (!MN.carry || MN.u > 2.9) return null; const [x, z] = heroAt(), foot = stairAt(0); if (MN.u < 0 && Math.hypot(x - foot[0], z - foot[1]) > 2.5) return placeOf(foot[0], foot[1], 'The stair'); const q = stairAt(Math.max(0, MN.u) + 0.16); return Object.assign(placeOf(q[0], q[1], 'The stair'), { high: 1 }); }, now: () => (morningCame() ? 'Look. The sun comes up' : !nightBook().moonKey ? (taskPlace() ? pressHere('to take the Star Key') : 'Go to the cloth on the table') : !MN.carry ? (taskPlace() ? pressHere('to take the moon') : 'Go to the moon') : MN.u > 2.9 ? pressHere('to let the moon go') : 'Carry the moon up the stair') },
});

// ---------- Pyra, the Kiln ----------
const impNear = () => G.enemies.filter(q => q.lesson && !q.dead)[0];
Object.assign(LEADS, {
  p_light: { now: () => (taskPlace() ? pressHere('to take ARIA\'s light') : 'Go to the blue light') },
  p_feed: { now: () => (KN.eatT > 0 ? 'Look. He eats' : KN.carry ? 'Stand still. He comes for the coal' : 'Walk over a glowing coal') },
  p_point: { now: () => (impNear() ? 'Look at an imp and click' : 'Wait here for a moment') },
  p_leap: { now: () => (KN.onLedge ? (taskPlace() ? pressHere('to throw the coal') : 'Look. He thinks about it') : 'Climb up to the ledge') },
  p_match: { busy: () => matchOn(), now: () => (matchOn() ? 'Run to the ball. Click to kick it' : !near2(88, 104, 13) ? 'Go to the round field' : MT.mode === 'ask' ? 'Look. He asks for it' : G.nearPlace && /^play again/.test(G.nearPlace.text || '') ? pressHere('to play again') : 'Stay here. It goes on in a moment') },
  p_gate: { now: () => 'Follow the lights to the Gate' },
  p_ride: { now: () => (signIs(/^climb on/) ? pressHere('to climb on Dracofour') : 'Go to Dracofour') },
  h_wrench: { busy: () => underWater(), now: () => (G.nearPlace && underWater() ? pressHere('to pick up the wrench') : G.player.depth < SWIM_DEPTH ? 'Swim to the middle of the pond' : nearMark(questTarget(), 1.6) ? `Hold ${K(' ')} to dive` : 'Swim to the shining thing') },
  h_lumen: { skip: false, now: () => (G.nearNpc && G.nearNpc.id === 'tobi' ? pressHere('to talk to Tobi') : 'Go to Tobi') },
});

// ---------- Limoges ----------
// Where to go is known already (earthGoal in js/earthtale.js); with the guide on it carries a mark and a name, and every job says its one next thing.
const LEAD_PLACES = { kiln: 'The old kiln', busstop: 'The bus stop', sidedoor: 'The station\'s side door', cage: 'The ball court', cabin: 'The cabin at the bridge', quay: 'The quay', cattle: 'The cows', bell: 'The bell', leonie: 'The end of the road' };
// One lamp is chosen and kept: the one nearest by the crow changes at every corner. Whoever has found a car is led to the first lamp at once.
function townGoal() {
  const s = earthStep(), on = s === 'e_ticket' && drove(), x = G.player.x / PX, z = G.player.y / PX; if (!earthJob && guided() && (on || s === 'e_lamps') && !(TALE.pick && jobOpen(TALE.pick))) TALE.pick = lampNearest(x, z);
  if (on && TALE.pick) { const q = earthPlaces()[EARTH_JOBS[TALE.pick].place]; return { x: q.x, z: q.z, id: TALE.pick, line: null }; } return earthGoal();
}
const JOB_GOALS = { e_plates: 'The wedding by the sea', e_bus: 'The bus', e_match: 'The ball', e_jump: 'The bridge', e_cattle: 'The lawn', e_bell: 'The bell' };
const jobAtHand = () => earthJob === 'e_bell' && EJ.bell && EJ.bell.near || earthJob === 'e_match'; // one stands before it: no mark, no metres
const lastWay = () => typeof LD !== 'undefined' && LD.on && !LD.rest;
const busGoesHome = () => earthJob === 'e_bus' && JW.bus && JW.bus.phase === 'home' && !!G.kart;
const earthLead = () => { if (busGoesHome()) { const h = busHome(), n = wirePath().length; return { x: h.x * PX, y: h.z * PX, label: 'The bus stop', along: (h.i - wireNear(G.player.x / PX, G.player.y / PX).i + n) % n * 3 }; } const g = G.planet.id === 'earth' && (!TALE.running || lastWay()) && !jobAtHand() && townGoal(); if (!g) return null; const J = EARTH_JOBS[g.id], w = J && !earthJob && npcPos(NPC_BY_ID[J.who]), who = w && Math.hypot(w.x / PX - g.x, w.y / PX - g.z) < 12 && !G.kart; /* on foot to the one who asks, not to the spot beside */ return { x: who ? w.x : g.x * PX, y: who ? w.y : g.z * PX, label: g.id === 'car' ? 'A car' : g.id === 'ship' ? 'The Lumen' : J ? (earthJob ? (earthJob === 'e_jump' && !G.kart ? 'The car' : earthJob === 'e_cattle' && EJ.herd && EJ.herd.fetch ? 'The cows' : JOB_GOALS[earthJob] || 'The next place') : LEAD_PLACES[J.place]) : 'The next place' }; };
const nearHome = () => { const h = busHome(); return Math.hypot(h.x - G.player.x / PX, h.z - G.player.y / PX) < 14; };
const jobPress = () => { const q = G.nearPlace, s = q && !q.hold && q.text || ''; return /^(get on|jump across|hook the poles|take the lantern)/.test(s) ? pressHere(`to ${s}`) : ''; };
const JOB_WORDS = {
  e_plates: () => (G.kart ? 'Drive to the sea. Gently, the plates may break' : 'Go to the van with the plates'),
  e_bus: () => { const B = JW.bus, k = G.kart; return !B ? '' : B.phase === 'hunt' ? (k ? B.stand ? 'Drive up to the bus and stop beside it' : 'Drive beside the bus, close to its door' : B.stand ? 'Go to the bus. It waits for you' : 'Go after the bus. It will stop soon') : !k ? 'Go back to the bus' : k.off ? 'Drive back under the wires' : B.long && nearHome() ? `Hold ${K('s')} to stop here` : 'Follow the lights. Bring the bus home'; },
  e_lines: () => (!G.kart ? 'Wait. It starts in a moment' : TL.t < 0 ? 'Wait for the horn' : TL.end ? 'Look. It is over' : `Follow the lights. Lap ${clamp(Math.floor((TL.prog + 11) / Math.max(1, TL.P.length)) + 1, 1, 3)} of 3`),
  e_match: () => 'Run to the ball. Click to kick it',
  e_jump: () => { const a = leafA(G.player.x / PX, G.player.y / PX); return !G.kart ? 'Go to the car' : a > -125 && a < 60 && Math.abs(leafB(G.player.x / PX, G.player.y / PX)) < 9 ? `Hold ${K('w')}. Straight over the raised bridge, fast` : 'Follow the lights. Drive back to the start'; },
  e_forms: () => (G.kart ? 'Drive the boat past the lamps, slowly' : 'Go to the boat'),
  e_cattle: () => { const H = EJ.herd; return !H ? '' : H.fetch ? 'Go back to the cows' : H.home ? 'Look. They are home' : H.wait || H.stop > 0 ? 'Stand still. The cows come to you' : 'Follow the lights slowly. The cows come after you'; },
  e_bell: () => { const B = EJ.bell; return !B || B.over ? 'Listen' : !B.near ? 'Go to the end of the beam' : B.fly >= 0 || B.rest > 0 ? 'Listen' : B.back >= 0.99 && Math.abs(B.off(B.t + BELL_FLY)) < 0.5 ? `Now. Let go of ${K('e')}` : B.back > 0.02 ? `Keep holding ${K('e')}` : `Hold ${K('e')} to draw the beam back`; },
  e_search: () => 'Follow the candles. Light them',
};
// Some stand in a yard with one narrow way in. Whoever drives about within 30 m of them for 10 s is told to get out: the rest is a few steps.
const YARD = { id: '', at: 0, out: false };
function yardNear(id) {
  const t = questTarget(); if (!G.kart || !id || !nearMark(t, YARD.id === id ? 45 : 30)) { YARD.id = ''; YARD.out = false; return false; } if (YARD.id !== id) Object.assign(YARD, { id, at: G.time, out: false }); return YARD.out = YARD.out || G.time - YARD.at > 10 || G.time < YARD.at;
}
function jobAsker() { // somebody with a job stands there
  const yard = yardNear(jobOpen(TALE.pick) && TALE.pick);
  const id = JOB_IDS.find(q => jobOpen(q) && (G.nearNpc && G.nearNpc.id === EARTH_JOBS[q].who || G.kart && (yard || nearMark(questTarget(), 9)) && TALE.pick === q)); if (!id) return ''; const n = CHARACTERS[EARTH_JOBS[id].who].name; return G.kart ? Math.abs(G.kart.speed) / PX > 1.5 ? `Hold ${K('s')} to stop here` : pressHere('to get out') : pressHere(`to talk to ${n}`);
}
// What E does here, if it is on the way: a car when the way is long, a stair when the way goes over it; to ask people is not needed, the lights lead.
function townPlace() {
  const q = !G.kart && taskPlace(); if (!q) return null; const s = q.text || '', g = townGoal(), far = g ? Math.hypot(g.x - G.player.x / PX, g.z - G.player.y / PX) : 0;
  return /ask the way/.test(s) || q.hold && earthJob === 'e_bell' /* the job has better words for it */ ? null : /stairs|climb/.test(s) ? g && g.by && far < 5 ? q : null : /^(take|drive|get in|ride)/.test(s) && !/lantern/.test(s) ? earthStep() === 'e_ticket' || far > 70 || g && g.by === RIDE_BY && far < 9 ? q : null : q;
}
// What a driver has to know before anything else: wedged (js/wheels.js, bogged), or no way on for a car (js/earthtale.js, wayWords). The small line that says so in the quiet game is not on the card.
const roadWords = () => (!G.kart ? '' : CW.stuck || (/^No way out/.test(CW.said) ? `No way for a car. Get out with ${K('e')}` : /^The road ends/.test(CW.said) ? `The road ends here. Get out with ${K('e')}` : ''));
const leadEarth = own => () => { if (G.planet.id !== 'earth') return G.nearShip ? pressHere('at the ship') : 'Go to the ship'; const road = roadWords(); if (road) return road; const near = townPlace(); return own(near) || ''; };
const earthDone = () => JOB_IDS.filter(q => earthProg().done && earthProg().done[q]).slice(-2).map(q => LEAD_PLACES[EARTH_JOBS[q].place]);
Object.assign(LEADS, {
  e_ticket: { at: earthLead, now: leadEarth(near => (drove() ? 'Follow the yellow light to the first lamp' : near ? pressHere(`to ${near.text}`) : 'Go to the car')) },
  e_lamps: { at: earthLead, busy: () => !!earthJob && !!G.kart, done: earthDone, now: leadEarth(near => (earthJob ? jobPress() || (near ? pressHere(`to ${near.text}`) : JOB_WORDS[earthJob]()) : jobAsker() || (near ? pressHere(`to ${near.text}`) : offRoof().replace(/\.$/, '') || 'Follow the yellow light to the next lamp'))) },
  e_413: { at: earthLead, done: () => [], now: leadEarth(() => { const q = !G.kart && G.nearPlace, s = q && !q.hold && q.text || '', f = earthProg().fin | 0, car = lastWay() && !G.kart; return f > 3 ? 'Listen' : !f && G.nearNpc ? pressHere('to talk') : /sit down/.test(s) || car && /^(take|drive|get in|ride)/.test(s) ? pressHere(`to ${s}`) : car ? 'Go to the car' : lastWay() ? 'Drive along the lights' : f ? 'Follow the lights they hold up' : 'Follow the lights to the old bridge'; }) },
  e_dawn: { at: earthLead, done: () => [], now: leadEarth(() => (G.nearShip ? pressHere('at the ship') : 'Follow the lights to your ship')) },
  e_under: { at: earthLead, busy: () => !!earthJob && !!G.kart, done: earthDone, now: leadEarth(near => (earthJob ? jobPress() || (near ? pressHere(`to ${near.text}`) : JOB_WORDS[earthJob]()) : jobAsker() || (near ? pressHere(`to ${near.text}`) : offRoof().replace(/\.$/, '') || 'Follow the lights to the end of the road'))) },
});

// The toy box: one line for each of its places. The karts drive by themselves; one steers.
function toyLead(F) {
  if (!guided() || F.over || F.show) return ''; const a = K('a'), d = K('d'), sp = K(' '), it = F.item || F.c && F.c.item;
  if (F.race === 'flat') { const x = F.me ? F.me.x : 0, dart = F.me && F.darts.find(q => q.x > x - 0.5 && q.x - x < 9); if (dart) return dart.y < 1 ? `Press ${sp} to jump over the paper dart` : `Hold ${K('s')} to duck under the paper dart`; return x > 399 ? 'Walk through the door' : x > FLAT_GAP[0] - 9 && x < FLAT_GAP[1] ? `Press ${sp} to jump. Press ${K('shift')} in the air` : `Hold ${d} to run. ${sp} jumps over the gaps`; }
  if (F.race === 'home') { if (F.go !== undefined || F.stage > 5) return ''; const near = F.near && F.near.k === 'wind' && F.near.q === F.knight; return F.stage === 0 ? near ? `Hold ${K('e')} to turn the key in his back` : F.knight && F.knight.halt === 1 ? 'Listen. The tin knight speaks' : `Hold ${K('w')}. Follow the stars to the tin knight` : F.stage === 1 ? F.rolls.length || F.fell ? 'Look. The tower falls' : it ? Math.cos(F.c.course) > 0.3 && F.s > SHELF.tower - 60 ? `Press ${sp}. The marble rolls into the tower` : 'Follow the stars to the tower of blocks' : 'Follow the stars. Drive into the striped tin' : 'Follow the stars. Drive through the gate'; }
  if (F.hold > 0) return 'Wait for the third tick'; return F.race === 'star' ? 'Drive into the star that is not a sticker' : it ? `${a} and ${d} steer. ${sp} uses your toy` : `${a} and ${d} steer. It drives by itself`;
}
{ const ship = () => { const s = shipPos(); return { x: s.x, y: s.y, label: 'The Lumen' }; }; for (const id of ['r_flat', ...RATTLE_STEPS]) LEADS[id] = { at: ship, now: () => (G.nearShip ? pressHere('at the ship') : 'Go to your ship. The toy box is there') }; }
