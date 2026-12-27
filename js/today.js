// EARTH, the people of today, in hoodies, tracksuits, quilted jackets and sneakers. The town is theirs; only where it has worn through (js/earthhome.js) people come out in felt hats and long coats, take a few steps and go back.
// They are walkers of the crowd like everybody (js/crowd.js) and are drawn by js/crowdview.js; this file knows who they are, how many there are in which part of the town, and what they do with their hands.
//   townToday(x, z)      how many of those who come from there live in the present, 0 to 1 (TODAY.share = (piece, x, z) => 0..1 takes its place)
//   todayDress(w)        a walker who has just come: is it somebody of today, and who
//   todayBody(b)         a body for one of them: clothes and face stay with it (one mesh, one material), the colours change with whoever gets it
// They come from everywhere and are of every age, as in any town of this size, and all of them do all things. Nobody here is a joke or a threat because of a hood or a headscarf.
const TODAY = { share: null, in: 0.3, edge: 0.75, wide: 40, reach: 75, turnT: 0 }; // how many are of today inside a worn place, and up to `wide` metres round it; elsewhere all of them. reach: from how far off one sees who walks there
// Who: six steps of skin from light to dark, and on each of them two women and two men, one hoodie, one tracksuit, one quilted jacket and one jacket, one cap and one woollen hat, one old person. So no piece belongs to anybody more than to others.
// figure, face, hair, colour of the hair; suit, headgear, what else they carry; beard, age, height; and three ways to wear it: [top, trousers, shoes, hat].
const TODAY_SKIN = ['#cf9c79', '#c7926c', '#b7835f', '#8f5e41', '#643f2a', '#40281a'], TODAY_DARK = '#17130f';
const TODAY_LOOKS = [
  // 0
  { tone: 0, figure: 'woman', face: 'f', hair: 'bob', hairColor: '#8a4f2c', suit: 'hoodie', headgear: 'none', with: ['rucksack'], mood: 'tired', body: 'normal', gait: 'calm', tall: 0.93, ways: [['#8c8576', '#343d4c', '#4b6672'], ['#4f6a5e', '#34363b', '#b9b4a6'], ['#6a5470', '#2f3440', '#34373c']] },
  { tone: 0, figure: 'man', face: 'f', hair: 'side', hairColor: '#7a5a38', suit: 'track', headgear: 'capback', mood: 'elsewhere', body: 'slim', gait: 'spring', tall: 1.03, ways: [['#5f3f46', '#2f3136', '#b9b4a6', '#33404c'], ['#47586a', '#b7ad9d', '#34373c', '#4d3037'], ['#4b5a45', '#33363b', '#4b6672', '#8a8373']] },
  { tone: 0, figure: 'woman', face: 'a', hair: 'bun', hairColor: '#9a948a', old: true, suit: 'puffer', headgear: 'none', with: ['tote'], mood: 'amused', body: 'normal', gait: 'old', tall: 0.89, ways: [['#5b6470', '#3a3833', '#b9b4a6'], ['#6a4238', '#33343a', '#716682'], ['#4e5a4c', '#2f3440', '#4b6672']] },
  { tone: 0, figure: 'man', face: 'd', hair: 'short', hairColor: '#4a372a', beard: 'short', suit: 'jacket', headgear: 'beanie', with: ['glasses'], mood: 'plain', body: 'strong', gait: 'firm', tall: 0.99, ways: [['#46566c', '#3a3833', '#5c6449', '#7a5a35'], ['#5b5545', '#2f3440', '#34373c', '#33404c'], ['#3f4a44', '#4a4238', '#b9b4a6', '#5a3f35']] },
  // 1
  { tone: 1, figure: 'man', face: 'c', hair: 'short', hairColor: TODAY_DARK, suit: 'hoodie', headgear: 'none', with: ['phones', 'rucksack'], mood: 'plain', body: 'slim', gait: 'firm', tall: 0.95, ways: [['#6f7277', '#2f3136', '#6d3a33'], ['#3f5568', '#4a463e', '#b9b4a6'], ['#7a6238', '#33363b', '#34373c']] },
  { tone: 1, figure: 'woman', face: 'c', hair: 'long', hairColor: TODAY_DARK, suit: 'track', headgear: 'cap', with: ['glasses'], mood: 'reading', body: 'slim', gait: 'spring', tall: 0.92, ways: [['#4a6470', '#bdb3a4', '#4b6672', '#8a8373'], ['#6e3f4a', '#34363b', '#b9b4a6', '#2f3a44'], ['#5a5f48', '#2f3136', '#5c6449', '#4d3037']] },
  { tone: 1, figure: 'man', face: 'a', hair: 'short', hairColor: '#8d8880', old: true, beard: 'moustache', suit: 'puffer', headgear: 'beanie', mood: 'grumpy', body: 'strong', gait: 'old', tall: 0.93, ways: [['#3d4a3c', '#33343a', '#34373c', '#7a5a35'], ['#2f3a4c', '#4a463e', '#b9b4a6', '#5a5f66'], ['#76603c', '#2f3136', '#5c6449', '#33363b']] },
  { tone: 1, figure: 'woman', face: 'b', hair: 'ponytail', hairColor: '#3a2a1e', suit: 'jacket', headgear: 'none', with: ['tote'], mood: 'amused', body: 'normal', gait: 'calm', tall: 1.0, ways: [['#7a4a34', '#343d4c', '#b9b4a6'], ['#4f5c70', '#35353a', '#716682'], ['#5c6146', '#33343a', '#34373c']] },
  // 2
  { tone: 2, figure: 'woman', face: 'd', hair: 'bald', hairColor: TODAY_DARK, suit: 'hoodie', headgear: 'headscarf', with: ['rucksack'], mood: 'elsewhere', body: 'normal', gait: 'calm', tall: 0.95, ways: [['#7d7a72', '#343d4c', '#b9b4a6', '#5d3b40'], ['#4c5d6e', '#2f3136', '#716682', '#a59a86'], ['#5f5148', '#35353a', '#4b6672', '#46605c']] },
  { tone: 2, figure: 'man', face: 'e', hair: 'curly', hairColor: TODAY_DARK, beard: 'stubble', suit: 'track', headgear: 'none', with: ['tote'], mood: 'amused', body: 'normal', gait: 'firm', tall: 1.05, ways: [['#3f5568', '#b9b0a0', '#b9b4a6'], ['#5d5a63', '#2f3136', '#4b6672'], ['#6a3b34', '#33363b', '#34373c']] },
  { tone: 2, figure: 'woman', face: 'e', hair: 'curly', hairColor: '#1c1511', suit: 'puffer', headgear: 'beanie', mood: 'cold', body: 'strong', gait: 'cold', tall: 0.98, ways: [['#7b3f38', '#343d4c', '#b9b4a6', '#8a8373'], ['#4c5d6e', '#2f3136', '#716682', '#5a3f35'], ['#8a7a55', '#35353a', '#34373c', '#2f3a44']] },
  { tone: 2, figure: 'stout', face: 'b', hair: 'short', hairColor: '#7e7a73', old: true, beard: 'short', suit: 'jacket', headgear: 'cap', mood: 'tired', body: 'normal', gait: 'old', tall: 0.95, ways: [['#4a5668', '#3a3833', '#b9b4a6', '#4c4438'], ['#5b4a3a', '#2f3440', '#34373c', '#2f3a44'], ['#46503f', '#4a4238', '#5c6449', '#5a3f35']] },
  // 3
  { tone: 3, figure: 'man', face: 'd', hair: 'curly', hairColor: TODAY_DARK, suit: 'hoodie', headgear: 'cap', mood: 'plain', body: 'slim', gait: 'spring', tall: 1.0, ways: [['#8c877c', '#2c2f35', '#6d3a33', '#33404c'], ['#3f4d5e', '#4a463e', '#b9b4a6', '#6a5a42'], ['#6c5a3c', '#33363b', '#34373c', '#3b3d42']] },
  { tone: 3, figure: 'woman', face: 'a', hair: 'long', hairColor: TODAY_DARK, suit: 'track', headgear: 'none', with: ['tote'], mood: 'warm', body: 'normal', gait: 'calm', tall: 0.91, ways: [['#7a5a2e', '#2f3136', '#b9b4a6'], ['#5e4664', '#bdb3a4', '#716682'], ['#3b5a55', '#33363b', '#5c6449']] },
  { tone: 3, figure: 'man', face: 'b', hair: 'crop', hairColor: '#77736c', old: true, beard: 'short', suit: 'puffer', headgear: 'beanie', with: ['glasses'], mood: 'tired', body: 'normal', gait: 'old', tall: 0.94, ways: [['#4a4f5c', '#3a3833', '#34373c', '#6a5a42'], ['#5d4a34', '#33343a', '#b9b4a6', '#33404c'], ['#3f4b42', '#2f3440', '#5c6449', '#5a5f66']] },
  { tone: 3, figure: 'woman', face: 'b', hair: 'afro', hairColor: '#1a1410', suit: 'jacket', headgear: 'none', with: ['glasses'], mood: 'elsewhere', body: 'strong', gait: 'firm', tall: 1.02, ways: [['#455a75', '#35353a', '#b9b4a6'], ['#6a5a42', '#343d4c', '#34373c'], ['#5f3e3a', '#33343a', '#716682']] },
  // 4
  { tone: 4, figure: 'woman', face: 'd', hair: 'braids', hairColor: '#14100d', suit: 'hoodie', headgear: 'none', with: ['phones'], mood: 'amused', body: 'slim', gait: 'spring', tall: 1.01, ways: [['#a08a4e', '#34363b', '#b9b4a6'], ['#4d5460', '#3a3b40', '#4b6672'], ['#5d3b40', '#2f3136', '#34373c']] },
  { tone: 4, figure: 'man', face: 'a', hair: 'dreads', hairColor: '#14100d', suit: 'track', headgear: 'beanie', with: ['rucksack'], mood: 'plain', body: 'normal', gait: 'calm', tall: 1.06, ways: [['#41586a', '#b7ad9d', '#4b6672', '#5a3f35'], ['#6a3b34', '#2f3136', '#b9b4a6', '#33404c'], ['#48513f', '#bdb29c', '#5c6449', '#4a4238']] },
  { tone: 4, figure: 'woman', face: 'f', hair: 'bald', hairColor: TODAY_DARK, suit: 'puffer', headgear: 'headscarf', with: ['tote'], mood: 'tired', body: 'strong', gait: 'calm', tall: 0.94, ways: [['#4c5a6e', '#33343a', '#b9b4a6', '#8a5a38'], ['#6a4238', '#2f3440', '#34373c', '#a59a86'], ['#545c44', '#35353a', '#716682', '#3d4d63']] },
  { tone: 4, figure: 'stout', face: 'f', hair: 'crop', hairColor: '#8a8680', old: true, beard: 'moustache', suit: 'jacket', headgear: 'cap', with: ['glasses'], mood: 'grumpy', body: 'normal', gait: 'old', tall: 0.98, ways: [['#5b5a45', '#2f3440', '#b9b4a6', '#33404c'], ['#46566c', '#3a3833', '#34373c', '#4c4438'], ['#5f4236', '#33343a', '#5c6449', '#2f3a44']] },
  // 5
  { tone: 5, figure: 'man', face: 'b', hair: 'crop', hairColor: '#14100d', beard: 'short', suit: 'hoodie', headgear: 'none', with: ['phones'], mood: 'tired', body: 'strong', gait: 'firm', tall: 0.97, ways: [['#5a6153', '#35353a', '#b9b4a6'], ['#7a4a34', '#343d4c', '#34373c'], ['#8c877c', '#2c2f35', '#6d3a33']] },
  { tone: 5, figure: 'woman', face: 'b', hair: 'bun', hairColor: '#14100d', suit: 'track', headgear: 'capback', with: ['rucksack'], mood: 'plain', body: 'normal', gait: 'calm', tall: 0.96, ways: [['#6e3f4a', '#34363b', '#b9b4a6', '#8a8373'], ['#3b5a55', '#bdb3a4', '#4b6672', '#33404c'], ['#7a5a2e', '#2f3136', '#716682', '#3b3d42']] },
  { tone: 5, figure: 'man', face: 'd', hair: 'short', hairColor: '#14100d', suit: 'puffer', headgear: 'beanie', with: ['phones'], mood: 'cold', body: 'slim', gait: 'cold', tall: 1.05, ways: [['#7d5638', '#2f3136', '#5c6449', '#33363b'], ['#3a4a5c', '#35353a', '#b9b4a6', '#7a5a35'], ['#5a6048', '#33343a', '#34373c', '#5d3b40']] },
  { tone: 5, figure: 'woman', face: 'e', hair: 'short', hairColor: '#8a857c', old: true, suit: 'jacket', headgear: 'none', with: ['scarf', 'tote'], mood: 'amused', body: 'normal', gait: 'old', tall: 0.9, ways: [['#5a4664', '#33343a', '#b9b4a6'], ['#465a62', '#3a3833', '#34373c'], ['#74503a', '#2f3440', '#716682']] },
];
const TODAY_BAGS = ['#23262c', '#6b5a34', '#2c3b46', '#4a2f2c', '#3a4436', '#8d8371'];
for (const q of TODAY_LOOKS) { q.skin = TODAY_SKIN[q.tone]; q.shoes = 'sneakers'; q.with = ['unbelted', ...(q.with || [])]; q.temper = q.mood; }
TODAY_LOOKS.forEach((q, i) => { q.mark = i === 5 || i === 21 ? undefined : false; }); // our small star on two caps of twenty-four, everything else is plain
// Cloth on a wet night: of the twelve ways in each group of four people three have a clear colour, the others a quiet one.
function todayQuiet(hex, k) { const c = new THREE.Color(hex), l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; return '#' + c.lerp(new THREE.Color(l * 1.03, l, l * 0.97), k).getHexString(); }
TODAY_LOOKS.forEach((q, i) => q.ways.forEach((w, j) => { const loud = (i + j) % 4 === 1; w[0] = todayQuiet(w[0], loud ? 0.12 : 0.52); w[1] = todayQuiet(w[1], 0.35); }));
// Two who walk near each other are not to look like one: what one sees from afar is the hair (or what is worn over it) and the colour of the clothes. keys: one word for that, for each of the three ways to dress.
{ const hue = hex => { const c = new THREE.Color(hex), q = [c.r, c.g, c.b], a = Math.max(...q), b = Math.min(...q); if (a - b < a * 0.17) return 'grey'; return a === c.b ? 'blue' : a === c.g ? 'green' : c.g > (a + b) / 2 ? 'ochre' : 'red'; }, hair = hex => { const c = new THREE.Color(hex), l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; return l > 0.18 ? 'white' : l > 0.045 ? 'fair' : 'dark'; };
  for (const q of TODAY_LOOKS) q.keys = q.ways.map(w => (q.headgear === 'none' ? hair(q.hairColor) : q.headgear) + ' ' + hue(w[0])); }
function todayWay(w, i, k) { const near = CROWD.list.filter(o => o !== w && o.now && Math.abs(o.x - w.x) < 15 && Math.abs(o.z - w.z) < 15).map(o => TODAY_LOOKS[o.lk].keys[o.way]); for (let j = 0; j < 3; j++) if (!near.includes(TODAY_LOOKS[i].keys[(k + j) % 3])) return (k + j) % 3; return k; }

// ---------- How much of today there is ----------
// homeAt(x, z) comes from the town (js/earthhome.js): is this place in the present now? Until that file is there, a place is home when the houses beside it have their light back.
function todayBlock(x, z) { // the block of houses somebody walks along (its number, or -1): looked for once per square of 8 m
  const B = EC.blocks || [], k = Math.round(x / 8) * 1000 + Math.round(z / 8), M = TODAY.blocks && TODAY.blocks.of === B ? TODAY.blocks : (TODAY.blocks = Object.assign(new Map(), { of: B })); if (M.has(k)) return M.get(k); let best = -1, m = 26;
  for (let i = 0; i < B.length; i++) { const P = B[i].pts; if (Math.abs(P[0][0] - x) > 160 || Math.abs(P[0][1] - z) > 160) continue; for (let j = 0; j < P.length; j++) { const a = P[j], b = P[(j + 1) % P.length], d = segDist(x, z, a[0], a[1], b[0], b[1]); if (d < m) { m = d; best = i; } } } M.set(k, best); return best;
}
const todayHome = (x, z) => { if (typeof homeAt === 'function') return homeAt(x, z); const E = G.prog && G.prog.earth, i = E && E.lit ? todayBlock(x, z) : -1; return i >= 0 && !!E.lit[EC.blocks[i].id]; };
function townToday(x, z) { if (TODAY.share) return clamp(TODAY.share(earthPiece(x, z), x, z), 0, 1); if (dawnK() > 0.5) return 1; const d = homeHole(x, z).d; return d < 0 ? TODAY.in : d < TODAY.wide ? TODAY.edge : 1; }
// Which of the looks somebody would have, or has: fixed by who they are. Their height is that one's from the start, in a long coat too, so nobody grows when a street comes home.
function todayWho(w) { const L = TODAY_LOOKS.map((q, i) => i).filter(i => TODAY_LOOKS[i].tone === w.tone && (TODAY_LOOKS[i].figure === 'woman') === !!w.woman); return L[Math.floor(earthRnd(w.id * 2.9 + 5, 20.5) * 1.99)]; }
// Somebody's year is that of the street they come from (bx, bz) and goes with them into other streets. tone, sex and height never change.
function todayDress(w, share = townToday(w.bx, w.bz)) {
  const now = !w.cage && !w.ownModel && !w.over && w.chance < share; if (now === !!w.now) return; w.now = now; w.who = undefined;
  if (!now) { w.coatHex = w.coat0; w.um = w.um0; return; } const r = i => earthRnd(w.id * 2.9 + i, i * 4.1); w.um0 = w.um; w.coat0 = w.coatHex;
  if (w.um >= 0 && !(w.mate && w.mate.mode === 'with') && r(2) > 0.36) w.um = -1; /* a hood or a cap is enough for most */ const who = todayWho(w); w.way = todayWay(w, who, Math.floor(r(3) * 2.99)); w.hands = r(4) < 0.45 ? 'pocket' : r(4) < 0.62 ? 'phone' : ''; todayAs(w, who);
}
const TODAY_GAIT = { calm: [1, 0.02, 0.02, 0.008], spring: [1.12, -0.05, 0.035, 0.026], firm: [1.2, 0.05, 0.015, 0.010], cold: [1.1, 0.16, 0.012, 0.004], old: [0.72, 0.13, 0.045, 0.004] }; // how fast, how far the back bends forward, how the hips roll, how far the body lifts off
function todayAs(w, i) { const q = TODAY_LOOKS[i]; w.pace = (w.pace0 ??= w.pace) * TODAY_GAIT[q.gait][0]; w.down = Math.min(w.down, 0.35); w.lk = i; w.woman = q.figure === 'woman'; w.tall = q.tall; w.coatHex = q.ways[w.way][0]; }
// While the light runs through a street, whoever walks there is of today as soon as it has passed them, one after the other, as the houses beside them are. Later nobody changes under your eyes: whoever cannot be seen comes round the corner as somebody else.
function todayTurn(dt) {
  if ((TODAY.turnT -= dt) > 0) return; TODAY.turnT = 0.25; const L = CROWD.list, run = typeof EHOME === 'object' && EHOME.run;
  if (run) for (const w of L) { if (w.now || w.ownModel || w.cage || w.wait !== undefined || Math.hypot(w.x - run.x, w.z - run.z) > run.r || homePart(w.x, w.z) !== run.n) continue; w.bx = w.x; w.bz = w.z; if (w.body) { w.body.w = null; w.body = null; } todayDress(w, 1); if ((w.hd ?? 99) < 30) break; }
  for (let i = 0; i < 8 && L.length; i++) { const w = L[(TODAY.i = ((TODAY.i || 0) + 1) % L.length)]; if (w.body || w.ownModel || w.wait !== undefined || (w.hd ?? 99) < 30) continue; const s = townToday(w.bx, w.bz); if ((w.chance < s) !== !!w.now && crowdHidden(w.x, w.z)) todayDress(w, s); }
}

// ---------- A body ----------
// How many bodies of each kind there are, for `most` that may be seen at once: of before enough for a street that is not home, of today enough for one that is.
const todayMost = most => { const q = todayShare(most), near = CROWD.list.filter(w => w.keep && w.now && w.hd < 45).length; if (near && q[1] <= near) { q[1] = Math.min(most, near + 1); q[0] = Math.min(q[0], Math.max(3, Math.ceil(most * 1.5) - q[1])); } return q; }; // whoever stands in one place and is of today has a body of their own look
const todayShare = most => { const d = dawnK() > 0.5 ? 1e9 : homeHole(CROWD.hx, CROWD.hz).d, far = d < 0 ? TODAY.in : d < TODAY.reach ? TODAY.edge - 0.15 : 1, near = d < 0 ? 0.6 : 1; return [Math.min(most, Math.ceil(most * (1 - far)) + 1), Math.min(most, Math.ceil(most * near) + 1)]; }; // near a hole there are bodies of both
// The bodies are made in an order in which every step of skin, both sexes and all tops come early; where it begins differs from landing to landing.
// Before that whoever is wanted: those who wait in one place, and whoever is near and has no body yet, in their own clothes, as long as enough bodies are left for the first.
function todayWanted(have) { const L = CROWD.list.filter(w => w.now && !have.has(w.look0 ?? w.lk)), wait = L.filter(w => w.keep && w.look0 !== undefined && w.hd < 45), near = CV2.want && CV2.want[1] - have.size > wait.length ? L.filter(crowdBare) : [], q = [...wait, ...near].sort((a, b) => a.hd - b.hd)[0]; return q ? q.look0 ?? q.lk : -1; }
function todayOrder(n) { const have = new Set(CV2.bodies.filter(b => b.today).map(b => b.lk)), k = todayWanted(have); if (k >= 0) return k; const f = TODAY.from ??= Math.floor(Math.random() * 24), at = n => ([0, 3, 5, 2, 4, 1][(n + f) % 6]) * 4 + (n % 6 + Math.floor(n / 6) + (f >> 2)) % 4; for (let i = n; i < n + 24; i++) if (!have.has(at(i))) return at(i); return at(n); }
function todayNext(n) { const T = TODAY; if (T.next === undefined || T.nextN !== n || T.nextIn !== R.world) { T.next = todayOrder(n); T.nextN = n; T.nextIn = R.world; } return T.next; } // stays until that body is there: it is being sewn, and people walk
const todayAv = q => Object.assign(defaultAvatar(), q, { outfit: q.ways[0][0], pants: q.ways[0][1], shoeColor: q.ways[0][2] }), todayReady = n => folkAhead(heroLook(todayAv(TODAY_LOOKS[todayNext(n)])), earthLite() && CROWD.list.some(crowdBare) ? 6 : 3); // the clothes of the next one, sewn a little a picture
function todayBody(n) {
  const i = todayNext(n), q = TODAY_LOOKS[i], m = makeHeroModel(todayAv(q)), k = folkMeshOf(m), l = k && LODS.find(o => o.m === k); if (l) l.at = 5;
  const b = { model: m, m, today: true, lk: i, w: null, woman: q.figure === 'woman', q: { look: q }, mesh: k };
  b.wear = w => { todayAs(w, i); const [top, pants, shoe, hat] = q.ways[w.way]; b.k = (m.userData.scale || 1) * m.userData.base.size.height / 1.83 * w.tall; if (k && k.dye) k.dye({ shirt: top, over: top, pants, street: { mark: q.mark, kicks: shoe, accent: w.way === 0 ? null : shadeHex(top, 0.22), second: q.suit === 'hoodie' ? null : pants }, hatColor: hat || shadeHex(top, -0.3), trim: TODAY_BAGS[(w.id + i) % TODAY_BAGS.length] }); };
  stepAside(m, false, 1.8); return b;
}
// Which body somebody gets: their own look, or one of the same sex and nearly the same skin while they are still far; only right before you anybody will do.
function todayFind(F, w) { const d = w.hd ?? 9; if (w.look0 !== undefined) { const b = F.find(b => b.lk === w.look0); if (b || d > 4) return b || null; } /* whoever waits in one place has a look of their own, and the body with it */ const L = F.filter(b => b.woman === !!w.woman && !CROWD.list.some(q => q.look0 === b.lk && q.hd < 45 && q !== w)); return L.find(b => b.lk === (w.look0 ?? w.lk)) || L.find(b => TODAY_LOOKS[b.lk].tone === w.tone) || (d > 16 ? L.find(b => Math.abs(TODAY_LOOKS[b.lk].tone - w.tone) < 2) : L.sort((a, b) => Math.abs(TODAY_LOOKS[a.lk].tone - w.tone) - Math.abs(TODAY_LOOKS[b.lk].tone - w.tone))[0]) || (d < 9 ? F[0] : null); }
// From afar: four shapes (js/todayfar.js), two where a call counts double; the colours of top, trousers, skin and hair go with each person.
const TODAY_FAR = ['man', 'woman', 'manp', 'womanp'], tdC = new THREE.Color();
function todayFarMeshes(m, max, less) {
  if (!window.TODAY_SHAPES) return []; return (less ? TODAY_FAR.slice(0, 2) : TODAY_FAR).map(who => { const attr = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, g = geo('crowd-today-' + who, () => todayFarGeometry(who)).clone(), act = attr(3), dress = attr(4); g.setAttribute('act', act); g.setAttribute('dress', dress); const q = new THREE.InstancedMesh(g, m, max); Object.assign(q.userData, { act, dress, k: TODAY_SHAPES[who].k }); return q; });
}
const todayShape = (w, n) => (w.woman ? 1 : 0) + (n > 2 && /puffer|jacket/.test(TODAY_LOOKS[w.lk].suit) ? 2 : 0);
const todayPack = c => { tdC.set(c); const f = v => Math.round(Math.sqrt(clamp(v, 0, 1)) * 255); return f(tdC.r) * 65536 + f(tdC.g) * 256 + f(tdC.b); };
function todayFarDress(w) { // reckoned once for each look and way to wear it
  const q = TODAY_LOOKS[w.lk], k = w.lk * 4 + w.way, M = TODAY.packs || (TODAY.packs = []); if (M[k]) return M[k]; const [top, pants, , hat] = q.ways[w.way]; return (M[k] = [todayPack(q.suit === 'track' ? top : pants), todayPack(folkSkin(q.skin)), todayPack(hat ? hat : folkHair(q.hairColor)), todayPack(q.suit === 'track' || q.suit === 'puffer' ? pants : shadeHex(top, -0.2))]);
}
// Nobody walks like the next one: where in the step they are, how bent, how the hips roll. After the clip, which sets every joint anew in each picture.
const tdQ = new THREE.Quaternion(), tdX = new THREE.Vector3(1, 0, 0), tdZ = new THREE.Vector3(0, 0, 1);
function todayGait(b, w, d) {
  const u = b.model.userData, a = u.anim, g = TODAY_GAIT[TODAY_LOOKS[b.lk].gait], walk = clamp(w.v * 1.4, 0, 1); if (!a || !u.bones) return; if (b.clip !== a.base || b.whose !== w.id) { b.clip = a.base; b.whose = w.id; if (a.base) a.t = (w.id * 0.377 % 1) * a.base.duration; } if (d > 20) return;
  const at = id => u.bones[u.base.ids.indexOf(id)], S = a.base ? Math.sin(a.t / a.base.duration * TAU) : 0; for (const [id, k] of [['spine1', 0.5], ['spine2', 0.5], ['neck', -0.6]]) { const q = at(id); if (q) q.quaternion.multiply(tdQ.setFromAxisAngle(tdX, g[1] * k)); } const h = at('spine'); if (h) h.quaternion.multiply(tdQ.setFromAxisAngle(tdZ, g[2] * S * walk)); b.model.position.y += Math.abs(S) * g[3] * walk;
}
// A face one can read: whoever is near has a little light on it, more for dark skin and on a dark spot nobody lights; with the telephone in the hand it comes from there. Costs a few numbers, no lamp.
const TODAY_FACES = [[0.05, 0.06, 0.09, 0.26, 0.78, 0.96], [0.05, 0.06, 0.09, 0.34, 0.97, 0.99]]; let TODAY_FACE = TODAY_FACES[0]; // the second row for Light, where nothing else reflects on a face; below 1, above it is the telephone
function todayFace(b, w, d) {
  TODAY_FACE = TODAY_FACES[earthLite() ? 1 : 0];
  const k = (1 - smoothK(d, 15, 24)) * (1 - dawnK()), tone = w.tone ?? 2; if (b.today) { const L = b.mesh && b.mesh.material.shape.lamp; if (L && !(G.dialogue && L.value > 0)) L.value = k < 0.01 ? 0 : b.phone && b.phone.visible ? -1 - k * TODAY_FACE[TODAY_LOOKS[b.lk].tone] * 1.5 : -k * TODAY_FACE[TODAY_LOOKS[b.lk].tone]; }
  else if (b.model.userData.passer) b.model.userData.passer.u.ppFace.value = k * TODAY_FACE[tone];
}
// The street lamps light the ground and the walls (js/earthlook.js); here is what they do to whoever stands under them: colour and direction of all the lamps near somebody, reckoned four times a second for each body, no light of the scene, no call.
//   lampOn(b, x, z, um, dt, who): b { model, lampQ }: any body of the crowd or of somebody with a name; um: under an umbrella
const LAMP_BODY = 0.42, laD = new THREE.Vector3(), laV = new THREE.Vector3();
function lampAt(x, z, y, c, D) { // the light that arrives at (x, y above the ground, z): c gets the colour, D where it comes from
  c.set(0, 0, 0); D.set(0, 0.02, 0); if (typeof EL === 'undefined' || !EL.on || !EL.u) return; const h = hillAt(x, z) + y;
  const add = (X, Y, Z, r, C, k) => { const l2 = X * X + Y * Y + Z * Z, q = 1 - l2 / (r * r * 2); if (q <= 0) return; const e = k * q * q / (1 + 0.05 * l2); if (e < 0.004 || l2 > 9 && (landD(x + X * 0.35, z + Z * 0.35) > 0.3 || landD(x + X * 0.7, z + Z * 0.7) > 0.3)) return; c.x += C[0] * e; c.y += C[1] * e; c.z += C[2] * e; D.addScaledVector(laV.set(X, Y, Z), (C[0] * 0.3 + C[1] * 0.6 + C[2] * 0.1) * e / Math.sqrt(l2)); };
  for (const l of EL.on) { const X = l.x + l.dx * 0.92 * l.h - x, Z = l.z + l.dz * 0.92 * l.h - z; if (Math.abs(X) > 34 || Math.abs(Z) > 34) continue; add(X, l.y + 4.62 * l.h - h, Z, l.r || 24 * Math.max(1, l.h), l.col || [9.5, 5.6, 2.35], l.k); }
  if (typeof EHOME !== 'undefined' && EHOME.lit) for (const q of EHOME.lit) { const t = q.hall ? clamp((x - q.x) * q.dx + (z - q.z) * q.dz, -q.l, q.l) : 0 /* the arches of the market hall: a whole side of light, white, and no shop */, X = q.x + q.dx * t + q.nx * 0.2 - x, Z = q.z + q.dz * t + q.nz * 0.2 - z; if (Math.abs(X) + Math.abs(Z) < (q.hall ? 12 : 8) && homeAt(q.x, q.z)) add(X, q.hall ? 1.6 : 0.2, Z, q.hall ? 10 : 7, q.rgb || (q.rgb = q.hall || !HOME_SHOPS[q.k] ? [3.2, 3.5, 3.2] : homeLin(HOME_SHOPS[q.k]).map(v => v * 5)), 1); } // and the shop windows of a street that is home
  const k = EL.u.uGlowK ? EL.u.uGlowK.value.x : 1; const v = (c.x + c.y + c.z) / 3 * k * LAMP_BODY; c.multiplyScalar(k * LAMP_BODY / (1 + 0.55 * v)); /* right under a lamp nobody burns out; a little farther away than on the ground one is still seen */ D.normalize();
}
function lampOn(b, x, z, um, dt, who) {
  const u = b.model && b.model.userData, m = u && !u.passer && (b.mesh || (b.mesh = folkMeshOf(b.model))), L = u && (u.passer ? u.passer.u : m && m.material.shape); if (!L) return; const c = L.ppLamp || L.pool, D = L.ppLampD || L.poolD; if (!c) return; let q = b.lampQ; if (!q) q = b.lampQ = { c: new THREE.Vector3(), d: new THREE.Vector3(0, 1, 0), t: 0 };
  const now = b.lampW !== who; if (now || (q.t -= dt) <= 0) { b.lampW = who; q.t = 0.2 + (who * 0.137 % 0.1 || 0); lampAt(x, z, 1.5, q.c, q.d); if (um) q.c.multiplyScalar(0.4); } const k = now ? 1 : 1 - Math.exp(-dt * 6); c.value.lerp(q.c, k); D.value.lerp(q.d, k); if (D.value.lengthSq() < 0.01) D.value.set(0, 1, 0);
}
// The hands of somebody of today: in the pockets, round a telephone, or as they swing.
function todayHands(b, w, d) {
  const q = b.q.look, can = d < 16 && !(w.um >= 0) && w.mode !== 'ask' && !(w.talks > G.time) && w.mode !== 'talk'; if (b.phone) b.phone.visible = false; if (!can || !b.model.userData.elbows) return;
  const hands = G.time > w.buzz && G.time < w.buzzTill ? 'phone' /* all telephones at once: js/stranded.js */ : w.hands; if (hands === 'pocket' && HANG_POCKET[q.suit]) { b.model.updateMatrixWorld(true); hangPocket(b); } else if (hands === 'phone') { const s = Math.sin(w.a), c = Math.cos(w.a); b.model.updateMatrixWorld(true); bentArm(b.model, 0, hangAt(b, -0.06, 1.27, 0.33), -c, s); hangPhone(b); b.phone.visible = true; }
}
{ const was = newWalker; newWalker = function (x, z, more) { const w = was(x, z, more), r = i => earthRnd(w.id * 7.13 + i, 3.7 + i); w.bx = x; w.bz = z; w.chance ??= r(0); w.tone ??= Math.floor(r(1) * 5.99); if (w.woman === undefined) w.woman = r(2) < 0.5; if (!w.cage && !w.ownModel && !(more && more.tall)) w.tall = TODAY_LOOKS[todayWho(w)].tall; todayDress(w); return w; }; }
{ const was = stepCrowd; stepCrowd = function (dt) { was(dt); todayTurn(dt); }; }
