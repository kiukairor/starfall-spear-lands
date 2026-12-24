// buggy.js : the sail buggy from buggy.glb with the same shape and userData as makeSailBuggy() in js/rides.js.
// Needs kesh.js (keshLoad, keshPart) and, from the game, sailCloth, kartWheel, mesh, geo, mat, clamp.
//   parseGlb('buggy').then(keshLoad)   once; after that keshBuggy(own)
function keshBuggy(own = true) {
  const g = new THREE.Group(), P = n => keshPart('SailBuggy_' + n, 'SailBuggy_low_' + n, 14), basket = P('basket'), rig = P('rig'), F = P('wheelF'), wheels = [F, P('wheelBR'), P('wheelBL')], pots = [];
  basket.userData.keep = true; g.add(P('hull'), basket, rig, ...wheels); const col = kartWheel('#c08a48'); g.add(col);
  for (let i = 0; i < 3; i++) { const o = mesh(geo('pot', () => new THREE.LatheGeometry([[0, 0], [0.09, 0.01], [0.14, 0.09], [0.13, 0.18], [0.07, 0.24], [0.085, 0.28]].map(q => new THREE.Vector2(...q)), 12)), mat('#b4683c', { rough: 0.9 }), 0.36 - i * 0.36, 0.6, -0.92, g); o.userData.pot = i; pots.push(o); }
  const cloth = sailCloth(1.8, 2.35, own); cloth.position.set(0, 1.05, -0.03); rig.add(cloth); rig.rotation.y = 0.85;
  let t = 0, full = 0.8, tk = 1; /* userData.tack = -1: the sail goes over to the left */ g.userData = { wheels, front: [F], steer: col.userData.turn, seat: { y: 0.06, z: -0.02 }, hull: true, basket, rig, cloth, move(k, dt) { t += dt * (0.7 + 0.5 * Math.min(2, Math.abs(k.speed) / 400)); const side = k.st * 0.4 + (k.slide || 0) * 0.25; full += ((k.boostT > 0 ? 1.5 : 0.75 + 0.25 * clamp(k.speed / 360, -1, 1)) - full) * Math.min(1, dt * (k.boostT > 0 ? 16 : 3)); tk += clamp((g.userData.tack || 1) - tk, -dt * 2.2, dt * 2.2); cloth.scale.x = Math.abs(tk) < 0.12 ? (tk < 0 ? -0.12 : 0.12) : tk; rig.rotation.y += (0.85 * tk - side - rig.rotation.y) * Math.min(1, dt * 4); cloth.userData.blow(t, full, k.boostT > 0 ? 1.8 : 1); pots.forEach((o, i) => { o.visible = i < (k.stones ? k.stones.length : 3); }); } };
  return g;
}
