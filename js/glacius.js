// Glacius, the Bright Age: a small town in a glass hall like a railway station, pearl towers on the plateaus around it,
// silent traffic high above, and a lake where time has stopped. Built once when you land; almost everything that moves
// moves on the graphics card. The hall, the towers and the sky are left out in the views from above.

const CITY = { x: 92, z: 32, half: 15, rise: 30, x0: 56, x1: 128 }; // the hall, in metres; its plan is HALL in js/hall.js
const LAKE = { x: 34, z: 32, r: 17, foot: 25, mid: -Math.PI, span: 1.34, high: 43 }; // the wave stands on the far shore, across the axis of the nave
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
  const T = facade(), rnd = seededRandom(4242), walls = [], gold = [];
  const near = [];
  const far = []; for (let i = 0; i < 22; i++) { const a = -0.35 - i / 21 * 2.5 + (rnd() - 0.5) * 0.05, d = 150 + rnd() * 90; far.push([78 + Math.cos(a) * d, 74 + Math.sin(a) * d, 46 + Math.pow(rnd(), 1.6) * 92, 6 + rnd() * 6, ['leaf', 'twins', 'stack', 'leaf'][Math.floor(rnd() * 4)]]); }
  for (const [x, z, h, r, kind] of [...near, ...far]) {
    const g0 = hillAt(x, z), base = x > 0 && x < 140 && z > 0 && z < 140 ? g0 - 1.5 : -8;
    const turn = rnd() * TAU; if (TOWER_LIB.leaf_near) walls.push({ kind, far: !(x > 0 && x < 140 && z > 0 && z < 140), x, y: base, z, turn, h, r }); else for (const g of TOWER_KINDS[kind](h, r, rnd)) walls.push(placed(g, x, base, z, 0, turn));
    if (h > 34) { gold.push(placed(new THREE.CylinderGeometry(0.03, 0.12, h * 0.22, 6), x, base + h * 1.1, z)); gold.push(placed(new THREE.SphereGeometry(0.3, 8, 6), x, base + h * 1.21, z)); }
  }
  const m = new THREE.MeshStandardMaterial({ map: T.wall, emissiveMap: T.lights, emissive: '#ffffff', emissiveIntensity: 2.0, roughness: 0.28, metalness: 0.25, envMapIntensity: 0.9 });
  const add = (list, mt, cast) => { const o = new THREE.Mesh(mergeAll(list), mt); o.castShadow = cast; o.matrixAutoUpdate = false; group.add(o); return o; };
  if (TOWER_LIB.leaf_near) group.add(towerMesh(walls)); else add(walls, m, true).receiveShadow = true;
  if (gold.length) add(gold, mat('#ffd9a0', { basic: true }), false);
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
// A station clock with eleven hours on its face.
function buildClock(group) {
  const M = hallMats(), face = cityTexture('clock', 512, 512, (c, w) => {
    const r = w / 2; c.translate(r, r); c.fillStyle = '#f6f0e2'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#8a6a38'; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, r - 10, 0, TAU); c.stroke();
    c.fillStyle = '#2a2e36'; c.font = '700 58px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 11; i++) { const a = i / 11 * TAU - Math.PI / 2; c.fillText(String(i), Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74); } for (let i = 0; i < 55; i++) { const a = i / 55 * TAU; c.save(); c.rotate(a); c.fillRect(-2, -r * 0.93, 4, i % 5 ? 8 : 18); c.restore(); }
  });
  const g = new THREE.Group(); g.position.set(HALL.clock.x, HALL.clock.y, HALL.clock.z); group.add(g);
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
  ['THE HALL OF OLD THINGS', 'DAY 211     YEAR 3391', '', 'MIND THE CALENDAR.', 'IT UPSETS PEOPLE.'],
  ['DEPARTURES', 'THE WAVE      300 YEARS LATE', 'THE VAULT     CLOSED', 'VERDANT       09:40 BOARDING', 'HAVEN     264 YEARS LATE'],
  ['TODAY', 'VISITORS: 1', 'FUSES EATEN: 3', 'LOST: NOTHING', 'FOUND: ONE BOOT'],
  ['PLEASE STAND CLEAR', 'OF THE PAST.', '', 'IT IS NOT', 'A TOY.'],
];
function boardWrite(lines) {
  const B = R.city.board; if (!B) return;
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
  const im = new THREE.InstancedMesh(g, m, BOARD.cols * BOARD.rows), hang = new THREE.Group(); hang.position.set(HALL.x1 - 7.3, 6.75, HALL.z); hang.rotation.y = Math.PI / 2; group.add(hang); Object.assign(BOARD, { x: hang.position.x, y: 6.75, z: hang.position.z, n: [1, 0] });
  for (let r = 0; r < BOARD.rows; r++) for (let c = 0; c < BOARD.cols; c++) { dummy.position.set((c + 0.5) * cw - W / 2, H / 2 - (r + 0.5) * (ch + 0.06), 0.13); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(r * BOARD.cols + c, dummy.matrix); }
  im.frustumCulled = false; hang.add(im); R.city.board = im;
  const f = new THREE.Group(); mesh(box(W + 0.5, H + 0.4, 0.2), mat('#17191e', { rough: 0.6 }), 0, 0, 0, f); for (const s of [-1, 1]) { mesh(box(0.14, H + 0.5, 0.34), M.brass, s * (W / 2 + 0.28), 0, 0, f); } for (const s of [-1, 1]) mesh(box(W + 0.7, 0.14, 0.34), M.brass, 0, s * (H / 2 + 0.22), 0, f); mesh(box(W, 0.05, 0.12), M.lamp, 0, H / 2 + 0.34, 0.1, f);
  hang.add(packTown(f));
  boardWrite(BOARD_PAGES[0]);
}

// The six worlds and their moons, hung under the roof like a chandelier. Stopped, like all things here, until the lake moves.
const ORRERY = { value: 7.3 };
function buildOrrery(group) {
  const M = hallMats(), g = new THREE.Group(); g.position.set(HALL.orrery.x, HALL.orrery.y, HALL.orrery.z); g.scale.setScalar(1.9); group.add(g);
  const frame = new THREE.Group(); mesh(cyl(0.03, 0.03, 7.6, 6), M.brass, 0, 3.8, 0, frame); mesh(sphere(0.42, 20, 14), M.lamp, 0, 0, 0, frame); g.add(packTown(frame));
  const looks = { haven: '#7fb06a', glacius: '#bcd9ea', verdant: '#3f7a4a', kesh: '#d99a5a', nocturne: '#6f5a9a', pyra: '#b5472c' }, parts = [];
  PLANETS.forEach((q, i) => { const r = 1.05 + i * 0.42, add = (ge, c, glow, x = 0, y = 0) => { const n = ge.index ? ge.toNonIndexed() : ge; n.translate(x, y, 0); n.deleteAttribute('uv'); const k = n.attributes.position.count, col = new Float32Array(k * 3), orb = new Float32Array(k * 4); tmpColor.set(c); for (let j = 0; j < k; j++) { tmpColor.toArray(col, j * 3); orb.set([0.5 / (1 + i * 0.55) * (i % 2 ? -1 : 1), 0.16 * Math.sin(i * 2.1), 0.16 * Math.cos(i * 1.7), glow], j * 4); } n.setAttribute('color', new THREE.BufferAttribute(col, 3)); n.setAttribute('orb', new THREE.BufferAttribute(orb, 4)); parts.push(n); };
    add(new THREE.TorusGeometry(r, 0.014, 4, 56).rotateX(Math.PI / 2), '#b08a4c', 0.25); add(new THREE.SphereGeometry(0.14 + (i % 3) * 0.035, 14, 10), looks[q.id] || '#cccccc', 0.35, r); add(new THREE.SphereGeometry(0.04, 6, 5), '#ffcf90', 1, r + 0.26, 0.05); });
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 }); // every ring turns on the graphics card, at its own pace
  m.onBeforeCompile = s => { s.uniforms.uT = ORRERY; s.vertexShader = 'attribute vec4 orb; uniform float uT; varying float vG; vec3 turn(vec3 p) { float a = uT * orb.x, c = cos(a), n = sin(a); p.xz = vec2(c * p.x + n * p.z, c * p.z - n * p.x); p.y += p.x * orb.y + p.z * orb.z; return p; }\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = turn(objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = turn(position); vG = orb.w;'); s.fragmentShader = 'varying float vG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vG * 1.5;'); };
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

// "Artist unknown": a small ship on a water tower, in wax crayon.
function childPicture() {
  return cityTexture('child', 384, 284, (c, w, h) => { const rnd = seededRandom(3), wob = () => (rnd() - 0.5) * 5; c.fillStyle = '#f3ead2'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; const line = (col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; for (let k = 0; k < 2; k++) { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + wob(), y + wob())); c.stroke(); } };
    for (let i = 0; i < 60; i++) line('#8fc0e0', 5, [[i * 7, 6 + rnd() * 20], [i * 7 - 12, 50 + rnd() * 30]]); for (let i = 0; i < 70; i++) line('#6fa04a', 5, [[i * 6, h - 6], [i * 6 + 5, h - 34 - rnd() * 14]]);
    line('#7a5a3a', 8, [[150, 250], [168, 150]]); line('#7a5a3a', 8, [[238, 250], [222, 150]]); line('#7a5a3a', 6, [[158, 205], [232, 205]]); for (let i = 0; i < 12; i++) line('#a8705a', 7, [[152 + i * 7.5, 150], [152 + i * 7.5, 108]]);
    for (let i = 0; i < 9; i++) line('#d84a3a', 7, [[140 + i * 12, 92 - Math.abs(i - 4) * 3], [146 + i * 12, 78 + Math.abs(i - 4) * 2]]); line('#33383f', 5, [[132, 92], [190, 58], [262, 88], [196, 100], [132, 92]]); line('#f0b83a', 9, [[330, 44], [350, 40], [344, 58], [330, 44]]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line('#f0b83a', 5, [[340 + Math.cos(a) * 26, 48 + Math.sin(a) * 26], [340 + Math.cos(a) * 40, 48 + Math.sin(a) * 40]]); }
    line('#5a4a8a', 6, [[70, 246], [70, 212]]); line('#5a4a8a', 5, [[58, 226], [84, 222]]); c.strokeStyle = '#5a4a8a'; c.beginPath(); c.arc(70, 202, 10, 0, TAU); c.stroke(); line('#7a7a7a', 5, [[86, 250], [92, 186]]); });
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
  for (let i = 0; i < nb; i++) { const u = (rx() * 2 - 1) * 0.9, a = L.mid + u * L.span, near = i < nb * 0.6, r = near ? L.foot - 7.5 - rx() * 5.5 : rx() * 17, y = near ? 6 + rx() * 24 * (1 - Math.pow(Math.abs(u), 2.6)) : 1.4 + Math.pow(rx(), 1.6) * 9; put(beads, i, L.x + Math.cos(near ? a : rx() * TAU) * r, y, L.z + Math.sin(near ? a : rx() * TAU) * r, 0.022 + Math.pow(rx(), 5) * 0.09, rx()); }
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

function buildGlacius() {
  R.city = null; R.lakeWave = null; R.lakeBirds = null; R.lakeBits = null;
  if (!onGlacius()) { hallLightOff(); return; }
  const high = new THREE.Group(), flat = new THREE.Group(); R.city = { high, flat, hands: [], page: 0, pageT: 9 };
  buildTowers(high); buildMuseum(high, flat); buildClock(high); buildBoard(high); buildOrrery(high); buildArch(flat); R.world.add(high, flat);
  buildWave(); lakeState(true); setHall();
}
// The scanner arch: in the porch, between the great door and the inner one.
const ARCH = { x: HALL.arch.x, z: HALL.arch.z, ry: Math.PI / 2 };
function buildArch(group) {
  const M = hallMats(), g = new THREE.Group(), s = new THREE.Group(); g.position.set(ARCH.x, 0, ARCH.z); g.rotation.y = ARCH.ry; g.add(s);
  mesh(geo('arch', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.3, 0, 0], [-1.42, 1.2, 0], [-1.15, 2.4, 0], [0, 2.95, 0], [1.15, 2.4, 0], [1.42, 1.2, 0], [1.3, 0, 0]].map(q => new THREE.Vector3(...q))), 40, 0.19, 10)), M.white, 0, 0, 0, s); for (const k of [-1, 1]) { mesh(cyl(0.34, 0.4, 0.14, 16), M.dark, k * 1.3, 0.07, 0, s); mesh(box(0.05, 1.5, 0.08), M.lamp, k * 1.22, 1.25, 0.05, s); } mesh(box(0.9, 0.34, 0.12), M.dark, 0, 2.62, 0.16, s); mesh(box(0.7, 0.05, 0.02), M.lamp, 0, 2.62, 0.23, s);
  s.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial; }); packTown(s);
  const bar = pivot(-1.12, 1.02, 0, g); mesh(cyl(0.045, 0.045, 2.2, 8), M.stripe || (M.stripe = scanMaterial('#c8643c', 'paint', 2, { roughness: 0.8 })), 1.1, 0, 0, bar).rotation.z = Math.PI / 2; R.city.bar = bar; group.add(g);
}
// Time in the lake: stopped until the key is lifted. A game that has the key finds it moving.
function lakeState(fresh) {
  const st = G.prog.story, u = LAKE_TIME.value, L = R.lake || (R.lake = {}), done = st.step > STEP_AT.g_out || L.woken;
  if (fresh) { L.film = false; L.run = 0; L.woken = false; const d = st.step > STEP_AT.g_out; u.set(d ? 1 : 0, d ? 99 : 0, 0, 1); }
  return { done };
}
function updateCity(dt) {
  const C = R.city; if (!C) return;
  const hi = lookMode() || R.cam.mode === 'action' || G.cine || G.title || CV.cam, t = SC_TIME.value, p = G.player, px = p.x / PX, pz = p.y / PX;
  C.high.visible = !!hi; const st = lakeState(), u = LAKE_TIME.value, L = R.lake;
  for (const [h, v] of C.hands) h.rotation.x = Math.floor(t) * v * (h.position.x > 0 ? 1 : -1) + 0.9; // it ticks
  if (st.done) ORRERY.value += dt;
  if ((C.pageT -= dt) <= 0) { C.pageT = 9.5; C.page = (C.page + 1) % BOARD_PAGES.length; if (hi) { boardWrite(boardPage(C.page)); if (Math.hypot(px - 124, pz - 32) < 9 && G.running && !G.paused) for (let i = 0; i < 16; i++) flapClick(i * 0.055 + Math.random() * 0.03); } }
  viewHall(dt);
  if (!L.film) {
    if (st.done) { u.x = 1; u.y += dt; }
    const far = Math.hypot(px - LAKE.x, pz - LAKE.z), e = LAKE_EYE.value, k = st.done ? 1 : 0, f = Math.min(1, dt * 1.6), l = Math.max(1, far); e.x += ((px - LAKE.x) / l * Math.min(1, far / 9) * 1.7 * k - e.x) * f; e.y += ((pz - LAKE.z) / l * Math.min(1, far / 9) * 1.2 * k - e.y) * f; e.z += (k - e.z) * f;
    const c = (t * 0.115) % 1; u.w = st.done ? 1 - 0.96 * Math.pow(Math.max(0, 1 - Math.abs(c - 0.5) * 26), 0.6) : 0;
    if (R.lakeBits) { R.lakeBits[0].visible = far < 60 && (!st.done || u.y < 6); R.lakeBits[1].visible = far < 45; } if (R.lakeBirds) R.lakeBirds.visible = far < 120 && !(st.done && u.y > 9);
  }
}
function flapClick(when) { if (AUDIO.ctx && NATURE.out) hiss(0.022, 0.05, 'bandpass', 2600, 1500, when, 0.1, 2.2); }
function boardPage(i) { const P = BOARD_PAGES[i].slice(); if (i === 2 && (G.prog.buddy || {}).zap === 4) P[2] = 'FUSES EATEN: 0'; if (i === 1 && G.prog.story.step > STEP_AT.g_out) P[2] = 'THE WAVE      DEPARTED'; return P; }

// What the place does to you: called with the simulation, not with the picture.
function stepCity(dt) { if (G.prog.owe) payDebts(dt); if (R.city) stepHall(dt); }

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
