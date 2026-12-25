// The land itself: where you can walk, how high the ground is, what it looks like, and what grows on it.
// A layout (layouts.js) gives open rooms and winding paths. They become a distance field: negative inside the
// walkable land, positive outside. Everything uses it: collisions, line of sight, the camera, scenery, the map.
//
// Heights come from two sources. "Hills" are a few smooth bumps that every shader adds by itself (see the chunk
// patch below), so figures, props and effects stand on them without knowing. "Walls" (cliffs, banks, dunes, drops)
// rise outside the walkable land and only exist in the terrain mesh.

const ZM = ZS / PX;                       // metres per sector
const LAND = { layout: null, d: null, n: 0, lo: -26, step: 0.5, size: 0, h: null, caves: [], bumps: [] };
const HILL_N = 20, HILL = new Float32Array(HILL_N * 4 + 12);
// After the hills come two decks that things can stand on (the convoy of Kesh and Old Smoke, js/convoy.js): [height, height 2, slope 2, 0],
// then the rectangle of each, [x0, z0, x1, z1] in metres. A whole object is lifted, by where its origin stands, so nothing is
// ever stretched over the edge. What is built in world coordinates (its origin at 0, 0) is lifted point by point.
// On Nocturne the fourth number of the first row is 1, and the decks are the Citadel instead: a rock with a floor on it, and a tower with a stair wound round it (CITADEL in js/layouts.js).
// 2 in the same place switches on the ground of Earth: a whole city on hills, heights in a small picture (js/earthplan.js), added the same way.
const DECK = HILL_N * 4;
function citadelDeck(x, z) {
  const C = CITADEL, [ax, az, ar, ah] = C.arena, [tx, tz, R0, W, H] = C.tower, r1 = C.ramp, b = C.bridge;
  if (x > r1[0] && x < r1[2] && z > r1[1] && z < r1[3] + 1.8) return ah * clamp((z - r1[1]) / (r1[3] - r1[1]), 0, 1); // (first, and as far as its landing is built: beside the round rock there was a corner without a floor)
  if ((x - ax) * (x - ax) + (z - az) * (z - az) < (ar + 0.6) * (ar + 0.6)) return ah;
  if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return ah;
  const r = Math.hypot(x - tx, z - tz); if (r > R0 + 0.3) return 0; if (r < C.top) return ah + H;
  const f = (((Math.atan2(z - tz, x - tx) - C.turn) / TAU) % 1 + 1) % 1; return ah + H * stairRise(Math.floor((R0 - W / 2 - r) / W - f + 0.5) + f) / 3;
}
function deckAt(x, z) {
  if (HILL[DECK + 3] > 1.5) return earthHigh(x, z);
  if (HILL[DECK + 3]) return citadelDeck(x, z);
  if (HILL[DECK + 1] && x > HILL[DECK + 8] && z > HILL[DECK + 9] && x < HILL[DECK + 10] && z < HILL[DECK + 11]) return HILL[DECK + 1] + HILL[DECK + 2] * (z - (HILL[DECK + 9] + HILL[DECK + 11]) / 2);
  return HILL[DECK] && x > HILL[DECK + 4] && z > HILL[DECK + 5] && x < HILL[DECK + 6] && z < HILL[DECK + 7] ? HILL[DECK] : 0;
}
const hillAt = (x, z) => hillBase(x, z) + deckAt(x, z);
function hillBase(x, z) {
  let y = 0; if (HILL[DECK + 3] > 1.5) return 0; // on Earth the places of the hills hold the roofs
  for (let i = 0; i < DECK; i += 4) {
    if (!HILL[i + 3]) break;
    const dx = x - HILL[i], dz = z - HILL[i + 1], k = 1 - (dx * dx + dz * dz) / (HILL[i + 2] * HILL[i + 2]);
    if (k > 0) y += HILL[i + 3] * k * k;
  }
  return y;
}
const HILL_EARTH = `uniform vec4 uHill[${HILL_N + 3}]; uniform highp sampler2D uEarthH;
  float earthY(vec2 p) { vec2 q = clamp(p * 0.25, vec2(0.0), vec2(239.99)), f = fract(q); ivec2 i = ivec2(q); float b = texelFetch(uEarthH, i + ivec2(1, 0), 0).r, c = texelFetch(uEarthH, i + ivec2(0, 1), 0).r;
    if (f.x + f.y < 1.0) { float a = texelFetch(uEarthH, i, 0).r; return a + (b - a) * f.x + (c - a) * f.y; } float d = texelFetch(uEarthH, i + ivec2(1, 1), 0).r; return d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }
  float earthR(vec2 p) { for (int i = 0; i < 10; i++) { vec4 a = uHill[i * 2], b = uHill[i * 2 + 1]; if (a.z == 0.0) break; vec2 d = p - a.xy; if (abs(d.x * b.x + d.y * b.y) < a.z && abs(d.y * b.x - d.x * b.y) < a.w) return b.z; } return earthY(p); }
  float citadelDeck(vec2 p) {
    ${(f => { const C = CITADEL, [ax, az, ar, ah] = C.arena, [tx, tz, R0, W, H] = C.tower, r = C.ramp, b = C.bridge; return `if (p.x > ${f(r[0])} && p.x < ${f(r[2])} && p.y > ${f(r[1])} && p.y < ${f(r[3] + 1.8)}) return ${f(ah)} * clamp((p.y - ${f(r[1])}) / ${f(r[3] - r[1])}, 0.0, 1.0);
    vec2 a = p - vec2(${f(ax)}, ${f(az)}); if (dot(a, a) < ${f((ar + 0.6) ** 2)}) return ${f(ah)};
    if (p.x > ${f(b[0])} && p.x < ${f(b[2])} && p.y > ${f(b[1])} && p.y < ${f(b[3])}) return ${f(ah)};
    vec2 t = p - vec2(${f(tx)}, ${f(tz)}); float r = length(t); if (r > ${f(R0 + 0.3)}) return 0.0; if (r < ${f(C.top)}) return ${f(ah + H)};
    float k = fract((atan(t.y, t.x) - (${f(C.turn)})) / 6.2831853); k += floor((${f(R0 - W / 2)} - r) / ${f(W)} - k + 0.5); return ${f(ah)} + ${f(H / 3)} * clamp(k + ${f(STAIR_STEEP[1])} * max(0.0, k - ${f(STAIR_STEEP[0])}), 0.0, 3.0);`; })(v => v.toFixed(5))}
  }
  float deckY(vec2 p) {
    if (uHill[${HILL_N}].w > 1.5) return earthR(p);
#if defined( FOG_EXP2 ) || !defined( USE_FOG ) // mood: only where the Citadel is (fogKind, js/look.js)
    if (uHill[${HILL_N}].w > 0.5) return citadelDeck(p);
#endif
    vec4 h = uHill[${HILL_N}], a = uHill[${HILL_N + 1}], b = uHill[${HILL_N + 2}];
    if (h.y != 0.0 && p.x > b.x && p.y > b.y && p.x < b.z && p.y < b.w) return h.y + h.z * (p.y - 0.5 * (b.y + b.w));
    return h.x != 0.0 && p.x > a.x && p.y > a.y && p.x < a.z && p.y < a.w ? h.x : 0.0;
  }
  float deckO(vec2 o, vec2 p) { return deckY(abs(o.x) + abs(o.y) < 0.001 ? p : o); }
  float deckF(vec2 o, vec2 p) { return uHill[${HILL_N}].w > 1.5 ? earthR(p) : deckO(o, p); } // flat things on the ground follow the slope of a street
  float hillB(vec2 p) { float y = 0.0; if (uHill[${HILL_N}].w > 1.5) return y; for (int i = 0; i < ${HILL_N}; i++) { vec4 b = uHill[i]; if (b.w == 0.0) break; vec2 d = p - b.xy; float k = 1.0 - dot(d, d) / (b.z * b.z); if (k > 0.0) y += b.w * k * k; } return y; }
  float hillY(vec2 p) { return hillB(p) + deckY(p); }
`;
// The streets of Earth are only in the programs that are made while Earth is there: every other world has the short text, or each of its programs would be made a tenth longer for nothing.
// three.js reads the piece hill_pars when it builds a program; the world is part of a program's name; and after a change every material looks again (LIGHT.epoch, js/light.js).
const HILL_PLAIN = [[/  float earthY\(vec2 p\) \{[^\n]*\n[^\n]*\n/, ''], [/  float earthR\(vec2 p\) \{[^\n]*\n/, ''], [/ uniform highp sampler2D uEarthH;/, ''], [/    if \(uHill\[\d+\]\.w > 1\.5\) return earthR\(p\);\n/, ''], [/uHill\[\d+\]\.w > 1\.5 \? earthR\(p\) : /, ''], [/if \(uHill\[\d+\]\.w > 1\.5\) return y; /, '']].reduce((t, [a, b]) => { if (!a.test(t)) throw new Error('the text of the hills has changed: ' + a); return t.replace(a, b); }, HILL_EARTH);
const HILL_GLSL = '\n#include <hill_pars>\n'; THREE.ShaderChunk.hill_pars = HILL_PLAIN;
function hillText(city) { const C = THREE.ShaderChunk, t = city ? HILL_EARTH : HILL_PLAIN; if (C.hill_pars === t) return; C.hill_pars = t; LIGHT.epoch++; }
// A mark that stands in no other name. Many materials note the name of another once, for good (the rim, the hand's own weapon): what they noted on Earth is taken out again first, or the short and the long program would one day have the same name.
{ const P = THREE.Material.prototype, own = P.customProgramCacheKey, MARK = '|streets|', named = k => String(k).split(MARK).join('') + (THREE.ShaderChunk.hill_pars === HILL_EARTH ? MARK : ''), plain = function () { return named(own.call(this)); }; // plain: one and the same function, js/pack.js asks whether a material has a key of its own
  Object.defineProperty(P, 'customProgramCacheKey', { configurable: true, get() { const f = this.ownKey; return f ? () => named(f.call(this)) : plain; }, set(f) { this.ownKey = f; } }); }
const HILL_UNIFORM = { value: HILL }, EARTH_H = { value: null }; // the heights of Earth as a picture, null everywhere else
// Vertex shader for flat effects lying on the ground (blade arcs, warnings, pools).
const GROUND_VERT = `varying vec2 vP; varying vec2 vUv; ${HILL_GLSL}
  void main() { vP = position.xy; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillB(w.xz) + deckF(modelMatrix[3].xz, w.xz); gl_Position = projectionMatrix * viewMatrix * w; }`;

// The card lifts every thing by the deck under its own middle: a body by the deck under its feet, the weapon by the deck under the hand. At the edge of a deck (Kesh, the Citadel)
// that are two heights, and the club hung three metres beside its bearer. So whatever a figure holds or wears is moved by the difference: it goes with the feet.
// Called with the matrices of this picture ready and before culling, shadows and drawing; only for figures with an edge or a ramp within reach.
function handsOnDeck(scene) {
  if (!HILL[DECK] && !HILL[DECK + 1] && !HILL[DECK + 3]) return;
  for (const v of scene.children) if (v.visible && v.userData.kind === 'human') handsWithFeet(v);
  if (HILL[DECK + 3] && LIO.V && LIO.V.visible) handsWithFeet(LIO.V); // (he hangs on the world, not on the scene)
}
function handsWithFeet(v) {
  const m = v.matrixWorld.elements, x = m[12], z = m[14], feet = deckAt(x, z); let edge = v === R.hero; // (a spear in full stretch reaches four metres)
  for (let i = 0; i < 8 && !edge; i++) edge = Math.abs(deckAt(x + HANDS_ROUND[i][0], z + HANDS_ROUND[i][1]) - feet) > 0.02; if (!edge) return;
  const one = o => { if (o.isSkinnedMesh || !o.isMesh && !o.isSprite) return; const e = o.matrixWorld.elements; e[13] += feet - deckAt(e[12], e[14]); }; // (every drawing of the scene has worked out these matrices anew just before)
  v.traverseVisible(one); const c = v.userData.carries; if (c && c.visible) c.traverseVisible(one); // carries: a thing in the hand that is no part of the figure (the lantern of Nocturne)
}
// An arrow that flies out over the edge of a deck glides down to the next floor (22 metres a second) instead of falling there from one picture to the next.
function overEdge(q) {
  const d = deckAt(q.x / PX, q.y / PX); if (q.floorY === undefined) { const p = G.player; q.floorY = !q.damage && Math.hypot(q.x - p.x, q.y - p.y) < 3 * PX ? deckAt(p.x / PX, p.y / PX) : d; } // (it starts at the height of the hand, wherever the tip is)
  const s = 22 * R.dt; q.floorY += clamp(d - q.floorY, -s, s); return q.floorY - d;
}
const HANDS_ROUND = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * 1.8, Math.sin(i * Math.PI / 4) * 1.8]);

(function patchHills() {
  const C = THREE.ShaderChunk;
  // The text below needs viewMatrix, and three.js hands it to a depth material only for a body with bones: for everything rigid it was zero, and no house, tree or hill threw a shadow.
  // Counted among the plain materials it gets the matrix of whatever is drawing, here the sun's; nothing else hangs on that in the engine, and there is no further program.
  THREE.MeshDepthMaterial.prototype.isMeshBasicMaterial = true;
  C.clipping_planes_pars_vertex += '\n' + HILL_GLSL;
  C.project_vertex = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
#ifndef NO_HILL
	#ifdef USE_INSTANCING
		mvPosition.y += hillB( mvPosition.xz ) + deckO( ( modelMatrix * instanceMatrix[ 3 ] ).xz, mvPosition.xz );
	#else
		mvPosition.y += hillB( mvPosition.xz ) + deckO( modelMatrix[ 3 ].xz, mvPosition.xz );
	#endif
#endif
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;
  C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', `worldPosition = modelMatrix * worldPosition;
	#ifndef NO_HILL
		#ifdef USE_INSTANCING
			worldPosition.y += hillB( worldPosition.xz ) + deckO( ( modelMatrix * instanceMatrix[ 3 ] ).xz, worldPosition.xz );
		#else
			worldPosition.y += hillB( worldPosition.xz ) + deckO( modelMatrix[ 3 ].xz, worldPosition.xz );
		#endif
	#endif`);
  for (const k in THREE.ShaderLib) {
    const s = THREE.ShaderLib[k];
    if (!s.uniforms || !/clipping_planes_pars_vertex/.test(s.vertexShader)) continue;
    s.uniforms.uHill = HILL_UNIFORM; s.uniforms.uEarthH = EARTH_H;
  }
  // The picture of heights must be one and the same object in every material: three.js copies the list of uniforms, so it is put back after every copy.
  const copy = THREE.UniformsUtils.clone; THREE.UniformsUtils.clone = function (u) { const c = copy(u); if (u.uEarthH) c.uEarthH = EARTH_H; return c; };
  THREE.Material.prototype.onBeforeCompile = function (s) { if (s.uniforms.uHill) s.uniforms.uEarthH = EARTH_H; }; // shaders of our own
  // Sprites: three.js does not hand them the view matrix, so the way "up" as seen by the camera is passed along by hand.
  const S = THREE.ShaderLib.sprite, UP = new Float32Array([0, 1, 0]);
  S.uniforms.uUpV = { value: UP };
  S.vertexShader = 'uniform vec3 uUpV;\n' + S.vertexShader.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); \n#ifndef NO_HILL\n mvPosition.xyz += uUpV * hillY( modelMatrix[ 3 ].xz );\n#endif\n');
  THREE.Scene.prototype.onBeforeRender = function (r, scene, camera) { settleCloth(scene); const e = camera.matrixWorldInverse.elements; UP[0] = e[4]; UP[1] = e[5]; UP[2] = e[6]; if (scene === R.scene) handsOnDeck(scene); };
  // Culling works on the unlifted position: lift its sphere too.
  const F = THREE.Frustum.prototype, ball = new THREE.Sphere();
  F.intersectsObject = function (o) {
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    if (HILL[3]) { ball.center.y += hillBase(ball.center.x, ball.center.z); ball.radius += 0.8; }
    if (HILL[DECK] || HILL[DECK + 1] || HILL[DECK + 3]) { const e = o.matrixWorld.elements, own = Math.abs(e[12]) + Math.abs(e[14]) > 0.001; ball.center.y += deckAt(own ? e[12] : ball.center.x, own ? e[14] : ball.center.z); }
    return this.intersectsSphere(ball);
  };
  const lift = new THREE.Vector3();
  F.intersectsSprite = function (o) {
    lift.setFromMatrixPosition(o.matrixWorld); lift.y += hillAt(lift.x, lift.z);
    ball.center.copy(lift); ball.radius = 0.75 * Math.max(o.scale.x, o.scale.y, 1);
    return this.intersectsSphere(ball);
  };
})();

// ---------- Layout ----------

const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const landNoise = (x, z) => Math.sin(x * 0.43 + 1.7 * Math.sin(z * 0.21)) * Math.cos(z * 0.39 + 1.3 * Math.sin(x * 0.17)) * 0.6 + Math.sin(x * 1.13 + z * 0.83) * Math.sin(z * 1.27 - x * 0.31) * 0.4;

// The distance field of one planet (metres), once per planet.
const LAND_CACHE = {};
function landField(id) {
  if (LAND_CACHE[id]) return LAND_CACHE[id];
  if (LAYOUTS[id].city) return (LAND_CACHE[id] = earthLand()); // js/earthplan.js
  const L = LAYOUTS[id], n = Math.round((WORLD.zoneSize * 2 / PX - LAND.lo * 2) / LAND.step) + 1, d = new Float32Array(n * n), trail = new Float32Array(n * n);
  if (L.flat) { // one open plain with a straight border: Kesh, where the ground runs
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = LAND.lo + i * LAND.step, z = LAND.lo + j * LAND.step; d[j * n + i] = Math.max(Math.abs(x - 70), Math.abs(z - 70)) - L.flat; trail[j * n + i] = 99; }
    return (LAND_CACHE[id] = { d, trail, n });
  }
  if (L.field) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { d[j * n + i] = L.field(LAND.lo + i * LAND.step, LAND.lo + j * LAND.step); trail[j * n + i] = 99; } return (LAND_CACHE[id] = { d, trail, n }); } // R12 hall: a building has straight walls
  const segs = [];
  for (const p of L.paths) for (let i = 1; i + 3 < p.length; i += 2) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3], p[0] / 2]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = LAND.lo + i * LAND.step, z = LAND.lo + j * LAND.step;
    let v = 99, tr = 99;
    for (const s of segs) { if (Math.abs(x - (s[0] + s[2]) / 2) + Math.abs(z - (s[1] + s[3]) / 2) > 60) continue; const q = segDist(x, z, s[0], s[1], s[2], s[3]); v = smin(v, q - s[4], 2.5); tr = Math.min(tr, q); }
    for (const r of L.rooms) v = smin(v, Math.hypot(x - r[0], z - r[1]) - r[2], 3);
    v += landNoise(x, z) * 0.75;
    if (L.land) v = L.land(x, z, v); // straight walls: the Citadel of Nocturne
    for (const r of L.rocks || []) v = Math.max(v, r[2] - Math.hypot(x - r[0], z - r[1]) + landNoise(x * 1.7, z * 1.7) * 0.4);
    d[j * n + i] = v; trail[j * n + i] = tr;
  }
  return (LAND_CACHE[id] = { d, trail, n });
}
function sampleField(f, n, x, z) {
  const u = clamp((x - LAND.lo) / LAND.step, 0, n - 1.001), v = clamp((z - LAND.lo) / LAND.step, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i;
  return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + n] * (1 - a) + f[k + n + 1] * a) * b;
}
// Distance to the edge of the walkable land in metres, at a point in metres: negative inside.
const landD = (x, z) => sampleField(LAND.d, LAND.n, x, z);
const walkable = (x, y, r = 0) => landD(x / PX, y / PX) < -r / PX;

// Keep something round of radius r on the walkable land. True if it touched the edge.
function keepOnLand(ent, r = ent.r) {
  if (LAND.layout && LAND.layout.flat) return roadKeep(ent, r); // js/convoy.js
  if (LAND.layout && LAND.layout.keep) { const h = LAND.layout.keep(ent, r); if (h !== undefined) return h; } // R12 hall: closed doors, and the stair under the floor
  let hit = false;
  for (let k = 0; k < 4; k++) {
    const x = ent.x / PX, z = ent.y / PX, d = landD(x, z) + r / PX;
    if (d <= 0) return hit;
    hit = true;
    const e = 0.6;
    let gx = landD(x + e, z) - landD(x - e, z), gz = landD(x, z + e) - landD(x, z - e);
    const l = Math.hypot(gx, gz);
    if (l < 0.02) { const s = LAND.safe || { x: ent.x, y: ent.y }; gx = x - s.x / PX; gz = z - s.y / PX; }
    const q = Math.hypot(gx, gz) || 1;
    ent.x -= gx / q * Math.min(d + 0.01, 2) * PX; ent.y -= gz / q * Math.min(d + 0.01, 2) * PX;
  }
  return hit;
}

// Can something walk straight from a to b?
function walkLine(ax, ay, bx, by) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 30);
  for (let i = 1; i < n; i++) if (landD((ax + (bx - ax) * i / n) / PX, (ay + (by - ay) * i / n) / PX) > -0.15) return false;
  return true;
}

// Can a see b? (world px) Walls and tall scenery block the view; a drop does not.
function clearLine(ax, ay, bx, by, step = 34) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / step);
  for (let i = 1; i < n; i++) if (blockedAt(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 1, true)) return false;
  return true;
}

function styleAt(x, z) {
  const S = LAND.styles, wx = sstep(ZM - 5, ZM + 5, x + landNoise(x * 0.4, z * 0.4) * 3), wz = sstep(ZM - 5, ZM + 5, z + landNoise(z * 0.4, x * 0.4) * 3);
  const mix = k => (S[0][k] * (1 - wx) + S[1][k] * wx) * (1 - wz) + (S[2][k] * (1 - wx) + S[3][k] * wx) * wz;
  return { h: mix('h'), run: mix('run'), rock: mix('rock') };
}
const STYLE = { cliff: h => ({ h, run: 2.0, rock: 1 }), bank: h => ({ h, run: 3.2, rock: 0.25 }), dune: h => ({ h, run: 8, rock: 0 }), drop: h => ({ h: -h, run: 2.4, rock: 1 }) };
const isDrop = (x, z) => LAND.drop && styleAt(x, z).h < 0;

function caveDist(x, z) {
  let best = 99;
  for (const c of LAND.caves) for (let i = 1; i + 3 < c.length; i += 2) best = Math.min(best, segDist(x, z, c[i], c[i + 1], c[i + 2], c[i + 3]) - c[0]);
  return best;
}
const inCave = (x, z) => LAND.caves.length > 0 && caveDist(x, z) < 0.2;

// Height of cliffs, banks and drops at a point in metres (0 on walkable land).
function wallAt(x, z) {
  const d = landD(x, z), W = WORLD.width / PX;
  if (LAND.layout.under && LAND.layout.under(x, z)) return -0.07; // R12 hall: the snow lies lower than a floor
  if (d <= 0 || LAND.layout.flat || LAND.layout.city) return 0;
  const S = styleAt(x, z), cave = LAND.caves.length ? 1 - sstep(1.5, 5, caveDist(x, z)) : 0;
  let h = S.h, run = S.run;
  if (cave > 0 && h > 0) { h += (Math.max(h, 7) - h) * cave; run += (1.3 - run) * cave; }
  const n = landNoise(x * 0.5, z * 0.5), t = sstep(0, run, d);
  // Ledges break a cliff into shelves; the top rolls.
  let y = h * (0.78 + 0.3 * n) * (S.rock > 0.6 ? t * 0.8 + 0.2 * sstep(run * 1.1, run * 2.6, d) : t);
  y += Math.sign(h) * Math.min(1, d / 4) * (0.35 * landNoise(x * 1.9, z * 1.9) + 0.3);
  // Outcrops inside open ground are low mounds; the boulders on them are real rocks (see fillZone).
  for (const r of LAND.layout.rocks || []) {
    const q = Math.hypot(x - r[0], z - r[1]);
    if (q < r[2] + 1.6) return Math.min(0.5, r[2] * 0.2) * sstep(r[2] + 0.6, r[2] * 0.3, q);
  }
  if (LAND.layout.wall) y = LAND.layout.wall(x, z, y);
  const out = Math.max(0, -x, x - W, -z, z - W);
  if (LAND.layout === LAYOUTS.pyra && z < 9) y = mix(y, -17 + 5 * n, sstep(27, 31, x) * sstep(70, 52, x) * sstep(8.4, 3.2, z)); // under the Dragon's Chair the rock falls away
  if (LAND.layout === LAYOUTS.pyra && z < 4) y = mix(y, Math.min(y, -5), sstep(46, 30, Math.abs(x - GATE.x)) * sstep(4, -4, z)); // the drop in front of the Gate
  if (out > 0) {
    const north = z < 0 ? sstep(0, -8, z) : 0;
    const hills = (h < 0 ? 4 : Math.min(h, 7)) + 9 * (1 - Math.exp(-Math.pow(out / 34, 1.5))) * (1 + 0.4 * landNoise(x * 0.12, z * 0.12)) * (1 - 0.75 * north);
    y += (hills - y) * sstep(0, 14, out) * (LAND.layout === LAYOUTS.pyra && z < 0 ? Math.min(1 - sstep(46, 30, Math.abs(x - GATE.x)), 1 - sstep(24, 31, x) * sstep(120, 100, x)) : 1);
  }
  return y;
}
const groundAt = (x, z) => hillAt(x, z) + wallAt(x, z);
// Used by the title and other shots that place a camera outside the land.
function edgeHeight(x, z) { return wallAt(x, z); }

// Put the story, the settlement and the sectors where the layout wants them (once, at start-up).
function placeStory() {
  const queues = {};
  for (const [pid, L] of Object.entries(LAYOUTS)) for (const id in L.q) queues[id] = L.q[id].slice();
  for (const st of MAIN_QUEST) {
    if (!st.zone || (st.dx === undefined && !st.points)) continue;
    const z = ZONE_BY_ID[st.zone], q = queues[st.zone].shift();
    if (st.points) st.points = q.map(p => [p[0] * PX - z.cx, p[1] * PX - z.cy]);
    else { st.dx = q[0] * PX - z.cx; st.dy = q[1] * PX - z.cy; }
  }
}

const homeOf = id => LAYOUTS[id].home;
function setHome(id) {
  const H = homeOf(id);
  SHIP_OFFSET.x = H.ship[0] * PX; SHIP_OFFSET.y = H.ship[1] * PX;
  HUB_OFFSET.x = H.hub[0] * PX; HUB_OFFSET.y = H.hub[1] * PX;
  GARAGE_OFFSET.x = H.kart[0] * PX; GARAGE_OFFSET.y = H.kart[1] * PX;
}

function useLand(id) {
  const L = LAYOUTS[id], f = landField(id), ids = []; LAND.lo = L.city ? 0 : -26;
  for (const z of ZONES) if (z.planet === id) ids[z.row * 2 + z.col] = z;
  Object.assign(LAND, { id, layout: L, d: f.d, trail: f.trail, n: f.n, caves: L.caves || [] });
  LAND.styles = L.city ? [] : ids.map(z => STYLE[L.style[z.id][0]](L.style[z.id][1]));
  LAND.drop = LAND.styles.some(s => s.h < 0);
  LAND.safe = { x: L.home.t[0] * PX, y: (L.home.t[1] + 3) * PX };
  hillText(!!L.city); HILL.fill(0); if (L.deck) HILL[DECK + 3] = 1; if (L.city) { HILL[DECK + 3] = 2; earthRoofs(); } EARTH_H.value = L.city ? earthPicture() : null; // 1 the Citadel, 2 the city of Earth
  L.rooms.filter(r => r[3]).slice(0, HILL_N).forEach((r, i) => HILL.set([r[0], r[1], Math.max(r[2] * 2.2, r[3] * 5.2), r[3]], i * 4));
}

// Where everything stands in every sector: positions, colliders, water, scenery. Runs once.
function prepareZones() {
  DECOR_DEFS = buildDecorDefs();
  WORLD.width = WORLD.height = ZS * 2;
  for (const z of ZONES) {
    const L = LAYOUTS[z.planet], t = z.outpost ? L.home.t : L.t[z.id];
    ZONE_BY_ID[z.id] = z;
    z.x0 = z.col * ZS; z.y0 = z.row * ZS;
    z.cx = t[0] * PX; z.cy = t[1] * PX;
    z.places = (L.places || []).filter(p => p[1] === z.id).map(p => ({ id: p[0], zone: z.id, kind: p[2], x: p[3] * PX, y: p[4] * PX, name: p[5], text: p[6], gold: 0, ...(p[7] || {}) }));
    z.hazards = []; z.decorItems = []; z.colliders = [];
  }
  let ni = {};
  for (const n of NPCS) { const h = homeOf(ZONE_BY_ID[n.zone].planet).npc, i = ni[n.zone] = (ni[n.zone] ?? -1) + 1; if (!h[i]) continue; n.dx = h[i][0] * PX; n.dy = h[i][1] * PX; }
  placeOrchard();
  placeStory();
  ZONES.forEach((z, i) => { if (LAYOUTS[z.planet].city) return; useLand(z.planet); fillZone(z, seededRandom(1234 + i * 97)); });
  greenScenery(); // js/verdant.js
}

// Which scenery hugs the walls, and which grows out on the slopes beyond them.
const DECOR_OUTSIDE = new Set(['tree', 'pine', 'snowpine', 'palm', 'deadtree', 'mushroom_giant', 'bush', 'fern', 'rock', 'cactus', 'void_spire', 'ice_crystal', 'crystal', 'tombstone', 'scrap_pile', 'reeds']);
const DECOR_SMALL = new Set(['bush', 'fern', 'flower', 'mushroom_small', 'skull', 'shell', 'reeds']);
// The outline of each settlement building as circles [x, z, radius] in metres, measured from the model. Nobody walks into a wall.
const HUB_SOLID = {
  haven: [[0, 0, 4], [-4.4, 1.6, 1.4], [0, 3.4, 1.6]], glacius: [[0, -0.2, 3.5], [-1, 2.6, 0.6], [0.4, 2.6, 0.5]],
  verdant: [[0, -0.2, 3.2], [3.4, -1.4, 0.8], [-3.2, -2.6, 0.6], [-4, -0.4, 0.6], [1.8, -3.4, 0.6], [3.6, 0.8, 0.6], [-2.8, 1.8, 0.6], [2, 2.6, 0.6]],
  kesh: [[-0.4, -0.2, 3], [-4, 0.2, 2], [3.8, -0.6, 1.2], [0.8, -0.2, 2.6], [3.2, 2.2, 0.6], [4.6, 2.2, 0.6], [-5, 3.6, 0.6], [-3.6, 3.6, 0.6]],
  nocturne: [[0, 0, 3.6]], pyra: [[-0.6, 0.2, 4.2], [2.2, 0.2, 3.6], [-2.8, -0.4, 3], [-4.6, 1.2, 1.2], [3.6, -1.2, 2.2], [-5.4, 4.6, 0.4], [-4.4, 4.6, 0.4], [-3.4, 4.6, 0.4]],
};
function fillZone(z, rnd) {
  const L = LAND.layout, theme = THEMES[z.theme], M = PX;
  const solidAt = (x, y, r, tall = true) => z.colliders.push({ x, y, r, tall });
  if (L.flat) { if (z.outpost) for (const [x, y, r, tall] of L.solid || []) solidAt(x * M, y * M, r * M, !!tall); for (const l of (L.lakes || {})[z.id] || []) { addLake(z, l); z.decorItems = []; } return; } // nothing stands on moving sand; the well is covered while it moves
  solidAt(z.cx, z.cy - 8, 48);
  if (z.outpost) {
    const H = L.home, at = o => [z.cx + o[0] * M, z.cy + o[1] * M];
    solidAt(...at(H.ship), 105);
    const solidHub = (o, s, a) => { const [x, y] = at(o), c = Math.cos(a), n = Math.sin(a); for (const [u, v, r] of HUB_SOLID[z.planet] || [[0, 0, 2.95]]) solidAt(x + (u * c + v * n) * s * M, y + (v * c - u * n) * s * M, r * s * M); };
    solidHub(H.hub, 1, H.hub[2]);
    for (const [x, y, r] of { haven: [[18, 99.5, 1.3]], pyra: [[15, 104.5, 2], [16.6, 106.7, 1.6]] }[z.planet] || []) solidAt(x * M, y * M, r * M); // dead corners behind a house
    for (const [x, y, r] of H.solid || []) solidAt(x * M, y * M, r * M, false);
    const k = at(H.kart); solidAt(k[0], k[1] - 58, 22, false);
    for (const h of H.houses) solidHub(h, h[2], h[3]);
    for (const n of NPCS) if (n.zone === z.id && !n.when) solidAt(z.cx + n.dx, z.cy + n.dy, 14, false);
  }
  const keep = questSpots(z).map(s => [s[0], s[1], 190]);
  for (const st of MAIN_QUEST) if (st.type === 'boss' && st.zone === z.id) keep.push([z.cx + st.dx, z.cy + st.dy, 480]);
  keep.push([z.cx, z.cy, z.outpost ? 330 : 150]);
  if (z.id === 'void_gate') for (let i = 0; i < 7; i++) keep.push([109 * M, (13 + i * 5.4) * M, 4.4 * M]); // where two people walk side by side (js/walk.js)
  if (z.id === 'spore_grove') keep.push([115.5 * M, 116 * M, 13.5 * M], [127 * M, 128 * M, 14 * M], [102 * M, 111.5 * M, 7 * M], [90.4 * M, 101.6 * M, 5 * M]); // the grove of the Queen: nothing stands there but her
  if (z.id === 'ember_wastes') for (const s of [-1, 0, 1]) keep.push([(MATCH.x + s * 5.5) * M, MATCH.z * M, 8 * M]); // the football pitch
  for (const c of L.clear || []) keep.push([c[0] * M, c[1] * M, c[2] * M]);
  for (const p of z.places) { keep.push([p.x, p.y, 75]); if (p.kind !== 'vista' && !L.solids) solidAt(p.x, p.y, 20, false); }
  if (L.solids) L.solids(z, solidAt); // R12 hall
  const kept = (x, y, r) => (L.swept && L.swept(x / M, y / M)) || keep.some(k => dist(x, y, k[0], k[1]) < k[2] + r);
  const crowded = (x, y, r) => z.colliders.some(c => dist(x, y, c.x, c.y) < c.r + r);
  const water = (x, y, r) => z.hazards.some(h => dist(x, y, h.x, h.y) < h.r + r);
  const spot = () => [z.x0 + rnd() * ZS, z.y0 + rnd() * ZS];

  // Water where the layout says; lava pools wherever there is room to walk around them.
  for (const l of (L.lakes || {})[z.id] || []) { addLake(z, l); rnd(); } // js/dive.js
  if (theme.decor.lava) for (let n = 0, made = 0; n < 400 && made < theme.decor.lava + 2; n++) {
    const [x, y] = spot(), size = 0.8 + rnd() * 0.6, r = DECOR_DEFS.lava.hazardRadius * size;
    if (!walkable(x, y, r + 60) || kept(x, y, r) || water(x, y, r + 80) || hillAt(x / M, y / M) > 0.1) continue;
    z.hazards.push({ x, y, r, kind: 'lava', depth: 0 });
    z.decorItems.push({ x, y, kind: 'lava', size, rot: rnd() * TAU, color: '#ffffff' });
    made++;
  }

  for (const r of L.rocks || []) {
    if ((r[0] > ZM ? 1 : 0) !== z.col || (r[1] > ZM ? 1 : 0) !== z.row) continue;
    const cr = seededRandom(Math.round(r[0] * 13 + r[1] * 7));
    solidAt(r[0] * M, r[1] * M, r[2] * 0.85 * M);
    const crag = (dx, dz, s, h) => z.decorItems.push({ x: (r[0] + dx) * M, y: (r[1] + dz) * M, kind: 'crag', size: s, h, rot: cr() * TAU, color: '#ffffff' });
    crag(0, 0, r[2] * 1.95, -0.1);
    for (let i = 0, a = cr() * TAU; i < 3; i++) { a += 1.6 + cr() * 0.9; crag(Math.cos(a) * r[2] * 0.72, Math.sin(a) * r[2] * 0.72, r[2] * (0.75 + cr() * 0.5), -0.12); }
  }

  const kinds = Object.keys(theme.decor).filter(k => !DECOR_DEFS[k].hazard && k !== 'grass');
  const pickKind = list => { let roll = rnd() * list.reduce((s, k) => s + theme.decor[k], 0); for (const k of list) { roll -= theme.decor[k]; if (roll <= 0) return k; } return list[0]; };
  const put = (x, y, kind, size, h = 0) => z.decorItems.push({ x, y, kind, size, h, rot: rnd() * TAU, color: (z.planet === 'verdant' ? FLOWERS_WET : FLOWER_COLORS)[Math.floor(rnd() * FLOWER_COLORS.length)] });

  // On the walkable land: big things stand against the walls or well clear of them, so no gap ever traps you.
  if (kinds.length) for (let n = 0, made = 0; n < 1500 && made < (z.outpost ? 34 : 74); n++) {
    let [x, y] = spot();
    const kind = pickKind(kinds), def = DECOR_DEFS[kind], size = 0.8 + rnd() * 0.55, solid = def.collide * size;
    const d = -landD(x / M, y / M) * M;
    if (d < 14 || kept(x, y, solid) || water(x, y, solid + 14)) continue;
    if (solid) {
      const room = d > solid + 95, hug = d < solid + 26 && d > solid * 0.4;
      if ((!room && !hug) || (room && rnd() < 0.55) || crowded(x, y, solid + (hug ? 24 : 80)) || LAND.trailNear(x / M, y / M) < 1.7 + solid / M) continue;
      if (!room) { // right against the wall: a gap too narrow to walk through would catch you like a hook
        const u = x / M, v = y / M, gx = landD(u + 0.6, v) - landD(u - 0.6, v), gy = landD(u, v + 0.6) - landD(u, v - 0.6), l = Math.hypot(gx, gy), k = Math.max(0, d - solid * 0.3);
        if (l > 0.02) { x += gx / l * k; y += gy / l * k; }
      }
      if (z.outpost && dist(x, y, z.cx + GARAGE_OFFSET.x + 130, z.cy + GARAGE_OFFSET.y + 140) < solid + 125) { rnd(); rnd(); continue; } // the way out of the kart shed
      solidAt(x, y, solid, !!def.tall); if (!def.tall) z.colliders[z.colliders.length - 1].low = [kind, size]; // the small dragon hops over it: js/dragon.js, dgwOver
    } else if (crowded(x, y, 10)) continue;
    put(x, y, kind, size);
    made++;
  }

  // Beyond the edge: trees, rocks and ruins on the slopes, thick near the path so you cannot see through.
  const out = kinds.filter(k => DECOR_OUTSIDE.has(k)), S = LAND.styles[z.row * 2 + z.col];
  if (out.length && S.h > 0) for (let n = 0, made = 0; n < 2600 && made < 210; n++) {
    const x = (z.col ? ZM : -14) + rnd() * (ZM + 14), y = (z.row ? ZM : -12) + rnd() * (ZM + (z.row ? 14 : 12)), d = landD(x, y);
    if (d < 0.5 || d > 15 || rnd() < d / 17 || L.swept && L.swept(x, y)) continue;
    if (z.id === 'spore_grove' && x + y > 246 && Math.abs(x - y) < 26) continue; // the open sky behind her
    const kind = rnd() < 0.2 ? 'rock' : pickKind(out);
    if (caveDist(x, y) < 4 || (S.rock > 0.6 && d < 2.2 && !DECOR_SMALL.has(kind) && kind !== 'rock')) continue;
    const plain = kind === 'rock' ? 1.3 + rnd() * 2 : 0.95 + rnd() * 0.7, giant = d > 1.4 ? giantOf(z.planet, kind, x, y) : 0, big = giant || plain; // js/mood.js: elders among them
    put(x * M, y * M, kind, big, wallAt(x, y) - 0.12 * Math.min(big, 1.6) - (S.rock > 0.6 ? 0.15 : 0));
    made++;
  }
  plantRuins(z, put, solidAt, kept, crowded); // js/mood.js
  // Loose stones and plants at the foot of the walls.
  const small = kinds.filter(k => DECOR_SMALL.has(k));
  for (let n = 0, made = 0; n < 1600 && made < 120; n++) {
    const [x, y] = spot(), d = -landD(x / M, y / M);
    if (d < -0.4 || d > 2.4 || rnd() < d / 3 || kept(x, y, -40) || water(x, y, 6)) continue;
    const plant = small.length && rnd() < 0.42;
    put(x, y, plant ? pickKind(small) : 'pebbles', plant ? 0.7 + rnd() * 0.6 : 0.5 + rnd() * 1.1);
    made++;
  }
}
LAND.trailNear = (x, z) => sampleField(LAND.trail, LAND.n, x, z);

// ---------- Terrain ----------

// Ground photo close up, packed earth on the trails, bare rock on anything steep.
// How much lighter (or darker) the ribbons are than the ground, per channel, and how many of them.
const GROUND_BLOW = { kesh: [0.55, 0.52, 0.5, 1], glacius: [0.2, 0.26, 0.34, 1], pyra: [-0.5, -0.46, -0.4, 1] };
// How far the ground has run (metres), and how far it runs in one picture: only Kesh moves (js/convoy.js).
const ROLL_U = { at: { value: 0 }, v: { value: 0 } };
function terrainMaterial(kind, rockCol, roof = false, hot = false) {
  const g = groundPhoto(kind) || groundPhoto('rock'), rock = groundPhoto('rock'), mud = groundPhoto(kind === 'snow' ? 'snow' : 'mud');
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'snow' ? 0.8 : 0.96, metalness: 0, side: roof ? THREE.DoubleSide : THREE.FrontSide });
  m.defines.NO_HILL = '';
  { const q = LOOKS[LAND.id] || LOOKS.haven; if (q.rain || q.wet || LAND.id === 'verdant' || LAND.id === 'nocturne') m.defines.RAIN = ''; if (LAND.id === 'kesh') m.defines.ROAD = ''; if ((GROUND_BLOW[LAND.id] || [0, 0, 0, 0])[3] > 0) m.defines.BLOW = ''; } // mood: what this world does not have is not in its program
  if (!g || !rock) return m;
  m.map = track(groundPhotoClone(g, g.map, g.metres));
  m.map.repeat.set(1, 1);
  m.normalMap = track(groundPhotoClone(g, g.normal, g.metres));
  m.normalMap.repeat.set(1, 1);
  m.normalScale.set(0.9, 0.9);
  const U = { uRock: { value: rock.map }, uRockN: { value: rock.normal }, uMud: { value: mud.map }, uRockCol: { value: new THREE.Color(rockCol) }, uM: { value: g.metres }, uGrey: { value: ROCK_GREY[LAND.id] || 0 }, uBlow: { value: new THREE.Vector4(...(GROUND_BLOW[LAND.id] || [0, 0, 0, 0])) }, uBlowT: LAVA_TIME, uRoll: ROLL_U.at, uRollV: ROLL_U.v, uWet: MOOD_WET, uTrail: { value: lookReal() ? 1 : 0 }, uRuts: { value: LAND.id === 'kesh' ? 1 : 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec2 blend; uniform float uRoll, uM; varying vec2 vBlend; varying vec3 vWp; varying vec3 vWn;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vBlend = blend; vWp = position; vWn = normal; vWp.x += uRoll; vUv.x += uRoll / uM;');
    s.fragmentShader = 'uniform sampler2D uRock, uRockN, uMud; uniform vec3 uRockCol; uniform float uM, uGrey, uBlowT, uRoll, uRollV, uWet, uTrail, uRuts; float gPool; uniform vec4 uBlow; varying vec2 vBlend; varying vec3 vWp; varying vec3 vWn; float gRock;\n float blowN(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec4 X = fract(vec4(i.x, i.x + 1.0, i.x, i.x + 1.0) * 0.1031), Y = fract(vec4(i.y, i.y, i.y + 1.0, i.y + 1.0) * 0.1031), D = X * (Y + 33.33) + Y * (X + 33.33) + X * (X + 33.33), h = fract((X + Y + D + D) * (X + D)); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 ga = texture2D(map, vUv).rgb; float gBlur = 0.0;
        #ifdef ROAD
        if (uRollV > 0.0) { gBlur = uRollV / uM * 1.4 * (1.0 - smoothstep(22.0, 70.0, length(vViewPosition))); float j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); ga = (texture2D(map, vUv + vec2(gBlur * (j * 0.25 - 0.5), 0.0)).rgb + texture2D(map, vUv + vec2(gBlur * (j * 0.25 - 0.25), 0.0)).rgb + texture2D(map, vUv + vec2(gBlur * j * 0.25, 0.0)).rgb + texture2D(map, vUv + vec2(gBlur * (j * 0.25 + 0.25), 0.0)).rgb) * 0.25; }
        #endif
        vec3 gb = texture2D(map, vUv * 0.31 + 0.37).rgb, gc = texture2D(map, vUv * 2.7, gBlur > 0.0 ? 3.0 : 0.0).rgb; // the running ground is smeared the way it runs
        float near = 1.0 - smoothstep(4.0, 14.0, length(vViewPosition));
        vec3 gnd = ga * (0.45 + 0.75 * gb) * mix(vec3(1.0), 0.55 + 0.62 * gc, near * 0.8);
        vec2 mu = vWp.xz * 0.3, mx = dFdx(mu), my = dFdy(mu);
        float trail = smoothstep(0.25, 0.75, vBlend.x + (ga.g - 0.62) * 0.7);
        if (vBlend.x > 0.02) { vec3 md = textureGrad(uMud, mu, mx, my).rgb; gnd = mix(gnd, md * md * (1.15 + 0.45 * uTrail), trail * 0.85); }
        #ifdef FOG_EXP2
        if (uWash.z > 0.0 && uWet < 0.001 && vBlend.x > 0.02) { // a storm: the path is pale wet clay with water standing in it
          float pu = smoothstep(0.56, 0.70, blowN(vWp.xz * 0.85) * 0.65 + blowN(vWp.xz * 2.3) * 0.35) * trail, fr = pow(1.0 - clamp(normalize(cameraPosition - vWp).y, 0.0, 1.0), 2.0); gnd = mix(gnd, vec3(0.30, 0.31, 0.275) * (0.6 + 0.8 * ga.g), trail * 0.6 * uWash.z); gnd *= 1.0 - 0.75 * pu * uWash.z; totalEmissiveRadiance += vec3(0.115, 0.145, 0.150) * (0.25 + fr) * pu * uWash.z; }
        #endif
        { vec2 v2 = vWp.xz * 0.085; float pa = sin(v2.x * 2.1 + 1.6 * sin(v2.y * 1.7)) * cos(v2.y * 2.3 + 1.2 * sin(v2.x * 1.3)) + 0.5 * sin(v2.x * 6.1 + v2.y * 4.7 + ga.g * 5.0); gnd *= mix(vec3(0.86, 0.90, 0.92), vec3(1.16, 1.06, 0.90), smoothstep(-0.9, 0.9, pa)); } // drier here, darker there: no lawn
        #ifdef BLOW
        if (uBlow.a > 0.0) { // the wind carries sand, spindrift or ash low over the ground, in long torn ribbons that come and go
          vec2 wq = vec2(vWp.x + uRoll * 0.6, vWp.z), w = uRollV > 0.0 ? vec2(wq.x * 0.95, wq.y * 0.36) : vec2(wq.x * 0.93 + wq.y * 0.37, wq.y * 0.93 - wq.x * 0.37); w.y += 0.35 * sin(w.x * 0.21 + uBlowT * 0.5); float gust = 0.5 + 0.5 * sin(w.x * 0.09 - uBlowT * 0.8 + 1.5 * sin(w.y * 0.13)), v = blowN(vec2(w.x * 0.33 - uBlowT * 1.9, w.y * 2.6)) * 0.6 + blowN(vec2(w.x * 0.8 - uBlowT * 3.4, w.y * 6.5)) * 0.4;
          gnd *= 1.0 + uBlow.rgb * smoothstep(0.44, 0.78, v) * gust * uBlow.a * smoothstep(1.5, 5.0, length(vViewPosition)); }
        #endif
        #ifdef ROAD
        float nr = uRuts > 0.0 ? 1.0 - smoothstep(14.0, 44.0, length(vViewPosition)) : 0.0; if (nr > 0.0) { // mood: what drove here before us: pairs of ruts, pressed and half blown over again, and the ripples of the wind between them
          float X = vWp.x, lane = (vWp.z + 0.55 * sin(X * 0.021) + 0.3 * sin(X * 0.057)) / 7.3, id = floor(lane), z = (fract(lane) - 0.5) * 7.3 + 1.4 * sin(id * 4.7), d = abs(abs(z) - 0.95), old = smoothstep(0.30, 0.62, blowN(vec2(X * 0.05, id * 9.1)));
          float rut = smoothstep(0.24, 0.13, d) * old, lip = smoothstep(0.10, 0.03, abs(d - 0.27)) * old, tread = 0.5 + 0.5 * sin(X * 11.0 + z * 6.0); gnd *= 1.0 - nr * rut * (0.30 + 0.14 * tread * (1.0 - min(1.0, uRollV * 5.0))) + nr * lip * 0.24;
          float rp = sin(X * 3.1 + 9.6 * blowN(vWp.xz * 0.7) + vWp.z * 1.1); gnd *= 1.0 + 0.10 * nr * rp * (1.0 - rut) * (1.0 - min(1.0, uRollV * 3.2)) ; }
        #endif
        #ifdef RAIN
        gPool = 0.0; if (uWet > 0.01) { // rain: the ground gets darker, and in its hollows water stands
          #ifndef LITE
          float hol = blowN(vWp.xz * 0.31 + 3.0) * 0.62 + blowN(vWp.xz * 1.05) * 0.26 + (1.0 - ga.g) * 0.22; gPool = smoothstep(0.45, 0.8, uWet) * smoothstep(0.52, 0.60, hol) * (0.35 + 0.65 * trail) * (1.0 - smoothstep(0.03, 0.2, vBlend.y));
          #endif
          gnd *= mix(1.0, 0.62, uWet * 0.8) * mix(1.0, 0.45, gPool); }
        #endif
        if (uGrey > 0.9) gnd = mix(gnd, vec3(dot(gnd, vec3(0.34))), 0.85);
        diffuseColor.rgb *= gnd;
        gRock = 0.0; gRockCol = vec3(0.0);
        vec3 rp = vWp * 0.21; gSlope = vec3(0.0); vec3 dx = dFdx(rp), dy = dFdy(rp);
        if (vBlend.y > 0.03) {
          // Rock is projected from the side it faces most (two sides where they meet).
          // The true face of the slope counts most: the smoothed one leans towards the flat ground beside it, and that stretched the rock.
          vec3 face = normalize(cross(dFdx(vWp), dFdy(vWp))); if (face.y < 0.0) face = -face;
          vec3 an = pow(abs(normalize(mix(vWn, face, 0.8))), vec3(4.0)); an = max(an / (an.x + an.y + an.z) - 0.12, 0.0); an /= an.x + an.y + an.z;
          vec3 rk = vec3(0.0), rk2 = vec3(0.0), nn;
          if (an.x > 0.0) { rk += textureGrad(uRock, rp.zy, dx.zy, dy.zy).rgb * an.x; rk2 += textureGrad(uRock, rp.zy * 0.23 + 0.4, dx.zy * 0.23, dy.zy * 0.23).rgb * an.x; nn = textureGrad(uRockN, rp.zy, dx.zy, dy.zy).xyz + textureGrad(uRockN, rp.zy * 0.23 + 0.4, dx.zy * 0.23, dy.zy * 0.23).xyz; gSlope.zy -= (nn.xy - 1.0) * an.x; }
          if (an.y > 0.0) { rk += textureGrad(uRock, rp.xz, dx.xz, dy.xz).rgb * an.y; rk2 += textureGrad(uRock, rp.xz * 0.23, dx.xz * 0.23, dy.xz * 0.23).rgb * an.y; nn = textureGrad(uRockN, rp.xz, dx.xz, dy.xz).xyz; gSlope.xz -= (nn.xy * 2.0 - 1.0) * an.y; }
          if (an.z > 0.0) { rk += textureGrad(uRock, rp.xy, dx.xy, dy.xy).rgb * an.z; rk2 += textureGrad(uRock, rp.xy * 0.23 + 0.2, dx.xy * 0.23, dy.xy * 0.23).rgb * an.z; nn = textureGrad(uRockN, rp.xy, dx.xy, dy.xy).xyz + textureGrad(uRockN, rp.xy * 0.23 + 0.2, dx.xy * 0.23, dy.xy * 0.23).xyz; gSlope.xy -= (nn.xy - 1.0) * an.z; }
          rk = mix(rk, vec3(dot(rk, vec3(0.36))), uGrey); rk2 = mix(rk2, vec3(dot(rk2, vec3(0.36))), uGrey);
          float strata = 0.8 + 0.2 * sin(vWp.y * 3.1 + rk2.g * 7.0) * (0.6 + 0.4 * sin(vWp.y * 7.3 + vWp.x * 0.4));
          gRock = smoothstep(0.3, 0.6, vBlend.y + (rk2.g - 0.6) * 0.9 + (rk.g - 0.6) * 0.25 * near);
          gRockCol = uRockCol * rk * (0.35 + 1.0 * rk2) * strata;
        }`)
      .replace('void main() {', 'vec3 gRockCol, gSlope;\nvoid main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>\n { float gl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), gn = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) / max(diffuseColor.g, 0.001) * 4.0, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gl) * vec3(0.98, 1.0, 0.72), 0.27 * gn) * mix(1.0, 0.9, gn); } diffuseColor.rgb = mix(diffuseColor.rgb, gRockCol * (0.4 + 0.6 * smoothstep(0.0, 0.5, dot(vColor.rgb, vec3(0.6)))), gRock);')
      .replace('#include <output_fragment>', '\n#ifdef RAIN\nif (gPool > 0.0) outgoingLight *= mix(1.0, min(1.0, 0.42 / max(max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), 0.001)), gPool); // standing water shows the sky, it does not glare\n#endif\n#include <output_fragment>')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef RAIN\n roughnessFactor = mix(roughnessFactor, mix(0.62, 0.10, gPool), min(1.0, uWet * 0.7 * (1.0 - vBlend.y) + gPool));\n#endif\n roughnessFactor -= 0.22 * uTrail * smoothstep(0.25, 0.75, vBlend.x);')
      .replace('#include <normal_fragment_maps>', `
        vec3 flatN = normal;
        #include <normal_fragment_maps>
        #ifdef RAIN
        normal = normalize(mix(normal, flatN, max(max(gRock, gPool * 0.96), min(0.8, gBlur * 3.0))));
        #else
        normal = normalize(mix(normal, flatN, max(gRock, min(0.8, gBlur * 3.0))));
        #endif
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1); // real relief from the scan: steady when you move, unlike relief guessed from the colours
          vec3 grad = sign(det) * (dot(gSlope, dFdx(vWp)) * r1 + dot(gSlope, dFdy(vWp)) * r2) * gRock * 0.9;
          normal = normalize(abs(det) * normal - grad); }`);
  };
  if (hot) { const cold = m.onBeforeCompile; m.onBeforeCompile = s => { cold(s); // the light of the lava on the rock beside it
    s.vertexShader = 'attribute float hot; varying float vHot;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vHot = hot;');
    s.fragmentShader = 'varying float vHot;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float hk = vHot * vHot * (0.86 + 0.14 * sin(uBlowT * 1.3 + vWp.x * 0.35 + vWp.z * 0.27)); totalEmissiveRadiance += (0.05 + diffuseColor.rgb * 2.6) * vec3(1.0, 0.34, 0.07) * hk; }'); }; }
  m.customProgramCacheKey = () => 'terrain' + roof + hot;
  return m;
}
const ROCK_GREY = { glacius: 0.94, kesh: 0.55, nocturne: 0.7, pyra: 0.85 }; // how much of the moss in the photo is taken out
const ROCK_COL = { haven: '#5d5a50', glacius: '#3d4a5c', verdant: '#7d8468', kesh: '#7a5238', nocturne: '#5f5c57', pyra: '#38323a' };

// The settlement shares the ground of this neighbour.
const nextTo = i => i ^ (LAND.id === 'haven' ? 2 : 1);
// The dear half of a world, numbers only: js/ready.js lets them be reckoned a step at a time behind the cover, before the world is built (AHEAD). Nobody asked for them: they are reckoned here.
const AHEAD = {}, takeAhead = (key, planet, make) => { const A = AHEAD[key]; delete AHEAD[key]; return A && A.id === planet.id ? A.v : make(planet); };
function groundData(planet) {
  const W = WORLD.width / PX;
  const lo = LAND.lo, N = 252, S = (W - 2 * lo) / N, V = N + 1, pos = new Float32Array(V * V * 3), col = new Float32Array(V * V * 3), uv = new Float32Array(V * V * 2), bl = new Float32Array(V * V * 2);
  const lava = planet.id === 'pyra' ? new Float32Array(V * V) : null, snowy = planet.id === 'glacius', c = new THREE.Color(), b = new THREE.Color(), mud = new THREE.Color('#6a5a3a');
  const TH = [0, 1, 2, 3].map(i => { const z = G.zones.find(q => q.row * 2 + q.col === i), t = THEMES[z.theme]; return { z, a: new THREE.Color(t.ground), b: new THREE.Color(t.ground2) }; });
  if (THEMES.outpost === THEMES[outpostOf(planet.id).theme]) { const i = TH.findIndex(t => t.z.outpost), q = TH[nextTo(i)]; TH[i] = { z: TH[i].z, a: q.a.clone().lerp(TH[i].a, planet.id === 'haven' || planet.id === 'verdant' ? 0.6 : 0.12), b: q.b.clone() }; }
  const metres = z => { const p = groundPhoto(GROUND_KIND[z.theme] === 'tile' ? 'rock' : GROUND_KIND[z.theme]); return p ? p.metres : 6; };
  LAND.hgt = new Float32Array(V * V);
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const k = j * V + i, x = lo + i * S, z = lo + j * S, d = landD(x, z), wall = d > 0 ? wallAt(x, z) : 0;
    let y = wall + hillBase(x, z), wet = 0;
    if (d < 1) { wet = waterDepthAt(x * PX, z * PX); if (wet > 0) y -= wet + 0.05; }
    if (d < 0) y += 0.05 * landNoise(x * 2.1, z * 2.1) * Math.min(1, -d); // the ground is never quite flat
    if (LAND.layout.under && LAND.layout.under(x, z)) y = -0.07; // R12 hall
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    LAND.hgt[k] = y; if (lava) lava[k] = d > 0 ? (wall > 0.4 ? Math.exp(-wall / 2.2) : 1) : Math.exp(d / 2.4);
    const wx = sstep(ZM - 7, ZM + 7, x + landNoise(x * 0.5, z * 0.5) * 6), wz = sstep(ZM - 7, ZM + 7, z + landNoise(z * 0.5, x * 0.5) * 6), n = clamp(0.5 + 0.5 * landNoise(x * 0.8, z * 0.8), 0, 1);
    c.setRGB(0, 0, 0);
    TH.forEach((t, q) => { const w = (q & 1 ? wx : 1 - wx) * (q & 2 ? wz : 1 - wz); if (w > 0) { b.copy(t.a).lerp(t.b, n); c.r += b.r * w; c.g += b.g * w; c.b += b.b * w; } });
    if (wet > 0) c.lerp(mud, Math.min(1, 0.4 + wet * 1.5));
    if (snowy && wall > 5) c.lerp(b.set('#aebccc'), Math.min(1, (wall - 5) / 3));
    // Shade where the ground meets a wall, and inside caves.
    const ao = d < 0 ? 0.72 + 0.28 * Math.min(1, -d / 1.6) : 0.72 + 0.28 * Math.min(1, d / 3), dark = LAND.caves.length ? 0.45 + 0.55 * sstep(-0.5, 2.5, caveDist(x, z)) : 1;
    c.multiplyScalar(ao * dark);
    col.set([c.r, c.g, c.b], k * 3);
    uv[k * 2] = x; uv[k * 2 + 1] = z;
    const tr = LAND.trailNear(x, z);
    bl[k * 2] = d < 0.5 ? (1 - sstep(0.5, 1.9, tr)) * 0.75 * (snowy ? 0.6 : 1) : 0;
  }
  // Four index groups, one ground photo each; the border between them wanders.
  const lists = [[], [], [], []];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = lo + (i + 0.5) * S, z = lo + (j + 0.5) * S, q = (x + landNoise(x * 0.5, z * 0.5) * 5 > ZM ? 1 : 0) + (z + landNoise(z * 0.5, x * 0.5) * 5 > ZM ? 2 : 0), a = j * V + i;
    if (LAND.layout.hole && LAND.layout.hole(x, z)) continue; // R12 hall: the vault is under here
    lists[q].push(a, a + V, a + 1, a + 1, a + V, a + V + 1);
  }
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  base.setIndex(lists.flat());
  base.computeVertexNormals();
  const nor = base.attributes.normal;
  for (let k = 0; k < V * V; k++) {
    const x = pos[k * 3], z = pos[k * 3 + 2], d = landD(x, z), rocky = d > 0 ? styleAt(x, z).rock : 0;
    bl[k * 2 + 1] = clamp((0.86 - nor.getY(k)) * 3.2, 0, 1) * (d > -0.3 ? 0.35 + 0.65 * rocky : 0.4);
  }
  LAND.V = V; LAND.S = S; return { W, V, TH, lava, pos, col, uv, bl, lists, base, nor };
}
function buildTerrain(planet) {
  const { W, V, TH, lava, pos, col, uv, bl, lists, base, nor } = takeAhead('ground', planet, groundData); buildMountains(planet, W);
  for (let q = 0; q < 4; q++) {
    const z = TH[q].z, g = track(new THREE.BufferGeometry()), kind = GROUND_KIND[z.outpost ? TH[nextTo(q)].z.theme : z.theme], use = kind === 'tile' ? 'rock' : kind;
    const M = groundPhoto(use) ? groundPhoto(use).metres : 6, uq = new Float32Array(uv.length);
    for (let k = 0; k < uv.length; k++) uq[k] = uv[k] / M;
    g.setAttribute('position', base.attributes.position); g.setAttribute('normal', nor);
    g.setAttribute('color', TH.colA || (TH.colA = new THREE.BufferAttribute(col, 3))); g.setAttribute('blend', TH.blA || (TH.blA = new THREE.BufferAttribute(bl, 2))); if (lava) g.setAttribute('hot', TH.hotA || (TH.hotA = new THREE.BufferAttribute(lava, 1)));
    g.setAttribute('uv', new THREE.BufferAttribute(uq, 2));
    g.setIndex(lists[q]);
    const c0 = [(q & 1) ? W * 0.75 + 7 : W * 0.25 - 7, (q & 2) ? W * 0.75 + 7 : W * 0.25 - 7];
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c0[0], 3, c0[1]), 80);
    const m = new THREE.Mesh(g, terrainMaterial(use, ROCK_COL[planet.id], false, !!lava));
    m.receiveShadow = true; m.renderOrder = 1;
    m.userData.terrain = true;
    R.world.add(m);
  }
  { // every second point, a little lower, only for the shadow map
    const g = track(new THREE.BufferGeometry()), ix = [], low = pos.slice(); for (let k = 1; k < low.length; k += 3) low[k] -= 0.05 + (1 - nor.array[k]) * 0.45;
    for (let j = 0; j + 2 < V; j += 2) for (let i = 0; i + 2 < V; i += 2) { const a = j * V + i, b = a + 2, c = a + 2 * V, d = c + 2; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) - 0 > 0.35 || landD(pos[a * 3], pos[a * 3 + 2]) > -1.5) ix.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.BufferAttribute(low, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, TERRAIN_DEPTH); m.layers.set(2); m.castShadow = true; m.customDepthMaterial = TERRAIN_DEPTH; m.frustumCulled = false; m.userData.terrain = true; R.world.add(m);
  }
  if (LAND.drop) buildAbyss(planet, W);
  buildCaves(planet);
  if (LAND.layout.ice) buildIce(LAND.layout.ice);
}
const TERRAIN_DEPTH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, shadowSide: THREE.BackSide }); // the side is fixed: this mesh wears it itself, too, and three.js would turn it over at every renewal
TERRAIN_DEPTH.defines = { NO_HILL: '' };

// Terrain height from the mesh's own grid (metres).
function terrainY(x, z) {
  if (LAND.layout.city) return earthTop(x, z);
  const V = LAND.V, u = clamp((x - LAND.lo) / LAND.S, 0, V - 1.001), v = clamp((z - LAND.lo) / LAND.S, 0, V - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * V + i, h = LAND.hgt;
  return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + V] * (1 - a) + h[k + V + 1] * a) * b + deckAt(x, z);
}

function buildMountains(planet, W) {
  const wide = LAND.layout.flat ? 2.6 : 1; // on Kesh they stand far away, and still, as they do from a fast train
  const outside = THEMES[G.zones.find(z => !z.outpost).theme], rnd = seededRandom(planet.id.length * 131), white = planet.id === 'glacius';
  const mg = track(ridgedPeak(planet.id.length)), mpos = mg.attributes.position, mcol = new Float32Array(mpos.count * 3);
  const low = new THREE.Color(shadeHex(outside.ground, -0.45)).lerp(new THREE.Color('#5a544c'), 0.35), rockLow = new THREE.Color(shadeHex(outside.ground, -0.6)).lerp(new THREE.Color('#4a4038'), 0.6);
  const high = new THREE.Color(white ? '#8f9fb6' : shadeHex(outside.ground, 0.1)).lerp(new THREE.Color('#b8ac9a'), white ? 0 : 0.6);
  for (let i = 0; i < mpos.count; i++) {
    const up = mg.attributes.normal.getY(i), t = mpos.getY(i) + 0.5;
    tmpColor.copy(low).lerp(lookC.copy(rockLow), clamp((0.62 - up) * 4, 0, 1)).lerp(high, clamp((t - 0.55) * 2.6 + (up - 0.5), 0, 1) * (white ? 1 : 0.7));
    mcol.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
  }
  mg.setAttribute('color', new THREE.BufferAttribute(mcol, 3));
  const im = new THREE.InstancedMesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 60);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU, s = 18 + rnd() * 26, north = Math.max(0, -Math.sin(a)) ** 3; // low in the north, where the landmark stands
    const sx = s * (0.8 + rnd() * 0.6), sy = s * (0.55 + rnd() * 0.65) * (1 - 0.55 * north), r = (W * 0.72 + Math.max(sx, s) + 14 + rnd() * 34) * wide;
    dummy.position.set(W / 2 + Math.cos(a) * r, wide > 1 ? sy * 0.6 : sy / 2 + 2, W / 2 + Math.sin(a) * r);
    dummy.scale.set(sx * wide, sy * (wide > 1 ? 1.3 : 1), s * wide); dummy.rotation.set(0, rnd() * TAU, 0); dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.frustumCulled = false; im.renderOrder = 1.5;
  R.world.add(im);
}

// Lava far below the paths (Pyra).
function buildAbyss(planet, W) {
  const S = 220, g = track(new THREE.PlaneGeometry(S, S, 1, 1)); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: { T: SC_TIME, fog: { value: new THREE.Color('#5a2214') } }, vertexShader: 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `uniform float T; uniform vec3 fog; varying vec3 vW; ${HZ_NOISE}
      void main() { vec2 p = vW.xz * 0.16; vec2 q = p + 0.7 * vec2(n2(p * 1.3 + T * 0.03), n2(p * 1.3 + 7.0 - T * 0.025));
        float c = n2(q * 1.6 + T * 0.02) * 0.6 + n2(q * 4.1 - T * 0.03) * 0.4, crack = smoothstep(0.13, 0.0, abs(c - 0.5));
        vec3 col = mix(vec3(0.07, 0.02, 0.015), vec3(1.0, 0.3, 0.05), crack) + vec3(1.0, 0.65, 0.2) * pow(crack, 4.0) * 1.3 + vec3(0.5, 0.1, 0.02) * smoothstep(0.45, 0.8, n2(p * 0.5 + T * 0.01));
        gl_FragColor = vec4(mix(col, fog, 1.0 - exp(-distance(vW, cameraPosition) * 0.012)), 1.0);
        #include <encodings_fragment>
      }` });
  const lava = new THREE.Mesh(g, m); lava.position.set(W / 2, -4.6, W / 2); lava.frustumCulled = false; lava.renderOrder = 1.5;
  R.world.add(lava);
}

// A sheet of old ice over the lake: dark, deep, cracked.
function buildIce([x, z, r]) {
  const E = `vec2(${x.toFixed(1)}, ${(z + 0.8).toFixed(1)})`;
  const g = track(new THREE.CircleGeometry(r, 64)); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: '#8fc0d6', roughness: 0.12, metalness: 0.05, envMapIntensity: 1.15, transparent: true });
  m.onBeforeCompile = s => {
    s.uniforms.uLake = LAKE_TIME; s.uniforms.uEye = LAKE_EYE; s.uniforms.uBack = LAKE_BACK;
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vWp; uniform vec4 uLake; uniform vec3 uEye; uniform vec4 uBack; vec3 lakeN; ${HALL_NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      // Glass-clear ice, looked into: every layer below slides against the one above as you walk.
      vec2 q = vWp.xz; vec3 vd = normalize(vWp - cameraPosition); vec2 dn = vd.xz / max(0.42, -vd.y * 0.8 + 0.3); float mid = length(q - vec2(${x.toFixed(1)}, ${z.toFixed(1)})), run = uLake.z;
      // Straight cracks between irregular plates: the distance to the border of the nearest cell.
      vec2 cq = q * 0.2 + (vec2(n2(q * 0.9), n2(q * 0.9 + 5.0)) - 0.5) * 0.16, ci = floor(cq), cfr = fract(cq); float d1 = 9.0, d2 = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), w = o + vec2(h1(ci + o), h1(ci + o + 17.0)) - cfr; float dd = dot(w, w); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
      float gap = sqrt(d2) - sqrt(d1), some = smoothstep(0.35, 0.6, n2(q * 0.16 + 3.0)), line = smoothstep(0.016, 0.003, gap) * some;
      vec2 p1 = q + dn * 0.45, p2 = q + dn * 1.3, p3 = q + dn * 3.2, p4 = q + dn * 6.5;
      float wall = smoothstep(0.10, 0.0, gap) * some * 0.4 + smoothstep(0.6, 0.85, n2(p2 * vec2(0.5, 1.4))) * 0.12; // cracks that go down
      vec2 cell = floor(p1 * 1.3), cf = fract(p1 * 1.3) - 0.5; float pick = h1(cell), disc = smoothstep(0.3 * pick, 0.3 * pick - 0.05, length(cf - (vec2(h1(cell + 3.0), h1(cell + 7.0)) - 0.5) * 0.4)) * step(0.86, pick) * smoothstep(0.55, 0.75, n2(q * 0.3 + 11.0)); // plates of trapped air
      float cur = n2(vec2(p3.x * 0.35 + n2(p3 * 0.2 + run * 0.1) * 3.0, p3.y * 0.35 - run * 0.25)); // the stopped current
      vec3 deep = mix(vec3(0.028, 0.140, 0.185), vec3(0.006, 0.035, 0.065), smoothstep(16.0, 5.0, mid)); deep += vec3(0.03, 0.12, 0.14) * smoothstep(0.55, 0.8, cur);
      // The eye.
      vec2 e = p4 - ${E}; float lid = (1.0 - e.x * e.x / 42.0) * 3.7, open = lid * uLake.w, seen = smoothstep(0.0, 0.5, open - abs(e.y)) * step(abs(e.x), 6.4), brow = smoothstep(0.55, 0.0, abs(abs(e.y) - lid - 0.25)) * step(abs(e.x), 6.4);
      vec2 iv = e - uEye.xy; float ir = length(iv), an = atan(iv.y, iv.x), fib = n2(vec2(an * 11.0, ir * 1.6)) * 0.6 + n2(vec2(an * 27.0, ir * 3.0)) * 0.4, pu = 1.0 + 0.22 * uEye.z;
      vec3 white = vec3(0.34, 0.46, 0.46) * (1.0 - 0.09 * length(e)), gold = mix(vec3(1.0, 0.72, 0.28), vec3(0.42, 0.15, 0.04), smoothstep(1.0, 3.0, ir)) * (0.55 + 0.75 * fib); gold *= 1.0 - 0.6 * smoothstep(2.6, 3.0, ir);
      vec3 eye = mix(white, gold, smoothstep(3.05, 2.9, ir)); eye *= 1.0 - 0.97 * smoothstep(pu + 0.12, pu - 0.05, ir); eye += vec3(0.8, 0.95, 1.0) * smoothstep(0.42, 0.2, length(iv - vec2(-1.0, -1.1))); eye *= smoothstep(-0.2, 1.6, open - abs(e.y));
      vec3 eyeC = mix(vec3(0.0), eye, seen); deep = mix(deep, vec3(0.02, 0.09, 0.11), brow * 0.6);
      float dim = 0.8 - 0.35 * smoothstep(0.4, 0.75, cur) - 0.3 * wall;
      float edge = smoothstep(${(r - 4).toFixed(1)}, ${(r - 0.6).toFixed(1)}, mid + n2(q * 0.8) * 2.4 - 1.2), snow = clamp(edge + smoothstep(0.7, 0.86, n2(q * 0.28 + 2.0) * 0.8 + n2(q * 2.3) * 0.2) * 0.7, 0.0, 1.0);
      // Its shore is no circle: tongues of blown snow lie over it, and between them it runs out under the bank.
      float bank = mid + (n2(q * 0.21 + 7.0) - 0.5) * 7.5 + (n2(q * 0.85) - 0.5) * 2.4 + (n2(vec2(q.x * 0.9 + q.y * 0.35, q.y * 3.1 - q.x * 1.2)) - 0.5) * 1.3; diffuseColor.a = 1.0 - smoothstep(${(r - 2.6).toFixed(1)}, ${(r - 1.5).toFixed(1)}, bank);
      diffuseColor.rgb = mix(deep, eyeC, seen * dim); diffuseColor.rgb += vec3(0.32, 0.5, 0.55) * wall * 0.5 + vec3(0.4, 0.55, 0.6) * disc * 0.35;
      float late = step(0.9, uLake.x), drift = late * smoothstep(0.47, 0.62, n2(q * 0.31 + 9.0) * 0.62 + n2(vec2(q.x * 1.9 + q.y * 0.6, q.y * 0.7)) * 0.38); snow = max(snow, drift); diffuseColor.rgb *= 1.0 - 0.62 * late; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.92, 0.98), clamp(line, 0.0, 1.0) * (0.30 - 0.18 * late)); /* afterwards it is old ice: dull, half under snow */
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.215, 0.255, 0.335) * (1.0 - 0.45 * late) * (0.72 + 0.56 * n2(q * 1.3 + 4.0)) * (0.8 + 0.4 * n2(q * 6.0)), snow);
      vec3 glowIn = (deep * 0.55 + eyeC * seen * dim * 0.5) * (1.0 - snow) * (1.0 - 0.8 * late);
      float iceK = 1.0 - snow; lakeN = vec3(0.0); float wet = 0.0;
      if (uLake.x > 0.9) { // R12: it moves again. Dark water in the middle, slow floes that turn in it, a shelf of old ice round the shore; the keeper pushes a wake before it.
        float t = uLake.z * 0.9, heave = sin(t * 0.52 + 2.6 * n2(q * 0.05)), shore = smoothstep(11.6, 11.0, mid + (n2(q * 0.16 + 3.0) - 0.5) * 5.0 + (n2(q * 0.9) - 0.5) * 1.8 - 0.24 * heave); vec2 fq = q * 0.24 + vec2(t * 0.006, -t * 0.004), fi = floor(fq), ff = fract(fq); float e1 = 9.0, e2 = 9.0, id = 0.0; vec2 fw = vec2(0.0);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)); float h = h1(fi + o); vec2 w = o + 0.5 + 0.34 * vec2(sin(h * 40.0 + t * 0.11), cos(h * 77.0 + t * 0.09)) - ff; float dd = dot(w, w); if (dd < e1) { e2 = e1; e1 = dd; id = h; fw = w; } else if (dd < e2) e2 = dd; }
        float gap = sqrt(e2) - sqrt(e1) + (n2(q * 1.7) - 0.5) * 0.10, floe = smoothstep(0.24, 0.27, gap) * step(0.50, id), rimF = floe * smoothstep(0.40, 0.27, gap), hB = fract(id * 91.7), tilt = smoothstep(0.35, 0.75, hB); vec2 lean = vec2(cos(id * 61.0), sin(id * 61.0)); float low = dot(-fw, lean) + (n2(q * 1.3) - 0.5) * 0.12, under = tilt * smoothstep(0.10, 0.30, low); /* some lie askew: one side under water */ wet = shore * (1.0 - floe * (1.0 - under));
        vec2 wk = q - uBack.xy; float wl = length(wk), ring = sin(wl * 2.6 - t * 2.4) * exp(-wl * 0.20) * uBack.z; vec2 e = vec2(0.12, 0.0); vec2 wp = q * 1.1 + vec2(t * 0.22, t * 0.13); float h0 = n2(wp) + 0.5 * n2(wp * 2.7 - t * 0.3);
        vec2 slope = vec2(n2(wp + e.xy) + 0.5 * n2((wp + e.xy) * 2.7 - t * 0.3) - h0, n2(wp + e.yx) + 0.5 * n2((wp + e.yx) * 2.7 - t * 0.3) - h0) * 1.1 + wk / max(wl, 0.5) * ring * 0.16; slope += vec2(0.83, 0.56) * cos(dot(q, vec2(0.83, 0.56)) * 0.62 - t * 0.85) * 0.055 + vec2(-0.45, 0.89) * cos(dot(q, vec2(-0.45, 0.89)) * 0.41 - t * 0.6) * 0.05; lakeN = vec3(slope.x, 0.0, slope.y) * wet - vec3(lean.x, 0.0, lean.y) * floe * tilt * 0.30 * (1.0 + 0.10 * sin(t * 0.8 + id * 30.0)); // the slow swell: it breathes
        vec3 water = vec3(0.004, 0.013, 0.019) + vec3(0.02, 0.07, 0.08) * smoothstep(0.5, 1.2, h0) * 0.25, cake = mix(vec3(0.10, 0.14, 0.18), vec3(0.20, 0.245, 0.30), n2(q * 2.1)) * (0.55 + 0.45 * id); float dirty = step(0.34, fract(id * 37.3)), soil = n2(q * 0.9 + id * 50.0) * 0.6 + n2(q * vec2(3.1, 4.3)) * 0.4; cake = mix(cake, mix(vec3(0.022, 0.024, 0.025), vec3(0.058, 0.062, 0.064), n2(q * 5.0)), dirty * (0.35 + 0.65 * smoothstep(0.30, 0.66, soil))); /* ash, soot and lake mud: two of three are dirty */ cake *= 1.0 + 0.5 * tilt * clamp(-low * 2.4, -0.7, 0.8); cake = mix(cake, vec3(0.05, 0.16, 0.19), rimF * (0.8 - 0.35 * dirty)); cake = mix(cake, water + vec3(0.010, 0.045, 0.055), under);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(water, cake, floe), shore); glowIn *= 1.0 - shore; iceK = mix(iceK, 1.0 - floe, shore); line *= 1.0 - shore; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.10, 0.12), 0.7 * smoothstep(0.5, 0.0, abs(shore - 0.5)) * step(0.02, shore) * step(shore, 0.98));
      }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.85, 0.07 + 0.4 * clamp(line, 0.0, 1.0), iceK);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glowIn; if (dot(lakeN, lakeN) > 0.0) normal = normalize(normal - (viewMatrix * vec4(lakeN, 0.0)).xyz);');
  };
  const ice = new THREE.Mesh(g, m); ice.position.set(x, 0.055, z); ice.receiveShadow = true; ice.renderOrder = -1;
  R.world.add(ice);
}

// Rock roofs over the cave paths. Hidden in the high views, so you never lose sight of the hero.
function buildCaves(planet) {
  R.roof = null;
  if (!LAND.caves.length) return;
  R.roof = new THREE.Group();
  for (const cv of LAND.caves) {
    const xs = cv.slice(1).filter((_, i) => i % 2 === 0), zs = cv.slice(1).filter((_, i) => i % 2), pad = cv[0] + 3.4, s = 0.45;
    const x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad, nx = Math.ceil((Math.max(...xs) + pad - x0) / s), nz = Math.ceil((Math.max(...zs) + pad - z0) / s);
    const dist2 = (x, z) => { let m = 99; for (let i = 0; i + 1 < xs.length; i++) m = Math.min(m, segDist(x, z, xs[i], zs[i], xs[i + 1], zs[i + 1])); return m; };
    const pos = [], col = [], bl = [], idx = [], id = new Map();
    const vert = (i, j, top) => {
      const key = (j * (nx + 1) + i) * 2 + top;
      if (id.has(key)) return id.get(key);
      const x = x0 + i * s, z = z0 + j * s, e = pad - dist2(x, z), th = sstep(-0.2, 1.8, e), n = landNoise(x * 1.6, z * 1.6), base = hillAt(x, z);
      const y = top ? base + 3.5 + 3.6 * th + n * 0.5 : base + 3.3 + (1 - th) * 0.5 + n * 0.35 - 0.7 * sstep(cv[0] * 0.5, cv[0] + 0.6, dist2(x, z));
      pos.push(x + n * 0.2, y, z + landNoise(z, x) * 0.2);
      const k = top ? 0.85 : 0.34; col.push(k, k, k); bl.push(0, top && th > 0.8 && planet.id === 'glacius' ? 0 : 1);
      id.set(key, pos.length / 3 - 1);
      return pos.length / 3 - 1;
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (dist2(x0 + (i + 0.5) * s, z0 + (j + 0.5) * s) > pad) continue;
      for (const t of [0, 1]) { const a = vert(i, j, t), b = vert(i + 1, j, t), c = vert(i, j + 1, t), d = vert(i + 1, j + 1, t); if (t) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('blend', new THREE.Float32BufferAttribute(bl, 2));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => i % 3 === 1 ? [] : [v / 6]), 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, terrainMaterial(planet.id === 'glacius' ? 'snow' : 'rock', ROCK_COL[planet.id], true));
    m.castShadow = m.receiveShadow = true; m.customDepthMaterial = TERRAIN_DEPTH_2;
    R.roof.add(m);
    // Something faintly alive in the dark.
    const rnd = seededRandom(Math.round(xs[0] * 7)), tint = planet.id === 'glacius' ? '#7fdcff' : '#ffb45e';
    for (let i = 0; i < 9; i++) {
      const k = Math.floor(rnd() * (xs.length - 1)), t = rnd(), a = Math.atan2(zs[k + 1] - zs[k], xs[k + 1] - xs[k]) + (rnd() < 0.5 ? 1 : -1) * 1.57, w = cv[0] * (0.75 + rnd() * 0.15), x = xs[k] + (xs[k + 1] - xs[k]) * t + Math.cos(a) * w, z = zs[k] + (zs[k + 1] - zs[k]) * t + Math.sin(a) * w;
      const cr = new THREE.Mesh(geo('cave-shard', () => new THREE.ConeGeometry(0.09, 0.55, 5)), mat(tint, { basic: true })); cr.position.set(x, 0.15 + rnd() * 0.2, z); cr.rotation.set(rnd() - 0.5, 0, rnd() - 0.5); cr.scale.setScalar(0.6 + rnd() * 0.9); R.roof.add(cr);
      if (i % 3 === 0) R.roof.add(glow(tint, 2.4, x, 0.5, z, null, 0.35));
    }
  }
  R.world.add(R.roof);
}
const TERRAIN_DEPTH_2 = TERRAIN_DEPTH.clone(); TERRAIN_DEPTH_2.defines = { NO_HILL: '' }; TERRAIN_DEPTH_2.side = THREE.DoubleSide;

// ---------- Scenery, only what can be seen ----------
// Each kind has one instanced mesh per part. As the camera moves they are refilled with what is near, or in view.

const CRAG_COL = { haven: '#77705f', verdant: '#4a5248', kesh: '#8a5a3a', nocturne: '#6e6a64', pyra: '#2d2a30' };
// On Pyra every stone is black basalt: the same models, much darker.
const ASHEN = { pyra: { tent: 0.24, rock: 0.3, pebbles: 0.07, pillar: 0.2, skull: 0.2, rune_stone: 0.3, wreck: 0.4, void_spire: 0.36, barrier: 0.34, hex_crate: 0.4, crate: 0.4, barrel: 0.45, antenna: 0.5, neon_lamp: 0.6, solar_panel: 0.5 }, haven: { pillar: 0.42, arch: 0.42, rune_stone: 0.6, pebbles: 0.55, hex_crate: 0.5, solar_panel: 0.6, scrap_pile: 0.6, wreck: 0.6, barrel: 0.6 }, kesh: { pillar: 0.6, arch: 0.6, obelisk: 0.6, rune_stone: 0.6, pebbles: 0.7, tent: 0.55, cactus: 0.55 }, glacius: { pebbles: 0.5, ice_crystal: 1 }, nocturne: { pebbles: 0.4, skull: 0.6 } };
function ashen(m, kind) { const p = planetOfDecor(), k = ASHEN[p] && ASHEN[p][p === 'pyra' ? kind.replace(/_(haven|glacius|verdant|kesh|nocturne|pyra)$/, '') : kind.split('_' + p)[0]]; if (!k || k === 1 || !m.color) return m; const made = m._ash || (m._ash = {}); if (!made[k]) { const c = made[k] = m.clone(); c.color.multiplyScalar(m.isMeshBasicMaterial && p !== 'pyra' ? k * 0.22 : k); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; if (p === 'haven' && m.isMeshBasicMaterial && /pillar|arch|rune/.test(kind)) sleepingLight(c); } return made[k]; }
const planetOfDecor = () => G.planet && G.planet.id;
const DECOR_FAR = { crag: 110, fern: 18, flower: 26, mushroom_small: 26, pebbles: 24, bush: 46, skull: 30, reeds: 34, crystal: 60, rock: 95 };
function buildDecor() {
  applyScenery(); plantFlora();
  if (!DECOR_DEFS.pebbles) DECOR_DEFS.pebbles = { collide: 0, shadow: false, parts: [{ geometry: THREE.BufferGeometryUtils.mergeBufferGeometries([[0, 0, 0.13], [0.3, 0.16, 0.07], [-0.24, 0.22, 0.09], [0.12, -0.3, 0.06]].map(([x, z, s], i) => { const g = lumpy(s, 0.3, 40 + i, 1); return (g.index ? g.toNonIndexed() : g.clone()).scale(1, 0.62, 1).translate(x, s * 0.3, z); })), material: mat('#8f897e', { rough: 0.95 }) }] };
  DECOR_DEFS.crag = { collide: 0, tall: false, parts: DECOR_DEFS.rock.parts.map(p => ({ ...p, material: Object.assign(p.material.clone(), { color: planetOfDecor() === 'glacius' ? new THREE.Color().setRGB(0.30, 0.38, 0.52) : new THREE.Color(CRAG_COL[planetOfDecor()] || '#a89a88') }) })) };
  // Far rocks use the light sculpted version of the scan.
  if (DECOR_DEFS.rock.scanned && !DECOR_DEFS.rock_far) DECOR_DEFS.rock_far = { shadow: false, parts: [{ geometry: lumpy(0.62, 0.34, 14).clone().scale(1, 0.62, 1).translate(0, 0.24, 0), material: mat('#7c766c', { rough: 0.95, tex: 'stone' }).clone() }] };
  if (DECOR_DEFS.rock_far) DECOR_DEFS.rock_far.parts[0].material.color.set({ haven: '#4d4b44', glacius: '#3c4a5e', verdant: '#434a3c', kesh: '#6a4a34', nocturne: '#494745', pyra: '#2f2b31' }[planetOfDecor()] || '#7c766c');
  R.decorHv = SCENERY.version;
  for (const d of R.decor || []) for (const m of d.ims) { R.world.remove(m); m.dispose(); }
  R.decor = [];
  const by = {};
  for (const z of G.zones) for (const d of z.decorItems) { const k = woodKind(kitKind(d.kind, d.x, d.y)); (by[k] = by[k] || []).push(d); }
  if (by.rock && DECOR_DEFS.rock_far) by.rock_far = by.rock;
  treeKinds(by);
  for (const kind in by) {
    const def = DECOR_DEFS[kind], items = by[kind], n = items.length, far = kind === 'rock' && DECOR_DEFS.rock_far ? 14 : kind === 'rock_far' ? 95 : DECOR_FAR[kind] || 85;
    const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3);
    items.forEach((d, i) => {
      dummy.position.set(d.x / PX, d.h || 0, d.y / PX); dummy.rotation.set(d.lean || 0, d.rot, 0); dummy.scale.setScalar(d.size); dummy.updateMatrix();
      dummy.matrix.toArray(mats, i * 16); tmpColor.set(d.color || '#ffffff').toArray(cols, i * 3);
    });
    if (def.slim !== def.parts) def.slim = def.parts = fewerParts(def.parts);
    const ims = def.parts.map(p => {
      const M = ashen(p.material, kind); if (def.tall || def.shadow !== false) patchOccluder(M);
      const im = new THREE.InstancedMesh(p.geometry, M, n);
      if (p.inst) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      im.castShadow = def.shadow !== false && !p.material.isMeshBasicMaterial;
      im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false;
      R.world.add(im);
      return im;
    });
    R.decor.push({ kind, items, mats, cols, ims, far, min: kind === 'rock_far' ? 14 : DECOR_MIN[kind] || 0, tall: !!def.tall });
  }
  LAND.seenFrom = null; CLEARED.forEach(clearOut);
}
// Two small scenes were lit while nothing rigid threw a shadow, and the shadows took the picture away from them: the stair of the root (js/root.js) and the stair of glass (js/glass.js). There only who has bones throws one, as before.
function bonesCast(scene) { scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) o.castShadow = false; }); }
// While the picture of the shadows is drawn (js/light.js) every list of scenery ends after its near part: cliffs a hundred metres away were a quarter of a million triangles for nothing.
function decorShade(on) { for (const d of R.decor || []) for (const im of d.ims) if (im.castShadow) { if (on) { im.userData.all = im.count; im.count = Math.min(im.count, d.close || 0); } else if (im.userData.all !== undefined) { im.count = im.userData.all; im.userData.all = undefined; } } }
function streamDecor() {
  if (!R.decor) return;
  const c = R.camera, e = c.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, cx = c.position.x, cz = c.position.z, s = LAND.seenFrom;
  const steep = fl < 0.55; // looking down from above: no view cone
  if (s && Math.hypot(cx - s[0], cz - s[1]) < 1 && (fx * s[2] + fz * s[3]) / (fl * s[4]) > 0.996) return;
  LAND.seenFrom = [cx, cz, fx, fz, fl];
  const q = LEAF.uTreeFar.value = gfxLevel().far * (DV.sub ? 0.3 : 1), cone = Math.cos(Math.min(1.35, (c.fov * Math.PI / 360) * c.aspect + 0.35));
  // Where the light comes from, on the ground, and how far the box of the shadows reaches to the side and along it (a little more: the list is only made anew after a metre).
  const S = R.sun, T = S.target.position, wide = S.shadow.camera.right + 5; let sx = S.position.x - T.x, sz = S.position.z - T.z; const flat = Math.hypot(sx, sz) || 1, long = Math.min(48, wide * 60 / Math.max(8, S.position.y - T.y) + 6); sx /= flat; sz /= flat; const behind = sx * fx + sz * fz < -0.1 * fl; // the sun is behind the lens: what stands there throws its shadow into the picture
  for (const d of R.decor) {
    let n = 0, m = 0; // m: how many of them stand near enough to throw a shadow into the box of the sun; those come first in the list
    const far2 = (d.far * q) ** 2, min2 = (d.min * (DECOR_MIN[d.kind] ? q : 1)) ** 2;
    for (let i = 0; i < d.items.length; i++) {
      const dx = d.mats[i * 16 + 12] - cx, dz = d.mats[i * 16 + 14] - cz, r2 = dx * dx + dz * dz;
      if (r2 > far2 || r2 < min2) continue;
      const ex = d.mats[i * 16 + 12] - T.x, ez = d.mats[i * 16 + 14] - T.z, close = Math.abs(ex * sz - ez * sx) < wide && Math.abs(ex * sx + ez * sz) < long;
      if (r2 > (d.tall ? 200 : 40) && !(d.tall && close && behind) && !steep && (dx * fx + dz * fz) / (Math.sqrt(r2) * fl) < cone) continue;
      const to = close ? m : n;
      for (const im of d.ims) {
        const a = im.instanceMatrix.array, o = to * 16, p = i * 16, ca = im.instanceColor && im.instanceColor.array;
        if (to < n) { a.copyWithin(n * 16, o, o + 16); if (ca) ca.copyWithin(n * 3, to * 3, to * 3 + 3); }
        for (let k = 0; k < 16; k++) a[o + k] = d.mats[p + k];
        if (ca) { ca[to * 3] = d.cols[i * 3]; ca[to * 3 + 1] = d.cols[i * 3 + 1]; ca[to * 3 + 2] = d.cols[i * 3 + 2]; }
      }
      n++; if (close) m++;
    }
    d.close = m;
    for (const im of d.ims) { im.count = n; im.visible = n > 0; if (!n) continue; im.instanceMatrix.updateRange.count = n * 16; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) { im.instanceColor.updateRange.count = n * 3; im.instanceColor.needsUpdate = true; } }
  }
}

// For a film: nothing tall may stand within r metres of the given places [x, z, r]. Call the answer to put it all back.
const CLEARED = []; // what is out of the way now: { spots, was }
function clearOut(c) {
  c.was = []; for (const d of R.decor || []) if (d.tall || /bush|crag|rock|fern|reeds/.test(d.kind)) for (let i = 0; i < d.items.length; i++) { const o = i * 16; if (d.mats[o + 13] > -300 && c.spots.some(q => Math.hypot(d.mats[o + 12] - q[0], d.mats[o + 14] - q[1]) < q[2])) { c.was.push([d.mats, o + 13, d.mats[o + 13]]); d.mats[o + 13] -= 600; } }
  LAND.seenFrom = null;
}
function filmClears(spots) {
  const c = { spots, was: [] }; CLEARED.push(c); clearOut(c);
  return () => { const i = CLEARED.indexOf(c); if (i >= 0) CLEARED.splice(i, 1); for (const [m, k, y] of c.was) m[k] = y; c.was.length = 0; LAND.seenFrom = null; };
}

// ---------- Grass that follows you ----------
// One square of tufts wraps around the camera; a picture of the land says where grass grows, its colour and height.

const GRASS_TILE = 40;
const hasGrass = () => !LAND.layout.flat && G.zones.some(z => GRASS_THEMES[z.theme] && !z.outpost);
function grassData() {
  const N = 384, lo = LAND.lo, S = (WORLD.width / PX - 2 * lo) / N, px = new Uint8Array(N * N * 4), hg = new Uint16Array(N * N), hy = new Float32Array(N * N), c = new THREE.Color(), t = new THREE.Color();
  const TH = [0, 1, 2, 3].map(i => { const z = G.zones.find(q => q.row * 2 + q.col === i), nb = G.zones.find(q => q.row * 2 + q.col === nextTo(i)); return GRASS_THEMES[z.outpost ? nb.theme : z.theme] || null; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = lo + (i + 0.5) * S, z = lo + (j + 0.5) * S, k = j * N + i, q = (x + landNoise(x * 0.5, z * 0.5) * 5 > ZM ? 1 : 0) + (z + landNoise(z * 0.5, x * 0.5) * 5 > ZM ? 2 : 0), th = TH[q];
    hy[k] = terrainY(x, z); hg[k] = THREE.DataUtils.toHalfFloat(hy[k] - hillAt(x, z));
    if (!th) continue;
    const d = landD(x, z), n = landNoise(x * 0.9, z * 0.9), tr = LAND.trailNear(x, z), wall = d > 0 ? styleAt(x, z) : null;
    let a = th.density * clamp(0.7 + n * 0.75, 0, 1) * sstep(0.7, 2.0, tr + n * 0.5);
    if (th.clump) a = th.density * sstep(th.clump, th.clump + 0.3, 0.5 + 0.5 * landNoise(x * 1.5 + 9, z * 1.5) + 0.22 * landNoise(x * 0.12, z * 0.12 + 5)) * sstep(0.7, 2.0, tr);
    else if (d < 0) a = Math.max(a, th.density * 0.9 * sstep(1.6, 0.3, -d)); // long at the foot of the walls
    if (wall) a *= 1 - wall.rock * sstep(0, 0.6, d);
    if (waterDepthAt(x * PX, z * PX) > 0 || caveDist(x, z) < 0.8) a = 0;
    c.set(th.tip).lerp(t.set(th.base), 0.3 + 0.25 * n).offsetHSL(n * 0.025, -0.05, n * 0.05);
    const dry = clamp(0.5 + 0.9 * landNoise(x * 0.13 + 40, z * 0.13), 0, 1) * 0.35; // drier patches in the meadow
    px[k * 4] = c.r * (th.clump ? 150 : 116) * (1 + dry); px[k * 4 + 1] = c.g * (th.clump ? 146 : 158); px[k * 4 + 2] = c.b * 134 * (1 - dry * 0.4); px[k * 4 + 3] = clamp(a, 0, 1) * 255;
  }
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i, st = Math.hypot(hy[k + 1] - hy[k - 1], hy[k + N] - hy[k - N]) / (2 * S); if (st > 0.4) px[k * 4 + 3] *= 1 - 0.95 * sstep(0.4, 0.8, st); } // thin on steep ground
  for (const z of G.zones) for (const o of z.colliders) { // none under scenery
    const r = o.r / PX + 0.1, ci = Math.round((o.x / PX - lo) / S), cj = Math.round((o.y / PX - lo) / S), w = Math.ceil(r / S);
    for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) if (Math.hypot(i, j) * S < r) { const k = (cj + j) * N + ci + i; if (px[k * 4 + 3] !== undefined) px[k * 4 + 3] = 0; }
  }
  return { N, lo, S, px, hg };
}
function buildGrass() {
  R.grass = null; if (!hasGrass()) return; const { N, lo, S, px, hg } = takeAhead('grass', G.planet, grassData);
  const mask = track(new THREE.DataTexture(px, N, N)), ht = track(new THREE.DataTexture(hg, N, N, THREE.RedFormat, THREE.HalfFloatType));
  for (const x of [mask, ht]) { x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true; }
  GRASS.uniforms.uMask.value = mask; GRASS.uniforms.uHt.value = ht; GRASS.uniforms.uSpan.value.set(lo, N * S);
  // Tufts sorted into cells of 4 m, so that only the cells in view are sent to the card.
  const C = GRASS_TILE / GRASS_CELL, per = 280, rnd = seededRandom(4242), tufts = new Float32Array(C * C * per * 4);
  for (let c = 0; c < C * C; c++) for (let i = 0; i < per; i++) {
    const s = 0.55 + rnd() * 0.75; tufts.set([((c % C) + rnd()) * GRASS_CELL, (Math.floor(c / C) + rnd()) * GRASS_CELL, rnd() * TAU, s], (c * per + i) * 4);
  }
  const make = (g0, most) => {
    const g = track(new THREE.InstancedBufferGeometry()), a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]);
    a.setUsage(THREE.DynamicDrawUsage); g.setIndex(g0.index); g.setAttribute('tuft', a); g.instanceCount = 0;
    const m = new THREE.Mesh(g, grassMaterial()); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 0.5; R.world.add(m);
    return m;
  };
  R.grass = { C, per, tufts, near: make(grassGeometry(true), 60 * per), far: make(grassGeometry(false), C * C * per) };
  GRASS.key = '';
}
const GRASS_CELL = 4;
function streamGrass(bx, bz) {
  const F = R.grass; if (!F) return;
  const c = R.camera, e = c.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, cx = c.position.x, cz = c.position.z, k = GRASS.key;
  if (k && Math.hypot(bx - k[0], bz - k[1]) < 0.8 && Math.hypot(cx - k[4], cz - k[5]) < 0.8 && fx * k[2] + fz * k[3] > 0.9985) return;
  GRASS.key = [bx, bz, fx, fz, cx, cz];
  const L = gfxLevel(), T = GRASS_TILE, H = GRASS_CELL / 2, near = F.near.geometry, far = F.far.geometry, na = near.attributes.tuft, fa = far.attributes.tuft, take = Math.round(F.per * L.grass);
  const steep = l < 0.55, half = Math.min(1.4, Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) + 0.08), split = (8.5 * L.near) ** 2, most = na.array.length;
  let n = 0, f = 0;
  for (let i = 0; i < F.C * F.C; i++) {
    const x0 = (i % F.C) * GRASS_CELL + H, z0 = Math.floor(i / F.C) * GRASS_CELL + H, ox = Math.floor((bx - x0) / T + 0.5) * T, oz = Math.floor((bz - z0) / T + 0.5) * T;
    const x = x0 + ox, z = z0 + oz, dx = x - cx, dz = z - cz, r2 = dx * dx + dz * dz, r = Math.sqrt(r2);
    if (Math.hypot(x - bx, z - bz) > T * 0.45 + 3.7) continue;
    if (!steep && r > 4.5 && Math.acos(clamp((dx * fx + dz * fz) / r, -1, 1)) > half + Math.asin(Math.min(1, 3.4 / r))) continue;
    const close = r2 < split && n + take * 4 <= most, out = close ? na.array : fa.array, src = F.tufts;
    let o = close ? n : f;
    for (let q = i * F.per * 4, end = q + take * 4; q < end; q += 4) { out[o++] = src[q] + ox; out[o++] = src[q + 1] + oz; out[o++] = src[q + 2]; out[o++] = src[q + 3]; }
    if (close) n = o; else f = o;
  }
  for (const [m, a, v] of [[F.near, na, n], [F.far, fa, f]]) { m.geometry.instanceCount = v / 4; m.visible = v > 0; a.updateRange.count = v; a.needsUpdate = v > 0; }
}
const GRASS_VERT = `
  vec2 wr = tuft.xy; float cs = cos(tuft.z), sn = sin(tuft.z), wide = 1.2 + tuft.w * 0.8;
  #ifdef LITE
    wide *= 0.45; // LIGHT: a third of the tufts, so each is narrower and stands up, or it lies there like a broken branch; the ground between them has their colour (js/light.js)
  #endif
  vec2 guv = (wr - uSpan.x) / uSpan.y;
  vec4 mk = texture2D(uMask, guv);
  float grow = smoothstep(0.08, 0.5, mk.a) * (0.45 + 0.75 * mk.a) * (1.0 - smoothstep(${(GRASS_TILE * 0.34).toFixed(1)}, ${(GRASS_TILE * 0.45).toFixed(1)}, distance(wr, uCam))) * smoothstep(0.7, 2.6, distance(wr, cameraPosition.xz)); // none right in front of the lens
  #ifdef FOG_EXP2
  if (uBare.w > 0.0) { float bd = distance(wr, uBare.xy), bk = uBare.w * (1.0 - smoothstep(uBare.z * 0.55, uBare.z * 1.0, bd)) * (uPainted > 0.0 ? smoothstep(uPainted - 1.6, uPainted + 0.2, bd) : 1.0); grow *= 1.0 - bk * step(0.16, fract(tuft.w * 53.7)) * 0.97; } // the bare grove: one tuft in six is left
  if (uFew > 0.0) grow *= (1.0 - uFew * smoothstep(3.0, 9.0, distance(wr, uPlayer))) * step(uFew * 0.62, fract(tuft.w * 91.3)); // painted: a few strokes round your feet, the rest of the meadow is one wash
  #endif
  for (int i = 0; i < 4; i++) if (uLie[i].z > 0.0) grow *= 1.0 - 0.86 * uLie[i].z * (1.0 - smoothstep(0.34, 0.80, distance(wr, uLie[i].xy))); // pressed flat round whatever has fallen here
  #ifdef LITE
    grow *= 1.3;
  #endif
  vec3 gw = vec3(wr.x + (transformed.x * cs + transformed.z * sn) * wide, transformed.y * (0.13 + tuft.w * 0.3) * grow, wr.y + (transformed.z * cs - transformed.x * sn) * wide);
  gw.xz = mix(wr, gw.xz, step(0.01, grow));
  float hh = position.y * position.y * grow;
  float sway = sin(uTime * 1.7 + gw.x * 0.31 + gw.z * 0.23) * 0.6 + sin(uTime * 3.3 + gw.x * 1.1 + gw.z * 0.7) * 0.25;
  gw.x += sway * 0.1 * hh * uWind;
  gw.z += sway * 0.05 * hh * uWind;
  vec2 away = gw.xz - uPlayer;
  float dd = length(away), push = (1.0 - smoothstep(0.15, 1.0, dd)) * position.y * 0.32;
  gw.xz += (away / max(dd, 0.001)) * push;
  gw.y -= push * 0.45 * grow;
  gw.y += texture2D(uHt, guv).r + hillY(gw.xz);
  vColor *= mk.rgb * (0.82 + 0.36 * fract(tuft.z * 7.13));
  #ifdef LITE
    vColor *= 0.8; // LIGHT: quieter, since fewer
  #endif
  vec4 mvPosition = viewMatrix * vec4(gw, 1.0);
  gl_Position = projectionMatrix * mvPosition;`;

// ---------- Settlements ----------

function buildHouses(planet) {
  const z = outpostOf(planet.id), H = homeOf(planet.id);
  R.hub.rotation.y = H.hub[2];
  const mats = [], tmpV = new THREE.Vector3();
  for (const [x, y, s, a] of H.houses) {
    const m = sculptedProp('hub_' + planet.id, 4);
    m.position.set(z.cx / PX + x, 0, z.cy / PX + y); m.scale.multiplyScalar(s); m.rotation.y = a;
    R.world.add(m); m.updateMatrix(); mats.push(m.matrix.clone());
  }
  for (const [geometry, material, shade] of hubParts(planet.id)) {
    const im = new THREE.InstancedMesh(geometry, material, mats.length); im.receiveShadow = !material.isMeshBasicMaterial; im.frustumCulled = false; if (shade) { im.castShadow = true; im.layers.set(2); }
    mats.forEach((q, i) => im.setMatrixAt(i, q.clone().scale(tmpV.setScalar(0.25))));
    R.world.add(im);
  }
  if (planet.id === 'haven') hearthLight(mats); // js/mood.js
}

// ---------- Wings ----------
// A flock that circles high above you: birds on Haven, bats over Nocturne, kites on Kesh and Pyra. One draw call.

const FLOCKS = { haven: ['#3b2a44', 24, 1.15], glacius: ['#28344a', 15, 1.2], verdant: ['#2b2616', 27, 1.05], kesh: ['#38261b', 12, 2], nocturne: ['#0d0716', 30, 1.05], pyra: ['#1c0b0a', 12, 1.9] };
function buildFlock(planet) {
  const [color, n, size] = FLOCKS[planet.id] || FLOCKS.haven, g = track(new THREE.BufferGeometry()), rnd = seededRandom(planet.id.length * 19 + 5);
  // Body, two inner wings, two outer wings; x across, z back.
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.34, 0.05, 0, 0.1, -0.05, 0, 0.1, -0.05, 0, 0.1, 0.05, 0, 0.1, 0, 0, 0.32,
    0.03, 0, -0.13, 0.42, 0, -0.16, 0.03, 0, 0.12, 0.42, 0, -0.16, 0.4, 0, 0.06, 0.03, 0, 0.12, 0.42, 0, -0.16, 0.92, 0, 0.08, 0.4, 0, 0.06,
    -0.03, 0, -0.13, -0.03, 0, 0.12, -0.42, 0, -0.16, -0.42, 0, -0.16, -0.03, 0, 0.12, -0.4, 0, 0.06, -0.42, 0, -0.16, -0.4, 0, 0.06, -0.92, 0, 0.08], 3));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { T: SC_TIME, uC: { value: new THREE.Color(color) }, uFog: { value: R.scene.fog.color }, uMid: { value: new THREE.Vector2() } },
    vertexShader: `attribute vec4 fly; uniform float T; uniform vec2 uMid; varying float vD, vS;
      void main() {
        float a = fly.x + T * fly.z * 0.16, r = fly.y, beat = sin(T * (7.0 + fly.w * 3.0) + fly.x * 9.0) * smoothstep(-0.5, 0.4, sin(T * 0.5 + fly.x * 5.0));
        vec3 p = position * ${size.toFixed(2)}; float w = abs(position.x);
        p.y += (beat * 0.55 * w + 0.12 * w) * ${size.toFixed(2)};
        vec2 dir = vec2(-sin(a), cos(a)) * sign(fly.z), right = vec2(dir.y, -dir.x);
        p.y += p.x * 0.35 * sign(fly.z); // leaning into the turn
        vec3 c = vec3(uMid.x + cos(a) * r, 13.0 + fly.w * 9.0 + sin(T * 0.4 + fly.x * 3.0) * 1.6, uMid.y + sin(a) * r * 0.8);
        c.xz += right * p.x - dir * p.z; c.y += p.y;
        vS = 0.75 + 0.35 * beat * sign(position.x); vec4 mv = viewMatrix * vec4(c, 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uC, uFog; varying float vD, vS; void main() { gl_FragColor = vec4(mix(uC * vS * 0.8, uFog, 1.0 - exp(-vD * 0.011)), 1.0);
      #include <encodings_fragment>
      }` });
  const im = new THREE.InstancedMesh(g, m, n), fly = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const band = i % 3; fly.set([band * 2.1 + rnd() * 1.5, 20 + band * 9 + rnd() * 7, (band === 1 ? -1 : 1) * (0.8 + rnd() * 0.12), rnd()], i * 4); im.setMatrixAt(i, dummy.matrix); }
  g.setAttribute('fly', new THREE.InstancedBufferAttribute(fly, 4));
  im.frustumCulled = false; R.flock = im; R.world.add(im);
}

// ---------- Per frame ----------

function updateLand() {
  const live = R.ldt || 0; // js/live.js: the match and the games of the children count, so they get the step of the rules
  updateCity(live); viewAnomaly(live); viewBuddy(live); viewEvening(live); viewRelics(live); viewGate(live); viewPedestals(live); viewDragon(live); viewMatch(R.dt || 0); viewDive(live); viewKiln(live); viewChapter(live); viewRider(); viewCars(live); if (LAND.layout.city) viewEarth(live); viewChair(); viewWalk(live); viewFifth(); viewPage(); viewConvoy();
  const hi = lookMode() || R.cam.mode === 'action' || G.cine || G.kart;
  if (R.roof) R.roof.visible = !!hi;
  if (R.grass && DV.sub) { R.grass.near.visible = R.grass.far.visible = false; GRASS.key = ''; } // none of it can be seen from under water
  else if (R.grass) {
    // The patch leans the way you look, so little of it is behind you.
    const e = R.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, k = G.cine || lookMode() ? 10 : 0;
    const bx = k ? R.camera.position.x : G.player.x / PX, bz = k ? R.camera.position.z : G.player.y / PX;
    GRASS.uniforms.uCam.value.set(bx - e[8] / l * k, bz - e[10] / l * k);
    streamGrass(bx - e[8] / l * k, bz - e[10] / l * k);
  }
  streamDecor();
  if (R.flock) { // it drifts after you, slowly
    const q = R.flock.material.uniforms.uMid.value, k = Math.min(1, (R.realDt || 0) * 0.08), fx = G.player.x / PX, fz = G.player.y / PX - 14;
    if (Math.hypot(q.x - fx, q.y - fz) > 60) q.set(fx, fz); else { q.x += (fx - q.x) * k; q.y += (fz - q.y) * k; }
  }
  // Under a roof the sky's light fades and yours grows.
  const p = G.player, dark = R.roof ? 1 - sstep(-1.2, 1.5, caveDist(p.x / PX, p.y / PX)) : 0;
  LAND.dark = (LAND.dark || 0) + (dark - (LAND.dark || 0)) * Math.min(1, (R.realDt || 0.016) * 3);
  R.hemi.intensity *= 1 - 0.62 * LAND.dark;
  if (R.rim) R.rim.intensity *= 1 - 0.75 * LAND.dark;
  R.lantern.intensity = Math.max(R.lantern.intensity, 1.3 * LAND.dark, firstPerson() ? 0.55 : 0);
  R.lantern.position.y += hillAt(p.x / PX, p.y / PX); viewKilnLight(); viewAriaLight(live); viewEntryLight();
}
