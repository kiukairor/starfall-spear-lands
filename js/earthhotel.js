// EARTH, the city hall: whole, clean, every window lit. Eleven bays between two pavilions with steep roofs, a clock between two seated women, a slender metal campanile;
// in front of it a square with a fountain of bronze and porcelain. The frame of js/earthmason.js: x along the front, z towards the square.
const EARTH_HOTEL = { x: 486.8, z: 556, a: Math.PI - 0.19, y: 23.3 };
function hotelDraw(T, lv) {
  const S = [178, 168, 148], G = [112, 106, 102], R = [72, 76, 84], Z = [122, 130, 134], K = EMK.plain, W = [255, 214, 150], F0 = 1.1, F1 = 6.6, F2 = 14.0;
  const part = (x0, x1, z, n, ends) => { emBox(T, x0, x1, 0, F0, -z, z + 0.25, G, EMK.ash, ends); const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = x0 + (i + 0.5) * w; for (const o of [{ x: c, a: w * 0.29, s: F0, p: 4.2, r: w * 0.29 }, { x: c, a: w * 0.25, s: F1 + 0.8, p: 11.4, r: 0 }]) { emBay(T, c - w / 2, c + w / 2, o.s < 3 ? F0 : F1, o.s < 3 ? F1 : F2, z, o, 0.6, S, EMK.ash); emPane(T, o, z - 0.5, W, [6, 4, Math.round((o.p + o.r - o.s) * 10), Math.round(o.a * 2 / (o.p + o.r - o.s) * 32)]); } }
    emBox(T, x0, x1, F0, F2, -z, z, S, EMK.ash, ends.replace('f', '')); };
  part(-13, 13, 10.4, 5, 'fb'); part(-24.2, -13, 11, 3, 'fblr'); part(13, 24.2, 11, 3, 'fblr');
  const cor = [[0, F2 - 0.9], [0.15, F2 - 0.7], [0.15, F2 - 0.4], [0.7, F2], [0.75, F2 + 0.35], [0, F2 + 0.4]]; for (const [x0, x1, z] of [[-13, 13, 10.4], [-24.2, -13, 11], [13, 24.2, 11]]) { emSweep(T, emRect(x0, x1, -z, z), cor, S, K, true); emSweep(T, emRect(x0, x1, -z, z), [[0, F1 - 0.5], [0.25, F1 - 0.35], [0.25, F1], [0, F1 + 0.05]], S, K, true); }
  for (const s of [-1, 1]) { const x0 = s < 0 ? -24.2 : 13, x1 = x0 + 11.2, q = emRect(x0, x1, -11, 11); emSweep(T, q, [[0, F2 + 0.4], [-0.6, F2 + 2], [-2.2, F2 + 8.0], [-3.6, F2 + 12.2]], R, EMK.slate, true); emLid(T, emRect(x0 + 3.6, x1 - 3.6, -7.4, 7.4), F2 + 12.2, Z, EMK.zinc); }
  emSweep(T, emRect(-13, 13, -10.4, 10.4), [[0, F2 + 0.4], [-7.0, F2 + 7.4]], R, EMK.slate, true); emLid(T, emRect(-6, 6, -3.4, 3.4), F2 + 7.4, Z, EMK.zinc);
  emBox(T, -4.4, 4.4, F2, F2 + 3.4, 7, 10.7, S, EMK.ash, 'flrt'); emBox(T, -2.2, 2.2, F2 + 3.4, F2 + 8.2, 7.4, 10.4, S, EMK.ash, 'flrt'); emPane(T, { x: 0, a: 1.45, s: F2 + 4.2, p: F2 + 7.1, r: 0 }, 10.46, EM.china, EK.clock); for (const s of [-1, 1]) emBox(T, s * 3.4 - 0.7, s * 3.4 + 0.7, F2 + 3.4, F2 + 5.8, 8.4, 10.2, S, K, 'flrt');
  const y = F2 + 6.4; emSweep(T, emRect(-2.6, 2.6, -2.6, 2.6), [[0, y], [0, y + 4], [0.4, y + 4.2]], Z, EMK.zinc, true); earthTurned(T, 0, 0, [[2.6, y + 4.2], [1.9, y + 5], [1.7, y + 11.5], [2.1, y + 12], [1.4, y + 14], [0.7, y + 15.6], [0.5, y + 19], [0.03, 43]], 8, Z, EMK.zinc);
}
function hotelFountain(T) { const B = [128, 100, 66], S = [150, 142, 128]; earthTurned(T, 0, 0, [[3.4, 0], [3.4, 0.8], [3.0, 0.8]], 24, S, EMK.plain); earthTurned(T, 0, 0, [[0.8, 0.2], [0.6, 2.2], [1.7, 2.6], [1.6, 2.7], [0.4, 2.8], [0.3, 4.4], [0.8, 4.6], [0.2, 5.4]], 12, B, EMK.bronze); }
function earthHotel(root) {
  const H = EARTH_HOTEL, L = []; for (let i = -5; i <= 5; i++) L.push([i * 4.6, 0.5, 14, 0.55, 7]); emBuild(root, H, 150, hotelDraw, L, 0.05); const f = { x: EARTH_FOUNTAIN[0], z: EARTH_FOUNTAIN[1], a: H.a }; f.y = earthY(f.x, f.z); emBuild(root, f, 60, hotelFountain, null);
}
const EARTH_FOUNTAIN = [487, 497];
