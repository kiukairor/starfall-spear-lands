// The way of the race: straight pieces and arcs, one point every metre. Positive turn = to the right of the driver.
import { rng, clamp } from './kit.js';
export const HALF = 7.4, WALK = 4.2; // half the road, the pavement
const D = Math.PI / 180, P = [['shops', 175, 0], ['t1', 40, 88], ['avenue', 150, 0], ['s1', 75, -58], ['under', 60, 0], ['s2', 75, 58], ['express', 210, 0], ['t2', 40, -88], ['small', 95, 0], ['tunnel', 150, 44], ['tunnel', 50, 0], ['exit', 45, 0], ['bridge', 170, 0], ['t3', 46, -92], ['river', 150, 0], ['port', 250, 0], ['k1', 46, -95], ['dock', 270, 0], ['k2', 58, 160], ['arcade', 270, 0], ['k3', 60, 60], ['ring', 300, 0], ['t4', 60, -22], ['scramble', 170, 0], ['sweep', 125, 36], ['w2', 180, 0, 'ring'], ['c1', 60, 90, 't4'], ['s3', 520, 0, 'avenue'], ['c2', 50, -90, 't2'], ['x2', 130, 0, 'small'], ['c3', 50, -90, 't2'], ['n3', 560, 0, 'express'], ['c4', 60, 90, 't4'], ['final', 250, 0], ['plaza', 60, 0]];
export const R = { x: [], z: [], h: [], k: [], zone: {}, name: [] }; { let x = 0, z = 0, h = 0; for (const [n, L, a, st = n] of P) { const len = Math.round(a ? Math.abs(a) * D * L : L), from = R.x.length; for (let i = 0; i < len; i++) { R.x.push(x); R.z.push(z); R.h.push(h); const k = a ? Math.sign(a) / L : 0; R.k.push(k); R.name.push(st); h -= k; x += Math.sin(h + k / 2); z += Math.cos(h + k / 2); } (R.zone[n] ||= [from, 0])[1] = R.x.length; } }
export const N = R.x.length, FINISH = R.zone.plaza[0] - 6;
// place on the way: s in metres, l = sideways, positive to the LEFT of the driver (+x when driving to +z)
export function at(s, l = 0, o = {}) { const c = clamp(s, 0, N - 1.001), i = Math.floor(c), f = c - i, h = R.h[i] + (R.h[i + 1] - R.h[i]) * f, ov = s - c, sx = Math.sin(h), cz = Math.cos(h); o.x = R.x[i] + (R.x[i + 1] - R.x[i]) * f + cz * l + sx * ov; o.z = R.z[i] + (R.z[i + 1] - R.z[i]) * f - sx * l + cz * ov; o.h = h; o.k = R.k[i]; return o; }
// the nearest place, looked for around an old one
export function near(x, z, s0 = -1, o = {}) { let b = 1e9, bi = 0; const a = s0 < 0 ? 0 : Math.max(0, s0 - 40 | 0), e = s0 < 0 ? N : Math.min(N, s0 + 40 | 0), st = s0 < 0 ? 4 : 1; for (let i = a; i < e; i += st) { const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < b) { b = d; bi = i; } } if (s0 < 0) return near(x, z, bi, o); const h = R.h[bi], dx = x - R.x[bi], dz = z - R.z[bi]; o.s = bi + dx * Math.sin(h) + dz * Math.cos(h); o.l = dx * Math.cos(h) - dz * Math.sin(h); o.h = h; o.k = R.k[bi]; o.d = Math.sqrt(b); return o; }
export const zone = (n, s, m = 0) => s >= R.zone[n][0] - m && s < R.zone[n][1] + m;
export const roofed = (s, m = 0) => zone('tunnel', s, m) || zone('arcade', s, m); // no rain here
// the river: a straight band across the bridge
{ const b = R.zone.bridge, c = at((b[0] + b[1]) / 2 + 4); R.river = { x: c.x, z: c.z, h: c.h, half: 74, end: 580 }; } // it ends in the harbour, behind the port
export const water = (x, z) => (x - R.river.x) * Math.cos(R.river.h) - (z - R.river.z) * Math.sin(R.river.h) > R.river.end ? 9 : ((x - R.river.x) * Math.sin(R.river.h) + (z - R.river.z) * Math.cos(R.river.h)) / R.river.half; // -1..1 is water
// lamps along the way: every 27 m, left and right by turns
export const LAMP = 27;
let a = [1e9, 1e9], b = [-1e9, -1e9]; for (let i = 0; i < N; i++) { a = [Math.min(a[0], R.x[i]), Math.min(a[1], R.z[i])]; b = [Math.max(b[0], R.x[i]), Math.max(b[1], R.z[i])]; } const m = 90, S = Math.max(b[0] - a[0], b[1] - a[1]) + 2 * m; export const MAP = { x: (a[0] + b[0]) / 2 - S / 2, z: (a[1] + b[1]) / 2 - S / 2, size: S };
