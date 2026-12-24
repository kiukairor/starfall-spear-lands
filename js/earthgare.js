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
function earthGare(root) {
  const L = [[-40, 1, 14, 0.7, 9], [-28, 0.6, 5, 0.4, 6], [-11, 1, 6, 0.6, 8], [0, 1, 6, 0.6, 8], [11, 1, 6, 0.6, 8], [28, 0.6, 5, 0.4, 6]]; emBuild(root, EARTH_GARE, 190, (T, lv) => { gareDraw(T, lv); const Q = earthPen(); gareTopDraw(Q, lv); const m = gareTopMatrix(); m.premultiply(new THREE.Matrix4().makeTranslation(-575, -24, -370)); earthJoin(T, Q, m); }, L, 0.02);
}
