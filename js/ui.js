// DOM user interface: screens, HUD, quest tracker, dialogue, star map, warp, shop and modals.

const $ = id => document.getElementById(id);

// How hard an area bites, in words.
const WILD = ['safe', 'quiet', 'rough', 'dangerous', 'very dangerous', 'deadly', 'the edge of the map'];

function showScreen(id) { $(id).classList.remove('hidden'); }
function hideScreen(id) { $(id).classList.add('hidden'); }

function setText(el, text) {
  if (el._text !== text) { el.textContent = text; el._text = text; }
}

// ---------- Toasts, banners, flashes ----------

const UI_ODD = {};
function toast(text, color = '#fff', ms = 4000, thought = false) {
  const old = $('hud-messages').lastChild; if (old && old.textContent === text && performance.now() - old.born < 1500) return; // one key held down, one message
  const el = document.createElement('div'); el.born = performance.now();
  el.className = thought ? 'toast thought' : 'toast';
  if (ms !== 4000) el.style.animationDuration = ms + 'ms';
  el.style.color = color;
  el.textContent = text;
  placeToasts(); const box = $('hud-messages');
  box.appendChild(el);
  while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => el.remove(), ms);
}
function placeToasts() { // also while they are up: the bar moves when a friend or a lamp joins it
  const box = $('hud-messages'), left = $('hud-left').getBoundingClientRect(), lamps = $('hud-lamps'), top = lamps && !lamps.classList.contains('hidden') ? lamps.getBoundingClientRect().top - 8 : left.top - 46; if (left.height) box.style.bottom = Math.max(150, window.innerHeight - top) + 'px'; // always above the health bar, however many lines stand there
}

function banner(title, subtitle = '') {
  const el = $('hud-banner');
  el.innerHTML = '';
  const h = document.createElement('div');
  h.className = 'banner-title';
  h.textContent = title;
  const s = document.createElement('div');
  s.className = 'banner-sub';
  s.textContent = subtitle;
  el.append(h, s);
  el.classList.remove('show');
  void el.offsetWidth; // restart the CSS animation
  el.classList.add('show');
  el.onanimationend = () => el.classList.remove('show');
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
  portrait.style.backgroundImage = face ? `url(${face}), linear-gradient(160deg, ${ch.color}55, #0a0f18 75%)` : '';
  portrait.classList.toggle('face', !!face);
  portrait.style.borderColor = ch.color;
  portrait.style.boxShadow = `0 0 24px ${ch.color}66`;
  portrait.classList.toggle('transmission', who === 'voss' || who === 'aria');
  $('dlg-name').textContent = ch.name;
  $('dlg-name').style.color = ch.color;
  $('dlg-title').textContent = ch.title;
  $('dlg-text').textContent = '';
  Voice.line(d.lines, d.i);
}

function advanceDialogue() {
  const d = G.dialogue;
  if (!d) return;
  if (d.shown < d.full.length) { d.shown = d.full.length; $('dlg-text').textContent = d.full; return; }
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
    $('dlg-text').textContent = d.full.slice(0, n);
  }
}

// ---------- HUD ----------

function updateHud() {
  updatePauseButton(); if ($('hud-messages').firstChild) placeToasts();
  const p = G.player;
  const prog = G.prog;
  const max = maxHp();
  updateDialogue();
  $('hud-hp-fill').style.width = `${Math.max(0, p.hp / max) * 100}%`;
  setText($('hud-hp-text'), `${Math.ceil(Math.max(0, p.hp))}`);
  $('hud-left').classList.toggle('low', p.hp < max * 0.3);
  $('hud-hp-lag').style.width = `${Math.max(0, p.hp / max) * 100}%`;
  setText($('hud-name'), prog.avatar.name);
  setText($('hud-gold'), `${prog.gold}`);
  setText($('hud-kills'), `${prog.kills}`);
  setText($('hud-potions'), `${prog.potions}`);
  setText($('hud-kit-key'), K('h')); $('hud-kit-key').classList.toggle('call', prog.potions > 0 && p.hp < max * 0.45);
  setText($('hud-keys'), `${prog.story.keys}/5`);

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
  renderHotbar();
  renderStatus();

  const z = G.currentZone || G.player && zoneAt(G.player.x, G.player.y); // somebody may speak before the first step on a new world
  if (z) {
    const owned = prog.owned[z.id];
    setText($('hud-planet'), G.planet.name);
    document.body.classList.toggle('giant', (LOOK.room || 0) > 0.3); document.body.classList.toggle('peaceful', peacefulWorld()); setText($('hud-zone-name'), `${z.name}${z.tier && !peacefulWorld() && z.planet !== 'nocturne' ? ` · ${WILD[z.tier]}` : ''}`);
    const n = zoneFound(z), all = z.places.length;
    setText($('hud-zone-status'), z.outpost || n >= all ? '' : `${n} of ${all} places found`);
    $('hud-zone-fill').style.width = owned || !all ? '100%' : `${(n / all) * 100}%`;
    $('hud-zone-fill').classList.toggle('owned', !!owned);
    $('hud-zone').classList.toggle('quiet', !!z.outpost || n >= all);
  }

  // Quest tracker
  const step = goalStep(), own = step.type === 'own' && OWN_STEPS[step.id];
  setText($('hud-chapter'), chapterTitle(STEP_AT[step.id] ?? prog.story.step));
  setText($('hud-objective'), G.prologue ? 'Beat the robots!' : `${own && own.now && own.now() || step.text}${stepProgressText(step)}`);
  const sides = SIDE_QUESTS.filter(q => prog.story.side[q.id] && prog.story.side[q.id].state === 'active')
    .map(q => `• ${q.title} (${prog.story.side[q.id].count}/${q.count})${prog.story.side[q.id].count >= q.count ? ' ✓' : ''}`);
  setText($('hud-side'), sides.join('\n'));
  setText($('hud-where'), G.prologue ? 'Click, or press SPACE, to strike' : String(stepHint(step) || '').replace(/(press|at) (\S{1,5}\.?)$/i, '$1\u00a0$2').replace(/([Pp]ress) ([A-Z0-9])\b/g, '$1\u00a0$2'));
  setText($('hud-journal'), G.prologue || step.type === 'done' ? '' : `${K('r')} · what do I do now?`);

  // Boss / warlord health bar
  const boss = G.enemies.find(e => e.storyBoss) || (G.raid && G.raid.warlord && G.enemies.includes(G.raid.warlord) ? G.raid.warlord : null);
  const bossBox = $('hud-boss');
  if (boss && boss.spawnT <= 0 && dist(boss.x, boss.y, p.x, p.y) < 900) {
    bossBox.classList.remove('hidden');
    $('hud-zone').classList.add('away');
    setText($('hud-boss-name'), `${boss.label || boss.type.name}${boss.cracks ? '  ' + '◆'.repeat(boss.cracks) : ''}`);
    $('hud-boss-fill').style.width = `${Math.max(0, boss.hp / boss.maxHp) * 100}%`;
  } else {
    bossBox.classList.add('hidden');
    $('hud-zone').classList.remove('away');
  }

  setText($('hud-clock'), clockLabel());
  
  const raidBox = $('hud-raid');
  if (G.raid) {
    setText(raidBox, `${G.raid.name} is raiding ${G.raid.zone.name}! ${Math.ceil(G.raid.timeLeft)}s left`);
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
    else if (G.nearShip) text = storyFlag('ship') ? `Press ${K('e')} to board the Lumen (star map)` : `Press ${K('e')} to inspect the old starship`;
    else if (G.nearShop) text = `Press ${K('e')} to open ${G.nearShop.shop.name}`;
    else if (G.nearLockedShop && !(onNocturne() && nightOpen())) {
      const lz = G.nearLockedShop;
      const sells = lz.shop.weapons.map(id => WEAPONS[id].name).join(', ');
      text = `${lz.shop.name}: locked until you find ${placesLeft(lz)} more place${placesLeft(lz) === 1 ? '' : 's'} in ${lz.name} · sells ${sells}`;
    }
  }
  setText(prompt, text);
  prompt.classList.toggle('hidden', !text);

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
  const el = $('pause-keys');
  if (!el) return;
  const move = ['w', 'a', 's', 'd'].map(K).join('');
  const rows = [[move, 'move'], ['Mouse', 'look, aim'], ['Click / Space', 'strike'], [K('x'), 'whistle: your friends attack'], ['Right button', 'look closer'], ['Shift', 'roll'], [K('v'), 'sneak'], [K('n'), 'map'], [K('e'), 'talk, use'], [`1-9 / ${K('q')}`, 'weapon'], [K('tab'), 'arsenal'],
    [K('r'), 'what now?'], [K('j'), 'journal'], [K('f'), 'gadget'], [K('g'), 'grab weapon'], [K('h'), 'medkit'], [K('c'), 'camera view'], ['M', 'mute']];
  el.innerHTML = rows.map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('');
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
  bar._sig = sig; bar.classList.add('hud-new'); setTimeout(() => bar.classList.remove('hud-new'), 80);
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
    return `<div class="j-line"><span class="j-who" style="color:${ch.color}">${ch.icon} ${esc(ch.name)}</span> ${esc(fillName(text))}</div>`;
  }).join('');
}

const spaceSource = id => { const f = SPACE_STORY.find(e => e.reward === id); return f ? `Won in space, in the flight "${f.title}".` : 'Won in space.'; };
function renderJournal(welcome = false) {
  const st = G.prog.story;
  const chapters = storyChapters();
  $('journal-keys').innerHTML = `Star Keys: ${'<span class="j-key on">✦</span>'.repeat(st.keys)}${'<span class="j-key">✦</span>'.repeat(5 - st.keys)}`;

  let tabs = '';
  chapters.forEach((c, i) => {
    const started = st.step >= c.first;
    const done = st.step > c.last;
    const [num, name] = c.title.split(' · ');
    tabs += `<button class="j-ch${JOURNAL_CH === i ? ' active' : ''}${started ? '' : ' locked'}" data-ch="${i}" ${started ? '' : 'disabled'}>
      <span class="j-num">${done ? '✓' : started ? '▶' : '🔒'} ${num}</span><span class="j-name">${started ? name : '???'}</span></button>`;
  });
  tabs += `<button class="j-ch${JOURNAL_CH === 'side' ? ' active' : ''}" data-ch="side"><span class="j-num">❗ Side quests</span><span class="j-name">Help the colonists</span></button>`;
  $('journal-chapters').innerHTML = tabs;

  let html = welcome ? `<div class="j-welcome">Welcome back, ${esc(G.prog.avatar.name)}! Here is the story so far.</div>` : '';
  if (JOURNAL_CH === 'side') {
    for (const q of SIDE_QUESTS) {
      const qs = st.side[q.id];
      const npc = NPC_BY_ID[q.npc];
      const where = `${CHARACTERS[q.npc].name}, ${ZONE_BY_ID[npc.zone].name} on ${PLANET_BY_ID[q.planet].name}`;
      const state = !qs ? (npcVisible(npc) && G.prog.unlocked.includes(q.planet) ? `Not started: talk to ${where} (look for the ❗).` : '🔒 Not available yet')
        : qs.state === 'done' ? '✓ Done' : qs.count >= q.count ? `Finished! Go back to ${where} for your reward.` : `${qs.count} / ${q.count} · given by ${where}`;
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
        <div class="j-title">${now ? '▶ NOW: ' : '✓ '}${esc(step.text)}${now ? esc(stepProgressText(step)) : ''}</div>`;
      if (now) {
        const where = stepWhere(step);
        if (where) html += `<div class="j-where">📍 ${esc(where)}</div>`;
        html += `<div class="j-how">${esc(stepHowTo(step))}</div>`;
        const planet = stepPlanet(step);
        if (planet && planet !== G.planet.id && step.type !== 'travel') html += `<div class="j-how warn">You are on ${esc(G.planet.name)}. First fly to ${esc(PLANET_BY_ID[planet].name)}: go to your ship and press ${K('e')}.</div>`;
      }
      if (lines.length) html += `<details class="j-talk"${now ? ' open' : ''}><summary>Conversation</summary>${dialogueHtml(lines)}</details>`;
      html += '</div>';
    }
    if (JOURNAL_CH === Math.min(chapters.length - 1, Math.max(0, chapters.findIndex(q => st.step <= q.last)))) { const sp = spaceJournal(); if (sp) html += `<h3>The space chapter</h3><ul class="j-space">${sp}</ul>`; }
    const left = c.last - Math.max(st.step, c.first - 1);
    if (left > 0 && st.step <= c.last) html += `<div class="j-step locked">🔒 ${left} more objective${left > 1 ? 's' : ''} in this chapter</div>`;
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
  for (const st of MAIN_QUEST) if (st.reward && (gadget ? st.reward.gadget : st.reward.weapon) === id) out.push({ text: `🎬 Story reward: ${st.text}` });
  for (const q of SIDE_QUESTS) if (!gadget && q.reward.weapon === id) out.push({ text: `❗ Side quest reward: ${q.title} (${CHARACTERS[q.npc].name}, ${PLANET_BY_ID[q.planet].name})` });
  return out;
}

function sourceHtml(src) {
  if (src.text) return `<div class="src">${src.text}</div>`;
  const z = src.zone, pl = PLANET_BY_ID[z.planet];
  const known = G.prog.unlocked.includes(pl.id);
  if (!known) return `<div class="src locked">🔒 A terminal on an undiscovered planet. Follow the story to find it.</div>`;
  const open = G.prog.owned[z.id];
  const status = open ? '<span class="ok">open</span>' : `<span class="lock">locked: explore ${z.name} first (${zoneFound(z)}/${z.places.length} places found)</span>`;
  const here = G.waypoint && G.waypoint.zone === z.id;
  return `<div class="src">🏪 <b>${z.shop.name}</b> in ${z.name} · ${pl.name} · ${status}
    <button class="btn tiny${here ? ' primary' : ''}" data-action="way:${z.id}">${here ? '📍 Guiding' : '📍 Show me'}</button></div>`;
}

function renderArsenal() {
  const prog = G.prog;
  document.querySelectorAll('#arsenal-screen .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === ARSENAL_TAB));
  let html = '';
  if (ARSENAL_TAB === 'mine') {
    $('arsenal-hint').textContent = `★ = on your hotbar (1-9, ${K('q')} to cycle). Up to ${HOTBAR_SIZE} weapons. Click Equip to use one right away.`;
    for (const id of prog.weapons) {
      const w = WEAPONS[id];
      const onBar = prog.hotbar.includes(id);
      const equipped = id === prog.equipped && !G.grabbed;
      html += `<div class="shop-card" style="border-left: 3px solid ${CLASS_COLORS[w.cls]}">
        <div class="shop-card-info"><div class="shop-card-title">${CLASS_ICONS[w.cls]} ${w.name}${onBar ? ` <span class="slotnum">${prog.hotbar.indexOf(id) + 1}</span>` : ''}</div>
        <div class="shop-card-desc">${w.desc}</div><div class="shop-card-stats">${weaponStats(w)}</div></div>
        <button class="btn small${onBar ? ' primary' : ''}" data-action="bar:${id}">${onBar ? '★ On hotbar' : '☆ Add to hotbar'}</button>
        <button class="btn small" data-action="eq:${id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipped' : 'Equip'}</button>
      </div>`;
    }
  } else if (ARSENAL_TAB === 'catalog') {
    $('arsenal-hint').textContent = 'Weapons you don\'t have yet, and where to get them. Click "Show me" for a gold marker that guides you to the terminal.';
    const missing = Object.values(WEAPONS).filter(w => !prog.weapons.includes(w.id)).sort((a, b) => a.tier - b.tier || a.price - b.price);
    if (!missing.length) html = '<p>You own every weapon in the sector!</p>';
    for (const w of missing) {
      const stolen = prog.thieves.find(t => t.weapon === w.id);
      html += `<div class="shop-card catalog" style="border-left: 3px solid ${CLASS_COLORS[w.cls]}">
        <div class="shop-card-info"><div class="shop-card-title">${CLASS_ICONS[w.cls]} ${w.name}${w.space ? '' : ` <span class="price">◈ ${w.price}</span>`}</div>
        <div class="shop-card-desc">${w.desc}</div><div class="shop-card-stats">${weaponStats(w)}</div>
        ${stolen ? `<div class="src lock">Stolen! The infiltrator hides in ${ZONE_BY_ID[stolen.zone].name}.</div>` : ''}
        ${w.space ? `<div class="src">${esc(w.from || spaceSource(w.id))}</div>` : `${itemSources(w.id, false).map(sourceHtml).join('')}
        <div class="src dim">🎲 Can also drop from enemies in ${WILD[Math.min(6, w.tier)]} places and worse, or as a kill-count reward.</div>`}</div></div>`;
    }
  } else {
    $('arsenal-hint').textContent = `Use the equipped gadget with ${K('f')}, switch with ${K('t')}.`;
    for (const gd of Object.values(GADGETS)) {
      const owned = prog.gadgets.includes(gd.id);
      html += `<div class="shop-card catalog">
        <div class="shop-card-info"><div class="shop-card-title">${gd.icon} ${gd.name}${owned ? '' : ` <span class="price">◈ ${gd.price}</span>`}</div>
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
    if (G.waypoint) { toast(`📍 Follow the gold marker to ${ZONE_BY_ID[id].shop.name}`, '#ffd54a'); sfx('quest'); }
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

function renderStarMap() {
  const c = $('starmap');
  const m = c.getContext('2d');
  const prog = G.prog;
  if (!STARMAP.stars) {
    const rnd = seededRandom(42);
    STARMAP.stars = Array.from({ length: 220 }, () => [rnd() * c.width, rnd() * c.height, rnd() * 1.6 + 0.3, rnd()]);
  }
  const bg = m.createLinearGradient(0, 0, c.width, c.height);
  bg.addColorStop(0, '#060a1e');
  bg.addColorStop(1, '#1a0a2a');
  m.fillStyle = bg;
  m.fillRect(0, 0, c.width, c.height);
  for (const [x, y, r, a] of STARMAP.stars) {
    m.fillStyle = `rgba(255,255,255,${0.3 + a * 0.7})`;
    m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill();
  }
  // Nebula
  const neb = m.createRadialGradient(600, 160, 10, 600, 160, 260);
  neb.addColorStop(0, 'rgba(160,80,255,0.25)');
  neb.addColorStop(1, 'rgba(160,80,255,0)');
  m.fillStyle = neb;
  m.fillRect(0, 0, c.width, c.height);

  // Route
  m.setLineDash([6, 8]);
  m.lineWidth = 2;
  for (let i = 0; i < PLANETS.length - 1; i++) {
    const a = planetMapPos(i), b = planetMapPos(i + 1);
    m.strokeStyle = prog.unlocked.includes(PLANETS[i + 1].id) ? 'rgba(95,240,255,0.7)' : 'rgba(255,255,255,0.15)';
    m.beginPath(); m.moveTo(a.x, a.y); m.lineTo(b.x, b.y); m.stroke();
  }
  m.setLineDash([]);

  mapStops().forEach((pl, i) => {
    const { x, y } = stopPos(pl);
    const unlocked = onMap(pl);
    const r = pl.marble ? 15 : 34;
    if (i === STARMAP.sel) {
      m.strokeStyle = '#5ff0ff';
      m.lineWidth = 3;
      m.beginPath(); m.arc(x, y, r + 12 + Math.sin(performance.now() / 300) * 2, 0, TAU); m.stroke();
    }
    const g = m.createRadialGradient(x - 10, y - 10, 4, x, y, r);
    g.addColorStop(0, unlocked ? '#ffffff' : '#666');
    g.addColorStop(0.3, unlocked ? pl.color : '#444');
    g.addColorStop(1, unlocked ? shadeHex(pl.color, -0.7) : '#111');
    m.fillStyle = g;
    m.shadowColor = unlocked ? pl.color : 'transparent';
    m.shadowBlur = 25;
    m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill();
    m.shadowBlur = 0;
    if (pl.marble) { m.strokeStyle = 'rgba(255,255,255,0.85)'; m.lineWidth = 3.5; m.beginPath(); m.moveTo(x - 9, y + 7); m.bezierCurveTo(x - 1, y + 8, x + 1, y - 8, x + 9, y - 7); m.stroke(); }
    m.textAlign = 'center';
    m.font = '600 19px \'Barlow Condensed\', sans-serif';
    m.fillStyle = unlocked ? '#ffffff' : '#777';
    m.fillText(unlocked ? pl.name : '???', x, y + r + 22);
    m.font = '500 15px \'Barlow Condensed\', sans-serif';
    m.fillStyle = '#9fd6ff';
    m.fillText(unlocked ? '' : 'not yet', x, y + r + 38);
    if (pl.id === storyWorld()) { m.fillStyle = '#ffd98a'; m.font = '700 21px \'Barlow Condensed\', sans-serif'; m.fillText('Go here!', x, y - r - 22); }
    if (pl.id === G.planet.id) { m.fillStyle = '#f2c46d'; m.fillText('You are here', x, y - r - 22); }
  });

  const pl = mapStops()[STARMAP.sel];
  const unlocked = onMap(pl);
  const zones = ZONES.filter(z => z.planet === pl.id && !z.outpost);
  const tiers = zones.map(z => z.tier);
  $('starmap-info').innerHTML = pl.marble ? `<b style="color:${pl.color}">${pl.name}</b><br>${pl.desc}` : unlocked
    ? `<b style="color:${pl.color}">${pl.name}</b> · ${pl.id === 'verdant' ? 'nobody fights here' : [...new Set([WILD[Math.min(...tiers)], WILD[Math.max(...tiers)]])].join(' to ')}${pl.alwaysNight ? ` · ${pl.noDay || 'Eternal night'}` : ''}<br>${pl.desc}`
    : '<b>Unknown world</b><br>Follow the story to discover its coordinates.';
  const go = $('starmap-go');
  go.disabled = !unlocked || pl.id === G.planet.id;
  go.textContent = pl.id === G.planet.id ? 'You are here' : unlocked ? `Fly to ${pl.name} (${K('e')})` : 'Locked';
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
  $('shop-gold').textContent = `Your credits: ◈ ${prog.gold}`;
  // Every age sells what it can make. What it cannot make yet stands beside the counter, in a crate with Zara's mark on it.
  const late = era => z.planet !== 'pyra' && era !== undefined && era > ERA[z.planet];
  const weaponCard = id => {
    const w = WEAPONS[id], title = `${CLASS_ICONS[w.cls]} ${w.name}`, equipped = prog.equipped === id;
    return prog.weapons.includes(id) ? shopCard(title, w.desc, weaponStats(w), equipped ? 'Equipped' : 'Equip', `equip:${id}`, !equipped)
      : shopCard(title, w.desc, weaponStats(w), `Buy · ◈ ${asks(w.price)}`, `buy:${id}`, prog.gold >= asks(w.price));
  };
  const gadgetCard = id => {
    const gd = GADGETS[id], owned = prog.gadgets.includes(id);
    return shopCard(`${gd.icon} ${gd.name}`, gd.desc, `Recharge ${gd.cooldown}s · use with F`, owned ? 'Owned' : `Buy · ◈ ${asks(gd.price)}`, `gadget:${id}`, !owned && prog.gold >= asks(gd.price));
  };
  const cards = pick => z.shop.weapons.filter(id => late(MADE_IN[id]) === pick).map(weaponCard).join('') + (z.shop.gadgets || []).filter(id => late(GADGET_ERA[id]) === pick).map(gadgetCard).join('');
  const own = cards(false), crate = cards(true);
  let html = own && !storyFlag('unarmed') ? `<h3>On the counter</h3>${own}` : ''; if (storyFlag('unarmed')) html = '<p class="shop-crate">"Every sword I have is in a hand already. Medkits I can give you."</p>';
  if (crate && !storyFlag('unarmed')) html += `<h3>A locked crate, humming</h3><p class="shop-crate">Zara's mark is burnt into the lid. "Not from here. Not from now. Full price, my dear."</p>${crate}`;
  html += '<h3>Supplies</h3>';
  const full = prog.potions >= ECONOMY.maxPotions;
  html += shopCard('✚ Medkit', `Restores ${kitHeal()} HP. Press ${K('h')} to use. You have ${prog.potions}/${ECONOMY.maxPotions}.`, '',
    full ? 'Full' : `Buy · ◈ ${ECONOMY.potionPrice}`, 'potion', !full && prog.gold >= ECONOMY.potionPrice);
  if (z.shop.upgrades) {
    const lvl = prog.maxHpLevel;
    const price = asks(hpUpgradePrice());
    const maxed = lvl >= ECONOMY.hpUpgradeMax;
    html += shopCard(`${{ verdant: 'Hunter\'s Hide', kesh: 'Bronze Scales', nocturne: 'Warded Coat' }[z.planet] || 'Armor Plating'} (level ${lvl}/${ECONOMY.hpUpgradeMax})`, `+${PLAYER.hpPerLevel} max HP permanently.`, '',
      maxed ? 'Maxed' : `Buy · ◈ ${price}`, 'hp', !maxed && prog.gold >= price);
  }
  if (z.shop.purse) {
    html += shopCard('Encrypted Wallet', 'Thieves steal only half as many credits from you.', '',
      prog.purse ? 'Owned' : `Buy · ◈ ${ECONOMY.pursePrice}`, 'purse', !prog.purse && prog.gold >= ECONOMY.pursePrice);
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
  const steerLabel = () => { $('pause-steer').textContent = STEER === 'turn' ? `Steering: ${K('a')}/${K('d')} turn` : `Steering: ${K('a')}/${K('d')} sidestep`; };
  steerLabel();
  const followLabel = () => { $('pause-follow').textContent = `Camera follows you: ${CAMERA_FOLLOW ? 'on' : 'off'}`; };
  followLabel();
  $('pause-view').textContent = `View: ${CAMERA_MODES[localStorage.getItem(VIEW_KEY)] ? CAMERA_MODES[localStorage.getItem(VIEW_KEY)].label : CAMERA_MODES.shoulder.label}`;
  $('pause-view').onclick = cycleCamera;
  const lookLabel = () => { $('pause-look').textContent = `Mouse speed: ${Math.round(LOOK.speed * 100)}%`; };
  lookLabel();
  $('pause-look').onclick = () => { const v = [0.5, 0.75, 1, 1.35, 1.8], i = v.indexOf(LOOK.speed); LOOK.speed = v[(i + 1) % v.length]; localStorage.setItem(LOOK_KEY, LOOK.speed); lookLabel(); };
  const numbersLabel = () => { $('pause-numbers').textContent = `Numbers over a fight: ${NUMBERS.on ? 'on' : 'off'}`; };
  numbersLabel(); $('pause-numbers').onclick = () => { NUMBERS.on = !NUMBERS.on; localStorage.setItem(NUMBERS_KEY, NUMBERS.on ? '1' : '0'); if (!NUMBERS.on) R.floaters.length = 0; numbersLabel(); };
  const oddLabel = () => { $('pause-odd').textContent = `ARIA comments on odd things: ${G.prog && G.prog.anom && G.prog.anom.mute ? 'off' : 'on'}`; };
  $('pause-odd').onclick = () => { const a = anomState(G.prog); a.mute = a.mute ? 0 : 1; oddLabel(); saveGame(); }; UI_ODD.label = oddLabel;
  $('pause-follow').onclick = () => { toggleFollow(); followLabel(); };
  $('pause-steer').onclick = () => { toggleSteering(); steerLabel(); };
  applyQuality();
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
    const x = (e.clientX - rect.left) * (e.target.width / rect.width);
    const y = (e.clientY - rect.top) * (e.target.height / rect.height);
    mapStops().forEach((pl, i) => {
      const pos = stopPos(pl);
      if (dist(x, y, pos.x, pos.y) < (pl.marble ? 28 : 50)) { STARMAP.sel = i; renderStarMap(); sfx('ui', 0.5); }
    });
  });
}
