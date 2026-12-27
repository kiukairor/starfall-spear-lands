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
  lay(P, wide = 1) { let l = 0; this.trail = P.map((q, i) => { if (i) l += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]); return [q[0], q[1], l]; }); this.a0 = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]) || 0; this.head = this.len = l; for (const c of this.cows) { const q = this.at(l - Math.floor(c.i / 2) * HERD.row); c.x = q[0] - Math.sin(q[2]) * c.side * wide; c.z = q[1] + Math.cos(q[2]) * c.side * wide; if (this.land(c.x, c.z) > -0.5) { c.x = q[0]; c.z = q[1]; } c.a = q[2]; } return this; }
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
    const q = earthPlaces().cattle, g = earthPlaces().oldbridge, a = Math.atan2(g.z - q.z, g.x - q.x), S = earthProg().herdAt, H = EJ.herd = S ? herdHere() : herdStands(new HerdRules(q.x, q.z, a, landD)); H.soft = softOf('e_cattle'); H.gap = HERD.gap * (1 + H.soft * 2); H.back = false; H.seen = H.seen || {}; H.garden = earthPlaces().lawn; EJ.still = null; if (S) { H.said = 1; H.fetch = true; } }, reach: 46,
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
// Before the job they stand along both walls of their street, heads towards the bridge, and the cars go through between them. (In a block beside the way half of them stood in the houses, and the first one in the lane.)
const HERD_STREET = [[757, 656.4], [744, 654.05], [738.4, 653.05]], HERD_WIDE = 2.45 / 0.95; // the middle of the street, down to the bridge; how far from it they stand
const herdStands = H => { H.lay(HERD_STREET, HERD_WIDE); for (const c of H.cows) { const k = c.i * 0.618 % 1 - 0.5, a = c.a; c.x += Math.cos(a) * k * 0.9; c.z += Math.sin(a) * k * 0.9; c.a = a + Math.sin(c.i * 2.1) * 0.3; } return H; }; // nobody stands in line
// As long as they stand there nobody drives into it: it ends at the bridge, and a car that turned round there stood before the cows for a minute (narrowWire, js/traffic.js).
const herdShut = l => { if (herdShut.of !== earthLanes()) { herdShut.of = earthLanes(); const [x, z] = HERD_STREET[2], at = (P, i) => Math.hypot(P[i] - x, P[i + 1] - z) < 9; herdShut.ids = new Set(earthLanes().list.filter(o => at(o.pts, 0) || at(o.pts, o.pts.length - 2)).map(o => o.id)); } const E = earthProg(); return herdShut.ids.has(l.id) && !E.done.e_cattle && !E.herd && dawnK() < 0.5; };
// The herd that stands about: in its steep street before the job, on the lawn under the cathedral after it. Slow, warm, and in nobody's way.
function herdHere() {
  if (EJ.herd) return EJ.herd; const E = earthProg(), home = E.done.e_cattle || E.herd, S = !home && E.herdAt, q = earthPlaces()[home ? 'lawn' : 'cattle'], g = earthPlaces().oldbridge; if (EJ.still && EJ.still.home0 === !!home) return EJ.still;
  const H = EJ.grazing && home ? EJ.grazing : new HerdRules(q.x + (home ? 0 : 3), q.z, home ? 0.4 : Math.atan2(g.z - q.z, g.x - q.x), landD); if (home && H !== EJ.grazing) H.cows.forEach(c => { const a = c.i * 2.4, r = 1.8 + (c.i % 5) * 1.15; c.x = q.x + Math.cos(a) * r; c.z = q.z + Math.sin(a) * r; c.a = a * 1.7; }); if (home) H.home = [q.x, q.z]; else if (S) H.lay(S); else herdStands(H); H.home0 = !!home; EJ.still = H; return H;
}
CROWD.fixed.push(() => { const H = herdHere(), L = []; for (const c of H.cows) L.push({ x: c.x, z: c.z, vx: Math.cos(c.a) * c.v, vz: Math.sin(c.a) * c.v, id: 'cow' + c.i }); return L; });
// As long as they stand, whoever comes along passes them in the middle of the road, where no car drives, and nobody crosses over between them.
{ const was = crowdCars; crowdCars = function () { const H = EJ.herd ? null : herdHere(); if (H && Math.hypot(H.cows[0].x - CROWD.hx, H.cows[0].z - CROWD.hz) < 90) for (const w of CROWD.list) if ((w.mode === 'walk' || w.mode === 'cross') && H.cows.some(c => Math.hypot(c.x - w.x, c.z - w.z) < 5.5)) { w.mode = 'walk'; w.pass = 2; } return was(); }; }

// ---------- The match on the roof: two all, one minute, and then the next goal ----------
// Five against five in a cage of wire on two wet roofs. The ball skids on the water and dies in the puddle on the centre spot.
// Whoever scores, it is over, and that was the whole point. In the first minute the keepers are wide awake.

const CAGE = { x: 726.6, z: 257.4, a: 0.727, L: 10.6, W: 7.2, half: 1.55, high: 2, r: 0.16, g: 12, secs: 60, puddle: 1.7, area: 2.9 }; // area: a half circle in old paint before each goal; only the keeper stands in it
// The ball, the button and who comes for it: "The ball at the feet" in js/match.js. ev: [what, who or how much, more]
class CageRules {
  constructor(o = {}) {
    this.t = 0; this.phase = 'set'; this.phT = 0; this.score = [2, 2]; this.ev = []; this.dry = 0; this.level = o.level || 1; this.help = o.help || FB_HELP.explorer; this.idle = 0; this.b = { x: 0, z: 0, y: CAGE.r, vx: 0, vz: 0, vy: 0, by: null }; this.me = { id: 'me', x: -4, z: 0, vx: 0, vz: 0, a: 0, hold: -1, want: 0, team: 0 }; this.own = null; this.safe = 0; this.rest = 0; this.start = this.help.start;
    const P = (team, role, x, z) => ({ team, role, x: team ? -x : x, z: team ? -z : z, hx: team ? -x : x, hz: team ? -z : z, vx: 0, vz: 0, a: team ? Math.PI : 0, cd: 0, dive: 0, spin: 0, rec: 0, tell: 0, lunge: 0, step: Math.random() * 6 });
    this.men = [P(0, 'keeper', -10, 0), P(0, 'back', -6, 3), P(0, 'back', -6, -3), P(0, 'front', -1.8, -3.4), P(1, 'keeper', -10, 0), P(1, 'back', -6, 2.6), P(1, 'back', -6, -2.6), P(1, 'front', -1.8, 3), P(1, 'front', -1.4, -2.6)]; if (o.zap) this.men[0].zap = true;
    this.pitch = { L: CAGE.L, half: CAGE.half, high: CAGE.high, r: CAGE.r, g: CAGE.g, v0: 9.5, v1: 17, touch: 0.8, nose: 0.36, mates: this.men.filter(q => !q.team && q.role !== 'keeper'), foes: this.men.filter(q => q.team && q.role !== 'keeper'), keeper: this.men[4] };
  }
  say(...e) { this.ev.push(e); }
  out(x, z, m = 0.4) { x = clamp(x, -CAGE.L + m, CAGE.L - m); z = clamp(z, -CAGE.W + m, CAGE.W - m); const g = Math.sign(x) * CAGE.L, d = Math.hypot(x - g, z); if (d < CAGE.area) { const k = CAGE.area / (d || 1); x = d ? g + (x - g) * k : g - Math.sign(g) * CAGE.area; z = clamp(z * k, -CAGE.W + m, CAGE.W - m); } return [x, z]; }
  hit(by, vx, vy, vz) { fbKick(this, by, vx, vy, vz, CAGE.r); }
  // I: { x, z, a, hold, dash, step } the hero, in metres on the pitch; x towards the goal one shoots at
  step(dt, I) {
    const ev = this.ev, b = this.b, me = this.me; ev.length = 0; if (!(dt > 0)) return ev; fbSane(this, CAGE.r); this.phT += dt; me.vx = clamp((I.x - me.x) / dt, -14, 14); me.vz = clamp((I.z - me.z) / dt, -14, 14); me.x = I.x; me.z = I.z; me.a = I.a; for (const q of [me, ...this.men]) if (q.act) { if (!q.act.held) q.act.t += dt; if (q.act.t > fbLast(q.act)) q.act = null; }
    if (this.phase === 'set') { b.x = b.z = b.vx = b.vz = b.vy = 0; b.y = CAGE.r; me.down = I.hold; if (this.phT > 2.4 || this.phT > 1.2 && Math.hypot(I.x, I.z) < 1.2) { this.phase = 'play'; this.say('kickoff'); this.rest = this.start; } this.move(dt, true); return ev; }
    if (this.phase === 'over') { this.own = this.aim = null; me.hold = -1; fbNudge(this, CAGE.r); this.move(dt, true); this.ball(dt); return ev; }
    this.t += dt; this.idle += dt; if (this.t > CAGE.secs && !this.late) { this.late = true; this.say('late'); }
    this.bold = clamp((this.t - 100) / 60, 0, 1); fbHero(this, I, dt, this.pitch); this.start = this.own ? 0 : Math.max(0, this.start - dt);
    // the line of the goal area holds you, but not the ball: whoever simply runs on rolls it in, softly
    this.edge = I.edge && this.own === me && me.hold < 0 && me.x > 0 ? (this.edge || 0) + dt : 0; if (this.edge > 0.3) { this.edge = 0; fbStrike(this, Object.assign({}, I, { a: Math.atan2(-me.z, CAGE.L - me.x) }), 0.1, this.pitch); }
    if (I.dash) for (const q of this.men) if (q.team && q.role !== 'keeper' && q.spin <= 0 && Math.hypot(q.x - me.x, q.z - me.z) < 1.1) { const l = Math.hypot(q.x - me.x, q.z - me.z) || 1; q.spin = 0.9; q.tell = q.lunge = 0; q.todo = null; q.vx = (q.x - me.x) / l * 4; q.vz = (q.z - me.z) / l * 4; this.say('bump', q); if (this.own === q) { this.own = null; fbTake(this, me); } }
    if (this.help !== FB_HELP.breaker) this.stuck(dt); // there the others reach round you
    this.move(dt); if (this.own) fbCarry(this, this.own, dt, this.pitch); else fbBend(this, dt); fbShot(this, dt, this.pitch); this.ball(dt);
    if (this.idle > 6) { this.idle = 0; this.hit('wall', -b.x * 0.9, 3, -b.z * 0.9 + (Math.random() - 0.5) * 3); this.say('wire', 3); } // nobody gets at it: it springs back out of the wire
    return ev;
  }
  // Nobody has to stand with the ball for ever: at a wall your body hides it, and no opponent gets at it. After 8 seconds there, or 20 elsewhere without coming 3 m nearer to their goal, it springs to the friend who is furthest forward and free, and he goes for the goal himself.
  // A kick, or those 3 m, and the time begins anew. Half way there it is said once how one kicks ('hint'). After two and a half minutes your friends wait for nobody and shoot themselves.
  stuck(dt) {
    const b = this.b, me = this.me, T = this.stay || (this.stay = { wall: 0, all: 0, from: 99 }), E = this.pitch, D = Math.hypot(E.L - me.x, me.z), wall = Math.abs(b.x) > E.L - 0.8 || Math.abs(b.z) > CAGE.W - 0.8; this.solo = this.t > 150 ? 1 : Math.max(0, (this.solo || 0) - dt);
    if (this.own !== me) { T.wall = Math.max(0, T.wall - dt); T.all = Math.max(0, T.all - dt); if (!T.all) T.from = 99; } else { if (T.from === 99) T.from = D; T.all += dt; if (wall) T.wall += dt; }
    if (T.from - D > 3 || this.ev.some(e => e[0] === 'kick')) { T.wall = T.all = 0; T.from = this.own === me ? D : 99; return; } if (this.own !== me) return; if ((T.wall > 4 || T.all > 10) && !this.told) { this.told = true; this.say('hint'); }
    const over = Math.max(T.wall - 8, T.all - 20); if (over < 0 || me.hold >= 0 && over < 3) return; // the button is held: he is just about to
    const free = q => { const x = q.x - b.x, z = q.z - b.z, l = Math.hypot(x, z) || 1; return l > 2 && !E.foes.some(f => { const t = ((f.x - b.x) * x + (f.z - b.z) * z) / l; return t > 0.4 && t < l && Math.abs((f.x - b.x) * z - (f.z - b.z) * x) / l < 0.7; }); };
    const q = E.mates.filter(free).sort((p, r) => r.x - p.x)[0] || [...E.foes].sort((p, r) => Math.hypot(r.x - me.x, r.z - me.z) - Math.hypot(p.x - me.x, p.z - me.z))[0], x = q.x + q.vx * 0.4 - b.x, z = q.z + q.vz * 0.4 - b.z, l = Math.hypot(x, z) || 1, v = clamp(5 + l * 0.75, 6, 13);
    T.wall = T.all = 0; T.from = 99; me.hold = -1; this.hit('wall', x / l * v, wall ? 2.4 : 0.5, z / l * v); this.lockT = 1; this.to = q; this.toT = 2.4; this.solo = 9; if (wall) this.say('wire', 6); else { fbDo(me, 'kick', 0, { a: Math.atan2(z, x), k: 0.2, x: b.x, z: b.z, y: b.y }); this.say('kick', 0.2, 'pass'); }
  }
  ball(dt) {
    const b = this.b, n = Math.ceil(Math.hypot(b.vx, b.vz) * dt / 0.12) || 1, h = dt / n, mine = !!this.own; for (let i = 0; i < n; i++) {
      b.x += b.vx * h; b.z += b.vz * h; b.y += b.vy * h; b.vy -= CAGE.g * h; if (b.y < CAGE.r) { b.y = CAGE.r; if (b.vy < -2.5) this.say('bounce', -b.vy); b.vy = b.vy < -1.2 ? -b.vy * 0.38 : 0; } const low = b.y < CAGE.r + 0.05, wet = Math.hypot(b.x, b.z) < CAGE.puddle && !this.dry, k = mine ? 0 : low ? wet ? 3.4 : 0.42 : 0.05, f = Math.exp(-k * h); b.vx *= f; b.vz *= f; if (wet && low && !this.inWet && Math.hypot(b.vx, b.vz) > 2) this.say('splash'); this.inWet = wet;
      if (Math.abs(b.z) > CAGE.W - CAGE.r) { const v = Math.abs(b.vz); b.z = Math.sign(b.z) * (CAGE.W - CAGE.r); if (v > 1.5 && !mine) this.say('wire', v, [b.x, b.y, Math.sign(b.z) * CAGE.W, 1]); b.vz *= -0.62; b.vx *= 0.92; }
      if (Math.abs(b.x) > CAGE.L - CAGE.r) {
        const s = Math.sign(b.x), frame = !mine && Math.abs(b.x) < CAGE.L + 0.1 && (Math.abs(Math.abs(b.z) - CAGE.half) < 0.17 && b.y < 2.05 || Math.abs(b.z) < CAGE.half && Math.abs(b.y - 2) < 0.15);
        if (frame && b.vx * s > 0) { this.say('post', Math.abs(b.vx)); b.x = s * (CAGE.L - CAGE.r - 0.02); b.vx *= -0.6; b.vz += (Math.random() - 0.5) * 3; this.shot = null; }
        else if (Math.abs(b.z) < CAGE.half && b.y < 2) { if (this.phase === 'play') { const us = b.x > 0; this.score[us ? 0 : 1]++; this.won = us; this.phase = 'over'; this.phT = 0; this.shot = null; this.say('goal', us, b.by); } b.vx *= Math.exp(-9 * h); b.x = s * Math.min(Math.abs(b.x), CAGE.L + 0.8); }
        else { const v = Math.abs(b.vx); b.x = s * (CAGE.L - CAGE.r); if (v > 1.5 && !mine) this.say('wire', v, [s * CAGE.L, b.y, b.z, 0]); b.vx *= -0.62; b.vz *= 0.92; }
      }
    }
  }
  // How sure a keeper is of a shot. In the first minute the other one is wide awake; then he gets tired. Yours lets nothing through before that.
  sure(q) {
    const H = this.help, S = this.shot, t = this.t; if (!q.team) return t < CAGE.secs ? 1 : clamp(H.ours - Math.max(0, t - 95) * 0.006, 0.2, 1);
    return t < H.wake ? 1 : clamp(H.hold * (0.55 + 0.45 * this.level) - (t - H.wake) * 0.005 - S.k * 0.12, 0.06, 0.9);
  }
  keep(q, dt) {
    const b = this.b, L = CAGE.L, s = q.team ? -1 : 1, line = -s * (L - 0.5), k = this.shot && b.vx * -s > 0 ? fbKeep(this, q, this.sure(q), line, 0.62) : null;
    if (k) { if (!q.act || q.act.n !== 'dive') { fbDo(q, 'dive', -k.t, { side: Math.sign(k.to - q.z) || 1, far: Math.abs(k.to - q.z), y: b.y }); this.say('dive', q); } q.z += Math.sign(k.to - q.z) * Math.min(Math.abs(k.to - q.z), k.v * dt); q.x += (line - q.x) * Math.min(1, dt * 8); q.vx = q.vz = 0; q.a = q.team ? Math.PI : 0; }
    else if (q.act && q.act.n === 'dive') { q.vx = q.vz = 0; }
    else { const z = clamp(b.z * (Math.abs(b.x + s * L) < 9 ? 0.5 : 0.25), -CAGE.half + 0.45, CAGE.half - 0.45), near = !this.own && Math.hypot(b.x + s * L, b.z) < CAGE.area + 0.2 && Math.hypot(b.vx, b.vz) < 3.5; return near ? [b.x, b.z, 4.4] : [line, z, 3]; }
    return null;
  }
  move(dt, rest) {
    const b = this.b, me = this.me, own = this.own, L = CAGE.L, W = CAGE.W, H = this.help, up = q => q.spin <= 0 && q.rec <= 0 && !q.lunge, px = b.x + b.vx * 0.25, pz = b.z + b.vz * 0.25, dist = q => Math.hypot(q.x - px, q.z - pz) - (q.on ? 0.7 : 0);
    const first = team => { let n = null; for (const q of this.men) if (q.team === team && q.role !== 'keeper' && up(q) && (!n || dist(q) < dist(n))) n = q; for (const q of this.men) if (q.team === team) q.on = q === n; return n; }, chase = rest ? [null, null] : [first(0), first(1)], mine = own === me, ours = own && !own.team, reach = Math.hypot(me.x - px, me.z - pz);
    const lane = !mine ? 0 : Math.atan2(-b.z, L - b.x);
    for (const q of this.men) {
      q.cd -= dt; const s = q.team ? -1 : 1, slow = q.team ? this.level : 1; let tx = q.hx, tz = q.hz, sp = 2.2, look = null;
      if (q.spin > 0) { q.spin -= dt; q.a += dt * 9; q.vx *= 0.9; q.vz *= 0.9; q.x += q.vx * dt; q.z += q.vz * dt; if (own === q) this.own = null; [q.x, q.z] = this.out(q.x, q.z, 0.3); continue; }
      if (q.todo) { q.todo.t -= dt; if (this.own !== q) q.todo = null; else if (q.todo.t <= 0) { const f = q.todo.f; q.todo = null; fbDo(q, 'kick', 0, { k: 0.5, a: q.a, x: b.x, z: b.z, y: b.y }); f(); } } // the leg is on its way
      if (!rest) {
        if (q.role === 'keeper') { const t = this.keep(q, dt); if (!t) { this.hands(q); continue; } [tx, tz, sp] = t; this.hands(q); look = Math.atan2(b.z - q.z, b.x - q.x); }
        else if (q.team && fbPress(this, q, dt, this.pitch)) { [q.x, q.z] = this.out(q.x, q.z, 0.3); q.step += Math.hypot(q.vx, q.vz) * dt; continue; }
        else if (this.own === q) { [tx, tz, sp, look] = this.lead(q, s, slow); } // not when the ball has just left the foot
        else if (!own && chase[q.team] === q && (q.team ? this.start <= 0 : this.to === q || reach > 3.5 && reach > dist(q) + 1.2 && this.start <= 0)) { tx = px; tz = pz; sp = 4.7 * slow; if (Math.hypot(b.x - q.x, b.z - q.z) < 0.75 && b.y < 1.1 && !fbLocked(this, q) && (Math.hypot(b.vx, b.vz) < 10 || this.to === q)) { fbTake(this, q); this.say('got', q); } }
        else if (q.team && ours && chase[1] === q) { const near = own !== me || this.rest > 0 || this.safe > 0 ? 2.2 : 0.85, gx = L - b.x, l = Math.hypot(gx, b.z) || 1; tx = b.x + gx / l * near; tz = b.z - b.z / l * near; sp = 4.6 * slow; look = Math.atan2(b.z - q.z, b.x - q.x); }
        else { // free: the own side runs clear of the ball and out of the way of a shot, the others stand between two of them and never in a heap
          const fr = q.role === 'front', sd = Math.sign(q.hz) || 1; if (q.team === 0) { tx = ours ? b.x + (fr ? 3.6 : sd > 0 ? 1.2 : -2.8) : q.hx + b.x * 0.5; tz = sd * (fr ? 3.9 : 3.4); if (mine && q.x > b.x) { const w = b.z + Math.tan(lane) * (q.x - b.x); if (Math.abs(tz - w) < 1.6) tz = w + (tz > w ? 1 : -1) * 1.7; } }
          else { tx = q.hx + clamp(b.x * 0.55, -4.5, 4.5); tz = clamp(q.hz + b.z * 0.3, -W + 0.9, W - 0.9); } tz += Math.sin(this.t * 0.7 + q.hx * 3 + q.hz) * 0.5; tx = clamp(tx, -L + 1.6, L - 1.6); tz = clamp(tz, -W + 0.9, W - 0.9); sp = 3.7 * slow; const d = Math.hypot(q.x - b.x, q.z - b.z), h = Math.hypot(q.x - me.x, q.z - me.z); if (own && d < 2.4) { tx = q.x + (q.x - b.x) / (d || 1) * 1.5; tz = q.z + (q.z - b.z) / (d || 1) * 1.5; } else if (h < 1.6) { tx = q.x + (q.x - me.x) / (h || 1); tz = q.z + (q.z - me.z) / (h || 1); }
          if (Math.hypot(tx - q.x, tz - q.z) < 0.5) look = Math.atan2(b.z - q.z, b.x - q.x);
        }
      } else if (this.phase === 'over') { const glad = (q.team === 0) === !!this.won; if (glad && q.role !== 'keeper') { tx = (this.won ? me.x : 0) + q.hz * 0.35; tz = (this.won ? me.z : 0) + q.hx * 0.2; sp = 5.6; } else { sp = 0.6; tx = q.x; tz = q.z; } if (!q.act && (!glad || q.role === 'keeper' || Math.hypot(tx - q.x, tz - q.z) < 1.5)) fbDo(q, glad ? 'cheer' : 'sad', 0, { k: (q.hx || 0) + (q.hz || 0) > 0 ? 1 : 0 }); } // the team runs to you, and then they jump
      const dx = tx - q.x, dz = tz - q.z, e = Math.hypot(dx, dz), v = Math.min(sp, e * 4), k = Math.min(1, dt * 5.5); q.vx += ((e > 0.05 ? dx / e * v : 0) - q.vx) * k; q.vz += ((e > 0.05 ? dz / e * v : 0) - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; const w = Math.hypot(q.vx, q.vz); q.step += w * dt; const a = look !== null && w < 2.6 ? look : w > 0.7 ? Math.atan2(q.vz, q.vx) : Math.atan2(b.z - q.z, b.x - q.x); q.a += fbAn(a - q.a) * Math.min(1, dt * 8);
      for (const o of this.men) if (o !== q) { const ox = q.x - o.x, oz = q.z - o.z, l = Math.hypot(ox, oz) || 0.01; if (l < 0.8) { q.x += ox / l * (0.8 - l) * 0.5; q.z += oz / l * (0.8 - l) * 0.5; } } const mx = q.x - me.x, mz = q.z - me.z, ml = Math.hypot(mx, mz) || 0.01; if (ml < 0.7) { q.x += mx / ml * (0.7 - ml); q.z += mz / ml * (0.7 - ml); } if (q.role === 'keeper') { q.x = clamp(q.x, -L + 0.3, L - 0.3); q.z = clamp(q.z, -W + 0.3, W - 0.3); } else [q.x, q.z] = this.out(q.x, q.z, 0.3);
    }
  }
  hands(q) { // what a keeper holds: a shot he made up his mind to hold, and every slow ball
    const b = this.b, s = q.team ? -1 : 1, S = this.shot && q.shot === this.shot, d = Math.hypot(b.x - q.x, b.z - q.z), v = Math.hypot(b.vx, b.vz); if ((S ? !q.will : q.cd > 0) || this.own || b.y > 2.4 || d > (S ? q.will ? 0.95 : 0.3 : 0.8)) return;
    q.cd = 0.8; this.idle = 0; this.shot = null;
    if (v > 5) { const side = Math.sign(b.z - q.z) || (Math.random() < 0.5 ? 1 : -1), to = q.team === 0; this.hit(q, to ? 6.5 : s * mtRnd(2.5, 5.5), 1.8, to ? mtRnd(-3, 3) : side * mtRnd(4.5, 8)); this.say('save', q); } // away to the side
    else { const to = q.team ? this.men.filter(o => o.team && o.role === 'back')[Math.random() < 0.5 ? 0 : 1] : this.me, x = to.x - b.x, z = to.z - b.z, l = Math.hypot(x, z) || 1, w = clamp(4 + l * 0.7, 5, 10); this.hit(q, x / l * w, 1.4, z / l * w); this.to = to; this.toT = 1.7; fbDo(q, 'kick', 0, { k: 0.4, a: Math.atan2(z, x), x: b.x, z: b.z, y: b.y }); this.say('pass', q); }
  }
  // Whoever has the ball, except you. Yours look for you; the others go for the goal, and pass when somebody is at their feet.
  lead(q, s, slow) {
    const b = this.b, me = this.me, L = CAGE.L, gx = s * L - q.x, g = Math.hypot(gx, q.z), a = (x, z) => Math.atan2(z - b.z, x - b.x), kick = (t, x, z, f) => { q.todo = { t, f }; q.aim = a(x, z); fbDo(q, 'kick', -t, { k: 0.6, a: q.aim }); };
    if (q.todo) return [q.x + Math.cos(q.aim) * 0.6, q.z + Math.sin(q.aim) * 0.6, 1.4, q.aim];
    const pass = (to, bend) => kick(0.24, to.x, to.z, () => { const x = to.x + (to.vx || 0) * 0.4 - b.x, z = to.z + (to.vz || 0) * 0.4 - b.z, l = Math.hypot(x, z) || 1, v = clamp(4.6 + l * 0.75, 5.5, 11); this.hit(q, x / l * v, 0.5, z / l * v); this.to = to; this.toT = 1.7; this.say('pass', q); }), shoot = () => kick(0.34, s * L, 0, () => { const z = (Math.random() < 0.5 ? -1 : 1) * mtRnd(0.5, 1.5), x = s * L - b.x, l = Math.hypot(x, z - b.z) || 1, v = 10.5 * slow + Math.random() * 2.5; this.hit(q, x / l * v, 1.2 + Math.random(), (z - b.z) / l * v); this.shot = { t: 0, k: 0.4, by: q }; this.say('shot', q); });
    if (!q.team) { const d = Math.hypot(me.x - q.x, me.z - q.z), clear = !this.pitch.foes.some(f => { const x = me.x - b.x, z = me.z - b.z, l = Math.hypot(x, z) || 1, t = ((f.x - b.x) * x + (f.z - b.z) * z) / l; return t > 0.5 && t < l - 0.4 && Math.abs((f.x - b.x) * z - (f.z - b.z) * x) / l < 0.7; });
      if (this.solo > 0 && !(this.call > 0)) { if (g < 7.5 && q.keep > 0.4) shoot(); return [q.x + s * 2, q.z * 0.85, 4.2, null]; } // stuck(): he does not give it back into the corner
      if (d > 1.8 && (this.call > 0 && q.keep > 0.12 || q.keep > 0.55 && clear || q.keep > 1.5)) pass(me); else if (g < 5.5 && q.keep > 2.2) shoot(); return [q.x + s * 2, q.z * 0.9, 3.4, null]; }
    const press = Math.hypot(me.x - q.x, me.z - q.z) < 2.2 || this.pitch.mates.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 1.2); if (g < (this.help === FB_HELP.breaker ? 8.5 : 7) && q.keep > 0.5) shoot(); else if (press && q.keep > 0.7) { let to = null, bs = -1e9; for (const o of this.pitch.foes) if (o !== q) { const l = Math.hypot(o.x - q.x, o.z - q.z), w = s * (o.x - q.x) - Math.abs(o.z - q.z) * 0.3 - (l < 2.5 ? 6 : 0) + Math.random() * 2; if (w > bs) { bs = w; to = o; } } pass(to); }
    const h = Math.hypot(q.x - me.x, q.z - me.z), side = h < 3 && me.x * s > q.x * s ? (q.z > me.z ? 1.6 : -1.6) : 0; return [q.x + s * 2, clamp(q.z * 0.92 + side, -CAGE.W + 1, CAGE.W - 1), 4.0 * slow, null];
  }
}
const cageTo = (x, z) => { const dx = x - CAGE.x, dz = z - CAGE.z, c = Math.cos(CAGE.a), s = Math.sin(CAGE.a); return [dx * c + dz * s, dz * c - dx * s]; }, cageFrom = (x, z) => { const c = Math.cos(CAGE.a), s = Math.sin(CAGE.a); return [CAGE.x + x * c - z * s, CAGE.z + x * s + z * c]; };
const cageS = f => { if (AUDIO.ctx && NATURE.out) f(); }, wireRing = k => cageS(() => { for (let i = 0; i < 5; i++) voice('triangle', 620 + i * 210 + Math.random() * 60, 600 + i * 200, 0.5, 0.05 * k, i * 0.012, 0, 0.002); hiss(0.22, 0.12 * k, 'bandpass', 2400, 1400, 0, 0, 2); }), ballThud = k => cageS(() => { voice('sine', 170, 70, 0.12, 0.4 * k, 0, 0, 0.002); hiss(0.05, 0.14 * k, 'bandpass', 900, 500, 0, 0, 1); });
// What one hears, sees and feels of it. ev: [what, how hard or who, more]
function cageEvent(M, [e, a, at]) {
  const b = M.b, [u, v] = cageFrom(b.x, b.z), X = u * PX, Y = v * PX, wet = !M.dry && Math.hypot(b.x, b.z) < CAGE.puddle + 0.4;
  if (e === 'kick') { ballThud(0.7 + 0.5 * a); fbFeel(a); burst(X, Y, wet ? '#c8d4dc' : '#6f7478', 4 + a * 8, 0.12); } else if (e === 'shot') ballThud(1); else if (e === 'pass') ballThud(0.5); else if (e === 'touch') ballThud(0.13); else if (e === 'take') ballThud(0.28); else if (e === 'got') ballThud(0.22);
  else if (e === 'win') { ballThud(0.6); stopTime(0.03); burst(X, Y, '#6f7478', 5, 0.12); } else if (e === 'lost') { ballThud(0.6); shakeCamera(1.5); } else if (e === 'missed') cageS(() => hiss(0.26, 0.1, 'bandpass', 700, 260, 0, 0, 0.7)); else if (e === 'tell') cageS(() => hiss(0.16, 0.05, 'bandpass', 1500, 2300, 0, 0, 3)); else if (e === 'reach' || e === 'swing') cageS(() => hiss(0.12, 0.05, 'bandpass', 600, 1100, 0, 0, 1)); else if (e === 'call') cageS(() => { voice('triangle', 520, 700, 0.13, 0.05, 0, 0, 0.02); });
  else if (e === 'hint') lesson('cagekick', STILL_JOBS.e_match[1](), 6);
  else if (e === 'bounce') ballThud(Math.min(0.4, a * 0.05)); else if (e === 'wire') { wireRing(Math.min(1.4, 0.3 + a * 0.08)); M.shook = at ? [...at, Math.min(1, a / 12)] : null; } else if (e === 'post') { cageS(() => { voice('triangle', 1180, 1170, 0.7, 0.1, 0, 0, 0.002); voice('sine', 590, 586, 0.9, 0.12, 0, 0, 0.002); }); stopTime(0.035); shakeCamera(1.5); cageOh(0.8); }
  else if (e === 'save') { ballThud(0.9); if (a.team) { stopTime(0.04); cageOh(0.6); } } else if (e === 'splash') { cageS(() => hiss(0.35, 0.16, 'bandpass', 1200, 500, 0, 0, 0.8)); burst(X, Y, '#c8d4dc', 9, 0.1); } else if (e === 'bump') { shakeCamera(2); sfx('thump', 0.4); }
  else if (e === 'goal') { wireRing(2); ballThud(1); M.shook = [b.x > 0 ? CAGE.L + 0.95 : -CAGE.L - 0.95, b.y, b.z, 0, 1.6]; stopTime(0.07); slowMotion(a ? 0.9 : 0.4, 0.3); R.zoomPunch = a ? 0.45 : 0.2; shakeCamera(a ? 3.5 : 2); cageOh(a ? 1.5 : 0.7, a); fbDo(M.me, a ? 'cheer' : 'sad', 0); banner(a ? 'Goal!' : 'They score', `${M.score[0]} : ${M.score[1]}`); }
}
// Nine throats behind wire: "oh", or, for a goal of yours, louder and upwards.
const cageOh = (k, glad) => cageS(() => { for (let i = 0; i < 5; i++) { const f = (150 + i * 37 + Math.random() * 14) * (glad ? 1.5 : 1); voice('sawtooth', f * (glad ? 0.8 : 1.08), f * (glad ? 1.12 : 0.84), glad ? 0.95 : 0.5, 0.022 * k, i * 0.02 + 0.05, (i - 2) * 0.3, 0.06); } hiss(glad ? 1.1 : 0.5, 0.05 * k, 'bandpass', glad ? 700 : 620, glad ? 1050 : 420, 0.05, 0, 1.6); });
Object.assign(jobs.e_match, {
  begin() { const st = challenge(); EJ.cage = new CageRules({ level: st === CHALLENGE.breaker ? 1.1 : (st === CHALLENGE.gentle ? 0.8 : 0.92) - softOf('e_match') * 0.8, help: fbHelp(), zap: zapWith() }); EJ.cage.t = earthProg().cageT || 0; const [x, z] = cageFrom(-4, 0), p = G.player; p.x = x * PX; p.y = z * PX; p.vx = p.vy = p.kbx = p.kby = 0; p.angle = R.cam.yaw = CAGE.a; R.cam.ready = false; remark(EW.E121); },
  anchor: () => CAGE, reach: 40, free: () => true, left: 'Two all. They will wait for you.',
  step(dt) {
    const M = EJ.cage; if (!M) return; if (M.phase === 'play') earthProg().cageT = Math.round(M.t); if (!G.prog.cageTold && !remarksBusy()) { G.prog.cageTold = 1; lesson('cage', 'The ball stays at your feet. Click to shoot or pass, hold for more. Click without it: take it, or call for it.', 9); } /* after ARIA, not over her */ const p = G.player, hu = R.hero && R.hero.userData, [sx, sz] = fbStep(M, dt); if (sx || sz) { const c = Math.cos(CAGE.a), s = Math.sin(CAGE.a); p.x += (sx * c - sz * s) * PX; p.y += (sx * s + sz * c) * PX; } let [x, z] = cageTo(p.x / PX, p.y / PX); const [ax, az] = fbAside(M, x, z, CAGE.r), [X, Z] = M.out(x + ax, z + az), edge = !ax && !az && Math.hypot(X - x, Z - z) > 0.004 && Math.abs(Z) < CAGE.area + 0.1; if (X !== x || Z !== z) { const [u, v] = cageFrom(X, Z); p.x = u * PX; p.y = v * PX; x = X; z = Z; } // the wire holds you as it holds the ball
    p.bufAtk = 0; const look = (lookMode() ? R.cam.yaw : p.angle) - CAGE.a, ev = M.step(dt, { x, z, edge, a: look, hold: !!(AIM.fire || held(' ')) && !(G.dialogueGrace > 0), dash: p.dashT > 0, step: hu && hu.anim && hu.anim.base && GAIT[hu.anim.base.name] && M.me.vx ** 2 + M.me.vz ** 2 > 1 ? hu.anim.t / hu.anim.base.duration * 2 % 1 : undefined });
    if (M.whistle) { M.whistle = false; if (!M.dry && dragonHere() && kilnAge() > 0) { M.dry = 1; const [u, v] = cageFrom(0, 0); for (let i = 0; i < 18; i++) puff(u * PX, v * PX, '#c8ccd0', 0.4); flashLight(u * PX, v * PX, '#ff9a3a', 5); cageS(() => hiss(1.6, 0.13, 'highpass', 2500, 5200, 0, 0, 0.7)); } }
    for (const e of ev) cageEvent(M, e);
    if (M.phase === 'over' && M.phT > (M.won ? 3.4 : 2.6)) { const won = M.won; EJ.cage = null; earthProg().cage = won ? 1 : 2; playDialogue(earthL(won ? 'E122' : 'E123', 'E124'), () => jobDone('e_match')); }
  },
  drop() { if (EJ.cage && EJ.cage.t > 30) jobTried('e_match'); EJ.cage = null; }, skip() { EJ.cage = null; jobDone('e_match'); },
});
