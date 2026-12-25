// The stone of the Black Citadel: dressed blocks in level courses, soot that has run down from every ledge, moss from above, and wet where the soot is.
//   blackStone(kind)    the material: 'far' for walls from wallWork (they carry their own measures), 'near' for any shape, 'tower' for the winding stair
//   wallWork()          builds walls with windows cut into them, piers, ledges and spires; every point knows where on its wall it lies
//   viewBlackStone()    once a picture: how much of it the engraving still draws
// By night, as long as the world is an engraving, its white lines are made from the light on the stone: there it stays as pale as the engraver needs it. Where the ink is gone it is black.

const BLACK_INK = { value: new THREE.Vector3(0, 1e4, 1) }, BLACK_LAMP = { value: new THREE.Vector3() }, BLACK_MATS = {};
function viewBlackStone() { BLACK_INK.value.set(lookFx.ink, lookFx.inkTop, 1 - nightAmount()); BLACK_LAMP.value.set(G.player.x / PX, G.player.y / PX, MN.film ? -1 : LN.r); } /* in the film of the morning the tower is the first bright thing in the ink, and turns black when the ink has sunk past it */

const BLACK_GLSL = `
  uniform sampler2D scA, scAn; uniform vec3 bsInk, bsLamp; varying vec3 vBsAt; varying vec3 vRest, vRestN;
  float bsH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.13 + p.x); }
  float bsN(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(bsH(i), bsH(i + vec2(1.0, 0.0)), f.x), mix(bsH(i + vec2(0.0, 1.0)), bsH(i + 1.0), f.x), f.y); }
  // One wall of courses. q: metres along it and down it; wide: how broad this face is (0: not known). Gives back the tone of the stone, how much joint, and the slope of its face.
  vec4 bsCourse(vec2 q, float wide, float px) {
    q += (vec2(bsN(q * 3.7), bsN(q * 3.7 + 9.0)) - 0.5) * 0.045; float pair = floor(q.y / 0.74), y = q.y - pair * 0.74, cut = 0.74 * (0.36 + 0.28 * bsH(vec2(pair, 1.7))), low = step(cut, y), row = pair * 2.0 + low, H = mix(cut, 0.74 - cut, low), edge = wide > 0.0 ? min(q.x, wide - q.x) : 1e3, quoin = mod(pair, 2.0) < 0.5 ? 0.98 : 0.56, dx, id, yy;
    if (edge < quoin) { dx = quoin - edge; yy = min(y, 0.74 - y); id = 0.55 + 0.75 * bsH(vec2(pair, q.x < wide * 0.5 ? 3.0 : 5.0)); return vec4(id, 1.0 - smoothstep(0.006, 0.018 + px, min(dx, yy)), 0.0, (y < 0.37 ? 1.0 : -1.0) * (1.0 - smoothstep(0.0, 0.05, yy))); }
    y -= low * cut; float L = 0.40 + 0.36 * bsH(vec2(row, 3.1)), x = q.x / L + 9.0 * bsH(vec2(row, 7.7)), c = floor(x), a = c + (bsH(vec2(c, row)) - 0.5) * 0.60, b = c + 1.0 + (bsH(vec2(c + 1.0, row)) - 0.5) * 0.60;
    if (x < a) { b = a; c -= 1.0; a = c + (bsH(vec2(c, row)) - 0.5) * 0.60; } else if (x > b) { a = b; c += 1.0; b = c + 1.0 + (bsH(vec2(c + 1.0, row)) - 0.5) * 0.60; }
    dx = min(x - a, b - x) * L; yy = min(y, H - y); float h = bsH(vec2(c, row) + 0.37); id = h < 0.04 ? 1.60 : h > 0.93 ? 0.40 : 0.62 + 0.68 * h;
    return vec4(id, 1.0 - smoothstep(0.004, 0.016 + px, min(dx, yy)), (x - a < b - x ? 1.0 : -1.0) * (1.0 - smoothstep(0.0, 0.05, dx)) + (bsH(vec2(row, c)) - 0.5) * 0.34, (y < H * 0.5 ? 1.0 : -1.0) * (1.0 - smoothstep(0.0, 0.05, yy)) + (bsH(vec2(c + 0.5, row)) - 0.5) * 0.34);
  }
  // The wedge stones of an arch: s metres along it, w one stone.
  vec4 bsWedge(float s, float w, float px) { float i = floor(s / w), y = s - i * w, d = min(y, w - y); return vec4(0.75 + 0.55 * bsH(vec2(i, 4.4)), 1.0 - smoothstep(0.006, 0.022 + px, d), 0.0, (y < w * 0.5 ? 1.0 : -1.0) * (1.0 - smoothstep(0.0, 0.07, d))); }`;
// far: WALL.x, .y metres along and down, .z breadth, .w: 0 courses, 1 to 2 the dressed stone round a window (the deeper, the nearer to 2), 3 slate.
const blackPaint = (kind, lite) => `#include <normal_fragment_maps>
  { vec3 p = vRest, fN = normalize(cross(dFdx(p), dFdy(p))); float lies = step(0.72, abs(fN.y)), top = lies * step(0.0, vRestN.y); vec2 q; float wide = 0.0, sort = 0.0, below;
    ${kind === 'far' ? 'q = vWall.xy; wide = lies > 0.5 ? 0.0 : vWall.z; sort = vWall.w; below = vWall.y;'
    : kind === 'tower' ? 'vec2 o = p.xz - bsMid; float r = length(o); q = lies > 0.5 ? p.xz : vec2(atan(o.y, o.x) * r, -p.y); below = 2.0 + 6.0 * bsN(vec2(q.x * 0.21, 3.0));'
    : kind === 'gate' ? `vec2 t = normalize(vec2(-fN.z, fN.x) + 1e-5); q = lies > 0.5 ? p.xz : vec2(dot(p.xz, t), -p.y); below = max(0.0, 6.4 - p.y); float az = abs(p.z); bool front = abs(fN.x) > abs(fN.z); int part = 0;
      if (az < 2.349 && p.y > 2.6) part = 2; else if (lies < 0.5 && az < 4.66 && p.y < 6.41) { part = 1; q.x = front ? az - 2.35 : p.x + 1.35; wide = front ? 2.3 : 2.7; }
      float arc = atan((p.y - 3.35) / 1.6, p.z / 2.35) * 2.0 + 0.3142; if (part == 2) { q = vec2(front ? length(vec2(p.z / 2.35, (p.y - 3.35) / 1.6)) * 2.0 : p.x, arc); below = 1.5; }`
    : 'vec2 t = normalize(vec2(-fN.z, fN.x) + 1e-5); q = lies > 0.5 ? p.xz : vec2(dot(p.xz, t), -p.y); below = 2.0 + 6.0 * bsN(vec2(q.x * 0.21, 3.0));'}
    vec2 fw = fwidth(q); float px = max(fw.x, fw.y), near = 1.0 - smoothstep(0.10, 0.24, px); vec3 pic = texture2D(scA, q * 0.41).rgb * 2.0; float grain = pow(max(dot(pic, vec3(0.3333)), 0.0), 1.4); vec2 slope = vec2(0.0);
    float tone = 1.0, joint = 0.0; vec3 stone_;
    if (sort < 0.5) { vec4 s = ${kind === 'far' ? 'bsCourse(q, wide, px)' : kind === 'gate' ? 'part == 2 ? bsWedge(q.y, 0.6283, px) : bsCourse(q * 1.35, wide * 1.35, px * 1.35)' : 'bsCourse(q * 1.35, wide, px * 1.35)'}; tone = mix(1.0, s.x, 0.35 + 0.65 * near); joint = s.y * near; slope = s.zw * near; }
    else if (sort < 2.5) { float y = q.y / 0.9; joint = (1.0 - smoothstep(0.012, 0.03 + px, min(fract(y), 1.0 - fract(y)) * 0.9)) * near; tone = (1.55 + 0.25 * bsH(vec2(floor(y), 2.0))) * (1.0 - 0.80 * clamp(sort - 1.0, 0.0, 1.0)); }
    else { float row = floor(q.y / 0.42), y = fract(q.y / 0.42), x = q.x / 0.5 + 0.5 * mod(row, 2.0); joint = max(1.0 - smoothstep(0.0, 0.16, 1.0 - y), 1.0 - smoothstep(0.02, 0.06, min(fract(x), 1.0 - fract(x)))) * near; tone = 0.55 + 0.35 * bsH(vec2(floor(x), row)); }
    // Rain has carried the soot down from the ledges in long tongues, and left it in the lee of them.
    float tongue = bsN(vec2(q.x * 0.75, q.y * 0.040)) * 0.62 + bsN(vec2(q.x * 2.9, q.y * 0.11 + 5.0)) * 0.38, field = bsN(q * vec2(0.085, 0.055) + 11.0), soot = smoothstep(0.40, 0.72, tongue + 0.30 * exp(-below * 0.22) + 0.22 * (field - 0.5)) * (1.0 - lies);
    float tuft = bsN(q * vec2(2.3, 1.5)) * 0.52 + bsN(q * 7.3 + 4.0) * 0.30 + bsN(q * 23.0) * 0.18 * near + 0.09 * (1.0 - near), moss = top > 0.5 ? 0.8 * smoothstep(0.50, 0.70, tuft + 0.12 * joint + 0.02) : smoothstep(0.60, 0.74, tuft + 0.20 * exp(-below * 0.55) + 0.16 * joint + 0.16 * (soot - 0.5) - 0.05 - 0.06 * smoothstep(3.0, 14.0, below)) * (1.0 - lies); if (sort > 0.5 && sort < 2.5) moss *= 0.35;
    float wear = 0.0; ${kind === 'far' ? 'if (wide > 0.0 && sort < 0.5) { float e = min(q.x, wide - q.x), n = 0.05 + 0.32 * pow(bsN(vec2(q.y * 0.9, q.x < wide * 0.5 ? 1.0 : 7.0)), 3.0); wear = 1.0 - smoothstep(n * 0.5, n + px, e); slope.x += (q.x < wide * 0.5 ? 1.0 : -1.0) * wear * 0.9; tone *= 1.0 + 0.35 * wear; joint *= 1.0 - wear; }' : ''}
    float wet = clamp(soot * 0.85 + 0.25 * (1.0 - field), 0.0, 1.0) * (1.0 - 0.7 * moss);
    vec3 day_ = ${kind === 'far' ? '0.70' : '1.12'} * mix(vec3(0.060, 0.067, 0.074), vec3(0.072, 0.0755, 0.0745), field) * (sort > 2.5 ? vec3(0.55, 0.57, 0.68) : vec3(1.0)) * tone * mix(1.0, grain, 0.85); day_ *= 1.0 - ${kind === 'far' ? '0.72' : '0.55'} * soot; day_ *= 1.0 - 0.72 * joint; day_ = mix(day_, vec3(0.023, 0.033, 0.017) * (0.45 + 0.85 * grain), moss * 0.82);
    vec3 cut_ = ${kind === 'far' ? '1.0' : '1.15'} * vec3(0.225, 0.212, 0.190) * mix(1.0, tone, 0.8) * mix(1.0, grain, 0.7) * (1.0 - 0.45 * soot) * (1.0 - 0.75 * joint) * (sort > 2.5 ? 0.55 : 1.0);
    float drawn = bsInk.x * (1.0 - smoothstep(bsInk.y - 1.5, bsInk.y + 1.5, vBsAt.y)); float mine = 1.0 - smoothstep(bsLamp.z * 0.72 - 0.25, bsLamp.z * 1.12 + 0.25, length(vBsAt.xz - bsLamp.xy)); diffuseColor.rgb = diffuse * mix(day_, mix(cut_, day_ * 1.45 + 0.004, mine), drawn); /* in the light of your own lantern one sees what the stone is really like */ totalEmissiveRadiance += day_ * vec3(0.66, 0.68, 0.70) * ${kind === 'far' ? '0.20' : '0.70'} * bsInk.z * (1.0 - drawn); /* the sky, on the side without sun */ roughnessFactor = clamp(mix(0.93, 0.36, wet) + 0.12 * (1.0 - grain), 0.3, 1.0);
    ${lite ? '' : `slope += (texture2D(scAn, q * 0.41).xy * 2.0 - 1.0) * vec2(-0.75, -0.75) * (1.0 - 0.5 * lies); slope *= 1.0 - 0.45 * moss;
    vec3 vx = dFdx(-vViewPosition), vy = dFdy(-vViewPosition), r1 = cross(vy, normal), r2 = cross(normal, vx); float det = dot(vx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dot(slope, dFdx(q)) * r1 + dot(slope, dFdy(q)) * r2));`} }`;
function blackStone(kind = 'near', extra = {}) {
  const id = kind + JSON.stringify(extra); if (BLACK_MATS[id]) return BLACK_MATS[id]; const m = new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', roughness: 0.9 }, extra)), s = scan('plaster'), far = kind === 'far';
  m.onBeforeCompile = (sh, r) => { const lite = !!(r && r.shadowMap.type === THREE.BasicShadowMap);
    Object.assign(sh.uniforms, { scA: s.d, scAn: s.n, bsInk: BLACK_INK, bsLamp: BLACK_LAMP, bsMid: { value: new THREE.Vector2(CITADEL.tower[0] - CIT[0], CITADEL.tower[1] - CIT[2]) } });
    sh.vertexShader = `varying vec3 vRest, vRestN; varying vec3 vBsAt; ${far ? 'attribute vec4 wall; varying vec4 vWall;' : ''}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vRest = position; vRestN = normal; ${far ? 'vWall = wall;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n vec3 bsE = mvPosition.xyz - viewMatrix[3].xyz; vBsAt = bsE * mat3(viewMatrix); /* the place in the world, after js/world.js has lifted it onto its hill or tower */`);
    sh.fragmentShader = `${far ? 'varying vec4 vWall;' : ''} uniform vec2 bsMid;\n` + BLACK_GLSL + '\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', blackPaint(kind, lite)); };
  m.customProgramCacheKey = () => 'black-' + kind; return (BLACK_MATS[id] = m);
}

// ---------- Walls with depth ----------

// quad(a, b, c, d, wall): four corners in any turning sense, the direction they look to, and for each its place on the wall. All of a castle becomes two shapes: the stone, and the dark behind the windows.
function wallWork() {
  const P = [], N = [], W = [], dark = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const tri = (L, a, b, c, out, wa, wb, wc) => { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); C.crossVectors(A, B); const l = C.length(); if (l < 1e-6) return; if (C.x * out[0] + C.y * out[1] + C.z * out[2] < 0) { [b, c] = [c, b]; [wb, wc] = [wc, wb]; C.negate(); } C.multiplyScalar(1 / l);
    if (L) { L.push(...a, ...b, ...c); return; } P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(C.x, C.y, C.z); W.push(...wa, ...wb, ...wc); };
  const quad = (a, b, c, d, out, wa, wb, wc, wd) => { tri(null, a, b, c, out, wa, wb, wc); tri(null, a, c, d, out, wa, wc, wd); };
  return { P, tri, quad, dark,
    stone() { const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('wall', new THREE.Float32BufferAttribute(W, 4)); return g; },
    holes() { const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(dark, 3)); return g; } };
}
// A box that stands at (x, y0, z), turned by turn: at(u, y, v) gives a point of it, u to its right, v to its front.
const wallFrame = (x, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn); return { at: (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c], dir: (u, v, y = 0) => [u * c + v * s, y, -u * s + v * c] }; };
const WALL_SIDES = [[1, 0, 0, 1], [0, 1, 1, 0], [-1, 0, 0, -1], [0, -1, -1, 0]]; // along x, along z; out x, out z

function wallBox(K, F, w, d, y0, y1, u = 0, v = 0, sort = 0, under = false) {
  for (const [ax, az, ox, oz] of WALL_SIDES) { const l = (ax ? w : d) / 2, o = (ox ? w : d) / 2, p = (s, y) => F.at(u + ax * s + ox * o, y, v + az * s + oz * o), h = y1 - y0; K.quad(p(-l, y1), p(l, y1), p(l, y0), p(-l, y0), F.dir(ox, oz), [0, 0, 2 * l, sort], [2 * l, 0, 2 * l, sort], [2 * l, h, 2 * l, sort], [0, h, 2 * l, sort]); }
  for (const [y, s] of under ? [[y1, 1], [y0, -1]] : [[y1, 1]]) { const p = (a, b) => F.at(u + a * w / 2, y, v + b * d / 2), k = (a, b) => [a * w / 2 + u, b * d / 2 + v, 0, sort]; K.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [0, s, 0], k(-1, -1), k(1, -1), k(1, 1), k(-1, 1)); }
}
// A wall with two columns of pointed windows, set a metre deep behind splayed sides, with a post in the middle.
const LANCET = [[1, 0], [0.86, 0.45], [0.50, 0.80], [0, 1]];
function wallWindows(K, F, w, y0, y1, side, rows, ww, deep) {
  const [ax, az, ox, oz] = WALL_SIDES[side], h = y1 - y0, p = (s, y, k = 0) => F.at(ax * (s - w / 2) + ox * (w / 2 - k), y, az * (s - w / 2) + oz * (w / 2 - k)), out = F.dir(ox, oz), q = (s, y) => [s, y1 - y, w, 0], rect = (s0, s1, a, b) => { if (b - a > 0.01 && s1 - s0 > 0.01) K.quad(p(s0, b), p(s1, b), p(s1, a), p(s0, a), out, q(s0, b), q(s1, b), q(s1, a), q(s0, a)); };
  const O = ww / 2 + 0.42, I = ww / 2, C = [0.3 * w, 0.7 * w], lh = h / rows * 0.62; rect(0, C[0] - O, y0, y1); rect(C[0] + O, C[1] - O, y0, y1); rect(C[1] + O, w, y0, y1);
  for (const c of C) { let last = y0; for (let i = 0; i < rows; i++) {
    const mid = y0 + h * (i + 0.5) / rows, sill = mid - lh / 2, tip = mid + lh / 2, spring = tip - ww * 1.25, bow = tip - spring; rect(c - O, c + O, last, sill - 0.3); last = tip + 0.4;
    const po = [], pi = []; for (const s of [-1, 1]) { const L = LANCET.map(([a, b]) => [[c + s * O * a, spring + (bow + 0.4) * b], [c + s * I * a, spring + bow * b]]); for (let k = 0; k < 3; k++) { const a = L[k][0], b = L[k + 1][0], e = [c + s * O, last]; K.tri(null, p(...e), p(...a), p(...b), out, q(...e), q(...a), q(...b)); } po.push([[c + s * O, sill - 0.3], ...L.map(o => o[0])]); pi.push([[c + s * I, sill], ...L.map(o => o[1])]); }
    for (const j of [0, 1]) for (let k = 0; k < 4; k++) { const a = po[j][k], b = po[j][k + 1], e = pi[j][k + 1], f = pi[j][k], into = F.dir(ax * (j ? -1 : 1) + ox * 0.6, az * (j ? -1 : 1) + oz * 0.6, k > 1 ? -0.8 : 0); K.quad(p(...a), p(...b), p(...e, deep), p(...f, deep), into, [0, y1 - a[1], 0, 1], [0, y1 - b[1], 0, 1], [deep, y1 - e[1], 0, 2], [deep, y1 - f[1], 0, 2]); }
    K.quad(p(c - O, sill - 0.3), p(c + O, sill - 0.3), p(c + I, sill, deep), p(c - I, sill, deep), F.dir(ox * 0.4, oz * 0.4, 1), [0, 0, 0, 1], [2 * O, 0, 0, 1], [2 * O, deep, 0, 1.7], [0, deep, 0, 1.7]);
    const m = [c, sill + lh * 0.4]; for (const j of [0, 1]) for (let k = 0; k < 4; k++) K.tri(K.dark, p(...m, deep), p(...pi[j][k], deep), p(...pi[j][k + 1], deep), out); K.tri(K.dark, p(...m, deep), p(...pi[0][0], deep), p(...pi[1][0], deep), out);
    const g = 0.16 * ww / 2, x = deep * 0.7; K.quad(p(c - g, spring, x), p(c + g, spring, x), p(c + g, sill, x), p(c - g, sill, x), out, [0, 0, 0, 1.2], [g, 0, 0, 1.2], [g, lh, 0, 1.5], [0, lh, 0, 1.5]); for (const j of [-1, 1]) { const e = [c + j * I * 0.66, spring + bow * 0.70]; K.quad(p(c - g, spring - 0.3, x), p(c + g, spring - 0.3, x), p(e[0] + g, e[1], x), p(e[0] - g, e[1], x), out, [0, 0, 0, 1.3], [g, 0, 0, 1.3], [g, 0.4, 0, 1.2], [0, 0.4, 0, 1.2]); } }
    rect(c - O, c + O, last, y1); }
}
// The side nobody walks past: the same wall with its windows only laid on.
function wallPlain(K, F, w, y0, y1, side, rows, ww) {
  const [ax, az, ox, oz] = WALL_SIDES[side], h = y1 - y0, p = (s, y, k = 0) => F.at(ax * (s - w / 2) + ox * (w / 2 + k), y, az * (s - w / 2) + oz * (w / 2 + k)), out = F.dir(ox, oz), lh = h / rows * 0.62; K.quad(p(0, y1), p(w, y1), p(w, y0), p(0, y0), out, [0, 0, w, 0], [w, 0, w, 0], [w, h, w, 0], [0, h, w, 0]);
  for (const c of [0.3 * w, 0.7 * w]) for (let i = 0; i < rows; i++) { const y = y0 + h * (i + 0.5) / rows, a = y - lh / 2, b = y + lh / 2, s = b - ww * 1.25; K.tri(K.dark, p(c - ww / 2, a, 0.06), p(c + ww / 2, a, 0.06), p(c + ww / 2, s, 0.06), out); K.tri(K.dark, p(c - ww / 2, a, 0.06), p(c + ww / 2, s, 0.06), p(c - ww / 2, s, 0.06), out); K.tri(K.dark, p(c - ww / 2, s, 0.06), p(c + ww / 2, s, 0.06), p(c, b, 0.06), out); }
}
// A pier at a corner: here and there a piece of its edge is gone, and some have lost their top.
function wallPier(K, F, w, u, v, y0, y1, spire, r) {
  const gone = r() < 0.16, H = gone ? y0 + (y1 - y0) * (0.72 + 0.2 * r()) : y1, n = Math.max(2, Math.round((H - y0) / 6)), S = [[-1, 1], [1, 1], [1, -1], [-1, -1]], P = []; for (let i = 0; i <= n; i++) P.push(S.map(([a, b]) => { const bite = i && r() < 0.17 ? 0.72 + 0.16 * r() : 1 - 0.05 * r(); return [a * w / 2 * bite, y0 + (H - y0) * i / n + (i && i < n ? (r() - 0.5) * 3 : i && gone ? (r() - 0.8) * w * 1.1 : 0), b * w / 2 * bite]; }));
  const at = q => F.at(u + q[0], q[1], v + q[2]); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, a = P[i + 1][k], b = P[i + 1][j], c = P[i][j], d = P[i][k], m = [(S[k][0] + S[j][0]) / 2, (S[k][1] + S[j][1]) / 2]; K.quad(at(a), at(b), at(c), at(d), F.dir(m[0], m[1]), [0, H - a[1], w, 0], [w, H - b[1], w, 0], [w, H - c[1], w, 0], [0, H - d[1], w, 0]); }
  const T = P[n]; if (gone) { K.quad(at(T[0]), at(T[1]), at(T[2]), at(T[3]), [0, 1, 0], [0, 0, 0, 0], [w, 0, 0, 0], [w, w, 0, 0], [0, w, 0, 0]); return; }
  const cut = r() < 0.22 ? 0.55 + 0.3 * r() : 1, B = w * 0.56; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, a = [S[k][0] * B, H, S[k][1] * B], b = [S[j][0] * B, H, S[j][1] * B], c = [b[0] * (1 - cut), H + spire * cut, b[2] * (1 - cut)], d = [a[0] * (1 - cut), H + spire * cut + (cut < 1 ? (r() - 0.5) * 1.2 : 0), a[2] * (1 - cut)], o = F.dir((S[k][0] + S[j][0]) / 2, (S[k][1] + S[j][1]) / 2, 0.3); K.quad(at(d), at(c), at(b), at(a), o, [B, 0, 0, 3], [B, 0, 0, 3], [2 * B, spire, 0, 3], [0, spire, 0, 3]); if (cut < 1) K.tri(null, at(d), at(c), F.at(u, H + spire * cut, v), [0, 1, 0], [0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0]); }
}
// A ledge all round; on the sides one sees, pieces of it have come down.
function wallLedge(K, F, w, over, y0, y1, seen, r) {
  WALL_SIDES.forEach(([ax, az, ox, oz], side) => { const n = seen[side] ? 5 : 1, L = w + 2 * over; let old = over; for (let i = 0; i <= n; i++) { const s0 = -L / 2 + L * i / n, s1 = s0 + L / n, k = i === n ? over : n > 1 && r() < 0.2 ? over * (0.1 + 0.4 * r()) : over, p = (s, y, o) => F.at(ax * s + ox * (w / 2 + o), y, az * s + oz * (w / 2 + o));
    if (Math.abs(k - old) > 0.01) { const lo = Math.min(k, old), hi = Math.max(k, old); K.quad(p(s0, y1, lo), p(s0, y1, hi), p(s0, y0, hi), p(s0, y0, lo), F.dir(ax * (k < old ? 1 : -1), az * (k < old ? 1 : -1)), [0, 0, 0, 0], [hi - lo, 0, 0, 0], [hi - lo, y1 - y0, 0, 0], [0, y1 - y0, 0, 0]); } old = k; if (i === n) break;
    K.quad(p(s0, y1, k), p(s1, y1, k), p(s1, y0, k), p(s0, y0, k), F.dir(ox, oz), [s0, 0, 0, 0], [s1, 0, 0, 0], [s1, y1 - y0, 0, 0], [s0, y1 - y0, 0, 0]); for (const [y, up] of [[y1, 1], [y0, -1]]) K.quad(p(s0, y, -0.5), p(s1, y, -0.5), p(s1, y, k), p(s0, y, k), [0, up, 0], [s0, 0, 0, 0], [s1, 0, 0, 0], [s1, k + 0.5, 0, 0], [s0, k + 0.5, 0, 0]); } });
}
// Eight sides of slate.
function wallSpire(K, F, rad, y0, h) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU, l = 2 * rad * Math.sin(Math.PI / 8); K.tri(null, F.at(0, y0 + h, 0), F.at(Math.cos(a) * rad, y0, Math.sin(a) * rad), F.at(Math.cos(b) * rad, y0, Math.sin(b) * rad), F.dir(Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0.3), [l / 2, 0, 0, 3], [0, h, 0, 3], [l, h, 0, 3]); } }
