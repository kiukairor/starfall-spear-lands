// EARTH, the mood of a town. Each of its seven pieces (EARTH_PIECES, js/earthlink.js) has a mood from 0 to 1, and no number of it is ever on
// the screen: it is in the windows that light up (earthMoodFill), in how people walk (js/crowd.js), in what they say, in the radio's forecast.
// It starts at 0.12. A job gives 0.45 where it was done and 0.08 everywhere (jobDone), a fare 0.02 (0.25 in all), a small turn 0.01 (0.1 a piece).
// Nothing lowers it. Nobody ever cheers: the top of the scale is "not bad".
//   mood(piece), moodAdd(piece, n), moodBand(piece) 0 sour, 1 thawing, 2 almost civil · moodFare(piece) · moodTurn(piece)
//   say(pool, at)   one line from a pool of the street, heard at a place; false when it is not the moment (then nobody says anything)
//   pools: street (chooses sour, thawing, civil, or the piece's own line), splashed, horn, driver, dragon, zap, thanks, morning
//   and for one line by number: say(['E058'], at)

const MOOD0 = 0.11, moodOwn = () => (G.prog ? earthProg().mood : {});
function mood(p) { return clamp(MOOD0 + (moodOwn()[p] || 0), 0, 1); }
const moodBand = p => { const m = mood(p); return m < 0.3 ? 0 : m < 0.65 ? 1 : 2; }; // one job alone thaws a quarter, it does not make it civil
function moodAdd(p, n) {
  if (!(n > 0) || p < 0 || p > 6) return; const M = moodOwn(), was = moodBand(p); M[p] = clamp((M[p] || 0) + n, 0, 1 - MOOD0);
  if (typeof earthMoodFill === 'function') earthMoodFill(); if (moodBand(p) !== was) MOODS.rose = { p, t: G.time };
}
function moodFare(p) { const E = earthProg(), n = Math.min(0.02, 0.25 - (E.fareMood || 0)); if (n > 0.0001) { E.fareMood = (E.fareMood || 0) + n; moodAdd(p, n); } }
function moodTurn(p) { const T = earthProg().turns, n = Math.min(0.01, 0.1 - (T[p] || 0)); if (n > 0.0001) { T[p] = (T[p] || 0) + n; moodAdd(p, n); return true; } return false; }

// ---------- What the street says ----------

const MOODS = { rose: null, last: {}, line: {}, bag: {}, next: 0, said: [], own: {} };
const EARTH_POOLS = {
  sour: ['E037', 'E038', 'E039', 'E040', 'E041', 'E042'], thawing: ['E043', 'E044', 'E045', 'E046', 'E047'], civil: ['E048', 'E049', 'E050', 'E051'],
  splashed: ['E052', 'E053'], horn: ['E054', 'E055'], driver: ['E056', 'E057'], dragon: ['E062'], zap: ['E063'], thanks: ['E064', 'E065', 'E066'], morning: ['E209', 'E210', 'E211', 'E212', 'E213'],
};
const PIECE_LINE = [null, 'E067', 'E068', 'E069', 'E070', 'E071', 'E072'];
// A pool is silent for a minute after it has spoken, and no line comes back within twelve minutes. Lines that are only true for a moment wait for it.
const POOL_ALSO = { splash: 'splashed', blocked: 'driver' };
const SAY_POOL = 60, SAY_LINE = 720, SAY_GAP = 9;
const PIANO = { x: 404.7, y: 5, z: 458.5, far: 45, pupil: [336, 447] }; // the house where somebody teaches the piano; the pupil's went with the next town
const LINE_FITS = { E043: () => G.rain && G.rain.k > 0.45, E044: at => earthLitAt(at.x, at.z), E045: () => (earthProg().taken || []).length > 1, E046: () => !!earthProg().done.e_bell, E047: () => Object.keys(earthProg().done).length > 0, E042: at => !at.who || at.who.still > 0 || Math.random() < 0.3 };
const earthLitAt = (x, z) => { const L = earthProg().lit; for (const b of EC.blocks || []) if (L[b.id] && b.pts.some(q => Math.abs(q[0] - x) < 34 && Math.abs(q[1] - z) < 34)) return true; return false; };
function poolHere(p) { return dawnK() > 0.5 ? 'morning' : ['sour', 'thawing', 'civil'][moodBand(p)]; }

function say(pool, at) {
  if (at && quietAt(at.x, at.z)) return false; // before the city hall
  const p = G.player; at = at || { x: p.x / PX, z: p.y / PX }; if (typeof at === 'string') at = earthPlaces()[at];
  if (G.cine || G.dialogue || G.flight || G.paused || !G.planet || G.planet.id !== 'earth') return false; const asked = Array.isArray(pool);
  if (remarksBusy() || !asked && G.time < MOODS.next) return false;
  if (!asked && POOL_ALSO[pool]) pool = POOL_ALSO[pool]; const piece = earthPiece(at.x, at.z), key = asked ? pool.join() : pool === 'street' ? poolHere(piece) : pool; let L = asked ? pool : EARTH_POOLS[key]; if (!L) return false;
  if (!asked && G.time - (MOODS.last[key] ?? -1e9) < SAY_POOL) return false;
  const free = id => (asked || G.time - (MOODS.line[id] ?? -1e9) > SAY_LINE) && (!LINE_FITS[id] || LINE_FITS[id](at)); let id = null;
  if (pool === 'street' && piece && PIECE_LINE[piece] && free(PIECE_LINE[piece]) && dawnK() < 0.5) id = PIECE_LINE[piece]; // a piece begins with its own hour
  if (!id) { const bag = MOODS.bag[key] && MOODS.bag[key].length ? MOODS.bag[key] : (MOODS.bag[key] = shuffled(L)), i = bag.findIndex(free); if (i < 0) return false; id = bag.splice(i, 1)[0]; }
  MOODS.last[key] = MOODS.line[id] = G.time; MOODS.next = G.time + SAY_GAP; MOODS.said.push([Math.round(G.time), id]); if (MOODS.said.length > 60) MOODS.said.shift();
  streetVoice(id, at); return id;
}
const shuffled = L => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Somebody in the street: heard, not announced. A man's voice (street1) or a woman's (street2), as the figure is. With the voices off a small line shows what was said, without a name: nobody knows theirs.
function streetVoice(id, at) {
  const [, text] = EW[id], woman = at.who ? (whoOf(at.who), at.who.woman) : id.charCodeAt(3) & 1, who = woman ? 'street2' : 'street1', s = Voice.slow(text); if (at.who) at.who.talks = G.time + s;
  if (Voice.heard(who, text)) Voice.aside(who, text); else { toast(`“${text}”`, '#c9c4b8', Math.max(5000, s * 1000), true); mutter(at, 1); }
  KN.sayT = G.time + 0.6 + s;
}
// The rest of what they think stays under the breath: a breath out through closed lips, a grumble without words.
function mutter(at, k = 0.7) {
  if (!AUDIO.ctx || !AUDIO.noise || !NATURE.out) return; const p = G.player, dx = at.x - p.x / PX, dz = at.z - p.y / PX, d = Math.hypot(dx, dz); if (d > 16) return;
  const v = 0.05 * k / (1 + d * 0.35), pan = clamp((dx * -Math.sin(R.cam.yaw || 0) + dz * Math.cos(R.cam.yaw || 0)) / 8, -0.8, 0.8), low = 82 + ((at.who ? at.who.id : 1) * 37 % 70);
  if (Math.random() < 0.5) hiss(0.28, v * 1.3, 'bandpass', 760, 330, 0, pan, 1.2);
  let t = 0.1; for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) { const f = low * (0.92 + Math.random() * 0.2), l = 0.08 + Math.random() * 0.13; voice('triangle', f * 1.06, f * 0.9, l, v * 0.8, t, pan, 0.02); hiss(l, v * 0.25, 'bandpass', 420, 300, t, pan, 3); t += l + 0.03 + Math.random() * 0.05; }
}

// ---------- Small turns: the little things one does in passing ----------

// Somebody helped in passing (a door held, a hat brought back, a parked scooter set upright): +0.01, and now and then a word of thanks.
function smallTurn(id, at) { const T = earthProg(), S = T.small || (T.small = {}); if (S[id]) return false; S[id] = 1; moodTurn(earthPiece(at.x, at.z)); say('thanks', at); return true; }
