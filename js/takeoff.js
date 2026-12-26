// Leaving a world without a cut: the engines wake on the pad, the Lumen lifts off over the land you were just walking on, you
// steer it up into the clouds, and it comes out above them, among the stars, where js/flight.js takes over. Landing goes the
// other way: fire, cloud, ground. One white sheet of cloud covers the moment where one scene becomes the other.

function cloudWhite(k, secs = 0) {
  const el = $('cloud');
  el.style.background = 'radial-gradient(ellipse 90% 70% at 50% 42%, #98a1ab 0%, #69727d 45%, #353c46 100%)'; // mood: a storm deck, not cream
  el.style.transition = secs ? `opacity ${secs}s ease-out` : 'none';
  el.style.opacity = k;
}

const TK = { v: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion() };
Object.assign(SFX, {
  spool: v => { tone('sawtooth', 38, 150, 3.2, 0.22 * v); tone('triangle', 190, 760, 3.2, 0.1 * v); noise(3.4, 0.45 * v, 'lowpass', 160, 1500); },
  lift: v => { sample('deep', 0.9 * v, 0.55); noise(5, 0.7 * v, 'lowpass', 1300, 220); tone('sine', 52, 30, 4.5, 0.7 * v); },
  rushUp: v => { noise(5.6, 0.6 * v, 'bandpass', 260, 2600); tone('sawtooth', 70, 190, 5.4, 0.1 * v); },
});

function takeOff(planetId, go) {
  const p = G.player, root = R.ship, ship = root && root.userData.ship;
  if (!ship || !storyFlag('ship')) { go(); return; }
  buildSculpt('fighter');
  const known = (G.prog.flown || []).includes(planetId), pace = known ? 0.62 : 1;
  const sx = root.position.x, sz = root.position.z, base = hillAt(sx, sz), T = { pos: new THREE.Vector3(sx, base + Math.max(1.2, ship.position.y), sz), yaw: root.rotation.y, pitch: 0, roll: 0, v: 0, vx: 0, x: 0, puffT: 0 };
  // Towards the middle of the land first, so that it rolls away underneath.
  const mid = WORLD.width / PX / 2, head = Math.atan2(mid - sx, mid - sz), fx = Math.sin(head), fz = Math.cos(head), rx = -fz, rz = fx, { view, far } = clearView(sx, sz), turn = T.yaw + Math.atan2(Math.sin(head - T.yaw), Math.cos(head - T.yaw)), yaw0 = T.yaw;
  // Towers of cloud around the way up, thicker and thicker.
  const clouds = new THREE.Group(), sprites = [], rnd = seededRandom(5), path = [];
  { let y = base + 31, z = 0; for (let i = 0; i <= 100; i++) { const t = i / 100; path.push([y, z]); y += 0.074 * (9 + 28 * bez(clamp(t * 1.5, 0, 1))); z += 0.074 * (16 + 34 * t); } }
  for (let i = 0; i < 90; i++) {
    const u = 0.16 + 0.84 * Math.sqrt((i + rnd()) / 90), [py, pz] = path[Math.min(100, Math.round(u * 100))], a = rnd() * TAU, r = (12 + rnd() * 50) * (1.25 - u * 0.75), low = rnd();
    const m = new THREE.SpriteMaterial({ map: smokeTexture(), color: lookOf(G.planet).real ? new THREE.Color(lookOf(G.planet).haze).lerp(R.skyColor, 0.25 + low * 0.45).multiplyScalar(0.95 - low * 0.6) : new THREE.Color(1, 1, 1).lerp(R.skyColor, 0.12 + low * 0.3).multiplyScalar(2.3 - low * 0.7), transparent: true, opacity: 0, depthWrite: false, rotation: rnd() * TAU, fog: false }), s = new THREE.Sprite(m);
    s.position.set(Math.cos(a) * r, py + Math.sin(a) * r * 0.7, pz + (rnd() - 0.5) * 20); s.userData.k = 0.45 + rnd() * 0.5; s.scale.setScalar(16 + rnd() * 34); clouds.add(s); sprites.push(s);
  }
  clouds.visible = false; R.scene.add(clouds);
  const flames = [-1, 1].map(g => { const f = glow('#8fd4ff', 3, g * 1.12, -0.12, -3.7, ship, 0.95); f.jet = jet(ship, g * 1.12, -0.12, -3.4, 0.27, '#4aa4ff'); return f; }), blast = glow('#bfe6ff', 9, 0, 0.4, 0, root, 0);
  engineFit(ship, flames); shipPilot(ship); const place = () => {
    ship.position.set(T.pos.x - sx, T.pos.y - hillAt(T.pos.x, T.pos.z), T.pos.z - sz).applyAxisAngle(TK.v.set(0, 1, 0), -root.rotation.y);
    ship.rotation.set(T.pitch, T.yaw - root.rotation.y, T.roll, 'YXZ');
    for (const f of flames) { f.scale.setScalar(2.2 + T.v * 0.01 + Math.random() * 0.4); f.jet.scale.set(0.29, 0.29, 0.3 + T.v * 0.036 + Math.random() * 0.4); }
  };
  // Since the ride home he does not let you fly alone: up beside you, off your left wing.
  const pal = kilnAge() === 3 && stepPast('h_lumen') && DG.view && dragonHere() ? { ax: sx - rx * 11 - fx * 3, az: sz - rz * 11 - fz * 3 } : null, beside = (shot, t) => {
    if (!pal) return; const k = shot === 0 ? 0 : shot === 1 ? bez(clamp((t - 0.12) / 0.8, 0, 1)) : 1, fx2 = shot === 2 ? 5 + Math.sin(G.time * 0.9) * 1.5 : 2, X = T.pos.x + fx * fx2 - rx * 12.5, Z = T.pos.z + fz * fx2 - rz * 12.5; DG.x = mix(pal.ax, X, k); DG.z = mix(pal.az, Z, k);
    DG.y = shot === 0 ? 0 : Math.max(0, mix(0, T.pos.y + (shot === 2 ? 0.8 + Math.sin(G.time * 1.3) * 0.7 : -1) - hillAt(DG.x, DG.z), k)); DG.a = shot === 0 ? Math.atan2(sx - DG.x, sz - DG.z) : mix(Math.atan2(sx - pal.ax, sz - pal.az), turn, clamp(k * 2, 0, 1)); if (shot === 2) DG.a = T.yaw; DG.pitch = shot === 0 ? 0 : T.pitch * k; DG.roll = shot === 2 ? T.roll * 0.8 : 0; DG.pace = 1.3;
    if (shot === 0) dragonClip('idle', false, 0.3); else if (shot === 1 && t < 0.42) { if (!pal.up) { pal.up = true; dragonClip('takeoff', true, 0.2); dragonRoar(0.5); } } else dragonClip('fly', false, 0.3);
  };
  if (pal) { if (blockedAt(pal.ax * PX, pal.az * PX, 60)) { pal.ax = sx - rx * 9 - fx * 6; pal.az = sz - rz * 9 - fz * 6; } DG.film = true; dragonTo('film', { x: pal.ax, z: pal.az, y: 0, a: DG.a, k: 1 }); }
  const dust = n => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = rand(60, 200); puff(sx * PX + Math.cos(a) * d, sz * PX + Math.sin(a) * d, '#d8ccb8', 0.3); } };
  G.aboard = T; AIM.lastMove = -1e9; stopMusic(); G.hush = true;
  const D = [2.9, 4.0, 7.4].map(d => d * pace);
  const done = () => {
    R.scene.remove(clouds); for (const s of sprites) s.material.dispose();
    if (pal) { DG.film = false; DG.mode = ''; } G.aboard = null; G.hush = false; cloudWhite(1); go();
  };
  playCine([
    // On the pad, at the height of a wheel: the engines spool up, the grass lies flat.
    { dur: D[0], fov: 40, start: () => { sfx('spool'); cloudWhite(0); const L = shipBody(ship); if (L) L.canopy(false).engines(1); },
      tick: (t, dt) => { T.pos.y = base + 1.2 + bez(clamp((t - 0.55) / 0.45, 0, 1)) * 2.4 + Math.sin(G.time * 31) * 0.02 * t; T.v = t * 26; blast.material.opacity = 0.75 * t; R.shake = Math.max(R.shake, 5 * t); dust(t > 0.2 ? 3 : 0); place(); beside(0, t); },
      at: (t, pos, look) => { const a = view - t * 0.1, r = Math.min(far, 12.5) - t * 1.2; pos.set(sx + Math.cos(a) * r, base + 1.35, sz + Math.sin(a) * r); look.set(sx, base + 1.8 + t * 1.3, sz); } },
    // Up past the roofs. Everything you did down there gets small.
    { dur: D[1], fov: 50, start: () => { sfx('lift'); shakeCamera(12); shipLegs(ship, false); },
      tick: (t, dt) => { const k = t * t; T.pos.y = base + 3.6 + k * 27; T.v = 26 + 40 * t; T.yaw = mix(yaw0, turn, bez(t)); T.pitch = -0.32 * bez(t); T.roll = Math.sin(t * Math.PI) * -0.16; T.pos.x = sx + fx * k * 9; T.pos.z = sz + fz * k * 9; blast.material.opacity = 0.75 * (1 - t); dust(t < 0.5 ? 3 : 0); place(); beside(1, t); },
      at: (t, pos, look) => { const v0 = Math.PI / 2 - (view - 0.1), end = v0 + Math.atan2(Math.sin(head + Math.PI - v0), Math.cos(head + Math.PI - v0)), a = mix(v0, end, bez(clamp(t * 1.3 - 0.3, 0, 1))), r = mix(Math.min(far, 12.5) - 1.2, 13, t); pos.set(T.pos.x + Math.sin(a) * r, mix(base + 1.35, T.pos.y + 3.8, bez(clamp(t * 2.2, 0, 1))), T.pos.z + Math.cos(a) * r); look.set(T.pos.x + fx * 4 * t, T.pos.y + 0.6 - t * 1.4, T.pos.z + fz * 4 * t); } },
    // Yours: bank left and right, through the towers of cloud, until there is nothing but white.
    { dur: D[2], fov: 62, cap: known ? '' : `${K('a')} ${K('d')} or the mouse: she is yours`, start: () => { sfx('rushUp'); scoreSwell(D[2] * 0.93, { cut: true, hush: 2.5 }); clouds.visible = true; clouds.position.set(T.pos.x, 0, T.pos.z); clouds.rotation.y = head; T.o = T.pos.clone(); T.along = 0; },
      tick: (t, dt) => {
        let ax = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
        if (!ax && performance.now() / 1000 - AIM.lastMove < 3) ax = clamp(((AIM.sx / window.innerWidth) * 2 - 1) * 1.6, -1, 1);
        T.vx += (ax * 26 - T.vx) * Math.min(1, dt * 2.6); T.x = clamp(T.x + T.vx * dt, -55, 55);
        T.v = 66 + t * 90; const climb = 9 + 28 * bez(clamp(t * 1.5, 0, 1)), g = climb / (16 + 34 * t); T.along += (16 + 34 * t) * dt / pace; T.pos.y += climb * dt / pace;
        T.pos.x = T.o.x + fx * T.along + rx * T.x; T.pos.z = T.o.z + fz * T.along + rz * T.x;
        T.g = g; T.pitch = mix(-0.32, -Math.atan(g), bez(clamp(t * 3, 0, 1))); T.roll = T.vx * 0.026; T.yaw = turn - T.vx * 0.012;
        for (const s of sprites) s.material.opacity = s.userData.k * clamp((t - 0.03) * 5, 0, 1);
        cloudWhite(Math.pow(clamp((t - 0.6) / 0.36, 0, 1), 1.6)); R.shake = Math.max(R.shake, 2 + t * 7); place(); beside(2, t);
      },
      at: (t, pos, look) => { const k = 13 + t * 2, up = T.pitch; TK.a.set(T.pos.x - fx * k * Math.cos(up) - rx * T.vx * 0.09, T.pos.y - k * Math.sin(-up) * 0.72 + 3.2, T.pos.z - fz * k * Math.cos(up) - rz * T.vx * 0.09); pos.copy(TK.a); look.set(T.pos.x + fx * 16, T.pos.y + 16 * Math.tan(-up) * 0.92 + 0.6, T.pos.z + fz * 16); } },
  ], done, { rare: true });
}
