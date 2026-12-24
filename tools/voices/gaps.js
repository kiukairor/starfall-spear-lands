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
  const call = /Voice\.tell\(npc\.id, ('(?:[^'\\]|\\.)*')\)/.exec(fs.readFileSync(path.join(root, 'js/guide.js'), 'utf8')); if (call) for (const id of 'mira tobi brann oren nalu kiri zara ves lio ilse dex ilo'.split(' ')) out.push([id, eval(call[1]), 'guide.js: whoever wants you calls once']);
  return out;
};
