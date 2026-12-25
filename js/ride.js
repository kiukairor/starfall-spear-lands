// The ride home. No ship, one dragon: you climb on at the foot of the Gate, he takes off through the ash, and the two of you fly to
// Haven. The flight is one of js/flight.js with him in the place of the ship (F.beast); js/homecoming.js takes over on the ground.

const RID = { hero: null, key: '', asked: 0, mechs: null, world: null, puffT: 0 };
const RIDE_K = 0.86, RIDE_SEAT = [0.42, -0.62]; // his size in the flight; the seat above and behind the first bone of the neck, in his own metres
const rdV = new THREE.Vector3(), rdP = new THREE.Vector3(), rdQ = new THREE.Quaternion(), rdO = new THREE.Vector3(), rdD = new THREE.Vector3();

// ---------- Arms that reach for something ----------

function swingBone(bone, tip, pt, k) { // turn a bone so that its end points at pt (world space)
  const o = bone.getWorldPosition(new THREE.Vector3()), c = tip.getWorldPosition(new THREE.Vector3()).sub(o).normalize(), w = pt.clone().sub(o).normalize(), d = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(c, w), k), P = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const q = P.clone().invert().multiply(d).multiply(P); if (!(Math.abs(q.w) < 2)) return; /* nothing to point at yet: the arm stays as it is */ bone.quaternion.premultiply(q); bone.updateMatrixWorld(true);
}
function aimArm(model, i, pt, k = 1) { const u = model.userData; if (!u.elbows || !u.hands) return; const fore = u.elbows[i].parent; swingBone(fore.parent, fore, pt, k); swingBone(fore, u.hands[i], pt, k); }
function holdLight(model) { // ARIA in the left hand, carried like a full cup
  const u = model.userData; if (!ariaHeld() && !lanternHeld() || !u.elbows || u.kind !== 'human') return; model.updateMatrixWorld(true); const fore = u.elbows[1].parent; rdV.set(0.12, 1.16, 0.62).applyMatrix4(model.matrixWorld); swingBone(fore, u.hands[1], rdV, 0.85);
}

// ---------- Rider and helmet ----------

function rideHero() {
  const key = heroKey(G.prog.avatar) + HUMANS.version; if (RID.hero && RID.key === key) return RID.hero; if (RID.hero) { RID.hero.removeFromParent(); freeMade(RID.hero); }
  const h = RID.hero = makeHeroModel(G.prog.avatar), head = h.userData.head; RID.key = key;
  if (head) { // a bowl of glass, a steel collar, and the mark of small teeth
    const g = new THREE.Group(); mesh(new THREE.SphereGeometry(0.205, 24, 18), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 1.6 }), 0, 0.1, 0.01, g);
    const ring = mesh(new THREE.TorusGeometry(0.145, 0.032, 10, 28), mat('#d9dde2', { metal: 0.7, rough: 0.35 }), 0, -0.065, 0.0, g); ring.rotation.x = Math.PI / 2; const cap = mesh(new THREE.TorusGeometry(0.206, 0.012, 8, 36, Math.PI), mat('#d8602c', { rough: 0.5 }), 0, 0.1, 0.01, g); cap.rotation.y = Math.PI / 2;
    head.add(g); h.userData.bowl = g;
  }
  return h;
}
// Puts the rider where the neck begins, whatever the neck is doing.
function seatRider() {
  const h = RID.hero, v = DG.view; if (!h || !v || !h.parent) return;
  const big = G.flight ? 1.22 : 1; // out there he is far from the camera: a little larger, so that you see yourself
  v.updateMatrixWorld(true); if (DG.bones.saddle) { // the new body brings its own seat, two horns to hold on to, and two rings for the feet
    const s = DG.bones.saddle; s.getWorldQuaternion(rdQ); s.getWorldPosition(rdP).add(rdV.set(0, 0.12 * DG.k - 0.9 * big, 0).applyQuaternion(rdQ)); h.position.copy(h.parent.worldToLocal(rdP)); h.quaternion.copy(rdQ); h.scale.setScalar(big); ridePose(h, 1, DG.bones); return;
  }
  const b = DG.bones.neck1 || DG.bones.chest; b.getWorldPosition(rdP); v.getWorldQuaternion(rdQ);
  rdP.add(rdV.set(0, RIDE_SEAT[0] * DG.k, RIDE_SEAT[1] * DG.k).applyQuaternion(rdQ)).add(rdV.set(0, -0.86, 0).applyQuaternion(rdQ));
  h.position.copy(h.parent.worldToLocal(rdP)); h.quaternion.copy(rdQ); h.scale.setScalar(1); ridePose(h);
}
function ridePose(h, reach = 1, B) {
  const u = h.userData; if (u.kind !== 'human') return; animateHuman(h, { speed: 0, clip: 'Driving_Loop' }, SC_TIME.value); h.updateMatrixWorld(true);
  // Knees apart, feet back: he is wider than any chair.
  const at = id => u.bones && u.bones[u.base.ids.indexOf(id)]; for (const [s, g] of [['R', -1], ['L', 1]]) { const th = at('thigh' + s) || at('upLeg' + s), sh = at('calf' + s) || at('leg' + s); if (th && sh && th.parent) { rdV.set(g * 0.62, 0.42, 0.42).applyMatrix4(h.matrixWorld); swingBone(th, sh, rdV, 1); } }
  if (B && B.grip_L && B.stirrup_L) { for (const [s, e] of [['R', 'R'], ['L', 'L']]) { const th = at('thigh' + s) || at('upLeg' + s), sh = at('calf' + s) || at('leg' + s), ft = at('foot' + s); if (sh && ft) { B['stirrup_' + e].getWorldPosition(rdV); swingBone(sh, ft, rdV, 0.9); } } for (const i of [0, 1]) aimArm(h, i, B['grip_' + (i ? 'L' : 'R')].getWorldPosition(rdV).clone(), reach); return; }
  for (const i of [0, 1]) aimArm(h, i, rdV.set((i ? 1 : -1) * 0.24, 1.06, 0.7).applyMatrix4(h.matrixWorld).clone(), reach); // the two horns that curl like the handles of a pot
}

// ---------- At the rim ----------

OWN_STEPS.p_ride = {
  at: () => (DG.mode ? { x: DG.x * PX, y: DG.z * PX } : null), hint: () => `Walk up to Dracofour, and press ${K('e')}.`,
  begin() { RID.mechs = null; remark(['aria', 'If my light goes out, {name}, do not go back for it. I know what going back costs.']); },
  step(dt) {
    if (G.planet.id === 'haven') { completeStep(); return; } // the game was closed in the middle of the ride
    const p = G.player, x = p.x / PX, z = p.y / PX;
    if (RID.world !== R.world) { RID.world = R.world; RID.mechs = null; }
    if (!RID.mechs && Math.hypot(x - RIM.x, z - RIM.z) < 14) rimAttack();
    if (RID.mechs) {
      RID.mechs = RID.mechs.filter(e => !e.dead);
      for (const e of RID.mechs) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < 9 * PX) { e.x += (e.x - p.x) / d * 90 * dt; e.y += (e.y - p.y) / d * 90 * dt; } } // they do not dare to come nearer than this
      if ((RID.lineT -= dt) <= 0 && RID.mechs.length) { const m = RID.mechs[0], dx = m.x / PX - x, dz = m.y / PX - z, l = Math.hypot(dx, dz) || 1; RID.lineT = 9; dragonClip('act', true, 0.15); DG.a = Math.atan2(m.x / PX - DG.x, m.y / PX - DG.z); fireLine(x + dx / l * 6.6, z + dz / l * 6.6, -dz / l, dx / l, 15); sfx('boom', 0.6); shakeCamera(6); }
    }
    if (DG.mode && Math.hypot(DG.x - x, DG.z - z) < 5.2 * Math.max(0.6, DG.k)) G.nearPlace = { kind: 'odd', text: `climb on ${DRAGON_NAME}`, use: rideHome };
  },
  skip() { rideHome(); },
};
function rimAttack() { // three walkers from the Gate; he has already decided about them
  const z = ZONE_BY_ID.void_gate; RID.mechs = []; RID.lineT = 1.6;
  for (const [x, y] of [[107, 46], [111, 45], [115, 47]]) { const e = makeEnemy(ENEMY_TYPES.mech_walker, z, x * PX, y * PX, { spawnT: 0, rim: true }); e.aware = true; G.enemies.push(e); RID.mechs.push(e); }
  sfx('horn', 0.8); shakeCamera(5);
}

// ---------- Climbing on, and up ----------

function rideHome() {
  if (G.cine || G.flight || G.warping || G.dialogue) return;
  const land = PLANET_BY_ID.haven; input.keys.clear(); Voice.stop(); KN.say.length = 0; // what she wanted to say at the rim is not said at home
  if (!DG.view) { G.warping = true; nightfall(1, 0.6); setTimeout(() => { rideLanded(); nightfall(0, 1.2); }, 700); return; } // no model, no ride: you are simply home
  rideTakeOff(() => { G.warping = true; startFlight(land, rideLanded); });
}
function ashClouds(path, n) { // towers of ash around the way up: [x, y, z] points
  const g = new THREE.Group(), rnd = seededRandom(11), list = [];
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt((i + rnd()) / n), q = path[Math.min(path.length - 1, Math.round(u * (path.length - 1)))], a = rnd() * TAU, r = (11 + rnd() * 46) * (1.3 - u * 0.85), glowing = i % 6 === 0;
    const m = new THREE.SpriteMaterial({ map: smokeTexture(), color: new THREE.Color(glowing ? '#7a3a26' : '#39343a').multiplyScalar(0.75 + rnd() * 0.6), transparent: true, opacity: 0, depthWrite: false, rotation: rnd() * TAU, fog: false }), s = new THREE.Sprite(m);
    s.position.set(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r * 0.6, q[2] + Math.sin(a * 2.3) * r * 0.8); s.userData.k = 0.5 + rnd() * 0.45; s.scale.setScalar(16 + rnd() * 32); g.add(s); list.push(s);
  }
  return { g, list };
}
function rideTakeOff(go) {
  const p = G.player, h = rideHero(), x0 = DG.x, z0 = DG.z, a0 = DG.a, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, y0 = terrainY(x0, z0);
  const f0 = [Math.sin(a0), Math.cos(a0)], r0 = [Math.cos(a0), -Math.sin(a0)], side = Math.sign((p.x / PX - x0) * r0[0] + (p.y / PX - z0) * r0[1]) || 1, foot = [x0 + f0[0] * 1.5 + r0[0] * side * 2.7, z0 + f0[1] * 1.5 + r0[1] * side * 2.7];
  const mid = WORLD.width / PX / 2, head = Math.atan2(mid - 8 - x0, mid + 6 - z0), hx = Math.sin(head), hz = Math.cos(head), T = { x: x0, y: y0, z: z0, yaw: a0, pitch: 0, roll: 0, vx: 0, ox: 0 }, path = [];
  const turn = a0 + Math.atan2(Math.sin(head - a0), Math.cos(head - a0));
  { let y = y0 + 27, s = 26; for (let i = 0; i <= 60; i++) { path.push([x0 + hx * s, y, z0 + hz * s]); s += 0.12 * (15 + 26 * i / 60); y += 0.12 * (9 + 30 * bez(clamp(i / 40, 0, 1))); } }
  const ash = ashClouds(path, 74); ash.g.visible = false; R.scene.add(ash.g); R.scene.add(h); h.visible = true;
  const put = () => { DG.x = T.x; DG.z = T.z; DG.y = T.y - hillAt(T.x, T.z); DG.a = T.yaw; DG.pitch = T.pitch; DG.roll = T.roll; };
  G.aboard = T; DG.film = true; dragonTo('film', { x: x0, z: z0, y: 0, a: a0, k: 1 }); R.heroHide = true; R.handsFree = true; stopMusic(); G.hush = true; G.telegraphs.length = 0; AIM.lastMove = -1e9;
  const done = () => { R.scene.remove(ash.g); for (const s of ash.list) s.material.dispose(); h.removeFromParent(); G.aboard = null; DG.film = false; DG.mode = ''; R.heroHide = false; R.handsFree = false; G.hush = false; RID.seat = null; nightfall(1); go(); };
  // The camera stands where nothing is in front of it.
  const inWay = e => { let n = 0; for (let i = 0; i < 8; i++) { const k = 1 - i / 11; if (blockedAt((x0 + (f0[0] * e[0] + r0[0] * e[1]) * k) * PX, (z0 + (f0[1] * e[0] + r0[1] * e[1]) * k) * PX, 0.9 * PX)) n += i < 3 ? 2 : 1; } return n; };
  const eye = [[10, 5 * side], [10, -5 * side], [10, 0], [8.5, 7 * side], [8.5, -7 * side], [11, 2 * side], [11, -2 * side]].map((e, i) => [e, inWay(e) + i * 0.1]).sort((a, b) => a[1] - b[1])[0][0];
  const eye0 = inWay([6.2, 6.4 * side]) <= inWay([6.2, -6.4 * side]) ? side : -side;
  RID.seat = seatRider;
  playCine([
    // One wing low. You climb on.
    { dur: 4.0, fov: 40, start: () => { dragonDo('mount', 'bow', true); if (AUDIO.ctx && NATURE.out) hiss(1.4, 0.16, 'lowpass', 300, 140, 0.1, 0, 0.7); },
      tick: t => {
        const k = clamp((t - 0.34) / 0.2, 0, 1); if (t > 0.3) at('jump', () => sfx('dash', 0.5)); if (t > 0.55) at('sit', () => { sfx('thump', 0.35); burst(x0 * PX, z0 * PX, '#6a5a54', 14, 1.6); }); if (t > 0.66) at('up', () => dragonClip('happy', true, 0.4)); if (t > 0.86) at('roar', () => dragonRoar(0.8));
        if (k >= 1) RID.seat = seatRider; else RID.seat = () => { seatRider(); rdO.copy(h.position); const e = easeIO(k); h.position.set(mix(foot[0], rdO.x, e), mix(0, rdO.y, e) + Math.sin(k * Math.PI) * 1.1, mix(foot[1], rdO.z, e)); if (k < 0.55) { h.rotation.set(0, Math.atan2(x0 + f0[0] * 1.2 - foot[0], z0 + f0[1] * 1.2 - foot[1]), 0); animateHuman(h, { speed: 0, clip: k > 0 ? 'Jump_Loop' : 'Idle_Loop' }, G.time); } };
      },
      at: (t, pos, look) => { const k = easeIO(t), r = 8.6 - k * 1.6; pos.set(x0 + f0[0] * r * 0.72 + r0[0] * eye0 * r * 0.75, y0 + 1.7 + k * 0.5, z0 + f0[1] * r * 0.72 + r0[1] * eye0 * r * 0.75); look.set(x0 + f0[0] * 1.3, y0 + 2.0 + k * 0.4, z0 + f0[1] * 1.3); } },
    // Four wings, and the ash lies flat.
    { dur: 3.2, fov: 50, start: () => { dragonClip('takeoff', true, 0.2); sfx('rushUp'); filmSay('ilse', 'Go! We will keep them busy. And bring my tent back!'); },
      tick: (t, dt) => { const k = clamp((t - 0.3) / 0.7, 0, 1); T.y = y0 + k * k * 9; T.x = x0 + f0[0] * k * k * 5; T.z = z0 + f0[1] * k * k * 5; T.pitch = -0.3 * bez(k); put(); if (t > 0.42) at('fly', () => dragonClip('fly', false, 0.3)); DG.pace = 1.5; if (t > 0.26) { at('go', () => { shakeCamera(16); shockwave(x0 * PX, z0 * PX, 1.4); sfx('lift'); }); for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, d = rand(80, 330) * (0.6 + k); puff(x0 * PX + Math.cos(a) * d, z0 * PX + Math.sin(a) * d, '#8a7a74', 0.4); } R.shake = Math.max(R.shake, 7 * (1 - k)); } },
      at: (t, pos, look) => { pos.set(x0 + f0[0] * eye[0] + r0[0] * eye[1], y0 + 0.9 + t * 0.5, z0 + f0[1] * eye[0] + r0[1] * eye[1]); look.set(T.x + f0[0] * 1.6, Math.max(y0 + 2.7, T.y + 2.2), T.z + f0[1] * 1.6); } },
    // Past the rim. Down there it is loud, and small.
    { dur: 4.2, fov: 54, start: () => { DG.pace = 1.2; },
      tick: (t, dt) => {
        const k = bez(t); T.yaw = mix(a0, turn, k); T.x = x0 + f0[0] * 5 * (1 - k) + hx * 26 * t * t; T.z = z0 + f0[1] * 5 * (1 - k) + hz * 26 * t * t; T.y = y0 + 9 + 18 * t; T.pitch = -0.34; T.roll = Math.sin(t * Math.PI) * -0.3; put();
        if (Math.random() < dt * 9 && RID.mechs) { const e = RID.mechs[Math.floor(Math.random() * RID.mechs.length)]; if (e) { sparks(e.x + rand(-20, 20), e.y + rand(-20, 20), '#ffd08a', 14, rand(0.6, 2.2)); flashLight(e.x, e.y, '#ffb060', 9); sfx('laser', 0.25); } } if (t > 0.6) at('bang', () => { const e = RID.mechs && RID.mechs[1]; if (e) { shockwave(e.x, e.y, 1.3); burst(e.x, e.y, '#ff9a4a', 50, 1.4); sfx('boom', 0.7); } });
      },
      at: (t, pos, look) => { const e = easeIO(t), b = head + Math.PI + mix(1.5, 0.35, e), r = mix(14, 17, e); pos.set(T.x + Math.sin(b) * r, T.y + mix(1.5, 5.5, e), T.z + Math.cos(b) * r); look.set(T.x + hx * 3 * e, T.y + 0.4 - (1 - e) * 1.5, T.z + hz * 3 * e); } },
    // Yours: up through towers of ash until there is nothing left to see.
    { dur: 7.4, fov: 62, cap: `${K('a')} ${K('d')} or the mouse: lean, and he leans with you`, start: () => { ash.g.visible = true; T.sx = T.x; T.sz = T.z; T.sy = T.y; T.s = 0; if (AUDIO.ctx && NATURE.out) hiss(7.4, 0.5, 'bandpass', 260, 1300, 0, 0, 0.6); },
      tick: (t, dt) => {
        let ax = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0); if (!ax && performance.now() / 1000 - AIM.lastMove < 3) ax = clamp(((AIM.sx / window.innerWidth) * 2 - 1) * 1.6, -1, 1);
        T.vx += (ax * 24 - T.vx) * Math.min(1, dt * 2.4); T.ox = clamp(T.ox + T.vx * dt, -46, 46); T.s += (15 + 26 * t) * dt; T.y += (9 + 30 * bez(clamp(t * 1.5, 0, 1))) * dt;
        T.x = T.sx + hx * T.s - hz * T.ox; T.z = T.sz + hz * T.s + hx * T.ox; T.pitch = mix(-0.34, -0.72, bez(clamp(t * 2, 0, 1))); T.roll = T.vx * 0.03; T.yaw = turn - T.vx * 0.014; put(); DG.pace = 1.1 + t * 0.5;
        for (const s of ash.list) s.material.opacity = s.userData.k * clamp((t - 0.02) * 5, 0, 1); nightfall(Math.pow(clamp((t - 0.62) / 0.34, 0, 1), 1.5)); R.shake = Math.max(R.shake, 1 + t * 4);
      },
      at: (t, pos, look) => { const c = Math.cos(T.pitch), s = -Math.sin(T.pitch), k = 15; pos.set(T.x - hx * k * c, T.y - k * s * 0.55 + 4.6, T.z - hz * k * c); look.set(T.x + hx * 8, T.y + 5.5 * s + 1.5, T.z + hz * 8); } },
  ], done, { rare: true });
}
function viewRider() { if (RID.seat && G.cine && RID.hero && RID.hero.parent === R.scene) RID.seat(); } // after the dragon has moved (js/world.js)

// ---------- The flight ----------

function ridePlan() {
  const sera = seraHome();
  return { ep: null, ride: true, title: 'The Ride Home', legs: [
    { k: 'launch', radio: [['ilse', 'All colonies: a dragon is leaving Pyra with a farmer on it. Do not shoot at it.']] },
    { k: 'foes', n: 4, secs: 45, text: 'Burn the raiders', radio: [['brann', 'Glacius wing. Is that a dragon? I am not writing a ticket for a dragon.'], ...(sera ? [['magpie', 'You have a DRAGON? I leave you alone for five minutes!']] : [])] },
    { k: 'quiet', secs: 25 },
    { k: 'approach', radio: [['tobi', 'I can see you from the roof! That is not a ship! THAT IS NOT A SHIP!']] }] };
}
function rideBegins(F) { // called by startFlight: he takes the place of the ship
  const h = rideHero(), v = DG.view; F.beast = { fire: 0, heat: 1, roll: 0, side: 1, puff: 0, t: 0 };
  F.model.visible = false; F.rel.add(v, h, DG.breath.m); DG.breath.hide(); h.visible = true; if (h.userData.bowl) h.userData.bowl.visible = true;
  v.visible = true; v.scale.setScalar(RIDE_K); DG.k = RIDE_K; DG.act = null; DG.clip = ''; dragonClip('fly', false, 0); DG.fire.age(2); 
  $('flight-hud').classList.add('ride'); nightfall(1); requestAnimationFrame(() => requestAnimationFrame(() => nightfall(0, 1.6)));
}
function rideEnds(F) { // before the flight throws its things away
  for (const o of [DG.view, RID.hero, DG.breath && DG.breath.m]) if (o) o.removeFromParent(); if (DG.view) R.scene.add(DG.view, DG.breath.m); if (DG.breath) DG.breath.hide(); DG.act = null; DG.clip = ''; DG.world = null; $('flight-hud').classList.remove('ride'); scoreTension(null);
}
// He cannot be shot down: a hit makes him roll and swear.
function rideHit(F, x, y) {
  const B = F.beast; if (B.roll > 0) return; B.roll = 1; B.side = x > F.x ? 1 : -1; F.bumpT = 0.8; F.hitT = 0.25; F.shake = Math.max(F.shake, 0.8); sfx('hurt', 0.4); dragonRoar(0.5); flightFx(F, F.x, F.y, 1, '#ffb060', 16, 14, 1.3, 0.5);
}
function fireTongues(F, o, d, n) {
  const f = F.fx; for (let j = 0; j < n; j++) { // tongues that spread and slow down
    const i = f.i = (f.i + 1) % f.n, s = 95 + Math.random() * 75, w = 9 + Math.random() * 7, hot = Math.random(); f.p.set([o.x, o.y, o.z + 0.5], i * 3); f.v.set([d.x * s + (Math.random() - 0.5) * w * 1.6, d.y * s + (Math.random() - 0.5) * w * 1.6, d.z * s], i * 3); const life = 0.5 + Math.random() * 0.45; f.k.set([life, life, 2.6 + Math.random() * 3.6, 0], i * 4); f.c.set(hot > 0.7 ? [1, 0.82, 0.42] : hot > 0.25 ? [1, 0.45, 0.1] : [0.75, 0.16, 0.03], i * 3);
  }
}
function rideGuns(F, guns, dt) { // fire instead of shots: near, wide, and it does not miss much
  const B = F.beast, on = guns && B.roll < 0.4 && (held(' ') || AIM.fire); B.t += dt; B.roll = Math.max(0, B.roll - dt * 1.15); B.fire = clamp(B.fire + (on ? dt * 6 : -dt * 4), 0, 1);
  if (B.fire > 0.05) { if (DG.clip !== 'flyact') dragonClip('flyact', false, 0.12); } else { const want = hasClip('fly_fast') && F.speed > FLIGHT.cruise * 1.25 ? 'fly_fast' : 'fly'; if (DG.clip !== want) dragonClip(want, false, 0.35); }
  if (!on || B.fire < 0.5) return;
  DG.view.updateMatrixWorld(true); dragonMouth(); const o = rdO.copy(dgP), d = rdD; if (F.lock && posOf(F.lock, d).z < 115) d.sub(o).normalize(); else d.set(F.x + F.vx * 0.35, F.y + F.vy * 0.35, 90).sub(o).normalize(); B.dir = d.clone();
  B.puff -= dt; if (B.puff <= 0) { B.puff = 0.55; if (AUDIO.ctx && NATURE.out) { hiss(0.7, 0.55, 'bandpass', 340, 900, 0, 0, 0.5); hiss(0.7, 0.3, 'lowpass', 120, 420, 0, 0, 0.7); } F.shake = Math.max(F.shake, 0.3); }
  fireTongues(F, o, d, 9);
  const burn = (q, n) => { const p = posOf(q, fv[2]), z = p.z - o.z; if (z < 0 || z > 112) return; const k = z / d.z, r = Math.hypot(p.x - o.x - d.x * k, p.y - o.y - d.y * k); if (r < 3.4 + z * 0.085 + (q.r || 2)) flightHit(F, q, n); };
  B.tick = (B.tick || 0) - dt; if (B.tick > 0) return; B.tick = 0.1; for (const e of [...F.foes]) if (!e.flee && e.t > 0) burn(e, 11); for (const r of F.rocks) if (!r.far && r.z < 80) burn(r, 14);
}
function viewRide(F, dt) { // his place, his wings and the two flames, every frame
  const B = F.beast, v = DG.view, launch = F.leg === 'launch', q = F.leg === 'quiet', lift = Math.sin(F.t * 1.9) * 0.22, turn = B.side * easeIO(B.roll) * TAU, mid = 2.1 * RIDE_K; // he rolls around his belly, not around his feet
  v.position.set(F.x + Math.sin(turn) * mid, F.y - 0.6 + lift + (1 - Math.cos(turn)) * mid, 0); v.rotation.set(-F.vy * 0.014 + (launch ? -0.5 * (1 - easeIO(clamp(F.st / 5, 0, 1))) : 0), F.vx * 0.007, -F.vx * 0.024 + turn + Math.sin(F.t * 0.7) * (q ? 0.1 : 0.03)); v.scale.setScalar(RIDE_K);
  DG.pace = q ? 0.62 : launch ? 1.3 : 0.95 + clamp((F.speed - FLIGHT.cruise) / 160, 0, 0.6); DG.clipT = (DG.clipT || 0) + dt; if (DG.act) DG.act.timeScale = DG.pace; DG.mix.update(dt); DG.fire.update(dt); DG.high.visible = true; DG.low.visible = false; for (const f of F.flame) f.visible = false;
  v.updateMatrixWorld(true); dragonMouth(); DG.breath.burn(B.fire > 0.3, dt, dgP, B.dir || dgD, 30 * B.fire, 1.5);
  RID.hero.visible = true; seatRider();
  // A breath of nothing at all; then somebody far away remembers the tune of home.
  if (q) { for (const e of F.foes) e.flee = true; if (!B.quiet) { B.quiet = 1; stopMusic(); G.hush = true; scoreHush(12); setText($('flight-stats'), ''); } if (B.quiet === 1 && F.st > 10) { B.quiet = 2; G.hush = false; startMusic(); scoreCue('ride', { hold: true }); } if ((B.wing = (B.wing || 0) - dt) < 0 && AUDIO.ctx && NATURE.out) { B.wing = 1.7; hiss(0.9, 0.12, 'lowpass', 240, 90, 0, 0, 0.8); } }
}

// ---------- From now on he flies beside you ----------

const wingFlies = F => !F.beast && !F.last && !F.road && kilnAge() === 3 && stepPast('h_lumen') && DG.load && DG.view && DG.mix;
function wingBegins(F) {
  const v = DG.view; F.wing = { x: 15, y: 3, z: 6, t: 0, wait: 4, foe: null, fire: 0, look: 0, roll: 0 }; F.rel.add(v, DG.breath.m); DG.breath.hide();
  v.visible = true; v.scale.setScalar(RIDE_K); DG.k = RIDE_K; DG.act = null; DG.clip = ''; dragonClip('fly', false, 0); DG.fire.age(2);
}
function wingEnds() { for (const o of [DG.view, DG.breath && DG.breath.m]) if (o) { o.removeFromParent(); R.scene.add(o); } if (DG.breath) DG.breath.hide(); DG.act = null; DG.clip = ''; DG.world = null; }
function viewWing(F, dt) { // off your left wing; one raider out of every wave is his
  const W = F.wing, v = DG.view; W.t += dt; W.wait -= dt; const war = F.leg === 'foes' || F.leg === 'escort' || F.leg === 'jammers', quiet = F.leg === 'launch' || F.leg === 'approach', wave = F.stage + ':' + (F.wave || 0);
  if (!W.foe && war && W.done !== wave && W.wait < 0 && !(F.verdict)) { const l = F.foes.filter(e => !e.flee && !e.rival && !e.ace && e.t > 1).map(e => [e, posOf(e, fv[2]).z]).filter(q => q[1] > 14 && q[1] < 120).sort((a, b) => a[1] - b[1])[0]; if (l) { W.foe = l[0]; W.done = wave; W.at = 0; dragonRoar(0.45); } }
  let tx = clamp(F.x + 15.5, -44, 44) + Math.sin(W.t * 0.6) * 1.6, ty = F.y + 2.4 + Math.sin(W.t * 0.83) * 1.3, tz = quiet ? 9 : 5; const e = W.foe; let on = false;
  if (e) {
    if (e.flee || e.hp <= 0 || !F.foes.includes(e) || (W.at += dt) > 9) { W.foe = null; W.wait = 5; } else {
      const p = posOf(e, fv[2]); tx = p.x + 3; ty = p.y + 2.5; tz = clamp(p.z - 17, -2, 90); v.updateMatrixWorld(true); dragonMouth(); const o = rdO.copy(dgP), d = rdD.copy(p).sub(o), r = d.length(); d.normalize();
      if (r < 24 && p.z > o.z) { on = true; W.dir = (W.dir || new THREE.Vector3()).copy(d); fireTongues(F, o, d, 6); if ((W.puff = (W.puff || 0) - dt) < 0) { W.puff = 0.55; if (AUDIO.ctx && NATURE.out) hiss(0.6, 0.3, 'bandpass', 340, 900, 0, 0, 0.5); } if ((W.tick = (W.tick || 0) - dt) < 0) { W.tick = 0.1; flightHit(F, e, e.maxHp ? e.maxHp * 0.16 : 14); } }
    }
  } else if (quiet) { tx = F.x + 11; ty = F.y + 1.6 + Math.sin(W.t * 0.8) * 0.8; } // he keeps looking in at the window
  const k = 1 - Math.exp(-dt * (e ? 2.3 : 1.5)), ox = W.x, oy = W.y; W.x += (tx - W.x) * k; W.y += (ty - W.y) * k; W.z += (tz - W.z) * k; W.fire = clamp(W.fire + (on ? dt * 6 : -dt * 4), 0, 1);
  const vx = (W.x - ox) / Math.max(dt, 0.004), vy = (W.y - oy) / Math.max(dt, 0.004); v.position.set(W.x, W.y - 0.6, W.z); v.rotation.set(-vy * 0.012, vx * 0.006 - (quiet ? 0.22 : 0), clamp(-vx * 0.02, -0.9, 0.9) + Math.sin(W.t * 0.7) * 0.05); v.scale.setScalar(RIDE_K);
  const want = W.fire > 0.05 ? 'flyact' : 'fly'; if (DG.clip !== want) dragonClip(want, false, 0.2); DG.pace = 1 + (e ? 0.35 : 0); if (DG.act) DG.act.timeScale = DG.pace; DG.mix.update(dt); DG.fire.update(dt); DG.high.visible = true; DG.low.visible = false;
  v.updateMatrixWorld(true); dragonMouth(); DG.breath.burn(W.fire > 0.3, dt, dgP, W.dir || dgD, 26 * W.fire, 1.5);
}
