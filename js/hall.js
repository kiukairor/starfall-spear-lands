// The Hall of Old Things (Glacius, R12): the ground plan as numbers, the rules that follow from it, and the ten names that the
// break-in is played with. What it looks like is in js/hallbuild.js, how it is lit in js/halllight.js.
//   HALL                         the plan, in metres: parts, doors, pillars, cases, shelves, the places of things, the grooves in the floor
//   hallHours(closed)            open hours (lamps on, doors open) or closed (dark, great door, inner door and Ice Door locked)
//   hallDoor(id, open)           one door: 'great', 'inner', 'coal', 'ice', 'grille'.   hallOpen(id) -> true or false
//   hallDark(part, seconds)      every lamp of 'nave', 'gallery', 'lamps', 'wave' or 'porch' out, and back by itself
//   hallLit(part)                0..1: how bright that part's own lamps are now
//   lampsDie(done), lampsBack(done)    three hundred lamps burn out in a ripple from the stair; they come back from the door to the lake
//   waveToGlass(done)            the wave comes down and strikes the glass wall.   eyeAtGlass(done)   the eye, its look, its breath
//   WATCH, LAMPS, hallState()    made by the night (js/watch.js, js/lamplighters.js, js/breakin.js); empty until then
//   hallShade(ax, az, bx, bz, crouched)  does something stand between a lamp and a person?
//   hallPart(x, z)               which part a point is in: 'terrace', 'porch', 'nave', 'gallery', 'lamps', 'wave', 'vault', 'shore' or ''
//   G.player.under               1 while the hero is on the stair or in the vault (G.player.lift is then below zero)

const HALL = {
  x0: 56, x1: 128, z: 32, half: 15, rise: 30,
  parts: { terrace: [130, 24, 138, 40], porch: [120, 22, 128, 42], nave: [64, 26, 120, 38], gallery: [64, 17, 120, 26], lamps: [64, 38, 120, 47], wave: [56, 17, 64, 47] }, // x0, z0, x1, z1
  vault: { x: 88, z: 32, r: 4.1, y: -7, top: -0.6 },
  stair: { x: 92, half: 0.9, z0: 44.6, z1: 36.2 }, // from the grille (z0, floor of the hall) down to the north (z1, floor of the vault)
  oculus: { x: 88, z: 32, r: 2 },
  doors: { great: { x: 128, z: 32, w: 4.6, h: 6.4, along: 'z' }, inner: { x: 120, z: 32, w: 4, h: 5.4, along: 'z' }, coal: { x: 118, z: 17, w: 1.8, h: 2.6, along: 'x' }, ice: { x: 58, z: 47, w: 1.8, h: 2.8, along: 'x' }, grille: { x: 92, z: 44.6, w: 1.8, h: 2.4, along: 'x' } },
  pillars: [64, 72, 80, 88, 96, 104, 112, 120].flatMap(x => [{ x, z: 26, r: 0.62 }, { x, z: 38, r: 0.62 }]),
  cases: [], shelves: [],
  cupboard: { x: 66, z: 46.2 }, grille: { x: 92, z: 45.6 }, keeper: { x: 102, z: 42.4 }, table: { x: 112, z: 32, r: 1.7 }, orrery: { x: 100, z: 32, y: 15 }, clock: { x: 56.25, y: 21.4, z: 32 },
  desk: { x: 124.6, z: 28.2 }, drawer: { x: 124.6, z: 28.9 }, brann: { x: 125.2, z: 29.6 }, oren: { x: 62.6, z: 34.6 }, orenPlan: { x: 112, z: 34.4 }, arch: { x: 123, z: 32 }, crack: { x: 133.4, z: 30.4 },
  look: { spear: { x: 90, z: 20.2 }, vault: { x: 88, z: 34.8 }, wave: { x: 59, z: 32 }, loaf: { x: 113, z: 20.2 }, plan: { x: 112, z: 34.6 } },
  grooves: { // where they have walked for three hundred years: lists of [x, z]; the last point joins the first where `loop` is set
    walker: { pts: [[118, 22], [66, 22]], loop: false }, // Long Gallery
    winder: { pts: [[114.4, 29], [113.4, 28.2], [67.4, 28.2], [66, 29.4], [66, 34.6], [67.4, 35.8], [113.4, 35.8], [114.4, 35]], loop: true }, // Nave
    sentry: { pts: Array.from({ length: 16 }, (_, i) => [94.6 + Math.cos(i / 8 * Math.PI) * 0.8, 42.6 + Math.sin(i / 8 * Math.PI) * 0.8]), loop: true }, // Lamp Room, at the grille
    hen: { pts: [[106, 32.6], [97, 27.4], [84, 27], [73, 32], [84, 36.8], [97, 36.6]], loop: true },
  },
};
// Cases 1 to 20 stand along the north wall, Case 3 at x = 113, Case 11 at x = 90. Case 1 stands alone in the Wave Room: it was the first.
const caseX = n => 113 - (n - 3) * 2.875;
for (let n = 2; n <= 20; n++) HALL.cases.push({ n, x: caseX(n), z: 18.1, w: 2.1, d: 0.95, h: 2.7, low: false });
HALL.cases.push({ n: 1, x: 61.2, z: 28.4, w: 1.1, d: 1.1, h: 2.2, low: false });
// Low desk cases between the pillars: they part the nave from the aisles, and one can crouch behind them. By each pillar there is a way through.
// Three of them are tall, and hold what one stops for: a wing, a flag, a drawing by a child.
const SHOWN_CASES = { wing: { x: 100, z: 26, h: 4.35 }, flag: { x: 84, z: 38, h: 3.3 }, drawing: { x: 108, z: 38, h: 2.6 } };
for (const z of [26, 38]) for (let i = 0; i < 7; i++) if (!(z === 26 && i === 6)) { const x = 68 + i * 8, s = Object.values(SHOWN_CASES).find(q => q.x === x && q.z === z); HALL.cases.push({ n: 0, x, z, w: 3.6, d: s ? 1.0 : 0.9, h: s ? s.h : 1.08, low: !s, shown: !!s }); }
// The Lamp Room: racks across the aisle, from shelf to shelf.
for (const x of [70, 75.2, 80.4, 85.6, 107.4, 112.6]) HALL.shelves.push({ x, z: 42.7, w: 0.62, d: 3.6, h: 2.7 });

const WATCH = []; // { id, at() -> { x, y, z } in metres, live() -> true while it does what it does }
const LAMPS = []; // { x, z, a, on (0..1), white (0..1), blind, hen }: js/lamplighters.js
let hallState = () => 'visit'; // 'visit', 'night', 'out' or 'after'
const HS = { closed: false, open: { great: 1, inner: 1, coal: 0, ice: 1, grille: 0 }, dark: {}, lit: { nave: 1, gallery: 1, lamps: 1, wave: 1, porch: 1 }, die: null, back: null, dead: false, fall: -1, flood: null, green: -1, struck: 0, fog: 0, cracked: 0, blow: null, eye: null, wait: [] };

// ---------- Where one can walk ----------

const hBox = (x, z, x0, z0, x1, z1) => { const dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1); return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };
const hallIndoors = (x, z) => Math.min(hBox(x, z, 56.7, 17.7, 119.4, 46.3), hBox(x, z, 120.6, 22.6, 127.3, 41.4), hBox(x, z, 118, 30, 122, 34), hBox(x, z, 126, 29.7, 130, 34.3), hBox(x, z, 117.1, 14, 118.9, 19), hBox(x, z, 57.1, 45, 58.9, 50));
function hallField(x, z) {
  const n = landNoise(x, z) * 0.5; let o = hBox(x, z, 130.2, 22, 137.6, 43) - 0.8;
  o = smin(o, segDist(x, z, 133.4, 24, 133, 13.4) - 2, 2); o = smin(o, segDist(x, z, 133, 13.4, 118, 13.2) - 1.7, 2);
  let l = Math.hypot(x - 34, z - 32) - 21; l = smin(l, segDist(x, z, 58, 50.4, 45, 45) - 2, 3); o = Math.min(o, l) + n;
  return Math.min(hallIndoors(x, z), Math.max(o, -hBox(x, z, 55.3, 16.2, 128.8, 47.8)));
}
const hallUnder = (x, z) => hBox(x, z, 55.7, 16.7, 128.3, 47.3) < 0;
const vaultField = (x, z) => { const S = HALL.stair, V = HALL.vault; return Math.max(Math.min(hBox(x, z, S.x - S.half, S.z1 - 0.6, S.x + S.half, S.z0 + 1), segDist(x, z, S.x, S.z1 - 0.2, 89.6, 33.4) - 0.9, Math.hypot(x - V.x, z - V.z) - V.r), 0.72 - Math.hypot(x - V.x, z - V.z)); };
const hallHole = (x, z) => vaultField(x, z) < 0.5 || Math.hypot(x - HALL.vault.x, z - HALL.vault.z) < 1;
const stairY = z => { const S = HALL.stair; return HALL.vault.y * clamp((S.z0 - z) / (S.z0 - S.z1), 0, 1); };
function hallPart(x, z, under = false) {
  if (under) return 'vault'; for (const k in HALL.parts) { const q = HALL.parts[k]; if (x >= q[0] && z >= q[1] && x < q[2] && z < q[3]) return k; } return x < 56 ? 'shore' : x > 128 ? 'terrace' : '';
}

function hallKeep(ent, r) {
  const q = r / PX; let x = ent.x / PX, z = ent.y / PX; const S = HALL.stair;
  if (ent.under) {
    let hit = false;
    for (let k = 0; k < 4; k++) { const d = vaultField(x, z) + q; if (d <= 0) break; hit = true; const e = 0.05; let gx = vaultField(x + e, z) - vaultField(x - e, z), gz = vaultField(x, z + e) - vaultField(x, z - e); const l = Math.hypot(gx, gz) || 1; x -= gx / l * (d + 0.005); z -= gz / l * (d + 0.005); }
    if (z > S.z0 + 0.05) ent.under = 0; ent.x = x * PX; ent.y = z * PX; return hit;
  }
  if (x < 47 && R.lake && LAKE_TIME.value.x > 0.99) { const dx = x - LAKE.x, dz = z - LAKE.z, l = Math.hypot(dx, dz) || 1, r0 = 11.5 + q; if (l < r0) { x = LAKE.x + dx / l * r0; z = LAKE.z + dz / l * r0; ent.x = x * PX; ent.y = z * PX; } } // open water, once it moves
  // The open stair stands in a cage; its gate is the grille.
  const c = hBox(x, z, S.x - 1.3, 40.4, S.x + 1.3, S.z0) - q;
  if (c < 0 && Math.abs(x - S.x) < 3 && z < S.z0 + 1) {
    if (ent === G.player && HS.open.grille > 0.6 && Math.abs(x - S.x) < S.half && z > S.z0 - 0.9) { if (z < S.z0 - 0.02) ent.under = 1; return false; }
    const out = [[S.x - 1.3 - q - x, 0], [S.x + 1.3 + q - x, 0], [0, 40.4 - q - z], [0, S.z0 + q - z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0]; ent.x = (x + out[0]) * PX; ent.y = (z + out[1]) * PX;
  }
  for (const id in HALL.doors) { const D = HALL.doors[id]; if (id === 'grille' || HS.open[id] > 0.5) continue; const lz = D.along === 'z', u = lz ? x - D.x : z - D.z, v = lz ? z - D.z : x - D.x; if (Math.abs(v) > D.w / 2 + 0.6 || Math.abs(u) > 0.35 + q) continue; const s = (u < 0 ? -1 : 1) * (0.35 + q); if (lz) ent.x = (D.x + s) * PX; else ent.y = (D.z + s) * PX; }
}
function hallSolids(z, put) { // pillars, cases, shelves and tables as circles; each stands in the sector it belongs to
  const add = (x, zz, r, tall) => { if ((x < ZM ? 0 : 1) === z.col && z.row === 0) put(x * PX, zz * PX, r * PX, tall); };
  for (const p of HALL.pillars) add(p.x, p.z, p.r, true);
  for (const c of [...HALL.cases, ...HALL.shelves]) { const a = Math.min(c.w, c.d) / 2, l = Math.max(c.w, c.d) / 2 - a, n = Math.max(1, Math.ceil(l / a)); for (let i = -n; i <= n; i++) { const t = l * i / n; add(c.x + (c.w > c.d ? t : 0), c.z + (c.w > c.d ? 0 : t), a, !c.low); } }
  add(HALL.table.x, HALL.table.z, HALL.table.r, false); add(HALL.keeper.x, HALL.keeper.z, 0.7, false); add(HALL.cupboard.x, HALL.cupboard.z, 0.5, true);
  for (let i = -2; i <= 2; i++) add(HALL.desk.x + i * 0.4, HALL.desk.z, 0.42, false);
  for (let i = -3; i <= 3; i++) add(60.6 + i * 0.12, 41.6 + i * 0.75, 0.62, false); // the Ice Boat
}
// For the camera: 2 where it may not be, undefined where the usual questions go on.
function hallCam(x, y, z) {
  const V = HALL.vault, S = HALL.stair;
  if (G.player && G.player.under) { const f = stairY(z), inV = Math.hypot(x - V.x, z - V.z) < V.r + 0.2; if (inV) return y > V.y + 0.2 && y < V.top - 0.15 ? 0 : 2; if (vaultField(x, z) > -0.12) return z > S.z0 - 3.2 && y > 0.5 ? undefined : 2; return y > f + 0.2 && (y < f + 2.9 || z > S.z0 - 3) ? 0 : 2; }
  if (hBox(x, z, 55.3, 16.2, 128.8, 47.8) > 0) return undefined;
  if (y < 0.2) return 2; const w = hallIndoors(x, z); if (w > -0.1) return y > hallTop(x, z) + 0.4 ? undefined : 2;
  if (x > 125 && x < 127.8 && y < 4.8 && Math.abs(Math.abs(z - 32) - 2.5) < 0.42 || y < 1.95 && Math.hypot(x - HALL.table.x, z - HALL.table.z) < HALL.table.r + 0.3) return 2; // the open leaves of the great door; the model on its table with its bronze ribs
  if (x > 120) return y > 8 ? 2 : undefined; if (x > 64 && Math.abs(z - 32) > 6.3 && y > HALL_BALCONY - 0.5 && y < HALL_BALCONY + 1.6) return 2;
  return y > hallTop(x, z) - 0.7 ? 2 : undefined;
}
const HALL_BALCONY = 7.6; // the upper floor over the two aisles
const hallTop = (x, z) => HALL.rise * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z - HALL.z) / HALL.half), 2.4)), 1 / 2.4); // height of the glass over a point

// Is there something between a lamp and a person? Pillars, tall cases and shelves always; low cases when the person crouches.
function hallShade(ax, az, bx, bz, crouched = false) {
  for (const p of HALL.pillars) if (segDist(p.x, p.z, ax, az, bx, bz) < p.r && Math.hypot(p.x - ax, p.z - az) > p.r) return true;
  const cut = (c) => { const x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, z0 = c.z - c.d / 2, z1 = c.z + c.d / 2; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[ax, bx - ax, x0, x1], [az, bz - az, z0, z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; } let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; } return true; };
  for (const c of HALL.cases) if ((!c.low || crouched) && cut(c)) return true; for (const c of HALL.shelves) if (cut(c)) return true; return false;
}

// ---------- The ten names ----------

const hallOpen = id => HS.open[id] > 0.5;
function hallDoor(id, open) { HS.open[id] = open ? 1 : 0; }
function hallHours(closed) { HS.closed = !!closed; for (const id of ['great', 'inner', 'ice']) hallDoor(id, !closed); hallDoor('coal', false); }
function hallDark(part, seconds) { HS.dark[part] = Math.max(HS.dark[part] || 0, seconds); }
const hallLit = part => HS.lit[part] === undefined ? 0 : HS.lit[part];
const hallLater = (s, f) => { HS.wait.push({ t: s, f }); };
function lampsDie(done) { HS.back = null; HS.die = { t: 0, done }; HS.fall = 0; }
function lampsBack(done) { HS.die = null; HS.dead = false; HS.back = { t: 0, done }; }
function waveToGlass(done) { HS.blow = { t: 0, done }; }
function eyeAtGlass(done) { HS.eye = { t: 0, done }; }

const HALL_DIE = 9, HALL_BACK = 6; // seconds of the two ripples
function setHall() { // a new landing, a new game: nothing half done from before
  if (hallAfter() && !G.title) graceNow(70, 0.35); // the sky opens again for a minute each time you land
  for (const z of G.zones) for (const q of z.places) if (q.id === 'g_flag' && G.prog.story.step > STEP_AT.g_out) q.text = q.text.replace('it is still wet.', 'it is dry.'); // afterwards the museum pays, like the loaf and the spear
  Object.assign(HS, { world: R.world, closed: false, open: { great: 1, inner: 1, coal: 0, ice: 1, grille: 0 }, dark: {}, lit: { nave: 1, gallery: 1, lamps: 1, wave: 1, porch: 1 }, die: null, back: null, dead: false, fall: -1, flood: null, green: -1, struck: 0, fog: 0, cracked: 0, blow: null, eye: null, wait: [] }); HALL_W.value.set(0, 60, 0, 1); HALL_FOG.value.set(0, 0, 0, 0); if (G.player && !G.player.over) { G.player.under = 0; G.player.lift = 0; }
}
function stepHall(dt) { // the simulation's part: called from stepCity
  const p = G.player; if (HS.world !== R.world) setHall();
  for (const k in HS.dark) if ((HS.dark[k] -= dt) <= 0) delete HS.dark[k];
  for (const k in HS.lit) { const to = HS.closed || HS.dark[k] ? 0 : 1; HS.lit[k] += clamp(to - HS.lit[k], -dt * 5, dt * 1.6); }
  if (HS.die) { const D = HS.die; D.t += dt; if (D.t >= HALL_DIE) { HS.die = null; HS.dead = true; if (D.done) D.done(); } }
  if (HS.back) { const B = HS.back; B.t += dt; if (B.t >= HALL_BACK) { HS.back = null; if (B.done) B.done(); } }
  if (R.lake) { // js/hallwave.js
    waveCreeps(dt); if (HS.blow) { const B = HS.blow; B.t += dt; stepBlow(B); if (B.t >= HALL_FILM.struck) { HS.blow = null; if (B.done) B.done(); } }
    if (HS.eye) { const E = HS.eye; E.t += dt; stepEye(E, dt); if (E.t >= HALL_FILM.end) { HS.eye = null; HS.fog = 0; if (E.done) E.done(); } } floodFalls(dt);
  }
  for (let i = HS.wait.length - 1; i >= 0; i--) { const w = HS.wait[i]; if ((w.t -= dt) <= 0) { HS.wait.splice(i, 1); w.f(); } }
  if (p.under) p.lift = stairY(p.y / PX); else if (p.lift < 0) p.lift = 0;
}

// ---------- Saves from before the Hall ----------
// The town, its soldiers and three of its shops are gone. Nobody loses anything by it: weapons that were bought stay, sectors that were
// won keep paying, and what can no longer be earned or fetched is handed over, with a word about it, at the first quiet moment.
function oldGlacius(prog, was, i) { // from readStory (js/save.js), once for each old save
  chapterCatchUp(prog, i); const s = prog.story, o = {}; if (prog.seen) delete prog.seen.glacius; // that map shows another land
  if (was === 'g_colossus') s.flags.colossusAwake = true; // it keeps its fight: the Colossus stands on the north shore at once
  if (s.side && s.side.oren_data) { if (s.side.oren_data.state === 'active') o.oren = 1; delete s.side.oren_data; }
  // A thief who hides where nobody fights any more can never be caught: the weapon has been handed in.
  const lost = prog.thieves.filter(t => { const z = ZONE_BY_ID[t.zone]; return z.closed || z.planet === 'glacius' || z.planet === 'verdant'; }); if (lost.length) { prog.thieves = prog.thieves.filter(t => !lost.includes(t)); o.found = [...new Set(lost.map(t => t.weapon))]; }
  if (o.oren || o.found) prog.owe = o;
}
function payDebts(dt) {
  if (G.cine || G.dialogue || G.prologue || G.flight || G.title || G.combatT > 0 || G.kart || screenOpen()) { HS.payT = 0; return; } if ((HS.payT = (HS.payT || 0) + dt) < 5) return; HS.payT = 0;
  const o = G.prog.owe; delete G.prog.owe;
  const back = () => { if (!o.found) return; for (const id of o.found) if (!grantWeapon(id)) G.prog.gold += WEAPONS[id].tier * 60; saveGame(); };
  const hand = [['brann', 'Captain Brann here. Somebody handed in something of yours at Lost Property. Your name was on the label. I have sent it over.']];
  if (o.oren) playDialogue([['oren', '{name}? Doctor Oren. You can stop looking for my data cores. All five were in Lost Property.'], ['oren', 'Since Tuesday. I never asked. A deal is a deal: the Frost Carbine is yours. Careful, it is cold.'], ...o.found ? hand : []], () => { giveReward({ gold: 250, weapon: 'frost_carbine' }); sfx('quest'); back(); saveGame(); });
  else playDialogue(hand, () => { sfx('quest'); back(); });
}

// ---------- Too large for the door ----------

// The grown friend comes along on later visits. While you are inside he hangs on the glass of the roof, some twenty metres ahead of you the way
// you are walking: wings spread on the iron, head down, and his eyes are on you. Walk on and he climbs along, from one bay to the next.
const ROOF_WINGS = 0.7; // the moment of the wing beat in which both wings lie widest
const underGlass = (x, z) => G.planet.id === 'glacius' && ['porch', 'nave', 'gallery', 'lamps', 'wave'].includes(hallPart(x, z));
const roofOver = (x, z) => G.planet.id === 'glacius' && hallAfter() && !FR.fight && (G.player.under || underGlass(x, z));
function onTheRoof(dt, px, pz) {
  if (roofOver(px, pz)) DG.offT = 0; else if ((DG.offT += dt) > 2.5) { dragonTo('sky', { k: DG.k, x: DG.x, z: DG.z, y: DG.y, phase: Math.atan2(DG.z - pz, DG.x - px) }); dragonClip('takeoff', true, 0.2); return; }
  if (!DG.lead) { DG.lead = -1; DG.leadX = px; } if ((px - DG.leadX) * DG.lead > 0) DG.leadX = px; else if ((DG.leadX - px) * DG.lead > 6) { DG.lead = -DG.lead; DG.leadX = px; }
  const top = HALL.rise + 0.35, X = clamp(Math.round((px + DG.lead * 21) / 8) * 8, 72, 112), dx = X - DG.x; DG.k += (1.8 - DG.k) * Math.min(1, dt); // between two of the columns
  if (!DG.seat) {
    const d = flyTowards(X, HALL.z, top + clamp(Math.hypot(dx, HALL.z - DG.z) * 0.6 - 1, 0, 9), 12, dt, 2.6); dragonClip('fly', false, 0.3);
    if (d < 1.6 && DG.y < top + 1.5 || DG.t > 14) { DG.seat = true; DG.t = 0; DG.x = X; DG.go = 0; DG.stillT = 0; DG.lean = 0; DG.side = pz > HALL.z + 1 ? -1 : 1; dragonClip(hasClip('land') ? 'land' : 'idle', hasClip('land'), 0.3); sfx('thump', 0.6); } return;
  }
  if (Math.abs(dx) > 7) { if (!DG.go) DG.side = pz > HALL.z + 1 ? -1 : 1; DG.go = Math.sign(dx); } else if (Math.abs(dx) < 0.3 || dx * DG.go < 0) DG.go = 0;
  const down = !DG.go && DG.t > 1.4; DG.lean = clamp((DG.lean || 0) + dt * (down ? 0.45 : -0.9), 0, 1); const e = easeIO(DG.lean), z = HALL.z + DG.side * 3 * e, k = Math.min(1, dt * 5);
  DG.y += (mix(top, hallTop(DG.x, z) - 2.2, e) - DG.y) * k; DG.z += (z - DG.z) * k; DG.pitch += (0.5 * e - DG.pitch) * k; DG.roll *= Math.pow(0.05, dt);
  DG.a = lerpAngle(DG.a, DG.go ? DG.go * Math.PI / 2 : Math.atan2(-DG.lead * 0.78, DG.side * 0.62), Math.min(1, dt * 1.8));
  if (DG.go) { DG.stillT = 0; if (DG.lean < 0.4) DG.x += DG.go * 3.8 * dt; DG.pace = 0.8; dragonClip(hasClip('run') ? 'run' : 'idle', false, 0.4); return; }
  if (!down) return; dragonClip('fly', false, 0.9); DG.stillT += dt; const q = DG.stillT % 15; // he holds himself with spread wings; now and then he beats them once
  if (DG.act) { const at = DG.act.time, L = DG.act.getClip().duration, off = ((ROOF_WINGS - at) % L + L) % L; DG.pace = q > 12.5 || DG.stillT < 1.5 ? 0.8 : off < 0.05 || off > L - 0.05 ? 0.004 : 0.45; }
}
