// EARTH, people of the town whose place changes with the holes (js/earthhome.js).
// Six of them have a name. They wait at the football court under its white mast, at the bus shelter, before the station, at the edge of the market square; each closed hole may move one of them to another place.
// Nobody counts on the screen: after each job there are fewer people at the court. Lines: js/earthyear.js. Load after js/earthhome.js, js/hangout.js and js/today.js.
//   STRANDED.folk[id]   { look, where(): the name of a place, places: { name: () => { x, z, a } }, does, lines }: at: where they are now. A place changes only when nobody sees it.
//   WAITERS             the others, at the court and on the forecourt: people of the crowd, each with the part of the town they wait for
const STRANDED = { world: null, folk: {}, later: [], wait: [], said: 0, tick: 0, ticket: false, bench: null, T: 0 };
const strandSpot = (key, x, z, a) => openSpot('st_' + key, x, z, a), courtSpot = (key, u, v, a) => strandSpot(key, ...cageFrom(u, v), a);
// In front of a bus shelter (EARTH_SHELTERS), wherever the town puts it: the one nearest to x, z within 25 m. f metres before its middle, s along it. t: turned to the light. Nobody stands in a car's way: a car waits behind whoever does, and the whole square behind the car.
function shelterSpot(x, z, f, s, t = 0) { const near = q => Math.hypot(q[0] - x, q[1] - z), q = EARTH_SHELTERS.slice().sort((a, b) => near(a) - near(b))[0]; return q && near(q) < 25 ? { x: q[0] + Math.sin(q[2]) * f + Math.cos(q[2]) * s, z: q[1] + Math.cos(q[2]) * f - Math.sin(q[2]) * s, a: q[2] + t } : null; }
const strandHome = id => { const q = typeof EHOME === 'undefined' ? null : EHOME.parts.find(p => p.id === id); return !!q && q.done; };
const strandNow = () => !!G.planet && G.planet.id === 'earth' && dawnK() < 0.5 && !(earthProg().fin > 0);
const strandMet = () => { const E = earthProg(); return E.met || (E.met = {}); }; // who has been spoken to: kept in the save, may be missing

// ---------- The bench at the court ----------
// A bench against the wall, in the light of the mast; two sit on it, the gilder and the student.
const BENCH_A = -0.727, BENCH_U = -1.2;
function courtBench() { // as near to the wall as it stands freely
  const B = STRANDED.bench; if (B && B.w === R.world) return B; let v = -10.9; while (v < -8.4) { const [x, z] = cageFrom(BENCH_U, v); if (landD(x, z) < -0.62) break; v += 0.1; } const [x, z] = cageFrom(BENCH_U, v); STRANDED.bench = { w: R.world, x, z, a: BENCH_A, put: false }; return STRANDED.bench;
}
const courtSeat = side => { const b = courtBench(); return { x: b.x + Math.cos(b.a) * 0.42 * side, z: b.z - Math.sin(b.a) * 0.42 * side, a: b.a }; };

// ---------- Who ----------
const STRAND_WORDS = { corner: 'the corner by the station', e_lines: 'the station', e_bus: 'the market square', e_plates: 'the kiln road', e_match: 'the street under the court', e_jump: 'the raised bridge', e_forms: 'the quay', e_cattle: 'the old bridge', e_bell: 'the lane of the bell', e_search: 'the street by the great hole' };
STRANDED.folk = {
  awa: { does: 'phone', lines: ['R002', 'R003', 'R006'], more: { market: ['R004', 'R005'], kitchen: ['R031'] }, // three places, one after the other
    where: () => (!strandMet().awa || !strandHome('corner') ? 'shelter' : strandHome('e_bus') ? 'kitchen' : 'market'),
    places: { shelter: () => shelterSpot(557.6, 400.4, 0.7, -0.3), market: () => strandSpot('awa_m', 427, 407.6, -0.1), kitchen: () => strandSpot('awa_k', 451.2, 565.8, -1.7) },
    look: { figure: 'woman', face: 'b', skin: '#4a2f20', hair: 'braids', hairColor: '#14100d', suit: 'puffer', outfit: '#6b6660', second: '#3a4048', pants: '#5a625d', headgear: 'none', shoes: 'sneakers', shoeColor: '#b9b4a6', with: ['tote', 'unbelted'], trim: '#8d8371', temper: 'tired', mark: false } },
  yanis: { does: 'pace', lines: ['R007', 'R008'], passing: 1,
    where: () => (strandHome('e_bus') ? 'bakery' : 'edge'), places: { edge: () => strandSpot('yanis_e', 414.4, 407.6, 0.05), // on the pavement at the market's edge
      bakery: () => { const b = homeBaker(); return b ? { x: b.x, z: b.z, a: b.a - 1.25 } : strandSpot('bakery', 389, 461, 0.05); } },
    look: { figure: 'man', face: 'e', body: 'slim', skin: '#ab7853', hair: 'curly', hairColor: '#17130f', suit: 'track', outfit: '#3f5568', pants: '#b9b0a0', headgear: 'cap', headgearColor: '#2f3136', shoes: 'sneakers', shoeColor: '#6d3a33', with: ['unbelted'], temper: 'plain' } },
  bakary: { does: 'wait', lines: ['R014', 'R015'], passing: 1, // the relief driver
    where: () => (strandHome('e_bus') ? 'beside' : 'stop'), places: { stop: () => strandSpot('bakary', 445.7, 459.4, -1.1), beside: () => strandSpot('bakary_b', 439.2, 464.1, -0.6) },
    look: { figure: 'man', face: 'b', body: 'strong', skin: '#4f3222', hair: 'crop', hairColor: '#55504a', beard: 'short', suit: 'jacket', outfit: '#2b3443', pants: '#23262c', headgear: 'none', shoes: 'boots', with: ['unbelted', 'glasses'], temper: 'plain', old: true } },
  lurdes: { does: 'sit', lines: ['R011'], passing: 1, // forty years a gilder of plates
    where: () => 'court', places: { court: () => courtSeat(-1) },
    look: { figure: 'woman', face: 'a', skin: '#a87a57', hair: 'bun', hairColor: '#a39d93', suit: 'puffer', outfit: '#5f4650', second: '#33363c', pants: '#3a3833', headgear: 'none', shoes: 'sneakers', shoeColor: '#b9b4a6', with: ['unbelted', 'glasses'], temper: 'grumpy', old: true, mark: false } },
  kim: { does: 'tablet', lines: ['R009', 'R010'], passing: 1, // a student, an examination at eight
    where: () => 'court', places: { court: () => courtSeat(1) },
    look: { figure: 'woman', face: 'c', body: 'slim', skin: '#a97951', hair: 'bob', hairColor: '#15110e', suit: 'hoodie', outfit: '#7a6238', pants: '#343d4c', headgear: 'none', shoes: 'sneakers', shoeColor: '#4b6672', with: ['phones', 'unbelted'], trim: '#33404c', temper: 'reading' } },
  olivier: { does: 'phone', lines: ['R071'], passing: 1, street: true, // a barrister with a train at five
    where: () => 'station', places: { station: () => strandSpot('olivier_s', 566.4, 378.6, 2.9) }, // before the doors: in there his train is on the wrong board
    look: { figure: 'man', face: 'c', skin: '#5a3825', hair: 'crop', hairColor: '#14100d', beard: 'short', suit: 'coat', outfit: '#4b4a50', pants: '#2b2e35', headgear: 'none', shoes: 'sneakers', shoeColor: '#34373c', with: ['tote'], trim: '#2a211b', temper: 'cold' } },
};
// The others: people of the crowd who stand about, each with the part of the town they wait for; when it is there again they are gone. At the court (u, v: along and across it), and on the forecourt, where they are the first whom one sees.
const WAITERS = [
  { u: 5.6, v: -8.5, a: -1.2, lk: 11, way: 1, part: 'e_lines', hands: 'pocket' }, { u: 5.0, v: -9.6, a: 0.7, lk: 15, way: 1, part: 'e_lines', hands: '' },
  { u: -9.2, v: -8.7, a: 0.5, lk: 20, way: 0, part: 'e_bus', hands: 'phone' },
  // few: not on the weak levels, which have a body with a face for six at a time: and somebody who walks past wants one, too: better five people than eight of whom three have none.
  // Where one lands (the player stands at 557.5, 390.8 and looks to the doors). In the open square, out of the way of the cars: they stopped because something came down out of the clouds, and they look at whoever got out.
  { x: 553.6, z: 388.1, a: 1.45, lk: 8, way: 1, part: 'e_lines', hands: '', pair: 23 }, { x: 554.4, z: 387.2, a: 0.10, lk: 23, way: 1, part: 'e_lines', hands: '', pair: 8 }, // two who have just met, close by: they talk about you (pair: the look of the other one)
  { x: 561.3, z: 388.0, a: -0.65, lk: 20, way: 1, part: 'e_lines', hands: '' }, { x: 565.4, z: 385.2, a: -0.90, lk: 3, way: 1, part: 'e_lines', hands: 'pocket' },
  // Two far off by the doors, simple shapes (far): so that most of the people in the first picture are of this year.
  { x: 568.2, z: 376.4, a: -0.60, lk: 5, way: 1, part: 'e_lines', hands: '', far: 1 }, { x: 573.6, z: 379.4, a: -0.90, lk: 11, way: 0, part: 'e_lines', hands: '', far: 1 },
  // And three who have looked long enough: when Colette has done with you they walk on over the square, past you, each a little later (goes: where to; after: seconds).
  { x: 558.9, z: 380.9, a: -0.05, lk: 9, way: 0, part: 'e_lines', hands: '', goes: [560.9, 402], after: 0 }, { x: 562.4, z: 382.6, a: -0.4, lk: 16, way: 0, part: 'e_lines', hands: '', goes: [576.5, 402], after: 0.9, few: 1 }, { x: 569.4, z: 382.8, a: -0.95, lk: 4, way: 0, part: 'e_lines', hands: '', goes: [581.5, 402], after: 3.2, few: 1 },
];

// ---------- Where they are ----------
function strandPut(f, now) { // a place changes when neither the old nor the new one is seen
  const k = f.where(); if (f.pos && f.key === k) return; if (f.pos && !now) { const far = q => Math.hypot(q.x - CROWD.hx, q.z - CROWD.hz), hid = q => far(q) > 95 || far(q) > 26 && crowdHidden(q.x, q.z); if (!hid(f.pos)) return; const q = f.places[k](); if (!hid(q)) return; }
  f.key = k; f.pos = f.places[k](); f.walk = 0; f.k0 = 0;
}
for (const id in STRANDED.folk) {
  const f = STRANDED.folk[id]; f.id = id; f.at = () => (f.pos ? f.stand || f.pos : f.places[f.where()]());
  f.npc = { id, zone: 'earth_city', dx: 0, dy: 0, lazy: true, at: f.at, sits: /sit|tablet/.test(f.does), when: () => strandNow() && !!f.pos, model: { figure: f.look.figure, scale: 1 }, make: () => strandModel(f), pose: (m, dt) => strandPose(f, m, dt) };
  if (f.street) continue; NPCS.push(f.npc); NPC_BY_ID[id] = f.npc; CHAPTER_TALK[id] = () => (strandNow() ? (id === 'awa' ? awaTalks() : strandTalks(f)) : false);
}
CROWD.fixed.push(() => { const L = []; if (strandNow()) for (const id in STRANDED.folk) { const f = STRANDED.folk[id], q = f.pos && f.at(); if (q) L.push({ x: q.x, z: q.z, vx: 0, vz: 0, id }); } return L; });
const strandAv = f => Object.assign(defaultAvatar(), { mark: false }, f.look);
function strandModel(f) { const m = makeHeroModel(strandAv(f)), s = folkMeshOf(m), l = s && LODS.find(q => q.m === s); if (l) l.at = 5; f.mesh = s; return m; }

// ---------- What they say ----------
function strandTalks(f) {
  const E = earthProg(), S = E.said || (E.said = {}), L = f.lines.filter(id => !S[id]); if (L.length) { L.forEach(id => (S[id] = 1)); playDialogue(earthL(...L)); return true; } const i = f.n = (f.n ?? -1) + 1; remark(EW[f.lines[i % f.lines.length]]); return true;
}
function awaTalks() { // the line changes with the holes that are closed
  const M = strandMet(), S = earthProg().said || (earthProg().said = {}); if (!M.awa) { M.awa = 1; for (const id of STRANDED.folk.awa.lines) S[id] = 1; playDialogue(earthL(...STRANDED.folk.awa.lines), () => saveGame()); return true; }
  const K = (STRANDED.folk.awa.more[STRANDED.folk.awa.key] || []).filter(id => !S[id]); if (K.length) { K.forEach(id => (S[id] = 1)); playDialogue(earthL(...K), () => saveGame()); return true; }
  const all = EHOME.parts.filter(q => q.done).map(q => STRAND_WORDS[q.id]).filter(Boolean), L = all.slice(-3); if (!L.length) { remark(EW[strandLamp() ? 'R074' : 'R002']); return true; }
  if (!strandHome('e_lines') && !earthJob && earthSaid('R075')) { playDialogue(earthL('R075')); return true; } if (earthSaid('R019')) remark(EW.R019);
  toast(`Her telephone finds ${L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]}${all.length > 3 ? ', and more' : ''}.`, '#c9d8e8', 5200, true); STRANDED.folk.awa.show = 3; return true;
}
const strandLamp = () => EHOME.parts[0] && !EHOME.parts[0].done && !EHOME.run; // it still flickers over her
const strandLater = (t, near, ...ids) => STRANDED.later.push({ at: G.time + t, till: G.time + t + 45, near, ids });
{ const was = colettesTicket; colettesTicket = function () { was(); STRANDED.ticket = true; STRANDED.goT = 0; }; }
{ const was = CHAPTER_TALK.marius; CHAPTER_TALK.marius = () => (strandNow() && strandHome('e_lines') && !earthJob && earthSaid('R025') ? (remark(EW.R025), true) : was()); }
const strandNews = (id, keep = 400) => { if (RADIO.said[id] === undefined && !RADIO.news.some(q => q.id === id)) { RADIO.news.push({ id, till: G.time + keep }); if (RADIO.news.length > 3) RADIO.news.shift(); } }; // it waits for the next time you sit in a car
EHOME.on.push((what, q) => {
  if (what === 'phones') { // once: the telephones sound, and everybody of today looks at theirs
    for (const w of CROWD.list) if (w.now && Math.hypot(w.x - q.x, w.z - q.z) < (q.id === 'corner' ? 30 : 250) && homeAt(w.x, w.z)) { w.buzz = G.time + (w.id * 0.618 % 1) * 1.3; w.buzzTill = w.buzz + 4 + (w.id * 0.377 % 1) * 5; }
    const A = STRANDED.folk.awa; A.show = 6; if (A.pos && Math.hypot(A.pos.x - CROWD.hx, A.pos.z - CROWD.hz) < 45 && !(earthProg().said || {}).R019) strandLater(0.8, null, 'R019'); if (q.id === 'corner') strandLater(16, 'awa', 'R075'); else strandLater(3.5, null, 'R020');
  }
  if (what === 'end' && q.id !== 'corner') { const n = EHOME.parts.filter(p => p.done).length; if (n > 2) strandNews('R036'); if (q.id === 'e_bus') { strandNews('R035'); strandNews('R037'); } }
});
// What anybody in the street says: who stands in a street that has been mended, who stands near the edge of a hole, everybody else of today; and whoever wears a hat and looks at a road with a bicycle on it.
Object.assign(EARTH_POOLS, YEAR_POOLS);
const strandMended = (x, z) => { const n = homePart(x, z); return n > 1 && n < HOME_OURS && homeNo(n).done; };
function strandPool(w, x, z) { if (!w.now) return !homeAt(x, z) ? null : EARTH_SHELTERS.some(q => Math.hypot(q[0] - x, q[1] - z) < 9) ? 'hatscreen' : 'hat'; if (strandMended(x, z)) return 'home'; return homeHole(x, z).d < 40 ? 'stranded' : 'night'; }
{ const was = say; say = function (pool, at) {
  if (pool === 'street' && at && at.who && dawnK() < 0.5 && !quietAt(at.x, at.z)) { const p = strandPool(at.who, at.x, at.z); if (p && Math.random() < (p === 'night' ? 0.25 : 0.7)) { const r = was(p, at); if (r) return r; } }
  return was(pool, at); }; }

// ---------- Every picture ----------
function stepStranded(dt) {
  const S = STRANDED, F = S.folk; if (S.world !== R.world) { S.world = R.world; S.wait = []; S.later = []; S.ticket = false; S.goT = -1; S.went = {}; for (const id in F) Object.assign(F[id], { pos: null, stand: null, show: 0, t: 0 }); }
  if (!strandNow() || !EARTH.places || !G.running || !EHOME.parts.length) { if (S.wait.length) { crowdDrop(w => S.wait.includes(w)); S.wait = []; } return; }
  if (!courtBench().put && typeof earthThingList === 'function') { const b = courtBench(), L = earthThingList(); b.put = true; if (!L.some(o => o.who === 'court')) { L.push(Object.assign(earthThing('bench', b.x, hillAt(b.x, b.z), b.z, b.a), { who: 'court' })); ETG.at = [-999, -999]; } }
  for (const id in F) strandPut(F[id]); stepWaiters(dt); if (G.cine || G.dialogue || G.warping || G.flight) return;
  const hx = CROWD.hx, hz = CROWD.hz, foot = !G.kart, busy = remarksBusy(), said = earthProg().said || {}, dA = Math.hypot(F.awa.pos.x - hx, F.awa.pos.z - hz);
  if (S.ticket && !busy) { S.ticket = false; if (F.awa.key === 'shelter' && dA < 45) earthOnce('R001'); return; }
  const q = S.later[0]; if (q && G.time > q.at && !busy) { S.later.shift(); if (G.time < q.till && (!q.near || Math.hypot(F[q.near].pos.x - hx, F[q.near].pos.z - hz) < 16)) { earthOnce(...q.ids); if (q.ids[0] === 'R075') F.awa.point = [545, 350, 6]; } return; }
  if (busy) { S.said = G.time; return; } if (G.time - S.said < 2.5) return;
  if (foot && strandLamp() && dA < 12 && !said.R074) { earthOnce('R074'); return; }
  if (!said.R020 && !EHOME.run && !S.later.length && strandMended(hx, hz)) { earthOnce('R020'); return; }
  if (foot && !earthJob && !said.R076 && (!strandLamp() || Math.hypot(hx - 560, hz - 403) > 60) && !EHOME.run && !S.later.length) { const d = homeHole(hx, hz).d; if (d > -4 && d < 9) { S.edge = (S.edge || 0) + dt; if (S.edge > 0.8) earthOnce('R076'); return; } } // the first edge one comes to: somebody says what it is, before anybody else there speaks
  if (foot && !earthJob) for (const id in F) { const f = F[id]; const K = f.more ? f.more[f.key] || [] : f.passing ? f.lines : []; if (K.length && !said[K[0]] && f.key !== 'bakery' && f.key !== 'beside' && Math.hypot(f.pos.x - hx, f.pos.z - hz) < 6.5 && !(f.quiet > G.time)) { earthOnce(...(f.more ? K : [K[0]])); S.said = G.time + 5; return; } }
}
// One says something to the other and looks over to you; then the other way round.
function strandPair(w) { const o = STRANDED.wait.find(k => k.look0 === w.pair && k.pair); if (!o || w.hd > 16) return; const t = G.time / 3.2, k = t % 1, says = (Math.floor(t) & 1) === (w.pair > w.look0 ? 1 : 0); if (says ? k < 0.55 : k > 0.15 && k < 0.45) w.look = [o.x, o.z]; if (says && k < 0.7) w.talks = G.time + 0.2; }
// A car may stand on somebody's place: your own, where you got out of it the last time. Then they stand beside it, at the nearest free spot from which their way on (to) is free, too.
function besideCar(s, to) {
  const own = (x, z) => { let d = 9; for (const c of WHEELS.list) { if (Math.abs(c.x - x) > 9 || Math.abs(c.z - z) > 9 || !VEHICLES[c.k]) continue; const W = VEHICLES[c.k].road, u = Math.cos(c.h), v = Math.sin(c.h), a = Math.abs((x - c.x) * u + (z - c.z) * v) - W.len / 2, b = Math.abs((z - c.z) * u - (x - c.x) * v) - W.wid / 2; d = Math.min(d, a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)); } return d; };
  const way = (x, z) => { if (!to) return true; const l = Math.hypot(to[0] - x, to[1] - z); for (let t = 0; t < 9; t += 0.25) if (own(x + (to[0] - x) * t / l, z + (to[1] - z) * t / l) < 0.4) return false; return true; };
  if (own(s.x, s.z) > 0.5) return s; for (let r = 0.5; r < 5; r += 0.25) for (let i = 0; i < 16; i++) { const x = s.x + Math.cos(i * Math.PI / 8) * r, z = s.z + Math.sin(i * Math.PI / 8) * r; if (own(x, z) > 0.6 && landD(x, z) < -0.6 && way(x, z) && !WAITERS.some(q => q.x !== undefined && Math.hypot(q.x - s.x, q.z - s.z) > 0.3 && Math.hypot(q.x - x, q.z - z) < 1.1)) return { ...s, x, z }; } return s;
}
function stepWaiters(dt) {
  const S = STRANDED; if (S.goT >= 0 && !G.dialogue && !G.cine) S.goT += dt; S.wait = S.wait.filter(w => !w.gone && !w.off);
  if (S.cars !== WHEELS.world && WHEELS.world === R.world) { S.cars = WHEELS.world; for (const w of S.wait) { const q = WAITERS[w.wait]; if (q.x === undefined) continue; const s = besideCar({ x: w.x, z: w.z }, q.goes); w.x = s.x; w.z = s.z; } } // at a landing the cars are laid after the people
  WAITERS.forEach((q, i) => { const up = q.u !== undefined, d = Math.hypot((up ? CAGE.x : q.x) - CROWD.hx, (up ? CAGE.z : q.z) - CROWD.hz), w = S.wait.find(k => k.wait === i), home = strandHome(q.part);
    if (S.went[i]) { if (d > 150) S.went[i] = false; return; } if (w && q.goes && S.goT > q.after) { const [X, Z] = q.goes; S.went[i] = true; Object.assign(w, { mode: 'cross', calm: true, keep: false, keepA: false, wait: undefined, mid: 0, to: Math.atan2(X - w.x, Z - w.z), t: Math.hypot(X - w.x, Z - w.z) / 1.5 + 2 }); S.wait.splice(S.wait.indexOf(w), 1); return; }
    if (!w && !home && d < 135 && !(q.few && earthLite())) { const s = up ? courtSpot('w' + i, q.u, q.v, q.a) : besideCar(strandSpot('w' + i, q.x, q.z, q.a), q.goes), L = TODAY_LOOKS[q.lk], n = crowdPut({ x: s.x, z: s.z, a: s.a, um: -1, keep: true, keepA: true, chance: 0, tone: L.tone, woman: L.figure === 'woman', wait: i, look0: q.far ? undefined : q.lk, court: up ? 1 : undefined }); if (q.pair) { n.pair = q.pair; n.act2 = strandPair; } n.way = q.way; n.hands = q.hands; todayAs(n, q.lk); S.wait.push(n); }
    else if (w && (d > 150 || home && (w.hd > 60 || crowdHidden(w.x, w.z)))) crowdDrop(k => k === w); }); // their hole is closed: up and off, when nobody looks
}
function viewStranded(dt) {
  if (!HUMANS.ready || !strandNow()) return; const V = R.npcViews, F = STRANDED.folk; let built = false; STRANDED.tick++;
  for (const id in F) { const f = F[id]; if (!f.pos) continue; const d = Math.hypot(f.pos.x - CROWD.hx, f.pos.z - CROWD.hz) + (Math.abs(hillAt(f.pos.x, f.pos.z) - hillAt(CROWD.hx, CROWD.hz)) > 9 ? 40 : 0) /* the court lies on the roofs */, i = V.findIndex(v => v.npc === f.npc);
    if (i < 0 && d < 50 && !built && HANG.buildT <= 0 && STREET.pic && npcVisible(f.npc) && folkAhead(heroLook(strandAv(f)))) { built = true; HANG.buildT = 0.4; const m = strandModel(f); m.position.set(f.pos.x, 0, f.pos.z); m.rotation.y = f.pos.a; m.userData.who = id; R.world.add(m); f.m = m; f.legs = f.phone = null; V.push({ npc: f.npc, model: m }); }
    else if (i >= 0 && d > 66) { R.world.remove(V[i].model); freeMade(V[i].model); V.splice(i, 1); f.m = f.mesh = null; } }
}
{ const was = viewFolk; viewFolk = function () { was(); viewStranded(); }; }
{ const was = stepCrowd; stepCrowd = function (dt) { was(dt); stepStranded(dt); }; }

// ---------- How they stand ----------
const stP = new THREE.Vector3(), stQ = new THREE.Vector3();
function strandPose(f, m, l) {
  const dt = liveDt(l), t = talkTime() + f.id.length * 3.1, q = f.pos, u = m.userData, hx = CROWD.hx, hz = CROWD.hz, D = G.dialogue, line = D && D.lines && D.lines[D.i], mine = !!line && line[0] === f.id, x0 = f.stand ? f.stand.x : q.x, z0 = f.stand ? f.stand.z : q.z, d = Math.hypot(x0 - hx, z0 - hz), here = !!D && D.lines && D.lines.some(e => e[0] === f.id), cam = R.camera.position, far = Math.hypot(cam.x - x0, cam.z - z0);
  let a = q.a, v = 0, x = q.x, z = q.z; if (!u.base) return false; f.t = (f.t || 0) + dt; f.show = Math.max(0, (f.show || 0) - dt);
  if (f.does === 'pace' && f.key !== 'bakery') { // up and down along the edge; whoever comes near is looked at
    const stop = d < 4.2 || here, W = 3.6, s = Math.sin(q.a), c = Math.cos(q.a); f.go = damp(f.go ?? 1, stop ? 0 : 1, 6, dt); f.way = f.way || 1; f.walk = (f.walk || 0) + f.way * dt * 1.15 * f.go; if (Math.abs(f.walk) > W / 2) { f.walk = Math.sign(f.walk) * W / 2; f.way = -f.way; }
    const dx = Math.cos(q.a), dz = -Math.sin(q.a); x = q.x + dx * f.walk; z = q.z + dz * f.walk; v = 1.15 * f.go; a = stop ? Math.atan2(hx - x, hz - z) : Math.atan2(dx * f.way, dz * f.way); f.stand = f.stand || {}; Object.assign(f.stand, { x, z, a }); }
  else { f.stand = null; if (!f.npc.sits && (here || d < 3.4)) a = Math.atan2(hx - x, hz - z); }
  f.face = f.face === undefined ? a : lerpAngle(f.face, a, 1 - Math.exp(-dt * 4)); if (f.npc.sits) f.face = q.a; m.position.set(x, f.npc.sits ? SIT_UP : 0, z); m.rotation.y = f.face; if (far > 24 && (STRANDED.tick + f.id.length) % 2) return true;
  const w = f.w || (f.w = {}), talks = mine || SAID.who === f.id && G.time < SAID.till; w.x = x; w.z = z; w.a = f.face; f.k = (u.scale || 1) * u.base.size.height / 1.83; const s = Math.sin(f.face), c = Math.cos(f.face), arm = (i, e, y, g, k = 0.97) => bentArm(m, i, hangAt(f, e, y, g), i ? c : -c, i ? -s : s, k);
  if (f.npc.sits) { sitDown(m, t); m.updateMatrixWorld(true); if (f.does === 'tablet') { arm(0, -0.085, 0.77, 0.34); arm(1, 0.085, 0.77, 0.34); strandSlate(f, m); } else handsOnKnees(m); }
  else { animatePerson(m, 0, t, { speed: v, idle: talks ? 'Idle_Talking_Loop' : 'Idle_Loop' }); if (!u.elbows) return true; m.updateMatrixWorld(true); const P = f.point; if (P) { P[2] -= dt; if (P[2] <= 0) f.point = null; }
    if (P || mine && line[1] === EW.R006[1]) { const T = P || [CAGE.x, CAGE.z], b = Math.atan2(T[0] - x, T[1] - z), i = angleOff(f.face, b) > 0 ? 1 : 0; aimArm(m, i, stP.set(x + Math.sin(b) * 0.7, 1.62 * f.k, z + Math.cos(b) * 0.7), 0.96); }
    if (f.does === 'phone') { const up = f.show > 0 || !(d < 4.5 || here); f.hold = damp(f.hold ?? 1, up ? 1 : 0.35, 5, dt); arm(0, -0.06, mix(1.08, 1.27, f.hold), 0.31); hangPhone(f); } }
  lampOn(f.lampB || (f.lampB = { model: m }), x, z, false, dt, f.id); if (f.lampB.model !== m) f.lampB = null;
  const L = f.mesh && f.mesh.material.shape && f.mesh.material.shape.lamp; if (L && !D) { const k = 1 - smoothK(far, 16, 24), g = f.dark ??= mix(0.34, 0.10, clamp((new THREE.Color(f.look.skin).g - 0.03) / 0.4, 0, 1)); L.value = k < 0.01 ? 0 : (f.does === 'phone' && f.hold > 0.7 || f.does === 'tablet') ? -1 - k * g * 1.6 : -k * g; }
  if (far < 24 && u.head) { if (here || d < 5) lookTowards(m, hx, 1.62, hz, 0.8, dt); else if (f.does === 'phone' || f.does === 'tablet') { const p = hangAt(f, 0, f.does === 'phone' ? 1.27 : 0.78, 0.42); lookTowards(m, p.x, p.y, p.z, 0.75, dt); } else if (f.id === 'lurdes') lookTowards(m, CAGE.x, 1.2, CAGE.z, 0.5, dt); else lookTowards(m, x + s * 6, 1.6, z + c * 6, 0.4, dt); }
  return true;
}
function strandSlate(f, m) { // a tablet at three per cent: a slim slate with round corners between the two hands, its light on her side of it
  const u = m.userData; if (!f.slate || f.slate.parent !== m) {
    if (!STRANDED.slate) { const s = new THREE.Shape(), w = 0.128, h = 0.088, r = 0.013; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.007, bevelEnabled: false, curveSegments: 4 }), p = new THREE.PlaneGeometry(0.236, 0.156).rotateY(Math.PI).translate(0, 0, -0.0012), light = mat('#0b1014', { rough: 0.3 }).clone(); light.emissive.set('#8fb6cc'); light.emissiveIntensity = 0.55; g.userData.shared = p.userData.shared = true; STRANDED.slate = [g, mat('#4a525b', { rough: 0.55 }), p, light]; }
    const [g, back, p, light] = STRANDED.slate; f.slate = new THREE.Mesh(g, back); f.screen = new THREE.Mesh(p, light); f.slate.add(f.screen); m.add(f.slate); }
  f.screen.visible = Math.hypot(R.camera.position.x - f.pos.x, R.camera.position.z - f.pos.z) < 7; m.updateMatrixWorld(true); const k = f.k / (m.scale.x || 1), p = u.hands[0].getWorldPosition(stP), q = u.hands[1].getWorldPosition(stQ); f.slate.position.copy(m.worldToLocal(p.add(q).multiplyScalar(0.5))); f.slate.position.y += 0.05 * k; f.slate.position.z += 0.062 * k; f.slate.rotation.set(0.62, 0, 0); f.slate.scale.setScalar(k);
}
// Nobody close by is without a face (there are ten bodies of today on Balanced, six on Light). Whoever stands there for you gets their own body back from a passer-by whom nobody sees just now; and whoever comes nearer than 9 m without one gets that of somebody far away (from 9.5 m on), who is a simple shape from then on.
// Whoever waits in one place (look0: they and nobody else) may get a stranger's body that way: then one of the same sex, about as old and with nearly the same skin, if there is one. They get their own as soon as it is there and nobody looks: behind the lens, more than 25 m from it, or while the cover is closed.
const strandWrong = w => w.look0 !== undefined && !!w.body && w.body.today && w.body.lk !== w.look0, strandUnseen = w => READY.on && !READY.open || crowdBehind(w, 1) || crowdHidden(w.x, w.z, 25);
const strandUnlike = (b, w) => { const q = TODAY_LOOKS[b.lk], o = TODAY_LOOKS[w.look0 ?? w.lk]; return (q.figure === o.figure ? 0 : 20) + (!q.old === !o.old ? 0 : 6) + Math.abs(q.tone - o.tone) + (b.w && b.w.look0 !== undefined ? 10 : 0); };
function strandGive(w, b) { if (w.body) w.body.w = null; if (b.w) b.w.body = null; b.w = w; w.body = b; b.lampW = null; b.wear(w); b.bib = null; }
function strandRoom(L, B) { // there are as many bodies as this level has, and none is that of somebody who waits near you: one that nobody sees makes room, and the next to be made is theirs (todayWanted, js/today.js)
  const W = CV2.want; if (!W || B.length < W[0] + W[1] || Math.abs(G.time - (STRANDED.roomT ?? -9)) < 2 || READY.on && !READY.open) return; const F = L.filter(w => w.look0 !== undefined && w.now && !w.ownModel && (w.hd ?? 99) < 60), near = earthLite() ? 20 : 40; if (!F.some(w => w.hd < near && !B.some(b => b.today && b.lk === w.look0))) return;
  const old = B.filter(b => !b.today).length > W[0], b = B.filter(b => (b.today ? !F.some(w => w.look0 === b.lk) : old) && (!b.w || b.w.look0 === undefined && crowdHidden(b.w.x, b.w.z, 32))).sort((a, b) => (a.today ? 1 : 0) - (b.today ? 1 : 0) || (b.w ? b.w.hd : 999) - (a.w ? a.w.hd : 999))[0]; if (!b) return; // first those of the older days, when there are more than their share
  STRANDED.roomT = G.time; if (b.w) b.w.body = null; b.w = null; B.splice(B.indexOf(b), 1); R.world.remove(b.model); freeMade(b.model); TODAY.next = undefined; // chosen for this number of bodies already (todayNext), and now it is somebody else's turn
}
{ const was = crowdBodies; crowdBodies = function (L, B, most) {
  strandRoom(L, B);
  const T = B.filter(b => b.today), mine = L.filter(w => w.look0 !== undefined && w.now && !w.ownModel), bare = L.filter(w => w.now && !w.body && !w.ownModel && (w.hd ?? 99) < 12 && !crowdSimple(w)), free = b => !b.w || b.w.look0 === undefined && crowdHidden(b.w.x, b.w.z, 32);
  for (const w of mine) { if (strandWrong(w)) { const b = T.find(b => b.lk === w.look0); if (b && (free(b) || strandWrong(b.w) && strandUnseen(b.w)) && strandUnseen(w)) strandGive(w, b); } else if (!w.body && w.lk !== w.look0) todayAs(w, w.look0); } // without a body, too, they are themselves again
  for (const w of bare) if (w.look0 !== undefined) { const b = T.find(b => b.lk === w.look0 && b.w && free(b)); if (b) { b.w.body = null; b.w = null; } }
  const lend = w => { const F = T.filter(b => !b.w || b.w.hd > Math.max(9.5, w.hd + 2.5)).sort((a, b) => strandUnlike(a, w) - strandUnlike(b, w) || (b.w ? b.w.hd : 999) - (a.w ? a.w.hd : 999)); if (F[0]) strandGive(w, F[0]); return !!F[0]; };
  for (const w of bare) if (w.look0 !== undefined && w.hd < 9 && !crowdBehind(w, 1) && !T.some(b => b.lk === w.look0 && !b.w)) lend(w);
  was(L, B, most);
  for (const w of bare) if (!w.body && w.hd < 9 && !crowdBehind(w, 1) && !lend(w)) break;
}; }
// Who stands close by has a face in the first picture: these bodies are made while the cover is still closed (js/ready.js); later one in 0.15 s instead of one in half a second.
{ const was = viewCrowd; viewCrowd = function (dt, make) { // make: in the dark of the film bodies are only made for whoever asks for it (js/earthwake.js)
  const lacks = () => CV2.world === R.world && (!CV2.want || CV2.bodies.length < CV2.want[0] + CV2.want[1]) && STRANDED.wait.some(w => !w.body && w.look0 !== undefined && w.hd < 9);
  const lent = () => CV2.world === R.world && !(READY.on && !READY.open) && CROWD.list.some(w => strandWrong(w) && w.hd < 25 && !CV2.bodies.some(b => b.lk === w.look0)); // their own body is not made yet
  if (lacks()) { if (READY.on && !READY.open) { for (let i = 0; i < 4 && lacks(); i++) { CV2.buildT = CV2.pickT = -1; was(0, make); } } else CV2.buildT = Math.min(CV2.buildT, 0.15); } else if (lent()) CV2.buildT = Math.min(CV2.buildT, 0.15); was(dt, make);
}; }
