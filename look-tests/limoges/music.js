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
// in the story the setting lives on the pause page, from the first music on
function pauseButton() { const p = document.getElementById('paused'); if (p && !document.getElementById('musicbtn')) p.append(Music.button('position:static;font-size:15px')); }
const packs = {}, bytes = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
// Is unpacked before the first click already: a context that only counts is allowed to do that
const pack = name => packs[name] ||= fetch(HERE + 'music-' + name + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(async j => { const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 2, 48000), B = {}; await Promise.all(Object.entries(j.layers).map(async ([k, s]) => { B[k] = await new Promise((ok, no) => { const p = c.decodeAudioData(bytes(s), ok, no); p?.catch?.(no); }); })); return { ...j, layers: B }; }).catch(() => { delete packs[name]; return null; });
export class Track {
  /** snd: anything with .c, an AudioContext (it may come later). vol: how loud. on: layers that play from the beginning, all others wait silently, in time with them */
  constructor(snd, name, { vol = .5, on = null } = {}) { this.snd = snd; this.name = name; this.vol = vol; this.want = {}; this.first = on; this.near = 1; this.ducked = 1; this.run = 0; this.ready = pack(name); }
  // From this moment on the music runs. If the file comes a little late, it comes in at the right place, not at the beginning
  async start() {
    this.stop(.05); const c = this.snd.c; if (!c) return; const run = ++this.run, t0 = c.currentTime + .02, P = await (this.ready = pack(this.name)); if (!P || run !== this.run) return; this.bar = P.bar;
    const out = c.createGain(), room = c.createGain(), f = c.createBiquadFilter(), g = {}, src = []; this.pack = P; f.type = 'lowpass'; f.frequency.value = this.cut || 20000; f.Q.value = .5; out.gain.value = room.gain.value = 0; out.connect(f); room.connect(f); f.connect(c.destination); const [a, b] = P.loop, t = Math.max(t0, c.currentTime + .01); let at = t - t0; if (at > b) at = a + (at - a) % (b - a);
    for (const [k, buf] of Object.entries(P.layers)) { if (P.once?.includes(k)) continue; const own = P.loops?.[k], s = c.createBufferSource(), v = g[k] = c.createGain(); s.buffer = buf; s.loop = true; [s.loopStart, s.loopEnd] = own || P.loop; v.gain.value = this.level(k); s.connect(v).connect(own ? room : out); s.start(t, own ? own[0] : at); src.push(s); } this.on = { out, room, f, g, src, t0 }; pauseButton(); all.add(this); this.mix(.02);
  }
  level(k) { return k === 'voice' && mode !== 'on' ? 0 : (this.want[k] ?? (this.first && !this.first.includes(k) ? 0 : 1)) * (k === 'beat' && mode === 'on' ? .84 : 1); }  // the drums make a little room for the rapper
  // brings a layer in or takes it out, s: how many seconds that takes
  layer(k, v, s = .4) { this.want[k] = v; const g = this.on?.g[k]; if (g) g.gain.setTargetAtTime(this.level(k), this.snd.c.currentTime, s / 3); }
  mix(s = .2) { const o = this.on; if (!o) return; const n = this.snd.c.currentTime; const v = this.vol * this.near * this.ducked; o.out.gain.setTargetAtTime(mode === 'off' ? 0 : v, n, s); o.room.gain.setTargetAtTime(v, n, s); for (const k in o.g) o.g[k].gain.setTargetAtTime(this.level(k) * (k === 'voice' ? this.ducked ** 1.5 : 1), n, s); }
  // a single sound out of the file (P.once), with the crowd. The crowd isn't music: it stays when the music is off
  once(k, v = 1) { const o = this.on, b = o && this.pack.layers[k]; if (!b) return; const c = this.snd.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(o.room); s.start(); }
  // somebody speaks: the music goes down, and the rapper more than the drums. Can be called in every frame
  duck(v) { const d = v ? .34 : 1; if (d === this.ducked) return; this.ducked = d; this.mix(v ? .07 : .35); }
  // music in a room or in a street. near: 0..1, cut: how much of the bright sound comes through (Hz)
  far(near, cut) { if (Math.abs(near - this.near) < .01 && this.cut) return; this.near = near; this.cut = cut; const o = this.on; if (o) { o.f.frequency.setTargetAtTime(cut, this.snd.c.currentTime, .15); this.mix(.15); } }
  stop(s = .8) { this.run++; const o = this.on; if (!o) return; this.on = null; all.delete(this); const n = this.snd.c.currentTime; for (const q of [o.out, o.room]) { q.gain.cancelScheduledValues(n); q.gain.setTargetAtTime(0, n, s / 4); } for (const q of o.src) q.stop(n + s + .1); setTimeout(() => o.f.disconnect(), s * 1000 + 400); }
  // lost: a hand on the record
  sink(s = 1.3) { const o = this.on; if (!o) return; const n = this.snd.c.currentTime; for (const q of o.src) { q.playbackRate.setValueAtTime(1, n); q.playbackRate.linearRampToValueAtTime(.05, n + s); } this.stop(s); }
}
// Music lives as long as somebody calls its beat in every frame. When the place is gone (or the page is hidden), it stops by itself; when the beat comes back, so does the music
class Pulse { constructor(t) { this.t = t; this.miss = 0; } beat() { this.miss = 0; if (!this.t.on && !this.wait && this.t.snd.c) { this.wait = 1; this.t.start().finally(() => { setTimeout(() => { this.wait = 0; }, 3000); }); } this.id ||= setInterval(() => { if (this.t.snd.c?.state === 'running' && ++this.miss > 3) this.end(.6); }, 300); } end(s) { this.t.stop(s); clearInterval(this.id); this.id = 0; } }
// The same handles as Band in play16.js (on, last, vol, i, tick), so that a race can take one or the other. The last round has a layer of its own
export class Tape {
  constructor(snd, name, { vol = .5, last = 'last' } = {}) { this.t = new Track(snd, name, { vol }); this.p = new Pulse(this.t); this.lastName = last; this.t.want[last] = 0; this.v = 1; this.go = 0; }
  set on(v) { this.go = v; if (v) { this.p.wait = 0; this.t.stop(.05); this.p.beat(); } else this.p.end(1.6); }
  set last(v) { this.t.layer(this.lastName, v ? 1 : 0, .3); }
  set i(v) { } set race(v) { } get vol() { return this.v; } set vol(v) { this.v = v; this.t.duck(v < .75); }
  tick() { if (this.go) this.p.beat(); }
}
// Music out of a shop door: loud in front of it, dull and quiet further away. who: walks past
export function shop(W, snd, who, at, name, { vol = .5, reach = 9 } = {}) {
  const t = new Track(snd, name, { vol }), p = new Pulse(t); W.up.push(() => { p.beat(); const d = Math.hypot(who.x - at.x, who.z - at.z), k = 1 / (1 + (d / reach) ** 2); t.far(k, 700 + 9000 * k * k); t.duck(!!snd.vox); }); return t;
}
