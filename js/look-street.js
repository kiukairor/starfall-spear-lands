// LOOK 1, the street: a stretch of the avenue below the station as it is today, Tuesday 3 March 2026, a quarter to seven in the evening, after rain.
// The forms and the light on them come from assets/look-street.js (made by tools of our own in Blender: the light of the shops, the lamps and the evening sky has been reckoned there once, so that no lamp costs anything here).
// Here: the packed forms are unpacked; one material draws everything that stands still (stone from the pictures the game has, js/earthlook.js); the wet ground mirrors the street; behind every window of a flat stands a room; the glass of the shops; the sky.
// Metres of the street itself: x down the avenue, y up, z to the south (so the north side is at z = -11). The group turns it to its place in the town.
const LST = { at: [604, 409], a: 0.625, x0: 3, SL: 0.03, u: null, parts: [], cubes: [], mir: null, mats: [], lite: null, S2: null, ready: false };
const lstGY = x => -LST.SL * x;
function lstWorld(x, z) { const c = Math.cos(LST.a), s = Math.sin(LST.a), q = x - LST.x0; return [LST.at[0] + c * q - s * z, LST.at[1] + s * q + c * z]; }
function lstLocal(X, Z) { const c = Math.cos(LST.a), s = Math.sin(LST.a), dx = X - LST.at[0], dz = Z - LST.at[1]; return [LST.x0 + c * dx + s * dz, -s * dx + c * dz]; }
const lstEye = (x, z, tx, tz, pitch = 0) => { const [X, Z] = lstWorld(x, z); return { x: X, z: Z, yaw: Math.atan2(tx - x, -(tz - z)) + LST.a, pitch }; };

const LST_SHINE = { led: 1.25, bulb: 1.7, lamp: 2.4, neon: 1.3, sign: 1.1, signsoft: 1.0, screen: 1.1, headlamp: 1.3, taillamp: 1.1 }; // how bright a lamp looks; how much it lights has been reckoned before
// ---------- Unpacking ----------
// The town is made of pieces: a shop room, a window, a car, a lamp post … are written once, in the common set (assets/look-street-set.js), with the light of their own lamps and with how much of the light around reaches each corner. A street (assets/look-street-1.js) is a list of places for them, its own signs and walls, and its light: a picture for walls and ground and a coarse grid of light in its air, once for the evening and once for the night.
async function lstBytes(b64) { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); if (typeof DecompressionStream === 'undefined') throw new Error('this browser is too old for the street (2023 or later is needed)'); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
const lstHead = async b64 => JSON.parse(new TextDecoder().decode(await lstBytes(b64)));
const lstImage = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('the light could not be read')); im.src = src; });
const lstLightTex = im => { const t = new THREE.Texture(im); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
function lstPart(B, p) { // each number stands as its difference from the one before, all high bytes, then all low ones
  let o = p.at; const n = p.v, wide = () => { const a = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + (B[o + i] << 8) + B[o + n + i]) & 65535; a[i] = v; } o += 2 * n; return a; }, small = () => { const a = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + B[o + i]) & 255; a[i] = v; } o += n; return a; }, has = f => p.f.includes(f);
  const W = [wide(), wide(), wide()], P = new Float32Array(n * 3); for (let k = 0; k < 3; k++) { const q = p.sz[k] / 65535, l = p.lo[k], w = W[k]; for (let i = 0; i < n; i++) P[i * 3 + k] = l + w[i] * q; }
  const N = new Int8Array(n * 3), C = new Uint8Array(n * 3); for (let k = 0; k < 3; k++) { const a = small(); for (let i = 0; i < n; i++) N[i * 3 + k] = a[i] > 127 ? a[i] - 256 : a[i]; } for (let k = 0; k < 3; k++) { const a = small(); for (let i = 0; i < n; i++) C[i * 3 + k] = a[i]; }
  const m = small(), own = has('o') ? [small(), small(), small(), small()] : null, ao = has('a') ? small() : null, uv = has('u') ? [wide(), wide()] : null, grp = has('g') ? small() : null, I = new Uint32Array(p.i); let top = 0; for (let i = 0; i < p.i; i++) { const d = B[o + i] | B[o + p.i + i] << 8 | B[o + 2 * p.i + i] << 16; I[i] = top - d; if (d === 0) top++; }
  return { n, P, N, C, m, own, ao, uv, grp, I };
}
function lstSift(q, want) { // only the corners that shine, or only those that do not
  const to = new Int32Array(q.n).fill(-1), v = []; for (let i = 0; i < q.n; i++) if (want(i)) { to[i] = v.length; v.push(i); } if (!v.length) return null; if (v.length === q.n) return q; const n = v.length, three = (a, T) => { const r = new T(n * 3); for (let i = 0; i < n; i++) { const j = v[i] * 3; r[i * 3] = a[j]; r[i * 3 + 1] = a[j + 1]; r[i * 3 + 2] = a[j + 2]; } return r; }, one = a => { if (!a) return null; const r = new a.constructor(n); for (let i = 0; i < n; i++) r[i] = a[v[i]]; return r; };
  const I = []; for (let i = 0; i < q.I.length; i += 3) if (to[q.I[i]] >= 0) I.push(to[q.I[i]], to[q.I[i + 1]], to[q.I[i + 2]]); return { n, P: three(q.P, Float32Array), N: three(q.N, Int8Array), C: three(q.C, Uint8Array), m: one(q.m), own: q.own && q.own.map(one), ao: one(q.ao), uv: q.uv && q.uv.map(one), grp: one(q.grp), I: new Uint32Array(I) };
}
async function lstLib(api) { // the common set, once for all streets
  if (LST.set) return LST.set; await api.load('assets/look-street-set.js'); const S = SF_ASSETS.look_street_set, H = await lstHead(S.head), B = await lstBytes(S.geo); S.geo = ''; const [im, op] = await Promise.all([lstImage(S.light), lstImage(S.open)]), shine = H.mats.map(m => m[3] > 0), lib = {};
  for (const [id, kind, parts] of H.lib) { const o = lib[id] = { kind }; for (const p of parts) { const q = lstPart(B, p); if (p.k === 'prop') { o.prop = lstSift(q, i => !shine[q.m[i]]); o.emit = lstSift(q, i => shine[q.m[i]]); } else o[p.k] = q; o.x = p.lo[0] + p.sz[0] / 2; o.y = p.lo[1] + p.sz[1] / 2; } }
  return LST.set = { lib, mats: H.mats, names: H.names, shine, light: lstLightTex(im), range: S.range, open: lstLightTex(op) };
}
// The grid: how much light comes from six sides at points in the air of the street. Whatever stands there asks it.
async function lstGrid(src, range, axes) {
  const im = await lstImage(src), c = document.createElement('canvas'), [X, Y, Z] = axes, nx = X.length, ny = Y.length, nz = Z.length, W = nx * 6, H = ny * nz; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, H).data, lut = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return range * (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); }), V = new Float32Array(W * H * 3);
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { const a = ((H - 1 - r) * W + q) * 4, b = (r * W + q) * 3; V[b] = lut[D[a]]; V[b + 1] = lut[D[a + 1]]; V[b + 2] = lut[D[a + 2]]; }
  const ax = a => { const lo = a[0], n = Math.ceil((a[a.length - 1] - lo) * 10) + 1, t = new Uint8Array(n); for (let i = 0, k = 0; i < n; i++) { while (k < a.length - 2 && a[k + 1] <= lo + i / 10 + 1e-6) k++; t[i] = k; } return { a, lo, hi: a[a.length - 1], t }; }; return { V, W, nx, nz, x: ax(X), y: ax(Y), z: ax(Z) };
}
const lstL = new Float32Array(3);
function lstAsk(G, x, y, h, nx, ny, nz) { // the light at a place (h: above the ground) on a face that looks to n; the answer is in lstL
  const f = (A, v) => { v = v < A.lo ? A.lo : v > A.hi ? A.hi : v; let k = A.t[Math.min(A.t.length - 1, (v - A.lo) * 10 | 0)]; if (k < A.a.length - 2 && A.a[k + 1] < v) k++; return k + (v - A.a[k]) / (A.a[k + 1] - A.a[k]); }, X = f(G.x, x), Y = f(G.y, y), Z = f(G.z, h); let i = X | 0, j = Y | 0, k = Z | 0; if (i > G.nx - 2) i = G.nx - 2; if (j > G.y.a.length - 2) j = G.y.a.length - 2; if (k > G.nz - 2) k = G.nz - 2; const a = X - i, b = Y - j, c = Z - k, V = G.V, W = G.W; let r = 0, g = 0, l = 0;
  for (let q = 0; q < 3; q++) { const e = q === 0 ? nx : q === 1 ? ny : nz, w = e * e; if (w < 0.004) continue; const d = (q * 2 + (e < 0 ? 1 : 0)) * G.nx + i; for (let u = 0; u < 4; u++) { const o = (((j + (u & 1)) * G.nz + k + (u >> 1)) * W + d) * 3, s = w * (u & 1 ? b : 1 - b) * (u >> 1 ? c : 1 - c), s0 = s * (1 - a), s1 = s * a; r += V[o] * s0 + V[o + 3] * s1; g += V[o + 1] * s0 + V[o + 4] * s1; l += V[o + 2] * s0 + V[o + 5] * s1; } }
  lstL[0] = r; lstL[1] = g; lstL[2] = l;
}
// Pieces that stand near each other and are drawn alike become one mesh. A job: q the corners, M where (rows of the plan's frame: x, y to the north, z up), k how much of its own light is on, tint, kind.
function lstWeld(jobs, what, G, set) {
  let n = 0, ni = 0; for (const j of jobs) { n += j.q.n; ni += j.q.I.length; } const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), I = new Uint32Array(ni), R = new THREE.BufferGeometry(), nor = what === 'emit' ? null : new Int8Array(n * 4), lit = what === 'prop' || what === 'room' ? new Uint8Array(n * 4) : null, luv = what === 'room' || what === 'flat' ? new Uint16Array(n * 2) : null, L = lstL; let v = 0, e = 0;
  for (const j of jobs) { const q = j.q, M = j.M, P = q.P, N = q.N, room = j.kind === 'room', T = j.tint, dark = j.dark, sk = Math.sqrt(j.k);
    for (let i = 0; i < q.n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let X = x, Y = y, Z = z, a = N[i * 3] / 127, b = N[i * 3 + 1] / 127, c = N[i * 3 + 2] / 127; if (M) { X = M[0] * x + M[1] * y + M[2] * z + M[3]; Y = M[4] * x + M[5] * y + M[6] * z + M[7]; Z = M[8] * x + M[9] * y + M[10] * z + M[11]; const a1 = M[0] * a + M[1] * b + M[2] * c, b1 = M[4] * a + M[5] * b + M[6] * c; c = M[8] * a + M[9] * b + M[10] * c; a = a1; b = b1; }
      const o = v + i, o3 = o * 3, o4 = o * 4; pos[o3] = X; pos[o3 + 1] = Z; pos[o3 + 2] = -Y; let m = q.m[i], kk = q.grp ? j.on[q.grp[i]] : j.k; const cr = q.C[i * 3], cg = q.C[i * 3 + 1], cb = q.C[i * 3 + 2];
      if (what === 'emit') { const s = q.grp ? Math.sqrt(kk) : sk; col[o4] = cr * s; col[o4 + 1] = cg * s; col[o4 + 2] = cb * s; col[o4 + 3] = m; continue; }
      const inside = room && y > 0.14; nor[o4] = Math.round(a * 127); nor[o4 + 1] = Math.round(c * 127); nor[o4 + 2] = Math.round(-b * 127); nor[o4 + 3] = what === 'room' ? Math.round(sk * 127) : inside ? 127 : 0;
      if (dark) { const g = 0.25 * (cr * 0.3 + cg * 0.6 + cb * 0.1), s = set.names[m] === 'screen' ? 0.12 : 0.34; col[o4] = cr * s + g; col[o4 + 1] = cg * s + g; col[o4 + 2] = cb * s + g; m = set.names.indexOf(set.names[m] === 'screen' ? 'black' : 'paint'); } else if (T && set.names[m] === 'carpaint') { col[o4] = cr * T[0]; col[o4 + 1] = cg * T[1]; col[o4 + 2] = cb * T[2]; } else { col[o4] = cr; col[o4 + 1] = cg; col[o4 + 2] = cb; } col[o4 + 3] = m;
      if (luv) { luv[o * 2] = q.uv[0][i]; luv[o * 2 + 1] = q.uv[1][i]; }
      if (lit) { let r = 0, g = 0, l = 0; if (j.kind !== 'back') { const A = q.ao ? q.ao[i] / 255 : 1, w = A * A; if (inside || what === 'room') { lstAsk(G, M[0] * x + M[1] * -0.5 + M[3], M[4] * x + M[5] * -0.5 + M[7], z + 0.05, -M[1], -M[5], 0); } else lstAsk(G, X, Y, Z + LST.SL * X, a, b, c); r = L[0] * w; g = L[1] * w; l = L[2] * w; }
        if (q.own) { const s = Math.pow(2, q.own[3][i] - 128) / 255, t = j.far; r += q.own[0][i] * s * (t ? t[0] : j.k); g += q.own[1][i] * s * (t ? t[1] : j.k); l += q.own[2][i] * s * (t ? t[2] : j.k); }
        const h = Math.max(r, g, l, 1e-6), x2 = Math.max(-20, Math.ceil(Math.log2(h))), s = 255 / Math.pow(2, x2); lit[o4] = Math.min(255, r * s + 0.5); lit[o4 + 1] = Math.min(255, g * s + 0.5); lit[o4 + 2] = Math.min(255, l * s + 0.5); lit[o4 + 3] = x2 + 128; } }
    for (let i = 0; i < q.I.length; i++) I[e + i] = q.I[i] + v; e += q.I.length; v += q.n; }
  R.setAttribute('position', new THREE.BufferAttribute(pos, 3)); R.setAttribute('col', new THREE.BufferAttribute(col, 4)); if (nor) R.setAttribute('nor', new THREE.BufferAttribute(nor, 4, true)); if (lit) R.setAttribute('lit', new THREE.BufferAttribute(lit, 4)); if (luv) R.setAttribute('luv', new THREE.BufferAttribute(luv, 2, true)); R.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I, 1)); R.computeBoundingSphere(); return R;
}

// ---------- Shader pieces ----------
const LST_HEAD = `precision highp float; precision highp sampler2DArray; precision highp samplerCube;
  uniform vec3 uCam, uCubeP; uniform sampler2DArray uSt; uniform samplerCube uCube; uniform sampler2D uL; uniform float uT, uLR, uAir; varying vec3 vP;
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.13 + 7.1) * 0.29 + vn(p * 4.7 + 3.7) * 0.16; }
  /* The sky a quarter of an hour after sunset: deep blue above, a last warm line down the avenue, torn clouds after the rain with light under them. */
  #ifdef NIGHT
  /* Twelve past four: the rain has gone, the clouds hold the light of the town from below, between them it is deep blue with a few stars. */
  vec3 skyC(vec3 d) { float h = max(d.y, 0.0), w = clamp(d.x, 0.0, 1.0); vec3 c = mix(vec3(0.062, 0.062, 0.082), vec3(0.030, 0.042, 0.082), smoothstep(0.0, 0.22, h)); c = mix(c, vec3(0.012, 0.022, 0.058), smoothstep(0.18, 0.9, h)); c += vec3(0.085, 0.050, 0.028) * w * w * (1.0 - smoothstep(0.0, 0.24, h));
    #ifndef LITE
    if (d.y > 0.01) { vec2 q = d.xz / (d.y + 0.18) * 1.15; float n = fb(q * vec2(0.55, 1.1) + 3.0) * 0.65 + fb(q * vec2(1.7, 3.1) + 9.0) * 0.35, k = smoothstep(0.44, 0.68, n) * smoothstep(0.01, 0.16, d.y); vec2 sq = d.xz / (d.y + 0.6) * 210.0, si = floor(sq); float sh = h21(si), sb = h21(si + 31.0); c += vec3(0.75, 0.86, 1.0) * step(0.9955, sh) * smoothstep(0.40, 0.08, length(fract(sq) - 0.5 + 0.2 * (vec2(sb, h21(si + 57.0)) - 0.5))) * sb * sb * 0.55 * smoothstep(0.16, 0.5, h); vec3 cl = mix(vec3(0.052, 0.054, 0.076), vec3(0.120, 0.088, 0.078), (1.0 - smoothstep(0.03, 0.5, h)) * smoothstep(0.80, 0.52, n)); c = mix(c, cl, k * 0.86); }
    #endif
    return c; }
  vec3 airC(vec3 d) { float w = clamp(d.x, 0.0, 1.0); return mix(vec3(0.050, 0.055, 0.076), vec3(0.090, 0.070, 0.062), w * w * 0.8); }
  #else
  vec3 skyC(vec3 d) { float h = max(d.y, 0.0), w = clamp(d.x, 0.0, 1.0); vec3 c = mix(mix(vec3(0.22, 0.27, 0.40), vec3(0.20, 0.19, 0.24), w * w), vec3(0.17, 0.25, 0.43), smoothstep(0.0, 0.14, h)); c = mix(c, vec3(0.082, 0.155, 0.34), smoothstep(0.10, 0.42, h)); c = mix(c, vec3(0.032, 0.075, 0.20), smoothstep(0.40, 1.0, h)); float low = w * w * w * (1.0 - smoothstep(0.0, 0.26, h)); c += vec3(0.95, 0.36, 0.10) * low * 0.62;
    #ifndef LITE
    if (d.y > 0.01) { vec2 q = d.xz / (d.y + 0.18) * 1.15; float n = fb(q * vec2(0.55, 1.1) + 3.0) * 0.65 + fb(q * vec2(1.7, 3.1) + 9.0) * 0.35, k = smoothstep(0.50, 0.70, n) * smoothstep(0.01, 0.16, d.y); vec3 cl = mix(vec3(0.050, 0.075, 0.145), vec3(0.62, 0.30, 0.22), w * w * (1.0 - smoothstep(0.05, 0.5, h)) * smoothstep(0.74, 0.52, n)); c = mix(c, cl, k * 0.72); }
    #endif
    return c; }
  vec3 airC(vec3 d) { float w = clamp(d.x, 0.0, 1.0); return mix(vec3(0.17, 0.21, 0.32), vec3(0.42, 0.26, 0.20), w * w * w * 0.8); }
  #endif
  vec3 inAir(vec3 c, vec3 P) { vec3 d = P - uCam; float l = length(d); return mix(c, airC(d / max(l, 0.01)), 1.0 - exp(-max(l - 12.0, 0.0) * uAir)); }
  /* Glazed porcelain, painted by hand: stems that climb, leaves in cobalt with a paler wash inside, flowers with a golden eye. q in metres; gives how much cobalt, how much gold. */
  vec2 porcA(vec2 q) { float fw = max(fwidth(q.x), fwidth(q.y)) + 0.002, c = floor(q.x / 2.35), s = h21(vec2(c, 3.0)); vec2 p = vec2(q.x - (c + 0.5) * 2.35, q.y); p.x -= 0.26 * sin(q.y * 1.05 + s * 6.28); float b = smoothstep(0.020 + fw, 0.020 - fw, abs(p.x)) * 0.95, g = 0.0;
    float sd = p.x < 0.0 ? -1.0 : 1.0, n = q.y / 0.46 + (sd > 0.0 ? 0.5 : 0.0) + s, id = floor(n), k = h21(vec2(id, c + sd * 9.0)), l = 0.34 + 0.34 * k; vec2 a = vec2(abs(p.x), (n - id - 0.35) * 0.46); a = vec2(a.x * 0.86 + a.y * 0.50, a.y * 0.86 - a.x * 0.50); float t = a.x / l; if (t > 0.0 && t < 1.0) { float w = 0.085 * sin(3.1416 * pow(t, 0.8)), d = w - abs(a.y + 0.03 * sin(t * 3.14)); float in1 = smoothstep(-fw, fw, d), rim = in1 * (1.0 - smoothstep(0.012, 0.012 + fw * 1.5, d)); b = max(b, max(rim, in1 * (0.34 + 0.42 * k) * (0.7 + 0.5 * vn(q * 14.0)))); b = max(b, in1 * smoothstep(0.008 + fw, 0.008 - fw, abs(a.y + 0.03 * sin(t * 3.14)))); }
    float m = q.y / 2.7 + s * 0.8, mi = floor(m); vec2 f = vec2(p.x, (m - mi - 0.5) * 2.7); float rr = length(f), an = atan(f.y, f.x) + s * 6.0, R0 = 0.36 * (0.70 + 0.30 * abs(cos(an * 3.5))); float in2 = smoothstep(fw, -fw, rr - R0); if (in2 > 0.0) { float edge = smoothstep(-0.020 - fw, -0.012, rr - R0), vein = 0.35 * smoothstep(0.75, 1.0, abs(sin(an * 3.5))); b = mix(b, max(edge, 0.26 + 0.30 * smoothstep(0.32, 0.10, rr) + vein), in2); b *= 1.0 - smoothstep(0.075 + fw, 0.075 - fw, rr); g = smoothstep(0.070 + fw, 0.070 - fw, rr); }
    return vec2(b, g); }
  /* What stands around: a photograph of the street from its middle, turned so that it fits the place asked from. */
  vec3 around(vec3 P, vec3 r, float lod) { vec3 q = r; if (abs(P.z) < 11.6) { float tz = abs(r.z) > 1e-3 ? (sign(r.z) * 11.0 - P.z) / r.z : 1e3, ty = r.y < -1e-3 ? (-SLO * P.x - P.y - 0.02) / r.y : 1e3, t = min(max(tz, 0.05), max(ty, 0.05)); t = min(t, 70.0); vec3 H = P + r * t; q = mix(H - uCubeP, r * t, smoothstep(10.0, 16.0, H.y)); } return textureLod(uCube, q, lod).rgb; }
  `;
const LST_MOVED = `
  #ifdef MOVE
    uniform vec4 uMv; uniform vec3 uAx[3], uAw; uniform float uBrk;
    vec3 moved(vec3 p, inout vec3 n) { for (int i = 0; i < 3; i++) { vec3 a = uAx[i]; vec2 d = p.xy - a.xy; if (dot(d, d) < uAw.x * uAw.x && abs(abs(p.z - a.z) - uAw.y) < uAw.z) { float c = cos(uMv.w), s = sin(uMv.w); p.xy = a.xy + vec2(d.x * c - d.y * s, d.x * s + d.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); break; } } return p + uMv.xyz; }
  #else
    vec3 moved(vec3 p, inout vec3 n) { return p; }
  #endif
  `;
const LST_VERT = LST_MOVED + `attribute vec4 nor; attribute vec4 col; varying vec3 vP, vN, vC; varying vec4 vM; varying vec3 vT; uniform vec4 uM0[NM]; uniform vec3 uM1[NM];
  varying float vI;
  #ifdef LMAP
    attribute vec2 luv; varying vec2 vL;
    #ifdef ROOM
      attribute vec4 lit; varying vec3 vA;
    #endif
  #else
    attribute vec4 lit; varying vec3 vL;
  #endif
  void main() { vI = nor.w; vN = nor.xyz; vP = moved(position, vN); vC = col.rgb / 255.0; vC *= vC; int m = int(col.a + 0.5); vM = uM0[m]; vT = uM1[m];
  #ifdef LMAP
    vL = luv;
    #ifdef ROOM
      vA = lit.rgb / 255.0 * exp2(lit.a - 128.0);
    #endif
  #else
    vL = lit.rgb / 255.0 * exp2(lit.a - 128.0);
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }`;
const LST_FRAG = LST_HEAD + `varying vec3 vN, vC, vT; varying vec4 vM; varying float vI;
  #ifdef ROOM
    varying vec3 vA; uniform sampler2D uOpen;
  #endif
  #ifdef LMAP
    varying vec2 vL;
    vec3 lm(vec2 uv) { vec2 s = vec2(textureSize(uL, 0)), p = uv * s - 0.5, i = floor(p), f = p - i, a = f; vec2 w0 = (1.0 - a) * (1.0 - a) * (1.0 - a) / 6.0, w1 = (4.0 - 6.0 * a * a + 3.0 * a * a * a) / 6.0, w3 = a * a * a / 6.0, w2 = 1.0 - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / s, h1 = (i + 1.5 + w3 / g1) / s; return (texture2D(uL, h0).rgb * g0.x + texture2D(uL, vec2(h1.x, h0.y)).rgb * g1.x) * g0.y + (texture2D(uL, vec2(h0.x, h1.y)).rgb * g0.x + texture2D(uL, h1).rgb * g1.x) * g1.y; }
  #else
    varying vec3 vL;
  #endif
  void main() {
    vec3 N = normalize(vN), Vd = uCam - vP; float dist = length(Vd); vec3 V = Vd / max(dist, 1e-3), alb = vC; float rough = vM.x, metal = vM.y, spec = vM.z, wet = 0.0; vec3 A = abs(N);
    #ifdef ROOM
      vec3 L = lm(vL) * uLR * vI * vI + texture2D(uOpen, vL).r * vA;
    #elif defined(LMAP)
      vec3 L = lm(vL) * uLR;
    #else
      vec3 L = vL;
    #endif
    float near = smoothstep(60.0, 20.0, dist), inside = 0.0;
    #ifdef ROOM
      inside = 1.0;
    #elif !defined(LMAP)
      inside = step(0.5, vI);
    #endif
    
    if (vT.x > 15.0) { /* tiles of porcelain, each set a hair's breadth out of true, so that the lamps dance on them */
      vec2 q = A.x > A.z ? vP.zy : vP.xy, g = vec2(0.30, 0.60), t = q / g; t.y += 0.5 * mod(floor(t.x), 2.0); vec2 id = floor(t), f = min(fract(t), 1.0 - fract(t)) * g; float fw = max(fwidth(q.x), fwidth(q.y)), jo = (1.0 - smoothstep(0.003, 0.003 + fw + 0.001, min(f.x, f.y))) * clamp(0.012 / (fw + 0.004), 0.0, 1.0); vec2 pg = porcA(q); float k = h21(id); N = normalize(N + (A.x > A.z ? vec3(0.0, h21(id + 7.0) - 0.5, k - 0.5) : vec3(k - 0.5, h21(id + 7.0) - 0.5, 0.0)) * 0.05 * near);
      alb = mix(alb * (0.93 + 0.07 * k), vec3(0.016, 0.060, 0.34), pg.x); alb = mix(alb, vec3(0.70, 0.42, 0.13), pg.y); metal = pg.y * 0.8; alb *= 1.0 - 0.55 * jo; spec *= 1.0 - jo; }
    else if (vT.x > -0.5) { float lay = floor(vT.x + 0.5); vec2 q = A.y > 0.7 ? vP.xz : A.x > A.z ? vec2(vP.z, vP.y) : vP.xy; if (lay == 3.0 && A.y < 0.7 && vT.y < 0.5) q = q.yx; vec4 st = texture(uSt, vec3(q * vT.y, lay)); vec2 sl = (st.xy * 2.0 - 1.0) * vT.z * near; vec3 T = A.y > 0.7 ? vec3(1, 0, 0) : A.x > A.z ? vec3(0, 0, 1) : vec3(1, 0, 0), B = A.y > 0.7 ? vec3(0, 0, 1) : vec3(0, 1, 0); N = normalize(N + T * sl.x * 0.7 + B * sl.y * 0.7);
      alb *= mix(1.0, 0.42 + 1.16 * st.z, lay == 4.0 ? 0.16 : 0.85); rough = clamp(rough + (0.5 - st.w) * 0.25, 0.05, 1.0);
      L *= clamp(1.0 + dot(sl, vec2(0.10, 0.35)), 0.6, 1.4);
      if (inside < 0.5 && A.y < 0.7 && (lay == 4.0 || lay == 6.0 || lay == 5.0)) { /* rain has run down here for years: streaks, dark feet, pale places */
        float s = vn(vec2(q.x * 2.6, q.y * 0.16)) * 0.6 + vn(vec2(q.x * 7.0, q.y * 0.35)) * 0.4, big = fb(q * 0.33), foot = smoothstep(1.3, 0.0, vP.y + SLO * vP.x + 0.35 * big); alb *= mix(1.0, 0.70 + 0.52 * s, 0.6) * (0.80 + 0.42 * big) * (1.0 - 0.38 * foot); wet = foot * 0.5; } }
    if (metal < 0.1 && spec > 2.0) wet = 0.0;
    vec3 c = alb * (1.0 - metal) * L; vec3 r = reflect(-V, N); float nv = clamp(dot(N, V), 0.0, 1.0), F = pow(1.0 - nv, 5.0); vec3 F0 = mix(vec3(0.04 * spec), alb, metal), Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * F; float lum = dot(L, vec3(0.3, 0.6, 0.1));
    vec3 env = inside > 0.5 ? L * 0.85 : around(vP, r, rough * 6.0 + 0.4); float occ = inside > 0.5 ? 1.0 : clamp(lum * 5.0 + 0.12, 0.0, 1.0);
    c += env * Fr * occ * (1.0 - 0.75 * rough);
    gl_FragColor = vec4(inAir(c, vP), 1.0); }`;
// The ground: slabs with joints, asphalt, the red track, paint; everything wet, dry only where wheels and wind have been, puddles where it lies low.
const LST_GROUND = LST_HEAD + `varying vec3 vN, vC, vT; varying vec4 vM; varying vec2 vL; uniform sampler2D uMir, uMirS; uniform mat4 uMirM; uniform float uMirOn;
  vec2 mirAt(vec3 P, vec3 r, float reach) { vec4 c = uMirM * vec4(P + r * reach, 1.0); return clamp(c.xy / max(c.w, 0.05) * 0.5 + 0.5, 0.003, 0.997); }
  void main() {
    vec2 p = vP.xz; vec3 Vd = uCam - vP; float dist = length(Vd); vec3 V = Vd / max(dist, 1e-3), alb = vC, N0 = normalize(vN); vec3 L = texture2D(uL, vL).rgb * uLR; float kind = floor(vT.x + 0.5), k2 = vT.y; vec2 px = fwidth(p); float fw = max(px.x, px.y), near = smoothstep(45.0, 12.0, dist);
    float big = fb(p * 0.11), mid = fb(p * 0.55 + 7.0), hgt, joint = 0.0; vec2 sl; vec4 st;
    #ifdef PAINT
      kind = p.y > -6.75 && p.y < -3.75 ? 5.0 : 1.0;
    #endif
    if (kind == 2.0) { /* granite slabs in rows across the pavement, no two of one grey */
      vec2 q = p / vec2(0.80, 0.50); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q); vec2 e = min(f, 1.0 - f) * vec2(0.80, 0.50); float aa = fw + 0.001, jw = 0.004; joint = (1.0 - smoothstep(jw - aa, jw + aa, min(e.x, e.y))) * clamp(0.010 / aa, 0.0, 1.0); float t = h21(id + 3.0), t2 = h21(id + 31.0); st = vec4(0.5, 0.5, fb(p * 2.3 + t * 17.0), 0.5); vec4 s2 = texture(uSt, vec3(p * 2.6 + t2 * 5.0, 1.0));
      alb *= (0.84 + 0.24 * t) * mix(vec3(0.97, 1.0, 1.04), vec3(1.03, 0.99, 0.94), t2) * (0.42 + 0.34 * st.z + 0.72 * s2.z); alb *= 1.0 - 0.62 * joint; hgt = 0.55 + 0.3 * (t - 0.5) + 0.35 * (s2.w - 0.5) - 0.5 * joint; sl = (st.xy - 0.5) * 0.5 + (s2.xy - 0.5) * 0.5 + (vec2(t, t2) - 0.5) * 0.05;
      #ifndef PAINT
      { float y = p.y + 8.2, a = abs(y); if (a < 0.19 + fw && p.x > -7.5 && p.x < 74.0) { /* a band of painted porcelain runs down the pavement from the station */
        float on = smoothstep(0.19 + fw, 0.19 - fw, a), gd = smoothstep(0.012 + fw, 0.012 - fw, abs(a - 0.168)), x2 = p.x / 0.36, u8 = p.x / 0.72, i8 = floor(u8); vec2 c = vec2((fract(u8) - 0.5) * 0.72, y), e = vec2(0.36 - abs(c.x), y); float b = 0.0;
        { float rr = length(c), an = atan(c.y, c.x), R0 = 0.138 * (0.60 + 0.40 * pow(abs(cos(an * 4.0)), 0.6)); b = smoothstep(fw, -fw, rr - R0) * (0.62 + 0.38 * smoothstep(0.035, 0.12, rr)); gd = max(gd, smoothstep(0.030 + fw, 0.030 - fw, rr)); b *= 1.0 - smoothstep(0.040 + fw, 0.040 - fw, rr); }
        { vec2 l = vec2(e.x * 0.80 + abs(y) * 0.60, abs(y) * 0.80 - e.x * 0.60); float t = clamp(l.x / 0.165, 0.0, 1.0), d = 0.040 * sin(3.1416 * pow(t, 0.75)) - abs(l.y - 0.006); if (l.x > 0.0 && l.x < 0.165) b = max(b, smoothstep(-fw, fw, d) * 0.92); b = max(b, smoothstep(0.022 + fw, 0.022 - fw, length(e))); }
        float jt = (1.0 - smoothstep(0.0025, 0.0025 + fw, (0.5 - abs(fract(x2 - 0.5) - 0.5)) * 0.36)) * clamp(0.008 / fw, 0.0, 1.0); vec3 pc = mix(vec3(0.80, 0.80, 0.77), vec3(0.018, 0.065, 0.36), clamp(b, 0.0, 1.0)); pc = mix(pc, vec3(0.72, 0.44, 0.14), gd); pc *= 1.0 - 0.6 * jt; alb = mix(alb, pc, on); hgt = mix(hgt, 0.42, on); sl *= 1.0 - 0.85 * on; joint = mix(joint, jt, on); } }
      #endif
    }
    else if (kind == 0.0) { st = texture(uSt, vec3(p / 1.7, 0.0)); alb *= 0.35 + 1.25 * st.z; hgt = st.w; sl = (st.xy - 0.5) * 1.6; }
    else { float sc = kind == 5.0 ? 0.62 : 0.34; st = texture(uSt, vec3(p * sc, 1.0)); vec4 s2 = texture(uSt, vec3(p.yx * sc * 2.7 + 0.37, 1.0)); alb *= 0.34 + 0.80 * st.z + 0.50 * s2.z; hgt = st.w * 0.6 + s2.w * 0.4; sl = (st.xy - 0.5) * 0.9 + (s2.xy - 0.5) * 0.7;
      if (kind == 1.0) { float seam = smoothstep(0.02 + fw, 0.006, abs(p.y - 0.02 - 0.03 * vn(p * vec2(0.7, 0.0)))) * 0.5; float patch1 = step(0.78, h21(floor(vec2(p.x / 7.3, (p.y + 3.2) / 3.2)) + 5.0)) * smoothstep(0.0, 0.04, min(fract(p.x / 7.3), 1.0 - fract(p.x / 7.3)) * 7.3 - 1.2); alb *= 1.0 - 0.35 * seam; alb *= 1.0 - 0.28 * patch1; } }
    float paint = 0.0;
    #ifdef PAINT
      { float wear = fb(p * 5.0) * 0.55 + st.w * 0.45; paint = smoothstep(0.20, 0.32, wear); if (paint < 0.04) discard; alb = mix(alb * 0.2, vC * (0.72 + 0.35 * st.z), paint); hgt += 0.08; sl *= 0.6; }
    #endif
    /* how wet: a film nearly everywhere, dry islands, two tracks a lane where the wheels have pressed the water out */
    float lane = kind == 1.0 || kind == 4.0 ? 1.0 : 0.0, tr = lane * (exp(-pow((abs(abs(p.y) - 1.6) - 0.78) / 0.24, 2.0))) * (0.62 + 0.42 * vn(vec2(p.x * 0.13, p.y * 2.0))), gut = exp(-pow((abs(p.y) - 2.85) / 0.30, 2.0)) * lane, dry = smoothstep(0.54, 0.70, fb(p * 0.42 + 19.0) + 0.16 * (st.w - 0.5) + 0.20 * tr);
    float film = clamp(1.0 - 0.52 * dry - 0.30 * tr, 0.0, 1.0) * (kind == 2.0 ? 0.80 : 1.0), level = 0.10 + 0.95 * smoothstep(0.50, 0.74, big * 0.55 + mid * 0.45) + 0.55 * gut - 0.42 * tr - 0.30 * dry - (kind == 2.0 ? 0.10 : 0.0) + 0.28 * joint, flood = smoothstep(hgt - 0.07, hgt + 0.09, level) * (1.0 - 0.6 * paint);
    alb *= mix(1.45, 0.72, film) * mix(1.0, 0.75, flood) * (lane > 0.5 ? 1.35 : 1.0);
    float a = clamp(V.y + SLO * V.x, 0.0, 1.0), F = 0.035 + 0.965 * pow(1.0 - a, mix(5.2, 4.4, flood)); vec2 rip = 0.0035 * vec2(sin(p.x * 3.1 + uT * 1.3 + mid * 9.0), cos(p.y * 2.7 - uT * 1.1 + big * 11.0)); vec3 N = normalize(N0 + mix(vec3(sl.x, 0.0, sl.y) * mix(0.10, 0.22, film) * near, vec3(rip.x, 0.0, rip.y), flood)); vec3 r = reflect(-V, N); r.y = abs(r.y);
    vec3 m;
    #ifdef LITE
      m = around(vP, r, mix(3.4, 1.2, flood)) ;
    #else
      if (uMirOn > 0.5) { vec2 q = mirAt(vP, r, 7.0); m = mix(textureLod(uMirS, q, 0.0).rgb, min(textureLod(uMir, q, 0.6).rgb, vec3(5.0)), flood); } else m = around(vP, r, 3.0);
    #endif
    float gl = mix(film * (0.62 + 0.45 * hgt), 1.0, flood); vec3 c = alb * L + m * F * gl * (1.0 - 0.7 * joint);
    c += L * 0.018 * film * (1.0 - flood); /* the lamps in the grain of the wet stone */
    gl_FragColor = vec4(inAir(c, vP), 1.0); }`;
// A lamp, a letter, a screen: only its own light.
const LST_EMIT = [LST_MOVED + 'attribute vec4 col; varying vec3 vP, vC, vO; varying float vE, vK; uniform vec4 uM0[NM]; void main() { vec3 n = vec3(0.0); vP = moved(position, n); vO = position; vC = col.rgb / 255.0; vC *= vC; int m = int(col.a + 0.5); vE = uM0[m].w; vK = m == HEADM ? 1.0 : m == TAILM ? 2.0 : 0.0;\n#ifdef MOVE\nif (m == TAILM) vE *= uBrk;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }', LST_HEAD + 'varying vec3 vC, vO; varying float vE, vK; uniform float uGlowK; void main() { vec3 c = vC * vE * uGlowK; if (vK > 0.5) { /* lamps of vehicles near by: small cells behind the glass, brightest for whoever stands before them */ vec3 n = cross(dFdx(vP), dFdy(vP)), v = normalize(uCam - vP); float k = abs(dot(normalize(n + 1e-9), v)), g = vK < 1.5 ? 0.030 : 0.016; vec2 q = vO.zy / g, f = abs(fract(q) - 0.5); float fw = max(fwidth(q.x), fwidth(q.y)), e = 1.0 - smoothstep(0.30 - fw, 0.50 + fw * 0.5, max(f.x, f.y)), near = 1.0 - smoothstep(0.15, 0.6, fw); c *= mix(1.0, 0.42 + 0.95 * e, near) * (vK < 1.5 ? 0.30 + 0.70 * k * k : 0.55 + 0.45 * k); } gl_FragColor = vec4(inAir(c, vP), 1.0); }'];
// The flats: behind each window a room of its own, reckoned for the eye that looks in. aW: middle of the window's lower edge along the wall, width, height, what kind; seed.
const LST_PANE = ['attribute vec2 uvw; attribute vec4 aw; attribute vec2 as; varying vec2 vU; varying vec4 vW; varying vec2 vS; varying vec3 vP; void main() { vU = uvw; vW = aw; vS = as; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', LST_HEAD + `varying vec2 vU; varying vec4 vW; varying vec2 vS;
  void main() { /* vU in metres from the middle of the lower edge; vW: width, height, kind, side (+1 the wall looks to -z ... the room lies towards +z * side) */
    float sd = vS.y, W = vW.x, H = vW.y, kind = floor(vW.z + 0.5), s = vS.x; vec3 V = normalize(vP - uCam), d = vec3(V.x * sd, V.y, max(V.z * sd, 0.02)); vec3 q = vec3(vU, 0.0); float hw = W * 0.5 + 0.5 + s * 1.2, ce = H + 0.35, fl = -0.75, D = 3.0 + 1.6 * fract(s * 7.3);
    float tx = ((d.x > 0.0 ? hw : -hw) - q.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), ty = ((d.y > 0.0 ? ce : fl) - q.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), tz = D / d.z, t = min(tx, min(ty, tz)); vec3 h = q + d * t; vec3 wall = mix(vec3(0.80, 0.74, 0.64), mix(vec3(0.52, 0.62, 0.62), vec3(0.78, 0.52, 0.40), fract(s * 13.1)), step(0.55, fract(s * 5.7))), alb = wall;
    if (t == ty) alb = d.y > 0.0 ? vec3(0.86) : vec3(0.35, 0.24, 0.16); else if (t == tz) { vec2 b = vec2(h.x + (fract(s * 3.1) - 0.5) * 1.4, h.y - 1.05); if (abs(b.x) < 0.42 && abs(b.y) < 0.30) alb = mix(vec3(0.12, 0.2, 0.26), vec3(0.8, 0.5, 0.2), vn(b * 6.0 + s * 40.0)); if (h.y < 0.35 && abs(h.x - 0.3) < 1.1) alb = vec3(0.16, 0.2, 0.24); vec2 sh = vec2(h.x + hw - 0.55, h.y); if (sh.x > 0.0 && sh.x < 0.8 && fract(s * 11.0) > 0.4) alb = mix(vec3(0.25, 0.17, 0.1), vec3(0.2) + 0.7 * vec3(h21(floor(sh * vec2(14, 3.4)) + s), h21(floor(sh * vec2(14, 3.4)) + s + 5.0), h21(floor(sh * vec2(14, 3.4)) + s + 9.0)), step(0.14, fract(sh.y * 3.4))); }
    vec3 lp = vec3((fract(s * 17.0) - 0.5) * hw, H + 0.0 - 0.35 * step(0.5, fract(s * 23.0)), D * 0.5), lc = kind == 1.0 ? vec3(1.0, 0.62, 0.30) : kind == 2.0 ? vec3(1.0, 0.86, 0.70) : vec3(0.35, 0.50, 1.0); float pw = kind == 0.0 ? 0.0 : kind == 3.0 ? 0.55 * (0.8 + 0.2 * sin(uT * 3.1 + s * 60.0) * sin(uT * 7.7 + s * 20.0)) : 1.0 + 0.6 * fract(s * 29.0); vec3 lv = lp - h; vec3 c = alb * lc * pw * (0.22 + 1.5 / (1.0 + dot(lv, lv) * 0.9)); c += alb * vec3(0.014, 0.022, 0.045);
    { vec3 o = lp - q; float b = dot(o, d); float dd = length(o - d * b); if (kind > 0.5 && kind < 2.5 && b < t + 0.3) c += lc * (smoothstep(0.17, 0.14, dd) * 3.2 + 0.05 / (0.05 + dd * dd * 6.0)); } /* the lamp itself */
    float cu = 0.10 + 0.30 * fract(s * 41.0), ex = W * 0.5 - abs(vU.x), fold = 0.72 + 0.28 * sin(vU.x * 46.0 + 2.0 * sin(vU.x * 9.0)); if (ex < cu * W) { vec3 cl = mix(vec3(0.85, 0.80, 0.72), vec3(0.42, 0.36, 0.34), step(0.6, fract(s * 53.0))); c = mix(c, cl * fold * (lc * pw * 0.36 + vec3(0.012, 0.018, 0.034)), 0.90); } /* curtains, lit from behind */
    else if (fract(s * 61.0) > 0.55) c = mix(c, vec3(0.9, 0.88, 0.84) * fold * (lc * pw * 0.42 + vec3(0.012, 0.018, 0.034)), 0.45); /* a thin one before the whole window */
    vec3 N = vec3(0.0, 0.0, -sd); N.xy += (vec2(vn(vP.xy * 1.3 + s * 9.0), vn(vP.yx * 1.1 + s * 5.0)) - 0.5) * 0.020; N = normalize(N); vec3 r = reflect(V, N); float F = 0.05 + 0.95 * pow(1.0 - clamp(-dot(V, N), 0.0, 1.0), 5.0); c = c * (1.0 - F) + around(vP, r, 0.6) * F * 1.15; gl_FragColor = vec4(inAir(c, vP), 1.0); }`];
// The glass of the shops: what it mirrors, a breath of steam from below where it is warm inside.
const LST_GLASS = [LST_MOVED + 'attribute vec4 nor; attribute vec4 col; varying vec3 vP, vN; varying float vMist, vTint; void main() { vN = nor.xyz; vP = moved(position, vN); vMist = pow(col.r / 255.0, 2.0); vTint = pow(col.g / 255.0, 2.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }', LST_HEAD + `varying vec3 vN; varying float vMist, vTint;
  void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; vec2 q = abs(N.z) > 0.5 ? vP.xy : vP.zy; vec3 n = normalize(N + vec3(vn(q * 0.7) - 0.5, vn(q.yx * 0.8 + 4.0) - 0.5, 0.0) * 0.012); vec3 r = reflect(-V, n); float F = 0.045 + 0.955 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0); vec3 m = around(vP, r, 0.3) * F * 1.05; float a = F;
    float h = vP.y + SLO * vP.x; if (vMist > 0.02) { float f = vMist * smoothstep(1.5, 0.1, h + 0.5 * fb(q * 1.7)) * 0.8; m += vec3(0.55, 0.50, 0.44) * f; a = max(a, f); }
    a = 1.0 - (1.0 - a) * (1.0 - vTint); gl_FragColor = vec4(m, a); }`];
const LST_GLASSY = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const LST_SKY = ['varying vec3 vP, vD; void main() { vD = position; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', LST_HEAD + 'varying vec3 vD; void main() { gl_FragColor = vec4(skyC(normalize(vD)), 1.0); }'];

// ---------- Building ----------
function lstMat(v, f, defs = {}, o = {}) { const m = new THREE.ShaderMaterial(Object.assign({ vertexShader: v, fragmentShader: f, uniforms: LST.u, defines: Object.assign({ SLO: LST.SL.toFixed(4), NM: LST.H.mats.length, TAILM: LST.H.names.indexOf('taillamp'), HEADM: LST.H.names.indexOf('headlamp') }, LST.night ? { NIGHT: '' } : {}, defs) }, o)); m.extensions = { derivatives: true }; m.toneMapped = false; LST.mats.push(m); return m; }
function lstLevel(lite) { if (LST.lite === lite) return; LST.lite = lite; for (const m of LST.mats) { if (lite) m.defines.LITE = ''; else delete m.defines.LITE; m.needsUpdate = true; } }
function lstPanes(list) { const n = list.length, P = new Float32Array(n * 12), U = new Float32Array(n * 8), W = new Float32Array(n * 16), S = new Float32Array(n * 8), I = []; list.forEach((q, i) => { const [x, y, z, ux, , , w, h, kind, seed] = q; for (let k = 0; k < 4; k++) { const a = k === 1 || k === 2 ? w : 0, b = k > 1 ? h : 0; P.set([x + ux * a, z + b, -y], (i * 4 + k) * 3); U.set([a - w / 2, b], (i * 4 + k) * 2); W.set([w, h, kind, 0], (i * 4 + k) * 4); S.set([seed, -ux], (i * 4 + k) * 2); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uvw', new THREE.BufferAttribute(U, 2)); g.setAttribute('aw', new THREE.BufferAttribute(W, 4)); g.setAttribute('as', new THREE.BufferAttribute(S, 2)); g.setIndex(I); g.computeBoundingSphere(); return g; }
const lstNight = () => /night/.test(location.hash) || LST.wantNight; // the same avenue at twelve past four in the night
async function lstBuild(api) {
  const night = LST.night = !!lstNight(), NR = LST.nr = 1;
  api.wait('One street: shops, windows, light …'); await Promise.all([lstLib(api), api.load('assets/look-street-' + NR + '.js'), window.SF_ASSETS && SF_ASSETS.earth_0 ? 0 : api.load('assets/earth.js')]); const S = LST.set, D = SF_ASSETS['look_street_' + NR], Q = await lstHead(D.head), B = await lstBytes(D.geo), O = D.lights[night ? 1 : 0], H = LST.H = { mats: S.mats, names: S.names, movers: Q.movers }, air = await lstGrid(O.grid, O.grange, Q.grid), tl = lstLightTex(await lstImage(O.light)); LST.SL = Q.sl; LST.air = air;
  const st = earthStone(); while (!st.whole) await lookBreath(2);
  LST.u = { uCam: { value: new THREE.Vector3() }, uSt: { value: st }, uCube: { value: null }, uCubeP: { value: new THREE.Vector3(20, 3, 0) }, uL: { value: tl }, uLR: { value: O.range }, uT: { value: 0 }, uAir: { value: 0.0022 }, uGlowK: { value: 1 }, uMir: { value: null }, uMirS: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirOn: { value: 0 }, uM0: { value: new Float32Array(H.mats.flatMap((m, i) => [m[0], m[1], m[2], LST_SHINE[H.names[i]] ?? m[3]])) }, uM1: { value: new Float32Array(H.mats.flatMap((m, i) => [({ gslab: 2, gpark: 0, gasph: 1, gtrack: 5, gkerb: 4, paintw: 6 })[H.names[i]] ?? m[4], m[5], m[6]])) } };
  const g = LST.g = new THREE.Group(), S2 = LST.S2 = new THREE.Scene(), S2g = LST.S2g = new THREE.Group(), M = { prop: lstMat(LST_VERT, LST_FRAG), shell: lstMat(LST_VERT, LST_FRAG, { LMAP: '' }), room: lstMat(LST_VERT, LST_FRAG, { LMAP: '', ROOM: '' }, { uniforms: Object.assign({}, LST.u, { uL: { value: S.light }, uLR: { value: S.range }, uOpen: { value: S.open } }) }), ground: lstMat(LST_VERT, LST_GROUND, { LMAP: '' }), decal: lstMat(LST_VERT, LST_GROUND, { LMAP: '', PAINT: '' }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), emit: lstMat(...LST_EMIT), pane: lstMat(...LST_PANE, {}, { side: THREE.DoubleSide }), glass: lstMat(...LST_GLASS, {}, LST_GLASSY), sky: lstMat(...LST_SKY, {}, { side: THREE.BackSide, depthWrite: false }) };
  M.emit.userData.glow = true; for (const k in M) if (k !== 'emit') M[k].userData.glow = false; LST.M = M; const add = (geo, mat, mirrored = true) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; g.add(m); let c = null; if (mirrored !== false) { c = new THREE.Mesh(geo, mat); c.matrixAutoUpdate = false; S2g.add(c); if (mirrored === 'cube') { c.visible = false; LST.parts.push(c); } } return m; };
  // every piece to its place: what is drawn alike and stands near each other becomes one mesh
  const bins = new Map(), put = (what, mat, c, mv, job) => { const k = (mv || '') + '|' + mat + '|' + c; if (!bins.has(k)) bins.set(k, { what, mat, c, mv, jobs: [] }); bins.get(k).jobs.push(job); }, piece = x => { let c = 0; while (c < Q.cut.length - 2 && x >= Q.cut[c + 1]) c++; return c; }, away = mv => mv && night && mv !== 'van'; let at = 0;
  Q.own.forEach((one, i) => { if (!one) return; const [id, M, mv, tint] = Q.place[at++], o = S.lib[id], k = O.on.k[i]; if (away(mv)) return; const c = mv ? 0 : o.kind === 'back' ? -1 : piece(M[0] * o.x + M[1] * o.y + M[3]), job = { M, k, kind: o.kind, tint: tint ? tint.map(Math.sqrt) : null, far: o.kind === 'back' ? (night ? [0.10, 0.12, 0.17] : [1, 1, 1]) : null }; let e = o.emit; if (e && o.kind === 'back' && night) e = lstSift(e, v => (v >> 2) * 7919 % 100 < 16);
    if (o.prop) put('prop', 'prop', c, mv, { ...job, q: o.prop }); if (o.shell) put('room', 'room', c, mv, { ...job, q: o.shell }); if (o.glass) put('glass', 'glass', c, mv, { ...job, q: o.glass }); if (e) k < 0.06 ? put('prop', 'prop', c, mv, { ...job, q: e, dark: true }) : put('emit', 'emit', c, mv, { ...job, q: e }); });
  for (const p of Q.parts) { const mv = /^m[vg]_/.test(p.n) ? p.n.slice(3) : null; if (away(mv)) continue; const q = lstPart(B, p), on = O.on.groups, c = mv ? 0 : p.c, job = { M: null, k: 1, on, kind: 'own' }; if (p.k !== 'prop') { put(p.k === 'glass' ? 'glass' : 'flat', p.k, c, mv, { ...job, q }); continue; } const a = lstSift(q, i => !S.shine[q.m[i]]), e = lstSift(q, i => S.shine[q.m[i]] && on[q.grp[i]] >= 0.06), d = lstSift(q, i => S.shine[q.m[i]] && on[q.grp[i]] < 0.06); if (a) put('prop', 'prop', c, mv, { ...job, q: a }); if (e) put('emit', 'emit', c, mv, { ...job, q: e }); if (d) put('prop', 'prop', c, mv, { ...job, q: d, dark: true }); }
  LST.go = {}; const go = {}; for (const b of bins.values()) { const G = lstWeld(b.jobs, b.what, air, S); await lookBreath(1); if (b.mv) { const N = go[b.mv] || (go[b.mv] = lstMoverMats(b.mv, Q.movers[b.mv])), o = LST.go[b.mv], n = S2g.children.length, m = add(G, N[b.mat], b.mat !== 'glass'); m.name = b.mv; m.renderOrder = b.mat === 'glass' ? 6 : 0; o.geo.push([G, G.boundingSphere.center.clone()]); o.par.push(...S2g.children.slice(n)); continue; }
    const m = add(G, M[b.mat], b.mat === 'glass' ? false : b.mat === 'ground' || b.mat === 'decal' ? 'cube' : true); m.name = b.mat + b.c; m.renderOrder = b.mat === 'glass' ? 5 : b.mat === 'decal' ? 1 : 0; }
  bins.clear(); const panes = Q.panes.map((q, i) => [...q.slice(0, 8), O.on.panes[i], q[8]]);
  add(lstPanes(panes), M.pane).name = 'panes'; LST.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), M.sky); LST.sky.frustumCulled = false; LST.sky.renderOrder = -10; g.add(LST.sky); LST.sky2 = LST.sky.clone(); S2g.add(LST.sky2); S2.add(S2g); S2.matrixAutoUpdate = S2g.matrixAutoUpdate = false;
  const [wx, wz] = LST.at; g.position.set(wx, 0, wz); g.rotation.y = -LST.a; g.updateMatrixWorld(true); { const c = Math.cos(LST.a), s = Math.sin(LST.a); g.position.set(wx - c * LST.x0, 0, wz - s * LST.x0); } g.updateMatrixWorld(true); g.matrixAutoUpdate = false; S2g.matrix.copy(g.matrixWorld); S2.updateMatrixWorld(true); LST.inv = new THREE.Matrix4();
  const e = new THREE.WebGLCubeRenderTarget(1, { type: THREE.HalfFloatType }); LST.u.uCube.value = e.texture; lstLevel(api.lite); lstOnly(null); lstPhoto(api, 20); api.wait('The people of the street …'); await lstFolk(api); await lstCrew(); lstBoards(); g.updateMatrixWorld(true); S2.updateMatrixWorld(true); g.updateMatrixWorld = () => {}; S2.matrixWorldAutoUpdate = false; /* nothing of the street itself ever moves: the shader carries what drives, the people see to themselves */ LST.ready = true;
  const [sx, sz] = lstWorld(3.2, -8.3); return { now: g, walk: { x: sx, z: sz, yaw: Math.atan2(26.8, -12.8) + LST.a, eye: 1.65, speed: 1.9, fov: 52, ground: lstGround, free: lstFree }, update: lstUpdate };
}
function lstPhoto(api, x) { // the street photographed from its middle, for everything that shines
  const r = R.renderer, u = LST.u, rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.1, 500, rt), y = lstGY(x) + 2.6, was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; u.uCam.value.set(x, y, 0); u.uCubeP.value.set(x, y, 0); cc.position.set(x, y, 0).applyMatrix4(LST.g.matrixWorld); cc.quaternion.copy(LST.g.quaternion); LST.sky2.position.set(x, y, 0); LST.sky2.updateMatrix(); for (const c of LST.parts) c.visible = true; u.uMirOn.value = 0; cc.updateMatrixWorld(true); cc.update(r, LST.S2); u.uCube.value = rt.texture; for (const c of LST.parts) c.visible = false; r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; LST.cubes.push(rt);
}
// Wet stone is a dull mirror: what it shows is drawn out downwards. The mirrored street is blurred for it once, across and then along.
const LST_SOFT = ['varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', 'precision highp float; varying vec2 vU; uniform sampler2D tM; uniform vec2 uD; uniform float uLod; void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -8; i <= 8; i++) { float o = float(i), k = exp(-o * o * 0.040); s += min(textureLod(tM, clamp(vU + uD * o, 0.002, 0.998), uLod).rgb, vec3(4.0)) * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }'];
function lstSoft(M) {
  const r = R.renderer, w = M.rt.width >> 2, h = M.rt.height >> 2; let S = M.soft; if (!S) { const t = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }), m = new THREE.ShaderMaterial({ vertexShader: LST_SOFT[0], fragmentShader: LST_SOFT[1], uniforms: { tM: { value: null }, uD: { value: new THREE.Vector2() }, uLod: { value: 0 } }, depthTest: false, depthWrite: false }); m.toneMapped = false; const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); S = M.soft = { a: t(), b: t(), m, s, c: new THREE.Camera() }; } if (S.a.width !== w || S.a.height !== h) { S.a.setSize(w, h); S.b.setSize(w, h); }
  const u = S.m.uniforms; u.tM.value = M.rt.texture; u.uLod.value = 2.0; u.uD.value.set(0.0042 * h / w * 1.6, 0); r.setRenderTarget(S.a); r.render(S.s, S.c); u.tM.value = S.a.texture; u.uLod.value = 0; u.uD.value.set(0, 0.0105); r.setRenderTarget(S.b); r.render(S.s, S.c); LST.u.uMirS.value = S.b.texture;
}
function lstMirror(cam) { // the street seen from under the ground
  const r = R.renderer, u = LST.u; if (LST.lite || GFX.quality === 'low') { u.uMirOn.value = 0; return; } const w = Math.max(2, Math.round(POST.w / 2)), h = Math.max(2, Math.round(POST.h / 2)); let M = LST.mir; if (!M) M = LST.mir = { rt: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam: new THREE.PerspectiveCamera(), n: new THREE.Vector3(LST.SL, 1, 0).normalize() }; if (M.rt.width !== w || M.rt.height !== h) M.rt.setSize(w, h);
  const v = M.cam, L = LST.inv, p = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld).applyMatrix4(L), q = new THREE.Quaternion().setFromRotationMatrix(cam.matrixWorld), gq = LST.g.quaternion.clone().invert(); q.premultiply(gq); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); const d = 2 * p.dot(M.n); p.addScaledVector(M.n, -d); f.reflect(M.n); up.reflect(M.n); v.position.copy(p); v.up.copy(up); v.lookAt(f.add(p)); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse); v.updateMatrixWorld(true); v.matrixWorldInverse.copy(v.matrixWorld).invert(); u.uMirM.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); v.matrixWorldAutoUpdate = false; v.matrixWorld.premultiply(LST.g.matrixWorld); v.matrixWorldInverse.copy(v.matrixWorld).invert();
  const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, due = r.shadowMap.needsUpdate, keep = u.uCam.value.clone(); u.uMir.value = u.uMirS.value = null; u.uCam.value.copy(p); LST.sky2.position.copy(p); LST.sky2.updateMatrix(); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(M.rt); r.clear(); const G = LST.folkG, far = G && GFX.quality === 'high'; if (far) LST.S2.children.push(G); r.render(LST.S2, v); if (far) LST.S2.children.pop(); lstSoft(M); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = due; u.uCam.value.copy(keep); u.uMir.value = M.rt.texture; u.uMirOn.value = 1;
}
function lstUpdate(dt, api) {
  if (!LST.ready || !LST.g.visible) return; lstLevel(api.lite); const u = LST.u, c = api.camera; u.uT.value = api.time; LST.g.updateMatrixWorld(); LST.inv.copy(LST.g.matrixWorld).invert(); u.uCam.value.setFromMatrixPosition(c.matrixWorld).applyMatrix4(LST.inv); LST.sky.position.copy(u.uCam.value); LST.sky.updateMatrix(); if (api.dome) api.dome.visible = false; lstView.f.setFromProjectionMatrix(lstView.m.multiplyMatrices(c.projectionMatrix, lsfM.copy(c.matrixWorld).invert())); lstTraffic(Math.min(dt, 0.1), api.time); lstFolkStep(Math.min(dt, 0.1), api.time); lstBoardsStep(); lstMirror(c); lstNoShade();
}
// The shade in corners is already in the light reckoned beforehand; the pass that guesses it from the depth drew fine stripes on the flat road. It is left out while this room is drawn, and given back in the same picture.
function lstNoShade() { const L = gfxLevel(); if (L.ao && !LST.ao) { LST.ao = [L, L.ao]; L.ao = 0; } }
{ const was = window.moodUniforms; window.moodUniforms = function (u) { if (LST.ao) { LST.ao[0].ao = LST.ao[1]; LST.ao = null; } was(u); }; }
// ---------- People ----------
// Bodies, clothes and movements are those of the game (js/folk.js, js/today.js: 24 people from everywhere, drawn for this game). The light on each of them is a small photograph of the street taken where they stand.
// who: number in TODAY_LOOKS; dress: top, trousers, shoes, hat; x, z, h: where, and which way they look (0 = to +z, towards the south side; PI/2 = down the avenue); does; y: height of the floor, if it is not the pavement
const LST_FOLK = [
  { who: 7, dress: ['#a8552f', '#2f3a4c', '#d8d2c6'], x: 25.1, z: 4.2, h: -2.0, does: 'phone', night: 1 }, // waits for the bus
  { who: 20, dress: ['#6f7b5a', '#26282d', '#e0ddd2'], x: 28.35, z: 5.10, h: Math.PI, seat: 0.51, lit: 2.1, does: 'sitphone', night: 1 }, // the next bus is in three minutes
  { who: 16, dress: ['#c79a35', '#2b2f3a', '#e8e4da'], x: 11.25, z: -7.7, h: -1.35, does: 'phone' }, // takes a scooter
  { who: 15, dress: ['#3f6d86', '#2c2e36', '#d9d4c8'], x: 13.2, z: -10.15, h: 1.25, does: 'talk', to: 4 }, // in front of the bookshop
  { who: 9, dress: ['#8a3b34', '#b9b0a0', '#e4e0d6'], x: 14.1, z: -9.85, h: -1.89, does: 'listen', to: 3 },
  { who: 18, dress: ['#54687e', '#24272e', '#cfcabd', '#b86a3a'], x: 30.79, z: 8.1, h: -1.27, seat: 0.46, does: 'sitcup', to: 6 }, // the terrace of the café, coat on
  { who: 3, dress: ['#51607a', '#3a3833', '#6b5a42', '#7a5a35'], x: 29.59, z: 8.42, h: 1.73, seat: 0.46, does: 'sittalk', to: 5 },
  { who: 10, dress: ['#8f4038', '#2c3542', '#e2ded2', '#b7ab8c'], x: 11.35, z: 6.0, h: 2.35, does: 'phone' }, // the car is charging
  { who: 13, dress: ['#b98a3a', '#2a2c32', '#e6e2d8'], walk: [96, -34], z: -8.75, v: 1.32, s: 0.62, does: 'swing', night: 1 },
  { who: 14, dress: ['#4c5870', '#3a3833', '#3a3b40', '#8a6a42'], walk: [-34, 96], z: -9.15, v: 1.02, s: 0.47, does: 'swing' },
  { who: 4, dress: ['#6b7f8a', '#2b2e35', '#a8483a'], walk: [96, -34], z: 7.15, v: 1.42, s: 0.52, does: 'swing' },
  { who: 8, dress: ['#77806a', '#2b3646', '#d8d2c6', '#7a3f4a'], walk: [-34, 96], z: 6.55, v: 1.25, s: 0.30, does: 'phone', night: 1 },
  { who: 21, dress: ['#8a4a5a', '#2c2f36', '#e6e2d8', '#d8cfb8'], x: 12.4, z: 14.66, h: Math.PI + 0.15, y: -0.09, seat: 0.33 - -0.09, does: 'sitbook' }, // on the steps of the library
  { who: 1, dress: ['#55707a', '#33363c', '#ece8de', '#2f3a4c'], x: 14.5, z: 15.80, h: Math.PI - 0.2, y: 0.75, seat: 0.42, does: 'sitlap' },
  { who: 5, dress: ['#6c5a7a', '#2f3138', '#d8d4ca', '#3a4a5a'], x: 21.3, z: 13.1, h: Math.PI, y: 3.59, seat: 0.46, does: 'sitbook' }, // first floor, at the window
  { who: 12, dress: ['#e6e0d2', '#2f4a40', '#3a3b40', '#2f4a40'], x: -2.05, z: 16.1, h: Math.PI, y: 0.03, does: 'work' }, // behind the bar
  { who: 23, dress: ['#e8dcc6', '#3a3833', '#d8d2c6'], x: 33.5, z: 14.45, h: Math.PI, y: -0.99, does: 'work', night: 1 }, // the bakery
  { who: 6, dress: ['#e8583a', '#26282d', '#e8f0d0'], x: 25.575, z: -12.46, h: 0, y: -0.53, does: 'run', v: 2.9, night: 1 }, // two run in the window of the sports hall
  { who: 11, dress: ['#35b8c8', '#2b2e35', '#f2c23a'], x: 27.65, z: -12.46, h: 0, y: -0.53, does: 'run', v: 2.6 },
  { who: 0, dress: ['#d8cdb8', '#3a4a5a', '#e4e0d6'], x: 19.03, z: -12.12, h: 0, y: -0.40, seat: 0.72, does: 'sitcup' }, // tea at the counter in the window
  { who: 19, dress: ['#e9e4d8', '#2c3a6a', '#d8d2c6'], x: 9.78, z: -13.05, h: 0, y: -0.40, seat: 0.46, does: 'sitbook', brush: true }, // paints a plate
  { who: 22, dress: ['#5f7a4a', '#2b2e35', '#e0ddd2'], x: 21.75, z: -10.12, h: 0.3, seat: 0.46, does: 'sitphone' }, // on a seat like a cup
  { who: 2, dress: ['#a9b3a4', '#38404c', '#e2ded2'], x: 15.7, z: 13.4, h: 0.9, y: -0.51, does: 'listen' }, // at the desk of the library
];
const lsfA = new THREE.Vector3(), lsfB = new THREE.Vector3(), lsfC = new THREE.Vector3(), lsfD = new THREE.Vector3(), lsfE = new THREE.Vector3(), lsfT = new THREE.Vector3(), lsfK = new THREE.Vector3(), lsfZ = new THREE.Vector3(), lsfO = new THREE.Vector3(), lsfV = new THREE.Vector3(), lsfW2 = new THREE.Vector3(), lsfS = new THREE.Vector3(), lsfQ = new THREE.Quaternion(), lsfQ2 = new THREE.Quaternion(), lsfQ3 = new THREE.Quaternion(), lsfQ4 = new THREE.Quaternion(), lsfN = new THREE.Quaternion();
function lstChain(B, P) { // turn a row of bones so that their ends come to lie at P (metres of the page), reckoned from the matrices of the last reckoning; the matrices themselves are renewed once, at the end of the pose
  const D = lsfN.identity(); lsfO.setFromMatrixPosition(B[0].matrixWorld);
  for (let i = 0; i < P.length; i++) { lsfV.setFromMatrixPosition(B[i + 1].matrixWorld).sub(lsfW2.setFromMatrixPosition(B[i].matrixWorld)).applyQuaternion(D).normalize(); lsfW2.copy(P[i]).sub(lsfO).normalize(); lsfQ.setFromUnitVectors(lsfV, lsfW2); B[i].parent.matrixWorld.decompose(lsfS, lsfQ2, lsfS); lsfQ2.premultiply(D); lsfQ3.copy(lsfQ2).invert().multiply(lsfQ).multiply(lsfQ2); if (!(Math.abs(lsfQ3.w) < 2)) return; B[i].quaternion.premultiply(lsfQ3); D.premultiply(lsfQ); lsfO.copy(P[i]); }
}
function lstLimb(up, low, tip, T, pole, toe) { // two bones and a place to reach; pole: where the knee or the elbow goes; gives back where the end has come to lie
  lsfA.setFromMatrixPosition(up.matrixWorld); lsfB.setFromMatrixPosition(low.matrixWorld); lsfC.setFromMatrixPosition(tip.matrixWorld); const a = lsfA.distanceTo(lsfB), b = lsfB.distanceTo(lsfC), D = lsfD.subVectors(T, lsfA), l = Math.min(Math.max(D.length(), Math.abs(a - b) + 0.01), a + b - 0.004); D.normalize(); const k = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - k * k)), p = pole.addScaledVector(D, -pole.dot(D)).normalize(); lsfK.copy(lsfA).addScaledVector(D, k).addScaledVector(p, h); lsfZ.copy(lsfA).addScaledVector(D, l);
  if (toe) lstChain([up, low, tip, toe[0]], [lsfK, lsfZ, lsfT.copy(lsfZ).add(toe[1])]); else lstChain([up, low, tip], [lsfK, lsfZ]); return lsfZ;
}
function lstProbe(x, y, z) { // the light of one place: a photograph of the street with its lamps as strong as they are, soft enough for skin and cloth
  const r = R.renderer, u = LST.u, was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, rt = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.12, 200, rt), show = u.uM0.value, on = u.uMirOn.value; r.shadowMap.autoUpdate = false; u.uM0.value = LST.strong; u.uMirOn.value = 0; u.uCam.value.set(x, y, z); cc.position.set(x, y, z).applyMatrix4(LST.g.matrixWorld); LST.sky2.position.set(x, y, z); LST.sky2.updateMatrix(); for (const c of LST.parts) c.visible = true; cc.updateMatrixWorld(true); cc.update(r, LST.S2); for (const c of LST.parts) c.visible = false; u.uM0.value = show; u.uMirOn.value = on;
  const pm = LST.pm || (LST.pm = new THREE.PMREMGenerator(r)), t = pm.fromCubemap(rt.texture); rt.dispose(); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; LST.cubes.push(t); return t.texture;
}
function lstPhone() { const g = new THREE.Group(), a = new THREE.Mesh(LST.phoneG || (LST.phoneG = new THREE.BoxGeometry(0.074, 0.152, 0.008)), LST.phoneM || (LST.phoneM = new THREE.MeshStandardMaterial({ color: '#121417', roughness: 0.3 }))), b = new THREE.Mesh(LST.phoneS || (LST.phoneS = new THREE.PlaneGeometry(0.067, 0.142).translate(0, 0, 0.0045)), LST.phoneL || (LST.phoneL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.80, 1.0), toneMapped: false }))); LST.phoneL.userData.glow = false; g.add(a, b); return g; }
function lstThing(kind) { // what they hold: a cup, an open book, a laptop
  const M = (LST.thingM ||= {}), m = (n, c, r = 0.7) => M[n] || (M[n] = new THREE.MeshStandardMaterial({ color: c, roughness: r })), g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); g.add(q); return q; };
  if (kind === 'cup') add(new THREE.CylinderGeometry(0.041, 0.034, 0.10, 18), m('cup', '#e9e2d4', 0.35)); else if (kind === 'book') { add(new THREE.BoxGeometry(0.15, 0.012, 0.21), m('cover', '#9a3f34'), -0.074, 0, 0, 0, 0.22); add(new THREE.BoxGeometry(0.15, 0.012, 0.21), m('cover', '#9a3f34'), 0.074, 0, 0, 0, -0.22); add(new THREE.BoxGeometry(0.142, 0.012, 0.2), m('page', '#e9e2d0', 0.9), -0.072, 0.011, 0, 0, 0.18); add(new THREE.BoxGeometry(0.142, 0.012, 0.2), m('page', '#e9e2d0', 0.9), 0.072, 0.011, 0, 0, -0.18); }
  else { add(new THREE.BoxGeometry(0.32, 0.014, 0.22), m('alu', '#a9adb2', 0.4)); const s = add(new THREE.BoxGeometry(0.32, 0.21, 0.007), m('alu', '#a9adb2', 0.4), 0, 0.10, 0.135, 0.28); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.19), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.86, 1.0), toneMapped: false })); l.material.userData.glow = false; l.position.z = -0.0045; l.rotation.y = Math.PI; s.add(l); } return g;
}
function lstBody(q, i, env) { // one of them, dressed
    const L = TODAY_LOOKS[q.who], m = makeHeroModel(Object.assign(defaultAvatar(), L, { outfit: q.dress[0], pants: q.dress[1], shoeColor: q.dress[2], mark: false })), s = folkMeshOf(m), u = m.userData, o = { q, m, s, u, i, w: 0, phase: i * 1.7, on: true, fix: i < 40 && (q.y !== undefined) }; if (!s || !u.bones) return null; const l = LODS.findIndex(e => e.m === s); if (l >= 0) { o.hi = LODS[l].hi; o.lo = LODS[l].lo; if (LODS[l].sh) LODS[l].sh.visible = false; LODS.splice(l, 1); }
    if (s.dye) s.dye({ shirt: q.dress[0], over: q.dress[0], pants: q.dress[1], street: { mark: false, kicks: q.dress[2], accent: null, second: L.suit === 'hoodie' ? null : q.dress[1] }, hatColor: q.dress[3] || shadeHex(q.dress[0], -0.3), trim: TODAY_BAGS[i % TODAY_BAGS.length] });
    m.traverse(e => { if (e.isMesh) { e.castShadow = false; e.receiveShadow = false; } }); s.material.envMapIntensity = 1.4; o.pale = new THREE.Color(L.skin || '#a06a48').getHSL({}).l; s.frustumCulled = false; o.k = (u.scale || 1) * u.base.size.height / 1.83 * L.tall; m.scale.setScalar(L.tall); const id = {}; u.base.ids.forEach((n2, k) => { id[n2] = u.bones[k]; }); o.b = id; { const K = s.skeleton, up = K.update; K.update = function () { if (!o.fresh) return; o.fresh = false; up.call(this); }; }
    o.h = q.h || 0; if (env) s.material.envMap = env; const G = LST.folkG; if (/phone/.test(q.does)) { o.phone = lstPhone(); G.add(o.phone); } if (/cup|book|lap/.test(q.does) && !q.brush) { o.thing = lstThing(/cup|book|lap/.exec(q.does)[0]); G.add(o.thing); } G.add(m); return o;
}
async function lstFolk(api) {
  let t = 0; while (!HUMANS.ready && !HUMANS.failed && t++ < 600) await lookBreath(8); if (!HUMANS.ready) return; const F = LST.folk = [], G = LST.folkG = new THREE.Group(), LIST = LST_FOLK.filter(q => !LST.night || q.night), n = LIST.length; LST.g.add(G); G.updateMatrixWorld(true); G.updateMatrixWorld = () => {}; /* nothing below here is reckoned anew unless somebody has moved */
  LST.strong = LST.H.mats.map(m => new THREE.Vector4(m[0], m[1], m[2], m[3])); LST.probes = { n: [], s: [] }; for (let x = -34; x < 98; x += 6) { LST.probes.n.push([x, lstProbe(x, lstGY(x) + 1.3, -9.0)]); LST.probes.s.push([x, lstProbe(x, lstGY(x) + 1.3, 6.85)]); }
  for (let i = 0; i < n; i++) {
    const q = LIST[i], o = lstBody(q, i, null); if (!o) continue; const { m, s } = o, L = TODAY_LOOKS[q.who];
    if (q.walk) { o.x = q.walk[0] + (q.walk[1] - q.walk[0]) * q.s; o.h = q.walk[1] > q.walk[0] ? Math.PI / 2 : -Math.PI / 2; } else { o.x = q.x; o.h = q.h; const y = q.y ?? lstFloor(q.x, q.z); if (q.lit) s.material.envMapIntensity *= q.lit; s.material.envMap = lstProbe(q.x + Math.sin(q.h) * 0.45, y + (q.seat !== undefined ? 1.05 : 1.3), q.z + Math.cos(q.h) * 0.45); }
    F.push(o); lstPose(o, 0.02, 0, null); await lookBreath(1);
  }
  const B = LST.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { float d = length(vU), k = 0.62 * (1.0 - smoothstep(0.10, 1.0, d)); gl_FragColor = vec4(vec3(1.0 - k), 1.0); }', transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), F.length); B.material.toneMapped = false; B.material.userData.glow = false; B.frustumCulled = false; B.renderOrder = 2; LST.g.add(B);
}
const lstFloor = (x, z) => lstGY(x) + (Math.abs(z) > 5.1 ? 0.06 : z < -3.1 ? 0.045 : z > 3.1 ? 0.025 : 0);
const lsfX = (o, l, y, f, v) => { const s = Math.sin(o.h), c = Math.cos(o.h), k = o.k; return v.set(o.x + (l * c + f * s) * k, o.y + y * k, o.z + (f * c - l * s) * k); }; // beside (to their left), above their feet, before them; metres of the street
const lsfW = (o, l, y, f) => LST.g.localToWorld(lsfX(o, l, y, f, lsfT));
const LSF_DOWN = new THREE.Vector3(0, -1, 0);
function lstPose(o, dt, t, eye) {
  const q = o.q, m = o.m, b = o.b, sit = q.seat !== undefined, tt = t + o.phase, k = o.k; o.z = o.zz ?? q.z; o.y = q.y ?? lstFloor(o.x, o.z); m.position.set(o.x, o.y, o.z); m.rotation.y = o.h; let end = null, look = null;
  if (sit) animateHuman(m, { speed: 0, clip: 'Driving_Loop' }, tt * 0.35); else animatePerson(m, 0, tt, { speed: o.v || q.v || 0, idle: q.does === 'talk' && Math.sin(t * 0.31) > -0.2 || q.does === 'listen' && Math.sin(t * 0.31) < -0.5 ? 'Idle_Talking_Loop' : 'Idle_Loop' });
  const ws = Math.sin(o.h - LST.a), wc = Math.cos(o.h - LST.a), side = i => (i ? 1 : -1);
  if (sit) { // the seat under them, the feet on the ground before them
    if (b.spine) b.spine.rotateX(q.does === 'ride' ? 0.46 : q.does === 'drive' ? -0.04 : q.does === 'sitphone' || q.does === 'sitbook' ? 0.26 : 0.16); if (!o.hip) { m.updateMatrixWorld(true); o.hip = LST.g.worldToLocal(b.hips.getWorldPosition(new THREE.Vector3())).sub(m.position); } m.position.set(o.x - o.hip.x, o.y + q.seat + 0.085 * k - o.hip.y, o.z - o.hip.z); m.updateMatrixWorld(true);
    const wide = q.does === 'sittalk' ? 0.16 : 0.10; for (const i of [0, 1]) { const S = i ? 'L' : 'R', pa = (o.ped || 0) + i * Math.PI, T = q.bb ? lsfW(o, side(i) * 0.12, 0, (q.bb[0] + 0.165 * Math.cos(pa) - 0.05) / k) : lsfW(o, side(i) * wide, 0.09, q.does === 'drive' ? 0.66 : 0.47 + (i ? 0.05 : -0.03)); T.y = LST.g.position.y + o.y + (q.bb ? q.bb[1] + 0.165 * Math.sin(pa) + 0.075 : 0.09 * k); lstLimb(b['upLeg' + S], b['leg' + S], b['foot' + S], T, lsfE.set(ws, 1.4, wc), [b['toe' + S], lsfX2.set(ws * 0.14 + wc * side(i) * 0.03, -0.055, wc * 0.14 - ws * side(i) * 0.03)]); } }
  else if (q.does !== 'swing' && q.does !== 'run' || o.hail > 0.3) m.updateMatrixWorld(true);
  const hy = sit ? q.seat / k - 0.45 : 0, arm = (i, l, y, f) => { const S = i ? 'L' : 'R'; return lstLimb(b['arm' + S], b['foreArm' + S], b['hand' + S], lsfW(o, l, y + hy, f), lsfE.set(wc * side(i) * 0.5 - ws * 0.35, -1, -ws * side(i) * 0.5 - wc * 0.35)); }, right = (...a) => { end = LST.g.worldToLocal(lsfEnd.copy(arm(0, ...a))); }, sn = Math.sin(o.h), cs = Math.cos(o.h), breath = Math.sin(tt * 1.5) * 0.004;
  if (o.phone) { const T = sit ? [-0.05, 0.86, 0.30] : [-0.07, 1.12, 0.29], tap = Math.max(0, Math.sin(tt * 5.1)) * 0.012 * (Math.sin(tt * 0.7) > -0.3 ? 1 : 0); right(T[0], T[1] + breath, T[2]); if (!o.v) arm(1, 0.055, T[1] + 0.02 + breath - tap, T[2]); const P = o.phone; P.position.set(end.x + sn * 0.045 + cs * 0.035, end.y + 0.095, end.z + cs * 0.045 - sn * 0.035); LST.g.worldToLocal(lsfB.setFromMatrixPosition(b.head.matrixWorld)); lsfB.y += 0.05; P.quaternion.setFromRotationMatrix(lsfM.lookAt(lsfB, P.position, P.up)); P.scale.setScalar(k); look = LST.g.localToWorld(lsfL.copy(P.position)); }
  else if (q.hand) { const wd = q.does === 'ride' ? 0.27 : 0.155; for (const i of [0, 1]) arm(i, side(i) * wd / k, q.hand[1] / k - hy + (q.does === 'ride' ? 0.03 : 0.02), q.hand[0] / k - 0.05); look = q.does === 'ride' ? lsfL.copy(lsfW(o, 0, 1.45, 6)) : null; }
  else if (q.does === 'sitcup' || q.does === 'sittalk') { const drink = q.does === 'sitcup' ? smoothK(Math.sin(t * 0.42 + o.i), 0.80, 0.94) : 0, wv = q.does === 'sittalk' && Math.sin(t * 0.5) > 0 ? Math.sin(t * 3.1) * 0.05 : 0; right(-0.07 + 0.03 * drink, 0.80 + 0.42 * drink + breath, 0.34 - 0.14 * drink); arm(1, 0.16 + wv, 0.80 + Math.abs(wv) * 1.4, 0.34); }
  else if (q.brush) { const w = Math.sin(tt * 1.3) * 0.02; right(-0.05 + w, 0.90 + Math.abs(w) * 0.3, 0.36); arm(1, 0.15, 0.84, 0.33); look = lsfL.copy(lsfW(o, 0, 0.80 + hy, 0.40)); }
  else if (q.does === 'sitbook') { arm(0, -0.11, 0.80 + breath, 0.28); arm(1, 0.11, 0.80 + breath, 0.28); look = lsfL.copy(lsfW(o, 0, 0.80 + hy, 0.32)); }
  else if (q.does === 'sitlap') { const tp = Math.sin(tt * 9) * 0.006; arm(0, -0.09, 0.71 + tp, 0.30); arm(1, 0.09, 0.71 - tp, 0.30); look = lsfL.copy(lsfW(o, 0, 0.82 + hy, 0.44)); }
  else if (q.does === 'work') { const w = Math.sin(tt * 1.1) * 0.10; arm(0, -0.16 + w, 1.13 + breath, 0.34); arm(1, 0.15 + w * 0.5, 1.13 + breath, 0.36); look = lsfL.copy(lsfW(o, w, 1.10, 0.5)); }
  if (o.thing) { const g = o.thing; if (end) g.position.set(end.x + sn * 0.06 + cs * 0.03, end.y + 0.045, end.z + cs * 0.06 - sn * 0.03); else lsfX(o, 0, (q.does === 'sitlap' ? 0.655 : 0.80) + hy, q.does === 'sitlap' ? 0.33 : 0.35, g.position); g.rotation.set(0, o.h, 0); if (q.does === 'sitbook') g.rotateX(-0.75); g.scale.setScalar(k); }
  const pal = q.to !== undefined && LST.folk[q.to]; if (!look && pal) { look = lsfL.setFromMatrixPosition(pal.b.head.matrixWorld); if (Math.sin(t * 0.23 + o.i * 2) > 0.86) look.y -= 0.5; }
  if (eye) { const d = Math.hypot(eye.x - o.x, eye.z - o.z), hail = d < 2.6 && !sit && q.does !== 'run'; o.hail = damp(o.hail || 0, hail ? 1 : 0, 3, dt); if (o.hail > 0.5) look = LST.g.localToWorld(lsfL.set(eye.x, eye.y, eye.z)); }
  if (look) lookTowards(m, look.x, look.y, look.z, 0.92, dt || -1);
  m.updateMatrixWorld(true); if (o.phone) o.phone.updateMatrixWorld(true); if (o.thing) o.thing.updateMatrixWorld(true); o.fresh = true; if (!o.all) { o.all = [o.s]; for (const h of [o.phone, o.thing]) if (h) h.traverse(e => { if (e.isMesh) o.all.push(e); }); o.was = new Float32Array(o.all.length * 3); } o.all.forEach((e, i) => { o.was[i * 3] = e.matrixWorld.elements[12]; o.was[i * 3 + 1] = e.matrixWorld.elements[13]; o.was[i * 3 + 2] = e.matrixWorld.elements[14]; }); o.from = o.from || [0, 0, 0]; o.from[0] = o.x; o.from[1] = o.y; o.from[2] = o.z;
  const S = o.s.material.shape; if (S) S.lamp.value = o.phone ? -1.0 - 0.17 * (1 - 0.75 * clamp((o.pale - 0.25) / 0.4, 0, 1)) : 0;
}
const lsfX2 = new THREE.Vector3(), lsfL = new THREE.Vector3(), lsfEnd = new THREE.Vector3(), lsfM = new THREE.Matrix4();
function lstCarry(o, dx, dy, dz) { // moved along since the last pose, not posed anew: only the place of its forms changes
  const c = Math.cos(LST.a), s = Math.sin(LST.a), X = c * dx - s * dz, Z = s * dx + c * dz; for (let i = 0; i < o.all.length; i++) { const e = o.all[i].matrixWorld.elements; e[12] = o.was[i * 3] + X; e[13] = o.was[i * 3 + 1] + dy; e[14] = o.was[i * 3 + 2] + Z; }
}
const lstView = { f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(new THREE.Vector3(), 1.5) };
const lstSeen = (x, y, z) => { lstView.s.center.set(x, y + 0.9, z).applyMatrix4(LST.g.matrixWorld); return lstView.f.intersectsSphere(lstView.s); };
const lstRate = d => (d < 5 ? 0 : d < 14 ? 1 / 50 : d < 30 ? 1 / 26 : 1 / 13); // how often somebody is posed anew: near by in every picture
function lstFolkStep(dt, t) {
  const F = LST.folk; if (!F || !LST.blob) return; const c = LST.u.uCam.value, near = LST.lite ? 5 : GFX.quality === 'high' ? 13 : 9;
  F.forEach((o, i) => {
    const q = o.q; if (q.walk) { const dir = Math.sign(q.walk[1] - q.walk[0]), z0 = o.zz ?? q.z; let to = q.z, v = q.v, best = 3.4; for (const e of [c, ...F]) { if (e === o || e.fix) continue; const ex = (e.x - o.x) * dir, ez = e === c ? c.z : e.zz ?? e.q.z; if (ex < -0.3 || ex > best || Math.abs(ez - z0) > 1.0) continue; best = ex; to = ez + (z0 + (e.i || 0) * 0.001 >= ez ? 0.95 : -0.95); if (Math.abs(to) > 10.3) to = ez - Math.sign(ez) * 0.95; if (e === c && ex > 0 && ex < 0.75 && Math.abs(ez - z0) < 0.5) v = 0; } /* round whoever stands in the way, and round the player */
      o.v = damp(o.v ?? q.v, v, 4, dt); o.zz = damp(z0, to, 1.6, dt); o.x += dir * o.v * dt; if ((o.x - q.walk[1]) * dir > 0) o.x = q.walk[0]; const P = LST.probes[q.z < 0 ? 'n' : 's'], k = clamp(Math.round((o.x + 34) / 6), 0, P.length - 1); if (o.probe === undefined || Math.abs(o.x - P[o.probe][0]) > 3.8) { o.probe = k; o.s.material.envMap = P[k][1]; } }
    const d = Math.hypot(c.x - o.x, c.z - (o.zz ?? q.z)), see = d < 75 && (!LST.lite || d < 45); o.m.visible = see; if (o.phone) o.phone.visible = see && d < 40; if (o.thing) o.thing.visible = see && d < 30; if (!see) return; o.due = (o.due ?? i * 0.007) + dt; if (!lstSeen(o.x, o.y, o.zz ?? q.z)) { o.m.visible = false; if (o.phone) o.phone.visible = false; if (o.thing) o.thing.visible = false; return; } const g = d < (o.s.geometry === o.hi ? near + 1.5 : near) ? o.hi : d > 24 && o.lo ? folkAfar(o.lo) : o.lo || o.hi; if (g && o.s.geometry !== g) o.s.geometry = g;
    if (o.due < lstRate(d)) { if (q.walk) lstCarry(o, o.x - o.from[0], lstFloor(o.x, o.zz) - o.from[1], o.zz - o.from[2]); return; } lstPose(o, Math.min(o.due, 0.1), t, c); o.due = 0;
  });
  const B = LST.blob, M = new THREE.Matrix4(); F.forEach((o, i) => { const sit = o.q.seat !== undefined, w = o.fix ? 0 : sit ? 0.9 : 0.72, sl = Math.atan(LST.SL); M.makeRotationZ(-sl); M.scale(lsfA.set(w, 1, w)); M.setPosition(o.x + Math.sin(o.h) * (sit ? 0.2 : 0.02), lstFloor(o.x, o.z || 0) + 0.004, (o.z || 0) + Math.cos(o.h) * (sit ? 0.2 : 0.02)); B.setMatrixAt(i, M); }); B.instanceMatrix.needsUpdate = true;
}
// ---------- What drives ----------
// Every one was lit alone in the empty street; the shader carries it along the avenue (uMv) and turns its wheels. They keep their distance, stop for whoever stands in front of them, and the trolleybus stops at its shelter.
const LST_DRIVE = { suv: { s: 78, v: 7.4 }, sedan: { s: 128, v: 8.0 }, hatch: { s: -62, v: 7.8 }, van: { s: 62, v: 7.6 }, bus: { s: -19, v: 7.6, stop: 21.6 }, bike1: { s: 44, v: 4.6 }, bike2: { s: 8, v: 5.4 } }; // s: where it is at the beginning; v: metres a second
const LST_CREW = [ // who sits in it; the trolleybus has passengers: on: place in the bus (along it, to its left, height of the feet)
  { in: 'suv', who: 19, dress: ['#5a6474', '#24272e', '#cfcabd'], does: 'drive' }, { in: 'sedan', who: 11, dress: ['#8a7a5a', '#24272e', '#cfcabd'], does: 'drive' }, { in: 'hatch', who: 17, dress: ['#4a6a5a', '#24272e', '#cfcabd'], does: 'drive' }, { in: 'van', who: 6, dress: ['#a8552f', '#24272e', '#cfcabd'], does: 'drive' }, { in: 'bus', who: 0, dress: ['#2a4a8f', '#24272e', '#22242a'], does: 'drive' },
  { in: 'bike1', who: 22, dress: ['#c8a23a', '#2b2e35', '#e4e0d6', '#e4e0d6'], does: 'ride' }, { in: 'bike2', who: 15, dress: ['#a83f36', '#26282d', '#d8d2c6', '#2c3542'], does: 'ride' },
  { in: 'bus', on: [4.2, -0.97, 0.37], who: 8, dress: ['#5f7a86', '#2b2e35', '#d8d2c6', '#8a3b34'], seat: 0.46, does: 'sitphone' }, { in: 'bus', on: [2.45, -0.35, 0.37], who: 13, dress: ['#8a4a5a', '#26282d', '#e4e0d6'], does: 'phone', face: -0.9 }, { in: 'bus', on: [-7.0, -0.97, 0.37], who: 3, dress: ['#6f7b5a', '#2b2e35', '#3a3b40', '#51607a'], seat: 0.46, does: 'sitbook' }, { in: 'bus', on: [-3.75, 0.1, 0.37], who: 20, dress: ['#b98a3a', '#2c3542', '#e4e0d6'], does: 'phone', face: 0.7 }
];
function lstMoverMats(name, I) { // the three materials of one thing that drives, with a place of its own
  const wh = [0, 1, 2].map(i => { const a = I.axles[Math.min(i, I.axles.length - 1)]; return new THREE.Vector3(a[0], a[2], -a[1]); }), own = { uMv: { value: new THREE.Vector4() }, uAx: { value: wh }, uAw: { value: new THREE.Vector3(I.r + 0.004, I.yw, I.hw) }, uBrk: { value: 1 } }, U = Object.assign({}, LST.u, own), D = { MOVE: '' };
  const q = { prop: lstMat(LST_VERT, LST_FRAG, D, { uniforms: U }), emit: lstMat(...LST_EMIT, D, { uniforms: U }), glass: lstMat(...LST_GLASS, D, Object.assign({ uniforms: U }, LST_GLASSY)) }; q.emit.userData.glow = true; q.prop.userData.glow = q.glass.userData.glow = false; LST.go[name] = { n: name, I, own, dir: I.dir, x0: I.bike ? (wh[0].x + wh[1].x) / 2 : name === 'bus' ? 26 : (wh[0].x + wh[1].x) / 2, z: wh[0].z, geo: [], par: [], x: LST_DRIVE[name].s, v: LST_DRIVE[name].v, run: 0, wait: 0, crew: [] }; return q;
}
function lstOnly(name) { for (const n in LST.go) for (const m of LST.go[n].par) m.visible = n === name; } // for a photograph: one of them, or none
function lstTraffic(dt, t) {
  const c = LST.u.uCam.value, L = Object.values(LST.go), A = -78, B = 132;
  for (const o of L) { const D = LST_DRIVE[o.n], d = o.dir; let v = D.v, gap = 1e3; const nose = o.I.nose, half = o.I.half;
    for (const e of L) if (e !== o && e.dir === d && !!e.I.bike === !!o.I.bike) { const g = (e.x - o.x) * d - nose - (e.I.tail || e.I.nose); if ((e.x - o.x) * d > 0 && g < gap) gap = g - 1.6; }
    if (!o.I.bike || Math.abs(c.z - o.z) < 0.9) { const g = (c.x - o.x) * d - nose; if (Math.abs(c.z - o.z) < half + 0.55 && g > -0.6 && g < gap) gap = g - 1.9; }
    if (D.stop !== undefined && !o.gone) { const g = (D.stop - o.x) * d; if (g > -0.3 && g < 40) { gap = Math.min(gap, g); if (g < 0.12 && o.v < 0.15) { o.wait += dt; if (o.wait > 13) { o.gone = true; o.wait = 0; } } } }
    v = Math.min(v, Math.sqrt(Math.max(0, 2 * 1.5 * Math.max(0, gap)))); if (o.v > v) o.v = Math.max(v, o.v - 5 * dt); else o.v = Math.min(v, o.v + 1.1 * dt); const br = o.v > v + 0.02 || o.v < 0.05 || gap < 12 && v < D.v; o.br = damp(o.br ?? 0, br ? 1 : 0, 9, dt); o.x += d * o.v * dt; o.run += o.v * dt; if ((o.x - (d > 0 ? B : A)) * d > 0) { o.x = d > 0 ? A : B; o.gone = false; }
    const dx = o.x - o.x0; o.own.uMv.value.set(dx, -LST.SL * dx, 0, -d * o.run / o.I.r); o.own.uBrk.value = 0.55 + 1.15 * o.br; for (const [g, x] of o.geo) g.boundingSphere.center.set(x.x + dx, x.y - LST.SL * dx, x.z); }
  const n = L.length, M = new THREE.Matrix4(), sl = Math.atan(LST.SL); if (!LST.dark) { const q = (f, blend, r) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; varying float vK; void main() { vU = uv * 2.0 - 1.0; vK = instanceMatrix[3].w; mat4 m = instanceMatrix; m[3].w = 1.0; gl_Position = projectionMatrix * modelViewMatrix * m * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; varying float vK; void main() { ' + f + ' }', transparent: true, depthWrite: false, blending: blend, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n); m.material.toneMapped = false; m.material.userData.glow = false; m.frustumCulled = false; m.renderOrder = r; LST.g.add(m); return m; };
    LST.dark = q('vec2 a = abs(vU); float k = (1.0 - smoothstep(0.55, 1.0, a.x)) * (1.0 - smoothstep(0.45, 1.0, a.y)) * 0.86; gl_FragColor = vec4(vec3(1.0 - k), 1.0);', THREE.MultiplyBlending, 2); LST.beam = q('float x = vU.x * 0.5 + 0.5, w = 0.30 + 0.62 * x, k = smoothstep(0.0, 0.16, x) * pow(1.0 - x, 1.4) * exp(-pow(vU.y / w, 2.0) * 2.6); gl_FragColor = vec4(vec3(1.0, 0.94, 0.86) * k * 0.115, 1.0);', THREE.AdditiveBlending, 3); }
  L.forEach((o, i) => { const l = o.I.nose + (o.I.tail || o.I.nose), y = lstGY(o.x) + (o.I.bike ? 0.05 : 0.004); M.makeRotationZ(-sl); M.scale(lsfA.set(l * 1.12, 1, o.I.bike ? 0.34 : o.I.half * 2 + 0.55)); M.setPosition(o.x, y, o.z); LST.dark.setMatrixAt(i, M); const W = o.I.bike ? 3 : 7, X = o.x + o.dir * (o.I.nose + W * 0.5 - 0.2); M.makeRotationZ(-sl); M.scale(lsfA.set(W * o.dir, 1, o.I.bike ? 1.3 : 4.6)); M.setPosition(X, lstGY(X) + (o.I.bike ? 0.055 : 0.008), o.z); LST.beam.setMatrixAt(i, M); }); LST.dark.instanceMatrix.needsUpdate = LST.beam.instanceMatrix.needsUpdate = true;
  const near = LST.lite ? 4 : 8; for (const o of L) for (const w of o.crew) { const dx = o.x - o.x0, d = Math.hypot(c.x - w.x - dx, c.z - w.z), see = d < (LST.lite ? 26 : w.q.does === 'ride' ? 70 : 42); w.m.visible = see; if (w.phone) w.phone.visible = see && d < 25; if (w.thing) w.thing.visible = see && d < 20; if (!see) continue; const g = d < near ? w.hi : w.lo ? d > 22 ? folkAfar(w.lo) : w.lo : w.hi; if (g && w.s.geometry !== g) w.s.geometry = g;
    w.due = (w.due || 0) + dt; if (!lstSeen(w.x + dx, w.y0 - LST.SL * dx, w.z)) { w.m.visible = false; if (w.phone) w.phone.visible = false; if (w.thing) w.thing.visible = false; continue; } if (w.q.does === 'ride' && d < 40 && w.due >= lstRate(d)) { const x = w.x; w.x = w.q.x + dx; w.q.y = w.y0 - LST.SL * dx; w.ped = -o.run * 1.25; lstPose(w, Math.min(w.due, 0.1), t, null); w.x = x; w.due = 0; } else lstCarry(w, w.q.x + dx - w.from[0], w.y0 - LST.SL * dx - w.from[1], 0); }
}
async function lstCrew() {
  for (let i = 0; i < LST_CREW.length; i++) {
    const c = LST_CREW[i], o = LST.go[c.in]; if (!o) continue; const I = o.I, h = o.dir > 0 ? Math.PI / 2 : -Math.PI / 2, q = Object.assign({}, c, { h: h + (c.face || 0) }); let at;
    if (c.on) { const X = 26 + c.on[0]; at = [X, lstGY(X) + c.on[2], 1.66 - c.on[1]]; q.x = X; q.z = at[2]; q.y = at[1]; } else { const s = I.seat, w = I.wheel; q.x = s[0]; q.z = -s[1]; q.y = lstGY(s[0]) + (c.does === 'ride' ? 0.046 : c.in === 'bus' ? 0.37 : 0.20); q.seat = s[2] - q.y - 0.05; q.hand = [Math.abs(w[0] - s[0]), w[2] - q.y]; if (I.bb) q.bb = [Math.abs(I.bb[0] - s[0]), I.bb[2] - q.y]; }
    lstOnly(c.in); const w = lstBody(q, 40 + i, lstProbe(q.x + Math.cos(q.h - Math.PI / 2) * 0.35, q.y + (q.seat ?? 0.55) + 0.75, q.z)); if (!w) continue; w.x = q.x; w.y0 = q.y; w.ped = 0; lstPose(w, 0.02, i * 1.3, null); o.crew.push(w); await lookBreath(1);
  }
  lstOnly(null); for (const n in LST.go) for (const m of LST.go[n].par) m.visible = true;
}
// ---------- The boards at the stop ----------
function lstBoards() {
  const mk = (w, h, W, H, P) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }); m.color.setScalar(0.92); m.userData.glow = false; for (const [x, y, z, a] of P) for (const G of [LST.g, LST.S2g]) { const q = new THREE.Mesh(LST.plane || (LST.plane = new THREE.PlaneGeometry(1, 1)), m); q.position.set(x, y, z); q.rotation.y = a; q.scale.set(W, H, 1); G.add(q); } return { c, x: c.getContext('2d'), t }; };
  const y = lstGY(28.6) + 0.06; LST.boards = { a: mk(512, 984, 0.84, 1.614, [[26.1 - 0.064, y + 1.225, 4.7, -Math.PI / 2], [26.1 + 0.064, y + 1.225, 4.7, Math.PI / 2]]), b: mk(1024, 208, 1.84, 0.374, [[29.95, y + 2.31, 4.05 - 0.064, Math.PI], [29.95, y + 2.31, 4.05 + 0.064, 0]]), old: '' };
}
function lstSprig(g, x, y, r, c) { g.fillStyle = c; for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(r * 0.2, 0); g.quadraticCurveTo(r * 0.6, -r * 0.24, r, 0); g.quadraticCurveTo(r * 0.6, r * 0.24, r * 0.2, 0); g.fill(); g.restore(); } }
function lstBoardsStep() { // when the next one comes is reckoned from where it is
  const B = LST.boards, N = LST.night, o = LST.go.bus || { x: 0, gone: true }; if (!B) return; const d = LST_DRIVE.bus.stop - o.x, s = o.gone || d < -0.5 ? (132 - o.x + LST_DRIVE.bus.stop + 78) / 7.6 : d / 7.0, min = !o.gone && d < 14 ? 0 : Math.max(1, Math.ceil(s / 60 + 0.2)), k = String(min); if (k === B.old) return; B.old = k; const F = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif', now = N ? '--' : min ? min + ' min' : 'à quai', hour = N ? '04:12' : '18:45';
  { const g = B.a.x, W = 512, H = 984; g.fillStyle = '#10224f'; g.fillRect(0, 0, W, H); g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, W, 300); g.fillStyle = '#10224f'; g.textAlign = 'left'; g.font = '700 150px ' + F; g.fillText(hour, 32, 150); g.font = '600 58px ' + F; g.fillText('mardi 3 mars 2026', 32, 226); g.font = '500 38px ' + F; g.fillStyle = '#4a5a80'; g.fillText(N ? '6 °C, après la pluie' : '9 °C, éclaircies', 32, 274); lstSprig(g, 432, 98, 58, '#1f46a8'); g.fillStyle = '#c9963c'; g.beginPath(); g.arc(432, 98, 9, 0, 7); g.fill(); g.fillRect(0, 300, W, 6);
    g.fillStyle = '#ffffff'; g.font = '600 44px ' + F; g.fillText('Gare', 32, 366); g.font = '500 32px ' + F; g.fillStyle = '#a9b8e0'; g.fillText('prochains passages', 122, 366); [['4', 'Centre-ville', now, '#e2a63c'], ['4', 'Centre-ville', N ? '--' : min + 9 + ' min', '#e2a63c'], ['2', 'Université', N ? '--' : '6 min', '#6fc3b2'], ['10', 'Bords de l’eau', N ? '--' : '11 min', '#e07a5a'], ['1', 'Hôpital', N ? '--' : '14 min', '#b79be0']].forEach(([n, t, w, c], i) => { const y = 396 + i * 92; g.fillStyle = i % 2 ? '#152a60' : '#1a3270'; g.fillRect(20, y, W - 40, 82); g.fillStyle = c; g.beginPath(); g.arc(66, y + 41, 32, 0, 7); g.fill(); g.fillStyle = '#10182c'; g.textAlign = 'center'; g.font = '700 46px ' + F; g.fillText(n, 66, y + 57); g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = '600 42px ' + F; g.fillText(t, 114, y + 56); g.textAlign = 'right'; g.fillStyle = i ? '#ffffff' : '#ffd37a'; g.font = '700 46px ' + F; g.fillText(w, W - 34, y + 57); g.textAlign = 'left'; });
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 872, W, 112); for (let i = 0; i < 9; i++) lstSprig(g, 32 + i * 56, 928, 26, i % 2 ? '#1f46a8' : '#6f8fd0'); g.fillStyle = '#c9963c'; g.fillRect(0, 872, W, 5); B.a.t.needsUpdate = true; }
  { const g = B.b.x; g.fillStyle = '#05070c'; g.fillRect(0, 0, 1024, 208); g.font = '700 92px ' + F; g.fillStyle = '#ffcf70'; g.textAlign = 'left'; g.fillText('4  Centre-ville', 28, 92); g.textAlign = 'right'; g.fillText(now, 996, 92); g.fillStyle = '#ffffff'; g.font = '600 72px ' + F; g.textAlign = 'left'; g.fillText(hour + '   mardi 3 mars 2026', 28, 180); B.b.t.needsUpdate = true; }
}
// ---------- Where one may walk ----------
const LST_SOLID = [ // x, z of the middle, half length, half width
  [9.6, 4.05, 2.1, 1.0], [14.4, 4.05, 2.35, 1.05], [5.15, 4.1, 1.85, 1.05], [19.2, 4.1, 2.1, 1.05], [39.5, 4.1, 2.2, 1.05], [44.4, 4.05, 1.4, 0.85], [49.2, 4.05, 2.5, 1.05], [53.8, 4.1, 1.9, 1.05], [63, 4.1, 2.1, 1.05], [28.6, 5.3, 2.8, 0.35], [26.1, 4.7, 0.1, 0.5], [12, 5.35, 0.3, 0.25], [13, 5.35, 0.3, 0.25], [26.0, -7.8, 1.95, 0.75], [13.4, -7.75, 0.05, 0.05], [21.75, -10.15, 0.25, 0.25], [22.5, -10.35, 0.25, 0.25], [26.4, 10.1, 0.25, 0.25], [27.1, 10.3, 0.25, 0.25], [9.9, -7.5, 0.8, 0.5], [33.4, 8.25, 3.6, 0.6], [6, 5.5, 0.2, 0.2], [30, 5.5, 0.2, 0.2], [18, -7.1, 0.2, 0.2], [42, -7.1, 0.2, 0.2], [58.2, 4.2, 2.2, 0.5]];
function lstGround(X, Z) { const [x, z] = lstLocal(X, Z); return lstGY(x) + (Math.abs(z) > 5.1 ? 0.06 : z < -3.1 ? 0.045 : z > 3.1 ? 0.025 : 0); }
function lstFree(X, Z) { const [x, z] = lstLocal(X, Z); if (x < -7 || x > 71 || Math.abs(z) > 10.55) return false; for (const o of LST.folk || []) if (!o.fix && Math.hypot(x - o.x, z - (o.z || 0)) < 0.42) return false; for (const n in LST.go) { const o = LST.go[n]; if (Math.abs(z - o.z) < o.I.half + 0.2 && Math.abs(x - o.x) < (((x - o.x) * o.dir > 0 ? o.I.nose : o.I.tail) || 2) + 0.2) return false; } for (const s of LST_SOLID) if (Math.abs(x - s[0]) < s[2] + 0.22 && Math.abs(z - s[1]) < s[3] + 0.22) return false; if (Math.abs(z + 3.52) < 0.3 && Math.abs(x / 3 - Math.round(x / 3)) < 0.1 && !(x > -2 && x < 5) && !(x > 63 && x < 71)) return false; return true; }
lookRoom({ id: 'street', name: 'The avenue', town: true, wait: 'One street', build: lstBuild,
  views: [{ name: 'Down the avenue', ...lstEye(3.2, -8.3, 30, 4.5, 0.02) }, { name: 'The library', ...lstEye(14, -4.6, 19, 11, 0.06) }, { name: 'Up to the station', ...lstEye(31, 1, 4, -3.5, 0.03) }, { name: 'The porcelain shop', ...lstEye(12.4, -7.0, 11.6, -13, 0.03) }, { name: 'The bakery', ...lstEye(33, 6.6, 32.6, 14, 0.02) }, { name: 'At the charging posts', ...lstEye(5.6, 1.6, 11.5, 4.4, -0.08) }, { name: 'The café', ...lstEye(-2, 6.6, -3.2, 14, 0.02) }],
  light(api) { if (LST.night) { api.sky([0.012, 0.020, 0.048], [0.060, 0.056, 0.066], [0.030, 0.026, 0.024], []); api.sun('#ffd2a0', 0.0, 0.3, 1, 0.2, { at: [604, 0, 408], far: 60 }); api.fog(null); api.look({ exp: 1.95, sat: 1.06, con: 1.0, edge: 0.18 }); return; } api.sky([0.04, 0.085, 0.21], [0.30, 0.30, 0.40], [0.10, 0.08, 0.065], [{ dir: [Math.cos(LST.a), 0.05, Math.sin(LST.a)], size: 0.06, color: '#ffb27c', power: 1.4 }]); api.sun('#ffd2a0', 0.0, 0.3, 1, 0.2, { at: [604, 0, 408], far: 60 }); api.fog(null); api.look({ exp: 1.45, sat: 1.04, con: 1.0, edge: 0.18 }); } });
