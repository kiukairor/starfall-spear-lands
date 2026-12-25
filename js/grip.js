// Hands on weapons. The animation library was made for swords and pistols, so after each pose this file
// closes the fingers round the handle and, for long weapons, moves the arms (two-bone inverse kinematics)
// so that the shaft really passes through the fists. Works on the realistic people (js/humans.js) only.

const gA = new THREE.Vector3(), gB = new THREE.Vector3(), gC = new THREE.Vector3(), gD = new THREE.Vector3(), gE = new THREE.Vector3(), gF = new THREE.Vector3(), gN = new THREE.Vector3();
const gX = new THREE.Vector3(), gY = new THREE.Vector3(), gZ = new THREE.Vector3(), gP = new THREE.Vector3(), gDir = new THREE.Vector3(), gTip = new THREE.Vector3();
const gq1 = new THREE.Quaternion(), gq2 = new THREE.Quaternion(), gq3 = new THREE.Quaternion(), gq4 = new THREE.Quaternion(), gqp = new THREE.Quaternion();
const gKeep = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], gm = new THREE.Matrix4();
const AXIS_Z = new THREE.Vector3(0, 0, 1), AXIS_Y = new THREE.Vector3(0, 1, 0);

// A closed fist, worked out once per body from its rest pose (palms down): local rotations of every finger bone.
function fistPose(b, s, fingers, across, palmN) {
  const out = [];
  const bend = (id, axis, a) => {
    const bone = b[id]; if (!bone) return;
    const pw = worldQuat(bone.parent);
    const ax = axis.clone().applyQuaternion(pw.clone().invert()).normalize();
    out.push({ id, ax, rest: bone.quaternion.clone(), q: new THREE.Quaternion().setFromAxisAngle(ax, a).multiply(bone.quaternion) });
  };
  const curl = new THREE.Vector3().crossVectors(fingers, palmN).normalize();
  ['index', 'middle', 'ring', 'pinky'].forEach((f, i) => { bend(f + s + 1, curl, 1.2 + i * 0.05); bend(f + s + 2, curl, 1.45); bend(f + s + 3, curl, 0.85); });
  if (b['thumb' + s + 1] && b['thumb' + s + 2]) {
    const t = worldPos(b['thumb' + s + 2]).sub(worldPos(b['thumb' + s + 1])).normalize();
    const over = palmN.clone().addScaledVector(fingers, 0.5);
    const ax = new THREE.Vector3().crossVectors(t, over).normalize();
    bend('thumb' + s + 1, ax, 0.55); bend('thumb' + s + 2, ax, 0.4); bend('thumb' + s + 3, ax, 0.5);
  }
  return out;
}

function gripBones(u, s) {
  const g = u.gripB || (u.gripB = {});
  if (g[s]) return g[s];
  const at = id => u.bones[u.base.ids.indexOf(id)];
  return (g[s] = { arm: at('arm' + s), fore: at('foreArm' + s), hand: at('hand' + s), socket: u.hands[s === 'R' ? 0 : 1], rest: u.base.sockets['grip' + s].handRest,
    fist: u.base.sockets['grip' + s].fist.map(f => ({ bone: at(f.id), q: f.q })).filter(f => f.bone) });
}

function closeFist(u, s, w = 1) { for (const f of gripBones(u, s).fist) f.bone.quaternion.slerp(f.q, w); }

// A fist round a bar of radius r (metres): the bar lies in the palm, each finger closes until all its three pieces lie on it, and the thumb comes round from the other side. A fist made for a
// spear goes right through a thick rubber grip, and what is left to see looks like an open hand lying on it. Worked out once for each body and thickness, in the space of the hand:
// { hollow: where the middle of the bar is, list: [{ bone, q }] }
const GRIP_FLESH = 0.0078; // half a finger, pressed
function fistRound(u, s, r) {
  const g = gripBones(u, s), G2 = g.round || (g.round = {}); if (G2[r]) return G2[r]; const at = id => u.bones[u.base.ids.indexOf(id)], F = {}, size = new THREE.Vector3().setFromMatrixScale(g.hand.matrixWorld).x || 1, R0 = (r + GRIP_FLESH) / size, S = g.socket, list = [];
  const D = new THREE.Vector3(0, 1, 0).applyQuaternion(S.quaternion), W = new THREE.Vector3(0, 0, 1).applyQuaternion(S.quaternion), U = new THREE.Vector3(1, 0, 0).applyQuaternion(S.quaternion); if (S.position.dot(U) > 0) U.negate(); // D: along the bar, away from the thumb. W: the way of the knuckles. U: out of the back of the hand
  const deep = -S.position.dot(U), C = S.position.clone().addScaledVector(U, deep - Math.min(deep, deep * 0.36 + r / size)); // the flesh of the palm, then the bar
  for (const f of u.base.sockets['grip' + s].fist) F[f.id] = f; const flat = v => { const w = v.clone().sub(C); return w.addScaledVector(D, -w.dot(D)); }, gap = (a, b) => { const p = flat(a), q = flat(b).sub(p), t = clamp(-p.dot(q) / (q.lengthSq() || 1), 0, 1); return p.addScaledVector(q, t).length(); };
  const pieces = f => [1, 2, 3].map(n => f + s + n).filter(id => F[id] && at(id)), long = (ids, j) => (ids[j + 1] ? at(ids[j + 1]).position.clone() : at(ids[j]).position.clone().multiplyScalar(0.8)), Q0 = () => new THREE.Quaternion();
  for (const f of ['index', 'middle', 'ring', 'pinky']) { const ids = pieces(f); if (!ids.length) continue; let P = at(ids[0]).position.clone(), Q = Q0();
    ids.forEach((id, j) => { let q = null, way = null; const l = long(ids, j); for (let a = j ? 0.1 : 0; a < [1.7, 1.9, 1.5][j]; a += 0.02) { q = Q0().setFromAxisAngle(F[id].ax, a).multiply(F[id].rest); if (!j) { way = l.clone().applyQuaternion(q).normalize(); q.premultiply(Q0().setFromUnitVectors(way, way.clone().addScaledVector(D, -0.9 * way.dot(D)).normalize())); } /* side by side, not spread */ const E = P.clone().add(l.clone().applyQuaternion(Q.clone().multiply(q))); if (gap(P.clone().lerp(E, j ? 0.45 : 0.2), E) <= R0) break; } list.push({ bone: at(id), q }); Q = Q.clone().multiply(q); P.add(l.applyQuaternion(Q)); }); }
  { const ids = pieces('thumb'), k = at('index' + s + 1), side = k ? k.position.clone().sub(C).dot(D) : -0.03 / size, w = 0.021 / size, spot = (a, b, d) => C.clone().addScaledVector(W, a * R0).addScaledVector(U, b * R0).addScaledVector(D, d), to = [spot(-1.25, 0.5, side - w * 0.7), spot(-0.6, -0.95, side - w), spot(0.7, -1.05, side - w)]; let P = ids.length ? at(ids[0]).position.clone() : null, Q = Q0();
    ids.forEach((id, j) => { const l = long(ids, j), q = Q.clone().multiply(F[id].rest); q.premultiply(Q0().setFromUnitVectors(l.clone().applyQuaternion(q).normalize(), to[j].clone().sub(P).normalize())); list.push({ bone: at(id), q: Q.clone().invert().multiply(q) }); Q = q; P.add(l.applyQuaternion(Q)); }); }
  return (G2[r] = { hollow: C, list });
}
function closeRound(u, s, r, w = 1) { for (const f of fistRound(u, s, r).list) f.bone.quaternion.slerp(f.q, w); }

function setWorldQuat(bone, q) { bone.parent.getWorldQuaternion(gqp).invert(); bone.quaternion.copy(gqp.multiply(q)); }

// Put a hand on a shaft: P is the point to hold and dir the way the thumb points (both in world space).
// Out of reach, the hand lets go gradually. Returns how firmly it holds (0..1).
// `knuckles` fixes where the knuckles point (a gun's barrel); otherwise they follow the forearm.
// `hollow` is the place in the hand that the shaft goes through, if it is not the one of a spear.
function holdShaft(u, s, P, dir, weight = 1, knuckles = null, hollow = null) {
  const g = gripBones(u, s);
  if (!g.arm || !g.fore || !g.hand) return 0;
  const S = g.arm.getWorldPosition(gA), E = g.fore.getWorldPosition(gB), H = g.hand.getWorldPosition(gC);
  const a = S.distanceTo(E), b = E.distanceTo(H);
  // The fist: thumb along the shaft, knuckles carrying on the line of the forearm.
  gY.copy(dir).normalize().negate();
  if (knuckles) gZ.copy(knuckles); else gZ.copy(P).sub(E);
  gZ.addScaledVector(gY, -gZ.dot(gY));
  if (gZ.lengthSq() < 1e-5) gZ.set(0, -1, 0).addScaledVector(gY, gY.y);
  gZ.normalize(); gX.crossVectors(gY, gZ);
  const Q = gq1.setFromRotationMatrix(gm.makeBasis(gX, gY, gZ)).multiply(gq2.copy(g.socket.quaternion).invert());
  const scale = gD.setFromMatrixScale(g.hand.matrixWorld).x;
  const T = gF.copy(P).sub(gE.copy(hollow || g.socket.position).multiplyScalar(scale).applyQuaternion(Q)); // where the wrist goes
  const n = gN.copy(T).sub(S), L = a + b;
  let d = n.length();
  weight *= clamp((L * 1.22 - d) / (L * 0.2), 0, 1);
  if (weight <= 0.01) return 0;
  gKeep[0].copy(g.arm.quaternion); gKeep[1].copy(g.fore.quaternion); gKeep[2].copy(g.hand.quaternion);
  n.divideScalar(d || 1); d = clamp(d, Math.abs(a - b) * 1.05, L * 0.995);
  // The elbow keeps the side the animation gave it, and hangs a little.
  const x = (a * a + d * d - b * b) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  gD.copy(E).sub(S); gD.y -= a * 0.5; gD.addScaledVector(n, -gD.dot(n)).normalize();
  gD.multiplyScalar(h).addScaledVector(n, x); // shoulder to new elbow
  gE.copy(E).sub(S).normalize();
  gq2.setFromUnitVectors(gE, gX.copy(gD).normalize()).multiply(g.arm.getWorldQuaternion(gq3));
  setWorldQuat(g.arm, gq2);
  g.arm.updateMatrixWorld(true);
  g.fore.getWorldPosition(E); g.hand.getWorldPosition(H);
  gE.copy(H).sub(E).normalize();
  gX.copy(S).addScaledVector(n, d).sub(E).normalize();
  gq2.setFromUnitVectors(gE, gX).multiply(g.fore.getWorldQuaternion(gq3));
  // Turn the forearm with the wrist, like real bones do, so the skin does not wring.
  gq4.copy(Q).multiply(gq3.copy(g.rest).invert()).multiply(gq3.copy(gq2).invert());
  const tw = gq4.x * gX.x + gq4.y * gX.y + gq4.z * gX.z;
  gq4.set(gX.x * tw, gX.y * tw, gX.z * tw, gq4.w).normalize();
  if (gq4.w < 0) gq4.set(-gq4.x, -gq4.y, -gq4.z, -gq4.w);
  gq3.identity().slerp(gq4, 0.6);
  setWorldQuat(g.fore, gq3.multiply(gq2));
  setWorldQuat(g.hand, Q);
  if (weight < 0.999) {
    gq3.copy(g.arm.quaternion); g.arm.quaternion.copy(gKeep[0]).slerp(gq3, weight);
    gq3.copy(g.fore.quaternion); g.fore.quaternion.copy(gKeep[1]).slerp(gq3, weight);
    gq3.copy(g.hand.quaternion); g.hand.quaternion.copy(gKeep[2]).slerp(gq3, weight);
  }
  closeFist(u, s, weight);
  g.arm.updateMatrixWorld(true);
  return weight;
}

// Both hands on something that is steered, at ten to two, whatever the body. `wheel` is the part that turns; `grips` are the
// places to hold, right hand first, in the space of that part: [point, way the thumb points]. Call it after the pose.
function holdWheel(model, wheel, grips, thick = 0) { // thick: the radius of the rim or the bar, for fingers that lie round it
  const u = model.userData; if (u.kind !== 'human' || !wheel) return 0;
  model.updateWorldMatrix(true, true); wheel.updateWorldMatrix(true, false); let k = 1, short = 0;
  ['R', 'L'].forEach((s, i) => { const g = gripBones(u, s), a = g.arm.getWorldPosition(gA), e = g.fore.getWorldPosition(gB), h = g.hand.getWorldPosition(gE), arm = a.distanceTo(e) + e.distanceTo(h); short = Math.max(short, a.distanceTo(gP.copy(grips[i][0]).applyMatrix4(wheel.matrixWorld)) / arm - 0.98); });
  if (short > 0) leanChest(model, Math.min(0.24, short * 1.6)); // broad shoulders are further from the far side of the wheel: lean towards it
  ['R', 'L'].forEach((s, i) => { gP.copy(grips[i][0]).applyMatrix4(wheel.matrixWorld); gDir.copy(grips[i][1]).transformDirection(wheel.matrixWorld); const q = holdShaft(u, s, gP, gDir, 1, null, thick ? fistRound(u, s, thick).hollow : null); if (thick && q > 0) closeRound(u, s, thick, q); k = Math.min(k, q); });
  return k; // 1: both hands reach it
}

// Lean the chest forward (the head keeps looking ahead).
function leanChest(model, a) {
  const u = model.userData, side = gN.set(1, 0, 0).transformDirection(model.matrixWorld);
  for (const [id, k] of [['spine1', 0.5], ['spine2', 0.5], ['neck', -0.9]]) { const b = u.bones[u.base.ids.indexOf(id)]; if (!b) continue; b.getWorldQuaternion(gq1); setWorldQuat(b, gq2.setFromAxisAngle(side, a * k).multiply(gq1)); }
  model.updateMatrixWorld(true);
}

// Turn the chest left or right (the head keeps looking ahead).
function twistChest(u, a) {
  const at = id => u.bones[u.base.ids.indexOf(id)];
  for (const [id, k] of [['spine1', 0.5], ['spine2', 0.5], ['neck', -0.8]]) {
    const b = at(id); if (!b) continue;
    b.getWorldQuaternion(gq1);
    setWorldQuat(b, gq2.setFromAxisAngle(AXIS_Y, a * k).multiply(gq1));
  }
}

// Spears, three ways to hold one, blended by `mix`:
// ready (both hands, tip forward, thrusts with ext), ease (upright, butt on the ground), carry (one hand, level, arm swinging).
function holdSpear(model, weapon, w, ext, mix) {
  if (firstPerson()) ext = 0; // the whole body moves instead: see dressFirstPerson
  const u = model.userData, g = spearGeometry(w, ext), len = g.length / PX + 0.15;
  if (mix.ready > 0.01) twistChest(u, (-0.4 + ext * 1.0) * mix.ready);
  model.updateMatrixWorld(true);
  const sy = model.worldToLocal(gripBones(u, 'R').arm.getWorldPosition(gA)).y;
  gP.set(0, 0, 0); gDir.set(0, 0, 0);
  let s = 0;
  const add = (k, px, py, pz, dx, dy, dz, sl) => { if (k <= 0) return; const l = Math.hypot(dx, dy, dz); gP.x += px * k; gP.y += py * k; gP.z += pz * k; gDir.x += dx / l * k; gDir.y += dy / l * k; gDir.z += dz / l * k; s += sl * k; };
  const rx = -0.24, ry = sy - 0.4 + ext * 0.12, rz = -0.22 + ext * 0.72, tx = -0.12, ty = sy - 0.16, tz = g.tip / PX;
  add(mix.ready, rx, ry, rz, tx - rx, ty - ry, tz - rz, Math.hypot(tx - rx, ty - ry, tz - rz));
  add(mix.ease, -0.36, sy - 0.3, 0.2, -0.03, 1, 0.03, len + 0.03 - (sy - 0.3));
  if (mix.carry > 0) {
    const h = model.worldToLocal(u.hands[0].getWorldPosition(gB));
    add(mix.carry, Math.min(h.x - 0.03, viewAge(G.player.dashAt ?? -9) < 0.42 ? -0.42 : -0.24), Math.max(h.y, 0.2), h.z, 0.03, 0.14, 1, len * 0.52);
  }
  gDir.normalize();
  weapon.position.copy(gP).addScaledVector(gDir, s);
  weapon.quaternion.setFromUnitVectors(AXIS_Z, gDir);
  gTip.copy(gP).addScaledVector(gDir, 0.52 - ext * 0.32);
  const P = model.localToWorld(gP), T = model.localToWorld(gTip), D = gDir.transformDirection(model.matrixWorld);
  holdShaft(u, 'R', P, D);
  if (mix.ready > 0.05) holdShaft(u, 'L', T, D, mix.ready);
}

// Which way the hero holds a spear right now.
const SPEAR_MIX = { ready: 0, ease: 1, carry: 0 };
function spearMix(p, speed, dt) {
  const busy = firstPerson() || G.player.atkT >= 0 || !(LIVE.now > 0.6) && (G.combatT > 0 || viewAge(p.comboAt ?? -9) < 1.5); // while somebody speaks the spear comes down, but not in the middle of a blow, which goes on after the talk
  const want = G.title ? 'ease' : p.depth >= SWIM_DEPTH || (!firstPerson() && viewAge(p.dashAt ?? -9) < 0.42) ? 'carry' : busy ? 'ready' : speed < 0.3 ? 'ease' : 'carry';
  const rate = Math.min(1, dt * (p.atkT >= 0 ? 32 : 9));
  let sum = 0;
  for (const k in SPEAR_MIX) { SPEAR_MIX[k] += ((k === want ? 1 : 0) - SPEAR_MIX[k]) * rate; sum += SPEAR_MIX[k]; }
  for (const k in SPEAR_MIX) SPEAR_MIX[k] /= sum;
  return SPEAR_MIX;
}

// A gun: barrel level and straight ahead, right hand on the handle, left hand under the barrel or round the right one.
const gFwd = new THREE.Vector3(), gUp = new THREE.Vector3();
function holdGun(model, long, fore, recoil, low) { // low: held across the body, muzzle down
  const u = model.userData, sc = u.scale || 1;
  model.updateMatrixWorld(true);
  const sy = model.worldToLocal(gripBones(u, 'R').arm.getWorldPosition(gA)).y;
  gFwd.set(0, recoil * 0.12, 1).transformDirection(model.matrixWorld);
  gUp.set(0, 1, -recoil * 0.12).transformDirection(model.matrixWorld);
  gP.set((long ? -0.13 : -0.06) * sc, sy - 0.1 * sc, ((long ? 0.27 : 0.46) - recoil * 0.07) * sc);
  if (low) { gFwd.set(0.5, -0.5, 0.7).normalize(); gUp.set(0, 1, 0).addScaledVector(gFwd, -gFwd.y).normalize(); gFwd.transformDirection(model.matrixWorld); gUp.transformDirection(model.matrixWorld); gP.set(-0.2 * sc, sy - 0.46 * sc, 0.22 * sc); }
  model.localToWorld(gP);
  gTip.copy(gP);
  holdShaft(u, 'R', gP, gUp, 1, gFwd);
  if (fore) { gTip.addScaledVector(gFwd, fore * sc).addScaledVector(gUp, 0.045 * sc); holdShaft(u, 'L', gTip, gFwd); }
  else { gTip.addScaledVector(gUp, -0.035 * sc).addScaledVector(gFwd, 0.015 * sc); holdShaft(u, 'L', gTip, gUp); }
}

// Everything that is not a spear hangs in the right hand's socket. Heavy weapons rest across the body in both hands;
// during a swing the left hand stays on the handle for as long as it can reach.
const TWO_HANDS = { axe: 0.3, hammer: 0.34 }; // where the left hand goes along the handle
let heavyEase = 1;
function holdWeapon(model, weapon, w, p, dt) {
  const u = model.userData;
  closeFist(u, 'R');
  const eyes = firstPerson() && !isRanged(w) && p.depth < SWIM_DEPTH;
  if (w.cls === 'daggers') { closeFist(u, 'L'); return; }
  if (p.depth >= SWIM_DEPTH || (viewAge(p.dashAt ?? -9) < 0.42 && !eyes)) return;
  if (isRanged(w)) {
    if (w.kind === 'bow') return;
    const fore = weapon.userData.fore || 0;
    holdGun(model, fore > 0.3, fore, p.recoil || 0);
    return;
  }
  const along = TWO_HANDS[w.cls];
  if (!along) return;
  heavyEase += ((p.atkT >= 0 ? 0 : 1) - heavyEase) * Math.min(1, dt * (p.atkT >= 0 ? 30 : 8));
  model.updateMatrixWorld(true);
  if (heavyEase > 0.02 && !eyes) {
    const sy = model.worldToLocal(gripBones(u, 'R').arm.getWorldPosition(gA)).y;
    gP.set(-0.2, sy - 0.44, 0.2); gDir.set(0.5, 0.75, 0.32);
    model.localToWorld(gP); gDir.transformDirection(model.matrixWorld);
    holdShaft(u, 'R', gP, gDir, heavyEase);
    model.updateMatrixWorld(true);
  }
  gP.set(0, -along, 0).applyMatrix4(weapon.matrixWorld);
  gDir.set(0, -1, 0).transformDirection(weapon.matrixWorld);
  holdShaft(u, 'L', gP, gDir);
}

// Townsfolk and enemies: fists closed on what they carry; staffs and spears held at an angle that suits their length.
function holdEnemyWeapon(model, busy) {
  const u = model.userData;
  if (!u.held || !u.held.visible) return;
  closeFist(u, 'R');
  if (u.gunHeld) { holdGun(model, true, 0.28, busy ? 0.6 : 0, u.low && !busy); return; }
  if (!u.longHeld || busy) return;
  model.updateMatrixWorld(true);
  const h = model.worldToLocal(u.hands[0].getWorldPosition(gB)), sc = u.scale || 1;
  gP.set(Math.min(h.x, -0.3 * sc), Math.max(h.y, 1.0 * sc), Math.max(h.z, 0.16 * sc));
  gDir.set(0, 1, u.longHeld === 'staff' ? 0.12 : 0.5);
  model.localToWorld(gP); gDir.transformDirection(model.matrixWorld);
  holdShaft(u, 'R', gP, gDir);
}
