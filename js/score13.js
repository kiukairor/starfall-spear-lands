// The music of Earth, "The Long Tuesday". Uses the sheets of js/scorebook.js and the engine of js/score.js, the players of js/score11.js and a small box of
// its own (assets/orchestra13.js: the bells of the town, the hand of the great clock, one old record).
//
// One idea runs through all of it: the night hangs on the note C and does not get home to F. The deep string of the city is a C, the bell of the lanes is
// a C, the record sticks one beat before the tune's last note, a pupil behind a window stops at the same place, and the drive climbs and never arrives.
// At thirteen minutes past four the quarter settles into its hole, on the F, and for the first time that night the tune is sung to its end.
//
// Other files need one line each (all are safe at any time, also before any sound is allowed):
//   scoreScene('thirteen', { now: true })    the film of the clock's hand, written to its seconds; scoreFollow(seconds) in every frame keeps both together
//   earthBell('haru'|'cathedral'|'fog'|'ship'|'chapel', loudness, pan)

Object.assign(PLAYERS, {
  bharu: [0.92, 0, 2, 0, 0.75, 0], bcath: [0.98, 0, 1.4, 0.38, 0.9, 0], bfog: [0.76, 0, 1, -0.42, 1, 0], bship: [0.46, 0, 0.6, -0.8, 1, 0], bchapel: [0.62, 0, 0.7, 0.06, 1.1, 0], hand: [0.78, 0, 1, 0, 0.5, 0],
});
CHORD_KINDS.m6 = [0, 3, 7, 9];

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
        .line('celli', 'F3:1.5 C4:0.5 Bb3:2 G3:0.5 A3:3.4', { at: 8, v: [0.46, 0.7] }).line('horn', 'F3:1.5 C4:0.5 Bb3:2 G3:0.5 A3:3.4', { at: 8, v: [0.34, 0.66], lead: false }).line('womenoo', 'F4:1.5 C5:0.5 Bb4:2 G4:0.5 A4:3.4', { at: 8, v: [0.1, 0.5], lead: false })
        .pad('violas', { from: 1, lo: 53, hi: 67, n: 2, v: [0.06, 0.5] }).pad('tremviolins', { from: 2.5, lo: 72, hi: 84, n: 2, v: [0.03, 0.42] }).pad('trombone', { from: 3, lo: 43, hi: 58, n: 2, v: [0.04, 0.6] }).pad('organ', { from: 3, lo: 48, hi: 67, n: 3, v: [0.03, 0.4] })
        .long('thunder', 9, 6.9, 60, 0.02, 0.5).long('timproll', 12, 3.9, 48, 0.03, 0.6); });
    // Stone on stone, and it is an F. The second half of the tune, twice as broad as the first.
    B.sec(4, 'F | Bb | Gm:1 C:3 | C:2 F7/C:2', s => { const t = 'A4:3 E5:1 D5:4 Bb4:1 C5:7';
      s.hit('giant', 0, { key: 1, v: 1 }).hit('bassdrumbig', 0, { key: 1, v: 0.8 }).hit('greatgong', 0, { key: 1, v: 0.45, d: 8 }).hit('crash', 0, { key: 1, v: 0.6 })
        .line('horn', t, { v: b => (b < 4 ? 1.15 : 0.8) }).line('trumpet', t, { to: 1.25, v: 0.8, lead: false }).line('violins', t, { v: b => (b < 4 ? 1.05 : 0.7), lead: false }).sing('womenah', t, { v: b => (b < 4 ? 0.95 : 0.42), lead: false })
        .pad('trombone', { to: 1, lo: 45, hi: 60, n: 2, v: [0.7, 0.4] }).pad('organ', { lo: 48, hi: 65, n: 3, v: b => (b < 4 ? 0.46 - 0.05 * b : 0.24) }).choir('menah', { to: 1, lo: 45, hi: 58, n: 2, v: [0.66, 0.4] }).pad('menoo', { from: 1, lo: 45, hi: 58, n: 2, v: 0.4 })
        .bass('basses', { lo: 26, v: b => (b < 4 ? 0.8 : 0.5) }).bass('pedal', { lo: 36, v: b => (b < 4 ? 0.8 : 0.42) }).bass('ground', { lo: 24, v: 0.36 }).bass('tuba', { to: 1, lo: 33, v: 0.6 }).pad('violas', { lo: 55, hi: 70, n: 2, v: 0.5 }).pad('celli', { lo: 43, hi: 58, n: 2, v: 0.5 })
        .arp('harp', { from: 1, rate: 0.5, lo: 60, pat: [0, 1, 2, 3, 4, 5, 4, 3], v: [0.36, 0.5], fill: 1 }).arp('chime', { from: 1, rate: 1, lo: 77, pat: [2, 0, 3, 1], v: 0.22, fill: 1 }).timp('x...o...', { from: 3, v: 0.4 }); });
    // The sky closes. D, A, G: the leap everything in this game began with, an octave higher; E on the cut to the morning; and home.
    B.sec(4, 'Bb | Gm7:2 Bbm6:2 | C7:1 F:3 | F', s => { const t = 'D5:3 A5:1 G5:4 E5:1';
      s.line('violins', t, { oct: 1, v: [0.85, 1.4] }).line('horn', t, { oct: -1, v: [0.9, 1.3], lead: false }).sing('womenah', t, { v: [0.7, 1.2], lead: false }).line('trumpet', t, { from: 0.75, v: [0.75, 1.15], lead: false }).line('violins', t, { v: [0.8, 1.2], lead: false })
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
    const near = t => (t < 27 ? 1 : t < 30 ? 1 - 0.12 * (t - 27) : t < 37 ? 0.64 : t < 42.4 ? 0.64 + 0.08 * (t - 37) : 1.07); // while the gold runs they step back
    town.forEach(([i, n, from, to, every, v, w, o], k) => ring13(B, i, n, Object.assign({ from, to, every, v, w, end: 7, seed: k + 3, fill: k > 4 ? 1 : 0, lead: false, near }, o)));
    return B;
  }],
});

// ---------- The box of Earth ----------
Object.assign(SCENES11, { thirteen: 1 });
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
// not. There is one record and one turntable in the whole town, so every car and every window is at the same place of the tune. All night the needle sticks
// one beat before the last note, somebody lifts it, and it begins again. In the morning it runs through to its end.
const EAR13 = { // a small loudspeaker in a dashboard; a set in a room, heard through wall and glass from the street
  car: { hp: 270, lp: 3300, top: [1350, 4.5], wet: 0.02, vol: 0.085 }, window: { hp: 85, lp: 560, top: [240, 4], wet: 0.4, vol: 0.17 },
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
function turn13() {
  const r = S13.rec, c = AUDIO.ctx; if (!r || !S13.taps || S13.ctx !== c || c.state !== 'running') return; const now = c.currentTime; let any = false; for (const k in S13.taps) { const T = S13.taps[k]; if (now - T.at > 0.5 && T.k) { T.k = 0; T.g.gain.setTargetAtTime(0, now, 0.18); } any = any || T.k > 0 || now - T.at < 2; }
  const free = typeof dawnK === 'function' && G.planet && G.planet.id === 'earth' && dawnK() > 0.5, mode = free ? 'whole' : 'round'; if (!any || mode !== S13.mode) { for (const s of S13.plan) try { s.stop(now + (any ? 0.05 : 0.9)); } catch (e) { /* over */ } S13.plan = []; S13.next = 0; S13.mode = mode; if (!any) return; }
  const parts = free ? [[0, r.crack], [r.round, r.whole]] : [[0, r.round]], long = parts.reduce((a, p) => a + p[1] - p[0], 0) + (free ? 5 : 0); if (!S13.next) S13.next = now + 0.05;
  while (S13.next < now + 1) {
    const at = S13.next; let u = at % long, p = parts[0], i = 0; while (i < parts.length && u >= parts[i][1] - parts[i][0] - 1e-4) { u -= parts[i][1] - parts[i][0]; i++; } if (i >= parts.length) { S13.next = at + (5 - u) + 1e-3; continue; } p = parts[i];
    const s = c.createBufferSource(); s.buffer = r.buf; s.connect(S13.needle); s.start(at, p[0] + u + r.pad, p[1] - p[0] - u); S13.plan = S13.plan.filter(q => !q.done).concat(s); s.onended = () => { s.done = true; s.disconnect(); }; S13.next = at + p[1] - p[0] - u;
  }
}
setInterval(() => { if (AUDIO.ctx) turn13(); }, 200);
