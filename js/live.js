// While somebody speaks with you the rules of the game stand still: no enemy, no clock of a task, no damage, no remark. The picture does not: people breathe, look at whoever speaks and move their hands, it rains on, the fire burns on.
// So there are two clocks and two steps:
//   G.time, R.dt          the rules'. They stand still in a talk.
//   viewTime(), R.ldt     the picture's: the same, but they also go on in a talk. In the pause menu they stand still as well, and a film has only its own.
// The rule for whoever draws: what is drawn from a clock uses viewTime(), what eases or flies uses R.ldt. Whatever counts, hurts, says or pushes somebody uses R.dt and G.time.
// A moment that the rules have written down (p.hurtAt, p.dashAt) is never compared with viewTime(), which is far ahead after a few talks: how long ago it was in the picture says viewAge(moment).
const LIVE = { on: false, t: 0, now: 0, at: -1e9, t0: 0, swing: null, by: 0, p: new THREE.Vector3(), h: new THREE.Vector3() };
const viewTime = () => G.time + LIVE.t;
const viewAge = moment => G.time - moment + (moment <= LIVE.at ? LIVE.t - LIVE.t0 : 0);
// Called once a picture, before anything is drawn (render3d). Answers the step of the picture.
function liveStep(dt) {
  const L = LIVE; if (G.time < L.at) { L.at = -1e9; L.swing = null; L.by = 0; } // a new game, a loaded game
  if (!G.dialogue || G.cine || G.title || G.flight) { L.on = false; L.now = 0; return dt; }
  const p = G.player; if (!L.on) { L.on = true; L.now = 0; if (L.at !== G.time) { L.at = G.time; L.t0 = L.t; } if (p && L.swing !== p.swingId) { L.swing = p.swingId; L.by = 0; } }
  if (dt || G.paused || G.warping) return dt;
  const step = Math.min(R.realDt || 0, 0.05); L.t += step; L.now += step; L.by += step; return step; // it only ever grows and is never set back, so nobody jumps when the talk is over
}
// The hero as they are drawn: a blow that was under way when somebody began to speak is brought to its end in the picture, and not shown a second time afterwards.
function drawnHero(p, w) { if (!(p.atkT >= 0) || !LIVE.by || LIVE.swing !== p.swingId) return p; const t = p.atkT + LIVE.by; return Object.create(p, { atkT: { value: t > attackDuration(w) ? -1 : t } }); }
// Who speaks now, and where their eyes are: metres, the height above the ground there (y) and in the world (up). me: whoever asks; nobody looks at themselves. Null: a voice from the radio, or nobody speaks.
function speakerAt(me) {
  const d = LIVE.on && G.dialogue, line = d && d.lines && d.lines[d.i], p = G.player; if (!line || !p) return null; const S = LIVE.p;
  const put = (x, y, z) => { S.set(x, y, z); S.up = y + hillAt(x, z); return S; }, figure = id => { const v = R.npcViews.find(q => q.npc.id === id && q.model.visible); if (!v) return null; const m = v.model, h = m.userData.head; if (h) { h.getWorldPosition(LIVE.h); return put(LIVE.h.x, LIVE.h.y, LIVE.h.z); } return put(m.position.x, (m.position.y || 0) + (m.userData.height || 1.7) * 0.9, m.position.z); };
  const one = who => { if (who === me) return null; if (who === 'hero') return R.hero && !G.kart ? put(p.x / PX, 1.6 + (p.lift || 0), p.y / PX) : null; if (who === 'aria' && R.aria && R.aria.visible) return put(R.aria.position.x, R.aria.position.y, R.aria.position.z); if (who === 'voss' && R.chair && R.chair.man && R.chair.g.parent && R.chair.g.visible) { R.chair.man.getWorldPosition(LIVE.h); return put(LIVE.h.x, LIVE.h.y + 1.25, LIVE.h.z); } if (who === 'lio' && LIO.V && LIO.V.visible) return put(LIO.x, 1.2 + (LIO.y || 0), LIO.z); return figure(who); };
  let s = one(line[0]); if (!s && me && line[0] === me) for (let i = d.i - 1; i >= 0 && !s; i--) if (d.lines[i][0] !== me) s = one(d.lines[i][0]); // whoever speaks looks at the one before
  return s && Math.hypot(s.x - p.x / PX, s.z - p.y / PX) < 14 ? s : null;
}
// The hero turns the head to whoever speaks, and if that is behind them the shoulders as well. Only in the picture: the way the hero faces (p.angle) belongs to the rules.
function heroListens(m, dt) {
  const u = m.userData, s = m.visible && !G.kart ? speakerAt('hero') : null, p = G.player; if (!s && !(u.gaze && (u.gaze.a || u.gaze.b))) return;
  if (s) lookTowards(m, s.x, s.up - hillAt(p.x / PX, p.y / PX), s.z, 0.85, dt); else lookTowards(m, 0, 0, 0, 0, dt);
}
function heroTurns(dt) {
  const L = LIVE, p = G.player, s = L.on && !G.kart && !(p.depth >= SWIM_DEPTH) && !(p.lift > 0.3) ? speakerAt('hero') : null; let want = 0;
  if (s) { const a = angleTo(p.angle, Math.atan2(s.z - p.y / PX, s.x - p.x / PX)); want = Math.sign(a) * Math.max(0, Math.abs(a) - 0.9); }
  if (!want && !L.turn) return 0; const k = s ? 3.5 : p.moving ? 14 : 5; L.turn = (L.turn || 0) + (want - (L.turn || 0)) * Math.min(1, dt * k); if (Math.abs(L.turn) < 0.003 && !want) L.turn = 0; return L.turn;
}
