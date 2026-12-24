// EARTH, the radio: one station, one tired presenter, on in every closed car. It says what a game would write on the screen: the mood as the weather, the wardens as
// traffic news, what you have just done as a small item nobody believes. Between items the one record that was on the turntable at twelve past four:
// Haven's own tune, slowly, on an accordion and a piano. The radio waits for anybody who speaks, and for a co-driver.
//   radioSay('mood'|'tut'|'church'|'tremor'|'done_<job>'|'dawn')   news; it comes when you next sit in a car, if that is soon enough

const RADIO = { t: 7, news: [], n: 0, out: null, song: 0, at: 0, bar: 0, wait: 0, said: {}, cars: ['city', 'cab', 'van', 'trike', 'bus', 'trolley'] };
const RADIO_ITEMS = ['E024', 'E025', 'E026', 'E034'];
function radioSay(what) {
  if (typeof EW === 'undefined' || !G.prog) return; const add = (id, keep = 240) => { if (RADIO.news.some(q => q.id === id)) return; RADIO.news.push({ id, till: G.time + keep }); if (RADIO.news.length > 3) RADIO.news.shift(); RADIO.t = Math.min(RADIO.t, 6); };
  if (what === 'mood') { const p = earthPiece(G.player.x / PX, G.player.y / PX), b = typeof moodBand === 'function' ? moodBand(p) : 0; add(['E027', 'E028', 'E029'][clamp(b, 0, 2)], 300); } else if (what === 'tut') add('E030', 120); else if (what === 'church') add('E031', 120); else if (what === 'tremor') add('E035', 150); else if (what === 'dawn') { RADIO.news = []; add('E036', 1e9); } else if (typeof what === 'string' && what.startsWith('done_')) add(RADIO.said.E033 ? 'E032' : 'E033', 600);
}
const radioOn = () => { const k = roadRide(); return !!k && RADIO.cars.includes(k.kind) && !k.hall && !G.cine && !G.dialogue; };
function stepRadio(dt) {
  if (typeof EW === 'undefined') return; if (!radioOn()) { RADIO.t = Math.max(RADIO.t, 5); RADIO.song = 0; return; } RADIO.song -= dt; if (remarksBusy()) { RADIO.t = Math.max(RADIO.t, 2.5); return; } RADIO.t -= dt; if (RADIO.t > 0) return;
  const g = JW.guide, turn = g && g.turns.find(t => !t.done && t.i > g.i); if (earthJob && (easyWay() < 2 && turn && (turn.i - g.i) * 2 < 110 || earthJob === 'e_plates' && JW.plates && JW.plates.rest > 0)) { RADIO.t = 3; return; } // whoever sits beside you comes first
  RADIO.news = RADIO.news.filter(q => q.till > G.time); let id = RADIO.news.length ? RADIO.news.shift().id : null; if (!id) { if (dawnK() > 0.5) { RADIO.t = 60; RADIO.song = 40; return; } const L = RADIO_ITEMS.filter(q => !(G.time - (RADIO.said[q] ?? -1e9) < 700)); id = L[RADIO.n++ % (L.length || 1)] || null; }
  if (id) { RADIO.said[id] = G.time; roadLine(id); } RADIO.t = id ? 70 + Math.random() * 40 : 50; if (id === 'E034' || !id || RADIO.n % 2) { RADIO.song = 46; RADIO.wait = 1.5; RADIO.bar = 0; RADIO.at = 0; }
}

// ---------- The record ----------
const RADIO_TUNE = (() => { const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, L = []; let t = 0; for (const w of 'D4:3 A4:1 G4:4 E4:1 F4:7 F4:3 C5:1 Bb4:4 G4:1 A4:7 A4:3 E5:1 D5:4 Bb4:1 C5:7 D5:3 A5:1 G5:4 E5:1 F5:7'.split(' ')) { const [n, l] = w.split(':'), m = S[n[0]] + (n[1] === 'b' ? -1 : 0) + 12 * (+n[n.length - 1] + 1); L.push([t, m, +l]); t += +l; } return { L, len: t }; })();
const RADIO_CHORDS = [[46, 53, 57, 62], [48, 52, 55, 60], [41, 53, 57, 60], [41, 53, 57, 60], [50, 53, 57, 62], [43, 50, 55, 58], [41, 53, 57, 60], [41, 48, 53, 57], [41, 53, 57, 60], [46, 50, 53, 58], [48, 52, 58, 60], [48, 52, 55, 60], [46, 50, 53, 58], [43, 50, 53, 58], [41, 53, 57, 60], [41, 48, 53, 57]];
function radioBus() { // a small loudspeaker in a dashboard
  if (RADIO.out) return RADIO.out; const c = AUDIO.ctx, a = c.createBiquadFilter(), b = c.createBiquadFilter(), m = c.createBiquadFilter(), g = c.createGain(); a.type = 'highpass'; a.frequency.value = 330; b.type = 'lowpass'; b.frequency.value = 3100; m.type = 'peaking'; m.frequency.value = 1400; m.gain.value = 5; g.gain.value = 0; a.connect(m).connect(b).connect(g).connect(NATURE.out || c.destination); return (RADIO.out = { in: a, g }); }
function radioNote(kind, midi, t, len, vol) {
  const c = AUDIO.ctx, B = radioBus(), f = 440 * Math.pow(2, (midi - 69) / 12), g = c.createGain(); g.connect(B.in); g.gain.setValueAtTime(0.0001, t);
  if (kind === 'reed') { g.gain.linearRampToValueAtTime(vol, t + 0.09); g.gain.setValueAtTime(vol, t + Math.max(0.1, len - 0.12)); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.06); for (const d of [-7, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(g); o.start(t); o.stop(t + len + 0.1); } }
  else { g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0002, t + 1.9); for (const [m, q] of [[1, 1], [2, 0.35], [3.01, 0.12]]) { const o = c.createOscillator(), h = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; h.gain.value = q; o.connect(h).connect(g); o.start(t); o.stop(t + 2); } }
}
function viewRadio() { // every frame; writes the record a bar ahead
  const c = AUDIO.ctx; if (!c || AUDIO.muted || c.state !== 'running') return; const on = radioOn() && !G.paused, play = on && RADIO.song > 0; if (!on && !RADIO.out) return; const B = radioBus(), vol = !play ? 0 : (remarksBusy() ? 0.25 : 0.8) * Math.min(1, RADIO.song / 4); B.g.gain.setTargetAtTime(vol, c.currentTime, on ? 0.35 : 0.06);
  if (on) hum('radio', { type: 'noise', gain: play ? 0.0045 : 0.0018, filter: 2300, q: 0.5 }); if (!play) { RADIO.at = 0; return; } if (typeof scoreHush === 'function' && !(RADIO.hush > G.time)) { RADIO.hush = G.time + 5; scoreHush(6); }
  const E = 60 / 58 / 2; if (!RADIO.at) RADIO.at = c.currentTime + 0.8; while (RADIO.at < c.currentTime + 0.6) { const b = RADIO.bar++ % 20, t0 = RADIO.at, s = b * 8; RADIO.at += 8 * E; const C = RADIO_CHORDS[b % 16]; radioNote('keys', C[0], t0, 1, 0.2); for (const k of [2, 4, 6]) radioNote('keys', C[1 + (k / 2 - 1) % 3], t0 + k * E, 1, 0.09); for (const m of C.slice(1)) radioNote('reed', m, t0, 7.6 * E, 0.016); if (b < 16) for (const [a, m, l] of RADIO_TUNE.L) { const u = a - s + 0; if (u >= 0 && u < 8) radioNote('reed', m + 0, t0 + u * E, l * E * 0.96, 0.06); } }
}
