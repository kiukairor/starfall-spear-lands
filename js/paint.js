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
  lid: [58, 132],                                 // from the first to the second height (metres) everything is lost in the dark: towers, or the roof of a hall
  dim: 1,                                         // how much of the pale light outside gets in here
  scratch: 0,                                     // 0..1: the engraving is turned round: a black sheet, and only what the light touches is scratched out of it in white lines
  flame: { x: 0, y: 0, z: 0, r: 0, c: null },     // the one lantern whose light throws shadows in the engraving: place and radius in metres, colour
  inkTop: 1e4,                                    // a height in metres: above it the ink is gone (the sky counts as 160 m high at the horizon, 420 m straight up)
  lights: [],                                     // [x, z, r] in metres, filled by lookLight
};
function lookLight(x, z, r, y) { lookFx.lights.push([x, z, r, y]); } // y: how high it hangs; without it, a metre above the ground there
function lookClean() { const f = lookFx; f.lid[0] = 58; f.lid[1] = 132; f.dim = 1; f.paper = f.pool = f.wet = f.ink = f.scratch = 0; f.inkTop = 1e4; f.bare.k = 0; f.bare.painted = 0; f.flame.r = 0; f.lights.length = 0; }

const PAINT_UNIFORMS = () => ({ tDepth: { value: null }, fxOn: { value: 0 }, fx: { value: new THREE.Vector4() }, bare: { value: new THREE.Vector4() }, painted: { value: 0 }, inkTop: { value: 1e4 }, scratch: { value: 0 }, lid: { value: new THREE.Vector2(58, 132) }, flame: { value: new THREE.Vector4() }, flameC: { value: new THREE.Color('#ffffff') }, lamps: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, 0)) }, dim: { value: 1 },
  eye: { value: new THREE.Vector3() }, eyeX: { value: new THREE.Vector3() }, eyeY: { value: new THREE.Vector3() }, eyeZ: { value: new THREE.Vector3() }, nearFar: { value: new THREE.Vector2(0.1, 400) }, dot1: { value: 1 } });

// Functions of the final pass. fx: paper, pool, ink, wet · dot1: size of one stroke in points of this screen.
const PAINT_HEAD = `
  uniform sampler2D tDepth; uniform float fxOn, painted, inkTop, scratch, dot1; uniform vec4 fx, bare, flame; uniform vec4 lamps[6]; uniform float dim; uniform vec3 flameC, eye, eyeX, eyeY, eyeZ; uniform vec2 nearFar, lid;
  float fxHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float fxNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), f.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fxLamp(vec4 l, vec3 at) { return length(vec3(at.x - l.x, max(0.0, abs(at.y - l.w) - 1.4), at.z - l.y)); } // a light is a ball, not a pillar
  float fxZ(vec2 uv) { return texture2D(tDepth, uv).r; }
  float fxFar(float z) { z = z * 2.0 - 1.0; return 2.0 * nearFar.x * nearFar.y / (nearFar.y + nearFar.x - z * (nearFar.y - nearFar.x)); }
  // Does anything stand between this point and the flame? Sixteen steps along the way, looked up in the picture of distances.
  float fxShade(vec3 at, vec3 L) {
    float hit = 0.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 16; i++) {
      float t = 0.02 + 0.86 * pow((float(i) + j) / 16.0, 1.3); vec3 v = mix(at, L, t) - eye; float z = dot(v, eyeZ); if (z < 0.2) continue;
      vec2 p = vec2(dot(v, eyeX) / dot(eyeX, eyeX), dot(v, eyeY) / dot(eyeY, eyeY)) / z; if (abs(p.x) > 1.0 || abs(p.y) > 1.0) continue;
      float dz = z - fxFar(fxZ(p * 0.5 + 0.5)); hit = max(hit, smoothstep(0.07 + 0.016 * z, 0.18 + 0.030 * z, dz) * smoothstep(2.4, 1.2, dz));
    }
    return hit;
  }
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
  // The outline of things, from how far away they are. One over the distance is straight across any flat ground, so only real edges bend it.
  float fxEdge(vec2 uv, float wide) {
    float c = fxFar(fxZ(uv)); vec2 o = px * wide; float i = 1.0 / c;
    float h = abs(1.0 / fxFar(fxZ(uv + vec2(o.x, 0.0))) + 1.0 / fxFar(fxZ(uv - vec2(o.x, 0.0))) - 2.0 * i), v = abs(1.0 / fxFar(fxZ(uv + vec2(0.0, o.y))) + 1.0 / fxFar(fxZ(uv - vec2(0.0, o.y))) - 2.0 * i);
    return smoothstep(0.012, 0.075, max(h, v) * c) * smoothstep(95.0, 45.0, c);
  }
`;
// In place of the plain look at the picture, at the start.
const PAINT_PICK = `
        vec2 fxUv = uv; if (fxOn > 0.5 && fx.x > 0.0) { // the brush was never quite straight
          vec2 g = gl_FragCoord.xy / dot1; fxUv += (vec2(fxNoise(g * 0.045), fxNoise(g * 0.045 + 31.7)) - 0.5) * px * dot1 * 3.2 * fx.x; if (fx.w > 0.01) fxUv.y += (fxNoise(vec2(g.x * 0.11, g.y * 0.012 + time * 0.35)) - 0.25) * px.y * dot1 * 26.0 * fx.w;
        }`;
// At the very end, on the finished colour c (0..1). l: how bright it is.
const PAINT_TAIL = `
        if (fxOn > 0.5) {
          vec2 g = gl_FragCoord.xy / dot1; float z = fxZ(uv), far = fxFar(z); vec3 ray = eyeZ + eyeX * (uv.x * 2.0 - 1.0) + eyeY * (uv.y * 2.0 - 1.0), at = eye + ray * far, dir = normalize(ray); bool sky = z > 0.99995;
          float lum = dot(c, vec3(0.3, 0.59, 0.11)), wide = fxNoise(g * 0.021) * 0.6 + fxNoise(g * 0.05 + 7.0) * 0.4, tooth = fxHash(floor(g * 0.9)) * 0.45 + fxNoise(g * 0.42) * 0.55;
          vec3 white = vec3(0.945, 0.925, 0.875);
          // ----- Watercolour -----
          if (fx.x > 0.0) {
            vec3 w = c; float lo = min(w.r, min(w.g, w.b)), hi = max(w.r, max(w.g, w.b));
            float dark = 1.0 - smoothstep(0.02, 0.42, lum); w = mix(w, vec3(lum) + (w - vec3(lum)) * 1.55 + vec3(-0.012, 0.012, 0.045), dark * fx.y); // the shade is a colour, not black
            w = mix(w, white, 0.10 + 0.17 * smoothstep(0.35, 0.95, lum));                                    // thin paint: the paper shines through, most where it is light
            w *= 1.0 + (wide - 0.5) * 0.20 * (1.0 - 0.5 * smoothstep(0.6, 1.0, lum));                          // more water here, more colour there
            float rim = fxEdge(uv, 1.6 * dot1); w *= 1.0 - 0.20 * rim * vec3(1.0, 0.92, 0.82);                 // colour dries darker along an edge
            w += (tooth - 0.5) * mix(0.050, 0.085, smoothstep(0.25, 0.8, lum));                                // the grain of the paper
            vec2 m = min(vUv, 1.0 - vUv) / px / dot1; float edge = min(m.x, m.y) + (fxNoise(g * 0.03) - 0.5) * 26.0 + (fxNoise(g * 0.11) - 0.5) * 9.0; // the wash ends a little before the sheet does
            w = mix(w * (1.0 - 0.16 * smoothstep(20.0, 9.0, edge)), white + (tooth - 0.5) * 0.05, smoothstep(9.0, 3.0, edge));
            c = mix(c, w, fx.x);
          }
          // ----- Only the drawing is left -----
          if (bare.w > 0.0) {
            float d = sky ? 0.0 : length(at.xz - bare.xy) + max(at.y - eye.y, 0.0) * 0.35 + (fxNoise(at.xz * 0.45) - 0.5) * 5.0 + (fxNoise(at.xz * 1.7) - 0.5) * 1.6;
            float inn = length(eye.xz - bare.xy); if (sky) d = mix(bare.z * 0.62, bare.z * 1.12, clamp(dir.y * 1.25, 0.0, 1.0)) + (fxNoise(dir.xz * 7.0 + dir.y * 3.0) - 0.5) * 7.0; // the sky is painted last, from the trees up
            float out_ = sky ? 1.0 - smoothstep(bare.z * 0.55, bare.z * 1.25, inn) : 1.0 - smoothstep(bare.z * 0.62, bare.z, d), hole = painted > 0.0 ? smoothstep(painted - 0.5, painted + 0.7, d) : 1.0, k = out_ * hole * bare.w;
            if (k > 0.001) {
              float line = max(fxEdge(uv, 0.9 * dot1), 0.55 * fxEdge(uv + (vec2(fxNoise(g * 0.02), fxNoise(g * 0.02 + 9.0)) - 0.5) * px * dot1 * 7.0, 0.8 * dot1)); // a second line, a little beside the first: a hand drew this
              float turn = atan(dir.x, dir.z) * 57.0, shade = 1.0 - smoothstep(0.10, 0.44, lum), h1 = smoothstep(0.55, 0.95, abs(fract((turn * 1.6 + dir.y * 118.0) * 1.1 + fxNoise(g * 0.03) * 0.5) * 2.0 - 1.0)); // strokes, leaning, where it was dark
              float grey = 0.055 * h1 * shade + 0.50 * h1 * shade * shade * (sky ? 0.0 : 0.42) + line * 0.62 * (0.75 + 0.5 * tooth);
              vec3 p = white * (1.0 - 0.055 * (wide - 0.5)) + (tooth - 0.5) * 0.06 + (c - vec3(lum)) * 0.09 - (1.0 - lum) * 0.055; p = mix(p, vec3(0.30, 0.30, 0.33), clamp(grey, 0.0, 0.86));
              c = mix(c, p, k);
            }
            if (painted > 0.0 && bare.w > 0.0) { float e = 1.0 - smoothstep(0.0, 2.6, abs(d - painted - 0.2)); vec3 full = c + (c - vec3(dot(c, vec3(0.3, 0.59, 0.11)))) * 0.9; c = mix(c, full * vec3(0.90, 0.96, 1.0), e * out_ * bare.w * 0.75); } // the wet edge: more colour than it will keep
          }
          // ----- An engraving -----
          if (fx.z > 0.0) {
            float up = sky ? mix(160.0, 420.0, clamp(dir.y * 1.2, 0.0, 1.0)) : at.y, k = fx.z * (1.0 - smoothstep(inkTop - 1.5, inkTop + 1.5, up + (fxNoise(vec2(dir.x, dir.z) * 9.0) - 0.5) * (sky ? 30.0 : 2.0)));
            float fall = 0.0, wideFall = 0.0, shadeF = 0.0; // how much of a flame still arrives here; what stands in its way
            if (!sky && scratch > 0.0) {
              for (int i = 0; i < 6; i++) if (lamps[i].z > 0.0) { float q = fxLamp(lamps[i], at) / lamps[i].z; fall = max(fall, (1.0 - smoothstep(0.62, 1.15, q)) / (1.0 + 6.0 * q * q)); wideFall = max(wideFall, 1.0 - smoothstep(0.5, 2.1, q)); }
              vec3 tint = vec3(1.16, 0.96, 0.74);
              if (flame.w > 0.0) { float q = length(at - flame.xyz) / flame.w; if (q < 2.3) { shadeF = fxShade(at, flame.xyz) * smoothstep(0.04, 0.12, q) * (1.0 - smoothstep(1.7, 2.3, q)); if (q < 1.15) tint = flameC; } }
              float lit = 0.10 + 0.30 * fall + 2.7 * fall * (1.0 - 0.9 * shadeF); vec3 w = c * tint * lit; w = mix(w, 1.0 - exp(-1.5 * w), 0.7); c = mix(c, w, fx.z * scratch); // a candle shows the true colours of things
            }
            if (!sky) for (int i = 0; i < 6; i++) if (lamps[i].z > 0.0) k *= smoothstep(lamps[i].z * mix(1.0, 0.72, scratch) - 0.25, lamps[i].z * mix(1.0, 1.12, scratch) + 0.25, fxLamp(lamps[i], at) + mix((fxNoise(at.xz * 2.2) - 0.5) * 0.25, (fxNoise(at.xz * 0.85 + at.y * 0.7) - 0.5) * 2.0 + (fxNoise(at.xz * 3.3 + at.y * 2.6 + time * 1.7) - 0.5) * 0.9 + (tooth - 0.5) * 0.5, scratch));
            if (k > 0.001) {
              float t = pow(clamp(lum * 1.75, 0.0, 1.0), 0.74), turn = atan(dir.x, dir.z) * 57.2958, tilt = asin(clamp(dir.y, -1.0, 1.0)) * 57.2958, bend = sky ? 0.0 : (fxNoise(at.xz * 0.35) - 0.5) * 1.4 + at.y * 0.25;
              float a = abs(fract(tilt * 2.6 + bend + sin(turn * 0.16) * 0.7) * 2.0 - 1.0), b = abs(fract(tilt * 1.7 + turn * 1.7 + bend * 0.6) * 2.0 - 1.0);
              float w1 = smoothstep(-0.16, 0.16, a - (1.0 - smoothstep(0.03, 0.80, t)) * 1.06 + 0.03), w2 = smoothstep(-0.18, 0.18, b - (1.0 - smoothstep(0.02, 0.42, t)) * 1.0 + 0.05), page = sky ? mix(smoothstep(0.30, 0.62, t), clamp(lum * 1.25 - 0.035, 0.0, 1.0), scratch) : w1 * w2; // two sets of lines: the darker, the thicker
              float ed = fxEdge(uv, 1.1 * dot1);
              if (scratch > 0.0 && !sky) { // black first: a white line needs light, and far away there is hardly any left
                float haze = smoothstep(26.0, 150.0, far), l1 = pow(clamp(lum * 1.75, 0.0, 1.2), 1.5) * mix(1.0, 0.38, haze) * (1.0 - 0.97 * smoothstep(lid.x, lid.y, at.y)) * (1.0 - 0.62 * wideFall) * mix(1.0, 0.12 + 1.15 * smoothstep(0.34, 0.66, fxNoise(at.xz * 0.043 + 2.7) * 0.7 + fxNoise(at.xz * 0.13) * 0.3), smoothstep(4.0, 16.0, far)) * dim - 0.018, l2 = (l1 < 0.24 ? l1 : 0.24 + (l1 - 0.24) * 0.26) + 0.5 * smoothstep(1.0, 1.25, lum), fine = 1.0 + 0.9 * haze;
                float a2 = abs(fract(tilt * 2.6 * fine + bend + sin(turn * 0.16) * 0.7) * 2.0 - 1.0), b2 = abs(fract(tilt * 1.7 + turn * 1.7 + bend * 0.6) * 2.0 - 1.0);
                float s1 = smoothstep(-0.13, 0.13, l2 * 1.35 - a2 * 0.96 - 0.05), s2 = smoothstep(0.30, 0.62, l2) * smoothstep(-0.15, 0.15, l2 * 1.2 - b2 * 0.95), cut = clamp(max(s1, s2), 0.0, 1.0) * mix(0.55, 1.0, min(1.0, dim * 1.4));
                float line = ed * smoothstep(110.0, 30.0, far) * mix(1.0 - smoothstep(lid.x * 0.86, lid.y * 0.86, at.y), 0.34 * (1.0 - smoothstep(lid.y, lid.y * 2.4, at.y)), step(lid.y, 40.0) * smoothstep(lid.x, lid.y, at.y)); // under a high roof only a few scratches are left of it
                cut = mix(max(cut, line * 0.62), cut * (1.0 - 0.9 * line), smoothstep(0.26, 0.44, l2)); // in the dark an edge is a white line, in the light a black one
                page = mix(page, cut, scratch); ed *= 1.0 - scratch;
              }
              page *= 1.0 - 0.9 * ed; vec3 ink = mix(vec3(0.045, 0.043, 0.06), vec3(0.86, 0.845, 0.80) * (0.62 + 0.38 * t), page) + (tooth - 0.5) * 0.035; c = mix(c, ink, k);
            }
          }
        }`;

const paintV = new THREE.Vector3(), paintUp = new THREE.Vector3();
function paintUniforms(u) { // from renderScene: hands the look to the final pass, and forgets it
  const f = lookFx, on = (f.paper > 0 || f.ink > 0 || f.bare.k > 0) && !G.title; u.fxOn.value = on ? 1 : 0;
  if (on) {
    const c = R.camera, e = c.matrixWorld.elements, th = Math.tan(c.fov * Math.PI / 360); u.tDepth.value = POST.rt.depthTexture;
    u.fx.value.set(f.paper, f.pool, f.ink, f.wet); u.bare.value.set(f.bare.x, f.bare.z, f.bare.r, f.bare.k); u.painted.value = f.bare.painted || 0; u.inkTop.value = f.inkTop; u.scratch.value = f.scratch; u.dim.value = f.dim; u.lid.value.set(f.lid[0], f.lid[1]); u.flame.value.set(f.flame.x, f.flame.y, f.flame.z, f.flame.r); if (f.flame.c) u.flameC.value.copy(f.flame.c);
    u.eye.value.set(e[12], e[13], e[14]); u.eyeX.value.set(e[0], e[1], e[2]).multiplyScalar(th * c.aspect); u.eyeY.value.set(e[4], e[5], e[6]).multiplyScalar(th); u.eyeZ.value.set(-e[8], -e[9], -e[10]); u.nearFar.value.set(c.near, c.far); u.dot1.value = Math.max(1, POST.h / 900);
    const L = f.lights; if (L.length > 6) { const d = q => Math.hypot(q[0] - e[12], q[1] - e[14]) - q[2]; L.sort((a, b) => d(a) - d(b)); }
    for (let i = 0; i < 6; i++) { const q = L[i]; u.lamps.value[i].set(q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : -1, q ? (q[3] ?? hillAt(q[0], q[1]) + 1) : 0); }
  }
  lookClean(); return on;
}
