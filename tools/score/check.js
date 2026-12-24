// Reads js/scorebook.js without a browser and checks what is written: node tools/score/check.js [piece]
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '../..');
const src = fs.readFileSync(root + '/js/score.js', 'utf8'), players = src.slice(src.indexOf('const PLAYERS'), src.indexOf('const SCORE = '));
const box = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)), console }; vm.createContext(box);
const dark = fs.readFileSync(root + '/js/score11.js', 'utf8'); // the pieces only, not the part that talks to the game
vm.runInContext(fs.readFileSync(root + '/js/scorebook.js', 'utf8') + players + dark.slice(0, dark.indexOf('// ---------- What the game asks for')) + ';this.API = { SCOREBOOK, scorePiece, PLAYERS };', box);
const { SCOREBOOK, scorePiece, PLAYERS } = box.API, NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const ranges = {}, bank = process.env.BANK ? JSON.parse(fs.readFileSync(process.env.BANK, 'utf8').replace(/^[\s\S]*?ORCHESTRA = /, '').replace(/;\s*$/, '')) : null;
if (process.env.JSON_OUT) { const o = {}; for (const k in SCOREBOOK) { const q = scorePiece(k), P = q.parts; o[k] = Object.assign({}, q, { layers: q.layers.map(l => l.map(e => ({ i: P[e.p].i, b: e.b, d: e.d, n: e.n, v: e.v }))) }); } fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(o)); process.exit(0); } // for measure.py
let bad = 0; const used = new Set();
for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(SCOREBOOK)) {
  const p = scorePiece(name), secs = p.beats * 60 / p.bpm, notes = p.layers.map(l => l.length);
  let clash = 0, tones = 0, inChord = 0; const list = [];
  for (const m of p.lines) for (const h of p.harmony) { // every melody note against every chord it lies on
    const a = Math.max(m.b, h.b), b = Math.min(m.b + m.d, h.b + h.d); if (b - a < 0.5) continue; tones += b - a; const pc = ((m.n - p.tr) % 12 + 12) % 12;
    if (h.pcs.includes(pc)) inChord += b - a; else if (b - a >= 2) { clash++; list.push(`${NAMES[pc]} on ${h.name} at bar ${h.b / 4 + 1}`); }
  }
  for (const l of p.layers) for (const e of l) { const i = p.parts[e.p].i; used.add(i); if (!PLAYERS[i]) { console.log('NO PLAYER', i); bad++; } if (!(e.v >= 0 && e.v <= 1.01) || !(e.d > 0) || !Number.isFinite(e.n) || e.b < 0 || e.b >= p.beats + 1e-6) { console.log('BAD EVENT', name, i, e); bad++; if (bad > 12) process.exit(1); } const r = ranges[i] = ranges[i] || [999, 0]; if (e.n !== 60) { r[0] = Math.min(r[0], e.n); r[1] = Math.max(r[1], e.n); } }
  // the most notes sounding together, tails included
  const pts = []; for (const l of p.layers) for (const e of l) { const s = e.b * 60 / p.bpm; pts.push([s, 1], [s + Math.max(e.d * 60 / p.bpm, 0.3) + 0.45, -1]); } pts.sort((x, y) => x[0] - y[0] || x[1] - y[1]); let n = 0, top = 0; for (const q of pts) { n += q[1]; top = Math.max(top, n); }
  // Held notes a semitone (or a minor ninth) apart that the chord does not ask for: the most likely way to sound wrong.
  const held = p.layers.flat().filter(e => e.d >= 1.5 && !['tick', 'gong', 'moan'].includes(p.parts[e.p].i) && e.n !== 60).sort((a, b) => a.b - b.b); let rub = 0; const where = {};
  for (let i = 0; i < held.length; i++) for (let j = i + 1; j < held.length && held[j].b < held[i].b + held[i].d; j++) { const a = held[i], b = held[j], t = Math.min(a.b + a.d, b.b + b.d) - b.b, gap = Math.abs(a.n - b.n); if (t < 1 || (gap !== 1 && gap !== 13)) continue; const h = p.harmony.find(q => b.b >= q.b - 0.01 && b.b < q.b + q.d - 0.01), pc = x => ((x.n - p.tr) % 12 + 12) % 12; if (h.pcs.includes(pc(a)) && h.pcs.includes(pc(b))) continue; rub += t; const k = `${p.parts[a.p].i} ${NAMES[pc(a)]} / ${p.parts[b.p].i} ${NAMES[pc(b)]} on ${h.name} bar ${Math.floor(b.b / 4) + 1}`; where[k] = (where[k] || 0) + t; }
  if (process.env.RUBS) console.log('  rubs', rub.toFixed(0), 'beats:', Object.entries(where).sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => x[0] + ' (' + x[1].toFixed(0) + ')').join('; '));
  console.log(`${name.padEnd(10)} ${String(p.bpm).padStart(3)} bpm ${String(p.beats / 4).padStart(3)} bars ${secs.toFixed(0).padStart(4)} s  notes ${notes.join('/')}  parts ${p.parts.length}  most at once ${top}  melody in chord ${(100 * inChord / (tones || 1)).toFixed(0)} %${clash ? '  LONG NON-CHORD: ' + [...new Set(list)].join('; ') : ''}`);
}
console.log('unused:', Object.keys(PLAYERS).filter(i => !used.has(i)).join(' ') || 'none', ' bad events:', bad);
for (const i in ranges) { const r = ranges[i]; if (r[0] > r[1]) continue; let t = `${i} ${r[0]}-${r[1]}`; if (bank) { const k = bank[i].n.map(n => n.r); t += ` samples ${Math.min(...k).toFixed(0)}-${Math.max(...k).toFixed(0)}`; if (r[0] < Math.min(...k) - 7 || r[1] > Math.max(...k) + 8) t += '  <-- far from its samples'; } console.log('  ' + t); }
