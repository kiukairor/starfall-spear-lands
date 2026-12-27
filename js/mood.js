// The mood of the released worlds (Haven, Glacius, Kesh, Pyra, the title): believable light first, then drama.
// Everything here is presentation only; the simulation never reads it. Verdant and Nocturne keep their own looks (js/paint.js):
// a world takes part when its entry in LOOKS (js/look.js) says real: 1.
//   SKY_REAL        a second sky: real cloud masses lit from the side of the sun, a storm front, rain hanging under it, lightning far
//                   away, planets that stand behind the air instead of in front of it, a moon that was broken long ago
//   MOOD_AIR        in the last pass (js/gfx.js): mist that lies low, drifts, and hides and reveals with distance
//   MOOD_FILM       in the last pass: a film with deep, readable shadows; quiet colours in the middle; fire keeps its colour
//   MOOD.storm      0..1, how much storm there is now; it comes and goes, and the story decides how far (MOOD_STORY)
//   setBrightness   one number for the player's screen: 1 = as designed, 0.8 darker, 1.5 for a dim laptop in a bright room (pause menu)

const MOOD_WET = { value: 0 }; // how wet the ground is (terrainMaterial, js/world.js)
const MOOD = { grace: 0, graceT: 0, force: null, storm: 0, want: 0, rain: 0, wet: 0, flash: 0, bolt: new THREE.Vector4(0, 0.1, -1, 0), nextBolt: 9, thunder: 0, t: 0, drift: new THREE.Vector2(), fresh: true };
const lookReal = () => !!(G.planet && lookOf(G.planet).real);

// ---------- Brightness ----------
// 1 = as designed. More lifts the dark parts and leaves the bright ones; colours keep their hue. It works at the very end of the last pass (MOOD_BRIGHT), so it is the same on every world, in flight and on every graphics level.
const BRIGHT_KEY = 'starfall.brightness';
let BRIGHTNESS = 1; try { BRIGHTNESS = clamp(Number(localStorage.getItem(BRIGHT_KEY)) || [0.9, 1, 1.35][localStorage.getItem('starfall.bright') ?? 1] || 1, 0.8, 1.5); } catch (e) { /* no store */ } // the second key: three steps in a version before
const getBrightness = () => BRIGHTNESS;
function setBrightness(x) { BRIGHTNESS = clamp(Number(x) || 1, 0.8, 1.5); try { localStorage.setItem(BRIGHT_KEY, String(BRIGHTNESS)); } catch (e) { /* no store */ } return BRIGHTNESS; }

// ---------- The sky ----------
const SKY_REAL = `
  uniform vec3 top, horizon, glowCol, sunColor, sunDir, cloudA, cloudB, front, bodyA1, bodyA2, bodyB1, bodyB2, ringCol, ringN;
  uniform float night, time, cover, uMask, sunSize, starAmt, bandAmt, auroraAmt, meteorAmt, smokeAmt, moonlit, behind, ringAmt, storm, broken, gap, sunHaze;
  uniform vec4 bodyA, bodyB, flash, burn; // burn: a land on fire far away: where, how wide, how strong · direction and angular radius; flash: where the lightning is, how strong
  varying vec3 vDir;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  const mat2 TURN = mat2(1.6, 1.2, -1.2, 1.6);
  float puff(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p = TURN * p + 7.1; a *= 0.5; } return v / 0.875; }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = TURN * p + 7.1; a *= 0.5; } return v; }

  // A world in the sky: only its lit side shines through the air; its dark side is the sky itself by day, and a hole in the stars by night.
  vec4 planet(vec3 d, vec4 body, vec3 c1, vec3 c2, float rings) { // rgb: its light, a: what it covers
    vec3 C = body.xyz; float rho = body.w, b = dot(d, C), disc = b * b - (1.0 - rho * rho), ts = 1e5, soft = max(0.0007, 0.0060 * rho), edge = smoothstep(-soft, soft, disc); // a large one gets a softer edge: the sky is a painted panorama, and a hard one stood in it as a staircase
    vec3 L = normalize(sunDir + vec3(0.0, 0.12, 0.0) - C * 0.35); vec4 res = vec4(0.0);
    if (disc > -soft && b > 0.0) {
      ts = b - sqrt(max(disc, 0.0)); vec3 n = (d * ts - C) / rho, ax = normalize(cross(ringN, vec3(0.0, 0.0, 1.0)));
      float lat = dot(n, ringN), lon = dot(n, ax), w = puff(vec2(lon * 2.6 + time * 0.001, lat * 8.0)) - 0.5, bands = fbm(vec2(lat * 8.0 + w * 1.3, 3.7 + lon * 0.5)), fine = puff(vec2(lon * 7.0, lat * 34.0 + w * 5.0));
      vec3 col = mix(c2, c1, smoothstep(0.28, 0.68, bands)) * (0.86 + 0.28 * fine);
      float s = dot(n, L), lit = smoothstep(-0.06, 0.62, s) * (0.45 + 0.55 * max(s, 0.0)), rim = pow(1.0 - max(0.0, -dot(n, d)), 3.5);
      float ringShade = rings > 0.0 ? 1.0 - 0.55 * smoothstep(0.10, 0.02, abs(lat + 0.16 - 0.05 * lon)) : 1.0;
      res = vec4(col * lit * ringShade + mix(c1, vec3(0.6, 0.75, 1.0), 0.5) * rim * smoothstep(-0.25, 0.5, s) * 0.45, edge); res.rgb *= edge;
    }
    if (rings > 0.0) {
      float dn = dot(d, ringN), tr = dot(C, ringN) / (abs(dn) < 1e-4 ? 1e-4 : dn); vec3 rp = d * tr - C; float r = length(rp) / rho;
      if (tr > 0.0 && r > 1.22 && r < 2.42 && (tr < ts || res.a < 0.5)) {
        float g = (0.25 + 0.5 * noise(vec2(r * 22.0, 1.5)) + 0.35 * noise(vec2(r * 90.0, 4.5))) * smoothstep(1.22, 1.40, r) * smoothstep(2.42, 2.1, r) * (1.0 - 0.9 * smoothstep(0.035, 0.0, abs(r - 1.88)));
        float dark = 1.0 - 0.92 * smoothstep(1.06, 0.94, length(rp - L * dot(rp, L)) / rho) * step(dot(rp, L), 0.0), a = g * rings * 0.8;
        res.rgb = mix(res.rgb, ringCol * dark * 0.62, a); res.a = max(res.a, a * 0.7);
      }
    }
    return res;
  }
  // The moon that was hit in the old war: a big piece, a smaller one that has drifted off, and a trail of splinters.
  vec4 shattered(vec3 d, vec4 body, vec3 c1, vec3 c2) {
    vec3 C = body.xyz; if (dot(d, C) < 0.6) return vec4(0.0);
    vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), C)), Y = cross(C, X), L = normalize(sunDir + vec3(0.0, 0.10, 0.0) - C * 0.55); vec2 p = vec2(dot(d, X), dot(d, Y)) / body.w; if (dot(p, p) > 16.0) return vec4(0.0);
    vec2 ax = normalize(vec2(0.86, 0.50)), ay = vec2(-ax.y, ax.x); float soft = 0.022, cover_ = 0.0; vec3 col = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      vec2 q = p; if (k == 1) { q -= ax * 0.34 + ay * 0.13; q = mat2(0.978, 0.208, -0.208, 0.978) * q; }
      float along = dot(q, ay), s = dot(q, ax) - 0.22 - 0.16 * (noise(vec2(along * 3.0, 2.0)) - 0.5) - 0.10 * (noise(vec2(along * 9.0, 5.0)) - 0.5), r2 = dot(q, q);
      float in_ = smoothstep(1.0 + soft, 1.0 - soft, sqrt(r2)) * (k == 0 ? smoothstep(soft, -soft, s) : smoothstep(-soft, soft, s)); if (in_ < 0.002) continue;
      vec3 n = X * q.x + Y * q.y - C * sqrt(max(0.0, 1.0 - r2)); float cr = puff(q * 3.4 + 4.0), pits = smoothstep(0.62, 0.70, noise(q * 7.0 + 9.0)) * 0.35 + smoothstep(0.7, 0.76, noise(q * 15.0)) * 0.25, lit = smoothstep(-0.04, 0.5, dot(n, L) + (cr - 0.5) * 0.25), cut = smoothstep(0.10, 0.0, abs(s));
      vec3 m = mix(c2, c1, smoothstep(0.3, 0.7, cr)) * (1.0 - pits) * lit; m = mix(m, m * 0.35 + c2 * 0.10 * lit, cut * 0.8); col += m * in_; cover_ = max(cover_, in_);
    }
    for (int k = 0; k < 2; k++) { // splinters: a fan that thins out
      float sc = k == 0 ? 5.0 : 11.0; vec2 q = vec2(dot(p, ax), dot(p, ay) - 0.10 * dot(p, ax)) * sc, id = floor(q), f = fract(q) - 0.5; float u = (id.x + 0.5) / sc, v = (id.y + 0.5) / sc, h1 = hash(id + float(k) * 31.0), h2 = hash(id + 7.7);
      float here = step(0.35, u) * step(length(p) > 1.0 || true ? 0.0 : 1.0, 0.5) * exp(-pow(v / (0.35 + 0.20 * u), 2.0)) * exp(-(u - 0.4) * 0.75), on = step(1.0 - here * 0.75, h1) * step(u, 3.6); if (on < 0.5) continue;
      vec2 o = (vec2(h2, hash(id + 3.3)) - 0.5) * 0.5, g = mat2(cos(h1 * 40.0), sin(h1 * 40.0), -sin(h1 * 40.0), cos(h1 * 40.0)) * (f - o); float size = 0.10 + 0.22 * h2, shard = smoothstep(size, size * 0.72, abs(g.x) * 1.0 + abs(g.y) * (1.3 + 1.6 * h1)) * (1.0 - cover_);
      col += c1 * shard * (0.30 + 0.55 * h2) * smoothstep(-0.6, 0.4, dot(-C, L) + 0.8); cover_ = max(cover_, shard);
    }
    return vec4(col, cover_);
  }

  #ifdef PANO
  uniform vec4 strip; uniform sampler2D tOld; // strip: where the painted piece begins, how wide it is (0: all of it at once), and the size of the panorama
  #endif
  void main() {
    vec3 d = normalize(vDir); float h = d.y, up = max(h, 0.0), sd = max(dot(d, sunDir), 0.0); vec2 flatD = normalize(d.xz + 1e-4), flatS = normalize(sunDir.xz + 1e-4);
    float az = max(dot(flatD, flatS), 0.0), fr = dot(flatD, front.xz) * 0.5 + 0.5, open_ = gap * exp(-up * 7.0) * pow(az, 1.5); // open_: under the edge of the clouds, where the sun is, the sky is clear
    float disc = smoothstep(1.0 - 0.00035 * sunSize * sunSize, 1.0 - 0.00018 * sunSize * sunSize, sd) * (1.0 - moonlit) * (behind > 0.0 ? 1.0 - smoothstep(0.55, 0.8, night) : 1.0 - night);
    #ifdef PANO // painted into the panorama: what is sharp or quick (disc, stars, meteors, lightning) is left to PANO_SHOW
    disc = 0.0; vec4 flash = vec4(0.0);
    #endif
    // ----- Clouds: one torn deck. First where it is, then how thick, then how much sun reaches this side of it.
    vec2 cuv = d.xz / (up + 0.13) * 0.95 + vec2(time * 0.0075, time * 0.003), q = cuv; float n = 0.0, c = 0.0, thick = 0.0;
    if (h > -0.02) { q = cuv + 1.15 * (vec2(puff(cuv * 0.55 + 3.0), puff(cuv * 0.55 + 17.0)) - 0.5); n = fbm(q);
      float cov = clamp(cover + storm * (0.22 + 0.34 * smoothstep(0.25, 0.95, fr)) - open_ * (1.0 - 0.45 * storm), 0.0, 1.15), thr = mix(0.78, 0.26, cov); c = smoothstep(thr, thr + 0.115, n) * smoothstep(-0.005, 0.05, h); thick = clamp((n - thr) / 0.32, 0.0, 1.0) * c; }
    vec4 pa = planet(d, bodyA, bodyA1, bodyA2, ringAmt); float solid = c * (0.72 + 0.28 * thick);
    if (uMask > 0.5) { // light source for the sun shafts: the disc and its halo, hidden by clouds and worlds
      float m = (disc * 5.0 + pow(sd, 90.0 / sunSize) * 0.9 * (1.0 - night * 0.6)) * (1.0 - solid * 0.8) * smoothstep(-0.02, 0.03, h);
      gl_FragColor = vec4(sunColor * disc * 1.6 * (1.0 - solid), 1.0 + m); return;
    }
    // ----- The air itself
    float dark = max(night, moonlit), day = 1.0 - night * 0.75; vec3 hor = mix(horizon, glowCol, pow(dot(flatD, flatS) * 0.5 + 0.5, 3.5) * exp(-up * 3.0) * (1.0 - 0.55 * storm)), col = mix(hor, top, 1.0 - exp(-up * 4.2)); // cold all round, warm only where the sun is
    col += sunColor * (pow(az, 4.0) * exp(-up * 7.0) * 0.30 + pow(sd, 8.0) * 0.12 + pow(sd, 52.0) * 0.30 + pow(sd, 700.0) * 0.9) * day * (1.0 - 0.55 * storm);
    if (behind > 0.0) { // Kesh: the night is always behind you, a blue wall
      float wall = smoothstep(0.10, 0.95, -dot(d, vec3(0.96, 0.0, -0.24)) - 0.18 + 0.10 * h) * behind * (1.0 - night); col = mix(col, mix(vec3(0.060, 0.058, 0.13), vec3(0.012, 0.018, 0.055), smoothstep(0.0, 0.5, h)), wall); dark = max(dark, wall * wall * 0.9); }
    float upK = smoothstep(0.0, 0.16, h), hid = 1.0 - max(pa.a, 0.0);
    if (dark > 0.02 && h > 0.0) {
      vec3 sp = d * 150.0, id = floor(sp), f = fract(sp) - 0.5; float s = hash3(id), tw = 0.75 + 0.25 * sin(time * (1.0 + s * 4.0) + s * 90.0), mag = fract(s * 531.0); mag *= mag;
      #ifdef PANO
      tw = 0.0;
      #endif
      float st = step(0.955, s) * smoothstep(0.30, 0.0, length(f - (vec3(hash3(id + 7.0), hash3(id + 13.0), hash3(id + 19.0)) - 0.5) * 0.5)); col += mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.88, 0.74), fract(s * 77.0)) * st * tw * (0.25 + 3.4 * mag) * starAmt * dark * upK * hid;
      float bd = dot(d, normalize(vec3(0.55, 0.5, 0.62))), bn = fbm(d.xz * 5.0 + d.y * 3.0), lane = smoothstep(0.42, 0.62, puff(d.xz * 8.0 + 3.0 + d.y * 5.0)), band = exp(-bd * bd * 20.0) * bn; col += (vec3(0.20, 0.22, 0.30) * band * 0.7 + vec3(0.60, 0.52, 0.44) * pow(band, 2.6) * 1.4) * (1.0 - 0.75 * lane) * bandAmt * dark * upK * hid;
    }
    if (auroraAmt > 0.0 && h > 0.02) { // sharp at its foot, fading upwards, folded like cloth
      float amt = auroraAmt * (0.10 + 0.90 * dark) * upK * hid; vec2 a = d.xz / (h + 0.26);
      for (int i = 0; i < 3; i++) { float fi = float(i), fold = a.y * 0.9 + sin(a.x * 1.3 + time * 0.07 + fi * 2.1) * 0.42 + (puff(a * 0.9 + time * 0.022 + fi * 9.0) - 0.5) * 1.9 + 1.1 + fi * 0.85, cur = fold > 0.0 ? exp(-fold * 2.6) : exp(fold * 26.0), ray = 0.35 + 0.65 * noise(vec2(a.x * 21.0 + fi * 31.0 + 3.0 * puff(a * 2.0), time * 0.35 + fold)), beat = 0.55 + 0.45 * noise(vec2(a.x * 0.8 + time * 0.10, fi * 5.0));
        col += mix(vec3(0.10, 0.62, 0.36), vec3(0.34, 0.20, 0.52), smoothstep(0.10, 0.85, fold)) * cur * ray * beat * amt * 0.72; } }
    // ----- Worlds behind the air
    float thin = mix(0.66, 1.0, dark) * smoothstep(-0.02, 0.22, h + 0.02);
    vec4 pb = broken > 0.5 ? shattered(d, bodyB, bodyB1, bodyB2) : planet(d, bodyB, bodyB1, bodyB2, 0.0);
    col = col * (1.0 - pb.a * (0.10 + 0.45 * dark)) + pb.rgb * thin * (0.55 + 0.45 * dark); col = col * (1.0 - pa.a * (0.10 + 0.55 * dark)) + pa.rgb * thin * (0.62 + 0.30 * dark);
    if (behind > 0.0) col = mix(col, mix(vec3(2.7, 1.02, 0.30), vec3(2.6, 0.55, 0.12), smoothstep(0.05, 0.5, night)), disc * smoothstep(-0.012, 0.004, h));
    #ifndef PANO
    else if (sunHaze > 0.5) { // the sun of the first morning, through all the air there is: hot in the middle, copper at the rim, a wide halo, and dimmer where it still stands in the haze
      float q = sqrt(max(0.0, 1.0 - sd) / (0.00035 * sunSize * sunSize)), limb = sqrt(max(0.0, 1.0 - q * q * 0.94)), there = (1.0 - moonlit) * (1.0 - night), low = mix(0.42, 1.0, smoothstep(0.02, 0.17, h));
      col = mix(col, mix(vec3(1.75, 0.62, 0.17), vec3(4.2, 2.75, 1.25), pow(limb, 0.8)) * low, (1.0 - smoothstep(0.90, 1.06, q)) * there * mix(0.72, 1.0, low)); col += vec3(1.0, 0.52, 0.20) * (0.55 * exp(-max(0.0, q - 0.9) * 1.1) + 0.24 * exp(-q * 0.24)) * there * low; }
    #endif
    else col += sunColor * disc * 9.0;
    #ifndef PANO
    if (meteorAmt > 0.0 && h > 0.03 && dark > 0.2) for (int i = 0; i < 2; i++) {
      float fi = float(i), T = time * 0.09 + fi * 0.47, id2 = floor(T) + fi * 17.0, go = fract(T) * 7.0; if (go > 1.0) continue; vec3 a0 = normalize(vec3(hash(vec2(id2, 1.0)) * 2.0 - 1.0, 0.45 + 0.4 * hash(vec2(id2, 2.0)), -1.0)), dv = normalize(vec3(-0.75 + 0.4 * hash(vec2(id2, 3.0)), -0.5, 0.0));
      vec3 hd = normalize(a0 + dv * go * 0.5), tl = normalize(a0 + dv * max(0.0, go - 0.25) * 0.5), seg = hd - tl; float u = clamp(dot(d - tl, seg) / max(dot(seg, seg), 1e-5), 0.0, 1.0); col += vec3(0.85, 0.92, 1.0) * smoothstep(0.0022, 0.0, length(d - tl - seg * u)) * u * u * 3.5 * sin(go * 3.14159) * meteorAmt * dark; }
    #endif
    // ----- The deck, lit
    float open1 = (1.0 - solid) * hid;
    if (h > -0.02) {
      float light = clamp(0.5 + (puff(q * 1.15) - puff(q * 1.15 + flatS * mix(0.30, 0.12, up))) * 2.6, 0.0, 1.0), curl = puff(q * 3.7 + 5.0); light = clamp(light * (0.78 + 0.44 * curl), 0.0, 1.0);
      float lum = 1.0 - dark * 0.90, deep = thick * (0.45 + 0.55 * storm);
      vec3 cloud = mix(cloudA, cloudB, light * (1.0 - 0.78 * deep)) * lum; cloud *= 1.0 - 0.42 * storm * smoothstep(0.2, 1.0, thick);
      cloud += sunColor * (pow(sd, 6.0) * 0.55 + pow(sd, 40.0) * 1.3) * (1.0 - smoothstep(0.0, 0.55, thick)) * day * (1.0 - 0.5 * storm);                           // thin edges in front of the sun burn
      cloud += sunColor * pow(az, 2.0) * exp(-up * 5.5) * (0.10 + 0.34 * light) * day * (1.0 - 0.5 * storm);                                                  // the low sun reaches under the deck
      cloud = mix(cloud, col, 0.72 * exp(-up * 13.0));
      if (smokeAmt > 0.0) { vec2 away = flatD * 0.24; float under = clamp(0.30 + (puff(q * 1.35) - puff((q + away) * 1.35)) * 3.6, 0.0, 1.0), low = exp(-up * 4.4); cloud = mix(cloud, mix(cloudA, horizon * (0.55 + 2.2 * under), clamp(low * (0.10 + 0.95 * under) + 0.07 * under, 0.0, 1.0)) * (0.65 + 0.5 * curl), smokeAmt); }
      if (flash.w > 0.001) { float a = max(dot(d, flash.xyz), 0.0); cloud += vec3(0.62, 0.72, 1.0) * flash.w * (pow(a, 26.0) * 0.9 + pow(a, 5.0) * 0.16) * (0.25 + 1.1 * (1.0 - thick) * curl + 0.5 * light); }
      col = mix(col, cloud, solid);
      if (burn.w > 0.0) { float b = pow(max(dot(flatD, burn.xy), 0.0), burn.z) * burn.w; col += mix(vec3(1.0, 0.36, 0.09), vec3(0.62, 0.12, 0.035), smoothstep(0.0, 0.42, up)) * b * exp(-up * 2.4) * (0.45 + 0.9 * puff(q * 1.35 + 3.0)) * (1.0 - 0.45 * solid); }
      // Rain hangs from the front like smoke from a comb.
      float shaft = storm * smoothstep(0.62, 0.98, fr) * smoothstep(0.24, 0.02, h) * smoothstep(0.42, 0.62, puff(vec2(atan(flatD.x * front.z - flatD.y * front.x, dot(flatD, front.xz)) * 5.0 + h * 1.6, 2.0 + time * 0.004))); col = mix(col, mix(cloudA, horizon, 0.30) * lum, shaft * 0.72); open1 *= 1.0 - shaft * 0.72;
      if (flash.w > 0.25) { vec2 F = normalize(flash.xz); float side = atan(d.x * F.y - d.z * F.x, dot(d.xz, F)), s = floor(flash.y * 977.0), zig = (noise(vec2(h * 26.0, s)) - 0.5) * 0.10 + (noise(vec2(h * 95.0, s + 4.0)) - 0.5) * 0.028, w = 0.0011 + 0.0022 * smoothstep(0.0, 0.3, h); float line = smoothstep(w, 0.0, abs(side - zig)) * smoothstep(-0.01, 0.01, h) * smoothstep(0.30, 0.20, h), glowB = exp(-abs(side - zig) * 46.0) * smoothstep(0.34, 0.1, h) * step(0.0, h); col += vec3(0.80, 0.86, 1.0) * (line * 5.0 + glowB * 0.28) * smoothstep(0.25, 0.7, flash.w); }
    }
    if (h < 0.0) col = mix(col, hor * 0.62, smoothstep(0.0, -0.30, h));
    #ifdef PANO
    gl_FragColor = vec4(max(col, 0.0), open1); // alpha: how much of what is behind the clouds shines through
    if (strip.y > 0.0) { float x = gl_FragCoord.x, r = strip.y * 0.375; gl_FragColor = mix(texture2D(tOld, vec2((x + strip.x) / strip.z, gl_FragCoord.y / strip.w)), gl_FragColor, smoothstep(0.0, r, x) * smoothstep(0.0, r, strip.y - x)); }
    return;
    #endif
    gl_FragColor = vec4(max(col, 0.0), 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`;
// The same sky, looked up in its panorama; here only what must be sharp or quick: the disc of the sun, stars, meteors, lightning, and the light the sun shafts are made of.
const SKY_PANO = { w: 0, parts: 32, low: -0.16, sig: null, age: [] };
const PANO_SHOW = `
  uniform sampler2D tSky; uniform vec3 sunColor, sunDir; uniform float night, time, uMask, sunSize, starAmt, meteorAmt, moonlit, behind, sunHaze; uniform vec4 flash; varying vec3 vDir;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec3 d = normalize(vDir); float h = d.y, sd = max(dot(d, sunDir), 0.0), e = asin(clamp(h, -1.0, 1.0));
    vec4 T = textureLod(tSky, vec2(atan(d.z, d.x) * 0.15915494, sqrt(clamp((e - LOW) / (1.5707963 - LOW), 0.0, 1.0))), 0.0);
    float disc = smoothstep(1.0 - 0.00035 * sunSize * sunSize, 1.0 - 0.00018 * sunSize * sunSize, sd) * (1.0 - moonlit) * (behind > 0.0 ? 1.0 - smoothstep(0.55, 0.8, night) : 1.0 - night);
    if (uMask > 0.5) { float m = (disc * 5.0 + pow(sd, 90.0 / sunSize) * 0.9 * (1.0 - night * 0.6)) * (0.2 + 0.8 * T.a) * smoothstep(-0.02, 0.03, h); gl_FragColor = vec4(sunColor * disc * 1.6 * T.a, 1.0 + m); return; }
    vec3 col = T.rgb; float dark = max(night, moonlit);
    if (behind > 0.0) { float wall = smoothstep(0.10, 0.95, -dot(d, vec3(0.96, 0.0, -0.24)) - 0.18 + 0.10 * h) * behind * (1.0 - night); dark = max(dark, wall * wall * 0.9); }
    if (dark > 0.02 && h > 0.0 && T.a > 0.01) {
      vec3 sp = d * 150.0, id = floor(sp), f = fract(sp) - 0.5; float s = hash3(id);
      if (s > 0.955) { float tw = 0.75 + 0.25 * sin(time * (1.0 + s * 4.0) + s * 90.0), mag = fract(s * 531.0); mag *= mag; float st = smoothstep(0.30, 0.0, length(f - (vec3(hash3(id + 7.0), hash3(id + 13.0), hash3(id + 19.0)) - 0.5) * 0.5)); col += mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.88, 0.74), fract(s * 77.0)) * st * tw * (0.25 + 3.4 * mag) * starAmt * dark * smoothstep(0.0, 0.16, h) * T.a; }
    }
    if (sunHaze > 0.5 && behind <= 0.0) { // the sun of the first morning, through all the air there is: hot in the middle, copper at the rim, a wide halo, and dimmer where it still stands in the haze
      float q = sqrt(max(0.0, 1.0 - sd) / (0.00035 * sunSize * sunSize)), limb = sqrt(max(0.0, 1.0 - q * q * 0.94)), there = (1.0 - moonlit) * (1.0 - night), low = mix(0.42, 1.0, smoothstep(0.02, 0.17, h)); there *= T.a;
      col = mix(col, mix(vec3(1.75, 0.62, 0.17), vec3(4.2, 2.75, 1.25), pow(limb, 0.8)) * low, (1.0 - smoothstep(0.90, 1.06, q)) * there * mix(0.72, 1.0, low)); col += vec3(1.0, 0.52, 0.20) * (0.55 * exp(-max(0.0, q - 0.9) * 1.1) + 0.24 * exp(-q * 0.24)) * there * low; }
    else if (disc > 0.0) { if (behind > 0.0) col = mix(col, mix(vec3(2.7, 1.02, 0.30), vec3(2.6, 0.55, 0.12), smoothstep(0.05, 0.5, night)), disc * smoothstep(-0.012, 0.004, h) * T.a); else col += sunColor * disc * 9.0 * T.a; }
    if (meteorAmt > 0.0 && h > 0.03 && dark > 0.2) for (int i = 0; i < 2; i++) {
      float fi = float(i), T1 = time * 0.09 + fi * 0.47, id2 = floor(T1) + fi * 17.0, go = fract(T1) * 7.0; if (go > 1.0) continue; vec3 a0 = normalize(vec3(hash(vec2(id2, 1.0)) * 2.0 - 1.0, 0.45 + 0.4 * hash(vec2(id2, 2.0)), -1.0)), dv = normalize(vec3(-0.75 + 0.4 * hash(vec2(id2, 3.0)), -0.5, 0.0));
      vec3 hd = normalize(a0 + dv * go * 0.5), tl = normalize(a0 + dv * max(0.0, go - 0.25) * 0.5), seg = hd - tl; float u = clamp(dot(d - tl, seg) / max(dot(seg, seg), 1e-5), 0.0, 1.0); col += vec3(0.85, 0.92, 1.0) * smoothstep(0.0022, 0.0, length(d - tl - seg * u)) * u * u * 3.5 * sin(go * 3.14159) * meteorAmt * dark * T.a; }
    if (flash.w > 0.001) {
      float a = max(dot(d, flash.xyz), 0.0); col += vec3(0.62, 0.72, 1.0) * flash.w * (pow(a, 26.0) * 0.9 + pow(a, 5.0) * 0.16) * (0.30 + min(1.0, 2.2 * dot(T.rgb, vec3(0.4)))) * (1.0 - T.a);
      if (flash.w > 0.25 && h > -0.02) { vec2 F = normalize(flash.xz); float side = atan(d.x * F.y - d.z * F.x, dot(d.xz, F)), s = floor(flash.y * 977.0), zig = (noise(vec2(h * 26.0, s)) - 0.5) * 0.10 + (noise(vec2(h * 95.0, s + 4.0)) - 0.5) * 0.028, w = 0.0011 + 0.0022 * smoothstep(0.0, 0.3, h); float line = smoothstep(w, 0.0, abs(side - zig)) * smoothstep(-0.01, 0.01, h) * smoothstep(0.30, 0.20, h), glowB = exp(-abs(side - zig) * 46.0) * smoothstep(0.34, 0.1, h) * step(0.0, h); col += vec3(0.80, 0.86, 1.0) * (line * 5.0 + glowB * 0.28) * smoothstep(0.25, 0.7, flash.w); }
    }
    gl_FragColor = vec4(max(col, 0.0), 1.0);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`;
// From renderScene, before the world is drawn: one narrow strip of the panorama is painted afresh, the oldest of those in sight first. The way of doing it is Light's (js/light.js).
function moodPano() {
  if (!R.skyReal || !R.sky || G.flight || R.sky.material !== R.skyReal && R.sky.material !== SKY_PANO.show) return;
  if (typeof LIGHT !== 'undefined' && LIGHT.on) { R.sky.material = R.skyReal; return; } // that level paints a panorama of its own
  if (window.__skip) return; const P = SKY_PANO, r = R.renderer, U = R.skyUniforms, wide = GFX.quality === 'high' ? 4096 : 3072;
  if (!P.rt) {
    P.rt = new THREE.WebGLRenderTarget(wide, wide / 4, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    // A fine net whose corners carry their direction: across = all round, up = from a little below the horizon to straight up, with more room near the horizon.
    const nx = 128, ny = 64, pos = [], dir = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * TAU, v = j / ny, e = P.low + (Math.PI / 2 - P.low) * v * v; pos.push(i / nx * 2 - 1, v * 2 - 1, 0); dir.push(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lookAt', new THREE.Float32BufferAttribute(dir, 3)); g.setIndex(idx);
    P.net = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ strip: { value: P.strip = new THREE.Vector4() }, tOld: P.old = { value: null } }, U), defines: { PANO: '' }, vertexShader: 'attribute vec3 lookAt; varying vec3 vDir; void main() { vDir = lookAt; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SKY_REAL, side: THREE.DoubleSide, depthTest: false, depthWrite: false })); P.net.frustumCulled = false; P.scene = new THREE.Scene(); P.scene.add(P.net);
    P.show = new THREE.ShaderMaterial({ uniforms: Object.assign({ tSky: { value: P.rt.texture } }, U), defines: { LOW: P.low.toFixed(3) }, vertexShader: SKY_SHADER.vertex, fragmentShader: PANO_SHOW, side: THREE.BackSide, depthWrite: false, fog: false });
  }
  if (!P.part) { // one strip with its two soft sides is painted apart and then laid into the panorama
    P.part = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tNew: { value: P.part.texture } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D tNew; uniform float share; varying vec2 vUv; void main() { gl_FragColor = texture2D(tNew, vUv) * share; }', depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); q.frustumCulled = false; P.lay = new THREE.Scene();
    const dim = new THREE.Mesh(q.geometry, new THREE.ShaderMaterial({ uniforms: { share: P.share = { value: 1 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float share; void main() { gl_FragColor = vec4(1.0 - share); }', depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor })); dim.frustumCulled = false; q.material.uniforms.share = P.share; dim.renderOrder = 0; q.renderOrder = 1; P.lay.add(dim, q); // what is there is dimmed by the share of the new, then the new is added: all four channels
  }
  if (P.w !== wide) { P.w = wide; P.h = wide / 4; P.rt.setSize(P.w, P.h); P.side = Math.round(0.3 * wide / P.parts); P.part.setSize(wide / P.parts + 2 * P.side, P.h); P.sig = null; }
  const c = v => (v.r + v.g + v.b) / 3, now = [c(U.top.value) * 3, c(U.horizon.value), c(U.glowCol.value), c(U.cloudB.value), U.sunDir.value.x, U.sunDir.value.y, U.night.value, U.cover.value, U.storm.value, U.bodyA.value.x, U.bodyA.value.w, U.behind.value, U.burn.value.w, U.auroraAmt.value, U.gap.value, U.broken.value, U.moonlit.value, U.sunHaze.value], all = !P.sig || P.world !== G.planet || Math.abs(U.time.value - (P.time || 0)) > 1.5 || now.some((v, i) => Math.abs(v - P.sig[i]) > 0.08);
  // While the light changes quickly (sunrise, nightfall, the green sky) strips of different age would show their seams: then the sky is computed for every point as long as it lasts, and painted anew at once afterwards.
  const gone = U.time.value - (P.time || 0); if (P.was && P.world === G.planet && gone > 0 && gone < 1.5 && now.some((v, i) => Math.abs(v - P.was[i]) > 0.02 * gone)) P.busy = 0.6; else P.busy = Math.max(0, (P.busy || 0) - Math.max(0, gone)); P.was = now;
  if (P.busy > 0) { P.time = U.time.value; P.sig = null; R.sky.material = R.skyReal; return; }
  const auto = r.autoClear, W = P.w, wd = P.part.width, pace = GFX.quality === 'high' ? 3 : 6, draw = (target, scene, x, w) => { target.viewport.set(x, 0, w, P.h); r.setRenderTarget(target); r.autoClear = false; r.render(scene, POST.cam); r.autoClear = auto; };
  // A new strip comes in over all the pictures until the next one: put in at once, the clouds in it jumped by a second of wind.
  const come = () => { const f = P.fade; if (!f) return; P.share.value = 1 / f.left; draw(P.rt, P.lay, f.x, wd); if (f.over) draw(P.rt, P.lay, f.x + f.over, wd); if (--f.left < 1) P.fade = null; };
  let at = 0; P.count = (P.count || 0) + 1; P.time = U.time.value; if (all) P.alls = (P.alls || 0) + 1;
  if (all) { P.sig = now; P.world = G.planet; P.age.length = 0; for (let i = 0; i < P.parts; i++) P.age.push(P.count); }
  else { R.camera.getWorldDirection(tmpV); const steep = Math.abs(tmpV.y) > 0.75, l = Math.hypot(tmpV.x, tmpV.z) || 1; let best = -1; for (let i = 0; i < P.parts; i++) { const a = (i + 0.5) / P.parts * TAU, seen = steep || (Math.cos(a) * tmpV.x + Math.sin(a) * tmpV.z) / l > 0.45, w = (P.count - P.age[i]) * (seen ? 5 : 1); if (w > best) { best = w; at = i; } } if (P.count % pace) { come(); R.sky.material = P.show; return; } P.age[at] = P.count; if (P.count % 192 === 0) P.sig = now; }
  // Two strips are never of the same age, and a straight edge between them shows in the clouds: so each one fades into what is there already.
  const x0 = at * W / P.parts - P.side, over = x0 < 0 ? W : x0 + wd > W ? -W : 0; P.strip.set(x0, all ? 0 : wd, W, P.h); P.old.value = all ? P.part.texture : P.rt.texture;
  if (all) { P.fade = null; draw(P.rt, P.scene, 0, W); } else { while (P.fade) come(); draw(P.part, P.scene, -x0, W); if (over) draw(P.part, P.scene, -x0 - over, W); P.fade = { x: x0, over, left: pace }; come(); }
  R.sky.material = P.show;
}
function moodSky(L) { // which of the two skies hangs over this world
  if (!R.sky) return; const u = R.skyUniforms, v3 = c => ({ value: new THREE.Color(c) });
  if (!u.storm) Object.assign(u, { storm: { value: 0 }, broken: { value: 0 }, gap: { value: 0 }, flash: { value: MOOD.bolt }, burn: { value: new THREE.Vector4() }, glowCol: v3('#875'), cloudA: v3('#333'), cloudB: v3('#aaa'), front: { value: new THREE.Vector3(-0.6, 0, -0.8) } });
  if (!R.skyOld) { R.skyOld = R.sky.material; R.skyReal = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_SHADER.vertex, fragmentShader: SKY_REAL, side: THREE.BackSide, depthWrite: false, fog: false }); }
  R.sky.material = L.real ? R.skyReal : R.skyOld; if (!L.real) return;
  u.cloudA.value.set(L.cloud[0]); u.cloudB.value.set(L.cloud[1]); u.broken.value = L.broken ? 1 : 0; u.burn.value.set(0, -1, 7, L.burn ? L.burn[2] : 0); u.gap.value = L.gap ?? 0.6; u.front.value.set(...(L.front || [-0.6, 0, -0.8])).normalize();
}

// ---------- The last pass ----------
const MOOD_UNIFORMS = () => ({ air: { value: new THREE.Vector4() }, airCol: { value: new THREE.Color() }, airSun: { value: new THREE.Color() }, airDir: { value: new THREE.Vector3(0, 0, -1) }, airMove: { value: new THREE.Vector3() }, tone: { value: new THREE.Vector4(0, 0, 1, 0) }, shadeCol: { value: new THREE.Color(0) }, bright: { value: new THREE.Vector3(1, 1, 0.42) } });
const MOOD_HEAD = `uniform vec4 air, tone; uniform vec3 airCol, airSun, airDir, airMove, shadeCol; uniform vec3 bright;`;
// Mist. air: how thick, how quickly it ends with height, how torn it is, how far it is looked for. airMove: the wind, and the height of the ground.
const MOOD_AIR = `
        if (air.x > 0.0) { // how much air lies on the way is worked out in one step; two looks into the noise, near and far, tear it into banks
          float z = fxZ(uv), far = fxFar(z); vec3 ray = eyeZ + eyeX * (uv.x * 2.0 - 1.0) + eyeY * (uv.y * 2.0 - 1.0); float len = length(ray), L = min(z > 0.99995 ? 1e4 : far * len, air.w), H = max(eye.y - airMove.z, 0.0); vec3 dir = ray / len;
          float down = dir.y < -1e-4 ? min(L, H / -dir.y) : L, k = dir.y * air.y, way = abs(k * down) < 1e-3 ? down : (1.0 - exp(-k * down)) / k, sum = exp(-H * air.y) * way + L - down;
          vec2 w1 = (eye + dir * L * 0.24).xz + airMove.xy, w2 = (eye + dir * L * 0.66).xz + airMove.xy; sum *= mix(1.0, smoothstep(0.28, 0.74, fxNoise(w1 * 0.10 + 5.0)) * 0.85 + smoothstep(0.28, 0.74, fxNoise(w2 * 0.055)) * 1.2, air.z);
          float a = 1.0 - exp(-sum * air.x), ph = max(dot(dir, airDir), 0.0); ph *= ph * ph * ph * ph; c = mix(c, airCol + airSun * ph, a);
        }`;
// Film. tone: how deep the shadows go, how cold they are, how quiet the colours in the middle are.
const MOOD_FILM = `
        if (tone.x > 0.0) {
          c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), tone.x); float l2 = dot(c, vec3(0.299, 0.587, 0.114)), hot = smoothstep(0.10, 0.42, c.r - c.b) * smoothstep(0.30, 0.75, c.r);
          c = mix(vec3(l2), c, mix(tone.z, 1.05, hot)); c += shadeCol * tone.y * (1.0 - smoothstep(0.0, 0.40, l2)) * smoothstep(0.0, 0.05, l2 + 0.03);
        }`;
// The player's brightness, after everything that belongs to the picture and before the signs (danger, flash). The gain hangs on the strongest channel, so nothing burns out and no colour turns.
const MOOD_BRIGHT = `if (bright.y != 0.0) { c = clamp(c, 0.0, 1.0); float hb = 1.0 - max(c.r, max(c.g, c.b)); c *= 1.0 + bright.y * hb * hb; }`;
const moodC = new THREE.Color(), moodC2 = new THREE.Color();
function moodUniforms(u) { // from renderScene, before the paint
  const L = G.planet && lookOf(G.planet), on = L && L.real && !G.flight; u.bright.value.set(1, BRIGHTNESS === 1 ? 0 : BRIGHTNESS * BRIGHTNESS - 1, on ? 0.55 : L && !G.flight && L.edge || 0.42); if (L && !G.flight && L.halo !== undefined) u.night.value *= L.halo; if (!on) { u.air.value.x = 0; u.tone.value.set(0, 0, 1, 0); return; }
  const c = R.camera, e = c.matrixWorld.elements, th = Math.tan(c.fov * Math.PI / 360), n = nightAmount(); u.tDepth.value = POST.rt.depthTexture; u.nearFar.value.set(c.near, c.far);
  u.eye.value.set(e[12], e[13], e[14]); u.eyeX.value.set(e[0], e[1], e[2]).multiplyScalar(th * c.aspect); u.eyeY.value.set(e[4], e[5], e[6]).multiplyScalar(th); u.eyeZ.value.set(-e[8], -e[9], -e[10]);
  const wet = typeof underWater === 'function' && underWater() || R.sky.visible === false, clear = 1 - 0.65 * (R.clearAir || 0), roof = (1 - (LAND.dark || 0) * 0.7) * (1 - 0.8 * (LAND.still || 0)); // still: under the roof of the Hall (js/hallbuild.js)
  u.air.value.set(wet ? 0 : (gfxLevel().mist ?? 1) * L.air[0] * (1 + 0.8 * MOOD.storm + 0.35 * n) * clear * roof, L.air[1], L.air[2], 130);
  u.airCol.value.copy(R.skyColor).lerp(R.skyTop, 0.25).multiplyScalar((L.airLum ?? 0.8) * (1 - 0.25 * MOOD.storm)); if (L.airTint) u.airCol.value.multiply(moodC.set(L.airTint)); if (MOOD.flash > 0) u.airCol.value.addScalar(MOOD.flash * 0.05);
  u.airSun.value.setRGB(FOGU.sunCol[0], FOGU.sunCol[1], FOGU.sunCol[2]).multiplyScalar(0.8 * (1 - 0.6 * MOOD.storm)); walkAir(u); /* js/walk.js */ u.airDir.value.set(FOGU.sunDir[0], FOGU.sunDir[1], FOGU.sunDir[2]); u.airMove.value.set(MOOD.drift.x, MOOD.drift.y, G.player ? hillAt(G.player.x / PX, G.player.y / PX) * 0.6 : 0);
  u.tone.value.set(L.tone[0], L.tone[1], L.tone[2], 0); u.shadeCol.value.set(L.shadeCol || '#10202c'); if (G.planet.id === 'glacius') hallGrade(u, L); // R12, js/halllight.js
}

// ---------- Weather that belongs to the story ----------
// From this step on: how much storm there is at the least and at the most. Between the two it comes and goes in long breaths.
const MOOD_STORY = {
  haven: [['h_mira', 0.15, 0.55], ['h_hum', 0.35, 0.75], ['h_titan', 0.85, 1], ['h_ship', 0.0, 0.25], ['h_home', 0.1, 0.5], ['voss', 0.0, 0.35]],
  glacius: [['g_brann', 0.1, 0.4], ['g_night', 0.4, 0.8], ['g_out', 0.8, 1], ['to_verdant', 0.0, 0.3]],
  kesh: [['k_drop', 0.0, 0.35], ['k_boss', 0.5, 0.9], ['k_back', 0.6, 1], ['k_still', 0.0, 0.1]],
  pyra: [['p_light', 0.2, 0.6], ['p_gate', 0.6, 1], ['voss', 0.8, 1]],
};
function moodStormNow() {
  if (!G.planet || !G.prog) return 0; const list = MOOD_STORY[G.planet.id]; if (!list) return 0; let q = [0, 0.1, 0.4];
  for (const e of list) if (STEP_AT[e[0]] !== undefined && G.prog.story.step >= STEP_AT[e[0]] || STEP[e[0]] !== undefined && G.prog.story.step >= STEP[e[0]]) q = e;
  if (G.title) return 0.55; const b = 0.5 + 0.5 * Math.sin(MOOD.t / 47) * Math.cos(MOOD.t / 131 + 1); return q[1] + (q[2] - q[1]) * b;
}
function moodStep(dt) { // once a picture, from updateLook, before anything reads MOOD.storm
  MOOD.t += dt; const L = lookOf(G.planet); const first = MOOD.fresh; if (!L.real) { MOOD.storm = MOOD.rain = MOOD.wet = MOOD_WET.value = MOOD.flash = MOOD.grace = 0; MOOD.bolt.w = 0; moodRain(0); return; }
  MOOD.want = MOOD.force ?? moodStormNow(); if (MOOD.fresh) { MOOD.storm = MOOD.want; MOOD.fresh = false; } else MOOD.storm += (MOOD.want - MOOD.storm) * Math.min(1, dt * 0.06);
  moodGrace(L, dt);
  const falls = L.rain ? clamp((MOOD.storm - 0.45) / 0.35, 0, 1) * L.rain : 0, soaked = (L.wet || 0) + (1 - (L.wet || 0)) * falls; MOOD.rain = falls; MOOD.wet = first || !L.rain && !L.wet ? soaked : MOOD.wet + (soaked - MOOD.wet) * Math.min(1, dt * 0.08); MOOD_WET.value = MOOD.wet; FOGU.wash[2] = 0.45 * clamp((MOOD.wet - (L.wet || 0)) / (1.001 - (L.wet || 0)), 0, 1); // wet stone, wet roofs, and the sky's edge on whoever stands in the rain (js/look.js)
  moodRain(dt);
  const w = 1 + 1.5 * MOOD.storm; MOOD.drift.x -= dt * 0.9 * w; MOOD.drift.y -= dt * 0.35 * w; GRASS.uniforms.uWind.value = 1 + 1.1 * MOOD.storm;
  // Lightning far away: soft, one at a time, never quicker than every seven seconds.
  if (dt > 0 && MOOD.storm > 0.35 && L.bolts !== 0 && !G.title && (MOOD.nextBolt -= dt * MOOD.storm) <= 0) { MOOD.nextBolt = 7 + Math.random() * 11; moodBolt(); }
  if (MOOD.flashT > 0) { MOOD.flashT -= dt; const k = 1 - MOOD.flashT / 0.62; MOOD.flash = Math.max(0, k < 0.12 ? k / 0.12 : k < 0.3 ? 1 - (k - 0.12) * 3 : k < 0.42 ? 0.46 + (k - 0.3) * 3.2 : 0.84 * (1 - (k - 0.42) / 0.58)); } else MOOD.flash = 0;
  if (typeof FLASHES !== 'undefined' && !FLASHES.on) MOOD.flash = 0; // pause menu, "Lightning flashes: off" (js/storm.js): the thunder stays, its light does not
  MOOD.bolt.w = MOOD.flash; if (MOOD.thunder > 0 && (MOOD.thunder -= dt) <= 0) moodThunder();
}
function moodBolt() { const L = lookOf(G.planet), f = L.front || [-0.6, 0, -0.8], a = Math.atan2(f[2], f[0]) + (Math.random() - 0.5) * 1.5, y = 0.10 + Math.random() * 0.06; MOOD.bolt.set(Math.cos(a), y, Math.sin(a), 0); MOOD.flashT = 0.62; MOOD.thunder = 1.6 + Math.random() * 2.6; }
function moodThunder() { if (!AUDIO.ctx || AUDIO.ctx.state !== 'running' || !NATURE.out || G.dialogue) return; const p = Math.random() - 0.5; hiss(3.4, 0.10, 'lowpass', 210, 55, 0, p, 0.7); hiss(2.2, 0.06, 'lowpass', 320, 90, 0.5, -p, 0.8); voice('sine', 52, 31, 2.8, 0.10, 0.1, p, 0.5); }

// One earned light per world (art bible 1.6): for a minute or two the sky tears open, then it sinks back. Story code calls graceNow(seconds); R.grace, 0 to 1, holds it by hand.
function graceNow(seconds = 80, from = 0) { MOOD.graceT = seconds; MOOD.grace = Math.max(MOOD.grace, from); }
// A Star Key brings it by itself: on Glacius when it is won, on Haven at the first landing with a new one. Until then the sky of Glacius holds back its northern lights.
function graceOfKeys() {
  const s = G.prog && G.prog.story, id = G.planet.id; if (!s) return 1; if (MOOD.prog !== G.prog) { MOOD.prog = G.prog; MOOD.keys = MOOD.home = s.keys; }
  if (s.keys > MOOD.keys) { MOOD.keys = s.keys; if (id === 'glacius') graceNow(110); } if (id === 'haven' && s.keys > MOOD.home && !G.title && !G.flight) { MOOD.home = s.keys; graceNow(80, 0.5); }
  return id === 'glacius' && s.keys < 1 ? 0.28 : 1;
}
function moodGrace(L, dt) {
  const held = graceOfKeys(), want = Math.max(R.grace || 0, MOOD.graceT > 0 ? 1 : 0), g = L.grace || L, u = R.skyUniforms; MOOD.graceT = Math.max(0, MOOD.graceT - dt); MOOD.grace += clamp(want - MOOD.grace, -dt / 90, dt / 6); const k = MOOD.grace;
  u.cover.value = mix(L.clouds, g.clouds ?? L.clouds, k); u.auroraAmt.value = mix(L.aurora * held, g.aurora ?? L.aurora, k); if (G.planet.id === 'glacius') u.auroraAmt.value *= mix(1, 1 / (0.10 + 0.90 * u.night.value), k) * (1 + 0.8 * hallGreen()); /* R12: its blue hour has no real night, the earned light is as bright by day */ R.renderer.toneMappingExposure = mix(L.exp, g.exp ?? L.exp, k); if (POST.comp) POST.comp.uniforms.saturation.value = mix(L.grade.sat, g.sat ?? L.grade.sat, k); MOOD.fill = mix(L.day.fill, g.fill ?? L.day.fill, k) / L.day.fill; MOOD.storm *= 1 - Math.min(1, k * dt * 2);
}

// ---------- Rain ----------
// One draw call of line pieces round the camera; the graphics card moves them (as in weatherMaterial, js/render3d.js).
const RAIN = { U: { uRun: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector3() }, uRain: { value: 0 }, uCol: { value: new THREE.Color() } } };
function moodRain(dt) {
  const amt = MOOD.rain * (LAND.dark > 0.5 || G.flight ? 0 : 1); if (amt < 0.01) { if (RAIN.m) RAIN.m.visible = false; return; }
  if (!RAIN.m) {
    const n = 2600, p = new Float32Array(n * 6), e = new Float32Array(n * 4), r = seededRandom(77); for (let i = 0; i < n; i++) { const a = [r(), r(), r()], s = r(); p.set([...a, ...a], i * 6); e.set([0, s, 1, s], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 2));
    RAIN.m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: RAIN.U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: `attribute vec2 end; uniform vec3 uRun, uAt; varying float vA;
        void main() { vec3 B = vec3(30.0, 17.0, 30.0), q = mod(position * B + uRun * (0.86 + 0.28 * end.y) - uAt, B) - B * vec3(0.5, 0.42, 0.5) + uAt; float d = distance(q, cameraPosition); q -= normalize(vec3(-4.6, -17.0, -2.4)) * end.x * (0.34 + 0.4 * end.y);
          vA = (0.30 + 0.5 * end.y) * smoothstep(1.0, 3.0, d) * smoothstep(17.0, 8.0, d); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`,
      fragmentShader: 'uniform vec3 uCol; uniform float uRain; varying float vA; void main() { gl_FragColor = vec4(uCol, vA * uRain); }' }));
    RAIN.m.frustumCulled = false; RAIN.m.renderOrder = 6; R.scene.add(RAIN.m); RAIN.n = n;
  }
  RAIN.m.visible = true; RAIN.m.geometry.setDrawRange(0, Math.floor(RAIN.n * (gfxLevel().rain ?? 1) * Math.min(1, 0.35 + amt)) * 2); RAIN.U.uRain.value = 0.55 * amt; const v = RAIN.U.uRun.value; v.x -= 4.6 * dt; v.y -= 17 * dt; v.z -= 2.4 * dt; if (v.y < -17e3) v.set(0, 0, 0);
  RAIN.U.uAt.value.copy(R.camera.position); RAIN.U.uCol.value.copy(R.skyColor).lerp(R.hemi.color, 0.6).multiplyScalar(1.5 + 3 * MOOD.flash);
}

// ---------- Size: elders on the slopes, ruins older than the colony ----------
const GIANTS = { haven: { tree: [7, 3.0, 0.6], pine: [7, 3.0, 0.6] }, glacius: { snowpine: [7, 2.7, 0.6], ice_crystal: [6, 3.0, 0.8] }, pyra: { void_spire: [5, 2.6, 0.7] } };
const placeHash = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
function giantOf(planet, kind, x, y) { const q = GIANTS[planet] && GIANTS[planet][kind]; return q && placeHash(x, y) < 1 / q[0] ? q[1] + placeHash(y, x) * q[2] : 0; }
function plantRuins(z) { // broken pillars on the slopes, outside the walkable land: nothing to bump into, no change for the simulation
  if (z.planet !== 'haven' || (z.theme !== 'ruins' && !z.outpost)) return; const M = PX, r = seededRandom(z.outpost ? 31 : 47), [cx, cz] = z.outpost ? [30, 107] : [28, 50], n = z.outpost ? 9 : 14;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.2 + 0.6 * r()) / n * TAU, far = 1.2 + r() * 5; let d = 8, x, y; do { d += 0.5; x = cx + Math.cos(a) * d; y = cz + Math.sin(a) * d * (z.outpost ? 1 : 1.5); } while (d < 34 && landD(x, y) < far);
    if (d >= 34 || caveDist(x, y) < 5 || Math.hypot(x - 47, y - 114.4) < 9 || LAND.trailNear(x, y) < 4) continue; const s = 3.3 + r() * 1.1, fallen = i % 5 === 3, sunk = r() * r() * 2.6;
    z.decorItems.push({ x: x * M, y: y * M, kind: fallen ? 'arch' : 'pillar', size: fallen ? 3.4 : s, h: wallAt(x, y) - 0.5 - sunk, rot: r() * TAU, lean: fallen ? 0.16 : (r() - 0.5) * 0.26, color: '#ffffff' });
  }
}
// The warm light that falls out of the doors of the colony: a soft patch on the ground before each, no real lights.
function hearthLight(mats) {
  const one = new THREE.PlaneGeometry(9, 8.5, 6, 6); one.rotateX(-Math.PI / 2); one.translate(0, 0, 8.4); one.scale(0.25, 0.25, 0.25);
  const g = track(THREE.BufferGeometryUtils.mergeBufferGeometries(mats.map(q => one.clone().applyMatrix4(q)))), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hillAt(p.getX(i), p.getZ(i)) + 0.12);
  const m = MOOD.hearth || (MOOD.hearth = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float T; void main() { vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y); float run = 1.0 - p.y, w = 0.30 + 0.62 * run, a = smoothstep(w, w * 0.25, abs(p.x)) * pow(max(p.y, 0.0), 1.7) * smoothstep(1.0, 0.9, p.y); gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * a * (0.85 + 0.08 * sin(T * 7.0) * sin(T * 3.1)), 1.0); }' }));
  const o = new THREE.Mesh(g, m); o.renderOrder = 2; o.frustumCulled = false; R.world.add(o);
}
// The old signs in the stones: almost dark, and every ten seconds a slow breath of light, as if something slept inside.
function sleepingLight(m) {
  m.onBeforeCompile = s => { s.uniforms.uSleepT = SC_TIME; s.vertexShader = 'uniform float uSleepT; varying float vSleep;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vSleep = 0.0;
      #ifdef USE_INSTANCING
        vSleep = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;
      #endif
      vSleep = 0.10 + 1.5 * pow(0.5 + 0.5 * sin(uSleepT * 0.62 - vSleep - position.y * 0.35), 5.0);`);
    s.fragmentShader = 'varying float vSleep;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vSleep;'); };
  m.customProgramCacheKey = () => 'sleeping'; return m;
}
// Stone so high that its top is lost in the clouds.
function hazyStone(color, y0, y1, glowing, snow, tex = 'stone') { // snow: the colour that lies on everything that looks up
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, transparent: true, ...NO_ALPHA, map: surfaceTexture(tex), emissive: glowing || '#000000', emissiveIntensity: glowing ? 0.8 : 0 }), nm = typeof surfaceNormal === 'function' && surfaceNormal(tex); if (nm) { m.normalMap = nm; m.normalScale = new THREE.Vector2(0.8, 0.8); }
  m.onBeforeCompile = s => { s.uniforms.uTop = R.skyUniforms.top; s.uniforms.uSkyT = R.skyUniforms.time; s.fragmentShader = 'uniform vec3 uTop; uniform float uSkyT;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (snow ? ` diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${new THREE.Color(snow).toArray().map(v => v.toFixed(3)).join(', ')}), smoothstep(0.35, 0.75, (vec4(normal, 0.0) * viewMatrix).y));` : '')).replace('#include <fog_fragment>', `vec3 bare = gl_FragColor.rgb;
      #include <fog_fragment>
      #ifdef USE_FOG
      { gl_FragColor.rgb = mix(bare, gl_FragColor.rgb * 0.8, 0.34); float hy = fogY + 7.0 * sin(vFogRay.x * 0.045 + uSkyT * 0.05) + 4.0 * sin(vFogRay.x * 0.11 - vFogRay.y * 0.06 - uSkyT * 0.08); gl_FragColor.a = 1.0 - 0.94 * smoothstep(${y0.toFixed(1)}, ${y1.toFixed(1)}, hy); /* its top is lost in the real clouds behind it */ }
      #endif`); }; // no haze in the last flight: then it is plain stone
  m.customProgramCacheKey = () => 'hazy3' + y0 + '|' + y1 + (snow || ''); return track(m);
}

// ---------- The sign over the goal ----------
// By world: a column of smoke with a fire at its foot (Haven, Kesh, Verdant, Nocturne), a warm lamp that flickers in cold steam (Glacius), a fountain of sparks (Pyra); birds circle over it.
// The same rule as the pillar of light it replaces: hidden within five and a half metres.
const BEACON_LOOK = { haven: ['#a9a49c', 0, 0.62], kesh: ['#8f7460', 0, 0.62], verdant: ['#c9cdbd', 0, 0.5], nocturne: ['#7d8296', 0, 0.55], glacius: ['#c6d4e6', 1, 0.42], pyra: ['#6a5048', 2, 0.55] };
const NO_ALPHA = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // never tells the last pass that it is a figure
function makeBeacon(color) {
  const g = new THREE.Group(), U = { T: SC_TIME, uCol: { value: new THREE.Color('#aaaaaa') }, uSun: { value: new THREE.Color() }, uFire: { value: new THREE.Color(color || '#ff8a3c') }, uKind: { value: 0 }, uAmt: { value: 0.6 }, uAsk: { value: 0 }, uTall: { value: 44 }, uHill: HILL_UNIFORM };
  const p = new THREE.PlaneGeometry(1, 1, 1, 24); p.translate(0, 0.5, 0);
  const plume = new THREE.Mesh(p, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...NO_ALPHA,
    vertexShader: `uniform float T, uTall; varying vec2 vP; varying float vD; void main() { float h = position.y * uTall, w = uTall < 10.0 ? 0.55 : 0.9 + 6.5 * pow(position.y, 0.8); vec3 o = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec3 to = cameraPosition - o; vec2 r = normalize(vec2(-to.z, to.x) + 1e-4); vD = length(to.xz);
      vec3 q = o; q.xz += r * position.x * w * 2.0; q.xz += vec2(0.22, 0.11) * h * (0.35 + 0.65 * position.y) + vec2(sin(h * 0.16 - T * 0.5), cos(h * 0.13 - T * 0.4)) * 1.1 * position.y; q.y += h; vP = vec2(position.x * 2.0, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`,
    fragmentShader: `uniform float T, uKind, uAmt, uAsk, uTall; uniform vec3 uCol, uSun, uFire; varying vec2 vP; varying float vD; ${SMOKE_NOISE}
      void main() { float h = vP.y * uTall, w = uTall < 10.0 ? 0.55 : 0.9 + 6.5 * pow(max(vP.y, 0.0), 0.8); vec2 q = vec2(vP.x * w, h); float a = 0.0; vec3 c = uCol;
        float n = sN(vec2(q.x * 0.55, q.y * 0.30 - T * 0.75)) * 0.55 + sN(vec2(q.x * 1.3 + 4.0, q.y * 0.75 - T * 1.35)) * 0.30 + sN(vec2(q.x * 3.1, q.y * 1.7 - T * 2.0)) * 0.15, edge = 1.0 - abs(vP.x);
        a = smoothstep(0.34, 0.70, n * smoothstep(0.0, 0.55, edge) + 0.16 * (1.0 - vP.y)) * smoothstep(1.0, 0.45, vP.y) * uAmt * (1.0 + 0.6 * uAsk); c = uCol * (0.35 + 0.95 * n) + uSun * smoothstep(0.1, 0.9, vP.x * 0.5 + 0.5) * 0.35 * n;
        float fl = 0.72 + 0.28 * sin(T * 9.0) * sin(T * 5.3 + 1.0), near = exp(-h * (uKind > 0.5 && uKind < 1.5 ? 0.55 : 0.38)) * smoothstep(1.0, 0.45, vP.y); c += uFire * near * fl * (1.6 + 2.0 * uAsk) * edge; a = max(a, near * edge * edge * 0.75);
        if (uKind > 1.5) { vec2 s = vec2(q.x * 2.6, q.y * 1.1 - T * 5.0), id = floor(s), f = fract(s) - 0.5; float on = step(0.86, sH(id)) * smoothstep(0.24, 0.05, length(f - (vec2(sH(id + 3.0), sH(id + 9.0)) - 0.5) * 0.5)) * smoothstep(0.55, 0.05, vP.y) * edge; c = mix(c, uFire * 5.0, on); a = max(a, on); }
        gl_FragColor = vec4(c, clamp(a, 0.0, 0.92) * smoothstep(5.0, 9.0, vD)); }` }));
  plume.frustumCulled = false; plume.renderOrder = 5; g.add(plume);
  const b = new THREE.InstancedBufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 0.06, 0, 0.14, -0.06, 0, 0.14, 0.03, 0, -0.1, 0.8, 0, 0.1, 0.03, 0, 0.12, -0.03, 0, -0.1, -0.03, 0, 0.12, -0.8, 0, 0.1], 3)); b.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array([0, 0.21, 0.37, 0.55, 0.72, 0.9]), 1)); b.instanceCount = 6;
  const birds = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute float k; uniform float T; void main() { float a = k * 6.2832 + T * (0.35 + 0.12 * k), r = 4.0 + 5.0 * k; vec3 p = position * 1.25; p.y += abs(position.x) * (0.2 + 0.7 * sin(T * (6.0 + 2.0 * k) + k * 40.0) * smoothstep(-0.3, 0.5, sin(T * 0.6 + k * 9.0))); vec2 d = vec2(-sin(a), cos(a)); vec3 q = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + vec3(cos(a) * r, 21.0 + 7.0 * k + sin(T * 0.4 + k * 8.0), sin(a) * r); q.xz += d * -p.z + vec2(d.y, -d.x) * p.x; q.y += p.y; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`, fragmentShader: 'void main() { gl_FragColor = vec4(0.012, 0.014, 0.018, 1.0); }' }));
  birds.frustumCulled = false; g.add(birds); g.userData = { plume, birds, U, own: !!color }; return g;
}
const SMOKE_NOISE = 'float sH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sH(i), sH(i + vec2(1, 0)), f.x), mix(sH(i + vec2(0, 1)), sH(i + vec2(1, 1)), f.x), f.y); }';
function placeBeacon(b, at, first) {
  const d = b.userData, q = BEACON_LOOK[G.planet.id] || BEACON_LOOK.haven, far = dist(at.x, at.y, G.player.x, G.player.y) > 220, x = at.x / PX, z = at.y / PX; b.position.set(x, hillAt(x, z), z); const roof = underGlass(x, z); d.plume.visible = far; d.birds.visible = far && first && !roof; d.U.uTall.value = roof ? 3.4 : 44; // under a roof no smoke and no birds: a warm shine at the place
  const lum = 0.55 + 0.45 * (1 - nightAmount()); d.U.uCol.value.set(q[0]).multiply(moodC.copy(R.hemi.color).lerp(moodC2.set('#ffffff'), 0.35)).multiplyScalar(lum); d.U.uSun.value.copy(R.sun.color).multiplyScalar(Math.min(1, R.sun.intensity * 0.3)); d.U.uKind.value = q[1]; d.U.uAmt.value = roof ? 0 : q[2] * (first ? 1 : 0.75); d.U.uAsk.value = first ? clamp(1 - (G.time - (G.askedAt ?? -99) - 6) / 2, 0, 1) : 0;
}

// ---------- Space: black, one hard sun, worlds with a night side ----------
const SPACE_SUN = new THREE.Vector3(-420, 260, -150).normalize(); // behind your left shoulder: what lies ahead shows a lit side and a dark one
const SPACE_SUN_GLSL = `vec3(${SPACE_SUN.toArray().map(v => v.toFixed(4)).join(', ')})`;
// How a world looks from above: which part is sea, how much cloud, and what still burns on its night side.
const SKIN = { haven: { sea: '#1c2a33', wet: 0.44, cloud: 0.62, ice: 0.86, night: 0.5 }, verdant: { sea: '#101d1c', wet: 0.42, cloud: 0.7, ice: 2, night: 0 }, glacius: { sea: '#27394a', wet: 0.34, cloud: 0.42, ice: 0.42, night: 0.12 }, kesh: { sea: '#2e211a', wet: 0.16, cloud: 0.24, ice: 2, night: 0.2 }, nocturne: { sea: '#0d0f18', wet: 0.4, cloud: 0.52, ice: 2, night: 0.3 }, pyra: { sea: '#120d0c', wet: 0.5, cloud: 0.4, ice: 2, night: 0, lava: 1 } };
const SKINS = {};
function worldSkin(planet) {
  if (SKINS[planet.id]) return SKINS[planet.id];
  const K = SKIN[planet.id] || SKIN.haven, W = 512, H = 256, px = new Uint8Array(W * H * 4), rnd = seededRandom(planet.id.length * 31 + 7), M = 32, lat = new Float32Array(M * M * M);
  for (let i = 0; i < lat.length; i++) lat[i] = rnd();
  const s1 = t => t * t * (3 - 2 * t), at = (x, y, z) => lat[(x & 31) + (y & 31) * M + (z & 31) * M * M];
  const n = (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = s1(x - a), v = s1(y - b), w = s1(z - c), p = (q, r) => at(a, q, r) * (1 - u) + at(a + 1, q, r) * u; return (p(b, c) * (1 - v) + p(b + 1, c) * v) * (1 - w) + (p(b, c + 1) * (1 - v) + p(b + 1, c + 1) * v) * w; };
  const f = (x, y, z, o) => { let v = 0, k = 0.5, s = 0; for (; o--;) { v += n(x, y, z) * k; s += k; k *= 0.52; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.9; } return v / s; };
  const themes = ZONES.filter(z => z.planet === planet.id).map(z => THEMES[z.theme]), land = themes.flatMap(t => [t.ground, t.ground2]).map(c => new THREE.Color(c).toArray().map(v => Math.pow(v, 1 / 2.2) * 255)), sea = new THREE.Color(K.sea).toArray().map(v => Math.pow(v, 1 / 2.2) * 255);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const la = (0.5 - (j + 0.5) / H) * Math.PI, lo = k / W * TAU, y = Math.sin(la), x = Math.cos(la) * Math.cos(lo), z = Math.cos(la) * Math.sin(lo);
    const h = f(x * 2.1 + 5, y * 2.1 + 5, z * 2.1 + 5, 6), dry = clamp((h - K.wet) * 14, 0, 1), q = clamp((f(x * 3 + 20, y * 3, z * 3 + 9, 3) - 0.25) * 1.7, 0, 0.999) * (land.length - 1), A = land[Math.floor(q)] || sea, B = land[Math.ceil(q)] || A, ridge = 0.62 + 0.76 * clamp((h - 0.35) * 2.2, 0, 1) * (0.55 + 0.9 * n(x * 34, y * 34, z * 34));
    const t = f(x * 2.4 + 9, y * 4.6 + 2, z * 2.4 + 4, 3), cl = clamp((f(x * 3.2 + t * 2.6, y * 6.4 + t * 1.8, z * 3.2 + t * 2.2, 5) - (1 - K.cloud) * 0.86) * 5.2, 0, 0.86), ice = clamp((Math.abs(y) + (h - 0.5) * 0.5 - K.ice) * 9, 0, 0.9);
    for (let c = 0; c < 3; c++) { let v = sea[c] * (0.8 + 0.4 * h) * (1 - dry) + (A[c] + (B[c] - A[c]) * (q % 1)) * ridge * dry; v += ([176, 190, 202][c] - v) * ice; v += ((K.lava ? [74, 64, 60] : [168, 172, 178])[c] - v) * cl; px[i + c] = clamp(v, 0, 255); }
    const lights = K.lava ? clamp(1 - Math.abs(h - K.wet) * 34, 0, 1) * clamp(n(x * 9, y * 9, z * 9) * 2 - 0.4, 0, 1) : K.night && dry > 0.5 && n(x * 46 + 3, y * 46, z * 46) > 1 - K.night * 0.3 && f(x * 4, y * 4 + 8, z * 4, 2) > 0.52 ? 1 : 0;
    px[i + 3] = 255 * lights * (1 - cl * 0.8) * (1 - ice);
  }
  const tex = new THREE.DataTexture(px, W, H, THREE.RGBAFormat); tex.flipY = true; tex.encoding = THREE.sRGBEncoding; tex.wrapS = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return (SKINS[planet.id] = tex);
}
function worldGlobe(planet) {
  const K = SKIN[planet.id] || SKIN.haven, air = new THREE.Color(lookOf(planet).haze || lookOf(planet).day.horizon);
  return new THREE.ShaderMaterial({ uniforms: { map: { value: worldSkin(planet) }, air: { value: air }, lamp: { value: new THREE.Color(K.lava ? '#ff4a10' : planet.id === 'nocturne' ? '#8a6aff' : '#ff9a48') } },
    vertexShader: 'varying vec3 vN, vW; varying vec2 vU; void main() { vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 air, lamp; varying vec3 vN, vW; varying vec2 vU; ${HZ_NOISE} void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW), S = ${SPACE_SUN_GLSL}; float nl = dot(N, S), day = smoothstep(-0.05, 0.5, nl), f = 1.0 - max(0.0, dot(N, V));
      vec4 t = texture2D(map, vU); vec3 g = t.rgb * (0.82 + 0.36 * n2(vU * vec2(900.0, 450.0))); // fine grain, for the moment before the clouds take you
      vec3 c = g * (vec3(1.0, 0.95, 0.86) * day * 1.55 + vec3(1.0, 0.36, 0.14) * smoothstep(-0.12, 0.05, nl) * smoothstep(0.26, 0.05, nl) * 0.45 + vec3(0.006, 0.008, 0.012));
      c += lamp * t.a * ${K.lava ? '(1.2 - day)' : '(1.0 - smoothstep(-0.1, 0.1, nl))'} * 0.9; c = mix(c, air * day * 1.5, pow(f, 3.0) * 0.8); gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
}
// What the ship mirrors in space: almost nothing, and one hard light.
let SPACE_ENV = null;
function spaceEnv() {
  if (SPACE_ENV) return SPACE_ENV;
  const s = new THREE.Scene(), sky = new THREE.Mesh(new THREE.SphereGeometry(50, 16, 10), new THREE.MeshBasicMaterial({ color: '#0b0e14', side: THREE.BackSide })), sun = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0dc').multiplyScalar(9) })), low = new THREE.Mesh(new THREE.SphereGeometry(16, 12, 8), new THREE.MeshBasicMaterial({ color: '#2a3440' }));
  sun.position.copy(SPACE_SUN).multiplyScalar(40); low.position.set(10, -30, 34); s.add(sky, sun, low);
  const p = new THREE.PMREMGenerator(R.renderer); SPACE_ENV = p.fromScene(s, 0.03).texture; p.dispose(); s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  return SPACE_ENV;
}
// Lightning inside the cloud you fall through: k = how deep you are in it.
function stormDeck(F, k, dt) {
  const D = F.deck || (F.deck = { t: 0.5, f: 0 }); D.t -= dt; D.f *= Math.exp(-dt * 7);
  if (k > 0.25 && D.t < 0) { D.t = 0.35 + Math.random() * 1.1; D.f = typeof FLASHES !== 'undefined' && !FLASHES.on ? 0 : 0.6 + Math.random() * 0.4; D.at = Math.random() * TAU; if (Math.random() < 0.5) moodThunder(); }
  for (const c of F.clouds) { const near = Math.max(0, Math.cos(c.userData.a - (D.at || 0))); c.material.color.copy(c.userData.tint).multiplyScalar(1 + D.f * near * 5); }
}

// ---------- Danger ground ----------
// Where a blow will land the ground breaks into plates and burns from below: first a glow in a few cracks, then a molten seam all round
// and white heat that runs to the edge as the blow comes. size: half length and half width in metres, then where it lies.
const TELL_GROUND = `uniform float k, half1, kind; uniform vec4 size; uniform vec3 color; varying vec2 vP;
  vec2 hh(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i).x, hh(i + vec2(1, 0)).x, f.x), mix(hh(i + vec2(0, 1)).x, hh(i + vec2(1, 1)).x, f.x), f.y); }
  vec2 plates(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + hh(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(b) - sqrt(a), a); }
  void main() {
    vec2 m = vP * size.xy; float inside, from; // inside: metres to the edge, from: how far along the blow (0 to 1)
    if (kind < 0.5) { float r = length(vP), an = abs(atan(vP.y, vP.x)); inside = min((1.0 - r) * size.x, (half1 - an) * r * size.x); from = r; if (r < 0.12) discard; }
    else if (kind < 1.5) { float r = length(vP); inside = (1.0 - r) * size.x; from = r; }
    else { inside = min(min(m.x, (1.0 - vP.x) * size.x), (1.0 - abs(vP.y)) * size.y); from = vP.x; }
    vec2 w = m * 1.5 + size.zw * 0.37; w += (nn(w * 1.3) - 0.5) * 0.7; inside += (nn(w * 2.2 + 7.0) - 0.5) * 0.16; if (inside < 0.0) discard;
    vec2 c = plates(w); float front = smoothstep(from - 0.12, from + 0.04, k * 1.12), wide = 0.05 + 0.13 * k * front, crack = smoothstep(wide, wide * 0.25, c.x), halo = smoothstep(wide * 5.0, 0.0, c.x);
    float seam = smoothstep(0.17, 0.05, inside) * (0.75 + 0.25 * nn(w * 5.0)), heat = 0.45 + 0.55 * front, pulse = smoothstep(0.86, 1.0, k);
    float e = max(crack * heat, seam); vec3 col = mix(color, vec3(1.0, 0.72, 0.34), smoothstep(0.5, 1.0, e) * (0.35 + 0.65 * front));
    float a = max(e, max(halo * heat * 0.55, 0.30 + 0.16 * front)); // the plates between the cracks are scorched, not red
    gl_FragColor = vec4(mix(vec3(0.030, 0.012, 0.008), col * (0.95 + 1.15 * k), max(e, halo * heat * 0.42)) + color * pulse * 0.4, a * smoothstep(0.0, 0.12, k + 0.08));
    #include <encodings_fragment>
  }`;

// Everything a world is built of has seen weather: what the kits paint loses its shop colours here. [how light, how much colour, what fresh snow becomes]
const WORN = { kesh: [0.68, 0.62], glacius: [0.44, 0.7, '#9dabbb'], pyra: [0.72, 0.8], verdant: [0.64, 0.42] };
function kitWorn(world, color) {
  const K = WORN[world]; if (!K || typeof color !== 'string') return color; const c = tmpColor.set(color), l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
  if (K[2] && l > 0.86) return K[2];
  return '#' + c.setRGB((l + (c.r - l) * K[1]) * K[0], (l + (c.g - l) * K[1]) * K[0], (l + (c.b - l) * K[1]) * K[0]).getHexString();
}

// ---------- What lies beside the Long Road ----------
// Every forty seconds something huge and dead slides past: the ribs of a wyrm older than the road, a tower, a wagon bigger than ours.
// One at a time, one mesh each, moved by the same number as the sand (CV.at). Not while the convoy stands or the Wyrm is there.
const GIANT = { gap: 640, first: 250, list: [], root: null, now: -1 };
function boneHorn(pts, r0, r1, cut = 1) { // a rib: thick at the foot, thin at the tip; cut: broken off there
  const n = 16, c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, 7), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 8) / n, q = c.getPointAt(u), r = mix(r0, r1, Math.pow(u, 1.3)) * (1 + 0.12 * Math.sin(u * 19 + r0 * 7)); v.fromBufferAttribute(P, i).sub(q).multiplyScalar(r); if (u > cut) { q.copy(c.getPointAt(cut)); v.multiplyScalar(0.02); } P.setXYZ(i, q.x + v.x, q.y + v.y, q.z + v.z); }
  g.computeVertexNormals(); return g;
}
const ROAD_GIANTS = [
  () => { // ribs over the road: the convoy drives through what is left of it
    const L = [], r = seededRandom(41);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (i === 3 && s > 0 || i === 7 && s < 0) continue; const x = -34 + i * 8.6 + r() * 1.4, k = 0.74 + 0.26 * Math.sin((i + 1) / 10 * Math.PI), w = 33 * (0.9 + 0.1 * k), h = 31 * k, lean = 3 + r() * 3; L.push(boneHorn([[x, -4, s * (w - 5)], [x + lean * 0.2, h * 0.3, s * (w + 2)], [x + lean * 0.6, h * 0.72, s * (w - 6)], [x + lean, h * 0.97, s * w * 0.42], [x + lean * 1.3, h * 0.98, s * w * 0.13]], 1.7 * k + 0.25, 0.3, [1, 1, 0.62, 1, 0.8, 1, 0.45, 1, 1][(i + (s > 0 ? 4 : 0)) % 9])); }
    for (let i = 0; i < 7; i++) L.push(placed(sculpt(new THREE.CylinderGeometry(2.4, 3, 3.2, 9, 3), 0.35, 2, 50 + i), -46 - i * 5.2, 0.4 - i * 0.2, 29 + i * i * 0.7, 0.2, i * 0.5, 1.4 + i * 0.1)); // its neck, going under the sand
    return [mergeAll(L), scanMaterial('#8b7a62', 'plaster', 3, { roughness: 0.9 })];
  },
  () => { // a watch-tower of the Sun Age, broken in the middle; what fell lies beside it
    const L = [], r = seededRandom(43), ring = (R0, R1, h, y, x = 0, z = 0, rx = 0, rz = 0) => L.push(placed(sculpt(new THREE.CylinderGeometry(R1, R0, h, 11, 6), 0.45, 0.6, 7 + L.length), x, y, z, rx, L.length, rz));
    ring(11.5, 9.4, 14, 6); ring(9.2, 7.6, 16, 20.5); ring(8.6, 8.8, 1.8, 13.4); ring(7.4, 6.6, 12, 34, 0.7, 0, 0, -0.05); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; L.push(placed(sculpt(new THREE.BoxGeometry(2.6, 3 + r() * 9, 2.2, 2, 5, 2), 0.4, 0.8, i), 0.8 + Math.cos(a) * 5.4, 41 + r() * 2, Math.sin(a) * 5.4, 0, -a, r() * 0.16 - 0.08)); }
    ring(6.6, 6.0, 15, 3.4, 24, 9, 0.3, 1.38); ring(6.2, 6.8, 7, 1.6, 40, 15, 0.8, 1.1); for (let i = 0; i < 14; i++) { const s = 1.4 + r() * 3.2; L.push(placed(sculpt(new THREE.BoxGeometry(s, s * 0.8, s * 1.2, 2, 2, 2), 0.35, 1, 90 + i), 8 + r() * 44, s * 0.22, (r() - 0.35) * 30, r(), r() * 3, r())); }
    return [mergeAll(L), scanMaterial('#6d4c35', 'stone', 5, { roughness: 1 })];
  },
  () => { // a sail wagon of an older convoy, twice the size of ours, that stopped
    const L = [], r = seededRandom(47), box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => L.push(placed(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz)), pole = (a, b, h, x, y, z, rx = 0, ry = 0, rz = 0) => L.push(placed(new THREE.CylinderGeometry(a, b, h, 8), x, y, z, rx, ry, rz));
    box(44, 2.2, 15, 0, 6, 0); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) if (r() > 0.22) box(2.7, 3.5 + r() * 4, 0.5, -20 + i * 2.9, 8.6 - r(), s * 7.3, s * (r() * 0.2), 0, (r() - 0.5) * 0.16); for (let i = 0; i < 8; i++) box(0.9, 1.1, 17.5, -19 + i * 5.4, 4.7, 0);
    box(12, 7.5, 11, -14, 10.8, 0, 0, 0, 0.03); box(13.5, 0.9, 12.6, -14, 15, 0, 0.05, 0, 0.05); pole(0.55, 1.15, 34, 5, 21, 0, 0, 0, -0.07); pole(0.32, 0.42, 26, 7, 33, 0, Math.PI / 2 - 0.36, 0, 0); pole(0.5, 0.9, 15, 16, 12, 2, 0, 0, -0.4); pole(0.4, 0.55, 22, 30, 2.6, 6, 0, 0.5, 1.45);
    for (const [x, z, t] of [[-15, 8.6, 0], [-2, 8.6, 0.04], [13, 8.9, -0.1], [-15, -8.6, 0], [13, -8.6, 0]]) { L.push(placed(new THREE.TorusGeometry(5.6, 0.75, 6, 26), x, 2.6, z, t, 0, 0)); for (let i = 0; i < 4; i++) box(10.6, 0.55, 0.5, x, 2.6, z, t, 0, i * Math.PI / 4 + 0.2); pole(1.1, 1.1, 1.6, x, 2.6, z, Math.PI / 2); }
    L.push(placed(new THREE.TorusGeometry(5.6, 0.75, 6, 26), 34, 0.5, 17, 1.35, 0, 0.2)); // the wheel that broke
    { const c = new THREE.PlaneGeometry(15, 20, 12, 14), P = c.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), t = (10 - y) / 20; P.setX(i, x * (1 - 0.55 * t) + Math.sin(y * 1.1) * 0.6 * t); P.setY(i, y + (t > 0.55 ? Math.sin(x * 2.7) * 3.4 * (t - 0.55) : 0)); P.setZ(i, Math.sin(x * 0.7 + y * 0.35) * 1.1 + t * 2.4); } c.computeVertexNormals(); L.push(placed(c, 7.4, 23, -1, 0, Math.PI / 2 - 0.36)); }
    return [mergeAll(L).rotateX(0.13), scanMaterial('#4c3626', 'bark', 2.2, { roughness: 0.95, side: THREE.DoubleSide })];
  },
];
const GIANT_AT = [[70, 0, 0], [6, 0.4, 0], [122, 0.25, -1.6]]; // across the road (metres), turned by, sunk by
function layGiants(root) { GIANT.root = root; GIANT.list = [null, null, null]; GIANT.now = -1; }
function viewGiants() {
  if (!GIANT.root) return; const s = Math.max(0, Math.floor((CV.at + 160) / GIANT.gap)), k = s % 3, dx = s * GIANT.gap + GIANT.first - CV.at;
  if (GIANT.now !== s) { GIANT.now = s; GIANT.list.forEach((o, i) => { if (o) o.visible = false; }); GIANT.skip = CV.still || !!LR.wyrm; }
  if (dx > 420 || GIANT.skip || CV.still || LR.wyrm) { if (GIANT.list[k]) GIANT.list[k].visible = false; return; }
  let o = GIANT.list[k]; if (!o) { const [g, m] = ROAD_GIANTS[k](), [z, ry, y] = GIANT_AT[k]; o = GIANT.list[k] = new THREE.Mesh(track(g), m); o.position.set(0, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; GIANT.root.add(o); }
  o.visible = true; o.position.x = 70 + dx;
}

// ---------- Sparks, chips and puffs ----------
// Every little thing that flies was a coloured pyramid. Now: what falls is a thin streak along its flight, hot at the front; what hangs in the air is a soft tuft.
// The matrix of an instance carries the place, the way it flies (second column, times its length) and its size (first column).
function sparkMesh(n) {
  const g = new THREE.PlaneGeometry(1, 1), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...NO_ALPHA,
    vertexShader: `varying vec2 vQ; varying vec3 vC; varying float vK, vN; void main() { vec3 o = instanceMatrix[3].xyz, d = instanceMatrix[1].xyz, to = normalize(cameraPosition - o); float w = length(instanceMatrix[0].xyz), l = length(d); vK = instanceMatrix[2].z;
      vec3 up = vK > 0.5 ? d / max(l, 1e-4) : normalize(vec3(0.0, 1.0, 0.0) - to * to.y), side = normalize(cross(up, to)); vQ = position.xy * 2.0; vC = instanceColor; vN = smoothstep(0.8, 3.0, distance(cameraPosition, o)); gl_Position = projectionMatrix * viewMatrix * vec4(o + side * position.x * w + up * position.y * max(l, w), 1.0); }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vK, vN; void main() { float r = dot(vQ, vQ), hot = vK > 0.5 ? smoothstep(-0.9, 0.9, vQ.y) : 0.0, a = vK > 0.5 ? (1.0 - vQ.x * vQ.x) * smoothstep(-1.0, 0.7, vQ.y) * smoothstep(1.0, 0.8, vQ.y) : 0.42 * exp(-r * 3.2) * smoothstep(1.0, 0.7, r); a *= vN; if (a < 0.01) discard;
      gl_FragColor = vec4(vC * (vK > 0.5 ? 0.45 + 1.7 * hot * hot : 0.75) + vec3(0.5) * hot * hot * hot * max(vC.r, max(vC.g, vC.b)), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const im = new THREE.InstancedMesh(g, m, n); im.renderOrder = 6; return im;
}
function setSpark(im, i, pt) {
  const k = pt.life / pt.max, A = im.instanceMatrix.array, o = i * 16, fly = pt.grav > 0, v = Math.hypot(pt.vx, pt.vy, pt.vz), w = pt.size * (fly ? 0.62 : 2.1 * (1.25 - 0.55 * k)) * (fly ? 0.4 + 0.6 * k : Math.min(1, k * 2.4)), l = fly ? Math.max(w * 1.2, Math.min(0.75, v * 0.055)) / Math.max(v, 0.01) : 0;
  A[o] = w; A[o + 1] = A[o + 2] = A[o + 3] = 0; A[o + 4] = pt.vx * l; A[o + 5] = pt.vy * l + (fly ? 0.0001 : 0); A[o + 6] = pt.vz * l; A[o + 7] = 0; A[o + 8] = A[o + 9] = 0; A[o + 10] = fly ? 1 : 0; A[o + 11] = 0; A[o + 12] = pt.x; A[o + 13] = pt.y; A[o + 14] = pt.z; A[o + 15] = 1;
}

let COIN_METAL = null; // one for the whole game, never given back
function coinMetal() { return COIN_METAL || (COIN_METAL = new THREE.MeshStandardMaterial({ color: '#c69a4e', metalness: 0.85, roughness: 0.32, emissive: '#6a3c0c', emissiveIntensity: 0.7 })); }

// ---------- Shots ----------
// A shot in the air: white-hot in front, its own colour behind that, and burnt out at the end. One mesh, one material per colour, so it costs what the coloured bar cost.
const TRACERS = {};
function tracer(color, long) {
  const m = TRACERS[color] || (TRACERS[color] = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, name: 'tracer' }));
  const g = geo('tracer' + color + long, () => {
    const rings = [[0.10, 0.004, 5], [0.05, 0.030, 4.2], [-0.06, 0.036, 2.6], [-0.30, 0.026, 1.0], [-0.62, 0.015, 0.35], [-1, 0.003, 0]], n = 7, P = [], C = [], I = [], own = new THREE.Color(color), c = new THREE.Color();
    rings.forEach(([z, r, k], j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push(Math.cos(a) * r, Math.sin(a) * r, z * long); c.copy(own).lerp(moodC.set('#ffffff'), j < 2 ? 0.75 : j === 2 ? 0.3 : 0).multiplyScalar(k * 0.6); C.push(c.r, c.g, c.b); if (j) { const q = (j - 1) * n, u = (i + 1) % n; I.push(q + i, q + u, q + n + i, q + u, q + n + u, q + n + i); } } });
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); return b; });
  m.side = THREE.DoubleSide; const o = new THREE.Mesh(g, m); o.castShadow = false; return o;
}

// ---------- Pyra: the last titan of the old war ----------
// It knelt down before the mountain, both hands on its sword, and never got up again. Three lances in its back, half a cloak, the rock has closed round its knees. A hundred and forty metres high, one mesh.
function fallenTitan(add, rnd) { // seen from the camp and the pitch it looks to the right, at the Gate; f = forward, y = up, z = depth
  const L = [], up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), P = (f, y, z) => [-f, y, z];
  const limb = (a, b, r0, r1, n = 10, rough = 0.07) => { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(), g = sculpt(new THREE.CylinderGeometry(r1, r0, l, n, 5), rough, 0.7, a[0]); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); L.push(g); };
  const lump = (a, rx, ry, rz, lean = 0, rough = 0.09, d = 2) => L.push(placed(sculpt(new THREE.IcosahedronGeometry(1, d), rough, 1.6, a[1]), ...a, 0, 0, lean, rx, ry, rz));
  const plate = (a, w, h, d, lean = 0, turn = 0) => L.push(placed(new THREE.BoxGeometry(w, h, d), ...a, 0, turn, lean));
  // Trunk: hips, a belt of plates, a deep chest that hangs forward, a bent back.
  lump(P(0, 31, 0), 13, 11, 15); limb(P(0, 32, 0), P(12, 56, 0), 12, 14); lump(P(12, 61, 0), 16, 19, 20, 0.5); lump(P(3, 70, 0), 13, 10, 17, 0.4); for (let i = 0; i < 3; i++) plate(P(9 - i * 3, 40 - i * 5, 0), 25 + i * 2, 4.2, 30 + i, 0.42 - i * 0.1); limb(P(1, 33, 12), P(9, 12, 15), 7, 9, 6); limb(P(2, 33, -12), P(6, 14, -15), 7, 9, 6);
  // Legs: one foot on the ground, one knee.
  limb(P(3, 30, 10), P(33, 35, 13), 10.5, 8.5); lump(P(34, 36, 13), 9.5, 9.5, 9); plate(P(41, 37, 13), 3, 15, 12, -0.25); limb(P(34, 35, 13), P(33, 2, 13), 8.2, 5.8); plate(P(39.5, 20, 13), 3, 22, 9, 0.02); plate(P(40, 1, 13), 25, 7, 12); limb(P(1, 28, -10), P(7, 5, -11), 10.5, 9); lump(P(8, 4, -11), 10, 9, 9); limb(P(7, 5, -11), P(-36, 3, -11), 8, 5.5);
  // Shoulders in three layers, the arms, both hands on the hilt.
  for (const k of [1, -1]) { const e = P(31, 50, 23 * k), h = P(48, 63 + k * 3, 2.5 * k); lump(P(17, 73, 21 * k), 12, 9.5, 11, 0.5); lump(P(17.5, 68, 25 * k), 11.5, 7, 9.5, 0.5); limb(P(18, 70, 23 * k), e, 7.6, 6); lump(e, 7, 7, 7); limb(e, h, 7, 4.6); lump(h, 5, 4.2, 5, 0, 0.12, 1); }
  // Head: bowed, a helmet with a ridge; one long horn, and one that is broken off.
  limb(P(17, 74, 0), P(30, 84, 0), 8.5, 6.5); limb(P(30, 95, 0), P(37, 77, 0), 6.6, 5.4, 9, 0.02); lump(P(30, 95, 0), 6.6, 6, 6.6, 0.4, 0.02); plate(P(38, 84.5, 0), 5.6, 13, 6, 0.38); plate(P(28.5, 99, 0), 15, 6, 1.6, 0.62);
  const horn = (z, n) => { let a = P(29, 92, 4 * z); for (let i = 0; i < n; i++) { const t = (i + 1) / 6, b = P(29 - 25 * t + 6 * t * t, 92 + 5 * t + 27 * t * t, z * (4 + 13 * Math.sin(t * 2.4))); limb(a, b, 3.2 * (1 - i / 6.4), 3.2 * (1 - (i + 1) / 6.4), 7, 0.03); a = b; } }; horn(1, 6); horn(-1, 2);
  // The sword, as long as a street, standing in the rock.
  plate(P(51, 29, 0), 8.5, 66, 2.6); plate(P(51, 29, 0), 3, 66, 3.6); plate(P(51, 60, 0), 36, 3.6, 5); for (const k of [-1, 1]) plate(P(51 + k * 18, 61.5, 0), 4, 7, 5.6); limb(P(51, 60, 0), P(51, 78, 0), 1.9, 1.9, 7, 0); lump(P(51, 80, 0), 3.6, 3.6, 3.6, 0, 0.02, 1);
  // Half a cloak, torn into strips.
  for (let i = 0; i < 10; i++) { const e = [26, 8, 34, 14, 3, 20, 6, 30, 10, 42][i], w0 = -1.45 + i * 0.32, g = new THREE.PlaneGeometry(6.4, 1, 1, 7), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const t = 0.5 - a.getY(k), w = a.getX(k) * (1 - 0.5 * t * t), R = 14 + 20 * Math.pow(t, 0.8) * (0.35 + 0.65 * Math.cos(w0)) + 3 * Math.sin(t * 5 + i * 2) * t; a.setXYZ(k, -(9 - Math.cos(w0) * R - Math.sin(w0) * w), 80 - (80 - e) * t, Math.sin(w0) * R * 1.25 + Math.cos(w0) * w); } const q = g.toNonIndexed(), b = q.clone(), n = b.attributes.position; for (let k = 0; k < n.count; k += 3) { const x = n.getX(k), y = n.getY(k), c = n.getZ(k); n.setXYZ(k, n.getX(k + 1), n.getY(k + 1), n.getZ(k + 1)); n.setXYZ(k + 1, x, y, c); } q.computeVertexNormals(); b.computeVertexNormals(); b.translate(0.5, 0, 0); L.push(q, b); }
  // Three lances: one went right through.
  for (const [a, b, r] of [[P(-44, 124, -6), P(33, 36, 4), 1.25], [P(-34, 92, 12), P(2, 66, 6), 1], [P(-9, 113, -13), P(6, 72, -6), 1]]) { limb(a, b, r, r, 6, 0); if (r > 1.1) { const g = new THREE.ConeGeometry(3.4, 17, 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())); g.translate(...b); L.push(g); } }
  // The ground that has closed round it.
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 4 + rnd() * 6; L.push(placed(sculpt(new THREE.IcosahedronGeometry(1, 1), 0.3, 1.3, i), Math.cos(a) * (46 + rnd() * 18) - 6, -5 + rnd() * 3, Math.sin(a) * (24 + rnd() * 14), rnd(), rnd() * 6, rnd(), r * 1.7, r, r)); }
  const at = [-140, 4, -112, 0.42 + Math.PI], g = mergeAll(L); // left of the volcano from the camp and from the pitch
  g.scale(1.3, 1.3, 1.3); add(g, hazyStone('#241f20', 190, 320, null, '#4a4140', 'metal'), ...at);
  const eye = placed(new THREE.BoxGeometry(2.4, 1.5, 11), ...P(39.2, 88.5, 0), 0, 0, 0.38); eye.scale(1.3, 1.3, 1.3); add(eye, neon('#e2491a'), ...at); // it is not quite out
}

// ---------- What the card has already been told ----------
// three.js compares single numbers and matrices with what it sent last, but never a list: the hills of the land, the light from all sides, the shadow's matrix went to
// every program again and again without having changed, a hundred to three hundred times a picture. Each place in a program remembers its list here; a program keeps its numbers
// until it is told new ones, and after a lost context the places are new, too.
function sendOnce(gl) {
  const same = (l, v) => { const n = v.length; let c = l.told; if (c && c.length === n) { let i = 0; while (i < n && c[i] === v[i]) i++; if (i === n) return true; } else c = l.told = new Float32Array(n); c.set(v); return false; };
  for (const k of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) { const f = gl[k]; gl[k] = (l, v) => { if (l && !same(l, v)) f.call(gl, l, v); }; }
  const m = gl.uniformMatrix4fv; gl.uniformMatrix4fv = (l, t, v) => { if (l && !same(l, v)) m.call(gl, l, t, v); };
}
