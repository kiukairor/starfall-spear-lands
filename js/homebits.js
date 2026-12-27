// EARTH, the small set of today in the old quarters (Street's: js/look-bits.js, assets/look-bits.js): shops that are open at twelve past four, bicycles in a stand, a car at a charging post.
// They stand where the town is ours: some round the worn places from the first second, and in each worn place some that appear with the paint when it is closed, so that home is the more beautiful side of the line.
//   HBITS            the table: [what, x, z, heading (0 = +z), width of a front, kind of a front 0 to 2, its room: 0 bread, 1 fruit, 2 café, 3 books, 4 flowers, 5 shoes (nearly white: only far from where one stops), 6 hair, 7 laundry, 8 ices]; x, z the middle of the wall's foot, in metres
//   bitOver(x, z)    does a thing of the set that is to be seen now cover this foot of a wall? Then no step, sill or bin stands there (js/earthstreet.js, homeThing in js/earthhome.js)
// A thing belongs to the part of the ground before it (homePart); nothing is saved. Bicycles and cars are solid from the moment they are there.
const HBITS = [
  // the lane at the station's side door
  ['front', 517.00, 348.83, 1.571, 5.6, 1, 3], ['front', 517.00, 338.49, 1.571, 5.0, 0, 2], ['front', 517.00, 365.74, 1.571, 4.0, 2, 4],
  // inside the station, along the wall with the side door and the one across the hall
  ['front', 539.42, 356.00, 1.571, 5.8, 0, 2], ['front', 539.42, 340.00, 1.571, 5.8, 1, 3], ['front', 610.58, 356.00, -1.571, 5.8, 1, 0], ['front', 610.58, 340.00, -1.571, 5.8, 2, 4],
  // the market square
  ['front', 351.34, 389.77, 0.062, 5.6, 0, 2], ['front', 362.32, 389.08, 0.062, 5.0, 1, 4], ['front', 344.00, 420.02, 1.571, 5.4, 2, 3], ['front', 359.03, 457.93, 3.141, 5.6, 0, 6], ['front', 386.28, 460.66, 0.048, 5.6, 1, 7], ['front', 433.85, 478.14, 1.953, 5.6, 2, 1], ['bikes', 367.29, 457.93, 3.141], ['charge', 436.00, 421.50, -1.573],
  // the yard of the kiln
  ['front', 732.60, 460.53, -0.300, 5.6, 0, 0], ['front', 744.25, 483.24, -1.871, 5.2, 1, 8], ['front', 701.12, 526.17, -1.862, 5.0, 2, 6], ['bikes', 746.63, 475.54, -1.870],
  // the wide street at the ball court
  ['front', 687.65, 278.99, 2.415, 5.8, 1, 4], ['front', 707.04, 296.24, 2.415, 4.0, 2, 2], ['front', 740.92, 282.50, -2.297, 4.8, 0, 1], ['front', 717.55, 308.56, -2.297, 3.4, 1, 6], ['front', 709.95, 253.27, -2.324, 3.6, 0, 7], ['front', 745.72, 290.50, -0.727, 5.4, 2, 8], ['bikes', 723.43, 310.82, 2.415], ['charge', 730.09, 246.04, -0.725],
  // the street that ends at the raised bridge
  ['front', 616.14, 188.82, -0.713, 4.1, 2, 6], ['front', 622.46, 191.00, 0.000, 4.3, 0, 1], ['front', 640.68, 195.76, -2.511, 5.4, 1, 4], ['front', 650.16, 188.84, -2.511, 4.0, 2, 2], ['front', 655.80, 179.65, -1.925, 4.2, 0, 0], ['bikes', 638.00, 204.67, -1.571],
  // the streets down to the quay: steep, so the shops are narrow
  ['front', 435.63, 680.95, -0.224, 3.4, 0, 3], ['front', 446.07, 683.33, -0.224, 3.6, 1, 8], ['front', 427.50, 688.30, 2.907, 3.0, 2, 7], ['front', 467.00, 690.40, -1.571, 3.4, 0, 2],
  // the old bridge and the meadow
  ['front', 766.80, 665.52, 1.025, 4.9, 1, 4], ['front', 760.30, 653.52, -0.184, 5.6, 0, 1], ['front', 754.12, 659.52, 2.960, 4.8, 2, 2], ['front', 744.17, 650.52, -0.184, 4.4, 1, 3], ['front', 758.88, 678.56, 1.025, 5.4, 0, 0], ['bikes', 753.67, 652.29, -0.184],
  // round the bell
  ['front', 177.68, 526.86, 3.042, 5.0, 2, 7], ['front', 183.04, 491.22, -0.100, 5.0, 0, 2], ['front', 149.19, 495.65, 1.468, 4.4, 1, 4], ['front', 191.93, 509.66, -1.672, 4.8, 1, 0], ['front', 147.10, 516.00, 1.468, 4.8, 1, 6], ['bikes', 164.21, 525.51, 3.042],
  // the ring round the great hole
  ['front', 441.86, 498.18, 1.941, 5.2, 0, 8], ['front', 442.44, 513.40, 1.529, 5.4, 1, 3], ['front', 412.89, 471.84, 3.004, 4.4, 2, 5], ['bikes', 442.80, 504.75, 1.529],
];
const HBI = { g: null, L: null, world: null, coming: null };
const bitsList = () => HBITS.map(([what, x, z, h, w, kind, room], i) => { const s = LSB_SIZE[what], W = what === 'front' ? w : s[0], c = Math.cos(h), n = Math.sin(h), Y = [-W / 2, 0, W / 2].map(u => earthY(x + c * u + n * 0.3, z - n * u + c * 0.3)); return { what, x, z, h, w: W, kind: kind || 0, room, sign: room === undefined ? 0 : room * 2 + (i & 1), deep: s[1], y: Math.min(...Y) + 0.02, part: homePart(x + n, z + c), on: false }; }); // on a slope it goes a little into the ground at the upper end: nothing floats
function bitsBuild() {
  bitsDrop(); if (!LSB.set) { const w = R.world; HBI.coming = HBI.coming || lsbLoad(async () => {}).catch(e => { console.warn('the small things of today', e); }); HBI.coming.then(() => { if (LSB.set && R.world === w && !HBI.g) bitsBuild(); else if (LSB.set && !HBI.g) LSB.set.tex.dispose(); /* whoever is gone by then: the picture is packed again (lstSheet, js/look-street.js) */ }); return; }
  const L = HBI.L = bitsList();
  const g = HBI.g = lsbBuild(L, earthY), o = g.userData.lsb; HBI.world = R.world; LSB.gain.value = 1; /* one value for all rooms, chosen under the blue night: above it the pale ones (café, fruit, ices) lose their shelves */ for (const m of o.mats) { m.defines = m.defines || {}; m.defines.NO_HILL = ''; } o.lite = GFX.quality === 'light'; if (o.lite) for (const m of o.mats.slice(0, 2)) m.defines.LITE = ''; /* said before the first program is begun, or lsbStep has a second one made */ o.pool.frustumCulled = false;
  let v = 0; for (const T of o.sets) T.at.forEach(a => { const q = L.find(q => q.x === a.x && q.z === a.z); q.at = a; }); const by = {}; for (const q of L) { const n = q.what === 'front' ? 'front' + q.kind : q.what; (by[n] = by[n] || []).push(q); } for (const n in by) for (const q of by[n]) { const G = LSB.set.parts[n].ground; q.v0 = v; v += G.nx * G.ny; q.v1 = v; } // where its light on the ground stands in the list of corners
  const P = o.pool.geometry.attributes.position.array; for (const q of L) { q.py = P.slice(q.v0 * 3, q.v1 * 3).filter((_, i) => i % 3 === 1); q.at.x = 1e6; for (let i = q.v0; i < q.v1; i++) P[i * 3 + 1] = -500; } R.world.add(g); R.disposables.push({ dispose: () => { if (HBI.g === g) bitsDrop(); } }); bitsTurn(true);
}
function bitsDrop() { if (HBI.g) { lsbDrop(HBI.g); LSB.set.tex.dispose(); } HBI.g = HBI.L = HBI.world = null; } // away from Earth its memory is given back; the picture goes to the card again by itself
function bitsTurn(first) { // what the light of today has reached stands there; the rest is not seen and in nobody's way
  let n = 0; const o = HBI.g.userData.lsb, A = o.pool.geometry.attributes.position; for (const q of HBI.L) { const on = !!homeHas(q.part, q.x, q.z); if (on === q.on) continue; q.on = on; n++; q.at.x = on ? q.x : 1e6; for (let i = q.v0; i < q.v1; i++) A.array[i * 3 + 1] = on ? q.py[i - q.v0] : -500; if (on && q.what !== 'front') bitsSolid(q); }
  if (!n) return; A.needsUpdate = true; if (!first) { homeThings(); if (typeof ES !== 'undefined' && !ES.job) ES.at = [R.camera.position.x + 6, R.camera.position.z]; } // bins and steps under them go, in portions
}
function bitsSolid(q) { const n = LAND.n, H = (n - 1) / EARTH.S, r = 4.5, c = Math.cos(q.h), s = Math.sin(q.h), hx = q.w / 2, hz = q.deep / 2, X = q.x + s * hz, Z = q.z + c * hz; for (let j = Math.floor((Z - r) * H); j <= (Z + r) * H; j++) for (let i = Math.floor((X - r) * H); i <= (X + r) * H; i++) { const x = i / H - X, z = j / H - Z, a = Math.abs(c * x - s * z) - hx, b = Math.abs(s * x + c * z) - hz, d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0), k = j * n + i; if (-d > LAND.d[k]) LAND.d[k] = -d; } }
function bitOver(x, z) { if (!HBI.L) return false; for (const q of HBI.L) { if (!q.on) continue; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const c = Math.cos(q.h), s = Math.sin(q.h), v = s * dx + c * dz; if (Math.abs(c * dx - s * dz) < q.w / 2 + 0.35 && v > -0.4 && v < q.deep + 0.45) return true; } return false; }
// A row of four lamps in the passage from the lane into the station's hall, warm white, each under a small dark shade. They are there once the station is home; their light on stone and floor is reckoned with that of the hall (EARTH_LAMPS, js/earthlook.js).
const HBR = { mesh: null, world: null };
function bitsRow() {
  const y = EARTH_HALL.y, lite = GFX.quality === 'light', C = (r0, r1, h, at, n, col, open) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, !!open); g.translate(0, at, 0); return [g, col]; }, D = [0.012, 0.013, 0.015], one = [C(0.022, 0.022, 0.24, 3.29, 4, D, true), C(0.27, 0.07, 0.18, 3.10, lite ? 8 : 14, D), [new THREE.SphereGeometry(0.15, lite ? 8 : 14, lite ? 6 : 10).translate(0, 2.99, 0), [3.3, 2.85, 2.35]]], G = [];
  for (let i = 0; i < 4; i++) for (const [g0, col] of one) { const g = g0.clone(); g.translate(530.4 + i * 2.6, y, 349); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, k) => col[k % 3]), 3)); G.push(g); }
  const m = track(new THREE.MeshBasicMaterial({ vertexColors: true })); m.defines = { NO_HILL: '' }; const o = HBR.mesh = new THREE.Mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(G)), m); o.visible = false; o.frustumCulled = false; /* its height is its own: the hill is not added */ o.matrixAutoUpdate = false; HBR.world = R.world; R.world.add(o); townAhead(o, true); /* unseen until the station is home: its program is made while one walks, not in the first picture that shows it */
}
{ const was = buildEarth; buildEarth = function () { const r = was.apply(this, arguments); bitsRow(); bitsBuild(); return r; }; }
{ const was = homeStep; homeStep = function () { const r = was.apply(this, arguments); if (HBR.world === R.world) { const c = R.camera.position; HBR.mesh.visible = c.x > 505 && c.x < 645 && c.z > 290 && c.z < 420 && !!homeHas(2, 535, 349) && dawnK() < 0.9; } if (HBI.g && HBI.world !== R.world) bitsDrop(); if (HBI.g) { bitsTurn(); lsbStep(HBI.g, R.camera); } return r; }; }
{ const was = homeThing; homeThing = function (q) { return bitOver(q.x, q.z) ? null : was(q); }; }
