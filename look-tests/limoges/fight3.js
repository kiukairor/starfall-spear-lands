// More real fights, part 2. It only works in a fight that fight2.js has taken (F.n2): with the old look, and in a place without the switch, nothing here runs.
// 1. Stance and breath: the pose itself is `stance()` in fight2.js (FEEL.guard). Here: the hero stands in it too, fists at the chin with the elbows in, weight from foot to foot, small steps in and out.
// 2. Waiting: the opponent's blows come in pairs with a long look between them. On average he waits exactly as long as before. The camera comes a little nearer while nobody strikes.
// 3. Down and up again: a heavy hit in the middle of a fight puts a knee and a hand on the floor (once for each fighter). Up again after FEEL.knee.T. The other one lowers the weapon and waits: nobody is hit on the floor.
// 4. People who watch: a place says who stands there with `watchers('place', () => [people])`. They turn to the fight, follow it with head and eyes, step back when it comes near, and start at a hard hit.
// A child plays: no blood, nothing cruel, nothing at the neck.
import * as T from './lib/three.module.min.js';
import { V, clamp, smooth } from './kit.js';
import { P } from './fighter.js';
import { FEEL } from './fight2.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), m4 = new T.Matrix4();
const swordQ = (s, e) => { const z = s.clone().normalize(), y = e.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(V().crossVectors(y, z), y, z)); };
// one knee and one hand on the floor. The weapon stays in the right hand, its end on the ground in front
const kneePose = q => q.k3 ||= { ...P.kneel, G: V(-.17, .50, .42), q: swordQ(V(.04, -.64, .77), V(0, -.77, -.64)), sp: [.10, FEEL.knee.pitch, .14], hd: [-.06, -.30], hy: FEEL.knee.hy, hf: -.12, hw: 0, lead: .04 };

// ---- who stands around a fight, by place
const REG = {};
export const watchers = (place, who) => { REG[place] = who; };

// ---- down on a knee. Also for tools: kneel(F, fighter)
export function kneel(F, d) {
  const k = FEEL.knee; d.kneed = 1; d.kn = 1; d.knT = 0; d.knS = 0; d.act = 'hurt'; d.t = (d.hero ? .6 : .7) - k.T - .04; d.pose = kneePose(d); d.lam = 15; F.n3 && (F.n3.told = 0);
  if (!d.hero) { d.ai.combo = 0; d.feint = 0; }
  for (const w of F.n3?.crowd || []) { w.fl = 1; w.mt = 1.3; w.p.mood = 'fear'; w.hop = .3; }
  if (F.n3?.crowd.length) F.snd.gasp?.();
}

function make3(F) {
  const all = [F.me, ...F.foes], C = FEEL.crowd, m = F.me;
  for (const q of all) {
    q.sw3 = Math.random() * 6; const R = q.blade.userData.bare ? FEEL.guard.Tbare : FEEL.guard.T; q.swT = R[0] + Math.random() * (R[1] - R[0]);
    // the hand on the floor: after the body is set, the left hand leaves the weapon and goes down beside the knee
    const so = q.solve; q.solve = function (dt) {
      so.call(this, dt); const k = this.kn ? smooth(.3, .9, this.kneeling || 0) : 0; if (k < .02) return;
      const S = this.S, c = Math.cos(this.yaw), n = Math.sin(this.yaw), [lx, ly, lz] = FEEL.knee.hand, fl = V(this.x + lx * c + lz * n, (this.p.base || 0) + ly, this.z - lx * n + lz * c);
      if (this.blade.userData.bare && S.handOff?.L) S.handOff.L.lerp(fl, k); else { S.hold = { L: Math.min(S.hold?.L ?? 1, 1 - k), R: S.hold?.R ?? 1 }; S.handOff = { ...(S.handOff || {}), L: fl }; }
      this.body.pose(S);
    };
    // fists: at the chin while he waits, elbows in, lower when tired
    if (q.blade.userData.bare) { const fi = q.fists; q.fists = function (dt) { fi.call(this, dt); const g = FEEL.guard, on = this.act === 'idle' && !(this.kneeling > .3) && this.pose !== P.lowH && this.pose !== P.low ? 1 : 0; this.fk = (this.fk || 0) + (on - (this.fk || 0)) * (1 - Math.exp(-dt * 12)); const S = this.S, k = this.fk; if (k < .01 || !S.handOff) return; for (const s of 'LR') { const h = S.handOff[s]; if (!h) continue; h.y += k * (g.fistY - FEEL.tired.hands * (this.tired || 0)); h.x = this.x + (h.x - this.x) * (1 - k * (1 - g.fistIn)); h.z = this.z + (h.z - this.z) * (1 - k * (1 - g.fistIn) * .5); } if (on) S.elbow = { L: g.elbow, R: g.elbow }; }; }
  }
  // the people who watch: the nearest ones who do not fight and stand on their feet
  let crowd = []; try { crowd = (REG[F.place]?.() || []).filter(p => p && p.root && p.root.visible !== false && !p.fighter && !p.asleep && !p.laid && !p.fallen && !p.stop && Math.hypot(p.x - m.x, p.z - m.z) < C.far + 4).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z)).slice(0, C.n).map(p => ({ p, x: p.x, z: p.z, yaw: p.yaw, look: p.look, lookY: p.lookY, watch: p.watch, mood: p.mood, leanF: p.leanF, fl: 0, mt: 0, hop: 0, alt: Math.random() * 3 })); } catch (e) { console.warn('fight3 watchers', e); }
  return { all, crowd, q: 0, told: 0 };
}

// ---- once a picture, in real time
function frame3(F, N, rt) {
  const m = F.me, f = F.foe, C = FEEL.crowd, W = FEEL.wait;
  for (const q of N.all) q.sw3 += rt * 6.283 / q.swT;
  // while nobody strikes, the camera comes a little nearer: two people look at each other
  const busy = F.over || N.all.some(q => !q.down && (q.act === 'attack' || q.act === 'hurt' || q.act === 'dodge')); N.q = busy ? Math.max(0, N.q - rt * 4) : N.q + rt;
  if (F.shot && F.n2?.f0 && !F.over) F.shot.f *= 1 - W.push * smooth(W.from, W.full, N.q);
  // the people who watch
  const map = m.map, free = (x, z) => !map || !map.near(x, z, .2), live = [m, ...F.foes].filter(q => !q.down);
  for (const w of N.crowd) {
    const p = w.p; if (p.fighter || p.root.visible === false) continue; const cx = (m.x + f.x) / 2, cz = (m.z + f.z) / 2; if (Math.hypot(cx - p.x, cz - p.z) > C.far) continue;
    if ((w.alt -= rt) < 0) { w.alt = 1.6 + Math.random() * 2.4; w.who = Math.random() < .5 ? m : f; }
    const who = live.find(q => q.act === 'attack' || q.kn) || (w.who && !w.who.down ? w.who : f), a = wrap(Math.atan2(who.x - p.x, who.z - p.z) - p.yaw), sit = p.mode === 'sit';
    p.watch = who.p; if (!sit) p.yaw += clamp(a, -1, 1) * (Math.abs(a) > .45 ? 1 : .25) * Math.min(1, rt * C.turn);
    p.look = (p.look || 0) + (clamp(a, -1.1, 1.1) - (p.look || 0)) * Math.min(1, rt * 5); p.lookY = -.04 - .14 * w.fl;
    // a fighter comes near: step back, and if there is a wall behind, to the side. Never further than C.max from the own place
    let q = null, dn = 9; for (const o of live) { const e = Math.hypot(o.x - p.x, o.z - p.z); if (e < dn) { dn = e; q = o; } }
    const go = w.hop > 0 || dn < C.near; if (w.hop > 0) w.hop -= rt;
    if (go && q && !sit && dn > .01) { const ux = (p.x - q.x) / dn, uz = (p.z - q.z) / dn, sp = (dn < C.near ? C.back * (.3 + 2.2 * (1 - dn / C.near)) : 0) + (w.hop > 0 ? .9 : 0); for (const [x, z] of [[ux, uz], [-uz, ux], [uz, -ux]]) { const nx = p.x + x * sp * rt, nz = p.z + z * sp * rt; if (free(nx, nz) && Math.hypot(nx - w.x, nz - w.z) < C.max && !live.some(o => Math.hypot(o.x - nx, o.z - nz) < Math.min(dn, .9))) { p.x = nx; p.z = nz; break; } } }
    // a hard hit: the head goes back, the face shows it
    if (w.fl > 0) { w.fl = Math.max(0, w.fl - rt * 2.2); p.leanF = (w.leanF || 0) - .11 * w.fl; }
    if (w.mt > 0 && (w.mt -= rt) <= 0) p.mood = w.mood;
  }
}

// ---- the knee: down, stay, up. dt: the fight's own time
function knees(F, N, dt) {
  const k = FEEL.knee;
  for (const q of N.all) if (q.kn) {
    const t = q.knT += dt; q.kneeling = smooth(.03, k.down, t) * (1 - smooth(k.T - k.up, k.T, t));
    if (!q.knS && t > k.down * .75) { q.knS = 1; F.snd.step?.(.9, 'earth'); F.n2?.pf.burst(V(q.x, (q.p.base || 0) + .08, q.z), V(0, .25, 0), 3, .2, '#a39c90', .4); }
    if (t < k.T - k.up) { q.pose = kneePose(q); q.lam = 15; } else if (q.pose === q.k3) { q.pose = q.stand; q.lam = 9; if (q.knS < 2) { q.knS = 2; F.n2?.S.pant(F.n2.pan(q), .9); } }
    // up again: he needs a moment before his next blow (the other had to wait, so the first move is the other's)
    if (t >= k.T || q.down) { q.kn = 0; q.kneeling = q.down ? q.kneeling : 0; if (q.ai && !q.down) { q.ai.m = 'circle'; q.ai.t = Math.max(q.ai.t, k.after); } }
  }
}

export function fight3(Fight) {
  const Q = Fight.prototype, O = { tick: Q.tick, hero: Q.hero, enemy: Q.enemy, contact: Q.contact, camera: Q.camera, reset: Q.reset, close: Q.close };
  const on = F => F.n2 && !FEEL.off3 ? (F.n3 ||= make3(F)) : null;   // FEEL.off3 = 1 switches all of this file off (for tests)
  Q.reset = function () { for (const q of [this.me, ...this.foes]) { q.kn = 0; q.kneed = 0; q.beat3 = 0; q.fk = 0; } if (this.n3) this.n3.q = 0; return O.reset.call(this); };
  Q.tick = function (rt, move) { const N = on(this); if (N) knees(this, N, this.freeze > 0 ? rt * .02 : rt * this.slow); return O.tick.call(this, rt, move); };
  // the hero: the same stance as everybody; and no blow at somebody who is on a knee
  Q.hero = function (dt, mv) {
    const N = on(this); if (!N) return O.hero.call(this, dt, mv);
    const m = this.me, wait = !!this.foe.kn && !this.foes.some(q => !q.down && !q.kn);
    if (wait && this.in.strike) { this.in.strike = 0; if (!N.told) { N.told = 1; this.tip('Down. Wait.', 1.1); } }
    O.hero.call(this, dt, mv);
    if (m.act === 'idle' && m.pose === P.ready && (wait || FEEL.guard.hero)) m.pose = wait ? P.lowH : m.stand;
  };
  Q.enemy = function (f, dt) {
    const N = on(this); if (!N) return O.enemy.call(this, f, dt);
    const m = this.me, a = f.ai;
    // somebody is on a knee (the hero, or the other one of two): he stops his blow and waits
    const dn = m.kn ? m : this.foes.find(q => q !== f && q.kn && !q.down);
    if (dn && !f.down && !f.kn) { const left = FEEL.knee.T - dn.knT; if (f.act === 'attack' && f.t < f.T.wind) { f.act = 'idle'; f.t = 0; f.hold('readyS', 12); a.combo = 0; f.feint = 0; } if (f.act === 'idle') { a.m = 'circle'; a.t = Math.max(a.t, left + .45); } }
    const was = f.act;
    O.enemy.call(this, f, dt);
    if (f.down) return;
    if (dn && !f.kn && f.act === 'idle' && f.pose === f.stand) f.pose = P.low;
    // waiting makes it heavy: after a blow a short look, after the next one a long look. Together as long as two looks were before. Not for two at once: there the two already take turns, and pairs made the Twins harder (measured)
    if (was === 'attack' && f.act === 'idle' && a.m === 'circle' && !this.duo) { const s = FEEL.wait.short, b = f.beat3 = (f.beat3 || 0) + 1; a.t *= b % 2 ? s : 2 - s; }
    // small steps in and out while he waits
    if (f.act === 'idle' && a.m === 'circle' && !f.kn && !dn && !this.duo) { const dx = m.x - f.x, dz = m.z - f.z, g = Math.hypot(dx, dz) || 1, v = FEEL.step.in * (6.283 / f.swT) * Math.cos(f.sw3); f.x += dx / g * v * dt; f.z += dz / g * v * dt; }
  };
  Q.contact = function (a, d) {
    const N = on(this); if (!N) return O.contact.call(this, a, d);
    if (d.kn) return;   // nobody is hit on the floor
    const life = d.life, r = O.contact.call(this, a, d);
    if (d.life < life) {
      const heavy = !!(a.st?.heavy || a.hero && this.ci === 2 || d.hero && d.life === 1);
      if (FEEL.knee.on && heavy && d.life > 0 && !d.kneed && !d.down && !this.over && !this.training && d.act === 'hurt') kneel(this, d);
      else for (const w of N.crowd) { w.fl = Math.max(w.fl, heavy || d.life <= 0 ? 1 : .6); w.mt = heavy || d.life <= 0 ? 1.1 : .6; w.p.mood = heavy || d.life <= 0 ? 'fear' : 'ask'; if (heavy) w.hop = .25; }
    }
    return r;
  };
  Q.camera = function (rt) { const r = O.camera.call(this, rt), N = on(this); if (N) frame3(this, N, rt); return r; };
  Q.close = function () { const N = this.n3; if (N) { for (const w of N.crowd) { const p = w.p; if (!p.fighter) { p.x = w.x; p.z = w.z; p.yaw = w.yaw; } p.look = w.look; p.lookY = w.lookY; p.watch = w.watch; p.mood = w.mood; p.leanF = w.leanF; } for (const q of N.all) { delete q.solve; delete q.fists; q.kn = 0; q.kneed = 0; q.fk = 0; } this.n3 = null; } return O.close.call(this); };
}
