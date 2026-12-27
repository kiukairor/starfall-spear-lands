// WHAT THE FIRST MINUTES OF A SAVED GAME WILL NEED OF THE GRAPHICS CHIP, world by world. Only lists: when and how often it is asked stands in js/ahead.js.
// A saved game goes on anywhere in the story, and the first animal of a kind, the first blow, the first shot each stopped it there, up to 0.7 seconds on a computer whose driver has none of the programs yet (27 Dec 2026).
// aheadWanted(q, night) is for the title, while that world is not there yet; q: the saved game (loadSave). The soonest and dearest first. An entry: { who, ms, page, scene, real, ready, make }
//   who    for the log                          ms     roughly what its programs cost together with an empty store (on a card with other work beside it; on a quiet one about half)
//   page   what make() costs the page, in ms    scene  'world': its lamps, its haze, its light round about; 'shadow': its lamps, no haze
//   real   make() gives the thing itself, not one more of its kind: it is not taken away again
//   ready  () => is its body carved? If not, the workers are asked for it, and it is asked again later
//   make   () => one of them, built by the game's own maker, so that its materials are the real ones. It is put nowhere; aheadBye takes it away again

// Verdant's folk are no enemies and stand in no list of the zones (js/greenfolk.js): the kinds a step can meet, the next one first. The panther is not here: she is asked for behind the cover, her body is there from the start.
const AHEAD_GREEN = { v_nalu: ['lizard', 'drone'], v_cub: ['lizard', 'drone'], v_drum: ['lizard', 'drone'], v_lily: ['drone', 'lizard'] }, AHEAD_FOLK = { lizard: ['lizardman', 1100, 60], drone: ['hive_drone', 560, 60], spore: [null, 300, 20] }; // [body, ms, page]
const aheadFolk = kind => gfBuild({ kind, pack: kind === 'lizard' ? '#7a3a16' : null, /* one of them carries the drum, and its hide is a program of its own */ size: GF_INFO[kind].size, len: GF_INFO[kind].len, seed: 1, x: 0, y: 0, z: 0, a: 0 }).g;
const aheadShade = m => (m.shadowSide !== null ? m.shadowSide : [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side]); // the side three.js draws into a shadow
// A bare thing with this surface. Only what three.js writes into the name of a program counts: many at once, each with a colour of its own, a colour at every corner
function aheadDot(m, { many = false, tinted = false, coloured = false } = {}) { const g = geo('ahead-dot' + coloured, () => { const g = new THREE.PlaneGeometry(1, 1); if (coloured) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3)); return g; }); return Object.assign(new THREE.Mesh(g, m), { isInstancedMesh: many, instanceColor: tinted ? {} : null }); }
// Everywhere else the zones say it: the kinds of the task and its boss, then the zones round about, and who comes at night.
function aheadWho(planet, step, night) {
  const L = [], add = id => { if (ENEMY_TYPES[id] && !L.includes(id)) L.push(id); }, i = MAIN_QUEST.findIndex(q => q.id === step), here = ZONES.filter(z => z.planet === planet && !z.closed); let at = null;
  for (const q of MAIN_QUEST.slice(Math.max(0, i), i + 2)) { const z = here.find(z => z.id === q.zone); if (!z) continue; at = at || z; for (const id of [...(z.enemies || []), q.boss]) add(id); }
  at = at || here[0]; if (!at) return L; const far = z => Math.hypot(z.col - at.col, z.row - at.row); for (const z of [...here].sort((a, b) => far(a) - far(b))) for (const id of [...(z.enemies || []), ...(night ? z.night || [] : [])]) add(id); return L;
}
// Kesh's raiders and carts are models of their own (js/kesh.js), unpacked with the first look at Kesh: here they are unpacked already at the title, it is the world that comes next. Dressed as syncEntities does it (js/render3d.js); the cart without its driver, who is one of the raiders.
const aheadKesh = () => { loadKeshModels(); return KESH.ready && bodiesReady(['sand_raider']); }, aheadDress = (v, type) => { rimLight(v, { type }); if ((v.userData.height || 0) <= 2.8) stepAside(v); return v; };
function aheadRaider() { const T = ENEMY_TYPES.sand_raider; return aheadDress(keshRaider(makeEnemyModel(Object.assign({}, T, { model: Object.assign({}, T.model, RAIDER_CLOTH[1]) })), 1), T); }
// The air of that world as far as it stands in the name of a program: rain: the second kind of haze (fogKind, js/look.js); skies: how many sky lamps, the second one is the switch of the Hall (hallSwitch, js/halllight.js). Asked in the air of another world, every program is one that nobody uses.
const aheadAir = planet => ({ rain: planet === 'verdant' || planet === 'nocturne' || lookOf({ id: planet }).rain > 0, skies: planet === 'glacius' ? 2 : 1 });
function aheadWanted(q, night = false) {
  const planet = q.planet, step = q.story && q.story.at, L = [], put = (who, ms, page, make, ready = () => true, more) => L.push(Object.assign({ who, ms, page, scene: 'world', ready, make }, more)); if (planet === 'earth') return L; // the town asks for itself (js/townahead.js)
  if (q.buddy && q.buddy.zap === 4) { // the small one runs up some seconds after the landing: his fur is the dearest program of all. He is unpacked only once, so it is he himself who is asked for
    const here = () => { loadBuddy(); return !!BD.view; }; put('Zapachou', 820, 2, () => BD.view, here, { real: true });
    put('his shadow', 160, 1, () => { const o = BD.high, m = o.customDepthMaterial; m.side = aheadShade(o.material); return { material: m, isMesh: true, isSkinnedMesh: true, geometry: o.geometry }; }, here, { real: true, scene: 'shadow' });
  }
  if (q.buddy && q.buddy.kiln > 0) { put('the breath of the dragon', 140, 3, () => Object.assign(makeBreath().m, { visible: true })); if (q.buddy.kiln > 2) put('his line of fire', 170, 1, () => aheadDot(fireLineLook())); } // they fight beside the hero
  if (planet === 'verdant') for (const k of AHEAD_GREEN[step] || ['drone', 'lizard', 'spore']) { const [body, ms, page] = AHEAD_FOLK[k]; put(k, ms, page, () => aheadFolk(k), () => !body || bodiesReady([body])); }
  if (planet === 'glacius' && ['g_brann', 'g_look', 'g_plan', 'g_watch', 'g_thief', 'g_night', 'g_vault'].includes(step)) { // the walk through the Hall: the key in its case, and the lake that stands still
    put('the key', 1780, 25, () => makeStarKey(KEY_COLORS[0])); const far = m => { m.defines = Object.assign({}, m.defines, { NO_HALL: '' }); return m; }; // the lake lies where no lamp of the Hall reaches, and hallFree (js/halllight.js) will mark whatever stands there
    put('the drops', 460, 1, () => aheadDot(far(lakeBead()), { many: true })); put('the flakes', 430, 1, () => aheadDot(far(lakeFlake(new THREE.Texture())), { many: true }));
  }
  if (planet === 'kesh') { put('sand_raider', 1070, 130, aheadRaider, aheadKesh); if (/^k_(run|buggy|race|chains|boss)$/.test(step)) put('rust_cart', 700, 10, () => aheadDress(modelCart(), ENEMY_TYPES.rust_cart), aheadKesh); }
  for (const id of aheadWho(planet, step, night)) if (!L.some(e => e.who === id)) put(id, 300, 50, () => aheadGuest(id), () => bodiesReady([id]));
  if (['haven', 'verdant', 'nocturne'].includes(planet)) { put('leaves in a lake', 710, 1, () => aheadDot(dvMat('leaf'), { many: true, tinted: true, coloured: true }), undefined, { real: true }); if (planet !== 'nocturne') put('what lies in a lake', 630, 1, () => aheadDot(dvMat(planet === 'haven' ? 'metal' : 'find'), { coloured: true }), undefined, { real: true }); }
  if (L.length && planet !== 'verdant') { // what every fight brings: the light of a swing, the sign of a blow that is coming, a shot, a burn on the ground
    put('a swing', 60, 2, () => arcBuild()); put('a warning', 85, 2, () => new THREE.Mesh(geo('tell-plane', () => new THREE.PlaneGeometry(2, 2)), tellLook())); put('a shot', 65, 2, () => tracer('#ff8a5a', 1.1)); put('a burn', 50, 4, () => new THREE.Mesh(geo('scorch', () => new THREE.PlaneGeometry(2, 2, 14, 14)), scorchLook()));
  }
  return L;
}
