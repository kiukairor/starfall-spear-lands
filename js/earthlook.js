// EARTH, the picture: wet stone, lamps, the mirror of the town in the street, rain, the cracked sky.
// Everything here is presentation only. Lamps are not lights of three.js: the nearest few stand in two small lists (uLp, uLc) that every material of the town reads.
const EL = { N: 10, t: 0, lamps: [], on: [], extra: {}, u: null }; // extra: lamps that move or belong to somebody (earthLight)
const earthEase = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const earthLite = () => GFX.quality === 'light' || GFX.quality === 'low';
// Anybody's lamp (headlights, a lantern in a hand): earthLight('car', x, y, z, reach in metres, [r, g, b]); null takes it away.
function earthLight(id, x, y, z, reach = 22, col = [9, 5.4, 2.4]) { if (x === null) delete EL.extra[id]; else EL.extra[id] = { x, y, z, r: reach, c: col, k: 1 }; }

// ---------- Stone: eight photographs in one stack. Red and green: slope of the relief, blue: brightness, alpha: height ----------
const STONE = { setts: 0, asphalt: 1, slabs: 2, planks: 3, plaster: 4, brick: 5, blocks: 6, slate: 7 };
function earthStone() {
  if (EL.stone) return EL.stone; const S = earthLite() ? 512 : 1024, d = new Uint8Array(S * S * 4 * 8); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 128; }
  const t = EL.stone = new THREE.DataArrayTexture(d, S, S, 8); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = earthLite() ? 2 : Math.min(8, R.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(k => imageFromAsset('earth_' + k).then(img => { if (!img || EL.stone !== t) return; const c = document.createElement('canvas'); c.width = S; c.height = 2 * S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, S, 2 * S); const a = g.getImageData(0, 0, S, 2 * S).data, o = k * S * S * 4, n = S * S * 4; for (let i = 0; i < n; i += 4) { d[o + i] = a[i]; d[o + i + 1] = a[i + 1]; d[o + i + 2] = a[i + 2]; d[o + i + 3] = a[n + i]; } }))).then(() => { if (EL.stone === t) { t.needsUpdate = true; EL.ready = true; } });
  return t;
}

// ---------- Shader pieces ----------
const EARTH_GLSL = `
  uniform highp sampler2DArray uSt; uniform vec4 uLp[EN]; uniform vec3 uLc[EN]; uniform float uT, uWet; uniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirOn;
  float eh2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float en2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eh2(i), eh2(i + vec2(1, 0)), f.x), mix(eh2(i + vec2(0, 1)), eh2(i + vec2(1, 1)), f.x), f.y); }
  vec3 gN; float gRough, gFlood;`;
// The lamps, with the same formula of light as everything else: stone gets its pool, wet stone its long streak.
const EARTH_LAMPS = `
  reflectedLight.directSpecular *= 0.08;
  for (int i = 0; i < EN; i++) { vec3 lv = uLp[i].xyz - vWp; float l2 = dot(lv, lv), lr = uLp[i].w, lk = 1.0 - l2 / (lr * lr); if (lk <= 0.0) continue;
    directLight.direction = normalize((viewMatrix * vec4(lv, 0.0)).xyz); directLight.color = uLc[i] * (lk * lk / (1.0 + 0.09 * l2)) * 3.14159; directLight.visible = true; RE_Direct(directLight, geometry, material, reflectedLight);
    #ifdef PANE
      reflectedLight.directDiffuse += directLight.color * gGlass * 0.010 * (0.5 + en2(vec2(vWp.x + vWp.z, vWp.y) * 1.7));
    #endif
  }`;
function earthMat(name, m, vary, head, color, light = '') { // a standard material of the town: gN (direction of the surface in the world), gRough are set by `color`
  m.customProgramCacheKey = () => 'earth-' + name; m.defines.NO_HILL = ''; m.defines.EN = earthLite() ? 2 : EL.N; if (earthLite()) m.defines.LITE = ''; if (name === 'wall') m.defines.PANE = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, EC.u, EL.u); s.vertexShader = vary[0] + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vary[1]);
    s.fragmentShader = head + EARTH_GLSL + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + EARTH_LAMPS)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + light);
  };
  return m;
}

function earthWallMat() {
  return EL.wall || (EL.wall = earthMat('wall', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }), ['attribute vec4 aK; varying vec4 vK; varying vec2 vB; varying vec3 vWp, vNw;\n', ' vK = aK; vB = uv; vWp = position; vNw = normal;'],
    `uniform highp sampler2D uMood; uniform float uClock; varying vec4 vK; varying vec2 vB; varying vec3 vWp, vNw; float gGlass; vec3 gLight;
      float eh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`, `
      gGlass = 0.0; gLight = vec3(0.0); vec4 kk = floor(vK + 0.5); float kd = kk.x, piece = floor(kk.w / 16.0); vec3 N0 = normalize(vNw), Tw = abs(N0.y) > 0.995 ? vec3(1, 0, 0) : normalize(cross(vec3(0, 1, 0), N0)), Bw = cross(N0, Tw);
      bool roof = kd > 1.5 && kd < 2.5, flatR = roof && N0.y > 0.99; float shop = kd > 0.5 && kd < 1.5 ? 1.0 : 0.0;
      float smoothK = step(8.5, kd) * step(kd, 9.5), archK = step(6.5, kd) * step(kd, 7.5), clockK = step(7.5, kd) * step(kd, 8.5); float lay = roof ? (flatR ? 1.0 : 7.0) : kk.y + kk.z + kk.w < 0.5 || archK > 0.5 && kk.y < 0.5 ? 6.0 : piece == 1.0 || piece == 2.0 ? 5.0 : piece == 5.0 ? 3.0 : 4.0, m = lay == 5.0 ? 1.5 : lay == 7.0 ? 2.4 : lay == 6.0 ? 2.6 : 2.8; if (shop > 0.5 && piece != 5.0) { lay = 6.0; m = 2.6; }
      if (kd > 9.5) { lay = 6.0; m = kd > 10.5 ? 5.5 : 2.6; if (abs(N0.y) > 0.8) { Tw = vec3(1, 0, 0); Bw = vec3(0, 0, 1); } else if (abs(N0.x) > abs(N0.z)) { Tw = vec3(0, 0, 1); Bw = vec3(0, 1, 0); } else { Tw = vec3(1, 0, 0); Bw = vec3(0, 1, 0); } }
      vec2 q = vec2(dot(vWp, Tw), dot(vWp, Bw)) / m; vec4 st = texture(uSt, vec3(q, lay)); if (lay == 4.0) { st = mix(st, texture(uSt, vec3(q.yx * 0.37 + kk.y * 0.13, 4.0)), 0.5); st.z = mix(0.5, st.z, 0.55); } vec2 sl = (st.xy * 2.0 - 1.0) * (lay == 4.0 ? 0.6 : 1.0); gN = normalize(N0 + Tw * sl.x + Bw * sl.y);
      float soil = en2(q * vec2(2.2, 0.35) + kk.y), wetW = uWet * (roof ? 1.0 : 0.25 + 0.5 * smoothstep(0.35, 0.8, soil)); float foot = kd < 1.5 || kd > 3.5 ? smoothstep(-0.2, 0.55, vB.y) : 1.0; diffuseColor.rgb *= 0.50 * (0.35 + 1.3 * st.z) * (0.55 + 0.7 * soil) * (0.55 + 0.45 * foot) * (1.0 - 0.42 * wetW); gRough = mix(0.85, roof ? 0.40 : 0.45, wetW); if (roof) diffuseColor.rgb *= 0.6; gFlood = 0.0; if (smoothK > 0.5) { diffuseColor.rgb = vColor.rgb * 0.55 * (0.7 + 0.5 * soil); gN = normalize(N0 + (Tw * sl.x + Bw * sl.y) * 0.08); gRough = 0.26; }
      if (archK > 0.5) { vec2 c = floor(vB), f = fract(vB); vec2 a = fwidth(vB) + 0.003; float far = smoothstep(0.3, 0.75, max(a.x, a.y)), w = 0.27, sp = 0.62, top = 0.88, t = clamp((f.y - sp) / (top - sp), 0.0, 1.0), hw = w * sqrt(max(0.0, 1.0 - t * t)); gGlass = smoothstep(-a.x, a.x, hw - abs(f.x - 0.5)) * smoothstep(0.13 - a.y, 0.13 + a.y, f.y) * step(f.y, top); float rim = (1.0 - gGlass) * smoothstep(-0.07 - a.x, -0.07 + a.x, hw * step(f.y, top) - abs(f.x - 0.5)) * step(0.10, f.y); diffuseColor.rgb *= 1.0 + 0.6 * rim * (1.0 - far);
        float lead = max(smoothstep(0.02 + a.x, 0.02 - a.x, abs(f.x - 0.5)), smoothstep(0.03 + a.y, 0.03 - a.y, abs(fract(f.y * 7.0) - 0.5) / 7.0 * 3.0)) * (1.0 - far); gGlass = mix(gGlass * (1.0 - 0.9 * lead), 0.38, far); gLight = vec3(1.0, 0.56, 0.24) * gGlass * (kk.z > 254.5 ? 0.035 : 0.30) * (0.4 + 0.9 * eh(vec3(c, floor(f.y * 7.0)))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.014, 0.017, 0.022), gGlass); gRough = mix(gRough, 0.12, gGlass); }
      if (clockK > 0.5) { vec2 p = vB * 2.0 - 1.0; float r = length(p), an = atan(p.x, p.y), aa = fwidth(r) + 0.004; float ring = smoothstep(0.03 + aa, 0.03 - aa, abs(r - 0.93)), hr = smoothstep(0.045 + aa, 0.045 - aa, abs(fract(an / 6.28318 * 12.0 + 0.5) - 0.5) * 0.5236 * r) * step(0.70, r) * step(r, 0.86);
        vec2 mh = vec2(sin(uClock * 6.28318 / 60.0), cos(uClock * 6.28318 / 60.0)), hh = vec2(sin((uClock / 60.0) * 0.5235988), cos((uClock / 60.0) * 0.5235988)); float m1 = smoothstep(0.035 + aa, 0.035 - aa, abs(p.x * mh.y - p.y * mh.x)) * step(-0.12, dot(p, mh)) * step(dot(p, mh), 0.80), h1 = smoothstep(0.055 + aa, 0.055 - aa, abs(p.x * hh.y - p.y * hh.x)) * step(-0.10, dot(p, hh)) * step(dot(p, hh), 0.52); float ink = max(max(ring, hr), max(m1, h1)); if (r > 0.97) { diffuseColor.rgb *= 0.8; } else { diffuseColor.rgb = vec3(0.6, 0.58, 0.52) * (1.0 - 0.95 * ink); gLight = vec3(1.0, 0.80, 0.52) * 0.95 * (1.0 - ink) * (1.0 - 0.35 * r); gRough = 0.2; gN = N0; } }
      if (kd > 9.5 && kd < 10.5) { float dp = -vB.y * 3.0, wv = en2(vec2(dot(vWp, Tw) * 0.5, 3.0)) * 0.7; vec3 lc = dp < 0.28 ? vec3(0.13, 0.13, 0.135) : dp < 0.9 + wv ? vec3(0.17, 0.125, 0.075) : dp < 3.4 + 2.0 * wv ? vec3(0.10, 0.065, 0.045) : vec3(0.070, 0.066, 0.064); diffuseColor.rgb = lc * (0.35 + 1.3 * st.z) * (0.6 + 0.6 * soil) * (0.25 + 0.75 * exp(-dp * 0.22)); vec2 pc = vec2(fract(dot(vWp, Tw) / 5.3) - 0.5, dp - 1.9 - floor(eh(vec3(floor(dot(vWp, Tw) / 5.3), 1.0, 2.0)) * 3.0) * 0.8); float pr = length(pc * vec2(5.3, 1.0)), hole2 = step(0.25, eh(vec3(floor(dot(vWp, Tw) / 5.3), 5.0, 2.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.12, 0.11), hole2 * smoothstep(0.30, 0.28, pr)); diffuseColor.rgb *= 1.0 - 0.95 * hole2 * smoothstep(0.22, 0.20, pr); gLight = vec3(0.020, 0.025, 0.040) * smoothstep(5.0, 25.0, dp) * (0.4 + 1.2 * st.z) * (0.5 + 0.5 * soil); gRough = 0.4; }
      if (kd < 1.5 || kd > 3.5 && kd < 5.5) { vec2 c = floor(vB), f = vB - c; float w = mix(0.40, 0.82, shop), hi = mix(0.86, 0.78, shop), lo2 = mix(0.24, 0.09, shop); vec2 a = fwidth(vB) + 0.003; float far = smoothstep(0.3, 0.75, max(a.x, a.y)), h1 = eh(vec3(c, kk.y + 3.0)), h2 = eh(vec3(c.yx, kk.y + kk.z)), share = texelFetch(uMood, ivec2(int(kk.z), 0), 0).r, r = eh(vec3(c, kk.y + kk.z * 3.0)), on = mix(step(r, share), share, far), low = step(0.0, vB.y); vec3 vd = normalize(vWp - cameraPosition);
        #ifdef LITE
          float gx = w * 0.5 - abs(f.x - 0.5); gGlass = smoothstep(-a.x, a.x, gx) * smoothstep(lo2 - a.y, lo2 + a.y, f.y) * smoothstep(hi + a.y, hi - a.y, f.y) * low; float cl = step(h1, 0.22) * (1.0 - on); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.085, 0.08), gGlass * cl * (1.0 - far)); gGlass = mix(gGlass * (1.0 - cl), 0.2, far);
          vec2 g = vec2((f.x - 0.5) / w + 0.5, (f.y - lo2) / (hi - lo2)); vec3 warm = mix(vec3(1.0, 0.44, 0.13), vec3(1.0, 0.62, 0.28), fract(r * 57.0)); gLight = warm * on * gGlass * (0.30 + 0.55 * fract(r * 91.0)) * (0.5 + 0.8 * g.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.016, 0.022), gGlass); gLight += fogColor * gGlass * (1.0 - on) * (0.35 + 0.8 * g.y); gRough = mix(gRough, 0.12, gGlass);
        #else
          // the wall itself: courses at every floor, a rain pipe at the edge of the house, timber in the old quarters
          float timber = step(3.5, mod(kk.w, 8.0)) * (1.0 - shop), nr = 1.0 - far; diffuseColor.rgb *= 1.0 + 0.35 * nr * smoothstep(0.030 + a.y, 0.030 - a.y, abs(f.y - 0.03)) * (1.0 - timber); gN = normalize(gN + vec3(0, 1, 0) * nr * 0.5 * smoothstep(0.02, 0.0, abs(f.y - 0.055)) * (1.0 - timber));
          if (timber > 0.5) { float post = smoothstep(0.050 + a.x, 0.050 - a.x, min(f.x, 1.0 - f.x)), rail = max(smoothstep(0.050 + a.y, 0.050 - a.y, min(f.y, 1.0 - f.y)), smoothstep(0.030 + a.y, 0.030 - a.y, abs(f.y - lo2 + 0.05))); float dg = f.x < 0.29 ? f.x / 0.29 : (1.0 - f.x) / 0.29, br = step(min(f.x, 1.0 - f.x), 0.29) * step(0.35, h1) * smoothstep(0.075 + a.y, 0.075 - a.y, abs(f.y - mix(0.05, 0.95, h2 > 0.5 ? dg : 1.0 - dg))); float beam = max(max(post, rail), br) * mix(1.0, 0.45, far); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.22, 1.16, 1.04), vec3(0.030, 0.020, 0.015) * (0.6 + 0.9 * st.z), beam); gRough = mix(gRough, 0.5, beam); }
          float pipe = smoothstep(0.022 + a.x, 0.022 - a.x, abs(vB.x - 0.045)) * nr * (1.0 - shop); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.065, 0.065), pipe); gN = normalize(mix(gN, normalize(N0 + Tw * clamp((vB.x - 0.045) / 0.022, -1.0, 1.0)), pipe)); gRough = mix(gRough, 0.3, pipe);
          if (shop > 0.5) { float pil = smoothstep(0.41 - a.x, 0.41 + a.x, abs(f.x - 0.5)); vec4 bk = texture(uSt, vec3(q * 1.7, 5.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.060, 0.042) * (0.4 + 1.3 * bk.z), pil * low * step(f.y, 0.8) * step(h2, 0.62)); float band = smoothstep(0.80 - a.y, 0.80 + a.y, f.y) * smoothstep(0.985 + a.y, 0.985 - a.y, f.y) * low * step(0.30, fract(kk.y * 0.137)); vec2 tl = vec2(f.x * 12.0, (f.y - 0.80) * 13.0), tf = fract(tl) - 0.5; float fl = smoothstep(0.02, -0.02, length(tf) - 0.30 - 0.10 * cos(atan(tf.y, tf.x) * 6.0)), jo = smoothstep(0.44, 0.48, max(abs(tf.x), abs(tf.y))); vec3 en = fract(kk.y * 0.37) < 0.5 ? vec3(0.03, 0.07, 0.17) : fract(kk.y * 0.37) < 0.75 ? vec3(0.13, 0.025, 0.02) : vec3(0.02, 0.09, 0.07); vec3 po = mix(vec3(0.52, 0.52, 0.49), en, fl * nr); po = mix(po, vec3(0.2), jo * nr); if (abs(f.y - 0.80) < 0.012 || abs(f.y - 0.98) < 0.012) po = en; diffuseColor.rgb = mix(diffuseColor.rgb, po * 0.55, band); gRough = mix(gRough, 0.16, band); gN = normalize(mix(gN, N0, band)); }
          // the opening: glass lies a hand deep in the wall, what the eye meets first is the side of the opening
          float dz = max(-dot(vd, N0), 0.06); vec2 sh = vec2(dot(vd, Tw) / 3.0, vd.y / 3.0) / dz * mix(0.20, 0.10, timber) * nr, f2 = f + sh; float open = smoothstep(-a.x, a.x, w * 0.5 - abs(f.x - 0.5)) * smoothstep(lo2 - a.y, lo2 + a.y, f.y) * smoothstep(hi + a.y, hi - a.y, f.y) * low, gl = smoothstep(-a.x, a.x, w * 0.5 - 0.012 - abs(f2.x - 0.5)) * smoothstep(lo2 - a.y, lo2 + a.y, f2.y) * smoothstep(hi - 0.012 + a.y, hi - 0.012 - a.y, f2.y);
          float fr = (1.0 - open) * smoothstep(0.040 + a.x, 0.040 - a.x, abs(f.x - 0.5) - w * 0.5) * smoothstep(lo2 - 0.05 - a.y, lo2 - 0.05 + a.y, f.y) * smoothstep(hi + 0.045 + a.y, hi + 0.045 - a.y, f.y) * low * (1.0 - timber); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.135, 0.13, 0.12) * (0.5 + 0.9 * st.z), fr * nr);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.095, 0.085) * (0.55 + 0.45 * f.y), open * (1.0 - gl)); vec2 g = vec2((f2.x - 0.5) / w + 0.5, (f2.y - lo2) / (hi - lo2));
          float barw = shop > 0.5 ? 0.012 : 0.022, bars = max(max(smoothstep(barw + a.x, barw - a.x, abs(f2.x - 0.5)), smoothstep(0.016 + a.y, 0.016 - a.y, abs(g.y - 0.70) * (hi - lo2))), 1.0 - smoothstep(0.03, 0.05, min(min(g.x, 1.0 - g.x) * w, min(g.y, 1.0 - g.y) * (hi - lo2)) + 0.012)) * open * gl * nr; gGlass = open * gl * (1.0 - bars); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.155, 0.14), bars);
          // shutters: open wings beside the window, one wing shut, both shut, and before shops a roll of iron
          bool wing = piece < 0.5 || piece == 3.0 || piece == 4.0; float shut = 0.0; vec3 sc = mix(mix(vec3(0.036, 0.052, 0.051), vec3(0.070, 0.040, 0.033), step(0.5, eh(vec3(kk.y, kk.z, 3.0)))), vec3(0.075, 0.078, 0.075), step(0.8, eh(vec3(kk.z, kk.y, 5.0)))); float inY = step(lo2, f.y) * step(f.y, hi) * low;
          if (shop > 0.5) { if (h1 < 0.42 && on < 0.5) { shut = open; float rl = fract(f.y * 26.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.088, 0.088) * (0.6 + 0.5 * rl), shut); gN = normalize(mix(gN, N0 + vec3(0, 1, 0) * (rl - 0.5) * 0.9 * nr, shut)); } }
          else if (wing) { float side = f.x < 0.5 ? h1 : h2, closed = step(side, on > 0.5 ? 0.10 : 0.30), dx = abs(f.x - 0.5); shut = inY * (closed > 0.5 ? step(dx, w * 0.5) : step(w * 0.5 + 0.02, dx) * step(dx, w + 0.0)) * step(0.22, eh(vec3(kk.y, 7.0, kk.z))); float sl = fract(f.y * 26.0), st2 = smoothstep(0.018 + a.x, 0.018 - a.x, min(abs(dx - (closed > 0.5 ? 0.012 : w * 0.5 + 0.03)), abs(dx - (closed > 0.5 ? w * 0.5 - 0.012 : w - 0.012)))); vec3 sk = sc * mix(0.55 + 0.9 * sl, 1.25, max(st2, far)); diffuseColor.rgb = mix(diffuseColor.rgb, sk, shut * mix(1.0, 0.7, far)); gN = normalize(mix(gN, N0 + vec3(0, 1, 0) * (sl - 0.5) * nr * (1.0 - st2), shut)); gRough = mix(gRough, 0.42, shut); }
          gGlass *= 1.0 - shut; gGlass = mix(gGlass, 0.17, far);
          // behind the glass: a room one step deep, seen past its curtains
          vec2 deep = vec2(sh.x / w, sh.y / (hi - lo2)) * 3.2, gb = g + deep, gm = g + deep * 0.45; float cu = 0.10 + 0.24 * fract(r * 31.0), side = min(g.x, 1.0 - g.x), cur = step(0.28, fract(h1 * 7.3)) * smoothstep(cu + 0.02, cu, side - 0.05 * sin(g.y * 3.0)) * (1.0 - shop), fold = 0.72 + 0.28 * sin(g.x * 88.0 + 3.0 * g.y); vec3 warm = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.60, 0.26), fract(r * 57.0)); float str = 0.26 + 0.60 * fract(r * 91.0) * fract(r * 91.0);
          vec2 lp = gb - vec2(0.35 + 0.3 * h2, 0.84); float shade = smoothstep(0.02, -0.02, max(abs(lp.x) - 0.10 - 0.9 * max(-lp.y, 0.0), abs(lp.y + 0.02) - 0.055)), room = 0.40 + 0.75 * exp(-dot(lp, lp) * 4.5) - 0.22 * smoothstep(0.12, 0.10, abs(gb.x - 0.72) + max(0.0, gb.y - 0.62)); // a door or a cupboard on the far wall
          float leaf = step(0.62, h1) * smoothstep(0.02, -0.03, length((gm - vec2(0.24 + 0.4 * h2, 0.20)) * vec2(1.0, 0.75)) - 0.13 - 0.09 * sin(atan(gm.y - 0.2, gm.x - 0.24 - 0.4 * h2) * 7.0 + r * 40.0)); vec2 pm = (gm - vec2(0.62 - 0.35 * h2, 0.0)) * vec2(w * 3.0, (hi - lo2) * 3.0); float man = step(0.93, fract(h2 * 13.7)) * max(smoothstep(0.01, -0.01, length((pm - vec2(0.0, 1.02)) * vec2(1.15, 0.95)) - 0.115), smoothstep(0.02, -0.02, max(abs(pm.x) - 0.23 + 0.10 * smoothstep(0.70, 0.90, pm.y), pm.y - 0.88)));
          float goods = shop * (0.35 + 0.65 * smoothstep(0.05, 0.0, abs(fract(gm.y * 4.0) - 0.08))) * step(0.35, eh(vec3(floor(gm * vec2(14.0, 4.0)), kk.y))) * step(fract(gm.y * 4.0), 0.75) * step(gm.y, 0.8); vec3 inside = warm * (room * str + shade * 1.6 * str); inside *= 1.0 - 0.88 * max(max(leaf, man), 0.6 * goods); inside = mix(inside, warm * vec3(0.95, 0.80, 0.62) * str * (0.32 + 0.42 * g.y) * fold, cur); inside = mix(inside, warm * str * 0.62, far);
          // the glass: sky, a trace of the lit clouds, threads of rain
          float th = eh2(vec2(floor(g.x * w * 70.0), kk.y + c.x)), run = smoothstep(0.35, 0.0, abs(fract(g.x * w * 70.0) - 0.5)) * step(0.80, th) * smoothstep(0.0, 0.5, fract(g.y * 0.7 + uT * (0.05 + 0.12 * th) + th * 7.0)) * uWet * nr; vec3 gn = normalize(N0 + Tw * ((run * 0.5) * (fract(g.x * w * 70.0) - 0.5) + 0.018 * sin(vWp.y * 2.3 + h1 * 9.0)) + vec3(0, 1, 0) * (0.05 * (h2 - 0.5) + 0.016 * sin(dot(vWp, Tw) * 3.1))), rr = reflect(vd, gn); float up = clamp(rr.y, 0.0, 1.0), cloud = en2(rr.xz / (rr.y + 0.35) * 2.1 + 3.0), fz = 0.06 + 0.94 * pow(1.0 - clamp(dot(-vd, gn), 0.0, 1.0), 4.0); vec3 sky = mix(fogColor, vec3(dot(fogColor, vec3(0.333))), 0.55) * (0.8 + 2.6 * cloud * smoothstep(0.02, 0.45, up)) + vec3(0.05, 0.03, 0.014) * smoothstep(0.30, 0.0, up);
          vec3 dark = vec3(0.10, 0.098, 0.090) * fold * cur * 0.10; gLight = gGlass * (mix(dark, inside, on) + sky * min(1.0, fz * 1.5 + 0.10) * (1.0 - 0.6 * on)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.010, 0.012, 0.016), gGlass); gRough = mix(gRough, 0.07, gGlass); gN = normalize(mix(gN, gn, gGlass));
        #endif
      }`, ' if (kk.x > 5.5 && kk.x < 6.5) { gLight = (vColor.g < 0.5 ? vec3(1.0, 0.10, 0.03) * 0.22 : vec3(1.0, 0.56, 0.22)) * 4.5 * (0.35 + 0.65 * step(0.05, abs(vB.x - 0.5)) * step(0.04, abs(vB.y - 0.62))); } totalEmissiveRadiance += gLight * 1.35;'));
}

function earthGroundMat() {
  return earthMat('ground', new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 }), ['varying vec3 vWp, vNw;\n', ' vWp = position; vNw = normal;'], 'uniform sampler2D uFa, uFb; varying vec3 vWp, vNw;\n', `
      vec2 P2 = vWp.xz, fu = (P2 + 0.5) / 961.0; vec4 fa = texture2D(uFa, fu), fb = texture2D(uFb, fu); float dR = (fa.r * 255.0 - 128.0) / 16.0, dH = (fa.g * 255.0 - 64.0) / 16.0, bite = en2(P2 * 2.3) * 0.7 + en2(P2 * 7.0) * 0.3; if (dH < -0.55 * smoothstep(0.35, 0.75, bite)) discard;
      float ed = (en2(P2 * 1.7) - 0.5) * 0.5, isA = step(0.5, fb.r + ed), isS = step(0.5, fb.g), isG = step(0.5, fb.b + ed), isP = step(0.5, fb.a), paveOk = (1.0 - isG) * (1.0 - isP) * (1.0 - isS), pave = step(-1.9, dR) * paveOk, kerb = smoothstep(0.17, 0.13, abs(dR + 1.98)) * paveOk;
      float lay = isP > 0.5 ? 3.0 : isS > 0.5 || pave > 0.5 ? 2.0 : isA > 0.5 || isG > 0.5 ? 1.0 : 0.0, m = lay == 0.0 ? 2.1 : lay == 1.0 ? 3.1 : lay == 2.0 ? 3.0 : 2.2; vec2 q = P2 / m; vec4 st = textureGrad(uSt, vec3(q, lay), dFdx(P2) / m, dFdy(P2) / m);
      float big = en2(P2 * 0.09), mid = en2(P2 * 0.45 + 7.0), gut = smoothstep(1.1, 0.15, abs(dR + 2.35)) * paveOk * (1.0 - pave);
      vec3 g = lay == 0.0 ? mix(vec3(0.17, 0.175, 0.185), vec3(0.20, 0.185, 0.175), big) : lay == 1.0 ? vec3(0.085, 0.088, 0.092) : lay == 2.0 ? vec3(0.135, 0.135, 0.14) : vec3(0.13, 0.095, 0.07); if (isG > 0.5) g = vec3(0.045, 0.062, 0.034); g *= (0.35 + 1.3 * st.z) * (0.75 + 0.5 * mid); g = mix(g, vec3(0.27, 0.27, 0.27) * (0.6 + 0.8 * st.z), kerb); if (dR > 0.02) g *= 0.5; float torn = smoothstep(0.9, 0.0, dH + (bite - 0.5) * 0.9) * step(fa.b, 0.999); g = mix(g, vec3(0.045, 0.040, 0.036) * (0.4 + 1.5 * st.z), torn * 0.8);
      float wetG = uWet * (1.0 - step(531.0, P2.x) * step(P2.x, 619.0) * step(304.0, P2.y) * step(P2.y, 369.0));
      float level = wetG * (0.18 + 0.95 * smoothstep(0.42, 0.80, big * 0.62 + mid * 0.38) + 0.75 * gut) * (1.0 - 0.75 * isG) * (1.0 - 0.45 * pave); gFlood = smoothstep(st.w - 0.10, st.w + 0.10, level) * (1.0 - kerb); float flat1 = smoothstep(30.0, 90.0, distance(vWp, cameraPosition));
      vec2 sl = (st.xy * 2.0 - 1.0) * (1.0 - kerb) * mix(1.0, 0.35, flat1); vec2 rip = vec2(0.0);
      #ifndef LITE
        float near = smoothstep(26.0, 8.0, distance(vWp, cameraPosition)) * wetG; if (near > 0.0 && gFlood > 0.02) for (int k = 0; k < 3; k++) { vec2 c = P2 * 2.6 + vec2(float(k) * 0.37, float(k) * 0.71), id = floor(c); float ph = eh2(id + float(k) * 17.0), tm = uT * 1.25 + ph * 9.0, n = floor(tm), a = tm - n; vec2 o = vec2(eh2(id + n), eh2(id + n + 31.0)) * 0.5 + 0.25, v = fract(c) - o; float d = length(v), w = d - a * 0.42; rip += v / max(d, 0.02) * sin(w * 62.0) * exp(-w * w * 420.0) * (1.0 - a) * smoothstep(0.5, 0.4, d); }
        rip = rip * near * 0.5 + 0.012 * vec2(sin(P2.x * 5.0 + uT * 2.1 + mid * 9.0), cos(P2.y * 4.3 - uT * 1.7 + big * 11.0));
      #endif
      vec3 N0 = normalize(vNw); gN = normalize(N0 + mix(vec3(sl.x, 0.0, -sl.y) * 0.9, vec3(rip.x, 0.0, rip.y), gFlood)); float film = wetG * (1.0 - 0.6 * isG); g *= mix(1.0, 0.52, film); g *= mix(1.0, 0.55, gFlood); diffuseColor.rgb = g; gRough = mix(mix(0.8, 0.34 + 0.12 * (1.0 - st.w), film), 0.06, gFlood); gRough = mix(gRough, max(gRough, 0.3), flat1);`, `
      { vec3 vd = normalize(vWp - cameraPosition); float ca = clamp(-dot(vd, N0), 0.0, 1.0), F = 0.05 + 0.95 * pow(1.0 - ca, mix(4.6, 3.0, gFlood)); F *= mix(0.40 * film * (0.4 + 0.6 * st.w), 1.0, gFlood); vec3 sky;
      #ifdef LITE
        vec3 r = reflect(vd, gN); sky = mix(fogColor * 0.9, fogColor * 0.35, clamp(r.y * 2.0, 0.0, 1.0));
      #else
        vec3 r = reflect(vd, normalize(mix(N0, gN, mix(0.10, 0.5, gFlood)))); vec4 c = uMirM * vec4(r, 0.0); vec2 mu = clamp(c.xy / max(c.w, 0.05) * 0.5 + 0.5, 0.002, 0.998); float bl = mix(3.2, 0.6, gFlood); sky = vec3(0.0); for (int k = 0; k < 5; k++) sky += textureLod(uMir, mu + vec2(0.0, (float(k) - 2.0) * mix(0.030, 0.006, gFlood)), bl).rgb * 0.2; sky = mix(fogColor * 0.5, sky, uMirOn);
      #endif
      totalEmissiveRadiance += sky * F; }`);
}

// ---------- Street lamps: an iron post, a short arm, a shade of white porcelain ----------
const EARTH_SQUARE_LAMPS = [[517, 376], [517, 399], [563, 399], [540, 402], [583, 384], [494, 392], [372, 412], [408, 412], [372, 448], [408, 448], [575, 560], [632, 560], [604, 596], [286, 430], [314, 450]];
function earthLampList() {
  const L = [], rnd = seededRandom(412), add = (x, z, dx, dz, h, first) => { if (landD(x, z) > -0.12 || L.some(l => Math.abs(l.x - x) < 8 && Math.abs(l.z - z) < 8)) return; let b = null, m = 1e9; for (const q of EC.blocks) for (const p of q.pts) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < m) { m = d; b = q; } } L.push({ x, z, y: earthY(x, z), dx, dz, h, b: b ? b.id : -1, s: rnd(), first, k: 0 }); };
  for (const [x, z] of EARTH_SQUARE_LAMPS) add(x, z, 1, 0, 1, x > 490 && x < 590 && z < 410);
  for (const s of EARTH_STREETS) { if (s[1] > 3) continue; const w = s[0]; let side = 1, at = 12; for (let i = 2; i + 3 < s.length; i += 2) { const ax = s[i], az = s[i + 1], l = Math.hypot(s[i + 2] - ax, s[i + 3] - az), dx = (s[i + 2] - ax) / l, dz = (s[i + 3] - az) / l; for (; at < l; at += w > 18 ? 22 : 27) { const o = (w >= 8 ? w / 2 - 1.6 : w / 2 - 0.35) * side; add(ax + dx * at - dz * o, az + dz * at + dx * o, dz * side, -dx * side, w > 18 ? 1.45 : w >= 8 ? 1 : 0.72, false); side = -side; } at -= l; } }
  return L;
}
function earthLampGeo() {
  const C = (r0, r1, h, x, y, z, n, col, glow, rz = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, 1, glow < 0); if (rz) g.rotateZ(rz); g.translate(x, y, z); const c = g.attributes.position.count, a = new Float32Array(c * 3), w = new Float32Array(c); for (let i = 0; i < c; i++) { a.set(col, i * 3); w[i] = Math.abs(glow); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(w, 1)); return g; };
  const I = [0.03, 0.035, 0.04], W = [0.75, 0.75, 0.72]; // iron, porcelain
  return track(THREE.BufferGeometryUtils.mergeBufferGeometries([C(0.16, 0.13, 0.5, 0, 0.25, 0, 8, I, 0), C(0.075, 0.05, 4.6, 0, 2.7, 0, 7, I, 0), C(0.09, 0.09, 0.08, 0, 1.2, 0, 7, I, 0), C(0.03, 0.03, 1.0, 0.45, 5.02, 0, 5, I, 0, Math.PI / 2), C(0.02, 0.02, 0.7, 0.3, 4.75, 0, 4, I, 0, -0.9), C(0.34, 0.09, 0.26, 0.92, 4.86, 0, 12, W, -0.22), C(0.045, 0.045, 0.14, 0.92, 5.03, 0, 6, I, 0), C(0.10, 0.13, 0.2, 0.92, 4.74, 0, 8, W, 1)]));
}
function earthLampBuild(root) {
  EL.lamps = earthLampList(); EL.t = 0; EL.next = 0; const n = EL.cap = earthLite() ? 60 : 140, g = earthLampGeo(); g.setAttribute('aOn', EL.onA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const m = earthMat('lamp', new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0 }), ['attribute float aGlow, aOn; varying float vG; varying vec3 vWp, vNw;\n', ' vG = aGlow * aOn; vWp = (instanceMatrix * vec4(position, 1.0)).xyz; vNw = mat3(instanceMatrix) * normal;'], 'varying float vG; varying vec3 vWp, vNw;\n', ' gN = normalize(vNw); if (!gl_FrontFacing) gN = -gN; gRough = 0.32; gFlood = 0.0;', ' totalEmissiveRadiance += vec3(1.0, 0.62, 0.28) * vG * 9.0;'); m.side = THREE.DoubleSide;
  const o = EL.posts = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; root.add(o);
  // The light in the rain round a lamp: a glow, and under it a cone of drops. One call for all of them.
  const hg = track(new THREE.BufferGeometry()), H = earthLite() ? 40 : 80; hg.setAttribute('position', EL.haloP = new THREE.BufferAttribute(new Float32Array(H * 3), 3)); hg.setAttribute('aC', EL.haloC = new THREE.BufferAttribute(new Float32Array(H * 4), 4)); hg.setDrawRange(0, 0);
  const hm = EL.haloM = new THREE.ShaderMaterial({ uniforms: Object.assign({ uPx: { value: 500 } }, EL.u), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, defines: earthLite() ? { NO_HILL: '', LITE: '' } : { NO_HILL: '' },
    vertexShader: 'attribute vec4 aC; uniform float uPx; varying vec3 vC; varying float vS, vD; void main() { vec4 p = viewMatrix * vec4(position - vec3(0.0, 1.6, 0.0), 1.0); vD = -p.z; p.xyz *= 1.0 - 0.5 / max(vD, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = min(uPx * 8.0 / max(vD, 1.0), 900.0); vC = aC.rgb * (aC.w < 0.0 ? 1.0 : smoothstep(190.0, 60.0, vD)); vS = aC.w; if (aC.w < 0.0) gl_PointSize = clamp(uPx * 12.0 / max(vD, 1.0), 26.0, 500.0); }',
    fragmentShader: `uniform float uT, uWet; varying vec3 vC; varying float vS, vD; float h1(float x) { return fract(sin(x * 91.7) * 4373.1); }
      void main() { vec2 p = (gl_PointCoord - 0.5) * 8.0; p.y = -p.y; vec2 q = p - vec2(0.0, 1.6); float r = length(q), g = 0.055 / (0.05 + r * r) * smoothstep(3.0, 0.6, r);
        #ifndef LITE
          float dn = max(-q.y, 0.0), cone = smoothstep(0.25 + dn * 0.55, dn * 0.12, abs(q.x)) * exp(-dn * 0.55) * step(q.y, 0.0) * step(0.0, vS), cx = floor((q.x + q.y * 0.16) * 26.0), s = h1(cx + vS * 17.0), st = smoothstep(0.55, 1.0, fract(q.y * (0.55 + 0.3 * s) + uT * (4.0 + 2.0 * s) + s * 7.0)); g += cone * uWet * (0.06 + 0.55 * st * s);
        #endif
        g *= smoothstep(4.0, 3.2, max(abs(p.x), abs(p.y))); gl_FragColor = vec4(vC * g, 0.0); }` });
  const h = EL.halo = new THREE.Points(hg, hm); h.frustumCulled = false; h.renderOrder = 7; root.add(h);
}
// Which lamps burn: those of lit streets, the lamp over somebody with a job, a few that never stopped. Some of these flicker, slowly.
function earthLampState() {
  const E = earthProg(), J = EARTH.jobLamps || {}; EL.on.length = 0; for (const l of EL.lamps) { const lit = E.lit[l.b]; l.k = lit ? 1 : l.first ? 0.95 : l.s < 0.10 ? 0.55 : 0; l.f = !lit && !l.first && l.s < 0.045; if (l.k) EL.on.push(l); }
  for (const id in J) { const q = J[id]; EL.on.push({ x: q.x + 0.9, z: q.z, y: earthHigh(q.x, q.z), dx: -1, dz: 0, h: 1, k: 1.25, job: id, s: 0.5 }); } for (const [x, h, z, r, k] of EARTH_FIXED) EL.on.push({ x, z, y: earthY(x, z) + h - 4.62, dx: 0, dz: 0, h: 1, k, r, s: 0.7, fixed: 1 }); EARTH.lampsNew = false;
}
const elM = new THREE.Matrix4(), elS = [];
function earthLampStep(dt) {
  const c = R.camera.position, o = EL.posts, U = EL.u; EL.t += dt; U.uT.value = EL.t % 600; if (EARTH.lampsNew || EL.litSeen !== EC.mood.version) { earthLampState(); EL.litSeen = EC.mood.version; EL.next = 0; }
  if ((EL.next -= dt) <= 0) { EL.next = 0.3; const near = []; for (const l of EL.lamps) { const d = (l.x - c.x) ** 2 + (l.z - c.z) ** 2; if (d < 150 * 150) near.push([d, l]); } for (const l of EL.on) if (l.job) near.push([0, l]); near.sort((a, b) => a[0] - b[0]); o.count = Math.min(EL.cap, near.length);
    for (let i = 0; i < o.count; i++) { const l = near[i][1]; elM.set(l.dx * l.h, 0, -l.dz * l.h, l.x, 0, l.h, 0, l.y, l.dz * l.h, 0, l.dx * l.h, l.z, 0, 0, 0, 1); o.setMatrixAt(i, elM); EL.onA.array[i] = l.k; } o.instanceMatrix.needsUpdate = EL.onA.needsUpdate = true; }
  elS.length = 0; let hn = 0; const H = EL.haloP.count, put = (x, y, z, r, C, k, s, glow) => { const d = Math.hypot(x - c.x, y - c.y, z - c.z); if (glow && d < 190 && hn < H) { EL.haloP.setXYZ(hn, x, y, z); EL.haloC.setXYZW(hn++, C[0] * k * 0.16, C[1] * k * 0.16, C[2] * k * 0.16, s); } if (d < 90) elS.push([k / (d * d + 60), x, y, z, r, C, k * earthEase(90, 62, d)]); };
  for (const l of EL.on) { const k = l.k * (l.f ? 0.35 + 0.65 * earthEase(-0.2, 0.3, Math.sin(EL.t * 0.9 + l.s * 400) + 0.5 * Math.sin(EL.t * 2.3 + l.s * 90)) : 1); put(l.x + l.dx * 0.92 * l.h, l.y + 4.62 * l.h, l.z + l.dz * 0.92 * l.h, l.r || 24 * Math.max(1, l.h), [9.5, 5.6, 2.35], k, l.s, !l.fixed); }
  if (EARTH.window) { const w = EARTH.window, d = Math.hypot(w.x - c.x, w.y - c.y, w.z - c.z), k = 0.5 + d / 160; if (hn < H) { EL.haloP.setXYZ(hn, w.x, w.y, w.z); EL.haloC.setXYZW(hn++, 1.6 * k, 0.9 * k, 0.36 * k, -1); } } // seen from everywhere
  if (ES.warn) for (let i = 0; i < ES.warn.length; i++) { const q = ES.warn[i], d = Math.abs(q[0] - c.x) + Math.abs(q[2] - c.z); if (d < 70) put(q[0], q[1], q[2], 9, [3.4, 0.75, 0.28], 0.8 + 0.2 * Math.sin(EL.t * 3 + i * 2.1), 0.2, true); }
  for (const id in EL.extra) { const q = EL.extra[id]; put(q.x, q.y, q.z, q.r, q.c, q.k, 0.3, false); }
  elS.sort((a, b) => b[0] - a[0]); const n = U.uLp.value.length, cut = elS[n] ? elS[n][0] : 0; for (let i = 0; i < n; i++) { const q = elS[i]; if (!q) { U.uLp.value[i].set(0, -999, 0, 1); continue; } const f = q[6] * clamp((q[0] - cut) / (q[0] * 0.25), 0, 1); U.uLp.value[i].set(q[1], q[2], q[3], q[4]); U.uLc.value[i].set(q[5][0] * f, q[5][1] * f, q[5][2] * f); }
  EL.halo.geometry.setDrawRange(0, hn); EL.haloP.needsUpdate = EL.haloC.needsUpdate = true; EL.haloM.uniforms.uPx.value = POST.h / (2 * Math.tan(R.camera.fov * Math.PI / 360));
}

// ---------- The town upside down: what wet stone shows ----------
function earthMirrorBuild(root) {
  if (EL.mir) EL.mir.rt.dispose(); EL.mir = null; EL.u.uMirOn.value = 0; if (earthLite()) return;
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.5, 900);
  const m = new THREE.ShaderMaterial({ vertexColors: true, defines: { NO_HILL: '' }, uniforms: Object.assign({ uFog: { value: R.scene.fog.color }, uAmb: { value: new THREE.Color() } }, EC.u, EL.u),
    vertexShader: 'attribute vec4 aK; varying vec4 vK; varying vec2 vB; varying vec3 vC, vP; void main() { vK = aK; vB = uv; vP = position; vC = color.rgb * (0.65 + 0.35 * abs(normal.x)); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform highp sampler2D uMood; uniform vec3 uFog, uAmb; varying vec4 vK; varying vec2 vB; varying vec3 vC, vP; float eh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      void main() { vec4 kk = floor(vK + 0.5); float kd = kk.x; vec3 c = vC * uAmb; if (kd > 5.5) { if (kd < 6.5) c = vec3(1.0, 0.56, 0.22) * 8.0; else if (kd > 7.5 && kd < 8.5) c = vec3(1.0, 0.80, 0.52) * 1.4 * step(length(vB - 0.5), 0.46); } else if (kd < 1.5 || kd > 3.5) { vec2 i = floor(vB), f = vB - i, a = fwidth(vB); float s = kd > 0.5 && kd < 1.5 ? 1.0 : 0.0, far = smoothstep(0.3, 0.7, max(a.x, a.y)), g = step(abs(f.x - 0.5), mix(0.2, 0.41, s)) * step(mix(0.24, 0.1, s), f.y) * step(f.y, 0.84) * step(0.0, vB.y); g = mix(g, 0.2, far); float sh = texelFetch(uMood, ivec2(int(kk.z), 0), 0).r, r = eh(vec3(i, kk.y + kk.z * 3.0)), on = mix(step(r, sh), sh, far); c = mix(c, vec3(0.01), g) + mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.60, 0.26), fract(r * 57.0)) * on * g * (0.55 + 0.9 * fract(r * 91.0)); }
        float d = distance(vP, cameraPosition); gl_FragColor = vec4(mix(c, uFog, 1.0 - exp(-d * 0.0055)), 1.0); }` });
  root.traverse(o => { if (o.isMesh && o.userData.town) { const q = new THREE.Mesh(o.geometry, m); q.frustumCulled = o.frustumCulled; q.matrixAutoUpdate = false; sc.add(q); } });
  const sky = new THREE.Mesh(track(new THREE.SphereGeometry(700, 24, 16)), EL.sky); sky.frustumCulled = false; sky.renderOrder = -1; sc.add(sky); const halo = new THREE.Points(EL.halo.geometry, EL.haloM); halo.frustumCulled = false; sc.add(halo); EL.mir = { rt, sc, cam, sky, m }; EL.u.uMir.value = rt.texture;
}
const elV = new THREE.Vector3(), elU = new THREE.Vector3();
function earthMirrorDraw() {
  const M = EL.mir; if (!M || !POST.w || GFX.quality === 'low') { EL.u.uMirOn.value = 0; return; } const w = Math.round(POST.w / 2), h = Math.round(POST.h / 2), c = R.camera, r = R.renderer; if (M.rt.width !== w || M.rt.height !== h) M.rt.setSize(w, h);
  c.updateMatrixWorld(); const y = earthHigh(c.position.x, c.position.z), v = M.cam; v.fov = Math.min(110, c.fov * 1.18); v.aspect = c.aspect; v.updateProjectionMatrix(); v.position.set(c.position.x, 2 * y - c.position.y, c.position.z); c.getWorldDirection(elV); elV.y = -elV.y; elU.set(0, 1, 0).applyQuaternion(c.quaternion); elU.y = -elU.y; v.up.copy(elU); v.lookAt(elV.add(v.position)); v.updateMatrixWorld(); M.sky.position.copy(v.position); M.sky.updateMatrixWorld(); M.m.uniforms.uAmb.value.copy(R.hemi.color).multiplyScalar(0.28 * R.hemi.intensity);
  EL.u.uMirM.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, due = r.shadowMap.needsUpdate, cl = r.autoClear; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.autoClear = true; r.setRenderTarget(M.rt); r.render(M.sc, v); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = due; r.autoClear = cl; EL.u.uMirOn.value = 1;
}

// ---------- Rain in the air: fine strokes that light up where a lamp is ----------
function earthRainBuild(root) {
  const n = EL.rainN = earthLite() ? 1500 : 6000, p = new Float32Array(n * 6), e = new Float32Array(n * 4), r = seededRandom(78); for (let i = 0; i < n; i++) { const a = [r(), r(), r()], s = r(); p.set([...a, ...a], i * 6); e.set([0, s, 1, s], i * 4); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 2));
  const m = EL.rainM = new THREE.ShaderMaterial({ uniforms: Object.assign({ uRun: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() } }, EL.u), defines: { NO_HILL: '', EN: earthLite() ? 2 : EL.N }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec2 end; uniform vec3 uRun, uAt, uCol; uniform vec4 uLp[EN]; uniform vec3 uLc[EN]; uniform float uWet; varying vec3 vC;
      void main() { vec3 B = vec3(34.0, 16.0, 34.0), q = mod(position * B + uRun * (0.86 + 0.28 * end.y) - uAt, B) - B * vec3(0.5, 0.40, 0.5) + uAt; float d = distance(q, cameraPosition); vec3 c = uCol; for (int i = 0; i < EN; i++) { vec3 l = uLp[i].xyz - q; float k = dot(l, l); c += uLc[i] * step(q.y, uLp[i].y + 0.6) * 0.11 / (1.0 + 0.32 * k); }
        if (q.x > 530.0 && q.x < 620.0 && q.z > 303.0 && q.z < 369.5 && q.y < 60.0) c = vec3(0.0); q -= normalize(vec3(-2.2, -11.5, -1.3)) * end.x * (0.26 + 0.34 * end.y); vC = c * (0.4 + 0.6 * end.y) * smoothstep(0.9, 2.6, d) * smoothstep(18.0, 9.0, d) * uWet; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`,
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 0.0); }' });
  const o = EL.rain = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 8; root.add(o);
}

// ---------- The sky: low cloud lit from below, cracked like glaze over the town; and under the plate, stars ----------
const EARTH_SKY = `
  uniform float uT, uFlash; uniform vec3 uFog; varying vec3 vDir;
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; } return s; }
  float edge(vec2 p) { vec2 n = floor(p), f = p - n, mr = vec2(0.0), mg = vec2(0.0); float md = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = vec2(h2(n + g), h2(n + g + 57.0)), r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } md = 8.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), o = vec2(h2(n + g), h2(n + g + 57.0)), r = g + o - f; if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); } return md; }
  vec3 stars(vec3 d, float a) { float s = sin(a), c = cos(a); d.xz = mat2(c, s, -s, c) * d.xz; vec2 p = d.xz / (abs(d.y) + 0.35) * 46.0; vec3 o = vec3(0.0); for (int k = 0; k < 2; k++) { vec2 i = floor(p), f = fract(p) - 0.5; float h = h2(i + float(k) * 71.0), b = pow(h, 9.0); vec2 w = vec2(h2(i + 3.0), h2(i + 9.0)) * 0.6 - 0.3; o += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.66), h2(i + 5.0)) * b * smoothstep(0.16, 0.0, length(f - w)) * 3.4; p = p * 1.9 + 11.0; } float m = fb(p * 0.012); float k2 = fb(p * 0.031 + 7.0); return o * (0.55 + 0.9 * k2) + mix(vec3(0.010, 0.016, 0.040), vec3(0.030, 0.018, 0.040), k2) * smoothstep(0.38, 0.85, m) * (0.3 + 1.6 * k2 * k2); }
  void main() { vec3 d = normalize(vDir); vec3 c;
    if (d.y < 0.0) c = mix(stars(d, uT * 0.004), uFog, smoothstep(-0.16, 0.0, d.y));
    else { vec2 p = d.xz / (d.y + 0.16); float w = fb(p * 0.75 + uT * vec2(0.006, 0.0035)), v = fb(p * 1.9 + w * 1.6 - uT * vec2(0.009, 0.0)); float cl = smoothstep(0.22, 0.78, w * 0.62 + v * 0.45); c = mix(vec3(0.010, 0.013, 0.021), vec3(0.060, 0.065, 0.075), cl * cl); c += vec3(0.060, 0.040, 0.022) * cl * smoothstep(0.75, 0.05, d.y); c = mix(c, uFog, smoothstep(0.24, 0.0, d.y));
      vec2 q = d.xz / (d.y + 0.30) - vec2(-0.28, 0.22); float reach = smoothstep(1.35, 0.25, length(q) + 0.35 * (v - 0.5)); if (reach > 0.0) { float e = edge(q * 2.3 + 0.55 * vec2(w, v) + 0.05 * vec2(n2(q * 19.0), n2(q * 19.0 + 9.0))), wd = reach * (0.004 + 0.030 * pow(n2(q * 3.1 + 5.0), 2.0)), line = smoothstep(wd + 0.004, wd, e) * smoothstep(0.02, 0.25, reach); vec3 in1 = stars(d, 0.3) + mix(vec3(0.05, 0.03, 0.09), vec3(0.02, 0.07, 0.08), n2(q * 3.0)) * 0.5; c = mix(c, in1 * 0.45, line); c += vec3(0.15, 0.14, 0.13) * smoothstep(wd + 0.022, wd + 0.004, e) * (1.0 - line) * reach * 0.30; } }
    c *= 1.0 + 1.6 * uFlash; gl_FragColor = vec4(c, 1.0); }`;
function earthSkyMat() { return EL.sky || (EL.sky = new THREE.ShaderMaterial({ uniforms: { uT: EL.u.uT, uFlash: { value: 0 }, uFog: { value: R.scene.fog.color } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: EARTH_SKY })); }

// ---------- Together ----------
function earthLookInit() { // before the first material of the town is made
  const n = earthLite() ? 2 : EL.N, V = f => Array.from({ length: n }, f); EL.u = { uSt: { value: earthStone() }, uLp: { value: V(() => new THREE.Vector4(0, -999, 0, 1)) }, uLc: { value: V(() => new THREE.Vector3()) }, uClock: { value: 252 }, uT: { value: 0 }, uWet: { value: 1 }, uMir: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirOn: { value: 0 } }; EL.sky = EL.wall = null; EL.extra = {};
}
function earthLookBuild(root) { earthSkyMat(); earthGoldBuild(); earthStreetBuild(root); earthLampBuild(root); earthRainBuild(root); earthMirrorBuild(root); earthLampState(); EL.litSeen = -1; }
function viewEarth(dt) { // from updateLand (js/world.js), once a picture
  if (!EC.root || !EL.u) return; if (R.sky.material !== EL.sky) R.sky.material = EL.sky; R.sun.castShadow = false; R.sun.shadow.map && GFX.shadowDue && (GFX.shadowDue = false);
  const k = G.rain ? G.rain.k : 0.5; EL.u.uWet.value = 0.74 + 0.26 * k; earthLampStep(dt); earthGoldStep(dt); earthNearStep(EC.root); R.lantern.intensity *= 0.16;
  const U = EL.rainM.uniforms, v = U.uRun.value; v.x -= 2.2 * dt; v.y -= 11.5 * dt; v.z -= 1.3 * dt; if (v.y < -9e3) v.set(0, 0, 0); U.uAt.value.copy(R.camera.position); U.uCol.value.copy(R.scene.fog.color).multiplyScalar(1.15); EL.rain.geometry.setDrawRange(0, Math.floor(EL.rainN * (gfxLevel().rain ?? 1) * (0.35 + 0.65 * k)) * 2); earthMirrorDraw();
}
function freeEarth() { // the pictures of the town go back when one leaves
  R.sun.castShadow = true; if (EL.stone) EL.stone.dispose(); if (EL.mir) EL.mir.rt.dispose(); if (EL.sky) EL.sky.dispose(); for (const t of [EC.mood, EC.field && EC.field.a, EC.field && EC.field.b]) if (t) t.dispose(); EL.stone = EL.mir = EL.sky = EL.u = null; EL.lamps = []; EL.on = []; EC.mood = EC.field = EC.u = EC.root = null; // EARTH.tops stays with the list of blocks it was made with
}
