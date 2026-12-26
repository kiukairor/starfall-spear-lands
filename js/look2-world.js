// LOOK 2, the toy world: what it is made of. Only on look2.html.
// The forms and the light that lies on them come from assets/look2-toy.js (built by tools of our own in Blender; the light of the low sun, the sky and everything that throws it back has been reckoned there once).
// The surfaces (felt, woven cloth, planed and painted wood, enamel, board, satin) come from assets/look2-stuff.js: tiles reckoned from single fibres and grains. Here one material draws all of it.
// Two lights are kept apart: what comes from the sky and from all round, and the sun. So the shadows of what moves can be laid into the sun alone. Metres, Y up; the way leads to -Z.
const TOY = { parts: {}, u: null, H: null, group: null, movers: {}, lite: false, mats: [] };

async function toyBytes(b64) { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); if (typeof DecompressionStream === 'undefined') throw new Error('this browser is too old (2023 or later is needed)'); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
function toyPart(B, p) { // every number stands as its difference from the one before: all high bytes, then the low ones
  let o = p.at; const n = p.v, wide = () => { const a = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + (B[o + i] << 8) + B[o + n + i]) & 65535; a[i] = v; } o += 2 * n; return a; }, small = () => { const a = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + B[o + i]) & 255; a[i] = v; } o += n; return a; };
  const X = wide(), Y = wide(), Z = wide(), pos = new Float32Array(n * 3), q = 1 / 65535; for (let i = 0; i < n; i++) { pos[i * 3] = p.lo[0] + X[i] * q * p.sz[0]; pos[i * 3 + 1] = p.lo[2] + Z[i] * q * p.sz[2]; pos[i * 3 + 2] = -(p.lo[1] + Y[i] * q * p.sz[1]); }
  const S = v => (v > 127 ? v - 256 : v), nx = small(), ny = small(), nz = small(), r = small(), g = small(), b = small(), k = small(), w = small(), nor = new Float32Array(n * 3), col = new Uint8Array(n * 4), wear = new Uint8Array(n); for (let i = 0; i < n; i++) { nor[i * 3] = S(nx[i]) / 127; nor[i * 3 + 1] = S(nz[i]) / 127; nor[i * 3 + 2] = -S(ny[i]) / 127; col[i * 4] = r[i]; col[i * 4 + 1] = g[i]; col[i * 4 + 2] = b[i]; col[i * 4 + 3] = k[i]; wear[i] = w[i] ? 255 : 0; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('col', new THREE.BufferAttribute(col, 4)); G.setAttribute('wear', new THREE.BufferAttribute(wear, 1, true));
  if (p.lm) { const U = wide(), V = wide(), l = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { l[i * 2] = U[i]; l[i * 2 + 1] = V[i]; } G.setAttribute('luv', new THREE.BufferAttribute(l, 2, true)); } else { const a = [small(), small(), small(), small()], l = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) l[i * 4 + c] = a[c][i]; G.setAttribute('lit', new THREE.BufferAttribute(l, 4, true)); }
  if (p.tape) { const U = wide(), V = wide(), t = new Float32Array(n * 2); for (let i = 0; i < n; i++) { t[i * 2] = U[i] / 256; t[i * 2 + 1] = V[i] / 60000; } G.setAttribute('tuv', new THREE.BufferAttribute(t, 2)); }
  const N = p.i, idx = new Uint32Array(N); let top = 0; for (let i = 0; i < N; i++) { const d = B[o + i] << 16 | B[o + N + i] << 8 | B[o + 2 * N + i]; idx[i] = top - d; if (d === 0) top++; } // how far back from the newest corner
  G.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1)); G.computeBoundingSphere(); return G;
}

// What each kind of stuff is like: [tile, tiles a metre, roughness, shine] and [relief, fuzz at the edge, metal, coat]
const TOY_KIND = [
  [0, 0.62, 1.00, 0.10, 0.95, 0.55, 0, 0],    // 0 felt
  [1, 0.80, 0.95, 0.15, 0.80, 0.35, 0, 0],    // 1 (free)
  [1, 0.80, 0.90, 0.20, 0.75, 0.30, 0, 0],    // 2 woven cloth
  [2, 0.55, 0.55, 0.80, 0.55, 0.00, 0, 0.1],  // 3 planed wood
  [3, 0.42, 0.32, 1.00, 0.10, 0.00, 0, 0.65], // 4 painted wood
  [4, 0.60, 0.26, 1.00, 0.18, 0.00, 0, 0.7],  // 5 plastic, porcelain
  [4, 0.50, 0.20, 1.00, 0.14, 0.00, 0, 1.0],  // 6 enamel on tin
  [5, 0.80, 0.85, 0.40, 0.50, 0.00, 0, 0],    // 7 board
  [6, 0.45, 0.36, 1.00, 0.30, 0.20, 0, 0],    // 8 satin
  [0, 0.16, 1.00, 0.05, 0.35, 0.30, 0, 0],    // 9 cotton wool
  [0, 2.60, 0.95, 0.10, 0.40, 0.45, 0, 0],    // 10 yarn
  [4, 0.70, 0.27, 1.00, 0.20, 0.00, 1, 0],    // 11 brass
  [5, 1.60, 0.80, 0.50, 0.25, 0.00, 0, 0],    // 12 paper
  [4, 1.00, 0.62, 0.70, 0.45, 0.05, 0, 0],    // 13 rubber
  [4, 0.80, 0.38, 0.90, 0.10, 0.00, 0, 0.3],  // 14 the tape measure
  [1, 0.12, 0.95, 0.12, 0.70, 0.30, 0, 0],    // 15 cloth seen from far
  [4, 0.20, 0.03, 1.00, 0.00, 0.00, 1, 0],    // 16 mirror
];

const TOY_SKY = `vec3 toySky(vec3 d) { float h = clamp(d.y, -0.02, 1.0), e = max(h, 0.0); vec3 c = mix(uHor, uTop, 1.0 - exp(-e * 3.4)); float s = max(dot(d, uSunD), 0.0); c += uSunC * (0.10 * pow(s, 5.0) + 0.05 * pow(s, 24.0)); return c; }`;
const TOY_VERT = `
  attribute vec4 col; attribute float wear; uniform vec4 uK0[17], uK1[17]; uniform float uT, uBig; varying vec3 vP, vO, vN, vON; varying vec3 vC; varying vec4 vA, vB; varying float vW;
  #ifdef SHELL
    varying float vH, vNo; uniform vec3 uCam; uniform float uUp;
  #endif
  #ifdef LMAP
    attribute vec2 luv; varying vec2 vL;
  #else
    attribute vec4 lit; varying vec4 vL;
  #endif
  #ifdef TAPE
    attribute vec2 tuv; varying vec2 vTu;
  #endif
  #ifdef ZIP
    uniform vec4 uZip; /* where the runner is, how long the zip is, height at both ends */ attribute vec2 zuv; // across, along
  #endif
  #ifdef SEA
    uniform vec4 uPlop;
    float toyWave(vec2 p) { float n = exp(-dot(p - vec2(4.0, -28.0), p - vec2(4.0, -28.0)) / 9000.0), h = (0.055 * sin(p.y * 0.55 + p.x * 0.21 + uT * 0.75) + 0.035 * sin(p.x * 0.83 - p.y * 0.34 - uT * 0.95)) * n; vec2 q = p - uPlop.xy; float d = length(q), t = uT - uPlop.z; if (t < 2.5) h -= uPlop.w * exp(-d * d * 0.32) * exp(-t * 2.6) * cos(t * 9.0) * 1.5 - uPlop.w * 0.22 * exp(-pow(d - t * 7.0, 2.0) * 0.5) * exp(-t * 1.6); return h; }
  #endif
  #include <common>
  #include <shadowmap_pars_vertex>
  void main() {
    vec3 p = position, n = normal;
    #ifdef ZIP
      { float side = sign(p.x), a = zuv.y - uZip.x, open = smoothstep(-0.2, 5.2, a) * (1.0 - 0.45 * smoothstep(uZip.y - 4.0, uZip.y, zuv.y)); p.x += side * open * 1.75; p.y -= open * (0.55 + 0.25 * sin(zuv.y * 1.7)); n = normalize(n + vec3(-side * open * 0.5, 0.0, 0.0)); }
    #endif
    #ifdef SHELL
      { int k = int(col.a + 0.5); float d = distance((modelMatrix * vec4(p, 1.0)).xyz, uCam); vNo = k != 0 && k != 2 ? 1.0 : 0.0; vH = float(gl_InstanceID + 1) / float(SHELL); if (d > SHELLFAR + 5.0) { vP = (modelMatrix * vec4(p, 1.0)).xyz; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } p += n * vH * (k == 0 ? 0.034 : 0.014) * uUp; } // a triangle with one corner put away is stretched over the picture: the far ones are thrown out point by point below
    #endif
    #if defined(USE_INSTANCING) && !defined(SHELL)
      p = (instanceMatrix * vec4(p, 1.0)).xyz; n = mat3(instanceMatrix) * n;
    #endif
    vO = position; vON = normal; vec4 w = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * n;
    #ifdef SEA
      { float h = toyWave(w.xz); vN = normalize(vN / max(vN.y, 0.2) - vec3((toyWave(w.xz + vec2(0.1, 0.0)) - h) * 10.0, 0.0, (toyWave(w.xz + vec2(0.0, 0.1)) - h) * 10.0)); w.y += h; }
    #endif
    #ifdef STILL
      vO = w.xyz; vON = vN;
    #endif
    vP = w.xyz; vC = col.rgb / 255.0; vC *= vC; int k = int(col.a + 0.5); vA = uK0[k]; vB = uK1[k]; vA.y *= uBig; vW = wear;
    #ifdef LMAP
      vL = luv;
    #else
      vL = lit;
    #endif
    #ifdef TAPE
      vTu = tuv;
    #endif
    vec4 worldPosition = w; vec3 transformedNormal = normalize(mat3(viewMatrix) * vN);
    #include <shadowmap_vertex>
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const TOY_FRAG = `
  precision highp sampler2DArray; uniform sampler2DArray uSt; uniform sampler2D uGI, uSU, uTape; uniform samplerCube uCube; uniform vec3 uSunD, uSunC, uTop, uHor, uCam; uniform float uT, uFog, uPow; uniform vec4 uBlob, uBlob2, uFeet[FEET]; uniform vec2 uFeetD[FEET];
  varying vec3 vP, vO, vN, vON, vC; varying vec4 vA, vB; varying float vW;
  #ifdef SHELL
    varying float vH, vNo;
  #endif
  #ifdef LMAP
    varying vec2 vL;
  #else
    varying vec4 vL;
  #endif
  #ifdef TAPE
    varying vec2 vTu;
  #endif
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  ${TOY_SKY}
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec3 Ng = normalize(vN); if (!gl_FrontFacing) Ng = -Ng;
    #ifdef SHELL /* a thin layer above the cloth: only where a fibre reaches that high */
      { vec3 A = abs(vON), q = vO * vA.y; float lay = floor(vA.x + 0.5), dist = distance(uCam, vP); if (vNo > 0.001 || dist > SHELLFAR) discard; vec2 st = A.y > max(A.x, A.z) ? q.xz : A.x > A.z ? q.zy : q.xy; vec4 t = texture(uSt, vec3(st, lay)); float e = 1.0 - abs(dot(Ng, normalize(uCam - vP))), press = 0.0;
        for (int i = 0; i < FEET; i++) { vec4 f = uFeet[i]; vec2 d = vP.xz - f.xz; if (f.w > 0.01 && dot(d, d) < 0.05 && abs(vP.y - f.y) < 0.4) { vec2 o = uFeetD[i], l = vec2(dot(d, o), dot(d, vec2(-o.y, o.x))) / vec2(0.165, 0.076); press = max(press, smoothstep(1.2, 0.8, length(l)) * f.w); } }
        if (t.z < 0.38 + 0.44 * vH + 0.6 * press + 0.5 * smoothstep(SHELLFAR * 0.55, SHELLFAR, dist) - 0.16 * e) discard;
        #ifdef LMAP
          vec3 gi = texture2D(uGI, vL).rgb; gi *= gi * 2.0; float su = texture2D(uSU, vL).r; su *= su * 2.0;
        #else
          vec3 gi = vL.rgb * vL.rgb * 2.0; float su = vL.a * vL.a * 2.0;
        #endif
        vec2 bd = vP.xz - uBlob.xz; float bk = uBlob.w * smoothstep(1.0, 0.15, length(bd) / uBlob2.x) * smoothstep(0.35, 0.1, abs(vP.y - uBlob.y)); vec3 c = vC * (0.75 + 0.75 * vH) * mix(0.75, 1.35, t.z); c = c * (gi * (1.0 - 0.7 * bk) * 1.05 + uSunC * su * getShadowMask() * (1.0 - 0.7 * bk) * (0.95 + 0.35 * vH)) + c * (gi + uSunC * su) * 0.5 * pow(e, 2.0); gl_FragColor = vec4(c, 1.0); return; }
    #endif
    vec3 Vd = uCam - vP; float dist = length(Vd); vec3 V = Vd / dist, alb = vC, N = Ng; float rough = vA.z, shine = vA.w, fuzz = vB.y, metal = vB.z, coat = vB.w, lay = floor(vA.x + 0.5);
    // the surface: its tile laid on from the three sides
    vec3 A = abs(vON), q = vO * vA.y; vec2 up = vec2(1.0); if (lay == 3.0) { q *= vec3(0.42, 1.35, 0.42); up.y = 3.2; } /* paint on wood: brush and grain run along, not across */ vec3 qx = dFdx(q), qy = dFdy(q); vec4 t = vec4(0.0); vec3 tilt = vec3(0.0); float relief = vB.x * smoothstep(70.0, 6.0, dist);
    #ifdef LITE
      vec2 st = A.y > A.x && A.y > A.z ? q.xz * up : A.x > A.z ? q.zy : q.xy; t = texture(uSt, vec3(st, lay)); vec2 sl = (t.xy * 2.0 - 1.0) * relief; tilt = A.y > A.x && A.y > A.z ? vec3(sl.x, 0.0, sl.y) : A.x > A.z ? vec3(0.0, sl.y, sl.x) : vec3(sl, 0.0);
    #else
      { vec3 w = A * A; w *= w; w /= w.x + w.y + w.z;
        if (w.y > 0.03) { vec4 s = textureGrad(uSt, vec3(q.xz * up, lay), qx.xz * up, qy.xz * up); vec2 l = s.xy * 2.0 - 1.0; t += s * w.y; tilt += vec3(l.x, 0.0, l.y) * w.y; }
        if (w.x > 0.03) { vec4 s = textureGrad(uSt, vec3(q.zy, lay), qx.zy, qy.zy); vec2 l = s.xy * 2.0 - 1.0; t += s * w.x; tilt += vec3(0.0, l.y, l.x) * w.x; }
        if (w.z > 0.03) { vec4 s = textureGrad(uSt, vec3(q.xy, lay), qx.xy, qy.xy); vec2 l = s.xy * 2.0 - 1.0; t += s * w.z; tilt += vec3(l, 0.0) * w.z; } tilt *= relief; }
    #endif
    #ifndef STILL
      tilt = tilt * 0.6; // it turns with its thing only roughly: the relief of what moves is slight anyway
    #endif
    float tone = t.z, big = vn2(vO.xz * 0.35 + vO.y * 0.27) * 0.6 + vn2(vO.xz * 1.3 + vO.y * 0.9 + 7.0) * 0.4;
    if (lay == 3.0) { // paint on wood: chips at the edges first
      float e = vW * smoothstep(0.42, 0.62, vn2(vO.xz * 2.3 + vO.yx * 1.9) * 0.6 + vn2(vO.xy * 9.0 + vO.z * 7.0) * 0.4 + 0.05), bare = max(smoothstep(0.30, 0.12, tone), e); vec3 raw = mix(vec3(0.46, 0.27, 0.12), vec3(0.72, 0.50, 0.28), big); alb = mix(alb * (0.80 + 0.32 * tone + 0.12 * big), raw, bare); rough = mix(rough + 0.12 * (1.0 - tone), 0.75, bare); coat *= 1.0 - bare; tilt *= 1.0 + bare; }
    else if (metal > 0.5) { alb *= 0.88 + 0.2 * tone; rough = clamp(rough + (0.62 - tone) * 0.6 + vW * -0.05, 0.03, 1.0); }
    else if (lay == 0.0) { alb *= mix(0.45, 1.38, smoothstep(0.12, 0.92, tone)) * (0.86 + 0.28 * big); alb = mix(alb, alb * vec3(1.10, 1.04, 0.80), 0.5 * big); }
    else if (lay == 6.0) alb *= 0.82 + 0.36 * tone; else alb *= mix(0.62, 1.30, tone) * (0.92 + 0.16 * big);
    #ifdef TAPE
      if (vTu.x + vTu.y > 0.0) { vec4 p = texture2D(uTape, vec2(vTu.x / 8.0, vTu.y)); alb = p.rgb * (0.9 + 0.2 * tone); }
    #endif
    // the light that lies there
    #ifdef LMAP
      vec3 gi = texture2D(uGI, vL).rgb; gi *= gi * 2.0; float su = texture2D(uSU, vL).r; su *= su * 2.0;
    #else
      vec3 gi = vL.rgb * vL.rgb * 2.0; float su = vL.a * vL.a * 2.0;
    #endif
    #ifdef SEA
      gi = max(gi, vec3(0.10, 0.15, 0.24)); // where it goes in under the cloth of the land
    #endif
    #ifdef TOPSUN /* seen from above: how much of the sun gets here */
      gl_FragColor = vec4(vec3(clamp(su / (max(dot(Ng, uSunD), 0.12) * uPow), 0.0, 1.0)), 1.0); return;
    #endif
    #if !defined(SEA) && !defined(LITE)
      if (lay > 1.5 && lay < 5.5 && metal < 0.5) { float g1 = dot(gi, vec3(0.34, 0.5, 0.16)), q1 = 1.0 - smoothstep(0.0, 0.5, su); gi = mix(gi, mix(vec3(g1) * vec3(1.05, 1.0, 0.95), gi, 0.45) * 1.25, q1); } // what is painted keeps its colour in the shade: there the light comes from cloth and toys all round, not from the sky alone
    #endif
    // feet press the felt down, and the shadow under who jumps says where they will land
    float press = 0.0;
    #ifdef STILL
      if (fuzz > 0.25 && Ng.y > 0.5) { vec2 near2 = vP.xz - uBlob.xz; if (dot(near2, near2) < 30.0) for (int i = 0; i < FEET; i++) { vec4 f = uFeet[i]; vec2 d = vP.xz - f.xz; if (f.w < 0.01 || dot(d, d) > 0.16 || abs(vP.y - f.y) > 0.4) continue; vec2 o = uFeetD[i], l = vec2(dot(d, o), dot(d, vec2(-o.y, o.x))); l.y /= 1.0 - 0.25 * smoothstep(0.05, -0.12, l.x); vec2 g = l / vec2(0.155, 0.066); float r = length(g), in1 = smoothstep(1.12, 0.72, r) * f.w, rim = smoothstep(0.72, 1.08, r) * smoothstep(1.75, 1.10, r) * f.w; press = max(press, in1); vec2 s = normalize(d + 1e-4); tilt += vec3(s.x, 0.0, s.y) * (rim * 0.55 - in1 * smoothstep(0.55, 1.0, r) * 0.9); alb *= 1.0 + 0.16 * rim; } alb *= 1.0 - 0.34 * press; gi *= 1.0 - 0.35 * press; tilt = mix(tilt, tilt * 0.45, press); }
    #endif
    { vec2 d = vP.xz - uBlob.xz; float r = length(d) / uBlob2.x, k = uBlob.w * smoothstep(1.0, 0.15, r) * smoothstep(0.35, 0.1, abs(vP.y - uBlob.y)) * smoothstep(0.2, 0.7, Ng.y); gi *= 1.0 - 0.75 * k; su *= 1.0 - 0.75 * k; }
    N = normalize(Ng + tilt); float ng = dot(Ng, uSunD), nl = dot(N, uSunD), nv = clamp(dot(N, V), 0.0, 1.0), sh = getShadowMask();
    #ifdef STILL
      float sun = su * (ng > 0.0 ? clamp((max(nl, 0.0) + 0.06) / (max(ng, 0.10) + 0.06), 0.0, 2.2) : 1.0) * sh;
    #else
      float sun = max(nl, 0.0) * sh * uPow;
    #endif
    vec3 sunL = uSunC * sun; gi *= clamp(1.0 + dot(N - Ng, vec3(0.15, 0.9, 0.2)), 0.55, 1.45); float lum = dot(gi, vec3(0.3, 0.6, 0.1));
    vec3 c = alb * (1.0 - metal) * (gi + sunL);
    if (fuzz > 0.0) { float e = 1.0 - clamp(dot(Ng, V), 0.0, 1.0); c += mix(alb, vec3(dot(alb, vec3(0.33))), 0.25) * (gi * 0.8 + sunL * 0.7 + uSunC * su * 0.25) * fuzz * pow(e, 2.6) * 1.7 * (0.5 + tone); }
    vec3 H = normalize(V + uSunD);
    if (lay == 6.0) { // satin: the light runs along the threads in long bands
      float th = dot(normalize(vec3(1.0, -Ng.x / max(Ng.y, 0.2), 0.0) + tilt * 0.6), H), a = pow(max(1.0 - th * th, 0.0), 90.0) * smoothstep(0.0, 0.35, ng); c += (alb * 0.6 + 0.12) * sunL * a * 0.9; vec3 r = reflect(-V, normalize(Ng + tilt * 0.5)); r.y = abs(r.y); float F = 0.05 + 0.75 * pow(1.0 - clamp(dot(Ng, V), 0.0, 1.0), 4.0); c += toySky(r) * F * 0.55 * (0.5 + 0.5 * tone); }
    else {
      vec3 r = reflect(-V, N); float a = max(rough * rough, 0.004), nh = max(dot(N, H), 0.0), F5 = pow(1.0 - nv, 5.0); vec3 F0 = mix(vec3(0.04 * shine), alb, metal), Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * F5;
      #ifdef LITE
        vec3 env = toySky(vec3(r.x, abs(r.y), r.z)) * (r.y > 0.0 ? 1.0 : 0.35);
      #else
        vec3 env = rough > 0.75 ? vec3(lum) : textureLod(uCube, r, rough * 6.0).rgb;
      #endif
      if (metal > 0.5) env = mix(env, vec3(dot(env, vec3(0.34))), 0.55) * 1.3 + 0.10; float occ = clamp(lum * 2.2 + 0.05, 0.0, 1.0); c += env * Fr * occ * (metal > 0.5 ? 1.0 : 1.0 - 0.6 * rough);
      float d = nh * nh * (a * a - 1.0) + 1.0, D = a * a / (d * d); c += sunL * Fr * min(D * 0.25, 40.0) / (0.4 + 0.6 * a + 0.2);
      if (coat > 0.0) { vec3 r2 = reflect(-V, Ng); float fc = (0.04 + 0.96 * pow(1.0 - clamp(dot(Ng, V), 0.0, 1.0), 5.0)) * coat, nh2 = max(dot(Ng, H), 0.0), d2 = nh2 * nh2 * (0.0016 - 1.0) + 1.0;
        #ifdef LITE
          c += toySky(vec3(r2.x, abs(r2.y), r2.z)) * fc * occ * 0.7;
        #else
          c += textureLod(uCube, r2, 1.0).rgb * fc * occ;
        #endif
        c += sunL * coat * 0.04 * min(0.0016 / (d2 * d2) * 0.25, 60.0); } }
    float f = 1.0 - exp(-max(dist - 14.0, 0.0) * uFog); c = mix(c, toySky(normalize(vec3(-V.x, 0.06, -V.z))) * 0.92, f);
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`;
function toyStuff(def, o = {}) {
  const m = new THREE.ShaderMaterial({ uniforms: Object.assign({}, THREE.UniformsUtils.clone(THREE.UniformsLib.lights), TOY.u, { uBig: { value: o.big || 1 } }, o.uniforms || {}), vertexShader: TOY_VERT, fragmentShader: TOY_FRAG, defines: Object.assign({ FEET: 14 }, def, TOY.lite ? { LITE: '' } : {}), lights: true, side: o.side ?? THREE.FrontSide }); m.toneMapped = false; TOY.mats.push(m); return m;
}
function toyLite(on) { if (TOY.lite === on) return; TOY.lite = on; for (const m of TOY.mats) { if (on) m.defines.LITE = ''; else delete m.defines.LITE; m.needsUpdate = true; } }
const toyImage = data => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('a picture of the toy world cannot be read')); i.src = data; });
const toyBits = (data, flip) => fetch(data).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).catch(() => null); // unpacked beside the page, which goes on meanwhile; null where a browser cannot
async function toyTiles(list, n) { // all tiles in one stack
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), all = new Uint8Array(n * n * 4 * list.length); c.width = c.height = n; const got = list.map(d => toyBits(d)); for (let i = 0; i < list.length; i++) { const im = await got[i] || await toyImage(list[i]); x.drawImage(im, 0, 0, n, n); all.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); }
  const t = new THREE.DataArrayTexture(all, n, n, list.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
function toyTape() { // eight metres of it, then it begins again; the large numbers are laid on by toyNumbers
  const c = document.createElement('canvas'), W = 2048, H = 256, x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = '#f4c93a'; x.fillRect(0, 0, W, H); x.fillStyle = '#e9b92c'; x.fillRect(0, 0, W, 10); x.fillRect(0, H - 10, W, 10); const m = W / 8;
  for (let i = 0; i < 80; i++) { const p = i * m / 10, l = i % 10 === 0 ? H : i % 5 === 0 ? 74 : 44; x.fillStyle = i % 10 === 0 ? '#c8321f' : '#26221c'; x.fillRect(p - (i % 10 === 0 ? 3 : 2), 0, i % 10 === 0 ? 6 : 4, l); if (i % 10) x.fillRect(p - 2, H - l * 0.6, 4, l * 0.6); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
async function toyBuild(api) {
  await Promise.all([api.load('assets/look2-toy.js'), api.load('assets/look2-stuff.js')]); const D = SF_ASSETS.look2, S = SF_ASSETS.look2_stuff, H = TOY.H = D.head, g = TOY.group = new THREE.Group();
  const tex = async (d, f) => { const im = await toyBits(d, true), t = new THREE.Texture(im || await toyImage(d)); t.flipY = !im; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, [gi, su, tiles, bytes] = await Promise.all([tex(D.gi), tex(D.su), toyTiles(S, 1024), toyBytes(D.geo)]);
  const s = H.co.sun, V4 = (a, i) => a.map(r => new THREE.Vector4(r[i], r[i + 1], r[i + 2], r[i + 3])), U = v => ({ value: v });
  const cube = new THREE.WebGLCubeRenderTarget(4); TOY.u = { uSt: U(tiles), uGI: U(gi), uSU: U(su), uTape: U(toyTape()), uCube: U(cube.texture), uK0: U(V4(TOY_KIND, 0)), uK1: U(V4(TOY_KIND, 4)), uSunD: U(new THREE.Vector3(s[0], s[2], -s[1])), uSunC: U(new THREE.Color(1, 0.752, 0.503)), uTop: U(new THREE.Color(0.016, 0.125, 0.60)), uHor: U(new THREE.Color(0.36, 0.66, 1.0)), uCam: U(new THREE.Vector3()), uT: U(0), uFog: U(0.0024), uBlob: U(new THREE.Vector4(0, -99, 0, 0)), uBlob2: U(new THREE.Vector2(0.42, 0)), uFeet: U(Array.from({ length: 14 }, () => new THREE.Vector4(0, -99, 0, 0))), uFeetD: U(Array.from({ length: 14 }, () => new THREE.Vector2(0, 1))), uPlop: U(new THREE.Vector4(0, 0, -9, 0)) };
  TOY.u.uPow = U(H.sun); TOY.sunPower = H.sun;
  const M = { l: toyStuff({ LMAP: '', STILL: '' }), lt: toyStuff({ LMAP: '', STILL: '', TAPE: '' }), v: toyStuff({ STILL: '' }), far: toyStuff({ LMAP: '', STILL: '' }, { big: 0.14 }), vfar: toyStuff({ STILL: '' }, { big: 0.5 }), sea: toyStuff({ LMAP: '', STILL: '', SEA: '' }), move: toyStuff({}, { side: THREE.DoubleSide }) }; TOY.M = M;
  for (const p of H.parts) { const G = toyPart(bytes, p), k = p.n.slice(0, 2); TOY.parts[p.n] = G; if (k === 'm_') continue; const m = new THREE.Mesh(G, p.n === 'sea' ? M.sea : p.n === 'l_far' ? M.far : p.n === 'v_far' ? M.vfar : p.tape ? M.lt : k === 'l_' ? M.l : M.v); m.name = p.n; m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; g.add(m); }
  g.add(toySkyDome()); return g;
}
// How much of the sun reaches a place: the light that lies on the ground, photographed once from above. So the hero darkens under a tree, though the trees throw no moving shadow.
const TOY_TOP = { x: -17, z: -76, w: 40, h: 124, k: 6 };
function toySunMap() {
  const T = TOY_TOP, W = T.w * T.k, H = T.h * T.k, rt = new THREE.WebGLRenderTarget(W, H), S = new THREE.Scene(), c = new THREE.OrthographicCamera(-T.w / 2, T.w / 2, T.h / 2, -T.h / 2, 1, 200), m = toyStuff({ LMAP: '', STILL: '', TOPSUN: '' }), r = R.renderer, was = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); c.position.set(T.x + T.w / 2, 100, T.z + T.h / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld(); for (const p of TOY.H.parts) if (p.lm && p.n !== 'l_far') S.add(new THREE.Mesh(TOY.parts[p.n], m));
  r.setRenderTarget(rt); r.setClearColor(0xffffff, 1); r.clear(); onFlatGround(() => r.render(S, c)); const a = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, a); r.setClearColor(col, al); r.setRenderTarget(was); rt.dispose(); TOY.mats.splice(TOY.mats.indexOf(m), 1); m.dispose(); T.a = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) T.a[i] = a[i * 4]; T.W = W; T.H = H;
}
function toySunAt(x, y, z) { // does the sun reach this point? Asked at the place on the ground where the same ray would land; the ground below is taken as level with the feet
  const T = TOY_TOP, s = TOY.u.uSunD.value, q = y / s.y, u = (x - s.x * q - T.x) * T.k, v = T.H - (z - s.z * q - T.z) * T.k; if (!T.a || u < 0 || v < 0 || u >= T.W || v >= T.H) return 1; return T.a[Math.floor(v) * T.W + Math.floor(u)] / 255;
}
function toyShells(on) { // the fibres of the cloth near the eye: the same cloth a few times more, each a little higher and with more holes
  if (!TOY.shells) { TOY.shells = []; for (const p of TOY.H.parts) if (p.lm && !/far|sea|m_/.test(p.n)) { const G = new THREE.InstancedBufferGeometry().copy(TOY.parts[p.n]); const m = new THREE.Mesh(G, null); m.name = 'shell'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; TOY.group.add(m); TOY.shells.push(m); } }
  if (TOY.shellsOn === on) return; TOY.shellsOn = on; const mat = on ? TOY['sh' + on] || (TOY['sh' + on] = toyStuff({ LMAP: '', STILL: '', SHELL: on, SHELLFAR: on > 3 ? '9.0' : '7.0' }, { uniforms: { uUp: { value: 1 } } })) : null; for (const m of TOY.shells) { m.visible = !!on; if (on) { m.material = mat; m.geometry.instanceCount = on; } }
}
function toySkyDome() { const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ uniforms: { uTop: TOY.u.uTop, uHor: TOY.u.uHor, uSunD: TOY.u.uSunD, uSunC: TOY.u.uSunC }, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: `uniform vec3 uTop, uHor, uSunD, uSunC; varying vec3 vD; ${TOY_SKY} void main() { vec3 d = normalize(vD); vec3 c = toySky(d); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.004; gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'sky'; return m; }
function toyMover(name, o = {}) { const m = new THREE.Mesh(TOY.parts['m_' + name], o.mat || TOY.M.move); m.castShadow = o.shadow !== false; m.receiveShadow = true; m.name = name; return m; }
function toyMirrorCube(api, at) { // what shining things mirror: a photograph of this world from its middle, taken once
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.3, 600, rt), r = R.renderer, was = r.getRenderTarget(), cam = TOY.u.uCam.value.clone(), s = r.shadowMap.autoUpdate; c.position.set(...at); TOY.u.uCam.value.set(...at); r.shadowMap.autoUpdate = false; onFlatGround(() => c.update(r, api.scene)); r.shadowMap.autoUpdate = s; r.setRenderTarget(was); TOY.u.uCam.value.copy(cam); TOY.u.uCube.value = rt.texture; return rt;
}
function toyMirrorRoom() { const S = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: TOY.u.uCube }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform samplerCube c; varying vec3 d; void main() { vec3 a = textureLod(c, normalize(d), 1.0).rgb; gl_FragColor = vec4(mix(vec3(dot(a, vec3(0.3, 0.55, 0.15))), a, 0.62) * 1.15, 1.0); }' })); m.frustumCulled = false; S.add(m); return S; }
