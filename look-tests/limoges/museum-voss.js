// Scene 3 of the first chapter: a machine of Voss breaks a window of the museum and walks to the broken cup.
// He takes the brass post of the rope and stops it. It is the first fight of the game, and nobody can lose it:
// the machine never hurts him, the help gets clearer, and in the end his hands do it by themselves.
//
// THE SWITCH. false takes the whole scene out again: the room and the story are then exactly as before.
export const SCENE3 = false;

import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, Build, canvas, pic } from './kit.js';
import { Person } from './walk.js';
import { dress } from './dress.js';
import { Fighter, P as POSE, bare } from './fighter.js';
import { Fight } from './fight.js';

// the room, as museum.js builds it
const X0 = -5, X1 = 5, Z0 = -14, Z1 = 8, CZ = -5;
// the post that he takes (the right one of the two), the window that breaks (the last one before the white door), and the way of the machine
const PX = 1.05, PZ = -5.9, WX = -5.36, WZ = -11.6, HOLE = 2.75, LAND = [-3.95, -11.55], WAY = [[-1.3, -11.1], [0, -9.6], [0, -6.74]];
const ROOM = [X0 + .6, X1 - .6, Z0 + .8, Z1 - .8];
const std = (c, rough, metal, o = {}) => new T.MeshStandardMaterial({ color: new T.Color(...c), roughness: rough, metalness: metal, ...o });
const swordQ = (s, e) => { const z = s.clone().normalize(), y = e.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };
// both hands round the post while it still stands on the floor. He stands TZ in front of it and bends to it (knees and back): from further away or more upright the arm is too short for the lower hand, and that hand closed on air beside the post
const TZ = .36;
const TAKE = { G: V(0, .706, TZ), q: swordQ(V(0, -.999, .02), V(0, .02, .999)), sp: [0, .32, 0], hd: [0, .34], hy: .72, hf: 0, hw: 0, lead: 0 };
const copy = o => ({ G: o.G.clone(), q: o.q.clone(), sp: [...o.sp], hd: [...o.hd], hy: o.hy, hf: o.hf, hw: o.hw, lead: o.lead });
const soft = o => { o.traverse(e => { e.userData.soft = 1; }); return o; };

// ---- the room: called by museum.js at the end of make(), before the walls become meshes
export async function room(K, scene, W) {
  const { B, S } = K, R = W.v3 = {};
  // a part of the room that must move later is taken out of the big meshes and built again as a thing of its own
  const cut = (b, inside) => { const p = b.p, o = []; let n = 0; for (let i = 0; i < b.i.length; i += 3) { const t = [b.i[i], b.i[i + 1], b.i[i + 2]]; if (t.every(k => inside(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]))) { n++; cut.last.push(...t); } else o.push(...t); } b.i = o; return n; };
  // the same triangles again, point for point (place, normal, picture, colour), as a shape of their own: so nothing looks different before the scene
  const same = (b, tris) => { const g = new Build(), at = new Map(), nc = b.c.length / (b.p.length / 3); for (const k of tris) { if (!at.has(k)) { at.set(k, g.p.length / 3); g.p.push(b.p[k * 3], b.p[k * 3 + 1], b.p[k * 3 + 2]); g.n.push(b.n[k * 3], b.n[k * 3 + 1], b.n[k * 3 + 2]); g.u.push(b.u[k * 2], b.u[k * 2 + 1]); for (let j = 0; j < nc; j++) g.c.push(b.c[k * nc + j]); } g.i.push(at.get(k)); } return g; };
  cut.last = []; R.cut = [cut(B.gold, (x, y, z) => Math.hypot(x - PX, z - PZ) < .15 && y < .97), cut(B.cloth, (x, y, z) => Math.abs(z - PZ) < .03 && Math.abs(x) < 1.08 && y > .6 && y < .9), cut(B.paint, (x, y, z) => Math.abs(x - WX) < .07 && Math.abs(z - WZ) < .075), cut(B.paint, (x, y, z) => Math.abs(x - WX) < .07 && Math.abs(z - WZ) < 1.2 && Math.abs(y - 1.869) < .045), (cut.last = [], cut(B.pane, (x, y, z) => Math.abs(x - WX) < .07 && Math.abs(z - WZ) < 1.2))]; const paneT = cut.last;

  // the brass post: the same shape as its twin, but with the weight at the far end, as he will hold it. It is also the weapon
  { const b = new Build(); b.at(0, 0, .665, 0, -Math.PI / 2); b.lathe([[.13, 0], [.13, .02], [.02, .05], [.018, .86], [.035, .89], [.03, .93], [.001, .95]], 20, 1, 1); b.lathe([[.001, .001], [.13, .001]], 20, 1, 1); const m = S.gold.clone(); m.side = T.DoubleSide; const g = new T.Group(); g.add(b.mesh(m)); Object.assign(g.userData, { tip: V(0, 0, .665), mid: V(0, 0, .37), fat: [[0, 0, .655, .115], [0, 0, .45, .02], [0, 0, .25, .02]], reach: 2.2 }); R.post = g; R.stand = () => { g.position.set(PX, .665, PZ); g.rotation.set(Math.PI / 2, 0, 0); scene.add(g); }; R.stand(); }
  // the rope: as it hangs, and as it lies when its post is gone
  { const line = P => { const b = new Build(); b.color(.26, .04, .045).tube(P, .017, 8); return b.mesh(S.cloth); }, P = []; for (let i = 0; i <= 18; i++) { const u = i / 18; P.push(V(-1.05 + u * 2.1, .86 - Math.sin(u * 3.14) * .20, PZ)); } const a = line(P), b = soft(line([[-1.05, .86, 0], [-1.045, .70, .004], [-1.03, .42, .012], [-.99, .18, .02], [-.93, .055, .03], [-.82, .02, .045], [-.60, .019, .075], [-.30, .019, .04], [-.02, .019, -.03], [.22, .019, -.07], [.42, .019, -.035]].map(([x, y, z]) => V(x, y, PZ + z)))); b.visible = false; scene.add(a, b); R.rope = () => { a.visible = false; b.visible = true; }; }

  // the window: what stays, what is whole before, and what is left after
  { const col = [.60, .59, .55], f = .075, x0 = WZ - 1.15, x1 = WZ + 1.15, top = .95 + 3.6 - .5, yAt = z => top + .5 * Math.sqrt(Math.max(0, 1 - ((z - WZ) / 1.15) ** 2));
    const glass = (g, y0, y1) => { for (let i = 0; i < 12; i++) { const a = mix(x0, x1, i / 12), b = mix(x0, x1, (i + 1) / 12), v = (z, y) => g.v(WX - .02, y, z, 1, 0, 0, 0, 0); g.quad(v(a, y0), v(b, y0), v(b, y1 ?? yAt(b)), v(a, y1 ?? yAt(a))); } };
    const keep = new Build(), kg = new Build(); keep.color(...col).box(f, 4.55 - HOLE, f * 1.3, WX, (4.55 + HOLE) / 2, WZ); glass(kg, HOLE, null); const kgm = kg.mesh(S.pane, { cast: false, receive: false }); kgm.visible = false; scene.add(keep.mesh(S.paint), kgm);
    const whole = new T.Group(), wb = new Build(); wb.color(...col).box(f, HOLE - .95, f * 1.3, WX, (HOLE + .95) / 2, WZ).box(f, f * .7, 2.3, WX, 1.869, WZ); whole.add(wb.mesh(S.paint), same(B.pane, paneT).mesh(S.pane, { cast: false, receive: false })); scene.add(whole);
    // after: stumps of the bars, bent into the room, and teeth of glass in the frame
    const gm = R.glassM = new T.MeshPhysicalMaterial({ color: '#cfe2ea', roughness: .04, metalness: 0, transparent: true, opacity: .42, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false, emissive: '#9fc0d0', emissiveIntensity: .10 });
    const broken = soft(new T.Group()), bb = new Build(); bb.color(...col); const stump = (w, h, d, x, y, z, ry, rz) => { bb.at(x, y, z, ry, 0, rz); bb.box(w, h, d, 0, 0, 0); bb.at(); };
    stump(f, .46, f * 1.3, WX + .05, HOLE - .21, WZ, 0, -.22); stump(f, .30, f * 1.3, WX + .06, 1.07, WZ + .02, 0, -.5); stump(f, f * .7, .36, WX + .05, 1.869, x0 + .16, .32, 0); stump(f, f * .7, .30, WX + .04, 1.869, x1 - .13, -.28, 0); broken.add(bb.mesh(S.paint));
    { const P = [], rnd = K.R, tooth = (z, y, dz, dy, l) => { const w = .05 + rnd() * .09; P.push(WX - .02, y, z - w * (dz ? 0 : 1), WX - .02, y, z + w * (dz ? 0 : 1), WX - .02 + (rnd() - .5) * .02, y + dy * l, z + dz * l + (rnd() - .5) * .08); if (dz) { P[P.length - 9 + 1] = y - w; P[P.length - 6 + 1] = y + w; } }; for (let i = 0; i < 12; i++) { tooth(x0 + .12 + rnd() * 2.06, .99, 0, 1, .06 + rnd() * .20); tooth(x0 + .12 + rnd() * 2.06, HOLE - .03, 0, -1, .08 + rnd() * .30); } for (let i = 0; i < 8; i++) { tooth(x0 + .04, 1.05 + rnd() * 1.6, 1, 0, .06 + rnd() * .22); tooth(x1 - .04, 1.05 + rnd() * 1.6, -1, 0, .06 + rnd() * .22); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); broken.add(new T.Mesh(g, gm)); }
    broken.position.y = -40; scene.add(broken);
    // the glass that flies: time stands still for it, too. It leaves the frame, and then it hangs in the air
    const N = 96, pos = new Float32Array(N * 9), D = [], rnd = K.R; for (let i = 0; i < N; i++) { const s = .035 + rnd() * rnd() * .15, far = rnd(); D.push({ c: V(WX, 1.05 + rnd() * (HOLE - 1.15), WZ + (rnd() - .5) * 2.1), v: V(1.6 + far * 4.6, (rnd() - .35) * 2.2, (rnd() - .5) * 3.2), ax: V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), w: (rnd() - .5) * 26, P: [0, 1, 2].map(k => V(Math.cos(k * 2.1 + rnd()) * s, Math.sin(k * 2.1 + rnd()) * s * (.5 + rnd() * .8), (rnd() - .5) * .01)), q: new T.Quaternion().setFromAxisAngle(V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), rnd() * 6) }); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); const shards = soft(new T.Mesh(sg, gm)); shards.frustumCulled = false; shards.castShadow = false; shards.position.y = -40; scene.add(shards);
    const fly = t => { const k = (1 - Math.exp(-5.5 * t)) / 5.5, q = new T.Quaternion(), p = V(); D.forEach((d, i) => { q.setFromAxisAngle(d.ax, d.w * k).multiply(d.q); for (let j = 0; j < 3; j++) { p.copy(d.P[j]).applyQuaternion(q).add(d.c).addScaledVector(d.v, k); pos[i * 9 + j * 3] = p.x; pos[i * 9 + j * 3 + 1] = Math.max(.012, p.y - 1.1 * k * k * 5.5); pos[i * 9 + j * 3 + 2] = p.z; } }); sg.attributes.position.needsUpdate = true; sg.computeVertexNormals(); }; fly(0);
    R.smash = () => { whole.visible = false; kgm.visible = true; broken.position.y = 0; shards.position.y = 0; let t = 0; const f = (_, dt) => { t += dt; fly(t); if (t > 1.6) W.up.splice(W.up.indexOf(f), 1); }; W.up.push(f); }; }

  // what is left of the machine: empty iron. In the breast plate somebody has riveted a small brass plate
  { const iron = std([.070, .068, .070], .42, .85, { side: T.DoubleSide }), dark = std([.20, .018, .012], .7, .2, { side: T.DoubleSide }), brass = std([.60, .40, .14], .35, 1, { side: T.DoubleSide }), L = R.parts = [], all = R.heap = soft(new T.Group());
    const part = (bone, off, rest, lift, f) => { const g = new T.Group(), a = new Build(), b = new Build(), c = new Build(); f(a, b, c); for (const [x, m] of [[a, iron], [b, brass], [c, dark]]) if (x.i.length) g.add(x.mesh(m)); all.add(g); const o = { g, bone, off, rest: new T.Euler(...rest), lift }; L.push(o); return o; }, shell = (b, r, h, half, k = 1) => b.sheet(18, 6, (u, v) => { const a = (u - .5) * 2 * half, q = r * (1 - .10 * v * k); return [Math.sin(a) * q, (v - .5) * h, Math.cos(a) * q - r * .55]; }, 1, 1);
    part('Head', [0, .06, 0], [0, 0, 1.45], .125, (a, b, c) => { a.lathe([[.006, .215], [.05, .20], [.098, .150], [.122, .075], [.130, 0], [.134, -.03]], 30, 1, 1); b.lathe([[.133, -.034], [.140, -.02], [.134, -.004]], 30, 1, 1); b.lathe([[.012, .208], [.020, .222], [.008, .236]], 14, 1, 1); a.sheet(14, 4, (u, v) => { const q = (u - .5) * 1.9; return [Math.sin(q) * .128, -.03 - v * .135, Math.cos(q) * .128]; }, 1, 1); c.sheet(20, 3, (u, v) => { const q = 1.2 + u * 3.9; return [Math.sin(q) * (.134 + v * .03), -.03 - v * .12, Math.cos(q) * (.134 + v * .03)]; }, 1, 1); });
    R.chest = part('Spine2', [0, -.02, .10], [Math.PI / 2, 0, 0], .105, (a, b) => { shell(a, .19, .40, 1.45); for (const y of [-.14, 0, .14]) for (const s of [-1, 1]) { b.at(s * .085, y, .068, 0, Math.PI / 2); b.lathe([[.001, .006], [.010, .003], [.011, 0]], 8, 1, 1); b.at(); } });
    part('Spine2', [0, -.02, -.10], [Math.PI / 2, 0, 0], .062, a => { a.at(0, 0, 0, Math.PI); shell(a, .18, .38, 1.35); a.at(); });
    for (const s of 'LR') { part(s + '_UpperArm', [0, .02, 0], [2.6, 0, .4], .05, (a, b) => { a.lathe([[.001, .075], [.045, .062], [.078, .020], [.086, -.03]], 16, 1, 1); b.lathe([[.085, -.034], [.090, -.026], [.086, -.018]], 16, 1, 1); }); part(s + '_Forearm', [0, 0, .02], [Math.PI / 2, 0, .3], .052, (a, b) => { a.tube([V(0, -.13, 0), V(0, .13, 0)], [.043, .052], 14); b.tube([V(0, -.135, 0), V(0, -.115, 0)], [.045, .046], 14); }); part(s + '_Calf', [0, -.10, 0], [Math.PI / 2, 0, -.6], .062, (a, b) => { a.tube([V(0, -.19, 0), V(0, .19, 0)], [.050, .062], 14); b.tube([V(0, .17, 0), V(0, .192, 0)], [.062, .063], 14); }); part(s + '_Thigh', [0, -.12, .06], [Math.PI / 2, 0, 0], .03, (a, b, c) => { c.sheet(8, 5, (u, v) => { const q = (u - .5) * 1.5; return [Math.sin(q) * .12, (v - .5) * .26, Math.cos(q) * .12 - .095]; }, 1, 1); }); }
    part('Pelvis', [0, .03, 0], [0, 0, 0], .028, (a, b) => { const P = []; for (let i = 0; i <= 24; i++) { const q = i / 24 * 6.28319; P.push(V(Math.sin(q) * .165, 0, Math.cos(q) * .14)); } b.tube(P, .026, 8); });
    // the plate. One plain word, stamped
    { const t = pic(canvas(512, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#c9a24c'); q.addColorStop(.5, '#e3c377'); q.addColorStop(1, '#a8802f'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#5c4315'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#5c4315'; for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } g.fillStyle = '#2a1d08'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 132px Helvetica, Arial, sans-serif'; g.fillText('VOSS', w / 2, h * .46); g.font = '600 34px Helvetica, Arial, sans-serif'; g.fillText('L I M O G E S', w / 2, h * .80); }), { clamp: 1 }); const ge = new T.PlaneGeometry(.14, .07, 12, 1), pa = ge.attributes.position; for (let i = 0; i < pa.count; i++) { const x = -pa.getX(i); pa.setXYZ(i, x, pa.getY(i), Math.sqrt(.176 * .176 - x * x) - .19 * .55 - .004); } ge.computeVertexNormals(); const m = new T.Mesh(ge, new T.MeshStandardMaterial({ map: t, metalness: .75, roughness: .38, emissive: '#6a4a12', emissiveIntensity: .25, side: T.DoubleSide })); m.userData.soft = 1; R.chest.g.add(m); R.tag = m; }
    all.position.y = -40; scene.add(all); }

  // the machine itself: the same empty iron as the armour in China and the Iron Guest in Japan
  { const p = R.iron = await Person.make('c2'); dress(p.body, { a: [.032, .030, .036], b: [.20, .018, .012], coat: .22, flare: .10, plate: 1, legs: [.025, .025, .03], wrap: [.035, .033, .035], belt: [.18, .02, .014], beltW: .08, hat: 'helmet', mask: 1, hair: 0, sleeve: .014 }); const b = p.body; for (const m of [b.parts?.[1], b.mask, b.eyes, b.maskB]) if (m) m.visible = true; p.root.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMapIntensity = 1.15; o.userData.soft = 1; }); Object.assign(p, { x: LAND[0], z: LAND[1], yaw: Math.PI / 2, base: 0 }); p.root.position.y = -40; scene.add(p.root); }
}

// ---- the scene: called by museum.js after Papi's hand, before "Go to the white door". It ends with the hero free of the post and W.shot on his face
export async function scene3(W, t, L) {
  const R = W.v3; if (!R) return; const { say, goal, tip, me, crew, snd, look, live, wait, easy, input, keys, touch, high } = t, scene = me.root.parent, folk = Object.values(crew).filter(p => p !== me && p.root), talk = l => say(l).then(() => live() || new Promise(() => { }));
  const st = { ph: 'in', t: 0, way: 0, walk: 0, arrived: 0, hits: 0, quiet: 0, auto: 0, blow: 0, blown: 0, forced: 0, hint: 0, guards: 0, skip: 0 }; let A = null, F = null;
  const inside = p => { p.x = clamp(p.x, X0 + .35, X1 - .35); p.z = clamp(p.z, Z0 + .35, Z1 - .35); return p; }, face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), wipe = (x0, x1, z0, z1) => { const m = W.map; if (!m?.low) return; for (let x = x0; x <= x1; x += .03) for (let z = z0; z <= z1; z += .03) { const k = m.at(x, z); if (k >= 0) m.low[k] = m.high[k] = 0; } };
  // a free place at about r from a point: not in a wall, a case or a person
  const spot = (cx, cz, r, a0) => { for (const d of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, 3.14]) { const x = cx + Math.sin(a0 + d) * r, z = cz + Math.cos(a0 + d) * r; if (x < ROOM[0] || x > ROOM[1] || z < ROOM[2] || z > ROOM[3] || W.map?.near(x, z, .34) || Math.hypot(x, z - CZ) < .9 || folk.some(p => Math.hypot(p.x - x, p.z - z) < .75)) continue; return { x, z }; } return { x: cx, z: cz + r }; };
  // nobody walks through the people who stand still in time
  const apart = (f, r = .52) => { for (const p of folk) { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { f.x = p.x + dx / d * r; f.z = p.z + dz / d * r; f.ox = f.x; f.oz = f.z; } } };

  // the machine. It stands up among the glass
  const ip = R.iron, M = new Fighter(ip, false, bare()); ip.fighter = M; M.st = {}; M.max = M.life = 3; M.tough = 1; M.machine = M.kneel = true; M.room = ROOM; M.map = W.map; M.reset(LAND[0], LAND[1], Math.PI / 2); M.pose = POSE.kneel; M.cur = copy(POSE.kneel); M.kneeling = 1; M.lam = 5; ip.root.position.set(0, 0, 0); ip.root.visible = false; if (ip.body.eyeM) ip.body.eyeM.color.setRGB(2.4, .16, .04);
  M.onStep = () => { snd.noiseHit?.(150, .8, .20, .20, 'lowpass'); snd.knock?.(.35); }; R.st = st; R.M = M;
  const drive = dt => { const f = M; if (f.down) return; const m = A || me, g = Math.hypot(m.x - f.x, m.z - f.z);
    if (st.ph === 'in' && !st.walk) { f.kneeling = 1 - smooth(.5, 1.7, st.t); f.pose = f.kneeling > .5 ? POSE.kneel : POSE.low; return; }
    if (f.act === 'attack') { const q = f.T; if (f.t < q.wind) f.turn(m, dt, 9); if (f.t > q.wind + q.cut + q.follow + q.rec) { f.act = 'idle'; f.t = 0; f.weak = 0; f.lam = 10; } return; }
    if (f.act === 'hurt') { if (f.t > .7) { f.act = 'idle'; f.t = 0; f.hold('low', 8); } return; }
    if (f.act !== 'idle') { if (f.t > 1) { f.act = 'idle'; f.t = 0; } return; }
    f.pose = POSE.low; f.lam = 8;
    // once, after the first blow, it turns to him and hits back. His hands are faster
    if (st.blow > 0 && F && !F.over) { st.blow -= dt; f.turn(m, dt, 6); if (st.blow <= 0) { st.blown = 1; if (g < 3.2) F.strike(f, 'kesaR', { wind: .95, cut: .16, follow: .2, rec: .85, lunge: clamp(g - 1.0, .1, 1.3) }); } return; }
    const w = WAY[st.way]; if (!w) { st.arrived += dt; f.turn({ x: 0, z: CZ }, dt, 4); f.sv = V(); return; }
    const dx = w[0] - f.x, dz = w[1] - f.z, d = Math.hypot(dx, dz); if (d < .22) { st.way++; return; }
    // somebody stands right in its way: it waits, and looks at him
    const ahead = g < 1.5 && (dx * (m.x - f.x) + dz * (m.z - f.z)) / (d * Math.max(g, .01)) > .5; if (ahead) { f.turn(m, dt, 4); f.sv = (f.sv || V()).multiplyScalar(Math.exp(-dt * 6)); f.go(f.sv, dt); st.blocked = (st.blocked || 0) + dt; return; }
    f.sv = (f.sv || V()).lerp(V(dx / d, 0, dz / d).multiplyScalar(.5), 1 - Math.exp(-dt * 4)); f.go(f.sv, dt); f.turn({ x: w[0], z: w[1] }, dt, 4); };

  // ---- one clock for the whole scene
  const step = (_, dt) => { if (!live() || st.ph === 'end') { W.up.splice(W.up.indexOf(step), 1); return; } dt = Math.min(dt, .05); st.t += dt;
    if (!F) { drive(dt); apart(M); M.update(dt); if (A) A.update(dt); else { const dx = me.x - M.x, dz = me.z - M.z, d = Math.hypot(dx, dz); if (d < .8 && d > 1e-4) { me.x = M.x + dx / d * .8; me.z = M.z + dz / d * .8; me.v = Math.min(me.v, .6); } } }
    else { const auto = st.auto && !F.over; if (auto && (st.swing -= dt) < 0 && F.dist() < 2.9) { st.swing = .8; F.in.strike = .22; } F.tick(dt, auto ? [0, F.dist() > 1.9 ? 1 : 0] : input()); apart(A); apart(M);
      const g = M.act === 'attack' && M.t > M.T.wind - .30 && M.t < M.T.wind + M.T.cut + .12; if (g) { F.in.guard = true; st.forced = 1; } else if (st.forced) { st.forced = 0; F.in.guard = !!(keys.KeyK || keys.ShiftLeft || keys.ShiftRight); }
      if (F.did.guard > st.guards) { st.guards = F.did.guard; if (!st.said) { st.said = 1; say(L.block); tip(touch ? 'Strike!' : 'J or click: strike', 4); } } }
    if (st.ph === 'seek') { st.quiet += dt; if (easy() && (keys.KeyN || st.n)) { st.skip = 1; take(1); } else if (!st.hint && st.quiet > 4.5) { st.hint = 1; say(L.hint); R.post.children[0].material.emissiveIntensity = 1.5; } else if (st.quiet > 9.5 || st.arrived > .3) take(1); }
    if (st.ph === 'fight' && !F.over) { st.quiet += dt; if (!st.auto && !st.told && st.quiet > 3.5) { st.told = 1; say(L.hit); tip(touch ? 'Strike!' : 'J or click: strike', 5); } if (!st.auto && (st.quiet > 7.5 || st.arrived > 3 && st.quiet > 5)) hands(); if (st.auto && (st.stuck += dt) > 3.2) hands(); } };
  // his hands do it by themselves: he stands in front of it, and strikes
  const hands = () => { st.auto = 1; st.stuck = 0; st.swing = .35; if (F.dist() > 2.3 || st.again) { const a = Math.atan2(-M.x, -9 - M.z), p = spot(M.x, M.z, 1.75, st.again ? a + 1.2 * st.again : a); A.reset(p.x, p.z, face(p, M)); A.room = ROOM; A.map = W.map; A.pose = POSE.ready; me.fighter = A; F.a = F.b = null; } st.again = (st.again || 0) + 1; };

  const onN = e => { if (e.code === 'KeyN') st.n = 1; }; addEventListener('keydown', onN);
  // ---- 1. the glass
  goal(''); W.hold = 1; W.up.push(step); await wait(.75); if (!live()) return;
  snd.crash(); snd.noiseHit?.(2400, .7, .5, .55); snd.thud(); R.smash(); ip.root.visible = true; st.t = 0; me.yaw = face(me, M); me.look = 0;
  W.shot = { p: V(.9, 1.32, -8.5), q: V(-4.5, 1.42, -11.5), f: 35, ap: .02, focus: 5.6 }; await wait(.9); if (!live()) return;
  await talk([L.in[0]]);
  // it starts to walk. The camera is low, in its way
  st.walk = 1; { const s = W.shot = { p: V(-.25, .72, -7.6), q: V(M.x, 1.5, M.z), f: 30, ap: .02, focus: 4 }, f = () => { if (W.shot !== s) { W.up.splice(W.up.indexOf(f), 1); return; } s.q.set(M.x, 1.42, M.z); s.focus = Math.hypot(M.x - s.p.x, M.z - s.p.z); }; W.up.push(f); }
  await talk([L.in[1]]);
  W.shot = { p: V(me.x + .55, 1.70, me.z + 1.70), q: V(PX - .25, .80, PZ - .7), f: 34, ap: .02, focus: 2.7 }; await talk([L.in[2]]);
  // ---- 2. he is free. The post is right there
  const ACT = { at: V(PX, 0, PZ + .30), r: 1.15, label: 'Take the post', when: () => st.ph === 'seek', do: () => take(0) }; W.acts.push(ACT);
  st.ph = 'seek'; st.quiet = 0; W.shot = null; W.hold = 0; look.yaw = me.yaw; goal('Take the brass post');
  let over; const done = new Promise(ok => { over = ok; });
  async function take(auto) { if (st.ph !== 'seek') return; st.ph = 'take'; say([]); goal(''); W.hold = 1; R.post.children[0].material.emissiveIntensity = S0;
    Object.assign(me, { x: PX, z: PZ + TZ, yaw: Math.PI, v: 0, look: 0, lookY: 0, hands: null, carry: null, leanF: 0 }); look.yaw = Math.PI;
    A = new Fighter(me, true, R.post); me.fighter = A; A.room = ROOM; A.map = W.map; A.reset(me.x, me.z, Math.PI); A.pose = TAKE; A.cur = copy(TAKE); A.lam = 5; A.onStep = () => snd.step(.4, 'marble');
    W.shot = { p: V(PX - .80, 1.04, PZ - .52), q: V(PX, .81, PZ + .10), f: 30, ap: .02, focus: 1.05 }; if (auto && !st.skip) say(L.hands); await wait(auto ? 1.2 : .6); if (!live()) return;
    // up it comes. The rope has nothing to hang on now
    A.pose = POSE.ready; A.lam = 4.5; R.rope(); snd.knock?.(.7); { const i = W.solid.findIndex(s => s[0] === PX && s[1] === PZ); if (i >= 0) W.solid.splice(i, 1); wipe(-.92, PX + .2, PZ - .2, PZ + .2); } await wait(.85); if (!live()) return;
    A.lam = 9; const shot = W.shot = { p: null, q: null, f: 39, ap: .035, focus: 4, soft: 1, k: 30 }; document.body.classList.add('fight');
    F = new Fight({ high, me: A, foes: [M], scene, snd, tip, shot, wood: false, bows: false, greet: false, duo: false, easy: () => true, eye: p => { p.x = clamp(p.x, X0 + .3, X1 - .3); p.z = clamp(p.z, Z0 + .3, Z1 - .3); p.y = Math.min(p.y, 4.6); }, onHit: d => { if (d === M) { st.hits++; st.quiet = 0; st.stuck = 0; snd.noiseHit?.(210, .7, .30, .30, 'lowpass'); if (!st.blown && !st.auto && d.life === 2) st.blow = .75; } } });
    F.enemy = (f, dt) => drive(dt); { const k = F.key.bind(F); F.key = (c, d) => { if (c === 'KeyN' && !easy()) return; k(c, d); }; } M.pose = POSE.low; W.fight = F; st.ph = 'fight'; st.quiet = 0; W.hold = 0; goal('Stop the machine'); tip(touch ? 'Strike!' : 'J or click: strike', 6); if (st.skip) F.win(); }
  const S0 = R.post.children[0].material.emissiveIntensity;
  // ---- 3. it is over when the machine is down
  { const f = (_, dt) => { if (!live()) { W.up.splice(W.up.indexOf(f), 1); return; } if (F && F.over && F.won && M.down > 1.15) { W.up.splice(W.up.indexOf(f), 1); over(); } }; W.up.push(f); } await done; if (!live()) return;
  st.ph = 'down'; goal(''); W.hold = 1; $tip();
  // it falls apart: empty pieces
  { const c = V(M.x, 0, M.z), L2 = R.parts, b = ip.body; R.heap.position.y = 0; for (const o of L2) { const P = b.bone(o.bone).P; { const e = V(...o.off).applyAxisAngle(V(0, 1, 0), M.yaw); o.g.position.set(P.x + e.x, Math.max(o.lift, P.y + e.y), P.z + e.z); } o.g.quaternion.setFromAxisAngle(V(0, 1, 0), M.yaw); const d = V(o.g.position.x - c.x, 0, o.g.position.z - c.z); if (d.length() < .02) d.set(Math.random() - .5, 0, Math.random() - .5); d.normalize(); o.v = d.multiplyScalar(.5 + Math.random() * 1.0).add(V(0, .9 + Math.random() * 1.2, 0)); o.ax = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); o.w = (Math.random() - .5) * 9; o.hit = 0; o.q = new T.Quaternion().setFromEuler(new T.Euler(o.rest.x, Math.random() * 6.28, o.rest.z, 'YXZ')); } ip.root.visible = false; snd.clash(); snd.thud(); F.fx.sparks(V(c.x, .9, c.z), V(0, 1, 0), 30, 1);
    let t2 = 0; const q = new T.Quaternion(), f = (_, dt) => { dt = Math.min(dt, .04); t2 += dt; for (const o of L2) { const p = o.g.position; if (o.hit < 3) { o.v.y -= 9.8 * dt; p.addScaledVector(o.v, dt); if (!o.hit) o.g.quaternion.premultiply(q.setFromAxisAngle(o.ax, o.w * dt)); if (W.map?.near(p.x, p.z, .10) || folk.some(e => Math.hypot(e.x - p.x, e.z - p.z) < .34)) { p.x -= o.v.x * dt * 2; p.z -= o.v.z * dt * 2; o.v.x *= -.4; o.v.z *= -.4; } if (p.y <= o.lift) { p.y = o.lift; o.hit++; o.v.y = o.hit < 3 ? -o.v.y * .28 : 0; o.v.x *= .45; o.v.z *= .45; if (o.hit === 1) { snd.knock?.(.5 + Math.random() * .4); if (Math.random() < .5) snd.rattle?.(.6); } } } if (o.hit) o.g.quaternion.slerp(o.q, 1 - Math.exp(-dt * 9)); if (o !== R.chest) { const cp = R.chest.g.position, ex = p.x - cp.x, ez = p.z - cp.z, e = Math.hypot(ex, ez) || 1e-3; if (e < .5) { const k = Math.min(.5 - e, dt * 1.8) / e; p.x += ex * k; p.z += ez * k; } } if (o.hit >= 3) { o.v.set(0, 0, 0); } } if (t2 > 2.6) { for (const o of L2) { o.g.quaternion.copy(o.q); o.g.position.y = o.lift; if (o !== R.chest) { const cp = R.chest.g.position, ex = o.g.position.x - cp.x, ez = o.g.position.z - cp.z, e = Math.hypot(ex, ez) || 1e-3; if (e < .5) { o.g.position.x = cp.x + ex / e * .5; o.g.position.z = cp.z + ez / e * .5; } } } W.up.splice(W.up.indexOf(f), 1); } }; W.up.push(f); }
  { const d = V(A.x - M.x, 0, A.z - M.z).normalize(), s = V(d.z, 0, -d.x); W.shot = { p: inside(V(M.x, 1.25, M.z).addScaledVector(d, 2.5).addScaledVector(s, 1.15)), q: V(M.x, .35, M.z), f: 36, ap: .02, focus: 2.8 }; } await wait(2.7); if (!live()) return;
  // the plate in the breast plate: the first time that the player reads this name on a thing
  { const g = R.chest.g, c = g.position, up = V(0, 1, 0).applyQuaternion(g.quaternion); up.y = 0; up.normalize(); R.tag.material.emissiveIntensity = .5; W.shot = { p: V(c.x, c.y + .40, c.z).addScaledVector(up, -.13), q: V(c.x, c.y - .06, c.z), f: 30, ap: .015, focus: .46 }; } await wait(2.3); if (!live()) return;
  { const p = spot(A.x, A.z, 1.55, A.yaw + .5), d = V(p.x - A.x, 0, p.z - A.z).normalize(); W.shot = { p: V(A.x, 1.46, A.z).addScaledVector(d, 1.55), q: V(A.x, 1.30, A.z), f: 36, ap: .03, focus: 1.55 }; A.yaw += Math.atan2(Math.sin(face(A, p) - A.yaw), Math.cos(face(A, p) - A.yaw)) * .6; }
  await talk(L.out);
  // he lets go of the post: it lies beside him. From here the old story goes on
  { const i = W.up.indexOf(step); if (i >= 0) W.up.splice(i, 1); removeEventListener('keydown', onN); st.ph = 'end'; W.fight = null; F.close(); A.leave(); M.leave(); document.body.classList.remove('fight'); const yaw = me.yaw, s = spot(me.x, me.z, .55, yaw + 1.6), g = R.post; scene.add(g); g.position.set(s.x, .064, s.z); g.rotation.set(-.10, yaw + .4, 0, 'YXZ'); me.v = 0; me.look = 0; me.lookY = 0;
    const p = spot(me.x, me.z, 1.25, me.yaw - .35), d = V(p.x - me.x, 0, p.z - me.z).normalize(); W.shot = { p: V(me.x, 1.50, me.z).addScaledVector(d, 1.25), q: V(me.x, 1.40, me.z), f: 40, ap: .03, focus: 1.25 }; }
  function $tip() { const e = document.getElementById('tip'); if (e) e.className = ''; }
}
