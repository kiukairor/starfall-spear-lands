// The fuse thief: a small round creature of frost-white fur that lives on old electricity. It has been eating the lights of
// Glacius Base. Lay something made of real iron on the floor, keep still, and it comes to you (js/breakin.js). It stuns what comes too close,
// wakes sleeping machines, finds what you walk past, and likes to be stroked. It cannot be hurt and cannot be lost.
// On other worlds it climbs out of the crack by your ship, or out of the ship itself. In a fight: js/friends.js.
//   prog.buddy = { zap: 0 unknown, 1 heard, 2 seen once, 3 seen twice, 4 with you, met: { planet: 1 }, nose: { sector: 1 } }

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
  v.visible = !!here && BD.mode !== 'gone'; /* a real false: three.js draws whatever is not exactly false, and without a mode `here` is an empty word */ if (!v.visible) return;
  const x = BD.x / PX, z = BD.y / PX; v.position.set(x, BD.z + (BD.mode === 'follow' && !BD.leap && BD.hz || 0), z); v.rotation.y = BD.a; // the ground lifts everything that stands on it (js/world.js)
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

function buddyTo(mode, x, y) { Object.assign(BD, { mode, x, y, z: 0, leap: null, vx: 0, vy: 0, planet: G.planet.id, speed: 0, want: 1, t: 0, lead: null, clip: BD.clip === 'gone' ? '' : BD.clip }); }
function stepBuddy(dt) {
  const st = buddyState(), id = G.planet.id, p = G.player, px = p.x / PX, pz = p.y / PX;
  if (BD.planet !== id || BD.world !== R.world) { BD.world = R.world; BD.mode = ''; BD.planet = id; BD.arrive = 0; BD.hint = 0; BD.dip = 0; }
  if (G.cine || G.dialogue || G.prologue || friendsBusy(BD.mode)) return;
  if (st.zap === 4 && buddyHere() && !BD.mode) {
    if (id === 'glacius') buddyTo('follow', p.x - 60, p.y + 40);
    else if (onRoad()) { if ((BD.arrive += dt) > 1.5 && !CV.fly && !CV.hold && !p.over) buddyTo('follow', p.x - 60, p.y + 10); } // it was asleep in the cart shed of the convoy
    else if (!ODD.crack || !(crackWidth(id) > 0)) { if ((BD.arrive += dt) > 1.2) { const s = shipPos(), near = dist(p.x, p.y, s.x, s.y) < 700 && (!unarmed() || tiedHands()), a = Math.atan2(p.y - s.y, p.x - s.x); if (near) { buddyTo('follow', s.x + Math.cos(a) * 130, s.y + Math.sin(a) * 130); mrrp(1.2); burst(BD.x, BD.y, '#c8ffe8', 14, 0.5); } else zapJoins(px, pz); } }
    else if (ODD.crack && (BD.arrive += dt) > 1 && Math.hypot(px - ODD.crack.position.x, pz - ODD.crack.position.z) < 16) { const c = ODD.crack.position; buddyTo('follow', c.x * PX, c.z * PX); BD.fluff = 1.3; burst(BD.x, BD.y, '#eef8ff', 24, 0.6); mrrp(1.4); buddyClip('happy', true); if (!(st.met || (st.met = {}))[id]) { st.met[id] = 1; toast('Somebody small climbs out of the crack, shakes off the snow and runs to your boots.', '#c8ffe8', 6500); saveGame(); } }
    else if (BD.arrive > 1 && Math.hypot(px - ODD.crack.position.x, pz - ODD.crack.position.z) > 40) zapJoins(px, pz);
  }
  if (!BD.mode) return;
  if (BD.mode === 'flee') { BD.t += dt; BD.x += BD.vx * dt; BD.y += BD.vy * dt; BD.speed = 300; buddyClip('run'); if (Math.random() < dt * 14) puff(BD.x, BD.y, '#eef6ff', 0.1); if (BD.t > 1.5) { burst(BD.x, BD.y, '#eef6ff', 18, 0.4); BD.mode = ''; } return; }
  if (BD.mode === 'nap') { napOnDragon(dt, p, st); return; }
  if (BD.mode === 'follow' && DG.mode === 'sleep' && DG.t > 3 && stepPast('h_lumen') && !G.kart && !(G.combatT > 0) && !(BD.call > 0) && BD.boltT <= 0 && Math.hypot(px - DG.x, pz - DG.z) < 15) { BD.mode = 'nap'; BD.nap = 0; BD.nx = BD.x; BD.ny = BD.y; }
  if (BD.mode === 'follow') followHero(dt, p, st); BD.hz = lowUnder(BD, dt); // js/jump.js: he hops over what you hop over
}
// It has found the warmest bed there is: on the back of the sleeping dragon.
const napP = new THREE.Vector3(), napE = new THREE.Vector3(), v3zap = new THREE.Vector3();
function napOnDragon(dt, p, st) {
  const v = DG.view, b = v && (v.getObjectByName('chest') || v); if (DG.mode !== 'sleep' || !b || G.combatT > 0 || BD.call > 0 || G.kart || dist(p.x, p.y, DG.x * PX, DG.z * PX) > 19 * PX) { BD.mode = 'follow'; BD.z = 0; BD.vx = BD.vy = 0; const s = freeSpot(DG.x * PX + (p.x > DG.x * PX ? 150 : -150), DG.z * PX, 20); if (s) { BD.x = s.x; BD.y = s.y; } mrrp(1); return; }
  b.getWorldPosition(napP); BD.nap += dt; const k = clamp((BD.nap - 0.2) / 1.1, 0, 1), top = napP.y - hillAt(napP.x, napP.z) + 0.62 * kilnSize(); BD.x = mix(BD.nx, napP.x * PX, k); BD.y = mix(BD.ny, napP.z * PX, k); BD.z = top * k + Math.sin(k * Math.PI) * 1.3; BD.speed = k < 1 ? 300 : 0;
  if (k < 1) { buddyClip('run'); BD.a = Math.atan2(napP.x * PX - BD.nx, napP.z * PX - BD.ny); } else { buddyClip('sleep'); if (!st.nap && BD.nap > 3) { st.nap = 1; remark(['aria', 'Look. The small one has found the warmest bed on Haven.']); saveGame(); } }
}
// Glacius, the Lamp Room: the spear lies on the floor at o.x, o.z; he comes out, licks the iron, and climbs up. o: { x, z, line, lines, done }
function befriend(st, o) {
  const p = G.player, x = BD.x / PX - 0.7, z = BD.y / PX, dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, s0 = o.side || Math.sign((p.x / PX - o.x) * -uz + (p.y / PX - o.z) * ux) || 1, /* o.side, o.near: where there is a wall behind it */ far = o.near || 2.5, sx = -uz * s0, sz = ux * s0, y = terrainY(x, z), once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } };
  const from = [x, z], to = [o.x + ux * 0.34, o.z + uz * 0.34]; BD.a = Math.atan2(-ux, -uz); BD.z = 0; scoreHush(8);
  playCine([
    { dur: 4.6, fov: 34, at: (t, pos, look) => { const k = easeIO(t); pos.set(o.x + sx * (far - k * 0.7) - ux * 0.5, y + 0.62, o.z + sz * (far - k * 0.7) - uz * 0.5); look.set(mix(x, to[0], 0.4 + k * 0.5), y + 0.3, mix(z, to[1], 0.4 + k * 0.5)); },
      tick: (t, dt) => { const k = easeIO(clamp((t - 0.18) / 0.6, 0, 1)); BD.x = mix(from[0], to[0], k) * PX; BD.y = mix(from[1], to[1], k) * PX; BD.speed = 26; buddyClip(k > 0 && k < 1 ? 'walk' : 'idle'); if (t > 0.1) at('m', () => mrrp(0.6)); if (t > 0.8) at('m2', () => mrrp(0.5, 1.2)); viewBuddy(dt); } },
    { dur: 4.4, fov: 30, start: () => { if (o.line) filmSay(...o.line); }, at: (t, pos, look) => { pos.set(to[0] + sx * 1.75 - ux * 0.9, y + 0.5, to[1] + sz * 1.75 - uz * 0.9); look.set(to[0] - ux * 0.28, y + 0.2 + easeIO(clamp(t * 2 - 0.9, 0, 1)) * 0.05, to[1]); },
      tick: (t, dt) => { if (t > 0.12) at('act', () => buddyClip('act', true)); if (t > 0.27) at('spark', () => { sparkAt(BD.x, BD.y, 0.3, 1.6); BD.tail = 2.3; BD.fluff = 1.35; impactFlash(0.35); }); if (t > 0.62) at('happy', () => { buddyClip('happy', true); mrrp(1.3, 1.1); scoreCue('victory', { soft: true }); }); viewBuddy(dt); } },
  ], () => { R.cam.ready = false; st.zap = 4; BD.charge = 1; BD.fluff = 1.35; BD.tail = 1.8; saveGame(); playDialogue(o.lines, () => { o.done(); saveGame(); }); }, { rare: true });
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
// Rails and shut doors: only keepOnLand knows them (js/world.js). They stop it as they stop you; are you on the other side of a rail, it jumps over after you.
const zapB = { x: 0, y: 0, r: 5 };
function zapKeep(x0, y0, p) {
  if (!dgwBars() || p.under) return; const deck = dgwDeck(x0 / PX, y0 / PX); if (deck !== dgwDeck(p.x / PX, p.y / PX)) return; const x1 = BD.x, y1 = BD.y;
  for (const k of [0.5, 1]) { const x = zapB.x = mix(x0, x1, k), y = zapB.y = mix(y0, y1, k); zapB.deck = deck; keepOnLand(zapB, 5); if (Math.abs(zapB.x - x) + Math.abs(zapB.y - y) > 1) { BD.x = zapB.x; BD.y = zapB.y; return; } }
}
const zapFree = (x0, y0, x1, y1) => { const n = Math.ceil(dist(x0, y0, x1, y1) / 8); for (let i = 1; i < n; i++) if (blockedAt(mix(x0, x1, i / n), mix(y0, y1, i / n), 2)) return false; return true; }; // it rams only where nothing stands between; else the bolt does it from where it is
// Something stands between: it runs to you, or along your trail, or, held there too, round about (dgwFind, js/dragon.js). Nobody sets it down in the picture: is it lost all the same, js/company.js brings it round the corner behind you.
const ZW = { t: 0, via: null, path: null, stuck: 0, findT: 0, x: 0, y: 0, bars: false }, zapStop = (x, z) => lowBlocked(x * PX, z * PX, 5) || ZW.bars && dgwBar(x, z, 5 / PX);
const zapSees = (x, y) => { const n = Math.ceil(dist(BD.x, BD.y, x, y) / 9); for (let i = 1; i <= n; i++) if (zapStop(mix(BD.x, x, i / n) / PX, mix(BD.y, y, i / n) / PX)) return false; return true; };
function zapWay(tx, ty, own, p, dt) { // the point it makes for, or null: straight on. own: a place of its own (a pylon, what it has smelled), not you
  const W = ZW, at = q => dist(BD.x, BD.y, q[0] * PX, q[1] * PX), you = [p.x / PX, p.y / PX]; W.t -= dt; W.findT -= dt;
  if (dist(BD.x, BD.y, W.x, W.y) > 40) { W.x = BD.x; W.y = BD.y; W.stuck = 0; } else W.stuck = W.via || own ? W.stuck + dt : 0; if (W.t > 0 && !(W.via && at(W.via) < 16)) return W.via;
  W.t = 0.2; W.via = null; W.bars = dgwBars() && !p.under && dgwDeck(BD.x / PX, BD.y / PX) === dgwDeck(...you); if (zapSees(tx, ty)) { W.path = null; return null; } if (!own && zapSees(p.x, p.y)) { W.path = null; return W.via = you; }
  const L = COMPANY.way; if (W.stuck > 0.15 && W.findT <= 0 && (W.stuck > 0.6 || lowIn(BD.x, BD.y, 6))) { /* held on top of a low thing: it looks for the way round at once */ let g = own ? [tx / PX, ty / PX] : you; if (!own && at(g) > 480) for (const q of L) if (at(q) < at(g)) g = q; W.path = dgwFind(g[0], g[1], BD.x / PX, BD.y / PX, zapStop); W.findT = W.path ? 1.5 : 3; if (!W.path && own && own === BD.lead) own.t = 0; }
  const far = P => { for (let i = P.length - 1; i >= 0; i--) if (zapSees(P[i][0] * PX, P[i][1] * PX)) return at(P[i]) < 16 ? P[i + 1] || null : P[i]; return null; }; // the farthest it sees; does it stand there, the next one
  if (W.path && !(W.via = far(W.path))) W.path = null; return W.via = W.via || (own ? null : far(L) || you);
}
// Through the air to a place near you (metres), over whatever stands between: when there is no corner to come round (js/company.js). It starts where nobody looks and lands before your eyes, crackling.
function zapFly(x, z) {
  const x0 = BD.x / PX, z0 = BD.y / PX, l = Math.hypot(x - x0, z - z0); let h = 1.6; for (let i = 1; i < 12; i++) { const k = i / 12, X = mix(x0, x, k), Z = mix(z0, z, k); h = Math.max(h, (Math.min(9, terrainY(X, Z) - hillAt(X, Z)) + 1) / Math.sin(k * Math.PI)); }
  BD.leap = { x0, z0, x, z, h: Math.min(h, 8), t: 0, d: clamp((l + 1.5 * Math.min(h, 8)) / 15, 0.8, 3.4) }; BD.lead = null; BD.held = 0; BD.vx = BD.vy = 0; ZW.path = ZW.via = null; ZW.stuck = 0;
}
function zapJoins(x, z) { // in the middle of a world: it runs up from behind the lens; is there no room, it comes flying
  const q = cornerBehind(x, z); if (q) { buddyTo('follow', q[0] * PX, q[1] * PX); return; } const d = COMPANY.dir, l = d ? Math.hypot(d.x, d.z) || 1 : 1; buddyTo('follow', (x - (d ? d.x / l : 1) * 14) * PX, (z - (d ? d.z / l : 0) * 14) * PX); zapFly(x, z);
}
function zapInAir(dt) {
  const L = BD.leap; L.t += dt; const k = Math.min(1, L.t / L.d); BD.x = mix(L.x0, L.x, k) * PX; BD.y = mix(L.z0, L.z, k) * PX; BD.z = Math.sin(k * Math.PI) * L.h; BD.a = lerpAngle(BD.a, Math.atan2(L.x - L.x0, L.z - L.z0), Math.min(1, dt * 12)); BD.speed = 300; BD.want = 1.6; BD.glow = 2.4; BD.tail = 2; buddyClip('run');
  if (Math.random() < dt * 16) sparkAt(BD.x, BD.y, BD.z + 0.3, 0.5); if (k < 1) return; BD.leap = null; BD.z = 0; BD.want = 1; BD.fluff = 1.2; sparkAt(BD.x, BD.y, 0.2, 0.9); mrrp(1.2, 1.1);
}
function followHero(dt, p, st) {
  if (roadPal(dt, p, st)) { BD.leap = null; return; } // js/roadpals.js
  if (BD.leap) { zapInAir(dt); return; }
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
  if (!pt) { const q = lowAside(tx, ty, p); if (q) { tx = q[0]; ty = q[1]; } } // js/jump.js: it hops over low things, but it never stops on one
  const own = pt || BD.lead, gx = own ? tx : p.x, gy = own ? ty : p.y, way = foe ? null : zapWay(tx, ty, own, p, dt); if (way) { tx = way[0] * PX; ty = way[1] * PX; }
  const l = dist(BD.x, BD.y, tx, ty), d = l + (way ? dist(tx, ty, gx, gy) : 0), dp = dist(BD.x, BD.y, p.x, p.y), ice = onIce(BD.x, BD.y);
  BD.held = ((BD.speed || 0) < 14 || ZW.stuck > 1) && dp > 420 && !pt ? (BD.held || 0) + dt : 0; // something holds it back; js/company.js brings it after you
  // Runs, skids, cannot stop on ice, bumps into your boots.
  const near = !pt && lowIn(BD.x, BD.y, 6) ? 3 : BD.lead || pt || foe ? 14 : BD.idle > 1 ? 30 : 46, sp = d > near ? clamp((d - near) * 3.2, 40, G.kart ? 900 : foe ? 540 : 430 + clamp(d - 420, 0, 200)) : 0, ux = l > 1 ? (tx - BD.x) / l : 0, uy = l > 1 ? (ty - BD.y) / l : 0, grip = Math.min(1, dt * (ice ? 1.5 : 9));
  BD.vx += (ux * sp - BD.vx) * grip; BD.vy += (uy * sp - BD.vy) * grip; const nx = BD.x + BD.vx * dt, ny = BD.y + BD.vy * dt, x0 = BD.x, y0 = BD.y;
  if (!lowBlocked(nx, ny, 5) || lowBlocked(BD.x, BD.y, 5)) { BD.x = nx; BD.y = ny; } else if (!lowBlocked(nx, BD.y, 5)) { BD.x = nx; BD.vy *= 0.5; } else if (!lowBlocked(BD.x, ny, 5)) { BD.y = ny; BD.vx *= 0.5; } else { BD.vx = BD.vy = 0; if (foe && d > 60 && (BD.stuck = (BD.stuck || 0) + dt) > 0.7) { BD.stuck = 0; const a = Math.atan2(p.y - foe.y, p.x - foe.x), s = freeSpot(foe.x + Math.cos(a) * 130, foe.y + Math.sin(a) * 130, 60); if (s) { arc(BD.x, BD.y, s.x, s.y); BD.x = s.x; BD.y = s.y; sparkAt(BD.x, BD.y, 0.4, 0.6); } } }
  if (Math.hypot(BD.x - x0, BD.y - y0) < 40) zapKeep(x0, y0, p);
  BD.speed = Math.hypot(BD.vx, BD.vy); const run = BD.speed > 14;
  if (run) BD.a = lerpAngle(BD.a, Math.atan2(BD.vx, BD.vy), Math.min(1, dt * 10)); else BD.a = lerpAngle(BD.a, foe ? Math.atan2(foe.x - BD.x, foe.y - BD.y) : Math.atan2(p.x - BD.x, p.y - BD.y), Math.min(1, dt * (foe ? 9 : 4)));
  if (ice && dp < 26 && BD.speed > 120) { BD.vx *= -0.4; BD.vy *= -0.4; if (!BD.bump) { BD.bump = 1; mrrp(0.7, 0.8); } } else if (dp > 80) BD.bump = 0;
  // Zap.
  if (!BD.zapT && !(BD.back > 0) && foe && BD.boltT <= 0 && dist(BD.x, BD.y, foe.x, foe.y) < 235 + foe.r && clearLine(BD.x, BD.y, foe.x, foe.y)) { BD.prey = foe; BD.isBig = foe === BD.big && FR.ready.zap >= 1; BD.ram = !BD.isBig && !isBoss(foe) && !foe.type.fly && (BD.ramN = (BD.ramN || 0) + 1) % 2 === 0 && zapFree(BD.x, BD.y, foe.x, foe.y) ? [BD.x, BD.y] : null; BD.zapT = BD.ram ? 0.38 : BD.isBig ? 0.7 : 0.5; buddyClip(BD.ram ? 'ram' : BD.isBig ? 'charge' : 'act', true); if (BD.isBig && BD.act) BD.act.timeScale = 3; BD.glow = BD.isBig ? 5 : 2.5; if (BD.isBig) { BD.fluff = 1.6; BD.tail = 2.2; } }
  if (!BD.ram) BD.back = 0; if (BD.back > 0) { BD.back = Math.max(0, BD.back - dt); const k = BD.back / 0.34, q = BD.ram, x = mix(q[0], BD.rx, k), y = mix(q[1], BD.ry, k); if (!blockedAt(x, y, 2)) { BD.x = x; BD.y = y; } else BD.back = 0; BD.z = Math.sin(k * Math.PI) * 0.45; BD.vx = BD.vy = 0; if (!BD.back) { BD.z = 0; BD.ram = null; } return; } // it bounces off
  if (BD.zapT) { BD.zapT -= dt; const e = BD.prey; BD.a = Math.atan2(e.x - BD.x, e.y - BD.y); if (BD.isBig && BD.zapT < 0.34 && BD.clip === 'charge') buddyClip('discharge', true);
    if (BD.ram) { const k = clamp(1 - BD.zapT / 0.38, 0, 1), l = dist(BD.ram[0], BD.ram[1], e.x, e.y) || 1, r = Math.min(1, (e.r + 12) / l), q = clamp((k - 0.25) / 0.75, 0, 1); const x = mix(BD.ram[0], mix(e.x, BD.ram[0], r), q), y = mix(BD.ram[1], mix(e.y, BD.ram[1], r), q); if (!BD.ram[2] && !blockedAt(x, y, 2)) { BD.x = x; BD.y = y; } else BD.ram[2] = 1; BD.z = Math.sin(q * Math.PI * 0.8) * 0.6; }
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
