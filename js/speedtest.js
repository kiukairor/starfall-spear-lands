// Speed test, in the Captain's list (L, "Extras"): the game goes by itself through ten heavy places, counts for six seconds in each how
// many pictures a second this computer really makes, and shows one page to photograph or copy. Nothing is sent anywhere.
// The picture quality stays as it is while the test runs, so that the numbers belong to one level. A second button runs the same ten
// places on "Light" (js/light.js) and puts both tables on the page; afterwards the level is again what it was.

const SPT = { on: false, sets: [], back: null, i: 0, phase: '', t0: 0, calm: 0, gaps: [], work: 0, card: [], rows: [], level: '', last: 0 };
const sptAt = (x, z, d) => () => captainAt(x, z, d);
// go: how to get there (as in the Captain's list). ready: what must be true before counting. turn: how fast the head turns meanwhile.
const SPEED_PLACES = [
  { name: 'Haven, the big lake', go: () => captainGo({ step: STEP.done, film: sptAt(105, 14, 12.8) }), turn: 0.6 },
  { name: 'Pyra, the camp', go: () => captainGo({ step: STEP_AT.p_camp, film: sptAt(28, 110, 9) }), turn: 0.6 },
  { name: 'Pyra, a football match', go: () => captainGo({ step: STEP_AT.p_match, film: sptAt(88, 104, 5) }), ready: () => matchOn(), turn: 0 },
  { name: 'Pyra, the fight with Voss', go: () => captainGo({ step: STEP.voss, film: () => { startStep(STEP.voss); const q = questTarget(); captainStand(q.x, q.y, 300); } }), ready: () => G.enemies.some(e => e.storyBoss && !e.dead && !(e.spawnT > 0)), turn: 0 },
  { name: 'Kesh, a raid on the convoy', go: () => captainGo({ step: STEP_AT.k_race, film: () => { startStep(STEP_AT.k_race); setTimeout(() => { if (onRoad()) raidWave(); }, 900); } }), ready: () => onRoad() && G.enemies.length > 1, turn: 0.4 },
  { name: 'Kesh, on the deck of Old Smoke', go: () => captainGo({ step: STEP_AT.k_boss, film: () => { startStep(STEP_AT.k_boss); setTimeout(() => { if (onRoad()) swingOver(); }, 2500); } }), ready: () => G.player.deck === 2, turn: 0 },
  { name: 'Rattle, the start of a Cup race', go: () => R10_EXTRAS.find(q => q.name === 'Shelf Drop').go(), ready: () => !!(G.flight && G.flight.road), flight: true, turn: 0 },
  { name: 'Verdant, the jungle', go: () => captainGo({ step: STEP.done, planet: 'verdant', film: sptAt(72, 26, 3) }), turn: 0.6 },
  { name: 'Nocturne, the Refuge', go: () => captainGo({ step: STEP.done, planet: 'nocturne', film: sptAt(106, 106, 9) }), turn: 0.6 },
  { name: 'A flight between two worlds', go: () => captainFlight('glacius'), ready: () => !!(G.flight && !G.flight.road), flight: true, turn: 0 },
];
const SPT_SECS = 6, SPT_WAIT = 45;

function speedTest(level) {
  if (!captainKnown()) return; if (!level) SPT.sets = []; else if (GFX.quality !== level) { SPT.back = SPT.back || [GFX.auto, GFX.quality, GFX.scale]; setQuality(level, true); }
  Object.assign(SPT, { on: true, i: 0, rows: [], shown: false, level: '' }); $('speed-page').classList.add('hidden'); sptGo();
}
function sptGo() {
  const q = SPEED_PLACES[SPT.i]; Object.assign(SPT, { phase: 'way', t0: performance.now(), calm: 0, gaps: [], work: 0, card: [], hidden: false }); SPEED.gpu = 0;
  try { q.go(); } catch (e) { console.warn('Speed test:', q.name, e); sptNext(null); }
}
function sptNext(row) {
  SPT.rows.push(Object.assign({ name: SPEED_PLACES[SPT.i].name }, row)); if (++SPT.i < SPEED_PLACES.length) sptGo(); else sptEnd();
}
function sptBack() { const b = SPT.back; if (!b) return; SPT.back = null; if (b[0]) setQuality('auto', true); else setQuality(b[1], true); }
function sptEnd() { SPT.on = false; SPT.sets = SPT.sets.concat({ level: SPT.level || gfxLevel().name, auto: GFX.auto, rows: SPT.rows }).slice(-2); sptBack(); $('speed-bar').classList.add('hidden'); captainSettle(); captainGo({ step: STEP.done }); G.paused = true; if (document.pointerLockElement) { LOOK.skipPause = performance.now(); document.exitPointerLock(); } sptPage(); }
function sptStop() { SPT.on = false; sptBack(); $('speed-bar').classList.add('hidden'); toast('The speed test has been stopped.', '#ffd98a'); if (G.running) { captainSettle(); captainGo({ step: STEP.done }); } }

// Called at the start of every picture, with the time the browser gives it; sptWorked at its end.
function stepSpeedTest(ts) {
  const S = SPT; if (!S.on) return; const now = performance.now(), q = SPEED_PLACES[S.i], gap = ts - S.last; S.last = ts; S.start = now;
  const el = $('speed-bar'); el.classList.remove('hidden'); setText(el, `Speed test, ${S.i + 1} of ${SPEED_PLACES.length}: ${q.name}${S.phase === 'count' ? '   ' + '●'.repeat(Math.min(6, Math.floor((now - S.t0) / 1000) + 1)) : '   ...'}   Please touch nothing. ESC stops it.`);
  if (S.phase === 'way') {
    if (G.dialogue) { G.dialogue.i = G.dialogue.lines.length; nextDialogueLine(); } if (G.modal) $('modal-btn').click(); if (G.cine && now - S.t0 > 400) endCine(); if (G.paused && !G.modal && !CAP.open) togglePause(false);
    const free = G.running && !G.cine && !G.dialogue && (q.flight || !G.flight && !G.warping) && (!q.ready || q.ready()); if (!free) S.calm = 0; else S.calm += Math.min(100, gap);
    if (S.calm > 2600) { S.phase = 'count'; S.t0 = now; S.gaps.length = 0; S.work = 0; S.level = S.level || gfxLevel().name; } else if (now - S.t0 > SPT_WAIT * 1000) sptNext(null);
    return;
  }
  if (document.hidden || gap > 1500) S.hidden = true; else S.gaps.push(gap); if (SPEED.gpu) S.card.push(SPEED.gpu); if (G.modal) $('modal-btn').click();
  if (q.turn && !G.kart && !G.flight) { R.cam.yaw += q.turn * Math.min(0.05, gap / 1000); G.player.angle = R.cam.yaw; } if (G.player && !G.flight) { G.player.hp = maxHp(); G.player.invuln = 1; }
  if (now - S.t0 < SPT_SECS * 1000) return;
  const l = S.gaps.slice(1).sort((a, b) => b - a), sum = a => a.reduce((x, y) => x + y, 0), slow = l.slice(0, Math.max(1, Math.ceil(l.length * 0.05)));
  sptNext(l.length < 3 ? null : { fps: 1000 * l.length / sum(l), low: 1000 * slow.length / sum(slow), work: S.work / S.gaps.length, card: S.card.length ? sum(S.card) / S.card.length : 0, px: `${POST.w} × ${POST.h}`, hidden: S.hidden });
}
function sptWorked() { if (SPT.on && SPT.phase === 'count') SPT.work += performance.now() - SPT.start; }

// ---------- The page ----------

function sptText() {
  const B = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(navigator.userAgent.replace(/Chrome\/\d+[^ ]*(?= .*(Edg|OPR)\/)/, '')) || [], who = { Version: 'Safari', Edg: 'Edge', OPR: 'Opera' }[B[1]] || B[1] || 'browser';
  const pad = (t, n) => String(t).padEnd(n), num = (t, n) => String(t).padStart(n), sets = SPT.sets.length ? SPT.sets : [{ level: SPT.level || gfxLevel().name, auto: GFX.auto, rows: SPT.rows }];
  const table = q => { const row = q.rows.find(r => r.px) || {}, card = q.rows.some(r => r.card); return [`Quality: ${q.level}${q.auto ? ' (automatic)' : ''}   Drawn: ${row.px || '?'}`,
    pad('Place', 34) + num('pictures/s', 11) + num('worst 5 %', 11) + num('game ms', 10) + (card ? num('chip ms', 10) : ''),
    ...q.rows.map(r => pad(r.name, 34) + (r.fps ? num(r.fps.toFixed(0), 11) + num(r.low.toFixed(0), 11) + num(r.work.toFixed(1), 10) + (card ? num(r.card ? r.card.toFixed(1) : '-', 10) : '') + (r.hidden ? '  (disturbed)' : '') : num('did not start', 22))), '']; };
  return [`Starfall: Spear Lands, speed test (${$('title-place').textContent.split('·').pop().trim()})`, `Graphics chip: ${SPEED.name}   Processor threads: ${navigator.hardwareConcurrency || '?'}   Memory: ${navigator.deviceMemory ? navigator.deviceMemory + (navigator.deviceMemory >= 8 ? ' GB or more' : ' GB') : '?'}`, `Window: ${window.innerWidth} × ${window.innerHeight} (x${window.devicePixelRatio || 1})   ${who} ${B[2] || ''}`, '',
    ...sets.flatMap(table), 'pictures/s: average over 6 seconds. A screen shows at most its own number, often 60 or 120; "Light" never makes more than 30.', 'worst 5 %: the slowest moments. game ms: work of the game itself for one picture.'].join('\n');
}
function sptPage() {
  $('speed-text').textContent = sptText(); $('speed-page').classList.remove('hidden');
  const close = () => { $('speed-page').classList.add('hidden'); G.paused = false; captainPanel(); };
  $('speed-close').onclick = close; $('speed-again').onclick = () => { G.paused = false; speedTest(); };
  let b = $('speed-lite'); if (!b) { b = document.createElement('button'); b.id = 'speed-lite'; b.className = 'btn'; $('speed-again').after(b); } b.textContent = 'The same on "Light"'; b.classList.toggle('hidden', SPT.sets.some(q => q.level === GFX_LEVELS.light.name)); b.onclick = () => { G.paused = false; speedTest('light'); };
  $('speed-copy').onclick = () => { const t = sptText(), ok = () => { $('speed-copy').textContent = 'Copied'; setTimeout(() => { $('speed-copy').textContent = 'Copy as text'; }, 2000); }, old = () => { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { /* then a photograph */ } a.remove(); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old(); };
}
R10_EXTRAS.unshift({ tab: 'extras', own: true, name: 'Speed test: how fast is the game on this computer?', go: () => speedTest() });
