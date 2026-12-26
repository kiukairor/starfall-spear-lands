// The angles of a part are worked out when somebody asks for them. Reckoned as three.js does it, so the results are the same to the last digit.
// PLACED.off = true in the console: everything the old way, at once and in the same page. This file stands directly behind three.js, before anything is made.
const PLACED = { off: false };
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
}
