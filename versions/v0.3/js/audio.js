// Sound: every effect and the ambient music are synthesised with the Web Audio API (no files).
// Browsers only allow audio after the first click or key press, so the context starts lazily.

const AUDIO = { ctx: null, master: null, sfxGain: null, musicGain: null, muted: false, last: {}, music: null, noise: null };

function audioCtx() {
  if (AUDIO.ctx) return AUDIO.ctx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  AUDIO.ctx = ctx;
  AUDIO.master = ctx.createGain();
  AUDIO.master.gain.value = AUDIO.muted ? 0 : 0.8;
  AUDIO.master.connect(ctx.destination);
  AUDIO.sfxGain = ctx.createGain();
  AUDIO.sfxGain.gain.value = 0.5;
  AUDIO.sfxGain.connect(AUDIO.master);
  AUDIO.musicGain = ctx.createGain();
  AUDIO.musicGain.gain.value = 0.18;
  AUDIO.musicGain.connect(AUDIO.master);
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
  if (ctx && ctx.state === 'suspended') ctx.resume();
  if (fresh && ctx && G.running) startMusic();
}));

function toggleMute() {
  AUDIO.muted = !AUDIO.muted;
  if (AUDIO.master) AUDIO.master.gain.value = AUDIO.muted ? 0 : 0.8;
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

const SFX = {
  swing: v => noise(0.16, 0.5 * v, 'bandpass', 1800, 500),
  heavy: v => { noise(0.3, 0.5 * v, 'bandpass', 900, 200); tone('sine', 160, 60, 0.3, 0.3 * v); },
  hit: v => { noise(0.08, 0.6 * v, 'lowpass', 2500, 400); tone('square', 220, 90, 0.07, 0.12 * v); },
  crit: v => { noise(0.12, 0.7 * v, 'lowpass', 4000, 500); tone('square', 520, 140, 0.12, 0.18 * v); },
  kill: v => { tone('triangle', 300, 80, 0.25, 0.3 * v); noise(0.2, 0.3 * v, 'lowpass', 1500, 200); },
  laser: v => tone('sawtooth', 1400, 280, 0.12, 0.16 * v),
  elaser: v => tone('square', 700, 200, 0.14, 0.08 * v),
  rail: v => { tone('sawtooth', 2400, 80, 0.4, 0.22 * v); noise(0.3, 0.3 * v, 'highpass', 3000, 800); },
  shotgun: v => { noise(0.22, 0.8 * v, 'lowpass', 3000, 300); tone('square', 150, 50, 0.15, 0.2 * v); },
  launch: v => { tone('sine', 300, 900, 0.2, 0.2 * v); noise(0.2, 0.3 * v, 'bandpass', 800, 1800); },
  boom: v => { noise(0.7, 0.9 * v, 'lowpass', 1200, 60); tone('sine', 90, 30, 0.6, 0.5 * v); },
  hurt: v => { tone('square', 180, 70, 0.2, 0.22 * v); noise(0.1, 0.3 * v, 'lowpass', 1200, 300); },
  dash: v => noise(0.22, 0.4 * v, 'highpass', 600, 3000),
  coin: v => { tone('square', 1320, 1320, 0.05, 0.06 * v); tone('square', 1760, 1760, 0.09, 0.06 * v, 0.05); },
  pickup: v => { tone('triangle', 660, 660, 0.08, 0.2 * v); tone('triangle', 990, 990, 0.14, 0.2 * v, 0.08); },
  ui: v => tone('sine', 880, 1200, 0.06, 0.12 * v),
  quest: v => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.16 * v, i * 0.09)),
  charge: v => tone('sawtooth', 200, 900, 0.5, 0.1 * v),
  boss: v => { tone('sawtooth', 110, 55, 1.2, 0.3 * v); tone('sawtooth', 165, 82, 1.2, 0.2 * v); },
  warp: v => { tone('sawtooth', 80, 1600, 1.4, 0.2 * v); noise(1.4, 0.3 * v, 'bandpass', 300, 4000); },
  death: v => [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.35, 0.2 * v, i * 0.18)),
  talk: v => tone('sine', 600 + Math.random() * 300, 500, 0.04, 0.05 * v),
};

function sfx(name, vol = 1) {
  const ctx = AUDIO.ctx;
  if (!ctx || AUDIO.muted || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (now - (AUDIO.last[name] || 0) < 0.04) return; // avoid stacking the same sound
  AUDIO.last[name] = now;
  SFX[name] && SFX[name](vol);
}

// Ambient music: a slow drone chord per planet, with a gentle filter sweep.
const PLANET_CHORDS = {
  haven: [110, 164.8, 220, 277.2],
  glacius: [98, 146.8, 196, 293.7],
  verdant: [87.3, 130.8, 174.6, 261.6],
  kesh: [92.5, 138.6, 185, 233.1],
  nocturne: [73.4, 110, 146.8, 174.6],
  pyra: [65.4, 98, 130.8, 155.6],
};

function startMusic() {
  const ctx = AUDIO.ctx;
  if (!ctx) return;
  stopMusic();
  const chord = PLANET_CHORDS[G.planet ? G.planet.id : 'haven'];
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, ctx.currentTime);
  out.gain.linearRampToValueAtTime(1, ctx.currentTime + 3);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  filter.Q.value = 4;
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 450;
  lfo.connect(lfoGain).connect(filter.frequency);
  filter.connect(out).connect(AUDIO.musicGain);
  const oscs = [lfo];
  chord.forEach((f, i) => {
    for (const detune of [-6, 6]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i % 2 ? 'triangle' : 'sawtooth';
      o.frequency.value = f;
      o.detune.value = detune;
      g.gain.value = 0.12 / (i + 1);
      o.connect(g).connect(filter);
      oscs.push(o);
    }
  });
  oscs.forEach(o => o.start());
  AUDIO.music = { oscs, out };
}

function stopMusic() {
  const m = AUDIO.music;
  if (!m || !AUDIO.ctx) return;
  const t = AUDIO.ctx.currentTime;
  m.out.gain.cancelScheduledValues(t);
  m.out.gain.setValueAtTime(m.out.gain.value, t);
  m.out.gain.linearRampToValueAtTime(0, t + 1);
  m.oscs.forEach(o => o.stop(t + 1.1));
  AUDIO.music = null;
}
