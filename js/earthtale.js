// EARTH, the chapter: what happens from the landing at the taxi rank to thirteen minutes past four, and who stands where meanwhile.
// The steps are ordinary steps of the story (js/story.js: to_earth, e_ticket, e_lamps, e_under, e_413, e_dawn), but what they do hangs on
// earthStep(), not on the story: a save that had finished everything before Earth existed plays the same chapter as an afterword (js/chapter.js).
//   earthStep()        the id of the step this town is at, or null when it is morning
//   EARTH_JOBS         the nine jobs: who, where, which crack, which lines; whoever builds a job fills jobs[id] (js/earthlink.js) with begin, step ...
//   EARTH_FOLK         the people with a name: where they stand, and when
//   cityWay(x, z, X, Z) the way on foot, as points; earthHelp() is what R does here: no mark, somebody points and Zapachou runs ahead

const TALE = { world: null, t: 0, said: 0, step: '', help: null, views: {}, running: false, way: null, near: {}, seamT: 0, upT: 0, tremT: 200, trem: 0, last: '' };
const earthNew = () => ({ done: {}, mood: {}, seams: {}, tickets: 0, fares: 0, turns: {}, taken: [], cars: [], lit: {}, dawn: 0 });
const EARTH_STEPS = ['e_ticket', 'e_lamps', 'e_under', 'e_413', 'e_dawn'];
function earthStep() { if (!G.prog) return null; const s = currentStep().id; if (EARTH_STEPS.includes(s)) return s; if (chapterInStory('earth')) return null; return chapterNext('earth'); }
const earthSaid = id => { const E = earthProg(), S = E.said || (E.said = {}); if (S[id]) return false; S[id] = 1; return true; };
const earthL = (...ids) => ids.map(id => EW[id]);
// Said once in the whole chapter, in passing, when nobody else is speaking.
function earthOnce(...ids) { if (remarksBusy() || G.dialogue || G.cine || !earthSaid(ids[0])) return false; remark(...earthL(...ids)); return true; }

// ---------- The nine jobs ----------
// way: what somebody in the street says when that is where you want to go. now: the goal while the job runs, for whoever has forgotten what they said yes to; card: the small line under it.
const EARTH_JOBS = {
  e_plates: { place: 'kiln', now: 'Take the plates to the sea', seam: 'heart-necklace', who: 'basile', near: ['E089'], ask: ['E090', 'E091', 'E092'], again: ['E093'], after: ['E099'], way: 'E058', card: 'Take the plates to the wedding by the sea. Gently.' },
  e_bus: { place: 'busstop', now: 'Catch the empty bus', seam: 'heart-avenue', who: 'odile', near: [], ask: ['E100', 'E101', 'E102', 'E103', 'E104'], again: ['E104'], after: ['E108'], way: 'E061', card: 'Catch the empty bus and bring it home.' },
  e_lines: { place: 'sidedoor', now: 'Three times round the station', seam: 'heart-fog', who: 'marius', near: ['E109'], ask: ['E110', 'E111', 'E112'], again: ['E114'], after: ['E116'], way: 'E059', card: 'Three times round the station. Keep up.' },
  e_match: { place: 'cage', now: 'Play the last minute', seam: 'avenue-hill', who: 'sana', near: ['E117'], ask: ['E118', 'E119', 'E120'], again: ['E120'], after: ['E124'], way: 'E060', card: 'Play the last minute.' },
  e_jump: { place: 'cabin', now: 'Drive over the raised bridge, fast', seam: 'fog-avenue', who: 'pym', near: ['E125'], ask: ['E126', 'E127', 'E128', 'E129'], again: ['E129'], after: ['E132'], way: 'E060', card: 'Something has to pass over the raised bridge. Something fast.' },
  e_forms: { place: 'quay', now: 'Fetch what the river took', seam: 'heart-lagoon', who: 'tosca', near: [], ask: ['E133', 'E134', 'E135'], again: ['E135'], after: ['E226'], way: 'E058', card: 'In by boat, past the lamps, quietly.' },
  e_cattle: { place: 'cattle', now: 'Lead the cows to the old garden', seam: 'heart-hill', who: 'emile', near: ['E149'], ask: ['E150', 'E151'], again: ['E151'], after: ['E156'], way: 'E058', card: 'Walk ahead with the lantern, slowly, to the garden over the river.' },
  e_bell: { place: 'bell', now: 'Ring the bell', seam: 'heart-lantern', who: 'haru', near: ['E157'], ask: ['E158', 'E159', 'E160'], again: ['E160'], after: ['E164'], way: 'E060', card: 'Draw the beam back. Let go when the bell comes.' },
  e_search: { place: 'leonie', now: 'Find the way up, under the street', seam: undefined, who: 'leonie', near: ['E165'], ask: ['E166', 'E167', 'E168'], again: ['E168'], after: ['E176'], way: 'E060', card: 'Look for the way up, under the street.' },
};
const JOB_IDS = Object.keys(EARTH_JOBS), jobsDone = () => JOB_IDS.filter(id => earthProg().done[id]).length, FIVE = 5;
function fillJobs() { for (const id of JOB_IDS) { const q = EARTH_JOBS[id], j = jobs[id] || (jobs[id] = {}); j.place = q.place; if (q.seam) j.seam = q.seam; j.who = q.who; j.ask = earthL(...q.ask); j.again = earthL(...q.again); j.after = earthL(...q.after); j.card = q.card; } }
// Is this one offered now? The search only after any five of the others.
function jobOpen(id) { const s = earthStep(), E = earthProg(); if (E.done[id] || dawnK() > 0.5 || !s || s === 'e_ticket') return false; return id !== 'e_search' || jobsDone() >= FIVE; }
function earthLampsLit() { for (const id of JOB_IDS) lampSet(EARTH_JOBS[id].place, jobOpen(id)); }
const MORNING_WORDS = { basile: 'E216', odile: 'E217', marius: 'E218', sana: 'E219', pym: 'E220', tosca: 'E221', emile: 'E222', haru: 'E223', leonie: 'E224', aldo: 'E225' };
function jobTalk(id) {
  const j = jobs[id], q = EARTH_JOBS[id], E = earthProg(); if (E.done[id] || dawnK() > 0.5) { const m = MORNING_WORDS[q.who]; if (dawnK() < 0.5) remark(...j.after.slice(-1)); else if (!earthSaid(m)) remark(EW[m]); else say('morning', NPC_BY_ID[q.who].at()) || remark(EW[m]); return true; }
  if (!jobOpen(id)) { if (id === 'e_search') { playDialogue(earthL('E165', 'E166', 'E167')); return true; } remark(...j.ask.slice(0, 1)); return true; }
  if (earthJob === id) { if (j.talk) j.talk(); else remark(...j.again); return true; }
  jobAhead(id); const first = !(E.asked || (E.asked = {}))[id]; playDialogue(first ? j.ask : j.again, () => { E.asked[id] = 1; jobGo(id); }); return true;
}
// Quiet help, never announced: 0 at the first try, 1 at the second, 2 from the third on. Not on the hardest level. A job that is lost, or left after half a minute, calls jobTried.
const jobHelp = id => (challenge() === CHALLENGE.breaker ? 0 : Math.min(2, (earthProg().tries || {})[id] || 0));
function jobTried(id) { const E = earthProg(), T = E.tries || (E.tries = {}); T[id] = (T[id] || 0) + 1; return jobHelp(id); }
function jobAhead(id) { const j = jobs[id]; if (j && j.ahead) j.ahead(); } // what a job can build and hand to the graphics chip while its talk is still running
function jobGo(id) { const j = jobs[id]; if (!j.begin) j.begin = () => { TALE.mock = { id, t: 1.5 }; }; if (TALE.mock) TALE.mock = null; jobStart(id); setGoal(false, 0.4); } // a job that is not built yet is over after a breath, so that the chapter can be played

// Put down: by B, by walking away, or because Aldo has found you. It is said once, and it is true: nothing is lost.
function jobLeft(id) { const w = jobs[id] && jobs[id].left; if (!earthProg().done[id]) toast(typeof w === 'function' ? w() : w || 'It waits for you. The lamp is still lit.', '#fff', 4200, true); }
// Whoever stands there and gets no further is told what to do, soon on the easiest level and late on the hardest, and the job gives way a little more each time.
const STILL = { key: '', t: 0 }, STILL_AFTER = () => (challenge() === CHALLENGE.gentle ? 16 : challenge() === CHALLENGE.breaker ? 90 : 40);
const STILL_JOBS = {
  e_bell: [() => EJ.bell && EJ.bell.clean + ':' + EJ.bell.poor, () => (EJ.bell.near ? `Hold ${K(' ')}: the beam goes back. Let go when the bell swings towards you.` : 'Stand at the end of the beam, in front of the bell.'), () => { EJ.bell.soft = Math.min(0.8, EJ.bell.soft + 0.15); }],
  e_match: [() => EJ.cage && EJ.cage.b.by === 'me' && EJ.cage.idle < 1 ? G.time : 0, () => 'Run to the ball: it stays at your feet. Then towards the goal ahead of you, and click.', () => { EJ.cage.level = Math.max(0.55, EJ.cage.level - 0.08); }],
  e_cattle: [() => EJ.herd && Math.floor(EJ.herd.head / 5), () => (EJ.herd.fetch ? 'They stand where you left them. R shows the way.' : 'They follow your light. Walk ahead, slowly. R shows the way.').replace(/\bR\b/, K('r')), () => { const H = EJ.herd; H.soft = Math.min(0.8, H.soft + 0.15); H.gap = HERD.gap * (1 + H.soft * 2); }],
};
function stepStill(dt) {
  const q = STILL_JOBS[earthJob]; if (!q) { STILL.key = ''; return; } const k = earthJob + q[0](); if (k !== STILL.key) { STILL.key = k; STILL.t = 0; return; } if (remarksBusy()) return;
  if ((STILL.t += dt) > STILL_AFTER()) { STILL.t = -4; toast(q[1](), '#fff', 5200, true); if (challenge() !== CHALLENGE.breaker) q[2](); }
}

// The square before the city hall is whole, and it is quiet: nobody in the street grumbles there. When the plates are delivered, Basile stands before the doors and looks at the windows.
const quietAt = (x, z) => Math.hypot(x - 487, z - 518) < 46;

// ---------- The people with a name ----------
// at: metres; a: where they look (0 = south). when(): are they there? pose(model, npc, dt): instead of standing about.
const FOLK_AT = (id, dx, dz, a) => () => { const q = earthPlaces()[id]; return id === 'bench' ? { x: q.x + dx, z: q.z + dz, a } : openSpot(id, q.x + dx, q.z + dz, a); }; // the bench has its view by plan
// Nobody waits with their face to a wall: the nearest place within five metres with ground under the feet and open air in front, turned as little as possible.
const SPOT = {};
function openSpot(id, x, z, a) {
  if (!G.running || !G.planet || G.planet.id !== 'earth') return SPOT[id] || { x, z, a }; const c = SPOT[id], w = R.world ? R.world.uuid : 1; if (c && c.w === w) return c;
  const free = (u, v, d) => landD(u, v) < d && camHit(u, hillAt(u, v) + 1.5, v) !== 2, clear = (u, v, t, most) => { let n = 0; for (const s of [-0.6, 0, 0.6]) for (let d = 0.7; d < 2.8; d += 0.5) { n += free(u + Math.sin(t + s) * d, v + Math.cos(t + s) * d, -0.45) ? 0 : 1; if (n * 1.5 >= most) return 1e6; } return n; }; // most: what may still be added before it is worse than the best
  let best = null, top = 1e9; for (let r = 0; r <= 5 && r < top; r += 0.5) /* nothing further away can be better (R15: a hundred times quicker, the same places) */ for (let i = 0, n = Math.max(1, Math.round(r * 8)); i < n; i++) { const u = x + Math.cos(i / n * TAU) * r, v = z + Math.sin(i / n * TAU) * r; if (!free(u, v, -0.6)) continue; for (let k = -9; k <= 9; k++) { const least = r + Math.abs(k) * 0.12; if (least >= top) continue; const cost = least + clear(u, v, a + k * 0.35, top - least + 1e-6) * 1.5; if (cost < top) best = { x: u, z: v, a: a + k * 0.35, cost, w }, top = cost; } }
  return SPOT[id] = best || { x, z, a, w };
}
const jobFree = id => () => !(jobs[id] && jobs[id].free && earthJob === id && jobs[id].free());
const EARTH_FOLK = {
  colette: { at: () => { return earthStep() === 'e_dawn' ? { x: 572.4, z: 385.2, a: 0.45 } : { x: 572.4, z: 385.2, a: 0.9 }; }, talk: () => { if (earthStep() === 'e_dawn') return dawnTickets(); remark(EW.E010); return true; },
    model: { figure: 'woman', skin: '#d0a488', shirt: '#6a6c60', pants: '#23262c', hair: 'bun', hairColor: '#8a857c', hat: 'brim', wear: ['coat', 'long', 'belt'], over: '#2b3340', trim: '#a88a3a', old: true, build: { limbs: 0.1, nose: 0.5, cheeks: -0.4, jaw: 0.5 } } },
  basile: { at: () => { const E = earthProg(); return E.done.e_plates && !E.fin && dawnK() < 0.5 ? { x: 490.4, z: 537.4, a: -0.19 } : FOLK_AT('kiln', 1.3, 0.4, 0.4)(); }, job: 'e_plates', model: { figure: 'stout', skin: '#c08a6a', shirt: '#8a7c68', pants: '#3c342c', hair: 'bald', hairColor: '#9a948a', beard: 'long', wear: ['apron', 'vest'], over: '#5a4a3a', trim: '#7a5a3a', old: true, build: { belly: 1, nose: 0.9, brow: 0.8 } } },
  odile: { at: FOLK_AT('busstop', 4.7, -2.7, 0.6), job: 'e_bus', model: { figure: 'woman', skin: '#8a5a40', shirt: '#8a90a0', pants: '#22252c', hair: 'short', hairColor: '#4a4540', wear: ['jacket', 'tie', 'belt'], over: '#28364a', trim: '#8a8a90', build: { jaw: 0.6, limbs: 0.4 } } },
  marius: { at: FOLK_AT('sidedoor', -1.0, 0.8, -1.4), job: 'e_lines', model: { figure: 'man', skin: '#c89a7a', shirt: '#8c8474', pants: '#25262a', hair: 'short', hairColor: '#7a756c', beard: 'moustache', hat: 'brim', wear: ['vest', 'belt'], over: '#5a2a2a', trim: '#a08040', build: { chest: 0.8, belly: 0.5 } } },
  sana: { at: FOLK_AT('cage', 1.2, 0.8, 0.5), job: 'e_match', model: { figure: 'woman', skin: '#b07c58', shirt: '#8c3a34', pants: '#24262c', hair: 'braids', hairColor: '#17120f', wear: ['jacket'], over: '#3a3c44', trim: '#a84a3a', scale: 0.96, build: { limbs: -0.2 } } },
  pym: { at: FOLK_AT('cabin', 0.9, 0.9, 0.9), job: 'e_jump', model: { figure: 'man', skin: '#d4ae94', shirt: '#7a808a', pants: '#23252b', hair: 'side', hairColor: '#b0aca4', wear: ['coat', 'scarf', 'tie'], over: '#3a4048', trim: '#5a6470', old: true, build: { limbs: -0.6, nose: 0.6, belly: -0.2 } } },
  tosca: { at: FOLK_AT('quay', 0.9, 0.6, 0.2), job: 'e_forms', model: { figure: 'woman', skin: '#b98a64', shirt: '#4c5a54', pants: '#2c3230', hair: 'side', hairColor: '#2a211b', wear: ['parka', 'scarf'], over: '#4a5a4a', trim: '#7a4a34', build: { limbs: 0.5, jaw: 0.4 } } },
  aldo: { at: FOLK_AT('customs', 1.0, -0.8, 2.8), when: () => !!earthProg().done.e_forms, talk: () => { remark(dawnK() > 0.5 ? EW.E225 : EW.E144); return true; }, model: { figure: 'man', skin: '#ccA288', shirt: '#9a9484', pants: '#2c2824', hair: 'bald', hairColor: '#a8a49a', wear: ['vest', 'glasses', 'tie'], over: '#4a4236', trim: '#6a5a40', old: true, build: { limbs: -0.7, belly: 0.1 } } },
  emile: { at: FOLK_AT('cattle', -1.1, 0.4, -0.8), job: 'e_cattle', model: { figure: 'man', skin: '#b87f5c', shirt: '#7a6a50', pants: '#3a342a', hair: 'tousled', hairColor: '#8c7a60', beard: 'short', hat: 'brim', wear: ['coat', 'scarf'], over: '#5a4630', trim: '#8a3a2a', build: { chest: 0.6, limbs: 0.5 } } },
  haru: { at: FOLK_AT('bell', 1.5, 1.2, 0.3), job: 'e_bell', model: { figure: 'woman', skin: '#caa080', shirt: '#5a4a5a', pants: '#2c2a34', hair: 'bun', hairColor: '#b8b4ac', wear: ['robe'], over: '#4a4458', trim: '#7a5a4a', old: true, scale: 0.94, build: { limbs: 0.2 } } },
  leonie: { at: FOLK_AT('leonie', 0, 0, -2.2), job: 'e_search', sits: 1, model: { figure: 'woman', skin: '#d2aa90', shirt: '#7c6a5c', pants: '#3a3638', hair: 'bun', hairColor: '#c4beb4', wear: ['jacket', 'scarf', 'skirt', 'glasses'], over: '#5a4a50', trim: '#7a6a58', old: true, build: { belly: 0.4 } } },
  voss: { at: () => benchSeat(1), when: () => dawnK() < 0.5, sits: 1, talk: () => vossOnBench(), model: { figure: 'man', skin: '#cfa98f', shirt: '#2c2c32', pants: '#16161a', hair: 'short', hairColor: '#8a8780', beard: 'short', wear: ['coat', 'long', 'belt'], over: '#24262c', trim: '#4a4238', scale: 1.1, old: true, face: 'voss', build: { chest: 1, limbs: 0.6 } } },
};
for (const id in EARTH_FOLK) { const f = EARTH_FOLK[id]; NPCS.push(f.npc = { id, zone: 'earth_city', dx: 0, dy: 0, lazy: true, at: f.at, sits: f.sits, when: () => G.planet.id === 'earth' && (!f.when || f.when()) && (!f.job || jobFree(f.job)()), model: f.model }); NPC_BY_ID[id] = f.npc; CHAPTER_TALK[id] = () => (G.planet.id !== 'earth' ? false : thingHome(id) ? true : f.talk ? f.talk() : jobTalk(f.job)); }
// The bench on the old bridge has two halves: Voss sits in the one to his right (side 1), and whoever talks with him sits down beside him (side -1). ahead: metres in front of the seat.
const benchSeat = (side, ahead = 0) => { const b = earthPlaces().bench, a = 1.6; return { x: b.x - Math.cos(a) * 0.4 * side + Math.sin(a) * ahead, z: b.z + Math.sin(a) * 0.4 * side + Math.cos(a) * ahead, a }; };
const BENCHED = { k: 0 }; // 0 stands, 1 sits
function heroSits(l) {
  const m = R.hero, p = G.player, on = !!(G.dialogue && NPC_BY_ID.voss.when() && G.dialogue.lines.some(q => q[0] === 'voss') && !G.kart && Math.hypot(p.x / PX - earthPlaces().bench.x, p.y / PX - earthPlaces().bench.z) < 5), was = BENCHED.k; if (on && !was) { BENCHED.x = p.x / PX; BENCHED.z = p.y / PX; } /* before the next line can return: the camera of a talk may have hidden the hero in this very picture */ BENCHED.k = clamp(BENCHED.k + (on ? l : -l) / 0.7, 0, 1); if (!BENCHED.k || !m || !m.visible) return;
  const q = benchSeat(-1, 0.02), f = benchSeat(-1, 0.75), e = easeIO(BENCHED.k); p.vx = p.vy = 0; if (on) { p.x = mix(BENCHED.x, f.x, e) * PX; p.y = mix(BENCHED.z, f.z, e) * PX; } p.angle = lerpAngle(p.angle, Math.PI / 2 - q.a, Math.min(1, l * 6));
  m.position.set(mix(p.x / PX, q.x, e), SIT_UP * e, mix(p.y / PX, q.z, e)); m.rotation.y = lerpAngle(m.rotation.y, q.a, e); if (BENCHED.k > 0.45) { sitDown(m, talkTime()); handsOnKnees(m); } if (typeof BOW !== 'undefined' && BOW.arm) BOW.arm.visible = BENCHED.k < 0.3; // nobody sits down with a sword on the back
}
// Two on a bench: the first words, and whenever somebody else than Voss speaks, one sees both of them and the rain; his face for the rest.
{ const spot = talkSpot; talkSpot = function (model) {
  const d = G.dialogue, l = d && d.lines && d.lines[d.i]; if (!BENCHED.k || !l || model.userData.named !== 'voss' || d.i && l[0] === 'voss') return spot(model); const b = benchSeat(0), c = benchSeat(4.2, 3.1), y = hillAt(b.x, b.z);
  if (camRay(b.x, y + 1.2, b.z, (c.x - b.x) / 3.53, 0, (c.z - b.z) / 3.53, 3.6) < 3.4) return spot(model); return { pos: TALK.a.set(c.x, y + 1.35, c.z), look: { x: b.x, y: y + 0.7, z: b.z } }; };
  const cam = talkCamera; talkCamera = function () { cam(); if (BENCHED.k > 0.3 && R.hero) { R.hero.visible = true; FOLK.fill.value *= 1 - 0.85 * BENCHED.k; } }; } // he sits beside, never in front
const SIT_UP = 0.06; // the pose is made for a lower seat
// The two who sit: on a bench by the river, and on a kitchen chair in front of a door that is not there any more.
function seatFor(id, q) {
  if (TALE.seats && TALE.seats.w === R.world && TALE.seats[id]) return; if (!TALE.seats || TALE.seats.w !== R.world) TALE.seats = { w: R.world }; const g = TALE.seats[id] = new THREE.Group(), wood = mat('#4a3526', { rough: 0.7 }), iron = mat('#22252a', { rough: 0.5, metal: 0.6 });
  if (id === 'voss' && typeof EARTH_SEAT !== 'undefined') return;
  if (id === 'voss' && typeof earthThingList === 'function' && window.SF_ASSETS && SF_ASSETS.earth_things) { const L = earthThingList(); if (!L.some(o => o.who === id)) { q = Object.assign({ a: 1.6 }, earthPlaces().bench, { a: 1.6 }); L.push(Object.assign(earthThing('bench', q.x, earthY(q.x, q.z), q.z, q.a), { who: id })); ETG.at = [-999, -999]; } return; } // the artist's old iron bench, like the others of the town
  if (id === 'voss') { for (let i = 0; i < 4; i++) mesh(box(1.7, 0.035, 0.09), wood, 0, 0.45, -0.16 + i * 0.11, g); for (let i = 0; i < 3; i++) mesh(box(1.7, 0.09, 0.03), wood, 0, 0.6 + i * 0.13, -0.25 - i * 0.03, g); for (const x of [-0.74, 0.74]) { mesh(box(0.05, 0.45, 0.4), iron, x, 0.22, 0, g); mesh(box(0.05, 0.5, 0.04), iron, x, 0.68, -0.29, g); } }
  else { mesh(box(0.44, 0.04, 0.42), wood, 0, 0.45, -0.02, g); for (const x of [-0.19, 0.19]) { for (const z of [-0.2, 0.16]) mesh(box(0.035, 0.45, 0.035), wood, x, 0.22, z, g); mesh(box(0.035, 0.5, 0.035), wood, x, 0.7, -0.21, g); } for (const y of [0.68, 0.88]) mesh(box(0.4, 0.07, 0.025), wood, 0, y, -0.21, g); }
  g.position.set(q.x, 0, q.z); g.rotation.y = q.a; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); R.world.add(g);
}
function sitPose(m, dt, up) { const x = G.player.x / PX, z = G.player.y / PX, d = Math.hypot(x - m.position.x, z - m.position.z); sitDown(m, G.time); if (m.userData.head) { if (d < 6 || G.dialogue) lookTowards(m, x, 1.6, z, 0.8, dt); else { const q = earthPlaces().hanging.at; lookTowards(m, q[0], up, q[1], 0.7, dt); } } return true; }
// The bodies of artist 2 (js/named.js, assets/named.js), one for each name. Fetched on the way there, kept, and until then nobody stands in for them.
const NAMED = {}, NAMED_CLIP = { E165: 'point', E167: 'look_up', E176: 'give', E182: 'shrug', E184: 'listen', E187: 'look_up', E007: 'listen', E009: 'ticket', E081: 'write', E082: 'write', E084: 'ticket', E204: 'ticket', E151: 'talk', E152: 'call', E154: 'call', E157: 'hark', E164: 'hark', E201: 'look_up', E102: 'watch', E108: 'watch', E146: 'watch', E120: 'give', E145: 'look_up', E089: 'halt', E099: 'look_up', E112: 'signal', E113: 'signal', E126: 'peer', E132: 'peer', E148: 'look_up', E133: 'point', E144: 'sign', E225: 'look_up', E224: 'look_up' };
// Whoever speaks with you must be seen: as long as the words are open a soft warm light lies on that one face, from the side on which the nearest lamp burns. It comes and goes within half a second,
// it falls on nobody else, and it has no source one could look at. On the lightest level it has no direction and only makes the face a little brighter.
const TALKLIGHT = { on: true, k: 0.9, own: { voss: 1.55 } }; // own: he sits in the dark with his back to the lamp and needs more than the others
function talkLit(p) {
  const u = p.key = { nfKey: { value: 0 }, nfKeyDir: { value: new THREE.Vector3(0, 0.4, 1).normalize() }, nfKeyFlat: { value: 0 } }, seen = new Set(); p.keyW = new THREE.Vector3(0, 0.4, 1);
  p.root.traverse(o => { const m = o.isSkinnedMesh && o.material; if (!m || seen.has(m)) return; seen.add(m); const f = m.onBeforeCompile, c = m.customProgramCacheKey; m.onBeforeCompile = (s, R) => { f.call(m, s, R); Object.assign(s.uniforms, u);
    s.vertexShader = 'varying float vNfY;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNfY = position.y;');
    s.fragmentShader = 'uniform float nfKey, nfKeyFlat; uniform vec3 nfKeyDir; varying float vNfY;\n' + s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      if (nfKey > 0.002) { float d = dot(normal, nfKeyDir), w = mix(smoothstep(-0.05, 1.0, d) * 1.4 + 0.03, 0.48, nfKeyFlat); reflectedLight.indirectDiffuse += material.diffuseColor * nfKey * w * mix(0.22, 1.0, smoothstep(1.22, 1.50, vNfY)) * vec3(1.0, 0.80, 0.58); }`); };
    m.customProgramCacheKey = () => 'talklit' + c.call(m); m.needsUpdate = true; });
}
function talkLight(p, m, on, dt) {
  const u = p.key; if (!u) return; const want = TALKLIGHT.on && on ? on * TALKLIGHT.k * (p.keyAmp || 1) * (NAMED.voss && NAMED.voss.p === p ? TALKLIGHT.own.voss : 1) : 0, k = u.nfKey.value; u.nfKey.value = k + clamp(want - k, -dt * 2 * TALKLIGHT.k, dt * 2 * TALKLIGHT.k); if (!u.nfKey.value) return; u.nfKeyFlat.value = earthLite() ? 1 : 0;
  const cam = R.camera, x = m.position.x, z = m.position.z; let l = null, bd = 60; if (!k) { for (const q of EL.on || []) { const d = Math.hypot(q.x - x, q.z - z); if (d > 0.8 && d < bd) { bd = d; l = q; } } // which side: seen from where you stand, once for the whole talk
    const a = Math.atan2(cam.position.x - x, cam.position.z - z); let s = 1; if (l) s = Math.sin(Math.atan2(l.x - x, l.z - z) - a) < 0 ? -1 : 1; p.keySide = s; p.keyAmp = l ? 0.55 + 0.45 * sstep(2, 8, bd) : 1; } // under a lamp it takes little
  const a = Math.atan2(cam.position.x - x, cam.position.z - z) + (p.keySide || 1) * 0.95; u.nfKeyDir.value.set(Math.sin(a) * 0.86, 0.5, Math.cos(a) * 0.86).normalize().transformDirection(cam.matrixWorldInverse);
}
function namedAsk(id) { const q = NAMED[id] || (NAMED[id] = {}), key = 'named_' + id; if (q.p || q.ask || q.bad) return q; if (!window.SF_ASSETS || !SF_ASSETS[key] || !window.EarthFolk) { q.bad = true; return q; } q.ask = true; parseGlb(key).then(g => { q.p = new EarthFolk(g, id); SF_ASSETS[key] = null; Object.assign(q.p.root.userData, { kind: 'human', scale: 1, named: id }); talkLit(q.p); const b = q.p.bones.head, h = new THREE.Object3D(); q.p.root.updateMatrixWorld(true); b.add(h); h.position.copy(b.worldToLocal(b.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.085, 0.02)))); q.p.root.userData.head = h; /* the middle of the face, for the talking camera */ }).catch(e => { q.bad = true; console.warn('somebody with a name', id, e); }); return q; }
const SAID = { who: null, till: 0 }; { const o = oddSay; oddSay = function (who, text) { SAID.who = who; SAID.till = G.time + 0.6 * Voice.slow(text); SAID.text = text; return o(who, text); }; } // who is speaking in passing
{ const V = CHARACTERS.voss, far = V.title; Object.defineProperty(V, 'title', { get: () => (G.planet && G.planet.id === 'earth' && R.npcViews.some(v => v.npc.id === 'voss' && Math.hypot(v.model.position.x - G.player.x / PX, v.model.position.z - G.player.y / PX) < 9) ? '' : far), enumerable: true, configurable: true }); } // on the bench he is no voice on the radio and leads nothing any more
// While somebody speaks with you the rules of the game stand still, but nobody else does: mouths and hands move, the rain falls, the street goes on behind them. (Only at the end of the night does the rain hang in the air.)
const liveDt = dt => (dt || !G.dialogue || G.paused || G.cine || G.warping ? dt : Math.min(R.realDt || 0, 0.05));
// The bodies of the hero and of the simple figures live by G.time, which stands still in a talk. They get a clock beside it that grows only then and is never set back; so nobody jumps when the talk is over.
const TALKCLOCK = { x: 0 }, talkTime = () => (typeof viewTime === 'function' ? viewTime() : G.time + TALKCLOCK.x), speakerView = () => { const L = G.dialogue && G.dialogue.lines; return L && R.npcViews.find(v => v.model.visible && L.some(q => q[0] === v.npc.id) && Math.hypot(v.model.position.x - G.player.x / PX, v.model.position.z - G.player.y / PX) < 9); };
{ const a = animateHuman, b = modelSpeed, c = viewBuddy; animateHuman = (m, st, t) => a(m, st, t + TALKCLOCK.x); modelSpeed = (m, t) => b(m, t + TALKCLOCK.x);
  viewBuddy = dt => { const l = onEarth() ? liveDt(dt) : dt; if (l !== dt && BD.mode && !BD.once) { if (!BD.clip || BD.clip === 'walk' || BD.clip === 'run') { BD.speed = 0; buddyClip('idle'); } const v = speakerView(), dx = v ? v.model.position.x - BD.x / PX : 0, dz = v ? v.model.position.z - BD.y / PX : 0, d = Math.hypot(dx, dz); if (d > 0.4 && d < 7) BD.a = lerpAngle(BD.a, Math.atan2(dx, dz), Math.min(1, l * 2.5)); } c(l); }; }
const heroHears = (l, own = true) => { heroSits(l); if (!own && !BENCHED.k) return; /* js/live.js does it for the whole game; only to sit down puts the head straight again */ // the hero turns to whoever speaks and looks them in the face; ARIA's ball goes on floating
  const v = speakerView(), h = v && v.model.userData.head, p = G.player; if (h && R.hero.visible && !G.kart) { const x = v.model.position.x, z = v.model.position.z; if (!BENCHED.k) p.angle = lerpAngle(p.angle, Math.atan2(z - p.y / PX, x - p.x / PX), Math.min(1, l * 4)); h.getWorldPosition(cvT); lookTowards(R.hero, cvT.x, cvT.y + hillAt(x, z) - hillAt(p.x / PX, p.y / PX), cvT.z, 0.8, l); }
  else { const g = R.hero.userData.gaze; if (g && R.hero.visible && !G.kart && Math.abs(g.a) + Math.abs(g.b) > 0.004) lookTowards(R.hero, 0, 0, 0, 0, l); } // and looks away again without haste
  if (own && R.aria && R.aria.visible && !R.ariaAt) { const t = talkTime(); R.aria.position.y = 1.95 + Math.sin(t * 2) * 0.12; R.aria.userData.ring.rotation.set(t * 2, t * 1.3, R.aria.userData.ring.rotation.z); }
};
// While he listens and has no apple in it, his left hand lies on the knee.
function vossKnee(m, p, on, dt) { p.knee = damp(p.knee || 0, on ? 1 : 0, 5, dt); if (p.knee < 0.01 || p.far) return; const B = p.bones; m.updateMatrixWorld(true); handOnKnee(m, 1, { upper: B.arm_l, fore: B.fore_l, hand: B.hand_l, mid: B.fing_l, a: B.thumb_l, b: B.hand_l, hip: B.leg_l, knee: B.shin_l }, p.knee, 0.17, 0.115); }
function namedPose(m, dt) {
  const id = m.userData.named, p = NAMED[id].p, d = G.dialogue, l = d && d.lines && d.lines[d.i], c = R.camera.position, y = hillAt(m.position.x, m.position.z), far = Math.hypot(c.x - m.position.x, c.z - m.position.z), near = Math.hypot(G.player.x / PX - m.position.x, G.player.y / PX - m.position.z), here = !!l && d.lines.some(q => q[0] === id) && near < 9;
  if (l !== p.lineAt) { p.lineAt = l; p.lineT = 0; } p.lineT = (p.lineT || 0) + dt; const passing = !here && SAID.who === id && G.time < SAID.till, mine = here && l[0] === id, text = mine ? l[1] : passing ? SAID.text : null;
  const said = here ? l[1] : text; if (said !== p.words) { p.words = said; const k = said && Object.keys(NAMED_CLIP).find(k => EW[k][1] === said), c = k && p.acts[NAMED_CLIP[k]] ? NAMED_CLIP[k] : null; p.play(c || (text ? 'talk' : here ? 'listen' : 'idle')); } else if (!said && p.now !== 'eat') p.play(id === 'aldo' && near > 5 && dawnK() < 0.5 ? 'sign' : 'idle');
  if (id === 'sana') p.prop = earthJob !== 'e_match' || !(EJ.cage); // while they play, the ball is on the roof and not in the hands
  if (id === 'aldo') p.prop = dawnK() < 0.5; // in the morning there is nothing left to sign
  p.wet.value = id === 'aldo' ? 0.15 : 1; if (id === 'voss') { const E = earthProg(), i = here ? d.lines[0] === EW.E179 ? d.i : -1 : -1; p.prop = !!E.fin || i >= 7; if (E.fin && !here && !passing && (p.bite = (p.bite ?? 5) - dt) < 0) { p.bite = 11 + Math.random() * 9; p.play('eat'); } }
  talkLight(p, m, here ? (l[0] === id ? 1 : d.lines.some(q => q[0] === l[0] && q[0] !== id && EARTH_FOLK[q[0]]) ? 0.35 : 0.85) : 0, dt);
  p.talk = text && (Voice.now || (mine ? p.lineT < 0.55 * Voice.slow(text) : passing)) ? 1 : 0; p.eye = p.eye || new THREE.Vector3(); p.look = here || near < 5 ? p.eye.copy(here && TALK.k > 0.3 ? c : p.eye.set(G.player.x / PX, hillAt(G.player.x / PX, G.player.y / PX) + 1.62, G.player.y / PX)) : null; if (p.look) p.eye.y -= y; if (!NPC_BY_ID[id].sits && near < 5.5) m.rotation.y = lerpAngle(m.rotation.y, Math.atan2(G.player.x / PX - m.position.x, G.player.y / PX - m.position.z), 1 - Math.exp(-dt * 2.4)); if (p.isFar !== far > 8) p.low(p.isFar = far > 8); p.update(dt); if (id === 'voss') vossKnee(m, p, here && !p.prop && p.now === 'listen', dt); return true; // everybody's body is reckoned from the ground they stand on
}
// The same body lent to a scene of its own (the boat, the hall). It takes the place of the stand-in as soon as it is there; back in the street viewFolk builds it in again.
function namedLent(F, id, old) {
  const p = namedAsk(id).p; if (!p || !old || old === p.root) return null; const V = R.npcViews, i = V.findIndex(v => v.npc.id === id); if (i >= 0) V.splice(i, 1);
  const r = p.root; r.position.copy(old.position); r.rotation.copy(old.rotation); old.parent.add(r); old.removeFromParent(); r.visible = true; r.userData.who = id; p.low(false); p.isFar = false; p.words = null; p.look = null; p.talk = 0; p.prop = false; p.play('idle'); (F.lent = F.lent || []).push(p); return p;
}
for (const id in EARTH_FOLK) EARTH_FOLK[id].npc.pose = (m, dt) => (m.userData.named ? namedPose(m, liveDt(dt)) : EARTH_FOLK[id].sits ? sitPose(m, liveDt(dt), id === 'leonie' ? 60 : 8) : false);
// A body is built when you come near, and given back when you leave.
function viewFolk() {
  if (RIDE.v && !(earthJob === 'e_bus' && jobVehicle('e_bus'))) busRideEnd();
  if (window.EarthFolk) EarthFolk.RAIN.value = clamp((EL.u ? EL.u.uWet.value : 0.8) * 0.95, 0, 0.9); if (!HUMANS.ready) return; const hx = G.player.x / PX, hz = G.player.y / PX, V = R.npcViews;
  for (const id in EARTH_FOLK) { const n = EARTH_FOLK[id].npc, q = n.at(), d = Math.hypot(q.x - hx, q.z - hz), i = V.findIndex(v => v.npc === n); const a = d < 170 ? namedAsk(id) : null; if (i < 0 && d < 62 && npcVisible(n) && !TALE.built && !(a && !a.p && !a.bad)) { TALE.built = 1; const m = a && a.p ? a.p.root : makeHumanoid(Object.assign({ weapon: 'none' }, n.model)); m.position.set(q.x, 0, q.z); m.rotation.y = q.a; m.userData.who = id; R.world.add(m); V.push({ npc: n, model: m }); if (n.sits) seatFor(id, q); } else if (i >= 0 && d > 80) { R.world.remove(V[i].model); freeMade(V[i].model); V.splice(i, 1); } }
  TALE.built = 0;
}
// The small pictures beside the words: taken from the bodies themselves (tools: r13p/faces.js) and carried along with them. Voss has a face only here; elsewhere he stays a voice.
const FACE_BY_CODE = faceOf;
faceOf = function (id, slowly) {
  if (!(id in EARTH_FOLK)) return FACE_BY_CODE(id, slowly); if (FACE.v !== HUMANS.version) { FACE.v = HUMANS.version; FACE.list = {}; }
  const here = G.planet && G.planet.id === 'earth', img = here && window.SF_ASSETS && SF_ASSETS['face_' + id]; if (!here || img) return FACE.list[id] = img ? 'data:image/webp;base64,' + img : null;
  if (FACE.list[id] === null) delete FACE.list[id]; return FACE_BY_CODE(id, slowly);
};
CROWD.fixed.push(() => { const L = []; for (const id in EARTH_FOLK) { const n = EARTH_FOLK[id].npc; if (npcVisible(n)) { const q = n.at(); L.push({ x: q.x, z: q.z, vx: 0, vz: 0, id }); } } return L; });

// ---------- The way on foot, without a mark ----------
// A breadth-first walk over the ground in squares of a metre and a half (the lanes of the Lanterns are no wider than two), from the goal.
const CW = { n: 640, m: 1.5, cars: true, from: null, q: null, said: '', stuck: '', stuckT: 0, get words() { return CW.stuck || CW.said; }, set words(t) { CW.said = t; } }; // stuck: what js/wheels.js has to say goes first
// The squares a standing car takes away from whoever goes on foot: its walls (js/wheels.js) and half a shoulder more.
function carSquares() { const S = new Set(), n = CW.n, M = CW.m; if (typeof WHEELS !== 'undefined') for (const c of WHEELS.list) if (!c.dead && c.walls) for (const w of c.walls) { const x = w.x / PX, z = w.y / PX, r = w.r / PX + 0.6; for (let v = Math.ceil((z - r) / M); v * M <= z + r; v++) for (let u = Math.ceil((x - r) / M); u * M <= x + r; u++) if (Math.hypot(u * M - x, v * M - z) < r) S.add(v * n + u); } return S; }
// A point closer than a metre and a half to the middle of a standing car goes that far away from it, where there is ground.
function carAside(b) { for (const c of WHEELS.list) { const dx = b[0] - c.x, dz = b[1] - c.z, d = Math.hypot(dx, dz); if (c.dead || !c.walls || !c.walls.length || d >= 1.52 || d < 0.01) continue; const x = c.x + dx / d * 1.55, z = c.z + dz / d * 1.55; if (landD(x, z) < -0.4) { b[0] = x; b[1] = z; } } }
function cityWay(x, z, X, Z, reach = 1e9, room = 0.4) { // room: half the width of whoever goes
  const n = CW.n, M = CW.m, D = CW.from || (CW.from = new Int32Array(n * n)), Q = CW.q || (CW.q = new Int32Array(n * n)), at = (u, v) => clamp(Math.round(v / M), 1, n - 2) * n + clamp(Math.round(u / M), 1, n - 2), C = CW.cars && !G.kart && room <= 0.4 ? carSquares() : null, ok = k => !(C && C.has(k)) && landD((k % n) * M, Math.floor(k / n) * M) < -room;
  const land = (u, v) => { let k = at(u, v); if (ok(k)) return k; for (let r = 1; r < 18; r++) for (let a = 0; a < r * 8; a++) { const q = at(u + Math.cos(a / r / 8 * TAU) * r * M, v + Math.sin(a / r / 8 * TAU) * r * M); if (ok(q)) return q; } return k; };
  const s = land(X, Z), g = land(x, z), N8 = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]; D.fill(-1); let h = 0, t = 0; Q[t++] = s; D[s] = s;
  while (h < t && D[g] < 0) { const k = Q[h++], u = k % n, v = Math.floor(k / n); if (u < 1 || v < 1 || u > n - 2 || v > n - 2) continue; for (let i = 0; i < 8; i++) { const q = k + N8[i]; if (D[q] >= 0 || !ok(q)) continue; if (i > 3 && landD((u + q % n) / 2 * M, (v + Math.floor(q / n)) / 2 * M) > -room) continue; D[q] = k; Q[t++] = q; } }
  if (D[g] < 0) { if (!C) return null; /* a car stands across the only way: better past it than no way at all */ CW.cars = false; try { return cityWay(x, z, X, Z, reach, room); } finally { CW.cars = true; } } const P = [[x, z]]; let k = g, len = 0; while (k !== s && len < reach) { k = D[k]; const a = P[P.length - 1], b = [(k % n) * M, Math.floor(k / n) * M]; if (C) carAside(b); len += Math.hypot(b[0] - a[0], b[1] - a[1]); P.push(b); } P.len = len; return P;
}
// A roof is reached by its stairs: as long as you are below, they are where you want to go (and the other way round).
function wayFoot(X, Z) { const p = G.player, up = earthHigh(p.x / PX, p.y / PX) - earthY(p.x / PX, p.y / PX) > 6, high = earthHigh(X, Z) - earthY(X, Z) > 6; if (up === high) return null; const [hx, hz] = high ? [X, Z] : [p.x / PX, p.y / PX]; let b = null, d = 1e9; for (const w of EARTH_WAYS) { const e = Math.hypot(w[3] - hx, w[4] - hz); if (e < d) { d = e; b = w; } } return b && d < 60 ? high ? { x: b[1], z: b[2], by: 'Up the stairs.' } : { x: b[3], z: b[4], by: 'Down the stairs.' } : null; }
// The point one can see along a way: the farthest one within reach that nothing stands before.
function waySight(P, most = 60) { let len = 0, best = P[Math.min(2, P.length - 1)]; for (let i = 1; i < P.length; i++) { len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (len > most) break; if (walkLine(P[0][0] * PX, P[0][1] * PX, P[i][0] * PX, P[i][1] * PX)) best = P[i]; else if (len > 24) break; } return best; }
// Where you want to go now, though nobody writes it on the screen: { x, z, line }
function earthGoal() { const g = goalPlace(), f = g && wayFoot(g.x, g.z); return f ? Object.assign(g, f) : g; }
const RIDE_BY = 'Something to drive.';
// Of all the lamps the one that is nearest to WALK to: as the crow flies the nearest is often across a crack, and seven streets away. Asked for with R, and kept until that lamp is out.
function lampNearest(x, z) {
  const P = earthPlaces(), L = JOB_IDS.filter(jobOpen).map(id => { const q = P[EARTH_JOBS[id].place], f = wayFoot(q.x, q.z) || q; return { id, x: f.x, z: f.z, d: Math.hypot(f.x - x, f.z - z) }; }).sort((a, b) => a.d - b.d); let b = null;
  for (const q of L) { if (b && q.d >= b.len) break; const W = cityWay(x, z, q.x, q.z), len = W ? W.len : 5000 + q.d; if (!b || len < b.len) b = { id: q.id, len }; } return b && b.id;
}
function goalPlace() {
  const s = earthStep(), hx = G.player.x / PX, hz = G.player.y / PX, P = earthPlaces(), ship = shipPos(), at = (id, line) => ({ x: P[id].x, z: P[id].z, id, line }), J = earthJob && jobs[earthJob];
  if (J) { const a = J.way && J.way() || J.anchor && J.anchor() || P[EARTH_JOBS[earthJob].place]; return { x: a.x, z: a.z, id: earthJob, line: EARTH_JOBS[earthJob].way, by: a.by }; }
  if (s === 'e_ticket') { let b = null, m = 90; if (typeof WHEELS !== 'undefined') for (const c of WHEELS.list) { const d = Math.hypot(c.x - hx, c.z - hz); if (d < m && !c.dead && !c.job && c.k !== 'boat' && c.mode !== 'drive' && !(c.v > 0.3)) { m = d; b = c; } } return b ? { x: b.x, z: b.z, id: 'car', line: null, by: RIDE_BY } : at('taxi', null); } // Streets: "Find something to drive": then the way leads to a car
  if (s === 'e_lamps' || s === 'e_under') { let b = null; if (TALE.pick && !jobOpen(TALE.pick)) TALE.pick = null; for (const id of JOB_IDS) if (jobOpen(id)) { const q = P[EARTH_JOBS[id].place], d = Math.hypot(q.x - hx, q.z - hz) - (s === 'e_under' && id === 'e_search' ? 9999 : id === TALE.pick ? 5000 : 0); if (!b || d < b.d) b = { d, x: q.x, z: q.z, id, line: EARTH_JOBS[id].way }; } return b; }
  if (s === 'e_413' && LD.on && !LD.rest && !G.kart && LD.car && !LD.car.dead) return { x: LD.car.x, z: LD.car.z, id: 'car', line: null, by: RIDE_BY }; // js/lastdrive.js: first something to drive again
  if (s === 'e_413') return (earthProg().fin | 0) > 0 ? at('root', 'E060') : at('bench', 'E058');
  return { x: ship.x / PX, z: ship.y / PX, id: 'ship', line: 'E059' };
}
const WAY_SIDE = ['Straight on', 'To the right', 'Behind you', 'To the left'];
// In a vehicle with a way laid out (js/jobs-wheels.js) that is the way; on foot, or without one, the shortest a walker can take.
function helpWay(x, z, g) {
  const w = G.kart && G.kart.kind !== 'boat' && typeof JW !== 'undefined' && JW.guide, q = w && w.P[Math.min(w.i, w.P.length - 1)]; if (!w || Math.hypot(q[0] - x, q[1] - z) > 14 || Math.hypot(w.at[0] - g.x, w.at[1] - g.z) > 40) return G.kart && G.kart.kind !== 'boat' && helpRoad(x, z, g) || cityWay(x, z, g.x, g.z);
  const P = [[x, z], ...w.P.slice(w.i + 1)]; let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P.len = len; return P;
}
// The nearest street as the crow flies may lie behind a house: many a lane is not in the net of streets. Then the way goes first along the lane you are in, as far as the first street you meet. Once found it is kept as long as you are on it.
const seeLine = (a, b) => walkLine(a[0] * PX, a[1] * PX, b[0] * PX, b[1] * PX);
function roadFrom(x, z, g) {
  const me = [x, z], A = lanePoint(x, z), old = () => [me, ...streetWay(x, z, g.x, g.z)]; if (seeLine(me, [A.x, A.z])) { CW.lane = null; return old(); }
  const L = CW.lane; if (L && L.x === g.x && L.z === g.z) { let b = 0, d = 1e9; L.P.forEach((q, i) => { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; b = i; } }); if (d < 5) return [me, ...L.P.slice(b + 1)]; }
  const half = (G.kart ? VEHICLES[G.kart.kind].road.wid : 1) / 2; let best = null; for (const room of [half + 0.5, half + 0.1, Math.max(0.4, half - 0.15), 0.4]) { // rather where there is room than where it is shortest; searched from here, for out of a yard one is soon at the end
    for (const [X, Z] of [[A.x, A.z], [g.x, g.z]]) { const W = cityWay(X, Z, x, z, 1e9, room); if (!W || !seeLine(me, W[W.length - 1])) break; const P = []; let len = 0, was = me; for (let i = W.length - 1; i >= 0; i--) { const q = W[i]; len += Math.hypot(q[0] - was[0], q[1] - was[1]); P.push(q[0], q[1]); was = q; if (i % 2) continue; const B = lanePoint(q[0], q[1]); if (B.d > 2.5 || !seeLine(q, [B.x, B.z])) continue;
      const S = streetWay(q[0], q[1], g.x, g.z); for (let j = 1; j < S.length; j++) len += Math.hypot(S[j][0] - S[j - 1][0], S[j][1] - S[j - 1][1]); if (!best || len < best.len) { clearOfWalls(P, 1, half + 0.9); const L = [me]; for (let j = 0; j < P.length; j += 2) L.push([P[j], P[j + 1]]); best = { len, P: L.concat(S), road: L.length }; } break; } }
    if (best) break; }
  if (!best) return old(); let slim = 9; for (let i = 2; i < best.road; i++) { const [a, b] = best.P[i - 1], [c, d] = best.P[i]; if (Math.hypot(c - x, d - z) > 4) slim = Math.min(slim, -landD(c, d), -landD((a + c) / 2, (b + d) / 2)); } CW.lane = { x: g.x, z: g.z, P: best.P, road: best.road, slim, narrow: slim < half - 0.02 }; return best.P;
}
function helpRoad(x, z, g) { const P = roadFrom(x, z, g), e = P[P.length - 1]; if (P.length < 4) return null; let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P.foot = Math.hypot(e[0] - g.x, e[1] - g.z); P.len = len + P.foot; return P; } // no walker's lane a car does not fit through
function wayWords() { // for the small line on the card, and only when it is asked for
  const g = earthGoal(); if (!g) return ''; const h = G.player, x = h.x / PX, z = h.y / PX, W = helpWay(x, z, g); if (!W) return ''; if (G.kart && CW.lane && CW.lane.narrow) return `No way out of here for a car. Get out with ${K('e')}.`; if (W.foot > 9 && W.len - W.foot < 24) return `The road ends here. Get out with ${K('e')}, the rest is on foot.`; const q = waySight(W, 45), a = Math.atan2(q[1] - z, q[0] - x) - (G.kart ? h.angle : R.cam.yaw || h.angle), s = WAY_SIDE[((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4], far = W.len < 60 ? 'It is close.' : W.len < 220 ? 'A street or two.' : W.len < 500 ? 'Some way off.' : 'The other end of town.'; const V = G.kart && G.kart.kind !== 'boat' && VEHICLES[G.kart.kind].road, H = TALE.help || {}; H.tight = !!V && s === WAY_SIDE[2] && landD(x, z) * -2 < V.len + (H.tight ? 2.6 : 0.8); /* a lane is not everywhere the same width: once said it stays said */ const tight = H.tight ? ` No room to turn: back out with ${K('s')}.` : ''; return `${H.map && s === WAY_SIDE[2] ? 'The line on the small map is the way' : s}.${tight || ' ' + far}${g.by ? ' ' + g.by : ''}`; // a roof: the way goes to its stairs first
}
function earthHelp() {
  if (!earthJob && /e_lamps|e_under/.test(earthStep())) TALE.pick = lampNearest(G.player.x / PX, G.player.y / PX); const g = earthGoal(); if (!g || G.cine || G.dialogue) return; const x = G.player.x / PX, z = G.player.y / PX, W = helpWay(x, z, g); if (!W) return; const see = waySight(W);
  TALE.help = { P: W, i: 0, t: G.kart || /cattle|bus/.test(earthJob) ? 75 : 24, car: G.kart, see, turn: G.kart ? 0 : 1.1, g }; const b = CW.behind; if (b && Math.hypot(b.x - x, b.z - z) < 10) TALE.help.map = true; /* "Behind you" twice at the same spot helps nobody */ CW.words = wayWords(); CW.behind = CW.said.startsWith(WAY_SIDE[2]) || TALE.help.map ? { x, z } : null; questBoxAt = -9; const w = nearestWalker(x, z, 9, q => q.mode !== 'fixed' && q.mode !== 'with'); if (w && !G.kart) { crowdAsk(w, see, !remarksBusy() && !(G.time - (MOODS.line[g.line] ?? -1e9) < 40) ? g.line : null); }
}
function stepHelp(dt) {
  const H = TALE.help; if (!G.kart) CW.stuck = ''; if (!H) { if (CW.words && (CW.left = Math.min(CW.left || 0, 6) - dt) < 0) CW.words = ''; return; } /* six seconds at most: whoever had arrived by car read "It is close" for a minute, over what the job wants */ H.t -= dt; CW.left = Math.max(1.5, H.t - 18); /* a direction is true only for as long as the help lasts, but asked for it stays six seconds */ const p = G.player, x = p.x / PX, z = p.y / PX; const near = Math.hypot(x - H.g.x, z - H.g.z), hid = H.g.id === 'car' && near > 2.5 && !walkLine(p.x, p.y, H.g.x * PX, H.g.z * PX); /* a column between you and the car: it goes on until you are round it */ if (H.t < 0 || !hid && near < (/stairs/.test(H.g.by) ? 1.6 : 7)) { TALE.help = null; if (BD.lead && BD.lead.z === 'earth') BD.lead = null; return; }
  if (H.car !== G.kart) { H.car = G.kart; const W = helpWay(x, z, H.g); if (W) { H.P = W; H.i = 0; } H.t = Math.min(H.t, 30); CW.words = wayWords(); } // in or out of a car: another way
  if (G.kart && (H.n = (H.n || 0) - dt) < 0) { H.n = 1; let d = 1e9; for (const q of H.P) d = Math.min(d, Math.hypot(q[0] - x, q[1] - z)); if (d > 11) { const W = helpWay(x, z, H.g); if (W) { H.P = W; H.i = 0; } } CW.words = wayWords() || CW.words; } // what was "to the left" at the last corner is not any more
  let b = H.i, m = 1e9; for (let i = Math.max(0, H.i - 3); i < Math.min(H.P.length, H.i + 30); i++) { const d = Math.hypot(H.P[i][0] - x, H.P[i][1] - z); if (d < m) { m = d; b = i; } } H.i = b; if (m > 26 && !G.kart) { TALE.help = null; return; }
  if (H.turn > 0 && !G.kart) { H.turn -= dt; const a = Math.atan2(H.see[1] - z, H.see[0] - x); R.cam.yaw += Math.atan2(Math.sin(a - R.cam.yaw), Math.cos(a - R.cam.yaw)) * Math.min(1, dt * 3.2); }
  if (BD.mode === 'follow' && !G.kart) { let len = 0, i = b; while (i + 1 < H.P.length && len < 13) { len += Math.hypot(H.P[i + 1][0] - H.P[i][0], H.P[i + 1][1] - H.P[i][1]); i++; } BD.lead = { x: H.P[i][0] * PX, y: H.P[i][1] * PX, t: 3, z: 'earth' }; }
}
{ const w = whatNow; whatNow = function () { if (G.running && G.planet && G.planet.id === 'earth' && !G.flight && !G.paused) { if (!STOOD.auto) freeRide(); earthHelp(); } w(); }; } // R: the card as everywhere, and the town itself answers
const carAtHand = (x, z) => typeof WHEELS !== 'undefined' && WHEELS.list.some(c => { if (c.dead || Math.abs(c.x - x) > 8 || Math.abs(c.z - z) > 8) return false; const W = VEHICLES[c.k].road, a = (x - c.x) * Math.cos(c.h) + (z - c.z) * Math.sin(c.h), b = -(x - c.x) * Math.sin(c.h) + (z - c.z) * Math.cos(c.h); return Math.hypot(Math.max(0, Math.abs(a) - W.len / 2), Math.max(0, Math.abs(b) - W.wid / 2)) < 1.25; });
// E on anybody: they point with the whole arm and grumble a direction made of things one can see.
function askSomebody() {
  if (G.nearNpc || G.nearPlace || G.nearShip || G.kart || G.cine || G.dialogue) return; const x = CROWD.hx, z = CROWD.hz, w = nearestWalker(x, z, 1.9, q => q.mode !== 'fixed' && q.mode !== 'ask' && q.mode !== 'with'); if (!w || carAtHand(x, z)) return; // a door handle comes first: people are everywhere, a car is not
  G.nearPlace = { kind: 'odd', text: 'ask the way', use() { const g = earthGoal(); if (!g || dawnK() > 0.5) { say('street', { x: w.x, z: w.z, who: w }) || mutter({ x: w.x, z: w.z, who: w }, 1); return; } const W = cityWay(x, z, g.x, g.z); if (!W) return; if (remarksBusy()) { KN.say.length = 0; Voice.stop(); } crowdAsk(w, waySight(W), g.line); } };
}

// The map is the best help there is, and nothing in the town says which key it is. Said once, when the first goal card is gone and nobody speaks; whoever has opened it already is not told.
function mapTold(dt) {
  if (earthJob || G.kart || remarksBusy() || NOTE.now || NOTE.list.length || GUIDE.shown > 0 || (TALE.mapT = (TALE.mapT || 0) + dt) < 5) return; TALE.mapT = 0;
  if (!(earthProg().said || {}).E015 && earthSaid('mapkey')) toast(`${K('n')} opens the map. The dots on it are lamps.`, '#fff', 6000, true);
}

// A job that ends somewhere else shows that place as a ring on the small map, at once on the easiest level, after a while on the next.
// No lamp near for a while: on the easier levels the nearest one shows at the edge of the small map (js/earthmap.js), and whoever sits in a car, where the small line under the goal never came back, gets it with the reminder of R.
function lampLost(dt) {
  if (G.cine || G.dialogue) return; const L = easyWay(), s = earthStep(), town = s === 'e_lamps' || s === 'e_under', busy = earthJob === 'e_lines' || earthJob === 'e_jump', to = earthJob || (s === 'e_413' && !earthProg().fin ? 'bridge' : s === 'e_dawn' ? 'ship' : null);
  if (G.kart && !busy && (town || to) && GUIDE.idle < 60) GUIDE.idle += dt; const x = G.player.x / PX, z = G.player.y / PX;
  if (to !== TALE.ringTo) { TALE.ringTo = to; TALE.ringT = 0; } TALE.ringT += dt; const g = to && (!earthJob || /bus|cattle|plates/.test(earthJob)) && TALE.ringT > (earthJob ? [3, 20, 1e9] : [25, 50, 1e9])[L] ? goalPlace() : null; TALE.ring = !!g && Math.hypot(g.x - x, g.z - z) > 30;
  if (!town || earthJob || earthMapLamps().some(q => Math.hypot(q.x - x, q.z - z) < (G.kart ? 95 : 59))) { TALE.far = 0; TALE.edge = null; return; } // on the small map already
  TALE.far = (TALE.far || 0) + dt; if (TALE.far > [25, 50, 1e9][L] && !TALE.edge) { TALE.edge = 1; TALE.pick = lampNearest(x, z); }
}

// ---------- Every step of the rules ----------

function stepEarthTale(dt) {
  if (TALE.world !== R.world) { Object.assign(TALE, { world: R.world, t: 0, help: null, mock: null, running: false, step: '', tremT: 150 + Math.random() * 60, seamT: 0, upT: 0 }); fillJobs(); for (const id in earthProg().done) if (EARTH_JOBS[id] && EARTH_JOBS[id].place) streetLit(EARTH_JOBS[id].place); earthLampsLit(); earthMoodFill(); } // a save from before the lamps, or the Captain's list: what is done has its light
  TALE.t += dt; stepCrowd(dt); if (G.cine || G.dialogue || G.warping) return;
  const s = earthStep(); if (s !== TALE.step) { TALE.step = s; earthLampsLit(); if (s === 'e_dawn') dawnCall(); }
  if (TALE.mock) { if (earthJob !== TALE.mock.id) TALE.mock = null; else if ((TALE.mock.t -= dt) < 0) { const id = TALE.mock.id; TALE.mock = null; jobDone(id); } }
  if (jobsDone() !== TALE.count) { TALE.count = jobsDone(); earthLampsLit(); if (TALE.count > 0 && s === 'e_lamps') radioSay('mood'); }
  if (TALE.lost !== TL.lost) { if (TL.lost && earthJob === 'e_lines') setGoal(false, 1.5); TALE.lost = TL.lost; } // whoever came in too late is told what counts
  if (s !== 'e_ticket') lampLost(dt); if (s === 'e_ticket') stepTicket(dt); else if (s === 'e_lamps') { mapTold(dt); if (jobsDone() >= FIVE) chapterMark('e_lamps'); } else if (s === 'e_under') { if (earthProg().done.e_search) chapterMark('e_under'); } else if (s === 'e_413') stepFinale(dt);
  stepPassing(dt); stepTremor(dt); stepHelp(dt); stepStill(dt); herdWaits(); askSomebody();
}
const dawnCall = () => {};

// The first quarter of an hour: a ticket, a car, a crack with stars in it, a quarter in the sky.
function stepTicket(dt) { // nothing here waits for one place only: whoever has taken a car goes on, and whoever finds none goes on too, after a minute and a half
  const E = earthProg(), x = CROWD.hx, z = CROWD.hz; if (!E.tickets) { E.tickets = 1; colettesTicket(); return; } if (remarksBusy()) return;
  const car = !!G.kart || (E.taken || []).length > 0; TALE.upT += dt; if (car) TALE.seamT += dt; if (starsBelow(x, z)) { TALE.upT = Math.min(TALE.upT, 40); return; }
  if (!E.said || !E.said.E014) { const q = earthPlaces().hanging, d = Math.hypot(q.at[0] - x, q.at[1] - z); if (TALE.upT > 45 || TALE.upT > 8 && d < 300 && (E.said || {}).E012 || TALE.seamT > 12) earthOnce('E014'); return; }
  if (car && TALE.seamT > 20 || TALE.upT > 95) chapterMark('e_ticket');
}
const starsBelow = (x, z) => { const E = earthProg(); if (E.said && E.said.E012 || !earthEdgeNear(x, z, 9)) return false; earthOnce('E012', 'E013'); return true; }; // the first crack with stars in it: in the first quarter of an hour, or whenever one comes to it
const earthEdgeNear = (x, z, r) => { const P = earthPlan(), N = P.N, k = clamp(Math.round(z), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1); return P.hole[k] < r && (P.what[k] === 1 || P.what[k] === 4 || P.what[k] === 3); };
function colettesTicket() { playDialogue(earthL('E005', 'E006', 'E007', 'E008', 'E009', 'E010', 'E011'), () => { setGoal(false); saveGame(); }); }

// What ARIA says in passing, once each.
const PASSING = [['E016', 'cathedral', 46], ['E017', 'oldbridge', 30], ['E018', 'market', 34], ['E019', 'tower', 24]];
function stepPassing(dt) {
  if ((TALE.passT = (TALE.passT || 0) - dt) > 0 || remarksBusy() || earthJob || TALE.t < 20) return; TALE.passT = 0.5; const x = CROWD.hx, z = CROWD.hz, P = earthPlaces(); if (earthStep() === 'e_ticket' || earthStep() === 'e_413') return; /* nobody needs a joke about bridges on the way to Voss */ if (starsBelow(x, z)) return;
  for (const [id, at, r] of PASSING) if (Math.hypot(P[at].at[0] - x, P[at].at[1] - z) < r && earthOnce(id)) { TALE.passT = 14; return; }
  const E = earthPlan(), N = E.N, k = clamp(Math.round(z), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1); if (E.hole[k] < 8 && E.what[k] === 3 && earthOnce('E021')) { TALE.passT = 14; return; }
  if (dragonOut() && !G.dragonRide && Math.hypot(DG.x - P.cathedral.at[0], DG.z - P.cathedral.at[1]) < 30 && Math.hypot(DG.x - x, DG.z - z) < 90 && earthOnce('E085')) { earthProg().tickets++; TALE.passT = 14; return; }
  if (MAPV.big && earthOnce('E015')) return; if (G.kart && Math.abs(G.kart.speed) / PX > 4) return; for (const id of JOB_IDS) if (jobOpen(id) && EARTH_JOBS[id].near.length) { const q = P[EARTH_JOBS[id].place]; if (Math.hypot(q.x - x, q.z - z) < 18 && !(earthProg().asked || {})[id] && earthOnce(...EARTH_JOBS[id].near)) { TALE.passT = 5; return; } }
}
// Every seven to nine minutes the quarter goes up another hand's width. Everybody stops and looks up. Nothing can be lost by waiting.
function stepTremor(dt) {
  if (TALE.trem > 0) { TALE.trem -= dt; if (TALE.trem <= 0 && dawnK() < 0.5 && !remarksBusy()) { if (earthOnce('E022', 'E023')) return; radioSay('tremor'); } }
  if (dawnK() > 0.5 || earthStep() === 'e_ticket' || TALE.running || earthJob === 'e_match' || (TALE.tremT -= dt) > 0) return; TALE.tremT = 420 + Math.random() * 120; TALE.trem = 7; CROWD.up = 7; if (typeof earthTremor === 'function') earthTremor(); else if (AUDIO.ctx) { voice('sine', 34, 26, 5, 0.5, 0, 0, 1.2); hiss(4.5, 0.12, 'lowpass', 90, 60, 0, 0, 0.8); }
}

// ---------- Voss, the last climb, thirteen minutes past ----------

const FALSE_FIFTH = () => fiveKeys() && !chapterInStory('earth'); // a save that finished before Earth existed: its fifth key never rang true
function vossOnBench() {
  const E = earthProg(), s = earthStep(); if (s !== 'e_413') { playDialogue(earthL(earthSaid('E177') ? 'E177' : 'E178')); return true; } if (E.fin) { remark(EW.E188); return true; }
  playDialogue(earthL('E179', 'E180', 'E181', 'E182', 'E183', 'E184', 'E185', 'E186', 'E187', 'E188'), () => { E.fin = 1; saveGame(); }); return true;
}
// A game saved in the middle of the drive: laying the traffic of a new world ends the old drive (lastOff), so it begins only after that, and again if it was ended.
// fin: 1 the street is leaving (the drive), 2 the climb, 3 the room, 4 the hand of the clock, 5 morning. Taken up again from a save where it stood.
function stepFinale() {
  if (typeof EJ !== 'undefined' && (EJ.bell || EJ.cage || EJ.herd)) GUIDE.idle = 0; // whoever listens for a bell is not reminded of a goal
  const E = earthProg(); if (E.fin === 1 && typeof LD !== 'undefined') { if (WHEELS.world !== R.world) return; if (TALE.running && !LD.on) TALE.running = false; } if (!E.fin || TALE.running) return; TALE.running = true; const next = n => () => { if (E.fin < n) E.fin = n; TALE.running = false; saveGame(); };
  if (E.fin === 1) { remark(EW.E189); CROWD.up = 12; finaleDrive(next(2)); } else if (E.fin === 2) rootSeen(() => startClimb(next(3))); else if (E.fin === 3) { const old = FALSE_FIFTH(); startRoom(() => { if (old) G.prog.story.flags.falseFifth = 1; else { G.prog.story.keys++; G.prog.vigor = (G.prog.vigor || 0) + 10; } E.trueFifth = chapterInStory('earth') ? 2 : 1; /* js/fifth.js */ remark(EW.E200); next(4)(); }, old); }
  else if (E.fin === 4 && remarksBusy() && (TALE.hush = (TALE.hush || 0) + 1) < 600) TALE.running = false; // "Listen." is heard to its end before the hand moves
  else if (E.fin === 4) { const go = () => { E.dawn = 1; for (let i = 0; i < 7; i++) moodAdd(i, 0.7); for (const id of JOB_IDS) if (!E.done[id]) { E.done[id] = 1; if (EARTH_JOBS[id].seam) E.seams[EARTH_JOBS[id].seam] = 1; } E.hung = 1; earthMoodFill(); earthLampsLit(); CROWD.world = null; const s = shipPos(), p = G.player; p.x = s.x + 5.5 * PX; p.y = s.y + 4.5 * PX; R.cam.ready = false; next(5)(); chapterMark('e_413'); }; if (typeof earthHand === 'function') earthHand(go); else { remark(EW.E201, EW.E202); go(); } }
}
function dawnTickets() { const E = earthProg(); if (E.said && E.said.E203) { remark(EW.E205); return true; } earthSaid('E203'); playDialogue(earthL('E203', 'E204', 'E205', 'E214', 'E215')); return true; }
// Leaving: the last thing she tells is that she has always known.
function earthLeaves() {
  if (earthStep() !== 'e_dawn') return false; const later = !chapterInStory('earth'), go = () => { E.said.E203 = 1; playDialogue(earthL('E206', 'E207'), () => { E.done.e_dawn = 1; if (later) stonesOnceMore(); /* js/fifth.js */ else { completeStep(); travelTo('pyra'); } }); }, E = earthProg(); E.said = E.said || {}; if (E.said.E203) go(); else playDialogue(earthL('E203', 'E204', 'E205', 'E214', 'E215'), go); return true;
}

// ---------- To Earth and back ----------
// The Gate stands open a hand's width: no flight with a hub and an enemy, only through. Between the two worlds: the black of the flight, stars, the hum of the ship (js/earthload.js).
function earthPassage(to) {
  G.warping = true; const land = () => readyLand(to, () => { loadPlanet(to); if (to === 'earth') earthWakeFilm(); R.cam.ready = false; readyThen(() => { G.warping = false; startMusic(); saveGame(); const on = () => { storyOnArrive(to); if (to === 'earth') earthArrived(); saveGame(); }; if (to === 'earth' && typeof earthArrive === 'function') earthArrive(on); else { cloudWhite(0, 1.2); arrivalShot(on); earthVeilSoon(); } }); }); /* js/ready.js: behind the cover, and over that the veil */
  if (!G.prog.unlocked.includes('earth')) G.prog.unlocked.push('earth'); if (to === 'earth') G.prog.story.flags.vossGone = true; /* he went through the gap first */ const go = () => { if (!earthWaits(to, go)) land(); }; if (to === 'earth') earthFetch(); cloudWhite(1); hideScreen('hud'); /* the old goal and the key at the ship's door belong to the world behind; the next film brings it back */ earthWaitShow(true, to !== 'earth'); earthHum(true); setTimeout(go, 900);
}
function earthArrived() { if (stepIs('to_earth')) completeStep(); }

OWN_STEPS.to_earth = { at: () => { const s = shipPos(); return { x: s.x, y: s.y, label: 'The Lumen' }; }, hint: () => `Walk to the Lumen and press ${K('e')}`, skip() { travelTo('earth'); } };
// Why one is here. Voss and ARIA said it on Pyra; in the town nobody speaks of a key before the bench on the bridge, three quarters of an hour later.
const fifthHere = () => { const k = `${FALSE_FIFTH() ? 'true ' : ''}fifth Star Key`; return jobsDone() < 3 ? `The ${k} is somewhere in this town.` : `Somebody in this town has the ${k}.`; }; // after the third job one knows its people: ARIA threw it "to somebody who looks after things"
const ringWord = () => { const w = !TALE.ring ? '' : earthJob === 'e_cattle' ? (EJ.herd && EJ.herd.fetch ? 'the cows' : 'the garden') : earthJob === 'e_bus' && JW.bus ? (JW.bus.phase === 'home' ? 'its stop' : JW.bus.meet ? 'where it comes past next' : 'the bus') : !earthJob && earthStep() === 'e_413' ? 'the old bridge' : !earthJob && earthStep() === 'e_dawn' ? 'the Lumen' : ''; return w && ` The ring on the small map is ${w}.`; };
const offRoof = () => { const g = !earthJob && goalPlace(), f = g && wayFoot(g.x, g.z); return f && f.by === 'Down the stairs.' ? 'First down the stairs, off this roof.' : ''; };
const busWord = () => { const B = earthJob === 'e_bus' && typeof JW !== 'undefined' && JW.bus, M = B && busMeet(); return !M ? '' : Math.hypot(M.x - G.player.x / PX, M.z - G.player.y / PX) < 9 ? 'It comes past here, and it brakes for whoever stands in the road.' : `It goes round and round. ${K('r')} shows where it comes past next.`; };
const lampHint = () => CW.words || offRoof() || (earthJob === 'e_lines' && TL.lost ? 'Come in among the first three, and you have kept up.' : earthJob ? (busWord() || EARTH_JOBS[earthJob].card) + ringWord() : TALE.edge ? 'The dot at the edge of the small map is the nearest lamp.' : `${fifthHere()} Where a lamp still burns, somebody is still trying.`), jobNow = () => (!earthJob ? '' : earthJob === 'e_bus' && JW.bus && JW.bus.phase === 'home' ? 'Bring the bus back to its stop' : earthJob === 'e_lines' && TL.on && TL.prog > TL.P.length * 0.9 ? (TL.prog < TL.P.length * 1.95 ? 'The second time round' : 'The last time round') : EARTH_JOBS[earthJob].now);
const drove = () => !!G.kart || (earthProg().taken || []).length > 0;
OWN_STEPS.e_ticket = { at: () => null, step() {}, now: () => (drove() ? 'See what is left of the town' : ''), hint: () => CW.words || (drove() ? `${fifthHere()} Drive, or walk. The lamps will find you.` : `Stand beside a car and press ${K('e')}. Nobody here has locked one in a long time.`), skip() { const E = earthProg(); E.tickets = E.tickets || 1; chapterMark('e_ticket'); } };
OWN_STEPS.e_lamps = { at: () => null, step() {}, now: jobNow, hint: lampHint, skip() { if (earthJob) { const id = earthJob, j = jobs[id]; TALE.mock = null; if (j.skip) j.skip(); if (!earthProg().done[id]) jobDone(id); } else { const id = JOB_IDS.find(q => jobOpen(q)); if (id) jobDone(id); } } };
OWN_STEPS.e_under = { at: () => null, step() {}, now: jobNow, hint: () => CW.words || offRoof() || (earthJob ? lampHint() : `She sits where the road stops. ${K('n')} opens the map.`), skip() { const j = jobs.e_search; if (earthJob === 'e_search' && j.skip) j.skip(); if (!earthProg().done.e_search) jobDone('e_search'); } };
OWN_STEPS.e_413 = { at: () => null, step() {}, now: () => { const f = earthProg().fin | 0; return f > 3 ? 'Listen' : f ? 'Get to where the hanging quarter is tied down' : ''; }, hint: () => CW.words || ((earthProg().fin | 0) > 3 ? '' : earthProg().fin ? 'Follow the lights they hold up.' : 'Down by the river.' + ringWord()), skip() { const E = earthProg(); if (!E.fin) E.fin = 1; else if (TALE.running && typeof LD !== 'undefined' && LD.on) { const q = earthPlaces().root, p = G.player; if (G.kart) exitKart('time'); p.x = q.x * PX; p.y = q.z * PX; lastEnd(); } } };
OWN_STEPS.e_dawn = { at: () => null, step() {}, hint: () => CW.stuck || 'She stands where you left her, by the taxi rank.' + ringWord(), skip() { earthLeaves(); } };
// The star map at the Lumen lets everybody leave in the middle of the chapter. On another world the way leads to the ship (questTarget), so the small line says the same; the town is asked nothing: after a new page its land is not even loaded, and every picture stumbled over that.
for (const id of EARTH_STEPS) { const o = OWN_STEPS[id], hint = o.hint, now = o.now; o.hint = () => (G.planet.id === 'earth' ? hint() : OWN_STEPS.to_earth.hint()); if (now) o.now = () => (G.planet.id === 'earth' ? now() : ''); }
Object.assign(jobs.e_search, { left: 'The candles you lit stay lit.', begin() { startUnder(r => { if (earthJob !== 'e_search') return; if (r && r.left) { jobDrop(); return; } jobDone('e_search'); remark(EW.E176); }); }, reach: 1e9 });

// After Voss: he never had the fifth key (the lines are in js/earthwords.js).
{ const v = MAIN_QUEST[STEP_AT.voss]; v.done.splice(3, 1, EW.E003, EW.E004); /* in place of "Four, bring them to the pedestals": the last two shots of vossHand, js/walk.js */ }
// A game that ended before Earth existed. At the empty pedestal, or when the ship is boarded, she says so once.
function lastThing() { const g = G.prog; if (!storyOver() || !chapterNext('earth') || g.earth && g.earth.said && g.earth.said.E208) return false; if (!g.unlocked.includes('earth')) g.unlocked.push('earth'); earthSaid('E208'); saveGame(); return true; }
{ const m = mapStops, p = stopPos; mapStops = () => { const L = m(); return G.prog && G.prog.unlocked.includes('earth') ? [...L, PLANET_BY_ID.earth] : L; }; stopPos = pl => (pl.id === 'earth' ? { x: 836, y: 108 } : p(pl)); } // outside the circle

// ---------- The Captain's list ----------
{ const go = (step, set, film) => captainGo({ step: STEP_AT[step], planet: 'earth', set, film }), E = (tab, name, f) => R10_EXTRAS.push({ tab, name, go: f }), at = id => () => { const q = earthPlaces()[EARTH_JOBS[id].place]; captainAt(q.x, q.z, 4); }, five = g => { g.earth = g.earth || {}; g.earth.done = Object.assign(g.earth.done || {}, { e_plates: 1, e_bus: 1, e_match: 1, e_cattle: 1, e_bell: 1 }); };
  for (const [id, name] of [['e_plates', 'forty-one plates'], ['e_bus', 'the last bus'], ['e_lines', 'the race of the luggage'], ['e_match', 'one minute left to play'], ['e_jump', 'over the crack'], ['e_forms', 'form 4-12'], ['e_cattle', 'the cattle go home'], ['e_bell', 'the hundred and eighth stroke']]) E('extras', 'Earth: ' + name, () => go('e_lamps', null, at(id)));
  E('extras', 'Earth: under the street', () => go('e_under', five, at('e_search'))); E('extras', 'Earth: in the Customs House, by night', () => go('e_lamps', g => { g.earth = g.earth || {}; g.earth.rowed = 1; }, () => { at('e_forms')(); jobStart('e_forms'); }));
  E('films', 'Earth: the quarter goes up another hand', () => go('e_lamps', null, () => { const q = earthPlaces().market; captainAt(q.x, q.z, 4); TALE.tremT = 4; }));
  E('films', 'Earth: the last climb', () => go('e_413', g => { five(g); g.earth.fin = 2; })); E('films', 'Earth: the room', () => go('e_413', g => { five(g); g.earth.fin = 3; })); E('films', 'Earth: thirteen minutes past four', () => go('e_413', g => { five(g); g.earth.fin = 4; })); E('extras', 'Earth: the morning after', () => go('e_dawn')); }

// ---------- Pictures ----------

// In a talk the rules hand out no time (R.dt is 0) and nobody else moves the crowd. With js/live.js the clock of the talk is the game's, without it mine.
function viewEarthTale(dt) { const l = liveDt(dt), own = typeof LIVE === 'undefined', step = own ? dt : R.dt || 0; viewEarthJobs(step); const talk = !!G.dialogue && l > 0 && !(R.dt > 0); if (talk) { if (own) TALKCLOCK.x += l; stepCrowd(l); } if (talk || BENCHED.k || own && TALKCLOCK.x && onEarth()) heroHears(l, own); viewCrowd(l); viewFolk(); viewDawn(l); (typeof earthLampView === 'function' ? earthLampView : plainLamps)(dt); }
// The morning: she tears up what she wrote, one after the other, and on the bench by the river lies an apple core, set down neatly.
const TEAR = { w: null, k: 0, n: 0, bits: [] };
function viewDawn(dt) {
  if (dawnK() < 0.5) return; if (TEAR.w !== R.world) { TEAR.w = R.world; TEAR.n = 0; TEAR.bits = []; const b = earthPlaces().bench, a = Math.PI / 2 + 1.6 - Math.PI / 2, core = new THREE.Group(); mesh(new THREE.LatheGeometry([[0, 0], [0.018, 0.003], [0.022, 0.012], [0.009, 0.026], [0.008, 0.04], [0.02, 0.056], [0.012, 0.064], [0, 0.062]].map(q => new THREE.Vector2(...q)), 10), mat('#cbb27a', { rough: 0.7 }), 0, 0, 0, core); mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.022, 4), mat('#3a2a1c', { rough: 0.9 }), 0.002, 0.07, 0, core).rotation.z = 0.3; { const q = benchSeat(1, 0.09); core.position.set(q.x, 0.47, q.z); } R.world.add(core); seatFor('voss', { x: b.x, z: b.z, a: 1.6 });
    TEAR.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.036), new THREE.MeshStandardMaterial({ color: '#efe8d6', roughness: 0.9, side: THREE.DoubleSide }), 70); TEAR.m.frustumCulled = false; TEAR.m.count = 0; R.world.add(TEAR.m); TEAR.pack = mesh(box(0.11, 0.16, 0.012), mat('#efe8d6', { rough: 0.9 }), 0, 0, 0, R.world); TEAR.pack.visible = false; }
  const L = TEAR.bits; if (!L.length && !TEAR.m.count) return; L.forEach(b => { if (b.y > 0.02) { b.t += dt; b.y -= dt * (0.55 + 0.25 * Math.sin(b.t * 5 + b.s)); b.x += dt * 0.35 * Math.sin(b.t * 3.1 + b.s); b.z += dt * 0.35 * Math.cos(b.t * 2.6 + b.s); } else { b.y = 0.02; b.flat = 1; } }); L.forEach((b, i) => { cvQ.setFromEuler(cvE.set(b.flat ? -Math.PI / 2 : b.t * 4 + b.s, b.s * 3, b.flat ? 0 : b.t * 3)); TEAR.m.setMatrixAt(i, cvM.compose(cvP.set(b.x, b.y, b.z), cvQ, cvS.setScalar(1))); }); TEAR.m.count = L.length; TEAR.m.instanceMatrix.needsUpdate = true;
}
EARTH_FOLK.colette.npc.pose = (m, dt) => { dt = liveDt(dt); // while she speaks of them, her hands do it
  if (m.userData.named) { // her pad: one after the other torn off, and let go
    namedPose(m, dt); const p = NAMED.colette.p, l = G.dialogue && G.dialogue.lines && G.dialogue.lines[G.dialogue.i]; if (TEAR.pack) TEAR.pack.visible = false; if (dawnK() < 0.5 || !l || l[1] !== EW.E204[1] || TEAR.w !== R.world) return true;
    const was = TEAR.k; TEAR.k += dt; if (was < 1.7 && TEAR.k >= 1.7) { p.root.updateMatrixWorld(true); p.bones.hand_r.getWorldPosition(cvT); for (let i = 0; i < 5; i++) { if (TEAR.bits.length >= 70) TEAR.bits.shift(); TEAR.bits.push({ x: cvT.x + (Math.random() - 0.5) * 0.12, y: cvT.y, z: cvT.z + (Math.random() - 0.5) * 0.12, t: 0, s: Math.random() * 6 }); } if (AUDIO.ctx) hiss(0.22, 0.16, 'highpass', 2600, 4200, 0, 0, 1); } if (TEAR.k > 2.3) { TEAR.k = 0; p.now = ''; p.play('ticket', 0.3); } return true;
  }
  const d = G.dialogue, l = d && d.lines && d.lines[d.i]; if (dawnK() < 0.5 || !l || ![EW.E203, EW.E204, EW.E205].some(q => q[1] === l[1]) || !m.userData.elbows || !TEAR.pack) { if (TEAR.pack) TEAR.pack.visible = false; return false; }
  animatePerson(m, 0, G.time, { speed: 0, idle: 'Idle_Loop' }); const n = Math.max(1, Math.min(14, earthProg().tickets || 1)), was = TEAR.k; TEAR.k = (TEAR.k + dt / 1.15) % 1; const open = TEAR.n < n ? clamp((TEAR.k - 0.35) * 3.2, 0, 1) : 0; m.updateMatrixWorld(true); for (const i of [0, 1]) { const s = i ? 1 : -1; cvT.set(s * (0.045 + open * 0.13), 1.16 + open * 0.05 * s, 0.34).applyMatrix4(m.matrixWorld); aimArm(m, i, cvT, 1); }
  if (was < 0.5 && TEAR.k >= 0.5 && TEAR.n < n) { TEAR.n++; cvT.set(0, 1.16, 0.36).applyMatrix4(m.matrixWorld); for (let i = 0; i < 5; i++) { if (TEAR.bits.length >= 70) TEAR.bits.shift(); TEAR.bits.push({ x: cvT.x + (Math.random() - 0.5) * 0.2, y: cvT.y, z: cvT.z + (Math.random() - 0.5) * 0.2, t: 0, s: Math.random() * 6 }); } if (AUDIO.ctx) hiss(0.22, 0.16, 'highpass', 2600, 4200, 0, 0, 1); }
  TEAR.pack.visible = TEAR.n < n; cvT.set(-0.05 - open * 0.13, 1.2, 0.36).applyMatrix4(m.matrixWorld); TEAR.pack.position.copy(cvT); TEAR.pack.rotation.set(-0.5, m.rotation.y, 0); lookTowards(m, G.player.x / PX, 1.6, G.player.y / PX, TEAR.k > 0.7 ? 0.7 : 0.2, dt); return true;
};
// A lamp over whoever needs you, until Streets has the real ones: a post, a warm pool, light in the rain.
function plainLamps() {
  if (TALE.lampW !== R.world) { TALE.lampW = R.world; TALE.lamps = new Map(); } const S = EARTH.jobLamps || {}, M = TALE.lamps;
  for (const k in S) if (!M.has(k)) { const g = new THREE.Group(); mesh(cyl(0.05, 0.07, 3.6, 8), mat('#20242a', { rough: 0.6 }), 0, 1.8, 0, g); mesh(sphere(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd8a0' }), 0, 3.62, 0, g); glow('#ffb060', 3.4, 0, 3.6, 0, g, 0.55); g.position.set(S[k].x - 0.9, 0, S[k].z - 0.7); R.world.add(g); M.set(k, g); }
  for (const [k, g] of M) if (!S[k]) { R.world.remove(g); M.delete(k); }
}
