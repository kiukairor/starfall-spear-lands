// Voss's people, for every place. He knows what ARIA knows: the area, never the exact spot. So he sends people who search, and they have no idea what for.
// The running idea, the same everywhere: THE CLOSED HELMET STAYS ON, and over it they wear what they think the locals wear. They are a little stupid, never cruel, and they obey rules: they queue, they pay, they say sorry.
// A place uses four things of this file:
//   undercover(Person, { look, a, b, c, hat, pack })   one of them, dressed for the place
//   search(W, tools, { who, paths, at, lines, seen })   a group that looks for something: where they walk, how far they see, what they say, what happens when they see him
//   group.noise(x, z) / group.send(points, then)        how they are tricked: they run to every noise, and they go where they are sent, in a line
//   brawl(W, tools, { who, room, arms })                a fight, for a place that wants one. A place without a fight simply does not call it
// and vossMan / sawVoss for Voss himself, far away. The lines of a place stay in the file of that place (voices.py reads them there).
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, Build, canvas, pic } from './kit.js';
import { driver } from './drivers.js';
import { Fighter, bare, lay } from './fighter.js';
import { Fight } from './fight.js';
import { give } from './hands.js';
import { cape } from './ice-kit.js';

const TAU = 6.28319, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide, ...o });
const mesh = (b, o) => { const e = b.mesh(std(o)); e.castShadow = e.receiveShadow = true; return e; };

// ---- clothes over the black suit. A place can give its own list of numbers for dress.js instead of a name
export const LOOKS = {
  beach: { print: 1, short: 1, coat: .50, flare: .030, sleeve: .045, loose: .02, edge: .001 },
  hike: { plain: 1, coat: .515, flare: .022, sleeve: .030, loose: .028, edge: .06, dirt: .25 },
  city: { plain: 1, coat: .30, flare: .05, sleeve: .03, loose: .03, edge: .1, dirt: .1 } };

// a hat that sits on the helmet. brim: how wide, droop: how much it hangs, tall: the crown, wave: straw is never flat, band: a ribbon or null
// straw hat: {}; bucket hat: { c, brim: .085, droop: .075, tall: .095, wave: 0, band: null }; a town hat: { c, brim: .07, droop: .012, tall: .12, wave: 0 }
export function hat(top, o = {}) {
  const { c = [.66, .49, .25], band = [.72, .06, .04], brim = .155, droop = .030, tall = .115, wave = .012, rough = .95 } = o, b = new Build(), y = top - .075;
  b.color(...c).sheet(56, 16, (u, v) => { const a = u * TAU, k = v < .55 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - .55) / .45) ** 2)); return [Math.sin(a) * .152 * k, y + tall * Math.min(1, v / .7) + .0022 * Math.sin(v * 70), .012 + Math.cos(a) * .180 * k]; }, 1, 1);
  b.sheet(64, 12, (u, v) => { const a = u * TAU, o2 = brim * v, w = wave * Math.sin(a * 3 + 1) * v; return [Math.sin(a) * (.150 + o2), y + .004 - droop * v * v - droop * .6 * v + w + .0018 * Math.sin(v * 50), .012 + Math.cos(a) * (.178 + o2)]; }, 1, 1);
  if (band) b.color(...band).sheet(56, 2, (u, v) => { const a = u * TAU; return [Math.sin(a) * .1555, y + .008 + v * .034, .012 + Math.cos(a) * .1835]; }, 1, 1);
  return mesh(b, { roughness: rough }); }

// a rucksack that is much too big, with a rolled mat on top and a tin cup
export function pack(top, c = [.62, .30, .05]) {
  const b = new Build(), y = top - .52, z = -.215;
  b.color(...c).sheet(20, 14, (u, v) => { const a = u * TAU, r = .5 + .5 * Math.max(0, Math.sin(v * 3.1416)) ** .45; return [Math.sin(a) * .165 * r, y - .23 + v * .50, z + Math.cos(a) * .105 * r]; }, 1, 1, true);
  b.color(c[0] * .55, c[1] * .55, c[2] * .55).sheet(14, 6, (u, v) => { const a = u * 3.1416 - 1.5708; return [Math.sin(a) * .11, y - .16 + v * .20, z - .10 - Math.cos(a) * .035]; }, 1, 1);
  b.color(.16, .30, .46).tube([V(-.21, y + .31, z), V(.21, y + .31, z)], .062, 12);
  for (const s of [-1, 1]) b.color(.05, .05, .055).tube([V(s * .105, y + .22, z + .07), V(s * .125, y + .30, z + .19), V(s * .130, y + .22, z + .335), V(s * .120, y + .06, z + .345)], .013, 6);
  b.color(.70, .71, .72).at(.17, y - .12, z - .02).turn([[.001, 0], [.034, 0], [.038, .07], [.036, .072]], 12, 1, 1).at();
  return mesh(b, { roughness: .9 }); }

// one of Voss's people. look: 'beach' | 'hike' | 'city' or numbers for dress.js. a, b, c: the three colours of the cloth. hat: {} for hat(), or a function (top) => mesh. pack: a colour
export async function undercover(Person, o = {}) {
  const L = typeof o.look === 'string' ? LOOKS[o.look] : o.look || LOOKS.beach, more = { ...L }; for (const k of ['a', 'b', 'c', 'legs']) if (o[k]) more[k] = o[k];
  const p = await driver(Person, o.stripe || [.62, .03, .03], more);
  if (o.hat) p.body.stick(typeof o.hat === 'function' ? o.hat(p.top) : hat(p.top, o.hat), 'Head');
  if (o.pack) p.body.stick(pack(p.top, o.pack), 'Spine2');
  p.root.visible = false; p.calm = true; return p; }

// ---- a group that searches. It does not know the place, so it walks its small round and talks.
// g: { who: [person, ...], paths: [[[x, z], ...], ...], at: [[x, z, yaw], ...]       where each of them walks and where he begins
//      sight: 6.5, cone: .95, close: 1.7, run: 3.6, hear: 11                          how they notice him: metres ahead, half angle, always, when he runs; how far they hear a noise
//      lines: [[[who, words], ...], ...], ask: [[who, words]]                         what they say while they search (one after the other), and when they have heard something
//      near: 12                                                                       from how far he hears them
//      seen: async g => { }                                                           what happens when they have seen him: a talk, a fight, a walk back. The place decides
//      ok: () => true                                                                 the place can say: not now }
// It gives back the same g with: put() everybody back to his place, noise(x, z, seconds) they run there, send([[x, z], ...], then) they walk away in a line,
// blind = 1 they see nothing, down = 1 they are out, show(on), stop()
export function search(W, t, g) {
  const { me, say, live, easy } = t, quiet = () => !/on/.test(document.getElementById('say').className);
  g = Object.assign({ sight: 6.5, cone: .95, close: 1.7, run: 3.6, hear: 11, near: 12, vary: 3, pace: .62, hurry: 1.25, lines: [], s: 0, n: 0, t: 2, on: 1, blind: 0, down: 0, ok: () => true }, g);
  g.put = () => { g.s = 0; g.t = 2; g.to = null; g.nt = 0; g.away = null; g.who.forEach((p, i) => { const a = g.at[i]; lay(p, 0); Object.assign(p, { x: a[0], z: a[1], yaw: a[2], v: 0, asleep: 0, fallen: 0, calm: true, think: null, hands: null, mode: 'stand', look: 0 }); p.wi = 0; p.rest = 1 + i * 1.3; p.base = W.height ? W.height(p.x, p.z) : 0; }); return g; };
  g.show = on => { g.on = on ? 1 : 0; for (const p of g.who) p.root.visible = !!on; return g; };
  g.noise = (x, z, s = 7) => { if (g.down || !g.on || g.away || Math.min(...g.who.map(p => Math.hypot(p.x - x, p.z - z))) > g.hear) return false; g.to = { x, z }; g.nt = s; g.s = 0; return true; };
  g.send = (P, then) => { g.away = { P, then, t: 0 }; g.to = null; g.s = 0; g.who.forEach(p => { p.wi = 0; }); };
  g.dist = () => Math.min(...g.who.map(p => Math.hypot(p.x - me.x, p.z - me.z)));
  const walk = (p, to, want, dt) => { const d = Math.hypot(to.x - p.x, to.z - p.z); if (d < .3) want = 0; if (want) p.turn(Math.atan2(to.x - p.x, to.z - p.z), dt, 3); p.v += clamp(want - p.v, -2.5 * dt, 1.6 * dt); if (p.v < .03 && !want) p.v = 0; p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; if (W.height) p.base = W.height(p.x, p.z); return d; };
  const tick = (_, dt) => {
    if (!live()) { W.up.splice(W.up.indexOf(tick), 1); return; } if (!g.on || g.down || W.still) return; dt = Math.min(dt, .05);
    // they have been sent away: one behind the other, as one walks when one obeys rules
    if (g.away) { const A = g.away; A.t += dt; let there = 0; g.who.forEach((p, i) => { if (p.asleep || p.fighter) { there++; return; } if (A.t < i * 1.1) { p.v = Math.max(0, p.v - 3 * dt); return; } const q = A.P[p.wi]; if (!q) { p.v = 0; there++; return; } if (walk(p, { x: q[0], z: q[1] }, g.hurry, dt) < .45) p.wi++; }); if (there >= g.who.length) { g.away = null; A.then?.(g); } return; }
    if (g.nt > 0 && (g.nt -= dt) <= 0) g.to = null;
    g.who.forEach((p, i) => { if (p.fighter || p.asleep) return; if (W.hold) { p.v = Math.max(0, p.v - 4 * dt); return; } const P = g.paths[i], N = g.to;
      if (g.s > .35 && !N) { p.v = Math.max(0, p.v - 3 * dt); p.turn(Math.atan2(me.x - p.x, me.z - p.z), dt, 2.2); return; }
      if (N) { walk(p, { x: N.x + (i ? -.6 : .5), z: N.z + (i ? -.4 : .3) }, g.hurry, dt); return; }
      if (p.rest > 0) { p.rest -= dt; p.v = Math.max(0, p.v - 2.5 * dt); if (P[p.wi][2] != null) p.turn(P[p.wi][2], dt, 2); return; }
      if (walk(p, { x: P[p.wi][0], z: P[p.wi][1] }, g.pace, dt) < .35) { p.rest = (P[p.wi][3] ?? 1.6) + Math.random() * g.vary; p.wi = (p.wi + 1) % P.length; } });
    if (W.hold || W.fight || !g.ok()) return;
    if (g.dist() < g.near && quiet() && (g.t -= dt) < 0 && g.n < g.lines.length) { g.t = 9; const n = g.n++; say(g.lines[n]).then(() => live() && g.said?.(n)); }
    if (g.blind) return;
    // do they see him? In front of them a few metres, behind them only when he comes very near or runs
    let k = 0; for (const p of g.who) { if (p.asleep) continue; const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - p.yaw)), R = g.sight * (easy?.() ? .75 : 1);
      if (d < g.close || d < R && a < g.cone && (d < 2 || !W.map?.sight || W.map.sight(p.x, p.z, me.x, me.z) >= 1) || me.v > 2.4 && d < g.run) k = Math.max(k, d < 3 ? 1.7 : .8); }
    const was = g.s; g.s = clamp(g.s + dt * (k || -.45)); if (was < .3 && g.s >= .3 && !(g.asked > 0) && g.ask) { g.asked = 14; if (quiet()) say(g.ask); } g.asked = (g.asked || 0) - dt;
    if (g.s >= 1) { g.s = 0; Promise.resolve(g.seen?.(g)).catch(e => console.error(e)); } };
  W.up.push(tick); g.stop = () => { const i = W.up.indexOf(tick); if (i >= 0) W.up.splice(i, 1); g.show(0); };
  return g.put(); }

// ---- something that flies: a stone, a coconut. from and to are points, to may move. Gives a promise that ends when it lands
export function lob(W, scene, thing, from, to, o = {}) {
  const T1 = o.T ?? .16 + Math.hypot(to.x - from.x, to.z - from.z) * .040, arc = o.arc ?? 1.7; let u = 0; thing.visible = true; if (!thing.parent) { scene.add(thing); W.soft?.push(thing); }
  return new Promise(ok => { const f = (t, dt) => { u = Math.min(1, u + dt / T1); thing.position.set(mix(from.x, to.x, u), mix(from.y, to.y, u) + arc * 4 * u * (1 - u), mix(from.z, to.z, u)); thing.rotation.set(t * 14, t * 9, 0); if (u >= 1) { W.up.splice(W.up.indexOf(f), 1); if (!o.stay) thing.visible = false; ok(); } }; W.up.push(f); }); }

// ---- a fight with what lies around. It is the fight of the beach of La Réunion, for every place. The ground need not be flat (W.height).
// o: { who: [person, ...], room: [x0, x1, z0, z1], own: the weapon of the hero or nothing (two fists), arms: [() => weapon, ...],
//      style: [{ wind, rec, calm, moves, open }, ...], life: [1, ...], duo: both at once, tough: they have learned, floor: 'gravel', hint: words }
// true if he has won. In testing mode nobody loses (fight.js). Afterwards: floor(W, person) lays a beaten one down
export async function brawl(W, t, o) {
  const { me, snd, live, tip, touch, easy, input, high, fade } = t, scene = me.root.parent, h = (x, z) => W.height ? W.height(x, z) : 0, L0 = o.who, R = o.room, own = o.own || bare();
  const y0 = h(clamp(me.x, R[0], R[1]), clamp(me.z, R[2], R[3])), stage = new T.Group(); stage.position.y = y0; scene.add(stage);
  me.x = clamp(me.x, R[0] + .4, R[1] - .4); me.z = clamp(me.z, R[2] + .4, R[3] - .4);
  L0.forEach((p, i) => { const dx = p.x - me.x, dz = p.z - me.z, l = Math.hypot(dx, dz) || 1; if (l < 2.5) { const a = Math.atan2(dx, dz) + (i ? .5 : -.5); p.x = me.x + Math.sin(a) * 2.8; p.z = me.z + Math.cos(a) * 2.8; } p.x = clamp(p.x, R[0], R[1]); p.z = clamp(p.z, R[2], R[3]); p.yaw = Math.atan2(me.x - p.x, me.z - p.z); p.look = 0; p.v = 0; p.carry = null; });
  me.yaw = Math.atan2(L0[0].x - me.x, L0[0].z - me.z); for (const p of [me, ...L0]) { p.base = 0; p.leanF = 0; }
  const A = new Fighter(me, true, own), L = L0.map((p, i) => { const f = new Fighter(p, false, o.arms[i]()); f.st = { wind: .84, rec: .76, calm: 1.1, moves: ['men', 'kesaR'], open: 1.35, ...(o.style?.[i] || {}) }; f.max = Math.max(1, o.life?.[i] ?? 1); if (o.tough) { f.tough = 1; f.st.wind *= 1.08; } if (own.userData.bare) f.blade.userData.stance = 'high'; f.reset(p.x, p.z, p.yaw); f.room = R; f.map = W.map; p.fighter = f; return f; });
  A.room = R; A.map = W.map; A.reset(me.x, me.z, me.yaw); A.onStep = () => snd.step(.4, o.floor || 'gravel'); me.fighter = A;
  const shot = W.shot = { p: null, q: null, f: 44, ap: .012, focus: 4, soft: 1, k: 30 }; document.body.classList.add('fight'); W.hold = 1; snd.wake?.();
  const S2 = Object.create(snd); S2.knock = k => A.blade.userData.bare ? (snd.noiseHit?.(200, .8, .34 * k, .13, 'lowpass'), snd.noiseHit?.(1300, 1.1, .07 * k, .05)) : snd.knock(k);
  const F = new Fight({ high, me: A, foes: L, scene: stage, snd: S2, tip, shot, ko: true, wood: true, duo: o.duo ?? L.length > 1, easy, y0,
    eye: p => { const e = F.foe, dx = e.x - A.x, dz = e.z - A.z, g = Math.hypot(dx, dz) || 1, k = 1.35 * (1 - smooth(1.2, 3.0, g)); p.x += -dz / g * k + dx / g * k * .75; p.z += dx / g * k + dz / g * k * .75; const f = W.map?.sight ? W.map.sight(A.x, A.z, p.x, p.z) : 1; if (f < 1) { const q = Math.max(.4, f - .1); p.x = A.x + (p.x - A.x) * q; p.z = A.z + (p.z - A.z) * q; } },
    onDown: () => tip('One. The other one is still there.', 2.2) });
  { const k = F.fx.sparks; F.fx.sparks = (p, d, n, q) => k(p, d, A.blade.userData.bare ? 0 : Math.min(n, 8), q * .7); }
  W.fight = F; tip(o.hint || (touch ? 'Guard at the last moment, then strike.' : own.userData.bare ? 'Your fists: go near, then J or click. K: guard at the last moment. Space: dodge.' : 'J or click: strike. K: guard at the last moment. Space: dodge.'), 7);
  // a robot that fights, for tests (W.robotGo), and one that does nothing (W.robotLose)
  const bot = w => { const m = F.me, f = F.foe, g = F.dist(), n = F.in, B = F.foes.find(q => !q.down && q.act === 'attack' && q.t < q.T.wind + q.T.cut && Math.hypot(q.x - m.x, q.z - m.z) < 3.4); w.c = (w.c || 0) - .016; n.guard = !!(B && B.t > B.T.wind - .10); if (!B && w.c < 0 && g < (m.blade.userData.bare ? 1.9 : 2.3) && ['idle', 'guard'].includes(m.act)) { w.c = f.weak || f.act === 'open' ? .22 : .7; n.strike = .22; } return [0, B ? 0 : g > (m.blade.userData.bare ? 1.35 : 1.9) ? 1 : 0]; };
  let yb = y0; const w = {}, res = await new Promise(done => { let end = 0; const run = (_, dt) => { if (W.fight !== F) { W.up.splice(W.up.indexOf(run), 1); return; }
    F.tick(dt, W.robotGo && !W.robotLose ? bot(w) : W.robotLose ? [0, 0] : input());
    for (const q of [A, ...L]) { const r = q.p.root.position, y = h(q.x, q.z); if (q.down && q.fall && !q.kneel) r.y += y; else r.y = y; }
    for (const e of F.lost || []) if (!e.set) { e.set = 1; e.position.y = h(e.position.x, e.position.z) + .035 - y0; }
    yb += (h(A.x, A.z) - yb) * Math.min(1, dt * 5); shot.p.y += yb; shot.q.y += yb; if (!end && F.over > (F.won ? 2.0 : 1.7)) { end = 1; done(F.won); } }; W.up.push(run); F.run = run; });
  if (!live()) return new Promise(() => { }); await fade(1, .35); { const i = W.up.indexOf(F.run); if (i >= 0) W.up.splice(i, 1); }
  W.fight = null; F.close(); for (const q of [A, ...L]) { q.leave(); q.p.root.position.set(0, 0, 0); q.p.base = h(q.x, q.z); } scene.remove(stage); document.body.classList.remove('fight'); me.act('m_idle_neutral_01', .05);
  return res; }
// a beaten one lies on his back and looks at the sky
export function floor(W, p) { const h = W.height ? W.height(p.x - Math.sin(p.yaw) * .8, p.z - Math.cos(p.yaw) * .8) : 0; p.idle = ['m_idle_neutral_01']; p.act('m_idle_neutral_01', .05); p.v = 0; p.asleep = 1; p.think = null; p.carry = null; lay(p, 1, 0); p.root.position.y += h; }

// ---- Voss himself: far away, in his fine coat, looking at a watch of porcelain. Nobody reaches him, and he says nothing.
// vossMan(Person) in cast(); far(W, voss, x, z, yaw) puts him somewhere; sawVoss('place') counts it.
export async function vossMan(Person) {
  const p = await Person.make('v1'); p.acts({ walk: 'm_walk_neutral_01', idle: ['m_idle_neutral_01'] });
  const coat = pic(canvas(256, 256, (g, w) => { g.fillStyle = '#12141b'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(Math.random() * w, Math.random() * w, 2, 1); } g.fillStyle = '#7a1420'; g.fillRect(0, 0, 14, w); g.fillRect(w - 14, 0, 14, w); g.fillStyle = '#b8923e'; g.fillRect(14, 0, 3, w); g.fillRect(w - 17, 0, 3, w); }));
  p.coat = p.body.cape || cape(p.body, coat, .32);
  const b = new Build(); b.color(1.25, 1.22, 1.15).turn([[.001, .010], [.026, .010], [.030, .004], [.030, -.004], [.026, -.010], [.001, -.010]], 20, 1, 1); b.color(.75, .56, .18).turn([[.029, .006], [.034, 0], [.029, -.006]], 20, 1, 1).tube([V(0, 0, -.03), V(.01, -.02, -.06), V(.0, -.07, -.08)], .003, 5);
  p.watchO = mesh(b, { roughness: .25 }); p.root.visible = false; p.calm = true; return p; }
export function far(W, p, x, z, yaw) {
  const y = W.height ? W.height(x, z) : 0; Object.assign(p, { x, z, yaw, v: 0, calm: true, think: null, idle: ['m_idle_neutral_01'], base: y }); p.root.visible = true; give(p, 'L', p.watchO, { fist: .55 });
  p.carry = q => { const f = V(Math.sin(q.yaw), 0, Math.cos(q.yaw)), l = V(f.z, 0, -f.x), at = V(q.x, (q.base || 0) + 1.24, q.z).addScaledVector(f, .30).addScaledVector(l, .04); return { L: { p: at, f: l.clone().multiplyScalar(-1).add(V(0, .35, 0)).addScaledVector(f, .3), n: V(0, 1, 0).addScaledVector(f, -.6), fist: .55 } }; };
  if (!p.coatT) { p.coatT = t => p.root.visible && p.coat.tick(t * .55); W.up.push(p.coatT); } return p; }
// he was seen in this place. The browser keeps a list of the places (starfall-voss-seen), each one once.
// again: this is the second place, so the hero says once: "That guy again?"
export function sawVoss(id) {
  let L = []; try { L = JSON.parse(localStorage.getItem('starfall-voss-seen') || '[]'); } catch { } if (!Array.isArray(L)) L = [];
  const first = !L.includes(id); if (first) { L.push(id); try { localStorage.setItem('starfall-voss-seen', JSON.stringify(L)); } catch { } }
  return { first, places: L.length, again: first && L.length === 2 }; }

// ---- a shout and its echo, for places with walls of rock. cry(person, 1): both hands at the mouth. echo(snd, 'You', 'HELLO!', seconds later, how loud): the recorded line again, dull and far
export const cry = (p, on) => { p.carry = on ? () => { const hp = p.body.bone('Head').P, F = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), Sd = V(F.z, 0, -F.x), c = V(hp.x, hp.y - .085, hp.z).addScaledVector(F, .135), f = F.clone().multiplyScalar(.75).add(V(0, .75, 0)); return { L: { p: c.clone().addScaledVector(Sd, .085), f: f.clone(), n: Sd.clone().multiplyScalar(-1), fist: .12 }, R: { p: c.clone().addScaledVector(Sd, -.085), f: f.clone(), n: Sd.clone(), fist: .12 } }; } : null; };
const sum = (who, s) => { let h = 2166136261; for (const c of who + '|' + s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };
export function echo(snd, who, t, dl = 1, g = .4) { if (!snd.c) return; const tone = () => { snd.tone?.(420, 300, .05 * g, .35, 0, dl); }; if (!snd.dur?.[sum(who, t)]) return tone();
  snd.get(sum(who, t)).then(b => b && snd.c.decodeAudioData(b.slice(0))).then(b => { if (!b) return; const s = snd.c.createBufferSource(), a = snd.c.createGain(), f = snd.c.createBiquadFilter(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1500; a.gain.value = g; s.connect(f).connect(a).connect(snd.o); if (snd.wet) a.connect(snd.wet); s.start(snd.c.currentTime + dl); }).catch(tone); }
