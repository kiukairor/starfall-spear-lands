// WHAT THE FIRST MINUTES OF A SAVED GAME WILL NEED OF THE GRAPHICS CHIP, world by world. Only lists: when and how often it is asked stands in js/ahead.js.
// A saved game goes on anywhere in the story, and the first animal of a kind, the first blow, the first shot each stopped it there, up to 0.7 seconds on a computer whose driver has none of the programs yet (27 Dec 2026).
// aheadWanted(planet, step, night) is for the title, while that world is not there yet; step: the name of the step in MAIN_QUEST. The soonest and dearest first. An entry: { who, ms, page, scene, ready, make }
//   who    for the log                          ms     what its programs cost together on the measuring card with an empty store
//   page   what make() costs the page, in ms    scene  'world': its lamps, its haze, its light round about
//   ready  () => is its body carved? If not, the workers are asked for it, and it is asked again later
//   make   () => one of them, built by the game's own maker, so that its materials are the real ones. It is put nowhere; aheadBye takes it away again

// Verdant's folk are no enemies and stand in no list of the zones (js/greenfolk.js): the kinds a step can meet, the next one first. The panther is not here: she is asked for behind the cover, her body is there from the start.
const AHEAD_GREEN = { v_nalu: ['lizard', 'drone'], v_cub: ['lizard', 'drone'], v_drum: ['lizard', 'drone'], v_lily: ['drone', 'lizard'] }, AHEAD_FOLK = { lizard: ['lizardman', 1100, 60], drone: ['hive_drone', 560, 60], spore: [null, 300, 20] }; // [body, ms, page]
const aheadFolk = kind => gfBuild({ kind, size: GF_INFO[kind].size, len: GF_INFO[kind].len, seed: 1, x: 0, y: 0, z: 0, a: 0 }).g;
// Everywhere else the zones say it: the kinds of the task and its boss, then the zones round about, and who comes at night.
function aheadWho(planet, step, night) {
  const L = [], add = id => { if (ENEMY_TYPES[id] && !L.includes(id)) L.push(id); }, i = MAIN_QUEST.findIndex(q => q.id === step), here = ZONES.filter(z => z.planet === planet && !z.closed); let at = null;
  for (const q of MAIN_QUEST.slice(Math.max(0, i), i + 2)) { const z = here.find(z => z.id === q.zone); if (!z) continue; at = at || z; for (const id of [...(z.enemies || []), q.boss]) add(id); }
  at = at || here[0]; if (!at) return L; const far = z => Math.hypot(z.col - at.col, z.row - at.row); for (const z of [...here].sort((a, b) => far(a) - far(b))) for (const id of [...(z.enemies || []), ...(night ? z.night || [] : [])]) add(id); return L;
}
function aheadWanted(planet, step, night = false) {
  if (planet === 'earth') return []; // the town asks for itself (js/townahead.js)
  const L = [], put = (who, ms, page, make, ready = () => true) => L.push({ who, ms, page, scene: 'world', ready, make });
  if (planet === 'verdant') for (const k of AHEAD_GREEN[step] || ['drone', 'lizard', 'spore']) { const [body, ms, page] = AHEAD_FOLK[k]; put(k, ms, page, () => aheadFolk(k), () => !body || bodiesReady([body])); }
  for (const id of aheadWho(planet, step, night)) put(id, 300, 50, () => aheadGuest(id), () => bodiesReady([id]));
  if (L.length && planet !== 'verdant') { // what every fight brings: the light of a swing, the sign of a blow that is coming, a shot, a burn on the ground
    put('a swing', 60, 2, () => arcBuild()); put('a warning', 85, 2, () => new THREE.Mesh(geo('tell-plane', () => new THREE.PlaneGeometry(2, 2)), tellLook())); put('a shot', 65, 2, () => tracer('#ff8a5a', 1.1)); put('a burn', 50, 4, () => new THREE.Mesh(geo('scorch', () => new THREE.PlaneGeometry(2, 2, 14, 14)), scorchLook()));
  }
  return L;
}
