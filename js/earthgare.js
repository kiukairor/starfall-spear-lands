// EARTH, the station from outside: a long front of pale stone with tall arches, a great dome of green copper over the hall, a square clock tower at the corner, torn in two.
// The frame of js/earthmason.js: x along the front (0 = the middle of the dome, 575), z towards the square (0 = 370), y over the floor of the hall.
const EARTH_GARE = { x: 575, z: 370, a: 0, y: 24 };
// Where the upper half of the tower hangs: the middle of its clocks. The film of 4:13 looks at its south face, f in front of that.
const EARTH_TOWERTOP = { x: 536.4, y: 24 + 47.5, z: 376.8, e: [0.05, 0.24, -0.115], f: 4.95 };
const gareTopMatrix = () => { const t = EARTH_TOWERTOP; return new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...t.e)), new THREE.Vector3(1, 1, 1)); };
function gareDraw(T, lv) {
  const S = [172, 164, 148], G = [104, 100, 98], C = [96, 142, 122], K = EMK.plain, W = [255, 190, 116], pane = (o, z) => emPane(T, o, z, W, [6, 4, Math.round((o.p + o.r - o.s) * 10), Math.round(o.a * 2 / (o.p + o.r - o.s) * 32)]);
  const run = (x0, x1, z, n, h, o, dz) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = x0 + (i + 0.5) * w, q = { ...o, x: c }; emBay(T, c - w / 2, c + w / 2, 0, h, z, q, dz, S, EMK.ash); if (!(o.s < 0.1 && i === 0)) pane(q, z - dz + 0.05); else pane({ ...q, s: 6 }, z - dz + 0.05); } emBox(T, x0, x1, 0, h, 0, z, S, EMK.ash, 'lr'); emSweep(T, [[x0, 0], [x0, z], [x1, z], [x1, 0]], [[0, h - 1.3], [0.2, h - 1.1], [0.2, h - 0.6], [0.8, h - 0.1], [0.85, h + 0.3], [0, h + 0.4]], S, K); emBox(T, x0, x1, h + 0.4, h + 1.4, z - 0.5, z - 0.1, S, K, 'fbt'); };
  run(-35, -20, 0.9, 2, 12.8, { a: 2.5, s: 1.2, p: 7.4, r: 2.5 }, 0.85); run(20, 36, 0.9, 2, 12.8, { a: 2.5, s: 1.2, p: 7.4, r: 2.5 }, 0.85); run(-19, 19, 2.4, 1, 0.01, { a: 0.1, s: 0, p: 0.001, r: 0 }, 0.1); run(-16.5, 16.5, 2.4, 3, 16.6, { a: 4.5, s: 0, p: 7.6, r: 4.5 }, 2.3); run(36, 47, 1.6, 1, 14.2, { a: 3.2, s: 1.2, p: 7.4, r: 3.2 }, 1.2); for (const s of [-1, 1]) emBox(T, s * 18.25 - 1.75, s * 18.25 + 1.75, 0, 17.4, 0, 2.7, S, EMK.ash, 'flrt');
  emBox(T, -46, 47, 0, 14, -69, 0, S, EMK.ash, 'blr'); emLid(T, emRect(-46, 47, -69, 0), 12.9, [90, 94, 98], EMK.zinc);
  earthTurned(T, 0, -30, [[17.6, 12.8], [17.6, 17.4], [18.2, 17.8], [17.0, 18.4]], 48, S, K); earthLathe(T, 0, -30, Array.from({ length: 11 }, (_, i) => { const q = i / 10 * 1.47; return [16.6 * Math.cos(q), 18.4 + 14 * Math.sin(q)]; }), 48, C, [16, 3, 4, 0]); earthTurned(T, 0, -30, [[1.9, 32.2], [1.7, 35], [2.1, 35.2], [1.0, 36.8], [0.1, 39.4]], 12, C, EMK.copper);
  // the tower: the half that stands
  const x = -40, z = 6, sq = h => emRect(x - h, x + h, z - h, z + h); emSweep(T, sq(5), [[0.2, 0], [0.2, 1.6], [0, 1.8], [0, 13.2], [0.5, 13.8], [0.5, 14.3], [-0.3, 14.6], [-0.3, 27]], S, EMK.ash, true);
}
function gareTopDraw(T) { // the half that hangs; 0, 0, 0 is the middle of the four clocks
  const S = [172, 164, 148], C = [96, 142, 122], sq = h => emRect(-h, h, -h, h); emSweep(T, sq(4.7), [[0, -17], [0, -4.4], [0.6, -3.9], [0.6, -3.4], [0, -3.3], [0, 3.6], [0.8, 4.2], [0.8, 4.8], [-1.2, 5.0], [-1.2, 10.4], [-0.6, 10.9], [-0.6, 11.3], [-1.6, 11.4]], S, EMK.ash, true); emLid(T, sq(3.1), 11.4, S, EMK.plain);
  earthTurned(T, 0, 0, [[2.6, 11.4], [2.5, 15], [3.0, 15.4], [2.6, 16.2], [1.4, 18], [0.5, 19.2], [0.06, 22]], 8, C, EMK.copper, Math.PI / 8);
  for (let i = 0; i < 4; i++) emAt(T, 0, 0, 0, i * Math.PI / 2, 1, Q => emPane(Q, { x: 0, a: 2.6, s: -2.6, p: 2.6, r: 0 }, 4.95, EM.china, EK.clock));
}
// The bay for taxis, painted on the granite, and its sign: letters are strokes [x0, y0, x1, y1] in a box one wide and one high.
const TAXI_STROKES = { T: [[0, 0.92, 1, 0.92], [0.5, 0, 0.5, 0.92]], A: [[0.04, 0, 0.5, 1], [0.5, 1, 0.96, 0], [0.2, 0.32, 0.8, 0.32]], X: [[0.05, 0, 0.95, 1], [0.05, 1, 0.95, 0]], I: [[0.5, 0, 0.5, 1]] };
function gareWord(T, word, at, w, h, th, col, k) { // at(u, v): the place u along the word and v up, in metres
  let u0 = 0; for (const ch of word) { const cw = ch === 'I' ? w * 0.42 : w; for (const [a, b, c, d] of TAXI_STROKES[ch]) { const ax = u0 + a * cw, ay = b * h, bx = u0 + c * cw, by = d * h, l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l * th / 2, ny = (bx - ax) / l * th / 2; earthQuad(T, at(ax - nx, ay - ny), at(bx - nx, by - ny), at(bx + nx, by + ny), at(ax + nx, ay + ny), [0.01, 0.01], [1, 0.01], [1, 1], [0.01, 1], col, k); } u0 += cw * 1.32; } return u0 - w * 0.32;
}
function gareRank(T, lv) {
  const P = [214, 176, 62], K = EMK.paint, Y = 0.02, x0 = -4, x1 = 18.6, z0 = 7.4, z1 = 14.4, L = (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2; earthQuad(T, [ax + nx, Y, az + nz], [bx + nx, Y, bz + nz], [bx - nx, Y, bz - nz], [ax - nx, Y, az - nz], [0.01, 0.01], [1, 0.01], [1, 1], [0.01, 1], P, K); };
  if (lv) { for (const [a, b, c, d] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) L(a, b, c, d, 0.16); for (const x of [3.4, 11.2]) L(x, z0, x, z1, 0.12); for (const x of [-3.1, 12.1]) gareWord(T, 'TAXI', (u, v) => [x + u, Y, 12.6 - v], 1.35, 3.4, 0.30, P, K); }
  // the sign: a plate of white porcelain, blue letters, a lamp over it, and under it a red plate that says the same to everybody else
  const x = -4.5, z = 14.6, I = [34, 37, 40], C = [226, 226, 218], B = [34, 58, 128], R = [150, 34, 28], E = [16, 6, 0, 0]; earthLathe(T, x, z, [[0.16, 0], [0.16, 0.15], [0.06, 0.3], [0.05, 3.5], [0.02, 3.55]], lv > 1 ? 9 : 5, I, EMK.iron); if (!lv) return;
  for (const [w, y0, y1, c] of [[0.66, 2.62, 3.24, C], [0.40, 1.78, 2.50, R]]) { emBox(T, x - w, x + w, y0, y1, z - 0.03, z + 0.03, c, E, 'fblrtu'); emBox(T, x - w - 0.03, x + w + 0.03, y0 - 0.03, y1 + 0.03, z - 0.02, z + 0.02, I, EMK.iron, 'fblrtu'); }
  for (const s of [-1, 1]) { gareWord(T, 'TAXI', (u, v) => [x + s * (u - 0.505), 2.74 + v, z + s * 0.034], 0.235, 0.38, 0.055, B, E); const q = (a, b, y0, y1, c, d = 0.034) => earthQuad(T, [x + s * a, y0, z + s * d], [x + s * b, y0, z + s * d], [x + s * b, y1, z + s * d], [x + s * a, y1, z + s * d], [0.01, 0.01], [1, 0.01], [1, 1], [0.01, 1], c, E);
    q(-0.27, 0.27, 2.04, 2.16, C); q(-0.15, 0.15, 2.16, 2.27, C); for (const o of [-0.17, 0.17]) q(o - 0.05, o + 0.05, 1.97, 2.06, C, 0.036); earthQuad(T, [x - s * 0.34, 1.85, z + s * 0.038], [x - s * 0.27, 1.82, z + s * 0.038], [x + s * 0.34, 2.43, z + s * 0.038], [x + s * 0.27, 2.46, z + s * 0.038], [0.01, 0.01], [1, 0.01], [1, 1], [0.01, 1], C, E); }
  emBox(T, x - 0.3, x + 0.3, 3.36, 3.44, z - 0.1, z + 0.1, I, EMK.iron, 'fblrtu'); emBox(T, x - 0.24, x + 0.24, 3.31, 3.36, z - 0.07, z + 0.07, [255, 214, 150], EK.fire, 'fblru');
}
function earthGare(root) {
  const L = [[-40, 1, 14, 0.7, 9], [-28, 0.6, 5, 0.4, 6], [-11, 1, 6, 0.6, 8], [0, 1, 6, 0.6, 8], [11, 1, 6, 0.6, 8], [28, 0.6, 5, 0.4, 6]]; emBuild(root, EARTH_GARE, 190, (T, lv) => { gareDraw(T, lv); gareRank(T, lv); const Q = earthPen(); gareTopDraw(Q, lv); const m = gareTopMatrix(); m.premultiply(new THREE.Matrix4().makeTranslation(-575, -24, -370)); earthJoin(T, Q, m); }, L, 0.02);
}
