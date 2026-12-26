// LOOK 1, one face made as well as we can: a head from a model of many heads (GNM, see assets/CREDITS.md), with skin, eyes, hair and cloth that each answer the light in their own way, and a little life in it.
// Drawn by the game's own renderer (js/look-room.js). Files: assets/look-face-<name>.js (window.LOOK_FACE). A person is one skeleton with a few meshes on it:
//   skin (with 34 shapes of the face), mouth, eyes, wet edges, lashes and brows, hair, clothes.
//   faceMake(name) -> { group, set: { shape: 0..1 }, look(x, y), life(dt), say(...) }
const LKF = { time: { value: 0 }, fine: null, made: {}, catchAt: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, 1)], catchCol: [new THREE.Vector3(), new THREE.Vector3()] }; // catch: what is mirrored sharply in the eyes (a lamp, a window): direction in the world, cosine of its size, light

// ---------- Reading the file ----------
function faceBytes(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
function facePart(buf, q, names) {
  const g = new THREE.BufferGeometry(), n = q.n, open = (a, c) => { const [o, k, lo, sc] = a, u = new Uint16Array(buf, o, k), f = new Float32Array(k); for (let i = 0; i < k; i++) f[i] = lo[i % c] + u[i] * sc[i % c]; return f; };
  const pos = open(q.pos, 3), idx = new Uint16Array(buf, q.idx[0], q.idx[1]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(open(q.uv, 2), 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData.nets = [idx, q.lo, q.lo2, q.lo3].map((a, i) => (i ? a && new Uint16Array(buf, a[0], a[1]) : a)); // the full net, and three thinner ones over some of the same points
  if (q.bi) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, q.bi[0], q.bi[1]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, q.bw[0], q.bw[1]), 4, true)); }
  if (q.col) g.setAttribute('mark', new THREE.BufferAttribute(new Uint8Array(buf, q.col[0], q.col[1]), 4, true)); if (q.tan) g.setAttribute('flow', new THREE.BufferAttribute(new Int8Array(buf, q.tan[0], q.tan[1]), 3, true));
  const weld = q.weld ? new Uint16Array(buf, q.weld[0], q.weld[1]) : null, count = weld ? weld.reduce((a, b) => Math.max(a, b), 0) + 1 : n;
  const normals = P => { // the smooth normal of every corner; corners that are one point of the surface share it
    const s = new Float32Array(count * 3), out = new Float32Array(n * 3), W = i => (weld ? weld[i] : i) * 3;
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const e of [a, b, c]) { const k = W(e / 3); s[k] += x; s[k + 1] += y; s[k + 2] += z; } }
    for (let i = 0; i < n; i++) { const k = W(i), l = Math.hypot(s[k], s[k + 1], s[k + 2]) || 1; out[i * 3] = s[k] / l; out[i * 3 + 1] = s[k + 1] / l; out[i * 3 + 2] = s[k + 2] / l; } return out;
  };
  const nor = q.nor ? new Float32Array(new Int8Array(buf, q.nor[0], q.nor[1])).map(v => v / 127) : normals(pos); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (q.morph) { // shapes of the face: only the points that move are in the file
    const P = [], N = []; for (const k of names) {
      const d = new Float32Array(n * 3), m = q.morph[k]; if (m) { const [bo, bn, vo, vn, s] = m, bits = new Uint8Array(buf, bo, bn), v = new Uint32Array(buf, vo, vn); let e = 0; for (let i = 0; i < n; i++) if (bits[i >> 3] >> (i & 7) & 1) { const w = v[e++]; d[i * 3] = ((w & 1023) - 512) * s; d[i * 3 + 1] = ((w >> 10 & 1023) - 512) * s; d[i * 3 + 2] = ((w >> 20) - 512) * s; } }
      P.push(new THREE.BufferAttribute(d, 3)); if (weld) { const p2 = pos.map((v, i) => v + d[i]), n2 = m ? normals(p2) : nor; N.push(new THREE.BufferAttribute(m ? n2.map((v, i) => v - nor[i]) : new Float32Array(n * 3), 3)); } }
    g.morphAttributes.position = P; if (weld) g.morphAttributes.normal = N; g.morphTargetsRelative = true;
  }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.2); return g;
}
function facePic(data, color, o = {}) { const t = new THREE.Texture(), im = new Image(); t.wrapS = t.wrapT = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(8, R.renderer.capabilities.getMaxAnisotropy()); if (color) t.encoding = THREE.sRGBEncoding; t.ready = new Promise((ok, no) => { im.onload = () => { t.image = im; t.needsUpdate = true; ok(t); }; im.onerror = no; }); im.src = data; return t; }
// The finest grain, smaller than a point of the big pictures: a small tile of cells and creases, the same for everybody. rg: slope, b: how deep.
function faceGrain() {
  if (LKF.fine) return LKF.fine; const S = 256, r = seededRandom(77), pts = [], C = 26; for (let i = 0; i < C * C; i++) pts.push([(i % C + 0.15 + 0.7 * r()) / C * S, (Math.floor(i / C) + 0.15 + 0.7 * r()) / C * S, 0.7 + 0.6 * r()]);
  const h = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const cx = Math.floor(x / S * C), cy = Math.floor(y / S * C); let a = 99, b = 99; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = pts[(cy + j + C) % C * C + (cx + i + C) % C]; let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy) * p[2]; if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * S + x] = Math.min(1, (b - a) / 4.2); }
  const d = new Uint8Array(S * S * 4), H = (x, y) => h[(y + S) % S * S + (x + S) % S]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; d[o] = clamp(128 + (H(x - 1, y) - H(x + 1, y)) * 90, 0, 255); d[o + 1] = clamp(128 + (H(x, y - 1) - H(x, y + 1)) * 90, 0, 255); d[o + 2] = H(x, y) * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return LKF.fine = t;
}

// ---------- How each stuff answers the light ----------
// The light code of three.js with our own answer in it. shade: what is done with the picture of the shadows (skin lets red through at their edge).
function faceLights(sh, pars, direct, shade) {
  const C = THREE.ShaderChunk, c = C.lights_physical_pars_fragment, i = c.indexOf('void RE_Direct_Physical('), j = c.indexOf('void RE_IndirectDiffuse_Physical'); if (i < 0 || j < 0) throw new Error('light code of three.js has changed');
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', c.slice(0, i) + pars + `\nvoid RE_Direct_Physical( const in IncidentLight directLight, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n${direct}\n}\n` + c.slice(j));
  if (shade) { let L = C.lights_fragment_begin, k = 0; L = L.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (get(?:Point)?Shadow\([^;]*?\)) : 1\.0;/g, (_, g) => { k++; return `{ float sh_ = ( directLight.visible && receiveShadow ) ? ${g} : 1.0; directLight.color *= ${shade}; }`; }); if (!k) throw new Error('light code of three.js has changed'); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', L); }
}
const FACE_BASIS = `
  vec3 fcTangent(vec3 N, vec2 uv, vec3 m, out vec3 T, out vec3 B) { // the frame of the picture on the surface
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a1 = cross(q1, N), a0 = cross(N, q0); T = a1 * s0.x + a0 * s1.x; B = a1 * s0.y + a0 * s1.y; float d = max(dot(T, T), dot(B, B)), k = d == 0.0 ? 0.0 : inversesqrt(d); T *= k; B *= k; return normalize(T * m.x + B * m.y + N * m.z); }`;
function faceSkin(F, lite) {
  const m = new THREE.MeshStandardMaterial({ map: F.pic.c, metalness: 0, roughness: 1, envMapIntensity: 1 }), u = { tN: { value: F.pic.n }, tM: { value: F.pic.m }, tF: { value: faceGrain() }, relief: { value: 1 }, blood: { value: new THREE.Vector3(...(F.skin.blood)) }, deep: { value: F.skin.deep }, oil: { value: F.skin.oil }, tone: { value: new THREE.Vector3(...F.skin.tone) }, wrinkle: { value: new THREE.Vector4() } }; m.shape = u; if (F.worn) m.defines = Object.assign({ WORN: '' }, m.defines); if (lite) m.defines = Object.assign({ LITE: '' }, m.defines);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute vec4 mark; varying vec4 vMark; varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMark = mark; vRest = position;');
    faceLights(sh, `
      vec3 fcSoft, fcMid; float fcThin, fcCurve, fcHollow;
      uniform vec3 blood, tone; uniform float deep, oil;
      float fcGloss(float a, float nh, float nl, float nv) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d) * 0.5 / max(mix(2.0 * nl * nv, nl + nv, a), 0.02); }`, `
      vec3 L = directLight.direction, V = geometry.viewDir, H = normalize(L + V); float nl = dot(geometry.normal, L), nv = saturate(dot(geometry.normal, V)), nh = saturate(dot(geometry.normal, H)), vh = saturate(dot(V, H));
      #ifdef LITE
      { vec3 w = blood * deep * 0.6; reflectedLight.directDiffuse += directLight.color * saturate((nl + w) / ((1.0 + w) * (1.0 + w))) * fcHollow * BRDF_Lambert(material.diffuseColor); reflectedLight.directSpecular += directLight.color * saturate(nl) * (0.028 + 0.5 * pow(1.0 - vh, 5.0)) * 0.8 * fcGloss(material.roughness * material.roughness, nh, saturate(nl), nv) * oil * fcHollow; return; }
      #endif
      // light goes under the skin: red furthest, so the edge of the shadow is wide and warm in red, narrow in blue; the more, the rounder the place
      vec3 w = blood * deep * (0.35 + fcCurve), n3 = vec3(dot(fcSoft, L), dot(fcMid, L), dot(mix(fcMid, geometry.normal, 0.7), L)), lit = saturate((n3 + w) / ((1.0 + w) * (1.0 + w)));
      float back = pow(saturate(dot(V, -normalize(L + fcSoft * 0.3))), 3.0) * fcThin;
      reflectedLight.directDiffuse += directLight.color * (lit * fcHollow + back * vec3(1.0, 0.24, 0.09) * 1.5 * deep) * BRDF_Lambert(material.diffuseColor);
      // two sheens on one another: a film of oil, and the rough skin below it
      float f = 0.028 + 0.5 * pow(1.0 - vh, 5.0), r = material.roughness, sp = (0.55 * fcGloss(r * r * 0.44, nh, saturate(nl), nv) * oil + 0.42 * fcGloss(min(1.0, r * r * 1.7), nh, saturate(nl), nv)); reflectedLight.directSpecular += directLight.color * vec3(0.90, 1.0, 1.12) * saturate(nl) * f * sp * fcHollow;`,
    'mix( vec3( sh_ ), pow( vec3( sh_ ), vec3( 0.55, 0.92, 1.12 ) ), 0.85 )');
    sh.fragmentShader = 'uniform sampler2D tN, tM, tF; uniform float relief; varying vec4 vMark; varying vec3 vRest;\n' + FACE_NOISE + sh.fragmentShader.replace('void main() {', FACE_BASIS + `\nvoid main() {\n float fcSky = vMark.x;\n#ifdef WORN\n fcSky = max(fcSky, 0.46 * smoothstep(0.225, 0.200, vRest.y)); // the shade of the shoulders, which are not here\n#endif\n`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n#ifdef WORN\n if (vRest.y < 0.178 && (vRest.z > 0.012 ? vRest.y < 0.143 - 0.35 * (vRest.z - 0.02) || vRest.y < 0.155 && abs(vRest.x + 0.006) > 0.030 + 1.4 * max(0.0, vRest.y - 0.108) : length(vec2(vRest.x / 0.0625, (vRest.z + 0.004) / 0.064)) > 1.0 || vRest.y < 0.112)) discard;\n#endif\n`)
      .replace('#include <roughnessmap_fragment>', 'vec4 fcM = texture2D(tM, vUv); float roughnessFactor = fcM.r; diffuseColor.rgb *= mix(tone, tone * vec3(1.45, 1.12, 1.08), smoothstep(0.25, 0.9, fcM.b));')
      .replace('#include <normal_fragment_maps>', `
        #ifdef LITE
        { vec3 T, B, mq = texture2D(tN, vUv).xyz * 2.0 - 1.0; normal = fcTangent(normal, vUv, normalize(mq), T, B); fcHollow = mix(0.45, 1.0, fcM.g) * mix(1.0, smoothstep(0.0, 0.22, fcSky), 0.85); }
        #else
        vec3 fcT, fcB, fcG = normal; vec3 mp = texture2D(tN, vUv).xyz * 2.0 - 1.0; mp.xy *= relief; mp = normalize(mp); float fcNear = smoothstep(1.7, 0.5, vViewPosition.z); vec3 gr = texture2D(tF, vUv * 34.0).xyz; // the finest grain is only there from close by
        vec3 mf = normalize(vec3(mp.xy + (gr.xy * 2.0 - 1.0) * 0.16 * fcNear, mp.z)); vec3 N1 = fcTangent(fcG, vUv, mf, fcT, fcB);
        fcSoft = normalize(mix(fcG, N1, 0.30)); fcMid = normalize(mix(fcG, N1, 0.72)); normal = N1;
        fcCurve = clamp(length(fwidth(fcG)) / max(length(fwidth(vViewPosition)), 1e-6) * 0.0085, 0.0, 1.0); fcThin = fcM.b; fcHollow = mix(0.45, 1.0, fcM.g) * mix(1.0, smoothstep(0.0, 0.22, fcSky), 0.85);
        #endif`)
      .replace('#include <aomap_fragment>', `
        #ifdef LITE
        { float ao = fcSky * mix(0.5, 1.0, fcM.g); reflectedLight.indirectDiffuse *= ao * 0.97; reflectedLight.indirectSpecular *= ao * 0.6; }
        #else
        { float ao = fcSky * mix(0.5, 1.0, fcM.g), nv = saturate(dot(normal, geometry.viewDir)); // what the surroundings give: less in hollows, and there warmer, because the light comes back from skin
          vec3 a3 = mix(vec3(ao), pow(vec3(ao), vec3(0.76, 0.94, 1.0)), 0.8); reflectedLight.indirectDiffuse *= a3 * 1.3; reflectedLight.indirectSpecular *= saturate(pow(nv + ao, 1.0 + ao) - 1.0 + ao) * 0.7 * smoothstep(0.0, 0.5, ao) * mix(0.55, 1.0, fcM.g);
          reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * pow(1.0 - nv, 3.5) * 0.5; } // down on the cheek: a little light along the edge
        #endif`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = vec3(0.028); material.specularF90 = 0.75;');
  };
  m.customProgramCacheKey = () => 'lookskin'; return m;
}
const FACE_NOISE = 'float fcRnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n';
// The eye: a ball with the bulge of the cornea on it. What one sees through the bulge is worked out for each point: light bends at the wet surface and meets the iris behind it.
function faceBall(ring, rows, near) { // near: how many of the rows lie on the cornea
  const RR = 0.0144957, pts = [], pos = [], idx = []; for (let j = 0; j <= rows; j++) { const t = j / rows, r = j < near ? 0.0072 * j / near : null; let x, z; if (r !== null) { const c = 0.0081 + Math.sqrt(Math.max(0, 0.0081 ** 2 - r * r)), s = Math.sqrt(RR * RR - r * r), d = c - s; x = r; z = s + 0.5 * (d + Math.sqrt(d * d + 1.6e-8)); } else { const a = Math.asin(0.0072 / RR) + (Math.PI * 0.62 - Math.asin(0.0072 / RR)) * (j - near) / (rows - near); x = Math.sin(a) * RR; z = Math.cos(a) * RR; } pts.push([x, z]); }
  for (const [x, z] of pts) for (let i = 0; i < ring; i++) { const a = i / ring * TAU; pos.push(Math.cos(a) * x, Math.sin(a) * x, z); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < ring; i++) { const a = j * ring + i, b = j * ring + (i + 1) % ring; idx.push(a, a + ring, b, b, a + ring, b + ring); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function faceEye(F, lid) {
  const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.07, envMapIntensity: 1.15 }), u = { tE: { value: F.pic.e }, lidUp: { value: new THREE.Vector4(0, 0.006, -30, 0) }, pupil: { value: 1 }, turn: { value: new THREE.Matrix3() }, side: { value: lid }, catchAt: { value: LKF.catchAt }, catchCol: { value: LKF.catchCol } }; m.shape = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vEye, vSee; varying vec3 vHead; uniform mat3 turn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEye = position * 1000.0; vHead = turn * vEye; vSee = transpose(mat3(modelMatrix)) * (cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz);');
    faceLights(sh, 'vec3 fcWhiteN; vec3 fcBowl; float fcIris, fcShade;', `
      vec3 L = directLight.direction; float nl = dot(geometry.normal, L), ws = saturate((dot(fcWhiteN, L) + 0.25) / 1.45), ir = 0.35 * saturate(nl + 0.3) + 0.95 * pow(saturate(dot(fcBowl, L)), 1.6); // the iris is a bowl: it is lit on the side away from the lamp
      reflectedLight.directDiffuse += directLight.color * mix(ws, ir, fcIris) * fcShade * BRDF_Lambert(material.diffuseColor);
      reflectedLight.directSpecular += directLight.color * saturate(nl) * BRDF_GGX(L, geometry.viewDir, geometry.normal, vec3(0.04), 1.0, 0.13) * mix(0.35, 1.0, fcShade);`);
    sh.fragmentShader = 'varying vec3 vEye, vSee, vHead; uniform sampler2D tE; uniform vec4 lidUp; uniform float pupil, side; uniform mat3 turn; uniform mat4 modelMatrix; uniform vec4 catchAt[2]; uniform vec3 catchCol[2];\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 eN = normalize(length(vEye.xy) < 6.9 && vEye.z > 0.0 ? mix(normalize(vEye - vec3(0.0, 0.0, 8.1)), normalize(vEye), smoothstep(5.3, 6.9, length(vEye.xy))) : vEye), eV = normalize(vSee), q = refract(-eV, eN, 0.75); float eT = (12.75 - vEye.z) / min(q.z, -0.05); vec2 hit = vEye.xy + q.xy * eT; float rp = length(vEye.xy), rh = length(hit) / 5.75;
        float inIris = vEye.z > 0.0 ? 1.0 - smoothstep(0.93, 1.09, rh * 0.55 + rp / 5.95 * 0.45) : 0.0; vec2 iu = hit / 5.75; float ph = 0.34 * pupil, rr = length(iu), rn = rr < ph ? rr / ph * 0.34 : 0.34 + (rr - ph) / max(1.0 - ph, 0.01) * 0.66; iu *= rn / max(rr, 1e-4); // the pupil opens and the fibres give way
        vec3 iris = texture2D(tE, vec2(0.25 + 0.2475 * clamp(iu.x, -1.0, 1.0), 0.5 + 0.495 * clamp(iu.y, -1.0, 1.0))).rgb, white = texture2D(tE, vec2(0.75 + 0.2475 * vEye.x / 14.6 * side, 0.5 + 0.495 * vEye.y / 14.6)).rgb;
        white *= mix(vec3(0.42, 0.36, 0.33), vec3(1.0), smoothstep(5.2, 7.2, rp)); // the white grows dark and bluish-brown towards the iris
        diffuseColor.rgb = mix(white, iris, inIris);
        float lx = vHead.x * side, ey = lidUp.x + lidUp.y * lx + lidUp.z * lx * lx, dU = ey - vHead.y; fcIris = inIris; fcShade = smoothstep(-0.3, 4.6, dU) * 0.86 + 0.14; fcShade *= 0.45 + 0.55 * smoothstep(13.0, 7.5, abs(vHead.x)); // the upper lid and the lashes throw a soft shade, the corners lie deep
        vec3 bw = normalize(vec3(-hit.xy * 0.16, 1.0));`)
      .replace('#include <normal_fragment_maps>', 'mat3 eM = mat3(viewMatrix) * mat3(modelMatrix); normal = normalize(eM * eN); fcWhiteN = normalize(eM * normalize(vEye)); fcBowl = normalize(eM * bw);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(vec3(fcShade), vec3(fcShade * 0.55), fcIris); reflectedLight.indirectSpecular *= mix(0.25, 1.0, fcShade); { vec3 rr = reflect(-normalize(vSee), normalize(mat3(modelMatrix) * eN)); float fr = 0.02 + 0.98 * pow(1.0 - saturate(dot(normalize(vSee), normalize(mat3(modelMatrix) * eN))), 5.0); for (int i = 0; i < 2; i++) { float d = dot(rr, catchAt[i].xyz), w = max(fwidth(d), 0.002); reflectedLight.directSpecular += catchCol[i] * fr * smoothstep(catchAt[i].w - w, catchAt[i].w + w, d); } }')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>');
    // these are set while the colour is made, before the light code names them
    sh.fragmentShader = sh.fragmentShader.replace('vec3 fcWhiteN; vec3 fcBowl; float fcIris, fcShade;', '').replace('varying vec3 vEye, vSee, vHead;', 'varying vec3 vEye, vSee, vHead; vec3 fcWhiteN, fcBowl; float fcIris, fcShade;');
  };
  m.customProgramCacheKey = () => 'lookeye'; return m;
}
function faceMouth(F) { // teeth, gums and tongue: wet, and dark the deeper they lie
  const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.28, envMapIntensity: 0.5, side: THREE.DoubleSide }), u = { open: { value: 0 }, teeth: { value: new THREE.Color(...F.teeth) } }; m.shape = u;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute vec4 mark; varying vec4 vMark;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMark = mark;');
    faceLights(sh, 'float fcDeep;', 'float nl = saturate((dot(geometry.normal, directLight.direction) + 0.2) / 1.2); reflectedLight.directDiffuse += directLight.color * nl * fcDeep * BRDF_Lambert(material.diffuseColor); reflectedLight.directSpecular += directLight.color * saturate(dot(geometry.normal, directLight.direction)) * fcDeep * BRDF_GGX(directLight.direction, geometry.viewDir, geometry.normal, vec3(0.04), 1.0, 0.32);');
    sh.fragmentShader = 'varying vec4 vMark; uniform float open; uniform vec3 teeth;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb = mix(mix(vec3(0.21, 0.055, 0.05), teeth, smoothstep(0.4, 0.6, vMark.x)), vec3(0.30, 0.085, 0.08), vMark.y);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fcDeep; reflectedLight.indirectSpecular *= fcDeep;').replace('#include <normal_fragment_maps>', 'fcDeep = pow(vMark.z, 1.5) * (0.12 + 0.75 * open);'); };
  m.customProgramCacheKey = () => 'lookmouth'; return m;
}
// Hair: light runs in bands across it. flow: which way it lies. kind 0: single hairs painted on strips (lashes, brows, down at the hairline), 1: plaits.
function faceHair(F, kind, o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ metalness: 0, roughness: 0.5, envMapIntensity: 0.6, side: THREE.DoubleSide }, kind !== 1 ? { transparent: true, depthWrite: false, alphaMap: null } : {}, o.mat || {})), u = { tH: { value: o.pic || null }, hue: { value: new THREE.Color(...(o.color || F.hair)) }, thick: { value: o.thick ?? 1 }, shine: { value: o.shine ?? 1 } }; m.shape = u; m.defines = Object.assign({ STANDARD: '' }, kind === 1 ? { PLAIT: '' } : kind === 2 ? { STRIP: '', GREY: '' } : { STRIP: '' });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = '#ifdef PLAIT\nattribute vec3 flow; attribute vec4 mark; varying vec3 vFlow; varying vec4 vMark;\n#endif\nvarying vec2 vHv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHv = uv;\n#ifdef PLAIT\n vMark = mark;\n#endif').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n#ifdef PLAIT\n vec3 fl = flow;\n#ifdef USE_SKINNING\n fl = (mat3(skinMatrix) * fl);\n#endif\n vFlow = normalMatrix * fl;\n#endif');
    faceLights(sh, 'vec3 fcFlow; float fcOcc, fcVar; uniform float shine;', `
      vec3 L = directLight.direction, H = normalize(L + geometry.viewDir); float nl = dot(geometry.normal, L), wrap = saturate((nl + 0.3) / 1.3), t1 = dot(normalize(fcFlow + geometry.normal * (0.10 + 0.10 * fcVar)), H), t2 = dot(normalize(fcFlow - geometry.normal * (0.16 - 0.12 * fcVar)), H), s1 = pow(sqrt(max(0.0, 1.0 - t1 * t1)), 95.0), s2 = pow(sqrt(max(0.0, 1.0 - t2 * t2)), 22.0), tl = dot(fcFlow, L);
      reflectedLight.directDiffuse += directLight.color * wrap * wrap * fcOcc * BRDF_Lambert(material.diffuseColor) * (0.5 + 0.5 * sqrt(max(0.0, 1.0 - tl * tl)));
      reflectedLight.directSpecular += directLight.color * saturate(nl + 0.12) * fcOcc * shine * (vec3(0.075) * s1 + (material.diffuseColor * 0.9 + 0.022) * s2);`);
    sh.fragmentShader = 'varying vec2 vHv; uniform sampler2D tH; uniform vec3 hue; uniform float thick;\n#ifdef PLAIT\nvarying vec3 vFlow; varying vec4 vMark;\n#endif\n' + FACE_NOISE + sh.fragmentShader.replace('void main() {', FACE_BASIS + '\nvoid main() {')
      .replace('#include <map_fragment>', `diffuseColor.rgb = hue;
        #ifdef STRIP
          diffuseColor.a = clamp(texture2D(tH, vHv).r * thick, 0.0, 1.0); if (diffuseColor.a < 0.012) discard;
          #ifdef GREY
            diffuseColor.rgb *= 0.25 + 1.75 * texture2D(tH, vHv).g; // white hairs and dark ones side by side
          #endif
        #else
          vec4 pl = texture2D(tH, vHv); // rg: slope, b: which way the hairs of this strand run, a: how deep it lies
          diffuseColor.rgb *= 0.55 + 0.75 * pl.a;
        #endif`)
      .replace('#include <normal_fragment_maps>', `
        #ifdef STRIP
          { vec3 T, B; fcTangent(normal, vHv, vec3(0.0, 0.0, 1.0), T, B); fcFlow = normalize(B + 1e-5); fcOcc = 1.0; fcVar = fcRnd(floor(vHv * vec2(180.0, 3.0))); }
        #else
          { vec3 T, B, f = normalize(vFlow), c = normalize(cross(normal, f)); vec2 s = pl.rg * 2.0 - 1.0; float z = sqrt(max(0.05, 1.0 - dot(s, s))), an = (pl.b * 2.0 - 1.0) * 1.35; vec3 N0 = normal; normal = normalize(c * s.x + f * s.y + N0 * z); fcFlow = normalize(f * cos(an) + c * sin(an)); fcFlow = normalize(fcFlow - normal * dot(fcFlow, normal)); fcOcc = pl.a * vMark.x; fcVar = fcRnd(floor(vec2(vHv.x * 90.0 + vHv.y * 40.0 * sin(an), vHv.y))); normal = normalize(normal + (fcVar - 0.5) * 0.35 * cross(fcFlow, normal)); }
        #endif`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fcOcc; { vec3 r = geometry.viewDir; float tv = dot(fcFlow, r); reflectedLight.indirectSpecular *= 0.62 * fcOcc * fcOcc * sqrt(max(0.0, 1.0 - tv * tv)); }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = vec3(0.03);');
  };
  m.customProgramCacheKey = () => 'lookhair' + kind; return m;
}

// Clothes. mark: how much sky, how near a seam (0 on it), which stuff (eighths; 0 to 2: the jacket, 3: the top under it, 4: trousers, 5: hands, 6: shoes).
function faceCloth(F, under) { // under: the top in the opening of the jacket
  const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.5, side: THREE.DoubleSide }), u = { outer: { value: new THREE.Color(0.020, 0.027, 0.043) }, inner: { value: under ? new THREE.Color(...(F.worn && F.worn.top || [0.022, 0.046, 0.046])) : new THREE.Color(0.115, 0.165, 0.135) }, lower: { value: new THREE.Color(0.105, 0.108, 0.110) } }; m.shape = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute vec4 mark; varying vec4 vMark; varying vec3 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMark = mark; vAt = position;');
    faceLights(sh, 'float fcOcc, fcKnit;', 'vec3 L = directLight.direction; float nl = dot(geometry.normal, L), w = saturate((nl + 0.12) / 1.12), a = smoothstep(0.0, 0.35, fcOcc); reflectedLight.directDiffuse += directLight.color * w * a * BRDF_Lambert(material.diffuseColor); reflectedLight.directSpecular += directLight.color * saturate(nl) * a * BRDF_GGX(L, geometry.viewDir, geometry.normal, vec3(0.04), 1.0, material.roughness) * mix(1.0, 0.25, fcKnit);');
    sh.fragmentShader = (m.under ? '#define UNDER\n' : '') + 'varying vec4 vMark; varying vec3 vAt; uniform vec3 outer, inner, lower;\n' + FACE_NOISE + `
      float cn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 a = vec4(0.0, 57.0, 113.0, 170.0) + dot(i, vec3(1.0, 57.0, 113.0)); vec4 h = fract(sin(a) * 43758.5453), k = fract(sin(a + 1.0) * 43758.5453); vec4 x = mix(h, k, f.x); return mix(mix(x.x, x.y, f.y), mix(x.z, x.w, f.y), f.z); }\n` + sh.fragmentShader
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n#ifdef UNDER\n if (vAt.y > fcLine || abs(vAt.x - 0.001) > 0.013 + 0.44 * max(0.0, vAt.y - 0.080) + 1.4 * max(0.0, vAt.y - 0.108)) discard;\n#endif\n')
      .replace('#include <map_fragment>', ' float kd = vMark.z * 8.0; fcKnit = smoothstep(2.4, 2.6, kd); float seam = vMark.y, fcLine = 0.150 - 0.35 * (vAt.z - 0.02); vec3 stuff = kd < 3.5 ? inner * mix(0.66, 1.0, smoothstep(0.0075, 0.0085, fcLine - vAt.y)) : kd < 4.5 ? vec3(0.040, 0.048, 0.042) : kd < 5.5 ? vec3(0.125, 0.060, 0.038) : vec3(0.05, 0.05, 0.052); vec3 shell = mix(outer, lower, smoothstep(0.2, 0.3, vMark.w)); float zip = smoothstep(0.7, 0.8, vMark.w) * step(kd, 0.5); shell = mix(shell, vec3(0.012), zip); diffuseColor.rgb = mix(shell * (0.90 + 0.2 * cn3(vAt * 60.0)) * mix(0.62, 1.0, smoothstep(0.05, 0.4, seam)), stuff * (0.92 + 0.16 * cn3(vAt * 45.0)), fcKnit); fcOcc = vMark.x;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.52 + 0.10 * cn3(vAt * 130.0), 0.9, fcKnit);')
      .replace('#include <normal_fragment_maps>', `
        { float near = smoothstep(3.2, 1.0, vViewPosition.z), h = mix((abs(cn3(vAt * vec3(150.0, 95.0, 150.0)) - 0.5) + 0.5 * abs(cn3(vAt * 330.0) - 0.5)) * 0.00042 * (1.25 - 0.6 * seam), sin(vAt.x * 3600.0) * 0.00003, fcKnit) * near;
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - gr); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fcOcc; reflectedLight.indirectSpecular *= fcOcc * mix(1.0, 0.3, fcKnit); { float e = pow(1.0 - saturate(dot(normal, geometry.viewDir)), 3.0); reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * e * mix(0.6, 1.6, fcKnit); }');
    sh.fragmentShader = sh.fragmentShader.replace('float fcOcc, fcKnit;', '').replace('varying vec3 vAt;', 'varying vec3 vAt; float fcOcc, fcKnit;');
  };
  m.under = under; m.customProgramCacheKey = () => 'lookcloth' + (under ? 'u' : ''); return m;
}

// ---------- Hair ----------
// Rows of plaits lie on the head (extra.rows: middle line, normal, half width) and end in a knot. The file has only the lines; what is woven round them is made here.
const PLAIT = { p: 0.62, a: 0.70, lobe(u, v) { // one stretch of a plait from above, u across (-0.5 to 0.5), v along (0 to 1, comes back): height and which strand
  let best = -1, side = 0, A = 0, C = 0; for (const s of [-1, 1]) for (let k = -1; k < 3; k++) { const x = u - s * 0.215, y = (v - (s < 0 ? 0.25 : 0.75) - k + 1) * this.p, ca = Math.cos(this.a), sa = Math.sin(this.a), al = y * ca - x * s * sa, ac = x * s * ca + y * sa, d = (al / 0.46) ** 2 + (ac / 0.215) ** 2; if (d >= 1) continue; const h = Math.sqrt(1 - d) * 0.86 - 0.16 * al / 0.46 + 0.14; if (h > best) { best = h; side = s; A = al; C = ac; } } return [Math.max(0, best), side, A, C]; } };
function facePlaitPic() {
  if (LKF.plait) return LKF.plait; const W = 192, H = 128, h = new Float32Array(W * H), an = new Float32Array(W * H), r = seededRandom(9), lines = Array.from({ length: 64 }, () => r()); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [q, s, A, C] = PLAIT.lobe((x + 0.5) / W - 0.5, (y + 0.5) / H), f = (C / 0.215 * 0.5 + 0.5) * 30 + Math.sin(A * 14) * 0.8, i = Math.floor(f), t = f - i, n = lines[(i + 64) & 63] * (1 - t) + lines[(i + 65) & 63] * t; h[y * W + x] = q ? q + (n - 0.5) * 0.16 : 0; an[y * W + x] = s ? -s * (PLAIT.a - A * 0.9) : 0; }
  const d = new Uint8Array(W * H * 4), g = (x, y) => h[(y + H) % H * W + clamp(x, 0, W - 1)]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, sx = (g(x - 1, y) - g(x + 1, y)) * W / 2 * 0.17, sy = (g(x, y - 1) - g(x, y + 1)) * H / 2 / PLAIT.p * 0.17, l = 1 / Math.hypot(sx, sy, 1); d[o] = 128 + 127 * sx * l; d[o + 1] = 128 + 127 * sy * l; d[o + 2] = clamp(128 + an[y * W + x] / 1.35 * 127, 0, 255); d[o + 3] = 255 * clamp(g(x, y) * 1.25, 0.04, 1); }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return LKF.plait = t;
}
// curve: { p, n, w }, half: how far round (radians), out: arrays to fill. lite: fewer points.
function facePlait(curve, half, out, o = {}) {
  const P = curve.p.map(q => new THREE.Vector3(...q)), N = curve.n.map(q => new THREE.Vector3(...q)), C = new THREE.CatmullRomCurve3(P), L = C.getLength(), across = [5, 7, 9][o.fine], wAt = f => { const x = f * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)); return curve.w[i] + (curve.w[i + 1] - curve.w[i]) * (x - i); };
  const T = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Vector3(), n = new THREE.Vector3(), max = o.max || 0.0062, v3 = new THREE.Vector3(); let s = 0, v = o.v0 || 0, row = 0, base = out.pos.length / 3, last = null; C.arcLengthDivisions = 400;
  while (s <= L) {
    const f = s / L, x = C.getUtoTmapping(f) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(x)); C.getPointAt(f, Q); C.getTangentAt(f, T); n.copy(N[i]).lerp(N[i + 1], x - i).normalize(); T.addScaledVector(n, -T.dot(n)).normalize(); S.crossVectors(n, T);
    const grow = o.whole ? 1 : smoothstep3(0, 0.028, s), end = o.whole ? smoothstep3(0, 0.02, L - s) * 0.6 + 0.4 : 1, w = Math.min(wAt(x / (P.length - 1)) * 0.88, max) * (0.30 + 0.70 * grow) * end, tall = w * (o.whole ? 1 : 0.80), step = w * 2 * PLAIT.p / [1, 2, 4][o.fine];
    for (let k = 0; k < across; k++) { const u = k / (across - 1) - 0.5, a = u * 2 * half, h = o.fine < 2 ? 0.62 : PLAIT.lobe(u, v - Math.floor(v))[0], r = 0.80 + 0.27 * h, cx = Math.sin(a) * w * r, cy = Math.cos(a) * tall * r - (o.whole ? 0 : 0.0010 + (1 - grow) * 0.0012); v3.copy(Q).addScaledVector(S, cx).addScaledVector(n, cy); out.pos.push(v3.x, v3.y, v3.z); v3.copy(S).multiplyScalar(Math.sin(a) / w).addScaledVector(n, Math.cos(a) / tall).normalize(); out.nor.push(v3.x, v3.y, v3.z); out.flow.push(T.x, T.y, T.z); out.uv.push(u + 0.5, v); out.mark.push(o.whole ? 0.9 : 0.34 + 0.66 * smoothstep3(-0.1, 0.75, Math.cos(a)), 1, 1, 1); }
    if (row) for (let k = 0; k < across - 1; k++) { const a = base + (row - 1) * across + k, b = a + across; out.idx.push(a, a + 1, b, b, a + 1, b + 1); } row++; if (s >= L) break; s = Math.min(L, s + step); v += step / (w * 2 * PLAIT.p);
  }
}
const smoothstep3 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function facePaint(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'round'; draw(x, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function facePlaitGeo(o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(o.flow, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); g.setAttribute('mark', new THREE.Float32BufferAttribute(o.mark, 4)); g.setIndex(o.idx); return g; }
// Plaits that hang: each is a cord, thrown from the knot over a shoulder and left to fall until it lies still on the jacket. Once, while the room is built.
const PLAIT_FALL = [ // side (+ her left), where it goes over the shoulder, how far in front it ends, length
  [1, 0, 0.100, 0.50], [1, 1, 0.082, 0.47], [1, 2, 0.116, 0.44], [-1, 0, 0.098, 0.49], [-1, 1, 0.114, 0.45], [0, -0.040, 0, 0.40], [0, -0.016, 0, 0.43], [0, 0.012, 0, 0.42], [0, 0.038, 0, 0.39]];
function faceFall(cords, fine) {
  const o = { pos: [], nor: [], flow: [], uv: [], mark: [], idx: [] }; for (const q of cords) facePlait(q.c, Math.PI, o, { whole: true, fine, v0: q.v, max: 0.0090 });
  const geo = facePlaitGeo(o), n = o.pos.length / 3, bi = new Uint8Array(n * 4), bw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = smoothstep3(0.150, 0.275, o.pos[i * 3 + 1]); bi[i * 4] = 2; bi[i * 4 + 1] = 0; bw[i * 4] = w; bw[i * 4 + 1] = 1 - w; } geo.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4)); return geo;
}
function faceHang(P, D, api) {
  const g = P.group, B = P.body.s, K = D.extra.knot, V = new THREE.Vector3(), r = seededRandom(31), M = new THREE.Matrix4(), cell = 0.024, grid = new Map(), pts = [], key = (x, y, z) => (Math.floor(x / cell) + 64) * 16384 + (Math.floor(y / cell) + 64) * 128 + Math.floor(z / cell) + 64;
  P.stand(0, 0); P.all.updateMatrixWorld(true); M.copy(g.matrixWorld).invert();
  const solid = (n, at, idx, lift) => { const q = new Float32Array(n * 3), nr = new Float32Array(n * 3), used = new Uint8Array(n); for (const i of idx) used[i] = 1; for (let i = 0; i < n; i++) if (used[i]) { at(i, V); q[i * 3] = V.x; q[i * 3 + 1] = V.y; q[i * 3 + 2] = V.z; }
    for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], wx = q[c] - q[a], wy = q[c + 1] - q[a + 1], wz = q[c + 2] - q[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const k of [a, b, c]) { nr[k] += x; nr[k + 1] += y; nr[k + 2] += z; } }
    for (let i = 0; i < n; i++) { const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2], l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]); if (!used[i] || !l || Math.abs(x) > 0.24 || y < -0.24) continue; const k = key(x, y, z), p = [x, y, z, nr[i * 3] / l, nr[i * 3 + 1] / l, nr[i * 3 + 2] / l, lift]; pts.push(p); (grid.get(k) || grid.set(k, []).get(k)).push(p); } };
  { const p = B.geometry.attributes.position, pt = B.geometry.attributes.part, idx = B.geometry.index.array; solid(p.count, (i, v) => { v.fromBufferAttribute(p, i); B.boneTransform(i, v); v.applyMatrix4(B.matrixWorld).applyMatrix4(M); }, [...idx].filter((_, t) => { const q = t - t % 3; return pt.getW(idx[q]) < 0.5 && pt.getW(idx[q + 1]) < 0.5 && pt.getW(idx[q + 2]) < 0.5; }), 0.0068); const s = P.mesh.skin.geometry; solid(s.attributes.position.count, (i, v) => v.fromBufferAttribute(s.attributes.position, i), s.index.array, 0.0085); }
  const hit = [0, 0, 0, 0], near = p => { let w = 0, x = 0, y = 0, z = 0, sd = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const L = grid.get(key(p[0] + i * cell, p[1] + j * cell, p[2] + k * cell)); if (L) for (const q of L) { const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > cell * cell) continue; const f = 1 / (d2 * d2 + 1e-12); w += f; x += q[3] * f; y += q[4] * f; z += q[5] * f; sd += (dx * q[3] + dy * q[4] + dz * q[5] - q[6]) * f; } } if (!w) return false; const l = Math.hypot(x, y, z) || 1; hit[0] = x / l; hit[1] = y / l; hit[2] = z / l; hit[3] = sd / w; return true; };
  const N = 44, cords = PLAIT_FALL.map(([side, a, x, len], c) => { const k = K.p, C = side ? [[k[0] + side * 0.016, k[1] - 0.012, k[2] - 0.010], [side * 0.046, 0.292, -0.094], [side * 0.082, 0.245, -0.074], [side * (0.104 + 0.004 * a), 0.196, -0.040], [side * (0.116 + 0.006 * a), 0.168, 0.004 - 0.012 * a], [side * (x + 0.012), 0.105, 0.080], [side * x, 0.030, 0.135], [side * (x - 0.004), -0.10, 0.165]] : [[k[0] + a * 0.35, k[1] - 0.018, k[2] - 0.010], [a * 0.8, 0.285, -0.106], [a * 1.3, 0.21, -0.112], [a * 1.7, 0.12, -0.135], [a * 1.8, -0.10, -0.150]]; const cv = new THREE.CatmullRomCurve3(C.map(q => new THREE.Vector3(...q))), L = cv.getLength(), q = { p: [], o: [], d: len / (N - 1) }; for (let i = 0; i < N; i++) { cv.getPointAt(Math.min(1, i * q.d / L), V); q.p.push([V.x, V.y, V.z]); q.o.push([V.x, V.y, V.z]); } return q; });
  for (let it = 0; it < 230; it++) {
    for (const q of cords) { for (let i = 1; i < N; i++) { const p = q.p[i], o = q.o[i]; for (let k = 0; k < 3; k++) { const v = (p[k] - o[k]) * 0.90; o[k] = p[k]; p[k] += v; } p[1] -= 0.00010; }
      for (let n = 0; n < 5; n++) { for (let i = 1; i < N; i++) { const a = q.p[i - 1], b = q.p[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-6, f = (l - q.d) / l * (i === 1 ? 1 : 0.5); b[0] -= dx * f; b[1] -= dy * f; b[2] -= dz * f; if (i > 1) { a[0] += dx * f; a[1] += dy * f; a[2] += dz * f; } } for (let i = 1; i < N - 1; i++) for (let k = 0; k < 3; k++) q.p[i][k] += ((q.p[i - 1][k] + q.p[i + 1][k]) / 2 - q.p[i][k]) * 0.16; } }
    for (let a = 0; a < cords.length; a++) for (let b = a + 1; b < cords.length; b++) for (let i = 3; i < N; i++) for (let j = Math.max(3, i - 7); j < Math.min(N, i + 8); j++) { const p = cords[a].p[i], q = cords[b].p[j], dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], d = Math.hypot(dx, dy, dz); if (d < 0.0132 && d > 1e-6) { const f = (0.0132 - d) / d * 0.4; p[0] += dx * f; p[1] += dy * f; p[2] += dz * f; q[0] -= dx * f; q[1] -= dy * f; q[2] -= dz * f; } }
    for (const q of cords) for (let i = 2; i < N; i++) { const p = q.p[i]; if (near(p) && hit[3] < 0) { for (let k = 0; k < 3; k++) { p[k] -= hit[k] * hit[3]; q.o[i][k] = p[k] - (p[k] - q.o[i][k]) * 0.25; } } }
  }
  for (const q of cords) { let n = q.p.map(p => { const out = [p[0], 0, p[2] + 0.02], l = Math.hypot(...out) || 1; if (near(p) && hit[3] < 0.012) return [hit[0], hit[1], hit[2]]; return out.map(v => v / l); }); for (let t = 0; t < 6; t++) n = n.map((v, i) => { const a = n[Math.max(0, i - 1)], b = n[Math.min(N - 1, i + 1)]; return [0, 1, 2].map(k => (a[k] + 2 * v[k] + b[k]) / 4); }); const w = 0.0064 + 0.0010 * r(); q.c = { p: q.p, n, w: q.p.map((_, i) => w / 0.88 * (1 - 0.30 * (i / N) ** 2)) }; q.v = r(); }
  P.cords = cords; const geo = faceFall(cords, faceFine(api));
  const m = new THREE.SkinnedMesh(geo, P.mesh.plaits.material); m.bind(P.mesh.skin.skeleton, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); P.mesh.hang = m;
}
const faceFine = api => (api.level === 'high' ? 2 : api.lite ? 0 : 1); // how finely the plaits are cut: on Balanced and Light the picture alone draws the weave
function faceRows(D, fine) {
  const X = D.extra, o = { pos: [], nor: [], flow: [], uv: [], mark: [], idx: [] }, h = D.joints.head, r = seededRandom(5); X.rows.forEach((q, i) => facePlait(q, 1.72, o, { fine, v0: r(), max: 0.0070 + 0.0007 * r() }));
  { // the knot: what is left of the plaits, wound round itself
    const c = new THREE.Vector3(...X.knot.p), n = new THREE.Vector3(...X.knot.n), a = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), b = new THREE.Vector3().crossVectors(n, a), q = { p: [], n: [], w: [] }, K = 70, turns = 2.7; for (let k = 0; k <= K; k++) { const f = k / K, an = f * turns * TAU + 0.6, R_ = 0.026 - 0.021 * f ** 0.9, up = 0.004 + 0.018 * Math.sin(f * 1.45) + 0.0012 * Math.sin(an * 2.3), p = c.clone().addScaledVector(a, Math.cos(an) * R_).addScaledVector(b, Math.sin(an) * R_ * 0.94).addScaledVector(n, up), m = a.clone().multiplyScalar(Math.cos(an) * (1 - f * 0.7)).addScaledVector(b, Math.sin(an) * (1 - f * 0.7)).addScaledVector(n, 0.55 + f).normalize(); q.p.push(p.toArray()); q.n.push(m.toArray()); q.w.push(0.0098); } facePlait(q, Math.PI, o, { whole: true, fine, max: 0.0092 });
  }
  const g = facePlaitGeo(o); g.translate(-h[0], -h[1], -h[2]); return g;
}
function facePlaits(P, D, api) {
  const X = D.extra, h = D.joints.head, m = new THREE.Mesh(faceRows(D, faceFine(api)), faceHair(P.F, 1, { pic: facePlaitPic(), shine: 1.9 })); m.receiveShadow = true; /* they lie on the head, which throws the shade */ m.frustumCulled = false; P.bones.head.add(m); P.mesh.plaits = m;
  // the small hairs along the edge, laid back by hand and already loose again after a night
  const E = X.line, edge = facePaint(1024, 128, (x, W, H) => { const q = seededRandom(23); for (let i = 0; i < 560; i++) { let a = q() * W, b = H * (0.10 + 0.62 * q() ** 0.7), len = 30 + 70 * q(), an = Math.PI / 2 + (q() - 0.5) * 1.1, bend = (q() - 0.5) * 0.05; x.globalAlpha = 0.45 + 0.55 * q(); x.lineWidth = 0.8 + 0.8 * q(); for (const dx of [0, W, -W]) { let X_ = a + dx, Y = b, t = an; x.beginPath(); x.moveTo(X_, H - (H - Y)); for (let k = 0; k < 14; k++) { t += bend; X_ += Math.cos(t) * len / 14; Y += Math.sin(t) * len / 14; x.lineTo(X_, Y); } x.stroke(); } } });
  const pos = [], nor = [], uv = [], idx = [], n = E.p.length, rows = 5; let arc = 0; for (let lay = 0; lay < 2; lay++) { const s0 = pos.length / 3; arc = 0; for (let i = 0; i < n; i++) { const p = E.p[i], q = E.p[Math.max(0, i - 1)], nn = E.n[i], d = E.d[i]; arc += Math.min(0.02, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); for (let k = 0; k < rows; k++) { const v = k / (rows - 1), t = -0.0045 + 0.0175 * v, up = 0.0004 + 0.0007 * lay + 0.0016 * v * v - t * t / 0.17; pos.push(p[0] + d[0] * t + nn[0] * up, p[1] + d[1] * t + nn[1] * up, p[2] + d[2] * t + nn[2] * up); nor.push(...nn); uv.push(arc / 0.075 + lay * 0.37, 1 - v); } if (i) for (let k = 0; k < rows - 1; k++) { const a = s0 + (i - 1) * rows + k, b = a + rows; idx.push(a, b, a + 1, a + 1, b, b + 1); } } }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); e.setIndex(idx); e.translate(-h[0], -h[1], -h[2]); const em = new THREE.Mesh(e, faceHair(P.F, 0, { pic: edge, thick: 0.95, shine: 0.05, mat: { envMapIntensity: 0.08 } })); em.renderOrder = 3; em.frustumCulled = false; em.receiveShadow = true; P.bones.head.add(em); P.mesh.edge = em;
  { // and some that no hand has laid back: single short hairs that stand off along the edge, most of them at the temples
    const q = seededRandom(57), o = { pos: [], nor: [], uv: [], idx: [] }, A = new THREE.Vector3(), N = new THREE.Vector3(), D_ = new THREE.Vector3(), T = new THREE.Vector3(), C = new THREE.Vector3(), F_ = new THREE.Vector3(), pic = facePaint(512, 128, (x, W_, H_) => { const q = seededRandom(9); for (let k = 0; k < 8; k++) for (let i = 0; i < 2 + (k & 1); i++) { let X_ = (k + 0.3 + 0.4 * q()) * W_ / 8, Y = 1, t = Math.PI / 2 + (q() - 0.5) * 0.5, b = (q() - 0.5) * 0.09; const n = 24, len = H_ * (0.65 + 0.33 * q()); for (let j = 0; j < n; j++) { t += b; const a = X_, c = Y; X_ += Math.cos(t) * len / n * 0.55; Y += Math.sin(t) * len / n; x.globalAlpha = 0.95 - 0.5 * j / n; x.lineWidth = 1.5 - 0.9 * j / n; x.beginPath(); x.moveTo(a, c); x.lineTo(X_, Y); x.stroke(); } } });
    const n = E.p.length; for (let c = 0; c < 230; c++) { const i = Math.floor(q() * n); A.set(...E.p[i]); if (A.z < 0.0 || A.y < 0.285) continue; N.set(...E.n[i]); D_.set(...E.d[i]); T.crossVectors(N, D_).normalize(); const side = Math.abs(A.x) > 0.05 ? 1 : 0.6, len = (0.007 + 0.011 * q() * q()) * side, w = 0.0022, lay = 0.25 + 0.9 * q(), lean = (q() - 0.5) * 1.6, curl = 0.5 + q() * 1.4, b0 = o.pos.length / 3, k0 = Math.floor(q() * 8) / 8; C.copy(A).addScaledVector(D_, 0.0015 + 0.006 * q()).addScaledVector(T, (q() - 0.5) * 0.004).addScaledVector(N, 0.0006);
      for (let j = 0; j <= 5; j++) { const v = j / 5, an = lay * (1 - v * curl * 0.7); F_.copy(D_).multiplyScalar(-Math.cos(an) * (1 - 0.9 * v)).addScaledVector(N, Math.sin(an) + 0.15).addScaledVector(T, lean * (0.4 + v)).normalize(); if (j) C.addScaledVector(F_, len / 5); for (const e of [-1, 1]) { o.pos.push(C.x + T.x * w * e, C.y + T.y * w * e, C.z + T.z * w * e); o.nor.push(N.x, N.y, N.z); o.uv.push(k0 + (0.5 + e * 0.5) / 8, 1 - v); } if (j) o.idx.push(b0 + j * 2 - 2, b0 + j * 2 - 1, b0 + j * 2 + 1, b0 + j * 2 - 2, b0 + j * 2 + 1, b0 + j * 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); g.setIndex(o.idx); g.translate(-h[0], -h[1], -h[2]); const m = new THREE.Mesh(g, faceHair(P.F, 0, { pic, thick: 0.85, shine: 0.25, mat: { envMapIntensity: 0.15 } })); m.renderOrder = 4; m.frustumCulled = false; P.bones.head.add(m); P.mesh.loose = m;
  }
}

// ---------- Putting somebody together ----------
const FACE_WHO = {
  awa: { file: 'assets/look-face-awa.js', up: 1.25, worn: { size: 0.985, at: [0, 0.092, 0.012], lean: -0.10 }, skin: { tone: [0.57, 0.565, 0.53], blood: [0.34, 0.17, 0.12], deep: 0.62, oil: 0.42 }, hair: [0.030, 0.023, 0.019], teeth: [0.62, 0.55, 0.44] },
  // the proof that the way of making her makes others too: a man past sixty; look.html#room=face&who=man
  man: { file: 'assets/look-face-man.js', up: 1.25, worn: { size: 0.985, at: [0, 0.092, 0.012], lean: 0.13, down: 0.075, top: [0.018, 0.019, 0.021], neck: 1.12 }, skin: { tone: [0.56, 0.55, 0.54], blood: [0.48, 0.16, 0.10], deep: 0.85, oil: 0.5 }, hair: [0.20, 0.19, 0.18], brow: [0.12, 0.11, 0.10], lash: [0.05, 0.04, 0.035], teeth: [0.55, 0.47, 0.34],
    body: { look: { figure: 'man', face: 'c', body: 'strong', skin: '#c39a80', hair: 'none', suit: 'jacket', outfit: '#3a3f3a', second: '#33363c', pants: '#2b2e35', headgear: 'none', shoes: 'boots', with: ['unbelted'], temper: 'tired', old: true } } },
};
async function faceMake(name, api) {
  const W = FACE_WHO[name]; await api.load(W.file); const D = LOOK_FACE[name], buf = faceBytes(D.bin), F = Object.assign({ pic: {} }, W); for (const k in D.pics) F.pic[k] = facePic(D.pics[k], k === 'c' || k === 'e' || /^c_/.test(k), { repeat: k === 'plait' || /^t_/.test(k) }); await Promise.all(Object.values(F.pic).map(t => t.ready));
  const names = Object.keys(D.parts.skin.morph), g = new THREE.Group(), J = D.joints, B = {}, bone = (n, p, up) => { const b = B[n] = new THREE.Bone(), o = up ? up.at : [0, 0, 0]; b.at = p; b.name = n; b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); b.home = b.position.clone(); (up || g).add(b); return b; };
  const list = D.bones || [['chest', [0, 0.02, -0.01], null], ['neck', J.neck, 'chest'], ['head', J.head, 'neck']]; for (const [n, p, up] of list) bone(n, p, up ? B[up] : null); g.updateMatrixWorld(true); const sk = new THREE.Skeleton(list.map(b => B[b[0]])), infl = new Array(names.length).fill(0), P = { name, group: g, joints: J, bones: B, names, infl, F, mesh: {}, shape: {} };
  const add = (k, mat, o = {}) => { if (!D.parts[k]) return null; const s = new THREE.SkinnedMesh(facePart(buf, D.parts[k], names), mat); if (D.parts[k].morph) { s.morphTargetInfluences = infl; s.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i])); } s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = o.cast !== false; s.receiveShadow = o.receive !== false; if (s.castShadow && s.morphTargetInfluences) s.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); /* its own, so that the shade moves with the face */ s.renderOrder = o.order || 0; g.add(s); P.mesh[k] = s; return s; };
  add('skin', faceSkin(F)); add('mouth', faceMouth(F), { cast: false });
  add('brow', faceHair(F, 0, { pic: F.pic.brow, thick: 1.1, shine: 0.06, mat: { envMapIntensity: 0.06 }, color: W.brow || [0.014, 0.010, 0.008] }), { cast: false, order: 2 }); add('lash', faceHair(F, 0, { pic: F.pic.lash, thick: 1.5, shine: 0.05, color: W.lash || [0.008, 0.006, 0.005] }), { cast: false, order: 4 });
  add('hair', faceHair(F, 2, { pic: F.pic.hair, thick: 1.25, shine: 0.55 }), { order: 3 }); add('wet', new THREE.MeshStandardMaterial({ color: 0, roughness: 0.10, metalness: 0, envMapIntensity: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { cast: false, order: 3 }); if (!W.worn) add('cloth', faceCloth(F)); if (D.extra && D.extra.rows) facePlaits(P, D, api);
  LKF.balls = LKF.balls || [faceBall(56, 46, 26), faceBall(20, 16, 8)]; const ball = LKF.balls[0]; P.eyes = ['eyeL', 'eyeR'].map((k, i) => { const e = new THREE.Mesh(ball, faceEye(F, i ? -1 : 1)); e.position.set(J[k][0] - J.head[0], J[k][1] - J.head[1], J[k][2] - J.head[2]); e.userData.z = e.position.z; e.receiveShadow = true; e.frustumCulled = false; B.head.add(e); return e; });
  P.lids = D.extra && D.extra.lids; const at = Object.fromEntries(names.map((n, i) => [n, i])); P.put = (n, v) => { if (at[n] !== undefined) infl[at[n]] = v; }; P.get = n => infl[at[n]] || 0;
  g.position.y = W.up; const all = new THREE.Group(); all.add(g); P.all = all; if (W.worn) { faceWear(P, W.body || STRANDED.folk[name], W.worn); if (P.mesh.plaits) faceHang(P, D, api); } P.level = (fine, step) => {
    // How much of her is drawn. q 0: everything (Beautiful). 1: a thinner net, coarser plaits (Balanced). 2: a plain skin, no lashes (Light; every level from about 3 m on). 3: far away, a net of 900 triangles that does not move its face.
    P.fine = fine; P.step = step; const m = P.mesh, sk = m.skin, q = step === 2 ? 3 : step === 1 ? 2 : 2 - fine, N = P.nets || (P.nets = sk.geometry.userData.nets.map(a => a && new THREE.BufferAttribute(a, 1))), net = i => N[i] || net(i - 1); P.q = q; sk.geometry.setIndex(net(q)); if (!P.mats) P.mats = [sk.material, faceSkin(F, true)]; sk.material = P.mats[q > 1 ? 1 : 0];
    if (!q && !m.cast) { const g2 = new THREE.BufferGeometry(); for (const k in sk.geometry.attributes) if (k !== 'uv' && k !== 'mark') g2.setAttribute(k, sk.geometry.attributes[k]); g2.morphAttributes = { position: sk.geometry.morphAttributes.position }; g2.morphTargetsRelative = sk.geometry.morphTargetsRelative; g2.setIndex(net(1)); const c = m.cast = new THREE.SkinnedMesh(g2, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false })); c.morphTargetInfluences = sk.morphTargetInfluences; c.morphTargetDictionary = sk.morphTargetDictionary; c.bind(sk.skeleton, new THREE.Matrix4()); c.customDepthMaterial = sk.customDepthMaterial; c.frustumCulled = false; g.add(c); } // where the fine net is drawn, a thin one throws the shade
    sk.castShadow = q > 0 && q < 3; if (m.cast) m.cast.castShadow = m.cast.visible = !q; const on = (k, v) => { if (m[k]) m[k].visible = v; }; on('wet', q < 2); on('lash', step === 0); on('edge', step === 0); on('loose', step === 0 && fine > 0); on('brow', q < 3); P.eyes.forEach(e => { e.geometry = LKF.balls[q > 1 ? 1 : 0]; });
    if (m.plaits) { const G = P.geos = P.geos || {}, k = step ? 0 : fine, first = !G.used; G.used = 1; if (first) G[k] = [m.plaits.geometry, m.hang && m.hang.geometry]; if (!G[k]) G[k] = [faceRows(D, k), m.hang && faceFall(P.cords, k)]; m.plaits.geometry = G[k][0]; if (m.hang) m.hang.geometry = G[k][1]; m.plaits.visible = q < 3; if (m.hang) m.hang.castShadow = q < 2; }
  }; P.level(faceFine(api), 0); faceLife(P); return P;
}

// The body of the figure the game has today, without its head: what is hers above the collar comes from the new one.
function faceOldBody(f) {
  const m = onGlass(strandModel(Object.assign({}, f, { look: Object.assign({}, f.look, { with: ['unbelted'], hair: 'none' }) }))), s = folkMeshOf(m), a = s.geometry.attributes, up = s.material.shape && s.material.shape.bodyUp ? s.material.shape.bodyUp.value : 1, part = a.part, pos = a.position, idx = s.geometry.index, keep = []; const gone = i => { const d = Math.round(part.getX(i)), q = Math.round(part.getY(i)); return d === DYE.eye || d === DYE.hair || d === DYE.lash || d === DYE.brow || q === STUFF.mouth || d === DYE.skin && pos.getY(i) * up > 1.30 && Math.abs(pos.getX(i)) < 0.22; };
  for (let t = 0; t < idx.count; t += 3) { const x = idx.getX(t), y = idx.getX(t + 1), z = idx.getX(t + 2); if (!(gone(x) || gone(y) || gone(z))) keep.push(x, y, z); } const g = new THREE.BufferGeometry(); for (const k in a) g.setAttribute(k, a[k]); { const t = part.clone(); for (let i = 0; i < t.count; i++) if (Math.round(t.getX(i)) === DYE.under) { t.setX(i, DYE.armor); t.setZ(i, 0); } g.setAttribute('part', t); s.material.shape.tint.value[DYE.armor].setRGB(0.022, 0.046, 0.046); } /* the shirt in the open collar: in the colour of the top */ g.setIndex(keep); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); s.geometry = g; s.frustumCulled = false; m.traverse(o => { if (o.isMesh && o !== s) o.visible = o.castShadow = false; }); s.castShadow = true; /* the figure throws its shade with a body of its own, old head and all: that one goes */
  const S = s.skeleton, ix = n => m.userData.base.boneIx[n], i = ix('spine2'), nk = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(S.boneInverses[ix('neck')]).invert()); return { m, s, bone: S.bones[i], inv: S.boneInverses[i], neck: nk };
}
function faceWear(P, f, fit) { // hangs the new head on that body
  const B = P.body = faceOldBody(f), J = P.joints, g = P.group, M = new THREE.Matrix4(), O = new THREE.Matrix4(); g.matrixAutoUpdate = false; animatePerson(B.m, 0, 0, { speed: 0, idle: 'Idle_Loop' }); B.m.updateMatrixWorld(true); const big = new THREE.Vector3().setFromMatrixColumn(M.multiplyMatrices(B.bone.matrixWorld, B.inv), 0).length(); fit = Object.assign({}, fit, { size: fit.size / big, at: fit.at.map(v => v / big) }); P.big = big; O.makeTranslation(B.neck.x - J.neck[0] * fit.size + fit.at[0], B.neck.y - J.neck[1] * fit.size + fit.at[1], B.neck.z - J.neck[2] * fit.size + fit.at[2]).multiply(new THREE.Matrix4().makeRotationX(fit.lean || 0)).multiply(new THREE.Matrix4().makeScale(fit.size, fit.size, fit.size)); P.all.add(B.m); if (fit.top) B.s.material.shape.tint.value[DYE.armor].setRGB(...fit.top); P.all.position.y = -(fit.down || 0);
  { const q = P.mesh.skin.geometry, p = q.attributes.position; P.skinAll = q.index.array.slice(); P.nets = q.userData.nets.map(ix => { if (!ix) return null; const keep = []; for (let t = 0; t < ix.length; t += 3) { let ok = true; for (let k = 0; k < 3; k++) { const i = ix[t + k], x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 0.145 && (z > 0.0 ? Math.abs(x) > 0.085 || y < 0.060 : Math.hypot(x / 0.085, (z + 0.004) / 0.085) > 1 || y < 0.095)) ok = false; } if (ok) keep.push(ix[t], ix[t + 1], ix[t + 2]); } return new THREE.BufferAttribute(new Uint16Array(keep), 1); }); q.setIndex(P.nets[0]); }
  { // the top under the jacket: the same skin below a line round the neck, a little thicker, only as wide as the opening shows
    const q = P.mesh.skin.geometry, p = q.attributes.position, nr = q.attributes.normal, ix = P.skinAll, n = p.count, pos = new Float32Array(n * 3), keep = [], line = z => 0.150 - 0.35 * (z - 0.02); for (let i = 0; i < n; i++) { const y = p.getY(i), z = p.getZ(i), rim = clamp((line(z) - y) / 0.004, 0, 1), th = 0.0016 + 0.0016 * rim + 0.0012 * (clamp((line(z) - y) / 0.010, 0, 1) < 1 ? 1 : 0) - 0.016 * clamp((0.100 - y) / 0.022, 0, 1); /* the lower edge goes behind the shirt */ for (let k = 0; k < 3; k++) pos[i * 3 + k] = p.array[i * 3 + k] + nr.array[i * 3 + k] * th; }
    for (let t = 0; t < ix.length; t += 3) { let ok = true; for (let k = 0; k < 3; k++) { const i = ix[t + k], x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < 0.0 || Math.abs(x) > 0.06 || y > line(z) + 0.02 || y < 0.03) ok = false; } if (ok) keep.push(ix[t], ix[t + 1], ix[t + 2]); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (const k of ['normal', 'skinIndex', 'skinWeight', 'uv']) h.setAttribute(k, q.attributes[k]); h.setAttribute('mark', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 === 0 ? 0.8 : i % 4 === 1 ? 1 : i % 4 === 2 ? 3 / 8 : 0)), 4)); h.setIndex(keep); const s = new THREE.SkinnedMesh(h, faceCloth(P.F, true)); s.bind(P.mesh.skin.skeleton, new THREE.Matrix4()); s.frustumCulled = false; s.receiveShadow = true; g.add(s); P.mesh.top = s;
    const b = new Float32Array(n * 3), dark = []; for (let i = 0; i < n * 3; i++) b[i] = p.array[i] - nr.array[i] * 0.009; for (let t = 0; t < ix.length; t += 3) { let ok = true; for (let k = 0; k < 3; k++) { const i = ix[t + k]; if (p.getZ(i) < 0.005 || Math.abs(p.getX(i)) > 0.075 || p.getY(i) > 0.125) ok = false; } if (ok) dark.push(ix[t], ix[t + 1], ix[t + 2]); }
    const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.BufferAttribute(b, 3)); for (const k of ['skinIndex', 'skinWeight']) l.setAttribute(k, q.attributes[k]); l.setIndex(dark); const ls = new THREE.SkinnedMesh(l, new THREE.MeshBasicMaterial({ color: 0x030606, side: THREE.DoubleSide })); ls.bind(P.mesh.skin.skeleton, new THREE.Matrix4()); ls.frustumCulled = false; g.add(ls); P.mesh.lining = ls; } // between top and jacket it is dark; without this one saw through her
  P.stand = (dt, t) => { animatePerson(B.m, 0, t, { speed: 0, idle: 'Idle_Loop' }); B.m.updateMatrixWorld(true); g.matrix.copy(P.all.matrixWorld).invert().multiply(B.bone.matrixWorld).multiply(B.inv).multiply(O); g.matrixWorldNeedsUpdate = true; };
}

// ---------- Life ----------
// Nothing of this is a loop one could learn by heart: lids, glances, breath and weight each keep a time of their own.
function faceLife(P) {
  const S = P.state = { t: 0, blink: 3, lid: 0, eye: [0, 0], to: [0, 0], glance: 1, head: [0, 0, 0], hto: [0.01, -0.09, 0.035], turn: 2.5, breath: 0, mood: 'tired', smile: 0, r: seededRandom(41), mouth: {}, at: null };
  const E = new THREE.Vector3(), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), Q = new THREE.Quaternion();
  P.life = (dt, api) => {
    S.t += dt; const t = S.t, r = S.r, talk = S.line; if (P.stand) P.stand(dt, t);
    S.blink -= dt; if (S.blink < 0) { S.blink = r() < 0.18 ? 0.32 : 2.1 + r() * 3.6; S.b = 0; } if (S.b !== undefined) { S.b += dt; const k = S.b < 0.075 ? S.b / 0.075 : S.b < 0.11 ? 1 : 1 - (S.b - 0.11) / 0.20; S.lid = Math.max(0, Math.min(1, k)); if (S.b > 0.32) { S.b = undefined; S.lid = 0; } }
    // where she looks: at you, with small jumps between your eyes and your mouth; now and then away, tired
    S.glance -= dt; if (S.glance < 0) { const away = r() < 0.16 && !talk; S.glance = away ? 0.7 + r() * 0.9 : 0.35 + r() * 1.5; S.to = away ? [(r() - 0.5) * 0.55, -0.12 - r() * 0.18] : [(r() - 0.5) * 0.045, (r() - 0.62) * 0.05]; if (away && S.b === undefined && r() < 0.6) S.b = 0; }
    S.turn -= dt; if (S.turn < 0) { S.turn = 2 + r() * 4; const sd = r() < 0.7 ? -1 : 1; S.hto = [(r() - 0.5) * 0.05 + 0.01, sd * (0.05 + r() * 0.09), -sd * (0.015 + r() * 0.035)]; }
    const B = P.bones, H = B.head; let yaw = 0, pit = 0; if (S.at) { H.parent.updateWorldMatrix(true, false); E.copy(S.at).applyMatrix4(new THREE.Matrix4().copy(H.parent.matrixWorld).invert()).sub(H.position); yaw = Math.atan2(E.x, E.z); pit = Math.atan2(E.y - 0.09, Math.hypot(E.x, E.z)); }
    const ty = clamp(yaw, -0.75, 0.75) * 0.62, tp = clamp(pit, -0.4, 0.4) * 0.5; for (let i = 0; i < 3; i++) S.head[i] = ease(S.head[i], S.hto[i] + (i === 0 ? -tp + (S.nod || 0) : i === 1 ? ty : 0), 2.4, dt);
    const br = Math.sin(t * 1.25) * 0.5 + 0.5, sway = Math.sin(t * 0.37) * 0.6 + Math.sin(t * 0.23 + 1.3) * 0.4; if (B.chest) { B.chest.rotation.set(-0.012 * br, 0.012 * sway, 0.010 * sway); B.chest.position.copy(B.chest.home); B.chest.position.y += 0.0022 * br; B.chest.position.x += 0.006 * sway; }
    B.neck.rotation.set(S.head[0] * 0.4 + 0.006 * br, S.head[1] * 0.4, S.head[2] * 0.4 - 0.008 * sway); H.rotation.set(S.head[0] * 0.6 + 0.008 * Math.sin(t * 0.9), S.head[1] * 0.6 + 0.006 * Math.sin(t * 0.61), S.head[2] * 0.6);
    // the eyes: quick, and always a little ahead of the head
    const ex = clamp(yaw - S.head[1], -0.55, 0.55) + S.to[0], ey = clamp(pit + S.head[0], -0.35, 0.3) + S.to[1]; for (let i = 0; i < 2; i++) { const d = [ex, ey][i] - S.eye[i]; S.eye[i] += clamp(d, -dt * 9, dt * 9); }
    const [gx, gy] = S.eye, jit = 0.0025 * Math.sin(t * 7.3) * Math.sin(t * 3.1); P.eyes.forEach((e, i) => { e.rotation.set(-(gy + jit), gx + (i ? 0.028 : -0.028) + jit, 0, 'YXZ'); });
    if (P.q < 3) faceMood(P, S, dt, gx, gy); if (P.mesh.mouth) P.mesh.mouth.visible = P.q < 3 && P.get('jaw') + P.get('funnel') + 0.6 * (P.get('upLip') + P.get('lowLip')) > 0.012; // teeth and tongue only when the lips part
  };
}
// The face at rest and what moves in it. Weights of the shapes; numbers found by eye.
function faceMood(P, S, dt, gx, gy) {
  const put = P.put, M = S.mouth, k = 1 - Math.exp(-dt * 5), t = S.t, sm = S.smile = S.smile + ((S.smileTo || 0) - S.smile) * (1 - Math.exp(-dt * 3)); const tired = 0.015 + 0.015 * Math.sin(t * 0.31), wide = 0.16 * (1 - S.lid) * (1 - sm * 0.6); put('wideL', wide); put('wideR', wide * 0.7);
  const down = clamp(-gy, 0, 0.5), up = clamp(gy, 0, 0.4), lidL = Math.min(1, tired + S.lid * (1 - tired) + 0.10 * sm), lidR = Math.min(1, tired * 1.16 + S.lid * (1 - tired * 1.16) + 0.08 * sm);
  put('blinkL', lidL); put('blinkR', lidR); put('lookDown', down * 1.5 * (1 - S.lid)); put('lookUp', up * 1.6); put('lookLeft', clamp(gx, 0, 0.6) * 1.2); put('lookRight', clamp(-gx, 0, 0.6) * 1.2);
  put('smileL', 0.15 + 0.42 * sm + (M.smile || 0)); put('smileR', 0.10 + 0.26 * sm + (M.smile || 0)); put('cheekL', 0.32 * sm); put('cheekR', 0.22 * sm); put('squintL', 0.04 + 0.2 * sm); put('squintR', 0.06 + 0.16 * sm); put('dimple', 0.10 * sm);
  put('browInL', 0.30 + 0.04 * Math.sin(t * 0.43) + (S.browUp || 0)); put('browInR', 0.16 + (S.browUp || 0) * 0.8); put('browOutL', 0.22 + (S.browUp || 0) * 0.9); put('browOutR', (S.browUp || 0) * 0.5); put('sad', 0.02 * (1 - sm));
  for (const n of ['jaw', 'close', 'pucker', 'funnel', 'press', 'suckLow', 'stretch', 'upLip', 'lowLip', 'chin', 'tongue']) { S['m_' + n] = (S['m_' + n] || 0) + ((M[n] || 0) - (S['m_' + n] || 0)) * Math.min(1, k * 4.2); put(n, S['m_' + n]); }
  P.mesh.mouth.material.shape.open.value = clamp(S.m_jaw * 2.2, 0, 1);
  const w = S.lid; P.eyes.forEach((e, i) => { const u = e.material.shape, l = P.lids && P.lids[i]; e.position.z = e.userData.z - 0.0013 * (i ? lidR : lidL); /* the lid presses the ball back a little */ e.updateMatrix(); u.turn.value.setFromMatrix4(e.matrix); if (l) { const c = i ? lidR : lidL, a = clamp(down * 0.9, 0, 0.5); u.lidUp.value.set(l[0][0] + (l[1][0] - l[0][0]) * Math.min(1, c + a * 0.55), l[0][1] + (l[1][1] - l[0][1]) * c, l[0][2] + (l[1][2] - l[0][2]) * c, 0); } u.pupil.value = 1.08 + 0.05 * Math.sin(t * 0.5 + 1) + (S.dark || 0); });
}

// ---------- The room ----------
lookRoom({
  id: 'face', name: 'Awa', air: true, lights: ['Street lamp at night', 'Grey daylight', 'By her telephone'],
  views: [{ name: 'As in a talk', at: [0, 1.50, 0], yaw: 0.36, pitch: 0.03, dist: 1.2, fov: 31, near: 0.4, far: 1.6 }, { name: 'Close', at: [0, 1.535, 0.02], yaw: 0.25, pitch: 0, dist: 0.72, fov: 31, near: 0.4, far: 1.6 }, { name: 'From the side', at: [0, 1.52, 0], yaw: 1.5, pitch: 0.02, dist: 0.95, fov: 31, near: 0.4, far: 1.6 }],
  acts: [{ key: 'e', name: 'Half a smile', run() { const p = LKF.now; if (p) p.state.smileTo = p.state.smileTo ? 0 : 1; } }],
  async build(api) {
    while (!HUMANS.ready && !HUMANS.failed) await lookBreath(3); const who = /[#&]who=(\w+)/.exec(location.hash), P = LKF.now = await faceMake(who && FACE_WHO[who[1]] ? who[1] : 'awa', api); P.state.at = new THREE.Vector3();
    return { now: P.all, cam: { near: 0.4, far: 1.6, low: -0.35, high: 0.7 }, update(dt) { { const f = faceFine(api), s = LKF.step ?? 0; if (P.fine !== f || P.step !== s) P.level(f, s); } LKF.time.value += dt; P.state.at.copy(api.camera.position); P.state.dark = api.lightNo === 1 ? -0.16 : 0.12; P.life(dt, api); } };
  },
  light: faceLight,
});
// The lamp in the street, a day without sun, the telephone in her hand. The same for the old face and the new one; always the same four lamps, so that no material needs another program.
function faceLight(api) {
  const n = api.lightNo, small = api.lite ? 768 : 1536, eye = (i, x, y, z, size, c, p) => { LKF.catchAt[i].set(x, y, z, 0).normalize(); LKF.catchAt[i].w = Math.cos(size); LKF.catchCol[i].set(...c).multiplyScalar(p); };
  if (n === 0) api.air('night', { gain: 0.24, seen: 2.4, turn: 2.6, sat: 0.7, tint: '#e6eeff', cap: 30 }); if (n === 1) api.air('grey', { gain: 1.1, seen: 0.27, turn: 1.1, sat: 0.75, tint: '#eef3ff' }); if (n === 2) api.air('night', { gain: 0.30, seen: 1.1, turn: 0.4, sat: 0.55, tint: '#dfe9ff', cap: 30 });
  const spot = (c, p, x, y, z, to, cone, o) => api.lamp(c, p, x, y, z, Object.assign({ cone, edge: 0.6, to, shadow: true, size: small, normalBias: 0.004, bias: -0.0006, soft: 4, reach: 9 }, o));
  if (n === 0) spot('#ffe2c4', 3.9, 1.35, 2.85, 1.75, [0, 1.42, 0], 0.42); if (n === 1) spot('#eef3ff', 2.2, 0.7, 3.2, 2.0, [0, 1.42, 0], 0.42, { size: 1024 }); if (n === 2) spot('#d6e6ff', 4.4, 0.20, 1.30, 0.85, [0, 1.52, 0.03], 0.55, { reach: 2.0, size: 512, edge: 0.9 });
  spot(n === 0 ? '#a9c6f5' : n === 1 ? '#dfe8f5' : '#ffb27a', n === 0 ? 5.5 : n === 1 ? 0.7 : 2.0, -1.5, 2.35, -1.5, [0, 1.45, 0], 0.42, { size: 1024 });
  if (n === 0) { eye(0, 1.35, 1.1, 1.75, 0.07, [1, 0.82, 0.62], 34); eye(1, -0.75, 0.10, 1, 0.10, [0.75, 0.86, 1], 7); } if (n === 1) { eye(0, 0.35, 0.75, 1, 0.34, [0.93, 0.97, 1], 9); eye(1, -0.9, 0.35, 0.8, 0.14, [0.93, 0.97, 1], 4); } if (n === 2) { eye(0, 0.02, -0.55, 1, 0.10, [0.8, 0.9, 1], 24); eye(1, -0.8, 0.2, 0.9, 0.05, [1, 0.72, 0.45], 7); }
  api.look({ exp: n === 1 ? 0.92 : n === 2 ? 1.1 : 1.0, sat: 1, con: 1.04, edge: 0.32 });
}
