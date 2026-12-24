// EARTH, the boats: low wooden motor boats tied up along the quays of the river and the Lagoon. Anybody may take one, as with the cars. A boat stays on the water, passes under every bridge,
// and lets you out where there is a quay beside it. The water lies at height 0, whatever the ground of the plan says there: k.lift brings the boat down to it.

const BOATS = { list: null };
// How far from the water's edge, in metres: negative on the water.
function waterD(x, z) { let b = 1e9; for (const s of EARTH_WATER) for (let i = 1; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], t = clamp(((x - s[i]) * dx + (z - s[i + 1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - s[i] - dx * t, z - s[i + 1] - dz * t) - s[0]; if (d < b) b = d; } return Math.max(b, Math.hypot(x - 480, z - 480) - 425); } // well before the rim, where it falls
const boatLift = (x, z) => -hillAt(x, z);
function keepAfloat(e, r) { let hit = false; for (let n = 0; n < 4; n++) { const x = e.x / PX, z = e.y / PX, d = waterD(x, z) + r / PX; if (d <= 0) return hit; hit = true; const gx = waterD(x + 0.3, z) - waterD(x - 0.3, z), gz = waterD(x, z + 0.3) - waterD(x, z - 0.3), l = Math.hypot(gx, gz) || 1; e.x -= gx / l * d * PX; e.y -= gz / l * d * PX; } return hit; }
// Where they are tied up: beside a quay one can walk on, bow downstream, never two close together.
function boatPlan() {
  if (BOATS.list) return BOATS.list; const out = [], W = VEHICLES.boat.road; let id = 9000;
  EARTH_WATER.forEach((s, n) => { for (let i = 1; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], l = Math.hypot(dx, dz), h = Math.atan2(dz, dx); for (let q = 4; q < l - 3; q += 3) for (const e of [1, -1]) {
    const o = s[0] - W.wid / 2 - 0.35, px = -Math.sin(h) * e, pz = Math.cos(h) * e, x = s[i] + Math.cos(h) * q + px * o, z = s[i + 1] + Math.sin(h) * q + pz * o; if (waterD(x, z) > -W.wid / 2 - 0.15 || out.some(b => Math.hypot(b.x - x, b.z - z) < (n ? 70 : 90))) continue;
    let quay = true; for (const a of [-1.6, 0, 1.6]) for (const b of [0.9, 1.7]) if (landD(x + Math.cos(h) * a + px * (W.wid / 2 + 0.35 + b), z + Math.sin(h) * a + pz * (W.wid / 2 + 0.35 + b)) > -0.45) quay = false; if (!quay) continue;
    out.push({ id: id++, x, z, h: h + (earthRnd(id, 3) < 0.4 ? Math.PI : 0), k: 'boat', c: PAINTS.boat[id % PAINTS.boat.length], y: boatLift(x, z) }); } } });
  return (BOATS.list = out);
}
// The nearest place on a quay beside the boat, or nothing: then you stay in it.
function boatQuay(x, z, h) { for (let r = 1.5; r < 4.6; r += 0.4) for (let i = 0; i < 16; i++) { const a = h + Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * TAU / 16, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (landD(X, Z) < -0.5 && !blockedAt(X * PX, Z * PX, 12)) return [X, Z]; } return null; }
// E where there is no quay: a boot taps the wall of the river, and you stay in it.
let boatNoT = -9; function boatNo() { if (G.time - boatNoT < 1.5) return; boatNoT = G.time; if (canPlay()) { hiss(0.05, 0.1, 'lowpass', 700, 260, 0, 0, 0.7); hiss(0.05, 0.08, 'lowpass', 700, 260, 0.22, 0, 0.7); } G.kart.rollV += 0.25; }
