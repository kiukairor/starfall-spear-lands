// China, about 1650, the new set (only with the new look, see look2.js). china.js builds the town as always and calls this once, just before it is done.
// What it does: it hides the flat hills and builds ridges with slopes and valley mist; it closes the empty edges of the town with lime walls, wood ricks, trees and roofs;
// it fills the yard of the cold oven (the start), the workshops, the burning oven and the quay with the things of a kiln town; it lays cart ruts, shards, straw, ash and
// white clay dust on the ground; it adds smoke that catches the fire. Everything solid goes into the builders of the place (no extra draw call) and is a wall by itself (solid.js).
// Rules kept: nothing new above the knee in the guarded lane (z -14 to -58): a pile there would look like a hiding place and not be one. Nothing new in the room of the fight on the quay.
// The middle of the way (|x| < 2.6) stays free everywhere. True to the time: saggars, pine wood, white clay bricks, carrying poles, the wheelbarrow with one big wheel, straw bundles, sampans.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, noise, fbm, canvas, pic, rng } from './kit.js';
import { clutter2 } from './clutter.js';
import { Build } from './kit.js';
const LIME = [.56, .54, .49], TILE = [.105, .110, .120], DARK = [.105, .066, .042];
export default function china2(K, scene, o) {
  const { B, W } = K, { SUN, Y0, KX, KZ, Q0 } = o, R = rng(16502), wd = B.wood, st = B.stone, pl = B.plaster, pn = B.plain, made = [];
  const add = m => { m.userData.look2 = 1; m.userData.soft = 1; scene.add(m); made.push(m); return m; };
  const SKIP = new URLSearchParams(location.search).get('c2') || '';
  // c2=x: none of the new set at all (to count what the look layer alone costs)
  if (SKIP.includes('x')) return;
  K.spot(0, 0, 0, 0);
  // where the new set begins in the big pieces of the town: at the end it is cut out of them again (see apart)
  const from = {}; for (const k in B) from[k] = [B[k].p.length / 3, B[k].i.length];
  // the light of the new look: the sun has almost gone and the air is cool, so that the fire of the oven is the one warm thing
  W.sun.intensity = 2.1; W.sun.color.setRGB(1, .50, .27); scene.traverse(l => { if (l.isHemisphereLight) { l.intensity = .52; l.color.setRGB(.62, .62, .84); l.groundColor.setRGB(.40, .30, .24); } }); if (o.place) o.place.air = { cool: [.070, .085, .150], warm: [.50, .23, .10], dens: .0066 };
  // ==== 1. the hills. The old ones are flat cut-outs (twelve sheets of one colour): they go
  for (const m of scene.children) if (m.isMesh && m.material.isMeshBasicMaterial && m.geometry.attributes.position?.count === 322) m.visible = false;
  if (!SKIP.includes('h')) add(hills(SUN));
  // ==== 2. the edges of the town: lime walls with a tiled top, doors, wood ricks, trees. All of it stands where nobody can walk (|x| > 9)
  const wall = (x0, z0, x1, z1, h = 2.5, door = null) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); K.move((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-dz, dx), () => { pl.color(...LIME).box(L, h, .36, 0, h / 2, 0, .4); st.color(.30, .295, .285).box(L + .02, .34, .46, 0, .17, 0, .4); B.slate.color(...TILE); for (const s of [-1, 1]) K.move(0, h + .10, s * .18, 0, () => B.slate.box(L + .12, .05, .44, 0, 0, 0, 1), s * .42); st.color(.24, .24, .245).box(L + .12, .10, .12, 0, h + .20, 0, 1);
    if (door !== null) { wd.color(...DARK).box(1.7, 2.15, .12, door, 1.07, .16, 1).box(1.7, 2.15, .12, door, 1.07, -.16, 1); wd.color(.17, .105, .065); for (const s of [-1, 1]) for (const f of [-1, 1]) wd.box(.72, 1.9, .05, door + s * .38, 1.0, f * .235, 1); st.color(.30, .29, .28).box(1.9, .12, .7, door, .06, 0, 1); } }); };
  wall(-9.7, 27.7, -9.7, 47.2, 2.7); wall(9.7, 26.7, 9.7, 47.2, 2.7); wall(-9.7, 47.2, 9.7, 47.2, 2.9, 5.4);
  wall(-9.5, 13.9, -9.5, 15.7, 2.6, 0); wall(9.5, 13.9, 9.5, 15.7, 2.6, 0); wall(9.5, -1.15, 9.5, 1.3, 2.6, 0);
  wall(-22.6, -19, -22.6, 5.2, 3.0); wall(-22.6, 5.2, -14.9, 5.2, 3.0);
  // the wood yard beside the burning oven is closed by a low wall of old saggars, as the town builds them
  for (let z = -2.6; z < 5.4; z += .41) { o.sag(-9.15 + (R() - .5) * .04, z, 3 + (R() * 2 | 0)); if (R() < .5) o.sag(-9.55, z + .2, 2 + (R() * 2 | 0)); }
  // pine wood for the ovens, in long ricks: beside the cold oven (one sees them in the very first picture), in the wood yard, beside the burning oven
  o.wood(-5.75, 36.5, Math.PI, 3.7, 2.1); o.wood(5.7, 36.7, Math.PI, 3.5, 1.5); o.wood(-11.6, 1.6, Math.PI / 2, 6.2, 2.3); o.wood(-11.0, KZ - 3.9, Math.PI / 2, 1.7, 2.3); o.wood(-11.0, KZ + 3.95, Math.PI / 2, 1.7, 1.9);
  // saggars beside the cold oven, and a few that fell
  for (const [x, z, n] of [[-3.3, 35.0, 9], [-3.8, 34.95, 7], [-3.55, 35.5, 8], [-4.3, 35.05, 9], [-4.1, 35.55, 6], [-4.8, 35.1, 4], [3.3, 35.2, 8], [3.8, 35.3, 9], [3.55, 35.8, 5], [4.25, 35.35, 7], [-8.9, 35.2, 6], [-8.85, 35.75, 8], [-8.9, 36.3, 7], [8.9, 34.4, 7], [8.9, 35.0, 5], [-11.0, -2.2, 8], [-10.5, -2.1, 6], [-10.7, 5.0, 9], [-11.2, 5.1, 7]]) o.sag(x, z, n);
  // trees behind the walls and between the roofs: dark, against the sky
  if (!SKIP.includes('t')) for (const [x, z, h, c] of [[-12.6, 31.5, 8.5, 0], [13.2, 35.5, 7.5, 0], [-13.5, 45.5, 9.5, 1], [12.0, 50.5, 8, 0], [-3, 53, 10, 1], [-26.5, -3, 9, 0], [-27, -13, 10, 1], [-19, 9.5, 7, 0], [27, -34, 9, 0], [-27, -36, 8.5, 1], [33, 12, 9.5, 0], [17, 14.8, 6.5, 0], [-36, -52, 9, 1], [37, -58, 8.5, 0]]) K.tree(x, z, h, { n: .55, c: c ? [.16, .24, .13] : [.22, .30, .16] });
  // roofs of more workshops behind the walls of the yard, so that the town goes on
  for (const [x, z, ry, w, d, h] of [[-16, 38, Math.PI / 2, 12, 7, 4.2], [16.5, 41, -Math.PI / 2, 12, 7, 4.5], [-2, 62, 0, 16, 8, 4.6], [-32, 8, Math.PI / 2, 13, 8, 4.4], [-33, -26, Math.PI / 2, 12, 8, 4.6]]) o.house(x, z, ry, w, d, h, 'blind', { far: 1 }); K.spot(0, 0, 0, 0);
  // ==== 3. the yard of the cold oven: the first thing one sees
  const dome = (b, x, z, r, h, c, seed = 1, y0 = 0) => K.move(x, y0, z, 0, () => { b.color(...c).sheet(14, 6, (u, v) => { const a = u * 6.28319, q = 1 - v, k = .75 + .5 * noise(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + seed * 3); return [Math.cos(a) * r * q * k, h * (1 - Math.pow(q, 1.7)) * (.8 + .4 * noise(a * 2 + seed, v * 3)) - .01, -Math.sin(a) * r * q * k]; }, 3, 2); });
  const shards = (x, z, r, h, n, seed) => { dome(pn, x, z, r, h, [.40, .37, .33], seed); for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * .9, y = h * (1 - Math.pow(q, 1.7)) * .85; B.china.color(...(R() < .22 ? [.10, .17, .42] : R() < .5 ? [.58, .57, .53] : [.46, .44, .40])); K.move(x + Math.cos(a) * r * q, y + .03, z - Math.sin(a) * r * q, R() * 6, () => B.china.box(.07 + R() * .10, .012, .05 + R() * .07, 0, 0, 0, 1), (R() - .5) * 1.2, (R() - .5) * 1.2); } for (let i = 0; i < 4; i++) { const a = R() * 6.28, q = .5 + R() * .4; K.move(x + Math.cos(a) * r * q, .02, z - Math.sin(a) * r * q, R() * 6, () => o.lo(pn.color(.30, .19, .12), [[.19, 0], [.19, .15], [.17, .15], [.17, .03], [.001, .03]], 10), (R() - .5) * .9, 1.2 + R() * .5); } };
  shards(7.5, 27.35, 1.05, .62, 46, 3); shards(-7.75, 28.0, .8, .42, 26, 7);
  // white clay in small bricks, stacked open so that they dry
  const bricks = (x, z, ry, nx, ny, nz = 2) => K.move(x, 0, z, ry, () => { for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx - (j === ny - 1 ? 1 + (R() * 2 | 0) : 0); i++) { const c = .55 + R() * .10; pn.color(c, c * .97, c * .90); j & 1 ? pn.box(.12, .085, .25, (i - nx / 2 + .5) * .29 + k * .02, .045 + j * .09, (k - nz / 2 + .5) * .27, 1) : pn.box(.25, .085, .12, (i - nx / 2 + .5) * .29, .045 + j * .09, (k - nz / 2 + .5) * .27 + (i & 1) * .01, 1); } });
  bricks(-6.3, 28.0, .12, 6, 7); bricks(-8.0, 19.6, Math.PI / 2, 5, 6); bricks(8.1, 16.6, Math.PI / 2, 6, 5); bricks(-8.05, 6.9, Math.PI / 2 + .1, 7, 8, 3);
  // a long board of unfired bowls on two trestles
  const boards = (x, z, ry, n = 2) => K.move(x, 0, z, ry, () => { for (const s of [-1, 1]) { wd.color(.20, .13, .08).box(.06, .05, .72, s * .85, .60, 0, 1); for (const f of [-1, 1]) K.move(s * .85, 0, f * .30, 0, () => wd.box(.05, .62, .05, 0, .30, 0, 1), f * -.16); } for (let k = 0; k < n; k++) { const zz = (k - (n - 1) / 2) * .30; wd.color(.30, .21, .13).box(2.2, .03, .24, 0, .64, zz, 1); for (let i = 0; i < 9; i++) { if (R() < .1) continue; const c = .40 + R() * .05; pn.color(c, c * .95, c * .86); o.bowl(-.92 + i * .23, .655, zz, .085, pn); } } });
  boards(-4.3, 28.9, .35, 2); boards(5.3, 23.3, Math.PI / 2 - .1, 3);
  // the wheelbarrow with one big wheel in the middle, loaded on both sides
  const wheel = (r, t = .035) => { const P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.28319; P.push(V(0, Math.cos(a) * r, Math.sin(a) * r)); } wd.color(.15, .10, .06).tube(P, t, 6); for (let i = 0; i < 8; i++) { const a = i * .7854; wd.tube([V(0, 0, 0), V(0, Math.cos(a) * r, Math.sin(a) * r)], .02, 5); } wd.tube([V(-.09, 0, 0), V(.09, 0, 0)], .05, 8); };
  const barrow = (x, z, ry, load) => K.move(x, 0, z, ry, () => { K.move(0, .46, 0, 0, () => wheel(.45)); wd.color(.21, .14, .085); for (const s of [-1, 1]) { wd.tube([V(s * .16, .50, -.75), V(s * .20, .50, .55), V(s * .30, .62, 1.35)], .028, 6); wd.box(.40, .035, 1.15, s * .40, .50, -.12, 1); wd.box(.04, .42, .04, s * .16, .72, -.55, 1).box(.04, .42, .04, s * .16, .72, .40, 1); wd.tube([V(s * .16, .93, -.58), V(s * .16, .93, .43)], .022, 5); wd.tube([V(s * .28, .50, .62), V(s * .34, 0, .70)], .025, 5); } wd.box(.36, .04, .05, 0, .50, -.73, 1);
    if (load) { for (const [a, b, n] of [[-.40, -.40, 3], [-.40, .08, 2], [.40, -.42, 2]]) K.move(a, .52, b, 0, () => { let y = 0; for (let i = 0; i < n; i++) { pn.color(.31 + R() * .06, .19, .12); K.move(0, y, 0, R() * 6, () => o.lo(pn, [[.19, 0], [.19, .15], [.185, .17]], 10)); y += .174; } }); pn.color(.50, .46, .38).box(.34, .20, .46, .40, .62, .12); } });
  barrow(4.5, 29.6, -.5, 1); barrow(-8.0, -1.0, 2.6, 0);
  // baskets: a carrying pole with two of them, and single ones
  const basket = (x, z, r = .24, h = .30, full = 0) => K.move(x, 0, z, R() * 6, () => { o.lo(pn.color(.36, .27, .14), [[r * .78, 0], [r, h], [r * .94, h], [r * .74, .02], [.001, .02]], 12); pn.color(.25, .18, .09); const P = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.28319; P.push(V(Math.cos(a) * r, h, Math.sin(a) * r)); } pn.tube(P, .014, 5); if (full) { pn.color(...full); K.move(0, h - .07, 0, 0, () => pn.sheet(10, 3, (u, v) => { const a = u * 6.28319, q = (1 - v) * r * .93; return [Math.cos(a) * q, .10 * (1 - Math.pow(1 - v, 2)), -Math.sin(a) * q]; })); } });
  const yoke = (x, z, ry, full) => K.move(x, 0, z, ry, () => { basket(-.72, 0, .24, .30, full); basket(.72, 0, .24, .30, full); wd.color(.30, .22, .12).tube([V(-.95, .33, .05), V(0, .36, .02), V(.95, .33, .05)], [.016, .024, .016], 6); for (const s of [-1, 1]) for (const f of [-1, 1]) B.cloth.color(.30, .25, .16).tube([V(s * .72 + f * .22, .30, 0), V(s * .74, .34, .04)], .006, 4); });
  yoke(-3.75, 30.7, .5, [.50, .47, .41]); yoke(6.4, 10.5, 1.3, [.16, .13, .10]); basket(7.9, 21.2, .30, .36, [.50, .47, .41]); basket(7.6, 20.6, .26, .30); basket(-8.0, 15.1, .28, .34, [.16, .13, .10]); basket(-7.6, 15.75, .24, .28);
  // a big water jar of brown clay, a ladle on its rim; iron rakes for the ash against the wall of the oven; a heap of cold ash
  const vat = (x, z, h = .9) => K.move(x, 0, z, 0, () => { pn.color(.15, .085, .05).lathe([[.001, 0], [.24, 0], [.30, .08], [.50, .52], [.46, .80], [.36, .93], [.38, 1], [.33, 1], [.32, .93]].map(([a, q]) => [a * h, q * h]), 18, 1, 1); B.burnt.color(.02, .025, .03).lathe([[.001, .88 * h], [.33 * h, .88 * h]], 14, 1, 1); });
  vat(-2.55, 33.35, .95); wd.color(.32, .24, .13).tube([V(-2.40, .92, 33.25), V(-2.0, 1.02, 33.0)], .012, 5); vat(-8.6, -4.9, .8); vat(8.3, 11.6, .85);
  for (const [x, z, along] of [[1.75, 34.42, 1], [1.98, 34.44, 1], [-9.32, -5.55, 0]]) B.iron.color(.05, .045, .04).tube(along ? [V(x, 0, z - .55), V(x, 2.3, z)] : [V(x + .55, 0, z), V(x, 2.3, z)], .013, 5);
  dome(B.burnt, -1.55, 33.9, .75, .22, [.10, .095, .09], 5); dome(B.burnt, -8.75, -10.75, .7, .24, [.11, .10, .095], 9); dome(B.burnt, 1.2, 34.3, .45, .14, [.10, .095, .09], 2);
  // straw to pack the cups: bales, and bundles ready for the ship
  const bundle = (x, y, z, ry, l = .72, r = .22) => K.move(x, y + r, z, ry, () => { pn.color(.46 + R() * .06, .37, .19); K.move(0, 0, 0, 0, () => pn.lathe([[.001, -l / 2], [r * .8, -l / 2], [r, -l * .4], [r, l * .4], [r * .8, l / 2], [.001, l / 2]], 10, 2, 1, .25), Math.PI / 2); B.cloth.color(.24, .19, .11); for (const q of [-.22, 0, .22]) { const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.28319; P.push(V(Math.cos(a) * (r + .008), Math.sin(a) * (r + .008), q * l / .72)); } B.cloth.tube(P, .009, 4); } });
  for (const [x, y, z, a] of [[-8.25, 0, -66.6, .05], [-8.25, 0, -67.1, -.04], [-8.25, 0, -67.6, .06], [-8.22, .39, -66.85, 0], [-8.22, .39, -67.35, .05], [-8.2, .78, -67.1, -.03], [-7.95, 0, -68.5, 1.2], [8.15, 0, -66.9, .1], [8.15, 0, -67.4, 0], [8.12, .39, -67.15, .06], [6.9, 0, 12.9, .4], [-7.9, 0, 17.0, 1.4], [-7.95, 0, 17.55, 1.5]]) bundle(x, y, z, a);
  // ==== 4. the river: two sampans with a roof of mats lie at the quay, left and right of the room of the fight, in the water
  const sampan = (x, z, ry) => K.move(x, -.72, z, ry, () => { const hull = (u, v) => { const t = u * 2 - 1, X = t * 3.4, be = .82 * Math.pow(1 - Math.pow(Math.abs(t), 2.6), .6), top = .42 + .55 * Math.pow(Math.abs(t), 2.4), a = (v - .5) * 2, b = Math.abs(a); return [X, mix(-.35, top, Math.pow(b, .8)), Math.sign(a) * be * Math.pow(b, .5)]; }; wd.color(.13, .085, .055).sheet(24, 12, hull, 3, 2); wd.color(.20, .14, .09); for (let i = 0; i < 9; i++) { const X = -2.5 + i * .62, be = .78 * Math.pow(1 - Math.pow(Math.abs(X / 3.4), 2.6), .6); wd.box(.58, .04, be * 2, X, .36, 0, 1); }
    pn.color(.27, .22, .13).sheet(12, 6, (u, v) => { const a = (u - .5) * 2.7; return [-.9 + v * 2.2, .40 + Math.cos(a) * .80, Math.sin(a) * .76]; }, 6, 6); pn.sheet(12, 6, (u, v) => { const a = (u - .5) * 2.7; return [-.9 + v * 2.2, .385 + Math.cos(a) * .78, Math.sin(a) * .74]; }, 6, 6, true); wd.color(.16, .11, .07); for (const X of [-.9, .2, 1.3]) { const P = []; for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * 2.7; P.push(V(X, .40 + Math.cos(a) * .815, Math.sin(a) * .775)); } wd.tube(P, .022, 5); } wd.color(.30, .24, .14).tube([V(2.9, .9, .3), V(-3.6, 1.5, .5)], .022, 5); });
  sampan(-13.4, Q0 - 1.35, .06); sampan(16.2, Q0 - 1.5, -.08); sampan(-24, Q0 - 2.6, .3);
  for (const [x, a] of [[-13.6, 1], [16.9, -1]]) B.cloth.color(.24, .19, .11).tube([V(x, .55, Q0 + .45), V(x + a * .3, -.1, Q0 - .4), V(x + a * .8, -.28, Q0 - .9)], .012, 5);
  // bamboo poles against the store houses of the quay, a ladder
  for (const [x, z, dx] of [[-8.75, -65.2, .0], [-8.7, -65.5, .05], [-8.78, -65.8, -.04], [8.75, -65.6, 0], [8.7, -66.0, .05]]) pn.color(.42, .40, .22).tube([V(x + Math.sign(x) * -.5, 0, z), V(x + dx, 3.1 + R() * .6, z + dx)], [.028, .018], 6);
  // boats with a lamp out on the river, and a warm light at the ship: its own lanterns light hull and quay a little
  sampan(-31, Q0 - 9.5, -.25); sampan(24, Q0 - 13, .5); sampan(-6, Q0 - 19, 1.2);
  for (const [x, z] of [[-13.4, Q0 - 1.35], [16.2, Q0 - 1.5], [-31, Q0 - 9.5], [24, Q0 - 13], [-6, Q0 - 19]]) { wd.color(.12, .08, .05).tube([V(x + .9, .1, z), V(x + .9, 1.55, z)], .018, 5); o.lamp(x + .9, 1.32, z, .11); }
  o.light(1.6, 2.6, Q0 - 1.2, [1, .58, .28], 5, 13);
  if (W.ship && W.ship.children[1]) { const e = W.ship.children[1], m0 = e.material, m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; if (m0.customProgramCacheKey) m.customProgramCacheKey = m0.customProgramCacheKey; m.emissive = new T.Color(.085, .036, .013); m.emissiveIntensity = 1; e.material = m; }
  // ==== 4b. work in the yard. Low boards with white ware in two rows (the middle stays free: people carry boards there), hens, washing on a bamboo pole behind the start
  for (const [x, z, ry, n] of [[-3.9, 20.6, Math.PI / 2, 3], [-3.9, 17.0, Math.PI / 2 + .04, 3], [3.9, 26.6, Math.PI / 2 - .03, 3], [-4.0, 8.6, Math.PI / 2, 2], [4.0, 4.4, Math.PI / 2 + .05, 3], [4.1, .6, Math.PI / 2, 2]]) boards(x, z, ry, n);
  const hen = (x, z, ry, c) => K.move(x, 0, z, ry, () => { pn.color(...c); K.move(0, .2, 0, 0, () => pn.lathe([[.001, -.13], [.06, -.11], [.085, -.02], [.075, .07], [.04, .12], [.001, .14]], 8, 1, 1), 1.25); K.move(0, .30, .12, 0, () => pn.lathe([[.001, -.05], [.034, -.03], [.036, .02], [.001, .05]], 7, 1, 1), .5); pn.color(c[0] * .7, c[1] * .7, c[2] * .7).box(.012, .10, .10, 0, .27, -.15, 0); pn.color(.55, .07, .05).box(.012, .03, .05, 0, .365, .13, 0); pn.color(.50, .36, .12).box(.012, .012, .035, 0, .315, .18, 0); for (const sx of [-.03, .03]) pn.color(.42, .30, .12).tube([V(sx, .12, 0), V(sx, 0, .01)], .006, 4); });
  for (const [x, z, ry, c] of [[-6.6, 26.2, .4, [.36, .17, .08]], [-6.2, 25.7, 2.2, [.50, .46, .40]], [-7.0, 25.2, -1, [.09, .07, .06]], [6.8, 31.6, 1.8, [.36, .17, .08]], [7.3, 32.3, -.6, [.50, .46, .40]], [-7.2, 13.8, 2.9, [.30, .14, .07]], [7.4, 7.6, .2, [.09, .07, .06]], [6.9, 8.1, 1.4, [.40, .20, .09]]]) hen(x, z, ry, c);
  { const z = 38.6, x0 = 4.6, x1 = 9.0; for (const x of [x0, x1]) pn.color(.42, .40, .22).tube([V(x, 0, z), V(x, 2.05, z)], [.03, .024], 6); pn.tube([V(x0 - .3, 2.0, z), V(x1 + .3, 2.03, z)], .02, 6); let x = x0 + .25; for (const [w, h, c] of [[.95, 1.15, [.06, .09, .19]], [.8, .9, [.34, .31, .25]], [1.0, 1.25, [.07, .10, .20]], [.7, .8, [.40, .38, .34]]]) { B.cloth.color(...c).box(w, h, .012, x + w / 2, 2.0 - h / 2, z, 0); x += w + .12; } }
  // a warm fill at the mouth of the cold oven, from the side of its lantern, so that a face can be read there
  o.light(-1.15, 1.75, Y0 - 1.3, [1, .62, .34], 2.4, 6.5);
  // ==== 5. the ground itself, and on it shards, straw, ash, white dust. Flat, one walks over them
  if (!SKIP.includes('e')) earth(K, o);
  if (!SKIP.includes('g')) ground(add, R, { Y0, KX, KZ, Q0 });
  // ==== 6. smoke that catches the fire: out of the mouth of the oven and up under the roof, the foot of the column over the chimney, a thin haze in the yards
  const sm = smoke(R, KX, KZ); if (!SKIP.includes('s')) add(sm); W.up.push(t => { sm.material.uniforms.t.value = t; });
  // the light of the fire reaches further into the haze: one more light without shadow, high in the mouth of the shed
  const glow = o.light(KX + 5.5, 3.2, KZ, [1, .40, .12], 9, 22); W.up.push(t => { glow.intensity = 9 * (.85 + .15 * noise(t * 4, 7)); });
  // ==== 4c. the middle of the yard (built last, so that every older thing keeps its place and its dice). The porters walk a long ring: down on one side, back on the other, and they turn at z 22 and at z -13.
  // The things of the work stand inside that ring on the line of the middle, with gaps to cross; the well stands above the ring, beside the straight way from the cold oven. All of it is a wall (solid.js).
  // Nothing of it lies under z 12: two people talk there, and the first picture of the place looks from there to the fire. Nothing is in the guarded lane
  if (!SKIP.includes('m')) {
    const rope = [.42, .36, .24], pail = (x, y, z, r = .16, h = .26) => K.move(x, y, z, R() * 6, () => { o.lo(wd.color(.27, .19, .11), [[r * .84, 0], [r, h], [r * .90, h], [r * .76, .02], [.001, .02]], 10); for (const q of [.28, .78]) o.lo(B.iron.color(.09, .085, .08), [[r * (.845 + .16 * q), h * q - .012], [r * (.853 + .16 * q), h * q + .012]], 10); B.cloth.color(...rope).tube([V(-r * .9, h, 0), V(-r * .5, h + r * .75, 0), V(r * .5, h + r * .75, 0), V(r * .9, h, 0)], .009, 4); });
    // the well: a rim of stone on a slab, a windlass on two posts, the rope, a pail on the slab
    K.move(1.75, 0, 26.3, 0, () => { st.color(.31, .30, .285).box(1.9, .07, 1.9, 0, .035, 0, .5); o.lo(st.color(.35, .34, .32), [[.62, .07], [.63, .14], [.58, .50], [.55, .57], [.45, .57], [.42, .50], [.42, .10]], 16); o.lo(B.burnt.color(.02, .025, .03), [[.001, .16], [.42, .16]], 12);
      for (const s of [-1, 1]) { wd.color(.19, .125, .075).box(.10, 1.50, .10, s * .80, .82, 0, 1); st.color(.31, .30, .285).box(.20, .14, .20, s * .80, .14, 0, .5); }
      wd.color(.21, .14, .085).tube([V(-.80, 1.24, 0), V(.80, 1.24, 0)], .045, 6).tube([V(-.30, 1.24, 0), V(.30, 1.24, 0)], .095, 8); B.cloth.color(...rope).tube([V(-.24, 1.24, 0), V(.16, 1.24, 0)], .112, 8).tube([V(.06, 1.14, .10), V(.05, .60, .02), V(.05, .17, 0)], .011, 4);
      wd.color(.17, .11, .07).tube([V(.80, 1.24, 0), V(.97, 1.24, 0), V(.97, 1.03, .05), V(1.15, 1.03, .05)], .020, 5); pail(-.62, .07, .58); });
    // the pounder for the white stone: a long beam on a pin, one treads on its end and the head falls into a bowl of stone. A bar to hold on, the heap, a basket
    // repairs: the pounder and the vats stood exactly on the line of the middle, and whoever held "forward" from the cold oven walked into the pounder after 15 m.
    // They stand MID to the west now (between the middle and the west lane of the porters), and what lay beside them (heap, basket, step, pails) lies in their row: the straight way is free
    const MID = -.85;
    K.move(MID, 0, 18.55, 0, () => { K.move(0, 0, -1.15, 0, () => o.lo(st.color(.33, .32, .30), [[.37, 0], [.41, .20], [.36, .27], [.25, .27], [.11, .09], [.001, .07]], 12)); dome(pn, 0, -1.15, .21, .15, [.64, .62, .57], 5, .08);
      K.move(0, .61, .15, 0, () => wd.color(.20, .13, .08).box(.13, .13, 2.66, 0, 0, 0, 1), -.146); wd.color(.18, .115, .07).box(.13, .36, .13, 0, .33, -1.15, 1); st.color(.30, .29, .28).box(.15, .12, .15, 0, .16, -1.15, .5);
      for (const s of [-1, 1]) { wd.color(.19, .125, .075).box(.09, .78, .09, s * .16, .39, .35, 1); wd.box(.07, 1.16, .07, s * .46, .58, 1.0, 1); } wd.tube([V(-.24, .64, .35), V(.24, .64, .35)], .03, 6).tube([V(-.52, 1.10, 1.0), V(.52, 1.10, 1.0)], .028, 6);
      st.color(.31, .30, .285).box(.46, .15, .30, .20, .075, 1.42, .5); dome(pn, .04, -2.02, .38, .36, [.60, .58, .53], 9); basket(-.04, 2.12, .24, .30, [.60, .58, .53]); }, 0);
    // three vats in a row, where the clay is washed: white in two of them, a paddle, a sieve, a pail
    K.move(MID, 0, 0, 0, () => { const h = .80; for (const [z, white] of [[15.0, 1], [13.95, 1], [12.9, 0]]) { vat(0, z, h); if (white) pn.color(.66, .64, .60).lathe([[.001, .90 * h], [.325 * h, .90 * h]], 12, 1, 1); }
      wd.color(.30, .22, .13).tube([V(.06, .60, 15.0), V(.27, 1.40, 15.10)], .017, 5).box(.11, .20, .018, .04, .52, 14.98, 1); K.move(0, h, 13.95, 0, () => o.lo(pn.color(.33, .25, .13), [[.31, 0], [.31, .085], [.29, .085], [.29, .012], [.001, .012]], 12)); pail(.16, 0, 14.47, .15, .26); pail(-.04, 0, 12.22, .17, .28); }, 0);
  }
  // the face in the mouth of the cold oven, the first picture of the place: a narrow warm beam from the side of the lantern, on the head and the chest only, so that the brick around stays dark. No shadow
  if (!SKIP.includes('f')) { const s = new T.SpotLight(new T.Color(1, .66, .40), 16, 6.5, .21, 1, 1.6); s.position.set(-.85, 1.62, Y0 - 1.75); s.target.position.set(0, 1.42, Y0 + 1.2); s.castShadow = false; s.userData.look2 = 1; scene.add(s, s.target); }
  // ==== 7. what it costs. The new set is cut out of the big pieces and sorted in bands across the town (apart). c2=a: it stays in the big pieces, as it was
  if (!SKIP.includes('a')) { const parts = apart(B, from); for (const q of parts) { const e = q.b.mesh(K.S[q.k], { cast: !['pane', 'lamp'].includes(q.k), receive: q.k !== 'lamp' && q.k !== 'pane' }); e.userData.look2 = 1; scene.add(e); made.push(e); q.m = e; }
    // the puddles do not draw a band again that lies far from the camera: one could not see it in them
    const done0 = K.done; K.done = (...a) => { const w = done0(...a), mirror = w.reflect; w.reflect = cam => { const z = cam.position.z, off = parts.filter(q => q.m.visible && (z > q.z1 + FAR || z < q.z0 - FAR)); for (const q of off) q.m.visible = false; try { return mirror(cam); } finally { for (const q of off) q.m.visible = true; } }; return w; }; }
  // after the place is done: the small things and the surfaces of the shared kit
  const done = K.done; K.done = (...a) => { const w = done(...a); try { if (!SKIP.includes('c')) clutter2('china', { scene, W: w }); } catch (e) { console.warn('china2: clutter', e); } w.china2 = made; return w; };
}
// ---- a big piece of the town is drawn whole in every picture of the game (the view, the near shadows, the wide shadows, the puddles), also when most of it is behind the camera.
// So the new set is taken out of the big pieces again and sorted by where it stands, in bands across the town. A band that is not in a picture is not drawn there.
// Every band keeps the surface of its big piece, throws and takes shadows as before, and is a wall as before. BANDS: where the bands end (z). FAR: the puddles leave out a band this far away
const BANDS = [24, 4, -20, -45], FAR = 34;
function apart(B, from) {
  const out = []; for (const k in B) { const b = B[k], [v0, i0] = from[k] || [0, 0]; if (b.i.length <= i0) continue; const I = b.i.splice(i0), P = b.p.splice(v0 * 3), N = b.n.splice(v0 * 3), U = b.u.splice(v0 * 2), C = b.c.splice(v0 * 3), Q = [];
    for (let t = 0; t < I.length; t += 3) { const z = (P[(I[t] - v0) * 3 + 2] + P[(I[t + 1] - v0) * 3 + 2] + P[(I[t + 2] - v0) * 3 + 2]) / 3; let n = BANDS.findIndex(e => z >= e); if (n < 0) n = BANDS.length; const q = Q[n] ||= { b: new Build(), at: new Map(), k, z0: 1e9, z1: -1e9 }, e = q.b;
      for (let j = 0; j < 3; j++) { const v = I[t + j] - v0; let w = q.at.get(v); if (w === undefined) { w = e.p.length / 3; q.at.set(v, w); e.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); e.n.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); e.u.push(U[v * 2], U[v * 2 + 1]); e.c.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); q.z0 = Math.min(q.z0, P[v * 3 + 2]); q.z1 = Math.max(q.z1, P[v * 3 + 2]); } e.i.push(w); } }
    for (const q of Q) if (q) { q.at = null; out.push(q); } }
  return out;
}
// ---- ridges all around: near ones dark with trees on the crest, far ones pale; each one is pale at its foot, where the mist lies. Slopes that face the low sun take its light
function hills(SUN) {
  const p = [], c = [], ix = [], cx = 0, cz = -18, NV = 10;
  // side and back distance, distance across the river, heights, how far (0 near .. 1 far), seed
  let ring = 0; const RING = [[58, 150, 6, 7, 0, 3.1], [72, 176, 11, 24, .18, 1.3], [98, 216, 22, 44, .42, 5.7], [150, 268, 44, 74, .70, 9.2], [240, 350, 74, 112, 1, 14.5]];
  // far rings first. All hills are drawn at the far end of the depth (see the shader), each ring one small step nearer than the ring behind it: at one and the same depth their triangles showed through each other in patches
  for (const [rs, rf, hs, hf, k, sd] of RING.slice().reverse()) { ring++; const NU = k < .3 ? 420 : 260, b = p.length / 3; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const az = i / NU * 6.28319, v = j / NV, w = smooth(.25, .85, -Math.cos(az)), R0 = mix(rs, rf, w), q = R0 * .012, ca = Math.cos(az), sa = Math.sin(az);
      let H = mix(hs, hf, w) * (.35 + .95 * Math.pow(noise(ca * q + sd, sa * q + sd * 2), 1.4) + .25 * noise(ca * q * 4 + sd, sa * q * 4 + 4)); H += ((noise(ca * R0 * .22 + 3, sa * R0 * .22) - .5) * 2.6 + (noise(ca * R0 * .6, sa * R0 * .6 + 7) - .5) * 1.2) * (k < .3 ? 1 : .6 + k);
      const D = R0 * .30, g = (fbm(ca * q * 9 + sd, sa * q * 9 + v * 2.2, 3) - .5) * D * .55 * Math.sin(v * 3.14159), r = R0 + v * D + g, y = -2 + (H + 2) * Math.pow(v, .72) * (1 + .10 * (fbm(ca * q * 14, sa * q * 14 + v * 5 + sd, 2) - .5) * (1 - v)) + (fbm(ca * q * 11 + sd * 3, sa * q * 11 + sd, 3) - .5) * H * .55 * Math.sin(Math.min(1, v * 1.15) * 3.14159);
      p.push(cx + sa * r, y, cz + ca * r); c.push(k, v, ring); if (i && j) { const a = b + (j - 1) * (NU + 1) + i - 1, d = a + NU + 1; ix.push(a, d, d + 1, a, d + 1, a + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { sun: { value: SUN.clone().normalize() } }, vertexShader: 'attribute vec3 aC; varying vec3 vP,vN,vC; void main(){ vP=position; vN=normal; vC=aC; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*(1.-aC.b*2.5e-6); }',
    fragmentShader: `varying vec3 vP,vN,vC; uniform vec3 sun; float h(vec2 a){ return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453); } float n(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float k=vC.r, v=vC.g; vec3 N=normalize(vN); if(N.y<0.) N=-N;
        float az=atan(vP.x,vP.z+18.), tl=n(vec2(az*mix(300.,110.,k),k*7.))*.6+n(vec2(az*mix(820.,300.,k),3.))*.4; if(v>1.-mix(.11,.035,k)*tl) discard;
        vec3 e=vP-cameraPosition; float dist=length(e.xz), s=pow(max(dot(normalize(e.xz),normalize(sun.xz)),0.),3.);
        float f=(n(vP.xz*.9+vP.y)*.5+n(vP.xz*2.3+7.)*.3+n(vP.xz*5.1)*.2-.5)*exp(-dist*.012);
        // near ridges dark and green, far ones pale: the colour of a layer comes from how far it is, not from the light on single faces
        vec3 c=k<.3?mix(vec3(.010,.019,.012),vec3(.022,.034,.024),k/.3):k<.6?mix(vec3(.022,.034,.024),vec3(.058,.064,.072),(k-.3)/.3):mix(vec3(.058,.064,.072),vec3(.150,.128,.150),(k-.6)/.4);
        c*=1.+f*1.2; float nl=max(dot(N,sun),0.); c+=vec3(1.,.45,.18)*nl*.035*(.3+k); c+=vec3(.30,.13,.04)*s*k*k*.55;
        vec3 mist=mix(vec3(.150,.135,.170),vec3(.42,.24,.14),s);
        float m=exp(-v*mix(5.5,3.0,k))*mix(.50,.80,k);
        c=mix(c,mist,clamp(m,0.,1.));
        gl_FragColor=vec4(c,1.); }` }));
  // after the sky ball (it writes no depth), and as far as the sky for the haze of the picture: the hills bring their own haze, so they look the same in the puddles
  m.renderOrder = 4;
  m.frustumCulled = false; m.castShadow = m.receiveShadow = false; return m;
}
// ---- flat things on the ground, one draw call: what takes light (shards, straw, ash, white dust).
function ground(add, R, { Y0, KX, KZ, Q0 }) {
  const O = new T.Object3D(), C = new T.Color(), quad = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const put = e => { O.position.set(e.x, e.y || .006, e.z); O.rotation.set(0, e.ry || 0, 0); O.scale.set(e.sx, 1, e.sz); O.updateMatrix(); return O.matrix; };
  // the sheet of four: shards, straw, a soft blot (ash, or white clay dust), small stones
  const sheet = pic(canvas(512, 512, g => { const S = 256, cell = (k, f) => { g.save(); g.translate((k % 2) * S, (k >> 1) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(); g.restore(); };
    cell(0, () => { for (let i = 0; i < 46; i++) { const x = 128 + (R() + R() - 1) * 100, y = 128 + (R() + R() - 1) * 100, r = 4 + R() * 11, a0 = R() * 6.28, n = 3 + (R() * 3 | 0), v = 205 + R() * 50 | 0; g.fillStyle = R() < .2 ? `rgb(${70 + R() * 30 | 0},${100 + R() * 30 | 0},${190 + R() * 40 | 0})` : `rgb(${v},${v - 4},${v - 14})`; g.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.28 + (R() - .5) * .5, q = r * (.6 + R() * .5); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); } });
    cell(1, () => { for (let i = 0; i < 90; i++) { const x = 128 + (R() + R() - 1) * 105, y = 128 + (R() + R() - 1) * 105, a = R() * 3.14, l = 14 + R() * 30; g.strokeStyle = `rgba(${200 + R() * 40 | 0},${170 + R() * 40 | 0},${90 + R() * 40 | 0},${.55 + R() * .4})`; g.lineWidth = 1 + R() * 1.4; g.beginPath(); g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); g.quadraticCurveTo(x + (R() - .5) * 10, y + (R() - .5) * 10, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
    cell(2, () => { for (let i = 0; i < 80; i++) { const q = R() * 6.28, d = Math.pow(R(), .7) * 78, x = 128 + Math.cos(q) * d, y = 128 + Math.sin(q) * d, rr = 14 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); } });
    cell(3, () => { for (let i = 0; i < 60; i++) { const x = 128 + (R() + R() - 1) * 110, y = 128 + (R() + R() - 1) * 110, r = 2 + R() * 5, v = 120 + R() * 90 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 16},.9)`; g.beginPath(); g.ellipse(x, y, r, r * (.6 + R() * .4), R() * 3, 0, 7); g.fill(); } }); }), { clamp: 1 });
  const L = [], F = (cell, x, z, s, col, o = {}) => L.push({ cell, x, z, sx: s * (o.w || 1), sz: s, ry: o.ry ?? R() * 6.28, c: col, y: o.y });
  const WH = [.50, .48, .43], ASH = [.10, .095, .09], STRAW = [.85, .72, .42];
  // the yard of the cold oven
  F(2, 7.4, 27.5, 4.2, WH); F(0, 7.3, 27.6, 2.9, [1, 1, 1]); F(0, 6.2, 28.4, 1.5, [.9, .9, .9]); F(0, -7.6, 28.2, 2.3, [1, 1, 1]); F(2, -6.0, 27.9, 3.4, WH); F(2, -1.5, 33.7, 2.6, ASH); F(2, 1.0, 33.9, 2.0, ASH); F(2, -.2, 32.6, 3.0, [.16, .15, .14]); F(1, 4.6, 30.2, 2.2, STRAW); F(1, -3.4, 29.8, 1.6, STRAW); F(2, -5.0, 29.2, 3.0, WH); F(0, -2.9, 31.2, .9, [1, 1, 1]); F(0, 2.6, 30.9, .8, [1, 1, 1]); F(3, 1.5, 28.4, 1.6, [.5, .45, .4]); F(3, -2.0, 26.6, 1.8, [.5, .45, .4]);
  // the workshops: white dust where clay is worked, straw where cups are packed, shards at the foot of the racks
  for (const [x, z, s] of [[-6.1, 18.6, 4.5], [-6.6, 17.2, 3], [5.4, 19.4, 3.6], [-7.0, 24.2, 3.6], [7.2, 24.0, 3.2], [-7.1, 13.0, 3], [5.0, 23.4, 3.4], [-7.6, 7.2, 3.2], [7.9, 16.6, 2.6], [-7.8, 19.7, 2.4]]) F(2, x, z, s, WH);
  for (const [x, z, s] of [[-6.6, 25.6, 1.3], [6.8, 25.0, 1.2], [-6.5, 12.4, 1.1], [6.4, -9.2, 1.2], [4.3, 14.9, 1.0], [-4.2, 15.6, .9], [3.6, 21.5, .7], [-3.3, 8.2, .8], [2.9, 4.6, .7]]) F(0, x, z, s, [1, 1, 1]);
  for (const [x, z, s] of [[6.7, 12.6, 2.0], [-7.6, 17.3, 2.2], [5.6, 6.0, 1.6], [-5.8, 4.4, 1.5], [7.0, 20.9, 1.6]]) F(1, x, z, s, STRAW);
  for (let i = 0; i < 16; i++) { const z = 26 - R() * 38, x = (R() < .5 ? -1 : 1) * (2.7 + R() * 4.5); F(3, x, z, 1.2 + R() * 1.2, [.5, .45, .4]); }
  // the burning oven: ash and cinders in front of the mouth, bark and chips at the wood
  for (const [x, z, s, c] of [[-8.4, -10.4, 2.6, ASH], [-7.4, -8.0, 3.6, [.14, .12, .11]], [-8.5, -6.0, 2.0, ASH], [-5.4, -9.6, 2.6, [.18, .16, .15]], [-6.6, -3.4, 2.6, [.20, .15, .10]], [-8.0, -1.0, 2.4, [.20, .15, .10]]]) F(2, x, z, s, c);
  F(1, -6.4, -2.9, 1.8, [.55, .40, .24]); F(3, -7.0, -9.6, 1.5, [.28, .22, .20]); F(3, -5.0, -6.4, 1.3, [.28, .22, .20]); F(0, -7.1, -11.9, 1.2, [.8, .7, .6]);
  // the lane of stone: only flat things at the foot of the walls (nothing here may look like a place to hide)
  for (let i = 0; i < 18; i++) { const s = R() < .5 ? -1 : 1, z = -15 - R() * 42; if (Math.abs(z + 38) < 2.2) continue; R() < .5 ? F(0, s * (3.2 + R() * .3), z, .5 + R() * .5, [.9, .9, .88]) : F(R() < .5 ? 1 : 2, s * (3.05 + R() * .4), z, 1 + R() * .8, R() < .5 ? STRAW : WH, { w: .5, ry: 1.57 }); }
  // the quay: straw at the bundles, a little white dust
  F(1, -7.9, -67.2, 2.4, STRAW); F(1, 7.9, -67.0, 1.8, STRAW); F(1, 5.6, -68.6, 1.2, STRAW); F(2, -7.2, -65.0, 2.4, WH); F(0, -6.6, -65.6, .8, [1, 1, 1]);
  const cells = new Float32Array(L.length); L.forEach((e, i) => { cells[i] = e.cell; }); const g = quad.clone(); g.setAttribute('aCell', new T.InstancedBufferAttribute(cells, 1));
  const m = new T.MeshStandardMaterial({ map: sheet, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=(uv+vec2(mod(aCell,2.),1.-floor(aCell/2.)))*.5;'); }; m.customProgramCacheKey = () => 'china2-flat';
  const e = new T.InstancedMesh(g, m, L.length); L.forEach((q, i) => { e.setMatrixAt(i, put({ y: .009 + i * .00002, ...q })); e.setColorAt(i, C.setRGB(...q.c)); }); e.castShadow = false; e.receiveShadow = true; e.renderOrder = 2; add(e);
}
// ---- smoke as flat pictures that turn to the camera, all in one draw call
function smoke(R, KX, KZ) {
  const N = 182, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const s = new Float32Array(N * 4), md = new Float32Array(N); for (let i = 0; i < N; i++) { s.set([R(), R(), R(), R()], i * 4); md[i] = i < 34 ? 0 : i < 62 ? 1 : i < 110 ? 2 : i < 134 ? 3 : 4; } g.setAttribute('aS', new T.InstancedBufferAttribute(s, 4)); g.setAttribute('aM', new T.InstancedBufferAttribute(md, 1)); g.instanceCount = N;
  const tx = pic(canvas(128, 128, (c, w) => { for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * w * .27, rr = w * (.10 + R() * .14), x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, k = c.createRadialGradient(x, y, 0, x, y, rr); k.addColorStop(0, 'rgba(255,255,255,.13)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, w, w); } }), { clamp: 1 });
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, map: { value: tx }, fire: { value: new T.Vector3(KX, 1.2, KZ) } },
    vertexShader: `attribute vec4 aS; attribute float aM; uniform float t; uniform vec3 fire; varying vec2 vU; varying vec4 vC;
      void main(){ float u=fract(t*(.025+aS.y*.02)+aS.x), sz; vec3 p; float a; vec3 c;
        if(aM<.5){ p=fire+vec3(.5+u*u*7.5+sin(aS.z*6.+u*5.)*.5, .9+u*4.6+aS.w*.5, (aS.z-.5)*1.7+sin(aS.w*6.3+u*3.)*1.6*u); sz=1.3+u*4.6; a=sin(u*3.14159)*.11; c=mix(vec3(1.7,.60,.16),vec3(.20,.12,.09),smoothstep(0.,.65,u)); }
        else if(aM<1.5){ p=fire+vec3(-10.4+u*5.+sin(aS.z*6.+u*4.)*.8, 12.6+u*8.5, -u*3.+(aS.w-.5)*1.4); sz=2.2+u*6.; a=sin(u*3.14159)*.34; c=mix(vec3(2.0,.62,.14),vec3(.22,.12,.09),smoothstep(0.,.7,u)); }
        else if(aM>3.5){ float w=fract(t*.006*(.5+aS.y)+aS.x); p=vec3(-70.+aS.z*140.+w*6., .25+aS.y*.9, fire.z-66.-aS.w*46.); sz=9.+aS.y*9.; c=vec3(.16,.14,.17)+vec3(.50,.24,.10)*exp(-abs(p.x+14.)*.03)*.5; a=sin(w*3.14159)*.035; }
        else if(aM>2.5){ float q=floor(aS.z*4.); vec3 b=q<.5?vec3(15.5,4.2,8.):q<1.5?vec3(-15.,4.4,22.):q<2.5?vec3(13.5,4.0,-31.):vec3(-14.5,4.2,-47.); p=b+vec3(u*u*3.2+sin(aS.w*6.+u*4.)*.3*u, u*7.5, sin(aS.w*9.+u*3.)*.5*u); sz=.5+u*2.6; a=sin(u*3.14159)*.10*(1.-u*.5); c=mix(vec3(.30,.24,.20),vec3(.20,.18,.20),u); }
        else { float w=fract(t*.012*(.5+aS.y)+aS.x); p=vec3(-8.+aS.z*16.+sin(t*.05+aS.w*6.)*1.5, .5+aS.y*2.2+w*.6, 34.-fract(aS.w+w*.1)*50.); sz=5.+aS.y*5.; float d=length(p.xz-fire.xz); c=vec3(.16,.13,.13)+vec3(1.3,.48,.14)*exp(-d*.16); a=sin(w*3.14159)*.018*(1.+2.5*exp(-d*.12)); }
        vU=uv; float r=aS.w*6.28+t*.05*(aS.z-.5); vec2 o=position.xy; o=vec2(o.x*cos(r)-o.y*sin(r),o.x*sin(r)+o.y*cos(r));
        vec4 mv=viewMatrix*vec4(p,1.); mv.xy+=o*sz; a*=smoothstep(.6,2.2,-mv.z); vC=vec4(c,a); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying vec4 vC; void main(){ float a=texture2D(map,vU).a*vC.a*3.; if(a<.003) discard; gl_FragColor=vec4(vC.rgb,a); }' }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}

// ---- the ground of a working town, instead of the cobbles: beaten earth in the yards (brown and grey, big patches of white clay dust, ash at the ovens, a paler trodden way down the middle with the prints of feet, puddles that mirror,
// no cart ruts: two tries read as lines painted on a road), stone slabs in the lane and on the quay, green at the wall feet.
// It is the same mesh with a material of its own: lights, shadows and the mirror picture of the place work as on every floor (see floor.js)
function earth(K, { Y0, KX, KZ }) {
  const gu = K.S.gu, g = K.W.ground; if (!g || !gu) return; const m = new T.MeshStandardMaterial({ roughness: .9, metalness: 0 }), F = v => v.toFixed(2);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tRef: gu.tRef, tm: gu.tm, useRef: gu.useRef }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D tRef; uniform mat4 tm; uniform float useRef; float fR,fM; vec2 fN; float hq(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float nq(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y); } float fq(vec2 p){ return nq(p)*.5+nq(p*2.1+3.)*.25+nq(p*4.3+7.)*.125+nq(p*8.7)*.0625; }`)
      .replace('#include <map_fragment>', `vec2 w=vW.xz; float slab=max(step(abs(w.x),4.35)*smoothstep(-12.7,-13.5,w.y),smoothstep(-58.7,-59.5,w.y));
        float big=fq(w*.13+4.)/.94, mid=fq(w*.9+20.)/.94, fine=fq(w*7.)/.94;
        vec3 al=mix(vec3(.150,.108,.074),vec3(.250,.195,.140),smoothstep(.25,.75,big)); al*=.80+.40*mid; al*=.90+.20*fine; al=mix(al,vec3(.21,.20,.18),smoothstep(.74,.82,nq(w*23.))*.35);
        fR=.93; fM=0.; fN=vec2(0.);
        float side=smoothstep(2.0,6.5,abs(w.x)), dust=smoothstep(.46,.68,fq(w*.21+9.)/.94+side*.14)*(1.-slab); al=mix(al,vec3(.32,.28,.22)*(.75+.5*mid),dust*.70);
        vec2 d1=w-vec2(${F(KX + 3.4)},${F(KZ)}), d0=w-vec2(0.,${F(Y0 - 1.6)}); float ash=clamp((exp(-dot(d1,d1)/9.)+exp(-dot(d0,d0)/2.6)*.7)*(.35+mid*1.1),0.,1.); al=mix(al,vec3(.050,.046,.043),ash*.8);
        float zr=smoothstep(-13.5,-10.,w.y)*smoothstep(${F(Y0 + 1)},${F(Y0 - 3)},w.y)*(1.-slab), px=w.x-.45*sin(w.y*.05+1.), way=exp(-px*px/5.5)*zr*(1.-ash);
        al=mix(al,al*1.30+vec3(.022,.018,.012),way*(.35+.45*mid));
        for(int i=0;i<2;i++){ float o=i==0?-.55:.75, dir=i==0?1.:-1.; vec2 fp=vec2(px-o,w.y*dir/.72+float(i)*.37); float sn=floor(fp.y); vec2 fc=vec2(fp.x-(mod(sn,2.)<.5?-.15:.15)-(hq(vec2(sn,3.+float(i)))-.5)*.35,fract(fp.y)-.5);
          float foot=smoothstep(1.,.55,length(fc*vec2(9.5,2.9)))*step(.30,hq(vec2(sn,9.+float(i))))*zr*(1.-ash); al*=1.-.20*foot; fR=mix(fR,.70,foot); }
        float pn=fq(w*.17+11.)/.94, dm=smoothstep(.57,.665,pn)*(1.-slab)*(1.-ash*.8), pd=smoothstep(.655,.70,pn)*(1.-slab)*(1.-ash); al*=1.-.32*dm; fR=mix(fR,.50,dm); al*=1.-.45*pd; fR=mix(fR,.035,pd); fM=max(fM,pd*.94);
        float gw=smoothstep(7.5,8.8,abs(w.x))*(1.-slab)*smoothstep(.38,.60,fq(w*1.9+3.)/.94); al=mix(al,vec3(.034,.058,.022)*(.7+.6*fine),gw*.85);
        vec2 q=w*vec2(1.35,.89); q.x+=.5*floor(q.y); vec2 id=floor(q), f=fract(q); float tone=hq(id), jd=min(min(f.x,1.-f.x)/1.35,min(f.y,1.-f.y)/.89), joint=1.-smoothstep(.006,.030,jd);
        vec3 sl=mix(vec3(.105,.100,.094),vec3(.190,.180,.165),tone)*(.82+.36*mid)*(.92+.16*fine); float wetS=smoothstep(.50,.64,fq(w*.21+30.)/.94+(tone-.5)*.22); sl*=1.-.30*wetS; sl*=1.-.55*joint;
        float mo=joint*smoothstep(2.6,3.7,abs(w.x))*step(w.y,-13.)*step(-59.,w.y); sl=mix(sl,vec3(.030,.050,.020),mo*.7);
        vec2 ed=vec2(smoothstep(.035,0.,f.x/1.35)-smoothstep(.035,0.,(1.-f.x)/1.35),smoothstep(.035,0.,f.y/.89)-smoothstep(.035,0.,(1.-f.y)/.89));
        al=mix(al,sl,slab); fR=mix(fR,mix(.66,.11,wetS)+joint*.25,slab); fM=mix(fM,wetS*.88*(1.-joint),slab); fN=mix(fN,ed*.22,slab);
        diffuseColor.rgb=al;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(fN.x,1.,fN.y,0.)).xyz);')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\nif(useRef>.5){ vec4 rc=tm*vec4(vW,1.); radiance=mix(radiance,min(textureLod(tRef,rc.xy/rc.w+fN*2.2,clamp(roughnessFactor*9.,0.,6.)).rgb,vec3(6.)),fM); }`); };
  m.customProgramCacheKey = () => 'china2-earth'; g.material = m;
}
