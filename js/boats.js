// EARTH, the boats: low wooden motor boats tied up along the quays of the river and the Lagoon. Anybody may take one, as with the cars. A boat stays on the water, passes under every bridge,
// and lets you out where there is a quay beside it. The water lies at height 0, whatever the ground of the plan says there: k.lift brings the boat down to it.

const BOATS = { list: null };
// How far from the water's edge, in metres: negative on the water.
function waterD(x, z) { let b = 1e9; for (const s of EARTH_WATER) for (let i = 1; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], t = clamp(((x - s[i]) * dx + (z - s[i + 1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - s[i] - dx * t, z - s[i + 1] - dz * t) - s[0]; if (d < b) b = d; } return Math.max(b, Math.hypot(x - 480, z - 480) - 425); } // well before the rim, where it falls
const boatLift = (x, z) => -hillAt(x, z);
function keepAfloat(e, r) { let hit = false; for (let n = 0; n < 4; n++) { const x = e.x / PX, z = e.y / PX, d = waterD(x, z) + r / PX + 0.4 /* posts stand along the walls */; if (d <= 0) return hit; hit = true; const gx = waterD(x + 0.3, z) - waterD(x - 0.3, z), gz = waterD(x, z + 0.3) - waterD(x, z - 0.3), l = Math.hypot(gx, gz) || 1; e.x -= gx / l * d * PX; e.y -= gz / l * d * PX; } return hit; }
// Where they are tied up: beside a quay one can walk on, bow downstream, never two close together.
function boatPlan() {
  if (BOATS.list) return BOATS.list; const out = [], W = VEHICLES.boat.road; let id = 90000;
  EARTH_WATER.forEach((s, n) => { for (let i = 1; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], l = Math.hypot(dx, dz), h = Math.atan2(dz, dx); for (let q = 4; q < l - 3; q += 1.5) for (const e of [1, -1]) {
    const o = s[0] - W.wid / 2 - 0.35, px = -Math.sin(h) * e, pz = Math.cos(h) * e, x = s[i] + Math.cos(h) * q + px * o, z = s[i + 1] + Math.sin(h) * q + pz * o; if (waterD(x, z) > -W.wid / 2 - 0.15 || [-3, -1.5, 0, 1.5, 3].some(a => landD(x + Math.cos(h) * a, z + Math.sin(h) * a) < 0.25) ||  out.some(b => Math.hypot(b.x - x, b.z - z) < (n ? 45 : 60))) continue;
    let quay = false; for (let a = -4.4; a <= 4.4 && !quay; a += 0.4) for (const b of Math.abs(a) > 3 ? [0, 0.6, 1.2, 1.8, 2.4] : [1.4, 1.8, 2.2]) if (quayAt(x + Math.cos(h) * a + px * b, z + Math.sin(h) * a + pz * b, -0.55)) quay = true; if (!quay) continue;
    out.push({ id: id++, x, z, h: h + (earthRnd(id, 3) < 0.4 ? Math.PI : 0), k: 'boat', c: PAINTS.boat[id % PAINTS.boat.length], y: boatLift(x, z) }); } } });
  return (BOATS.list = out);
}
// What a boat can run into: other boats. Whatever stands on the bridges above is no matter for it, and it is none for them.
function boatsNear(at) { const L = []; for (const c of WHEELS.list) if (c.k === 'boat' && Math.abs(c.x - at.x / PX) < 14 && Math.abs(c.z - at.y / PX) < 14) L.push({ x: c.x, z: c.z, h: c.h, kind: 'boat', v: 0 }); return L; }
// The nearest place on a quay beside the boat, or nothing: then you stay in it.
const quayAt = (x, z, d = -0.5) => landD(x, z) < d && waterD(x, z) > -0.3 && hillAt(x, z) < 3.4; // the edge of the water, not a bridge above it and not the high wall under the Hill
function boatQuay(x, z, h) { for (let r = 1.5; r < 5.8; r += 0.35) for (let i = 0; i < 24; i++) { const a = h + Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU / 24, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (quayAt(X, Z) && !blockedAt(X * PX, Z * PX, 12)) return [X, Z]; } return null; }
// E where there is no quay: a boot taps the wall of the river, and you stay in it.
let boatNoT = -9; function boatNo() { if (G.time - boatNoT < 1.5) return; boatNoT = G.time; if (canPlay()) { hiss(0.05, 0.1, 'lowpass', 700, 260, 0, 0, 0.7); hiss(0.05, 0.08, 'lowpass', 700, 260, 0.22, 0, 0.7); } G.kart.rollV += 0.25; }
