// EARTH, the way home with Odile's bus: it is lit, and it is the only thing in this town that is on time. Behind it windows wake up, and halfway
// three people stand at the kerb and one of them raises a hand. Whoever stops takes them along; whoever does not is told so. Nothing depends on it.
// js/jobs-wheels.js calls busRide(v, dt) in every frame of the way home; busRideEnd() clears up when the job is over or dropped.
const RIDE = { v: null, men: [], at: null, t: 0, wake: 0, lit: 0, state: '' };
function busRideEnd() { if (RIDE.men.length) { const M = RIDE.men; crowdDrop(w => M.includes(w)); } Object.assign(RIDE, { v: null, men: [], at: null, t: 0, wake: 0, lit: 0, state: '' }); }
// A place at the kerb beside the way: dry enough to wait, near enough to be seen, and not where the bus drives.
function busKerb(P, i) {
  for (const d of [0, 4, -4, 8, -8, 12, -12, 17, -17, 22, -22]) { const k = i + d; if (k < 6 || k > P.length - 32) continue; const h = Math.atan2(P[k + 2][1] - P[k - 2][1], P[k + 2][0] - P[k - 2][0]); if (Math.abs(angleOff(Math.atan2(P[k - 2][1] - P[k - 6][1], P[k - 2][0] - P[k - 6][0]), h)) > 0.2) continue; // not in a bend
    for (const s of [1, -1]) for (let o = 3; o < 7.5; o += 0.5) { const x = P[k][0] - Math.sin(h) * o * s, z = P[k][1] + Math.cos(h) * o * s, l = landD(x, z); if (l > -0.55) break; if (l > -1.7 && [1.1, -1.1].every(e => landD(x + Math.cos(h) * e, z + Math.sin(h) * e) < -0.5)) return { x, z, h, s, i: k, a: Math.atan2(Math.sin(h) * s, -Math.cos(h) * s) }; } }
  return null;
}
function busRide(v, dt) {
  const k = v && v.k, J = JW.guide; if (!k) return; if (RIDE.v !== k) { busRideEnd(); RIDE.v = k; } RIDE.t += dt; const x = v.x, z = v.z, sp = Math.abs(k.speed) / PX, R0 = RIDE;
  if ((R0.wake -= dt) < 0 && sp > 1.5 && R0.lit < 14) { R0.wake = 0.7; const L = earthProg().lit; let b0 = null, bd = 22; for (const b of EC.blocks || []) if (!L[b.id]) for (const p of b.pts) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b0 = b; } } if (b0) { L[b0.id] = 1; R0.lit++; earthMoodFill(); } }
  if (!R0.at && !R0.state && R0.t > 2 && J && J.P.length - J.i > 90) { R0.at = busKerb(J.P, J.i + Math.floor((J.P.length - J.i) * 0.5)); R0.state = R0.at ? 'far' : 'none'; }
  const q = R0.at; if (!q) return; const d = Math.hypot(q.x - x, q.z - z);
  if (R0.state === 'far' && d < 110 && !(k.off > 0)) { R0.state = 'wait'; for (const [e, o] of [[0, 0], [-1.05, 0.25], [1, 0.35]]) R0.men.push(crowdPut({ x: q.x + Math.cos(q.h) * e - Math.sin(q.h) * o * q.s, z: q.z + Math.sin(q.h) * e + Math.cos(q.h) * o * q.s, a: q.a, um: e ? Math.abs(Math.round(e * 7)) % CROWD_UMBRELLAS.length : -1, keep: true, tall: 1 - Math.abs(e) * 0.05, woman: e > 0 })); }
  if (R0.state === 'wait') { const w = R0.men[0]; if (d < 45) { w.mode = 'ask'; w.t = 3; w.point = [x + Math.cos(k.heading) * 3, z + Math.sin(k.heading) * 3]; } R0.near = Math.min(R0.near ?? 99, d); if (d < 10) R0.still = sp < 1.3 ? (R0.still || 0) + dt : 0; if (R0.still > 0.8) { R0.state = 'in'; R0.inT = 0; w.mode = 'fixed'; w.point = null; w.lift = 0; } else if (R0.near < 14 && d > R0.near + 9) { R0.state = 'past'; R0.near = 99; w.mode = 'fixed'; w.point = null; streetVoice('E053', { x: w.x, z: w.z, who: w }); } }
  if (R0.state === 'in') { // the front door is on the side they stand on
    R0.inT += dt; k.door = damp(k.door || 0, 1, 9, dt); k.speed *= Math.pow(0.05, dt); const c = Math.cos(k.heading), s = Math.sin(k.heading), side = Math.sign(-(q.x - x) * s + (q.z - z) * c) || 1, X = x + c * 3.6 - s * side * 1.1, Z = z + s * 3.6 + c * side * 1.1;
    R0.men.forEach((w, i) => { if (w.gone || R0.inT < i * 0.7) return; const a = Math.atan2(X - w.x, Z - w.z), l = Math.hypot(X - w.x, Z - w.z), g = 2.3 * dt; w.um = -1; w.a = lerpAngle(w.a, a, Math.min(1, dt * 7)); w.v = 2.3; w.x += Math.sin(a) * Math.min(g, l); w.z += Math.cos(a) * Math.min(g, l); if (l < 0.8) crowdDrop(q => q === w); });
    if (R0.men.every(w => w.gone) || R0.inT > 9) { crowdDrop(w => R0.men.includes(w)); R0.men = []; R0.state = 'aboard'; R0.inT = 0; }
  }
  if (R0.state === 'aboard' && (R0.inT += dt) > 1.6) { R0.state = 'done'; streetVoice('E051', { x, z }); }
}
