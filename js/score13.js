// The music of Earth, "The Long Tuesday". Uses the sheets of js/scorebook.js and the engine of js/score.js, the players of js/score11.js and a small box of
// its own (assets/orchestra13.js: the bells of the town, the hand of the great clock, one old record).
//
// One idea runs through all of it: the night hangs on the note C and does not get home to F. The deep string of the city is a C, the bell of the lanes is
// a C, the record sticks one beat before the tune's last note, a pupil behind a window stops at the same place, and the drive climbs and never arrives.
// At thirteen minutes past four the quarter settles into its hole, on the F, and for the first time that night the tune is sung to its end.
//
// Other files need one line each (all are safe at any time, also before any sound is allowed):
//   scoreScene('thirteen', { now: true })    when the film of the clock's hand begins. The music reads the film's own time, waits with it, and goes when it is skipped
//   earthRecord('car', loudness 0..1)        the one record, in every frame while a car radio is on (js/radio.js)
//   earthBell('haru'|'cathedral'|'fog'|'ship'|'chapel', loudness, pan)    true if it sounded
// The ending with the true fifth key (none of them needs a piece that is playing):
//   nightToll(loudness)      the bell of Nocturne, once, on any world; returns how many seconds it rings
//   starOver(secs, loudness) the star that crosses from left to right and does not fall
//   scoreDawn(secs)          one voice, four notes of the tune, never the last
//   scoreWindow(secs)        the last picture: one held note, the last line of the tune; secs = from now to the click of the lamp, as planned
//   scoreLastNote()          the click itself: the tune comes home. Whenever it is called, also far too early or late
// Afterwards there is silence until scoreScene(null), or until another piece is asked for by name (yields).
// The piece 'finale' has two versions with the same beats; scorePiece takes the one that stays open by itself when fifthKey() is 'true'.
// Everything else finds its moment by itself: the deep string, the drive (LD.on, LD.d), the room (G.flight.race, .act), the sets and the pupil behind the windows (PIANO).

Object.assign(PLAYERS, {
  bharu: [0.92, 0, 2, 0, 0.75, 0], bcath: [0.8, 0, 1.4, 0.38, 0.9, 0], bfog: [0.62, 0, 1, -0.42, 1, 0], bship: [0.38, 0, 0.6, -0.8, 1, 0], bchapel: [0.5, 0, 0.7, 0.06, 1.1, 0], hand: [0.78, 0, 1, 0, 0.5, 0],
});
CHORD_KINDS.m6 = [0, 3, 7, 9];
// The road: level 0 at the bench, 1 half way, 2 at the last third. The city: one more voice for every three jobs done.
Object.assign(MIXES, { road: [[1.35, 0, 0], [1.15, 1, 0], [0.92, 0.95, 1]], gather: [[1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], [1, 1, 1, 1]] });
// Light carries no tremolo strings: there the same players hold their notes.
const light13 = n => (scoreSmall() && { tremviolas: 'violas', tremviolins: 'violins' }[n]) || n;
Object.assign(Passage, {
  // Strings that climb and never arrive. Every passage of six bars goes up one octave, one step a bar: C, D flat, E, G, A flat, B flat, and then C again. There is
  // no F in it, that is the hole they climb over. They come in from the depth unheard and are lost at the top, while the next ones are already under way.
  climb(o = {}) {
    const { v = 0.5, lo = 36, steps = [0, 1, 4, 7, 8, 10], octaves = 4, who = ['tremcelli', 'tremviolas', 'tremviolins', 'tremviolins'], lay = 0 } = o, M = this.B.m, N = steps.length;
    for (let bar = 0; bar < this.len / M; bar++) for (let k = 0; k < octaves; k++) { const j = bar % N, w = Math.pow(Math.sin(Math.PI * (k * N + j + 0.75) / (octaves * N + 0.5)), 1.3), w2 = Math.pow(Math.sin(Math.PI * (k * N + j + 1.5) / (octaves * N + 0.5)), 1.3); this.B.put(light13(who[k]), { lay, lead: false }, this.from + bar * M, M * 1.02, lo + 12 * k + steps[j], v * w * 0.8, v * w2 * 1.1); }
    return this;
  },
  // Everybody at once, out of nothing to a peak after `up` beats, and away again until `end`; the high ones come in later.
  swells(parts, b, up, end) { parts.forEach(([i, n, v], k) => { const c = b + (n > 68 ? 0.9 : 0) + 0.06 * k, p = b + up; this.long(i, c, p - c + 0.3, n, v * 0.06, v, { key: k < 4 || n === 77 ? 1 : 0 }).long(i, p, end - p - 0.1 * k, n, v, v * 0.03, { key: k < 4 || n === 77 ? 1 : 0 }); }); return this; },
});

// Bells do not listen to each other: each swings in its own time, and not even that is exact. from, to, every: seconds of the film. It begins far away
// and comes near (v from, v to). twice: a ship's bell is struck in pairs.
function ring13(B, i, n, { from, to, every, v, w = v, end = 3, seed = 1, twice, d = 6, near, ...o }) {
  const rnd = seededRandom(seed * 7919), beat = B.bpm / 60; for (let t = from, k = 0; t < to; t += every * (0.955 + 0.09 * rnd()), k++) {
    const u = (t - from) / (to - from), left = (to - t) / end, l = (v + (w - v) * Math.min(1, u * 2.4)) * Math.min(1, 0.25 + 0.75 * left) * (0.86 + 0.28 * rnd()) * (near ? near(t) : 1);
    B.put(i, o, t * beat, d, n, l, l); if (twice) B.put(i, o, (t + 0.36 + 0.03 * rnd()) * beat, d, n, l * 0.8, l * 0.8);
  }
}

Object.assign(SCOREBOOK, {
  // Thirteen minutes past four, written to the picture (seconds): the hand moves at 3.6, the great bell at 10.0, the quarter sinks and lands at 24.4, gold runs
  // from 28.5, the sky closes from 37.0 and is whole at 42.4, morning at 46.0, somebody says a word at 48.6, the end at 54.5. One beat is 0.9 seconds:
  // sixteen of them from the bell to the landing, and the first note of the last phrase that is home falls just behind the cut to the morning.
  thirteen: [{ bpm: 60 / 0.9, vol: 1.15, loop: false, mix: 'one', hall: 'cathedral', dyn: true }, B => {
    const at = s => s / 0.9;
    // The deep string that has been there all night. It stops with the rain. Then the hand, and nothing.
    B.sec(3, 'C5', s => s.long('basses', 0, at(2.9), 36, 0.2, 0.06).long('ground', 0, at(2.9), 24, 0.2, 0.04).hit('hand', at(3.6), { v: 1, d: 8 })); B.at = at(10);
    // One hundred and eight. The tune begins under it, low, as if it did not matter, over a C that pulls and pulls.
    B.sec(4, 'Bbmaj7/C:2 C:2 | C:0.5 F/C:3.5 | Dm/C:2 Gm/C:2 | C:0.5 F/C:2 C7sus4:0.75 C7:0.75', s => {
      s.long('ground', 0, 15.9, 24, 0.12, 0.5).long('basses', 0, 15.9, 36, 0.12, 0.62).long('pedal', 6, 9.9, 36, 0.04, 0.5)
        .line('celli', 'D3:1.5 A3:0.5 G3:2 E3:0.5 F3:3.5', { v: [0.3, 0.46] }).line('menoo', 'D3:1.5 A3:0.5 G3:2 E3:0.5 F3:3.5', { v: [0.16, 0.3], lead: false })
        .line('celli', 'F3:1.5 C4:0.5 Bb3:2 G3:0.5 A3:3.4', { at: 8, v: [0.62, 0.96] }).line('horn', 'F3:1.5 C4:0.5 Bb3:2 G3:0.5 A3:3.4', { at: 8, v: [0.5, 0.92], lead: false }).line('womenoo', 'F4:1.5 C5:0.5 Bb4:2 G4:0.5 A4:3.4', { at: 8, v: [0.2, 0.66], lead: false })
        .pad('violas', { from: 1, lo: 53, hi: 67, n: 2, v: [0.06, 0.5] }).pad(light13('tremviolins'), { from: 2.5, lo: 72, hi: 84, n: 2, v: [0.03, 0.42] }).pad('trombone', { from: 3, lo: 43, hi: 58, n: 2, v: [0.04, 0.6] }).pad('organ', { from: 3, lo: 48, hi: 67, n: 3, v: [0.03, 0.4] })
        .long('thunder', 9, 6.9, 60, 0.02, 0.5).long('timproll', 12, 3.9, 48, 0.03, 0.6); });
    // Stone on stone, and it is an F. The second half of the tune, twice as broad as the first.
    B.sec(4, 'F | Bb | Gm:1 C:3 | C:2 F7/C:2', s => { const t = 'A4:3 E5:1 D5:4 Bb4:1 C5:7';
      s.hit('giant', 0, { key: 1, v: 1 }).hit('bassdrumbig', 0, { key: 1, v: 0.8 }).hit('greatgong', 0, { key: 1, v: 0.45, d: 8 }).hit('crash', 0, { key: 1, v: 0.6 })
        .line('horn', t, { v: b => (b < 4 ? 1.2 : 0.88) }).line('trumpet', t, { to: 1.25, v: 0.8, lead: false }).line('violins', t, { v: b => (b < 4 ? 1.1 : 0.76), lead: false }).sing('womenah', t, { v: b => (b < 4 ? 0.95 : 0.42), lead: false })
        .pad('trombone', { to: 1, lo: 45, hi: 60, n: 2, v: [0.7, 0.4] }).pad('organ', { lo: 48, hi: 65, n: 3, v: b => (b < 4 ? 0.46 - 0.05 * b : 0.24) }).choir('menah', { to: 1, lo: 45, hi: 58, n: 2, v: [0.66, 0.4] }).pad('menoo', { from: 1, lo: 45, hi: 58, n: 2, v: 0.4 })
        .bass('basses', { lo: 26, v: b => (b < 4 ? 0.8 : 0.5) }).bass('pedal', { lo: 36, v: b => (b < 4 ? 0.8 : 0.42) }).bass('ground', { lo: 24, v: 0.36 }).bass('tuba', { to: 1, lo: 33, v: 0.6 }).pad('violas', { lo: 55, hi: 70, n: 2, v: 0.5 }).pad('celli', { lo: 43, hi: 58, n: 2, v: 0.5 })
        .arp('harp', { from: 1, rate: 0.5, lo: 60, pat: [0, 1, 2, 3, 4, 5, 4, 3], v: [0.36, 0.5], fill: 1 }).arp('chime', { from: 1, rate: 1, lo: 77, pat: [2, 0, 3, 1], v: 0.22, fill: 1 }).timp('x...o...', { from: 3, v: 0.4 }); });
    // The sky closes. D, A, G: the leap everything in this game began with, an octave higher; E on the cut to the morning; and home.
    B.sec(4, 'Bb | Gm7:2 Bbm6:2 | C7:1 F:3 | F', s => { const t = 'D5:3 A5:1 G5:4 E5:1';
      s.line('violins', t, { oct: 1, v: [1, 1.4] }).line('horn', t, { oct: -1, v: [1.05, 1.3], lead: false }).sing('womenah', t, { v: [0.7, 1.2], lead: false }).line('trumpet', t, { from: 0.75, v: [0.75, 1.15], lead: false }).line('violins', t, { v: [0.8, 1.2], lead: false })
        .choir('menah', { to: 2.25, lo: 45, hi: 62, n: 2, v: [0.5, 1] }).pad('trombone', { to: 2.25, lo: 45, hi: 62, n: 2, v: [0.4, 0.95] }).pad('organ', { to: 2.25, lo: 50, hi: 70, n: 3, v: [0.3, 0.72] }).pad('violas', { to: 2.25, lo: 55, hi: 70, n: 2, v: [0.5, 0.8] }).pad('celli', { to: 2.25, lo: 43, hi: 58, n: 2, v: [0.5, 0.8] })
        .bass('basses', { to: 2.25, lo: 26, v: [0.6, 0.85] }).bass('pedal', { to: 2.25, lo: 36, v: [0.5, 0.9] }).bass('tuba', { to: 2.25, lo: 33, v: [0.4, 0.66] }).bass('ground', { to: 2.25, lo: 24, v: 0.42 })
        .arp('harp', { to: 2.25, rate: 0.25, lo: 58, pat: [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3], v: [0.34, 0.5], fill: 1 }).timp('x...x.oo', { to: 2.25, v: [0.4, 0.75] }).drum('giant', 'X.......x.....x.', { to: 1, v: 0.6 }).rise(4, 3.6, 0.7).hit('giant', 4, { key: 1, v: 1 }).hit('crash', 4, { key: 1, v: 0.8 }).hit('greatgong', 4, { key: 1, v: 0.4, d: 8 }).rise(9, 3.4, 0.62)
        // F. Everybody has it, and everybody lets go of it at a different time.
        .hit('giant', 9, { key: 1, v: 0.72 }).hit('crash', 9, { key: 1, v: 0.42 }).long('violins', 9, 7.5, 89, 0.7, 0.02).long('violins', 9, 6, 77, 0.8, 0.03).long('horn', 9, 4.6, 65, 0.85, 0.05).long('trumpet', 9, 2, 77, 0.6, 0.06).long('womenah', 9, 2.4, 77, 0.85, 0.1).long('womenah2', 9, 2.4, 77, 0.85, 0.1).long('womenoo', 9.6, 7.4, 69, 0.4, 0.03).long('womenoo', 9.6, 7.4, 72, 0.36, 0.03)
        .long('trombone', 9, 2.2, 53, 0.7, 0.08).long('trombone', 9, 2.2, 57, 0.6, 0.08).long('organ', 9, 2.6, 60, 0.5, 0.04).long('organ', 9, 2.6, 65, 0.5, 0.04).long('organq', 9.5, 9.5, 53, 0.36, 0.05).long('organq', 9.5, 9.5, 60, 0.3, 0.04).long('celli', 9, 8, 53, 0.7, 0.04).long('violas', 9, 8, 60, 0.6, 0.03).long('basses', 9, 9, 29, 0.8, 0.05).long('pedal', 9, 4, 41, 0.8, 0.05).long('ground', 9, 9, 29, 0.4, 0.03)
        .arp('harp', { from: 2.25, to: 3.5, rate: 0.5, lo: 65, pat: [0, 1, 2, 3, 4, 5, 6, 7], v: [0.6, 0.1] }); });
    // The pupil behind the window, as every night: up to the bar where it always goes wrong. A breath. And then it goes right.
    B.at = at(50.2); B.sec(3, 'F', s => s.line('piano', 'D5:1.35 A5:0.45 G5:1.35 -:0.9 E5:0.6 F5:3', { v: 0.42, lp: 1500, send: 0.7, pan: -0.35 }).hit('tick', at(1.0), { v: 0.3 }).hit('tock', at(2.0), { v: 0.3 }).hit('tick', at(3.0), { v: 0.34 }).hit('tock', at(4.0), { v: 0.34 }).hit('tick', at(5.0), { v: 0.38 }).hit('tock', at(6.0), { v: 0.38 }).hit('tick', at(7.0), { v: 0.4 }).hit('tock', at(8.0), { v: 0.4 }));
    // The bells. The great one strikes once and never again. The others answer from nearer and nearer, and at the landing the station joins, which has been dumb all night.
    B.put('bharu', { key: 1 }, at(10), 20, 36, 1, 1);
    const town = [['bcath', 48, 11.9, 51.5, 2.63, 0.62, 0.86, { d: 4.5 }], ['bfog', 62, 13.1, 49.6, 3.13, 0.6, 0.7, { d: 3 }], ['bship', 81, 14.4, 47.8, 3.07, 0.5, 0.6, { twice: 1, d: 2.5 }], ['bchapel', 77, 15.5, 53.4, 1.19, 0.42, 0.72, { d: 2 }],
      ['bcath', 53, 24.4, 50.4, 2.41, 0.9, 0.86, { pan: -0.12, d: 4 }], ['bfog', 67, 16.8, 48.5, 1.91, 0.26, 0.5, { pan: 0.7, lp: 2600, d: 1.6 }], ['bfog', 60, 18.2, 47.0, 2.57, 0.3, 0.52, { pan: -0.75, lp: 2400, d: 2 }], ['bchapel', 72, 19.4, 46.6, 1.43, 0.2, 0.46, { pan: 0.85, lp: 2200, d: 1.3 }], ['bchapel', 84, 20.5, 45.2, 0.97, 0.14, 0.3, { pan: -0.6, lp: 3000, d: 1 }], ['bfog', 69, 21.6, 47.7, 2.03, 0.22, 0.5, { pan: 0.45, lp: 2200, d: 1.6 }]];
    const near = t => (t < 27 ? 1 : t < 30 ? 1 - 0.15 * (t - 27) : t < 38.8 ? 0.55 : t < 42.4 ? 0.55 + 0.125 * (t - 38.8) : 1); // while the gold runs they step back
    town.forEach(([i, n, from, to, every, v, w, o], k) => ring13(B, i, n, Object.assign({ from, to, every, v, w, end: 7, seed: k + 3, fill: k > 4 ? 1 : 0, lead: false, near }, o)));
    return B;
  }],

  // The city at night: rain, wires, and one deep string that is hardly there. It breathes in and out and is silent for a while in between. For every three jobs
  // done one more voice lies on it: a fifth, a third, a seventh. That is a chord that wants to go home, and nothing here takes it there.
  tuesday: [{ bpm: 60, vol: 0.9, mix: 'gather', hall: 'cathedral', dyn: true }, B => { const wave = (s, i, n, v, lay, off, o = {}) => { for (const [b, d] of [[0, 26], [40, 22], [74, 30], [118, 24], [154, 28]]) s.long(i, b + off, d / 2 + 0.4, n, v * 0.12, v, Object.assign({ lay, key: 1 }, o)).long(i, b + off + d / 2, d / 2, n, v, v * 0.1, Object.assign({ lay, key: 1 }, o)); };
    return B.sec(48, 'C5', s => { wave(s, 'basses', 36, 0.3, 0, 0); wave(s, 'ground', 24, 0.34, 0, 1); wave(s, 'celli', 43, 0.2, 1, 5); wave(s, 'celli', 52, 0.15, 2, 8); wave(s, 'violas', 58, 0.13, 3, 10); }); }],

  // Against the clock. A tick a second, low strings that beat like a heart that is not yours, strings that climb and never arrive; and in the last third of the road
  // the brass, late and heavy: the tune, darkened, four lines of it, and each of them breaks off one note too early.
  lastroad: [{ bpm: 120, vol: 0.95, mix: 'road', dyn: true, phrase: 4 }, B => {
    const four = [['Db/C | Db/C | C7 | C7 | C | C7', 'Db3:5 Ab3:1 G3:6 E3:10 -:2'], ['Fm/C | Bbm/C | C7 | C7 | C | C7', 'F3:5 C4:1 Bb3:6 G3:10 -:2'], ['Ab/C | Db/C | C7 | C7 | C | C7', 'Ab3:5 E4:1 Db4:6 Bb3:10 -:2'], ['Db/C | Db/C | C7 | C7 | C | C7', 'Db4:5 Ab4:1 G4:6 E4:10 -:2']];
    four.forEach(([ch, tune], i) => B.sec(6, ch, s => {
      s.drum('tick', 'x...............', { v: 1.7 }).drum('tock', '........x.......', { v: 1.3 }).pulse('bassspic', 'X.o.o.o.x.o.o.o.', { lo: 24, v: 0.5, fill: 0, key: 1 }).pulse('cellispic', 'X...o...x...o...', { lo: 36, v: 0.4 }).climb({ v: 0.62 });
      s.pulse('cellispic', 'X.xoxoX.xoxoX.xo', { lay: 1, lo: 36, v: 0.42 }).ost('violaspic', { lay: 1, lo: 55, rate: 0.5, v: 0.34, pat: [0, 1, 2, 1, 3, 2], scale: [0, 1, 4, 7, 8, 10], fill: 1 }).drum('hide', 'x.....o.x...o...', { lay: 1, v: 0.5 }).timp('x.......', { lay: 1, v: 0.5 }).long('ground', 0, 24, 24, 0.34, 0.34, { lay: 1 }).climb({ lay: 1, v: 0.56, lo: 48, octaves: 3, who: ['tremviolas', 'tremviolins', 'violins'] }).hit('giant', 0, { lay: 1, v: 0.6 });
      const o = { lay: 2, key: 1 }; s.line('trombone', tune, Object.assign({ v: [0.8, 0.98] }, o)).line('trombone', tune, { lay: 2, oct: -1, v: [0.74, 0.92], lead: false }).line('tuba', tune, { lay: 2, oct: -1, v: [0.7, 0.9], lead: false }).line('horn', tune, { lay: 2, v: [0.7, 0.95], lead: false });
      for (const b of [0, 6, 12]) this11(s, b, 0.75); s.drum('giant', 'X.......x.....x.', { lay: 2, v: 0.8 }).drum('hide', '..x...x...x.x.xx', { lay: 2, v: 0.5, n: 65 }).pulse('violaspic', 'xoxoxoxo', { lay: 2, lo: 60, v: 0.34 }).rise(24, 6, 0.55, 2);
    }));
    function this11(s, b, v) { s.B.put('abyss', { lay: 2 }, s.from + b, 3, 36, v * 0.7); }
    return B; }],

  // The last room. One note, held, by a hand that does not want to wake anybody. The keys are louder. It is the C the whole night hung on.
  lastroom: [{ bpm: 60, vol: 0.9, mix: 'one', dyn: true }, B => B.sec(16, 'C5', s => { for (const b of [0, 32]) s.long('violas', b, 18, 72, 0.02, 0.14, { key: 1, lp: 1800 }).long('violas', b + 16, 18, 72, 0.14, 0.03, { key: 1, lp: 1800 }).long('silver', b + 10, 14, 72, 0.01, 0.05, { fill: 1 }); })],

  // ---- The ending with the true fifth key.
  // One thing holds it together: the star that does not fall, the day after and the window all stop on C with an E on top, the last step before home.
  // That E waits, over three scenes and a dawn, for a small hand that turns off a lamp. Then it goes up to F.
  // The last flight and the morning, beat for beat like 'finale' (see FINALE in js/ending.js), but neither the fourth age nor the day under the ship comes home.
  finaleOpen: [{ bpm: 66, loop: false }, B => {
    const BOTH = 'Dm | C/G | F/A:1 Dm:3 | Bb', clock = (s, v) => s.drum('tick', 'x.......', { v }).drum('tock', '....x...', { v }), wait = TUNE.replace('E5:1 F5:7', 'E5:7.6'), road = HOME.split('|').slice(0, 14).join('|') + '| C | C', open = { v: b => (b < 56 ? 0.7 + 0.3 * b / 56 : 1 - 0.09 * (b - 56)) };
    return B
      .sec(8, BOTH, s => clock(s, 0.8).line('piano', MOTIF_BACK, { v: 0.5 }).line('piano', MOTIF_BACK, { at: 16, v: 0.5 }).line('celli', MOTIF, { oct: -1, at: 16, v: 0.6 }).bass('pedal', { from: 4, lo: 36, v: 0.24 }))
      .sec(16, road, s => clock(s, 0.5).line('flute', wait, { to: 8, v: 0.66 }).line('horn', wait, { from: 8, v: 0.66 }).arp('harp', { lo: 53, v: 0.34, pat: [0, 1, 2, 3, 4, 3, 2, 1] }).pad('violas', { lo: 53, hi: 69, v: [0.24, 0.44] }).pad('violins', { from: 8, lo: 69, hi: 84, n: 2, v: [0.1, 0.4] }).bass('basses', { lo: 29, v: [0.3, 0.5] }))
      .sec(8, 'Dm:3 Gm:1 | A | C:1 Bb:3 | Bb | F:3 Bbm:1 | C | Eb:1 Dm:3 | A', s => s.line('trombone', MOTIF_DOWN + ' F3:3 Bb2:1 C3:4 Eb3:1 D3:3 C#3:4', { v: [0.62, 0.9] }).bass('tuba', { lo: 32, v: 0.55 }).bass('pedal', { lo: 36, v: 0.5 }).ost('cellispic', { lo: 45, v: [0.4, 0.7] }).ost('violaspic', { lo: 57, v: [0.2, 0.5], pat: [0, 2, 4, 2] }).drum('bassdrum', 'X.....x...x..x..', { v: [0.5, 0.8] }).drum('tom', '..x..x..x.x.xxx.', { from: 4, v: [0.3, 0.6] }).pad('horn', { lo: 50, hi: 64, n: 2, v: [0.2, 0.6] }).rise(32, 10, 0.85))
      .sec(5, 'Dm', s => s.drum('tick', 'x...............', { from: 1, v: 0.6 }).line('piano', 'D4:3 A4:1 G4:4 E4:4', { at: 7, v: 0.4 }))
      // Day. The same climb, and at its top the sky opens instead of a door closing: no blow, no bell, a wide C that grows thinner and does not go anywhere.
      .sec(16, 'Dm | Gm/D | C/E:1 F:3 | Bbmaj7 | F/A | Gm | Gm/Bb:1 A7sus4:3 | A | Dm/F | Bb | Gm/Bb:1 C:3 | F/A | Bb | C | C | C', s => { s.line('horn', wait, open).line('violins', wait, { oct: 1, v: b => 0.85 * open.v(b), lead: false }).line('trumpet', wait, { from: 8, to: 14, v: 0.72, lead: false }).line('celli', MOTIF_BACK, { oct: -1, v: 0.55, lead: false }).pad('organ', { to: 14, lo: 50, hi: 74, n: 4, v: [0.3, 0.68] }).pad('organq', { from: 14, lo: 52, hi: 72, n: 3, v: [0.6, 0.3] }).pad('womenoo', { from: 14, lo: 64, hi: 77, n: 2, v: [0.62, 0.24] }).pad('trombone', { from: 4, to: 14, lo: 43, hi: 60, n: 2, v: [0.3, 0.8] }).bass('pedal', { lo: 36, v: b => (b < 56 ? 0.5 + 0.3 * b / 56 : 0.6) }).bass('basses', { lo: 28, v: 0.6 }).bass('tuba', { from: 8, to: 14, lo: 32, v: 0.55 })
        .ost('violinspic', { to: 14, lo: 62, v: [0.3, 0.5] }).ost('violaspic', { to: 14, rate: 0.5, lo: 50, v: 0.42 }).drum('bassdrum', 'x.......x..x....', { to: 14, v: [0.5, 0.85] }).timp('x...x.oo', { from: 8, to: 14, v: 0.55 }).hit('crash', 0, { v: 0.6 }).hit('gong', 0, { v: 0.5 }).rise(48, 8, 0.8).hit('crash', 48, { v: 0.75 }).hit('bassdrumbig', 48, { v: 0.9 }).rise(56, 6, 0.5).hit('crash', 56, { v: 0.4 }).arp('harp', { from: 14, rate: 0.5, lo: 60, pat: [0, 1, 2, 3, 4, 5, 6, 7], v: [0.6, 0.3] }); })
      .sec(8, 'C5 | C5 | Gm/C | C5 | C5 | C5 | C5 | C5', s => s.long('organq', 0, 15, 48, 0.3, 0.1).long('organq', 0, 15, 55, 0.26, 0.08).long('violas', 0, 28, 60, 0.3, 0.02).line('piano', 'D4:3 A4:1 G4:4 E4:9', { at: 4, v: 0.46 }).line('flute', 'G4:4', { at: 20, v: 0.22, fall: true, lead: false }).drum('tick', 'x...............', { from: 1, to: 6, v: 0.5 }));
  }],
  // The night over Haven becomes a day like any other. The voice that carried the moon; four notes, and it holds its breath.
  dawn: [{ bpm: 100, vol: 1.1, loop: false, mix: 'one', hall: 'cathedral' }, B => B.sec(3, 'C5', s => s.line('solo', 'D4:3 A4:1 G4:3.4 E4:2.6', { v: 0.62, lead: false, fall: true }))],
  // A window on Earth, in plain daylight. The note of the room where the key was given, and under it as good as nothing. Somebody has practised one line all
  // night; now it is played slowly and without a mistake, up to the note before the last. Seconds at bpm 60; the lamp clicks at about 10.
  window: [{ bpm: 60, vol: 1.1, loop: false, mix: 'one', dyn: true }, B => B.sec(24, 'C5', s => { s.long('violas', 0, 4.4, 72, 0.1, 0.42, { key: 1, lp: 2000 }).long('celli', 1, 4, 60, 0.04, 0.24, { fill: 1 }); for (let b = 4; b < 88; b += 8) s.long('violas', b, 8.4, 72, 0.42, 0.42, { key: 1, lp: 2000 }).long('celli', b + 0.6, 8.4, 60, 0.24, 0.24, { fill: 1 }); s.long('silver', 5, 6, 84, 0.01, 0.05, { fill: 1 }).line('piano', 'D5:2.2 A5:0.74 G5:2.96 E5:9', { at: 2.2, v: 0.46, lp: 3200 }); })],
  // The click, and home. Half a second of E stands before it for the case that nobody has heard the E yet; otherwise it begins at 0.5.
  lastnote: [{ bpm: 60, vol: 1.5, loop: false, mix: 'one', hall: 'cathedral', dyn: true }, B => B.sec(5, 'F', s => { const at = 0.5; s.line('piano', 'E5:0.5', { v: 0.42 });
    s.line('piano', 'F5:9', { at, v: 0.62 }).line('piano', 'F4:9', { at, v: 0.36, lead: false }).line('harp', 'F2:8', { at: at + 0.02, v: 0.4, lead: false }).line('harp', 'C3:7', { at: at + 0.14, v: 0.34, lead: false }).line('harp', 'A3:7', { at: at + 0.27, v: 0.34, lead: false }).line('harp', 'C4:6', { at: at + 0.41, v: 0.3, lead: false })
      .line('chime', 'F6:4', { at: at + 0.02, v: 0.12, lead: false }).swells([['basses', 29, 0.42], ['celli', 41, 0.44], ['celli', 48, 0.38], ['violas', 57, 0.3], ['violas', 60, 0.36], ['violins', 77, 0.56], ['violins', 69, 0.26], ['womenoo', 69, 0.3], ['womenoo', 72, 0.28], ['solo', 77, 0.42], ['horn', 53, 0.24], ['organq', 53, 0.2]], at + 0.5, 4.2, 12.5); })],
});

// ---------- The box of Earth ----------
Object.assign(SCENES11, { thirteen: 1, tuesday: 1, lastroad: 1, lastroom: 1, dawn: 1, window: 1, lastnote: 1 }); SHARP11.add('lastroad');
const S13 = { state: 'idle', rec: null };
async function loadEarthBox(src = 'assets/orchestra13.js') {
  if (S13.state !== 'idle') return; S13.state = 'loading';
  try {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const all = window.ORCHESTRA13, rec = all.record; delete all.record; await decodeOrchestra(all, scoreSmall() ? 22050 : 32000); window.ORCHESTRA13 = null;
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, raw = atob(rec.d), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    let dec; try { dec = new Off(1, 1, 22050); } catch (e) { dec = new Off(1, 1, 44100); } S13.rec = Object.assign({ buf: await new Promise((ok, no) => { const p = dec.decodeAudioData(bytes.buffer, ok, no); if (p && p.catch) p.catch(no); }) }, { round: rec.round, crack: rec.crack, beat: rec.beat, whole: rec.whole, pad: (SCORE.pad || 0) * 32000 / 22050 }); S13.state = 'ready';
  } catch (e) { S13.state = 'failed'; window.ORCHESTRA13 = null; console.warn('The bells of Earth could not come', e); }
}

// ---------- The one record ----------
// earthRecord('car' | 'window', loudness 0..1, pan): call it in every frame while the record should be heard there, and once with 0 (or not at all any more) when
// not. There is one record and one turntable in the whole town, so every car and every window is at the same place of the tune. All night it breaks off one
// beat before the last note: the needle jumps back to the beginning, in time. Every third time it sticks there for six turns, until somebody lifts it; if
// anybody speaks just then, it only jumps. In the morning the record runs through to its end.
const EAR13 = { // a small loudspeaker in a dashboard; a set in a room, heard through wall and glass from the street
  car: { hp: 270, lp: 3300, top: [1350, 4.5], wet: 0.02, vol: 0.13 }, window: { hp: 85, lp: 560, top: [240, 4], wet: 0.4, vol: 0.27 },
};
function tap13(where) {
  const B = bus11(); if (!B || !S13.rec) return null; if (S13.ctx !== AUDIO.ctx) { S13.ctx = AUDIO.ctx; S13.taps = {}; S13.plan = []; S13.next = 0; S13.needle = AUDIO.ctx.createGain(); }
  if (S13.taps[where]) return S13.taps[where]; const c = AUDIO.ctx, d = EAR13[where], f = (type, hz, q, db) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = hz; if (q) x.Q.value = q; if (db) x.gain.value = db; return x; };
  const T = { g: c.createGain(), p: c.createStereoPanner(), w: c.createGain(), k: 0, at: -9 }; T.g.gain.value = 0; T.w.gain.value = d.wet; S13.needle.connect(f0(f('highpass', d.hp, 0.7), f('peaking', d.top[0], 0.9, d.top[1]), f('lowpass', d.lp, 0.6), f('lowpass', d.lp, 0.6), T.g)); T.g.connect(T.p).connect(B.out); T.g.connect(T.w).connect(AUDIO.rev); return (S13.taps[where] = T);
  function f0(first, ...rest) { rest.reduce((a, b) => (a.connect(b), b), first); return first; }
}
function earthRecord(where, k = 1, pan = 0) {
  if (!S13.rec) { if (k > 0 && S13.state === 'idle' && SCORE.state === 'ready') loadEarthBox(); return; } if (k <= 0 && !(S13.taps && S13.taps[where])) return;
  const T = tap13(where); if (!T) return; const c = AUDIO.ctx, now = c.currentTime; k = AUDIO.musicOn ? clamp(k, 0, 1) : 0; T.at = now; if (Math.abs(k - T.k) > 0.004 || (k === 0) !== (T.k === 0)) { T.k = k; T.g.gain.setTargetAtTime(k * EAR13[where].vol, now, 0.18); } T.p.pan.setTargetAtTime(clamp(pan, -0.9, 0.9), now, 0.1);
}
// The turntable. It writes the next stretch of the record a second ahead, and only while somebody can hear it. The place in the tune follows from the clock.
const talk13 = () => !!(G.dialogue || Voice.who || typeof remarksBusy === 'function' && remarksBusy());
function turn13() {
  const r = S13.rec, c = AUDIO.ctx; if (!r || !S13.taps || S13.ctx !== c || c.state !== 'running') return; const now = c.currentTime; let any = false; for (const k in S13.taps) { const T = S13.taps[k]; if (now - T.at > 0.5 && T.k) { T.k = 0; T.g.gain.setTargetAtTime(0, now, 0.18); } any = any || T.k > 0 || now - T.at < 2; }
  const free = typeof dawnK === 'function' && G.planet && G.planet.id === 'earth' && dawnK() > 0.5, mode = free ? 'whole' : 'night', halt = at => { for (const s of S13.plan) try { s.stop(at); } catch (e) { /* over */ } S13.plan = []; }; if (!any || mode !== S13.mode) { halt(now + (any ? 0.05 : 0.9)); S13.next = 0; S13.mode = mode; if (!any) return; }
  const tune = r.crack - 57 * r.beat, parts = free ? [[0, r.crack], [r.round, r.whole], null] : [[0, r.crack], [tune, r.crack], [tune, r.crack], [r.crack, r.round]], size = p => (p ? p[1] - p[0] : 5), long = parts.reduce((a, p) => a + size(p), 0); if (!S13.next) S13.next = now + 0.05; S13.shift = S13.shift || 0;
  const jump = at => { S13.shift += size(parts[0]) - (at + S13.shift) % long; }; // on with the second time round
  const stuck = S13.plan.find(s => s.stuck && now > s.from && now < s.from + 5 * r.beat); if (stuck && talk13()) { const at = stuck.from + Math.ceil((now + 0.03 - stuck.from) / r.beat) * r.beat; halt(at); jump(at); S13.next = at; }
  while (S13.next < now + 1) {
    const at = S13.next; let u = (at + S13.shift) % long, i = 0; while (i < parts.length - 1 && u >= size(parts[i]) - 1e-3) u -= size(parts[i++]); u = Math.max(0, u); if (u >= size(parts[i]) - 1e-3) { i = 0; u = 0; }
    if (!free && i === 3 && talk13()) { if (u < 5 * r.beat) { jump(at); i = 1; u = 0; } } const p = parts[i], left = size(p) - u; S13.next = at + left; if (!p) continue;
    const s = c.createBufferSource(); s.buffer = r.buf; s.connect(S13.needle); s.start(at, p[0] + u + r.pad, left); s.stuck = !free && i === 3; s.from = at - u; s.onended = () => { s.done = true; s.disconnect(); }; S13.plan = S13.plan.filter(q => !q.done).concat(s);
  }
}

// ---------- What Earth asks for ----------
// Which piece belongs to this moment (js/score11.js asks in every frame). null: the rest of the game may choose.
function wanted13() {
  const F = G.flight; if (F && F.race === 'earth-room') return F.act === 'come' || !F.act ? 'lastroom' : 'silence'; // the note stops when the child turns round
  if (typeof LD !== 'undefined' && LD.on) return 'lastroad'; if (SCORE.cue || F && !F.inside) return null; // the horn after the match, a real flight
  return dawnK() > 0.5 ? 'silence' : 'tuesday'; // in the morning no orchestra at all: the birds, the record and the pupil, and both get to the end
}
// How many of its layers. On the road they only ever grow: whoever takes a wrong turning is not let off.
function ask13(key) {
  if (key === 'lastroad') { const d = typeof LD !== 'undefined' && LD.d !== undefined ? LD.d : 999, n = d < 190 ? 2 : d < 390 ? 1 : 0; return (S13.road = Math.max(S13.road || 0, n)); }
  S13.road = 0; if (key !== 'tuesday') return 0; const done = G.prog && G.prog.earth && G.prog.earth.done || {}; let n = 0; for (const k in done) if (done[k]) n++; return Math.min(3, Math.floor(n / 3));
}
// The film of 4:13 is followed by itself: scoreScene('thirteen', { now: true }) when it begins is all it needs. If it is skipped, the music goes in a second.
function film13() {
  if (S11.scene !== 'thirteen') { S13.film = 0; return; } const C = G.cine; if (C && C.shots) { let t = C.t; for (let i = 0; i < C.i; i++) t += C.shots[i].dur; S13.film = t; S13.long = C.shots.reduce((a, q) => a + q.dur, 0); if (t < S13.long - 0.3) scoreFollow(t); return; }
  if (!S13.film) return; if (S13.film < S13.long - 1.5) scoreScene('silence', { fade: 1.1 }); else S11.opt = Object.assign({}, S11.opt, { then: null }); S13.film = 0;
}

// ---------- Behind the windows ----------
// How loud and on which side something at x, z (metres) is for the player.
function near13(x, z, far) { const dx = x - G.player.x / PX, dz = z - G.player.y / PX, d = Math.hypot(dx, dz), y = R.cam && R.cam.yaw || 0; return { d, k: Math.pow(clamp(1 - d / far, 0, 1), 1.4), pan: d < 1 ? 0 : clamp((-Math.sin(y) * dx + Math.cos(y) * dz) / d, -1, 1) * 0.8 }; }
// Rooms where a set is on: heard once people in that part of the town have begun to thaw. Between them there is always a street without any.
const SETS13 = [[452, 402], [606, 462], [548, 648], [690, 596], [348, 520], [700, 330], [470, 214], [214, 470], [830, 420], [660, 838]];
const calm13 = () => G.running && !G.paused && !G.title && G.planet && G.planet.id === 'earth' && !G.flight && !G.cine && !(typeof LD !== 'undefined' && LD.on);
function sets13() {
  if (!calm13() || typeof mood !== 'function') return; let best = null; for (const q of SETS13) { const n = near13(q[0], q[1], 38); if (n.k > 0 && (!best || n.k > best.k) && (dawnK() > 0.5 || mood(earthPiece(q[0], q[1])) >= 0.3)) best = n; } if (!best) return;
  const speak = talk13(), car = typeof RADIO !== 'undefined' && S13.taps && S13.taps.car && S13.taps.car.k > 0.05; earthRecord('window', best.k * (speak ? 0.35 : 1) * (car ? 0 : G.kart ? 0.45 : 1), best.pan);
}

// The pupil. Somebody practises the last line of the tune, hesitates, takes a wrong key, begins again, and always stops at the same place, before the last note.
// Even the scale stops one step short. [note or notes, units, loudness]; '-' waits. In the morning the bar goes well, and then there is no holding back.
const PUPIL = {
  night: [
    'D5:3 A5:1 G5:4 E5:2 -:3 E5:3', 'D5:3.3 A5:1.2 G5:3 -:1.5 G5:1 F#5:1.5 -:2.5 G5:2 E5:4', 'Bb3+D5:3 A5:1 G3+G5:4.4 -:1 C4+E5:4', 'A4:3 E5:1 D5:4 Bb4:1.3 C5:4 -:1 D5:3 A5:1 G#5:0.7 G5:3.6 E5:4', 'G5:1.4 E5:1.6 -:1 G5:1.4 E5:1.6 -:1.4 G5:1.2 E5:3',
    'F4:1 G4:1 A4:1 Bb4:1 C5:1.1 D5:1 E5:3.5', 'D5:2.6 A5:0.8 G5:3.4 Eb5:1 -:1.2 E5:4', 'F4:0.9 G4:0.9 A4:0.9 Bb4:1.2 -:0.8 A4:0.8 Bb4:0.9 C5:0.9 D5:1 E5:4', 'D5:3 -:2 D5:3 A5:1 G5:4 E5:4',
  ],
  day: ['D5:3 A5:1 G5:4 -:1.4 E5:1.2 F3+A4+F5:7', 'Bb3+D4:3 A4:1 E3+G4:4 E4:1 F3+C4+F4:6 A3+F4:3 C5:1 D3+Bb4:4 G4:1 F3+C4+A4:6 F3+A4:3 E5:1 Bb3+D5:4 Bb4:1 C4+E4+C5:6 Bb3+D5:3 A5:1 G3+Bb3+G5:4 E5:1 F3+C4+A4+F5:8', 'Bb3+D5:3 A5:1 G3+G5:4 E5:1 F3+A4+F5:6', 'F4:1 G4:1 A4:1 Bb4:1 C5:1 D5:1 E5:1 F3+F5:4'],
};
const key13 = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return NOTE_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
function pupil13() {
  const here = typeof PIANO !== 'undefined' && calm13() && SCORE.state === 'ready' ? near13(PIANO.x, PIANO.z, PIANO.far || 45) : null, B = here && here.k > 0 ? bus11() : null, P = S13.pupil || (S13.pupil = { at: 0, n: 0, last: -1 }); if (!B || !SCORE.bank.piano) { if (P.g && AUDIO.ctx) P.g.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, 0.4); P.at = 0; return; }
  const c = AUDIO.ctx, now = c.currentTime; if (P.ctx !== c) { P.ctx = c; P.g = c.createGain(); P.g.gain.value = 0; P.lp = c.createBiquadFilter(); P.lp.type = 'lowpass'; P.lp.Q.value = 0.4; P.hp = c.createBiquadFilter(); P.hp.type = 'highpass'; P.hp.frequency.value = 140; P.p = c.createStereoPanner(); P.w = c.createGain(); P.w.gain.value = 0.5; P.lp.connect(P.hp).connect(P.g).connect(P.p).connect(B.out); P.p.connect(P.w).connect(AUDIO.rev); P.lp.frequency.value = 900; }
  P.g.gain.setTargetAtTime(AUDIO.musicOn ? here.k * (talk13() ? 0.4 : 1) * (G.kart ? 0.5 : 1) * 0.85 : 0, now, 0.25); P.lp.frequency.setTargetAtTime(700 + 1500 * here.k, now, 0.3); P.p.pan.setTargetAtTime(here.pan, now, 0.15);
  if (!P.at) { P.at = now + 0.4 + Math.random() * 1.5; P.todo = null; } const day = dawnK() > 0.5;
  while (P.at < now + 1.2) {
    if (!P.todo || !P.todo.length || P.day !== day) { if (P.todo && P.day === day) { P.n++; P.at += P.n % 6 === 0 ? 24 + Math.random() * 22 : day ? 4 + Math.random() * 5 : 2.2 + Math.random() * 5; } const L = day ? PUPIL.day : PUPIL.night; let i = P.day !== day ? 0 : Math.floor(Math.random() * L.length); if (i === P.last && L.length > 1) i = (i + 1) % L.length; P.last = i; P.day = day; P.todo = L[i].split(' '); P.unit = (day ? 0.42 : 0.5) + Math.random() * 0.12; continue; }
    const [n, d] = P.todo.shift().split(':'), long = +d * P.unit * (0.93 + Math.random() * 0.16); if (n !== '-') n.split('+').forEach((q, i) => tone13(P, key13(q), P.at + i * 0.018 * Math.random(), long * 1.05, (0.5 + Math.random() * 0.3) * (i ? 1 : 0.9))); P.at += long;
  }
}
function tone13(P, n, t, d, v) {
  const c = AUDIO.ctx, L = SCORE.bank.piano.notes; let s = L[0]; for (const q of L) if (Math.abs(q.root - n) < Math.abs(s.root - n)) s = q; const src = c.createBufferSource(), g = c.createGain(); src.buffer = s.buf; src.playbackRate.value = Math.pow(2, (n - s.root) / 12) * 1.004; g.gain.setValueAtTime(v * s.gain, t); g.gain.setValueAtTime(v * s.gain, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.22); src.connect(g).connect(P.lp); src.start(t, s.start); src.stop(t + d + 0.25);
}

// The bells for the job of the hundred and eight, the same five as in 4:13; far: how much more the small ones need to come through the rain. true if it could be played.
function earthBell(who, vol = 0.8, pan) {
  const B = bus11(), [i, n, far] = { haru: ['bharu', 36, 1], cathedral: ['bcath', 48, 1.1], fog: ['bfog', 62, 1.9], ship: ['bship', 81, 2.2], chapel: ['bchapel', 77, 2.1] }[who] || [], k = B && SCORE.bank[i]; if (!k || !k.notes.length) return false;
  const c = AUDIO.ctx, s = k.notes[0], strike = (at, v) => { const src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = s.buf; g.gain.value = PLAYERS[i][0] * s.gain * v * far; p.pan.value = pan === undefined ? PLAYERS[i][3] : pan; src.connect(g).connect(p).connect(S13.bell); src.start(c.currentTime + 0.01 + at, s.start); };
  if (S13.bellOf !== c) { S13.bellOf = c; S13.bell = c.createGain(); S13.bell.gain.value = 1; S13.bell.connect(B.out); S13.bell.connect(B.wet); }
  strike(0, vol); if (who === 'ship') strike(0.37, vol * 0.8); return true;
}
// The bells step back while somebody speaks: in the job of the hundred and eight the words come with the stroke.
function bell13() { if (S13.bell && S13.bellOf === AUDIO.ctx) S13.bell.gain.setTargetAtTime(Voice.who || G.dialogue ? 0.42 : 1, AUDIO.ctx.currentTime, Voice.who || G.dialogue ? 0.05 : 0.5); }
// ---------- The ending with the true fifth key ----------
// One stroke of the bell that never finished ringing on Nocturne: the same recording at the same pitch as in that morning, here with a body under it
// as if it were as large as the Gate: one and two octaves below its note (294.7 Hz), each a little beside itself, so that the tone breathes while it dies. It is a noise, not music: it also sounds with the music off.
const TOLL13 = 16; // seconds until it is gone
function nightToll(v = 1) {
  const B = bus11(); if (!B) return 0; if (!rec11('toll', 0, { vol: 0.95 * v, n: -20, wet: 1 })) air11('lowpass', 1800, 300, 0.25, 0.3 * v, { peak: 0.03, wet: 0.8 });
  rec11('giant', 0, { vol: 0.3 * v, lp: 260, wet: 0.5 }); for (const [hz, k, d, pan] of [[73.6, 0.15, 15, 0], [73.95, 0.09, 13, 0.1], [147.3, 0.12, 13, -0.1], [147.8, 0.07, 11, 0.15], [294.3, 0.05, 14, 0]]) tone11('sine', hz, hz, d, k * v, { pan, attack: 0.012, wet: 0.35 }); return TOLL13;
}
// The star that does not fall. In the first film three voices came down on the earth out of this chord (E flat over G). Here, when it stands highest, two of
// them go up by a step instead, the third stays: C with an E on top. It passes from left to right, a little higher in pitch while it comes than when it goes.
function starOver(secs = 9, v = 1) {
  const B = bus11(); if (!B) return false; const c = AUDIO.ctx, t = c.currentTime + 0.02, top = t + secs * 0.46, end = t + secs, p = c.createStereoPanner(), g = c.createGain(), w = c.createGain(), f = c.createBiquadFilter();
  p.pan.setValueAtTime(-0.95, t); p.pan.linearRampToValueAtTime(-0.5, t + secs * 0.3); p.pan.linearRampToValueAtTime(0.5, t + secs * 0.62); p.pan.linearRampToValueAtTime(0.95, end);
  f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(7500, top); f.frequency.exponentialRampToValueAtTime(1200, end); g.gain.setValueAtTime(0.012, t); g.gain.exponentialRampToValueAtTime(0.14, t + secs * 0.25); g.gain.exponentialRampToValueAtTime(v, top); g.gain.setValueAtTime(v, top + 0.3); g.gain.exponentialRampToValueAtTime(0.2 * v, t + secs * 0.78); g.gain.exponentialRampToValueAtTime(0.012, end); g.gain.linearRampToValueAtTime(0, end + 0.6);
  w.gain.value = 0.7; f.connect(g).connect(p); p.connect(B.out); p.connect(w).connect(B.wet);
  const bend = (q, k) => { q.setValueAtTime(k * 1.012, t); q.setValueAtTime(k * 1.012, top - 0.9); q.linearRampToValueAtTime(k * 0.992, top + 1.1); };
  const sing = (name, n, vol, from, to, up = 0.5, down = 0.5) => { const inst = SCORE.bank[name]; if (!inst || !inst.notes.length) return; let s = inst.notes[0]; for (const q of inst.notes) if (Math.abs(q.root - n) < Math.abs(s.root - n)) s = q; const src = c.createBufferSource(), e = c.createGain(); src.buffer = s.buf; src.loop = true; src.loopStart = s.a; src.loopEnd = s.b; bend(src.playbackRate, Math.pow(2, (n - s.root) / 12)); const x = vol * s.gain * PLAYERS[name][0]; e.gain.setValueAtTime(0, from); e.gain.linearRampToValueAtTime(x, from + up); e.gain.setValueAtTime(x, Math.max(from + up, to - down)); e.gain.linearRampToValueAtTime(0, to); src.connect(e).connect(f); src.start(from, s.start); src.stop(to + 0.05); };
  for (const [a, b, vol] of [[67, 67, 0.55], [70, 72, 0.5], [75, 76, 0.6]]) { sing('womenoo', a, vol, t, top + 0.35, 0.8, 0.7); sing('womenoo', b, vol * 1.1, top - 0.35, end + 0.6, 0.7, 0.6); } sing('silver', 91, 0.5, t, end + 0.6, 0.3, 0.6); sing('silver', 88, 0.4, top - 0.2, end + 0.6, 0.8, 0.6); sing('glass', 79, 0.5, t, end + 0.6, 0.3, 0.6);
  const s = c.createBufferSource(), n = c.createBiquadFilter(), e = c.createGain(); s.buffer = AUDIO.noise; s.loop = true; n.type = 'bandpass'; n.Q.value = 1.4; bend(n.frequency, 2300); e.gain.value = 0.1; s.connect(n).connect(e).connect(f); s.start(t); s.stop(end + 0.6); rec11('chime', 4, { vol: 0.13 * v, n: 4, at: secs * 0.46, wet: 0.9 }); return true;
}
function scoreDawn(secs = 6) { return scoreScene('dawn', { now: true, then: 'silence', yields: 1, again: true, bpm: 10 * 60 / clamp(secs, 4.5, 12) }); }
// The last picture. The held note begins now, the line is laid out so that the note before the last has stood for two seconds when the lamp clicks. It waits
// for more than a minute if the click is late.
// The first picture may stand still for seconds while the graphics card builds its programs; the film waits for that, so the line does too: it begins
// with the first even frame after it, at the latest with the seventh.
function evenFrames() { let n = 0, last = -1e9; return () => { const t = performance.now(), even = t - last < 120; last = t; return ++n > 2 && even || n > 6; }; }
function scoreWindow(secs = 10) { return scoreScene('window', { ready: evenFrames(), now: true, then: 'silence', yields: 1, again: true, bpm: 60 * 10 / clamp(secs, 5.5, 16) }); }
// On the sample, not on the next frame: the ear hears the click and the note as one thing. true if it sounds.
function scoreLastNote() {
  const E = SCORE.live, P = scoreCurrent(), now = AUDIO.ctx ? AUDIO.ctx.currentTime : 0, heard = P && P.key === 'window' && E.beatAt(P, now) > 8.3; S11.scene = 'lastnote'; S11.land = R.landN; S11.film = null; S11.opt = { then: 'silence', yields: 1 }; S11.done = ''; SCORE.cue = SCORE.cutAt = null; SCORE.hushTill = 0;
  if (!E || SCORE.state !== 'ready' || !AUDIO.musicOn) return false; for (const q of E.playing) E.stop(q, q.key === 'window' ? 2.6 : 0.3); const Q = E.start(scorePiece('lastnote'), { at: now + 0.02, from: heard ? 0.5 : 0 }); Q.key = Q.id = 'lastnote'; S11.level = 0; S11.calmT = 0; return true;
}
// The car radio keeps the orchestra silent for some seconds more; when the last drive begins, that silence ends at once.
function step13() {
  if (!AUDIO.ctx) return; const go = typeof LD !== 'undefined' && !!LD.on; if (go && !S13.go) SCORE.hushTill = 0; S13.go = go; if (S13.state === 'idle' && SCORE.state === 'ready' && G.planet && G.planet.id === 'earth') loadEarthBox(); film13(); if (S13.state === 'ready') sets13(); turn13(); pupil13(); bell13();
}
setInterval(step13, 120);
