// Every line somebody says out loud, with an id that does not depend on its place in a table: who + a short hash of the
// ENGLISH text with {name} left in (the same sum as voiceId() in js/voice.js). Change a text and it asks for a new recording.
//   node tools/voices/lines.js            write tools/voices/lines.json and report ids that are new or orphaned
//   node tools/voices/lines.js --check    report only; ends with an error if a recording is missing
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), OUT = path.join(__dirname, 'lines.json');
const sum = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); };
const idOf = (who, text) => who + '_' + sum(text);
const WHO = 'aria mira tobi voss brann oren nalu kiri zara ves lio ilse dex raxa shade magpie ilo docent tock dob ottoline minna'.split(' ').concat('colette basile odile marius sana pym tosca aldo emile haru leonie radio sleeper awa yanis bakary ines deniz lurdes kim bus'.split(' ')); // the second half: Earth (js/earthwords.js, js/earthyear.js); its street is in gaps.js
// Texts put together while the game runs: what can stand in the gap. [start of the text, [every value]]. A gap that is not listed here is reported.
const GAPS = require('./gaps.js');
const lines = new Map(), odd = [];
const add = (who, text, place) => { if (!/[a-z]{2}/i.test(text) || /^[a-z_]+$/.test(text)) return; /* ['dob', 'hush'] is a name beside a name, not a line */ const id = idOf(who, text); if (!lines.has(id)) lines.set(id, { id, who, text, place }); };
const plain = q => Function('"use strict";return ' + q)(); // a quoted text, with its escapes
const STR = String.raw`'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"`, TPL = '`(?:[^`\\\\]|\\\\.)*`';
function take(who, raw, place) {
  if (raw[0] !== '`' || !raw.includes('${')) return add(who, plain(raw), place);
  const list = GAPS.texts(raw.slice(1, -1)); if (!list) { odd.push(`${place}  ${who}: ${raw}`); return; }
  for (const t of list) add(who, t, place);
}
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').replace(/^const FACE_LIST = .*$/m, '') /* the names on the page of faces, nobody says them */, at = i => `${f}:${src.slice(0, i).split('\n').length}`;
  // ['who', 'text'] and the remarks ['what is in your hand', 'who', 'text'], also with pick([...]) or a choice of texts; say('who', 'text') in a film; ['who', late ? 'text' : 'text']
  const re = new RegExp(String.raw`(?:\[(?:'[\w:]+', )?|(\w\())'(${WHO.join('|')})', (?:[\w.!]+ \? (${STR}) : )?(${STR}|${TPL}|pick\()`, 'g'); let q;
  while ((q = re.exec(src))) {
    const m = [q[0], q[2], q[4]]; m.index = q.index; if (q[1] && !/[ .!?]/.test(q[4])) continue; if (q[3]) take(m[1], q[3], at(m.index));
    if (m[2] !== 'pick(') { take(m[1], m[2], at(m.index)); continue; }
    let d = 1, i = re.lastIndex; while (d && i < src.length) { const c = src[i]; if (c === "'") { const s = new RegExp(STR, 'y'); s.lastIndex = i; s.exec(src); i = s.lastIndex; continue; } d += c === '(' ? 1 : c === ')' ? -1 : 0; i++; }
    for (const s of src.slice(re.lastIndex, i).match(new RegExp(STR, 'g')) || []) take(m[1], s, at(m.index));
  }
}
for (const [who, text, place] of GAPS.also(ROOT)) add(who, text, place); // lines whose speaker is not written beside them
const all = [...lines.values()], had = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
const packed = path.join(ROOT, 'assets/voices.js'), have = fs.existsSync(packed) ? new Set(Object.keys(Function('window', fs.readFileSync(packed, 'utf8') + ';return window.VOICE_INDEX')({}).lines)) : new Set();
const was = new Set(had.map(l => l.id)), news = all.filter(l => !was.has(l.id)), gone = had.filter(l => !lines.has(l.id)), dumb = all.filter(l => !have.has(l.id)), orphans = [...have].filter(id => !lines.has(id));
if (!process.argv.includes('--check')) fs.writeFileSync(OUT, '[\n' + all.map(l => JSON.stringify(l)).join(',\n') + '\n]\n');
const n = {}; for (const l of all) n[l.who] = (n[l.who] || 0) + 1;
console.log(`${all.length} lines, ${all.reduce((s, l) => s + l.text.length, 0)} letters, ${all.filter(l => l.text.includes('{name}')).length} with {name}`); console.log(Object.entries(n).sort((a, b) => b[1] - a[1]).map(q => q.join(' ')).join(', '));
for (const l of news.slice(0, had.length ? 99 : 0)) console.log('NEW      ' + l.id + '  ' + l.text); for (const l of gone) console.log('GONE     ' + l.id + '  ' + l.text);
console.log(`${dumb.length} without a recording, ${orphans.length} recordings nobody says any more`); if (have.size) for (const l of dumb) console.log('SILENT   ' + l.id + '  ' + l.place + '  ' + l.text); for (const id of orphans) console.log('ORPHAN   ' + id);
for (const o of odd) console.log('UNKNOWN GAP  ' + o);
if (process.argv.includes('--check') && (dumb.length || odd.length)) process.exit(1);
