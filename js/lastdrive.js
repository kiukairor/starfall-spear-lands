// EARTH, the drive of the 4:13: from the bench by the old bridge to the root under the hanging quarter, in whatever stands nearest. The root tears, and one hears it;
// it never tears through before you arrive. Everybody you have helped is there, each at their own place; where a job was left undone nobody is.
//   finaleDrive(done)

const LD = { on: false, d: 999, /* metres of road to the root, for the music (js/score13.js) */ i: 0, done: null, said: {}, t: 0, tear: 3 };
const LD_WAY = [[684, 537], [668, 485], [562, 397], [441, 469]]; // the river road under the kiln, the boulevard, the station, the market's corner; then the root. About 560 metres, past everybody who waves
const ldWay = (x, z) => { const R0 = earthPlaces().root, W = [[x, z], ...LD_WAY.slice(LD.i), [R0.x, R0.z]], P = []; for (let i = 0; i + 1 < W.length; i++) P.push(...streetWay(W[i][0], W[i][1], W[i + 1][0], W[i + 1][1])); return routeOf(P); }; // whoever goes another way is led on to the next of them
const LD_MEN = [ // whose job, line, where they stand, how near one has to come
  ['e_plates', 'E193', 'kiln', 95], ['e_bus', 'E192', 'busstop', 52], ['e_lines', 'E191', 'stationdoor', 48], ['e_jump', null, 'cabin', 0]];
function finaleDrive(done) {
  BW.key = ''; LD.on = true; LD.rest = false; LD.done = done; LD.t = 0; LD.i = 0; LD.said = {}; if (Voice.who === 'radio') Voice.stop(); LD.tear = 3; WHEELS.jobDrive = true; dropWardens(); LD.max = TR.max; TR.max = 4; if (!roadRide()) carForYou(30, 0);
}
// There is always something to drive on: if nothing whole stands near you, a car stands in the road, facing the way you have to go. `away` metres off and never where you are looking.
function carForYou(near, away) {
  const x = G.player.x / PX, z = G.player.y / PX; if (WHEELS.list.some(c => !c.dead && c.k !== 'boat' && !c.job && !c.clamp && Math.hypot(c.x - x, c.z - z) < near)) return false; const put = (l, s) => { const a = alongLane(l, s), w = streetWay(a.x, a.z, ...(LD_WAY[LD.i] || [earthPlaces().root.x, earthPlaces().root.z])), n = w[Math.min(3, w.length - 1)]; addStanding({ x: a.x, z: a.z, h: Math.cos(Math.atan2(n[1] - a.z, n[0] - a.x) - a.h) < 0 ? a.h + Math.PI : a.h, k: 'city', c: PAINTS.city[2] }, false); return true; };
  if (!away) { const q = lanePoint(x, z, 6); return put(q.l, q.s); }
  let best = null; for (const l of earthLanes().list) { if (l.w < 7) continue; for (let s = 4; s < l.len - 4; s += 4) { const a = alongLane(l, s, LD.spot || (LD.spot = {})), d = Math.hypot(a.x - x, a.z - z); if (d < away || d > 55 || best && d >= best.d || inSight(a.x, a.z) || TR.cars.some(c => Math.hypot(c.x - a.x, c.z - a.z) < 9) || WHEELS.list.some(c => Math.hypot(c.x - a.x, c.z - a.z) < 5) || crowdNear(a.x, a.z, 3).length) continue; best = { d, l, s }; } }
  return best ? put(best.l, best.s) : false;
}
const lastOff = () => { if (!LD.on) return; LD.on = false; LD.done = null; WHEELS.jobDrive = false; TR.max = LD.max || 12; }; // left in the middle: another game, another world. Nobody is told
function lastEnd() { if (!LD.on) return; LD.on = false; WHEELS.jobDrive = false; TR.max = LD.max || 12; JW.guide = null; const d = LD.done; LD.done = null; if (d) d(); }
// Put down for now with the key every job has: the street stays quiet, the town is yours, and the same key takes it up again. Who finds the way without it has found it.
function lastRest(on) { LD.rest = on; WHEELS.jobDrive = !on; TR.max = on ? LD.max || 12 : 4; JW.guide = null; BW.key = ''; }
function stepLastDrive(dt) {
  if (!LD.on) return; if (LD.rest) { const R1 = earthPlaces().root; if (earthJob || Math.hypot(R1.x - G.player.x / PX, R1.z - G.player.y / PX) > 26) return; lastRest(false); } LD.t += dt; const k = roadRide(), P = earthPlaces(), x = G.player.x / PX, z = G.player.y / PX, R0 = P.root, d = Math.hypot(R0.x - x, R0.z - z), E = earthProg(); while (LD.i < LD_WAY.length && (Math.hypot(LD_WAY[LD.i][0] - x, LD_WAY[LD.i][1] - z) < 34 || d < 120)) LD.i++; LD.d = JW.guide ? (JW.guide.P.length - JW.guide.i) * 2 : LD.i ? d : 560;
  if (k && k.kind !== 'boat') { if (!JW.guide) JW.guide = ldWay(x, z); JW.guide = stepCoDriver(JW.guide, k, dt, () => ldWay(x, z)); keepWay('last', k, dt, () => { JW.guide = ldWay(G.player.x / PX, G.player.y / PX); }); }
  if (k || WHEELS.falling) LD.foot = 0; else if ((LD.foot = (LD.foot || 0) + dt) > 5) { LD.foot = 1; carForYou(58, 14); }
  if ((LD.tear -= dt) < 0) { const near = clamp(1 - d / 600, 0.2, 1); LD.tear = 3.2 + Math.random() * 4 - 2 * near; if (canPlay()) { voice('sine', 40, 25, 2.6, 0.1 * near, 0, 0, 0.4); hiss(1.2, 0.3 * near, 'lowpass', 300, 70, 0.1, 0, 0.9); hiss(0.3, 0.2 * near, 'bandpass', 900, 300, 0.2, 0, 1.2); } shakeCamera(1 + 3 * near); if (k) { k.heaveV += rand(-0.5, 0.5) * near; k.rollV += rand(-0.4, 0.4) * near; } }
  if (!LD.said.E190 && Math.hypot(LD_WAY[1][0] - x, LD_WAY[1][1] - z) < 46) { TR.off = Math.max(TR.off, 30); if (!remarksBusy()) { LD.said.E190 = 1; roadLine('E190'); } }
  for (const [id, line, at, r] of LD_MEN) { if (!line || !r || LD.said[line] || !E.done[id]) continue; const q = typeof at === 'string' ? [P[at].x, P[at].z] : at; if (Math.hypot(q[0] - x, q[1] - z) < r && !remarksBusy()) { LD.said[line] = 1; roadLine(line); } }
  if (d < 13) { if (k) { k.pull = true; if (Math.abs(k.speed) > 0.6 * PX) return; getOut(); } lastEnd(); }
}
// The lights they hold up: the kiln's eight mouths, Pym's two red lamps, the boats of the Lagoon. (Pictures: small glows, far away.)
function viewLastDrive() {
  if (!LD.on || LD.rest || typeof putGlow !== 'function') return; const E = earthProg(), P = earthPlaces(), t = G.time; if (E.done.e_plates) { const q = P.kiln, f = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3); for (let i = 0; i < 8; i++) putGlow(q.x + (i - 3.5) * 2.2, hillAt(q.x, q.z) + 1.4, q.z + 3, 1, 0.42, 0.12, 3.2 * f); earthLight('ld-kiln', q.x, hillAt(q.x, q.z) + 3, q.z + 6, 60, [26 * f, 11 * f, 3 * f]); }
  if (E.done.e_jump && Math.sin(t * 5) > 0) { const q = P.cabin; for (const o of [-1.4, 1.4]) putGlow(q.x + o, hillAt(q.x, q.z) + 7, q.z, 1, 0.1, 0.06, 2.4); } if (E.done.e_forms) for (let i = 0; i < 24; i++) putGlow(420 + (i * 37) % 190, 3 + Math.sin(t * 0.8 + i), 815 + (i * 23) % 60, 1, 0.7, 0.3, 1.3);
}

// ---------- What the Captain can start of all this ----------
if (typeof R10_EXTRAS !== 'undefined') {
  const at = (id, f) => () => captainGo({ step: STEP.done, planet: 'earth', film: () => { const q = earthPlaces()[id], p = G.player; if (q) { p.x = q.x * PX; p.y = q.z * PX; R.cam.ready = false; } f(); } });
  for (const [name, id, f] of [['forty-one plates', 'kiln', () => jobStart('e_plates')], ['the trolleybus', 'busstop', () => jobStart('e_bus')], ['the ten lines', 'sidedoor', () => jobStart('e_lines')], ['a bridge with one end', 'cabin', () => jobStart('e_jump')], ['a cab, and people who want to go home', 'taxi', () => { const p = earthPlaces().taxi, q = lanePoint(p.x, p.z, 5.5), a = alongLane(q.l, q.s); startRide('cab', { x: a.x, z: a.z, h: a.h }); }], ['the drive of the 4:13', 'bench', () => finaleDrive(() => {})]]) R10_EXTRAS.push({ tab: 'extras', name: 'Earth: ' + name, go: at(id, f) });
}
