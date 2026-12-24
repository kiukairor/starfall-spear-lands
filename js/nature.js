// What each area sounds like when nobody is shooting. A bed of moving air for every kind of land, and voices on top: birds
// over the ruins, crickets at night, ice that sings on the lake, drips, frogs, chains, embers. Each voice comes from somewhere
// (left or right, near or far) and falls silent in a fight. Everything is made on the spot, no recordings.

const AIR = { // [filter, frequency, sharpness, loudness, speed of the gusts, depth of the gusts]
  haven_outpost: ['bandpass', 420, 0.7, 0.053, 0.09, 0.4], glacius_base: ['bandpass', 330, 0.6, 0.075, 0.07, 0.35], verdant_camp: ['bandpass', 1500, 0.5, 0.022, 0.07, 0.4], kesh_bazaar: ['bandpass', 760, 0.6, 0.048, 0.11, 0.6], nocturne_refuge: ['bandpass', 240, 1.6, 0.141, 0.06, 0.7], pyra_base: ['lowpass', 170, 0.6, 0.127, 0.05, 0.4],
  ruins: ['bandpass', 520, 0.7, 0.051, 0.10, 0.5], scrap: ['bandpass', 330, 2.6, 0.213, 0.08, 0.8], forest: ['bandpass', 1900, 0.4, 0.046, 0.08, 0.7],
  snow: ['bandpass', 780, 2.4, 0.268, 0.15, 0.85], lab: ['lowpass', 120, 1.2, 0.155, 0.30, 0.15], ice: ['bandpass', 1050, 3.2, 0.221, 0.07, 0.9],
  jungle: ['bandpass', 2600, 0.4, 0.028, 0.06, 0.4], swamp: ['lowpass', 260, 0.7, 0.095, 0.05, 0.4], mushroom: ['bandpass', 300, 3.0, 0.179, 0.04, 0.6],
  desert: ['bandpass', 1100, 0.8, 0.071, 0.12, 0.9], temple: ['bandpass', 210, 4.0, 0.221, 0.05, 0.6], den: ['lowpass', 140, 1.4, 0.107, 0.40, 0.12],
  graveyard: ['bandpass', 290, 3.4, 0.248, 0.07, 0.9], hollow: ['bandpass', 520, 4.2, 0.326, 0.05, 0.9], citadel: ['lowpass', 110, 2.0, 0.249, 0.06, 0.5],
  volcano: ['lowpass', 130, 1.0, 0.291, 0.10, 0.5], dragon: ['bandpass', 380, 1.8, 0.351, 0.09, 0.8], voidgate: ['bandpass', 95, 5.0, 0.717, 0.11, 0.7],
};
const NATURE = { t: 1, bed: null, id: '' };

// One voice: a tone through a gain with a soft start, placed in space. k is how near it is (0 far, 1 at your ear).
// Films and flights have an output of their own for these noises. It closes when the film ends or is skipped: nothing rings on into the game.
const FILM_NOISE = 0.55;
const filmOn = () => G.running && !G.title && (G.cine || G.flight) || null;
function noiseOut() {
  const N = NATURE, F = filmOn(); if (N.filmOf !== F) filmQuiet(); if (!F) return N.out;
  if (!N.film) { N.film = AUDIO.ctx.createGain(); N.film.gain.value = FILM_NOISE; N.film.connect(AUDIO.master); N.film.connect(AUDIO.rev); N.filmOf = F; }
  return N.film;
}
function filmQuiet() { const N = NATURE, g = N.film; N.film = N.filmOf = null; if (g) { g.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, 0.15); setTimeout(() => g.disconnect(), 1600); } }
function voice(type, f0, f1, dur, vol, when = 0, pan = 0, attack = 0.012) {
  const ctx = AUDIO.ctx, t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0002, t + dur); p.pan.value = pan;
  o.connect(g).connect(p).connect(noiseOut()); o.start(t); o.stop(t + dur + 0.03); return o;
}
function hiss(dur, vol, kind, f0, f1, when = 0, pan = 0, q = 1) {
  const ctx = AUDIO.ctx, t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = AUDIO.noise; s.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0002, t + dur); p.pan.value = pan;
  s.connect(f).connect(g).connect(p).connect(noiseOut()); s.start(t, Math.random()); s.stop(t + dur + 0.03);
}
const rnd2 = (a, b) => a + Math.random() * (b - a);
const CALLS = {
  // A short phrase that each bird repeats with small changes, so it sounds like an animal and not like a machine.
  bird(k, p) { const f = rnd2(2100, 3600), n = 2 + Math.floor(Math.random() * 4), s = Math.random() < 0.5 ? 1.22 : 0.8; for (let i = 0; i < n; i++) voice('sine', f * rnd2(0.97, 1.03), f * s, rnd2(0.06, 0.13), 0.05 * k, i * rnd2(0.11, 0.16), p); },
  dove(k, p) { for (const [w, f, d] of [[0, 520, 0.22], [0.3, 610, 0.42], [0.86, 500, 0.3], [1.22, 500, 0.3]]) voice('sine', f, f * 0.94, d, 0.05 * k, w, p, 0.05); },
  cricket(k, p) { const f = rnd2(4100, 4700); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) voice('sine', f, f, 0.028, 0.018 * k, j * 0.42 + i * 0.045, p, 0.004); },
  cicada(k, p) { const f = rnd2(3300, 5200); for (let i = 0; i < 26; i++) voice('triangle', f, f * 1.02, 0.03, 0.010 * k * Math.sin((i + 1) / 27 * Math.PI), i * 0.034, p, 0.004); },
  frog(k, p) { const f = rnd2(150, 260); for (let i = 0; i < 2 + Math.random() * 3; i++) { voice('square', f, f * 1.5, 0.11, 0.030 * k, i * 0.26, p, 0.02); voice('sine', f * 2.4, f * 3.2, 0.1, 0.03 * k, i * 0.26 + 0.01, p, 0.02); } },
  drip(k, p) { const f = rnd2(900, 1700); voice('sine', f, f * 2.1, 0.07, 0.07 * k, 0, p, 0.002); voice('sine', f * 0.98, f * 2, 0.09, 0.025 * k, 0.19, -p, 0.002); },
  ice(k, p) { const f = rnd2(1700, 2900); voice('sine', f, f * 0.12, 0.55, 0.06 * k, 0, p, 0.002); voice('sine', f * 0.7, f * 0.09, 0.8, 0.03 * k, 0.12, -p, 0.002); },
  creak(k, p) { const f = rnd2(90, 170), o = voice('sawtooth', f, f * rnd2(1.1, 1.5), rnd2(0.7, 1.3), 0.022 * k, 0, p, 0.2); for (let i = 1; i < 9; i++) o.frequency.setValueAtTime(f * rnd2(0.9, 1.4), AUDIO.ctx.currentTime + i * 0.09); },
  clank(k, p) { const f = rnd2(320, 620); for (const [m, v] of [[1, 1], [2.76, 0.6], [5.4, 0.35]]) voice('sine', f * m, f * m, 0.9 / m + 0.2, 0.04 * v * k, 0, p, 0.002); },
  owl(k, p) { for (const [w, d] of [[0, 0.24], [0.5, 0.13], [0.7, 0.5]]) voice('sine', 370, 335, d, 0.06 * k, w, p, 0.05); },
  howl(k, p) { const f = rnd2(260, 340), o = voice('sine', f, f * 0.8, 2.6, 0.05 * k, 0, p, 0.5); o.frequency.cancelScheduledValues(0); o.frequency.setValueAtTime(f * 0.7, AUDIO.ctx.currentTime); o.frequency.linearRampToValueAtTime(f * 1.5, AUDIO.ctx.currentTime + 0.7); o.frequency.linearRampToValueAtTime(f * 1.4, AUDIO.ctx.currentTime + 1.7); o.frequency.linearRampToValueAtTime(f * 0.8, AUDIO.ctx.currentTime + 2.6); },
  hawk(k, p) { voice('sawtooth', 2700, 1500, 0.8, 0.014 * k, 0, p, 0.03); voice('sine', 2650, 1480, 0.8, 0.035 * k, 0, p, 0.03); },
  sand(k, p) { hiss(rnd2(1.6, 3), 0.055 * k, 'bandpass', 2200, 5200, 0, p, 0.8); },
  leaves(k, p) { hiss(rnd2(1, 2.2), 0.05 * k, 'bandpass', 3200, 1700, 0, p, 0.6); },
  gust(k, p) { hiss(rnd2(2.4, 4), 0.11 * k, 'bandpass', 360, 900, 0, p, 3.5); },
  ember(k, p) { for (let i = 0; i < 5; i++) hiss(0.02, 0.10 * k * Math.random(), 'highpass', 2600, 3400, Math.random() * 0.9, p); },
  rumble(k, p) { voice('sine', 46, 30, 2.4, 0.22 * k, 0, 0, 0.5); hiss(2.2, 0.12 * k, 'lowpass', 160, 70, 0, p); },
  bubble(k, p) { for (let i = 0; i < 4; i++) { const f = rnd2(180, 420); voice('sine', f, f * 1.9, 0.06, 0.05 * k, i * rnd2(0.06, 0.16), p, 0.004); } },
  chime(k, p) { const f = [523, 587, 698, 784, 880][Math.floor(Math.random() * 5)]; voice('sine', f, f, 2.4, 0.03 * k, 0, p, 0.004); voice('sine', f * 2.01, f * 2.01, 1.4, 0.012 * k, 0, p, 0.004); },
  beep(k, p) { voice('sine', 1180, 1180, 0.08, 0.022 * k, 0, p); voice('sine', 1180, 1180, 0.08, 0.022 * k, 0.16, p); },
  whisper(k, p) { for (let i = 0; i < 5; i++) hiss(rnd2(0.1, 0.24), 0.045 * k, 'bandpass', rnd2(1400, 2600), rnd2(1800, 3400), i * 0.2, p * (i % 2 ? -1 : 1), 4); },
  bell(k, p) { for (const [m, v] of [[1, 1], [2.02, 0.5], [2.98, 0.4], [4.2, 0.2]]) voice('sine', 196 * m, 195 * m, 3.4 / m, 0.045 * v * k, 0, p, 0.004); },
  // A town of the year 3391: the three notes before an announcement and the announcement nobody can make out, shuttles passing overhead,
  // cups on the terrace, a lift arriving, a street organ far off.
  gong(k, p) { [523.3, 659.3, 784].forEach((f, i) => { voice('sine', f, f, 1.5, 0.05 * k, i * 0.34, p, 0.006); voice('sine', f * 2.76, f * 2.76, 0.4, 0.008 * k, i * 0.34, p, 0.003); }); let t = 1.5; for (let i = 0; i < 11; i++) { const f = rnd2(170, 250), d = rnd2(0.08, 0.17); voice('triangle', f, f * rnd2(0.85, 1.12), d, 0.026 * k, t, p, 0.02); hiss(d, 0.03 * k, 'bandpass', rnd2(700, 1500), rnd2(600, 1300), t, p, 5); t += d + (Math.random() < 0.25 ? 0.22 : 0.025); } },
  shuttle(k, p) { const s = p < 0 ? 1 : -1; hiss(3.6, 0.09 * k, 'bandpass', 420, 210, 0, p, 1.6); hiss(2.6, 0.05 * k, 'bandpass', 900, 300, 1, p * -0.6, 1.4); voice('sine', 196, 131, 3.4, 0.05 * k, 0, p + s * 0.4 * Math.abs(p), 1.1); voice('sine', 294.5, 196, 3.4, 0.026 * k, 0, p, 1.2); },
  cups(k, p) { for (let i = 0; i < 2 + Math.random() * 3; i++) { const f = rnd2(2600, 4200); voice('sine', f, f, 0.16, 0.018 * k, i * rnd2(0.09, 0.3), p, 0.001); voice('sine', f * 1.51, f * 1.51, 0.09, 0.009 * k, i * 0.2, p, 0.001); } },
  lift(k, p) { voice('sine', 1046, 1046, 0.9, 0.03 * k, 0, p, 0.004); voice('sine', 784, 784, 1.1, 0.03 * k, 0.22, p, 0.004); hiss(0.5, 0.035 * k, 'bandpass', 1500, 600, 0.6, p, 1); },
  organ(k, p) { const N = pick([[392, 440, 523, 440, 392, 330], [523, 494, 440, 392, 440, 494], [330, 392, 523, 494, 392, 440]]); N.forEach((f, i) => { voice('triangle', f, f, 0.42, 0.017 * k, i * 0.36, p, 0.04); voice('sine', f * 2, f * 2, 0.36, 0.008 * k, i * 0.36, p, 0.04); }); },
  voidcall(k, p) { voice('sine', 62, 88, 3.2, 0.14 * k, 0, 0, 1.2); voice('triangle', 311, 294, 2.8, 0.018 * k, 0.3, p, 1.1); },
};
// Who lives where: [by day, by night, seconds between voices].
const VOICES = {
  haven_outpost: [['bird', 'bird', 'dove', 'chime'], ['cricket', 'cricket', 'owl'], 3.4], glacius_base: [['organ', 'gust', 'gong', 'organ', 'gust'], ['gust', 'organ', 'gust', 'gong'], 7], verdant_camp: [['bird', 'cicada', 'leaves'], ['frog', 'cricket', 'cicada'], 2.6], kesh_bazaar: [['chime', 'hawk', 'sand'], ['cricket', 'chime'], 5], nocturne_refuge: [['owl', 'chime', 'creak'], ['owl', 'chime', 'creak'], 5.5], pyra_base: [['rumble', 'clank', 'ember'], ['rumble', 'ember'], 5],
  ruins: [['bird', 'dove', 'bird', 'leaves'], ['cricket', 'owl'], 3], scrap: [['creak', 'clank', 'hawk'], ['creak', 'clank', 'cricket'], 4.6], forest: [['bird', 'leaves', 'dove', 'bird'], ['owl', 'cricket', 'leaves'], 2.6],
  snow: [['gust', 'hawk', 'gust'], ['gust', 'howl'], 6], lab: [['beep', 'drip', 'clank'], ['beep', 'drip', 'creak'], 3.8], ice: [['ice', 'gust', 'ice'], ['ice', 'ice', 'howl'], 4.6],
  jungle: [['cicada', 'bird', 'bird', 'frog'], ['cicada', 'frog', 'frog', 'cricket'], 1.9], swamp: [['frog', 'bubble', 'cicada'], ['frog', 'frog', 'bubble'], 2.4], mushroom: [['drip', 'chime', 'bubble'], ['chime', 'drip', 'chime'], 3],
  desert: [['sand', 'hawk', 'sand'], ['cricket', 'sand', 'howl'], 5], temple: [['chime', 'sand', 'bell'], ['chime', 'bell'], 6], den: [['clank', 'beep', 'creak'], ['clank', 'beep'], 4],
  graveyard: [['bell', 'gust', 'owl', 'whisper'], ['bell', 'gust', 'owl', 'whisper'], 6], hollow: [['whisper', 'owl', 'creak'], ['whisper', 'owl', 'creak'], 4.6], citadel: [['bell', 'rumble', 'whisper'], ['bell', 'rumble', 'whisper'], 7],
  volcano: [['rumble', 'ember', 'ember', 'bubble'], ['rumble', 'ember', 'ember'], 3], dragon: [['gust', 'rumble', 'ember'], ['gust', 'howl', 'ember'], 4.6], voidgate: [['voidcall', 'whisper', 'rumble'], ['voidcall', 'whisper'], 5],
};
const LEVEL = { rumble: 0.5, voidcall: 0.55, cicada: 2.6, whisper: 2.8, gust: 2.0, beep: 1.7, ember: 1.6, creak: 1.6, leaves: 1.3, drip: 1.3 }; // measured, so that no voice stands out of the choir
const airKey = z => (AIR[z.id] ? z.id : AIR[z.theme] ? z.theme : 'haven_outpost');

function startNature(ctx) {
  const N = NATURE, src = ctx.createBufferSource(), lfo = ctx.createOscillator();
  N.out = ctx.createGain(); N.out.gain.value = 1; N.out.connect(AUDIO.master); N.out.connect(AUDIO.rev); N.air = ctx.createGain(); N.air.connect(AUDIO.master); // the even wind goes past the echo: it sounds the same, and the echo can rest
  N.f = ctx.createBiquadFilter(); N.g = ctx.createGain(); N.g.gain.value = 0; N.depth = ctx.createGain(); N.depth.gain.value = 0; N.lfo = lfo;
  src.buffer = AUDIO.noise; src.loop = true; lfo.frequency.value = 0.09;
  lfo.connect(N.depth).connect(N.g.gain); src.connect(N.f).connect(N.g).connect(N.air); src.start(); lfo.start();
  N.bed = src;
}
// Films and flights are deaf to all of this. A film whose few sounds have been measured opens its own ear: G.ear = 0.8 at its start, 0 at its end.
function updateNature(dt) {
  const ctx = AUDIO.ctx, N = NATURE;
  if (!ctx || ctx.state !== 'running') return;
  if (!N.bed) startNature(ctx);
  if (N.film && N.filmOf !== filmOn()) filmQuiet(); else if (N.film) N.film.gain.setTargetAtTime(FILM_NOISE * (G.paused ? 0.4 : 1), ctx.currentTime, 0.1);
  const t = ctx.currentTime, p = G.player, here = G.running && G.planet && p && !G.flight && !G.title && !G.cine, z = here && (G.currentZone || G.zones[0]);
  const fight = here && G.enemies.some(e => !e.dead && e.aware && dist(e.x, e.y, p.x, p.y) < 460), loud = here ? (fight ? 0.25 : 0.8) * (G.paused ? 0.4 : 1) : 0;
  N.out.gain.setTargetAtTime(here ? loud : (G.ear || 0) * (G.paused ? 0.4 : 1), t, here || !G.ear ? 0.8 : 0.15); N.air.gain.setTargetAtTime(loud * 1.12, t, 0.8);
  if (!here) return;
  const key = airKey(z), A = AIR[key];
  if (N.id !== key) {
    N.id = key; N.f.type = A[0]; N.f.frequency.setTargetAtTime(A[1], t, 1.2); N.f.Q.setTargetAtTime(A[2], t, 1.2);
    N.g.gain.setTargetAtTime(A[3] * (1 - A[5] * 0.45), t, 1.6); N.depth.gain.setTargetAtTime(A[3] * A[5] * 0.45, t, 1.6); N.lfo.frequency.setTargetAtTime(A[4], t, 1);
  }
  if (fight || G.paused || (N.t -= dt) > 0) return;
  const V = VOICES[key], night = isNight() || G.planet.alwaysNight; N.t = V[2] * rnd2(0.45, 1.6);
  const who = pick(V[night ? 1 : 0]);
  CALLS[who](rnd2(0.4, 1) * 1.5 * (LEVEL[who] || 1), rnd2(-0.85, 0.85));
}
