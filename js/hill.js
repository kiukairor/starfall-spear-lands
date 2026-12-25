// The Hill: one picture inside the last flight, over Nocturne. The music goes, the light slows down until there is only wind, and far below
// in black land stands a ring of forty small lights round a stone with your name. Afterwards the lights stay and the people go.
// The very last picture of the game is here too: the Gate from far away, and the rain that comes through it.
//   A leg of the last flight (js/ending.js) with its own clock (HILL.t), which waits at five places until somebody has finished speaking.
//   Everything on the hill is lit in the shaders by the same forty lanterns: hillLamp(i) says where each one is, for the grass, the stone and
//   the people alike. Seven calls in all, and the same picture on a weak computer with less grass and rounder people.

const HILL_LAMPS = 40, HILL_LIFT = -600; // the hill lies this far below the flight, out of sight of everything else
const HILL_SAYS = {
  stone: ['aria', 'A lantern, a small hill, a stone with your name. The first time, I dropped you. I have not dropped you since.'],
  held: ['aria', 'Then I stopped their evening, so that it would not be over. Nine hundred years.'],
  left: ['aria', 'They left the lanterns burning. Forty. A boy counts them. Nobody has told him what they are for.'],
  ves: ['ves', 'Oh. A light. Somebody write down the time.'],
};
const hillLeg = () => ({ k: 'hill', age: 'nocturne', key: 3, beat: FINALE.home + 32, radio: [['aria', 'The fourth. Look down.']] });
// Beats of the picture, in seconds of its own clock.
const HT = { dark: 6.2, look: 7.2, stone: 12.2, down: 20.5, held: 26.4, cross: 27.2, left: 34.6, empty: 45.5, page: 46.4, ves: 52.0, over: 56.4 };

const HILL_LIT = `
  uniform float T, fade, setT, night; uniform vec3 ship; uniform vec4 beam;
  float hh1(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5453); }
  float hillH(vec2 p) { float r = length(p); return 3.0 * (1.0 - smoothstep(1.2, 17.0, r)) + 0.12 * sin(p.x * 0.7 + 1.0) * sin(p.y * 0.6) * smoothstep(1.5, 6.0, r) - 0.9 * smoothstep(16.0, 60.0, r); }
  float hillA(float i) { return (i + 0.32 * (hh1(i) - 0.5)) * 0.15707963; }
  float hillR(float i) { return 8.6 + 1.1 * (hh1(i + 40.0) - 0.5); }
  float hillS(float i) { return clamp((setT - 5.6 * hh1(i + 80.0)) / 1.9, 0.0, 9.0); } // 0 held, 1 on the ground, and then the walk away
  vec3 hillLamp(float i) { float a = hillA(i), s = smoothstep(0.0, 1.0, hillS(i)), r = hillR(i) - mix(0.44, 0.62, s); vec2 p = vec2(sin(a), cos(a)) * r; return vec3(p.x, hillH(p) + mix(1.03 + 0.03 * sin(T * 0.8 + i), 0.15, s), p.y); }
  float flick(float i) { return 0.90 + 0.07 * sin(T * 5.3 + i * 7.0) + 0.05 * sin(T * 12.1 + i * 3.0); }
  const vec3 WARM = vec3(1.0, 0.56, 0.22);
  vec3 hillAir(vec3 d) { float up = max(d.y, 0.0), w = pow(max(dot(normalize(d.xz + vec2(1e-4)), normalize(vec2(-0.34, -1.0))), 0.0), 2.5); vec3 c = mix(vec3(0.034, 0.045, 0.092), vec3(0.0062, 0.0088, 0.0240), smoothstep(0.0, 0.55, up)); return (c + vec3(0.125, 0.044, 0.040) * w * exp(-up * 15.0) + vec3(0.016, 0.012, 0.034) * w * exp(-up * 4.0)) * night; }
  vec3 lampsAt(vec3 p, vec3 n, float wrap) { // the nearest ones exactly, the rest of the ring as a soft ring
    float c = atan(p.x, p.z) / 0.15707963, b = floor(c + 0.5); vec3 L = vec3(0.0);
    for (int k = -LAMPS; k <= LAMPS; k++) { float i = mod(b + float(k) + 40.0, 40.0); vec3 d = hillLamp(i) - p; float q = dot(d, d), l = sqrt(q); L += WARM * flick(i) * max((dot(n, d / l) + wrap) / (1.0 + wrap), 0.0) / (0.42 + q * 1.05); }
    float r = length(p.xz); float mid = smoothstep(0.2, 3.5, r); vec2 o = p.xz / max(r, 0.01) * mid; vec3 to = normalize(vec3(o.x * (8.2 - r), 0.9 - (p.y - hillH(p.xz)) * 0.6 * mid, o.y * (8.2 - r)) + vec3(0.001)); L += WARM * 0.30 * exp(-abs(r - 8.2) * 0.23) * mix(0.42 + 0.20 * length(n.xz), max((dot(n, to) + 0.6) / 1.6, 0.0), mid); return L; }
  vec3 skyAt(vec3 p, vec3 n) { vec3 d = ship - p; float q = dot(d, d); return vec3(0.150, 0.190, 0.330) * night * (0.45 + 0.40 * n.y + 0.28 * max(dot(n, vec3(-0.62, 0.42, -0.66)), 0.0)) + beam.rgb * beam.a * max((dot(n, normalize(d)) + 0.25) / 1.25, 0.0) * 340.0 / (120.0 + q); }
`;
const HILL_OUT = `gl_FragColor.rgb *= fade;
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 170.0;`; // the last line: black does not come in steps

// ---------- The people: two bodies, twenty of each ----------

// Part 0 skirt or coat · 1 upper body · 2 head · 3 arms. m: 0 cloth · 1 skin · 2 hair · 3 glove. Faces +z, 1.7 m.
function mournerGeometry(woman, lite) {
  const list = [], N = lite ? 12 : 26, add = (g, part, m) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = part; a[i * 2 + 1] = m; } g.setAttribute('pm', new THREE.BufferAttribute(a, 2)); g.deleteAttribute('uv'); list.push(g); };
  const lathe = (pts, folds, deep, sz = 1) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), N), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), low = clamp(1 - y / 1.0, 0, 1), k = 1 + deep * low * Math.sin(a * folds + Math.sin(a * 3) * 0.8); P.setXYZ(i, x * k, y, z * k * sz); } g.computeVertexNormals(); return g; };
  const tube = (p, q, r0, r1) => { const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), d = b.clone().sub(a), l = d.length(); return new THREE.CylinderGeometry(r1, r0, l, lite ? 5 : 9, 1).applyMatrix4(new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)), new THREE.Vector3(1, 1, 1))); };
  if (woman) { add(lathe([[0.50, 0], [0.47, 0.12], [0.40, 0.38], [0.31, 0.66], [0.21, 0.88], [0.135, 1.0], [0.12, 1.04]], 9, 0.085), 0, 0); add(lathe([[0.120, 1.0], [0.125, 1.08], [0.150, 1.18], [0.158, 1.26], [0.150, 1.33], [0.165, 1.37]], 2, 0, 0.74), 1, 0); add(lathe([[0.165, 1.365], [0.12, 1.405], [0.052, 1.43], [0.046, 1.52]], 2, 0, 0.78), 1, 1); }
  else { add(lathe([[0.29, 0.06], [0.275, 0.30], [0.235, 0.62], [0.195, 0.90], [0.175, 1.04]], 5, 0.05, 0.82), 0, 0); add(lathe([[0.170, 1.0], [0.180, 1.12], [0.205, 1.27], [0.215, 1.37], [0.185, 1.43], [0.085, 1.47]], 2, 0, 0.66), 1, 0); add(lathe([[0.066, 1.45], [0.060, 1.55]], 2, 0), 1, 1); add(lathe([[0.075, 1.455], [0.071, 1.505]], 2, 0), 1, 3); }
  const top = woman ? 1.585 : 1.635, S = (r, w, h) => new THREE.SphereGeometry(r, lite ? 10 : 20, lite ? 8 : 16, 0, TAU, 0, Math.PI).scale(w, h, 1);
  { const g = S(0.104, 0.80, 1.16), P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y < 0) { x *= 1 + y * 2.6; z *= 1 + y * 1.0; } if (z > 0.05 && Math.abs(x) < 0.02) z += 0.018 * Math.exp(-Math.pow((y + 0.012) / 0.022, 2)); P.setXYZ(i, x, y + top, z * 0.96); } g.computeVertexNormals(); add(g, 2, 1); }
  { const g = S(0.113, 0.86, 1.10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), front = z > 0.02 && y < 0.055 ? 0.62 : 1; P.setXYZ(i, x * front, y * (front < 1 ? 0.8 : 1) + top + 0.012, (front < 1 ? 0.02 : z) - 0.012); } g.computeVertexNormals(); add(g, 2, 2); } if (woman) add(new THREE.SphereGeometry(0.056, lite ? 7 : 12, lite ? 6 : 9).translate(0, top + 0.055, -0.115), 2, 2);
  for (const s of [-1, 1]) { const w = woman ? 0.152 : 0.195, r = woman ? 0.030 : 0.047, sh = [s * w, woman ? 1.335 : 1.385, 0], el = [s * (w + 0.045), 1.12, 0.10], ha = [s * 0.035, 1.12, 0.40]; add(tube(sh, el, r * 1.15, r), 3, 0); add(new THREE.SphereGeometry(r * 1.02, 7, 5).translate(...el), 3, 0); add(tube(el, ha, r, r * 0.72), 3, woman ? 3 : 0); add(new THREE.SphereGeometry(0.036, 8, 6).scale(0.8, 1, 1.25).translate(ha[0], ha[1], ha[2] + 0.02), 3, woman ? 3 : 1); }
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const [name, size] of [['position', 3], ['normal', 3], ['pm', 2]]) { const A = new Float32Array(n * size); let o = 0; for (const g of list) { A.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(A, size)); } for (const g of list) g.dispose(); return out;
}
const MOURN_VERT = woman => `attribute vec2 pm; attribute float who; varying vec3 vP, vN, vR; varying vec2 vM; varying float vWho, vUp; uniform float cross;
  ${HILL_LIT}
  mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
  void main() { float i = who, black = step(39.5, i), h = hh1(i + 7.0); vec3 p = position, n = normal; vR = position; vM = pm; vWho = who;
    float s = hillS(i) * (1.0 - black), stoop = sin(3.14159 * clamp(s, 0.0, 1.0)), gone = max(0.0, s * 1.9 - 1.9 - 0.7), turn = smoothstep(0.0, 1.5, gone), walk = max(0.0, gone - 0.7) * (0.62 + 0.2 * h);
    // The light goes over from behind the stone to the front: each face follows it.
    float a = hillA(i), r = hillR(i); if (black > 0.5) { a = 2.86; r = 13.4; } vec2 at = vec2(sin(a), cos(a)) * (r + walk);
    float see = smoothstep(0.0, 1.3, cross - 1.5 * (0.5 - 0.5 * -cos(a)) - 0.5 * h) * (1.0 - smoothstep(6.6, 8.4, cross - h)); vUp = see;
    float bow = mix(0.62 + 0.14 * h, -0.62 - 0.12 * h, see); bow = mix(bow, 0.30, turn); float waist = 0.10 + 0.03 * sin(T * 0.7 + i) + 0.95 * stoop - 0.12 * see;
    if (pm.x > 1.5 && pm.x < 2.5) { vec3 q = vec3(0.0, ${woman ? '1.46' : '1.50'}, -0.01); p = rx(bow) * (p - q) + q; n = rx(bow) * n; }
    if (pm.x > 2.5) { vec3 q = vec3(0.0, ${woman ? '1.335' : '1.385'}, 0.0); float d = 1.05 * smoothstep(0.75, 1.3, s) + 1.05 * black - 0.35 * stoop; p = rx(d) * (p - q) + q; n = rx(d) * n; }
    if (pm.x > 0.5) { vec3 q = vec3(0.0, 1.0, 0.0); p = rx(waist) * (p - q) + q; n = rx(waist) * n; } else { p.z -= 0.10 * stoop * smoothstep(0.4, 1.0, p.y); p.x += 0.02 * sin(T * 1.1 + i + p.y * 3.0) * smoothstep(0.9, 0.0, p.y); }
    p *= 0.93 + 0.13 * hh1(i + 21.0); p.y += abs(sin(walk * 4.4)) * 0.025 * turn;
    float f = a + 3.14159 * (1.0 - turn) + turn * 0.35 * (h - 0.5), c = cos(f), sn = sin(f); // towards the stone; then away from it
    p = vec3(p.x * c + p.z * sn, p.y, -p.x * sn + p.z * c); n = vec3(n.x * c + n.z * sn, n.y, -n.x * sn + n.z * c); p += vec3(at.x, hillH(at), at.y); vP = p; vN = n; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const MOURN_FRAG = woman => `varying vec3 vP, vN, vR; varying vec2 vM; varying float vWho, vUp;
  ${HILL_LIT}
  void main() { vec3 n = normalize(vN); float id = floor(vWho + 0.5), h = hh1(id + 11.0), g = hh1(id + 61.0), black = step(39.5, vWho);
    vec3 cloth = ${woman ? 'h < 0.3 ? vec3(0.092, 0.018, 0.026) : h < 0.55 ? vec3(0.024, 0.026, 0.066) : h < 0.78 ? vec3(0.105, 0.094, 0.086) : vec3(0.020, 0.040, 0.036)' : 'h < 0.6 ? vec3(0.022, 0.021, 0.028) : vec3(0.040, 0.024, 0.026)'};
    if (black > 0.5) cloth = vec3(0.006); vec3 c = cloth * (0.8 + 0.4 * sin(atan(vR.x, vR.z) * 9.0) * ${woman ? '0.5' : '0.0'} * step(vR.y, 1.0));
    vec3 skin = mix(vec3(0.40, 0.25, 0.19), vec3(0.13, 0.070, 0.045), g * g), hair = g < 0.4 ? vec3(0.045, 0.03, 0.022) : g < 0.75 ? vec3(0.12, 0.07, 0.04) : vec3(0.34, 0.33, 0.32);
    if (vM.y > 0.5) { if (vM.y < 1.5) { c = skin; if (vM.x > 1.5 && vM.x < 2.5 && vR.z > 0.0) { vec2 f = vec2(abs(vR.x), vR.y - ${woman ? '1.585' : '1.635'}); float eye = exp(-pow(length((f - vec2(0.032, 0.012)) * vec2(1.0, 1.7)) / 0.0155, 2.0)), brow = exp(-pow(length((f - vec2(0.034, 0.036)) * vec2(0.55, 2.4)) / 0.016, 2.0)), mouth = exp(-pow(length((f - vec2(0.0, -0.056)) * vec2(0.42, 2.6)) / 0.0115, 2.0)), white = exp(-pow(length((f - vec2(0.032, 0.012)) * vec2(0.75, 1.6)) / 0.0095, 2.0)); c *= 1.0 - 0.62 * eye - 0.38 * brow - 0.45 * mouth; c = mix(c, vec3(0.62), white * vUp * 0.65); c = mix(c, vec3(0.02), vUp * exp(-pow(length(f - vec2(0.032, 0.0145)) / 0.0062, 2.0))); } } else if (vM.y < 2.5) c = hair; else c = vec3(0.36, 0.34, 0.32); }
    if (black > 0.5) c = vM.x > 2.5 && vM.y > 0.5 && vR.x < 0.0 ? vec3(1.5) : vM.y > 0.5 && vM.y < 1.5 && vM.x < 2.5 ? vec3(0.20, 0.19, 0.20) : vec3(0.006); // one white glove
    vec3 v = normalize(cameraPosition - (vP + vec3(0.0, ${HILL_LIFT.toFixed(1)}, 0.0))); float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0); vec3 L = lampsAt(vP, n, 0.25), S = skyAt(vP, n);
    gl_FragColor = vec4(c * (L * 1.15 + S * 2.0) + rim * (L * 0.05 + S * 0.35), 1.0);
    ${HILL_OUT}
  }`;

// ---------- The hill ----------

function buildHill(F) {
  const lite = GFX.quality === 'light', g = new THREE.Group(), rnd = seededRandom(40), u = { T: SC_TIME, fade: { value: 0 }, setT: { value: -1 }, night: { value: 1 }, ship: { value: new THREE.Vector3(0, 60, -90) }, beam: { value: new THREE.Vector4(0.62, 0.86, 1.0, 0) }, cross: { value: -9 } }, D = lite ? { LAMPS: 2, SMALL: 1 } : { LAMPS: 3 }; // SMALL: the slope once per corner instead of three times per dot, one grain instead of three, one size of star
  const add = (geometry, vertexShader, fragmentShader, o = {}) => { const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, u, o.u), defines: D, vertexShader, fragmentShader, extensions: { derivatives: true } }, o.m))); m.frustumCulled = false; g.add(m); return m; };
  // The land: fine near the stone, coarse where it is only black.
  const A = lite ? 48 : 96, B = lite ? 34 : 64, P = [], I = []; for (let j = 0; j <= B; j++) { const r = 420 * Math.pow(j / B, 2.6); for (let i = 0; i < A; i++) { const a = i / A * TAU; P.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (j < B) { const p = j * A + i, q = j * A + (i + 1) % A; I.push(p, p + A, q, q, p + A, q + A); } } }
  const land = new THREE.BufferGeometry(); land.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); land.setIndex(I);
  add(land, `varying vec3 vP, vS; ${HILL_LIT} void main() { vP = position; vP.y = hillH(position.xz); vec2 e = vec2(0.35, 0.0); vS = vec3(vP.y - hillH(position.xz + e), 0.35, vP.y - hillH(position.xz + e.yx)); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`,
    `varying vec3 vP, vS; ${HILL_LIT} ${HZ_NOISE}
#ifdef SMALL
      void main() { vec2 q = vP.xz; vec3 n = normalize(vS); float a = n2(q * 1.3), c = n2(q * vec2(17.0, 14.0)), b = c; n = normalize(n + vec3(c - 0.5, 0.0, a - 0.5) * 0.35); vec3 grass = mix(vec3(0.040, 0.052, 0.026), vec3(0.085, 0.078, 0.040), a) * (0.55 + 0.6 * c);
#else
      void main() { vec2 q = vP.xz; float e = 0.06, h0 = hillH(q), far = length(cameraPosition - (vP + vec3(0.0, ${HILL_LIFT.toFixed(1)}, 0.0))), close = smoothstep(26.0, 6.0, far); vec3 n = normalize(vec3(h0 - hillH(q + vec2(e, 0.0)), e, h0 - hillH(q + vec2(0.0, e))));
        float a = n2(q * 1.3), b = n2(q * vec2(9.0, 7.0)), c = n2(q * vec2(41.0, 33.0)); n = normalize(n + vec3(b - 0.5, 0.0, c - 0.5) * 0.7 * close); vec3 grass = mix(vec3(0.040, 0.052, 0.026), vec3(0.085, 0.078, 0.040), a) * (0.55 + 0.6 * b * mix(1.0, 0.4 + 1.2 * c, close));
#endif
        float worn = smoothstep(2.3, 0.7, length(q - vec2(0.0, 1.0)) + (b - 0.5)); grass = mix(grass, vec3(0.075, 0.055, 0.040) * (0.6 + 0.7 * c), worn * 0.8);
        vec3 col = grass * (lampsAt(vP, n, 0.35) * 1.3 + skyAt(vP, n) * 2.2); col = mix(col, hillAir(vec3(q.x, 0.0, q.y)) * 0.55, 0.92 * smoothstep(26.0, 240.0, length(q))); gl_FragColor = vec4(col, 1.0);
        ${HILL_OUT} }`);
  // Grass that moves, only where somebody will ever look closely.
  { const n = lite ? 420 : 3000, bl = [], ix = []; for (let i = 0; i < n; i++) { const r = 0.55 + 6.6 * Math.pow(rnd(), 0.75), a = rnd() * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 0.55 && z > -0.2 && z < 2.1 && rnd() < 0.8) continue; for (let k = 0; k < 3; k++) { const b = bl.length / 5, w = rnd() * TAU, X = x + (rnd() - 0.5) * 0.14, Z = z + (rnd() - 0.5) * 0.14, h = 0.07 + rnd() * 0.13, W = 0.0045 + rnd() * 0.004; bl.push(X - Math.cos(w) * W, 0, Z - Math.sin(w) * W, 0, w, X + Math.cos(w) * W, 0, Z + Math.sin(w) * W, 0, w, X + Math.sin(w) * h * 0.45, h, Z + Math.cos(w) * h * 0.45, 1, w); ix.push(b, b + 1, b + 2); } }
    const G2 = new THREE.BufferGeometry(), ps = [], ts = []; for (let i = 0; i < bl.length; i += 5) { ps.push(bl[i], bl[i + 1], bl[i + 2]); ts.push(bl[i + 3], bl[i + 4]); } G2.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); G2.setAttribute('tw', new THREE.Float32BufferAttribute(ts, 2)); G2.setIndex(ix);
    add(G2, `attribute vec2 tw; varying vec3 vP; varying float vK, vW; ${HILL_LIT} void main() { vP = position; vK = tw.x; vW = tw.y; vP.y += hillH(position.xz) - 0.01; vP.xz += tw.x * vec2(0.030, 0.012) * (sin(T * 1.7 + position.x * 1.3 + position.z * 0.9) + 0.5 * sin(T * 4.1 + position.x * 5.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`,
      `varying vec3 vP; varying float vK, vW; ${HILL_LIT} void main() { vec3 n = normalize(vec3(sin(vW) * 0.5, 0.9, cos(vW) * 0.5)); gl_FragColor = vec4(mix(vec3(0.030, 0.040, 0.018), vec3(0.15, 0.14, 0.065), vK) * (lampsAt(vP, n, 0.7) * 1.1 + skyAt(vP, n) * 2.0), 1.0); ${HILL_OUT} }`, { m: { side: THREE.DoubleSide } }); }
  // The stone.
  const S = hillStone(); { const m = add(S.geometry, `varying vec3 vP, vN; varying vec2 vUv; ${HILL_LIT} void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz - vec3(0.0, ${HILL_LIFT.toFixed(1)}, 0.0); vN = normalize(mat3(modelMatrix) * normal); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    `uniform sampler2D map, bump; varying vec3 vP, vN; varying vec2 vUv; ${HILL_LIT}
      void main() { vec3 n = normalize(vN), t = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-4, 0.0, 0.0)), b = cross(n, t); vec3 c = texture2D(map, vUv).rgb;
        { vec2 e = vec2(1.0 / 640.0, 1.0 / 1080.0); float h = texture2D(bump, vUv).g; n = normalize(n + t * (texture2D(bump, vUv - vec2(e.x, 0.0)).g - texture2D(bump, vUv + vec2(e.x, 0.0)).g) * 1.6 + b * (texture2D(bump, vUv - vec2(0.0, e.y)).g - texture2D(bump, vUv + vec2(0.0, e.y)).g) * 1.6); }
        vec3 v = normalize(cameraPosition - (vP + vec3(0.0, ${HILL_LIFT.toFixed(1)}, 0.0))); vec3 L = lampsAt(vP, n, 0.05), low = vec3(-0.75, hillH(vec2(-0.75, 1.15)) + 0.22, 1.15) - vP; float q = dot(low, low); L += WARM * flick(3.0) * 1.0 * max(dot(n, normalize(low)), 0.0) / (0.35 + q); // one lantern somebody has put down in front of it
        gl_FragColor = vec4(c * (L * 1.5 + skyAt(vP, n) * 2.6) + pow(max(dot(n, normalize(normalize(low) + v)), 0.0), 26.0) * WARM * 0.05, 1.0); ${HILL_OUT} }`, { u: { map: { value: S.map }, bump: { value: S.bump } } }); m.position.set(0, 3.0, 0); m.rotation.z = 0.045; }
  // The sky over it: hills, the edge of the evening, and stars that do not move.
  add(new THREE.SphereGeometry(600, 32, 20), 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `varying vec3 vD; ${HILL_LIT}
    float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5453); }
    void main() { vec3 d = normalize(vD); float a = atan(d.x, d.z); vec3 c = hillAir(d);
#ifdef SMALL
      const int SIZES = 1;
#else
      const int SIZES = 2;
#endif
      for (int j = 0; j < SIZES; j++) { float f = j == 0 ? 95.0 : 190.0; vec3 g = d * f, id = floor(g); float h = h3(id + float(j) * 9.0); vec3 o = fract(g) - 0.5 - (vec3(h3(id + 3.1), h3(id + 5.7), h3(id + 8.3)) - 0.5) * 0.5; c += mix(vec3(0.62, 0.76, 1.0), vec3(1.0, 0.82, 0.62), h3(id + 1.7)) * step(0.955, h) * exp(-dot(o, o) * (j == 0 ? 70.0 : 34.0)) * (0.16 + 1.5 * pow(h3(id + 2.3), 7.0)) * smoothstep(0.02, 0.24, d.y); }
      float ridge = 0.020 + 0.016 * sin(a * 3.0 + 1.0) + 0.009 * sin(a * 7.0 + 4.0) + 0.0035 * sin(a * 19.0); c = mix(hillAir(vec3(d.x, 0.0, d.z)) * 0.34, c, smoothstep(ridge - 0.0015, ridge + 0.0015, d.y)); gl_FragColor = vec4(c, 1.0); ${HILL_OUT} }`, { m: { side: THREE.BackSide } }).renderOrder = -6;
  // The people, and he who stands outside the ring.
  for (const woman of [1, 0]) { const q = mournerGeometry(woman, lite), I2 = new THREE.InstancedBufferGeometry(), who = []; for (const k in q.attributes) I2.setAttribute(k, q.attributes[k]); for (let i = 0; i < HILL_LAMPS; i++) if (i % 2 === (woman ? 0 : 1)) who.push(i); if (!woman) who.push(40); I2.setAttribute('who', new THREE.InstancedBufferAttribute(new Float32Array(who), 1)); I2.instanceCount = who.length; add(I2, MOURN_VERT(woman), MOURN_FRAG(woman), { m: { side: THREE.DoubleSide } }); }
  // The lanterns: a small iron house with a flame in it, and the halo round it. Number 40 stands in front of the stone.
  { const L = [], Bx = (w, h, d, x, y, z, lit) => { const q = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), n = q.attributes.position.count; q.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(n).fill(lit), 1)); q.deleteAttribute('uv'); L.push(q); };
    Bx(0.125, 0.018, 0.125, 0, -0.098, 0, 0); Bx(0.135, 0.020, 0.135, 0, 0.086, 0, 0); Bx(0.075, 0.030, 0.075, 0, 0.110, 0, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) Bx(0.011, 0.17, 0.011, x * 0.055, -0.005, z * 0.055, 0); Bx(0.088, 0.150, 0.088, 0, -0.012, 0, 1); for (const s of [-1, 1]) Bx(0.006, 0.075, 0.006, s * 0.034, 0.158, 0, 0); Bx(0.074, 0.006, 0.006, 0, 0.196, 0, 0);
    const n = L.reduce((a, q) => a + q.attributes.position.count, 0), ps = new Float32Array(n * 3), ns = new Float32Array(n * 3), ls = new Float32Array(n); let o = 0; for (const q of L) { ps.set(q.attributes.position.array, o * 3); ns.set(q.attributes.normal.array, o * 3); ls.set(q.attributes.lit.array, o); o += q.attributes.position.count; }
    const I2 = new THREE.InstancedBufferGeometry(); I2.setAttribute('position', new THREE.BufferAttribute(ps, 3)); I2.setAttribute('normal', new THREE.BufferAttribute(ns, 3)); I2.setAttribute('lit', new THREE.BufferAttribute(ls, 1)); I2.setAttribute('who', new THREE.InstancedBufferAttribute(new Float32Array(HILL_LAMPS + 1).map((_, i) => i), 1)); I2.instanceCount = HILL_LAMPS + 1;
    const place = 'vec3 lampOf(float i) { return i > 39.5 ? vec3(-0.75, hillH(vec2(-0.75, 1.15)) + 0.11, 1.15) : hillLamp(i); }';
    add(I2, `attribute float lit, who; varying float vL, vW; varying vec3 vN, vQ; ${HILL_LIT} ${place} void main() { vL = lit; vW = who; vQ = position; float a = who * 2.3, c = cos(a), s = sin(a); vN = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c); vec3 p = vec3(position.x * c + position.z * s, position.y, -position.x * s + position.z * c) + lampOf(who); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      `varying float vL, vW; varying vec3 vN, vQ; ${HILL_LIT} void main() { float f = exp(-pow(length(vec2(length(vQ.xz) * 0.8, vQ.y + 0.025)) / 0.055, 2.0)); vec3 c = vL > 0.5 ? mix(vec3(1.0, 0.42, 0.10) * 1.1, vec3(1.0, 0.80, 0.48) * 4.2, f) * flick(vW) : vec3(0.025, 0.02, 0.018) + WARM * 0.05; gl_FragColor = vec4(c, 1.0); ${HILL_OUT} }`);
    const Q = new THREE.InstancedBufferGeometry(); Q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); Q.setIndex([0, 1, 2, 0, 2, 3]); Q.setAttribute('who', I2.attributes.who); Q.instanceCount = HILL_LAMPS + 1;
    add(Q, `attribute float who; varying vec2 vQ; varying float vW, vF; ${HILL_LIT} ${place} void main() { vQ = position.xy; vW = who; vec4 m = modelViewMatrix * vec4(lampOf(who), 1.0); float d = -m.z; vF = smoothstep(20.0, 80.0, d); m.xy += position.xy * (0.55 + d * 0.0115); gl_Position = projectionMatrix * m; }`,
      `varying vec2 vQ; varying float vW, vF; ${HILL_LIT} void main() { float r = length(vQ), a = exp(-r * r * 22.0) * (0.55 + 1.6 * vF) + exp(-r * 5.5) * 0.20; gl_FragColor = vec4(vec3(1.0, 0.60, 0.25) * a * flick(vW) * step(r, 1.0), 1.0); ${HILL_OUT} }`, { m: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } }).renderOrder = 4; }
  g.position.y = HILL_LIFT; g.visible = false; F.rel.add(g); const light = glow('#cfeeff', 26, 0, 0, 0, F.rel, 0); light.material = light.material.clone(); light.material.fog = false; light.visible = false;
  return { g, u, light, t: 0, said: 0, on: false };
}
// The stone of the Nocturne trail, cut by the same hand (js/case.js). Without that file: the same letters on a plain slab.
function hillStone() {
  const name = String((G.prog.avatar && G.prog.avatar.name) || 'Traveller').toUpperCase(), w = 0.96, h = 1.55, r = seededRandom(41), out = [], E = [[-0.5, -0.2], [-0.49, 0.35], [-0.475, 0.72], [-0.43, 0.87], [-0.30, 0.965], [-0.10, 1.0], [0.12, 0.99], [0.235, 0.955], [0.30, 0.895], [0.395, 0.865], [0.445, 0.78], [0.48, 0.55], [0.50, 0.2], [0.50, -0.2]];
  for (let i = 0; i + 1 < E.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, j = i ? 1 : 0; out.push(new THREE.Vector2((mix(E[i][0], E[i + 1][0], t) + (r() - 0.5) * 0.014) * w, (mix(E[i][1], E[i + 1][1], t) + (r() - 0.5) * 0.010 * j) * h)); } out.push(new THREE.Vector2(w * 0.5, -0.2 * h));
  const ge = new THREE.ExtrudeGeometry(new THREE.Shape(out), { depth: 0.17, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 1 }), P = ge.attributes.position, U = ge.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), Y = P.getY(i), z = P.getZ(i); U.setXY(i, clamp(x / 1.04 + 0.5 + (Math.abs(z - 0.085) < 0.086 ? (z - 0.085) * 0.6 : 0), 0.01, 0.99), clamp(Y / (h * 1.03), 0.01, 0.99)); } ge.translate(0, 0, -0.17);
  // New: cut this week. On Nocturne, nine hundred years later, the same stone is black and mossy (stoneMaps in js/case.js); every letter and
  // every stroke stands in the same place there, because both are drawn with the same numbers in the same order.
  const draw = relief => (c, W, H) => {
    const q = seededRandom(23), r = seededRandom(17); c.fillStyle = relief ? '#8a8a8a' : '#77736c'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = q() * W, y = q() * H, R1 = 40 + q() * 150, v = q() < 0.5 ? 60 : 150, g = c.createRadialGradient(x, y, 0, x, y, R1); g.addColorStop(0, `rgba(${v},${v},${v - 8},${relief ? 0.05 : 0.13})`); g.addColorStop(1, `rgba(${v},${v},${v - 8},0)`); c.fillStyle = g; c.fillRect(x - R1, y - R1, R1 * 2, R1 * 2); }
    c.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const x = q() * W, y = q() * H, a = 0.9 + (q() - 0.5) * 0.5, l = 7 + q() * 20, v = q() < 0.5 ? 40 : 190; c.strokeStyle = `rgba(${v},${v},${v},${relief ? 0.10 : 0.045})`; c.lineWidth = 1 + q() * 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } // the marks of the chisel
    for (let i = 0; i < 9000; i++) { const v = Math.floor(60 + q() * 140), w = 1 + q() * q() * 3.5; c.fillStyle = `rgba(${v},${v},${v - 5},${relief ? 0.16 : 0.15})`; c.fillRect(q() * W, q() * H, w, w * (0.6 + q())); }
    c.fillStyle = c.strokeStyle = relief ? '#1c1c1c' : '#262320'; c.textAlign = 'center'; c.textBaseline = 'middle'; let px = 118; do { px -= 4; c.font = `600 ${px}px Georgia, "Times New Roman", serif`; } while (c.measureText(name).width * 1.09 > W * 0.80 && px > 20);
    let x = W / 2 - c.measureText(name).width * 1.09 / 2; for (const l of name) { const k = c.measureText(l).width * 1.09; c.save(); c.translate(x + k / 2, H * 0.35 + (r() - 0.5) * px * 0.07); c.rotate((r() - 0.5) * 0.07); c.scale(0.96 + r() * 0.08, 0.96 + r() * 0.09); c.fillText(l, 0, 0); c.restore(); x += k; }
    c.lineWidth = 5; c.beginPath(); c.moveTo(W * 0.23, H * 0.438); c.lineTo(W * 0.50, H * 0.441); c.lineTo(W * 0.77, H * 0.436); c.stroke();
    for (let i = 0; i < 11; i++) { const X = W * (0.235 + 0.05 * i + (i > 4 ? 0.012 : 0) + (i > 9 ? 0.012 : 0)); c.lineWidth = 6 + r() * 4; c.beginPath(); c.moveTo(X, H * 0.622 + r() * 9); c.lineTo(X + (r() - 0.5) * 9, H * 0.682 + r() * 10); c.stroke(); }
  };
  return { geometry: ge, map: cityTexture('hill-stone-n-' + name, 640, 1080, draw(false)), bump: cityTexture('hill-stone-m-' + name, 640, 1080, draw(true), { data: true }) };
}

// ---------- Its minute ----------

// Where the eye is: [time, position, look, field of view], in the hill's own metres. The stone looks to +z.
const HILL_EYE = [[0, [5, 92, 74], [0, 0, 0], 34], [12.2, [3, 74, 58], [0, 0.4, 0], 34], [16.6, [1.6, 24, 21], [0, 2.6, 0], 36], [20.5, [0.62, 4.32, 3.35], [0.0, 3.86, 0], 36], [25.4, [0.42, 4.14, 2.72], [0.0, 3.90, 0], 36], [28.6, [2.15, 4.30, 3.10], [-3.0, 3.05, -6.6], 42], [34.6, [2.45, 4.42, 3.5], [-3.0, 3.0, -6.4], 42], [44.5, [3.6, 7.0, 9.5], [-0.9, 2.0, -3.4], 42], [50.5, [2.2, 12.5, 18.5], [0, 1.9, 0], 40], [58, [1.6, 14.2, 21], [0, 1.9, 0], 40]];
function hillEye(t, pos, look) {
  const K = HILL_EYE; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], s = clamp((t - b[0]) / h, 0, 1), s2 = s * s, s3 = s2 * s;
  const f = (n, j) => { const m0 = i === 0 ? (c[n][j] - b[n][j]) : (c[n][j] - a[n][j]) / (c[0] - a[0]) * h, m1 = i + 2 >= K.length ? (c[n][j] - b[n][j]) : (d[n][j] - b[n][j]) / (d[0] - b[0]) * h, lim = q => clamp(q, -3 * Math.abs(c[n][j] - b[n][j]), 3 * Math.abs(c[n][j] - b[n][j])); return (2 * s3 - 3 * s2 + 1) * b[n][j] + (s3 - 2 * s2 + s) * lim(m0) + (-2 * s3 + 3 * s2) * c[n][j] + (s3 - s2) * lim(m1); }; // never past a picture it is told to stop at
  pos.set(f(1, 0), f(1, 1) + HILL_LIFT, f(1, 2)); look.set(f(2, 0), f(2, 1) + HILL_LIFT, f(2, 2)); return mix(b[3], c[3], easeIO(s));
}
function stepHill(F, dt) {
  const H = F.hill || (F.hill = buildHill(F)), busy = radioBusy(F), t0 = H.t, gate = [HT.stone, HT.held, HT.left, HT.page, HT.ves][H.said]; if (F.st < HT.dark - 0.2) { H.t = F.st; } else { H.t += dt; if (gate !== undefined && H.t > gate) H.t = busy ? gate : H.t; if (H.said >= 5 && H.t > HT.over - 0.6 && busy) H.t = Math.min(H.t, HT.over - 0.6); } const t = H.t, u = H.u;
  if (t0 < 4.2 && t >= 4.2) { if (SCORE.live && scoreCurrent()) SCORE.live.stop(scoreCurrent(), 3.4); scoreHush(1e4); } // the music goes out while the last note of the key still rings
  if (t0 < HT.dark && t >= HT.dark) nightfall(1, HT.look - HT.dark - 0.1);
  if (!H.on && t >= HT.look) { H.on = true; H.g.visible = true; for (const k in F.woods) F.woods[k].visible = false; if (F.beam) { F.rel.remove(F.beam); F.beam = null; } nightfall(0, 2.2); }
  if (!H.on) return; F.ship.visible = F.ageLand.visible = F.streaks.visible = false; for (const k in F.marks) F.marks[k].visible = false; F.ageSky.visible = F.home.visible = false; u.fade.value = 1;
  hillWind(H, t > 16 && t < 48 ? 1 : 0.7, dt);
  if (!busy && gate !== undefined && t >= gate - 1e-3) { H.said++; radio(F, [[HILL_SAYS.stone, HILL_SAYS.held, HILL_SAYS.left, pageSays('hill'), HILL_SAYS.ves][H.said - 1]]); }
  // Our own light: it comes up behind the far side of the ring, and goes over them all.
  const c = t - HT.cross + 1.0, k = clamp(c / 9.5, 0, 1); u.cross.value = c; u.setT.value = t - HT.left - 0.4; u.ship.value.set(mix(-26, 14, k), 34 + 8 * Math.sin(k * Math.PI), mix(-92, 66, k)); u.beam.value.w = 1.5 * Math.sin(k * Math.PI) ** 0.7 * (c > 0 ? 1 : 0); u.night.value = 1;
  H.light.visible = c > 0 && k < 1; H.light.position.copy(u.ship.value).y += HILL_LIFT; H.light.material.opacity = 0.95 * Math.min(1, k * 8, (1 - k) * 5);
}
// One wind that never stops and never repeats: its strength and its pitch wander, each at its own pace.
function hillWind(H, k, dt) {
  const c = AUDIO.ctx; if (!c || c.state !== 'running' || !NATURE.out) return; const W = H.blow || (H.blow = { next: 0 });
  if (!W.src) { const s = W.src = c.createBufferSource(); s.buffer = AUDIO.noise; s.loop = true; W.low = c.createBiquadFilter(); W.low.type = 'bandpass'; W.low.Q.value = 1.1; W.low.frequency.value = 260; W.thin = c.createBiquadFilter(); W.thin.type = 'bandpass'; W.thin.Q.value = 2.6; W.thin.frequency.value = 1500; W.g = c.createGain(); W.g.gain.value = 0; W.h = c.createGain(); W.h.gain.value = 0; const o = noiseOut(); s.connect(W.low).connect(W.g).connect(o); s.connect(W.thin).connect(W.h).connect(o); s.start(); }
  if ((W.next -= dt) > 0) return; W.next = rnd2(1.1, 3.4); const q = rnd2(0.42, 1), t = c.currentTime; W.g.gain.setTargetAtTime(0.2 * k * q, t, 1.3); W.low.frequency.setTargetAtTime(210 + 190 * q, t, 1.6); W.h.gain.setTargetAtTime(0.05 * k * q * q, t, 1.8); W.thin.frequency.setTargetAtTime(1200 + 700 * q, t, 2);
}
function windStops(H) { const W = H.blow; if (!W || !W.src) return; const t = AUDIO.ctx.currentTime; W.g.gain.setTargetAtTime(0, t, 0.5); W.h.gain.setTargetAtTime(0, t, 0.5); W.src.stop(t + 3); H.blow = null; }
const hillOver = F => !!F.hill && F.hill.said >= 5 && F.hill.t >= HT.over && !radioBusy(F);
function hillNow() { // for the Captain: as soon as the last flight has begun, on to the fourth world
  let n = 0; const run = CAP.run, tm = setInterval(() => { const F = G.flight; if (!captainOn() || CAP.run !== run || n++ > 500) { clearInterval(tm); return; } if (!F || !F.last || F.leg !== 'launch') return; clearInterval(tm); F.stage = F.plan.findIndex(l => l.k === 'hill') - 1; F.gateZ = 0; F.ship.visible = true; nextLeg(F); }, 120);
}
function closeHill(F) { // the flight goes on, or somebody has skipped it
  const H = F.hill; if (!H) return; F.hill = null; windStops(H); F.rel.remove(H.g, H.light); H.light.material.dispose(); H.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); F.ship.visible = F.streaks.visible = F.ageSky.visible = F.home.visible = true; F.fov = 0; nightfall(0, 0.2);
}

// ---------- The last picture ----------

// Here the name of the game does not slam in: it is simply there.
function lastTitle() {
  if (!document.getElementById('last-title')) { const css = document.createElement('style'); css.id = 'last-title'; css.textContent = 'body.last-title #cine-cap.big { left: 0; right: 0; bottom: 45vh; padding: 0 16.6vh 0 0; text-align: center; } body.last-title #cine-cap.big.show { animation: capin 3.6s 0.9s ease-out both; } body.last-title #cine-cap b { font-style: normal; font-weight: 500; font-size: clamp(38px, 5vw, 84px); letter-spacing: 0.14em; line-height: 1.1; color: #e6dfd0; } body.last-title #cine-cap.big span { max-width: none; margin-top: 10px; font-size: clamp(17px, 1.6vw, 25px); color: #b08a4a; }'; document.head.appendChild(css); }
  document.body.classList.add('last-title');
}
// Pyra, from far away: the black disc with its burning rim, six stones, somebody sitting on the last one, and a hand's width of rain.
// It is a small scene of its own, drawn instead of the world you are standing in (js/render3d.js, R.picture).
function rainPicture() {
  lastTitle();
  const s = new THREE.Scene(), O = new THREE.Vector3(-5200, 0, -5200), g = new THREE.Group(), cam = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.3, 1400), u = { T: SC_TIME }; g.position.copy(O); s.add(g);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float T; varying vec3 vD; ${HZ_NOISE} void main() { vec3 d = normalize(vD); float h = d.y, c = n2(vec2(d.x * 5.0 / (abs(h) + 0.18) + T * 0.006, 2.0 / (abs(h) + 0.18))) * 0.6 + n2(vec2(d.x * 14.0 / (abs(h) + 0.2), 5.0 / (abs(h) + 0.2) + T * 0.01)) * 0.4; vec3 col = mix(vec3(0.235, 0.085, 0.045), vec3(0.030, 0.022, 0.034), smoothstep(-0.02, 0.34, h + (c - 0.5) * 0.20)); col *= 0.75 + 0.5 * c; gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` })); sky.frustumCulled = false; g.add(sky);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500, 90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, extensions: { derivatives: true }, vertexShader: `varying vec3 vP; ${HZ_NOISE} void main() { vP = position; float r = length(vP.xz - vec2(0.0, -14.0)); vP.y = (n2(vP.xz * 0.045) * 7.0 - 3.5) * smoothstep(26.0, 90.0, r) + smoothstep(60.0, 420.0, abs(vP.x)) * n2(vP.xz * 0.012 + 4.0) * 46.0 - 26.0 * smoothstep(-24.0, -34.0, vP.z) * smoothstep(60.0, 40.0, abs(vP.x)); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `varying vec3 vP; uniform float T; ${HZ_NOISE} void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float a = n2(vP.xz * 0.9), b = n2(vP.xz * 3.7), c = n2(vP.xz * 0.21); n = normalize(n + vec3(a - 0.5, 0.0, b - 0.5) * 0.55); vec3 back = normalize(vec3(-vP.x, 26.0, -88.0 - vP.z)); float l = pow(max(dot(n, back), 0.0), 3.0); vec3 col = vec3(0.020, 0.016, 0.018) * (0.5 + a) + vec3(1.0, 0.36, 0.12) * l * 0.050 * (0.4 + b);
        vec2 q = vP.xz - vec2(${(0).toFixed(1)}, -19.6); float r = length(q * vec2(1.0, 0.55)); col += vec3(0.55, 0.68, 0.78) * exp(-r * 1.1) * 0.22 * (0.5 + 0.7 * b); float fog = 1.0 - exp(-length(vP - vec3(0.0, 0.0, 30.0)) * 0.0046); col = mix(col, vec3(0.115, 0.046, 0.030), fog); gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` })); land.frustumCulled = false; g.add(land);
  const gate = makeGate(30); gate.position.set(0, 25, -88); g.add(gate); setGate(gate, 0, 0, 0, 1); if (gate.userData.u.dark) gate.userData.u.dark.value = 1;
  const slit = makeSlit(true, 90); slit.position.set(0, 0, -19.6); slit.rotation.y = 0.2; slit.material.uniforms.k.value = 2.1; slit.material.uniforms.high.value = 2.7; slit.material.uniforms.wide.value = 1.5; g.add(slit);
  const st = []; for (let i = 0; i < 6; i++) { const low = i === 5, h = low ? 0.52 : 2.35 + [0.25, -0.2, 0.4, 0, 0.15][i]; st.push(placed(low ? new THREE.BoxGeometry(1.3, h, 0.8) : sculpt(new THREE.BoxGeometry(0.92, h, 0.46, 3, 8, 2), 0.07, 1.5, 40 + i), 3.4 + [0, 0.35, -0.1, 0.25, 0.05, -1.0][i], h / 2 - 0.04, 3.4 - i * 4.62, 0, Math.PI / 2 + i * 0.05)); }
  const body = (w, h, d, x, y, z, rx = 0) => st.push(placed(new THREE.SphereGeometry(1, 12, 9), x, y, z, rx, 0, 0, w, h, d)), X = 2.4, Z = -19.7; body(0.23, 0.36, 0.19, X, 0.88, Z, 0); body(0.105, 0.13, 0.115, X - 0.10, 1.34, Z); body(0.27, 0.105, 0.17, X - 0.27, 0.56, Z); body(0.095, 0.29, 0.115, X - 0.50, 0.27, Z); body(0.17, 0.05, 0.06, X - 0.30, 0.74, Z + 0.17); // a man with an open hand on his knee, twelve pixels high
  const dark = new THREE.Mesh(mergeAll(st), new THREE.MeshStandardMaterial({ color: '#3a3032', roughness: 0.95 })); g.add(dark);
  const rim = new THREE.DirectionalLight('#ff8a50', 1.5); rim.position.set(O.x, 40, O.z - 88); rim.target = g; s.add(rim, new THREE.HemisphereLight('#4a3a42', '#120c0c', 0.35));
  R.picture = { scene: s, camera: cam, sun: new THREE.Vector3(0, 0.12, -1), at(t) { const k = easeIO(t); cam.position.set(O.x - 3.4 + k * 0.7, 1.55 + k * 0.1, O.z + 13.5 - k * 1.6); cam.lookAt(O.x + 0.5, 8.4, O.z - 40); if (cam.aspect !== window.innerWidth / window.innerHeight) { cam.aspect = window.innerWidth / window.innerHeight; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } };
  R.picture.at(0); return R.picture;
}
function dropPicture() { document.body.classList.remove('last-title'); const P = R.picture; if (!P) return; R.picture = null; if (P.free) P.free(); /* js/daywindow.js */ freeMade(P.scene); }
function drawPicture() {
  const P = R.picture, S = R.scene, C = R.camera, sd = R.skyUniforms.sunDir.value, old = sd.clone(), air = R.clearAir; R.clearAir = 0.95; R.scene = P.scene; R.camera = P.camera; sd.copy(P.sun).normalize(); try { renderScene(); } finally { R.scene = S; R.camera = C; sd.copy(old); R.clearAir = air; } // thin air: the man on the stone is seen, and the light stays the brightest thing
}
