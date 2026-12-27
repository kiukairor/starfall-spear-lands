// What the people of today have on them besides their clothes: a headscarf, headphones, a rucksack, a cloth bag. Made in code like the pieces of js/wardrobe.js, measured on the body, part of its one mesh. Load after js/street.js.
// Metres on a person of 1.83 m, as there.
function headTable(base) { // how far the bare head reaches in every direction from the middle of the skull
  if (base.headTable) return base.headTable; const NU = 36, NV = 24, up = base.up, c = base.headAt, T = new Float32Array(NU * NV), p = base.pieces.head; for (let i = 0; i < p.pos.length; i += 3) { const x = (p.pos[i] - c.x) * up, y = (p.pos[i + 1] - c.y) * up, z = (p.pos[i + 2] - c.z) * up, r = Math.hypot(x, y, z); if (r < 0.03 || r > 0.17) continue; const u = Math.floor((Math.atan2(x, z) / TAU + 0.5) * NU) % NU, v = Math.min(NV - 1, Math.floor(Math.acos(clamp(y / r, -1, 1)) / Math.PI * NV)), k = v * NU + u; T[k] = Math.max(T[k], r); }
  for (let n = 0; n < 6; n++) for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) if (!T[v * NU + u]) { let m = 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const q = T[clamp(v + a, 0, NV - 1) * NU + (u + b + NU) % NU]; m = Math.max(m, q); } T[v * NU + u] = m; }
  const S = T.map((_, k) => { const v = Math.floor(k / NU), u = k % NU; let s = 0, m = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = T[clamp(v + a, 0, NV - 1) * NU + (u + b + NU) % NU]; s += q; m = Math.max(m, q); } return mix(s / 9, m, 0.6); });
  return (base.headTable = d => { const l = Math.hypot(d[0], d[1], d[2]) || 1, u = ((Math.atan2(d[0], d[2]) / TAU + 0.5) * NU - 0.5 + NU) % NU, v = clamp(Math.acos(clamp(d[1] / l, -1, 1)) / Math.PI * NV - 0.5, 0, NV - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => S[b * NU + a % NU]; return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), g); });
}
// How far the clothes of today reach: whatever lies over them has to clear a hoodie as well as a quilted jacket.
function* todayTrunk(base) {
  if (base.todayTrunk) return base.todayTrunk; const tops = [], B = Object.create(base); for (const k of ['top_hoodie', 'top_puffer']) { const p = yield* WEAR[k](base); if (p) tops.push(p); yield; } if (!tops.length) return yield* wearBody(base); B.pieces = Object.assign({}, base.pieces, { top_jacket: yield* folkJoinSteps(tops) }); B.trunk = null; return (base.todayTrunk = yield* wearBody(B));
}
Object.assign(WEAR, {
  // One long cloth: close round the face and over the skull, crossed under the chin, the ends laid over chest and shoulders in loose folds.
  *hat_headscarf(base) {
    headTable(base); yield;
    const up = base.up, c = base.headAt, C = [c.x * up, c.y * up, c.z * up], H = headTable(base), R = base.headR * up, T = yield* todayTrunk(base), pen = new WearPen(base), k = WEAR_STUFF('hat', 'cloth'), head = () => [[base.boneIx.head, 1]], tilt = 0.25, A = [0, -Math.sin(tilt), Math.cos(tilt)], U = [0, Math.cos(tilt), Math.sin(tilt)];
    const at = (s, t) => { // s: round the opening for the face, 0 above the brow; t: from there to the back of the head
      const p = s * TAU, cu = Math.cos(p), su = Math.sin(p), open = cu > 0 ? mix(1.08, 0.94, cu * cu) : mix(1.08, 1.03, cu * cu), b = j => mix(open, Math.PI * 0.985, j), q = b(Math.max(0, (t - 0.08) / 0.92)), sn = Math.sin(q), cs = Math.cos(q), d = [su * sn, U[1] * cu * sn + A[1] * cs, U[2] * cu * sn + A[2] * cs];
      const low = Math.max(0, -d[1] - 0.45), r = clamp(H(d), 0.86 * R, (1.42 - 0.35 * low) * R) + (t < 0.04 ? 0.001 : 0.010 + 0.007 * folkEase(0.05, 0.5, t) + 0.0022 * Math.sin(q * 16 + 2.2 * cu + 3 * su) * folkEase(0.1, 0.35, t)); return [C[0] + d[0] * r, C[1] + d[1] * r, C[2] + d[2] * r]; };
    pen.net(k, 'cloth', 30, 14, at, true, [7, 3], head);
    yield; const chin = C[1] - 0.98 * R, NU = 36, NV = 10, hem = a => { const f = Math.cos(a), s = Math.abs(Math.sin(a)); return mix(f > 0 ? 1.285 : 1.36, 1.475, Math.pow(s, 1.3)); };
    let G = Array.from({ length: NV + 1 }, (_, j) => Array.from({ length: NU }, (_, i) => { const t = j / NV, a = i / NU * TAU, f = Math.cos(a), y = mix(chin + 0.020, hem(a), Math.pow(t, 0.9)), near = 0.066 + 0.014 * Math.abs(Math.sin(a)) + 0.020 * Math.max(0, f), r = mix(near + 0.050 * folkEase(0, 0.35, t), Math.min(0.175, T.over(a, Math.min(y, 1.47))) + 0.014, folkEase(0.15, 0.6, t)); return T.lift([Math.sin(a) * r, y, T.zc * (0.4 + 0.6 * folkEase(0, 0.5, t)) + f * r], 0.012); }));
    yield; for (let n = 0; n < 3; n++) G = G.map((L, j) => (j ? L.map((p, i) => { const q = [L[(i + 1) % NU], L[(i + NU - 1) % NU], G[j - 1][i], G[Math.min(NV, j + 1)][i]], m = [0, 1, 2].map(e => (q[0][e] + q[1][e] + q[2][e] + q[3][e]) / 4); return [mix(p[0], m[0], 0.5), Math.max(mix(p[1], m[1], 0.5), p[1] - 0.004), mix(p[2], m[2], 0.5)]; }) : L)); // laid on the shoulders, then smoothed: cloth has no steps
    yield; pen.net(k, 'cloth', NU, NV, (s, t) => { const i = Math.round(s * NU) % NU, j = Math.round(t * NV), p = G[j][i], a = s * TAU, w = 0.0055 * Math.sin(a * 5 + t * 5 + 1) * folkEase(0.08, 0.4, t) + 0.003 * Math.sin(a * 11 - t * 7) + 0.006 * folkEase(0.3, 1, t), l = Math.hypot(p[0], p[2] - T.zc) || 1; return [p[0] * (1 + w / l), p[1] + 0.006 * folkEase(0.3, 1, t), T.zc + (p[2] - T.zc) * (1 + w / l)]; }, true, [8, 3], (x, y) => { const q = folkEase(chin + 0.01, chin - 0.055, y); return q < 0.999 ? [[base.boneIx.head, 1 - q], [base.boneIx.neck ?? base.boneIx.spine2, q * (1 - folkEase(1.50, 1.42, y))], [base.boneIx.spine2, q * folkEase(1.50, 1.42, y)]] : null; });
    yield; pen.net(k, 'cloth', 22, 5, (s, t) => { const x = mix(-0.075, 0.085, s), a = (s - 0.5) * 2, y = chin - 0.035 - 0.055 * s + (t - 0.5) * (0.05 + 0.03 * (1 - a * a)), b = 0.092 + 0.024 * (1 - a * a) + 0.010 * Math.sin(Math.PI * t); return [x * (1 + 0.1 * t), y, T.zc * 0.5 + b + 0.003 * Math.sin(t * 9)]; }, false, [3, 1], () => [[base.boneIx.neck ?? base.boneIx.spine2, 0.6], [base.boneIx.head, 0.4]], true); // the fold that crosses under the chin
    return yield* pen.done(['top_jacket', 'head']);
  },
  // Headphones over the ears; the bow clears short hair and a woollen hat.
  *wear_phones(base) {
    headTable(base); yield;
    const up = base.up, c = base.headAt, C = [c.x * up, c.y * up, c.z * up], R = base.headR * up, H = headTable(base), pen = new WearPen(base), k = WEAR_STUFF('trim', 'plain'), s = WEAR_STUFF('own', 'metal'), head = () => [[base.boneIx.head, 1]], ear = H([1, -0.12, -0.05]) + 0.014, top = H([0, 1, 0]) + 0.024;
    pen.tube(k, 'plain', Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - 0.5) * Math.PI * 1.04; return [C[0] + Math.sin(a) * (ear + 0.016), C[1] + Math.cos(a) * top, C[2] - 0.05 * R + 0.012 * Math.cos(a)]; }), 0.0062, false, 26, 6, [6, 1], head, 2.1);
    for (const g of [-1, 1]) { pen.box(k, 'plain', [C[0] + g * (ear + 0.004), C[1] - 0.17 * R, C[2] - 0.05 * R], [0.026, 0.078, 0.064], 0.75, head, null, 4); yield; pen.box(s, 'metal', [C[0] + g * (ear + 0.019), C[1] - 0.17 * R, C[2] - 0.05 * R], [0.012, 0.056, 0.046], 0.8, head, null, 3); } return yield* pen.done(['head']);
  },
  // A rucksack of today: a tall soft bag with a pocket, two padded straps.
  *wear_rucksack(base) {
    const T = yield* todayTrunk(base), pen = new WearPen(base), ix = base.boneIx, W = () => [[ix.spine2, 0.75], [ix.spine1, 0.25]], k = WEAR_STUFF('trim', 'nylon'), d = WEAR_STUFF('trim', 'cloth'), z0 = T.zc - T.over(Math.PI, 1.28) - 0.016, sag = (q, x, y) => [q[0] * (1 - 0.13 * Math.max(0, y)), q[1], q[2] + 0.02 * Math.max(0, y)];
    yield; pen.box(d, 'cloth', [0, 1.235, z0 - 0.055], [0.29, 0.45, 0.155], 0.42, W, sag, 6); yield; pen.box(d, 'cloth', [0, 1.145, z0 - 0.130], [0.225, 0.20, 0.06], 0.42, W, null, 4);
    yield; pen.tube(d, 'plain', [[-0.045, 1.455, z0 - 0.03], [-0.03, 1.49, z0 - 0.035], [0.03, 1.49, z0 - 0.035], [0.045, 1.455, z0 - 0.03]], 0.0055, false, 10, 5, [2, 1], W);
    pen.tube(WEAR_STUFF('own', 'metal'), 'metal', [[-0.12, 1.385, z0 - 0.121], [0, 1.40, z0 - 0.127], [0.12, 1.385, z0 - 0.121]], 0.0022, false, 8, 4, [4, 1], W); // the zip
    for (const g of [-1, 1]) { const f = (x, y) => T.zc + wearFront(T.over, x, y) + 0.010, bk = (x, y) => T.zc - Math.min(0.15, T.over(Math.PI, y)) - 0.012, L = [[0.080, 1.41, bk(0, 1.42)], [0.086, 1.508, -0.080], [0.092, 1.545, -0.02], [0.098, 1.523, 0.055], [0.104, 1.43, f(0.104, 1.43)], [0.116, 1.33, f(0.116, 1.33)], [0.138, 1.22, f(0.138, 1.22)], [0.183, 1.14, 0.045], [0.180, 1.08, -0.05], [0.13, 1.05, bk(0, 1.10)]].map(q => [g * q[0], q[1], q[2]]); yield; pen.tube(d, 'plain', L, s => (s < 0.62 ? 0.0085 : 0.005), false, 26, 6, [6, 1], null, 2.9); yield; }
    return yield* pen.done();
  },
  // A cloth bag on a long strap, worn across: it lies on the hip behind the hand.
  *wear_tote(base) {
    const T = yield* todayTrunk(base), pen = new WearPen(base), ix = base.boneIx, hip = () => [[ix.hips, 0.8], [ix.spine1, 0.2]], k = WEAR_STUFF('trim', 'cloth'), a0 = 2.35, rim = (a, y, o) => { const r = Math.min(0.2, T.over(a, y)) + o; return [Math.sin(a) * r, y, T.zc + Math.cos(a) * r]; };
    yield; pen.net(k, 'cloth', 12, 8, (s, t) => { const a = s * TAU, w = Math.sin(a), d = Math.cos(a), m = rim(a0, 0.98, 0.062), y = mix(1.07, 0.80, t), fat = 0.030 * Math.sin(Math.PI * clamp(t * 0.86 + 0.10, 0, 1)) + 0.006, e = [Math.cos(a0), 0, -Math.sin(a0)], o = [Math.sin(a0), 0, Math.cos(a0)]; return [m[0] + e[0] * w * 0.145 + o[0] * d * fat, y + 0.012 * w * w * (t < 0.1 ? 1 : 0), m[2] + e[2] * w * 0.145 + o[2] * d * fat]; }, true, [4, 2], hip);
    yield; const f = (x, y) => [x, y, T.zc + wearFront(T.over, x, y) + 0.010], b = (x, y) => { const r = Math.min(0.2, T.over(Math.PI - Math.asin(x / 0.17), y)); return [x, y, T.zc - Math.sqrt(Math.max(0.0025, r * r - x * x)) - 0.012]; }; /* the back by its own measure, not by that of the front */ const m = rim(a0, 1.06, 0.045); // from the bag over the back to the right shoulder, and down across the chest
    pen.tube(k, 'plain', [m, b(0.05, 1.22), b(-0.04, 1.36), [-0.095, 1.51, -0.075], [-0.105, 1.545, -0.015], [-0.098, 1.515, 0.055], f(-0.06, 1.40), f(0.01, 1.28), f(0.09, 1.16), rim(1.35, 1.08, 0.030), [m[0] + 0.02, m[1] - 0.005, m[2] + 0.05]], 0.0055, true, 40, 5, [9, 1], null, 3.0); return yield* pen.done();
  },
});
Object.assign(FOLK.hides, { hat_headscarf: { hides: ['hair_*'], morphs: { head: 'ears_in' } } });
