// What comes to the glass wall of the Hall in the last minutes of the night: the wave, the water behind it, the keeper's eye, its breath.
// All of it is painted into the west wall itself (js/hallbuild.js, hallGlass), looked at through the glass, so it moves against the
// iron as you walk; it costs one large pane and nothing when nothing is there.
//   HALL_W   how high the water stands behind the glass (0..1) | how far from the glass the front of the wave still is (metres) |
//            how much of the roof's snow has fallen (0..1) | how far the keeper is away (0 at the glass, 1 gone)
//   HALL_E   how open the eye is (0..1) | where it looks (across, up; -1..1) | how wide the pupil is (0 a slit, 1 wide)
//   HALL_S   how far the pale inner skin has slid over the eye (0..1)

const HALL_W = { value: new THREE.Vector4(0, 60, 0, 1) }, HALL_E = { value: new THREE.Vector4(1, 0, 0, 1) }, HALL_S = { value: new THREE.Vector4(0, 0, 0, 0) };
const HALL_FILM = { seen: 3.4, strike: 4.7, struck: 5.1, rise: 2.6, meet: 2.4, narrow: 4.1, blink: 5.4, breath: 9.0, say: 10.2, clear: 13.6, sink: 14.0, end: 17.6 }; // seconds

const KEEPER_GLSL = `
  // The keeper's eye. q: across and up, 1 is the corner of the lid. Old, gentle; more a whale's than a monster's.
  vec2 lids(float x, float open) { float k = clamp(1.0 - x * x, 0.0, 1.0), a = pow(k, 0.72); float lo = -0.30 * a - 0.05 * x * k + 0.05 * x; return vec2(lo, mix(lo + 0.012, 0.46 * a + 0.08 * x * k + 0.05 * x, open)); }
  float hide(vec2 q, float open) { // the skin's relief: long folds that follow the lids, wrinkles across them, pores
    vec2 l = lids(clamp(q.x, -1.0, 1.0), open); float side = max(abs(q.x) - 1.0, 0.0), dy = q.y > (l.x + l.y) * 0.5 ? q.y - l.y : l.x - q.y, d = length(vec2(side, max(dy, 0.0))), up = step((l.x + l.y) * 0.5, q.y);
    vec2 w = vec2(n2(q * 2.6), n2(q * 2.6 + 7.0)) - 0.5; float some = smoothstep(0.25, 0.75, n2(q * vec2(1.7, 3.1) + 5.0)), f = sin((d + 0.16 * w.x + 0.07 * w.y + 0.03 * n2(q * 9.0)) * mix(15.0, 21.0, 1.0 - up)) * exp(-d * 1.7) * smoothstep(0.0, 0.07, d) * (0.35 + 1.1 * some); f += 0.35 * sin((d + 0.10 * w.y) * 47.0) * exp(-d * 3.0) * smoothstep(0.02, 0.09, d) * (1.0 - some);
    float brow = exp(-pow((d - 0.62) * 3.2, 2.0)) * up * 1.5, cross_ = pow(n2(vec2(atan(q.y, q.x) * 13.0 + w.y * 3.0, d * 2.4)), 2.0) * smoothstep(0.05, 0.4, d);
    return f * 0.46 + brow * 1.2 + cross_ * 0.40 + n2(q * 7.0 + w * 2.0) * 0.20 + n2(q * 23.0) * 0.08 + 0.35 * smoothstep(0.10, 0.0, d);
  }
  vec3 keeper(vec2 q, vec4 eye, out float there) {
    vec2 l = lids(clamp(q.x, -1.0, 1.0), eye.x); float h = hide(q, eye.x);
    #ifdef LITE
      vec3 n = normalize(vec3(0.0, h - 0.4, 0.8));
    #else
      float hx = hide(q + vec2(0.012, 0.0), eye.x) - h, hy = hide(q + vec2(0.0, 0.012), eye.x) - h; vec3 n = normalize(vec3(-hx, -hy, 0.055));
    #endif
    float r = length(q * vec2(0.62, 0.86)); there = smoothstep(2.1, 0.75, r + 0.25 * (n2(q * 0.9) - 0.5));
    vec3 hideC = mix(vec3(0.050, 0.068, 0.082), vec3(0.10, 0.12, 0.13), n2(q * 1.7) * 0.7 + 0.3 * n2(q * 6.0)); hideC *= 0.16 + 1.25 * max(dot(n, normalize(vec3(0.25, 0.75, 0.6))), 0.0); hideC += vec3(0.10, 0.17, 0.21) * pow(max(dot(n, normalize(vec3(0.1, 0.45, 0.85))), 0.0), 22.0) * 0.55;
    float in_ = smoothstep(-0.010, 0.010, q.y - l.x) * smoothstep(-0.010, 0.010, l.y - q.y) * step(abs(q.x), 1.0);
    // The ball: nearly black at its rim; an iris of pale silver, fine as hoar frost, that goes down into a cold green; a pupil that lies on its side.
    vec2 c = q - vec2(0.02 + 0.26 * eye.y, 0.055 + 0.15 * eye.z); float ir = length(c), an = atan(c.y, c.x), fib = n2(vec2(an * 11.0 + 0.8 * n2(vec2(an * 3.0, ir * 9.0)), ir * 4.0)) * 0.55 + n2(vec2(an * 34.0, ir * 7.0)) * 0.45;
    vec3 ball = mix(vec3(0.055, 0.066, 0.072), vec3(0.020, 0.026, 0.032), smoothstep(0.45, 0.9, length(q))); ball += vec3(0.020, 0.030, 0.034) * smoothstep(0.60, 0.8, n2(vec2(an * 7.0, ir * 3.0)));
    vec2 pq = vec2(c.x * mix(0.52, 0.86, eye.w), c.y * (mix(3.6, 1.05, eye.w) + 0.9 * abs(c.x))); float pup = length(pq) + 0.010 * (fib - 0.5), deep = max(smoothstep(0.31, 0.13, pup), 0.85 * smoothstep(0.27, 0.07, ir + 0.05 * (fib - 0.5)));
    vec3 iris = mix(vec3(0.27, 0.325, 0.345), vec3(0.055, 0.080, 0.092), smoothstep(0.20, 0.40, ir)) * (0.42 + 0.75 * fib * fib + 0.30 * fib); iris = mix(iris, vec3(0.010, 0.085, 0.066) * (0.45 + 1.2 * fib), deep * 0.90); iris += vec3(0.010, 0.075, 0.055) * exp(-pow((pup - 0.17) * 17.0, 2.0));
    iris *= 0.50 + 0.80 * smoothstep(0.30, -0.30, c.y); iris *= 1.0 - 0.80 * smoothstep(0.34, 0.41, ir); // light gathers low in it, as in a deep glass
    ball = mix(ball, iris * 1.45, smoothstep(0.415, 0.390, ir)); ball *= 1.0 - 0.985 * smoothstep(0.128, 0.112, pup);
    ball *= smoothstep(-0.02, 0.24, l.y - q.y) * 0.8 + 0.2; ball *= smoothstep(-0.01, 0.10, q.y - l.x) * 0.4 + 0.6;
    // The inner skin: milky, veined, wet at its edge. It comes from the corner, before the lids move, and goes after them.
    float sx = mix(-1.25, 1.25, skin.x) + 0.16 * q.y * q.y - 0.10 * q.y, over = smoothstep(0.012, -0.012, q.x - sx); vec3 film = mix(vec3(0.095, 0.125, 0.130), vec3(0.17, 0.21, 0.215), n2(q * vec2(2.0, 5.0))) * (0.75 + 0.35 * smoothstep(0.55, 0.75, n2(vec2(q.x * 3.0 + n2(q * 4.0) * 1.2, q.y * 13.0)))); film *= smoothstep(-0.02, 0.2, l.y - q.y) * 0.6 + 0.4;
    ball = mix(ball, film + ball * 0.22, over * 0.94); ball += vec3(0.20, 0.27, 0.28) * smoothstep(0.035, 0.0, abs(q.x - sx)) * step(0.001, skin.x) * step(skin.x, 0.999) * 0.6;
    // In it, very small, the door of the Hall and the snow-light outside; and the wet of the lid.
    vec2 dr = c - vec2(-0.115, 0.150); float door = smoothstep(0.020, 0.012, abs(dr.x)) * smoothstep(0.050, 0.038, abs(dr.y)); ball += vec3(0.62, 0.80, 0.95) * (door * 1.1 + 0.14 * exp(-dot(dr, dr) * 190.0)) * (1.0 - 0.6 * over); ball += vec3(0.11, 0.17, 0.19) * exp(-pow((q.y - l.x - 0.018) * 60.0, 2.0)) * 0.8; ball += vec3(0.05, 0.08, 0.09) * smoothstep(0.3, 0.0, length(c - vec2(0.12, 0.20))) * 0.5;
    return mix(hideC, ball, in_);
  }
  vec3 lakeBehind(vec3 at, vec3 ray, float lev, vec4 eye, float gone, float t) { // at: the point of the glass, ray: on through it
    float h = lev - at.y, day = exp(-max(h, 0.0) * 0.11); vec3 w = mix(vec3(0.0035, 0.0085, 0.014), vec3(0.018, 0.070, 0.092), day); w *= 0.8 + 0.4 * n2(vec2(at.z * 0.10 + t * 0.05, at.y * 0.07 - t * 0.04));
    vec3 toW = ray / max(-ray.x, 0.12); w += vec3(0.03, 0.10, 0.12) * day * smoothstep(0.5, 0.9, n2(vec2((at.z + toW.z * 5.0) * 0.45 + sin(at.y * 0.1 + t * 0.2), t * 0.10 + at.y * 0.03)));
    if (gone < 0.995) { vec2 q = vec2(-(at.z + toW.z * 11.0 - 32.0), at.y + toW.y * 11.0 - 13.0 + gone * gone * 20.0) / (10.5 * (1.0 - 0.35 * gone)); float there; vec3 k = keeper(q, eye, there); float near = (1.0 - gone) * (1.0 - gone); w = mix(w, w * 0.35, there * near * 0.9); w = mix(w, k + w * 0.35, there * near); }
    #ifndef LITE
    for (int i = 0; i < 3; i++) { float d = 1.5 + 4.0 * float(i); vec2 p = vec2(at.z + toW.z * d, at.y + toW.y * d - t * (0.5 + 0.25 * float(i))) * (0.55 - 0.08 * float(i)); vec2 id = floor(p), f = fract(p) - 0.5; float s = h1(id + float(i) * 31.0); vec2 o = (vec2(h1(id + 5.0), h1(id + 9.0)) - 0.5) * 0.7; float r = 0.02 + 0.10 * pow(s, 9.0); w += vec3(0.16, 0.30, 0.35) * smoothstep(r, r * 0.4, length((f - o) * vec2(1.0, 0.8 + 0.4 * s))) * step(0.55, s) * (0.10 + 0.5 * day); } // motes, and splinters of ice on their way up
    #endif
    return w;
  }`;

// The water itself, called at the end of the west wall's shader. col, a: what the glass alone would show.
const LAKE_AT_GLASS = `
  if (wave.x > 0.001 || wave.y < 59.0) {
    vec3 ray = normalize(vW - cameraPosition); float t = fog.w; if (cameraPosition.x > vW.x && ray.x < -0.02) {
      if (wave.y < 59.0 && wave.x < 0.5) { // still coming: a wall of dark water with a broken white head, seen where the look meets it
        vec3 hit = vW + ray * (wave.y / -ray.x); float z = hit.z - 32.0, top = (23.0 + 7.0 * smoothstep(40.0, 0.0, wave.y)) * (0.86 + 0.20 * n2(vec2(z * 0.13, t * 0.7)) + 0.07 * n2(vec2(z * 0.6, t * 2.1))), in_ = smoothstep(top + 0.7, top - 0.7, hit.y);
        float k = hit.y / top, curl = n2(vec2(z * 0.55 + n2(hit.zy * 0.4) * 2.4, hit.y * 0.30 + t * 2.6)) * 0.38 + n2(vec2(z * 1.9 + n2(hit.zy * 1.1) * 1.5, hit.y * 0.8 + t * 4.6)) * 0.36 + n2(vec2(z * 6.5, hit.y * 1.9 + t * 8.0)) * 0.26, foam = smoothstep(0.52, 0.80, curl + 0.42 * smoothstep(0.60, 1.0, k) + 0.30 * smoothstep(0.16, 0.0, k)) * (0.45 + 0.75 * n2(vec2(z * 4.0, hit.y * 1.2 + t * 6.0)));
        vec3 body = mix(vec3(0.006, 0.030, 0.045), vec3(0.03, 0.20, 0.25), pow(k, 2.5)); body = mix(body, vec3(0.42, 0.56, 0.64), foam); body = mix(body, low, 1.0 - exp(-wave.y * 0.012)); col = mix(col, body, in_); a = max(a, in_ * 0.985);
        float spray = smoothstep(6.0, 0.0, hit.y - top) * n2(vec2(z * 0.7, hit.y * 0.5 + t * 4.0)) * (1.0 - in_); col = mix(col, vec3(0.45, 0.58, 0.66), spray * 0.7); a = max(a, spray * 0.6);
      } else { // it is here
        float lev = wave.x * 34.0 + 0.35 * sin(vW.z * 0.7 + t * 1.1) + 0.2 * sin(vW.z * 1.9 - t * 1.7), in_ = smoothstep(lev + 0.06, lev - 0.06, vW.y); vec3 w = lakeBehind(vW, ray, lev, eye, wave.w, t);
        w += vec3(0.20, 0.32, 0.36) * exp(-abs(lev - vW.y) * 5.0) * step(vW.y, lev); float slide = n2(vec2(p.x * 1.1 + n2(p * 0.5) * 1.6, p.y * 0.22 + t * 0.55)) * 0.55 + n2(vec2(p.x * 5.0, p.y * 0.5 + t * 1.5)) * 0.45, sheet2 = fog.y * smoothstep(0.52, 0.86, slide + 0.22 * fog.y); w = mix(w, vec3(0.36, 0.48, 0.55), sheet2 * 0.85); // broken ice slides down the pane
        w = mix(w, low * (0.35 + 0.5 * frost), 0.30 * frost); col = mix(col, w, in_); a = max(a, in_);
      }
    }
  }`;

// ---------- The rules of it, called from stepHall (js/hall.js) ----------

function waveCreeps(dt) { // from the first dying lamp on: far behind you it comes down, very slowly, white in the blue
  const u = LAKE_TIME.value, L = R.lake; if (!L || HS.fall === undefined || HS.fall < 0) return; HS.fall += dt; if (HS.blow || HS.flood) return;
  L.film = true; u.x = 0.33 * Math.min(1, HS.fall / 62) ** 1.4; u.y += dt * 0.6; u.z += dt * 0.7; if (HS.fall > 3 && !HS.cracked) { HS.cracked = 1; iceCrack(1); shakeCamera(3); }
}
function stepBlow(B) { // heard long before it is seen: the ice lets go, the floor hums, every glass in the cases begins to tremble, then nothing at all, then it is here
  const f = HALL_FILM, u = LAKE_TIME.value, L = R.lake, k = clamp((B.t - f.seen) / (f.strike - f.seen), 0, 1), hum = clamp(B.t / (f.seen - 0.5), 0, 1); L.film = true; if (B.x0 === undefined) { B.x0 = u.x; waveComes(f.seen); }
  u.x = mix(B.x0, 0.62, k * k); u.y += 1 / 60; u.z += hum / 40; HALL_W.value.y = k <= 0 ? 60 : B.t < f.strike ? 40 * (1 - k * k) + 0.2 : 60; R.shake = Math.max(R.shake, k > 0 ? 5 + k * 13 : B.t > f.seen - 0.5 ? 0 : hum * hum * 4.5);
  if (B.t >= f.strike && !B.hit) { B.hit = 1; HS.flood = { t: 0 }; HALL_W.value.x = 1; HS.struck = 1; shakeCamera(30); sfx('impact'); hallBell(); if (R.lakeWave) R.lakeWave.visible = false; if (R.lakeBits) for (const o of R.lakeBits) o.visible = false; }
}
function stepEye(E, dt) {
  const f = HALL_FILM, t = E.t, w = HALL_W.value, e = HALL_E.value, p = G.player, px = p.x / PX, pz = p.y / PX, far = Math.max(12, px - 45); if (!E.on) { E.on = 1; w.x = Math.max(w.x, 1); HS.flood = HS.flood || { t: 9 }; scoreHush(12); }
  w.w = t < f.sink ? 1 - easeIO(clamp(t / f.rise, 0, 1)) : easeIO(clamp((t - f.sink) / 3.2, 0, 1));
  // One slow blink: first the inner skin slides across from the corner, then the lids meet; then all of it the other way round.
  const s = t - f.blink, go = (a, b) => easeIO(clamp((s - a) / (b - a), 0, 1)); HALL_S.value.x = go(0, 0.8) - go(1.9, 2.8); e.x = 1 - 0.995 * (go(0.55, 1.2) - go(1.5, 2.3));
  // It comes up looking somewhere else, takes its time, and then it finds you, wherever you stand, and stays with you.
  const seen = easeIO(clamp((t - f.meet) / 1.7, 0, 1)), gx = mix(0.85, -clamp((pz - 32) / far * 8, -1, 1), seen), gy = mix(0.15, clamp(-9 / far * 2.4, -1, -0.25), seen), k = 1 - Math.exp(-dt * 3.2); if (E.t <= dt * 1.5) { e.y = 0.85; e.z = 0.15; } e.y += (gx - e.y) * k; e.z += (gy - e.z) * k;
  e.w = 1 - 0.93 * easeIO(clamp((t - f.narrow) / 0.55, 0, 1)) + 0.10 * Math.sin(t * 1.3) * clamp(t - f.narrow - 1, 0, 1);
  if (t > f.breath && !E.out) { E.out = 1; keeperBreath(); } if (t > f.breath) HS.fog = t < f.clear ? easeIO(clamp((t - f.breath) / 2.6, 0, 1)) : 1 - easeIO(clamp((t - f.clear) / 2.4, 0, 1));
  if (t > f.say && !E.said) { E.said = 1; oddSay('aria', 'Three hundred years in the middle of one breath. There. Out.'); }
}
// The quarter of a minute in which the green sky runs through the whole Hall (0..1).
function hallGreen() { const g = HS.green; return g < 0 ? 0 : sstep(0, 2.5, g) * (1 - sstep(16, 22, g)); }
function floodFalls(dt) { // while the lamps come back, the water goes down; what is left is a lake
  const F = HS.flood; if (!F) return; F.t += dt; if (!F.ebb) { if (HS.back) { F.ebb = 1; graceNow(75); HS.green = 0; } return; } F.k = (F.k || 0) + dt / 9; HALL_W.value.x = Math.max(0, 1 - easeIO(Math.min(1, F.k))) * 0.92; if (F.k >= 1) { HS.flood = null; HALL_W.value.x = 0; lakeFree(); }
}
function lakeFree() { const L = R.lake, u = LAKE_TIME.value; L.film = false; L.woken = true; HS.fall = -1; HALL_W.value.set(0, 60, 1, 1); HS.fog = 0; u.x = 1; u.y = Math.max(u.y, 60); u.w = 0; HALL_W.value.z = 1; lakeOpen(true); }
function lakeOpen(on) { if (R.lakeWave) R.lakeWave.visible = !on; if (R.lakeBits) for (const o of R.lakeBits) o.visible = !on; }

function hallFilm() { // the whole of it without the night round it (Captain's mode): the hero stands in the nave and looks at the wave
  const p = G.player; p.angle = R.cam.yaw = Math.PI; R.cam.ready = false; hallDoor('inner', true); lampsDie(() => hallLater(2.5, () => waveToGlass(() => hallLater(1.2, () => eyeAtGlass(() => lampsBack())))));
}
// Afterwards the keeper swims slowly round the lake: a long dark back that comes up, blows, and is gone again (design 2.6).
function keeperBody() {
  const S = [], m = new THREE.MeshStandardMaterial({ color: '#141d24', roughness: 0.24, metalness: 0, envMapIntensity: 1.1 }), G = new THREE.SphereGeometry(1, 40, 22), P = G.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), tail = x < 0 ? Math.pow(-x, 1.6) : 0; P.setXYZ(i, x * 6.4, y * 1.55 * (1 - 0.55 * tail) + 0.55 * Math.exp(-Math.pow((x + 0.28) * 7, 2)) * Math.max(0, y) * (1 - Math.min(1, Math.abs(z) * 5)) - 0.35 * tail, z * 1.7 * (1 - 0.7 * tail)); } G.computeVertexNormals(); S.push(G);
  m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = position;'); s.fragmentShader = `varying vec3 vB; ${HALL_NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float sc = smoothstep(0.90, 1.0, n2(vec2(vB.x * 1.1 + vB.z * 2.0, vB.z * 9.0 + n2(vB.xz) * 3.0))), sp = smoothstep(0.70, 0.78, n2(vB.xz * 5.0)) * step(0.6, n2(vB.xz * 0.6)); diffuseColor.rgb = mix(diffuseColor.rgb * (0.6 + 0.8 * n2(vB.xz * 1.4)), vec3(0.16, 0.19, 0.20), 0.55 * sc + 0.7 * sp); }'); }; m.customProgramCacheKey = () => 'keeperback';
  const o = new THREE.Mesh(track(G), m); o.castShadow = false; o.receiveShadow = false; R.world.add(o); return o;
}
function keeperSwims(on, dt) {
  const L = R.lake, b = LAKE_BACK.value; if (!on) { b.z = 0; if (L.back) L.back.visible = false; return; } if (!L.back || L.back.parent !== R.world) L.back = keeperBody();
  L.swim = (L.swim === undefined ? 1.2 : L.swim) + dt * 0.055; const a = L.swim, up = sstep(-0.15, 0.75, Math.sin(a * 4.3)), q = 6.6, x = LAKE.x + Math.cos(a) * q, z = LAKE.z + Math.sin(a) * q * 1.08, was = L.up || 0; L.up = up; L.back.visible = up > 0.01; L.back.position.set(x, -1.75 + 1.18 * up, z); L.back.rotation.set(0, Math.PI / 2 * 3 - a, Math.cos(a * 4.3) * 0.10); b.set(x, z, up, 0);
  if (up >= 0.8 && was < 0.8) { keeperBlows(); L.puff = 0.6; } if ((L.puff = (L.puff || 0) - dt) > 0 && dt > 0) for (let i = 0; i < 2; i++) puff((x - Math.sin(a) * 4.2 + (Math.random() - 0.5) * 0.5) * PX, (z + Math.cos(a) * 4.2 + (Math.random() - 0.5) * 0.5) * PX, '#b8c8d4', 0.7 + Math.random() * 1.6);
}
function keeperBlows() { const p = G.player, d = p ? Math.hypot(p.x / PX - LAKE.x, p.y / PX - LAKE.z) : 99; if (d > 60 || !AUDIO.ctx || !NATURE.out) return; const v = 0.16 * (1 - d / 60); hiss(1.3, v, 'bandpass', 900, 380, 0, 0, 0.7); hiss(0.9, v * 0.7, 'lowpass', 260, 90, 1.5, 0, 0.6); }

// ---------- Its sounds ----------

function waveComes(seen) { // seconds until one sees it: a crack that runs along the shore, a hum that climbs out of the floor, the cases; half a second of silence; the roar
  if (!AUDIO.ctx || !NATURE.out) return; NATURE.out.gain.setValueAtTime(0.95, AUDIO.ctx.currentTime); const still = seen - 0.5; iceCrack(1); for (let i = 0; i < 5; i++) hiss(0.05, 0.3 - i * 0.04, 'bandpass', 1900 - i * 240, 500, 0.25 + i * 0.13 + Math.random() * 0.05, -0.7 + i * 0.35, 3);
  voice('sine', 31, 58, still, 0.5, 0, 0, still * 0.9); voice('sine', 46.5, 87, still, 0.24, 0, 0, still * 0.9); hiss(still, 0.4, 'lowpass', 70, 420, 0, 0, 0.8);
  for (let i = 0; i < 60; i++) { const q = Math.sqrt(i / 60), f = rnd2(2100, 4600); voice('sine', f, f, 0.09, 0.004 + 0.014 * q, 0.5 + q * (still - 0.6) + Math.random() * 0.06, rnd2(-0.9, 0.9), 0.002); }
  hiss(1.35, 0.9, 'lowpass', 180, 3400, seen, 0, 0.6); hiss(1.3, 0.45, 'bandpass', 500, 4200, seen + 0.05, 0, 0.6); voice('sine', 52, 30, 1.4, 0.55, seen, 0, 0.5);
}
function hallBell() { // the whole house is a bell, and every glass in it answers
  if (!AUDIO.ctx || !NATURE.out) return; NATURE.out.gain.setValueAtTime(0.95, AUDIO.ctx.currentTime); for (const [f, g, d] of [[41, 0.5, 9], [82, 0.42, 8], [98.5, 0.22, 7], [123, 0.16, 6], [164, 0.13, 5], [219, 0.07, 4], [331, 0.04, 3]]) voice('sine', f, f * 0.995, d, g, 0, 0, 0.004);
  hiss(2.6, 0.8, 'lowpass', 2600, 140, 0, 0, 0.6); hiss(5.5, 0.3, 'bandpass', 900, 260, 0.4, 0, 0.5); for (let i = 0; i < 46; i++) { const f = rnd2(1700, 5200); voice('sine', f, f, 0.5 + Math.random() * 0.9, 0.022, 0.08 + i * 0.055 + Math.random() * 0.1, rnd2(-0.9, 0.9), 0.002); }
}
function keeperBreath() { if (!AUDIO.ctx || !NATURE.out) return; NATURE.out.gain.setValueAtTime(0.9, AUDIO.ctx.currentTime); hiss(4.4, 0.42, 'lowpass', 160, 620, 0, 0, 0.5); hiss(3.6, 0.10, 'bandpass', 420, 1500, 0.5, 0, 0.4); voice('sine', 38, 27, 4.6, 0.34, 0, 0, 1.4); }
