// The bell of the Lantern Lanes, seen: model assets/earthbell.js, key "earth_bell" (frame, bell, beam, lantern; near and far).
//   earthBellModel()  the same group as bellModel() in js/earthjobview.js, with the same userData { bell, beam, lamp, chains }, so that viewBell moves it as before;
//                     or null if the model is not there.  userData.lod(d): fine up to 45 m, simple beyond.
const BELL_K = { woodv: 1, woodh: 2, woodx: 3, granite: 4, tile: 5, iron: 6, bronze: 7, paper: 8, rope: 9, bead: 10 };
function bellMat() {
  const lite = earthLite(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uBT = bellMat.T; s.vertexShader = 'attribute vec4 aK; varying vec2 vBk; varying vec3 vP, vN0;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBk = aK.xy; vP = position; vN0 = normal;');
    s.fragmentShader = (lite ? '#define LITE\n' : '') + `uniform float uBT; uniform mat3 normalMatrix; varying vec2 vBk; varying vec3 vP, vN0; vec3 rN, rE, rC; float rR, rM;
      float s1(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
      float s3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(s1(i), s1(i + vec3(1,0,0)), f.x), mix(s1(i + vec3(0,1,0)), s1(i + vec3(1,1,0)), f.x), f.y), mix(mix(s1(i + vec3(0,0,1)), s1(i + vec3(1,0,1)), f.x), mix(s1(i + vec3(0,1,1)), s1(i + vec3(1,1,1)), f.x), f.y), f.z); }
      vec3 bump(vec3 N, float h, float k) {
      #ifdef LITE
        return N;
      #else
        vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, N), r2 = cross(N, sx); float d = dot(sx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2) * k; return normalize(abs(d) * N - g);
      #endif
      }
      void bellLook(vec3 vc, float dc) {
        float kd = floor(vBk.x + 0.5), pt = floor(vBk.y + 0.5), nr = smoothstep(14.0, 5.0, dc), wet = 0.0; vec3 N = normalize(vN0), p = vP, c = vc * vc; float up = max(N.y, 0.0), g1 = s3(p * 2.3 + pt * 7.0), g2 = s3(p * 11.0 + pt * 3.0); rN = N; rE = vec3(0.0); rR = 0.8; rM = 0.0;
        if (kd < 3.5) { vec3 w = kd < 1.5 ? p * vec3(46.0, 2.1, 46.0) : kd < 2.5 ? p * vec3(2.1, 46.0, 46.0) : p * vec3(46.0, 46.0, 2.1); float a = s3(w), b = s3(w * vec3(2.3) + 3.0), cr = smoothstep(0.74, 0.86, s3(w * vec3(0.7) + 9.0)); c *= (0.42 + 0.85 * a) * (0.75 + 0.5 * b) * (1.0 - 0.8 * cr) * (0.72 + 0.56 * g1); c = mix(c, vec3(0.105, 0.102, 0.094) * (0.6 + 0.8 * a), 0.35 * smoothstep(0.45, 0.8, g1)); rN = bump(N, (a * 0.6 + b * 0.4 - cr) * 0.005 * nr, 1.0); wet = 0.55; rR = 0.62; }
        else if (kd < 4.5) { float a = s3(p * 61.0), b = s3(p * 23.0); c *= (0.55 + 0.5 * g1) * (0.55 + 0.9 * a) * (0.8 + 0.4 * b); rN = bump(N, (a * 0.5 + b) * 0.0035 * nr, 1.0); float ms = smoothstep(0.58, 0.78, g1) * smoothstep(0.3, 0.9, up); c = mix(c, vec3(0.036, 0.050, 0.016) * (0.6 + 0.8 * g2), 0.42 * ms); wet = 0.7; rR = 0.75; }
        else if (kd < 5.5) { float a = s3(p * 31.0); c *= (0.55 + 0.6 * g1) * (0.7 + 0.6 * a); float ms = smoothstep(0.60, 0.80, g1 * 0.7 + 0.3 * g2); c = mix(c, vec3(0.040, 0.052, 0.020), 0.6 * ms); rN = bump(N, a * 0.003 * nr, 1.0); wet = 0.9 * (1.0 - ms); rR = 0.55; }
        else if (kd < 6.5) { float a = s3(p * 41.0); c = mix(c, vec3(0.15, 0.055, 0.022) * (0.4 + a), 0.7 * smoothstep(0.45, 0.70, g2)); rN = bump(N, a * 0.0014 * nr, 1.0); rR = 0.5; rM = 0.35; wet = 0.4; }
        else if (kd < 7.5) { float an = atan(p.z, p.x), run = s3(vec3(an * 7.0, p.y * 1.6 + g1 * 0.8, 2.0)) * 0.38 + 0.27 * s3(vec3(an * 23.0, p.y * 2.6, 5.0)) + 0.35 * s3(p * 4.1 + 6.0), a = s3(p * 57.0), use = smoothstep(0.30, 0.10, length(p - vec3(0.60, -1.60, 0.0))) * step(0.5, pt) * step(pt, 1.5); c *= (0.55 + 0.6 * g1) * (0.80 + 0.35 * a); float vd = smoothstep(0.46, 0.72, run + 0.22 * up + 0.10 * (g2 - 0.5)) * (1.0 - use); c = mix(c, vec3(0.066, 0.104, 0.086) * (0.55 + 0.7 * a) * (0.75 + 0.5 * g2), 0.70 * vd); rM = mix(0.72, 0.10, vd); rR = mix(0.36, 0.78, vd) - 0.12 * use; rN = bump(N, (a * 0.5 + g2) * 0.0022 * nr, 1.0); wet = 0.35; }
        else if (kd < 8.5) { float rib = abs(sin(p.y * 92.0)), an = atan(p.z, p.x), v = 1.0 - smoothstep(0.0, 0.33, abs(p.y + 0.05)), f = 0.92 + 0.08 * s3(vec3(uBT * 3.1, 1.0, 2.0)); rN = bump(N, rib * 0.006, 1.0); rE = c * vec3(0.86, 0.60, 0.36) * (0.30 + 0.95 * v * v) * (0.70 + 0.30 * smoothstep(0.05, 0.5, rib)) * (0.86 + 0.28 * s3(p * 9.0)) * f; c *= 0.25; rR = 0.6; }
        else if (kd < 9.5) { vec3 q = p * 210.0; float a = 0.5 + 0.5 * sin(q.y + q.x * 0.8 + q.z * 0.8); c *= (0.45 + 0.75 * a) * (0.7 + 0.5 * g2); rN = bump(N, a * 0.002 * nr, 1.0); rR = 0.9; wet = 0.25; }
        else { c *= 0.7 + 0.5 * g2; rR = 0.34; wet = 0.2; }
        c *= mix(1.0, 0.62, wet * (0.45 + 0.55 * up)); if (kd < 7.5) rR = mix(rR, 0.20, wet * smoothstep(0.5, 0.95, up) * smoothstep(0.30, 0.62, g1 + 0.25 * g2)); rC = c;
        if (kd < 7.5 || kd > 8.5) { vec3 lp = pt < 0.5 ? vec3(1.7, 2.9, 2.2) : pt < 1.5 ? vec3(1.7, -0.8, 2.2) : pt < 2.5 ? vec3(-0.28, 0.8, 2.2) : vec3(0.0); vec3 d = lp - vP; float l2 = dot(d, d), w = max(1.0 - l2 / 30.0, 0.0); vec3 l = d / sqrt(l2 + 0.0001); float nl = max(dot(rN, l), 0.0); vec3 v = normalize(cameraPosition - vP); rE += c * vec3(1.0, 0.50, 0.17) * (6.0 * w * w / (0.35 + l2)) * (0.12 + 0.88 * nl) * (pt > 2.5 ? 0.0 : 1.0); }
      }\n` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n bellLook(vColor.rgb, length(vViewPosition)); diffuseColor.rgb = rC;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = rR;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = rM;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normalMatrix * rN);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += rE;');
  }; m.customProgramCacheKey = () => 'earth-bell' + lite; return m;
}
bellMat.T = { value: 0 };
function earthBellModel() {
  if (!earthFormRead('earth_bell')) return null; const m = bellMat(), g = new THREE.Group(), near = [], far = [], part = (k, to) => { const K = Object.fromEntries(Object.entries(BELL_K).map(([n, v]) => ['bell_' + n, [v, k, 0, 0]])); for (const l of [0, 1]) { const q = earthForm('earth_bell', k + l * 4, K); if (!q) continue; const o = new THREE.Mesh(q, m); o.castShadow = !l && k < 3; o.receiveShadow = k < 3; to.add(o); (l ? far : near).push(o); } };
  const B = new THREE.Group(), T = new THREE.Group(), L = new THREE.Group(); B.position.set(0, 3.7, 0); T.position.set(1.98, 2.1, 0); L.position.set(1.7, 2.9, 2.2); part(0, g); part(1, B); part(2, T); part(3, L); g.add(B, T, L); glow('#ff9a3c', 4.2, 0, 0, 0, L, 0.45);
  const rope = mat('#6e6048', { rough: 0.95 }), chains = [-0.7, 0.2].map(x => { const c = mesh(cyl(0.014, 0.014, 1, 6), rope, 0, 0, 0, g); c.userData.x = x; return c; });
  const lod = d => { const n = d < (earthLite() ? 25 : 45); bellMat.T.value = G.time % 600; for (const o of near) o.visible = n; for (const o of far) o.visible = !n; }; lod(0); g.userData = { bell: B, beam: T, lamp: L, chains, lod, lite: earthLite() }; return g;
}
// The camera never goes into the bell: whoever stood beside it and looked away from it saw only the black inside.
{ const was = camHit; let at = -1, spot = null; camHit = function (x, y, z) { let b = null; if (G.planet && G.planet.id === 'earth' && EARTH.places) { if (at !== G.time) { at = G.time; spot = BELL_AT(); } b = spot; } /* the camera asks some forty times in a picture, the bell is looked up once */ if (b && (x - b.x) ** 2 + (z - b.z) ** 2 < 0.72) { const up = y - hillAt(b.x, b.z); if (up > 1.6 && up < 4) return 2; } return was(x, y, z); }; }
