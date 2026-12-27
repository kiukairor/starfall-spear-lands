// Nocturne: the case of the stolen moon. This file keeps the chapter together: it builds what stands in the world, runs the steps
// n_ves to n_trail, and holds the clues, the three people, Lio and his slate. The lantern is js/lantern.js, the ghosts js/ghosts.js,
// the Citadel js/ballroom.js, the moon and the morning js/moonrise.js, the arrival js/glass.js.
//   clue(id)        a clue is found: a paper lantern lights up at the top of the screen, with a drawing on it
//   LIO             who follows you, two steps back, and counts
//   lookedAt(...)   a short film that shows one thing to somebody who cannot read

const CS = { world: null, seen: null, t: 0, V: {}, lost: 0, said: {} }, LIO = { x: 0, z: 0, a: 0, mode: 'home', show: 0, n: 0, crumbs: [], speed: 0 };
const POND = { x: 79, z: 115.5 }, LADDER = { x: 70.4, z: 109.0, lean: 0.11 }, DOB = { x: 61.2, z: 112.6, a: 0, go: null, climb: 0 }, COACH = { x: 89.6 /* one can walk past it on its west side; at 88.6 it shut the road, and the silver footprints went on behind it */, z: 40.2, a: 0.5 }, SHOP = { x: 105.2, z: 95.4, a: 0.1 }, HEDGE = { x: 112.5, z: 116.5, a: -2.22 }, NGATE = { x: 63.0, z: 26.1, a: Math.atan2(-5, -12), h: 0 };
const nightTold = k => { const b = nightBook(); b.told = b.told || {}; if (b.told[k]) return false; b.told[k] = 1; return true; }; // true the first time
const nightOnce = (k, ...lines) => { if (nightTold(k)) remark(...lines); };
const caseIs = id => onNocturne() && chapterNext('nocturne') === id;

// ---------- The words ----------

const N = {
  N07: ['ves', 'Look up. Somebody has taken the moon. Without it, midnight cannot find us.'], N08: ['ves', 'Nine hundred years at five to twelve. We have stopped laying places for the missing.'], N09: ['ves', 'Take my lantern. Things remember their colours near it. I have stopped looking, myself.'],
  N10: ['aria', 'Oh. The grass is green. It was green all the time and nobody told it.'], N11: ['lio', 'I am Lio. I count the lanterns. There are forty. There are always forty.'], N12: ['lio', 'I am not allowed out after dark. It has always been dark. I have never been out.'], N13: ['ves', 'Go with them, Lio. Count something new. It will do you good, or harm. Go.'],
  N15: ['lio', 'Forty-one. That is not a number.'], N16: ['lio', 'Forty-two. I am going to need a bigger slate.'], N17: ['aria', 'The moon is in the water and not in the sky. That is not how reflections work.'], N18: ['aria', 'And a ladder, leaning on nothing. Who needs a ladder that long?'], N19: ['lio', 'It has forty rungs, then forty more, then ten. I only have forty.'],
  N21: ['aria', 'Colour. All of it. It was hiding down here with the moonlight.'], N22: ['aria', 'A glove. Long, white, covered in silver dust. Somebody held the moon in this.', () => caseIs('n_three') && nearHero(POND.x, POND.z, 40)],
  N24: ['dob', 'That is my ladder, yes. Somebody borrowed it. People borrow a gravedigger\'s things and never say.'], N25: ['dob', 'Me? Up there? I dig down. I have never once dug up.'], N26: ['dob', 'They are the drowned court. They do not rest. Watch. Finger up. Shhh.'], N27: ['dob', 'There. Asleep, standing. It is the only peace they get.'], N28: ['aria', 'He looked up that ladder and could not. It was not Dob.', () => (caseIs('n_three') || caseIs('n_trail')) && nearHero(DOB.x, DOB.z, 40)],
  N29: ['ottoline', 'My glove! I lost it nine hundred years ago, at five to midnight, in the middle of a dance.'], N30: ['ottoline', 'He danced beautifully, all in black. And he left before the end. Nobody leaves before the end.'], N31: ['ottoline', 'My ball ends at midnight. So it has not ended. Nine hundred years, and the guests will not go home.'], N32: ['ottoline', 'Hold your lantern as a lady holds a fan. Now remind it of something. Light likes to be reminded.'], N33: ['ottoline', 'Those are my steps. Round and round this coach for nine centuries. My poor feet.', () => nearHero(COACH.x, COACH.z, 24)], N34: ['ottoline', 'And somebody has driven through my window. It had only just become an antique.'],
  N35: ['minna', 'Do not lift that cloth. It is not what you think. Oh, you have lifted it.'], N36: ['minna', 'A spare moon. Ninety years of work. It goes up a hand\'s width, and then it remembers it is brass.'], N37: ['minna', 'Lifting is easy. Look at a thing and think: up. Staying up is the hard part.'], N38: ['minna', 'Every clock I have says five to twelve. I wind them every morning. There are no mornings. I wind them anyway.'],
  N39: ['aria', 'A dancer in black who left early, with one glove. Lio, do we know a dancer in black?', () => caseIs('n_trail') && !nightBook().gate], N40: ['lio', 'We know a castle nobody comes out of.', () => caseIs('n_trail') && !nightBook().gate], N42: ['aria', 'There. On tiptoe. Somebody was trying to be quiet about stealing the moon.', () => caseIs('n_trail') && !nightBook().gate], N43: ['lio', 'It put you out. They are cold, and you are the only warm thing they have seen.'], N44: ['aria', 'Asleep on its feet, head bowed. Walk softly.', () => caseIs('n_trail')],
  N45: ['aria', 'They go straight up the wall. Our thief does not use doors.', () => !nightBook().gate && nearHero(NGATE.x, NGATE.z, 20)], N46: ['lio', 'I am not allowed in castles. I was not allowed out, either. I am coming in.'], N47: ['aria', 'Look at the gate and think: up.', () => !nightBook().gate],
  NINE: ['lio', 'Nine more! I have never counted past forty. I will have to learn new numbers.'], N74: ['aria', 'We left here in a hurry last time. We left a thing or two undone. The moon, for one.', () => !!chapterNext('nocturne')], N75: ['aria', 'Thank you, Zapachou. One spark and we are in colour again.'], N78: ['lio', 'Sixty-four. I have run out of slate. I am writing on my sleeve.'],
  N79: ['aria', 'Somebody visits this stone. Every evening. On tiptoe.'], N80: ['lio', 'That one has your name on it. I did not like to say.'], N84: ['aria', 'The ferryman\'s coin. He has been one short for nine hundred years. Shall we?', () => !nightBook().ferry],
  N66: ['ves', 'Twelve. I counted. It is tomorrow. I had forgotten what it looked like.'], N67: ['ottoline', 'Midnight. Thank you all for coming. Goodnight. Goodnight. You may go home now. All of you.'],
  N68: ['dob', 'They are going to bed. All of them. I shall have nobody to hush. I shall miss it.'], N69: ['minna', 'They are ticking. Every one of them. I am going to be late for everything.'], N70: ['lio', 'One.'],
  N72: ['lio', 'Will you come back tomorrow? There is a tomorrow now. I checked.'], N73: ['ves', 'Keep the lantern. We have a large one now.'],
  N85: ['ves', 'Good morning. I have been practising. Good morning. Good morning.'], N86: ['lio', 'Two.'], N87: ['lio', 'Three. It keeps happening.'],
  N49: ['aria', 'They saw you. We are at the door again. I did not see how.', () => caseIs('n_ball')],
  N50: ['aria', 'Do not look away from them. They only turn their heads when you are not looking.', () => caseIs('n_ball')],
  N51: ['lio', 'Their dresses are red! And green! I do not have numbers for colours.'],
  N52: ['aria', 'Across. Fourteen heads are turned towards us. I did not see one of them move.'],
  N55: ['aria', 'The helmet is off. There is nothing under it. It is still looking at you.'],
  N56: ['aria', 'Empty. It stood guard so long that the armour learned to do it alone.'],
  N71: ['aria', 'A new day. Nobody here has had one for nine hundred years. Give them a minute.'],
  N76: ['aria', 'He will not go past them. He is as big as a house, and he is right to wait.'],
  N90: ['aria', 'Statues. A whole court on the bottom, looking up at the moon.'],
  N91: ['lio', 'That one is not a lantern. I do not count that one.'],
  N93: ['aria', 'It is a common name. ... It is not a common name. Come away.'], N94: ['aria', 'Tomorrow. Yes. I have never been to one of those.'], N92: ['shade', 'And you, lamp. You know why somebody stops an evening. Tell them. I never could.'],
};

// ---------- The people ----------

const atMetres = (n, get) => { for (const [k, i, c] of [['dx', 0, 'cx'], ['dy', 1, 'cy']]) Object.defineProperty(n, k, { get: () => get()[i] * PX - (ZONE_BY_ID[n.zone][c] || 0), set() {}, enumerable: true }); return n; };
{
  const add = [
    atMetres({ id: 'dob', zone: 'grave_fields', model: { figure: 'stout', skin: '#c79f86', shirt: '#4d5a44', pants: '#3a3630', hair: 'ring', hairColor: '#5b4a38', beard: 'short', scale: 1.3, wear: ['coat', 'scarf', 'belt'], over: '#57624a', trim: '#7a5a3a', under: '#8f8468', build: { belly: 0.9, chest: 0.9, jaw: 1, nose: 1.1, cheeks: 0.8, limbs: 0.8 } }, own: (m, q) => viewDob(m, q) }, () => [DOB.x, DOB.z]),
    atMetres({ id: 'ottoline', zone: 'hollow_woods', make: () => makeCountess(), sitting: { ready: () => !!OTTO5.gltf, make: () => countessSits(), up: 0.12, far: 1.45, side: -0.05 }, model: { scale: 0.8 }, own: (m, q) => viewCountess(m, q) }, () => [COACH.x + 1.1, COACH.z + 1.3]),
    atMetres({ id: 'minna', zone: 'nocturne_refuge', model: { figure: 'woman', skin: '#8d5f43', shirt: '#7a4a34', pants: '#3a3a44', hair: 'curly', hairColor: '#a4502c', hat: 'headband', hatColor: '#c09a4a', scale: 0.88, wear: ['shirt', 'apron', 'belt'], over: '#5d6f78', trim: '#8a5a34', build: { limbs: -0.4, chest: -0.2, nose: 0.4, cheeks: 0.5 } } }, () => [SHOP.x - 1.9, SHOP.z + 1.3]),
  ];
  for (const n of add) { n.when = () => true; NPCS.push(n); NPC_BY_ID[n.id] = n; }
  const lio = NPC_BY_ID.lio; lio.when = () => !GLS.V && !(onNocturne() && G.prog && nightBook().lio && !morningCame()); lio.model.scale = 0.74; // about seven
}
// '!' over whoever has something to say in this chapter.
function nightMarker(id) {
  if (!onNocturne() || !nightOpen()) return ''; if (id === 'ves') return caseIs('n_ves') ? '!' : ''; const b = nightBook(); return caseIs('n_three') && ['dob', 'ottoline', 'minna'].includes(id) && !(b.met || {})[id] && !(id === 'minna' && CS.minnaSaid) ? '!' : '';
}
const met = id => { const b = nightBook(); b.met = b.met || {}; return b.met[id] | 0; }, meet = (id, v) => { nightBook().met = Object.assign(nightBook().met || {}, { [id]: v }); saveGame(); };
function solved(id) { // one of the three is out of it
  if (met(id) >= 9) return; meet(id, 9); chord([392, 523, 659], 0.12, 0.12); const n = chapterAdd('n_three'); paid(); if (n >= 3 && caseIs('n_three')) { CS.sum = 2.2; }
}
// What the fights of this chapter used to teach, a clue at a time: nobody leaves Nocturne weaker than before R11.
function paid(k = 1) { G.prog.gold += Math.round(NIGHT_PAY * k); }
const NIGHT_PAY = 110;

const CHAPTER_VES = () => {
  const b = nightBook(); if (caseIs('n_ves')) {
    if (!b.lantern) { playDialogue([N.N07, N.N08, N.N09], () => { b.lantern = 1; LN.lit = true; LN.r = 0; relightFilm(); saveGame(); }); return true; }
    if (!b.lio && !CS.lioComes) { lioJoins(); return true; } return true; }
  if (nightOpen()) { playDialogue([N.N07]); return true; }
  return false;
};
CHAPTER_TALK.ves = () => CHAPTER_VES();
CHAPTER_TALK.dob = () => {
  const b = nightBook(), m = met('dob'); if (!nightOpen()) { playDialogue([CASE_LATER.dob]); return true; } if (!b.clues.glove) { playDialogue([['dob', 'Evening.']]); return true; }
  if (m === 0) { playDialogue([N.N24], () => { meet('dob', 1); DOB.go = [LADDER.x - 1.5, LADDER.z - 0.2]; }); return true; }
  if (m === 1) { if (!DOB.go && !(DOB.climb > 0)) dobClimbs(); return true; }
  if (!knowsSpell('hush')) dobTeaches(); else playDialogue([N.N26]); return true; // whoever asks does not have to wait until he has his breath back
};
function dobTeaches() { const q = GH.list[0], D = DOB; CS.hushT = 0; if (q) { q.x = D.x - 2.2; q.z = D.z + 2.6; q.st = 'drift'; q.cd = 20; q.sleep = 0; } playDialogue([N.N26], () => learnSpell('hush')); }
function dobClimbs() { playDialogue([N.N25], () => { DOB.climb = 0.01; }); }
CHAPTER_TALK.ottoline = () => {
  const b = nightBook(), m = met('ottoline'); if (!nightOpen()) { playDialogue([CASE_LATER.ottoline]); return true; } if (!b.clues.glove) { playDialogue([N.N31]); return true; }
  if (m === 0) { CS.bare = G.time; playDialogue([N.N29, N.N30, N.N31, N.N32], () => { meet('ottoline', 1); learnSpell('glow'); CS.ottoT = G.time + 14; }); return true; }
  playDialogue([N.N33]); return true;
};
CHAPTER_TALK.minna = () => {
  const b = nightBook(), m = met('minna'); if (!nightOpen()) { playDialogue([CASE_LATER.minna]); return true; }
  if (m < 1 && caseIs('n_three')) { if (CS.unveil > 0) return true; CS.minnaSaid = (CS.minnaSaid || 0) + 1; if (CS.minnaSaid > 1) { CS.unveil = 0.01; sfx('swing', 0.5); return true; } } // who asks her twice has the cloth in the hand already: nobody gets stuck beside her
  playDialogue([m >= 1 ? N.N37 : N.N38]); return true;
};
const CASE_LATER = { dob: ['dob', 'They are going to bed. All of them. I shall have nobody to hush. I shall miss it.'], ottoline: ['ottoline', 'I could go home now. I find I do not want to. Is that not funny.'], minna: ['minna', 'I shall keep the spare. In case.'] };
function caseHush(n) { // somebody fell asleep
  if (met('dob') === 2 && nearHero(DOB.x, DOB.z, 13)) { remark(N.N27); solved('dob'); } else if (caseIs('n_trail')) nightOnce('N44', N.N44);
}
function caseBlown() { nightOnce('N43', N.N43); }

// ---------- The clues ----------

const CLUES = [['moon', 'M10 22a20 20 0 1 0 40 0a20 20 0 1 0 -40 0M6 48q8 -6 16 0t16 0t16 0M10 56q8 -6 16 0t16 0'], ['ladder', 'M20 4v56M40 4v56M20 12h20M20 22h20M20 32h20M20 42h20M20 52h20'], ['glove', 'M20 60V30l-8 -8q-3 -5 3 -6l7 6V8q3 -4 6 0v12V5q3 -4 6 0v15V8q3 -4 6 0v16v36z'], ['shoes', 'M18 8q12 14 6 28q-6 4 -11 0q-5 -16 5 -28M42 22q12 14 6 28q-6 4 -11 0q-5 -16 5 -28M18 46h2M42 60h2'], ['gloves', 'M8 56V34l-4 -6q0 -4 4 -3l3 3V14q3 -3 5 0v10V12q3 -3 5 0v14v30zM52 8v22l4 6q0 4 -4 3l-3 -3v14q-3 3 -5 0V40v12q-3 3 -5 0V38V8z']];
function clue(id) {
  const b = nightBook(); if (b.clues[id]) return false; b.clues[id] = 1; CS.newClue = { id, t: 5 }; chord([523, 698, 880, 1047], 0.12, 0.13); paid(); saveGame(); return true;
}
function hudClues() {
  let el = document.getElementById('clues'); const b = G.prog && onNocturne() ? nightBook() : null, on = !!b && (nightOpen() || CS.t < 3) && hasLantern() && !G.cine && !(document.body.dataset.small === 'fight'); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'clues'; el.innerHTML = '<svg id="clue-line" viewBox="0 0 400 40" preserveAspectRatio="none"><path d="M0 4Q200 40 400 4"/></svg>' + CLUES.map(([id, d]) => `<i id="clue-${id}"><svg viewBox="0 0 60 64"><path d="${d}"/></svg></i>`).join(''); $('hud').appendChild(el); }
  if (CS.hudOn !== on) { CS.hudOn = on; el.classList.toggle('hidden', !on); } if (!on) return; if (CS.newClue || held('r') || G.time - (G.askedAt ?? -99) < 0.2) CS.clueT = G.time + 6; const away = !(CS.clueT > G.time) || CS.clueT > G.time + 7; if (CS.hudAway !== away) { CS.hudAway = away; el.classList.toggle('away', away); }
  for (const [id] of CLUES) { const q = $('clue-' + id), k = (b.clues[id] ? 'on' : '') + (CS.newClue && CS.newClue.id === id ? ' new' : ''); if (q._k !== k) { q._k = k; q.className = k; } }
}

// ---------- Short films ----------

// from, to: [x, y, z] of the camera; look, look2: what it looks at. All in metres, y above the ground there.
function lookedAt(shots, done) { playCine(shots.map(s => ({ dur: s.dur, fov: s.fov || 38, start: () => { if (s.say) filmSay(...s.say); if (s.start) s.start(); }, tick: s.tick, end: s.end, at: (t, pos, look) => { const k = easeIO(t), L = s.look2 || s.look; pos.set(mix(s.from[0], s.to[0], k), mix(s.from[1], s.to[1], k), mix(s.from[2], s.to[2], k)); look.set(mix(s.look[0], L[0], k), mix(s.look[1], L[1], k), mix(s.look[2], L[2], k)); } })), () => { LN.film = null; R.cam.ready = false; if (done) done(); }, { hold: true, rare: false }); }
function relightFilm() { // the first colour: the circle opens slowly, and the grass is green
  const [x, z] = heroAt(), a = G.player.angle, h = hillAt(x, z), s = Math.sin(a), c = Math.cos(a); LN.film = { x: x + c * 0.5, y: 1.25 + h, z: z + s * 0.5, s: 1.5 }; LN.r = 0; LN.slow = 1;
  chord([262, 330, 392, 523], 0.1, 0.5); lookedAt([{ dur: 6.5, fov: 40, from: [x + c * 3.2 - s * 1.4, 1.5 + h, z + s * 3.2 + c * 1.4], to: [x + c * 6.5 - s * 3.5, 3.2 + h, z + s * 6.5 + c * 3.5], look: [x + c * 0.4, 1.15 + h, z + s * 0.4], look2: [x, 0.6 + h, z], say: N.N10 }], () => { LN.slow = 0; CS.lioComes = G.time + 0.6; });
}
function lioJoins() { CS.lioComes = 0; const b = nightBook(); playDialogue([N.N11, N.N12, N.N13], () => { b.lio = 1; const q = NPC_BY_ID.lio; const [x, z] = heroAt(); LIO.x = (ZONE_BY_ID.nocturne_refuge.cx + q.dx) / PX; LIO.z = (ZONE_BY_ID.nocturne_refuge.cy + q.dy) / PX; if (Math.hypot(LIO.x - x, LIO.z - z) > 9) { LIO.x = x - 1.5; LIO.z = z + 1; } LIO.mode = 'follow'; chapterMark('n_ves'); paid(); }); }

// ---------- Lio ----------

function lioCounts(n, i) { // one more than forty
  LIO.n = 40 + n; LIO.show = n > 2 ? 4.5 : 0; const nine = i < 9 && DEAD_LAMPS.slice(0, 9).filter((_, k) => nightBook().lamps[k]).length;
  if (n === DEAD_LAMPS.length) nightOnce('N78', N.N78); else if (n === 1) nightOnce('N15', N.N15); else if (n === 2) nightOnce('N16', N.N16); else if (nine === 9) nightOnce('NINE', N.NINE);
  if (LIO.show && AUDIO.ctx && NATURE.out) for (let k = 0; k < 3; k++) hiss(0.09, 0.12, 'bandpass', 3600 + k * 500, 2900, 0.9 + k * 0.16, 0.2, 4); // the chalk
}
const lioWith = () => onNocturne() && !!G.prog && !!nightBook().lio && !morningCame() && LIO.mode !== 'home';
function stepLio(dt) {
  if (!nightBook().lio || morningCame() && !MN.dawn) { LIO.mode = 'home'; return; } const [hx, hz] = heroAt(), p = G.player; if (LIO.mode === 'home') { LIO.mode = 'follow'; LIO.x = hx - 1.6; LIO.z = hz + 0.8; LIO.crumbs = []; }
  LIO.show = Math.max(0, LIO.show - dt); if (LIO.stair) { const [x, z, a] = stairAt(LIO.u); LIO.speed = Math.hypot(x - LIO.x, z - LIO.z) / Math.max(dt, 1e-3); LIO.x = x; LIO.z = z; if (LIO.speed > 0.2) LIO.a = lerpAngle(LIO.a, a, Math.min(1, dt * 6)); LIO.act = ''; return; }
  if (LIO.spot) { const [x, z, a, act] = LIO.spot, d = Math.hypot(x - LIO.x, z - LIO.z); LIO.act = d < 0.3 ? act : ''; if (d > 14) { LIO.x = x; LIO.z = z; } lioWalk(x, z, d < 0.3 ? 0 : 3, dt); if (d < 0.3) LIO.a = lerpAngle(LIO.a, a ?? Math.atan2(hz - LIO.z, hx - LIO.x), Math.min(1, dt * 5)); return; }
  LIO.act = ''; const L = LIO.crumbs, last = L[L.length - 1], swims = p.depth > 0.5; if (!swims && (!last || Math.hypot(last[0] - hx, last[1] - hz) > 0.5)) { L.push([hx, hz]); if (L.length > 60) L.shift(); }
  const d = Math.hypot(hx - LIO.x, hz - LIO.z); // (too far behind: js/company.js)
  if (d < 1.9 || swims && d < 7) { LIO.speed *= Math.pow(0.001, dt); LIO.a = lerpAngle(LIO.a, Math.atan2(hz - LIO.z, hx - LIO.x), Math.min(1, dt * 4)); return; }
  while (L.length > 1 && Math.hypot(L[0][0] - LIO.x, L[0][1] - LIO.z) < 0.7) L.shift(); const t = L[0] || [hx, hz]; lioWalk(t[0], t[1], clamp((d - 1.2) * 2.4, 1.2, 6.6), dt);
}
function lioWalk(x, z, v, dt) { const dx = x - LIO.x, dz = z - LIO.z, l = Math.hypot(dx, dz); LIO.speed += (v - LIO.speed) * Math.min(1, dt * 6); if (l < 0.02 || !v) return; const s = Math.min(l, LIO.speed * dt); LIO.x += dx / l * s; LIO.z += dz / l * s; LIO.a = lerpAngle(LIO.a, Math.atan2(dz, dx), Math.min(1, dt * 8)); }
function slatePicture(c, n) { c.fillStyle = '#23282c'; c.fillRect(0, 0, 128, 96); c.strokeStyle = 'rgba(230,236,240,.12)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(6 + i * 13, 90); c.lineTo(30 + i * 13, 8); c.stroke(); } c.fillStyle = '#f2f4ee'; c.font = 'italic 700 66px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(64, 52); c.rotate(-0.06); c.fillText(n, 0, 0); c.restore(); }
function viewLio(dt) {
  const on = (LIO.mode === 'follow') && !!nightBook().lio && !G.kart && !LIO.hide; if (!on) { if (LIO.V) LIO.V.visible = false; return; }
  if (!LIO.V || LIO.hv !== HUMANS.version || LIO.of !== R.world) { if (LIO.V) { LIO.V.removeFromParent(); freeMade(LIO.V); } LIO.V = makeHumanoid(Object.assign({ weapon: 'none' }, NPC_BY_ID.lio.model)); LIO.hv = HUMANS.version; LIO.of = R.world; R.world.add(LIO.V); stepAside(LIO.V, true, 1.3);
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; LIO.pic = { cv, t: new THREE.CanvasTexture(cv), n: '' }; LIO.pic.t.encoding = THREE.sRGBEncoding; const s = LIO.slate = new THREE.Group(), wood = mat('#8a6238', { rough: 0.8 }); mesh(box(0.36, 0.28, 0.018), wood, 0, 0, 0, s).castShadow = false; for (const g of [1, -1]) { const f = mesh(geo('slate-face', () => new THREE.PlaneGeometry(0.31, 0.23)), new THREE.MeshStandardMaterial({ map: LIO.pic.t, roughness: 0.9 }), 0, 0, g * 0.0105, s); if (g < 0) f.rotation.y = Math.PI; f.castShadow = false; } LIO.V.add(s); }
  const m = LIO.V, u = m.userData; m.visible = true; const p = G.player, y = LIO.y || 0; m.position.set(LIO.x, y, LIO.z); m.rotation.y = Math.PI / 2 - LIO.a; const num = String(LIO.word || LIO.n || 40 + lampsLit()); if (LIO.pic.n !== num) { LIO.pic.n = num; slatePicture(LIO.pic.cv.getContext('2d'), num); LIO.pic.t.needsUpdate = true; }
  const sp = LIO.speed > 0.3 && modelSpeed(m, viewTime()) || 0; if (u.kind === 'human') { const s = speakerAt('lio'), up = s ? s.up : 1.6 + hillAt(p.x / PX, p.y / PX); animatePerson(m, 0, viewTime(), { speed: sp, idle: LIO.act === 'sit' ? 'Driving_Loop' : 'Idle_Loop' }); if (u.head) lookTowards(m, s ? s.x : p.x / PX, up - hillAt(LIO.x, LIO.z), s ? s.z : p.y / PX, LIO.act === 'hide' ? 0 : 0.8, R.ldt); }
  const up = LIO.show > 0 ? Math.min(1, LIO.show * 2, (4.5 - LIO.show) * 2.5) : 0, k = LIO.k = (LIO.k || 0) + ((LIO.act === 'hide' ? 1 : 0) - (LIO.k || 0)) * Math.min(1, dt * 6), s = LIO.slate; // the slate: under his arm, or held up for you
  s.position.set(mix(0.2, 0, up), mix(0.6, 1.2, up) * 0.98, mix(0.09, 0.3, up)); s.rotation.set(mix(0, -0.12, up), mix(1.35, 0, up), mix(0.18, 0.05, up)); s.visible = !LIO.noSlate;
  if (u.elbows && u.hands) { m.updateMatrixWorld(true); if (up > 0.05) for (const [i, g] of [[0, -1], [1, 1]]) aimArm(m, i, csV.set(g * 0.17, 1.13, 0.27).applyMatrix4(m.matrixWorld), up); else if (k > 0.05) for (const [i, g] of [[0, -1], [1, 1]]) aimArm(m, i, csV.set(g * 0.045, 1.24, 0.15).applyMatrix4(m.matrixWorld), k); else aimArm(m, 1, csV.set(0.21, 0.62, 0.12).applyMatrix4(m.matrixWorld), 0.8); }
}
const csV = new THREE.Vector3(), csW = new THREE.Vector3();

// ---------- What stands in the world ----------

const stone = () => scanMaterial('#827d75', 'stone', 2.2, { roughness: 0.95 }), darkWood = () => scanMaterial('#4a3626', 'planks', 1.2, { roughness: 0.85 });
function buildCase(g) {
  const V = CS.V = {}, y = (x, z) => terrainY(x, z) - hillAt(x, z);
  { // the ladder: ninety rungs, and nothing at the top. The last ones shine.
    const L = [], S = [], rung = 0.3, n = 90; for (let i = 0; i < n; i++) (i > 73 ? S : L).push(placed(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 6), 0, 0.25 + i * rung, 0, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) (i > 11 ? S : L).push(placed(new THREE.BoxGeometry(0.05, 1.86, 0.075), s * 0.27 + 0.004 * Math.sin(i), 0.95 + i * 1.84, 0)); // jointed, by somebody who had plenty of time
    const q = V.ladder = new THREE.Group(); mesh(mergeAll(L), darkWood(), 0, 0, 0, q); const top = mesh(mergeAll(S), new THREE.MeshStandardMaterial({ color: '#dfe8ff', roughness: 0.25, metalness: 0.7, emissive: '#9fb4ff', emissiveIntensity: 0.9 }), 0, 0, 0, q); q.position.set(LADDER.x, y(LADDER.x, LADDER.z), LADDER.z); q.rotation.set(0, 0, -LADDER.lean); q.traverse(o => { o.frustumCulled = false; }); top.castShadow = false; g.add(q); addCollider({ x: LADDER.x * PX, y: LADDER.z * PX, r: 0.3 * PX });
    V.topGlow = lightPoints([[LADDER.x + Math.sin(LADDER.lean) * 25.5, 25.4, LADDER.z, 5]], '#b8c8ff'); V.topGlow.userData.set(0, 0.5); g.add(V.topGlow);
  }
  { // the moon in the pond: one disc on the water for who stands on the bank, one on the bottom for who dives
    const frag = `varying vec2 vQ; uniform float T, K, wave; ${HZ_NOISE}
      void main() { vec2 p = vQ + wave * vec2(0.05 * sin(vQ.y * 17.0 + T * 1.7), 0.035 * sin(vQ.x * 13.0 + T * 1.3)); float r = length(p); if (r > 1.7) discard; if (r > 1.0) { float h = exp(-(r - 1.0) * 4.2) * smoothstep(1.75, 1.1, r); gl_FragColor = vec4(vec3(0.74, 0.82, 1.0) * h * 0.5 * K, 0.0); return; }
        vec2 q = p * 2.2 + 4.0; float sea = smoothstep(0.42, 0.62, n2(q * 1.1) * 0.65 + n2(q * 2.7 + 5.0) * 0.35), fine = n2(q * 9.0); vec3 c = mix(vec3(1.0, 0.98, 0.9), vec3(0.72, 0.76, 0.86), sea * 0.7) * (0.85 + 0.25 * fine); float br = wave * smoothstep(0.35, 0.8, sin(p.y * 22.0 + T * 2.1 + sin(p.x * 5.0 + T)) * 0.5 + 0.5) * 0.35 * smoothstep(0.1, 0.9, abs(p.y));
        gl_FragColor = vec4(c * 1.5 * (1.0 - br) * K, 0.9 * K * smoothstep(1.0, 0.95, r)); }`;
    const disc = (r, Y, wave) => { const m = new THREE.Mesh(geo('pond-moon', () => new THREE.PlaneGeometry(3.5, 3.5)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { T: SC_TIME, K: { value: 1 }, wave: { value: wave } }, vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: frag })); m.rotation.x = -Math.PI / 2; m.scale.setScalar(r); m.position.set(POND.x, Y, POND.z); m.renderOrder = 5; g.add(m); return m; };
    V.moonTop = disc(1.75, 0.1, 1); Object.assign(V.moonTop.material, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6000 }); V.moonLow = disc(1.6, -3.32, 0.25);
    const glove = V.glove = makeGlove(); glove.position.set(POND.x + 0.12, -2.42, POND.z); glove.rotation.set(-0.5, 0.4, 0.2); glove.scale.setScalar(1.5); g.add(glove);
    // The court itself, in stone, on the bottom: two rows round the reflection, every face turned up to it. The one in front kneels and holds the glove.
    const n = 15, A = V.stones = courtMesh(n, courtCloth({ color: '#98a29c', roughness: 0.95 }, true)), pose = A.userData.pose, rr = seededRandom(9); for (let i = 0; i < n; i++) { const one = i === 0, a = one ? 2.5 : (i - 1) / 14 * TAU + (rr() - 0.5) * 0.2 + 0.2, R1 = one ? 0.62 : i % 2 ? 3.5 : 4.9, x = POND.x + Math.cos(a) * R1, z = POND.z + Math.sin(a) * R1, k = 0.88 + 0.2 * rr(); A.setMatrixAt(i, ghM.compose(ghP.set(x, -3.42 - (one ? 0 : 0.25 * rr()), z), ghQ.setFromEuler(ghE.set((rr() - 0.5) * 0.1, Math.atan2(POND.x - x, POND.z - z), (rr() - 0.5) * 0.12, 'YXZ')), ghS.set(1, k, 1))); pose.setXYZW(i, one ? 0.1 : -0.42 - 0.2 * rr(), one ? 1 : 0, 0, one ? 1 : i % 4); } A.instanceMatrix.needsUpdate = pose.needsUpdate = true; A.receiveShadow = true; A.userData.where = [POND.x, -2, POND.z, 6]; g.add(A);
  }
  { // the hedge, and the kart in it. It stays there for the rest of the game.
    const q = V.hedge = new THREE.Group(), L = [], B = [], r = seededRandom(21), c = Math.cos(HEDGE.a), s = Math.sin(HEDGE.a); for (let i = 0; i < 20; i++) { const u = (i % 10) / 9 * 5.2 - 2.6, back = i > 9, gap = !back && Math.abs(u) < 0.9; if (gap) continue; const e = [u, 0.5 + r() * 0.12, (back ? 0.62 : 0) + r() * 0.12, 0.5, 0.66, 0.46]; if (back && Math.abs(u) < 0.45) e.splice(0, 6, u * 2.1, 0.16, 0.74, 0.34, 0.24, 0.30); /* pressed down by the kart */ B.push(e); L.push(placed(new THREE.IcosahedronGeometry(0.86, 1), e[0], e[1], e[2], 0, r() * 3, 0, e[3] * 0.88, e[4] * 0.88, e[5] * 0.88)); }
    const hedge = mesh(leafSkin(mergeAll(L), r), track(new THREE.MeshStandardMaterial({ map: leafPhoto('leaf_bush'), color: '#2b3a22', roughness: 0.75 })), 0, 0, 0, q); hedge.receiveShadow = true; V.twigs = leafCoat(q, B, 4800, r); const kart = V.kart = glassKart('hedge'); kart.position.set(0, 0.3, 0.1); kart.rotation.set(0.32, 0.1, 0.16); q.add(kart); const off = V.wheelOff = kart.userData.off; if (off) { const x = HEDGE.x + c * 4.6 + s * 2.1, z = HEDGE.z + s * 4.6 - c * 2.1; off.position.set(x, y(x, z) + 0.09, z); off.rotation.set(-15, Math.PI / 2 - HEDGE.a + 0.7, Math.PI / 2, 'YZX'); g.add(off); } /* where hedgeFilm lets it fall */ q.position.set(HEDGE.x, y(HEDGE.x, HEDGE.z), HEDGE.z); q.rotation.y = Math.PI / 2 - HEDGE.a; g.add(q);
    for (const u of [-2.1, -1.2, 0, 1.2, 2.1]) addCollider({ x: (HEDGE.x - Math.sin(HEDGE.a) * u - c * 0.2) * PX, y: (HEDGE.z + Math.cos(HEDGE.a) * u - s * 0.2) * PX, r: 0.75 * PX }); V.kartLamp = lightPoints([[HEDGE.x + c * 0.5, 1.35, HEDGE.z + s * 0.5, 2.2]], '#ffb45e'); V.kartLamp.userData.set(0, 0.45); g.add(V.kartLamp);
  }
  buildShop(g, y); buildCoach(g, y); buildGrave(g, y); buildStone(g, y); buildNightGate(g, y); buildSmall(g, y);
  // Silver marks: the thief's footprints, and the dance of the Countess.
  V.trail = trailPrints(); V.prints = silverPrints(V.trail, 'shoe', g); const steps = []; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU * 2 + 0.4, R0 = 3.0 + 0.35 * Math.sin(i * 0.9) + (i % 2 ? 0.16 : -0.16), t = i % 6 < 3 ? 0 : 0.9; steps.push([COACH.x + Math.cos(a) * R0, COACH.z + Math.sin(a) * R0, a + Math.PI / 2 + t, 0.3]); } V.steps = silverPrints(steps.filter(q => landD(q[0], q[1]) < -0.1), 'step', g);
  const stoneAt = [23, 121], visit = []; for (let i = 0; i < 15; i++) { const k = i / 14, x = mix(26, stoneAt[0] + 0.7, k), z = mix(112.5, stoneAt[1] - 0.6, k) + 0.5 * Math.sin(k * 5), a = Math.atan2(8.5 + 2.5 * Math.cos(k * 5), -2.6); visit.push([x + (i % 2 ? 0.13 : -0.13), z, a], [x + (i % 2 ? 0.42 : 0.2), z + 0.3, a + Math.PI]); } V.visit = silverPrints(visit, 'shoe', g);
  V.hands = silverPrints([[LADDER.x - 0.25, LADDER.z + 0.05, 0, 0.2, y(LADDER.x, LADDER.z) + 1.5, [Math.PI / 2]], [LADDER.x + 0.02, LADDER.z + 0.06, 0.2, 0.2, y(LADDER.x, LADDER.z) + 2.1, [Math.PI / 2]]], 'hand', g);
}
// The kart has been through a window, a wall and a hedge: soot over the paint, its lamps are out.
function burnt(o) {
  const a = o.isMesh && o.geometry.attributes, T = a && a.tone, S = a && a.sort, P = a && a.position; if (!T || !S) return;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.sqrt(0.09 + 0.24 * (0.5 + 0.5 * Math.sin(x * 6.1 + z * 4.3) * Math.sin(y * 8.7 - x * 2.9 + z * 2.1))), dead = S.getZ(i) > 0.5 ? 0.45 : 1, m = (T.getX(i) + T.getY(i) + T.getZ(i)) / 3; T.setXYZW(i, mix(T.getX(i), m, 0.25) * k * dead, mix(T.getY(i), m, 0.25) * k * dead, mix(T.getZ(i), m, 0.25) * k * dead, T.getW(i)); S.setXYZW(i, S.getX(i) * 0.6, Math.max(0.62, S.getY(i)), 0, dead < 1 ? 1 : S.getW(i)); }
}
// One twig of the hedge: three leaves, each with its outline and its veins from the picture of a real one, folded along the middle. No holes in the picture
// are needed (nothing see-through), so it is as cheap as it looks. [base, tip, left side, right side] in points of the picture.
const HEDGE_LEAVES = [[[641, 554], [675, 647], [[632, 572], [638, 603], [657, 632]], [[664, 565], [679, 592], [678, 625]]], [[566, 181], [569, 58], [[596, 168], [609, 130], [600, 82]], [[549, 160], [546, 120], [553, 88]]], [[313, 641], [353, 752], [[300, 660], [304, 700], [325, 735]], [[333, 646], [362, 680], [370, 712]]]];
function hedgeTwig() {
  const P = [], U = [], C = [], I = [], put = (x, y, z, u, v, c) => { P.push(x, y, z); U.push(u / 768, 1 - v / 768); C.push(...c); return P.length / 3 - 1; };
  HEDGE_LEAVES.forEach(([b, t, L, Q], n) => {
    const [y0, turn, size, out] = [[0.005, 0.95, 0.088, 0.35], [0.03, -0.85, 0.080, 0.2], [0.05, 0.1, 0.092, 0.05]][n], dx = t[0] - b[0], dy = t[1] - b[1], len = Math.hypot(dx, dy), ca = Math.cos(turn), sa = Math.sin(turn), co = Math.cos(out), so = Math.sin(out);
    const at = q => { const ex = q[0] - b[0], ey = q[1] - b[1], al = (ex * dx + ey * dy) / len / len, ac = (ex * -dy + ey * dx) / len / len, z = Math.abs(ac) * 0.42 - 0.16 * al * al, y = al * co - z * so, w = z * co + al * so; return put((ac * ca + y * sa) * size, y0 + (y * ca - ac * sa) * size, w * size, q[0], q[1], [1, 1, 1]); };
    const root = at(b), mid = at([b[0] + dx * 0.48, b[1] + dy * 0.48]), tip = at(t); for (const [S, flip] of [[L, 0], [Q, 1]]) { const k = [root, ...S.map(at), tip]; for (let i = 0; i < 4; i++) flip ? I.push(mid, k[i + 1], k[i]) : I.push(mid, k[i], k[i + 1]); }
  });
  const stem = [0.42, 0.30, 0.20], a = put(-0.004, -0.05, -0.004, 655, 600, stem), b = put(0.004, -0.05, -0.004, 655, 600, stem), c = put(0, 0.062, 0, 655, 600, stem); I.push(a, b, c);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); return q;
}
// Twigs all over a row of round shapes: [x, y, z, half width, half height, half depth]. Dark green in the depth, some dry and brown, wet enough to shine under a lamp; and what the kart tore off lies in front.
const HEDGE_TONE = ['#50693f', '#445c36', '#5b7046', '#3b5130', '#4c5f38'], HEDGE_DRY = ['#6b5038', '#56422e', '#786242'];
function leafCoat(g, blobs, n, r) {
  const im = new THREE.InstancedMesh(geo('hedge-twig', hedgeTwig), track(new THREE.MeshStandardMaterial({ map: leafPhoto('leaf_bush'), vertexColors: true, roughness: 0.48, side: THREE.DoubleSide })), n), c = new THREE.Color(), N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Matrix4(), rn = () => r() * 2 - 1;
  const inside = b => blobs.some(q => q !== b && ((P.x - q[0]) / q[3]) ** 2 + ((P.y - q[1]) / q[4]) ** 2 + ((P.z - q[2]) / q[5]) ** 2 < 0.72);
  for (let i = 0; i < n; i++) {
    const deep = r() < 0.34, fallen = i % 29 === 7; let j = 1; if (fallen) { P.set(rn() * 1.5, 0.012, 1.15 + r() * 1.2); N.set(rn() * 0.25, 1, rn() * 0.25).normalize(); Y.set(rn(), 0, rn()); }
    else { for (let k = 0; k < 7; k++) { const b = blobs[(i + k * 5) % blobs.length], a = r() * TAU, y = r() * 1.75 - 0.75, e = Math.sqrt(Math.max(0, 1 - y * y)); j = deep ? 0.86 + r() * 0.08 : 0.96 + r() * r() * 0.2; N.set(Math.cos(a) * e, y, Math.sin(a) * e); P.set(b[0] + N.x * b[3] * j, b[1] + N.y * b[4] * j, b[2] + N.z * b[5] * j); if (P.y > 0.05 && !inside(b)) break; } if (P.y < 0.05) P.y = 0.05 + r() * 0.2; Y.set(N.x * 0.5 + rn() * 0.75, 0.55 + rn() * 0.6, N.z * 0.5 + rn() * 0.75); N.x += rn() * 0.55; N.y += rn() * 0.45 + 0.15; N.z += rn() * 0.55; N.normalize(); }
    X.crossVectors(Y, N).normalize(); Y.crossVectors(N, X); const k = 0.8 + r() * 0.45; M.makeBasis(X.multiplyScalar(k), Y.multiplyScalar(k), N.multiplyScalar(k)).setPosition(P); im.setMatrixAt(i, M);
    const dry = r() < (fallen ? 0.5 : 0.055); im.setColorAt(i, c.set(dry ? HEDGE_DRY[Math.floor(r() * 3)] : HEDGE_TONE[Math.floor(r() * 5)]).multiplyScalar((deep && !fallen ? 0.36 : 0.56) * (0.85 + r() * 0.3)));
  }
  im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.userData.all = n; g.add(im); return im;
}
// The body under the twigs shows leaves too, one piece of the picture on every face: where twigs are few one sees more leaves in the dark, not a black ball.
function leafSkin(ge, r) { const U = ge.attributes.uv; for (let i = 0; i < U.count; i += 3) { const x = 0.32 + r() * 0.36, y = 0.32 + r() * 0.36, a = r() * TAU; for (let k = 0; k < 3; k++) U.setXY(i + k, x + 0.17 * Math.cos(a + k * TAU / 3), y + 0.17 * Math.sin(a + k * TAU / 3)); } return ge; }
// Fewer twigs from far away and on a weak computer, never larger ones: every part of the row has its share of the first ones.
function thinHedge(im) { const d = Math.hypot(R.camera.position.x - HEDGE.x, R.camera.position.z - HEDGE.z), q = GFX.quality, k = q === 'light' ? 0.5 : q === 'low' ? 0.7 : 1; im.count = Math.round(im.userData.all * k * (1 - 0.65 * clamp((d - 9) / 16, 0, 1))); }
function makeGlove(old) { // a long white glove, a little open, covered in silver dust; the other one has hung in the works of a clock
  const g = new THREE.Group(), L = [], cloth = new THREE.MeshStandardMaterial(old ? { color: '#c9bfa9', roughness: 0.8 } : { color: '#e6e1d8', roughness: 0.6, emissive: '#aebcff', emissiveIntensity: 0.22 }); L.push(placed(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 14, 6), 0, -0.24, 0), placed(new THREE.SphereGeometry(0.062, 14, 10), 0, 0, 0, 0, 0, 0, 0.95, 1.2, 0.5), placed(new THREE.TorusGeometry(0.076, 0.009, 6, 16), 0, -0.45, 0, Math.PI / 2));
  for (const [x, l, a] of [[-0.042, 0.1, 0.16], [-0.015, 0.125, 0.04], [0.014, 0.12, -0.05], [0.041, 0.095, -0.18]]) L.push(placed(new THREE.CapsuleGeometry(0.0135, l, 4, 8), x - Math.sin(a) * l * 0.5, 0.06 + l * 0.5, 0, 0, 0, a)); L.push(placed(new THREE.CapsuleGeometry(0.0145, 0.075, 4, 8), 0.075, 0.005, 0.01, 0, 0, -0.85)); const ge = mergeAll(L), P = ge.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = clamp(-y / 0.45, 0, 1); P.setXYZ(i, x + 0.012 * Math.sin(y * 46 + z * 20) * w, y, z + 0.010 * Math.sin(y * 61 + x * 34) * (0.3 + w) + (y > 0.06 ? -(y - 0.06) * (y - 0.06) * 2.2 : 0)); } ge.computeVertexNormals(); const m = mesh(ge, cloth, 0, 0, 0, g); m.castShadow = !!old; if (!old) glow('#c8d6ff', 0.8, 0, 0, 0, g, 0.35); return g; // leather, with folds
}
// The way of the thief: from the ladder, past the Refuge, through the woods, along the road, and up the wall beside the gate.
const TRAIL_WAY = [[71.2, 107.4], [76, 102.2], [84, 102.4], [92.4, 105.6], [97.4, 105.0], [100.2, 102.6], [104.4, 102.2], [107.4, 98.9], [108.6, 95.4], [108.9, 92.2], [110.9, 89.3],  [116.9, 81.2], [112.4, 74.2], [104.4, 68.2], [102.6, 60.5], [97.6, 57.0], [96.0, 53.2], [94.9, 49.6], [91.8, 45.9], [87.8, 43.2], [87.1, 39.6], [89.0, 35.5], [90.6, 30], [94.6, 23], [87.4, 18.6], [80.2, 17.2], [74.6, 23.2], [69.8, 28.2], [65.6, 27.8]];
function trailPrints() {
  const list = [], pts = []; for (let i = 0; i + 1 < TRAIL_WAY.length; i++) { const p = q => TRAIL_WAY[clamp(q, 0, TRAIL_WAY.length - 1)], A = p(i - 1), B = p(i), C = p(i + 1), D = p(i + 2), n = Math.ceil(Math.hypot(C[0] - B[0], C[1] - B[1]) / 0.2); for (let k = 0; k < n; k++) { const t = k / n, f = j => 0.5 * (2 * B[j] + (C[j] - A[j]) * t + (2 * A[j] - 5 * B[j] + 4 * C[j] - D[j]) * t * t + (3 * B[j] - A[j] - 3 * C[j] + D[j]) * t * t * t); pts.push([f(0), f(1)]); } }
  let run = 0, side = 1; for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1]; run += Math.hypot(dx, dz); if (run < 1.05) continue; run = 0; side *= -1; const a = Math.atan2(dz, dx); let x = pts[i][0] - Math.sin(a) * 0.17 * side, z = pts[i][1] + Math.cos(a) * 0.17 * side; list.push([x, z, a + side * 0.12, 0.8]); }
  CS.way = list.map(q => [q[0], q[1]]); const w = gateWall(); for (let i = 0; i < 9; i++) list.push([w.x + w.nx * 0.03 - w.nz * (i % 2 ? 0.17 : -0.17), w.z + w.nz * 0.03 + w.nx * (i % 2 ? 0.17 : -0.17), 0, 0.66, 0.7 + i * 0.62, [Math.atan2(w.nx, w.nz)]]); return list;
}
// The face of the left gate tower, seen from the road.
const gateWall = () => { const c = Math.cos(NGATE.a), s = Math.sin(NGATE.a), side = -3.5; return { x: NGATE.x - s * side - c * 1.36, z: NGATE.z + c * side - s * 1.36, nx: -c, nz: -s }; };
function buildNightGate(g) {
  const V = CS.V, q = new THREE.Group(), L = [], St = [], r = seededRandom(31), arch = []; q.position.set(NGATE.x, 0, NGATE.z); q.rotation.y = -NGATE.a; // x: into the Citadel, z: across the road
  for (const s of [-1, 1]) { St.push(placed(new THREE.BoxGeometry(2.7, 6.4, 2.3, 3, 6, 3), 0, 3.2, s * 3.5)); for (const [x, z] of [[-1, -0.8], [0, -0.8], [1, -0.8], [-1, 0.8], [0, 0.8], [1, 0.8]]) if (r() < 0.75) St.push(placed(new THREE.BoxGeometry(0.62, 0.7, 0.6), x, 6.7, s * 3.5 + z, 0, 0, (r() - 0.5) * 0.1)); St.push(placed(new THREE.BoxGeometry(1.6, 2.6, 5.5), 0.3, 1.1, s * 7)); }
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; const k = i === 5 ? 0.22 : i % 2 ? 0.05 : 0; arch.push(placed(new THREE.BoxGeometry(1.7 + k, 0.75 + k, 0.86), 0, 3.35 + Math.sin(a) * (1.6 + k / 2), Math.cos(a) * (2.35 + k / 2), -a + Math.PI / 2)); } const wall = mesh(mergeAll([...St, ...arch]), blackStone('gate'), 0, 0, 0, q); /* wedge stones, and the large one in the middle: js/blackstone.js follows them */ wall.receiveShadow = true;
  for (let i = -5; i <= 5; i++) { L.push(placed(new THREE.CylinderGeometry(0.045, 0.045, 4.2, 6), 0, 2.05, i * 0.38)); L.push(placed(new THREE.ConeGeometry(0.075, 0.2, 6), 0, -0.02, i * 0.38, Math.PI)); } for (let i = 0; i < 5; i++) L.push(placed(new THREE.BoxGeometry(0.05, 0.08, 4.1), 0, 0.5 + i * 0.85, 0)); V.bars = mesh(mergeAll(L), mat('#3a3842', { metal: true, rough: 0.6 }), 0, 0, 0, q); g.add(q);
  const c = Math.cos(NGATE.a), s = Math.sin(NGATE.a); for (const u of [-1.7, -0.6, 0.6, 1.7]) addCollider({ x: (NGATE.x - s * u) * PX, y: (NGATE.z + c * u) * PX, get r() { return NGATE.h > 1.9 ? -9999 : 0.62 * PX; }, tall: false }); for (const u of [-3.5, 3.5]) addCollider({ x: (NGATE.x - s * u) * PX, y: (NGATE.z + c * u) * PX, r: 1.35 * PX, tall: true });
  LIFTS.push(V.gateLift = { gate: true, at: () => (onNocturne() && !nightBook().gate ? { x: NGATE.x, y: 1.8, z: NGATE.z, r: 2 } : null), far: 10, high: 3.4, last: 1.3, down() { nightBook().gate = 1; NGATE.h = 3.4; NGATE.done = true; sfx('land'); shakeCamera(5); saveGame(); nightOnce('N46', N.N46); } });
}
// The stone with your name. It is true, and nobody here can explain it.
const STONE = { x: 23, z: 121, a: 2.6 }; // a: where its face looks
// Old granite, wet, with moss in its corners. The letters are really cut: the picture is made as a relief first, and its slopes catch the lantern.
function stoneMaps(name) {
  const key = 'own-stone-' + name; if (CITY_TEX[key]) return CITY_TEX[key]; const W = 640, H = 1080, r = seededRandom(17), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let px = 118; do { px -= 4; c.font = `600 ${px}px Georgia, "Times New Roman", serif`; } while (c.measureText(name).width * 1.09 > W * 0.80 && px > 20); { let x = W / 2 - c.measureText(name).width * 1.09 / 2; for (const q of name) { const w = c.measureText(q).width * 1.09; c.save(); c.translate(x + w / 2, H * 0.35 + (r() - 0.5) * px * 0.07); c.rotate((r() - 0.5) * 0.07); c.scale(0.96 + r() * 0.08, 0.96 + r() * 0.09); c.fillText(q, 0, 0); c.restore(); x += w; } } // every letter by itself, by hand
  c.lineWidth = 5; c.beginPath(); c.moveTo(W * 0.23, H * 0.438); c.lineTo(W * 0.50, H * 0.441); c.lineTo(W * 0.77, H * 0.436); c.stroke(); c.lineWidth = 8; for (let i = 0; i < 11; i++) { const x = W * (0.235 + 0.05 * i + (i > 4 ? 0.012 : 0) + (i > 9 ? 0.012 : 0)); c.lineWidth = 6 + r() * 4; c.beginPath(); c.moveTo(x, H * 0.622 + r() * 9); c.lineTo(x + (r() - 0.5) * 9, H * 0.682 + r() * 10); c.stroke(); } // eleven strokes, with a knife, not all by the same hand
  const scar = (x, y, a, n, w) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(a) * 19, Y = y + Math.sin(a) * 19; c.lineWidth = Math.max(1, w * (1 - i / n)); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); x = X; y = Y; a += (r() - 0.5) * 1.1; } }; scar(W * 0.97, H * 0.13, 2.3, 22, 6); scar(W * 0.02, H * 0.80, -0.5, 15, 5); scar(W * 0.62, H * 0.99, -1.9, 9, 3);
  const cut = c.getImageData(0, 0, W, H).data, D = new Float32Array(W * H), T = new Float32Array(W * H); for (let i = 0; i < D.length; i++) D[i] = cut[i * 4] / 255; const blur = (A, B, n) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -n; k <= n; k++) s += A[y * W + Math.min(W - 1, Math.max(0, x + k))]; B[y * W + x] = s / (2 * n + 1); } for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { let s = 0; for (let k = -n; k <= n; k++) s += B[Math.min(H - 1, Math.max(0, y + k)) * W + x]; A[y * W + x] = s / (2 * n + 1); } }; blur(D, T, 2); blur(D, T, 2);
  const L = 256, R1 = new Float32Array(L * L); for (let i = 0; i < R1.length; i++) R1[i] = r(); const no = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (Y & 255) * L, b = (Y + 1 & 255) * L, e = X & 255, f = X + 1 & 255; return (R1[a + e] * (1 - u) + R1[a + f] * u) * (1 - v) + (R1[b + e] * (1 - u) + R1[b + f] * u) * v; };
  const hg = new Float32Array(W * H), col = new Uint8ClampedArray(W * H * 4), nor = new Uint8ClampedArray(W * H * 4), rgh = new Uint8ClampedArray(W * H * 4), put = (A, i, a, b, d) => { A[i] = a; A[i + 1] = b; A[i + 2] = d; A[i + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, big = no(x * 0.009, y * 0.009), mid = no(x * 0.034 + 40, y * 0.034), sm = no(x * 0.13, y * 0.13 + 70), gr = no(x * 0.46 + 9, y * 0.46), gr2 = no(x * 0.41, y * 0.41 + 33), pit = Math.max(0, no(x * 0.075 + 11, y * 0.075) - 0.72) * 3.2, d = Math.min(1, D[i] * 1.12), ex = Math.min(x, W - x) / W, up = 1 - y / H;
    const rub = Math.max(0, 1 - Math.hypot((x - W / 2) / (W * 0.24), (y - H * 0.52) / (H * 0.047))), edge = Math.max(0, 1 - Math.min(ex * 7.5, up * 5.5 + ex * 2.2)), wild = no(x * 0.017 + 5, y * 0.021) * 0.65 + sm * 0.35, moss = clamp(((1 - up) * (1 - up) * 1.05 + edge * 0.62 + wild * 0.95 + d * 0.16 - 1.13) * 5.5, 0, 1) * (1 - rub), lich = clamp((no(x * 0.024 + 90, y * 0.024 + 12) * 0.7 + sm * 0.3 - 0.665) * 16, 0, 1) * (1 - moss) * (1 - rub), wet = clamp((no(x * 0.030 + 7, y * 0.0045) * 0.75 + mid * 0.25 - 0.46) * 5, 0, 1);
    hg[i] = big * 9 + mid * 5 + sm * 2.0 * (1 - rub * 0.8) + gr * 1.05 * (1 - rub * 0.7) - pit * 4 - d * 11.5 + moss * (2.4 + 3.6 * gr2) + lich * 0.9;
    let R2 = 92 + big * 26 - 10 + (mid - 0.5) * 26, G2 = R2 * 0.985, B2 = R2 * 0.955; if (gr > 0.70) { R2 *= 0.42; G2 *= 0.42; B2 *= 0.46; } else if (gr2 > 0.70) { R2 = R2 * 1.42 + 8; G2 = G2 * 1.38 + 7; B2 = B2 * 1.34 + 6; } else if (gr2 < 0.27) { R2 *= 1.12; G2 *= 0.98; B2 *= 0.92; }
    const mix3 = (a, b, e, k) => { R2 += (a - R2) * k; G2 += (b - G2) * k; B2 += (e - B2) * k; }; mix3(146, 144, 122, lich * 0.55); mix3(134, 131, 126, rub * 0.45); mix3(30 + gr2 * 34, 40 + gr2 * 40, 15 + gr2 * 12, moss * 0.95); const k = (1 - 0.66 * d) * (1 - 0.34 * wet) * (1 - pit * 0.5) * (0.82 + 0.18 * (1 - edge)); put(col, i * 4, R2 * k * 0.74, G2 * k * 0.76, B2 * k * 0.79); put(rgh, i * 4, 0, 255 * clamp(0.80 - 0.50 * wet + 0.35 * moss + 0.1 * (gr - 0.5) + d * 0.2, 0.22, 1), 0);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, a = hg[y * W + Math.min(W - 1, x + 1)] - hg[y * W + Math.max(0, x - 1)], b = hg[Math.min(H - 1, y + 1) * W + x] - hg[Math.max(0, y - 1) * W + x], nx = -a * 0.42, ny = b * 0.42, l = 1 / Math.hypot(nx, ny, 1); put(nor, i * 4, (nx * l * 0.5 + 0.5) * 255, (ny * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255); }
  const tex = (n, d, data) => cityTexture(key + n, W, H, q => q.putImageData(new ImageData(d, W, H), 0, 0), { data }); return (CITY_TEX[key] = { map: tex('-c', col), normalMap: tex('-n', nor, true), roughnessMap: tex('-r', rgh, true) });
}
function buildStone(g, y) {
  const q = new THREE.Group(), w = 0.96, h = 1.55, r = seededRandom(41), maps = ownStone(), out = []; // its outline: nobody ever sawed it, and a corner is gone
  { const E = [[-0.5, -0.2], [-0.49, 0.35], [-0.475, 0.72], [-0.43, 0.87], [-0.30, 0.965], [-0.10, 1.0], [0.12, 0.99], [0.235, 0.955], [0.30, 0.895], [0.395, 0.865], [0.445, 0.78], [0.48, 0.55], [0.50, 0.2], [0.50, -0.2]]; for (let i = 0; i + 1 < E.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, j = i ? 1 : 0; out.push(new THREE.Vector2((mix(E[i][0], E[i + 1][0], t) + (r() - 0.5) * 0.014) * w, (mix(E[i][1], E[i + 1][1], t) + (r() - 0.5) * 0.010 * j) * h)); } out.push(new THREE.Vector2(w * 0.5, -0.2 * h)); }
  const ge = track(new THREE.ExtrudeGeometry(new THREE.Shape(out), { depth: 0.17, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 1 })), P = ge.attributes.position, U = ge.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), Y = P.getY(i), z = P.getZ(i); U.setXY(i, clamp(x / 1.04 + 0.5 + (Math.abs(z - 0.085) < 0.086 ? (z - 0.085) * 0.6 : 0), 0.01, 0.99), clamp(Y / (h * 1.03), 0.01, 0.99)); } const m = mesh(ge, track(new THREE.MeshStandardMaterial({ ...maps, roughness: 1, normalScale: new THREE.Vector2(1.15, 1.15) })), 0, 0, -0.17, q); m.castShadow = m.receiveShadow = true;
  { const rock = scanMaterial('#77736a', 'stone', 1, { roughness: 0.8 }), earth = scanMaterial('#3c3128', 'stone', 1, { roughness: 1 }); mesh(sculpt(new THREE.IcosahedronGeometry(0.9, 3), 0.12, 3, 8), earth, 0, -0.04, 1.15, q).scale.set(0.62, 0.20, 1.25); for (const [x, z, s, k] of [[-0.62, 0.10, 0.17, 1], [0.58, -0.12, 0.22, 2], [-0.36, 0.20, 0.085, 3], [0.33, 0.17, 0.07, 4], [-0.80, -0.22, 0.13, 5]]) { const o = mesh(sculpt(new THREE.IcosahedronGeometry(s, 2), 0.25, 3, k), rock, x, s * 0.25, z, q); o.scale.y = 0.66; o.rotation.y = k; o.castShadow = true; } }
  { const l = makeLantern(), D = l.userData; D.flame.visible = D.halo.visible = false; D.glass = null; l.children.forEach(o => { if (o.material && o.material.transparent && o.isMesh) o.material = mat('#0c0b0c', { rough: 0.35 }); }); l.scale.setScalar(1.45); l.position.set(0.60, 0.30, 0.30); l.rotation.set(0.10, 0.5, -0.16); q.add(l); } // a lantern somebody left; it has burnt down long ago
  { const L = [], G1 = [], rr = seededRandom(3); for (let i = 0; i < 7; i++) { const x = -0.26 + (rr() - 0.5) * 0.28, z = 0.32 + (rr() - 0.5) * 0.12, a = rr() * TAU, X = x + Math.cos(a) * 0.05, Z = z + 0.12 + rr() * 0.08; G1.push(placed(new THREE.CylinderGeometry(0.0035, 0.0035, 0.20, 5), (x + X) / 2, 0.15, (z + Z) / 2, Math.PI / 2 - 0.12, 0, rr() - 0.5)); for (let k = 0; k < 6; k++) { const b = k / 6 * TAU; L.push(placed(new THREE.SphereGeometry(0.021, 7, 5), X + Math.cos(b) * 0.021, 0.165 + 0.012 * rr(), Z + Math.sin(b) * 0.021, 0.3, -b, 0, 1, 0.32, 0.62)); } } mesh(mergeAll(L), mat('#d8d4c6', { rough: 0.85 }), 0, 0, 0, q); mesh(mergeAll(G1), mat('#39452c', { rough: 0.9 }), 0, 0, 0, q); } // white flowers, and they are fresh
  packTown(q); q.position.set(STONE.x, y(STONE.x, STONE.z), STONE.z); q.rotation.y = STONE.a; q.rotation.z = 0.045; g.add(q); addCollider({ x: STONE.x * PX, y: STONE.z * PX, r: 0.55 * PX }); CS.V.stoneY = q.position.y;
}
function stoneFilm() { // one second longer than comfortable
  nightTold('N79'); const { x, z, a } = STONE, h = hillAt(x, z) + CS.V.stoneY, f = [Math.sin(a), Math.cos(a)], s = [Math.cos(a), -Math.sin(a)], lio = LIO.mode === 'follow', at = (d, e, y) => [x + f[0] * d + s[0] * e, h + y, z + f[1] * d + s[1] * e], say = q => () => filmSay(...q), p = G.player, stand = at(0.92, -0.98, 0), clear = filmClears([[at(1.4, 0.2, 0)[0], at(1.4, 0.2, 0)[2], 1.6]]);
  const go = (A, B, L, L2 = L) => (t, pos, look) => { const k = easeIO(t); pos.set(mix(A[0], B[0], k), mix(A[1], B[1], k), mix(A[2], B[2], k)); look.set(mix(L[0], L2[0], k), mix(L[1], L2[1], k), mix(L[2], L2[2], k)); }; scoreHush(24); p.x = stand[0] * PX; p.y = stand[2] * PX; p.angle = Math.atan2(at(0, 0.1, 0)[2] - stand[2], at(0, 0.1, 0)[0] - stand[0]); R.handsFree = true;
  const tick = () => { const sway = Math.sin(G.time * 1.1) * 0.012, l = at(0.36 + sway, -0.50, 0.98), hand = at(0.36 + sway, -0.52, 1.27); LN.film = { x: l[0], y: l[1], z: l[2], s: 1.15, hand }; CS.filmLamp = [l[0], l[2], 2.7, l[1]]; }; tick(); // your own hand holds the light, low and from the side, so that every cut has a shadow
  playCine([{ dur: 5.0, fov: 40, tick, start: say(N.N79), at: go(at(4.6, 1.7, 1.5), at(3.6, 1.1, 1.35), at(0, -0.2, 0.9)) }, { dur: lio ? 6.2 : 3.2, fov: 36, tick, start: lio ? say(N.N80) : undefined, at: go(at(2.6, 0.55, 1.24), at(2.25, 0.32, 1.16), at(0.1, -0.16, 0.90)) }, { dur: 3.6, fov: 36, tick, at: go(at(2.25, 0.32, 1.16), at(2.05, 0.24, 1.12), at(0.1, -0.16, 0.90), at(0.1, -0.15, 0.90)) }, { dur: 5.4, fov: 36, tick, start: say(N.N93), at: go(at(2.05, 0.24, 1.12), at(1.92, 0.19, 1.10), at(0.1, -0.15, 0.90)) }, { dur: 2.0, fov: 36, tick, at: go(at(1.92, 0.19, 1.10), at(1.92, 0.19, 1.10), at(0.1, -0.15, 0.90)) }], () => { clear(); CS.filmLamp = LN.film = null; R.handsFree = false; R.cam.ready = false; });
}
function buildGrave(g, y) { // Dob's work: a hole, a heap, a spade, and a headstone that has heard this story before
  const q = new THREE.Group(), x = 58.6, z = 114.6, Y = y(x, z); q.position.set(x, Y, z); q.rotation.y = 0.5; const heap = mesh(sculpt(new THREE.IcosahedronGeometry(0.9, 2), 0.2, 3, 5), scanMaterial('#4a3d30', 'stone', 1, { roughness: 1 }), 1.2, 0.05, 0.1, q); heap.scale.set(0.8, 0.5, 1.2); mesh(box(0.95, 0.02, 1.9), mat('#0b0a0c', { rough: 1 }), 0, 0.03, 0, q).castShadow = false; for (const s of [-1, 1]) { mesh(box(0.09, 0.07, 2.0), darkWood(), s * 0.52, 0.05, 0, q); mesh(box(1.1, 0.07, 0.09), darkWood(), 0, 0.05, s * 1.0, q); }
  const spade = new THREE.Group(); mesh(cyl(0.02, 0.02, 1.2, 8), darkWood(), 0, 0.75, 0, spade); mesh(box(0.2, 0.28, 0.02), mat('#7f858c', { metal: true, rough: 0.4 }), 0, 0.1, 0, spade); mesh(box(0.16, 0.03, 0.03), darkWood(), 0, 1.36, 0, spade); spade.position.set(1.25, 0.3, -0.2); spade.rotation.z = -0.2; q.add(spade);
  const st = mesh(geo('dob-stone', () => { const s = new THREE.Shape(); s.moveTo(-0.36, 0); s.lineTo(-0.36, 0.7); s.absarc(0, 0.7, 0.36, Math.PI, 0, true); s.lineTo(0.36, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); }), stone(), 0, 0, -1.4, q); st.rotation.z = 0.05; packTown(q); g.add(q); addCollider({ x: x * PX, y: z * PX, r: 0.9 * PX });
}
function makeCountess() { // one of the drowned court, and the grandest of them: veil, crown and collar, no face; one long white glove, and one bare arm
  const g = new THREE.Group(), b = new THREE.Group(), pale = new THREE.MeshStandardMaterial({ color: '#d9d4d0', roughness: 0.6 }), kid = new THREE.MeshStandardMaterial({ color: '#f2efe8', roughness: 0.7 }), body = courtMesh(1, courtCloth({ color: '#b9adc4', emissive: '#7c78a0', emissiveIntensity: 0.08, roughness: 0.55 }), true); body.setMatrixAt(0, new THREE.Matrix4()); body.userData.pose.setXYZW(0, 0.02, 0, 0, 5); body.castShadow = true; b.add(body);
  const limb = (L, r0, r1, m, p, y) => mesh(placed(new THREE.CylinderGeometry(r1, r0, L, 12), 0, -L / 2, 0), m, 0, y, 0, p), arm = (s, glove) => { const p = pivot(s * 0.225, 1.80, 0.02, b); limb(0.33, 0.034, 0.045, pale, p, 0); const f = pivot(0, -0.32, 0, p); if (glove) limb(0.10, 0.046, 0.05, kid, p, -0.24); limb(0.30, glove ? 0.032 : 0.024, glove ? 0.044 : 0.034, glove ? kid : pale, f, 0); const h = pivot(0, -0.31, 0, f); mesh(sphere(0.036, 12, 10), glove ? kid : pale, 0, -0.035, 0, h).scale.set(0.95, 1.35, 0.55); for (let i = 0; i < 4; i++) mesh(capsule(0.0085, 0.07), glove ? kid : pale, (i - 1.5) * 0.017, -0.115 + Math.abs(i - 1.4) * 0.006, 0.004 * i, h); mesh(capsule(0.0095, 0.045), glove ? kid : pale, -s * 0.042, -0.055, 0.01, h).rotation.z = -s * 0.6; packTown(f); packTown(p, [f]); p.userData.fore = f; return p; }, L = arm(1, true), R0 = arm(-1, false);
  g.add(b); g.userData = { body: b, height: 2.6, pose: body.userData.pose, armL: L, armR: R0, kind: 'countess' }; return g;
}
const mergeOwn = list => { const m = mergeAll(list), i = R.disposables.indexOf(m); if (i >= 0) R.disposables.splice(i, 1); return m; }; // a merged shape that several worlds share (inside geo())
function viewCountess(m, q) {
  const u = m.userData, t = viewTime(), y = terrainY(COACH.x, COACH.z) - hillAt(COACH.x, COACH.z), hx = G.player.x / PX, hz = G.player.y / PX, near = nearHero(COACH.x, COACH.z, 8), show = CS.bare && G.time - CS.bare < 7 ? 1 : 0; m.position.set(COACH.x, y + 2.26 + 0.03 * Math.sin(t * 0.8), COACH.z); m.rotation.y = lerpAngle(m.rotation.y, near ? Math.atan2(hx - COACH.x, hz - COACH.z) : 0.6 + 0.4 * Math.sin(t * 0.3), 0.08);
  if (countessActs(m, near, show)) return;
  u.show = (u.show || 0) + (show - (u.show || 0)) * 0.05; u.armL.rotation.set(-0.42 + 0.03 * Math.sin(t * 0.7), 0, 0.10); u.armL.userData.fore.rotation.set(-1.45, 0, -0.55); u.armR.rotation.set(-0.35 - 1.05 * u.show, 0, -0.10 - 0.25 * u.show); u.armR.userData.fore.rotation.set(-1.35 + 0.75 * u.show, 0, 0.6 - 0.6 * u.show); u.pose.setX(0, 0.04 + 0.03 * Math.sin(t * 0.5) + 0.10 * u.show); u.pose.needsUpdate = true; u.body.rotation.z = 0;
}
const OTTO5 = { ask: null, gltf: null }; // her body (assets/countess.js, js/countessbody.js); until it is there she is one of the court
function askCountess() { if (OTTO5.ask || !window.SF_ASSETS || !SF_ASSETS.countess || !window.CountessActor) return; OTTO5.ask = parseGlb('countess').then(g => { SF_ASSETS.countess = null; OTTO5.gltf = g; setTimeout(photographPeople, 900); }).catch(e => { OTTO5.failed = true; console.warn('The Countess stays simple:', e); }); }
const countessSits = () => { const A = new CountessActor(OTTO5.gltf, { clone: THREE.SkeletonUtils.clone }), g = new THREE.Group(); g.add(A.root); A.play('idle', { fade: 0 }); A.update(0.6); return g; }; // for her portrait
function countessActs(m, near, show) {
  const u = m.userData, F = MN.film, c = R.camera.position, d = Math.hypot(c.x - COACH.x, c.z - COACH.z); if (d < 60 || F) askCountess(); if (!OTTO5.gltf) { u.body.visible = !bodySoon('countess', OTTO5); return !u.body.visible; }
  if (!u.actor) { const A = u.actor = new CountessActor(OTTO5.gltf, { clone: THREE.SkeletonUtils.clone }), M = A.material, hem = M.onBeforeCompile; foot = A.foot = { value: 0 }; M.onBeforeCompile = s => { hem(s); s.uniforms.foot = foot; s.fragmentShader = 'uniform float foot;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.46) * foot * (0.10 + 0.90 * pow(max(0.0, dot(normal, vec3(0.36, -0.42, 0.83))), 1.5)); // the two lamps of the coach, from below\n { float edge = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0); totalEmissiveRadiance += vec3(0.17, 0.17, 0.24) * pow(edge, 3.0); }'); }; M.customProgramCacheKey = () => 'countess5'; M.needsUpdate = true; u.body.visible = false; m.add(A.root); A.play('idle', { fade: 0 }); track({ dispose: () => { M.dispose(); A.root.traverse(o => { if (o.isSkinnedMesh) { o.skeleton.dispose(); if (o.customDepthMaterial) o.customDepthMaterial.dispose(); } }); } }); }
  const A = u.actor; if (F) m.rotation.y = -0.85; A.root.visible = d < 70 || !!F; A.foot.value = damp(A.foot.value, morningCame() || F ? 0 : 0.95 + 0.05 * Math.sin(viewTime() * 7.3), 3, R.ldt); if (!A.root.visible) return true; A.far = d > 16 && !F; for (const o of [A.high, A.low]) o.castShadow = d < 30;
  const D = G.dialogue, says = !!D && (D.lines[D.i] || [])[0] === 'ottoline', free = !A.then && !['curtsey', 'wave'].some(n => A.now === n && A.time < A.clips[n].getClip().duration - 0.05), later = morningCame() && !F;
  if (F) { const t = F.t - F.otto; if (t > 0) { if (u.film !== F) { u.film = F; u.act = 0; A.play('idle', { fade: 0 }); } if (u.act === 0 && t > 2.2) { u.act = 1; A.play('wave', { then: 'idle' }); } if (u.act === 1 && t > 5.4) { u.act = 2; A.play('lower', { then: 'bare' }); } } } // goodnight, and then the mask goes down: there is nobody behind it, and it does not matter
  else if (free) { if (show && !(says && D.i > 0)) { if (A.now !== 'show_idle') A.play('show', { then: 'show_idle' }); } else if (says) A.play('speak'); else if (!u.bowed && met('ottoline') >= 9 && near && !D) { u.bowed = true; A.play('curtsey', { then: later ? 'bare' : 'idle' }); } else A.play(later ? 'bare' : 'idle', { fade: 0.8 }); }
  const hx = G.player.x / PX, hz = G.player.y / PX; A.look(near && !F ? csV.set(hx, 1.5 + hillAt(hx, hz) - hillAt(COACH.x, COACH.z), hz) : null, 0.9); A.update(R.ldt); return true;
}
function buildCoach(g, y) { // the Runaway Hearse: black, tall, one wheel in the ditch, and very good curtains
  const q = new THREE.Group(), b = new THREE.Group(), black = scanMaterial('#26222c', 'planks', 1.4, { roughness: 0.45 }), gold = mat('#c09a4a', { metal: true, rough: 0.35 }), glass = new THREE.MeshStandardMaterial({ color: '#7f2a3a', roughness: 0.3, emissive: '#4a1420', emissiveIntensity: 0.4 }), wood = darkWood(); q.position.set(COACH.x, y(COACH.x, COACH.z), COACH.z); q.rotation.set(0, COACH.a, 0.05);
  mesh(box(1.5, 1.25, 2.7), black, 0, 1.4, 0, b); mesh(box(1.7, 0.1, 2.95), black, 0, 2.08, 0, b); mesh(box(1.78, 0.05, 3.03), gold, 0, 2.15, 0, b); mesh(box(1.3, 0.14, 2.5), black, 0, 2.24, 0, b); for (const s of [-1, 1]) for (const z of [-0.8, 0, 0.8]) { mesh(box(0.03, 0.66, 0.56), glass, s * 0.76, 1.55, z, b); mesh(box(0.05, 0.05, 0.66), gold, s * 0.77, 1.9, z, b); mesh(box(0.05, 0.05, 0.66), gold, s * 0.77, 1.2, z, b); }
  for (const s of [-1, 1]) for (const [z, r] of [[-1.0, 0.72], [1.15, 0.54]]) { const w = pivot(s * 0.93, r, z, b); mesh(geo('hw' + r, () => new THREE.TorusGeometry(r - 0.05, 0.05, 8, 28).rotateY(Math.PI / 2)), wood, 0, 0, 0, w); for (let i = 0; i < 5; i++) { const sp = mesh(cyl(0.02, 0.02, r * 1.9, 6), wood, 0, 0, 0, w); sp.rotation.x = i / 5 * Math.PI; } mesh(cyl(0.09, 0.09, 0.16, 10), gold, 0, 0, 0, w).rotation.z = Math.PI / 2; }
  mesh(box(1.2, 0.5, 0.5), black, 0, 1.15, 1.65, b); mesh(box(1.2, 0.08, 0.5), mat('#6a2430', { rough: 0.9 }), 0, 1.44, 1.65, b); mesh(cyl(0.04, 0.04, 2.4, 6), wood, 0, 0.5, 2.7, b).rotation.x = Math.PI / 2 + 0.16; for (const [x, z] of [[-0.75, -1.4], [0.75, -1.4], [-0.75, 1.4], [0.75, 1.4]]) { mesh(cone(0.07, 0.24, 6), gold, x, 2.3, z, b); mesh(sphere(0.14, 8, 6), mat('#1e1a24', { rough: 1 }), x, 2.5, z, b).scale.y = 1.5; }
  packTown(b); q.add(b); g.add(q); const c = Math.cos(COACH.a), s = Math.sin(COACH.a); for (const u of [-1.0, 0, 1.0]) addCollider({ x: (COACH.x + s * u) * PX, y: (COACH.z + c * u) * PX, r: 0.95 * PX }); addCollider({ x: (COACH.x + s * 2.2) * PX, y: (COACH.z + c * 2.2) * PX, r: 0.4 * PX }); CS.V.coachLamp = lightPoints([[COACH.x + c * 0.9 + s * 1.5, 2.0, COACH.z - s * 0.9 + c * 1.5, 2]], '#ff9a6a'); CS.V.coachLamp.userData.set(0, 0.4); g.add(CS.V.coachLamp);
}
// A cloth over something round. The second time you see one you know what is under it.
function clothOver(r, color = '#2a2734') {
  const N = 48, M = 14, P = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * TAU, t = j / M, b = Math.min(t * 2.1, 1) * Math.PI / 2, fall = clamp((t - 0.476) / 0.524, 0, 1), f = 0.12 * fall * (Math.cos(a * 7) + 0.6 * Math.cos(a * 11 + 1.3)), rr = r * (1.03 * Math.sin(b) + 0.16 * fall + f), y = r * (t < 0.476 ? 1.03 * Math.cos(b) + 0 : -1.05 * fall); P.push(Math.cos(a) * rr, y, Math.sin(a) * rr); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const m = new THREE.Mesh(track(q), new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.rest = new Float32Array(P); return m;
}
// The eleven clocks of Minna: they stand at five to twelve until the morning; then every one of them runs, and every one of them runs differently.
function clockHands(V, m) {
  V.tick.forEach(([x, Y, l, a, i], k) => { const u = m * (m > 5 ? 0.8 + 0.09 * i : 1), step = Math.floor(u) + Math.min(1, (u % 1) * 6); dummy.position.set(x, Y, -0.94 + (k % 2) * 0.008); dummy.rotation.set(0, 0, a - step / (k % 2 ? 720 : 60) * TAU); dummy.scale.set(1, l, 1); dummy.updateMatrix(); V.hands12.setMatrixAt(k, dummy.matrix); }); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); V.hands12.instanceMatrix.needsUpdate = true;
}
function buildShop(g, y) { // Minna's: a roof, a bench, eleven clocks that agree, and something under a cloth
  const V = CS.V, q = V.shop = new THREE.Group(), b = new THREE.Group(), wood = scanMaterial('#7a5636', 'planks', 1.3, { roughness: 0.8 }), dark = darkWood(), brass = mat('#c89a4a', { metal: true, rough: 0.35 }), cream = mat('#f4ead2', { rough: 0.7 }), ink = mat('#1c1a20', { rough: 0.8 }); q.position.set(SHOP.x, y(SHOP.x, SHOP.z), SHOP.z); q.rotation.y = SHOP.a;
  mesh(box(4.4, 2.7, 0.12), wood, 0, 1.35, -1.1, b); for (const s of [-1, 1]) { mesh(box(0.12, 2.5, 1.5), wood, s * 2.15, 1.25, -0.4, b); mesh(box(0.12, 2.9, 0.12), dark, s * 2.15, 1.45, 1.0, b); } const roof = mesh(box(4.9, 0.1, 2.6), scanMaterial('#8a4436', 'planks', 0.8, { roughness: 0.9 }), 0, 2.95, 0, b); roof.rotation.x = 0.14; mesh(box(2.6, 0.1, 0.8), wood, 0.6, 0.86, -0.3, b); for (const [x, z] of [[-0.6, -0.6], [1.8, -0.6], [-0.6, 0.0], [1.8, 0.0]]) mesh(box(0.1, 0.86, 0.1), dark, x, 0.43, z, b);
  const r = seededRandom(4); for (let i = 0; i < 11; i++) { const x = -1.85 + (i % 6) * 0.72 + (i > 5 ? 0.3 : 0), Y = i > 5 ? 1.5 : 2.2, s = 0.2 + r() * 0.1; mesh(cyl(s, s, 0.07, 22), i % 3 ? brass : dark, x, Y, -1.0, b).rotation.x = Math.PI / 2; mesh(cyl(s * 0.86, s * 0.86, 0.02, 22), cream, x, Y, -0.955, b).rotation.x = Math.PI / 2; for (const [a, l] of [[0.5236, 0.78], [0.0436, 0.5]]) { (V.tick || (V.tick = [])).push([x, Y, s * l, a, i]); } } // five to twelve, all of them
  { const im = V.hands12 = new THREE.InstancedMesh(geo('shop-hand', () => new THREE.BoxGeometry(0.02, 1, 0.012).translate(0, 0.5, 0)), ink, V.tick.length); im.frustumCulled = false; im.userData.where = [SHOP.x, 1.9, SHOP.z, 2.4]; q.add(im); clockHands(V, 0); }
  for (let i = 0; i < 7; i++) { const w = mesh(geo('gear' + i % 3, () => { const n = 10 + i % 3 * 4, R1 = 0.09 + i % 3 * 0.035, s = new THREE.Shape(); for (let k = 0; k < n * 2; k++) { const a = k / n * Math.PI, rr = k % 2 ? R1 : R1 * 0.8; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); }), brass, -0.3 + r() * 0.5 + (i > 4 ? 1.7 : 0), 0.93, -0.55 + r() * 0.5, b); w.rotation.x = -Math.PI / 2; } packTown(b); q.add(b);
  const sm = V.spare = new THREE.Group(), ball = mesh(geo('spare-moon', () => new THREE.SphereGeometry(0.4, 26, 18)), mat('#d8b468', { metal: true, rough: 0.32 }), 0, 0, 0, sm); for (const a of [0, 1.05, 2.1]) { const t = mesh(geo('spare-ring', () => new THREE.TorusGeometry(0.405, 0.014, 6, 40)), mat('#8a6a34', { metal: true, rough: 0.5 }), 0, 0, 0, sm); t.rotation.y = a; } for (let i = 0; i < 5; i++) { const cr = mesh(geo('spare-pit', () => new THREE.TorusGeometry(0.07, 0.014, 6, 16)), mat('#a8843e', { metal: true, rough: 0.5 }), 0, 0, 0, sm), a = i * 1.7, e = 0.5 * Math.sin(i * 2.3); cr.position.set(Math.cos(a) * Math.cos(e) * 0.4, Math.sin(e) * 0.4, Math.sin(a) * Math.cos(e) * 0.4); cr.lookAt(cr.position.clone().multiplyScalar(2)); } V.spareKey = toyKey(0.8, '#d8b048'); V.spareKey.position.set(0, 0.05, -0.46); sm.add(V.spareKey); packTown(V.spareKey); packTown(sm, [V.spareKey]); sm.position.set(1.0, 1.33, -0.3); q.add(sm); V.spareCloth = clothOver(0.45, '#5a2f3a'); V.spareCloth.position.set(1.0, 1.36, -0.3); q.add(V.spareCloth); g.add(q);
  const c = Math.cos(SHOP.a), s = Math.sin(SHOP.a), W = (u, v) => [SHOP.x + c * u + s * v, SHOP.z - s * u + c * v]; for (const [u, v, rr] of [[-1.8, -0.9, 0.5], [-0.9, -1.0, 0.45], [0, -0.7, 0.5], [0.8, -0.5, 0.6], [1.7, -0.6, 0.6], [2.15, 0.1, 0.2], [-2.15, -0.2, 0.3], [-2.15, 1.0, 0.12], [2.15, 1.0, 0.12]]) { const [x, z] = W(u, v); addCollider({ x: x * PX, y: z * PX, r: rr * PX }); } V.spareAt = W(1.0, -0.3); V.shopLamp = [...W(0, 0.6), 4.2];
  LIFTS.push({ spare: true, at: () => (onNocturne() && met('minna') >= 1 ? { x: V.spareAt[0], y: 1.3, z: V.spareAt[1], r: 0.5 } : null), high: 1.15, last: 5, down() { sfx('land', 0.6); if (met('minna') === 1) solved('minna'); } });
}

// ---------- Dob ----------

function stepDob(dt) {
  const D = DOB; if (D.go) { const dx = D.go[0] - D.x, dz = D.go[1] - D.z, d = Math.hypot(dx, dz); D.v = 1.5; if (d < 0.08) { D.go = null; D.v = 0; if (D.back) D.back = false; } else { D.x += dx / d * Math.min(d, 1.5 * dt); D.z += dz / d * Math.min(d, 1.5 * dt); D.a = lerpAngle(D.a, Math.atan2(dz, dx), Math.min(1, dt * 5)); } } else D.v = 0;
  if (D.climb > 0) { D.climb += dt; if (D.climb > 7.4) { D.climb = 0; meet('dob', 2); remark(N.N28); CS.hushT = 3.4; } }
  if (CS.hushT > 0 && quietNow('dob', dt) && (CS.hushT -= dt) <= 0) dobTeaches();
  if (met('dob') === 2 && knowsSpell('hush') && caseIs('n_three')) { const q = GH.list[0]; if (q && q.sleep <= 0) { q.x += (D.x - 2.2 - q.x) * Math.min(1, dt * 2); q.z += (D.z + 2.4 - q.z) * Math.min(1, dt * 2); q.cd = Math.max(q.cd, 3); q.st = 'drift'; } } // it is telling its long story, and stays for it
}
function viewDob(m) {
  const D = DOB, t = D.climb, v = LIVE.on ? 0 : D.v /* he stops while somebody speaks */, u = m.userData, up = t > 0 ? clamp((t - 0.6) / 1.6, 0, 1) - clamp((t - 4.6) / 2.2, 0, 1) : 0, y = terrainY(D.x, D.z) - hillAt(D.x, D.z), [hx, hz] = heroAt(); const on = t > 0; m.position.set(on ? LADDER.x - 0.42 : D.x, y + up * 0.62, on ? LADDER.z : D.z); if (v > 0) m.rotation.y = Math.PI / 2 - D.a; else if (on) m.rotation.y = lerpAngle(m.rotation.y, Math.PI / 2, 0.15); else if (nearHero(D.x, D.z, 7)) m.rotation.y = lerpAngle(m.rotation.y, Math.atan2(hx - D.x, hz - D.z), 0.08);
  if (u.kind !== 'human') return; const talk = G.dialogue && G.dialogue.lines && (G.dialogue.lines[G.dialogue.i] || [])[0] === 'dob'; animatePerson(m, 0, viewTime(), { speed: v, idle: talk ? 'Idle_Talking_Loop' : 'Idle_Loop' });
  if (on) { m.rotation.z = 0.07 * Math.sin(t * 9) * (up > 0.9 ? 1 : 0.2); m.updateMatrixWorld(true); for (const [i, g, h] of [[0, -1, 1.72], [1, 1, 1.45]]) aimArm(m, i, csV.set(LADDER.x + 0.04, m.position.y + h + hillAt(LADDER.x, LADDER.z), LADDER.z - g * 0.2), 0.95); if (t > 2.4 && t < 4.6 && Math.random() < 0.08) puff(LADDER.x * PX - 20, LADDER.z * PX, '#e8f4ff', 2.2); } else { m.rotation.z = 0; if (v === 0 && u.head) lookTowards(m, hx, 1.6 + hillAt(hx, hz) - hillAt(D.x, D.z), hz, nearHero(D.x, D.z, 9) ? 0.7 : 0, R.ldt); }
}

// ---------- The steps ----------

// Nobody talks at this moment, or somebody has been talking for so long that the story does not wait any more.
const quietNow = (k, dt, max = 7) => { const w = CS.wait = CS.wait || {}; if (!remarksBusy()) { w[k] = 0; return true; } return (w[k] = (w[k] || 0) + dt) > max; };
const placeOf = (x, z, label) => ({ x: x * PX, y: z * PX, label });
const nearestPerson = () => { const L = [['dob', DOB.x, DOB.z, 'Dob'], ['ottoline', COACH.x + 1.6, COACH.z + 1.6, 'The Countess'], ['minna', SHOP.x + 0.9, SHOP.z + 1.4, met('minna') < 1 ? 'The cloth' : 'The spare moon']].filter(q => met(q[0]) < 9).sort((a, b) => Math.hypot(a[1] - G.player.x / PX, a[2] - G.player.y / PX) - Math.hypot(b[1] - G.player.x / PX, b[2] - G.player.y / PX)); if (L[0] && Math.hypot(L[0][1] - G.player.x / PX, L[0][2] - G.player.y / PX) < 9) CS.person = L[0][0]; if (CS.person && L.some(q => q[0] === CS.person)) return L.find(q => q[0] === CS.person); CS.person = L[0] && L[0][0]; return L[0]; };
const wayAhead = () => { const W = CS.way || [], [x, z] = heroAt(); let b = 0, bd = 1e9; W.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = i; } }); return { i: b, d: bd, next: W[Math.min(W.length - 1, b + 11)] }; };
Object.assign(OWN_STEPS, {
  n_ves: { at: () => { const q = npcPos(NPC_BY_ID.ves); return { x: q.x, y: q.y, label: 'Old Ves' }; }, hint: () => (nightBook().lantern ? 'Wait for Lio.' : `Walk up to Ves, and press ${K('e')}.`), skip() { const b = nightBook(); b.lantern = b.lio = 1; LIO.mode = 'home'; chapterMark('n_ves'); } },
  n_pond: { at: () => placeOf(72.6, 110.4, 'The pond'), hint: () => 'Follow the lights on the ground. Dead lanterns can be lit.', skip() { clue('moon'); clue('ladder'); chapterMark('n_pond'); } },
  n_glove: { at: () => placeOf(POND.x, POND.z, 'The moon in the water'), hint: () => `Swim to the moon. Hold ${K('space')} to dive, and press ${K('e')} at the glove.`, skip() { G.prog.found.n_glove = 1; clue('glove'); chapterMark('n_glove'); } },
  n_three: { at: () => { const q = nearestPerson(); return q ? placeOf(q[1], q[2], q[3]) : null; }, now: () => { const q = nearestPerson(), m = q && met(q[0]); if (!q) return ''; if (q[0] === 'dob' && m === 1) return DOB.go ? 'Go with Dob to his ladder' : 'Ask Dob to climb his ladder'; if (q[0] === 'dob' && m === 2) return knowsSpell('hush') ? 'Press 2. Hush the ghost.' : 'Listen to Dob'; if (q[0] === 'ottoline' && m === 1) return 'Press 1. Let it glow.'; if (q[0] === 'minna' && m === 1) return 'Press 3. Lift the spare moon.'; return ''; }, hint: () => { const q = nearestPerson(); const m = q && met(q[0]); if (q && q[0] === 'minna') return m < 1 ? `Something lies under a cloth. Press ${K('e')}.` : 'Look at it, and lift it.'; if (q && q[0] === 'dob' && m === 2 && knowsSpell('hush')) return 'Hush puts ghosts to sleep.'; if (q && q[0] === 'ottoline' && m === 1) return 'Glow shows what is hidden.'; return `Walk up to them, and press ${K('e')}.`; }, skip() { for (const [id, s] of [['dob', 'hush'], ['ottoline', 'glow'], ['minna', 'lift']]) { nightBook().spells[s] = 1; if (met(id) < 9) { meet(id, 9); chapterAdd('n_three'); } } chapterMark('n_three'); } },
  n_trail: { at: () => { const [x, z] = heroAt(), b = nightBook(); if (x < 69 && z < 34) return placeOf(NGATE.x - 5, NGATE.z - 2, 'The gate'); if (!b.trail) return placeOf(LADDER.x + 1, LADDER.z - 1.5, 'The ladder'); const w = wayAhead(); return CS.lost > 20 ? placeOf(w.next[0], w.next[1], 'Footprints') : null; }, now: () => (nightBook().trail ? (nearHero(NGATE.x, NGATE.z, 14) && !nightBook().gate ? 'Press 3. Lift the gate.' : 'Follow the silver footprints') : ''), hint: () => 'Press 1 for Glow: the footprints shine. Ghosts sleep when you press 2.', skip() { const b = nightBook(); b.trail = b.gate = 1; NGATE.h = 3.4; clue('shoes'); chapterMark('n_trail'); } },
});
Object.assign(OWN_NAMES, { n_ves: 'Old Ves', n_pond: 'The pond', n_glove: 'The moon in the water', n_three: 'Somebody who knows', n_trail: 'Footprints', n_ball: 'The music box', n_door: 'The clock room', n_shade: 'Shade', n_moon: 'The moon' });
function moonPebble(add) { const q = new THREE.IcosahedronGeometry(0.09, 1); q.scale(1.2, 0.8, 1); q.translate(0, 0.07, 0); add(q, '#aeb8d0', '#f4f8ff', 0.3); }
FINDS.push({ id: 'n_glove', lake: 'moonpond', a: 0, d: 9, near: 3, say: 'take the glove', shape: add => add(new THREE.SphereGeometry(0.02, 6, 5), '#dfe8ff'), name: 'A Long White Glove', text: 'Real silk. It is covered in silver dust, as if it had held something very bright.', gain: 'A clue' },
  { id: 'n_ferry', lake: 'moonpond', a: 2.2, d: 2.2, say: 'pick up the coin', shape: add => { const c = new THREE.CylinderGeometry(0.11, 0.11, 0.018, 22); c.rotateX(0.9); c.translate(0, 0.09, 0); add(c, '#b98a34', '#f0cf7e'); const m = new THREE.TorusGeometry(0.095, 0.012, 6, 22); m.rotateX(0.9 - Math.PI / 2); m.translate(0, 0.1, 0.006); add(m, '#8f6a28', '#d8b060'); }, name: 'The Ferryman\'s Coin', text: 'An old coin with a boat on it. The Ferryman\'s Tin in the Grave Fields has been one short for nine hundred years.', gain: 'Take it to the Ferryman\'s Tin' },
  { id: 'n_dust1', lake: 'moonpond', a: 0.9, d: 2.6, say: 'pick up the silver pebble', shape: moonPebble, name: 'A Pebble of Moon Dust', text: 'It weighs nothing, and it would rather be higher up. Minna pays well for these.', gain: '+120 credits' }, { id: 'n_dust2', lake: 'moonpond', a: 4.1, d: 2.4, say: 'pick up the silver pebble', shape: moonPebble, name: 'A Pebble of Moon Dust', text: 'It hums a little when you hold it to your ear.', gain: '+120 credits' }, { id: 'n_dust3', lake: 'moonpond', a: 5.4, d: 2.9, say: 'pick up the silver pebble', shape: moonPebble, name: 'A Pebble of Moon Dust', text: 'The last one. The bottom of the pond looks tidier without them.', gain: '+120 credits' });

function stepCase(dt) {
  const b = nightBook(), [x, z] = heroAt(), next = chapterNext('nocturne'), free = !G.cine && !G.dialogue && !G.modal; CS.t += dt; if (free && LIO.mode === 'follow' && nightOpen() && !(b.told && b.told.N91) && CS.t > 20 && !BR.near) { const c = R.camera.matrixWorld.elements, d = -(c[8] * MOON_DIR.x + c[9] * MOON_DIR.y + c[10] * MOON_DIR.z); CS.sunT = d > 0.9 ? (CS.sunT || 0) + dt : 0; if (CS.sunT > 1.6) nightOnce('N91', N.N91); } if (CS.newClue && (CS.newClue.t -= dt) < 0) CS.newClue = null; NGATE.h = b.gate ? 3.4 : (LN.up && LN.up.gate ? LN.up.h : 0);
  for (const k of [1, 2, 3]) if (G.prog.found['n_dust' + k] && nightTold('dust' + k)) G.prog.gold += 120; if (G.prog.found.n_ferry) nightOnce('N84', N.N84);
  if (G.prog.found.n_ferry && !b.ferry && free && nearHero(36, 113, 2.4)) G.nearPlace = { kind: 'odd', text: 'put the coin into the tin', use: () => { b.ferry = 1; dropGold(36 * PX, 113 * PX, 300); chord([392, 494, 587], 0.12, 0.2); placeCard('Eleven hundred and one', 'The Ferryman\'s Tin', 'The tin is full. Somewhere behind you, very far off, somebody clears his throat and picks up an oar.', '+300 credits'); saveGame(); } };
  stepDob(dt); if (met('minna') < 1 && free && nearHero(CS.V.spareAt ? CS.V.spareAt[0] : 0, CS.V.spareAt ? CS.V.spareAt[1] : 0, 2.6) && (next === 'n_three')) G.nearPlace = { kind: 'odd', text: 'lift the cloth', use: () => { CS.unveil = 0.01; G.nearPlace = null; sfx('swing', 0.5); } };
  if (CS.unveil > 0) { const was = CS.unveil; CS.unveil += dt; if (was < 1.1 && CS.unveil >= 1.1) playDialogue([N.N35, N.N36, N.N38, N.N37], () => { CS.wind = 0; meet('minna', 1); learnSpell('lift'); }); }
  if (met('ottoline') === 1 && (LN.glow > 0 && nearHero(COACH.x, COACH.z, 9) || G.time > (CS.ottoT || 1e9) + 20)) { remark(N.N33); solved('ottoline'); } if (met('ottoline') >= 9 && !nearHero(COACH.x, COACH.z, 9) && nearHero(COACH.x, COACH.z, 24)) nightOnce('N34', N.N34);
  if (free && morningCame() && stepIs('to_pyra') && !(MN.still > 0) && MN.u < 0) { // goodbye, beside the ship
    const q = shipPos(), d = Math.hypot(q.x / PX - x, q.y / PX - z); if (d < 13 && !(b.told && b.told.N72)) { nightTold('N72'); playDialogue([N.N72, N.N94, N.N73]); }
    else if (d < 7.5 && b.told && b.told.N72 && !b.told.fourKeys) { nightTold('fourKeys'); playDialogue([['voss', 'Four keys. How kind of you to collect them for me, colonist.'], ['voss', 'I have the fifth one. Come to Pyra, and we will see who keeps them all.'], ['aria', 'It is a trap. But we have to stop him. If he opens the gate, time stops everywhere. Off to Pyra.']]); }
  }
  if (free && LN.lit && nearHero(STONE.x, STONE.z, 3.6) && !(b.told && b.told.N79)) stoneFilm();
  if (zapWith() && !LN.lit && hasLantern() && !LN.forced && LN.outT > 0.9 && Math.hypot(BD.x / PX - x, BD.y / PX - z) < 6) { sparks(G.player.x, G.player.y, '#ffe27a', 14, 1.0); relight('zap'); nightOnce('N75', N.N75); }
  if (!free) return;
  if (next === 'n_ves') { if (b.lantern && !b.lio) { if (!CS.lioComes && quietNow('lio', dt)) CS.lioComes = G.time + 1.5; if (CS.lioComes && G.time > CS.lioComes) lioJoins(); } else if (!b.lantern && CS.t > 14 && !remarksBusy() && !nearHero(REFUGE.x - 5, REFUGE.z + 2, 16) && AUDIO.ctx && nightTold('cough')) { voice('sawtooth', 130, 90, 0.18, 0.12, 0, 0, 0.02); voice('sawtooth', 120, 85, 0.2, 0.12, 0.3, 0, 0.02); } }
  else if (next === 'n_pond') { if (nearHero(POND.x, POND.z, 12.4) && !b.clues.moon) { clue('moon'); pondFilm(); } else if (b.clues.moon && b.clues.ladder && quietNow('pond', dt)) { nightTold('N19'); chapterMark('n_pond'); } }
  else if (next === 'n_glove') { if (G.player.dive > 0.3 && nearHero(POND.x, POND.z, 9)) { nightOnce('N90', N.N90); CS.under = (CS.under || 0) + dt; if (CS.under > 6) nightOnce('N21', N.N21); } if (G.prog.found.n_glove) { if (clue('glove')) remark(N.N22); chapterMark('n_glove'); } }
  else if (next === 'n_three') { if (CS.sum > 0 && quietNow('sum', dt)) CS.sum -= dt; if (chapterCount('n_three') >= 3 && !(CS.sum > 0)) { chapterMark('n_three'); if (nightTold('N39')) remark(N.N39, N.N40); } }
  else if (next === 'n_trail') {
    if (LN.glow > 0 && nearHero(LADDER.x, LADDER.z, 8) && !b.trail) { b.trail = 1; remark(N.N42); saveGame(); } const w = wayAhead(); if (w.d < 11) { if (!b.trail && LN.glow > 0 && w.i > 5) { b.trail = 1; remark(N.N42); } } CS.lost = LN.lit && w.d < LN.r ? 0 : CS.lost + dt;
    if (nearHero(NGATE.x + 3, NGATE.z + 1.4, 7) && LN.lit && !b.clues.shoes) { clue('shoes'); remark(N.N45); } if (nearHero(NGATE.x, NGATE.z, 9) && !b.gate && b.clues.shoes) nightOnce('N47', N.N47); if (b.gate && x < NGATE.x - 1.2) chapterMark('n_trail');
  }
}
function pondFilm() { // the moon in the water, the sky without one, the ladder
  const P = POND, top = [LADDER.x + 2.8, 25, LADDER.z], back = [P.x - 9.4, 1.9, P.z - 4.6], D = R.moonDir || [0.36, 0.42, -0.84];
  lookedAt([{ dur: 5, fov: 44, from: [P.x - 8.6, 2.6, P.z + 3.4], to: [P.x - 7.4, 2.2, P.z + 2.6], look: [P.x, 0, P.z], say: N.N17 }, { dur: 4.5, fov: 50, from: [P.x - 7.4, 2.2, P.z + 2.6], to: [P.x - 7.4, 2.2, P.z + 2.6], look: [P.x, 0, P.z], look2: [P.x + D[0] * 60, 2 + D[1] * 60, P.z + D[2] * 60] },
    { dur: 6, fov: 48, from: [LADDER.x - 3.6, 1.2, LADDER.z + 4.4], to: [LADDER.x - 4.4, 1.5, LADDER.z + 5.2], look: [LADDER.x, 1.5, LADDER.z], look2: top, say: N.N18 }], () => { clue('ladder'); remark(N.N19); });
}

// ---------- Every frame ----------

// Whoever stands in the middle of this story owns what the steps before gave: true for every game played through; the Captain's jumps
// (js/captain.js) and a save from another day get it here.
function healBook() {
  if (chapterLater('nocturne')) return; const b = nightBook(), d = id => chapterHas(id), c = b.clues, give = (o, k) => { if (!o[k]) o[k] = 1; };
  if (d('n_ves')) { b.lantern = 1; b.lio = 1; } if (d('n_pond')) { give(c, 'moon'); give(c, 'ladder'); } if (d('n_glove')) { give(c, 'glove'); G.prog.found.n_glove = 1; }
  if (d('n_three')) { b.met = { dob: 9, ottoline: 9, minna: 9 }; for (const s of ['glow', 'hush', 'lift']) give(b.spells, s); } if (d('n_trail')) { b.trail = b.gate = 1; give(c, 'shoes'); } if (d('n_ball')) b.ball = 1; if (d('n_door')) { b.keeper = 1; give(c, 'gloves'); }
}
// A new world has been built: what belongs to this night, in steps, because all at once it is a stop of half a second and more. Behind the cover each of them has a picture of its own (js/ready.js); whoever cannot wait has them all at once.
const ownStone = () => stoneMaps(String((G.prog.avatar && G.prog.avatar.name) || 'Traveller').toUpperCase());
function nocturneSteps() {
  if (CS.todo && CS.todo.world === R.world) return CS.todo; let g; const L = [
    () => { healBook(); ownStone(); },
    () => {
      CS.shipT = 0; CS.filmLamp = null; LIFTS.length = HUSHES.length = 0; CS.t = 0; CS.lioComes = 0; CS.unveil = met('minna') >= 1 ? 9 : 0; CS.sum = 0; CS.hushT = met('dob') === 2 && !knowsSpell('hush') ? 2 : 0; LN.lit = true; LN.glow = LN.blue = LN.self = 0; LN.up = LN.film = null; LN.hide = false; LIO.mode = 'home'; LIO.spot = null; LIO.act = ''; LIO.y = 0; LIO.word = ''; LIO.show = 0; LIO.crumbs = []; GH.seat = null; Object.assign(DOB, met('dob') === 1 || met('dob') === 2 ? { x: LADDER.x - 1.5, z: LADDER.z - 0.2, go: null, climb: 0 } : { x: 61.2, z: 112.6, go: null, climb: 0 }); NGATE.h = nightBook().gate ? 3.4 : 0;
      g = CS.g = new THREE.Group(); R.world.add(g); COURT.sets = []; buildLamps(g); buildForty(g); },
    () => buildGhosts(g), () => buildCase(g), () => buildCitadel(g), () => castleFar(g), () => buildCloudSea(g), () => buildMoon(g),
    () => { CS.world = R.world; // only now: nothing is moved or looked at before all of it stands
      if (chapterLater('nocturne') && !nightBook().lantern) { const b = nightBook(); b.lantern = 1; if (!b.done.n_ves) { b.lio = 1; b.done.n_ves = 1; } nightOnce('N74', N.N74); } // a game from before R11: Ves's lantern hangs at the ship
    }]; L.world = R.world; return CS.todo = L;
}
function enterNocturne() { const L = nocturneSteps(); while (L.length) L.shift()(); CS.todo = null; }
function stepNocturne(dt) {
  if (CS.world !== R.world) enterNocturne(); if (GH.world !== R.world) { GH.world = R.world; makeGhosts(); }
  stepLumen(dt); stepLantern(dt); stepGhosts(dt); stepCase(dt); stepSmall(dt); stepCitadel(dt); stepMoon(dt); stepLio(dt);
}
function viewNocturne(dt) {
  if (CS.world !== R.world || !G.prog) return; const V = CS.V, t = viewTime(), open = nightOpen() && !morningCame();
  viewLantern(dt); viewGhosts(dt); viewLio(dt); viewCitadel(dt); viewMoon(dt); viewSmall(dt); viewCourt(); hudPetals(); hudClues();
  if (V.twigs) thinHedge(V.twigs);
  if (V.bars) V.bars.position.y = NGATE.h; const gone_ = morningCame(); for (const m of [V.moonTop, V.moonLow]) if (m) { m.visible = !gone_; } if (V.moonTop) { V.moonTop.visible = !gone_ && !DV.sub; const [hx, hz] = heroAt(), K = V.moonTop.material.uniforms.K; K.value = damp(K.value, 1 - 0.97 * clamp((2.7 - Math.hypot(hx - POND.x, hz - POND.z)) / 1.2, 0, 1), 5, dt); V.moonTop.material.depthWrite = K.value > 0.3; } if (V.moonLow) V.moonLow.visible = !gone_ && !!DV.sub; if (V.glove) { V.glove.visible = !G.prog.found.n_glove; V.glove.rotation.z = 0.3 + 0.08 * Math.sin(t * 0.8); } // it writes its depth: else the painter of the ink takes the bottom far behind it for its place and draws it dark from the shore; whoever swims into the reflection breaks it, and is not painted white by it
  { const F = MN.film, m = F ? (F.t > F.starts[7] ? 5 + (F.t - F.starts[7]) * 1.6 : Math.min(5, F.strokes * 0.42)) : morningCame() ? 60 + Math.floor(G.time * 2) / 2 : 0; if (m !== V.clockAt && (F || nearHero(SHOP.x, SHOP.z, 26) || V.clockAt === undefined)) { V.clockAt = m; clockHands(V, m); } }
  for (const q of [V.prints, V.steps, V.visit, V.hands]) if (q) q.visible = nightOpen() || !!MN.film; if (V.stones) V.stones.visible = !!DV.sub || nearHero(POND.x, POND.z, 13); // nobody sees them from the refuge
  const k = clamp(CS.unveil / 1.0, 0, 1); if (V.spareCloth) { V.spareCloth.position.set(1.0 + k * 1.1, 1.36 + 0.55 * Math.sin(k * Math.PI) - k * 0.9, -0.3 + k * 0.5); V.spareCloth.scale.set(1, 1 - 0.75 * k, 1); V.spareCloth.visible = k < 1 || true; const h = LN.up && LN.up.spare ? LN.up.h : met('minna') >= 1 && CS.unveil < 9 && CS.unveil > 1 ? 0.12 * Math.max(0, Math.sin(t * 1.4)) : 0; V.spare.position.y = 1.33 + h; V.spare.rotation.y = t * (h > 0 ? 0.8 : 0.1); V.spareKey.rotation.z = -t * 1.6; }
  lightsOfNocturne(); stageNight();
}
// The colour the flame gives to things: amber and deep red for the candle, never quite still; silver for Glow and for the moon.
function flameFor() {
  const t = viewTime(), n = 0.5 * Math.sin(t * 9.7) + 0.3 * Math.sin(t * 17.3 + 1) + 0.2 * Math.sin(t * 5.1 + 2), carry = MN.carry, calm = carry || LN.blue > 0; const c = LN_TINT; if (carry) c.setRGB(0.52, 0.50, 0.46); else if (LN.blue > 0) c.setRGB(0.42, 0.66, 1.45); else c.setRGB(1.07, 0.99, 0.88).lerp(lnC2.setRGB(0.98, 1.06, 1.28), clamp(LN.glow, 0, 1)); const k = calm ? 1 : 0.94 + 0.10 * n; c.multiplyScalar(k); c.fl = calm ? 1 : 1 + 0.022 * n; return c;
}
// Every light there is: the painter counts the six nearest.
function lightsOfNocturne() {
  const [x, z] = heroAt(), V = CS.V; if (CS.filmLamp) inkLight(...CS.filmLamp); if (hasLantern() && LN.r > 0.2) { const c = flameFor(); inkLight(x, z, LN.r * c.fl); if (!morningCame()) Object.assign(lookFx.flame, { x: LN.at.x, y: LN.at.y + hillAt(LN.at.x, LN.at.z) + 0.12, z: LN.at.z, r: LN.r * 1.05, c: LN_TINT }); } for (const q of LN.burn) if (Math.abs(q[0] - x) + Math.abs(q[1] - z) < 90) inkLight(...q); if (V.shopLamp) inkLight(...V.shopLamp); inkLight(COACH.x, COACH.z, 3.4); if (!morningCame() && Math.hypot(x - COACH.x, z - COACH.z) < 26) inkLight(COACH.x + 0.5, COACH.z + 0.6, 3.3, hillAt(COACH.x, COACH.z) + 3.4); inkLight(HEDGE.x, HEDGE.z, 2.6); if (!morningCame()) inkLight(POND.x, POND.z, DV.sub ? 9 : 4.4); if (zapWith()) { inkLight(BD.x / PX, BD.y / PX, 3); SILVER_U.M.value.set(BD.x / PX, BD.y / PX, 3); } else SILVER_U.M.value.z = 0;
}
