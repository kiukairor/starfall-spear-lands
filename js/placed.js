// Where a thing stands: the same reckoning as in three.js, with less detour. In the town that is asked some 3,900 times for one picture (every part once for the drawing, and the whole arm, the back and the street
// under it for every bone of a hand that reaches for something), and another 1,400 times only for angles that nobody reads.
// Nothing is left out and nothing is remembered: every part is reckoned anew each time, as three.js does it, so whoever writes into a matrix by hand (js/world.js lifts what a figure holds over the edge of a deck),
// hangs a part elsewhere, hides it or takes it out finds everything as before. The operations are the same in the same order, so the results are the same to the last digit.
// PLACED.off = true in the console: everything the old way, at once and in the same page. This file stands directly behind three.js, before anything is made.
const PLACED = { skip: null, off: false }; // skip(part): not needed for this picture (js/light.js); late: a part with a matrix written by hand was left out, and is reckoned as soon as it is wanted again
{
  const C = PLACED;
  // ---------- The three angles of a rotation ----------
  // A bone is turned by its quaternion, and each time three.js worked out the angles as well, and hardly anybody ever reads them. Now whoever reads them gets them worked out then.
  // The four numbers are written down, not only whose they are: what happens to the quaternion afterwards is none of the angles' business until three.js tells them.
  const E = THREE.Euler.prototype, fromQ = E.setFromQuaternion, M = new THREE.Matrix4(), T = new THREE.Quaternion();
  const angles = e => { e.due = false; T._x = e.qx; T._y = e.qy; T._z = e.qz; T._w = e.qw; M.makeRotationFromQuaternion(T); e.setFromRotationMatrix(M, e.$o, false); };
  Object.defineProperties(E, {
    _x: { configurable: true, get() { if (this.due) angles(this); return this.$x; }, set(v) { if (this.due) angles(this); this.$x = v; } },
    _y: { configurable: true, get() { if (this.due) angles(this); return this.$y; }, set(v) { if (this.due) angles(this); this.$y = v; } },
    _z: { configurable: true, get() { if (this.due) angles(this); return this.$z; }, set(v) { if (this.due) angles(this); this.$z = v; } },
    _order: { configurable: true, get() { if (this.due) angles(this); return this.$o; }, set(v) { if (this.due) angles(this); this.$o = v; if (this.due === undefined) { this.due = false; this.qx = this.qy = this.qz = this.qw = 0.5; } } }, // the last thing its maker sets
  });
  E.setFromQuaternion = function (q, order, tell) { if (tell !== false || order !== undefined || this.due === undefined) return fromQ.call(this, q, order, tell); if (C.off) { this.due = false; return fromQ.call(this, q, order, tell); } this.qx = q._x; this.qy = q._y; this.qz = q._z; this.qw = q._w; this.due = true; return this; }; // tell === false: the quaternion of a part has changed, and these are the angles beside it

  // ---------- The places ----------
  const P = THREE.Object3D.prototype;
  // its own matrix and the one in the world in one go: Matrix4.compose, then Matrix4.multiplyMatrices, whose last row is 0, 0, 0, 1 (where it is not, three.js does it)
  function reckon(o, up) {
    const p = o.position, q = o.quaternion, k = o.scale, m = o.matrix.elements, x = q._x, y = q._y, z = q._z, w = q._w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2, sx = k.x, sy = k.y, sz = k.z;
    const a = (1 - (yy + zz)) * sx, b = (xy + wz) * sx, c = (xz - wy) * sx, d = (xy - wz) * sy, e = (1 - (xx + zz)) * sy, f = (yz + wx) * sy, g = (xz + wy) * sz, h = (yz - wx) * sz, i = (1 - (xx + yy)) * sz, r = p.x, s = p.y, t = p.z;
    m[0] = a; m[1] = b; m[2] = c; m[3] = 0; m[4] = d; m[5] = e; m[6] = f; m[7] = 0; m[8] = g; m[9] = h; m[10] = i; m[11] = 0; m[12] = r; m[13] = s; m[14] = t; m[15] = 1;
    if (up === null) { o.matrixWorld.copy(o.matrix); return; } const v = up.matrixWorld.elements; if (v[3] !== 0 || v[7] !== 0 || v[11] !== 0 || v[15] !== 1) { o.matrixWorld.multiplyMatrices(up.matrixWorld, o.matrix); return; }
    const n = o.matrixWorld.elements, A = v[0], D = v[4], G = v[8], H = v[12], F = v[1], I = v[5], J = v[9], L = v[13], N = v[2], O = v[6], Q = v[10], R = v[14];
    const O1 = H * 0, O2 = L * 0, O3 = R * 0; // (three.js adds these three: they turn many a -0 into 0, and Math.atan2 tells the two apart)
    n[0] = A * a + D * b + G * c + O1; n[4] = A * d + D * e + G * f + O1; n[8] = A * g + D * h + G * i + O1; n[12] = A * r + D * s + G * t + H; n[1] = F * a + I * b + J * c + O2; n[5] = F * d + I * e + J * f + O2; n[9] = F * g + I * h + J * i + O2; n[13] = F * r + I * s + J * t + L;
    n[2] = N * a + O * b + Q * c + O3; n[6] = N * d + O * e + Q * f + O3; n[10] = N * g + O * h + Q * i + O3; n[14] = N * r + O * s + Q * t + R; n[3] = 0; n[7] = 0; n[11] = 0; n[15] = 1;
  }
  function walk(o, force) {
    if (o.matrixAutoUpdate) { reckon(o, o.parent); o.matrixWorldNeedsUpdate = false; force = true; } else if (o.matrixWorldNeedsUpdate || force || o.late) { o.late = false; if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
    const L = o.children; for (let i = 0, n = L.length; i < n; i++) { const c = L[i]; if (C.skip !== null && !c.visible && C.skip(c)) { if (force) c.late = true; continue; } if (c.matrixWorldAutoUpdate === true || force === true) c.updateMatrixWorld(force); }
  }
  const world3 = P.updateMatrixWorld, up3 = P.updateWorldMatrix;
  P.updateMatrixWorld = function (force) { if (C.off) world3.call(this, force); else walk(this, force); };
  P.updateWorldMatrix = function (up, down) {
    if (C.off) { up3.call(this, up, down); return; } const p = this.parent; if (up === true && p !== null && p.matrixWorldAutoUpdate === true) p.updateWorldMatrix(true, false);
    if (this.matrixAutoUpdate) { reckon(this, p); this.matrixWorldNeedsUpdate = true; } else if (p === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(p.matrixWorld, this.matrix);
    if (down === true) { const L = this.children; for (let i = 0, n = L.length; i < n; i++) if (L[i].matrixWorldAutoUpdate === true) L[i].updateWorldMatrix(false, true); }
  };
}
