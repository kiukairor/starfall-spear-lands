// The dark worlds, written down and played: Verdant in the storm and the lost evening of Nocturne. Uses the sheets of
// js/scorebook.js and the engine of js/score.js, and brings its own players: a choir, deep drums, bowed metal, brass from far
// below (assets/orchestra11.js, loaded quietly after the orchestra; without it the same pieces play with fewer instruments).
//
// Other files need one line each (all are safe at any time, also before any sound is allowed):
//   scoreScene(name, o)   'storm' 'five' 'blight1' 'blight2' 'blight3' 'colour' 'farewell'                      (Verdant)
//                         'court' 'waltz' 'case' 'shade' 'moon' 'morning'                                       (Nocturne)
//                         null gives the choice back to the game. A change waits for the end of the phrase, in a fight for the
//                         next bar. o.now: on the next beat. o.then: the scene that follows a piece with an end.
//   scoreTension(0|1|2)   the layers, as everywhere (js/score.js); null = by itself.
//   scoreGuardian(k, on)  guardian 1 to 5 joins (its motif enters on the next bar) or leaves.
//   scoreLook(true)       the ball breaks off, in the middle of a step; false: it goes on from there. scoreLook('sag', seconds): it
//                         runs down like a clockwork and stops.
//   scoreStrike()         the last blow against the Blight: blow, one second of nothing at all, then 'colour'.
//   sfx11.name(...)       the sounds at the end of this file.

Object.assign(PLAYERS, {
  menah: [0.5, 0.24, 0.9, -0.3, 0.7, 0.1], menah2: [0.5, 0.28, 0.9, 0.3, 0.7, 0.1], womenah: [0.42, 0.22, 1, 0.36, 0.8, 0.1], womenah2: [0.42, 0.26, 1, -0.36, 0.8, 0.1],
  menoo: [0.56, 0.5, 1.4, -0.08, 0.7, 0.15], womenoo: [0.44, 0.5, 1.4, 0.1, 0.9, 0.15], chant: [0.56, 0.045, 0.16, -0.26, 0.6, 0.04], chant2: [0.56, 0.055, 0.16, 0.26, 0.6, 0.04], solo: [0.5, 0.16, 0.7, 0, 0.85, 0.06],
  giant: [0.8, 0, 0.6, -0.04, 0.5, 0], hide: [0.62, 0, 0.25, 0.2, 0.4, 0], thunder: [0.6, 0.9, 1.8, 0, 0.35, 0.1], gongroll: [0.42, 0, 1.6, 0.25, 0.5, 0], greatgong: [0.6, 0, 2, -0.2, 0.6, 0], toll: [0.46, 0, 2.5, -0.12, 0.9, 0],
  bowed: [0.34, 0, 1.4, 0.36, 0.8, 0], silver: [0.24, 0.9, 1.8, -0.25, 0.8, 0.1], harpsi: [0.46, 0, 0.3, 0.16, 0.5, 0], chime: [0.4, 0, 0.9, -0.3, 0.75, 0],
  tremcelli: [0.42, 0.3, 0.7, 0.36, 0.5, 0.05], tremviolas: [0.38, 0.3, 0.7, 0.14, 0.5, 0.05], tremviolins: [0.34, 0.3, 0.8, -0.4, 0.55, 0.05], abyss: [0.62, 0, 0.7, 0.08, 0.5, 0.02], ground: [0.34, 0.35, 0.9, 0, 0, 0],
});
const ALIAS11 = { chant: 'menah', chant2: 'menah2' }; // the same singers, with short breath

Object.assign(MIXES, {
  dark: [[1, 0, 0], [0.92, 1, 0], [0.72, 0.85, 1]], ball: [[1.5, 0, 0], [1.2, 1.05, 0], [0.9, 0.9, 1]], acts: [[1, 0, 0], [0.9, 0.9, 0], [0.8, 0.8, 0.85]], one: [[1]],
  // which of the five are there: bit 0 = the first guardian ... bit 4 = the fifth; the last layer sings when all are
  five: Array.from({ length: 32 }, (_, m) => [1, ...[0, 1, 2, 3, 4].map(k => (m >> k & 1 ? 1 : 0)), m === 31 ? 1 : 0]),
});

// ---------- What these pieces need besides the passages of js/scorebook.js ----------
Object.assign(Passage, {
  both(set, how, a, b) { this[how](set, a, b); this[how](set + '2', a, b && Object.assign({}, b, { lead: false })); return this; }, // both halves of the choir
  choir(set, o) { return this.both(set, 'pad', o); },
  sing(set, notes, o) { return this.both(set, 'line', notes, o); },
  // Every chord grows from v[0] to v[1] and lets go: waves. every: bars per wave.
  tide(i, o) { const { v = [0.05, 0.5], every = 2 } = o, w = every * this.B.m; return this.pad(i, Object.assign({ n: 2 }, o, { wave: w, v: b => v[0] + (v[1] - v[0]) * ((b + 1e-4) % w) / w })); },
  // One note again and again, with accents: the ticking that pulls a scene forward. pat: X accent, x beat, o soft.
  pulse(i, pat, o) {
    const { lo = 38, v = 0.5, rate = 0.25, near } = o, p = pat.replace(/\s/g, '');
    for (let k = 0, b = 0; b < this.len - 1e-6; k++, b = k * rate) { const x = p[k % p.length]; if (x === '.' || !this.inside(b, o)) continue; const c = this.chordAt(b); let q = above(c.bass, lo); if (near && near[k % near.length]) q += near[k % near.length]; this.B.put(i, Object.assign({ fill: 1 }, o), this.from + b, o.d || rate, q, this.vol(v, b) * (x === 'X' ? 1 : x === 'x' ? 0.72 : 0.5)); } return this;
  },
  voiceOf(i, up, lo, o) { let last = null; for (const c of this.ch) { if (!this.inside(c.b, o)) continue; let p = above((c.root + (up && !c.pcs.includes((c.root + 7) % 12) ? 0 : up)) % 12, lo); if (last && last.n === p) last.d += c.d; else { if (last) this.B.put(i, o, this.from + last.b, last.d, last.n, this.vol(o.v, last.b)); last = { b: c.b, d: c.d, n: p }; } } if (last) this.B.put(i, o, this.from + last.b, last.d, last.n, this.vol(o.v, last.b)); return this; }, // one singer's part: the root (0) or the fifth (7) of every chord
  long(i, b, d, n, v, w, o = {}) { this.B.put(i, Object.assign({ fixed: n === 60 }, o), this.from + b, d, n, v, w === undefined ? v : w); return this; }, // one long note, from v to w
  blow(b, v = 1, lay = 0) { const r = this.chordAt(b).bass; this.hit('giant', b, { lay, v }).hit('greatgong', b, { lay, v: v * 0.5, d: 6 }); this.B.put('abyss', { lay }, this.from + b, 3, above(r, 33), v * 0.8); return this; }, // the ground opens
  build(b, d, v = 0.7, lay = 0) { this.long('thunder', b - d, d, 60, 0.03, v * 0.8, { lay }); this.B.put('timproll', { lay }, this.from + b - d, d, above(this.chordAt(b - 0.1).root, 43), 0.03, v); const at = b - 6.2 * this.B.bpm / 60; if (this.from + at >= 0) this.hit('gongroll', at, { lay, v: v * 0.7, d: 12 }); return this; },
  // Tension and danger for any passage of the dark worlds: first a pulse that will not stop, then drums, brass and men.
  gale({ v = 1, five = 'X..x..X..x..X.x.', near = [0, 0, 0, 1, 0, 0, 0, 0, 0, -1, 0, 0] } = {}) {
    this.pulse('cellispic', five.replace(/\./g, 'o'), { lay: 1, lo: 38, v: 0.44 * v, near }).pulse('bassspic', 'X...x...X.x.x...', { lay: 1, lo: 26, v: 0.4 * v }).drum('tick', 'x.o.', { lay: 1, v: 0.34, rate: 0.5, fill: 1 }).drum('hide', 'x.....o.x.......', { lay: 1, v: 0.4 * v }).tide('tremviolas', { lay: 1, lo: 57, hi: 69, n: 1, v: [0.05, 0.34 * v] });
    this.drum('giant', 'X.....x...x.....', { lay: 2, v: 0.72 * v }).drum('hide', '...x..x...xx.x.x', { lay: 2, v: 0.46 * v, n: 65 }).ost('violaspic', { lay: 2, lo: 57, v: 0.36 * v, pat: [0, 2, 4, 2], fill: 1 }).tide('tremviolins', { lay: 2, lo: 74, hi: 88, n: 2, v: [0.08, 0.42 * v] }).tide('trombone', { lay: 2, lo: 45, hi: 58, n: 2, v: [0.08, 0.6 * v] }).tide('menah', { lay: 2, lo: 45, hi: 58, n: 1, v: [0.1, 0.55 * v] });
    for (let b = 0; b < this.len; b += 4 * this.B.m) this.B.put('abyss', { lay: 2 }, this.from + b, 3, above(this.chordAt(b).bass, 33), 0.55 * v); return this;
  },
});
const parts20 = s => s.trim().split(/\s+/);
// Only the k-th of every five notes of the tune; the rest is silence. Five guardians, five notes, one tune.
const oneOfFive = (tune, k) => parts20(tune).map((w, i) => (i % 5 === k ? w : '-:' + w.split(':')[1])).join(' ');

// ---------- Verdant ----------
// The tune over a bass that sinks step by step, and climbs back only in its last third.
const STORM11 = 'Dm | Eb/D | A/C#:1 Bbm/Db:3 | Bbm/Db | Fm/C | Eb/Bb | Gm/Bb:1 A:3 | A | Dm/F | Bb | Gm:1 Ab:3 | Ab | Dm/A | Eb/Bb | A/C#:1 Dm:3 | Dm';
const TUNE_D = 'D4:3 A4:1 G4:4 E4:1 F#4:7 F#4:3 C#5:1 B4:4 G4:1 A4:7 A4:3 E5:1 D5:4 B4:1 C#5:7 D5:3 A5:1 G5:4 E5:1 F#5:7'; // the tune when it is well again
const CREEP = [0, 0, 1, 0, 0, -1, 0, 0]; // ink: it leans on every side of the note and never leaves it

Object.assign(SCOREBOOK, {
  // The dying forest. It begins with almost nothing, a horn that knows only the first three notes, and grows for two minutes.
  storm: [{ bpm: 60, vol: 1, mix: 'dark', hall: 'cathedral', dyn: true }, B => B
    .sec(8, 'Dm | Dm | Eb/D | Dm | Dm | Bbm/Db | Bbm/Db | A/C#', s => s.bass('ground', { lo: 24, v: [0.3, 0.5] }).pad('menoo', { lo: 38, hi: 55, n: 2, v: [0.2, 0.5] }).tide('tremcelli', { lo: 43, hi: 58, n: 2, v: [0.03, 0.34] }).line('horn', '-:4 D4:3 A4:1 G4:6 -:2 D4:3 A4:1 F4:7 -:1 E4:4', { v: 0.5, send: 1 }).hit('toll', 0, { n: 50, v: 0.4, d: 10 }).long('thunder', 6, 8, 60, 0.03, 0.4).long('thunder', 14, 6, 60, 0.4, 0.04).hit('bowed', 17, { n: 60, v: 0.4, d: 6 }).hit('giant', 0, { v: 0.4 }).hit('giant', 16, { v: 0.34 }).gale({ v: 0.9 }), { mark: true })
    .sec(16, STORM11, s => s.bass('ground', { lo: 24, v: 0.46 }).bass('basses', { lo: 25, v: [0.34, 0.56] }).sing('menah', TUNE, { oct: -1, v: [0.34, 0.6] }).line('celli', TUNE, { oct: -1, v: [0.46, 0.66], lead: false }).pad('violas', { lo: 53, hi: 67, n: 2, v: [0.18, 0.44] }).pad('womenoo', { from: 8, lo: 65, hi: 79, n: 2, v: [0, 0.5] }).tide('tremviolins', { from: 4, lo: 69, hi: 82, n: 1, v: [0.03, 0.3], every: 4 }).drum('giant', 'X...............................', { v: [0.44, 0.7] }).hit('bowed', 27, { n: 67, v: 0.34, d: 6 }).build(64, 8, 0.5).gale())
    .sec(12, STORM11.split('|').slice(0, 12).join('|'), s => s.bass('ground', { lo: 24, v: 0.5 }).bass('basses', { lo: 25, v: [0.5, 0.7] }).bass('pedal', { lo: 36, v: [0.24, 0.6] }).sing('womenah', TUNE, { v: [0.46, 0.86] }).line('horn', TUNE, { v: [0.5, 0.86], lead: false }).line('violins', TUNE, { from: 4, oct: 1, v: [0.3, 0.7], lead: false }).choir('menah', { lo: 43, hi: 58, n: 2, v: [0.3, 0.7] }).pad('organ', { from: 4, lo: 50, hi: 67, v: [0.1, 0.44] }).tide('trombone', { lo: 45, hi: 58, n: 2, v: [0.08, 0.64] }).pulse('cellispic', 'X.x.x.X.x.x.X.x.', { lo: 38, v: [0.3, 0.6] }).tide('tremviolas', { lo: 57, hi: 70, n: 2, v: [0.08, 0.44] })
      .drum('giant', 'X.......x...x...', { v: [0.46, 0.86] }).drum('hide', '......x.......xx', { from: 4, v: [0.3, 0.6] }).blow(0, 0.7).build(48, 8, 0.8).gale())
    .sec(4, 'Dm/A | Eb/Bb | A/C#:1 Dm:3 | Dm', s => s.blow(0, 0.95).bass('ground', { lo: 24, v: [0.6, 0.4] }).bass('basses', { lo: 25, v: [0.7, 0.36] }).bass('pedal', { lo: 36, v: [0.66, 0.2] }).sing('womenah', 'D5:3 A5:1 G5:4 E5:1 F5:7', { v: [0.9, 0.34] }).line('horn', 'D5:3 A5:1 G5:4 E5:1 F5:7', { v: [0.86, 0.3], oct: -1, lead: false }).line('violins', 'D5:3 A5:1 G5:4 E5:1 F5:7', { v: [0.7, 0.26], oct: 1, lead: false }).choir('menah', { lo: 43, hi: 58, n: 2, v: [0.8, 0.26] }).pad('organ', { lo: 50, hi: 69, v: [0.5, 0.08] }).pad('trombone', { lo: 43, hi: 57, n: 2, v: [0.7, 0.12] }).drum('giant', 'X.......x.......', { to: 3, v: [0.8, 0.3] }).hit('crash', 0, { v: 0.5 }).gale())
    .sec(8, 'Dm | Dm | Eb/D | Eb/D | Bbm/Db | Bbm/Db | A/C# | A/C#', s => s.bass('ground', { lo: 24, v: [0.44, 0.3] }).pad('menoo', { lo: 38, hi: 55, n: 2, v: [0.4, 0.2] }).line('womenoo', 'A4:7 -:1 Bb4:7 -:1 F4:7 -:1 E4:6 -:2', { v: 0.44 }).pad('silver', { lo: 74, hi: 86, n: 1, v: 0.3 }).hit('moan', 8, { v: 0.4 }).hit('bowed', 14, { n: 48, v: 0.4, d: 7 }).hit('toll', 16, { n: 53, v: 0.26, d: 10 }).gale({ v: 0.9 }), { mark: true })],

  // The five guardians. Each has its own way of moving and holds one note of the tune; where a friend is missing, there is a hole.
  five: [{ bpm: 72, vol: 0.95, mix: 'five', hall: 'cathedral', dyn: true }, B => B
    .sec(16, DARK, s => s.bass('ground', { lo: 24, v: 0.4 }).bass('basses', { lo: 26, v: 0.36 }).pad('menoo', { lo: 40, hi: 56, n: 2, v: 0.36 }).pad('violas', { lo: 53, hi: 67, n: 2, v: [0.14, 0.3] }).drum('giant', 'x...............................', { v: 0.36 })
      // One voice more in the choir for each of them, roots and fifths only: the third is kept for the return of colour.
      .voiceOf('menoo', 0, 38, { lay: 1, v: 0.5 }).voiceOf('menah', 7, 45, { lay: 2, v: 0.36 }).voiceOf('womenoo', 0, 60, { lay: 3, v: 0.44 }).voiceOf('womenah2', 7, 64, { lay: 4, v: 0.34 }).voiceOf('womenah', 0, 72, { lay: 5, v: 0.34 })
      // 1, the panther: low plucked steps, never quite where you expect them
      .arp('pizz', { lay: 1, rate: 0.5, lo: 38, pat: [0, -1, 1, 2, -1, 1, 0, -1], v: 0.5 }).line('clarinet', '-:3 D3:1 F3:1 E3:0.5 F3:0.5 D3:2 -:8 -:3 F3:1 A3:1 G3:0.5 A3:0.5 G3:2 -:8 -:3 A3:1 C4:1 Bb3:0.5 C4:0.5 Bb3:2 -:8 -:3 D3:1 F3:1 Eb3:0.5 F3:0.5 Eb3:2', { lay: 1, v: 0.34, lead: false }).line('celli', oneOfFive(TUNE, 0), { lay: 1, v: 0.74 })
      // 2, the drummers: three skins and a log
      .drum('hide', 'X..o..x...x.o.x.', { lay: 2, v: 0.44 }).drum('frame', '..o.x...o.x...oo', { lay: 2, v: 0.36, n: 65 }).arp('marimba', { lay: 2, rate: 0.5, lo: 45, pat: [0, -1, -1, 2, -1, 1, -1, -1], v: 0.44 }).line('horn', oneOfFive(TUNE, 1), { lay: 2, v: 0.8 })
      // 3, the hive: a shimmer of many wings
      .ost('violinspic', { lay: 3, lo: 74, v: 0.2, pat: [0, 1, 0, 2, 0, 1], fill: 1 }).tide('tremviolins', { lay: 3, lo: 74, hi: 86, n: 2, v: [0.05, 0.26], every: 2 }).line('violins', oneOfFive(TUNE, 2), { lay: 3, v: 0.66 })
      // 4, the small ones: chimes in threes
      .arp('chime', { lay: 4, rate: 2 / 3, lo: 74, pat: [0, 2, 1, 3, -1, 2], v: 0.26 }).pad('womenoo', { lay: 4, lo: 69, hi: 79, n: 1, v: 0.24 }).sing('womenah', oneOfFive(TUNE, 3), { lay: 4, v: 0.72 })
      // 5, the old one: a hill that breathes
      .bass('tuba', { lay: 5, lo: 33, v: 0.4 }).tide('trombone', { lay: 5, lo: 45, hi: 57, n: 2, v: [0.06, 0.4], every: 2 }).drum('bassdrumbig', 'x.......o.......', { lay: 5, v: 0.42 }).sing('menah', oneOfFive(TUNE, 4), { lay: 5, v: 0.66 }).line('horn', oneOfFive(TUNE, 4), { lay: 5, v: 0.5, lead: false })
      // and all of them
      .sing('womenah', TUNE, { lay: 6, v: [0.5, 0.8], lead: false }).line('violins', TUNE, { lay: 6, oct: 1, v: [0.3, 0.66], lead: false }).pad('organ', { lay: 6, lo: 50, hi: 69, v: [0.16, 0.4] }).bass('pedal', { lay: 6, lo: 36, v: 0.44 }).timp('x...x.o.', { lay: 6, v: 0.5 }).hit('crash', 0, { lay: 6, v: 0.4 }).build(48, 6, 0.5, 6), { mark: true })],

  // The Blight. First act: it wakes. Ink in the basses, men who only know one word, the tune upside down.
  blight1: [{ bpm: 96, vol: 0.9, mix: 'acts', dyn: true }, B => {
    const H = 'Dm | Dm | Eb/D | Dm | Bbm/Db | Bbm/Db | A/C# | A', H2 = 'Dm | Dm:2 Gm/D:2 | A/C# | A/C# | C:2 Bb/D:2 | Bb/D | Bbm/Db | A', beast = 'D3:6 G2:2 A2:8 C3:2 Bb2:6 Bb2:4 A2:4';
    const low = s => s.bass('ground', { lo: 24, v: 0.44 }).pulse('bassspic', 'XoxoxoXoxoxoXoxo', { lo: 26, v: 0.56, near: CREEP }).pulse('cellispic', 'x..x..x..x..x.x.', { lo: 38, v: 0.4, near: CREEP }).drum('tick', 'x.o.', { rate: 0.5, v: 0.34, fill: 1 }).drum('giant', 'X.........x.....', { v: 0.66 });
    const mid = s => s.drum('hide', 'x..x..x...x.x.x.', { lay: 1, v: 0.46 }).tide('tremviolas', { lay: 1, lo: 57, hi: 70, n: 2, v: [0.06, 0.42] }).both('chant', 'pulse', 'X.x...x...x.x.x.X...x.x...x.....', { lay: 1, lo: 38, v: 0.8, d: 0.4, fill: 0 });
    const top = s => s.ost('violaspic', { lay: 2, lo: 57, v: 0.4, pat: [0, 1, 4, 1], fill: 1 }).tide('tremviolins', { lay: 2, lo: 74, hi: 88, n: 2, v: [0.06, 0.46] }).drum('hide', '..x..x.x..x.xxxx', { lay: 2, v: 0.4, n: 65 }).tide('horn', { lay: 2, lo: 50, hi: 64, n: 2, v: [0.08, 0.6] });
    return B
      .sec(8, H, s => top(mid(low(s))).blow(0, 0.85).long('thunder', 0, 16, 60, 0.4, 0.1).hit('bowed', 12, { v: 0.4, d: 7, n: 60 }))
      .sec(8, H2, s => top(mid(low(s))).line('trombone', beast, { v: 0.72 }).line('tuba', beast, { v: 0.6, lead: false }).hit('abyss', 0, { n: 38, v: 0.6, d: 3 }))
      .sec(8, H2, s => top(mid(low(s))).line('trombone', beast, { v: 0.8 }).line('tuba', beast, { v: 0.7, lead: false }).line('horn', beast, { oct: 1, v: 0.6, lead: false }).tide('womenah', { lo: 69, hi: 80, n: 2, v: [0.04, 0.5] }).blow(0, 0.7).build(32, 6, 0.6));
  }],
  // Second act: it grows. The horns begin the tune four times; four times it is swallowed.
  blight2: [{ bpm: 96, vol: 0.88, tr: 1, mix: 'acts', dyn: true }, B => {
    const H = 'Dm | Gm/D | Eb/D | A/C# | Dm/C | Gm/Bb | Eb/Bb | A', cry = 'D4:3 A4:1 G4:4 -:8 D4:3 A4:1 G4:4 -:8', maw = '-:8 Bb2:3 G2:1 A2:4 -:8 Bb2:3 G2:1 A2:4';
    const low = s => s.bass('ground', { lo: 24, v: 0.4 }).pulse('bassspic', 'XoxoxoXoxoxoXoxo', { lo: 26, v: 0.58 }).ost('cellispic', { lo: 45, v: 0.48 }).drum('giant', 'X.....x...x..x..', { v: 0.74 }).drum('hide', '...x..x..x.x..xx', { v: 0.44 }).drum('tick', 'xoxo', { rate: 0.5, v: 0.3, fill: 1 });
    const mid = s => s.pad('organ', { lay: 1, lo: 50, hi: 64, v: 0.34 }).bass('pedal', { lay: 1, lo: 36, v: 0.44 }).ost('violaspic', { lay: 1, lo: 57, v: 0.38, pat: [0, 2, 4, 2], fill: 1 }).choir('menah', { lay: 1, lo: 45, hi: 58, n: 2, v: 0.5 });
    const top = s => s.ost('violinspic', { lay: 2, lo: 69, v: 0.36, fill: 1 }).tide('womenah', { lay: 2, lo: 69, hi: 81, n: 2, v: [0.08, 0.64] }).tide('womenah2', { lay: 2, lo: 65, hi: 77, n: 2, v: [0.08, 0.6] }).bass('trombonestac', { lay: 2, rate: 0.5, pat: 'x..x..x.', lo: 41, v: 0.5 }).drum('snare', '..o.x..o..o.x.oo', { lay: 2, v: 0.28 });
    return B
      .sec(8, H, s => top(mid(low(s))).blow(0, 0.8).line('horn', cry, { v: 0.78 }).line('trombone', maw, { v: 0.76, lead: false }).line('tuba', maw, { v: 0.7, lead: false }).hit('abyss', 8, { n: 39, v: 0.5, d: 3 }).hit('abyss', 24, { n: 39, v: 0.5, d: 3 }))
      .sec(8, H, s => top(mid(low(s))).line('horn', cry, { v: 0.86 }).line('trumpet', cry, { v: 0.6, lead: false }).line('trombone', maw, { v: 0.84, lead: false }).both('chant', 'line', maw, { v: 0.9, lead: false }).tide('tremviolins', { lo: 74, hi: 88, n: 2, v: [0.1, 0.5] }).blow(0, 0.6).build(32, 8, 0.7));
  }],
  // Third act: everything. The beast on one side, all five friends on the other.
  blight3: [{ bpm: 96, vol: 0.86, tr: 2, mix: 'acts', dyn: true }, B => {
    const FALL = 'Dm:3 Gm:1 | A | C:1 Bb:3 | Bb | F:3 Bbm:1 | C | Eb:1 Dm:3 | A', beast = 'D3:3 G2:1 A2:4 C3:1 Bb2:7 F3:3 Bb2:1 C3:4 Eb3:1 D3:3 C#3:4', up = half(DARK, 0);
    const low = s => s.bass('ground', { lo: 24, v: 0.36 }).pulse('bassspic', 'XoxoxoXoxoxoXoxo', { lo: 26, v: 0.6 }).ost('cellispic', { lo: 45, v: 0.5 }).drum('giant', 'X.....X...x..x..', { v: 0.86 }).drum('hide', 'x..x..x..x.x.xxx', { v: 0.5 }).bass('pedal', { lo: 36, v: 0.5 });
    const mid = s => s.pad('organ', { lay: 1, lo: 50, hi: 67, v: 0.42 }).ost('violaspic', { lay: 1, lo: 57, v: 0.4, pat: [0, 2, 4, 2], fill: 1 }).drum('snare', '..o.x..o..o.x.oo', { lay: 1, v: 0.3 }).timp('x..x..x.', { lay: 1, v: 0.5 });
    const top = s => s.ost('violinspic', { lay: 2, lo: 69, v: 0.4, fill: 1 }).bass('trombonestac', { lay: 2, rate: 0.5, pat: 'x.xx.x.x', lo: 41, v: 0.46 }).tide('tremviolins', { lay: 2, lo: 74, hi: 88, n: 2, v: [0.1, 0.5] });
    return B
      .sec(8, FALL, s => top(mid(low(s))).blow(0, 1).hit('crash', 0, { v: 0.55 }).line('trombone', beast, { v: 0.84 }).line('tuba', beast, { v: 0.7, lead: false }).both('chant', 'line', beast, { v: 1, lead: false }).tide('womenah', { lo: 69, hi: 81, n: 2, v: [0.1, 0.7] }).build(32, 5, 0.6))
      .sec(8, up, s => top(mid(low(s))).blow(0, 0.8).hit('crash', 0, { v: 0.6 }).sing('womenah', tuneA, { v: [0.8, 1] }).line('horn', tuneA, { v: [0.8, 1], lead: false }).line('trumpet', tuneA, { v: 0.72, lead: false }).line('violins', tuneA, { oct: 1, v: 0.7, lead: false }).choir('menah', { lo: 45, hi: 60, n: 2, v: 0.72 }).pad('trombone', { lo: 45, hi: 58, n: 2, v: [0.4, 0.7] }).build(32, 5, 0.7));
  }],
  // The return of colour. One glass note; five drops, one from each friend; and then the largest sound of the whole story.
  colour: [{ bpm: 72, vol: 1.2, tr: 2, loop: false, mix: 'one', hall: 'cathedral', dyn: true, phrase: 8 }, B => B
    .sec(1, 'D5:2 A7:2', s => s.long('silver', 0, 4, 74, 0.1, 0.29)
      // the five notes of the tune, one for each guardian, and every one of them stays: D A G E F sharp
      .long('celli', 0, 3.88, 50, 0.2, 0.49).hit('chime', 0, { n: 74, v: 0.6, d: 3 }).long('horn', 0.75, 3.13, 57, 0.14, 0.49).hit('chime', 0.75, { n: 81, v: 0.55, d: 3 }).long('violins', 1.5, 2.38, 79, 0.08, 0.44).hit('chime', 1.5, { n: 79, v: 0.55, d: 3 }).long('womenah', 2.25, 1.63, 76, 0.12, 0.49).long('womenah2', 2.25, 1.63, 76, 0.12, 0.49).hit('chime', 2.25, { n: 88, v: 0.5, d: 3 })
      .long('menah', 2.75, 1.13, 57, 0.12, 0.52).long('menah2', 2.75, 1.13, 57, 0.12, 0.52).long('trombone', 2, 1.88, 57, 0.05, 0.51).long('trombone', 2, 1.88, 45, 0.05, 0.51).long('organ', 2, 1.88, 57, 0.03, 0.36).long('pedal', 2, 1.88, 45, 0.05, 0.45).arp('harp', { rate: 0.25, lo: 62, pat: [0, 1, 2, 3, 4, 5, 6, 7], v: [0.14, 0.46] }).long('tremviolins', 1, 2.88, 81, 0.03, 0.39).long('tremviolas', 1, 2.88, 69, 0.03, 0.39).long('thunder', 0.5, 3.38, 60, 0.03, 0.48).long('timproll', 0.5, 3.38, 45, 0.03, 0.52).hit('chime', 3, { n: 90, v: 0.5, d: 3 }))
    .sec(8, 'D | G/B | A/C#:1 D:3 | Bm7 | D/F# | G | Em7:1 A:3 | A', s => { const t = parts20(TUNE_D).slice(0, 10).join(' ');
      s.blow(0, 1).hit('crash', 0, { v: 0.8 }).hit('toll', 0, { n: 62, v: 0.6, d: 8 }).sing('womenah', t, { oct: 1, v: [0.8, 0.86] }).line('horn', t, { v: 0.95, lead: false }).line('violins', t, { oct: 1, v: 0.8, lead: false }).line('trumpet', t, { v: 0.74, lead: false }).choir('menah', { lo: 45, hi: 62, n: 2, v: 0.8 }).pad('trombone', { lo: 45, hi: 62, n: 3, v: 0.66 }).pad('organ', { lo: 50, hi: 74, n: 4, v: 0.56 }).bass('pedal', { lo: 36, v: 0.72 }).bass('basses', { lo: 26, v: 0.7 }).bass('tuba', { lo: 33, v: 0.56 }).bass('ground', { lo: 24, v: 0.4 })
        .ost('violaspic', { lo: 62, v: 0.4, scale: [2, 4, 6, 7, 9, 11, 1], fill: 1 }).arp('harp', { rate: 0.5, lo: 62, pat: [0, 1, 2, 3, 4, 3, 2, 1], v: 0.4 }).drum('giant', 'X.......x.....x.', { v: 0.86 }).timp('x...x.oo', { v: 0.56 }).build(32, 6, 0.6); })
    .sec(8, 'D/A | G/B | Em:1 F#m:3 | F#m | Bb | C | A/C#:1 D:3 | D', s => { const t = 'A4:3 E5:1 D5:4 B4:1 C#5:7 D5:3 A5:1 G5:4 E5:1 F#5:7';
      s.hit('giant', 0, { v: 0.4 }).sing('womenah', t, { v: [0.42, 1] }).line('horn', t, { v: [0.5, 1], lead: false }).line('violins', t, { oct: 1, v: [0.4, 0.95], lead: false }).line('trumpet', t, { from: 4, v: [0.5, 0.86], lead: false }).choir('menah', { lo: 45, hi: 64, n: 3, v: [0.26, 0.95] }).pad('trombone', { from: 3, lo: 45, hi: 62, n: 3, v: [0.24, 0.85] }).pad('organ', { from: 2, lo: 50, hi: 76, n: 4, v: [0.14, 0.72] }).bass('pedal', { lo: 36, v: [0.3, 0.85] }).bass('basses', { lo: 26, v: [0.36, 0.78] }).bass('tuba', { from: 4, lo: 33, v: [0.4, 0.62] }).bass('ground', { lo: 24, v: [0.2, 0.46] })
        .ost('violaspic', { lo: 62, v: [0.2, 0.5], scale: [2, 4, 6, 7, 9, 11, 1], to: 6, fill: 1 }).drum('giant', 'X.......X..x..x.', { v: [0.34, 1] }).drum('hide', '..x...x...x.x.xx', { from: 4, v: 0.5 }).timp('x...x.oo', { from: 3, v: [0.3, 0.7] }).hit('crash', 16, { v: 0.7 }).build(24.9, 6, 0.8).blow(25, 1).hit('crash', 25, { v: 0.8 }).hit('toll', 25, { n: 62, v: 0.6, d: 8 }); })
    .sec(8, 'D | D | G/D | D | D | D | G/D | D', s => s.blow(0, 0.6).pad('organq', { lo: 50, hi: 69, v: [0.5, 0.06], to: 5 }).pad('womenoo', { lo: 69, hi: 81, n: 2, v: [0.6, 0.12], to: 5 }).pad('menoo', { lo: 45, hi: 57, n: 2, v: [0.6, 0.16], to: 6 }).bass('basses', { lo: 26, v: [0.5, 0.1], to: 6 }).line('horn', 'D4:3 A4:1 G4:4 E4:1 F#4:7', { at: 4, v: [0.6, 0.4] }).arp('harp', { rate: 0.5, to: 4, lo: 62, pat: [0, 1, 2, 3, 4, 3, 2, 1], v: [0.4, 0.12] }).line('chime', 'D5:3 A5:1 G5:4 E5:1 F#5:4', { at: 20, v: 0.34, lead: false }))],

  // One stays behind. Four friends begin the tune; the last note comes late, from far away among the trees.
  farewell: [{ bpm: 60, vol: 1.22, tr: 2, loop: false, mix: 'one', hall: 'cathedral', dyn: true }, B => { const far = { v: 0.95, send: 1, lp: 1500, lead: false };
    return B
      .sec(8, 'Dm | Gm/D | C/E | Bbmaj7 | F/A | Gm | A7sus4 | A', s => s.line('piano', 'D4:3 A4:1 G4:4 E4:4 -:4 F4:3 C5:1 Bb4:4 G4:4', { v: [0.86, 0.6] }).pad('menoo', { to: 4, lo: 45, hi: 57, n: 2, v: [0.2, 0.3], send: 1 }).bass('basses', { to: 4, lo: 26, v: [0.16, 0.26] }).line('horn', '-:12 F4:4 -:12 A4:4', far).line('menoo', '-:12 F3:4 -:12 A3:4', Object.assign({}, far, { v: 0.7 })).pad('violas', { from: 1, lo: 53, hi: 67, n: 2, v: [0.12, 0.3] }).pad('celli', { from: 4, lo: 43, hi: 57, n: 2, v: [0.14, 0.32] }).bass('basses', { from: 4, lo: 26, v: 0.24 }))
      .sec(6, 'Dm/F | Bb | Gm:1 C:3 | C/E | Dm | Eb', s => s.line('violins', 'A4:3 E5:1 D5:4 Bb4:1 C5:7 D5:3 A5:1 G5:4', { v: [0.44, 0.7] }).line('celli', 'F3:4 D3:4 G3:4 E3:4 F3:4 Eb3:4', { v: 0.4, lead: false }).pad('violas', { lo: 55, hi: 69, n: 2, v: [0.26, 0.46] }).pad('womenoo', { lo: 65, hi: 77, n: 2, v: [0.12, 0.44] }).bass('basses', { lo: 26, v: 0.4 }).arp('harp', { rate: 1, lo: 57, pat: [0, 1, 2, 3], v: 0.3 }))
      .sec(5, 'A7sus4 | D | D | D | D', s => s.line('violins', 'E5:4', { v: 0.4, fall: true }).line('horn', '-:5 F#4:7', far).line('menah', '-:5 F#3:7', Object.assign({}, far, { v: 0.7 })).pad('womenoo', { from: 1, to: 4, lo: 62, hi: 74, n: 2, v: [0.3, 0.06] }).pad('organq', { from: 1, to: 4, lo: 50, hi: 62, n: 2, v: [0.24, 0.05] }).hit('giant', 5, { v: 0.24 }).line('piano', 'D4:4', { at: 14, v: 0.3, lead: false })); }],

  // ---------- Nocturne: the evening that does not end ----------
  // Outdoors: no music. One far bell that never finishes ringing, and under it a note one feels more than hears.
  hours: [{ bpm: 60, vol: 0.9, tr: -2, mix: 'one', hall: 'cathedral', dyn: true }, B => B
    .sec(12, 'Dm', s => s.hit('toll', 0, { n: 50, v: 0.4, d: 16, send: 1 }).long('silver', 2, 10, 74, 0.2, 0.01).long('ground', 4, 20, 26, 0.02, 0.2).long('ground', 24, 20, 26, 0.2, 0.02).hit('toll', 27, { n: 49, v: 0.24, d: 16, send: 1 }).long('menoo', 30, 7, 45, 0.02, 0.16).long('menoo', 37, 7, 45, 0.16, 0.02), { mark: true })],
  // The drowned court: a procession of kings heard through black water. The dance of the living is still in it, very slow.
  court: [{ bpm: 48, vol: 1.05, tr: -2, mix: 'dark', hall: 'cathedral', dyn: true }, B => {
    const K = 'Dm | Eb/D | A/C#:1 Bbm/Db:3 | Bbm/Db | Fm/C | Eb/Bb | Gm/Bb:1 A:3 | A', K2 = 'F#m | Bb/F | Ebm/Gb:1 Ab:3 | Ab | Dm/A | Eb/Bb | A/C#:1 Dm:3 | Dm', deep = { lp: 1300, send: 0.9 };
    const steps = s => s.drum('giant', 'X.......o.......', { v: 0.5 }).bass('ground', { lo: 24, v: 0.46 });
    const near = s => s.pulse('harpsi', 'x...o...x...o...', { lay: 1, lo: 50, v: 0.3 }).tide('tremcelli', { lay: 1, lo: 45, hi: 58, n: 2, v: [0.04, 0.44] }).drum('tock', 'x...............', { lay: 1, v: 0.5 }).choir('menah', { lay: 2, lo: 41, hi: 56, n: 2, v: 0.5 }).tide('trombone', { lay: 2, lo: 41, hi: 55, n: 2, v: [0.06, 0.6] }).drum('giant', 'X...o...X...o.o.', { lay: 2, v: 0.6 }).tide('womenah', { lay: 2, lo: 65, hi: 79, n: 2, v: [0.05, 0.5] });
    return B
      .sec(4, 'Dm | Dm | Bb/D | A/C#', s => near(steps(s)).hit('toll', 0, { n: 50, v: 0.44, d: 12, send: 1 }).pad('menoo', { lo: 38, hi: 53, n: 2, v: [0.24, 0.5] }).hit('bowed', 6, { n: 55, v: 0.4, d: 7 }).hit('moan', 9, { v: 0.4 }), { mark: true })
      .sec(8, K, s => near(steps(s)).line('harpsi', tuneA.replace('G4:1 A4:7', 'G4:1 A4:3 -:4'), Object.assign({ v: 0.6 }, deep)).line('harpsi', tuneA, { oct: -1, v: 0.36, lp: 1300, send: 0.9, lead: false }).pad('menoo', { lo: 40, hi: 55, n: 2, v: 0.46 }).pad('womenoo', { from: 4, lo: 62, hi: 75, n: 1, v: [0.1, 0.4] }).bass('basses', { lo: 25, v: 0.36 }).hit('bowed', 22, { n: 48, v: 0.4, d: 7 }))
      .sec(8, K2, s => near(steps(s)).line('womenoo', 'A4:3 E5:1 D5:4 Bb4:1 C5:7 D5:3 A5:1 G5:4 E5:1 F5:7', { v: [0.6, 0.86] }).line('celli', 'A3:3 E4:1 D4:4 Bb3:1 C4:7 D4:3 A4:1 G4:4 E4:1 F4:7', { v: [0.36, 0.6], lead: false }).pad('menoo', { lo: 40, hi: 56, n: 2, v: 0.5 }).choir('menah', { from: 4, lo: 41, hi: 56, n: 2, v: [0.1, 0.5] }).bass('basses', { lo: 25, v: 0.46 }).bass('pedal', { from: 4, lo: 34, v: [0.1, 0.4] }).arp('harpsi', { rate: 0.5, lo: 57, pat: [0, 2, 1, 3, 2, 1, 2, 1], v: 0.24, lp: 1600, send: 0.9 }).pad('silver', { lo: 76, hi: 88, n: 1, v: 0.26 }).build(32, 5, 0.4))
      .sec(8, K, s => near(steps(s)).blow(0, 0.6).sing('menah', tuneA, { oct: -1, v: [0.6, 0.8] }).line('trombone', tuneA, { oct: -1, v: 0.44, lead: false }).line('womenah', tuneA, { oct: 0, v: [0.4, 0.66], lead: false }).pad('organ', { lo: 50, hi: 65, v: [0.16, 0.4] }).bass('pedal', { lo: 34, v: 0.5 }).bass('basses', { lo: 25, v: 0.5 }).arp('harpsi', { rate: 0.5, lo: 57, pat: [0, 2, 1, 3, 2, 1, 2, 1], v: 0.3, lp: 1600, send: 0.9 }).tide('tremviolins', { lo: 74, hi: 86, n: 2, v: [0.04, 0.3] }))
      .sec(4, 'Dm | Dm | Dm | Dm', s => near(steps(s)).hit('toll', 0, { n: 50, v: 0.4, d: 12, send: 1 }).pad('menoo', { lo: 38, hi: 53, n: 2, v: [0.4, 0.2] }).line('womenoo', 'A4:6 -:10', { v: 0.36 }).hit('bowed', 8, { n: 60, v: 0.34, d: 7 }), { mark: true }); }],
  // The only time the court is heard in the land of silence: a window breaks, the whole orchestra stands there, and with every few candles some of the
  // players go out. One voice has the last note, and it dies with the last candle. Twelve beats; scoreCandles(seconds) sets the speed.
  candles: [{ bpm: 60, vol: 1.12, tr: -2, loop: false, mix: 'one', hall: 'cathedral', dyn: true }, B => B
    .sec(3, 'Dm | Eb/D | A/C#:1 Bbm/Db:3', s => s.blow(0, 1).hit('toll', 0, { n: 50, v: 0.6, d: 8, send: 1 }).hit('gong', 0, { v: 0.5 })
      .line('trumpet', 'D4:3', { v: 0.7, lead: false }).line('trombone', 'D3:3 A3:1', { v: [0.95, 0.7], lead: false }).line('violins', 'D5:3 A5:1', { v: [0.9, 0.7], lead: false }).pad('organ', { to: 1, lo: 50, hi: 69, n: 4, v: [0.7, 0.4] }).bass('tuba', { to: 1, lo: 33, v: [0.8, 0.5] }).bass('pedal', { to: 1, lo: 34, v: [0.8, 0.5] })
      .line('menah', 'D3:3 A3:1 G3:4', { v: [1, 0.5], lead: false }).line('menah2', 'D3:3 A3:1', { v: [1, 0.7], lead: false }).line('womenah2', 'D5:3 A5:1', { v: [0.9, 0.7], lead: false }).line('womenah', 'D5:3 A5:1 G5:3', { v: [0.95, 0.42], lead: false }).line('horn', 'D4:3 A4:1 G4:2', { v: [0.95, 0.5], lead: false }).pad('celli', { to: 2, lo: 45, hi: 58, n: 2, v: [0.7, 0.24] }).bass('basses', { to: 2, lo: 25, v: [0.7, 0.26] }).pad('menoo', { to: 2, lo: 41, hi: 55, n: 2, v: [0.6, 0.26] }).long('tremviolins', 0, 5, 81, 0.6, 0.12).long('tremviolas', 0, 6.5, 69, 0.6, 0.12)
      .arp('harpsi', { rate: 0.5, lo: 57, pat: [0, 2, 1, 3, 2, 1, 2, 1], v: [0.56, 0.1], send: 0.9 }).hit('giant', 3, { v: 0.7 }).hit('giant', 4, { v: 0.8 }).hit('giant', 7, { v: 0.44 }).hit('giant', 8, { v: 0.36 })
      .line('womenoo', 'D4:3 A4:1 G4:4 E4:1', { v: [0.7, 0.44] }).long('womenoo', 9, 3, 65, 0.42, 0.015).long('silver', 0, 12, 77, 0.24, 0.01))
    .sec(1, 'Bbm/Db', s => s)],
  // The ball: a music box as large as a wardrobe, then an orchestra that is not there. Three beats to the bar.
  waltz: [{ bpm: 144, vol: 1, tr: -2, mix: 'ball', hall: 'cathedral', meter: 3, phrase: 12 }, B => {
    const A1 = 'Dm | Gm/D | A/C#:1 Dm:2 | Dm | F/A | Gm | Gm/Bb:1 A:2 | A | A/E | Bb/D | Gm:1 A:2 | A7 | Dm | Gm/Bb | A/C#:1 Dm:2 | Dm', B1 = 'Bb | F/A | Gm | Dm/F | Eb | Bb/D | A/C# | A7 | Bb | F/A | Gm | Dm/F | Eb | A7 | Dm | Dm';
    const a = 'D4:2 A4:1 G4:3 E4:1 F4:5 F4:2 C5:1 Bb4:3 G4:1 A4:5 A4:2 E5:1 D5:3 Bb4:1 C#5:5 D5:2 A5:1 G5:3 E5:1 F5:5', b = 'F5:2 D5:1 C5:2 A4:1 Bb4:1 A4:1 G4:1 A4:3 G4:1 Bb4:1 Eb5:1 D5:2 Bb4:1 A4:1 G4:1 E4:1 A4:3 F5:2 D5:1 C5:2 A4:1 Bb4:1 D5:1 G5:1 F5:3 Eb5:1 G5:1 Bb5:1 A5:1 G5:1 E5:1 D5:6';
    const box = (s, t, v) => s.line('glock', t, { oct: 1, v: 0.5 * v }).line('harpsi', t, { v: 0.62 * v, lead: false }).bass('pizz', { rate: 1, pat: 'x..', lo: 38, v: 0.62 }).arp('harpsi', { rate: 1, lo: 57, pat: [-1, 1, 1], d: 0.6, v: 0.32 }).arp('harpsi', { rate: 1, lo: 57, pat: [-1, 2, 2], d: 0.6, v: 0.28, pan: 0.17 });
    const hall = (s, t, v = 1) => s.line('violins', t, { lay: 1, oct: 1, v: 0.6 * v, lead: false }).line('violas', t, { lay: 1, v: 0.5 * v, lead: false, to: 6 }).pad('celli', { lay: 1, lo: 45, hi: 58, n: 2, v: 0.36 * v }).bass('basses', { lay: 1, lo: 26, v: 0.44 * v }).pad('womenoo', { lay: 1, lo: 64, hi: 77, n: 2, v: 0.36 * v }).drum('bassdrum', 'x..', { lay: 1, rate: 1, v: 0.4 }).bass('ground', { lay: 1, lo: 24, v: 0.3 })
      .line('horn', t, { lay: 2, v: 0.8, lead: false }).choir('menah', { lay: 2, lo: 45, hi: 58, n: 2, v: 0.56 }).sing('womenah', t, { lay: 2, v: 0.7, lead: false }).pad('organ', { lay: 2, lo: 50, hi: 67, v: 0.34 }).bass('tuba', { lay: 2, lo: 33, v: 0.55 }).drum('giant', 'X..', { lay: 2, rate: 1, v: 0.6 }).drum('hide', '.xx', { lay: 2, rate: 1, v: 0.36 });
    return B
      .sec(4, 'Dm | Dm | A/E | Dm', s => box(s, '-:12', 1)).sec(16, A1, s => hall(box(s, a, 1), a), { mark: true })
      .sec(16, B1, s => hall(box(s, b, 0.9), b), { mark: true })
      .sec(16, A1, s => hall(box(s, a, 1), a, 1.1).arp('harp', { rate: 0.5, lo: 62, pat: [0, 1, 2, 3, 2, 1], v: 0.24 }).pad('silver', { lo: 74, hi: 86, n: 1, v: 0.2 }), { mark: true }); }],
  // The investigation. A clock, plucked steps, and a tune that stops one note before the answer.
  case: [{ bpm: 76, vol: 0.9, tr: -2, mix: 'dark', hall: 'cathedral', dyn: true }, B => {
    const Q = 'Dm | Dm/C | Bbm/Db | A/C# | Gm/Bb | Eb/Bb | A7sus4 | A', walk = s => s.drum('tick', 'x...', { rate: 0.5, v: 0.6 }).drum('tock', '..x.', { rate: 0.5, v: 0.6 }).arp('pizz', { rate: 0.5, lo: 38, pat: [0, -1, -1, 2, -1, 1, -1, -1], v: 0.5 }).bass('ground', { lo: 24, v: 0.3 });
    const more = s => s.pulse('cellispic', 'x..x..x..x..x.x.', { lay: 1, lo: 38, v: 0.42, near: [0, 0, 0, 1, 0, 0] }).tide('tremviolas', { lay: 1, lo: 57, hi: 69, n: 1, v: [0.04, 0.34] }).drum('hide', 'x.....o.........', { lay: 1, v: 0.36 }).ost('violaspic', { lay: 2, lo: 57, v: 0.36, fill: 1 }).drum('giant', 'X.....x...x.....', { lay: 2, v: 0.6 }).tide('trombone', { lay: 2, lo: 45, hi: 57, n: 2, v: [0.06, 0.5] }).tide('menah', { lay: 2, lo: 45, hi: 57, n: 2, v: [0.06, 0.5] });
    return B
      .sec(8, Q, s => more(walk(s)).line('piano', '-:4 D4:3 A4:1 G#4:2 F4:2 E4:4 -:4 D4:2 Bb3:2 G4:4 E4:4', { v: 0.44, lead: false }).pad('menoo', { lo: 38, hi: 53, n: 1, v: 0.3 }), { mark: true })
      .sec(8, Q, s => more(walk(s)).line('clarinet', 'D3:3 A3:1 F3:4 F3:3 Db4:1 C#4:2 A3:2 D4:3 Bb3:1 G3:4 E4:2 D4:2 C#4:4', { v: 0.56, lead: false }).arp('harpsi', { rate: 0.5, lo: 62, pat: [-1, 0, -1, 2, -1, 1, -1, 3], v: 0.22 }).pad('violas', { lo: 53, hi: 65, n: 2, v: 0.22 }).hit('bowed', 14, { n: 60, v: 0.3, d: 7 }))
      .sec(8, 'F#m | F#m/E | Dm | Dm/C | Bbm/Db | Gm/D | Eb | A', s => more(walk(s)).line('celli', 'C#3:3 G#3:1 F#3:4 D3:3 A3:1 G3:1 F3:3 Bb2:3 F3:1 G3:4 G3:3 Bb3:1 A3:4', { v: [0.46, 0.66], lead: false }).pad('womenoo', { lo: 61, hi: 74, n: 2, v: [0.12, 0.42] }).arp('harpsi', { rate: 0.5, lo: 62, pat: [-1, 0, -1, 2, -1, 1, -1, 3], v: 0.26 }).pad('silver', { lo: 74, hi: 86, n: 1, v: 0.2 }).bass('basses', { lo: 25, v: 0.3 }).build(32, 5, 0.3)); }],
  // Shade: a dancer who left the ball early. His fight is the same waltz, with the weight of nine hundred years on every first beat.
  shade: [{ bpm: 168, vol: 0.98, tr: -2, mix: 'acts', dyn: true, meter: 3, phrase: 12 }, B => {
    const S1 = 'Dm | Dm | Eb/D | Gm/D | Bbm/Db | A/E | A/C# | A', A1 = 'Dm | Gm/D | A/C#:1 Dm:2 | Dm | F/A | Gm | Gm/Bb:1 A:2 | A | A/E | Bb/D | Gm:1 A:2 | A7 | Dm | Gm/Bb | A/C#:1 Dm:2 | Dm';
    const a = 'D4:2 A4:1 G4:3 E4:1 F4:5 F4:2 C5:1 Bb4:3 G4:1 A4:5 A4:2 E5:1 D5:3 Bb4:1 C#5:5 D5:2 A5:1 G5:3 E5:1 F5:5', turn = 'D3:2 G2:1 A2:3 C3:1 Bb2:5 Db3:2 F3:1 E3:3 C#3:1 A2:5';
    const low = s => s.bass('ground', { lo: 24, v: 0.38 }).drum('giant', 'X.....X..x..', { rate: 0.5, v: 0.8 }).drum('hide', '..xx....x.xx', { rate: 0.5, v: 0.42 }).pulse('bassspic', 'XooxooXooxxo', { rate: 0.5, lo: 26, v: 0.6 }).ost('cellispic', { rate: 0.5, lo: 45, v: 0.5, pat: [0, 2, 4, 3, 1, 2] }).arp('harpsi', { rate: 1, lo: 57, pat: [-1, 2, 2], d: 0.6, v: 0.34 });
    const mid = s => s.ost('violaspic', { lay: 1, rate: 0.5, lo: 57, v: 0.42, pat: [0, 4, 2, 4, 1, 4] }).pad('organ', { lay: 1, lo: 50, hi: 65, v: 0.34 }).bass('pedal', { lay: 1, lo: 34, v: 0.42 }).choir('menah', { lay: 1, lo: 45, hi: 58, n: 2, v: 0.5 }).bass('tubastac', { lay: 1, rate: 1, pat: 'x..', lo: 32, v: 0.6 });
    const top = s => s.ost('violinspic', { lay: 2, rate: 0.5, lo: 69, v: 0.42, pat: [0, 2, 4, 2, 1, 2], fill: 1 }).drum('snare', 'x.oxoox.oxoo', { lay: 2, rate: 0.5, v: 0.28 }).tide('womenah', { lay: 2, lo: 69, hi: 81, n: 2, v: [0.1, 0.7] }).bass('trombonestac', { lay: 2, rate: 1, pat: 'xoo', lo: 41, v: 0.5 }).tide('tremviolins', { lay: 2, lo: 74, hi: 86, n: 2, v: [0.08, 0.44] });
    return B
      .sec(8, S1, s => top(mid(low(s))).blow(0, 0.9).line('trombone', turn, { v: 0.76 }).line('tuba', turn, { v: 0.6, lead: false }))
      .sec(16, A1, s => top(mid(low(s))).line('horn', a, { v: 0.8 }).line('celli', a, { oct: -1, v: 0.6, lead: false }).line('violins', a, { lay: 1, oct: 1, v: 0.66, lead: false }).line('trumpet', a, { lay: 2, v: 0.6, lead: false }).sing('womenah', a, { lay: 2, v: 0.8, lead: false }).hit('abyss', 24, { n: 45, v: 0.5, d: 3 }))
      .sec(8, S1, s => top(mid(low(s))).blow(0, 0.8).line('trombone', turn, { v: 0.84 }).both('chant', 'line', turn, { v: 0.9, lead: false }).line('horn', turn, { oct: 1, v: 0.6, lead: false }).build(24, 9, 0.6)); }],
  // The moon in both hands. One voice. Nothing else but the hall, and at the very end the ground under it.
  moon: [{ bpm: 46, vol: 1.1, tr: -2, mix: 'one', hall: 'cathedral' }, B => B
    .sec(8, 'Dm', s => s.line('solo', '-:0.5 D4:3 A4:1.5 G4:5 -:1.5 E4:1 F4:5.5 -:2.5 F4:3 C5:1.5 Bb4:4.5 -:2.5', { v: 0.62, lead: false }), { mark: true })
    .sec(9, 'Dm', s => s.line('solo', 'G4:1 A4:6 -:3 A4:3 E5:1.5 D5:5 -:1.5 Bb4:1 C5:5 -:3 G4:1 A4:4 -:1', { v: 0.7, lead: false }).long('silver', 6, 24, 74, 0.02, 0.1))
    .sec(8, 'Dm', s => s.line('solo', 'D5:3 A5:2 G5:6 -:2 E5:1.5 F5:7.5 -:3 E5:1 D5:6', { v: [0.78, 0.5], lead: false }).long('silver', 6, 24, 74, 0.1, 0.02).long('ground', 12, 18, 26, 0.02, 0.16), {})],
  // Morning. Low strings under the bells; then the sun comes over the edge, and the tune is at home for the first time in nine hundred years.
  // Morning, written to the picture (seconds): twelve strokes 2.35 apart from 0 to 25.85, four people speak at 12.4, 19.2, 27.2 and
  // 35.2, the sun at 41.8, one note alone from 51.5 to 55 (a child counts into it), gone at 62, then an echo. Eleven bars before the sun give the speed.
  morning: [{ bpm: 44 * 60 / 41.8, vol: 1.05, loop: false, mix: 'one', hall: 'cathedral', dyn: true }, B => { const at = t => t * 44 / 41.8; return B
    .sec(11, 'Bb/D | Bb/D | Gm/D | Gm/D | Bb/D | Bb/D | Gm/D | C/E | F | G | A7sus4:2 A7:2', s => { for (let i = 0; i < 12; i++) s.hit('toll', at(i * 2.35), { n: 50, v: i === 11 ? 0.6 : 0.42 + 0.01 * i, d: 6, send: 1 }); s.bass('ground', { lo: 24, v: [0.06, 0.4] }).bass('basses', { lo: 26, v: [0.1, 0.5] }).pad('celli', { lo: 45, hi: 60, n: 2, v: [0.08, 0.6] }).pad('menoo', { from: 3, lo: 43, hi: 57, n: 2, v: [0.05, 0.6] }).pad('violas', { from: 5, lo: 55, hi: 69, n: 2, v: [0.05, 0.62] }).pad('womenoo', { from: 7, lo: 62, hi: 77, n: 2, v: [0.05, 0.62] }).pad('violins', { from: 8, lo: 69, hi: 83, n: 2, v: [0.05, 0.68] }).pad('horn', { from: 9, lo: 53, hi: 69, n: 2, v: [0.1, 0.66] }).arp('harp', { from: 9, rate: 0.25, lo: 60, pat: [0, 1, 2, 3, 4, 5, 6, 7], v: [0.1, 0.62] }).long('tremviolins', 37, 7, 81, 0.02, 0.5).build(44, 6, 0.7); })
    // the sun: the tune twice as fast as it ever was, in major, and its last note is the one that stays
    .sec(4, 'D:2 G/D:2 | D | D | D', s => { const t = 'D4:1.5 A4:0.5 G4:2 E4:0.5 F#4:3.5'; s.hit('crash', 0, { v: 0.5 }).hit('giant', 0, { v: 0.8 }).hit('gong', 0, { v: 0.4 }).line('horn', t, { v: [0.86, 0.6] }).line('trumpet', t, { oct: 1, v: [0.6, 0.4], lead: false }).line('violins', t, { oct: 1, v: [0.8, 0.5], lead: false }).sing('womenah', t, { oct: 1, v: [0.8, 0.5], lead: false }).pad('menah', { to: 2, lo: 45, hi: 60, n: 2, v: [0.74, 0.14] }).pad('organ', { to: 2, lo: 50, hi: 66, n: 3, v: [0.5, 0.05] }).pad('trombone', { to: 1, lo: 45, hi: 60, n: 2, v: [0.7, 0.3] }).pad('violas', { to: 2, lo: 57, hi: 71, n: 3, v: [0.62, 0.06] }).pad('celli', { to: 2, lo: 45, hi: 58, n: 2, v: [0.62, 0.05] }).bass('basses', { to: 2, lo: 26, v: [0.62, 0.05] }).bass('pedal', { to: 1, lo: 36, v: [0.6, 0.3] }).bass('ground', { to: 2, lo: 24, v: [0.5, 0.04] }).arp('harp', { to: 2, rate: 0.5, lo: 62, pat: [0, 1, 2, 3, 4, 3, 2, 1], v: [0.5, 0.08] })
      .long('womenoo', 6, at(62) - 50, 78, 0.34, 0.02).long('violins', 6, at(62) - 50, 78, 0.2, 0.01); })
    .sec(5, 'D | D | D | D | D', s => s.line('piano', 'D4:1.5 A4:0.5 G4:2 E4:0.5 F#4:4', { at: at(64) - 60, v: 0.3 })); }],
});

// ---------- What the game asks for ----------

const S11 = { state: 'idle', scene: null, opt: {}, five: 0, showFive: 0, look: '', at: 0, done: '', until: 0, bloom: 0, film: null, turn: 0, pend: null, level: 0, calmT: 0 };

// The extra players: fetched once the orchestra sits, so that they never delay the start of the game.
function loadChoir(src = 'assets/orchestra11.js') {
  if (S11.state !== 'idle') return; S11.state = 'loading';
  const s = document.createElement('script'); s.src = src; s.async = true; s.onerror = () => { S11.state = 'failed'; };
  s.onload = () => { const all = window.ORCHESTRA11, small = scoreSmall(); if (small) for (const k of ['menah2', 'womenah2', 'tremviolas', 'tremviolins', 'greatgong', 'gongroll', 'silver']) delete all[k]; // Light: one choir, at two thirds of the rate
    decodeOrchestra(all, small ? 22050 : 32000).then(() => { for (const a in ALIAS11) if (SCORE.bank[ALIAS11[a]]) SCORE.bank[a] = SCORE.bank[ALIAS11[a]]; window.ORCHESTRA11 = null; S11.state = 'ready'; scoreWarmHall(); }, err => { S11.state = 'failed'; window.ORCHESTRA11 = null; console.warn('The choir could not come', err); }); };
  document.head.appendChild(s);
}
// The cathedral is built in small steps between frames, as soon as there is sound at all.
function scoreWarmHall() { const E = AUDIO.ctx && scoreEngine(); if (scoreSmall()) return; if (!E) { setTimeout(scoreWarmHall, 700); return; } const r = E.warm('cathedral').next(); if (r.done) E.hallOf('cathedral'); else setTimeout(scoreWarmHall, G.running && !G.paused ? 25 : 4); }
const waitForSeats = setInterval(() => { if (SCORE.state === 'loading' || SCORE.state === 'idle') return; clearInterval(waitForSeats); if (SCORE.state === 'ready') setTimeout(loadChoir, 1200); }, 400);

const SCENES11 = { storm: 1, five: 1, blight1: 1, blight2: 1, blight3: 1, colour: 1, farewell: 1, hours: 1, court: 1, candles: 1, waltz: 1, case: 1, shade: 1, moon: 1, morning: 1, silence: 1 };
const SHARP11 = new Set(['blight1', 'blight2', 'blight3', 'shade']); // here a change comes on the next bar, not at the end of the phrase
function scoreScene(name, o = {}) {
  if (name && !SCENES11[name]) { console.warn('No such scene:', name); return false; }
  if (name === S11.scene && !o.again) { S11.opt = o; return true; }
  if (name !== S11.scene) S11.turn = 0; S11.scene = name || null; S11.land = R.landN; S11.film = null; S11.opt = o; S11.done = ''; S11.look = ''; if (name) { SCORE.cue = null; if (name !== 'silence') { SCORE.hushTill = 0; SCORE.cutAt = null; } } return true;
}
function scoreGuardian(k, on = true) { const bit = 1 << (k - 1), had = S11.five; S11.five = on ? S11.five | bit : S11.five & ~bit; if (S11.five !== had && on) S11.showFive = 108; } // two rounds of their piece, then the forest again
function scoreGuardians(mask) { S11.five = mask & 31; } // after loading a save: who is already there, without any ceremony
const STRIKE11 = 5; // seconds from the blow to the great chord: the picture is built on it
// The last blow. Returns the seconds until the full orchestra breaks out, so that the picture can be ready for it.
function scoreStrike() {
  const E = SCORE.live, P = scoreCurrent(), now = AUDIO.ctx ? AUDIO.ctx.currentTime : 0; S11.scene = 'colour'; S11.land = R.landN; S11.opt = {}; S11.done = ''; SCORE.cue = null; SCORE.hushTill = 0;
  if (!E || SCORE.state !== 'ready' || !AUDIO.musicOn) return STRIKE11;
  // The blow is something one sees, so it sounds at once. It rings for half a second, then one second of nothing at all, and the great chord comes
  // STRIKE seconds after the blow.
  const C = scorePiece('colour'), hit = now + 0.03, start = hit + STRIKE11 - 4 * 60 / C.bpm;
  for (const q of E.playing) E.stop(q, 0.1, hit); E.clock(0); SCORE.clockSet = 0; E.hit(62 + (P ? P.piece.tr : 0), 0, 1); E.gate(start - 1.12, 1);
  const Q = E.start(C, { at: start, level: 0 }); Q.key = Q.id = 'colour'; S11.level = 0; S11.calmT = 0; S11.bloom = hit + STRIKE11; return S11.bloom - now;
}
// The window breaks and the candles of the hall go out one after another: secs = from now to the last of them (6 to 20). Afterwards: silence, until
// scoreScene(null).
function scoreCandles(secs = 12) { S11.secs = clamp(secs, 6, 20); return scoreScene('candles', { now: true, then: 'silence', again: true, bpm: 12 * 60 / S11.secs }); }
const scoreBloom = () => (S11.bloom && AUDIO.ctx ? S11.bloom - AUDIO.ctx.currentTime : 0); // seconds until the great chord, below zero after it
// Has the return of colour sung its whole tune and closed? Then a silence may follow without cutting it. Also true when nothing of it sounds.
const scoreRested = () => { const P = scoreCurrent(); return !P || P.key !== 'colour' || !AUDIO.musicOn || SCORE.live.beatAt(P, AUDIO.ctx.currentTime) >= 70; };
// A film leads its music: call this every frame with the seconds since the first beat, as the film counts them (it runs slower for somebody who has
// to read, and stands still in a pause). The orchestra follows like a conductor who watches the picture.
function scoreFollow(t) {
  if (!AUDIO.ctx) return; const c = AUDIO.ctx.currentTime, F = S11.film || (S11.film = { t0: t, c0: c, rate: 1 }); F.t = t; F.c = c; F.idle = 0;
  if (c - F.c0 > 0.4) { F.rate += (clamp((t - F.t0) / (c - F.c0), 0, 1.5) - F.rate) * 0.6; F.t0 = t; F.c0 = c; }
}
function scoreLook(v, secs = 0.8) { if (v === 'sag') { S11.look = 'sag'; S11.sag = secs; } else S11.look = v ? 'stop' : ''; }

// A scene, a bed and the black glass belong to the world they were called in: whoever leaves it, or loads another game, takes nothing of them along.
function leave11() {
  if (S11.scene && S11.land !== R.landN) { S11.scene = null; S11.opt = {}; S11.done = S11.look = ''; S11.bloom = S11.at = 0; }
  if (S11.bedLand !== undefined && S11.bedLand !== R.landN || !G.running && !G.title) { S11.bedLand = undefined; for (const n in S11BUS.beds) sfx11.bed(n, 0); sfx11.dull(0); }
}
// What should sound now, or null if the rest of the game may choose.
function wanted11() {
  if (S11.scene) return S11.scene;
  if (G.running && !G.title && G.planet && G.planet.id === 'earth' && typeof wanted13 === 'function') return wanted13(); // js/score13.js
  if (!G.running || G.title || !G.planet || G.flight || G.prologue || G.hush || SCORE.cue || G.kart) return null;
  if (G.enemies.some(e => e.storyBoss && !e.dead) || G.bossDoneT > 0 || SCORE.won) return null;
  const done = id => typeof chapterHas === 'function' && chapterHas(id);
  if (G.planet.id === 'verdant' && !done('v_queen')) return S11.five && (S11.showFive > 0 || S11.five === 31) ? 'five' : 'storm';
  if (G.planet.id === 'nocturne' && !done('n_moon')) return 'hours';
  return null;
}
// Called every frame by js/score.js. True: this moment belongs to these scenes.
function score11(dt, E, P) {
  const key = wanted11(), now = AUDIO.ctx.currentTime; if (!key) { S11.level = 0; return false; }
  if (S11.showFive > 0 && key === 'five') S11.showFive -= dt;
  if (key === 'silence') { if (P) E.stop(P, S11.opt.fade || 3.5); return true; }
  const mine = P && P.key === key;
  if (mine && E.over(P)) { E.stop(P, 0.6); S11.done = key; const next = S11.opt.then; if (S11.scene === key) { if (next) scoreScene(next, S11.opt.yields ? { yields: 1 } : {}); else if (next === null) scoreScene(null); } return true; }
  if (S11.done === key) return true;
  // The ball: it breaks off within a twentieth of a second and goes on from the same bar.
  if (key === 'waltz') {
    if (S11.look) { if (mine) { S11.turn++; S11.at = Math.max(0, E.beatAt(P, now)); if (S11.look === 'sag') { E.droop(P, S11.sag); } else E.stop(P, 0.05); } return true; }
  }
  const mask = key === 'five' ? S11.five : null, held = SCORE.held, ask = key === 'waltz' ? S11.turn : typeof ask13 === 'function' ? ask13(key) : 0; // at the ball one more part of the orchestra that is not there comes in after every stop
  if (S11.film && !G.paused && (S11.film.idle += dt) > 2) S11.film = null; // the film is over: the rest at its own speed
  const F = S11.film; if (F && G.paused && now - F.c > 0.3) { if (mine) E.stop(P, 1.2); return true; }
  if (F && mine && now - F.c < 0.5 && Math.abs(E.follow(P, F.t + (now - F.c) * F.rate, F.rate)) > 6) { E.stop(P, 1); return true; } // too far apart: it begins again where the picture is
  if (!mine) {
    if (S11.opt && S11.opt.ready && !S11.opt.ready()) return true; // it waits for its picture
    E.cap = Math.max(E.cap, scoreCap(64, 48));
    const o = S11.opt, piece = o.bpm ? Object.assign({}, scorePiece(key), { bpm: o.bpm }) : scorePiece(key), sharp = SHARP11.has(key) || P && SHARP11.has(P.key), lv = mask !== null ? mask : Math.min(held === null ? ask : held, piece.mix.length - 1);
    let at = now + (o.now ? 0.05 : 0.15), from = 0;
    if (P && P.key !== 'hours') { // the evening outdoors is almost nothing: nobody waits for its phrase
      const bar = P.piece.meter || 4, phrase = P.piece.phrase || 16, end = E.nextBeat(P, phrase); at = o.now ? now + 0.05 : sharp || !SCENES11[P.key] ? E.nextBeat(P, bar) : end - now < 9 ? end : E.nextBeat(P, bar * 2);
      const wait = at - now; if (sharp && wait > 1) E.lift(at, 62 + piece.tr, wait); E.stop(P, o.now || sharp ? 0.3 : 3, at);
    } else if (P) E.stop(P, 3, at);
    if (key === 'waltz' && S11.at) { from = Math.floor(S11.at / 3) * 3 % piece.beats; S11.at = 0; } else if (piece.loop && piece.marks.length > 1 && (SCORE.first[key] || 0) > 0 && !sharp) from = piece.marks[SCORE.first[key] % piece.marks.length];
    else if (key === 'waltz') from = 6; if (F && F.t > 0.4) from = Math.max(0, (F.t + at - now) * piece.bpm / 60);
    SCORE.first[key] = (SCORE.first[key] || 0) + 1; const Q = E.start(piece, { at, from, level: lv, fadeIn: from && key !== 'waltz' ? 1.2 : 0.02 }); Q.key = Q.id = key; S11.level = lv; S11.calmT = 0; SCORE.want = key; SCORE.done = null; return true;
  }
  E.cap = Math.max(E.cap, scoreCap(64, 48));
  if (mask !== null) { if (mask !== P.level) E.setLevel(P, mask, P.piece.meter); return true; }
  const top = P.piece.mix.length - 1; S11.level = Math.min(S11.level, top); const lv = Math.min(top, held !== null ? held : Math.max(ask, G.combatT > 0 ? 2 : 0));
  if (lv > S11.level) { S11.level = lv; S11.calmT = 0; E.setLevel(P, lv); } else if (lv < S11.level) { if ((S11.calmT += dt) > (SHARP11.has(key) ? 0.1 : 4)) { S11.calmT = 0; S11.level--; E.setLevel(P, S11.level, P.piece.meter); } } else S11.calmT = 0;
  return true;
}

// ---------- The sounds of the dark worlds ----------
// All of them: sfx11.name(loudness 0..1, pan -1..1). They use the recorded players where they have come and tones where not, and go
// through a bus of their own, because js/nature.js is silent in films.

const S11BUS = { out: null, hall: null, beds: {} };
function bus11() {
  const ctx = AUDIO.ctx; if (!ctx || AUDIO.muted || ctx.state !== 'running') return null;
  if (S11BUS.ctx !== ctx) { S11BUS.ctx = ctx; S11BUS.beds = {}; S11BUS.out = ctx.createGain(); S11BUS.out.gain.value = 0.9; S11BUS.out.connect(AUDIO.master); S11BUS.wet = ctx.createGain(); S11BUS.wet.gain.value = 1; const E = scoreEngine(); S11BUS.wet.connect(E ? E.hallOf('cathedral') : AUDIO.rev); }
  return S11BUS;
}
const near11 = (v, a, b) => v + (Math.random() * 2 - 1) * (b === undefined ? a : b);
// A recording of the choir's box as a sound: n moves it by semitones from where it was played (0 = as recorded).
function rec11(name, i, { vol = 0.5, n = 0, pan = 0, lp, hp, wet = 0.3, at = 0, from = 0, dur, attack = 0.005, fade = 0.3 } = {}) {
  const B = bus11(), inst = B && SCORE.bank[name]; if (!inst || !inst.notes.length) return false; const ctx = AUDIO.ctx, s = inst.notes[i % inst.notes.length], src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime + 0.01 + at, r = Math.pow(2, n / 12);
  src.buffer = s.buf; src.playbackRate.value = r; const len = dur || (inst.loop ? 2 : (s.buf.duration - s.start - from) / r); if (inst.loop) { src.loop = true; src.loopStart = s.a; src.loopEnd = s.b; }
  let last = src; for (const [k, f] of [['lowpass', lp], ['highpass', hp]]) if (f) { const q = ctx.createBiquadFilter(); q.type = k; q.frequency.value = f; q.Q.value = 0.5; last.connect(q); last = q; }
  const v = vol * s.gain; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.setValueAtTime(v, Math.max(t + attack, t + len - fade)); g.gain.linearRampToValueAtTime(0, t + len); p.pan.value = clamp(pan, -1, 1);
  last.connect(g).connect(p); p.connect(B.out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; p.connect(w).connect(B.wet); } src.start(t, s.start + from); src.stop(t + len + 0.05); return true;
}
function tone11(type, f0, f1, dur, vol, { at = 0, pan = 0, attack = 0.01, wet = 0.2, hold = 0 } = {}) {
  const B = bus11(); if (!B) return; const ctx = AUDIO.ctx, t = ctx.currentTime + 0.01 + at, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); if (hold) g.gain.setValueAtTime(vol, t + attack + hold); g.gain.exponentialRampToValueAtTime(0.0002, t + dur); p.pan.value = clamp(pan, -1, 1); o.connect(g).connect(p); p.connect(B.out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; p.connect(w).connect(B.wet); } o.start(t); o.stop(t + dur + 0.05);
}
function air11(kind, f0, f1, dur, vol, { at = 0, pan = 0, q = 0.7, peak = 0.3, wet = 0.2, pan2 } = {}) {
  const B = bus11(); if (!B) return; const ctx = AUDIO.ctx, t = ctx.currentTime + 0.01 + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = AUDIO.noise; s.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * peak); g.gain.exponentialRampToValueAtTime(0.0002, t + dur); p.pan.setValueAtTime(clamp(pan, -1, 1), t); if (pan2 !== undefined) p.pan.linearRampToValueAtTime(clamp(pan2, -1, 1), t + dur);
  s.connect(f).connect(g).connect(p); p.connect(B.out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; p.connect(w).connect(B.wet); } s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
// A very low tone with its overtones: a large loudspeaker plays the ground, a small one plays the ladder above it, and the ear adds the ground itself.
function low11(f0, f1, dur, vol, o = {}) { [[1, 0.62], [2, 0.5], [3, 0.4], [4, 0.28], [5, 0.17], [6, 0.1]].forEach(([k, v]) => tone11('sine', f0 * k, f1 * k, dur * (k > 1 ? 0.85 : 1), vol * v, o)); }
const KEY11 = () => { const P = scoreCurrent(); return P && !P.piece.name.startsWith('night') ? P.piece.tr : 0; }; // colours ring in the key of what is playing
const FIVE11 = [[50, 'deep'], [57, 'skin'], [67, 'wings'], [76, 'glass'], [54, 'horn']]; // D A G E F sharp: the tune, one note for each guardian

const sfx11 = {
  // ---- Verdant
  // Ink that creeps: many small wet mouths over something heavy that is dragged.
  ink(v = 1, pan = 0) { for (let i = 0, t = 0; i < 16; i++) { t += Math.random() * 0.13; const f = 150 + Math.random() * 420; tone11('sine', f, f * (1.5 + Math.random()), 0.05 + Math.random() * 0.06, 0.1 * v * (0.4 + Math.random()), { at: t, pan: near11(pan, 0.35), attack: 0.008, wet: 0.1 }); } air11('lowpass', 420, 190, 1.7, 0.26 * v, { pan: pan - 0.2, pan2: pan + 0.2, q: 3, peak: 0.5 }); rec11('bowed', 2, { vol: 0.1 * v, n: -17, pan, lp: 700, dur: 1.9, attack: 0.5, fade: 0.8, wet: 0.5 }); },
  // The edge has moved for good (a guardian has left its home): the ground is swallowed, far and wide.
  inkRises(v = 1) { rec11('abyss', 0, { vol: 0.42 * v, n: -4, lp: 900, attack: 0.9, wet: 0.7 }); rec11('gongroll', 0, { vol: 0.2 * v, n: -12, lp: 1400, wet: 0.7 }); for (let k = 0; k < 4; k++) setTimeout(() => sfx11.ink(0.8 * v, near11(0, 0.8)), 350 + k * 520); },
  giantStep(v = 1, pan = 0) { rec11('giant', 0, { vol: 0.62 * v, n: near11(-4, 0.7), pan, wet: 0.5 }) || SFX.impact(0.6 * v); low11(52, 27, 1.1, 0.5 * v, { pan: pan * 0.3 }); air11('bandpass', 320, 150, 0.7, 0.3 * v, { pan, q: 0.8, peak: 0.05 }); air11('lowpass', 900, 160, 1.3, 0.3 * v, { at: 0.04, pan, peak: 0.06 }); air11('bandpass', 2400, 900, 0.8, 0.035 * v, { at: 0.18, pan: near11(pan, 0.3), peak: 0.2 }); },
  // Thunder: far = metres. Near: the crack first. Far: only the ground, later.
  thunder(v = 1, pan = 0, far = 600) { const at = Math.min(6, far / 343), k = clamp(1 - far / 2600, 0.15, 1); if (far < 500) { air11('highpass', 1800, 500, 0.35, 0.34 * v, { at, pan, peak: 0.02, wet: 0.5 }); rec11('hide', 1, { vol: 0.5 * v, n: -9, at, pan }); } rec11('thunder', 0, { vol: 0.8 * v * k, n: -5, at, pan: pan * 0.6, lp: 200 + 1500 * k * k, dur: 5.5, attack: 0.08 + far / 2500, fade: 4.2, wet: 0.5 }); rec11('giant', 1, { vol: 0.6 * v * k, n: -8, at: at + 0.03, pan: pan * 0.6, lp: 160 + 1200 * k, attack: 0.03, wet: 0.5 }); air11('lowpass', 260 + 700 * k, 60, 4.6, 0.62 * v * k, { at, pan, pan2: -pan * 0.6, peak: 0.12, wet: 0.4 }); air11('bandpass', 170 + 160 * k, 120, 3.8, 0.5 * v * k, { at: at + 0.05, pan, q: 0.6, peak: 0.1, wet: 0.4 }); },
  // Wood as old as the world, under a load.
  creak(v = 1, pan = 0) { let t = 0; const n = 12 + Math.floor(Math.random() * 10); for (let i = 0; i < n; i++) { const k = Math.sin(Math.PI * i / n), f = 132 + 60 * k + Math.random() * 12; t += 0.028 + 0.075 * (1 - k) + Math.random() * 0.014; tone11('triangle', f, f * 0.92, 0.07, 0.17 * v * (0.3 + k), { at: t, pan, attack: 0.002, wet: 0.5 }); tone11('sine', f * 3.7, f * 3.5, 0.03, 0.05 * v * (0.3 + k), { at: t, pan, attack: 0.001, wet: 0.5 }); } air11('bandpass', 380, 300, t + 0.2, 0.05 * v, { pan, q: 4, peak: 0.5 }); },
  heart(v = 1, pan = 0) { for (const [at, k] of [[0, 1], [0.27, 0.66]]) { rec11('giant', 1, { vol: 0.4 * v * k, n: -2, at, pan, lp: 190, wet: 0.15, dur: 0.8 }); low11(64, 40, 0.2, 0.42 * v * k, { at, pan, wet: 0.05 }); rec11('hide', 0, { vol: 0.34 * v * k, n: -10, at, pan, lp: 520, wet: 0.1 }); } },
  // The Queen breathes, once in ten seconds: in, a stop, and out.
  queenBreath(v = 1, pan = 0) { air11('bandpass', 210, 420, 2.3, 0.24 * v, { pan, q: 1.4, peak: 0.8, wet: 0.5 }); air11('lowpass', 520, 110, 4.2, 0.62 * v, { at: 2.6, pan, q: 1, peak: 0.14, wet: 0.6 }); rec11('menoo', 0, { vol: 0.3 * v, n: -12, at: 2.6, pan, lp: 500, dur: 3.8, attack: 0.5, fade: 2.6, wet: 0.7 }); low11(46, 32, 3.6, 0.24 * v, { at: 2.6, attack: 0.5 }); air11('bandpass', 420, 230, 3.4, 0.2 * v, { at: 2.6, pan, q: 0.9, peak: 0.16, wet: 0.6 }); },
  hive(v = 1, pan = 0, lit = 0) { for (const [i, n] of [[0, 0], [1, -5], [2, -8]].slice(0, 1 + Math.round(lit * 2))) rec11('menoo', i, { vol: 0.17 * v, n: near11(n, 0.06), pan: near11(pan, 0.3), dur: 4.5, attack: 1.2, fade: 2, wet: 0.7, lp: 900 }); air11('bandpass', 146, 150, 4.2, 0.12 * v, { pan, q: 22, peak: 0.5 }); air11('bandpass', 220, 226, 4.2, 0.07 * v * (0.3 + lit), { pan, q: 26, peak: 0.5 }); },
  thorn(v = 1) { sfx11.creak(1.1 * v); rec11('bowed', 0, { vol: 0.2 * v, n: -9, dur: 1.6, attack: 0.3, fade: 0.5, wet: 0.6 }); air11('lowpass', 1400, 200, 0.7, 0.5 * v, { at: 1.15, peak: 0.05 }); rec11('hide', 2, { vol: 0.5 * v, n: -5, at: 1.15 }); sfx11.ink(0.5 * v); },
  hillBreath(v = 1, pan = 0) { air11('lowpass', 260, 900, 2.4, 0.4 * v, { pan, peak: 0.7, wet: 0.5 }); air11('bandpass', 1500, 500, 4.2, 0.16 * v, { at: 1.6, pan: -0.8, pan2: 0.8, q: 0.4, peak: 0.25, wet: 0.5 }); low11(58, 36, 4, 0.22 * v, { at: 0.6, pan, attack: 1 }); rec11('menoo', 0, { vol: 0.24 * v, n: -7, at: 0.8, dur: 3.6, attack: 0.8, fade: 2.2, lp: 600, wet: 0.7 }); },
  vine(v = 1, opens = false) { sfx11.creak(0.6 * v, 0.1); air11('bandpass', opens ? 700 : 2200, opens ? 2600 : 800, 1.0, 0.09 * v, { q: 1.2, peak: 0.6 }); if (opens) rec11('chime', 2, { vol: 0.2 * v, n: 2 + KEY11(), at: 0.7, wet: 0.7 }); },
  // The five colours: k = 1 to 5. big: a blow of colour in the fight.
  colour(k = 1, v = 1, big = false) {
    const [m, kind] = FIVE11[clamp(Math.round(k), 1, 5) - 1], n = m + KEY11(), hz = midiHz(n), up = n < 60 ? 24 : n < 70 ? 12 : 0;
    if (big) { rec11('giant', 0, { vol: 0.7 * v, wet: 0.5 }); rec11('abyss', 1, { vol: 0.3 * v, n: (n - 38) % 12 - 12 * (((n - 38) % 12) > 6 ? 1 : 0), wet: 0.5 }); air11('bandpass', 500, 5200, 0.7, 0.34 * v, { q: 0.6, peak: 0.12, wet: 0.5 }); air11('lowpass', 2600, 260, 1.6, 0.4 * v, { at: 0.1, peak: 0.05 }); }
    rec11('womenah', 2, { vol: 0.3 * v, n: n + up - 67 - (n + up > 78 ? 12 : 0), dur: big ? 2.8 : 3.6, attack: big ? 0.05 : 0.5, fade: 2, wet: 0.8, pan: 0.25 }); rec11('menah', 3, { vol: 0.26 * v, n: (n % 12) + 48 - 53, dur: big ? 2.8 : 3.6, attack: big ? 0.05 : 0.5, fade: 2, wet: 0.8, pan: -0.25 });
    rec11('chime', 2, { vol: 0.42 * v, n: (n % 12) + (n % 12 < 6 ? 72 : 60) - 72, wet: 0.7 }); [1, 2, 3, 4].forEach((h, i) => tone11('sine', hz * h * (up === 24 ? 2 : 1), hz * h * (up === 24 ? 2 : 1), 2.6 - i * 0.4, 0.07 * v / h, { at: i * 0.05, pan: (i % 2 ? 0.4 : -0.4), attack: 0.02, wet: 0.6 })); if (kind === 'skin') rec11('hide', 0, { vol: 0.5 * v }); if (kind === 'wings') air11('bandpass', 3200, 5200, 1.4, 0.05 * v, { q: 2, peak: 0.4 });
  },
  inkBurst(v = 1) { rec11('greatgong', 0, { vol: 0.4 * v, wet: 0.6 }); rec11('giant', 0, { vol: 0.9 * v, n: -3, wet: 0.6 }); air11('lowpass', 5200, 300, 2.6, 0.7 * v, { peak: 0.03, wet: 0.5 }); for (let i = 0; i < 26; i++) { const f = 700 + Math.random() * 1900; tone11('sine', f, f * 0.6, 0.06, 0.05 * v * Math.random(), { at: 0.3 + Math.random() * 1.8, pan: near11(0, 0.9), attack: 0.002, wet: 0.2 }); } },
  // ---- Nocturne
  // One long cold breath, and your light is out.
  courtBreath(v = 1, pan = 0) { air11('bandpass', 760, 300, 2.7, 0.3 * v, { pan, pan2: pan * 0.2, q: 1.1, peak: 0.55, wet: 0.7 }); rec11('womenoo', 0, { vol: 0.15 * v, n: near11(-3, 0.3), pan, dur: 3, attack: 1.4, fade: 1.2, wet: 0.9 }); air11('lowpass', 1300, 170, 0.5, 0.42 * v, { at: 2.2, pan: pan * 0.2, peak: 0.1 }); },
  ghost(v = 1, pan = 0) { rec11('womenoo', Math.floor(Math.random() * 3), { vol: 0.13 * v, n: near11(-2, 0.4), pan, dur: 4.2, attack: 1.8, fade: 2, wet: 1, lp: 1400 }); air11('bandpass', 420, 300, 3.8, 0.06 * v, { pan, pan2: -pan * 0.6, q: 5, peak: 0.5, wet: 0.8 }); },
  // The castle breathes: stone, cellars, nine hundred years of air.
  castle(v = 1) { air11('lowpass', 90, 190, 4.4, 0.62 * v, { q: 2.2, peak: 0.75, wet: 0.4, pan: -0.3, pan2: 0.3 }); air11('lowpass', 210, 75, 5.6, 0.6 * v, { at: 4.4, q: 2, peak: 0.12, wet: 0.5, pan: 0.3, pan2: -0.3 }); air11('bandpass', 300, 170, 5.2, 0.2 * v, { at: 4.4, q: 1.2, peak: 0.14, wet: 0.6 }); rec11('menoo', 0, { vol: 0.16 * v, n: -14, at: 4.3, dur: 5, attack: 0.9, fade: 3.4, lp: 420, wet: 0.7 }); if (Math.random() < 0.4) rec11('bowed', 2, { vol: 0.08 * v, n: -19, at: 5.6, lp: 500, wet: 0.9 }); },
  farBell(v = 1, pan = 0.3) { rec11('toll', 0, { vol: 0.2 * v, n: near11(-20, 0.05), pan, lp: 1500, wet: 1 }) || SFX.tellHeavy(0.2 * v); },
  strike(v = 1, i = 0) { rec11('toll', 0, { vol: 0.42 * v, n: -10 + KEY11(), pan: -0.1, wet: 0.8 }); rec11('giant', 0, { vol: 0.16 * v, lp: 300 }); }, // one of the twelve
  heads(v = 1) { for (let i = 0; i < 14; i++) { const at = Math.random() * 0.028, pan = near11(0, 0.9); tone11('square', 2300 + Math.random() * 900, 900, 0.016, 0.07 * v, { at, pan, attack: 0.001, wet: 0.7 }); air11('bandpass', 3600, 1700, 0.03, 0.2 * v, { at, pan, q: 2, peak: 0.05, wet: 0.7 }); } rec11('hide', 1, { vol: 0.12 * v, n: 9, hp: 500, wet: 0.7 }); }, // every head, one dry click
  candle(v = 1, pan = 0) { air11('lowpass', 1500, 260, 0.24, 0.2 * v, { pan, peak: 0.12 }); air11('highpass', 3500, 6500, 0.7, 0.012 * v, { at: 0.12, pan, peak: 0.2 }); },
  flame(v = 1, pan = 0) { air11('bandpass', 500, 1500, 0.6, 0.24 * v, { pan, q: 0.8, peak: 0.2 }); rec11('chime', 0, { vol: 0.16 * v, n: 2 + KEY11(), at: 0.12, pan, wet: 0.8 }); rec11('womenoo', 1, { vol: 0.07 * v, n: -2 + KEY11(), at: 0.1, dur: 2.4, attack: 0.5, fade: 1.6, wet: 0.9 }); },
  iron(v = 1, pan = 0) { rec11('bowed', 2, { vol: 0.22 * v, n: -14, pan, dur: 2.4, attack: 0.4, fade: 0.9, wet: 0.6 }); sfx11.creak(0.4 * v, pan); rec11('hide', 0, { vol: 0.34 * v, n: -7, at: 1.7, pan }); },
};
// Beds that go on: call them every frame (or whenever it changes) with a level from 0 to 1. sfx11.bed('ink', 0.4), 'storm', 'inside'.
const BEDS11 = {
  ink: B => { const c = AUDIO.ctx, a = loop11(6, (d, sr) => { let y = 0, z = 0; for (let i = 0; i < d.length; i++) { y += 0.02 * (Math.random() * 2 - 1 - y); d[i] = y * 1.6; } for (let k = 0; k < 90; k++) { const at = Math.floor(Math.random() * (d.length - sr * 0.12)), f = 120 + Math.random() * 380, n = Math.floor(sr * (0.03 + Math.random() * 0.07)), g = 0.03 + 0.13 * Math.random() ** 2; z = 0; for (let i = 0; i < n; i++) { const e = Math.sin(Math.PI * i / n); z += 2 * Math.PI * f * (1 + 0.9 * i / n) / sr; d[at + i] += g * e * e * Math.sin(z); } } }), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; a.connect(f); return [a, f, 1.0]; },
  storm: B => { const c = AUDIO.ctx, a = loop11(8, (d, sr) => { let lo = 0, hi = 0, w = 0; for (let i = 0; i < d.length; i++) { const x = Math.random() * 2 - 1, t = i / d.length; lo += 0.012 * (x - lo); hi += 0.32 * (x - hi); w = 0.62 + 0.26 * Math.sin(2 * Math.PI * (2 * t)) + 0.12 * Math.sin(2 * Math.PI * (5 * t + 0.3)); d[i] = (x - hi) * 0.05 + hi * 0.045 + lo * 1.5 * w; } for (let k = 0; k < 420; k++) { const at = Math.floor(Math.random() * (d.length - 900)), g = 0.05 * Math.random() ** 3; for (let i = 0; i < 700; i++) d[at + i] += g * Math.exp(-i / 90) * (Math.random() * 2 - 1); } }), f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 34; a.connect(f); return [a, f, 0.5]; },
  inside: B => { const c = AUDIO.ctx, a = loop11(8, (d, sr) => { let lo = 0, l2 = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lo += 0.006 * (Math.random() * 2 - 1 - lo); l2 += 0.03 * (lo - l2); d[i] = l2 * (9 + 4 * Math.sin(2 * Math.PI * 3 * t)) + 0.05 * Math.sin(2 * Math.PI * Math.round(41 * 8) * t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 2 * t)); } }), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; a.connect(f); return [a, f, 0.9]; },
};
function loop11(secs, write) { const c = AUDIO.ctx, sr = c.sampleRate, n = Math.floor(secs * sr), x = Math.floor(0.4 * sr), raw = new Float32Array(n + x), b = c.createBuffer(1, n, sr), d = b.getChannelData(0); write(raw, sr); for (let i = 0; i < n; i++) d[i] = raw[i]; for (let i = 0; i < x; i++) { const k = i / x; d[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); } const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }
sfx11.bed = (name, level) => {
  if (!BEDS11[name]) return; if (!S11BUS.beds[name] && !(level > 0.01)) return; const B = bus11(); if (!B) return; let b = B.beds[name];
  if (!b) { const [src, end, k] = BEDS11[name](B), g = AUDIO.ctx.createGain(); g.gain.value = 0; end.connect(g).connect(B.out); b = B.beds[name] = { src, g, k, v: 0 }; }
  level = clamp(level, 0, 1); if (Math.abs(level - b.v) < 0.01 && !(level === 0 && b.v)) return; b.v = level; if (level) S11.bedLand = R.landN; b.g.gain.setTargetAtTime(level * b.k, AUDIO.ctx.currentTime, 0.35);
};
// Inside the Blight the world is under black glass: 0 outside, 1 in the middle of it. Every sound of the game goes through this.
sfx11.dull = k => { if (AUDIO.veil) { k = clamp(k, 0, 1); if (Math.abs(k - (S11.dull || 0)) > 0.01 || !k !== !S11.dull) { S11.dull = k; if (k) S11.bedLand = R.landN; AUDIO.veil.frequency.setTargetAtTime(20000 * Math.pow(0.032, k), AUDIO.ctx.currentTime, 0.25); } } };
