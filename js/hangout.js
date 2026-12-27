// EARTH, people who are out in this rain because they like it: in tracksuits, hoodies and quilted jackets, two by two, at the wall of the station and before the city hall. (Those who wait at the football court: js/stranded.js.)
// They wear what the hero can wear (js/street.js) and have a place of their own in the crowd (crowdPut), so everybody walks round them. Near by they have a body, from afar they are one of the many.
//   does: warm (rubs the hands before the mouth) · pocket (both hands in the pocket of the hoodie) · zip (in the pockets of the jacket, up to the wrist: a sleeve that ends beside the pocket looks as if there were no hand) · phone; `to` is the one who stands beside, `eyes` what there is to look at
// And a few of those who walk by wear the same things (HANG_WALK): they are walkers of the crowd like all others, only with a body of their own when one comes near.
const HANG = { world: null, list: [], walk: [], buildT: 0, phone: null }, HANG_NEAR = 42;
const HANG_PEOPLE = [
  { x: 546.4, z: 374.9, a: 0.45, does: 'zip', to: 1, look: { figure: 'man', face: 'd', body: 'slim', skin: '#9b6a49', hair: 'curly', hairColor: '#17130f', suit: 'track', outfit: '#4b5461', pants: '#bfb7a6', headgear: 'capback', shoes: 'sneakers', shoeColor: '#6d3a33' } },
  { x: 547.6, z: 375.2, a: -0.55, does: 'pocket', to: 0, look: { temper: 'warm', figure: 'woman', face: 'b', skin: '#cfa083', hair: 'ponytail', hairColor: '#6d3d26', suit: 'hoodie', outfit: '#6b5540', pants: '#343d4c', headgear: 'none', shoes: 'sneakers', shoeColor: '#4b6672' } },
  { x: 490.2, z: 540.2, a: 0.35, does: 'phone', to: 3, when: () => !earthProg().done.e_plates, look: { figure: 'woman', face: 'e', body: 'strong', skin: '#c5936f', hair: 'bun', hairColor: '#5f5a55', suit: 'track', outfit: '#514a58', pants: '#41372c', headgear: 'none', shoes: 'sneakers', shoeColor: '#716682' } },
  { x: 491.5, z: 540.4, a: -0.5, does: 'zip', to: 2, when: () => !earthProg().done.e_plates, look: { temper: 'warm', figure: 'man', face: 'a', body: 'strong', skin: '#40281a', hair: 'crop', hairColor: '#17130f', beard: 'short', suit: 'puffer', outfit: '#343d4c', pants: '#4a4a48', headgear: 'beanie', shoes: 'sneakers', shoeColor: '#5c6449' } },
];
const HANG_WALK = [
  { figure: 'woman', face: 'd', skin: '#9b6a49', hair: 'curly', hairColor: '#17130f', suit: 'track', outfit: '#4d3037', pants: '#35353a', headgear: 'cap', shoes: 'sneakers', shoeColor: '#b9b4a6' },
  { figure: 'man', face: 'c', skin: '#c5936f', hair: 'short', hairColor: '#4a2f1c', suit: 'hoodie', outfit: '#4c4f55', pants: '#41372c', headgear: 'beanie', shoes: 'sneakers', shoeColor: '#4b6672' },
  { figure: 'man', face: 'f', body: 'strong', skin: '#6c452e', hair: 'crop', hairColor: '#17130f', suit: 'track', outfit: '#3a4540', pants: '#35353a', headgear: 'none', shoes: 'sneakers', shoeColor: '#5c6449' },
];
const hgP = new THREE.Vector3(), hgE = new THREE.Vector3(), hgL = [new THREE.Vector3(), new THREE.Vector3()], hgV = Array.from({ length: 5 }, () => new THREE.Vector3()), hgM = new THREE.Matrix4(), hgN = new THREE.Matrix4(), hgQ = new THREE.Quaternion();
function hangWarm() { streetFit(); for (const t of [STREET.pic, STREET.nor]) if (t && R.renderer.initTexture) R.renderer.initTexture(t); } // the big pictures of the clothes go to the graphics card while one lands, not when one walks round a corner
function hangFree(o) { if (!o.m) return; o.m.removeFromParent(); freeMade(o.m); o.m = null; o.shut = false; if (o.w) o.w.noCoat = false; }
// The mast beside the football court has four painted lamps; as long as it is night they really shine: on the wet felt, on the wire and on those who wait there. One more entry in the town's list of lamps: no draw call, no program, no more lamps at a time than before.
const HANG_MAST = [2.7, 32], hgC = new THREE.Color('#ffe2b8'); // for bodies: how strong, how far
const HANG_COURT = [2, 8.7, -7.2, 27, [15, 12.6, 9.4]]; // along the court, over its floor, across it; how far; colour
function hangCourt(on) { if (on === HANG.court || !EL.extra) return; HANG.court = on; if (!on) { earthLight('court', null); return; } const [u, h, v, reach, col] = HANG_COURT, [x, z] = cageFrom(u, v); earthLight('court', x, earthHigh(CAGE.x, CAGE.z) + h, z, reach, col); }
// Bodies do not read that list, only the real lights of the scene. So under the mast the one light that otherwise walks with the hero hangs at the four lamps (as it does for the herd, js/earthjobview.js); js/kiln.js and js/lantern.js set it back by themselves.
{ const other = viewEntryLight; viewEntryLight = function () {
  other(); if (!HANG.court || HANG.world !== R.world || G.planet.id !== 'earth' || EJ.herd) return; /* with the cows the lamp is in the hand */ const L = R.lantern, k = 1 - smoothK(Math.hypot(CAGE.x - G.player.x / PX, CAGE.z - G.player.y / PX), 12.5, 18); if (k < 0.01) return; const [x, z] = cageFrom(HANG_COURT[0], HANG_COURT[2]);
  hgP.set(x, earthHigh(CAGE.x, CAGE.z) + HANG_COURT[1], z); L.position.lerp(hgP, k); L.intensity = mix(L.intensity, HANG_MAST[0], k); L.distance = mix(L.distance, HANG_MAST[1], k); L.color.lerp(hgC, k);
}; }
function viewHangout(dt) {
  if (HANG.world !== R.world) { HANG.world = R.world; HANG.list = HANG_PEOPLE.map(q => ({ q, w: null, m: null, t: 0 })); HANG.walk = HANG_WALK.map(q => ({ q, w: null, m: null })); HANG.buildT = 1; HANG.court = false; if (G.planet.id === 'earth') hangWarm(); } // the old world took its bodies along
  const fin = G.planet.id === 'earth' ? earthProg().fin | 0 : 0, on = G.planet.id === 'earth' && dawnK() < 0.5 && !(fin > 0 && fin < 5); HANG.buildT -= dt; // in the last hour they have gone in
  hangCourt(G.planet.id === 'earth' && dawnK() < 0.5 && Math.hypot(CAGE.x - CROWD.hx, CAGE.z - CROWD.hz) < 110);
  for (const o of HANG.list) {
    const q = o.q, d = Math.hypot(q.x - CROWD.hx, q.z - CROWD.hz), here = on && (!q.when || q.when()); if (o.w && (o.w.gone || o.w.off)) o.w = null;
    if (o.w && (d > 135 || !here)) { const w = o.w; hangFree(o); o.w = null; crowdDrop(k => k === w); } else if (!o.w && here && d < 100) o.w = crowdPut({ x: q.x, z: q.z, a: q.a, keepA: true, ownModel: true, coatHex: q.look.outfit, tall: 1, um: -1 });
    if (!o.w) continue; if (o.m && d > HANG_NEAR + 14) hangFree(o);
    if (!o.m && d < HANG_NEAR + 8 && HANG.buildT <= 0 && HUMANS.ready && STREET.pic && folkAhead(heroLook(hangAv(q.look)))) { hangBody(o, q.look); }
    const show = !!o.m && d < HANG_NEAR; o.w.noCoat = show; if (o.m) o.m.visible = show; if (show) hangPose(o, d, dt);
  }
  const most = GFX.quality === 'high' ? 3 : GFX.quality === 'mid' ? 2 : 0; HANG.walk.forEach((o, i) => { // on the weaker levels the four are enough
    let w = o.w; if (w && (w.gone || w.off || w.mode === 'with' || !CROWD.list.includes(w))) { hangFree(o); w.ownModel = false; w = o.w = null; } if (!on || i >= most) { if (w) { hangFree(o); w.ownModel = false; o.w = null; } return; }
    if (!w && (HANG.pickT = (HANG.pickT || 0) - dt) < 0) { HANG.pickT = 0.5; w = o.w = CROWD.list.find(k => k.mode === 'walk' && !k.keep && !k.body && !k.ownModel && !k.mate && k.hd > 45 && k.hd < 110 && k.woman === (o.q.figure === 'woman')) || null; if (w) Object.assign(w, { ownModel: true, coatHex: o.q.outfit }); }
    if (!w) return; const d = w.hd ?? 99; if (o.m && d > HANG_NEAR + 14) hangFree(o); if (!o.m && d < HANG_NEAR + 8 && HANG.buildT <= 0 && HUMANS.ready && STREET.pic && folkAhead(heroLook(hangAv(o.q)))) { hangBody(o, o.q); }
    const show = !!o.m && d < HANG_NEAR; w.noCoat = show; if (o.m) o.m.visible = show; if (show) { o.model = o.m; drawBody(o, w, dt); }
  });
}
const hangAv = look => Object.assign(defaultAvatar(), { mark: false }, look);
function hangBody(o, look) { HANG.buildT = 0.4; o.m = makeHeroModel(hangAv(look)); o.m.visible = false; R.world.add(o.m); const s = folkMeshOf(o.m), l = s && LODS.find(q => q.m === s); if (l) l.at = 5; } // the fine body only for whoever really stands before them
// A point beside, over and before the body: l to its left, y up (for somebody of 1.83 m), f forward.
function hangAt(o, l, y, f) { const s = Math.sin(o.w.a), c = Math.cos(o.w.a), k = o.k; return hgP.set(o.w.x + (l * c + f * s) * k, y * k, o.w.z + (f * c - l * s) * k); }
function hangPose(o, d, dt) {
  const q = o.q, w = o.w, m = o.m, u = m.userData, t = G.time + q.x, s = Math.sin(w.a), c = Math.cos(w.a), pal = HANG_PEOPLE[q.to], turn = Math.sin(G.time * 0.31 + Math.min(q.x, pal.x)), mine = (q.to & 1 ? 1 : -1) * turn > 0.25, hail = d < 5; // first one tells something, then the other
  m.position.set(w.x, 0, w.z); m.rotation.y = w.a; if (d > 24 && (CROWD.tick + w.id) % 2) return; const talks = mine && q.does !== 'phone'; animatePerson(m, 0, t, { speed: 0, idle: talks ? 'Idle_Talking_Loop' : 'Idle_Loop' }); if (!u.base || !u.elbows) return;
  o.k = (u.scale || 1) * u.base.size.height / 1.83; o.free = damp(o.free ?? 0, talks && q.does === 'warm' ? 1 : 0, 4, dt); m.updateMatrixWorld(true); const hold = 0.97 * (1 - o.free), arm = (i, l, y, f) => { if (hold > 0.02) bentArm(m, i, hangAt(o, l, y, f), i ? c : -c, i ? -s : s, hold); };
  if (q.does === 'pocket' || q.does === 'zip') hangPocket(o);
  else if (q.does === 'warm') { const r = Math.sin(t * 9) * 0.012 * (Math.sin(t * 0.9) > 0 ? 1 : 0); arm(0, -0.035, 1.35 + r, 0.24); arm(1, 0.035, 1.35 - r, 0.24); } else if (q.does === 'phone') { arm(0, -0.06, 1.27, 0.33); arm(1, 0.17, 0.92, 0.10); hangPhone(o); }
  if (d > 24) return; if (hail) { o.t += dt; const nod = o.t < 1.4 ? Math.sin(Math.min(1, o.t / 1.4) * Math.PI) * 0.45 : 0; lookTowards(m, CROWD.hx, 1.9 - nod, CROWD.hz, 0.85, dt); } // a nod for whoever comes by
  else { if (d > 9) o.t = 0; if (q.does === 'phone' && turn < 0.6) { const p = hangAt(o, -0.05, 1.30, 0.36); lookTowards(m, p.x, p.y, p.z, 0.8, dt); } else if (q.eyes && !mine) lookTowards(m, q.eyes[0], 1.2, q.eyes[1], 0.8, dt); else lookTowards(m, pal.x, 1.74 * o.k, pal.z, 0.8, dt); }
}
// Hands in the pockets at the front of a jacket: the elbow comes a hand's width forward (or the arm goes into the side of the body and looks as if the hands were behind the back), four fingers go into the cloth, the thumb stays outside.
// Everything is counted from the hips, for whoever rests on one leg stands a little turned. Wrist: beside, over the ground, before the hips; where the fingers point to; where the thumb points to; how far the elbow is to the side and forward.
const HANG_POCKET = { track: [0.17, 1.06, 0.08, -0.7, -0.6, -0.2, -0.2, 0.5, 0.8, 0.10, 0.13], hoodie: [0.15, 1.05, 0.13, -0.6, -0.6, -0.5, -0.2, 0.5, 0.8, 0.10, 0.13], puffer: [0.175, 1.05, 0.14, -0.6, -0.6, -0.5, -0.2, 0.5, 0.8, 0.10, 0.13] };
const HANG_THUMB = [0, 1], HANG_THUMB2 = [1, 0.1]; // the thumb first goes away from the cloth, then over the edge of the pocket: along the fingers, away from them
function hangBasis(M, a, b) { return M.makeBasis(a, b, hgE.crossVectors(a, b)); }
function hangPocket(o) {
  const u = o.m.userData, p = HANG_POCKET[o.q.look.suit]; if (!o.legs) { let b = u.elbows[0].parent; while (b.name !== 'Hips' && b.parent) b = b.parent; o.legs = [/^RightUpLeg/, /^LeftUpLeg/].map(n => b.children.find(q => n.test(q.name))); if (!o.legs[0] || !o.legs[1]) o.legs = 0; } if (!o.legs) return;
  const [A, B] = o.legs.map((b, i) => b.getWorldPosition(hgL[i])), n = Math.hypot(B.x - A.x, B.z - A.z) || 1, lx = (B.x - A.x) / n, lz = (B.z - A.z) / n, X = (A.x + B.x) / 2, Z = (A.z + B.z) / 2, turn = (v, l, y, f) => v.set(l * lx - f * lz, y, l * lz + f * lx);
  for (const i of [0, 1]) { const e = i ? 1 : -1, fore = u.elbows[i].parent, up = fore.parent, hand = u.hands[i].parent, thumb = hand.children.find(b => /Thumb1/.test(b.name)), mid = hand.children.find(b => /Middle1/.test(b.name));
    up.getWorldPosition(hgP); swingBone(up, fore, hgP.add(turn(hgE, e * p[9], -0.3, p[10])), 0.97); turn(hgP, e * p[0] * o.k, p[1] * o.k, p[2] * o.k); hgP.x += X; hgP.z += Z; swingBone(fore, hand, hgP, 0.97); if (!thumb || !mid) continue;
    // the hand is turned so that its fingers and its thumb point where they should
    const a = hgV[0].copy(mid.position).normalize(), b = hgV[1].copy(thumb.children[0] && thumb.children[0].isBone ? hgV[4].copy(thumb.children[0].position).applyQuaternion(thumb.quaternion).add(thumb.position) : thumb.position); b.addScaledVector(a, -b.dot(a)).normalize(); hangBasis(hgM, a, b);
    const c = turn(hgV[2], e * p[3], p[4], p[5]).normalize(), d = turn(hgV[3], e * p[6], p[7], p[8]); d.addScaledVector(c, -d.dot(c)).normalize(); hangBasis(hgN, c, d); hand.parent.updateWorldMatrix(true, false); hand.quaternion.setFromRotationMatrix(hgN.multiply(hgM.transpose())).premultiply(hand.parent.getWorldQuaternion(hgQ).invert()); hand.updateMatrixWorld(true);
    for (let q = thumb, w = HANG_THUMB; q.children[0] && q.children[0].isBone; q = q.children[0], w = HANG_THUMB2) swingBone(q, q.children[0], q.getWorldPosition(hgP).addScaledVector(c, w[0]).addScaledVector(d, w[1]), 1); }
}
function hangPhoneParts() { const g = new THREE.BoxGeometry(0.072, 0.146, 0.009); g.userData.shared = true; HANG.phone = [g, metalMat('#15181d', 0.35)]; }
function hangPhone(o) { // plain dark metal, as the game has it anyway: a material of its own would stop the picture when one walks up to the city hall
  if (!HANG.phone) hangPhoneParts();
  if (!o.phone || o.phone.parent !== o.m) { o.phone = new THREE.Mesh(...HANG.phone); o.m.add(o.phone); }
  o.m.updateMatrixWorld(true); o.m.userData.hands[0].getWorldPosition(hgP); const k = o.k / (o.m.scale.x || 1); o.phone.position.copy(o.m.worldToLocal(hgP)); o.phone.position.y += 0.055 * k; o.phone.position.z += 0.02 * k; o.phone.rotation.set(0.5, 0, 0); o.phone.scale.setScalar(k);
}
// One telephone lies under the pavement while the town is made ready behind the cover, so that its surface has its program before anybody drives past somebody who holds one; the first open picture that would draw it puts it away.
function hangWarmPhone() { if (HANG.warm === R.world || !(READY.on && !READY.open)) return; HANG.warm = R.world; if (!HANG.phone) hangPhoneParts(); const o = new THREE.Mesh(...HANG.phone); o.position.set(G.player.x / PX, earthY(G.player.x / PX, G.player.y / PX) - 2, G.player.y / PX); o.onAfterRender = () => { if (READY.open) o.visible = false; }; R.world.add(o); }
// And one of the people in old coats: they have a program of their own, which was made when the first of them came near, at the wheel for instance. After a landing with the film js/earthwake.js has done it.
function hangWarmCoat() {
  if (!(READY.on && !READY.open) || EWAKE.film || !WALKERS.gl || !HUMANS.ready || !crowdSize()[1]) return; const L = CV2.bodies.filter(b => b.model.userData.passer), b = L.find(b => !b.w) || L[0]; if (!b) { CV2.buildT = -1; return; }
  if (!b.w) b.model.position.set(G.player.x / PX, earthY(G.player.x / PX, G.player.y / PX) - 3, G.player.y / PX); b.model.visible = true; // viewCrowd hides it again in the first picture after the cover
}
{ const other = viewCrowd; viewCrowd = function (dt) { other(dt); viewHangout(dt); if (G.planet.id === 'earth') { hangWarmPhone(); hangWarmCoat(); } }; }
