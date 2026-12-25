// oldthings.js : what stands in the street for fifty years. Four surfaces worked out from the place in the world, so that no two benches rust alike. No pictures.
//   12 paint  chipped paint over rusty iron     13 oldwood  wood gone grey in the rain     14 cloth  faded, stained, torn     15 rust  bare iron
// In js/earthlook.js: put OLD_THINGS into the head of the wall's shader, and after the line of the smooth kinds:
//   if (kd > 11.5) { oldThing(kd, vWp, N0, vColor.rgb, wetW, diffuseColor.rgb, gN, gRough); }
// Colours come as in EM / 255 and are squared here, as the smooth kinds do.
const OLD_THINGS = `
  float oth(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float otn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 x = fract((i.x + vec4(0, 1, 0, 1)) * 0.1031), y = fract((i.y + vec4(0, 0, 1, 1)) * 0.1030), e = x * (y + 33.33) + y * (x + 33.33); vec2 z = fract((i.z + vec2(0, 1)) * 0.0973), g = z * (z + 33.33); vec4 d = e + g.x, k = fract((x + d + (y + d)) * (z.x + d)); d = e + g.y; vec4 l = fract((x + d + (y + d)) * (z.y + d)); vec2 m = mix(mix(k.xz, k.yw, f.x), mix(l.xz, l.yw, f.x), f.z); return mix(m.x, m.y, f.y); }
  void oldThing(float kd, vec3 p, vec3 N, vec3 col, float wet, inout vec3 c, inout vec3 n, inout float ro) {
    float up = max(N.y, 0.0), side = 1.0 - abs(N.y), a = otn(p * 7.3), b = otn(p * 27.0), f = otn(p * 83.0), run = smoothstep(0.50, 0.85, otn(vec3(p.x * 27.0, p.y * 1.1, p.z * 27.0))) * side;
    vec3 rust = mix(vec3(0.050, 0.019, 0.009), vec3(0.125, 0.048, 0.017), b) * (0.55 + 0.9 * f); c = col * col; vec3 grey = vec3(dot(c, vec3(0.333))); float hh = 0.0;
    if (kd < 12.5) { float q = a * 0.48 + b * 0.36 + f * 0.16, chip = smoothstep(0.605, 0.625, q), rim = smoothstep(0.570, 0.600, q) * (1.0 - chip), weep = smoothstep(0.58, 0.85, otn(vec3(p.x * 19.0 + 3.0, p.y * 0.8, p.z * 19.0))) * side;
      c = mix(c, grey * 1.15, 0.18 + 0.30 * up) * (0.70 + 0.6 * a) * (1.0 - 0.50 * run) * (1.0 + 0.55 * rim); c = mix(c, rust, max(chip, 0.42 * weep)); ro = mix(0.40, 0.92, max(chip, 0.6 * weep)); hh = (1.0 - chip) * 0.0016; }
    else if (kd < 13.5) { float g = otn(p * vec3(11.0, 96.0, 11.0)) * 0.6 + f * 0.4; c = mix(c, vec3(0.074, 0.071, 0.066), 0.45 + 0.35 * a) * (0.35 + 1.05 * g) * (1.0 - 0.45 * run); c = mix(c, vec3(0.020, 0.026, 0.014), smoothstep(0.55, 0.80, otn(p * 5.1 + 7.0)) * 0.55); ro = 0.86; hh = 0.0012 * g; }
    else if (kd < 14.5) { float hole = otn(p * 3.9 + 9.0) * 0.62 + b * 0.24 + f * 0.14; if (hole > 0.70) discard; c = mix(c, grey * 1.05, 0.42) * (0.45 + 0.75 * a) * (1.0 - 0.55 * run); c = mix(c, vec3(0.016, 0.018, 0.013), 0.55 * smoothstep(0.35, 0.85, otn(p * vec3(2.3, 1.1, 2.3) + 4.0) * 0.8 + 0.2 * b)); c *= 1.0 - 0.6 * smoothstep(0.655, 0.70, hole); ro = 0.95; }
    else { c = mix(c * (0.6 + 0.5 * a), rust, 0.20 + 0.70 * smoothstep(0.34, 0.66, a * 0.55 + b * 0.45)) * (1.0 - 0.40 * run); ro = 0.80; hh = 0.0010 * b; }
    c *= 1.0 - 0.32 * wet; ro = mix(ro, ro * 0.48, wet * (0.35 + 0.65 * up));
    if (hh > 0.0) { vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); n = normalize(abs(det) * N - g); } else n = N;
  }`;
