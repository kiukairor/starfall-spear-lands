// Everybody who goes with the hero, on every world, in one list. Two things follow from being on it:
//   1. Whoever comes between the lens and the hero steps aside (stepAside, js/look.js).
//   2. Nobody is ever lost. Whoever has fallen far behind and is out of the picture comes round the last corner behind the hero, on ground the hero has walked on, and runs up from there. Nobody appears or vanishes in the picture,
//      nor right beside its edge while the lens turns that way (outOfSight). Is there no such corner for a while, whoever can comes flying, from where nobody looks.
// A new companion needs one entry:
//   goesWith({ id: 'name', all: () => [{ view, tall, x, z, put(x, z), far, stuck }] })
//     all     who is here now ([] when nobody is). Places in metres, as they stand on the ground.
//     view    the figure (or null while it loads)       tall   metres; leave it out if view.userData.height is right
//     put     sets it down at a new place; leave it out for somebody who finds the way alone (the guardians of Verdant: js/line.js)
//     fly(x, z)  comes to that place through the air, in sight, when there is no corner to come round; leave it out for somebody who cannot
//     shared  true: others wear the same material
//     far     how many metres behind is too far (40)    stuck  true: something holds it back, so 14 metres are too far already

const COMPANY = { list: [], way: [], world: null, late: new Map(), yaw: null, turn: 0 };
function goesWith(one) { COMPANY.list = COMPANY.list.filter(o => o.id !== one.id); COMPANY.list.push(one); }
// In the picture: inside the angle of the lens and near enough to be made out.
function inPicture(x, z) { const c = R.camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > 60) return false; R.camera.getWorldDirection(COMPANY.dir || (COMPANY.dir = new THREE.Vector3())); const f = COMPANY.dir, l = Math.hypot(f.x, f.z) || 1, half = Math.atan(Math.tan(R.camera.fov * Math.PI / 360) * R.camera.aspect) + 0.12; return d < 1.5 || (dx * f.x + dz * f.z) / (d * l) > Math.cos(half); }
// Well out of it: beside the edge there is room to spare (radians), and as much more as the lens turns to that side in the next 0.7 seconds. In v0.24 somebody was set down half a degree beside the edge of a turning picture and stood in it one picture later.
function outOfSight(x, z, room = 0.35) {
  if (inPicture(x, z)) return false; const c = R.camera.position, f = COMPANY.dir, d = Math.hypot(x - c.x, z - c.z); if (d > 60) return true; if (d < 3) return false;
  const a = angleOff(Math.atan2(f.z, f.x), Math.atan2(z - c.z, x - c.x)), half = Math.atan(Math.tan(R.camera.fov * Math.PI / 360) * R.camera.aspect) + 0.12; return Math.abs(a) > Math.min(3, half + room + Math.max(0, Math.sign(a) * COMPANY.turn) * 0.7);
}
// A free place behind the lens from where the way to the hero is open, 7 to 12 metres off, or null: for whoever joins the hero in the middle of a world.
function cornerBehind(x, z) {
  const a0 = Math.atan2(COMPANY.dir ? -COMPANY.dir.z : 0, COMPANY.dir ? -COMPANY.dir.x : 1); for (const r of [9, 7, 12]) for (const q of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) { const u = x + Math.cos(a0 + q) * r, v = z + Math.sin(a0 + q) * r; if (outOfSight(u, v) && !blockedAt(u * PX, v * PX, 10) && walkLine(x * PX, z * PX, u * PX, v * PX)) return [u, v]; } return null;
}
function lensTurns(dt) { // how fast the lens turns (radians a second); a quick turn is remembered for a moment
  const C = COMPANY, f = R.camera.getWorldDirection(C.dir || (C.dir = new THREE.Vector3())), yaw = Math.atan2(f.z, f.x), w = C.yaw === null || !(dt > 0) ? 0 : clamp(angleOff(C.yaw, yaw) / dt, -6, 6); C.yaw = yaw; C.turn = Math.abs(w) > Math.abs(C.turn) ? w : C.turn + (w - C.turn) * Math.min(1, dt * 3);
}
function stepCompany(dt) {
  const C = COMPANY, p = G.player; if (!p || !G.planet) return; lensTurns(dt); if (C.world !== R.world) { C.world = R.world; C.way.length = 0; C.late.clear(); }
  const x = p.x / PX, z = p.y / PX, W = C.way, e = W[W.length - 1], moved = e ? Math.hypot(x - e[0], z - e[1]) : 9, ground = p.depth < 0.45 && !(p.lift > 0.3) && !p.over; if (e && moved > 12) W.length = 0; if (ground && (moved > 1.2 || !W.length)) { W.push([x, z]); if (W.length > 40) W.shift(); }
  const calm = !G.cine && !G.dialogue && !G.flight && !G.title && !(TALK.k > 0);
  for (const one of C.list) for (const f of one.all()) {
    if (!f.put || !calm) continue;
    const key = f.key || one.id, d = Math.hypot(f.x - x, f.z - z), away = d > (f.stuck ? 14 : f.far || 40) && !inPicture(f.x, f.z), t = away ? (C.late.get(key) || 0) + dt : 0; C.late.set(key, t); if (t < 2.5) continue;
    if (!outOfSight(f.x, f.z, 0.06)) continue; let there = false; for (let i = W.length - 1; i >= 0; i--) { const [a, b] = W[i], n = Math.hypot(a - x, b - z); if (n < 6 || !outOfSight(a, b) || blockedAt(a * PX, b * PX, 8)) continue; if (n < d - 4) { f.put(a, b); C.late.set(key, 0); there = true; } break; } // the nearest corner behind you; if every one of them is in the picture, it waits
    if (!there && f.fly && t > 7) { const q = W.slice().reverse().find(([a, b]) => Math.hypot(a - x, b - z) > 2 && !blockedAt(a * PX, b * PX, 8)) || [x, z]; f.fly(q[0], q[1]); C.late.set(key, 0); }
  }
}

goesWith({ id: 'zapachou', all: () => (BD.mode === 'follow' && buddyHere() && !onRoad() ? [{ view: BD.view, tall: 0.8, x: BD.x / PX, z: BD.y / PX, stuck: (BD.held || 0) > 4, put(x, z) { BD.x = x * PX; BD.y = z * PX; BD.z = 0; BD.vx = BD.vy = 0; BD.lead = null; BD.held = 0; }, fly: zapFly }] : BD.view && BD.mode ? [{ view: BD.view, tall: 0.8, x: 0, z: 0 }] : []) });
goesWith({ id: 'dracofour', all: () => (DG.view && DG.mode === 'follow' && kilnAge() < 3 ? [{ view: DG.view, tall: 1.2, x: DG.x, z: DG.z, put(x, z) { DG.x = x; DG.z = z; } }] : []) }); // the grown one flies above you and is never in the way
goesWith({ id: 'lio', all: () => (LIO.mode === 'follow' && LIO.V && !LIO.stair && !LIO.spot && !LIO.hide ? [{ view: LIO.V, tall: 1.3, far: 16, x: LIO.x, z: LIO.z, put(x, z) { LIO.x = x; LIO.z = z; let n = 0; LIO.crumbs.forEach((c, i) => { if (Math.hypot(c[0] - x, c[1] - z) < Math.hypot(LIO.crumbs[n][0] - x, LIO.crumbs[n][1] - z)) n = i; }); LIO.crumbs = LIO.crumbs.slice(n); } }] : []) });
const GREEN_BIG = new Set(['moss', 'queen']); // the moss-back is a hill: js/greenfolk.js looks after it
goesWith({ id: 'guardians', all: () => GF.list.filter(q => q.on && q.body && !GREEN_BIG.has(q.kind)).map(q => ({ key: q.kind, view: q.body.g, shared: q.kind === 'spore', tall: (q.body.tall || 1.4) * q.size, x: q.x, z: q.z })) }); // all of the green folk, also while they are not in the queue; they find the way alone (js/line.js)
