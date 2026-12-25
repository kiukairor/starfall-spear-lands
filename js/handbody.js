// Two hands for close pictures, left and right, bare or in a thin black leather glove. Every finger by itself, three joints each.
//   const h = new FilmHands(gltf);  scene.add(h.root);  h.skin('bare') or h.skin('glove') or h.skin('bare', 'glove') (left, right)
//   h.l, h.r                       the bones at the two wrists: put them where you want (position in metres, quaternion). Resting: fingers along +z, palm down (-y), the left thumb points to -x, the right to +x. A hand is 19 cm long
//   h.pose('l', 'book')            sets the fingers. Names: rest, open, fist, book (thumb on top, fingers under the edge), pinch (a sheet between thumb and index), hold (round a stick)
//   h.pose('l', 'fist', 'open', k) between two of them, k 0..1; the fingers go one after the other, the little finger first
//   h.pose('l', { i: [a, b, c, s], m: [...], r: [...], q: [...], t: [over, bend, tip, down] })   your own: degrees towards the palm for the three joints of index, middle, ring and little finger; s = degrees spread away from the middle finger. Thumb: over = laid across the palm, bend, tip, down = lowered under the hand
//   h.palm('l', v), h.tip('l', 'i', v)   world places: hollow of the hand; tip of a finger (i m r q t)
// By hand: bones i0_l i1_l i2_l (index), m, r, q (little), t (thumb), and _r. All rest unrotated; a finger bends towards the palm round about +x, both hands alike (the exact axis of each finger is ROLL below, turned a little so that the fingers meet in the fist). The wrist end is open 7.5 cm above the wrist: put a sleeve over it.
(() => {
  const D = Math.PI / 180, P = { rest: { i: [16, 24, 12, 0], m: [20, 28, 14, 0], r: [24, 30, 15, 0], q: [27, 32, 15, 0], t: [8, 8, 10] }, open: { i: [-4, 3, 2, 2], m: [-3, 4, 2, 0], r: [-2, 6, 3, 1], q: [0, 8, 4, 3], t: [-14, -4, -4] }, fist: { i: [84, 114, 74, -13], m: [86, 112, 72, 0], r: [88, 110, 70, 4], q: [90, 106, 66, 18], t: [-5, 52, 43, 37] }, book: { i: [30, 20, 10, 0], m: [32, 22, 10, 0], r: [34, 22, 10, 0], q: [35, 22, 10, 0], t: [30, 4, 4] }, pinch: { i: [54, 54, 24, -2], m: [44, 50, 26, 0], r: [36, 44, 24, 0], q: [32, 38, 20, 0], t: [8, 46, 26, 30] }, hold: { i: [62, 74, 40, -10], m: [62, 74, 42, 0], r: [62, 74, 42, 4], q: [62, 70, 40, 14], t: [10, 6, 50, 38] } };
  const ROLL = { i: [.969, 0, .248], m: [.997, 0, .082], r: [1, 0, 0], q: [.969, 0, -.246] }, DOWN = [.742, 0, .670], V = (a, m) => new THREE.Vector3(a[0], a[1] * m, a[2] * m), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), cr = (a, b) => a.clone().cross(b).normalize(), F = (f, t, p) => new THREE.Vector3(-t, -p, f);      // along the fingers, to the thumb, to the palm -> the file, left hand
  const d0 = F(.62, .77, .15), d1 = F(.80, -.02, .62), AX = [cr(d0, d1), cr(d0, d1), cr(d1, F(.2, -1, -.1))], ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, LATE = { q: 0, r: .10, m: .20, i: .30, t: .22 }, SP = { i: 1, m: 0, r: -1, q: -1 };
  class FilmHands {
    constructor(gltf) { const r = this.root = gltf.scene, B = this.bones = {}; this.mesh = {}; r.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; this.mesh[o.name] = o; } }); this.l = B.hand_l; this.r = B.hand_r; this.home = { l: [this.l.position.clone(), this.l.quaternion.clone()], r: [this.r.position.clone(), this.r.quaternion.clone()] }; this.skin('bare'); this.pose('l', 'rest'); this.pose('r', 'rest'); }
    skin(a, b = a) { for (const n in this.mesh) this.mesh[n].visible = n === (a === 'glove' ? 'glove_l' : 'bare_l') || n === (b === 'glove' ? 'glove_r' : 'bare_r'); }
    reset() { for (const k of 'lr') { this[k].position.copy(this.home[k][0]); this[k].quaternion.copy(this.home[k][1]); } }
    pose(k, a, b, u = 1) {
      const A = typeof a === 'string' ? P[a] : a, C = b ? (typeof b === 'string' ? P[b] : b) : A, B = this.bones, m = k === 'l' ? 1 : -1; for (const f of 'imrq') { const w = ease((u - LATE[f]) / .70), v = [0, 1, 2, 3].map(i => A[f][i] + (C[f][i] - A[f][i]) * w); const x = V(ROLL[f], m); B[f + '0_' + k].quaternion.setFromAxisAngle(Y, -v[3] * D * SP[f] * m).multiply(q.setFromAxisAngle(x, v[0] * D)); B[f + '1_' + k].quaternion.setFromAxisAngle(x, v[1] * D); B[f + '2_' + k].quaternion.setFromAxisAngle(x, v[2] * D); }
      const w = ease((u - LATE.t) / .70); for (let i = 0; i < 3; i++) { const g = (A.t[i] + (C.t[i] - A.t[i]) * w) * D, x = AX[i]; B['t' + i + '_' + k].quaternion.setFromAxisAngle(m > 0 ? x : new THREE.Vector3(x.x, -x.y, -x.z), g); }
      const e = ((A.t[3] || 0) + ((C.t[3] || 0) - (A.t[3] || 0)) * w) * D; B['t0_' + k].quaternion.multiply(q.setFromAxisAngle(V(DOWN, m), e));
    }
    palm(k, v) { return this.bones['palm_' + k].getWorldPosition(v); }
    tip(k, f, v) { return this.bones[f + '2_' + k].localToWorld(v.set(0, 0, f === 't' ? .026 : .022)); }
  }
  FilmHands.POSES = P; window.FilmHands = FilmHands;
})();
