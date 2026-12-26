// The lamplighters of the Hall (Glacius, R12): tall brass keepers with lamps for heads, who have walked the same rounds for three hundred
// years. This file holds the rules of the night: rounds, light, noise and being seen. Nothing in it is random. js/breakin.js tells
// the story with it, js/watch.js looks at it through a glass, js/halllight.js lays the light on the floor.
//
//   One second is one tick of the great clock (LW.t). Everybody's round lasts 96 ticks: the Walker's, the Winder's and the hen's.
//   The Sentry turns once in 12. So the whole Hall repeats itself every 96 ticks, and one can learn it.
//
//   LIGHT    A lamp throws a pool, 5 m across, 7 m ahead (nearer where a wall stands), and a narrow beam on the way there. Whoever
//            stands in it is lit, unless a pillar or a case is between (hallShade; a low case only hides who crouches). While you are
//            lit the lamp goes from gold to white, the lamplighter stops and a low string begins. Out of the light it turns gold again.
//            Lit for longer than the level's time (LW_LEVEL.seen): seen.
//   NOISE    Walking and crouching: never heard. Running: always, within LW_LEVEL.hear. It stops and turns its lamp to the sound.
//   THE HEN  When she comes into a light, the lamp follows her for some ticks, and nothing else exists for that lamplighter.
//   THE DARK A lamplighter without current stands still, sees nothing and hears nothing.
//   LATE     Whoever was held up hurries until it is where it should be: no round is ever longer than another.
//
//   HELP     On Stargazer and Explorer it grows with the times somebody was shown out, and each part is told in a sentence (js/breakin.js).
//            LW.help = 1: the Walker stays away, its lamp stands on the floor of the Long Gallery and sees nothing (after the second time
//            it showed somebody out, or the third in all). LW.slow[id]: that one walks slower and stops longer (after its second time, or
//            the fifth in all): the Winder's round takes 192 ticks, the Sentry's 24. Starbreaker has none of it.
//   WALKING  On Stargazer and Explorer nobody runs in the closed Hall, SHIFT or not, until ARIA says so: only the lock can still be heard.
//   ECHO     The first steps of a run are only a warning (LW_LEVEL.echo seconds): one hears how loud they are before anybody else does.
//
//   lwSet(mode)          'visit' rounds, but nobody minds you · 'night' · 'blind' they stand and listen · 'rest' at the window · 'off'
//   lwStep(dt)           called from js/breakin.js with the simulation
//   LW.on                { seen(L), near(L), hand(L), hen(L), heard(L) }: what js/breakin.js wants to know
//   lwGait()             how fast one goes in the closed Hall: null (as everywhere), or a share of the running speed

const LW_LEVEL = { // seen: seconds in the light · hear: metres · dark, chew: seconds the thief makes dark, and needs until the next · hen: ticks the lamp follows her
  gentle: { seen: 3, hear: 6, dark: 14, chew: 10, hen: 10, flakes: 5, still: 5, feel: 1.1, echo: 1.2 },
  explorer: { seen: 2, hear: 9, dark: 12, chew: 12, hen: 8, flakes: 3, still: 8, feel: 1.5, echo: 0.8 },
  breaker: { seen: 0.6, hear: 12, dark: 8, chew: 40, hen: 6, flakes: 3, still: 11, feel: 1.9, echo: 0 },
};
// Starbreaker gives nothing away, but whoever is guided there (js/leads.js) and was shown out twice, or walks about for four minutes, gets the Hall of Explorer for the rest of this night. Without the guide it stays as hard as it is.
const lwYields = () => { const c = challenge() === CHALLENGE.breaker && guided() && G.planet && G.planet.id === 'glacius' ? bkC() : null; return !!c && ((c.caught | 0) > 1 || !!c.night && c.night.slow > 240); };
const lwLevel = () => (lwYields() ? LW_LEVEL.explorer : LW_LEVEL[Object.keys(CHALLENGE).find(k => CHALLENGE[k] === challenge())] || LW_LEVEL.explorer);
const LW_ROUND = 96, LW_TURN = 12, LW_POOL = 2.4, LW_FAR = 7, LW_CATCH = 2.7, LW_LISTEN = 14;
const LW_FLOOR = { x: 94, z: 19.6, on: 0.5, far: 0.5 }; // where the Walker's lamp stands while nobody carries it
// n: times shown out this evening, by: { walker, winder, sentry } how often by whom
function lwHelp(n, by = {}) { const none = lwLevel() === LW_LEVEL.breaker; LW.help = !none && (n >= 3 || by.walker >= 2) ? 1 : 0; LW.slow = none ? {} : { winder: n >= 5 || by.winder >= 2, sentry: n >= 5 || by.sentry >= 2 }; }
const LW = { show: 0, safe: 0, t: 78, help: 0, slow: {}, ran: 0, mode: 'off', on: {}, list: [], quiet: false, run: false, mercy: 0, deaf: 0, noise: null, guest: null };

// ---------- Where everybody is at tick t ----------

const LW_BOX = { walker: [57.4, 18.8, 119.2, 25.2], winder: [57.4, 27, 119.2, 37], sentry: [57.4, 39.5, 119.2, 45.8] }; // a light ends at the walls of its own aisle
const LW_PART = { walker: 'gallery', winder: 'nave', sentry: 'lamps' };
function lwPath(pts, loop) { const P = loop ? [...pts, pts[0]] : pts, at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, at, len: at[at.length - 1] }; }
function lwAlong(W, s, out = {}) { let i = 1; while (i < W.P.length - 1 && W.at[i] < s) i++; const a = W.P[i - 1], b = W.P[i], k = clamp((s - W.at[i - 1]) / (W.at[i] - W.at[i - 1] || 1), 0, 1); out.x = mix(a[0], b[0], k); out.z = mix(a[1], b[1], k); out.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return out; }
const LW_WAY = { winder: lwPath(HALL.grooves.winder.pts, true), hen: lwPath(HALL.grooves.hen.pts, true) };
const LW_WIND = { at: LW_WAY.winder.at[3] + (HALL.z - HALL.grooves.winder.pts[3][1]), from: 14, ticks: 40, far: 11, rest: 44, east: 0 }; // the Winder stands long before the clock at the west end, and its head looks back down the nave
LW_WIND.east = LW_WAY.winder.at[7] + (LW_WAY.winder.P[7][1] - LW_WAY.winder.P[0][1]) / 2 - LW_WIND.at; // from there to the middle of the east end
const lwMod = (t, n) => ((t % n) + n) % n;

function lwPlan(id, t, o = {}) {
  o.stand = false; o.far = LW_FAR;
  if (id === 'walker') { // up and down the Long Gallery: 40 ticks of walking, 6 facing the wall, 2 to turn round
    const u = lwMod(t, LW_ROUND), [e, w] = HALL.grooves.walker.pts, h = u % 48, back = u >= 48, k = Math.min(1, h / 40), from = back ? w : e, to = back ? e : w, a0 = back ? 0 : Math.PI;
    o.x = mix(from[0], to[0], k); o.z = mix(from[1], to[1], k); o.body = a0 + Math.max(0, h - 46) / 2 * Math.PI; o.a = o.body; o.stand = h >= 40; return o;
  }
  if (id === 'winder') { // round the nave, 56 ticks of walking and 40 of winding the clock
    const W = LW_WAY.winder, slow = LW.slow.winder, all = slow ? LW_ROUND * 2 : LW_ROUND, v = W.len / (all - LW_WIND.ticks - (slow ? LW_WIND.rest : 0)), u = lwMod(t - LW_WIND.from, all); let run = Math.max(0, u - LW_WIND.ticks) * v; const far = LW_WIND.east;
    if (slow && run > far) { const r = (run - far) / v; run = far + Math.max(0, r - LW_WIND.rest) * v; if (r < LW_WIND.rest) { lwAlong(W, lwMod(LW_WIND.at + far, W.len), o); o.stand = true; o.a = o.body = 0; return o; } } // it stands before the great door for a while, and looks at it
    const s = lwMod(LW_WIND.at + run, W.len); lwAlong(W, s, o); o.body = o.a;
    if (u < LW_WIND.ticks) { o.stand = true; o.body = Math.PI; o.a = 0.1 * Math.sin(u / 5 * Math.PI); o.far = LW_WIND.far; } else o.a = o.body + 0.32 * Math.sin(t / 4 * Math.PI); return o;
  }
  // The Sentry: six places, two ticks each, half a tick to go on to the next. West first; the fifth looks at the grille.
  const G0 = HALL.grooves.sentry.pts, n = LW.slow.sentry ? 2 : 1, u = lwMod(t / n, LW_TURN), i = Math.floor(u / 2), k = clamp((u - i * 2) / 0.5, 0, 1); o.x = (G0[0][0] + G0[8][0]) / 2; o.z = (G0[0][1] + G0[8][1]) / 2; o.stand = true; o.a = o.body = Math.PI + (i - 1 + k * k * (3 - 2 * k)) * Math.PI / 3; return o;
}
const LW_HEN = { stop: 3, v: LW_WAY.hen.len / (LW_ROUND - 3 * HALL.grooves.hen.pts.length), from: 38.5 }; // she leaves the third corner at tick 38.5, and comes into the Winder's light while it winds the clock
function lwHen(t, o = {}) {
  const W = LW_WAY.hen, n = W.P.length - 1; let u = lwMod(t - LW_HEN.from, LW_ROUND); for (let k = 0; k < n; k++) { const i = (k + 2) % n, d = (W.at[i + 1] - W.at[i]) / LW_HEN.v; if (u < d) { lwAlong(W, W.at[i] + Math.max(0.001, u * LW_HEN.v), o); o.walk = true; return o; } u -= d; if (u < LW_HEN.stop) { lwAlong(W, W.at[i + 1] - 0.001, o); o.walk = false; return o; } u -= LW_HEN.stop; }
  return lwAlong(W, W.at[2], o);
}

// ---------- The three ----------

function lwMake(id) { const q = lwPlan(id, LW.t); return { id, part: LW_PART[id], x: q.x, z: q.z, a: q.a, body: q.body, far: q.far, on: 1, white: 0, sus: 0, lit: false, litT: 0, out: 0, hen: 0, henRest: 0, hear: null, feel: null, late: false, walk: 0, step: 0, tilt: 0, bow: 0, arm: 0, blind: false, stand: q.stand }; }
function lwSet(mode) {
  if (!LW.list.length) { for (const id of ['walker', 'winder', 'sentry']) LW.list.push(lwMake(id)); }
  LW.mode = mode; LW.guest = null; LW.noise = null; for (const L of LW.list) { Object.assign(L, { white: 0, sus: 0, lit: false, litT: 0, hen: 0, henRest: 0, hear: null, feel: null, tilt: 0, bow: 0, arm: 0, blind: mode === 'blind' }); if (mode !== 'blind' && mode !== 'rest') { const q = lwPlan(L.id, LW.t); L.x = q.x; L.z = q.z; L.a = q.a; L.body = q.body; } else if (mode === 'blind') { const c = LW_CAUGHT[L.id]; L.x = c[0]; L.z = c[1]; L.a = L.body = L.turn = c[2]; } }
  for (const L of LW.list) { L.off = L.id === 'walker' && LW.help > 0 && (mode === 'night' || mode === 'blind'); if (L.off) Object.assign(L, LW_FLOOR, { a: 0, body: 0, blind: false, walk: 0 }); }
  LAMPS.length = 0; if (mode !== 'off') LAMPS.push(...LW.list);
}
function lwReach(L, a, far) { // how far a light goes before the wall of its aisle
  const [x0, z0, x1, z1] = LW_BOX[L.id], c = Math.cos(a), s = Math.sin(a); let d = far; if (c > 1e-3) d = Math.min(d, (x1 - L.x) / c); if (c < -1e-3) d = Math.min(d, (x0 - L.x) / c); if (s > 1e-3) d = Math.min(d, (z1 - L.z) / s); if (s < -1e-3) d = Math.min(d, (z0 - L.z) / s); return Math.max(1.2, d);
}
// Is this point in the light of L?
function lwLit(L, x, z, crouched) {
  if (L.off || L.on < 0.5 || L.blind || x > 119.6 || x < 56.8 || z < 17.8 || z > 46.4) return false;
  const c = Math.cos(L.a), s = Math.sin(L.a), dx = x - L.x, dz = z - L.z, u = dx * c + dz * s, v = Math.abs(dz * c - dx * s);
  const inPool = Math.hypot(u - L.far, v) < LW_POOL, inBeam = u > 0.25 && u < L.far && v < Math.min(1.7, 0.15 + u * 0.3); return (inPool || inBeam) && !hallShade(L.x, L.z, x, z, crouched);
}
const lwTurnTo = (a, b, by) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -by, by); };
const lwDarkIn = part => (HS.dark[part] || 0) > 0;
function lwNoise(x, z, loud = 1) { LW.noise = { x, z, r: (LW.mode === 'blind' ? LW_LISTEN : lwLevel().hear) * loud }; }

function lwStep(dt) {
  if (LW.mode === 'off' || !LW.list.length) return; const p = G.player, V = lwLevel(), hx = p.x / PX, hz = p.y / PX, night = LW.mode === 'night', guest = LW.guest, inHall = !p.under && hBox(hx, hz, 56.7, 17.7, 119.6, 46.4) < 0;
  if (!guest) LW.t += dt; LW.deaf = Math.max(0, LW.deaf - dt);
  LW.ran = LW.quiet && LW.run && LW.moved ? LW.ran + dt : Math.max(0, LW.ran - dt * 0.5); if (LW.ran > 0.15 && LW.moved && LW.run && LW.on.echo) LW.on.echo(); if (LW.quiet && LW.run && !guest && LW.moved && LW.ran > lwLevel().echo) lwNoise(hx, hz); LW.moved = false; const N = LW.noise, hen = lwHen(LW.t, LW.hen0 || (LW.hen0 = {})); LW.noise = null;
  if (LW.mode === 'blind') { lwBlind(dt, V, hx, hz, N, inHall); return; }
  if (LW.mode === 'rest') { LW.list.forEach((L, i) => { L.x = 58.6 + (i === 1 ? 0.7 : 0); L.z = [26.6, 32.4, 37.6][i]; L.a = L.body = Math.PI; L.on = 0.35; L.white = 0; L.far = 1.2; L.walk = 0; }); return; }
  for (const L of LW.list) {
    if (guest && guest.L !== L || L.off) continue;
    const q = lwPlan(L.id, LW.t, L.plan || (L.plan = {})), dark = lwDarkIn(L.part); L.on += clamp((dark ? 0 : 1) - L.on, -dt * 8, dt * 2.5); L.stand = q.stand; if (guest) continue; // it is showing somebody out: js/breakin.js
    if (dark) { L.dark = true; L.sus = L.white = 0; L.lit = false; L.hen = 0; L.hear = null; L.walk = 0; L.tilt += (0.5 - L.tilt) * Math.min(1, dt * 3); continue; } L.dark = false;
    if (LW.show > 0 && !night && L.id === 'walker') { L.stand = true; L.late = false; L.walk = 0; L.sus = L.white = 0; L.body = lwTurnTo(L.body, -Math.PI / 2, dt * 3.4); L.a = lwTurnTo(L.a, -Math.PI / 2, dt * 4); L.far += (lwReach(L, L.a, LW_FAR) - L.far) * Math.min(1, dt * 6); continue; } // by day, for a guest with a spyglass (js/breakin.js, watchLead): it stands where it is and faces the wall
    // The hen.
    const dh = Math.hypot(hen.x - L.x, hen.z - L.z); if (L.hen > 0) { L.hen -= dt; if (dh > 15 || L.hen <= 0) { L.hen = 0; L.henRest = 40; } } else { L.henRest -= dt; if (L.henRest <= 0 && !L.hear && !(L.sus > 0.05) && hen.walk && lwLit(L, hen.x, hen.z, false)) { L.hen = V.hen; if (LW.on.hen) LW.on.hen(L); } }
    // A step on the stone.
    if (night && N && !(L.hen > 0) && Math.hypot(N.x - L.x, N.z - L.z) < N.r) { if (!L.hear && LW.on.heard) LW.on.heard(L); L.hear = { x: N.x, z: N.z, t: 3 }; } if (L.hear && !L.lit && (L.hear.t -= dt) <= 0) L.hear = null;
    // Where it looks, and whether it walks.
    let look = q.a, far = q.far, rate = 4, body = q.body; const held = L.sus > 0.25 || L.wait > 0; L.wait = Math.max(0, (L.wait || 0) - dt);
    if (L.hen > 0) { look = Math.atan2(hen.z - L.z, hen.x - L.x); far = dh; rate = 2.6; L.walk = 0; }
    else if (L.hear) { look = Math.atan2(L.hear.z - L.z, L.hear.x - L.x); far = clamp(Math.hypot(L.hear.x - L.x, L.hear.z - L.z), 2.2, 9); rate = 2.6; body = L.body; L.walk = 0; }
    else if (held) { look = L.a; far = L.far; L.walk = 0; }
    else { const dx = q.x - L.x, dz = q.z - L.z, d = Math.hypot(dx, dz), step = LW_CATCH * dt; L.late = d > step + 0.02; if (!L.late) { L.walk = d / (dt || 1) > 0.2 ? 1 : 0; L.x = q.x; L.z = q.z; } else { L.x += dx / d * step; L.z += dz / d * step; L.walk = 2; look = body = Math.atan2(dz, dx); far = LW_FAR; } }
    L.body = lwTurnTo(L.body, body, dt * 3.4); L.a = lwTurnTo(L.a, look, dt * rate); const f = lwReach(L, L.a, far); L.far += clamp(f - L.far, -dt * 14, dt * 9); L.step += dt * (L.walk === 2 ? 2 : L.walk);
    L.tilt += ((L.sus > 0.05 ? 0.35 * Math.min(1, L.sus * 2) : L.hear ? -0.22 : 0) - L.tilt) * Math.min(1, dt * 5);
    // The guest in the light.
    if (!night) { L.sus = L.white = 0; continue; }
    L.lit = inHall && !(L.hen > 0) && !(LW.safe > G.time) && lwLit(L, hx, hz, !!G.sneak);
    if (L.lit) { L.sus += dt / (V.seen * (1 + LW.mercy)); L.out = 0; L.top = Math.max(L.top || 0, L.sus); if (L.sus >= 1) { L.sus = 1; if (LW.on.seen) LW.on.seen(L); } } else if (L.sus > 0) { L.out += dt; if (L.out > 0.3) L.sus = Math.max(0, L.sus - dt / (V.seen * 1.5)); if (!L.sus) { L.wait = 0.8; if ((L.top || 0) > 0.35 && LW.on.near) LW.on.near(L); L.top = 0; } }
    L.white += (Math.min(1, L.sus * 1.25) - L.white) * Math.min(1, dt * 14);
  }
}
// The way out: no light left in them. They stand where the dark caught them, and turn to every sound.
const LW_CAUGHT = { walker: [112.6, 28.7, 2.6], winder: [104.6, 34.2, 0.8], sentry: [94.6, 42.6, -0.9] };
function lwBlind(dt, V, hx, hz, N, inHall) {
  let next = null, nd = 1e9; if (N && !(LW.deaf > 0)) for (const L of LW.list) { if (L.off) continue; const d = Math.hypot(N.x - L.x, N.z - L.z); if (d < N.r && d < nd) { nd = d; next = L; } }
  for (const L of LW.list) {
    if (L.off) { L.on += (0 - L.on) * Math.min(1, dt * 3); continue; }
    L.on += (0 - L.on) * Math.min(1, dt * 3); L.white = L.sus = 0; L.walk = 0; const d = Math.hypot(hx - L.x, hz - L.z);
    if (LW.deaf > 0) { L.feel = null; L.body = lwTurnTo(L.body, Math.PI, dt * 2.4); L.a = L.body; L.arm += (0 - L.arm) * Math.min(1, dt * 3); continue; } // everybody looks at the wave
    if (N && Math.hypot(N.x - L.x, N.z - L.z) < N.r) { L.turn = Math.atan2(N.z - L.z, N.x - L.x); if (L === next) { if (!L.feel && LW.on.heard) LW.on.heard(L); L.feel = { x: N.x, z: N.z, t: 3.5 }; } }
    if (L.feel) { const dx = L.feel.x - L.x, dz = L.feel.z - L.z, l = Math.hypot(dx, dz); if (l > 0.3 && !(L.feel.wait > 0)) { L.turn = Math.atan2(dz, dx); const ent = { x: (L.x + dx / l * V.feel * dt) * PX, y: (L.z + dz / l * V.feel * dt) * PX, r: 18 }; resolveCollision(ent); L.x = ent.x / PX; L.z = ent.y / PX; L.walk = 1; L.step += dt; } if ((L.feel.t -= dt) <= 0) L.feel = null; }
    if (L.turn !== undefined) { L.body = lwTurnTo(L.body, L.turn, dt * 1.8); L.a = L.body; } L.arm += ((L.feel ? 1 : 0.55) - L.arm) * Math.min(1, dt * 3); L.tilt += (0.4 - L.tilt) * Math.min(1, dt * 2);
    if (inHall && d < 1.05 && LW.on.hand) LW.on.hand(L);
  }
}

// ---------- The hero in the closed Hall ----------

// Quiet feet: one walks. Shift held is running, V is crouching. Outside the Hall and in open hours everything is as everywhere.
const lwQuiet = () => LW.quiet && !!G.player && !G.player.under && hBox(G.player.x / PX, G.player.y / PX, 56.7, 17.2, 128, 47.3) < 0;
function lwGait(moving) {
  if (!LW.quiet || G.planet.id !== 'glacius') return null; if (G.player.under) { LW.run = false; return G.sneak ? 0.26 : 0.38; } if (!lwQuiet()) { LW.run = false; return null; }
  const run = !G.sneak && (LW.deaf > 0 || held('shift') && !kindly()); LW.run = run && !(LW.deaf > 0); LW.moved = LW.moved || moving; return run ? 0.92 : G.sneak ? 0.26 : 0.38;
}
// Nobody walks through a lamplighter.
function lwKeepOff(p) { if (LW.mode === 'off' || p.under) return; for (const L of LW.list) { const dx = p.x / PX - L.x, dz = p.y / PX - L.z, d = Math.hypot(dx, dz), r = L.off ? 0.36 : 0.78; if (d < r && d > 1e-3) { p.x = (L.x + dx / d * r) * PX; p.y = (L.z + dz / d * r) * PX; } } }
