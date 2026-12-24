// The fuse thief: a small round creature of frost-white fur that lives on old electricity. It has been eating the lights of
// Glacius Base. Meet it three times, offer it something made of real iron, and it follows you. It stuns what comes too close,
// wakes sleeping machines, finds what you walk past, and likes to be stroked. It cannot be hurt and cannot be lost.
// On other worlds it climbs out of the crack by your ship, or out of the ship itself. In a fight: js/friends.js.
//   prog.buddy = { zap: 0 unknown, 1 heard, 2 seen once, 3 seen twice, 4 with you, met: { planet: 1 }, nose: { sector: 1 } }

const BUDDY_AT = [null, [110, 87], [110, 68], [126.6, 70.6]]; // where it sits: the junction box, the dead lamp, the ice pipes
const BD = { mode: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, a: 0, charge: 0, clip: '', tail: 1, fluff: 1, glow: 1, rest: 0, idle: 0 };
const buddyState = () => G.prog.buddy || (G.prog.buddy = { zap: 0 });
const buddyHere = () => !!G.prog && buddyState().zap === 4 && !!G.planet && !G.prologue && (!stepFrom('p_light') || stepFrom('p_point') && storyFlag('zapOut') || stepFrom('h_lumen')); // it goes where you go; in the crash it was asleep in the hold
const buddyWarns = () => buddyHere() && G.enemies.some(e => e.storyBoss && !e.dead);

// ---------- What it looks like ----------

function loadBuddy() {
  if (BD.load) return; BD.load = true;
  if (!window.SF_ASSETS || !SF_ASSETS.zapachou || !THREE.GLTFLoader) return;
  parseGlb('zapachou').then(g => {
    const v = BD.view = new THREE.Group(), s = g.scene; s.scale.setScalar(1.4); v.add(s); 
    BD.body = new ZapBody(s); stepAside(v, false, 0.8); // js/zapbody.js: fur, eyes, freckles, soot
    s.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; BD[o.name.includes('low') ? 'low' : 'high'] = o; } });
    BD.mix = new THREE.AnimationMixer(s); BD.clips = g.animations; v.visible = false; R.scene.add(v);
    BD.light = glow('#9dffd8', 1.2, 0, 0.3, 0, v, 0);
  }).catch(e => console.warn('The small one could not be loaded.', e));
}
function buddyClip(name, once) {
  if (!BD.mix || (BD.clip === name && !once)) return; const c = THREE.AnimationClip.findByName(BD.clips, name); if (!c) return;
  const a = BD.mix.clipAction(c); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once; a.setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  if (BD.act && BD.act !== a) a.crossFadeFrom(BD.act, 0.16, false); BD.act = a; BD.clip = name; BD.once = once ? c.duration : 0;
}
function viewBuddy(dt) {
  if (R.dimT) { const k = 1 - (performance.now() - R.dimT) / 700, e = lookOf(G.planet).exp || 0.92; R.renderer.toneMappingExposure = e * (1 - Math.max(0, k) * R.dimK); if (k <= 0) R.dimT = 0; }
  const st = buddyState(), here = BD.mode && BD.planet === G.planet.id;
  if (here && !BD.load) loadBuddy();
  viewStrikes(dt); const v = BD.view; if (!v) return; if (v.parent !== R.scene) R.scene.add(v);
  v.visible = here && BD.mode !== 'gone'; if (!v.visible) return;
  const x = BD.x / PX, z = BD.y / PX; v.position.set(x, BD.z, z); v.rotation.y = BD.a; // the ground lifts everything that stands on it (js/world.js)
  const d = Math.hypot(R.camera.position.x - x, R.camera.position.z - z, R.camera.position.y - terrainY(x, z)); if (BD.high && BD.low) { BD.high.visible = d < 6.5 * gfxLevel().near; BD.low.visible = !BD.high.visible; } if (d > 45) { v.visible = false; return; }
  if (BD.act && (BD.clip === 'walk' || BD.clip === 'run')) BD.act.timeScale = clamp(BD.speed / PX / (1.4 * (BD.clip === 'run' ? ZapBody.PACE.run : ZapBody.PACE.walk)), 0.6, 2.6);
  if (BD.once) { BD.once -= dt; if (BD.once <= 0) { BD.once = 0; BD.clip = ''; } }
  if (LIVE.on && !BD.once && (!BD.clip || BD.clip === 'walk' || BD.clip === 'run')) buddyClip('idle'); // nobody walks on the spot while somebody speaks
  BD.mix.update(dt);
  const k = Math.min(1, dt * 1.5); BD.tail += ((BD.want || 1) - BD.tail) * k; BD.fluff += (1 - BD.fluff) * dt * 0.35; BD.glow += (1 - BD.glow) * Math.min(1, dt * 2.5);
  if (st.zap === 4 && zapLevel() === 3 && Math.random() < dt * 9) { const a = viewTime() * 1.6 + (Math.random() < 0.5 ? 0 : Math.PI); sparks(BD.x + Math.cos(a) * 26, BD.y + Math.sin(a) * 26, '#a8ffe0', 1, 0.45, 0, 0, 0.2); }
  // Black from the hold, until it has had enough of it.
  if (BD.soot > 0) { BD.sootT = (BD.sootT ?? 24) - dt; if (BD.sootT <= 0 && BD.clip !== 'shake' && !(G.combatT > 0) && BD.speed < 14) buddyClip('shake', true); if (BD.clip === 'shake' && BD.once < 1.2) { BD.soot = Math.max(0, BD.soot - dt * 1.1); if (Math.random() < dt * 40) puff(BD.x + rand(-26, 26), BD.y + rand(-26, 26), '#2e282a', 0.4); if (!BD.soot) { BD.sootT = null; mrrp(1); } } }
  const b = BD.body; b.puff = clamp(BD.fluff, 1, 1.7); b.tail = clamp(BD.tail, 1, 2.4); b.level = zapLevel(); b.glow = BD.glow; b.soot = clamp(BD.soot || 0, 0, 1); b.charge(st.zap === 4 ? BD.charge : 0.28);
  const says = speakerAt('zapachou'), eye = G.cine ? R.camera.position : says ? napE.set(says.x, says.up, says.z) : BD.zapT || FR.aim.zap ? null : d < 9 ? napE.set(G.player.x / PX, 1.5 + terrainY(G.player.x / PX, G.player.y / PX), G.player.y / PX) : null; b.look(BD.clip === 'sleep' || BD.mode === 'flee' ? null : eye, 0.9); b.sad = st.zap === 4 && !G.cine && G.player.hp < maxHp() * 0.25 ? 0.8 : 0; b.update(dt);
  BD.light.material.opacity = clamp((BD.glow - 1) * 0.18, 0, 0.5);
}

// ---------- What it says: no words ----------

function mrrp(k = 1, up = 1) { if (!AUDIO.ctx || !NATURE.out) return; for (let i = 0; i < 5; i++) voice('triangle', 520 * up * (1 + i * 0.13), 560 * up * (1 + i * 0.13), 0.05, 0.07 * k, i * 0.038, 0, 0.006); voice('sine', 900 * up, 1500 * up, 0.12, 0.06 * k, 0.19, 0, 0.01); hiss(0.03, 0.12 * k, 'highpass', 4200, 5200, 0.3, 0, 1); }
function yelp() { if (AUDIO.ctx && NATURE.out) { voice('triangle', 1300, 2100, 0.09, 0.11, 0, 0, 0.004); voice('triangle', 1900, 1200, 0.12, 0.08, 0.1, 0, 0.004); hiss(0.05, 0.1, 'highpass', 4500, 5200, 0.05, 0, 1); } }
function purr() { if (AUDIO.ctx && NATURE.out) for (let i = 0; i < 40; i++) { voice('sawtooth', 62 + Math.sin(i * 0.4) * 5, 58, 0.035, 0.055 * Math.sin(i / 40 * Math.PI), i * 0.045, 0, 0.004); if (i % 9 === 4) hiss(0.02, 0.04, 'highpass', 5000, 5600, i * 0.045, 0, 1); } }
function sparkAt(x, y, h, big = 1) {
  if (AUDIO.ctx && NATURE.out) { hiss(0.16, 0.4 * big, 'highpass', 2600, 6500, 0, 0, 0.8); voice('sawtooth', 1900, 140, 0.16, 0.12 * big, 0, 0, 0.002); hiss(0.3, 0.12 * big, 'bandpass', 5200, 1800, 0.05, 0, 2); }
  BD.tail = 1.9; BD.glow = 4; burst(x, y, '#c8ffe8', Math.round(18 * big), h); 
}
function arc(x1, y1, x2, y2) { // a small crooked bolt
  let ax = x1, ay = y1; const n = 5, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
  for (let i = 1; i <= n; i++) { const k = i / n, o = i === n ? 0 : (Math.random() - 0.5) * 34, bx = x1 + dx * k - dy / l * o, by = y1 + dy * k + dx / l * o; G.beams.push({ x1: ax, y1: ay, x2: bx, y2: by, life: 0.16, max: 0.16, color: '#a8ffe0' }); ax = bx; ay = by; }
}

// ---------- What it does ----------

function buddyTo(mode, x, y) { Object.assign(BD, { mode, x, y, z: 0, vx: 0, vy: 0, planet: G.planet.id, speed: 0, want: 1, t: 0, lead: null, clip: BD.clip === 'gone' ? '' : BD.clip }); }
function stepBuddy(dt) {
  const st = buddyState(), id = G.planet.id, p = G.player, px = p.x / PX, pz = p.y / PX;
  if (BD.planet !== id || BD.world !== R.world) { BD.world = R.world; BD.mode = ''; BD.planet = id; BD.arrive = 0; BD.hint = 0; BD.dip = 0; }
  if (G.cine || G.dialogue || G.prologue || friendsBusy(BD.mode)) return;
  if (id === 'glacius' && st.zap < 4) meetBuddy(st, dt, px, pz);
  if (st.zap === 4 && buddyHere() && !BD.mode) {
    if (id === 'glacius') buddyTo('follow', p.x - 60, p.y + 40);
    else if (onRoad()) { if ((BD.arrive += dt) > 1.5 && !CV.fly && !CV.hold && !p.over) buddyTo('follow', p.x - 60, p.y + 10); } // it was asleep in the cart shed of the convoy
    else if (!ODD.crack || !(crackWidth(id) > 0)) { if ((BD.arrive += dt) > 1.2) { const s = shipPos(), near = dist(p.x, p.y, s.x, s.y) < 700 && (!unarmed() || tiedHands()), a = Math.atan2(p.y - s.y, p.x - s.x); if (near) { buddyTo('follow', s.x + Math.cos(a) * 130, s.y + Math.sin(a) * 130); mrrp(1.2); burst(BD.x, BD.y, '#c8ffe8', 14, 0.5); } else buddyTo('follow', p.x - Math.cos(p.angle) * 70, p.y - Math.sin(p.angle) * 70); } }
    else if (ODD.crack && (BD.arrive += dt) > 1 && Math.hypot(px - ODD.crack.position.x, pz - ODD.crack.position.z) < 16) { const c = ODD.crack.position; buddyTo('follow', c.x * PX, c.z * PX); BD.fluff = 1.3; burst(BD.x, BD.y, '#eef8ff', 24, 0.6); mrrp(1.4); buddyClip('happy', true); if (!(st.met || (st.met = {}))[id]) { st.met[id] = 1; toast('Somebody small climbs out of the crack, shakes off the snow and runs to your boots.', '#c8ffe8', 6500); saveGame(); } }
    else if (BD.arrive > 1 && Math.hypot(px - ODD.crack.position.x, pz - ODD.crack.position.z) > 40) buddyTo('follow', p.x - 60, p.y + 40);
  }
  if (!BD.mode) return;
  if (BD.mode === 'flee') { BD.t += dt; BD.x += BD.vx * dt; BD.y += BD.vy * dt; BD.speed = 300; buddyClip('run'); if (Math.random() < dt * 14) puff(BD.x, BD.y, '#eef6ff', 0.1); if (BD.t > 1.5) { burst(BD.x, BD.y, '#eef6ff', 18, 0.4); BD.mode = ''; } return; }
  if (BD.mode === 'nap') { napOnDragon(dt, p, st); return; }
  if (BD.mode === 'follow' && DG.mode === 'sleep' && DG.t > 3 && stepPast('h_lumen') && !G.kart && !(G.combatT > 0) && !(BD.call > 0) && BD.boltT <= 0 && Math.hypot(px - DG.x, pz - DG.z) < 15) { BD.mode = 'nap'; BD.nap = 0; BD.nx = BD.x; BD.ny = BD.y; }
  if (BD.mode === 'follow') followHero(dt, p, st);
}
// It has found the warmest bed there is: on the back of the sleeping dragon.
const napP = new THREE.Vector3(), napE = new THREE.Vector3(), v3zap = new THREE.Vector3();
function napOnDragon(dt, p, st) {
  const v = DG.view, b = v && (v.getObjectByName('chest') || v); if (DG.mode !== 'sleep' || !b || G.combatT > 0 || BD.call > 0 || G.kart || dist(p.x, p.y, DG.x * PX, DG.z * PX) > 19 * PX) { BD.mode = 'follow'; BD.z = 0; BD.vx = BD.vy = 0; const s = freeSpot(DG.x * PX + (p.x > DG.x * PX ? 150 : -150), DG.z * PX, 20); if (s) { BD.x = s.x; BD.y = s.y; } mrrp(1); return; }
  b.getWorldPosition(napP); BD.nap += dt; const k = clamp((BD.nap - 0.2) / 1.1, 0, 1), top = napP.y - hillAt(napP.x, napP.z) + 0.62 * kilnSize(); BD.x = mix(BD.nx, napP.x * PX, k); BD.y = mix(BD.ny, napP.z * PX, k); BD.z = top * k + Math.sin(k * Math.PI) * 1.3; BD.speed = k < 1 ? 300 : 0;
  if (k < 1) { buddyClip('run'); BD.a = Math.atan2(napP.x * PX - BD.nx, napP.z * PX - BD.ny); } else { buddyClip('sleep'); if (!st.nap && BD.nap > 3) { st.nap = 1; remark(['aria', 'Look. The small one has found the warmest bed on Haven.']); saveGame(); } }
}
// Three meetings, and then a friend.
function meetBuddy(st, dt, px, pz) {
  const danger = G.combatT > 0;
  if (!st.zap && stepFrom('g_lab') && !danger && G.prog.anom.date && Math.hypot(px - CITY.x, pz - CITY.z) < 22) { // the lights go down, twice, and something hums
    if ((BD.dip += dt) > 6) { st.zap = 1; blackout(); setTimeout(() => { if (G.running) toast('Something is eating the lights of Glacius Base.', '#c8ffe8', 6000); }, 1900); saveGame(); }
    return;
  }
  if (!st.zap && stepFrom('g_free')) st.zap = 1;
  if (st.zap < 1) return;
  let spot = BUDDY_AT[st.zap]; if (st.zap === 3 && stepIs('g_pylons')) { const q = activationPoints().find(o => !o.done); if (q && Math.hypot(px - spot[0], pz - spot[1]) > 30) spot = [q.x / PX + 1.6, q.y / PX + 1.6]; }
  if (st.zap < 3 && stepIs('g_pylons') && Math.hypot(px - LAKE.x, pz - LAKE.z) < 40) { st.zap = 3; return; }
  const d = Math.hypot(px - spot[0], pz - spot[1]);
  if (BD.mode === 'perch' && (BD.px !== spot[0] || BD.pz !== spot[1])) BD.mode = '';
  if (!BD.mode && d < 60 && (st.zap === 3 || d > 16)) { buddyTo('perch', spot[0] * PX, spot[1] * PX); BD.px = spot[0]; BD.pz = spot[1]; BD.z = st.zap === 1 ? 0.62 : 0; BD.a = Math.random() * TAU; perchProp(st.zap, spot); }
  if (BD.mode !== 'perch') return;
  if (st.zap < 3) {
    buddyClip(st.zap === 1 ? 'act' : 'sleep'); if (st.zap === 1 && Math.random() < dt * 1.5) { BD.glow = 2.5; burst(BD.x, BD.y, '#c8ffe8', 4, 1); }
    const bright = MADE_IN[G.prog.equipped] === 5, see = bright ? 19 : 13;
    if (d < see && clearLine(G.player.x, G.player.y, BD.x, BD.y)) { // seen
      const a = Math.atan2(BD.y - G.player.y, BD.x - G.player.x); BD.a = Math.atan2(G.player.x - BD.x, G.player.y - BD.y); BD.fluff = 1.35; buddyClip('startle', true); yelp(); BD.mode = 'look'; const n = st.zap;
      if (n === 1) toast('Small. Guilty. Very fluffy.', '#fff', 5500, true); else if (bright) toast('It ran. Something about the hum of this thing.', '#fff', 5500, true); else toast('ARIA: It is not afraid of you. It is afraid of what troopers carry.', CHARACTERS.aria.color, 6000);
      setTimeout(() => { if (BD.mode === 'look') { let b = a; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) if (walkLine(BD.x, BD.y, BD.x + Math.cos(a + o) * 420, BD.y + Math.sin(a + o) * 420)) { b = a + o; break; } BD.mode = 'flee'; BD.t = 0; BD.z = 0; BD.vx = Math.cos(b) * 290; BD.vy = Math.sin(b) * 290; BD.a = Math.atan2(BD.vx, BD.vy); st.zap = n + 1; saveGame(); } }, 900);
    }
    return;
  }
  // The third time it does not run. It wants to know what you are holding.
  buddyClip('idle'); const w = WEAPONS[G.prog.equipped], old = RIFT_NEEDS.older(G.prog.equipped) && !isRanged(w) || G.prog.equipped === 'scrap_spear'; BD.a = lerpAngle(BD.a, Math.atan2(G.player.x - BD.x, G.player.y - BD.y), Math.min(1, dt * 4));
  if (d < 12 && Math.random() < dt * 0.35) mrrp(0.6);
  if (d < 4.6 && !danger) { if (old) { if (!G.nearPlace) G.nearPlace = { kind: 'odd', text: `hold out your ${w.name}`, use: () => befriend(st) }; } else if (!BD.hint) { BD.hint = 1; toast('It keeps looking at my hand. Something older, maybe. Something of iron.', '#fff', 6000, true); } }
}
function perchProp(n, spot) {
  if (BD.prop && BD.prop.parent) BD.prop.parent.remove(BD.prop); if (n > 2) return; const g = BD.prop = new THREE.Group(), M = hallMats(); g.position.set(spot[0], 0, spot[1]);
  if (n === 1) { mesh(box(0.7, 0.6, 0.45), M.white, 0, 0.3, 0, g); mesh(box(0.74, 0.05, 0.49), M.brass, 0, 0.62, 0, g); mesh(box(0.5, 0.42, 0.03), M.dark, 0, 0.32, 0.24, g); for (const x of [-0.2, 0, 0.2]) { const c = mesh(cyl(0.02, 0.02, 0.5, 6), M.dark, x, 0.75, 0.15, g); c.rotation.set(0.6 + x, 0, x * 2); } }
  else { mesh(cyl(0.05, 0.07, 2.6, 8), M.brass, 0.5, 1.3, 0, g).rotation.z = 0.14; mesh(cyl(0.02, 0.3, 0.25, 12), M.white, 0.32, 2.6, 0, g).rotation.z = 0.14; }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); packTown(g); R.world.add(g);
}
function blackout() { // every lamp of the town, for a breath
  const dip = (at, k) => setTimeout(() => { if (!G.running) return; R.dimT = performance.now(); R.dimK = k; }, at); dip(0, 0.7); dip(900, 0.85); if (AUDIO.ctx && NATURE.out) { voice('sine', 120, 40, 0.8, 0.22, 0, 0, 0.02); voice('sine', 60, 240, 1.3, 0.12, 1.0, 0, 0.3); voice('sine', 130, 34, 0.9, 0.22, 0.9, 0, 0.02); }
}
function befriend(st) {
  const p = G.player, x = BD.x / PX, z = BD.y / PX, hx = p.x / PX, hz = p.y / PX, l = Math.hypot(x - hx, z - hz) || 1, ux = (x - hx) / l, uz = (z - hz) / l, sx = -uz, sz = ux, y = terrainY(x, z), w = WEAPONS[G.prog.equipped], tip = Math.min(1.5, l - 0.3), once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } };
  p.angle = Math.atan2(uz, ux); const from = [x, z], to = [hx + ux * tip, hz + uz * tip], face = Math.atan2(-ux, -uz); BD.a = face; BD.z = 0; scoreHush(8);
  playCine([
    { dur: 4.6, fov: 36, at: (t, pos, look) => { const k = easeIO(t); pos.set(x + sx * (2.6 - k * 0.7) - ux * 0.4, y + 0.65, z + sz * (2.6 - k * 0.7) - uz * 0.4); look.set(mix(x, to[0], 0.3 + k * 0.4), y + 0.42, mix(z, to[1], 0.3 + k * 0.4)); },
      tick: (t, dt) => { const k = easeIO(clamp((t - 0.18) / 0.6, 0, 1)); BD.x = mix(from[0], to[0], k) * PX; BD.y = mix(from[1], to[1], k) * PX; BD.speed = 26; buddyClip(k > 0 && k < 1 ? 'walk' : 'idle'); if (t > 0.1) at('m', () => mrrp(0.6)); if (t > 0.8) at('m2', () => mrrp(0.5, 1.2)); viewBuddy(dt); } },
    { dur: 3.4, fov: 26, at: (t, pos, look) => { pos.set(to[0] + sx * 0.9 - ux * 1.15, y + 0.42, to[1] + sz * 0.9 - uz * 1.15); look.set(to[0], y + 0.27 + easeIO(clamp(t * 2 - 0.9, 0, 1)) * 0.05, to[1]); },
      tick: (t, dt) => { if (t > 0.12) at('act', () => buddyClip('act', true)); if (t > 0.27) at('spark', () => { sparkAt(BD.x, BD.y, 0.5, 1.6); BD.tail = 2.3; BD.fluff = 1.35; impactFlash(0.5); shakeCamera(5); }); if (t > 0.62) at('happy', () => { buddyClip('happy', true); mrrp(1.3, 1.1); scoreCue('victory', { soft: true }); }); viewBuddy(dt); } },
  ], () => { R.cam.ready = false; st.zap = 4; BD.charge = 1; buddyTo('follow', BD.x, BD.y); BD.fluff = 1.35; BD.tail = 1.8; saveGame();
    playDialogue([['aria', `It likes your ${w.name.toLowerCase()}. Real iron. Nobody here has made real iron in two hundred years.`], ['aria', 'It is not from this century. I am not sure it is from any. Eleven freckles. I counted. I would have liked another number.']], () => { banner('Zapachou follows you', `It fights beside you. ${K('x')} whistles for its biggest zap`); saveGame(); });
  }, { rare: true });
}
// Stroked: it comes up on its hind legs and puts both paws on your knee. Walk away and it lets go.
function hugHero(dt, p) {
  const h = BD.hug, dx = p.x - BD.x, dy = p.y - BD.y, l = Math.hypot(dx, dy) || 1, k = 0.46 * PX; h.t += dt; BD.vx = BD.vy = 0; BD.a = lerpAngle(BD.a, Math.atan2(dx, dy), Math.min(1, dt * 9));
  if (h.d ? h.t > h.d || l > k + 16 : h.t > 4 || l > 110) { BD.hug = null; BD.idle = 2; if (h.d && h.t < h.d) buddyClip('idle'); return; } if (G.combatT > 0) { BD.hug = null; return; }
  if (!h.d && Math.abs(l - k) < 2.5) { h.t = 0; h.d = 3; BD.speed = 0; buddyClip('greet', true); mrrp(1.1, 1.1); return; }
  if (!h.d) { const v = clamp(l - k, -34 * dt, 34 * dt); BD.x += dx / l * v; BD.y += dy / l * v; BD.speed = 34; buddyClip('walk'); }
}
const onIce = (x, y) => G.planet.id === 'glacius' && Math.hypot(x / PX - LAKE.x, y / PX - LAKE.z) < LAKE.r + 1;
// A bolt from the sky as well, thick enough to be seen from anywhere: one crooked trunk with three branches that burns out in a third of a second.
function strikeFlash(e, k) {
  const x = e.x / PX, z = e.y / PX, h = 11 * k, pos = []; for (let s = 0; s < 4; s++) { let ax = 0, az = 0, ay = 0.2, lean = (Math.random() - 0.5) * 3 * k; const n = s ? 9 : 14; for (let i = 1; i <= n; i++) { const q = i / n, bx = (s ? lean * q * 1.6 : lean * q * 0.3) + (Math.random() - 0.5) * 1.1 * k, bz = (Math.random() - 0.5) * 1.1 * k, by = 0.2 + h * q * (s ? 0.55 : 1), t = (s ? 0.022 : 0.05) * k * (1 - 0.4 * q); for (const [ux, uz] of [[t, 0], [0, t]]) pos.push(ax - ux, ay, az - uz, ax + ux, ay, az + uz, bx + ux, by, bz + uz, ax - ux, ay, az - uz, bx + ux, by, bz + uz, bx - ux, by, bz - uz); ax = bx; az = bz; ay = by; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#a8ffe0').multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, 0, z); m.frustumCulled = false; R.scene.add(m);
  (BD.bolts = BD.bolts || []).push({ m, t: 0, x: e.x, y: e.y }); R.flashes.push({ x: e.x, y: e.y, color: '#a8ffe0', life: 0.16, size: 4.6 * k, h: 1.2 }); R.rings.push({ x: e.x, y: e.y, r: 20, max: 130 * k, life: 0.3, color: '#a8ffe0' });
}
function viewStrikes(dt) { const L = BD.bolts; if (!L) return; for (let i = L.length; i--;) { const b = L[i]; b.t += dt; const k = 1 - b.t / 0.34; if (k <= 0 || !G.planet) { b.m.removeFromParent(); b.m.geometry.dispose(); b.m.material.dispose(); L.splice(i, 1); continue; } b.m.material.opacity = k * (b.t > 0.09 && b.t < 0.14 ? 0.15 : 1); } }
// One bolt: on e, and from there to whoever stands near it.
function zapStrike(e, big, st) {
  const n = zapLevel(), hit = new Set(), far = big ? 7 * PX : 5.5 * PX; let from = BD, left = 1 + (big ? 2 : 0) + n - 1 + (kilnWith() ? 0 : 1), q = e, k = 1; // alone, its lightning jumps once more
  while (q && left-- > 0) {
    hit.add(q); for (let i = 0; i < (big ? 4 : 2); i++) arc(from.x, from.y, q.x, q.y); sparkAt(q.x, q.y, 1, big ? 1.5 : 1);
    if (!isBoss(q)) q.stunBy = 'zap'; friendHit(q, 'zap', isBoss(q) ? (big ? FRIEND.zap.bigBoss : FRIEND.zap.boss) * k : FRIEND.zap.share[n - 1] * (big ? 2 : 1) * (q.elite ? 0.5 : 1) * k, { stun: big ? 2 : isBoss(q) ? 0 : 1.2, dx: q.x - from.x, dy: q.y - from.y, push: 90, big });
    from = q; k *= 0.8; q = G.enemies.filter(o => !o.dead && !hit.has(o) && !(o.spawnT > 0) && !friendlyBeast(o) && (o.aware !== false || big) && dist(o.x, o.y, from.x, from.y) < far).sort((a, b) => dist(a.x, a.y, from.x, from.y) - dist(b.x, b.y, from.x, from.y))[0];
  }
  flashLight(e.x, e.y, '#a8ffe0', big ? 12 : 7); BD.fluff = 1.25; strikeFlash(e, isBoss(e) ? big ? 1.7 : 1.15 : big ? 1.2 : 0.75); if (big) { shakeCamera(9); shockwave(e.x, e.y, 0.7); if (!unarmed()) lesson('stunned', 'It cannot move: now your blows do three times as much', 5); }
  if (!st.zapped) { st.zapped = 1; setTimeout(() => G.running && toast('ARIA: Small, loud and on our side. I approve.', CHARACTERS.aria.color, 5500), 1400); }
}
function followHero(dt, p, st) {
  if (roadPal(dt, p, st)) return; // js/roadpals.js
  let tx = p.x - Math.cos(p.angle) * 62 - Math.sin(p.angle) * 34, ty = p.y - Math.sin(p.angle) * 62 + Math.cos(p.angle) * 34, top = 0; if ((R.camBack || 0) > 1) { tx = p.x + Math.cos(p.angle) * 26 - Math.sin(p.angle) * 78; ty = p.y + Math.sin(p.angle) * 26 + Math.cos(p.angle) * 78; } /* the lens stands far back: beside you, not before it */ const C = G.charge, still = Math.hypot(p.x - (BD.lx || 0), p.y - (BD.ly || 0)) < 0.6; BD.lx = p.x; BD.ly = p.y;
  BD.idle = still && !(G.combatT > 0) ? BD.idle + dt : 0; BD.rest = Math.max(0, BD.rest - dt); const gentle = challenge() === CHALLENGE.gentle;
  { const was = BD.charge; BD.charge = FR.ready.zap; if (was < 1 && BD.charge >= 1) { BD.glow = 2.4; BD.fluff = 1.15; } } // its eleven freckles are the rest it still needs before the big zap
  if (BD.hug) { hugHero(dt, p); return; }
  if (BD.show > 0) { BD.show -= dt; BD.speed = 0; return; } BD.call = Math.max(0, (BD.call || 0) - dt); BD.boltT = Math.max(0, (BD.boltT || 0) - dt);
  const pt = C && activationPoints()[C.i]; // it sits on top of the pylon and pushes
  if (pt) { tx = pt.x; ty = pt.y; if (dist(BD.x, BD.y, tx, ty) < 30) { BD.x = tx; BD.y = ty; BD.z += (2.35 - BD.z) * Math.min(1, dt * 7); BD.glow = 2.6 + Math.sin(G.time * 20) * 0.6; BD.want = 1.5; buddyClip('idle'); if (!BD.pyl) { BD.pyl = 1; mrrp(1.2, 1.2); C.need = Math.min(C.need, 3.5); } BD.speed = 0; return; } } else { BD.pyl = 0; if (BD.z > 0) BD.z = Math.max(0, BD.z - dt * 5); }
  // The nose: once in every sector, to the nearest place you have not found.
  const zone = G.currentZone, nose = st.nose || (st.nose = {});
  if (!BD.lead && zone && !zone.outpost && !(onNocturne() && nightOpen()) && !(onRoad() && !chapterOver()) && !nose[zone.id] && !(G.combatT > 0) && !FR.fight && currentStep().type !== 'boss' && !G.enemies.some(e => e.storyBoss && !e.dead) && (BD.noseT = (BD.noseT || 0) - dt) <= 0) { BD.noseT = 1; let best = null, bd = 900; for (const q of zone.places) { const d = dist(p.x, p.y, q.x, q.y); if (!G.prog.found[q.id] && d < bd && d > 220 && walkLine(p.x, p.y, q.x, q.y)) { bd = d; best = q; } } if (best) { BD.lead = { x: best.x + (p.x - best.x) / bd * 130, y: best.y + (p.y - best.y) / bd * 130, t: 26, z: zone.id }; mrrp(1.2, 1.15); if (!st.told) { st.told = 1; toast('ARIA: It has smelled something. Follow the tail.', CHARACTERS.aria.color, 5500); } } }
  if (BD.lead) { BD.lead.t -= dt; tx = BD.lead.x; ty = BD.lead.y; BD.want = 1.55; if (dist(p.x, p.y, tx, ty) < 110 || BD.lead.t < 0 || G.combatT > 0) { if (BD.lead.t > 0 && !(G.combatT > 0)) { nose[BD.lead.z] = 1; buddyClip('happy', true); mrrp(1.1); } BD.lead = null; BD.want = 1; BD.noseT = 8; } } else if (!pt) BD.want = 1;
  // In a fight it picks somebody, runs there and stops at a safe distance.
  if (BD.big && (BD.big.dead || G.time > (BD.bigEnd || 0) && !FR.order)) BD.big = null; if (BD.big && !BD.bigEnd) BD.bigEnd = G.time + 6; if (!BD.big) BD.bigEnd = 0;
  const foe = pt || BD.call > 0 ? null : BD.big || friendFoe('zap'); FR.aim.zap = foe;
  if (foe) { BD.lead = null; const a = Math.atan2(BD.y - foe.y, BD.x - foe.x), k = 145 + foe.r; if (dist(BD.x, BD.y, foe.x, foe.y) > k + 40 || !clearLine(BD.x, BD.y, foe.x, foe.y)) { tx = foe.x + Math.cos(a) * k; ty = foe.y + Math.sin(a) * k; } else { tx = BD.x; ty = BD.y; } }
  const d = dist(BD.x, BD.y, tx, ty), dp = dist(BD.x, BD.y, p.x, p.y), ice = onIce(BD.x, BD.y);
  BD.held = (BD.speed || 0) < 14 && dp > 420 && !pt ? (BD.held || 0) + dt : 0; // something holds it back; js/company.js brings it after you
  // Runs, skids, cannot stop on ice, bumps into your boots.
  const near = BD.lead || pt || foe ? 14 : BD.idle > 1 ? 30 : 46, sp = d > near ? clamp((d - near) * 3.2, 40, G.kart ? 900 : foe ? 540 : 430) : 0, ux = d > 1 ? (tx - BD.x) / d : 0, uy = d > 1 ? (ty - BD.y) / d : 0, grip = Math.min(1, dt * (ice ? 1.5 : 9));
  BD.vx += (ux * sp - BD.vx) * grip; BD.vy += (uy * sp - BD.vy) * grip; const nx = BD.x + BD.vx * dt, ny = BD.y + BD.vy * dt;
  if (!blockedAt(nx, ny, 5) || blockedAt(BD.x, BD.y, 5)) { BD.x = nx; BD.y = ny; } else if (!blockedAt(nx, BD.y, 5)) { BD.x = nx; BD.vy *= 0.5; } else if (!blockedAt(BD.x, ny, 5)) { BD.y = ny; BD.vx *= 0.5; } else { BD.vx = BD.vy = 0; if (foe && d > 60 && (BD.stuck = (BD.stuck || 0) + dt) > 0.7) { BD.stuck = 0; const a = Math.atan2(p.y - foe.y, p.x - foe.x), s = freeSpot(foe.x + Math.cos(a) * 130, foe.y + Math.sin(a) * 130, 60); if (s) { arc(BD.x, BD.y, s.x, s.y); BD.x = s.x; BD.y = s.y; sparkAt(BD.x, BD.y, 0.4, 0.6); } } else if (!foe && dp > 420) { BD.x = p.x - Math.cos(p.angle) * 50; BD.y = p.y - Math.sin(p.angle) * 50; } }
  BD.speed = Math.hypot(BD.vx, BD.vy); const run = BD.speed > 14;
  if (run) BD.a = lerpAngle(BD.a, Math.atan2(BD.vx, BD.vy), Math.min(1, dt * 10)); else BD.a = lerpAngle(BD.a, foe ? Math.atan2(foe.x - BD.x, foe.y - BD.y) : Math.atan2(p.x - BD.x, p.y - BD.y), Math.min(1, dt * (foe ? 9 : 4)));
  if (ice && dp < 26 && BD.speed > 120) { BD.vx *= -0.4; BD.vy *= -0.4; if (!BD.bump) { BD.bump = 1; mrrp(0.7, 0.8); } } else if (dp > 80) BD.bump = 0;
  // Zap.
  if (!BD.zapT && !(BD.back > 0) && foe && BD.boltT <= 0 && dist(BD.x, BD.y, foe.x, foe.y) < 235 + foe.r && clearLine(BD.x, BD.y, foe.x, foe.y)) { BD.prey = foe; BD.isBig = foe === BD.big && FR.ready.zap >= 1; BD.ram = !BD.isBig && !isBoss(foe) && !foe.type.fly && (BD.ramN = (BD.ramN || 0) + 1) % 2 === 0 ? [BD.x, BD.y] : null; BD.zapT = BD.ram ? 0.38 : BD.isBig ? 0.7 : 0.5; buddyClip(BD.ram ? 'ram' : BD.isBig ? 'charge' : 'act', true); if (BD.isBig && BD.act) BD.act.timeScale = 3; BD.glow = BD.isBig ? 5 : 2.5; if (BD.isBig) { BD.fluff = 1.6; BD.tail = 2.2; } }
  if (!BD.ram) BD.back = 0; if (BD.back > 0) { BD.back = Math.max(0, BD.back - dt); const k = BD.back / 0.34, q = BD.ram, x = mix(q[0], BD.rx, k), y = mix(q[1], BD.ry, k); if (!blockedAt(x, y, 5)) { BD.x = x; BD.y = y; } BD.z = Math.sin(k * Math.PI) * 0.45; BD.vx = BD.vy = 0; if (!BD.back) { BD.z = 0; BD.ram = null; } return; } // it bounces off
  if (BD.zapT) { BD.zapT -= dt; const e = BD.prey; BD.a = Math.atan2(e.x - BD.x, e.y - BD.y); if (BD.isBig && BD.zapT < 0.34 && BD.clip === 'charge') buddyClip('discharge', true);
    if (BD.ram) { const k = clamp(1 - BD.zapT / 0.38, 0, 1), l = dist(BD.ram[0], BD.ram[1], e.x, e.y) || 1, r = Math.min(1, (e.r + 12) / l), q = clamp((k - 0.25) / 0.75, 0, 1); BD.x = mix(BD.ram[0], mix(e.x, BD.ram[0], r), q); BD.y = mix(BD.ram[1], mix(e.y, BD.ram[1], r), q); BD.z = Math.sin(q * Math.PI * 0.8) * 0.6; }
    if (BD.zapT <= 0) { if (BD.ram) { BD.back = 0.34; BD.rx = BD.x; BD.ry = BD.y; shakeCamera(4); } BD.zapT = 0; BD.boltT = FRIEND.zap.every * friendPace(); if (!e.dead && dist(BD.x, BD.y, e.x, e.y) < 420) zapStrike(e, BD.isBig, st); if (BD.isBig) { BD.big = null; FR.ready.zap = 0; } } return; }
  // It hears a heavy blow coming before you do.
  const boss = G.enemies.find(e => e.storyBoss && !e.dead); if (boss) { const n = G.telegraphs.length; if (n > (BD.tells || 0) && (BD.yelpT || 0) < G.time) { BD.yelpT = G.time + 2.2; yelp(); buddyClip('startle', true); BD.fluff = 1.25; if (BD.body) BD.body.hear(v3zap.set(boss.x / PX, 1 + terrainY(boss.x / PX, boss.y / PX), boss.y / PX)); } BD.tells = n; }
  if (BD.once) return;
  if (ice && BD.speed > 150 && Math.abs(Math.atan2(Math.sin(Math.atan2(ux, uy) - BD.a), Math.cos(Math.atan2(ux, uy) - BD.a))) > 0.7) buddyClip('skid'); else if (BD.speed > 32) buddyClip('run'); else if (run) buddyClip('walk'); else if (BD.idle > 20) buddyClip('sleep'); else { if (BD.idle > 17 && BD.idle < 17.1) buddyClip('yawn', true); else if (BD.idle > 3.5 && BD.idle < 3.6) buddyClip((BD.turn = (BD.turn || 0) + 1) % 2 ? 'listen' : 'curious', true); else buddyClip(BD.idle > 7.5 && BD.idle < 17 ? 'sit' : 'idle'); }
  // Stroke it.
  BD.still = (p.moving || Math.hypot(p.vx || 0, p.vy || 0) > 4 || p.x !== BD.hx || p.y !== BD.hy) ? 0 : (BD.still || 0) + dt; BD.hx = p.x; BD.hy = p.y;
  // Offered when you stop for a moment, never in a fight and not again and again.
  if (BD.idle > 1.1 && BD.still > 1.4 && BD.still < 7 && dp < 70 && !BD.rest && !storyUrgent() && !(G.combatT > 0) && !G.enemies.some(e => !e.dead && (e.aware || e.type.boss) && dist(e.x, e.y, p.x, p.y) < 900) && !G.nearPlace && !G.nearNpc && !G.nearPoint && !G.nearShip && !G.nearShop && !G.nearGarage) G.nearPlace = { kind: 'odd', text: 'stroke Zapachou', use: () => { BD.rest = 30; BD.idle = 2; purr(); BD.hug = { t: 0, d: 0 }; BD.tail = 1.5; BD.glow = 2; p.hp = Math.min(maxHp(), p.hp + 5); if (!st.petted) { st.petted = 1; setTimeout(() => G.running && toast('ARIA: You have a ship that crosses time, and this is what you are doing. Carry on.', CHARACTERS.aria.color, 6500), 1800); saveGame(); } } };
}
