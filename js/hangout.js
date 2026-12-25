// EARTH, people who are out in this rain because they like it: in tracksuits, hoodies and quilted jackets, two by two, at the football cage, at the wall of the station and before the city hall.
// They wear what the hero can wear (js/street.js) and have a place of their own in the crowd (crowdPut), so everybody walks round them. Near by they have a body, from afar they are one of the many.
//   does: warm (rubs the hands before the mouth) · pocket (both hands in the pocket of the hoodie) · zip (in the slanted pockets of the track jacket) · hips (in the pockets at the side) · phone; `to` is the one who stands beside, `eyes` what there is to look at
// And a few of those who walk by wear the same things (HANG_WALK): they are walkers of the crowd like all others, only with a body of their own when one comes near.
const HANG = { world: null, list: [], walk: [], buildT: 0, phone: null }, HANG_NEAR = 42;
const HANG_PEOPLE = [
  { x: 726.0, z: 246.0, a: 0.05, does: 'pocket', to: 1, eyes: [724, 256], look: { figure: 'stout', face: 'b', skin: '#c5936f', hair: 'short', hairColor: '#5f5a55', beard: 'short', suit: 'hoodie', outfit: '#535a4c', pants: '#35353a', headgear: 'cap', shoes: 'sneakers', shoeColor: '#b9b4a6' } },
  { x: 727.1, z: 245.9, a: -0.25, does: 'warm', to: 0, eyes: [729, 257], look: { figure: 'woman', face: 'c', skin: '#6c452e', hair: 'braids', hairColor: '#17130f', suit: 'puffer', outfit: '#80684a', pants: '#343d4c', headgear: 'beanie', shoes: 'sneakers', shoeColor: '#34373c' } },
  { x: 546.4, z: 374.9, a: 0.45, does: 'zip', to: 3, look: { figure: 'man', face: 'd', body: 'slim', skin: '#9b6a49', hair: 'curly', hairColor: '#17130f', suit: 'track', outfit: '#4b5461', pants: '#bfb7a6', headgear: 'capback', shoes: 'sneakers', shoeColor: '#6d3a33' } },
  { x: 547.6, z: 375.2, a: -0.55, does: 'pocket', to: 2, look: { figure: 'woman', face: 'b', skin: '#cfa083', hair: 'ponytail', hairColor: '#6d3d26', suit: 'hoodie', outfit: '#6b5540', pants: '#343d4c', headgear: 'none', shoes: 'sneakers', shoeColor: '#4b6672' } },
  { x: 490.2, z: 540.2, a: 0.35, does: 'phone', to: 5, when: () => !earthProg().done.e_plates, look: { figure: 'woman', face: 'e', body: 'strong', skin: '#c5936f', hair: 'bun', hairColor: '#5f5a55', suit: 'track', outfit: '#514a58', pants: '#41372c', headgear: 'none', shoes: 'sneakers', shoeColor: '#716682' } },
  { x: 491.5, z: 540.4, a: -0.5, does: 'hips', to: 4, when: () => !earthProg().done.e_plates, look: { figure: 'man', face: 'a', body: 'strong', skin: '#40281a', hair: 'crop', hairColor: '#17130f', beard: 'short', suit: 'puffer', outfit: '#343d4c', pants: '#4a4a48', headgear: 'beanie', shoes: 'sneakers', shoeColor: '#5c6449' } },
];
const HANG_WALK = [
  { figure: 'woman', face: 'd', skin: '#9b6a49', hair: 'curly', hairColor: '#17130f', suit: 'track', outfit: '#4d3037', pants: '#35353a', headgear: 'cap', shoes: 'sneakers', shoeColor: '#b9b4a6' },
  { figure: 'man', face: 'c', skin: '#c5936f', hair: 'short', hairColor: '#4a2f1c', suit: 'hoodie', outfit: '#4c4f55', pants: '#41372c', headgear: 'beanie', shoes: 'sneakers', shoeColor: '#4b6672' },
  { figure: 'man', face: 'f', body: 'strong', skin: '#6c452e', hair: 'crop', hairColor: '#17130f', suit: 'track', outfit: '#3a4540', pants: '#35353a', headgear: 'none', shoes: 'sneakers', shoeColor: '#5c6449' },
];
const hgP = new THREE.Vector3();
function hangWarm() { for (const t of [STREET.pic, STREET.nor]) if (t && R.renderer.initTexture) R.renderer.initTexture(t); } // the big pictures of the clothes go to the graphics card while one lands, not when one walks round a corner
function hangFree(o) { if (!o.m) return; o.m.removeFromParent(); freeMade(o.m); o.m = null; o.shut = false; if (o.w) o.w.noCoat = false; }
function viewHangout(dt) {
  if (HANG.world !== R.world) { HANG.world = R.world; HANG.list = HANG_PEOPLE.map(q => ({ q, w: null, m: null, t: 0 })); HANG.walk = HANG_WALK.map(q => ({ q, w: null, m: null })); HANG.buildT = 1; if (G.planet.id === 'earth') hangWarm(); } // the old world took its bodies along
  const fin = G.planet.id === 'earth' ? earthProg().fin | 0 : 0, on = G.planet.id === 'earth' && dawnK() < 0.5 && !(fin > 0 && fin < 5); HANG.buildT -= dt; // in the last hour they have gone in
  for (const o of HANG.list) {
    const q = o.q, d = Math.hypot(q.x - CROWD.hx, q.z - CROWD.hz), here = on && (!q.when || q.when()); if (o.w && (o.w.gone || o.w.off)) o.w = null;
    if (o.w && (d > 135 || !here)) { const w = o.w; hangFree(o); o.w = null; crowdDrop(k => k === w); } else if (!o.w && here && d < 100) o.w = crowdPut({ x: q.x, z: q.z, a: q.a, keepA: true, ownModel: true, coatHex: q.look.outfit, tall: 1, um: -1 });
    if (!o.w) continue; if (o.m && d > HANG_NEAR + 14) hangFree(o);
    if (!o.m && d < HANG_NEAR + 8 && HANG.buildT <= 0 && HUMANS.ready && STREET.pic) { hangBody(o, q.look); }
    const show = !!o.m && d < HANG_NEAR; o.w.noCoat = show; if (o.m) o.m.visible = show; if (show) hangPose(o, d, dt);
  }
  const most = GFX.quality === 'high' ? 3 : GFX.quality === 'mid' ? 2 : 0; HANG.walk.forEach((o, i) => { // on the weaker levels the six are enough
    let w = o.w; if (w && (w.gone || w.off || w.mode === 'with' || !CROWD.list.includes(w))) { hangFree(o); w.ownModel = false; w = o.w = null; } if (!on || i >= most) { if (w) { hangFree(o); w.ownModel = false; o.w = null; } return; }
    if (!w && (HANG.pickT = (HANG.pickT || 0) - dt) < 0) { HANG.pickT = 0.5; w = o.w = CROWD.list.find(k => k.mode === 'walk' && !k.keep && !k.body && !k.ownModel && !k.mate && k.hd > 45 && k.hd < 110 && k.woman === (o.q.figure === 'woman')) || null; if (w) Object.assign(w, { ownModel: true, coatHex: o.q.outfit }); }
    if (!w) return; const d = w.hd ?? 99; if (o.m && d > HANG_NEAR + 14) hangFree(o); if (!o.m && d < HANG_NEAR + 8 && HANG.buildT <= 0 && HUMANS.ready && STREET.pic) { hangBody(o, o.q); }
    const show = !!o.m && d < HANG_NEAR; w.noCoat = show; if (o.m) o.m.visible = show; if (show) { o.model = o.m; drawBody(o, w, dt); }
  });
}
function hangBody(o, look) { HANG.buildT = 0.4; o.m = makeHeroModel(Object.assign(defaultAvatar(), look)); o.m.visible = false; R.world.add(o.m); const s = folkMeshOf(o.m), l = s && LODS.find(q => q.m === s); if (l) l.at = 5; } // the fine body only for whoever really stands before them
function hangShut(o) { if (o.shut) return; o.shut = true; for (const h of o.m.userData.hands || []) if (h && h.parent) h.parent.scale.setScalar(0.05); } // a hand in a pocket is not to be seen
// A point beside, over and before the body: l to its left, y up (for somebody of 1.83 m), f forward.
function hangAt(o, l, y, f) { const s = Math.sin(o.w.a), c = Math.cos(o.w.a), k = o.k; return hgP.set(o.w.x + (l * c + f * s) * k, y * k, o.w.z + (f * c - l * s) * k); }
function hangPose(o, d, dt) {
  const q = o.q, w = o.w, m = o.m, u = m.userData, t = G.time + q.x, s = Math.sin(w.a), c = Math.cos(w.a), pal = HANG_PEOPLE[q.to], turn = Math.sin(G.time * 0.31 + Math.min(q.x, pal.x)), mine = (q.to & 1 ? 1 : -1) * turn > 0.25, hail = d < 5; // first one tells something, then the other
  m.position.set(w.x, 0, w.z); m.rotation.y = w.a; if (d > 24 && (CROWD.tick + w.id) % 2) return; const talks = mine && q.does !== 'phone'; animatePerson(m, 0, t, { speed: 0, idle: talks ? 'Idle_Talking_Loop' : 'Idle_Loop' }); if (!u.base || !u.elbows) return;
  o.k = (u.scale || 1) * u.base.size.height / 1.83; o.free = damp(o.free ?? 0, talks && q.does === 'warm' ? 1 : 0, 4, dt); m.updateMatrixWorld(true); const hold = 0.97 * (1 - o.free), arm = (i, l, y, f) => { if (hold > 0.02) bentArm(m, i, hangAt(o, l, y, f), i ? c : -c, i ? -s : s, hold); };
  if (q.does === 'pocket') { hangShut(o); arm(0, -0.11, 1.03, 0.11); arm(1, 0.11, 1.03, 0.11); } else if (q.does === 'zip') { hangShut(o); arm(0, -0.10, 1.05, 0.13); arm(1, 0.10, 1.05, 0.13); } else if (q.does === 'hips') { hangShut(o); arm(0, -0.17, 0.98, 0.09); arm(1, 0.17, 0.98, 0.09); }
  else if (q.does === 'warm') { const r = Math.sin(t * 9) * 0.012 * (Math.sin(t * 0.9) > 0 ? 1 : 0); arm(0, -0.035, 1.35 + r, 0.24); arm(1, 0.035, 1.35 - r, 0.24); } else if (q.does === 'phone') { arm(0, -0.06, 1.27, 0.33); arm(1, 0.17, 0.92, 0.10); hangPhone(o); }
  if (d > 24) return; if (hail) { o.t += dt; const nod = o.t < 1.4 ? Math.sin(Math.min(1, o.t / 1.4) * Math.PI) * 0.45 : 0; lookTowards(m, CROWD.hx, 1.9 - nod, CROWD.hz, 0.85, dt); } // a nod for whoever comes by
  else { if (d > 9) o.t = 0; if (q.does === 'phone' && turn < 0.6) { const p = hangAt(o, -0.05, 1.30, 0.36); lookTowards(m, p.x, p.y, p.z, 0.8, dt); } else if (q.eyes && !mine) lookTowards(m, q.eyes[0], 1.2, q.eyes[1], 0.8, dt); else lookTowards(m, pal.x, 1.74 * o.k, pal.z, 0.8, dt); }
}
function hangPhone(o) { // plain dark metal, as the game has it anyway: a material of its own would stop the picture when one walks up to the city hall
  if (!HANG.phone) { const g = new THREE.BoxGeometry(0.072, 0.146, 0.009); g.userData.shared = true; HANG.phone = [g, metalMat('#15181d', 0.35)]; }
  if (!o.phone || o.phone.parent !== o.m) { o.phone = new THREE.Mesh(...HANG.phone); o.m.add(o.phone); }
  o.m.updateMatrixWorld(true); o.m.userData.hands[0].getWorldPosition(hgP); const k = o.k / (o.m.scale.x || 1); o.phone.position.copy(o.m.worldToLocal(hgP)); o.phone.position.y += 0.055 * k; o.phone.position.z += 0.02 * k; o.phone.rotation.set(0.5, 0, 0); o.phone.scale.setScalar(k);
}
{ const other = viewCrowd; viewCrowd = function (dt) { other(dt); viewHangout(dt); }; }
