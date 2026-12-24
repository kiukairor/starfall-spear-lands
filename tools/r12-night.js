// node tools/r12-night.js [TRIES] : plays the rules of js/lamplighters.js in the plan of js/hall.js with players of four kinds on three levels.
const fs = require('fs'), vm = require('vm'), path = require('path'), root = path.join(__dirname, '..') + '/', N = +process.argv[2] || 60, V = process.env.V;
const g = globalThis, TAU = Math.PI * 2; let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const keys = new Set(); Object.assign(g, { PX: 40, TAU, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), mix: (a, b, t) => a + (b - a) * t, smin: (a, b) => Math.min(a, b), landNoise: () => 0, OWN_STEPS: {}, chapterMark() {}, R: { world: {} }, ZM: 1e9, SC_TIME: { value: 0 }, held: k => keys.has(k), G: { player: { x: 0, y: 0, r: 16 }, planet: { id: 'glacius' } },
  segDist: (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); } });
g.CHALLENGE = { gentle: {}, explorer: {}, breaker: {} }; let level = 'explorer'; g.challenge = () => CHALLENGE[level]; g.resolveCollision = e => solve(e);
const src = f => fs.readFileSync(root + 'js/' + f, 'utf8'); vm.runInThisContext(src('hall.js') + '\n' + src('lamplighters.js') + '\n;Object.assign(globalThis, { HALL, HS, LW, LW_LEVEL, LAMPS, hallShade, hallKeep, hallIndoors, hallField, hallSolids, stepHall, hallHours, hallDoor, hallDark, lwPlan, lwHen, lwSet, lwStep, lwLit, lwGait, lwNoise, lwLevel, lwKeepOff });');
const solid = []; for (const col of [0, 1]) hallSolids({ col, row: 0 }, (x, y, r) => solid.push([x, y, r]));
function solve(e) { for (let k = 0; k < 2; k++) for (const [x, y, r] of solid) { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy), m = r + (e.r || 16); if (d < m && d > 0.001) { e.x = x + dx / d * m; e.y = y + dy / d * m; } } const x = e.x / 40, z = e.y / 40; if (z > 17.4 && hallIndoors(x, z) > -0.35 && !(Math.abs(x - 118) < 0.9 && z < 19)) { e.x = clamp(x, 57.1, x > 119.6 ? 127 : 119) * 40; e.y = clamp(z, 18.1, 45.95) * 40; } hallKeep(e, e.r || 16); }

// The way round things: a field of steps to every goal, half a metre wide.
const S2 = 0.5, X0 = 56, Z0 = 14, NX = 130, NZ = 66, free = new Uint8Array(NX * NZ), fields = {};
function flood() { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const e = { x: (X0 + i * S2) * 40, y: (Z0 + j * S2) * 40, r: 16 }, x = e.x, y = e.y; solve(e); free[j * NX + i] = Math.hypot(e.x - x, e.y - y) < 3 && (y / 40 > 17.6 || Math.abs(x / 40 - 118) < 0.8) ? 1 : 0; } }
function way(x, z, px, pz) { const k = Math.round(x * 2) + ',' + Math.round(z * 2); let F = fields[k]; if (!F) { F = fields[k] = new Int16Array(NX * NZ).fill(-1); let b = 1e9, at = 0; for (let c = 0; c < NX * NZ; c++) if (free[c]) { const d = Math.hypot(X0 + c % NX * S2 - x, Z0 + Math.floor(c / NX) * S2 - z); if (d < b) { b = d; at = c; } } F[at] = 0; const q = [at]; for (let h = 0; h < q.length; h++) { const c = q[h], i = c % NX, j = (c - i) / NX; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b2 = j + v, e = b2 * NX + a; if (a < 0 || b2 < 0 || a >= NX || b2 >= NZ || F[e] >= 0 || !free[e]) continue; F[e] = F[c] + 1; q.push(e); } } }
  const i0 = Math.round((px - X0) / S2), j0 = Math.round((pz - Z0) / S2), f = (i, j) => i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : F[j * NX + i]; let i = i0, j = j0; if (f(i, j) < 0) { let bd = 9; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (f(i0 + u, j0 + v) >= 0 && Math.hypot(u, v) < bd) { bd = Math.hypot(u, v); i = i0 + u; j = j0 + v; } return [X0 + i * S2, Z0 + j * S2]; }
  for (let n = 0; n < 4; n++) { let b = f(i, j), bi = i, bj = j; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const w = f(i + u, j + v); if (w >= 0 && w < b && (!u || !v || f(i + u, j) >= 0 && f(i, j + v) >= 0)) { b = w; bi = i + u; bj = j + v; } } if (bi === i && bj === j) break; i = bi; j = bj; } return f(i, j) === 0 ? [x, z] : [X0 + i * S2, Z0 + j * S2]; }
const p = G.player, dt = 1 / 30, P = () => [p.x / 40, p.y / 40], put = (x, z) => { p.x = x * 40; p.y = z * 40; }, L = id => LW.list.find(q => q.id === id);
const ph = () => ((LW.t % 96) + 96) % 96;
// ---------- Checks of the rules themselves ----------
let bad = 0; const ok = (name, v, more = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', name, more); };
function rules() {
  HS.world = R.world; // rounds: twenty of each, the same number of ticks
  lwSet('visit'); LW.t = 0; LW.quiet = false; put(140, 60); const log = { walker: [], winder: [], sentry: [], hen: [] }, was = {}; for (let i = 0; i < 96 * 20.5 * 30; i++) { lwStep(dt); for (const q of LW.list) { const k = q.id === 'sentry' ? Math.cos(lwPlan('sentry', LW.t).a) > 0.999 : q.id === 'walker' ? q.x > 117.9 : Math.abs(q.x - 66) < 0.02 && Math.abs(q.z - 32) < 0.1; if (k && !was[q.id]) log[q.id].push(LW.t); was[q.id] = k; } const h = lwHen(LW.t), k = Math.hypot(h.x - 106, h.z - 32.6) < 0.1; if (k && !was.hen) log.hen.push(LW.t); was.hen = k; }
  for (const id in log) { const l = log[id].slice(1), d = l.slice(1).map((t, i) => t - l[i]), lo = Math.min(...d), hi = Math.max(...d); ok('round of ' + id, hi - lo < 0.12, `${d.length} rounds, ${lo.toFixed(2)} to ${hi.toFixed(2)} ticks`); }
  // nobody walks through a wall or a case
  let worst = 0, at = ''; for (let t = 0; t < 96; t += 0.1) for (const id of ['walker', 'winder', 'sentry', 'hen']) { const q = id === 'hen' ? lwHen(t) : lwPlan(id, t); for (const [x, y, r] of solid) { const d = r / 40 + (id === 'hen' ? 0.15 : 0.3) - Math.hypot(q.x - x / 40, q.z - y / 40); if (d > worst) { worst = d; at = `${id} at ${t.toFixed(1)}: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; } } } ok('nobody walks through a thing', worst < 0.05, worst.toFixed(2) + ' ' + at);
  let hen = [], on = false; LW.t = 0; lwSet('night'); for (const lv of ['gentle', 'explorer', 'breaker']) { level = lv; LW.t = 0; lwSet('night'); hen = []; on = {}; for (let i = 0; i < 96 * 2 * 30; i++) { lwStep(dt); for (const q of LW.list) { if (q.hen > 0 && !on[q.id]) on[q.id] = LW.t; if (!(q.hen > 0) && on[q.id]) { hen.push(`${q.id} ${on[q.id].toFixed(1)}..${LW.t.toFixed(1)}`); on[q.id] = 0; } } } console.log('     hen looks,', lv + ':', hen.join(' | ')); }
  // seen is fair
  for (const lv of ['gentle', 'explorer', 'breaker']) { level = lv; const T = lwLevel().seen, r = { shorter: 0, longer: 0, pillar: 0, crouched: 0, standing: 0 }; LW.on = { seen: () => { r.s = 1; } };
    const test = (x, z, secs, sneak, t0) => { put(140, 60); LW.t = t0; lwSet('night'); G.sneak = sneak; r.s = 0; for (let i = 0; i < 3; i++) lwStep(dt); put(x, z); for (let i = 0; i < secs * 30 && !r.s; i++) lwStep(dt); put(140, 60); for (let i = 0; i < 20; i++) lwStep(dt); G.sneak = false; return r.s; };
    for (let i = 0; i < 100; i++) { const t0 = 20 + rnd() * 15, w = lwPlan('winder', t0), a = rnd() * TAU, q = rnd() * 1.9, x = w.x + 11 * Math.cos(w.a) + Math.cos(a) * q, z = w.z + 11 * Math.sin(w.a) + Math.sin(a) * q; r.shorter += test(x, z, T * (0.3 + rnd() * 0.55), false, t0); r.longer += test(x, z, T * 1.25 + 0.2, false, t0); }
    for (let i = 0; i < 100; i++) { r.pillar += test(97.05 + rnd() * 0.25, 25.35 + rnd() * 0.3, 3, false, lwAt(97 + 5 + rnd() * 2)); }
    ok('seen is fair, ' + lv, r.shorter === 0 && r.longer === 100, JSON.stringify(r)); }
  level = 'explorer'; { let heard = 0, quiet = 0; LW.on = { heard: () => heard++ }; for (let i = 0; i < 100; i++) { LW.t = 10; lwSet('night'); const w = lwPlan('walker', 10), d = 1.5 + rnd() * 7, h0 = heard; put(w.x + d, w.z); lwNoise(w.x + d, w.z); lwStep(dt); if (heard === h0) quiet++; } ok('running within 9 m is always heard', quiet === 0); }
}
const lwAt = x => (118 - x) / 1.3; // the tick at which the Walker passes x on its way west

// ---------- Players ----------
const KINDS = {
  careful: { react: [0.25, 0.45], waitDoor: 1, gap: [4, 5], waitHen: 1, run: 0, slipErr: 0.6, early: 0, sentry: 1, back: 1 },
  clumsy: { react: [0.55, 1.1], waitDoor: 0.5, gap: [1.5, 7], waitHen: 0.55, run: 0.10, slipErr: 3, early: 0.3, sentry: 0.4, back: 0.75 },
  impatient: { react: [0.4, 0.7], waitDoor: 0, gap: [0, 0], waitHen: 0, run: 0.5, slipErr: 0, early: 0.5, sentry: 0, back: 0.6 },
  runner: { react: [9, 9], waitDoor: 0, gap: [0, 0], waitHen: 0, run: 1, slipErr: 0, early: 0.5, sentry: 0, back: 0 },
};
const between = ([a, b]) => a + rnd() * (b - a);
function night(kind) { // one whole night: until the foot of the stair, or until Brann has run out of ways to look away
  const K = KINDS[kind], V = lwLevel(), S = { t: 0, seen: [], inCup: false, chew: 0 }; let caught = null; LW.on = { seen: q => { caught = caught || q; } }; hallHours(true); hallDoor('coal', true); HS.dark = {}; HS.open.grille = 0; LW.quiet = true; LW.t = 84; lwSet('night');
  const tick = () => { S.t += dt; stepHall(dt); lwStep(dt); if (S.chew > 0) S.chew -= dt; };
  let held = 0, runT = 0, away = 0, litFor = 0, reactAt = 0, trip = 0; const heading = { x: 0, z: 0 };
  // one step towards a point; true when there. Minds the light on the way as well as this player can.
  const go = (x, z, slack = 0.35) => {
    const [px, pz] = P(), lit = LW.list.find(q => q.lit || q.sus > 0.05 && lwLit(q, px, pz, false)); let tx = x - px, tz = z - pz, d = Math.hypot(tx, tz); if (d < slack && !lit) { tick(); return true; }
    if (lit) { litFor += dt; if (!reactAt) reactAt = between(K.react); if (litFor > reactAt && rnd() < K.back) { const c = Math.cos(lit.a), s = Math.sin(lit.a), cx = lit.x + c * lit.far, cz = lit.z + s * lit.far, v = (pz - lit.z) * c - (px - lit.x) * s, side = v >= 0 ? 1 : -1; tx = -s * side; tz = c * side; d = 1; if (Math.hypot(px - cx, pz - cz) > 2.4 && lit.far < 7.1) { /* in the beam: sideways too */ } away = 0.5; } } else { litFor = 0; reactAt = 0; if (away > 0) { away -= dt; tick(); return false; } if (d > 1.2) { const w = way(x, z, px, pz); tx = w[0] - px; tz = w[1] - pz; d = Math.hypot(tx, tz) || 1; } }
    if ((runT -= dt) < -1 && rnd() < K.run * dt * (kind === 'clumsy' ? 1 : 3)) runT = kind === 'clumsy' ? 0.5 + rnd() * 0.8 : 1 + rnd() * 3; const run = K.run === 1 || runT > 0; keys.clear(); if (run) keys.add('shift');
    const q = lwGait(true), k = (q === null ? 1 : q) * 5.875; p.x += tx / d * Math.min(k * dt, d) * 40; p.y += tz / d * Math.min(k * dt, d) * 40; solve(p); lwKeepOff(p); tick(); return false;
  };
  const stand = () => { const [x, z] = P(); LW.moved = false; keys.clear(); if (LW.list.some(q => q.sus > 0.05)) go(x, z); else tick(); };
  const legs = [];
  const enter = () => { put(118, 16.6); legs.length = 0; const wait = rnd() < K.waitDoor, err = (rnd() * 2 - 1) * K.slipErr, gap = between(K.gap), hen = rnd() < K.waitHen, hold = 1 + rnd() * 5, lane = rnd() < 0.5 ? 70.7 : 73.4;
    if (wait) legs.push(() => { const u = ph(); if (u > 88.5 + err || u < 12) return true; stand(); });
    if (kind === 'careful' || kind === 'clumsy' && rnd() < 0.75) { let t = 0; legs.push(() => go(117.6, 20.2)); legs.push(() => { const w = L('walker'), [x] = P(), u = ph(); t += dt; if (x < 72 || t > 70) return true; if (u > 46 && u < 94 && w.x < x + 8 && Math.cos(w.a) > 0) return true; if (x - w.x > gap || u > 46) { go(Math.max(71, x - 2), 22); } else stand(); }); }
    else legs.push(() => go(lane, 23.4, 0.8));
    legs.push(() => go(lane, 25.4)); let t = 0; legs.push(() => { t += dt; const w = L('winder'); if (hen && (w.hen > (V.hen - 2.2) || t > 100) || !hen && t > hold * (K.waitHen ? 1 : 0)) return true; go(lane, 25.3); });
    legs.push(() => go(lane, 38.8, 0.6)); legs.push(() => go(66.6, 44.6, 0.7)); legs.push(...lamps()); };
  const lamps = () => { let h = 0, early = rnd() < K.early; const wait = rnd() < K.sentry; return [() => { if (S.inCup) return true; go(66.2, 45.2, 0.6); if ((h += dt) > 0.9 && Math.hypot(P()[0] - 66.2, P()[1] - 45.2) < 1.2) { S.inCup = true; } }, () => go(76, 45.55, 0.5), () => { if (early && !(S.chew > 0)) { hallDark('lamps', V.dark); S.chew = V.dark + V.chew; } return true; }, () => go(85.4, 45.6, 0.4), () => { if (S.chew > V.chew) return true; if (S.chew > 0) { stand(); return; } if (wait && !(((LW.t % 12) + 12) % 12 < 6)) { stand(); return; } hallDark('lamps', V.dark); S.chew = V.dark + V.chew; return true; }, () => go(91.9, 45.7, 0.45),
    () => { if (kind === 'careful' && S.chew <= V.chew + 3 && S.chew > V.chew && held < 0.1) { return 'back'; } stand(); held += dt; if (!(HS.dark.lamps > 0)) lwNoise(92, 44.8); if (held > 3) return 'won'; }]; };
  enter(); let i = 0; while (S.t < 900) { const r = legs[i](); if (caught) { if (process.env.V > 1) console.log(caught.id, caught.a.toFixed(2), caught.far.toFixed(1), 'phase', ph().toFixed(1), 'leg', i, 'dark', HS.dark.lamps, 'chew', S.chew.toFixed(1), P(), 'held', held.toFixed(1)); held = 0; S.seen.push([caught.id, Math.round(S.t), P().map(v => +v.toFixed(1)).join(',')]); caught = null; S.t += 14; LW.t += 0; if (S.seen.length >= V.flakes) return Object.assign(S, { won: false }); LW.t = Math.floor(LW.t / 96) * 96 + 96 + 80; lwSet('night'); if (S.inCup) { put(58, 45.6); legs.length = 0; legs.push(() => go(66.6, 45, 0.7), ...lamps()); } else enter(); i = 0; continue; } if (r === 'won') return Object.assign(S, { won: true }); if (r === 'back') { i -= 3; held = 0; continue; } if (r) { if (process.env.V > 2) console.log('  leg', i, 'done at', ph().toFixed(1), P().map(v => v.toFixed(1)).join(',')); i++; } }
  return Object.assign(S, { won: false, lost: P() });
}
HS.world = R.world; hallHours(true); hallDoor('coal', true); flood(); rules(); const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
for (const lv of (process.env.LV || 'gentle,explorer,breaker').split(',')) for (const kind of (process.env.KIND || 'careful,clumsy,impatient,runner').split(',')) {
  level = lv; let first = 0, clean = 0, nights = [], secs = [], who = {}, stuck = 0, never = 0; for (let k = 0; k < N; k++) { let n = 0, t = 0, r; LW.mercy = 0; do { r = night(kind); n++; t += r.t; for (const s of r.seen) { const key = s[0] + '@' + s[2].split(',').map(v => Math.round(v / 8) * 8).join(','); who[key] = (who[key] || 0) + 1; } if (r.lost) { stuck++; if (V) console.log('stuck', r.lost, r.t); } LW.mercy = Math.min(lv === 'breaker' ? 0.3 : 1, n * 0.25); } while (!r.won && n < 8); if (r.won && n === 1) { first++; if (!r.seen.length) clean++; } if (!r.won) never++; nights.push(n); secs.push(t); }
  console.log(lv.padEnd(9), kind.padEnd(10), `unseen ${Math.round(clean / N * 100)}%  first night ${Math.round(first / N * 100)}%  nights ${mean(nights).toFixed(1)}  never in 8: ${never}  time ${Math.round(mean(secs))} s, longest ${Math.round(Math.max(...secs))}  stuck ${stuck}  `, Object.entries(who).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e.join(' x')).join('  '));
}
console.log(bad ? bad + ' BAD' : 'all rules hold');
