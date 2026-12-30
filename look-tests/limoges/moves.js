// Recorded human movements (Microsoft Rocketbox), played on any of our bodies and mixed by weight.
import { bytes, clamp } from './kit.js';
export const M = { names: [], c: {} };
export async function loadMoves(file = 'moves') { const j = await (await fetch('data/' + file + '.json')).json(); M.names = j.b; const n = j.b.length; for (const k in j.c) { const c = j.c[k], u = bytes(c.q); M.c[k] = { ...c, name: k, q: new Int16Array(u.buffer), nb: n }; } return M; }
export const blank = () => ({ q: new Float32Array(M.names.length * 4), p: [0, 0, 0], w: 0 });
// add clip c at moment u (0..1, goes round) with weight w
export function add(o, c, u, w) {
  if (w < .002) return; const f = clamp(u - Math.floor(u), 0, .99999) * (c.n - 1), i = f | 0, a = f - i, N = c.nb * 4, A = i * N, B = A + N, q = c.q, Q = o.q; for (let k = 0; k < N; k += 4) { const x0 = q[A + k], y0 = q[A + k + 1], z0 = q[A + k + 2], w0 = q[A + k + 3]; let x = x0 + (q[B + k] - x0) * a, y = y0 + (q[B + k + 1] - y0) * a, z = z0 + (q[B + k + 2] - z0) * a, v = w0 + (q[B + k + 3] - w0) * a; const s = (Q[k] * x + Q[k + 1] * y + Q[k + 2] * z + Q[k + 3] * v < 0 ? -w : w) / 32767; Q[k] += x * s; Q[k + 1] += y * s; Q[k + 2] += z * s; Q[k + 3] += v * s; }
  const P = c.p, a0 = i * 3; for (let e = 0; e < 3; e++) o.p[e] += (P[a0 + e] + (P[a0 + 3 + e] - P[a0 + e]) * a) * w; o.w += w; }
export const clear = o => { o.q.fill(0); o.p[0] = o.p[1] = o.p[2] = 0; o.w = 0; };
