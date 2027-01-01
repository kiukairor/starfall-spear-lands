// The very beginning: the walk with Papi through the old town, to the door of the museum. It is before 4:12: people move, nothing has stopped yet.
// The street is the one of street.js (town.js). Nothing of the later visit is here: no stopped people, no shops, no cat, no cup.
import * as T from './lib/three.module.min.js'; import street from './street.js'; import { at, where } from './town.js'; import { V, clamp } from './kit.js';
const face = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// the talk: two parts. The second one waits until the museum can be seen
const TALK1 = [['Papi', 'I wanted to show you something.'], ['You', 'A surprise? Is it something to eat?'], ['Papi', 'No.'], ['You', 'A go-kart track? ... A pool with a slide?'], ['Papi', 'Better. It’s old, it’s quiet, and you mustn’t touch anything.'], ['You', 'Papi. That’s not better. That’s the opposite of better.']];
const TALK2 = [['You', 'Wait. That big grey house with the banners ...'], ['You', 'It’s a MUSEUM. Papi! It’s the holidays!'], ['Papi', 'A porcelain museum. The finest cups in the world were made in this town.'], ['You', 'Cups. ... OK. But I want to see the cellar.'], ['Papi', 'We’ll see how things go.'], ['You', 'You ALWAYS say that.']];
// The clock of the watchmaker is a painted dial that says 4:12 (the later visit). Here it is earlier and it runs: a dial of our own in front of each of its two faces
function runClock(W, scene) { if (!W.clock) return; const h = at(where(W.clock.x, W.clock.z, 30).s).h, white = new T.MeshStandardMaterial({ color: 0xf3f0e6, roughness: .6 }), ink = new T.MeshStandardMaterial({ color: 0x1a1a1c, roughness: .5 }), hands = [];
  for (const sd of [1, -1]) { const g = new T.Group(); g.position.set(W.clock.x + Math.sin(h) * .078 * sd, W.clock.y, W.clock.z + Math.cos(h) * .078 * sd); g.rotation.y = h + (sd > 0 ? 0 : Math.PI); g.add(new T.Mesh(new T.CircleGeometry(.305, 40), white)); for (let i = 0; i < 12; i++) { const m = new T.Mesh(new T.BoxGeometry(.012, .045, .002), ink), a = i / 12 * 6.283; m.position.set(Math.sin(a) * .262, Math.cos(a) * .262, .002); m.rotation.z = -a; g.add(m); } hands.push([[.15, .026], [.235, .016], [.26, .006]].map(([l, w], i) => { const p = new T.Group(), m = new T.Mesh(new T.BoxGeometry(w, l, .003), ink); m.position.set(0, l / 2 - .03, .004 + i * .003); p.add(m); g.add(p); return p; })); scene.add(g); }
  W.up.push(t => { const sec = 38 * 60 + 20 + t; for (const [a, b, c] of hands) { a.rotation.z = -(3 + sec / 3600) / 12 * 6.283; b.rotation.z = -sec / 3600 * 6.283; c.rotation.z = -Math.floor(sec) / 60 * 6.283; } }); }   // twenty to four, and the second hand ticks
export default { ...street, name: 'The walk with Papi', line: 'The very beginning. A summer day in the old town of Limoges. Papi wants to show you something.', goal: '', bell: false, goalAt: () => null, goalR: 1,
  async make(renderer, scene, Q) { const W = await street.make(renderer, scene, Q); runClock(W, scene); return W; },
  start: { ...(p => ({ x: p.x, z: p.z, yaw: p.h }))(at(1.2, .45)) },
  title(t) { const p = at(-3.0 + Math.sin(t * .06) * .25, .95 + Math.sin(t * .09) * .12), q = at(15, -.1); return { p: V(p.x, 1.66 + .03 * Math.sin(t * .13), p.z), q: V(q.x, 1.72, q.z), f: 41, ap: .05, focus: 4.4 }; },   // behind the two, over their shoulders, down the street
  people(W, { girl, boy, tee, teacher, old, blazer, vest }, me) {
    const set = (p, s, l) => { const e = at(s, l); p.x = e.x; p.z = e.z; p.yaw = e.h; }, D = W.doorS = where(W.door.x, W.door.z, 34.7).s;
    set(old, 1.2, -.45);   // Papi, on the left of the hero
    set(teacher, D + 2.6, -1.45); set(girl, D + 3.7, -.8); set(boy, D + 3.9, -1.9); set(tee, D + 2.9, -.2); for (const p of [girl, boy, tee]) p.yaw = face(p, teacher); teacher.yaw = face(teacher, girl);   // the group of the course waits beside the door, not in front of it
    { const q = W.seats[0]; Object.assign(blazer, { x: q.x, z: q.z, yaw: q.h, mode: 'sit' }); blazer.idle = ['f_sit_table_idle_neutral_01', 'f_sit_table_gestic_shrug_01']; }
    // somebody walks up and down the street, on the right, and lets the two pass
    let ps = 46, d = -1; set(vest, 46, 1.2); vest.v = 1.15; vest.think = (p, dt) => { const goal = at(ps + d * 1.6, 1.2); if (ps > 58) d = -1; if (ps < 6) d = 1; const near = Math.min(Math.hypot(me.x - p.x, me.z - p.z), Math.hypot(old.x - p.x, old.z - p.z)); p.v += ((near < 1.15 ? 0 : 1.15) - p.v) * Math.min(1, dt * 4); p.turn(face(p, goal), dt, 3); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; ps = where(p.x, p.z, ps).s; };
    // Papi walks beside the hero, at the hero's pace. He never walks back: if the hero stays behind, he waits and looks round
    let side = -1, qs = 1.2, hs = 1.2, jam = 0; const S = W.papi = { hs: 1.2, ps: 1.2, gap: 0 };
    old.think = (p, dt) => {
      const h = where(me.x, me.z, hs), q = where(p.x, p.z, qs); hs = h.s; qs = q.s; if (h.l < -1.2) side = 1; else if (h.l > -.5) side = -1;
      const behind = hs < qs - .7, ts = clamp(hs + .1, qs, D - .6), tl = behind ? q.l : clamp(h.l + side * .85, -2.1, 2.1), t = at(ts, tl), dist = Math.hypot(t.x - p.x, t.z - p.z), fwd = Math.max(0, Math.cos(wrap(me.yaw - at(hs).h)) * me.v);
      const go = !behind && dist > (p.v > .05 ? .12 : .32), want = go ? clamp(fwd + (dist - .35) * 1.5, .5, dist > 2.5 ? 1.95 : 1.6) : 0; p.v += (want - p.v) * Math.min(1, dt * 5); if (p.v < .04) p.v = 0;
      p.turn(go ? (dist > .45 ? face(p, t) : at(qs).h) : behind && Math.hypot(me.x - p.x, me.z - p.z) > 1.2 ? face(p, me) : at(qs).h, dt, go ? 4 : 2.4); const ox = p.x, oz = p.z; p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt;
      // not through a bench, a person or the hero
      let w = where(p.x, p.z, qs), s = w.s, l = clamp(w.l, -2.25, 2.25); const vq = where(vest.x, vest.z, s); for (const [a, b, r] of [...W.solid, [vq.s, vq.l, .3], [h.s, h.l, .42]]) { const e = Math.hypot(s - a, l - b), R = r + .3; if (e < R && e > 1e-4) { s = a + (s - a) / e * R; l = b + (l - b) / e * R; } } l = clamp(l, -2.3, 2.3); const e = at(s, l); p.x = e.x; p.z = e.z;
      // he wants to walk and does not get on: try the other side of the hero
      if (go && Math.hypot(p.x - ox, p.z - oz) < p.v * dt * .3 && p.v > .4) { jam += dt; if (jam > 1.2) { jam = 0; side = -side; } } else jam = Math.max(0, jam - dt);
      S.hs = hs; S.ps = qs; S.gap = hs - qs;
    };
  },
  async begin(W, { say, goal, tip, me, crew, live, wait }) {
    const papi = crew.old, S = W.papi, D = W.doorS, talk = L => say(L).then(() => live() || new Promise(() => { })), until = f => new Promise(ok => { const g = () => { if (f()) { W.up.splice(W.up.indexOf(g), 1); ok(); } }; W.up.push(g); });
    W.voices = { Papi: papi }; papi.mine = { run: ['Papi: Run, run. I’ll catch up with you in ten years.', 'Papi: Slowly, my boy. My knees can’t follow you.'], bump: ['Papi: There you are. Hold my arm a little.'] };
    let talking = 0, still = 0, away = 0, said = 0, done = 0, late = 0; const near = () => Math.hypot(me.x - W.door.x, me.z - W.door.z) < 2.4;
    W.acts = [{ at: W.door, r: 2.4, label: 'Go in', when: () => done && (S.ps > D - 6 || late > 6), to: 'museum' }];
    W.up.push((_, dt) => { if (!live()) return; if (done) { if (near()) late += dt; goal(S.ps > D - 6 || late > 6 ? 'Go into the museum' : near() ? 'Wait for Papi at the door' : 'Go to the door of the museum'); return; }
      papi.fear = talking ? Math.max(papi.fear || 0, .3) : papi.fear; still = me.v < .1 ? still + dt : 0; away = S.gap < -4 ? away + dt : 0; said -= dt; if (talking || said > 0) return;
      if (away > 4) { said = 14; away = 0; tip('Papi: This way. It’s not far.', 3); } else if (still > 10) { said = 16; still = 0; tip('Papi: Take your time. My knees say thank you.', 3.4); } });
    goal('Walk with Papi'); await wait(3.4); if (!live()) return;
    talking = 1; await talk(TALK1); talking = 0; await until(() => S.hs > 21.5); if (!live()) return; await wait(.4);
    talking = 1; await talk(TALK2); talking = 0; done = 1;
  } };
