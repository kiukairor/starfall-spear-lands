// What tools/voices/lines.js cannot read off the page: texts put together while the game runs, and lines whose speaker is not written beside them.
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
// The weapon table is plain data: run the two files that make it.
const box = vm.createContext({ console, Math, Object, window: {}, document: { addEventListener() {} } });
let WEAPONS = {}; try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8') + ';this.W = WEAPONS;', box); WEAPONS = box.W; } catch (e) { console.log('data.js did not run: ' + e.message); }
const space = fs.readFileSync(path.join(ROOT, 'js/space.js'), 'utf8'), nameOf = {}; for (const m of space.matchAll(/^  (\w+): \{ cls: '\w+',[^\n]*? name: ('(?:[^'\\]|\\.)*')/gm)) nameOf[m[1]] = eval(m[2]);
const prizes = [...space.matchAll(/reward: '(\w+)', pay/g)].map(m => nameOf[m[1]]);
const gift = eval(/const gift = ('(?:[^'\\]|\\.)*')/.exec(fs.readFileSync(path.join(ROOT, 'js/letters.js'), 'utf8'))[1]);
// Any old weapon can lead to that line: every name leads to the same recording (its spoken wording leaves the name out).
const blades = Object.values(WEAPONS).filter(w => w.cls !== 'gun').map(w => w.name.toLowerCase());
const FILL = { 'w.name.toLowerCase()': blades, 'WEAPONS[owed.reward].name': prizes, gift: [gift], "lost ? '' : ' They have made your nose too big.'": ['', ' They have made your nose too big.'] };
exports.texts = t => { const m = /\$\{([^}]*)\}/.exec(t); if (!m) return [t.replace(/\\(.)/g, '$1')]; const l = FILL[m[1]]; return l && l.length ? l.flatMap(v => exports.texts(t.slice(0, m.index) + v + t.slice(m.index + m[0].length))) : null; };
exports.also = root => {
  const story = fs.readFileSync(path.join(root, 'js/story.js'), 'utf8'), out = [], grab = (re, s = story) => { const m = re.exec(s); if (!m) throw new Error('lines.js: no longer in the source: ' + re); return Function('return ' + m[1])(); };
  for (const t of grab(/const STORY_INTRO = (\[[\s\S]*?\n\]);/)) out.push(['aria', t, 'story.js: replay of the opening']);
  const greet = grab(/playDialogue\(\[\[npcId, pick\((\[.*?\])\)\]\]\)/); for (const id of 'mira tobi brann oren nalu kiri zara ves lio ilse dex'.split(' ')) for (const t of greet) out.push([id, t, 'story.js: greeting']);
  const m = /playDialogue\(\[\[storyFlag\('aria'\) \? 'aria' : 'mira', storyFlag\('aria'\) \? ('(?:[^'\\]|\\.)*') : ('(?:[^'\\]|\\.)*')/.exec(story); if (!m) throw new Error('lines.js: the wreck'); out.push(['aria', eval(m[1]), 'story.js: the wreck'], ['mira', eval(m[2]), 'story.js: the wreck']);
  const crack = grab(/const CRACK_LINES = (\{.*?\});/, fs.readFileSync(path.join(root, 'js/anomaly.js'), 'utf8')); for (const k in crack) out.push(['aria', crack[k], 'anomaly.js: a crack grows']);
  if (fs.existsSync(path.join(root, 'js/earthwords.js'))) out.push(...street(root, grab));
  const call = /Voice\.tell\(npc\.id, ('(?:[^'\\]|\\.)*')\)/.exec(fs.readFileSync(path.join(root, 'js/guide.js'), 'utf8')); if (call) for (const id of 'mira tobi brann oren nalu kiri zara ves lio ilse dex ilo'.split(' ')) out.push([id, eval(call[1]), 'guide.js: whoever wants you calls once']);
  return out;
};
// The street of Earth. A line of the pools is said by whoever stands there: recorded by a man (street1) and by a woman (street2). A passenger is one
// person for the whole ride: street3 a man, street4 a woman (js/fares.js). What is left belongs to one figure: street.
function street(root, grab) {
  const read = f => fs.readFileSync(path.join(root, 'js', f), 'utf8'), EW = Function('CHARACTERS', read('earthwords.js') + ';return EW')({}), mood = read('earthmood.js'), fares = read('fares.js'), at = 'earthwords.js: the street', out = [];
  const pools = new Set([...Object.values(grab(/const EARTH_POOLS = (\{[\s\S]*?\n\});/, mood)).flat(), ...grab(/const PIECE_LINE = (\[.*?\]);/, mood).filter(Boolean), ...[...read('earthtale.js').matchAll(/way: '(E\d+)'/g)].map(m => m[1])]);
  const ride = /lines: woman \? shuffled\(\[(.*?)\]\) : \[(.*?)\],/.exec(fares), ids = s => [...s.matchAll(/E\d+/g)].map(m => m[0]); if (!ride) throw new Error('gaps.js: the passengers of js/fares.js');
  const own = { street4: new Set(['E073', 'E079', 'E080', ...ids(ride[1])]), street3: new Set(['E073', 'E079', 'E080', ...ids(ride[2])]) };
  for (const id of pools) for (const who of ['street1', 'street2']) out.push([who, EW[id][1], at]);
  for (const who in own) { for (const id of own[who]) out.push([who, EW[id][1], at]); for (const [k, name] of grab(/const FARE_PLACES = (\[.*?\]);\n/, fares)) if (k !== 'market') out.push([who, name[0].toUpperCase() + name.slice(1) + ', please.', at]); }
  for (const id in EW) if (EW[id][0] === 'street' && !pools.has(id) && !own.street3.has(id) && !own.street4.has(id)) out.push(['street', EW[id][1], at]);
  if (fs.existsSync(path.join(root, 'js/earthyear.js'))) { // the people of today: their pools like the others; the father, the rider, Olivier and Samia are one figure each ('street', v in say.js)
    const { EW: Y, YEAR_POOLS: P } = Function('CHARACTERS', 'EW', read('earthyear.js') + ';return { EW, YEAR_POOLS }')({}, {}), any = new Set(Object.values(P).flat()), here = 'earthyear.js: the street';
    for (const id in Y) if (Y[id][0] === 'street') for (const who of any.has(id) ? ['street1', 'street2'] : ['street']) out.push([who, Y[id][1], here]);
  }
  return out;
}
