// The orchestra: plays the pieces of js/scorebook.js on recorded instruments (assets/orchestra.js), in layers that come and go
// on the beat. js/audio.js asks it for music; if the recordings cannot be loaded or decoded, the old synth there plays instead.
//
// Other code may call (all are safe at any time, also before any sound is allowed):
//   scoreCue(name)          play a piece by name now: 'walker', 'sad', 'victory', 'time', 'finale', ... (see SCOREBOOK).
//                           Pieces with an end hand back to the automatic choice; the others play until scoreRelease().
//                           { hold: true } repeats one with an end; { soft: true } gives way as soon as a fight starts.
//   scoreRelease()          end a cue.
//   scoreHush(seconds)      stop, let the hall ring out, and stay silent that long. scoreHush() lasts until scoreRelease().
//   scoreSwell(seconds, o)  a rise that peaks after that many seconds. o.cut: silence follows the peak (o.hush seconds of it).
//   scoreHit()              one great blow of low brass, organ and drum.
//   scoreClock(level)       a ticking clock over whatever is playing, 0 (off) to 1.
//   scoreTension(level)     hold the layers at 0 (calm), 1 (tension) or 2 (fight); null gives them back to the game.

// name: [gain, attack, release, pan, reverb, seconds it needs to speak]
const PLAYERS = {
  organ: [0.46, 0.05, 0.5, 0, 0.5, 0.03], organq: [0.5, 0.09, 0.6, 0, 0.55, 0.03], pedal: [0.5, 0.08, 0.6, 0, 0.35, 0.03],
  violins: [0.44, 0.16, 0.55, -0.42, 0.5, 0.07], violas: [0.42, 0.18, 0.6, 0.22, 0.5, 0.07], celli: [0.5, 0.13, 0.5, 0.38, 0.42, 0.06], basses: [0.5, 0.12, 0.45, 0.5, 0.3, 0.05],
  horn: [0.46, 0.07, 0.4, -0.3, 0.6, 0.04], trombone: [0.46, 0.05, 0.35, 0.34, 0.45, 0.03], tuba: [0.5, 0.06, 0.35, 0.26, 0.35, 0.03], trumpet: [0.36, 0.05, 0.35, 0.12, 0.5, 0.03],
  flute: [0.36, 0.07, 0.35, -0.12, 0.55, 0.04], clarinet: [0.36, 0.06, 0.35, 0.1, 0.5, 0.03], oboe: [0.32, 0.05, 0.3, 0.04, 0.5, 0.03], glass: [0.26, 0.5, 1.2, -0.2, 0.7, 0.1], haze: [0.3, 0.6, 1.2, 0, 0.5, 0.05],
  cellispic: [0.62, 0, 0.12, 0.38, 0.3, 0.012], violaspic: [0.5, 0, 0.12, 0.18, 0.32, 0.012], violinspic: [0.46, 0, 0.12, -0.42, 0.35, 0.012], bassspic: [0.66, 0, 0.15, 0.5, 0.2, 0.012], pizz: [0.6, 0, 0.2, 0.36, 0.4, 0.005],
  trombonestac: [0.62, 0, 0.2, 0.34, 0.4, 0.015], hornstac: [0.5, 0, 0.2, -0.3, 0.5, 0.015], tubastac: [0.6, 0, 0.2, 0.26, 0.3, 0.015],
  piano: [0.72, 0, 0.5, -0.12, 0.45, 0], harp: [0.62, 0, 0.6, -0.5, 0.5, 0], kalimba: [0.5, 0, 0.4, 0.2, 0.4, 0], zither: [0.5, 0, 0.4, -0.25, 0.4, 0], marimba: [0.6, 0, 0.3, -0.3, 0.4, 0],
  glock: [0.26, 0, 0.6, 0.3, 0.6, 0], bell: [0.5, 0, 1, -0.2, 0.6, 0], pulse: [0.42, 0, 0.12, 0.1, 0.3, 0],
  bassdrum: [0.85, 0, 0.4, 0, 0.35, 0], bassdrumbig: [1, 0, 0.6, 0, 0.45, 0], timpani: [0.8, 0, 0.5, -0.1, 0.4, 0], timproll: [0.7, 0.05, 0.4, -0.1, 0.4, 0], snare: [0.42, 0, 0.1, -0.08, 0.4, 0], tom: [0.6, 0, 0.3, 0.2, 0.4, 0],
  gong: [0.6, 0, 1.5, 0.3, 0.5, 0], cymswell: [0.34, 0, 0.8, -0.2, 0.4, 0], crash: [0.36, 0, 0.8, -0.25, 0.4, 0], anvil: [0.3, 0, 0.3, 0.3, 0.6, 0], frame: [0.62, 0, 0.2, 0.1, 0.35, 0],
  darbuka: [0.6, 0, 0.1, -0.15, 0.3, 0], darbukahi: [0.34, 0, 0.1, -0.15, 0.3, 0], shaker: [0.16, 0, 0.05, 0.25, 0.2, 0], tick: [0.3, 0, 0.05, 0.12, 0.45, 0], tock: [0.34, 0, 0.05, -0.12, 0.45, 0], moan: [0.7, 0, 0.8, 0, 0.6, 0],
};
const SCORE = { state: 'idle', bank: {}, live: null, cue: null, hushTill: 0, held: null, clock: 0, want: '', wantT: 0, calmT: 0, level: 0, volume: 0.36, first: {} };

// ---------- Loading: in the background, a little at a time ----------

function loadOrchestra(src = 'assets/orchestra.js') {
  if (SCORE.state !== 'idle') return;
  SCORE.state = 'loading'; SCORE.since = performance.now();
  const s = document.createElement('script');
  s.src = src; s.async = true;
  s.onload = () => decodeOrchestra().then(() => { SCORE.state = 'ready'; SCORE.took = performance.now() - SCORE.since; writeOut(Object.keys(SCOREBOOK)); }, err => { SCORE.state = 'failed'; SCORE.bank = {}; window.ORCHESTRA = null; console.warn('Recorded music not available, using the synth', err); });
  s.onerror = () => { SCORE.state = 'failed'; };
  document.head.appendChild(s);
}
// Works the pieces out one at a time between frames, so that starting one later costs nothing.
function writeOut(names) { const n = names.shift(); if (!n) return; if (n !== 'night') scorePiece(n); else for (const w in SCORE_ROOT) scorePiece(n, SCORE_ROOT[w]); setTimeout(writeOut, 60, names); }
async function decodeOrchestra(all = window.ORCHESTRA, rate = 32000) {
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let dec; try { dec = new Off(1, 1, rate); } catch (e) { dec = new Off(1, 1, 44100); } // the rate of the recordings: a third less memory than 48 kHz
  const decode = b64 => new Promise((ok, no) => {
    const raw = atob(b64), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const p = dec.decodeAudioData(bytes.buffer, ok, no); if (p && p.catch) p.catch(no);
  });
  // Each browser pads MP3 differently. A click with a known place tells how much this one adds.
  if (all._cal) { // the choir's box has none: it was packed the same way and uses what was measured here
    const cal = await decode(all._cal.n[0].d), c = cal.getChannelData(0); let top = 0; for (let i = 1; i < c.length; i++) if (Math.abs(c[i]) > Math.abs(c[top])) top = i;
    SCORE.pad = clamp(top / cal.sampleRate - 0.1, 0, 0.12);
  }
  const jobs = []; for (const name in all) if (name !== '_cal') for (const n of all[name].n) jobs.push([name, all[name].k, n]);
  for (const name in all) if (name !== '_cal') SCORE.bank[name] = { loop: all[name].k === 'loop', notes: [] };
  const work = async () => {
    for (let j; (j = jobs.shift());) {
      const [name, kind, n] = j, buf = await decode(n.d), note = { buf, root: n.r, gain: n.g, start: SCORE.pad + (kind === 'loop' ? 0 : 0.004), peak: n.p || 0 }; // struck notes keep 5 ms before the blow
      n.d = null;
      if (kind === 'loop') { const sr = buf.sampleRate, a = Math.round((n.a + SCORE.pad) * sr), b = Math.min(buf.length - 1, Math.round((n.b + SCORE.pad) * sr)); blendLoop(buf.getChannelData(0), sr, a, b, n.q); note.a = a / sr; note.b = b / sr; }
      SCORE.bank[name].notes.push(note);
      await new Promise(r => setTimeout(r, G.running && !G.paused ? 25 : 4)); // never two in one frame
    }
  };
  await Promise.all([work(), work()]);
  for (const name in SCORE.bank) SCORE.bank[name].notes.sort((x, y) => x.root - y.root);
  if (all === window.ORCHESTRA) window.ORCHESTRA = null;
}
// The end of a loop melts into what comes before its beginning, so the jump cannot be heard. q: how alike both places are.
function blendLoop(d, sr, a, b, q) {
  const n = Math.min(Math.round(0.28 * sr), a - 2), r = clamp(q, 0, 1);
  for (let i = 0; i < n; i++) { const y = (i + 0.5) / n, x = 1 - y, w = 1 / Math.sqrt(x * x + y * y + 2 * r * x * y); d[b - n + i] = (d[b - n + i] * x + d[a - n + i] * y) * w; }
}

// ---------- The hall ----------

// A long, dark reverb made from noise: a short gap, a few early walls, then a tail whose treble dies first.
const HALLS = { cathedral: [6.2, 0.95] };
const scoreSmall = () => typeof LIGHT !== 'undefined' && !!LIGHT.small || GFX.quality === 'light'; // an old laptop with two slow cores
const scoreCap = (high, mid) => (GFX.quality === 'light' ? 18 : GFX.quality === 'low' ? 30 : GFX.quality === 'high' ? high : mid); // how many voices at once
// A hall costs the processor time for every second of its length, so the tail ends where it has fallen by 48 dB: a third less work, and the decay itself
// is what it was. (Measured: feeding a hall in mono makes it dearer, not cheaper.)
let HALL_CUT = 0.69;
function hallImpulse(ctx, secs, dark = 1) { const w = hallWork(ctx, secs, dark); for (;;) { const s = w.next(); if (s.done) return s.value; } }
function* hallWork(ctx, secs, dark = 1) { // in small steps, so that a large hall can be built between frames. dark: below 1 the treble dies later
  const sr = ctx.sampleRate, n = Math.floor(sr * secs * HALL_CUT), ir = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch), gap = Math.floor(sr * (0.021 + ch * 0.004)); let lp = 0, k = 0, env = 0;
    for (let i = gap; i < n; i++) {
      if ((i - gap) % 64 === 0) { const t = (i - gap) / sr; k = 0.16 + 0.5 * Math.exp(-t * 2.6 * dark); env = Math.min(1, t / 0.05) * Math.exp(-t * 6.9 / (secs * 0.86)) * Math.min(1, (n - i) / (sr * 0.2)); }
      lp += k * (Math.random() * 2 - 1 - lp); d[i] = lp * env; if (i % 24000 === 0) yield;
    }
    for (let e = 0; e < 7; e++) { const at = gap + Math.floor(sr * (0.004 + 0.011 * e + 0.006 * Math.random())); d[at] += (e % 2 ? -1 : 1) * 0.5 / (1 + e * 0.5); }
  }
  return ir;
}

// ---------- The engine: one for the game, and one per test render ----------

function makeScoreEngine(ctx, out, { hall = 3.4, voices = 44 } = {}) {
  const E = { ctx, playing: [], ends: [], halls: {}, cap: voices, peak: 0, dropped: 0, count: 0, muted: false };
  // dry and wet meet in E.out; the hall keeps ringing when a piece is stopped.
  E.out = ctx.createGain(); E.dry = ctx.createGain(); E.send = ctx.createGain(); E.wet = ctx.createGain(); E.wet.gain.value = 0.9;
  E.hall = ctx.createConvolver(); E.hall.buffer = hallImpulse(ctx, hall);
  E.halls.stage = E.send;
  // A second, larger hall for the pieces that ask for it. It is built when the first of them starts and costs nothing while it is silent.
  E.hallOf = name => { if (!name || !HALLS[name] || scoreSmall()) return E.send; if (!E.halls[name]) { const [, wet] = HALLS[name], s = ctx.createGain(), c = ctx.createConvolver(), w = ctx.createGain(), job = E.warm(name); let r; do r = job.next(); while (!r.done); c.buffer = r.value; job.ir = r.value; w.gain.value = wet; s.connect(c).connect(w).connect(E.out); E.halls[name] = s; } return E.halls[name]; };
  // Building it ahead: E.warm(name).next() until it is done, then hallOf(name) has it at once.
  E.warm = name => E.warming || (E.warming = (w => { const j = { ir: null, next() { if (j.ir) return { done: true, value: j.ir }; const r = w.next(); if (r.done) j.ir = r.value; return r; } }; return j; })(hallWork(ctx, hall < 3 ? HALLS[name][0] * 0.6 : HALLS[name][0], 0.9)));
  E.dry.connect(E.out); E.send.connect(E.hall).connect(E.wet).connect(E.out); E.out.connect(out);

  // Faders that know their own value at any time (browsers disagree about reading a running ramp).
  const fader = (nodes, v) => { for (const n of nodes) n.gain.value = v; return { nodes, a: v, b: v, s: 0, e: 0 }; };
  const level = (f, t) => (t >= f.e ? f.b : t <= f.s ? f.a : f.a + (f.b - f.a) * (t - f.s) / (f.e - f.s));
  function fade(f, v, at, dur) {
    const now = ctx.currentTime, cur = level(f, now); at = Math.max(at, now);
    for (const n of f.nodes) { const p = n.gain; p.cancelScheduledValues(now); p.setValueAtTime(cur, now); if (at > now) p.setValueAtTime(cur, at); p.linearRampToValueAtTime(v, at + dur); }
    f.a = cur; f.b = v; f.s = at; f.e = at + dur;
  }

  function nearest(inst, n, turn) { // the closest recording; two of the same note take turns
    const l = inst.notes; let best = 0, bd = 1e9;
    for (let i = 0; i < l.length; i++) { const d = Math.abs(l[i].root - n); if (d < bd - 0.4) { bd = d; best = i; } }
    const twin = l[best + 1] && Math.abs(l[best + 1].root - l[best].root) < 0.45; return l[twin && turn % 2 ? best + 1 : best];
  }
  // One note. to: [dry, wet] inputs. v2: its loudness at the end, for a note that grows or fades.
  function note(name, n, t, dur, v, v2, to, keep, room = 0, dyn = false) {
    const inst = SCORE.bank[name], I = PLAYERS[name]; if (!inst || !inst.notes.length || E.muted) return;
    const now = ctx.currentTime, unpitched = inst.notes[0].root === 60 && inst.notes.length < 3 && n === 60, s = nearest(inst, n, E.count++), rate = unpitched ? 1 : Math.pow(2, (n - s.root) / 12);
    let at = t - I[5], skip = 0, atk = I[1];
    if (at < now + 0.004) { const late = now + 0.004 - at; if (!inst.loop && late > 0.09) return; if (inst.loop && late > dur - 0.15) return; at += late; if (inst.loop) { dur -= late; atk = Math.max(atk, 0.12); } else skip = late * rate; }
    const len = inst.loop ? dur : (s.buf.duration - s.start) / rate, end = at + (inst.loop ? dur + I[2] : Math.min(len, Math.max(dur + I[2], 0.12)));
    E.ends = E.ends.filter(x => x > at); if (E.ends.length >= E.cap - room) { E.dropped++; if (E.lost) { const k = ({ 8: 'run ', 6: 'second choir ', 3: 'doubling ', '-8': 'TUNE OR BASS ' }[room] || 'other ') + name; E.lost[k] = (E.lost[k] || 0) + 1; } return; } // room: see seatRank in js/scorebook.js
    E.ends.push(end); E.peak = Math.max(E.peak, E.ends.length);
    const src = ctx.createBufferSource(), g = ctx.createGain(), p = g.gain, k = I[0] * s.gain;
    src.buffer = s.buf; src.playbackRate.value = rate;
    if (inst.loop) {
      src.loop = true; src.loopStart = s.a; src.loopEnd = s.b; atk = Math.min(atk, dur * 0.5);
      p.setValueAtTime(0, at); p.linearRampToValueAtTime(v * k, at + atk); if (v2 !== v) p.linearRampToValueAtTime(v2 * k, at + dur); else p.setValueAtTime(v * k, at + dur);
      p.linearRampToValueAtTime(0, at + dur + I[2]);
    } else { p.setValueAtTime(v * k, at); if (end < at + len - 0.02) { p.setValueAtTime(v * k, Math.max(at, end - I[2])); p.linearRampToValueAtTime(0, end); } }
    let last = g; // a real section gets brighter as it gets louder, not only louder
    if (dyn && inst.loop && dur > 1.2) { const f = ctx.createBiquadFilter(), hz = x => 500 * Math.pow(2, Math.min(5, 1.1 + x * 5.2)); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.setValueAtTime(hz(v), at); if (v2 !== v) f.frequency.exponentialRampToValueAtTime(hz(v2), at + dur); g.connect(f); last = f; }
    src.connect(g); last.connect(to[0]); if (to[1]) last.connect(to[1]);
    src.start(at, s.start + skip); src.stop(end + 0.03); if (keep) keep.push({ src, end });
    return src;
  }

  // The seat of an instrument: loudness, side and distance, once per piece and layer.
  function seat(I, dry, wet, o = {}) {
    const g = ctx.createGain(), w = ctx.createGain(); let last = g; g.gain.value = o.g === undefined ? 1 : o.g; w.gain.value = (o.send === undefined ? I[4] : o.send);
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.4; last.connect(f); last = f; }
    const pan = o.pan === undefined ? I[3] : o.pan; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; last.connect(p); last = p; }
    last.connect(dry); last.connect(w); w.connect(wet); return g;
  }

  // Start a piece so that its first beat (or beat `from`) falls at time `at`.
  E.start = (piece, { at = ctx.currentTime + 0.12, level: lv = 0, fadeIn = 0.02, from = 0 } = {}) => {
    const P = { piece, name: piece.name, spb: 60 / piece.bpm, t0: at - from * 60 / piece.bpm, level: lv, srcs: [], layers: [], dead: 0 };
    P.dry = ctx.createGain(); P.wetIn = ctx.createGain(); P.dry.connect(E.dry); P.wetIn.connect(E.hallOf(piece.hall)); P.main = fader([P.dry, P.wetIn], fadeIn > 0.05 ? 0 : piece.vol); if (fadeIn > 0.05) fade(P.main, piece.vol, at, fadeIn);
    piece.layers.forEach((ev, i) => { const d = ctx.createGain(), w = ctx.createGain(), g = piece.mix[lv][i]; d.connect(P.dry); w.connect(P.wetIn); P.layers.push({ ev, dry: d, wet: w, f: fader([d, w], g), on: g > 0, off: 0, i: 0, turn: 0 }); });
    P.seats = piece.parts.map(q => seat(PLAYERS[q.i], P.layers[q.lay].dry, P.layers[q.lay].wet, q));
    for (const L of P.layers) if (L.on) seek(P, L, from);
    E.playing.push(P); return P;
  };
  const beatAt = (P, t) => (t - P.t0) / P.spb, timeOf = (P, b) => P.t0 + b * P.spb;
  // Where a layer has to read on from beat b (beats count on past the loop).
  function seek(P, L, b) {
    const len = P.piece.beats; L.turn = P.piece.loop ? Math.floor(b / len) : 0; const inside = b - L.turn * len; let i = 0; while (i < L.ev.length && L.ev[i].b < inside - 1e-6) i++; L.i = i;
    for (let j = 0; j < i; j++) { const e = L.ev[j]; if (e.b + e.d > inside + 1 && SCORE.bank[P.piece.parts[e.p].i] && SCORE.bank[P.piece.parts[e.p].i].loop) L.held = (L.held || []).concat(e); } // chords already lying there
    if (L.held) { for (const e of L.held) play(P, e, b, e.d - (inside - e.b)); L.held = null; }
  }
  function play(P, e, b, d = e.d) { note(P.piece.parts[e.p].i, e.n, timeOf(P, b) + (e.b % 1 ? (Math.random() - 0.5) * 0.008 : 0), Math.min(d * P.spb * (P.led ? 1.12 : 1), P.dead ? Math.max(0.05, P.dead - timeOf(P, b)) : 1e9), e.v * (0.96 + Math.random() * 0.08), (e.w === undefined ? e.v : e.w), [P.seats[e.p]], P.srcs, e.r, P.piece.dyn); }

  // The picture leads: right now the film is t seconds into the piece and runs at `rate` of its speed. The tempo bends from the first beat that has
  // not been handed to the players yet, so that both meet again within two or three seconds. Returns how many seconds the film is ahead.
  E.follow = (P, t, rate) => {
    if (P.dead) return 0; const own = P.piece.bpm / 60, at = ctx.currentTime + 1.02, b = beatAt(P, at), off = t + 1.02 * rate - b / own, k = clamp(rate + off / 2.5, 0.3, 1.6); P.led = true;
    if (Math.abs(k * own * P.spb - 1) > 0.004) { P.spb = 1 / (own * k); P.t0 = at - b * P.spb; } return off;
  };
  E.nextBeat = (P, every = 1, margin = 0.07) => timeOf(P, Math.ceil(beatAt(P, ctx.currentTime + margin) / every) * every);
  E.setLevel = (P, lv, every = 1) => {
    lv = Math.min(lv, P.piece.mix.length - 1); if (P.level === lv || P.dead) return; const up = lv > P.level, at = E.nextBeat(P, every); P.level = lv;
    P.layers.forEach((L, i) => {
      const g = P.piece.mix[lv][i]; if (g === L.f.b) return;
      if (g > 0 && !L.on) { L.on = true; L.off = 0; seek(P, L, Math.round(beatAt(P, at))); } else if (g > 0) L.off = 0;
      fade(L.f, g, at, up ? 0.12 : P.spb * 3); if (!g) L.off = at + P.spb * 3;
    });
  };
  // Stop a piece: soon (cut) or gently. What has been played keeps ringing in the hall.
  E.stop = (P, dur = 1.6, at = ctx.currentTime) => {
    if (P.dead) return; fade(P.main, 0, at, dur); P.dead = Math.max(at, ctx.currentTime) + dur + 0.05; for (const s of P.srcs) if (s.end > P.dead) { try { s.src.stop(P.dead); } catch (e) { /* not started */ } const k = E.ends.indexOf(s.end); if (k >= 0) E.ends[k] = P.dead; } P.srcs = []; // the seats are free again
  };
  // Into the first beat of something new: only a cymbal and a roll, no chord, because the old piece is still speaking.
  E.lift = (at, tonic, secs) => { const cy = SCORE.bank.cymswell && SCORE.bank.cymswell.notes[0], now = ctx.currentTime + 0.03; secs = Math.min(secs, at - now); if (secs < 0.4) return; if (cy) { const p = cy.peak || 4, s = Math.min(secs, p), src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = cy.buf; g.gain.setValueAtTime(0, at - s); g.gain.linearRampToValueAtTime(PLAYERS.cymswell[0] * cy.gain, at - s + Math.min(0.3, s / 2)); src.connect(g); g.connect(direct('cymswell')); src.start(at - s, cy.start + p - s); } note('timproll', 48 + (tonic - 48) % 12, at - secs, secs, 0.05, 0.7, [direct('timproll')]); };
  // The spring of the music box runs down: everything that sounds sinks in pitch and dies.
  E.droop = (P, secs = 1) => { const now = ctx.currentTime; for (const s of P.srcs) if (s.end > now) { const r = s.src.playbackRate, v = r.value; r.cancelScheduledValues(now); r.setValueAtTime(v, now); r.linearRampToValueAtTime(v * 0.72, now + secs); } E.stop(P, secs, now); };
  // Nothing at all, not even the hall, from `at` for `secs` seconds.
  E.gate = (at, secs) => { const g = E.out.gain; at = Math.max(at, ctx.currentTime + 0.01); g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(1, at); g.linearRampToValueAtTime(0, at + 0.12); g.setValueAtTime(0, at + 0.12 + secs); g.linearRampToValueAtTime(1, at + 0.15 + secs); };
  E.over = P => !P.piece.loop && ctx.currentTime > timeOf(P, P.piece.beats);
  E.tick = (ahead = 0.9) => {
    const now = ctx.currentTime, till = now + ahead;
    E.playing = E.playing.filter(P => {
      if (P.dead && now > P.dead) { P.dry.disconnect(); P.wetIn.disconnect(); return false; }
      if (P.srcs.length > 90) P.srcs = P.srcs.filter(s => s.end > now);
      const len = P.piece.beats, last = P.dead ? Math.min(till, P.dead - 0.2) : till; // a piece that will stop plays on until then
      for (const L of P.layers) {
        if (!L.on) continue; if (L.off && now > L.off) { L.on = false; continue; }
        for (let guard = 0; guard < 400; guard++) {
          if (L.i >= L.ev.length) { if (!P.piece.loop || !L.ev.length || timeOf(P, (L.turn + 1) * len) > last + 0.1) break; L.turn++; L.i = 0; }
          const e = L.ev[L.i], b = e.b + L.turn * len; if (timeOf(P, b) > last + 0.1) break; L.i++; if (e.p !== undefined) play(P, e, b);
        }
      }
      return true;
    });
    if (E.clockOn && now > E.clockAt - ahead) { const P = E.playing.find(q => !q.dead), spb = P ? P.spb : 1; let t = Math.max(E.clockAt, now + 0.02); if (P) t = timeOf(P, Math.ceil(beatAt(P, t) - 0.02)); while (t < till) { E.clockN = (E.clockN || 0) + 1; note(E.clockN % 2 ? 'tick' : 'tock', 60, t, 0.1, 1, 1, [E.clockSeat]); t += spb; } E.clockAt = t; }
  };
  const plain = {}; const direct = i => plain[i] || (plain[i] = seat(PLAYERS[i], E.dry, E.send));
  E.clock = v => { if (!E.clockSeat) { E.clockSeat = seat([1, 0, 0, 0.1, 0.4], E.dry, E.send); E.clockF = fader([E.clockSeat], 0); } if (v > 0 && !E.clockOn) { E.clockOn = true; E.clockAt = ctx.currentTime + 0.05; } fade(E.clockF, v, ctx.currentTime, v ? 0.8 : 0.4); if (!v) E.clockOn = false; };
  // A rise: cymbal, drum roll, organ and low brass that open up and peak after `secs`.
  E.swell = (secs, tonic, { cut = false, hit = true } = {}) => {
    const t = ctx.currentTime + 0.05, top = t + secs, cy = SCORE.bank.cymswell && SCORE.bank.cymswell.notes[0], keep = [];
    if (cy) { const p = cy.peak || 4, s = Math.min(secs, p), src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = cy.buf; g.gain.value = PLAYERS.cymswell[0] * cy.gain; src.connect(g); g.connect(direct('cymswell')); src.start(top - s, cy.start + p - s); keep.push({ src, end: top + 3 }); }
    note('timproll', 48 + (tonic - 48) % 12, t, secs, 0.05, 0.8, [direct('timproll')], keep);
    for (const [i, n, v] of [['pedal', 38, 0.7], ['organ', 50, 0.55], ['organ', 57, 0.45], ['trombone', 50, 0.6], ['trombone', 45, 0.6], ['violins', 74, 0.5], ['violins', 81, 0.35], ['celli', 38, 0.6]]) note(i, n + tonic - 62, t, secs, 0.02, v, [direct(i)], keep);
    if (hit) E.hit(tonic, secs, cut ? 0.8 : 1);
    if (cut) for (const P of E.playing) E.stop(P, 0.12, top);
    return secs;
  };
  E.hit = (tonic, after = 0, v = 1) => { const t = ctx.currentTime + 0.05 + after; for (const [i, n, d, k] of [['bassdrumbig', 60, 3, 1], ['gong', 60, 5, 0.5], ['timpani', 50, 2, 0.9], ['trombonestac', 50, 0.8, 0.9], ['trombonestac', 45, 0.8, 0.8], ['tubastac', 38, 0.8, 0.9], ['pedal', 38, 1.1, 0.6], ['organ', 50, 0.7, 0.4], ['bassspic', 38, 0.8, 0.9]]) note(i, n === 60 ? 60 : n + tonic - 62, t, d, k * v, k * v, [direct(i)], undefined, -16); }; // a blow always finds its place
  E.quiet = (dur = 0.35) => { for (const P of E.playing) E.stop(P, dur); if (E.clockOn) E.clock(0); };
  E.beatAt = beatAt; return E;
}

// ---------- What the game asks for ----------

function scoreEngine() {
  if (SCORE.live || !AUDIO.ctx) return SCORE.live;
  const fast = GFX.quality === 'low' || GFX.quality === 'light'; // the computer is having a hard time already
  const ctx = AUDIO.ctx, safe = ctx.createDynamicsCompressor(); safe.threshold.value = -9; safe.ratio.value = 8; safe.attack.value = 0.006; safe.release.value = 0.25;
  SCORE.live = makeScoreEngine(ctx, safe, fast ? { hall: 2, voices: 26 } : {});
  SCORE.gain = ctx.createGain(); SCORE.gain.gain.value = SCORE.volume; SCORE.side = ctx.createGain(); safe.connect(SCORE.gain).connect(SCORE.side).connect(AUDIO.duck);
  return SCORE.live;
}
setInterval(() => { const E = SCORE.live; if (E && AUDIO.ctx.state === 'running') { E.muted = AUDIO.muted; E.tick(); } }, 140);

const scoreCurrent = () => (SCORE.live ? SCORE.live.playing.filter(P => !P.dead).pop() : null);
function scoreCue(name, { hold = false, soft = false } = {}) { if (!SCOREBOOK[name]) { console.warn('No such music:', name); return false; } if (typeof S11 !== 'undefined' && S11.opt && S11.opt.yields) scoreScene(null); /* a scene that only fills a gap makes room */ SCORE.cue = { name, hold, soft }; SCORE.hushTill = 0; SCORE.cutAt = null; /* a silence planned before this piece no longer counts: it used to wipe out the finale behind the Gate */ return true; }
function scoreRelease() { SCORE.cue = null; SCORE.hushTill = 0; }
function scoreHush(seconds = 1e9) { SCORE.hushTill = SCORE.time + seconds; SCORE.cue = null; if (SCORE.live) SCORE.live.quiet(scoreSlow() ? 2.6 : 0.3); }
const scoreSlow = () => { const P = scoreCurrent(); return !!(P && P.piece.hall); }; // the long pieces of the dark worlds are led out, not cut
function scoreSwell(seconds = 4, { cut = false, hush = 2 } = {}) {
  const E = SCORE.live; if (!E || SCORE.state !== 'ready' || !AUDIO.musicOn) return seconds;
  const P = scoreCurrent(); E.swell(seconds, 62 + (P ? P.piece.tr : 0), { cut }); if (cut) SCORE.cutAt = { at: SCORE.time + seconds + 0.05, hush }; return seconds;
}
function scoreHit() { const E = SCORE.live, P = scoreCurrent(); if (E && SCORE.state === 'ready' && AUDIO.musicOn) E.hit(62 + (P ? P.piece.tr : 0)); }
function scoreClock(v = 1) { SCORE.clock = clamp(v, 0, 1); }
function scoreTension(v = null) { SCORE.held = v; }
// The music bows for a moment when the player has to hear something: a warning, a parry, a wound. js/audio.js calls this.
const SCORE_BOWS = { tell: 0.4, tellHeavy: 0.4, parry: 0.5, hurt: 0.55, focus: 0.5, horn: 0.5, colossus: 0.6, impact: 0.5, quest: 0.6 };
function scoreBow(name) { const k = SCORE_BOWS[name]; if (!k || !SCORE.side) return; const g = SCORE.side.gain, t = AUDIO.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, 0.015); g.setTargetAtTime(1, t + 0.3, 0.2); }
SCORE.time = 0; // seconds in which the game was running and visible: waits do not run out behind a hidden tab

const SCORE_ROOT = { haven: 0, glacius: 4, verdant: 5, kesh: 2, nocturne: -2, pyra: -3 };
const UNEASY = new Set(['den', 'citadel', 'voidgate', 'dragon']); // places that never quite relax
// The piece for this moment: [name, layer level, start at once]. null: silence.
function wantedScore() {
  if (SCORE.cue && SCORE.cue.soft && G.running && G.combatT > 0 && !G.cine && !G.dialogue) SCORE.cue = null;
  const C = SCORE.cue, near = (e, d) => dist(e.x, e.y, G.player.x, G.player.y) < d, held = SCORE.held;
  if (C) return [C.name, held === null ? 0 : held, true];
  if (G.title) return ['title', 0];
  if (!G.running || !G.planet || (G.modal && G.player.hp <= 0)) return null; // nothing plays while you are down
  const pr = G.prologue, H = typeof R !== 'undefined' && R.harrow, F = G.flight, shot = G.cine ? G.cine.i : 0;
  if (pr && pr.state === 'cine' && !G.hush) return ['opening', 0, 2]; // written to the picture, so not on the next beat but now
  if (pr && pr.state === 'cine') return shot >= 2 ? ['walker', 0, true] : null; // first only wind and a footstep
  if (G.cine && H && H.mode === 'fall') { if (shot < 2) return null; if (SCORE.fell !== H) { SCORE.fell = H; scoreCue('victory', { soft: true }); } return ['victory', 0, true]; }
  if (F) {
    if (F.choice && F.choice.pick === 'lost' && F.choice.said) SCORE.mourn = F;
    if (SCORE.mourn === F) return ['sad', 0, true];
    if (G.hush) return null;
    if (F.road) return F.race === 'wyrm' ? ['boss', held !== null ? held : 1, true] : ['kart', 0, true]; // at the wheel
    return ['space', held !== null ? held : F.leg === 'approach' || F.leg === 'launch' ? 0 : F.foes.length || F.frigate || F.leg === 'rival' ? 2 : 1];
  }
  if (G.hush) return null;
  if (pr) return ['raid', held !== null ? held : clamp(pr.wave, 0, 2), true];
  const boss = G.enemies.find(e => e.storyBoss && !e.dead && near(e, 900));
  if (boss && G.cine) return boss.landed === false ? ['walker', 0, true] : ['bossintro', 0, 2];
  if (boss) { const k = boss.hp / boss.maxHp; return ['boss', held !== null ? held : k > 0.66 ? 0 : k > 0.33 ? 1 : 2, true]; }
  if (G.bossDoneT > 0) { if (!SCORE.won) SCORE.won = currentStep().boss || 'boss'; return null; } // it falls in silence
  if (SCORE.won) { const w = SCORE.won; SCORE.won = null; if (w !== 'scrap_titan') { scoreCue('victory', { soft: true }); return [SCORE.cue.name, 0, true]; } }
  if (G.enemies.some(e => e.warlord && !e.dead && near(e, 900))) return ['raid', held !== null ? held : 2, true];
  if (G.kart) return ['kart', 0, true];
  let lv = G.combatT > 0 ? 2 : G.enemies.some(e => !e.dead && e.aware && near(e, 760)) ? 1 : 0; const z = G.currentZone || G.zones[0];
  if (z && UNEASY.has(z.theme)) lv = Math.max(lv, 1);
  return [isNight() && !G.planet.alwaysNight ? 'night' : SCOREBOOK[G.planet.id] ? G.planet.id : 'haven', held !== null ? held : lv];
}

// Called every frame by updateMusic. Cheap: it only compares, the notes are written by the timer above.
function updateScore(dt) {
  const E = scoreEngine(); if (!E) return;
  E.cap = scoreCap(44, 36); // fewer instruments on a computer that is having a hard time
  SCORE.time += dt; const now = AUDIO.ctx.currentTime;
  const duck = SCORE.volume * (scoreSlow() && scoreCurrent().key === 'colour' && !G.paused ? (Voice.who || G.dialogue ? 0.66 : 1) : G.paused ? 0.45 : G.dialogue ? 0.3 : G.flight && G.flight.talk && G.flight.talk.line ? (Voice.who ? 0.55 : 0.75) : Voice.who ? 0.55 : 1); if (duck !== SCORE.ducked) { SCORE.ducked = duck; SCORE.gain.gain.setTargetAtTime(duck, now, 0.25); }
  if (SCORE.clock !== SCORE.clockSet) { SCORE.clockSet = SCORE.clock; E.clock(SCORE.clock); }
  if (SCORE.cutAt) { if (SCORE.time < SCORE.cutAt.at) return; SCORE.hushTill = SCORE.time + SCORE.cutAt.hush; SCORE.cue = null; SCORE.cutAt = null; }
  if (SCORE.time < SCORE.hushTill) return;
  let P = scoreCurrent();
  if (typeof score11 === 'function' && score11(dt, E, P)) return; // js/score11.js: the scenes of Verdant and Nocturne
  if (P && P.key === 'opening' && G.cine && P.shot !== G.cine.i) { // on a slow computer the film falls behind: catch it again at every cut
    const s = [0, 5.2, 10.4, 15][P.shot = G.cine.i]; if (s && Math.abs(E.beatAt(P, now) - s) > 0.2) { E.stop(P, 0.15); const Q = E.start(P.piece, { at: now + 0.05, from: s + 0.05, fadeIn: 0.15 }); Q.key = P.key; Q.id = P.id; Q.shot = P.shot; P = Q; }
  }
  if (P && E.over(P)) { E.stop(P, 0.5); if (SCORE.cue && SCORE.cue.name === P.key && !SCORE.cue.hold) SCORE.cue = null; SCORE.done = P.key; P = null; }
  const W = wantedScore();
  if (!W) { if (P) E.stop(P, 0.9); SCORE.want = ''; return; }
  let [key, lv, now2] = W; const tr = key === 'night' ? SCORE_ROOT[G.planet.id] || 0 : undefined, id = key + (tr === undefined ? '' : tr);
  if (!P && SCORE.done === key && !SCOREBOOK[key].loop) return; // a piece with an end is not played twice in a row
  if (!P || P.id !== id) {
    if (id !== SCORE.want) { SCORE.want = id; SCORE.wantT = 0; } SCORE.wantT += dt;
    if (P && !now2 && SCORE.wantT < 1.2) return; // walking along a border does not flip the music back and forth
    SCORE.done = null; SCORE.first[key] = (SCORE.first[key] || 0) + 1;
    const piece = scorePiece(key, tr); let at = now + (now2 ? 0.08 : 0.4);
    if (now2 === 2 || (P && P.key === 'bossintro')) { if (P) E.stop(P, 0.3); at = now + 0.06; }
    else if (P) { const swap = now2 ? E.nextBeat(P) : E.nextBeat(P, 4); E.stop(P, now2 ? 0.5 : 3, Math.min(swap, now + 2.5)); at = now2 ? Math.min(swap, now + 1) : Math.min(swap, now + 2.5) + 1.6; }
    const from = piece.loop && piece.marks.length > 1 && SCORE.first[key] > 1 ? piece.marks[(SCORE.first[key] - 1) % piece.marks.length] : 0; // another quiet place to begin each time
    P = E.start(piece, { at, level: lv, from, fadeIn: from ? 1.5 : 0.02 }); P.key = key; P.id = id; SCORE.level = lv; SCORE.calmT = 0; return;
  }
  // Up at once, down only after the danger has been gone for a while.
  if (lv > SCORE.level) { SCORE.level = lv; SCORE.calmT = 0; E.setLevel(P, lv); } else if (lv < SCORE.level) { if ((SCORE.calmT += dt) > (key === 'boss' || key === 'raid' ? 0.1 : 5)) { SCORE.calmT = 0; SCORE.level--; E.setLevel(P, SCORE.level); } } else SCORE.calmT = 0;
}
function stopScore() { const E = SCORE.live; SCORE.cue = null; SCORE.hushTill = 0; if (!E) return; for (const P of E.playing) E.stop(P, 0.8); SCORE.want = ''; SCORE.done = null; if (E.clockOn) { E.clock(0); SCORE.clockSet = -1; } }
// For tests: what is sounding now.
const scoreInfo = () => { const P = scoreCurrent(), E = SCORE.live; return { state: SCORE.state, playing: P ? P.key : '', level: P ? P.level : 0, voices: E ? E.ends.filter(t => t > E.ctx.currentTime).length : 0, peak: E ? E.peak : 0, dropped: E ? E.dropped : 0, cue: SCORE.cue && SCORE.cue.name, decodeMs: Math.round(SCORE.took || 0) }; };

setTimeout(loadOrchestra, 1500); // after the first picture is on the screen
