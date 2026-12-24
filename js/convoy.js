// Kesh, the road that never stops. Five sail wagons, the Long Sail, have kept ahead of the night for forty years.
//
// The trick: the convoy stands still in the middle of the map and the desert is pulled past underneath it. One number, G.roll.v
// (metres a second), is the speed of the ground: its picture, the rocks, the wheels, the dust and the sounds all read it. So
// walking, fighting, friends and saving work on the convoy as they do anywhere else. This file is the picture and the rules of the
// road: the wagons, the deck, the rail, the sand. Who attacks is in js/raiders.js, the story in js/longroad.js.

const CV = {
  x0: 34, x1: 106, z0: 67, z1: 73, mid: 70, h: 3, // the walkable deck: one long strip, three metres above the sand
  at: 0, want: 16, ease: 1.4, night: 0, still: false, world: null, sails: 1, fly: null, props: null, movers: [], t: 0, hush: 0,
};
const WAGON = { tail: 40, arms: 55, shop: 70, jars: 85, prow: 100 };
const onRoad = () => !!(LAND.layout && LAND.layout.flat); // on Kesh
const rolling = () => onRoad() && G.roll.v > 0.5;
const deckRect = () => [CV.x0, CV.z0, CV.x1, CV.z1];
// The bow gets narrower towards its tip.
const deckHalf = x => 3 - Math.max(0, x - 101.5) * 0.42;
const onDeck = (x, z) => x > CV.x0 && x < CV.x1 && Math.abs(z - CV.mid) < deckHalf(x);
// Old Smoke, while she runs alongside (js/longroad.js): a second deck that moves.
const SMOKE = { on: false, x: 52, z: 84, half: [8, 3.4], h: 3.4, tip: 0 };
const smokeRect = () => [SMOKE.x - SMOKE.half[0], SMOKE.z - SMOKE.half[1], SMOKE.x + SMOKE.half[0], SMOKE.z + SMOKE.half[1]];

function setDecks() { // what the shaders lift (js/world.js): a little wider than what you can walk on, so that a spear held over the rail does not drop
  if (!onRoad()) return;
  HILL[DECK] = CV.h; HILL.set([CV.x0 - 1.4, CV.z0 - 1.7, CV.x1 + 2.6, CV.z1 + 1.7], DECK + 4);
  HILL[DECK + 1] = SMOKE.on ? SMOKE.h : 0; HILL[DECK + 2] = SMOKE.on ? SMOKE.tip : 0; const q = smokeRect(); HILL.set([q[0] - 0.8, q[1] - 0.9, q[2] + 0.8, q[3] + 0.9], DECK + 8);
}

// ---------- Where you can be ----------
// deck: 1 on the convoy, 2 on Old Smoke, 0 on the sand. Whoever has no such mark is taken to be where they stand.
function roadKeep(ent, r) {
  const q = r / PX, x0 = ent.x, y0 = ent.y; let x = ent.x / PX, z = ent.y / PX;
  if (ent.over) return false; // falling
  if (CV.still && (ent === G.player || ent.deck === 3) && !(ent === G.player && G.kart) && plankKeep(ent, q)) return false; // js/firstnight.js
  x = ent.x / PX; z = ent.y / PX; const on = ent === G.player && G.kart ? 0 : ent.deck !== undefined ? ent.deck : onDeck(x, z) ? 1 : onSmoke(ent.x, ent.y) ? 2 : 0;
  if (on === 1) {
    const u = clamp(x, CV.x0 + q, CV.x1 - q), h = Math.max(0.3, deckHalf(u) - q), w = clamp(z, CV.mid - h, CV.mid + h); if (ent.type && !ent.dead && (w !== z && (z - w) * ent.kby > 0 && Math.abs(ent.kby) > 95 || u !== x && (x - u) * ent.kbx > 0 && Math.abs(ent.kbx) > 95) && overRail(ent, u !== x ? Math.sign(x - u) : 0, u !== x ? 0 : Math.sign(z - w))) return false; x = u; z = w;
  }
  else if (on === 2) { const R0 = smokeRect(), w = clamp(z, R0[1] + q, R0[3] - q); if (ent.type && !ent.dead && w !== z && (z - w) * ent.kby > 0 && Math.abs(ent.kby) > 95 && overRail(ent, 0, Math.sign(z - w))) return false; x = clamp(x, R0[0] + q, R0[2] - q); z = w; }
  else {
    const L = LAND.layout.flat; x = clamp(x, 70 - L, 70 + L); z = clamp(z, 70 - L, 70 + L);
    const wall = (a, b, c, d) => { // out by the nearest side
      if (x < a - q || x > c + q || z < b - q || z > d + q) return; const s = [x - (a - q), c + q - x, z - (b - q), d + q - z], k = s.indexOf(Math.min(...s));
      if (k === 0) x = a - q; else if (k === 1) x = c + q; else if (k === 2) z = b - q; else z = d + q;
    };
    wall(CV.x0 - 0.4, CV.z0 - 0.8, CV.x1 + 2, CV.z1 + 0.8); if (SMOKE.on) wall(...smokeRect());
  }
  ent.x = x * PX; ent.y = z * PX; return Math.abs(ent.x - x0) + Math.abs(ent.y - y0) > 0.01;
}
// The hero thrown, swung or hopping from one place to another: from and to are { x, y, h } with h in metres above the sand.
function heroFlies(to, secs, top, done, opts = {}) {
  const p = G.player; CV.fly = { h: opts.h0 !== undefined ? opts.h0 : deckAt(p.x / PX, p.y / PX) + (p.lift || 0), from: { x: p.x, y: p.y, h: opts.h0 !== undefined ? opts.h0 : deckAt(p.x / PX, p.y / PX) + (p.lift || 0) }, to, t: 0, T: secs, top, done, spin: opts.spin || 0, tick: opts.tick };
  p.over = true; p.dashT = 0; p.atkT = -1; p.kbx = p.kby = 0; p.invuln = Math.max(p.invuln, secs + 0.8);
}
function stepFly(dt) {
  const f = CV.fly, p = G.player; if (!f) return false; f.t += dt; const k = Math.min(1, f.t / f.T), x = p.x, y = p.y;
  p.x = mix(f.from.x, f.to.x, k); p.y = mix(f.from.y, f.to.y, k); f.h = mix(f.from.h, f.to.h, k) + Math.sin(k * Math.PI) * f.top; p.lift = f.h - deckAt(p.x / PX, p.y / PX);
  if (!f.spin && dist(x, y, p.x, p.y) > 0.5) p.angle = lerpAngle(p.angle, Math.atan2(p.y - y, p.x - x), Math.min(1, dt * 10)); else if (f.spin) p.angle += f.spin * dt;
  if (f.tick) f.tick(k, dt);
  if (k >= 1) { CV.fly = null; p.over = false; p.lift = 0; p.deck = onDeck(p.x / PX, p.y / PX) ? 1 : SMOKE.on && p.y / PX > CV.z1 + 2 && f.to.h > 1 ? 2 : 0; sfx('land'); shakeCamera(6); burst(p.x, p.y, '#e8c890', 14, 0.15); if (f.done) f.done(); }
  return true;
}
// The camera while the hero is thrown about: CV.cam(pos, look, dt) places it and returns the field of view.
function roadCamera(dt) {
  const cam = R.camera, fov = CV.cam(cam.position, cineLook, R.realDt || dt) || CAMERA_FOV; if (R.shake > 0) { const t = performance.now() / 1000, a = Math.min(1, R.shake / 22); cam.position.x += wobble(t, 1) * a * 0.2; cam.position.y += wobble(t, 5) * a * 0.2; R.shake = Math.max(0, R.shake - (R.realDt || dt) * 26); }
  cam.lookAt(cineLook); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
// Where the game puts you after a fall: under Zara's awning.
// Made for a moment, taken away, given back.
const cvDrop = o => { if (!o) return; o.removeFromParent(); freeMade(o); freeView(o); };
const roadWake = () => ({ x: 69.2 * PX, y: 70.9 * PX });

// ---------- Paint and shapes ----------

const CVM = {};
function cvMats() {
  if (CVM.plank) return CVM; const S = scanMaterial;
  return Object.assign(CVM, { plank: S('#6b5644', 'planks', 1.7, { roughness: 0.9 }), pale: S('#7d6750', 'planks', 1.7, { roughness: 0.9 }), dark: S('#3c2c20', 'planks', 1.7, { roughness: 0.92 }), bronze: S('#7a5a30', 'paint', 1.4, { metalness: 0.7, roughness: 0.42 }), iron: S('#38302c', 'paint', 1.2, { metalness: 0.55, roughness: 0.6 }),
    rope: S('#8d7350', 'weave', 0.4, { roughness: 1 }), cream: S('#9a8a6e', 'weave', 1, { roughness: 1 }), red: S('#7a2a1e', 'weave', 1, { roughness: 1 }), teal: S('#3f5654', 'weave', 1, { roughness: 1 }), blue: S('#3a4256', 'weave', 1, { roughness: 1 }), ochre: S('#8f6a34', 'weave', 1, { roughness: 1 }),
    clay: S('#8a5a40', 'stone', 1.3, { roughness: 0.85 }), clay2: S('#9c7350', 'stone', 1.3, { roughness: 0.85 }), black: S('#2b2422', 'paint', 1.2, { metalness: 0.4, roughness: 0.7 }), lamp: mat('#ffcf7a', { basic: true }) });
}
const cvPut = g => (geometry, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geometry, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const cvLine = (a, b, r = 0.03, n = 6) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
const cvRope = (pts, r = 0.035, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 5);

// The hull of a land ship: planks that curve in under the deck and lift a little at both ends. bow: how much it narrows forward.
function hullShape(len, bow = 0) {
  const S = [[3.04, 0.0], [3.2, -0.42], [3.06, -0.95], [2.5, -1.45], [1.4, -1.78], [0, -1.86]], ring = [...S, ...S.slice(0, -1).reverse().map(q => [-q[0], q[1]])], nx = 14, m = ring.length, pos = [], idx = [];
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, e = Math.pow(Math.abs(u * 2 - 1), 3), n = bow * sstep(0.62, 1, u), k = (1 - 0.06 * e) * (1 - n), up = 0.42 * e + 0.5 * n; ring.forEach(([z, y]) => pos.push((u - 0.5) * len + n * 0.6 * (y + 0.4), y * (1 - up * 0.5), z * k)); }
  for (let i = 0; i < nx; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  for (const i of [0, nx]) { const c = pos.length / 3; pos.push(pos[i * m * 3], -0.7, 0); for (let j = 0; j + 1 < m; j++) { const a = i * m + j; if (i) idx.push(c, a, a + 1); else idx.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// What every wagon has: the hull with two painted rubbing strakes, a deck of boards, bronze corners, axles.
function wagonBase(g, len, paint, bow = 0) {
  const M = cvMats(), p = cvPut(g), n = Math.round(len / 0.5), rnd = seededRandom(Math.round(g.position.x)); p(hullShape(len, bow), M.plank);
  for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * len - len / 2, w = 2 * Math.min(3.02, bow ? deckHalf(g.position.x + x) + 0.02 : 3.02); p(new THREE.BoxGeometry(len / n - 0.025, 0.1, w), [M.plank, M.pale, M.plank, M.dark, M.pale][Math.floor(rnd() * 5)], x, -0.05 - rnd() * 0.012, 0); }
  p(new THREE.BoxGeometry(len - 0.1, 0.06, bow ? 3.4 : 5.8), M.dark, bow ? -0.4 : 0, -0.13, 0);
  for (const s of [-1, 1]) { const L = bow ? len * 0.62 : len; p(new THREE.BoxGeometry(L, 0.2, 0.1), paint, bow ? -len * 0.19 : 0, -0.32, s * 3.2); p(new THREE.BoxGeometry(L, 0.09, 0.14), M.bronze, bow ? -len * 0.19 : 0, -0.5, s * 3.18); p(new THREE.BoxGeometry(L, 0.12, 0.12), M.dark, bow ? -len * 0.19 : 0, 0.03, s * 3.05); }
  for (const x of bow ? [-len / 2 + 0.1] : [-len / 2 + 0.1, len / 2 - 0.1]) for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.13, 0.15, 1.5, 10), M.bronze, x, -0.35, s * 3.08); p(new THREE.SphereGeometry(0.17, 12, 8), M.bronze, x, 0.42, s * 3.08); }
  for (const x of bow ? [-4, 0.4] : [-4, 0, 4]) { p(new THREE.CylinderGeometry(0.13, 0.13, 6.9, 8), M.iron, x, -1.72, 0, Math.PI / 2); p(new THREE.BoxGeometry(0.5, 0.5, 4.8), M.dark, x, -1.6, 0); }
  return p;
}
const wheelSpots = () => Object.values(WAGON).flatMap(cx => (cx === WAGON.prow ? [-4, 0.4] : [-4, 0, 4]).flatMap(x => [-1, 1].map(s => [cx + x, CV.mid + s * 3.5])));
function wheelShape() {
  const g = new THREE.Group(), M = cvMats(), p = cvPut(g); p(new THREE.TorusGeometry(1.16, 0.12, 8, 36), M.plank); p(new THREE.CylinderGeometry(1.3, 1.3, 0.3, 36, 1, true), M.bronze, 0, 0, 0, Math.PI / 2); p(new THREE.TorusGeometry(1.24, 0.07, 6, 36), M.bronze, 0, 0, 0.14); p(new THREE.TorusGeometry(1.24, 0.07, 6, 36), M.bronze, 0, 0, -0.14);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; p(new THREE.BoxGeometry(1.05, 0.13, 0.12), i % 5 ? M.pale : M.red, Math.cos(a) * 0.65, Math.sin(a) * 0.65, 0, 0, 0, a); } p(new THREE.CylinderGeometry(0.26, 0.3, 0.46, 14), M.bronze, 0, 0, 0, Math.PI / 2);
  packTown(g); for (const o of g.children) o.userData.spoke = o.material === M.pale || o.material === M.red; const d = new THREE.Mesh(new THREE.RingGeometry(0.24, 1.12, 40, 1), spokeBlur()); d.receiveShadow = true; d.userData.blur = true; g.add(d); return g.children;
}
// At speed nobody can count spokes: a disc with their colours pulled round in a circle takes their place.
function spokeBlur() {
  const map = cityTexture('spoke-blur', 256, 256, (c, w) => { c.clearRect(0, 0, w, w); const m = w / 2; for (let k = 0; k < 10; k++) for (let j = 0; j < 26; j++) { const a = (k + j / 26 * 1.0) / 10 * TAU, q = 1 - j / 26; c.fillStyle = k % 5 ? `rgba(212,170,116,${0.5 * q * q + 0.1})` : `rgba(206,70,44,${0.62 * q * q + 0.1})`; c.beginPath(); c.moveTo(m, m); c.arc(m, m, m, a, a + TAU / 260 + 0.012); c.fill(); } });
  return track(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.95 }));
}

// Sails: patched canvas, lit from behind by the low sun. They fill and flutter in the vertex shader, and hang when the road ends.
const SAIL_U = { uFill: { value: 1 }, uT: { value: 0 }, uLit: { value: 1 }, uDown: { value: 0 } };
function sailPicture(i) {
  const C = [['#a29070', '#8e2a1e', '#8a7452'], ['#9a8a6e', '#7e6d54', '#aa9a7a'], ['#a08c68', '#87684a', '#8f7a5a'], ['#9c8b6c', '#8a7658', '#a8946e'], ['#a8946e', '#8e2a1e', '#8a7452']][i % 5];
  return cityTexture('sail' + i, 512, 512, (c, w) => {
    const r = seededRandom(i * 17 + 5); c.fillStyle = C[0]; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 8; k++) if (i % 2 ? k % 4 === 1 : k === 2) { c.fillStyle = C[1]; c.fillRect(k * 64, 0, 64, w); }
    for (let k = 0; k < 9; k++) { const x = r() * 430, y = r() * 430, a = 50 + r() * 80, b = 44 + r() * 70; c.save(); c.translate(x + a / 2, y + b / 2); c.rotate((r() - 0.5) * 0.3); c.fillStyle = [C[2], '#8f7a58', '#7c5f44', C[0]][Math.floor(r() * 4)]; c.fillRect(-a / 2, -b / 2, a, b); c.strokeStyle = 'rgba(70,40,20,.65)'; c.lineWidth = 3; c.setLineDash([9, 7]); c.strokeRect(-a / 2 + 4, -b / 2 + 4, a - 8, b - 8); c.restore(); }
    c.setLineDash([]); c.strokeStyle = 'rgba(80,48,26,.5)'; c.lineWidth = 2; for (let k = 1; k < 8; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64, w); c.stroke(); } for (const y of [w * 0.34, w * 0.66]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    if (i === 4) { c.globalAlpha = 0.55; c.fillStyle = '#5e2a1a'; c.beginPath(); c.arc(w / 2, w * 0.5, 62, 0, TAU); c.fill(); c.strokeStyle = '#5e2a1a'; c.lineWidth = 9; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, l = k % 3 ? 116 : 78; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 76, w / 2 + Math.sin(a) * 76); c.lineTo(w / 2 + Math.cos(a) * l, w / 2 + Math.sin(a) * l); c.stroke(); } c.globalAlpha = 1; }
    for (let k = 0; k < 90; k++) { c.fillStyle = `rgba(${k % 3 ? '40,26,16' : '170,150,120'},${0.05 + r() * 0.08})`; const y = r() * w; c.fillRect(r() * w, y, 3 + r() * 26, 20 + r() * 150); } // weather and soot
    const g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, 'rgba(60,30,10,.22)'); g.addColorStop(0.2, 'rgba(60,30,10,0)'); g.addColorStop(0.8, 'rgba(60,30,10,0)'); g.addColorStop(1, 'rgba(60,30,10,.28)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
}
function sailMesh(i, wide, high, belly = 1.1, taper = 0.82) { // hangs from its yard (y = 0) in the plane across the road and fills forward
  const g = new THREE.PlaneGeometry(wide, high, 16, 12).rotateY(-Math.PI / 2).translate(0, -high / 2, 0), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, P.getZ(k) * (1 - (1 - taper) * (1 + P.getY(k) / high)));
  const map = sailPicture(i), m = new THREE.MeshStandardMaterial({ map, emissive: '#ffb468', emissiveMap: map, emissiveIntensity: 1, roughness: 0.95, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, SAIL_U, { uHigh: { value: high }, uBelly: { value: belly }, uSeed: { value: i * 1.7 } });
    s.vertexShader = 'uniform float uFill, uT, uHigh, uBelly, uSeed, uDown;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float u = uv.x * 2.0 - 1.0, v = 1.0 - uv.y, b = (1.0 - u * u) * sin(3.1416 * pow(v, 0.8)); transformed.y *= 1.0 - 0.86 * uDown;
        transformed.x += uBelly * uFill * (b + 0.10 * sin(uT * 2.1 + uSeed + v * 3.0 + u * 1.5) * b) + (0.05 + 0.07 * (1.0 - uFill)) * v * sin(uT * (3.0 + 5.0 * uFill) + v * 7.0 + u * 5.0 + uSeed); }`);
    s.fragmentShader = 'uniform float uLit;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= uLit;');
  };
  m.customProgramCacheKey = () => 'sail'; const o = new THREE.Mesh(track(g), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}
function mast(p, x, high, wide, i, at, M = cvMats()) { // two legs that stand astride the deck, so that the way is free; at: height of the yard
  const top = at - 0.5; for (const s of [-1, 1]) { p(cvLine([x, -0.2, s * 2.86], [x, top, s * 0.16], 0.13, 10), M.dark); p(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12), M.bronze, x, 0.12, s * 2.78); } for (const k of [0.45, 0.72]) p(cvLine([x, top * k, -2.86 + 2.7 * k], [x, top * k, 2.86 - 2.7 * k], 0.07, 8), M.dark);
  p(new THREE.CylinderGeometry(0.1, 0.17, high - top + 0.6, 12), M.dark, x, (high + top - 0.6) / 2, 0); for (const y of [top - 0.1, at]) p(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 12), M.bronze, x, y, 0); p(new THREE.SphereGeometry(0.2, 12, 8), M.bronze, x, high + 0.1, 0);
  p(new THREE.CylinderGeometry(0.09, 0.09, wide + 0.7, 8), M.dark, x + 0.24, at, 0, Math.PI / 2); for (const s of [-1, 1]) { p(cvLine([x, high - 0.1, 0], [x + 0.24, at, s * wide * 0.48], 0.022, 5), M.rope); p(cvLine([x, high - 0.3, 0], [x - 3.4, 0.1, s * 3.0], 0.026, 5), M.rope); }
}

// ---------- The five wagons ----------

function buildWagons(root) {
  const M = cvMats(), V = CV.v = { sails: [], lamps: [], arms: [], flags: [] }, wagon = (cx, len, paint, bow, dress, keep) => { const g = new THREE.Group(); g.position.set(cx, 0, CV.mid); const p = wagonBase(g, len, paint, bow); dress(p, g); g.updateMatrixWorld(true); packTown(g, keep ? keep(g) : []); root.add(g); return g; };
  const sail = (g, x, y, i, wide, high, belly, taper) => { const s = sailMesh(i, wide, high, belly, taper); s.position.set(g.position.x + x + 0.3, y - 0.05, CV.mid); root.add(s); V.sails.push(s); };
  const lamp = (g, x, y, z) => { const l = ownGlow('#ffc06a', 0.9, g.position.x + x, y, CV.mid + z, root, 0.5); V.lamps.push(l); };
  // The Tail: bare boards, a canvas roof to land on, the rope ladder, and the net behind.
  V.tail = wagon(WAGON.tail, 12, M.red, 0, (p, g) => {
    for (const x of [-4.6, -0.4]) for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.09, 0.11, 2.9, 10), M.dark, x, 1.45, s * 2.6); p(new THREE.SphereGeometry(0.13, 10, 8), M.bronze, x, 2.95, s * 2.6); }
    for (const s of [-1, 1]) p(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 8), M.dark, -2.5, 2.84, s * 2.6, 0, 0, Math.PI / 2); for (const x of [-4.6, -0.4]) p(new THREE.CylinderGeometry(0.06, 0.06, 5.4, 8), M.dark, x, 2.84, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) p(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 14), i % 2 ? M.pale : M.plank, 4.2 + (i % 2) * 0.6, 0.25, -2.4 + Math.floor(i / 2) * 0.62); p(new THREE.TorusGeometry(0.34, 0.09, 8, 20), M.rope, 1.6, 0.1, 2.3, Math.PI / 2); p(new THREE.TorusGeometry(0.28, 0.09, 8, 20), M.rope, 1.6, 0.24, 2.3, Math.PI / 2);
    // The net: a wide scoop on poles.
    const N = [[-6, -0.1, -3.4], [-6, -0.1, 3.4], [-11.6, 0.5, -4.6], [-11.6, 0.5, 4.6]]; for (const s of [0, 1]) p(cvLine(N[s], N[s + 2], 0.09, 8), M.dark); p(cvLine(N[2], N[3], 0.07, 8), M.dark);
    for (let i = 0; i <= 9; i++) { const u = i / 9, z0 = mix(-3.4, 3.4, u), z1 = mix(-4.6, 4.6, u); p(cvRope([[-6, -0.2, z0], [-8.8, -1.5 + 0.5 * Math.pow(u * 2 - 1, 2), mix(z0, z1, 0.5)], [-11.6, 0.45, z1]], 0.024, 10), M.rope); }
    for (let i = 1; i < 7; i++) { const u = i / 7, y = -0.2 + 0.6 * u - 1.6 * Math.sin(u * Math.PI), w = mix(3.4, 4.6, u); p(cvRope([[-6 - u * 5.6, mix(-0.1, 0.5, u), -w], [-6 - u * 5.6, y, 0], [-6 - u * 5.6, mix(-0.1, 0.5, u), w]], 0.024, 12), M.rope); }
  });
  { const g = new THREE.PlaneGeometry(4.4, 5.3, 12, 14).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ map: sailPicture(0), roughness: 0.95, side: THREE.DoubleSide, emissive: '#ffb468', emissiveMap: sailPicture(0), emissiveIntensity: 0.16 }); patchOccluder(m, true);
    const o = V.roof = new THREE.Mesh(track(g), m); o.position.set(WAGON.tail - 2.5, 2.86, CV.mid); o.castShadow = o.receiveShadow = true; root.add(o); o.userData.rest = g.attributes.position.array.slice(); roofShape(0, 0); }
  // The Buggy deck: two wooden arms on each side, winches, a bell.
  V.deck2 = wagon(WAGON.arms, 12, M.ochre, 0, (p, g) => {
    mast(p, 5.2, 9.4, 6.6, 1, 8.2); for (const x of [-3.4, 2.2]) for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.15, 0.2, 3.5, 10), M.dark, x, 1.75, s * 2.72); p(cvLine([x, 3.35, s * 2.72], [x, 3.75, s * 5.2], 0.12, 8), M.dark); p(cvLine([x, 1.9, s * 2.75], [x, 3.6, s * 4.4], 0.07, 6), M.dark); p(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14), M.bronze, x, 3.75, s * 5.15, 0, 0, Math.PI / 2); p(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 12), M.rope, x - 0.3, 1.0, s * 2.72, 0, 0, Math.PI / 2); }
    p(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8), M.dark, -5.2, 0.95, 0); p(new THREE.BoxGeometry(0.7, 0.08, 0.08), M.dark, -5.2, 1.86, 0); p(new THREE.LatheGeometry([[0.03, 0.42], [0.12, 0.4], [0.16, 0.2], [0.25, 0.02], [0.22, 0]].map(q => new THREE.Vector2(...q)), 18), M.bronze, -4.98, 1.38, 0);
    for (let i = 0; i < 4; i++) p(new THREE.TorusGeometry(0.4, 0.07, 8, 24), i % 2 ? M.bronze : M.plank, -1.2 + i * 0.12, 0.42, 0.1 + i * 0.05, 0, Math.PI / 2 - 0.25, 0.1);
  });
  sail(V.deck2, 5.2, 8.2, 1, 6.6, 4.4, 1.0);
  // Zara's shop: a striped awning, a counter, shelves up to the roof, carpets, cushions to rest on.
  V.shop = wagon(WAGON.shop, 12, M.teal, 0, (p, g) => {
    for (const x of [-4.8, 4.8]) for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(0.1, 0.12, 3.5, 10), M.dark, x, 1.75, s * 2.72); p(new THREE.SphereGeometry(0.14, 10, 8), M.bronze, x, 3.56, s * 2.72); } for (const s of [-1, 1]) p(new THREE.CylinderGeometry(0.06, 0.06, 9.8, 8), M.dark, 0, 3.42, s * 2.72, 0, 0, Math.PI / 2);
    // Back wall with shelves (the left side), the slate, a counter with a cloth.
    p(new THREE.BoxGeometry(7.2, 2.5, 0.12), M.dark, 0, 1.25, -2.86); for (const y of [0.75, 1.4, 2.05]) p(new THREE.BoxGeometry(7, 0.07, 0.5), M.pale, 0, y, -2.56); const r = seededRandom(4), junk = [M.clay, M.clay2, M.bronze, M.red, M.teal, M.ochre, M.blue];
    for (const y of [0.79, 1.44, 2.09]) for (let x = -3.3; x < 3.3; x += 0.34 + r() * 0.16) { if (y > 1.4 && x > -0.2 && x < 1.5) continue; const h = 0.18 + r() * 0.3, m = junk[Math.floor(r() * 7)], w = 0.09 + r() * 0.07, k = r(); p(k < 0.45 ? new THREE.CylinderGeometry(w * 0.7, w, h, 10) : k < 0.7 ? new THREE.BoxGeometry(w * 2, h * 0.8, w * 2) : new THREE.SphereGeometry(w * 1.1, 10, 8), m, x, y + h / 2, -2.56, 0, r() * 2); }
    p(new THREE.BoxGeometry(3.4, 0.9, 0.7), M.plank, -1.2, 0.45, -1.5); p(new THREE.BoxGeometry(3.6, 0.08, 0.9), M.pale, -1.2, 0.93, -1.5); p(new THREE.BoxGeometry(1.6, 0.5, 0.03), M.red, -1.2, 0.68, -1.13); p(new THREE.BoxGeometry(1.6, 0.06, 0.035), M.ochre, -1.2, 0.5, -1.13);
    p(new THREE.BoxGeometry(3.4, 0.03, 2.2), M.red, 1.4, 0.03, 0.9); p(new THREE.BoxGeometry(3.0, 0.035, 1.8), M.ochre, 1.4, 0.035, 0.9); p(new THREE.BoxGeometry(2.6, 0.04, 1.4), M.blue, 1.4, 0.04, 0.9); for (const [x, z, m] of [[2.9, 2.2, M.teal], [2.2, 2.4, M.red], [3.4, 1.4, M.ochre]]) { const q = new THREE.SphereGeometry(0.42, 14, 8).scale(1, 0.42, 1); p(q, m, x, 0.18, z); }
  });
  { const w = 10.4, g = new THREE.PlaneGeometry(w, 6.6, 26, 12).rotateX(-Math.PI / 2), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const z = P.getZ(k) / 3.3, x = P.getX(k); P.setY(k, 0.75 * (1 - z * z) + 0.05 * Math.sin(x * 2.6) * Math.abs(z) - (Math.abs(z) > 0.98 ? 0.18 * (Math.round((x + w / 2) / 0.4) % 2 ? 1 : 0.3) : 0)); } g.computeVertexNormals();
    const map = cityTexture('awning', 512, 64, (c, W, H) => { for (let i = 0; i < 13; i++) { c.fillStyle = i === 4 || i === 9 ? '#8e2a1e' : i % 2 ? '#9a8a6e' : '#92826a'; c.fillRect(i * W / 13, 0, W / 13 + 1, H); } c.fillStyle = 'rgba(90,50,20,.15)'; for (let i = 0; i < 60; i++) c.fillRect(Math.random() * W, 0, 2, H); }), m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide, emissive: '#ffc07a', emissiveMap: map, emissiveIntensity: 0.22 }); patchOccluder(m, true);
    const o = V.awning = new THREE.Mesh(track(g), m); o.position.set(WAGON.shop, 3.4, CV.mid); o.castShadow = o.receiveShadow = true; root.add(o); for (const x of [-4.4, 0, 4.4]) lamp(V.shop, x, 2.9, 2.4); }
  // The Jar wagon: racks for twelve jars of water, a mast; the jars themselves can be carried off (js/raiders.js).
  V.jarw = wagon(WAGON.jars, 12, M.blue, 0, (p, g) => {
    mast(p, 5.2, 9.8, 6.8, 3, 8.5); for (const s of [-1, 1]) { p(new THREE.BoxGeometry(7.4, 0.16, 0.95), M.dark, -0.6, 0.08, s * 2.28); for (let i = 0; i < 7; i++) p(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 6), M.bronze, -4.2 + i * 1.2, 0.4, s * 1.84); p(cvLine([-4.2, 0.66, s * 1.84], [3, 0.66, s * 1.84], 0.03, 5), M.rope); }
  });
  sail(V.jarw, 5.2, 8.5, 3, 6.8, 4.6, 1.05);
  // The Prow: the great sail, the helm, the lookout's nest, and the big brake.
  V.prow = wagon(WAGON.prow, 12, M.red, 0.72, (p, g) => {
    mast(p, -1.6, 13.4, 7.6, 4, 11.4); p(new THREE.CylinderGeometry(0.75, 0.55, 0.75, 14, 1, true), M.plank, -1.6, 12.2, 0); p(new THREE.TorusGeometry(0.76, 0.05, 6, 20), M.bronze, -1.6, 12.58, 0, Math.PI / 2); for (let i = 0; i < 16; i++) { const y = 0.5 + i * 0.6; p(new THREE.BoxGeometry(0.05, 0.05, 0.5), M.pale, -1.76, y, -2.86 + 2.7 * Math.min(1, y / 10.9)); }
    p(new THREE.BoxGeometry(0.5, 1.0, 0.4), M.dark, 1.5, 0.5, -1.4); p(new THREE.TorusGeometry(0.62, 0.05, 8, 28), M.plank, 1.5, 1.45, -1.4, 0, Math.PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p(new THREE.CylinderGeometry(0.028, 0.035, 0.95, 6), M.pale, 1.5, 1.45 + Math.sin(a) * 0.42, -1.4 + Math.cos(a) * 0.42, Math.PI / 2 - a); }
    // Bowsprit and a sun of bronze under it.
    p(cvLine([4.6, 0.1, 0], [8.6, 1.5, 0], 0.14, 10), M.dark); p(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 24), M.bronze, 6.15, -0.55, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p(new THREE.ConeGeometry(0.11, 0.42, 5), M.bronze, 6.15, -0.55 + Math.sin(a) * 0.8, Math.cos(a) * 0.8, Math.PI / 2 - a); }
    p(new THREE.BoxGeometry(0.9, 0.3, 1.0), M.iron, 3.6, 0.15, 0.9); for (const s of [-1, 1]) p(new THREE.BoxGeometry(0.7, 0.75, 0.1), M.iron, 3.6, 0.5, 0.9 + s * 0.24);
  });
  sail(V.prow, -1.6, 11.4, 4, 7.6, 7.2, 1.7, 0.74);
  V.brake = buildBrake(); V.brake.position.set(WAGON.prow + 3.6, 0.45, CV.mid + 0.9); root.add(V.brake);
  // Canvas gangways, the rope rail all the way round, and little flags along it.
  const f = new THREE.Group(); f.position.set(70, 0, CV.mid); const p = cvPut(f);
  for (const x of [47.5, 62.5, 77.5, 92.5]) { const g = new THREE.PlaneGeometry(3.4, 5.6, 8, 2).rotateX(-Math.PI / 2), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setY(k, -0.02 - 0.09 * (1 - Math.pow(P.getX(k) / 1.7, 2))); g.computeVertexNormals(); p(g, [M.cream, M.ochre][x % 2 | 0], x - 70, 0, 0); for (const z of [-2.8, -0.95, 0.95, 2.8]) p(cvRope([[x - 71.7, -0.04, z], [x - 70, -0.16, z], [x - 68.3, -0.04, z]], 0.05, 8), M.rope); for (let i = 0; i < 6; i++) p(new THREE.BoxGeometry(0.1, 0.05, 5.5), M.pale, x - 71.4 + i * 0.56, -0.03, 0); }
  const rail = s => { const pts = []; let last = null; for (let x = CV.x0; x <= CV.x1 - 0.5; x += 1.5) { const h = Math.min(3, deckHalf(x)) * s; p(new THREE.CylinderGeometry(0.045, 0.06, 0.92, 6), M.dark, x - 70, 0.46, h); p(new THREE.SphereGeometry(0.075, 8, 6), M.bronze, x - 70, 0.94, h); if (last) { pts.push([(x + last[0]) / 2 - 70, 0.66, (h + last[1]) / 2]); flag((x + last[0]) / 2 - 70, 0.64, (h + last[1]) / 2); } pts.push([x - 70, 0.84, h]); last = [x, h]; } p(cvRope(pts, 0.035, pts.length * 4), M.rope); };
  const F = []; const flag = (x, y, z) => { for (const d of [-0.36, 0, 0.36]) F.push([x + d, y + (d ? 0.07 : 0), z]); }; rail(1); rail(-1); const tip = deckHalf(CV.x1); p(cvLine([CV.x1 - 70.4, 0.84, -tip - 0.1], [CV.x1 - 70.4, 0.84, tip + 0.1], 0.035, 5), M.rope); p(cvLine([CV.x0 - 70, 0.84, -3], [CV.x0 - 70, 0.84, 3], 0.035, 5), M.rope);
  F.forEach(([x, y, z], i) => { if (Math.floor(i / 9) % 4 !== 1) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.11, 0, 0, 0.1, 0, 0, -0.09 + 0.1 * Math.sin(i * 7), -0.34 - 0.12 * Math.sin(i * 3.3), 0, 0.1, 0, 0.004, -0.11, 0, 0.004, -0.09 + 0.1 * Math.sin(i * 7), -0.34 - 0.12 * Math.sin(i * 3.3), 0.004], 3)); g.computeVertexNormals(); p(g, [M.red, M.cream, M.cream, M.ochre][i % 4], x, y, z).castShadow = false; });
  packTown(f); root.add(f);
  // Wheels, all in one draw.
  const parts = wheelShape(), W = wheelSpots(); V.wheels = parts.filter(o => o.isMesh).map(o => { const im = new THREE.InstancedMesh(o.geometry, o.material, W.length); im.frustumCulled = false; im.castShadow = o.castShadow; im.receiveShadow = o.receiveShadow; im.layers.mask = o.layers.mask; im.userData = { spoke: o.userData.spoke, blur: o.userData.blur }; root.add(im); return im; }); V.spots = W; turnWheels(0);
}
const cvD = new THREE.Object3D();
function turnWheels(a) { const V = CV.v, fast = G.roll.v > 8; for (const im of V.wheels) if (im.userData.spoke) im.visible = !fast; else if (im.userData.blur) im.visible = fast; V.spots.forEach(([x, z], i) => { cvD.position.set(x, -1.7, z); cvD.rotation.set(0, 0, -a + i * 0.4); cvD.updateMatrix(); for (const im of V.wheels) im.setMatrixAt(i, cvD.matrix); }); for (const im of V.wheels) im.instanceMatrix.needsUpdate = true; }
// The canvas roof of the Tail sags under whoever lands on it. k: how deep, u: where along it (-1..1).
function roofShape(k, u) { const o = CV.v.roof, P = o.geometry.attributes.position, R0 = o.userData.rest; for (let i = 0; i < P.count; i++) { const x = R0[i * 3] / 2.2, z = R0[i * 3 + 2] / 2.65, e = (1 - x * x) * (1 - z * z); P.setY(i, -0.22 * e - k * 1.5 * e * Math.exp(-Math.pow((x - u) * 1.4, 2)) + 0.03 * Math.sin(CV.t * 6 + x * 5)); } P.needsUpdate = true; if (k > 0.01 || !o.userData.n) { o.geometry.computeVertexNormals(); o.userData.n = 1; } }
function buildBrake() { // a bronze lever taller than you, wrapped in forty years of cobweb and ribbon
  const g = new THREE.Group(), M = cvMats(), p = cvPut(g), web = mat('#e9e4d8', { opacity: 0.35, side: THREE.DoubleSide, rough: 1 }); p(new THREE.CylinderGeometry(0.075, 0.11, 2.6, 12), M.bronze, 0, 1.3, 0); p(new THREE.SphereGeometry(0.2, 16, 12), M.red, 0, 2.7, 0); p(new THREE.TorusGeometry(0.13, 0.03, 6, 16), M.bronze, 0, 2.5, 0, Math.PI / 2); p(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 14), M.iron, 0, 0.1, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) { const a = i * 2.2, y = 0.8 + i * 0.17; p(new THREE.TorusGeometry(0.115, 0.022, 5, 14), [M.red, M.cream, M.teal, M.ochre][i % 4], 0, y, 0, Math.PI / 2 + 0.2 * Math.sin(a), 0.2 * Math.cos(a)); if (i % 2) p(new THREE.PlaneGeometry(0.07, 0.5), [M.red, M.teal, M.ochre][i % 3], -0.2, y - 0.2, 0.05 * Math.sin(a), 0, a, 0.5); }
  const w = new THREE.Group(); for (let i = 0; i < 4; i++) { const q = new THREE.CircleGeometry(0.62, 5, 0.3 + i, 1.1); mesh(q, web, 0, 0.5, 0, w).rotation.y = i * 1.4; } g.add(w); g.userData.web = w; packTown(g, [w]); return g;
}

// ---------- The sand that runs ----------

const ROAD = { from: -75, to: 205 }; // where things come in and where they are gone, in metres
// kind: [how many, smallest, largest, nearest to the middle of the road, furthest, how solid]
const ROAD_THINGS = { rock: [40, 0.9, 2.5, 19, 112, 0.62], pebbles: [130, 0.7, 1.8, 4.6, 70, 0], cactus: [30, 0.9, 1.7, 21, 90, 0], skull: [10, 1.0, 1.9, 9, 60, 0], tuft: [110, 0.6, 1.5, 5, 85, 0] };
function tuftShape() { // dry grass: a handful of bent blades
  const list = [], r = seededRandom(8); for (let i = 0; i < 26; i++) { const a = r() * TAU, l = 0.35 + r() * 0.5, g = new THREE.ConeGeometry(0.022, l, 3, 3), P = g.attributes.position, b = 0.25 + r() * 0.35; for (let k = 0; k < P.count; k++) { const y = P.getY(k) + l / 2; P.setY(k, y); P.setX(k, P.getX(k) + y * y * b * 1.6); } g.rotateY(a); g.translate(Math.cos(a) * 0.12 * r(), 0, Math.sin(a) * 0.12 * r()); list.push(g.toNonIndexed()); }
  const g = mergeAll(list); g.computeVertexNormals(); return g;
}
function duneShape() { // a long way up, a short way down: driven over from behind it is a ramp
  const g = new THREE.PlaneGeometry(9, 8, 30, 16).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 4.5, z = P.getZ(i) / 4, w = Math.max(0, 1 - z * z), y = x < 0.45 ? sstep(-1, 0.45, x) : 1 - sstep(0.45, 1, x); P.setY(i, 1.25 * y * Math.pow(w, 0.8) - 0.04); P.setX(i, P.getX(i) - z * z * 1.2); } g.computeVertexNormals(); return g;
}
function mesaShape(seed) {
  const g = new THREE.CylinderGeometry(1, 1.35, 1, 40, 26), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(), a0 = new THREE.Color('#4e2a1c'), b0 = new THREE.Color('#7e5236'); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 0.5, z = P.getZ(i), a = Math.atan2(z, x), n = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.09 * Math.sin(a * 7 + seed * 2) + 0.05 * Math.sin(a * 15 + y * 9) + 0.05 * Math.sin(y * 26); P.setXYZ(i, x * n, y + (y > 0.98 ? 0.03 * Math.sin(a * 5 + seed) : 0), z * n); c.copy(a0).lerp(b0, 0.5 + 0.5 * Math.sin(y * 21 + 0.6 * Math.sin(a * 3))); C.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
function layRoad(root) {
  const D = CV.props = { kinds: [], hv: SCENERY.version, rocks: [] }, rnd = seededRandom(77), m4 = new THREE.Object3D(); if (!DECOR_DEFS.tuft) DECOR_DEFS.tuft = { collide: 0, parts: [{ geometry: geo('road-tuft', tuftShape), material: mat('#7a6038', { rough: 1, side: THREE.DoubleSide }) }] };
  for (const kind in ROAD_THINGS) {
    const [n0, s0, s1, z0, z1, solid] = ROAD_THINGS[kind], def = DECOR_DEFS[kind]; if (!def) continue; if (kind !== 'rock' && kind !== 'pebbles' && !def.slim) def.slim = def.parts = fewerParts(def.parts); /* LIGHT: a cactus was twenty draws, on every level */ const all = def.slim || def.parts;
    for (const parts of kind === 'rock' ? all.map(q => [q]) : [all]) { const list = [], n = Math.round(n0 / (kind === 'rock' ? all.length : 1)); // a boulder is one scan, not all of them inside each other
    for (let i = 0; i < n; i++) list.push({ kind, x: mix(ROAD.from, ROAD.to, (i + rnd()) / n), z: 0, s: 1, a: 0, solid, fresh: true });
    const ims = parts.map(q => { const M = kind === 'rock' && q.material.color ? Object.assign(q.material.clone(), { color: new THREE.Color('#7a5238') }) : q.material, im = new THREE.InstancedMesh(q.geometry, M, n); if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); if (q.inst) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); } im.frustumCulled = false; im.castShadow = q.geometry.boundingSphere.radius > 0.32 && kind !== 'pebbles' && kind !== 'tuft' && !q.material.isMeshBasicMaterial; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(im); return im; });
    D.kinds.push({ kind, list, ims, z0, z1, s0, s1 }); if (solid) D.rocks = D.rocks.concat(list); }
  }
  const dunes = Array.from({ length: 7 }, (_, i) => ({ kind: 'dune', x: ROAD.from + (i + 0.5) * 40, z: 0, s: 1, a: 0, solid: 0, fresh: true })), dm = new THREE.InstancedMesh(track(duneShape()), scanMaterial('#a47f55', 'stone', 5, { roughness: 1 }), 7); dm.frustumCulled = false; dm.receiveShadow = true; dm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(dm); D.kinds.push({ kind: 'dune', list: dunes, ims: [dm], z0: 24, z1: 46, s0: 0.9, s1: 1.15 }); D.dunes = dunes;
  D.mesas = Array.from({ length: 7 }, (_, i) => { const o = new THREE.Mesh(track(mesaShape(i * 2.3)), scanMaterial('#ffffff', 'stone', 9, { roughness: 1, vertexColors: true })), h = 27 + (i * 13.7) % 30; o.scale.set(h * (0.7 + (i % 3) * 0.4), h, h * (0.6 + (i % 2) * 0.5)); o.userData.x = -190 + i * 95; o.position.set(o.userData.x, -0.5, CV.mid + (i % 2 ? 1 : -1) * (88 + (i * 23) % 55)); o.castShadow = false; root.add(o); return o; });
  D.m4 = m4; D.rnd = Math.random; moveRoad(0, true);
}
// Everything on the sand moves back by d metres; what falls off the end comes in again at the front with a new place across.
function moveRoad(d, all) {
  const D = CV.props; if (!D) return; const q = D.m4, T = SMOKE.on ? smokeRect() : null; // what passes under Old Smoke does not grow through its planks
  for (const K of D.kinds) {
    K.list.forEach((o, i) => {
      o.x -= d; if (o.x < ROAD.from) { o.x += ROAD.to - ROAD.from; o.fresh = true; o.gone = false; }
      if (o.fresh) { o.fresh = false; const r = Math.random(), side = Math.random() < 0.5 ? -1 : 1; o.z = CV.mid + side * mix(K.z0, K.z1, Math.pow(r, K.kind === 'rock' ? 1 : K.kind === 'cactus' ? 1.6 : 2.1)); o.s = mix(K.s0, K.s1, Math.random()); o.a = K.kind === 'dune' ? 0 : Math.random() * TAU; o.dirty = true; }
      if (o.dirty || all) { o.dirty = false; q.position.set(o.x, o.gone ? -9 : 0, o.z); q.rotation.set(0, o.a, 0); q.scale.setScalar(o.s); q.updateMatrix(); for (const im of K.ims) im.setMatrixAt(i, q.matrix); }
      else for (const im of K.ims) im.instanceMatrix.array[i * 16 + 12] = o.x;
      const under = T && o.x > T[0] - 2.5 && o.x < T[2] + 2.5 && o.z > T[1] - 2.5 && o.z < T[3] + 2.5; if (under || o.under) { o.under = under; for (const im of K.ims) im.instanceMatrix.array[i * 16 + 13] = under ? -30 : o.gone ? -9 : 0; }
    });
    for (const im of K.ims) im.instanceMatrix.needsUpdate = true;
  }
  for (const o of D.mesas) { o.userData.x -= d * 0.25; if (o.userData.x < -230) o.userData.x += 665; o.position.x = o.userData.x; }
}
// The rest of the desert, out to the horizon, in the same moving sand.
function farSand(root) {
  const lo = LAND.lo + 0.4, hi = 140 - LAND.lo - 0.4, far = 640, M = groundPhoto('sand') ? groundPhoto('sand').metres : 6, pos = [], col = [], uv = [], bl = [], idx = [], c = new THREE.Color(THEMES.desert.ground).lerp(new THREE.Color(THEMES.desert.ground2), 0.5);
  const xs = [-far + 70, -260, -120, lo, 0, 35, 70, 105, 140, hi, 260, 400, far + 70], n = xs.length; for (const z of xs) for (const x of xs) { pos.push(x, -0.02, z); col.push(c.r, c.g, c.b); uv.push(x / M, z / M); bl.push(0, 0); }
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) { if (xs[i] >= lo && xs[i + 1] <= hi && xs[j] >= lo && xs[j + 1] <= hi) continue; const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = track(new THREE.BufferGeometry()), A = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); A('position', pos, 3); A('color', col, 3); A('uv', uv, 2); A('blend', bl, 2); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, terrainMaterial('sand', ROCK_COL.kesh)); m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 1.4; root.add(m);
}
// Dust: every wheel throws a plume that stays on the sand and is left behind. Moved by the graphics card, one draw.
const DUST_U = { uRun: { value: 0 }, uV: { value: 1 }, uT: { value: 0 }, uSunC: { value: new THREE.Color('#ffb070') }, uLow: { value: new THREE.Color('#8a5a38') }, uPx: { value: 600 }, uK: { value: 1 }, map: { value: null } };
function roadDust(root) {
  const W = [...wheelSpots(), ...wheelSpots()], n0 = W.length * 13, n = n0 + 30, A = new Float32Array(n * 3), S = new Float32Array(n * 4), r = seededRandom(19);
  for (let i = 0; i < n; i++) { const [x, z] = i < n0 ? W[i % W.length] : [CV.x0 - 1, CV.mid + (r() - 0.5) * 9]; A.set([x, 0, z], i * 3); S.set([r(), i < n0 ? r() : (i - n0 + r() * 0.8) / 30, r(), (z > CV.mid ? 1 : -1) * (i < n0 ? 1 : 3)], i * 4); } // mood: the last thirty are the long plume the convoy pulls behind it
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('seed', new THREE.BufferAttribute(S, 4)); DUST_U.map.value = smokeTexture();
  const m = new THREE.ShaderMaterial({ uniforms: DUST_U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 seed; uniform float uRun, uV, uT, uPx; varying float vA, vS; varying vec2 vR;
    void main() { float P = step(1.5, abs(seed.w)), L = mix(20.0 + 16.0 * seed.x, 118.0, P), k = fract(seed.y + uRun / L); vec3 p = position; p.x -= k * L; p.z += sign(seed.w) * (0.3 + k * mix(1.5 + 4.0 * seed.z, 2.0 + 11.0 * seed.z, P)) + sin(uT + seed.x * 9.0) * 0.3 * k; p.y = 0.15 + pow(k, 0.7) * mix(1.1 + 3.0 * seed.x, 3.0 + 7.0 * seed.x, P);
      vA = smoothstep(0.0, 0.05, k) * pow(1.0 - k, 1.6) * uV; vS = seed.x; float a = seed.z * 6.28 + k * 1.4; vR = vec2(cos(a), sin(a)); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(420.0, uPx * mix(0.7 + 4.6 * k, 3.0 + 13.0 * k, P) / max(0.5, -mv.z)); vA *= smoothstep(1.2, mix(5.0, 14.0, P), -mv.z) * mix(1.0, 0.72, P); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uSunC, uLow; uniform float uK; varying float vA, vS; varying vec2 vR; void main() { vec2 q = gl_PointCoord - 0.5; q = vec2(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x) + 0.5; float a = texture2D(map, clamp(q, 0.0, 1.0)).a * vA * 0.56 * uK; if (a < 0.004) discard; gl_FragColor = vec4(mix(uLow, uSunC, 0.35 + 0.65 * (1.0 - gl_PointCoord.y) * (0.6 + 0.4 * vS)), a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; root.add(o); CV.v.dust = o;
}

// ---------- Building it, and every frame ----------

function buildConvoy() {
  CV.world = R.world; CV.at = 0; CV.movers = []; CV.fly = null; const root = new THREE.Group(); R.world.add(root); CV.root = root; setDecks(); loadKeshModels(); buildWagons(root); layRoad(root); farSand(root); roadDust(root); layWind(root); layGiants(root); /* js/mood.js */ layLongRoad(); thinShadows(root, 0.5);
}
// The picture: moves with real time, also while people talk and films play, and stops only in the pause menu.
function viewConvoy() {
  if (!onRoad()) { if (G.roll.v) G.roll.v = 0; ROLL_U.v.value = 0; return; } if (CV.world !== R.world) return;
  const dt = G.paused ? 0 : R.realDt || 0, V = CV.v; CV.t += dt; if (!Number.isFinite(CV.want + G.roll.v + CV.at)) { CV.want = cruise(); G.roll.v = CV.want; CV.at = 0; } /* a speed that is no number stopped the whole picture for good */ G.roll.v += clamp(CV.want - G.roll.v, -dt * CV.ease * 4, dt * CV.ease * 4); const v = G.roll.v, d = v * dt, k = clamp(v / 16, 0, 1);
  CV.at = (CV.at + d) % 7680; ROLL_U.at.value = CV.at; ROLL_U.v.value = v > 0.3 ? v / 60 : 0; setDecks();
  if (SCENERY.version !== CV.props.hv) { for (const K of CV.props.kinds) for (const im of K.ims) { im.removeFromParent(); im.dispose(); } for (const o of CV.props.mesas) o.removeFromParent(); layRoad(CV.root); }
  moveRoad(d); turnWheels(CV.at / 1.3); for (const pt of R.particles) if (!deckAt(pt.x, pt.z)) pt.x -= d;
  SAIL_U.uT.value = CV.t; SAIL_U.uFill.value += (k * (0.92 + 0.08 * Math.sin(CV.t * 1.3)) - SAIL_U.uFill.value) * Math.min(1, dt * 1.5); SAIL_U.uDown.value += ((CV.sails ? 0 : 1) - SAIL_U.uDown.value) * Math.min(1, dt * 0.9); SAIL_U.uLit.value = 0.5 * (1 - CV.night);
  if (V.roof.userData.k > 0.004) { V.roof.userData.k *= Math.pow(0.02, dt); V.roof.userData.w = (V.roof.userData.w || 0) + dt * 17; roofShape(V.roof.userData.k * Math.cos(V.roof.userData.w), V.roof.userData.u || 0); }
  V.awning.position.y = 3.4 + 0.03 * k * Math.sin(CV.t * 9); for (const l of V.lamps) l.material.opacity = 0.25 + 0.65 * CV.night;
  DUST_U.uRun.value = CV.at; DUST_U.uV.value = clamp((v - 1) / 9, 0, 1); DUST_U.uT.value = CV.t; const H = R.renderer.getDrawingBufferSize(tmpSize).y; DUST_U.uPx.value = H * 0.5 / Math.tan(R.camera.fov * Math.PI / 360); DUST_U.uSunC.value.copy(R.sun.color).multiplyScalar(0.55 + 0.25 * R.sun.intensity * 0.4); DUST_U.uLow.value.copy(R.skyColor).multiplyScalar(0.7);
  viewWind(dt); viewGiants(); if (typeof viewRaid === 'function') viewRaid(dt); if (typeof viewLongRoad === 'function') viewLongRoad(dt);
}
// The rules: called with the simulation.
function stepConvoy(dt) {
  if (!onRoad()) return; const p = G.player; if (p.deck === undefined) p.deck = G.kart ? 0 : onDeck(p.x / PX, p.y / PX) ? 1 : 0; if (G.kart) p.deck = 0;
  if (typeof stepRaid === 'function') stepRaid(dt); if (typeof stepLongRoad === 'function') stepLongRoad(dt);
}
