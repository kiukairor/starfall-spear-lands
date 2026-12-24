// EARTH, the arrival, and the sound of the rain. earthArrive(done): down through the clouds, past the quarter that hangs in the sky and its one lit window, onto the wet square; then the ship's door opens.

// ---------- The rain one hears: a high hiss and a low patter, dull under a roof ----------
const ER = { k: 1, in: 0, g: null };
function earthRainSound(dt) { // every picture on Earth; without a picture it fades by itself, so nobody has to switch it off
  const ctx = AUDIO.ctx; if (!ctx || !NATURE.out || !AUDIO.noise) return; const t = ctx.currentTime;
  if (!ER.g || ER.ctx !== ctx) { ER.ctx = ctx; ER.g = ctx.createGain(); ER.g.gain.value = 0; ER.f = ctx.createBiquadFilter(); ER.f.type = 'lowpass'; ER.f.frequency.value = 9000; for (const [kind, f, q, v, rate] of [['highpass', 2600, 0.4, 0.10, 1], ['bandpass', 620, 0.5, 0.16, 0.72], ['bandpass', 1500, 0.9, 0.07, 0.41]]) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = AUDIO.noise; s.loop = true; s.playbackRate.value = rate; b.type = kind; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b).connect(g).connect(ER.f); s.start(); } ER.f.connect(ER.g).connect(NATURE.out); }
  const p = R.camera.position, roof = p.y < 60 && earthHallIn(p.x, p.z) ? 1 : 0; ER.in += ((G.cine && ER.film !== undefined ? ER.film : roof) - ER.in) * Math.min(1, dt * 5); const w = EL.u.uWet.value * clamp(1 - earthNow() * 1.5, 0, 1);
  ER.g.gain.cancelScheduledValues(t); ER.g.gain.setTargetAtTime((0.15 * clamp(1 - earthNow() * 1.5, 0, 1) + 0.85 * w) * mix(1, 0.42, ER.in) * ER.k, t, 0.15); ER.g.gain.setTargetAtTime(0, t + 0.7, 0.4); ER.f.frequency.setTargetAtTime(mix(9000, 520, ER.in), t, 0.08);
}

// ---------- What stands between the lens and the world: the ship's door, and drops on the glass ----------
function earthGlass() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, uniforms: { T: EL.u.uT, uO: { value: 1 }, uS: { value: 9 }, uD: { value: 0 }, uB: { value: 0 }, asp: { value: 1.6 } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, -0.999, 1.0); }',
    fragmentShader: `uniform float T, uO, uS, uD, uB, asp; varying vec2 vP; float h1(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.5); } float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vP * vec2(asp, 1.0), q = p / uS; vec4 o = vec4(0.0);
        // drops: some stay, some run
        if (uD > 0.0) for (int k = 0; k < 2; k++) { float s = k == 0 ? 3.2 : 6.5; vec2 g = p * s + float(k) * 7.3; g.y += k == 0 ? T * 0.10 : 0.0; vec2 id = floor(g), f = fract(g) - 0.5; float a = h1(id), b = h1(id + 31.0), life = fract(T * (0.05 + 0.07 * b) + a * 9.0), on = step(1.0 - 0.42 * uD, h1(id + 77.0)); vec2 c = (vec2(h1(id + 5.0), h1(id + 9.0)) - 0.5) * 0.5; c.y += (k == 0 ? -0.10 : 0.0) * life; vec2 v = f - c; v.x *= 1.15 + 0.5 * n1(g * 3.0); float r = (0.06 + 0.13 * b) * smoothstep(0.0, 0.04, life) * smoothstep(1.0, 0.72, life), d = length(v) / max(r, 0.001), in1 = smoothstep(1.0, 0.86, d) * on; vec2 n = v / max(r, 0.001);
          float li = smoothstep(0.15, 0.95, -n.y * 0.9 + n.x * 0.25) * smoothstep(1.0, 0.75, d), da = smoothstep(0.35, 1.0, n.y) * 0.75 + 0.18, sp = smoothstep(0.24, 0.10, length(n - vec2(-0.38, 0.42))); vec3 col = mix(vec3(0.010, 0.013, 0.020), mix(vec3(0.34, 0.38, 0.46), vec3(0.95, 0.60, 0.28), step(0.72, a)) * 0.55, li) + vec3(0.7) * sp; float al = in1 * clamp(da + li * 0.8 + sp, 0.0, 0.92) * uD; o = mix(o, vec4(col, 1.0), al); }
        // the door: two leaves, one up, one down
        vec2 w = vec2(1.02, 0.80 * uO), e = abs(q - vec2(0.0, 0.04)) - w + 0.10 * min(1.0, uO * 3.0); float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.10 * min(1.0, uO * 3.0), aa = fwidth(sd) + 0.001, leaf = smoothstep(-aa, aa, sd);
        if (uO < 0.004) leaf = 1.0; float seam = exp(-abs(q.y - 0.04) * 60.0) * step(abs(q.x), 1.0) * smoothstep(0.03, 0.0, uO), rib = smoothstep(0.012, 0.0, abs(abs(q.x) - 0.52)) + smoothstep(0.010, 0.0, abs(fract(q.y * 2.4 + 0.1) - 0.5) / 2.4) * 0.6, rimL = exp(-max(sd, 0.0) * 9.0) * uO, wear = n1(q * 9.0) * 0.6 + n1(q * 31.0) * 0.4;
        vec3 metal = vec3(0.010, 0.012, 0.016) * (0.5 + wear) + vec3(0.010, 0.013, 0.018) * rib + mix(vec3(0.20, 0.26, 0.36), vec3(0.50, 0.32, 0.16), smoothstep(-0.4, 0.5, -q.y)) * rimL * rimL * (0.25 + 0.5 * wear) + vec3(0.7, 0.8, 1.0) * seam * uB; o = mix(o, vec4(metal, 1.0), leaf); if (leaf < 0.5 && o.a < 0.02) discard; gl_FragColor = o; }` })); m.frustumCulled = false; m.renderOrder = 999; return m;
}

// ---------- The arrival ----------
const EARTH_STAND = [562, 384, 2.49]; // where one stands afterwards, and looks: at the quarter in the sky
function earthArrive(done) {
  const p = G.player, [hx, hz, ha] = EARTH_STAND, S = shipPos(), sx = S.x / PX, sz = S.y / PX, [qx, qz] = EARTH_HOLE, Y = EARTH_SKYQ.y, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, on = () => AUDIO.ctx && NATURE.out; let glass = null;
  p.x = hx * PX; p.y = hz * PX; p.angle = R.cam.yaw = ha; p.dashT = 0; input.keys.clear(); G.hush = true; scoreHush(24); if (R.aria) R.aria.visible = false; cloudWhite(1); const day = !!(G.prog.earth && G.prog.earth.dawn); /* who comes back in the morning: over the town and down, dry, in ten seconds */ if (!day) ER.film = 1; else G.hush = false;
  const clean = () => { if (glass) { R.scene.remove(glass); glass.geometry.dispose(); glass.material.dispose(); glass = null; } R.heroHide = false; R.heroNod = 0; G.hush = false; ER.film = undefined; if (R.aria) R.aria.visible = true; cloudWhite(0, 0.3); }, pane = f => { if (!glass) return; const u = glass.material.uniforms; u.asp.value = window.innerWidth / window.innerHeight; f(u); };
  const a = Math.atan2(387 - qz, 540 - qx), wx = qx + Math.cos(a) * 55 * 0.80 + Math.cos(a) * 4.6, wz = qz + Math.sin(a) * 45 * 0.80 + Math.sin(a) * 4.6, wy = Y + 8.2; // the window
  const smooth = (P, t) => { const n = P.length - 1, u = clamp(t, 0, 0.9999) * n, i = Math.floor(u), f = u - i, q = k => P[clamp(k, 0, n)], c = d => { const A = q(i - 1)[d], B = q(i)[d], C = q(i + 1)[d], D = q(i + 2)[d]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); }; return [c(0), c(1), c(2)]; };
  // 1. Down out of the cloud: a town at night, broken, and under it stars.
  const E1 = [[566, 196, 700], [540, 158, 640], [512, 124, 580], [486, 100, 526]], L1 = [[436, 10, 470], [424, 24, 474], [408, 50, 488], [402, 70, 500]];
  const fall = { dur: 6.2, fov: 58, start: () => { R.heroHide = true; if (!day) { glass = earthGlass(); R.scene.add(glass); } cloudWhite(0, 0.55); if (!day) setTimeout(() => { if (G.cine && G.cine.shots[0] === fall) EL.sky.uniforms.uFlash.value = 0.9; }, 700); if (on()) { hiss(7.4, 0.34, 'bandpass', 300, 760, 0, 0, 0.7); voice('sine', 62, 44, 6.4, 0.20, 0, 0, 1.2); } }, tick: t => pane(u => { u.uO.value = 1; u.uS.value = 9; u.uD.value = 0.55 * smoothK(t, 0.12, 0.4); }), at: (t, pos, look) => { const k = 0.17 + 0.83 * (0.65 * t + 0.35 * easeIO(t)); EL.sky.uniforms.uFlash.value *= 0.955; pos.set(...smooth(E1, k)); look.set(...smooth(L1, k)); R.shake = Math.max(R.shake, 1.4 * (1 - t)); } };
  // 2. Past the quarter. One window. Somebody is awake.
  const E2 = [[466, 72, 448], [462, 78, 462], [452, wy - 2, 472], [wx + (Math.cos(a) * 15), wy + 0.2, wz + Math.sin(a) * 15]], L2 = [[398, 74, 506], [402, 78, 504], [mix(410, wx, 0.6), wy - 2, mix(500, wz, 0.6)], [wx, wy + 0.4, wz]];
  const pass = { dur: 7.0, fov: 54, tick: t => { pass.fov = mix(56, 40, easeIO(t)); pane(u => { u.uD.value = 0.4 * (1 - t); }); if (t > 0.35) at('m', () => { if (on()) { voice('sine', 587, 587, 3.2, 0.05, 0, 0.1, 0.3); voice('sine', 440, 440, 3.6, 0.04, 1.1, -0.1, 0.3); } }); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(...smooth(E2, k)); look.set(...smooth(L2, k)); } };
  // 3. The square: she comes down on her engines, and the wet stone shows her twice.
  const gy = hillAt(sx, sz), land = { dur: 4.3, fov: 50, start: () => { G.landT = 3.7; if (on()) { hiss(4.0, 0.6, 'lowpass', 900, 180, 0, 0.1, 0.8); voice('sawtooth', 74, 38, 3.8, 0.10, 0, 0.1, 0.4); } }, tick: () => pane(u => { u.uD.value = 0.25; }), at: (t, pos, look) => { const k = easeIO(t); pos.set(sx - 10 + k * 1.0, hillAt(sx - 10, sz + 13) + 0.45, sz + 13 - k * 1.2); look.set(sx + 0.5, gy + mix(9.0, 3.6, easeIO(clamp(t * 1.25, 0, 1))), sz - 4); } };
  // 4. Dark. Rain on the hull. Then the door.
  const dx = Math.cos(ha), dz = Math.sin(ha), door = { dur: 10.5, fov: 62,
    start: () => { G.landT = 0; R.heroHide = false; R.heroNod = 0; ER.film = 1; pane(u => { u.uO.value = 0; u.uS.value = 1; u.uD.value = 0; u.uB.value = 0; }); if (on()) voice('sine', 48, 40, 1.4, 0.3, 0, 0, 0.02); },
    tick: t => { const s = t * 10.5, o = easeIO(clamp((s - 1.5) / 2.3, 0, 1)), g = clamp((s - 3.0) / 3.4, 0, 1); pane(u => { u.uB.value = smoothK(s, 1.0, 1.5); u.uO.value = o; u.uS.value = 1 + 7 * g * g; u.uD.value = 0.5 * smoothK(s, 5.2, 7.5) * (1 - smoothK(s, 9.4, 10.4)); }); ER.film = 1 - o;
      if (s > 1.45) at('d', () => { if (on()) { hiss(2.2, 0.5, 'bandpass', 240, 520, 0, 0, 1.2); voice('sawtooth', 46, 62, 2.1, 0.09, 0, 0, 0.2); hiss(0.3, 0.6, 'lowpass', 500, 120, 0, 0, 0.7); } }); if (s > 3.75) at('e', () => { if (on()) { voice('sine', 70, 38, 0.5, 0.5, 0, 0, 0.004); hiss(0.25, 0.4, 'lowpass', 700, 160, 0, 0, 0.7); } });
      R.heroNod = 0.42 * easeIO(clamp((s - 6.2) / 1.8, 0, 1)) * (1 - smoothK(s, 9.6, 10.5)); },
    at: (t, pos, look) => { const s = t * 10.5, w = easeIO(clamp((s - 2.6) / 6.4, 0, 1)), r = mix(12.4, 4.6, w), side = mix(0.6, 1.5, w), bob = Math.sin(s * 5.2) * 0.022 * (1 - w) * w * 4, x = hx - dx * r - dz * side, z = hz - dz * r + dx * side, up = easeIO(clamp((s - 4.4) / 3.6, 0, 1)), gd = hillAt(x, z); door.fov = mix(62, 56, up); pos.set(x, gd + mix(2.3, 1.75, w) + bob, z); const far = 60, e = mix(-0.05, 0.215, up); look.set(x + Math.cos(ha + mix(0.10, 0.02, up)) * far, pos.y + e * far, z + Math.sin(ha + mix(0.10, 0.02, up)) * far); } };
  if (day) { land.dur = 3.6; land.tick = () => {}; land.end = () => { R.heroHide = false; }; if (typeof EARTH_SAYS !== 'undefined') { fall.title = G.planet.name; fall.cap = EARTH_SAYS.morning[0]; } }
  playCine(day ? [fall, land] : [fall, pass, land, door], () => { clean(); G.landT = 0; R.cam.yaw = p.angle = ha; R.cam.ready = false; done(); }, { rare: true });
}
// Arrived at the end of the last drive. The street ends behind houses, so that one has driven to something one has not seen: before the first step the root itself, from the square, from its foot up to the quarter it still holds.
function rootSeen(then) {
  const o = typeof ROOT_TOWN !== 'undefined' && ROOT_TOWN.o; if (!o || !o.visible || G.cine || G.flight) { then(); return; }
  const [qx, qz] = EARTH_HOLE, x0 = ROOT_TOWN.x, z0 = ROOT_TOWN.z, y0 = o.position.y, on = AUDIO.ctx && NATURE.out, up = { dur: 5.6, fov: 56,
    start: () => { if (on) { voice('sine', 40, 25, 3.0, 0.11, 0, 0, 0.5); hiss(1.6, 0.26, 'lowpass', 300, 70, 0.2, 0, 1.0); hiss(0.4, 0.14, 'bandpass', 900, 300, 1.3, 0, 1.2); } },
    at: (t, pos, look) => { const k = easeIO(clamp((t - 0.10) / 0.78, 0, 1)), x = mix(466, 460, t), z = mix(511, 517, t); up.fov = mix(52, 62, k); pos.set(x, hillAt(x, z) + mix(1.5, 1.9, k), z); look.set(mix(x0, mix(x0, qx, 0.35), k), y0 + mix(3, 45, k), mix(z0, mix(z0, qz, 0.35), k)); R.shake = Math.max(R.shake, 0.5 * (1 - t)); } };
  playCine([up], then); G.cine.born += 900; // one press or click leaves it, for whoever has been here before; but not the key or the button with which one came to a stop
}
function smoothK(x, a, b) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
