// carlook.js : what fifty years and one night of rain do to a car. For the Earth cars (paint, glass), worked out from the point on the car itself: no pictures, no extra draw call.
//   carLook(shader, { near: true, sky: { value: THREE.Color } })     call it at the END of onBeforeCompile of the paint; the paint must read aK into the varying vec4 vKn (painted | lamp | rough | metal).
//   near: false leaves out drops and the wavy metal (cars far from you, level Fast).   sky: what one sees through the far window; without it the colour of the fog.
// Glass knows its car by its own blue: 1 small car, 2 cab, 3 van, 4 the trolleybus' cab, 5 and 6 the small electric and the family car of today, 0 plain dark glass. Behind it stand seats, dashboard and steering wheel, and the light of the windows opposite.
// The lamps of the street as the town's own materials read them (js/earthlook.js): on paint their light, its gleam on the wet and a pale rim from the sky; in the glass their picture.
const CAR_LAMPS = { p: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -999, 0, 1)) }, c: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, out: { value: new THREE.Color(0.10, 0.125, 0.15) } };
const CAR_LOOK = {
  vert: 'varying vec3 vCo, vCe, vCn; varying float vCi;\n',
  vmain: `#include <begin_vertex>
    { mat4 cw = modelMatrix;
    #ifdef USE_INSTANCING
      cw = modelMatrix * instanceMatrix;
    #endif
      vec3 ce = cameraPosition - cw[3].xyz; vCo = position; vCn = normal; vCe = vec3(dot(cw[0].xyz, ce), dot(cw[1].xyz, ce), dot(cw[2].xyz, ce)) / dot(cw[0].xyz, cw[0].xyz); vCi = 0.37;
    #ifdef USE_INSTANCING_COLOR
      vCi = fract(dot(instanceColor, vec3(13.7, 41.3, 77.9)));
    #endif
    }`,
  frag: `varying vec3 vCo, vCe, vCn; varying float vCi; uniform vec3 uCarSky; uniform float uCarSkyOn; uniform vec4 uCarLp[4]; uniform vec3 uCarLc[4], uCarOut;
    void lklamps(vec3 n, vec3 r, float sharp, out vec3 on, out vec3 back) { on = back = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 v = (viewMatrix * vec4(uCarLp[i].xyz, 1.0)).xyz + vViewPosition; float d = dot(v, v), k = 1.0 - d / (uCarLp[i].w * uCarLp[i].w); if (k <= 0.0) continue;
      v *= inversesqrt(d); vec3 c = uCarLc[i] * k * k / (1.0 + 0.09 * d); float a = max(dot(v, r), 0.0); on += c * max(dot(v, n), 0.0); back += c * (pow(a, sharp) + 0.10 * pow(a, sharp * 0.12)); } }
    vec3 lkstreet(vec3 r, vec3 s) { float y = dot(r, viewMatrix[1].xyz); return s * (y > 0.0 ? mix(0.30, 1.0, smoothstep(0.04, 0.50, y)) : mix(0.30, 0.60, smoothstep(0.0, -0.5, y))); }   /* what stands round about, in three words: sky, dark houses, wet road */
    float lkh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float lkn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(lkh(i), lkh(i + vec3(1, 0, 0)), f.x), mix(lkh(i + vec3(0, 1, 0)), lkh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(lkh(i + vec3(0, 0, 1)), lkh(i + vec3(1, 0, 1)), f.x), mix(lkh(i + vec3(0, 1, 1)), lkh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float lkbox(vec3 o, vec3 i, vec3 c, vec3 h) { vec3 a = (c - h - o) * i, b = (c + h - o) * i, n = min(a, b), x = max(a, b); float t = max(max(n.x, n.y), n.z), u = min(min(x.x, x.y), x.z); return t < u && u > 0.0 ? max(t, 0.0) : 99.0; }
    float lkball(vec3 o, vec3 d, vec3 c, vec3 r) { vec3 p = (o - c) / r, q = d / r; float a = dot(q, q), b = dot(p, q), k = b * b - a * (dot(p, p) - 1.0); return k > 0.0 && b < 0.0 ? (-b - sqrt(k)) / a : 99.0; }
    uniform float uDrv; uniform vec3 uCoat, uSkin, uHair;   // who drives: 0 nobody, 1 somebody in a dark coat, 2 you
    float lkarm(vec3 o, vec3 d, vec3 a, vec3 b, float r) { vec3 e = b - a, f = o - a; float ee = dot(e, e), ed = dot(e, d), ef = dot(e, f), df = dot(d, f), A = ee - ed * ed, B = ee * df - ef * ed, C = ee * dot(f, f) - ef * ef - r * r * ee, h = B * B - A * C; if (h < 0.0) return 99.0; float t = (-B - sqrt(h)) / A, y = ef + t * ed; if (y > 0.0 && y < ee) return t > 0.0 ? t : 99.0; vec3 q = y <= 0.0 ? f : o - b; float g = dot(d, q), k = g * g - dot(q, q) + r * r; return k > 0.0 && g < 0.0 ? -g - sqrt(k) : 99.0; }
    // Whoever sits there: seat (across, height of the sill, depth) and the middle of the wheel. Both hands on the rim, at ten to two.
    float lkman(vec3 o, vec3 d, vec3 s, vec3 w, inout vec3 c, inout vec3 nn, float t) {
      vec3 head = s + vec3(0.0, 0.215, 0.13), chest = s + vec3(0.0, -0.10, 0.10); float near = lkball(o, d, s + vec3(0.0, 0.0, 0.22), vec3(0.42, 0.48, 0.52)); if (near > 90.0 && dot(o - s, o - s) > 0.3) return t; float u;
      u = lkball(o, d, chest, vec3(0.205, 0.27, 0.125)); if (u < t) { t = u; vec3 p = o + d * u - chest; nn = normalize(p / vec3(0.042, 0.073, 0.0156)); c = mix(uCoat, uSkin * 0.7, step(0.215, p.y) * step(abs(p.x), 0.045)); c *= 0.75 + 0.5 * lkn(p * vec3(34.0, 15.0, 30.0)); }
      u = lkball(o, d, head, vec3(0.076, 0.112, 0.096)); if (u < t) { t = u; vec3 p = o + d * u - head; nn = normalize(p); float hair = max(step(0.052 - 0.35 * max(p.z, 0.0) * step(p.y, 0.09) + 0.03 * step(0.05, p.z), p.y), step(p.z, -0.012) * step(-0.055, p.y)); c = mix(uSkin, uHair, hair); c *= 1.0 - 0.6 * (1.0 - hair) * smoothstep(0.012, 0.004, abs(p.y - 0.012)) * smoothstep(0.012, 0.022, abs(p.x)) * smoothstep(0.052, 0.040, abs(p.x)) * step(0.05, p.z); }
      u = lkball(o, d, head + vec3(0.0, -0.13, -0.02), vec3(0.052, 0.07, 0.052)); if (u < t) { t = u; nn = normalize(o + d * u - head); c = uSkin * 0.6; }
      for (int k = 0; k < 2; k++) { float e = k == 0 ? 1.0 : -1.0; vec3 a = s + vec3(e * 0.185, 0.045, 0.10), h = w + vec3(e * 0.152, 0.079, 0.037), m = mix(a, h, 0.47) + vec3(e * 0.075, -0.125, -0.02), wr = mix(h, m, 0.24); 
        u = min(lkarm(o, d, a, m, 0.056), lkarm(o, d, m, wr, 0.043)); if (u < t) { t = u; vec3 p = o + d * u; nn = normalize(p - mix(a, h, clamp((p.z - a.z) / (h.z - a.z), 0.0, 1.0)) + vec3(0.0, 0.05, 0.0)); c = uCoat * (0.8 + 0.4 * lkn(p * 40.0)); }
        u = min(lkarm(o, d, wr, h, 0.030), lkball(o, d, h, vec3(0.040, 0.046, 0.042))); if (u < t) { t = u; vec3 p = o + d * u; nn = normalize(p - h); c = uSkin * (0.75 + 0.25 * step(0.4, fract((p.y - p.x * e * 0.5) * 48.0))); } }
      return t;
    }
    vec3 lkroom(vec3 o, vec3 d, float id, vec3 sky) {   // what stands behind the glass
      bool now = id > 4.5 && id < 6.5, shut = id > 2.5 && !now;
      vec4 A = now ? (id < 5.5 ? vec4(0.985, 1.405, 0.68, -0.35) : vec4(1.09, 1.56, 0.75, -0.41)) : id < 1.5 ? vec4(0.905, 1.31, 0.665, -0.475) : id < 2.5 ? vec4(0.955, 1.36, 0.80, -0.47) : id < 3.5 ? vec4(1.31, 1.90, 0.87, 9.0) : vec4(1.38, 2.60, 1.12, 9.0);         // sill, roof, half width, pillar
      vec4 B = now ? (id < 5.5 ? vec4(-1.60, 0.84, -0.16, -1.02) : vec4(-1.86, 0.88, -0.14, -1.10)) : id < 1.5 ? vec4(-1.52, 0.62, -0.26, -1.10) : id < 2.5 ? vec4(-1.62, 0.66, -0.22, -1.12) : id < 3.5 ? vec4(0.18, 1.62, 0.50, -9.0) : vec4(4.0, 5.36, 4.42, -9.0);       // back, front, front seats, bench
      if (shut && o.z < 0.0) return vec3(0.004);
      vec3 i = 1.0 / (d + step(abs(d), vec3(1e-4)) * 1e-4); float t = 99.0, u; vec3 c = vec3(0.0); float sx = A.z * 0.50, top = A.x + 0.13;
      for (int k = 0; k < 2; k++) { float s = k == 0 ? 1.0 : -1.0;
        u = min(lkball(o, d, vec3(s * sx, top - 0.16, B.z), vec3(0.235, 0.24, 0.085)), lkbox(o, i, vec3(s * sx, top - 0.45, B.z + 0.03), vec3(0.22, 0.32, 0.06))); if (u < t) { t = u; vec3 p = o + d * u; c = vec3(0.030, 0.024, 0.020) * (0.35 + 0.9 * smoothstep(top - 0.30, top + 0.06, p.y)) * (0.90 + 0.10 * smoothstep(0.1, 0.3, abs(fract(p.x * 14.0) - 0.5))); }
        u = lkball(o, d, vec3(s * sx, top + 0.115, B.z - 0.01), vec3(0.12, 0.07, 0.05)); if (u < t) { t = u; c = vec3(0.029, 0.023, 0.019); } }
      u = min(lkbox(o, i, vec3(0.0, A.x - 0.26, B.w - 0.02), vec3(A.z - 0.05, 0.30, 0.08)), lkball(o, d, vec3(0.0, A.x + 0.00, B.w), vec3(A.z - 0.06, 0.09, 0.08))); if (u < t) { t = u; c = vec3(0.026, 0.021, 0.017) * (0.5 + 0.8 * smoothstep(A.x - 0.2, A.x + 0.09, (o + d * u).y)); }
      u = min(lkbox(o, i, vec3(0.0, A.x - 0.10, B.y - 0.12), vec3(A.z, 0.10, 0.20)), lkball(o, d, vec3(sx, A.x + 0.01, B.y - 0.22), vec3(0.17, 0.065, 0.10))); if (u < t) { t = u; vec3 p = o + d * u; c = vec3(0.020, 0.021, 0.023) * (0.6 + 0.8 * smoothstep(A.x - 0.06, A.x + 0.02, p.y)); }
      { vec3 n = normalize(vec3(0.0, 0.42, -0.9)), q = vec3(sx, A.x + 0.035, B.y - 0.42); u = dot(q - o, n) / dot(d, n); vec3 p = o + d * u - q; float r = length(p); if (u > 0.0 && u < t && (abs(r - 0.175) < 0.013 || (abs(p.y) < 0.012 && r < 0.175))) { t = u; c = vec3(0.018); } }
      if (uDrv > 0.5 && dot(vViewPosition, vViewPosition) < 1600.0) { vec3 nn = vec3(0.0, 1.0, 0.0), cc = vec3(0.0); u = lkman(o, d, vec3(sx, A.x + 0.06, B.z + 0.02), vec3(sx, A.x + 0.035, B.y - 0.42), cc, nn, t);
        if (u < t) { t = u; float lamp = max(dot(nn, normalize(vec3(-0.25, -0.35, 0.9))), 0.0), top = 0.35 + 0.65 * max(nn.y, 0.0); return cc * (sky * (0.9 + 1.6 * top) + (now ? vec3(0.105, 0.112, 0.120) : vec3(0.052, 0.042, 0.030)) * lamp * (0.4 + 0.6 * uDrv)); } }   // the dashboard lights them a little from below
      if (now && uDrv > 0.5) { u = min(lkbox(o, i, vec3(0.0, A.x + 0.055, B.y - 0.30), vec3(0.135, 0.070, 0.008)), lkbox(o, i, vec3(sx, A.x + 0.055, B.y - 0.27), vec3(0.11, 0.035, 0.008))); if (u < t) { vec3 p = o + d * u; return d.z < 0.0 ? vec3(0.008) : p.x < sx - 0.13 ? mix(vec3(0.030, 0.050, 0.062), vec3(0.30, 0.33, 0.30), step(0.80, lkn(vec3(p.xy * 60.0, 3.0))) + step(abs(p.x + 0.4 * (p.y - A.x - 0.05)), 0.006)) : vec3(0.05) + vec3(0.30, 0.32, 0.30) * step(0.55, lkn(vec3(p.xy * 90.0, 9.0))); } }   // the two screens of a car of today, lit while somebody drives
      { float m = lkball(o, d, vec3(0.0, A.y - 0.07, B.y - 0.36), vec3(0.11, 0.032, 0.02)); if (m < t) { t = m; c = vec3(0.03); } }
      if (t < 90.0) return c * (0.50 + 5.0 * dot(sky, vec3(0.333)));
      vec3 lo = vec3(-A.z, -0.2, B.x), hi = vec3(A.z, A.y, B.y), e = max((lo - o) * i, (hi - o) * i); float x = min(min(e.x, e.y), e.z); vec3 p = o + d * x; float open = 0.0;
      if (x == e.x) open = smoothstep(A.x, A.x + 0.015, p.y) * smoothstep(A.y - 0.02, A.y - 0.05, p.y) * smoothstep(0.045, 0.06, abs(p.z - A.w)) * smoothstep(B.x + 0.24, B.x + 0.30, p.z - (p.y - A.x) * 0.45) * smoothstep(B.y - 0.02, B.y - 0.06, p.z + (p.y - A.x) * 1.0);
      else if (x == e.z) open = smoothstep(A.x + 0.02, A.x + 0.04, p.y) * smoothstep(A.y - 0.03, A.y - 0.06, p.y) * smoothstep(A.z - 0.10, A.z - 0.14, abs(p.x)) * (shut && d.z < 0.0 ? 0.0 : 1.0);
      return mix(vec3(0.007, 0.0075, 0.008), sky * mix(0.30, 0.75, smoothstep(-0.10, 0.12, d.y)), open);
    }
    vec3 lkdrops(vec3 p, vec3 n) {   // drops that sit on the skin: slope (two directions) and how much of a drop there is
      vec3 a = abs(n); vec2 q = a.y > max(a.x, a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; q *= 46.0; float w = fwidth(q.x) + fwidth(q.y); if (w > 0.62) return vec3(0.0);
      if (a.y < 0.6) q.y *= 0.72; vec3 o = vec3(0.0); for (int k = 0; k < 2; k++) { vec2 g = k == 0 ? q * 0.55 + 3.7 : q * 1.35, i = floor(g); float b = float(k) * 9.0, h = lkh(vec3(i, 7.0 + b)), r = 0.10 + 0.34 * h * h * h; if (h < (k == 0 ? 0.66 : 0.50)) continue; vec2 c = vec2(lkh(vec3(i, 1.0 + b)), lkh(vec3(i, 2.0 + b))) * (1.0 - 2.0 * r) + r, f = fract(g) - c; float l = length(f) / r; if (l < 1.0) { o = vec3(f / r * smoothstep(1.0, 0.7, l), 1.0); break; } }
      return o * (1.0 - smoothstep(0.22, 0.62, w)); }\n`,
  look: `
    { vec3 p = vCo, on = normalize(vCn), ed = normalize(p - vCe); float paint = step(0.5, vKn.x) + step(vKn.x + vKn.y + vKn.w, 0.01) * step(abs(vKn.z - 0.32), 0.005), glass = step(vKn.x + vKn.y + vKn.w, 0.01) * step(vKn.z, 0.1);
      if (paint > 0.5) {
        float up = max(on.y, 0.0), side = 1.0 - abs(on.y), n1 = lkn(p * 3.1 + vCi * 40.0), n2 = lkn(p * 19.0), n3 = lkn(p * 71.0);
        float mud = 1.0 - smoothstep(0.20, 0.36 + 0.34 * n1, p.y + 0.10 * (n2 - 0.5)); mud = max(mud, smoothstep(0.62, 0.80, n2 * 0.6 + n3 * 0.4) * (1.0 - smoothstep(0.35, 0.85, p.y)) * 0.8);
        float run = smoothstep(0.52, 0.86, lkn(vec3(p.x * 24.0, p.y * 1.3 + vCi * 9.0, p.z * 24.0))) * side * smoothstep(0.15, 0.6, n1 + 0.2);
        float rust = smoothstep(0.66, 0.80, lkn(p * 7.5 + vCi * 17.0) * 0.62 + n2 * 0.38) * (1.0 - smoothstep(0.34, 0.60, p.y)) + smoothstep(0.80, 0.88, lkn(p * 11.0 + 5.0) * 0.7 + n3 * 0.3) * 0.8;
        float fresh = step(vKn.z, 0.24); mud *= 1.0 - 0.55 * fresh; run *= 1.0 - 0.45 * fresh; rust *= 1.0 - fresh;   /* a car of today: a wet week, not fifty years */
        float old = (0.55 + 0.45 * n1) * (1.0 - 0.6 * fresh); diffuseColor.rgb *= mix(1.0, 0.72 + 0.4 * n1, 0.7 - 0.55 * fresh) * (1.0 - 0.42 * run) * (1.0 - 0.10 * n3);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.030, 0.012) * (0.6 + 0.8 * n3), clamp(rust, 0.0, 0.85)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.033, 0.026) * (0.7 + 0.6 * n2), clamp(mud * 0.88, 0.0, 0.9));
        roughnessFactor = clamp(roughnessFactor + 0.20 * old * up + 0.10 * run + 0.45 * mud + 0.5 * rust + 0.07 * (1.0 - fresh) * (n2 - 0.5), 0.05, 1.0);
        #ifdef CAR_NEAR
          float hh = 0.0045 * lkn(p * vec3(4.2, 5.0, 3.4) + 3.0) + 0.0016 * lkn(p * 9.0); vec3 dq = vec3((p.x - (vCi > 0.5 ? 0.36 : -0.34)) / 0.17, (p.y - 0.70) / 0.085, p.z < -1.6 ? 0.0 : 9.0); dq.y += 0.35 * dq.x; float dd = dot(dq, dq); hh *= 1.0 - 0.85 * fresh; hh -= (1.0 - fresh * step(vCi, 0.8)) * (0.020 * exp(-dd * 1.6) - 0.006 * exp(-pow(abs(dd - 1.5), 2.0) * 2.0) * step(dd, 5.0));
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); normal = normalize(abs(det) * normal - gr);
          vec3 dr = lkdrops(p, on); normal = normalize(normal + 0.30 * (dr.x * normalize(sx) + dr.y * normalize(sy)) * dr.z); roughnessFactor = mix(roughnessFactor, 0.06, dr.z * 0.8);
        #endif
        vec3 lv = normalize(vViewPosition), rr = reflect(-lv, normal), l1, l2; float rim = pow(1.0 - max(dot(lv, normal), 0.0), 3.0), glad = 1.0 + 0.7 * fresh, clean = 1.0 - 0.85 * max(mud, clamp(rust, 0.0, 1.0)), edge = smoothstep(3.0, 14.0, length(fwidth(on)) / max(length(fwidth(p)), 1e-4)) * smoothstep(40.0, 12.0, length(vViewPosition)); lklamps(normal, rr, 70.0 + 110.0 * fresh, l1, l2); diffuseColor.rgb *= mix(1.0, 0.58 + 0.62 * max(dot(lv, normal), 0.0), fresh);   /* metal in the paint: darker where one looks along it */
        totalEmissiveRadiance += diffuseColor.rgb * l1 * 0.45 + (l2 * (0.05 * glad * glad + 0.5 * rim) + l1 * edge * 0.15 + lkstreet(rr, uCarOut) * (0.22 * glad + 0.9 * rim + (1.0 - 0.62 * fresh) * edge)) * clean;
      } else if (glass > 0.5) {
        float id = floor(vColor.b * 255.0 + 0.5); vec3 sky = uCarSky;
        #ifdef USE_FOG
          sky = mix(fogColor, uCarSky, uCarSkyOn);
        #endif
        if (id > 0.5) { vec3 room = lkroom(p, ed, id, sky); float film = 0.35 + 0.65 * lkn(p * 5.0); if (on.z > 0.35) { vec4 wp = id < 1.5 ? vec4(0.30, 0.90, 0.52, 0.46) : id < 2.5 ? vec4(0.30, 0.95, 0.62, 0.54) : id < 4.5 || id > 6.5 ? vec4(0.30, 1.30, 0.62, 0.54) : id < 5.5 ? vec4(0.36, 0.985, 0.63, 0.50) : vec4(0.40, 1.09, 0.70, 0.54); vec2 w1 = (p.xy - wp.xy) * vec2(1.0, 1.35), w2 = w1 + vec2(wp.z, 0.0); float L = wp.w; film *= min(smoothstep(L - 0.02, L + 0.03, length(w1)), smoothstep(L - 0.02, L + 0.03, length(w2))); }
          float run = smoothstep(0.62, 0.9, lkn(vec3(p.x * 30.0, p.y * 1.5, p.z * 30.0))); float fr = pow(1.0 - clamp(dot(on, -ed), 0.0, 1.0), 3.0); totalEmissiveRadiance += room * (1.0 - 0.75 * fr) * (1.0 - 0.30 * film); diffuseColor.rgb = vec3(0.004) + vec3(0.030, 0.029, 0.026) * film * (0.45 + 0.55 * run); roughnessFactor = 0.05 + 0.16 * film; }
        { vec3 lv = normalize(vViewPosition), rr = reflect(-lv, normal), l1, l2; lklamps(normal, rr, 260.0, l1, l2); float gf = 0.06 + 0.94 * pow(1.0 - max(dot(lv, normal), 0.0), 4.0); totalEmissiveRadiance += l2 * (0.10 + 0.6 * gf) + lkstreet(rr, uCarOut) * (0.34 + 0.8 * gf); }
        #ifdef CAR_NEAR
          vec3 dr = lkdrops(p, on), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); normal = normalize(normal + 0.45 * (dr.x * normalize(sx) + dr.y * normalize(sy)) * dr.z); roughnessFactor = mix(roughnessFactor, 0.05, dr.z);
        #endif
      } else if (vKn.y < 0.5) {   // leather, wood, iron, rubber: worn and stained
        float n1 = lkn(p * 6.3 + 1.7), n2 = lkn(p * 27.0), sc = smoothstep(0.70, 0.86, lkn(vec3(p.x + p.z, p.y, p.x - p.z) * vec3(13.0, 57.0, 38.0)) * 0.7 + n2 * 0.3) * step(0.035, dot(diffuseColor.rgb, vec3(1.0)));
        diffuseColor.rgb *= 0.50 + 0.62 * n1 * (0.6 + 0.8 * n2); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + 0.012, sc * 0.7); roughnessFactor = clamp(roughnessFactor + 0.30 * (n1 - 0.35) + 0.2 * sc, 0.06, 1.0);
      }
    }
    #include <lights_physical_fragment>` };
// Who sits at the wheel. A material keeps its own; the colours of yours follow your figure (js/wheelview.js).
const carDriver = (k, coat, skin, hair) => ({ uDrv: { value: k }, uCoat: { value: new THREE.Color(coat) }, uSkin: { value: new THREE.Color(skin) }, uHair: { value: new THREE.Color(hair) } }), CAR_NOBODY = carDriver(0, '#000000', '#000000', '#000000');
function carLook(s, o = {}) {
  s.uniforms.uCarLp = CAR_LAMPS.p; s.uniforms.uCarLc = CAR_LAMPS.c; s.uniforms.uCarOut = CAR_LAMPS.out; s.uniforms.uCarSky = o.sky || { value: new THREE.Color(0.10, 0.125, 0.15) }; s.uniforms.uCarSkyOn = { value: o.sky ? 1 : 0 }; const W = o.who || CAR_NOBODY; s.uniforms.uDrv = W.uDrv; s.uniforms.uCoat = W.uCoat; s.uniforms.uSkin = W.uSkin; s.uniforms.uHair = W.uHair;
  s.vertexShader = CAR_LOOK.vert + s.vertexShader.replace('#include <begin_vertex>', CAR_LOOK.vmain);
  s.fragmentShader = (o.near === false ? '' : '#define CAR_NEAR\n') + s.fragmentShader.replace('#include <common>', '#include <common>\n' + CAR_LOOK.frag).replace('#include <lights_physical_fragment>', CAR_LOOK.look);
  return s;
}
