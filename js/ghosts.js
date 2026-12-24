// The ghosts of Nocturne: people of this evening who never went to bed. Small, round, pale and bored. They cannot be hurt and they
// hurt nobody; they blow your lantern out, because it is funny. They drift along their own lines, across the paths, and turn
// towards a light for at most eight metres. Hush puts them to sleep where they float, with a nightcap.
//   hushGhosts(x, z, r)   true if somebody fell asleep     GH.seat = i => [x, y, z, a]   where each one sits instead (the stair, js/moonrise.js)

const GH = { list: [], world: null, seat: null, said: 0, t: 0 };
// Each line: from, to. The first twelve are always there; six more on the middle level, six more on the hard one.
const GHOST_LINES = [[62, 104, 67, 117], [59, 115, 66, 106], [47, 121, 54, 114], [31, 108, 39, 118], [28, 119, 34, 110], [13, 108, 21, 101], [111, 88, 121, 80], [104, 74, 113, 66], [99, 63, 108, 60], [112, 53, 116, 44], [114, 33, 122, 28], [87, 38, 94, 34],
  [37, 95, 42, 103], [26, 101, 33, 93], [49, 111, 43, 104], [124, 79, 117, 74], [106, 47, 101, 58], [101, 31, 110, 25],
  [70, 101, 74, 108], [16, 84, 24, 80], [56, 121, 49, 126], [97, 49, 91, 53], [126, 34, 119, 38], [96, 27, 91, 20]];
const GHOST_TALK = ['...and then I said boo...', '...it was the soup, I think...', '...nine hundred years, and no pudding...', '...he still owes me a candle...', '...is it late? It feels late...', '...I only sat down for a minute...', '...no, YOU go to bed...', '...somebody had the moon a moment ago...'];

function ghostCount() { return [12, 18, 24][nightLevel()]; }
function makeGhosts() {
  GH.list = GHOST_LINES.map(([x0, z0, x1, z1], i) => ({ i, a: [x0, z0], b: [x1, z1], k: (i * 0.37) % 1, dir: i % 2 ? 1 : -1, x: x0, z: z0, y: 1.1, face: 0, st: 'drift', t: 0, cd: 2 + i % 3, sleep: 0, cap: 0, puff: 0, seed: i * 2.1, squash: 0, wave: 0 }));
}
const gone = new THREE.Matrix4().makeScale(0, 0, 0);
function buildGhosts(g) {
  const body = geo('gh-body', () => { // a drop with a frill at the hem
    const N = 22, prof = [[0, 0.44], [0.13, 0.42], [0.24, 0.34], [0.31, 0.21], [0.335, 0.05], [0.33, -0.12], [0.35, -0.28], [0.37, -0.4]], P = [], I = []; prof.forEach(([r, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * TAU, w = j === prof.length - 1 ? 1 : j === prof.length - 2 ? 0.5 : 0; P.push(Math.cos(a) * r * (1 + 0.07 * w * Math.cos(a * 7)), y + 0.075 * w * Math.cos(a * 7), Math.sin(a) * r * (1 + 0.07 * w * Math.cos(a * 7))); } });
    for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; });
  const own = (key, list) => geo(key, () => { const m = mergeAll(list()); R.disposables.splice(R.disposables.indexOf(m), 1); return m; }), on = (r, y, a) => { const R0 = y > 0.2 ? 0.265 : 0.318; return [Math.sin(a) * (R0 + r), y, Math.cos(a) * (R0 + r)]; };
  const awake = own('gh-awake', () => [...[-0.33, 0.33].map(a => placed(new THREE.SphereGeometry(0.042, 10, 8), ...on(-0.008, 0.16, a), 0, a, 0, 0.8, 1.35, 0.4)), placed(new THREE.SphereGeometry(0.03, 10, 8), ...on(-0.004, 0.02, 0), 0, 0, 0, 1, 1.15, 0.4)]);
  const asleep = own('gh-asleep', () => [...[-0.33, 0.33].map(a => placed(new THREE.TorusGeometry(0.045, 0.009, 5, 10, Math.PI), ...on(0.004, 0.15, a), 0, a, Math.PI)), placed(new THREE.TorusGeometry(0.02, 0.009, 5, 10), ...on(0.004, 0.02, 0))]);
  const cap = own('gh-cap', () => { const L = [placed(new THREE.TorusGeometry(0.205, 0.045, 8, 18), 0, 0.33, 0, Math.PI / 2)]; for (let i = 0; i < 6; i++) { const t = i / 6, a = 0.2 + t * 1.5; L.push(placed(new THREE.CylinderGeometry(0.19 * (1 - t) - 0.012, 0.19 * (1 - t) + 0.02, 0.13, 12), Math.sin(a) * 0.32 * t, 0.39 + 0.3 * Math.sin(t * 2.4), 0, 0, 0, -a * t * 1.6)); } L.push(placed(new THREE.SphereGeometry(0.055, 10, 8), 0.34, 0.43, 0)); return L; });
  const n = GHOST_LINES.length, im = (ge, m) => { const o = new THREE.InstancedMesh(ge, track(m), n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; for (let i = 0; i < n; i++) o.setMatrixAt(i, gone); g.add(o); return o; };
  GH.V = { body: im(body, new THREE.MeshStandardMaterial({ color: '#f2f5ff', emissive: '#7f97d8', emissiveIntensity: 0.34, roughness: 0.6, transparent: true, opacity: 0.86, side: THREE.DoubleSide })), awake: im(awake, new THREE.MeshBasicMaterial({ color: '#20242f' })), asleep: im(asleep, new THREE.MeshBasicMaterial({ color: '#20242f' })), cap: im(cap, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })) };
  const c = new THREE.Color(), tones = ['#b8433c', '#3f6fae', '#5d8f4e', '#c99a3a', '#8a5aa8', '#c96f8e']; for (let i = 0; i < n; i++) GH.V.cap.setColorAt(i, c.set(tones[i % 6])); GH.V.cap.castShadow = false;
}

const giggle = () => { if (AUDIO.ctx && NATURE.out) for (let i = 0; i < 5; i++) voice('sine', 620 + i * 55 + rand(-20, 20), 760 + i * 60, 0.09, 0.07, 0.35 + i * 0.1, rand(-0.4, 0.4), 0.01); };
function hushGhosts(x, z, r) { let n = 0; GH.list.slice(0, ghostCount()).forEach(q => { if (Math.hypot(q.x - x, q.z - z) < r && q.sleep <= 0 && q.st !== 'seat') { q.sleep = 12 + n * 0.3; q.st = 'sleep'; q.t = 0; n++; } }); if (n) { GH.slept = (GH.slept || 0) + n; if (typeof caseHush === 'function') caseHush(n); } return n > 0; }
const GH_LURE = { x: 0, z: 0, on: false }; // Zapachou: they are fonder of him than of any lantern
function stepGhosts(dt) {
  if (GH.world !== R.world) { GH.world = R.world; makeGhosts(); } GH.t += dt; const p = G.player, hx = p.x / PX, hz = p.y / PX, peace = morningCame(), day = peace && nightAmount() < 0.5, lvl = nightLevel(), N = ghostCount();
  const home = Math.hypot(hx - REFUGE.x, hz - REFUGE.z) < 17, lure = zapWith() ? [BD.x / PX, BD.y / PX] : null, quiet = G.cine || G.dialogue || G.kart || home || p.depth > 0.6;
  for (const q of GH.list) {
    if (q.i >= N) { q.st = 'none'; continue; } if (q.st === 'none') q.st = 'drift'; q.t += dt; q.cd -= dt; q.puff = Math.max(0, q.puff - dt * 2.2); q.wave = Math.max(0, q.wave - dt); q.cap += ((q.sleep > 0 || day || GH.seat ? 1 : 0) - q.cap) * Math.min(1, dt * 6);
    if (GH.seat) { const s = GH.seat(q.i); if (s) { q.st = 'seat'; q.sleep = 0; const k = Math.min(1, dt * 1.6); q.x += (s[0] - q.x) * k; q.z += (s[2] - q.z) * k; q.y += (s[1] - q.y) * k; q.face = lerpAngle(q.face, Math.atan2(hz - q.z, hx - q.x), Math.min(1, dt * 3)); continue; } }
    if (q.st === 'seat') { q.st = 'drift'; q.t = 0; }
    const d = Math.hypot(hx - q.x, hz - q.z), mid = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], ground = Math.max(0, terrainY(q.x, q.z) - hillAt(q.x, q.z));
    if (q.sleep > 0 || day) { if (!day) { q.sleep -= dt; if (q.sleep <= 0) { q.st = 'drift'; q.t = 0; q.cd = 4; } } q.y += ((day ? 1.25 : 1.35) + ground + 0.06 * Math.sin(GH.t * 1.5 + q.seed) - q.y) * Math.min(1, dt * 2); if (d < 18 && Math.random() < dt * 0.7) R.floaters.push({ x: q.x, y: q.y + 0.6, z: q.z, text: 'z', color: '#cfe0ea', life: 1.8, age: 0, kind: '' }); continue; }
    const T = lure && Math.hypot(lure[0] - q.x, lure[1] - q.z) < 7 ? { x: lure[0], z: lure[1], zap: true } : !peace && !quiet && hasLantern() && LN.lit && d < 9 + lvl ? { x: hx, z: hz } : null, off = Math.hypot(q.x - mid[0], q.z - mid[1]), reach = 8 + Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]) / 2;
    if (q.st === 'blow') { // cheeks full: now is the moment to be somewhere else
      q.puff = 1; q.face = lerpAngle(q.face, Math.atan2(hz - q.z, hx - q.x), Math.min(1, dt * 9)); if (q.t > [0.95, 0.7, 0.5][lvl]) { q.st = 'away'; q.t = 0; q.cd = [16, 11, 7][lvl]; q.puff = 0; if (d < 2.9 && !quiet && blowOut('ghost')) { floater(q.x * PX, q.z * PX, 'pfff!', '#eef2ff', 2.4, 'word'); giggle(); if (typeof caseBlown === 'function') caseBlown(); } else { floater(q.x * PX, q.z * PX, 'pf?', '#cfd6e6', 2.2, 'word'); } }
    } else if (q.st === 'away') { const a = Math.atan2(q.z - hz, q.x - hx); q.x += Math.cos(a) * 2.6 * dt; q.z += Math.sin(a) * 2.6 * dt; q.face = lerpAngle(q.face, a, Math.min(1, dt * 4)); q.squash = 0.12 * Math.sin(q.t * 22) * Math.max(0, 1 - q.t); if (q.t > 2.4) { q.st = 'drift'; q.t = 0; } }
    else if (T && q.cd < 0 && off < reach) {
      const dx = T.x - q.x, dz = T.z - q.z, l = Math.hypot(dx, dz) || 1, v = T.zap ? 1.6 : [1.7, 2.5, 3.3][lvl]; if (q.st !== 'come') { q.st = 'come'; q.t = 0; if (AUDIO.ctx && NATURE.out && d < 14) voice('sine', 340, 520, 0.7, 0.05, 0, clamp((q.x - hx) / 10, -0.8, 0.8), 0.15); }
      if (l > (T.zap ? 1.4 : 1.5)) { q.x += dx / l * v * dt; q.z += dz / l * v * dt; } q.face = lerpAngle(q.face, Math.atan2(dz, dx), Math.min(1, dt * 5)); if (!T.zap && d < 2) { q.st = 'blow'; q.t = 0; if (AUDIO.ctx && NATURE.out) hiss(0.5, 0.07, 'bandpass', 700, 1700, 0, 0, 1.2); }
    } else { // along the line, back and forth
      q.st = 'drift'; const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1; q.k += q.dir * 0.75 / L * dt; if (q.k > 1) { q.k = 1; q.dir = -1; } if (q.k < 0) { q.k = 0; q.dir = 1; } const tx = mix(q.a[0], q.b[0], q.k), tz = mix(q.a[1], q.b[1], q.k), dx = tx - q.x, dz = tz - q.z, l = Math.hypot(dx, dz), v = Math.min(1.3, l * 1.2); if (l > 0.01) { q.x += dx / l * v * dt; q.z += dz / l * v * dt; } q.face = lerpAngle(q.face, peace && d < 7 ? Math.atan2(hz - q.z, hx - q.x) : Math.atan2(dz || 0.01, dx || 0.01), Math.min(1, dt * 1.8)); if (peace && d < 6 && q.cd < 0) { q.cd = 9; q.wave = 1.6; }
      if (!peace && d < 11 && d > 3 && G.time > GH.said && !G.dialogue && !G.cine) { GH.said = G.time + rand(9, 17); R.floaters.push({ x: q.x, y: q.y + 0.75, z: q.z, text: GHOST_TALK[(GH.talk = ((GH.talk ?? q.i) + 1) % GHOST_TALK.length)], color: '#dfe6f8', life: 3.4, age: 0, kind: 'word' }); if (AUDIO.ctx && NATURE.out) for (let i = 0; i < 6; i++) voice('sine', 250 + rand(-50, 60), 230 + rand(-50, 60), 0.16, 0.035, i * 0.17, clamp((q.x - hx) / 10, -0.8, 0.8), 0.03); }
    }
    q.y += (1.05 + ground + 0.16 * Math.sin(GH.t * 1.3 + q.seed) + (q.st === 'blow' ? 0.25 : 0) - q.y) * Math.min(1, dt * 2.5);
  }
}
const ghM = new THREE.Matrix4(), ghQ = new THREE.Quaternion(), ghP = new THREE.Vector3(), ghS = new THREE.Vector3(), ghC = new THREE.Vector3(), ghE = new THREE.Euler();
function viewGhosts(dt) {
  const V = GH.V; if (!V) return; for (const q of GH.list) {
    if (q.st === 'none' || GH.hide) { for (const k in V) V[k].setMatrixAt(q.i, gone); continue; }
    const s = q.st === 'come' ? 0.05 * Math.sin(GH.t * 8) : 0, wide = 1 + 0.32 * q.puff + q.squash + s, sleep = q.cap > 0.5 && q.st !== 'seat', nod = q.st === 'seat' ? 0 : sleep ? 0.25 : q.wave > 0 ? 0.3 * Math.sin(GH.t * 12) : 0;
    ghE.set(sleep ? 0.12 : 0, Math.PI / 2 - q.face, nod, 'YXZ'); ghQ.setFromEuler(ghE); ghP.set(q.x, q.y, q.z); ghS.set(wide, 1 - 0.4 * (wide - 1), wide); ghM.compose(ghP, ghQ, ghS); V.body.setMatrixAt(q.i, ghM); V.awake.setMatrixAt(q.i, sleep ? gone : ghM); V.asleep.setMatrixAt(q.i, sleep ? ghM : gone);
    if (q.cap < 0.03) V.cap.setMatrixAt(q.i, gone); else { const up = q.doff ? q.doff : 0; ghC.set(0.16 * up, 0.42 * up + (1 - q.cap) * 0.7, 0).applyQuaternion(ghQ).add(ghP); ghS.setScalar(Math.max(0.01, q.cap)); V.cap.setMatrixAt(q.i, ghM.compose(ghC, ghQ, ghS)); }
  }
  for (const k in V) V[k].instanceMatrix.needsUpdate = true;
}
