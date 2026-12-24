// Everybody who goes with the hero, on every world, in one list. Two things follow from being on it:
//   1. Whoever comes between the lens and the hero steps aside (stepAside, js/look.js).
//   2. Nobody is ever lost. Whoever has fallen far behind and is out of the picture comes round the last corner behind the hero, on ground the hero has walked on, and runs up from there. Nobody appears or vanishes in the picture.
// A new companion needs one entry:
//   goesWith({ id: 'name', all: () => [{ view, tall, x, z, put(x, z), far, stuck }] })
//     all     who is here now ([] when nobody is). Places in metres, as they stand on the ground.
//     view    the figure (or null while it loads)       tall   metres; leave it out if view.userData.height is right
//     put     sets it down at a new place; leave it out for somebody who finds the way alone (the guardians of Verdant: js/line.js)
//     shared  true: others wear the same material
//     far     how many metres behind is too far (40)    stuck  true: something holds it back, so 14 metres are too far already

const COMPANY = { list: [], way: [], world: null, late: new Map() };
function goesWith(one) { COMPANY.list = COMPANY.list.filter(o => o.id !== one.id); COMPANY.list.push(one); }
// In the picture: inside the angle of the lens and near enough to be made out.
function inPicture(x, z) { const c = R.camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > 60) return false; R.camera.getWorldDirection(COMPANY.dir || (COMPANY.dir = new THREE.Vector3())); const f = COMPANY.dir, l = Math.hypot(f.x, f.z) || 1, half = Math.atan(Math.tan(R.camera.fov * Math.PI / 360) * R.camera.aspect) + 0.12; return d < 1.5 || (dx * f.x + dz * f.z) / (d * l) > Math.cos(half); }
function stepCompany(dt) {
  const C = COMPANY, p = G.player; if (!p || !G.planet) return; if (C.world !== R.world) { C.world = R.world; C.way.length = 0; C.late.clear(); }
  const x = p.x / PX, z = p.y / PX, W = C.way, e = W[W.length - 1], moved = e ? Math.hypot(x - e[0], z - e[1]) : 9, ground = p.depth < 0.45 && !(p.lift > 0.3) && !p.over; if (e && moved > 12) W.length = 0; if (ground && (moved > 1.2 || !W.length)) { W.push([x, z]); if (W.length > 40) W.shift(); }
  const calm = !G.cine && !G.dialogue && !G.flight && !G.title && !(TALK.k > 0);
  for (const one of C.list) for (const f of one.all()) {
    if (!f.put || !calm) continue;
    const key = f.key || one.id, d = Math.hypot(f.x - x, f.z - z), away = d > (f.stuck ? 14 : f.far || 40) && !inPicture(f.x, f.z), t = away ? (C.late.get(key) || 0) + dt : 0; C.late.set(key, t); if (t < 2.5) continue;
    for (let i = W.length - 1; i >= 0; i--) { const [a, b] = W[i], n = Math.hypot(a - x, b - z); if (n < 6 || inPicture(a, b) || blockedAt(a * PX, b * PX, 8)) continue; if (n < d - 4) { f.put(a, b); C.late.set(key, 0); } break; } // the nearest corner behind you; if every one of them is in the picture, it waits
  }
}

goesWith({ id: 'zapachou', all: () => (BD.mode === 'follow' && buddyHere() && !onRoad() ? [{ view: BD.view, tall: 0.8, x: BD.x / PX, z: BD.y / PX, stuck: (BD.held || 0) > 4, put(x, z) { BD.x = x * PX; BD.y = z * PX; BD.z = 0; BD.vx = BD.vy = 0; BD.lead = null; BD.held = 0; } }] : BD.view && BD.mode ? [{ view: BD.view, tall: 0.8, x: 0, z: 0 }] : []) });
goesWith({ id: 'dracofour', all: () => (DG.view && DG.mode === 'follow' && kilnAge() < 3 ? [{ view: DG.view, tall: 1.2, x: DG.x, z: DG.z, put(x, z) { DG.x = x; DG.z = z; } }] : []) }); // the grown one flies above you and is never in the way
goesWith({ id: 'lio', all: () => (LIO.mode === 'follow' && LIO.V && !LIO.stair && !LIO.spot && !LIO.hide ? [{ view: LIO.V, tall: 1.3, far: 16, x: LIO.x, z: LIO.z, put(x, z) { LIO.x = x; LIO.z = z; let n = 0; LIO.crumbs.forEach((c, i) => { if (Math.hypot(c[0] - x, c[1] - z) < Math.hypot(LIO.crumbs[n][0] - x, LIO.crumbs[n][1] - z)) n = i; }); LIO.crumbs = LIO.crumbs.slice(n); } }] : []) });
const GREEN_BIG = new Set(['moss', 'queen']); // the moss-back is a hill: js/greenfolk.js looks after it
goesWith({ id: 'guardians', all: () => GF.list.filter(q => q.on && q.body && !GREEN_BIG.has(q.kind)).map(q => ({ key: q.kind, view: q.body.g, shared: q.kind === 'spore', tall: (q.body.tall || 1.4) * q.size, x: q.x, z: q.z })) }); // all of the green folk, also while they are not in the queue; they find the way alone (js/line.js)
