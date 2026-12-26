// The break-in (Glacius, R12): the seven steps of the night in the Hall of Old Things, from the first walk through it to the way out.
// Rules of light and noise: js/lamplighters.js. The spyglass, the plan, the snowflakes: js/watch.js. The building: js/hall.js.
// Everything that lasts lives in the save, in chapterOf('glacius'):
//   look { spear, vault, wave } · glass (the spyglass) · plan · notes { walker, brann, dark, hen } · flakes (what Brann has not heard)
//   ends (nights that ended early) · night { on, coal, cup, grille, part } · said { line: 1 } · caught, by { walker, winder, sentry }
// Nobody is ever hurt here, nothing is ever lost, and being seen costs the walk back to the beginning of the part one had reached (partOf):
//   0 the Coal Door · 1 the far end of the Long Gallery · 2 the west end, near the cupboard · 3 the Ice Door, with the thief at the fuses
// HELP for whoever is shown out often (not on Starbreaker), every part of it told in one sentence: after 2 times by the same lamplighter
// that one walks slower and its way is on the plan (the one of the gallery calls in sick); after 4 ARIA says "Now" for every crossing
// (bkCrossing); after 6 the Ice Door stands open, and Captain Brann feels a draught.

const NL = { // the lines of DESIGN-R12, section 9.1, that belong to a moment and not to a step
  G09: ['aria', 'That is one of Mira\'s hens. She was in your yard this morning. Two hundred and sixty-four years ago.'],
  G10: ['brann', 'That hen was here before I was. Nobody argues with her. The lamplighters cannot take their eyes off her.'],
  G12: ['aria', 'Bread. Three hundred years old and still warm. Things near that vault do not get older.'],
  G13: ['aria', 'Spear, Homestead Age, maker unknown. It has your notch below the blade. Exactly your notch.'],
  G14: ['aria', 'Look down through the glass. One case. One card. One small light.'],
  G15: ['oren', 'You are not from this century. Is that a spear? A real one? Do not answer. Look at my lake first.'],
  G16: ['oren', 'It is not cold. It is three hundred years of the same second.'],
  G17: ['oren', 'Take my glass. Hold it still on a thing, and you see what the thing does. Most people only look.'],
  G18: ['aria', 'There is something under the ice. Large. Its eye is shut. It is in the middle of a breath.'],
  G19: ['aria', 'Forty metres of water, standing up. I am not going to raise my voice.'],
  G21: ['oren', 'So we borrow it. Quietly. Nobody is touched, nothing is broken, and I have something that weighs the same.'],
  G22: ['oren', 'Three things I do not know. How long that lamplighter stands with its back turned. Which door the Captain forgets. And what is eating my fuses.'],
  G23: ['aria', 'She wants us to rob her own museum. I like her.'],
  G25: ['aria', 'Six ticks with its back turned, at each end. Look at the floor. It has done that for three hundred years.'],
  G26: ['aria', 'He locked two. He looked at the third for a long time, and put the keys away.'],
  G27: ['brann', 'I am a careful man. I lock every door I remember.'],
  G28: ['aria', 'Two eyes in the fuse cupboard. Small. Green. Chewing.'],
  G29: ['aria', 'The lamp followed the hen the whole way across. It cannot help it.'],
  G30: ['oren', 'Six ticks. The Coal Door. And a fuse thief. Then we need the thief on our side.'],
  G32: ['aria', 'Keep still. It is licking your spear. That was a spark. I think that was a yes.'],
  G33: ['aria', 'It is on your shoulder. It weighs nothing.'],
  A3: ['aria', 'It is not from this century. I am not sure it is from any. Eleven freckles. I counted. I would have liked another number.'],
  G34: ['brann', 'You have found my fuse thief, and it likes you. Then I have not seen it. I see very little, some evenings.'],
  G35: ['oren', 'Second bell. In by the Coal Door. Behind the lamplighter, never in front. The thief on the fuses, the spear in the lock. Out the way you came.'],
  G36: ['brann', 'I shall be looking at the wave. I look at it every evening. It takes me as long as it takes.'],
  G38: ['aria', 'Out of the light. It has not seen you. It is thinking about it.'],
  G39: ['docent', 'The Hall is closed. This way, please.'],
  G40: ['brann', 'I heard nothing.'],
  G41: ['brann', 'I heard nothing twice.'],
  G42: ['brann', 'I have run out of ways to look away. Go to your ship. Try again at the next bell.'],
  G43: ['aria', 'Behind it all the way, and it never looked round. Three hundred years of not looking round.'],
  G44: ['aria', 'Wait for the hen. ... Now.'],
  G45: ['aria', 'He is in. Whistle when you want the dark. It will not last.'],
  G46: ['aria', 'An old lock. Older than the Hall. Try the spear. ... It fits. Of course it fits.'],
  B8: ['aria', 'Reserved. In my handwriting. I do not have hands.'],
  G48: ['oren', 'The globe down first. Then lift. Gently.'],
  G49: ['aria', 'That drop has been falling for three hundred years. ... That was not in the plan.'],
  G50: ['oren', 'The lamps. Every lamp in the Hall. It was holding those too. Leave by the great door. Somebody has left it open.'],
  G51: ['aria', 'They cannot see now. They can hear. Walk. Do not run until I say.'],
  G52: ['aria', 'He is glowing. Three hundred years of current in one small animal. Keep him behind you.'],
  G53: ['docent', 'Exhibits remain in the Hall.'],
  G54: ['aria', 'Now. Run.'],
  G55: ['aria', 'Turn round.'],
  G56: ['brann', 'I was looking at the wave. It appears to have gone. I shall have to file that.'],
  G57: ['oren', 'It moved. All of it. Nineteen years. ... What have we done to my museum?'],
  G58: ['aria', 'Look up, through the roof. The sky was waiting too.'],
  G59: ['docent', 'The Hall is open. There is less to keep.'],
  G60: ['oren', 'Your spear has its first rust this morning. I wrote the date beside it. A date. In this building.'],
  G61: ['aria', 'Ice that grew round a stopped moment, and learned to guard it alone. There is nothing left to guard. Be gentle, or stay away.'],
  G62: ['aria', 'It is going round the lake. Slowly. It has three hundred years of swimming to catch up on.'],
  G63: ['aria', 'We took this key by force, last time. This time I would like nobody to be touched.'],
  G64: ['aria', 'A snow globe, in a case marked Reserved. It is still snowing in there. Leave it.'],
  G65: ['aria', 'He is lying on the roof, and the snow is melting round him. Nobody tell the Captain.'],
  G66: ['docent', 'Please do not breathe on the exhibits. They have managed without.'],
  G67: ['brann', 'The lamplighter of the Long Gallery has called in sick. The first in three hundred years. I have filed it.'],
  G68: ['aria', 'It walks slower now. I have drawn its way on the plan.'],
  G69: ['aria', 'I can count their steps by now. Wait, and I will say when.'],
  G70: ['aria', 'Now.'],
  G71: ['brann', 'There is a draught. Somebody left the Ice Door open. I shall look into it in the morning.'],
  B10: ['brann', 'The loaf in Case 3 went stale this morning. Three hundred years it was fresh. The Hall is filing a complaint. I am the one who files it.'],
};

const BK = { world: null, step: '', t: 0, black: 0, cut: null, guest: null, bell: 0, stand: false, lock: 0, hold: 0, chew: 0, zap: '', thief: null, out: null, eye: null, str: 0, tick: 0, foot: {} };
const bkOn = () => !!G.prog && !!G.planet && G.planet.id === 'glacius';
const bkC = () => { const c = chapterOf('glacius'); c.look = c.look || {}; return c; }; // asked for before the first step has begun, too
const hallMe = () => ({ x: G.player.x / PX, z: G.player.y / PX });
const nearTo = (x, z, r) => Math.hypot(G.player.x / PX - x, G.player.y / PX - z) < r;
const nsay = (...ids) => remark(...ids.map(i => NL[i]));
function nOnce(...ids) { const s = bkC().said || (bkC().said = {}); if (s[ids[0]]) return false; for (const i of ids) s[i] = 1; nsay(...ids); return true; }
const ntell = id => { Voice.stop(); Voice.tell(...NL[id]); }; // now, whatever else is being said
const bkSnd = () => !!AUDIO.ctx && !!NATURE.out;
hallState = () => { if (!bkOn()) return 'visit'; const s = BK.step; return s === 'after' ? 'after' : s === 'g_out' ? 'out' : (s === 'g_night' || s === 'g_vault') && (bkC().night || {}).on ? 'night' : 'visit'; };

// ---------- The Captain and Dr. Oren walk ----------

const HP = { world: null, brann: null, oren: null };
function hpPut(id, x, z, a = 0) { HP[id] = { x, z, a, v: 0, path: [], then: null }; }
function hpGo(id, pts, v, then) { const q = HP[id] || (HP[id] = { x: HALL[id].x, z: HALL[id].z, a: 0, v: 0, path: [], then: null }); q.path = pts.map(p => p.slice()); q.pace = v; q.then = then || null; }
function stepHallFolk(dt) { for (const id of ['brann', 'oren']) { const q = HP[id]; if (!q) continue; const n = q.path[0]; if (!n) { q.v = 0; continue; } const dx = n[0] - q.x, dz = n[1] - q.z, d = Math.hypot(dx, dz), s = q.pace * dt; q.v = q.pace; q.a = Math.atan2(dz, dx); if (d <= s) { q.x = n[0]; q.z = n[1]; q.path.shift(); if (!q.path.length) { q.v = 0; const f = q.then; q.then = null; if (f) f(q); } } else { q.x += dx / d * s; q.z += dz / d * s; } } }
function hallPos(n) { const q = HP[n.id]; return q && HP.world === R.world && bkOn() ? { x: q.x * PX, y: q.z * PX } : null; }
const hallPace = id => (HP[id] && HP.world === R.world && bkOn() ? HP[id].v : 0);

// ---------- Black between two scenes, and the hero held for a moment ----------

function bkHold() { const p = G.player; p.moving = false; p.dashT = 0; p.kbx = p.kby = 0; p.bufDash = 0; }
function bkFree() { if (G.holdHero === bkHold) G.holdHero = null; }
function cutTo(fn, hold = 0.6, after) { BK.cut = { t: 0, fn, hold, after }; G.holdHero = bkHold; }
function stepCut(dt) { const C = BK.cut; if (!C) { BK.black = Math.max(0, BK.black - dt * 2); return; } C.t += dt; BK.black = C.t < 0.5 ? C.t / 0.5 : C.t < 0.5 + C.hold ? 1 : 1 - (C.t - 0.5 - C.hold) / 0.7; if (C.fn && C.t >= 0.5) { const f = C.fn; C.fn = null; f(); } if (C.t >= 1.2 + C.hold) { BK.cut = null; BK.black = 0; bkFree(); if (C.after) C.after(); } }
function heroPut(x, z, a, under = 0) { const p = G.player; Object.assign(p, { x: x * PX, y: z * PX, angle: a, under, lift: under ? stairY(z) : 0, kbx: 0, kby: 0, dashT: 0, atkT: -1 }); R.cam.yaw = a; LOOK.tilt = -0.02; R.cam.ready = false; toggleSneak(false); }
const bells = n => { if (bkSnd()) for (let i = 0; i < n; i++) { bell(174.6, 1.5, i * 2.1); bell(116.5, 0.9, i * 2.1); } };
const clunk = (k = 1) => { if (bkSnd()) { voice('triangle', 170, 70, 0.14, 0.24 * k, 0, 0, 0.003); hiss(0.05, 0.2 * k, 'bandpass', 2400, 1200, 0, 0, 1.4); voice('triangle', 120, 52, 0.2, 0.22 * k, 0.17, 0, 0.003); } };

// ---------- The thief on the shoulder ----------

const zapHas = () => buddyState().zap === 4;
function zapSit(where) { BK.zap = where; if (!where) { if (BD.mode === 'hall') { BD.mode = 'follow'; BD.z = 0; BD.vx = BD.vy = 0; } return; } const p = G.player; if (BD.mode !== 'hall') buddyTo('hall', p.x, p.y); BD.planet = G.planet.id; BD.world = R.world; if (where === 'cup') { BD.x = HALL.cupboard.x * PX; BD.y = (HALL.cupboard.z - 0.35) * PX; BD.z = 1.0; BD.a = Math.PI; } }
function stepZap(dt) {
  if (BD.mode !== 'hall' || !BK.zap) return; const p = G.player; BD.speed = 0; BD.want = 1;
  if (LW.quiet && BK.step !== 'g_out') { BD.soot = Math.min(0.72, (BD.soot || 0) + dt * 0.5); BD.sootT = 9; } else if (BD.soot > 0 && (BK.zap === 'shoulder' || BK.zap === 'cup')) BD.soot = Math.max(0, BD.soot - dt * 0.8); // out of the cupboard, and into the ashes: a white ball is no burglar
  if (BK.zap === 'shoulder') { const r = firstPerson() ? 0.62 : 0.21, side = firstPerson() ? -0.9 : -1.75; /* the left one: the camera looks over the right */ BD.x = p.x + Math.cos(p.angle + side) * r * PX; BD.y = p.y + Math.sin(p.angle + side) * r * PX; BD.z = (firstPerson() ? 0.95 : G.sneak ? 1.0 : 1.43) + (p.lift || 0); BD.a = Math.PI / 2 - p.angle; buddyClip('idle'); if (BK.step === 'g_out') BD.glow = Math.max(BD.glow, 3.4 + Math.sin(BK.t * 5) * 0.5); }
  else if (BK.zap === 'gone') { BD.x = HALL.cupboard.x * PX; BD.y = (HALL.cupboard.z - 0.35) * PX; BD.z = -9; }
  else if (BK.zap === 'cup') { buddyClip('idle'); BD.glow = HS.dark.lamps > 0 ? 3.6 : 1; }
}
// X, on the night of the break-in: he bites, and one part of the Hall goes dark. True: this whistle was his.
function nightWhistle(click) {
  if (!bkOn() || hallState() !== 'night' && hallState() !== 'out') return false; if (click) return true; // a stray click is not a whistle
  if (hallState() === 'out') { whistleTune(false); lwNoise(...Object.values(hallMe()), 1); return true; }
  if (BK.zap !== 'cup' || G.player.under) { whistleTune(false); mrrp(0.6); return true; }
  whistleTune(true); if (BK.chew > 0) { crunch(0.7); toast('He is still chewing.', '#c8ffe8', 2200, true); return true; }
  { const dark = lwLevel().dark + (LW.slow.sentry ? 4 : 0); BK.chew = dark + lwLevel().chew * (LW.slow.sentry ? 0.5 : 1); hallDark('lamps', dark); } BD.fluff = 1.5; sparkAt(BD.x, BD.y, 1.0, 1.2); darkSound(); return true;
}
const crunch = k => { if (bkSnd()) for (let i = 0; i < 3; i++) hiss(0.04, 0.09 * k, 'bandpass', 1900 + i * 300, 1100, i * 0.13, -0.3, 2); };
const darkSound = () => { if (bkSnd()) { voice('sine', 122, 38, 0.8, 0.2, 0, 0, 0.02); voice('sawtooth', 100, 30, 0.35, 0.05, 0, 0, 0.004); } };

// ---------- Seen ----------

function bkSeen(L) {
  if (BK.guest || BK.cut || BK.step !== 'g_night') return; BK.why = G.time - (BK.ran ?? -99) >= 7 ? 'lit' : BK.byLock ? 'lock' : 'ran'; BK.whyT = 40; /* what R says next time */ LW.guest = { L }; BK.guest = { L, t: 0, there: 0 }; G.holdHero = bkHold; toggleSneak(false); L.white = 1; L.hear = null; KN.say.length = 0; ntell('G39');
  if (bkSnd()) { voice('triangle', 392, 392, 1.4, 0.14, 0, 0, 0.01); voice('triangle', 294, 294, 1.8, 0.14, 0.32, 0, 0.01); }
}
function stepGuest(dt) { // it walks up, bows, and offers its arm
  const q = BK.guest; if (!q || BK.cut) return; const L = q.L, h = hallMe(), dx = h.x - L.x, dz = h.z - L.z, d = Math.hypot(dx, dz) || 1; q.t += dt; L.body = lwTurnTo(L.body, Math.atan2(dz, dx), dt * 5); L.a = L.body; L.on = Math.min(1, L.on + dt * 3); L.far += (Math.max(1.4, d) - L.far) * Math.min(1, dt * 5); L.tilt += (0 - L.tilt) * Math.min(1, dt * 4);
  if (d > 1.35 && q.t < 3.6 && !q.there) { const e = { x: (L.x + dx / d * 3.4 * dt) * PX, y: (L.z + dz / d * 3.4 * dt) * PX, r: 14 }; resolveCollision(e); L.x = e.x / PX; L.z = e.y / PX; L.walk = 2; L.step += dt * 2; return; }
  L.walk = 0; q.there += dt; L.bow = Math.sin(clamp(q.there / 1.6, 0, 1) * Math.PI); L.arm += ((q.there > 1.2 ? 0.8 : 0) - L.arm) * Math.min(1, dt * 5); L.white += (0.2 - L.white) * Math.min(1, dt * 3); if (q.there > 2.3) cutTo(shownOut, 0.5, afterShown);
}
function shownOut() { // to the beginning of its part of the Hall, and one more snowflake on a sleeve
  const c = bkC(), N = c.night, by = c.by || (c.by = {}), L = BK.guest && BK.guest.L; c.flakes = (c.flakes | 0) + 1; c.caught = (c.caught | 0) + 1; if (L) by[L.id] = (by[L.id] | 0) + 1; BK.guest = null; BK.lock = BK.squeal = 0; BK.chew = 0; bkHelp(c); lwSet('night'); clunk(0.7); if (c.said) delete c.said.G44; // whoever has to cross again hears again when
  if (kindly()) c.flakes = Math.min(c.flakes, lwLevel().flakes - 1); if (!bkFewSteps()) bkDoorstep(N); if (kindly()) LW.safe = G.time + 4; saveGame();
}
// On Stargazer and Explorer one is shown back a few steps only: to the last place on one's way where no lamp comes for a while.
function bkCrumb(dt) { if ((BK.crumbT = (BK.crumbT || 0) - dt) > 0) return; BK.crumbT = 0.4; const h = hallMe(), W = BK.way || (BK.way = []), l = W[W.length - 1]; if (!inHallNow() || G.player.under || LW.list.some(L => L.sus > 0) || l && Math.hypot(l.x - h.x, l.z - h.z) < 0.8) return; W.push(h); if (W.length > 60) W.shift(); }
function bkStays(q, s) { for (let t = 0; t <= s; t += 0.5) for (const L of LW.list) { if (L.off) continue; const o = lwPlan(L.id, LW.t + t, lwSoon); o.id = L.id; o.on = 1; o.off = o.blind = false; o.far = lwReach(o, o.a, o.far); if (lwLit(o, q.x, q.z, false) || Math.hypot(o.x - q.x, o.z - q.z) < 1.8) return false; } return true; }
function bkFewSteps() {
  if (!kindly()) return false; const h = hallMe(), W = BK.way || []; for (let i = W.length - 1; i >= 0; i--) if (Math.hypot(W[i].x - h.x, W[i].z - h.z) > 3 && bkStays(W[i], 8)) { const q = W[i]; BK.way = W.slice(0, i + 1); lwSet('night'); heroPut(q.x, q.z, Math.atan2(h.z - q.z, h.x - q.x)); return true; } return false;
}
// How far one has come. The dark cannot take that away again.
const partOf = N => (N.cup ? 3 : Math.max(N.part | 0, N.draught ? 2 : 0));
function bkReached() { const c = bkC(), N = c.night, h = hallMe(), n = h.z < 27 && h.x < 73.6 ? 1 : h.z > 39.5 && h.x < 76 || h.x < 63.6 && h.z > 27 ? 2 : 0; if (inHallNow() && n > (N.part | 0)) { N.part = n; saveGame(); } }
function bkHelp(c) { lwHelp(c.caught | 0, c.by); if (lwLevel() !== LW_LEVEL.breaker && c.caught >= 6 && c.night && !c.night.cup) { c.night.draught = 1; } }
// Where one stands then, and at which tick: soon after comes the moment in which one can go on.
function bkDoorstep(N) {
  const n = partOf(N), at = t => { const all = LW_ROUND * 2; LW.t = (Math.floor(LW.t / all) + 1) * all + t; lwSet('night'); }; if (N.draught) hallDoor('ice', true);
  if (n === 3 || n === 2 && N.draught) { at(78); hallDoor('ice', true); heroPut(58, 51.2, -Math.PI / 2); hpPut('brann', 56.4, 48.7, -0.5); } // outside the Ice Door; he looks past it
  else if (n === 2) { at(60); heroPut(61.6, 43.4, 0.45); }
  else if (n === 1) { at(40.6); heroPut(70.7, 25.2, Math.PI / 2); } // it faces the wall, and the hen is on her way
  else { at(76); if (N.coal) { heroPut(118, 14.6, Math.PI / 2); hpPut('brann', 121.6, 12.8, Math.PI); } else { heroPut(131.6, 33.6, -Math.PI / 2); hpPut('brann', 133.4, 36.4, Math.PI); } }
}
// One sentence for one kind of help, and only one at a time: the next is said the next time.
function helpSays(c) {
  const s = c.said || (c.said = {}), N = c.night, b = c.by || {}; if (lwLevel() === LW_LEVEL.breaker) return false;
  return N.draught && !N.cup && nOnce('G71') || (LW.slow.winder && b.winder >= 2 || LW.slow.sentry && b.sentry >= 2) && !s['slow' + (LW.slow.winder ? 'w' : '') + (LW.slow.sentry ? 's' : '')] && (s['slow' + (LW.slow.winder ? 'w' : '') + (LW.slow.sentry ? 's' : '')] = 1, WT.big = 6, nsay('G68'), true) || LW.help > 0 && !inHallNow() && nOnce('G67');
}
function afterShown() {
  if (kindly()) { LW.safe = G.time + 2; BK.sawT = G.time + 3.5; setGoal(false, 0); }
  BK.mute = G.time + 5.5; /* what is told now is told to its end, before any "Now" */ const c = bkC(), V = lwLevel(), n = c.flakes | 0, tired = V === LW_LEVEL.breaker && c.caught % 5 === 0; if (n < V.flakes) { if (!helpSays(c) && n < 3 && !inHallNow()) nsay(n === 1 ? 'G40' : 'G41'); if (tired) bkEasier(c); else setGoal(false, 1); return; }
  playDialogue([NL.G42], () => cutTo(() => { c.flakes = 0; c.ends = (c.ends | 0) + 1; nightFalls(c); bells(2); bkDoorstep(c.night); saveGame(); }, 1.6, () => { BK.mute = G.time + 5.5; helpSays(c); if (tired) bkEasier(c); else setGoal(true, 1.5); }));
}
// Starbreaker gives nothing away: after every fifth time one is told what gave one away, and offered an easier level.
function bkEasier(c) {
  if (typeof showModal !== 'function') return; const why = BK.why === 'lock' ? 'They heard the lock. In the dark nobody looks at it.' : BK.why === 'ran' ? 'They heard you run. Whoever walks is never heard.' : 'You stood in the light. Watch where each lamp looks, and count: every round lasts as long as the last.';
  showModal('Shown out again', why + ' This is a hard one. You can make it easier.', 'Try again', () => { bkHelp(c); lwSet('night'); bkDoorstep(c.night); setGoal(false, 0.5); });
  const was = G.prog.falls; G.prog.falls = { step: G.prog.story.step, n: 9 }; offerEasier(); G.prog.falls = was; const b = $('modal-easier'); if (!b.classList.contains('hidden')) b.textContent = 'Make it easier';
}
function nightFalls(c) { // the doors, the lamps, and who stands where
  BK.way = []; hallHours(true); hallDoor('coal', !!c.night.coal); hallDoor('ice', !!c.night.cup); hallDoor('grille', !!c.night.grille); LW.mercy = Math.min(lwLevel() === LW_LEVEL.breaker ? 0.3 : 1, (c.ends | 0) * 0.25);
  bkHelp(c); LW.t = (Math.floor(LW.t / LW_ROUND / 2) + 1) * LW_ROUND * 2 + 62; LW.quiet = true; LW.on = { echo: bkEcho, seen: bkSeen, near: () => nOnce('G38'), heard: L => bkHeard(L), hand: bkHand }; lwSet('night'); BK.guest = null; BK.lock = 0; BK.chew = 0; BK.ran = -99; if (c.night.cup) zapSit('cup'); else if (zapHas()) zapSit('shoulder'); hpPut('oren', 88, 35.2, -Math.PI / 2); hpPut('brann', 129.8, 28.6, 0); hpGo('brann', [[132.4, 31.6], [134, 38.4]], 1.5, q => { q.a = Math.PI; });
}
// The first steps of a run: how loud they are in here. After that they are heard.
function bkEcho() { const n = Math.floor(BK.t * 5); if (BK.echo !== n && bkSnd()) { BK.echo = n; voice('triangle', 210, 96, 0.16, 0.16, 0, 0, 0.003); hiss(0.3, 0.06, 'bandpass', 700, 420, 0.09, 0, 1.2); hiss(0.4, 0.03, 'bandpass', 600, 380, 0.26, 0, 1.2); } if (BK.echoT > BK.t || BK.step !== 'g_night') return; BK.echoT = BK.t + 45; toast('My steps echo through the whole Hall. Slower.', '#fff', 3200, true); }
const bkHeard = L => { BK.ran = G.time; BK.byLock = G.time - (BK.lockAt ?? -99) < 0.3; const h = hallMe(), d = Math.hypot(L.x - h.x, L.z - h.z), k = clamp(1.3 - d / 14, 0.2, 1); if (bkSnd()) { voice('sawtooth', 330, 190, 0.22, 0.05 * k, 0, bkPan(L), 0.02); voice('triangle', 880, 860, 0.3, 0.05 * k, 0.1, bkPan(L), 0.01); } };
function bkPan(L) { const h = hallMe(), a = Math.atan2(L.z - h.z, L.x - h.x) - R.cam.yaw; return clamp(Math.sin(a) * 0.8, -0.8, 0.8); }

// A locked door answers. Whoever tries every handle hears that it is locked, and at night the way in is said once more.
function tryDoors(s) {
  if (s !== 'g_night' && s !== 'g_out' && nearTo(66.4, 45, 1.7) && !G.nearNpc && !G.nearPlace && !BK.guest && !BK.cut) { bkUse({ kind: 'odd', text: 'try the fuse cupboard', use: () => { rattle(); toast('Locked.', '#ece4d0', 1800, true); } }); return; }
  if (G.nearNpc || G.nearPlace || G.player.under || BK.guest || BK.cut || BK.out && s === 'g_out') return; const h = hallMe();
  for (const id of ['great', 'ice', 'coal', 'grille']) { const D = HALL.doors[id]; if (hallOpen(id)) continue; const z = D.along === 'z', u = z ? h.x - D.x : h.z - D.z, v = z ? h.z - D.z : h.x - D.x; if (Math.abs(u) > 1.6 || Math.abs(v) > D.w / 2 + 0.5) continue;
    bkUse({ kind: 'odd', text: id === 'grille' ? 'try the grille' : 'try the door', use: () => { rattle(); toast('Locked.', '#ece4d0', 1800, true); if (LW.quiet) { GUIDE.want = null; setGoal(false, 0.7); } } }); return; }
}
const rattle = () => { if (bkSnd()) for (let i = 0; i < 3; i++) { voice('triangle', 150 - i * 12, 74, 0.07, 0.17, i * 0.15, 0, 0.003); hiss(0.05, 0.11, 'bandpass', 1500 + i * 160, 900, i * 0.15 + 0.01, 0, 2); } };

// ---------- The seven steps ----------

const SIGHT_SAYS = { spear: ['G13'], vault: ['G14'], wave: [] };
const WAY_TO_ICE = [[122, 32], [117.5, 30], [66, 30], [63, 31], [58.4, 36], [58.2, 45.4]], WAY_TO_COAL = [[58.4, 36], [63, 31], [66, 30], [112, 29.5], [116, 29], [116, 24], [118, 19.1]], WAY_HOME = [[116, 23], [116, 29], [119, 31.6], [122, 32], [124.8, 29.6]];
const bkDated = () => !!(G.prog.anom && G.prog.anom.date) || storyOver(); // the calendar by the door has been read, and the hen is here
const inHallNow = () => { const h = hallMe(); return h.x < 126.5 && h.x > 56.8 && h.z > 17.5 && h.z < 46.6; };
// In the closed Hall no light lies on the floor that is not a lamp: the way there is pale. On Starbreaker it only shows for a few seconds when it is asked for (R).
function bkTrail() { const L = TRAIL.looks.glacius; BK.gold = BK.gold || L.color; L.color = LW.quiet ? (ledHere() ? '#a9c2e6' : '#6f8fb8') : BK.gold; }
const bkDim = () => lwQuiet() && !ledHere() && !(GUIDE.flash > 0);
const spotAt = (x, z, label = 'Stand here') => Object.assign(at2({ x, z }, label), { close: 1 }); // a place to stand on: its name stays until one is there
const underAt = (x, z, label) => Object.assign(at2({ x, z }, label), { look: 1, high: (z < HALL.stair.z1 ? HALL.vault.y : stairY(z)) + 1.9 }); // in the vault and on its stair no trail lies
const NIGHT = {
  g_look: {
    begin(c) { c.look = c.look || {}; if (chapterLater('glacius')) nOnce('G63'); BK.lakeT = 0; },
    step(dt, c) {
      if (nearTo(HALL.look.loaf.x, HALL.look.loaf.z, 2.4)) nOnce('G12');
      for (const k of ['spear', 'vault']) if (!c.look[k] && nearTo(HALL.look[k].x, HALL.look[k].z, 2.7)) { c.look[k] = 1; sfx('ui', 0.7); nOnce(...SIGHT_SAYS[k]); setGoal(false, 2.5); saveGame(); } // it counts at once, also while somebody is speaking; what ARIA has to say about it waits its turn
      const o = HP.oren || HALL.oren; if (c.glass && !c.look.met) c.glass = 0; /* a game that was closed while Dr. Oren spoke (until v0.22.2 it had the glass and never heard what it is for): he says it now */
      if (!c.glass && nearTo(o.x, o.z, 4.2) && !G.combatT) playDialogue([NL.G15, NL.G16, NL.G17], () => { c.glass = c.look.met = 1; sfx('chest'); banner('Dr. Oren\'s spyglass', `Hold the right mouse button, or ${K('q')}`); setGoal(false, 3.4); saveGame(); });
      else if (!c.glass && (hallMe().x < 61 || hallMe().x < 72 && focusing())) { if ((BK.noGlass = (BK.noGlass || 0) + dt) > 1.2 && G.time > (BK.noGlassAt || 0)) { BK.noGlassAt = G.time + 40; toast(`Dr. Oren has a glass for the wave. She is ${sideSay(o.x, o.z)}.`, BONE, 4500); } } else BK.noGlass = 0;
      if (c.look.spear && c.look.vault && c.look.wave && bkDated() && !remarksBusy()) chapterMark('g_look');
    },
    // One thing after the other, and each by its name: first Dr. Oren, then the wave. Of the rest the nearest comes first, and stays first until it has been seen; whatever one walks past before its turn counts.
    next(c) { const L = c.look, open = [!L.spear && 'spear', !L.vault && 'vault'].filter(Boolean); if (!L.wave) return c.glass ? 'wave' : 'oren'; if (!open.length) return bkDated() ? '' : 'date'; if (!open.includes(BK.next)) { const h = hallMe(), d = k => Math.hypot(HALL.look[k].x - h.x, HALL.look[k].z - h.z); BK.next = open.sort((a, b) => d(a) - d(b))[0]; } return BK.next; },
    now: c => ({ spear: 'Go to Case 11, in the Long Gallery', vault: 'Go to the glass in the floor of the Hall', oren: 'Go to Dr. Oren, at the big window', wave: hallMe().x < 70 ? `Hold ${K('q')} and look at the wave` : 'Go to the big window', date: 'Go to the calendar, by the great door' })[NIGHT.g_look.next(c)] || (ledHere() ? 'Listen to ARIA' : ''),
    at(c) { const n = NIGHT.g_look.next(c), h = hallMe(); if (n === 'date') return nearTo(124, 31, 3) ? null : at2({ x: 124, z: 31 }, 'The calendar'); if (n === 'oren') return at2(HP.oren || HALL.oren, 'Dr. Oren'); if (n === 'wave') return h.x < 70 ? Object.assign(at2({ x: 20, z: 32 }, 'The wave'), { look: 1 }) : at2({ x: 59, z: 32 }, 'The big window'); return n ? at2(HALL.look[n], n === 'spear' ? 'Case 11' : 'The glass in the floor') : null; },
    hint: c => ({ spear: 'Walk up close to the spear', vault: 'Walk up to it and look down', oren: 'She has something for you', wave: hallMe().x < 70 ? 'The right mouse button does the same' : '', date: 'Walk up close to it' })[NIGHT.g_look.next(c)] || '',
    ticks: c => [c.look.spear && 'Case 11', c.look.vault && 'The glass in the floor', c.look.met && 'Dr. Oren', c.look.wave && 'The wave'],
    talk(id, c) { if (id !== 'oren' || !c.look.met || c.look.wave) return false; playDialogue([NL.G17]); return true; },
    left(c) { c.look = { spear: 1, vault: 1, wave: 1, met: 1 }; c.glass = 1; },
  },
  g_plan: {
    begin() { const o = HP.oren || HALL.oren; if (Math.hypot(o.x - HALL.orenPlan.x, o.z - HALL.orenPlan.z) > 2) { if (nearTo(o.x, o.z, 40)) hpGo('oren', [[66, 33.6], [108.5, 34.2], [HALL.orenPlan.x, HALL.orenPlan.z]], 3, q => { q.a = -Math.PI / 2; }); else hpPut('oren', HALL.orenPlan.x, HALL.orenPlan.z, -Math.PI / 2); } },
    now: () => (!ledHere() ? '' : (q => (nearTo(q.x, q.z, 2) ? `Press ${K('e')} to talk to Dr. Oren` : 'Go to Dr. Oren, at the model of the Hall'))(HP.oren || HALL.orenPlan)), step() {}, at: () => at2(HP.oren || HALL.orenPlan, 'Dr. Oren'), hint: () => ledHere() ? '' : `Walk to the model of the Hall with Dr. Oren, then press ${K('e')}`,
    talk(id, c) { if (id !== 'oren') return false; const o = HP.oren; if (o && o.path.length) { o.path.length = 0; o.v = 0; } playDialogue([NL.G21, NL.G22, NL.G23], () => { c.plan = 1; sfx('gold'); chapterMark('g_plan'); }); return true; },
    left(c) { c.plan = 1; },
  },
  g_watch: {
    begin(c) { c.notes = c.notes || {}; bkCount(c); BK.bell = 14; BK.planned = 0; BK.rounds = 0; BK.lead = 0; LW.show = 0; BK.stand = false; if (HP.brann) HP.brann.path.length = 0; },
    step(dt, c) {
      watchLead(dt); if (wtHard() && !hallNote('brann') && (BK.bell -= dt) <= 0) { BK.bell = 1e9; brannRound(); }
      if (nearTo(118, 19, 3) && HP.brann && BK.stand) { /* he does not mind company */ }
      if (hallNote('walker') && hallNote('brann') && hallNote('dark') && !remarksBusy()) { if (!BK.planned) { BK.planned = 1; nsay('G30'); } else { BK.planned = 0; chapterMark('g_watch'); } } // first Oren's plan, then what to do for it
    },
    // One after the other here, too. (Whatever is seen before its turn counts all the same.)
    next: () => ['walker', 'dark', 'brann'].find(k => !hallNote(k)) || '',
    now: () => watchNow() || ({ walker: 'Watch the lamplighter in the Long Gallery', dark: 'Watch the fuse cupboard in the Lamp Room', brann: 'Watch Captain Brann at the Coal Door' })[NIGHT.g_watch.next()] || '',
    // The name stands on the thing itself and stays there; the lights on the floor lead to where one sees it well.
    at() { const n = NIGHT.g_watch.next(), w = WATCH.find(q => q.id === n), q = w && w.at(), g = WATCH_FROM[n]; if (q && ledHere() && !watchThere(n)) return spotAt(g[0], g[1]); return q ? Object.assign(at2(q, w.name), { look: 1, go: watchThere(n) ? null : at2({ x: n === 'walker' ? clamp(q.x, 74, 110) : g[0], z: g[1] }) }) : null; },
    hint: () => { const n = NIGHT.g_watch.next(), w = WATCH.find(q => q.id === n), q = K('q'); if (!w) return ''; if (ledHere()) return watchThere(n) ? (w.live() ? 'The right mouse button does the same' : '') : { walker: 'The Long Gallery is on the north side of the Hall', dark: 'The Lamp Room is on the south side of the Hall', brann: 'The Coal Door is at the east end of the Long Gallery' }[n]; if (watchThere(n) && w.live()) return `Now. Hold ${q} on ${{ walker: 'it', dark: 'the cupboard', brann: 'him' }[n]}`; const there = watchThere(n);
      return { walker: there ? `${watchSoon(n) ? 'Soon' : 'At the end of the gallery'} it stands still and faces the wall. Then hold ${q} on it` : 'In the Long Gallery, on the north side of the Hall. The lamplighter walks up and down there',
        dark: there ? `The lamps go out soon. Stay here. Then hold ${q} on the cupboard` : 'In the Lamp Room, on the south side of the Hall, at the far end. Go near the cupboard',
        brann: there ? `${watchSoon(n) ? 'He is on his way' : 'He locks the other doors first'}. Stay here. When he stands before the Coal Door, hold ${q} on him` : 'At the east end of the Long Gallery. Go near the Coal Door' }[n]; },
    ticks: () => [hallNote('walker') && 'The lamplighter', hallNote('dark') && 'The fuse cupboard', hallNote('brann') && 'Captain Brann'],
    talk(id, c) { if (id === 'brann' && hallNote('brann')) { playDialogue([NL.G27]); return true; } return false; },
    left(c) { c.plan = 1; c.notes = Object.assign({ walker: 1, brann: 1, dark: 1 }, c.notes); hallHours(false); BK.stand = false; hpPut('brann', HALL.brann.x, HALL.brann.z, 0); HP.brann.path = []; },
  },
  g_thief: {
    begin() { BK.thief = null; hallHours(false); if (HP.brann && HP.brann.path.length === 0 && !nearTo(HP.brann.x, HP.brann.z, 25)) hpPut('brann', HALL.brann.x, HALL.brann.z, 0); }, step: stepThief,
    now: () => { const T = BK.thief; if (ledHere()) return !T ? (nearTo(101, 45, 3) ? `Press ${K('e')} to lay the spear down` : 'Go to the Keeper\'s Lamp') : nearTo(T.x, T.z, 2.4) ? 'Leave the spear there. Go to the mark' : 'Stand still and wait'; return !T ? 'Lay the spear down at the Keeper\'s Lamp' : nearTo(T.x, T.z, 2.4) ? 'Step back from the spear' : 'Keep still'; },
    ticks: () => [BK.thief && 'The spear is on the floor', BK.thief && !nearTo(BK.thief.x, BK.thief.z, 2.4) && 'Stepped back'],
    at: () => (BK.thief && ledHere() ? spotAt(BK.thief.x + (BK.thief.x > 101.3 ? -4.2 : 4.2), 45.2) /* 2.4 m are enough: whoever stops a step too early stands well, too. The mark stays there: it jumped back onto the spear and drew people in again */ : BK.thief ? Object.assign(at2(BK.thief, 'Your spear'), { look: 1 }) : at2({ x: 101, z: 45.2 }, 'The Keeper\'s Lamp')),
    hint: () => (ledHere() ? (BK.thief ? '' : nearTo(101, 45, 3) ? '' : 'It stands at the east end of the Lamp Room') : !BK.thief ? `At the Keeper's Lamp, press ${K('e')} to lay the spear down` : nearTo(BK.thief.x, BK.thief.z, 2.4) ? 'Three steps back are enough' : BK.thief.fled ? 'That was too quick. Stand still again, and wait' : !G.sneak ? `Do not walk, and wait. ${K('v')} to crouch down: then it goes faster` : 'Do not walk. Wait'),
    left() { buddyState().zap = 4; BK.thief = null; bkBare(false); if (BK.spear) BK.spear.visible = false; zapSit('shoulder'); },
  },
  g_night: {
    now: c => { const N = c.night || {}, k = nightNow(c, N); if (k) return k; return !N.on ? 'Meet Dr. Oren at the model of the Hall' : G.player.under || N.grille && inHallNow() ? 'Down the stair to the vault' : lwLevel() === LW_LEVEL.breaker ? (inHallNow() ? 'Reach the vault' : N.cup || N.draught ? 'In by the Ice Door. Reach the vault' : '') : !inHallNow() ? (N.cup || N.draught ? 'In by the Ice Door' : N.coal ? 'In by the Coal Door' : 'Round the corner to the Coal Door') : N.cup ? (nearTo(92, 45.6, 5) ? 'Make it dark, then open the grille' : 'Go to the grille') : hallMe().z < 25.4 && hallMe().x > 74 ? 'Go to the far end of the Long Gallery' : 'Go to the fuse cupboard'; },
    ticks: c => { const N = c.night || {}; return N.on ? [N.coal && 'The Coal Door', N.cup && 'The fuse cupboard', N.grille && 'The grille'] : []; }, // what lies behind one is not a task any more
    begin(c) { c.night = c.night || {}; if (!zapHas()) buddyState().zap = 4; BK.lock = 0; GUIDE.want = { speak: false }; if (c.night.on) { nightFalls(c); bkDoorstep(c.night); GUIDE.want = { speak: true }; return; } zapSit('shoulder'); const o = HP.oren; if (!o || Math.hypot(o.x - HALL.orenPlan.x, o.z - HALL.orenPlan.z) > 3) hpPut('oren', HALL.orenPlan.x, HALL.orenPlan.z, -Math.PI / 2); },
    step: stepNightWay,
    at(c) {
      if (bkDim()) return null; const N = c.night || {}, h = hallMe(); if (!N.on) return at2(HP.oren || HALL.orenPlan, 'Dr. Oren'); if (G.player.under) return ledHere() ? underAt(HALL.stair.x, HALL.stair.z1, 'Down here') : null; if (!N.cup && !N.draught && !inHallNow()) return ledHere() && N.coal && nearTo(118, 15.4, 5) ? Object.assign(spotAt(118, 19.8, 'In here'), { high: 1 }) /* no lights here: a door is too narrow for them, they led round the house to another one */ : h.x > 126 && h.z > 17.5 ? { x: 132.6 * PX, y: 14.6 * PX, label: 'Round the corner' } : ledHere() ? spotAt(118, 16.1, 'The Coal Door') : { x: 118 * PX, y: 15.4 * PX, label: 'The Coal Door' }; /* seen from the terrace that name stood on another, black door */ if (!ledHere()) return null; // on the hardest level the plan is all there is
      if (N.grille && inHallNow() && ledHere()) return Math.abs(h.x - HALL.stair.x) < 0.75 && h.z > 44 ? underAt(HALL.stair.x, 40.5, 'Down here') : spotAt(HALL.stair.x, 45.6, 'The stair'); if (N.grille && inHallNow()) return { x: HALL.stair.x * PX, y: 43 * PX, label: 'The stair' }; if (N.cup || N.draught && !inHallNow()) return !inHallNow() ? ledHere() && nearTo(58, 48.4, 4) ? Object.assign(spotAt(58.4, 44.6, 'In here'), { high: 1 }) : { x: 58 * PX, y: 48.4 * PX, label: 'The Ice Door' } : at2(HALL.grille, 'The grille'); if (h.z < 25 && h.x > 74) return { x: 71 * PX, y: 23.2 * PX, label: 'The far end' }; return at2({ x: 66.6, z: 45.1 }, 'The fuse cupboard');
    },
    hint(c) { if (ledHere()) { const N = c.night || {}; return N.on && BK.whyT > 0 && BK.why && !G.player.under ? (BK.why === 'lock' ? 'They heard the lock. First make it dark' : 'The lamp saw you. Stay behind the lamps') : ''; }
      const N = c.night || {}, h = hallMe(), n = N.on ? partOf(N) : 0, told = N.on && BK.why && BK.whyT > 0 && !G.player.under, ran = told && BK.why === 'ran' && !N.grille, door = N.draught || n === 3 ? 'In by the Ice Door, it is open' : N.coal ? 'In by the Coal Door again' : 'In by the Coal Door, round the corner';
      if (told && BK.why === 'lit') return `You stood in the light. Stay behind the lamps, or behind something. ${!inHallNow() ? door : n === 1 ? 'You are back at the far end: wait, then cross' : n === 2 && !N.cup ? 'You are back at the west end: the fuse cupboard is near' : 'From shelf to shelf to the grille'}`; if (told && BK.why === 'lock' && !N.grille) return N.cup ? `It heard the lock. ${K('x')} first, for the dark. Then hold ${K('e')} at the grille` : `It heard the lock. That takes the dark. ${inHallNow() ? 'First to the fuse cupboard, at the west end' : door}`; if (ran) return `It heard you run. Walk, and they hear nothing. ${!inHallNow() ? door : N.cup ? 'From shelf to shelf to the grille' : h.z < 25.4 && h.x > 74 ? (LW.help ? 'On to the far end of the gallery' : 'Stay behind the lamplighter') : 'To the fuse cupboard'}`; return !N.on ? 'First to Dr. Oren, at the model of the Hall' : G.player.under ? 'Down the stair' : !inHallNow() && !N.cup ? (N.draught ? 'The Ice Door is open: in by the Ice Door' : N.coal ? 'In by the Coal Door' : 'Round the corner of the Hall, through the snow, to the Coal Door') : N.grille ? (inHallNow() ? 'Down the stair, behind the open grille' : 'In by the Ice Door. The grille is open: down the stair') : N.cup ? (nearTo(92, 45.6, 5) ? `${K('x')} makes it dark. Then hold ${K('e')} at the grille` : c.caught >= 4 && lwLevel() !== LW_LEVEL.breaker && inHallNow() ? `Between the shelves, wait. When ARIA says "Now", press ${K('x')} and walk to the grille` : `From shelf to shelf to the grille, when the lamp looks away. ${K('x')} makes it dark`) : h.z < 25.4 ? (h.x > 74 ? (LW.help ? 'Nobody walks the Long Gallery tonight. On to the far end' : 'Walk behind the lamplighter, never in front. Stay out of the light') : c.caught >= 4 && lwLevel() !== LW_LEVEL.breaker ? 'Wait at the edge of the nave. When ARIA says "Now", cross' : LW.slow.winder && lwMod(LW.t - LW_WIND.from, LW_ROUND * 2) > LW_WIND.ticks + 1 ? 'Look for the lamp in the nave. When it is far away, cross' : 'Wait until the hen walks through the light. Then cross') : nearTo(66.4, 45, 4) ? `Press ${K('e')} at the fuse cupboard` : 'To the fuse cupboard, at the end of the Lamp Room'; },
    left(c) { c.night = { on: 1, coal: 1, cup: 1, grille: 1 }; buddyState().zap = 4; nightFalls(c); vaultPut(); },
  },
  g_vault: {
    begin(c) { c.night = Object.assign(c.night || {}, { on: 1, coal: 1, cup: 1, grille: 1 }); if (!LW.quiet || LW.mode !== 'night') nightFalls(c); if (!G.player.under) vaultPut(); BK.hold = 0; BK.key = 0; hpPut('oren', 85.8, 33.5, Math.atan2(-1.5, 2.2)); }, // Dr. Oren on the far side: beside the case E would only talk
    step: stepVault, now: () => (nearTo(HALL.vault.x, HALL.vault.z, 2.5) ? (ledHere() ? (BK.key ? 'Listen to ARIA' : `Hold ${K('e')} until you have the key`) : '') : 'Go to the case in the middle of the vault'), at: () => (ledHere() && !BK.key ? underAt(HALL.vault.x, HALL.vault.z, 'The case') : null), hint: () => (ledHere() ? 'Nothing hurries' : nearTo(HALL.vault.x, HALL.vault.z, 2.5) ? `Hold ${K('e')} until the key is in your hand. Nothing hurries` : 'It is marked Reserved. Walk up to it'),
    left() { BK.hold = 3; },
  },
  g_out: {
    now: () => (BK.out && BK.out.door ? 'Turn round and look at the wave' : LW.deaf > 0 && !G.player.under ? 'Run to the great door' : !ledHere() ? '' : G.player.under ? 'Go up the stair' : 'Walk to the great door'), // her word and the written task say the same
    begin(c) { c.flakes = 0; bkHelp(c); BK.out = { t: 0, up: 0, blow: 0, door: 0, turn: 0 }; BK.eye = null; BK.guest = null; hallHours(true); hallDoor('great', true); hallDoor('inner', true); hallDoor('ice', false); hallDoor('grille', true); LW.quiet = true; LW.deaf = 0; LW.on = { hand: bkHand, heard: bkHeard }; zapSit('shoulder'); GUIDE.want = { speak: false }; hpPut('oren', 116.4, 41.5, 0); hpPut('brann', 131, 35.4, Math.PI); if (!G.player.under && !BK.eyeNow) heroPut(HALL.stair.x, 45.6, 0); lwSet('blind'); if (!HS.dead && !HS.die) lampsDie(() => 0); nsay('G50', 'G51'); scoreHush(); },
    step: stepOut, at: () => (ledHere() && G.player.under ? (hallMe().z < 36.6 && Math.abs(hallMe().x - HALL.stair.x) > 0.6 ? Object.assign(underAt(HALL.stair.x, 36.1, 'The stair'), { look: 0, close: 1 }) : underAt(HALL.stair.x, HALL.stair.z0 + 2.8, 'Up the stair')) : bkDim() || G.player.under || BK.out && BK.out.door ? null : { x: 124 * PX, y: 32 * PX, label: 'The great door' }), hint: () => (G.player.under ? 'Up the stair' : BK.out && BK.out.door ? 'Turn round' : LW.deaf > 0 ? 'Run to the great door' : 'Walk to the great door. Do not run: they can hear'),
    left() {},
  },
};
// The night on Stargazer and Explorer: always the one next thing, and at a crossing when to wait and when to go.
const grilleNear = () => nearTo(HALL.grille.x, HALL.grille.z, kindly() ? 2.2 : 1.4);
const coalNear = () => nearTo(118, 16.4, kindly() ? 2.4 : 1.5); // the key and the words for it from the same place
function nightNow(c, N) {
  if (!ledHere()) return ''; const h = hallMe(), e = K('e'), go = G.time < (BK.goT || 0); if (!N.on) return 'Go to Dr. Oren, at the model of the Hall'; if (G.player.under) return 'Go down the stair'; if (G.time < (BK.sawT || 0)) return BK.why === 'lock' ? 'Wait here for a moment' : 'Wait here until the lamp turns'; if (LW.list.some(L => L.lit)) return 'Step out of the light';
  if (N.grille) return inHallNow() ? 'Go down the stair, behind the grille' : 'Go in by the Ice Door'; if (!inHallNow()) return N.cup || N.draught ? 'Go in by the Ice Door' : N.coal ? 'Go in by the Coal Door' : coalNear() ? `Press ${e} to open the door` : 'Go round the corner to the Coal Door';
  if (N.cup) return grilleNear() ? (HS.dark.lamps > 0 ? `Hold ${e} to open the grille` : BK.chew > 0 ? 'Wait. He is still chewing' : `Press ${K('x')} to make it dark`) : HS.dark.lamps > 0 ? 'Now. Walk to the grille' : CROSSING[1].at(h) ? (BK.chew > 0 ? 'Wait here. He is still chewing' : go ? `Now. Press ${K('x')} and walk to the grille` : 'Wait here. ARIA says when') : 'Go to the grille';
  if (nearTo(HALL.cupboard.x, HALL.cupboard.z - 0.4, kindly() ? 2.7 : 2.1)) return `Press ${e} to open the fuse cupboard`; if (CROSSING[0].at(h)) return go ? 'Now. Walk to the fuse cupboard' : 'Wait here. ARIA says when';
  if (h.z < 25.4 && h.x > 74) { const L = LW.list[0], off = LW.help || !L || L.off, d = off ? 99 : h.x - L.x; return off ? 'Walk to the far end' : d < 0 ? 'Walk to the far end' : d < 4 ? 'Wait. Let the lamplighter walk ahead' : 'Walk behind the lamplighter'; } return 'Go to the fuse cupboard';
}
function vaultPut() { heroPut(89.6, 33.6, Math.atan2(-1.6, -1.6), 1); G.player.lift = HALL.vault.y; }
// Whoever comes in the middle (an old save, the Captain) has what the steps before would have given.
function bkNeeds(c, id) { const L = CHAPTER_STEPS.glacius, n = L.indexOf(id); if (n > 0) { c.look = { spear: 1, vault: 1, wave: 1, met: 1 }; c.glass = 1; } if (n > 1) c.plan = 1; if (n > 2) c.notes = Object.assign({ walker: 1, brann: 1, dark: 1 }, c.notes); if (n > 3) buddyState().zap = 4; }

// First bell. He locks the great door, he locks the Ice Door, he stands a long time at the third, and puts the keys away. Later in the
// same evening he only looks at the great door again before he stands there: nobody waits two minutes for him.
function brannRound() {
  bells(1); BK.stand = false; if (!HP.brann) hpPut('brann', HALL.brann.x, HALL.brann.z, 0); const rest = (s, f) => { const w = R.world; hallLater(s, () => { if (R.world === w && BK.step === 'g_watch') f(); }); }, far = (x, z) => clamp(1.2 - Math.hypot(hallMe().x - x, hallMe().z - z) / 60, 0.15, 1);
  hpGo('brann', [[126.2, 31.6]], 1.5, () => { HP.brann.a = 0; rest(2.2, () => { if (inHallNow()) hallDoor('great', false); clunk(far(126, 32)); }); const stand = () => {
    HP.brann.a = -Math.PI / 2; BK.stand = true; rest(1.5, () => clunk(0.25 * far(118, 19))); rest(12, brannGoes); };
  rest(3.4, () => (BK.rounds++ ? hpGo('brann', [[122, 32], [116, 29], [116, 24], [118, 19.1]], 2, stand) : hpGo('brann', WAY_TO_ICE, 2.3, () => { HP.brann.a = Math.PI / 2; rest(2, () => { if (inHallNow()) hallDoor('ice', false); clunk(far(58, 46)); }); rest(3.2, () => hpGo('brann', WAY_TO_COAL, 2.3, stand)); }))); });
}

// A thing to use: it comes before a person who stands near it (E would talk to Dr. Oren beside the case for ever).
const bkUse = o => { G.nearNpc = null; G.nearPlace = o; };

// The spear lies on the floor, so there is none on the back and none in the hand.
function bkBare(on) { BK.bare = on; if (BOW.arm) BOW.arm.visible = !on; } // the weapon on the back (js/flower.js) is the one that lies on the floor
// Lay it down, step back, keep still. Eyes first, then all of him.
function stepThief(dt, c) {
  const p = G.player, h = hallMe(), st = buddyState(); let T = BK.thief;
  if (!T) { if (Math.hypot(h.x - 101, h.z - 45) < 3 && h.z > 43.6 && !G.nearNpc) bkUse({ kind: 'odd', text: 'lay the spear down', use: () => { const x = clamp(h.x + Math.cos(p.angle) * 0.7, 98.6, kindly() ? 101.2 : 104.4), z = clamp(h.z + Math.sin(p.angle) * 0.7, 44.5, 45.6); BK.thief = { x, z, p: 0, lx: p.x, ly: p.y, seen: 0 }; bkBare(true); clunk(0.5); if (bkSnd()) voice('triangle', 1240, 1180, 0.9, 0.06, 0.05, 0, 0.003); setGoal(false, 0.2); } }); return; }
  const back = Math.hypot(h.x - T.x, h.z - T.z) > 2.4, moved = Math.hypot(p.x - T.lx, p.y - T.ly) > 0.5; T.lx = p.x; T.ly = p.y; const still = back && !moved, need = kindly() ? 5 : (st.zap === 4 ? 2.5 : lwLevel().still) * (G.sneak ? 1 : 2); // the task says "keep still": whoever only stands still has understood it, too
  if (!kindly() && back && !G.sneak && !T.low && (T.up = (T.up || 0) + dt) > 3) { T.low = 1; setGoal(false, 0.1); } // small is better: once, how
  if (still) T.p = Math.min(1, T.p + dt / need); else if (T.p > 0 && !kindly()) { /* (else it only waits, too) */ if (T.p > 0.3 && !T.fled) { T.fled = 1; yelp(); } T.p = Math.max(0, T.p - dt * 1.3); } if (T.p <= 0) T.fled = 0;
  if (T.p > 0.02 && !T.dim) { T.dim = 1; hallDark('lamps', 3.2); darkSound(); } if (T.p <= 0) T.dim = 0;
  if (T.p > 0.2 && T.seen < 1) { T.seen = 1; crunch(0.6); } if (T.p > 0.45 && T.seen < 2) { T.seen = 2; mrrp(0.5); }
  const from = [86.4, 45.5], k = easeIO(clamp((T.p - 0.42) / 0.45, 0, 1)), to = [T.x - 0.95, T.z]; if (BD.mode !== 'hall' || BK.zap !== 'lane') { buddyTo('hall', from[0] * PX, from[1] * PX); BK.zap = 'lane'; }
  const ox = BD.x, nx = mix(from[0], to[0], k) * PX; BD.x = nx; BD.y = mix(from[1], to[1], k) * PX; BD.z = 0; BD.a = Math.PI / 2 + (nx < ox - 0.01 ? Math.PI : 0); BD.speed = Math.abs(nx - ox) / (dt || 1); buddyClip(BD.speed > 90 ? 'run' : BD.speed > 4 ? 'walk' : 'idle'); BK.eyes = T.p > 0.18 && T.p < 0.5 ? { x: from[0], y: 0.32, z: from[1] } : null;
  if (T.p < 0.4) BD.z = -9; // not to be seen yet
  if (T.p >= 1) { BK.thief = null; BK.eyes = null; const known = st.zap === 4; BD.z = 0; hpPut('brann', 104.4, 39.2, -Math.PI / 2); toggleSneak(false);
    befriend(st, { x: T.x, z: T.z, side: 1, near: 2.1, line: NL.G32, lines: known ? [NL.G33, NL.G34] : [NL.G33, NL.A3, NL.G34], done: () => { if (BK.spear) BK.spear.visible = false; bkBare(false); zapSit('shoulder'); chapterMark('g_thief'); } }); }
}

function stepNightWay(dt, c) {
  const N = c.night, h = hallMe(), p = G.player; if (BK.cut) return;
  if (!N.on) { const o = HP.oren; if (o && !o.path.length && nearTo(o.x, o.z, 3) && !G.dialogue && !remarksBusy()) goSecondBell(c); return; }
  if (BK.guest) return;
  if (p.under) { if (h.z < HALL.stair.z1 + 1.6) { hallDoor('grille', true); chapterMark('g_night'); } return; }
  if (guided() && challenge() === CHALLENGE.breaker) N.slow = (N.slow || 0) + dt; /* js/lamplighters.js, lwYields */ bkReached(); bkCrumb(dt); if (BK.whyT > 0) BK.whyT -= dt; bkCrossing(dt, c); if (HP.brann && nearTo(HP.brann.x, HP.brann.z, 4) && !inHallNow()) nOnce('G36');
  if (!N.coal && coalNear()) bkUse({ kind: 'odd', text: 'open the Coal Door', use: () => { N.coal = 1; hallDoor('coal', true); hallDoor('coal', true); if (bkSnd()) { hiss(0.7, 0.05, 'bandpass', 420, 300, 0, 0, 6); voice('sawtooth', 90, 74, 0.6, 0.03, 0, 0, 0.1); } saveGame(); } });
  if (h.z > 18 && h.z < 25.4 && h.x < 74 && !LW.help) nOnce('G43');
  // The hen comes into the light at tick 47.8. The word "Now" begins 2.36 s into the recording; whoever only reads sees it at once.
  const u = lwMod(LW.t, LW_ROUND); if (h.x < 80 && h.z > 22.5 && h.z < 27 && !(c.said || {}).G44 && u > (Voice.heard(...NL.G44) ? 45.6 : 47.9) && u < 49.5 && (!LW.slow.winder || lwMod(LW.t - LW_WIND.from, LW_ROUND * 2) < LW_ROUND)) { if (!LW.help) nOnce('G43'); KN.say.length = 0; (c.said = c.said || {}).G44 = 1; sayHen(); }
  if (!N.cup && nearTo(HALL.cupboard.x, HALL.cupboard.z - 0.4, kindly() ? 2.7 : 2.1)) bkUse({ kind: 'odd', text: 'let him into the fuse cupboard', use: () => { N.cup = 1; zapSit('cup'); mrrp(0.7); crunch(0.8); nOnce('G45'); setGoal(false, 5.5); /* which key is the whistle */ saveGame(); } });
  const at = grilleNear(); if (at && !N.grille) {
    nOnce('G46'); bkUse({ kind: 'odd', hold: true, text: 'turn the spear in the lock', use() {} });
    if (held('e')) {
      if (!(HS.dark.lamps > 0)) { // it squeals: the first moment of it is a warning, like the first steps of a run
        if (!BK.squeal) toast(`The lock squeals through the whole Hall. ${N.cup ? 'First the dark' : 'Not without the dark'}.`, '#fff', 3600, true); BK.squeal = (BK.squeal || 0) + dt; if (BK.squeal > lwLevel().echo) { BK.lockAt = G.time; lwNoise(HALL.grille.x, HALL.stair.z0); }
      }
      BK.lock += dt / (kindly() ? 1.5 : 3); if (kindly() && HS.dark.lamps > 0) hallDark('lamps', 1.5); /* it stays dark while the key turns */ if ((BK.lockT = (BK.lockT || 0) - dt) <= 0) { BK.lockT = 0.42; if (bkSnd()) { voice('sawtooth', 150, 96, 0.2, 0.05, 0, 0, 0.02); hiss(0.08, 0.1, 'bandpass', 900, 500, 0.1, 0, 5); } } if (BK.lock >= 1) { N.grille = 1; hallDoor('grille', true); clunk(1.1); if (lwLevel() !== LW_LEVEL.breaker) hallDark('lamps', Math.max(HS.dark.lamps || 0, 9)); /* he has seen it, too, and bites once more: time for the stair */ GUIDE.want = null; setGoal(false, 0.2); /* it is open: down */ saveGame(); } }
  }
}
// On Stargazer and Explorer ARIA counts for the hero: "Now", whenever somebody waits at a crossing and the way over it will stay dark. What the
// lamplighters will do is known (lwPlan), so she looks ahead: at the pace of a quiet walk, and for somebody who starts late, too.
const CROSSING = [
  { at: h => h.x < 74 && h.x > 66 && h.z > 21.5 && h.z < 28, way: [[70.7, 27], [70.7, 38.9], [66.6, 44.6]], who: ['winder', 'walker'] }, // the nave
  { at: h => h.x > 66 && h.x < 88 && h.z > 40, way: [[88, 45.5], [91.9, 45.6]], who: ['sentry'], dark: true }, // the Lamp Room: now the whistle, then go
];
const lwSoon = {};
function bkSafe(X, h, late, v = 2.15) {
  const P = [[h.x, h.z], ...X.way]; let t = late; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.7)); for (let j = 0; j < n; j++) { const x = mix(ax, bx, j / n), z = mix(az, bz, j / n); t += d / n / v; for (const L of LW.list) { if (L.off || !X.who.includes(L.id)) continue; const q = lwPlan(L.id, LW.t + t, lwSoon); q.id = L.id; q.on = 1; q.off = q.blind = false; q.far = lwReach(q, q.a, q.far); if (lwLit(q, x, z, false) || Math.hypot(q.x - x, q.z - z) < 1.6) return false; } } } return true;
}
function bkCrossing(dt, c) {
  const h = hallMe(), N = c.night, X = ledHere() && inHallNow() && !N.grille ? CROSSING.find(q => q.at(h) && !!q.dark === !!N.cup) : null; if (X !== BK.word) { BK.word = X; BK.wordT = 1; if (X) nOnce('G69'); } if (!X || (BK.wordT -= dt) > 0 || HS.dark.lamps > 0 || G.time < (BK.mute || 0) || Voice.now) return; BK.wordT = 0.25;
  const busy = LW.list.some(L => X.who.includes(L.id) && !L.off && (L.sus > 0 || L.hear || L.late && !(L.hen > 0) || L.hen > 0 && L.hen < 6)), hen = LW.list.some(L => X.who.includes(L.id) && L.hen >= 6.5); if (busy || (X.dark ? BK.chew > 0 : !hen && !(bkSafe(X, h, 0.5) && bkSafe(X, h, 1.8)))) return;
  BK.wordT = 9; BK.goT = G.time + 7; KN.say.length = 0; ntell('G70');
}
// Whoever reads is faster than the voice: "Now" is written when it is said, not two seconds before, or the obedient walk into the light.
function sayHen() {
  if (!Voice.heard(...NL.G44)) { ntell('G44'); return; } const a = CHARACTERS.aria, [wait, now] = NL.G44[1].split(' ... '), w = R.world; Voice.stop(); toast(`${a.name}: ${wait}`, a.color, 2300); Voice.aside(...NL.G44);
  hallLater(2.36, () => { if (R.world === w && BK.step === 'g_night' && !BK.guest && !BK.cut) { toast(`${a.name}: ${now}`, a.color, 3500); BK.goT = G.time + 7; } });
}
function goSecondBell(c) {
  G.holdHero = bkHold; playDialogue([NL.G35], () => cutTo(() => { c.night = { on: 1 }; c.flakes = c.caught = 0; c.by = {}; nightFalls(c); heroPut(131.6, 31, -Math.PI / 2); bells(2); saveGame(); }, 1.8, () => { nOnce('G36'); setGoal(true, 3.5); }));
}

// The vault: nothing in this room finishes, and nothing hurries.
function stepVault(dt, c) {
  const p = G.player, V = HALL.vault; if (!p.under) { BK.still = 0; return; } if (nearTo(V.x, V.z, 2.6)) nOnce('B8');
  if (BK.key) { if ((BK.key += dt) > 6.2 && (!Voice.now || BK.key > 14)) { /* the drop falls when she has said it */ BK.key = 0; if (goalElsewhere()) toast('The Hall\'s copy, in plaster. Still warm.', '#ffd98a', 5000); chapterMark('g_vault'); $('did').classList.add('hidden'); /* the key says it itself, in larger letters */ } return; }
  if (!nearTo(V.x, V.z, 2.5)) return; const n = Math.floor(BK.hold); bkUse({ kind: 'odd', hold: true, text: ['lift the glass', 'set the globe down', 'lift the key'][Math.min(2, n)], use() {} });
  if (!held('e')) { BK.held = false; return; } if (BK.hold === 0) nOnce('G48'); if (BK.held === n && (BK.breathe = (BK.breathe || 0) + dt) < 1.1) return; BK.breathe = 0; BK.held = false; // one breath between two parts, whether one lets go or not
  BK.hold += dt / 1.7; if (Math.floor(BK.hold) > n) { BK.hold = n + 1; BK.held = n + 1; if (bkSnd()) voice('sine', [740, 520, 988][n], [735, 515, 984][n], 1.2, 0.08, 0, 0, 0.004); }
  if (BK.hold >= 3) { BK.key = 0.01; KN.say.length = 0; scoreHush(); drip(1); hallLater(1.1, () => { drip(1.2); if (bkSnd()) { voice('sine', 58, 41, 3.2, 0.2, 0, 0, 0.4); hiss(2.4, 0.05, 'lowpass', 300, 90, 0.1, 0, 1); } ntell('G49'); }); sfx('chest', 0.7); saveGame(); }
}

// They cannot see now. They can hear. Whoever had you by the sleeve goes on feeling its way, in the wrong direction: the same hand is not
// there again when you come up the stair for the second time.
const HAND_GOES = { sentry: [82.6, 43.4, Math.PI], winder: [97, 34.4, Math.PI], walker: [104, 24.2, Math.PI] };
function bkHand(L) { if (BK.cut || BK.step !== 'g_out' || BK.out.door) return; KN.say.length = 0; const H = BK.out.hands || (BK.out.hands = {}); if (!Object.keys(H).length) ntell('G53'); H[L.id] = 1; if (bkSnd()) voice('triangle', 294, 290, 1.4, 0.12, 0, 0, 0.01); cutTo(() => { heroPut(HALL.stair.x, 45.6, 0); lwSet('blind'); for (const q of LW.list) if (H[q.id]) { const g = HAND_GOES[q.id]; q.x = g[0]; q.z = g[1]; q.a = q.body = q.turn = g[2]; } BK.out.t = Math.min(BK.out.t, 25); }, 0.5); }
function stepOut(dt, c) {
  const O = BK.out, h = hallMe(), p = G.player; if (!O) return; O.t += dt; if (!p.under && !O.up) { O.up = O.t; nOnce('G52'); if (kindly()) hallDoor('grille', false); } // whoever is up stays up: the way to the door led some of them down the stair again
  if (!O.blow && O.up && (h.x > 104 && h.x < 127 || O.t - O.up > 42)) { O.blow = 0.01; waveToGlass(() => 0); }
  if (O.blow) { const was = O.blow; O.blow += dt; if (was < HALL_FILM.strike && O.blow >= HALL_FILM.strike) { LW.deaf = 8; shakeCamera(9); if (h.x < 121) { KN.say.length = 0; ntell('G54'); } } }
  if (!O.door && O.blow > HALL_FILM.struck && h.x > 116.6 && (!Voice.now || (O.hold = (O.hold || 0) + dt) > 1.6)) { // "Now. Run." is said to the end, however near the door one is
    O.door = 0.01; LW.on = {}; KN.say.length = 0; ntell('G55'); scoreHush(); }
  if (O.door && !BK.eye) { O.door += dt; const see = eyeSeen(); if (see && O.door > 0.8 || O.door > 16) startEye(); else if (O.door > 7 && !O.told) { O.told = 1; ntell('G55'); } if (kindly() && O.door > 9 && !see && G.time - (LOOK.handAt ?? -9) > 0.6) R.cam.yaw += clamp(angleTo(R.cam.yaw, Math.PI) * 2, -1.3, 1.3) * dt; /* nobody has to know how */ }
  if (BK.eye) { const E = BK.eye; E.t += dt; if (E.t > 1 && E.t < 10 && eyeSeen()) E.on += dt; if (E.t > 3.5 && E.on < 0.2 && !E.told) { E.told = 1; ntell('G55'); } }
}
function eyeSeen() { if (Math.cos(R.cam.yaw) > 0.1) return false; const s = project(HALL.parts.wave[0] + 1, 9, 32); return !!s && s.x > 0 && s.y > 0 && s.x < window.innerWidth && s.y < window.innerHeight; }
function startEye() { BK.eye = { t: 0, on: 0, n: (BK.eye ? BK.eye.n : 0) + 1 }; eyeAtGlass(() => { const E = BK.eye; if (E && E.on < 2 && E.n < 2) { const n = E.n; ntell('G55'); BK.eye = null; BK.out.door = 0.01; BK.out.told = 1; hallLater(4, () => { if (!BK.eye && BK.step === 'g_out') { startEye(); BK.eye.n = n + 1; } }); return; } outOver(); }); }
function outOver() { // the porch: a captain with his back to the Hall, a doctor out of breath, and a sky
  if (BK.step !== 'g_out' || BK.done) return; BK.done = 1; hallDoor('grille', true); LW.quiet = false; lampsBack(() => 0); hallHours(false); lwSet('rest'); hpPut('brann', 126, 30.2, 0); hpPut('oren', 116, 33.4, 0); hpGo('oren', [[120, 32.6], [124.4, 33.8]], 3.4, q => { q.a = Math.PI; });
  hallLater(2.6, () => { const end = () => { BK.done = 0; zapSit(''); scoreRelease(); chapterMark('g_out'); }; if (BK.step !== 'g_out') return; playDialogue([NL.G56, NL.G57, NL.G58], end); });
}

// ---------- Afterwards: only a room of old things ----------

function stepAfter(dt, c) {
  const h = hallMe(); if (!remarksBusy()) { if (nearTo(HALL.look.spear.x, HALL.look.spear.z, 3)) nOnce('G60'); if (G.player.under && nearTo(88, 32, 3)) nOnce('G64'); if (underWater()) nOnce('G62'); if (nearTo(COLOSSUS.x, COLOSSUS.z, 12)) nOnce('G61'); if (DG.mode === 'roof' && DG.seat && DG.t > 7) nOnce('G65'); }
  for (const L of LW.list) if (LW.mode === 'rest' && Math.hypot(L.x - h.x, L.z - h.z) < 2.1 && !G.nearNpc) { G.nearPlace = { kind: 'odd', text: 'speak to the lamplighter', use: () => { L.tilt = 0.3; Voice.stop(); Voice.tell(...NL.G59); } }; break; }
}
CHAPTER_TALK.brann = () => { if (!bkOn()) return false; if (BK.step === 'after') { const s = bkC().said || (bkC().said = {}); if (s.B10) return false; s.B10 = 1; playDialogue([NL.B10]); saveGame(); return true; } if (hallNote('brann')) { playDialogue([NL.G27]); return true; } return false; };

// ---------- What the glass can see ----------

const inStep = (...L) => bkOn() && L.includes(BK.step);
const glassWants = () => (!bkOn() ? '' : BK.step === 'g_watch' ? NIGHT.g_watch.next() : BK.step === 'g_look' && bkC().glass && !bkC().look.wave ? 'wave' : ''); // what the task is about now (js/watch.js, glassSay)
// The wave is fifty metres high and wider than the Hall: wherever one looks at it, one looks at it. The point of it that lies nearest to the middle of the picture.
const waveD = new THREE.Vector3();
function waveAim() {
  const e = R.camera.position, d = waveD.set(0, 0, -1).applyQuaternion(R.camera.quaternion), X = LAKE.x - LAKE.foot + 4, far = Math.max(6, e.x - X), flat = Math.hypot(d.x, d.z) || 1e-6;
  const z = clamp(d.x < -0.15 ? e.z + d.z / -d.x * far : LAKE.z, LAKE.z - 30, LAKE.z + 30), up = clamp(Math.atan2(d.y, flat), -0.28, 1.15), l = Math.hypot(far, z - e.z); return { x: X, y: e.y + Math.tan(up) * l - terrainY(X, z), z };
}
// The three things to watch: from where one sees each, whether one is there, and whether it comes soon (a countdown in words).
const WATCH_FROM = { walker: [92, 23.6], dark: [66.2, 40.2], brann: [111, 22.8] };
function watchThere(n) { const h = hallMe(), L = LW.list[0]; if (!inHallNow() || G.player.under) return false; if (n === 'dark') return h.z > 38 && h.x < 84 && (!kindly() || Math.abs(h.x - HALL.cupboard.x) < HALL.cupboard.z - h.z) /* not along the wall: one has to see the doors */ && !hallShade(h.x, h.z, HALL.cupboard.x, HALL.cupboard.z - 0.8); return n === 'walker' ? h.z < 25 && !!L && Math.abs(h.x - L.x) < 30 : n === 'brann' && h.z < 25 && h.x > 98 && !hallShade(h.x, h.z, 118, 19.1); } // from there nothing stands between
function watchSoon(n) { if (n === 'walker') return lwMod(LW.t, 48) > 28; const b = HP.brann; return n === 'brann' && !!b && !BK.stand && b.path.length > 0 && b.path[b.path.length - 1][0] === 118; }
// The thing waits for the guest, not the guest for the thing: two seconds after one stands there (or at once, whoever has the glass on it) the lamplighter
// stops and faces the wall, the lamps go out, the Captain comes to the door; and again and again until it has been seen. On Starbreaker the Hall keeps its own time.
function watchLead(dt) {
  LW.show = Math.max(0, LW.show - (WT.on === 'walker' ? 0 : dt)); if (wtHard()) return; const next = NIGHT.g_watch.next(), n = next !== 'brann' && !hallNote('brann') && watchThere('brann') && !watchThere(next) ? 'brann' : next, there = !!n && watchThere(n), on = !!n && WT.k > 0.6 && !!WT.near && WT.near.w.id === n;
  if (BK.waitFor !== n || !there && !on) { BK.waitFor = n; BK.waitT = 0; } if (n !== 'walker') LW.show = 0; if (there || on) BK.waitT += on && BK.waitT >= 0 ? dt * 4 : dt;
  if (n === 'walker') { if (LW.show > 0) BK.waitT = -2.5; else if (BK.waitT > 2 && (q => wtSees({ x: q.x, z: q.z }))(LW.list[0])) LW.show = 9; }
  if (n === 'dark') { if (HS.dark.lamps > 0) { BK.waitT = -2.5; if (WT.on === 'dark') hallDark('lamps', 1.2); } else if (BK.waitT > 2) { hallDark('lamps', 9); darkSound(); } }
  if (n === 'brann' && !BK.stand && BK.lead < 2) { const q = HP.brann || HALL.brann; if (!BK.lead) { BK.lead = 1; bells(1); hallLater(2.4, () => clunk(0.5)); hallLater(4.6, () => clunk(0.3)); let i = 0; if (q.x < 119) WAY_TO_COAL.forEach((w, k) => { if (Math.hypot(w[0] - q.x, w[1] - q.z) < Math.hypot(WAY_TO_COAL[i][0] - q.x, WAY_TO_COAL[i][1] - q.z)) i = k; }); hpGo('brann', q.x > 119 ? [[122, 32], [116, 29], [116, 26.4]] : [...WAY_TO_COAL.slice(Math.min(i, 4), 4), [116, 26.4]], 3); }
    else if (there && BK.waitT > 0.2) { BK.lead = 2; hpGo('brann', [...HP.brann.path.filter(w => w[1] > 25), [116, 24], [118, 19.1]], 3.2, () => { HP.brann.a = -Math.PI / 2; BK.stand = true; clunk(0.4); }); } } // he waits round the corner, and comes when somebody is there to see it
  if (BK.stand && hallNote('brann') && BK.lead === 2) { BK.lead = 3; hallLater(1.5, () => { if (BK.step === 'g_watch') brannGoes(); }); }
}
function brannGoes() { BK.stand = false; const v = 0.04 * clamp(1.2 - Math.hypot(hallMe().x - 118, hallMe().z - 19) / 60, 0.15, 1); if (bkSnd()) for (let i = 0; i < 4; i++) voice('triangle', 1700 + i * 210, 1650 + i * 190, 0.1, v, i * 0.07, 0, 0.003); hpGo('brann', WAY_HOME, 1.9, () => { HP.brann.a = Math.PI; hallDoor('great', true); hallDoor('ice', true); BK.bell = 12; }); }
// What the task says on Stargazer and Explorer: go there, wait, now this key. One thing at a time, in plain words.
function watchNow() {
  if (!ledHere()) return ''; const n = NIGHT.g_watch.next(), w = WATCH.find(q => q.id === n); if (!w) return 'Listen to Dr. Oren'; if (!watchThere(n)) return { walker: 'Go to the mark in the Long Gallery', dark: 'Go to the mark in the Lamp Room', brann: 'Go to the mark near the Coal Door' }[n];
  return w.live() ? `Hold ${K('q')} and look at ${{ walker: 'the lamplighter', dark: 'the fuse cupboard', brann: 'the Captain' }[n]}` : { walker: 'Stay here. The lamplighter stops in a moment', dark: 'Stay here. The lamps go out in a moment', brann: 'Stay here. The Captain is coming' }[n];
}
// Does one see that part of it from here: from anywhere in the Hall through the west window, if no pillar and no case is in between, and from the shore.
function waveClear(z) { const h = hallMe(); if (G.player.under || R.lakeWave && !R.lakeWave.visible) return false; if (!inHall(h.x, h.z)) return h.x < 62; if (h.x > 119) return false; const k = (h.x - 56.4) / (h.x - 20); return Math.abs(mix(h.z, z, k) - 32) < 14.4 && !hallShade(h.x, h.z, 56.4, mix(h.z, z, k)); }
WATCH.push(
  { id: 'wave', name: 'The wave', at: waveAim, live: () => inStep('g_look'), on: () => inStep('g_look') && !!bkC().glass && !bkC().look.wave, need: 1.5, lead: () => hallMe().x < 70, ring: 0.26, far: 160, sees: q => waveClear(q.z) },
  { id: 'walker', name: 'The lamplighter', wait: () => (ledHere() ? 'Wait. It stops in a moment' : watchSoon('walker') ? 'Soon it stands still. Stay on it' : 'Wait until it stands still and faces the wall'), at: () => { const L = LW.list[0]; return L && { x: L.x, y: 1.5, z: L.z }; }, live: () => !!LW.list[0] && LW.list[0].stand && !LW.list[0].late, on: () => inStep('g_watch') && !hallNote('walker'), need: 1.5, hard: 4.5 },
  { id: 'brann', name: 'Captain Brann', wait: () => (ledHere() ? 'Wait. He is coming' : 'Wait until he stands before the Coal Door'), at: () => { const q = HP.brann || HALL.brann; return { x: q.x, y: 1.2, z: q.z }; }, live: () => BK.stand, on: () => inStep('g_watch') && !hallNote('brann'), need: 1.5, hard: 6 },
  { id: 'dark', name: 'The fuse cupboard', wait: () => (watchThere('dark') ? (ledHere() ? 'Wait. The lamps go out in a moment' : 'The lamps go out soon. Stay here') : 'Go nearer to it'), at: () => ({ x: HALL.cupboard.x, y: FUSE.eyes - 0.12, z: HALL.cupboard.z - 0.3 }), live: () => HS.dark.lamps > 0, on: () => inStep('g_watch') && !hallNote('dark'), need: 1.5, hard: 4, size: 0.9, sees: q => hallMe().z > 38 && !hallShade(hallMe().x, hallMe().z, q.x, q.z - 0.5) },
  { id: 'hen', name: 'The hen', at: () => { const q = lwHen(LW.t); return { x: q.x, y: 0.35, z: q.z }; }, live: () => LW.list.some(L => L.hen > 0), on: () => inStep('g_watch') && !hallNote('hen'), need: 3.5, size: 0.6, sees: q => hallMe().x < 120 && !G.player.under && !hallShade(hallMe().x, hallMe().z, q.x, q.z) },
);
function bkNoted(id) { const c = bkC(); if (id === 'wave') { c.look.wave = 1; nOnce('G18'); setGoal(false, 2.5); saveGame(); return; } if (noteAdd(id)) { bkCount(c); setGoal(false, 7); } else return; nsay({ walker: 'G25', brann: 'G26', dark: 'G28', hen: 'G29' }[id]); }
function bkCount(c) { c.n = c.n || {}; c.n.g_watch = ['walker', 'brann', 'dark'].filter(hallNote).length; } // "1/3" beside the task

// ---------- Every frame of the simulation (js/chapter.js) ----------

function bkStart() { // a world has been loaded
  bkBare(false);
  Object.assign(BK, { world: R.world, why: '', hushed: 0, step: '', t: 0, black: 0, cut: null, guest: null, stand: false, lock: 0, hold: 0, held: false, key: 0, chew: 0, zap: '', thief: null, out: null, eye: null, eyes: null, done: 0, eyeNow: 0, next: '', noGlass: 0, noGlassAt: 0, after: 0, waitFor: '', waitT: 0, lead: 0, way: null, goT: 0, sawT: 0, walkSaid: 0, foot: {}, echoT: 0, word: 0, wordT: 0, whyT: 0, mute: 0, squeal: 0, lockAt: -99, byLock: false }); Object.assign(HP, { world: R.world, brann: null, oren: null }); bkFree(); LW.quiet = false; LW.on = {}; LW.deaf = 0; WT.got = {}; if (BK.view) BK.view.world = null;
}
// Whoever waits in the dark, or holds the glass still, or keeps still for the thief is not lost: the guide does not talk into it. Only after
// three minutes the goal shows itself once more, without a word. R answers at any time.
function bkHush(dt) {
  if (!(LW.quiet || WT.k > 0.3 || BK.thief || BK.key)) { BK.idle = 0; return; }
  if (GUIDE.idle > 0) GUIDE.idle = 0; if (GUIDE.want && GUIDE.want.speak && LW.quiet && inHallNow() && BK.step !== 'g_vault') GUIDE.want.speak = false; // the first words in the vault are hers
  if ((BK.idle = (BK.idle || 0) + dt) > (BK.hushed ? 180 : 60)) { BK.idle = 0; BK.hushed = 1; /* the first time in an evening after one minute: a stranger does not know yet that waiting is part of it */ if (!BK.key && !BK.thief && !BK.guest) setGoal(false, 0.2); }
}
function stepBreakin(dt) {
  if (!bkOn()) { if (BK.world) { BK.world = null; bkBare(false); LW.quiet = false; bkFree(); lwSet('off'); } return; } if (BK.world !== R.world) bkStart(); if (G.cine || G.dialogue || G.flight || G.prologue) return;
  const c = bkC(), s = stepFrom('g_look') ? chapterNext('glacius') || 'after' : 'early'; BK.t += dt;
  if (BK.step !== s) { BK.step = s; BK.idle = 0; if (NIGHT[s]) { bkNeeds(c, s); if (s !== 'g_night' && s !== 'g_vault' && s !== 'g_out') { LW.quiet = false; lwSet('visit'); } if (zapHas()) { if (s === 'g_watch' || s === 'g_thief') zapSit('gone'); else if (BK.zap === 'gone') zapSit(''); } NIGHT[s].begin(c); } else { LW.quiet = false; lwSet(s === 'after' ? 'rest' : 'visit'); if (s === 'after') { hallHours(false); hallDoor('grille', true); if (BK.zap) zapSit(''); } } }
  // By day something eats a fuse in the Lamp Room, twice in every round. Whoever has him for a friend already (a game from before this
  // chapter): he slips away when the watching begins, and it is he who sits there.
  if (LW.mode === 'visit' && !chapterHas('g_thief')) { const u = lwMod(LW.t, 48); if (u > 20 && (BK.bite ?? 0) < 20 && !BK.thief) { hallDark('lamps', 8); darkSound(); } BK.bite = u; BK.eyes = HS.dark.lamps > 0 && !BK.thief ? { x: HALL.cupboard.x, y: FUSE.eyes, z: HALL.cupboard.z - FUSE.front - 0.12, cup: 1 } : BK.thief ? BK.eyes : null; if (BK.eyes && !BK.thief && Math.random() < dt * 1.6 && nearTo(66, 45, 20)) crunch(0.5); } else if (!BK.thief) BK.eyes = null;
  if (R.lake && R.lake.woken && NIGHT[s] && s !== 'g_out' && !LW.quiet && !BK.cut) { if ((BK.after += dt) > 6) { BK.after = 0; cutTo(() => { lakeState(true); setHall(); lakeOpen(false); hallHours(false); lwSet('visit'); }, 0.8, () => { toast('That was the end of the night. Now the wave stands again, as it did before.', BONE, 5000); setGoal(false, 2); }); } } // the Captain's film of the wave: afterwards the step it stands in can be played
  if (ledHere() && NIGHT[s] && !BK.cut && !BK.guest) { const N = NIGHT[s], q = N.at(c); leadOn(dt, `${s}:${s === 'g_watch' ? N.next() + watchThere(N.next()) : N.now ? N.now(c) : ''}`, q, WT.k > 0.3 || BK.key > 0 || s === 'g_out' || s === 'g_night' && !!c.night.on); } if (LW.quiet && kindly() && !BK.walkSaid && inHallNow() && !G.player.under && !(LW.deaf > 0) && G.player.moving && held('shift')) { BK.walkSaid = 1; toast('Walk. In here they hear running.', BONE, 4500); } bkHush(dt); bkTrail(); BK.chew = Math.max(0, BK.chew - dt); stepHallFolk(dt); lwStep(dt); stepGuest(dt); if (LW.quiet) lwKeepOff(G.player); if (NIGHT[s]) NIGHT[s].step(dt, c); else if (s === 'after') stepAfter(dt, c); tryDoors(s); stepCut(dt); stepZap(dt); stepWatch(dt, bkNoted); nightSounds(dt);
}
// Ticks, brass feet, and the low string that begins when a light has found you.
function nightSounds(dt) {
  const n = Math.floor(LW.t), inside = inHallNow() && !G.player.under, h = hallMe(); if (n !== BK.tick) { BK.tick = n; if (inside && bkSnd() && !(BK.step === 'g_out')) { const k = LW.quiet ? 0.055 : 0.028; hiss(0.018, k, 'bandpass', n % 2 ? 2100 : 1700, 1500, 0, 0, 5); voice('triangle', n % 2 ? 520 : 430, 300, 0.045, k * 0.7, 0, 0, 0.002); } }
  let top = 0, who = null; for (const L of LW.list) { const f = Math.floor(L.step); if (BK.foot[L.id] !== f) { BK.foot[L.id] = f; const d = Math.hypot(L.x - h.x, L.z - h.z), k = clamp(1 - d / 24, 0, 1); if (inside && k > 0.02 && bkSnd() && L.walk) { const v = k * k * (LW.quiet ? 0.2 : 0.09); voice('triangle', 190, 92, 0.1, v, 0, bkPan(L), 0.003); hiss(0.05, v * 0.55, 'highpass', 2600, 3600, 0.012, bkPan(L), 1); } } if (L.sus > top) { top = L.sus; who = L; } }
  if (top > 0.02 && (BK.str -= dt) <= 0 && bkSnd()) { BK.str = 0.2; const f = 55 * (1 + 0.12 * top), v = 0.05 + 0.13 * top; voice('sawtooth', f, f, 0.42, v, 0, bkPan(who), 0.09); voice('sawtooth', f * 1.498, f * 1.5, 0.42, v * 0.6 * top, 0, bkPan(who), 0.09); if (top > 0.6) voice('sine', f * 8, f * 8.05, 0.3, 0.04 * top, 0, 0, 0.08); }
}

// ---------- For the list of steps: where, how, who, and how the Captain skips ----------

const STAYS = ['g_look', 'g_plan', 'g_watch', 'g_thief', 'g_vault'], STAYS_KINDLY = ['g_night', 'g_out']; // here the second line, how to do it, stays on the screen
Object.assign(OWN_NAMES, { g_look: 'The Hall', g_plan: 'Dr. Oren', g_watch: 'The Hall', g_thief: 'The Keeper\'s Lamp', g_night: 'The Coal Door', g_vault: 'The vault', g_out: 'The great door' });
for (const id of CHAPTER_STEPS.glacius) { const N = NIGHT[id]; OWN_STEPS[id] = { get leads() { return ledHere(); } /* it calls leadOn itself */, at: () => (bkOn() && BK.step === id ? N.at(bkC()) : null), hint: () => N.hint(bkC()), stays: () => (STAYS.includes(id) || ledHere() && STAYS_KINDLY.includes(id)) && bkOn() && BK.step === id, ticks: () => (N.ticks && bkOn() && BK.step === id ? N.ticks(bkC()).filter(Boolean) : []), now: () => (N.now && bkOn() && BK.step === id ? N.now(bkC()) : ''), talk: who => !!(N.talk && bkOn() && BK.step === id && N.talk(who, bkC())), skip() { nightSkip(id); } }; }
function nightSkip(id) { // what the step would have left behind is there
  const c = bkC(); BK.cut = null; BK.black = 0; BK.guest = null; bkFree(); KN.say.length = 0; if (id !== 'g_out') { bkNeeds(c, id); NIGHT[id].left(c); if (!chapterHas(id)) chapterMark(id); return; }
  if (BK.eye || BK.done) { HS.eye = null; BK.done = 0; outOver(); return; } if (!BK.out) NIGHT.g_out.begin(c); HS.blow = null; LW.on = {}; heroPut(121.6, 32, Math.PI); BK.out.blow = 9; BK.out.door = 0.9; BK.out.up = 1; // the walk is skipped, the eye is not
}
