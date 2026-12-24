// EARTH, the drive of the 4:13: from the bench by the old bridge to the root under the hanging quarter, in whatever stands nearest. The root tears, and one hears it;
// it never tears through before you arrive. Everybody you have helped is there, each at their own place; where a job was left undone nobody is.
//   finaleDrive(done)

const LD = { on: false, d: 999, /* metres to the root, for the music (js/score13.js) */ done: null, said: {}, t: 0, tear: 3 };
const LD_WAY = [[688, 628], [610, 590], [520, 545], [437, 473], [430, 560]]; // the bench, below the cathedral, the river road, the market's corner, the root
const LD_MEN = [ // whose job, line, where they stand, how near one has to come
  ['e_plates', 'E193', 'kiln', 0], ['e_bus', 'E192', [532, 552], 60], ['e_lines', 'E191', 'stationdoor', 45], ['e_jump', null, 'cabin', 0]];
function finaleDrive(done) {
  LD.on = true; LD.done = done; LD.t = 0; LD.said = {}; LD.tear = 3; WHEELS.jobDrive = true; dropWardens(); LD.max = TR.max; TR.max = 4; const p = G.player, x = p.x / PX, z = p.y / PX; if (!roadRide() && !WHEELS.list.some(c => !c.dead && c.k !== 'boat' && !c.job && !c.clamp && Math.hypot(c.x - x, c.z - z) < 30)) { const q = lanePoint(x, z, 6), a = alongLane(q.l, q.s), R0 = earthPlaces().root, w = streetWay(a.x, a.z, R0.x, R0.z), n = w[Math.min(3, w.length - 1)]; addStanding({ x: a.x, z: a.z, h: Math.cos(Math.atan2(n[1] - a.z, n[0] - a.x) - a.h) < 0 ? a.h + Math.PI : a.h, /* it faces the way you have to go */ k: 'city', c: PAINTS.city[2] }, false); }
}
const lastOff = () => { if (!LD.on) return; LD.on = false; LD.done = null; WHEELS.jobDrive = false; TR.max = LD.max || 12; }; // left in the middle: another game, another world. Nobody is told
function lastEnd() { if (!LD.on) return; LD.on = false; WHEELS.jobDrive = false; TR.max = LD.max || 12; JW.guide = null; const d = LD.done; LD.done = null; if (d) d(); }
function stepLastDrive(dt) {
  if (!LD.on) return; LD.t += dt; const k = roadRide(), P = earthPlaces(), x = G.player.x / PX, z = G.player.y / PX, R0 = P.root, d = LD.d = Math.hypot(R0.x - x, R0.z - z), E = earthProg();
  if (k) { if (!JW.guide) JW.guide = routeOf(streetWay(x, z, R0.x, R0.z)); JW.guide = stepCoDriver(JW.guide, k, dt, () => routeOf(streetWay(x, z, R0.x, R0.z))); }
  if ((LD.tear -= dt) < 0) { const near = clamp(1 - d / 600, 0.2, 1); LD.tear = 3.2 + Math.random() * 4 - 2 * near; if (canPlay()) { voice('sine', 40, 25, 2.6, 0.4 * near, 0, 0, 0.4); hiss(1.2, 0.3 * near, 'lowpass', 300, 70, 0.1, 0, 0.9); hiss(0.3, 0.2 * near, 'bandpass', 900, 300, 0.2, 0, 1.2); } shakeCamera(1 + 3 * near); if (k) { k.heaveV += rand(-0.5, 0.5) * near; k.rollV += rand(-0.4, 0.4) * near; } }
  if (!LD.said.E190 && LD.t > 9 && Math.hypot(610 - x, 590 - z) < 60 && (E.tickets || 0) >= 0) { LD.said.E190 = 1; roadLine('E190'); TR.off = 30; }
  for (const [id, line, at, r] of LD_MEN) { if (!line || !r || LD.said[line] || !E.done[id]) continue; const q = typeof at === 'string' ? [P[at].x, P[at].z] : at; if (Math.hypot(q[0] - x, q[1] - z) < r && !remarksBusy()) { LD.said[line] = 1; roadLine(line); } } if (E.done.e_plates && !LD.said.E193 && LD.t > 20 && d < 260 && !remarksBusy()) { LD.said.E193 = 1; roadLine('E193'); }
  if (d < 13) { if (k) { k.pull = true; if (Math.abs(k.speed) > 0.6 * PX) return; getOut(); } lastEnd(); }
}
// The lights they hold up: the kiln's eight mouths, Pym's two red lamps, the boats of the Lagoon. (Pictures: small glows, far away.)
function viewLastDrive() {
  if (!LD.on || typeof putGlow !== 'function') return; const E = earthProg(), P = earthPlaces(), t = G.time; if (E.done.e_plates) { const q = P.kiln, f = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3); for (let i = 0; i < 8; i++) putGlow(q.x + (i - 3.5) * 2.2, hillAt(q.x, q.z) + 1.4, q.z + 3, 1, 0.42, 0.12, 3.2 * f); earthLight('ld-kiln', q.x, hillAt(q.x, q.z) + 3, q.z + 6, 60, [26 * f, 11 * f, 3 * f]); }
  if (E.done.e_jump && Math.sin(t * 5) > 0) { const q = P.cabin; for (const o of [-1.4, 1.4]) putGlow(q.x + o, hillAt(q.x, q.z) + 7, q.z, 1, 0.1, 0.06, 2.4); } if (E.done.e_forms) for (let i = 0; i < 24; i++) putGlow(420 + (i * 37) % 190, 3 + Math.sin(t * 0.8 + i), 815 + (i * 23) % 60, 1, 0.7, 0.3, 1.3);
}

// ---------- What the Captain can start of all this ----------
if (typeof R10_EXTRAS !== 'undefined') {
  const at = (id, f) => () => captainGo({ step: STEP.done, planet: 'earth', film: () => { const q = earthPlaces()[id], p = G.player; if (q) { p.x = q.x * PX; p.y = q.z * PX; R.cam.ready = false; } f(); } });
  for (const [name, id, f] of [['forty-one plates', 'kiln', () => jobStart('e_plates')], ['the trolleybus', 'busstop', () => jobStart('e_bus')], ['the ten lines', 'sidedoor', () => jobStart('e_lines')], ['a bridge with one end', 'cabin', () => jobStart('e_jump')], ['a cab, and people who want to go home', 'taxi', () => { const p = earthPlaces().taxi, q = lanePoint(p.x, p.z, 5.5), a = alongLane(q.l, q.s); startRide('cab', { x: a.x, z: a.z, h: a.h }); }], ['the drive of the 4:13', 'bench', () => finaleDrive(() => {})]]) R10_EXTRAS.push({ tab: 'extras', name: 'Earth: ' + name, go: at(id, f) });
}
