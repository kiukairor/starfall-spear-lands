// How the people of today walk (js/today.js), on the bodies and in the clothes they have: nothing is drawn differently, only the bones move differently. Load after js/look-body.js and js/crowdview.js.
// Everybody has two recorded walks that go with who they are (WALK_WAYS), blended until the one that comes out is just as fast as this person: who is slow takes short steps and few, who is in a hurry long ones and many.
// The length of a step is reckoned with their height, so a foot that stands stays where it stands. The recordings lie in assets/look-body-walks.js, turned into a clip by js/look-body.js (bodyClipBits).
// From slow to quick. One old person is not like the other either: the back comes from `stoop`, the rest from the recordings.
const WALK_WAYS = {
  woman: { calm: ['f_walk_stroll_02', 'f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01', 'f_walk_fast_02'], spring: ['f_walk_slow_01', 'f_walk_neutral_02', 'f_walk_fast_01', 'f_walk_fast_02'], firm: ['f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01', 'f_walk_fast_02'], cold: ['f_walk_slow_02', 'f_walk_fast_01', 'f_walk_fast_02'], old: ['f_walk_stroll_02', 'f_walk_slow_01', 'f_walk_neutral_01'] },
  man: { calm: ['m_walk_stroll_02', 'm_walk_slow_01', 'm_walk_neutral_01', 'm_walk_neutral', 'm_walk_fast_02'], spring: ['m_walk_slow_01', 'm_walk_neutral', 'm_walk_fast_01', 'm_walk_fast_02'], firm: ['m_walk_neutral_01', 'm_walk_neutral_02', 'm_walk_fast_01', 'm_walk_fast_02'], cold: ['m_walk_slow_01', 'm_walk_neutral_02', 'm_walk_fast_02'], old: ['m_walk_stroll_02', 'm_walk_stroll_01', 'm_walk_neutral_01'] },
  short: { old: 0.74 }, // the old take shorter steps, and so more of them, and are longer on both feet
  how: { calm: {}, spring: {}, firm: {}, cold: { shrug: 0.10, stoop: 0.05 }, old: { stoop: 0.11, both: 0.1 } }, // see bodyClip
};
const WALK_RUNS = { woman: ['f_run_slow_01', 'f_run_neutral_01'], man: ['m_run_slow_01', 'm_run_neutral_01'] }; // over the street before a car, or out of the rain: nobody here runs like a hero
// How they stand: three recordings for each sex, a small movement now and then. Whoever talks has the arms of before on this back and these legs.
const WALK_STANDS = { woman: ['f_idle_neutral_03', 'f_idle_neutral_04', 'f_idle_neutral_05'], man: ['m_idle_neutral_03', 'm_idle_neutral_04', 'm_idle_neutral_05'], how: { old: { stoop: 0.09, open: 0.5 }, cold: { shrug: 0.08, stoop: 0.05, open: 0.4 }, all: { open: 0.5 } } };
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
{ const was = drawBody; drawBody = function (b, w, dt) { if (b.today) { const u = b.model.userData, who = w.id + '/' + b.lk; if (!u.goer || u.goer.who !== who) { const q = TODAY_LOOKS[b.lk]; u.goer = { who, id: w.id, gait: q.gait, woman: q.figure === 'woman', pace: w.pace }; } u.goer.pace = w.pace; } was(b, w, dt); }; }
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
{ const was = stepCrowd; stepCrowd = function (dt) { was(dt); if (LOOKWALK.jobs.length) walkWork(); if (CROWD.tick % 40 === 7) walkNamed(); }; }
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
