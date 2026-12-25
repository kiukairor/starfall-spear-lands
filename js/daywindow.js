// EARTH, the last picture (STORY-BIBLE.md, section 7, scene 9): a street in plain daylight, wet, a bus passing; a window; a small hand puts out a lamp, because it is day; on the sill leans
// a spear the size of a pencil. Nobody says why. A small scene of its own, drawn instead of the world one stands in (R.picture, js/render3d.js), like the rain in the Gate (js/hill.js).
//   dayReady()   asked for early (the last flight): the child, the bus and the stone of the town are fetched. What is missing is left out: the picture always comes
//   dayPicture()   makes R.picture = { scene, camera, sun, at(sec), free }; dropPicture() (js/hill.js) gives it all back
//   DAY_OFF      the second in which the lamp goes out; everything that moves hangs on it (7 or more)      DAY_LEN   the picture is over
// Local places: the front of the house is z = 0, the street before it z > 0, the room behind it z < 0, the street y = 0, the sill y = 4. The house ends on the left at x = -0.79; there one looks past it.
const DAY_OFF = 10, DAY_LEN = 21;
const DW = { O: new THREE.Vector3(-5200, 0, -5200), sun: new THREE.Vector3(-0.40, 0.36, 0.75).normalize(), eye: [0.45, 4.55, 2.35], ax: 38 * Math.PI / 180, ask: false, bus: null, stone: null, live: null };

// ---------- What is fetched ----------
function dayReady() {
  if (typeof childLoad === 'function') childLoad(); if (!DW.stone) dwStone(); if (DW.ask || DW.bus) return; const K = typeof CAR3 === 'object' && CAR3.kinds.trolley; if (K && K.own && K.ownWheel) { DW.bus = { body: K.own, wheel: K.ownWheel }; return; }
  if (!window.SF_ASSETS || !SF_ASSETS.earth_trolley || typeof carUnpack !== 'function') return; DW.ask = true;
  parseGlb('earth_trolley').then(g => { const near = carUnpack(g.scene).getObjectByName('bus_near'), L = [], m = new THREE.Matrix4(); let wheel = null; for (const o of near.children) { if (o.name === 'wheel_fl') wheel = o.geometry; if (/^wheel_/.test(o.name)) continue; o.updateMatrix(); L.push(o.geometry.clone().applyMatrix4(m.copy(o.matrix))); }
    DW.bus = { body: THREE.BufferGeometryUtils.mergeBufferGeometries(L), wheel, own: true }; DW.ask = false; }).catch(e => { DW.ask = false; console.warn('the bus of the last picture', e); });
}
// The stone of the town, a small stack of its own: red and green the slope, blue the brightness, alpha the height (as in js/earthlook.js).
function dwStone() {
  const S = GFX.quality === 'light' ? 256 : 512, d = new Uint8Array(S * S * 4 * 8).fill(128), t = DW.stone = new THREE.DataArrayTexture(d, S, S, 8); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = GFX.quality === 'light' ? 1 : 8; t.needsUpdate = true;
  if (!window.SF_ASSETS || !SF_ASSETS.earth_0) return t; Promise.all([0, 2, 3, 4, 5, 6, 7].map(k => imageFromAsset('earth_' + k).then(img => { if (!img) return; const c = document.createElement('canvas'); c.width = S; c.height = 2 * S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, S, 2 * S); const a = g.getImageData(0, 0, S, 2 * S).data, n = S * S * 4, o = k * n; for (let i = 0; i < n; i += 4) { d[o + i] = a[i]; d[o + i + 1] = a[i + 1]; d[o + i + 2] = a[i + 2]; d[o + i + 3] = a[n + i]; } }))).then(() => { if (DW.stone === t) t.needsUpdate = true; }); return t;
}

// ---------- Light ----------
// The sun is low, behind the one who looks, over the roofs on the other side of the street. Where it comes in at the window is worked out, on every level alike: opening, panes and bars. Small things throw a real shadow besides (not on the weak levels).
const DW_GLSL = `
  #ifdef LITE
  #define DAY_IN 2.0
  #else
  #define DAY_IN 1.25
  #endif
  uniform vec3 uO, uSunD, uSky, uHaze; uniform float uClear, uSec;
  float dh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float dn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dh(i), dh(i + vec2(1, 0)), f.x), mix(dh(i + vec2(0, 1)), dh(i + vec2(1, 1)), f.x), f.y); }
  float roofs(float x) { float k = floor(x / 6.3), f = fract(x / 6.3); return 6.6 + 1.7 * dh(vec2(k, 3.0)) + 1.7 * (1.0 - abs(f * 2.0 - 1.0)); }
  float band(float v, float c, float w, float s) { return smoothstep(w + s, w - s, abs(v - c)); }
  bool within(vec3 p) { return p.z < -0.004 && p.z > -3.05 && p.x > -2.15 && p.y > 3.15; }
  float daySun(vec3 p) {
    float s = 1.0; vec3 o = p + uSunD * ((11.0 - p.z) / uSunD.z); s = smoothstep(-0.2, 0.2, o.y - roofs(o.x));
    if (within(p)) {
      vec2 a = p.xy - uSunD.xy * (p.z / uSunD.z); float w = 0.004 - p.z * 0.012; s *= band(a.x, 0.0, 0.62, w) * band(a.y, 4.725, 0.725, w);
      if (p.z < -0.245) { vec2 b = p.xy - uSunD.xy * ((p.z + 0.24) / uSunD.z); w = 0.003 - (p.z + 0.24) * 0.012; s *= band(b.x, 0.0, 0.565, w); if (b.x < 0.05) s *= mix(1.0, 0.82 * (1.0 - max(max(band(b.x, -0.012, 0.034, w), band(b.x, -0.54, 0.03, w)), band(b.y, 4.86, 0.014, w))), smoothstep(0.03, 0.01, b.x)); }
    }
    return s;
  }
  float dayAmb(vec3 p, vec3 n) { if (!within(p)) return p.y < 3.9 && p.z > -0.004 && p.x > -0.80 ? 0.62 : 1.0; if (p.z > -0.31) return 0.85; vec3 d = vec3(0.0, 4.75, 0.05) - p; float l2 = dot(d, d); return 0.32 + 0.90 / (1.0 + 1.5 * l2) * (0.35 + 0.65 * max(dot(n, d / sqrt(l2)), 0.0)); }
  vec3 dayEnv(vec3 r) { float h = r.y; return mix(vec3(0.16, 0.14, 0.12), mix(uHaze, uSky, smoothstep(0.1, 0.8, h)), smoothstep(0.10, 0.34, h)); }`;
const DW_SKY = `
  vec3 daySky(vec3 d) { float h = abs(d.y); vec2 q = d.xz / (h + 0.22); float c = dn(q * 1.7 + uSec * 0.006) * 0.55 + dn(q * 4.1 - uSec * 0.004) * 0.30 + dn(q * 9.0) * 0.15; vec3 s = mix(uHaze * 1.06, uSky, smoothstep(-0.02, 0.30, h)); vec3 w = mix(vec3(0.60, 0.62, 0.68), vec3(1.06, 0.98, 0.88), smoothstep(0.35, 0.75, c)); return mix(s, w, smoothstep(0.42, 0.72, c) * (0.25 + 0.55 * smoothstep(0.0, 0.2, h))); }`;
function dwUniforms() { return { uO: { value: DW.O }, uSunD: { value: DW.sun }, uSky: { value: new THREE.Color(0.36, 0.60, 0.98) }, uHaze: { value: new THREE.Color(1.02, 0.98, 0.90) }, uClear: { value: 0 }, uSec: { value: 0 }, uSt: { value: DW.stone } }; }
// Any standard material becomes one of this picture. D: STONED (stone by aDs: layer | metres, less than 0: grain the other way | roughness | wet), GROUND (lets the mirrored street through), CAR (paint from the bus)
function dwMat(m, U, D = {}) {
  const old = D.KID !== undefined ? m.onBeforeCompile : null; m.defines = Object.assign({}, m.defines, { NO_HILL: '', NO_CLOUD: '' }, D); m.envMapIntensity = D.KID !== undefined ? 0.12 : 0; m.userData.once = true; m.customProgramCacheKey = () => 'daywindow';
  m.onBeforeCompile = (s, r) => {
    if (old) old(s, r); Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec3 uO; varying vec3 vDw, vDn;\n#ifdef STONED\nattribute vec4 aDs; varying vec4 vDs;\n#endif\n#ifdef CAR\nattribute vec4 aK; varying vec4 vDk;\n#endif\n#ifdef CLOTH\nuniform float uSec;\n#endif\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef STONED
      vDs = aDs;
      #endif
      #ifdef CAR
      vDk = aK;
      #endif
      #ifdef CLOTH
      { float k = clamp((5.6 - position.y) / 1.7, 0.0, 1.0); transformed.z += k * k * (0.030 * sin(uSec * 0.9 + position.x * 5.0) + 0.014 * sin(uSec * 2.3 + position.y * 4.0)); transformed.x += k * 0.010 * sin(uSec * 0.7 + position.y * 2.0); }
      #endif`).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vDw = (modelMatrix * vec4(transformed, 1.0)).xyz - uO; vDn = mat3(modelMatrix) * objectNormal;');
    s.fragmentShader = 'varying vec3 vDw, vDn;\n#ifdef STONED\nvarying vec4 vDs; uniform highp sampler2DArray uSt;\n#endif\n#ifdef CAR\nvarying vec4 vDk;\n#endif\n' + DW_GLSL + '\nvec4 dT; float dWet; vec3 dP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      dT = vec4(0.5); dWet = 0.0; dP = vec3(vDw.x, abs(vDw.y), vDw.z); if (vDw.z < -0.302 && within(dP)) { vec3 e = cameraPosition - uO; if (mix(e.x, vDw.x, e.z / (e.z - vDw.z)) < -0.75) discard; } // the room is wider than the house: it is only seen through the window
      #ifdef STONED
      { vec3 a = abs(vDn); vec2 q = a.y > max(a.x, a.z) ? vDw.xz : a.x > a.z ? vDw.zy : vDw.xy; if (vDs.y < 0.0) q = q.yx; if (vDs.x > -0.5) dT = texture(uSt, vec3(q / abs(vDs.y), floor(vDs.x + 0.5))); if (abs(vDs.x - 4.0) < 0.4) { dT.z = mix(0.5, dT.z, 0.55); dT.xy = mix(vec2(0.5), dT.xy, 0.6); } float big = dn(q * 0.9 + vDs.x * 7.0) * 0.6 + dn(q * 3.3) * 0.4; if (vDs.x < -0.5 && vDs.x > -1.5) { vec2 e = mat2(0.8, 0.6, -0.6, 0.8) * q; dT.z = 0.30 + 0.07 * dn(e * 9.0) + 0.06 * dn(q * 23.0) + 0.09 * dn(e * 61.0) + 0.14 * dn(q * 190.0) - 0.05 * smoothstep(0.80, 0.90, dn(q * 71.0 + 5.0)); } diffuseColor.rgb *= (0.28 + 1.45 * dT.z) * (0.78 + 0.44 * big);
        if (a.y < 0.5) { float run = dn(vec2((vDw.x + vDw.z) * 16.0, vDw.y * 0.7)) * dn(vec2((vDw.x + vDw.z) * 5.0, vDw.y * 0.3 + 9.0)); diffuseColor.rgb *= 1.0 - vDs.w * 0.45 * smoothstep(0.15, 0.6, run); dWet = vDs.w * 0.6 * smoothstep(0.3, 0.6, run); } else dWet = vDs.w * smoothstep(0.66, 0.36, dT.w * 0.6 + 0.4 * dn(vDw.xz * 0.9 + 3.0)); diffuseColor.rgb *= 1.0 - 0.42 * dWet; }
      #endif`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      #ifdef STONED
      roughnessFactor = mix(vDs.z, 0.12, dWet * 0.9);
      #endif
      #ifdef CAR
      roughnessFactor = max(vDk.z, 0.08);
      #endif`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      #ifdef CAR
      metalnessFactor = vDk.w * 0.5;
      #endif`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef STONED
      if (vDs.x > -0.5) { vec3 a = abs(vDn); vec2 g = dT.xy * 2.0 - 1.0; if (vDs.y < 0.0) g = g.yx; vec3 b = a.y > max(a.x, a.z) ? vec3(g.x, 0.0, g.y) : a.x > a.z ? vec3(0.0, g.y, g.x) : vec3(g.xy, 0.0); normal = normalize(normal + (viewMatrix * vec4(b, 0.0)).xyz * (1.0 - 0.8 * dWet)); }
      #endif`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, geometry, directLight );', q => q + ' directLight.color *= daySun(dP) * (0.86 + 0.14 * uClear) * (dP.z < -8.0 ? 1.45 : 1.0);') + '\n irradiance *= dayAmb(dP, normalize(vDn)) * (0.8 + 0.25 * uClear) * (within(dP) ? DAY_IN + 0.6 * uClear : 1.0);')
      .replace('#include <output_fragment>', `
      { vec3 V = normalize(vViewPosition), R = (vec4(reflect(-V, normal), 0.0) * viewMatrix).xyz; float f = pow(1.0 - clamp(dot(V, normal), 0.0, 1.0), 5.0), open = dP.z > -0.3 || !within(dP) ? 1.0 : 0.0;
      #ifdef GROUND
        diffuseColor.a = 1.0 - min((0.10 + 1.1 * f) * (0.12 + 0.88 * dWet) * (0.6 + 0.8 * dn(vec2(vDw.x * 7.0, vDw.z * 7.0))), 0.34);
      #else
        #ifdef CAR
        outgoingLight += dayEnv(R) * (0.05 + 0.6 * f) * smoothstep(0.5, 0.1, roughnessFactor);
        #else
        outgoingLight += dayEnv(R) * (0.04 + 0.9 * f) * open * max(dWet, smoothstep(0.2, 0.1, roughnessFactor) * 1.6);
        #endif
      #endif
        #ifdef CLOTH
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.92, 0.80) * daySun(dP) * 0.30;
        #endif
        outgoingLight = mix(outgoingLight, uHaze, 1.0 - exp(-max(length(vViewPosition) - 14.0, 0.0) * 0.0012)); }
      #include <output_fragment>`);
  }; return m;
}
const dwShade = (U, frag, o = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'uniform vec3 uO; varying vec3 vP, vN; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - uO; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vP, vN; varying vec2 vUv; ${DW_GLSL} ${DW_SKY} void main() { ${frag}\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` }, o));

// ---------- Shapes ----------
// A pen for boxes and boards: every face its colour and its stone; at(x, z, turn) moves what follows.
function dwPen() {
  const P = [], N = [], C = [], S = [], c = new THREE.Color(), T = { x: 0, z: 0, c: 1, s: 0 }, e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const pen = {
    at(x, z, a = 0) { T.x = x; T.z = z; T.c = Math.cos(a); T.s = Math.sin(a); return pen; },
    quad(a, b, d, e, col, k) { const Q = [a, b, d, e].map(([x, y, z]) => [T.x + x * T.c + z * T.s, y, T.z - x * T.s + z * T.c]); e1.set(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1], Q[1][2] - Q[0][2]); e2.set(Q[2][0] - Q[0][0], Q[2][1] - Q[0][1], Q[2][2] - Q[0][2]); e1.cross(e2).normalize(); c.set(col); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...Q[i]); N.push(e1.x, e1.y, e1.z); C.push(c.r, c.g, c.b); S.push(...k); } },
    box(x0, x1, y0, y1, z0, z1, col, k, skip = '') { const q = pen.quad; if (!skip.includes('f')) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k); if (!skip.includes('b')) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, k); if (!skip.includes('l')) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, k); if (!skip.includes('r')) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, k); if (!skip.includes('t')) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, k); if (!skip.includes('u')) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, k); },
    bar(x0, y0, x1, y1, w, z0, z1, col, k) { const l = Math.hypot(x1 - x0, y1 - y0), a = -(y1 - y0) / l * w / 2, b = (x1 - x0) / l * w / 2; pen.quad([x0 + a, y0 + b, z1], [x0 - a, y0 - b, z1], [x1 - a, y1 - b, z1], [x1 + a, y1 + b, z1], col, k); void z0; },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aDs', new THREE.Float32BufferAttribute(S, 4)); return g; } };
  return pen;
}
// A house of the town: stone below, timber and plaster above, shutters, a steep roof. The front looks to +z of its place, its middle is x = 0.
function dwHouse(p, w, h, o) {
  const F = 2.9, n = Math.max(2, Math.round(w / 1.75)), b = w / n, rnd = seededRandom(o.seed), wood = o.wood || '#46382c', K = [3, 1.6, 0.85, 0.3], KB = [3, -1.6, 0.85, 0.3], PL = [4, 2.6, 0.92, 0.35], fl = Math.round((h - 3.2) / F), d = 7; p.box(-w / 2, w / 2, 0, 3.2, -d, 0, '#8a8074', [6, 2.4, 0.9, 0.5], 'bu'); p.box(-w / 2, w / 2, 3.2, h, -d, 0, o.col, PL, 'bu');
  const win = (x, y, W, H, sh) => { p.box(x - W / 2 - 0.09, x + W / 2 + 0.09, y - 0.09, y + H + 0.09, 0, 0.05, '#b9b2a0', PL, 'b'); p.quad([x - W / 2, y, 0.055], [x + W / 2, y, 0.055], [x + W / 2, y + H, 0.055], [x - W / 2, y + H, 0.055], '#1c242c', [-2, 1, 0.05, 0]); p.box(x - 0.03, x + 0.03, y, y + H, 0.05, 0.075, '#cfc9ba', PL, 'btu'); for (const q of [0.36, 0.7]) p.box(x - W / 2, x + W / 2, y + H * q - 0.02, y + H * q + 0.02, 0.05, 0.07, '#cfc9ba', PL, 'blr'); if (sh) for (const s of [-1, 1]) p.box(x + s * (W / 2 + 0.30) - 0.23, x + s * (W / 2 + 0.30) + 0.23, y - 0.05, y + H + 0.05, 0.05, 0.10, o.shut, KB, 'b'); };
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * b; if (i === o.door) { p.box(x - 0.6, x + 0.6, 0, 2.5, 0, 0.06, '#6b6258', PL, 'b'); p.box(x - 0.45, x + 0.45, 0, 2.3, 0.06, 0.09, o.shut, KB, 'b'); } else win(x, 0.95, Math.min(1.15, b * 0.62), 1.45, false); for (let j = 0; j < fl; j++) win(x, 3.2 + j * F + 0.95, 0.86, 1.45, b > 1.55); }
  for (let j = 0; j <= fl; j++) { const y = 3.2 + j * F; p.box(-w / 2 - 0.04, w / 2 + 0.04, y - 0.13, y + 0.13, 0, 0.09, wood, K, 'b'); if (j < fl) { p.box(-w / 2, w / 2, y + 0.70, y + 0.82, 0, 0.045, wood, K, 'blr'); for (let i = 0; i <= n; i++) { const x = -w / 2 + i * b; p.box(x - 0.09, x + 0.09, y, y + F, 0, 0.06, wood, KB, 'btu'); if (i < n && rnd() > 0.35) { const s = rnd() > 0.5 ? 1 : -1, m = x + b / 2; p.bar(m - s * b * 0.36, y + 0.14, m + s * b * 0.36, y + 0.70, 0.11, 0, 0.05, wood, KB); } } } }
  const e = 0.45, top = h + (o.steep || 3.4), RK = [o.tile ? 5 : 7, 2.2, 0.75, 0.6]; p.quad([-w / 2 - 0.2, h - 0.15, e], [w / 2 + 0.2, h - 0.15, e], [w / 2 + 0.2, top, -d / 2], [-w / 2 - 0.2, top, -d / 2], o.tile || '#5d636c', RK); for (const s of [-1, 1]) { const x = s * w / 2; p.quad(...(s > 0 ? [[x, h, 0], [x, h, -d], [x, top, -d / 2], [x, top, -d / 2]] : [[x, h, -d], [x, h, 0], [x, top, -d / 2], [x, top, -d / 2]]), o.col, PL); } p.box(-w / 2 - 0.2, w / 2 + 0.2, h - 0.24, h - 0.12, 0, e + 0.05, '#6d716f', [4, 2, 0.5, 0.4], 'b'); const cx = w * 0.28; p.box(cx - 0.4, cx + 0.4, h + 0.8, top + 0.9, -d / 2 - 0.3, -d / 2 + 0.3, '#8d6252', [5, 1.6, 0.9, 0.4], 'u');
}
// The street beside the house: u to the right, d away from the one who looks.
const dwAt = (u, d) => { const s = Math.sin(DW.ax), c = Math.cos(DW.ax); return [DW.eye[0] - s * d + c * u, DW.eye[2] - c * d - s * u]; };
function dwStreet() {
  const p = dwPen(), put = (u, d, a) => { const [x, z] = dwAt(u, d); return p.at(x, z, DW.ax + a); };
  // houses along the lane, right and left, and the row where it bends
  const R = [[25.5, 6.6, 9.0, { col: '#b8a888', shut: '#3f5f4c', seed: 3, door: 1 }], [32.6, 7.4, 11.9, { col: '#c2ab92', shut: '#5a6e78', seed: 5, door: 0, tile: '#8a5a48' }], [40.3, 7.6, 9.0, { col: '#a9a294', shut: '#6e4638', seed: 8, door: 2 }], [48.0, 7.4, 11.9, { col: '#bfae8c', shut: '#3f5f4c', seed: 11, door: 1 }], [55.6, 7.4, 9.0, { col: '#b39c86', shut: '#5a6e78', seed: 13, door: 0, tile: '#8a5a48' }]]; for (const [d, w, h, o] of R) { put(2.9 + (d - 25) * 0.03, d, -Math.PI / 2 + 0.03); dwHouse(p, w, h, o); }
  for (const [d, w, h, o] of [[38, 7.6, 11.9, { col: '#b5a68e', shut: '#6e4638', seed: 21, door: 1 }], [46, 7.8, 9.0, { col: '#c0ad96', shut: '#3f5f4c', seed: 23, door: 0, tile: '#8a5a48' }], [54.2, 8.0, 11.9, { col: '#aca290', shut: '#5a6e78', seed: 27, door: 2 }]]) { put(-5.6, d, Math.PI / 2 - 0.05); dwHouse(p, w, h, o); }
  for (const [u, d, w, h, o] of [[-9.5, 71, 8.2, 9.0, { col: '#b9a98c', shut: '#5a6e78', seed: 31, door: 1 }], [-1.2, 73, 8.0, 11.9, { col: '#c4b096', shut: '#3f5f4c', seed: 33, door: 2, tile: '#8a5a48' }], [7.0, 75, 8.2, 9.0, { col: '#aaa08e', shut: '#6e4638', seed: 37, door: 0 }]]) { put(u, d, 0.10); dwHouse(p, w, h, o); }
  // the clock tower of the station, whole, far away over the roofs
  { put(9, 335, 0.5); const S = '#cfc4ac', W = [6, 5, 0.9, 0], C = '#5f8a78', sq = (h, a, b, col = S) => p.box(-h, h, a, b, -h, h, col, W, 'u'); sq(4.9, 0, 13); sq(5.7, 13, 13.7); sq(4.0, 13.7, 38.9); for (const x of [-1.9, 0, 1.9]) for (const f of [0, 1]) { if (f) p.box(4.0, 4.05, 17, 36, x - 0.42, x + 0.42, '#5d574c', W, 'lb'); else p.box(x - 0.42, x + 0.42, 17, 36, 4.0, 4.05, '#5d574c', W, 'b'); } sq(4.9, 38.9, 39.8); sq(3.7, 39.8, 48.2); sq(4.8, 48.2, 49.2); sq(2.9, 49.2, 55.8); sq(3.6, 55.8, 56.8); sq(2.3, 56.8, 59.2); sq(2.6, 59.2, 59.7);
    for (const f of [0, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, y = 43.9, q = (r, t, o) => f ? [3.7 + o, y + Math.sin(t) * r, -Math.cos(t) * r] : [Math.cos(t) * r, y + Math.sin(t) * r, 3.7 + o]; p.quad(q(0, a, 0.2), q(2.3, a, 0.2), q(2.3, b, 0.2), q(0, b, 0.2), '#ece6d6', W); if (i % 4 === 0) p.quad(q(1.5, a - 0.06, 0.25), q(2.1, a - 0.06, 0.25), q(2.1, a + 0.06, 0.25), q(1.5, a + 0.06, 0.25), '#3a342c', W); }
    for (const [a, l] of [[1.2, 1.9], [2.75, 1.3]]) p.bar(0, 43.9, Math.cos(a) * l, 43.9 + Math.sin(a) * l, 0.28, 0, 3.98, '#2c2822', W); // it goes: twenty past nine or so, and nobody runs
    for (const [r0, y0, r1, y1] of [[2.7, 59.7, 2.2, 61], [2.2, 61, 1.3, 62.6], [1.2, 62.6, 0.6, 64.6], [0.6, 64.6, 0.12, 66], [0.12, 66, 0.06, 70.4]]) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; p.quad([Math.cos(b) * r0, y0, Math.sin(b) * r0], [Math.cos(a) * r0, y0, Math.sin(a) * r0], [Math.cos(a) * r1, y1, Math.sin(a) * r1], [Math.cos(b) * r1, y1, Math.sin(b) * r1], C, [4, 3, 0.7, 0]); } }
  // the wires of the trolleybus along its road, and a kerb on both sides
  for (const o of [14.6, 15.2]) { put(0, o, 0.05); p.box(-14, 14, 5.76, 5.775, -0.008, 0.008, '#22211f', [-1, 1, 0.8, 0]); }
  for (const d of [18.6, 11.4]) { put(0, d, 0.05); p.box(-20, 20, 0, 0.14, -0.15, 0.15, '#9a958a', [6, 2, 0.85, 0.7]); } p.at(0, 0, 0);
  return p.done();
}
function dwGround() { const p = dwPen(), S = [0, 2.7, 0.8, 1], [x, z] = dwAt(0, 40); p.at(x, z, DW.ax); p.quad([-40, 0, 45], [40, 0, 45], [40, 0, -60], [-40, 0, -60], '#8d8a86', S); return p.done(); }

// The front of the house, the window, the desk and the room.
function dwFront() {
  const p = dwPen(), W = '#54402f', PL = [4, 3.4, 0.92, 0.55], K = [3, 1.3, 0.8, 0.5], KB = [3, -1.3, 0.8, 0.5], ST = [-1, 1, 0.85, 0.7];
  p.box(0.70, 2.4, 3.0, 5.9, -0.2, 0, '#c4b596', PL, 'btu'); p.box(-0.79, 2.4, 2.6, 3.95, -0.2, 0, '#c4b596', PL, 'btu'); p.box(-0.79, 2.4, 5.55, 6.4, -0.2, 0, '#c4b596', PL, 'btu');
  p.box(1.02, 1.20, 2.4, 6.4, -0.2, 0.03, W, KB, 'btu'); p.box(-0.795, 2.4, 3.42, 3.62, -0.2, 0.05, W, K, 'b'); p.box(-0.795, 2.4, 5.66, 5.84, -0.2, 0.04, W, K, 'b'); p.bar(1.24, 3.6, 2.0, 5.6, 0.16, 0, 0.03, W, KB);
  // worn stone round the window: jambs of four blocks (the left ones are the corner of the house), a lintel, a deep sill
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y0 = 4.0 + i * 0.3625, w = s < 0 ? 0.17 : 0.13 + (i % 2) * 0.035, a = s < 0 ? -0.62 - w : 0.62, b = s < 0 ? -0.62 : 0.62 + w; p.box(a, b, y0 + 0.003, y0 + 0.3595, -0.30, 0.055, ['#a39a88', '#aea48f', '#9b9284', '#a89e8a'][(i + (s > 0 ? 2 : 0)) % 4], ST, 'b'); } p.box(-0.80, 0.80, 5.453, 5.66, -0.30, 0.06, '#a39a88', ST, 'b'); for (const [a, b, c] of [[-0.82, 0.302, '#9f9687'], [0.305, 0.82, '#a59b88']]) p.box(a, b, 3.885, 4.0, -0.30, 0.165, c, [-1, 1, 0.7, 1.4], 'b'); p.box(-0.80, 0.80, 3.84, 3.885, 0, 0.11, '#8d8576', ST, 'b');
  // the frame and the left casement, closed; the right one stands open, folded back into the room
  const G = '#3d5a50', P = [3, -0.9, 0.6, 0.15], Q = [3, 0.9, 0.6, 0.15], Z = -0.30, f = (x0, x1, y0, y1, z0, z1, k = P) => p.box(x0, x1, y0, y1, z0, z1, G, k, 'b'); f(-0.62, -0.575, 4.0, 5.45, Z, -0.225); f(0.575, 0.62, 4.0, 5.45, Z, -0.225); f(-0.575, 0.575, 5.40, 5.45, Z, -0.225, Q); f(-0.575, 0.575, 4.0, 4.022, Z, -0.225, Q);
  f(-0.575, -0.525, 4.022, 5.40, -0.285, -0.235); f(-0.050, 0.004, 4.022, 5.40, -0.285, -0.235); f(-0.035, 0.022, 4.022, 5.40, -0.235, -0.222); f(-0.525, -0.05, 4.022, 4.095, -0.285, -0.235, Q); f(-0.525, -0.05, 5.34, 5.40, -0.285, -0.235, Q); for (const y of [4.86]) f(-0.525, -0.05, y - 0.014, y + 0.014, -0.275, -0.238, Q); p.box(-0.022, -0.002, 4.62, 4.74, -0.222, -0.198, '#6d5a34', [-1, 1, 0.35, 0], 'b');
  p.box(0.600, 0.645, 4.022, 5.40, -0.86, -0.32, G, P);
  // the inside of the wall, the desk, floor, ceiling, side walls
  const IN = [4, 2.4, 0.95, 0]; p.quad([0.62, 3.2, -0.302], [-0.62, 3.2, -0.302], [-0.62, 4, -0.302], [0.62, 4, -0.302], '#7d7462', IN); p.box(-1.05, 1.05, 3.895, 3.94, -1.08, -0.33, '#7a5638', [3, 1.1, 0.55, 0]); p.quad([-2.1, 3.2, -3.0], [-2.1, 3.2, -0.3], [-2.1, 5.8, -0.3], [-2.1, 5.8, -3.0], '#7d7462', IN); p.quad([2.2, 3.2, -0.3], [2.2, 3.2, -3.0], [2.2, 5.8, -3.0], [2.2, 5.8, -0.3], '#7d7462', IN); p.quad([-2.1, 3.2, -0.3], [2.2, 3.2, -0.3], [2.2, 3.2, -3.0], [-2.1, 3.2, -3.0], '#5d432e', [3, 1.4, 0.8, 0]); p.quad([-2.1, 5.8, -3.0], [2.2, 5.8, -3.0], [2.2, 5.8, -0.3], [-2.1, 5.8, -0.3], '#8f8878', IN); p.box(-2.1, 2.2, 5.45, 5.6, -2.0, -1.84, '#4d3a2a', [3, 1.2, 0.85, 0]); p.box(-2.1, 2.2, 3.2, 3.42, -3.0, -2.96, '#4d3a2a', [3, 1.2, 0.8, 0], 'b');
  // a shelf with books, and one empty place on it
  p.box(-1.75, -0.35, 4.98, 5.01, -2.98, -2.76, '#5b4330', [3, 1.1, 0.7, 0]); { const rnd = seededRandom(17); let x = -1.70; while (x < -0.45) { const w = 0.022 + rnd() * 0.03, h = 0.17 + rnd() * 0.09; if (x < -1.18 || x > -0.86) p.box(x, x + w, 5.01, 5.01 + h, -2.95, -2.82, ['#5a3a30', '#3d4a52', '#6a5a3a', '#44523f', '#6a4a4a', '#8a8068'][Math.floor(rnd() * 6)], [4, 0.5, 0.8, 0], 'b'); x += w + 0.002; } }
  return p.done();
}
// Water that stands on the sill in beads.
function dwBeads() {
  const L = [], rnd = seededRandom(5), n = earthLite() ? 30 : 90; for (let i = 0; i < n; i++) { const r = 0.0022 + 0.006 * rnd() ** 3, x = (rnd() - 0.5) * 1.5, z = -0.18 + 0.34 * rnd(); if (Math.hypot(x - 0.1, (z + 0.07) * 1.5) < 0.05) continue; L.push(placed(new THREE.SphereGeometry(r, 8, 4, 0, TAU, 0, Math.PI / 2), x, 4.0, z, 0, rnd() * 3, 0, 1 + rnd() * 0.5, 0.55, 1)); } return mergeAll(L);
}
function dwTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
// The child's drawing of the room (js/room.js): a house, a tree, grass, somebody.
const dwDrawing = () => dwTex(256, 182, (x, w, h) => { x.fillStyle = '#efe8d4'; x.fillRect(0, 0, w, h); x.lineWidth = 6; x.lineCap = 'round'; const L = (c, P) => { x.strokeStyle = c; x.beginPath(); P.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.stroke(); }; for (let i = 0; i < 16; i++) L('#6aa03a', [[i * 17, h - 10], [i * 17 + 8, h - 28 - i % 3 * 6]]); L('#b8402a', [[70, 130], [70, 80], [105, 52], [140, 80], [140, 130], [70, 130]]); L('#e8b020', [[212, 30], [226, 30], [226, 44], [212, 44], [212, 30]]); L('#8a5a2a', [[190, 140], [190, 92]]); x.strokeStyle = '#3a8a3a'; x.beginPath(); x.arc(190, 78, 22, 0, TAU); x.stroke(); L('#4a6ab0', [[30, 120], [30, 146], [22, 160], [30, 146], [40, 160]]); });
const dwLinen = () => dwTex(256, 64, (x, w, h) => { x.fillStyle = '#d9cfb8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(190,112,58,0.55)'; x.fillRect(i * 32 + 6, 0, 9, h); x.fillStyle = 'rgba(150,120,80,0.25)'; x.fillRect(i * 32 + 22, 0, 2, h); } });
function dwCurtain(x0, x1, z) { const g = new THREE.PlaneGeometry(x1 - x0, 1.72, 40, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / (x1 - x0) + 0.5), k = 0.5 - p.getY(i) / 1.72; p.setZ(i, (0.020 + 0.010 * k) * Math.sin(u * 26 + 0.7 * Math.sin(k * 3)) + 0.008 * Math.sin(u * 61)); } g.translate((x0 + x1) / 2, 4.74, z); g.computeVertexNormals(); return g; }

// ---------- The hand ----------
// The child sits at the desk beside the window, behind the wall: only an arm and a hand come into the picture. The body is the one of the room (js/child.js); its bones rest along the axes, so an arm is laid by two directions.
const DWH = { S: new THREE.Vector3(0.124, 0.832, -0.04), up: new THREE.Vector3(0.024, -0.198, 0.059), fore: new THREE.Vector3(-0.010, -0.071, 0.170), pinch: new THREE.Vector3(0.048, 0.012, 0.087), turn: [0.02, -1.5, 0.2] };
function dwArm(k, side, wrist, hq) { // side: 1 left, -1 right; wrist: where, in the child's own frame; hq: how the hand is turned there
  const B = k.bones, n = side > 0 ? '_l' : '_r', f = v => v.clone().multiply(new THREE.Vector3(side, 1, 1)), a = DWH.up.length(), b = DWH.fore.length(), d = wrist.clone().sub(f(DWH.S)), L = Math.min(d.length(), (a + b) * 0.995), c = (a * a + L * L - b * b) / (2 * a * L); d.normalize(); const pole = new THREE.Vector3(0.35 * side, -1, -0.1); pole.addScaledVector(d, -pole.dot(d)).normalize();
  const u = d.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(Math.max(0, 1 - c * c))), w = d.clone().multiplyScalar(L).addScaledVector(u, -a).normalize(), qa = new THREE.Quaternion().setFromUnitVectors(f(DWH.up).normalize(), u), qf = new THREE.Quaternion().setFromUnitVectors(f(DWH.fore).normalize(), w);
  B['arm' + n].quaternion.copy(qa); B['fore' + n].quaternion.copy(qa).invert().multiply(qf); B['hand' + n].quaternion.copy(qf).invert().multiply(hq);
}
function dwFingers(k, g) { // the right hand. g 0: on its way, 1: finger and thumb hold the bead. A finger bends about y, towards the palm
  const B = k.bones, F = (n, x, y, z = 0) => { if (B[n]) B[n].rotation.set(x, y, z); }, m = (a, b) => a + (b - a) * g; F('i0_r', 0.05, m(0.14, 0.50)); F('i1_r', 0, m(0.24, 0.62)); F('i2_r', 0, m(0.16, 0.18)); F('m0_r', 0.05, m(0.30, 0.86)); F('m1_r', 0, m(0.42, 0.95)); F('m2_r', 0, m(0.26, 0.5)); F('r0_r', 0, m(0.40, 0.98)); F('r1_r', 0, m(0.50, 1.0)); F('r2_r', 0, m(0.3, 0.5)); F('q0_r', -0.05, m(0.46, 1.0)); F('q1_r', 0, m(0.5, 0.9)); F('q2_r', 0, m(0.3, 0.5)); F('t0_r', m(-0.05, 0.12), m(0.02, 0.40)); F('t1_r', m(0, 0.16), m(0.05, 0.26)); F('t2_r', 0, m(0, 0.12));
}

// ---------- The picture ----------
function dayPicture() {
  dayReady(); const lite = earthLite(), U = dwUniforms(), s = new THREE.Scene(), g = new THREE.Group(), own = []; g.position.copy(DW.O); s.add(g); s.environment = R.scene.environment; const cam = new THREE.PerspectiveCamera(31, window.innerWidth / window.innerHeight, 0.4, 900);
  const M = (o, d) => { const m = dwMat(new THREE.MeshStandardMaterial(o), U, d); own.push(m); return m; }, add = (geo, m, o = {}) => { const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.castShadow = !!o.cast; q.receiveShadow = o.got !== false; if (o.order) q.renderOrder = o.order; (o.into || g).add(q); return q; };
  const stone = M({ vertexColors: true }, { STONED: '' }), floor = M({ vertexColors: true, transparent: true }, { STONED: '', GROUND: '' });
  add(new THREE.SphereGeometry(700, 32, 24), dwShade(U, 'gl_FragColor = vec4(daySky(normalize(vP - (cameraPosition - uO))), 1.0);', { side: THREE.BackSide, transparent: false }), { got: false, order: -5 });
  const street = dwStreet(), low = new THREE.Group(); low.scale.y = -1; g.add(low); add(street, stone, { got: false }); add(street, stone, { got: false, into: low }); add(dwGround(), floor, { got: false, order: 1 }); add(dwFront(), stone);
  const back = new THREE.PlaneGeometry(4.3, 2.6); { const q = back.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * 4.3 / 1.25, q.getY(i) * 2.6 / 1.25); } back.translate(0.05, 4.5, -3.0); const paper = roomPaper(), draw = dwDrawing(), linen = dwLinen(); add(back, M({ map: paper, roughness: 0.95 })); { const d = new THREE.PlaneGeometry(0.62, 0.44); d.rotateZ(0.03); d.translate(-1.20, 4.70, -2.985); add(d, M({ map: draw, roughness: 0.95 })); }
  const cloth = M({ map: linen, roughness: 0.95, side: THREE.DoubleSide }, { CLOTH: '' }); add(dwCurtain(-0.70, -0.47, -0.36), cloth);
  // the lamp of the room, with a cord that ends in a bead
  const L = [0.34, 3.94, -0.66], cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n), iron = M({ color: '#4a5a52', roughness: 0.45 }), brass = M({ color: '#b08a48', roughness: 0.3 }), hood = M({ color: '#b08a5e', emissive: '#f29a42', emissiveIntensity: 1, roughness: 0.9, side: THREE.DoubleSide }); add(mergeAll([placed(cyl(0.075, 0.09, 0.03, 20), L[0], L[1] + 0.015, L[2]), placed(cyl(0.05, 0.075, 0.02, 20), L[0], L[1] + 0.04, L[2]), placed(cyl(0.011, 0.011, 0.36, 10), L[0], L[1] + 0.2, L[2])]), iron, { cast: true }); add(placed(new THREE.CylinderGeometry(0.055, 0.14, 0.16, 28, 1, true), L[0], L[1] + 0.40, L[2]), hood, { cast: true });
  const cord = new THREE.Group(); cord.position.set(L[0] + 0.045, L[1] + 0.335, L[2] + 0.095); g.add(cord); add(placed(cyl(0.0016, 0.0016, 0.10, 6), 0, -0.05, 0), brass, { into: cord, cast: true }); add(placed(new THREE.SphereGeometry(0.0075, 12, 9), 0, -0.106, 0), brass, { into: cord, cast: true });
  const bulb = new THREE.PointLight('#ffb468', 2.6, 4.6, 2.1); bulb.position.set(L[0], L[1] + 0.36, L[2]); g.add(bulb);
  const sun = new THREE.DirectionalLight('#ffeed6', 1.4), sky = new THREE.HemisphereLight('#c3d3ea', '#a08f78', 0.95); sun.target.position.set(0.15, 4.35, -0.45); sun.position.copy(sun.target.position).addScaledVector(DW.sun, 6); g.add(sun, sun.target); s.add(sky); /* not into the group: its own place says which way is up */ if (!lite) { sun.castShadow = true; const q = sun.shadow; q.mapSize.set(2048, 2048); q.camera.left = q.camera.bottom = -0.95; q.camera.right = q.camera.top = 0.95; q.camera.near = 3; q.camera.far = 9; q.bias = -0.0004; q.normalBias = 0.002; q.radius = 2.4; GFX.shadowDue = true; }
  // the spear, as long as a pencil: it leans in the corner of the closed casement
  if (typeof makeSpearModel === 'function') { const w = makeSpearModel(WEAPONS.scrap_spear), foot = new THREE.Vector3(0.135, 4.003, -0.035), tip = new THREE.Vector3(0.016, 4.186, -0.208), k = foot.distanceTo(tip) / (w.userData.length + 0.175); w.scale.set(k * 2.8, k * 2.8, k); w.position.copy(tip); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tip.clone().sub(foot).normalize()); const at = new Map(); w.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const m = o.material; if (!at.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = m.userData; c.defines = Object.assign({}, m.defines, { NO_HILL: '', NO_CLOUD: '' }); at.set(m, c); own.push(c); } o.material = at.get(m); }); /* the same matter, but not lifted by the hills of the world one stands on */ g.add(w); }
  add(dwBeads(), M({ color: '#6f7674', roughness: 0.05 }), { got: false });
  // panes: the houses across the street and the morning over them, very faint; drops that have not run down yet
  const glass = dwShade(U, `vec3 v = normalize(vP - (cameraPosition - uO)); vec2 q = vP.xy; vec2 c = q / 0.021, i = floor(c), o = fract(c) - 0.5; float r = dh(i), rr = 0.10 + 0.26 * dh(i + 9.0); vec2 e = o - (vec2(dh(i + 3.0), dh(i + 5.0)) - 0.5) * 0.4; float drop = r > 0.80 ? smoothstep(rr, rr * 0.7, length(e)) : 0.0;
    vec3 n = normalize(vec3((dn(q * 5.0) - 0.5) * 0.030 + drop * e.x * 3.0, (dn(q * 4.0 + 7.0) - 0.5) * 0.020 + drop * e.y * 3.0, 1.0)), d = reflect(v, n); vec3 h = vP + d * ((11.5 - vP.z) / max(d.z, 0.05)); float roof = roofs(h.x) , above = smoothstep(-0.15, 0.15, h.y - roof); vec2 w = vec2(fract(h.x / 2.1) - 0.5, fract(h.y / 2.9) - 0.55); float win = step(abs(w.x), 0.20) * step(abs(w.y), 0.26); vec3 wall = vec3(0.20, 0.19, 0.18) * (0.7 + 0.5 * dn(h.xy * 0.8)) * (1.0 - 0.55 * win);
    vec3 col = mix(wall, daySky(d) * 1.1, above); float f = 0.055 + 0.9 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); gl_FragColor = vec4(col * f * (1.0 + 0.4 * uClear) + drop * (0.10 + 0.35 * smoothstep(0.0, -0.2, e.y)) * daySun(vP + vec3(0.0, 0.0, 0.03)) * 0.35, 0.34);`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); add(new THREE.PlaneGeometry(0.475, 1.245).translate(-0.2875, 4.7175, -0.262), glass, { got: false, order: 4 });
  // the light that stands in the room, and what floats in it
  if (!lite) add(new THREE.BoxGeometry(2.7, 1.9, 1.5).translate(0.55, 4.6, -1.06), dwShade(U, 'vec3 e = cameraPosition - uO, d = normalize(vP - e); float t1 = distance(vP, e), t0 = max((-0.31 - e.z) / d.z, 0.0), st = (t1 - t0) / 14.0, k = 0.0; for (int i = 0; i < 14; i++) { vec3 q = e + d * (t0 + (float(i) + dh(gl_FragCoord.xy)) * st); k += daySun(q) * (0.6 + 0.8 * dn(q.xy * 3.0 + vec2(q.z * 2.0 - uSec * 0.04, uSec * 0.03))); } gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * k * st * 0.085 * (0.8 + 0.6 * uClear), 1.0);', { side: THREE.BackSide, blending: THREE.AdditiveBlending }), { got: false, order: 3 });
  { const n = lite ? 90 : 240, P = [], rnd = seededRandom(23), q = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) P.push(-0.5 + rnd() * 1.6, 3.95 + rnd() * 1.2, -0.30 - rnd() * 1.25); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uPx: { value: 1 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform float uPx; varying float vK; ${DW_GLSL} void main() { vec3 p = position; float a = dh(position.xy * 91.0) * 6.28, b = dh(position.yz * 57.0); p += vec3(0.05 * sin(uSec * (0.10 + 0.12 * b) + a) + 0.012 * sin(uSec * 0.7 + a * 3.0), 0.04 * sin(uSec * (0.08 + 0.1 * b) + a * 2.0) - 0.003 * uSec * b, 0.05 * cos(uSec * 0.11 + a)); vK = daySun(p) * (0.25 + 0.75 * b * b) * (0.6 + 0.4 * sin(uSec * (0.8 + b) + a)); vec4 v = viewMatrix * vec4(p + uO, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, uPx * (0.0020 + 0.0034 * b) / -v.z); }`, fragmentShader: 'uniform float uClear; varying float vK; void main() { vec2 e = gl_PointCoord - 0.5; gl_FragColor = vec4(vec3(1.0, 0.90, 0.74) * vK * smoothstep(0.5, 0.1, length(e)) * (0.95 + 0.5 * uClear), 1.0); }' }); const d = new THREE.Points(q, m); d.frustumCulled = false; d.renderOrder = 5; g.add(d); own.push(m); DW.dust = m.uniforms.uPx; }
  const P = { scene: s, camera: cam, sun: DW.sun.clone(), last: -1, kid: null, bus: null };
  P.at = sec => { dwStep(P, U, sec, { bulb, hood, cord, sun, sky, L, g, low, add, M, own }); };
  P.free = () => { s.traverse(o => { if (!o.isMesh && !o.isPoints) return; if (!o.geometry.userData.keep && !(DW.bus && (o.geometry === DW.bus.body || o.geometry === DW.bus.wheel))) { if (o.isPoints || o.isSkinnedMesh) o.geometry.dispose(); } }); if (P.kid) P.kid.root.traverse(o => { const m = o.material; if (m) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].dispose(); m.dispose(); } }); for (const m of own) m.dispose(); for (const t of [paper, draw, linen, DW.stone]) if (t) t.dispose(); if (sun.shadow.map) sun.shadow.map.dispose(); if (DW.bus && DW.bus.own) { DW.bus.body.dispose(); DW.bus.wheel.dispose(); } DW.stone = DW.bus = DW.live = DW.dust = null; };
  DW.live = P; R.picture = P; P.at(0); return P;
}
// One moment of it. sec: seconds since the picture came.
function dwStep(P, U, sec, q) {
  const off = DAY_OFF, e = (a, b) => { const t = clamp((sec - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, cam = P.camera, O = DW.O; U.uSec.value = sec; const day = U.uClear.value = e(off + 0.2, off + 4.5);
  { const k = sec / DAY_LEN; cam.position.set(O.x + DW.eye[0] - 0.05 * k, DW.eye[1] - 0.015 * k + 0.0015 * Math.sin(sec * 0.6), O.z + DW.eye[2] - 0.13 * k); cam.lookAt(O.x - 0.14, 4.415 - 0.004 * k, O.z); const a = window.innerWidth / window.innerHeight; cam.aspect = a; cam.fov = a < 1.6 ? 2 * Math.atan(Math.tan(31 * Math.PI / 360) * Math.min(1.35, 1.6 / a)) * 180 / Math.PI : 31; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (DW.dust) DW.dust.value = window.innerHeight * (R.renderer.getPixelRatio() || 1) / Math.tan(cam.fov * Math.PI / 360) / 2; }
  const lit = sec < off ? 1 : Math.max(0, 1 - (sec - off) / 0.09); q.bulb.intensity = 2.6 * lit; q.hood.emissiveIntensity = 1.5 * lit;
  // the bus: from the left, behind the corner of the house, gone
  if (!P.bus && DW.bus) { const G = P.bus = new THREE.Group(), m = q.M({ vertexColors: true }, { CAR: '' }), two = [G, new THREE.Group()]; P.bus2 = two[1]; q.g.add(G); q.low.add(two[1]); P.wheels = []; for (const t of two) { q.add(DW.bus.body, m, { into: t, got: false }); for (const [x, z] of [[1.08, 3.1], [-1.08, 3.1], [1.08, -2.5], [-1.08, -2.5]]) { const w = q.add(DW.bus.wheel, m, { into: t, got: false }); w.position.set(x, 0.48, z); w.userData.s = x < 0 ? 1 : 0; P.wheels.push(w); } } }
  if (P.bus) { const u = -13.5 + (sec - 0.9) * 6.4, [x, z] = dwAt(u, 14.9 - u * 0.05), seen = u < 16; for (const t of [P.bus, P.bus2]) { t.visible = seen; t.position.set(x, 0.012 * Math.sin(sec * 9), z); t.rotation.y = DW.ax + Math.PI / 2 + 0.05; } for (const w of P.wheels) w.rotation.set((w.userData.s ? -1 : 1) * u / 0.48, w.userData.s ? Math.PI : 0, 0); }
  // the arm
  if (!P.kid && typeof CHILD === 'object' && CHILD.gltf) { const k = P.kid = new RoomChild(CHILD.gltf); CHILD.gltf = null; k.root.rotation.y = -Math.PI / 2; k.root.position.set(0.76, 3.335, -0.49); k.root.traverse(o => { if (o.isSkinnedMesh && !o.material.userData.dw) { dwMat(o.material, U, { KID: '' }); o.material.userData.dw = true; o.material.needsUpdate = true; } }); q.g.add(k.root); }
  const pull = 0.016 * (e(off - 0.35, off) - e(off + 0.25, off + 0.6)), swing = sec > off + 0.6 ? Math.exp(-(sec - off - 0.6) * 0.9) * Math.sin((sec - off - 0.6) * 9.5) * 0.10 : 0; q.cord.rotation.z = swing; q.cord.position.y = q.L[1] + 0.335 - pull;
  if (P.kid) {
    const k = P.kid, come = e(off - 4.2, off - 1.4), go = e(off + 1.0, off + 4.2), hold = e(off - 1.55, off - 0.85) - e(off + 0.45, off + 0.95), bead = new THREE.Vector3(q.cord.position.x, q.cord.position.y - 0.106, q.cord.position.z), T = new THREE.Vector3(1.02, 4.05, -0.60).lerp(bead, come * (1 - go)); T.y += 0.05 * Math.sin(Math.PI * come * (1 - go)) - 0.02 * (1 - come); T.x += 0.022 * (1 - hold) * come * (1 - go); const near = 1 - come * (1 - go); T.y += 0.002 * Math.sin(sec * 1.7) * near;
    const p = new THREE.Vector3(T.z - k.root.position.z, T.y - k.root.position.y, k.root.position.x - T.x), h = new THREE.Quaternion().setFromEuler(new THREE.Euler(DWH.turn[0] + 0.2 * near, DWH.turn[2], DWH.turn[1] + 0.2 * near, 'YXZ')); p.sub(DWH.pinch.clone().applyQuaternion(h)); dwArm(k, -1, p, h); dwArm(k, 1, new THREE.Vector3(0.12, 0.50, 0.16), new THREE.Quaternion()); dwFingers(k, hold);
  }
  // a very soft street, the bus, and the click
  if (sec !== P.last && P.last >= 0 && sec - P.last < 0.5 && typeof canPlay === 'function' && canPlay()) { const at = t => P.last < t && sec >= t, was = typeof cageS === 'function' ? cageS : f => f(); if (at(0.15)) was(() => { hiss(7, 0.020, 'lowpass', 520, 420, 0, -0.3, 0.4); }); if (at(1.2)) was(() => { hiss(3.4, 0.028, 'bandpass', 900, 520, 0, -0.5, 0.5); voice('triangle', 180, 235, 3.0, 0.007, 0, -0.45, 0.8); }); if (at(7)) was(() => { hiss(9, 0.016, 'lowpass', 460, 420, 0, -0.3, 0.4); }); if (at(off)) was(() => { hiss(0.03, 0.07, 'highpass', 2600, 1800, 0, 0.25, 0.8); voice('square', 1500, 620, 0.018, 0.035, 0.004, 0.25, 0.001); }); }
  P.last = sec;
}
