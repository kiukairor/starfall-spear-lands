// The characters speak. Every line was recorded once (tools/voices/, assets/voices*.js) and is found by who says it and a short
// hash of its English text with {name} left in, so a line can move about freely and a changed text simply falls silent until it
// is recorded again. The doors: the conversation window (js/ui.js), the radio in flight (js/space.js), and remarks in passing (js/anomaly.js).
//   Voice.line(lines, i)    a line of a conversation begins; the next one is made ready
//   Voice.radio(F, line)    a line on the radio begins; returns how long it lasts, 0 if nobody recorded it
//   Voice.aside(who, text)  a remark shown as a notice (js/anomaly.js), if nobody else is speaking
//   Voice.who, Voice.level()  who is speaking right now (or null), and how loud, 0..1: for faces with a mouth that moves
//   Voice.step()            every frame: a voice never outlives the scene it belongs to
//   Voice.tell(who, text)   the same remark, written and spoken
// A line nobody hears (no recording, or voices off) is quiet text, and stays long enough for a slow reader: Voice.slow(text) seconds.

const VOICE_KEY = 'starfall.voices', VOICE_STEPS = [1, 0.75, 0.5, 0];
function voiceId(who, text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return who + '_' + h.toString(36); }

const Voice = {
  who: null, volume: 1, now: null, bus: null, meter: null, ready: new Map(), packs: {}, missing: new Set(), said: 0, wave: new Float32Array(256),

  // ---------- Finding a recording ----------
  clip(who, text) { const I = window.VOICE_INDEX, id = voiceId(who, text), c = I && I.lines[id]; if (!c && who !== 'hero' && /[a-z]/i.test(text)) this.missing.add(id + '  ' + text); return c ? { id: c[0], pack: I.packs[c[1]], secs: c[2] } : null; },
  // A pack is a script like every other asset, so that the game also runs from a folder on disk. It is asked for when its place comes near.
  pack(name) {
    const P = this.packs[name] || (this.packs[name] = { state: 'idle', wait: [] });
    if (P.state === 'idle') { P.state = 'loading'; const s = document.createElement('script'), done = ok => { P.state = ok ? 'here' : 'none'; for (const f of P.wait.splice(0)) f(); }; s.src = `assets/voices-${name}.js`; s.async = true; s.onload = () => done(!!(window.VOICE_DATA && VOICE_DATA[name])); s.onerror = () => done(false); document.head.appendChild(s); }
    return P;
  },
  // Decoded sound is large, so only the last few lines are kept.
  sound(clip) {
    let S = this.ready.get(clip.id); if (S) { this.ready.delete(clip.id); this.ready.set(clip.id, S); return S; }
    S = { buf: null, wait: [], bad: false }; this.ready.set(clip.id, S); while (this.ready.size > 6) this.ready.delete(this.ready.keys().next().value);
    const P = this.pack(clip.pack), end = b => { S.buf = b; S.bad = !b; for (const f of S.wait.splice(0)) f(b); }, open = () => {
      const raw = P.state === 'here' && VOICE_DATA[clip.pack][clip.id], ctx = AUDIO.ctx; if (!raw || !ctx) { this.ready.delete(clip.id); end(null); return; }
      const s = atob(raw), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      ctx.decodeAudioData(a.buffer, end, () => end(null));
    };
    if (P.state === 'loading') P.wait.push(open); else open();
    return S;
  },

  // ---------- The way a voice sounds ----------
  // near: somebody in front of you, with a little of the open air. ship: ARIA, close by and very slightly doubled. air: over the radio.
  wires() {
    if (this.bus) return this.bus; const c = AUDIO.ctx, gain = v => { const g = c.createGain(); g.gain.value = v; return g; }, tone = (type, f, q, db) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (db) b.gain.value = db; return b; };
    const out = this.out = gain(this.volume), near = gain(1), ship = gain(0.88), air = gain(0.92), room = gain(0.5); // equally loud in the end, and no way ever clips
    this.meter = c.createAnalyser(); this.meter.fftSize = 256; out.connect(this.meter); out.connect(AUDIO.master);
    near.connect(out); near.connect(room).connect(AUDIO.rev); // the same outdoor echo the footsteps and blows have
    const thin = tone('highpass', 170), shine = tone('peaking', 2700, 0.8, 2.5); ship.connect(thin).connect(shine).connect(out);
    if (c.createStereoPanner) for (const [ms, side] of [[0.013, -0.8], [0.021, 0.8]]) { const d = c.createDelay(0.1), p = c.createStereoPanner(), g = gain(0.16); d.delayTime.value = ms; p.pan.value = side; shine.connect(d).connect(g).connect(p).connect(out); }
    const lo = tone('highpass', 360, 0.8), hi = tone('lowpass', 3300, 0.9), mid = tone('peaking', 1700, 0.9, 5), bite = c.createWaveShaper(), curve = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 3.2) / 2.1; } bite.curve = curve;
    air.connect(lo).connect(mid).connect(bite).connect(hi).connect(out);
    return (this.bus = { near, ship, air });
  },
  way(who, text) {
    if (who === 'aria') return 'ship';
    if (who === 'tock') return 'near'; // he stands beside the road
    if (G.flight && !G.flight.inside || who === 'radio' || who === 'bus') return 'air'; // in the places of their own on Earth one stands beside people; Radio Night and the voice of the stops come out of a small loudspeaker
    if (who === 'voss') return G.planet && (G.planet.id === 'pyra' || G.planet.id === 'earth') ? 'near' : 'air'; // he stands in front of you at the Gate, and sits on a bench on Earth
    if (who === 'magpie') return /^\.\.\.ple|sent me a picture|^He walked/.test(text) || G.planet && G.planet.id === 'pyra' && seraLost() ? 'air' : 'near';
    return 'near';
  },

  // ---------- Speaking ----------
  slow(text) { return 2 + text.length * 0.085; },
  heard(who, text) { return this.volume > 0 && !!AUDIO.ctx && AUDIO.ctx.state === 'running' && !AUDIO.muted && !!this.clip(who, text); },
  start(who, text, holds, wait = 0.6) {
    this.stop(); const ctx = AUDIO.ctx, clip = this.volume > 0 && ctx && ctx.state === 'running' && !AUDIO.muted ? this.clip(who, text) : null; if (!clip) return 0;
    const N = this.now = { who, clip, holds, src: null, gain: null, t0: performance.now(), on: false, asked: ctx.currentTime }, S = this.sound(clip), go = buf => {
      if (this.now !== N) return; if (!buf || ctx.currentTime - N.asked > wait) { this.now = null; return; } // too late: a voice that starts in the middle of the reading is worse than none (in a conversation, which waits for you, it may take a little longer)
      const W = this.wires(), way = this.way(who, text), s = N.src = ctx.createBufferSource(), g = N.gain = ctx.createGain(); s.buffer = buf; s.connect(g).connect(W[way]);
      if (way === 'air' && who !== 'radio' && who !== 'bus') sfx('radio', 0.9); s.onended = () => { if (this.now === N) this.hush(way === 'air'); }; s.start(ctx.currentTime + (way === 'air' ? 0.05 : 0.01)); N.on = true; this.who = who; this.said++;
    };
    if (S.buf) go(S.buf); else if (S.bad) go(null); else S.wait.push(go);
    return clip.secs;
  },
  hush(click) { if (click && G.flight) noise(0.04, 0.03, 'bandpass', 1500, 1100); this.now = null; this.who = null; },
  stop() {
    const N = this.now; this.now = null; this.who = null; if (!N || !N.src) return;
    const t = AUDIO.ctx.currentTime; N.src.onended = null; try { N.gain.gain.setValueAtTime(N.gain.gain.value, t); N.gain.gain.linearRampToValueAtTime(0, t + 0.05); N.src.stop(t + 0.06); } catch (e) { /* it was over */ }
  },
  line(lines, i) {
    const [who, text] = lines[i], d = G.dialogue, ok = who !== 'hero' && this.start(who, text, () => G.dialogue === d && d.i === i, 1.8);
    if (!ok) this.stop(); this.next(lines[i + 1]); return !!ok;
  },
  radio(F, l) { const secs = this.start(l[0], l[1], () => G.flight === F && F.talk.line === l, F.last ? 0.25 : 0.6); this.next(F.talk.queue.find(q => CHARACTERS[q[0]])); return secs; },
  // A remark in passing, shown as a notice: only when nobody else is speaking.
  aside(who, text) { if (!CHARACTERS[who] || this.now || G.dialogue || G.flight || G.cine) return; const id = G.planet.id; this.start(who, text, () => !G.dialogue && !G.flight && !G.cine && !G.modal && !G.warping && G.planet.id === id, 1.5); },
  tell(who, text) { const c = CHARACTERS[who]; toast(fillName(c ? `${c.name}: ${text}` : text), c ? c.color : '#fff', Math.max(c ? 6500 : 5500, this.heard(who, text) ? 0 : this.slow(text) * 1000), !c); this.aside(who, text); },
  next(l) { if (!l || l[0] === 'hero' || !(this.volume > 0) || !AUDIO.ctx) return; const c = this.clip(l[0], l[1]); if (c) this.sound(c); },
  level() {
    if (!this.who || !this.meter || AUDIO.muted || AUDIO.ctx.state !== 'running') return 0;
    this.meter.getFloatTimeDomainData(this.wave); let s = 0; for (const v of this.wave) s += v * v; return Math.min(1, Math.sqrt(s / this.wave.length) * 4.5 / Math.max(0.25, this.volume));
  },
  step() {
    const N = this.now; if (N && (!G.running || G.paused || !N.holds())) this.stop();
    else if (N) { const t = performance.now(); N.age = (N.age || 0) + Math.min(250, t - (N.seen || t)); N.seen = t; if (N.age > (N.src && N.src.buffer ? N.src.buffer.duration * 1000 + 6000 : 15000)) this.stop(); } // a browser that stops the sound in the middle of a sentence never says that it ended, and nobody may wait for that (only time in which pictures are drawn counts: whoever looks at another tab hears the rest later)
    if (AUDIO.sfxGain) { const v = this.who && G.flight ? 0.32 : 0.5; if (v !== this.sfx) { this.sfx = v; AUDIO.sfxGain.gain.setTargetAtTime(v, AUDIO.ctx.currentTime, 0.12); } } // guns and engines step back a little while the radio speaks; the music does it in js/score.js
    if (!G.running || !AUDIO.ctx || !window.VOICE_INDEX || G.warping && !G.flight) return;
    // Packs, one after the other and never while something is being built: the world you are on, then the road out.
    if (this.asked === G.planet.id && this.askedFor === !!G.flight || (this.hold = (this.hold || 0) + 1) < 40) return; this.hold = 0; this.asked = G.planet.id; this.askedFor = !!G.flight;
    for (const p of G.flight ? ['space', G.flight.to && G.flight.to.id, RATTLE && G.flight.to && G.flight.to.id === 'nocturne' && 'rattle'] : [G.planet.id, 'everywhere']) if (p && VOICE_INDEX.packs.includes(p)) this.pack(p); if (!G.flight && VOICE_INDEX.packs.includes('space')) setTimeout(() => this.pack('space'), 5000);
  },

  // ---------- The pause menu ----------
  label() { return `Voices: ${this.volume ? Math.round(this.volume * 100) + '%' : 'off'}`; },
  turn() { const i = VOICE_STEPS.indexOf(this.volume); this.volume = VOICE_STEPS[(i + 1) % VOICE_STEPS.length]; localStorage.setItem(VOICE_KEY, this.volume); if (this.out) this.out.gain.setTargetAtTime(this.volume, AUDIO.ctx.currentTime, 0.04); return this.label(); },
};
{ const v = localStorage.getItem(VOICE_KEY); if (v !== null && VOICE_STEPS.includes(+v)) Voice.volume = +v; }
