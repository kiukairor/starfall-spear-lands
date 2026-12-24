// The two looks of R11, painted in the last pass of the picture (js/gfx.js), where every pixel's colour and depth are at hand:
// Verdant is a watercolour on wet paper, and where the forest is sick only the pencil drawing is left; Nocturne is an engraving in
// black ink, with colour only where a light falls. Nothing is added to the scene, no draw call is spent.
//   lookFx                 whoever wants a look sets it in every picture (from a view... function): after each picture it is all zero again
//   lookLight(x, z, r)     a light in the world, in every picture (metres; r = radius of its circle); the six nearest to the camera count

const lookFx = {
  paper: 0,                                       // 0..1: patches of paint instead of points, a grain of rough paper, a margin the brush did not reach
  pool: 0,                                        // 0..1: colour gathers in the shade: dark parts get richer, not blacker
  wet: 0,                                         // 0..1: it rains, and the colours run
  bare: { x: 0, z: 0, r: 0, k: 0, painted: 0 },   // a place in the world without paint: middle and radius in metres, strength 0..1; painted: how far from the middle the paint is back
  ink: 0,                                         // 0..1: the picture is an engraving
  rich: 0,                                        // 0..1: after the forest is well again: every colour has more of itself
  bow: { a: 0, k: 0 },                            // a painted rainbow: the direction of its middle (like G.player.angle), strength 0..1
  inkTop: 1e4,                                    // a height in metres: above it the ink is gone (the sky counts as 160 m high at the horizon, 420 m straight up)
  lights: [],                                     // [x, z, r] in metres, filled by lookLight
};
function lookLight(x, z, r) { lookFx.lights.push([x, z, r]); }
function lookClean() { const f = lookFx; f.paper = f.pool = f.wet = f.ink = 0; f.rich = f.bow.k = 0; f.inkTop = 1e4; f.bare.k = 0; f.bare.painted = 0; f.lights.length = 0; }

const PAINT_UNIFORMS = () => ({ tDepth: { value: null }, fxOn: { value: 0 }, fx: { value: new THREE.Vector4() }, bare: { value: new THREE.Vector4() }, painted: { value: 0 }, paintSky: { value: new THREE.Vector4() }, inkTop: { value: 1e4 }, lamps: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -1)) },
  eye: { value: new THREE.Vector3() }, eyeX: { value: new THREE.Vector3() }, eyeY: { value: new THREE.Vector3() }, eyeZ: { value: new THREE.Vector3() }, nearFar: { value: new THREE.Vector2(0.1, 400) }, dot1: { value: 1 } });

// Functions of the final pass. fx: paper, pool, ink, wet · dot1: size of one stroke in points of this screen.
const PAINT_HEAD = `
  uniform sampler2D tDepth; uniform float fxOn, painted, inkTop, dot1; uniform vec4 fx, bare, paintSky; uniform vec3 lamps[6], eye, eyeX, eyeY, eyeZ; uniform vec2 nearFar;
  float fxHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float fxNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), f.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fxZ(vec2 uv) { return texture2D(tDepth, uv).r; }
  float fxFar(float z) { z = z * 2.0 - 1.0; return 2.0 * nearFar.x * nearFar.y / (nearFar.y + nearFar.x - z * (nearFar.y - nearFar.x)); }
  // Patches of paint: of four small squares around the point, the calmest one gives the colour. Edges stay, everything inside them flows together.
  vec3 fxPaint(vec2 uv, float size) {
    vec3 sum = vec3(0.0); float all = 0.0;
    for (int q = 0; q < 4; q++) {
      vec2 d = vec2(q == 0 || q == 3 ? 1.0 : -1.0, q < 2 ? 1.0 : -1.0) * px * size; vec3 m = vec3(0.0); float s = 0.0, l1 = 0.0;
      for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(0.12, 0.12) : i == 1 ? vec2(1.0, 0.3) : i == 2 ? vec2(0.3, 1.0) : vec2(0.95, 0.95); vec3 c = min(texture2D(tScene, uv + d * o).rgb, 4.0); float l = sqrt(dot(c, vec3(0.3, 0.6, 0.1))); m += c; l1 += l; s += l * l; }
      m *= 0.25; l1 *= 0.25; float v = max(s * 0.25 - l1 * l1, 0.0), w = 1.0 / (1e-4 + v * v * 160.0 + v * 0.12); sum += m * w; all += w;
    }
    return sum / all;
  }
  float fxCloud(vec2 p) { return fxNoise(p) * 0.52 + fxNoise(p * 2.3 + 5.1) * 0.29 + fxNoise(p * 5.1 + 1.7) * 0.19; }
  // The sky as one wet wash: warm at the foot, blue above, and the clouds are paper nobody painted. dir: where you look.
  vec3 fxSky(vec3 dir, float tooth, float rich) {
    float h = max(dir.y, 0.0), night = paintSky.x; vec2 p = dir.xz / (h + 0.22) * 1.25 + vec2(time * 0.0035, 3.0);
    vec3 day = mix(mix(vec3(1.0, 0.90, 0.72), vec3(0.80, 0.91, 0.93), smoothstep(0.0, 0.16, h)), mix(vec3(0.42, 0.72, 0.93), vec3(0.27, 0.62, 0.95), rich), smoothstep(0.10, 0.62, h)), dark = mix(vec3(0.50, 0.45, 0.72), vec3(0.17, 0.20, 0.47), smoothstep(0.0, 0.5, h));
    vec3 c = mix(day, dark, night); float n = fxCloud(p), thin = fxNoise(p * 1.9 + 9.0), cl = smoothstep(0.485, 0.53 + 0.24 * thin * thin, n) * smoothstep(0.02, 0.16, h), rim = smoothstep(0.075, 0.0, abs(n - 0.488)) * (1.0 - cl) * smoothstep(0.05, 0.2, h);
    c *= 1.0 - 0.13 * (fxNoise(p * 0.8 + 21.0) - 0.35) ; c = pow(c, vec3(1.0 + 0.26 * rim)); // pigment is driven to the edge of a wash and dries there
    c = mix(c, mix(vec3(0.985, 0.972, 0.94), vec3(0.40, 0.42, 0.66), night), cl * (0.94 - 0.2 * smoothstep(0.56, 0.74, n))); c = mix(c, mix(vec3(0.80, 0.80, 0.93), vec3(0.32, 0.33, 0.58), night), cl * 0.55 * smoothstep(0.60, 0.80, n));
    if (night > 0.3) { vec2 q = dir.xz / (h + 0.35) * 34.0; vec2 i = floor(q); float s = fxHash(i); if (s > 0.955) c = mix(c, vec3(1.0, 0.97, 0.86), smoothstep(0.17, 0.06, length(fract(q) - 0.5 + (vec2(fxHash(i + 3.0), fxHash(i + 8.0)) - 0.5) * 0.5)) * night * smoothstep(0.08, 0.3, h) * (1.0 - cl)); }
    return c;
  }
  // The rainbow: five colours, the five of the friends.
  vec4 fxBow(vec3 dir) {
    vec3 ax = normalize(vec3(cos(paintSky.y), -0.16, sin(paintSky.y))); float r = acos(clamp(dot(dir, ax), -1.0, 1.0)) * 57.2958 + (fxNoise(dir.xz * 14.0 + dir.y * 9.0) - 0.5) * 0.9, v = (r - 31.0) / 7.6; if (v < -0.1 || v > 1.1) return vec4(0.0);
    vec3 c = v < 0.2 ? vec3(0.45, 0.42, 0.90) : v < 0.4 ? vec3(0.36, 0.76, 0.42) : v < 0.6 ? vec3(1.0, 0.86, 0.26) : v < 0.8 ? vec3(1.0, 0.60, 0.22) : vec3(0.95, 0.30, 0.44); return vec4(c, smoothstep(-0.08, 0.06, v) * smoothstep(1.08, 0.94, v) * (0.82 + 0.18 * fxNoise(dir.xz * 40.0)));
  }
  // The outline of things, from how far away they are. One over the distance is straight across any flat ground, so only real edges bend it.
  float fxEdge(vec2 uv, float wide) {
    float c = fxFar(fxZ(uv)); vec2 o = px * wide; float i = 1.0 / c;
    float h = abs(1.0 / fxFar(fxZ(uv + vec2(o.x, 0.0))) + 1.0 / fxFar(fxZ(uv - vec2(o.x, 0.0))) - 2.0 * i), v = abs(1.0 / fxFar(fxZ(uv + vec2(0.0, o.y))) + 1.0 / fxFar(fxZ(uv - vec2(0.0, o.y))) - 2.0 * i);
    return smoothstep(0.012, 0.075, max(h, v) * c) * smoothstep(95.0, 45.0, c);
  }
`;
// In place of the plain look at the picture, at the start.
const PAINT_PICK = `
        vec2 fxUv = uv; float fxFig = 1.0, fxHere = 0.0, fxRound = 0.0; if (fxOn > 0.5 && fx.x > 0.0) { // the brush was never quite straight; a figure is drawn with care, a meadow is not
          vec2 g = gl_FragCoord.xy / dot1, off = (vec2(fxNoise(g * 0.045), fxNoise(g * 0.045 + 31.7)) - 0.5) * px * dot1; fxFig = texture2D(tScene, uv).a; if (fxFig < 0.5) { vec2 far_ = off * 9.0 + (vec2(fxNoise(g * 0.013), fxNoise(g * 0.013 + 11.3)) - 0.5) * px * dot1 * 10.0; if (texture2D(tScene, uv + far_).a < 0.5) off = far_; else off *= 2.0; } else off *= 2.6; fxUv += off * fx.x;
          { vec2 o = px * dot1 * 7.0; const vec3 K = vec3(0.3, 0.6, 0.1); fxHere = min(dot(texture2D(tScene, fxUv).rgb, K), 1.5); fxRound = 0.25 * (min(dot(texture2D(tScene, fxUv + o).rgb, K), 1.5) + min(dot(texture2D(tScene, fxUv - o).rgb, K), 1.5) + min(dot(texture2D(tScene, fxUv + vec2(o.x, -o.y)).rgb, K), 1.5) + min(dot(texture2D(tScene, fxUv + vec2(-o.x, o.y)).rgb, K), 1.5)); } if (fx.w > 0.01) fxUv.y += (fxNoise(vec2(g.x * 0.11, g.y * 0.012 + time * 0.35)) - 0.25) * px.y * dot1 * 26.0 * fx.w;
        }`;
// At the very end, on the finished colour c (0..1). l: how bright it is.
const PAINT_TAIL = `
        if (fxOn > 0.5) {
          vec2 g = gl_FragCoord.xy / dot1; float z = fxZ(uv), far = fxFar(z); vec3 ray = eyeZ + eyeX * (uv.x * 2.0 - 1.0) + eyeY * (uv.y * 2.0 - 1.0), at = eye + ray * far, dir = normalize(ray); bool sky = z > 0.99995;
          float lum = dot(c, vec3(0.3, 0.59, 0.11)), wide = fxNoise(g * 0.021) * 0.6 + fxNoise(g * 0.05 + 7.0) * 0.4, tooth = fxHash(floor(g * 0.9)) * 0.45 + fxNoise(g * 0.42) * 0.55;
          vec3 white = vec3(0.965, 0.95, 0.91);
          // ----- Watercolour -----
          if (fx.x > 0.0) {
            float fig = smoothstep(0.55, 0.85, fxFig), rich = paintSky.w, nz = paintSky.x; vec3 w;
            if (sky) { w = fxSky(dir, tooth, rich); if (paintSky.z > 0.0) { vec4 q = fxBow(dir); w = mix(w, q.rgb, q.a * paintSky.z * 0.85); } }
            else {
              // Paint is not light: a colour is the white of the paper with something taken away. How light it is becomes how thin the paint is; the shade is violet and blue, never black.
              float v = max(max(c.r, max(c.g, c.b)), 0.004), away = smoothstep(26.0, 105.0, far), big = fxNoise(at.xz * 0.11) * 0.6 + fxNoise(at.xz * 0.31 + 4.0) * 0.4; vec3 hue = c / v;
              float t = pow(clamp(v * 1.22, 0.0, 1.0), mix(0.50, 0.66, fig)); t = mix(t, min(1.0, t * 1.10 + 0.05), rich); if (fig < 0.5) t = clamp(t + (big - 0.5) * 0.22 + (wide - 0.5) * 0.16, 0.0, 1.0);
              hue = pow(hue, vec3(mix(0.74, 1.12, fig) + 0.22 * rich)); if (fig < 0.5) hue *= mix(vec3(1.05, 1.0, 0.88), vec3(0.88, 1.0, 1.10), smoothstep(0.30, 0.70, big)); // yellow runs into blue inside one green
              vec3 deep = mix(vec3(0.25, 0.25, 0.57), vec3(0.13, 0.14, 0.42), nz); w = vec3(1.0, 0.985, 0.95) * hue * mix(deep, vec3(1.0), smoothstep(0.0, 1.0, t)); w = mix(w, vec3(1.0, 0.985, 0.95), (0.05 + 0.16 * smoothstep(0.55, 0.85, big * 0.6 + wide * 0.4)) * (1.0 - fig) * (1.0 - nz)); // thin places w = mix(w, w * vec3(0.62, 0.66, 0.92), nz * 0.55);
              float gather = smoothstep(0.03, 0.22, (fxRound - fxHere) / (fxRound + fxHere + 0.02)); w *= 1.0 - 0.22 * gather * vec3(1.0, 0.95, 0.72); // where two washes meet, the darker one has dried into a line
              vec3 mist = mix(vec3(0.80, 0.89, 0.94), vec3(0.36, 0.37, 0.62), nz); w = mix(w, mist * mix(vec3(1.0), hue, 0.35), away * 0.62);
              w = mix(w, vec3(1.0, 0.80, 0.36) + (wide - 0.5) * 0.16, smoothstep(0.93, 1.0, lum) * 0.85 * nz + smoothstep(0.93, 1.0, lum) * 0.55 * (1.0 - nz)); // a lamp or a fire is yellow paint, not a hole in the sheet
              if (paintSky.z > 0.0 && far > 40.0) { vec4 q = fxBow(dir); w = mix(w, w * q.rgb * 1.15, q.a * paintSky.z * 0.5 * smoothstep(40.0, 80.0, far)); }
              float rim = fxEdge(uv, mix(1.3, 1.7, fig) * dot1); float blade = 1.0 - smoothstep(0.1, 0.2, abs(fxFig - 0.5)); w = mix(w, w * vec3(0.46, 0.44, 0.62), 0.62 * rim * mix(0.5, 1.0, fig) * (1.0 - 0.85 * blade));
            }
            w += (tooth - 0.5) * mix(0.030, 0.060, smoothstep(0.25, 0.8, lum));                                // the grain of the paper
            vec2 m = min(vUv, 1.0 - vUv) / px / dot1; float edge = min(m.x, m.y) + (fxNoise(g * 0.03) - 0.5) * 26.0 + (fxNoise(g * 0.11) - 0.5) * 9.0; // the wash ends a little before the sheet does
            w = mix(w * (1.0 - 0.16 * smoothstep(20.0, 9.0, edge)), white + (tooth - 0.5) * 0.05, smoothstep(9.0, 3.0, edge));
            c = mix(c, w, fx.x);
          }
          // ----- Only the drawing is left -----
          if (bare.w > 0.0) {
            float d = sky ? 0.0 : length(at.xz - bare.xy) + max(at.y - eye.y, 0.0) * 0.35 + (fxNoise(at.xz * 0.45) - 0.5) * 5.0 + (fxNoise(at.xz * 1.7) - 0.5) * 1.6; if (painted > 0.0 && !sky) d += (fxNoise(at.xz * 0.8 + 3.0) - 0.5) * 5.5 * smoothstep(0.0, 4.0, painted) + (fxNoise(at.xz * 3.1) - 0.5) * 1.2; // wet colour runs ahead in fingers
            float inn = length(eye.xz - bare.xy); if (sky) d = mix(bare.z * 0.62, bare.z * 1.12, clamp(dir.y * 1.25, 0.0, 1.0)) + (fxNoise(dir.xz * 7.0 + dir.y * 3.0) - 0.5) * 7.0; // the sky is painted last, from the trees up
            float out_ = sky ? 1.0 - smoothstep(bare.z * 0.55, bare.z * 1.25, inn) : 1.0 - smoothstep(bare.z * 0.62, bare.z, d), hole = painted > 0.0 ? smoothstep(painted - 0.5, painted + 0.7, d) : 1.0, k = out_ * hole * bare.w;
            if (k > 0.001) {
              float line = max(fxEdge(uv, 0.9 * dot1), 0.55 * fxEdge(uv + (vec2(fxNoise(g * 0.02), fxNoise(g * 0.02 + 9.0)) - 0.5) * px * dot1 * 7.0, 0.8 * dot1)); // a second line, a little beside the first: a hand drew this
              float turn = atan(dir.x, dir.z) * 57.0, shade = 1.0 - smoothstep(0.10, 0.44, lum), h1 = smoothstep(0.55, 0.95, abs(fract((turn * 1.6 + dir.y * 118.0) * 1.1 + fxNoise(g * 0.03) * 0.5) * 2.0 - 1.0)); // strokes, leaning, where it was dark
              float grey = 0.055 * h1 * shade + 0.50 * h1 * shade * shade * (sky ? 0.0 : 0.42) + line * 0.62 * (0.75 + 0.5 * tooth);
              vec3 p = white * (1.0 - 0.055 * (wide - 0.5)) + (tooth - 0.5) * 0.06 + (c - vec3(lum)) * 0.09 - (1.0 - lum) * 0.055; p = mix(p, vec3(0.30, 0.30, 0.33), clamp(grey, 0.0, 0.86));
              if (painted > 0.0) { float run = clamp((d - painted) / 5.5, 0.0, 1.0); vec3 q = c / max(max(c.r, max(c.g, c.b)), 0.01); p = mix(p, p * mix(vec3(1.0), q, 1.2), (1.0 - run) * 0.7 * step(painted, d + 0.5)); }
              c = mix(c, p, k);
            }
            if (painted > 0.0 && bare.w > 0.0) { float e = 1.0 - smoothstep(0.0, 2.6, abs(d - painted - 0.2)); vec3 full = pow(clamp(c, 0.0, 1.0), vec3(1.9)); c = mix(c, full, e * out_ * bare.w * 0.8); } // the wet edge: more colour than it will keep
          }
          // ----- An engraving -----
          if (fx.z > 0.0) {
            float up = sky ? mix(160.0, 420.0, clamp(dir.y * 1.2, 0.0, 1.0)) : at.y, k = fx.z * (1.0 - smoothstep(inkTop - 1.5, inkTop + 1.5, up + (fxNoise(vec2(dir.x, dir.z) * 9.0) - 0.5) * (sky ? 30.0 : 2.0)));
            if (!sky) for (int i = 0; i < 6; i++) if (lamps[i].z > 0.0) k *= smoothstep(lamps[i].z - 0.25, lamps[i].z + 0.25, length(at.xz - lamps[i].xy) + (fxNoise(at.xz * 2.2) - 0.5) * 0.25);
            if (k > 0.001) {
              float t = pow(clamp(lum * 1.75, 0.0, 1.0), 0.74), turn = atan(dir.x, dir.z) * 57.2958, tilt = asin(clamp(dir.y, -1.0, 1.0)) * 57.2958, bend = sky ? 0.0 : (fxNoise(at.xz * 0.35) - 0.5) * 1.4 + at.y * 0.25;
              float a = abs(fract(tilt * 2.6 + bend + sin(turn * 0.16) * 0.7) * 2.0 - 1.0), b = abs(fract(tilt * 1.7 + turn * 1.7 + bend * 0.6) * 2.0 - 1.0);
              float w1 = smoothstep(-0.16, 0.16, a - (1.0 - smoothstep(0.03, 0.80, t)) * 1.06 + 0.03), w2 = smoothstep(-0.18, 0.18, b - (1.0 - smoothstep(0.02, 0.42, t)) * 1.0 + 0.05), page = sky ? smoothstep(0.30, 0.62, t) : w1 * w2; // two sets of lines: the darker, the thicker
              page *= 1.0 - 0.9 * fxEdge(uv, 1.1 * dot1); vec3 ink = mix(vec3(0.045, 0.043, 0.06), vec3(0.86, 0.845, 0.80) * (0.62 + 0.38 * t), page) + (tooth - 0.5) * 0.035; c = mix(c, ink, k);
            }
          }
        }`;

const paintV = new THREE.Vector3(), paintUp = new THREE.Vector3();
function paintUniforms(u) { // from renderScene: hands the look to the final pass, and forgets it
  const f = lookFx, on = (f.paper > 0 || f.ink > 0 || f.bare.k > 0) && !G.title; u.fxOn.value = on ? 1 : 0;
  if (on) {
    const c = R.camera, e = c.matrixWorld.elements, th = Math.tan(c.fov * Math.PI / 360); u.tDepth.value = POST.rt.depthTexture;
    u.fx.value.set(f.paper, f.pool, f.ink, f.wet); u.bare.value.set(f.bare.x, f.bare.z, f.bare.r, f.bare.k); u.painted.value = f.bare.painted || 0; u.paintSky.value.set(nightAmount(), f.bow.a, f.bow.k, f.rich); u.inkTop.value = f.inkTop;
    u.eye.value.set(e[12], e[13], e[14]); u.eyeX.value.set(e[0], e[1], e[2]).multiplyScalar(th * c.aspect); u.eyeY.value.set(e[4], e[5], e[6]).multiplyScalar(th); u.eyeZ.value.set(-e[8], -e[9], -e[10]); u.nearFar.value.set(c.near, c.far); u.dot1.value = Math.max(1, POST.h / 900);
    const L = f.lights; if (L.length > 6) { const d = q => Math.hypot(q[0] - e[12], q[1] - e[14]) - q[2]; L.sort((a, b) => d(a) - d(b)); }
    for (let i = 0; i < 6; i++) { const q = L[i]; u.lamps.value[i].set(q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : -1); }
  }
  { const flat = on && f.paper > 0 ? 1 : 0; FOGU.wash[0] = flat * f.paper; FOGU.wash[1] = 5; GRASS.uniforms.uFew.value = flat; if (GRASS.material) GRASS.material.alphaToCoverage = !flat; } // for the next picture
  lookClean(); return on;
}
