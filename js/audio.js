// Sound: short recorded hits (assets/sounds.js) layered over synthesised tones. The music is an orchestra of recorded notes
// (js/score.js plays js/scorebook.js); the small synth further down takes over if the recordings cannot be used.
// Browsers only allow audio after the first click or key press, so the context starts lazily.

const AUDIO = { ctx: null, master: null, sfxGain: null, musicGain: null, muted: false, musicOn: true, last: {}, track: null, noise: null };

function audioCtx() {
  if (AUDIO.ctx) return AUDIO.ctx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  AUDIO.ctx = ctx;
  AUDIO.master = ctx.createGain();
  AUDIO.master.gain.value = AUDIO.muted ? 0 : 0.8;
  // A compressor glues layered hits together and keeps the peaks safe.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
  AUDIO.veil = ctx.createBiquadFilter(); AUDIO.veil.type = 'lowpass'; AUDIO.veil.Q.value = 0.4; AUDIO.veil.frequency.value = Math.min(20000, ctx.sampleRate / 2 - 100); // closes where the ink is (js/score11.js)
  // The compressor lifts short peaks past the very top. Above -3 dB they are bent softly, and nothing leaves above -1 dB. Below that not a sample is changed.
  const half = ctx.createGain(), lid = ctx.createWaveShaper(), bend = new Float32Array(4097); half.gain.value = 0.5;
  for (let i = 0; i < 4097; i++) { const x = i / 1024 - 2, a = Math.abs(x); bend[i] = a < 0.7 ? x : Math.sign(x) * (0.7 + 0.185 * Math.tanh((a - 0.7) / 0.185)); }
  lid.curve = bend; AUDIO.master.connect(AUDIO.veil).connect(comp).connect(half).connect(lid).connect(ctx.destination);
  AUDIO.sfxGain = ctx.createGain();
  AUDIO.sfxGain.gain.value = 0.5;
  AUDIO.sfxGain.connect(AUDIO.master);
  AUDIO.musicGain = ctx.createGain();
  AUDIO.musicGain.gain.value = 0.32;
  // Music passes through a filter that closes while time is slowed.
  AUDIO.duck = ctx.createBiquadFilter();
  AUDIO.duck.type = 'lowpass'; AUDIO.duck.frequency.value = 18000;
  AUDIO.musicGain.connect(AUDIO.duck).connect(AUDIO.master);
  // A short outdoor echo: decaying noise as the impulse.
  const full = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, Math.floor(full * 0.82), ctx.sampleRate); // the last part, 48 dB down, costs time and is not heard
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / full, 3.2); }
  const rev = ctx.createConvolver(), wet = ctx.createGain(), tone1 = ctx.createBiquadFilter();
  rev.buffer = ir; wet.gain.value = 0.16; tone1.type = 'lowpass'; tone1.frequency.value = 3800;
  AUDIO.rev = rev; AUDIO.sfxGain.connect(rev); AUDIO.musicGain.connect(rev);
  rev.connect(tone1).connect(wet).connect(AUDIO.master);
  const len = ctx.sampleRate;
  AUDIO.noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = AUDIO.noise.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

// The audio context is only created on a real key press or click (browser autoplay rules).
['keydown', 'mousedown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => {
  const fresh = !AUDIO.ctx;
  const ctx = audioCtx();
  if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume();
  if (fresh && ctx) startMusic();
}));
// Behind a hidden tab the picture stands still, so the sound does too: the clock of the audio stops, nothing piles up, and
// everything goes on from the same note when you come back.
let hideT = 0;
document.addEventListener('visibilitychange', () => {
  const ctx = AUDIO.ctx; if (!ctx) return;
  clearTimeout(hideT);
  if (document.hidden) { AUDIO.master.gain.setTargetAtTime(0, ctx.currentTime, 0.05); hideT = setTimeout(() => { if (document.hidden) ctx.suspend(); }, 260); }
  else Promise.resolve(ctx.resume()).catch(() => {}).then(() => { AUDIO.master.gain.cancelScheduledValues(ctx.currentTime); AUDIO.master.gain.setTargetAtTime(AUDIO.muted ? 0 : 0.8, ctx.currentTime, 0.12); });
});

function toggleMute() {
  AUDIO.muted = !AUDIO.muted;
  if (AUDIO.master) { const g = AUDIO.master.gain, t = AUDIO.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(AUDIO.muted ? 0 : 0.8, t + 0.04); }
  if (G.running) toast(AUDIO.muted ? '🔇 Sound off (M)' : '🔊 Sound on (M)');
}

// A tone: oscillator with a pitch slide and a quick volume envelope.
function tone(type, f0, f1, dur, vol, when = 0) {
  const ctx = AUDIO.ctx, t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(AUDIO.sfxGain);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Filtered noise burst: whooshes, hits and explosions.
function noise(dur, vol, filterType, f0, f1, when = 0) {
  const ctx = AUDIO.ctx, t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = AUDIO.noise;
  const f = ctx.createBiquadFilter();
  f.type = filterType;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(AUDIO.sfxGain);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

// Recorded sounds are stored as mu-law bytes, decoded once on first use.
const SAMPLES = {};
function sample(name, vol, rate = 1, when = 0) {
  const ctx = AUDIO.ctx;
  let buf = SAMPLES[name];
  if (!buf) {
    const raw = atob(SOUND_DATA[name]);
    buf = SAMPLES[name] = ctx.createBuffer(1, raw.length, 24000);
    const d = buf.getChannelData(0);
    for (let i = 0; i < raw.length; i++) { const v = raw.charCodeAt(i) / 127.5 - 1; d[i] = Math.sign(v) * (Math.pow(256, Math.abs(v)) - 1) / 255; }
  }
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
  g.gain.value = vol;
  src.connect(g).connect(AUDIO.sfxGain);
  src.start(ctx.currentTime + when);
}
const oneOf = (...names) => names[Math.floor(Math.random() * names.length)];

// Layers of a hit: recorded crack on top, a pitched body, and a low thump for weight.
const SFX = {
  swing: v => { noise(0.17, 0.5 * v, 'bandpass', 700 + Math.random() * 300, 2600); noise(0.1, 0.16 * v, 'highpass', 5000, 2500, 0.03); },
  finisher: v => { noise(0.42, 0.7 * v, 'bandpass', 420, 2800); tone('sine', 120, 260, 0.32, 0.2 * v); },
  heavy: v => { noise(0.3, 0.6 * v, 'bandpass', 300, 1200); tone('sine', 160, 60, 0.3, 0.3 * v); },
  hit: v => { sample(oneOf('flesh1', 'flesh2'), 0.45 * v); tone('sine', 220, 80, 0.08, 0.3 * v); },
  crit: v => { sample('clang', 0.4 * v, 1.25); tone('sine', 190, 50, 0.16, 0.5 * v); },
  hitMetal: v => { sample(oneOf('metal1', 'metal2', 'metal3'), 1.0 * v); sample('clang', 0.22 * v, 1.5); tone('sine', 150, 48, 0.12, 0.5 * v); },
  hitStone: v => { sample(oneOf('stone1', 'stone2'), 0.95 * v, 1.1); tone('sine', 130, 45, 0.13, 0.5 * v); },
  hitFlesh: v => { sample(oneOf('flesh1', 'flesh2', 'flesh3'), 0.85 * v, 0.85); tone('sine', 170, 50, 0.12, 0.55 * v); },
  thump: v => { tone('sine', 110, 32, 0.32, 0.9 * v); },
  parry: v => { sample('clang', 0.8 * v, 1.7); tone('sine', 1900, 1900, 0.35, 0.09 * v); tone('sine', 2850, 2850, 0.28, 0.05 * v); },
  // Warnings: two quick rising notes for light attacks, a struck gong for heavy ones.
  tell: v => { tone('triangle', 740, 760, 0.07, 0.2 * v); tone('triangle', 1110, 1140, 0.12, 0.2 * v, 0.07); },
  tellHeavy: v => { sample('gong', 0.35 * v, 0.62); tone('sawtooth', 90, 210, 0.45, 0.13 * v); },
  focus: v => { tone('sine', 1300, 160, 0.7, 0.3 * v); sample('field', 0.4 * v, 0.6); tone('triangle', 1568, 1568, 0.5, 0.1 * v); },
  unfocus: v => tone('sine', 180, 900, 0.22, 0.12 * v),
  roar: v => { sample('deep', 0.6 * v, 1.5); tone('sawtooth', 95, 48, 1.1, 0.35 * v); tone('sawtooth', 142, 61, 0.9, 0.22 * v); noise(0.9, 0.35 * v, 'bandpass', 700, 180); },
  land: v => { sample('stone2', 0.7 * v, 0.7); tone('sine', 100, 34, 0.35, 0.8 * v); },
  fall: v => { noise(3.2, 0.32 * v, 'bandpass', 3000, 300); tone('sine', 900, 90, 3.1, 0.13 * v); },
  impact: v => { sample('deep', 1.1 * v, 0.8); sample('boom2', 0.7 * v, 0.7); tone('sine', 70, 24, 1.6, 0.9 * v); },
  step: v => noise(0.05, 0.09 * v, 'lowpass', 900 + Math.random() * 500, 250),
  kill: v => { sample('boom1', 0.4 * v, 1.35); tone('triangle', 300, 60, 0.28, 0.32 * v); },
  laser: v => { sample('zap1', 0.42 * v, 1.1); tone('sawtooth', 1200, 240, 0.09, 0.07 * v); },
  elaser: v => { sample('zapEnemy', 0.26 * v); },
  rail: v => { sample('zapBig', 0.7 * v); tone('sawtooth', 2400, 80, 0.4, 0.13 * v); tone('sine', 110, 38, 0.3, 0.6 * v); },
  shotgun: v => { noise(0.22, 0.8 * v, 'lowpass', 3000, 300); tone('square', 150, 50, 0.15, 0.2 * v); },
  launch: v => { tone('sine', 300, 900, 0.2, 0.2 * v); noise(0.2, 0.3 * v, 'bandpass', 800, 1800); },
  boom: v => { sample(oneOf('boom1', 'boom2'), 0.85 * v, 0.9); noise(0.5, 0.4 * v, 'lowpass', 1200, 60); tone('sine', 90, 28, 0.6, 0.7 * v); },
  hurt: v => { sample('flesh3', 0.9 * v, 0.7); tone('sine', 140, 42, 0.28, 0.8 * v); tone('sawtooth', 210, 90, 0.16, 0.1 * v); },
  dash: v => noise(0.22, 0.4 * v, 'highpass', 600, 3000),
  coin: v => { tone('square', 1320, 1320, 0.05, 0.06 * v); tone('square', 1760, 1760, 0.09, 0.06 * v, 0.05); },
  pickup: v => { tone('triangle', 660, 660, 0.08, 0.2 * v); tone('triangle', 990, 990, 0.14, 0.2 * v, 0.08); },
  ui: v => tone('sine', 880, 1200, 0.06, 0.12 * v),
  quest: v => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.16 * v, i * 0.09)),
  charge: v => tone('sawtooth', 200, 900, 0.5, 0.1 * v),
  boss: v => { tone('sawtooth', 110, 55, 1.2, 0.3 * v); tone('sawtooth', 165, 82, 1.2, 0.2 * v); },
  warp: v => { tone('sawtooth', 80, 1600, 1.4, 0.2 * v); noise(1.4, 0.3 * v, 'bandpass', 300, 4000); },
  death: v => [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.35, 0.2 * v, i * 0.18)),
  splash: v => { sample('splash1', 0.5 * v); noise(0.35, 0.5 * v, 'lowpass', 2500, 300); noise(0.2, 0.3 * v, 'highpass', 2000, 4000, 0.05); },
  chest: v => { sample('stone1', 0.6 * v, 0.6); tone('triangle', 180, 95, 0.3, 0.25 * v); [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.22, 0.12 * v, 0.18 + i * 0.07)); },
  heal: v => [440, 554, 659].forEach((f, i) => tone('sine', f, f, 0.6, 0.13 * v, i * 0.12)),
  tick: v => tone('square', 1500, 1500, 0.025, 0.05 * v),
  bonus: v => [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, 0.18, 0.15 * v, i * 0.06)),
  grab: v => { noise(0.12, 0.5 * v, 'bandpass', 1500, 3000); tone('square', 300, 600, 0.1, 0.12 * v); },
  // One quiet sound as a line begins: a soft tap for somebody who stands there, a short click for a voice on the radio.
  radio: v => { noise(0.022, 0.1 * v, 'bandpass', 1700, 1300); noise(0.05, 0.035 * v, 'bandpass', 1300, 900, 0.03); },
};

function sfx(name, vol = 1) {
  const ctx = AUDIO.ctx;
  if (!ctx || AUDIO.muted || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (now - (AUDIO.last[name] || 0) < 0.04) return; // avoid stacking the same sound
  AUDIO.last[name] = now;
  scoreBow(name);
  SFX[name] && SFX[name](vol);
}

// ---------- Music: the synth that stands in when the orchestra cannot play ----------
// A small step sequencer composes music on the fly. Each sector theme has a style (tempo, scale,
// chords, instruments, drums); boss fights and the kart get their own tracks. Tracks cross-fade.

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11], phrygianDom: [0, 1, 4, 5, 7, 8, 10],
  pentaMajor: [0, 2, 4, 7, 9], pentaMinor: [0, 3, 5, 7, 10],
};
// prog: chord roots in semitones, one per bar. drums: pattern name. density: how busy the melody is.
const MUSIC_STYLES = {
  calm: { bpm: 84, scale: 'pentaMajor', prog: [0, 9, 5, 7], lead: 'sine', bass: 'triangle', pad: 'triangle', drums: 'light', density: 0.3, octave: 1 },
  adventure: { bpm: 104, scale: 'dorian', prog: [0, 10, 5, 7], lead: 'square', bass: 'triangle', pad: 'sawtooth', drums: 'groove', density: 0.45, octave: 1 },
  industrial: { bpm: 114, scale: 'minor', prog: [0, 8, 3, 10], lead: 'sawtooth', bass: 'square', pad: 'sawtooth', drums: 'heavy', density: 0.3, octave: 0 },
  crystal: { bpm: 78, scale: 'lydian', prog: [0, 7, 9, 4], lead: 'sine', bass: 'sine', pad: 'triangle', drums: 'none', density: 0.45, octave: 2 },
  tribal: { bpm: 106, scale: 'pentaMinor', prog: [0, 5, 3, 7], lead: 'triangle', bass: 'triangle', pad: 'triangle', drums: 'toms', density: 0.4, octave: 1 },
  exotic: { bpm: 94, scale: 'phrygianDom', prog: [0, 1, 0, 10], lead: 'sawtooth', bass: 'triangle', pad: 'triangle', drums: 'groove', density: 0.42, octave: 1 },
  dark: { bpm: 70, scale: 'harmonic', prog: [0, 8, 5, 7], lead: 'sine', bass: 'sawtooth', pad: 'sawtooth', drums: 'sparse', density: 0.22, octave: 1 },
  epic: { bpm: 126, scale: 'harmonic', prog: [0, 8, 10, 7], lead: 'sawtooth', bass: 'sawtooth', pad: 'sawtooth', drums: 'heavy', density: 0.5, octave: 1 },
  boss: { bpm: 146, scale: 'minor', prog: [0, 1, 0, 10], lead: 'square', bass: 'sawtooth', pad: 'sawtooth', drums: 'heavy', density: 0.75, octave: 1, fastBass: true },
  kart: { bpm: 154, scale: 'major', prog: [0, 5, 7, 5], lead: 'square', bass: 'square', pad: 'triangle', drums: 'groove', density: 0.7, octave: 1, fastBass: true },
};
MUSIC_STYLES.title = { bpm: 62, scale: 'lydian', prog: [0, 7, 9, 5], lead: 'sine', bass: 'sine', pad: 'sawtooth', drums: 'none', density: 0.3, octave: 2, wide: true };
MUSIC_STYLES.raid = { bpm: 118, scale: 'minor', prog: [0, 0, 8, 10], lead: 'triangle', bass: 'sawtooth', pad: 'sawtooth', drums: 'toms', density: 0.2, octave: 1, fastBass: true };
const THEME_MUSIC = {
  outpost: 'calm', ruins: 'adventure', forest: 'adventure', scrap: 'industrial', den: 'industrial',
  snow: 'crystal', lab: 'crystal', ice: 'crystal', jungle: 'tribal', swamp: 'tribal', mushroom: 'tribal',
  desert: 'exotic', temple: 'exotic', graveyard: 'dark', hollow: 'dark', citadel: 'dark',
  volcano: 'epic', dragon: 'epic', voidgate: 'epic',
};
const PLANET_ROOT = { haven: 57, glacius: 55, verdant: 53, kesh: 54, nocturne: 50, pyra: 52 }; // MIDI notes
const DRUMS = {
  none: {}, light: { kick: [0, 8], hat: [4, 12] }, sparse: { kick: [0], hat: [10] },
  groove: { kick: [0, 6, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  heavy: { kick: [0, 3, 8, 10], snare: [4, 12], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  toms: { tom: [0, 3, 6, 10, 12], hat: [2, 6, 10, 14] },
};

const midiHz = n => 440 * Math.pow(2, (n - 69) / 12);

function musicVoice(type, freq, t, dur, vol, filterHz) {
  const ctx = AUDIO.ctx, tr = AUDIO.track;
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type;
  o.frequency.value = freq;
  f.type = 'lowpass';
  f.frequency.value = filterHz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(tr.out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function musicDrum(kind, t) {
  const ctx = AUDIO.ctx, out = AUDIO.track.out;
  const g = ctx.createGain();
  g.connect(out);
  if (kind === 'kick' || kind === 'tom') {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(kind === 'kick' ? 130 : 220, t);
    o.frequency.exponentialRampToValueAtTime(kind === 'kick' ? 45 : 90, t + 0.15);
    g.gain.setValueAtTime(kind === 'kick' ? 0.5 : 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g);
    o.start(t); o.stop(t + 0.25);
  } else {
    const src = ctx.createBufferSource();
    src.buffer = AUDIO.noise;
    const f = ctx.createBiquadFilter();
    f.type = kind === 'hat' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'hat' ? 7000 : 1800;
    const len = kind === 'hat' ? 0.04 : 0.15;
    g.gain.setValueAtTime(kind === 'hat' ? 0.08 : 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f).connect(g);
    src.start(t, Math.random() * 0.5); src.stop(t + len + 0.02);
  }
}

// Build a track: a style, a root note and a melody pattern fixed by a seed (so each sector keeps its tune).
function makeTrack(key) {
  const [styleId, rootKey, night] = key.split('|');
  const st = MUSIC_STYLES[styleId];
  const root = PLANET_ROOT[rootKey] || 57;
  const scale = SCALES[st.scale];
  const rnd = seededRandom([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  const melody = [];
  let idx = Math.floor(scale.length / 2);
  for (let i = 0; i < 64; i++) {
    const strong = i % 4 === 0;
    if (rnd() < st.density * (strong ? 1.4 : 0.8)) {
      idx = clamp(idx + Math.round((rnd() - 0.5) * 4), 0, scale.length * 2 - 1);
      melody.push(idx);
    } else melody.push(-1);
  }
  const slow = night === 'n' ? 0.85 : 1;
  return { key, st, root, scale, melody, bpm: st.bpm * slow, filter: night === 'n' ? 1400 : 2600, step: 0, nextTime: 0, out: null };
}

function scaleNote(tr, idx) {
  const n = tr.scale.length;
  return tr.root + Math.floor(idx / n) * 12 + tr.scale[idx % n];
}

function scheduleStep(tr, t) {
  const st = tr.st, step = tr.step % 16, bar = Math.floor(tr.step / 16) % 4;
  const chord = tr.root + st.prog[bar];
  const third = tr.scale.includes(4) ? 4 : 3;
  const sixteenth = 60 / tr.bpm / 4;
  if (step === 0) for (const iv of [0, third, 7]) musicVoice(st.pad, midiHz(chord + iv), t, sixteenth * 16, 0.05, tr.filter * 0.5);
  const bassSteps = st.fastBass ? [0, 2, 4, 6, 8, 10, 12, 14] : st.drums === 'none' || st.drums === 'light' ? [0, 8] : [0, 3, 8, 11];
  if (bassSteps.includes(step)) musicVoice(st.bass, midiHz(chord - 12), t, sixteenth * (st.fastBass ? 1.8 : 3), 0.16, 900);
  const m = tr.melody[tr.step % 64];
  if (m >= 0) musicVoice(st.lead, midiHz(scaleNote(tr, m) + 12 * st.octave - 12), t, sixteenth * 1.8, st.lead === 'square' || st.lead === 'sawtooth' ? 0.045 : 0.08, tr.filter);
  // A fight nearby brings the drums forward, whatever the tune.
  if (G.combatT > 0 && !G.title && st.drums !== 'heavy' && !G.kart) {
    if ([0, 3, 6, 10].includes(step)) musicDrum('tom', t);
    if (step % 8 === 0) musicDrum('kick', t);
    if (step % 2 === 0) musicDrum('hat', t);
  }
  if (st.wide && step === 0) for (const iv of [0, 7, 14]) musicVoice('triangle', midiHz(chord + iv) * 1.004, t, sixteenth * 17, 0.045, 900);
  const d = DRUMS[st.drums];
  for (const kind in d) if (d[kind].includes(step)) musicDrum(kind, t);
}

function musicTick() {
  const ctx = AUDIO.ctx, tr = AUDIO.track;
  if (!ctx || !tr || ctx.state !== 'running') return;
  if (tr.nextTime < ctx.currentTime) tr.nextTime = ctx.currentTime + 0.05;
  while (tr.nextTime < ctx.currentTime + 0.25) {
    scheduleStep(tr, tr.nextTime);
    tr.nextTime += 60 / tr.bpm / 4;
    tr.step++;
  }
}
setInterval(musicTick, 60);

function playTrack(key) {
  const ctx = AUDIO.ctx;
  if (!ctx) return;
  const old = AUDIO.track;
  if (old && old.key === key) return;
  const t = ctx.currentTime;
  if (old) {
    old.out.gain.cancelScheduledValues(t);
    old.out.gain.setValueAtTime(old.out.gain.value, t);
    old.out.gain.linearRampToValueAtTime(0, t + 1.5);
    setTimeout(() => old.out.disconnect(), 2500);
  }
  const tr = makeTrack(key);
  tr.out = ctx.createGain();
  tr.out.gain.setValueAtTime(0, t);
  tr.out.gain.linearRampToValueAtTime(1, t + 1.5);
  tr.out.connect(AUDIO.musicGain);
  tr.nextTime = t + 0.1;
  AUDIO.track = tr;
}

// Which track fits the moment: boss fight > kart > the theme of the sector you are in (calmer at night).
function wantedTrack() {
  if (G.title) return `title|${G.planet.id}|`;
  if (!G.running || !G.planet) return null;
  if (G.prologue) return G.prologue.state === 'cine' ? 'title|haven|n' : 'raid|haven|';
  const p = G.player;
  if (G.enemies.some(e => (e.storyBoss || e.warlord) && dist(e.x, e.y, p.x, p.y) < 900)) return `boss|${G.planet.id}|`;
  if (G.kart) return `kart|${G.planet.id}|`;
  const z = G.currentZone || G.zones[0];
  const night = isNight() && !G.planet.alwaysNight ? 'n' : '';
  return `${THEME_MUSIC[z.theme] || 'calm'}|${G.planet.id}|${night}|${z.theme}`;
}

let musicWant = null, musicWantT = 0;
function updateMusic(dt) {
  Voice.step(); stepHum(); // js/drive.js
  if (typeof leave11 === 'function') leave11(); // js/score11.js: also with the music off
  if (AUDIO.ctx) AUDIO.duck.frequency.setTargetAtTime(G.focusT > 0 || G.slowT > 0.1 || G.musicBox ? 420 : 18000, AUDIO.ctx.currentTime, 0.06);
  if (!AUDIO.ctx || !AUDIO.musicOn) return;
  if (SCORE.state === 'ready') { if (AUDIO.track) fadeTrack(); updateScore(dt); return; }
  if (G.hush || (SCORE.state !== 'failed' && performance.now() - (SCORE.since || performance.now()) < 15000)) return; // the orchestra is still finding its seats
  const want = wantedTrack();
  if (!want) return;
  if (want !== musicWant) { musicWant = want; musicWantT = 0; }
  musicWantT += dt;
  // Wait a moment before switching, so walking along a border doesn't flip the music back and forth.
  const urgent = want.startsWith('boss') || want.startsWith('kart');
  if (!AUDIO.track || (AUDIO.track.key !== want && musicWantT > (urgent ? 0.2 : 1.2))) playTrack(want);
}

function startMusic() { musicWant = null; }

function stopMusic() { stopScore(); fadeTrack(); }
function fadeTrack() {
  const tr = AUDIO.track;
  if (!tr || !AUDIO.ctx) return;
  const t = AUDIO.ctx.currentTime;
  tr.out.gain.cancelScheduledValues(t);
  tr.out.gain.setValueAtTime(tr.out.gain.value, t);
  tr.out.gain.linearRampToValueAtTime(0, t + 1);
  setTimeout(() => tr.out.disconnect(), 1500);
  AUDIO.track = null;
}

function toggleMusic() {
  AUDIO.musicOn = !AUDIO.musicOn;
  if (!AUDIO.musicOn) stopMusic();
  return AUDIO.musicOn;
}
