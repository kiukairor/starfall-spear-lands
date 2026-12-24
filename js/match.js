// Football against the Cinders, four fire imps of the Ember Wastes. They have your space helmet, and they want to play for it. The
// helmet is the ball. Three goals win; nobody can lose more than a few minutes, and nobody can get stuck: after two lost games one
// goal is enough, and Dracofour may simply go and ask.
//   startMatch({ x, z, onEnd })   x, z: the middle of the pitch in metres; onEnd('won' | 'asked' | 'skipped')
//   matchOn()                     a game is running: no weapons, no wounds, everybody near is watching or asleep
//   matchHere()                   the imps stand on the pitch, playing or waiting for you
//   matchWhistle()                the key X
//   matchSkip()                   the Captain's key
//   prog.match = { won, lost }

const MATCH = { x: 88, z: 104, L: 10, W: 6.5, half: 1.6, high: 2.05, r: 0.3, secs: 120, wide: 160, last: 176, goals: 3, reach: 1.8 };
const MT = { mode: '' }; // '' · 'game' · 'between' (they won) · 'gift' (you won, here it comes) · 'ask' (he asks)
const matchOn = () => MT.mode === 'game' && MT.world === R.world;
const matchHere = () => !!MT.mode && MT.world === R.world;

// ---------- The game itself ----------
// Nothing in this part knows about pictures or sound, so that a test can play a thousand games in a second. Metres from the middle
// of the pitch; x runs to the goal of the imps. M.ev tells what happened: [name, detail].

const mtRnd = (a, b) => a + Math.random() * (b - a), mtLim = (v, a, b) => Math.max(a, Math.min(b, v));
function newMatch(o = {}) {
  const imp = (role, x, z) => ({ role, x, z, y: 0, vx: 0, vz: 0, a: Math.PI, spin: 0, fall: 0, stun: 0, dance: 0, wind: 0, cd: 0, dive: 0, dz: 0, scare: 0 }), lost = o.lost || 0;
  return {
    t: 0, phase: 'set', phT: 0, wait: o.wait ?? 3.4, score: [0, 0], need: lost >= 2 ? 1 : MATCH.goals, golden: false, lost, ev: [], idle: 0, jam: 0, dragged: 0, drag: 0,
    gw: [MATCH.half, MATCH.half + Math.min(3, lost) * 0.32], slow: Math.pow(0.85, lost) * (o.level || 1),
    b: { x: 0, y: MATCH.r, z: 0, vx: 0, vy: 0, vz: 0, fire: 0, by: '' }, me: { x: -3, z: 0, vx: 0, vz: 0, a: 0, hold: -1, want: 0, power: 0, kickT: 9 },
    imps: [imp('chief', 1.8, 0), imp('wing', 3.4, 2.6), imp('keeper', MATCH.L - 0.5, 0)],
    dog: o.dog ? { x: -MATCH.L + 0.7, z: 0, y: 0, a: 0, mode: 'keep', cd: 5, t: 0, nose: 0 } : null, cat: o.cat ? { x: -2, z: 2, a: 0, cd: 7, zap: 0, v: 0 } : null,
  };
}
function mtRun(q, x, z, sp, dt, soft = 7) { // run towards a point, with a small skid; what is left of the way comes back
  const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(sp, d * 5), k = Math.min(1, dt * soft);
  q.vx += (dx / d * v - q.vx) * k; q.vz += (dz / d * v - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; if (Math.hypot(q.vx, q.vz) > 0.4) q.a = Math.atan2(q.vz, q.vx); return d;
}
function mtHit(M, by, vx, vy, vz) { const b = M.b; b.vx = vx; b.vz = vz; b.vy = vy; if (b.y <= MATCH.r && vy > 0) b.y = MATCH.r + 0.02; b.by = by; M.idle = 0; }

function matchSim(M, dt, I) {
  const b = M.b, me = M.me, ev = M.ev; ev.length = 0; M.t += dt; M.phT += dt; const play = M.phase === 'play';
  me.vx = mtLim((I.x - me.x) / dt, -14, 14); me.vz = mtLim((I.z - me.z) / dt, -14, 14); me.x = I.x; me.z = I.z; me.a = I.a; me.kickT += dt; me.want -= dt;
  if (I.hold) me.hold = Math.min(0.6, Math.max(0, me.hold) + dt); else if (me.hold >= 0) { me.power = me.hold / 0.6; me.want = 0.4; me.kickT = 0; me.hold = -1; ev.push(['swing', me.power]); }
  if (M.phase === 'set') {
    b.vx = b.vy = b.vz = 0; b.x = b.z = 0; b.fire = 0; b.y = MATCH.r + Math.pow(Math.max(0, 1 - M.phT / Math.min(1.2, M.wait)), 2) * 5;
    if (M.phT > M.wait) { M.phase = 'play'; M.phT = 0; M.idle = M.jam = 0; ev.push(['kickoff']); }
  } else {
    const n = Math.ceil(Math.hypot(b.vx, b.vy, b.vz) * dt / 0.2) || 1; for (let i = 0; i < n && M.phase !== 'over'; i++) mtBall(M, dt / n);
    if (play) { mtMe(M, I); mtClock(M, dt); }
    if (M.phase === 'goal' && M.phT > 2.6) { if (Math.max(...M.score) >= M.need || M.golden) mtEnd(M); else { M.phase = 'set'; M.phT = 0; M.wait = 1.7; ev.push(['again']); } }
  }
  for (const q of M.imps) mtImp(M, q, dt); if (M.dog) mtDog(M, M.dog, dt, I); if (M.cat) mtCat(M, M.cat, dt);
  // Your shoulder: whoever is in the way turns round once or twice and has to think about it.
  for (const q of M.imps) {
    const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz) || 0.01; if (I.dash && d < 1.2 && q.spin <= 0 && q.fall <= 0) { q.spin = 1; q.wind = 0; q.dance = 0; q.vx = dx / d * 6.5; q.vz = dz / d * 6.5; ev.push(['spin', q]); if (Math.hypot(b.x - q.x, b.z - q.z) < 1 && b.fire <= 0) mtHit(M, 'me', Math.cos(me.a) * 5, 2.4, Math.sin(me.a) * 5); }
    if (d < 0.62) { q.x = me.x + dx / d * 0.62; q.z = me.z + dz / d * 0.62; }
  }
  return ev;
}
function mtEnd(M, gift) { if (M.phase === 'over') return; M.phase = 'over'; M.phT = 0; M.won = gift || M.score[0] >= M.score[1]; M.ev.push(['over', M.won]); }
function mtClock(M, dt) {
  M.idle += dt; const b = M.b, still = Math.hypot(b.vx, b.vz) < 0.8 && (Math.abs(b.z) > MATCH.W - 1 || Math.abs(b.x) > MATCH.L - 1); M.jam = still ? M.jam + dt : Math.max(0, M.jam - dt * 2);
  if (M.idle > 7 || M.jam > 3.5) { M.idle = M.jam = 0; b.y = Math.max(b.y, 0.6); mtHit(M, 'referee', -b.x / 1.15, 7.4, -b.z / 1.15); M.ev.push(['throwin']); }
  if (M.t > MATCH.secs && !M.golden) { if (M.score[0] !== M.score[1]) return mtEnd(M); M.golden = true; M.ev.push(['golden']); }
  if (M.t > MATCH.wide) { M.gw[0] = Math.min(2.4, M.gw[0] + dt * 0.05); M.gw[1] = Math.min(5, M.gw[1] + dt * 0.25); } // the posts get tired, too
  if (M.t > MATCH.last) mtEnd(M, true); // the referee has had enough and points at you
}
function mtBall(M, dt) {
  const b = M.b, r = MATCH.r, { L, W, high } = MATCH; b.fire = Math.max(0, b.fire - dt); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= 13 * dt;
  if (b.y < r) { b.y = r; if (b.vy < -1.6) { M.ev.push(['bounce', -b.vy]); b.vy *= -0.56; } else b.vy = 0; const s = Math.hypot(b.vx, b.vz), k = s > 0 ? Math.max(0, s * Math.exp(-0.55 * dt) - 0.8 * dt) / s : 0; b.vx *= k; b.vz *= k; }
  if (Math.abs(b.z) > W - r) { const s = Math.sign(b.z); b.z = s * (W - r); if (b.vz * s > 0) { if (b.vz * s > 2) M.ev.push(['stone', b.vz * s]); b.vz *= -0.72; } }
  const s = Math.sign(b.x) || 1, w = M.gw[s < 0 ? 0 : 1];
  if (M.phase !== 'goal') for (const e of [-1, 1]) { const dx = b.x - s * L, dz = b.z - e * w, d = Math.hypot(dx, dz) || 0.01, m = r + 0.15; if (d < m && b.y < high + 0.3) { const vn = (b.vx * dx + b.vz * dz) / d; b.x = s * L + dx / d * m; b.z = e * w + dz / d * m; if (vn < 0) { b.vx -= 1.75 * vn * dx / d; b.vz -= 1.75 * vn * dz / d; M.ev.push(['post', -vn]); } } }
  if (Math.abs(b.x) > L - r) {
    const inside = Math.abs(b.z) < w && b.y < high;
    if (!inside && M.phase !== 'goal') { b.x = s * (L - r); if (b.vx * s > 0) { if (b.vx * s > 2) M.ev.push(['stone', b.vx * s]); b.vx *= -0.72; } }
    else if (M.phase === 'play' && Math.abs(b.x) > L + 0.12) { const us = s > 0; M.score[us ? 0 : 1]++; M.phase = 'goal'; M.phT = 0; if (!us) { M.slow *= 0.9; M.imps[0].dance = 5.6; M.imps[1].dance = 2.2; M.imps[2].dance = 2.4; } M.ev.push(['goal', us, b.by]); }
    if (Math.abs(b.x) > L + 0.95) { b.x = s * (L + 0.95); b.vx *= -0.12; b.vz *= 0.3; if (b.vy > 0) b.vy = 0; }
    if (M.phase === 'goal' && Math.abs(b.x) > L) b.z = mtLim(b.z, -w + r, w - r);
  }
}
function mtMe(M, I) {
  const b = M.b, me = M.me, dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz) || 0.01, sp = Math.hypot(me.vx, me.vz), wide = I.wide || 0.45;
  if (me.want > 0 && d < MATCH.reach + wide - 0.45 && b.y < 2.4) { // a kick goes where you look; a kick that is nearly right is right
    me.want = 0; let a = me.a; const own = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))), gz = mtLim(b.z + Math.tan(mtLim(a, -1.2, 1.2)) * (MATCH.L - b.x), -M.gw[1] * 0.72, M.gw[1] * 0.72), to = Math.atan2(gz - b.z, MATCH.L + 0.4 - b.x), off = Math.atan2(Math.sin(to - a), Math.cos(to - a));
    if (Math.abs(off) < 0.7) a += off * 0.8; else if (own < 0.8 && b.x < 2) a = Math.PI + (Math.sin(a) > 0 ? -0.9 : 0.9); // never by accident into your own goal
    const v = 9.5 + 7 * me.power; mtHit(M, 'me', Math.cos(a) * v, 1.2 + 4.1 * me.power, Math.sin(a) * v); M.ev.push(['kick', me.power]); return;
  }
  if (d < wide + MATCH.r && b.y < 1.7) { // run into it, and it rolls ahead of you
    const nx = dx / d, nz = dz / d; b.x = me.x + nx * (wide + MATCH.r); b.z = me.z + nz * (wide + MATCH.r); M.idle = 0; if (b.by !== 'me') b.by = 'me';
    if (sp > 0.8) { let ux = nx * 0.4 + me.vx / sp, uz = nz * 0.4 + me.vz / sp; if (ux < 0 && b.x < -MATCH.L + 4.5 && Math.abs(b.z) < M.gw[0] + 1) { ux *= 0.25; uz += Math.sign(b.z || 1) * 0.6; } const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; // not into your own goal
      const v = sp * 1.2 + 0.5; if (b.vx * ux + b.vz * uz < v) { b.vx = ux * v; b.vz = uz * v; if (b.y <= MATCH.r + 0.01) b.vy = Math.min(1.6, sp * 0.16); M.ev.push(['touch', v]); } }
  }
}
function mtImp(M, q, dt) {
  const b = M.b, { L, W } = MATCH, base = 4.7 * M.slow; for (const k of ['spin', 'fall', 'stun', 'dance', 'cd', 'scare']) q[k] = Math.max(0, q[k] - dt);
  if (q.y > 0 || q.vy > 0) { q.y += q.vy * dt; q.vy -= 12 * dt; if (q.y <= 0) { q.y = 0; q.vy = 0; } }
  const slide = () => { q.x += q.vx * dt; q.z += q.vz * dt; const k = Math.exp(-3 * dt); q.vx *= k; q.vz *= k; q.x = mtLim(q.x, -L + 0.4, L + 0.6); q.z = mtLim(q.z, -W + 0.4, W - 0.4); };
  if (q.spin > 0) { q.a += dt * 16; return slide(); } if (q.fall > 0 || q.stun > 0) return slide();
  if (M.phase === 'over') { q.vx *= 0.8; q.vz *= 0.8; return; }
  if (q.dance > 0) { q.a += dt * 7; if (q.y <= 0) { q.y = 0.01; q.vy = 2.6; } q.vx = q.vz = 0; return; }
  if (M.phase === 'set' || M.phase === 'goal') { if (M.phase === 'goal' && M.phT < 0.9) { q.a = Math.atan2(b.z - q.z, b.x - q.x); return; } const [x, z] = q.role === 'chief' ? [1.7, 0.25] : q.role === 'wing' ? [3.6, 2.7] : [L - 0.5, 0]; if (mtRun(q, x, z, base * 1.25, dt) < 0.3) q.a = Math.PI; return; }
  const dx = b.x - q.x, dz = b.z - q.z, d = Math.hypot(dx, dz) || 0.01;
  if (b.fire > 0 && d < 2.6) { if (!q.scare) { q.scare = 1.1; q.y = 0.01; q.vy = 3.6; M.ev.push(['scared', q]); } const s = Math.sign(q.z - b.z - b.vz * 0.15) || 1; mtRun(q, q.x + 0.4, q.z + s * 3, 5.6, dt, 12); q.z = mtLim(q.z, -W + 0.4, W - 0.4); return; } // it burns!
  if (q.role === 'keeper') return mtKeeper(M, q, dt, dx, dz, d, base);
  const mate = M.imps[q.role === 'chief' ? 1 : 0], dm = mate.spin + mate.fall + mate.stun + mate.dance > 0 ? 99 : Math.hypot(b.x - mate.x, b.z - mate.z), mine = d < dm - (q.on ? -0.8 : 0.4) || q.role === 'chief' && Math.abs(d - dm) < 0.4; q.on = mine;
  let ux = -L - b.x, uz = -b.z * 1.1; { const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; }
  for (const o of [M.me, b.x < -L + 4 ? null : M.dog]) if (o) { const ox = o.x - b.x, oz = o.z - b.z, f = ox * ux + oz * uz, c = oz * ux - ox * uz; if (f > 0.2 && f < 2.6 && Math.abs(c) < 1.1) { const t = (c > 0 ? -1 : 1) * 0.95 * (q.turn || 1), x = ux * Math.cos(t) - uz * Math.sin(t); uz = ux * Math.sin(t) + uz * Math.cos(t); ux = x; if (Math.abs(b.z) > W - 0.7 && b.z * uz > 0) q.turn = -(q.turn || 1); } } // round whoever stands in the way
  if (q.wind > 0) { // he takes aim. One can see it for almost half a second.
    q.wind -= dt; if (d < 1 && b.by === q.role) { b.vx *= 0.8; b.vz *= 0.8; } q.a = Math.atan2(uz, ux); q.vx *= 0.9; q.vz *= 0.9; if (q.wind > 0) return; q.cd = 1.8;
    if (d < 1.15 && b.y < 1.2) { const gz = mtRnd(-1.4, 1.4) * M.gw[0], v = mtRnd(8, 10.5) * Math.sqrt(M.slow), n = Math.hypot(-L - b.x, gz - b.z) || 1; mtHit(M, q.role, (-L - b.x) / n * v, mtRnd(0.6, 3.6), (gz - b.z) / n * v); M.ev.push(['impkick', q]); }
    else { q.fall = 1.1; q.vx = ux * 3; q.vz = uz * 3; M.ev.push(['whiff', q]); } // and hits the air
    return;
  }
  if (!mine) { mtRun(q, mtLim(b.x + 2.4, -L + 3, L - 2), mtLim(-Math.sign(b.z || 1) * 2.6, -W + 0.8, W - 0.8), base * 0.8, dt); return; }
  const ahead = -(dx * ux + dz * uz); // more than nothing: he stands on the wrong side of the ball
  if (ahead > 0.05) { const s = Math.sign(-dx * -uz + -dz * ux) || 1; mtRun(q, b.x - ux * 0.5 + -uz * s * 1.0, b.z - uz * 0.5 + ux * s * 1.0, base, dt); } else mtRun(q, b.x - ux * 0.35, b.z - uz * 0.35, base, dt);
  if (d < 0.85 && b.y < 1 && b.by === 'me' && q.cd <= 0 && Math.random() < dt * 5) { q.cd = 1.1; const v = mtRnd(4.5, 7), z = uz + mtRnd(-0.7, 0.7), n = Math.hypot(ux, z) || 1; mtHit(M, q.role, ux / n * v, mtRnd(0.6, 2.4), z / n * v); M.ev.push(['tackle', q]); return; } // a small foot, quickly
  if (d < 0.78 && b.y < 1.1 && ahead < 0.25 && q.cd < 1.3) {
    if (q.cd <= 0 && b.x < -L + 6.2) { q.wind = 0.45; b.vx *= 0.3; b.vz *= 0.3; b.by = q.role; M.idle = 0; M.ev.push(['wind', q]); return; }
    if (Math.random() < dt * 0.09) { q.fall = 1.4; q.vx = ux * 3.4; q.vz = uz * 3.4; mtHit(M, q.role, ux * 1.5, 4.4, uz * 1.5); M.ev.push(['trip', q]); return; } // over his own feet
    const v = base * 1.14; if (b.vx * ux + b.vz * uz < v) { b.vx = ux * v; b.vz = uz * v; } b.by = q.role; M.idle = 0;
  }
}
function mtKeeper(M, q, dt, dx, dz, d, base) {
  const b = M.b, { L } = MATCH, w = M.gw[1];
  if (M.drag > 0) { M.drag -= dt; mtRun(q, L - 0.2, w + 0.35, base * 1.6, dt); if (M.drag < 1.1) { M.gw[1] = Math.max(M.dragTo, w - dt * 0.55); q.a = -Math.PI / 2; } return; } // two goals down: he makes his goal smaller. Nobody is supposed to look.
  if (M.score[0] - M.score[1] >= 2 && !M.dragged && M.need > 1) { M.dragged = 1; M.drag = 2.0; M.dragTo = Math.max(1.15, w * 0.76); M.ev.push(['posts', q]); return; }
  const t = b.vx > 3 ? (L - 0.6 - b.x) / b.vx : 9, cross = b.z + b.vz * mtLim(t, 0, 1);
  if (t < 0.62 && t > 0 && !q.dive && Math.abs(cross) < w + 0.5 && b.by !== 'keeper') { q.dive = 0.75; q.seen = mtRnd(0.06, 0.26); q.dz = cross; }
  if (q.dive > 0) { q.dive -= dt; if (q.dive <= 0) q.dive = 0; q.seen -= dt; if (q.seen <= 0 && q.dive > 0.2) { const s = Math.sign(q.dz - q.z), v = Math.min(5.2 * M.slow, Math.abs(q.dz - q.z) * 9); if (q.y <= 0 && Math.abs(q.dz - q.z) > 0.5) { q.y = 0.01; q.vy = 2.4; M.ev.push(['dive', q]); } q.z += s * v * dt; q.side = s; } }
  else if (b.x > L - 3.2 && Math.hypot(b.vx, b.vz) < 3 && d < 3) mtRun(q, b.x + 0.2, b.z, base, dt); // comes out for a slow one
  else { mtRun(q, L - 0.5, mtLim(b.z * 0.42, -w + 0.35, w - 0.35), 2.5 * M.slow, dt); q.a = Math.atan2(dz, dx); }
  q.z = mtLim(q.z, -w - 0.4, w + 0.4); q.x = mtLim(q.x, L - 3.4, L - 0.25);
  if (Math.hypot(b.x - q.x, b.z - q.z) < 0.68 && b.y < 1.25 + q.y && b.by !== 'keeper') {
    if (Math.hypot(b.vx, b.vz) > 4) { mtHit(M, 'keeper', -Math.abs(b.vx) * 0.42 - 1.5, 2.6, mtRnd(-3, 3)); M.ev.push(['save', q]); } else { mtHit(M, 'keeper', -mtRnd(7, 9), 3.2, mtRnd(-5, 5)); M.ev.push(['impkick', q]); } q.cd = 0.6;
  }
  if (b.by === 'keeper' && q.cd <= 0) b.by = 'gone';
}
function mtDog(M, D, dt, I) { // your goalkeeper. He means well.
  const b = M.b, { L } = MATCH, w = M.gw[0]; D.cd = Math.max(0, D.cd - dt); D.t += dt; D.nose = Math.max(0, D.nose - dt);
  if (I.whistle) { if (M.phase === 'play' && D.mode === 'keep' && D.cd <= 0) { D.mode = 'go'; D.t = 0; M.ev.push(['whistle']); } else M.ev.push(['notyet', D.cd]); }
  const go = (x, z, v) => { const dx = x - D.x, dz = z - D.z, d = Math.hypot(dx, dz) || 0.01, s = Math.min(v * dt, d); D.x += dx / d * s; D.z += dz / d * s; if (d > 0.1) D.a = Math.atan2(dz, dx); return d; };
  if (D.mode === 'go') {
    const d = go(b.x - 0.3, b.z, 11.5); D.y += (Math.max(0.35, b.y) - D.y) * Math.min(1, dt * 6); D.v = 11.5;
    if (M.phase !== 'play') D.mode = 'back'; else if (d < 0.75 || D.t > 2.6) { b.x = D.x + 0.4; b.z = D.z; const gz = mtRnd(-1.18, 1.18) * M.gw[1], n = Math.hypot(L - b.x, gz - b.z) || 1; mtHit(M, 'dog', (L - b.x) / n * 14, mtRnd(1.4, 2.6) + (L - b.x) * 0.06, (gz - b.z) / n * 14); b.fire = 2; D.mode = 'back'; D.t = 0; D.cd = 12; D.a = Math.atan2(gz - b.z, L - b.x); M.ev.push(['header']); }
    return;
  }
  if (D.mode === 'back') { if (D.t > 0.7) { D.v = 6; if (go(-L + 0.7, 0, 6) < 0.3) { D.mode = 'keep'; D.a = 0; } } D.y += (0.5 - D.y) * Math.min(1, dt * 4); return; }
  D.y *= Math.exp(-6 * dt); const oops = b.by === 'me' && b.vx < 0 && b.x < -L + 5, tz = oops ? mtLim(b.z, -w, w) : mtLim(b.z * 0.4, -w * 0.5, w * 0.5); D.v = Math.abs(tz - D.z) > 0.2 ? oops ? 6 : 1.7 : 0; if (D.v) D.z += mtLim(tz - D.z, -D.v * dt, D.v * dt); // your own mistakes he sees coming
  D.x += (-L + 0.7 - D.x) * Math.min(1, dt * 3); D.a = Math.atan2(b.z - D.z, b.x - D.x);
  if (Math.hypot(b.x - D.x, b.z - D.z) < 0.85 && b.y < 1.35 && (D.nose <= 0 || oops) && M.phase === 'play' && b.by !== 'dog') { D.nose = 0.9; mtHit(M, 'dog', mtRnd(6.5, 8.5), 3, mtRnd(-3.5, 3.5)); M.ev.push(['nose']); }
  if (b.by === 'dog' && D.nose <= 0) b.by = 'gone';
}
function mtCat(M, C, dt) { // runs after the ball because it moves, and now and then somebody gets a shock
  const b = M.b, dx = b.x - C.x, dz = b.z - C.z, d = Math.hypot(dx, dz) || 0.01, v = d > 1.9 ? Math.min(7, (d - 1.5) * 3) : 0; C.cd -= dt; C.v = v; C.x += dx / d * v * dt; C.z += dz / d * v * dt; C.a = Math.atan2(dz, dx); C.x = mtLim(C.x, -MATCH.L + 0.5, MATCH.L - 0.5);
  if (C.cd <= 0 && M.phase === 'play') { const q = M.imps.find(e => e.role !== 'keeper' && e.spin + e.fall + e.stun + e.dance <= 0 && Math.hypot(e.x - C.x, e.z - C.z) < 3); if (q) { C.cd = 11; q.stun = 1.3; q.wind = 0; q.vx = q.vz = 0; M.ev.push(['zap', q]); } }
}

// ---------- What it looks like ----------

STANCES.mtCheer = { idle: [[0.3, 0.86, 0.1], [0, 0.4, 0.9]], run: [[0.34, 0.84, 0.1], [0, 0.4, 0.9]], wind: [[0.3, 0.86, 0.1], [0, 0.4, 0.9]], hit: [[0.3, 0.86, 0.1], [0, 0.4, 0.9]], both: true };
STANCES.mtKeep = { idle: [[0.85, -0.05, 0.4], [0, 0.5, 0.86]], run: [[0.8, -0.2, 0.4], [0, 0.5, 0.86]], wind: [[0.3, 0.9, 0.1], [0, 0.4, 0.9]], hit: [[0.3, 0.9, 0.1], [0, 0.4, 0.9]], both: true };
STANCES.mtSorry = { idle: [[-0.28, -0.72, 0.3], [0, 0, 1]], run: [[-0.2, -0.7, 0.3], [0, 0, 1]], wind: [[-0.28, -0.72, 0.3], [0, 0, 1]], hit: [[-0.28, -0.72, 0.3], [0, 0, 1]], both: true };
const MT_BLUE = '#4ab8ff', MT_RED = '#ff7a2a', MT_ON = [MT_BLUE, MT_RED].map(c => new THREE.Color(c).multiplyScalar(1.7));

// A bone or a rope: a tube along points that gets thinner from r0 to r1.
function mtTube(pts, r0, r1, n = 18, m = 7) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, m), q = g.attributes.position, o = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const t = i / n, r = mix(r0, r1, t) * (1 + 0.22 * Math.exp(-Math.pow((t - 0.02) * 9, 2))); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; v.fromBufferAttribute(q, k).sub(o).multiplyScalar(r).add(o); q.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return g;
}
// The goal: ribs of something large, set up in the ash, with a net of old rope. x goes into the goal, z across it.
function mtGoal(ours) {
  const g = new THREE.Group(), bone = [], rope = [], cloth = [], H = MATCH.half, rib = (s, x, k) => [[x, -0.1, s * H * k], [x - 0.03, 0.85 * k, s * H * 1.13 * k], [x + 0.03, 1.65 * k, s * H * 0.84 * k], [x + 0.1, 2.2 * k, s * H * 0.3 * k], [x + 0.13, 2.36 * k, 0]];
  const cage = [[0, 1], [0.42, 0.9], [0.82, 0.74], [1.15, 0.54]]; for (const s of [-1, 1]) cage.forEach(([x, k], i) => bone.push(mtTube(rib(s, x, k), i ? 0.062 : 0.125, i ? 0.03 : 0.06, 18, i ? 6 : 9)));
  bone.push(mtTube([[-0.05, 2.36, 0], [0.5, 2.2, 0], [0.95, 1.75, 0], [1.3, 1.1, 0], [1.36, 0.2, 0]], 0.09, 0.05, 16, 7)); for (let i = 0; i < 9; i++) { const t = i / 8; bone.push(placed(new THREE.SphereGeometry(0.105 - t * 0.03, 7, 5), 0.04 + t * 1.2, 2.42 - 1.15 * t * t - 0.12 * t, 0, 0, 0, 0.5 + t, 0.7, 1.25, 1)); }
  const at = (s, x, k, y) => { const w = y < 0.85 * k ? mix(1, 1.13, y / (0.85 * k)) : mix(1.13, 0.3, Math.pow((y - 0.85 * k) / (1.35 * k), 1.6)); return [x, y, s * H * k * Math.max(0.2, w)]; };
  for (const h of [0.25, 0.6, 0.95, 1.3, 1.65]) for (const s of [-1, 1]) { const line = cage.filter(c => h < 2.1 * c[1]).map(([x, k], i) => { const p = at(s, x, k, h * (1 - 0.1 * i)); p[1] -= i % 2 ? 0.05 : 0; return p; }); if (h < 1.1) line.push([1.36, h * 0.72, 0]); if (line.length > 1) rope.push(mtTube(line, 0.012, 0.012, 12, 4)); }
  for (const s of [-1, 1]) for (const x of [0.2, 0.62, 1.0]) rope.push(mtTube([at(s, x, 1 - x * 0.32, 0.02), at(s, x, 1 - x * 0.32, 0.8), at(s, x, 1 - x * 0.32, 1.35)], 0.011, 0.011, 8, 4));
  // Somebody's head keeps watch on top, and rags in the colour of the team hang from the ribs.
  if (!ours) { bone.push(placed(new THREE.SphereGeometry(0.24, 14, 10), -0.02, 2.62, 0, 0, 0, 0.1, 1.1, 0.92, 0.95), placed(new THREE.BoxGeometry(0.2, 0.16, 0.24), -0.24, 2.5, 0, 0, 0, 0.2)); for (const s of [-1, 1]) bone.push(mtTube([[0, 2.72, s * 0.18], [0.02, 2.86, s * 0.42], [-0.1, 3.08, s * 0.5]], 0.07, 0.008, 9, 7)); }
  for (const [s, y] of [[-1, 0.95], [1, 1.15], [1, 1.7], [-1, 1.75]]) { const p = at(s, 0, 1, y); for (let i = 0; i < 2; i++) for (const back of [0, Math.PI]) cloth.push(placed(new THREE.PlaneGeometry(0.13, 0.5 + i * 0.14, 2, 5).rotateY(back), p[0] - 0.12 - i * 0.03, p[1] - 0.2, p[2], 0.1 * s, Math.PI / 2 + 0.3 * i, 0.12 * (i ? -1 : 1))); cloth.push(placed(new THREE.TorusGeometry(0.13, 0.03, 5, 12), p[0], p[1] + 0.05, p[2], Math.PI / 2, 0, 0)); }
  const B = mesh(mergeAll(bone), mat('#cdbfa2', { rough: 0.8, tex: 'stone' }), 0, 0, 0, g), N = mesh(mergeAll(rope), mat('#8a745a', { rough: 1 }), 0, 0, 0, g); N.castShadow = false; B.receiveShadow = true; mesh(mergeAll(cloth), mat(ours ? '#2f7fc4' : '#c8481c', { rough: 0.95 }), 0, 0, 0, g);
  if (!ours) for (const s of [-1, 1]) mesh(sphere(0.05, 8, 6), neon('#ff8a2a'), -0.22, 2.66, s * 0.1, g).castShadow = false; return packTown(g);
}
// Your space helmet. They have drawn a face on it.
function mtBallMesh() {
  const g = new THREE.Group(), w = mat('#e9e4d6', { rough: 0.42 }), r = MATCH.r; mesh(geo('mt-shell', () => new THREE.SphereGeometry(r, 26, 18)), w, 0, 0, 0, g);
  mesh(geo('mt-visor', () => new THREE.SphereGeometry(r * 1.035, 24, 12, Math.PI * 0.12, Math.PI * 0.76, 1.0, 1.15)), mat('#16202c', { rough: 0.15 }), 0, 0, 0, g); const rim = mesh(geo('mt-rim', () => new THREE.TorusGeometry(r * 0.62, 0.032, 8, 24)), mat('#8f9aa3', { rough: 0.35, metal: true }), 0, -r * 0.8, 0, g); rim.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const e = mesh(geo('mt-ear', () => new THREE.CylinderGeometry(0.075, 0.085, 0.06, 14)), mat('#4ab8ff', { rough: 0.5 }), s * r * 0.98, 0.03, 0, g); e.rotation.z = Math.PI / 2; mesh(sphere(0.034, 8, 6), neon('#ffe9c0'), s * 0.085, 0.05, r * 1.0, g).scale.set(1, 1.35, 0.5); }
  const smile = mesh(geo('mt-smile', () => new THREE.TorusGeometry(0.105, 0.014, 5, 16, Math.PI * 0.86)), neon('#ffe9c0'), 0, 0.005, r * 1.0, g); smile.rotation.set(0.1, 0, Math.PI + 0.22); mesh(geo('mt-band', () => new THREE.TorusGeometry(r * 0.985, 0.022, 6, 30)), mat('#c8481c', { rough: 0.6 }), 0, 0.005, 0, g).rotation.y = Math.PI / 2;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return packTown(g);
}
function mtLines() { // drawn with a stick, by somebody who had seen a football pitch once
  const S = 64, W = 22 * S, H = 15 * S, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), rnd = seededRandom(77), px = (u, v) => [(u + 11) * S, (v + 7.5) * S];
  { const g = x.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.54); g.addColorStop(0, 'rgba(74,60,56,0.55)'); g.addColorStop(0.72, 'rgba(62,50,48,0.42)'); g.addColorStop(1, 'rgba(52,42,40,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  for (let i = 0; i < 900; i++) { const [u, v] = px((rnd() - 0.5) * 20, (rnd() - 0.5) * 13), a = rnd() * TAU, l = 4 + rnd() * 34; x.strokeStyle = rnd() < 0.55 ? `rgba(58,44,40,${0.1 + rnd() * 0.16})` : `rgba(112,88,78,${0.08 + rnd() * 0.12})`; x.lineWidth = 1.5 + rnd() * 5; x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l * 0.5); x.stroke(); }
  const line = pts => { for (let k = 0; k < 2; k++) { x.strokeStyle = `rgba(140,92,66,${k ? 0.24 : 0.31})`; x.lineWidth = k ? 5 : 9; x.lineCap = 'round'; x.beginPath(); let first = true; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.35); for (let j = 0; j <= n; j++) { const [u, v] = px(mix(a[0], b[0], j / n) + (rnd() - 0.5) * 0.09, mix(a[1], b[1], j / n) + (rnd() - 0.5) * 0.09); if (first || rnd() < 0.03) x.moveTo(u, v); else x.lineTo(u, v); first = false; } } x.stroke(); } };
  const ring = (r, a0 = 0, a1 = TAU, cx = 0) => Array.from({ length: 26 }, (_, i) => { const a = mix(a0, a1 + 0.12, i / 25); return [cx + Math.cos(a) * r * (1 + 0.03 * Math.sin(a * 3)), Math.sin(a) * r]; });
  line([[-9.75, -6.25], [9.75, -6.25], [9.75, 6.25], [-9.75, 6.25], [-9.75, -6.25]]); line([[0, -6.2], [0.1, 6.2]]); line(ring(1.9)); for (const s of [-1, 1]) line([[s * 9.7, -2.7], [s * 7.2, -2.6], [s * 7.25, 2.7], [s * 9.7, 2.6]]);
  const [cu, cv] = px(0, 0); x.fillStyle = 'rgba(140,92,66,0.32)'; x.beginPath(); x.arc(cu, cv, 13, 0, TAU); x.fill(); // and a small portrait of the chief in the corner
  { const [u, v] = px(-7.9, 5.3); x.strokeStyle = 'rgba(140,92,66,0.28)'; x.lineWidth = 5; x.beginPath(); x.arc(u, v, 26, 0, TAU); x.moveTo(u - 20, v - 18); x.lineTo(u - 30, v - 44); x.lineTo(u - 6, v - 26); x.moveTo(u + 20, v - 18); x.lineTo(u + 30, v - 44); x.lineTo(u + 6, v - 26); x.moveTo(u - 10, v + 6); x.quadraticCurveTo(u, v + 18, u + 12, v + 5); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
function mtArrow() { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.beginPath(); x.moveTo(24, 256); x.lineTo(26, 74); x.lineTo(6, 74); x.lineTo(32, 6); x.lineTo(58, 74); x.lineTo(38, 74); x.lineTo(40, 256); x.fill(); return new THREE.CanvasTexture(c); }

// The pitch lies there from the beginning; whoever comes past early may wonder.
function buildPitch() {
  const g = new THREE.Group(), { L, W } = MATCH, rnd = seededRandom(911), P = { g, goals: [], world: R.world }; g.position.set(MATCH.x, 0, MATCH.z); R.world.add(g);
  const field = mesh(track(new THREE.PlaneGeometry(22, 15)), new THREE.MeshStandardMaterial({ map: mtLines(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0, 0.055, 0, g); field.rotation.x = -Math.PI / 2; field.castShadow = false; field.receiveShadow = true; field.renderOrder = 2;
  const spots = []; const row = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.72); for (let i = 0; i < n; i++) spots.push([mix(x0, x1, (i + 0.5) / n) + (rnd() - 0.5) * 0.12, mix(z0, z1, (i + 0.5) / n) + (rnd() - 0.5) * 0.12]); };
  for (const s of [-1, 1]) { row(-L, s * (W + 0.22), L, s * (W + 0.22)); row(s * (L + 0.2), -W, s * (L + 0.2), -MATCH.half - 0.7); row(s * (L + 0.2), MATCH.half + 0.7, s * (L + 0.2), W); }
  const rockG = lumpy(0.24, 0.3, 5, 1), hotG = lumpy(0.17, 0.34, 9, 1), rocks = [], hots = [], still = new THREE.Group(); g.add(still); // the stones have been in a volcano
  spots.forEach(([x, z], i) => { const s = 0.75 + rnd() * 0.6; dummy.position.set(x, 0.08 * s, z); dummy.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); dummy.scale.set(s * 1.15, s * 0.85, s); dummy.updateMatrix(); rocks.push(rockG.clone().applyMatrix4(dummy.matrix)); dummy.position.y = 0.17 * s; dummy.position.x += (rnd() - 0.5) * 0.08; dummy.scale.setScalar(s * 0.78); dummy.updateMatrix(); hots.push(hotG.clone().applyMatrix4(dummy.matrix)); }); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0);
  mesh(mergeAll(rocks), mat('#54433e', { rough: 0.95, tex: 'stone' }), 0, 0, 0, still); mesh(mergeAll(hots), neon('#ff7a26'), 0, 0, 0, still).castShadow = false;
  for (const s of [-1, 1]) { const q = mtGoal(s < 0); q.position.x = s * L; q.rotation.y = s < 0 ? Math.PI : 0; g.add(q); P.goals.push(q); }
  // Three stones for you and three for them. One lights up for every goal.
  P.marks = new THREE.InstancedMesh(geo('mt-gem', () => new THREE.OctahedronGeometry(0.15)), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), 6); P.marks.frustumCulled = false; g.add(P.marks); const pillar = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (5.4 - i * 0.95), h = 0.95 + i * 0.16; pillar.push(placed(stoneBox(0.44, h, 0.36, 0.09, 40 + i + s), x, h / 2, -W - 1.0, 0.04, s * 0.2 + i * 0.3, 0.05 * (i - 1))); const at = (s > 0 ? 3 : 0) + i; dummy.position.set(x, h + 0.16, -W - 1.0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1.5, 1); dummy.updateMatrix(); P.marks.setMatrixAt(at, dummy.matrix); P.marks.setColorAt(at, mtDark); dummy.scale.setScalar(1); }
  mesh(mergeAll(pillar), mat('#2a2526', { rough: 0.95, tex: 'bark' }), 0, 0, 0, still); packTown(still);
  P.ball = mtBallMesh(); P.ball.position.set(0, MATCH.r, 0); g.add(P.ball); P.ring = mesh(geo('mt-ring', () => new THREE.RingGeometry(0.46, 0.49, 48).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, fog: false }), 0, 0.09, 0, g); P.ring.castShadow = false; P.ring.renderOrder = 4;
  P.arrow = mesh(geo('mt-arrow', () => new THREE.PlaneGeometry(0.8, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: mtArrow(), color: MT_BLUE, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), 0, 0.1, 0, g); P.arrow.castShadow = false; P.arrow.renderOrder = 4; P.arrow.visible = false;
  return (MT.pitch = P);
}

// The players. The chief wears a crown of bone, the keeper something on his hands that he is very proud of.
function mtFolk() {
  if (MT.folk) { for (const v of [...MT.folk, MT.ref]) if (v.parent !== R.scene) R.scene.add(v); return; }
  const make = type => { const v = makeEnemyModel(ENEMY_TYPES[type]); rimLight(v, { type: ENEMY_TYPES[type] }); v.rotation.order = 'YXZ'; v.userData.rig = Object.assign({}, v.userData.rig); v.userData.was = v.userData.rig.stance; R.scene.add(v); return v; };
  MT.folk = ['chief', 'wing', 'keeper'].map(() => make('imp')); MT.ref = make('magma_brute'); MT.folk.forEach((v, i) => { v.userData.rig.gait = 1.5; const B = v.userData.bones; if (!B) return;
    if (i === 0) { const c = new THREE.Group(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, t = mesh(geo('mt-tooth', () => new THREE.ConeGeometry(0.035, 0.17, 5)), mat('#e8dcc0', { rough: 0.7 }), Math.sin(a) * 0.13, 0.05, Math.cos(a) * 0.13, c); t.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); } const r = mesh(geo('mt-crown', () => new THREE.TorusGeometry(0.135, 0.024, 6, 18)), mat('#b8862e', { rough: 0.4, metal: true }), 0, -0.02, 0, c); r.rotation.x = Math.PI / 2; c.position.set(0, mtTop(v), 0); c.rotation.z = 0.12; c.traverse(o => { o.castShadow = false; }); B.head.add(packTown(c)); }
    if (i === 1) { const s = mesh(geo('mt-scarf', () => new THREE.TorusGeometry(0.13, 0.05, 7, 18)), mat('#c8481c', { rough: 0.95 }), 0, -0.03, 0.01, B.head); s.rotation.x = Math.PI / 2; s.castShadow = false; }
    if (i === 2) for (const h of [0, 1]) if (B['hand' + h]) { const m = mesh(geo('mt-mitt', () => lumpy(0.16, 0.12, 4, 2)), mat('#f0c040', { rough: 0.9 }), 0, -0.05, 0.02, B['hand' + h]); m.scale.set(1, 1.15, 0.7); m.castShadow = false; }
  });
  MT.fingers = [-0.16, 0, 0.16].map(x => { const f = mesh(geo('mt-finger', () => new THREE.CapsuleGeometry(0.06, 0.26, 4, 8)), new THREE.MeshBasicMaterial({ color: MT_RED }), x, 0, 0, MT.ref); f.visible = false; f.castShadow = false; return f; });
}
function mtTop(v) { const s = v.userData.sc, h = s && s.bones.find(b => b.name === 'head'); return h ? Math.max(0.16, (s.rig.height || 1.45) - h.p[1] - 0.06) : 0.25; }

// ---------- What it sounds like ----------

const mtS = f => { if (AUDIO.ctx && NATURE.out && !AUDIO.muted && AUDIO.ctx.state === 'running') f(); };
const mtPan = x => mtLim((x - (G.player.x / PX - MATCH.x)) * 0.09, -0.8, 0.8);
const mtCackle = (k = 1, up = 1, n = 5) => mtS(() => { for (let i = 0; i < n; i++) { const f = 620 * up * (1 + 0.09 * Math.sin(i * 2.3)); voice('sawtooth', f * 1.25, f * 0.82, 0.075, 0.05 * k, i * 0.095, 0, 0.004); voice('square', f * 2.1, f * 1.5, 0.05, 0.012 * k, i * 0.095, 0, 0.004); } });
const mtSquawk = (k = 1, up = 1) => mtS(() => { voice('sawtooth', 640 * up, 1500 * up, 0.16, 0.07 * k, 0, 0, 0.006); voice('sawtooth', 1450 * up, 700 * up, 0.22, 0.05 * k, 0.15, 0, 0.01); });
const mtSorry = (k = 1) => mtS(() => { voice('triangle', 720, 420, 0.5, 0.08 * k, 0, 0, 0.03); voice('triangle', 520, 300, 0.6, 0.07 * k, 0.45, 0, 0.03); });
const mtBonk = (k, p = 0) => mtS(() => { voice('sine', 340, 150, 0.16, 0.3 * k, 0, p, 0.002); voice('triangle', 910, 640, 0.07, 0.08 * k, 0, p, 0.002); hiss(0.05, 0.22 * k, 'bandpass', 1900, 900, 0, p, 1.2); }); // an empty helmet
const mtKnock = (k, p = 0) => mtS(() => { const f = 780 + Math.random() * 180; voice('triangle', f, f * 0.98, 0.35, 0.2 * k, 0, p, 0.002); voice('sine', f * 2.7, f * 2.7, 0.16, 0.08 * k, 0, p, 0.002); hiss(0.03, 0.2 * k, 'highpass', 2500, 1800, 0, p, 1); }); // bone, struck
const mtHorn = () => mtS(() => { for (const [f, w] of [[147, 0], [220, 0.02], [294, 0.05]]) { voice('sawtooth', f, f * 1.01, 1.1, 0.07, w, 0, 0.09); voice('square', f * 0.5, f * 0.5, 0.9, 0.03, w, 0, 0.09); } });
const mtCrowd = (k = 1) => { for (let i = 0; i < 5; i++) setTimeout(() => mtCackle(0.5 * k, 0.8 + Math.random() * 0.7, 3 + Math.floor(Math.random() * 4)), i * 130 + Math.random() * 90); };

// ---------- A match in the world ----------

const matchLost = () => ((G.prog.match || {}).lost || 0);
const mtAt = (x, z) => [(MT.cx + x) * PX, (MT.cz + z) * PX];
function startMatch(o = {}) {
  if (!R.world || !G.player) return; mtFolk(); MT.world = R.world; MT.cx = o.x ?? MATCH.x; MT.cz = o.z ?? MATCH.z; if ('onEnd' in o || !MT.onEnd) MT.onEnd = o.onEnd; MT.mode = 'game'; MT.t = 0; MT.away = 0; MT.whistled = false; MT.said = MT.said || {};
  const p = G.player, dog = typeof kilnAge === 'function' && kilnAge() > 0, cat = typeof buddyState === 'function' && buddyState().zap === 4, level = challenge() === CHALLENGE.gentle ? 0.86 : challenge() === CHALLENGE.breaker ? 1.16 : 1, lost = Math.max(MT.lost || 0, 0);
  const M = MT.M = newMatch({ lost, dog, cat, level, wait: lost ? 2.6 : 4.2 }); M.me.x = p.x / PX - MT.cx; M.me.z = p.y / PX - MT.cz; if (MT.pos) M.imps.forEach((q, i) => Object.assign(q, { x: MT.pos[i][0], z: MT.pos[i][1] })); else M.imps.forEach((q, i) => { q.x += 1.5; q.z += (i - 1) * 0.8; });
  if (dog) { dragonTo('match', { x: DG.x, z: DG.z, y: DG.y }); Object.assign(M.dog, { x: mtLim(DG.x - MT.cx, -14, 14), z: mtLim(DG.z - MT.cz, -10, 10), y: DG.y, mode: 'back', t: 1 }); } if (cat) { buddyTo('match', p.x - 60, p.y + 30); M.cat.x = p.x / PX - MT.cx - 1.5; M.cat.z = p.y / PX - MT.cz + 1; }
  mtClear(); p.bufAtk = 0; G.combatT = 0; AIM.fire = false; MT.press = false; mtStamp(); mtHud(true);
  if (!lost) { banner('Three goals win', 'You and Dracofour against the Cinders'); setTimeout(() => { if (matchOn()) lesson('match', `Run into the ball to push it. Click to kick, hold to kick harder. SHIFT bumps them. ${K('x')} calls Dracofour.`, 11); }, 1200); if (!MT.said.start) { MT.said.start = 1; mtSays('start'); } }
  else banner(M.need === 1 ? 'The next goal wins' : 'Once more', `${K('x')} calls Dracofour`);
}
const MATCH_LINES = { start: ['aria', 'They want to play for it. Three goals win. Kick it through the ring of bones.'], first: ['aria', 'Goal! I have waited nine thousand years to say that.'], won: ['aria', 'You won! They are giving it back. It smells of imp.'], lost: ['aria', 'They won, and they are being very loud about it. Again?'] };
function mtSays(id) { const [who, text] = MATCH_LINES[id]; Voice.tell(who, text); }
// Whoever slept or walked near the pitch steps off it; nobody else plays.
function mtClear() {
  for (const e of G.enemies) { if (e.dead || e.storyBoss) continue; const x = e.x / PX - MT.cx, z = e.y / PX - MT.cz; if (Math.abs(x) > 12 || Math.abs(z) > 8.5) continue; let best = null, bd = 1e9; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, X = MT.cx * PX + Math.cos(a) * 15 * PX, Y = MT.cz * PX + Math.sin(a) * 10.5 * PX, d = dist(e.x, e.y, X, Y); if (d < bd && walkable(X, Y, e.r) && !blockedAt(X, Y, e.r)) { bd = d; best = [X, Y]; } } if (best) { e.x = best[0]; e.y = best[1]; e.wx = e.x; e.wy = e.y; } }
}
const mtNaps = e => matchOn() && !e.storyBoss && dist(e.x, e.y, MT.cx * PX, MT.cz * PX) < 27 * PX; // js/game.js asks before an enemy thinks
function mtStamp() { MT.stamp = 0.6; }
function matchWhistle() { if (matchOn()) MT.whistled = true; }
function matchSkip() { if (!matchHere()) return false; mtFinish('skipped'); return true; }

function mtFinish(result) {
  const f = MT.onEnd, st = G.prog.match || (G.prog.match = {}); MT.onEnd = null; if (result !== 'skipped') st.won = 1; MT.pos = null; MT.lost = 0; mtHud(false); mtFree(); MT.mode = st.won ? 'fans' : ''; MT.t = 0; if (MT.mode === 'fans') MT.fans = MT.M ? MT.M.imps.map(q => ({ x: q.x, z: q.z, a: q.a, vx: 0, vz: 0 })) : null; saveGame(); if (f) f(result);
}
function mtFree() { if (DG.mode === 'match') { DG.mode = ''; DG.y = Math.max(0, DG.y); } if (typeof BD !== 'undefined' && BD.mode === 'match') { const { x, y } = BD; BD.mode = ''; if (typeof buddyTo === 'function') buddyTo('follow', x, y); } }

function stepMatch(dt) {
  stepKickAbout(dt);
  if (MT.world !== R.world) { if (MT.mode) { MT.mode = ''; MT.onEnd = null; mtHud(false); } MT.world = R.world; MT.pos = null; MT.lost = 0; MT.said = {}; MT.M = null; MT.fans = null; MT.pitch = null; }
  if (G.planet.id !== 'pyra' && !MT.mode) return;
  const p = G.player, px = p.x / PX, pz = p.y / PX, M = MT.M; MT.t += dt; MT.stamp = Math.max(0, (MT.stamp || 0) - dt);
  if (!MT.mode) { if ((G.prog.match || {}).won && Math.hypot(px - MATCH.x, pz - MATCH.z) < 40) { MT.mode = 'fans'; MT.cx = MATCH.x; MT.cz = MATCH.z; mtFolk(); } return; }
  const far = Math.hypot(px - MT.cx, pz - MT.cz);
  if (MT.mode === 'game') {
    if (far > 32) { MT.mode = 'wait'; MT.pos = null; mtHud(false); mtFree(); toast('The imps sit down and wait for you.', '#ffb08a', 5000); return; }
    if (G.combatT > 0) G.combatT = 0; p.bufAtk = 0; const press = (AIM.fire || held(' ')) && !(G.dialogueGrace > 0), look = lookMode() ? R.cam.yaw : p.angle;
    const ev = matchSim(M, dt, { x: px - MT.cx, z: pz - MT.cz, a: look, hold: press, dash: p.dashT > 0, whistle: MT.whistled, wide: G.kart ? 0.95 : 0.45 }); MT.whistled = false; for (const e of ev) mtEvent(M, e);
    if (M.phase === 'over' && M.phT > 2.4) { MT.pos = M.imps.map(q => [q.x, q.z]); if (M.won) { MT.mode = 'gift'; MT.t = 0; mtHud(false); } else mtLostIt(); }
  } else if (MT.mode === 'wait') { if (far < 13) startMatch({}); }
  else if (MT.mode === 'between') mtBetween(dt, far);
  else if (MT.mode === 'gift') mtGift(dt, px - MT.cx, pz - MT.cz);
  else if (MT.mode === 'ask') mtAsk(dt, px - MT.cx, pz - MT.cz);
  else if (MT.mode === 'fans') mtFans(dt);
  if (MT.mode && MT.mode !== 'fans' && MT.mode !== 'wait') mtFriends(dt);
}
function mtLostIt() {
  const st = G.prog.match || (G.prog.match = {}); st.lost = (st.lost || 0) + 1; MT.lost = (MT.lost || 0) + 1; MT.mode = 'between'; MT.t = 0; mtHud(false); saveGame(); if (!MT.said.lost) { MT.said.lost = 1; mtSays('lost'); } if (MT.lost === 2) setTimeout(() => { if (MT.mode === 'between') toast(`Dracofour looks at the imps, and then at you. ${K('x')}: let him ask.`, '#ffb08a', 7000); }, 3500);
}
// They have it, and they pass it round, and the chief dances. Play again whenever you like.
function mtBetween(dt, far) {
  const M = MT.M, b = M.b, T = 1.15, k = Math.floor(MT.t / T), f = MT.t / T - k, A = M.imps[k % 3], B = M.imps[(k + 1) % 3]; M.imps.forEach((q, i) => { const a = i / 3 * TAU + 0.4; mtRun(q, Math.cos(a) * 2.3, Math.sin(a) * 2.3, 3, dt); if (Math.hypot(q.vx, q.vz) < 0.5) q.a = Math.atan2(-q.z, -q.x); q.dance = i === 0 && MT.t < 6 ? 1 : 0; if (q.dance) q.a += MT.t * 7; });
  b.x = mix(A.x, B.x, f); b.z = mix(A.z, B.z, f); b.y = MATCH.r + 0.35 + Math.sin(f * Math.PI) * 1.3; b.vx = (B.x - A.x) / T; b.vz = (B.z - A.z) / T; if (k !== MT.pass) { MT.pass = k; mtBonk(0.4, mtPan(b.x)); if (Math.random() < 0.3) mtCackle(0.5, 1 + Math.random() * 0.3, 4); }
  if (MT.lost >= 3 && MT.t > 3.2) { if (far < 15) { MT.mode = 'ask'; MT.t = 0; MT.did = {}; } return; } // three times is enough: Dracofour asks by himself
  if (far < 15 && !G.nearNpc && MT.lost < 3) { G.nearPlace = { kind: 'odd', text: MT.lost >= 2 ? `play again (the next goal wins)   ·   ${K('x')}: let Dracofour ask` : 'play again', use: () => { sfx('ui'); startMatch({}); } }; if (MT.lost >= 2 && MT.askNow) { MT.mode = 'ask'; MT.t = 0; MT.did = {}; } } MT.askNow = false;
}
function matchAsk() { if (matchHere() && MT.mode === 'between' && MT.lost >= 2) { MT.askNow = true; return true; } return false; } // X between two games
const mtOnce = (k, f) => { MT.did = MT.did || {}; if (!MT.did[k]) { MT.did[k] = 1; f(); } };
function mtHand(x, z, dt, text) { // the helmet comes to you
  const b = MT.M.b, dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 0.01, v = Math.min(9, d * 5 + 2) * dt; b.x += dx / d * Math.min(d, v); b.z += dz / d * Math.min(d, v); b.y += (1.75 - b.y) * Math.min(1, dt * 6);
  if (d < 0.35) { const [X, Y] = mtAt(b.x, b.z); burst(X, Y, '#bfe4ff', 26, 1.7); sfx('quest'); MT.gone = true; if (text) toast(text, '#ffe2a0', 6000, true); return true; } return false;
}
// The eyes of the player follow the joke, unless he turns away himself.
function mtLook(x, z, dt) { // x, z: on the pitch
  if (!lookMode() || !dt) return; const p = G.player, y = R.cam.yaw; if (MT.yaw !== undefined && Math.abs(Math.atan2(Math.sin(y - MT.yaw), Math.cos(y - MT.yaw))) > 0.004) MT.lookFree = 1.6; MT.lookFree = Math.max(0, (MT.lookFree || 0) - dt);
  if (!MT.lookFree) { const a = Math.atan2(MT.cz + z - p.y / PX, MT.cx + x - p.x / PX); R.cam.yaw = lerpAngle(y, a - 0.32, Math.min(1, dt * 2.6)); if (MT.px === p.x && MT.pz === p.y) p.angle = lerpAngle(p.angle, a, Math.min(1, dt * 5)); } MT.px = p.x; MT.pz = p.y; MT.yaw = R.cam.yaw;
}
function mtGift(dt, x, z) {
  const M = MT.M, C = M.imps[0], b = M.b; if (!MT.gone) mtLook(C.x, C.z, dt); for (const q of M.imps.slice(1)) mtRun(q, q.x > 0 ? 5 : 3, q.z, 1.5, dt);
  if (MT.t < 1.1) { mtRun(C, b.x, b.z, 4, dt); if (Math.hypot(C.x - b.x, C.z - b.z) < 0.7) MT.t = Math.max(MT.t, 1.1); return; }
  mtOnce('say', () => mtSays('won')); const d = Math.hypot(x - C.x, z - C.z);
  if (!MT.given) { if (d > 1.5) mtRun(C, x, z, 3.6, dt); else C.vx = C.vz = 0; C.a = Math.atan2(z - C.z, x - C.x); C.hold = 1; b.x = C.x + Math.cos(C.a) * 0.42; b.z = C.z + Math.sin(C.a) * 0.42; b.y = 1.05 + Math.sin(MT.t * 5) * 0.03; b.vx = b.vz = 0; if (d < 1.9 && MT.t > 2.4 || MT.t > 9) { MT.given = MT.t; mtSquawk(0.5, 0.8); } return; }
  C.hold = 0; if (!MT.gone) { if (mtHand(x, z, dt, '+200 credits, from a very small purse')) G.prog.gold += 200; } else if (MT.t - MT.given > 2.6) { MT.given = 0; MT.gone = false; MT.did = null; mtFinish('won'); }
}
function mtAsk(dt, x, z) { // he does not have to say much
  const M = MT.M, D = M.dog || (M.dog = { x: -4, z: 0, y: 0, a: 0, mode: 'keep', v: 0 }), b = M.b, t = MT.t; if (t < 7.2) mtLook(t < 3 ? D.x : 2.5, t < 3 ? D.z : 0, dt);
  if (t < 1.8) { const dx = -3.4 - D.x, dz = -D.z, d = Math.hypot(dx, dz) || 0.01, s = Math.min(d, 5 * dt); D.x += dx / d * s; D.z += dz / d * s; D.v = d > 0.2 ? 5 : 0; D.a = d > 0.2 ? Math.atan2(dz, dx) : 0; M.imps.forEach(q => { q.a = Math.atan2(D.z - q.z, D.x - q.x); q.vx = q.vz = q.dance = 0; }); b.x = 0; b.z = 0; b.y = Math.max(MATCH.r, b.y - dt * 4); b.vx = b.vz = 0; return; }
  D.v = 0; D.a = 0; mtOnce('roar', () => { dragonDo('roar', 'act', true, 0.1); dragonRoar(1.1); shakeCamera(9); const [X, Y] = mtAt(D.x + 1.6, D.z); sparks(X, Y, '#ffb04a', 26, 1, 1, 0, 1.6); flashLight(X, Y, '#ff9a3a', 5); });
  if (t < 4.6) { if (t > 2.4) M.imps.forEach((q, i) => { mtOnce('jump' + i, () => { q.y = 0.01; q.vy = 3.8; mtSquawk(0.8, 0.9 + i * 0.15); }); if (q.y > 0) { q.y += q.vy * dt; q.vy -= 12 * dt; } else { q.y = 0; mtRun(q, 13, (i - 1) * 3.4, 7, dt); } }); return; }
  M.imps.forEach((q, i) => { q.y = 0; q.sorry = 1; if (mtRun(q, 3.1 + i * 0.2, (i - 1) * 1.1, 2.0, dt) < 0.3) q.a = Math.PI; }); mtOnce('sorry', () => setTimeout(() => mtSorry(), 1500));
  if (t > 7.2 && !MT.gone) mtHand(x, z, dt, 'Dracofour only asked'); if (MT.gone && t > 10 || t > 16) { MT.gone = false; MT.did = null; M.imps.forEach(q => { q.sorry = 0; }); mtFinish('asked'); }
}
// Afterwards they are your supporters, on the rocks beside the pitch, with ash on their faces.
const MT_SEATS = [[-3.6, 7.9], [-2.2, 8.3], [-0.9, 7.8]];
function mtFans(dt) {
  if (!MT.fans) MT.fans = MT_SEATS.map(([x, z]) => ({ x, z, a: -Math.PI / 2, vx: 0, vz: 0 })); const x = G.player.x / PX - MT.cx, z = G.player.y / PX - MT.cz, d = Math.hypot(x, z - 7); if (d > 46) return; if (G.running && d < 16 && (MT.cheerT = (MT.cheerT || 2) - dt) <= 0) { MT.cheerT = 7 + Math.random() * 8; mtCackle(0.45, 1.1, 5); }
  MT.fans.forEach((q, i) => { q.y = 0; if (mtRun(q, MT_SEATS[i][0], MT_SEATS[i][1], 3.4, dt) < 0.25) q.a = Math.atan2(z - q.z, x - q.x); q.cheer = d < 16; if (q.cheer) q.y = Math.max(0, Math.sin(G.time * 7 + i * 1.9)) * 0.22; });
}
const MT_MOVES = { act: 1.6, happy: 2.4, sneeze: 1.5, roar: 1.8, bite: 0.7, tail_sweep: 1.0, scared: 2.2 }; // seconds a move is left alone
function mtFriends(dt) { // the simulation moves them; here they get their bodies and their clips
  const M = MT.M, D = M.dog, C = M.cat; if (D && DG.mode === 'match') { DG.x = MT.cx + D.x; DG.z = MT.cz + D.z; DG.y = Math.max(0, D.y); DG.a = lerpAngle(DG.a, Math.PI / 2 - D.a, Math.min(1, dt * 10)); if (!(DG.clipT < (MT_MOVES[DG.clip] || 0))) { const up = D.y > 0.25, legs = hasClip('run'); DG.pace = up ? 1.9 : D.v > 3 ? 1.4 : 1; if (up || D.v > 0.5 && !legs) { dragonClip('fly'); if (!up) DG.y = 0.3; } else dragonClip(D.v > 3 ? 'run' : D.v > 0.5 ? 'walk' : 'sit'); } }
  if (C && BD.mode === 'match') { BD.x = (MT.cx + C.x) * PX; BD.y = (MT.cz + C.z) * PX; BD.speed = (C.v || 0) * PX; BD.a = lerpAngle(BD.a, Math.PI / 2 - C.a, Math.min(1, dt * 10)); if (!BD.once) buddyClip(C.v > 1.6 ? 'run' : C.v > 0.1 ? 'walk' : 'idle'); }
}
function mtEvent(M, [name, a, by]) {
  const b = M.b, [X, Y] = mtAt(b.x, b.z), P = mtPan(b.x), q = a && a.role ? a : null, Q = q && mtAt(q.x, q.z);
  switch (name) {
    case 'swing': mtS(() => hiss(0.13, 0.1, 'bandpass', 500, 1500, 0, 0, 1)); break;
    case 'kick': mtBonk(0.7 + a * 0.5, P); burst(X, Y, '#c8b0a0', 5 + a * 9, 0.2); if (a > 0.6) { shakeCamera(2.5); shockwave(X, Y, 0.18); } break;
    case 'touch': if ((MT.touchT || 0) < G.time) { MT.touchT = G.time + 0.28; mtBonk(0.22, P); } break;
    case 'bounce': if (a > 2.2) mtBonk(Math.min(0.5, a * 0.06), P); break;
    case 'stone': mtKnock(Math.min(0.5, a * 0.05), P); sparks(X, Y, '#ff9a4a', 6, 0.3); break;
    case 'post': mtKnock(Math.min(1.2, a * 0.13), P); mtS(() => voice('triangle', 523, 520, 0.5, 0.08, 0.02, P, 0.002)); if (a > 5) toast(pick(['The ring of bones says no.', 'Clonk.', 'So close!']), '#e8dcc0', 1800); break;
    case 'kickoff': mtHorn(); break;
    case 'again': mtStamp(); break;
    case 'impkick': mtBonk(0.6, P); mtCackle(0.35, 1.2, 2); break;
    case 'wind': mtS(() => voice('sawtooth', 380, 900, 0.34, 0.045, 0, P, 0.04)); break;
    case 'tackle': mtBonk(0.35, P); mtCackle(0.4, 1.35, 3); break;
    case 'whiff': case 'trip': mtS(() => { voice('sine', 900, 170, 0.45, 0.13, 0, P, 0.01); voice('sine', 95, 45, 0.18, 0.35, 0.4, P, 0.003); }); puff(...Q, '#b8a090', 0.3); burst(...Q, '#a89080', 12, 0.15); break;
    case 'spin': mtSquawk(0.8, 1.1); sfx('thump', 0.5); shakeCamera(4); burst(...Q, '#ffc49a', 10, 0.8); break;
    case 'scared': mtSquawk(0.9, 1.25); break;
    case 'dive': mtS(() => voice('sawtooth', 500, 1300, 0.22, 0.04, 0, P, 0.02)); break;
    case 'save': mtBonk(0.7, P); mtCackle(0.6, 0.9, 4); burst(X, Y, '#ffd27a', 9, 0.8); break;
    case 'nose': mtBonk(0.5, P); dragonDo('tail_sweep', 'happy', true, 0.1); if (DG.act && DG.clip === 'happy') { DG.act.time = 0.5; DG.clipT = 0.5; } break;
    case 'whistle': if (typeof whistleTone === 'function') whistleTone(); else mtS(() => { voice('sine', 1500, 2300, 0.16, 0.12, 0, 0, 0.01); voice('sine', 2300, 1700, 0.26, 0.12, 0.17, 0, 0.01); }); break;
    case 'notyet': toast(a > 0.5 ? `Dracofour is getting his breath back (${Math.ceil(a)} s).` : 'Dracofour is on his way.', '#ffb08a', 1600); break;
    case 'header': dragonDo('bite', 'act', true, 0.08); if (DG.act && DG.clip === 'act') { DG.act.time = 0.7; DG.clipT = 0.7; } dragonRoar(0.35); mtBonk(1.1, P); sparks(X, Y, '#ffb04a', 24, 0.7, 1, 0, 1.4); flashLight(X, Y, '#ff9a3a', 5); shakeCamera(6); break;
    case 'zap': sparkAt(...Q, 0.9, 0.9); arc(BD.x, BD.y, ...Q); mtSquawk(0.7, 1.5); buddyClip('act', true); BD.fluff = 1.2; break;
    case 'posts': setTimeout(() => mtS(() => { for (let i = 0; i < 9; i++) hiss(0.1, 0.12, 'bandpass', 500 + i * 30, 380, i * 0.13, 0.6, 3); }), 700); setTimeout(() => { if (matchOn()) toast('The keeper is making his goal smaller. He thinks nobody is looking.', '#ffb08a', 4500); }, 1100); break;
    case 'throwin': mtStamp(); toast('The referee throws it back in.', '#c8b0a0', 1800); mtBonk(0.5, P); break;
    case 'golden': banner('The next goal wins'); mtHorn(); break;
    case 'goal': mtScored(M, a, by); break;
    case 'over': mtHorn(); if (a) { banner('You won!', `${M.score[0]} : ${M.score[1]}`); scoreCue('victory', { soft: true }); mtSorry(0.7); dragonClip('happy', true); if (M.cat && BD.mode === 'match') buddyClip('victory', true); } else { banner('The Cinders win', `${M.score[0]} : ${M.score[1]}`); mtCrowd(1); } break;
  }
}
function mtScored(M, us, by) {
  const b = M.b, [X, Y] = mtAt(b.x, b.z); MT.net = [us ? 1 : 0, 1]; MT.show = [us, M.score[us ? 0 : 1], 2.6]; shakeCamera(8); mtHorn(); flashLight(X, Y, us ? MT_BLUE : MT_RED, 7); sparks(X, Y, us ? '#8fd4ff' : '#ff9a4a', 36, 1.2, us ? -1 : 1, 0, 1.6); shockwave(X, Y, 0.5);
  if (us) { banner('Goal!', by === 'dog' ? 'Dracofour, with his head' : /chief|wing|keeper/.test(by) ? 'They did that themselves' : `${M.score[0]} : ${M.score[1]}`); mtS(() => [523, 659, 784, 1047].forEach((f, i) => voice('triangle', f, f, 0.5, 0.12, i * 0.08, 0, 0.01))); mtSorry(0.5); if (!MT.said.goal) { MT.said.goal = 1; setTimeout(() => { if (matchHere()) mtSays('first'); }, 700); } if (M.dog && by !== 'dog') dragonClip('happy', true); if (M.cat && BD.mode === 'match') buddyClip('victory', true); }
  else { banner('Goal for the Cinders', by === 'me' ? 'That was the wrong goal' : `${M.score[0]} : ${M.score[1]}`); mtCrowd(1); if (M.dog && hasClip('scared')) dragonClip('scared', true); if (M.cat && BD.mode === 'match') buddyClip('shake', true); } // he cannot look
}

// ---------- Every picture ----------

function viewMatch(dt) {
  viewKickAbout(dt);
  if (G.planet.id !== 'pyra') { if (MT.folk) for (const v of [...MT.folk, MT.ref]) v.visible = false; return; }
  if (!MT.pitch || MT.pitch.world !== R.world) buildPitch(); const P = MT.pitch, c = R.camera.position, near = Math.hypot(c.x - MATCH.x, c.z - MATCH.z), here = matchHere() && !!MT.M && MT.mode !== 'fans', M = MT.M; P.g.visible = near < 75; const t = G.time;
  if (here) P.g.position.set(MT.cx, 0, MT.cz); 
  // The ball rolls the way it goes.
  P.ball.visible = here && !MT.gone; P.ring.visible = here && MT.mode === 'game' && M.phase !== 'over'; P.arrow.visible = false;
  if (here) {
    const b = M.b, v = Math.hypot(b.vx, b.vz); P.ball.position.set(b.x, b.y, b.z); if (MT.mode === 'gift' || MT.mode === 'ask' && MT.t > 7) { P.ball.rotation.set(0, Math.PI / 2 - (M.imps[0].a || 0), 0); } else if (v > 0.05 && dt > 0) { mtV.set(b.vz / v, 0, -b.vx / v); mtQ.setFromAxisAngle(mtV, v * dt / MATCH.r * (b.y > 0.5 ? 0.6 : 1)); P.ball.quaternion.premultiply(mtQ); }
    if (dt > 0 && b.fire > 0) { const [X, Y] = mtAt(b.x, b.z); sparks(X, Y, '#ffa03a', 3, b.y, 0, 0, 0.5); puff(X, Y, '#ff7a1a', b.y); flashLight(X, Y, '#ff8a3a', 2.4); } else if (dt > 0 && v > 9 && Math.random() < 0.6) { const [X, Y] = mtAt(b.x, b.z); puff(X, Y, '#d8c0b0', b.y); }
    const me = M.me, d = Math.hypot(b.x - me.x, b.z - me.z), can = d < MATCH.reach && b.y < 2.4; P.ring.position.set(b.x, 0.09, b.z); P.ring.material.color.set('#ffc88a'); P.ring.material.opacity = can ? 0.45 : 0; P.ring.scale.setScalar(1 + (b.y - 0.3) * 0.25); // the ball is the sign: only a thin line when it is in reach
    if (MT.mode === 'game' && (can || me.hold >= 0) && M.phase === 'play') { P.arrow.visible = true; const k = Math.max(0, me.hold) / 0.6; P.arrow.position.set(b.x, 0.1, b.z); P.arrow.rotation.y = -me.a - Math.PI / 2; P.arrow.scale.set(0.8 + k * 0.5, 1, 1.4 + k * 3.2); P.arrow.material.color.set(k > 0.95 ? '#ffe08a' : MT_BLUE); P.arrow.material.opacity = me.hold >= 0 ? 0.95 : 0.4; }
    P.goals.forEach((g, i) => { g.scale.z = M.gw[i] / MATCH.half; const n = MT.net && MT.net[0] === i ? MT.net[1] : 0; g.scale.x = 1 + Math.sin(n * 14) * n * 0.22; }); if (MT.net && (MT.net[1] -= dt * 0.8) <= 0) MT.net = null;
    for (let i = 0; i < 6; i++) { const s = i < 3 ? 0 : 1, n = s ? 5 - i : 2 - i, on = M.score[s] > n, big = on ? 1.25 + 0.15 * Math.sin(t * 5) : 0.6; dummy.position.set((s ? 1 : -1) * (5.4 - (i % 3) * 0.95), 1.11 + (i % 3) * 0.16, -MATCH.W - 1.0); dummy.rotation.set(0, on ? t * 2 : 0, 0); dummy.scale.set(big, big * 1.5, big); dummy.updateMatrix(); P.marks.setMatrixAt(i, dummy.matrix); P.marks.setColorAt(i, on ? MT_ON[s] : mtDark); } dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); P.marks.instanceMatrix.needsUpdate = P.marks.instanceColor.needsUpdate = true;
  }
  if (!MT.folk) { mtHudView(); return; } const vis = matchHere() && near < 60;
  MT.folk.forEach((v, i) => { v.visible = vis; if (vis) { const q = MT.mode === 'fans' ? MT.fans && MT.fans[i] : M && M.imps[i]; if (q) mtPose(v, q, i, dt, t); else v.visible = false; } });
  mtReferee(dt, t, vis); if (vis || MT.shade) mtShadows(); mtHudView();
}
const mtQ = new THREE.Quaternion(), mtV = new THREE.Vector3(), mtDark = new THREE.Color('#70493a');
function mtPose(v, q, i, dt, t) {
  const u = v.userData, x = MT.cx + q.x, z = MT.cz + q.z, over = MT.mode === 'game' && MT.M.phase === 'over' || MT.mode === 'between', down = q.fall > 0, goal = MT.mode === 'game' && MT.M.phase === 'goal'; if (dt > 0) stepPhase(v, x * PX, z * PX);
  const sad = MT.mode === 'game' && MT.M.phase === 'over' && MT.M.won || q.sorry || goal && MT.M.score && MT.show && MT.show[0], glad = q.cheer || q.dance > 0 || MT.mode === 'between' && i === 0 || over && !sad || q.scare > 0 || q.hold; u.rig.stance = sad ? 'mtSorry' : glad ? 'mtCheer' : i === 2 && MT.mode === 'game' ? 'mtKeep' : u.was; u.rig.hunch = sad ? 0.5 : u.sc.rig.hunch; u.rig.nod = sad ? 0.55 : u.sc.rig.nod;
  if (u.arm && u.lastStance !== u.rig.stance) { u.lastStance = u.rig.stance; }
  q.show = lerpAngle(q.show ?? q.a, q.a, q.spin > 0 || q.dance > 0 ? 1 : Math.min(1, dt * 12)); v.position.set(x, q.y || 0, z); v.rotation.y = Math.PI / 2 - q.show; u.wind = q.wind > 0 ? easeIO(1 - q.wind / 0.45) * 0.6 : 0; animateSculpt(v, 0, t);
  const B = u.bones; if (q.wind > 0 && B.legU0) { B.legU0.rotation.x = 1.0; B.legL0.rotation.x = 1.1; } else if (q.cd > 1.55 && B.legU0) B.legU0.rotation.x = -1.3; // the leg goes back, and then forward
  let rx = 0, rz = 0; if (down) { const k = Math.min(1, Math.min(q.fall * 4, 1)); rx = 1.42 * k; v.position.y = 0.16 * k; if (B.legU0) { B.legU0.rotation.x = Math.sin(t * 17) * 0.5; B.legU1.rotation.x = -Math.sin(t * 17) * 0.5; } } if (q.dive > 0 && q.y > 0) rz = (q.side || 1) * 1.1 * Math.min(1, q.y * 3); if (q.dance > 0 && q.y > 0) rz = Math.sin(t * 9) * 0.25; if (q.stun > 0) { v.position.x += (Math.random() - 0.5) * 0.06; v.position.z += (Math.random() - 0.5) * 0.06; v.scale.set(1.12, 1.12, 1.12); if (dt > 0 && Math.random() < 0.2) puff(x * PX, z * PX, '#c8ffe8', 1.2); } else v.scale.setScalar(1);
  v.rotation.x = rx; v.rotation.z = rz; if (q.spin > 0 && dt > 0 && Math.random() < 0.3) puff(x * PX, z * PX, '#ffffa0', 1.4);
}
function mtReferee(dt, t, vis) {
  const v = MT.ref, u = v.userData; v.visible = vis && MT.mode !== 'fans'; for (const f of MT.fingers) f.visible = false; if (!v.visible) { MT.refIn = 0; return; } const M = MT.M, want = MT.mode === 'game' && M.phase === 'play' ? mtLim(M.b.x * 0.35, -2.2, 2.2) : 0; MT.rx = (MT.rx || 0) + (want - (MT.rx || 0)) * Math.min(1, dt * 0.9); const x = MT.cx + MT.rx, z = MT.cz - MATCH.W - 1.7; if (dt > 0) stepPhase(v, x * PX, z * PX);
  const S = MT.show, up = S && S[2] > 0; if (up) S[2] -= dt; u.rig.stance = up ? 'mtCheer' : u.was; u.wind = MT.stamp > 0 ? 0.6 : 0; const j = MT.stamp > 0 ? Math.sin((1 - MT.stamp / 0.6) * Math.PI) * 0.45 : 0; if (MT.lift > 0.02 && j <= 0.02) { shakeCamera(7); sfx('land', 0.7); burst(x * PX, z * PX, '#a89080', 18, 0.15); shockwave(x * PX, z * PX, 0.4); } MT.lift = j; v.position.set(x, j, z); v.rotation.y = Math.atan2(M.b.x - MT.rx, M.b.z + MATCH.W + 1.7); animateSculpt(v, 0, t);
  if (up) MT.fingers.forEach((f, i) => { f.visible = i < S[1]; f.material.color.set(S[0] ? MT_BLUE : MT_RED).multiplyScalar(1.5); f.position.set((i - (S[1] - 1) / 2) * 0.24, u.height + 0.62 + Math.sin(t * 6 + i) * 0.04, 0); });
}

// The shadows of the four players: simple limbs along their bones, all in one mesh. A shadow does not show the difference, and the match needs the time.
const MT_LIMBS = [['hips', 'chest', 0.13], ['chest', 'head', 0.12], ['head', 'head', 0.15], ['armU0', 'armF0', 0.05], ['armF0', 'hand0', 0.045], ['armU1', 'armF1', 0.05], ['armF1', 'hand1', 0.045], ['legU0', 'legL0', 0.07], ['legL0', 'foot0', 0.055], ['legU1', 'legL1', 0.07], ['legL1', 'foot1', 0.055], ['tail0', 'tail1', 0.04], ['tail1', 'tail2', 0.03]];
const mtUp = new THREE.Vector3(0, 1, 0), mtV1 = new THREE.Vector3(), mtV2 = new THREE.Vector3(), mtV3 = new THREE.Vector3();
function mtShadows() {
  const all = [...MT.folk, MT.ref]; let S = MT.shade; if (!S) { S = MT.shade = new THREE.InstancedMesh(geo('mt-limb', () => new THREE.SphereGeometry(1, 9, 7)), SHADE_BARE, all.length * MT_LIMBS.length); S.castShadow = true; S.frustumCulled = false; S.layers.set(2); S.userData.shade = true; for (const v of all) v.traverse(o => { if (o.isSkinnedMesh) o.castShadow = false; }); }
  if (S.parent !== R.scene) R.scene.add(S); let n = 0;
  for (const v of all) { const B = v.userData.bones; if (!v.visible || !B) continue; v.updateMatrixWorld(true); const fat = v === MT.ref ? 3.1 : 1.05;
    for (const [a, b, r] of MT_LIMBS) { if (!B[a] || !B[b]) continue; mtV1.setFromMatrixPosition(B[a].matrixWorld); mtV2.setFromMatrixPosition(B[b].matrixWorld); if (a === b) mtV2.y += 0.1 * fat; const d = mtV3.subVectors(mtV2, mtV1).length() || 0.01, R0 = r * fat; dummy.position.addVectors(mtV1, mtV2).multiplyScalar(0.5); dummy.quaternion.setFromUnitVectors(mtUp, mtV3.divideScalar(d)); dummy.scale.set(R0, d * 0.5 + R0 * 0.75, R0); dummy.updateMatrix(); S.setMatrixAt(n++, dummy.matrix); } }
  S.count = n; S.visible = n > 0; S.instanceMatrix.needsUpdate = true; dummy.quaternion.identity(); dummy.scale.setScalar(1);
}

// ---------- The score, the clock, and where the ball is ----------

function mtHud(on) {
  let el = $('match-hud'); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'match-hud'; el.innerHTML = '<div class="mt-row"><b>You</b><i></i><i></i><i></i><span></span><i class="them"></i><i class="them"></i><i class="them"></i><b>Imps</b></div><div class="mt-dog"><u></u><em></em></div>'; $('hud').appendChild(el); const a = document.createElement('div'); a.id = 'match-ball'; a.innerHTML = '<svg viewBox="-16 -16 32 32"><path d="M0-14L10 6L0 1L-10 6Z" fill="currentColor"/></svg>'; $('hud').appendChild(a); }
  document.body.classList.toggle('in-match', !!on); el.classList.toggle('hidden', !on); if (!on && $('match-ball')) $('match-ball').style.display = 'none'; MT.hud = '';
}
function mtHudView() {
  const el = $('match-hud'); if (!el || !matchOn()) return; const M = MT.M, left = Math.max(0, Math.ceil(MATCH.secs - M.t)), D = M.dog, cd = D ? Math.ceil(D.cd) : -1, key = [M.score, M.need, M.golden, left, cd, D && D.mode].join('|');
  if (key !== MT.hud) { MT.hud = key; const I = el.querySelectorAll('i'); I.forEach((e, i) => { const n = i < 3 ? i : 5 - i, need = M.need; e.style.display = n < need ? '' : 'none'; e.classList.toggle('on', M.score[i < 3 ? 0 : 1] > n); }); setText(el.querySelector('span'), M.golden || M.need === 1 ? 'next goal wins' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`); el.querySelector('.mt-dog').style.display = D ? '' : 'none'; if (D) { el.querySelector('u').style.width = `${(1 - Math.min(1, D.cd / 12)) * 100}%`; setText(el.querySelector('em'), D.cd > 0 ? 'Dracofour is catching his breath' : `${K('x')}  call Dracofour`); el.querySelector('.mt-dog').classList.toggle('ready', D.cd <= 0); } }
  const a = $('match-ball'), s = project(MT.cx + M.b.x, M.b.y, MT.cz + M.b.z), W = window.innerWidth, H = window.innerHeight, off = !s || s.x < 30 || s.x > W - 30 || s.y > H - 30 || s.y < 30; a.style.display = off && M.phase === 'play' ? 'block' : 'none'; if (!off) return; // an arrow at the edge when you have lost sight of it
  const c = R.camera, e = c.matrixWorld.elements, dx = MT.cx + M.b.x - c.position.x, dz = MT.cz + M.b.z - c.position.z, right = dx * e[0] + dz * e[2], fwd = -(dx * e[8] + dz * e[10]), an = Math.atan2(right, fwd); a.style.left = `${W / 2 + Math.sin(an) * Math.min(W * 0.42, 420)}px`; a.style.top = `${H / 2 - Math.cos(an) * H * 0.34}px`; a.style.transform = `translate(-50%, -50%) rotate(${an}rad)`;
}

// ---------- After the story: a ball by Mira's hens ----------
// Rags and string, for a kick-about. Run into it, or swing at it. The hens play in goal without knowing it.
const KB = { x: 27.5, z: 101.5, r: 0.24, b: null, world: null, swing: false, far: 0, said: 0 };
const kickAbout = () => G.planet.id === 'haven' && !G.prologue && storyOver();
function stepKickAbout(dt) {
  if (!kickAbout() || !R.world) return; const p = G.player, px = p.x / PX, pz = p.y / PX; if (KB.world !== R.world) { KB.world = R.world; KB.b = { x: KB.x, z: KB.z, y: KB.r, vx: 0, vy: 0, vz: 0 }; KB.far = 0; KB.mesh = null; }
  const b = KB.b, dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 0.01; if (d > 60 || d > 22 && Math.hypot(b.x - KB.x, b.z - KB.z) > 14) { KB.far += dt; if (KB.far > 4) KB.world = null; return; } // somebody tidies up when you are gone
  KB.far = 0; const hit = (a, v, up) => { b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = up; b.y = Math.max(b.y, KB.r + 0.02); mtBonk(Math.min(1, v * 0.07), clamp(dx * 0.1, -0.7, 0.7)); };
  if (p.atkT >= 0 && !KB.swing) { KB.swing = true; if (d < 2.1 && b.y < 2 && Math.abs(angleDiff(p.angle, Math.atan2(dz, dx))) < 1.2) { hit(p.angle, 8.5, 4.2); burst(b.x * PX, b.z * PX, '#e8dcc0', 8, 0.3); } } else if (p.atkT < 0) KB.swing = false;
  const wide = G.kart ? 1.15 : 0.55, sp = Math.hypot(p.vx || 0, p.vy || 0) / PX; if (d < wide && b.y < 1.4) { const v = G.kart ? Math.max(9, sp) : 5.6; hit(Math.atan2(dz, dx), v, G.kart ? 5 : 1.4); b.x = px + dx / d * wide; b.z = pz + dz / d * wide; }
  if (Math.hypot(b.vx, b.vz) < 0.02 && b.y <= KB.r && b.vy === 0) return;
  const n = Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.15) || 1, h = dt / n; for (let i = 0; i < n; i++) {
    const free = (x, z) => !blockedAt(x * PX, z * PX, KB.r * PX) && landD(x, z) < -0.3; if (free(b.x + b.vx * h, b.z)) b.x += b.vx * h; else b.vx *= -0.6; if (free(b.x, b.z + b.vz * h)) b.z += b.vz * h; else b.vz *= -0.6;
    b.vy -= 13 * h; b.y += b.vy * h; if (b.y < KB.r) { b.y = KB.r; if (b.vy < -1.6) { mtBonk(Math.min(0.4, -b.vy * 0.05), 0); b.vy *= -0.55; } else b.vy = 0; const s = Math.hypot(b.vx, b.vz), k = s > 0 ? Math.max(0, s * Math.exp(-0.7 * h) - 1.1 * h) / s : 0; b.vx *= k; b.vz *= k; }
    for (const q of HENS.list) { const u = b.x - q.x, w = b.z - q.z, l = Math.hypot(u, w) || 0.01; if (q.vote || l > 0.42 || b.y > 0.75) continue; const v = Math.hypot(b.vx, b.vz); b.x = q.x + u / l * 0.43; b.z = q.z + w / l * 0.43; b.vx = u / l * v * 0.75; b.vz = w / l * v * 0.75; if (v > 2 && !(q.y > 0)) { q.vy = 2.4; q.kx = -u / l; q.kz = -w / l; cluck(1.4, 1.3 + Math.random() * 0.4); if (KB.said < G.time) { KB.said = G.time + 14; toast(pick(['Saved! By a hen.', 'What a goalkeeper.', 'She says it was not in.']), '#ffd98a', 2600); } } }
  }
}
function viewKickAbout(dt) {
  if (!kickAbout() || !KB.b || KB.world !== R.world) return; const b = KB.b;
  if (!KB.mesh) { const g = new THREE.Group(); mesh(geo('kb-ball', () => new THREE.IcosahedronGeometry(KB.r, 2)), mat('#d8c49a', { rough: 0.95 }), 0, 0, 0, g); [['#3f7fb0', 0, 0], ['#c8582c', Math.PI / 2, 0], ['#e8dcc0', 0, Math.PI / 2]].forEach(([c, x, y]) => { mesh(geo('kb-band', () => new THREE.TorusGeometry(KB.r * 0.97, 0.034, 6, 26)), mat(c, { rough: 0.9 }), 0, 0, 0, g).rotation.set(x, y, 0); }); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); KB.mesh = packTown(g); R.world.add(KB.mesh); }
  const m = KB.mesh, v = Math.hypot(b.vx, b.vz); m.visible = Math.hypot(b.x - R.camera.position.x, b.z - R.camera.position.z) < 55; m.position.set(b.x, b.y, b.z); if (dt > 0 && v > 0.05) { mtV.set(b.vz / v, 0, -b.vx / v); mtQ.setFromAxisAngle(mtV, v * dt / KB.r); m.quaternion.premultiply(mtQ); }
}
