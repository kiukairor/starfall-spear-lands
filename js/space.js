// The chapter in space: one story told over five flights. Magpie, the Syndicate's best pilot, hunts the Lumen for its Star
// Keys, and learns on the way who really burned her home. js/flight.js flies the ship; this file knows the story, the goals,
// the rewards and what is waiting out there. Progress is kept in prog.space, so a scene is told once, and a reward you
// missed keeps coming back until you win it.

CHARACTERS.magpie = { name: 'Magpie', title: 'Syndicate ace', color: '#ff6f8f', icon: '✦' };
function nameSera() { CHARACTERS.magpie.name = spaceLog().sera ? 'Sera' : 'Magpie'; } // she has said it now

// Weapons that can only be won up there (they join the others in data.js).
Object.assign(WEAPONS, {
  comet_pistol: { cls: 'gun', kind: 'pistol', name: 'Comet Pistol', tier: 1, price: 260, space: true, damage: 12, cooldown: 0.27, range: 460, speed: 1100, knockback: 70, color: '#ff6f8f', desc: 'It fell off Magpie\'s ship. Fast, light and a little scorched.' },
  haulers_lance: { cls: 'spear', name: 'Hauler\'s Lance', tier: 2, price: 420, space: true, damage: 26, reach: 105, width: 18, cooldown: 0.44, knockback: 330, shaft: '#b86a2a', tip: '#ffe2a8', glow: '#ffb35c', desc: 'A docking hook made into a lance by the crew of the Long Patience. It hits like a freighter.' },
  magpie_feathers: { cls: 'daggers', name: 'Magpie Feathers', tier: 3, price: 760, space: true, damage: 14, reach: 78, arc: 1.8, cooldown: 0.19, knockback: 130, lifesteal: 0.05, blade: '#ffd0dc', glow: '#ff4a72', desc: 'Two black and red throwing knives that give back a little of the life they take.' },
  carrion_breaker: { cls: 'hammer', name: 'Carrion Breaker', tier: 4, price: 1150, space: true, damage: 50, reach: 74, aoe: 108, cooldown: 0.82, knockback: 500, stun: 0.9, head: '#6a4a44', glow: '#ff8a3a', desc: 'A piece of the frigate Carrion, still hot. The ground remembers every blow.' },
  dawnbreaker: { cls: 'blade', name: 'Dawnbreaker', tier: 6, price: 2100, space: true, damage: 60, reach: 108, arc: 2.5, cooldown: 0.34, knockback: 280, burn: 12, dayBonus: 0.3, blade: '#ffe9b0', glow: '#ffb040', desc: 'It was in your hold when you landed. Two names are cut into the grip: yours and Sera\'s.' },
});
for (const id in WEAPONS) WEAPONS[id].id = id;

// The five flights. Legs run in order: k is the kind, text the goal on screen, radio what is said when it starts,
// win and lose what is said when it ends. A leg with `goal` decides whether the flight's reward is won.
const SPACE_STORY = [
  { id: 'spark', planet: 'glacius', title: 'Something Shiny', reward: 'comet_pistol', pay: 120,
    missed: 'A Syndicate pilot called Magpie came to look at the Lumen, and left in a hurry.',
    legs: [
      { k: 'launch', teach: true, radio: [['aria', 'Nine thousand years on the ground. Hold on, {name}. I have missed this.'], ['tobi', 'It flies! It really flies! Steer with the mouse or the keys. See red? Hold the button and shoot!']] },
      { k: 'foes', n: 4, text: 'Shoot down the raiders', radio: [['aria', 'Syndicate raiders in the belt. The guns are yours. Hold the mouse button or Space, and I will help you aim.']], win: [['aria', 'All clear. Fly close to what they dropped, I will pull it in.'], ['aria', 'One more contact. Fast, and alone.']] },
      { k: 'rival', hp: 760, goal: true, text: 'Drive Magpie away', radio: [['magpie', 'So that is the ship the Admiral dreams about. Shiny. I collect shiny things.'], ['magpie', 'They call me Magpie. Hold still, colonist. I am only looking.']], half: [['magpie', 'Oh! It bites.']],
        win: [['magpie', 'Fine, fine! Keep it polished for me. I will be back for the keys.'], ['aria', 'She dropped something. And she was not trying to win, {name}. She was measuring us.']], lose: [['magpie', 'Too slow, farmer. See you around.'], ['aria', 'She is gone. We will meet her again, I am sure of it.']] },
      { k: 'approach', radio: [['aria', 'Odd. My clock says nine minutes. The stars say two hundred and sixty-four years.'], ['aria', 'One of us is wrong. It is usually the stars.']] }] },
  { id: 'patience', planet: 'verdant', title: 'The Long Patience', reward: 'haulers_lance', pay: 200,
    missed: 'A freighter full of medicine was attacked. Magpie told the raiders to stop, and they did not listen.',
    legs: [
      { k: 'launch', radio: [['oren', 'Lumen? Dr. Oren. I know, I said I would be at the Base. The jungle camps need medicine, and the Long Patience needed a doctor. Somebody is following us.']] },
      { k: 'escort', n: 3, waves: 3, goal: true, text: 'Protect the Long Patience', radio: [['aria', 'Raiders, closing on the freighter. Keep them off her, {name}.'], ['oren', 'We have no guns. We have bandages and a very nervous cook.']],
        half: [['magpie', 'Medicine? They told me you were running guns.'], ['magpie', 'All raiders, break off. ... I said break off!'], ['aria', 'They are not listening to her. Interesting.']],
        win: [['oren', 'We are through! The crew wants you to have something. It used to be a docking hook.'], ['magpie', 'I steal, colonist. I do not let people die of fever. Remember that when we fight.']], lose: [['oren', 'Our engines are gone, but we are alive. We will crawl to the camp. Thank you for trying.'], ['magpie', 'I steal. I do not let people die of fever. That was not my order.']] },
      { k: 'approach' }] },
  { id: 'wire', planet: 'kesh', title: 'Calder\'s Rest', reward: 'magpie_feathers', pay: 280,
    missed: 'Zara\'s jammers fell silent. Magpie said the Free Colonies burned her home, Calder\'s Rest.',
    legs: [
      { k: 'launch', radio: [['zara', 'Lumen, my dear. We have not met. The Syndicate put three jammers on my trade route. Break them, and I will be very charming when you land.']] },
      { k: 'jammers', n: 3, foes: 2, text: 'Destroy the jammers', radio: [['aria', 'Three jammers ahead. Aim for the light in the middle.']], win: [['zara', 'Beautiful! I can hear my customers complaining again.']] },
      { k: 'rival', hp: 1050, wing: 2, goal: true, text: 'Beat Magpie and her wingmen', radio: [['magpie', 'Third key, third try. The Admiral is losing patience with both of us.'], ['magpie', 'You fly like someone who has a home to go back to. I had one. Calder\'s Rest.']], half: [['magpie', 'Your friends, the Free Colonies, burned it to the ground. Ask them about it!'], ['aria', 'That is not in any record I have.']],
        win: [['magpie', 'Enough! Keep the knives. I have better ones.'], ['aria', 'Calder\'s Rest. I will look for the truth, {name}. Somebody wrote it down. Somebody always does.']], lose: [['magpie', 'I could have had you there. ... Why did I not?'], ['aria', 'Calder\'s Rest. I will look for the truth, {name}.']] },
      { k: 'approach' }] },
  { id: 'carrion', planet: 'nocturne', title: 'What Raxa Knew', reward: 'carrion_breaker', pay: 380,
    missed: 'ARIA broadcast a recording from Raxa\'s files: it was Voss who burned Calder\'s Rest. Magpie heard it.',
    legs: [
      { k: 'launch', radio: [['aria', 'I have been reading Captain Raxa\'s files. There is a recording about Calder\'s Rest. Magpie has to hear it.'], ['aria', 'The frigate Carrion is blocking every channel. Break its reactors and I can broadcast.']] },
      { k: 'foes', n: 4, ace: true, text: 'Break through the escort', radio: [['aria', 'Four raiders and an ace, the gold one. Aces carry good weapons.']] },
      { k: 'frigate', cores: 3, hp: 420, goal: true, name: 'Carrion', text: 'Break the three reactors of the Carrion', radio: [['magpie', 'Turn back. The Carrion is my home ship. I will not go easy on you.'], ['aria', 'She has not fired a single shot at us yet.']],
        win: [['voss', '"Calder\'s Rest will not pay. Burn it. Leave Free Colony wrecks behind. Let them take the blame."'], ['magpie', '... Turn it off.'], ['magpie', 'My brother was on Calder\'s Rest.'], ['aria', 'She has cut the channel. Give her time.']], lose: [['aria', 'The Carrion is turning away. I can still send the recording, but only a part of it.'], ['voss', '"Calder\'s Rest will not pay. Burn it."'], ['magpie', '... That was his voice.']] },
      { k: 'approach' }] },
  { id: 'blacksun', planet: 'pyra', title: 'Black Sun', reward: 'dawnbreaker', pay: 700,
    missed: 'The Free Colonies fought the dreadnought Black Sun, and Magpie changed sides. Her name is Sera.',
    legs: [
      { k: 'launch', radio: [['aria', 'There it is, {name}. The Black Sun, Voss\'s dreadnought. It is parked between us and Pyra.']] },
      { k: 'foes', n: 6, ace: true, text: 'Clear a way through the fighters', radio: [['voss', 'One ship. They send one ship.'], ['ilse', 'Count again, Admiral. Free Colonies, with me!']], allies: 4, win: [['brann', 'Glacius wing. Go for the big one, friend. We will write tickets for the small ones.']] },
      { k: 'frigate', cores: 5, hp: 420, big: true, lock: 3, goal: true, secs: 130, name: 'Black Sun', text: 'Break the reactors of the Black Sun', radio: [['zara', 'I sold them that ship. The reactors are the glowing bits. You are welcome.']],
        locked: [['aria', 'It has closed a shield around the last reactors. Our guns cannot get through!'], ['magpie', 'Hold still, Admiral. I am only looking.'], ['magpie', 'The shield is down! Two left, {name}. Together!']],
        choice: true, win: [['voss', 'Magpie! You will burn for this, you ungrateful...'], ['magpie', 'My name is Sera. And that was for Calder\'s Rest.'], ['aria', 'The heart of that ship is still burning, {name}. Voss draws his shield from it.'], ['magpie', 'Then somebody has to fly in and put it out. I know the way. I grew up on ships like this.'], ['aria', 'Sera, there will be no time to fly out again.'], ['magpie', 'I know. Your call, {name}. I never had a wingmate to ask before.']], lose: [['ilse', 'The Black Sun is running! Not a clean win, but the way to Pyra is open.'], ['magpie', 'My name is Sera. I will hunt his ship. You go and get him.']] },
      { k: 'approach' }] },
];
// Short trips on roads you know: a new word each time, in turn.
const SPACE_CHAT = [
  ['tobi', 'I can see you from the roof! Well, I can see a dot. I am waving at the dot.'], ['aria', 'I have named the third asteroid from the left. It is called Gerald.'], ['zara', 'If you see any crates floating about, they are mine. All of them. Always.'],
  ['oren', 'Did you know that nothing in space smells of anything? I miss soup.'], ['brann', 'Glacius base here. Quiet day. I do not trust quiet days.'], ['aria', 'You steer better than my first captain. Do not tell my first captain.'],
  ['tobi', 'I painted a Lumen on the water tower! It looks a bit like a fish.'], ['nalu', 'The forest asks where you go when you become a star. I said: shopping.'],
];
// Once the first crack is open, the radio knows about it too.
const SPACE_CHAT_ODD = [['tobi', 'Is it true it is the year 3391 over there? Ask them if I am famous.'], ['brann', 'Glacius Base. My grandfather was born after you left home this morning, friend. I need to sit down.'], ['aria', 'Brann asked what year it is on Haven. Then there was nothing on the line for a long time.'], ['oren', 'Question: if I send a letter to Haven, does it arrive before I was born? Do I need a different stamp?'], ['mira', 'One of my hens is still not home, {name}. I have started to set her a plate.']];
// And after the circle has closed, once each.
const SPACE_CHAT_AFTER = [['aria', 'I went round again last night, to check. You looked up again.'], ['tobi', 'I have worked it out! No. Wait. No, I have not.'], ['mira', 'ARIA tells me I am four thousand years younger than a snow stall. I have decided not to mind.']];
const oddChat = () => { const a = G.prog.anom; if (!a || !a.date || (a.chat || 0) >= SPACE_CHAT_ODD.length && !storyOver()) return null; if (storyOver()) { a.after = (a.after || 0) + 1; return a.after === 1 && trueFifth() && storyFlag('line') ? LASTWORDS.c15 : SPACE_CHAT_AFTER[a.after - 1] || null; } a.chat = (a.chat || 0) + 1; return SPACE_CHAT_ODD[a.chat - 1]; };
const SPACE_CHAT_SERA = [['magpie', 'Wingmate on your left, {name}. Try to keep up.'], ['magpie', 'I found an old picture of Calder\'s Rest. There were apple trees. I had forgotten the trees.'], ['magpie', 'Race you to the sky line. Loser buys the soup.'], ['magpie', 'I still like shiny things. I just ask first now.']];

// The one choice of the chapter. Sera can put out the heart of the Black Sun and not come back, or live and leave Voss his
// shield. It is kept in prog.space.sera ('lost' or 'home') and decides how the last fight on Pyra goes.
const SERA_LINES = {
  lost: [['magpie', 'Good. I hoped you would say that. And I hoped you would not.'], ['magpie', 'There were apple trees, {name}. Did I tell you? Whole hills of them.']],
  after: [['aria', '...'], ['aria', 'The heart is out. Voss has no shield any more.'], ['aria', 'I am keeping her channel open, {name}. Just in case.']],
  home: [['magpie', 'You are a terrible strategist, colonist.'], ['magpie', '... Thank you. I am coming down with you. Keep your head low when I say so.'], ['aria', 'Voss keeps his shield. But he has never had to fight the two of you.']],
};
const seraHome = () => { const l = spaceLog(); return !!l.seen.blacksun && l.sera !== 'lost'; };
const seraLost = () => spaceLog().sera === 'lost';
const SERA_RUN = 8.5;
function openChoice(F) {
  F.choice = { t: 0, pick: '', hold: 0, press: '' };
  for (const e of F.foes) { F.rel.remove(e.m); e.m.material.dispose(); } F.foes = []; F.shots = [];
  F.allies = F.allies.filter(a => a.sera || (F.rel.remove(a.m), false)); // the wings are off chasing the last fighters: only the two of you
  F.sinceHush = true; stopMusic(); G.hush = true; AIM.fire = false; input.keys.clear();
  const el = $('flight-choice'); el.classList.remove('hidden', 'picked');
  for (const b of el.querySelectorAll('button')) {
    b.classList.remove('on'); b.style.setProperty('--h', 0); const k = b.querySelector('kbd'); if (k) k.textContent = K(b.dataset.pick === 'lost' ? 'a' : 'd'); // the letter as it is printed on this keyboard
    b.onpointerdown = () => { if (F.choice) F.choice.press = b.dataset.pick; };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (F.choice) F.choice.press = ''; };
  }
}
// An answer has to be held for a moment: nobody decides this with the key they were steering with. There is no clock.
const CHOICE_HOLD = 0.9;
function holdChoice(F, dt) {
  const C = F.choice, key = held('a', 'arrowleft') ? 'lost' : held('d', 'arrowright') ? 'home' : '';
  if (!key) C.free = true; // whatever was down when the question came up does not count
  const want = C.t < 1 ? '' : C.press || (C.free ? key : '');
  if (want && want === C.want) C.hold += dt; else { C.hold = 0; C.want = want; if (want) sfx('ui'); }
  for (const b of $('flight-choice').querySelectorAll('button')) b.style.setProperty('--h', b.dataset.pick === want ? clamp(C.hold / CHOICE_HOLD, 0, 1) : 0);
  if (C.hold >= CHOICE_HOLD) chooseSera(want);
  else if (C.t > 24 && !C.nudged) { C.nudged = true; radio(F, [['magpie', 'No hurry. It is only a dreadnought.']]); }
}
function chooseSera(pick) {
  const F = G.flight, C = F && F.choice;
  if (!C || C.pick || C.t < 0.6) return;
  C.pick = pick; C.t = 0; spaceLog().sera = pick; saveGame(); sfx('ui');
  const el = $('flight-choice'); el.querySelector(`[data-pick=${pick}]`).classList.add('on'); el.classList.add('picked');
  setTimeout(() => el.classList.add('hidden'), 900);
  radio(F, SERA_LINES[pick], true);
}
// The camera of that scene: past your wing to the dying ship; then with Sera, all the way in; then far off, alone.
function sceneCamera(F, dt, pos, look, k) {
  const C = F.choice, f = F.frigate, a = F.allies.find(q => q.sera), S = F.scene3 || (F.scene3 = { p: pos.clone(), l: look.clone(), w: new THREE.Vector3(0, 9, 120) });
  if (f) S.w.set(f.x, f.y, f.z);
  const P = fv[4], L = fv[5] || (fv[5] = new THREE.Vector3());
  if (C.pick === 'lost') { P.set(F.x - 9, F.y + 7, 4 + Math.min(18, C.t * 1.6)); L.copy(S.w); L.y -= 3; }
  else { P.set(F.x + 8, F.y + 5, -13); L.copy(S.w).multiplyScalar(0.55); L.x += F.x * 0.35; }
  S.cam = P.clone();
  const e = Math.min(1, dt * 1.7); S.p.lerp(P, e); S.l.lerp(L, e);
  pos.lerp(S.p, k); look.lerp(S.l, k);
}
// The heart of a dreadnought going out: light first, then a ring that crosses the whole sky, and no sound at all.
function heartOut(F, x, y, z) {
  const ring = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 1 }, T: SC_TIME },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k, T; varying vec2 vP; ' + HZ_NOISE + ' void main() { float r = length(vP), a = atan(vP.y, vP.x), n = 0.65 + 0.7 * n2(vec2(a * 6.0, r * 5.0 - T * 0.8)); float b = pow(smoothstep(0.25, 0.97, r), 3.0) * smoothstep(1.0, 0.965, r); gl_FragColor = vec4((vec3(1.0, 0.62, 0.32) + vec3(0.5, 0.55, 0.6) * pow(b, 3.0)) * b * n * k * 1.5, 1.0); }' }));
  const core = glow('#fff0d8', 10, x, y, z, F.rel, 1); ring.position.set(x, y, z); ring.rotation.set(-1.25, 0.25, 0); F.rel.add(ring); F.heart = { ring, core, t: 0 }; F.white = 1.15;
}
function updateHeart(F, dt) {
  const H = F.heart; if (!H) return;
  H.t += dt; const k = 1 - Math.exp(-H.t * 0.9); H.ring.scale.setScalar(6 + k * 230); H.ring.material.uniforms.k.value = Math.max(0, 1 - H.t * 0.16); H.core.scale.setScalar(150 * Math.exp(-H.t * 0.55) + 6 + Math.sin(H.t * 9)); H.core.material.opacity = Math.max(0, 1 - H.t * 0.13);
  if (H.t > 8) { F.rel.remove(H.ring); F.rel.remove(H.core); F.heart = null; }
}
// Runs while the wreck of the Black Sun hangs there: the question, her last flight, and what comes after it.
function updateChoice(F, dt) {
  const C = F.choice, f = F.frigate, a = F.allies.find(q => q.sera);
  C.t += dt;
  if (f) { // fires in the wreck, and its heart beating slower and slower
    if (!f.heart) f.heart = glow('#ff7a2a', 30, 0, 0, 0, F.rel, 0.8);
    f.heart.position.set(f.x, f.y, f.z - 3); f.heart.scale.setScalar(C.in ? Math.max(0, 1 - (C.t - C.at) / 1.6) * 34 : 26 + 12 * Math.pow(Math.abs(Math.sin(C.t * 1.5)), 5));
    if (Math.random() < 0.6) flightFx(F, f.x + rand(-26, 26), f.y + rand(-4, 6), f.z - 6 + rand(-6, 6), Math.random() < 0.5 ? '#ff8a3a' : '#7a4a3a', 1, 2, 3.4, 1.6);
  }
  if (!C.pick) { holdChoice(F, dt); return false; }
  if (C.pick === 'home') { if (f) { f.hold = false; F.rel.remove(f.heart); } if (!C.told) { C.told = true; G.hush = false; } return !radioBusy(F) && !F.frigate; }
  if (a && f && !C.in) { // she comes past your wing and gets smaller
    if (!a.aim) { a.aim = f; a.goT = 0; a.from = new THREE.Vector3(F.x + 1, F.y + 3, -16); sfx('warp', 0.4); }
    if (a.goT > SERA_RUN && !radioBusy(F)) { C.in = true; C.at = C.t; F.rel.remove(a.m); F.allies.splice(F.allies.indexOf(a), 1); }
  }
  if (!a && !C.in) { C.in = true; C.at = C.t; }
  if (C.in && f && C.t - C.at > 2.6) { heartOut(F, f.x, f.y, f.z); F.rel.remove(f.v); F.rel.remove(f.heart); if (f.bubble) F.rel.remove(f.bubble); F.frigate = null; } // a moment in which nothing happens
  if (C.in && !F.frigate && !C.said) { C.said = C.t; }
  if (C.said && C.t - C.said > 4.5 && !C.told) { C.told = true; radio(F, SERA_LINES.after, true); }
  if (!C.told || radioBusy(F)) return false;
  G.hush = false;
  return true;
}
const spaceLog = () => (G.prog.space = Object.assign({ seen: {}, won: {}, trips: 0, downed: 0 }, G.prog.space));

// Which flight is this? The next part of the story, when you head for its world (or have been there before);
// otherwise a short trip, with a reward you missed carried by a courier.
function planFlight(to) { const plan = flightPlan(to); if (crashDue(to.id) && !plan.last) { plan.doom = true; plan.legs = [...plan.legs.slice(0, -1), DOOM_LEG]; } return plan; }
// The Gate has seen you coming: the last leg to Pyra does not end on the landing pad (js/crash.js).
const DOOM_LEG = { k: 'approach', doom: true, text: '', radio: [['aria', 'That light is the Void Gate. It is looking at us.'], ['aria', 'It is pulling. It wants my heart. Hold on to something!'], ['aria', 'Not that! That is the steering!']] };
function doomLeg(F, dt) { // red lamps, a deep hum, and the light in front bends towards you
  F.shake = Math.max(F.shake, 0.25 + Math.min(0.75, F.st * 0.08)); if (!F.doomed) { F.doomed = true; $('flight-hud').classList.add('doom'); if (AUDIO.ctx && NATURE.out) { voice('sine', 38, 62, 12, 0.4, 0, 0, 2.5); for (let i = 0; i < 9; i++) { voice('triangle', 523, 523, 0.16, 0.07, i * 1.1, 0, 0.01); voice('triangle', 392, 392, 0.22, 0.07, i * 1.1 + 0.2, 0, 0.01); } } }
  F.vx += Math.sin(F.st * 5.1) * dt * 26; F.vy += Math.sin(F.st * 3.7) * dt * 22; return F.st > 5 && !radioBusy(F) || F.st > 14;
}
function flightPlan(to) {
  if (stepIs('p_ride')) return ridePlan();
  if (lastFlightNow(to)) return { ep: null, title: LAST_FLIGHT.title, legs: lastLegs(), last: true };
  const log = spaceLog(), next = SPACE_STORY.find(e => !log.seen[e.id]);
  if (next && (next.planet === to.id || (G.prog.flown || []).includes(next.planet) || stepFrom('p_light'))) return { ep: next, title: next.title, legs: stepIs('to_pyra2') && to.id === 'pyra' ? next.legs.map((l, i) => i === next.legs.length - 1 ? Object.assign({}, l, { radio: [...(l.radio || []), ['', 0.9], pageSays('fly')] }) : l) : next.legs };
  const owed = SPACE_STORY.find(e => log.seen[e.id] && !log.won[e.id]), sera = log.seen.blacksun && log.sera !== 'lost', gone = log.sera === 'lost', chat = gone && log.trips % 4 === 1 ? (storyFlag('victory') ? ['magpie', '...nyone there? ...ple trees... I can see...'] : ['aria', 'Her channel is still open. Only noise. I listen anyway.']) : sera && log.trips % 2 ? SPACE_CHAT_SERA[(log.trips >> 1) % SPACE_CHAT_SERA.length] : oddChat() || SPACE_CHAT[log.trips % SPACE_CHAT.length];
  const tier = clamp(PLANETS.indexOf(to) + 1, 1, 6), ace = log.trips % 3 === 2 ? aceWeapon(tier) : null, legs = [{ k: 'launch', radio: [chat] }];
  if (owed) legs.push({ k: 'foes', n: 2, courier: owed.reward, goal: true, text: `Stop the courier with the ${WEAPONS[owed.reward].name}`, radio: [['aria', `That gold ship is carrying the ${WEAPONS[owed.reward].name}. Finders, keepers.`]], win: [['aria', 'It is ours.']], lose: [['aria', 'The courier got away. It will fly this road again.']] });
  else legs.push({ k: 'foes', n: ace ? 2 : 3, courier: ace, short: true, text: ace ? 'An ace! Shoot it down' : 'Raiders on the road' });
  if (stepIs('to_pyra2') && to.id === 'pyra') { legs[0] = { k: 'launch', radio: [...(oneDayOpen() ? [oneDaySaid(), ['-', 1.2]] : []), ['aria', 'He is flying beside my window. He keeps looking in. I think he is checking on you.'], ['', 0.9], pageSays('fly')] }; legs.push({ k: 'approach', radio: [['ilse', 'Lumen, is that you? You look new. Voss is still at the Gate. He is waiting.']] }); }
  else legs.push({ k: 'approach' });
  return { ep: null, owed, title: to.name, legs, sera };
}
// A shop weapon you do not have yet, about as strong as the world you are flying to.
function aceWeapon(tier) {
  const list = Object.keys(WEAPONS).filter(id => !WEAPONS[id].space && WEAPONS[id].price && WEAPONS[id].tier <= Math.min(4, tier + 1) && !G.prog.weapons.includes(id)).sort((a, b) => WEAPONS[b].tier - WEAPONS[a].tier);
  return list.length ? list[Math.min(list.length - 1, 1)] : null;
}

// ---------- Radio ----------

function radio(F, lines, now) {
  nameSera();
  if (!lines) return;
  if (now) F.talk.queue.length = 0;
  F.talk.queue.push(...lines);
}
function updateRadio(F, dt) {
  const A = F.talk, el = $('flight-radio');
  A.t -= dt;
  if (A.line) {
    const n = Math.min(A.text.length, Math.floor((A.age += dt) * 46));
    if (n !== A.n) { A.n = n; setText($('radio-text'), A.text.slice(0, n)); }
  }
  if (A.t > 0) return;
  const l = A.queue.shift();
  if (!l) { if (A.line) { A.line = null; el.classList.remove('on'); } return; }
  const c = CHARACTERS[l[0]];
  if (!c) { A.t = l[1]; if (A.line) { A.line = null; el.classList.remove('on'); } A.wait = l[1]; return; } // a pause
  Object.assign(A, { line: l, text: fillName(l[1]), age: 0, n: -1 }); const secs = Voice.radio(F, l);
  A.t = (1.7 + A.text.length * 0.052) * (challenge() === CHALLENGE.gentle && !F.last ? 1.35 : 1); // time to read it, whoever is reading; the last flight keeps time with its music
  if (!secs && !F.last) A.t = Math.max(A.t, Voice.slow(A.text) + A.text.length / 46); // nobody speaks it: a slow reader needs longer
  if (secs && (!F.last || F.leg === 'launch' || F.leg === 'home' || F.leg === 'hill')) A.t = Math.max(A.t, secs + 0.45); // and never cut off by the next one: only between those two legs the music counts the seconds
  if (F.road && !F.free && !F.last) A.t = secs ? secs + 0.35 : Math.min(6, 1.6 + A.text.length * 0.052); // at full speed nobody reads twice
  el.style.setProperty('--who', c.color);
  setText($('radio-who'), c.name);
  setText($('radio-text'), '');
  el.classList.add('on');
}
const radioBusy = F => !!F.talk.line || F.talk.queue.length > 0 || F.last && F.talk.t > 0;

// ---------- Things out there ----------

function tintShip(m, color, glowCol) {
  const src = sculptMaterial('plate');
  m.material = src.clone(); m.material.onBeforeCompile = src.onBeforeCompile; m.material.customProgramCacheKey = src.customProgramCacheKey;
  if (color) m.material.color.set(color);
  return glowCol;
}
function spawnRival(F, L) {
  const m = new THREE.Mesh(buildSculpt('fighter').geometry); tintShip(m, '#7a3148'); m.scale.setScalar(2.5);
  const fl = glow('#ff4a72', 4.4, 0, -0.1, -1.7, m, 0.95), jt = jet(m, 0, -0.1, -1.55, 0.22, '#ff2a5a'), hp = Math.round(L.hp * dial('hp') * 1.15);
  const e = { m, fl, rival: true, name: 'Magpie', hp, maxHp: hp, r: 4.6, x: 46, y: 16, z: -60, ph: 2, slot: 74, t: 0, fire: 3.5, run: 9, vx: 0, vy: 0, hit: 0, roll: 0 };
  jt.scale.z = 2.6; F.rel.add(m); F.foes.push(e); F.rival = e;
  for (let i = 0; i < (L.wing || 0); i++) spawnFoes(F, 1, true);
  sfx('roar', 0.6);
}
function spawnAce(F, weapon) {
  spawnFoes(F, 1);
  const e = F.foes[F.foes.length - 1];
  tintShip(e.m, '#e0a83c'); e.m.scale.setScalar(2.1);
  e.hp = e.maxHp = Math.round(260 * dial('hp')); e.r = 4; e.ace = true; e.name = 'Ace'; e.carry = weapon; e.fl.material = e.fl.material.clone(); e.fl.material.color.set('#ffd86a');
}
// The Long Patience: a spine with six containers, an engine block and a small bridge.
function makeFreighter() {
  const ship = (c, k = 0.42) => panelled(scanMaterial(c, 'paint', 5, { metalness: 0.2, roughness: 0.62 }), k), g = new THREE.Group(), hull = ship('#c4bcac'), dark = ship('#6b717c', 0.9), cols = ['#c8642c', '#3f7f8f', '#d8a83c', '#8a4a3a', '#4a7a5a', '#b8b0a0'];
  const add = (q, m, x, y, z) => mesh(q, m, x, y, z, g);
  add(plateShape(1.6, 1.4, 20, 0.2), dark, 0, 0, 0);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const m = ship(cols[(i * 2 + (s > 0 ? 1 : 0)) % 6]); add(plateShape(3, 3, 5, 0.18), m, s * 2.5, -0.1, -4.8 + i * 5.4); for (let k = -2; k <= 2; k++) add(plateShape(3.12, 3.12, 0.16, 0.05), dark, s * 2.5, -0.1, -4.8 + i * 5.4 + k * 1.05); }
  add(plateShape(5.4, 3.8, 4, 0.4), hull, 0, 0.2, -11); add(plateShape(3, 2.2, 3.6, 0.5), hull, 0, 1.2, 11); add(plateShape(2.6, 0.5, 0.3, 0.1), neon('#ffd9a0'), 0, 1.6, 12.8);
  for (const s of [-1, 0, 1]) { const n = add(new THREE.CylinderGeometry(0.75, 1.0, 1.6, 16), dark, s * 1.7, 0.2, -13.4); n.rotation.x = -Math.PI / 2; }
  add(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), dark, 0, 3.4, 10); add(plateShape(1.8, 0.1, 0.9, 0.04), hull, 0, 4.9, 10);
  packParts(g);
  for (const s of [-1, 0, 1]) { glow('#ffb35c', 3.4, s * 1.7, 0.2, -14.3, g, 0.8); jet(g, s * 1.7, 0.2, -14.1, 0.6, '#ff9a3a').scale.z = 5.5; }
  return g;
}
function spawnEscort(F) {
  const v = makeFreighter(); v.scale.setScalar(0.92);
  F.rel.add(v);
  F.ward = { v, name: 'Long Patience', hp: 100, maxHp: 100, x: -13, y: -4, z: -60, t: 0, hit: 0 };
}
function spawnJammers(F, n) {
  F.jammers = [];
  for (let i = 0; i < n; i++) {
    const v = new THREE.Group(), dark = scanMaterial('#6b717c', 'paint', 3, { metalness: 0.35, roughness: 0.55 }), red = scanMaterial('#8a3a34', 'paint', 3, { metalness: 0.2, roughness: 0.6 });
    const body = new THREE.Group(); v.add(body);
    mesh(new THREE.TorusGeometry(3.4, 0.34, 8, 28), red, 0, 0, 0, body); mesh(new THREE.TorusGeometry(2.3, 0.14, 6, 24), dark, 0, 0, 0, body);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, s = mesh(plateShape(0.34, 3.2, 0.5, 0.1), dark, Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0, body); s.rotation.z = a - Math.PI / 2; const b = mesh(plateShape(0.24, 1.9, 0.3, 0.06), dark, Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0, body); b.rotation.z = a - Math.PI / 2; }
    packParts(body);
    const s = mesh(new THREE.SphereGeometry(1.15, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff8a3a' }), 0, 0, 0, v); s.material.userData.glow = true;
    glow('#ff5a2a', 6, 0, 0, 0, s, 0.7);
    F.rel.add(v);
    F.jammers.push({ v, body, s, hp: Math.round(260 * dial('hp')), r: 4.2, w: new THREE.Vector3(), hit: 0, jam: true, a: i / n * TAU, z: 420 + i * 60, t: 0 });
  }
}
function spawnAllies(F, n, sera) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(buildSculpt('fighter').geometry); tintShip(m, sera ? '#7a3148' : ['#9fc0e8', '#e8d8b0', '#a8d8b0', '#e8a888'][i % 4]); m.scale.setScalar(sera ? 2.1 : 1.8);
    const fl = glow(sera ? '#ff6f8f' : '#7ac8ff', 3.8, 0, -0.1, -1.7, m, 0.85), s = i % 2 ? 1 : -1; jet(m, 0, -0.1, -1.55, 0.2, sera ? '#ff4a7a' : '#4aa4ff').scale.z = sera ? 2.4 : 1.8;
    F.rel.add(m);
    F.allies.push({ m, fl, sera, x: s * (30 + i * 6), y: 14 + i * 3, z: -70 - i * 16, ph: i * 1.7, side: s, slot: 34 + i * 13, fire: 1 + i * 0.4, burst: 0, t: 0 });
  }
}

// What a destroyed enemy leaves behind: gold crystals that fly to the ship, and sometimes a crate with a weapon in it.
const LOOT_GEO = () => geo('loot', () => new THREE.OctahedronGeometry(0.62));
function dropLoot(F, x, y, z, credits, weapon) {
  const n = clamp(Math.round(credits / 5), 2, 10);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(LOOT_GEO(), mat('#ffd86a', { basic: true })); m.position.set(x, y, z); F.rel.add(m);
    F.loot.push({ m, vx: rand(-14, 14), vy: rand(-12, 12), vz: rand(-8, 16), t: -rand(0.25, 0.7), pay: Math.floor(credits / n) + (i < credits % n ? 1 : 0) });
  }
  if (weapon) {
    const g = new THREE.Group(); mesh(plateShape(2.2, 1.5, 1.5, 0.2), finish('#6b717c', { metal: 0.6, rough: 0.45 }), 0, 0, 0, g); mesh(plateShape(2.26, 0.28, 1.56, 0.06), neon('#7fe0ff'), 0, 0, 0, g); glow('#7fe0ff', 7, 0, 0, 0, g, 0.6);
    g.position.set(x, y, z); F.rel.add(g); F.loot.push({ m: g, vx: 0, vy: 4, vz: 0, t: -0.9, weapon });
  }
}
function updateLoot(F, dt) {
  for (const l of F.loot) {
    l.t += dt; const p = l.m.position; l.m.rotation.x += dt * 3; l.m.rotation.y += dt * 4;
    if (l.t > 0) { const k = Math.min(1, dt * (2 + l.t * 9)); l.vx += ((F.x - p.x) * 3.4 - l.vx) * k; l.vy += ((F.y - p.y) * 3.4 - l.vy) * k; l.vz += ((0 - p.z) * 3.4 - 8 - l.vz) * k; }
    else { l.vx *= Math.pow(0.3, dt); l.vy *= Math.pow(0.3, dt); }
    p.x += l.vx * dt; p.y += l.vy * dt; p.z += l.vz * dt;
    if (l.t > 0 && Math.hypot(p.x - F.x, p.y - F.y, p.z) < 3 || l.t > 3.5) takeLoot(F, l);
  }
  F.loot = F.loot.filter(l => !l.done);
}
function takeLoot(F, l) {
  l.done = true; F.rel.remove(l.m);
  if (l.pay) { payFlight(F, l.pay); sfx('coin', 0.6); }
  if (l.weapon) winWeapon(F, l.weapon);
}
function payFlight(F, n) { if (G.told) return; /* what she only tells is not paid (js/fifth.js) */ G.prog.gold += n; F.earned += n; F.payT = 1; F.payN = (F.payShow > 0 ? F.payN : 0) + n; F.payShow = 1.2; }
function winWeapon(F, id) {
  if (!grantWeapon(id, false)) { payFlight(F, 90); return; }
  F.prizes.push(id);
  const el = $('flight-prize');
  $('flight-prize-icon').innerHTML = CLASS_ICONS[WEAPONS[id].cls];
  setText($('flight-prize-name'), WEAPONS[id].name);
  el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show');
  sfx('bonus');
}

// ---------- Legs ----------

function startLeg(F, L) {
  if (F.last) { startLastLeg(F, L); return; }
  F.goalText = L.text || '';
  F.half = false;
  if (L.k === 'foes') { spawnFoes(F, L.n); if (F.beast) for (const e of F.foes) e.slot = rand(34, 58); if (L.ace) spawnAce(F, aceWeapon(clamp(PLANETS.indexOf(F.to) + 1, 1, 6))); if (L.courier) spawnAce(F, L.courier); F.need = F.foes.length; if (L.allies) F.alliesAt = 5; }
  if (L.k === 'rival') { spawnRival(F, L); F.need = 0; }
  if (L.k === 'escort') { spawnEscort(F); F.wave = 0; F.need = 0; }
  if (L.k === 'jammers') { spawnJammers(F, L.n); spawnFoes(F, L.foes); F.need = L.n; }
  if (L.k === 'frigate') { spawnFrigate(F, L); F.need = L.cores; }
  if (L.k === 'approach') for (const e of F.foes) e.flee = true;
  radio(F, L.radio);
}
// How far along the goal is, in words.
function goalCount(F, L) {
  if (L.k === 'foes') return `${F.need - F.foes.length} / ${F.need}`;
  if (L.k === 'jammers') return `${F.need - F.jammers.length} / ${F.need}`;
  if (L.k === 'frigate' && F.frigate) return `${F.frigate.cores.filter(c => c.hp <= 0).length} / ${F.need}`;
  if (L.k === 'escort') return `Wave ${Math.max(1, F.wave)} / ${L.waves}`;
  return '';
}
const LEG_SECS = { launch: 6.4, foes: 60, rival: 75, escort: 90, jammers: 80, frigate: 95, quiet: 25, approach: 6.4 };
const legSecs = L => (L.secs || LEG_SECS[L.k]) * (challenge() === CHALLENGE.gentle && L.k !== 'launch' && L.k !== 'approach' && L.k !== 'quiet' ? 1.6 : 1);

// Runs every frame: true when the leg is over.
function updateLeg(F, L, dt) {
  if (F.last) return lastLegOver(F, L, dt);
  const late = F.st > legSecs(L);
  if (L.k === 'launch') return F.st > LEG_SECS.launch && (!radioBusy(F) || F.st > 13);
  if (L.doom) return doomLeg(F, dt);
  if (L.k === 'approach' || L.k === 'quiet') return late;
  if (F.verdict === 'win' && L.choice && !(F.choice && F.choice.over)) {
    if (!F.choice) { F.askT = !radioBusy(F) && !F.loot.length ? (F.askT || 0) + dt : 0; if (F.askT > 2.4) openChoice(F); return false; }
    if (updateChoice(F, dt)) { F.choice.over = true; givePromised(F); }
    return false;
  }
  if (F.verdict) return !radioBusy(F) && !F.loot.length && (F.endT -= dt) < 0;
  let win = null;
  if (L.k === 'foes') {
    if (F.alliesAt && F.st > F.alliesAt) { F.alliesAt = 0; F.white = 0.7; spawnAllies(F, L.allies); sfx('warp', 0.6); }
    if (!F.foes.length) win = true; else if (late) win = F.foes.length < F.need && !L.courier;
  } else if (L.k === 'rival') {
    const e = F.rival;
    if (e && !F.half && e.hp < e.maxHp * 0.55) { F.half = true; radio(F, L.half); }
    if (!e || e.beaten) win = true; else if (late) win = false;
  } else if (L.k === 'escort') {
    const w = F.ward, live = F.foes.filter(e => !e.flee).length;
    if (!live && F.st > 2.5) { if (F.wave >= L.waves) win = true; else if ((F.gap = (F.gap || 0) + dt) > 1.2) { F.gap = 0; F.wave++; spawnFoes(F, L.n + (F.wave > 1 ? 1 : 0), F.wave % 2 === 1); if (F.wave === 3) spawnAce(F, null); if (F.wave === 2) { radio(F, L.half); } } }
    if (w.hp <= 0) win = false; else if (late) win = true;
  } else if (L.k === 'jammers') { if (!F.jammers.length) win = true; else if (late) win = false;
  } else if (L.k === 'frigate') {
    const f = F.frigate, left = f ? f.cores.filter(c => c.hp > 0).length : 0;
    if (L.lock && !F.half && f && L.cores - left >= L.lock) { F.half = true; f.locked = true; F.lockT = 0; radio(F, L.locked, true); }
    if (f && f.locked) { F.lockT += dt; if (F.lockT > 5.5 && !F.sera) { F.sera = true; spawnAllies(F, 1, true); } if (F.lockT > 9 || !radioBusy(F)) { f.locked = false; F.white = 0.8; F.shake = 1.4; sfx('boom'); } }
    if (!f) win = F.broken === true; else if (f.dead && f.dead > 1) { F.broken = true; if (L.choice) { if (f.hold === undefined) f.hold = true; win = true; } } else if (late && !f.dead) { win = false; f.leave = true; }
    if (!f && !F.broken) win = false;
  }
  if (win === null) return false;
  F.verdict = win ? 'win' : 'lose'; F.endT = 0.6;
  for (const e of F.foes) e.flee = true;
  if (L.goal) endGoal(F, win);
  radio(F, win ? L.win : L.lose, true);
  return false;
}
// The Dawnbreaker comes with the end of the scene, or at the latest when the flight is over.
function givePromised(F) {
  if (!F.promised) return;
  const id = F.promised; F.promised = null; spaceLog().won[F.ep.id] = true; winWeapon(F, id); saveGame();
}
function endGoal(F, win) {
  F.won = win;
  const ep = F.ep || F.owed;
  if (!ep) return;
  if (F.ep) spaceLog().seen[F.ep.id] = true;
  if (win && F.plan[F.stage].choice) { payFlight(F, ep.pay); F.promised = ep.reward; } // hers to give, after the question
  else if (win) {
    spaceLog().won[ep.id] = true;
    if (F.ep) { payFlight(F, ep.pay); dropLoot(F, F.x + rand(-6, 6), F.y + 5, 60, 10, ep.reward); }
    sfx('quest');
  } else if (F.ep) payFlight(F, Math.round(ep.pay / 3));
  saveGame();
}

// The rival flies better than the rest: she weaves wider, rolls out of trouble and never quite dies.
function flyRival(F, e, dt) {
  e.t += dt; e.hit -= dt; e.roll = Math.max(0, e.roll - dt * 1.6); e.dodge = (e.dodge || 3) - dt;
  if (e.hp <= 0 && !e.beaten) { e.beaten = true; e.flee = true; flightBoom(F, e.x, e.y, e.z, 1.3); F.rival = null; }
  if (e.dodge < 0 && !e.flee) { e.dodge = rand(3.2, 5.2); e.roll = 1; e.ph += rand(1.5, 3); sfx('dash', 0.4); }
  const wide = 1 + e.roll * 0.5, tz = e.flee ? 620 : 64 + Math.sin(e.t * 0.55) * 24, tx = Math.sin(e.t * 0.8 + e.ph) * 25 * wide + F.x * 0.3, ty = Math.cos(e.t * 1.05 + e.ph * 2) * 12 * wide + F.y * 0.3 + 2;
  e.vx += (clamp((tx - e.x) * 1.9, -46, 46) - e.vx) * Math.min(1, dt * 3.4); e.vy += (clamp((ty - e.y) * 1.9, -36, 36) - e.vy) * Math.min(1, dt * 3.4);
  e.x += e.vx * dt; e.y += e.vy * dt; e.z += clamp((tz - e.z) * 1.4, -95, 190) * dt;
  const face = e.fire < 1.1 && !e.flee ? 1 : 0; e.yaw = (e.yaw || 0) + (face * Math.PI - (e.yaw || 0)) * Math.min(1, dt * 4.5);
  e.m.position.set(e.x, e.y, e.z); e.m.rotation.set(-e.vy * 0.02, e.yaw, (face ? 1 : -1) * e.vx * 0.03 + easeIO(e.roll) * TAU);
  e.m.material.emissive.set(e.hit > 0 ? '#803040' : '#000000'); e.fl.scale.setScalar(3.6 + Math.random());
  if (e.hp < e.maxHp * 0.4 && Math.random() < 0.5) flightFx(F, e.x, e.y, e.z, '#8a6a70', 1, 2, 2.2, 0.8);
}
function flyAllies(F, dt) {
  for (const a of F.allies) {
    a.t += dt; const calm = F.choice && !F.choice.over ? 0.12 : 1, tx = a.side * (13 + (a.slot % 9)) + Math.sin(a.t * 0.8 + a.ph) * 6 * calm, ty = 3 + Math.cos(a.t * 0.9 + a.ph) * 6 * calm + (a.slot % 5), tz = a.slot + Math.sin(a.t * 0.6 + a.ph) * 14 * calm;
    if (a.aim) { a.goT += dt; const w = Math.pow(clamp(a.goT / SERA_RUN, 0, 1), 1.25), ox2 = a.x, oy2 = a.y; a.x = mix(a.from.x, a.aim.x, w); a.y = mix(a.from.y, a.aim.y - 1, w) + Math.sin(w * Math.PI) * 4; a.z = mix(a.from.z, a.aim.z - 4, w); a.m.position.set(a.x, a.y, a.z); a.m.rotation.set(-(a.y - oy2) * 0.4, 0, -(a.x - ox2) * 1.2 + Math.sin(a.goT * 0.9) * 0.12); a.m.visible = w < 1; a.fl.scale.setScalar((4 + Math.random()) * (1 + w * 1.4)); if (w < 1) flightFx(F, a.x, a.y, a.z - 4, '#ff9ab0', 2, 0.6, 1.5 + w, 2.6); continue; }
    const ox = a.x; a.x += clamp((tx - a.x) * 1.2, -30, 30) * dt; a.y += clamp((ty - a.y) * 1.2, -24, 24) * dt; a.z += clamp((tz - a.z) * 1.1, -60, 80) * dt;
    a.m.position.set(a.x, a.y, a.z); a.m.rotation.set(0, 0, clamp(-(a.x - ox) / Math.max(dt, 0.001) * 0.03, -1, 1)); a.fl.scale.setScalar(3.2 + Math.random());
    a.fire -= dt;
    const foes = F.foes.filter(e => !e.flee && e.t > 0), t = foes[Math.floor(a.t * 0.5 + a.ph) % (foes.length || 1)] || (F.frigate && !F.frigate.dead ? F.frigate.cores.find(c => c.hp > 0) : null);
    if (a.fire <= 0 && t) { a.fire = ++a.burst % 4 ? 0.12 : rand(0.8, 1.6); posOf(t, fv[0]); fv[0].set(fv[0].x - a.x + rand(-3, 3), fv[0].y - a.y + rand(-3, 3), fv[0].z - a.z).normalize().multiplyScalar(300); F.shots.push({ x: a.x, y: a.y, z: a.z, vx: fv[0].x, vy: fv[0].y, vz: fv[0].z, t: 0.8, mine: true, ally: true, n: a.sera ? 5 : 3 }); }
  }
}
function updateSpace(F, dt) {
  updateRadio(F, dt); updateHeart(F, dt); updateLoot(F, dt); flyAllies(F, dt);
  F.payShow = (F.payShow || 0) - dt; F.skipT = (F.skipT || 0) - dt;
  const w = F.ward;
  if (w) {
    w.t += dt; w.hit -= dt; const go = F.leg === 'approach' || (F.verdict && w.hp > 0 && F.leg === 'escort' && !radioBusy(F)); w.z += clamp((go ? 420 : 66) - w.z, -50, go ? 120 : 34) * dt * 0.8; w.y = -5 + Math.sin(w.t * 0.5) * 1.6 - (w.hp <= 0 ? (w.sink = (w.sink || 0) + dt * 1.6) : 0); w.x = -12 + Math.sin(w.t * 0.23) * 5;
    w.v.position.set(w.x, w.y, w.z); w.v.rotation.set(0, 0.1, Math.sin(w.t * 0.4) * 0.05 + (w.hp <= 0 ? 0.25 : 0));
    if (w.hp < 45 && Math.random() < 0.4) flightFx(F, w.x + rand(-3, 3), w.y + 1, w.z - 6, '#ff8a4a', 1, 3, 2.4, 0.9);
    if (w.z > 380) { F.rel.remove(w.v); F.ward = null; }
  }
  if (F.jammers) {
    F.jammers.forEach((j, i) => {
      j.t += dt; j.hit -= dt; j.z += (84 + i * 30 - j.z) * Math.min(1, dt * 0.55); const a = j.a + j.t * 0.16;
      j.v.position.set(Math.cos(a) * 17, Math.sin(a) * 8 + 1.5, j.z); j.body.rotation.z += dt * 0.5; j.v.rotation.y = Math.sin(j.t * 0.4 + i) * 0.35; j.w.copy(j.v.position); j.s.material.color.set(j.hit > 0 ? '#ffffff' : '#ff8a3a'); j.s.scale.setScalar(1 + 0.12 * Math.sin(j.t * 7));
    });
  }
}

// ---------- After landing ----------

function closeFlight(F, skipped) {
  if (G.told) return; // a flight she only tells is none (js/fifth.js)
  const log = spaceLog();
  if (F.ep) { log.seen[F.ep.id] = true; }
  givePromised(F);
  log.trips++; log.downed += F.kills;
  for (const l of F.loot) if (!l.done) { if (l.pay) { G.prog.gold += l.pay; F.earned += l.pay; } if (l.weapon && grantWeapon(l.weapon, false)) F.prizes.push(l.weapon); } // nothing already won is left behind
  G.flightLog = { title: F.ep ? F.ep.title : `Flight to ${F.to.name}`, ep: F.ep, part: F.ep ? SPACE_STORY.indexOf(F.ep) + 1 : 0, won: !!F.won, skipped, kills: F.kills, earned: F.earned, prizes: F.prizes, owed: SPACE_STORY.find(e => log.seen[e.id] && !log.won[e.id]) };
}
function showFlightLog() {
  const L = G.flightLog;
  G.flightLog = null;
  if (!L || (!L.ep && !L.earned && !L.prizes.length)) return;
  const el = $('flight-log'), rows = [];
  if (L.ep) rows.push(`<p class="log-goal ${L.won ? 'won' : ''}">${L.won ? 'Goal reached' : L.skipped ? 'Flight skipped' : 'Goal missed'}</p>`);
  if (L.skipped && L.ep) rows.push(`<p>${L.ep.missed}</p>`);
  rows.push(`<p><b>${L.kills}</b> shot down · <b>+${L.earned} ◈</b></p>`);
  for (const id of L.prizes) { const i = G.prog.hotbar.indexOf(id); rows.push(`<div class="log-prize"><span class="log-icon">${CLASS_ICONS[WEAPONS[id].cls]}</span><div><b>${WEAPONS[id].name}</b><span>${i >= 0 ? `Press ${i + 1} to hold it` : `In your arsenal, ${K('tab')}`}</span></div></div>`); }
  if (L.owed && !L.prizes.includes(L.owed.reward)) rows.push(`<p class="log-owed">A courier still carries the <b>${WEAPONS[L.owed.reward].name}</b>. It will cross your path on your next flight.</p>`);
  el.innerHTML = `<h3>${L.part ? `<small>Space chapter · ${L.part} of ${SPACE_STORY.length}</small>` : ''}${L.title}</h3>${rows.join('')}`;
  el.classList.remove('hidden', 'out'); void el.offsetWidth;
  clearTimeout(showFlightLog.t);
  showFlightLog.t = setTimeout(() => { el.classList.add('out'); showFlightLog.t = setTimeout(() => el.classList.add('hidden'), 500); }, 11000);
}
// For the journal: the chapter so far.
function spaceJournal() {
  const log = spaceLog();
  return SPACE_STORY.filter(e => log.seen[e.id]).map(e => `<li class="${log.won[e.id] ? 'done' : ''}"><b>${e.title}</b> ${e.missed}${e.id === 'blacksun' && log.sera ? (log.sera === 'lost' ? ' She put out its heart, and did not come back.' : ' You asked her to live, and she did.') : ''}${log.won[e.id] ? '' : ` <i>The ${WEAPONS[e.reward].name} is still out there.</i>`}</li>`).join('');
}
