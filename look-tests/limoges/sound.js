// All sound is made in code: air, drops, birds, voices far away, steps, the cup, steel.
import { steps, room, quiet } from './steps.js';
export class Sound {
  start() { if (this.c) { this.c.resume(); return; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), o = this.o = c.createGain(); o.gain.value = .6; o.connect(c.destination); const air = this.air = c.createGain(); air.connect(o); if (this.quiet) air.gain.value = .02; const b = this.n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const loop = (f, q, g, type = 'bandpass') => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const k = c.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(k).connect(a).connect(air); s.start(); return a; }; loop(320, .3, .030, 'lowpass'); loop(2600, .4, .0035); const talk = loop(520, 1.1, .010), talk2 = loop(980, 1.6, .005); this.mur = () => { const t = c.currentTime; talk.gain.setTargetAtTime(.004 + Math.random() * .013, t, .12); talk2.gain.setTargetAtTime(.002 + Math.random() * .006, t, .08); }; this.place(this.echo); this.next = 0; this.tm = setInterval(() => this.beat(), 160); }
  noiseHit(f, q, g, t, type = 'bandpass', pan = 0) { const c = this.c, s = c.createBufferSource(); s.buffer = this.n; const k = c.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; const a = c.createGain(), n = c.currentTime, p = c.createStereoPanner(); p.pan.value = pan; a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(k).connect(a).connect(p).connect(this.o); s.start(n, Math.random()); s.stop(n + t + .02); }
  tone(f0, f1, g, t, pan = 0, dl = 0) { const c = this.c, s = c.createOscillator(), a = c.createGain(), n = c.currentTime + dl, p = c.createStereoPanner(); p.pan.value = pan; s.frequency.setValueAtTime(f0, n); s.frequency.exponentialRampToValueAtTime(f1, n + t); a.gain.setValueAtTime(.0001, n); a.gain.exponentialRampToValueAtTime(g, n + t * .15); a.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(a).connect(p).connect(this.o); s.start(n); s.stop(n + t + .02); }
  beat() { if (this.c.state !== 'running' || document.hidden || this.quiet) return; this.mur(); if (Math.random() < .30) this.tone(1100 + Math.random() * 1300, 700 + Math.random() * 300, .012, .05, Math.random() * 1.6 - .8); if (Math.random() < .035) { const p = Math.random() * 1.6 - .8, f = 3200 + Math.random() * 1500; for (let i = 0, n = 2 + Math.random() * 5; i < n; i++) this.tone(f * (1 + Math.random() * .25), f * (.8 + Math.random() * .4), .010, .07, p, i * .11); } }
  // one step of a soft shoe. run 0..1, floor: stone, marble, wood, gravel, earth
  step(run = 0, floor = 'stone') { const c = this.c; if (!c) return; const L = (this.shoes ||= {})[floor] ||= steps(c, floor); let i = Math.random() * L.length | 0; if (i === this.lastS) i = (i + 1) % L.length; this.lastS = i; this.foot = !this.foot; const s = c.createBufferSource(), g = c.createGain(), k = c.createBiquadFilter(), p = c.createStereoPanner(); s.buffer = L[i]; s.playbackRate.value = (.94 + Math.random() * .12) * (1 + run * .06); g.gain.value = quiet(floor) * (.30 + .24 * run) * (.82 + Math.random() * .30) * (this.foot ? 1 : .92); k.type = 'lowpass'; k.frequency.value = 3200 + 2600 * run + Math.random() * 500; p.pan.value = this.foot ? .07 : -.07; s.connect(k).connect(g).connect(p); p.connect(this.o); if (this.wet) p.connect(this.wet); s.start(); }
  // the echo of a place: 0 open field, 1 a big stone room
  place(e = .2) { this.echo = e; const c = this.c; if (!c) return; if (this.wet) { this.wet.disconnect(); this.conv.disconnect(); } this.wet = c.createGain(); this.wet.gain.value = .10 + .55 * e; this.conv = c.createConvolver(); this.conv.buffer = room(c, e); this.wet.connect(this.conv).connect(this.o); }
  bell() { if (!this.c) return; for (const [m, g, t] of [[1, .05, 5], [2.01, .03, 3.4], [2.41, .024, 2.4], [3.02, .014, 1.6], [4.5, .008, .9]]) this.tone(208 * m, 207.4 * m, g, t, .3); }
  // the museum: a clock, the cup, the silence, a voice in the headphones, the door
  tock() { if (this.c) this.hit(1900, 5, .05, .04); }
  ring() { if (!this.c) return; for (const [f, g, t] of [[1318, .10, 5], [2637, .05, 4], [3951, .028, 3], [5930, .014, 2], [329, .05, 6]]) this.tone(f, f * .998, g, t); }
  hush() { if (!this.c) return; this.quiet = 1; this.air.gain.setTargetAtTime(.02, this.c.currentTime, .5); }
  wake() { this.quiet = 0; if (this.c) this.air.gain.setTargetAtTime(1, this.c.currentTime, .3); }
  voice() { if (!this.c) return; this.tone(880, 1320, .022, .14); this.tone(1320, 1760, .016, .18, 0, .10); }
  right(n) { if (!this.c) return; const f = 523 * [1, 1.125, 1.25, 1.5, 2][n - 1]; this.tone(f, f, .09, 1.6); this.tone(f * 2, f * 2, .04, 1.2, 0, .06); this.tone(f * 3, f * 3, .018, .9, 0, .1); }
  wrong() { if (!this.c) return; this.tone(196, 185, .07, .35); }
  fall() { if (!this.c) return; this.ring(); this.tone(420, 60, .10, 3.6); this.hit(300, .5, .20, 3.4, 'lowpass'); }
  // China: fire, river, the cup in your hands, steel
  swing(k = 1) { if (this.c) this.hit(700, .8, .10 * k, .16); }
  clash() { if (!this.c) return; this.hit(2600, 2, .16, .12); for (const f of [1870, 2790, 4130]) this.tone(f, f * .99, .05, .35); }
  parry() { if (!this.c) return; this.clash(); this.tone(3300, 3280, .09, .9); }
  hit(...a) { return typeof a[1] === 'number' ? this.noiseHit(...a) : this.c && (this.noiseHit(180, .7, a[0] ? .35 : .28, .20, 'lowpass'), this.noiseHit(900, .9, .12, .09)); }
  rattle(k) { if (this.c) { const f = 3100 + Math.random() * 500; this.tone(f, f * .995, .012 + .03 * k, .09); } }
  crash() { if (!this.c) return; for (let i = 0; i < 9; i++) { const f = 2100 + Math.random() * 3600; this.tone(f, f * .97, .05, .25, 0, i * .03); } }
  gasp() { if (this.c) this.noiseHit(1500, .7, .10, .30); }
  // wood on wood, gold that runs, a heavy gate, a city behind it
  knock(k = 1) { if (!this.c) return; const f = 620 + Math.random() * 160; this.tone(f, f * .96, .22 * k, .07); this.tone(f * 2.37, f * 2.3, .09 * k, .05); this.noiseHit(1700, 1.4, .13 * k, .03); }
  gold() { if (this.c) { const f = 1500 + Math.random() * 1400; this.tone(f, f * 1.01, .010, .30); } }
  gate() { if (!this.c) return; this.tone(74, 52, .16, 1.8); this.noiseHit(240, .8, .22, 1.6, 'lowpass'); for (let i = 0; i < 7; i++) this.tone(310 + Math.random() * 90, 260 + Math.random() * 80, .022, .22, 0, i * .19); }
  city() { if (!this.c) return; this.tone(392, 392, .05, 1.0, -.4, .9); this.tone(494, 494, .05, 1.0, -.4, .9); this.noiseHit(700, .5, .12, 4.5, 'lowpass'); }
  // ---- spoken lines: one small file for each, asked for early, played once
  async words() { this.idx ||= fetch('data/voice-index.json').then(r => r.json()).then(j => { this.by = j.by || {}; return j.dur; }).catch(() => ({})); return this.dur ||= await this.idx; }
  // all lines of a chapter, fetched while the player looks around
  chapter(name) { const P = this.packs ||= {}; return P[name] ||= this.words().then(() => this.by?.[name]?.length ? fetch('data/voice-' + name + '.json').then(r => r.json()) : {}).catch(() => { delete P[name]; return {}; }); }
  // the recording of one line, out of its chapter
  async get(k) { for (const c in this.by || {}) if (this.by[c].includes(k)) { const b = (await this.chapter(c))[k]; if (!b) return null; const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; } return null; }
  // says a line. Answers how long it takes, or 0 if nobody recorded it
  say(who, t, o = {}) { const k = id(who, t), d = this.dur?.[k] || 0; (this.said ||= []).push([who, t, d]); this.stopVoice(); if (!d || !this.c) return d; const c = this.c, me = this.vox = {}; const go = b => { if (this.vox !== me || !b) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), a = this.meter ||= (() => { const q = c.createAnalyser(); q.fftSize = 512; return q; })(); s.buffer = b; g.gain.value = who === 'ARIA' ? .92 : 1; p.pan.value = who === 'ARIA' ? 0 : o.pan || 0; s.connect(g).connect(p).connect(c.destination); s.connect(a); if (who !== 'ARIA' && this.wet) { const w = c.createGain(); w.gain.value = .22; p.connect(w); w.connect(this.wet); } me.s = s; me.g = g; if (!this.quiet) this.air.gain.setTargetAtTime(.45, c.currentTime, .15); s.onended = () => { if (this.vox === me) this.vox = null; if (!this.quiet) this.air.gain.setTargetAtTime(1, c.currentTime, .5); }; s.start(); }; this.get(k).then(b => b && c.decodeAudioData(b.slice(0))).then(go).catch(() => { }); return d; }
  stopVoice() { const v = this.vox; this.vox = null; if (v?.s) { v.g.gain.setTargetAtTime(0, this.c.currentTime, .025); try { v.s.stop(this.c.currentTime + .12); } catch { } } }
  // how loud the voice is now, 0..1, for the mouths. -1: nobody speaks
  level() { if (!this.vox?.s) return -1; const b = this.lv ||= new Float32Array(512); this.meter.getFloatTimeDomainData(b); let e = 0; for (const x of b) e += x * x; return Math.min(1, Math.sqrt(e / 512) * 3.1); }
}
// the number of a line, from who says it and the words. The same sum as in tools/make/voices.py
export const id = (who, t) => { let h = 2166136261; for (const c of who + '|' + t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };
