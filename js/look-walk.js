// How the people of today walk (js/today.js), on the bodies and in the clothes they have: nothing is drawn differently, only the bones move differently. Load after js/look-body.js and js/crowdview.js.
// Everybody has two recorded walks that go with who they are (WALKS), blended until the one that comes out is just as fast as this person: who is slow takes short steps and few, who is in a hurry long ones and many.
// The length of a step is reckoned with their height, so a foot that stands stays where it stands. The recordings lie in assets/look-body-walks.js, turned into a clip by js/look-body.js (bodyClipBits).
// From slow to quick. One old person is not like the other either: the back comes from `stoop`, the rest from the recordings.
const WALKS = {
  woman: { calm: ['f_walk_stroll_02', 'f_walk_slow_01', 'f_walk_neutral_01'], spring: ['f_walk_slow_01', 'f_walk_neutral_02', 'f_walk_fast_01'], firm: ['f_walk_slow_01', 'f_walk_neutral_01', 'f_walk_fast_01'], cold: ['f_walk_slow_02', 'f_walk_fast_01'], old: ['f_walk_stroll_02', 'f_walk_slow_02'] },
  man: { calm: ['m_walk_stroll_02', 'm_walk_slow_01', 'm_walk_neutral_01', 'm_walk_neutral'], spring: ['m_walk_slow_01', 'm_walk_neutral', 'm_walk_fast_01'], firm: ['m_walk_neutral_01', 'm_walk_neutral_02', 'm_walk_fast_01'], cold: ['m_walk_slow_01', 'm_walk_neutral_02'], old: ['m_walk_stroll_02', 'm_walk_stroll_01', 'm_walk_neutral_01'] },
  how: { calm: {}, spring: {}, firm: {}, cold: { shrug: 0.10, stoop: 0.05 }, old: { stoop: 0.11 } }, // see bodyClip
};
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
function walkFor(b, w) { // who has this body now, and is their walk made? Until then they go like the one before them
  const m = b.model, u = m.userData, was = u.walk, id = w.id + '/' + b.lk + '/' + w.pace; if (was && was.id === id && !was.job) return; if (!walkThere() || !u.base || !m.children[0]) return;
  if (!was || was.id !== id) {
    const q = TODAY_LOOKS[b.lk], base = u.base0 || (u.base0 = u.base), sc = u.scale || 1, long = m.children[0].scale.z * sc * w.tall, v = Math.max(0.3, w.pace), V = Math.round(v / (bodyPlan(base).leg * long) / 0.04) * 0.04, key = [base.kind, q.gait, V.toFixed(2)].join();
    u.walk = { id, long, v, sc, clip: was && was.clip, k: was ? was.k : 1 }; let c = LOOKWALK.clips.get(key); if (!c) { c = { go: bodyClipBits(base, walkPick(WALKS[q.figure === 'woman' ? 'woman' : 'man'][q.gait], V), WALKS.how[q.gait]), clip: null }; LOOKWALK.clips.set(key, c); LOOKWALK.jobs.push(c); } u.walk.job = c;
  }
  const W = u.walk; if (!W.job || !W.job.clip) return; const c = W.job.clip, base = u.base0; W.job = null;
  W.k = 1.45 * W.sc / W.v; /* js/humans.js: at GAIT metres a second a walk is played as fast as it is; so it is told a speed at which that is so */ W.clip = Object.assign({}, c, { name: 'Walk_Loop', duration: c.duration * c.v * W.long / W.v });
  u.base = Object.assign(Object.create(Object.getPrototypeOf(base)), base, { clips: Object.assign({}, base.clips, { Walk_Loop: W.clip }) });
}
function walkWork() { const t = performance.now(); while (LOOKWALK.jobs.length && performance.now() - t < LOOKWALK.most) { const j = LOOKWALK.jobs[0], r = j.go.next(); if (r.done) { j.clip = r.value; j.go = null; LOOKWALK.jobs.shift(); } } }
{ const was = drawBody; drawBody = function (b, w, dt) { if (b.today) walkFor(b, w); was(b, w, dt); }; }
{ const was = stepCrowd; stepCrowd = function (dt) { was(dt); if (LOOKWALK.jobs.length) walkWork(); }; }
{ const was = animatePerson; animatePerson = function (m, attack, time, extra) {
  const u = m.userData, q = u.walk; if (!q || !q.clip || !extra || extra.speed === undefined) return was(m, attack, time, extra); const a = u.anim, last = a.lastT, v = extra.speed; was(m, attack, time, Object.assign({}, extra, { speed: v * q.k }));
  const rate = v * q.k / q.sc / 1.45; if (a.base === q.clip && rate < 0.5 && last !== null) a.t += clamp(time - last, 0, 0.1) * (rate - 0.5); // who is about to stop: the steps get as slow as they do
}; }
// What js/today.js adds to the one walk of before (the back, the hips, the spring in the step) is in the recordings already; only the moment of the step stays each one's own.
{ const was = todayGait; todayGait = function (b, w, d) { const u = b.model.userData, q = u.walk, a = u.anim; if (!q || !q.clip) return was(b, w, d); if (b.whose !== w.id && a.base) { b.whose = w.id; b.clip = a.base; a.t = (w.id * 0.377 % 1) * a.base.duration; } }; }
