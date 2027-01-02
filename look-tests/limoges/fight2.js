// The new fights of the pilot. Everything here sleeps until fight2For(place) says yes: with the switch off, fight.js runs exactly as before.
// What changes: a hit sounds and looks like what it is (fist, wood, paper, steel; on a body or on a guard), hits have weight in time
// (a short stop by strength, slow motion only for a perfect guard and the last blow), the enemy's blow is heard when it begins,
// blows 2 and 3 of the chain do something, and the camera stands to the side, closer and lower, and moves with the blows.
// A child plays: no blood, nothing cruel. Dust from cloth, never sparks on a body.
// How to take it to another place: give its fights `place: 'name'` (see school.js, agents-ny.js) and put the name into PILOT of look2.js.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, noise, canvas, pic } from './kit.js';
import { P } from './fighter.js';
import { Skills } from './kase.js';
import { fight2For } from './look2.js';

// ---- the numbers to tune (seconds, metres)
export const FEEL = {
  stop: { block: .035, clean: .065, heavy: .110, perfect: .070 },   // how long the picture holds on a hit
  kick: { block: .012, clean: .030, heavy: .052 },                 // how far the camera is pushed along the blow
  push: .028, pushT: .15,                                          // the camera goes 2.8% nearer for 150 ms on a hit
  third: { wind: .26, rec: .34, far: 1.35 },                       // the third blow of the chain: slower, heavier, pushes further
  flinch: [2.4, 4.4],                                              // blows 2 and 3 on somebody who is already hurt: a step back, no life
  missRec: .30,                                                    // a dodged enemy needs this much longer to come back (instead of slow motion)
  flick: .12,                                                      // he blocks while he prepares his own blow: a guard one can see
  cam: { near: .74, y: 1.42, side: [.50, .76], drift: .09 },       // 26% closer, 1.42 m high, 29 to 44 degrees to the side, a slow drift
  pain: .5,                                                        // the face shows pain for this long after a hit
  tired: { hands: .04, knees: .018, chin: .07, rec: .10, pant: .5 }, // tired = 1 - life / all lives: hands 4 cm lower, knees a little deeper, chin down; a tired enemy needs up to 10% longer to come back (with 30% somebody who only strikes beat Ren 8 times of 10, and Ren is there to teach the opposite); from half tired one hears the breath
  // part 2 (fight3.js). guard: the whole body waits: knees bent, hips over the back foot, a little forward, chin down, shoulders turned, the front foot further out; fists at the chin, elbows in; breath that one sees, more when tired; weight that goes from foot to foot
  guard: { hero: 1, heroK: [1, 1, 0, 1], knees: .060, back: .050, lean: .06, chin: .08, turn: .08, lead: .05, fistY: .135, fistIn: .78, elbow: [.30, -.95, -.05], breath: [.010, .030], sway: [.018, .007], T: [1.7, 2.3], Tbare: [1.0, 1.4] },
  step: { in: .13 },                                               // he steps in and out by this much while he waits and circles
  wait: { short: .35, push: .035, from: .6, full: 2.4 },            // his blows come in pairs: a short look, two blows, a long look. On average he waits as long as before. While nobody strikes, the camera comes 3.5% nearer
  knee: { on: 1, after: .5, T: .80, down: .24, up: .30, hy: .375, pitch: .92, hand: [.30, .045, .22] },   // a heavy hit in the middle of a fight: a knee and a hand on the floor, up again after T; the other one waits
  crowd: { far: 13, near: 2.7, back: 1.1, max: 2.4, turn: 2.2, n: 6 },   // people who watch: they look from this far, step back when a fighter is this near (never further than max from their place)
  ownEye: { newyork: 1 },                                          // places whose old fight camera steps aside by itself: the new one does that alone, and only asks the map for walls
};

// ---- sounds, all made by code. k: 0 light, 1 clean, 2 heavy. pan: -1 left .. 1 right
export function sounds(snd) {
  const live = () => snd.c && (snd.c.state === 'running' || snd.offline);
  const out = pan => { const c = snd.c, p = c.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); p.connect(snd.o); if (snd.wet) { const w = c.createGain(); w.gain.value = .3; p.connect(w); w.connect(snd.wet); } return p; };
  // a burst of noise through a filter: from f0 to f1, loud g, long t, starting after `at`
  const nz = (o, f0, f1, q, g, t, type = 'bandpass', at = 0, rise = .004) => { const c = snd.c, s = c.createBufferSource(), k = c.createBiquadFilter(), a = c.createGain(), n = c.currentTime + at; s.buffer = snd.n; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f0, n); if (f1 !== f0) k.frequency.exponentialRampToValueAtTime(f1, n + t); a.gain.setValueAtTime(.0001, n); a.gain.linearRampToValueAtTime(g, n + rise); a.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(k).connect(a).connect(o); s.start(n, Math.random() * 1.5); s.stop(n + t + .03); };
  const tn = (o, f0, f1, g, t, at = 0, type = 'sine') => { const c = snd.c, s = c.createOscillator(), a = c.createGain(), n = c.currentTime + at; s.type = type; s.frequency.setValueAtTime(f0, n); s.frequency.exponentialRampToValueAtTime(f1, n + t); a.gain.setValueAtTime(.0001, n); a.gain.linearRampToValueAtTime(g, n + .004); a.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(a).connect(o); s.start(n); s.stop(n + t + .03); };
  const var8 = () => 1 + (Math.random() - .5) * .16;   // pitch 8% up or down, so that two hits never sound the same
  // the low part of every hit on a body: a punch that falls from 190 to 62 Hz, and a dull body of noise under 430 Hz that small laptop speakers still play
  const thud = (o, k, v = 1) => { const p = var8() * [1.15, 1, .82][k]; tn(o, 190 * p, 62 * p, [.20, .30, .42][k] * v, [.08, .12, .18][k]); nz(o, 430 * p, 240 * p, .8, [.30, .46, .62][k] * v, [.06, .085, .12][k], 'lowpass'); };
  const S = {
    // a fist on a body: dull and low, with a short slap of cloth
    fist(k, pan) { const o = out(pan); thud(o, k); nz(o, 2100 * var8(), 1700, .8, [.05, .08, .10][k], .026); },
    // wood on a body with clothes: a dry low "tok", not the bright knock of wood on wood
    woodBody(k, pan) { const o = out(pan), p = var8(); thud(o, k, .7); tn(o, 330 * p, 190 * p, [.14, .20, .26][k], .06, 0, 'triangle'); nz(o, 1250 * p, 1000, 1.2, [.05, .07, .09][k], .016); },
    // a rolled newspaper on a body: a papery slap, almost no low part
    paper(k, pan) { const o = out(pan), p = var8(); nz(o, 1500 * p, 1100 * p, .7, [.22, .32, .42][k], .055); nz(o, 4200 * p, 3600, .9, [.06, .09, .12][k], .03, 'highpass'); tn(o, 230 * p, 130 * p, [.035, .05, .075][k], .06); },
    // a closed umbrella on a body: the thud, and the cloth of the umbrella
    umbrella(k, pan) { const o = out(pan), p = var8(); thud(o, k, .8); nz(o, 3200 * p, 2400, .8, [.05, .07, .09][k], .06); tn(o, 900 * p, 820 * p, .04, .02); },
    // stopped by forearms or by a hand: a slap, lighter and higher than a hit on the body
    slap(k, pan, paper) { const o = out(pan), p = var8(); nz(o, 1300 * p, 1000 * p, .8, [.16, .22, .28][k], .036); tn(o, 270 * p, 150 * p, [.12, .17, .22][k], .055); if (paper) nz(o, 4200 * p, 3600, .9, .06, .03, 'highpass'); },
    // two soft things meet (umbrella and newspaper): a dull tock
    tock(k, pan) { const o = out(pan), p = var8(); tn(o, 300 * p, 235 * p, [.12, .16, .2][k], .05, 0, 'triangle'); nz(o, 1500 * p, 1200, 1, .07, .025); },
    // the big hammer lands on a guard: the knock, and a low weight under it
    woodHeavy(pan) { const o = out(pan), p = var8(); snd.knock(1.1); tn(o, 160 * p, 55 * p, .36, .22); nz(o, 400, 220, .7, .42, .14, 'lowpass'); },
    // a perfect guard: the same small bright tick on every material, so the ear learns it
    tick(pan, g = 1) { const o = out(pan); tn(o, 1250, 1180, .11 * g, .09, 0, 'triangle'); tn(o, 2500, 2440, .028 * g, .13, .005); },
    // his blow begins: a breath in and a move of cloth. Heavy: long and deep. Next blow of a chain: short
    tell(heavy, cont, pan) { const o = out(pan), p = var8(); if (heavy) { nz(o, 520, 250, .7, .42, .44, 'lowpass', 0, .10); tn(o, 150 * p, 105 * p, .10, .38, 0, 'triangle'); nz(o, 900, 600, .7, .10, .30, 'bandpass', 0, .08); } else if (cont) nz(o, 720 * p, 1700 * p, .8, .22, .12, 'bandpass', 0, .03); else { nz(o, 520 * p, 1500 * p, .8, .28, .22, 'bandpass', 0, .06); nz(o, 2600, 3000, .9, .07, .10, 'bandpass', .02, .02); } },
    // his blow went past: the air
    miss(pan) { const o = out(pan); nz(o, 950, 380, .7, .18, .24, 'bandpass', 0, .03); },
    // the third blow of the chain: a longer, lower sweep than a normal swing
    sweep(pan) { const o = out(pan); nz(o, 520, 300, .8, .21, .26, 'bandpass', 0, .04); },
    // the one who strikes lets air out (no voice: it is only breath)
    pant(pan, v = 1) { const o = out(pan), p = var8(); nz(o, 1300 * p, 1800 * p, .6, .035 * v, .20, 'bandpass', 0, .08); nz(o, 900 * p, 560 * p, .6, .075 * v, .30, 'bandpass', .30, .05); },
    breath(k, pan) { const o = out(pan), p = var8(); nz(o, 1900 * p, 1300 * p, .7, [.035, .05, .07][k], [.07, .09, .13][k], 'bandpass', 0, .012); },
  };
  for (const n in S) { const f = S[n]; S[n] = (...a) => { if (live()) try { f(...a); } catch (e) { console.warn('fight2 sound', n, e); } }; }
  return S;
}

// ---- a small puff of dust where a blow lands on cloth, and dry dust where wood meets wood. It keeps moving while the picture holds
function puffs(scene) {
  const map = pic(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(.5, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  const L = Array.from({ length: 14 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: '#a39c90' })); s.visible = false; s.renderOrder = 3; scene.add(s); return { s, t: 9, T: 1, v: V(), z: 1 }; }); let k = 0;
  return {
    // n sprites at p, thrown along d. size: how big they get, col: their colour
    burst(p, d, n = 5, size = .22, col = '#a39c90', life = .42) { for (let i = 0; i < n; i++) { const q = L[k = (k + 1) % L.length]; q.t = 0; q.T = life * (.7 + Math.random() * .6); q.z = size * (.6 + Math.random() * .7); q.s.material.color.set(col); q.s.material.rotation = Math.random() * 6; q.s.position.copy(p).add(V((Math.random() - .5) * .08, (Math.random() - .5) * .08, (Math.random() - .5) * .08)); q.v.copy(d).multiplyScalar(.5 + Math.random() * .9).add(V((Math.random() - .5) * .7, .15 + Math.random() * .5, (Math.random() - .5) * .7)); } },
    update(rt) { for (const q of L) { if (q.t > q.T) { q.s.visible = false; continue; } q.t += rt; const u = q.t / q.T; q.v.multiplyScalar(Math.exp(-rt * 5)); q.s.position.addScaledVector(q.v, rt); q.s.scale.setScalar(q.z * (.35 + .65 * Math.sqrt(u))); q.s.material.opacity = .62 * smooth(0, .10, u) * (1 - smooth(.35, 1, u)); q.s.visible = true; } },
    off() { for (const q of L) { scene.remove(q.s); q.s.material.dispose(); } map.dispose(); },
  };
}

// what is in the hand of this fighter, as the ear and the eye need it
const tool = (F, a) => { const u = a.blade.userData; return u.bare ? 'fist' : u.umbrella ? 'umbrella' : u.light ? 'light' : F.place === 'newyork' ? 'paper' : !F.wood || a.st?.steel ? 'steel' : u.stance === 'carry' ? 'mallet' : 'wood'; };
const hard = t => t === 'steel' || t === 'light', woody = t => t === 'wood' || t === 'mallet';

// ---- four ways to be hit, chosen by the blow that lands: from the left, from the right, pushed back, folded at the belly.
// sp: the spine [turned, bent forward, leaning], hd: the head [turned, down], hf: the hips go back, hy: how high the hips are
const HURT = { L: { sp: [-.58, .28, .28], hd: [.32, .24] }, R: { sp: [.52, .28, -.28], hd: [-.32, .24] }, back: { sp: [-.10, -.26, .05], hd: [.06, -.04], hf: -.19, hy: .765, g: [0, .06, -.06] }, fold: { sp: [-.12, .70, .07], hd: [.05, .48], hf: -.23, hy: .705, g: [0, -.10, .02] } };
const hurtPose = (d, kind) => { const B = d.blade.userData.stance ? P.hurtH : P.hurt, o = HURT[kind], c = d.hp2 ||= {}; return c[kind] ||= { ...B, G: B.G.clone().add(V(...(o.g || [0, 0, 0]))), sp: o.sp, hd: o.hd, hy: o.hy ?? B.hy, hf: o.hf ?? B.hf }; };
const hurtKind = (a, d, heavy, soft) => { const m = a.move; if (soft && d.hk) return d.hk === 'L' ? 'R' : d.hk === 'R' ? 'L' : m === 'kesaL' ? 'L' : 'R'; return m === 'men' ? 'fold' : heavy ? 'back' : m === 'kesaR' ? 'R' : m === 'kesaL' ? 'L' : 'back'; };
// how somebody stands while he waits: the whole body is the guard (FEEL.guard), it breathes and shifts its weight; and the more tired, the lower the hands
const ONE4 = [1, 1, 1, 1];
const stand0 = q => P[q.hero ? 'ready' : q.blade.userData.stance || 'readyS'];
const stance = q => { const B = stand0(q), t = q.tired || 0, c = FEEL.tired, g = FEEL.guard, br = Math.sin(q.breath || 0) * (g.breath[0] + g.breath[1] * t), w = q.sw3 || 0, K = q.hero ? g.heroK : ONE4, o = q.n2s ||= { ...B, G: B.G.clone(), sp: [...B.sp], hd: [...B.hd] }; o.G.copy(B.G); o.G.y += br * .4 - c.hands * t; o.hy = B.hy - g.knees * K[0] - c.knees * t - g.sway[1] * K[0] * (1 - Math.cos(2 * w)) * .5; o.hf = B.hf - (g.back - g.sway[0] * Math.sin(w)) * K[1]; o.lead = B.lead + g.lead * K[2]; o.sp[0] = B.sp[0] + g.turn * K[3]; o.sp[1] = B.sp[1] + g.lean * K[3] + .05 * t + br; o.hd[0] = B.hd[0] - g.turn * .8 * K[3]; o.hd[1] = B.hd[1] + g.chin + c.chin * t; return o; };

// ---- the state of one new fight
function make(F) {
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse at center,rgba(6,5,9,0) 52%,rgba(6,5,9,.82) 100%)'; document.body.append(el);
  const N = { S: sounds(F.snd), pf: puffs(F.scene), el, vg: 0, kd: V(), kA: 0, kt: 9, kL: 16, pt: 9, f0: F.shot?.f, wrapped: [] };
  // where on the screen is this, for the ears: -1 left, 1 right
  N.pan = q => { const o = F.shot; if (!o?.p || !o.q) return 0; const fx = o.q.x - o.p.x, fz = o.q.z - o.p.z, l = Math.hypot(fx, fz) || 1; return clamp(((q.x - o.p.x) * -fz + (q.z - o.p.z) * fx) / l / 2.2, -.7, .7) * -1; };
  // the camera is pushed along the blow and swings back
  N.kick = (dir, k) => { const A = [FEEL.kick.block, FEEL.kick.clean, FEEL.kick.heavy][k]; if (A * 1.01 < N.kA * Math.exp(-N.kt * N.kL)) return; N.kd.copy(dir); N.kA = A; N.kt = 0; N.kL = k === 2 ? 12 : 17; if (k) N.pt = 0; };
  // the hero is hit: the hands feel it (a controller), and the edge of the picture goes dark for a moment. No red
  N.ouch = k => { N.vg = [.25, .55, .8][k]; try { for (const g of navigator.getGamepads?.() || []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: [50, 80, 120][k], weakMagnitude: [.3, .6, .9][k], strongMagnitude: [.15, .5, 1][k] }); } catch { } };
  // the hit on a body, by what lands. k: 0 light, 1 clean, 2 heavy
  N.body = (t, k, pan, hero) => { if (hard(t)) return F.snd.hit(hero); const f = { fist: N.S.fist, paper: N.S.paper, umbrella: N.S.umbrella }[t]; if (f) f(k, pan); else N.S.woodBody(t === 'mallet' ? Math.max(k, 1) : k, pan); };
  // the hit on a guard, by what meets what. Answers true if sparks are right here (steel only)
  N.guard = (ta, td, k, pan) => { if (hard(ta) && hard(td) || hard(ta) !== hard(td) && !woody(ta) && !woody(td)) { F.snd.clash(); return true; } if (hard(ta) || hard(td)) { F.snd.knock(.8); return false; } if (woody(ta) && woody(td)) { if (k === 2) N.S.woodHeavy(pan); else F.snd.knock(k ? 1 : .8); return false; } if (ta === 'fist' || td === 'fist') { N.S.slap(k, pan, ta === 'paper' || td === 'paper'); return false; } N.S.tock(k, pan); return false; };
  // hit: the body answers the blow that landed, and the face shows it for half a second
  N.hurt = (d, a, dir, soft) => { const third = a.hero && F.ci === 2, k = hurtKind(a, d, !soft && (a.st?.heavy || third), soft); d.hk = k; d.pose = hurtPose(d, k); if (d.p && !(d.pain > 0)) d.mood0 = d.p.mood; if (d.p) { d.p.mood = 'pain'; d.pain = FEEL.pain; } };
  // everybody stands in his own stance, which gets tired with him
  N.all = [F.me, ...F.foes]; for (const q of N.all) { const h = q.hold; Object.defineProperty(q, 'stand', { get() { return stance(this); }, configurable: true }); q.hold = function (name, lam) { h.call(this, name, lam); if (this.pose === stand0(this)) this.pose = stance(this); }; if (q.pose === stand0(q)) q.pose = stance(q); }
  N.bt = 0;
  // he blocks while he prepares: his weapon comes across for a moment, then his blow goes on
  for (const q of F.foes) { const up = q.update; q.update = function (dt, foe) { const g = this.gf > 0 && this.act === 'attack'; if (g) { this.gf -= dt; this.t -= dt * .8; } const r = up.call(this, dt, foe); if (g) { const k = .6 * Math.sin(Math.PI * clamp(1 - this.gf / FEEL.flick)) + .25, c = this.cur, G = P.guard; c.G.lerp(G.G, k); c.q.slerp(G.q, k); this.solve(0); } return r; }; N.wrapped.push(q); }
  return N;
}

// what runs every picture, in real time: dust, the dark edge, the numbers of the camera
function frame(F, N, rt) {
  N.pf.update(rt); N.kt += rt; N.pt += rt;
  if (F.freeze > 0) F.fx.update(rt * .8, []);   // sparks and dust do not stop when the picture holds
  // tired, pain, and the breath of whoever is more than half tired
  for (const q of N.all) { q.tired = q.down || F.over ? 0 : clamp(1 - q.life / (q.hero ? F.full || 4 : q.max || 3)) * (F.training ? .4 : 1); stance(q); if (q.pain > 0 && (q.pain -= rt) <= 0 && q.p) q.p.mood = q.mood0; }
  if ((N.bt -= rt) < 0) { const q = [F.me, F.foe].filter(q => q && !q.down && q.tired >= FEEL.tired.pant && q.act !== 'attack').sort((a, b) => b.tired - a.tired)[0]; N.bt = q ? 1.9 - .5 * q.tired : .4; if (q && !F.over) N.S.pant(N.pan(q), q.hero ? 1 : .8); }
  if (N.vg > .004) { N.vg *= Math.exp(-rt * 8); N.el.style.opacity = N.vg.toFixed(3); } else if (N.vg) { N.vg = 0; N.el.style.opacity = 0; }
}

// ---- a blow arrives. The rules of fight.js, with the new feel
function contact2(F, N, a, d) {
  const snd = F.snd, dx = d.x - a.x, dz = d.z - a.z, r = Math.hypot(dx, dz), dir = V(dx / r, 0, dz / r);
  const R = a.blade.userData.reach || a.st?.reach || 2.1, late = d.hero && !d.down && a.st?.heavy, away = d.hero && d.act === 'dodge' && d.t < .5 && r < R + 1.5;
  if (late && !away && r > R && r < R + 2.4) { F.did.dodge++; a.weak = 1; F.slam(a, -.2); } else if (!late && d.hero && !away && r > R && F.clock - (d.lastDodge ?? -9) < 1) { F.did.dodge++; a.weak = 1; }
  if (d.down || !away && (r > R || a.dir().dot(dir) < .5)) return;
  const p = a.mid.clone().lerp(d.mid, .5); p.y = clamp(p.y - (F.y0 || 0), .9, 1.6);
  const ta = tool(F, a), td = tool(F, d), pan = N.pan(p);
  // dodged. No slow motion any more: the one who missed is open for longer instead, so the answer has as much time as before
  if (away || d.act === 'dodge' && d.t < .32) { if (d.hero) { F.note(a, 'dodge'); F.did.dodge++; F.same = 0; a.weak = 1; a.T.rec += FEEL.missRec; N.S.miss(pan); if (a.st?.heavy) F.slam(a, -.7); } return; }
  if (F.easy?.()) { if (d.hero) { if (d.act === 'guard') { F.did.guard++; if (N.guard(ta, td, 0, pan)) F.fx.sparks(p, dir, 20, .8); else N.pf.burst(p, dir, 3, .12, '#c9c1b0', .3); } else snd.swing(.6); return; } d.weak = 1; d.act = d.act === 'guard' ? 'idle' : d.act; d.lastHit = -9; }
  const stop = (k = 1) => { a.bounce = a.t; a.back = k; if (F.lit) { F.fx.flash(p, a.hero ? [3.4, 2.1, .7] : [1.4, 1.8, 3.4], k); F.freeze = Math.max(F.freeze, .09 * k); } };
  const prep = !d.hero && d.act === 'attack' && d.t < d.T.wind + d.T.cut * .4;
  const guards = d.hero ? d.act === 'guard' : !F.easy?.() && ((d.act === 'idle' || d.act === 'guard') && !d.weak || prep);
  // what a guard shows: sparks for steel on steel only, else a little dry dust
  const onGuard = (k, n = 20, q = .8, back) => { if (N.guard(ta, td, k, pan)) F.fx.sparks(p, back ? dir.clone().negate() : dir, n, q); else N.pf.burst(p, dir, k ? 4 : 3, .15 + .05 * k, woody(ta) || woody(td) ? '#cfc4ad' : '#a8a196', .3); };
  if (guards) {
    // the hammer on a guard: too heavy, the guard opens
    if (d.hero && a.st?.heavy) { onGuard(2, 14, .6); F.freeze = FEEL.stop.clean; N.kick(dir, 2); N.ouch(0); d.act = 'open'; d.t = -.35; d.hold('open', 18); d.push.copy(dir).multiplyScalar(4.2); F.tip('Too heavy. Dodge.', 1.8); return; }
    // the one who copies has seen the same move three times
    if (!d.hero && d.st?.copy && ++F.same >= 3) { F.same = 0; onGuard(1, 40, 1.1); N.S.tick(pan); F.freeze = FEEL.stop.clean; N.kick(dir.clone().negate(), 1); a.act = 'open'; a.t = 0; a.hold('open', 20); a.push.copy(dir).multiplyScalar(-2.2); d.act = 'idle'; d.t = 0; d.weak = 0; F.tip('Always the same move. Guard or dodge first.', 2.4); F.attack(d, false, true); return; }
    if (d.hero) { F.note(a, 'guard'); F.did.guard++; F.same = 0; }
    // a perfect guard: the only hit besides the last one that slows time
    if (d.hero && d.t < .26) { onGuard(1, 40, 1.2, true); N.S.tick(pan); F.freeze = FEEL.stop.perfect; N.kick(dir.clone().negate(), 1); F.slowTo = .35; F.slowT = .38; a.act = 'open'; a.t = 0; a.hold('open', 20); a.push.copy(dir).multiplyScalar(-2.4); stop(1.3); a.bounce = 0; d.hold('flick', 34); d.flick = .22; F.tip('Now strike', 1.1); return; }
    onGuard(0); F.freeze = FEEL.stop.block; N.kick(dir, 0); stop(); if (F.lit) { a.push.copy(dir).multiplyScalar(-1.1); } d.push.copy(dir).multiplyScalar(d.hero ? 2 : 1);
    if (d.hero) { N.ouch(0); N.vg = 0; d.posture += 28; if (d.posture >= 100) { d.posture = 0; d.act = 'open'; d.t = 0; d.hold('open', 18); } }
    else if (d.act !== 'attack') { d.act = 'guard'; d.t = 0; d.hold('guard', 34); d.blocks++; if (d.blocks >= 2) { d.blocks = 0; d.act = 'open'; d.t = 0; d.hold('open', 18); F.tip('Guard broken: strike', 1.2); } else d.ai.m = Math.random() < .5 ? 'counter' : 'circle'; }
    else d.gf = FEEL.flick;
    return;
  }
  // blows 2 and 3 of the chain on somebody who is hurt already: he flinches and gives ground. No life is taken
  if (a.hero && !d.hero && d.act === 'hurt' && F.ci > 0 && (d.fl || 0) < 2) { const k3 = F.ci === 2; d.fl = (d.fl || 0) + 1; N.body(ta, k3 ? 1 : 0, pan, false); N.pf.burst(p, dir, k3 ? 5 : 4, k3 ? .28 : .2); F.freeze = k3 ? FEEL.stop.clean : FEEL.stop.block; N.kick(dir, k3 ? 1 : 0); d.push.addScaledVector(dir, FEEL.flinch[k3 ? 1 : 0]); d.t = k3 ? .35 : -.12; d.hold('hurt', 30); N.hurt?.(d, a, dir, 1); return; }
  if (d.act === 'hurt' || (d.hero && F.clock - d.lastHit < 1.4)) return;
  d.lastHit = F.clock; d.life--; d.fl = 0; if (a.hero) F.did.strike++; F.onHit?.(d); d.weak = 0;
  const third = a.hero && F.ci === 2, k = a.st?.heavy || third || d.life <= 0 ? 2 : 1;
  N.body(ta, k, pan, d.hero); F.freeze = k === 2 ? FEEL.stop.heavy : FEEL.stop.clean; N.kick(dir, k); if (F.lit) { stop(1.6); d.glow = .5; } F.marks();
  if (hard(ta) && !d.hero) F.fx.sparks(p, dir, 26, .9); else if (!hard(ta)) N.pf.burst(p, dir, k === 2 ? 8 : 6, k === 2 ? .38 : .30);
  if (d.hero) N.ouch(k);
  d.act = 'hurt'; d.t = 0; d.hold('hurt', 24); N.hurt?.(d, a, dir, 0); d.push.copy(dir).multiplyScalar((a.blade.userData.bare ? 2.2 : 3.4) * (third || a.st?.heavy ? FEEL.third.far : 1));
  if (d.life > 0) { if (!d.hero) { d.ai.m = 'circle'; d.ai.t = 1.2; } return; }
  F.slowTo = .15; F.slowT = .9;
  if (d.hero && Skills.has('wind') && !F.again && !F.training) { F.again = 1; d.life = 1; d.lastHit = F.clock + .8; F.marks(); snd.gust?.(); F.shake = 1; for (const q of F.foes) if (!q.down) { q.push.set(q.x - d.x, 0, q.z - d.z).normalize().multiplyScalar(5); q.act = 'open'; q.t = -1.2; q.hold('open', 16); q.ai.combo = 0; } const e = document.getElementById('tip'); e.textContent = 'Second wind!'; e.className = 'on'; setTimeout(() => { if (e.textContent === 'Second wind!') e.className = ''; }, 1600); return; }
  if (d.hero) { F.over = .01; F.won = false; return; }
  d.down = .01; d.by = a; F.last = d;
  if (F.duo) { if (F.foes.some(q => !q.down)) F.onDown?.(1); else { F.over = .01; F.won = true; } } else if (F.i < F.foes.length - 1) { F.i++; const q = F.foe; q.ai.m = 'circle'; q.ai.t = 1.7; F.onDown?.(F.i); } else { F.over = .01; F.won = true; }
}

// ---- the camera of a fight: beside the two, never behind the hero's back; closer and lower; it takes the blows, too
function camera2(F, N, rt) {
  frame(F, N, rt); const C = FEEL.cam;
  const m = F.me, f = F.foe, d = V(f.x - m.x, 0, f.z - m.z), g = d.length() || 1; d.divideScalar(g);
  if (F.duo && !F.over) { const q = F.foes.find(q => q !== f && !q.down); if (q) { const x = q.x - m.x, z = q.z - m.z, e = Math.hypot(x, z) || 1; if ((x * d.x + z * d.z) / e > -.5) { d.x += x / e * .45; d.z += z / e * .45; d.normalize(); } } }
  if ((F.turnT = (F.turnT || 0) - rt) < 0) F.turn = (F.turn || 0) * Math.exp(-rt * 2.4); if (F.turn) d.applyAxisAngle(V(0, 1, 0), F.turn);
  F.up = (F.up || 0) + ((F.high?.() ? 1 : 0) - (F.up || 0)) * (1 - Math.exp(-rt * 4));
  const U = F.up, r = V(-d.z, 0, d.x), near = 1 - smooth(1.2, 3.0, g), ang = mix(C.side[0], C.side[1], near) * (F.eyeSide ?? 1) + C.drift * Math.sin(F.clock * .21), back = clamp(2.75 + (g - 2) * .16, 2.5, 3.3) * C.near;
  const p = V(m.x, mix(C.y, 5.4, U), m.z).addScaledVector(d, -mix(back * Math.cos(ang), 4.6, U)).addScaledVector(r, mix(back * Math.sin(ang), .2, U));
  const l = V(m.x, mix(1.14, 1.10, U), m.z).addScaledVector(d, g * .60).addScaledVector(r, mix(-.10, .2, U));
  F.shake *= Math.exp(-rt * 7); const s = F.shake * .035, n = i => (noise(F.clock * 27, i) - .5) * 2;
  if (FEEL.ownEye[F.place] && m.map?.sight) { const v = m.map.sight(m.x, m.z, p.x, p.z); if (v < 1) { const q = Math.max(.4, v - .1); p.x = m.x + (p.x - m.x) * q; p.z = m.z + (p.z - m.z) * q; } } else F.eye?.(p);
  const o = F.shot; if (!o.p) { o.p = p.clone(); o.q = l.clone(); }
  F.a = (F.a || p.clone()).lerp(p, 1 - Math.exp(-rt * 5)); F.b = (F.b || l.clone()).lerp(l, 1 - Math.exp(-rt * 6.5));
  // the blow pushes the camera along its way, and it swings back once; the picture comes 2.8% nearer for 150 ms
  const e = N.kA * Math.exp(-N.kt * N.kL) * Math.cos(N.kt * 40), u = N.pt / FEEL.pushT, pk = u < .27 ? u / .27 : Math.max(0, 1 - (u - .27) / .73);
  o.p.copy(F.a).add(V(n(1) * s, n(2) * s, n(3) * s)).addScaledVector(N.kd, e); o.p.y -= Math.abs(e) * .25; o.q.copy(F.b).addScaledVector(N.kd, e * .35);
  if (N.f0) o.f = N.f0 * (1 - FEEL.push * pk * (1 - U));
  o.focus = F.a.distanceTo(V(f.x, 1.2, f.z));
}

// ---- the hooks. Each one asks the fight if it is a new one, and leaves the old code alone if not
export function fight2(Fight) {
  const Q = Fight.prototype, O = { contact: Q.contact, camera: Q.camera, attack: Q.attack, strike: Q.strike, swing: Q.swing, close: Q.close };
  const on = F => F.n2 === undefined ? (F.n2 = fight2For(F.place) ? make(F) : null) : F.n2;
  Q.contact = function (a, d) { const N = on(this); return N ? contact2(this, N, a, d) : O.contact.call(this, a, d); };
  Q.camera = function (rt) { const N = on(this); return N ? camera2(this, N, rt) : O.camera.call(this, rt); };
  // his blow begins: one hears it. The same sound for the same kind of blow, always
  Q.attack = function (f, cont, quick) { O.attack.call(this, f, cont, quick); const N = on(this); if (N && f.act === 'attack') N.S.tell(!!f.st?.heavy, !!cont, N.pan(f)); };
  // the third blow of the hero's chain is slower and heavier
  Q.strike = function (a, name, t) { if (on(this)) { if (a.hero && this.ci === 2) { t.wind = FEEL.third.wind; t.rec = FEEL.third.rec; } else if (!a.hero && a.tired) t.rec *= 1 + FEEL.tired.rec * a.tired; } return O.strike.call(this, a, name, t); };
  Q.swing = function (f, d) { const N = on(this), was = f.sw2; if (N && f.hero && this.ci === 2 && f.act === 'attack' && !f.sw2 && f.t > f.T.wind - .02) { f.sw2 = 1; N.S.sweep(N.pan(f)); } O.swing.call(this, f, d); if (N && !was && f.sw2 && f.act === 'attack') N.S.breath(f.st?.heavy || f.hero && this.ci === 2 ? 2 : 1, N.pan(f)); };
  Q.close = function () { const N = this.n2; if (N) { N.pf.off(); N.el.remove(); for (const q of N.wrapped) delete q.update; for (const q of N.all) { const st = q.pose === q.n2s; delete q.stand; delete q.hold; if (st) q.pose = q.stand; q.tired = 0; if (q.pain > 0 && q.p) q.p.mood = q.mood0; q.pain = 0; q.hk = null; } if (N.f0 && this.shot) this.shot.f = N.f0; this.n2 = null; } return O.close.call(this); };
}
