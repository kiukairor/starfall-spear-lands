// Place 1: the old town. The street itself is in town.js; here: who stands where, where one may walk, what the camera does.
import * as T from './lib/three.module.min.js';
import { makeTown, SUN, at, where } from './town.js'; import { V, clamp, mix, smooth } from './kit.js';
const face = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
export default { name: 'Old town', line: 'The rain has just stopped. Your class is waiting at the museum, down the street.', goal: 'The museum. The story starts behind this door.',
  async make(renderer, scene, Q) { const W = await makeTown(renderer, scene, Q); W.SUN = SUN; return W; },
  start: { ...(p => ({ x: p.x, z: p.z, yaw: p.h + .10 }))(at(1.2, -.35)) },
  title(t) { const p = at(-2.3 + Math.sin(t * .06) * .35, -1.25 + Math.sin(t * .09) * .14), q = at(16, .55); return { p: V(p.x, 1.28 + .03 * Math.sin(t * .13), p.z), q: V(q.x, 2.35, q.z), f: 41, ap: .16 }; },
  goalAt: W => W.door, goalR: 2.6,
  free(p, W) { const q = where(p.x, p.z, -p.z), lim = q.s > 21.6 && q.s < 29.2 ? [-7.4, 2.45] : [-2.45, 2.45]; let l = clamp(q.l, ...lim), s = clamp(q.s, -8, 70); for (const [a, b, r] of W.solid) { const d = Math.hypot(s - a, l - b), R = r + .24; if (d < R && d > 1e-4) { s = a + (s - a) / d * R; l = b + (l - b) / d * R; } } const e = at(s, l); p.x = e.x; p.z = e.z; },
  eye(w) { const q = where(w.x, w.z, -w.z), open = q.s > 21.8 && q.s < 29, c = clamp(q.l, open ? -7.4 : -2.62, 2.62); if (c !== q.l) { const e = at(q.s, c); w.x = e.x; w.z = e.z; } },
  people(W, { girl, boy, tee, teacher, old, blazer, vest }, me) {
    const set = (p, s, l) => { const e = at(s, l); p.x = e.x; p.z = e.z; }; set(teacher, 34.6, -1.35); set(girl, 33.4, .35); set(boy, 34.5, .75); set(tee, 35.7, .30); teacher.yaw = face(teacher, boy); for (const p of [girl, boy, tee]) p.yaw = face(p, teacher);
    teacher.hands = { R: t => { const a = smooth(-.2, .5, Math.sin(t * .8)); return [-.24 - .06 * a, mix(.86, 1.16, a) + .03 * Math.sin(t * 3.1), .10 + .24 * a]; } }; tee.hands = { R: () => [-.075, 1.10, .27] }; tee.nod = .34; tee.phone.visible = true;
    const sit = (p, i) => { const q = W.seats[i]; p.x = q.x; p.z = q.z; p.yaw = q.h; p.mode = 'sit'; }; sit(blazer, 0); sit(vest, 1); for (const p of [blazer, vest]) p.hands = { L: () => [.13, 1.02, .30], R: (t, q) => { const a = smooth(.80, .98, Math.sin(t * .28 + q.seed)); return [mix(-.13, -.05, a), mix(1.02, 1.28, a), mix(.32, .20, a)]; } };
    let ps = 9, d = 1; { const e = at(9, .9); old.x = e.x; old.z = e.z; old.yaw = e.h; } old.v = 1.12; old.think = (p, dt) => { const nx = ps + d * 1.6, goal = at(nx, mix(.75, 1.65, smooth(21, 26, nx))); if (ps > 60) d = -1; if (ps < 4) d = 1; p.v += ((Math.hypot(me.x - p.x, me.z - p.z) < 1.3 ? 0 : 1.12) - p.v) * Math.min(1, dt * 4); p.turn(face(p, goal), dt, 3); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; ps = where(p.x, p.z, ps).s; }; } };
