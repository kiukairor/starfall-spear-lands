// "Guide me" (R15): whoever plays for the wonder and not for the puzzle is led by the hand. On in every new game but one on Starbreaker, which offers it; off in the pause menu.
// The level (js/challenge.js) says how much a task gives way; this file only says what to do. Off, it is the quiet game: the task steps
// back into one line, the way shows when it is asked for.
//   guided()           is it on?
//   LEADS[id]          one small entry for a step of the story, each part may be left out:
//                      { now() the ONE next thing in at most ten plain words, its key among them · at() where: { x, y (pixels), label, look, go, close, high }
//                        done() what is done already: ['Dr. Oren', ...] · busy() true while the player waits or works at it, and needs no help · skip: false = never done for him }
//   leadNow(step)      line 1 of the card · leadPlace() line 2 · leadDone(step) line 3
//   stepLeads(dt)      no way made for 15 s: the line comes again · 40 s: the view turns there once and comes back (js/guide.js, leadOn) · 90 s: "Show me" on Y ·
//                      180 s: "Do it for me" on Y; never a talk and never a film
//   leadKey(k)         Y: to be guided (an old game is asked once, and again when it is stuck), show me, do it for me
// A step that is done for the player leaves the same save as one that was played: it goes the Captain's way (stepSkip in js/captain.js).

// The words of the card with their keys drawn as keys, like the E in the middle of the screen (js/ui.js, promptHtml). A key is what K() prints on this player's keyboard;
// a single "A" is a key only where the words use it as one ("Hold A", "A, D", "A and D steer"), else it is the little word. A number is a key only after "Press".
function keyCaps(text) {
  const keys = new Set([...'abcdefghijklmnopqrstuvwxyz'].map(k => K(k))), long = [' ', 'shift', 'tab', 'enter', 'escape'].map(k => K(k)), w = String(text).split(' '), bare = q => (q || '').replace(/[.,:;]+$/, ''), was = [];
  return w.map((q, i) => { const b = bare(q), prev = w[i - 1] || '', key = long.includes(b) || /^\d$/.test(b) && /^press$/i.test(prev) || keys.has(b) && (!/^[AI]$/.test(b) || /^(press|hold|holding|of|with)$/i.test(prev) || was[i - 1] && /,$/.test(prev) || prev === 'and' && was[i - 2] || w[i + 1] === 'and' && keys.has(bare(w[i + 2])) || /[.,]$/.test(q)); was[i] = key; return key ? `<kbd>${esc(b)}</kbd>${esc(q.slice(b.length))}` : esc(q); }).join(' ');
}
function setWords(el, text) { const t = 'k' + text; if (el._text !== t) { el.innerHTML = keyCaps(text); el._text = t; } } // beside setText of js/ui.js
const leadOfferHtml = () => `<kbd>${esc(K('y'))}</kbd>${esc(leadOffer().replace(/^./, c => c.toUpperCase()))}`;

const leadPx = () => (UIK > 1 ? 22 : clamp(window.innerHeight * 0.0135 + 11.4, 18.5, 25)) * UIK; // the second line of the card, for words that are drawn (js/watch.js); the same numbers as --lead2 in style.css
const LEADS = {}, LED = { key: '', t: 0, best: 1e9, offer: '', offerT: 0, showAt: -99 }; // t: seconds without any way made
const guided = () => !!G.prog && !!G.prog.guide;
const leadStep = () => goalStep(), leadOf = s => LEADS[s.id] || {};
const nearMark = (t, m) => !!t && dist(t.x, t.y, G.player.x, G.player.y) / PX < m;
const foeNear = (m, kind) => G.enemies.some(e => !e.dead && !e.sleeping && (!kind || e.type === ENEMY_TYPES[kind] || e.type.id === kind) && dist(e.x, e.y, G.player.x, G.player.y) / PX < m);

// What the card says for a step nobody wrote an entry for: by its kind.
function leadNow(s) {
  if (!guided() || G.prologue) return ''; const L = leadOf(s), e = K('e'), ship = `Press ${e} at the ship`, there = !/^(ship|travel)$/.test(s.type) && !/^r_/.test(s.id) && stepPlanet(s);
  if (there && there !== G.planet.id) return G.nearShip ? ship : 'Go back to your ship'; // flown away in the middle of a step: its own words speak of things that are not on this world
  const own = L.now && L.now(); if (own) return own; const t = questTarget();
  if (t && t.label === 'The Lumen' && s.type !== 'ship' && s.type !== 'circle' || t && /^Fly to /.test(t.label)) return G.nearShip ? ship : 'Go back to your ship';
  switch (s.type) {
    case 'talk': { const n = CHARACTERS[s.npc].name; return G.nearNpc && G.nearNpc.id === s.npc ? `Press ${e} to talk to ${n}` : `Go to ${n}`; }
    case 'kill': return foeNear(9) ? 'Click to hit the machines' : 'Follow the lights to the machines';
    case 'collect': return foeNear(9) ? 'Click to hit the machines' : t && t.item ? `Walk over the ${s.item.toLowerCase()}` : 'Follow the lights to the next machine';
    case 'reach': return `${trailSay()}`;
    case 'activate': return G.nearPoint ? `Press ${e}, and stay close` : 'Go to the mark';
    case 'boss': return foeNear(16, s.boss) ? `Click to hit. ${K('shift')} rolls away from red ground` : foeNear(7) ? 'Click to hit the one next to you' : `Go to ${ENEMY_TYPES[s.boss] ? ENEMY_TYPES[s.boss].name : 'the mark'}`;
    case 'ship': case 'travel': return G.nearShip ? ship : 'Go to the ship';
  }
  return '';
}
// What it looks like, where its name alone does not say it. The mark over it carries the name.
const LEAD_LOOKS = { 'Case 11': 'The spear behind glass', 'The calendar': 'The big board on the wall', 'The Keeper\'s Lamp': 'The lamp that stands alone', 'The Quiet Ring': 'The tall mushrooms with hoods', 'The red light': 'The hood that glows red', 'Its tail': 'The tail of the moss-back', 'Push him off!': 'The raider',
  Skid: 'The orange flag', 'Old Smoke': 'The truck with the chimneys', 'The Doorkeeper': 'The tall armour', 'The Dragon\'s Chair': 'The ledge in the rock', 'The Cinders': 'The round field' };
// Where it is, in metres and in words. Not for what is in the hand already.
function leadPlace(s) {
  if (!guided() || G.prologue || G.flight) return ''; const t = questTarget(); if (!t || !t.label || G.kart && !t.along) return ''; const d = dist(t.x, t.y, G.player.x, G.player.y) / PX, side = sideSay(t.x / PX, t.y / PX); if (d < 3 || G.nearNpc && G.nearNpc === talkOwed()) return ''; if (t.along) return `${t.label}: ${Math.max(10, Math.round(t.along / 10) * 10)}\u00a0metres along the wires`;
  const name = /^(Stand here|Here|In here|Down here)$/.test(t.label) ? 'The mark' : LEAD_LOOKS[t.label] || t.label.replace(/^Fly to .*/, 'The ship'); return t.look ? `${name} is ${side}` : `${name}: ${Math.round(d)}\u00a0metres, ${side}`;
}
const leadDone = s => { const L = leadOf(s), o = s.type === 'own' && OWN_STEPS[s.id]; return L.done ? L.done().filter(Boolean) : o && o.ticks ? o.ticks() : []; };

// Whom the task is waiting for: the one its mark stands on (js/game.js, updateZoneTracking). On every level, guided or not.
function talkOwed() { const s = !G.prologue && G.prog && currentStep(); if (!s || G.kart || s.type !== 'talk' && s.type !== 'own') return null; const p = G.player; if (/^e_(lamps|under)$/.test(s.id) && G.planet.id === 'earth') return earthJob ? null : npcsHere().find(n => JOB_IDS.some(q => EARTH_JOBS[q].who === n.id && jobOpen(q)) && dist(npcPos(n).x, npcPos(n).y, p.x, p.y) < 125) || null; /* in Limoges: whoever has a job, not a passer-by one could ask the way */ const t = questTarget(); return t && npcsHere().find(n => { const q = npcPos(n); return dist(q.x, q.y, t.x, t.y) < 30; }) || null; }

// Has the task something for the key E right here: the beam of the bell, the cloth, the back of the dragon? Then nobody who stands beside it is spoken to instead.
function handsOwed() { if (EJ.bell && EJ.bell.near) return true; const q = G.nearPlace, s = !G.prologue && G.prog && currentStep(); if (!q || q.kind !== 'odd' || q.text === 'ask the way' || !s || s.type !== 'own' || G.kart) return false; const t = questTarget(), p = G.player; return !!t && dist(t.x, t.y, p.x, p.y) < 280; }

// Starbreaker with the guide on: whoever is four minutes in the same task, or the same job of the town, gets its riddle as gentle as on Explorer: longer time at the drums, footprints that shine again, a longer grace at the ball. The fights stay as they are, and without the guide everything does.
const slowKey = () => currentStep().id + ':' + (earthJob || '');
const stepYields = () => !!G.prog && guided() && !G.trial && challenge() === CHALLENGE.breaker && LED.slow > 240 && LED.slowAt === slowKey() && !/^(v_queen|n_door|n_shade)$/.test(currentStep().id);

// Help for whoever makes no way.
function stepLeads(dt) {
  const L = LED; if (!G.prog || G.prologue || G.flight || G.cine || G.dialogue || G.modal || G.paused || hushed()) return; const s = leadStep(); if (s.type === 'done') { L.offer = ''; return; }
  if (L.slowAt !== slowKey()) { L.slowAt = slowKey(); L.slow = 0; } if (guided()) L.slow += dt;
  const t = questTarget(), p = G.player, d = t ? dist(t.x, t.y, p.x, p.y) / PX : 0, key = `${s.id}:${G.prog.story.count}:${guided() ? goalText(s) : ''}`, entry = leadOf(s), busy = !!(entry.busy && entry.busy()) || G.combatT > 0, drives = !!G.kart && Math.abs(G.kart.speed) > 60; // who drives and comes no nearer is stuck as well, only later
  if (key !== L.key) Object.assign(L, { key, t: 0, best: d, offer: '', showAt: -99 }); else if (d < L.best - 1.5) { L.best = d; L.t = 0; L.offer = ''; L.showAt = -99; } if (!busy) L.t += drives ? dt / 2 : dt;
  if (!guided()) { const ask = G.prog.guideAsk; L.offer = ask === 1 && G.time > 12 || ask && L.t > 60 ? 'guide' : L.offer === 'guide' && G.time < L.offerT ? 'guide' : ''; if (L.offer && ask === 1) { G.prog.guideAsk = 2; L.offerT = G.time + 20; toast(`${G.prog.playTime < 1200 ? 'Press' /* a new game on Starbreaker */ : 'New: press'} ${K('y')} to be guided. You are told what to do, and where.`, BONE, 9000); saveGame(); } return; } // an old game: asked once, and again whenever it is stuck
  if (s.type !== 'own' || !OWN_STEPS[s.id].leads) leadOn(dt, key, t, busy); L.offer = (L.t > (L.did === s.id ? 10 : 180) || leadJobLong(dt) || fallsHere() >= 3 /* in a fight the words change all the time and no clock of standing runs */) && leadCan(s) ? 'do' : L.t > 90 && L.t - L.showAt > 20 && t && lookMode() ? 'show' : '';
}
// A job of the town is played at the wheel, where no clock of standing still runs: after the third fall, or seven minutes in the same job, it is offered as well.
function leadJobLong(dt) { const j = G.planet.id === 'earth' && earthJob || ''; if (LED.job !== j) { LED.job = j; LED.jobT = 0; } if (!j) return false; LED.jobT += dt; return LED.jobT > 420 || ((earthProg().tries || {})[j] || 0) >= 3; }
const leadCan = s => leadOf(s).skip !== false && (!stepPlanet(s) || stepPlanet(s) === G.planet.id) /* from another world the Captain's way would leave this save */ && s.type !== 'talk' && s.type !== 'travel' && s.type !== 'ship' && !(s.type === 'own' && ownTalk(s)); // a talk and a flight are never taken away
const ownTalk = s => { const t = questTarget(); return !!t && Object.values(CHARACTERS).some(c => c.name === t.label); };
const leadOffer = () => ({ guide: 'be guided: what to do, and where', show: 'show me where it is', do: 'do it for me' })[LED.offer] || '';
function leadKey(k) {
  if (k === 'y' && G.flight && G.flight.offer && !G.paused && !G.modal) { sfx('ui'); G.flight.offer = false; insideSkip(G.flight); return true; } // js/inside.js
  if (k !== 'y' || !LED.offer || !G.running || G.paused || G.cine || G.dialogue || G.modal) return false; const o = LED.offer; LED.offer = ''; LED.offerT = 0; sfx('ui');
  if (o === 'guide') { setGuided(true); return true; } if (o === 'show') { LED.showAt = LED.t; const t = questTarget(); if (t) leadLook(t); return true; } LED.t = 0; LED.did = leadStep().id; /* a boss with several parts: the next one is offered soon */ stepSkip(); return true;
}
function setGuided(on) { G.prog.guide = on ? 1 : 0; G.prog.guideAsk = on ? 0 : 3; LED.key = ''; saveGame(); if (on) setGoal(false, 0.2); }
