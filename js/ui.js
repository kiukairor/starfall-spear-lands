// DOM user interface: screens, HUD, quest tracker, dialogue, star map, warp, shop and modals.

const $ = id => document.getElementById(id);

// How hard an area bites, in words.
const WILD = ['safe', 'quiet', 'rough', 'dangerous', 'very dangerous', 'deadly', 'the edge of the map'];

function showScreen(id) { $(id).classList.remove('hidden'); const p = $(id).querySelector('.panel'); if (p) requestAnimationFrame(() => { p.scrollTop = 0; panelMore(p); }); }
function panelMore(p) { p.onscroll = p.onscroll || (() => panelMore(p)); p.classList.toggle('more', p.scrollTop + p.clientHeight < p.scrollHeight - 10); } // a page that goes on below fades out there
function hideScreen(id) { $(id).classList.add('hidden'); }

function setText(el, text) {
  if (el._text !== text) { el.textContent = text; el._text = text; }
}

// How much larger the words stand in a large window (--ui in style.css).
let UIK = 1;
function measureWindow() { try { UIK = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1; } catch (e) { UIK = 1; } }
measureWindow(); window.addEventListener('resize', measureWindow);

// ---------- Words on the screen: one at a time, quiet ----------
// The rule of the whole screen (art bible, chapters 3 and 5): light, smoke, tracks and sounds lead; words are few, small and bone white. R brings everything back at once.

// Titles, tasks and notes speak calmly: no exclamation marks and no little pictures in the text.
const calmText = t => String(t).replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]+ ?/gu, '').replace(/!+(?=["”']?(\s|$))/g, '.').replace(/\.\.$/, '.').trim();
const titleText = t => calmText(t).replace(/\.$/, '');

// Short notes wait in line, one is shown at a time. A spoken line ("ARIA: ...") has right of way, and what has waited too long is forgotten.
const UI_ODD = {}, NOTE = { list: [], now: null, t: 0, hush: 0, WAIT: 9000 };
const SPOKEN = /^(?!New |Side |Parking|Objective|Graphics|Gadget|Difficulty|Numbers|Brightness|Vending)(?![^:]*(?:recharging: |: done))([A-Z][\w.' -]{1,22}): /; // a person speaks; "New weapon: ..." is a note
function toast(text, color = '#fff', ms = 4000, thought = false) {
  const coins = /^\+(\d+) credits$/.exec(text); if (coins) { creditsShown(); return; } // the number itself says it
  const spoken = SPOKEN.test(text) || thought && ms >= 5000, now = performance.now(), n = { text: spoken ? text : calmText(text), color, ms, thought, spoken, at: now };
  if (NOTE.now && NOTE.now.text === n.text || NOTE.list.some(q => q.text === n.text)) return; // one key held down, one message
  if (!spoken) { NOTE.list.push(n); if (NOTE.list.length > 4) NOTE.list.shift(); }
  else { const q = NOTE.now; if (q && !q.spoken && now - q.born < 1400) NOTE.list.unshift(Object.assign(q, { at: now })); NOTE.list = NOTE.list.filter(q => !q.spoken); NOTE.list.unshift(n); noteOff(); }
  nextNote();
}
function noteOff() { clearTimeout(NOTE.t); NOTE.t = 0; NOTE.now = null; $('hud-messages').textContent = ''; }
function nextNote() {
  const now = performance.now(); if (now < NOTE.hush) { clearTimeout(NOTE.t); NOTE.t = setTimeout(() => { NOTE.t = 0; nextNote(); }, NOTE.hush - now + 30); return; }
  if (NOTE.now) { const q = NOTE.now, left = q.born + (q.spoken ? q.ms : Math.min(q.ms, 2600)) - now; clearTimeout(NOTE.t); NOTE.t = setTimeout(() => { noteOff(); nextNote(); }, Math.max(60, left)); return; } // somebody is waiting: a little shorter
  NOTE.list = NOTE.list.filter(q => q.spoken || now - q.at < NOTE.WAIT); const n = NOTE.list.shift(); if (!n) return;
  NOTE.now = n; n.born = now; const el = document.createElement('div'), who = SPOKEN.exec(n.text); el.className = n.thought ? 'toast thought' : 'toast'; el.style.animationDuration = n.ms + 'ms';
  if (who) { const b = document.createElement('b'); b.textContent = who[1]; b.style.color = speakerColor(n.color); el.append(b, n.text.slice(who[0].length)); } else el.textContent = n.text;
  placeToasts(); $('hud-messages').replaceChildren(el);
  NOTE.t = setTimeout(() => { noteOff(); nextNote(); }, NOTE.list.length && !n.spoken ? Math.min(n.ms, 2600) : n.ms);
}
// Names in quiet colours: the same hue, half as loud (chapter 3).
const SOFT = {};
function speakerColor(c) { if (!SOFT[c]) { if (c === '#5ff0ff') SOFT[c] = '#9fc4c8'; else { const q = new THREE.Color(c), h = q.getHSL({}); SOFT[c] = '#' + q.setHSL(h.h, Math.min(h.s, 0.42), clamp(h.l, 0.68, 0.8)).getHexString(); } } return SOFT[c]; }
function placeToasts() { // also while they are up: the bar moves when a friend or a lamp joins it
  const box = $('hud-messages'), left = $('hud-left').getBoundingClientRect(), lamps = $('hud-lamps'), top = lamps && !lamps.classList.contains('hidden') ? lamps.getBoundingClientRect().top - 8 : left.top - 20; if (left.height) box.style.bottom = Math.max(112, (window.innerHeight - top) / UIK) + 'px'; // always above the health bar, however many lines stand there
}
// Silence: for so many seconds nothing new appears, no note, no card, no task. What waits comes afterwards, in order.
function hushScreen(seconds) { NOTE.hush = performance.now() + seconds * 1000; document.body.classList.add('hushed'); clearTimeout(hushScreen.t); hushScreen.t = setTimeout(() => { document.body.classList.remove('hushed'); nextNote(); if (CARD.next) { const c = CARD.next; CARD.next = null; banner(...c); } }, seconds * 1000); }
const hushed = () => performance.now() < NOTE.hush;

// The name card: a place, a chapter, a name. Capitals as cut in stone, a thin line of brass, a few words under it.
const CARD = { next: null, until: 0 };
function cardInto(el, title, subtitle) {
  el.textContent = ''; const h = document.createElement('div'), s = document.createElement('div'); h.className = 'banner-title'; h.textContent = titleText(title); if (h.textContent.length > 24) h.classList.add('long'); s.className = 'banner-sub'; s.textContent = calmText(subtitle || ''); el.append(h, s);
}
function banner(title, subtitle = '') {
  if (hushed()) { CARD.next = [title, subtitle]; return; }
  clearTimeout(banner.t); if (!$('did').classList.contains('hidden')) { banner.t = setTimeout(() => { if (G.running) banner(title, subtitle); }, 250); return; } // one large word at a time: "Done" first
  const el = $('hud-banner'); cardInto(el, title, subtitle); CARD.until = performance.now() + 3500; $('hud-zone').classList.remove('on');
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); el.onanimationend = e => { if (e.target === el) el.classList.remove('show'); }; // restart the CSS animation
}
// The title of a world where no film and no cover says it: the toy box (js/rattle.js). It comes on the folded paper and stays for the first seconds behind it.
function sayWorld(w) { if ($('landing').classList.contains('on')) { setTimeout(() => sayWorld(w), 200); return; } const el = document.createElement('div'); el.id = 'world-say'; cardInto(el, worldTitle(w.id), w.name); if ($('world-say')) $('world-say').remove(); document.body.append(el); setTimeout(() => el.remove(), 5600); }
// Where you are: said for four seconds when you come in, then gone. How much is left to find stands on the map and on the pause page.
function placeName(name, sub = '') {
  if (hushed() || performance.now() < CARD.until) return; const el = $('hud-zone'); setText($('hud-zone-name'), titleText(name)); setText($('hud-zone-status'), calmText(sub)); el.classList.add('on'); clearTimeout(placeName.t); placeName.t = setTimeout(() => el.classList.remove('on'), 4000);
}

// ---------- The one prompt, and "now" ----------
// Every key the game asks for is shown in the same place and the same way: the key in a thin cap, a few words beside it.
const CUE = { key: '', text: '', until: 0, pulse: 0 };
function keyCue(key, text = '', seconds = 3) { CUE.key = key; CUE.text = text; CUE.until = performance.now() + seconds * 1000; CUE.pulse = 0; }
// The moment to strike, without a word in the air: it flashes white twice, a bell sounds, and the key shows once.
const GLINTS = [];
function cueNow(e, key = '', text = '', seconds = 1.8) {
  const at = e && e.r !== undefined ? null : { x: e.x, y: e.y, h: e.h ?? 1.4 }; GLINTS.push({ e: at ? null : e, at, t: 0, n: 0 }); if (AUDIO.ctx && NATURE.out) for (const [m, v] of [[1, 0.13], [2.01, 0.06], [2.98, 0.04], [4.21, 0.02]]) voice('sine', 440 * m, 439 * m, 2.2 / m, v, 0, 0, 0.003); else sfx('parry', 0.5);
  if (key) { keyCue(key.length === 1 ? K(key) : key, text, seconds); CUE.pulse = 1; }
}
function stepGlints(dt) { // called from updateHud
  for (let i = GLINTS.length - 1; i >= 0; i--) {
    const g = GLINTS[i], x = g.e ? g.e.x : g.at.x, y = g.e ? g.e.y : g.at.y, h = g.e ? (g.e.type.fly || 0) + bodyHeight(g.e) * 0.62 : g.at.h; g.t += dt;
    if (g.t > g.n * 0.26) { g.n++; if (g.n > 2 || g.e && g.e.dead) { GLINTS.splice(i, 1); continue; } R.flashes.push({ x, y, life: 0.16, color: '#fff6e4', h, size: g.e && g.e.type.boss ? 5 : 3, big: true }); flashLight(x, y, '#fff2dc', 6); if (g.e) g.e.hurtT = Math.max(g.e.hurtT || 0, 0.1); }
  }
}
// A sound that matters, for whoever cannot hear it.
function soundLine(text) { const el = $('sound-line'); el.textContent = calmText(text); el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(soundLine.t); soundLine.t = setTimeout(() => el.classList.add('hidden'), 2400); }
// Prompts are written as "Press E to do this" or "Hold E to do this" all over the game; here they become one picture.
function promptHtml(text) {
  const m = /^(Press|Hold) (\S{1,5}) (?:to )?(.+)$/.exec(text); if (!m) return esc(calmText(text)); const what = titleText(m[3]);
  return `<kbd>${esc(m[2])}</kbd>${m[1] === 'Hold' ? '<i>hold</i>' : ''}${esc(what[0].toUpperCase() + what.slice(1))}`;
}

function hurtFlash() {
  const el = $('hurt-flash');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// ---------- Modal (death, victory) ----------

function showModal(title, text, buttonLabel, onClose) {
  $('modal-easier').classList.add('hidden');
  G.modal = true;
  G.paused = true;
  $('modal-title').textContent = title;
  $('modal-text').textContent = text;
  const btn = $('modal-btn');
  btn.textContent = buttonLabel;
  btn.onclick = () => {
    hideScreen('modal-screen');
    G.modal = false;
    G.paused = false;
    if (onClose) onClose();
  };
  showScreen('modal-screen');
}

// ---------- Dialogue ----------

function playDialogue(lines, onDone) {
  if (G.prog && G.prog.space) nameSera();
  G.dialogue = { lines, i: -1, onDone, shown: 0, full: '', t0: 0 };
  showScreen('dialogue'); $('lesson').classList.add('hidden');
  nextDialogueLine();
}

function nextDialogueLine() {
  const d = G.dialogue;
  d.i++;
  if (d.i >= d.lines.length) {
    hideScreen('dialogue');
    G.dialogue = null;
    G.dialogueGrace = 0.35;
    if (d.onDone) d.onDone();
    return;
  }
  const [who, text] = d.lines[d.i];
  const ch = CHARACTERS[who] || who === 'hero' && { name: G.prog.avatar.name, title: 'thinking', color: '#e8e4dc', icon: '…' } || { name: who, title: '', color: '#fff', icon: '?' };
  d.full = fillName(text);
  d.shown = 0;
  d.t0 = performance.now();
  const portrait = $('dlg-portrait');
  const face = faceOf(who);
  portrait.textContent = face ? '' : ch.icon;
  portrait.style.backgroundImage = face ? `url(${face}), linear-gradient(160deg, ${ch.color}22, #0a0b0e 75%)` : '';
  portrait.classList.toggle('face', !!face);
  portrait.style.borderColor = speakerColor(ch.color);
  portrait.classList.toggle('transmission', who === 'voss' || who === 'aria');
  $('dlg-name').textContent = ch.name;
  $('dlg-name').style.color = who === 'hero' ? 'var(--bone)' : speakerColor(ch.color);
  $('dlg-title').textContent = ch.title;
  dialogueText(d.full, 0);
  Voice.line(d.lines, d.i);
}

// The whole sentence has its place from the first letter on (what is not said yet cannot be seen), so the window is as high as its text and never grows while you read.
function dialogueText(full, n) {
  const box = $('dlg-text'); if (box.children.length !== 2) { box.textContent = ''; box.append(document.createElement('span'), document.createElement('span')); box.lastChild.className = 'unsaid'; }
  box.firstChild.textContent = full.slice(0, n); box.lastChild.textContent = full.slice(n);
}

function advanceDialogue() {
  const d = G.dialogue;
  if (!d) return;
  if (d.shown < d.full.length) { d.shown = d.full.length; dialogueText(d.full, d.shown); return; }
  if (d.i + 1 >= d.lines.length) sfx('ui', 0.5);
  nextDialogueLine();
}

// Typewriter effect, run every frame.
function updateDialogue() {
  const d = G.dialogue;
  if (!d || d.shown >= d.full.length) return;
  const n = Math.min(d.full.length, Math.floor((performance.now() - d.t0) / 22));
  if (n > d.shown) {
    d.shown = n;
    dialogueText(d.full, n);
  }
}

// ---------- HUD ----------

// What is only shown for a while: credits when they change, the weapon bar on a change, everything on R.
const HUDV = { gold: null, goldShown: 0, goldT: 0, wakeT: 0, barT: 0, kits: '', prompt: '', zone: null };
function creditsShown(seconds = 3) { HUDV.goldT = Math.max(HUDV.goldT, performance.now() + seconds * 1000); }
function weaponsShown(seconds = 2) { HUDV.barT = Math.max(HUDV.barT, performance.now() + seconds * 1000); }
function wakeHud(seconds = 8) { HUDV.wakeT = performance.now() + seconds * 1000; G.askedAt = G.time; ARROW.k = 1; ARROW.t = 0; const z = G.currentZone; if (z) { CARD.until = 0; placeName(z.name, zoneSay(z)); clearTimeout(placeName.t); placeName.t = setTimeout(() => $('hud-zone').classList.remove('on'), seconds * 1000); } }
const hudAwake = () => performance.now() < HUDV.wakeT;
// The few words under the name of a place: how hard it bites, and what is left to find.
function zoneSay(z) {
  if (z.outpost) return 'safe ground'; const n = placesLeft(z), hard = z.tier && !peacefulWorld() ? WILD[z.tier] : ''; if (peacefulWorld() && !chapterHas('v_queen')) return hard;
  return [hard, n ? `${n} place${n === 1 ? '' : 's'} still to find` : 'nothing left to find'].filter(Boolean).join(' · ');
}
// The right half of the pause page: one thing at a time. It opens with what to do now.
function pauseShow(pane) { for (const q of document.querySelectorAll('#pause-screen [data-pane]')) q.classList.toggle('on', q.dataset.pane === pane); const p = $('pause-screen').querySelector('.panel'); p.scrollTop = 0; panelMore(p); }
// The pause page keeps what left the screen: health in numbers, credits, keys, medkits, the hour, and what is left to find here.
function pauseFacts() {
  const p = G.player, prog = G.prog, z = G.currentZone, rows = [['Health', `${Math.ceil(Math.max(0, p.hp))} of ${maxHp()}`], ['Medkits', `${prog.potions} of ${ECONOMY.maxPotions}`], ['Credits', `${prog.gold}`], ['Star Keys', `${prog.story.keys} of 5`]];
  rows.push(['World', worldTitle(G.planet.id)]); if (z) rows.push(['Place', titleText(z.name) + (z.tier && !peacefulWorld() ? `, ${WILD[z.tier]}` : '')]); if (z && !z.outpost && z.places.length) rows.push(['Found here', `${zoneFound(z)} of ${z.places.length} places`]); rows.push(['Hour', clockLabel()]);
  $('pause-facts').innerHTML = rows.map(([k, v]) => `<span><i>${k}</i>${esc(v)}</span>`).join('');
}

function updateHud() {
  updatePauseButton(); if ($('hud-messages').firstChild) placeToasts();
  const p = G.player;
  const prog = G.prog, awake = hudAwake(), clock = performance.now();
  const max = maxHp();
  updateDialogue(); stepGlints(R.dt || 0.016); document.body.classList.toggle('awake', awake);
  $('hud-hp-fill').style.width = `${Math.max(0, p.hp / max) * 100}%`;
  setText($('hud-hp-text'), `${Math.ceil(Math.max(0, p.hp))}`);
  $('hud-left').classList.toggle('low', p.hp < max * 0.3);
  $('hud-hp-lag').style.width = `${Math.max(0, p.hp / max) * 100}%`;
  setText($('hud-name'), prog.avatar.name);
  // Credits: they count to the new sum before your eyes, and leave.
  if (HUDV.gold === null || HUDV.of !== prog) { HUDV.of = prog; HUDV.gold = HUDV.goldShown = prog.gold; HUDV.goldT = 0; }
  if (prog.gold !== HUDV.gold) { HUDV.gold = prog.gold; creditsShown(); }
  if (HUDV.goldShown !== prog.gold) { const d = prog.gold - HUDV.goldShown, step = Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * Math.min(1, (R.dt || 0.016) * 5))); HUDV.goldShown = Math.abs(step) >= Math.abs(d) ? prog.gold : HUDV.goldShown + step; creditsShown(2.2); }
  setText($('hud-gold'), `${HUDV.goldShown}`); $('hud-purse').classList.toggle('on', awake || clock < HUDV.goldT);
  setText($('hud-kills'), `${prog.kills}`);
  const call = prog.potions > 0 && p.hp < max * 0.45, kits = `${prog.potions}|${call}|${K('h')}`; // medkits as small marks under the bar; the key only when it is wanted
  if (HUDV.kits !== kits) { HUDV.kits = kits; $('hud-potions').innerHTML = Array.from({ length: ECONOMY.maxPotions }, (_, i) => `<i class="${i < prog.potions ? 'on' : ''}"></i>`).join(''); setText($('hud-kit-key'), K('h')); $('hud-kits').classList.toggle('call', call); $('hud-kits').classList.toggle('none', !prog.potions); }
  setText($('hud-keys'), `${prog.story.keys} of 5`);

  const gd = prog.gadget ? GADGETS[prog.gadget] : null;
  if (gd) {
    const cd = Math.max(0, G.gadgetCd[prog.gadget] || 0);
    setText($('hud-gadget'), `${K('f')} · ${gd.name}${cd > 0 ? ` · ${Math.ceil(cd)}s` : ''}`);
    $('hud-gadget').classList.remove('hidden');
    $('hud-gadget').classList.toggle('ready', cd <= 0);
  } else {
    $('hud-gadget').classList.add('hidden');
  }

  const income = landIncome();
  setText($('hud-income'), '');

  { const bare = unarmed() && !G.grabbed; $('hotbar').classList.toggle('hidden', bare); $('hotbar').classList.toggle('borrowed', unarmed()); if (bare) $('hud-gadget').classList.add('hidden'); } hudFriends(); hudLamps();
  renderHotbar(); $('hotbar').classList.toggle('open', awake || clock < HUDV.barT || !!G.grabbed);
  renderStatus();

  const z = G.currentZone || G.player && zoneAt(G.player.x, G.player.y); // somebody may speak before the first step on a new world
  if (z) { setText($('hud-planet'), G.planet.name); document.body.classList.toggle('giant', (LOOK.room || 0) > 0.3); document.body.classList.toggle('peaceful', peacefulWorld()); }

  // Quest tracker
  const step = goalStep(), own = step.type === 'own' && OWN_STEPS[step.id];
  setText($('hud-chapter'), chapterTitle(STEP_AT[step.id] ?? prog.story.step));
  const led = guided() && !G.prologue; $('hud-quest').classList.toggle('led', led); (led ? setWords : setText)($('hud-objective'), G.prologue ? 'Beat the robots' : `${titleText(goalText(step))}${stepProgressText(step)}`);
  setText($('hud-ticks'), G.prologue ? '' : (guided() ? leadDone(step).slice(-2) /* the last two: one short line */ : own && own.ticks ? own.ticks() : []).map(q => `\u2713 ${q}`).join('   ')); // what of it is done
  const sides = SIDE_QUESTS.filter(q => prog.story.side[q.id] && prog.story.side[q.id].state === 'active')
    .map(q => `• ${q.title} (${prog.story.side[q.id].count}/${q.count})${prog.story.side[q.id].count >= q.count ? ' · done' : ''}`);
  setText($('hud-side'), sides.join('\n'));
  document.body.classList.toggle('guided', guided()); $('hud-quest').classList.toggle('offer', !!LED.offer); $('hud-quest').classList.toggle('slim', glassUp()); $('hud-quest').classList.toggle('hinted', guided() || !!LED.offer || !!(own && own.stays && own.stays()) || GUIDE.idle > 20 || GUIDE.shown > 0 || !!G.prologue); // the how-to returns when it gets long, and on R
  setText($('hud-where'), G.prologue ? 'Click, or press SPACE, to strike' : guided() && leadNow(step) ? leadPlace(step) : calmText((w => (/press \S+\.$/.test(w) ? w : `${w} ${stepHint(step) || ''}`.trim()))(goalWhere(stepHint(step) || ''))).replace(/(press|at) (\S{1,5}\.?)$/i, '$1\u00a0$2').replace(/([Pp]ress) ([A-Z0-9])\b/g, '$1\u00a0$2'));
  { const q = $('hud-journal'), offer = !G.prologue && step.type !== 'done' && LED.offer; if (!offer) setText(q, G.prologue || step.type === 'done' || guided() ? '' : `${K('r')} · tell me again`); else if (q._text !== 'k' + LED.offer + K('y')) { q.innerHTML = leadOfferHtml(); q._text = 'k' + LED.offer + K('y'); } }

  // Boss / warlord health bar
  const boss = G.enemies.find(e => e.storyBoss) || (G.raid && G.raid.warlord && G.enemies.includes(G.raid.warlord) ? G.raid.warlord : null);
  const bossBox = $('hud-boss');
  if (boss && boss.spawnT <= 0 && dist(boss.x, boss.y, p.x, p.y) < 900) {
    bossBox.classList.remove('hidden'); bossBox.classList.toggle('named', !!boss.noBar);
    $('hud-zone').classList.add('away');
    setText($('hud-boss-name'), `${titleText(boss.label || boss.type.name)}${boss.cracks ? '  ' + '◆'.repeat(boss.cracks) : ''}`);
    $('hud-boss-fill').style.width = `${Math.max(0, boss.hp / boss.maxHp) * 100}%`;
  } else {
    bossBox.classList.add('hidden');
    $('hud-zone').classList.remove('away');
  }

  const raidBox = $('hud-raid');
  if (G.raid) {
    setText(raidBox, `${G.raid.name} is raiding ${G.raid.zone.name} · ${Math.ceil(G.raid.timeLeft)} s left`);
    raidBox.classList.remove('hidden');
  } else {
    raidBox.classList.add('hidden');
  }
  const thiefText = prog.thieves.map(t => `${WEAPONS[t.weapon].name} → ${ZONE_BY_ID[t.zone].name} (${PLANET_BY_ID[ZONE_BY_ID[t.zone].planet].name})`).join('\n');
  setText($('hud-thieves'), thiefText ? `Stolen weapons:\n${thiefText}` : '');

  const prompt = $('hud-prompt');
  let text = '';
  if (!G.paused && !G.dialogue && !G.prologue && !G.cine && !G.enemies.some(e => e.storyBoss && !e.dead)) {
    if (G.nearNpc) text = `Press ${K('e')} to talk to ${CHARACTERS[G.nearNpc.id].name}`;
    else if (G.nearPoint) text = G.charge && G.charge.i === G.nearPoint.i ? `Activating the ${G.nearPoint.what}... stay close!` : `Press ${K('e')} to activate the ${G.nearPoint.what}`;
    else if (G.nearPlace) text = G.nearPlace.kind === 'odd' ? `${G.nearPlace.hold ? 'Hold' : 'Press'} ${K('e')} to ${G.nearPlace.text}` : G.nearPlace.kind === 'echo' ? `Press ${K('e')} to call back ${G.nearPlace.name}, at full strength` : G.nearPlace.kind === 'rest' ? `Press ${K('e')} to rest here` : `Press ${K('e')} to open the cache`;
    else if (G.nearGarage) text = `Press ${K('e')} to drive the hover-kart`;
    else if (G.nearShip && !G.kart) text = storyFlag('ship') ? `Press ${K('e')} to board the Lumen (star map)` : `Press ${K('e')} to inspect the old starship`;
    else if (G.nearShop && !G.kart) text = `Press ${K('e')} to open ${G.nearShop.shop.name}`; // at the wheel this key only lets you out
    else if (G.nearLockedShop && !(onNocturne() && nightOpen())) {
      const lz = G.nearLockedShop;
      const sells = lz.shop.weapons.map(id => WEAPONS[id].name).join(', ');
      text = `${lz.shop.name}: locked until you find ${placesLeft(lz)} more place${placesLeft(lz) === 1 ? '' : 's'} in ${lz.name} · sells ${sells}`;
    }
  }
  const cue = clock < CUE.until && !G.paused && !G.dialogue && !G.cine, html = cue ? `<kbd>${esc(CUE.key.toUpperCase())}</kbd>${esc(titleText(CUE.text))}` : text ? promptHtml(text) : ''; // "now" goes before everything else
  if (HUDV.prompt !== html) { HUDV.prompt = html; if (html) prompt.innerHTML = html; prompt.classList.toggle('hidden', !html); }
  prompt.classList.toggle('pulse', cue && !!CUE.pulse);

  drawMinimap();
}

// Weapon silhouettes, drawn for the hotbar (24 x 24).
const weaponSvg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const CLASS_ICONS = {
  spear: weaponSvg('<path d="M21.5 2.5l-7 3.2 3.8 3.8zM14.6 8L3 19.6 4.4 21 16 9.4z"/>'),
  blade: weaponSvg('<path d="M21 3l-1.2 5L10 17.8 6.2 14 16 4.200zM5.200 13.600l5.200 5.200-1.300 1.300-1.900-1.900-2.600 2.600-1.400-1.400 2.600-2.600-1.900-1.900z"/>'),
  daggers: weaponSvg('<path d="M21 3l-1 4-6 6-3-3 6-6zM10 11.500l2.500 2.500-1.200 1.200-.8-.8-2.300 2.300-1-1 2.300-2.300-.8-.8zM3 3l1 4 3 3 2.500-2.500L7 4zM13.500 16.500l1.200-1.200.8.8 1-1 .9.9-1 1 2.800 2.800-1.200 1.200-2.800-2.800-.9.9z"/>'),
  axe: weaponSvg('<path d="M13 5l1.500-1.500L20 9l-1.500 1.500zM12 6l6 6c-2.500 2.500-5.500 3-8.500 2C10.500 11 9.500 9 12 6zM13.200 9.600L4.500 18.300 5.800 19.600 14.500 10.900z"/>'),
  hammer: weaponSvg('<path d="M11.500 3L21 12.500 17.500 16 8 6.500zM11.500 11.200L3 19.700 4.600 21.300 13.100 12.800z"/>'),
  gun: weaponSvg('<path d="M2 8h15l1-1.500h1V8h3v3.500h-7l-1.500 2H9.500L8 19H4l1.500-6H2z"/>'),
};
const CLASS_COLORS = { spear: '#5ff0ff', blade: '#9fe0ff', daggers: '#ff8ad8', axe: '#ffb060', hammer: '#b08aff', gun: '#7dff4a' };

// Control hints use the letters printed on the player's own keyboard.
function refreshHelp() {
  if ($('dlg-hint')) $('dlg-hint').innerHTML = `<kbd>Space</kbd> or <kbd>${K('e')}</kbd>`;
  const wheel = document.querySelector('#flight-teach kbd'); if (wheel) wheel.textContent = ['w', 'a', 's', 'd'].map(K).join(' '); // the keys as they are printed on this keyboard
  if ($('pause-steer')) $('pause-steer').textContent = `Steering: ${K('a')}/${K('d')} ${STEER === 'turn' ? 'turn' : 'sidestep'}`;
  const el = $('pause-keys');
  if (!el) return;
  const move = ['w', 'a', 's', 'd'].map(K).join('');
  const rows = [[move, 'move'], ['Mouse', 'look, aim'], ['Click / Space', 'strike'], [K('x'), 'whistle: your friends attack'], ['Right button', 'look closer'], ['Shift', 'roll'], [K('v'), 'sneak'], [K('n'), 'map'], [K('e'), 'talk, use'], [`1-9 / ${K('q')}`, 'weapon'], [K('tab'), 'arsenal'],
    [K('r'), 'what now?'], [K('j'), 'journal'], [K('f'), 'gadget'], [K('g'), 'grab weapon'], [K('h'), 'medkit'], [K('c'), 'camera view'], ['M', 'mute']];
  const where = G.prog && G.running ? tiedLine() : ''; el.innerHTML = rows.map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('') + (where ? `<span class="where">${where}</span>` : '');
}

// Timed effects and breath under water, shown under the stats.
function renderStatus() {
  const p = G.player;
  const rows = [];
  rows.push(...bonusRows());
  const html = rows.map(([c, t]) => `<div class="bonus-row" style="--c:${c}">${t}</div>`).join('');
  const el = $('hud-bonus');
  if (el._html !== html) { el.innerHTML = html; el._html = html; }
  $('water-tint').style.opacity = DV.sub ? 0.35 : 0;
}

function renderHotbar() {
  const bar = $('hotbar');
  const list = hotbar();
  const g = G.grabbed;
  const sig = list.join(',') + '|' + G.prog.equipped + '|' + (g ? g.w.id + Math.ceil(g.uses) : '');
  if (bar._sig === sig) return;
  if (bar._sig !== undefined) weaponsShown(2.2); bar._sig = sig; bar.classList.toggle('single', list.length < 2 && !g); bar.classList.add('hud-new'); setTimeout(() => bar.classList.remove('hud-new'), 80);
  bar.innerHTML = '';
  list.forEach((id, i) => {
    const w = WEAPONS[id];
    const slot = document.createElement('div');
    slot.className = 'slot' + (id === G.prog.equipped && !g ? ' active' : '');
    slot.style.setProperty('--c', CLASS_COLORS[w.cls]);
    slot.innerHTML = `<span class="slot-key">${i + 1}</span><span class="slot-icon">${CLASS_ICONS[w.cls]}</span><span class="slot-name">${w.name}</span>`;
    bar.appendChild(slot);
  });
  if (g) {
    const slot = document.createElement('div');
    slot.className = 'slot active grabbed';
    slot.innerHTML = `<span class="slot-key"></span><span class="slot-icon">${CLASS_ICONS[g.w.cls]}</span><span class="slot-name">${g.w.name}</span><span class="slot-uses">${Math.ceil(g.uses)} hits · ${K('g')} throw</span>`;
    bar.appendChild(slot);
  }
  const more = document.createElement('div');
  more.className = 'slot more';
  more.innerHTML = `<span class="slot-key">${K('tab')}</span><span class="slot-icon">${weaponSvg('<path d="M7 7V5a5 5 0 0110 0v2h2v14H5V7zm2 0h6V5a3 3 0 00-6 0zM8 12v3h8v-3z"/>')}</span><span class="slot-name">Arsenal</span>`;
  bar.appendChild(more);
}

// ---------- Arsenal ----------

let ARSENAL_TAB = 'mine';

function openArsenal(tab = ARSENAL_TAB) {
  G.arsenal = true;
  G.paused = true;
  ARSENAL_TAB = tab;
  renderArsenal();
  showScreen('arsenal-screen');
}

function closeArsenal() {
  G.arsenal = false;
  G.paused = false;
  hideScreen('arsenal-screen');
}

// ---------- Journal (J): the story so far, what to do now and how ----------
let JOURNAL_CH = null; // index of the chapter shown, or 'side'

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function openJournal(welcome = false) {
  if (G.dialogue || G.modal || G.starMap || G.shopZone || G.warping) return;
  if (G.arsenal) closeArsenal();
  hideScreen('pause-screen');
  G.journal = true;
  G.paused = true;
  JOURNAL_CH = storyChapters().findIndex(c => G.prog.story.step >= c.first && G.prog.story.step <= c.last);
  renderJournal(welcome);
  showScreen('journal-screen');
  sfx('ui');
}

function closeJournal() {
  G.journal = false;
  G.paused = false;
  hideScreen('journal-screen');
}

function dialogueHtml(lines) {
  return lines.map(([who, text]) => {
    const ch = CHARACTERS[who] || { name: who, color: '#fff', icon: '?' };
    return `<div class="j-line"><span class="j-who" style="color:${speakerColor(ch.color)}">${esc(ch.name)}</span> ${esc(fillName(text))}</div>`;
  }).join('');
}

const spaceSource = id => { const f = SPACE_STORY.find(e => e.reward === id); return f ? `Won in space, in the flight "${f.title}".` : 'Won in space.'; };
function renderJournal(welcome = false) {
  const st = G.prog.story;
  const chapters = storyChapters();
  $('journal-keys').innerHTML = `Star Keys: ${'<span class="j-key on">◆</span>'.repeat(st.keys)}${'<span class="j-key">◇</span>'.repeat(5 - st.keys)}`;

  let tabs = '';
  chapters.forEach((c, i) => {
    const started = st.step >= c.first;
    const done = st.step > c.last;
    const [num, name] = c.title.split(' · ');
    tabs += `<button class="j-ch${JOURNAL_CH === i ? ' active' : ''}${started ? '' : ' locked'}" data-ch="${i}" ${started ? '' : 'disabled'}>
      <span class="j-num">${num}${done ? ' · done' : started ? ' · now' : ''}</span><span class="j-name">${started ? titleText(name) : 'not yet'}</span></button>`;
  });
  tabs += `<button class="j-ch${JOURNAL_CH === 'side' ? ' active' : ''}" data-ch="side"><span class="j-num">Beside the way</span><span class="j-name">People who need help</span></button>`;
  $('journal-chapters').innerHTML = tabs;

  let html = welcome ? `<div class="j-welcome">Welcome back, ${esc(G.prog.avatar.name)}. This is the story so far.</div>` : '';
  if (JOURNAL_CH === 'side') {
    for (const q of SIDE_QUESTS) {
      const qs = st.side[q.id];
      const npc = NPC_BY_ID[q.npc];
      const where = `${CHARACTERS[q.npc].name}, ${ZONE_BY_ID[npc.zone].name} on ${PLANET_BY_ID[q.planet].name}`;
      const state = !qs ? (npcVisible(npc) && G.prog.unlocked.includes(q.planet) ? `Not started: talk to ${where}.` : 'Not yet')
        : qs.state === 'done' ? 'Done' : qs.count >= q.count ? `Finished. Go back to ${where}.` : `${qs.count} / ${q.count} · given by ${where}`;
      html += `<div class="j-step${qs && qs.state === 'done' ? ' done' : qs ? ' now' : ''}"><div class="j-title">${esc(q.title)}</div><div class="j-how">${esc(state)}</div></div>`;
    }
    const pages = lettersJournal(); if (pages) html += `<h3>Six apple trees</h3>${pages}`;
    html += oddJournal();
  } else {
    const c = chapters[JOURNAL_CH];
    html += `<h3>${esc(c.title)}</h3><p class="j-synopsis">${esc(JOURNAL_CH === 0 && st.step > STEP_AT.h_hum ? SHIP_STORY[1] : (CHAPTER_STORIES[JOURNAL_CH] || ['', ''])[1])}</p>`;
    if (JOURNAL_CH === 0) html += `<details class="j-talk"><summary>Prologue</summary>${STORY_INTRO.map(t => `<div class="j-line">${esc(t)}</div>`).join('')}</details>`;
    for (let i = c.first; i <= Math.min(c.last, st.step); i++) {
      const step = MAIN_QUEST[i];
      const now = i === st.step;
      const lines = (step.start || []).concat(now ? [] : step.done || []);
      html += `<div class="j-step ${now ? 'now' : 'done'}">
        <div class="j-title">${esc(titleText(step.text))}${now ? esc(stepProgressText(step)) : ''}</div>`;
      if (now) {
        const where = stepWhere(step);
        if (where) html += `<div class="j-where">${esc(where)}</div>`;
        html += `<div class="j-how">${esc(calmText(stepHowTo(step)))}</div>`;
        const planet = stepPlanet(step);
        if (planet && planet !== G.planet.id && step.type !== 'travel') html += `<div class="j-how warn">You are on ${esc(G.planet.name)}. First fly to ${esc(PLANET_BY_ID[planet].name)}: go to your ship and press ${K('e')}.</div>`;
      }
      if (lines.length) html += `<details class="j-talk"${now ? ' open' : ''}><summary>Conversation</summary>${dialogueHtml(lines)}</details>`;
      html += '</div>';
    }
    if (JOURNAL_CH === Math.min(chapters.length - 1, Math.max(0, chapters.findIndex(q => st.step <= q.last)))) { const sp = spaceJournal(); if (sp) html += `<h3>The space chapter</h3><ul class="j-space">${sp}</ul>`; }
    const left = c.last - Math.max(st.step, c.first - 1);
    if (left > 0 && st.step <= c.last) html += `<div class="j-step locked">${left} more to come in this chapter</div>`;
  }
  $('journal-content').innerHTML = html;
}

// Replay the most recent conversation: the current step's intro, or the end of the previous step.
function replayLastConversation() {
  const st = G.prog.story;
  let lines = null;
  for (let i = st.step; i >= 0 && !lines; i--) {
    const step = MAIN_QUEST[i];
    if (i < st.step && step.done) lines = step.done;
    else if (step.start) lines = step.start;
  }
  if (!lines) lines = STORY_INTRO.map(t => ['aria', t]);
  closeJournal();
  playDialogue(lines);
}

// Every way to get a weapon or gadget: terminals, story rewards and side quests.
function itemSources(id, gadget) {
  const out = [];
  for (const z of ZONES) {
    const list = gadget ? z.shop.gadgets || [] : z.shop.weapons;
    if (list.includes(id)) out.push({ zone: z });
  }
  for (const st of MAIN_QUEST) if (st.reward && (gadget ? st.reward.gadget : st.reward.weapon) === id) out.push({ text: `From the story: ${titleText(st.text)}` });
  for (const q of SIDE_QUESTS) if (!gadget && q.reward.weapon === id) out.push({ text: `For a favour: ${q.title} (${CHARACTERS[q.npc].name}, ${PLANET_BY_ID[q.planet].name})` });
  return out;
}

function sourceHtml(src) {
  if (src.text) return `<div class="src">${src.text}</div>`;
  const z = src.zone, pl = PLANET_BY_ID[z.planet];
  const known = G.prog.unlocked.includes(pl.id);
  if (!known) return `<div class="src locked">A shop on a world you have not seen yet. The story leads there.</div>`;
  const open = G.prog.owned[z.id];
  const status = open ? '<span class="ok">open</span>' : `<span class="lock">locked: explore ${z.name} first (${zoneFound(z)}/${z.places.length} places found)</span>`;
  const here = G.waypoint && G.waypoint.zone === z.id;
  return `<div class="src"><b>${z.shop.name}</b> in ${z.name} · ${pl.name} · ${status}
    <button class="btn tiny${here ? ' primary' : ''}" data-action="way:${z.id}">${here ? 'Guiding' : 'Show me'}</button></div>`;
}

function renderArsenal() {
  const prog = G.prog;
  document.querySelectorAll('#arsenal-screen .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === ARSENAL_TAB));
  let html = '';
  if (ARSENAL_TAB === 'mine') {
    $('arsenal-hint').textContent = `The weapons you carry are on the keys 1 to 9, ${K('q')} takes the next one. You can carry ${HOTBAR_SIZE}.`;
    for (const id of prog.weapons) {
      const w = WEAPONS[id];
      const onBar = prog.hotbar.includes(id);
      const equipped = id === prog.equipped && !G.grabbed;
      html += `<div class="shop-card">
        <div class="shop-card-info"><div class="shop-card-title">${CLASS_ICONS[w.cls]} ${w.name}${onBar ? ` <span class="slotnum">${prog.hotbar.indexOf(id) + 1}</span>` : ''}</div>
        <div class="shop-card-desc">${w.desc}</div><div class="shop-card-stats">${weaponStats(w)}</div></div>
        <button class="btn small${onBar ? ' primary' : ''}" data-action="bar:${id}">${onBar ? 'Carried' : 'Carry it'}</button>
        <button class="btn small" data-action="eq:${id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipped' : 'Equip'}</button>
      </div>`;
    }
  } else if (ARSENAL_TAB === 'catalog') {
    $('arsenal-hint').textContent = 'Weapons you do not have yet, and where they are. "Show me" puts a mark on the way.';
    const missing = Object.values(WEAPONS).filter(w => !prog.weapons.includes(w.id)).sort((a, b) => a.tier - b.tier || a.price - b.price);
    if (!missing.length) html = '<p>You own every weapon there is.</p>';
    for (const w of missing) {
      const stolen = prog.thieves.find(t => t.weapon === w.id);
      html += `<div class="shop-card catalog">
        <div class="shop-card-info"><div class="shop-card-title">${CLASS_ICONS[w.cls]} ${w.name}${w.space ? '' : ` <span class="price">${w.price} credits</span>`}</div>
        <div class="shop-card-desc">${w.desc}</div><div class="shop-card-stats">${weaponStats(w)}</div>
        ${stolen ? `<div class="src lock">Stolen! The infiltrator hides in ${ZONE_BY_ID[stolen.zone].name}.</div>` : ''}
        ${w.space ? `<div class="src">${esc(w.from || spaceSource(w.id))}</div>` : `${itemSources(w.id, false).map(sourceHtml).join('')}
        <div class="src dim">Sometimes an enemy in a place that is ${WILD[Math.min(6, w.tier)]} carries one.</div>`}</div></div>`;
    }
  } else {
    $('arsenal-hint').textContent = `Use the equipped gadget with ${K('f')}, switch with ${K('t')}.`;
    for (const gd of Object.values(GADGETS)) {
      const owned = prog.gadgets.includes(gd.id);
      html += `<div class="shop-card catalog">
        <div class="shop-card-info"><div class="shop-card-title">${gd.name}${owned ? '' : ` <span class="price">${gd.price} credits</span>`}</div>
        <div class="shop-card-desc">${gd.desc} · recharge ${gd.cooldown}s</div>
        ${owned ? '' : itemSources(gd.id, true).map(sourceHtml).join('')}</div>
        ${owned ? `<button class="btn small" data-action="gq:${gd.id}" ${prog.gadget === gd.id ? 'disabled' : ''}>${prog.gadget === gd.id ? 'Equipped' : 'Equip'}</button>` : ''}
      </div>`;
    }
  }
  $('arsenal-items').innerHTML = html;
}

function handleArsenalAction(action) {
  const [kind, id] = action.split(':');
  if (kind === 'bar') toggleHotbar(id);
  else if (kind === 'eq') equipWeapon(id);
  else if (kind === 'gq') { G.prog.gadget = id; sfx('ui'); }
  else if (kind === 'way') {
    G.waypoint = G.waypoint && G.waypoint.zone === id ? null : { zone: id };
    if (G.waypoint) { toast(`The mark leads to ${ZONE_BY_ID[id].shop.name}`); sfx('quest'); }
  }
  renderArsenal();
}

// ---------- Star map ----------

const STARMAP = { sel: 0, stars: null };

function planetMapPos(i) {
  const n = PLANETS.length;
  const x = 90 + (i / (n - 1)) * 720;
  const y = 230 + Math.sin(i * 1.3 + 0.5) * 110;
  return { x, y };
}

// The toy box is no world, but it has a place on the map once you have been there, or are long past it: a glass marble on the way to Nocturne.
const TOY_DOT = { id: 'rattle', name: 'Rattle', color: '#6fc9a4', marble: true, desc: 'A toy box between two ages. Three races, one Cup, and a knight who runs down.' };
const onMap = pl => pl.marble || G.prog.unlocked.includes(pl.id);
function mapStops() { if (!RATTLE || !(rattleProg().stage >= 6 || G.prog.story.step >= stepIndex('n_ves'))) return PLANETS; const i = PLANETS.findIndex(p => p.id === 'nocturne'); return [...PLANETS.slice(0, i), TOY_DOT, ...PLANETS.slice(i)]; }
function stopPos(pl) { if (!pl.marble) return planetMapPos(PLANETS.indexOf(pl)); const i = PLANETS.findIndex(p => p.id === 'nocturne'), a = planetMapPos(i - 1), b = planetMapPos(i); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 62 }; }
// The world the story wants you on, if you are not there and may fly to it.
function storyWorld() { const id = stepPlanet(currentStep()); return id && id !== G.planet.id && G.prog.unlocked.includes(id) ? id : null; }
function openStarMap() {
  G.starMap = true;
  G.paused = true;
  STARMAP.sel = mapStops().findIndex(p => p.id === (storyWorld() || G.planet.id)); // where the story goes next is chosen already
  showScreen('starmap-screen');
  renderStarMap();
  if (mapStops() !== PLANETS && !rattleProg().dot) { rattleProg().dot = 1; if (rattleProg().stage < 6) remark(['aria', 'There is a new dot on the map. It is not a star. It rattles.']); }
}

function closeStarMap() {
  G.starMap = false;
  G.paused = false;
  hideScreen('starmap-screen');
}

function starMapKey(k) {
  if (k === 'escape' || k === 'e' && mapStops()[STARMAP.sel].id === G.planet.id) closeStarMap();
  else if (k === 'arrowright' || k === 'd') { STARMAP.sel = Math.min(mapStops().length - 1, STARMAP.sel + 1); renderStarMap(); sfx('ui', 0.5); }
  else if (k === 'arrowleft' || k === 'a') { STARMAP.sel = Math.max(0, STARMAP.sel - 1); renderStarMap(); sfx('ui', 0.5); }
  else if (k === 'enter' || k === ' ' || k === 'e') starMapTravel();
}

function starMapTravel() {
  const planet = mapStops()[STARMAP.sel];
  if (planet.marble) { closeStarMap(); flyToRattle(); return; }
  if (!G.prog.unlocked.includes(planet.id) || planet.id === G.planet.id) return;
  closeStarMap();
  travelTo(planet.id);
}

const MAPS = { w: 900, h: 460 };
// A chart in ink: black space, a thin line of brass, worlds as small balls with a lit edge and a night side.
function mapWorld(m, x, y, r, color, known) {
  const L = [-0.62, -0.5]; m.save(); m.beginPath(); m.arc(x, y, r, 0, TAU); m.clip(); // the light comes from the upper left
  m.fillStyle = known ? shadeHex(color, -0.35) : '#1b1d22'; m.fillRect(x - r, y - r, 2 * r, 2 * r);
  if (known) { const rnd = seededRandom(Math.round(x * 7 + y)); for (let i = 0; i < 9; i++) { m.fillStyle = i % 2 ? 'rgba(255,240,220,0.07)' : 'rgba(0,0,0,0.13)'; const yy = y - r + rnd() * 2 * r; m.beginPath(); m.ellipse(x + (rnd() - 0.5) * r, yy, r * (0.5 + rnd() * 0.7), r * (0.05 + rnd() * 0.12), 0.25, 0, TAU); m.fill(); } }
  const lit = m.createRadialGradient(x + L[0] * r, y + L[1] * r, r * 0.05, x + L[0] * r, y + L[1] * r, r * 1.75); lit.addColorStop(0, known ? 'rgba(255,244,226,0.42)' : 'rgba(230,223,208,0.12)'); lit.addColorStop(0.32, 'rgba(255,244,226,0.05)'); lit.addColorStop(0.5, 'rgba(4,5,8,0.5)'); lit.addColorStop(0.78, 'rgba(4,5,8,0.95)'); lit.addColorStop(1, 'rgba(4,5,8,0.98)');
  m.fillStyle = lit; m.fillRect(x - r, y - r, 2 * r, 2 * r); m.restore();
  m.lineWidth = 1; m.strokeStyle = known ? 'rgba(230,223,208,0.5)' : 'rgba(230,223,208,0.16)'; m.beginPath(); m.arc(x, y, r - 0.5, Math.PI * 0.86, Math.PI * 1.6); m.stroke();
}
// What the map says about Earth before the dawn and after it (words: STORY-BIBLE.md 5(c)). It says nothing before Earth is open, and ARIA, who has a remark for every world, has none here.
const EARTH_SAYS = {
  night: ['Twelve past four, and it stays twelve past four.', 'One Tuesday night that never ended, in seven towns pushed into one. It rains. Nobody fights here.', 'Go through the Gate'],
  morning: ['Wednesday.', 'Morning, after rain. The cracks are filled with gold. The bus is on time, and somebody is cross about it.', 'Fly to Earth'],
};
// Earth is no ball: a painted plate that broke, seen from above, its pieces a little apart. Every crack is where it is in the town (js/earthplan.js), black stars show through it, and what you have mended is gold.
// It rains on it, and lamps burn, until the dawn; then the light comes low over the rim and all of it is gold.
const PLATE = { r: 46, tilt: 0.7 };
const earthMorning = () => !!(G.prog.earth && G.prog.earth.dawn); // what the town itself goes by (dawnK, js/earthlink.js)
function mapPlate(m, x, y, fine) {
  const r = PLATE.r, T = PLATE.tilt, day = earthMorning(), E = G.prog.earth || {}, S = Math.ceil((r + 8) * 2 * fine), c = STARMAP.plate || (STARMAP.plate = document.createElement('canvas')), g = c.getContext('2d'), k = r / EARTH.R, X = v => (v - EARTH.C) * k, seams = EARTH_SEAMS, way = (a, from, to) => { g.beginPath(); for (let n = from; n <= to; n++) g[n === from ? 'moveTo' : 'lineTo'](X(a[1 + n * 2]), X(a[2 + n * 2])); };
  c.width = c.height = S; g.setTransform(fine, 0, 0, fine * T, S / 2, S / 2); g.lineCap = g.lineJoin = 'round';
  for (let i = 9; i >= 0; i--) { g.fillStyle = i ? (day ? (i > 6 ? '#3a3026' : '#8d8273') : (i > 6 ? '#080a10' : '#1c2434')) : (day ? '#e6dfcd' : '#24314d'); g.beginPath(); g.arc(0, i * 0.8, r - i * 0.35, 0, TAU); g.fill(); } // the thickness of the plate
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
  g.strokeStyle = day ? '#4a63a0' : '#50689c'; g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, r - 2.6, 0, TAU); g.stroke(); g.lineWidth = 0.6; g.beginPath(); g.arc(0, 0, r - 5, 0, TAU); g.stroke(); // the painted rim
  for (const [w, , ...a] of EARTH_STREETS) if (w >= 7) { g.strokeStyle = day ? 'rgba(82,104,156,0.6)' : 'rgba(150,172,214,0.42)'; g.lineWidth = Math.max(0.45, w * k * 0.5); g.beginPath(); for (let n = 0; n < a.length; n += 2) g[n ? 'lineTo' : 'moveTo'](X(a[n]), X(a[n + 1])); g.stroke(); }
  for (const [w, ...a] of EARTH_WATER) { g.strokeStyle = day ? '#6d8fc4' : '#3d5788'; g.lineWidth = Math.max(0.8, w * 2 * k); way([0, ...a], 0, a.length / 2 - 1); g.stroke(); }
  const L = g.createRadialGradient(-r * 0.75, -r * 0.5, 0, -r * 0.75, -r * 0.5, r * 2.1); L.addColorStop(0, day ? 'rgba(255,214,150,0.55)' : 'rgba(150,176,226,0.2)'); L.addColorStop(0.45, day ? 'rgba(255,214,150,0.08)' : 'rgba(5,7,14,0.25)'); L.addColorStop(1, day ? 'rgba(52,42,60,0.5)' : 'rgba(5,7,14,0.72)'); g.fillStyle = L; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  g.globalCompositeOperation = 'destination-out'; for (const a of seams) { g.lineWidth = Math.max(1.5, a[0] * 2 * k * 1.5); way(a, 0, (a.length - 1) / 2 - 1); g.stroke(); g.save(); g.translate(0, 4); g.lineWidth *= 0.8; g.stroke(); g.restore(); } g.globalCompositeOperation = 'source-over';
  const gold = new Set(); for (const id in EARTH_MENDS) if (day || E.seams && E.seams[id]) for (const q of EARTH_MENDS[id]) gold.add(q);
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
  for (const [w, col] of [[4.5, 'rgba(255,190,90,0.22)'], [2.1, '#8a5c1a'], [1.25, '#ffd58a']]) { g.strokeStyle = col; g.lineWidth = w; for (const [i, a, b] of gold) { way(seams[i], a, b); g.stroke(); } } g.restore();
  if (!day) for (const id in EARTH_JOBS) { const q = EARTH_PLACES[EARTH_JOBS[id].place]; if (!q) continue; const done = E.done && E.done[id], u = X(q[0]), v = X(q[1]), h = g.createRadialGradient(u, v, 0, u, v, 5); h.addColorStop(0, `rgba(255,190,96,${done ? 0.85 : 0.4})`); h.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = h; g.fillRect(u - 5, v - 5, 10, 10); g.fillStyle = done ? '#ffe3ae' : '#d99a4e'; g.beginPath(); g.arc(u, v, 0.8, 0, TAU); g.fill(); }
  m.drawImage(c, x - S / fine / 2, y - S / fine / 2, S / fine, S / fine);
  if (!day) { const rnd = seededRandom(413); m.strokeStyle = 'rgba(190,206,232,0.26)'; m.lineWidth = 0.6; m.beginPath(); for (let i = 0; i < 46; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.94, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d * T, h = 3 + rnd() * 5; m.moveTo(u + h * 0.18, v - h); m.lineTo(u, v); } m.stroke(); } // rain
}
// The way to it is no line from world to world but a crack, from the Gate on Pyra: pale as rain, and gold once the morning has come.
function mapCrack(m, a, b) {
  const rnd = seededRandom(77), day = earthMorning(), l = Math.hypot(b.x - a.x, b.y - a.y), u = (b.x - a.x) / l, v = (b.y - a.y) / l, from = 34, to = l - PLATE.r * PLATE.tilt - 40, P = [], side = [];
  for (let i = 0; i <= 13; i++) { const d = from + (to - from) * i / 13, w = i % 13 ? (rnd() - 0.5) * 13 : 0; P.push([a.x + u * d - v * w, a.y + v * d + u * w]); if (i % 4 === 2) side.push([i, (rnd() < 0.5 ? -1 : 1) * (7 + rnd() * 7), 6 + rnd() * 8]); }
  const draw = (w, col) => { m.lineWidth = w; m.strokeStyle = col; m.lineJoin = 'round'; m.beginPath(); P.forEach((q, i) => m[i ? 'lineTo' : 'moveTo'](q[0], q[1])); m.stroke(); m.lineWidth = w * 0.6; m.beginPath(); for (const [i, e, d] of side) { m.moveTo(P[i][0], P[i][1]); m.lineTo(P[i][0] - v * e + u * d, P[i][1] + u * e + v * d); } m.stroke(); };
  draw(5, day ? 'rgba(255,190,90,0.14)' : 'rgba(178,198,226,0.08)'); draw(1.2, day ? '#e9b44c' : 'rgba(190,208,232,0.55)');
}
function renderStarMap() {
  const c = $('starmap'), m = c.getContext('2d'), prog = G.prog, W = MAPS.w, H = MAPS.h, k = Math.min(3, Math.max(1, (c.clientWidth || W) / W * UIK * (window.devicePixelRatio || 1))); // drawn as fine as the screen can show it
  const pw = Math.round(W * k); if (c.width !== pw) { c.width = pw; c.height = Math.round(H * k); } m.setTransform(pw / W, 0, 0, pw / W, 0, 0);
  if (!STARMAP.stars) { const rnd = seededRandom(42); STARMAP.stars = Array.from({ length: 260 }, () => [rnd() * W, rnd() * H, rnd() ** 3 * 1.1 + 0.25, rnd()]); }
  m.fillStyle = '#05060a'; m.fillRect(0, 0, W, H);
  const haze = m.createRadialGradient(560, 150, 10, 560, 150, 420); haze.addColorStop(0, 'rgba(40,46,62,0.35)'); haze.addColorStop(1, 'rgba(40,46,62,0)'); m.fillStyle = haze; m.fillRect(0, 0, W, H);
  for (const [x, y, r, a] of STARMAP.stars) { m.fillStyle = `rgba(230,226,216,${0.15 + a * 0.55})`; m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill(); }
  const body = "'Barlow Condensed', sans-serif", stops = mapStops();
  // The way from world to world: brass where you may fly, a breath of a line where you cannot yet.
  for (let i = 0; i < PLANETS.length - 1; i++) {
    const a = planetMapPos(i), b = planetMapPos(i + 1), l = Math.hypot(b.x - a.x, b.y - a.y), u = (b.x - a.x) / l, v = (b.y - a.y) / l, open = prog.unlocked.includes(PLANETS[i + 1].id), g = 36;
    m.lineWidth = 1; m.strokeStyle = open ? 'rgba(176,138,74,0.95)' : 'rgba(230,223,208,0.12)'; m.beginPath(); m.moveTo(a.x + u * g, a.y + v * g); m.lineTo(b.x - u * g, b.y - v * g); m.stroke();
  }
  { const e = stops.find(q => q.id === 'earth'); if (e) mapCrack(m, planetMapPos(PLANETS.findIndex(q => q.id === 'pyra')), stopPos(e)); }
  stops.forEach((pl, i) => {
    const { x, y } = stopPos(pl), known = onMap(pl), earth = pl.id === 'earth', r = pl.marble ? 11 : earth ? 34 : 25, sel = i === STARMAP.sel; if (earth) mapPlate(m, x, y, pw / W); else mapWorld(m, x, y, r, pl.color, known);
    if (sel && earth) { m.strokeStyle = BONE; m.lineWidth = 1; for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; m.beginPath(); m.ellipse(x, y + 2, PLATE.r + 10, PLATE.r * PLATE.tilt + 12, 0, a - 0.32, a + 0.32); m.stroke(); } }
    else if (sel) { m.strokeStyle = BONE; m.lineWidth = 1; for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; m.beginPath(); m.arc(x, y, r + 9, a - 0.32, a + 0.32); m.stroke(); } }
    m.textAlign = 'center'; m.font = "700 20px 'Starfall Display', 'Barlow Condensed', sans-serif"; m.fillStyle = known ? '#f6f2ea' : 'rgba(230,223,208,0.4)'; m.strokeStyle = '#05060a'; m.lineWidth = 7; m.lineJoin = 'round'; if (known) m.strokeText(pl.name, x, y + r + 27); m.fillText(known ? pl.name : '·  ·  ·', x, y + r + 27); // the short name, as the steps say it ("Fly to Kesh"); the title of the chosen one stands large below the map
    if (!known) { m.font = `500 15px ${body}`; m.fillStyle = 'rgba(163,156,144,0.75)'; m.fillText('not yet', x, y + r + 45); }
    const say = pl.id === G.planet.id ? 'you are here' : pl.id === storyWorld() ? 'next' : ''; if (!say) return;
    m.fillStyle = say === 'next' ? BRASS : '#a39c90'; m.font = `500 16px ${body}`; if (pl.id === 'pyra' && stops.some(q => q.id === 'earth')) { m.fillText(say, x, y + r + 47); return; } m.fillText(say, x, y - r - 24); if (say === 'next') { m.beginPath(); m.moveTo(x - 5, y - r - 19); m.lineTo(x + 5, y - r - 19); m.lineTo(x, y - r - 12); m.fill(); }
  });

  const pl = mapStops()[STARMAP.sel];
  const unlocked = onMap(pl);
  const zones = ZONES.filter(z => z.planet === pl.id && !z.outpost);
  const tiers = zones.map(z => z.tier);
  const earth = pl.id === 'earth', says = earth && EARTH_SAYS[earthMorning() ? 'morning' : 'night'];
  $('starmap-info').innerHTML = earth ? `<b>${worldTitle(pl.id)}</b><span>${pl.name}</span> · ${says[0]}<br>${says[1]}` : pl.marble ? `<b>${worldTitle(pl.id)}</b><span>${pl.name}</span><br>${pl.desc}` : unlocked
    ? `<b>${worldTitle(pl.id)}</b><span>${pl.name}</span> · ${pl.card || [...new Set([WILD[Math.min(...tiers)], WILD[Math.max(...tiers)]])].join(' to ')}${pl.alwaysNight ? ` · ${pl.noDay || 'Eternal night'}` : ''}<br>${pl.desc}`
    : '<b>Unknown world</b><br>Follow the story to discover its coordinates.';
  const go = $('starmap-go');
  go.disabled = !unlocked || pl.id === G.planet.id;
  go.textContent = pl.id === G.planet.id ? 'You are here' : earth ? `${says[2]} (${K('e')})` : unlocked ? `Fly to ${pl.name} (${K('e')})` : 'Locked';
}

// ---------- Shop ----------

function openShop(z) {
  G.shopZone = z;
  G.paused = true;
  renderShop();
  showScreen('shop-screen');
}

function closeShop() {
  G.shopZone = null;
  G.paused = false;
  hideScreen('shop-screen');
}

const CLASS_NAMES = { spear: 'Spear', blade: 'Blade', daggers: 'Twin blades', axe: 'Axe', hammer: 'Hammer', gun: 'Gun' };

function weaponStats(w) {
  const parts = [CLASS_NAMES[w.cls], `Damage ${w.damage}${w.pellets ? ` × ${w.pellets}` : ''}`];
  if (w.cls === 'gun') parts.push(`Range ${Math.round(w.range / PX)} m`);
  else parts.push(`Reach ${Math.round(w.reach)}`);
  parts.push(`Speed ${(1 / w.cooldown).toFixed(1)}/s`);
  if (w.width >= 30 || (w.arc && w.arc >= 2.4)) parts.push('Wide hit');
  if (w.aoe) parts.push('Area damage');
  if (w.pierce) parts.push(`Pierces ${w.pierce}`);
  if (w.kind === 'rail') parts.push('Pierces all');
  if (w.lifesteal) parts.push(`Lifesteal ${w.lifesteal * 100}%`);
  if (w.burn) parts.push(`Burn ${w.burn}/s`);
  if (w.slow) parts.push('Slows');
  if (w.poison) parts.push(`Poison ${w.poison}/s`);
  if (w.stun) parts.push('Stuns');
  if (w.dayBonus) parts.push(`+${w.dayBonus * 100}% by day`);
  if (w.nightBonus) parts.push(`+${w.nightBonus * 100}% at night`);
  return parts.join(' · ');
}

function shopCard(title, desc, stats, buttonLabel, action, enabled) {
  return `<div class="shop-card">
    <div class="shop-card-info">
      <div class="shop-card-title">${title}</div>
      <div class="shop-card-desc">${desc}</div>
      ${stats ? `<div class="shop-card-stats">${stats}</div>` : ''}
    </div>
    <button class="btn small${enabled ? ' primary' : ''}" data-action="${action}" ${enabled ? '' : 'disabled'}>${buttonLabel}</button>
  </div>`;
}

function renderShop() {
  const z = G.shopZone;
  const prog = G.prog;
  $('shop-title').textContent = z.shop.name;
  $('shop-gold').textContent = `You have ${prog.gold} credits`;
  // Every age sells what it can make. What it cannot make yet stands beside the counter, in a crate with Zara's mark on it.
  const late = era => z.planet !== 'pyra' && era !== undefined && era > ERA[z.planet];
  const weaponCard = id => {
    const w = WEAPONS[id], title = `${CLASS_ICONS[w.cls]} ${w.name}`, equipped = prog.equipped === id;
    return prog.weapons.includes(id) ? shopCard(title, w.desc, weaponStats(w), equipped ? 'Equipped' : 'Equip', `equip:${id}`, !equipped)
      : shopCard(title, w.desc, weaponStats(w), `Buy for ${asks(w.price)}`, `buy:${id}`, prog.gold >= asks(w.price));
  };
  const gadgetCard = id => {
    const gd = GADGETS[id], owned = prog.gadgets.includes(id);
    return shopCard(`${gd.name}`, gd.desc, `Recharge ${gd.cooldown}s · use with F`, owned ? 'Owned' : `Buy for ${asks(gd.price)}`, `gadget:${id}`, !owned && prog.gold >= asks(gd.price));
  };
  const cards = pick => z.shop.weapons.filter(id => late(MADE_IN[id]) === pick).map(weaponCard).join('') + (z.shop.gadgets || []).filter(id => late(GADGET_ERA[id]) === pick).map(gadgetCard).join('');
  const own = cards(false), crate = cards(true);
  let html = own && !storyFlag('unarmed') ? `<h3>On the counter</h3>${own}` : ''; if (storyFlag('unarmed')) html = '<p class="shop-crate">"Every sword I have is in a hand already. Medkits I can give you."</p>';
  if (crate && !storyFlag('unarmed')) html += `<h3>A locked crate, humming</h3><p class="shop-crate">Zara's mark is burnt into the lid. "Not from here. Not from now. Full price, my dear."</p>${crate}`;
  html += '<h3>Supplies</h3>';
  const full = prog.potions >= ECONOMY.maxPotions;
  html += shopCard('Medkit', `Restores ${kitHeal()} HP. Press ${K('h')} to use. You have ${prog.potions}/${ECONOMY.maxPotions}.`, '',
    full ? 'Full' : `Buy for ${ECONOMY.potionPrice}`, 'potion', !full && prog.gold >= ECONOMY.potionPrice);
  if (z.shop.upgrades) {
    const lvl = prog.maxHpLevel;
    const price = asks(hpUpgradePrice());
    const maxed = lvl >= ECONOMY.hpUpgradeMax;
    html += shopCard(`${{ verdant: 'Hunter\'s Hide', kesh: 'Bronze Scales', nocturne: 'Warded Coat' }[z.planet] || 'Armor Plating'} (level ${lvl}/${ECONOMY.hpUpgradeMax})`, `+${PLAYER.hpPerLevel} max HP permanently.`, '',
      maxed ? 'Maxed' : `Buy for ${price}`, 'hp', !maxed && prog.gold >= price);
  }
  if (z.shop.purse) {
    html += shopCard('Encrypted Wallet', 'Thieves steal only half as many credits from you.', '',
      prog.purse ? 'Owned' : `Buy for ${ECONOMY.pursePrice}`, 'purse', !prog.purse && prog.gold >= ECONOMY.pursePrice);
  }
  $('shop-items').innerHTML = html;
}

function hpUpgradePrice() {
  return ECONOMY.hpUpgradeBase * (G.prog.maxHpLevel + 1);
}

function handleShopAction(action) {
  const prog = G.prog;
  const [kind, id] = action.split(':');
  if (kind === 'buy') {
    const w = WEAPONS[id];
    if (prog.gold < asks(w.price) || prog.weapons.includes(id)) return;
    prog.gold -= asks(w.price);
    grantWeapon(id, false);
    prog.equipped = id;
    toast(`Bought ${w.name}!`, '#ffd54a');
  } else if (kind === 'equip') {
    prog.equipped = id;
  } else if (kind === 'gadget') {
    const gd = GADGETS[id];
    if (prog.gold < asks(gd.price) || prog.gadgets.includes(id)) return;
    prog.gold -= asks(gd.price);
    grantGadget(id);
  } else if (kind === 'potion') {
    if (prog.gold < ECONOMY.potionPrice || prog.potions >= ECONOMY.maxPotions) return;
    prog.gold -= ECONOMY.potionPrice;
    prog.potions++;
  } else if (kind === 'purse') {
    if (prog.gold < ECONOMY.pursePrice || prog.purse) return;
    prog.gold -= ECONOMY.pursePrice;
    prog.purse = true;
  } else if (kind === 'hp') {
    const price = asks(hpUpgradePrice());
    if (prog.gold < price || prog.maxHpLevel >= ECONOMY.hpUpgradeMax) return;
    prog.gold -= price;
    prog.maxHpLevel++;
    G.player.hp += PLAYER.hpPerLevel;
  }
  sfx('coin');
  saveGame();
  renderShop();
}

function initUi() {
  $('shop-items').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (btn && !btn.disabled) handleShopAction(btn.dataset.action);
  });
  $('shop-close').onclick = closeShop;
  $('shop-find').onclick = () => { closeShop(); openArsenal('catalog'); };
  $('pause-resume').onclick = () => togglePause(false); $('pause-again').onclick = () => { togglePause(false); whatNow(); };
  $('pause-btn').onclick = e => {
    e.currentTarget.blur(); // so Space keeps attacking instead of pressing the button
    if (!e.currentTarget.disabled) togglePause();
  };
  $('pause-quit').onclick = quitToMenu;
  $('pause-gfx').onclick = toggleGraphics;
  const steerLabel = refreshHelp;
  steerLabel();
  const guideLabel = () => { $('pause-guide').textContent = `Guide me: ${guided() ? 'on' : 'off'}`; }; $('pause-guide').onclick = () => { setGuided(!guided()); guideLabel(); guidePause(true); };
  const followLabel = () => { $('pause-follow').textContent = `Camera follows you: ${CAMERA_FOLLOW ? 'on' : 'off'}`; };
  followLabel();
  $('pause-view').textContent = `View: ${CAMERA_MODES[localStorage.getItem(VIEW_KEY)] ? CAMERA_MODES[localStorage.getItem(VIEW_KEY)].label : CAMERA_MODES.shoulder.label}`;
  $('pause-view').onclick = cycleCamera;
  const lookLabel = () => { $('pause-look').textContent = `Mouse speed: ${Math.round(LOOK.speed * 100)}%`; };
  lookLabel();
  $('pause-look').onclick = () => { const v = [0.5, 0.75, 1, 1.35, 1.8], i = v.indexOf(LOOK.speed); LOOK.speed = v[(i + 1) % v.length]; localStorage.setItem(LOOK_KEY, LOOK.speed); lookLabel(); };
  const numbersLabel = () => { $('pause-numbers').textContent = `Numbers: ${NUMBERS.on ? 'on' : 'off'}`; };
  numbersLabel(); $('pause-numbers').onclick = () => { NUMBERS.on = !NUMBERS.on; localStorage.setItem(NUMBERS_KEY, NUMBERS.on ? '1' : '0'); if (!NUMBERS.on) R.floaters.length = 0; numbersLabel(); };
  const flashLabel = () => { const on = typeof FLASHES !== 'undefined'; $('pause-flash').classList.toggle('hidden', !on); if (on) $('pause-flash').textContent = `Lightning flashes: ${FLASHES.on ? 'soft' : 'off'}`; };
  $('pause-flash').onclick = () => { FLASHES.on = !FLASHES.on; localStorage.setItem('starfall_flashes', FLASHES.on ? '1' : '0'); flashLabel(); };
  flashLabel(); brightLines(true);
  const oddLabel = () => { $('pause-odd').textContent = `ARIA comments on odd things: ${G.prog && G.prog.anom && G.prog.anom.mute ? 'off' : 'on'}`; };
  $('pause-odd').onclick = () => { const a = anomState(G.prog); a.mute = a.mute ? 0 : 1; oddLabel(); saveGame(); }; UI_ODD.label = () => { guideLabel(); oddLabel(); flashLabel(); brightLines(); pauseFacts(); pauseShow('now'); };
  $('pause-follow').onclick = () => { toggleFollow(); followLabel(); };
  $('pause-steer').onclick = () => { toggleSteering(); steerLabel(); };
  applyQuality();
  $('pause-screen').addEventListener('click', e => { const b = e.target.closest('button[data-pane]'); if (b) { pauseShow(b.dataset.pane); sfx('ui', 0.5); } }); if ($('pause-dress')) $('pause-journal').after($('pause-dress')); // js/dress.js makes its button by itself
  $('pause-journal').onclick = () => { G.paused = false; hideScreen('pause-screen'); openJournal(); };
  $('journal-close').onclick = closeJournal;
  $('journal-replay').onclick = replayLastConversation;
  $('journal-chapters').addEventListener('click', e => {
    const b = e.target.closest('button[data-ch]');
    if (!b || b.disabled) return;
    JOURNAL_CH = b.dataset.ch === 'side' ? 'side' : Number(b.dataset.ch);
    renderJournal();
    sfx('ui', 0.5);
  });
  $('pause-voices').textContent = Voice.label(); $('pause-voices').onclick = () => { $('pause-voices').textContent = Voice.turn(); };
  $('pause-music').onclick = () => { $('pause-music').textContent = `Music: ${toggleMusic() ? 'on' : 'off'}`; };
  $('starmap-close').onclick = closeStarMap;
  $('arsenal-close').onclick = closeArsenal;
  $('arsenal-items').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (btn && !btn.disabled) handleArsenalAction(btn.dataset.action);
  });
  document.querySelectorAll('#arsenal-screen .tab').forEach(t => t.onclick = () => { ARSENAL_TAB = t.dataset.tab; renderArsenal(); sfx('ui', 0.5); });
  refreshHelp();
  $('starmap-go').onclick = starMapTravel;
  $('dialogue').addEventListener('click', advanceDialogue);
  $('starmap').addEventListener('click', e => {
    const rect = e.target.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (MAPS.w / rect.width);
    const y = (e.clientY - rect.top) * (MAPS.h / rect.height);
    mapStops().forEach((pl, i) => {
      const pos = stopPos(pl);
      if (dist(x, y, pos.x, pos.y) < (pl.marble ? 28 : 50)) { STARMAP.sel = i; renderStarMap(); sfx('ui', 0.5); }
    });
  });
}

// ---------- Brightness: one line on the title and one on the pause page ----------
// setBrightness(x) and getBrightness() are in js/mood.js; 1 is the picture as it was painted. The menu steps back while the hand is on it, so that one sees what it does.
function brightLines(first) {
  const on = typeof setBrightness === 'function', L = [...document.querySelectorAll('.bright-line')]; let t = 0;
  const show = () => { const x = getBrightness(); for (const l of L) { const i = l.querySelector('input'); i.value = x; i.style.setProperty('--at', `${(i.value - i.min) / (i.max - i.min) * 100}%`); } };
  for (const l of L) l.classList.toggle('hidden', !on); if (!on) return; show(); if (!first) return;
  for (const i of L.map(l => l.querySelector('input'))) {
    i.oninput = () => { setBrightness(Number(i.value)); show(); document.body.classList.add('brightening'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('brightening'), 2200); };
    i.onkeydown = e => { if (e.key === 'Escape' || e.key === 'Enter') { i.blur(); if (e.key === 'Escape' && G.running) onKeyPress('escape', 'escape'); } }; // the game does not listen while a line like this has the keys
  }
}
const TOO_DARK_KEY = 'starfall.toodark';
function tooDarkLine() { const on = typeof setBrightness === 'function' && !localStorage.getItem(TOO_DARK_KEY); $('too-dark').classList.toggle('hidden', !on); if (on) localStorage.setItem(TOO_DARK_KEY, '1'); } // once, at the very first start
