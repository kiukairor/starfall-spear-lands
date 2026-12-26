// The two looks of R11, painted in the last pass of the picture (js/gfx.js), where every pixel's colour and depth are at hand:
// Verdant is a watercolour on wet paper, and where the forest is sick only the pencil drawing is left; Nocturne is an engraving in
// black ink, with colour only where a light falls. Nothing is added to the scene, no draw call is spent.
//   lookFx                 whoever wants a look sets it in every picture (from a view... function): after each picture it is all zero again
//   inkMaterial(material)  a body made of ink (only where lookFx.paper or lookFx.ink is on)
//   lookLight(x, z, r)     a light in the world, in every picture (metres; r = radius of its circle); the six nearest to the camera count

const lookFx = {
  paper: 0,                                       // 0..1: patches of paint instead of points, a grain of rough paper, a margin the brush did not reach
  flat: 0,                                        // 0..1: things lose the small pattern of their pictures: only washes are left (the figures keep theirs)
  few: 0,                                         // 0..1: fewer strokes of grass away from your feet (at least as few as flat says)
  sheet: 0,                                       // 0..1: the torn edge of the paper shows round the picture (films, and near the black place)
  damp: 0,                                        // 0..1: rain has made everything wet: dark, and it shines
  pool: 0,                                        // 0..1: colour gathers in the shade: dark parts get richer, not blacker
  wet: 0,                                         // 0..1: it rains, and the colours run
  bare: { x: 0, z: 0, r: 0, k: 0, painted: 0 },   // a place in the world without paint: middle and radius in metres, strength 0..1; painted: how far from the middle the paint is back
  ink: 0,                                         // 0..1: the picture is an engraving
  day: 0,                                         // 0: a storm, black washes and one burning light · 1: the morning after it
  bolt: 0,                                        // 0..1: lightning, now
  creep: 0,                                       // 0..1: the black place (bare) reaches for you
  rich: 0,                                        // 0..1: after the forest is well again: every colour has more of itself
  bow: { a: 0, k: 0 },                            // a painted rainbow: the direction of its middle (like G.player.angle), strength 0..1
  // of the black sheet (Nocturne):
  scratch: 0,                                     // 0..1: the engraving is turned round: a black sheet, and only what the light touches is scratched out of it in white lines
  lid: [58, 132],                                 // from the first to the second height (metres) everything is lost in the dark: towers, or the roof of a hall
  dim: 1,                                         // how much of the pale light outside gets in here
  flame: { x: 0, y: 0, z: 0, r: 0, c: null },     // the one lantern whose light throws shadows in the engraving: place and radius in metres, colour
  pale: { x: 0, y: 0, z: 0, r: 0, k: 0 },          // a wall of pale mist with light in it behind something tall, so that it stands there as a black shape: its place, how wide in metres, strength 0..1
  stain: null,                                    // lookFx.stain = { mask, pig, x, z, size, y, k }: a square of ground with a map of its own, seen from above (textures; middle, side and height in metres). mask: red: black gathers here · green: colour is held · blue: black that colour keeps out; pig: wet paint, in its own colour (js/blightfx.js)
  inkTop: 1e4,                                    // a height in metres: above it the ink is gone (the sky counts as 160 m high at the horizon, 420 m straight up)
  lights: [],                                     // [x, z, r] in metres, filled by lookLight
};
// What is a figure stands in the alpha of the scene, so nothing see-through may write there while the brush is out (rays, glows, rain).
const PAINT_MIX = { on: false, gl: null };
function paintMix(r, on) {
  const M = PAINT_MIX; if (!M.gl) { const gl = M.gl = r.getContext(), two = gl.blendFunc.bind(gl), four = gl.blendFuncSeparate.bind(gl); gl.blendFunc = (a, b) => (M.on ? four(a, b, 0, 1) : two(a, b)); gl.blendFuncSeparate = (a, b, c, d) => (M.on ? four(a, b, 0, 1) : four(a, b, c, d)); }
  if (M.on !== on) { M.on = on; r.resetState(); }
}
function lookLight(x, z, r, color = null, y, k = 1) { lookFx.lights.push([x, z, r, color, y, k]); } // color ('#rrggbb'): it also throws light of that colour, k strong; y: metres, else a little above the ground
const paintC = new THREE.Color();
function lookClean() { const f = lookFx; f.paper = f.flat = f.few = f.sheet = f.damp = f.pool = f.wet = f.ink = 0; f.rich = f.bow.k = f.day = f.bolt = f.creep = 0; f.inkTop = 1e4; f.stain = null; f.bare.k = f.pale.k = 0; f.bare.painted = 0; f.lights.length = 0; f.scratch = 0; f.lid[0] = 58; f.lid[1] = 132; f.dim = 1; f.flame.r = 0; }

// A body made of ink: give it any lit material through this. The last pass draws it as wet black with scratches of light, and its outline boils and drips; keep the body simple.
//   material: opaque, MeshStandardMaterial (light and shade become hatching). What glows (emissive) should be a mesh of its own with a normal material.
function inkMaterial(material) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material); material.transparent = false;
  material.onBeforeCompile = function (s, r) { before.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', '#include <output_fragment>\n gl_FragColor.a = 6.0;'); };
  material.customProgramCacheKey = () => 'ink' + key; return material;
}

const PAINT_UNIFORMS = () => ({ tDepth: { value: null }, fxOn: { value: 0 }, fx: { value: new THREE.Vector4() }, bare: { value: new THREE.Vector4() }, pale: { value: new THREE.Vector4() }, paleK: { value: 0 }, mistY: { value: 0 }, painted: { value: 0 }, tMask: { value: null }, tPig: { value: null }, stain: { value: new THREE.Vector4(0, 0, 1, 0) }, stainY: { value: 0 }, stainH: { value: 0 }, stainG: { value: new THREE.Vector4() }, stainR: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, paintSky: { value: new THREE.Vector4() }, paintMood: { value: new THREE.Vector4() }, sunAt: { value: new THREE.Vector3(1, 0.3, 0) }, inkTop: { value: 1e4 }, scratch: { value: 0 }, lid: { value: new THREE.Vector2(58, 132) }, dim: { value: 1 }, flame: { value: new THREE.Vector4() }, flameC: { value: new THREE.Color('#ffffff') }, lamps: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, 0)) }, lampC: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
  eye: { value: new THREE.Vector3() }, eyeX: { value: new THREE.Vector3() }, eyeY: { value: new THREE.Vector3() }, eyeZ: { value: new THREE.Vector3() }, nearFar: { value: new THREE.Vector2(0.1, 400) }, dot1: { value: 1 }, yaw0: { value: 0 }, lines: { value: new THREE.Vector3(2.4, 0, 0.2) } });

// Functions of the final pass. fx: paper, pool, ink, wet · dot1: size of one stroke in points of this screen · lines: strokes for one degree, how many halvings, how soft an edge.
const PAINT_HEAD = `
  uniform highp sampler2D tDepth; uniform sampler2D tMask, tPig; uniform vec4 stain; uniform float stainY, stainH; uniform vec4 stainG, stainR[4]; uniform float fxOn, paleK, painted, inkTop, dot1, mistY; uniform vec3 lines; uniform vec4 fx, bare, pale, paintSky, paintMood; uniform vec3 sunAt; uniform vec4 lampC[6]; uniform vec4 lamps[6], flame; uniform float scratch, dim, yaw0; uniform vec2 lid; uniform vec3 flameC, eye, eyeX, eyeY, eyeZ; uniform vec2 nearFar;
  float fxHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
#ifdef LITE
  float fxNoise(vec2 p) { return 0.5 + 0.23 * sin(p.x * 2.1 + p.y * 0.7) + 0.23 * sin(p.y * 2.3 - p.x * 0.9); } // two waves in place of noise
#elif defined(NOISE_PIC)
  uniform sampler2D tNoise; float fxNoise(vec2 p) { vec2 i = floor(p), f = p - i; return texture2D(tNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; } // the same noise out of a small picture (js/light.js): one look in place of four sums, some forty times a point
#else
  float fxNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), f.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
  float fxTurn(vec3 d) { float s = sin(yaw0), c = cos(yaw0); return (atan(d.x * c - d.z * s, d.x * s + d.z * c) + yaw0) * 57.2958; } // the way you look, in degrees, without a seam anywhere in the picture
  float fxLamp(vec4 l, vec3 at) { return length(vec3(at.x - l.x, max(0.0, abs(at.y - l.w) - 1.4), at.z - l.y)); } // a light is a ball, not a pillar
  float fxZ(vec2 uv) { return texture2D(tDepth, uv).r; }
  float fxFar(float z) { z = z * 2.0 - 1.0; return 2.0 * nearFar.x * nearFar.y / (nearFar.y + nearFar.x - z * (nearFar.y - nearFar.x)); }
  // Does anything stand between this point and the flame? Sixteen steps along the way, looked up in the picture of distances.
  float fxShade(vec3 at, vec3 L) {
#ifdef LITE
    return 0.0;
#else
    float hit = 0.0, j = 0.15 + 0.7 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < 16; i++) {
      float t = 0.02 + 0.86 * pow((float(i) + j) / 16.0, 1.3); vec3 v = mix(at, L, t) - eye; float z = dot(v, eyeZ); if (z < 0.2) continue;
      vec2 p = vec2(dot(v, eyeX) / dot(eyeX, eyeX), dot(v, eyeY) / dot(eyeY, eyeY)) / z; if (abs(p.x) > 1.0 || abs(p.y) > 1.0) continue;
      float dz = z - fxFar(fxZ(p * 0.5 + 0.5)); hit = max(hit, smoothstep(0.07 + 0.016 * z, 0.18 + 0.030 * z, dz) * smoothstep(2.4, 1.2, dz));
    }
    return hit;
#endif
  }
  float turnOf(vec3 d) { return atan(d.x, d.z); }
  float fxMark(vec2 uv) { return smoothstep(3.0, 3.8, texture2D(tScene, uv).a); } // 6 in the alpha of the scene: this is made of ink (a number that nothing between a figure and a meadow can pass through)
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
  // The sky as one wet wash. day 1: warm at the foot, blue above, the clouds are paper nobody painted. day 0: a storm that does not move on: black wash over black wash, and one burning slit where the sun must be.
  vec3 fxSky(vec3 dir, float day) {
    float h = max(dir.y, 0.0), night = paintSky.x; vec2 p = dir.xz / (h + 0.22) * 1.25 + vec2(time * 0.0035, 3.0); vec3 lightC = vec3(0.0), darkC = vec3(0.0);
    if (day > 0.0) {
      float sun = max(dot(normalize(dir.xz + 1e-4), normalize(sunAt.xz)), 0.0), warm = pow(sun, 3.0) * exp(-h * 2.6); vec2 q = dir.xz / (h + 0.18) * 0.8 + vec2(time * 0.006, 4.0); float n = fxCloud(q + fxNoise(q * 0.6) * 0.7), up = fxCloud(q + vec2(0.10) + normalize(sunAt.xz + 1e-4) * 0.14);
      vec3 c = mix(vec3(0.38, 0.42, 0.42), vec3(0.12, 0.21, 0.31), smoothstep(0.0, 0.5, h)); c += vec3(0.64, 0.41, 0.19) * warm + vec3(0.24, 0.15, 0.05) * exp(-h * 3.0) * (0.4 + 0.6 * sun); vec3 cloud = mix(vec3(0.105, 0.125, 0.145), vec3(0.34, 0.36, 0.36), smoothstep(0.02, 0.35, up - n + 0.16)); cloud += vec3(1.0, 0.66, 0.30) * smoothstep(0.62, 0.44, n) * (0.16 + 0.75 * warm); // the storm breaks up: its clouds are still black, and on the side of the sun they burn
      c = mix(c, cloud, smoothstep(0.40, 0.60, n) * 0.94); lightC = mix(c, c * vec3(0.16, 0.20, 0.32), night);
    }
    if (day < 1.0) {
      float sun = max(dot(normalize(dir.xz + 1e-4), normalize(sunAt.xz)), 0.0); vec2 q = dir.xz / (h + 0.16) * 0.9 + vec2(time * 0.010, time * 0.004); float n = fxCloud(q + fxNoise(q * 0.7) * 0.8), low = fxCloud(q * 2.1 + 13.0);
      vec3 c = mix(vec3(0.150, 0.200, 0.195), vec3(0.030, 0.048, 0.056), smoothstep(0.0, 0.55, h)); c *= mix(0.42, 1.55, smoothstep(0.30, 0.68, n)); c = mix(c, vec3(0.012, 0.018, 0.022), 0.72 * smoothstep(0.52, 0.72, low) * smoothstep(0.03, 0.2, h));
      vec3 fire = vec3(0.86, 0.70, 0.42); float slit = exp(-pow((h - 0.055 - 0.02 * n) * 17.0, 2.0)) * pow(sun, 5.0), halo = pow(sun, 3.0) * exp(-h * 5.5); c += fire * (slit * 0.55 + halo * 0.16) * (1.0 - 0.75 * night); // the one burning thing
      c += vec3(0.40, 0.42, 0.34) * 0.16 * pow(sun, 2.0) * smoothstep(0.60, 0.45, abs(n - 0.5) * 6.0) * exp(-h * 3.0) * (1.0 - night); c *= 1.0 - 0.45 * night; c += vec3(0.62, 0.70, 0.80) * paintMood.y * (0.25 + 0.75 * smoothstep(0.35, 0.65, n)); darkC = c; // paintMood.y: lightning
    }
    return mix(darkC, lightC, day);
  }
  // The rainbow: five colours, the five of the friends.
  vec4 fxBow(vec3 dir) {
    vec3 ax = normalize(vec3(cos(paintSky.y), -0.16, sin(paintSky.y))); float r = acos(clamp(dot(dir, ax), -1.0, 1.0)) * 57.2958 + (fxNoise(dir.xz * 14.0 + dir.y * 9.0) - 0.5) * 0.9, v = (r - 31.0) / 7.6; if (v < -0.1 || v > 1.1) return vec4(0.0);
    vec3 c = v < 0.2 ? vec3(0.45, 0.42, 0.90) : v < 0.4 ? vec3(0.36, 0.76, 0.42) : v < 0.6 ? vec3(1.0, 0.86, 0.26) : v < 0.8 ? vec3(1.0, 0.60, 0.22) : vec3(0.95, 0.30, 0.44); return vec4(c, smoothstep(-0.08, 0.06, v) * smoothstep(1.08, 0.94, v) * (0.82 + 0.18 * fxNoise(dir.xz * 40.0)));
  }
  // The outline of things, from how far away they are. One over the distance is straight across any flat ground, so only real edges bend it.
  float fxCut(float p, float tone, float amp) { // one set of lines. Their distance is chosen on the screen (never finer than the eye and the grid can carry), it changes only by halves, and one half fades into the other
    float i = floor(lines.y), s = exp2(-i), A = abs(fract(p * s) * 2.0 - 1.0), B = abs(fract(p * s * 0.5) * 2.0 - 1.0); return mix(smoothstep(-lines.z, lines.z, tone - A * amp), smoothstep(-lines.z, lines.z, tone - B * amp), smoothstep(0.35, 0.65, lines.y - i));
  }
  float fxEdge(vec2 uv, float wide) {
    float c = fxFar(fxZ(uv)); vec2 o = px * wide; float i = 1.0 / c;
    float h = abs(1.0 / fxFar(fxZ(uv + vec2(o.x, 0.0))) + 1.0 / fxFar(fxZ(uv - vec2(o.x, 0.0))) - 2.0 * i), v = abs(1.0 / fxFar(fxZ(uv + vec2(0.0, o.y))) + 1.0 / fxFar(fxZ(uv - vec2(0.0, o.y))) - 2.0 * i);
    return smoothstep(0.012, 0.075, max(h, v) * c) * smoothstep(95.0, 45.0, c);
  }
`;
// In place of the plain look at the picture, at the start.
const PAINT_PICK = `
        vec2 fxUv = uv; float fxLive = 0.0, fxFig = 1.0, fxHere = 0.0, fxRound = 0.0, fxInk = 0.0; if (fxOn > 0.5 && fx.x > 0.0) { // the brush was never quite straight; a figure is drawn with care, a meadow is not
          vec2 g = gl_FragCoord.xy / dot1, off = (vec2(fxNoise(g * 0.045), fxNoise(g * 0.045 + 31.7)) - 0.5) * px * dot1; fxFig = texture2D(tScene, uv).a; if (fxFig < 0.5) { vec2 far_ = off * 9.0 + (vec2(fxNoise(g * 0.013), fxNoise(g * 0.013 + 11.3)) - 0.5) * px * dot1 * 10.0; if (texture2D(tScene, uv + far_).a < 0.5) off = far_; else off *= 2.0; } else off *= 2.6; fxUv += off * fx.x;
          { vec2 q = (vec2(fxNoise(g * 0.06 + time * 0.7), fxNoise(g * 0.06 + 17.0 - time * 0.6)) - 0.5) * px * dot1 * 34.0, q2 = q * 0.35 + vec2(0.0, 1.0) * px * dot1 * 9.0 * fxNoise(vec2(g.x * 0.09, time * 0.4)); vec3 m_ = vec3(texture2D(tScene, uv + q).a, fxFig, texture2D(tScene, uv + q2).a); fxInk = smoothstep(3.0, 3.8, max(m_.x, max(m_.y, m_.z))); fxLive = step(7.0, max(m_.x, max(m_.y, m_.z))); if (fxLive > 0.5 && fxFig > 7.0) fxLive = 2.0; if (fx.x < 0.01 && fxFig < 1.5) fxInk = 0.0; } // a body of ink has no fixed outline
          { vec2 o = px * dot1 * 7.0; const vec3 K = vec3(0.3, 0.6, 0.1); fxHere = min(dot(texture2D(tScene, fxUv).rgb, K), 1.5); fxRound = 0.25 * (min(dot(texture2D(tScene, fxUv + o).rgb, K), 1.5) + min(dot(texture2D(tScene, fxUv - o).rgb, K), 1.5) + min(dot(texture2D(tScene, fxUv + vec2(o.x, -o.y)).rgb, K), 1.5) + min(dot(texture2D(tScene, fxUv + vec2(-o.x, o.y)).rgb, K), 1.5)); } if (fx.w > 0.01) fxUv.y += (fxNoise(vec2(g.x * 0.11, g.y * 0.012 + time * 0.35)) - 0.25) * px.y * dot1 * 26.0 * fx.w;
        }`;
// At the very end, on the finished colour c (0..1). l: how bright it is.
const PAINT_TAIL = `
        if (fxOn > 0.5) { c = max(c, 0.0);
          vec2 g = gl_FragCoord.xy / dot1; float z = fxZ(uv), far = fxFar(z); vec3 ray = eyeZ + eyeX * (uv.x * 2.0 - 1.0) + eyeY * (uv.y * 2.0 - 1.0), at = eye + ray * far, dir = normalize(ray); bool sky = z > 0.99995;
          float lum = dot(c, vec3(0.3, 0.59, 0.11)), wide = fxNoise(g * 0.021) * 0.6 + fxNoise(g * 0.05 + 7.0) * 0.4, tooth = fxHash(floor(g * 0.9)) * 0.45 + fxNoise(g * 0.42) * 0.55;
          vec3 white = vec3(0.965, 0.95, 0.91);
          // ----- Watercolour -----
          float d = 1e4, out_ = 0.0, alive = 0.0, hole = 1.0, day = paintMood.x, nz = paintSky.x, inn = length(eye.xz - bare.xy);
          vec3 lampSum = vec3(0.0), nrm = vec3(0.0, 1.0, 0.0); float guard = 0.0, golden = pow(max(dot(normalize(dir.xz + 1e-4), normalize(sunAt.xz + 1e-4)), 0.0), 5.0); if (fx.x > 0.0 && !sky) { // whoever carries a light throws it on what is near, and holds the black back
            vec3 dx_ = dFdx(at), dy_ = dFdy(at), n_ = cross(dx_, dy_); n_ /= max(length(n_), 1e-9); if (dot(n_, dir) > 0.0) n_ = -n_; nrm = n_; vec3 add = vec3(0.0), shine = vec3(0.0);
            for (int i = 0; i < 6; i++) if (lamps[i].z > 0.0) { vec3 q = vec3(lamps[i].x, lampC[i].w, lamps[i].y) - at; float q2 = dot(q, q), far2 = lamps[i].z * lamps[i].z * 4.0; if (q2 < far2) { add += lampC[i].rgb * (0.30 + 0.70 * max(dot(n_, q * inversesqrt(q2 + 1e-4)), 0.0)) / (1.5 + q2 * 0.20) * (1.0 - q2 / far2); { vec3 rr = reflect(dir, normalize(vec3((fxNoise(at.xz * 3.1 + time * 0.6) - 0.5) * 0.10, 1.0, (fxNoise(at.xz * 3.1 + 40.0 - time * 0.5) - 0.5) * 0.10))); shine += lampC[i].rgb * pow(max(dot(rr, q * inversesqrt(q2 + 1e-4)), 0.0), 70.0) * smoothstep(0.86, 0.97, n_.y) / (1.0 + q2 * 0.012); } guard = max(guard, 1.0 - smoothstep(lamps[i].z * 0.72, lamps[i].z, length(q.xz) + (fxNoise(at.xz * 1.1 + time * 0.12) - 0.5) * 1.8)); } }
            add /= 1.0 + 0.8 * max(add.r, max(add.g, add.b)); lampSum = add; c += (c * 3.4 + 0.035) * add * (1.0 - 0.7 * day) * mix(1.25, 0.2, smoothstep(0.55, 0.85, fxFig)); c += shine * 0.55 * (1.0 - day); // and it stands in the wet ground upside down
          }
          if (bare.w > 0.0) { // how far into the black place this point is; its edge never keeps still
            if (sky) out_ = 0.0;
            else {
              float turn_ = atan(at.z - bare.y, at.x - bare.x) * bare.z, bend = (fxNoise(at.xz * 0.45) - 0.5) * 2.4, finger = max(pow(fxNoise(vec2((turn_ + bend) / 2.1, 3.0 + time * 0.020)), 2.0) * 11.0, pow(fxNoise(vec2((turn_ + bend * 1.5) / 0.75, 23.0 - time * 0.030)), 3.0) * 8.0) * (1.0 + 0.8 * paintMood.z) * (0.75 + 0.5 * fxNoise(at.xz * 0.9)); // wet black fingers, low over the ground
              float r = length(at.xz - bare.xy), crawl = fxNoise(at.xz * 0.32 + vec2(time * 0.05, -time * 0.04)) - 0.5, vein = 1.0 - abs(fxNoise(at.xz * 0.55 + vec2(-time * 0.03, time * 0.045)) * 2.0 - 1.0); d = r + max(at.y - eye.y, 0.0) * 0.30 + crawl * 6.0 + (fxNoise(at.xz * 1.7) - 0.5) * 1.6;
              out_ = 1.0 - smoothstep(bare.z - 1.6, bare.z - 0.2, d); float reach = bare.z + 2.6 + 7.0 * paintMood.z; out_ = max(out_, smoothstep(0.86, 0.95, vein + 0.10 * (1.0 - smoothstep(bare.z - 2.0, reach, r))) * (1.0 - smoothstep(bare.z - 1.0, reach, r)) * (1.0 - smoothstep(0.35, 1.3, at.y - eye.y + 2.4))); // black veins over the ground
              out_ = max(out_, (1.0 - smoothstep(finger - 0.5, finger, r - bare.z + 1.0)) * (1.0 - smoothstep(0.5, 1.5, at.y - mistY + (fxNoise(at.xz * 2.1) - 0.5) * 0.9))); alive = (1.0 - smoothstep(0.0, 11.0, r - bare.z)) * (1.0 - out_) * step(painted, 0.0); out_ *= (1.0 - guard) * (1.0 - 0.92 * smoothstep(0.55, 0.85, fxFig)); // whoever lives stays real: only the world is scratched
              if (painted > 0.0) { float f = d + (fxNoise(at.xz * 0.8 + 3.0) - 0.5) * 5.5 * smoothstep(0.0, 4.0, painted) + (fxNoise(at.xz * 3.1) - 0.5) * 1.2; hole = smoothstep(painted - 0.5, painted + 0.7, f); d = f; day = max(day, (1.0 - smoothstep(painted - 6.0, painted + 1.0, f)) * bare.w); } // wet colour runs outwards in fingers, and where it has been it is morning
            }
          }
          vec3 pig = vec3(0.0); float gath = 0.0, ash = 0.0, won = 0.0;
          if (stain.w > 0.0 && !sky) { // a piece of ground with a map of its own
            float up_ = at.y - stainY; vec2 q = (at.xz - stain.xy + (vec2(fxNoise(at.xz * 1.1 + 3.0), fxNoise(at.xz * 1.1 + 47.0)) - 0.5) * 1.3 + (vec2(fxNoise(at.xz * 4.1), fxNoise(at.xz * 4.1 + 19.0)) - 0.5) * 0.35) / stain.z + 0.5, e_ = min(q, 1.0 - q); float in_ = smoothstep(0.0, 0.03, min(e_.x, e_.y)) * stain.w, fig_ = smoothstep(0.55, 0.85, fxFig);
            if (in_ > 0.0) { vec4 m = texture2D(tMask, q); float held = smoothstep(0.30, 0.75, m.g) * in_ * (1.0 - smoothstep(2.0, 5.5, up_)), low = in_ * (1.0 - smoothstep(0.15, 0.50, up_)) * (1.0 - fig_); pig = texture2D(tPig, q).rgb * low; ash = in_ * (1.0 - smoothstep(0.10, 0.40, up_)) * (1.0 - fig_) * smoothstep(23.0, 17.0, length(at.xz - stain.xy) + (fxNoise(at.xz * 0.4) - 0.5) * 7.0) * (1.0 - held); gath = max(m.r, m.b * (1.0 - held)) * low; out_ *= 1.0 - held; won = held * (1.0 - smoothstep(0.12, 0.45, up_)) * (1.0 - fig_); }
            out_ *= 1.0 - 0.94 * fig_; // who fights here keeps their own colours
          }
          if (fx.x > 0.0) {
            float strong = bare.w > 0.0 ? max(bare.w * (1.0 - smoothstep(bare.z, bare.z + 9.0, d)) * step(painted, 0.0), painted > 0.0 ? 1.0 - smoothstep(1.0, 11.0, abs(d - painted)) : 0.0) : 0.0, much = mix(fx.x, 1.0, 0.8 * strong); // the brush shows most where the black begins, and where the colour comes back
            float fig = smoothstep(0.55, 0.85, fxFig), rich = paintSky.w; vec3 w, paper = mix(vec3(0.030, 0.034, 0.042), white, paintMood.x);
            if (sky) { w = fxSky(dir, day); if (paintSky.z > 0.0) { vec4 q = fxBow(dir); w += q.rgb * q.a * paintSky.z * 0.26; } }
            else {
              float v = max(max(c.r, max(c.g, c.b)), 0.004), big = fxNoise(at.xz * 0.11) * 0.6 + fxNoise(at.xz * 0.31 + 4.0) * 0.4, blade = 1.0 - smoothstep(0.1, 0.2, abs(fxFig - 0.5)), gather = smoothstep(0.03, 0.22, (fxRound - fxHere) / (fxRound + fxHere + 0.02)), rim = fxEdge(uv, mix(1.3, 1.7, fig) * dot1); vec3 hue = c / v, wd = vec3(0.0), wl = vec3(0.0);
              { float wall = (1.0 - fig) * (1.0 - blade) * smoothstep(0.50, 0.14, abs(nrm.y)) * smoothstep(0.2, 1.4, at.y - mistY) * smoothstep(85.0, 30.0, far); if (wall > 0.01) { // bark: long furrows, and moss that climbs out of the wet
                float fur = fxNoise(vec2(at.x * 2.3 + at.y * 0.13, at.z * 2.3 - at.y * 0.10)), fine = fxNoise(vec2(at.x * 6.5 + at.y * 0.5, at.z * 6.5 - at.y * 0.4)), moss = smoothstep(0.46, 0.68, fxNoise(at.xz * 0.55 + vec2(at.y * 0.30, -at.y * 0.22)) + 0.22 * (fine - 0.5) + 0.16 * smoothstep(7.0, 0.0, at.y - mistY));
                v *= mix(1.0, (0.42 + 0.95 * smoothstep(0.22, 0.70, fur)) * (0.72 + 0.50 * fine), 0.62 * wall); hue = mix(hue, vec3(0.62, 0.92, 0.34), 0.62 * moss * wall); v *= 1.0 - 0.28 * moss * wall; } }
              if (day > 0.0) { // The morning after. The same old forest, wet through, and a low sun in it: gold where it falls, deep cold green where it does not.
                float t = clamp(v * mix(1.75, 1.15, rich), 0.0, 1.0), loud = smoothstep(0.45, 0.95, 1.0 - min(hue.r, min(hue.g, hue.b))); t = mix(t, mix(t, t * t * (3.0 - 2.0 * t), 0.45 * rich), 1.0 - fig); t = mix(t, 0.05 + 0.74 * pow(t, 0.80) * (1.0 - 0.30 * smoothstep(0.35, 1.0, t)), fig); if (fig < 0.5) t *= (0.88 + 0.22 * big + 0.14 * (wide - 0.5)) * (1.0 - 0.5 * rich * smoothstep(0.78, 0.95, v) * smoothstep(0.50, 0.75, hue.b)); /* a lantern by day: half as bright */ vec3 h2 = pow(hue, vec3(mix(0.95, 1.05, fig) + 0.02 * rich)); wl = h2 * t; float g2 = dot(wl, vec3(0.3, 0.59, 0.11)); wl = mix(vec3(g2), wl, 1.0 - rich * (mix(0.30, 0.10, fig) + mix(0.30, 0.16, fig) * loud)); // mood: early morning, not noon: whatever is loud is turned down, gold only where the sun touches
                if (blade > 0.0) wl = mix(wl, g2 * mix(vec3(0.98, 0.86, 0.36), mix(vec3(0.68, 0.85, 0.74), vec3(0.98, 0.88, 0.52), smoothstep(0.25, 0.60, t)), rich), 0.62 * blade); float lime = rich * (1.0 - fig) * smoothstep(0.22, 0.62, hue.g - hue.b) * smoothstep(-0.06, 0.10, hue.g - hue.r); wl = mix(wl, g2 * vec3(0.78, 0.98, 0.68), 0.80 * lime) * (1.0 - 0.24 * lime * (1.0 - blade)); /* lime becomes moss */ wl *= mix(mix(vec3(0.52, 0.77, 1.02), vec3(1.24, 1.01, 0.70), smoothstep(0.28, 0.70, t)), mix(vec3(0.74, 0.90, 1.06), vec3(1.10, 0.99, 0.84), smoothstep(0.20, 0.62, t)), fig); { float bark = rich * (1.0 - fig) * (1.0 - blade) * (1.0 - lime) * smoothstep(0.12, 0.45, hue.r - hue.b); wl = mix(wl, dot(wl, vec3(0.3, 0.59, 0.11)) * vec3(1.10, 0.98, 0.82), 0.66 * bark) * (1.0 - 0.20 * bark * smoothstep(0.30, 0.70, t)); } /* and bark stays grey in the low sun */ /* cloth and fur keep their own colour in it */ wl += vec3(0.020, 0.034, 0.038) * (1.0 - t); wl += fig * rich * vec3(0.040, 0.058, 0.074) * (1.0 - t) * (0.35 + 0.95 * max(nrm.y, 0.0)); /* the sky on dark backs: a shape, not a hole */ wl *= 1.0 - 0.30 * gather; float warm = golden;
                wl = mix(wl, mix(mix(vec3(0.27, 0.34, 0.40), vec3(0.98, 0.73, 0.40), warm), mix(vec3(0.200, 0.262, 0.305), vec3(0.60, 0.485, 0.345), warm), rich), smoothstep(mix(16.0, 9.0, rich), mix(125.0, 100.0, rich), far) * mix(mix(0.40, 0.58, rich), mix(0.62, 0.68, rich), warm)); wl = mix(wl, wl * 0.30, (0.45 - 0.20 * rich) * rim * mix(0.45, 0.8, fig) * (1.0 - 0.9 * blade) * smoothstep(70.0, 30.0, far)); wl *= mix(1.0, 0.42, nz);
              }
              if (day < 1.0) { // Storm. The paper is black, and light is what lies on top: deep green and blue in the shade, a dull gold where the sun still gets through, ink along every edge.
                float t = clamp(v * 1.18, 0.0, 1.0); if (fig < 0.5) t *= 0.80 + 0.30 * big + 0.24 * (wide - 0.5); t = mix(t, t * t * (3.0 - 2.0 * t), 0.55); vec3 h2 = pow(hue, vec3(mix(0.85, 1.0, fig)));
                wd = h2 * t; float g2 = dot(wd, vec3(0.3, 0.59, 0.11)); wd = mix(vec3(g2), wd, 0.92); wd *= mix(vec3(0.60, 0.90, 1.02), vec3(1.20, 1.01, 0.74), smoothstep(0.10, 0.62, t)); wd += (vec3(0.010, 0.022, 0.028) + vec3(0.016, 0.022, 0.020) * smoothstep(2.2, 0.0, at.y - mistY) * smoothstep(60.0, 12.0, far)) * (1.0 - t); // split: cold shade, warm light
                { float foot = smoothstep(1.1, 0.0, at.y - mistY) * (1.0 - fig), low = clamp(-dir.y, 0.0, 1.0); wd += vec3(0.040, 0.053, 0.053) * foot * (0.35 + 0.65 * big) * (0.7 + 1.1 * pow(1.0 - low, 3.0)); } // the wet ground gives back a little of the sky
                wd *= 1.0 - 0.45 * gather; vec3 burn = c * vec3(1.18, 0.96, 0.70); wd = mix(wd, burn, smoothstep(0.80, 0.98, max(lum, v * 0.92)) * 0.9); // what burns, burns
                wd = mix(wd, wd * 0.14, 0.62 * rim * mix(0.45, 0.8, fig) * (1.0 - 0.9 * blade) * smoothstep(70.0, 30.0, far)); wd += vec3(0.42, 0.50, 0.58) * paintMood.y * (0.25 + 0.75 * t) * 0.55;
              }
              wd = mix(wd, wd * vec3(1.14, 1.34, 1.00) + vec3(0.010, 0.017, 0.007) * smoothstep(1.6, 0.0, at.y - mistY), alive * (1.0 - fig)); /* what is about to be eaten is the greenest of all */ w = mix(wd, wl, day); if (paintSky.z > 0.0 && far > 40.0) { vec4 q = fxBow(dir); w += q.rgb * q.a * paintSky.z * 0.10 * smoothstep(40.0, 80.0, far); }
            }
            w += (tooth - 0.5) * mix(0.016, mix(0.030, 0.060, smoothstep(0.25, 0.8, lum)), day);               // the grain of the paper
            vec2 m = min(vUv, 1.0 - vUv) / px / dot1; float edge = min(m.x, m.y) + (fxNoise(g * 0.03) - 0.5) * 26.0 + (fxNoise(g * 0.11) - 0.5) * 9.0; // the wash ends a little before the sheet does
            c = mix(c, w, much); c = mix(c * (1.0 - 0.16 * smoothstep(20.0, 9.0, edge) * paintMood.w), paper + (tooth - 0.5) * 0.05, smoothstep(9.0, 3.0, edge) * paintMood.w);
          }
          if (won > 0.0) { // colour that has been won back here: the first piece of the morning, wet and green and gold
            float n1 = fxNoise(at.xz * 0.45 + 2.0) * 0.6 + fxNoise(at.xz * 1.9 + 7.0) * 0.4, st = 1.0 - smoothstep(0.1, 0.2, abs(fxFig - 0.5)); vec3 g_ = mix(vec3(0.17, 0.34, 0.19), vec3(0.55, 0.68, 0.30), smoothstep(0.20, 0.70, n1)); g_ = mix(g_, vec3(0.90, 0.82, 0.50), 0.55 * smoothstep(0.60, 0.84, n1)); g_ *= (0.74 + 0.36 * smoothstep(0.0, 0.10, lum)) * mix(1.0, 0.60, st); g_ += (tooth - 0.5) * 0.05 + 0.10 * lampSum; c = mix(c, g_, won * 0.90); }
          // ----- Black ink has eaten the colour: what is left is scratched into it -----
          float ink = max(max(out_ * hole * bare.w, max(gath, ash)), sky ? 0.0 : fxInk);
          if (ink > 0.001) {
            float line = max(fxEdge(uv, 1.0 * dot1), 0.6 * fxEdge(uv + (vec2(fxNoise(g * 0.02), fxNoise(g * 0.02 + 9.0)) - 0.5) * px * dot1 * 7.0, 0.9 * dot1)), turn = atan(dir.x, dir.z) * 57.0; // a second scratch beside the first
            float a1 = abs(fract((turn * 1.6 + dir.y * 118.0) * 0.9 + fxNoise(g * 0.03) * 0.6) * 2.0 - 1.0), a2 = abs(fract((turn * 1.9 - dir.y * 95.0) * 0.8 + fxNoise(g * 0.027 + 5.0) * 0.6) * 2.0 - 1.0), lit = smoothstep(0.10, 0.62, lum) * (0.55 + 0.45 * fxNoise(g * 0.05)), hatch = smoothstep(1.0 - 0.52 * lit, 1.06 - 0.42 * lit, a1) + 0.7 * smoothstep(1.0 - 0.36 * max(lit - 0.45, 0.0), 1.05, a2);
            float bone = clamp(line * (0.75 + 0.4 * tooth) + hatch * 0.42 * step(0.02, lit) * smoothstep(60.0, 20.0, far), 0.0, 1.0) * step(0.01, fx.x); /* inside the heart (paper 0.001) everything around the hero is ink with a light of its own: it neither eats them nor scratches white dots along their outline */ vec3 p = vec3(0.020, 0.021, 0.028) + 0.020 * wide + (tooth - 0.5) * 0.014 + c * 0.055; p = mix(p, vec3(0.74, 0.72, 0.66), bone * mix(0.62, 0.30, smoothstep(20.0, 60.0, far)));
            if (fxLive > 0.5) { p = fxLive > 1.5 ? texture2D(tScene, uv).rgb + (tooth - 0.5) * 0.010 : vec3(0.004); float lo_ = fxLive > 1.5 ? 1.0 - smoothstep(0.3, 6.5, at.y - stainY + (fxNoise(at.xz * 0.5 + vec2(time * 0.12, 0.0)) - 0.5) * 3.0) : 0.0; p = mix(p, vec3(0.30, 0.335, 0.335), max(lo_ * 0.38 * smoothstep(5.0, 13.0, far), stainH * (1.0 - exp(-max(far - 6.5, 0.0) * 0.075)) * step(1.5, fxLive)) * stain.w); } // it stands in the mist that it presses down
            { float wetk = smoothstep(0.80, 0.95, nrm.y) * out_ * hole * (1.0 - smoothstep(6.0, 16.0, bare.z - d)) * smoothstep(34.0, 8.0, far) * (1.0 - guard), sk = smoothstep(0.60, 0.74, fxNoise(at.xz * vec2(1.3, 1.9) + 0.35 * fxNoise(at.xz * 4.0) + time * 0.03)); p += vec3(0.20, 0.25, 0.29) * wetk * sk * (0.4 + 0.6 * pow(1.0 - clamp(-dir.y, 0.0, 1.0), 2.0)); } // near its edge the ink is still wet: the sky lies in it
            float lip = (1.0 - smoothstep(0.0, 0.5, abs(ink - 0.5))) * (1.0 - step(0.5, fxLive)); p += vec3(0.16, 0.20, 0.26) * lip * 0.8; if (painted > 0.0) p += c / max(max(c.r, max(c.g, c.b)), 0.02) * 0.3 * (1.0 - smoothstep(0.0, 4.5, d - painted)); // its wet lip shines; before the colour arrives, it glows through
            if (ash > 0.0) { // the ground of the grove: drained and wet, roots of ink in it that all run to the giant, and between them black water in which the pale mist and the giant stand upside down
              vec2 gq = at.xz - stainG.xy; float gr = length(gq); vec2 gd = gq / max(gr, 0.01); float n_ = fxNoise(at.xz * 0.35 + 5.0) * 0.6 + fxNoise(at.xz * 1.7) * 0.4, bend_ = (fxNoise(at.xz * 0.30 + 8.0) - 0.5) * 0.62 + (fxNoise(at.xz * 1.1 + 3.0) - 0.5) * 0.20 + (fxNoise(at.xz * 3.1 + 5.0) - 0.5) * 0.07;
              vec2 gt = vec2(gd.x - gd.y * bend_, gd.y + gd.x * bend_); float r1_ = 1.0 - abs(fxNoise(gt * 4.6 + 20.0 + gr * 0.03) * 2.0 - 1.0), r2_ = 1.0 - abs(fxNoise(gt * 10.0 + 50.0 + gr * 0.09) * 2.0 - 1.0), thin_ = smoothstep(26.0, 5.0, gr), hi_ = max(smoothstep(0.80 - 0.10 * thin_, 0.98, r1_), 0.8 * smoothstep(0.86 - 0.08 * thin_, 0.99, r2_));
              hi_ *= 1.0 - smoothstep(0.10, 0.34, fwidth(r1_ + r2_)); float up2 = dFdx(hi_) - dFdy(hi_), root_ = smoothstep(0.06, 0.32, hi_), film_ = smoothstep(0.40, 0.62, fxNoise(at.xz * 0.23 + 11.0) * 0.72 + fxNoise(at.xz * 1.05 + 2.0) * 0.28) * (1.0 - root_), ringK = 0.0; vec2 tip_ = (vec2(fxNoise(at.xz * 1.7 + time * 0.30), fxNoise(at.xz * 1.7 + 31.0 - time * 0.26)) - 0.5) * 0.10;
              for (int i = 0; i < 4; i++) if (stainR[i].w > 0.0) { vec2 o_ = at.xz - stainR[i].xy; float l_ = length(o_), e_ = l_ - stainR[i].z + (fxNoise(at.xz * 1.4) - 0.5) * 0.35, w_ = (exp(-e_ * e_ * 9.0) + 0.5 * exp(-(e_ + 0.95) * (e_ + 0.95) * 12.0)) * stainR[i].w; ringK += w_; tip_ += o_ / max(l_, 0.05) * w_ * 0.5; }
              vec3 rf = normalize(vec3(dir.x + tip_.x, max(-dir.y, 0.02), dir.z + tip_.y)), to2 = normalize(vec3(stainG.x, stainY + 9.0, stainG.y) - at); float glo_ = pow(max(dot(rf, to2), 0.0), 2.2), flat_ = pow(1.0 - clamp(-dir.y, 0.0, 1.0), 1.6), t_ = max(dot(stainG.xy - at.xz, rf.xz) / max(dot(rf.xz, rf.xz), 1e-3), 0.0); vec3 hp = at + rf * t_; float bl_ = smoothstep(6.4, 3.6, length(hp.xz - stainG.xy) + (fxNoise(vec2(hp.y * 0.8, hp.x)) - 0.5) * 3.0) * smoothstep(17.0, 13.0, hp.y - stainY) * stainG.z;
              vec3 mir_ = mix(vec3(0.115, 0.135, 0.145), vec3(0.50, 0.55, 0.55), clamp(glo_, 0.0, 1.0)) * (1.0 - 0.93 * bl_) * (0.45 + 0.75 * flat_), dry_ = vec3(0.300, 0.318, 0.312) * (0.38 + 0.80 * n_) + (tooth - 0.5) * 0.045 + 0.14 * bone;
              vec3 g_ = mix(dry_, mir_, film_ * 0.88); g_ = mix(g_, vec3(0.020, 0.023, 0.028), root_ * 0.94) + vec3(0.42, 0.49, 0.56) * clamp(up2 * 1.6, 0.0, 0.5) * step(0.02, hi_) * smoothstep(30.0, 10.0, far); g_ += vec3(0.40, 0.47, 0.54) * min(ringK, 1.0) * (0.35 + 0.65 * flat_);
              p = mix(p, g_, ash * 0.92); p *= 1.0 + 1.6 * lampSum; }
            if (gath > 0.02) { p = mix(p, vec3(0.002), smoothstep(0.35, 0.85, gath)); p += vec3(0.52, 0.62, 0.74) * (1.0 - smoothstep(0.0, 0.30, abs(gath - 0.5))); } // black about to fall: a hole in the picture with a wet pale lip
            c = mix(c, p, ink);
          }
          { float pg = max(pig.r, max(pig.g, pig.b)); if (pg > 0.03) { float rip = fxNoise(at.xz * 2.2 + time * 0.35) * 0.6 + fxNoise(at.xz * 5.0 - time * 0.5) * 0.4; vec3 hue_ = pig / pg; float thick = fxNoise(at.xz * 0.9 + rip * 1.6 + 4.0), low_ = clamp(-dir.y, 0.0, 1.0); c = mix(c, hue_ * (0.26 + 0.46 * thick + 0.24 * smoothstep(0.42, 0.78, rip) * thick) + vec3(0.62, 0.70, 0.74) * (0.10 + 0.55 * pow(1.0 - low_, 3.0)) * smoothstep(0.60, 0.70, rip) * 0.8, smoothstep(0.20, 0.42, pg)); c += hue_ * 0.30 * (1.0 - smoothstep(0.0, 0.16, abs(pg - 0.34))); } } // wet paint
          if (fx.x > 0.0 && !sky) { // mist as high as a knee, everywhere, that never lies still
            float low = at.y - mistY, m = exp(-max(low, 0.0) * 1.25) * (1.0 - exp(-max(far - 2.2, 0.0) * 0.085)) * (0.34 + 1.05 * fxNoise(at.xz * 0.11 + vec2(time * 0.05, time * 0.02)) * fxNoise(at.xz * 0.37 - time * 0.04)); vec3 air = mix(mix(vec3(0.225, 0.290, 0.290), vec3(0.150, 0.160, 0.185), out_) + vec3(0.25) * paintMood.y, mix(vec3(0.29, 0.36, 0.41), vec3(0.58, 0.47, 0.33), golden) * mix(1.0, 0.3, nz), day * hole + day * (1.0 - step(0.001, bare.w)) * (1.0 - hole));
            if (stain.w > 0.0) { for (int i = 0; i < 4; i++) if (stainR[i].w > 0.0) { float l_ = length(at.xz - stainR[i].xy) - stainR[i].z; m *= 1.0 - 0.85 * min(stainR[i].w * 1.6, 1.0) * smoothstep(0.8, -0.4, l_) * smoothstep(-6.0, -1.0, l_); m += 0.30 * stainR[i].w * exp(-l_ * l_ * 0.9) * exp(-max(low, 0.0) * 0.9); } m *= 1.0 + 0.8 * stain.w; } c = mix(c, air, clamp(m, 0.0, 0.66) * mix(1.0, 0.80, day)); // where a foot comes down it is pushed away
          }
          if (paleK > 0.0) { // light and mist behind something tall
            float s_ = dot(pale.xz - eye.xz, dir.xz) / max(dot(dir.xz, dir.xz), 1e-4), beyond = sky ? 1.0 : smoothstep(s_ + 8.0, s_ + 19.0, far); if (s_ > 0.0 && beyond > 0.0) {
              vec3 near_ = eye + dir * s_; float side = length(near_.xz - pale.xz) / pale.w, high = (near_.y - pale.y) / (pale.w * 1.25), turn = atan((near_.x - pale.x) * dir.z - (near_.z - pale.z) * dir.x, pale.y + pale.w * 1.5 - near_.y) /* counted from straight below: where it jumps, straight above, the light has ended */, ray_ = 0.62 + 0.75 * fxNoise(vec2(turn * 13.0, time * 0.06)) * fxNoise(vec2(turn * 5.0 + 7.0, -time * 0.04));
              float roll = fxCloud(vec2((near_.x - pale.x) * dir.z - (near_.z - pale.z) * dir.x + time * 0.5, near_.y * 1.5 - time * 0.2) * 0.085), body = smoothstep(1.35, 0.05, length(vec2(side, max(high, 0.0)))); float a = body * smoothstep(0.12, 0.62, roll + body * 0.55); vec3 light_ = mix(mix(vec3(0.13, 0.17, 0.18), vec3(0.66, 0.73, 0.70), body * body), mix(vec3(0.30, 0.31, 0.32), vec3(1.0, 0.80, 0.48), body * body) * mix(1.0, 0.3, nz), paintMood.x) * ray_ * (1.0 + 1.6 * paintMood.y);
              c = mix(c, light_, clamp(a, 0.0, 0.96) * beyond * paleK * (1.0 - 0.6 * guard * (1.0 - step(0.5, float(sky)))));
            }
          }
          if (stain.w > 0.0 && sky && fxLive > 0.5 && fxLive < 1.5) c = vec3(0.004); // its torn edge, also in front of the sky
          if (stain.w > 0.0 && fxLive < 0.5) { // while the giant stands: pale mist behind everything, brightest behind it, so that it is always the darkest thing in the picture
            vec3 to_ = normalize(vec3(stain.x, stainY + 10.0, stain.y) - eye); float glow_ = pow(max(dot(dir, to_), 0.0), 3.2), nm = fxNoise(vec2(fxTurn(dir) * 0.0873 + time * 0.02, dir.y * 7.0 - time * 0.015)) * 0.6 + fxNoise(vec2(fxTurn(dir) * 0.227 - time * 0.03, dir.y * 17.0)) * 0.4;
            float ms = sky ? 0.92 * smoothstep(1.0, 0.10, dir.y + 0.25 * (nm - 0.5)) : (1.0 - exp(-max(far - 15.0, 0.0) * 0.060)) * (0.72 + 0.5 * nm); ms *= (1.0 - 0.9 * step(0.5, fxFig) * step(fxFig, 3.0) * (sky ? 0.0 : 1.0)) * stain.w; vec3 mist = mix(vec3(0.135, 0.158, 0.168), vec3(0.50, 0.55, 0.54), clamp(glow_ * (0.62 + 0.7 * nm), 0.0, 1.0)) * (sky ? 1.0 : mix(0.55, 1.0, smoothstep(16.0, 70.0, far))) + (tooth - 0.5) * 0.02 + vec3(0.42, 0.50, 0.58) * paintMood.y * 0.5; c = mix(c, mist, clamp(ms, 0.0, 0.94)); }
          if (painted > 0.0 && bare.w > 0.0) { float e = 1.0 - smoothstep(0.0, 2.6, abs(d - painted - 0.2)); c += (c * vec3(1.3, 1.0, 0.6) + vec3(0.13, 0.095, 0.04)) * e * (1.0 - hole) * bare.w; } // the wet edge: more colour than it will keep
          // ----- An engraving -----
          if (fx.z > 0.0) {
            float up = sky ? mix(160.0, 420.0, clamp(dir.y * 1.2, 0.0, 1.0)) : at.y, k = fx.z * (1.0 - smoothstep(inkTop - 1.5, inkTop + 1.5, up + (fxNoise(vec2(dir.x, dir.z) * 9.0) - 0.5) * (sky ? 30.0 : 2.0)));
            float fall = 0.0, wideFall = 0.0, shadeF = 0.0; // how much of a flame still arrives here; what stands in its way
            if (!sky && scratch > 0.0) {
              for (int i = 0; i < 6; i++) if (lamps[i].z > 0.0) { float q = fxLamp(lamps[i], at) / lamps[i].z; fall = max(fall, (1.0 - smoothstep(0.62, 1.15, q)) / (1.0 + 6.0 * q * q)); wideFall = max(wideFall, 1.0 - smoothstep(0.5, 2.1, q)); }
              vec3 tint = vec3(1.08, 0.98, 0.86);
              if (flame.w > 0.0) { float q = length(at - flame.xyz) / flame.w; if (q < 2.3) { shadeF = fxShade(at, flame.xyz) * smoothstep(0.04, 0.12, q) * (1.0 - smoothstep(1.7, 2.3, q)); if (q < 1.15) tint = flameC; } }
              float lit = 0.10 + 0.30 * fall + 1.7 * fall * (1.0 - 0.9 * shadeF); vec3 w = c * tint * lit; w = mix(w, 1.0 - exp(-1.5 * w), 0.7); c = mix(c, w, fx.z * scratch); // a candle shows the true colours of things
            }
            if (!sky) for (int i = 0; i < 6; i++) if (lamps[i].z > 0.0) k *= smoothstep(lamps[i].z * mix(1.0, 0.72, scratch) - 0.25, lamps[i].z * mix(1.0, 1.12, scratch) + 0.25, fxLamp(lamps[i], at) + mix((fxNoise(at.xz * 2.2) - 0.5) * 0.25, (fxNoise(at.xz * 0.85 + at.y * 0.7) - 0.5) * 2.0 + (fxNoise(at.xz * 3.3 + at.y * 2.6 + time * 1.7) - 0.5) * 0.9 + (tooth - 0.5) * 0.5, scratch));
            if (k > 0.001) {
              float t = pow(clamp(lum * 1.75, 0.0, 1.0), 0.74), turn = fxTurn(dir), tilt = asin(clamp(dir.y, -1.0, 1.0)) * 57.2958, soft = far * 0.09, bend = sky ? 0.0 : (fxNoise(at.xz * 0.35) - 0.5) * 1.4 / (1.0 + soft * soft * soft) + at.y * 0.25 / (1.0 + soft * 0.1); // the bend dies out with the distance: seen flat it would outrun the lines and make rings
              float pa = tilt * lines.x + bend + sin(turn * 0.16) * 0.7, pb = (tilt + turn) * 0.66 * lines.x + bend * 0.6;
              float w1 = 1.0 - fxCut(pa, (1.0 - smoothstep(0.03, 0.80, t)) * 1.06 - 0.03, 1.0), w2 = 1.0 - fxCut(pb, (1.0 - smoothstep(0.02, 0.42, t)) - 0.05, 1.0), page = sky ? mix(smoothstep(0.30, 0.62, t), clamp(lum * 1.25 - 0.035, 0.0, 1.0), scratch) : w1 * w2; // two sets of lines: the darker, the thicker
              float ed = fxEdge(uv, 1.1 * dot1);
              if (scratch > 0.0 && !sky) { // black first: a white line needs light, and far away there is hardly any left
                float haze = smoothstep(26.0, 150.0, far), l1 = pow(clamp(lum * 1.75, 0.0, 1.2), 1.5) * mix(1.0, 0.38, haze) * (1.0 - 0.97 * smoothstep(lid.x, lid.y, at.y)) * (1.0 - 0.62 * wideFall) * mix(1.0, 0.12 + 1.15 * smoothstep(0.34, 0.66, fxNoise(at.xz * 0.043 + 2.7) * 0.7 + fxNoise(at.xz * 0.13) * 0.3), smoothstep(4.0, 16.0, far)) * dim - 0.018, l2 = (l1 < 0.24 ? l1 : 0.24 + (l1 - 0.24) * 0.26) + 0.5 * smoothstep(1.0, 1.25, lum);
                float tone = l2 * 1.35 - 0.05 + 0.6 * smoothstep(0.48, 0.64, l2), cut = clamp(fxCut(pa, tone, 0.96), 0.0, 1.0) * smoothstep(0.0, 0.22, tone) *  mix(0.55, 1.0, min(1.0, dim * 1.4));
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
    u.fx.value.set(f.paper, f.pool, f.ink, f.wet); u.bare.value.set(f.bare.x, f.bare.z, f.bare.r, f.bare.k); u.painted.value = f.bare.painted || 0; u.pale.value.set(f.pale.x, f.pale.y, f.pale.z, f.pale.r); u.paleK.value = f.pale.k; u.paintSky.value.set(nightAmount(), f.bow.a, f.bow.k, f.rich); u.paintMood.value.set(f.day, f.bolt, f.creep, f.sheet); u.sunAt.value.copy(R.skyUniforms.sunDir.value); u.inkTop.value = f.inkTop; { const q = f.stain; if (q) { u.tMask.value = q.mask; u.tPig.value = q.pig; u.stain.value.set(q.x, q.z, q.size, q.k); u.stainY.value = q.y; u.stainH.value = q.haze || 0; u.stainG.value.set(q.gx || 0, q.gz || 0, q.up || 0, 0); for (let i = 0; i < 4; i++) { const r = q.rings && q.rings[i]; if (r) u.stainR.value[i].set(r.x, r.z, r.r, r.k); else u.stainR.value[i].w = 0; } } else u.stain.value.w = 0; } u.mistY.value = damp(u.mistY.value, hillAt(G.player.x / PX, G.player.y / PX), 3, R.dt || 0.016); u.scratch.value = f.scratch; u.dim.value = f.dim; u.lid.value.set(f.lid[0], f.lid[1]); u.flame.value.set(f.flame.x, f.flame.y, f.flame.z, f.flame.r); if (f.flame.c) u.flameC.value.copy(f.flame.c);
    u.eye.value.set(e[12], e[13], e[14]); u.eyeX.value.set(e[0], e[1], e[2]).multiplyScalar(th * c.aspect); u.eyeY.value.set(e[4], e[5], e[6]).multiplyScalar(th); u.eyeZ.value.set(-e[8], -e[9], -e[10]); u.nearFar.value.set(c.near, c.far); { const y = Math.atan2(-e[8], -e[10]), o = u.yaw0.value % (TAU * 8); u.yaw0.value = o + Math.atan2(Math.sin(y - o), Math.cos(y - o)); } u.dot1.value = Math.max(1, POST.h / 900); { const S = 6 * u.dot1.value; u.lines.value.set(POST.h / (60 * S), Math.log2(c.fov / 60) + 0.15, 0.7 * 2 / S); }
    const L = f.lights; if (L.length > 6) { const d = q => (q.first ? -1e6 : 0) + Math.hypot(q[0] - e[12], q[1] - e[14]) - q[2]; L.sort((a, b) => d(a) - d(b)); }
    for (let i = 0; i < 6; i++) { const q = L[i], C = u.lampC.value[i]; u.lamps.value[i].set(q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : -1, q ? q[4] ?? hillAt(q[0], q[1]) + 1 : 0); if (q && q[3]) { paintC.set(q[3]); paintC.multiplyScalar(q[5]); C.set(paintC.r, paintC.g, paintC.b, q[4] ?? hillAt(q[0], q[1]) + 1.2); } else C.set(0, 0, 0, 0); }
  }
  { const mark = on && f.paper > 0 ? 1 : 0; FOGU.wash[0] = mark * f.flat; FOGU.wash[1] = 5; FOGU.wash[2] = f.damp; FOGU.wash[3] = mark; GRASS.uniforms.uFew.value = mark * Math.max(f.few, f.flat); if (GRASS.material) GRASS.material.alphaToCoverage = !mark; } // for the next picture
  lookClean(); return on;
}
