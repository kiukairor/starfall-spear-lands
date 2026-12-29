// How people stand, walk and sit. Numbers go to the body; a foot on the ground stays where it is.
import { makeBody, still } from './folk.js';
import { V, clamp, mix, smooth, noise } from './kit.js'; import { M, loadMoves, blank, add, clear } from './moves.js'; export { loadMoves };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Person {
  static async make(kind) { const p = new Person(); p.body = await makeBody(kind); p.root = p.body.root; p.S = still(); p.S.hold = { L: 0, R: 0 }; p.S.handOff = { L: V(), R: V() }; const g = p.body.bone; p.leg = g('Pelvis').pos.y; p.tall = g('Head').pos.y; p.sh = { L: g('L_UpperArm').pos.clone(), R: g('R_UpperArm').pos.clone() }; p.arm = g('L_UpperArm').pos.distanceTo(g('L_Forearm').pos) + g('L_Forearm').pos.distanceTo(g('L_Hand').pos); Object.assign(p, { x: 0, z: 0, yaw: 0, v: 0, ph: Math.random() * 6, w: 0, t: Math.random() * 50, look: 0, lookY: 0, nod: 0, mode: 'stand', seed: Math.random() * 90, lean: 0, onStep: null }); return p; }
  // two gaits, mixed by speed: walking keeps a foot down, running has a moment in the air
  hold(dt) {
    this.t += dt; const S = this.S, t = this.t, k = this.w += ((this.v > .08 ? 1 : 0) - this.w) * Math.min(1, dt * 7), v = Math.max(.35, this.v); const r = this.run = smooth(1.9, 2.8, this.v), TAU = 6.28319;
    const T = mix(mix(1.32, .98, clamp((v - .6) / 1.1)), mix(.74, .66, clamp((v - 2.6) / 2)), r), st = mix(.60, .36, r); const p0 = this.ph; this.ph += dt / T * TAU * (this.v > .05 ? 1 : 0); const sit = this.mode === 'sit', c0 = this.ph / TAU;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx, put = (o, side, fwd) => { o.x = this.x - rx * side + fx * fwd; o.z = this.z - rz * side + fz * fwd; }; // side: + is the left of the body
    const L = st * v * T, air = []; for (const s of 'LR') { const sd = s === 'L' ? 1 : -1, c = ((c0 + (s === 'L' ? 0 : .5)) % 1 + 1) % 1, f = S.feet[s]; let z, y = 0, pit; if (c < st) { const u = c / st; z = L * (.5 - u) + mix(.04, .06, r); pit = mix(u < .16 ? mix(-.34, 0, smooth(0, .16, u)) : smooth(.66, 1, u) * .62, u < .2 ? mix(-.10, 0, u / .2) : smooth(.50, 1, u) * .80, r); }
      else { const u = (c - st) / (1 - st), e = u * u * (3 - 2 * u); const zw = L * (-.5 + e) + .04, yw = Math.sin(u * 3.14159) * .075 + .02 * Math.sin(u * TAU), pw = u < .45 ? mix(.62, .10, u / .45) : mix(.10, -.34, (u - .45) / .55); // walking: the foot passes low. running: the heel comes up behind, the knee drives forward
        const zr = L * (-.5 + e) + .06 - .20 * Math.sin(u * 3.14159) * (1 - u) * 1.6, yr = Math.sin(Math.pow(u, .72) * 3.14159) * mix(.34, .46, clamp((v - 2.6) / 2)), pr = u < .35 ? mix(.80, 1.35, smooth(0, .35, u)) : mix(1.35, -.10, smooth(.35, .92, u)); z = mix(zw, zr, r); y = mix(yw, yr, r); pit = mix(pw, pr, r); }
      const o = this.stance?.[s] || [sd * .115, sd * .02 + (s === 'L' ? .05 : -.03), sd * .20]; if (sit) { put(f, sd * .12, s === 'L' ? .46 : .36); f.y = 0; f.yaw = this.yaw + sd * .14; f.pitch = s === 'R' ? .25 : 0; continue; } put(f, mix(o[0], sd * mix(.062, .045, r), k), mix(o[1], z, k)); f.y = Math.max(0, y * k); f.pitch = pit * k; f.yaw = this.yaw + mix(o[2], sd * mix(.09, .03, r), k); if (this.onStep && k > .5) { const a = ((p0 / TAU + (s === 'L' ? 0 : .5)) % 1 + 1) % 1; if (c < a && a > .5) this.onStep(this, r); } }
    const sw = Math.sin(this.ph), br = Math.sin(t * 1.5 + this.seed) * .5; S.x = this.x; S.z = this.z; S.yaw = this.yaw; const mid = Math.cos(2 * (this.ph - 3.14159 * st)); // 1 when a leg is under the body
    S.hipY = this.leg * (sit ? .515 : mix(.978, mix(.964 + .014 * mid, .945 - .034 * mid, r), k)); S.hipX = mix((this.stance ? .02 : .014) * Math.sin(t * .35 + this.seed), .012 * sw * (1 - r * .5), k); S.hipZ = sit ? -.02 : 0; S.hipYaw = -mix(.11, .20, r) * Math.cos(this.ph) * k; S.hipPitch = sit ? -.10 : mix(.02, .13, r) * k; S.hipRoll = .03 * Math.sin(this.ph + .4) * k;
    S.spYaw = mix(.19, .42, r) * Math.cos(this.ph) * k; S.spPitch = mix(.015 + br * .012 + this.lean, mix(.045, .17, r), k) + (sit ? .16 : 0); S.spRoll = -S.hipRoll * 1.1; const n1 = noise(t * .22, this.seed) - .5, n2 = noise(t * .17, this.seed + 40) - .5; S.headYaw = this.look + n1 * (k > .5 ? .22 : .4) * (1 - r * .7); S.headPitch = this.lookY + n2 * .14 + this.nod + .05 * r * k; S.headRoll = n1 * .06 * (1 - r); S.kneeOut = sit ? .22 : mix(.10, .05, r); S.kneeUp = sit ? .5 : r * .35 * k;
    // arms hang from the shoulder and swing past the hip, elbows point back. running: bent, hands between hip and chest
    const el = [mix(.16, .22, r), -.25, -1]; S.elbow = { L: el, R: el }; S.wrist = .25 * (1 - r); S.fist = mix(.35, .72, r * k); const base = S.hipY - this.leg; for (const s of 'LR') { const sd = s === 'L' ? 1 : -1, sh = this.sh[s], a = this.arm, o = S.handOff[s], q = Math.cos(this.ph + (s === 'L' ? 3.14159 : 0)) * k, b = mix(mix(.10, .20, clamp((v - .6) / 1.1)), 0, 0) * k; const f = Math.max(0, q), bk = Math.max(0, -q);
      const ang = q * mix(.30, .44, clamp((v - .8) / 1)) + .05, len = a * (1.0 - .004 * (1 - k) - .034 * f + .01 * bk); let side = sd * (Math.abs(sh.x) - .012 - .035 * f), y = sh.y - Math.cos(ang) * len + base, z = .012 + Math.sin(ang) * len;
      if (r > .01) { const up = this.leg * 1.02 + .06 + f * .24 - bk * .02, R = [sd * (Math.abs(sh.x) - .01 - .10 * f), up + base, .13 + q * .22]; side = mix(side, R[0], r); y = mix(y, R[1], r); z = mix(z, R[2], r); }
      const h = this.hands?.[s]; if (h) { const e = h(t, this); side = e[0]; y = e[1] * this.tall / 1.6 + (sit ? base : 0); z = e[2]; S.elbow[s] = null; } put(o, side, z); o.y = y; }
    this.body.pose(S);
  }
  // ---- what this person does: walk and run clips, and a list of things to do when standing
  acts(o) { Object.assign(this, { walkC: o.walk || 'm_walk_neutral_01', fastC: o.fast || o.walk || 'm_walk_neutral_03', runC: o.run || 'm_run_neutral_02', idle: o.idle || ['m_idle_neutral_01'], mocap: true }); this.o = blank(); this.gait = Math.random(); this.now = { c: M.c[this.idle[0]], t: Math.random() * 6 }; this.was = null; this.fade = 1; this.gw = 0; this.rw = 0; this.fear = 0; this.see = 0; this.bank = 0; return this; }
  act(name, back = .5) { if (this.now.name === name) return; this.was = this.now; this.now = { c: M.c[name], t: 0, name }; this.fade = 0; this.fk = 1 / back; }
  tick(dt) {
    if (this.fighter) return this.fighter.show(dt);
    if (!this.mocap || this.hands) return this.hold(dt); this.t += dt; const o = this.o, L = this.body.legL, v = this.v / L, W = M.c[this.walkC], F = M.c[this.fastC], Rn = M.c[this.runC];
    // things to do while standing: when one ends, the next begins, softly
    const n = this.now; n.t += dt; if (this.was) { this.was.t += dt; this.fade += dt * (this.fk || 2); if (this.fade >= 1) this.was = null; } if (!this.was && n.t > n.c.dur - .6) { const l = this.idle, k = l[Math.random() * l.length | 0]; this.was = n; this.now = { c: M.c[k], t: 0 }; this.fade = 0; this.fk = 1.8; }
    const gw = this.gw += ((this.v > .10 ? 1 : 0) - this.gw) * Math.min(1, dt * (this.v > .1 ? 9 : 6)), run = this.rw += (smooth(2.15, 2.75, this.v) - this.rw) * Math.min(1, dt * 8); const fast = clamp((v - W.v) / Math.max(.05, F.v - W.v));
    // one beat for all three, so the same foot lands at the same time
    const own = mix(mix(W.v * W.dur, F.v * F.dur, fast), Rn.v * Rn.dur, run), g0 = this.gait; if (this.v > .05) this.gait += dt * clamp(v / own, .45, 2.4); clear(o); const at = c => this.gait + c.hit;
    add(o, W, at(W), gw * (1 - run) * (1 - fast)); if (F !== W) add(o, F, at(F), gw * (1 - run) * fast); if (F === W) add(o, W, at(W), gw * (1 - run) * fast); add(o, Rn, at(Rn), gw * run);
    const s = this.fade * this.fade * (3 - 2 * this.fade); add(o, this.now.c, this.now.t / this.now.c.dur, (1 - gw) * (this.was ? s : 1)); if (this.was) add(o, this.was.c, Math.min(.9999, this.was.t / this.was.c.dur), (1 - gw) * (1 - s));
    if (this.onStep && gw > .5) { const h = Math.floor(this.gait * 2 + .08) - Math.floor(g0 * 2 + .08); if (h > 0) this.onStep(this, run); }
    const S = this.S; this.body.play(o, { names: M.names, x: this.x, z: this.z, yaw: this.yaw, look: this.look, lookY: this.lookY, lean: this.leanF || 0, bank: this.bank, lift: (this.lift || 0) + (this.base || 0), talk: this.mouth(dt) }); if (this.carry) this.body.reach(this.carry(this), this.yaw, this.grip ?? .3);
  }
  // the mouth opens and closes while this person speaks
  mouth(dt) { const t = this.t, o = this.speak > 0 ? Math.max(0, Math.sin(t * 17) * .6 + Math.sin(t * 9.7 + 1) * .5 + Math.sin(t * 27) * .25) * (.4 + .6 * noise(t * 2.3, this.seed)) : 0; if (this.speak > 0) this.speak -= dt; this.jaw = (this.jaw || 0) + (o - (this.jaw || 0)) * Math.min(1, dt * 22); return this.jaw * .16; }
  // people notice you. near: they look. running at them: they start, and step aside
  react(me, dt) {
    if (this.fighter || this.calm) return null;
    const dx = me.x - this.x, dz = me.z - this.z, d = Math.hypot(dx, dz), a = wrap(Math.atan2(dx, dz) - this.yaw), front = Math.abs(a) < 2.0; const want = d < 3.6 && front && (this.t % (9 + this.seed * .07) < 5.5 || d < 1.7 || me.v > 2.4) ? 1 : 0; this.see += (want - this.see) * Math.min(1, dt * (want ? 4.5 : 2)); const base = this.gaze || 0; this.look = base * (1 - this.see) + clamp(a, -1.15, 1.15) * this.see; this.lookY = (this.gazeY || 0) * (1 - this.see) + (this.now.name || /text/.test(this.idle[0]) ? -.28 : -.04) * this.see * (/text/.test(this.idle[0]) ? 1 : .5);
    const vx = Math.sin(me.yaw) * me.v, vz = Math.cos(me.yaw) * me.v, toward = d > .01 ? -(dx * vx + dz * vz) / d : 0; let word = null; if (d < 1.9 && toward > 2.2 && this.fear <= 0 && this.mode !== 'sit') { this.fear = 2.6; const sd = Math.sign(dx * vz - dz * vx) || 1, l = Math.hypot(vx, vz) || 1; this.push = [-vz / l * -sd, vx / l * -sd]; if (this.startle) this.act(this.startle, .22); word = 'run'; } else if (d < .60 && me.v > .5 && this.fear <= 0) { this.fear = 3.2; if (this.sorry && this.mode !== 'sit') this.act(this.sorry, .3); word = 'bump'; }
    if (this.fear > 0) { this.fear -= dt; if (this.push && this.fear > 2.05) { this.x += this.push[0] * dt * 1.25; this.z += this.push[1] * dt * 1.25; } if (this.fear <= 0) this.push = null; } return word;
  }
  turn(to, dt, k = 6) { this.yaw += wrap(to - this.yaw) * Math.min(1, dt * k); }
}
