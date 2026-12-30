// Small tools: random numbers, noise, a mesh builder, canvas pictures.
import * as T from './lib/three.module.min.js';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 7.1; y = y * 2.01 + 3.7; a *= .5; } return s; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
export function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
export function pic(c, o = {}) { const t = new T.CanvasTexture(c); if (!o.data) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = 8; return t; }
// a normal picture made from a height picture
export function relief(c, k = 2) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data; return canvas(w, h, g => { const o = g.createImageData(w, h), H = (x, y) => s[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = (H(x - 1, y) - H(x + 1, y)) * k, b = (H(x, y + 1) - H(x, y - 1)) * k; const l = 1 / Math.hypot(a, b, 1), i = (y * w + x) * 4; o.data[i] = (a * l * .5 + .5) * 255; o.data[i + 1] = (b * l * .5 + .5) * 255; o.data[i + 2] = (l * .5 + .5) * 255; o.data[i + 3] = 255; } g.putImageData(o, 0, 0); });
}
export class Build {
  static soft = true; constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.m = new T.Matrix4(); this.nm = new T.Matrix3(); this.col = [1, 1, 1]; }
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.m.compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)); this.nm.getNormalMatrix(this.m); return this; }
  color(r, g, b) { this.col = [r, g ?? r, b ?? r]; return this; }
  v(x, y, z, nx, ny, nz, u, w) { const a = V(x, y, z).applyMatrix4(this.m), b = V(nx, ny, nz).applyMatrix3(this.nm).normalize(); this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.u.push(u, w); this.c.push(...this.col); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // box, centre at x y z, photograph laid in metres along the longest side. Nothing real has a perfectly sharp edge: the six sides stop a few millimetres early, and the same 24 points close the gap, so the light rolls round the edge
  box(w, h, d, x = 0, y = 0, z = 0, s = 1) {
    const L = [w, h, d], long = L.indexOf(Math.max(w, h, d)), ou = Math.random() * 7, ov = Math.random() * 7, lo = Math.min(w, h, d), e = this.m.elements, r = Build.soft && lo > .012 && e[13] + e[5] * y - h / 2 < 4.2 ? Math.min(lo * .16, .003 + L[long] * .005, .016) : 0, id = [{}, {}, {}];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, q = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const P = [0, 0, 0], N = [0, 0, 0]; P[ax] = sg * L[ax] / 2; P[a] = i * (L[a] / 2 - r); P[b] = j * (L[b] / 2 - r); N[ax] = sg; let uu = P[a], vv = P[b]; if (a === long) [uu, vv] = [vv, uu]; q.push(this.v(P[0] + x, P[1] + y, P[2] + z, ...N, uu * s + ou, vv * s + ov)); if (r) { const S = [0, 0, 0]; S[ax] = sg; S[a] = i; S[b] = j; id[ax][S.join()] = q[q.length - 1]; } } sg > 0 ? this.quad(...q) : this.quad(q[3], q[2], q[1], q[0]); }
    if (r) { for (let ax = 0; ax < 3; ax++) { const a = (ax + 1) % 3, b = (ax + 2) % 3, at = (f, x, y, z) => { const S = [0, 0, 0]; S[ax] = x; S[a] = y; S[b] = z; return id[f][S.join()]; }; for (const i of [-1, 1]) for (const j of [-1, 1]) { const q = [at(a, -1, i, j), at(a, 1, i, j), at(b, 1, i, j), at(b, -1, i, j)]; i * j > 0 ? this.quad(q[3], q[2], q[1], q[0]) : this.quad(...q); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const k = [x, y, z].join(), q = [id[0][k], id[1][k], id[2][k]]; x * y * z > 0 ? this.i.push(q[0], q[1], q[2]) : this.i.push(q[2], q[1], q[0]); } }
    return this;
  }
  // surface from a function f(u,v)->[x,y,z], normals worked out
  sheet(nu, nv, f, su = 1, sv = 1, flip = false) {
    const b = this.p.length / 3, e = 1e-3, A = V(), B = V(), C = V(), D = V(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nv; A.set(...f(u, w)); const u2 = u > .5 ? -e : e, w2 = w > .5 ? -e : e; B.set(...f(u + u2, w)).sub(A).multiplyScalar(Math.sign(u2)); C.set(...f(u, w + w2)).sub(A).multiplyScalar(Math.sign(w2)); D.crossVectors(B, C).normalize(); if (flip) D.negate(); if (!(D.lengthSq() > .1)) D.set(0, 1, 0); this.v(A.x, A.y, A.z, D.x, D.y, D.z, u * su, w * sv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, q = [a, a + 1, a + nu + 2, a + nu + 1]; flip ? this.quad(q[3], q[2], q[1], q[0]) : this.quad(...q); } return this;
  }
  tube(pts, rad, n = 8, su = 1, sv = 1) { // along points, radius per point
    const up = V(0, 1, 0), b = this.p.length / 3; let L = 0; pts.forEach((p, k) => { const t = V().subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize(), s = V().crossVectors(Math.abs(t.y) > .95 ? V(1, 0, 0) : up, t).normalize(), w = V().crossVectors(t, s); if (k) L += p.distanceTo(pts[k - 1]); const r = Array.isArray(rad) ? rad[k] : rad; for (let i = 0; i <= n; i++) { const a = i / n * 6.28319, c = Math.cos(a), q = Math.sin(a), N = s.clone().multiplyScalar(c).addScaledVector(w, q); this.v(p.x + N.x * r, p.y + N.y * r, p.z + N.z * r, N.x, N.y, N.z, i / n * su, L * sv); } });
    for (let k = 0; k < pts.length - 1; k++) for (let i = 0; i < n; i++) { const a = b + k * (n + 1) + i; this.quad(a, a + 1, a + n + 2, a + n + 1); } return this;
  }
  lathe(prof, n = 24, su = 4, sv = 1, wob = 0) { return this.sheet(n, prof.length * 3 - 3, (u, w) => { const k = clamp(w) * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(k)), f = k - i, r = mix(prof[i][0], prof[i + 1][0], f), y = mix(prof[i][1], prof[i + 1][1], f), a = u * 6.28319, q = 1 + wob * (noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + y * 6) - .5); return [Math.sin(a) * r * q, y, Math.cos(a) * r * q]; }, su, sv); }
  // the same, but the outside is always outside, whichever way the profile was written
  turn(prof, ...a) { return this.lathe(prof[0][1] > prof[prof.length - 1][1] ? [...prof].reverse() : prof, ...a); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(mat, o = {}) { const m = new T.Mesh(this.geo(), mat); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; return m; }
}
