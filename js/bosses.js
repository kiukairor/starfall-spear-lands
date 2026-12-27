// Boss signatures and arenas. Every story boss has attacks nobody else has, and at half health it changes the
// ground you fight on. All of them are built from a few hazards: waves (roll through), beams (keep moving),
// pools (leave), eruptions (watch the ground), and walls (the arena shrinks).

Object.assign(CASTS, { furnace: 0.95, stomp: 0.7, glacier: 0.8, dive: 0.7, eggs: 0.7, burrow: 0.55, breath: 0.85, orbital: 0.6, fence: 0.7, mirror: 0.55, rend: 0.75, judgement: 1.0 });
Object.assign(RESTS, { furnace: 2.3, stomp: 1.0, glacier: 1.3, dive: 1.1, eggs: 0.8, burrow: 0, breath: 2.1, orbital: 1.0, fence: 0.6, mirror: 0.6, rend: 0.9, judgement: 2.6 });
const BOSS_MOVES = {
  scrap_titan: ['volley', 'stomp', 'furnace', 'slam', 'summon'],
  frost_colossus: ['glacier', 'slam', 'stomp', 'nova', 'charge'],
  hive_queen: ['dive', 'volley', 'eggs', 'dive', 'nova'],
  sand_wyrm: ['breath', 'burrow', 'volley', 'burrow', 'nova'],
  syndicate_captain: ['volley', 'orbital', 'charge', 'summon', 'orbital'],
  shade: ['rend', 'mirror', 'volley', 'blink', 'rend', 'nova'],
  admiral_voss: ['volley', 'judgement', 'charge', 'stomp', 'summon', 'orbital', 'blink'],
};
for (const id in BOSS_MOVES) ENEMY_TYPES[id].boss.moves = BOSS_MOVES[id];
ENEMY_TYPES.sand_wyrm.rooted = true;
ENEMY_TYPES.hive_egg = { id: 'hive_egg', name: 'Brood Egg', hp: 46, speed: 0, damage: 1, radius: 18, gold: 2, mass: 50, aggro: 0, color: '#d8ff6a', special: true, egg: true, model: { kind: 'egg' } };
ENEMY_TYPES.shade_echo = Object.assign({}, ENEMY_TYPES.shade, { id: 'shade_echo', name: 'Echo', hp: 30, boss: undefined, special: true, gold: 1, mass: 1, damage: 16, speed: 150, strike: undefined,
  ranged: { range: 300, cooldown: 2.4, speed: 280, damage: 10, color: '#c04aff', kind: 'void' } });
BODY_OF.shade_echo = 'shade'; BODY_SCALE.shade_echo = 1.4;

const bossHurt = (e, x, y, k = 1) => {
  const p = G.player;
  if (G.time - (p.dashAt ?? -9) < 0.32) { perfectDodge(); return true; }
  return hurtPlayer(Math.round(e.damage * k), x, y);
};
const inArena = (e, x, y, m = 50) => { const o = { x, y, r: m }; keepOnLand(o, Math.min(m, 200)); return o; };
// An eruption at a point after a delay. look: rock | ice | fire | sky (a beam from orbit) | acid. pool: seconds of burning ground.
function erupt(e, x, y, r, delay, o = {}) {
  const q = inArena(e, x, y, 20);
  delay *= tellTime();
  G.telegraphs.push(Object.assign({ x: q.x, y: q.y, r, t: delay, max: Math.min(delay, 0.95 * tellTime()), damage: Math.round(e.damage * (o.k || 0.9)), from: e, look: 'rock' }, o));
}
const hazard = h => { G.hazards.push(Object.assign({ t: 0, life: 9 }, h)); return h; };
const wave = (e, x, y, max, speed, color, delay = 0) => hazard({ kind: 'wave', e, x, y, r: 30, max, speed, color, t: -delay, life: max / speed + 0.1 });
const pool = (e, x, y, r, life, look) => { const q = inArena(e, x, y, 20); if (G.hazards.filter(h => h.kind === 'pool').length > 22) return; hazard({ kind: 'pool', e, x: q.x, y: q.y, r, life, look }); };
const beam = (e, a, w, life, o = {}) => hazard(Object.assign({ kind: 'beam', e, a, w: w / tellTime(), life, len: 560, wide: 17, color: '#ff7a2a', h: 1.2, k: 0.55, warn: 0 }, o));

const SIGNATURES = {
  // Scrap Titan and wyrm: a sweeping jet. It starts beside you and comes round: run with it or roll through.
  furnace: { tell: (e, a, T) => G.telegraphs.push({ kind: 'fan', owner: e, x: e.x, y: e.y, a, r: 520, half: 1.15, t: T, max: T }),
    go(e, a) { const s = Math.random() < 0.5 ? 1 : -1; e.sweep = beam(e, a - s * 1.15, s * (e.enraged ? 1.55 : 1.25), e.enraged ? 1.5 : 1.85, { color: '#ff7a22', wide: 22, h: 1.0 + bodyHeight(e) * 0.28, off: e.r * 0.5, face: true, fire: true }); sfx('roar', 0.7); shakeCamera(12); } },
  breath: { tell: (e, a, T) => G.telegraphs.push({ kind: 'fan', owner: e, x: e.x, y: e.y, a, r: 520, half: 1.0, t: T, max: T }),
    go(e, a) { const s = Math.random() < 0.5 ? 1 : -1; beam(e, a - s, s * (e.enraged ? 1.5 : 1.2), 1.7, { color: '#ffb84a', wide: 24, h: bodyHeight(e) * 0.62, off: e.r * 0.8, face: true, fire: true }); sfx('roar', 0.8); } },
  stomp: { tell: (e, a, T) => G.telegraphs.push({ kind: 'nova', owner: e, x: e.x, y: e.y, r: e.r + 60, t: T, max: T }),
    go(e) { const c = e.type.id === 'frost_colossus' ? '#9fe6ff' : e.type.id === 'admiral_voss' ? '#ff5a4a' : '#ffa04a', n = e.type.id === 'admiral_voss' ? 3 : e.enraged ? 2 : 1; for (let i = 0; i < n; i++) wave(e, e.x, e.y, 520, 330, c, i * 0.55); shockwave(e.x, e.y, 1); shakeCamera(20); scorch(e.x, e.y, 80); sfx('boom'); sfx('thump'); lesson('wave', `Jump over the wave: ${K(jumpKey())}`, 3.5); } },
  // Frost Colossus: rows of ice break out of the ground and race towards you.
  glacier: { tell: (e, a, T) => { for (const o of [-0.5, 0, 0.5]) G.telegraphs.push({ kind: 'lane', owner: e, x: e.x, y: e.y, a: a + o, len: 520, wide: 74, t: T, max: T }); },
    go(e, a) { const rows = e.enraged ? [-0.75, -0.37, 0, 0.37, 0.75] : [-0.5, 0, 0.5]; for (const o of rows) for (let i = 0; i < 9; i++) erupt(e, e.x + Math.cos(a + o) * (e.r + 36 + i * 52), e.y + Math.sin(a + o) * (e.r + 36 + i * 52), 34 + i * 1.5, 0.1 + i * 0.075, { look: 'ice', k: 0.8, quiet: true }); shakeCamera(16); sfx('impact', 0.6); } },
  // Hive Queen: strafes across you and leaves acid behind; lays eggs that hatch unless you break them.
  dive: { tell: (e, a, T) => G.telegraphs.push({ kind: 'lane', owner: e, x: e.x, y: e.y, a, len: 700, wide: e.r * 2, t: T, max: T }),
    go(e, a) { e.chargeT = 0.85; e.chargeX = Math.cos(a) * 1.75; e.chargeY = Math.sin(a) * 1.75; e.ramHit = false; e.trail = 'acid'; e.trailT = 0; sfx('roar', 0.6); } },
  eggs: { tell() {}, go(e) { const z = ZONE_BY_ID[e.zone], n = e.enraged ? 5 : 3; for (let i = 0; i < n; i++) { if (G.enemies.filter(q => q.type.egg && !q.dead).length > 5) break; const a = i / n * TAU + rand(0, 1), q = inArena(e, e.x + Math.cos(a) * rand(120, 210), e.y + Math.sin(a) * rand(120, 210), 60); const g = makeEnemy(ENEMY_TYPES.hive_egg, z, q.x, q.y, { hatchT: 6.5 + i * 0.5, label: null }); G.enemies.push(g); burst(q.x, q.y, '#d8ff6a', 12, 0.4); } sfx('splash', 0.6); lesson('eggs', 'Break the eggs before they hatch', 4); } },
  // Sand Wyrm: goes under, and comes up where you stand.
  burrow: { tell() {}, go(e) { e.buried = 1.35; e.digs = e.enraged ? 3 : 1; e.digAt = 0; e.recT = 0; burst(e.x, e.y, '#d8b070', 50, 0.4); shakeCamera(16); sfx('impact', 0.5); lesson('burrow', 'It is under the sand: keep moving', 3.5); } },
  // Captain Raxa: calls fire from orbit on your trail.
  orbital: { tell() {}, go(e) { const p = G.player, n = e.enraged ? 11 : 7; e.orbN = n; e.orbT = 0; toast(e.type.id === 'syndicate_captain' ? 'Raxa: "Mark the target. Fire at will."' : 'Voss: "Fleet. Burn that ground."', '#ff8a9a'); void p; } },
  // Shade: three of it; only one bleeds.
  mirror: { tell() {}, go(e) { const z = ZONE_BY_ID[e.zone], p = G.player; for (const q of G.enemies) if (q.type.id === 'shade_echo') q.dead = true; const n = e.enraged ? 4 : 3, k = Math.floor(rand(0, n)), a0 = rand(0, TAU); burst(e.x, e.y, '#c04aff', 30, 1.4);
    for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, q = inArena(e, p.x + Math.cos(a) * 215, p.y + Math.sin(a) * 215, 60); if (i === k) { e.x = q.x; e.y = q.y; } else { const c = makeEnemy(ENEMY_TYPES.shade_echo, z, q.x, q.y, { spawnT: 0.25, label: null }); c.hp = c.maxHp = 30; c.shootT = 0.9 + i * 0.35; G.enemies.push(c); } burst(q.x, q.y, '#c04aff', 20, 1.3); } sfx('warp', 0.6); if (e.lamp) nightOnce('N62', ['aria', 'More of him. Light them up. Only one of them has a colour.', () => G.enemies.some(q => q.type.id === 'shade_echo' && !q.dead)]); else lesson('mirror', 'Only the real one casts a shadow of light: strike it', 4); } },
  rend: { tell: (e, a, T) => { for (const o of [-0.22, 0.22]) G.telegraphs.push({ kind: 'lane', owner: e, x: e.x, y: e.y, a: a + o, len: 480, wide: 60, t: T, max: T }); },
    go(e, a) { for (const o of [-0.22, 0.22]) for (let i = 0; i < 8; i++) { const d = e.r + 30 + i * 56; erupt(e, e.x + Math.cos(a + o) * d, e.y + Math.sin(a + o) * d, 36, 0.05 + i * 0.05, { look: 'void', k: 0.7, quiet: true, pool: i % 3 === 1 ? 5 : 0 }); } sfx('heavy'); } },
  // Admiral Voss: a turning cross of light with him at its centre.
  judgement: { tell: (e, a, T) => { for (let i = 0; i < 4; i++) G.telegraphs.push({ kind: 'lane', owner: e, x: e.x, y: e.y, a: a + 0.6 + i * Math.PI / 2, len: 540, wide: 40, t: T, max: T }); },
    go(e, a) { const s = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 4; i++) beam(e, a + 0.6 + i * Math.PI / 2, s * (e.enraged ? 0.95 : 0.75), 2.3, { color: '#ff4a4a', wide: 15, h: 1.25, len: 620 }); flashLight(e.x, e.y, '#ff6a5a', 10); sfx('charge'); shakeCamera(12); } },
};
for (const id in SIGNATURES) SIGNATURES[id].id = id;

// Half health: the arena itself changes, until the boss falls.
const ARENAS = {
  scrap_titan: { line: 'The furnace ruptures: burning slag rains down', start(e) { e.rainLook = 'slag'; e.rainT = 0; } },
  frost_colossus: { line: 'A wall of ice closes around you', start(e) { ringWall(e, 440, 330, 'ice'); R.storm = 1; } },
  hive_queen: { line: 'The ground turns to acid', start(e) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = i % 2 ? 330 : 210; erupt(e, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 58, 0.8 + i * 0.08, { look: 'acid', k: 0.5, pool: 999, quiet: true }); } } },
  sand_wyrm: { line: 'The desert opens: do not let it pull you in', start(e) { const z = ZONE_BY_ID[e.zone], q = inArena(e, (e.x + G.player.x) / 2, (e.y + G.player.y) / 2, 260); void z; hazard({ kind: 'vortex', e, x: q.x, y: q.y, r: 300, life: 1e9 }); } },
  syndicate_captain: { line: 'Laser grid online', start(e) { const q = inArena(e, (e.x + G.player.x) / 2, (e.y + G.player.y) / 2, 240); hazard({ kind: 'pylon', e, x: q.x, y: q.y, life: 1e9 }); for (let i = 0; i < 3; i++) beam(e, i * TAU / 3, 0.42, 1e9, { cx: q.x, cy: q.y, color: '#ff3a6a', wide: 9, len: 400, h: 0.7, k: 0.45, warn: 1.6, off: 20 }); } },
  shade: { line: 'He blows your lantern out', start(e) { if (e.echo || !onNocturne()) { R.eclipse = { k: 0, want: 0.86, color: '#5a2a8a' }; ringWall(e, 470, 340, 'void'); } else shadeBlows(e, true); } },
  admiral_voss: { line: 'The Gate is opening. There is nowhere left to run', start(e) { R.eclipse = { k: 0, want: 0.55, color: '#a02a2a' }; if (e.storyBoss) gateRoars(); ringWall(e, 500, 300, 'void'); e.rainLook = 'void'; e.rainT = 0; } },
};
function ringWall(e, from, to, look) { const q = inArena(e, (e.x + G.player.x) / 2, (e.y + G.player.y) / 2, 330); hazard({ kind: 'ring', e, x: q.x, y: q.y, r: from + 260, from, to, look, life: 1e9 }); }
function changeArena(e) {
  const A = ARENAS[e.type.id];
  if (!A || onRoad()) return; // on Old Smoke the deck itself does it: Raxa swerves (js/longroad.js)
  A.start(e);
  setTimeout(() => { if (G.running && !e.dead) toast(A.line, '#ffb08a'); }, 900);
}

function updateHazards(dt) {
  const p = G.player;
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.hatchT !== undefined && e.spawnT <= 0) { e.hatchT -= dt; if (e.hatchT <= 0) { e.dead = true; e.hp = 0; e.quietDeath = true; burst(e.x, e.y, '#d8ff6a', 26, 0.6); const d = makeEnemy(ENEMY_TYPES.hive_drone, ZONE_BY_ID[e.zone], e.x, e.y, { spawnT: 0.4 }); G.enemies.push(d); sfx('kill', 0.4); } }
    if (!e.type.boss) continue;
    if (e.trail && e.chargeT > 0) { e.trailT -= dt; if (e.trailT <= 0) { e.trailT = 0.13; pool(e, e.x, e.y, 44, 6, 'acid'); } } else if (e.trail) e.trail = null;
    if (e.orbN > 0) { e.orbT -= dt; if (e.orbT <= 0) { e.orbT = e.enraged ? 0.2 : 0.27; e.orbN--; const lead = 0.35; erupt(e, p.x + (p.x - (e.lastPx ?? p.x)) / Math.max(dt, 0.01) * lead + rand(-26, 26), p.y + (p.y - (e.lastPy ?? p.y)) / Math.max(dt, 0.01) * lead + rand(-26, 26), 62, 0.72, { look: 'sky', k: 0.8 }); sfx('tell', 0.5); } }
    e.lastPx = p.x; e.lastPy = p.y;
    if (e.rainLook) { e.rainT -= dt; if (e.rainT <= 0) { e.rainT = e.rainLook === 'slag' ? 4.4 : 3.6; for (let i = 0; i < 4; i++) { const a = rand(0, TAU), d = i ? rand(120, 340) : rand(0, 40); erupt(e, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 58, 1.0 + i * 0.16, { look: e.rainLook === 'slag' ? 'fire' : 'void', k: 0.6, pool: 7, fall: e.rainLook === 'slag' }); } } }
    if (e.buried > 0) {
      e.buried -= dt; e.windT = e.strikeT = 0; e.cast = null; e.invuln = true;
      const d = dist(e.x, e.y, p.x, p.y) || 1, v = Math.min(430, d * 5);
      if (e.buried > 0.62) { e.x += (p.x - e.x) / d * v * dt; e.y += (p.y - e.y) / d * v * dt; }
      else if (!e.digAt) { e.digAt = 1; erupt(e, e.x, e.y, 128, Math.max(0.1, e.buried), { look: 'sand', k: 1.15 }); }
      if (Math.random() < 0.7) { puff(e.x + rand(-26, 26), e.y + rand(-26, 26), '#d8b070', 0.3); shakeCamera(4); }
      if (e.buried <= 0) { e.invuln = false; e.digs--; e.risen = G.time; wave(e, e.x, e.y, 330, 330, '#ffc870'); if (e.digs > 0) { e.buried = 1.15; e.digAt = 0; } else e.recT = 1.3; }
    }
  }
  for (const h of G.hazards) {
    h.t += dt;
    if (h.t < 0) continue;
    if (h.e && h.e.dead) { h.life = Math.min(h.life, h.t + (h.fading ? 0 : 0.5)); if (!h.fading) h.life = h.t + 0.5; h.fading = true; continue; }
    const live = h.t < h.life && !h.fading, d = dist(h.x ?? 0, h.y ?? 0, p.x, p.y);
    if (h.kind === 'wave') {
      const was = h.r; h.r += h.speed * dt;
      if (!h.hit && d > was - 14 && d < h.r + 14 && live && !hopWave(p)) { h.hit = true; bossHurt(h.e, h.x, h.y, 0.75); }
    } else if (h.kind === 'pool') {
      p.poolT = (p.poolT || 0);
      if (live && h.t > 0.25 && d < h.r * 0.86 && p.dashT <= 0 && !hopClear(p, JUMP.pool) && G.time > p.poolT) { p.poolT = G.time + 0.65; hurtPlayer(Math.max(3, Math.round(h.e.damage * 0.3)), h.x, h.y); }
    } else if (h.kind === 'beam') {
      h.a += h.w * dt * (h.warn && h.t < h.warn ? 0.4 : 1);
      if (h.face) h.e.face = h.a;
      const cx = h.cx ?? h.e.x, cy = h.cy ?? h.e.y, dx = p.x - cx, dy = p.y - cy, al = dx * Math.cos(h.a) + dy * Math.sin(h.a), ac = Math.abs(-dx * Math.sin(h.a) + dy * Math.cos(h.a));
      if (live && h.t > h.warn && al > (h.off || 0) && al < h.len && ac < h.wide + p.r * 0.7 && G.time > (h.next || 0) && !(h.h <= 0.8 && hopClear(p, JUMP.beam))) { h.next = G.time + 0.7; bossHurt(h.e, cx, cy, h.k); }
      if (h.fire && Math.random() < 0.5) { const q = rand(60, h.len * 0.9); sparks(cx + Math.cos(h.a) * q, cy + Math.sin(h.a) * q, h.color, 3, 0.3, 0, 0, 0.7); if (Math.random() < 0.12) scorch(cx + Math.cos(h.a) * q, cy + Math.sin(h.a) * q, 34); }
    } else if (h.kind === 'ring') {
      const want = mix(h.from, h.to, clamp(h.t / 50, 0, 1)); h.r = h.t < 1.2 ? mix(h.from + 260, h.from, easeIO(h.t / 1.2)) : want;
      if (h.t > 1.2 && d > h.r - p.r - 14) { const nx = (p.x - h.x) / d, ny = (p.y - h.y) / d; if (G.time > (h.next || 0)) { h.next = G.time + 0.8; hurtPlayer(Math.round(h.e.damage * 0.35), p.x + nx * 30, p.y + ny * 30); } p.x = h.x + nx * (h.r - p.r - 15); p.y = h.y + ny * (h.r - p.r - 15); }
      const bd = dist(h.x, h.y, h.e.x, h.e.y); if (bd > h.r - h.e.r && h.e.buried === undefined) { h.e.x = h.x + (h.e.x - h.x) / bd * (h.r - h.e.r); h.e.y = h.y + (h.e.y - h.y) / bd * (h.r - h.e.r); }
    } else if (h.kind === 'vortex') {
      if (h.t > 1 && d < h.r && !h.e.dead) { const k = ((1 - d / h.r) * 62 + 26) * challenge().pull, nx = (h.x - p.x) / (d || 1), ny = (h.y - p.y) / (d || 1); if (p.dashT <= 0 && !G.kart) { p.x += (nx * k - ny * k * 0.7) * dt; p.y += (ny * k + nx * k * 0.7) * dt; } if (d < 58 && G.time > (h.next || 0)) { h.next = G.time + 0.8 / challenge().pull; hurtPlayer(Math.round(h.e.damage * 0.4), h.x, h.y); } }
    }
  }
  G.hazards = G.hazards.filter(h => h.t < h.life);
  if (!G.enemies.some(e => e.type.boss && !e.dead)) { if (R.eclipse) R.eclipse.want = 0; R.storm = 0; }
}

// What an eruption looks like when it goes off (called from updateTelegraphs).
const ERUPT_COLORS = { rock: '#ff9a5a', ice: '#bff0ff', fire: '#ff8a2a', sky: '#ff5a7a', acid: '#c8ff4a', void: '#c04aff', sand: '#ffd08a' };
function eruptFx(t) {
  const c = ERUPT_COLORS[t.look] || '#ff9a5a';
  sparks(t.x, t.y, c, t.quiet ? 8 : 30, 0.4, 0, 0, t.quiet ? 1.1 : 1.6);
  if (t.look === 'ice' || t.look === 'void') prop(t.look, t.x, t.y, t.r); else if (t.look === 'sand' || t.look === 'rock') { burst(t.x, t.y, '#c8a878', t.quiet ? 8 : 40, 0.3); scorch(t.x, t.y, t.r * 0.9); } else scorch(t.x, t.y, t.r * 0.9);
  if (t.look === 'sky') hazard({ kind: 'column', x: t.x, y: t.y, r: t.r, life: 0.45, color: c });
  if (!t.quiet) { R.rings.push({ x: t.x, y: t.y, r: 0, max: t.r, life: 0.3, color: c }); shockwave(t.x, t.y, 0.6); flashLight(t.x, t.y, c, 7); shakeCamera(t.look === 'sand' ? 24 : 12); sfx('boom', 0.6); } else { shakeCamera(5); if (Math.random() < 0.4) sfx(t.look === 'ice' ? 'hitStone' : 'hit', 0.35); }
  if (t.pool && t.from && !t.from.dead) pool(t.from, t.x, t.y, t.r * 0.9, t.pool, t.look === 'fire' ? 'fire' : t.look);
}

// ---------- Drawing ----------

// Crystals and claws that burst out of the ground and sink back.
function prop(look, x, y, r) {
  const g = new THREE.Group(), m = look === 'ice' ? sculptlessIce() : mat('#2a1038', { rough: 0.3 }), n = 4;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(0, 1), k = i ? rand(0.5, 0.8) : 1.15, c = mesh(geo('spike' + look, () => sculpt(new THREE.ConeGeometry(0.24, 1.5, 6, 3), 0.12, 2.5, 5)), m, i ? Math.cos(a) * 0.32 : 0, 0.6 * k, i ? Math.sin(a) * 0.32 : 0, g); c.scale.setScalar(k); c.rotation.set(i ? Math.sin(a) * 0.45 : rand(-0.15, 0.15), a, i ? -Math.cos(a) * 0.45 : 0); }
  if (look === 'void') glow('#c04aff', 1.6, 0, 0.6, 0, g, 0.5);
  g.position.set(x / PX, 0, y / PX); g.userData = { t: 0, life: look === 'ice' ? 1.5 : 1.0, s: r / 34 };
  R.scene.add(g); (R.props = R.props || []).push(g);
}
let ICE_MAT = null;
const sculptlessIce = () => ICE_MAT || (ICE_MAT = new THREE.MeshStandardMaterial({ color: '#a8dcf4', roughness: 0.08, metalness: 0.05, emissive: '#2a80b0', emissiveIntensity: 0.55 }));

const HZ_NOISE = 'float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }';
const HZ_FRAG = {
  // A wall of light running outwards; brighter at the ground.
  wave: 'float s = n2(vec2(vUv.x * 60.0, vUv.y * 3.0 - T * 5.0)); float a = pow(1.0 - vUv.y, 1.8) * (0.45 + 0.85 * s); gl_FragColor = vec4(col * a * 2.2, 1.0) * k;',
  pool: `vec2 q = (vUv - 0.5) * 2.0; float r = length(q), an = atan(q.y, q.x), e = 0.86 + 0.12 * n2(vec2(an * 2.6 + S, S)); if (r > e) discard; float f = n2(q * 3.4 + vec2(T * 0.25, -T * 0.18) + S), g = n2(q * 8.0 - vec2(T * 0.5, T * 0.3) + f * 2.0); float v = smoothstep(0.35, 0.85, f * 0.6 + g * 0.5), rim = smoothstep(e - 0.14, e - 0.02, r);
    gl_FragColor = vec4(mix(dark, col * 1.9, clamp(v + rim * 0.8, 0.0, 1.0)), (0.72 + 0.28 * rim) * k);`,
  beam: 'float c = abs(vUv.x - 0.5) * 2.0; float s = n2(vec2(vUv.y * 26.0 - T * 16.0, vUv.x * 5.0)); float core = smoothstep(0.75, 0.1, c), a = pow(1.0 - c, 1.5) * (0.55 + 0.7 * s); gl_FragColor = vec4((col * a * 1.8 + vec3(1.0, 0.92, 0.8) * core * (0.75 + 0.5 * s)) * smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.85, vUv.y), 1.0) * k;',
  ring: 'float s = n2(vec2(vUv.x * 90.0, vUv.y * 4.0 - T * 1.2)), s2 = n2(vec2(vUv.x * 34.0 + 4.0, vUv.y * 2.0 - T * 0.7)); float a = pow(1.0 - vUv.y, 1.4) * (0.2 + s * s2 * 2.4) + smoothstep(0.05, 0.0, vUv.y) * 1.2; gl_FragColor = vec4(col * a * 1.4, 1.0) * k;',
  vortex: 'vec2 q = (vUv - 0.5) * 2.0; float r = length(q); if (r > 1.0) discard; float an = atan(q.y, q.x) + 3.6 * log(r + 0.05) + T * 1.6; float s = n2(vec2(an * 2.2, r * 5.0 + T * 0.8)) * 0.6 + n2(vec2(an * 5.0, r * 11.0 + T * 1.6)) * 0.4; float a = smoothstep(1.0, 0.7, r); gl_FragColor = vec4(mix(dark, col, smoothstep(0.35, 0.8, s) * smoothstep(0.06, 0.5, r)), a * (0.55 + 0.45 * smoothstep(0.7, 0.1, r)) * k);',
  column: 'float c = abs(vUv.x - 0.5) * 2.0; gl_FragColor = vec4((col * pow(1.0 - c, 1.4) * 2.0 + vec3(1.0) * smoothstep(0.5, 0.0, c)) * (1.0 - vUv.y * 0.6), 1.0) * k;',
};
const HZ_LOOK = { fire: ['#ff7a1a', '#2a0c04'], slag: ['#ff7a1a', '#2a0c04'], acid: ['#b8f03a', '#1c3208'], void: ['#b04aff', '#12041e'], ice: ['#a8ecff', '#123a52'], sand: ['#d8a860', '#4a3014'] };
function hazardMesh(kind) {
  const flat = kind === 'pool' || kind === 'vortex', g = kind === 'wave' || kind === 'ring' ? geo('hz-wall', () => { const c = new THREE.CylinderGeometry(1, 1, 1, 72, 1, true); c.translate(0, 0.5, 0); return c; }) : flat ? geo('hz-flat', () => { const q = new THREE.PlaneGeometry(2, 2, 16, 16); q.rotateX(-Math.PI / 2); return q; }) : geo('hz-beam', () => { const q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0); return q; });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { T: SC_TIME, k: { value: 1 }, S: { value: Math.random() * 20 }, col: { value: new THREE.Color() }, dark: { value: new THREE.Color() }, uHill: HILL_UNIFORM }, vertexShader: GROUND_VERT,
    fragmentShader: 'uniform float T, k, S; uniform vec3 col, dark; varying vec2 vUv; ' + HZ_NOISE + ' void main() { ' + HZ_FRAG[kind] + '\n#include <encodings_fragment>\n}', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: flat ? THREE.NormalBlending : THREE.AdditiveBlending }));
  if (flat) { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -3; }
  m.frustumCulled = false; m.renderOrder = flat ? 1 : 3;
  return m;
}
const HZ_VIEWS = new Map(), hzA = new THREE.Vector3(), hzB = new THREE.Vector3(), hzC = new THREE.Vector3();
function syncHazards(dt) {
  for (const [h, v] of HZ_VIEWS) if (!G.hazards.includes(h)) { R.scene.remove(v); v.traverse(o => { if (o.material && o.material.isShaderMaterial) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); HZ_VIEWS.delete(h); }
  for (const h of G.hazards) {
    let v = HZ_VIEWS.get(h);
    if (!v) {
      v = new THREE.Group();
      if (h.kind === 'pylon') { mesh(cyl(0.35, 0.5, 0.5, 8), metalMat('#3a3a44'), 0, 0.25, 0, v); mesh(cyl(0.12, 0.2, 0.7, 8), metalMat('#5a5a66'), 0, 0.7, 0, v); mesh(sphere(0.2, 12, 8), neon('#ff3a6a'), 0, 0.75, 0, v); }
      else { v.userData.m = hazardMesh(h.kind); v.add(v.userData.m); if (h.kind === 'beam') { v.userData.m2 = new THREE.Mesh(v.userData.m.geometry, v.userData.m.material); v.userData.m2.frustumCulled = false; v.add(v.userData.m2); } }
      if (h.kind === 'ring' && h.look === 'ice') { const n = 84, im = new THREE.InstancedMesh(geo('spikeice', () => sculpt(new THREE.ConeGeometry(0.24, 1.5, 6, 3), 0.12, 2.5, 5)), sculptlessIce(), n); im.castShadow = true; im.frustumCulled = false; v.userData.im = im; v.userData.rs = Array.from({ length: n }, () => [rand(0.9, 2.4), rand(-0.25, 0.25), rand(-0.25, 0.25), rand(-0.6, 0.6)]); v.add(im); }
      const c = HZ_LOOK[h.look] || [h.color || '#d8a860', '#4a3014'];
      if (v.userData.m) { v.userData.m.material.uniforms.col.value.set(h.color || (h.kind === 'vortex' ? '#d8a860' : c[0])); v.userData.m.material.uniforms.dark.value.set(h.kind === 'vortex' ? '#2e1c0c' : c[1]); }
      R.scene.add(v); HZ_VIEWS.set(h, v);
    }
    const m = v.userData.m, u = m && m.material.uniforms, out = clamp((h.life - h.t) / 0.4, 0, 1), inn = clamp(h.t / 0.25, 0, 1);
    v.visible = h.t >= 0;
    if (u) u.k.value = Math.min(out, inn);
    if (h.kind === 'wave') { m.position.set(h.x / PX, 0, h.y / PX); m.scale.set(h.r / PX, 0.95 * clamp(1.25 - h.r / h.max, 0.25, 1), h.r / PX); }
    else if (h.kind === 'pool' || h.kind === 'vortex') { m.position.set(h.x / PX, 0.045 + (u.S.value % 1) * 0.01, h.y / PX); m.scale.setScalar(h.r / PX * (0.5 + 0.5 * inn)); if (h.kind === 'pool' && Math.random() < 0.05) sparks(h.x + rand(-h.r, h.r) * 0.6, h.y + rand(-h.r, h.r) * 0.6, HZ_LOOK[h.look] ? HZ_LOOK[h.look][0] : '#fff', 1, 0.1, 0, 0, 0.3); }
    else if (h.kind === 'ring') { m.position.set(h.x / PX, 0, h.y / PX); m.scale.set(h.r / PX, h.look === 'ice' ? 1.2 : 4.5, h.r / PX);
      if (v.userData.im) { v.userData.rs.forEach((q, i) => { const a = i / v.userData.rs.length * TAU + q[3] * 0.05; dummy.position.set(h.x / PX + Math.cos(a) * (h.r / PX + q[3] * 0.5), 0.5 * q[0] - 1.8 * (1 - Math.min(1, h.t / 1.4)) - (1 - out) * 3, h.y / PX + Math.sin(a) * (h.r / PX + q[3] * 0.5)); dummy.rotation.set(q[1], a * 3, q[2]); dummy.scale.set(q[0] * 1.2, q[0], q[0] * 1.2); dummy.updateMatrix(); v.userData.im.setMatrixAt(i, dummy.matrix); }); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); v.userData.im.instanceMatrix.needsUpdate = true; } }
    else if (h.kind === 'column') { m.position.set(h.x / PX, 0, h.y / PX); m.scale.set(h.r / PX * 1.3 * out, 40, 1); m.rotation.y = Math.atan2(R.camera.position.x - h.x / PX, R.camera.position.z - h.y / PX); }
    else if (h.kind === 'beam') {
      const cx = (h.cx ?? h.e.x) / PX, cy = (h.cy ?? h.e.y) / PX, warn = h.warn && h.t < h.warn, w = h.wide / PX * (warn ? 0.25 : 2.6) * (0.92 + 0.16 * Math.random());
      hzA.set(cx + Math.cos(h.a) * (h.off || 0) / PX, h.h, cy + Math.sin(h.a) * (h.off || 0) / PX); hzB.set(cx + Math.cos(h.a) * h.len / PX, h.fire ? 0.25 : h.h, cy + Math.sin(h.a) * h.len / PX);
      for (const [q, up] of [[m, 0], [v.userData.m2, 1]]) { q.position.copy(hzA); const L = hzA.distanceTo(hzB); q.scale.set(w, L, 1); const dir = hzC.copy(hzB).sub(hzA).normalize(); sm1.makeBasis(sv[0].crossVectors(dir, up ? sv[1].set(0, 1, 0) : sv[1].set(-dir.z, 0, dir.x)).normalize(), dir, sv[2].crossVectors(sv[0], dir)); q.quaternion.setFromRotationMatrix(sm1); }
      if (!warn && !h.cx) flashLight((cx + Math.cos(h.a) * 3) * PX, (cy + Math.sin(h.a) * 3) * PX, h.color, 5);
    }
  }
  for (let i = (R.props || []).length - 1; i >= 0; i--) { const g = R.props[i], u = g.userData; u.t += dt; const k = u.t < 0.09 ? u.t / 0.09 : u.t > u.life - 0.35 ? Math.max(0, (u.life - u.t) / 0.35) : 1; g.position.y = (k - 1) * 1.3 * u.s; g.scale.setScalar(u.s); if (u.t >= u.life) { R.scene.remove(g); R.props.splice(i, 1); } }
}
// Shade and Voss put out the light. Called after the sky and lights are set for the frame.
function dimWorld(dt) {
  const q = R.eclipse;
  if (!q) return;
  q.k += (q.want - q.k) * Math.min(1, dt * 1.6);
  if (q.want === 0 && q.k < 0.01) { R.eclipse = null; R.renderer.toneMappingExposure = lookOf(G.planet).exp || 0.92; return; }
  R.sun.intensity *= 1 - q.k * 0.92; R.hemi.intensity *= 1 - q.k * 0.62; R.sun.color.lerp(tmpColor.set(q.color), q.k * 0.7);
  if (R.scene.fog) R.scene.fog.color.lerp(tmpColor.set(q.color).multiplyScalar(0.2), q.k);
}
