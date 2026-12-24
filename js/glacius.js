// Glacius, the Bright Age: a small town in a glass hall like a railway station, pearl towers on the plateaus around it,
// silent traffic high above, and a lake where time has stopped. Built once when you land; almost everything that moves
// moves on the graphics card. The hall, the towers and the sky are left out in the views from above.

const CITY = { x: 101, z: 107, half: 15, rise: 15.5, x0: 88.5, x1: 113.2 }; // the hall: an arched roof along the x axis, metres
const LAKE = { x: 34, z: 32, r: 17, foot: 22.6, mid: -2.36, span: 1.34, high: 21 }; // the wave stands on the far shore
const LAKE_TIME = { value: new THREE.Vector4(0, 0, 0, 0) }; // x: how far the wave has fallen (0 stopped, 1 lying), y: seconds since time came back, z: time inside the lake, w: how open the eye is
const LAKE_EYE = { value: new THREE.Vector3(0, 0, 0) }; // where the eye looks, and how much it follows
const inHall = (x, z, pad = 0) => x > CITY.x0 - pad && x < CITY.x1 + pad && Math.abs(z - CITY.z) < CITY.half + pad;
const onGlacius = () => !!(G.planet && G.planet.id === 'glacius');

// ---------- Pictures drawn once ----------
const CITY_TEX = {};
function cityTexture(key, w, h, draw, opts = {}) {
  if (CITY_TEX[key]) return CITY_TEX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (!opts.data) t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (CITY_TEX[key] = t);
}
// A facade: 16 bays by 16 floors. The same rooms drive the paint, the light behind the glass and the gloss.
function facade() {
  if (CITY_TEX.wall) return CITY_TEX;
  const rnd = seededRandom(77), rooms = []; let run = 0, lit = 0;
  for (let i = 0; i < 256; i++) { if (run-- <= 0) { run = Math.floor(rnd() * 3); lit = rnd() < 0.26 ? 0.55 + rnd() * 0.45 : 0; } rooms.push(lit); }
  const each = (c, w, h, f) => { const a = w / 16, b = h / 16; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) f(i * a, j * b, a, b, rooms[j * 16 + i], i, j); };
  cityTexture('wall', 512, 1024, (c, w, h) => {
    c.fillStyle = '#1a2434'; c.fillRect(0, 0, w, h);
    each(c, w, h, (x, y, a, b, on, i, j) => {
      c.fillStyle = j % 8 === 7 ? '#2e3c50' : '#3a4a60'; c.fillRect(x, y, a, 9);
      c.fillStyle = '#0e1622'; c.fillRect(x, y + 9, a, 2);
      const g = c.createLinearGradient(0, y + 12, 0, y + b); g.addColorStop(0, on ? '#5e4a34' : '#0c131e'); g.addColorStop(1, on ? '#8f6a42' : '#1a2738'); c.fillStyle = g; c.fillRect(x + 2, y + 13, a - 4, b - 15);
      c.fillStyle = 'rgba(58,74,96,.9)'; c.fillRect(x + a / 2 - 0.7, y + 13, 1.4, b - 15);
      if (i % 4 === 0) { c.fillStyle = '#46586f'; c.fillRect(x - 3, y, 6, b); c.fillStyle = 'rgba(90,96,110,.35)'; c.fillRect(x + 3, y, 1.5, b); }
    });
  });
  cityTexture('lights', 256, 512, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    each(c, w, h, (x, y, a, b, on, i, j) => { if (!on) return; const g = c.createLinearGradient(0, y, 0, y + b); g.addColorStop(0, `rgba(255,${190 + (i * 7 + j * 13) % 40},${110 + (i * 11) % 50},${on})`); g.addColorStop(1, `rgba(190,96,40,${on * 0.7})`); c.fillStyle = g; c.fillRect(x + 1.5, y + 7, a - 3, b - 8); });
  });
  return CITY_TEX;
}

// ---------- Towers ----------
// A lofted tower: sections from the ground up, each { y, rx, rz, turn, dx, dz }. Bays are 1.5 m wide, floors 3.4 m high.
function loft(sections, sides = 28, power = 2.4) {
  const pos = [], uv = [], idx = [], N = sections.length;
  const wide = Math.max(1, Math.round(TAU * Math.max(...sections.map(s => (s.rx + s.rz) / 2)) / 12));
  sections.forEach((s, j) => { for (let i = 0; i <= sides; i++) {
    const a = i / sides * TAU, c = Math.cos(a), q = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), power) + Math.pow(Math.abs(q), power), -1 / power), x = c * k * s.rx, z = q * k * s.rz, cs = Math.cos(s.turn || 0), sn = Math.sin(s.turn || 0);
    pos.push((s.dx || 0) + x * cs - z * sn, s.y, (s.dz || 0) + x * sn + z * cs); uv.push(i / sides * wide, s.y / 32);
  } });
  for (let j = 0; j + 1 < N; j++) for (let i = 0; i < sides; i++) { const p = j * (sides + 1) + i, q = p + sides + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const top = pos.length / 3, l = sections[N - 1]; pos.push(l.dx || 0, l.y, l.dz || 0); uv.push(0.01, 0.003);
  for (let i = 0; i < sides; i++) idx.push((N - 1) * (sides + 1) + i, top, (N - 1) * (sides + 1) + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const TOWER_KINDS = {
  // A leaf standing on its stem, half turned by the wind.
  leaf(h, r, rnd) { const t = 0.5 + rnd() * 0.7, S = []; for (let j = 0; j <= 14; j++) { const k = j / 14, w = 0.62 + 0.5 * Math.sin(Math.pow(k, 0.8) * 2.7); S.push({ y: k * h, rx: r * w * (1 - 0.55 * k * k), rz: r * 0.52 * w * (1 - 0.7 * k * k), turn: t * k }); } return [loft(S, 28, 2)]; },
  // Two blades leaning on each other, joined by gardens.
  twins(h, r, rnd) { const o = []; for (const g of [-1, 1]) { const S = [], hh = h * (g > 0 ? 1 : 0.8); for (let j = 0; j <= 10; j++) { const k = j / 10; S.push({ y: k * hh, rx: r * (0.62 - 0.3 * k), rz: r * (0.9 - 0.45 * k), dx: g * r * (0.95 - 0.5 * Math.sin(k * 2.4)), turn: g * 0.12 * k }); } o.push(loft(S, 24, 2.8)); } return o; },
  // Stacked pebbles, each a little smaller and a little to the side.
  stack(h, r, rnd) { const o = [], n = Math.max(4, Math.round(h / 8)), S = []; let y = 0, x = 0, z = 0; for (let i = 0; i < n; i++) { const t = h / n, q = r * (1 - 0.55 * i / n) * (0.9 + rnd() * 0.2); for (const [f, w] of [[0, 0.8], [0.12, 0.97], [0.5, 1], [0.86, 0.95], [0.98, 0.74]]) S.push({ y: y + f * t, rx: q * w, rz: q * w * 0.86, dx: x, dz: z, turn: i * 0.35 }); y += t; x += (rnd() - 0.5) * r * 0.3; z += (rnd() - 0.5) * r * 0.3; } o.push(loft(S, 28, 2.2)); return o; },
};
function buildTowers(group) {
  const T = facade(), rnd = seededRandom(4242), walls = [], white = [], gold = [];
  const near = [ // on the plateaus between the paths: [x, z, height, radius, kind]
    [134, 93, 46, 4.6, 'leaf'], [128, 84, 30, 3.4, 'stack'], [88, 91, 34, 3.6, 'twins'], [78, 84, 58, 5.2, 'leaf'], [80, 70, 42, 4.6, 'stack'], [72, 77, 32, 3.8, 'twins'],
    [133.5, 128, 38, 3.8, 'twins'], [96, 134, 42, 4.6, 'stack'], [82, 131, 30, 4, 'leaf'], [112, 137, 56, 5.4, 'leaf'], [66, 133, 24, 4, 'stack'], [136, 50, 34, 4, 'leaf'], [72, 52, 26, 3.8, 'stack'], [137, 108, 27, 3, 'stack'],
  ];
  const far = []; for (let i = 0; i < 22; i++) { const a = -0.35 - i / 21 * 2.5 + (rnd() - 0.5) * 0.05, d = 150 + rnd() * 90; far.push([78 + Math.cos(a) * d, 74 + Math.sin(a) * d, 46 + Math.pow(rnd(), 1.6) * 92, 6 + rnd() * 6, ['leaf', 'twins', 'stack', 'leaf'][Math.floor(rnd() * 4)]]); }
  for (const [x, z, h, r, kind] of [...near, ...far]) {
    const g0 = hillAt(x, z), base = x > 0 && x < 140 && z > 0 && z < 140 ? g0 - 1.5 : -8;
    const turn = rnd() * TAU; if (TOWER_LIB.leaf_near) walls.push({ kind, far: !(x > 0 && x < 140 && z > 0 && z < 140), x, y: base, z, turn, h, r }); else for (const g of TOWER_KINDS[kind](h, r, rnd)) walls.push(placed(g, x, base, z, 0, turn));
    if (h > 34) { gold.push(placed(new THREE.CylinderGeometry(0.03, 0.12, h * 0.22, 6), x, base + h * 1.1, z)); gold.push(placed(new THREE.SphereGeometry(0.3, 8, 6), x, base + h * 1.21, z)); }
  }
  // Slender bridges between neighbours, slung like garlands.
  const at = i => { const [x, z, h] = near[i]; return [x, hillAt(x, z), z, h]; };
  for (const [i, j, f] of [[0, 1, 0.62], [2, 3, 0.7], [3, 4, 0.55], [4, 5, 0.6], [7, 8, 0.6], [7, 9, 0.55]]) {
    const a = at(i), b = at(j), ya = a[1] + a[3] * f * 0.8, yb = b[1] + b[3] * f * 0.8, pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(mix(a[0], b[0], t), mix(ya, yb, t) + Math.sin(t * Math.PI) * 1.6, mix(a[2], b[2], t))); }
    white.push(placed(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.7, 8), 0, 0, 0)); gold.push(placed(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().setY(p.y - 0.72))), 14, 0.12, 4), 0, 0, 0));
  }
  const m = new THREE.MeshStandardMaterial({ map: T.wall, emissiveMap: T.lights, emissive: '#ffffff', emissiveIntensity: 2.0, roughness: 0.28, metalness: 0.25, envMapIntensity: 0.9 });
  const add = (list, mt, cast) => { const o = new THREE.Mesh(mergeAll(list), mt); o.castShadow = cast; o.matrixAutoUpdate = false; group.add(o); return o; };
  if (TOWER_LIB.leaf_near) group.add(towerMesh(walls)); else add(walls, m, true).receiveShadow = true;
  add(white, mat('#5a6a80', { rough: 0.5 }), true); add(gold, mat('#ffd9a0', { basic: true }), false);
}

// ---------- The hall ----------
const HALL_MAT = {};
function hallMats() {
  if (HALL_MAT.white) return HALL_MAT;
  Object.assign(HALL_MAT, {
    white: mat('#4c5a6c', { rough: 0.42 }), brass: new THREE.MeshStandardMaterial({ color: '#6e5a34', roughness: 0.55, metalness: 0.7 }), wood: scanMaterial('#5e4230', 'planks', 2.4, { roughness: 0.6 }), dark: mat('#363e48', { rough: 0.5 }),
    lamp: mat('#ffb454', { basic: true }), soil: mat('#4a3424', { rough: 1 }), stone: scanMaterial('#5c6470', 'stone', 3, { roughness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: '#c8dce4', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.09, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }),
  });
  return HALL_MAT;
}
const HALL_LAMPS = [[108.2, 109.6], [96.6, 106.4], [105.2, 117.2], [103.2, 100.2], [113.4, 110.4], [113.4, 116.6]];
function floorTexture() {
  return cityTexture('floor', 1024, 1024, (c, w) => { // terrazzo slabs with thin brass joints: 6 m a side
    const rnd = seededRandom(9), n = 4, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (i + j) % 2; c.fillStyle = k ? '#2a313c' : '#323a47'; c.fillRect(i * s, j * s, s, s); }
    for (let i = 0; i < 5200; i++) { const q = rnd(); c.fillStyle = q < 0.3 ? 'rgba(20,26,36,.5)' : q < 0.55 ? 'rgba(120,134,152,.35)' : q < 0.8 ? 'rgba(70,82,100,.45)' : 'rgba(96,84,70,.35)'; const x = rnd() * w, y = rnd() * w, r = 1.2 + rnd() * 3.4; c.beginPath(); c.moveTo(x + r, y); for (let a = 1; a < 6; a++) c.lineTo(x + Math.cos(a) * r * (0.6 + rnd() * 0.5), y + Math.sin(a) * r * (0.6 + rnd() * 0.5)); c.fill(); }
    c.strokeStyle = '#4e4430'; c.lineWidth = 4; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, w); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); }
  });
}
function buildFloor(group) {
  const s = 0.75, pos = [], uv = [], idx = [], id = new Map(), L = LAND.layout.home;
  const v = (i, j) => { const k = j * 200 + i; if (id.has(k)) return id.get(k); const x = CITY.x0 + i * s, z = CITY.z - CITY.half + j * s; pos.push(x, Math.min(0.12, terrainY(x, z)) + 0.035, z); uv.push(x / 6, z / 6); id.set(k, pos.length / 3 - 1); return pos.length / 3 - 1; };
  for (let j = 0; j < CITY.half * 2 / s; j++) for (let i = 0; i < (CITY.x1 - CITY.x0) / s; i++) { const x = CITY.x0 + (i + 0.5) * s, z = CITY.z - CITY.half + (j + 0.5) * s; if (landD(x, z) > -0.25) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const fm = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.25, metalness: 0, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  fm.onBeforeCompile = s => { // warm pools under the lamps and in front of the shops
    s.vertexShader = 'varying vec2 vFl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFl = position.xz;');
    s.fragmentShader = `varying vec2 vFl; const vec3 LP[10] = vec3[10](${[...HALL_LAMPS.map(q => [...q, 1]), [100.6, 100.4, 1.5], [97.4, 107.9, 1.1], [109.3, 97.6, 1.1], [107.8, 116.8, 1.1]].map(q => `vec3(${q.map(v => v.toFixed(1)).join(', ')})`).join(', ')});\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `float pool = 0.0; for (int i = 0; i < 10; i++) { vec2 q = vFl - LP[i].xy; pool += LP[i].z / (1.0 + dot(q, q) * 0.42); } totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.58, 0.26) * min(pool, 1.7) * 0.62; diffuseColor.rgb *= vec3(0.40, 0.47, 0.58);`); };
  const m = new THREE.Mesh(g, fm); m.receiveShadow = true; m.renderOrder = 0.9; group.add(m);
}
const hallArch = (t, out = 0) => { const a = t * Math.PI; return [Math.sin(a) * (CITY.rise + out), -Math.cos(a) * (CITY.half + out)]; }; // t 0..1 -> height, z from the middle
function buildHall(group, flat) {
  const M = hallMats(), solid = new THREE.Group(), C = CITY;
  const p = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, to = solid) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = !m.isMeshBasicMaterial; to.add(o); return o; };
  const curve = (x, out, n = 20, a = 0, b = 1) => new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => { const [y, z] = hallArch(a + (b - a) * i / n, out); return new THREE.Vector3(x, y, C.z + z); }));
  // Ribs that branch near the ground like trees, purlins along the hall.
  const ribs = 7; for (let i = 0; i < ribs; i++) { const x = mix(C.x0, C.x1, i / (ribs - 1)), end = i === 0 || i === ribs - 1; p(new THREE.TubeGeometry(curve(x, 0), 40, end ? 0.34 : 0.17, 8), M.white, 0, 0, 0); if (end) p(new THREE.TubeGeometry(curve(x, -0.75), 40, 0.09, 6), M.brass, 0, 0, 0); }
  for (let k = 1; k < 12; k++) { const [y, z] = hallArch(k / 12); p(new THREE.CylinderGeometry(0.06, 0.06, C.x1 - C.x0, 6), M.white, (C.x0 + C.x1) / 2, y, C.z + z, 0, 0, Math.PI / 2); }
  for (let i = 0; i + 1 < ribs; i++) for (const g of [0, 1]) { const xa = mix(C.x0, C.x1, (i + g) / (ribs - 1)), xb = mix(C.x0, C.x1, (i + 1 - g) / (ribs - 1)), pts = []; for (let k = 0; k <= 12; k++) { const t = 0.3 + 0.4 * k / 12, [y, z] = hallArch(t, -0.05); pts.push(new THREE.Vector3(mix(xa, xb, k / 12), y, C.z + z)); } p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.045, 5), M.white, 0, 0, 0); }
  // The two gable ends: spokes of a half wheel above, open to walk through below.
  for (const [x, low] of [[C.x1, 5.6], [C.x0, 7.2]]) {
    const beam = Math.sqrt(1 - Math.pow(low / C.rise, 2)) * C.half; p(new THREE.BoxGeometry(0.5, 0.42, beam * 2), M.white, x, low, C.z); p(new THREE.BoxGeometry(0.56, 0.08, beam * 2), M.brass, x, low - 0.25, C.z);
    for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI, d = new THREE.Vector3(0, Math.sin(a), -Math.cos(a)); let r = 0; while (r < 20 && Math.pow((low + d.y * r) / C.rise, 2) + Math.pow(d.z * r / C.half, 2) < 1) r += 0.1; p(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x, low + d.y * 2.1, C.z + d.z * 2.1), new THREE.Vector3(x, low + d.y * r, C.z + d.z * r)), 1, 0.07, 6), M.white, 0, 0, 0); }
    p(new THREE.TorusGeometry(5.4, 0.08, 6, 36, Math.PI), M.white, x, low, C.z, 0, Math.PI / 2);
  }
  group.add(packTown(solid));
  // Glass: a clean pane with snow lying on the crown and sliding down the seams.
  const n = 44, len = 14, gp = [], gu = [], gi = []; for (let j = 0; j <= len; j++) for (let i = 0; i <= n; i++) { const [y, z] = hallArch(i / n, 0.12); gp.push(mix(C.x0, C.x1, j / len), y, C.z + z); gu.push(j / len, i / n); }
  for (let j = 0; j < len; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; gi.push(a, b, a + 1, a + 1, b, b + 1); }
  const gg = track(new THREE.BufferGeometry()); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2)); gg.setIndex(gi); gg.computeVertexNormals();
  const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { T: SC_TIME, sky: { value: R.skyTop }, low: { value: R.skyColor }, sun: { value: R.sun.color } },
    vertexShader: 'varying vec2 vU; varying vec3 vN, vW; void main() { vU = uv; vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; varying vec3 vN, vW; uniform float T; uniform vec3 sky, low, sun; ${HZ_NOISE}
      void main() { vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(V, normalize(vN))), 3.0);
        float top = 1.0 - abs(vU.y - 0.5) * 2.0, drift = n2(vW.xz * vec2(0.42, 0.55)) * 0.65 + n2(vW.xz * 1.9) * 0.35, snow = smoothstep(0.0, 0.16, top * 0.95 + drift * 0.75 - 1.12);
        float seam = smoothstep(0.86, 1.0, abs(fract(vU.x * 18.0) * 2.0 - 1.0)) * smoothstep(0.35, 0.8, drift) * step(0.2, top); snow = max(snow, seam * 0.6);
        vec3 pane = mix(sky, low, 0.6 + 0.4 * f) * 1.1; vec3 white = mix(low, vec3(1.0), 0.35) * 0.78 + sun * 0.12;
        gl_FragColor = vec4(mix(pane, white, snow), mix(0.05 + 0.34 * f, 0.93, snow));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  const glass = new THREE.Mesh(gg, gm); glass.renderOrder = 6; glass.frustumCulled = false; group.add(glass);
  buildClock(group); buildBoard(group); buildOrrery(group);
  buildFurniture(flat);
}

// A station clock with eleven hours on its face.
function buildClock(group) {
  const M = hallMats(), face = cityTexture('clock', 512, 512, (c, w) => {
    const r = w / 2; c.translate(r, r); c.fillStyle = '#f6f0e2'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#8a6a38'; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, r - 10, 0, TAU); c.stroke();
    c.fillStyle = '#2a2e36'; c.font = '700 58px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 11; i++) { const a = i / 11 * TAU - Math.PI / 2; c.fillText(String(i), Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74); } for (let i = 0; i < 55; i++) { const a = i / 55 * TAU; c.save(); c.rotate(a); c.fillRect(-2, -r * 0.93, 4, i % 5 ? 8 : 18); c.restore(); }
  });
  const g = new THREE.Group(); g.position.set(CITY.x1, 7.9, CITY.z); group.add(g);
  const f = new THREE.MeshBasicMaterial({ map: face, color: '#ffe9c8' });
  for (const s of [-1, 1]) { const o = new THREE.Mesh(geo('clock-face', () => new THREE.CircleGeometry(1.72, 40)), f); o.position.x = s * 0.22; o.rotation.y = s * Math.PI / 2; g.add(o); }
  const rim = mesh(geo('clock-rim', () => new THREE.TorusGeometry(1.76, 0.16, 8, 40)), M.brass, 0, 0, 0, g); rim.rotation.y = Math.PI / 2; mesh(geo('clock-body', () => { const q = new THREE.CylinderGeometry(1.72, 1.72, 0.4, 32, 1, true); q.rotateZ(Math.PI / 2); return q; }), M.brass, 0, 0, 0, g);
  const dark = mat('#20242c', { basic: true }), hands = []; for (const s of [-1, 1]) for (const [l, w, v] of [[0.86, 0.1, TAU / 660], [1.3, 0.06, TAU / 60]]) { const h = pivot(s * 0.27, 0, 0, g), b = mesh(box(0.02, l, w), dark, 0, l / 2 - 0.12, 0, h); b.castShadow = false; hands.push([h, v]); }
  R.city.hands = hands;
}

// ---------- The departure board ----------
// Split flaps: every letter is one instance that turns over to its next letter on the graphics card.
const FLAPS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:-!?', BOARD = { cols: 26, rows: 5, t: 0, page: 0 };
const BOARD_PAGES = [
  ['GLACIUS BASE', 'DAY 211     YEAR 3391', '', 'MIND THE CALENDAR.', 'IT UPSETS PEOPLE.'],
  ['DEPARTURES', 'FROZEN HYMN   09:15 ON TIME', 'CRYO LAB      09:20 CLOSED', 'VERDANT       09:40 BOARDING', 'HAVEN     264 YEARS LATE'],
  ['TODAY', 'SOUP OF THE DAY: NONE', 'FUSES EATEN: 3', 'LOST: ONE DR. OREN', 'FOUND: ONE BOOT'],
  ['PLEASE STAND CLEAR', 'OF THE PAST.', '', 'IT IS NOT', 'A TOY.'],
];
function boardWrite(lines) {
  const B = R.city && R.city.board; if (!B) return; // the board may be a world behind you when it wants to turn
  const a = B.geometry.attributes.flap, t = SC_TIME.value;
  for (let r = 0; r < BOARD.rows; r++) for (let c = 0; c < BOARD.cols; c++) { const i = r * BOARD.cols + c, s = (lines[r] || '').padEnd(BOARD.cols), k = Math.max(0, FLAPS.indexOf(s[c])); a.setXYZ(i, a.getY(i), k, t + c * 0.028 + r * 0.16 + Math.random() * 0.12); }
  a.needsUpdate = true;
}
function buildBoard(group) {
  const M = hallMats(), n = FLAPS.length, atlas = cityTexture('flaps', 64 * 8, 96 * 6, (c, w, h) => { c.fillStyle = '#1b1d22'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe2ae'; c.font = '600 82px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < n; i++) c.fillText(FLAPS[i], (i % 8 + 0.5) * 64, (Math.floor(i / 8) + 0.54) * 96); });
  const cw = 0.24, ch = 0.4, W = BOARD.cols * cw, H = BOARD.rows * (ch + 0.06), g = track(new THREE.PlaneGeometry(cw * 0.9, ch));
  g.setAttribute('flap', new THREE.InstancedBufferAttribute(new Float32Array(BOARD.cols * BOARD.rows * 3), 3));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { T: SC_TIME, map: { value: atlas } },
    vertexShader: `attribute vec3 flap; uniform float T; varying vec2 vU; varying float vA, vB, vP; void main() { vU = uv; vA = flap.x; vB = flap.y; vP = clamp((T - flap.z) / 0.9, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float T; varying vec2 vU; varying float vA, vB, vP;
      vec3 letter(float k, vec2 u) { k = floor(mod(k, ${n}.0) + 0.5); vec2 c = vec2(mod(k, 8.0), floor(k / 8.0)); return texture2D(map, vec2((c.x + clamp(u.x, 0.02, 0.98)) / 8.0, 1.0 - (c.y + 1.0 - clamp(u.y, 0.02, 0.98)) / 6.0)).rgb; }
      void main() { float steps = vA == vB ? 0.0 : 7.0, q = vP * steps, i = floor(q), f = fract(q), from = vP >= 1.0 ? vB : (i < 0.5 ? vA : vA + i * 5.0), to = i > steps - 1.5 ? vB : vA + (i + 1.0) * 5.0;
        // the upper half falls over the hinge: first the old letter folds down, then the new one opens
        float up = step(0.5, vU.y), fold = cos(f * 3.14159); vec3 col;
        if (vP >= 1.0 || steps < 0.5) col = letter(vB, vU);
        else if (up > 0.5) { float h = (vU.y - 0.5) / max(fold, 0.001); col = fold > 0.0 && h < 0.5 ? letter(from, vec2(vU.x, 0.5 + h)) * (0.6 + 0.4 * fold) : letter(to, vU); }
        else { float h = (0.5 - vU.y) / max(-fold, 0.001); col = fold < 0.0 && h < 0.5 ? letter(to, vec2(vU.x, 0.5 - h)) * (0.6 - 0.4 * fold) : letter(from, vU); }
        col *= 1.0 - 0.75 * smoothstep(0.018, 0.006, abs(vU.y - 0.5)); col *= 0.85 + 0.3 * vU.y;
        gl_FragColor = vec4(col, 1.0);
        #include <encodings_fragment>
      }` });
  const im = new THREE.InstancedMesh(g, m, BOARD.cols * BOARD.rows), hang = new THREE.Group(); hang.position.set(CITY.x1 - 4.6, 4.75, CITY.z + 2.2); hang.rotation.y = Math.PI / 2; group.add(hang); Object.assign(BOARD, { x: hang.position.x, y: 4.75, z: hang.position.z, n: [1, 0] });
  for (let r = 0; r < BOARD.rows; r++) for (let c = 0; c < BOARD.cols; c++) { dummy.position.set((c + 0.5) * cw - W / 2, H / 2 - (r + 0.5) * (ch + 0.06), 0.13); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(r * BOARD.cols + c, dummy.matrix); }
  im.frustumCulled = false; hang.add(im); R.city.board = im;
  const f = new THREE.Group(); mesh(box(W + 0.5, H + 0.4, 0.2), mat('#17191e', { rough: 0.6 }), 0, 0, 0, f); for (const s of [-1, 1]) { mesh(box(0.14, H + 0.5, 0.34), M.brass, s * (W / 2 + 0.28), 0, 0, f); mesh(cyl(0.035, 0.035, 9, 6), M.brass, s * W * 0.36, H / 2 + 4.6, 0, f); } for (const s of [-1, 1]) mesh(box(W + 0.7, 0.14, 0.34), M.brass, 0, s * (H / 2 + 0.22), 0, f); mesh(box(W, 0.05, 0.12), M.lamp, 0, H / 2 + 0.34, 0.1, f);
  hang.add(packTown(f));
  // On the back: the way to the ships.
  const back = new THREE.Mesh(track(new THREE.PlaneGeometry(W * 0.8, H * 0.7)), new THREE.MeshBasicMaterial({ map: cityTexture('ways', 1024, 256, (c, w, h) => { c.fillStyle = '#17191e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe2ae'; c.font = '600 96px "Barlow Condensed", sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('LANDING PAD', w / 2, h * 0.36); c.font = '500 54px "Barlow Condensed", sans-serif'; c.fillText('PLEASE DO NOT FEED THE FUSE THIEF', w / 2, h * 0.76); }) })); back.position.z = -0.13; back.rotation.y = Math.PI; hang.add(back);
  boardWrite(BOARD_PAGES[0]);
}

// The six worlds and their moons, hung under the roof like a chandelier. Each ring keeps its own time.
function buildOrrery(group) {
  const M = hallMats(), g = new THREE.Group(); g.position.set(103.5, 9.4, 106.4); group.add(g);
  const frame = new THREE.Group(); mesh(cyl(0.03, 0.03, 6, 6), M.brass, 0, 3, 0, frame); mesh(sphere(0.42, 20, 14), M.lamp, 0, 0, 0, frame); g.add(packTown(frame));
  const looks = { haven: '#7fb06a', glacius: '#bcd9ea', verdant: '#3f7a4a', kesh: '#d99a5a', nocturne: '#6f5a9a', pyra: '#b5472c' }, parts = [];
  PLANETS.forEach((q, i) => { const r = 1.05 + i * 0.42, add = (ge, c, glow, x = 0, y = 0) => { const n = ge.index ? ge.toNonIndexed() : ge; n.translate(x, y, 0); n.deleteAttribute('uv'); const k = n.attributes.position.count, col = new Float32Array(k * 3), orb = new Float32Array(k * 4); tmpColor.set(c); for (let j = 0; j < k; j++) { tmpColor.toArray(col, j * 3); orb.set([0.5 / (1 + i * 0.55) * (i % 2 ? -1 : 1), 0.16 * Math.sin(i * 2.1), 0.16 * Math.cos(i * 1.7), glow], j * 4); } n.setAttribute('color', new THREE.BufferAttribute(col, 3)); n.setAttribute('orb', new THREE.BufferAttribute(orb, 4)); parts.push(n); };
    add(new THREE.TorusGeometry(r, 0.014, 4, 56).rotateX(Math.PI / 2), '#b08a4c', 0.25); add(new THREE.SphereGeometry(0.14 + (i % 3) * 0.035, 14, 10), looks[q.id] || '#cccccc', 0.35, r); add(new THREE.SphereGeometry(0.04, 6, 5), '#ffcf90', 1, r + 0.26, 0.05); });
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 }); // every ring turns on the graphics card, at its own pace
  m.onBeforeCompile = s => { s.uniforms.uT = SC_TIME; s.vertexShader = 'attribute vec4 orb; uniform float uT; varying float vG; vec3 turn(vec3 p) { float a = uT * orb.x, c = cos(a), n = sin(a); p.xz = vec2(c * p.x + n * p.z, c * p.z - n * p.x); p.y += p.x * orb.y + p.z * orb.z; return p; }\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = turn(objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = turn(position); vG = orb.w;'); s.fragmentShader = 'varying float vG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vG * 1.5;'); };
  m.customProgramCacheKey = () => 'orrery'; const o = new THREE.Mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(parts)), m); o.frustumCulled = false; g.add(o);
}

// The shop stands of this age: a pearl stem, a tilted desk of wood with the same screen, and a brass ring that carries the sign.
const plainTerminal = makeTerminal;
makeTerminal = function (owned, accent) {
  if (!onGlacius()) return plainTerminal(owned, accent);
  const g = new THREE.Group(), M = hallMats();
  mesh(geo('stand', () => new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.66, 0.05], [0.6, 0.12], [0.3, 0.2], [0.2, 0.5], [0.2, 0.82], [0.34, 1.02], [0.36, 1.08], [0, 1.1]].map(q => new THREE.Vector2(...q)), 28)), M.white, 0, 0, 0, g);
  for (const [w, h, d, m, k] of [[1.26, 0.82, 0.05, M.white, -0.035], [1.32, 0.88, 0.03, M.brass, -0.055]]) mesh(box(w, h, d), m, 0, 1.222 + k * 0.41, 0.17 + k * 0.91, g).rotation.x = -0.42;
  for (const x of [-0.5, 0.5]) mesh(cyl(0.022, 0.03, 1.15, 8), M.brass, x, 1.72, -0.24, g);
  mesh(geo('stand-ring', () => new THREE.TorusGeometry(0.36, 0.035, 8, 36)), M.brass, 0, 2.42, -0.24, g); mesh(cyl(0.02, 0.02, 1.02, 6), M.brass, 0, 2.2, -0.24, g).rotation.z = Math.PI / 2;
  const sign = mesh(geo('stand-sign', () => new THREE.OctahedronGeometry(0.17)), mat(owned ? '#ffc27a' : '#6a7078', { basic: true }), 0, 2.42, -0.24, g); sign.scale.set(1, 1.35, 0.35);
  packTown(g);
  const s = mesh(new THREE.PlaneGeometry(1.1, 0.66), terminalScreen(owned), 0, 1.222, 0.17, g); s.rotation.x = -0.42; s.castShadow = false;
  const holo = pivot(0, 2.9, 0, g); holo.visible = false; g.userData.holo = holo;
  return g;
};

// ---------- In the street ----------
const WALKWAY = { x0: 108.4, x1: 117.2, z: 113.1, w: 1.5, speed: 62 }; // two bands side by side: the first runs into town, the second out
const VENDING = { x: 104.4, z: 114.7, turn: 0.75, near: false, n: 0 }, WRONG_NAMES = ['Kevin', 'Margaret', 'Unit Seven', 'Grandmother', 'Captain Brann', 'Valued Fern'];
function buildFurniture(group) {
  const M = hallMats(), g = new THREE.Group(), rnd = seededRandom(12), add = (ge, m, x, y, z, ry = 0, to = g) => { const o = mesh(ge, m, x, y, z, to); o.rotation.y = ry; return o; };
  const tubs = [[97.2, 102.6], [109.4, 104.2], [101.6, 117.4], [106.6, 97.4], [112.2, 118.6]], trees = [];
  for (const [x, z] of tubs) { // orange trees in white tubs with a bench around them
    add(geo('tub', () => new THREE.LatheGeometry([[0, 0], [0.7, 0], [0.78, 0.1], [0.86, 0.62], [0.92, 0.66], [0.92, 0.72], [0.8, 0.72], [0.78, 0.62], [0, 0.62]].map(q => new THREE.Vector2(...q)), 32)), M.white, x, 0, z); add(geo('tub-soil', () => new THREE.CircleGeometry(0.8, 24).rotateX(-Math.PI / 2)), M.soil, x, 0.63, z);
    const seat = add(geo('tub-seat', () => { const s = new THREE.RingGeometry(0.96, 1.42, 32, 1, 0, Math.PI * 1.35); s.rotateX(-Math.PI / 2); return s; }), M.wood, x, 0.44, z, rnd() * 6); add(geo('tub-edge', () => new THREE.TorusGeometry(1.42, 0.035, 6, 40, Math.PI * 1.35).rotateX(-Math.PI / 2)), M.wood, x, 0.42, z, seat.rotation.y);
    for (let k = 0; k < 4; k++) { const a = -(seat.rotation.y) + k / 3 * Math.PI * 1.25 + 0.1; add(cyl(0.03, 0.03, 0.42, 6), M.dark, x + Math.cos(-a) * 1.2, 0.21, z + Math.sin(-a) * -1.2); }
    trees.push([x, z, 0.62 + rnd() * 0.12, rnd() * 6]);
  }
  { // mood: small frosted pines, no orange trees; all their pieces are one body, so they cost one call and one for the shadow
    const body = DECOR_DEFS.snowpine.parts.map(q => { const a = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(), C = a.attributes.color, n = a.attributes.position.count, out = new Float32Array(n * 3), c = q.material.color; for (let i = 0; i < n; i++) { out[i * 3] = c.r * (C ? C.getX(i) : 1); out[i * 3 + 1] = c.g * (C ? C.getY(i) : 1); out[i * 3 + 2] = c.b * (C ? C.getZ(i) : 1); } for (const k of Object.keys(a.attributes)) if (k !== 'position' && k !== 'normal') a.deleteAttribute(k); a.setAttribute('color', new THREE.BufferAttribute(out, 3)); return a; });
    const im = new THREE.InstancedMesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(body)), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })), trees.length); trees.forEach(([x, z, s, r], i) => { dummy.position.set(x, 0.62, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(s * 0.5); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; group.add(im);
  }
  // Lamps: a slim stem with a warm glass bell.
  const bells = []; for (const [x, z] of HALL_LAMPS) { add(cyl(0.035, 0.05, 2.7, 8), M.brass, x, 1.35, z); add(cyl(0.16, 0.2, 0.08, 12), M.dark, x, 0.04, z); add(geo('bell', () => new THREE.LatheGeometry([[0.02, 0.3], [0.1, 0.28], [0.17, 0.16], [0.2, 0], [0, 0]].map(q => new THREE.Vector2(...q)), 16)), M.lamp, x, 2.56, z); bells.push([x, 2.6, z]); }
  for (const [x, y, z] of bells) group.add(glow('#ffc27a', 2.2, x, y, z, null, 0.32));
  // Moving walkway.
  const W = WALKWAY, L = W.x1 - W.x0, mid = (W.x0 + W.x1) / 2; for (const s of [-1, 0, 1]) { add(box(L, 0.16, 0.12), M.brass, mid, 0.06, W.z + s * (W.w + 0.1)); if (s) { add(box(L - 0.6, 0.05, 0.09), M.dark, mid, 0.92, W.z + s * (W.w + 0.1)); add(box(L - 0.8, 0.78, 0.02), M.glass, mid, 0.5, W.z + s * (W.w + 0.1)); for (const x of [W.x0 + 0.3, W.x1 - 0.3]) add(cyl(0.05, 0.05, 0.9, 8), M.brass, x, 0.45, W.z + s * (W.w + 0.1)); } } for (const x of [W.x0, W.x1]) add(box(0.36, 0.09, W.w * 2 + 0.3), M.brass, x, 0.04, W.z);
  const band = cityTexture('band', 64, 128, (c, w, h) => { c.fillStyle = '#3a4048'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#30353c' : '#474e58'; c.fillRect(0, i * 8, w, 5); } c.strokeStyle = '#d8a85a'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, 80); c.lineTo(32, 56); c.lineTo(44, 80); c.stroke(); });
  R.city.bands = [-1, 1].map(s => { const t = track(band.clone()); t.needsUpdate = true; const ge = track(new THREE.PlaneGeometry(W.w, L)); ge.rotateX(-Math.PI / 2); ge.rotateY(s < 0 ? Math.PI / 2 : -Math.PI / 2); t.repeat.set(1, L / 2); const o = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); o.position.set(mid, 0.075, W.z + s * (W.w / 2 + 0.05)); o.receiveShadow = true; group.add(o); return t; });
  // The vending pillar: a friendly brass-capped column with a warm window full of soup.
  const v = new THREE.Group(); v.position.set(VENDING.x, 0, VENDING.z); v.rotation.y = VENDING.turn; mesh(geo('vend', () => new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.52, 0.12], [0.44, 0.2], [0.44, 1.9], [0.5, 1.98], [0.46, 2.12], [0.3, 2.26], [0, 2.3]].map(q => new THREE.Vector2(...q)), 28)), M.white, 0, 0, 0, v); mesh(geo('vend-ring', () => new THREE.TorusGeometry(0.47, 0.035, 8, 32).rotateX(Math.PI / 2)), M.brass, 0, 1.92, 0, v); mesh(geo('vend-ring', null), M.brass, 0, 0.2, 0, v);
  mesh(geo('vend-win', () => new THREE.CylinderGeometry(0.452, 0.452, 0.82, 20, 1, true, -0.62, 1.24)), new THREE.MeshBasicMaterial({ map: cityTexture('soup', 256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffdca0'); g.addColorStop(1, '#d98a42'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { c.fillStyle = ['#c0432c', '#e8dcc4', '#6a8a4a', '#c0432c'][(i * 3 + j) % 4]; c.fillRect(10 + i * 41, 18 + j * 82, 30, 54); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(10 + i * 41, 34 + j * 82, 30, 16); c.fillStyle = 'rgba(70,40,20,.6)'; c.fillRect(0, 74 + j * 82, w, 6); } }) }), 0, 1.28, 0, v); mesh(box(0.36, 0.2, 0.06), M.dark, 0, 0.58, 0.43, v);
  const eyes = new THREE.Group(); for (const s of [-1, 1]) mesh(sphere(0.045, 10, 8), mat('#2a2e36', { basic: true }), s * 0.13, 2.03, 0.47, eyes); v.add(eyes); g.add(v); R.city.vendEyes = eyes; g.updateMatrixWorld(true); group.add(eyes); eyes.position.set(VENDING.x, 0, VENDING.z); eyes.rotation.y = VENDING.turn;
  // The Hall of Old Things: three glass cases.
  for (let i = 0; i < 3; i++) { const [x, z, ry] = OLD_CASES[i], q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; q.scale.setScalar(0.84); mesh(box(1.5, 0.8, 0.8), M.wood, 0, 0.4, 0, q); mesh(box(1.6, 0.06, 0.9), M.brass, 0, 0.83, 0, q); const gl = mesh(box(1.44, 1.1, 0.74), M.glass, 0, 1.41, 0, q); gl.castShadow = false; mesh(box(1.5, 0.05, 0.8), M.brass, 0, 1.98, 0, q); mesh(box(1.2, 0.03, 0.1), M.lamp, 0, 1.94, 0.2, q); mesh(box(0.5, 0.14, 0.03), M.brass, 0, 0.62, 0.42, q); g.add(q);
    if (i === 0) { const s = makeWeaponModel(WEAPONS.scrap_spear); s.scale.setScalar(0.5); s.rotation.set(0, 0, 1.45); s.position.set(-0.1, 1.2, 0); q.add(s); }
    if (i === 1) { const pic = new THREE.Mesh(track(new THREE.PlaneGeometry(1.0, 0.74)), new THREE.MeshStandardMaterial({ map: childPicture(), roughness: 0.9 })); pic.position.set(0, 1.32, 0.05); pic.rotation.x = -0.2; q.add(pic); mesh(box(1.08, 0.82, 0.03), M.wood, 0, 1.32, 0.02, q).rotation.x = -0.2; } }
  // A cafe corner, crates of flowers, a patrol skiff under a snow cover.
  for (const [x, z] of [[99.6, 114.6], [98.0, 116.4]]) { add(cyl(0.42, 0.42, 0.04, 20), M.wood, x, 0.76, z); add(cyl(0.04, 0.06, 0.74, 8), M.dark, x, 0.38, z); for (let k = 0; k < 3; k++) { const a = k * 2.1 + x; add(cyl(0.19, 0.17, 0.05, 14), M.wood, x + Math.cos(a) * 0.82, 0.47, z + Math.sin(a) * 0.82); add(cyl(0.03, 0.05, 0.45, 6), M.dark, x + Math.cos(a) * 0.82, 0.23, z + Math.sin(a) * 0.82); } add(cyl(0.05, 0.04, 0.1, 10), M.white, x + 0.12, 0.83, z); }
  { const s = new THREE.Group(); s.position.set(115.6, 0, 122.6); s.rotation.y = 0.5; const q = mesh(geo('covered', () => { const b = new THREE.SphereGeometry(1, 28, 16), a = b.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), f = Math.sin(Math.atan2(z, x) * 13) * 0.05 * (1 - Math.max(0, y)); a.setXYZ(i, x * (1.9 + f), Math.max(-0.02, y > 0 ? y * (0.7 + 0.35 * Math.exp(-Math.pow((x + 0.2) * 2.4, 2))) : y * 0.4 + 0.2 * Math.abs(f)), z * (0.95 + f)); } b.computeVertexNormals(); return b; }), mat('#6f7b8c', { rough: 0.95 }), 0, 0.22, 0, s); for (const k of [-1, 1]) mesh(geo('runner', () => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.7, 0.05, 0], [0, 0.04, 0], [1.7, 0.05, 0], [2.2, 0.35, 0]].map(q => new THREE.Vector3(...q))), 16, 0.05, 6); return t; }), M.dark, 0, 0, k * 0.72, s); g.add(s); }
  g.traverse(o => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });
  group.add(packTown(g));
}
const OLD_CASES = [[96.7, 116.6, 0.62], [95.2, 114.9, 0.98], [94.3, 112.8, 1.32]]; // x, z, facing
// "Artist unknown": a small ship on a water tower, in wax crayon.
function childPicture() {
  return cityTexture('child', 384, 284, (c, w, h) => { const rnd = seededRandom(3), wob = () => (rnd() - 0.5) * 5; c.fillStyle = '#f3ead2'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; const line = (col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; for (let k = 0; k < 2; k++) { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + wob(), y + wob())); c.stroke(); } };
    for (let i = 0; i < 60; i++) line('#8fc0e0', 5, [[i * 7, 6 + rnd() * 20], [i * 7 - 12, 50 + rnd() * 30]]); for (let i = 0; i < 70; i++) line('#6fa04a', 5, [[i * 6, h - 6], [i * 6 + 5, h - 34 - rnd() * 14]]);
    line('#7a5a3a', 8, [[150, 250], [168, 150]]); line('#7a5a3a', 8, [[238, 250], [222, 150]]); line('#7a5a3a', 6, [[158, 205], [232, 205]]); for (let i = 0; i < 12; i++) line('#a8705a', 7, [[152 + i * 7.5, 150], [152 + i * 7.5, 108]]);
    for (let i = 0; i < 9; i++) line('#d84a3a', 7, [[140 + i * 12, 92 - Math.abs(i - 4) * 3], [146 + i * 12, 78 + Math.abs(i - 4) * 2]]); line('#33383f', 5, [[132, 92], [190, 58], [262, 88], [196, 100], [132, 92]]); line('#f0b83a', 9, [[330, 44], [350, 40], [344, 58], [330, 44]]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line('#f0b83a', 5, [[340 + Math.cos(a) * 26, 48 + Math.sin(a) * 26], [340 + Math.cos(a) * 40, 48 + Math.sin(a) * 40]]); }
    line('#5a4a8a', 6, [[70, 246], [70, 212]]); line('#5a4a8a', 5, [[58, 226], [84, 222]]); c.strokeStyle = '#5a4a8a'; c.beginPath(); c.arc(70, 202, 10, 0, TAU); c.stroke(); line('#7a7a7a', 5, [[86, 250], [92, 186]]); });
}

// ---------- Above ----------
function buildTraffic(group) {
  // Pods in two lanes: pearl bodies, a warm light in front, a soft one behind.
  const pod = [], col = [], push = (g, c) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); const a = new Float32Array(n.attributes.position.count * 4); for (let i = 0; i < a.length; i += 4) a.set(c, i); n.setAttribute('paint', new THREE.BufferAttribute(a, 4)); pod.push(n); };
  push(placed(new THREE.SphereGeometry(1, 12, 8), 0, 0, 0, 0, 0, 0, 0.72, 0.42, 2.1), [0.93, 0.91, 0.87, 0]); push(placed(new THREE.SphereGeometry(1, 10, 6), 0, -0.2, -0.5, 0, 0, 0, 1.15, 0.12, 0.9), [0.55, 0.42, 0.26, 0]); push(placed(new THREE.BoxGeometry(0.1, 0.04, 2.4), 0, -0.41, 0.1), [1.0, 0.72, 0.4, 1]); push(placed(new THREE.SphereGeometry(1, 10, 6), 0, 0.24, 0.35, 0, 0, 0, 0.55, 0.42, 1.05), [0.95, 0.7, 0.42, 0.75]); push(placed(new THREE.SphereGeometry(0.2, 6, 5), 0, -0.02, 2.05, 0, 0, 0, 2.2, 0.7, 0.8), [1.0, 0.9, 0.7, 1]); push(placed(new THREE.SphereGeometry(0.16, 6, 5), 0, 0.05, -2.08, 0, 0, 0, 2.4, 0.6, 0.8), [0.95, 0.42, 0.26, 1]);
  const g = track(THREE.BufferGeometryUtils.mergeBufferGeometries(pod)), n = 40, fly = new Float32Array(n * 4), rnd = seededRandom(31);
  const m = new THREE.ShaderMaterial({ uniforms: { T: SC_TIME, sun: { value: R.sun.color }, sky: { value: R.skyTop }, fogC: { value: R.scene.fog.color }, dir: { value: new THREE.Vector3(...lookOf(G.planet).sunDir).normalize() } },
    vertexShader: `attribute vec4 fly; attribute vec4 paint; uniform float T; varying vec4 vC; varying vec3 vN; varying float vD;
      vec3 lane(float k, float a) { return k < 0.5 ? vec3(92.0 + 66.0 * cos(a) + 9.0 * cos(a * 3.0), 33.0 + 3.0 * sin(a * 2.0), 92.0 + 44.0 * sin(a) + 7.0 * sin(a * 2.0)) : vec3(84.0 + 92.0 * cos(-a), 47.0 + 4.0 * sin(a * 2.0 + 1.0), 70.0 + 84.0 * sin(-a)); }
      void main() { float a = fly.y + T * fly.z; vec3 c = lane(fly.x, a), f = normalize(lane(fly.x, a + 0.01) - c), r = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, r); c += r * (fly.w - 0.5) * 1.2 + vec3(0.0, 9.0 + 6.0 * fly.x, 0.0) + u * sin(T * 0.9 + fly.y * 20.0) * 0.12;
        vec3 q = position; vec4 mv = viewMatrix * vec4(c + (r * q.x + u * q.y + f * q.z) * 0.55, 1.0); vN = r * normal.x + u * normal.y + f * normal.z; vC = paint; vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec4 vC; varying vec3 vN; varying float vD; uniform vec3 sun, sky, fogC, dir; void main() { vec3 n = normalize(vN); vec3 c = vC.rgb * mix(sun * max(dot(n, dir), 0.0) * 1.3 + mix(sky, fogC, 0.5) * (0.75 + 0.3 * n.y) + vec3(0.30, 0.19, 0.11) * max(-n.y, 0.0), vec3(2.6), vC.a); gl_FragColor = vec4(mix(c, fogC, (1.0 - exp(-vD * 0.0055)) * (1.0 - 0.6 * vC.a)), 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` });
  const im = new THREE.InstancedMesh(g, m, n); for (let i = 0; i < n; i++) { const k = i % 2, gap = Math.floor(i / 2) / (n / 2) * TAU; fly.set([k, gap + rnd() * 0.1, 0.055 - k * 0.012, rnd()], i * 4); im.setMatrixAt(i, dummy.matrix); }
  g.setAttribute('fly', new THREE.InstancedBufferAttribute(fly, 4)); im.frustumCulled = false; group.add(im);
  // The freight barge: slow, long, with a shadow that slides over the town. The shadow has its own hull, close to the ground.
  const M = hallMats(), hull = new THREE.Group(), H = q => mesh(q, M.white, 0, 0, 0, hull);
  H(loft([{ y: -17, rx: 1.2, rz: 0.6 }, { y: -15, rx: 3.4, rz: 1.7 }, { y: -6, rx: 4.4, rz: 2.2 }, { y: 8, rx: 4.2, rz: 2.1 }, { y: 14, rx: 2.6, rz: 1.5 }, { y: 17.5, rx: 0.5, rz: 0.4 }].map(s => s), 24, 3)).rotation.set(Math.PI / 2, 0, 0); for (let i = 0; i < 6; i++) { const q = mesh(box(6.4, 1.5, 3.4), i % 2 ? M.wood : M.brass, 0, -2.5, -11 + i * 4.1, hull); q.castShadow = false; } for (let i = 0; i < 7; i++) for (const s of [-1, 1]) mesh(box(0.12, 0.3, 1.5), M.lamp, s * 4.36, 0.2, -11 + i * 3.4, hull); mesh(sphere(0.5, 10, 8), M.lamp, 0, -1.2, 16, hull);
  const barge = new THREE.Group(); barge.add(packTown(hull)); barge.traverse(o => { o.castShadow = false; }); group.add(barge); R.city.barge = barge;
  const sh = new THREE.Mesh(track(new THREE.BoxGeometry(8, 0.4, 33)), M.white); sh.castShadow = true; sh.layers.set(2); group.add(sh); R.city.bargeShade = sh;
}

// ---------- The lake where time has stopped ----------
// The wave is one sheet folded over itself. Three shapes: hanging, falling, and lying as a crown of ice; the graphics card mixes them.
const WAVE = {
  hang: [[0, -0.03], [3.2, 0.15], [4.9, 0.39], [4.2, 0.63], [1.2, 0.8], [-3.3, 0.81], [-6.9, 0.69], [-9.2, 0.45], [-9.0, 0.69], [-5.2, 0.92], [0.4, 1.0], [6, 0.93], [11.5, 0.66], [17, 0.3], [24, -0.06]],
  fall: [[-3, -0.03], [-2.4, 0.08], [-2.6, 0.2], [-4.2, 0.3], [-7.2, 0.33], [-11, 0.26], [-14, 0.12], [-16, -0.03], [-15.4, 0.2], [-11, 0.42], [-4.6, 0.52], [2, 0.47], [8.5, 0.32], [15, 0.14], [24, -0.06]],
  lie: [[0.6, -0.03], [1.0, 0.03], [1.1, 0.07], [0.9, 0.11], [0.5, 0.15], [0.0, 0.19], [-0.8, 0.235], [-1.7, 0.27], [-0.6, 0.262], [0.5, 0.235], [2, 0.2], [4.6, 0.15], [8.5, 0.1], [14, 0.05], [24, -0.06]],
};
function buildWave() {
  const nu = 110, nv = 60, L = LAKE, shapes = {}, A = [], S = [], foam = [], rnd = seededRandom(5), jag = Array.from({ length: nu + 1 }, () => rnd());
  for (const k in WAVE) {
    const cv = new THREE.CatmullRomCurve3(WAVE[k].map(q => new THREE.Vector3(q[0], q[1] * L.high, 0)), false, 'centripetal'), row = Array.from({ length: nv + 1 }, (_, j) => cv.getPoint(j / nv)), P = [];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 - 1, a = L.mid + u * L.span, end = 1 - Math.pow(Math.abs(u), 2.6), swell = 0.86 + 0.1 * Math.sin(i * 0.21 + 1) + 0.05 * Math.sin(i * 0.53), spike = 0.75 + 0.6 * jag[i] * (i % 2 ? 1 : 0.35);
      for (let j = 0; j <= nv; j++) {
        const q = row[j], lip = Math.exp(-Math.pow((j / nv - 0.48) * 9, 2)), hgt = k === 'lie' ? (0.35 + 0.65 * end) * mix(1, spike, sstep(0.02, 0.2, q.y / L.high)) : end * swell;
        const rib = k === 'hang' ? 0.22 * Math.sin(a * 46 + j * 0.12) * sstep(0.02, 0.15, j / nv) * (1 - sstep(0.5, 0.62, j / nv)) + lip * (0.9 * Math.sin(a * 21) + 0.6 * Math.sin(a * 53 + 2)) : lip * 0.9 * Math.sin(a * 27);
        const r = L.foot + q.x * (k === 'lie' ? 1 : 0.35 + 0.65 * end) - rib * 0.55, y = q.y * hgt + (k === 'hang' ? lip * 0.7 * Math.sin(a * 33 + 1) : 0);
        const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r, g = q.x > 1.5 && j > nv / 2 ? hillAt(x, z) * sstep(1.5, 9, q.x) : 0;
        P.push(x, Math.max(-0.6, y + g * 0.9 - (1 - end) * 1.2), z);
        if (k === 'hang') { S.push(a * L.foot, j / nv); foam.push(end); }
      }
    }
    shapes[k] = P;
  }
  const idx = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j, q = p + nv + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = track(new THREE.BufferGeometry()), T = new THREE.BufferGeometry(); T.setIndex(idx);
  const normals = P => { T.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); T.computeVertexNormals(); return T.attributes.normal.array.slice(); };
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(shapes.hang, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normals(shapes.hang), 3)); g.setAttribute('pB', new THREE.Float32BufferAttribute(shapes.fall, 3)); g.setAttribute('pC', new THREE.Float32BufferAttribute(shapes.lie, 3)); g.setAttribute('nB', new THREE.Float32BufferAttribute(normals(shapes.fall), 3)); g.setAttribute('nC', new THREE.Float32BufferAttribute(normals(shapes.lie), 3)); g.setAttribute('sheet', new THREE.Float32BufferAttribute(S, 2)); T.dispose();
  const blend = `float k1 = smoothstep(0.0, 0.62, uLake.x), k2 = smoothstep(0.62, 1.0, uLake.x);\n`;
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => {
    s.uniforms.uLake = LAKE_TIME; s.uniforms.uSunD = R.skyUniforms.sunDir; s.uniforms.uSunC = { value: R.sun.color };
    s.vertexShader = 'attribute vec3 pB, pC, nB, nC; attribute vec2 sheet; uniform vec4 uLake; varying vec2 vSheet; varying vec3 vWp;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `${blend} vec3 objectNormal = normalize(mix(mix(normal, nB, k1), nC, k2));\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = mix(mix(position, pB, k1), pC, k2); transformed.y += 0.5 * sin(k1 * 3.14159) * (1.0 - k2) * sin(sheet.x * 1.7 + sheet.y * 20.0); vSheet = sheet; vWp = transformed;');
    s.fragmentShader = `uniform vec4 uLake; uniform vec3 uSunD, uSunC; varying vec2 vSheet; varying vec3 vWp; ${HZ_NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      float run = uLake.z * 0.9, v = vSheet.y, frozen = smoothstep(0.7, 1.0, uLake.x);
      vec2 fl = vec2(vSheet.x * 0.9, v * 9.0 - run);
      float streak = n2(vec2(fl.x * 1.6 + n2(fl * 0.6) * 1.4, fl.y * 0.55)) * 0.6 + n2(vec2(fl.x * 5.0, fl.y * 1.3)) * 0.4;
      float lip = exp(-pow((v - 0.5) * 8.5, 2.0)), lace = smoothstep(0.50, 0.72, streak + lip * 0.42 - 0.12 + 0.2 * smoothstep(0.1, 0.0, v));
      float thin = exp(-pow((v - 0.44) * 4.2, 2.0));
      vec3 body = mix(vec3(0.012, 0.085, 0.13), vec3(0.03, 0.34, 0.42), thin * 0.9 + 0.1 * streak);
      diffuseColor.rgb = mix(body, vec3(0.78, 0.9, 0.95), clamp(lace * (0.35 + 0.65 * max(lip, smoothstep(0.62, 0.95, v))), 0.0, 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.66, 0.78), frozen * 0.55);
      float snowy = smoothstep(0.62, 0.8, v) * smoothstep(0.35, 0.6, n2(vWp.xz * 0.3)) ; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.97), snowy * 0.85);
    `).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.1, 0.75, clamp(lace + snowy, 0.0, 1.0));')
      .replace('#include <emissivemap_fragment>', `vec3 vd = normalize(vWp - cameraPosition); float back = pow(max(dot(vd, normalize(uSunD)), 0.0), 3.0) * 0.9 + 0.28; // light comes through where the water is thin
      totalEmissiveRadiance += vec3(0.05, 0.62, 0.62) * thin * back * (1.0 - lace * 0.7) * (0.55 + 0.45 * uSunC) * mix(0.85, 0.35, frozen) * (0.8 + 0.4 * n2(vSheet * vec2(0.8, 14.0)));`);
  };
  m.customProgramCacheKey = () => 'wave';
  const wave = iceWave() || new THREE.Mesh(g, m); wave.castShadow = false; wave.receiveShadow = false; wave.frustumCulled = false; R.world.add(wave); R.lakeWave = wave;

  // Beads of spray under the lip and all over the bay, and snow crystals as big as plates.
  const bead = track(new THREE.OctahedronGeometry(1, 0)), nb = 420, nf = 64, rx = seededRandom(8), put = (im, i, x, y, z, s, seed) => { dummy.position.set(x, y, z); dummy.rotation.set(seed * 6, seed * 17, seed * 29); dummy.scale.set(s, s * (1 + seed * 0.8), s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); };
  const fallVert = spin => `#include <begin_vertex>\n float seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.2))) * 43758.5), tt = max(0.0, uLake.y - seed * 1.6); ${spin ? 'float drop = min(tt * (0.5 + seed * 0.6), instanceMatrix[3].y - 0.08); float an = tt * (0.6 + seed) * step(0.001, instanceMatrix[3].y - 0.08 - drop); transformed.xz = mat2(cos(an), -sin(an), sin(an), cos(an)) * transformed.xz;' : 'float drop = 4.9 * tt * tt; transformed *= step(drop, instanceMatrix[3].y);'}`;
  const falling = (mt, spin) => { mt.onBeforeCompile = s => { s.uniforms.uLake = LAKE_TIME; s.vertexShader = 'uniform vec4 uLake;\n' + s.vertexShader.replace('#include <begin_vertex>', fallVert(spin)).replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); mvPosition.y -= drop; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;'); }; mt.customProgramCacheKey = () => 'lakefall' + spin; return mt; };
  const beads = new THREE.InstancedMesh(bead, falling(new THREE.MeshStandardMaterial({ color: '#bfeaf2', roughness: 0.08, metalness: 0.1, envMapIntensity: 2, emissive: '#2a7f8a', emissiveIntensity: 0.5 }), 0), nb);
  for (let i = 0; i < nb; i++) { const u = (rx() * 2 - 1) * 0.9, a = L.mid + u * L.span, near = i < nb * 0.6, r = near ? L.foot - 7.5 - rx() * 4.5 : rx() * 17, y = near ? 5.5 + rx() * 11 * (1 - Math.pow(Math.abs(u), 2.6)) : 1.4 + Math.pow(rx(), 1.6) * 9; put(beads, i, L.x + Math.cos(near ? a : rx() * TAU) * r, y, L.z + Math.sin(near ? a : rx() * TAU) * r, 0.022 + Math.pow(rx(), 5) * 0.09, rx()); }
  const flakeT = cityTexture('flake', 128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = '#ffffff'; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -56); c.stroke(); for (const [y, l] of [[-18, 13], [-32, 18], [-45, 10]]) for (const s of [-1, 1]) { c.lineWidth = 4; c.beginPath(); c.moveTo(0, y); c.lineTo(s * l, y - l * 0.62); c.stroke(); } } c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 7; i++) c[i ? 'lineTo' : 'moveTo'](Math.cos(i / 6 * TAU) * 13, Math.sin(i / 6 * TAU) * 13); c.stroke(); }); flakeT.generateMipmaps = false; flakeT.minFilter = THREE.LinearFilter;
  const flakes = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), falling(new THREE.MeshStandardMaterial({ map: flakeT, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.2, metalness: 0.2, envMapIntensity: 2.4, emissive: '#9fd8e8', emissiveIntensity: 0.28 }), 1), nf);
  for (let i = 0; i < nf; i++) { const a = rx() * TAU, r = 3 + Math.sqrt(rx()) * 16; dummy.position.set(L.x + Math.cos(a) * r, 0.7 + Math.pow(rx(), 1.3) * 4.6, L.z + Math.sin(a) * r); dummy.rotation.set(rx() * 6, rx() * 6, rx() * 6); dummy.scale.setScalar(0.24 + rx() * 0.3); dummy.updateMatrix(); flakes.setMatrixAt(i, dummy.matrix); }
  for (const im of [beads, flakes]) { im.frustumCulled = false; R.world.add(im); } R.lakeBits = [beads, flakes];
  buildStoppedBirds();
}
// A flock caught in the middle of a turn. When time comes back it finishes the turn and is gone over the hills.
function buildStoppedBirds() {
  if (!R.flock) return;
  const g = track(R.flock.geometry.clone()), n = 13, fly = new Float32Array(n * 4), rnd = seededRandom(66), im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uLake: LAKE_TIME, uC: { value: new THREE.Color('#1d2a3c') }, uFog: { value: R.scene.fog.color } },
    vertexShader: `attribute vec4 fly; uniform vec4 uLake; varying float vD, vS;
      void main() { float t = max(0.0, uLake.y - fly.w * 0.5), go = t * t * 0.9 + t * 1.2, a = fly.x + min(go * 0.22, 2.2), r = fly.y + go * 1.1;
        float beat = sin(fly.x * 9.0 + fly.w * 40.0 + t * 15.0); vec3 p = position * (0.5 + fly.w * 0.22); float w = abs(position.x); p.y += (beat * 0.6 * w + 0.1 * w) * 0.6; p.y += p.x * 0.55;
        vec2 dir = vec2(-sin(a), cos(a)), right = vec2(dir.y, -dir.x); vec3 c = vec3(${LAKE.x.toFixed(1)} + cos(a) * r, fly.z + go * 0.75, ${LAKE.z.toFixed(1)} + sin(a) * r); c.xz += right * p.x - dir * p.z; c.y += p.y;
        vS = 0.8 + 0.4 * beat * sign(position.x); vec4 mv = viewMatrix * vec4(c, 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; if (t > 9.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform vec3 uC, uFog; varying float vD, vS; void main() { gl_FragColor = vec4(mix(uC * vS, uFog, 1.0 - exp(-vD * 0.008)), 1.0);
      #include <encodings_fragment>
      }` }), n);
  for (let i = 0; i < n; i++) { const k = i / n; fly.set([k * 2.6 + rnd() * 0.5 - 2.7, 10 + rnd() * 9, 5.5 + k * 7 + rnd() * 4.5, rnd()], i * 4); im.setMatrixAt(i, dummy.matrix); }
  g.setAttribute('fly', new THREE.InstancedBufferAttribute(fly, 4)); im.frustumCulled = false; R.world.add(im); R.lakeBirds = im;
}

// ---------- Houses of the Bright Age ----------
// Two smooth storeys, the upper one leaning out over a timber shopfront, a ribbon of warm rooms all the way round.
// Smooth cast stone, with fine joints: nothing here is old enough to be chipped.
SC_HIDES.shell = { bump: 0.0015, relief: 'float joint = smoothstep(0.012, 0.003, abs(fract(q.y * 1.4 + 0.3) - 0.5)); h = scN(q * 80.0) * 0.3 - joint;', paint: 'diffuseColor.rgb *= (0.93 + 0.1 * scN(q * 3.0)) * (1.0 - 0.35 * joint);' };
BODIES.hub_glacius = { cell: 0.036, hide: 'shell', sculpt(S) {
  S.bone('b', 0, 0, 0); const W = () => S.paint('#46535f', { rough: 0.55 }), P = () => S.paint('#2b3848', { rough: 0.45, metal: 0.3 });
  W(); S.drum('b', [0, 0.38, -0.06], 0.84, 0.4, 0.09, 0.02); S.cutBlock('b', [0, 0.33, 0.78], [0.5, 0.31, 0.34], 0.05, 0.01); S.drum('b', [0.05, 1.03, 0.04], 0.92, 0.34, 0.13, 0.02); P(); S.hoop('b', [0.05, 0.75, 0.04], 0.86, 0.028, 0.01); S.hoop('b', [0.05, 1.34, 0.04], 0.84, 0.03, 0.01);
  W(); S.drum('b', [-0.12, 1.52, -0.1], 0.5, 0.2, 0.1, 0.03); S.carve(q => q.cutBlock('b', [0.05, 1.03, 0.04], [1.2, 0.0, 1.2], 0.001, 0.001)); return {};
} };
function roomsTexture() { // what you see through the ribbon: shelves, plants, lamps, somebody at a table
  return cityTexture('rooms', 1024, 128, (c, w, h) => { const rnd = seededRandom(21); let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd79a'); g.addColorStop(0.55, '#e59a52'); g.addColorStop(1, '#8a4a24'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w;) { const k = rnd(), l = 40 + rnd() * 60; c.fillStyle = `rgba(${90 + rnd() * 50},${46 + rnd() * 24},24,${0.35 + rnd() * 0.3})`;
      if (k < 0.3) { c.fillRect(x, 20, l, h); for (let j = 0; j < 3; j++) for (let q = x + 4; q < x + l - 6; q += 5 + rnd() * 5) { c.fillStyle = ['#7a2f22', '#3f5a44', '#c9b184', '#34495a'][Math.floor(rnd() * 4)]; const t = 14 + rnd() * 9; c.fillRect(q, 50 + j * 30 - t, 4, t); } }
      else if (k < 0.55) { const m = x + l / 2; c.fillStyle = 'rgba(48,30,24,.85)'; c.beginPath(); c.arc(m, 52, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(m - 17, h); c.quadraticCurveTo(m - 15, 64, m, 62); c.quadraticCurveTo(m + 15, 64, m + 17, h); c.fill(); }
      else if (k < 0.75) { const m = x + l / 2; c.strokeStyle = '#4a5a2c'; c.lineWidth = 4; for (let q = 0; q < 9; q++) { c.beginPath(); c.moveTo(m, h - 20); c.quadraticCurveTo(m + (q - 4) * 5, 62, m + (q - 4) * 9, 66 + Math.abs(q - 4) * 6); c.stroke(); } c.fillStyle = '#e8dcc8'; c.fillRect(m - 12, h - 24, 24, 24); }
      else { const m = x + l / 2; c.strokeStyle = 'rgba(60,34,20,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(m, 0); c.lineTo(m, 34); c.stroke(); g = c.createRadialGradient(m, 40, 2, m, 44, 40); g.addColorStop(0, 'rgba(255,248,220,1)'); g.addColorStop(0.25, 'rgba(255,232,180,.7)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(m - 40, 4, 80, 80); }
      x += l; }
  });
}
HUB_TRIM.glacius = function (p, M0, B, C) {
  const M = hallMats(), rooms = M.rooms || (M.rooms = new THREE.MeshBasicMaterial({ map: roomsTexture(), color: '#e8d8c4' })), cx = 0.2, cz = 0.16;
  const band = new THREE.CylinderGeometry(3.6, 3.6, 1.35, 48, 1, true), uv = band.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2.2); p(band, rooms, cx, 4.35, cz);
  p(new THREE.CylinderGeometry(3.72, 3.72, 0.1, 48), M.brass, cx, 3.66, cz); p(new THREE.CylinderGeometry(3.72, 3.72, 0.1, 48), M.brass, cx, 5.04, cz);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p(B(0.07, 1.34, 0.2), M.white, cx + Math.cos(a) * 3.64, 4.35, cz + Math.sin(a) * 3.64, 0, Math.PI / 2 - a); }
  // Timber shopfront set back under the upper floor: glass, a door, a counter with a striped blind.
  p(B(3.9, 2.35, 0.08), rooms, 0, 1.3, 2.36); for (let i = 0; i < 15; i++) if (Math.abs(i - 9.5) > 1.6) p(B(0.07, 2.4, 0.16), M.wood, -1.9 + i * 0.27, 1.3, 2.46); p(B(4.1, 0.16, 0.5), M.wood, 0, 2.52, 2.5); p(B(4.0, 0.12, 0.3), M.brass, 0, 0.1, 2.5);
  p(B(1.0, 2.2, 0.1), M.wood, 0.67, 1.16, 2.52); p(B(0.56, 1.1, 0.12), rooms, 0.67, 1.45, 2.54); p(C(0.03, 0.03, 0.7), M.brass, 0.32, 1.1, 2.62); p(B(1.9, 0.08, 0.5), M.wood, -1.0, 0.98, 2.74); p(B(1.9, 0.9, 0.08), M.white, -1.0, 0.5, 2.92);
  for (let i = 0; i < 8; i++) p(B(0.25, 0.03, 0.95), i % 2 ? M.white : M.stripe || (M.stripe = scanMaterial('#3a3d48', 'weave', 2, { roughness: 0.95 })), -1.88 + i * 0.25, 2.28, 3.0, 0.42);
  // The roof garden: a rail, boxes of green, a lantern.
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; p(C(0.022, 0.022, 0.62), M.brass, cx + Math.cos(a) * 3.1, 5.78, cz + Math.sin(a) * 3.1); } p(new THREE.TorusGeometry(3.1, 0.03, 6, 48), M.brass, cx, 6.08, cz, Math.PI / 2);
  for (const [a, r] of [[0.5, 2.6], [1.25, 2.65], [2.1, 2.6], [5.6, 2.6]]) { p(B(0.95, 0.4, 0.36), M.wood, cx + Math.cos(a) * r, 5.68, cz + Math.sin(a) * r, 0, Math.PI / 2 - a); for (let k = 0; k < 5; k++) p(new THREE.IcosahedronGeometry(0.2 + (k % 3) * 0.05, 1), M.leaf || (M.leaf = mat('#4c5a58', { rough: 0.9, tex: 'leaf' })), cx + Math.cos(a) * r - Math.sin(a) * (k - 2) * 0.19, 5.98 + (k % 2) * 0.08, cz + Math.sin(a) * r + Math.cos(a) * (k - 2) * 0.19); }
  p(new THREE.SphereGeometry(0.3, 16, 12), M.lamp, -0.48, 7.2, -0.4); p(C(0.05, 0.08, 0.5), M.brass, -0.48, 6.95, -0.4);
};

// ---------- Townspeople ----------
const CITIZENS = [ // walk: a loop of points; stand: [x, z, facing]; talk: the two of them share a joke
  { walk: [[118.2, 112.4], [107.4, 112.4], [103.6, 110.2], [101.6, 105.0], [105.4, 102.2], [112.4, 107.6]], speed: 1.35, model: { figure: 'woman', skin: '#9b6a49', shirt: '#7d6547', pants: '#3b434c', hair: 'bob', hairColor: '#241811', wear: ['coat', 'ruff'], over: '#a49780', trim: '#c4bcab', puff: 1 } },
  { walk: [[104.6, 103.4], [98.6, 110.4], [103.4, 112.8], [106.8, 107.2]], speed: 1.15, model: { figure: 'man', skin: '#dcb497', shirt: '#4f646d', pants: '#33383f', hair: 'side', hairColor: '#5e452f', wear: ['jacket', 'scarf'], over: '#4f646d', trim: '#8f6f45', build: { belly: 0.4 } } },
  { stand: [100.5, 115.2, -2.3], talk: 1, model: { figure: 'man', skin: '#5b3a26', shirt: '#b8ae99', pants: '#4f4337', hair: 'dreads', hairColor: '#1a1410', wear: ['robe', 'belt'], over: '#66715f', trim: '#8c7550' } },
  { stand: [99.0, 113.8, 0.9], talk: 1, model: { figure: 'woman', skin: '#e6c4aa', shirt: '#77484c', pants: '#45414a', hair: 'bun', hairColor: '#a39d93', wear: ['skirt', 'shirt', 'glasses'], over: '#77484c', trim: '#b8ab90', build: { hips: 0.7, belly: 0.4 } } },
  { stand: [102.4, 104.0, 0.5], model: { figure: 'stout', beard: 'short', skin: '#b57f5a', shirt: '#a59d8d', pants: '#424d58', hair: 'afro', hairColor: '#17120e', wear: ['vest', 'belt'], over: '#80543a', trim: '#4f382a', build: { limbs: -0.4 } } },
  { stand: [113.9, 109.2, 1.2], model: { figure: 'woman', skin: '#4c301f', shirt: '#b3aa99', pants: '#33383f', hair: 'puffs', hairColor: '#17120e', wear: ['jacket', 'ruff'], over: '#3f5963', trim: '#b9b09f', puff: 1 } },
  { walk: [[95.5, 111.0], [94.2, 110.7], [92.8, 111.6], [93.0, 109.6], [96.4, 109.8], [98.0, 111.6], [97.2, 113.0]], speed: 2.7, model: { figure: 'man', scale: 0.62, skin: '#e4bfa2', shirt: '#96763c', pants: '#465a6e', hair: 'curly', hairColor: '#70401f', wear: ['scarf'], trim: '#7f4031', puff: 1, build: { belly: 0.3, chest: -0.7, jaw: -1, cheeks: 1 } } },
];
function buildCitizens() {
  R.city.people = CITIZENS.map((c, i) => { const m = makeHumanoid(Object.assign({ weapon: 'none' }, c.model)); m.userData.far = c.walk ? c.walk.reduce((s, p, k) => s + Math.hypot(p[0] - c.walk[(k + 1) % c.walk.length][0], p[1] - c.walk[(k + 1) % c.walk.length][1]), 0) : 0; m.userData.off = i * 2.3; if (c.stand) { m.position.set(c.stand[0], 0, c.stand[1]); m.rotation.y = c.stand[2]; } R.world.add(m); return { c, m, walked: i * 7 }; });
  R.city.hv = HUMANS.version;
}
function updateCitizens(dt) {
  const C = R.city, px = G.player.x / PX, pz = G.player.y / PX, near = Math.hypot(px - CITY.x, pz - CITY.z) < 52;
  if (C.hv !== HUMANS.version) { for (const q of C.people) { R.world.remove(q.m); freeMade(q.m); } buildCitizens(); }
  for (const q of R.city.people) {
    if (C.empty) { q.m.visible = false; continue; } // a film wants the street for itself
    const { c, m } = q; const eye = Math.hypot(R.camera.position.x - m.position.x, R.camera.position.z - m.position.z); // nobody walks into the lens
    m.visible = near && !G.prologue && eye > (G.cine ? 3.4 : R.camera.position.y > 1 && Math.hypot(R.camera.position.x - px, R.camera.position.z - pz) > 1.2 ? 2.1 : 0.7); if (!m.visible) continue;
    let speed = 0;
    if (c.walk) {
      const close = ((G.cine || G.dialogue) && eye < 5) || Math.hypot(m.position.x - px, m.position.z - pz) < 1.3; // they wait politely
      let d = q.walked % m.userData.far, k = 0, a, b, l; for (;;) { a = c.walk[k % c.walk.length]; b = c.walk[(k + 1) % c.walk.length]; l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) break; d -= l; k++; }
      const x = mix(a[0], b[0], d / l), z = mix(a[1], b[1], d / l), W = WALKWAY, ride = Math.abs(z - (W.z - W.w / 2)) < W.w / 2 && x > W.x0 && x < W.x1 && b[0] < a[0];
      if (!close) q.walked += dt * (ride ? W.speed / PX : c.speed); speed = close || ride ? 0 : c.speed;
      m.position.set(x, ride ? 0.08 : 0, z); m.rotation.y = lerpAngle(m.rotation.y, close ? Math.atan2(px - x, pz - z) : Math.atan2(b[0] - a[0], b[1] - a[1]), Math.min(1, dt * 6));
    }
    if (m.userData.kind === 'human') animatePerson(m, 0, viewTime() + m.userData.off, { speed, idle: c.talk ? 'Idle_Talking_Loop' : 'Idle_Loop' });
  }
}

// ---------- Building it, and keeping it moving ----------
function buildGlacius() {
  R.city = null; R.lakeWave = null; R.lakeBirds = null; R.lakeBits = null;
  if (!onGlacius()) return;
  const high = new THREE.Group(), flat = new THREE.Group(); R.city = { high, flat, hands: [], bands: [], people: [], page: 0, pageT: 9 };
  buildTowers(high); buildHall(high, flat); buildTraffic(high); buildFloor(flat); buildArch(flat); R.world.add(high, flat);
  buildCitizens(); buildWave(); lakeState(true);
}
// The scanner arch in the yard of the lab, with its bar.
const ARCH = { x: 112, z: 47, ry: 0.5 };
function buildArch(group) {
  const M = hallMats(), g = new THREE.Group(), s = new THREE.Group(); g.position.set(ARCH.x, 0, ARCH.z); g.rotation.y = ARCH.ry; g.add(s);
  mesh(geo('arch', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.3, 0, 0], [-1.42, 1.2, 0], [-1.15, 2.4, 0], [0, 2.95, 0], [1.15, 2.4, 0], [1.42, 1.2, 0], [1.3, 0, 0]].map(q => new THREE.Vector3(...q))), 40, 0.19, 10)), M.white, 0, 0, 0, s); for (const k of [-1, 1]) { mesh(cyl(0.34, 0.4, 0.14, 16), M.dark, k * 1.3, 0.07, 0, s); mesh(box(0.05, 1.5, 0.08), M.lamp, k * 1.22, 1.25, 0.05, s); } mesh(box(0.9, 0.34, 0.12), M.dark, 0, 2.62, 0.16, s); mesh(box(0.7, 0.05, 0.02), M.lamp, 0, 2.62, 0.23, s);
  s.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; }); packTown(s);
  const bar = pivot(-1.12, 1.02, 0, g); mesh(cyl(0.045, 0.045, 2.2, 8), M.stripe || (M.stripe = scanMaterial('#c8643c', 'paint', 2, { roughness: 0.8 })), 1.1, 0, 0, bar).rotation.z = Math.PI / 2; R.city.bar = bar; group.add(g);
}
function lakeState(fresh) {
  const st = G.prog.story, u = LAKE_TIME.value, L = R.lake || (R.lake = {});
  const done = st.step > STEP_AT.g_pylons || R.lake && R.lake.woken, points = st.step === STEP_AT.g_pylons ? st.points.length : 0;
  if (fresh) { L.film = false; L.run = 0; L.woken = false; u.set(done ? 1 : 0, done ? 99 : 0, 0, 1); }
  return { done, points };
}
function updateCity(dt) {
  const C = R.city; if (!C) return;
  const hi = lookMode() || R.cam.mode === 'action' || G.cine || G.title, t = SC_TIME.value, p = G.player, px = p.x / PX, pz = p.y / PX, near = Math.hypot(px - CITY.x, pz - CITY.z) < 60;
  C.high.visible = !!hi;
  if (near) {
    for (const [h, v] of C.hands) h.rotation.x = t * v * (h.position.x > 0 ? 1 : -1) * (h.position.x > 0 ? 1 : 1) + 0.9; 
    C.bands.forEach((b, i) => { b.offset.y = (t * WALKWAY.speed / PX / 2) % 1; });
    if ((C.pageT -= dt) <= 0) { C.pageT = 9.5; C.page = (C.page + 1) % BOARD_PAGES.length; if (hi) { boardWrite(boardPage(C.page)); if (Math.hypot(px - 108.6, pz - 109.3) < 13 && G.running && !G.paused) for (let i = 0; i < 16; i++) flapClick(i * 0.055 + Math.random() * 0.03); } }
    if (C.vendEyes) { const a = Math.atan2(px - VENDING.x, pz - VENDING.z); C.vendEyes.rotation.y = lerpAngle(C.vendEyes.rotation.y, VENDING.turn + clamp(Math.atan2(Math.sin(a - VENDING.turn), Math.cos(a - VENDING.turn)), -1.2, 1.2), Math.min(1, dt * 5)); C.vendEyes.scale.y = (t * 0.37) % 1 < 0.03 ? 0.15 : 1; C.vendEyes.position.y = 2.03 * (1 - C.vendEyes.scale.y); }
  }
  updateCitizens(dt);
  // The barge: one crossing every three minutes.
  const s = ((t / 170 + 0.42) % 1 - 0.5) * 420, b = C.barge, dx = 0.62, dz = 0.785; b.position.set(106 + dx * s, 37, 104 + dz * s); b.rotation.y = Math.atan2(dx, dz); b.visible = Math.abs(s) < 200;
  const sh = C.bargeShade; sh.visible = Math.abs(s) < 70; if (sh.visible) { tmpV.copy(R.sun.position).sub(R.sun.target.position).normalize(); sh.position.set(106 + dx * s + tmpV.x * 24, tmpV.y * 24 + 2, 104 + dz * s + tmpV.z * 24); sh.rotation.y = b.rotation.y; }
  if (sh.visible && Math.hypot(b.position.x - px, b.position.z - pz) < 45 && (C.hum = (C.hum || 0) - dt) <= 0) { C.hum = 2.6; if (AUDIO.ctx && NATURE.out && G.running) { voice('sine', 52, 49, 3.6, 0.16, 0, 0, 1.4); voice('triangle', 104, 98, 3.4, 0.03, 0, 0, 1.2); } }
  // The lake.
  const u = LAKE_TIME.value, L = R.lake, st = lakeState();
  if (!L.film) {
    if (st.done) { u.x = 1; u.y += dt; } else { L.run = [0, 0.05, 0.16, 0.16][st.points]; u.z += dt * L.run; u.x = Math.min(0.035, u.x + dt * L.run * 0.01); }
    const far = Math.hypot(px - LAKE.x, pz - LAKE.z), e = LAKE_EYE.value, k = st.done ? 1 : st.points >= 2 ? 0.75 : 0, f = Math.min(1, dt * 1.6), l = Math.max(1, far); e.x += ((px - LAKE.x) / l * Math.min(1, far / 9) * 1.7 * k - e.x) * f; e.y += ((pz - LAKE.z) / l * Math.min(1, far / 9) * 1.2 * k - e.y) * f; e.z += (k - e.z) * f;
    const c = (t * 0.115) % 1; u.w = st.done ? 1 - 0.96 * Math.pow(Math.max(0, 1 - Math.abs(c - 0.5) * 26), 0.6) : 1;
    const show = far < 75; if (R.lakeBits) { R.lakeBits[0].visible = far < 60 && (!st.done || u.y < 6); R.lakeBits[1].visible = far < 45; } if (R.lakeBirds) R.lakeBirds.visible = show && !(st.done && u.y > 9);
  }
}
function flapClick(when) { if (AUDIO.ctx && NATURE.out) hiss(0.022, 0.05, 'bandpass', 2600, 1500, when, 0.1, 2.2); }
function boardPage(i) {
  const s = G.prog.story, P = BOARD_PAGES[i].slice();
  if (i === 1 && s.step > STEP_AT.g_free) P[2] = 'CRYO LAB      09:20 ON TIME'; if (i === 2 && s.step > STEP_AT.g_free) P[3] = 'FOUND: ONE DR. OREN'; if (i === 2 && s.step > STEP_AT.g_free) P[4] = 'LOST: ONE BOOT'; if (i === 2 && (G.prog.buddy || {}).zap === 4) P[2] = 'FUSES EATEN: 0';
  return P;
}

// What the town does to you: called with the simulation, not with the picture.
function stepCity(dt) {
  if (!R.city || G.kart || G.cine) return;
  const p = G.player, x = p.x / PX, z = p.y / PX, W = WALKWAY;
  if (x > W.x0 && x < W.x1 && Math.abs(z - W.z) < W.w && !(p.lift > 0.3) && !(p.z > 6)) { const d = (z < W.z ? -1 : 1) * W.speed * dt; if (!blockedAt(p.x + d, p.y, 14)) p.x += d; }
  const d = Math.hypot(x - VENDING.x, z - VENDING.z), V = VENDING;
  if (d < 2.5 && !V.near && !G.dialogue) { V.near = true; toast(`Vending pillar: "Welcome back, ${WRONG_NAMES[V.n++ % WRONG_NAMES.length]}! The usual?"`, '#ffd9a0'); sfx('ui'); if (!G.prog.found.g_soup) { G.prog.found.g_soup = 1; dropPickup('potion', p.x + 24, p.y + 18); setTimeout(() => { if (G.running) toast('It gives you a warm can. The label says SOUP-STYLE DRINK.', '#e8e0d0'); }, 1500); } }
  else if (d > 5) V.near = false;
}

// ---------- The moment the lake remembers how to move ----------
function lakeWakes(done) {
  const L = R.lake, u = LAKE_TIME.value, p = G.player, hx = p.x / PX, hz = p.y / PX, once = {}, cx = LAKE.x, cz = LAKE.z; if (!R.city || !L) { done(); return; }
  L.film = true; G.hush = true; stopMusic(); const at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } }, wx = cx + Math.cos(LAKE.mid) * 14, wz = cz + Math.sin(LAKE.mid) * 14;
  G.enemies = G.enemies.filter(e => e.dead || dist(e.x, e.y, cx * PX, cz * PX) > 1000 || e.storyBoss);
  playCine([
    // Nothing. Then one drop falls.
    { dur: 4.2, fov: 50, at: (t, pos, look) => { const k = easeIO(t), a = LAKE.mid + Math.PI + 0.35; pos.set(hx + Math.cos(a) * 3.4, 1.5 + k * 0.2, hz + Math.sin(a) * 3.4); look.set(mix(hx, wx, 0.4 + k * 0.5), 3 + k * 7, mix(hz, wz, 0.4 + k * 0.5)); },
      tick: t => { if (t > 0.55) at('drop', () => { drip(1); }); if (t > 0.8) at('crack', () => { iceCrack(1); shakeCamera(4); }); } },
    // Under the lip: the beads begin to fall.
    { dur: 3.0, fov: 44, at: (t, pos, look) => { pos.set(cx + Math.cos(LAKE.mid + 0.3) * 9, 2.2, cz + Math.sin(LAKE.mid + 0.3) * 9); look.set(cx + Math.cos(LAKE.mid) * 17, 13 - t * 3.5, cz + Math.sin(LAKE.mid) * 17); },
      tick: (t, dt) => { u.y += dt * 0.55; u.z += dt * 0.8 * t; u.x = Math.min(0.12, t * 0.12); if (t > 0.3) at('c2', () => iceCrack(0.8)); if (t > 0.7) at('c3', () => { iceCrack(1.2); shakeCamera(9); }); } },
    // The whole bay: the wave comes down and the birds are gone over your head.
    { dur: 4.6, fov: 56, start: () => { waveRoar(); scoreSwell(3.3, { cut: true, hush: 60 }); }, at: (t, pos, look) => { const k = easeIO(t), a = LAKE.mid + Math.PI - 0.25; pos.set(cx + Math.cos(a) * (19.5 - k * 1.5), 4.6 + k * 2.4, cz + Math.sin(a) * (19.5 - k * 1.5)); look.set(cx + Math.cos(LAKE.mid) * 9, 9 - k * 5.5, cz + Math.sin(LAKE.mid) * 9); },
      tick: (t, dt) => { u.y += dt; u.z += dt * 5; u.x = 0.12 + 0.5 * Math.pow(Math.min(1, t / 0.8), 2.1); R.shake = Math.max(R.shake, 5 + t * 14); if (t > 0.08) at('birds', () => { for (let i = 0; i < 9; i++) CALLS.bird && NATURE.out && setTimeout(() => CALLS.bird(1.6, Math.random() * 1.6 - 0.8), i * 90); }); if (t > 0.74) at('hit', () => { impactFlash(0.8); shakeCamera(26); sfx('impact'); for (let i = 0; i < 60; i++) { const a = LAKE.mid + (Math.random() - 0.5) * 2.4, r = 6 + Math.random() * 9; sparks((cx + Math.cos(a) * r) * PX, (cz + Math.sin(a) * r) * PX, '#dff6fb', 3, 1.6, Math.cos(a + Math.PI) * 5, Math.sin(a + Math.PI) * 5, 2.4); } }); } },
    // Far below, something looks up.
    { dur: 3.8, fov: 44, at: (t, pos, look) => { const k = easeIO(t); pos.set(cx + 4.5 - k * 2, 9.5 - k * 1.2, cz + 9 - k * 2); look.set(cx + 0.4, -1, cz + 3.4 - k * 0.6); },
      tick: (t, dt) => { u.y += dt; u.z += dt * 2; u.x = 0.62; const s = Math.max(0, 1 - Math.abs(t - 0.36) * 7); u.w = 1 - 0.97 * Math.pow(s, 0.5); LAKE_EYE.value.set(t > 0.42 ? 0.55 : 0, t > 0.42 ? 1.1 : 0, t > 0.42 ? 1 : 0); if (t > 0.3) at('deep', () => sfx('colossus', 0.4)); if (t > 0.12) at('time', () => scoreCue('time')); } },
    // The water stands up again around you, and this time it stays.
    { dur: 2.6, fov: 58, at: (t, pos, look) => { const k = easeIO(t), a = LAKE.mid + Math.PI + 0.2; pos.set(cx + Math.cos(a) * 13, 1.8 + k * 0.6, cz + Math.sin(a) * 13); look.set(cx + Math.cos(LAKE.mid) * 20, 4 + k * 1.4, cz + Math.sin(LAKE.mid) * 20); },
      tick: (t, dt) => { u.y += dt; u.z += dt * 2 * (1 - t); u.x = 0.62 + 0.38 * easeIO(Math.min(1, t / 0.7)); for (const q of [0.05, 0.22, 0.4, 0.58]) if (t > q) at('f' + q, () => { iceCrack(0.7 + q); shakeCamera(5); }); } },
  ], () => { L.film = false; L.woken = true; G.hush = false; scoreRelease(); u.x = 1; u.y = Math.max(u.y, 10); u.w = 1; R.cam.ready = false; done(); }, { rare: true });
}
function waveRoar() { if (AUDIO.ctx && NATURE.out) { NATURE.out.gain.setValueAtTime(0.9, AUDIO.ctx.currentTime); hiss(4.6, 0.75, 'lowpass', 120, 1500, 0, 0, 0.7); hiss(3.4, 0.35, 'bandpass', 500, 3800, 1.6, 0.2, 0.6); voice('sine', 44, 30, 4.8, 0.5, 0, 0, 2.6); hiss(3.8, 0.4, 'bandpass', 3400, 500, 4.2, 0, 0.5); } }
function drip(k) { if (AUDIO.ctx && NATURE.out) { NATURE.out.gain.setValueAtTime(0.9, AUDIO.ctx.currentTime); voice('sine', 1250, 2500, 0.09, 0.16 * k, 0, 0, 0.002); voice('sine', 1230, 2400, 0.12, 0.06 * k, 0.21, 0.3, 0.002); } }
function iceCrack(k) { if (AUDIO.ctx && NATURE.out) { NATURE.out.gain.setValueAtTime(0.9, AUDIO.ctx.currentTime); for (let i = 0; i < 5; i++) { const f = rnd2(1500, 3200); voice('sine', f, f * 0.1, 0.5 + i * 0.12, 0.09 * k, i * rnd2(0.03, 0.09), rnd2(-0.8, 0.8), 0.002); hiss(0.05, 0.22 * k, 'highpass', 2400, 900, i * 0.05, rnd2(-0.6, 0.6), 0.8); } voice('sine', 70, 34, 1.2, 0.3 * k, 0, 0, 0.004); } }
