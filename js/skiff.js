// The Captain's patrol skiff on Glacius: borrow it, collect his five parking tickets, and keep away from the politest guards in
// the galaxy. Nothing here hurts, and nothing is ever lost.   prog.skiff = { tickets: { 0..4: 1 }, own, caught }

const SKIFF = { max: 700, boost: 900, step: 'g_brann', tickets: [[25, 118], [106, 43], [58, 56], [10, 59], [34, 33]], names: ['Roof of Glacius', 'Lab yard', 'Keeper\'s Lamp', 'Smuggler\'s Grotto', 'Middle of the lake'] };
const SK = { world: null };
const skiffState = () => G.prog.skiff || (G.prog.skiff = { tickets: {} });
const BRANN_SAYS = ['That is my skiff, friend. I can see you. I am waving.', 'Bring it back by supper and we will call it borrowing.', 'I have sent two units. They are very polite. Please be polite back.', 'You are in the bus lane. There has not been a bus for sixty years. It is still the bus lane.', 'I am not angry. I am filling in forms. That is worse.'];
const DASH = '#cfe6ff', brannSays = t => toast(`Brann: "${t}"`, CHARACTERS.brann.color, 5500);

function skiffClip(name, once, fade = 0.3) {
  if (!SK.mix || SK.clip === name) return; const c = THREE.AnimationClip.findByName(SK.clips, name); if (!c) return;
  const a = SK.mix.clipAction(c); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once; a.play(); if (SK.act && SK.act !== a) { if (fade) a.crossFadeFrom(SK.act, fade, false); else SK.act.stop(); } SK.act = a; SK.clip = name; SK.clipT = 0;
}
function loadSkiff() {
  if (SK.load || !window.SF_ASSETS || !SF_ASSETS.skiff || !THREE.GLTFLoader) return; SK.load = true;
  parseGlb('skiff').then(g => {
    const v = SK.view = new THREE.Group(); v.add(g.scene); v.rotation.order = 'YXZ'; SK.bones = {}; g.scene.traverse(o => { if (o.isBone) SK.bones[o.name] = o; if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const n = /(high|low|glass|cover)/.exec(o.name); if (n) SK[n[1]] = o; if (/Skiff_high/.test(o.name)) SK.mat = o.material; });
    if (SK.low && SK.high) SK.low.material = SK.high.material; if (SK.glass) SK.glass.castShadow = false; SK.mix = new THREE.AnimationMixer(g.scene); SK.clips = g.animations; const b = THREE.AnimationClip.findByName(SK.clips, 'beacon'); if (b) { SK.beacon = SK.mix.clipAction(b); }
    SK.jets = [-1, 1].map(s => jet(v, s * 0.34, 0.47, -1.8, 0.13, '#8ad8ff'));
    // The yoke comes ten centimetres out of the dash, to where the hands are. Its two leather handles, in its own space:
    const w = SK.bones.wheel; if (w) { v.updateMatrixWorld(true); const out = new THREE.Vector3(0, 0.487, -0.873), hub = new THREE.Vector3(0, 1.10, 0.11), up = new THREE.Vector3(0, 0.873, 0.487), inv = w.matrixWorld.clone().invert(), P = (x, y) => hub.clone().addScaledVector(up, y).setX(x);
      SK.grips = [-1, 1].map(s => [P(s * 0.166, 0.064).applyMatrix4(inv), P(s * 0.174, 0.108).sub(P(s * 0.158, 0.02)).normalize().transformDirection(inv)]); SK.wheelAt = w.position.clone(); const par = w.parent; SK.wheelOut = par.worldToLocal(w.getWorldPosition(new THREE.Vector3()).addScaledVector(out, 0.1)); SK.wheelLow = par.worldToLocal(w.getWorldPosition(new THREE.Vector3()).addScaledVector(out, 0.1).add(new THREE.Vector3(0, -0.05, -0.02))); }
    SF_ASSETS.skiff = null; SK.clip = ''; R.scene.add(v);
  }).catch(e => console.warn('The skiff could not be loaded.', e));
}
const skiffHere = () => G.planet.id === 'glacius' && stepFrom(SKIFF.step) && !G.prologue && !G.flight;
function skiffPad() { // six metres from the garage, where nothing else stands
  if (SK.pad) return SK.pad; const g = garagePos(), gx = g.x / PX, gz = g.y / PX, o = outpostOf('glacius'); let best = null, bs = 1e9; const folk = [...npcsHere().map(npcPos), crackSpot() && { x: crackSpot().x * PX, y: crackSpot().z * PX }].filter(Boolean);
  for (let r = 5; r < 13; r += 0.8) for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r; let n = Math.abs(r - 6) + Math.hypot(x - o.cx / PX, z - o.cy / PX) * 0.1; for (const [u, w] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.6], [0, -1.6], [1.2, 1.8], [-1.2, 1.8], [1.2, -1.8], [-1.2, -1.8]]) if (blockedAt((x + u) * PX, (z + w) * PX, 26)) n += 6; if (landD(x, z) > -2.4) n += 9; for (const f of folk) if (Math.hypot(f.x / PX - x, f.y / PX - z) < 3.2) n += 7; if (n < bs) { bs = n; best = { x, z }; } }
  let a = 0, far = -1; for (let k = 0; k < 16; k++) { const q = k / 16 * TAU; let d = 0; while (d < 700 && !blockedAt(best.x * PX + Math.cos(q) * d, best.z * PX + Math.sin(q) * d, 40)) d += 30; if (d > far) { far = d; a = q; } } best.h = a; return (SK.pad = best);
}
function borrowSkiff() {
  const p = G.player, st = skiffState(), P = SK.at; removeSkiffWall(); p.x = P.x * PX; p.y = P.z * PX; p.angle = P.h; startKart(Infinity, false, true); const k = G.kart; k.skiff = true; k.stones = []; k.heading = P.h; k.got = {}; SK.parked = false;
  const old = (MADE_IN[G.prog.equipped] ?? 9) < 5; Object.assign(SK, { flakes: 0, runT: old ? -20 : 0, awayT: 0, catchT: 0, hideT: 0, chase: false, drones: SK.drones || [], old, out: false }); G.prog.notes = G.prog.notes || {};
  if (!SK.bare) { SK.bare = true; skiffClip('uncover', true, 0); SK.heapT = SK.clipT = 0; if (SK.act) { SK.act.time = 0; SK.act.paused = false; } if (AUDIO.ctx && NATURE.out) hiss(1.6, 0.35, 'lowpass', 900, 260, 0.1, 0, 0.3); } else skiffClip('hover');
  if (AUDIO.ctx && NATURE.out) { voice('sine', 392, 392, 0.5, 0.12, 0.2, 0, 0.02); voice('sine', 523, 523, 0.9, 0.12, 0.45, 0, 0.02); }
  toast(st.own ? '"Good evening, friend. The Captain says hello."' : '"Good evening, Captain Brann. You look different today."', DASH, 5200);
  if (!st.told) { st.told = 1; setTimeout(() => { if (G.kart && G.kart.skiff) toast('Five of his parking tickets float around Glacius. Look for the pillars of light, then bring the skiff home', '#ffd98a', 7000); }, 5200); }
  saveGame();
}
function removeSkiffWall() { for (const c of SK.wall || []) for (const [, list] of colliderGrid) { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); } SK.wall = null; }
function parkSkiff(x, z, h) { SK.parked = true; SK.at = { x, z, h }; if (SK.bare) skiffClip('down', true); removeSkiffWall(); SK.wall = [-0.9, 0.9].map(s => ({ x: (x + Math.cos(h) * s) * PX, y: (z + Math.sin(h) * s) * PX, r: 34 })); for (const c of SK.wall) addCollider(c); keepOnLand(G.player); resolveCollision(G.player); hudSkiff(); }
function leaveSkiff(how) { // how: undefined (E), 'caught'
  const p = G.player, P = skiffPad(), st = skiffState(), k = G.kart, home = dist(p.x, p.y, P.x * PX, P.z * PX) < 260, n = Object.keys(k.got || {}).length, was = SK.chase; G.kart = null; p.dashCd = 0.3; SK.chase = false; SK.flakes = 0; for (const d of SK.drones) d.leave = true;
  if (how === 'caught') { delete st.at; st.caught = (st.caught || 0) + 1; cloudWhite(1, 0.5); const w = R.world; setTimeout(() => { if (R.world === w && G.running) { const s = freeSpot(P.x * PX + 90, P.z * PX + 60, 20) || { x: P.x * PX + 90, y: P.z * PX + 60 }; p.x = s.x; p.y = s.y; parkSkiff(P.x, P.z, P.h); R.cam.ready = false; brannSays('Thank you for flying with Glacius Security. Mind the step.'); } cloudWhite(0, 0.8); }, 650); saveGame(); return; }
  const s = freeSpot(p.x + Math.cos(p.angle + 1.57) * 80, p.y + Math.sin(p.angle + 1.57) * 80, 18); 
  if (home) {
    parkSkiff(P.x, P.z, P.h); if (n >= 5 && !st.own) { st.own = true; G.prog.gold += 500; brannSays('Keep it. The paperwork to take it back is longer than my career.'); banner('The skiff is yours', 'With a second seat, for somebody small'); sfx('level'); scoreCue('victory', { soft: true }); } else brannSays(was || n ? 'Parked straight. I am almost impressed.' : 'You sat in it. Everybody sits in it.');
    delete st.at;
  } else { st.at = { x: +(p.x / PX).toFixed(1), z: +(p.y / PX).toFixed(1), h: +k.heading.toFixed(2) }; parkSkiff(st.at.x, st.at.z, st.at.h); toast('"I will wait here. I have nowhere to be."', DASH, 4000); }
  if (s) { p.x = s.x; p.y = s.y; } sfx('ui'); saveGame();
}
function takeTicket(i) {
  const st = skiffState(), k = G.kart; k.got[i] = 1; const n = Object.keys(k.got).length, first = !st.tickets[i]; st.tickets[i] = 1; if (first) G.prog.gold += 100; const T = SKIFF.tickets[i]; burst(T[0] * PX, T[1] * PX, '#ffe2a0', 30, 1.4); sfx('pickup'); if (AUDIO.ctx && NATURE.out) for (let j = 0; j < 3; j++) voice('sine', 660 * Math.pow(1.26, j), 660 * Math.pow(1.26, j), 0.35, 0.12, j * 0.09, 0, 0.01);
  toast(`Parking ticket: ${SKIFF.names[i]} (${n}/5)${first ? '  +100 credits' : ''}`, '#ffd98a', 4200); if (SK.chase || SK.out) addFlake(); if (n === 5) setTimeout(() => { if (G.kart && G.kart.skiff) toast('All five. Now park it at home, straight', '#ffd98a', 6000); }, 2200); saveGame();
}
function addFlake() { if (SK.flakes >= 5) return; SK.flakes++; SK.runT = 0; brannSays(BRANN_SAYS[SK.flakes - 1]); chime(); hudSkiff(); }
function chime() { if (!AUDIO.ctx || !NATURE.out) return; voice('sine', 880, 880, 0.32, 0.1, 0, 0, 0.01); voice('sine', 698, 698, 0.5, 0.1, 0.34, 0, 0.01); }

function loseGuards(text, col) { if (!SK.chase) return; SK.chase = false; SK.flakes = 0; SK.runT = -6; SK.catchT = 0; for (const d of SK.drones) d.leave = true; if (text) toast(text, col || DASH, 5000); hudSkiff(); }
const DRONES_AT = [0, 2, 2, 3, 3, 4];
function makeGuard() {
  const v = makeDrone({ color: '#f2f1ea', eye: '#bfe8ff' }), b = v.userData.body; mesh(cyl(0.262, 0.262, 0.075, 16), mat('#1c3552'), 0, 0.03, 0, b); for (const s of [-1, 1]) mesh(sphere(0.045, 8, 6), neon(s < 0 ? '#8ad8ff' : '#ffb45a'), s * 0.12, 0.2, 0, b); mesh(box(0.2, 0.13, 0.015), mat('#fbf7e8'), 0, -0.2, 0.2, b); const coat = new THREE.MeshStandardMaterial({ color: '#f6f5ee', roughness: 0.42, metalness: 0, emissive: '#8fa4b8', emissiveIntensity: 0.35 }); b.children.slice(0, 2).forEach(o => { o.material = coat; }); v.scale.setScalar(1.55); R.scene.add(v);
  return { v, x: 0, y: 0, vx: 0, vy: 0, a: 0, z: 9 };
}
function stepSkiff(dt) {
  if (SK.world !== R.world) { SK.world = R.world; SK.pad = null; SK.at = null; SK.wall = null; SK.parked = false; SK.chase = false; SK.flakes = 0; SK.bare = !!(G.prog.skiff && G.prog.skiff.own); SK.clip = ''; for (const d of SK.drones || []) R.scene.remove(d.v); SK.drones = []; for (const t of SK.rings || []) if (t.parent) t.parent.remove(t); SK.rings = null; hudSkiff(); }
  if (!skiffHere()) return; const p = G.player, riding = !!(G.kart && G.kart.skiff), st = skiffState();
  if (!SK.at) { const P = st.at || skiffPad(); parkSkiff(P.x, P.z, P.h); }
  if (!riding) {
    if (SK.parked && !G.kart && !G.cine && !G.dialogue && SK.view && dist(p.x, p.y, SK.at.x * PX, SK.at.z * PX) < 122 && !(G.combatT > 0) && !G.enemies.some(e => e.storyBoss && !e.dead)) G.nearPlace = { kind: 'odd', text: st.own ? 'take your skiff out' : 'borrow the Captain\'s skiff', use: borrowSkiff };
  } else {
    const k = G.kart, x = p.x / PX, z = p.y / PX, base = dist(p.x, p.y, SK.at.x * PX, SK.at.z * PX);
    SKIFF.tickets.forEach((t, i) => { if (!k.got[i] && Math.hypot(t[0] - x, t[1] - z) < 2.3) takeTicket(i); });
    if (base > 800) SK.out = true; const lake = onIce(p.x, p.y), cave = inCave(x, z);
    if (SK.out && !SK.chase && !lake && !cave) { SK.runT += dt; if (SK.runT > 20) { SK.chase = true; SK.runT = 0; if (SK.old) { SK.old = false; toast('"Driver not in database. Assuming museum tour."', DASH, 5000); } addFlake(); } }
    if (SK.chase) {
      SK.runT += dt; if (SK.runT > 30) addFlake(); SK.hideT = lake || cave ? SK.hideT + dt : 0;
      if (SK.hideT > (cave ? 2.5 : 0.8)) { loseGuards(cave ? '"Units wait outside. Units do not like roofs."' : '"Unit declines. Something is looking at us."'); SK.hideT = 0; }
    }
    if (Math.random() < dt / 11 && AUDIO.ctx && NATURE.out && !(G.combatT > 0)) whale();
    hudSkiff();
  }
  updateGuards(dt, riding);
}
function whale() { const f = rand(150, 230); voice('sine', f, f * rand(1.5, 2.1), 2.6, 0.09, 0, rand(-0.4, 0.4), 0.7); voice('sine', f * 2.02, f * 3, 2.2, 0.03, 0.3, 0, 0.8); voice('sine', 98, 98, 5, 0.07, 0, 0, 1.6); voice('sine', 147, 146, 5, 0.05, 0.4, 0, 1.8); }
function updateGuards(dt, riding) {
  const p = G.player, want = SK.chase ? DRONES_AT[SK.flakes] : 0; let live = SK.drones.filter(d => !d.leave).length, near = 0;
  while (riding && live < want) { const d = makeGuard(), a = p.angle + Math.PI + rand(-0.7, 0.7); d.x = p.x + Math.cos(a) * 1100; d.y = p.y + Math.sin(a) * 1100; d.slot = SK.drones.length; SK.drones.push(d); live++; chime(); }
  SK.drones.forEach((d, i) => {
    if (d.leave) { d.t = (d.t || 0) + dt; d.z += dt * 5; d.x += Math.cos(d.a + 2.4) * 500 * dt; d.y += Math.sin(d.a + 2.4) * 500 * dt; if (d.t > 2.6) { R.scene.remove(d.v); d.gone = true; } }
    else {
      const sp = 610 + SK.flakes * 32, sa = p.angle + (i % 2 ? 1 : -1) * (0.9 + (i >> 1) * 1.15), ahead = SK.flakes > 3 ? 90 : 20, tx = p.x + Math.cos(p.angle) * ahead + Math.cos(sa) * 62, ty = p.y + Math.sin(p.angle) * ahead + Math.sin(sa) * 62, dd = dist(d.x, d.y, tx, ty) || 1, v = Math.min(sp, dd * 3.2), g = Math.min(1, dt * 2.6);
      d.vx += ((tx - d.x) / dd * v - d.vx) * g; d.vy += ((ty - d.y) / dd * v - d.vy) * g; d.x += d.vx * dt; d.y += d.vy * dt; d.a = lerpAngle(d.a, Math.atan2(p.y - d.y, p.x - d.x), Math.min(1, dt * 5)); d.z += ((dd < 200 ? 1.35 : 4.2) + Math.sin(G.time * 3 + i * 2) * 0.12 - d.z) * Math.min(1, dt * 2.2);
      if (dist(d.x, d.y, p.x, p.y) < 118) near++; if (Math.random() < dt * 0.12) chime();
    }
  });
  SK.drones = SK.drones.filter(d => !d.gone); SK.near = near;
  if (riding && near >= 3) { SK.catchT += dt; if (SK.catchT > 2) { sfx('ui'); leaveSkiff('caught'); } } else SK.catchT = Math.max(0, (SK.catchT || 0) - dt * 1.5);
}

// ---------- Drawn every frame ----------
function viewSkiff(dt) {
  if (skiffHere() && !SK.load && !G.title) loadSkiff(); const v = SK.view, on = skiffHere() && !!SK.at && !G.title && !G.cine; for (const d of SK.drones || []) { d.v.visible = on && !G.cine; d.v.position.set(d.x / PX, d.z, d.y / PX); d.v.rotation.y = Math.PI / 2 - d.a; d.v.rotation.x = clamp(Math.hypot(d.vx, d.vy) / 2600, 0, 0.3); for (const r of d.v.userData.rotors) r.rotation.y += dt * 34; }
  const ride = G.kart && G.kart.skiff; ticketsView(ride, dt); if (!v) return; if (v.parent !== R.scene) R.scene.add(v); v.visible = on; if (!on) return;
  if (!ride) { v.position.set(SK.at.x, 0, SK.at.z); v.rotation.set(0, Math.PI / 2 - SK.at.h, 0); if (SK.mat) SK.mat.emissiveIntensity += ((SK.clip === 'down' ? 0 : SK.bare ? 0.6 : 0) - SK.mat.emissiveIntensity) * Math.min(1, dt * 1.4); if (!SK.clip) { if (SK.bare) skiffClip('down', true, 0); else { skiffClip('uncover', true, 0); } } if (!SK.bare && SK.act) { SK.act.time = 0; SK.act.paused = true; } }
  SK.clipT = (SK.clipT || 0) + dt; SK.mix.update(dt); if (SK.clip === 'uncover' && SK.bare && SK.act) SK.act.paused = false;
  SK.heapT = SK.bare ? (SK.heapT || 0) + dt : 0; if (SK.cover) SK.cover.visible = !SK.bare || SK.heapT < 1.95 && !(G.prog.skiff && G.prog.skiff.own); const c = R.camera.position, far = Math.hypot(c.x - v.position.x, c.z - v.position.z) > 18; SK.high.visible = !far; SK.low.visible = far;
  const own = !!(G.prog.skiff && G.prog.skiff.own); if (SK.bones.seat2) { SK.bones.seat2.scale.setScalar(own ? 1 : 0.001); SK.bones.forms.scale.setScalar(own ? 0.001 : 1); } for (const j of SK.jets) j.visible = !!ride;
}
function syncSkiff(u) { // called instead of the kart's own pose while driving
  const p = G.player, k = G.kart, v = SK.view; if (R.kart) R.kart.visible = false; const st = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0), ez = Math.min(1, R.dt * 6), q = clamp(k.speed / SKIFF.max, -1, 1.4); k.lean = (k.lean || 0) + (st * q * (k.drift > 0 ? 0.24 : 0.13) - (k.lean || 0)) * ez; k.slip = (k.slip || 0) + ((k.drift > 0 ? st * 0.5 : st * q * 0.16) - (k.slip || 0)) * ez; const bob = Math.sin(G.time * 2.1) * 0.03, yaw = Math.PI / 2 - k.heading - k.slip;
  if (v) { v.position.set(p.x / PX, 0.04 + bob, p.y / PX); v.rotation.set(-0.05 * q, yaw, k.lean); if (!(SK.clip === 'uncover' && SK.clipT < 2)) skiffClip(q > 0.35 ? 'drive' : 'hover'); if (SK.mat) SK.mat.emissiveIntensity += (2 - SK.mat.emissiveIntensity) * ez; if (SK.bones.wheel) { SK.wheelA = (SK.wheelA || 0) + (st * 0.52 - (SK.wheelA || 0)) * ez; SK.bones.wheel.rotation.y = SK.wheelA; SK.bones.wheel.position.copy(SK.wheelOut).lerp(SK.wheelLow, columnDrop(R.hero) / 0.05); } for (const j of SK.jets) { const f = 0.3 + Math.abs(q) * 0.9 + (k.boostT > 0 ? 1 : 0); j.scale.set(0.11 + f * 0.03, 0.11 + f * 0.03, f * (0.9 + Math.random() * 0.25)); } }
  R.hero.rotation.set(-0.05 * q, yaw, k.lean, 'YXZ'); R.hero.position.set(p.x / PX - Math.sin(yaw) * 0.03, 0.34 + bob, p.y / PX - Math.cos(yaw) * 0.03); if (u.kind === 'human') { drivePose(R.hero, G.time, (SK.wheelA || 0) / 0.52); if (v && SK.grips) { v.updateMatrixWorld(true); holdWheel(R.hero, SK.bones.wheel, SK.grips); } } R.weapon.visible = false; if (R.weapon2) R.weapon2.visible = false; R.hero.visible = true;
  if (R.dt > 0 && Math.abs(q) > 0.3 && Math.random() < Math.abs(q)) for (const s of [-1, 1]) puff(p.x - Math.cos(k.heading) * 66 - Math.sin(k.heading) * 26 * s, p.y - Math.sin(k.heading) * 66 + Math.cos(k.heading) * 26 * s, '#f2f8ff', 0.22);
}
function ticketsView(ride, dt) {
  if (!ride) { if (SK.rings) for (const t of SK.rings) t.visible = false; return; }
  if (!SK.rings) SK.rings = SKIFF.tickets.map(([x, z]) => { const g = new THREE.Group(), y = 1.35; const ring = mesh(geo('ticket-ring', () => new THREE.TorusGeometry(0.95, 0.045, 8, 48)), neon('#ffc46a'), 0, y, 0, g), card = mesh(geo('ticket', () => new THREE.BoxGeometry(0.62, 0.86, 0.03)), new THREE.MeshStandardMaterial({ map: ticketPicture(), emissive: '#fff', emissiveMap: ticketPicture(), emissiveIntensity: 0.35, roughness: 0.8 }), 0, y, 0, g); jet(g, 0, 0.2, 0, 0.5, '#ffb84a').rotation.x = Math.PI / 2; const J = g.children[g.children.length - 1]; J.scale.set(0.5, 0.5, 26); glow('#ffb84a', 3, 0, y, 0, g, 0.4); g.position.set(x, 0, z); g.userData = { ring, card }; R.world.add(g); return g; });
  SK.rings.forEach((t, i) => { t.visible = !G.kart.got[i]; t.userData.ring.rotation.y = G.time * 1.2; t.userData.card.rotation.y = Math.sin(G.time * 1.1 + i) * 0.7; void dt; });
}
function ticketPicture() { if (SK.pic) return SK.pic; const c = document.createElement('canvas'); c.width = 128; c.height = 176; const g = c.getContext('2d'); g.fillStyle = '#fbf6e4'; g.fillRect(0, 0, 128, 176); g.fillStyle = '#1c3552'; g.fillRect(0, 0, 128, 40); g.fillStyle = '#fff'; g.font = '700 17px sans-serif'; g.textAlign = 'center'; g.fillText('GLACIUS', 64, 19); g.font = '600 13px sans-serif'; g.fillText('PARKING', 64, 34); g.fillStyle = '#8a8f98'; for (let i = 0; i < 6; i++) g.fillRect(16, 56 + i * 14, i % 3 === 2 ? 60 : 96, 4); g.strokeStyle = '#c0392b'; g.lineWidth = 4; g.save(); g.translate(70, 146); g.rotate(-0.2); g.strokeRect(-42, -14, 84, 28); g.fillStyle = '#c0392b'; g.font = '700 16px sans-serif'; g.fillText('POLITE', 0, 6); g.restore(); const t = SK.pic = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
function hudSkiff() {
  let el = document.getElementById('skiff-hud'); const on = !!(G.kart && G.kart.skiff) && !G.cine; if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'skiff-hud'; el.innerHTML = '<div class="sk-name">Brann\'s patience</div><div class="sk-row"></div><div class="sk-sub"></div>'; document.getElementById('hud').appendChild(el); }
  const key = on ? `${SK.flakes}|${Object.keys(G.kart.got).length}|${SK.near >= 3 ? 1 : 0}` : ''; if (el.dataset.k === key) return; el.dataset.k = key; el.style.display = on ? '' : 'none'; if (!on) return; el.classList.toggle('hot', SK.near >= 3);
  el.children[1].innerHTML = [0, 1, 2, 3, 4].map(i => `<svg viewBox="-12 -12 24 24" class="${i < SK.flakes ? 'gone' : ''}"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0-10V10M0-6l-3-3M0-6l3-3M0 6l-3 3M0 6l3 3"/>`).join('')}</g></svg>`).join('');
  el.children[2].textContent = SK.near >= 3 ? 'They are holding on to you: shake them off' : `Tickets ${Object.keys(G.kart.got).length}/5  ·  Glacius Calm: whale song and traffic news. There is no traffic.`;
}
