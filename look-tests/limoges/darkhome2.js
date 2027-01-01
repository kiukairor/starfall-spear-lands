// darkhome2.js: the new set of "The Dark, Home" (Beaubreuil by night, and again in the morning). Only with the new look (look2For('darkhome')).
// darkhome.js builds the quarter as always and then calls build2() once. With the switch off nothing of this file is loaded.
//   the home: two real rooms behind the two windows (living room, kitchen), lit by inside2.js; their light falls into the garden with the cross of the window
//   the night: a moon, pools and cones of light under the street lamps, warm windows in the blocks, red lamps on the far towers, mist over the lawns
//   things of a family in the garden and in the lane: a bike, a ball, a hose, a watering can, boots at the door, washing on a line
//   the morning: the same place with the lamps off, the kitchen still lit, mist in the low sun
// Hidden old pieces: the painted glass of the two windows of the home (their frames and bars stay). Nothing else of the old place is changed.
import * as T from './lib/three.module.min.js';
import { V, Build, canvas, pic, clamp, mix, smooth, noise, rng } from './kit.js';
import { inside2 } from './inside2.js';
import { SKIES } from './look2-world.js';
import { clutter2 } from './clutter.js';

const PM = SKIES.darkhome;
const GX = 24.50, k = Math.PI;                       // the glass of the front of the house; the front wall looks at -x (the lane)
const soft = e => { e.userData.look2 = 1; e.userData.soft = 1; e.castShadow = e.receiveShadow = false; return e; };
let dot = null; const dotTex = () => dot ||= pic(canvas(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.12, 'rgba(255,255,255,.55)'); q.addColorStop(.4, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), { clamp: 1 });

// ---- the old glass of the two windows of the home was a picture of a curtain. Its triangles are folded away; a clear pane takes its place
function openWindows(W, scene, wins) {
  let n = 0; for (const M of [W.glass, W.lampglass]) { const g = M?.geometry; if (!g?.index) continue; const p = g.attributes.position, ix = g.index, inside = i => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return x > GX - .12 && x < GX + .08 && y > .9 && y < 2.45 && wins.some(w => z > w.z - w.w / 2 - .06 && z < w.z + w.w / 2 + .06); };
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (inside(a) && inside(b) && inside(c)) { ix.setX(i + 1, a); ix.setX(i + 2, a); n++; } } ix.needsUpdate = true; }
  for (const w of wins) { const e = new T.Mesh(new T.PlaneGeometry(w.w - .04, 1.31), W.S.pane); e.position.set(GX + .01, 1.675, w.z); e.rotation.y = -k / 2; soft(e); e.renderOrder = 3; scene.add(e); }
  return n;
}

// ---- paper for the living room (the paper of home.js: stripes and small branches over painted boards), tiles for the kitchen
const paper = () => { const t = pic(canvas(256, 768, (g, w, h) => { const y1 = h * (1 - 1.0 / 2.55); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#b9b99f' : '#adae95'; g.fillRect(i * w / 4, 0, w / 4 + 1, y1); } g.strokeStyle = 'rgba(60,70,55,.35)'; g.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, y1); g.stroke(); }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = (i + .5) * w / 4, y = (j + .5) * y1 / 9, s = (i + j) % 2 ? 1 : -1; g.strokeStyle = '#55694f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - s * 5, y + 20); g.quadraticCurveTo(x + s * 9, y, x - s * 3, y - 20); g.stroke(); g.fillStyle = '#5d7456'; for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(x + s * (q % 2 ? 9 : -7), y + 14 - q * 10, 8, 3.4, s * (q % 2 ? .6 : -.6), 0, 7); g.fill(); } g.fillStyle = '#a24a36'; g.beginPath(); g.arc(x - s * 3, y - 23, 3.6, 0, 7); g.fill(); }
    g.fillStyle = '#8f9c8f'; g.fillRect(0, y1, w, h - y1); g.fillStyle = 'rgba(30,40,34,.35)'; for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, y1, 2, h - y1); g.fillStyle = '#6d7a6e'; g.fillRect(0, y1, w, 7); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 26, w, 26); })); t.repeat.set(1 / .84, 1 / 2.55); return t; };
const tiles = () => { const t = pic(canvas(256, 768, (g, w, h) => { const y1 = h * (1 - 1.5 / 2.55); g.fillStyle = '#d9cfae'; g.fillRect(0, 0, w, y1); g.fillStyle = '#e9e7df'; g.fillRect(0, y1, w, h - y1); g.strokeStyle = 'rgba(90,90,84,.55)'; g.lineWidth = 2; const q = w / 4; for (let y = y1; y < h; y += q) for (let x = 0; x < w; x += q) g.strokeRect(x, y, q, q); g.fillStyle = '#1f4fa3'; g.fillRect(0, y1, w, 9); for (let x = 0; x < w; x += q) { g.beginPath(); g.arc(x + q / 2, y1 + q * 1.5, 7, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 22, w, 22); })); t.repeat.set(1 / .6, 1 / 2.55); return t; };
const round = (b, r, y0, y1, n = 12) => b.turn([[r, y1], [r, y0]], n, 1, 1).turn([[.001, y1], [r, y1]], n, 1, 1);
const chair = (b, x, z, ry, c = [.22, .13, .07]) => { b.at(x, .15, z, ry).color(...c); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(.035, .44, .035, i * .19, .22, j * .19); b.box(.42, .035, .42, 0, .455, 0); for (const i of [-1, 1]) b.box(.035, .5, .035, i * .19, .72, -.19); b.box(.42, .07, .025, 0, .93, -.19).box(.42, .05, .025, 0, .74, -.19); b.color(.52, .40, .22).box(.40, .012, .40, 0, .478, 0); b.at(); };

// ---- the two rooms. Gives back { level(k) }: 1 = lamps on, 0 = off
function rooms(W, scene, HZ, M) {
  const za = HZ - 2.4, zb = HZ + 3.1, moon = M ? [1.0, .62, .36] : [.26, .36, .72], out = [];
  // the living room: a table laid for the soup, a sideboard with photographs, an armchair under a floor lamp, books
  { const box = [GX + .05, 28.3, .15, 2.62, HZ - 4.45, HZ + .22], win = { p: [GX + .05, 1.68, za], n: [1, 0, 0], w: 1.46, h: 1.31, c: moon, k: M ? 1.6 : .45 }, TX = 26.5, TZ = za + .25;
    const R = inside2({ box, lamps: [{ p: [TX, 2.0, TZ], c: [1, .70, .40], k: 2.5, up: .32 }, { p: [27.75, 1.48, HZ - 3.9], c: [1, .60, .30], k: .9, up: .9, side: .8 }], windows: [win], wall: [.52, .52, .43], floor: [.30, .20, .12], floorAt: (x, z) => Math.abs(x - TX) < 1.15 && Math.abs(z - TZ) < .85 ? [.42, .09, .07] : [.30 + .05 * noise(x * 9, z * .7), .20, .12], blocks: [{ x0: TX - .55, x1: TX + .55, z0: TZ - .55, z1: TZ + .55, y: .9 }, { x0: 27.82, x1: 28.3, z0: za - .9, z1: za + .9, y: 1.05 }] });
    R.cross(win, { dir: M ? [.9, -.5, .35] : [.8, -.62, .25], k: M ? 2.2 : 1.1 });
    const w = new Build(); R.shell(w, { skip: ['x0', 'floor', 'ceil'], step: .28, wall: [1, 1, 1] }); R.bake(w); scene.add(R.mesh(w, { map: paper() }));
    const b = new Build(), y0 = .15; R.shell(b, { skip: ['x0', 'x1', 'z0', 'z1'], step: .25 });
    // the table: a white cloth, the tureen, two bowls, bread
    b.at(TX, y0, TZ).color(.20, .12, .07); round(b, .06, 0, .72, 8); round(b, .26, 0, .04, 10); b.color(.78, .76, .70); round(b, .56, .72, .75, 20); b.turn([[.57, .75], [.60, .56]], 20, 1, 1); b.color(.86, .86, .84).turn([[.001, .93], [.05, .92], [.13, .88], [.15, .80], [.11, .76], [.06, .755]], 14, 1, 1); b.color(.12, .25, .62).turn([[.152, .83], [.152, .81]], 14, 1, 1);
    for (const [x, z] of [[-.30, .22], [.30, -.20]]) { b.at(TX + x, y0, TZ + z).color(.85, .85, .83).turn([[.085, .80], [.05, .755]], 12, 1, 1).turn([[.001, .79], [.085, .80]], 12, 1, 1); b.color(.55, .30, .12).turn([[.001, .795], [.075, .797]], 10, 1, 1); } b.at(TX - .05, y0, TZ - .34, .5).color(.55, .38, .17).box(.30, .025, .16, 0, .765, 0).color(.62, .45, .22).box(.20, .07, .09, 0, .80, 0); b.at();
    chair(b, TX - .72, TZ + .05, k / 2); chair(b, TX + .05, TZ + .78, k); chair(b, TX + .74, TZ - .1, -k / 2 + .3);
    // the sideboard at the back wall, with a clock, photographs, a vase. Above it: frames
    b.at(28.05, y0, za).color(.21, .125, .07).box(.46, .88, 1.8, 0, .44, 0).color(.16, .09, .05).box(.50, .04, 1.86, 0, .90, 0); for (const z of [-.6, 0, .6]) b.color(.26, .16, .09).box(.02, .56, .52, -.235, .50, z).color(.75, .62, .30).box(.03, .03, .03, -.25, .52, z + .2);
    b.color(.86, .86, .84).turn([[.03, 1.22], [.05, 1.18], [.09, 1.08], [.07, .96], [.05, .92]], 12, 1, 1); b.at(28.05, y0, za - .55).color(.30, .20, .10).box(.10, .26, .20, 0, 1.05, 0).color(.85, .83, .74).box(.012, .15, .15, -.056, 1.07, 0); b.at(28.05, y0, za + .58, -.3).color(.12, .10, .08).box(.02, .20, .16, -.05, 1.02, 0).color(.70, .62, .50).box(.012, .15, .11, -.062, 1.02, 0);
    b.at(28.28, y0, za); for (const [z, y, ww, h, c] of [[-.55, 1.55, .34, .44, [.55, .50, .42]], [0, 1.62, .50, .38, [.44, .52, .56]], [.55, 1.52, .30, .40, [.60, .52, .40]], [.05, 2.05, .26, .26, [.80, .78, .70]]]) { b.color(.13, .09, .06).box(.03, h + .06, ww + .06, 0, y, z); b.color(...c).box(.012, h, ww, -.02, y, z); if (y > 2) { b.color(.06, .05, .05).box(.008, .10, .012, -.03, y + .04, z).box(.008, .012, .07, -.03, y, z - .03); } }
    // the armchair and its blanket, the floor lamp, a shelf of books
    b.at(27.55, y0, HZ - 3.75, -2.2).color(.40, .15, .11).box(.72, .30, .70, 0, .27, 0).box(.72, .62, .18, 0, .62, -.30); for (const s of [-1, 1]) b.box(.14, .50, .70, s * .36, .37, 0); b.color(.62, .52, .30).box(.50, .05, .42, .05, .45, .05); b.at(27.75, y0, HZ - 3.9).color(.10, .09, .08); round(b, .13, 0, .03, 10); round(b, .014, .03, 1.30, 6);
    b.at(26.6, y0, HZ + .05).color(.20, .12, .07).box(1.5, 1.9, .26, 0, .95, 0); const R0 = rng(5); for (let r = 0; r < 4; r++) { b.color(.11, .07, .04).box(1.42, .38, .03, 0, .30 + r * .44, -.12); let x = -.68; while (x < .62) { const t = .03 + R0() * .04, h = .24 + R0() * .10; b.color(...[[.45, .12, .10], [.12, .22, .40], [.55, .48, .30], [.16, .30, .20], [.70, .66, .58], [.30, .16, .30]][R0() * 6 | 0]).box(t, h, .17, x + t / 2, .14 + r * .44 + h / 2, -.16); x += t + .004; } }
    // curtains at both sides of the window, a plant on the sill
    b.at(); const from = b.p.length / 3; R.bake(b); const c0 = b.p.length / 3; for (const s of [-1, 1]) { b.color(.66, .58, .44).sheet(8, 6, (u, v) => [GX + .16 + .035 * Math.sin(u * 19), 2.50 - v * 1.72, za + s * (.60 + u * .30)], 1, 1); } for (let i = c0; i < b.p.length / 3; i++) { b.n[i * 3] = 1; b.n[i * 3 + 1] = 0; b.n[i * 3 + 2] = 0; }
    b.at(GX + .13, 1.0, za + .42).color(.55, .27, .15).turn([[.07, .13], [.05, 0]], 10, 1, 1); b.color(.16, .34, .12); for (let i = 0; i < 9; i++) b.box(.09, .012, .05, Math.sin(i * 2.4) * .07, .17 + (i % 3) * .05, Math.cos(i * 2.4) * .07); b.color(.85, .12, .10); for (let i = 0; i < 4; i++) b.box(.04, .04, .04, Math.sin(i * 1.7) * .06, .30 + (i % 2) * .03, Math.cos(i * 1.7) * .06); b.at(); R.bake(b, c0); void from;
    scene.add(R.mesh(b, { two: 1 })); R.lamp(scene, 0, { r: .20, bright: 6, size: 1.5 }); R.lamp(scene, 1, { r: .15, bright: 4, size: 1.0, cord: 0 }); out.push(R); }
  // the kitchen: tiles with a blue border, cupboards, the pot of soup on the stove, a small table with an oilcloth
  { const box = [GX + .05, 28.0, .15, 2.62, HZ + 1.85, HZ + 4.45], win = { p: [GX + .05, 1.68, zb], n: [1, 0, 0], w: 1.06, h: 1.31, c: moon, k: M ? 1.3 : .35 }, LX = 26.0;
    const R = inside2({ box, lamps: [{ p: [LX, 2.08, zb], c: [1, .78, .50], k: 2.3, up: .4 }], windows: [win], wall: [.66, .63, .52], floor: [.34, .26, .20], floorAt: (x, z) => (Math.floor(x / .3) + Math.floor(z / .3)) % 2 ? [.40, .16, .12] : [.44, .40, .32], blocks: [{ x0: 27.38, x1: 28.0, z0: HZ + 1.85, z1: HZ + 4.45, y: .92 }] });
    R.cross(win, { dir: M ? [.9, -.5, .3] : [.8, -.62, -.2], k: M ? 2.0 : 1.0 });
    const w = new Build(); R.shell(w, { skip: ['x0', 'floor', 'ceil'], step: .28, wall: [1, 1, 1] }); R.bake(w); scene.add(R.mesh(w, { map: tiles() }));
    const b = new Build(), y0 = .15; R.shell(b, { skip: ['x0', 'x1', 'z0', 'z1'], step: .3 });
    b.at(27.69, y0, HZ + 3.15).color(.74, .70, .58).box(.60, .88, 2.6, 0, .44, 0).color(.16, .13, .11).box(.64, .04, 2.6, 0, .90, 0); for (let i = 0; i < 4; i++) b.color(.66, .62, .50).box(.02, .60, .56, -.31, .48, -.96 + i * .64).color(.20, .18, .16).box(.03, .10, .02, -.33, .66, -.96 + i * .64 + .2);
    b.color(.72, .68, .56).box(.36, .72, 1.7, .12, 1.86, .40); for (let i = 0; i < 3; i++) b.color(.64, .60, .48).box(.02, .64, .50, -.07, 1.86, -.16 + i * .56);
    // the stove and the pot of soup; cups with a blue band on a shelf; copper pans
    b.color(.86, .86, .84).box(.60, .90, .60, 0, .45, -1.0).color(.08, .08, .08).box(.56, .02, .56, 0, .91, -1.0); b.at(27.69, y0, HZ + 2.15).color(.62, .10, .08); round(b, .17, .93, 1.15, 14); b.color(.10, .09, .09).box(.44, .02, .03, 0, 1.12, 0); b.at(27.86, y0, HZ + 2.2).color(.16, .10, .06).box(.16, .03, .9, 0, 1.55, 0); for (let i = 0; i < 4; i++) { b.at(27.86, y0, HZ + 1.9 + i * .2).color(.86, .86, .84).turn([[.045, 1.66], [.035, 1.57]], 10, 1, 1).color(.12, .25, .62).turn([[.046, 1.64], [.046, 1.62]], 10, 1, 1); }
    for (let i = 0; i < 3; i++) { b.at(27.96, y0 + 1.42 - i * .04, HZ + 2.95 + i * .36, 0, 0, k / 2).color(.72, .36, .16); round(b, .13 - i * .02, 0, .03, 14); } b.at();
    // the fridge with a drawing, a calendar, the small table with two bowls
    b.at(27.66, y0, HZ + 4.12).color(.84, .84, .82).box(.62, 1.72, .60, 0, .86, 0).color(.10, .10, .10).box(.02, .5, .03, -.32, 1.1, -.2); b.color(.88, .82, .60).box(.012, .26, .20, -.318, 1.40, .08).color(.75, .18, .12).box(.014, .08, .08, -.32, 1.44, .08).color(.15, .30, .60).box(.014, .05, .14, -.32, 1.33, .08);
    b.at(25.6, y0, HZ + 1.87).color(.90, .88, .80).box(.34, .46, .012, 0, 1.62, 0).color(.70, .12, .10).box(.34, .10, .014, 0, 1.80, 0);
    b.at(25.45, y0, HZ + 2.35).color(.22, .14, .08); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(.05, .72, .05, i * .40, .36, j * .28); b.color(.72, .20, .16).box(.96, .03, .72, 0, .735, 0); for (let i = 0; i < 5; i++) b.color(.86, .84, .78).box(.06, .032, .72, -.40 + i * .2, .736, 0); for (const x of [-.22, .24]) { b.at(25.45 + x, y0, HZ + 2.35).color(.85, .85, .83).turn([[.085, .80], [.05, .755]], 12, 1, 1).turn([[.001, .79], [.085, .80]], 12, 1, 1); } chair(b, 25.45, HZ + 2.95, k, [.70, .66, .55]);
    b.at(); R.bake(b); const c0 = b.p.length / 3; b.color(.80, .78, .70).sheet(6, 4, (u, v) => [GX + .15 + .03 * Math.sin(u * 17), 2.50 - v * .42, zb - .56 + u * 1.12], 1, 1); for (let i = c0; i < b.p.length / 3; i++) { b.n[i * 3] = 1; b.n[i * 3 + 1] = 0; b.n[i * 3 + 2] = 0; } b.at(GX + .13, 1.0, zb - .3).color(.86, .86, .84).turn([[.06, .11], [.045, 0]], 10, 1, 1); b.color(.18, .40, .14); for (let i = 0; i < 8; i++) b.box(.07, .012, .04, Math.sin(i * 2.4) * .05, .14 + (i % 3) * .04, Math.cos(i * 2.4) * .05); b.at(); R.bake(b, c0);
    scene.add(R.mesh(b, { two: 1 })); R.lamp(scene, 0, { r: .16, bright: 6, size: 1.3 }); out.push(R); }
  return { level: q => out.forEach(R => R.level(q)), rooms: out };
}

// ---- the light of the two windows in the garden: a lamp with a slide in it, so that the cross of the window lies on the path and on the wall
function spill(scene, HZ, M) {
  const slide = pic(canvas(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.filter = 'blur(7px)'; g.fillStyle = '#fff'; const a = w * .17, b = w * .83, m = w / 2, t = 7, q = (b - a) / 4; for (let j = 0; j < 4; j++) { g.fillRect(a, a + j * q + t / 2, m - a - t, q - t); g.fillRect(m + t, a + j * q + t / 2, b - m - t, q - t); } }), { clamp: 1 });
  return [[HZ - 2.4, .62, -.5], [HZ + 3.1, .50, .9]].map(([z, ang, dz]) => { const l = new T.SpotLight(new T.Color(1, .66, .34), M ? 7 : 30, 15, ang, .2, 1.7); l.position.set(GX + 1.5, 2.55, z); l.target.position.set(20.6, 0, z + dz); l.map = slide; l.userData.k = l.intensity; scene.add(l, l.target); return l; });
}

// ---- things of a family, in the garden and on the step. All of them stand where nobody can walk (the garden is closed; the path to the door stays free)
function garden(W, scene, HZ) {
  const b = new Build(), ring = (x, y, z, r, t, ry, rx = 0, n = 18) => { b.at(x, y, z, ry, rx); b.tube(Array.from({ length: n + 1 }, (_, i) => V(Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r, 0)), t, 6); b.at(); };
  // a bike against the wall under the shutter
  { const X = 23.86, Z = HZ - .85, lean = -.16; const P = (z, y) => V(0, y, z); b.at(X, 0, Z, 0, 0, lean); b.color(.03, .03, .03); for (const z of [-.52, .52]) { b.tube(Array.from({ length: 21 }, (_, i) => V(0, .34 + Math.sin(i / 20 * 6.2832) * .33, z + Math.cos(i / 20 * 6.2832) * .33)), .022, 6); b.color(.5, .5, .5); for (let i = 0; i < 6; i++) { const a = i / 6 * k; b.tube([V(0, .34 + Math.sin(a) * .31, z + Math.cos(a) * .31), V(0, .34 - Math.sin(a) * .31, z - Math.cos(a) * .31)], .004, 3); } b.color(.03, .03, .03); }
    b.color(.55, .08, .06).tube([P(-.52, .34), P(-.12, .36), P(.18, .80), P(-.28, .82), P(-.52, .34)], .018, 6).tube([P(-.12, .36), P(-.28, .82)], .018, 6).tube([P(.18, .80), P(.30, .90), P(.52, .34)], .018, 6); b.color(.05, .05, .05).box(.10, .04, .24, 0, .90, -.30).tube([P(-.28, .82), P(-.30, .89)], .012, 5).tube([V(-.24, .98, .30), V(0, .93, .30), V(.24, .98, .30)], .012, 5); b.color(.5, .5, .5).tube([P(.30, .90), P(.30, .95)], .012, 5); ring(X, .36, Z - .12, .09, .008, k / 2); b.at(); }
  // a ball in the grass, a watering can and a hose at the tap, boots and a mat at the door
  b.at(22.55, .11, HZ + 2.45).color(.82, .82, .80).sheet(10, 8, (u, v) => { const a = u * 6.2832, q = v * 3.1416; return [Math.sin(q) * Math.cos(a) * .11, Math.cos(q) * .11, Math.sin(q) * Math.sin(a) * .11]; }, 1, 1, true); b.color(.05, .05, .05); for (let i = 0; i < 6; i++) { const a = i * 1.05, q = .9 + (i % 2) * 1.2; b.box(.05, .012, .05, Math.sin(q) * Math.cos(a) * .106, Math.cos(q) * .106, Math.sin(q) * Math.sin(a) * .106); }
  b.at(23.25, 0, HZ - .35, .6).color(.10, .30, .16); round(b, .12, 0, .26, 12); b.tube([V(.11, .10, 0), V(.30, .24, 0), V(.38, .30, 0)], .016, 6).tube([V(-.11, .06, 0), V(-.22, .16, 0), V(-.11, .24, 0)], .012, 5); b.color(.30, .30, .28).box(.05, .03, .08, .39, .31, 0);
  b.at(); b.color(.45, .45, .42).box(.04, .04, .10, 24.26, .62, HZ - .95).color(.55, .08, .06).box(.02, .07, .02, 24.20, .66, HZ - .95); b.color(.12, .34, .14); for (let i = 0; i < 4; i++) ring(24.21 - i * .012, .42, HZ - .95, .17 - i * .006, .014, k / 2); b.tube([V(24.16, .26, HZ - .95), V(23.95, .03, HZ - .8), V(23.6, .025, HZ - .5), V(23.45, .025, HZ - .1)], .014, 6);
  b.at(23.8, .22, HZ + 1.0).color(.20, .13, .08).box(.44, .02, .74, 0, .01, 0).color(.30, .22, .12).box(.36, .022, .64, 0, .012, 0); for (const [z, ry, c] of [[.62, .2, [.10, .16, .30]], [.74, -.1, [.10, .16, .30]], [.50, .5, [.62, .52, .10]]]) { b.at(24.12, .22, HZ + 1.0 + z, ry).color(...c).box(.09, .06, .24, 0, .03, 0); round(b, .045, .03, .30, 8); } b.at();
  // washing on a line between the house and a pole: tea towels, a small shirt, socks
  { const z = HZ + 4.45, x0 = 20.5, x1 = 24.25, y = 1.86, sag = x => y - .10 * 4 * ((x - x0) / (x1 - x0)) * (1 - (x - x0) / (x1 - x0)); b.color(.30, .30, .28).tube([V(x0, 0, z), V(x0, 1.95, z)], .022, 6).box(.5, .03, .03, x0, 1.93, z); b.color(.75, .75, .72).tube(Array.from({ length: 13 }, (_, i) => { const x = mix(x0, x1, i / 12); return V(x, sag(x), z); }), .004, 4);
    for (const [x, w, h, c] of [[21.0, .42, .60, [.70, .68, .62]], [21.6, .42, .60, [.62, .16, .12]], [22.35, .50, .56, [.12, .20, .40]], [23.0, .12, .26, [.70, .70, .68]], [23.18, .12, .26, [.70, .70, .68]], [23.65, .44, .62, [.66, .60, .40]]]) { b.color(...c).sheet(4, 5, (u, v) => [x + (u - .5) * w, sag(x) - .01 - v * h, z + .02 * Math.sin(u * 7 + v * 3 + x)], 1, 1); b.sheet(4, 5, (u, v) => [x + (u - .5) * w, sag(x) - .01 - v * h, z - .006 + .02 * Math.sin(u * 7 + v * 3 + x)], 1, 1, true); b.color(.55, .40, .20).box(.015, .05, .02, x - w * .35, sag(x), z).box(.015, .05, .02, x + w * .35, sag(x), z); } }
  // on the bench: a folded paper and a cap. A number by the door
  b.at(21.5, 0, HZ + 3.7, .3 - k / 2).color(.78, .76, .70).box(.30, .02, .22, .2, .46, 0).color(.12, .18, .30); round(b, .10, .45, .50, 10); b.box(.12, .012, .10, -.35, .456, .09); b.at();
  const e = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: T.DoubleSide })); e.userData.look2 = 1; scene.add(e); return e;
}

// ---- the street lamps: a halo at each head, a cone of light in the mist, a pool on the ground. Red lamps on the far towers
function lamps(W, scene, HZ, M) {
  const POSTS = [[-4.9, 24.5, 1], [-7.8, 1.6, 1], [16.2, 9, 1], [16.4, 25, 1], [-8.2, -17, .7], [16.2, -17, .7]], H = 4.36, made = {};
  if (!M) {
    // halos: the six heads, the lamps at the two other doors, the bus shelter
    const P = [], C = []; for (const [x, z, s] of POSTS) { P.push(x + .62, H - .05, z); C.push(1 * s, .64 * s, .30 * s); } for (const z of [HZ - 13 + .15, HZ + 13 + .15]) { P.push(24.16, 2.15, z); C.push(.5, .32, .15); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    made.halo = soft(new T.Points(g, new T.PointsMaterial({ map: dotTex(), size: 3.4, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); made.halo.frustumCulled = false; scene.add(made.halo);
    // cones: brighter at the head, nothing at the ground, soft at the edges
    const c = new Build(); for (const [x, z, s] of POSTS) { c.at(x + .62, 0, z); const n = 20, base = c.p.length / 3; for (let j = 0; j <= 6; j++) for (let i = 0; i <= n; i++) { const v = j / 6, a = i / n * 6.2832, r = .12 + v * 3.3, f = s * Math.pow(1 - v, 1.6); c.color(f, f * .62, f * .30); c.v(Math.cos(a) * r, H - .1 - v * (H - .12), Math.sin(a) * r, Math.cos(a), .3, Math.sin(a), i / n, v); } for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i; c.quad(a, a + 1, a + n + 2, a + n + 1); } } c.at();
    made.cone = soft(new T.Mesh(c.geo(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: .11 } }, vertexShader: `attribute vec3 color; varying vec3 vC, vN, vV; void main(){ vC=color; vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec3 vC, vN, vV; uniform float k; void main(){ float e=abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(vC*k*e*e,1.); }` }))); scene.add(made.cone);
    // pools on the ground
    const q = new Build(); for (const [x, z, s] of POSTS) { q.at(x + .62, .022, z).color(.50 * s, .30 * s, .13 * s); const r = 6.2; q.quad(q.v(-r, 0, r, 0, 1, 0, 0, 0), q.v(r, 0, r, 0, 1, 0, 1, 0), q.v(r, 0, -r, 0, 1, 0, 1, 1), q.v(-r, 0, -r, 0, 1, 0, 0, 1)); } q.at();
    made.pool = soft(new T.Mesh(q.geo(), new T.MeshBasicMaterial({ map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); made.pool.material.color.setScalar(.55); scene.add(made.pool);
    // the far towers and the water tower
    const bp = []; for (const [x, y, z] of [[-6, 44.5, -88], [24, 44.5, -98], [58, 38.5, -76], [-74, 44.5, -60]]) bp.push(x, y, z); const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3));
    made.red = soft(new T.Points(bg, new T.PointsMaterial({ map: dotTex(), size: 5, sizeAttenuation: true, color: new T.Color(3, .12, .06), transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); made.red.frustumCulled = false; scene.add(made.red);
  }
  return made;
}

// ---- mist: a few thin flat sheets that lie over the lawns and drift
function mist(scene, M) {
  const b = new Build(), R = rng(31), tex = pic(canvas(128, 128, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), { clamp: 1 });
  for (const [x0, x1, z0, z1, n] of [[-24, -6.4, 4, 22, 6], [-3.2, 14.8, 11.5, 22, 5], [-24, -10, -32, -1, 5], [-6.4, 14.8, -35, -19, 4], [20, 24, -12, 18, 3], [-2, 14, -16, 0, 3]]) for (let i = 0; i < n; i++) { const x = mix(x0, x1, R()), z = mix(z0, z1, R()), r = 5 + R() * 5, y = .35 + R() * .7, f = .6 + R() * .4; b.color(f, f, f); b.quad(b.v(x - r, y, z + r * .7, 0, 1, 0, 0, 0), b.v(x + r, y, z + r * .7, 0, 1, 0, 1, 0), b.v(x + r, y, z - r * .7, 0, 1, 0, 1, 1), b.v(x - r, y, z - r * .7, 0, 1, 0, 0, 1)); }
  const e = soft(new T.Mesh(b.geo(), new T.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: M ? .20 : .16 }))); e.material.color.setRGB(...(M ? [.95, .80, .66] : [.16, .21, .34])); e.renderOrder = 2; scene.add(e); return e;
}

// ---- the moon: a disc that is really bright, far behind everything, where the light of the night comes from
function moon(scene, SUN) {
  const d = SUN.clone().normalize(), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { dir: { value: d } },
    vertexShader: `uniform vec3 dir; varying vec2 v; void main(){ v=position.xy; vec3 r=normalize(cross(vec3(0.,1.,0.),dir)), u=cross(dir,r); vec3 p=dir*9.+(r*position.x+u*position.y)*1.5; vec4 q=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(p,1.); gl_Position=q.xyww; }`,
    fragmentShader: `varying vec2 v; float h(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.23); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
      void main(){ float r=length(v)*2., R=.115, d=1.-smoothstep(R*.93,R,r); vec2 q=v*2./R; float sea=smoothstep(.45,.7,n(q*1.4+3.)*.6+n(q*3.1)*.4); float lit=smoothstep(-.55,.25,q.x*.8+q.y*.35+sqrt(max(0.,1.-dot(q,q)))*.9);
        vec3 c=vec3(.93,.95,1.)*(1.-.38*sea)*lit*d*7.; c+=vec3(.45,.55,.85)*(.55*exp(-r*r*70.)+.10*exp(-r*5.))*(1.-d*.8); gl_FragColor=vec4(c,1.); }` });
  const e = soft(new T.Mesh(new T.PlaneGeometry(1, 1), m)); e.frustumCulled = false; e.renderOrder = -.5; scene.add(e); return e;
}

// ---- everything together. o: { M: the morning, HZ: where the house stands along the lane }
export async function build2(W, scene, renderer, Q, o) {
  const { M, HZ } = o, wins = [{ z: HZ - 2.4, w: 1.5 }, { z: HZ + 3.1, w: 1.1 }];
  SKIES.darkhome = M ? SKIES.darkhome_am : PM;
  openWindows(W, scene, wins);
  // the moon is silver, not blue paint: the old light of the night was a strong blue, and with the new sky the whole place turned blue
  if (!M && W.sun) W.sun.color.setRGB(.52, .585, .73);
  const home = rooms(W, scene, HZ, M), sp = spill(scene, HZ, M), things = garden(W, scene, HZ), L = lamps(W, scene, HZ, M), fog = mist(scene, M), mn = M ? null : moon(scene, W.SUN);
  // the lit windows of the blocks had no material of their own and were plain white: now each keeps its warm colour and glows
  if (W.lampglass) { W.lampglass.material = new T.MeshBasicMaterial({ vertexColors: true }); W.lampglass.material.color.setScalar(M ? .5 : 1.7); }
  // the window under the roof: a small night light
  if (!M) { const e = soft(new T.Mesh(new T.PlaneGeometry(.92, 1.0), new T.MeshBasicMaterial({ map: dotTex(), color: new T.Color(.55, .30, .12), transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); e.position.set(24.238, 4.62, HZ); e.rotation.y = -k / 2; scene.add(e); W.night2 = e; }
  // the lamp at the door gets a halo; it goes out with the house
  const door = new T.Sprite(new T.SpriteMaterial({ map: dotTex(), color: new T.Color(1, .62, .28), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); door.position.set(24.16, 2.15, HZ + .15); door.scale.setScalar(M ? .5 : 1.5); soft(door); scene.add(door);
  clutter2('darkhome', { scene, W, HZ, M });
  // after the place is dressed (look2-world.js): the moon of the photograph is enough, the burning sun disc of the day is taken away; the morning has its own row of looks
  let dressed = 0, lvl = 1; W.up.push((t, dt) => {
    if (!dressed) { const D = scene.userData.look2; if (D?.sky) { dressed = 1; if (M) D.id = 'darkhome_am'; else D.sky.material.uniforms.sun = { value: V(0, -1, 0) }; } }
    const q = W.home ? clamp(W.home.intensity / 9) : 1; if (q !== lvl) { lvl = q; home.level(q); for (const l of sp) l.intensity = l.userData.k * q; door.material.opacity = q; if (W.night2) W.night2.material.opacity = q; }
    fog.position.x = Math.sin(t * .05) * 1.6; fog.position.z = Math.cos(t * .037) * 1.2;
    if (L.red) L.red.material.opacity = .25 + .75 * smooth(.0, .25, Math.sin(t * 1.6) * .5 + .5);
  });
  W.look2set = { home, sp, things, L, fog, mn }; return W;
}
