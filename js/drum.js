// The drums of the Drum Elders (Verdant). They play a short rhythm, you play it back: A for the low skin, D for the high one.
//   drumStart({ at: { x, z, a }, fire: { x, z }, who: [creatures], drums: [low, high, yours], lens: [2, 3, 4], beat, done, wrong(k), once })
//   DrumRules                 the rules alone, no picture and no sound: tested in node
// The answer has its own clock: it starts with your first beat, so nobody has to come in at the right moment, only keep time.
// On Stargazer and Explorer only the right drum counts, not the moment: they wait for you.
// After a wrong answer they stop, wait, and begin again, slower. After two, your own drum shows the beats as well. It cannot be lost.

const DRUM = { on: false, who: [], R: null };
const DRUM_WINDOW = [0.35, 0.25, 0.18];
const DRUM_SETS = { // one letter for each half beat: l low, h high, - nothing
  1: ['l', 'h'], 2: ['l-h', 'l-l', 'h-l', 'lh'], 3: ['l-l-h', 'l-hh', 'l-h-l', 'll-h', 'h-h-l'], 4: ['l-l-hh', 'l-hh-l', 'll-h-h', 'l-h-l-h', 'l-lh-l'], 5: ['l-ll-hh', 'l-hh-ll', 'll-hh-l', 'l-h-lh-h', 'l-lh-lh'], 6: ['ll-hh-ll', 'l-lh-lhh', 'l-hh-lhl'], 7: ['ll-hh-l-hh', 'l-lh-ll-hh'],
};
function drumPattern(n, half, rnd = Math.random) { const L = DRUM_SETS[clamp(n, 1, 7)], s = L[Math.floor(rnd() * L.length)], out = []; [...s].forEach((c, i) => { if (c !== '-') out.push({ t: i * half, low: c === 'l' }); }); return out; }

// Phases: 'play' (they play), 'answer' (your turn), 'wait', 'right', 'over'. step(dt) and hit(low) return what happened.
class DrumRules {
  constructor(o) { Object.assign(this, { lens: o.lens, half: o.half || 0.42, win: o.win || 0.25, rnd: o.rnd || Math.random, round: 0, slow: 1, wrong: 0, phase: 'play', t: -0.8, i: 0, n: 0 }, {}); this.fixed = o.fixed; this.next(); }
  next() { this.pat = this.fixed ? this.fixed.map(b => ({ ...b })) : drumPattern(this.lens[this.round], this.half, this.rnd); this.again(-0.7); }
  again(t = -0.5) { this.phase = 'play'; this.t = t; this.i = 0; }
  step(dt) {
    this.t += dt; const P = this.pat, end = P[P.length - 1].t * this.slow;
    if (this.phase === 'play') { if (this.i < P.length && this.t >= P[this.i].t * this.slow) { const b = P[this.i++]; return { beat: b.low, i: this.i - 1 }; } if (this.t > end + 0.55) { this.phase = 'answer'; this.t = 0; this.n = 0; return { turn: true }; } return null; }
    if (this.phase === 'answer') { if (!this.n) { if (this.t > 9) { this.again(); return { replay: true }; } return null; } const want = (P[this.n].t - P[0].t) * this.slow; if (this.t > want + this.win + 0.35) return this.miss(); return null; }
    if (this.phase === 'wait' && this.t > 1.25) { this.again(-0.35); return { replay: true }; }
    if (this.phase === 'right' && this.t > 1.1) { this.round++; if (this.round >= (this.fixed ? 1 : this.lens.length)) { this.phase = 'over'; return { over: true }; } this.slow = Math.max(1, this.slow * 0.9); this.next(); return { replay: true }; }
    return null;
  }
  hit(low) {
    if (this.phase === 'play') return this.i === 0 ? null : { early: true }; if (this.phase !== 'answer') return null; const P = this.pat; if (!this.n) this.t = 0;
    const want = (P[this.n].t - P[0].t) * this.slow; if (P[this.n].low !== low || Math.abs(this.t - want) > this.win) return this.miss();
    if (++this.n >= P.length) { this.phase = 'right'; this.t = 0; return { good: true, all: true }; } return { good: true };
  }
  miss() { this.wrong++; this.slow = Math.min(1.75, this.slow * 1.18); this.phase = 'wait'; this.t = 0; return { wrong: this.wrong }; }
}

function drumSound(low, k = 1) { gfS(() => { if (low) { voice('sine', 128, 58, 0.42, 0.55 * k, 0, 0, 0.003); voice('triangle', 180, 90, 0.12, 0.2 * k, 0, 0, 0.002); hiss(0.05, 0.12 * k, 'lowpass', 900, 300, 0, 0, 0.8); } else { voice('sine', 330, 214, 0.2, 0.34 * k, 0, 0, 0.002); voice('triangle', 660, 430, 0.07, 0.16 * k, 0, 0, 0.002); hiss(0.04, 0.16 * k, 'bandpass', 2600, 1700, 0, 0, 1.4); } }); }

function drumStart(o) {
  if (DRUM.on) return; const p = G.player; Object.assign(DRUM, { on: true, who: o.who, o, t: 0, was: { l: true, h: true, s: true }, shake: 0, R: new DrumRules({ lens: o.lens, fixed: o.fixed, half: o.half, win: kindly() ? 99 : o.win || DRUM_WINDOW[greenLevel()] }), cam: null, tip: 0 });
  toggleSneak(false); p.x = o.at.x * PX; p.y = o.at.z * PX; p.angle = o.at.a; p.kbx = p.kby = 0; G.holdHero = drumHold; CV.cam = drumCamera; input.keys.delete(' '); drumBox(true); viewDrumBox(); lesson('drum', 'Listen first. Then play it back.', 6);
}
function drumStop(quiet) {
  if (!DRUM.on) { if (quiet) drumBox(false); return; } DRUM.on = false; if (G.holdHero === drumHold) G.holdHero = null; if (CV.cam === drumCamera) { CV.cam = null; R.cam.pos.copy(R.camera.position); R.cam.ready = false; R.cam.yaw = G.player.angle; } drumBox(false);
}
function drumHold() { const p = G.player; p.kbx = p.kby = 0; p.dashT = 0; p.bufAtk = 0; p.atkT = -1; AIM.fire = false; p.angle = lerpAngle(p.angle, DRUM.o.at.a, 0.2); }
function drumCamera(pos, look, dt) { // over your shoulder and a little from above: the fire, their heads, and your own drum at the bottom
  const a = DRUM.o.at, c = Math.cos(a.a), s = Math.sin(a.a), y = hillAt(a.x, a.z), k = DRUM.cam ? 1 - Math.pow(0.02, dt) : 0, X = a.x - c * 3.1 - s * 1.15, Z = a.z - s * 3.1 + c * 1.15, Y = y + 2.75, lx = a.x + c * 2.2, lz = a.z + s * 2.2;
  if (!DRUM.cam) { DRUM.cam = [R.cam.pos.x, R.cam.pos.y, R.cam.pos.z, lx, y + 1, lz]; } const C = DRUM.cam; [X, Y, Z, lx, y + 0.72, lz].forEach((v, i) => { C[i] += (v - C[i]) * k; }); pos.set(C[0], C[1], C[2]); look.set(C[3], C[4], C[5]); return 52;
}
function drumStep(dt) {
  const D = DRUM; if (!D.on) return; if (G.cine || G.dialogue || G.flight || G.planet.id !== 'verdant') { if (G.flight || G.planet.id !== 'verdant') drumStop(true); return; } D.t += dt; const o = D.o, R1 = D.R; if (R1.win < 9 && stepYields()) R1.win = 99; /* js/leads.js: also in the middle of the drumming */
  const press = { l: held('a', 'arrowleft'), h: held('d', 'arrowright'), s: held('s', 'arrowdown') }; if (press.s && !D.was.s && D.t > 0.8) { D.was = press; drumStop(); return; }
  for (const k of ['l', 'h']) if (press[k] && !D.was[k] && D.t > 0.3) drumHit(k === 'l'); D.was = press; if (!D.on) return;
  D.who.forEach((q, i) => { if (!lineHas(q) || o.all) { q.drum = R1.phase !== 'wait' && R1.phase !== 'right'; q.look = R1.phase === 'answer' ? greenHero() : null; q.sit = damp(q.sit, 0, 6, dt); if (o.fire) gfTurn(q, Math.atan2(o.fire.z - q.z, o.fire.x - q.x), dt); if (R1.phase === 'wait') { q.nodTo = -0.3; q.nodT = 0.1; } } });
  const e = R1.step(dt); if (e) drumEvent(e);
}
function drumEvent(e) {
  const D = DRUM, o = D.o, R1 = D.R; if (e.beat !== undefined) { drumSound(e.beat, 0.95); drumLight(e.beat ? 0 : 1); if (R1.wrong >= 2 || kindly()) D.lit = [e.beat, 0.24]; D.who.forEach((q, i) => { if (i % 2 === 0 || o.all) q.beat = 0.13; q.nodTo = e.beat ? 0.95 : -0.65; q.nodT = 0.2; q.sit = 0; }); if (o.onBeat) o.onBeat(e.beat); }
  if (e.turn) { D.ask = 1; for (const q of D.who) q.nodTo = 0; }
  if (e.good) { D.who.forEach(q => { q.nodTo = D.lastLow ? 0.7 : -0.5; q.nodT = 0.16; }); if (e.all) { for (const [i, q] of D.who.entries()) { q.nodTo = 0.9; q.nodT = 0.7; } gfVoice(D.who[1], 'glad'); burst(o.fire.x * PX, o.fire.z * PX, '#ff9a40', 16, 1.2); stormBolt(0.3 + 0.2 * (R1.round || 0)); if (o.onRight) o.onRight(); } }
  if (e.wrong) { gfVoice(D.who[1], 'sigh'); if (o.wrong) o.wrong(e.wrong); D.ask = 0; }
  if (e.replay) D.ask = 0; if (e.over) { const f = o.done; drumStop(); if (f) f(); }
}
function drumHit(low) { const D = DRUM; if (!D.on) return; D.lastLow = low; D.pop = [low, 0.2]; drumSound(low, 0.8); drumLight(2); R.heroShrug = 0.7; D.hand = [low, 0.18]; const e = D.R.hit(low); if (e && !e.early) drumEvent(e); }
function drumLight(i) { const d = DRUM.o.drums[i]; if (d) d.userData.skin.userData.lit = 1; }

// Your own drum on the screen: two skins, a letter on each. They light up when it is your turn, and under your hands.
function drumBox(on) { let el = $('drum'); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'drum'; $('hud').appendChild(el); } el.classList.toggle('hidden', !on); if (on) { el.innerHTML = `<i class="low"><kbd>${K('a')}</kbd></i><i class="high"><kbd>${K('d')}</kbd></i>`; el._k = ''; } }
function viewDrumBox() { const D = DRUM, el = $('drum'); if (!el || !D.on) return; const h = k => D.pop && D.pop[1] > 0 && D.pop[0] === k || D.lit && D.lit[1] > 0 && D.lit[0] === k, key = `${D.R.phase === 'answer' ? 'mine ' : ''}${h(true) ? 'l ' : ''}${h(false) ? 'h ' : ''}${D.R.phase === 'wait' ? 'no' : D.R.phase === 'right' ? 'yes' : ''}`; if (el._k !== key) { el._k = key; el.className = key; } }
function viewDrum(dt) { const D = DRUM; if (!D.on) return; if (D.pop) D.pop[1] -= dt; if (D.lit) D.lit[1] -= dt; viewDrumBox(); }
// The hero's two hands over the drum; the one that hits goes down. Called after the body has taken its pose.
function drumArms(m) {
  const D = DRUM, a = D.o && D.o.at; if (!a) return; m.updateMatrixWorld(true); if (D.hand) D.hand[1] -= R.dt || 0; const c = Math.cos(a.a), s = Math.sin(a.a); for (const i of [0, 1]) { const mine = D.hand && D.hand[1] > 0 && D.hand[0] === (i === 1), g = i ? -0.13 : 0.13; aimArm(m, i, new THREE.Vector3(a.x + c * 0.62 - s * g, 0.62 + (mine ? 0 : 0.2 + Math.sin(D.t * 2.4 + i) * 0.015), a.z + s * 0.62 + c * g), 1); }
}
