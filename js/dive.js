// Swimming, diving, and what lies at the bottom of the lakes.
// Deeper than your chin you float with your head out. Hold Space and you dive, the way you look; let go and you rise by
// yourself. Shift is one strong stroke, E picks things up. You have ten bubbles of air; when they are gone you float up,
// cough once, and go again. The water never takes any health, nothing follows you down, and nobody fights down there.
// Two lakes of Haven are deep: the old pond in the ruins (Tobi's wrench) and Mirror Lake in Whisper Woods (eight finds).
//   G.player.dive    metres below floating           G.player.breath  bubbles of air left
//   G.prog.found     lk_...  what has been found     lk_soup, lk_lily, lk_lamp  what people gave for it

const DIVE = { float: 1.24, room: 0.74, rise: 0.6, up: 3.5, rest: 3, see: 8 };
const DV = { v: 0, out: false, rest: 0, strokeT: 0, strokeCd: 0, sub: false, k: 0, dives: 0, idle: 0, well: 0, talk: 0, ride: null, lakes: [], t: 0, pop: [] };
const underWater = () => !!G.player && !G.kart && G.player.dive > 0.35;
const swimSink = p => Math.min(p.depth * 1.05, DIVE.float) + (p.dive || 0);
const airMax = () => BREATH + (G.prog && G.prog.found.lk_lamp ? 5 : 0);
const airPer = () => (challenge() === CHALLENGE.gentle ? 3 : 2); // seconds one bubble lasts
const ariaUp = () => (typeof stepPast === 'function' ? stepPast('h_lumen') : true);

// ---------- The shape of a lake ----------

// A layout names a lake as [x, z, size, depth, name]. With a depth it is one to dive in; the large ones have bays and lumps.
function addLake(z, l) {
  const def = DECOR_DEFS.lake, h = { x: l[0] * PX, y: l[1] * PX, r: def.hazardRadius * l[2], kind: 'water', size: l[2], depth: l[3] || (z.theme === 'swamp' ? 0.7 : def.depth * (0.85 + l[2] * 0.15)) }; // you wade through a swamp
  z.hazards.push(h);
  if (!l[3]) { z.decorItems.push({ x: h.x, y: h.y, kind: 'lake', size: l[2], rot: l[0] * 1.7 % TAU, color: '#ffffff' }); return; }
  h.deep = true; h.name = l[4]; if (l[2] > 1.6) { h.wob = 0.17; h.flat = 0.86; }
  const rnd = seededRandom(Math.round(l[0] * 7 + l[1])), n = Math.round(l[2] * 7);
  for (let i = 0; i < n; i++) { // boulders on the slope and on the bottom
    const a = rnd() * TAU, d = 0.8 + rnd() * (l[3] - 1.1), q = lakeAt(h, a, d), s = (0.35 + rnd() * rnd() * 1.1) * (l[2] > 1.6 ? 1.25 : 0.5); if (d > l[3] * 0.8 && h.wob) continue;
    z.decorItems.push({ x: q.x, y: q.y, kind: 'crag', size: s, h: -q.depth - 0.12 * s, rot: rnd() * TAU, color: '#ffffff' });
  }
}
const lakeEdge = (h, a) => 1 - h.wob * (0.5 + 0.28 * Math.sin(a * 2 + 0.6) + 0.22 * Math.sin(a * 3 - 1.1));
function lakeDepth(h, x, y) {
  const r = dist(x, y, h.x, h.y); if (r >= h.r) return 0;
  const R1 = h.wob ? h.r * lakeEdge(h, Math.atan2(y - h.y, x - h.x)) : h.r; if (r >= R1) return 0;
  const k = Math.min(1, (1 - r / R1) / (h.flat || 0.65)); let d = h.depth * k * k * (3 - 2 * k);
  if (h.wob) d = Math.max(0, d + 1.6 * k * (1 - k) * Math.sin(x * 0.019 + 1) * Math.cos(y * 0.023 - 0.5));
  return d;
}
function lakeAt(h, a, d) { // the first spot that deep, coming from the shore in direction a
  for (let q = 1; q > 0; q -= 0.01) { const x = h.x + Math.cos(a) * h.r * q, y = h.y + Math.sin(a) * h.r * q, k = lakeDepth(h, x, y); if (k >= d) return { x, y, depth: k }; }
  return { x: h.x, y: h.y, depth: h.depth };
}
const lakeHere = () => { const p = G.player, z = p && zoneAt(p.x, p.y); return z ? z.hazards.find(h => h.kind === 'water' && dist(p.x, p.y, h.x, h.y) < h.r) : null; };

// ---------- What there is to find ----------

// a: the direction from the middle of the lake, d: how deep it lies.
const FINDS = [
  { id: 'lk_wrench', lake: 'pond', a: 0.5, d: 2.5, say: 'pick up the wrench' },
  { id: 'lk_ladle', lake: 'mirror', a: 1.95, d: 2, say: 'pick up the ladle', name: 'Mira\'s Ladle', text: 'A long handle, a dent in the bowl, and an M scratched into it. Mira has been looking for this for thirty years.', gain: 'Take it to Mira' },
  { id: 'lk_bottle', lake: 'mirror', a: 3.35, d: 3, say: 'pick up the bottle', name: 'A Bottle with a Drawing', text: 'Inside, quite dry: a lake, a rock like a hat, and a cross under the hat. In the corner a fish with a very kind face.', gain: 'Marked on your map' },
  { id: 'lk_gerald', lake: 'mirror', a: 5.1, d: 4, say: 'look at the small kart', name: 'Gerald the First', text: 'A very small kart, with a seat for somebody of six. The name is on the side. The brakes are not on anything.', gain: 'Tell Tobi' },
  { id: 'lk_pearl1', lake: 'mirror', a: 2.6, d: 2.2, pearl: 1 }, { id: 'lk_pearl2', lake: 'mirror', a: 0.35, d: 3, pearl: 1 }, { id: 'lk_pearl3', lake: 'mirror', a: 4.35, d: 3.7, pearl: 1 }, { id: 'lk_pearl4', lake: 'mirror', a: 5.75, d: 4.7, pearl: 1 }, { id: 'lk_pearl5', lake: 'mirror', a: 1.3, d: 5.7, pearl: 1 },
  { id: 'lk_box', lake: 'mirror', a: 3.95, d: 5, say: 'open the strongbox', name: 'A Strongbox', text: 'Whoever hid it under this rock could hold their breath very well. Whoever it was is not coming back for it.', gain: '+400 credits, +2 first-aid kits' },
  { id: 'lk_spears', lake: 'mirror', a: 0, d: 99, say: 'touch the last spear', name: 'Eleven Spears', text: 'Eleven spears, all alike. Pipe, blade, and a small notch under the blade. There is room for one more.', gain: '+5 health, for good' },
  { id: 'lk_bell', lake: 'well', a: 2.2, d: 2.8, say: 'pick up the bell', name: 'A Bronze Bell', text: 'Green all over, and it still rings under water. Somebody has polished the handle for years.', gain: 'Take it to Zara' }, // the Last Well, Kesh
];
const WELLS = { pond: [], mirror: [[0.95, 4.6], [3.1, 5.4], [5.4, 5.8]] }; // strings of large bubbles: [direction, depth]
const pearlsFound = () => FINDS.filter(f => f.pearl && G.prog.found[f.id]).length;
function lakeFinds(h) { return h.finds || (h.finds = FINDS.filter(f => f.lake === h.name).map(f => { const q = lakeAt(h, f.a, f.d); return Object.assign({ x: q.x, y: q.y, depth: q.depth }, f); })); }
const lakeWells = h => h.wells || (h.wells = (WELLS[h.name] || []).map(([a, d]) => lakeAt(h, a, d)));

// After the ending of the four keys there is a twelfth spear in the mud, a clean one. Whoever knows the eleven may look once more.
const twelveSpears = () => !!G.prog && !!G.prog.victory && !!G.prog.story.flags.page && !fiveKeys() && trueFifth() < 2 && !storyFlag('falseFifth'); // R13: with the true key inside the story she never went round again, and there are eleven
const findOver = f => !!G.prog.found[f.id] && !(f.id === 'lk_spears' && (G.prog.found.lk_spears !== 12 && twelveSpears() || G.prog.found.lk_spears !== 11 && elevenStay())); // js/fifth.js
function takeFind(f, h) {
  const prog = G.prog, p = G.player; if (findOver(f)) return; const again = !!prog.found[f.id]; prog.found[f.id] = f.id !== 'lk_spears' ? 1 : twelveSpears() ? 12 : elevenStay() ? 11 : 1; if (!f.stay) DV.took = { id: f.id, t: 0 };
  for (let i = 0; i < 16; i++) dvBubble(f.x / PX + rand(-0.3, 0.3), -f.depth + rand(0.1, 0.5), f.y / PX + rand(-0.3, 0.3), rand(0.03, 0.09)); dvChime(f.pearl ? pearlsFound() : 3);
  const card = (kind = 'From the bottom of the lake') => placeCard(kind, f.name, f.text, f.gain);
  if (f.pearl) { const n = pearlsFound(); placeCard('From the bottom of the lake', `Glow pearl ${n} of 5`, n < 5 ? ['It is warm. It lights up the water all around you.', 'Another one. The lake is getting brighter.', 'The fish seem to like the light.', 'One more.'][n - 1] : 'All five. The whole lake glows. Tobi will know what to do with them.', n < 5 ? '' : 'Take them to Tobi'); }
  else if (f.take) f.take(f); // the lakes of Verdant: js/verdant.js
  else if (f.id === 'lk_wrench') {
    if (typeof stepIs === 'function' && stepIs('h_wrench')) { DV.wrench = 1.1; toast('Got it. And a boot.', '#fff', 4000, true); }
    else { prog.gold += 60; placeCard('From the bottom of the pond', 'A Boot', 'The left one. It has been down there for a long time, and it has a snail in it now. The snail stays.', '+60 credits'); }
  } else if (f.id === 'lk_box') { card(); prog.gold += 400; prog.potions = (prog.potions || 0) + 2; sfx('chest'); }
  else if (f.id === 'lk_spears') { const all = prog.found.lk_spears === 12; if (all) placeCard('From the bottom of the lake', 'Twelve Spears', 'Twelve spears, all alike. There is no more room.', again ? '' : f.gain); else if (elevenStay()) placeCard('From the bottom of the lake', f.name, LASTCARD, again ? '' : f.gain); else card('Nobody has ever been here'); if (!again) { prog.vigor = (prog.vigor || 0) + 5; p.hp = maxHp(); } if (!all && ariaUp()) DV.later = { t: 6, run: () => Voice.tell(...DIVE_LINES.spears) }; }
  else { card(); }
  saveGame();
}
const DIVE_LINES = {
  first: ['aria', 'You have ten bubbles of air. When they are gone you float up. I will not let you sink.'],
  spears: ['aria', 'Eleven spears in the mud, all with your notch. I would rather not count them again.'],
};

// The cross from the drawing in the bottle, on both maps (js/explore.js).
function lakeMark(m, X, Y, k) {
  if (G.planet.id !== 'haven' || !G.prog.found.lk_bottle || G.prog.found.lk_box) return; const h = ZONE_BY_ID.whisper_woods && G.zones.flatMap(z => z.hazards).find(q => q.name === 'mirror'), f = h && lakeFinds(h).find(q => q.id === 'lk_box'); if (!f) return;
  const x = X(f.x), y = Y(f.y), r = 5 * k; m.strokeStyle = '#ff5a42'; m.lineWidth = 2.6 * k; m.beginPath(); m.moveTo(x - r, y - r); m.lineTo(x + r, y + r); m.moveTo(x + r, y - r); m.lineTo(x - r, y + r); m.stroke();
}

// What Mira and Tobi say about it (asked by storyOnTalk, before their small talk). True if they said something.
function lakeTalk(id) {
  const f = G.prog.found;
  if (id === 'mira' && f.lk_ladle && !f.lk_soup) { f.lk_soup = 1; playDialogue([['mira', 'My ladle! Thirty years in a lake, and still better than the new one. Sit. Soup.']], () => { G.player.hp = maxHp(); sfx('heal'); toast('Mira\'s soup heals you completely, whenever you talk to her.', '#6bff8a', 7000); saveGame(); }); return true; }
  if (id === 'tobi' && f.lk_gerald && !f.lk_lily) { f.lk_lily = 1; playDialogue([['tobi', 'You found Gerald the First! I drove him into the lake when I was six. On purpose. Nearly.']], () => { sfx('quest'); placeCard('A present from Tobi', 'Pond Green', 'Your kart is pond green now. With one water lily.', 'New kart paint'); if (R.kart) { R.scene.remove(R.kart); R.kart = null; } saveGame(); }); return true; }
  if (id === 'tobi' && pearlsFound() === 5 && !f.lk_lamp) { f.lk_lamp = 1; playDialogue([['tobi', 'Five glow pearls! Give me an hour. ... A diving lamp. It also makes toast.']], () => { sfx('quest'); placeCard('A present from Tobi', 'The Diving Lamp', 'Under water you see twice as far. And you have five more bubbles of air, for good.', '15 bubbles of air'); saveGame(); }); return true; }
  if (id === 'zara' && f.lk_bell && !f.lk_rung) { f.lk_rung = 1; playDialogue([KESH_SAYS.M70], () => { for (const [q, t] of [[196, 0], [392, 0.02], [523, 0.05]]) bell(q, 0.9, t); G.prog.gold += 200; sfx('coin'); placeCard('From the bottom of the Last Well', 'The Old Bell', 'It hangs on the front wagon again. When raiders come, you will hear it.', '+200 credits'); saveGame(); }); return true; }
  if (id === 'mira' && f.lk_soup && G.player.hp < maxHp() - 1) { G.player.hp = maxHp(); sfx('heal'); toast('Soup. You feel much better.', '#6bff8a'); }
  return false;
}

// ---------- The rules ----------

function updateWater(p, zone, dt) {
  const was = p.depth, moving = held('w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright');
  p.dive = p.dive || 0; p.depth = inAir(p) ? 0 : waterDepthAt(p.x, p.y, zone); const deep = p.depth >= SWIM_DEPTH;
  if (was < 0.15 && p.depth >= 0.15) { burst(p.x, p.y, '#bfe8ff', 14, 0.1); sfx('splash'); }
  if (p.depth > 0.1 && p.dive < 0.3 && (p.splashT -= dt) <= 0 && moving) { p.splashT = 0.22; puff(p.x, p.y, '#dff4ff', 0.02); R.rings.push({ x: p.x, y: p.y, r: 4, max: 34, life: 0.5, color: '#bfe8ff' }); }
  DV.rest = Math.max(0, DV.rest - dt); DV.strokeCd = Math.max(0, DV.strokeCd - dt);
  if (!deep && p.dive <= 0 && !DV.ride) { DV.v = 0; DV.out = false; p.breath = Math.min(airMax(), p.breath + dt * airMax() / 2); return; }
  const room = Math.max(0, p.depth - DIVE.room), look = lookMode() || underWater(), tilt = look ? LOOK.tilt : 0, yaw = R.cam.yaw;
  if (DV.ride) { rideFish(p, dt); return; }
  const want = deep && room > 0.45 && held(' ') && !DV.out && DV.rest <= 0 && !G.dialogue;
  let vy = p.dive > 0 ? (DV.out ? -DIVE.up : -DIVE.rise) : 0;
  if (want) {
    vy = clamp(1.35 - 3.6 * tilt, -1.4, 2.3); if (p.dive < 0.5) vy = Math.max(vy, 1.8); // the first metre always goes down
    // Without a direction key you glide the way you look, but never out of the deep part: in a small pond Space alone has to be enough.
    if (!moving && waterDepthAt(p.x + Math.cos(yaw) * 1.2 * PX, p.y + Math.sin(yaw) * 1.2 * PX, zone) > Math.max(1.9, p.dive + DIVE.room + 0.3)) { p.x += Math.cos(yaw) * 1.7 * PX * dt; p.y += Math.sin(yaw) * 1.7 * PX * dt; p.angle = lerpAngle(p.angle, yaw, 1 - Math.pow(0.01, dt)); }
  }
  if (DV.strokeT > 0) { const k = DV.strokeT / 0.45, s = 7 * k * k; DV.strokeT -= dt; p.x += DV.sx * s * PX * dt; p.y += DV.sy * s * PX * dt; if (p.dive > 0.1) vy += DV.sz * s; }
  DV.v += (vy - DV.v) * Math.min(1, dt * (DV.out ? 7 : 4.5));
  const before = p.dive; p.dive = clamp(p.dive + DV.v * dt, 0, room); if (p.dive === 0 || p.dive === room) DV.v *= 0.5;
  if (before <= 0.35 && p.dive > 0.35) wentUnder(p); else if (before > 0.35 && p.dive <= 0.35) cameUp(p);
  // Air.
  const under = underWater(), n = Math.ceil(p.breath);
  if (under) {
    p.breath = Math.max(0, p.breath - dt / airPer());
    if (Math.ceil(p.breath) < n) popBubble(n - 1);
    if (p.breath <= 0) DV.out = true;
    if ((DV.sigh = (DV.sigh ?? 1) - dt) < 0) { DV.sigh = rand(1.4, 2.6); const h = dvHead(p); for (let i = 0; i < 5; i++) dvBubble(h.x + rand(-0.05, 0.05), h.y + i * 0.05, h.z + rand(-0.05, 0.05), rand(0.02, 0.06)); dvGlug(0.5); }
    const h = lakeHere(); DV.well -= dt;
    if (h && DV.well <= 0) for (const w of lakeWells(h)) if (dist(p.x, p.y, w.x, w.y) < 58 && p.breath < airMax() - 0.5) { DV.well = 2.5; p.breath = Math.min(airMax(), p.breath + 5); dvChime(1); dvGlug(1.4); }
  } else p.breath = Math.min(airMax(), p.breath + dt * airMax() / 2);
}
// Shift in deep water: one strong stroke, the way you look.
function swimStroke() {
  const p = G.player; if (DV.strokeCd > 0 || DV.ride || DV.out) return; const m = moveIntent(p), l = Math.hypot(m.x, m.y), a = l ? Math.atan2(m.y, m.x) : R.cam.yaw, t = p.dive > 0.1 && (held(' ') || Math.abs(LOOK.tilt) > 0.45) ? clamp(LOOK.tilt, -1.1, 1.1) : 0;
  DV.strokeT = 0.45; DV.strokeCd = 0.95; DV.sx = Math.cos(a) * Math.cos(t); DV.sy = Math.sin(a) * Math.cos(t); DV.sz = -Math.sin(t); p.angle = a;
  if (p.dive > 0.35) { dvGlug(1); const h = dvHead(p); for (let i = 0; i < 9; i++) dvBubble(h.x + rand(-0.3, 0.3), h.y + rand(-0.5, 0.1), h.z + rand(-0.3, 0.3), rand(0.015, 0.05)); } else { sfx('splash', 0.5); burst(p.x, p.y, '#dff4ff', 10, 0.1); }
}
function wentUnder(p) {
  DV.dives++; DV.idle = 0; sfx('splash', 0.7); burst(p.x, p.y, '#dff4ff', 16, 0.1); R.rings.push({ x: p.x, y: p.y, r: 6, max: 70, life: 0.7, color: '#dff4ff' }); const h = dvHead(p);
  for (let i = 0; i < 26; i++) dvBubble(h.x + rand(-0.4, 0.4), h.y - rand(0, 1), h.z + rand(-0.4, 0.4), rand(0.015, 0.07));
  if (ariaUp() && !G.prog.found.lk_said) { G.prog.found.lk_said = 1; DV.later = { t: 0.7, run: () => Voice.tell(...DIVE_LINES.first) }; }
}
function cameUp(p) {
  sfx('splash', 0.8); burst(p.x, p.y, '#dff4ff', 20, 0.15); R.rings.push({ x: p.x, y: p.y, r: 6, max: 80, life: 0.8, color: '#dff4ff' }); if (DV.out) { DV.rest = DIVE.rest; dvCough(); } else dvGasp(); DV.out = false;
}

// The old fish. Take hold of a fin: once round the lake, past a well of air, and then straight down to what it wants to show you.
function rideFish(p, dt) {
  const F = DV.ride, L = F.lake, f = L.fish; F.t += dt; p.dive = Math.max(0.36, p.dive); p.breath = Math.min(airMax(), p.breath + dt * 0.5);
  if (!held(' ')) F.free = true; if (F.free && F.t > 0.8 && held(' ') || F.t > F.end || !L.on) { letGoFish(); return; }
  const back = 0.35, x = f.x - Math.cos(f.a) * back - Math.sin(f.a) * 0.62, z = f.z - Math.sin(f.a) * back + Math.cos(f.a) * 0.62, k = Math.min(1, F.t * 1.6);
  p.x += (x * PX - p.x) * Math.min(1, dt * 14 * k + 0.02); p.y += (z * PX - p.y) * Math.min(1, dt * 14 * k + 0.02); p.angle = lerpAngle(p.angle, f.a, Math.min(1, dt * 8)); p.kbx = p.kby = 0;
  p.depth = Math.max(SWIM_DEPTH, waterDepthAt(p.x, p.y)); p.dive += (-f.y - 0.42 - p.dive) * Math.min(1, dt * 8 * k + 0.02); if (performance.now() / 1000 - AIM.lastMove > 1.2) R.cam.yaw = lerpAngle(R.cam.yaw, f.a, 1 - Math.pow(0.3, dt));
  if ((F.b = (F.b || 0) - dt) < 0) { F.b = 0.07; dvBubble(p.x / PX + rand(-0.3, 0.3), f.y + rand(-0.2, 0.3), p.y / PX + rand(-0.3, 0.3), rand(0.015, 0.045)); }
}
function letGoFish() { const F = DV.ride; DV.ride = null; if (!F) return; F.lake.fish.tired = 9; DV.v = 0; dvGlug(1); if (!G.prog.found.lk_fish) { G.prog.found.lk_fish = 1; saveGame(); } }
function holdFish(L) { DV.ride = { lake: L, t: 0, end: 21 }; L.fish.s = 0; dvGlug(1.5); dvMoan(1); toast('Hold on! (Space: let go)', '#bff4ff', 3500); }

// Every frame, after the player has moved.
function stepDive(dt) {
  const p = G.player; if (!p || !G.planet) return; DV.t += dt; if (DV.ride && (G.kart || p.hp <= 0)) letGoFish();
  if (DV.later && (DV.later.t -= dt) <= 0) { const q = DV.later; DV.later = null; q.run(); }
  if (DV.wrench > 0 && (DV.wrench -= dt) <= 0 && typeof stepIs === 'function' && stepIs('h_wrench')) completeStep();
  stepShore(dt); if (G.kart) { p.dive = 0; return; } const h = p.depth > 0.4 ? lakeHere() : null; if (!h || !h.deep) return;
  if (h.name === 'mirror' && !G.prog.found.lk_seen && p.depth > 1) { G.prog.found.lk_seen = 1; banner('Mirror Lake', 'Seven metres deep. Something is glinting down there.'); }
  const free = !G.nearPlace && !DV.ride && !G.dialogue, b = swimSink(p) - 1; // how deep the hero hangs
  let best = null, bd = 1.5; if (underWater()) for (const f of lakeFinds(h)) { if (findOver(f)) continue; const d = Math.hypot((f.x - p.x) / PX, (f.y - p.y) / PX, Math.max(0, f.depth - b - 0.4)); if (d < Math.max(bd, best ? 0 : f.near || 0)) { bd = d; best = f; } }
  if (best && free) G.nearPlace = { kind: 'odd', text: best.pearl ? 'take the glowing pearl' : best.say, use: () => takeFind(best, h) };
  const L = DV.lakes.find(q => q.h === h), f = L && L.fish; if (f && free && !G.nearPlace && underWater() && !(f.tired > 0) && Math.hypot(f.x - p.x / PX, f.z - p.y / PX, f.y + b) < 3.2 && (Math.cos(R.cam.yaw) * (f.x - p.x / PX) + Math.sin(R.cam.yaw) * (f.z - p.y / PX) > -0.6 || !lookMode())) G.nearPlace = { kind: 'odd', text: 'hold on to the old fish', use: () => holdFish(L) };
}
// The friends stay dry. The small one runs along the bank beside you, and when you are gone for long it climbs on the first
// thing that floats and drifts about on it. The dragon sits down by the water and blows on it until it steams.
function stepShore(dt) {
  const p = G.player, h = p.depth >= SWIM_DEPTH && !G.kart ? lakeHere() : null, on = h && h.deep; if (!on) { if (BD.mode === 'lake') { BD.mode = 'follow'; BD.z = 0; } if (DG.mode === 'lake') shoreLeave(); DV.shoreT = 0; DV.pad = null; return; }
  const pa = Math.atan2(p.y - h.y, p.x - h.x), edge = a => { const r = h.r * (h.wob ? lakeEdge(h, a) : 1); return [h.x + Math.cos(a) * (r + 26), h.y + Math.sin(a) * (r + 26)]; }; DV.shoreT = (DV.shoreT || 0) + dt;
  if (BD.mode === 'follow' && buddyHere()) { BD.mode = 'lake'; DV.ba = Math.atan2(BD.y - h.y, BD.x - h.x); DV.pad = null; }
  if (BD.mode === 'lake') {
    if (!DV.pad && p.dive > 0.35 && DV.shoreT > 9 && h.size > 1.6) { const a = DV.ba, q = lakeAt(h, a, 0.7); DV.pad = { x: q.x, y: q.y, a, t: 0 }; } // enough waiting: aboard
    let x, y; if (DV.pad) { const q = DV.pad; q.t += dt; const k = clamp(q.t / 0.5, 0, 1), dr = Math.min(1, q.t / 14); x = q.x + (h.x + Math.cos(q.a + q.t * 0.12) * h.r * 0.5 - q.x) * dr; y = q.y + (h.y + Math.sin(q.a + q.t * 0.12) * h.r * 0.5 - q.y) * dr; if (q.t < 0.5) { x = BD.x + (x - BD.x) * k; y = BD.y + (y - BD.y) * k; } BD.z = Math.sin(k * Math.PI) * 0.5 + 0.03 + 0.03 * Math.sin(DV.t * 2.1); if (k >= 1 && !q.in) { q.in = true; sfx('splash', 0.4); R.rings.push({ x, y, r: 6, max: 60, life: 0.9, color: '#dff4ff' }); } BD.speed = 0; BD.a = lerpAngle(BD.a, Math.atan2(p.x - x, p.y - y), Math.min(1, dt * 2)); if (BD.clip !== 'idle') buddyClip('idle'); }
    else { const d = Math.atan2(Math.sin(pa - DV.ba), Math.cos(pa - DV.ba)), v = clamp(d * 3, -1, 1) * Math.min(1, 210 / h.r) * dt * 1.0; DV.ba += v; [x, y] = edge(DV.ba); const go = Math.abs(v) > 0.0025; BD.speed = go ? 170 : 0; BD.a = lerpAngle(BD.a, go ? Math.atan2(-Math.sin(DV.ba) * Math.sign(v), Math.cos(DV.ba) * Math.sign(v)) : Math.atan2(p.x - x, p.y - y), Math.min(1, dt * 8)); buddyClip(go ? 'run' : 'idle'); BD.z = 0; if (Math.random() < dt * 0.12) mrrp(0.6, 1.2); const k = Math.min(1, dt * 6); x = BD.x + (x - BD.x) * k; y = BD.y + (y - BD.y) * k; if (blockedAt(x, y, 5) && !blockedAt(BD.x, BD.y, 5)) { x = BD.x; y = BD.y; DV.ba -= v; BD.speed = 0; if (go) buddyClip('idle'); } } // rock on the bank: it waits there for you
    BD.x = x; BD.y = y;
  }
  if (DG.mode === 'follow' && dragonHere()) { DG.mode = 'lake'; DV.da = Math.atan2(DG.z * PX - h.y, DG.x * PX - h.x); DV.puffT = 4; DV.fly = false; }
  if (DG.mode === 'sky' && DV.shoreT > 4 && h.size > 1.6 && kilnAge() === 3 && !FR.fight && dragonHere()) { DV.da = shoreSpot(h, pa, edge); DG.mode = 'lake'; DV.fly = true; DV.puffT = 1.5; } // the big one comes down from the sky
  if (DG.mode === 'lake' && FR.fight) { shoreLeave(); return; }
  if (DG.mode === 'lake') {
    const back = kilnAge() === 3 ? 4.4 : DG.k * 0.5, [x, y] = edge(DV.da), tx = x / PX + Math.cos(DV.da) * back, tz = y / PX + Math.sin(DV.da) * back;
    if (DV.fly) { const far = Math.hypot(tx - DG.x, tz - DG.z), low = far < 7; flyTowards(tx, tz, low ? 0 : 3 + far * 0.4, 15, dt, 2.6); DG.k += (KILN_SCALE[3] - DG.k) * Math.min(1, dt); DG.pitch *= Math.pow(0.1, dt); dragonClip(low && DG.y < 2.4 ? 'land' : 'fly', low && DG.y < 2.4, 0.3); if (far < 1.4 && DG.y < 0.4) { DV.fly = false; shakeCamera(5); sfx('thump', 0.5); } return; }
    const d = Math.hypot(tx - DG.x, tz - DG.z), k = Math.min(1, dt * 2.5); DG.x += (tx - DG.x) * k; DG.z += (tz - DG.z) * k; DG.y = d > 0.6 ? Math.abs(Math.sin(DV.t * 6)) * 0.3 : DG.y * (1 - k); DG.pitch = DG.roll = 0; DG.a = lerpAngle(DG.a, Math.atan2(h.x / PX - DG.x, h.y / PX - DG.z), Math.min(1, dt * 4));
    if ((DV.puffT -= dt) < 0) { DV.puffT = rand(6, 10); DV.steam = 2.4; dragonClip('act', true); if (dvSound()) hiss(1.6, 0.14, 'highpass', 2600, 5200, 0.7, 0, 0.6); } else if (DG.clip !== 'act' || DG.clipT > 2.4) dragonClip('sit');
    if (DV.steam > 0) { DV.steam -= dt; if (Math.random() < dt * 24) { const l = (kilnAge() === 3 ? 170 : 40) + rand(0, 80); puff(DG.x * PX - Math.cos(DV.da) * l + rand(-26, 26), DG.z * PX - Math.sin(DV.da) * l + rand(-26, 26), '#f4fbff', rand(0.1, 0.7)); } }
  }
}
// He needs room to sit: the emptiest piece of bank, rather near you.
function shoreSpot(h, pa, edge) {
  let best = pa, bs = 1e9; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, [x, y] = edge(a); let n = Math.abs(Math.atan2(Math.sin(a - pa), Math.cos(a - pa))) * 0.8; for (const [l, m] of [[60, 0], [150, 70], [150, -70], [230, 80], [230, -80], [320, 0], [400, 0]]) if (blockedAt(x + Math.cos(a) * l - Math.sin(a) * m, y + Math.sin(a) * l + Math.cos(a) * m, 40)) n += l < 300 ? 2 : 0.7; if (n < bs) { bs = n; best = a; } } return best;
}
function shoreLeave() { DV.fly = false; if (kilnAge() < 3) { DG.y = 0; dragonTo('follow'); return; } if (DG.y < 1) { dragonClip('takeoff', true, 0.2); sfx('rushUp', 0.4); } dragonUp(); }

if (typeof OWN_STEPS === 'object') OWN_STEPS.h_wrench = {
  at() { const z = ZONE_BY_ID.overgrown_ruins, h = G.zones.find(q => q.id === z.id).hazards.find(q => q.name === 'pond'); if (!h) return null; if (G.player.depth < SWIM_DEPTH) return { x: h.x, y: h.y, label: 'The old pond' }; const f = lakeFinds(h).find(q => q.id === 'lk_wrench'); return { x: f.x, y: f.y, label: 'Something shiny' }; },
  hint() { const p = G.player; return p.depth >= SWIM_DEPTH ? 'Hold Space to dive. Look for something shiny.' : 'Swim to the middle of the pond.'; },
  begin() {}, step() { if (G.prog.found.lk_wrench && !(DV.wrench > 0)) { delete G.prog.found.lk_wrench; } }, // a wrench found too early is lost again
  skip() { G.prog.found.lk_wrench = 1; DV.wrench = 0; completeStep(); },
};

// ---------- Sounds ----------

const dvSound = () => AUDIO.ctx && AUDIO.ctx.state === 'running' && NATURE.out;
function dvPlip(low) { if (dvSound()) { const f = low ? 520 : 760; voice('sine', f, f * 2.1, 0.07, low ? 0.2 : 0.13, 0, 0, 0.004); voice('sine', f * 1.6, f * 2.9, 0.05, 0.06, 0.05, 0, 0.004); } }
function dvGlug(k = 1) { if (dvSound()) for (let i = 0; i < 4 + Math.random() * 3; i++) { const f = rnd2(150, 340); voice('sine', f, f * rnd2(1.6, 2.3), rnd2(0.05, 0.1), 0.1 * k, i * rnd2(0.05, 0.1), rnd2(-0.4, 0.4), 0.006); } }
function dvChime(n = 1) { if (dvSound()) [0, 4, 7, 12, 16].slice(0, Math.max(2, n)).forEach((s, i) => { const f = 392 * Math.pow(2, s / 12); voice('sine', f, f, 1.5, 0.12, i * 0.09, 0, 0.01); voice('sine', f * 2.01, f * 2, 0.8, 0.035, i * 0.09, 0, 0.01); }); }
function dvGasp() { if (dvSound()) hiss(0.42, 0.24, 'bandpass', 700, 2100, 0.12, 0, 1.2); }
function dvCough() { if (dvSound()) for (const t of [0.1, 0.42]) { hiss(0.13, 0.5, 'bandpass', 900, 420, t, 0, 1.4); voice('sawtooth', 190, 110, 0.11, 0.09, t, 0, 0.004); } }
function dvMoan(k = 1) { if (dvSound()) { const f = rnd2(70, 120); voice('sine', f, f * rnd2(0.6, 1.5), 2.6, 0.2 * k, 0, rnd2(-0.7, 0.7), 0.9); voice('sine', f * 2.02, f * rnd2(1.3, 2.6), 2.2, 0.06 * k, 0.2, rnd2(-0.7, 0.7), 0.8); } }
// Under water every sound goes through one soft filter; with three bubbles left it closes further.
function dvEars(dt) {
  const ctx = AUDIO.ctx; if (!ctx || !NATURE.out || !AUDIO.sfxGain) return;
  if (!DV.ear) { DV.ear = []; for (const from of [AUDIO.sfxGain, NATURE.out]) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.3; from.disconnect(AUDIO.master); from.connect(f).connect(AUDIO.master); DV.ear.push(f); } }
  const low = G.player && G.player.breath < 3.01, want = DV.sub ? (low ? 380 : 950) : 20000; if (want !== DV.earAt) { DV.earAt = want; for (const f of DV.ear) f.frequency.setTargetAtTime(want, ctx.currentTime, DV.sub ? 0.08 : 0.03); }
  if (DV.sub) { AUDIO.duck.frequency.setTargetAtTime(low ? 300 : 620, ctx.currentTime, 0.06); if ((DV.talk -= dt) < 0) { DV.talk = rnd2(3, 7); if (Math.random() < 0.55) dvMoan(0.55); else dvGlug(0.6); } }
}

// ---------- What it looks like down there ----------

const WET = { t: { value: 0 }, lit: { value: 1 }, haze: { value: new THREE.Color('#2f9c9c') }, thick: { value: 0.06 }, high: { value: 720 }, lamp: { value: new THREE.Vector4(0, 0, 0, 0) } }; // lamp: where Tobi's diving lamp is, and how bright
const WET_WEB = `uniform float wT, wL; float wetWeb(vec2 p, float t) { float s = 0.0;
  for (int i = 0; i < 2; i++) { p = mat2(0.82, 0.57, -0.57, 0.82) * p * 1.31 + 2.7; vec2 q = p + 0.62 * vec2(sin(p.y * 1.3 + t), cos(p.x * 1.1 - t * 0.83)); q += 0.31 * vec2(sin(q.y * 2.6 - t * 1.27), cos(q.x * 2.3 + t * 1.1)); float l = abs(sin(q.x * 1.6) + sin(q.y * 1.6)) * 0.62; s += pow(clamp(1.0 - l, 0.0, 1.0), 4.0); }
  return s; }\n`;
// Any solid material under water: the net of light from the surface moves over it, and light comes through thin leaves.
// sway: a line of shader code that moves "transformed" (wP: where the thing stands, wT: time). near: closer to the camera than this, plants bend out of its way.
function wetPaint(m, sway = '', through = 0, near = 0) {
  m.onBeforeCompile = sh => {
    sh.uniforms.wT = WET.t; sh.uniforms.wL = WET.lit; sh.uniforms.wLamp = WET.lamp;
    sh.vertexShader = 'varying vec3 vWet; uniform float wT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 wP = modelMatrix[3].xyz;\n#ifdef USE_INSTANCING\n wP = (modelMatrix * instanceMatrix[3]).xyz;\n#endif\n ${sway}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n wq = modelMatrix * wq; ' + (near ? `vec2 da = wP.xz - cameraPosition.xz; float dl = length(da), dk = smoothstep(${near.toFixed(2)}, ${(near * 0.3).toFixed(2)}, dl), dh = max(0.0, wq.y - wP.y) * (1.0 - 0.55 * dk), dt = dk * 1.2; wq.y = min(wq.y, wP.y + dh * cos(dt)); wq.xz += da / max(dl, 0.01) * dh * sin(dt); mvPosition = viewMatrix * wq; gl_Position = projectionMatrix * mvPosition; ` : '') + 'vWet = wq.xyz; }');
    sh.fragmentShader = 'varying vec3 vWet; uniform vec4 wLamp; float wetLamp() { return wLamp.w * exp(-distance(vWet, wLamp.xyz) * 0.3); }\n' + WET_WEB + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float wd = max(0.0, -vWet.y); diffuseColor.rgb *= exp(-wd * vec3(0.21, 0.045, 0.055) * (1.0 - 0.85 * min(1.0, wetLamp()))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float wd = -vWet.y, ww = wetWeb(vWet.xz * 0.95 + vWet.y * 0.3, wT * 0.9); if (wd > 0.02) totalEmissiveRadiance += diffuseColor.rgb * wL * exp(-wd * 0.12) * smoothstep(0.02, 0.5, wd) * (vec3(0.72, 1.0, 0.86) * ww * (0.45 + 0.75 * ww) + ${through.toFixed(2)}); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.84, 0.58) * wetLamp() * 0.95; }`);
  };
  m.customProgramCacheKey = () => 'wet' + sway.length + sway.slice(0, 90) + through + '|' + near; return m;
}
// Pieces painted from colour a (low) to colour b (high), joined to one shape.
const dvA = new THREE.Color(), dvB = new THREE.Color(), dvC = new THREE.Color();
function dvTint(g, a, b = a, spots = 0) {
  if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const p = g.attributes.position, y0 = g.boundingBox.min.y, y1 = Math.max(y0 + 1e-4, g.boundingBox.max.y), c = new Float32Array(p.count * 3); dvA.set(a); dvB.set(b);
  for (let i = 0; i < p.count; i++) { dvC.copy(dvA).lerp(dvB, (p.getY(i) - y0) / (y1 - y0)); if (spots) dvC.multiplyScalar(1 + spots * landNoise(p.getX(i) * 7, p.getZ(i) * 7 + p.getY(i) * 9)); dvC.toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
function dvJoin(list) { for (const g of list) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return track(THREE.BufferGeometryUtils.mergeBufferGeometries(list)); }
const DV_MAT = {};
const dvMat = kind => DV_MAT[kind] || (DV_MAT[kind] = kind === 'metal' ? wetPaint(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.4 }), '', 0.28)
  : kind === 'find' ? wetPaint(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), '', 0.3)
  : kind === 'leaf' ? wetPaint(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), 'float wh = position.y * position.y; transformed.x += wh * (0.16 * sin(wT * 0.9 + wP.x * 0.7 + position.y * 2.2) + 0.07 * sin(wT * 1.7 + wP.z)); transformed.z += wh * 0.14 * cos(wT * 0.7 + wP.z * 0.8 + position.y * 1.7);', 0.3, 2.6)
  : kind === 'pad' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide })
  : wetPaint(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })));

// The bed of the lake lies exactly on the ground that was dug out (buildTerrain): sand, ripples and moss instead of a meadow under water.
function dvBed(h) {
  const V = LAND.V, S = LAND.S, lo = LAND.lo, cx = h.x / PX, cz = h.y / PX, r = h.r / PX + 0.8, i0 = Math.floor((cx - r - lo) / S), i1 = Math.ceil((cx + r - lo) / S), j0 = Math.floor((cz - r - lo) / S), j1 = Math.ceil((cz + r - lo) / S), W = i1 - i0 + 1, n = W * (j1 - j0 + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 4), dep = new Float32Array(n), ix = [], photo = groundPhoto('sand'), M = photo ? photo.metres * 0.6 : 5, H = (i, j) => LAND.hgt[clamp(j, 0, V - 1) * V + clamp(i, 0, V - 1)];
  const sand = new THREE.Color('#a98a58'), silt = new THREE.Color('#7d8a62'), deep = new THREE.Color('#6d8f86'), moss = new THREE.Color('#4a7a34');
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = (j - j0) * W + i - i0, x = lo + i * S, z = lo + j * S, d = dep[k] = lakeDepth(h, x * PX, z * PX), t = d / h.depth; pos.set([x, H(i, j) + 0.012, z], k * 3); uv.set([x / M, z / M], k * 2);
    const nx = H(i - 1, j) - H(i + 1, j), nz = H(i, j - 1) - H(i, j + 1), l = Math.hypot(nx, 2 * S, nz); nor.set([nx / l, 2 * S / l, nz / l], k * 3);
    dvC.copy(sand).lerp(silt, clamp(t * 1.8, 0, 1)).lerp(deep, clamp(t * 1.6 - 0.6, 0, 1)); const q = landNoise(x * 0.55 + 9, z * 0.55); dvC.lerp(moss, clamp(q * 1.6 - 0.25, 0, 0.75) * clamp(d - 0.4, 0, 1)); dvC.multiplyScalar(1 + 0.12 * landNoise(x * 2.3, z * 2.3)); col.set([dvC.r, dvC.g, dvC.b, sstep(0.01, 0.4, d)], k * 4);
  }
  for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; if (Math.max(dep[a], dep[a + 1], dep[a + W], dep[a + W + 1]) > 0) ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(ix);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); if (photo) { m.map = groundPhotoClone(photo, photo.map, photo.metres); m.normalMap = groundPhotoClone(photo, photo.normal, photo.metres); m.map.repeat.set(1, 1); m.normalMap.repeat.set(1, 1); m.normalScale.set(1.3, 1.3); }
  const o = new THREE.Mesh(g, wetPaint(m)); o.receiveShadow = true; o.renderOrder = 2; return o;
}
// The top of the water, with waves the same size on every lake.
function dvTop(h) {
  const k = h.size, g = track(new THREE.CircleGeometry(4.2, 72)); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); h.lw = k;
  const m = new THREE.Mesh(g, DECOR_DEFS.lake.parts[0].material); m.scale.set(k, 1, k); m.position.set(h.x / PX, -0.06, h.y / PX); m.renderOrder = 3; return m;
}
// The top of the water from below: a bright round window to the sky, and all around it a dark, moving mirror.
function dvUnderside(h) {
  const m = new THREE.Mesh(track(new THREE.CircleGeometry(h.r / PX * 1.02, 48)), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { wT: WET.t, wL: WET.lit, haze: { value: WET.haze.value }, sky: { value: R.skyTop }, low: { value: R.skyColor }, thick: WET.thick },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform vec3 haze, sky, low; uniform float thick; ${WET_WEB}
      void main() { vec3 V = vW - cameraPosition; float d = length(V); V /= d; vec2 p = vW.xz;
        vec2 n = 0.10 * vec2(cos(p.x * 2.1 + wT * 1.1) + cos(p.x * 1.2 + p.y * 1.9 - wT * 0.8), cos(p.y * 2.3 - wT) + 1.3 * cos(p.x * 1.6 - p.y * 0.9 + wT * 0.7)) + 0.035 * vec2(sin(p.y * 7.0 + wT * 2.1), sin(p.x * 6.3 - wT * 1.9));
        float up = dot(V, normalize(vec3(n.x, 1.0, n.y))), win = smoothstep(0.60, 0.74, up);
        vec3 c = mix(haze * 0.72, mix(low, sky, smoothstep(0.7, 1.0, up)) * 1.25 + vec3(0.10, 0.22, 0.20), win);
        c += vec3(0.75, 1.0, 0.95) * wL * (exp(-pow((up - 0.67) * 16.0, 2.0)) * 0.28 + wetWeb(p * 0.8, wT) * (0.10 + 0.30 * win));
        gl_FragColor = vec4(mix(c, haze, 1.0 - exp(-d * thick * 0.8)), 1.0); }` }));
  m.rotation.x = Math.PI / 2; m.position.set(h.x / PX, -0.075, h.y / PX); return m;
}
// Bars of light that lean with the sun and come and go.
function dvBars(h, n) {
  const g = track(new THREE.BufferGeometry()), P = [], A = [], rnd = seededRandom(n * 7 + 3), ix = [];
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.8 * h.r / PX, x = h.x / PX + Math.cos(a) * q, z = h.y / PX + Math.sin(a) * q, w = (0.22 + rnd() * rnd() * 0.9) * (h.size > 1.6 ? 1.35 : 0.6), ph = rnd() * 9; for (let j = 0; j < 4; j++) { P.push(x, j > 1 ? 1 : 0, z); A.push(j % 2 ? 1 : -1, w, ph, Math.min(6.6, Math.max(1.2, lakeDepth(h, (x - 0.25 * h.depth * 0.6) * PX, z * PX) * 0.98))); } const b = i * 4; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('bar', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { wT: WET.t, wL: WET.lit },
    vertexShader: 'attribute vec4 bar; uniform float wT; varying vec3 vB; varying float vD, vS; void main() { vec3 ax = normalize(vec3(0.24 + 0.03 * sin(wT * 0.21 + bar.z), 1.0, 0.12)); float t = position.y; vec3 c = vec3(position.x + 0.5 * sin(wT * 0.11 + bar.z * 2.0), -0.08, position.z) - ax * bar.w * t; vec3 toC = normalize(cameraPosition - c), s = cross(toC, ax); vS = length(s); s = normalize(s); c += s * bar.x * bar.y * (0.7 + 0.7 * t); vB = vec3(bar.x, t, bar.z); vec4 v = viewMatrix * vec4(c, 1.0); vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float wT, wL; varying vec3 vB; varying float vD, vS; void main() { float s = 1.0 - vB.x * vB.x, k = 0.5 + 0.5 * sin(wT * 0.45 + vB.z * 3.0) * sin(wT * 0.27 + vB.z * 5.0), f = 0.75 + 0.25 * sin(vB.x * 7.0 + vB.z * 11.0 + wT * 0.8); float a = s * s * f * pow(1.0 - vB.y, 1.15) * smoothstep(0.0, 0.14, vB.y) * smoothstep(0.12, 0.6, vS) * (0.25 + 0.75 * k) * smoothstep(0.5, 2.6, vD) * exp(-vD * 0.07); gl_FragColor = vec4(vec3(0.62, 1.0, 0.9) * a * 0.85 * wL, 1.0); }' }));
  m.frustumCulled = false; m.renderOrder = 6; return m;
}
// Specks that drift by, wrapped round the camera, and the bubbles.
const DV_DOT = 'gl_Position = projectionMatrix * v; gl_PointSize = clamp(s * wH / max(0.2, -v.z), 1.0, 90.0);';
function dvSpecks() {
  const n = 240, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), rnd = seededRandom(5); for (let i = 0; i < n * 3; i++) p[i] = rnd() * 12; g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { wT: WET.t, wL: WET.lit, wH: WET.high },
    vertexShader: 'uniform float wT, wH; varying float vA; void main() { vec3 q = position + vec3(0.13, -0.05, 0.09) * wT + 0.25 * vec3(sin(wT * 0.4 + position.y), sin(wT * 0.3 + position.x), cos(wT * 0.35 + position.z)); vec3 w = mod(q - cameraPosition, 12.0) - 6.0 + cameraPosition; vec4 v = viewMatrix * vec4(w, 1.0); float d = length(w - cameraPosition), s = 0.012 + 0.02 * fract(position.x * 7.0) * fract(position.z * 3.0); vA = smoothstep(6.0, 3.0, d) * smoothstep(0.25, 0.9, d) * step(w.y, -0.12) * (0.35 + 0.65 * fract(position.y * 5.0)); ' + DV_DOT + ' }',
    fragmentShader: 'uniform float wL; varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.80, 1.0, 0.88) * (0.35 + 0.65 * wL), smoothstep(0.5, 0.1, r) * vA * 0.6); }' }));
  m.frustumCulled = false; m.renderOrder = 7; return m;
}
const DV_BUB = { n: 170, at: 0, list: [] };
function dvBubble(x, y, z, r) { const L = DV_BUB.list, b = L[DV_BUB.at] || (L[DV_BUB.at] = {}); b.x = x; b.y = y; b.z = z; b.r = r; b.t = 0; b.w = Math.random() * 9; b.on = true; DV_BUB.at = (DV_BUB.at + 1) % DV_BUB.n; }
function dvBubbles() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DV_BUB.n * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(DV_BUB.n), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { wL: WET.lit, wH: WET.high }, vertexShader: 'attribute float size; uniform float wH; varying float vA; void main() { vec4 v = viewMatrix * vec4(position, 1.0); float s = size * 2.0; vA = smoothstep(0.15, 0.5, -v.z) * exp(v.z * 0.07); ' + DV_DOT + ' }',
    fragmentShader: 'uniform float wL; varying float vA; void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float r = length(q); if (r > 1.0) discard; float rim = smoothstep(0.55, 0.95, r) * smoothstep(1.0, 0.93, r), hi = smoothstep(0.32, 0.0, length(q - vec2(-0.36, -0.42))), lo = smoothstep(0.5, 0.9, r) * smoothstep(0.0, 0.8, q.y); gl_FragColor = vec4(mix(vec3(0.62, 0.95, 0.95), vec3(1.0), hi) * (0.3 + 0.8 * wL), (0.10 + rim * 0.62 + hi * 0.95 + lo * 0.25) * vA); }' }));
  m.frustumCulled = false; m.renderOrder = 8; m.visible = false; return m;
}
function dvStepBubbles(dt) {
  const m = DV.bub; if (!m) return; const p = m.geometry.attributes.position, s = m.geometry.attributes.size; let n = 0;
  for (const b of DV_BUB.list) { if (!b.on) continue; b.t += dt; b.y += (0.55 + b.r * 9) * Math.min(1, 0.3 + b.t * 2) * dt; b.x += Math.sin(b.t * 5 + b.w) * 0.12 * dt * (1 + b.r * 8); b.z += Math.cos(b.t * 4.3 + b.w) * 0.12 * dt; b.r *= 1 + dt * 0.05; if (b.y > -0.08) { b.on = false; if (b.r > 0.05 && Math.random() < 0.3 && dt) R.rings.push({ x: b.x * PX, y: b.z * PX, r: 2, max: 16, life: 0.3, color: '#dff4ff' }); continue; } p.setXYZ(n, b.x, b.y, b.z); s.setX(n, b.r); n++; }
  m.visible = n > 0; m.geometry.setDrawRange(0, n); if (n) p.needsUpdate = s.needsUpdate = true;
}

// Plants: tall weed that reaches for the light, low broad leaves, and pads with flowers on top.
function dvLeafStrip(P, C, x0, y0, z0, a, len, w, rise, bend, ca, cb, n = 4) {
  const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx, q = []; for (let i = 0; i <= n; i++) { const t = i / n, l = len * t, y = y0 + rise * t - bend * t * t, ww = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) + 0.002; q.push([x0 + dx * l + sx * ww, y, z0 + dz * l + sz * ww], [x0 + dx * l - sx * ww, y, z0 + dz * l - sz * ww]); }
  for (let i = 0; i < n; i++) for (const k of [0, 1, 2, 2, 1, 3]) { P.push(...q[i * 2 + k]); const t = (i + (k > 1 ? 1 : 0)) / n; dvC.copy(ca).lerp(cb, t); C.push(dvC.r, dvC.g, dvC.b); }
}
function dvPlant(tall, seed) {
  const P = [], C = [], rnd = seededRandom(seed), lo = new THREE.Color(), hi = new THREE.Color();
  if (tall) for (let s = 0; s < 3; s++) { const x = (rnd() - 0.5) * 0.3, z = (rnd() - 0.5) * 0.3, H = 0.72 + rnd() * 0.28, n = 9; for (let i = 0; i < n; i++) { const t = (i + 0.4) / n; lo.set('#2c5a34').lerp(hi.set('#8fbf4c'), t * 0.9); hi.set('#4f8a3a').lerp(dvB.set('#cfe07a'), t); dvLeafStrip(P, C, x, t * H, z, i * 2.4 + s, 0.17 * (1 - t * 0.45) + 0.05, 0.026, 0.09, 0.02, lo, hi, 3); }
    lo.set('#2f5a30'); hi.set('#9cc058'); for (const a of [0, 1.57]) { const w = 0.010, cx = Math.cos(a) * w, cz = Math.sin(a) * w; for (let i = 0; i < 6; i++) { const y0 = i / 6 * H, y1 = (i + 1) / 6 * H; for (const [u, y] of [[1, y0], [-1, y0], [1, y1], [1, y1], [-1, y0], [-1, y1]]) { P.push(x + cx * u, y, z + cz * u); dvC.copy(lo).lerp(hi, y); C.push(dvC.r, dvC.g, dvC.b); } } } }
  else for (let i = 0; i < 13; i++) { const a = i / 13 * TAU * 2.6 + rnd(), l = 0.4 + rnd() * 0.45; lo.set(i % 3 ? '#2f5a3a' : '#5a3550'); hi.set(i % 3 ? '#86b85a' : '#c86f8e'); dvLeafStrip(P, C, Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05, a, l * 0.62, 0.05 + rnd() * 0.035, l * 1.25, l * 0.45, lo, hi, 4); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { n.setXYZ(i, n.getX(i) * 0.4, Math.abs(n.getY(i)) * 0.5 + 0.75, n.getZ(i) * 0.4); } } return g;
}
function dvPlants(h, tall, n, seed) {
  const m = new THREE.InstancedMesh(dvPlant(tall, seed), dvMat('leaf'), n), rnd = seededRandom(seed * 3), free = lakeFinds(h).concat(lakeWells(h)); let made = 0;
  for (let i = 0; i < n * 8 && made < n; i++) { // in clumps, thick in the reeds near the bottle, never on a find
    const a = rnd() * TAU, d = tall ? 1.1 + rnd() * (h.depth - 1.6) : 0.7 + rnd() * (h.depth - 1.1), q = lakeAt(h, a, d), cl = landNoise(q.x / PX * 0.5 + (tall ? 0 : 7), q.y / PX * 0.5); if (cl < (h.size > 1.6 ? 0.02 : -0.3) && rnd() > 0.12) continue; if (h.name === 'mirror' && d > 6.1) continue;
    const x = q.x + (rnd() - 0.5) * 50, y = q.y + (rnd() - 0.5) * 50, dd = lakeDepth(h, x, y); if (dd < 0.6 || free.some(f => dist(x, y, f.x, f.y) < (f.id === 'lk_bottle' ? 30 : 62))) continue;
    const s = tall ? Math.min(dd - 0.25, 1.1 + rnd() * 2.6) : 0.6 + rnd() * 0.7; dummy.position.set(x / PX, -dd - 0.06, y / PX); dummy.rotation.set(0, rnd() * TAU, 0); dummy.scale.set(tall ? 0.8 + s * 0.35 : s, s, tall ? 0.8 + s * 0.35 : s); dummy.updateMatrix(); m.setMatrixAt(made, dummy.matrix); m.setColorAt(made, dvC.setHSL(0.27 + rnd() * 0.08, 0.2, 0.72 + rnd() * 0.25)); made++; }
  m.count = made; m.frustumCulled = false; return m;
}
function dvPads(h) {
  const n = Math.round(h.size * 7), rnd = seededRandom(h.size * 31 + 2), list = [];
  for (let i = 0; i < n; i++) {
    const a = 0.6 + Math.floor(rnd() * 3) * 2.1 + rnd() * 1.0, q = lakeAt(h, a, 0.55 + rnd() * 1.1), r = 0.2 + rnd() * 0.26, x = q.x / PX + (rnd() - 0.5) * 0.9, z = q.y / PX + (rnd() - 0.5) * 0.9, g = new THREE.CircleGeometry(r, 18, 0.2, TAU - 0.42), p = g.attributes.position; if (lakeDepth(h, x * PX, z * PX) < 0.35) continue;
    for (let k = 0; k < p.count; k++) p.setZ(k, 0.09 * Math.pow(Math.hypot(p.getX(k), p.getY(k)) / r, 4) * r); g.computeVertexNormals(); const pad = dvTint(g, '#3f6f34', '#6f9a44', 0.3); pad.rotateX(-Math.PI / 2); pad.rotateY(rnd() * TAU); pad.translate(x, -0.035, z); list.push(pad);
    if (rnd() < 0.42) for (let k = 0; k < 15; k++) { const o = k < 9, f = new THREE.SphereGeometry(0.05, 5, 4); f.scale(0.5, 0.16, 1.35); f.translate(0, 0, 0.066); f.rotateX(o ? -0.45 : -1.0); f.rotateY(k * (o ? TAU / 9 : TAU / 6)); f.translate(x + r * 0.25, 0.01, z); list.push(dvTint(f, o ? '#f0a8c4' : '#fbd9e4', '#fff4f6')); }
  }
  const m = new THREE.Mesh(dvJoin(list), dvMat('pad')); m.receiveShadow = true; m.renderOrder = 4; return m;
}

// Fish, large and small: rings along the body, nose towards +z.
function dvFish(o) {
  const n = o.n, m = o.m, P = [], C = [], L = o.len, ring = [], back = new THREE.Color(o.back), side = new THREE.Color(o.side), belly = new THREE.Color(o.belly), fin = new THREE.Color(o.fin);
  const body = t => Math.max(Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t + 0.015), 0.6)), 0.75), t > 0.6 ? 0.2 : 0);
  for (let i = 0; i <= n; i++) { const t = i / n, z = L * (0.5 - t * 0.82), k = body(t), hh = o.h * k, ww = o.w * k * (1 - 0.3 * t), row = []; for (let j = 0; j <= m; j++) { const a = j / m * TAU, s = Math.sin(a), c = Math.cos(a); row.push([ww * s, hh * (c > 0 ? c : c * 0.82) + (o.hump || 0) * k * Math.max(0, c) * Math.sin(Math.min(1, t * 2.4) * Math.PI), z, c, t]); } ring.push(row); }
  const put = v => { P.push(v[0], v[1], v[2]); const c = v[3]; dvC.copy(side).lerp(c > 0 ? back : belly, Math.min(1, Math.abs(c) * 1.25)); if (o.spots) { const q = landNoise(v[2] * 9, v[1] * 9 + v[0] * 4); if (q > 0.25 && c > -0.3) dvC.lerp(back, 0.65); dvC.multiplyScalar(0.93 + 0.14 * Math.sin(v[2] * 46) * Math.sin(v[3] * 9 + v[2] * 23)); } C.push(dvC.r, dvC.g, dvC.b); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) put(ring[i + a][j + b]);
  const flat = pts => { for (let i = 1; i + 1 < pts.length; i++) for (const k of [0, i, i + 1]) { P.push(...pts[k]); dvC.copy(fin).multiplyScalar(k ? 1.25 : 0.75); C.push(dvC.r, dvC.g, dvC.b); } }, T = L * -0.32, H = o.h;
  flat([[0, 0, T + 0.02 * L], [0, H * 1.35, T - 0.2 * L], [0, H * 1.0, T - 0.215 * L], [0, H * 0.35, T - 0.13 * L], [0, 0, T - 0.11 * L]]); flat([[0, 0, T + 0.02 * L], [0, 0, T - 0.11 * L], [0, -H * 0.35, T - 0.13 * L], [0, -H * 0.95, T - 0.21 * L], [0, -H * 1.2, T - 0.19 * L]]);
  flat([[0, H * 0.8, -0.02 * L], [0, H * 1.1, 0.13 * L], [0, H * 1.85, 0.02 * L], [0, H * 1.7, -0.08 * L], [0, H * 1.0, -0.17 * L]]); flat([[0, -H * 0.6, -0.12 * L], [0, -H * 1.25, -0.2 * L], [0, -H * 0.5, -0.22 * L]]);
  for (const s of [-1, 1]) { flat([[s * o.w * 0.72, -H * 0.25, 0.2 * L], [s * o.w * 2.0, -H * 0.75, 0.13 * L], [s * o.w * 2.25, -H * 0.85, 0.05 * L], [s * o.w * 1.5, -H * 0.62, 0.03 * L], [s * o.w * 0.7, -H * 0.35, 0.1 * L]]); flat([[s * o.w * 0.45, -H * 0.7, -0.05 * L], [s * o.w * 1.1, -H * 1.2, -0.12 * L], [s * o.w * 0.4, -H * 0.7, -0.13 * L]]); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const q = THREE.BufferGeometryUtils.mergeVertices(g, 1e-4); q.computeVertexNormals(); return track(q);
}
const dvWiggle = (L, sp, amp) => `{ float wk = smoothstep(${(0.32 * L).toFixed(3)}, ${(-0.5 * L).toFixed(3)}, position.z), wp = wP.x * 0.3 + float(${sp > 5 ? 'gl_InstanceID' : '0'}) * 1.7; transformed.x += sin(position.z * ${(4.2 / L).toFixed(3)} + wT * ${sp.toFixed(2)} + wp) * ${amp.toFixed(3)} * (0.12 + wk * wk); }`;
function dvShoal(h) {
  const L = 0.34, n = 26, m = new THREE.InstancedMesh(dvFish({ n: 9, m: 7, len: L, h: 0.055, w: 0.022, back: '#3a6f8a', side: '#c9e6e2', belly: '#f6fbf4', fin: '#e8a24a' }), wetPaint(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, side: THREE.DoubleSide }), dvWiggle(L, 11, 0.04), 0.25), n), rnd = seededRandom(9);
  m.frustumCulled = false; m.fish = Array.from({ length: n }, () => ({ ox: (rnd() - 0.5) * 2.2, oy: (rnd() - 0.5) * 1.0, oz: (rnd() - 0.5) * 1.8, x: h.x / PX, y: -2, z: h.y / PX, a: 0, p: 0, s: 0.75 + rnd() * 0.6 })); return m;
}
function dvStepShoal(L, dt) {
  const m = L.shoal, h = L.h, t = DV.t * 0.16, r = 4.2 + 1.2 * Math.sin(t * 1.7), cx = h.x / PX + Math.cos(t) * r, cz = h.y / PX + Math.sin(t) * r, cy = -2.3 - 0.9 * Math.sin(t * 2.3), p = G.player, px = p.x / PX, pz = p.y / PX, py = 1 - swimSink(p);
  m.fish.forEach((f, i) => {
    let tx = cx + f.ox + 0.3 * Math.sin(DV.t * 0.9 + i), ty = cy + f.oy, tz = cz + f.oz + 0.3 * Math.cos(DV.t * 0.8 + i * 2), k = 1.4; const dx = f.x - px, dy = f.y - py, dz = f.z - pz, d = Math.hypot(dx, dy, dz) || 1; if (d < 1.7) { tx = f.x + dx / d * 2.4; ty = f.y + dy / d * 0.8; tz = f.z + dz / d * 2.4; k = 4.5; } // they part when you swim through
    const sd = lakeDepth(h, tx * PX, tz * PX); ty = clamp(ty, -Math.max(0.5, sd - 0.35), -0.35); const vx = (tx - f.x) * Math.min(1, dt * k), vy = (ty - f.y) * Math.min(1, dt * k), vz = (tz - f.z) * Math.min(1, dt * k); f.x += vx; f.y += vy; f.z += vz;
    if (Math.hypot(vx, vz) > 1e-4) f.a = lerpAngle(f.a, Math.atan2(vx, vz), Math.min(1, dt * 7)); dummy.position.set(f.x, f.y, f.z); dummy.rotation.set(0, f.a, 0); dummy.scale.setScalar(f.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.instanceMatrix.needsUpdate = true;
}
// The old one: as long as a kart, moss on its back, whiskers, and a very kind face.
function dvOldFish(h) {
  const g = new THREE.Group(), L = 2.5, D = THREE.DoubleSide, mt = wetPaint(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: D }), dvWiggle(L, 1.7, 0.2), 0.06), b = new THREE.Mesh(dvFish({ n: 34, m: 20, len: L, h: 0.36, w: 0.27, hump: 0.08, back: '#31452e', side: '#7f8a52', belly: '#d9cf9e', fin: '#8a5a34', spots: 1 }), mt); g.add(b);
  const list = [], tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 12, r, 5); for (const s of [-1, 1]) { list.push(dvTint(tube([[s * 0.1, -0.13, 1.17], [s * 0.3, -0.22, 1.22], [s * 0.42, -0.42, 1.08], [s * 0.4, -0.56, 0.9]], 0.011), '#c8a868'), dvTint(tube([[s * 0.06, -0.17, 1.17], [s * 0.13, -0.32, 1.19], [s * 0.14, -0.46, 1.08]], 0.009), '#c8a868'));
    const e = new THREE.SphereGeometry(0.058, 14, 10); e.translate(s * 0.165, 0.07, 0.98); list.push(dvTint(e, '#e8c65a')); const q = new THREE.SphereGeometry(0.036, 10, 8); q.translate(s * 0.2, 0.075, 1.0); list.push(dvTint(q, '#0c0f0c')); const w = new THREE.SphereGeometry(0.01, 6, 5); w.translate(s * 0.226, 0.092, 1.018); list.push(dvTint(w, '#ffffff')); const br = tube([[s * 0.12, 0.155, 1.06], [s * 0.2, 0.16, 0.98], [s * 0.21, 0.13, 0.9]], 0.014); list.push(dvTint(br, '#31452e')); }
  const lip = tube([[-0.13, -0.075, 1.12], [-0.07, -0.105, 1.235], [0, -0.11, 1.262], [0.07, -0.105, 1.235], [0.13, -0.075, 1.12]], 0.02); list.push(dvTint(lip, '#b9a070')); g.add(new THREE.Mesh(dvJoin(list), dvMat('solid'))); g.rotation.order = 'YXZ';
  return { g, L: h, x: h.x / PX + 5, y: -4, z: h.y / PX, a: 0, p: 0, s: 0, ph: 0, tired: 0 };
}
function dvStepFish(L, dt) {
  const f = L.fish, h = L.h, cx = h.x / PX, cz = h.y / PX, R0 = DV.ride && DV.ride.lake === L ? DV.ride : null; f.tired = Math.max(0, f.tired - dt); let r = 5.0, y = -4, sp = 0.62, tx, tz;
  if (R0) { const t = R0.t; sp = t < 1 ? 1 : 3.3; f.s += (sp - f.s) * Math.min(1, dt * 1.5); R0.turn = (R0.turn || 0) + f.s * dt / 5.4; if (R0.turn < TAU * 0.98) { r = 5.5; y = -3.1 - 0.9 * Math.sin(R0.turn * 2.2); } else { r = Math.max(1.2, 5.5 - (R0.turn - TAU * 0.98) * 3.4); y = -5.9; if (r <= 1.3 && R0.end > R0.t + 1.2) R0.end = R0.t + 1.2; } } else f.s += (sp - f.s) * Math.min(1, dt);
  const near = G.player && !R0 && Math.hypot(f.x - G.player.x / PX, f.z - G.player.y / PX) < 3.4 && underWater() && !(f.tired > 0); if (near) f.s += (0.2 - f.s) * Math.min(1, dt * 2); // it waits for you
  const an = Math.atan2(f.z - cz, f.x - cx) + f.s * 0.55 / Math.max(1.5, r) + 0.12; tx = cx + Math.cos(an) * r; tz = cz + Math.sin(an) * r; const sd = lakeDepth(h, tx * PX, tz * PX); y = Math.max(y, -sd + 0.75);
  const want = Math.atan2(tz - f.z, tx - f.x); f.a = lerpAngle(f.a, want, Math.min(1, dt * (1.2 + f.s))); f.x += Math.cos(f.a) * f.s * dt; f.z += Math.sin(f.a) * f.s * dt; const vy = clamp(y - f.y, -1, 1) * Math.min(1.4, 0.3 + f.s * 0.5); f.y += vy * dt; f.p += (Math.atan2(vy, Math.max(0.5, f.s)) * 0.7 - f.p) * Math.min(1, dt * 2.5);
  f.g.position.set(f.x, f.y, f.z); f.g.rotation.set(-f.p, Math.PI / 2 - f.a, 0);
}

// The things themselves.
function dvThing(f) {
  const list = [], add = (g, a, b, spots) => { const q = dvTint(g, a, b, spots); list.push(q); return q; }, tube = (pts, r, n = 14, m = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, m), rnd = seededRandom(f.id.length * 5 + f.id.charCodeAt(5)); let metal = false;
  if (f.shape) f.shape(add, tube, f);
  else if (f.id === 'lk_wrench') {
    metal = true; const s = new THREE.Shape(); s.moveTo(-0.028, -0.2); s.lineTo(-0.034, 0.13); s.lineTo(-0.085, 0.18); s.lineTo(-0.085, 0.27); s.lineTo(-0.038, 0.3); s.lineTo(-0.036, 0.215); s.lineTo(0.036, 0.215); s.lineTo(0.038, 0.3); s.lineTo(0.085, 0.27); s.lineTo(0.085, 0.18); s.lineTo(0.034, 0.13); s.lineTo(0.028, -0.2); s.absarc(0, -0.235, 0.055, 0.7, Math.PI - 0.7, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.032, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); g.rotateX(-1.15); g.rotateY(0.6); g.translate(0.05, 0.13, 0); add(g, '#8d959c', '#dfe6ea', 0.15); const band = new THREE.CylinderGeometry(0.041, 0.043, 0.09, 10); band.rotateX(Math.PI / 2 - 1.15 + Math.PI / 2); band.rotateY(0.6); band.translate(0.07, 0.115, 0.035); add(band, '#c8402c', '#e4583c');
    const boot = [[0, 0.005, 0.02, 0.06, 0.04, 0.11], [0, 0.02, -0.05, 0.055, 0.045, 0.07]].map(([x, y, z, sx, sy, sz]) => { const q = new THREE.SphereGeometry(1, 12, 8); q.scale(sx, sy, sz); q.translate(x, y + 0.03, z); return q; }), leg = new THREE.CylinderGeometry(0.06, 0.052, 0.2, 12, 1, true); leg.translate(0, 0.15, -0.055); for (const q of [...boot, leg]) { q.rotateZ(1.2); q.rotateY(-0.9); q.translate(-0.42, 0.07, 0.24); add(q, '#4a3524', '#7a5a3c', 0.3); }
  } else if (f.id === 'lk_ladle') {
    metal = true; const b = new THREE.SphereGeometry(0.095, 18, 10, 0, TAU, Math.PI * 0.48, Math.PI * 0.52); b.rotateZ(0.5); b.translate(0, 0.1, 0); add(b, '#8f6a34', '#e2b660'); add(tube([[0.08, 0.13, 0], [0.12, 0.24, 0.01], [0.2, 0.38, 0.03], [0.33, 0.5, 0.05], [0.4, 0.5, 0.06], [0.4, 0.45, 0.06]], 0.012), '#b98a44', '#f0cf7e');
  } else if (f.id === 'lk_bottle') {
    const g = new THREE.LatheGeometry([[0, 0], [0.055, 0.004], [0.06, 0.03], [0.06, 0.16], [0.045, 0.2], [0.02, 0.235], [0.02, 0.29], [0.026, 0.295], [0.026, 0.31]].map(([x, y]) => new THREE.Vector2(x, y)), 16); const c = new THREE.CylinderGeometry(0.018, 0.02, 0.05, 8); c.translate(0, 0.325, 0); const pap = new THREE.CylinderGeometry(0.03, 0.03, 0.15, 10); pap.translate(0, 0.095, 0); for (const [q, a, b] of [[g, '#5fae86', '#a8e6c4'], [c, '#8a6238', '#a87c4a'], [pap, '#efe2bd', '#fff6da']]) { q.rotateZ(1.1); q.rotateY(0.8); q.translate(0.12, 0.1, 0); add(q, a, b); }
  } else if (f.id === 'lk_gerald') { // a crate, four wheels that do not match, a seat for somebody of six
    const bx = (w, h, d, x, y, z, a, b, ry = 0, rx = 0) => { const q = new THREE.BoxGeometry(w, h, d, 2, 2, 2); q.rotateX(rx); q.rotateY(ry); q.translate(x, y, z); add(q, a, b || a, 0.22); }; for (let i = 0; i < 4; i++) bx(0.11, 0.025, 1.06, -0.18 + i * 0.12, 0.17, 0, '#6d5a3a', '#8a734a'); for (const s of [-1, 1]) { bx(0.03, 0.15, 0.8, s * 0.24, 0.26, -0.06, '#4f7a4a', '#7fae62'); bx(0.03, 0.06, 0.8, s * 0.243, 0.37, -0.06, '#6d8f56', '#a4c878'); } bx(0.5, 0.2, 0.03, 0, 0.28, 0.35, '#4f7a4a', '#8fbc6a', 0, -0.2); bx(0.4, 0.3, 0.03, 0, 0.4, -0.36, '#7a3f30', '#c06a48', 0, -0.15); bx(0.4, 0.05, 0.3, 0, 0.24, -0.2, '#7a3f30', '#b25c40');
    for (const [x, z, r] of [[-0.31, 0.36, 0.14], [0.31, 0.36, 0.115], [-0.32, -0.34, 0.16], [0.32, -0.34, 0.15]]) { const q = new THREE.TorusGeometry(r * 0.78, r * 0.24, 7, 16); q.rotateY(Math.PI / 2); q.translate(x, r, z); add(q, '#2a2c2c', '#4c5450'); const c = new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.035, 12); c.rotateZ(Math.PI / 2); c.translate(x, r, z); add(c, '#b8a464', '#d8c884'); }
    const st = new THREE.TorusGeometry(0.085, 0.013, 6, 16); st.rotateX(-0.9); st.translate(0, 0.46, 0.18); add(st, '#c8c0a4', '#e8e0c4'); add(tube([[0, 0.45, 0.19], [0, 0.35, 0.29], [0, 0.26, 0.34]], 0.012, 6, 5), '#8a8470'); add(tube([[0.17, 0.3, -0.37], [0.18, 0.7, -0.4], [0.16, 0.98, -0.44]], 0.009, 6, 5), '#a08a5a'); const fl = new THREE.PlaneGeometry(0.26, 0.17, 5, 2); { const p = fl.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 22)); } fl.rotateY(Math.PI / 2); fl.translate(0.165, 0.88, -0.57); add(fl, '#d8483a', '#f0684a');
    for (const q of list) { q.rotateZ(0.16); q.rotateX(-0.1); q.translate(0, -0.05, 0); q.scale(1.12, 1.12, 1.12); }
    for (let i = 0; i < 9; i++) { const q = new THREE.SphereGeometry(0.03 + rnd() * 0.04, 6, 4); q.scale(1, 0.4, 1); q.translate((rnd() - 0.5) * 0.5, 0.22 + rnd() * 0.02, (rnd() - 0.5) * 0.9); add(q, '#4f7a34', '#86b04a'); }
  } else if (f.pearl) { // two shells, wide open
    for (const up of [0, 1]) { // a scallop: ribs from the hinge to a wavy edge, hollow inside
      const g = new THREE.RingGeometry(0.012, 0.3, 44, 7, 0.06, Math.PI - 0.12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) / 0.3, a = Math.atan2(y, x), rib = Math.cos(a * 20) * r; p.setXYZ(i, x * (1 + 0.05 * rib), y * (0.95 + 0.05 * rib), -0.11 * Math.sin(Math.min(1, r) * Math.PI * 0.62) + 0.016 * rib); }
      g.computeVertexNormals(); if (up) { g.rotateX(-0.62); g.translate(0, 0.1, -0.13); } else { g.rotateX(-Math.PI / 2); g.rotateX(0.16); g.scale(1, 1, -1); g.translate(0, 0.16, -0.1); } const q = add(g, '#b86a94', '#b86a94'), c = q.attributes.color, w = q.attributes.position; for (let i = 0; i < w.count; i++) { const r = Math.hypot(w.getX(i), w.getZ(i) + 0.12, up ? w.getY(i) - 0.1 : 0) / 0.32; dvC.set('#7a3466').lerp(dvB.set('#e8a4bc'), clamp(r * 1.15 - 0.15, 0, 1)); if (Math.floor(r * 7) % 2) dvC.multiplyScalar(0.86); dvC.toArray(c.array, i * 3); } }
    { const q = new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8); q.rotateZ(Math.PI / 2); q.translate(0, 0.09, -0.13); add(q, '#8a5f5a'); }
  } else if (f.id === 'lk_bell') {
    metal = true; const b = new THREE.LatheGeometry([[0.02, 0.46], [0.1, 0.45], [0.15, 0.36], [0.17, 0.2], [0.24, 0.06], [0.3, 0.01], [0.27, 0], [0.2, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 26); b.rotateZ(0.42); b.translate(0, 0.06, 0); add(b, '#6f8a5c', '#c89a4a', 0.3); const q = new THREE.TorusGeometry(0.075, 0.022, 7, 16); q.rotateZ(0.42); q.translate(-0.24, 0.55, 0); add(q, '#8a6a34', '#d8b060'); const k = new THREE.SphereGeometry(0.055, 10, 8); k.translate(0.13, 0.05, 0); add(k, '#4a4a3a', '#8a8a6a');
  } else if (f.id === 'lk_box') {
    metal = true; const bx = (w, h, d, x, y, z, a, b) => { const q = new THREE.BoxGeometry(w, h, d, 3, 3, 3); q.translate(x, y, z); add(q, a, b, 0.2); }; bx(0.7, 0.34, 0.44, 0, 0.17, 0, '#4a4f46', '#6f776a'); bx(0.72, 0.13, 0.46, 0, 0.405, 0, '#5a6056', '#868f80'); for (const x of [-0.24, 0.24]) bx(0.07, 0.5, 0.48, x, 0.235, 0, '#8a6a34', '#d0a458'); bx(0.14, 0.16, 0.05, 0, 0.32, 0.235, '#a8823e', '#f0c870'); for (const x of [-0.36, 0.36]) { const q = new THREE.TorusGeometry(0.06, 0.012, 6, 14); q.rotateY(Math.PI / 2); q.translate(x, 0.24, 0); add(q, '#c89a50'); }
  } else { // eleven spears in a row, and a hole; at the very end the twelfth, with nothing grown on it yet
    const twelve = f.twelve = twelveSpears();
    metal = true; for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 0.4, z = 0.35 * Math.sin(i * 0.5 + 0.4), y0 = -lakeDepth(f.h, f.x + x * PX, f.y + z * PX) + f.depth, H = 1.75, lx = (rnd() - 0.5) * 0.16, lz = (rnd() - 0.5) * 0.12;
      if (i === 11 && !twelve) { const q = new THREE.TorusGeometry(0.085, 0.035, 7, 18); q.rotateX(Math.PI / 2); q.scale(1, 0.7, 1); q.translate(x, y0 + 0.015, z); add(q, '#6c7a62', '#a0a684'); const k = new THREE.CircleGeometry(0.07, 16); k.rotateX(-Math.PI / 2); k.translate(x, y0 + 0.022, z); add(k, '#050a0a'); f.hole = [x, y0, z]; continue; }
      const at = t => [x + lx * t, y0 - 0.25 + t * H, z + lz * t]; add(tube([at(0), at(0.5), at(1)], 0.02, 6, 8), i === 11 ? '#6e7276' : '#57584a', i === 11 ? '#c9ced0' : '#9aa294', 0.3); const s = new THREE.Shape(); s.moveTo(-0.026, 0); s.lineTo(-0.06, 0.1); s.lineTo(-0.035, 0.13); s.lineTo(-0.05, 0.17); s.lineTo(0, 0.46); s.lineTo(0.05, 0.17); s.lineTo(0.06, 0.1); s.lineTo(0.026, 0); const b = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }); b.rotateY((rnd() - 0.5) * 0.5); b.translate(...at(0.97)); add(b, i === 11 ? '#a9b2b4' : '#6f7a74', i === 11 ? '#f2f6f4' : '#c4d0cc', 0.25);
      const w = new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8); w.translate(...at(0.92)); add(w, '#7a5a3c', '#8f6c48'); for (let k = 0; k < (i === 11 ? 0 : 7); k++) { const t = 0.12 + rnd() * 0.75, p = at(t), q = new THREE.SphereGeometry(0.018 + rnd() * 0.022, 7, 5); q.scale(1, 0.75, 1); const a = rnd() * TAU; q.translate(p[0] + Math.cos(a) * 0.026, p[1], p[2] + Math.sin(a) * 0.026); add(q, k % 3 ? '#b8b49c' : '#5c8a4a', k % 3 ? '#ece6d2' : '#8fb65a'); } }
  }
  const m = new THREE.Mesh(dvJoin(list), dvMat(metal ? 'metal' : 'find')); m.position.set(f.x / PX, -f.depth, f.y / PX); f.big = { lk_wrench: 1.75, lk_ladle: 1.5, lk_bottle: 1.7, lk_bell: 1.5, vl_lily: 1.9, vl_lily2: 1.5, vl_lily3: 1.5, vl_nose: 1.5 }[f.id] || (f.pearl ? 1.35 : 1); m.scale.setScalar(f.big); m.rotation.y = f.id === 'lk_spears' ? 0 : f.id === 'lk_box' ? -f.a - Math.PI / 2 + Math.PI : Math.PI / 2 - f.a + Math.PI; m.castShadow = ['lk_spears', 'lk_box', 'lk_gerald'].includes(f.id); return m;
}
function dvLedge(f) { // the rock the strongbox lies under: a slab on standing stones, of the same stone as the boulders
  const g = new THREE.Group(), at = [[0, 1.02, -0.3, 2.35, 0.62, 1.9, 0.3], [-1.12, 0.1, -0.35, 0.95, 1.75, 1.15, 1.4], [1.14, 0.08, -0.45, 1.0, 1.7, 1.2, 2.6], [0.1, 0.1, -1.15, 1.7, 1.5, 0.9, 4.1], [0.8, -0.05, 0.72, 0.55, 0.5, 0.5, 5.2]];
  for (const p of DECOR_DEFS.crag.parts) { const m = new THREE.InstancedMesh(p.geometry, wetPaint(Object.assign(p.material.clone(), { color: new THREE.Color('#8f9a86') })), at.length); at.forEach(([x, y, z, sx, sy, sz, a], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
  dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); g.position.set(f.x / PX, -f.depth, f.y / PX); g.rotation.y = -f.a + Math.PI / 2 + Math.PI; return g;
}

// A glint: a small star with long, thin rays.
let DV_STAR = null;
function dvStar() {
  if (DV_STAR) return DV_STAR; const c = document.createElement('canvas'), S = 128, x = c.getContext('2d'); c.width = c.height = S; const ray = (a, l, w) => { x.save(); x.translate(S / 2, S / 2); x.rotate(a); const g = x.createLinearGradient(-l, 0, l, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -w * 0.25, 0, -w); x.quadraticCurveTo(0, -w * 0.25, l, 0); x.quadraticCurveTo(0, w * 0.25, 0, w); x.quadraticCurveTo(0, w * 0.25, -l, 0); x.fill(); x.restore(); };
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.34); for (const [at, a] of [[0, 1], [0.12, 0.7], [0.35, 0.2], [1, 0]]) g.addColorStop(at, `rgba(255,250,225,${a})`); x.fillStyle = g; x.fillRect(0, 0, S, S); ray(0.2, S * 0.5, 7); ray(0.2 + Math.PI / 2, S * 0.5, 7); ray(0.2 + Math.PI / 4, S * 0.24, 5); ray(0.2 - Math.PI / 4, S * 0.24, 5);
  return DV_STAR = new THREE.CanvasTexture(c);
}

// Everything that belongs to one lake. "inside" is only drawn when there is somebody to see it.
// A large lake takes a tenth of a second to build: it is begun DV_AHEAD before it is needed, one part per picture; whoever is faster than that gets the rest at once.
const DV_NEAR = 2600, DV_AHEAD = 1000;
function dvBegin(h) { const L = { h, g: new THREE.Group(), inside: new THREE.Group(), things: [], on: false }; L.g.visible = false; R.world.add(L.g); L.parts = dvParts(L); return L; }
function dvLake(h) { const k = DV.soon.findIndex(L => L.h === h), L = k < 0 ? dvBegin(h) : DV.soon.splice(k, 1)[0]; while (!L.parts.next().done); L.parts = null; return L; }
function* dvParts(L) {
  const { h, g, inside } = L, big = h.size > 1.6; g.add(inside); inside.visible = false; if (h.deep) { g.add(dvTop(h), dvPads(h)); yield; } g.add(L.bed = dvBed(h)); yield;
  L.under = dvUnderside(h); L.under.visible = false; g.add(L.under); L.bars = dvBars(h, big ? 20 : 7); inside.add(L.bars); yield;
  if (!h.deep) { inside.add(dvPlants(h, false, Math.round(10 * h.size), 23)); return; }
  inside.add(dvPlants(h, true, big ? 84 : 9, 11)); yield; inside.add(dvPlants(h, false, big ? 90 : 14, 12)); yield; if (big) { inside.add(L.shoal = dvShoal(h)); yield; L.fish = dvOldFish(h); inside.add(L.fish.g); }
  for (const f of lakeFinds(h)) { yield; f.h = h; const m = dvThing(f), t = { f, m, spark: glow('#fff6d0', 0.01, f.x / PX, -f.depth + 0.35, f.y / PX, null, 1) }; t.spark.material = t.spark.material.clone(); t.spark.material.map = dvStar(); t.spark.renderOrder = 9; inside.add(m, t.spark); if (f.id === 'lk_box') inside.add(t.ledge = dvLedge(f));
    if (f.pearl) { t.pearl = new THREE.Mesh(sphere(0.085, 20, 14), new THREE.MeshStandardMaterial({ color: '#fff2d8', emissive: '#ffcf8a', emissiveIntensity: 0.9, roughness: 0.15 })); t.pearl.position.set(f.x / PX, -f.depth + 0.22, f.y / PX); t.pearl.scale.setScalar(1.3); t.lamp = glow('#ffe2a0', 1.0, f.x / PX, -f.depth + 0.25, f.y / PX, null, 0.5); t.lamp.material = t.lamp.material.clone(); t.lamp.renderOrder = 5; t.pool = new THREE.Mesh(geo('dv-pool', () => new THREE.CircleGeometry(1, 32)), new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ffcf80', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); t.pool.rotation.x = -Math.PI / 2; t.pool.renderOrder = 4; t.pool.position.set(f.x / PX, -f.depth + 0.12, f.y / PX); inside.add(t.pearl, t.lamp, t.pool); }
    L.things.push(t); }
}
function dvStepLake(L, dt) {
  const h = L.h, c = R.camera.position, p = G.player, see = DIVE.see * (G.prog.found.lk_lamp ? 2 : 1);
  if (h.deep) { if (L.shoal) dvStepShoal(L, dt); if (L.fish) dvStepFish(L, dt); for (const [i, w] of lakeWells(h).entries()) if (dt && Math.random() < dt * 7 && Math.hypot(w.x / PX - c.x, w.y / PX - c.z) < 13) { const s = DV.t * 2 + i; dvBubble(w.x / PX + Math.sin(s) * 0.16, -w.depth + 0.1, w.y / PX + Math.cos(s * 1.3) * 0.16, rand(0.07, 0.17)); } }
  for (const t of L.things) {
    const f = t.f, got = findOver(f); if (f.id === 'lk_spears' && f.twelve !== twelveSpears()) { const old = t.m; t.m = dvThing(f); t.m.visible = old.visible; L.inside.add(t.m); old.removeFromParent(); old.geometry.dispose(); }
    const d = Math.hypot(f.x / PX - c.x, -f.depth - c.y, f.y / PX - c.z), near = d < (DV.sub ? 17 : 11), /* beyond that only its glint shows */ took = DV.took && DV.took.id === f.id ? DV.took : null, stays = f.pearl || f.stay || f.id === 'lk_spears' || f.id === 'lk_gerald' || f.id === 'lk_box'; if (took) took.t += dt;
    if (!stays) { const k = got ? took ? clamp(1 - took.t * 2.2, 0, 1) : 0 : 1; t.m.visible = k > 0 && (near || !!took); t.m.scale.setScalar((k || 0.001) * f.big); if (took && k > 0) { t.m.position.x += (p.x / PX - t.m.position.x) * Math.min(1, dt * 7); t.m.position.z += (p.y / PX - t.m.position.z) * Math.min(1, dt * 7); t.m.position.y += (1 - swimSink(p) - t.m.position.y) * Math.min(1, dt * 7); } }
    else t.m.visible = near || f.id === 'lk_box' && d < 24 && DV.sub || f.id !== 'lk_gerald' && f.id !== 'lk_box' && !f.pearl && DV.sub; if (t.ledge) t.ledge.visible = t.m.visible;
    // A glint every three seconds, seen from far enough to swim towards it.
    const goal = f.id === 'lk_wrench' && stepIs('h_wrench'), k = Math.pow(Math.max(0, Math.sin((DV.t + f.d) / (goal ? 1.6 : 3) * TAU)), goal ? 4 : 9), on = !got && (d < see || goal || f.id === 'lk_box' && G.prog.found.lk_bottle && d < 22) && f.id !== 'lk_spears' || !got && d < see + 3; t.spark.visible = on; if (on) { const s = (0.25 + 1.15 * k) * (1 + d * 0.09); t.spark.scale.set(s, s, 1); t.spark.material.opacity = 0.18 + 0.82 * k; }
    if (t.pearl) { t.pearl.visible = near && (!got || took && took.t < 0.4); t.lamp.visible = near || got; t.pool.visible = near && (got || DV.sub); const lit = got ? 1 : 0.22; t.glow = (t.glow ?? lit) + (lit - (t.glow ?? lit)) * Math.min(1, dt * 2); t.lamp.material.opacity = 0.62 * t.glow * (0.9 + 0.1 * Math.sin(DV.t * 1.3 + f.a)); t.lamp.scale.setScalar(got ? 4.6 : 1.4); t.pool.material.opacity = 0.7 * t.glow; t.pool.scale.setScalar(got ? 2.6 : 0.8); }
  }
}

// Where the head is, for bubbles.
const dvHd = new THREE.Vector3();
function dvHeadAt() { const u = R.hero.userData, b = u.bones && u.base && u.base.ids && u.bones[u.base.ids.indexOf('head')]; if (b) { b.updateWorldMatrix(true, false); dvHd.setFromMatrixPosition(b.matrixWorld); } else dvHd.copy(R.hero.position).setY(R.hero.position.y + 1.55); return dvHd; }
function dvHead(p) { const k = p.dive > 0.4 ? 0.62 : 0.1; return { x: p.x / PX + Math.cos(p.angle) * k, y: 1.12 - swimSink(p), z: p.y / PX + Math.sin(p.angle) * k }; }

function viewDive(dt) { // from updateLand: what is there
  const p = G.player; if (!p || G.flight || G.title) { if (DV.sub) { DV.sub = false; } return; }
  if (DV.world !== R.world) { DV.world = R.world; DV.lakes = []; DV.soon = []; DV.bub = DV.specks = null; DV.ride = null; DV_BUB.list.length = 0; DV_BUB.at = 0; p.dive = 0; }
  const rdt = R.ldt || 0; if (!rdt) dt = 0; WET.t.value += rdt; WET.lit.value = 1 - 0.78 * nightAmount(); viewLamp(p); viewRaft(); { const s = R.renderer.getDrawingBufferSize(tmpSize); WET.high.value = s.y / (2 * Math.tan(R.camera.fov * Math.PI / 360)); }
  for (const z of G.zones) for (const h of z.hazards) if (h.kind === 'water' && !h.off && (h.deep ? dist(h.x, h.y, p.x, p.y) < DV_NEAR + DV_AHEAD : p.dive > 0 && dist(h.x, h.y, p.x, p.y) < h.r)) if (!DV.lakes.some(L => L.h === h)) { if (!h.deep || dist(h.x, h.y, p.x, p.y) < DV_NEAR) DV.lakes.push(dvLake(h)); else if (!DV.soon.some(L => L.h === h)) DV.soon.push(dvBegin(h)); }
  { const L = DV.soon.find(L => L.parts && !L.whole); if (L) L.whole = !!L.parts.next().done; }
  if (!DV.bub) { DV.bub = dvBubbles(); DV.specks = dvSpecks(); DV.specks.visible = false; R.world.add(DV.bub, DV.specks); }
  DV.sub = p.dive > 0.35 && R.camera.position.y < -0.05; DV.specks.visible = DV.sub;
  for (const L of DV.lakes) { const d = Math.hypot(L.h.x / PX - R.camera.position.x, L.h.y / PX - R.camera.position.z); L.g.visible = d < 95 && !L.h.off; L.on = d < L.h.r / PX + 5 && (DV.sub || p.depth > 0.3 || d < L.h.r / PX + 1.5); L.inside.visible = L.on; L.under.visible = DV.sub && d < L.h.r / PX + 2; L.bars.visible = DV.sub; if (L.on) dvStepLake(L, rdt); }
  dvStepBubbles(rdt); poseDiver(p, rdt); airView(p); dvEars(rdt); if (R.weather && DV.sub) R.weather.visible = false; else if (R.weather && DV.k > 0) R.weather.visible = true;
}
// The diving lamp on his chest: warm, and it gives the things near it their colours back.
// The leaf Zapachou sails on: as large as a tea table, with a rim all round and a flower for the captain.
function viewRaft() {
  const q = BD.mode === 'lake' ? DV.pad : null; if (!q) { if (DV.raft) DV.raft.visible = false; return; }
  if (!DV.raft) {
    const r = 0.62, g = new THREE.RingGeometry(0.001, r, 30, 5, 0.2, TAU - 0.36), m = g.attributes.position, list = [];
    for (let k = 0; k < m.count; k++) { const u = Math.hypot(m.getX(k), m.getY(k)) / r, a = Math.atan2(m.getY(k), m.getX(k)); m.setZ(k, 0.1 * Math.pow(u, 7) + 0.006 * Math.cos(a * 11) * u); } g.computeVertexNormals(); const leaf = dvTint(g, '#3f7a34', '#86b04c', 0.3); leaf.rotateX(-Math.PI / 2); list.push(leaf);
    for (let k = 0; k < 15; k++) { const o = k < 9, f = new THREE.SphereGeometry(0.07, 5, 4); f.scale(0.5, 0.16, 1.35); f.translate(0, 0, 0.092); f.rotateX(o ? -0.45 : -1.0); f.rotateY(k * (o ? TAU / 9 : TAU / 6)); f.translate(-0.44, 0.05, 0.12); list.push(dvTint(f, o ? '#f0a8c4' : '#fbd9e4', '#fff4f6')); }
    DV.raft = new THREE.Mesh(dvJoin(list), dvMat('pad')); DV.raft.receiveShadow = true; DV.raft.renderOrder = 4;
  }
  const v = DV.raft, on = q.t >= 0.5; if (v.parent !== R.scene) R.scene.add(v); v.visible = true; v.position.set((on ? BD.x : q.x) / PX, on ? BD.z - 0.03 : 0, (on ? BD.y : q.y) / PX); v.rotation.set(0.03 * Math.sin(DV.t * 1.7), -q.t * 0.12, 0.03 * Math.cos(DV.t * 1.3));
}
function viewLamp(p) {
  const on = !!G.prog.found.lk_lamp && underWater() && !G.kart, L = WET.lamp.value, h = on ? dvHead(p) : null; L.w = on ? 0.4 + 0.85 * nightAmount() : 0; if (on) L.set(h.x + Math.cos(p.angle) * 0.35, h.y - 0.25, h.z + Math.sin(p.angle) * 0.35, L.w);
  if (on && (!DV.lampS || DV.lampS.parent !== R.world)) { DV.lampS = glow('#ffd890', 1.0, 0, 0, 0, R.world, 1); DV.lampS.material = DV.lampS.material.clone(); DV.lampS.renderOrder = 9; } if (!DV.lampS) return; DV.lampS.visible = on && !firstPerson(); if (on) { DV.lampS.position.set(L.x, L.y, L.z); DV.lampS.material.opacity = 0.35 + 0.45 * nightAmount(); }
}
// The body leans into the dive, from its middle, not from its feet.
function poseDiver(p, dt) {
  const v = R.hero; if (!v) return; v.userData.afloat = p.dive > 0.35; document.body.classList.toggle('under-water', !!DV.sub); const deep = p.depth >= SWIM_DEPTH && !G.kart, want = deep && p.dive > 0.1 ? clamp(DV.v * 0.42, -0.9, 1.0) : 0; DV.lean = (DV.lean || 0) + (want - (DV.lean || 0)) * Math.min(1, dt * 5); if (Math.abs(DV.lean) < 0.004) { if (DV.leant) { v.rotation.x = 0; DV.leant = false; } return; }
  DV.leant = true; v.rotation.order = 'YXZ'; v.rotation.x = DV.lean; const k = Math.sin(DV.lean) * 1.0, a = p.angle; v.position.x -= Math.cos(a) * k; v.position.z -= Math.sin(a) * k; v.position.y += 1 - Math.cos(DV.lean);
}
// The camera stays on the same side of the surface as the hero's head.
function dvCamera(cam) {
  const p = G.player; if (!p || G.kart || p.depth < SWIM_DEPTH) return; const x = cam.position.x, z = cam.position.z, wet = waterDepthAt(x * PX, z * PX) > 0.5;
  if (p.dive > 0.35) { if (wet) cam.position.y = clamp(cam.position.y, terrainY(x, z) + 0.18, -0.22); } else cam.position.y = Math.max(cam.position.y, 0.2);
}
// The look of everything while the camera is under water. Runs last, after updateLook has set the look of the air.
function diveLook(dt) {
  const u = POST.comp && POST.comp.uniforms; if (!u) return; const was = DV.k; DV.k = DV.sub ? 1 : 0;
  if (!DV.sub) { if (was) { R.sky.visible = true; FOGU.a[1] = DV.a1; u.gain.value.copy(DV.gain); u.lift.value.copy(DV.lift); u.saturation.value = DV.sat; LAND.seenFrom = null; } return; }
  if (!was) { DV.a1 = FOGU.a[1]; DV.gain = u.gain.value.clone(); DV.lift = u.lift.value.clone(); DV.sat = u.saturation.value; LAND.seenFrom = null; }
  const night = nightAmount(), cd = clamp(-R.camera.position.y / 6.5, 0, 1), lamp = G.prog.found.lk_lamp, pearls = pearlsFound() / 5, H = WET.haze.value.set('#2b9d9f').lerp(dvC.set('#08405a'), Math.pow(cd, 0.8)).multiplyScalar(1 - 0.62 * night); if (G.zones && lakeHere() && lakeHere().name === 'mirror') H.lerp(dvC.set('#6f9a70'), pearls * 0.22);
  WET.thick.value = (lamp ? 0.032 : 0.055) * (1 + 0.25 * cd); R.sky.visible = false; R.scene.background.copy(H); R.scene.fog.color.copy(H); R.scene.fog.near = 0.6; FOGU.a[0] = WET.thick.value; FOGU.a[1] = 0; FOGU.a[2] = 0.5 * (1 - 0.7 * night); FOGU.sunDir.set([0.22, 0.95, 0.2]); FOGU.sunCol.set([0.35, 0.75, 0.62]);
  FOGU.cloud[2] = 0; FOGU.cloud[3] = 0; R.sun.color.lerp(dvC.set('#7fe0cc'), 0.55); R.sun.intensity *= 0.78 - 0.34 * cd; R.hemi.color.lerp(dvC.set('#6fd8d0'), 0.6); R.hemi.groundColor.lerp(dvC.set('#2f6a5c'), 0.6); R.hemi.intensity *= 1.05 - 0.3 * cd; if (R.rim) R.rim.intensity *= 0.8;
  u.gain.value.set(DV.gain.x * 0.84, DV.gain.y * 0.91, DV.gain.z * 0.92); u.saturation.value = DV.sat * 1.08;
}

// ---------- Ten bubbles over the head ----------

function popBubble(i) { DV.pop.push(i); dvPlip(i < 3); }
function airView(p) {
  let el = $('air'); const max = airMax(), show = !G.kart && !G.cine && !G.dialogue && p.depth >= SWIM_DEPTH && (p.dive > 0.35 || p.breath < max - 0.05); if (!el) { if (!show) return; el = document.createElement('div'); el.id = 'air'; $('hud').appendChild(el); }
  if (el.childElementCount !== max) { el.innerHTML = '<i></i>'.repeat(max); DV.airKey = ''; } el.style.display = show ? '' : 'none';  if (p.depth > 1.35 && !underWater() && !G.dialogue && !G.cine) DV.idle += R.dt || 0; else DV.idle = 0; if (!show) return;
  const n = Math.ceil(p.breath - 0.001), low = n <= 3 && p.dive > 0.35, first = firstPerson(), W = window.innerWidth, H = window.innerHeight, h = dvHeadAt(), s = first ? null : project(h.x, h.y + 0.3, h.z), x = s ? clamp(s.x, 170, W - 170) : W / 2, y = s ? clamp(s.y - 26, 96, H - 190) : 104;
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const key = n + '|' + low + '|' + max + '|' + DV.pop.length; if (key === DV.airKey) return; DV.airKey = key;
  [...el.children].forEach((e, i) => { const a = ((i + 0.5) / max - 0.5) * 1.75, r = 128; e.style.left = (Math.sin(a) * r * (max > 10 ? 1.25 : 1)).toFixed(1) + 'px'; e.style.top = ((1 - Math.cos(a)) * r).toFixed(1) + 'px'; e.className = i < n ? (low ? 'low' : 'on') : DV.pop.includes(i) ? 'pop' : ''; }); DV.pop.length = 0;
}
// One line of help, until diving has been learnt; later only for somebody who is stuck. It is shown in the yellow line that says why you are slow (js/guide.js).
function diveHint() {
  const p = G.player, deep = p.depth > 1.35, sub = p.dive > 0.35;
  if (DV.ride) return `<kbd>${K(" ")}</kbd>: let go of the fish`; if (DV.out) return null;
  if (deep && !sub && DV.rest > 0) return 'Catching your breath ...';
  if (sub && G.nearPlace && p.breath > 3) return null;
  if (sub) return DV.dives > 3 || p.breath > 3 && p.breath < airMax() - 2.5 ? null : p.breath <= 3 ? `Let go of <kbd>${K(' ')}</kbd> to float up` : 'Look where you want to swim';
  if (!deep && held(' ')) return 'Too shallow to dive here: swim to the middle';
  return deep && (DV.dives < 3 || DV.idle > 5) ? `Hold <kbd>${K(' ')}</kbd> to dive` : 'Swimming: slower than on land';
}
