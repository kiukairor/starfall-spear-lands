// Six small apple trees, one hidden on every world, each with a page tied to it. Somebody walked this road before you and was
// looking for the same pilot. Pages are kept in prog.pages (planet ids). With all six, their writer comes to Haven, and who is
// there to meet him depends on the end of the space chapter. Never needed for a sector, never marked on the map: the journal
// gives a hint once the first page is found.
CHARACTERS.ilo = { name: 'Ilo', title: 'Gardener of Calder\'s Rest', color: '#b8e08a', icon: '❦' };
const PAGES = {
  haven: { x: 21, y: 87, hint: 'north-west of the colony, where the wall bends', text: '"They say everybody on Calder\'s Rest burned. I was in the cellar with the seed jars. When I came out there was nobody left to be angry with, so I took the apples and started walking. Ilo"' },
  glacius: { x: 27, y: 48.6, hint: 'on the far shore of the lake, out of the wind', text: '"Nothing grows on Glacius, they said. I told the tree about my sister. She always stole the best apple and left me the core. It has two leaves now. Ilo"' },
  verdant: { x: 58, y: 58, hint: 'on a rise between the camp and the jungle', text: '"A trader sold me her new name for a loaf of bread. She flies for the people who did it, and she does not know. I have written to her eleven times. I think they read her letters first. Ilo"' },
  kesh: { x: 51.4, y: 104, when: () => CV.still, hint: 'by the Last Well, where the convoy stops', text: '"I saw her ship today. Black wings, white belly, terrible landing. I waved like a fool until the sand got into my mouth. Sis, if you find one of these: I am not angry. I never was. Ilo"' },
  nocturne: { x: 40.4, y: 50.8, hint: 'close to the Black Citadel, where nobody would garden', text: '"It is always night here, so I read to this one instead. If they catch me, somebody else will have to water it. Whoever you are, thank you for stopping. Ilo"' },
  pyra: { x: 122, y: 34, hint: 'as close to the Void Gate as he dared', text: '"The last seed. I have put on the good coat, and I am going to ask every pilot on Pyra for her. If she comes past here first, tell her the trees are hers. All six. Ilo"' },
};
const pagesFound = () => (G.prog.pages || (G.prog.pages = []));
const iloHere = () => pagesFound().length >= Object.keys(PAGES).length;
Object.assign(WEAPONS, { ladder_pole: { id: 'ladder_pole', cls: 'spear', name: 'The Ladder Pole', tier: 5, price: 2600, space: true, from: 'Six pages, tied to six small trees. Somebody will want to thank you.', damage: 58, reach: 124, width: 20, cooldown: 0.38, knockback: 330, lifesteal: 0.09, shaft: '#8a5a34', tip: '#e8f2d8', glow: '#a8e07a', desc: 'Applewood from Calder\'s Rest, with two names carved in it. It gives back a little of what you lose.' } });

// Two people who may one day stand beside the first tree.
const ORCHARD = PAGES.haven;
NPCS.push(
  { id: 'ilo', zone: 'haven_outpost', dx: 0, dy: 0, when: iloHere, model: { figure: 'man', face: 'ilo', skin: '#b3805c', shirt: '#666a48', pants: '#43392c', hair: 'curly', hairColor: '#221812', beard: 'short', wear: ['jacket', 'belt'], over: '#666a48', trim: '#6d5537', under: '#b3a78f', build: { limbs: 0.3, nose: 0.6, cheeks: -0.4 } } },
  { id: 'magpie', zone: 'haven_outpost', dx: 0, dy: 0, when: () => (iloHere() || morningNow()) && seraHome(), model: { figure: 'woman', face: 'sera', skin: '#b3805c', shirt: '#b8b1a4', pants: '#2a2b30', hair: 'bob', hairColor: '#17130f', wear: ['jacket', 'scarf', 'belt'], over: '#2f3137', trim: '#94505f', build: { limbs: -0.1 } } });
function placeOrchard() {
  const z = ZONE_BY_ID.haven_outpost;
  for (const n of NPCS) if (n.id === 'ilo' || n.id === 'magpie') { const s = n.id === 'ilo' ? [1.5, 0.9] : [0.3, 1.7]; n.dx = (ORCHARD.x + s[0]) * PX - z.cx; n.dy = (ORCHARD.y + s[1]) * PX - z.cy; }
}

function appleTree(page) {
  const g = new THREE.Group(), def = DECOR_DEFS.tree, T = new THREE.Group();
  let leaves = null; const crown = new THREE.Box3(), size = 0.56; // the crown is the part that reaches highest: that is where the apples hang
  for (const p of def.parts) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = m.receiveShadow = true; T.add(m); p.geometry.computeBoundingBox(); if (crown.isEmpty() || p.geometry.boundingBox.max.y > crown.max.y) { crown.copy(p.geometry.boundingBox); leaves = p.geometry; } }
  T.scale.setScalar(size); g.add(T);
  const cc = crown.getCenter(new THREE.Vector3()).multiplyScalar(size), ch = crown.getSize(new THREE.Vector3()).multiplyScalar(size * 0.5);
  const red = mat('#ffffff', { rough: 0.38, vc: true }), wood = mat('#6b4a2e', { rough: 0.9, tex: 'bark' }), apples = new THREE.Group();
  const lp = leaves.attributes.position, li = leaves.index, ln = li ? li.count : lp.count, mid = []; for (let k = 0; k + 2 < ln; k += 3) { const v = [0, 1, 2].map(j => li ? li.getX(k + j) : k + j), c = f => (f(v[0]) + f(v[1]) + f(v[2])) / 3 * size; mid.push([c(j => lp.getX(j)), c(j => lp.getY(j)), c(j => lp.getZ(j))]); } // the middles of the leaf cards: their corners are cut away
  for (let i = 0; i < 13; i++) { // each hangs on the outermost leaf in its direction, half in front of it: the crown is not round, and an apple beside it hangs in the air
    const a = i * 2.4, e = -0.62 + (i * 5 % 13) / 13 * 1.0, r = Math.sqrt(1 - e * e), d = new THREE.Vector3(Math.cos(a) * ch.x * r, ch.y * e, Math.sin(a) * ch.z * r).normalize(); let best = -1e9, at = null;
    for (const m of mid) { const x = m[0] - cc.x, y = m[1] - cc.y, z = m[2] - cc.z, out = x * d.x + y * d.y + z * d.z, off = Math.sqrt(Math.max(0, x * x + y * y + z * z - out * out)), k = out - 1.6 * off; if (k > best) { best = k; at = m; } }
    if (at) mesh(geo('apple', () => floraApple().scale(0.05, 0.05, 0.05)), red, at[0] + d.x * 0.045, at[1] + d.y * 0.02 - 0.03, at[2] + d.z * 0.045, apples);
  }
  for (const [x, z] of [[0.55, 0.35], [-0.3, 0.6]]) mesh(geo('apple', () => floraApple().scale(0.05, 0.05, 0.05)), red, x, 0.06, z, apples);
  // A low fence of sticks, so that nobody steps on it.
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; const m = mesh(geo('stick', () => new THREE.CylinderGeometry(0.018, 0.024, 0.42, 5)), wood, Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95, apples); m.rotation.set(Math.sin(i * 3) * 0.16, 0, Math.cos(i * 5) * 0.16); }
  g.add(packParts(apples));
  if (page) { const f = mesh(geo('page', () => new THREE.PlaneGeometry(0.2, 0.27)), new THREE.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.9, side: THREE.DoubleSide, emissive: '#6a5a34', emissiveIntensity: 0.5 }), 0.2, 0.62, 0.2, g); f.rotation.y = 0.6; g.userData.page = f; g.userData.light = glow('#ffe2a8', 1.1, 0.2, 0.62, 0.24, g, 0.4); }
  return g;
}
function updateLetters() {
  if (!PAGES[G.planet.id]) return; // Earth has no page of the book
  const q = PAGES[G.planet.id], p = G.player, key = G.planet.id + pagesFound().length + (iloHere() ? '!' : '');
  if (R.lettersKey !== key || (R.letters && !R.letters.parent)) {
    if (R.letters) R.world.remove(R.letters);
    R.lettersKey = key; R.letters = new THREE.Group();
    const t = appleTree(!pagesFound().includes(G.planet.id)); t.position.set(q.x, 0, q.y); R.letters.add(t); R.letters.userData.t = t;
    R.world.add(R.letters);
  }
  const f = R.letters.userData.t.userData.page; if (f) f.rotation.z = Math.sin(G.time * 2.3) * 0.12;
  const there = !q.when || q.when(); R.letters.visible = there; if (!there || G.prologue || G.cine || G.dialogue || pagesFound().includes(G.planet.id)) return;
  if (dist(p.x, p.y, q.x * PX, q.y * PX) < 120 && !G.enemies.some(e => e.aware && !e.dead && dist(e.x, e.y, p.x, p.y) < 700)) findPage(G.planet.id);
}
function findPage(id) {
  const l = pagesFound(); l.push(id); const n = l.length, all = Object.keys(PAGES).length;
  G.prog.vigor = (G.prog.vigor || 0) + 5; G.player.hp = maxHp();
  placeCard(`A page on an apple tree, ${n} of ${all}`, n === 1 ? 'Somebody was here before you' : 'Ilo\'s apple tree', PAGES[id].text, n < all ? '+5 health, for good. There are more: see the journal' : '+5 health, for good. That was the last one');
  sfx('quest'); saveGame();
  if (n >= all) setTimeout(() => { if (G.running && !G.dialogue && !G.cine) playDialogue(allPages(), saveGame); }, 7600);
}
function allPages() {
  if (seraLost()) return [['aria', 'Six trees and six pages, {name}. You know whose brother he is.'], ['aria', 'I kept her channel open. May I read them into it? All of them?'], ['aria', '...'], ['aria', 'Thank you. There is one more thing. A man in a good coat has just asked for a bed in Haven Colony.']];
  if (seraHome()) return [['magpie', '{name}? ARIA sent me a picture of that page. That is his handwriting. His apples were always bigger than his letters.'], ['magpie', 'He walked. Behind me, all this way. And I never once looked down.'], ['aria', 'A man in a good coat has just asked for a bed in Haven Colony.'], ['magpie', '... Race you.']];
  return [['aria', 'Six trees and six pages. He has been following one pilot from world to world.'], ['aria', 'A man in a good coat has just asked for a bed in Haven Colony, {name}. You should meet him.']];
}
function letterTalk(id) {
  if (seraHome()) CHARACTERS.magpie.title = 'Your wingmate';
  if (id !== 'ilo' && id !== 'magpie') return false;
  if (id === 'magpie' && (!iloHere() || morningNow())) { playDialogue([['magpie', 'Sit down, wingmate. I saved you the big bowl.']]); return true; } // she came for the soup
  const first = !storyFlag('ilo_met');
  if (first) {
    const gift = 'This was the ladder pole of the oldest tree on Calder\'s Rest. We carved our names in it.';
    playDialogue(seraHome() ? [['ilo', 'You are {name}. You are the one who picked up my letters.'], ['magpie', 'All six. I was going to be so angry with him. I had a speech.'], ['ilo', 'She cried into the soup.'], ['magpie', 'It was hot soup.'], ['ilo', `${gift} Take it. We do not need the names any more. We have each other to shout at.`]]
      : seraLost() ? [['ilo', 'You are {name}. You flew with her.'], ['ilo', 'Did she know? That I was not angry?'], ['aria', 'I read her your pages, Ilo. All six, twice. The channel was open the whole time.'], ['ilo', 'Good. ... Good.'], ['ilo', `${gift} You carry it. I will stay here and plant the seventh.`]]
      : [['ilo', 'So you are the one who found my pages. Then you are on the same road as my sister. She flies for the wrong people, and much too fast.'], ['ilo', 'If you meet a ship with black wings, do not shoot it too hard.'], ['ilo', `${gift} Show it to her. She will know.`]],
    () => { G.prog.story.flags.ilo_met = true; grantWeapon('ladder_pole'); saveGame(); });
    return true;
  }
  playDialogue([id === 'magpie' ? ['magpie', pick(['He wants me to water things. Me.', 'I counted. Six worlds, on foot. He does not even like walking.', 'The best apple is mine. That is the rule.'])]
    : ['ilo', pick(seraLost() ? ['It has a new leaf this morning. I told her.', 'Sit, if you like. It is good to have company under a tree.'] : ['It has a new leaf this morning.', 'Haven has good soil. A bit too much scrap in it.', 'Take one. Not that one. That one is hers.'])]]);
  return true;
}
function lettersJournal() {
  const l = pagesFound(); if (!l.length) return '';
  return Object.keys(PAGES).map(id => `<div class="j-step${l.includes(id) ? ' done' : ''}"><div class="j-title">${esc(PLANET_BY_ID[id].name)}</div><div class="j-how">${esc(l.includes(id) ? PAGES[id].text : `An apple tree, ${PAGES[id].hint}.`)}</div></div>`).join('') + (iloHere() ? `<div class="j-step"><div class="j-how">${storyFlag('ilo_met') ? 'Ilo looks after the first tree, north-west of Haven Colony.' : 'A man in a good coat is waiting beside the first tree, north-west of Haven Colony.'}</div></div>` : '');
}
