// EARTH, the jobs one does on foot (js/earthtale.js has the table and the talking): the bell, the cattle, the match on the roof.
// Each has rules of its own that know nothing about pictures (BellRules, HerdRules, CageRules), so a test can play them in node, and a
// small part that ties them to the hero. Nothing is counted on the screen. Nobody can fail for good.
//   earthHands(click)   true when a job takes Space, click or X for itself (js/friends.js asks)

const EJ = { bell: null, herd: null, cage: null, press: false, was: false, world: null, view: null };
const ejHold = () => !!(held(' ') || held('e') || AIM.fire) && !(G.dialogueGrace > 0) && !G.dialogue && !G.cine;
function earthHands(click) { if (EJ.cage) { if (!click) EJ.cage.whistle = true; return true; } if (EJ.bell && EJ.bell.near) return true; if (EJ.herd && !click) { EJ.herd.call = true; return true; } return false; }

// How much a job gives way by itself: nothing on the hardest level, a good deal on the easiest, and more for whoever comes back to it.
const softOf = id => (challenge() === CHALLENGE.breaker ? 0 : (challenge() === CHALLENGE.gentle ? 0.2 : 0) + 0.12 * jobHelp(id));

// ---------- The bell: one hundred and eight ----------
// The bell sways a little. Hold: the beam goes back. Let go: it swings, and meets the bell. Within a quarter of a second of the
// moment the bell comes towards it, it sings; outside of that it clanks. Three clean strokes wake it, the next four are answered.

const BELL_T = 4.4, BELL_FLY = 0.55, BELL_ALL = 7;
class BellRules {
  constructor(clean = 0, soft = 0) { this.soft = soft; this.t = 0; this.back = 0; this.fly = -1; this.clean = clean; this.poor = 0; this.row = 0; this.sway = 0.35; this.rest = 0; this.ev = []; this.pull = 0; this.over = false; }
  // how far the bell is from its nearest moment towards the beam, in seconds
  off(t = this.t) { const p = ((t / BELL_T) % 1 + 1) % 1; return (p < 0.5 ? p : p - 1) * BELL_T; }
  window() { return this.kind ? 1.2 : 0.25 + this.soft + Math.min(this.soft ? 1.8 : 0.35, this.row * (0.07 + this.soft * 0.4)); } // it forgives more, the oftener it went wrong; soft: on the easiest level, and for whoever comes back to it
  step(dt, hold) {
    const ev = this.ev; ev.length = 0; if (this.over) return ev; this.t += dt; this.rest = Math.max(0, this.rest - dt);
    if (this.fly >= 0) { this.fly += dt; this.back = Math.max(0, this.power * (1 - (this.fly / BELL_FLY) ** 2)); if (this.fly >= BELL_FLY) { this.fly = -1; this.back = 0; this.strike(); } return ev; }
    if (this.kind && this.back >= 1 && hold && Math.abs(this.off(this.t + BELL_FLY)) < 0.06 && (this.held = (this.held || 0) + dt) < 8) this.t -= dt; else if (!hold) this.held = 0; // on the kinder levels the bell waits at its nearest point until somebody lets go
    if (hold && this.rest <= 0) { if (this.back === 0) ev.push('draw'); this.back = Math.min(1, this.back + dt / 1.1); this.pull += dt; }
    else if (this.back > 0) { if (this.back < (this.soft ? 0.3 : 0.45)) { this.back = Math.max(0, this.back - dt * 1.4); this.pull = 0; } else { this.power = this.back; this.fly = 0; this.pull = 0; ev.push('go'); } }
    return ev;
  }
  strike() { const o = Math.abs(this.off()); this.rest = 1.6; this.sway = Math.min(1, this.sway + 0.2); if (o <= this.window() && this.power > (this.soft ? 0.3 : 0.55)) { this.clean++; this.row = 0; this.ev.push('sing'); if (this.clean >= BELL_ALL) this.over = true; } else { this.poor++; this.row++; this.ev.push('clank'); } }
}
const BELL_AT = () => { const q = earthPlaces().bell; return EARTH.bellAt || { x: q.x - 2.6, z: q.z + 2.2, a: 0 }; }; // Streets may move it through EARTH.bellAt (x, z, a), the beam hangs on the side of a
// A great bell: few partials that are not in tune with each other, the lowest beats slowly and lasts longest.
function greatBell(f, k = 1, pan = 0, when = 0, long = 11) { if (!AUDIO.ctx || !NATURE.out) return; for (const [r, v, d] of [[1, 0.5, 1], [1.006, 0.4, 0.95], [2.02, 0.34, 0.6], [2.76, 0.2, 0.42], [3.98, 0.12, 0.25], [5.4, 0.08, 0.14]]) voice('sine', f * r, f * r * 0.997, long * d, v * k, when, pan, 0.006); hiss(0.12, 0.14 * k, 'bandpass', 420, 200, when, pan, 1); }
function bellClank() { if (!AUDIO.ctx || !NATURE.out) return; voice('triangle', 310, 296, 0.5, 0.24, 0, 0, 0.002); voice('square', 947, 930, 0.16, 0.05, 0, 0, 0.002); hiss(0.1, 0.25, 'bandpass', 1500, 700, 0, 0, 1.4); }
const BELL_ANSWERS = [[98, 0.16, 0.7, 'cathedral', 'cathedral'], [392, 0.09, -0.2, 'fog', 'fog'], [784, 0.07, -0.8, 'necklace', 'ship'], [1175, 0.08, 0, 'sky', 'chapel']];
const bellOf = (who, k, pan) => typeof earthBell === 'function' && !!AUDIO.ctx && earthBell(who, k, pan); // the bells of js/score13.js, as soon as they are loaded
Object.assign(jobs.e_bell, {
  begin() { EJ.bell = new BellRules(Math.min(BELL_ALL - 1, earthProg().strokes || 0), softOf('e_bell')); EJ.bell.near = false; EJ.bell.say = 0; EJ.bell.kind = kindly(); }, reach: 45,
  left: () => (earthProg().strokes ? 'The bell is awake now. It waits for you.' : 'The bell waits for you.'),
  step(dt) {
    const B = EJ.bell; if (!B) return; const q = BELL_AT(), p = G.player, d = Math.hypot(p.x / PX - q.x, p.y / PX - q.z); B.near = d < 5.2 && !G.kart; if (!B.kind && guided() && (B.poor > 1 || B.pull > 12)) B.kind = true; /* Starbreaker with the guide on: after two clanks, or twelve seconds with the beam in the hands, the bell waits as on the other levels */ const ev = B.step(dt, B.near && ejHold()); if (B.near && B.back === 0 && !G.nearPlace) G.nearPlace = { kind: 'odd', hold: true, text: 'draw the beam back, and let go', use() { } };
    if (B.back > 0) { G.nearPlace = null; p.vx = p.vy = 0; const c = Math.cos(q.a || 0), s = Math.sin(q.a || 0), o = 2.62 + B.back * 0.95; p.x += ((q.x + c * o) * PX - p.x) * Math.min(1, dt * 9); p.y += ((q.z + s * o) * PX - p.y) * Math.min(1, dt * 9); p.angle = Math.atan2(-s, -c); if (B.fly < 0 && Math.random() < dt * 5) cageS(() => hiss(0.08, 0.05, 'bandpass', 260, 200, 0, 0, 6)); }
    for (const e of ev) { if (e === 'clank') { bellClank(); shakeCamera(1); if (!B.told) { B.told = 1; remark(EW.E161); } else if (B.row === 3 || B.row === 9) remark(EW.E160); }
      if (e === 'sing') { const n = B.clean; earthProg().strokes = n; bellOf('haru', 0.6 + n * 0.05) || greatBell(65.4, 0.5 + n * 0.05); shakeCamera(3); CROWD.up = 2.5; if (n > 3) { const a = BELL_ANSWERS[n - 4]; B.answer = { a, t: 2.1 }; } if (n === 5) remark(EW.E162); if (n === 7) { remark(EW.E163); B.end = 6.5; } } }
    if (B.answer && (B.answer.t -= dt) < 0) { const a = B.answer.a; B.answer = null; bellOf(a[4], a[1] * 3.4, a[2]) || greatBell(a[0], a[1], a[2], 0, a[3] === 'sky' ? 8 : 7); }
    if (B.over && (B.end -= dt) < 0 && !remarksBusy()) { EJ.bell = null; earthProg().bells = 1; playDialogue([EW.E164], () => jobDone('e_bell')); }
  },
  drop() { if (EJ.bell && EJ.bell.t > 30) jobTried('e_bell'); EJ.bell = null; }, skip() { EJ.bell = null; earthProg().bells = 1; jobDone('e_bell'); },
});

// ---------- The cattle: they follow a light ----------
// Over the old bridge and up to the lawn under the cathedral, a hundred metres. Until v0.21 it was the oval garden, 570 m off: nothing new came after the bridge, and people walked for 6 to 15 minutes.
// The herd walks where the lantern has walked: along the trail it leaves, two abreast. More than eight metres ahead, and they stop.

const HERD = { n: 12, gap: 8, close: 3.2, pace: 2.3, row: 2.5, home: 11 };
class HerdRules {
  constructor(x, z, a, land = () => -9, soft = 0) { this.soft = soft; this.gap = HERD.gap * (1 + soft * 2); this.land = land; this.t = 0; this.head = 0; this.trail = [[x, z, 0]]; this.len = 0; this.stop = 0; this.run = 0; this.ev = []; this.cows = []; this.v = 0; this.hid = false;
    for (let i = 0; i < HERD.n; i++) { const r = Math.floor(i / 2) * HERD.row + 1.5, s = i % 2 ? 0.95 : -0.95; this.cows.push({ i, x: x - Math.cos(a) * r - Math.sin(a) * s, z: z - Math.sin(a) * r + Math.cos(a) * s, a, v: 0, stray: 0, eat: 0, step: i * 1.7, side: s, look: 0 }); } this.a0 = a; }
  at(s) { const T = this.trail; if (s <= 0) return [T[0][0] + Math.cos(this.a0) * s, T[0][1] + Math.sin(this.a0) * s, this.a0]; let lo = 0, hi = T.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m][2] < s) lo = m; else hi = m; } const p = T[lo], q = T[hi], k = q[2] > p[2] ? clamp((s - p[2]) / (q[2] - p[2]), 0, 1) : 0; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(q[1] - p[1], q[0] - p[0])]; }
  scatter(n, green) { let k = 0; for (const c of this.cows) if (k < n && !c.stray && c.i > 0) { if ((c.i + (this.t | 0)) % 3) continue; c.stray = 1; c.eat = 9 + c.i % 4 * 2; const g = green ? green(c) : [c.x + 4, c.z]; c.gx = g[0]; c.gz = g[1]; k++; } if (k) this.ev.push('stray'); return k; }
  // the last sixteen metres of the way, for the save; and the herd laid out along them again
  tail() { return [16, 12, 8, 4, 0].map(d => this.at(this.head - d).slice(0, 2).map(v => Math.round(v * 100) / 100)); }
  lay(P) { let l = 0; this.trail = P.map((q, i) => { if (i) l += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]); return [q[0], q[1], l]; }); this.a0 = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]) || 0; this.head = this.len = l; for (const c of this.cows) { const q = this.at(l - Math.floor(c.i / 2) * HERD.row); c.x = q[0] - Math.sin(q[2]) * c.side; c.z = q[1] + Math.cos(q[2]) * c.side; if (this.land(c.x, c.z) > -0.5) { c.x = q[0]; c.z = q[1]; } c.a = q[2]; } return this; }
  // you put the lantern away, and came back: they stand where they stood, and the way begins there
  again(lx, lz) { const T = this.trail, q = this.at(this.head), e = Math.hypot(lx - q[0], lz - q[1]); while (T.length > 1 && T[T.length - 1][2] > this.head) T.pop(); T.push([q[0], q[1], this.head], [lx, lz, this.head + e]); this.len = this.head + e; this.wait = this.come = false; this.run = this.stop = this.v = 0; }
  // the light: where it is, how fast it goes
  step(dt, lx, lz, o = {}) {
    const ev = this.ev; ev.length = 0; this.t += dt; const T = this.trail, L = T[T.length - 1], d = Math.hypot(lx - L[0], lz - L[1]); if (d > 0.35) { this.len += d; T.push([lx, lz, this.len]); if (T.length > 900) T.splice(1, 200); }
    const v = o.v ?? 0; this.run = this.run < 0 ? this.run + dt : o.dash ? 9 : v > 4.9 ? this.run + dt : Math.max(0, this.run - dt); const lead = this.cows[0], near = Math.hypot(lx - lead.x, lz - lead.z); if (this.run > 1.1 && near < 12) { this.run = -6; ev.push('run'); this.scatter(this.soft ? 1 : 3, o.green); }
    if (o.horn && this.t > (this.hornT || 0)) { this.hornT = this.t + 9; ev.push('horn'); this.scatter(this.soft ? 1 : 3, o.green); }
    { const q = this.at(this.head), e = Math.hypot(lx - q[0], lz - q[1]); if (this.len - this.head > HERD.close + 1 && e < (this.wait ? this.gap * 0.72 : (this.len - this.head) * 0.55)) { while (T.length > 1 && T[T.length - 1][2] > this.head) T.pop(); T.push([q[0], q[1], this.head], [lx, lz, this.head + e]); this.len = this.head + e; } } // you came back to fetch them: from here on it is the short way
    const gap = this.len - this.head; let go = 0; this.stop = Math.max(0, this.stop - dt); if (this.stop <= 0) { this.calm = v < 0.6 && near < 30 ? (this.calm || 0) + dt : 0; if (this.calm > 2.5 && gap > this.gap * 0.7) this.come = true; if (gap < this.gap * 0.7) this.come = false; if (this.come || (this.wait ? gap < this.gap * 0.75 : gap < this.gap)) { // stand still with the light and they come, however far you went ahead
      this.wait = false; go = clamp((gap - HERD.close) * 0.9, 0, 1) * HERD.pace; } else if (!this.wait) { this.wait = true; ev.push('wait'); } }
    this.v += (go - this.v) * Math.min(1, dt * 1.6); this.head = Math.min(this.head + this.v * dt, this.len);
    for (const c of this.cows) {
      let tx, tz, most = this.v * 1.25 + 0.7; if (c.stray) { tx = c.gx; tz = c.gz; most = 1.5; c.eat -= dt; if (c.eat < 0 || Math.hypot(lx - c.x, lz - c.z) < 2.6) { c.stray = 0; ev.push('back'); } } else { const s = this.head - Math.floor(c.i / 2) * HERD.row, q = this.at(s); tx = q[0] - Math.sin(q[2]) * c.side; tz = q[1] + Math.cos(q[2]) * c.side; if (this.land(tx, tz) > -0.5) { tx = q[0]; tz = q[1]; } }
      if (this.home) { const a = c.i * 2.4, r = 1.8 + (c.i % 5) * 1.15; tx = this.home[0] + Math.cos(a) * r; tz = this.home[1] + Math.sin(a) * r; most = 1.2; }
      const dx = tx - c.x, dz = tz - c.z, e = Math.hypot(dx, dz), far = e > 4 ? 1.5 : 1, want = Math.min(e * 1.4, most * far + (e > 3 ? 1.2 : 0)); c.v += ((e > 0.25 ? want : 0) - c.v) * Math.min(1, dt * 3); if (e > 0.25) { const a = Math.atan2(dz, dx); c.a += Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a)) * Math.min(1, dt * 2.6); c.x += dx / e * Math.min(e, c.v * dt); c.z += dz / e * Math.min(e, c.v * dt); } c.step += c.v * dt; c.graze = c.stray && e < 0.6 || this.home && e < 0.6 ? 1 : 0;
    }
    for (let i = 0; i < HERD.n; i++) for (let j = i + 1; j < HERD.n; j++) { const p = this.cows[i], q = this.cows[j], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 0.01; if (l < 1.15) { const s = (1.15 - l) / 2 * Math.min(1, dt * 6); p.x -= dx / l * s; p.z -= dz / l * s; q.x += dx / l * s; q.z += dz / l * s; } }
    return ev;
  }
}
// With the lantern in the hand and the herd behind one, one walks. Only a jump (SHIFT) frightens them.
function herdPace(v) { const H = EJ.herd; if (!H || G.kart) return v; const c = H.cows[0], d = Math.hypot(G.player.x / PX - c.x, G.player.y / PX - c.z); return Math.min(v, PX * (3 + clamp((d - 15) / 8, 0, 1) * 9)); }
const cowGreen = c => { let x = c.x, z = c.z; for (let i = 0; i < 8; i++) { const d = crowdField(x, z), m = -0.75 - d; if (Math.abs(m) < 0.1) break; x += cwG[0] * m; z += cwG[1] * m; } return [x, z]; }; // a window box is on a wall
const moo = (k, x, z) => { if (!AUDIO.ctx || !NATURE.out) return; const p = G.player, d = Math.hypot(x - p.x / PX, z - p.y / PX), v = 0.16 * k / (1 + d * 0.08), f = 92 + Math.random() * 26; voice('sawtooth', f, f * 0.82, 1.5 + Math.random() * 0.8, v * 0.6, 0, 0, 0.25); voice('triangle', f * 2, f * 1.6, 1.3, v * 0.5, 0.05, 0, 0.3); };
const REFUGES = [[682, 632.6], [701.5, 640], [721, 647.4]];
Object.assign(jobs.e_cattle, {
  begin() { // from the start, or from where you left them
    const q = earthPlaces().cattle, g = earthPlaces().oldbridge, a = Math.atan2(g.z - q.z, g.x - q.x), S = earthProg().herdAt, H = EJ.herd = S ? herdHere() : new HerdRules(q.x, q.z, a, landD); H.soft = softOf('e_cattle'); H.gap = HERD.gap * (1 + H.soft * 2); H.back = false; H.seen = H.seen || {}; H.garden = earthPlaces().lawn; EJ.still = null; if (S) { H.said = 1; H.fetch = true; } }, reach: 46,
  anchor() { const H = EJ.herd; return H ? H.fetch ? null : H.cows[0] : earthSpot('cattle'); }, way() { const H = EJ.herd; return H && H.fetch ? { x: H.cows[0].x, z: H.cows[0].z } : earthPlaces().lawn; }, free: () => true,
  left: 'They stay where they are and graze. Come back with the light.',
  step(dt) {
    const H = EJ.herd; if (!H) return; const p = G.player, x = p.x / PX, z = p.y / PX, c = H.cows[0]; if (H.fetch) { if (Math.hypot(c.x - x, c.z - z) > 9) return; H.fetch = false; H.again(x, z); remark(EW.E151); }
    if ((H.safeT = (H.safeT || 0) - dt) < 0) { H.safeT = 1; if (!H.home && !herdOnRoad(H)) { H.safe = H.head; earthProg().herdAt = H.tail(); } }
    const honk = typeof WHEELS !== 'undefined' && WHEELS.honkAt ? G.time - WHEELS.honkAt.t < 0.4 && Math.hypot(WHEELS.honkAt.x - c.x, WHEELS.honkAt.z - c.z) < 22 : G.kart && G.honk && G.time - G.honk < 0.4;
    if (H.call) { H.call = false; if (!H.wait) moo(1, c.x, c.z); H.stop = 0; H.head = Math.max(H.head, H.len - H.gap * 0.7); } // X: she comes when you whistle
    if (H.t < 0.1 && !H.said) { H.said = 1; remark(EW.E149); } const ev = H.step(dt, x, z, { v: Math.hypot(CROWD.hvx, CROWD.hvz), horn: honk, dash: p.dashT > 0 && Math.hypot(c.x - x, c.z - z) < 7, green: cowGreen });
    for (const e of ev) { if (e === 'run' && G.time > (H.ranT || 0)) { H.ranT = G.time + 45; remark(EW.E152); } if (e === 'horn') remark(EW.E154); if (e === 'stray' || e === 'wait' && Math.random() < 0.7) moo(1, c.x, c.z); }
    if (Math.random() < dt / 11) { const q = pick(H.cows); moo(0.7, q.x, q.z); }
    REFUGES.forEach((r, i) => { if (!H.seen[i] && Math.hypot(c.x - r[0], c.z - r[1]) < 4.2) { H.seen[i] = 1; if (i !== 2) { H.stop = 6; H.look = 6; if (i === 0) remark(EW.E153); } } }); H.look = Math.max(0, (H.look || 0) - dt);
    if (!H.seen.road && cityAt(x, z).ground === 'asphalt' && H.len > 60) { H.seen.road = 1; remark(EW.E155); }
    if (Math.hypot(H.garden.x - c.x, H.garden.z - c.z) < HERD.home) { H.home = [H.garden.x, H.garden.z]; H.end = (H.end || 0) + dt; if (H.end > 3.5) { earthProg().herd = 1; EJ.grazing = H; EJ.herd = null; playDialogue([EW.E156], () => jobDone('e_cattle')); } }
  },
  drop() { const H = EJ.herd; EJ.herd = null; if (!H) return; if (H.t > 30) jobTried('e_cattle'); H.home0 = false; EJ.still = H; for (const c of H.cows) c.v = 0; H.back = herdOnRoad(H); }, skip() { EJ.herd = null; earthProg().herd = 1; jobDone('e_cattle'); },
});
const herdOnRoad = H => [0, 5, 11].some(i => cityAt(H.cows[i].x, H.cows[i].z).ground === 'asphalt');
// A herd that was left alone. It does not stand in the traffic: once nobody looks, it is back where the road begins. Whoever comes near with the light can lead it on.
function herdWaits() {
  const E = earthProg(); if (!E.herdAt || E.herd || E.done.e_cattle || earthJob || dawnK() > 0.5) return; const H = herdHere(); const c = H.cows[0], d = Math.hypot(G.player.x / PX - c.x, G.player.y / PX - c.z);
  if (H.back && d > 45) { EJ.still = null; return; } if (d < 7.5 && !G.kart && !G.nearPlace) G.nearPlace = { kind: 'odd', text: 'take the lantern, and lead them on', use: () => { G.nearPlace = null; jobGo('e_cattle'); } };
}
// The herd that stands about: in its steep street before the job, on the lawn under the cathedral after it. Slow, warm, and in nobody's way.
function herdHere() {
  if (EJ.herd) return EJ.herd; const E = earthProg(), home = E.done.e_cattle || E.herd, S = !home && E.herdAt, q = earthPlaces()[home ? 'lawn' : 'cattle'], g = earthPlaces().oldbridge; if (EJ.still && EJ.still.home0 === !!home) return EJ.still;
  const H = EJ.grazing && home ? EJ.grazing : new HerdRules(q.x + (home ? 0 : 3), q.z, home ? 0.4 : Math.atan2(g.z - q.z, g.x - q.x), landD); if (home && H !== EJ.grazing) H.cows.forEach(c => { const a = c.i * 2.4, r = 1.8 + (c.i % 5) * 1.15; c.x = q.x + Math.cos(a) * r; c.z = q.z + Math.sin(a) * r; c.a = a * 1.7; }); if (home) H.home = [q.x, q.z]; else if (S) H.lay(S); H.home0 = !!home; EJ.still = H; return H;
}
CROWD.fixed.push(() => { const H = herdHere(), L = []; for (const c of H.cows) L.push({ x: c.x, z: c.z, vx: Math.cos(c.a) * c.v, vz: Math.sin(c.a) * c.v, id: 'cow' + c.i }); return L; });

// ---------- The match on the roof: two all, one minute, and then the next goal ----------
// Five against five in a cage of wire on two wet roofs. The ball skids on the water and dies in the puddle on the centre spot.
// Whoever scores, it is over, and that was the whole point. In the first minute the keepers are wide awake.

const CAGE = { x: 726.6, z: 257.4, a: 0.727, L: 10.6, W: 7.2, half: 1.55, r: 0.16, secs: 60, puddle: 1.7, reach: 1.5, area: 2.9 }; // area: a half circle in old paint before each goal; only the keeper stands in it
class CageRules {
  constructor(o = {}) {
    this.t = 0; this.phase = 'set'; this.phT = 0; this.score = [2, 2]; this.ev = []; this.dry = 0; this.level = o.level || 1; this.idle = 0; this.b = { x: 0, z: 0, y: CAGE.r, vx: 0, vz: 0, vy: 0, by: null }; this.me = { x: -4, z: 0, a: 0, hold: -1, cd: 0, team: 0 };
    const P = (team, role, x, z) => ({ team, role, x: team ? -x : x, z: team ? -z : z, hx: team ? -x : x, hz: team ? -z : z, vx: 0, vz: 0, a: team ? Math.PI : 0, cd: 0, dive: 0, spin: 0, kick: 0, step: Math.random() * 6 });
    this.men = [P(0, 'keeper', -10, 0), P(0, 'back', -6, 3), P(0, 'back', -6, -3), P(0, 'front', -1.8, -3.4), P(1, 'keeper', -10, 0), P(1, 'back', -6, 2.6), P(1, 'back', -6, -2.6), P(1, 'front', -1.8, 3), P(1, 'front', -1.4, -2.6)]; if (o.zap) this.men[0].zap = true;
  }
  out(x, z, m = 0.4) { x = clamp(x, -CAGE.L + m, CAGE.L - m); z = clamp(z, -CAGE.W + m, CAGE.W - m); const g = Math.sign(x) * CAGE.L, d = Math.hypot(x - g, z); if (d < CAGE.area) { const k = CAGE.area / (d || 1); x = d ? g + (x - g) * k : g - Math.sign(g) * CAGE.area; z = clamp(z * k, -CAGE.W + m, CAGE.W - m); } return [x, z]; }
  hit(by, vx, vy, vz) { const b = this.b; b.vx = vx; b.vz = vz; b.vy = vy; b.by = by; this.idle = 0; }
  // I: { x, z, a, hold, dash } the hero, in metres on the pitch; x towards the goal one shoots at
  step(dt, I) {
    const ev = this.ev, b = this.b, me = this.me; ev.length = 0; this.phT += dt; me.vx = clamp((I.x - me.x) / dt, -9, 9); me.vz = clamp((I.z - me.z) / dt, -9, 9); me.x = I.x; me.z = I.z; me.a = I.a; me.cd -= dt;
    if (this.phase === 'set') { b.x = b.z = b.vx = b.vz = b.vy = 0; b.y = CAGE.r; if (this.phT > 2.6) { this.phase = 'play'; ev.push('kickoff'); } this.move(dt, true); return ev; }
    if (this.phase === 'over') { this.move(dt, true); this.ball(dt); return ev; }
    this.t += dt; this.idle += dt; if (this.t > CAGE.secs && !this.late) { this.late = true; ev.push('late'); }
    let power = -1; if (I.hold) me.hold = Math.min(0.55, Math.max(0, me.hold) + dt); else if (me.hold >= 0) { power = me.hold / 0.55; me.hold = -1; }
    const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz); if (power >= 0 && d < CAGE.reach && b.y < 1.3) { const s = 8 + power * 8.5; let a = me.a; const g = Math.atan2(-b.z * 0.9, CAGE.L - b.x), off = Math.atan2(Math.sin(g - a), Math.cos(g - a)); if (Math.abs(off) < 0.42) a += off * 0.55; this.hit('me', Math.cos(a) * s, 0.8 + power * 2.2, Math.sin(a) * s); ev.push('kick'); me.cd = 0.25; }
    else if (d < 0.62 && b.y < 0.9 && me.cd <= 0) { const v = Math.hypot(me.vx, me.vz), nx = d > 0.05 ? dx / d : Math.cos(me.a), nz = d > 0.05 ? dz / d : Math.sin(me.a); if (v > 0.6) { this.hit('me', me.vx * 1.12 + nx * 1.2, 0.2, me.vz * 1.12 + nz * 1.2); if ((this.tapT || 0) < this.t) { this.tapT = this.t + 0.3; ev.push('tap'); } } b.x = me.x + nx * 0.63; b.z = me.z + nz * 0.63; }
    if (I.dash) for (const q of this.men) if (q.team && q.spin <= 0 && Math.hypot(q.x - me.x, q.z - me.z) < 1.1) { q.spin = 0.9; ev.push('bump'); }
    this.move(dt); this.ball(dt); { const h = this.hub || (this.hub = { x: b.x, z: b.z, t: 0 }), wire = Math.abs(b.x) > CAGE.L - 0.9 || Math.abs(b.z) > CAGE.W - 0.9; if (Math.hypot(b.x - h.x, b.z - h.z) > 1.3) { h.x = b.x; h.z = b.z; h.t = 0; } else h.t += dt; if (h.t > (wire ? 2.2 : 6)) { h.t = 0; me.cd = 0.9; for (const q of this.men) q.cd = Math.max(q.cd, 0.7); const l = Math.hypot(b.x, b.z) || 1, q = 5 + Math.random() * 1.5; this.hit('wall', -b.x / l * q, 5.2, -b.z / l * q); ev.push('wire'); } } // a ball that several feet hold in one place springs back out of the wire, over them
    if (this.idle > 8) { this.idle = 0; this.hit('wall', -b.x * 0.9, 3, -b.z * 0.9 + (Math.random() - 0.5) * 3); ev.push('wire'); }
    return ev;
  }
  ball(dt) {
    const b = this.b, n = Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.12) || 1, h = dt / n; for (let i = 0; i < n; i++) {
      b.x += b.vx * h; b.z += b.vz * h; b.y += b.vy * h; b.vy -= 12 * h; if (b.y < CAGE.r) { b.y = CAGE.r; b.vy = b.vy < -1.2 ? -b.vy * 0.38 : 0; } const low = b.y < CAGE.r + 0.05, wet = Math.hypot(b.x, b.z) < CAGE.puddle && !this.dry, k = low ? wet ? 3.4 : 0.42 : 0.05, f = Math.exp(-k * h); b.vx *= f; b.vz *= f; if (wet && low && !this.inWet && Math.hypot(b.vx, b.vz) > 2) this.ev.push('splash'); this.inWet = wet;
      if (Math.abs(b.z) > CAGE.W - CAGE.r) { b.z = Math.sign(b.z) * (CAGE.W - CAGE.r); if (Math.abs(b.vz) > 1.5) this.ev.push('wire'); b.vz *= -0.62; b.vx *= 0.92; }
      if (Math.abs(b.x) > CAGE.L - CAGE.r) { if (Math.abs(b.z) < CAGE.half && b.y < 2) { if (this.phase === 'play') { const us = b.x > 0; this.score[us ? 0 : 1]++; this.won = us; this.phase = 'over'; this.phT = 0; this.ev.push('goal'); } b.vx *= Math.exp(-9 * h); b.x = Math.sign(b.x) * Math.min(Math.abs(b.x), CAGE.L + 0.8); } else { b.x = Math.sign(b.x) * (CAGE.L - CAGE.r); if (Math.abs(b.vx) > 1.5) this.ev.push('wire'); b.vx *= -0.62; b.vz *= 0.92; } }
    }
  }
  move(dt, rest) {
    const b = this.b, late = this.t > CAGE.secs, L = CAGE.L, near = [null, null]; if (!rest) for (const q of this.men) if (q.role !== 'keeper' && q.spin <= 0) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (!near[q.team] || d < near[q.team].d) near[q.team] = { q, d }; } const mine = Math.hypot(this.me.x - b.x, this.me.z - b.z);
    for (const q of this.men) {
      q.cd -= dt; q.kick = Math.max(0, q.kick - dt); if (q.spin > 0) { q.spin -= dt; q.a += dt * 9; q.vx *= 0.9; q.vz *= 0.9; q.x += q.vx * dt; q.z += q.vz * dt; continue; } const s = q.team ? -1 : 1, slow = q.team ? this.level : 1; let tx = q.hx, tz = q.hz, sp = 2.2;
      if (!rest) {
        if (q.role === 'keeper') { const tired = clamp((this.t - CAGE.secs - 25) / (q.team ? 70 : 130), 0, 0.85), far = late ? 3.1 * (1 - tired) : 8, t = b.vx * -s > 2 ? clamp((q.x - b.x) / (b.vx || 1), 0, 1) : 0, z = clamp(b.z + b.vz * t, -CAGE.half - 0.2, CAGE.half + 0.2); tx = -s * (L - 0.6); tz = z * (Math.abs(b.x + s * L) < 9 ? 0.92 : 0.4); sp = far * (q.team ? slow : 1.05); if (Math.hypot(b.x + s * L, b.z) < CAGE.area + 0.2 && Math.hypot(b.vx, b.vz) < 3.5) { tx = b.x; tz = b.z; sp = 4.4; } if (Math.hypot(b.x - q.x, b.z - q.z) < (late ? 0.68 * (1 - tired * 0.6) : 1.25) && b.y < 2.4 && (q.cd <= 0 || !late)) { q.cd = 0.7; q.dive = 0.5; const a = (Math.random() - 0.5) * 1.6 + (q.z > 0 ? 0.5 : -0.5); this.hit(q, s * (7 + Math.random() * 3) * Math.cos(a), 1.6, 9 * Math.sin(a)); this.ev.push('save'); } }
        else {
          const chase = near[q.team] && near[q.team].q === q && !(q.team === 0 && mine < near[0].d && mine < 3.2); if (chase) { const lead = clamp(Math.hypot(b.x - q.x, b.z - q.z) / 6, 0, 0.7); tx = b.x + b.vx * lead - s * 0.3; tz = b.z + b.vz * lead; sp = 4.5 * slow; }
          else { const shift = clamp(b.x * 0.55, -4.5, 4.5); tx = clamp(q.hx + shift + (q.role === 'front' ? s * 1.5 : 0), -L + 1.4, L - 1.4); tz = clamp(q.hz + b.z * 0.35 + Math.sin(this.t * 0.7 + q.hx * 3 + q.hz) * 0.9, -CAGE.W + 0.8, CAGE.W - 0.8); sp = 3.4 * slow; }
          const d = Math.hypot(b.x - q.x, b.z - q.z); if (d < (b.by === 'me' && q.team ? 0.95 : 0.72) && b.y < 0.9 && q.cd <= 0) { const gx = s * L - q.x, gz = -q.z * 0.85, g = Math.hypot(gx, gz), press = this.men.some(o => o.team !== q.team && Math.hypot(o.x - q.x, o.z - q.z) < 1.3) || q.team && mine < 1.4;
            if (g < (q.team ? 7.5 : 6.5)) { const e = (Math.random() - 0.5) * (late ? 0.34 : 0.5), a = Math.atan2(gz, gx) + e, v = 9.5 * slow + Math.random() * 2.5; this.hit(q, Math.cos(a) * v, 1 + Math.random(), Math.sin(a) * v); q.cd = 0.8; q.kick = 0.3; this.ev.push('shot'); }
            else if (press || Math.random() < 0.05) { let to = null, bs = -1e9; for (const o of [...this.men.filter(o => o.team === q.team && o !== q && o.role !== 'keeper'), ...(q.team ? [] : [this.me])]) { const w = s * (o.x - q.x) - Math.abs(o.z - q.z) * 0.3 - (Math.hypot(o.x - q.x, o.z - q.z) < 2 ? 5 : 0) + (o === this.me ? 2.5 : 0); if (w > bs) { bs = w; to = o; } } const px = to.x - q.x, pz = to.z - q.z, l = Math.hypot(px, pz) || 1, v = Math.min(10, 4.5 + l * 0.75); this.hit(q, px / l * v, 0.4, pz / l * v); q.cd = 0.6; q.kick = 0.3; this.ev.push('pass'); }
            else { const l = Math.hypot(gx, gz) || 1; this.hit(q, gx / l * 4.6 * slow, 0.1, gz / l * 4.6 * slow + (Math.random() - 0.5)); q.cd = 0.22; } }
        }
      } else if (this.phase === 'over') { sp = 0.8; tx = q.x * 0.98; tz = q.z * 0.98; }
      q.dive = Math.max(0, q.dive - dt); const dx = tx - q.x, dz = tz - q.z, e = Math.hypot(dx, dz), v = Math.min(sp, e * 4), k = Math.min(1, dt * 5.5); q.vx += ((e > 0.05 ? dx / e * v : 0) - q.vx) * k; q.vz += ((e > 0.05 ? dz / e * v : 0) - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; const w = Math.hypot(q.vx, q.vz); q.step += w * dt; const a = w > 0.7 ? Math.atan2(q.vz, q.vx) : Math.atan2(b.z - q.z, b.x - q.x); q.a += Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)) * Math.min(1, dt * 7);
      for (const o of this.men) if (o !== q) { const ox = q.x - o.x, oz = q.z - o.z, l = Math.hypot(ox, oz) || 0.01; if (l < 0.6) { q.x += ox / l * (0.6 - l) * 0.5; q.z += oz / l * (0.6 - l) * 0.5; } } const mx = q.x - this.me.x, mz = q.z - this.me.z, ml = Math.hypot(mx, mz) || 0.01; if (ml < 0.65) { q.x += mx / ml * (0.65 - ml); q.z += mz / ml * (0.65 - ml); } if (q.role === 'keeper') { q.x = clamp(q.x, -L + 0.3, L - 0.3); q.z = clamp(q.z, -CAGE.W + 0.3, CAGE.W - 0.3); } else [q.x, q.z] = this.out(q.x, q.z, 0.3);
    }
  }
}
const cageTo = (x, z) => { const dx = x - CAGE.x, dz = z - CAGE.z, c = Math.cos(CAGE.a), s = Math.sin(CAGE.a); return [dx * c + dz * s, dz * c - dx * s]; }, cageFrom = (x, z) => { const c = Math.cos(CAGE.a), s = Math.sin(CAGE.a); return [CAGE.x + x * c - z * s, CAGE.z + x * s + z * c]; };
const cageS = f => { if (AUDIO.ctx && NATURE.out) f(); }, wireRing = k => cageS(() => { for (let i = 0; i < 5; i++) voice('triangle', 620 + i * 210 + Math.random() * 60, 600 + i * 200, 0.5, 0.05 * k, i * 0.012, 0, 0.002); hiss(0.22, 0.12 * k, 'bandpass', 2400, 1400, 0, 0, 2); }), ballThud = k => cageS(() => { voice('sine', 170, 70, 0.12, 0.4 * k, 0, 0, 0.002); hiss(0.05, 0.14 * k, 'bandpass', 900, 500, 0, 0, 1); });
Object.assign(jobs.e_match, {
  begin() { const st = challenge(); EJ.cage = new CageRules({ level: st === CHALLENGE.breaker ? 1 : 0.92 - softOf('e_match') * 0.8, zap: zapWith() }); EJ.cage.t = earthProg().cageT || 0; const [x, z] = cageFrom(-4, 0), p = G.player; p.x = x * PX; p.y = z * PX; p.vx = p.vy = p.kbx = p.kby = 0; p.angle = R.cam.yaw = CAGE.a; R.cam.ready = false; remark(EW.E121); },
  anchor: () => CAGE, reach: 40, free: () => true, left: 'Two all. They will wait for you.',
  step(dt) {
    const M = EJ.cage; if (!M) return; if (M.phase === 'play') earthProg().cageT = Math.round(M.t); if (!G.prog.cageTold && !remarksBusy()) { G.prog.cageTold = 1; lesson('cage', 'Run into the ball to push it. Click to kick, hold to kick harder. SHIFT bumps.', 9); } /* after ARIA, not over her */ const p = G.player; let [x, z] = cageTo(p.x / PX, p.y / PX); const [X, Z] = M.out(x, z); if (X !== x || Z !== z) { const [u, v] = cageFrom(X, Z); p.x = u * PX; p.y = v * PX; x = X; z = Z; } // the wire holds you as it holds the ball
    p.bufAtk = 0; const look = (lookMode() ? R.cam.yaw : p.angle) - CAGE.a, ev = M.step(dt, { x, z, a: look, hold: !!(AIM.fire || held(' ')) && !(G.dialogueGrace > 0), dash: p.dashT > 0 });
    if (M.whistle) { M.whistle = false; if (!M.dry && dragonHere() && kilnAge() > 0) { M.dry = 1; const [u, v] = cageFrom(0, 0); for (let i = 0; i < 18; i++) puff(u * PX, v * PX, '#c8ccd0', 0.4); flashLight(u * PX, v * PX, '#ff9a3a', 5); cageS(() => hiss(1.6, 0.13, 'highpass', 2500, 5200, 0, 0, 0.7)); } }
    for (const e of ev) { if (e === 'kick' || e === 'shot') ballThud(1); else if (e === 'pass' || e === 'tap') ballThud(0.4); else if (e === 'wire') wireRing(1); else if (e === 'save') { ballThud(0.8); wireRing(0.3); } else if (e === 'splash') { cageS(() => hiss(0.35, 0.16, 'bandpass', 1200, 500, 0, 0, 0.8)); } else if (e === 'bump') shakeCamera(2); else if (e === 'goal') { wireRing(2); ballThud(1); shakeCamera(4); } }
    if (M.phase === 'over' && M.phT > 2.8) { const won = M.won; EJ.cage = null; earthProg().cage = won ? 1 : 2; playDialogue(earthL(won ? 'E122' : 'E123', 'E124'), () => jobDone('e_match')); }
  },
  drop() { if (EJ.cage && EJ.cage.t > 30) jobTried('e_match'); EJ.cage = null; }, skip() { EJ.cage = null; jobDone('e_match'); },
});
