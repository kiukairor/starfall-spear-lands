// The music of the game, written down. js/score.js plays it.
//
// Everything grows out of one motif of five notes, D A G E F: a leap up, then a fall that stops one step short of home. Its
// rhythm (3 1 4 1 3) is the same from both ends. Read backwards (F E G A D) it is the motif of time, and the two fit together
// note against note, so the finale can play them at once. Turned upside down (D G A C Bb) it belongs to the giants and the
// bosses. In the lament the last note is missing until the very end; in the victory F becomes F sharp.
//
// Every piece is written around D and moved by `tr` semitones. A piece has three layers that share one harmony, so they can
// come and go on any beat: 0 calm, 1 tension, 2 fight.

const SCALE_MINOR = [2, 4, 5, 7, 9, 10, 0]; // pitch classes of D minor
const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = s => (NOTE_PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
const pitchOf = s => pcOf(s) + 12 * (+s.slice(-1) + 1) + (s.startsWith('Cb') ? -12 : 0);
const CHORD_KINDS = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], sus4: [0, 5, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 14], 6: [0, 4, 7, 9], '7sus4': [0, 5, 7, 10] };
function readChord(s) { const [body, low] = s.split('/'), m = /^([A-G][#b]?)(.*)$/.exec(body), root = pcOf(m[1]), pcs = CHORD_KINDS[m[2]].map(i => (root + i) % 12); return { name: s, root, pcs, bass: low ? pcOf(low) : root }; }
const above = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12; // the lowest note of this name from `lo` up

// How loud each layer is at calm, tension and fight. More players, each a little softer: a fight must leave room for its sounds.
const MIXES = { land: [[1, 0, 0], [0.9, 1, 0], [0.62, 0.78, 0.92]], phases: [[1, 0, 0], [0.8, 0.8, 0], [0.68, 0.68, 0.68]] };

// Who gives up the seat when there are more notes than voices: so many places before the last one is taken. Below zero: always comes in.
// Runs in the background first, then the second half of the choir, then who only doubles the tune. The tune, its bass and the great drum always sound.
const seatRank = (i, o) => (i === 'giant' || o.key ? -8 : o.fill ? 8 : /men(ah|oo)2|chant2/.test(i) ? 6 : o.lead === false && !o.lay ? 3 : 0);
class Sheet {
  constructor({ bpm, tr = 0, loop = true, mix = 'land', vol = 1, meter = 4, hall, dyn, phrase }) { Object.assign(this, { bpm, tr, loop, vol, m: meter, hall, dyn, phrase, mix: MIXES[mix], parts: [], ev: MIXES[mix][0].map(() => []), at: 0, marks: [], bars: [], lines: [] }); }
  part(i, o) { const lay = o.lay || 0; let k = this.parts.findIndex(p => p.i === i && p.lay === lay && p.pan === o.pan && p.lp === o.lp); if (k < 0) k = this.parts.push({ i, lay, pan: o.pan, lp: o.lp, send: o.send }) - 1; return k; }
  put(i, o, b, d, n, v, w) { this.ev[o.lay || 0].push({ p: this.part(i, o), b, d, n: n + (o.fixed ? 0 : this.tr), v, w, r: seatRank(i, o) }); }
  // A passage: how many bars, its chords (repeated if it is longer), and what is played.
  sec(bars, chords, write, { mark = false } = {}) {
    const list = chords.split('|').map(s => s.trim().split(/\s+/)), S = Object.create(Passage); S.B = this; S.from = this.at; S.len = bars * this.m; S.ch = [];
    for (let b = 0; b < bars; b++) { const end = (b + 1) * this.m; let t = b * this.m; const l = list[b % list.length]; l.forEach((c, i) => { const [n, d] = c.split(':'), len = d ? +d : end - t; S.ch.push(Object.assign(readChord(n), { b: t, d: len })); t += len; if (i === l.length - 1 && t !== end) throw new Error('Bar does not add up: ' + l.join(' ')); }); }
    if (mark) this.marks.push(this.at); this.bars.push(...S.ch.map(c => ({ b: c.b + S.from, d: c.d, name: c.name, pcs: c.pcs, bass: c.bass })));
    write(S); this.at += S.len; return this;
  }
  done(name) { for (const l of this.ev) l.sort((x, y) => x.b - y.b); return { name, bpm: this.bpm, tr: this.tr, vol: this.vol, loop: this.loop, mix: this.mix, parts: this.parts, layers: this.ev, beats: this.at, meter: this.m, hall: this.hall, dyn: this.dyn, phrase: this.phrase || this.m * 4, marks: this.marks.length ? this.marks : [0], harmony: this.bars, lines: this.lines }; }
}
// Options everywhere: v loudness, or [start, end] over the passage; lay layer; from and to in bars.
const Passage = {
  vol(v, b) { return typeof v === 'function' ? v(b) : Array.isArray(v) ? v[0] + (v[1] - v[0]) * clamp(b / this.len, 0, 1) : v; },
  chordAt(b) { let c = this.ch[0]; for (const q of this.ch) if (q.b <= b + 1e-6) c = q; return c; },
  inside(b, o) { return b >= (o.from || 0) * this.B.m - 1e-6 && b < (o.to === undefined ? this.len : o.to * this.B.m) - 1e-6; },
  // Held chords. The voices move as little as they can from one chord to the next; common notes stay down.
  pad(i, o) {
    const { lo = 55, hi = 74, n = 3, v = 0.4 } = o, held = []; let last = null;
    for (const c of this.ch) {
      if (!this.inside(c.b, o)) continue; const ups = []; for (let p = lo; p <= hi; p++) if (c.pcs.includes(((p % 12) + 12) % 12)) ups.push(p);
      let best = null, cost = 1e9; for (let k = 0; k + n <= ups.length; k++) for (let sk = 0; sk < (n > 1 && k + n < ups.length ? 2 : 1); sk++) { const set = sk ? [...ups.slice(k, k + n - 1), ups[k + n]] : ups.slice(k, k + n), third = n < 3 || set.some(p => p % 12 === c.pcs[1] % 12) ? 0 : 6, q = third + (last ? set.reduce((s, p, j) => s + Math.abs(p - last[j]), 0) : Math.abs(set[0] + set[n - 1] - lo - hi)); if (q < cost) { cost = q; best = set; } }
      if (!best) continue; last = best;
      for (let j = held.length; j--;) if (!best.includes(held[j].n) || held[j].b + held[j].d < c.b - 0.01 || held[j].d >= 8 || o.wave && c.b % o.wave < 0.01) { this.B.put(i, o, this.from + held[j].b, held[j].d, held[j].n, this.vol(v, held[j].b), this.vol(v, held[j].b + held[j].d - (o.wave ? 0.01 : 0))); held.splice(j, 1); }
      for (const p of best) { const h = held.find(x => x.n === p); if (h) h.d += c.d; else held.push({ n: p, b: c.b, d: c.d }); }
    }
    for (const h of held) this.B.put(i, o, this.from + h.b, h.d, h.n, this.vol(v, h.b), this.vol(v, h.b + h.d - (o.wave ? 0.01 : 0))); return this;
  },
  // The bass note of each chord, held (no pattern) or in a pattern of eighths: x loud, o soft, . rest, 5 the fifth.
  bass(i, o) {
    const { lo = 28, v = 0.5, pat, rate = 0.5 } = o; if (!o.lay && !o.fill) o = Object.assign({ key: 1 }, o);
    if (!pat) { for (const c of this.ch) if (this.inside(c.b, o)) this.B.put(i, o, this.from + c.b, c.d, above(c.bass, lo), this.vol(v, c.b), this.vol(v, c.b + c.d)); return this; }
    for (let k = 0, b = 0; b < this.len - 1e-6; k++, b = k * rate) { const x = pat[k % pat.length]; if (x === '.' || !this.inside(b, o)) continue; const c = this.chordAt(b); this.B.put(i, o, this.from + b, rate, above(x === '5' ? c.pcs[2] ?? c.pcs[1] : c.bass, lo), this.vol(v, b) * (x === 'o' ? 0.6 : 1)); } return this;
  },
  // An ostinato from the motif itself: root, fifth, fourth, second, third of whatever chord is lying there. Five notes against
  // four beats, so the accent never falls on the same note twice in a row.
  ost(i, o) {
    const { lo = 50, v = 0.4, rate = 0.25, pat = [0, 4, 3, 1, 2], gap } = o, scale = o.scale || SCALE_MINOR;
    for (let k = 0, b = 0; b < this.len - 1e-6; k++, b = k * rate) {
      if (!this.inside(b, o) || (gap && gap[k % gap.length] === '.')) continue; const c = this.chordAt(b), have = new Set(scale);
      for (const p of c.pcs) if (!have.has(p)) { for (const q of [(p + 1) % 12, (p + 11) % 12]) if (have.has(q) && !c.pcs.includes(q)) { have.delete(q); break; } have.add(p); }
      const step = pat[k % pat.length], base = above(c.root, lo), ladder = []; for (let p = base; ladder.length < 9; p++) if (have.has(p % 12)) ladder.push(p);
      this.B.put(i, o, this.from + b, o.d || rate, ladder[step], this.vol(v, b) * (Math.abs(b % 1) < 1e-6 ? 1 : Math.abs(b % 0.5) < 1e-6 ? 0.8 : 0.68));
    } return this;
  },
  // Broken chords: pat counts up through the notes of the chord from `lo`.
  arp(i, o) {
    const { lo = 50, v = 0.4, rate = 0.5, pat = [0, 1, 2, 3, 2, 1] } = o;
    for (let k = 0, b = 0; b < this.len - 1e-6; k++, b = k * rate) { const s = pat[k % pat.length]; if (s < 0 || !this.inside(b, o)) continue; const c = this.chordAt(b), l = []; for (let p = lo; l.length < 8; p++) if (c.pcs.includes(p % 12)) l.push(p); this.B.put(i, o, this.from + b, o.d || rate * 2, l[s], this.vol(v, b) * (Math.abs(b % 1) < 1e-6 ? 1 : 0.8)); } return this;
  },
  // A melody: 'D4:3 A4:1 -:2'. oct moves it by octaves, at starts it later (in beats).
  line(i, notes, o) {
    if (o.lead !== false) o = Object.assign({ key: 1 }, o);
    let b = o.at || 0; for (const w of notes.trim().split(/\s+/)) { const [n, d] = w.split(':'); if (n !== '-' && this.inside(b, o)) { const p = pitchOf(n) + 12 * (o.oct || 0), v = this.vol(o.v || 0.6, b); this.B.put(i, o, this.from + b, +d * 0.98, p, v, o.fall ? v * 0.55 : v); if (o.lead !== false) this.B.lines.push({ b: this.from + b, d: +d, n: p + this.B.tr, lay: o.lay || 0, i }); } b += +d; } return this;
  },
  // Drums in sixteenths: X accent, x beat, o ghost.
  drum(i, pat, o) { const { v = 0.6, rate = 0.25, n = 60 } = o, p = pat.replace(/\s/g, ''); for (let k = 0, b = 0; b < this.len - 1e-6; k++, b = k * rate) { const x = p[k % p.length]; if (x !== '.' && this.inside(b, o)) this.B.put(i, Object.assign({ fixed: true }, o), this.from + b, rate, n, this.vol(v, b) * (x === 'X' ? 1 : x === 'x' ? 0.75 : 0.42)); } return this; },
  timp(pat, o) { const { v = 0.6, rate = 0.5 } = o, p = pat.replace(/\s/g, ''); for (let k = 0, b = 0; b < this.len - 1e-6; k++, b = k * rate) { const x = p[k % p.length]; if (x !== '.' && this.inside(b, o)) { const c = this.chordAt(b); this.B.put('timpani', o, this.from + b, rate, above(c.bass, 43), this.vol(v, b) * (x === 'x' ? 1 : 0.55)); } } return this; },
  hit(i, b, o = {}) { this.B.put(i, Object.assign({ fixed: o.n === undefined }, o), this.from + b, o.d || 1, o.n || 60, o.v || 0.6); return this; },
  // Up to a peak at beat b: cymbal and drum roll over `d` beats.
  rise(b, d, v = 0.7, lay = 0) { this.B.put('timproll', { lay }, this.from + b - d, d, above(this.chordAt(b - 0.1).root, 43), 0.04, v); this.B.ev[lay].push({ p: this.B.part('cymswell', { lay }), b: Math.max(0, this.from + b - 2.9 * this.B.bpm / 60), d: 4, n: 60, v: v * 0.9 }); return this; },
  // The two upper layers for any passage: tension on the low strings, then the fight on top of it.
  battle({ kit = 'x..x..x.x..x..x.', ost = 'cellispic', olo = 45, hit = 'X.....X.....X...', v = 1, anvil, dar } = {}) {
    const n = this.len / 4;
    this.bass('bassspic', { lay: 1, pat: 'xoxoxoxx', v: 0.42 * v, lo: 28 }).pad('violins', { lay: 1, lo: 74, hi: 86, n: 1, v: 0.2 * v }).timp('x.......o.......', { lay: 1, v: 0.3 * v }).drum('tick', 'x...o...', { lay: 1, v: 0.5, rate: 0.5 });
    this.ost(ost, { lay: 2, lo: olo, v: 0.62 * v }).ost('violaspic', { lay: 2, lo: olo + 12, v: 0.36 * v, pat: [0, 2, 4, 2] });
    this.drum('bassdrum', kit, { lay: 2, v: 0.62 * v }).drum('tom', '......o.....o.xx', { lay: 2, v: 0.42 * v }).drum('snare', '....x..o....x.oo', { lay: 2, v: 0.34 * v });
    for (const c of this.ch) { this.B.put('trombonestac', { lay: 2 }, this.from + c.b, 0.8, above(c.root, 41), 0.6 * v); this.B.put('tubastac', { lay: 2 }, this.from + c.b, 0.8, above(c.bass, 32), 0.62 * v); if (c.d === 4) { this.B.put('trombonestac', { lay: 2 }, this.from + c.b + 1.5, 0.6, above(c.root, 41), 0.42 * v); this.B.put('hornstac', { lay: 2 }, this.from + c.b + 3, 0.6, above(c.pcs[2] ?? c.pcs[0], 50), 0.5 * v); } }
    this.pad('horn', { lay: 2, lo: 50, hi: 66, n: 2, v: 0.4 * v }); for (let b = 0; b < n; b += 8) this.hit('crash', b * 4, { lay: 2, v: 0.5 * v });
    if (anvil) this.drum('anvil', '....x.......x...', { lay: 2, v: 0.5 }); if (dar) this.drum('darbuka', dar, { lay: 2, v: 0.6 }); return this;
  },
};

// ---------- The theme and its harmonies ----------
const TUNE = 'D4:3 A4:1 G4:4 E4:1 F4:7 F4:3 C5:1 Bb4:4 G4:1 A4:7 A4:3 E5:1 D5:4 Bb4:1 C5:7 D5:3 A5:1 G5:4 E5:1 F5:7';
const TUNE_BRIGHT = TUNE.replace(/Bb/g, 'B'); // with B natural, for the worlds that are green or strange
const MOTIF = 'D4:3 A4:1 G4:4 E4:1 F4:7', MOTIF_BACK = 'F4:3 E4:1 G4:4 A4:1 D4:7', MOTIF_DOWN = 'D3:3 G2:1 A2:4 C3:1 Bb2:7';
const DARK = 'Dm | Gm/D | C/E:1 F:3 | Bbmaj7 | F/A | Gm | Gm/Bb:1 A7sus4:3 | A | Dm/F | Bb | Gm/Bb:1 C:3 | F/A | Dm | Eb | A/C#:1 Dm:3 | Dm';
const HOME = 'Bbmaj7 | C | C/E:1 F:3 | F | Dm | Gm | C:1 F/A:3 | F/A | F | Bb | Gm:1 C:3 | C | Bb | Gm7 | C:1 F:3 | F'; // the same tune, but it lives in F major
const half = (s, k) => s.split('|').slice(k * 8, k * 8 + 8).join('|'), first8 = half(DARK, 0), tuneA = 'D4:3 A4:1 G4:4 E4:1 F4:7 F4:3 C5:1 Bb4:4 G4:1 A4:7';

const SCOREBOOK = {
  // Title: the motif alone on a quiet organ, then the whole theme, then everything stops and a piano remembers it.
  title: [{ bpm: 60, vol: 1.15 }, B => B
    .sec(8, first8, s => s.bass('pedal', { v: [0.2, 0.34], lo: 36 }).line('organq', tuneA, { v: 0.5 }).pad('organq', { from: 4, lo: 48, hi: 60, n: 2, v: 0.2 }), { mark: true })
    .sec(16, DARK, s => s.bass('basses', { v: [0.3, 0.5], lo: 28 }).pad('violas', { lo: 53, hi: 69, v: [0.26, 0.42] }).line('celli', TUNE, { oct: -1, v: [0.55, 0.72] }).pad('organq', { v: 0.2, lo: 48, hi: 65 }).arp('harp', { from: 8, v: 0.3, lo: 57 }))
    .sec(16, DARK, s => s.ost('violinspic', { lo: 62, v: [0.16, 0.5] }).ost('violaspic', { lo: 50, v: [0.2, 0.45], rate: 0.5 }).line('horn', TUNE, { v: [0.5, 0.95] }).line('violins', TUNE, { oct: 1, from: 8, v: [0.2, 0.8], lead: false }).line('trumpet', TUNE, { from: 12, v: 0.7, lead: false })
      .pad('organ', { lo: 50, hi: 74, n: 4, v: [0.14, 0.6] }).pad('trombone', { lo: 43, hi: 58, n: 2, v: [0.16, 0.7] }).bass('pedal', { lo: 36, v: [0.3, 0.75] }).bass('basses', { v: [0.4, 0.7], lo: 28 }).pad('celli', { lo: 43, hi: 57, n: 2, v: [0.3, 0.6] })
      .drum('bassdrum', 'x...............', { from: 8, v: [0.2, 0.8] }).timp('x...o.x.', { from: 12, v: 0.6 }).rise(48, 8, 0.8).hit('crash', 48, { v: 0.7 }).hit('gong', 52, { v: 0.6 }).hit('bassdrumbig', 52, { v: 0.8 }))
    .sec(8, 'Dm', s => s.line('piano', MOTIF, { at: 8, v: [0.5, 0.36] }).bass('pedal', { from: 4, to: 6, lo: 36, v: 0.16 }), { mark: true })],

  // Haven, the home world: the same notes over F major. Harp, flute, a warm horn.
  haven: [{ bpm: 72, vol: 0.8 }, B => B
    .sec(8, half(HOME, 0), s => s.arp('harp', { lo: 53, v: 0.42, pat: [0, 1, 2, 3, 4, 3, 2, 1] }).pad('organq', { lo: 53, hi: 69, v: 0.22 }).battle(), { mark: true })
    .sec(16, HOME, s => s.arp('harp', { lo: 53, v: 0.34, pat: [0, 1, 2, 3, 4, 3, 2, 1] }).line('flute', TUNE, { v: [0.62, 0.74] }).pad('violas', { lo: 53, hi: 69, v: 0.3 }).bass('basses', { from: 8, lo: 29, v: 0.32 }).battle())
    .sec(16, HOME, s => s.line('horn', TUNE, { oct: -1, v: [0.55, 0.75] }).pad('violins', { lo: 69, hi: 84, n: 2, v: [0.18, 0.4] }).pad('violas', { lo: 53, hi: 69, v: 0.36 }).bass('pizz', { pat: 'x...o...', lo: 41, v: 0.5 }).bass('basses', { lo: 29, v: 0.36 }).arp('harp', { from: 8, lo: 65, v: 0.26 }).battle())
    .sec(8, 'Bb | C | Dm | Dm/C | Bb | Gm7 | C7sus4 | C', s => s.line('violins', 'D5:4 E5:4 F5:6 A5:2 D5:4 F5:4 G5:4 C5:4', { v: [0.36, 0.8] }).pad('celli', { lo: 45, hi: 60, n: 2, v: [0.3, 0.6] }).pad('organq', { lo: 53, hi: 72, v: [0.2, 0.5] }).bass('basses', { lo: 29, v: [0.35, 0.6] }).rise(32, 6, 0.4).battle())
    .sec(16, HOME, s => s.line('violins', TUNE, { oct: 1, v: 0.55 }).line('clarinet', TUNE, { v: 0.45, lead: false }).pad('horn', { lo: 53, hi: 65, n: 2, v: 0.32 }).pad('violas', { lo: 57, hi: 72, v: 0.36 }).ost('cellispic', { rate: 0.5, lo: 41, v: 0.32 }).bass('basses', { lo: 29, v: 0.42 }).battle())
    .sec(8, 'F | F | Bb/F | F | F | F | C/F | F', s => s.arp('harp', { rate: 1, to: 3, lo: 65, v: 0.3, pat: [2, 1, 0, -1] }).pad('organq', { lo: 53, hi: 65, n: 2, v: [0.2, 0.08] }).battle(), { mark: true })],

  // The ride home from Pyra: the tune of home on one flute, far away; then the rest of the colony joins in.
  ride: [{ bpm: 69, vol: 0.85 }, B => B
    .sec(16, HOME, s => s.line('flute', TUNE, { v: [0.4, 0.72] }).pad('violas', { from: 8, lo: 53, hi: 69, v: [0.1, 0.34] }).arp('harp', { from: 8, lo: 53, v: 0.34, pat: [0, 1, 2, 3, 4, 3, 2, 1] }).bass('basses', { from: 8, lo: 29, v: 0.3 }))
    .sec(8, half(HOME, 0), s => s.line('horn', tuneA, { oct: -1, v: [0.5, 0.7] }).pad('violins', { lo: 69, hi: 84, n: 2, v: [0.18, 0.4] }).pad('violas', { lo: 53, hi: 69, v: 0.36 }).arp('harp', { lo: 53, v: 0.34, pat: [0, 1, 2, 3, 4, 3, 2, 1] }).bass('basses', { lo: 29, v: 0.36 }), { mark: true })],

  // Glacius, the world of the future: the motif turns into a machine, sixteen pulses to the bar, under glass.
  glacius: [{ bpm: 80, vol: 0.8, tr: 4 }, B => {
    const COLD = 'Dm9 | G/D | C/E:1 F:3 | Fmaj7 | Fmaj7 | G | Em:1 Am:3 | Am7 | Am | G/B | G:1 C:3 | C | Dm9 | Bb6 | C:1 Dm:3 | Dm9', bright = [2, 4, 5, 7, 9, 11, 0];
    return B
      .sec(8, half(COLD, 0), s => s.ost('pulse', { lo: 62, v: [0.16, 0.34], scale: bright, pan: -0.35 }).pad('haze', { lo: 45, hi: 64, v: 0.34 }).battle({ kit: 'x...x...x...x.x.' }), { mark: true })
      .sec(16, COLD, s => s.ost('pulse', { lo: 62, v: 0.32, scale: bright, pan: -0.35 }).bass('pulse', { pat: 'x.ox.ox.', lo: 38, v: 0.55, pan: 0.05 }).pad('haze', { lo: 45, hi: 64, v: 0.3 }).line('glock', TUNE_BRIGHT, { v: 0.6 }).pad('glass', { lo: 74, hi: 84, n: 1, v: 0.36 }).battle({ kit: 'x...x...x...x.x.' }))
      .sec(16, COLD, s => s.ost('pulse', { lo: 62, v: 0.3, scale: bright, pan: -0.35 }).ost('pulse', { lo: 74, v: 0.16, rate: 0.5, scale: bright, pan: 0.45, pat: [2, 0, 4, 1, 3] }).bass('pulse', { pat: 'x.ox.ox.', lo: 38, v: 0.6, pan: 0.05 }).line('violins', TUNE_BRIGHT, { v: [0.5, 0.85] }).pad('organq', { lo: 50, hi: 66, v: [0.24, 0.46] }).pad('celli', { lo: 43, hi: 57, n: 2, v: [0.2, 0.5] }).bass('basses', { from: 8, lo: 28, v: 0.4 }).drum('tick', 'x.o.x.o.', { v: 0.24 }).battle({ kit: 'x...x...x...x.x.' }))
      .sec(8, 'Dm9 | Dm9 | Bb6 | Bb6 | Fmaj7 | Fmaj7 | G | G', s => s.pad('haze', { lo: 45, hi: 64, v: [0.36, 0.2] }).pad('glass', { lo: 74, hi: 86, n: 2, v: 0.36 }).line('piano', 'A4:4 -:4 G4:4 -:4 E4:4 -:4 D4:4 -:4', { v: 0.42 }).battle({ kit: 'x...x...x...x.x.' }), { mark: true });
  }],

  // Verdant: thumb piano and marimba in triplets, flute and oboe answering across the trees.
  verdant: [{ bpm: 76, vol: 0.8, tr: 5 }, B => {
    const GREEN = 'Dm | G/B | Am/C:1 F:3 | F | F | G | Em:1 Am:3 | Am | Am | G/B | G:1 C:3 | C | Bbmaj7 | Gm | A7:1 Dm:3 | Dm', bright = [2, 4, 5, 7, 9, 11, 0], t = 1 / 3, kit = 'x.....x...x.....';
    return B
      .sec(8, half(GREEN, 0), s => s.ost('kalimba', { rate: t, lo: 60, v: [0.3, 0.5], scale: bright }).drum('frame', 'x..o.o', { rate: t, v: 0.32 }).battle({ kit }), { mark: true })
      .sec(16, GREEN, s => s.ost('kalimba', { rate: t, lo: 60, v: 0.4, scale: bright }).bass('marimba', { rate: t, pat: 'x..5.x', lo: 43, v: 0.5 }).line('flute', TUNE_BRIGHT, { v: 0.7 }).pad('violas', { lo: 52, hi: 67, v: 0.28 }).drum('frame', 'x..o.o', { rate: t, v: 0.34 }).battle({ kit }))
      .sec(16, GREEN, s => s.arp('marimba', { rate: t, lo: 55, pat: [0, 2, 1, 3, 2, 1], v: 0.36 }).line('oboe', TUNE_BRIGHT, { v: 0.6 }).line('clarinet', TUNE_BRIGHT, { oct: -1, from: 8, v: 0.5, lead: false }).bass('pizz', { rate: 1, pat: 'x.x.', lo: 41, v: 0.5 }).pad('horn', { from: 8, lo: 50, hi: 64, n: 2, v: 0.28 }).drum('shaker', 'o.xo.x', { rate: t, v: 0.5 }).drum('frame', 'x..o.o', { rate: t, v: 0.4 }).pad('violins', { from: 8, lo: 69, hi: 81, n: 2, v: [0.1, 0.36] }).battle({ kit }))
      .sec(8, 'Dm | Dm | G/B | G/B | F | F | C/E | C/E', s => s.ost('kalimba', { rate: t, lo: 60, v: [0.36, 0.2], scale: bright, gap: 'x.xx.xx.x...' }).pad('celli', { lo: 43, hi: 57, n: 2, v: [0.14, 0.3] }).battle({ kit }), { mark: true });
  }],

  // Kesh: the second and third steps lean on each other, zither and hand drums over a long drone.
  kesh: [{ bpm: 84, vol: 0.8, tr: 2 }, B => {
    const SAND = 'D | Gm/D | Eb/D:1 D:3 | D | D7/F# | Gm/Bb | Eb/G:1 D/A:3 | D/A | D7 | Gm | Gm:1 Cm:3 | Cm/G | Bbmaj7 | Eb | Cm:1 D:3 | D', dune = [2, 3, 6, 7, 9, 10, 0];
    const tune = 'D4:3 A4:1 G4:4 Eb4:1 F#4:7 F#4:3 C5:1 Bb4:4 G4:1 A4:7 A4:3 Eb5:1 D5:4 Bb4:1 C5:7 D5:3 A5:1 G5:4 Eb5:1 F#5:7', dar = 'X..o..x.x..xo.x.', B8 = { dar, kit: 'X..x..x.X..x..x.' };
    return B
      .sec(8, 'D5', s => s.pad('celli', { lo: 38, hi: 57, n: 2, v: 0.4 }).arp('zither', { rate: 0.5, lo: 57, pat: [0, -1, 1, 2, -1, 1, 0, -1], v: 0.4, from: 2 }).drum('darbuka', 'x.....o.x.......', { from: 4, v: 0.4 }).battle(B8), { mark: true })
      .sec(16, SAND, s => s.arp('zither', { rate: 0.5, lo: 57, pat: [0, 2, 1, 3, 2, 1, 2, 1], v: 0.36 }).line('oboe', tune, { v: 0.64 }).pad('celli', { lo: 43, hi: 58, n: 2, v: 0.32 }).drum('darbuka', dar, { v: 0.4 }).drum('darbukahi', '..x..o..o.x...oo', { v: 0.36 }).battle(B8))
      .sec(16, SAND, s => s.ost('zither', { rate: 0.25, lo: 62, v: 0.26, scale: dune }).line('celli', tune, { oct: -1, v: [0.56, 0.8] }).line('violins', tune, { from: 8, v: [0.2, 0.6], lead: false }).pad('violas', { lo: 55, hi: 70, v: 0.32 }).bass('basses', { lo: 28, v: 0.42 }).drum('darbuka', dar, { v: 0.5 }).drum('frame', 'x.......x..x....', { v: 0.5 }).battle(B8))
      .sec(8, 'D | D | Eb/D | D | Gm/D | D | Eb/D | D', s => s.pad('organq', { lo: 50, hi: 63, n: 2, v: 0.18 }).line('clarinet', '-:8 G4:1 F#4:1 Eb4:2 F#4:4 -:8 G4:1 F#4:1 Eb4:1 D4:5', { v: 0.44 }).arp('harp', { rate: 1, lo: 62, pat: [0, -1, 1, -1], v: 0.26 }).battle(B8), { mark: true });
  }],

  // Nocturne: far-apart chords, cellos alone, a bell. Long rests.
  nocturne: [{ bpm: 54, vol: 0.8, tr: -2 }, B => {
    const DIM = 'Dm | Eb | A/C#:1 Dm:3 | Bbm/Db | Bbm/Db | Gm/Bb | Eb:1 A:3 | A7 | F#m | Bb/D | Gm:1 A:3 | A7 | Dm | Eb | A/C#:1 Dm:3 | Dm', tune = TUNE.replace('C5:7', 'C#5:7');
    return B
      .sec(8, 'Dm | Dm | Bbm/Db | Bbm/Db | Dm | Dm | F#m/C# | F#m/C#', s => s.hit('bell', 0, { v: 0.4, n: 74 }).pad('organq', { lo: 50, hi: 64, n: 2, v: 0.24 }).pad('glass', { from: 2, lo: 74, hi: 84, n: 1, v: 0.3 }).line('piano', '-:8 F4:4 -:4 A4:4 -:4 C#5:4', { v: 0.36 }).battle({ v: 0.9 }), { mark: true })
      .sec(16, DIM, s => s.line('celli', tune, { oct: -1, v: [0.6, 0.72] }).pad('violas', { lo: 53, hi: 67, n: 2, v: 0.26 }).pad('organq', { lo: 48, hi: 62, n: 2, v: 0.16 }).hit('bell', 48, { v: 0.32, n: 74 }).battle({ v: 0.9 }))
      .sec(4, 'Dm', s => s.line('piano', '-:6 A4:1 G4:3 -:2 E4:4', { v: 0.36 }).battle({ v: 0.9 }), { mark: true })
      .sec(16, DIM, s => s.line('violins', tune, { v: [0.4, 0.66] }).pad('celli', { lo: 43, hi: 57, n: 2, v: [0.26, 0.5] }).bass('basses', { lo: 28, v: [0.24, 0.46] }).pad('violas', { lo: 55, hi: 69, n: 2, v: 0.3 }).arp('harp', { rate: 1, lo: 62, pat: [0, 2, 1, 3], v: 0.24 }).pad('glass', { from: 8, lo: 76, hi: 86, n: 1, v: 0.24 }).battle({ v: 0.9 }))
      .sec(8, 'Dm', s => s.hit('bell', 4, { v: 0.26, n: 74 }).battle({ v: 0.9 }), { mark: true });
  }],

  // Pyra, the last world: the theme in the trombones, organ, anvils.
  pyra: [{ bpm: 66, vol: 0.8, tr: -3 }, B => {
    const FIRE = 'Dm | Eb/D | Cm:1 Bb/D:3 | Bb | F/A | Gm | Eb/G:1 A:3 | A | Dm/F | Bb | Gm:1 Cm:3 | Cm/Eb | Dm | Eb | A/C#:1 Dm:3 | Dm', tune = TUNE.replace('E4:1', 'Eb4:1'), K = { anvil: true, kit: 'X.....x.X..x..x.' };
    return B
      .sec(8, 'Dm | Dm | Eb/D | Dm | Dm | Dm | Gm/D | A/D', s => s.bass('pedal', { lo: 36, v: 0.44 }).bass('basses', { lo: 26, v: 0.4 }).drum('bassdrum', 'x.........o.....', { v: 0.4 }).hit('gong', 0, { v: 0.26 }).pad('trombone', { from: 4, lo: 45, hi: 58, n: 2, v: [0.16, 0.36] }).battle(K), { mark: true })
      .sec(16, FIRE, s => s.line('trombone', tune, { oct: -1, v: [0.56, 0.76] }).pad('organq', { lo: 53, hi: 69, v: 0.26 }).bass('tuba', { lo: 33, v: 0.4 }).ost('bassspic', { rate: 0.5, lo: 33, v: 0.32 }).drum('bassdrum', 'x.........o.....', { v: 0.44 }).drum('anvil', '........x.......', { from: 8, v: 0.24 }).battle(K))
      .sec(16, FIRE, s => s.line('horn', tune, { v: [0.6, 0.85] }).line('violins', tune, { oct: 1, from: 8, v: [0.2, 0.62], lead: false }).pad('organ', { lo: 50, hi: 69, v: [0.14, 0.4] }).bass('pedal', { lo: 36, v: 0.5 }).pad('celli', { lo: 43, hi: 57, n: 2, v: 0.42 }).ost('cellispic', { rate: 0.5, lo: 45, v: 0.36 }).drum('bassdrum', 'x.....o.x..o....', { v: 0.5 }).rise(48, 6, 0.4).battle(K))
      .sec(8, 'Dm | Dm | Dm | Dm | Eb/D | Eb/D | Dm | Dm', s => s.bass('pedal', { lo: 36, v: [0.34, 0.2] }).hit('moan', 4, { v: 0.3 }).hit('moan', 20, { v: 0.22 }).line('celli', '-:4 D3:6 -:6 Eb3:6 D3:6', { v: 0.36 }).battle(K), { mark: true });
  }],

  // Night on any world: a piano, some strings, and rests long enough to hear the crickets.
  night: [{ bpm: 56, vol: 1.1 }, B => {
    const N = 'Bbmaj7 | Am7 | Gm7 | Dm | Fmaj7/A | Gm7 | C:1 Dm:3 | Dm';
    return B
      .sec(8, N, s => s.line('piano', tuneA, { v: 0.46 }).pad('organq', { lo: 46, hi: 60, n: 2, v: 0.18 }).battle({ v: 0.9 }), { mark: true })
      .sec(4, 'Dm9 | Dm9 | Bbmaj7 | Bbmaj7', s => s.pad('glass', { lo: 74, hi: 82, n: 1, v: [0.22, 0.1] }).battle({ v: 0.9 }))
      .sec(8, N, s => s.line('violins', tuneA, { oct: 1, v: 0.38 }).pad('violas', { lo: 53, hi: 67, n: 2, v: 0.26 }).arp('harp', { rate: 1, lo: 58, pat: [0, 1, 2, 3], v: 0.28 }).bass('basses', { lo: 28, v: 0.24 }).battle({ v: 0.9 }))
      .sec(4, 'Dm', s => s.battle({ v: 0.9 }), { mark: true })
      .sec(8, N, s => s.line('flute', tuneA, { oct: 1, v: 0.42 }).arp('piano', { rate: 1, lo: 50, pat: [0, 2, 3, 2], v: 0.32 }).pad('celli', { lo: 45, hi: 60, n: 2, v: 0.28 }).battle({ v: 0.9 }))
      .sec(8, 'Bbmaj7 | Bbmaj7 | Am7 | Am7 | Dm | Dm | Dm | Dm', s => s.pad('organq', { to: 5, lo: 50, hi: 64, n: 2, v: [0.2, 0.06] }).battle({ v: 0.9 }), { mark: true });
  }],

  // A raid: the theme goes to war. The three layers follow the waves.
  raid: [{ bpm: 92, mix: 'phases' }, B => {
    const low = s => s.bass('bassspic', { pat: 'xoxxoxxo', lo: 28, v: 0.56 }).drum('bassdrum', 'x.....x.........', { v: 0.55 }).pad('celli', { lo: 38, hi: 57, n: 2, v: 0.36 }).drum('tick', 'x.o.', { v: 0.36, rate: 0.5 });
    const mid = s => s.ost('cellispic', { lay: 1, lo: 45, v: 0.58 }).ost('violaspic', { lay: 1, lo: 57, v: 0.36, pat: [0, 2, 4, 2] }).drum('tom', 'x..x..x...x.xx..', { lay: 1, v: 0.5 }).timp('x.....o.', { lay: 1, v: 0.45 });
    const top = s => { s.drum('snare', '..o.x..o..o.x.oo', { lay: 2, v: 0.36 }).bass('tubastac', { lay: 2, rate: 0.5, pat: 'x..x..x.', lo: 32, v: 0.55 }).bass('trombonestac', { lay: 2, rate: 0.5, pat: 'x..x..x.', lo: 41, v: 0.55 }).ost('violinspic', { lay: 2, lo: 69, v: 0.34 }).hit('crash', 0, { lay: 2, v: 0.55 }); return s; };
    return B
      .sec(8, 'Dm | Dm | Bb | Bb | Gm | Gm | A7sus4 | A', s => top(mid(low(s))).pad('horn', { lay: 2, lo: 50, hi: 65, n: 2, v: 0.5 }).rise(32, 6, 0.5, 1))
      .sec(16, DARK, s => top(mid(low(s))).line('horn', TUNE, { lay: 1, oct: -1, v: 0.72 }).line('trumpet', TUNE, { lay: 2, from: 8, v: 0.6, lead: false }).line('trombone', TUNE, { lay: 2, oct: -1, v: 0.6, lead: false }).pad('organ', { lay: 2, lo: 50, hi: 69, v: 0.28 }))
      .sec(8, 'Dm | Eb/D | Dm | Eb/D | Gm | Bb | A7sus4 | A', s => top(mid(low(s))).pad('violins', { lay: 1, lo: 74, hi: 86, n: 2, v: [0.2, 0.5] }).line('trombone', 'D3:4 Eb3:4 D3:4 Eb3:4 G3:4 F3:4 D3:4 C#3:4', { lay: 2, v: 0.62 }).rise(32, 6, 0.6, 2));
  }],

  // A boss: the motif upside down in the low brass. Three phases; in the last one the theme answers from above.
  boss: [{ bpm: 100, vol: 0.85, tr: -2, mix: 'phases' }, B => {
    const FALLING = 'Dm:3 Gm:1 | A | C:1 Bb:3 | Bb | F:3 Bbm:1 | C | Eb:1 Dm:3 | A', beast = MOTIF_DOWN + ' F3:3 Bb2:1 C3:4 Eb3:1 D3:3 C#3:4';
    const one = s => s.ost('bassspic', { lo: 28, v: 0.6, pat: [0, 0, 4, 0, 3, 0, 1, 2] }).ost('cellispic', { lo: 40, v: 0.52 }).drum('bassdrum', 'X.....x...x.....', { v: 0.7 }).timp('x...o.o.', { v: 0.5 }).bass('tubastac', { rate: 1, pat: 'x...', lo: 32, v: 0.6 });
    const two = s => s.ost('violaspic', { lay: 1, lo: 57, v: 0.42, pat: [0, 2, 4, 2] }).drum('tom', '..x..x..x.x.xxx.', { lay: 1, v: 0.52 }).drum('snare', '....X.......X..o', { lay: 1, v: 0.4 }).pad('organ', { lay: 1, lo: 50, hi: 66, v: 0.32 }).bass('pedal', { lay: 1, lo: 36, v: 0.45 });
    const three = s => s.ost('violinspic', { lay: 2, lo: 69, v: 0.42 }).drum('snare', 'o.oo.oo.o.oo.ooo', { lay: 2, v: 0.36 }).bass('trombonestac', { lay: 2, rate: 0.5, pat: 'x.xx.x.x', lo: 41, v: 0.5 }).hit('crash', 0, { lay: 2, v: 0.6 }).pad('violins', { lay: 2, lo: 74, hi: 88, n: 2, v: 0.4 });
    return B
      .sec(8, FALLING, s => three(two(one(s))).line('trombone', beast, { v: 0.72 }).hit('bassdrumbig', 0, { v: 0.8 }).hit('gong', 0, { v: 0.4 }))
      .sec(8, 'Dm | Eb/D | Dm | Bbm/Db | C | Gm/Bb | A7 | A7', s => three(two(one(s))).pad('horn', { lo: 50, hi: 65, n: 2, v: [0.3, 0.6] }).rise(32, 5, 0.5, 1))
      .sec(8, FALLING, s => three(two(one(s))).line('trombone', beast, { v: 0.72 }).line('horn', beast, { oct: 1, lay: 1, v: 0.6, lead: false }))
      .sec(16, DARK, s => three(two(one(s))).bass('tuba', { lo: 32, v: 0.5 }).line('horn', TUNE, { lay: 1, oct: -1, v: 0.6 }).line('trumpet', TUNE, { lay: 2, v: 0.72, lead: false }).line('violins', TUNE, { lay: 2, oct: 1, v: 0.55, lead: false }).rise(64, 8, 0.6, 2));
  }],
  bossintro: [{ bpm: 60, loop: false }, B => B.sec(1, 'Dm', s => s.bass('pedal', { lo: 36, v: [0.3, 0.8] }).pad('celli', { lo: 38, hi: 52, n: 2, v: [0.2, 0.8] }).pad('trombone', { lo: 41, hi: 53, n: 2, v: [0.05, 0.7] }).hit('gong', 1, { v: 0.6 }).hit('bassdrumbig', 1, { v: 0.9 }).rise(3.1, 3, 0.7))],

  // Between the worlds: the ground falls away, then the organ runs.
  space: [{ bpm: 72, vol: 0.8 }, B => {
    const SKY = 'Bbmaj7 | C/Bb | Am7:1 Dm:3 | Dm7/C | Bbmaj7 | Gm7 | C:1 F/A:3 | F/A | Dm9/F | Bb | Gm:1 C:3 | C | Bb | Eb | C:1 F:3 | F', K = { kit: 'x..x..x.x.x.x...', olo: 45 };
    return B
      .sec(8, 'Bb/F | Bb/F | C/F | C/F | Dm/F | Dm/F | F | F', s => s.bass('pedal', { lo: 36, v: [0.14, 0.6] }).pad('organq', { lo: 53, hi: 72, v: [0.1, 0.5] }).pad('violins', { lo: 69, hi: 86, n: 2, v: [0.05, 0.5] }).rise(32, 10, 0.5).battle(K))
      .sec(16, SKY, s => s.ost('organq', { rate: 0.5, lo: 58, v: 0.34, d: 0.45 }).line('horn', TUNE, { v: [0.6, 0.78] }).pad('violas', { lo: 53, hi: 69, v: 0.34 }).bass('basses', { lo: 29, v: 0.42 }).bass('pedal', { lo: 36, v: 0.3 }).battle(K), { mark: true })
      .sec(16, SKY, s => s.ost('organ', { rate: 0.5, lo: 58, v: [0.24, 0.4], d: 0.45 }).ost('violinspic', { lo: 65, v: [0.16, 0.36] }).line('violins', TUNE, { oct: 1, v: [0.5, 0.75] }).line('celli', TUNE, { oct: -1, v: 0.5, lead: false }).pad('organ', { lo: 50, hi: 69, v: [0.14, 0.4] }).bass('pedal', { lo: 36, v: 0.5 }).bass('basses', { lo: 29, v: 0.45 }).rise(48, 6, 0.4).battle(K))
      .sec(8, 'Dm9 | Dm9 | Bbmaj7 | Bbmaj7 | Gm7 | Gm7 | C7sus4 | C', s => s.pad('haze', { lo: 45, hi: 62, v: 0.36 }).pad('glass', { lo: 74, hi: 86, n: 1, v: 0.36 }).line('piano', 'A4:4 -:4 F4:4 -:4 D4:4 -:4 G4:4 -:4', { v: 0.42 }).battle(K), { mark: true });
  }],

  // The giant walker: the motif falls instead of rising, one note for every step.
  walker: [{ bpm: 50 }, B => {
    const W = 'Dm | Dm:2 Gm:2 | A | A | C:2 Bb:2 | Bb | Eb | A7', step = 'D3:6 G2:2 A2:8 C3:2 Bb2:6 Eb3:4 C#3:4';
    return B
      .sec(8, W, s => s.line('tuba', step, { v: 0.7 }).bass('pedal', { lo: 36, v: 0.6 }).bass('basses', { lo: 26, v: 0.55 }).drum('bassdrumbig', 'X.......x.......', { v: 0.7 }).hit('gong', 0, { v: 0.6 }).pad('violins', { from: 2, lo: 79, hi: 90, n: 2, v: [0.06, 0.3] }).hit('moan', 12, { v: 0.4 }), { mark: true })
      .sec(8, W, s => s.line('trombone', step, { v: 0.76 }).line('tuba', step, { v: 0.6, lead: false }).pad('horn', { lo: 50, hi: 64, n: 2, v: [0.3, 0.65] }).pad('organ', { lo: 50, hi: 66, v: [0.2, 0.45] }).bass('pedal', { lo: 36, v: 0.65 }).pad('celli', { lo: 38, hi: 55, n: 2, v: 0.5 }).drum('bassdrumbig', 'X.......x.......', { v: 0.8 }).drum('anvil', '................x...............', { v: 0.3 }).rise(24, 6, 0.6))
      .sec(8, W, s => s.line('celli', step, { v: 0.5 }).bass('pedal', { lo: 36, v: [0.5, 0.2] }).drum('bassdrum', 'x.......o.......', { v: 0.5 }).hit('moan', 8, { v: 0.36 }));
  }],

  // Loss: the motif without its last note. It is found once, at the end.
  sad: [{ bpm: 58, loop: false }, B => B
    .sec(16, 'Dm | Gm/Bb | Am/C | Am/C | F/A | Gm | C/E | C/E | Dm/F | Bb | Gm | Gm | Dm | Eb | A | A', s => s.line('piano', 'D4:3 A4:1 G4:4 E4:6 -:2', { v: 0.5 }).line('celli', 'F4:3 C5:1 Bb4:4 G4:6 -:2', { at: 16, oct: -1, v: 0.62 }).line('violins', 'A4:3 E5:1 D5:4 Bb4:6 -:2 D5:3 A5:1 G5:4 E5:6 -:2', { at: 32, v: 0.5 })
      .pad('organq', { lo: 48, hi: 62, n: 2, v: 0.16 }).pad('violas', { from: 4, lo: 53, hi: 67, n: 2, v: [0.16, 0.34] }).pad('celli', { from: 8, lo: 43, hi: 57, n: 2, v: [0.18, 0.4] }).bass('basses', { from: 8, lo: 28, v: [0.2, 0.4] }))
    .sec(4, 'A/C#:1 Dm:3 | Dm | Dm | Dm', s => s.line('violins', 'E5:1 F5:9', { v: 0.32, fall: true }).line('piano', 'F4:4', { at: 8, v: 0.3, lead: false }), {})],

  // Victory: the last note is F sharp.
  victory: [{ bpm: 76, loop: false }, B => B
    .sec(16, 'D | G/B | A/C#:1 D:3 | D | D/F# | G | Em:1 A:3 | A | D | Bm | G:1 A:3 | A7 | Bb | C | A:1 D:3 | D', s => { const t = 'D4:3 A4:1 G4:4 E4:1 F#4:7 F#4:3 C#5:1 B4:4 G4:1 A4:7 A4:3 E5:1 D5:4 B4:1 C#5:7 D5:3 A5:1 G5:4 E5:1 F#5:7';
      s.line('horn', t, { v: [0.7, 0.95] }).line('trumpet', t, { from: 8, v: 0.66, lead: false }).line('violins', t, { oct: 1, from: 4, v: [0.4, 0.8], lead: false }).pad('organ', { from: 4, lo: 50, hi: 72, n: 4, v: [0.24, 0.55] }).pad('violas', { lo: 55, hi: 69, v: 0.45 }).pad('celli', { lo: 43, hi: 57, n: 2, v: 0.5 }).bass('basses', { lo: 28, v: 0.55 }).bass('pedal', { from: 8, lo: 36, v: 0.6 }).pad('trombone', { from: 8, lo: 45, hi: 60, n: 2, v: [0.4, 0.7] })
        .ost('violaspic', { rate: 0.5, lo: 62, v: 0.34, scale: [2, 4, 6, 7, 9, 11, 1] }).drum('bassdrum', 'x.......x.....o.', { v: [0.4, 0.75] }).timp('x...x.oo', { from: 8, v: 0.5 }).hit('crash', 0, { v: 0.5 }).hit('crash', 48, { v: 0.6 }).rise(48, 6, 0.6).hit('bell', 56.5, { n: 74, v: 0.5 }).hit('bassdrumbig', 57, { v: 0.8 }); })
    .sec(5, 'D | G/D | D | D | D', s => s.pad('organq', { to: 3, lo: 50, hi: 66, v: [0.4, 0.1] }).line('flute', 'D5:3 A5:1 G5:4 E5:1 F#5:7', { v: 0.46 }).arp('harp', { rate: 0.5, to: 2, lo: 62, v: 0.36, pat: [0, 1, 2, 3, 4, 3, 2, 1] }))],

  // Time: one tick a second, and the motif backwards.
  time: [{ bpm: 60 }, B => {
    const T = 'Dm | C/G | F/A:1 Dm:3 | Dm/C | Bb | C | A/C#:1 Dm:3 | Dm', clock = (s, v) => s.drum('tick', 'x.......', { v }).drum('tock', '....x...', { v });
    return B
      .sec(8, T, s => clock(s, 0.8).line('piano', MOTIF_BACK, { v: 0.5 }).bass('pedal', { from: 4, lo: 36, v: [0.1, 0.36] }).pad('glass', { from: 4, lo: 74, hi: 84, n: 1, v: 0.24 }).battle({ v: 0.95 }), { mark: true })
      .sec(8, T, s => clock(s, 0.8).drum('tick', '..o...o.', { v: 0.6 }).line('piano', MOTIF_BACK + ' ' + MOTIF_BACK, { v: 0.52 }).line('celli', MOTIF_BACK, { oct: -1, at: 16, v: 0.5, lead: false }).pad('violas', { lo: 53, hi: 67, v: [0.2, 0.4] }).bass('pedal', { lo: 36, v: 0.36 }).battle({ v: 0.95 }))
      .sec(8, T, s => clock(s, 0.9).drum('tick', '.oo.', { v: 0.55 }).ost('violinspic', { lo: 62, v: [0.16, 0.46], pat: [2, 1, 3, 4, 0] }).ost('cellispic', { rate: 0.5, lo: 50, v: [0.24, 0.5], pat: [2, 1, 3, 4, 0] }).line('horn', MOTIF_BACK + ' ' + MOTIF_BACK, { v: [0.5, 0.8] }).pad('organ', { lo: 50, hi: 69, v: [0.14, 0.5] }).bass('pedal', { lo: 36, v: 0.5 }).bass('basses', { lo: 28, v: 0.45 }).rise(32, 10, 0.7).battle({ v: 0.95 }))
      .sec(4, 'Dm', s => s.drum('tick', 'x...................................x...........................', { from: 1, v: 0.7 }), { mark: true });
  }],

  // The end of the story. Clock and memory; both motifs at once; home; the giant; silence; everything.
  finale: [{ bpm: 66, loop: false }, B => {
    const BOTH = 'Dm | C/G | F/A:1 Dm:3 | Bb', clock = (s, v) => s.drum('tick', 'x.......', { v }).drum('tock', '....x...', { v }), dm = [2, 4, 6, 7, 9, 11, 1];
    return B
      .sec(8, BOTH, s => clock(s, 0.8).line('piano', MOTIF_BACK, { v: 0.5 }).line('piano', MOTIF_BACK, { at: 16, v: 0.5 }).line('celli', MOTIF, { oct: -1, at: 16, v: 0.6 }).bass('pedal', { from: 4, lo: 36, v: 0.24 }))
      .sec(16, HOME, s => clock(s, 0.5).line('flute', TUNE, { to: 8, v: 0.66 }).line('horn', TUNE, { from: 8, v: 0.66 }).arp('harp', { lo: 53, v: 0.34, pat: [0, 1, 2, 3, 4, 3, 2, 1] }).pad('violas', { lo: 53, hi: 69, v: [0.24, 0.44] }).pad('violins', { from: 8, lo: 69, hi: 84, n: 2, v: [0.1, 0.4] }).bass('basses', { lo: 29, v: [0.3, 0.5] }))
      .sec(8, 'Dm:3 Gm:1 | A | C:1 Bb:3 | Bb | F:3 Bbm:1 | C | Eb:1 Dm:3 | A', s => s.line('trombone', MOTIF_DOWN + ' F3:3 Bb2:1 C3:4 Eb3:1 D3:3 C#3:4', { v: [0.62, 0.9] }).bass('tuba', { lo: 32, v: 0.55 }).bass('pedal', { lo: 36, v: 0.5 }).ost('cellispic', { lo: 45, v: [0.4, 0.7] }).ost('violaspic', { lo: 57, v: [0.2, 0.5], pat: [0, 2, 4, 2] }).drum('bassdrum', 'X.....x...x..x..', { v: [0.5, 0.8] }).drum('tom', '..x..x..x.x.xxx.', { from: 4, v: [0.3, 0.6] }).pad('horn', { lo: 50, hi: 64, n: 2, v: [0.2, 0.6] }).rise(32, 10, 0.85))
      .sec(5, 'Dm', s => s.drum('tick', 'x...............', { from: 1, v: 0.6 }).line('piano', 'D4:3 A4:1 G4:4 E4:4', { at: 7, v: 0.4 }))
      .sec(16, 'Dm | Gm/D | C/E:1 F:3 | Bbmaj7 | F/A | Gm | Gm/Bb:1 A7sus4:3 | A | Dm/F | Bb | Gm/Bb:1 C:3 | F/A | Bb | C | A:1 D:3 | D', s => { const t = TUNE.replace('F5:7', 'F#5:7'); s.line('horn', t, { v: [0.7, 1] }).line('violins', t, { oct: 1, v: [0.4, 0.85], lead: false }).line('trumpet', t, { from: 8, v: 0.72, lead: false }).line('celli', MOTIF_BACK, { oct: -1, v: 0.55, lead: false }).pad('organ', { lo: 50, hi: 74, n: 4, v: [0.3, 0.68] }).pad('trombone', { from: 4, lo: 43, hi: 60, n: 2, v: [0.3, 0.8] }).bass('pedal', { lo: 36, v: [0.5, 0.8] }).bass('basses', { lo: 28, v: 0.6 }).bass('tuba', { from: 8, lo: 32, v: 0.55 })
        .ost('violinspic', { to: 14, lo: 62, v: [0.3, 0.5] }).ost('violaspic', { to: 14, rate: 0.5, lo: 50, v: 0.42 }).drum('bassdrum', 'x.......x..x....', { v: [0.5, 0.85] }).timp('x...x.oo', { from: 8, v: 0.55 }).hit('crash', 0, { v: 0.6 }).hit('gong', 0, { v: 0.5 }).rise(48, 8, 0.8).hit('crash', 48, { v: 0.75 }).hit('bassdrumbig', 48, { v: 0.9 }).hit('bell', 57, { n: 74, v: 0.6 }).hit('bassdrumbig', 57, { v: 0.9 }).hit('gong', 57, { v: 0.6 }); })
      .sec(8, 'D | D | G/D | D | D | D | D | D', s => s.pad('organq', { from: 1, to: 4, lo: 50, hi: 66, v: [0.34, 0.1] }).line('piano', 'D4:3 A4:1 G4:4 E4:1 F#4:7', { at: 4, v: 0.46 }).line('flute', 'A4:4', { at: 20, v: 0.24, fall: true, lead: false }).drum('tick', 'x...............', { from: 1, to: 6, v: 0.5 }));
  }],

  // The very last picture: a piano alone, and the tune stops one note before its answer. The fourth note falls into the black, then there is only rain,
  // and nothing sounds any more when the name of the game appears (13.7 s).
  open: [{ bpm: 66, loop: false }, B => B.sec(4, 'Dm', s => s.line('piano', 'D4:3 A4:1 G4:4 E4:4', { at: 1, v: [0.6, 0.5] }))],

  // Karts: the theme in a good mood.
  kart: [{ bpm: 132, vol: 0.9 }, B => B
    .sec(16, HOME, s => s.bass('pizz', { pat: 'x.5.x.5.', lo: 41, v: 0.62 }).arp('marimba', { rate: 0.5, lo: 60, pat: [0, 2, 1, 3], v: 0.4 }).line('clarinet', TUNE, { v: 0.6 }).drum('shaker', 'x.o.', { v: 0.7 }).drum('snare', '....x.......x.o.', { v: 0.24 }).drum('bassdrum', 'x.......x.......', { v: 0.4 }))
    .sec(16, HOME, s => s.bass('pizz', { pat: 'x.5.x.5.', lo: 41, v: 0.62 }).ost('violinspic', { rate: 0.5, lo: 65, v: 0.42, scale: [5, 7, 9, 10, 0, 2, 4] }).line('horn', TUNE, { v: 0.66 }).line('glock', TUNE, { v: 0.4, oct: 1, lead: false }).drum('tom', '......x...x...x.', { v: 0.34 }).drum('snare', '....x.......x.oo', { v: 0.3 }).drum('bassdrum', 'x.......x.......', { v: 0.45 }).drum('shaker', 'x.o.', { v: 0.7 }))],

  // The opening film, second by second: two pictures, the falling star, the impact at 13.7 s, and nothing after it.
  opening: [{ bpm: 60, vol: 1.2, loop: false }, B => B
    .sec(5, 'Dm:3 F/A:1 | C/G | F/A:1 Eb/G:3 | Eb/G | Dm', s => s.line('organq', 'D4:3 A4:1 G4:4 A4:1 Bb4:3 G4:1.6', { v: 0.55 }).pad('violas', { to: 3, lo: 53, hi: 67, n: 2, v: [0.16, 0.6] }).bass('pedal', { to: 3, lo: 36, v: 0.4 }).pad('violins', { from: 2.5, to: 3.4, lo: 74, hi: 90, n: 2, v: [0.1, 0.7] }).rise(13.7, 4, 0.6)
      .hit('bassdrumbig', 13.7, { v: 0.9 }).drum('bassdrum', 'x...x...', { from: 4, v: 0.5 }).bass('bassspic', { from: 4, pat: 'xooo', lo: 28, v: 0.5 }))],
};
const SCORE_CACHE = {};
function scorePiece(name, tr) { if (name === 'finale' && SCOREBOOK.finaleOpen && typeof fifthKey === 'function' && fifthKey() === 'true') name = 'finaleOpen'; /* js/score13.js: the same beats, but not home yet */ const [o, write] = SCOREBOOK[name], id = name + (tr || ''); return SCORE_CACHE[id] || (SCORE_CACHE[id] = write(new Sheet(tr === undefined ? o : Object.assign({}, o, { tr }))).done(name)); }
