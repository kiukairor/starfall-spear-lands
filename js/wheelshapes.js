// What drives on Earth, seen from outside: simple shapes until the artists' models come (DESIGN-R13-EARTH.md, section 12). Forward is +z, up is y, +x is the left side, metres.
// Every kind is one shape with one paint: the corners know what they are made of (aK: painted | 1 head lamp, 2 tail lamp, 3 lit inside | roughness), so sixty cars are one call for each kind.
//   roadShape(kind) = { body, wheels: [[x, z, r, wide, front]], lamps: [[x, y, z]], tails: [[x, y, z]], seat: { y, z }, spear: where it lies while you drive [x, y, z, turned, nose up] or null, poles }

const WS = { made: {}, u: { uLampOn: { value: 1 }, uWet: { value: 0.5 }, uCarNear: { value: 1 } } };
const DARKGLASS = '#0c1023', RUBBER = '#121315', CHROME = '#8a8d90', TIN = '#3a3d40';
function shapePen() {
  const L = []; const add = (g, color, o = {}) => { const e = g.index ? g.toNonIndexed() : g.clone(), n = e.attributes.position.count, c = new THREE.Color(color), C = new Float32Array(n * 3), K = new Float32Array(n * 4); for (let i = 0; i < n; i++) { C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; K[i * 4] = o.paint ? 1 : 0; K[i * 4 + 1] = o.glow || 0; K[i * 4 + 2] = o.rough ?? 0.5; K[i * 4 + 3] = o.metal || 0; }
    for (const k of Object.keys(e.attributes)) if (k !== 'position' && k !== 'normal') e.deleteAttribute(k); e.setAttribute('color', new THREE.BufferAttribute(C, 3)); e.setAttribute('aK', new THREE.BufferAttribute(K, 4)); L.push(e); return e; };
  const pen = { add, box: (w, h, d, x, y, z, color, o = {}) => add(placed(new THREE.BoxGeometry(w, h, d), x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), color, o), both: (w, h, d, x, y, z, color, o = {}) => { for (const s of [1, -1]) pen.box(w, h, d, x * s, y, z, color, { ...o, rz: (o.rz || 0) * s, ry: (o.ry || 0) * s }); },
    tube: (r0, r1, l, x, y, z, color, o = {}) => add(placed(new THREE.CylinderGeometry(r0, r1, l, o.n || 10), x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), color, o), ball: (r, x, y, z, color, o = {}) => add(placed(new THREE.SphereGeometry(r, 10, 7), x, y, z, 0, 0, 0, o.sx || 1, o.sy || 1, o.sz || 1), color, o),
    rod: (a, b, r0, r1, color, o = {}) => pen.tube(r0, r1, Math.hypot(b[0] - a[0], b[1] - a[1]), 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, color, { ...o, rx: Math.atan2(a[1] - b[1], a[0] - b[0]) }), // from [y, z] to [y, z] in the middle of the vehicle
    // an arm or a leg: from [x, y, z] to [x, y, z], on both sides, round at both ends
    limb: (a, b, r0, r1, color, o = {}) => { for (const s of [1, -1]) { const d = new THREE.Vector3((b[0] - a[0]) * s, b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(r1, r0, d.length(), 9), m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2 * s, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); add(g.applyMatrix4(m), color, o); pen.ball(r0 * 0.99, a[0] * s, a[1], a[2], color, o); pen.ball(r1 * 0.99, b[0] * s, b[1], b[2], color, o); } },
    // A skin over ribs: [z, half width at the bottom, half width at the top, bottom, top, how round]. Smooth along the length.
    hull: (R, color, o = {}) => { const N = 14, P = [], I = []; for (const [z, wb, wt, y0, y1, q = 0.35] of R) for (let i = 0; i < N; i++) { const a = i / N * TAU + TAU / N / 2, c = Math.cos(a), s = Math.sin(a), e = 2 / (2 + (1 - q) * 6), X = Math.sign(c) * Math.pow(Math.abs(c), e), Y = Math.sign(s) * Math.pow(Math.abs(s), e), t = (Y + 1) / 2; P.push(X * (wb + (wt - wb) * t), y0 + (y1 - y0) * t, z); }
      for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; I.push(a, b, c, b, d, c); } for (const [j, f] of [[0, 1], [R.length - 1, 0]]) { const m = P.length / 3, [z, , , y0, y1] = R[j]; P.push(0, (y0 + y1) / 2, z); for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; f ? I.push(m, b, a) : I.push(m, a, b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, color, o); },
    // The house of glass on top of a car: glass all round, a painted roof, thin posts. base and roof: [z back, z front, half width, y]
    cabin: (b, r, posts = [0, 1]) => { const [b0, b1, bw, by] = b, [r0, r1, rw, ry] = r, q = (a, b2, c, d, col, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b2, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); add(g, col, o); }, G0 = { rough: 0.08 }, P0 = { paint: true, rough: 0.3 };
      for (const s of [1, -1]) { const A = [bw * s, by, b0], B = [bw * s, by, b1], C = [rw * s, ry, r1], D = [rw * s, ry, r0]; s > 0 ? q(B, A, D, C, DARKGLASS, G0) : q(A, B, C, D, DARKGLASS, G0); } q([-bw, by, b1], [bw, by, b1], [rw, ry, r1], [-rw, ry, r1], DARKGLASS, G0); q([bw, by, b0], [-bw, by, b0], [-rw, ry, r0], [rw, ry, r0], DARKGLASS, G0);
      pen.hull([[r0 - 0.04, rw * 0.9, rw * 0.8, ry - 0.03, ry + 0.03], [r0 + 0.1, rw + 0.03, rw * 0.9, ry - 0.04, ry + 0.075], [r1 - 0.12, rw + 0.03, rw * 0.9, ry - 0.04, ry + 0.07], [r1 + 0.05, rw * 0.92, rw * 0.8, ry - 0.03, ry + 0.02]], '#ffffff', P0);
      for (const t of posts) { const inn = t === 0 ? 0.075 : t === 1 ? -0.03 : 0, zb = b0 + (b1 - b0) * t + inn, zr = r0 + (r1 - r0) * t + inn, l = Math.hypot(ry - by, zr - zb, bw - rw) * 0.97; for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.05, l, t === 0 ? 0.16 : t === 1 ? 0.07 : 0.09), m = new THREE.Mesh(g); m.position.set(((bw + rw) / 2 - 0.018) * s, (by + ry) / 2, (zb + zr) / 2); m.up.set(0, 0, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((rw - bw) * s, ry - by, zr - zb).normalize()); m.updateMatrix(); add(g.applyMatrix4(m.matrix), '#ffffff', P0); } } },
    done: () => { const g = THREE.BufferGeometryUtils.mergeBufferGeometries(L); g.computeBoundingSphere(); g.userData.shared = true; return g; } };
  return pen;
}
const wheelsAt = (x, f, b, r, w = 0.17) => [[x, f, r, w, 1], [-x, f, r, w, 1], [x, b, r, w, 0], [-x, b, r, w, 0]];
// glow is a kind, not a strength: 1 head lamp, 2 tail lamp, 3 a lit inside
const HEAD = { glow: 1, rough: 0.2 }, TAIL = { glow: 2, rough: 0.3 }, PAINTED = { paint: true, rough: 0.28 }, HEAD2 = { glow: 1.2, rough: 0.2 }, TAIL2 = { glow: 2.2, rough: 0.3 }, FRESH = { paint: true, rough: 0.2 }; // .2: white light and stronger red of today; paint smoother than 0.24 is new (js/carlook.js)
const WHEEL_SHAPES = {
  city(p) {
    p.hull([[-1.85, 0.6, 0.62, 0.34, 0.74, 0.4], [-1.74, 0.72, 0.72, 0.24, 0.84, 0.3], [-1.1, 0.8, 0.75, 0.2, 0.88, 0.25], [0.4, 0.8, 0.75, 0.2, 0.88, 0.25], [1.05, 0.79, 0.7, 0.2, 0.84, 0.3], [1.6, 0.74, 0.6, 0.24, 0.72, 0.4], [1.84, 0.62, 0.5, 0.32, 0.58, 0.5]], '#ffffff', PAINTED);
    p.cabin([-1.66, 0.92, 0.72, 0.85], [-1.34, 0.22, 0.56, 1.37], [0, 0.47, 1]); p.box(1.46, 0.1, 0.1, 0, 0.37, 1.83, TIN); p.box(1.46, 0.1, 0.1, 0, 0.4, -1.86, TIN); p.box(0.5, 0.1, 0.02, 0, 0.5, 1.86, '#1a1c1e');
    for (const s of [1, -1]) { p.tube(0.09, 0.09, 0.04, s * 0.54, 0.58, 1.79, '#fff0c8', { ...HEAD, rx: Math.PI / 2 }); p.box(0.12, 0.2, 0.1, s * 0.6, 0.66, -1.85, '#5a1410', TAIL); p.box(0.05, 0.1, 0.13, s * 0.8, 0.94, 0.62, TIN); } p.both(0.02, 0.04, 2.5, 0.8, 0.5, -0.2, TIN, { rough: 0.6 });
    return { wheels: wheelsAt(0.69, 1.18, -1.22, 0.29), lamps: [[0.54, 0.58, 1.84], [-0.54, 0.58, 1.84]], tails: [[0.6, 0.66, -1.92], [-0.6, 0.66, -1.92]] };
  },
  cab(p) {
    p.hull([[-2.45, 0.76, 0.72, 0.38, 0.8, 0.4], [-2.3, 0.88, 0.82, 0.28, 0.9, 0.3], [-1.3, 0.94, 0.88, 0.24, 0.96, 0.25], [0.6, 0.94, 0.88, 0.24, 0.95, 0.25], [1.2, 0.93, 0.86, 0.24, 0.93, 0.25], [2.2, 0.9, 0.8, 0.28, 0.85, 0.3], [2.44, 0.8, 0.72, 0.36, 0.74, 0.4]], '#ffffff', PAINTED);
    p.cabin([-1.75, 0.95, 0.83, 0.93], [-1.2, 0.2, 0.66, 1.42], [0, 0.5, 1]); p.box(1.8, 0.12, 0.12, 0, 0.42, 2.46, CHROME, { rough: 0.25, metal: 1 }); p.box(1.8, 0.12, 0.12, 0, 0.44, -2.47, CHROME, { rough: 0.25, metal: 1 }); p.box(1.0, 0.2, 0.03, 0, 0.66, 2.46, '#1a1c1e');
    p.box(0.42, 0.14, 0.16, 0, 1.56, -0.45, '#ffe2a0', { glow: 3 }); for (const s of [1, -1]) { p.box(0.26, 0.15, 0.04, s * 0.68, 0.68, 2.44, '#fff0c8', HEAD); p.box(0.3, 0.14, 0.03, s * 0.62, 0.7, -2.45, '#5a1410', TAIL); p.box(0.05, 0.12, 0.16, s * 0.96, 1.02, 0.7, TIN); }
    return { wheels: wheelsAt(0.8, 1.5, -1.45, 0.34, 0.2), lamps: [[0.68, 0.68, 2.48], [-0.68, 0.68, 2.48]], tails: [[0.62, 0.7, -2.48], [-0.62, 0.7, -2.48]] };
  },
  van(p) {
    p.hull([[-2.6, 0.94, 0.88, 0.34, 2.1, 0.12], [-2.52, 0.99, 0.93, 0.28, 2.22, 0.12], [0.9, 0.99, 0.93, 0.28, 2.24, 0.12], [1.35, 0.99, 0.88, 0.28, 2.14, 0.15]], '#ffffff', { paint: true, rough: 0.34 }); p.hull([[1.2, 0.99, 0.93, 0.28, 1.14, 0.2], [2.1, 0.96, 0.86, 0.28, 1.06, 0.25], [2.56, 0.86, 0.76, 0.34, 0.9, 0.35]], '#ffffff', PAINTED);
    { const g = new THREE.BoxGeometry(1.62, 0.95, 0.05); p.box(1.62, 1.0, 0.06, 0, 1.58, 1.68, DARKGLASS, { rough: 0.08, rx: -0.62 }); void g; } p.both(0.03, 0.52, 0.8, 0.965, 1.56, 0.86, DARKGLASS, { rough: 0.08 }); for (const s of [1, -1]) p.box(0.72, 0.6, 0.03, s * 0.42, 1.55, -2.6, DARKGLASS, { rough: 0.1 }); p.box(0.03, 1.7, 0.02, 0, 1.2, -2.62, TIN); p.both(0.02, 0.03, 3.4, 0.99, 1.02, -0.7, TIN, { rough: 0.6 });
    p.box(1.86, 0.14, 0.12, 0, 0.42, 2.56, TIN); p.box(1.86, 0.14, 0.12, 0, 0.42, -2.62, TIN); for (const s of [1, -1]) { p.tube(0.12, 0.12, 0.05, s * 0.66, 0.76, 2.5, '#fff0c8', { ...HEAD, rx: Math.PI / 2 }); p.box(0.12, 0.3, 0.04, s * 0.86, 0.86, -2.62, '#5a1410', TAIL); p.box(0.06, 0.26, 0.16, s * 1.1, 1.42, 1.5, TIN); }
    return { wheels: wheelsAt(0.85, 1.7, -1.5, 0.34, 0.2), lamps: [[0.66, 0.76, 2.56], [-0.66, 0.76, 2.56]], tails: [[0.86, 0.86, -2.66], [-0.86, 0.86, -2.66]] };
  },
  // Cars of today (assets/cars-earth.js has the real ones): smooth, closed, a strip of light across the nose and one across the tail
  etown(p) {
    p.hull([[-1.8, 0.62, 0.62, 0.36, 0.86, 0.45], [-1.66, 0.78, 0.76, 0.24, 0.94, 0.3], [-1.0, 0.82, 0.78, 0.2, 0.96, 0.25], [0.6, 0.82, 0.78, 0.2, 0.96, 0.25], [1.2, 0.81, 0.74, 0.2, 0.9, 0.3], [1.62, 0.76, 0.66, 0.24, 0.8, 0.4], [1.8, 0.64, 0.56, 0.34, 0.7, 0.5]], '#ffffff', FRESH);
    p.cabin([-1.68, 1.18, 0.74, 0.94], [-1.42, 0.40, 0.58, 1.46], [0, 0.5, 1]); p.both(0.03, 0.12, 2.0, 0.82, 0.28, 0, '#16181a', { rough: 0.6 });
    p.box(1.16, 0.022, 0.03, 0, 0.74, 1.78, '#fffaf0', HEAD2); p.box(1.2, 0.03, 0.03, 0, 0.86, -1.79, '#5a1410', TAIL2); return { wheels: wheelsAt(0.718, 1.285, -1.285, 0.325, 0.18), lamps: [[0.5, 0.7, 1.84], [-0.5, 0.7, 1.84]], tails: [[0.5, 0.86, -1.84], [-0.5, 0.86, -1.84]] };
  },
  family(p) {
    p.hull([[-2.18, 0.68, 0.68, 0.42, 0.98, 0.45], [-2.02, 0.86, 0.84, 0.3, 1.06, 0.3], [-1.2, 0.91, 0.87, 0.26, 1.08, 0.25], [0.7, 0.91, 0.87, 0.26, 1.08, 0.25], [1.4, 0.9, 0.83, 0.26, 1.02, 0.3], [2.0, 0.85, 0.75, 0.3, 0.92, 0.4], [2.18, 0.72, 0.64, 0.4, 0.82, 0.5]], '#ffffff', FRESH);
    p.cabin([-1.98, 1.12, 0.82, 1.06], [-1.6, 0.36, 0.64, 1.60], [0, 0.36, 0.66, 1]); p.both(0.04, 0.16, 2.3, 0.905, 0.36, 0, '#16181a', { rough: 0.6 }); p.both(0.03, 0.03, 1.6, 0.6, 1.69, -0.6, CHROME, { rough: 0.3 });
    for (const s of [1, -1]) { p.box(0.4, 0.026, 0.03, s * 0.56, 0.86, 2.15, '#fffaf0', HEAD2); p.box(0.4, 0.04, 0.03, s * 0.56, 1.0, -2.17, '#5a1410', TAIL2); } return { wheels: wheelsAt(0.795, 1.355, -1.325, 0.36, 0.22), lamps: [[0.6, 0.8, 2.22], [-0.6, 0.8, 2.22]], tails: [[0.6, 1.0, -2.22], [-0.6, 1.0, -2.22]] };
  },
  taxi(p) { return WHEEL_SHAPES.family(p); },
  moped(p) {
    p.hull([[-0.72, 0.1, 0.12, 0.42, 0.66, 0.6], [-0.4, 0.17, 0.17, 0.36, 0.74, 0.6], [-0.02, 0.14, 0.12, 0.34, 0.68, 0.6], [0.12, 0.13, 0.12, 0.3, 0.4, 0.5], [0.42, 0.13, 0.12, 0.3, 0.38, 0.5]], '#ffffff', PAINTED); p.box(0.28, 0.09, 0.66, 0, 0.78, -0.36, '#1c1816', { rough: 0.7 });
    p.box(0.36, 0.52, 0.05, 0, 0.66, 0.44, '#ffffff', { ...PAINTED, rx: -0.3 }); p.rod([1.13, 0.11], [0.34, 0.6], 0.026, 0.032, CHROME, { rough: 0.3 }); p.box(0.2, 0.06, 0.36, 0, 0.64, 0.68, '#ffffff', PAINTED);
    p.tube(0.08, 0.08, 0.05, 0, 0.9, 0.555, '#fff0c8', { ...HEAD, rx: Math.PI / 2, n: 14 }); p.ball(0.088, 0, 0.9, 0.46, '#ffffff', { ...PAINTED, sz: 1.3 }); p.box(0.1, 0.06, 0.03, 0, 0.64, -0.74, '#5a1410', TAIL); p.tube(0.03, 0.03, 0.5, -0.16, 0.26, -0.5, CHROME, { rx: Math.PI / 2, rough: 0.3 });
    return { wheels: [[0, 0.68, 0.24, 0.09, 1], [0, -0.56, 0.24, 0.1, 0]], lamps: [[0, 0.9, 0.6]], tails: [[0, 0.64, -0.77]], seat: { y: 0.33, z: 0 }, hold: { p: [0, 1.14, 0.1], tilt: 0.5, half: 0.29, draw: steerBar(0.29) }, spear: [0.345, 0.56, -0.25, 0.02, 0.12] };
  },
  warden(p) { const o = WHEEL_SHAPES.moped(p); WHEEL_SHAPES.rider(p); return o; },
  rider(p) {
    const COAT = '#1f2c3a', C = { rough: 0.3 }, SKIN = '#9a7660', TROUSER = '#14181e'; // a broad person in a wet coat, a cap with a badge, both hands on the bar
    p.tube(0.15, 0.2, 0.3, 0, 0.95, -0.3, COAT, { ...C, rx: 0.06, n: 14 }); p.tube(0.17, 0.155, 0.27, 0, 1.2, -0.27, COAT, { ...C, rx: 0.1, n: 14 }); p.ball(0.17, 0, 1.31, -0.26, COAT, { ...C, sx: 1.18, sy: 0.55, sz: 0.85 }); p.tube(0.205, 0.205, 0.045, 0, 0.99, -0.3, '#0c0e12', { rough: 0.4, rx: 0.06, n: 14 }); p.box(0.05, 0.035, 0.02, 0, 0.995, -0.09, '#a89868', { rough: 0.3, metal: 1 });
    p.limb([0.185, 1.32, -0.26], [0.29, 1.08, -0.16], 0.075, 0.056, COAT, C); p.limb([0.29, 1.08, -0.16], [0.272, 1.155, 0.05], 0.056, 0.044, COAT, C); p.both(0.07, 0.07, 0.09, 0.27, 1.165, 0.095, '#2a1d16', { rough: 0.6 }); // gloves
    p.limb([0.1, 0.87, -0.26], [0.16, 0.84, 0.1], 0.095, 0.075, COAT, C); p.limb([0.16, 0.82, 0.1], [0.135, 0.38, 0.13], 0.066, 0.05, TROUSER, { rough: 0.7 }); p.both(0.09, 0.09, 0.25, 0.135, 0.33, 0.19, '#0a0b0d', { rough: 0.3 }); /* boots on the board */
    p.tube(0.055, 0.075, 0.11, 0, 1.42, -0.25, SKIN, { rough: 0.7, rx: 0.12 }); p.tube(0.085, 0.105, 0.06, 0, 1.39, -0.255, COAT, { ...C, rx: 0.12 }); p.ball(0.1, 0, 1.545, -0.22, SKIN, { rough: 0.7, sx: 0.84, sy: 1.12, sz: 0.98 }); p.ball(0.02, 0, 1.53, -0.12, SKIN, { rough: 0.7, sy: 1.3 }); p.ball(0.098, 0, 1.56, -0.25, '#3a3230', { rough: 0.9, sx: 0.9, sy: 1.02 }); p.ball(0.05, 0, 1.52, -0.36, '#3a3230', { rough: 0.9 });
    p.tube(0.098, 0.098, 0.06, 0, 1.63, -0.225, '#0f141b', { rough: 0.5, n: 14 }); p.tube(0.135, 0.105, 0.045, 0, 1.675, -0.225, COAT, { rough: 0.4, n: 14, rx: 0.08 }); p.box(0.17, 0.014, 0.09, 0, 1.605, -0.11, '#0c0f14', { rough: 0.2, rx: 0.3 }); p.box(0.03, 0.035, 0.012, 0, 1.635, -0.124, '#c8b070', { rough: 0.3, metal: 1 });
    p.box(0.17, 0.26, 0.09, -0.2, 0.86, -0.42, '#33241a', { rough: 0.7 }); p.tube(0.012, 0.012, 0.62, 0, 1.02, -0.62, TIN); p.ball(0.06, 0, 1.36, -0.62, '#ffb040', { glow: 3 });
  },
  trike(p) {
    p.hull([[-1.38, 0.6, 0.6, 0.3, 0.78, 0.3], [-1.2, 0.66, 0.64, 0.26, 0.86, 0.25], [-0.48, 0.66, 0.63, 0.26, 0.84, 0.25], [-0.42, 0.65, 0.62, 0.26, 0.82, 0.25]], '#ffffff', PAINTED); p.hull([[-0.5, 0.66, 0.63, 0.24, 0.46, 0.2], [0.3, 0.6, 0.57, 0.24, 0.45, 0.2], [0.72, 0.5, 0.48, 0.26, 0.45, 0.2]], '#ffffff', PAINTED); p.hull([[0.62, 0.5, 0.46, 0.28, 0.92, 0.3], [0.78, 0.46, 0.42, 0.28, 0.93, 0.35], [1.06, 0.34, 0.32, 0.32, 0.84, 0.5], [1.26, 0.2, 0.2, 0.44, 0.72, 0.6]], '#ffffff', PAINTED); p.box(0.5, 0.1, 0.4, 0, 0.9, -0.2, '#2a1c18', { rough: 0.8 }); p.box(0.44, 0.42, 0.3, 0, 0.65, -0.24, '#17181a', { rough: 0.9 }); p.box(0.46, 0.34, 0.06, 0, 1.16, -0.42, '#2a1c18', { rough: 0.8, rx: -0.1 }); p.rod([1.21, 0.22], [0.6, 0.78], 0.026, 0.03, TIN); p.box(1.0, 0.1, 0.5, 0, 0.92, -0.92, '#2a1c18', { rough: 0.8 }); p.box(1.0, 0.44, 0.08, 0, 1.12, -1.18, '#2a1c18', { rough: 0.8 });
    p.hull([[-1.42, 0.6, 0.5, 1.66, 1.78, 0.5], [-0.9, 0.69, 0.56, 1.7, 1.92, 0.5], [0.3, 0.66, 0.52, 1.68, 1.88, 0.5], [0.78, 0.5, 0.42, 1.62, 1.74, 0.5]], '#3a3a34', { rough: 0.95 }); p.both(0.035, 0.95, 0.035, 0.6, 1.26, -1.3, TIN); p.both(0.035, 0.95, 0.035, 0.52, 1.26, 0.62, TIN, { rx: 0 }); p.box(0.96, 0.05, 0.035, 0, 1.6, 0.665, TIN, { rx: -0.18 }); p.box(0.96, 0.05, 0.035, 0, 0.98, 0.78, TIN, { rx: -0.18 }); p.both(0.04, 0.64, 0.035, 0.46, 1.29, 0.722, TIN, { rx: -0.18 }); p.box(0.012, 0.36, 0.012, 0.12, 1.14, 0.772, RUBBER, { rx: -0.18, rz: 0.7 });
    p.tube(0.1, 0.08, 0.08, 0, 0.72, 1.24, '#fff0c8', { ...HEAD, rx: Math.PI / 2 }); for (const s of [1, -1]) p.box(0.1, 0.1, 0.03, s * 0.5, 0.62, -1.38, '#5a1410', TAIL);
    return { wheels: [[0, 1.0, 0.22, 0.1, 1], [0.58, -0.85, 0.24, 0.12, 0], [-0.58, -0.85, 0.24, 0.12, 0]], lamps: [[0, 0.72, 1.3]], tails: [[0.5, 0.62, -1.4], [-0.5, 0.62, -1.4]], seat: { y: 0.43, z: 0.1 }, hold: { p: [0, 1.22, 0.21], tilt: 0.45, half: 0.27, draw: steerBar(0.27) }, spear: [-0.46, 0.56, -0.1, 0, 0.05] };
  },
  bus(p) {
    p.hull([[-5, 1.2, 1.16, 0.34, 4.2, 0.1], [-4.9, 1.25, 1.2, 0.3, 4.34, 0.08], [4.7, 1.25, 1.2, 0.3, 4.34, 0.08], [4.95, 1.2, 1.12, 0.34, 4.2, 0.12]], '#ffffff', { paint: true, rough: 0.3 });
    for (let i = 0; i < 7; i++) for (const y of [1.6, 3.3]) p.both(0.02, 0.72, 1.06, 1.245 - (y > 2 ? 0.02 : 0), y, -3.9 + i * 1.28, '#c89850', { glow: 3, rough: 0.15 }); p.box(2.1, 0.95, 0.03, 0, 1.75, 4.96, DARKGLASS, { rough: 0.08 }); p.box(2.1, 0.75, 0.03, 0, 3.35, 4.94, '#c89850', { glow: 3, rough: 0.1 }); p.box(1.2, 0.7, 0.03, 0, 3.3, -5.0, '#c89850', { glow: 3, rough: 0.1 }); p.both(0.03, 0.05, 9.7, 1.25, 2.42, 0, '#d8c8a8', { rough: 0.5 });
    for (const s of [1, -1]) { p.tube(0.13, 0.13, 0.05, s * 0.9, 0.8, 4.96, '#fff0c8', { ...HEAD, rx: Math.PI / 2 }); p.box(0.14, 0.26, 0.04, s * 1.05, 0.9, -5.0, '#5a1410', TAIL); }
    return { wheels: wheelsAt(1.08, 3.1, -2.4, 0.48, 0.26), lamps: [[0.9, 0.8, 5.02], [-0.9, 0.8, 5.02]], tails: [[1.05, 0.9, -5.04], [-1.05, 0.9, -5.04]] };
  },
  trolley(p) {
    p.hull([[-5.5, 1.16, 1.06, 0.36, 2.86, 0.16], [-5.3, 1.25, 1.16, 0.3, 3.02, 0.12], [5.1, 1.25, 1.16, 0.3, 3.02, 0.12], [5.46, 1.16, 1.02, 0.36, 2.84, 0.18]], '#ffffff', { paint: true, rough: 0.32 }); p.both(0.025, 0.86, 10.4, 1.25, 0.86, 0, '#5a1f1a', { rough: 0.35 }); p.box(2.3, 0.8, 0.03, 0, 0.84, -5.5, '#5a1f1a', { rough: 0.35 }); p.box(2.1, 0.8, 0.03, 0, 0.84, 5.47, '#5a1f1a', { rough: 0.35 });
    for (const x of [-0.95, -0.32, 0.32, 0.95]) p.box(0.06, 0.94, 0.05, x, 1.95, -5.52, '#3a2a20', { rough: 0.5 }); p.box(1.96, 0.06, 0.05, 0, 1.47, -5.52, '#3a2a20', { rough: 0.5 });
    for (let i = 0; i < 7; i++) p.both(0.03, 0.92, 1.16, 1.235, 1.92, -4.3 + i * 1.42 - (i === 6 ? 0.1 : 0), '#a87838', { glow: 3, rough: 0.12 }); p.box(2.12, 1.1, 0.03, 0, 1.9, 5.45, DARKGLASS, { rough: 0.08 }); p.box(1.9, 0.9, 0.03, 0, 1.95, -5.5, '#a87838', { glow: 3, rough: 0.12 }); p.box(1.3, 0.24, 0.05, 0, 2.66, 5.42, '#a87a40', { glow: 3 }); p.box(0.02, 1.95, 0.95, -1.27, 1.42, 4.3, '#15181b', { rough: 0.15 });
    p.box(1.0, 0.18, 1.7, 0, 3.12, -1.8, TIN); for (const s of [1, -1]) { p.tube(0.14, 0.14, 0.05, s * 0.86, 0.8, 5.46, '#fff0c8', { ...HEAD, rx: Math.PI / 2 }); p.box(0.14, 0.26, 0.04, s * 1.0, 0.92, -5.5, '#5a1410', TAIL); }
    return { wheels: wheelsAt(1.08, 3.1, -2.5, 0.48, 0.26), lamps: [[0.86, 0.8, 5.5], [-0.86, 0.8, 5.5]], tails: [[1.0, 0.92, -5.54], [-1.0, 0.92, -5.54]], poles: { x: 0.35, y: 3.2, z: -1.3, len: 5.6 } };
  },
  tug(p) {
    p.hull([[-1.24, 0.5, 0.5, 0.2, 0.72, 0.2], [-1.1, 0.6, 0.58, 0.18, 0.78, 0.18], [0.2, 0.6, 0.58, 0.18, 0.74, 0.18], [0.9, 0.58, 0.54, 0.18, 0.86, 0.2], [1.2, 0.5, 0.46, 0.22, 0.78, 0.3]], '#ffffff', { paint: true, rough: 0.5 }); p.box(1.22, 0.1, 0.12, 0, 0.32, 1.2, '#1a1a18', { rough: 0.9 }); p.box(0.62, 0.1, 0.46, 0, 0.82, -0.36, '#241a16', { rough: 0.8 }); p.box(0.62, 0.44, 0.08, 0, 1.0, -0.62, '#241a16', { rough: 0.8 }); TUG_COLUMN(p); p.box(0.1, 0.1, 0.24, 0, 0.36, -1.3, TIN);
    for (const s of [1, -1]) { p.tube(0.09, 0.09, 0.05, s * 0.36, 0.66, 1.2, '#fff0c8', { ...HEAD, rx: Math.PI / 2 }); p.box(0.08, 0.08, 0.03, s * 0.42, 0.62, -1.24, '#5a1410', TAIL); }
    return { wheels: wheelsAt(0.52, 0.78, -0.72, 0.21, 0.13), lamps: [[0.36, 0.66, 1.24], [-0.36, 0.66, 1.24]], tails: [[0.42, 0.62, -1.27], [-0.42, 0.62, -1.27]], seat: { y: 0.3, z: -0.12 }, hold: { p: [0, 1.1, -0.005], tilt: 0.7, r: 0.165, draw: steerWheel(0.165) }, spear: [-0.5, 0.808, 0.09, 0, 0.1622] };
  },
  trailer(p) { // a baggage wagon with other people's cases
    p.box(1.2, 0.09, 1.9, 0, 0.42, 0, '#5a4a34', { rough: 0.9 }); p.both(0.04, 0.5, 0.04, 0.56, 0.7, 0.9, TIN); p.both(0.04, 0.5, 0.04, 0.56, 0.7, -0.9, TIN); p.box(0.06, 0.06, 0.6, 0, 0.36, 1.2, TIN);
    const C = ['#4a3324', '#5c4630', '#2c3a40', '#6a5236', '#3a2a22', '#50483c', '#5a2c24']; let n = 0; for (const [w, h, d, x, y, z, r] of [[0.7, 0.24, 0.48, 0.18, 0.6, 0.55, 0.1], [0.44, 0.5, 0.18, -0.36, 0.72, 0.6, -0.05], [0.8, 0.26, 0.5, -0.1, 0.6, -0.05, -0.12], [0.6, 0.2, 0.42, 0.1, 0.83, 0.1, 0.3], [0.7, 0.3, 0.46, 0.2, 0.62, -0.62, 0.08], [0.5, 0.22, 0.4, -0.3, 0.58, -0.66, -0.2], [0.46, 0.18, 0.34, 0.12, 0.86, -0.6, -0.3]]) p.box(w, h, d, x, y, z, C[n++ % 7], { rough: 0.75, ry: r }); return { wheels: wheelsAt(0.5, 0.62, -0.62, 0.17, 0.1), lamps: [], tails: [] };
  },
  boat(p) {
    p.hull([[-3, 0.78, 0.86, 0.02, 0.62, 0.3], [-2.6, 0.72, 0.92, -0.24, 0.6, 0.35], [0, 0.66, 0.95, -0.3, 0.6, 0.35], [1.6, 0.42, 0.78, -0.24, 0.68, 0.4], [2.6, 0.12, 0.4, -0.02, 0.8, 0.5], [3.02, 0.03, 0.08, 0.3, 0.92, 0.6]], '#ffffff', { paint: true, rough: 0.35 }); p.box(1.5, 0.05, 3.4, 0, 0.6, -0.9, '#2a1c14', { rough: 0.6 }); p.hull([[0.9, 0.86, 0.8, 0.6, 0.7, 0.3], [1.8, 0.66, 0.6, 0.64, 0.76, 0.3], [2.7, 0.24, 0.2, 0.74, 0.86, 0.4]], '#6a452a', { rough: 0.28 }); p.box(1.3, 0.035, 0.035, 0, 1.0, 0.78, '#8a6a44', { rough: 0.3 }); p.both(0.035, 0.32, 0.035, 0.63, 0.86, 0.855, '#8a6a44', { rough: 0.3, rx: -0.5 }); p.box(0.035, 0.32, 0.035, 0, 0.86, 0.855, '#8a6a44', { rough: 0.3, rx: -0.5 });
    p.both(0.08, 0.07, 3.8, 0.92, 0.66, -1.0, '#8a6a44', { rough: 0.3 }); p.rod([1.09, -0.02], [0.64, 0.66], 0.026, 0.035, TIN); p.box(1.2, 0.12, 0.4, 0, 0.78, -2.1, '#4a1c18', { rough: 0.7 }); p.box(1.1, 0.12, 0.4, 0, 0.78, -0.4, '#4a1c18', { rough: 0.7 }); p.box(0.09, 0.1, 0.05, 0.62, 0.84, -2.98, '#ffd890', { glow: 1.6 }); p.box(0.13, 0.03, 0.09, 0.62, 0.905, -2.98, TIN); p.ball(0.07, 0, 0.98, 2.4, '#fff0c8', HEAD);
    return { wheels: [], lamps: [[0, 0.98, 2.5]], tails: [[0.62, 0.84, -3.02]], seat: { y: 0.32, z: -0.16 }, hold: { p: [0, 1.1, -0.045], tilt: 0.62, r: 0.18, draw: steerWheel(0.18) }, spear: [-0.5, 0.875, -1.15, 0.09] };
  },
};
// Both hands on it, the right one first: where, and which way the thumb points, in the space of the wheel or the bar.
const holdGrips = H => H.grips || (H.grips = [-1, 1].map(s => (H.half ? [new THREE.Vector3(s * (H.half - 0.03), 0, 0), new THREE.Vector3(-s, 0, 0)] : [new THREE.Vector3(s * H.r * 0.87, H.r * 0.5, 0), new THREE.Vector3(-s * 0.5, 0.87, 0)])));
// The turn of it: a wheel in the hands never goes so far round that the arms cross.
const wsAxis = new THREE.Vector3(), holdTurn = (H, st, m) => { if (H.axis) return m.makeRotationAxis(wsAxis.set(...H.axis), -st * 0.34); if (H.half) return m.makeRotationY(-st * 0.34); return m.makeRotationZ(st * 0.72); };
// What turns with the steering is drawn by itself on your own vehicle (own + steer), and is part of the body on everybody else's. hold: { p: the middle of it, tilt: how far it leans towards you, r: a wheel's radius } or { p, tilt, half: a bar's }
function roadShape(kind) {
  if (WS.made[kind]) return WS.made[kind]; const p = shapePen(), o = WHEEL_SHAPES[kind](p), H = o.hold; o.kind = kind; if (!H || !H.draw) { o.body = p.done(); return (WS.made[kind] = o); }
  o.own = p.done(); const q = shapePen(); H.draw(q); o.steer = q.done(); const g = o.steer.clone().applyMatrix4(holdMatrix(H, new THREE.Matrix4())); o.body = THREE.BufferGeometryUtils.mergeBufferGeometries([o.own, g]); o.body.computeBoundingSphere(); o.body.userData.shared = true; return (WS.made[kind] = o);
}
const holdMatrix = (H, m) => m.makeRotationX(H.tilt).setPosition(H.p[0], H.p[1], H.p[2]); // its own space: x to the left, y up along the wheel, z away from the driver, along the column
const TUG_COLUMN = p => p.rod([1.09, 0.02], [0.72, 0.5], 0.02, 0.028, TIN, { rough: 0.5 });
// Two iron eyes on the tug, one on the deck behind, one on the edge of the bonnet: the spear goes through both.
const TUG_EYES = p => { for (const [y, z] of [[0.695, -0.6], [0.875, 0.5]]) { p.add(placed(new THREE.TorusGeometry(0.0255, 0.0055, 5, 12), -0.5, y, z, -0.1622, 0, 0), TIN, { rough: 0.5 }); p.box(0.05, 0.026, 0.03, -0.5, y - 0.036, z, TIN, { rough: 0.6 }); } };
const steerWheel = r => q => { q.add(new THREE.TorusGeometry(r, 0.014, 6, 26), RUBBER, { rough: 0.5 }); for (const a of [0, 2.2, -2.2]) q.box(0.02, r, 0.008, Math.sin(a) * r / 2, -Math.cos(a) * r / 2, 0.008, TIN, { rz: a, rough: 0.4 }); q.tube(0.035, 0.03, 0.04, 0, 0, 0.015, TIN, { rx: Math.PI / 2 }); };
const steerBar = half => q => { q.box(half * 2 - 0.1, 0.026, 0.026, 0, 0, 0, CHROME, { rough: 0.3 }); for (const s of [1, -1]) { q.tube(0.019, 0.019, 0.15, s * (half - 0.03), 0, 0, RUBBER, { rz: Math.PI / 2, rough: 0.8 }); q.box(0.1, 0.008, 0.014, s * (half - 0.06), -0.012, 0.055, CHROME, { rough: 0.3, ry: s * 0.12 }); q.tube(0.008, 0.008, 0.17, s * (half - 0.13), 0.09, 0.03, TIN, { rz: -s * 0.35 }); q.box(0.09, 0.07, 0.016, s * (half - 0.1), 0.19, 0.03, TIN); } };
// The lamp on the roof of a taxi: green when it is free, red when somebody sits in it. As wide as the four letters need, so that one knows it from the far end of a street.
const TAXI_ABC = [[-0.235, [[0, 0.036, 0.075, 0.018], [0, -0.009, 0.020, 0.072]]], [-0.08, [[-0.029, -0.004, 0.018, 0.080], [0.029, -0.004, 0.018, 0.080], [0, 0.037, 0.042, 0.016], [0, -0.006, 0.042, 0.014]]], [0.08, [[0, 0, 0.020, 0.108, 0.62], [0, 0, 0.020, 0.108, -0.62]]], [0.20, [[0, 0, 0.020, 0.090]]]]; // where a letter stands, and its strokes: x, y, how wide, how high, how it leans
function taxiLamp(busy) {
  const n = busy ? 'signR' : 'signG'; if (WS[n]) return WS[n]; const p = shapePen(), dark = '#0c0e10'; for (const x of [0.24, -0.24]) p.box(0.10, 0.06, 0.12, x, 0.03, 0, '#121417', { rough: 0.5 }); p.box(0.72, 0.018, 0.13, 0, 0.069, 0, '#121417', { rough: 0.5 }); p.box(0.70, 0.135, 0.10, 0, 0.1455, 0, busy ? '#ff5a46' : '#5cffa4', { glow: 3, rough: 0.3 });
  for (const s of [1, -1]) for (const [at, L] of TAXI_ABC) for (const [x, y, w, h, lean] of L) p.box(w, h, 0.004, s * (at + 0.02 + x), 0.1455 + y, s * 0.0515, dark, { rough: 0.6, rz: -s * (lean || 0) }); return (WS[n] = p.done());
}
// One wheel of 1 m radius and 1 m width: tyre, rim, five holes. It is stretched to size.
function wheelRound() { if (WS.wheel) return WS.wheel; const p = shapePen(); p.tube(1, 1, 1, 0, 0, 0, RUBBER, { rz: Math.PI / 2, n: 16, rough: 0.85 }); p.tube(0.62, 0.62, 1.04, 0, 0, 0, '#6e7072', { rz: Math.PI / 2, n: 12, rough: 0.35, metal: 0.7 }); p.tube(0.2, 0.2, 1.1, 0, 0, 0, '#2a2c2e', { rz: Math.PI / 2, n: 8 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.box(1.07, 0.2, 0.16, 0, Math.cos(a) * 0.42, Math.sin(a) * 0.42, '#101112', { rx: a }); } return (WS.wheel = p.done()); }
// Mud, rust, streaks of rain and seats behind the glass (js/carlook.js), in this town: the shader adds the hill, so the eye must be brought down by it; and what only shows from close by is
// a switch, not another program: changing the level never makes a new one.
function carSkin(s) {
  carLook(s, { near: true }); s.uniforms.uCarNear = WS.u.uCarNear; if (s.uniforms.uHill) s.vertexShader = s.vertexShader.replace('vec3 ce = cameraPosition - cw[3].xyz;', 'vec3 ce = cameraPosition - cw[3].xyz; ce.y -= hillY(cw[3].xz);');
  s.fragmentShader = 'uniform float uCarNear;\n' + s.fragmentShader.replace('#define CAR_NEAR\n', '').replace(/#ifdef CAR_NEAR([\s\S]*?)#endif/g, 'if (uCarNear > 0.5) {$1}');
}
// Wet paint, dark glass, lamps. Everything that rolls has one paint of its own kind (js/wheelbatch.js); this one is for the few things that are a mesh by themselves (the leaf of the bridge, cases, poles):
// nobody sits in them and their lamps are out. lamp: what the lamps are multiplied by, in the words of the shader.
const WHEEL_VARY = 'attribute vec4 aK; varying vec4 vKn;\n', WHEEL_CORNER = 'vKn = aK; vColor = color;\n#ifdef USE_INSTANCING_COLOR\n vColor *= mix(vec3(1.0), instanceColor, aK.x);\n#endif';
function wheelCoat(s, lamp) {
  if (s.uniforms.uHill) s.uniforms.uEarthH = EARTH_H; s.uniforms.uLampOn = WS.u.uLampOn; s.uniforms.uWet = WS.u.uWet; s.vertexShader = WHEEL_VARY + s.vertexShader.replace('#include <color_vertex>', WHEEL_CORNER);
  s.fragmentShader = 'uniform float uLampOn, uWet; varying vec4 vKn;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKn.z * (1.0 - 0.45 * uWet * step(0.1, vKn.x));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKn.w * 0.6;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float gk = vKn.y; ${typeof carLook === 'function' ? 'lkOn = ' + lamp + ';' : ''} totalEmissiveRadiance += (${lamp}) * (gk > 2.5 ? vColor.rgb * 0.9 : gk > 1.5 ? (gk > 2.1 ? vec3(1.0, 0.008, 0.010) * 1.05 : vec3(1.0, 0.05, 0.015) * 1.1) : gk > 0.5 ? (gk > 1.1 ? vec3(1.0, 0.955, 0.88) : vec3(1.0, 0.74, 0.36)) * 2.6 : vec3(0.0));`);
  if (typeof carLook === 'function') carSkin(s);
}
function wheelPaint() {
  if (WS.off) return WS.off; const m = WS.off = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); m.onBeforeCompile = s => wheelCoat(s, '0.0 * uLampOn'); m.customProgramCacheKey = () => 'wheels-skin'; return m;
}
