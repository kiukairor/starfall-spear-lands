// How a fighter moves: sword keys, feet, weight. Side is + to the left, then height, then forward.
import * as T from './lib/three.module.min.js';
import { makeBody, still, katana, swordQ } from './body.js';
import { V, clamp, mix, smooth, noise } from './kit.js';
const K = (G, s, e, o = {}) => ({ G: V(...G), q: swordQ(V(...s).normalize(), V(...e).normalize()), sp: o.sp || [0, .05, 0], hy: o.hy ?? .795, hf: o.hf || 0, hw: o.hw || 0, hd: o.hd || [0, .02], lead: o.lead || 0, off: o.off });
export const P = {
  ready: K([0, .985, .39], [0, .40, .92], [0, -1, .4]),
  readyS: K([0, 1.0, .38], [.02, .36, .93], [0, -1, .4], { hd: [0, .16] }),
  low: K([-.02, .90, .30], [-.10, -.66, .74], [0, -.74, -.66], { hy: .83, hd: [0, .30], sp: [0, .02, 0] }),
  lowH: K([.02, .92, .30], [.08, -.45, .85], [0, -.85, -.45], { hy: .82, sp: [0, .04, 0] }),
  guard: K([.13, 1.24, .42], [-.38, .84, .36], [-.1, -.35, .93], { sp: [.10, .02, 0], hy: .765, hf: -.04 }),
  flick: K([.02, 1.34, .52], [-.62, .66, .42], [.1, -.45, .9], { sp: [-.18, .06, 0], hy: .76, hf: .05 }),
  open: K([.24, 1.40, .20], [.55, .80, -.25], [.2, .1, 1], { sp: [.45, -.20, .08], hy: .77, hf: -.13, hd: [-.1, -.12] }),
  hurt: K([-.12, .98, .32], [-.45, .05, .88], [0, -1, 0], { sp: [-.35, .42, .16], hy: .72, hf: -.10, hd: [.15, .38] }),
  kneel: K([.0, .735, .36], [.02, -.985, .16], [0, .16, .98], { sp: [0, .30, 0], hy: .435, hf: -.02, hd: [0, .52] }),
};
export const A = {
  men: [K([0, 1.70, .10], [0, .60, -.80], [0, .80, .60], { sp: [0, -.12, 0], hy: .81, hf: -.05 }), K([0, 1.53, .42], [0, .80, .60], [0, -.60, .80], { sp: [0, .02, 0], hf: .06, lead: .12 }), K([0, 1.13, .57], [0, .10, .99], [0, -.99, .10], { sp: [0, .17, 0], hy: .745, hf: .12, lead: .22 }), K([0, .86, .46], [0, -.34, .94], [0, -.94, -.34], { sp: [0, .22, 0], hy: .74, hf: .12, lead: .22 })],
  kesaR: [K([-.21, 1.50, .12], [-.28, .82, -.50], [.1, .5, .85], { sp: [-.48, -.06, -.05], hf: -.05, hw: -.18 }), K([-.07, 1.43, .43], [-.42, .60, .68], [.5, -.5, .7], { sp: [-.15, .04, 0], hf: .05, lead: .12 }), K([.06, 1.14, .55], [.12, .10, .99], [.7, -.71, 0], { sp: [.18, .15, .04], hy: .745, hf: .11, lead: .22 }), K([.23, .90, .37], [.74, -.42, .52], [.5, -.45, -.74], { sp: [.44, .20, .07], hy: .74, hf: .11, hw: .15, lead: .22 })],
  kesaL: [K([.21, 1.47, .14], [.36, .80, -.48], [-.1, .5, .86], { sp: [.52, -.05, .05], hf: -.04, hw: .18 }), K([.09, 1.40, .43], [.48, .56, .68], [-.5, -.5, .7], { sp: [.18, .04, 0], hf: .05, lead: .12 }), K([-.04, 1.13, .55], [-.10, .08, .99], [-.7, -.71, 0], { sp: [-.12, .15, -.04], hy: .745, hf: .11, lead: .22 }), K([-.21, .90, .38], [-.72, -.42, .55], [-.5, -.45, -.74], { sp: [-.40, .20, -.06], hy: .74, hf: .11, hw: -.15, lead: .22 })],
  do: [K([-.25, 1.17, .14], [-.78, .30, -.55], [-.5, 0, .85], { sp: [-.62, .02, 0], hy: .765, hf: -.05, hw: -.22 }), K([-.11, 1.15, .44], [-.80, .06, .60], [.6, 0, .8], { sp: [-.22, .05, 0], hy: .75, hf: .06, lead: .14 }), K([.05, 1.12, .55], [.08, .02, 1], [1, 0, -.08], { sp: [.20, .10, 0], hy: .74, hf: .11, lead: .24 }), K([.25, 1.13, .35], [.93, .04, .36], [.36, 0, -.93], { sp: [.55, .10, 0], hy: .74, hf: .10, hw: .2, lead: .24 })],
  tsuki: [K([-.10, 1.04, .13], [.07, .27, .96], [-.4, -.9, 0], { sp: [-.36, .02, 0], hy: .76, hf: -.08, hw: -.12 }), K([-.05, 1.12, .40], [.04, .18, .98], [-.4, -.9, 0], { sp: [-.10, .08, 0], hf: .06, lead: .2 }), K([0, 1.24, .64], [0, .10, 1], [-.4, -.9, 0], { sp: [.12, .16, 0], hy: .73, hf: .15, lead: .30 }), K([0, 1.22, .60], [0, .10, 1], [-.4, -.9, 0], { sp: [.10, .15, 0], hy: .74, hf: .14, lead: .30 })],
};
const cat = (a, b, c, d, t) => V().set(0, 0, 0).addScaledVector(a, -.5 * t + t * t - .5 * t * t * t).addScaledVector(b, 1 - 2.5 * t * t + 1.5 * t * t * t).addScaledVector(c, .5 * t + 2 * t * t - 1.5 * t * t * t).addScaledVector(d, -.5 * t * t + .5 * t * t * t);
const lp = (a, b, t) => ({ G: a.G.clone().lerp(b.G, t), q: a.q.clone().slerp(b.q, t), sp: a.sp.map((x, i) => mix(x, b.sp[i], t)), hd: a.hd.map((x, i) => mix(x, b.hd[i], t)), hy: mix(a.hy, b.hy, t), hf: mix(a.hf, b.hf, t), hw: mix(a.hw, b.hw, t), lead: mix(a.lead, b.lead, t) });
const an = (a, b) => { let d = (b - a) % 6.28319; return d > 3.14159 ? d - 6.28319 : d < -3.14159 ? d + 6.28319 : d; };
export class Fighter {
  static async make(kind) { const f = new Fighter(); f.hero = kind === 'hero'; f.body = await makeBody(kind); f.root = f.body.root; f.blade = katana({ wrap: f.hero ? '#5a1620' : '#161a28' }); f.root.add(f.blade); f.S = still(); f.reset(0, 0, 0); return f; }
  reset(x, z, yaw) { Object.assign(this, { x, z, yaw, vx: 0, vz: 0, act: 'idle', t: 0, base: this.hero ? P.lowH : P.low, breath: Math.random() * 6, push: V(), lam: 9, tempo: 1, kneeling: 0, dead: false, swordFree: null, eyes: 0 }); this.cur = lp(this.base, this.base, 0); this.feet = { L: null, R: null }; this.step = { L: null, R: null }; for (const s of 'LR') { const h = this.home(s, 0); this.feet[s] = { x: h.x, y: 0, z: h.z, yaw: h.yaw, pitch: h.pitch }; } this.body.cloths.forEach(c => c.fresh = true); this.trail = []; this.body.att.forEach(a => a.on = true); }
  dir(a = 0) { return V(Math.sin(this.yaw + a), 0, Math.cos(this.yaw + a)); }
  home(s, lead) { const kn = this.kneeling, L = s === 'L', sx = L ? mix(.125, .15, kn) : mix(-.115, -.13, kn), fz = L ? mix(-.27, -.36, kn) : mix(.25, .20, kn) + lead, c = Math.cos(this.yaw), n = Math.sin(this.yaw); return { x: this.x + sx * c + fz * n, z: this.z - sx * n + fz * c, yaw: this.yaw + (L ? mix(.42, .1, kn) : -.04), pitch: L ? mix(.32, 1.15, kn) : 0 }; }
  play(name, times) { this.act = 'attack'; this.move = name; this.keys = A[name]; this.from = this.cur; this.T = times; this.t = 0; this.done = false; this.lunge = times.lunge ?? .55; }
  hold(name, lam = 14) { this.pose = P[name]; this.lam = lam; }
  update(dt, foe) {
    this.t += dt; this.breath += dt * (1.5 + (this.tired || 0)); let tgt, lam = this.lam, spd = 0;
    if (this.act === 'attack') { const [w, c, f, r] = [this.T.wind, this.T.cut, this.T.follow, this.T.rec], t = this.t, k = this.keys; lam = 60; const at = u => { const i = Math.min(2, Math.floor(u)), q = u - i, o = lp(k[i], k[i + 1], q); o.G = cat(i ? k[i - 1].G : k[0].G, k[i].G, k[i + 1].G, k[Math.min(3, i + 2)].G, q); return o; };
      if (t < w) { const u = t / w, e = this.hero ? 1 - (1 - u) ** 2.4 : smooth(0, .72, u); tgt = lp(this.from, k[0], e); if (!this.hero) lam = 26; } else if (t < w + c) { const u = (t - w) / c; tgt = at(3 * (u * u * .55 + u * .45)); spd = 1; } else if (t < w + c + f) { tgt = k[3]; const u = (t - w - c) / f; tgt = lp(k[3], k[3], 0); tgt.G.y -= .02 * Math.sin(u * 3.14); } else { tgt = lp(k[3], this.pose || this.base, smooth(0, 1, (t - w - c - f) / r)); lam = 22; } const L0 = w * .75, L1 = w + c; if (t > L0 && t < L1) { const u = (t - L0) / (L1 - L0), v = this.lunge / (L1 - L0) * 1.57 * Math.sin(u * 3.14159); this.go(this.dir().multiplyScalar(v), dt); } }
    else tgt = this.pose || this.base;
    const a = 1 - Math.exp(-lam * dt), c = this.cur, b = 1 - Math.exp(-Math.min(lam, 26) * dt); c.G.lerp(tgt.G, a); c.q.slerp(tgt.q, a); for (let i = 0; i < 3; i++) c.sp[i] += (tgt.sp[i] - c.sp[i]) * b; for (let i = 0; i < 2; i++) c.hd[i] += (tgt.hd[i] - c.hd[i]) * b; c.hy += (tgt.hy - c.hy) * b; c.hf += (tgt.hf - c.hf) * b; c.hw += (tgt.hw - c.hw) * b; c.lead += (tgt.lead - c.lead) * b;
    this.x += this.push.x * dt; this.z += this.push.z * dt; this.push.multiplyScalar(Math.exp(-dt * 6)); if (this.x > 5.7) this.x = 5.7; if (this.x < -5.9) this.x = -5.9; if (this.z < -5.3) this.z = -5.3; if (this.z > 6.2) this.z = 6.2;
    this.feetStep(dt); this.solve(dt); return spd;
  }
  go(v, dt) { this.x += v.x * dt; this.z += v.z * dt; this.vx = mix(this.vx, v.x, 1 - Math.exp(-dt * 14)); this.vz = mix(this.vz, v.z, 1 - Math.exp(-dt * 14)); this.moved = true; }
  turn(foe, dt, k = 9) { this.yaw += an(this.yaw, Math.atan2(foe.x - this.x, foe.z - this.z)) * (1 - Math.exp(-k * dt)); }
  feetStep(dt) {
    if (!this.moved) { this.vx *= Math.exp(-dt * 10); this.vz *= Math.exp(-dt * 10); } this.moved = false; const sp = Math.hypot(this.vx + this.push.x, this.vz + this.push.z); const er = {}; for (const s of 'LR') { const h = this.home(s, this.cur.lead); h.x += (this.vx + this.push.x) * .15; h.z += (this.vz + this.push.z) * .15; er[s] = { h, d: Math.hypot(h.x - this.feet[s].x, h.z - this.feet[s].z) + Math.abs(an(this.feet[s].yaw, h.yaw)) * .16 }; }
    const first = er.L.d > er.R.d ? 'LR' : 'RL'; for (const s of first) { const o = s === 'L' ? 'R' : 'L', f = this.feet[s], st = this.step[s], e = er[s]; if (st) { st.t += dt / st.T; const u = clamp(st.t), k = u * u * (3 - 2 * u); f.x = mix(st.x, e.h.x, k); f.z = mix(st.z, e.h.z, k); f.yaw = st.yaw + an(st.yaw, e.h.yaw) * k; f.y = Math.sin(u * 3.14159) * st.h; f.pitch = mix(st.p, e.h.pitch, k) + Math.sin(u * 3.14159) * .18; if (u >= 1) { this.step[s] = null; f.y = 0; this.onStep && this.onStep(f.x, f.z, sp); } } else { f.pitch += (e.h.pitch - f.pitch) * (1 - Math.exp(-dt * 9)); const lim = this.step[o] ? .36 : (sp > .3 ? .13 : .075); if (e.d > lim) this.step[s] = { t: 0, T: clamp(.30 - sp * .038, .13, .30), x: f.x, z: f.z, yaw: f.yaw, p: f.pitch, h: (this.hero ? .055 : .03) + Math.min(.05, sp * .012) }; } }
  }
  solve(dt) {
    const S = this.S, c = this.cur, br = Math.sin(this.breath), kn = this.kneeling; S.x = this.x; S.z = this.z; S.yaw = this.yaw; const vf = this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw), vs = this.vx * Math.cos(this.yaw) - this.vz * Math.sin(this.yaw), bob = Math.max(this.feet.L.y, this.feet.R.y);
    S.hipX = clamp(vs * .012, -.04, .04) + (this.step.L ? -.012 : this.step.R ? .012 : 0); S.hipY = c.hy + br * .004 - bob * .15 - Math.min(.03, Math.hypot(this.vx, this.vz) * .008); S.hipZ = c.hf; S.hipYaw = c.hw + mix(-.10, 0, kn); S.hipPitch = .03; S.hipRoll = 0; S.spYaw = c.sp[0] + .08; S.spPitch = c.sp[1] + br * .010 + clamp(vf * .022, -.08, .10); S.spRoll = c.sp[2] - clamp(vs * .02, -.06, .06); S.headYaw = c.hd[0]; S.headPitch = c.hd[1] + br * .006; S.headRoll = S.spRoll * .4; S.kneeUp = mix(0, -.5, kn); S.kneeOut = mix(.20, .08, kn); S.feet = this.feet;
    const yq = new T.Quaternion().setFromAxisAngle(V(0, 1), this.yaw), sw = this.body.sword, w = V(noise(this.breath * .7, 1) - .5, noise(this.breath * .6, 5) - .5, 0).multiplyScalar(.010 + (this.tired || 0) * .006); sw.G.copy(c.G).add(w); sw.G.y += br * .005 + (c.hy - .795) * .55 * (1 - kn); sw.G.z += c.hf * .7; sw.G.applyQuaternion(yq); sw.G.x += this.x; sw.G.z += this.z; const q = yq.clone().multiply(c.q); sw.s.set(0, 0, 1).applyQuaternion(q); sw.e.set(0, -1, 0).applyQuaternion(q); S.hold = { L: 1, R: 1 };
    this.body.pose(S); this.blade.position.copy(sw.G); this.blade.quaternion.copy(q); this.blade.updateMatrixWorld(); const u = this.blade.userData; this.tip = u.tip.clone().applyMatrix4(this.blade.matrixWorld); this.mid = u.mid.clone().applyMatrix4(this.blade.matrixWorld);
  }
}
