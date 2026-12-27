// How the people of today walk (js/today.js), on the bodies and in the clothes they have: nothing is drawn differently, only the bones move differently. Load after js/look-body.js and js/crowdview.js.
// Everybody has two recorded walks that go with who they are (WALK_WAYS), blended until the one that comes out is just as fast as this person: who is slow takes short steps and few, who is in a hurry long ones and many.
// The length of a step is reckoned with their height, so a foot that stands stays where it stands. The recordings lie in assets/look-body-walks.js, turned into a clip by js/look-body.js (bodyClipBits).
// From slow to quick. One old person is not like the other either: the back comes from `stoop`, the rest from the recordings.
const WALK_WAYS = {
  woman: { calm: ['f_walk_stroll_02', 'f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01', 'f_walk_fast_02'], spring: ['f_walk_slow_01', 'f_walk_neutral_02', 'f_walk_fast_01', 'f_walk_fast_02'], firm: ['f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01', 'f_walk_fast_02'], cold: ['f_walk_slow_02', 'f_walk_fast_01', 'f_walk_fast_02'], old: ['f_walk_stroll_02', 'f_walk_slow_01', 'f_walk_neutral_01'], easy: ['f_walk_stroll_02', 'f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01'], brisk: ['f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01', 'f_walk_fast_02'] },
  man: { calm: ['m_walk_stroll_02', 'm_walk_slow_01', 'm_walk_neutral_01', 'm_walk_neutral', 'm_walk_fast_02'], spring: ['m_walk_slow_01', 'm_walk_neutral', 'm_walk_fast_01', 'm_walk_fast_02'], firm: ['m_walk_neutral_01', 'm_walk_neutral_02', 'm_walk_fast_01', 'm_walk_fast_02'], cold: ['m_walk_slow_01', 'm_walk_neutral_02', 'm_walk_fast_02'], old: ['m_walk_stroll_02', 'm_walk_stroll_01', 'm_walk_neutral_01'], easy: ['m_walk_stroll_01', 'm_walk_slow_01', 'm_walk_neutral_01', 'm_walk_neutral'], brisk: ['m_walk_slow_01', 'm_walk_neutral_02', 'm_walk_fast_01', 'm_walk_fast_02'] },
  short: { old: 0.74 }, // some of the old take shorter steps, and so more of them, and are longer on both feet
  how: { calm: {}, spring: {}, firm: {}, cold: { shrug: 0.10, stoop: 0.05 }, old: { stoop: 0.11, both: 0.1 }, easy: { stoop: 0.06 }, brisk: { stoop: 0.03 } }, // see bodyClip
};
// The old are not one kind. Of five who are old (number of their own), one has a stick, two take short steps (the one with the stick is one of them), one goes at ease, two are brisk; the second value: how much quicker than js/today.js lets the old go
const WALK_OLD = [['old', 1], ['brisk', 1.45], ['old', 1], ['easy', 1.2], ['brisk', 1.6]], walkGait = (gait, id) => (gait === 'old' ? WALK_OLD[id % 5][0] : gait);
{ const was = todayAs; todayAs = function (w, i) { was(w, i); if (!LOOKWALK.on || TODAY_LOOKS[i].gait !== 'old') return; const k = w.id % 5; w.pace *= WALK_OLD[k][1]; if (!k && !(w.um >= 0) && w.wait === undefined) w.hands = ''; }; }
const WALK_RUNS = { woman: ['f_run_slow_01', 'f_run_neutral_01'], man: ['m_run_slow_01', 'm_run_neutral_01'] }; // over the street before a car, or out of the rain: nobody here runs like a hero
// How they stand: three recordings for each sex, a small movement now and then. Whoever talks has the arms of before on this back and these legs.
const WALK_STANDS = { woman: ['f_idle_neutral_03', 'f_idle_neutral_04', 'f_idle_neutral_05'], man: ['m_idle_neutral_03', 'm_idle_neutral_04', 'm_idle_neutral_05'], how: { old: { stoop: 0.09, open: 0.5 }, easy: { stoop: 0.05, open: 0.5 }, cold: { shrug: 0.08, stoop: 0.05, open: 0.4 }, all: { open: 0.5 } } };
const LOOKWALK = { on: true, file: 'assets/look-body-walks.js', asked: 0, clips: new Map(), jobs: [], most: 2 }; // most: milliseconds in one picture for making a walk
// The recordings are fetched when somebody of today is near and the cover of the landing is gone; if they do not come, it is tried again half a minute later, and until then everybody walks as before
function walkThere() {
  if (!LOOKWALK.on || typeof bodySource !== 'function') return false; if (bodyData('walks')) return true; const t = performance.now();
  if (t > LOOKWALK.asked && typeof FACES === 'object' && !(typeof READY === 'object' && (READY.hold || READY.building))) { LOOKWALK.asked = t + 3e4; FACES.api.load(LOOKWALK.file).catch(() => {}); } return false;
}
// The two walks for somebody who goes V lengths of a leg in a second, and how much of the second
function walkPick(L, V) {
  const E = L.map(n => LOOK_BODY.walks.clips[n]); if (V <= E[0].v) return L[0]; let i = 1; while (i < L.length - 1 && E[i].v < V) i++; if (V >= E[i].v) return L[i];
  const [a, b] = [E[i - 1], E[i]], ta = a.n / a.fps, tb = b.n / b.fps, k = (V * ta - a.v * ta) / (b.v * tb - a.v * ta - V * (tb - ta)); return { a: L[i - 1], b: L[i], k: +clamp(k, 0, 1).toFixed(3) };
}
// Somebody who walks like that has userData.goer: { who: a name for them, id: a number of their own, gait, woman, pace }
function walkFor(m, g, dt, v0) { // who has this body now, how fast do they go, and is the walk for that made? Until then they go on with the one they have
  const u = m.userData, was = u.walk, who = g.who; if (!walkThere() || !u.base || !m.children[0]) return;
  if (was && was.who === who) was.off = v0 > 0.4 && Math.abs(v0 / was.v - 1) > 0.1 ? was.off + dt : 0; // rain, a car, a wet street: they change their speed for good, not for a moment
  const sex = g.woman ? 'woman' : 'man', base = u.base0 || (u.base0 = u.base), old = g.gait === 'old', make = (key, go, first) => { let c = LOOKWALK.clips.get(key); if (!c) { c = { go: go(), clip: null, talk: null }; LOOKWALK.clips.set(key, c); if (first) LOOKWALK.jobs.unshift(c); else LOOKWALK.jobs.push(c); } return c; };
  if (!was || was.who !== who || was.off > 0.7) {
    const sc = u.scale || 1, long = m.children[0].scale.z * sc * m.scale.z, legs = bodyPlan(base).leg, v = Math.max(0.3, v0 > 0.4 ? v0 : g.pace || 1.1), V = Math.round(v / (legs * long) / 0.05) * 0.05;
    u.walk = { who, long, legs, v, sc, off: 0, clip: was && was.clip, goes: was && was.goes, job: make([base.kind, g.gait, V.toFixed(2)].join(), () => { const s = WALK_WAYS.short[g.gait] || 1, k = s + (1 - s) * 0.8 * clamp((V - 0.85) / 0.5, 0, 1) /* in a hurry they too take longer steps, not only more of them */, one = walkPick(WALK_WAYS[sex][g.gait], V / k); return bodyClipBits(base, { of: one, short: k }, WALK_WAYS.how[g.gait]); }), stand: null, stands: null, run: null, runs: null, fast: 0, jogs: false };
    if (was && was.who === who) for (const k of ['stand', 'stands', 'run', 'runs', 'jogs', 'lead']) u.walk[k] = was[k]; if (u.walk.runs) u.walk.fast = u.walk.runs.v * long;
  }
  const W = u.walk;
  if (!W.stand) { const L = WALK_STANDS[sex], name = L[g.id % L.length], how = WALK_STANDS.how[g.gait] ? g.gait : 'all'; W.stand = make([base.kind, how, name].join(), function* () { const s = Object.assign({}, yield* bodyClipBits(base, name, WALK_STANDS.how[how]), { name: 'Idle_Loop' }); s.talk = Object.assign({}, yield* bodyTalks(base, s, base.clips.Idle_Talking_Loop), { name: 'Idle_Talking_Loop' }); return s; }); }
  if (!W.run && v0 > 1.7) W.run = make([base.kind, old, sex, 'run', g.gait === 'spring' || g.gait === 'firm'].join(), () => bodyClipBits(base, WALK_RUNS[sex][g.gait === 'spring' || g.gait === 'firm' ? 1 : 0], WALK_WAYS.how[old ? 'old' : 'calm']), true);
  if (W.run && W.run.clip && !W.runs) { W.runs = Object.assign({}, W.run.clip, { name: 'Jog_Fwd_Loop' }); W.fast = W.runs.v * W.long; walkBase(u, W); }
  if (W.stand.clip && !W.stands) { W.stands = W.stand.clip; walkBase(u, W); }
  if (!W.job || !W.job.clip) return; const c = W.job.clip; W.job = null; W.goes = W.v; W.clip = Object.assign({}, c, { name: 'Walk_Loop', duration: c.duration * c.v * W.long / W.v }); // so long takes one double step at the speed `goes`
  walkBase(u, W);
}
function walkBase(u, W) { const b = u.base0, c = Object.assign({}, b.clips); if (W.clip) c.Walk_Loop = W.clip; if (W.runs) c.Jog_Fwd_Loop = c.Sprint_Loop = W.runs; if (W.stands) { c.Idle_Loop = W.stands; c.Idle_Talking_Loop = W.stands.talk; } u.base = Object.assign(Object.create(Object.getPrototypeOf(b)), b, { clips: c }); }
function walkWork() { const t = performance.now(); while (LOOKWALK.jobs.length && performance.now() - t < LOOKWALK.most) { const j = LOOKWALK.jobs[0], r = j.go.next(); if (r.done) { j.clip = r.value; j.go = null; LOOKWALK.jobs.shift(); } } }
// Who walks like that: the crowd of today, those who hang out before the hall and before the shops, and the people of the town with a name, but for those who have a new body with movements of its own
{ const was = drawBody; drawBody = function (b, w, dt) { if (b.today) { const u = b.model.userData, who = w.id + '/' + b.lk; if (!u.goer || u.goer.who !== who) { const q = TODAY_LOOKS[b.lk]; u.goer = { who, id: w.id, gait: walkGait(q.gait, w.id), woman: q.figure === 'woman', pace: w.pace }; } u.goer.pace = w.pace; } was(b, w, dt); if (b.stick) b.stick.visible = false; if (b.today && walkHasStick(b, w)) walkStick(b, w, dt); }; }
const walkGoer = (m, id, look) => { if (m && m.userData && m.userData.kind === 'human') m.userData.goer = { who: String(id), id: String(id).split('').reduce((a, c) => a + c.charCodeAt(0), 0), gait: look.gait || (look.old ? 'old' : 'calm'), woman: look.figure === 'woman', pace: 1.1 }; };
if (typeof hangBody === 'function') { const was = hangBody; hangBody = function (o, look) { const r = was(o, look); walkGoer(o.m, 'hang' + (HANG.goers = (HANG.goers || 0) + 1), look); return r; }; }
if (typeof lstBody === 'function') { const was = lstBody; lstBody = function (q, i, ...a) { const o = was(q, i, ...a); if (o && o.m && !o.m.userData.goer) walkGoer(o.m, 'street' + i, TODAY_LOOKS[q.who]); return o; }; }
function walkNamed() { if (!R.npcViews || !G.planet || G.planet.id !== 'earth') return; for (const { npc, model } of R.npcViews) { const u = model.userData; if (u.goer !== undefined || u.kind !== 'human' || !u.base) continue; const f = EARTH_FOLK[npc.id] || typeof STRANDED === 'object' && STRANDED.folk[npc.id]; if (!f) { u.goer = null; continue; } if (typeof FACES === 'object' && FACES.who[npc.id] && FACES.who[npc.id].body) { u.goer = null; continue; } walkGoer(model, npc.id, f.model || (f.npc && f.npc.model) || {}); } }
// Standing, stopping, turning and starting. A foot on the ground stays there; when the body has gone or turned away from it, it is lifted and set down where it belongs, one after the other: the last step of a walk, or a small one while turning.
const wfV = Array.from({ length: 9 }, () => new THREE.Vector3()), wfQ = Array.from({ length: 5 }, () => new THREE.Quaternion());
function walkNear(m) { // before the figure is moved: where its feet were in the last picture
  const u = m.userData, q = u.walk, c = LOOKWALK.eye || R.camera && R.camera.position, e = m.matrixWorld.elements; if (!q || !q.clip || !u.bones || !c || Math.hypot(e[12] - c.x, e[14] - c.z) > 18) { u.tread = null; return false; }
  let F = u.tread; if (!F || F.who !== q.who) { const B = k => u.bones[u.base.ids.indexOf(k)]; F = u.tread = { who: q.who, new: 2, on: false, out: 0, held: null, off: new THREE.Vector3(), L: null, R: null }; for (const s of ['L', 'R']) F[s] = { up: B('upLeg' + s), leg: B('leg' + s), foot: B('foot' + s), at: new THREE.Vector3(), q: new THREE.Quaternion(), from: new THREE.Vector3(), fq: new THREE.Quaternion(), was: new THREE.Vector3(), wq: new THREE.Quaternion(), t: -1, d: 0.4 }; if (!F.L.foot || !F.R.foot || !F.L.leg || !F.R.leg) { u.tread = null; return false; } }
  if (!F.on && !F.out && !F.held) for (const s of ['L', 'R']) { const f = F[s]; f.at.setFromMatrixPosition(f.foot.matrixWorld); f.foot.matrixWorld.decompose(wfV[0], f.q, wfV[1]); } return true;
}
function walkFeet(m, dt) {
  const u = m.userData, F = u.tread, a = u.anim, stands = a.base && (a.base.name === 'Idle_Loop' || a.base.name === 'Idle_Talking_Loop'); if (F.new) { F.new--; return; }
  if (stands && !F.on) { if (F.out || F.held) for (const s of ['L', 'R']) { F[s].at.copy(F[s].was); F[s].q.copy(F[s].wq); } F.held = null; F.on = true; F.out = 0; F.first = F.L.at.y > F.R.at.y ? 'L' : 'R'; F.L.t = F.R.t = -1; if (Math.hypot(F.L.at.x - m.matrixWorld.elements[12], F.L.at.z - m.matrixWorld.elements[14]) > 1.6) { F.on = false; F.new = 2; return; } } else if (!stands && F.on) { F.on = false; F.out = 1; F.held = a.base === u.walk.clip ? (u.walk.lead ? 'R' : 'L') : null; F.free = false; } if (!F.on && !F.out && !F.held) return;
  m.updateMatrixWorld(true); const P = wfV[0], Q = wfQ[0], T = wfV[1], R = wfQ[1], far = f => { P.setFromMatrixPosition(f.foot.matrixWorld); f.foot.matrixWorld.decompose(wfV[2], Q, wfV[3]); return Math.hypot(P.x - f.at.x, P.z - f.at.z) + 0.16 * Math.min(1.5, Q.angleTo(f.q)); };
  if (F.on && F.L.t < 0 && F.R.t < 0) { const l = far(F.L), r = far(F.R), s = F.first || (l > r ? 'L' : 'R'), e = s === 'L' ? l : r; if (F.first || e > F.lim) { if (e > 0.03) { const f = F[s]; f.t = 0; f.d = 0.30 + 0.22 * Math.min(1, e / 0.5); f.lift = 0.02 + 0.10 * Math.min(1, e / 0.5); f.from.copy(f.at); f.fq.copy(f.q); } F.lim = 0.045; F.first = null; } else if (e < 0.045) F.lim = 0.11; }
  if (F.out) F.out = Math.max(0, F.out - dt / 0.24); const k = F.out * F.out * (3 - 2 * F.out);
  for (const s of ['L', 'R']) { const f = F[s]; far(f); if (F.on) {
    if (f.t >= 0) { f.t = Math.min(1, f.t + dt / f.d); const e = f.t * f.t * (3 - 2 * f.t); f.at.lerpVectors(f.from, P, e); f.at.y += Math.sin(Math.PI * f.t) * f.lift; f.q.slerpQuaternions(f.fq, Q, e); if (f.t >= 1) { f.t = -1; f.at.copy(P); f.q.copy(Q); } } T.copy(f.at); R.copy(f.q); }
    else if (F.held === s) { // the foot that stays behind at the start: held down until its own step comes; what is left of the difference goes away in the air
      const c = u.anim.base === u.walk.clip ? ((a.t / a.base.duration - (s === 'R' ? 0.83 : 0.33)) % 1 + 1) % 1 : 1; if (a.fade > 0) { T.copy(f.at); F.free = false; } else { if (!F.free) { F.free = true; F.off.copy(f.at).sub(P); } const g = 1 - smoothK(c, 0.26, 0.48); if (g <= 0 || c > 0.8) F.held = null; T.copy(P).addScaledVector(F.off, g); T.y = P.y; } R.slerpQuaternions(Q, f.q, k); }
    else { T.lerpVectors(P, f.at, k); R.slerpQuaternions(Q, f.q, k); if (F.out) T.y += 0.04 * Math.sin(Math.PI * Math.sqrt(1 - F.out)); /* the foot that goes first is lifted first */ } f.was.copy(T); f.wq.copy(R); walkLeg(f, T, R); }
}
function walkLeg(f, T, R) { // hip, knee and ankle, so that the ankle is at T and the foot lies like R; the knee stays on its side
  const H = wfV[4].setFromMatrixPosition(f.up.matrixWorld), K = wfV[5].setFromMatrixPosition(f.leg.matrixWorld), A = wfV[6].setFromMatrixPosition(f.foot.matrixWorld), a = H.distanceTo(K), c = K.distanceTo(A), w = wfV[7].copy(T).sub(H), l = Math.min(w.length(), a + c - 0.002), n = wfV[8].copy(K).sub(H); w.normalize(); const x = clamp((a * a + l * l - c * c) / (2 * a * l), -1, 1);
  n.addScaledVector(w, -n.dot(w)); if (n.lengthSq() < 1e-8) return; n.normalize(); const pw = f.up.parent.getWorldQuaternion(wfQ[2]), qu = f.up.getWorldQuaternion(wfQ[3]), ql = f.leg.getWorldQuaternion(wfQ[4]), r1 = new THREE.Quaternion(), r2 = new THREE.Quaternion(), K2 = n.multiplyScalar(a * Math.sqrt(1 - x * x)).addScaledVector(w, a * x).add(H), t = w.multiplyScalar(l).add(H);
  A.sub(K); K.sub(H).normalize(); H.negate().add(K2).normalize(); r1.setFromUnitVectors(K, H); A.applyQuaternion(r1).normalize(); t.sub(K2).normalize(); r2.setFromUnitVectors(A, t); qu.premultiply(r1); ql.premultiply(r1).premultiply(r2);
  f.up.quaternion.copy(pw.invert()).multiply(qu); f.leg.quaternion.copy(qu.invert()).multiply(ql); f.foot.quaternion.copy(ql.invert()).multiply(R); f.up.updateMatrixWorld(true);
}
// The wrist comes to this place, neither short of it nor through it; the elbow goes to the side of `out`.
function walkReach(up, fore, hand, to, out) {
  const S = up.getWorldPosition(wrV[0]), E = fore.getWorldPosition(wrV[1]), W = hand.getWorldPosition(wrV[2]), a = S.distanceTo(E), b = E.distanceTo(W), t = wrV[3].copy(to).sub(S), d = clamp(t.length(), Math.abs(a - b) + 0.01, (a + b) * 0.995); t.normalize();
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), h = a * Math.sqrt(1 - c * c); out.addScaledVector(t, -out.dot(t)).normalize(); swingBone(up, fore, S.addScaledVector(t, a * c).addScaledVector(out, h), 1); swingBone(fore, hand, to, 1);
}
const wrV = Array.from({ length: 4 }, () => new THREE.Vector3());
// Which way the elbow goes when the hand is in the pocket: as near to the body as it can be without being more than `most` behind its middle (`mid`; seen from the side the arm looks pulled back otherwise), and never so far out that somebody seems to have the hands on the hips. Each arm for itself: how long it is and how high the pocket sits differs.
const WALK_ELBOW = { most: 0.10, out: -0.55, back: -0.95 }; // 10 cm: chosen by eye. At 15 the arms look pulled back, at 5 everybody has the hands on the hips
function walkElbow(up, fore, hand, to, side, front, mid, most, out) {
  const S = up.getWorldPosition(wrV[0]), E = fore.getWorldPosition(wrV[1]), W = hand.getWorldPosition(wrV[2]), a = S.distanceTo(E), b = E.distanceTo(W), t = wrV[3].copy(to).sub(S), d = clamp(t.length(), Math.abs(a - b) + 0.01, (a + b) * 0.995); t.normalize(); const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), h = a * Math.sqrt(1 - c * c);
  const at = S.addScaledVector(t, a * c).sub(mid).dot(front), F = E.copy(front).addScaledVector(t, -front.dot(t)), m = F.length() || 1; F.divideScalar(m); const k = clamp((-most - at) / Math.max(1e-4, h * m), WALK_ELBOW.back, WALK_ELBOW.out), L = W.copy(side).addScaledVector(t, -side.dot(t)); L.addScaledVector(F, -L.dot(F)).normalize();
  return out.copy(F).multiplyScalar(k).addScaledVector(L, Math.sqrt(1 - k * k));
}
// Hands in the pockets: js/hangout.js counts them from the hips, over the ground, and that was tried out on somebody who stands as before. Now the back turns against the hips and goes up and down with every step. So once for each figure
// it is written down where on the cloth the hands were when it stood as before (half with the hips, half with the back), and there they go.
const wpV = Array.from({ length: 7 }, () => new THREE.Vector3()), wpQ = Array.from({ length: 3 }, () => new THREE.Quaternion());
const WALK_POCKET = { hoodie: { slim: [0.02, -0.035, -0.18], normal: [0, -0.025, -0.12], strong: [0, 0, 0] }, puffer: { slim: [0, -0.05, -0.25], normal: [0, -0.05, -0.25], strong: [0, -0.045, -0.2] } }; // only the wrist is to be seen, the fingers are in the cloth: by the cut and by how deep somebody is there, so much higher and farther back than js/hangout.js has it, and the fingers point more inwards
function walkPocketAt(o, p) {
  const L = o.q.look, m = (WALK_POCKET[L.suit] || {})[L.body]; if (m) { p = p.slice(); p[1] += m[0]; p[2] += m[1]; p[5] += m[2]; }
  const u = o.m.userData, B = k => u.bones[u.base.ids.indexOf(k)], hips = B('hips'), on = [hips, B('spine')], legs = [B('upLegR'), B('upLegL')], clip = (u.base0 || u.base).clips.Idle_Loop; if (!on[1] || !legs[0] || !legs[1] || !clip) return null;
  const was = u.bones.map(b => b.quaternion.clone()), at = hips.position.clone(), q = new Float32Array(u.bones.length * 4); samplePose(clip, 0, true, q, hips.position); u.bones.forEach((b, i) => b.quaternion.fromArray(q, i * 4).normalize()); o.m.updateMatrixWorld(true);
  const [A, C] = legs.map((b, i) => b.getWorldPosition(wpV[i])), n = Math.hypot(C.x - A.x, C.z - A.z) || 1, lx = (C.x - A.x) / n, lz = (C.z - A.z) / n, X = (A.x + C.x) / 2, Z = (A.z + C.z) / 2, way = (l, y, f) => new THREE.Vector3(l * lx - f * lz, y, l * lz + f * lx), k = o.k, turn = v => on.map(b => v.clone().applyQuaternion(b.getWorldQuaternion(wpQ[0]).invert()));
  const spot = [-1, 1].map(e => { const w = way(e * p[0] * k, p[1] * k, p[2] * k); w.x += X; w.z += Z; return { wrist: on.map(b => b.worldToLocal(w.clone())), side: turn(way(e, 0, 0)), front: turn(way(0, 0, 1)), fingers: turn(way(e * p[3], p[4], p[5])), thumb: turn(way(e * p[6], p[7], p[8])) }; });
  u.bones.forEach((b, i) => b.quaternion.copy(was[i])); hips.position.copy(at); o.m.updateMatrixWorld(true); return { on, spot };
}
if (typeof hangPocket === 'function') { const was = hangPocket; hangPocket = function (o) {
  const u = o.m.userData, p = HANG_POCKET[o.q.look.suit]; if (!p || !u.walk || !u.walk.clip) return was(o); if (!u.pocket || u.pocket.p !== p) { u.pocket = walkPocketAt(o, p) || { on: null }; u.pocket.p = p; } const P = u.pocket; if (!P.on) return was(o);
  P.on.forEach((b, i) => b.getWorldQuaternion(wpQ[i])); const way = (v, L) => v.copy(L[0]).applyQuaternion(wpQ[0]).add(wpV[5].copy(L[1]).applyQuaternion(wpQ[1])).multiplyScalar(0.5);
  for (const i of [0, 1]) { const S = P.spot[i], fore = u.elbows[i].parent, up = fore.parent, hand = u.hands[i].parent, thumb = hand.children.find(b => /Thumb1/.test(b.name)), mid = hand.children.find(b => /Middle1/.test(b.name));
    const to = P.on[0].localToWorld(wpV[6].copy(S.wrist[0])).add(P.on[1].localToWorld(wpV[5].copy(S.wrist[1]))).multiplyScalar(0.5); walkReach(up, fore, hand, to, walkElbow(up, fore, hand, to, way(wpV[1], S.side).setY(0).normalize(), way(wpV[2], S.front).setY(0).normalize(), o.m.getWorldPosition(wpV[3]), WALK_ELBOW.most * o.k, wpV[4])); if (!thumb || !mid) continue;
    const a = wpV[0].copy(mid.position).normalize(), t = thumb.children[0], b = wpV[1]; if (t && t.isBone) b.copy(t.position).applyQuaternion(thumb.quaternion).add(thumb.position); else b.copy(thumb.position); b.addScaledVector(a, -b.dot(a)).normalize(); hangBasis(hgM, a, b);
    const c = way(wpV[2], S.fingers).normalize(), d = way(wpV[3], S.thumb); d.addScaledVector(c, -d.dot(c)).normalize(); hangBasis(hgN, c, d); hand.parent.updateWorldMatrix(true, false); hand.quaternion.setFromRotationMatrix(hgN.multiply(hgM.transpose())).premultiply(hand.parent.getWorldQuaternion(wpQ[2]).invert()); hand.updateMatrixWorld(true);
    for (let q = thumb, w = HANG_THUMB; q.children[0] && q.children[0].isBone; q = q.children[0], w = HANG_THUMB2) swingBone(q, q.children[0], q.getWorldPosition(wpV[4]).addScaledVector(c, w[0]).addScaledVector(d, w[1]), 1); }
}; }
// One in five of the old has a walking stick (not together with an umbrella): dark metal, a grip for the palm, a foot of rubber. It is in the right hand and goes with the left foot; while that one stands, its point stays where it is.
const walkHasStick = (b, w) => TODAY_LOOKS[b.lk].gait === 'old' && w.id % 5 === 0 && w.seat === undefined && !(w.um >= 0) && !w.hands && !(G.time > w.buzz && G.time < w.buzzTill) && w.mode !== 'ask' && (w.hd ?? 9) < 24 && !!b.model.userData.elbows && !!(b.model.userData.walk || {}).clip;
const WALK_STICK = { long: 0.505, form: null, swing: [0.62, 0.41], v: Array.from({ length: 4 }, () => new THREE.Vector3()), q: new THREE.Quaternion() }; // long: of the height of the person; swing: when in a double step the left foot is in the air, and how long
function walkStickForm() { // 1 m long, its point is the zero, the grip lies towards +Z
  const g = new THREE.LatheGeometry([[0, 0], [0.013, 0], [0.0135, 0.004], [0.0125, 0.034], [0.0085, 0.042], [0.0085, 0.985], [0.0105, 0.992], [0, 0.995]].map(p => new THREE.Vector2(...p)), 9), h = new THREE.CapsuleGeometry(0.0125, 0.095, 3, 9).rotateX(Math.PI / 2).translate(0, 0.998, 0.022), m = mergeAll([g, h]); m.userData.shared = true; return [m, metalMat('#1c1a19', 0.42)];
}
function walkStick(b, w, dt) {
  const m = b.model, u = m.userData, a = u.anim, S = WALK_STICK, tall = 1.75 * u.base.size.height / 1.83 * (u.scale || 1) * m.scale.y, L = tall * S.long, s = Math.sin(w.a), c = Math.cos(w.a), k = tall / 1.75; if (!S.form) S.form = walkStickForm();
  if (!b.stick || b.stick.parent !== m) { b.stick = new THREE.Mesh(...S.form); b.stick.castShadow = false; m.add(b.stick); b.tip = null; } const q = b.tip && b.tip.who === w.id ? b.tip : (b.tip = { who: w.id, x: 0, z: 0, y: 0, fx: 0, fz: 0, t: -1, far: true });
  const at = (r, f, v) => v.set(w.x + (-c * r + s * f) * k, 0, w.z + (s * r + c * f) * k), walks = a.base === u.walk.clip, T = S.v[0], off = Math.hypot(q.x - w.x, q.z - w.z); if (q.far || off > 0.8 * k) { at(0.25, 0.14, T); q.x = T.x; q.z = T.z; q.t = -1; q.far = false; }
  if (walks) { const p = ((a.t / a.base.duration - S.swing[0]) % 1 + 1) % 1 / S.swing[1]; if (p < 1) { if (q.t < 0) { q.fx = q.x; q.fz = q.z; } q.t = p; at(0.25, 0.36 + w.v * (1 - p) * S.swing[1] * a.base.duration * u.walk.goes / Math.max(0.2, w.v) / k, T); const e = p * p * (3 - 2 * p); q.x = mix(q.fx, T.x, e); q.z = mix(q.fz, T.z, e); q.y = 0.045 * Math.sin(Math.PI * p); } else { q.t = -1; q.y = 0; } }
  else { at(0.23, 0.15, T); if (q.t < 0 && Math.hypot(T.x - q.x, T.z - q.z) > 0.13) { q.t = 0; q.fx = q.x; q.fz = q.z; } if (q.t >= 0) { q.t = Math.min(1, q.t + dt / 0.38); const e = q.t * q.t * (3 - 2 * q.t); q.x = mix(q.fx, T.x, e); q.z = mix(q.fz, T.z, e); q.y = 0.03 * Math.sin(Math.PI * q.t); if (q.t >= 1) q.t = -1; } }
  const tip = S.v[1].set(q.x, q.y, q.z), f = (q.x - w.x) * s + (q.z - w.z) * c, r = (q.z - w.z) * s - (q.x - w.x) * c, hf = 0.05 * k + f * 0.42, hr = 0.235 * k, up = Math.sqrt(Math.max(0.01, L * L - (hf - f) ** 2 - (hr - r) ** 2)), H = S.v[2].set(w.x - c * hr + s * hf, q.y + up, w.z + s * hr + c * hf); // where the grip is: the hand goes half as far as the point
  m.updateMatrixWorld(true); const P = S.v[3], hand = u.hands[0]; P.copy(H); P.y += 0.02; bentArm(m, 0, P, -c, s, 1); closeFist(u, 'R', 0.92); m.updateMatrixWorld(true); // and the fist round it
  hand.getWorldPosition(H); H.sub(tip).normalize(); const st = b.stick; st.visible = true; st.position.copy(m.worldToLocal(tip)); st.scale.set(k / m.scale.x, L / m.scale.y, k / m.scale.z); S.q.setFromAxisAngle(AXIS_Y, w.a).invert(); H.applyQuaternion(S.q); st.quaternion.setFromUnitVectors(AXIS_Y, H);
}
{ const was = stepCrowd; stepCrowd = function (dt) { was(dt); if (LOOKWALK.jobs.length) walkWork(); if (CROWD.tick % 4 === 3) walkNamed(); }; }
// js/humans.js takes the clip and its tempo from the speed; at GAIT metres a second a walk is played as fast as it is. So it is told how fast that is for this person; what it does not allow (very slow, very quick) is made up for here
{ const was = animatePerson, move = function (m, attack, time, extra) {
  const u = m.userData, q = u.walk, v = q && q.clip ? extra.speed / q.sc : 0; if (v < 0.35 || v >= 4.6) return was(m, attack, time, extra);
  if (q.runs) { const V = extra.speed / q.long; /* metres a second for the legs of this figure */ q.jogs = q.jogs ? V > q.legs * 2.05 : V > q.legs * 2.3; } else q.jogs = false; if (!q.jogs && !q.runs && v >= 2.3) return was(m, attack, time, extra);
  const a = u.anim, last = a.lastT, before = a.base, on = last === null ? 0 : clamp(time - last, 0, 0.1);
  if (q.jogs) { const rate = extra.speed / q.fast, J = GAIT.Jog_Fwd_Loop, told = clamp(rate * J, 2.31, 4.59) / J; was(m, attack, time, Object.assign({}, extra, { speed: told * J * q.sc })); a.t += on * (rate - clamp(told, 0.5, 1.8)); return; }
  const rate = extra.speed / q.goes, told = clamp(rate, 0.5, 1.58); was(m, attack, time, Object.assign({}, extra, { speed: told * GAIT.Walk_Loop * q.sc })); if (a.base === q.clip) a.t += on * (rate - told);
  if (a.base === q.clip && before && !GAIT[before.name]) { const F = u.tread; q.lead = !q.lead; if (F && F.on) { m.getWorldQuaternion(wfQ[0]); const f = wfV[0].set(0, 0, 1).applyQuaternion(wfQ[0]), l = F.L.at, r = F.R.at, e = (l.x - r.x) * f.x + (l.z - r.z) * f.z; if (Math.abs(e) > 0.05) q.lead = e < 0; } a.t = a.base.duration * (q.lead ? 0.83 : 0.33); } // the first step begins where the standing foot is under the body, with the foot that is farther back
}; animatePerson = function (m, attack, time, extra) {
  const u = m.userData, g = u.goer; if (!g || !LOOKWALK.on || !extra || extra.speed === undefined || extra.dead || extra.swim || !u.anim) return was(m, attack, time, extra); const last = u.anim.lastT, dt = last === null ? 0 : clamp(time - last, 0, 0.1);
  walkFor(m, g, dt, extra.speed); const near = walkNear(m); move(m, attack, time, extra); if (near) walkFeet(m, dt);
}; }
// What js/today.js adds to the one walk of before (the back, the hips, the spring in the step) is in the recordings already; only the moment of the step stays each one's own.
{ const was = todayGait; todayGait = function (b, w, d) { const u = b.model.userData, q = u.walk, a = u.anim; if (!q || !q.clip) return was(b, w, d); if (b.whose !== w.id && a.base) { b.whose = w.id; b.clip = a.base; a.t = (w.id * 0.377 % 1) * a.base.duration; } }; }
