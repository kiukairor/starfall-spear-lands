// Clothes made in code, for what the file of the people does not bring along: a man's scarf, a fur collar, the hood let down, robe, parka, pack,
// pads, apron, glasses. Each is measured on the body it is worn on (how far cloth and skin reach in every direction at every height) and moves with
// the points of the body nearest to it. They become part of the one mesh of a person: no extra draw call. Load after js/headgear.js.
// Heights here are metres on a person of 1.83 m; the pieces themselves are kept in the body's own measure.
const WEAR_STUFF = (dye, stuff) => [DYE[dye], STUFF[stuff]];
function wearBody(base) { // the dressed trunk as a table of radii: [height][direction], direction 0 = front, going to the person's left
  if (base.trunk) return base.trunk; const up = base.up, NA = 40, NY = 80, y0 = 0.1, dy = 0.02, R = Array.from({ length: NY }, () => new Float32Array(NA)), S = Array.from({ length: NY }, () => new Float32Array(NA)), zc = -0.01;
  const add = (T, p, fit, far = 0.215) => { if (!p) return; if (fit) p = folkFit(base, fit, p, [fit]); for (let t = 0; t < p.idx.length; t += 3) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0.33, 0.33], [0.5, 0], [0, 0.5], [0.5, 0.5]]) { const q = e => (p.pos[p.idx[t] * 3 + e] * (1 - u - v) + p.pos[p.idx[t + 1] * 3 + e] * u + p.pos[p.idx[t + 2] * 3 + e] * v) * up, x = q(0), y = q(1), z = q(2) - zc; if (Math.abs(x) > far) continue; const j = Math.floor((y - y0) / dy); if (j < 0 || j >= NY) continue; const a = Math.round((Math.atan2(x, z) / TAU + 1) * NA) % NA, r = Math.hypot(x, z); if (r > T[j][a]) T[j][a] = r; } };
  const P = base.pieces; add(R, P.head); add(S, P.head); add(R, P.top_shirt, 'top_shirt'); add(S, P.top_shirt, 'top_shirt'); add(R, P.top_jacket, 'top_jacket'); add(R, P.bottom_trousers); add(S, P.bottom_trousers);
  const smooth = T => { for (let j = 0; j < NY; j++) for (let k = 0; k < NA; k++) if (!T[j][k]) { let s = 0, n = 0; for (let e = 1; e < 6 && !n; e++) for (const [u, v] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { const w = T[j + u] && T[j + u][(k + v + NA) % NA]; if (w > 0) { s += w; n++; } } if (n) T[j][k] = s / n; }
    return T.map((r, j) => r.map((_, k) => { let m = 0, s = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const w = (T[j + u] || r)[(k + v + NA) % NA]; m = Math.max(m, w); s += w; } return mix(s / 9, m, 0.5); })); };
  const look = T => (a, y) => { const u = ((a / TAU + 4) % 1) * NA, v = clamp((y - y0) / dy - 0.5, 0, NY - 1.001), i = Math.floor(u) % NA, j = Math.floor(v), f = u - Math.floor(u), g = v - j; return mix(mix(T[j][i], T[j][(i + 1) % NA], f), mix(T[j + 1][i], T[j + 1][(i + 1) % NA], f), g); };
  const neck = base.boneIx; return base.trunk = { over: look(smooth(R)), under: look(smooth(S)), zc, ix: neck };
}
// How far forward the body is at (x, y).
const wearFront = (rad, x, y, s = 1) => { let z = 0.12; for (let i = 0; i < 6; i++) { const a = Math.atan2(x, z * s), r = rad(s > 0 ? a : Math.PI - Math.atan2(x, z), y); z = Math.sqrt(Math.max(0.0004, r * r - x * x)); } return z * s; };
class WearPen {
  constructor(base) { this.b = base; this.p = folkRaw(); this.w = []; }
  // A net of points; at(s, t) in metres, s along the first way (closed?), kind = [dye, stuff]; weight(x, y, z) = list of [bone, share] or null = like the body beneath.
  net(kind, tile, nu, nv, at, closed, rough = [6, 3], weight = null, flip = false) {
    const p = this.p, o = p.pos.length / 3, w = nu + 1, up = this.b.up; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(closed ? (i % nu) / nu : i / nu, j / nv); p.pos.push(q[0] / up, q[1] / up, q[2] / up); p.nor.push(0, 1, 0); p.uv.push(...hgUv(tile, i / nu * rough[0], j / nv * rough[1])); p.part.push(kind[0], kind[1], 1, 0); p.move.push(0, 0, 0, 0); this.w.push(weight ? weight(...q) : null); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * w + i; if (flip) p.idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); else p.idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } return this;
  }
  tube(kind, tile, pts, fat, closed, n, m, rough = [8, 1], weight = null, flat = 1) { // fat(t, angle) = half thickness
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), F = c.computeFrenetFrames(n, closed), v = new THREE.Vector3(); return this.net(kind, tile, n, m, (s, t) => { const i = Math.round(s * n), k = c.getPointAt(closed ? s % 1 : s), a = t * TAU, f = typeof fat === 'function' ? fat(s, a) : fat; v.copy(F.normals[i]).multiplyScalar(Math.cos(a) * f).addScaledVector(F.binormals[i], Math.sin(a) * f * flat).add(k); return [v.x, v.y, v.z]; }, false, rough, weight);
  }
  box(kind, tile, c, size, round = 0.3, weight = null, bend = null, n = 5) { // a soft box: a ball pressed into a cube
    return this.net(kind, tile, n * 4, n * 2, (s, t) => { const a = s * TAU, b = (t - 0.5) * Math.PI * 0.9999, e = v => Math.sign(v) * Math.pow(Math.abs(v), round), x = e(Math.sin(a)) * e(Math.cos(b)), z = e(Math.cos(a)) * e(Math.cos(b)), y = e(Math.sin(b)); let q = [c[0] + x * size[0] / 2, c[1] + y * size[1] / 2, c[2] + z * size[2] / 2]; return bend ? bend(q, x, y, z) : q; }, true, [3, 2], weight, true);
  }
  done(on = ['top_jacket', 'top_shirt', 'head'], wide = 0.24) { // weights from the nearest points below, evened out
    const b = this.b, p = this.p, up = b.up, L = []; for (const k of on) { const q = b.pieces[k]; if (!q) continue; for (let i = 0; i < q.pos.length / 3; i++) if (Math.abs(q.pos[i * 3]) * up < wide) L.push([q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2], q, i]); }
    const n = p.pos.length / 3, memo = new Map(); for (let i = 0; i < n; i++) {
      let W = this.w[i]; if (!W) { const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], k = [x, y, z].map(e => Math.round(e * 60)).join(); if (memo.has(k)) W = memo.get(k); else { const best = []; for (const q of L) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (best.length < 5 || d < best[4][0]) { best.push([d, q]); best.sort((a, c) => a[0] - c[0]); best.length = Math.min(5, best.length); } } const m = {}; for (const [d, q] of best) for (let e = 0; e < 4; e++) { const s = q[3].sw[q[4] * 4 + e] / (0.0004 + d); if (s) m[q[3].si[q[4] * 4 + e]] = (m[q[3].si[q[4] * 4 + e]] || 0) + s; } W = Object.entries(m).map(([a, c]) => [+a, c]); memo.set(k, W); } }
      W = W.slice().sort((a, c) => c[1] - a[1]).slice(0, 4); const s = W.reduce((t, q) => t + q[1], 0) || 1; for (let e = 0; e < 4; e++) { p.si.push(W[e] ? W[e][0] : 0); p.sw.push(W[e] ? W[e][1] / s : 0); }
    }
    for (const [k] of FOLK_KEYS) p[k] = Float32Array.from(p[k]); p.idx = Uint32Array.from(p.idx); smoothPiece(p); return p;
  }
}
const wearWave = (a, y, k = 0) => Math.sin(a * 3 + y * 40 + k) * 0.5 + Math.sin(a * 7 - y * 55 + k * 2) * 0.3 + Math.sin(a * 13 + y * 90 + k) * 0.2;
// The way a hem swings: hips above, a thigh on each side, the shin low down.
const wearSkirt = base => { const ix = base.boneIx; return (x, y) => { const s = folkEase(-0.10, 0.10, x), h = 0.30 + 0.70 * folkEase(0.72, 1.0, y), low = 0.45 * folkEase(0.5, 0.2, y); return [[ix.hips, h], [ix.upLegL, (1 - h) * s * (1 - low)], [ix.upLegR, (1 - h) * (1 - s) * (1 - low)], [s > 0.5 ? ix.legL : ix.legR, (1 - h) * low * Math.abs(s - 0.5) * 2]]; }; };
const wearRing = (T, y, off, n = 26, from = 0, to = TAU, cap = 9) => // cap: no wider than that, or a collar would ride on the shoulders
  Array.from({ length: n }, (_, i) => { const a = from + (to - from) * i / (to - from > 6 ? n : n - 1), h = typeof y === 'function' ? y(a) : y, r = Math.min(cap, T.over(a, h)) + (typeof off === 'function' ? off(a) : off); return [Math.sin(a) * r, h, T.zc + Math.cos(a) * r]; });
function wearFur(pen, kind, pts, len, n, seed, weight) { // tufts: little locks that stand off a line
  const R = seededRandom(seed), c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false), v = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < n; i++) { const t = R(), k = c.getPointAt(t), g = c.getTangentAt(t), a = R() * TAU; v.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(g).normalize(); u.copy(g).cross(v).normalize(); v.multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a)); w.copy(g).multiplyScalar((R() - 0.5) * 0.9).add(v).normalize(); const l = len * (0.7 + R() * 0.6), s = 0.010 + R() * 0.008, side = new THREE.Vector3().crossVectors(w, g).normalize();
    pen.net(kind, 'cloth', 1, 2, (a1, b1) => { const f = b1 === 0 ? 0.35 : b1, e = (a1 - 0.5) * 2 * s * (b1 > 0.9 ? 0.1 : 1); return [k.x + w.x * l * f + side.x * e, k.y + w.y * l * f + side.y * e - 0.012 * b1 * b1, k.z + w.z * l * f + side.z * e]; }, false, [0.6, 0.6], weight); }
}
const WEAR = {
  // Two loose turns round the neck and one end down the chest.
  wear_scarf(base, far = 0) { // far: over the lapels of a long coat
    const T = wearBody(base), pen = new WearPen(base), k = WEAR_STUFF('trim', 'knit'), turn = (y, off, fat, ph, lean) => { const L = wearRing(T, a => y + far * 0.6 + lean * Math.cos(a) + 0.006 * Math.sin(a * 2 + ph), a => off + far * 0.7 + 0.006 * Math.sin(a * 3 + ph), 28, 0, TAU, 0.086 + far * 0.5); pen.tube(k, 'cloth', L, (s, a) => fat * (1 + 0.16 * wearWave(s * TAU, a / 40, ph)), true, 40, 10, [9, 1.4], null, 1.7); };
    turn(1.492, 0.016, 0.022, 0, -0.030); turn(1.522, 0.004, 0.019, 2, -0.022);
    const end = (x0, y0, y1, wide, ph, out) => pen.net(k, 'cloth', 8, 18, (s, t) => { const y = mix(y0, y1, t), x = x0 + (s - 0.5) * wide * (1 - 0.25 * Math.sin(Math.PI * Math.min(1, t * 1.5 + 0.5))) + 0.012 * Math.sin(t * 5 + ph); return [x, y + (t > 0.97 ? 0.010 * Math.sin(s * 40) : 0), T.zc + wearFront(T.over, x, y) + out + far + 0.006 * Math.sin(s * 11 + t * 3 + ph) * (1 - 0.3 * t)]; }, false, [1.6, 4]);
    end(0.055, 1.475, 1.10, 0.095, 0, 0.020); end(0.02, 1.47, 1.22, 0.085, 2, 0.011); return pen.done();
  },
  wear_scarf_over(base) { return WEAR.wear_scarf(base, 0.036); },
  // A collar of long fur over the shoulders, open at the throat.
  wear_ruff(base) {
    const T = wearBody(base), pen = new WearPen(base), L = wearRing(T, a => 1.496 - 0.026 * Math.cos(a), a => 0.020 + 0.010 * (1 - Math.cos(a)) * 0.5, 22, 0.95, TAU - 0.95, 0.135), k = WEAR_STUFF('trim', 'fur');
    pen.tube(k, 'cloth', L, (s, a) => 0.038 * Math.sin(Math.PI * clamp(s * 0.92 + 0.04, 0, 1)) ** 0.35 * (1 + 0.14 * wearWave(s * 9, a / 9)), false, 34, 9, [10, 2]); wearFur(pen, k, L, 0.052, 620, 5); return pen.done();
  },
  // The hood when it is not up: a heavy fold round the neck that hangs as a bag between the shoulders.
  wear_cowl(base) {
    const T = wearBody(base), pen = new WearPen(base), k = WEAR_STUFF('over', 'cloth'), back = a => Math.pow(0.5 - 0.5 * Math.cos(a), 1.5);
    pen.net(k, 'cloth', 40, 12, (s, t) => { const a = 0.34 + s * (TAU - 0.68), b = back(a), y = 1.50 - 0.012 * (1 - b) - 0.030 * b, q = t * TAU, lift = 0.026 + 0.014 * b, drop = 0.026 + 0.125 * b, out = 0.020 + 0.044 * b, h = y + (Math.cos(q) > 0 ? lift : drop) * Math.cos(q), r = Math.min(0.165, T.over(a, Math.min(1.50, h))) + 0.010 + out * (1 + Math.sin(q)) * (0.55 + 0.45 * Math.max(0, Math.sin(q))) + 0.006 * wearWave(a, t * 0.05, 1) * (0.5 + b); const end = Math.sin(Math.PI * clamp(s * 14, 0, 0.5)) * Math.sin(Math.PI * clamp((1 - s) * 14, 0, 0.5)); return [Math.sin(a) * r, mix(y, h, 0.25 + 0.75 * end), T.zc + Math.cos(a) * (r * (0.9 + 0.1 * end))]; }, false, [9, 3], null, true);
    return pen.done();
  },
  // Work jacket turned into something for the cold: thicker, stitched across, longer, with the fur of its hood round the neck.
  top_parka(base) {
    const q = base.pieces.top_jacket, up = base.up, T = wearBody(base), pen = new WearPen(base), j = Object.assign({}, q, { pos: q.pos.slice() }), P = j.pos; for (let i = 0; i < P.length; i += 3) { const x = Math.abs(P[i]) * up, y = P[i + 1] * up, on = q.part[i / 3 * 4] === DYE.over ? 1 : 0, along = x > 0.24 ? x : y, w = on * (0.010 + 0.007 * Math.abs(Math.sin(along * Math.PI / 0.088))) * (x > 0.24 ? 1 - 0.7 * folkEase(0.66, 0.74, x) : 1) * folkEase(1.53, 1.44, y); for (let e = 0; e < 3; e++) P[i + e] += q.nor[i + e] * w / up; }
    if (q.morph) j.morph = q.morph; smoothPiece(j); const sk = wearSkirt(base); let hem = 9; for (let i = 1; i < q.pos.length; i += 3) hem = Math.min(hem, q.pos[i] * up);
    pen.net(WEAR_STUFF('over', 'cloth'), 'cloth', 44, 7, (s, t) => { const a = 0.10 + s * (TAU - 0.20), y = mix(hem + 0.10, 0.74, t), r = T.over(a, Math.max(y, hem + 0.03)) + 0.017 + 0.020 * t + 0.006 * Math.abs(Math.sin(t * 7)) + 0.004 * wearWave(a, 0); return [Math.sin(a) * r, y, T.zc + Math.cos(a) * r]; }, false, [10, 2], sk, true);
    const c = WEAR.wear_cowl(base), f = new WearPen(base), L = wearRing(T, a => 1.515 - 0.03 * Math.pow(0.5 - 0.5 * Math.cos(a), 1.5), a => 0.034 + 0.050 * Math.pow(0.5 - 0.5 * Math.cos(a), 1.5), 24, 0.40, TAU - 0.40); wearFur(f, WEAR_STUFF('under', 'fur'), L, 0.040, 260, 11); return folkMorphed(folkJoin([j, pen.done(), c, f.done()]), [j]);
  },
  // Work clothes under a long gown with deep folds, a sash, and two bands down the front.
  top_robe(base) {
    const q = base.pieces.top_shirt, up = base.up, T = wearBody(base), pen = new WearPen(base), sk = wearSkirt(base), ov = WEAR_STUFF('over', 'cloth'), tr = WEAR_STUFF('trim', 'cloth'), j = Object.assign({}, q, { pos: q.pos.slice(), part: q.part.slice() });
    for (let i = 0; i < j.pos.length; i += 3) { const x = Math.abs(j.pos[i]) * up, y = j.pos[i + 1] * up, z = j.pos[i + 2] * up, sleeve = folkEase(0.30, 0.66, x); if (j.part[i / 3 * 4] === DYE.top) j.part[i / 3 * 4] = DYE.over; const w = 0.006 + 0.030 * sleeve * (1 - folkEase(0.70, 0.72, x)); for (let e = 0; e < 3; e++) j.pos[i + e] += q.nor[i + e] * w / up; if (x > 0.3 && q.nor[i + 1] < 0) j.pos[i + 1] -= 0.075 * sleeve * sleeve / up; } smoothPiece(j);
    pen.net(ov, 'cloth', 56, 16, (s, t) => { const a = s * TAU, y = mix(1.06, 0.085, Math.pow(t, 0.92)), f = folkEase(0, 0.35, t), r = Math.max(T.under(a, Math.max(y, 0.86)), 0.12) + 0.012 + 0.075 * t + f * (0.013 + 0.012 * t) * (Math.sin(a * 11 + Math.sin(a * 2) * 1.6 + t * 0.8) + 0.4 * Math.sin(a * 23 + 1)); return [Math.sin(a) * r, y + (t > 0.99 ? 0.008 * Math.sin(a * 5) : 0), T.zc + Math.cos(a) * r]; }, true, [14, 5], sk, true);
    pen.net(tr, 'cloth', 44, 6, (s, t) => { const a = s * TAU, y = mix(1.115, 1.015, t), r = Math.max(T.under(a, y), T.under(a, 1.02)) + 0.014 + 0.009 * Math.sin(Math.PI * t) + 0.003 * Math.sin(t * 20 + a * 3); return [Math.sin(a) * r, y + 0.006 * Math.sin(a * 2), T.zc + Math.cos(a) * r]; }, true, [10, 1.2], null, true);
    for (const g of [-1, 1]) { pen.net(tr, 'cloth', 4, 26, (s, t) => { const y = mix(1.505, 0.36, t), x = g * (0.052 + 0.02 * folkEase(1.45, 1.3, y) + (s - 0.5) * 0.058), low = Math.max(0, 1.06 - y) / 0.975; return [x, y, T.zc + (y > 1.02 ? wearFront(T.under, x, y) + 0.014 : wearFront(T.under, x, 0.96) + 0.034 + 0.115 * low) + 0.004 * Math.sin(t * 9 + g) + (Math.abs(s - 0.5) > 0.4 ? -0.004 : 0)]; }, false, [1, 6], (x, y) => y < 1.02 ? sk(x, y) : null); }
    return folkMorphed(folkJoin([j, pen.done(['top_shirt', 'bottom_trousers', 'head']), WEAR.wear_cowl(base)]), [j]);
  },
  // A canvas pack with a flap, side pockets, a rolled blanket on top and straps over the shoulders.
  wear_pack(base) {
    const T = wearBody(base), pen = new WearPen(base), ix = base.boneIx, W = () => [[ix.spine2, 0.8], [ix.spine1, 0.2]], tr = WEAR_STUFF('trim', 'cloth'), le = WEAR_STUFF('trim', 'leather'), me = WEAR_STUFF('own', 'metal'), z0 = -(T.over(Math.PI, 1.28)) + T.zc - 0.012, bag = (q, x, y) => [q[0] * (1 - 0.10 * Math.max(0, y)), q[1] - 0.012 * (1 - x * x) * (y < 0 ? 1 : 0), q[2] + 0.018 * x * x * 0];
    pen.box(tr, 'cloth', [0, 1.265, z0 - 0.075], [0.30, 0.38, 0.16], 0.32, W, bag, 6); pen.box(tr, 'cloth', [0, 1.375, z0 - 0.085], [0.315, 0.17, 0.185], 0.36, W, null, 5); pen.box(tr, 'cloth', [0, 1.185, z0 - 0.160], [0.20, 0.15, 0.055], 0.36, W, null, 4);
    for (const g of [-1, 1]) { pen.box(tr, 'cloth', [g * 0.165, 1.18, z0 - 0.07], [0.06, 0.16, 0.11], 0.4, W, null, 4); pen.net(le, 'plain', 2, 8, (s, t) => { const y = mix(1.40, 1.155, t), z = z0 - 0.085 - Math.max(0.0945 * Math.sqrt(Math.max(0, 1 - ((y - 1.375) / 0.1) ** 4)), 0.084, y < 1.27 ? 0.106 : 0); return [g * 0.075 + (s - 0.5) * 0.022, y, z - 0.004]; }, false, [1, 3], W); pen.box(me, 'metal', [g * 0.075, 1.255, z0 - 0.200], [0.030, 0.026, 0.012], 0.4, W, null, 3);
      const f = (x, y) => T.zc + wearFront(T.over, x, y) + 0.011, bk = (x, y) => T.zc - Math.min(0.15, T.over(Math.PI, y)) - 0.004, line = [[0.085, 1.42, bk(0, 1.42)], [0.088, 1.497, -0.075], [0.092, 1.522, -0.02], [0.096, 1.505, 0.045], [0.100, 1.43, f(0.100, 1.43)], [0.112, 1.33, f(0.112, 1.33)], [0.132, 1.23, f(0.132, 1.23)], [0.163, 1.16, 0.045], [0.168, 1.13, -0.03], [0.13, 1.13, bk(0, 1.13)]].map(q => [g * q[0], q[1], q[2]]);
      pen.tube(le, 'plain', line, (s, a) => 0.0065, false, 26, 6, [6, 1], null, 3.2); }
    pen.tube(WEAR_STUFF('under', 'cloth'), 'cloth', [-0.19, -0.1, 0, 0.1, 0.19].map(x => [x, 1.487 - 0.01 * Math.abs(x) * 5, z0 - 0.085]), (s, a) => 0.056 * Math.sin(Math.PI * clamp(s * 0.98 + 0.01, 0.0, 1)) ** 0.12 * (1 + 0.05 * Math.sin(a * 5 + s * 9)), false, 14, 10, [4, 2], W); for (const g of [-1, 1]) pen.tube(le, 'plain', Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return [g * 0.11, 1.482 + Math.cos(a) * 0.060, z0 - 0.085 + Math.sin(a) * 0.060]; }), 0.006, true, 16, 4, [3, 1], W, 2);
    return pen.done();
  },
  // Hard leather on shoulders and knees, stitched at the edge, a strap behind.
  wear_pads(base) {
    const pen = new WearPen(base), up = base.up, ix = base.boneIx, k = WEAR_STUFF('trim', 'leather');
    const probe = (name, on, c, ax) => { const q = base.pieces[name], f = name === 'top_jacket' && base.kind === 'man' ? folkFit(base, name, q, [name]) : q, N = 24, A = {}; for (let i = 0; i < f.pos.length; i += 3) { const x = f.pos[i] * up, y = f.pos[i + 1] * up, z = f.pos[i + 2] * up; if (!on(x, y, z)) continue; const [cx, cy, cz] = c(x, y), l = ax === 'x' ? x : y, u = ax === 'x' ? y - cy : x - cx, v = z - cz, j = Math.round(l / 0.03), a = Math.round((Math.atan2(u, v) / TAU + 1) * N) % N, r = Math.hypot(u, v); (A[j] || (A[j] = new Float32Array(N)))[a] = Math.max(A[j][a], r); } return (l, a) => { let m = 0; for (let j = -1; j <= 1; j++) { const row = A[Math.round(l / 0.03) + j]; if (row) for (let e = -1; e <= 1; e++) m = Math.max(m, row[(Math.round((a / TAU + 2) * N) + e) % N]); } return m; }; };
    for (const g of [-1, 1]) {
      // knee: middle of the leg measured from the trousers
      let kx = 0, kz = 0, n = 0; const t = base.pieces.bottom_trousers; for (let i = 0; i < t.pos.length; i += 3) { const y = t.pos[i + 1] * up; if (g * t.pos[i] > 0 && Math.abs(y - 0.5) < 0.05) { kx += t.pos[i] * up; kz += t.pos[i + 2] * up; n++; } } kx /= n || 1; kz /= n || 1;
      const R = probe('bottom_trousers', (x, y) => g * x > 0.01 && y > 0.3 && y < 0.72, () => [kx, 0, kz], 'y'), leg = g > 0 ? ix.legL : ix.legR, thigh = g > 0 ? ix.upLegL : ix.upLegR, wk = (x, y) => { const s = folkEase(0.46, 0.60, y); return [[thigh, s], [leg, 1 - s]]; };
      pen.net(k, 'plain', 12, 10, (s, tt) => { const y = mix(0.60, 0.40, tt), a = (s - 0.5) * 2.3 * (1 - 0.30 * Math.pow(Math.abs(tt - 0.5) * 2, 3)), e = Math.max(Math.abs(s - 0.5) * 2, Math.abs(tt - 0.5) * 2), r = Math.max(R(y, a), 0.055) + 0.004 + 0.020 * Math.sqrt(Math.max(0, 1 - e * e * 0.9)) + (e > 0.75 && e < 0.95 ? 0.004 : 0); return [kx + Math.sin(a) * r, y, kz + Math.cos(a) * r]; }, false, [2, 2], wk, true);
      for (const y of [0.565, 0.435]) pen.tube(k, 'plain', Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, r = Math.max(R(y, a), 0.05) + 0.004; return [kx + Math.sin(a) * r, y, kz + Math.cos(a) * r]; }), 0.004, true, 22, 4, [4, 1], wk, 3);
      // shoulder: over the upper arm
      let armY = 0, armZ = 0; { let sy = 0, sz = 0, m = 0; const q = base.pieces.top_jacket; for (let i = 0; i < q.pos.length; i += 3) if (g * q.pos[i] * up > 0.25 && g * q.pos[i] * up < 0.33) { sy += q.pos[i + 1] * up; sz += q.pos[i + 2] * up; m++; } armY = sy / (m || 1); armZ = sz / (m || 1); }
      const R2 = probe('top_jacket', (x, y) => g * x > 0.17 && g * x < 0.36 && y > 1.25, () => [0, armY, armZ], 'x');
      for (const [x0, x1, off] of [[0.200, 0.262, 0.018], [0.246, 0.300, 0.013]]) pen.net(k, 'plain', 14, 6, (s, tt) => { const x = mix(x0, x1, tt), a = Math.PI / 2 + (s - 0.5) * 2.3 * (1 - 0.18 * tt), e = Math.abs(s - 0.5) * 2, r = clamp(R2(g * x, a), 0.060, 0.080) + 0.006 + off * Math.sqrt(Math.max(0, 1 - e * e)) + 0.005 * Math.sin(Math.PI * Math.min(1, tt * 1.2)); return [g * x, armY + Math.sin(a) * r, armZ + Math.cos(a) * r]; }, false, [3, 1], null, g < 0);
    }
    return pen.done(['top_jacket'], 0.4);
  },
  // A smith's apron: leather from the chest to the knee, a pocket, a loop round the neck, tied behind.
  wear_apron(base) {
    const T = wearBody(base), pen = new WearPen(base), k = WEAR_STUFF('trim', 'leather'), sk = wearSkirt(base), wide = y => mix(0.105, 0.185, folkEase(1.30, 1.06, y)), at = (x, y, off) => { const yy = Math.max(y, 0.94); return T.zc + wearFront(T.under, x, yy) + off + 0.05 * folkEase(0.94, 0.55, y); };
    pen.net(k, 'plain', 16, 24, (s, t) => { const y = mix(1.33, 0.56, t), x = (s - 0.5) * 2 * wide(y), e = Math.abs(s - 0.5) * 2; return [x, y - (t > 0.98 ? 0.02 * e * e * -1 : 0), at(x * 0.92, y, 0.026) + 0.004 * wearWave(x * 14, y * 0.3) - 0.004 * (e > 0.95 ? 1 : 0)]; }, false, [3, 5], (x, y) => y < 1.0 ? sk(x, y) : null, true);
    pen.net(k, 'plain', 10, 6, (s, t) => { const y = mix(0.93, 0.80, t), x = (s - 0.5) * 0.23, e = Math.max(Math.abs(s - 0.5) * 2, Math.abs(t - 0.5) * 2); return [x, y, at(x, y, 0.026) + 0.010 * (1 - Math.pow(e, 6)) + 0.001]; }, false, [2, 1], sk, true);
    pen.tube(k, 'plain', wearRing(T, 1.075, 0.010, 26), 0.0045, true, 40, 4, [8, 1], null, 3); for (const g of [-1, 1]) pen.tube(k, 'plain', [[g * 0.10, 1.325], [g * 0.105, 1.40], [g * 0.10, 1.455]].map(([x, y]) => [x, y, T.zc + wearFront(T.under, x, y) + 0.012]).concat([[g * 0.090, 1.505, T.zc + 0.0], [g * 0.055, 1.50, T.zc - 0.075], [0, 1.495, T.zc - 0.095]]), 0.004, false, 20, 4, [5, 1], null, 3); return pen.done(['top_shirt', 'bottom_trousers', 'head']);
  },
  // Two thin round rims, a bridge, and the arms to the ears. No glass: one would only see a reflection.
  face_glasses(base) {
    const e = base.pieces.eyes, up = base.up, pen = new WearPen(base), k = WEAR_STUFF('own', 'metal'), h = () => [[base.boneIx.head, 1]], C = []; for (const g of [-1, 1]) { let x = 0, y = 0, z = -9, n = 0; for (let i = 0; i < e.pos.length; i += 3) if (g * e.pos[i] > 0) { x += e.pos[i]; y += e.pos[i + 1]; z = Math.max(z, e.pos[i + 2]); n++; } C.push([x / n * up, y / n * up - 0.003, z * up + 0.011]); }
    C.forEach((c, i) => { const g = i ? 1 : -1; pen.tube(k, 'metal', Array.from({ length: 18 }, (_, j) => { const a = j / 18 * TAU; return [c[0] + g * 0.0015 + Math.cos(a) * 0.0215, c[1] + Math.sin(a) * 0.0190, c[2] - 0.004 * Math.abs(Math.cos(a)) * (Math.cos(a) * g > 0 ? 1.4 : 0.2)]; }), 0.0011, true, 34, 5, [6, 1], h); pen.tube(k, 'metal', [[c[0] + g * 0.0225, c[1] + 0.004, c[2] - 0.006], [c[0] + g * 0.034, c[1] + 0.005, c[2] - 0.022], [c[0] + g * 0.040, c[1] + 0.003, c[2] - 0.06], [c[0] + g * 0.041, c[1] - 0.001, c[2] - 0.095]], 0.0012, false, 14, 4, [4, 1], h); });
    pen.tube(k, 'metal', [[C[0][0] + 0.0195, C[0][1] + 0.005, C[0][2]], [0, C[0][1] + 0.0085, C[0][2] + 0.004], [C[1][0] - 0.0195, C[1][1] + 0.005, C[1][2]]], 0.0012, false, 8, 5, [2, 1], h); return pen.done(['head']);
  },
};
function folkMorphed(j, parts) { const n = j.pos.length / 3, q = parts[0]; if (q.morph) { j.morph = {}; for (const k in q.morph) { const d = new Float32Array(n * 3); d.set(q.morph[k]); j.morph[k] = d; } } return j; } // the body's own changes of shape stay with the piece they came with
const WEAR_HIDES = { top_robe: { hides: ['torso', 'arms', 'forearms', 'top_shirt', 'legs', 'bottom_trousers'] }, top_parka: { hides: ['torso', 'arms', 'forearms', 'top_shirt'] } };
Object.assign(FOLK.hides, WEAR_HIDES);
function makeWear(base, name) { if (!base.folk || !WEAR[name] || !base.pieces.top_jacket || !base.pieces.top_shirt) return null; try { return base.pieces['made_' + name] || (base.pieces['made_' + name] = WEAR[name](base)); } catch (e) { console.warn('Not made:', name, e.message); return null; } }
