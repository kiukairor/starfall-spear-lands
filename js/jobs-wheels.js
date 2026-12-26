// EARTH: the jobs done at a wheel. The plates (what breaks is heard, never shown), the empty bus. The table of jobs and all words are People's (js/earthtale.js, js/earthwords.js);
// here is only what happens between "yes" and "done". Streets call step() (js/earthlink.js).
// Nothing is counted on the screen, no job can be lost for good, and each has a way for somebody who drives slowly and badly: see easyWay().

const JW = { plates: null, bus: null, cut: null, guide: null, loopT: 0 };
// 0 for the youngest level (Stargazer), 1 Explorer, 2 Starbreaker
const easyWay = () => { const c = challenge(); return c === CHALLENGE.gentle ? 0 : c === CHALLENGE.breaker ? 2 : 1; };

// ---------- A cut to black and back, inside the picture ----------
function cutBlack(mid, wait = 0.5) { const c = JW.cut; if (c && c.mid) { const f = c.mid; c.mid = () => { f(); mid(); }; c.wait = Math.max(c.wait, wait); return; } JW.cut = { t: c && c.t > 0.6 ? 0.45 : 0, mid, wait }; } // asked for twice: both things happen in the same dark
function stepJobCut(dt) { const c = JW.cut; if (!c) return; c.t += dt; if (c.mid && c.t > 0.6) { const f = c.mid; c.mid = null; f(); R.cam.ready = false; } if (c.t > 1.2 + c.wait + 0.7) JW.cut = null; }
function viewCut() {
  const c = JW.cut, a = !c ? 0 : c.t < 0.6 ? c.t / 0.6 : c.t < 0.6 + c.wait ? 1 : clamp(1 - (c.t - 0.6 - c.wait) / 0.9, 0, 1); if (!JW.black || JW.black.parent !== R.world) { if (!a) return; JW.black = new THREE.Mesh(track(new THREE.PlaneGeometry(6, 4)), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, depthTest: false, depthWrite: false, fog: false })); JW.black.renderOrder = 9999; JW.black.frustumCulled = false; R.world.add(JW.black); }
  JW.black.visible = a > 0.001; if (!JW.black.visible) return; JW.black.material.opacity = a; const e = R.camera; JW.black.quaternion.copy(e.quaternion); JW.black.position.set(0, 0, -(e.near * 1.5 + 0.2)).applyQuaternion(e.quaternion).add(e.position);
}

// ---------- The co-driver ----------
// Someone beside you says where to turn, shortly before it, like people do. On the hardest level only when you have gone wrong for ten seconds.
const TURN_WORDS = { left: ['aria', 'Left here.'], right: ['aria', 'Right here.'], back: ['aria', 'That was our street. We turn round when we can.'], near: ['aria', 'There. Slowly now.'] }; // People's table has them too (EW.LEFT, EW.RIGHT, EW.BACK, EW.NEAR); these are for as long as it is not loaded
const turnSay = w => { if (remarksBusy() && Voice.who !== 'radio') return false; if (w === 'back') { const B = JW.backs || (JW.backs = { n: 0, at: -99, ok: 0 }); if (G.time - B.at > 150) B.n = 0; if (B.n >= 2 || G.time - B.at < 25) return true; B.n++; B.at = G.time; } /* said twice, then not again before you have been on the right street for a while */ remark(typeof EW !== 'undefined' && EW[w.toUpperCase()] || TURN_WORDS[w]); return true; };
function routeOf(way) { // way: [[x, z], ...] in metres, from here to there
  const P = []; for (let i = 0; i + 1 < way.length; i++) { const [x0, z0] = way[i], [x1, z1] = way[i + 1], d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 2)); if (d < 0.01) continue; for (let k = 0; k < n; k++) P.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); } P.push(way[way.length - 1]);
  const turns = [], N = earthLanes().nodes, H = (a, b) => Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]); for (let i = 9; i < P.length - 9; i++) { const a = angleOff(H(i - 9, i - 4), H(i + 4, i + 9)); if (Math.abs(a) < 0.62) continue; const last = turns[turns.length - 1]; if (last && i - last.i < 12) { if (Math.abs(a) > Math.abs(last.a)) { last.i = i; last.a = a; } } else if (N.some(n => n.out.length > 2 && Math.hypot(n.x - P[i][0], n.z - P[i][1]) < n.r + 9)) turns.push({ i, a }); }
  return { P, turns, i: 0, wrong: 0, told: -99, at: P[P.length - 1] };
}
function stepCoDriver(g, k, dt, again) { // again(): a new way from where you are now
  const x = G.player.x / PX, z = G.player.y / PX, v = Math.abs(k.speed) / PX; g.t = (g.t || 0) - dt; if (g.t > 0) return g; g.t = 0.15; let bd = 1e9, bi = g.i; for (let i = Math.max(0, g.i - 12); i < Math.min(g.P.length, g.i + 40); i++) { const d = Math.hypot(g.P[i][0] - x, g.P[i][1] - z); if (d < bd) { bd = d; bi = i; } }
  const back = bi < g.i - 6; if (bd < 16 && !back) g.i = bi; if (JW.backs) { if (bd < 12 && !back) { if (v > 2 && (JW.backs.ok += 0.15) > 10) JW.backs.n = 0; } else JW.backs.ok = 0; } const hard = easyWay() === 2; if (bd > 20 || back && v > 2) { g.wrong += 0.15; if (g.wrong > (hard ? 10 : 3.5)) { if (G.time - g.told > 25) { if (!turnSay('back')) return g; } const n = again(); n.told = G.time; n.lost = true; return n; } } else g.wrong = Math.max(0, g.wrong - 0.3);
  if (!hard || g.lost) for (const t of g.turns) { const far = (t.i - g.i) * 2; if (t.done || far < 5) continue; if (far < 13 + v * 2.5) { if (turnSay(t.a < 0 ? 'left' : 'right')) t.done = true; } break; } return g;
}
// Quiet help from the second try on, and for whoever is in trouble: the wheel knows the way a little. The more, the less the hands do; whoever turns it hard the other way still wins.
function leadWheel(k, inp, g, much) {
  if (!g || !(much > 0) || inp.throttle < -0.1 || k.speed < 0.4 * PX || k.hall) return; const q = LEAD, s0 = inp.steer; q.throttle = 1; q.steer = 0; const at = { P: g.P, f: g.i }, r = driveRoute(at, k, q, 99); if (r.off > 11 || Math.abs(q.want) > 1.5) return;
  const h = much * (Math.sign(s0) === -Math.sign(q.steer) && Math.abs(s0) > 0.9 ? 0.75 : 1); inp.steer = clamp(s0 * (1 - h) + q.steer * h, -1, 1); const v = k.speed / PX; if (inp.throttle > 0 && q.throttle < 0 && v > 4) inp.throttle = mix(inp.throttle, q.throttle, Math.min(1, much * 1.3)); // and it goes a little slower into a bend
}
const LEAD = { throttle: 0, steer: 0, want: 0 };
// Drives by itself along a guide: the bus when you are a passenger, and the drivers of the tests.
function driveRoute(g, k, inp, vmax = 99, lat = 3.4) {
  const x = G.player.x / PX, z = G.player.y / PX, v = Math.abs(k.speed) / PX, W = VEHICLES[k.kind].road, P = g.P, n = P.length; let bd = 1e9; for (let i = g.f || 0, e = Math.min(n, (g.f || 0) + 40); i < e; i++) { const d = Math.hypot(P[i][0] - x, P[i][1] - z); if (d < bd) { bd = d; g.f = i; } } const at = o => P[Math.min(n - 1, (g.f || 0) + Math.round(o / 2))], a = at(3 + W.L * 0.75 + v * 0.45), e = angleOff(k.heading, Math.atan2(a[1] - z, a[0] - x)); let want = vmax; for (let s = 2; s < 10 + v * v / 5; s += 2) { const p0 = at(s), p1 = at(s + 5), p2 = at(s + 10), b = Math.abs(angleOff(Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), Math.atan2(p2[1] - p1[1], p2[0] - p1[0]))); if (b > 0.03) want = Math.min(want, Math.sqrt(lat * 5 / b + 2 * 2.4 * Math.max(0, s - 2))); }
  const left = (n - 1 - g.f) * 2; if (left < 30) want = Math.min(want, Math.sqrt(2 * 2 * Math.max(0, left - 1.5))); want = Math.max(want, left > 4 ? 1.8 : 0); inp.steer = clamp(e * 2.5, -1, 1); inp.want = e; inp.throttle = v > want + 0.5 ? -clamp((v - want) / 2, 0.2, 1) : v < want ? 1 : 0; return { left, off: bd };
}

// ---------- Off the way for fifteen seconds ----------
// Whoever is off the way that long and does not come nearer to it, or stands wedged with the foot down, is set back in the dark at the last point of it they had reached: standing, facing along it, the engine on.
// It costs nothing but the time. On the easiest level it comes sooner, and she says so before.
const BW = { key: '', best: 0, t: 0, push: 0, P: null, i: 0, was: 0, tick: 0, x: 0, z: 0, n: 0 };
const backAfter = () => [9, 15, 15][easyWay()];
function keepWay(key, k, dt, then, g = JW.guide) { // in every step while you drive along a way (JW.guide). then(): the job lays its way anew
  if (!g || !k || JW.cut) return; stillHelp(k, dt, g); const x = G.player.x / PX, z = G.player.y / PX, n = g.P.length, q = g.P[Math.min(g.i, n - 1)], off = Math.hypot(q[0] - x, q[1] - z), rem = (n - 1 - g.i) * 2 + off, id = key + Math.round(g.at[0]) + ',' + Math.round(g.at[1]);
  if (BW.key !== id) { Object.assign(BW, { key: id, best: rem, t: 0, push: 0, P: g.P, i: g.i, was: rem, tick: 0, x, z }); return; }
  if (Math.hypot(x - BW.x, z - BW.z) > 2.5 || Math.abs(DRIVE_IN.throttle) < 0.2 || k.limit === 0) { BW.x = x; BW.z = z; BW.push = 0; } else BW.push += dt;
  if (rem < BW.best + 6) { BW.best = Math.min(BW.best, rem); BW.t = 0; if (off < 9) { BW.P = g.P; BW.i = g.i; } } else if ((BW.tick += dt) > 0.5) { if (rem > BW.best + 8) BW.t += BW.tick * (rem < BW.was - 1 ? 0.5 : 1); BW.tick = 0; BW.was = rem; }
  if (BW.t > backAfter() && rem > BW.best + 20 || BW.push > backAfter() + 3) { const P = BW.P, i = BW.i, wedged = BW.push > BW.t; BW.t = BW.push = 0; if (easyWay() < 2 && !wedged && G.time - (JW.backs ? JW.backs.at : -99) > 14) { if (easyWay() === 0) JW.backs = null; turnSay('back'); } cutBlack(() => { if (roadRide() !== k) return; setBack(k, P, i); BW.key = ''; if (then) then(); }, 0.5); }
}
// Whoever stands for half a minute without touching anything is told what there is to do, like with the key R: the keys of the vehicle, the goal, the next corner. Whoever stands in the way backs off a little.
const STOOD = { t: 0, x: 0, z: 0, n: 0 };
function stillHelp(k, dt, g) {
  const x = G.player.x / PX, z = G.player.y / PX; if (Math.hypot(x - STOOD.x, z - STOOD.z) > 1.5 || k.limit === 0 || JW.cut) { STOOD.x = x; STOOD.z = z; STOOD.t = STOOD.n = 0; return; } if ((STOOD.t += dt) < 30 || remarksBusy()) return; STOOD.t = 0; if (STOOD.n++ > 2) return;
  if (typeof whatNow === 'function') { STOOD.auto = true; whatNow(); STOOD.auto = false; /* nobody pressed anything: words, but nobody is moved (freeRide) */ } for (const c of TR.cars) if (c.v < 0.1 && c.wait > 4 && !(c.back > 0) && Math.hypot(c.x - x, c.z - z) < 16) { c.back = 14; c.rest = 12; } const t = g && g.turns.find(t => t.i > g.i + 2); if (t && (t.i - g.i) * 2 < 70) turnSay(t.a < 0 ? 'left' : 'right');
}
// The place itself: a car's length free of walls and of what stands there; whoever drives there makes room while it is dark.
function setBack(k, P, i) {
  const W = VEHICLES[k.kind].road, e = W.len / 2, n = P.length; let to = null; for (let j = 0; j < 46 && !to; j++) for (const m of [i - j, i + j]) { if (m < 0 || m > n - 2) continue; const a = P[m], b = P[Math.min(n - 1, m + 3)], h = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(h), s = Math.sin(h); if ([-e, 0, e].every(o => landD(a[0] + c * o, a[1] + s * o) < -W.wid / 2 - 0.15 && !blockedAt((a[0] + c * o) * PX, (a[1] + s * o) * PX, W.wid / 2 * PX))) { to = { x: a[0], z: a[1], h }; break; } }
  if (!to) return false; standAt(k, to.x, to.z, to.h); return true;
}
function standAt(k, x, z, h) {
  const p = G.player; p.x = x * PX; p.y = z * PX; p.kbx = p.kby = 0; p.angle = k.heading = k.course = h; k.speed = 0; k.outing = k.wedge = null; k.stuck = 0; k.leave = k.pull = false; if (k.trail) k.trail = newTrail(x, z, h); for (let i = TR.cars.length - 1; i >= 0; i--) { const c = TR.cars[i]; if (!c.keep && Math.hypot(c.x - x, c.z - z) < VEHICLES[k.kind].road.len / 2 + c.W.len / 2 + 7) TR.cars.splice(i, 1); } R.cam.ready = false; BW.n++; if (JW.plates) { JW.plates.rest = Math.max(JW.plates.rest, 2.5); JW.plates.ax = JW.plates.ay = 0; } if (easyWay() === 0) JW.backs = null; // the next time she says it again
}
// One key puts down what you have taken on, whenever you like. Nothing is lost: the lamp burns again, and what helped you is kept. js/game.js asks here, js/bonus.js shows the line.
function leaveJob() {
  if (JW.cut || G.cine || G.dialogue || WHEELS.falling) return false; if (earthJob) { const id = earthJob, go = () => { if (earthJob === id) jobDrop(); }; sfx('tick', 0.5); if (id === 'e_lines' && TL.on) linesLeave(go); else if (roadRide() && roadRide().job === id) cutBlack(() => { const k = roadRide(); if (k) k.speed = 0; go(); }, 0.3); else go(); return true; }
  if (typeof LD !== 'undefined' && LD.on) { sfx('tick', 0.5); lastRest(!LD.rest); return true; } return typeof FARE !== 'undefined' && !!FARE.who && Math.abs(G.kart ? G.kart.speed : 0) < 3 * PX && fareLeave();
}
const leaveLine = () => (earthJob ? `${K('b')} to put the job down` : typeof LD !== 'undefined' && LD.on ? (LD.rest ? `${K('b')} to go on to the station` : `${K('b')} to leave it for now`) : typeof FARE !== 'undefined' && FARE.who ? `stop and ${K('b')} to let them out` : '');

// ---------- Vehicles that belong to a job ----------
// You may get out and walk about. It stands where you left it, and it is still the job when you get in again.
function jobRide(id, kind, car) { BW.key = ''; const k = startRide(kind, car); k.job = id; k.loan = undefined; WHEELS.jobDrive = true; towAway(20, true); return k; }
const jobVehicle = id => { const k = roadRide(); if (k && k.job === id) return { x: G.player.x / PX, z: G.player.y / PX, k }; const c = WHEELS.list.find(c => c.job === id && !c.dead); return c ? { x: c.x, z: c.z, c } : null; };
function endJobRide(id, away) { const v = jobVehicle(id); if (v && v.k) { v.k.job = null; if (away) getOut(true); } if (v && v.c) v.c.job = v.c.rec && (v.c.rec.job = undefined); if (away) { const c = WHEELS.list.find(c => Math.hypot(c.x - v?.x, c.z - v?.z) < 0.6); if (c) { earthProg().cars = earthProg().cars.filter(q => q !== c.rec); dropStanding(c); } } WHEELS.jobDrive = false; WHEELS.onE = null; JW.guide = null; }

// ---------- Forty-one plates ----------

const PLATES = { all: 41, enough: [18, 29, 29], shake: [7.6, 6, 5], kerb: [4.2, 2.8, 2], most: [1, 2, 3] };
// Quiet help from the second try on, and nobody mentions it: 0 at the first, 1 at the second, 2 from the third; never on the hardest level. The count is kept in js/earthtale.js.
const helpOf = id => (typeof jobHelp === 'function' ? jobHelp(id) : easyWay() === 2 ? 0 : Math.min(2, (JW.tries && JW.tries[id]) || 0));
function missed(id) { if (typeof jobTried === 'function') return jobTried(id); JW.tries = JW.tries || {}; JW.tries[id] = (JW.tries[id] || 0) + 1; return helpOf(id); }
function platesRing(q) { // forty-one plates in straw: small bells, never the same twice
  if (!canPlay()) return; const n = 2 + Math.round(q * 6); for (let i = 0; i < n; i++) { const f = 1900 + Math.random() * 2300, t = Math.random() * 0.16; voice('sine', f, f * 0.998, 0.16 + Math.random() * 0.34, 0.014 + 0.03 * q, t, Math.random() * 0.6 - 0.3, 0.002); if (i % 2) voice('triangle', f * 1.51, f * 1.5, 0.12, 0.006 + 0.012 * q, t, 0, 0.002); } }
function plateBreaks(n) { if (!canPlay()) return; for (let i = 0; i < n; i++) { const t = i * 0.24; hiss(0.06, 0.34, 'bandpass', 2300, 1300, t, 0, 1.3); voice('triangle', 940, 610, 0.07, 0.17, t, 0, 0.001); hiss(0.16, 0.1, 'highpass', 4200, 3000, t + 0.03, 0, 0.8); voice('sine', 2650, 2500, 0.05, 0.05, t + 0.07, 0, 0.001); } hiss(0.55, 0.05, 'bandpass', 700, 1500, n * 0.24 + 0.12, 0.35, 1.6); } // and Basile, breathing in
function startPlates() {
  const q = earthPlaces().kiln, e = earthPlaces().arch, way = streetWay(q.x, q.z, e.x, e.z), a = way[0], b = way[Math.min(way.length - 1, 2)], k = jobRide('e_plates', 'van', { x: a[0], z: a[1], h: Math.atan2(b[1] - a[1], b[0] - a[0]), c: '#6a5a4c', load: 1 }); k.limit = [0.8, 0.95, 1][easyWay()] * [1, 0.93, 0.86][helpOf('e_plates')]; if (helpOf('e_plates') === 2) k.tough = true; k.lead = [0, 0.3, 0.55][helpOf('e_plates')];
  JW.plates = { whole: PLATES.all, broke: 0, rest: 1.5, ax: 0, ay: 0, chat: 0, from: G.time, runs: (JW.plates ? JW.plates.runs : 0) + 1, end: 0, lost: 0 }; JW.guide = routeOf(way); R.cam.ready = false; const wet = G.rain.k > 0.72 && !wheelSaid('E096'); if (wet) (earthProg().said || (earthProg().said = {})).E096 = 1; if (JW.plates.runs === 1) roadLine('E093', ...(wet ? ['E096'] : [])); else if (wet) roadLine('E096');
}
function hurtPlates(sev) { const P = JW.plates, H = helpOf('e_plates'), most = H === 2 ? 1 : Math.max(1, PLATES.most[easyWay()] - H), n = clamp(1 + Math.floor((sev - 1) / 0.45), 1, most); P.whole = Math.max(0, P.whole - n); P.broke++; P.rest = [0.9, 1.5, 2.4][H]; plateBreaks(n); if (P.broke === 1) roadLine('E094'); else if (P.broke === 2) roadLine('E095'); }
Object.assign(jobs.e_plates, {
  reach: 60, anchor: () => { const v = jobVehicle('e_plates'); return v || (JW.plates && JW.plates.lost > 0 ? { x: G.player.x / PX, z: G.player.y / PX } : earthPlaces().kiln); }, free: () => !jobVehicle('e_plates'),
  begin() { JW.plates = null; startPlates(); },
  step(dt) {
    const P = JW.plates; if (!P) return; const v = jobVehicle('e_plates'), k = v && v.k, L = easyWay(); P.rest -= dt;
    if (!v) { P.lost += dt; if (P.lost > 2.6 && !JW.cut) cutBlack(() => { if (earthJob !== 'e_plates') return; missed('e_plates'); startPlates(); roadLine('E093'); }); return; } // the van is no more. He has more plates; he has had all night
    if (!k) return; P.lost = 0; if (P.end) { P.end += dt; k.limit = 0; k.stay = true; const n = Math.floor((P.end - 1) * 11), was = P.told || 0; if (n > was && n <= P.whole) { P.told = n; if (canPlay()) { const f = 1500 + (n % 7) * 40; voice('sine', f, f, 0.05, 0.05, 0, 0.2, 0.001); hiss(0.02, 0.07, 'bandpass', 2600, 2200, 0, 0.2, 2); } } if ((P.end - 1) * 11 > P.whole + 7 && !remarksBusy()) endPlates(k); return; }
    const f = Math.min(1, dt * 11); P.ax += (clamp(k.rideAx || 0, -30, 30) - P.ax) * f; P.ay += (clamp(k.rideAy || 0, -30, 30) - P.ay) * f; const a = Math.hypot(P.ax, P.ay), ease = [1, 1.45, 2.1][helpOf('e_plates')], sev = Math.max(a / PLATES.shake[L], (k.jolt || 0) / PLATES.kerb[L]) / ease; if (sev > 1 && P.rest <= 0) hurtPlates(sev); else if (sev > 0.62 && P.rest < 0.5) { P.rest = Math.max(P.rest, 0.28); platesRing(sev); }
    const sp = Math.abs(k.speed) / PX; P.chat -= dt * sp * (0.12 + (k.on ? k.on.drum : 0)) * 0.55; if (P.chat < 0) { P.chat = 0.6 + Math.random(); platesRing(0.06 + 0.02 * sp * (k.on ? k.on.drum : 0)); }
    JW.guide = stepCoDriver(JW.guide, k, dt, () => { const e = earthPlaces().arch; return routeOf(streetWay(v.x, v.z, e.x, e.z)); }); keepWay('plates' + P.from, k, dt, () => { const e = earthPlaces().arch; JW.guide = routeOf(streetWay(G.player.x / PX, G.player.y / PX, e.x, e.z)); }); const e = earthPlaces().arch, d = Math.hypot(e.x - v.x, e.z - v.z); if (d < 34 && !P.near) { P.near = turnSay('near'); } if (d < 17 && sp < 1.2 || d < 7 && sp < 3) P.end = 0.01;
  },
  drop() { if (JW.plates && G.time - (JW.plates.from || G.time) > 30) missed('e_plates'); const v = jobVehicle('e_plates'); if (v && v.k) { v.k.stay = v.k.tough = false; v.k.limit = 1; v.k.lead = 0; } endJobRide('e_plates'); JW.plates = null; },
  skip() { endJobRide('e_plates'); JW.plates = null; jobDone('e_plates'); },
});
function endPlates(k) {
  const P = JW.plates, need = PLATES.enough[easyWay()] - [0, 8, 16][helpOf('e_plates')] * (easyWay() === 1 ? 1 : 0.4); k.stay = false; k.limit = 1; if (P.whole < need) { P.end = 0; P.told = 0; cutBlack(() => { if (earthJob === 'e_plates') { missed('e_plates'); endJobRide('e_plates', true); startPlates(); roadLine('E093'); } }, 0.9); return; }
  const all = P.whole === PLATES.all; if (all) earthProg().goldPlate = 1; endJobRide('e_plates'); JW.plates = null; k.load = 0; const done = () => jobDone('e_plates'); if (typeof EW !== 'undefined') playDialogue([all ? EW.E098 : EW.E097, EW.E099], done); else done();
}

// ---------- The empty bus ----------

const BUSJ = { least: 60, speed: [0.62, 0.86, 1], hold: [0.7, 1.2, 1.5], match: [4.5, 3, 2.3], stray: [6, 4.4, 4], reach: [3.4, 2.7, 2.5] };
// The same quiet help; the hunt and the poles have no try that ends, so there it grows with the time and with every pole that comes off.
function busHelp() { const h = helpOf('e_bus'), B = JW.bus; if (!B || easyWay() === 2 && !guided()) return h; return Math.max(h, B.phase === 'hunt' ? (B.t > 220 ? 2 : B.t > 120 ? 1 : 0) : B.downs > 3 ? 2 : B.downs > 1 ? 1 : 0); }
const holdOf = () => BUSJ.hold[easyWay()] * [1, 0.75, 0.5][busHelp()];
const strayOf = () => BUSJ.stray[easyWay()] + [0, 0.8, 1.6][busHelp()];
// The wires: the whole round as points three metres apart. w.i: the point nearest to (x, z); w.d: how far away it is
function wirePath() { if (TR.wire) return TR.wire; const c = { path: [], sum: [], lanes: [], seg: 0 }, L = trolleyLoop(); for (const l of L) pushLane(c, l); pushLane(c, L[0]); const W = [], end = c.lanes[c.lanes.length - 1].start; for (let s = 0; s < end; s += 3) { const q = pathAt(c, s, {}); W.push([q.x, q.z]); } const F = clearOfWalls(W.flat(), 0, 2.4); return (TR.wire = W.map((q, i) => [F[i * 2], F[i * 2 + 1]])); }
const WN = { i: 0, d: 0, x: 0, z: 0 };
function wireNear(x, z) { const W = wirePath(); let b = 1e9; for (let i = 0; i < W.length; i++) { const d = (W[i][0] - x) ** 2 + (W[i][1] - z) ** 2; if (d < b) { b = d; WN.i = i; } } WN.x = W[WN.i][0]; WN.z = W[WN.i][1]; WN.d = Math.sqrt(b); return WN; }
const busHome = () => { if (!JW.home) { const q = earthPlaces().busstop, w = wireNear(q.x, q.z); JW.home = { x: w.x, z: w.z, i: w.i }; } return JW.home; };
function loopBus(from) { // there is always one trolleybus on its round; until she has it back it is the empty one
  if (JW.world !== R.world) { JW.world = R.world; JW.home = null; TR.wire = null; TR.loop = null; TR.narrow = null; } const L = trolleyLoop(); if (!L.length) return null; let i = 0, s = 3; if (from) { let b = 1e9; L.forEach((l, j) => { for (let t = 0; t < l.len; t += 4) { const q = alongLane(l, t), d = Math.hypot(q.x - from.x, q.z - from.z); if (d < b) { b = d; i = j; s = t; } } }); } else { const x = G.player.x / PX, z = G.player.y / PX; let b = 0; L.forEach((l, j) => { const q = alongLane(l, 3), d = Math.hypot(q.x - x, q.z - z); if (d > b && d < 260) { b = d; i = j; } }); }
  const c = addTraffic('trolley', L[i], Math.min(s, L[i].len - 1), L, i); if (c) { c.keep = true; c.pace = 1; c.paint = PAINTS.trolley[0]; } return c;
}
// It has just gone round the corner when she tells you, and comes past the stop, lit and empty, about eight seconds later.
function busComes() { const c = theBus(), W = wirePath(), i = busHome().i, n = W.length; if (c && inSight(c.x, c.z)) return; for (const back of [24, 30, 38, 48]) { const q = W[(i - back + n) % n]; if (inSight(q[0], q[1])) continue; if (c) TR.cars.splice(TR.cars.indexOf(c), 1); loopBus({ x: q[0], z: q[1] }); return; } if (!c) loopBus(); }
// It keeps its timetable. On the two easier levels it is early: it rolls more slowly, and after a minute and a half, or before it gets too near the end of its round, it stands at a kerb
// with its door open and waits for its minute, as long as it takes. On the hardest it only dawdles for somebody who has lost it.
function busDawdle(c) {
  const L = easyWay(), B = JW.bus; if (B.phase !== 'hunt') return 1; if (L === 2 && !guided()) return B.t < 200 ? 1 : 1 - 0.25 * sstep(55, 110, Math.hypot(c.x - G.player.x / PX, c.z - G.player.y / PX));
  const n = wirePath().length, rest = (busHome().i - wireNear(c.x, c.z).i + n) % n * 3, N = earthLanes().nodes[nodeNear(c.x, c.z)]; if (!B.stand && (B.t > (guided() || easyWay() === 0 ? [15, 30, 50] /* on Starbreaker only for who is guided */ : [80, 95])[L] || rest > 200 && rest < 440) && Math.hypot(N.x - c.x, N.z - c.z) > 15) B.stand = true;
  return B.stand ? 0 : 1 - 0.5 * sstep([35, 50, 50][L], [80, 95, 95][L], B.t);
}
const atBus = c => { const x = G.player.x / PX - c.x, z = G.player.y / PX - c.z, s = Math.sin(c.h), q = Math.cos(c.h); return Math.abs(x * q + z * s) < (kindly() || guided() ? 8.6 : 7) && Math.abs(z * q - x * s) < 3.4; }; // on foot, anywhere along it; on the kinder levels at its ends, too: who came from behind stood at the bumper for 80 s
const theBus = () => TR.cars.find(c => c.keep && c.kind === 'trolley');
function stepBus(dt) { // always, job or not
  const mine = jobVehicle('e_bus'); if (!mine && !theBus() && !(G.kart && G.kart.hall) && (JW.loopT -= dt) <= 0) { JW.loopT = 1; loopBus(); } const c = theBus(); if (c) { const E = earthProg(); c.empty = !E.done.e_bus; c.pace = c.empty ? BUSJ.speed[easyWay()] * (earthJob === 'e_bus' && JW.bus ? (JW.bus.t > 240 ? 0.8 : 1) * busDawdle(c) * [1, 0.88, 0.75][busHelp()] : 1) : 0.8; }
  stepJobCut(dt); const k = roadRide(); if (k && k.kind === 'trolley') stepPoles(k, dt); if (JW.spark > 0) JW.spark -= dt;
}
const JW_POLE = 5.5; // where a pole touches the wire, metres behind the middle
function busSpark(x, z, k = 1) { JW.spark = 0.09; JW.sparkAt = [x, z, k]; if (canPlay()) { const q = nearEar({ x, z }); if (q.k > 0.03) { hiss(0.09, 0.22 * q.k * k, 'highpass', 3600, 2400, 0, q.pan, 0.9); voice('square', 118, 96, 0.08, 0.05 * q.k * k, 0, q.pan, 0.002); } } }
function stepPoles(k, dt) { // off the wires by more than four metres, and both poles drop
  const x = G.player.x / PX, z = G.player.y / PX; k.wireT = (k.wireT || 0) - dt; if (k.wireT <= 0) { k.wireT = 0.1; k.wireD = wireNear(x, z).d; }
  if (k.held && k.wireD < strayOf() - 0.6) k.held = false; if (!k.off && k.wireD > strayOf() + (k.held ? 3 : 0)) { /* just hooked on again, still beside the wires: they hold until you are back under them */ k.off = 0.001; k.limit = 0.17; if (JW.bus) JW.bus.downs = (JW.bus.downs || 0) + 1; busSpark(x - Math.cos(k.heading) * JW_POLE, z - Math.sin(k.heading) * JW_POLE, 1.4); if (canPlay()) { voice('triangle', 300, 60, 0.7, 0.14, 0.05, 0, 0.01); voice('sine', 90, 44, 0.3, 0.3, 0.32, 0, 0.004); } if (earthJob === 'e_bus') wheelOnce('E107', true) || turnSay('back'); } // what is left in the batteries: walking pace
  if (k.off) k.off += dt; if (k.hook > 0) { k.hook -= dt; k.speed *= Math.pow(0.02, dt); if (Math.floor(k.hook * 2) !== Math.floor((k.hook + dt) * 2) && canPlay()) hiss(0.05, 0.12, 'bandpass', 900, 700, 0, 0, 3); if (k.hook <= 0) { if (k.wireD < strayOf() + 1.8) { k.off = 0; k.limit = 1; k.held = true; busSpark(x, z, 1); if (canPlay()) voice('triangle', 60, 240, 0.8, 0.08, 0, 0, 0.1); k.hop = 5; } else busSpark(x, z, 0.4); } }
  if (!k.off && Math.abs(k.speed) > 3 * PX && (k.sparkT = (k.sparkT ?? 2) - dt) <= 0) { k.sparkT = 2 + Math.random() * 5; busSpark(x - Math.cos(k.heading) * JW_POLE, z - Math.sin(k.heading) * JW_POLE, 0.6); }
}
// Beside its front door, at its speed. Either side will do.
function besideBus(c, k) { const W = VEHICLES[k.kind].road, x = G.player.x / PX - c.x, z = G.player.y / PX - c.z, a = x * Math.cos(c.h) + z * Math.sin(c.h), b = Math.abs(-x * Math.sin(c.h) + z * Math.cos(c.h)) - (c.W.wid + W.wid) / 2, L = easyWay(), H = busHelp(); if (JW.bus && JW.bus.stand && c.v < 0.6) return Math.abs(a) < (c.W.len + W.len) / 2 + 2.2 && b < 4 && Math.abs(k.speed) < 5 * PX; /* it stands and waits: anywhere beside it, or in the queue behind it */ return a > 0.2 && a < c.W.len / 2 + W.len / 2 + 0.6 && b < BUSJ.reach[L] + 0.8 * H && Math.abs(k.speed / PX * Math.cos(k.heading - c.h) - c.v) < BUSJ.match[L] + 1.2 * H; }
function rollAside(k, c) { const W = VEHICLES[k.kind].road, p = lanePoint(c.x, c.z); for (let back = 12; back < 60; back += 3) { const s = p.s - back; if (s < 6) return null; const q = alongLane(p.l, s), sx = -Math.sin(q.h), sz = Math.cos(q.h); let o = 0; while (o < 9 && landD(q.x + sx * o, q.z + sz * o) < -W.wid / 2 - 0.06) o += 0.1; o -= 0.1; if (o < W.wid / 2 + 1.35) continue; const x = q.x + sx * o, z = q.z + sz * o; if (WHEELS.list.some(e => Math.hypot(e.x - x, e.z - z) < (W.len + VEHICLES[e.k].road.len) / 2 + 0.4) || TR.cars.some(e => e !== c && Math.hypot(e.x - x, e.z - z) < 5)) continue; return { x, z, h: q.h }; } return null; }
function boardBus(c) {
  const old = roadRide(); if (old) { const at = rollAside(old, c); if (at) { G.player.x = at.x * PX; G.player.y = at.z * PX; old.heading = at.h; } else old.gone = true; getOut(true); } // it rolls on without you and comes to rest at the side, behind the bus
  TR.cars.splice(TR.cars.indexOf(c), 1); const k = jobRide('e_bus', 'trolley', { x: c.x, z: c.z, h: c.h, c: c.paint }); k.speed = c.v * PX; k.st = c.st; k.door = c.door || 0; k.tough = true; k.pull = true; if (canPlay()) { voice('sine', 100, 55, 0.12, 0.3, 0, 0, 0.003); hiss(0.7, 0.14, 'bandpass', 1300, 500, 0.35, 0, 1.2); } JW.bus.phase = 'home'; R.cam.ready = true; WHEELS.onE = busKey; busGuide();
}
function busGuide() { const W = wirePath(), h = busHome(), i = wireNear(G.player.x / PX, G.player.y / PX).i, way = []; for (let j = i, n = 0; n <= W.length + BUSJ.least; j = (j + 1) % W.length, n++) { way.push(W[j]); if (j === h.i && n > (JW.bus && JW.bus.phase === 'home' && !JW.bus.long ? BUSJ.least : 1)) break; } JW.guide = routeOf(way); return JW.guide; }
function wireGuide() { const x = G.player.x / PX, z = G.player.y / PX, W = wirePath(), n = wireNear(x, z), q = W[(n.i + 4) % W.length], w = streetWay(x, z, q[0], q[1]); for (let i = 4; i < 14; i++) { const e = W[(n.i + i) % W.length]; w.push([e[0], e[1]]); } return (JW.guide = routeOf(w)); } // and some way along under them
// Lost for fifteen seconds among one-way lanes: black, and it stands under the wires again with its poles on. Nobody says a word about it.
function wiresFound(k) {
  const W = wirePath(), n = wireNear(G.player.x / PX, G.player.y / PX).i, free = (x, z, r) => !WHEELS.list.some(c => !c.dead && Math.hypot(c.x - x, c.z - z) < r) && !TR.cars.some(c => Math.hypot(c.x - x, c.z - z) < r + 3);
  for (let j = 2; j < 60; j++) { const i = (n + j) % W.length, a = W[i], b = W[(i + 2) % W.length], h = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(h), s = Math.sin(h); if (![-5, 0, 5].every(o => landD(a[0] + c * o, a[1] + s * o) < -1.4 && free(a[0] + c * o, a[1] + s * o, 3.6))) continue; G.player.x = a[0] * PX; G.player.y = a[1] * PX; k.heading = k.course = h; k.speed = 0; k.off = 0; k.limit = 1; k.hook = 0; k.held = false; k.outing = k.wedge = null; k.wireT = 0; k.wireD = 0; R.cam.ready = false; busGuide(); return; }
}
function busKey(k) { if (k.kind !== 'trolley') return false; if (k.off) { if (!(k.hook > 0) && Math.abs(k.speed) < 1.5 * PX && k.wireD < strayOf() + 1.6) k.hook = 3; else if (!(k.hook > 0)) k.pull = true; return true; } return false; }
Object.assign(jobs.e_bus, {
  reach: 1e9, anchor: () => jobVehicle('e_bus') || (theBus() || earthPlaces().busstop), free: () => true, // she lets you go: it comes round again
  begin() { JW.bus = { phase: 'hunt', beside: 0, t: 0, ready: 0, away: 0 }; busComes(); WHEELS.jobDrive = true; },
  step(dt) {
    const B = JW.bus; if (!B) return; B.t += dt; const k = roadRide(), c = theBus();
    if (B.phase === 'hunt') {
      if (k && !B.stand) stillHelp(k, dt);
      const s = earthPlaces().busstop, d = c ? Math.hypot(c.x - G.player.x / PX, c.z - G.player.y / PX) : 999; B.away = d > 230 && Math.hypot(s.x - G.player.x / PX, s.z - G.player.y / PX) > 230 ? B.away + dt : 0; if (B.away > 240) { jobDrop(); return; } if (!c) return;
      c.door = damp(c.door || 0, B.stand && c.v < 0.6 || k && besideBus(c, k) ? 1 : 0.12 + 0.1 * Math.sin(G.time * 2.3), 5, dt); // nobody has shut it
      if (k && besideBus(c, k)) { B.beside += dt; if (B.beside > holdOf() * 0.4 && !B.told) { B.told = 1; roadNow('E105'); } if (B.beside > holdOf()) B.ready = 1.4; } else { B.beside = Math.max(0, B.beside - dt * 0.7); if (B.beside === 0 && B.ready <= 0) B.told = 0; } B.ready -= dt; WHEELS.onE = q => { if (B.ready > 0 && B.phase === 'hunt') { boardBus(c); return true; } return false; };
      if (B.ready > 0) G.nearPlace = { kind: 'odd', text: 'jump across to its step', use: () => boardBus(c) }; else if (!k && c.v < 1.5 && atBus(c)) G.nearPlace = { kind: 'odd', text: 'get on', use: () => boardBus(c) }; return; }
    const v = jobVehicle('e_bus'); if (!v) { B.phase = 'hunt'; WHEELS.onE = null; return; } if (!v.k) return; if (typeof busRide === 'function') busRide(v, dt); /* js/earthtale.js: who wakes up, who waits at the kerb */ WHEELS.onE = busKey; if (!B.inside && !v.k.pull) { B.inside = 1; roadLine('E106'); }
    v.k.door = damp(v.k.door || 0, 0, 3, dt); if (v.k.off) { if (!(v.k.hook > 0) && v.k.wireD < strayOf() + 1.6) G.nearPlace = { kind: 'odd', text: 'hook the poles back on the wires', use: () => busKey(v.k) }; else if (!(v.k.hook > 0) && (B.far = (B.far || 0) + dt) > 6) { B.far = -14; turnSay('back'); } const lost = v.k.wireD > strayOf() + 1.6; if (!(v.k.hook > 0)) B.lostT = (B.lostT || 0) + dt; if (B.lostT > (lost ? [10, 15, 15] : [14, 28, 40])[easyWay()] && !JW.cut) { B.lostT = 0; cutBlack(() => { const q = jobVehicle('e_bus'); if (earthJob === 'e_bus' && q && q.k && q.k.off && !(q.k.hook > 0)) wiresFound(q.k); }, 0.8); } v.k.limit = v.k.hook > 0 ? 0.17 : lost ? [0.42, 0.34, 0.17][easyWay()] : 0.17; if (lost && easyWay() < 2) { v.k.lead = [0.6, 0.5][easyWay()]; if (!B.astray) { B.astray = 1; wireGuide(); } if (!(v.k.hook > 0) && JW.guide && JW.guide.i > JW.guide.P.length - 5) wireGuide(); JW.guide = stepCoDriver(JW.guide, v.k, dt, wireGuide); } return; } // too far for the hook: the way back to the wires, told like any other way
    B.lostT = 0; if (B.astray) { B.astray = 0; busGuide(); } { const L = easyWay(), a = L === 2 ? 0 : [[0.35, 0.5, 0.65], [0.15, 0.4, 0.6]][L][busHelp()]; v.k.lead = L === 2 ? 0 : a + (0.96 - a) * sstep(strayOf() * 0.3, strayOf() * 0.85, v.k.wireD || 0); } /* the wires hold it: the further it strays, the more it wants back under them */ if (JW.guide) { JW.guide = stepCoDriver(JW.guide, v.k, dt, busGuide); keepWay('bus', v.k, dt, () => { v.k.off = v.k.hook = 0; v.k.held = false; v.k.limit = 1; v.k.wireT = 0; busGuide(); }); } const h = busHome(), d = Math.hypot(h.x - v.x, h.z - v.z), sp = Math.abs(v.k.speed) / PX; if (d < 45 && !B.near && B.long) B.near = turnSay('near'); if (JW.guide && (JW.guide.P.length - JW.guide.i) * 2 < 200) B.long = true; if (d < 14 && sp < 1 && !v.k.pull && B.long) homeBus(v.k);
  },
  drop() { if (JW.bus && JW.bus.t > 30) missed('e_bus'); giveBus(); JW.bus = null; }, skip() { giveBus(); JW.bus = null; jobDone('e_bus'); },
});
jobs.e_plates.way = () => { const v = jobVehicle('e_plates'); return !v ? null : v.k ? earthPlaces().arch : { x: v.x, z: v.z, by: 'The van with the plates.' }; }; // R while you drive: the wedding, not the van you sit in
// On foot on the hardest level, where it never stands and waits, and it has gone past: nobody runs it down, but it goes round and brakes for whoever stands in the road. So R leads to the first place under its wires where one can be before it. Kept until it has passed there.
function busMeet() {
  const B = JW.bus, c = theBus(); if (!B || !c || easyWay() < 2 || B.phase !== 'hunt' || B.stand || B.t < 15 || roadRide()) { if (B) B.meet = null; return null; } const x = G.player.x / PX, z = G.player.y / PX; if (Math.hypot(c.x - x, c.z - z) < 45) return B.meet || null;
  const W = wirePath(), n = W.length, i = wireNear(c.x, c.z).i, M = B.meet; if (M && (M.i - i + n) % n < n * 0.9) return M; B.meet = null;
  for (let j = 4; j < n * 0.9; j += 3) { const q = W[(i + j) % n]; if (Math.hypot(q[0] - x, q[1] - z) * 1.35 / 4.5 + 6 < j * 3 / 9) return (B.meet = { i: (i + j) % n, x: q[0], z: q[1], by: 'It comes past there.' }); } return null;
}
jobs.e_bus.way = () => { const c = theBus(), M = busMeet(); if (M) return { x: M.x, z: M.z, by: M.by }; return JW.bus && JW.bus.phase === 'hunt' && c ? { x: c.x, z: c.z, by: JW.bus.stand ? 'The bus stands and waits.' : 'The bus is on its round.' } : null; };
Object.defineProperty(jobs.e_bus, 'reach', { get: () => (JW.bus && JW.bus.phase === 'home' ? 60 : 1e9) }); // who walks away from it has put it down
function giveBus() { const v = jobVehicle('e_bus'); if (!v) { WHEELS.jobDrive = false; WHEELS.onE = null; return; } const at = { x: v.x, z: v.z }; if (v.k) { getOut(); if (G.kart) { G.kart.speed = 0; getOut(true); } } const c = WHEELS.list.find(c => c.k === 'trolley' && Math.hypot(c.x - at.x, c.z - at.z) < 1.5); if (c) { earthProg().cars = earthProg().cars.filter(q => q !== c.rec); dropStanding(c); } WHEELS.jobDrive = false; WHEELS.onE = null; JW.guide = null; loopBus(at); const b = theBus(); if (b) b.v = 0; }
function homeBus(k) { if (JW.bus.done) return; JW.bus.done = true; k.limit = 0; const end = () => { giveBus(); JW.bus = null; jobDone('e_bus'); }; if (typeof EW !== 'undefined') playDialogue([EW.E108], end); else end(); }

// ---------- What is seen of it ----------
function viewJobsWheels() {
  viewCut(); const k = roadRide(), b = theBus(), t = k && k.kind === 'trolley' ? { x: G.player.x / PX, z: G.player.y / PX, h: k.heading, off: k.off || 0, slope: k.tiltX } : b ? { x: b.x, z: b.z, h: b.h, off: 0, slope: b.slope } : null; if (!JW.poles || JW.poles.parent !== R.world) { JW.poles = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#22262a', roughness: 0.6 }); for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.045, 1, 6).translate(0, 0.5, 0)), m); p.frustumCulled = false; JW.poles.add(p); } R.world.add(JW.poles); }
  const near = !!t && Math.hypot(t.x - R.camera.position.x, t.z - R.camera.position.z) < 150, M = carOf('trolley'), made = M && M.pole ? carView('trolley', 'p') : null; JW.poles.visible = near && !made; if (near) { const y = 0 /* over the ground: the paint of the town lifts everything by the height of the hill under its own middle */, H0 = hillAt(t.x, t.z), c = Math.cos(t.h), s = Math.sin(t.h), S = WHEEL_SHAPES.trolley, base = roadShape('trolley').poles; void S; JW.poles.children.forEach((p, i) => { const o = (i ? -1 : 1) * base.x, X = t.x + c * base.z + s * o, Z = t.z + s * base.z - c * o, drop = t.off ? Math.min(1, t.off * 1.6) : 0, swing = t.off ? Math.sin(t.off * 5 + i) * Math.exp(-t.off) * 1.2 + (i ? -0.9 : 0.7) * drop : 0, tx = t.x - c * JW_POLE + s * (o * 0.8 + swing * 2), tz = t.z - s * JW_POLE - c * (o * 0.8 + swing * 2), ty = y + 5.7 + (drop ? 0.9 * Math.sin(t.off * 4) * Math.exp(-t.off * 0.6) - 1.4 * drop : 0); const foot = y + base.y + base.z * (t.slope || 0) + H0; wvV.set(tx - X, ty + hillAt(tx, tz) - foot, tz - Z); const l = wvV.length(), Y = foot - hillAt(X, Z); if (made) { wvV.normalize(); wvQ.setFromEuler(wvE.set(-Math.asin(wvV.y), Math.atan2(wvV.x, wvV.z), 0)); made.setMatrixAt(made.count++, wvM.compose(wvV.set(X, Y, Z), wvQ, wvS.set(1, 1, l / 5.6))); wvS.set(1, 1, 1); } else { p.position.set(X, Y, Z); p.scale.set(1, l, 1); p.quaternion.setFromUnitVectors(JW.up || (JW.up = new THREE.Vector3(0, 1, 0)), wvV.normalize()); } }); }
  if (b && b.empty && b.v > 2 && (b.sparkT = (b.sparkT ?? 1) - R.dt) <= 0) { b.sparkT = 0.5 + Math.random() * 2.2; busSpark(b.x - Math.cos(b.h) * JW_POLE, b.z - Math.sin(b.h) * JW_POLE); }
  if (JW.spark > 0) { const [x, z, q] = JW.sparkAt, y = hillAt(x, z), f = q * (0.5 + Math.random()); putGlow(x, y + 5.8, z, 0.75 * f, 0.9 * f, 1.3 * f, 5); putGlow(x, y + 15, z, 0.1 * f, 0.14 * f, 0.24 * f, 34); } // blue-white, and its light on the rain above the roofs
}
