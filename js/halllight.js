// The light of the Hall of Old Things. Its lamps are numbers, not lights of three.js: every built-in material asks the few lamps
// nearest to a point (they hang in rows, so the nearest ones are known), and answers with a real highlight. That is what lays them
// on the black floor as streaks. The sky's own light is dimmed under the roof, and the wave behind the glass wall lights the nave cold.
//   HALL_U.l   every lamp there is: x, y, z, how strongly it burns now (hallTable)
//   HALL_U.p   how bright each part's lamps are: nave, gallery, lamps, wave | porch, vault, terrace, all of it
//   HALL_U.r   the ripple: how far it has run from the stair (metres), how far they are back from the door (metres), the aurora over the roof (0..1), seconds
//   HALL_U.m, HALL_U.c   four lamps that walk (js/lamplighters.js): x, z, where they look (cos, sin) | colour times strength, how far off their pool lies
//   HALL_U.g   two small lights of any colour: x, y, z, strength | their colours in HALL_U.h (the fuse thief, the key)
//   HALL_U.a   under the roof: share of the sky's light, share of its reflections, share of the sun; how cold the wave shines in

const HALL_U = { on: new Float32Array(1), l: new Float32Array(96 * 4), p: new Float32Array(8), r: new Float32Array(4), m: new Float32Array(16), c: new Float32Array(16), g: new Float32Array(8), h: new Float32Array(8), a: new Float32Array([0.45, 0.5, 0.35, 1]) };
// On "Light" (LIGHT-MODE.md) every cloud of noise in the Hall's shaders is two sines; nothing else about them has to change.
const HALL_NOISE = HZ_NOISE + `
#ifdef LITE
  float n2lite(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); vec4 a = fract((i.xxxx + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031), b = fract((i.yyyy + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33), h = fract((a + b + 2.0 * d) * (a + d)); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); } // four corners in one step, without a sine
  #define n2 n2lite
#endif
`;
const HALL_ALIVE = `
  uniform vec4 uHallP[2]; uniform vec4 uHallR;
  float hallH(vec2 p) { vec3 a = fract(p.xyx * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); } /* the same in JavaScript (hallTable) */
  // Is this lamp still burning? The ripple runs from the head of the stair along the shelves and round the hall, each lamp a little early or late.
  float hallAlive(vec3 l) {
    if (uHallR.x <= 0.0) return 1.0; /* no ripple: no sines */
    float d = abs(l.x - 92.0) + 1.25 * abs(l.z - 44.6) + 2.4 * hallH(floor(l.xz * 7.0)) + 0.25 * l.y;
    return max(1.0 - smoothstep(-0.5, 0.0, uHallR.x - d), smoothstep(0.0, 1.6, uHallR.y - (128.0 - l.x) - 1.5 * hallH(floor(l.xz * 5.0))));
  }
  // Three of the great lamps have been out for as long as anybody remembers.
  float hallOut(vec3 l) { vec2 a = abs(l.xz - vec2(104.0, 27.25)), b = abs(l.xz - vec2(80.0, 36.75)), c = abs(l.xz - vec2(72.0, 27.25)); return step(0.3, min(min(a.x + a.y, b.x + b.y), c.x + c.y)); }
  float hallLevel(vec3 l) { // how bright the lamps of a place are
    return hallOut(l) * (l.y < -0.5 ? uHallP[1].y : l.x > 127.9 ? uHallP[1].z : l.x > 120.4 ? uHallP[1].x : l.x < 63.6 ? uHallP[0].w : l.z < 26.0 ? uHallP[0].y : l.z > 38.0 ? uHallP[0].z : uHallP[0].x) * hallAlive(l); }
`;
const HALL_GLSL = `
#if defined( STANDARD ) && ! defined( NO_HALL ) && NUM_HEMI_LIGHTS > 1
  uniform float uHallOn[1]; uniform vec4 uHallL[96], uHallM[4], uHallC[4], uHallG[2], uHallH[2], uHallA, uHallP[2], uHallR;
  #ifdef LITE
    #define HALL_NEAR 0
    #define HALL_BODY ( material.diffuseColor + 0.55 * material.specularColor ) /* no highlights there: without this every lantern, collar and rail of bronze is black */
  #else
    #define HALL_NEAR 1
    #define HALL_BODY material.diffuseColor
  #endif
  const vec3 HALL_GOLD = vec3(1.0, 0.50, 0.155);
  vec3 hallN; float hallIn = 0.0;
  void hallShine(vec3 to, vec3 col, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
    IncidentLight il; il.direction = normalize((viewMatrix * vec4(to, 0.0)).xyz); il.color = col; il.visible = true;
    #ifdef LITE
      reflectedLight.directDiffuse += max(dot(geometry.normal, il.direction), 0.0) * col * RECIPROCAL_PI * HALL_BODY;
    #else
      RE_Direct( il, geometry, material, reflectedLight );
    #endif
  }
  void hallLights(vec3 wp, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight, inout vec3 sky, inout vec3 ibl, inout vec3 mirror) {
    vec3 n = inverseTransformDirection(geometry.normal, viewMatrix); hallN = n;
    float side = abs(wp.z - 32.0), inside = smoothstep(55.8, 56.8, wp.x) * smoothstep(128.4, 127.6, wp.x) * smoothstep(15.2, 14.6, side) * step(wp.y, 30.0) * step(-9.0, wp.y);
    hallIn = inside; float deep = step(wp.y, -0.35), k = mix(1.0, uHallA.x * (1.0 - 0.8 * deep), inside), aisle = inside * smoothstep(6.0, 7.5, side) * step(wp.y, 7.4) * step(64.0, wp.x);
    k *= 1.0 - 0.55 * aisle; sky *= k; ibl *= k; mirror *= mix(1.0, uHallA.y * (1.0 - 0.6 * aisle) * (1.0 - 0.7 * deep), inside); reflectedLight.directDiffuse *= mix(1.0, uHallA.z, inside); reflectedLight.directSpecular *= 1.0 - inside; // the low sun does not lie on the floor as a pool
    if (inside > 0.5 && deep < 0.5) { // the wave: a wall of cold light at the west end, weaker with every bay
      float far = (wp.x - 56.0) / 26.0, c = uHallA.w * (0.16 + 1.0 / (1.0 + far * far * 2.0)) * (1.0 - 0.55 * aisle); vec3 wd = normalize(vec3(-1.0, 0.34, (32.0 - wp.z) * 0.03));
      reflectedLight.directDiffuse += material.diffuseColor * vec3(0.16, 0.42, 0.62) * c * (0.35 + 0.65 * max(dot(n, wd), 0.0)) * (0.35 + 0.65 * smoothstep(-0.9, 0.5, dot(n, wd)));
    }
    float figK = 1.0;
    #ifdef USE_FOG
      if (vFig > 0.5) figK = 1.15; // whoever lives is seen
    #endif
    if (inside > 0.5 && deep < 0.5) reflectedLight.directDiffuse += figK * material.diffuseColor * mix(vec3(0.210, 0.330, 0.510), vec3(0.092, 0.145, 0.232), uHallP[0].x) * (0.8 + 1.4 * aisle) * (0.55 + 0.45 * n.y + 0.5 * pow(1.0 - max(dot(geometry.normal, geometry.viewDir), 0.0), 3.0)); // the blue hour finds its way under the balconies too; with the lamps out it is all there is
    if (inside > 0.5 && deep < 0.5 && wp.x < 120.0 && side < 8.0) { // the moon through the roof: two pale carpets along the nave, cut by the iron ribs
      vec2 q = wp.xz + wp.y * vec2(0.30, 0.42); float bay = abs(fract(q.x / 8.0) - 0.5), strip = abs(abs(q.y - 32.0) - 2.7); float m = smoothstep(0.47, 0.44, bay) * smoothstep(1.75, 1.35, strip) * (1.0 - 0.35 * smoothstep(0.44, 0.48, abs(fract(q.x) - 0.5))) * (1.0 - 0.45 * smoothstep(0.42, 0.47, abs(fract(q.y / 1.35) - 0.5))) * (0.62 + 0.38 * sin(q.x * 0.21 + uHallR.w * 0.05 + 1.3 * sin(q.y * 0.6)));
      reflectedLight.directDiffuse += material.diffuseColor * vec3(0.24, 0.39, 0.66) * 5.0 * m * (0.12 + 0.88 * (1.0 - uHallP[0].x)) * (0.25 + 0.75 * max(n.y, 0.0)) * (1.0 - aisle); }
    if (inside > 0.5 && uHallR.z > 0.01) reflectedLight.directDiffuse += material.diffuseColor * vec3(0.03, 0.66, 0.42) * uHallR.z * (1.0 - 0.9 * smoothstep(118.5, 121.0, wp.x)) * /* the porch has a roof of stone */ (1.0 + 0.9 * min(1.0, uHallR.z)) * (0.35 + 0.65 * max(n.y, 0.0)) * (1.0 - 0.6 * aisle) * (1.0 - deep) * (0.55 + 0.45 * sin((wp.x + uHallR.w * 3.4) * 0.27 + 1.3 * sin(wp.z * 0.19 + wp.x * 0.08))); // the aurora through the roof: it runs over the floor and the faces
    // Which lamps are near: up to three runs in the table of all lamps (hallTable), each with its first number, how many, and how far they reach.
    int a = 0, n1 = 0, b = 0, n2 = 0, c1 = 0, n3 = 0; float ra = 17.0, rc = 4.4;
    if (deep > 0.5) { a = 82; n1 = 2; ra = 9.0; // two old lamps on the stair; a pale round of daylight falls through the glass in the floor above
      float r = length(wp.xz - vec2(88.0, 32.0)), up = max(n.y, 0.0), day = 0.35 + 0.65 * max(uHallP[0].x, 0.25);
      reflectedLight.directDiffuse += material.diffuseColor * vec3(0.30, 0.55, 0.78) * (day * (0.7 * up + 0.95 + 0.7 * smoothstep(-6.5, -2.0, wp.y) * max(-n.y, 0.0)) + (2.6 * smoothstep(4.3, 1.1, r) + 7.0 * smoothstep(1.72, 1.12, r)) * up /* the round on the floor, with an edge */ + 1.5 * smoothstep(4.6, 1.0, r) * smoothstep(-2.5, -6.6, wp.y) * (0.6 - 0.4 * n.y) /* and what it throws back at the case, the walls and whoever stands there */); }
    else if (inside > 0.5 && wp.x < 120.2) {
      float u = clamp((wp.x - 64.0) / 8.0, 0.0, 7.0), i0 = floor(u + 0.5); int e = int(u), lo = max(int(i0) - HALL_NEAR, 0), hi = min(int(i0) + HALL_NEAR, 7);
      vec2 dy = vec2(4.7 - wp.y, 0.0), z2 = vec2(27.25, 36.75) - wp.z, d = sqrt(dy.x * dy.x + z2 * z2), g = 3.4 / (3.5 + d) * (0.3 + 0.7 * max((n.y * dy.x + n.z * z2) / d, 0.0)); // all the lamps further off, as two long lines of light
      reflectedLight.directDiffuse += HALL_BODY * HALL_GOLD * RECIPROCAL_PI * (g.x + g.y) * (1.0 - 0.6 * aisle) * mix(uHallL[88 + e].w, uHallL[88 + min(e + 1, 7)].w, u - float(e));
      if (side < 9.0 && wp.y < 5.0) { n2 = 1; b = wp.z < 32.0 ? 79 : wp.x < 96.0 ? 80 : 81; } // over the three great cases
      if (side < 6.6 || wp.y > 7.5 || wp.x < 64.0) { a = 2 * lo; n1 = 2 * (hi - lo + 1); }
      else { a = (wp.z < 32.0 ? 16 : 24) + lo; n1 = hi - lo + 1; ra = 13.0;
        if (wp.z < 22.0) { n3 = 1; c1 = 32 + int(clamp(floor((115.875 - wp.x) / 2.875 + 0.5), 0.0, 18.0)); } // in every case, two small lamps
        else if (wp.z > 38.0) { n3 = 2; rc = 6.0; c1 = 51 + 4 * int(wp.x < 96.0 ? clamp(floor((wp.x - 70.0) / 5.2 + 0.5), 0.0, 3.0) : wp.x < 104.8 ? 4.0 : clamp(floor((wp.x - 107.4) / 5.2 + 0.5), 0.0, 1.0) + 5.0); c1 += wp.x < uHallL[c1].x + 0.55 ? 0 : 2; } }
    } else if (wp.x > 119.8) { ra = 13.0; a = inside > 0.5 ? 84 : 86; n1 = (inside > 0.5 ? 2 : 0) + (wp.x > 127.5 ? 2 : 0); } // the porch, the terrace
    // Every light is answered at ONE place: a graphics driver writes a call out wherever it stands, in every material of this world, and does not know how long this loop is.
    // (With a call for each lamp a program took 0.9 s to make instead of 0.2, and the first landing 36 s.)
    int nl = n1 + n2 + n3, nm = uHallOn[0] > 1.5 ? 4 : 0, na = nl + nm + (uHallG[0].w + uHallG[1].w > 0.0 ? 2 : 0);
    for (int j = 0; j < na; j++) { vec3 to, col;
      if (j < nl) { int q = j < n1 ? a + j : j < n1 + n2 ? b : c1 + j - n1 - n2; vec4 l = uHallL[q]; to = l.xyz - wp; float reach = j < n1 ? (q > 85 ? 19.0 : ra) : j < n1 + n2 ? 4.6 : rc, d2 = dot(to, to), w = min(d2 / (reach * reach), 1.0); w = 1.0 - w * w; float k = l.w * w * w / (1.9 + d2); if (k <= 0.0004) continue;
        #ifndef LITE
          if (d2 > 49.0 && n.y < 0.9) { reflectedLight.directDiffuse += max(dot(n, to), 0.0) / sqrt(d2) * k * RECIPROCAL_PI * HALL_GOLD * material.diffuseColor; continue; } // a lamp far off warms a wall, but nobody sees its highlight there; on the floor it is the streak
        #else
          if (n.y > 0.9 && wp.y < 0.4) k *= 1.0 + 1.5 * uHallP[0].x; /* by day the lamps lie on the black stone here too, where nothing mirrors them */
        #endif
        col = HALL_GOLD * k; }
      else if (j < nl + nm) { int i = j - nl; // the lamplighters, when one of them carries a light: a pool of light five metres across, seven metres ahead, and a little round the lamp itself
      vec3 c = uHallC[i].rgb; if (c.r + c.g + c.b < 0.001 || abs(wp.y - 1.8) > 3.4) continue; float away = uHallC[i].w; vec3 l = vec3(uHallM[i].x, 2.75, uHallM[i].y); to = l - wp; vec2 b = wp.xz - uHallM[i].xy; if (dot(b, b) > (away + 6.0) * (away + 6.0)) continue; float r = length(b - uHallM[i].zw * away), pool = smoothstep(2.5, 2.1, r) * (0.72 + 0.28 * smoothstep(2.3, 0.0, r));
      float along = dot(b, uHallM[i].zw), off = abs(b.x * uHallM[i].w - b.y * uHallM[i].z), wide = min(1.7, 0.15 + 0.3 * along), way = smoothstep(wide + 0.15, wide - 0.25, off) * step(0.2, along) * smoothstep(away + 0.4, away - 1.6, along) * 0.16, near = 0.30 / (1.0 + dot(b, b) * 0.55);
      float dark = 0.0;
      #ifndef LITE
      for (int k = 0; k < 2; k++) { float row = 26.0 + 12.0 * float(k), t = (row - l.z) / (abs(b.y) < 0.01 ? 0.01 : b.y); if (t > 0.02 && t < 0.98) { float x = l.x + b.x * t, px = clamp(floor((x - 64.0) / 8.0 + 0.5), 0.0, 7.0) * 8.0 + 64.0; dark = max(dark, smoothstep(0.74, 0.56, abs(x - px) * abs(b.y) / length(b))); } } 
      #endif
      pool *= 1.0 - dark; way *= 1.0 - dark; // a pillar throws its shadow, and one can stand in it
      float p = pool * 3.4 + way * 3.0 + near;
      #ifdef LITE
      p = pool * 16.0 + way * 5.0 + near; // LIGHT has no bloom: the edge one must not step over has to be seen there too
      #endif
      if (p <= 0.003) continue; to = normalize(to) + vec3(0.0, 0.55, 0.0); col = c * p;
    }
      else { int i = j - nl - nm; to = uHallG[i].xyz - wp; float d2 = dot(to, to); if (uHallG[i].w <= 0.0 || d2 >= 144.0) continue; float w = 1.0 - d2 / 144.0; col = uHallH[i].rgb * uHallG[i].w * w * w / (0.25 + d2); }
      hallShine(to, col, geometry, material, reflectedLight);
    }
  }
#endif
`;
(function patchHall() {
  const C = THREE.ShaderChunk;
  C.lights_physical_pars_fragment += HALL_GLSL;
  C.lights_fragment_end = `#if defined( STANDARD ) && ! defined( NO_HALL ) && NUM_HEMI_LIGHTS > 1 && defined( RE_IndirectSpecular )
    if ( uHallOn[0] > 0.0 ) hallLights( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, geometry, material, reflectedLight, irradiance, iblIrradiance, radiance );
    #ifdef USE_FOG
      if ( hallIn > 0.5 && vFig > 0.5 ) reflectedLight.directSpecular += vec3( 0.085, 0.135, 0.215 ) * pow( 1.0 - saturate( dot( geometry.normal, geometry.viewDir ) ), 2.2 ) * ( 0.55 + 0.45 * hallN.y ); // whoever lives keeps a cold edge in the dark
    #endif
  #endif\n` + C.lights_fragment_end;
  for (const k in THREE.ShaderLib) {
    const u = THREE.ShaderLib[k].uniforms; if (!u || !/lights_physical_pars_fragment/.test(THREE.ShaderLib[k].fragmentShader)) continue;
    Object.assign(u, { uHallOn: { value: HALL_U.on }, uHallL: { value: HALL_U.l }, uHallP: { value: HALL_U.p }, uHallR: { value: HALL_U.r }, uHallM: { value: HALL_U.m }, uHallC: { value: HALL_U.c }, uHallG: { value: HALL_U.g }, uHallH: { value: HALL_U.h }, uHallA: { value: HALL_U.a } });
  }
})();
const hallUniforms = () => ({ uHallP: { value: HALL_U.p }, uHallR: { value: HALL_U.r } });
// In the closed Hall ARIA draws her light in to a slit, so that it is not the brightest thing in the dark.
function ariaSlit(k) { const A = R.aria; if (!A || A.children.length < 5) return; A.children[2].scale.set(1, k, 1); A.children[4].scale.setScalar(0.5 * k); }
// The Hall's code is only in the programs of Glacius (found by Mood: every world paid for it). three.js writes the number of its lights into
// a program before it is made, and keeps one program for each number: a second sky light without any light is the switch.
function hallSwitch(on) { const l = R.hallKey || (R.hallKey = new THREE.HemisphereLight('#000000', '#000000', 0)); if (on && l.parent !== R.scene) R.scene.add(l); if (!on && l.parent) l.removeFromParent(); }
// Under the roof the picture is developed more softly: the contrast of the open snow (1.14) turned everything darker than 0.06 into pure black, and that was half the Hall. Nothing in it is darker than the art bible's shadow (#070c18).
function hallGrade(u, L) { const k = LAND.still || 0, g = L.grade, l = u.lift.value; u.contrast.value = mix(g.con, 1.03, k); l.set(mix(g.lift[0], 0.006, k), mix(g.lift[1], 0.014, k), mix(g.lift[2], 0.032, k)); u.tone.value.x = mix(L.tone[0], 0.16, k); }
function hallLightOff() { HALL_U.on[0] = 0; ariaSlit(1); hallFreeOff(); }
// A program with the Hall's light in it takes a graphics driver longer to make, and Glacius needs fifty before its first picture. So whatever stands in this world
// where no lamp reaches (mountains, trees, rocks, the ship) is made without it: NO_HALL. Never for figures and other skins, for whatever is not part of the world,
// or for a material that many things share (MAT_CACHE); and if a thing near the lamps uses a marked material after all, the mark goes again.
const HALL_ZONE = [54, 149, 8, 56], HFREE = { seen: new WeakSet(), marked: new Set(), near: new WeakSet(), s: new THREE.Sphere(), m: new THREE.Matrix4(), v: new THREE.Vector3() };
function nearHall(o) {
  const g = o.geometry, Z = HALL_ZONE; if (!g || !g.attributes || !g.attributes.position || o.isSkinnedMesh || g.isInstancedBufferGeometry || o.isPoints || o.isSprite) return true; if (!g.boundingSphere) g.computeBoundingSphere();
  const s = HFREE.s, hits = m => { s.copy(g.boundingSphere).applyMatrix4(m); const x = Math.max(Z[0] - s.center.x, 0, s.center.x - Z[1]), z = Math.max(Z[2] - s.center.z, 0, s.center.z - Z[3]); return x * x + z * z < s.radius * s.radius; };
  if (o.isInstancedMesh) { if (!o.count) return true; /* not laid out yet: nobody knows */ for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, HFREE.m); if (hits(HFREE.m.premultiply(o.matrixWorld))) return true; } return false; }
  if (!hits(o.matrixWorld)) return false; const P = g.attributes.position, v = HFREE.v; if (P.count > 1500) { for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.x > Z[0] && v.x < Z[1] && v.z > Z[2] && v.z < Z[3]) return true; } return false; } // a ring of mountains stands round the Hall, not in it
  return true;
}
function hallMark(m, free) { if (free) { m.defines = Object.assign({}, m.defines, { NO_HALL: '' }); HFREE.marked.add(m); } else { m.defines = Object.assign({}, m.defines); delete m.defines.NO_HALL; HFREE.marked.delete(m); } m.needsUpdate = true; }
function hallFree() { // before every picture on Glacius: only what has come into the world since the last one is looked at
  let list = null; for (const c of R.world.children) if (!HFREE.seen.has(c)) { HFREE.seen.add(c); (list || (list = [])).push(c); } if (!list) return;
  const away = new Set(), common = new Set(Object.values(MAT_CACHE)), wood = new Set((R.decor || []).flatMap(q => q.ims)); // trees and rocks: always outside. The two lamps of the terrace lose them, and nobody can see that (r12h/hallsame.js)
  for (const c of list) { c.updateMatrixWorld(true); c.traverse(o => { if (!o.isMesh) return; const near = !wood.has(o) && nearHall(o); for (const m of [].concat(o.material)) { if (!m || !m.isMeshStandardMaterial) continue; if (near) { HFREE.near.add(m); if (HFREE.marked.has(m)) hallMark(m, false); } else if (!common.has(m)) away.add(m); } }); }
  for (const m of away) if (!HFREE.near.has(m) && !HFREE.marked.has(m)) hallMark(m, true);
}
function hallFreeOff() { for (const m of [...HFREE.marked]) hallMark(m, false); HFREE.seen = new WeakSet(); HFREE.near = new WeakSet(); }

// The table of all lamps. The program finds the few near a point by their numbers, so the order here is a promise to it:
// 0 nave, eight bays, north and south | 16 long gallery, 24 lamp room, eight each | 32 the nineteen glass cases | 51 the seven shelves, four each | 79 the three great cases | 82 stair | 84 porch | 86 terrace | 88 the far lines of light, one number for each bay
const HALL_LAMPS = (() => {
  const L = [], add = (x, y, z, power) => L.push([x, y, z, power]);
  for (let i = 0; i < 8; i++) for (const z of [27.25, 36.75]) add(i ? 64 + 8 * i : 63.1, 4.7, z, 34);
  for (const [z, w] of [[24.8, 34], [39.2, 20]]) for (let i = 0; i < 8; i++) add(64.01 + 8 * i, 4.1, z, w);
  for (let i = 0; i < 19; i++) add(115.895 - 2.875 * i, 2.55, 18.45, 15);
  for (const x of [70, 75.2, 80.4, 85.6, 102, 107.4, 112.6]) for (const s of [-0.55, 0.55]) for (const z of [41.6, 43.8]) add(x + s, 1.7, z, 3.2);
  add(100, 4, 26.55, 9); add(84, 3, 37.45, 9); add(108, 2.35, 37.5, 9); add(92.78, -0.9, 41.4, 26); add(91.22, -3.25, 38.5, 26); add(124, 4.6, 24.4, 17); add(124, 4.6, 39.6, 17); add(129.6, 4.9, 27.4, 60); add(129.6, 4.9, 36.6, 60);
  for (let i = 0; i < 8; i++) add(clamp(64 + 8 * i, 64.5, 119.5), 4.7, 32, 1);
  const fr = v => v - Math.floor(v), hash = (x, y) => { const a = [fr(x * 0.1031), fr(y * 0.1031), fr(x * 0.1031)], d = a[0] * (a[1] + 33.33) + a[1] * (a[2] + 33.33) + a[2] * (a[0] + 33.33); return fr((a[0] + a[1] + 2 * d) * (a[2] + d)); }; // hallH
  return L.map(([x, y, z, power], i) => { HALL_U.l.set([x, y, z, 0], i * 4); const out = [[104, 27.25], [80, 36.75], [72, 27.25]].some(q => Math.abs(x - q[0]) + Math.abs(z - q[1]) < 0.3); // three of the great lamps have been out for as long as anybody remembers
    return { power: out ? 0 : power, part: y < -0.5 ? 5 : x > 127.9 ? 6 : x > 120.4 ? 4 : x < 63.6 ? 3 : z < 26 ? 1 : z > 38 ? 2 : 0, die: Math.abs(x - 92) + 1.25 * Math.abs(z - 44.6) + 2.4 * hash(Math.floor(x * 7), Math.floor(z * 7)) + 0.25 * y, back: 128 - x + 1.5 * hash(Math.floor(x * 5), Math.floor(z * 5)) }; });
})();
function hallTable() { // as hallLevel and hallAlive in the texts above
  const U = HALL_U, step = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, die = U.r[0], back = U.r[1];
  for (let i = 0; i < 96; i++) { const q = HALL_LAMPS[i]; U.l[i * 4 + 3] = q.power * U.p[q.part] * (die <= 0 ? 1 : Math.max(1 - step(-0.5, 0, die - q.die), step(0, 1.6, back - q.back))); }
}

// Every frame: the numbers follow the rules (js/hall.js).
function hallLightStep(dt) {
  hallFree();
  const U = HALL_U, L = HS.lit; U.on[0] = LAMPS.some(q => q && q.on !== 0) ? 2 : 1; ariaSlit(0.16 + 0.84 * L.nave);
  const dim = 1 - 0.45 * hallGreen(); U.p.set([L.nave * dim, L.gallery * dim, L.lamps * dim, L.wave * dim, L.porch, 1, 1, 1]); // for the green sky they step back
  U.r[0] = HS.dead ? 200 : HS.die ? HS.die.t / HALL_DIE * 88 : 0; U.r[1] = HS.back ? HS.back.t / HALL_BACK * 78 : 0; if (HS.back) U.r[0] = 200; U.r[3] = SC_TIME.value; hallTable();
  for (let i = 0; i < 4; i++) { const q = LAMPS[i], on = q ? (q.on === undefined ? 1 : q.on) : 0, w = q && q.white || 0; if (!on) { U.c.fill(0, i * 4, i * 4 + 4); continue; } U.m.set([q.x, q.z, Math.cos(q.a), Math.sin(q.a)], i * 4); U.c.set([on * 1.6, on * mix(0.8, 1.35, w), on * mix(0.25, 1.05, w), q.far || 7], i * 4); }
}
