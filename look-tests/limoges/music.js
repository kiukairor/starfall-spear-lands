// Music that was made before the game starts (tools/make/music.py -> data/music-<name>.json): layers that run together, and a loop without a seam. The page of the race in Tokyo uses this file too
const HERE = new URL('data/', import.meta.url).href, MODES = ['on', 'instrumental', 'off'], NAMES = { on: 'on', instrumental: 'no words', off: 'off' }, all = new Set();
let mode = 'on'; try { const m = localStorage.getItem('starfall-music'); if (MODES.includes(m)) mode = m; } catch { /* private window */ }
// one setting for the whole game: on, instrumental (nobody raps), off
export const Music = {
  get mode() { return mode; }, get label() { return 'Music: ' + NAMES[mode]; },
  set(m) { if (!MODES.includes(m)) return; mode = m; try { localStorage.setItem('starfall-music', m); } catch { /* private window */ } for (const t of all) t.mix(.15); },
  next() { Music.set(MODES[(MODES.indexOf(mode) + 1) % 3]); return Music.label; },
  // a small text button. at: its place, as css
  button(at) { const b = document.createElement('button'), show = () => { b.textContent = Music.label; }; b.id = 'musicbtn'; b.title = 'Music: on, without words, or off'; b.style.cssText = 'position:fixed;z-index:8;font-size:13px;font-weight:600;padding:10px;background:none;color:inherit;text-shadow:0 1px 6px #000;' + at; b.onclick = () => { Music.next(); show(); b.blur(); }; show(); return b; }
};
const packs = {}, bytes = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
// Is unpacked before the first click already: a context that only counts is allowed to do that
const pack = name => packs[name] ||= fetch(HERE + 'music-' + name + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(async j => { const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 2, 48000), B = {}; await Promise.all(Object.entries(j.layers).map(async ([k, s]) => { B[k] = await new Promise((ok, no) => { const p = c.decodeAudioData(bytes(s), ok, no); p?.catch?.(no); }); })); return { ...j, layers: B }; }).catch(() => { delete packs[name]; return null; });
export class Track {
  /** snd: anything with .c, an AudioContext (it may come later). vol: how loud. on: layers that play from the beginning, all others wait silently, in time with them */
  constructor(snd, name, { vol = .5, on = null } = {}) { this.snd = snd; this.name = name; this.vol = vol; this.want = {}; this.first = on; this.near = 1; this.ducked = 1; this.run = 0; this.ready = pack(name); }
  // From this moment on the music runs. If the file comes a little late, it comes in at the right place, not at the beginning
  async start() {
    this.stop(.05); const c = this.snd.c; if (!c) return; const run = ++this.run, t0 = c.currentTime + .02, P = await (this.ready = pack(this.name)); if (!P || run !== this.run) return; this.bar = P.bar;
    const out = c.createGain(), f = c.createBiquadFilter(), g = {}, src = []; f.type = 'lowpass'; f.frequency.value = this.cut || 20000; f.Q.value = .5; out.gain.value = 0; out.connect(f).connect(c.destination); const [a, b] = P.loop, t = Math.max(t0, c.currentTime + .01); let at = t - t0; if (at > b) at = a + (at - a) % (b - a);
    for (const [k, buf] of Object.entries(P.layers)) { if (P.once?.includes(k) || P.loops?.[k]) continue; const s = c.createBufferSource(), v = g[k] = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = a; s.loopEnd = b; v.gain.value = this.level(k); s.connect(v).connect(out); s.start(t, at); src.push(s); } this.on = { out, f, g, src, t0 }; all.add(this); this.mix(.02);
  }
  level(k) { return k === 'voice' && mode !== 'on' ? 0 : this.want[k] ?? (this.first && !this.first.includes(k) ? 0 : 1); }
  // brings a layer in or takes it out, s: how many seconds that takes
  layer(k, v, s = .4) { this.want[k] = v; const g = this.on?.g[k]; if (g) g.gain.setTargetAtTime(this.level(k), this.snd.c.currentTime, s / 3); }
  mix(s = .2) { const o = this.on; if (!o) return; const n = this.snd.c.currentTime; o.out.gain.setTargetAtTime(mode === 'off' ? 0 : this.vol * this.near * this.ducked, n, s); for (const k in o.g) o.g[k].gain.setTargetAtTime(this.level(k) * (k === 'voice' ? this.ducked ** 1.5 : 1), n, s); }
  // somebody speaks: the music goes down, and the rapper more than the drums. Can be called in every frame
  duck(v) { const d = v ? .34 : 1; if (d === this.ducked) return; this.ducked = d; this.mix(v ? .07 : .35); }
  // music in a room or in a street. near: 0..1, cut: how much of the bright sound comes through (Hz)
  far(near, cut) { this.near = near; this.cut = cut; const o = this.on; if (o) { o.f.frequency.setTargetAtTime(cut, this.snd.c.currentTime, .15); this.mix(.15); } }
  stop(s = .8) { this.run++; const o = this.on; if (!o) return; this.on = null; all.delete(this); const n = this.snd.c.currentTime; o.out.gain.cancelScheduledValues(n); o.out.gain.setTargetAtTime(0, n, s / 4); for (const q of o.src) q.stop(n + s + .1); setTimeout(() => o.out.disconnect(), s * 1000 + 400); }
  // lost: a hand on the record
  sink(s = 1.3) { const o = this.on; if (!o) return; const n = this.snd.c.currentTime; for (const q of o.src) { q.playbackRate.setValueAtTime(1, n); q.playbackRate.linearRampToValueAtTime(.05, n + s); } this.stop(s); }
}
// The same handles as Band in play16.js (on, last, vol, i, tick), so that a race can take one or the other. The last round has a layer of its own. When nobody calls tick any more, the place is gone, and so is the music
export class Tape {
  constructor(snd, name, { vol = .5, last = 'last' } = {}) { this.t = new Track(snd, name, { vol }); this.lastName = last; this.t.want[last] = 0; this.v = 1; this.beat = 0; }
  set on(v) { if (v) { this.beat = performance.now(); this.t.start(); this.id ||= setInterval(() => { if (this.t.snd.c?.state === 'running' && performance.now() - this.beat > 900) this.on = 0; }, 300); } else { this.t.stop(1.6); clearInterval(this.id); this.id = 0; } }
  set last(v) { this.t.layer(this.lastName, v ? 1 : 0, .3); }
  set i(v) { } set race(v) { } get vol() { return this.v; } set vol(v) { this.v = v; this.t.duck(v < .75); }
  tick() { this.beat = performance.now(); }
}
// Music out of a shop door: loud in front of it, dull and quiet further away. who: walks past. talks(): is somebody speaking?
export function shop(W, snd, who, at, name, { vol = .5, reach = 9 } = {}) {
  const t = new Track(snd, name, { vol }); let n = 0, beat = 0; const id = setInterval(() => { if (snd.c?.state === 'running' && beat && performance.now() - beat > 900) { t.stop(.6); clearInterval(id); } }, 300);
  W.up.push((_, dt) => { beat = performance.now(); if (!t.on) { if (snd.c && n <= 0) { n = 5; t.start(); } n -= dt; } const d = Math.hypot(who.x - at.x, who.z - at.z), k = 1 / (1 + (d / reach) ** 2); t.far(k, 700 + 9000 * k * k); t.duck(!!snd.vox); }); return t;
}
