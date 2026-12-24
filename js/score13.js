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
});

// ---------- The box of Earth ----------
Object.assign(SCENES11, { thirteen: 1, tuesday: 1, lastroad: 1, lastroom: 1 }); SHARP11.add('lastroad');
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
// The car radio keeps the orchestra silent for some seconds more; when the last drive begins, that silence ends at once.
function step13() {
  if (!AUDIO.ctx) return; const go = typeof LD !== 'undefined' && !!LD.on; if (go && !S13.go) SCORE.hushTill = 0; S13.go = go; if (S13.state === 'idle' && SCORE.state === 'ready' && G.planet && G.planet.id === 'earth') loadEarthBox(); film13(); if (S13.state === 'ready') sets13(); turn13(); pupil13(); bell13();
}
setInterval(step13, 120);
