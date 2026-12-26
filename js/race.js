// The race engine. A track is a row of data in js/tracks.js; the road is always the same ribbon, a skin dresses it, and the
// handling is the one core of js/drive.js, with angles measured against the road. A race runs in the place of a flight
// (G.flight with road: true): same pause, same radio, its own picture and its own rules. The world underneath stays loaded.
//
//   startRace(id, opts, onDone)      onDone({ place, won, time, ticks, skipped })
//   opts: { back: the other way round, calm: nobody chases you (js/tracks-kesh.js), hold: seconds before GO, easy: how many times this one was lost, lines: [[who, text], ...] said before the start }

const RACE = { step: 2, g: 22, every: 40, low: 19 };
const RACE_RIDES = { // m/s and radians, as in VEHICLES (js/drive.js)
  kart: { u: 1, top: 40, boost: 57, back: 0, brake: 30, slow: 3, turn: 1.9, turnB: 1.5, grip: 8, slip: 0.44, coast: 0.7, stones: 0 },
  sail: { u: 1, top: 40, boost: 57, back: 0, brake: 24, slow: 3, turn: 1.9, turnB: 1.5, grip: 6, slip: 0.5, coast: 0.75, stones: 0 },
  toy: { u: 1, top: 40, boost: 57, back: 0, brake: 30, slow: 3, turn: 1.9, turnB: 1.5, grip: 9, slip: 0.46, coast: 0.7, stones: 0, pay: 1.35 },
};

// ---------- The road itself ----------

// plan: [length in metres, turn to the right in degrees, climb in degrees, letters, more]. Letters: r rails on both sides, g no road at
// all, b a row of striped tins, c a crate, j a ramp at the end, s soft edges, t something crosses here, d dark.
// more: { w: half width, z: what this piece is made of, bank: how far it leans, mark: name of the place, x: where the ramp stands, vy: how hard it throws }
function raceTrack(T, back) { // back: the same pieces the other way round
  const D = RACE.step, P = [], p = new THREE.Vector3(0, T.high || 0, 0), v = new THREE.Vector3(), K = { P, crates: [], tins: [], ramps: [], cross: [], marks: {} }, bank = T.bank ?? 0.34; let yaw = 0, pitch = 0, k = 0, climb = 0, s = 0, w = T.half, bk = bank;
  for (const [len, turn, up, f = '', o = {}] of back ? T.plan.slice().reverse().map(([l, a, b, ...q]) => [l, -a, -b, ...q]) : T.plan) {
    const want = turn * Math.PI / 180 / len, n = Math.round(len / D), has = q => f.includes(q); if (has('c')) K.crates.push(s + len * 0.6); if (has('b')) K.tins.push(s + len * 0.55); if (has('j')) K.ramps.push({ s: s + len - 3, x: o.x || 0, w: o.rw || T.half, vy: o.vy || 8 }); if (has('t')) K.cross.push(s + len * 0.5); if (o.mark) K.marks[o.mark] = { s, e: s + len };
    for (let i = 0; i < n; i++) {
      k += (want * 1.12 - k) * 0.07; climb += (up * Math.PI / 180 - climb) * 0.05; yaw -= k * D; pitch = climb; w += ((o.w || T.half) - w) * 0.12; bk += ((o.bank ?? bank) - bk) * 0.08;
      const t = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), R0 = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)), b = clamp(k * 21, -1, 1) * bk;
      const U0 = v.crossVectors(R0, t).normalize().clone(); if (U0.y < 0) U0.negate();
      P.push({ s, p: p.clone(), t, r: R0.clone().multiplyScalar(Math.cos(b)).addScaledVector(U0, -Math.sin(b)), u: U0.clone().multiplyScalar(Math.cos(b)).addScaledVector(R0, Math.sin(b)), k, w, gap: has('g'), rail: has('r'), hold: has('e'), dark: has('d'), z: o.z || 0, gl: has('g') ? s + (n - i) * D : 0 });
      p.addScaledVector(t, D); s += D;
    }
  }
  K.len = s; K.fin = s - (T.tail || 6); return K;
}
const newFrame = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), k: 0, w: 8 }), PF = newFrame(), PQ = newFrame(), PG = newFrame();
function roadAt(K, s, out = PF) { // the frame at a distance s along the road
  const P = K.P, q = clamp(s / RACE.step, 0, P.length - 1.001), i = Math.floor(q), f = q - i, a = P[i], b = P[i + 1];
  for (const c of ['p', 't', 'r', 'u']) out[c].lerpVectors(a[c], b[c], f); if (s < 0) out.p.addScaledVector(a.t, s); if (s > K.len) out.p.addScaledVector(b.t, s - K.len); if (K.heave) out.p.y += K.heave(out.p.z);
  out.k = a.k; out.w = a.w + (b.w - a.w) * f; out.gap = a.gap; out.rail = a.rail; out.hold = a.hold; out.dark = a.dark; out.gl = a.gl; return out;
}
const PM = new THREE.Matrix4(), PB = new THREE.Matrix4(), PV = new THREE.Vector3(), PC = new THREE.Vector3(), PLK = new THREE.Vector3();
// How high a wedge has carried you: it is eleven metres long, and the road throws you from its top.
const rampUp = (K, s, x) => { for (const q of K.ramps) if (s > q.s - 11 && s < q.s + 0.4 && Math.abs(x - q.x) < q.w) return Math.pow(clamp((s - q.s + 11) / 11, 0, 1), 1.6) * 1.5; return 0; };
// Scenery stands along the whole track, but only what can be seen is drawn: near enough for its size, and not behind the camera (what is
// close stays, for its shadow). A twelfth of the kinds is looked through in every picture, so each is fresh five times a second.
function thinLater(F, im) {
  const g = im.geometry, n = im.count, all = im.instanceMatrix.array.slice(), P = new Float32Array(n * 4); if (n < 6) return im; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius + g.boundingSphere.center.length() * 0.5;
  for (let i = 0; i < n; i++) { const q = i * 16; P[i * 4] = all[q + 12]; P[i * 4 + 1] = all[q + 13]; P[i * 4 + 2] = all[q + 14]; P[i * 4 + 3] = r * Math.sqrt(Math.max(all[q] ** 2 + all[q + 1] ** 2 + all[q + 2] ** 2, all[q + 4] ** 2 + all[q + 5] ** 2 + all[q + 6] ** 2, all[q + 8] ** 2 + all[q + 9] ** 2 + all[q + 10] ** 2)); }
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); (F.thin || (F.thin = [])).push({ im, n, all, P, col: null }); return im;
}
function thinOut(F) {
  if (!F.thin) return; const cam = F.camera.position, d = F.camera.getWorldDirection(PLK), jump = !F.thinAt || F.thinAt.distanceToSquared(cam) > 900 || F.thinTo.dot(d) < 0.86; F.thinN = ((F.thinN || 0) + 1) % 12; if (!F.thinAt) { F.thinAt = new THREE.Vector3(); F.thinTo = new THREE.Vector3(); } F.thinAt.copy(cam); if (jump || F.thinN === 0) F.thinTo.copy(d);
  const L = F.hold <= 0 && F.kart ? PV.copy(F.kart.position).sub(cam) : null, LL = L ? L.lengthSq() : 1; // kinds marked edge are looked through in every picture: none may stand between the camera and you
  F.thin.forEach((T, k) => { const edge = L && T.im.userData.edge; if (!jump && !edge && k % 12 !== F.thinN || T.im.userData.own && !T.im.visible) return; const { im, n, all, P } = T, to = im.instanceMatrix.array; if (im.instanceColor && !T.col) T.col = im.instanceColor.array.slice(); let m = 0;
    for (let i = 0; i < n; i++) { const x = P[i * 4] - cam.x, y = P[i * 4 + 1] - cam.y, z = P[i * 4 + 2] - cam.z, r = P[i * 4 + 3], q = Math.sqrt(x * x + y * y + z * z) - r; if (q > 170 + 150 * r || q > 45 && x * d.x + y * d.y + z * d.z < q * 0.25 - r) continue; if (edge && q < 12) { const t = clamp((x * L.x + y * L.y + z * L.z) / LL, 0, 0.92), a = x - L.x * t, b = z - L.z * t; if (a * a + b * b < (r + 0.5) * (r + 0.5)) continue; } if (m !== i || T.moved) { for (let a = i * 16, b = m * 16, e = b + 16; b < e; a++, b++) to[b] = all[a]; if (T.col) for (let c = im.instanceColor.array, j = 0; j < 3; j++) c[m * 3 + j] = T.col[i * 3 + j]; } m++; }
    T.moved = true; im.count = m; if (!im.userData.own) im.visible = m > 0; if (m) { im.instanceMatrix.updateRange.count = m * 16; im.instanceMatrix.needsUpdate = true; if (T.col) im.instanceColor.needsUpdate = true; } });
}
// Things that stand along the road, one draw call for each kind. list: [sample, side -1|1, metres from the middle, turn, size, up]
function putAlong(F, g, m, list, y = 0, size = 1) {
  if (!list.length) return null; const im = new THREE.InstancedMesh(g, m, list.length); im.frustumCulled = false;
  list.forEach(([o, e, w, turn, sz, up], i) => { PB.makeBasis(PV.copy(o.r).negate().clone(), o.u, o.t); const h = y + (up || 0); PB.setPosition(o.p.x + o.r.x * e * w + o.u.x * h, o.p.y + o.r.y * e * w + o.u.y * h, o.p.z + o.r.z * e * w + o.u.z * h); if (turn) PB.multiply(sm1.makeRotationY(turn)); const z = size * (sz || 1); if (z !== 1) PB.scale(PV.setScalar(z)); im.setMatrixAt(i, PB); }); F.scene.add(im); return thinLater(F, im);
}
// Puts something on the road: s along it, x to the right, y up.
function placeOn(F, m, s, x, y, turn = 0, lean = 0, squat = 0) { const f = roadAt(F.K, s, PQ); PM.makeBasis(PV.copy(f.r).negate().clone(), f.u, f.t); m.quaternion.setFromRotationMatrix(PM); m.position.copy(f.p).addScaledVector(f.r, x).addScaledVector(f.u, y); if (turn) m.rotateY(-turn); if (lean) m.rotateZ(lean); if (squat) m.rotateX(squat); }

// ---------- The start ----------

const raceBests = () => G.prog.best || (G.prog.best = {}); // the shortest time on every track
const raceEase = F => challenge() === CHALLENGE.gentle || F.easy >= 2;
function startRace(id, opts = {}, onDone = () => {}) {
  if (G.flight) return null; const T = TRACKS[id], hills = HILL.slice(), rivals = opts.only ? T.foes.filter(q => opts.only.includes(q.id)) : T.foes; if (G.kart) exitKart('time');
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.25, 4200), K = raceTrack(T, opts.back), V = RACE_RIDES[T.ride];
  s.environment = R.scene.environment;
  const F = { road: true, race: id, T, K, V, opts, onDone, hills, scene: s, camera: cam, sun: null, s: 4, x: rivals.length ? -3 : 0, c: newRide(0), fy: 0, ticks: 0, t: 0, run: 0, fallT: 0, shake: 0, place: 1, done: false, spin: 0, shots: [], things: [], live: [], talk: { queue: [], t: 0.6, line: null, age: 0, n: 0, text: '' }, over: 0, easy: opts.easy || 0, hits: 0, stuck: 0, wAt: -9 };
  G.flight = F; HILL.fill(0); hideScreen('hud');
  F.sun = new THREE.DirectionalLight('#fff0dc', 2.8); F.sun.position.set(-420, 260, 90); s.add(F.sun, F.sun.target);
  if (T.shade !== false) { const S = F.sun.shadow, c = S.camera; F.sun.castShadow = true; S.mapSize.set(1024, 1024); c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 160; S.bias = -0.0006; S.normalBias = 0.05; }
  F.sunAt = new THREE.Vector3(-420, 260, 90).normalize(); T.dress(F, K);
  // You. The model hangs in a group that is put on the road; what the vehicle does by itself stays inside it.
  const rig = (m) => { const g = new THREE.Group(); g.add(m); g.userData.k = m; s.add(g); m.traverse(o => { if (o.isMesh) o.castShadow = !o.material.isMeshBasicMaterial; }); return g; };
  F.kart = rig(T.make ? T.make() : T.ride === 'sail' ? makeSailBuggy() : T.ride === 'toy' ? meltToy(makeToyKart(carPaint(true), { gold: rattleCup(), stickers: Object.keys((G.prog.rattle || {}).duels || {}) })) : makeCar(true)); const M = F.kart.userData.k.userData, seat = M.seat || KART_SEAT;
  F.hero = makeHeroModel(G.prog.avatar); F.kart.add(F.hero); F.hero.position.set(0, seat.y, seat.z); F.jets = T.ride === 'kart' ? [-1, 1].map(e => jet(F.kart, e * 0.28, 0.5, -1.12, 0.15, '#ff9a4a')) : []; if (M.flames) for (const q of M.flames) q.visible = false;
  F.foes = rivals.map((q, i) => { const m = rig(q.make()), d = m.userData.k.userData; if (M.flames && d.flames) for (const w of d.flames) w.visible = false; return { ...q, m, d, base: q.base * (T.duel ? 1 : (T.keys ? [0.99, 1.02, 1.06] : [0.93, 1, 1.05])[Object.values(CHALLENGE).indexOf(challenge())] || 1), s: 9 + (i >> 1) * 4.4, x: [3, -3, 0, 6, -6][i % 5], lane: [3, -3, 0, 5, -5][i % 5], v: 0, y: 0, vy: 0, spin: 0, ph: i * 2, fallT: 0, key: 0, lead: 0, down: 0, home: 0, roll: 0 }; });
  F.s = rivals.length ? 5 + (rivals.length >> 1) * 1.6 : 4; F.x = rivals.length === 1 ? -3 : 0; F.start = F.s; F.place = 1 + F.foes.filter(r => r.s > F.s).length;
  layTicks(F); F.crates = K.crates; if (T.items) startToys(F); rideFriends(F); if (T.free) F.free = T.free; if (T.begin) T.begin(F); if (T.tail) marshal(F);
  // Air that rushes past.
  const A = Object.assign({ n: 260, near: 9, far: 50, color: '#ffe6d8', op: 0.35, up: 3 }, T.air), sp = new Float32Array(A.n * 6), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); F.air = A; F.specks = Array.from({ length: A.n }, () => [Math.random() * TAU, A.near + Math.random() * (A.far - A.near), Math.random() * 180]); F.lines = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: A.color, transparent: true, opacity: A.op, blending: THREE.AdditiveBlending, depthWrite: false })); F.lines.frustumCulled = false; s.add(F.lines); F.dust = makeDust(s, 220, false);
  F.ring = new THREE.Mesh(geo('prism-ring', () => new THREE.TorusGeometry(2.2, 0.07, 8, 48)), neon('#7fe8ff')); F.ring.visible = false; s.add(F.ring); F.ringGlow = glow('#7fe8ff', 7, 0, 0, 0, F.ring, 0.5);
  $('flight-hud').classList.remove('last', 'scene', 'quiet'); $('flight-hud').classList.add('road'); $('flight-hud').classList.toggle('racing', !T.free); $('flight-choice').classList.add('hidden'); $('flight-radio').classList.remove('on'); showScreen('flight-hud'); raceHud(true);
  if (window.VOICE_INDEX) { const p = T.ride === 'toy' ? 'rattle' : 'kesh'; if (VOICE_INDEX.packs.includes(p)) Voice.pack(p); }
  G.hush = true; stopMusic(); const L = opts.lines || (T.lines && T.lines(F)) || []; if (L.length) radio(F, L);
  F.hold = opts.hold || (T.hold ? T.hold(L) : 4.4); F.hold0 = F.hold; stepRace(F, 0.001); requestAnimationFrame(() => requestAnimationFrame(() => cloudWhite(0, 1.2))); return F;
}
// Small things along the best line: inside of every bend, weaving on the straights. Forty of them are a boost.
function layTicks(F) {
  const T = F.T, K = F.K, tk = [], rnd = seededRandom(12); F.tick = tk; if (T.ticks === false) return;
  const line = s => { const o = K.P[clamp(Math.floor((s + 14) / RACE.step), 0, K.P.length - 1)]; return clamp(o.k * 900, -1, 1) * o.w * 0.62; };
  for (let q = 70; q < K.len - 60; q += T.tickGap || 46) { const x0 = (rnd() - 0.5) * T.half * 1.1, x1 = clamp(x0 + (rnd() - 0.5) * T.half * 0.8, -T.half * 0.76, T.half * 0.76); for (let i = 0; i < 6; i++) { const at = q + i * 4.2, o = K.P[Math.floor(at / RACE.step)]; if (!o || o.gap || at + 6 > K.fin) continue; const b = line(at), m = Math.min(1, Math.abs(o.k) * 700); tk.push({ s: at, x: mix(mix(x0, x1, i / 5), b, m), got: false }); } }
  const g = T.tickShape ? T.tickShape() : geo('prism-tick', () => mergeAll([placed(new THREE.OctahedronGeometry(1, 0), 0, 0.26, 0, 0, 0, 0, 0.1, 0.42, 0.05), placed(new THREE.OctahedronGeometry(1, 0), 0.15, -0.05, 0, 0, 0, -1.2, 0.08, 0.26, 0.05), placed(new THREE.TorusGeometry(0.07, 0.03, 6, 12), 0, -0.1, 0)]));
  const tm = neon(T.tickColor || '#ffd888'); if (g.attributes.color) tm.vertexColors = true; F.tickMesh = new THREE.InstancedMesh(g, tm, Math.max(1, tk.length)); F.tickMesh.frustumCulled = false; F.scene.add(F.tickMesh);
}
function endRace(skipped, why) {
  const F = G.flight, T = F && F.T; if (!F || F.done) return; F.done = true; G.hush = false; humStopAll('drive-'); humStopAll('race-'); $('flight-hud').classList.remove('road', 'racing', 'board'); hideScreen('flight-hud'); raceHud(false); cloudWhite(1); setTimeout(() => cloudWhite(0, 1.4), 120); G.flight = null; HILL.set(F.hills); G.musicBox = false; for (const q of [F.zap, F.draco]) if (q) q.removeFromParent(); // back to the world with them
  const keep = new Set([...Object.values(GEO_CACHE).flatMap(q => (Array.isArray(q) ? q.map(o => o.geometry) : [q])), ...Object.values(SCULPTS).map(q => q.geometry)]); for (const d of Object.values(DECOR_DEFS)) for (const q of d.parts) keep.add(q.geometry); for (const l of Object.values(TREE_LIB)) for (const q of Object.values(l)) keep.add(q); for (const g of Object.values(SC_LIGHT)) keep.add(g); for (const s of Object.values(SCENERY.parts || {})) for (const p of s.parts) keep.add(p.geometry);
  const own = o => { if (o.isSkinnedMesh) { if (o.skeleton) o.skeleton.dispose(); } else if (o.geometry && !o.isSprite && !keep.has(o.geometry) && !o.geometry.userData.keep && !o.geometry.userData.shared) o.geometry.dispose(); }; if (F.end) F.end(); F.hero.removeFromParent(); F.hero.traverse(own); // you were built for this one race
  F.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } const m = o.material; if (m && m.userData && m.userData.once) { if (m.map) m.map.dispose(); m.dispose(); } let p = o; while (p && !p.userData.folk) p = p.parent; if (!p) own(o); });
  if (F.maps) for (const q of F.maps) q.dispose(); if (F.endLight) F.endLight(); F.scene.clear(); showScreen('hud'); G.landT = 0; R.cam.ready = false; input.keys.clear(); AIM.fire = false; GFX.shadowDue = true;
  const place = skipped ? Math.max(2, F.foes.length ? F.place : 2) : F.place, won = !skipped && place === 1 && !F.caught, time = F.over || F.run; if (!skipped && !F.caught) { const b = raceBests(); if (!b[F.race] || time < b[F.race]) { F.record = !!b[F.race]; b[F.race] = +time.toFixed(1); } }
  if (!skipped && F.foes.length) { const b = buddyState(); if (F.zap) b.wins = (b.wins || 0) + 1; if (F.draco) b.helps = (b.helps || 0) + 1; } // a race ridden together counts like a fight won together
  if (!T.quiet) startMusic(); F.onDone({ place, won, time, ticks: F.ticks, skipped: !!skipped, caught: !!F.caught, record: !!F.record, why, foes: F.foes });
}
const endPrism = skipped => endRace(skipped); // what js/captain.js and js/flight.js call

// ---------- Every frame ----------

function chime() { if (!AUDIO.ctx || !NATURE.out) return; voice('sine', 880, 880, 0.32, 0.1, 0, 0, 0.01); voice('sine', 698, 698, 0.5, 0.1, 0.34, 0, 0.01); } // two soft notes: back on the road, the paper world, the knight (it lived in js/skiff.js until R12)
const sayOnce = (F, k, l, urgent) => { F.said = F.said || {}; if (!F.said[k]) { F.said[k] = 1; radio(F, Array.isArray(l[0]) ? l : [l], urgent); } };
function raceNoise(kind) { return kind; }
function raceBump(F, k = 1) { F.shake = Math.max(F.shake, 0.22 * k); if (CARS.thupT > 0) return; CARS.thupT = 1.5; F.bumps = (F.bumps || 0) + 1; if (canPlay()) { voice('sine', 92, 46, 0.2, 0.4 * k, 0, 0, 0.004); hiss(0.1, 0.12 * k, 'lowpass', 420, 120, 0, 0, 0.7); } }
const raceBoost = (F, t, big) => { F.c.boostT = Math.max(F.c.boostT, t); F.c.boostK = 1; boostSound(F.T.ride, big); F.shake = Math.max(F.shake, 0.22); };
function raceFall(F) { if (F.fallT > 0) return; F.fallT = 2; F.fy = 0; F.falls = (F.falls || 0) + 1; F.c.slide = 0; F.c.drift = 0; F.c.boostT = 0; if (canPlay()) hiss(0.8, 0.22, 'bandpass', 1200, 260, 0, 0, 0.8); }
// One racer over the gaps: leaves the edge with just enough push to reach the other side.
function hop(o, f, dt) { if (f.gap && !(o.y > 0) && !o.fly) { o.fly = true; o.y = 0.001; o.vy = RACE.g / 2 * Math.max(0.3, (f.gl - o.s + 5) / Math.max(o.v, 14)); } if (o.fly || o.y > 0) { o.y += o.vy * dt; o.vy -= RACE.g * dt; if (o.y <= 0 && !f.gap) { o.y = 0; o.fly = false; o.vy = 0; } } }

function stepRace(F, dt) {
  if (F.free) { F.free(F, dt); return; }
  const K = F.K, T = F.T, c = F.c, gentle = raceEase(F); if (F.slowT > 0) { F.slowT -= dt; dt *= 0.35; } F.t += dt; updateRadio(F, dt); if (F.skipT > 0) F.skipT -= dt; CARS.thupT -= dt;
  // Three strokes of a clock, and go. Whoever steps on it exactly then flies off the line; too early, and the wheels spin.
  const w = held('w', 'arrowup'); if (w && !F.wWas) F.wAt = F.t; F.wWas = w;
  if (F.hold > 0 && !F.wait) { const was = Math.ceil(F.hold); F.hold -= dt; const now = Math.ceil(F.hold); if (now < was && now >= 1 && now <= 3) { if (T.stroke) T.stroke(now); else bell(392, 0.6); F.count = now; F.countT = 1; }
    if (F.hold <= 0) { if (T.stroke) T.stroke(0); else bell(784, 0.9); F.count = 0; F.countT = 1.2; if (!T.quiet) { G.hush = false; startMusic(); } F.goAt = F.t; if (w && F.t - F.wAt <= 0.32) { raceBoost(F, 1, true); F.flying = true; } else if (w && !gentle) F.spinT = 0.5; } }
  const run = F.hold <= 0, go = run && !F.over && F.fallT <= 0; if (go) F.run += dt; F.countT = Math.max(0, (F.countT || 0) - dt); if (run && !F.flying && w && F.wAt >= F.goAt && F.wAt - F.goAt < 0.3 && F.t - F.goAt < 0.35) { F.flying = true; raceBoost(F, 1, true); }

  // You: the same hands as on a world. After GO it drives by itself; S brakes.
  const f = roadAt(K, F.s), inp = driveInput(), was = c.speed; F.spinT = (F.spinT || 0) - dt; F.bot && F.bot(F, inp, f);
  const slow = inp.throttle < 0 && c.speed < 13; inp.throttle = !run || F.stay || F.spinT > 0 || F.fallT > 0 ? 0 : slow ? 0 : inp.throttle < 0 ? -1 : 1; if (!go) { inp.steer = F.over ? clamp(-F.x * 0.12, -1, 1) : 0; inp.drift = false; if (!run) c.speed = 0; }
  F.spin = Math.max(0, F.spin - dt); if (F.spin > 0) { inp.steer *= 0.2; inp.drift = false; }
  const soft = T.soft && !f.rail && c.air <= 0 && Math.abs(F.x) > f.w ? 1 : 0; F.soft = soft; const top = (F.over ? 0.95 : 1) * (F.topK || 1) * (soft && !F.shine ? T.soft : 1) * (F.spin > 0 ? 0.3 : 1);
  const did = driveStep(c, inp, dt, F.V, { top, grip: F.slip ? 0.3 : 1, g: RACE.g, lane: { max: T.steer || 0.32, drift: 0.52 } }); if (soft && c.speed > 28 && !F.shine) c.speed -= c.speed * dt * 0.7; if (F.over && !F.stay && c.speed < 30) c.speed = 30;
  if (c.air <= 0 && c.speed > F.V.top * top && !(c.boostT > 0)) c.speed += (F.V.top * top - c.speed) * Math.min(1, dt * 1.2);
  const v = F.fallT > 0 ? 0 : c.speed; F.v = v; F.s += v * Math.cos(c.course) * dt; F.x += Math.sin(c.course) * v * dt + (F.pushX || 0) * dt; F.pushX = (F.pushX || 0) * Math.pow(0.02, dt);
  if (c.air <= 0 && F.fallT <= 0) F.x -= f.k * v * v * dt * (gentle ? 0.16 : 0.42) * (T.pull || 1); // the bend pushes you out
  for (const e of did) { if (e === 'hop') hopSound(); else if (e === 'turbo1' || e === 'turbo2') { boostSound(T.ride, e === 'turbo2'); F.shake = Math.max(F.shake, 0.2); F.slides = (F.slides || 0) + 1; } else if (e === 'land') { landSound(T.ride, c.landK); F.shake = Math.max(F.shake, 0.26 * c.landK); F.lands = (F.lands || 0) + 1; landDust(F, f); if (F.landBoost) { F.landBoost = 0; raceBoost(F, 1.2, true); } else if (F.gapped) { F.gapped = 0; c.boostT = Math.max(c.boostT, 0.5); } } }
  if (c.air <= 0) { for (const q of K.ramps) if (!(q.done > F.t) && F.s > q.s - 1.2 && F.s < q.s + 2.2 && Math.abs(F.x - q.x) < q.w && F.fallT <= 0) { q.done = F.t + 1; c.vy = q.vy * clamp(v / 40, 0.6, 1.15); c.air = 1.5; F.up = 0; } if (f.gap && F.fallT <= 0) { if (v < RACE.low && !gentle && !F.shine) raceFall(F); else { c.vy = RACE.g / 2 * Math.max(0.3, (f.gl - F.s + 5) / Math.max(v, 14)); c.air = 0.001; F.gapped = 1; } } }

  // Edges: a rail holds you, no rail does not. Somebody else does.
  // 'e' in the plan: a narrow piece whose edge holds you all the same, and the leap before it steers you onto it (not on the hardest level).
  const edge = f.w - 0.75, hold = f.hold && challenge() !== CHALLENGE.breaker; if (hold && f.gap && F.fallT <= 0) { F.x += (clamp(F.x, -4.5, 4.5) - F.x) * Math.min(1, dt * 6); c.course *= Math.pow(0.25, dt); } const ax = Math.abs(F.x); F.scrape = Math.max(0, (F.scrape || 0) - dt);
  if (F.fallT <= 0) {
    if (T.soft && !f.rail) { if (ax > f.w + T.verge) { F.x = Math.sign(F.x) * (f.w + T.verge); if (Math.sin(c.course) * F.x > 0) c.course *= 0.2; } }
    else if (f.rail || hold && !f.gap || F.over || T.rails || gentle && !f.gap && ax > edge && ax < edge + 0.4 && !held('shift')) { if (ax > edge) { const side = Math.sign(F.x); if (!(F.touch > F.t) && v > 12) { c.speed *= 0.9; railSparks(F, f, side); } F.touch = F.t + 0.25; F.x = side * edge; if (c.course * side > 0) c.course = 0; if (c.heading * side > 0 && !c.slide) c.heading *= Math.pow(0.001, dt); if (F.pushX * side > 0) F.pushX = 0; F.scrape = 0.12; } }
    else if (c.air <= 0 && ax > f.w + 0.7) raceFall(F);
  } else {
    const q = F.fallT; F.fallT -= dt; if (F.fallT > 1.05) F.fy -= (2 - F.fallT) * 26 * dt;
    else if (q > 1.05) { Object.assign(c, newRide(0)); F.x = 0; F.fy = 6; while (roadAt(K, F.s).gap) F.s += 4; F.s += 3; chime(); cloudWhite(0.35); cloudWhite(0, 0.5); if (T.saved) T.saved(F); else if (!F.saved) { F.saved = 1; radio(F, [['aria', 'Got you. I have never once dropped you.']], true); } }
    else { F.fy = Math.max(0, F.fy - 6.4 * dt); if (F.fallT <= 0) { F.fy = 0; c.speed = 16; } }
  }
  // Ticks, and whatever this track has on its road.
  for (const q of F.tick) if (!q.got && Math.abs(q.s - F.s) < 1.8 && Math.abs(q.x - F.x) < 1.6 && c.air < 1.6 && F.fallT <= 0) { q.got = true; F.ticks++; sfx('coin', 0.4); if (F.ticks % RACE.every === 0) raceBoost(F, 1.8, true); }
  F.hit = held(' ') || AIM.fire; F.use = F.hit && !F.hitWas && go; F.hitWas = F.hit; if (held('f') && !F.fWas) { honk(); F.honk = F.t; } F.fWas = held('f'); const x = held('x'); F.call = x && !F.xWas && go; F.xWas = x;
  if (T.items) stepToys(F, dt); if (T.keys && !F.still) callFriends(F, dt); if (T.step) T.step(F, dt, go);
  for (const q of F.things) stepThing(F, q, dt, go); if (F.things.some(q => q.gone)) F.things = F.things.filter(q => !q.gone);
  if (G.flight !== F) return;

  // The others. They never get too far away: on Rattle their keys show why.
  if (T.keys && F.foes.length > 2 && run && !F.over) stepPack(F, dt, gentle); for (const r of F.foes) stepRival(F, r, dt, run, gentle);
  const front = F.foes.filter(r => r.home || r.s > F.s).length; if (!F.over) F.place = 1 + front; if (T.keys && F.foes.length > 2 && run && !F.over) stepLast(F, dt);
  if (!F.over && F.s >= K.fin) { F.over = F.run; F.overAt = F.t; F.ahead = front; scoreRace(F); if (T.finish) T.finish(F); } if (F.board) { stepBoard(F, dt); if (G.flight !== F) return; }
  if (F.over && !F.stay) { const q = clamp((F.s - K.fin - 6) / (T.out || 30), 0, 1); if (q > 0.55) cloudWhite(clamp((q - 0.55) / 0.35, 0, 1)); if (q > 0.92) { endRace(false); return; } }
  viewRace(F, dt, inp, f, was);
}
function scoreRace(F) { sfx(F.place === 1 ? 'quest' : 'ui'); if (F.place === 1 && F.foes.length) scoreCue('victory', { soft: true }); }
// Company. The toys take turns: one is freshly wound, comes past you and stays in the picture; then its key runs slow and you pass it again. How many are in front of you
// follows from how you drive. On the last stretch nobody waits and nobody hurries: everyone keeps the pace of its own key, and you can count on what you see.
const TOYPACK = { turn: 6.5, ahead: [20, 38, 54, 68, 80], behind: [-13, -27, -40, -52, -64], end: 330 };
function stepPack(F, dt, gentle) {
  const P = F.pack || (F.pack = { q: F.foes.slice().sort((a, b) => b.base - a.base), t: 4, pace: 41, n: 0 }), K = F.K, last = F.s > K.fin - TOYPACK.end; P.pace += (clamp(F.spin > 0 ? P.pace : F.v, 24, 54) - P.pace) * Math.min(1, dt / 6);
  if (last) { if (!P.last) { P.last = 1; const weak = challenge() === CHALLENGE.breaker ? 0 : clamp((40 - P.pace) / 3, 0, 1); for (const r of F.foes) r.pace = r.base * ((gentle ? 0.96 : 0.985) - 0.075 * weak); } return; }
  P.t -= dt; if (P.t <= 0) { P.t = TOYPACK.turn * rand(0.85, 1.2); P.n++; const k = P.pace, most = k > 45 ? [2, 2] : k > 39.5 ? [1, 2] : [2, 3]; P.front = most[P.n % 2]; // the leader's key runs down, the next one is wound
    P.q.push(P.q.shift()); }
  const n = P.front ?? Math.min(2, F.foes.length); P.q.forEach((r, i) => { r.aim = i < n ? TOYPACK.ahead[n - 1 - i] : TOYPACK.behind[i - n]; const d = r.aim - (r.s - F.s); r.pace = clamp(P.pace * (1 + clamp(d / (d > 0 ? 70 : 95), -0.17, i < n ? 0.27 : 0.12)), 26, i < n ? 56 : 49); });
}
// One against one: with a slow driver the rival shows off instead of driving away. He lets you come, drops behind, and passes you again. On the last stretch he only drives.
function duelPace(F, r, dt, gap) {
  r.avg = (r.avg ?? 41) + (clamp(F.v, 22, 54) - (r.avg ?? 41)) * Math.min(1, dt / 6); const weak = challenge() === CHALLENGE.breaker ? 0 : clamp((40.5 - r.avg) / 2.5, 0, 1); if (weak <= 0) { r.pace = 0; return; }
  if (F.s > F.K.fin - 260) { r.pace = r.base * (1 - 0.06 * weak); return; }
  const aim = 7 + 13 * Math.sin(F.t * 0.42 + 1), d = aim + gap, free = 1 + clamp(gap / (gap > 0 ? 150 : 260), -0.17, 0.21); r.pace = mix(r.base * free, clamp(r.avg * (1 + clamp(d / 42, -0.58, 0.22)), 14, 50), weak);
}
// Last for eight seconds: the key of the toy in front of you runs down. It stands for a moment, then it is wound again.
function stepLast(F, dt) {
  const n = F.foes.length; F.lastT = F.place > n && F.fallT <= 0 ? (F.lastT || 0) + dt : 0; F.lastWait = Math.max(0, (F.lastWait || 0) - dt); if (F.lastT < 8 || F.lastWait > 0 || F.s > F.K.fin - 80 || challenge() === CHALLENGE.breaker) return;
  let q = null; for (const r of F.foes) if (r.s > F.s + 4 && !(r.down > 0) && !r.home && !r.off && (!q || r.s < q.s)) q = r; if (q) { q.down = 1.5; F.lastWait = 12; F.lastN = (F.lastN || 0) + 1; }
}
function stepRival(F, r, dt, run, gentle) {
  const K = F.K, T = F.T, g = roadAt(K, r.s, PQ), gap = F.s - r.s; if (r.think) r.think(F, r, dt, gap, run);
  // How well its spring is wound follows from where you are. Nothing is hidden: the key in its back shows it (js/toys.js).
  let k = 1 + clamp(gap / (gap > 0 ? 150 : 260), -0.17, gentle ? 0.10 : 0.21); if (T.keys && run && !F.over) { r.lead = gap < -150 ? r.lead + dt : 0; if (r.lead > 10) { r.lead = 0; r.down = 2; F.rundown = (F.rundown || 0) + 1; if (T.down) T.down(F, r); } } r.down = Math.max(0, r.down - dt); r.spin = Math.max(0, r.spin - dt); r.wet = Math.max(0, (r.wet || 0) - dt);
  if (!T.keys && !T.items && F.foes.length === 1 && run && !F.over) duelPace(F, r, dt, gap); if (r.pace && !F.over) k = r.pace / r.base; if (F.easy >= 2 && T.keys) k *= 0.96; if (r.wet > 0) k *= 0.6; if (r.stall > 0) { r.stall -= dt; k *= 0.35; } const w = !run || r.down > 0 || F.still ? 0 : r.park ? clamp((r.park - r.s) * 1.3, 0, r.base) : r.spin > 0 ? 9 : r.base * k * (1 + 0.04 * Math.sin(F.t * 0.7 + r.ph)) * (r.wide && Math.abs(g.k) > 0.004 ? 0.94 : 1); r.wind = r.down > 0 ? 0 : k;
  if (r.park) { const left = r.park - r.s; r.v = left < 0.3 || F.still ? 0 : Math.min(Math.max(r.v, 2.5), Math.sqrt(2 * 30 * left)); } // rolls to its place and stands
  else if (!r.fly) r.v += (w - r.v) * Math.min(1, dt * (r.spin > 0 || r.down > 0 ? 4 : r.pull || 1.1)); if (!r.off) r.s += r.v * dt; r.roll += r.v * dt;
  const best = clamp(g.k * 700, -1, 1) * g.w * (r.wide ? -0.5 : 0.4); r.lane = clamp(r.lane + Math.sin(F.t * (r.weave ? 1.3 : 0.5) + r.ph) * dt * (r.weave ? 5 : 1.6) + (best - r.lane) * Math.min(1, dt * Math.abs(g.k) * 60), -g.w * 0.74, g.w * 0.74); if (T.keys && !r.parkX) { const near = r.s - F.s, side = Math.sign(r.x - F.x) || 1; if (Math.abs(near) < 17 && Math.abs(r.lane - F.x) < 2.9) r.lane = clamp(F.x + side * 3.2, -g.w * 0.8, g.w * 0.8); } if (r.parkX !== undefined) r.lane = r.parkX; if (r.dodge) r.lane = clamp(r.dodge, -g.w * 0.8, g.w * 0.8); if (!r.off) r.x += (r.lane - r.x) * Math.min(1, dt * 1.4); hop(r, g, dt);
  for (const q of K.ramps) if (!r.fly && r.y <= 0 && r.s > q.s - 1 && r.s < q.s + 1.5 && Math.abs(r.x - q.x) < q.w && r.v > 12) { r.vy = q.vy; r.y = 1.5; }
  if (Math.abs(r.s - F.s) < 2.3 && Math.abs(r.x - F.x) < 1.6 && Math.abs(r.y - F.c.air) < 1 && F.fallT <= 0 && run && !r.off) { const d = Math.sign(F.x - r.x) || 1; F.pushX = clamp((F.pushX || 0) + d * dt * 40, -7, 7); r.lane -= d * dt * 12; r.x -= d * dt * 7; if (F.shine && r.spin <= 0) hitRival(F, r); else raceBump(F, 0.8); }
  if (!F.over && r.s >= K.fin && !r.home) { r.home = F.t; if (T.park) T.park(F, r); } if (r.passed === undefined && run && F.t > (F.goAt || 0) + 4) r.passed = gap > 0; const now = gap > 4 ? true : gap < -4 ? false : r.passed; if (now !== r.passed) { r.passed = now; if (now && r.onPass && !F.over) r.onPass(F, r); if (now) r.look = 1.6; } r.look = Math.max(0, (r.look || 0) - dt);
}
function hitRival(F, r, why) { if (r.felt && why === 'marble') { r.lookBack = 1; return false; } r.spin = 1.3; F.hits++; if (canPlay()) { hiss(0.35, 0.2, 'bandpass', 1500, 500, 0, 0, 1.6); voice('triangle', 620, 180, 0.4, 0.16, 0, 0, 0.004); } if (r.onHit) r.onHit(F, r, why); return true; }
// Something on the road or crossing it. q: { s, x, r, vs, vx, y, m, step(F, q, dt), touch(F, q), once, bump: 0..1 }
function stepThing(F, q, dt, go) {
  if (q.vs) q.s += q.vs * dt; if (q.vx) q.x += q.vx * dt; if (q.step) q.step(F, q, dt); if (q.gone || q.ghost) return;
  if (go && F.c.air < (q.h || 1) && !(q.hitAt > F.t - 1) && Math.abs(q.s - F.s) < (q.rs || q.r || 1) + 1.1 && Math.abs(q.x - F.x) < (q.r || 1) + 0.6) { q.hitAt = F.t; if (!F.shine && q.bump) { F.c.speed *= 1 - 0.45 * q.bump; F.c.boostT = 0; raceBump(F, q.bump); } if (q.touch) q.touch(F, q); }
}
function railSparks(F, f, side) { for (let i = 0; i < 4; i++) F.dust.put(f.p.x + f.r.x * side * f.w + f.u.x * 0.5, f.p.y + f.r.y * side * f.w + f.u.y * 0.5, f.p.z + f.r.z * side * f.w + f.u.z * 0.5, f.t.x * 20 + rand(-2, 2), rand(1, 3), f.t.z * 20 + rand(-2, 2), 0.12, 0.3, '#ffd08a', 0.9, 0.5); }
function landDust(F, f) { const col = F.T.dust || '#c8b8a0'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = F.x + Math.cos(a) * 0.6; F.dust.put(f.p.x + f.r.x * x + f.u.x * 0.2, f.p.y + f.r.y * x + f.u.y * 0.2, f.p.z + f.r.z * x + f.u.z * 0.2, f.t.x * F.v * 0.8 + f.r.x * Math.cos(a) * 5 + f.t.x * Math.sin(a) * 5, 1, f.t.z * F.v * 0.8 + f.r.z * Math.cos(a) * 5 + f.t.z * Math.sin(a) * 5, 0.5, 0.5, col, 0.4, 2); } }

// ---------- The picture ----------

function viewRace(F, dt, inp, f0, was) {
  const K = F.K, T = F.T, c = F.c, ez = Math.min(1, dt * 8), cam = F.camera, B = c.boostT > 0 ? 1 : 0, f = roadAt(K, F.s, PF), M = F.kart.userData.k.userData, u = F.v / F.V.top, side = c.slide; void f0;
  F.lean = (F.lean || 0) + (c.st * (side ? 0.16 : 0.07) * Math.min(1, u) - (F.lean || 0)) * ez; F.dive = (F.dive || 0) + (clamp((was - c.speed) / Math.max(dt, 0.004) / 420, -0.07, 0.10) + (c.air > 0 ? clamp(-c.vy * 0.018, -0.2, 0.22) : 0) - (F.dive || 0)) * ez;
  const land = c.landT > 0 ? Math.sin((1 - c.landT / 0.25) * Math.PI) * c.landK : 0, shiver = Math.sin(F.t * 83) * 0.002 * clamp(u * 1.4 - 0.4, 0, 1), turn = c.heading + (F.spin > 0 ? F.spin * 9.6 : 0);
  F.up = c.air > 0 ? 0 : rampUp(K, F.s, F.x); placeOn(F, F.kart, F.s, F.x, c.air + F.up + F.fy + hopHeight(c) + shiver - land * 0.07 - (F.soft ? 0.12 : 0), turn, F.lean + shiver * 2, F.dive + land * 0.05); F.kart.scale.set(1 + land * 0.04, 1 - land * 0.1, 1 + land * 0.04);
  F.roll = (F.roll || 0) + (F.spinT > 0 ? 26 : F.v) * dt / 0.27; for (const w of M.wheels || []) { w.rotation.order = 'YXZ'; w.rotation.x = F.roll; } for (const w of M.front || (M.wheels || []).slice(0, 2)) w.rotation.y = -c.st * 0.42 + (side ? side * 0.25 : 0);
  for (const j of F.jets) j.scale.set(0.15, 0.15, (B ? 2.6 : 0.5) * (0.85 + Math.random() * 0.3)); if (M.move) M.move({ speed: F.v * 10, st: c.st, slide: side, boostT: c.boostT, stones: F.pots }, dt); driveKart(F.hero, F.kart.userData.k, c.st, F.t);
  for (const r of F.foes) { r.m.visible = !r.hidden && Math.abs(r.s - F.s) < 420; if (!r.m.visible) continue; const d = r.d; if (r.off) r.off(F, r, dt); else placeOn(F, r.m, r.s, r.x, r.y > 0 ? r.y : rampUp(K, r.s, r.x), r.spin > 0 ? r.spin * 9.6 : clamp((r.lane - r.x) * 0.16, -0.4, 0.4), r.spin > 0 ? 0.12 * Math.sin(r.spin * 20) : 0, r.down > 0 ? 0.06 : 0); for (const w of d.wheels || []) { w.rotation.order = 'YXZ'; w.rotation.x = r.roll / 0.27; } if (r.act) r.act(F, r, dt); }
  // Ticks near you turn; the ones you have are gone.
  if (F.tickMesh) { let n = 0; for (const q of F.tick) { if (q.got || q.s < F.s - 2.5 || q.s > F.s + 230) continue; const e = roadAt(K, q.s, PQ); PM.makeBasis(PV.copy(e.r).negate().clone(), e.u, e.t); PM.setPosition(e.p.x + e.r.x * q.x + e.u.x * 0.95, e.p.y + e.r.y * q.x + e.u.y * 0.95, e.p.z + e.r.z * q.x + e.u.z * 0.95); PM.multiply(sm1.makeRotationY(F.t * 2.4 + q.s * 0.2)); F.tickMesh.setMatrixAt(n++, PM); } F.tickMesh.count = n; F.tickMesh.instanceMatrix.needsUpdate = true; }
  F.ring.visible = F.fallT > 0 && F.fallT < 1.25; if (F.ring.visible) { F.ring.position.copy(F.kart.position); F.ring.quaternion.copy(F.kart.quaternion); F.ring.rotateX(Math.PI / 2 + Math.sin(F.t * 3) * 0.2); F.ring.scale.setScalar(1 + Math.max(0, F.fallT - 1) * 6); }
  // Low behind you. It follows you sideways by 60 % only, so you see yourself steer; in a slide it stands outside and looks in.
  F.zoom = (F.zoom || 0) + (B - (F.zoom || 0)) * Math.min(1, dt * (B ? 7 : 3)); F.cs = (F.cs || 0) + (side - (F.cs || 0)) * Math.min(1, dt * 4.5); F.cx = (F.cx ?? F.x) + (F.x - (F.cx ?? F.x)) * Math.min(1, dt * 6.5);
  const C = T.cam || {}, intro = F.hold > 0 ? easeIO(clamp((F.hold - 1.2) / Math.max(1, F.hold0 - 1.4), 0, 1)) : 0, dip = land * -0.15, back = (C.back || 6.4) + F.zoom * 1.3 + u * 0.5 + intro * 8, up = (C.up || 2.7) - 0.25 * Math.min(1, u) + intro * 5.5, over = Math.max(0, Math.abs(F.x) - f.w) * 0.35 * Math.sign(F.x), cx = F.cx * 0.6 + over - F.cs * 1.2;
  F.cu = F.cu || new THREE.Vector3(0, 1, 0); F.cu.lerp(f.u, Math.min(1, dt * 5)).normalize(); F.cy = (F.cy || 0) + (c.air + F.up - (F.cy || 0)) * Math.min(1, dt * 9); const g = roadAt(K, F.s + 15, PG), b = roadAt(K, F.s - back, PQ);
  PC.copy(b.p).addScaledVector(b.r, cx + intro * 9).addScaledVector(F.cu, up + F.cy * 0.75 + dip + Math.min(0, F.fy) * 0.12); PLK.copy(g.p).addScaledVector(g.r, F.cx * 0.62 + F.cs * 2 + c.st * 0.8).addScaledVector(F.cu, 1.1 + F.cy * 0.8 + dip * 0.6);
  F.shake = Math.max(0, F.shake - dt * 1.1); if (F.shake > 0) { const q = F.shake * F.shake * 2.4; PC.x += wobble(F.t, 1) * q; PC.y += wobble(F.t, 5) * q; }
  if (T.look) T.look(F, dt, PC, PLK); cam.position.copy(PC); cam.up.copy(F.cu).lerp(PV.set(0, 1, 0), 0.35).normalize(); cam.lookAt(PLK); const roll = -(F.cs * 0.03 + c.st * 0.012) * Math.min(1, u); F.cr = (F.cr || 0) + (roll - (F.cr || 0)) * Math.min(1, dt * 5); cam.rotateZ(F.cr); const fov = 62 + F.v * 0.18 + F.zoom * 12 + (C.fov || 0); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 9); cam.updateProjectionMatrix(); }
  if (F.hold <= 0 && !F.over) { const near = cam.position.distanceTo(F.kart.position); for (const r of F.foes) if (r.m.visible) { r.lens = cam.position.distanceTo(r.m.position) < near * (r.lens ? 0.78 : 0.7); if (r.lens) r.m.visible = false; } } // whoever comes up from behind does not cover you
  thinOut(F); if (F.sky) F.sky.position.copy(cam.position); if (T.view) T.view(F, dt, f);
  if (F.sun.castShadow) { F.sun.target.position.copy(f.p).addScaledVector(f.t, 9); F.sun.position.copy(F.sun.target.position).addScaledVector(F.sunAt, 80); F.sun.target.updateMatrixWorld(); GFX.shadowDue = true; }
  raceDust(F, dt, f, u); raceAir(F, dt, f); viewFriends(F, dt);
  if (F.tock) viewMarshal(F, dt); if (!F.mute) driveSound({ kind: T.ride, u: F.fallT > 0 ? 0 : u * 0.95, throttle: inp.throttle, slide: side ? c.drift : 0, boost: B, air: c.air > 0, scrape: F.scrape > 0, ground: F.soft ? T.softGround || T.ground : T.ground || 'stone', bend: Math.abs(c.st) * Math.min(1, u), extra: 0.02 + 0.03 * u }, dt); raceHud(true);
}
function raceAir(F, dt, f) {
  const A = F.air, a = F.lines.geometry.attributes.position, w = 0.6 + F.v * 0.09 * (1 + F.zoom * 0.9); F.specks.forEach((q, i) => { q[2] -= F.v * dt * 1.25; if (q[2] < -8) q[2] += 180; const e = q[2], x = Math.cos(q[0]) * q[1], y = A.floor ? 0.3 + Math.abs(Math.sin(q[0])) * q[1] * 0.4 : Math.sin(q[0]) * q[1] + A.up; for (const [j, z] of [[0, e], [1, e + w]]) a.setXYZ(i * 2 + j, f.p.x + f.r.x * x + f.u.x * y + f.t.x * z, f.p.y + f.r.y * x + f.u.y * y + f.t.y * z, f.p.z + f.r.z * x + f.u.z * y + f.t.z * z); }); a.needsUpdate = true; F.lines.material.opacity = A.op * clamp(F.v / 30, 0.15, 1.25) * (1 + F.zoom * 1.3);
}
function raceDust(F, dt, f, u) {
  const T = F.T, c = F.c; F.dust.step(dt); DUST.fov = F.camera.fov; if (F.dust.mat.uniforms.L.value !== (F.dustL ?? 1)) F.dust.mat.uniforms.L.value = F.dustL ?? 1; if (!T.dust || c.air > 0 || F.fallT > 0) return;
  F.dustT = (F.dustT || 0) + dt * (F.spinT > 0 ? 60 : c.slide ? 60 : F.soft ? 70 : 30 * clamp(u - 0.2, 0, 1.4) * (T.dustK ?? 1)); const a = c.heading, ca = Math.cos(a), sa = Math.sin(a);
  while (F.dustT > 1) { F.dustT--; const e = Math.random() < 0.5 ? -1 : 1, bz = -0.8 * ca - 0.55 * e * sa * -1, bx = -0.8 * sa + 0.55 * e * ca, x = F.x + bx, out = c.slide ? -c.slide * rand(3, 8) : rand(-0.8, 0.8), k = F.v * (c.slide ? 0.55 : 0.5), up = c.slide || F.soft ? rand(1, 2.6) : rand(0.4, 1.2); F.dust.put(f.p.x + f.r.x * x + f.t.x * bz + f.u.x * 0.15, f.p.y + f.r.y * x + f.t.y * bz + f.u.y * 0.15, f.p.z + f.r.z * x + f.t.z * bz + f.u.z * 0.15, f.t.x * k + f.r.x * out, f.t.y * k + up, f.t.z * k + f.r.z * out, c.slide || F.soft ? rand(0.4, 0.8) : rand(0.2, 0.42), rand(0.4, 0.85), T.dust, c.slide || F.soft ? 0.5 : 0.28, 2.6); }
  if (c.slide && c.drift > 0.05) { const col = c.drift > DRIVE.orange ? '#ff8a2a' : c.drift > DRIVE.blue ? '#5cc8ff' : '#fff0d0'; F.sparkT = (F.sparkT || 0) + dt * (c.drift > DRIVE.blue ? 90 : 45); while (F.sparkT > 1) { F.sparkT--; const e = Math.random() < 0.5 ? -1 : 1, x = F.x - 0.8 * sa + 0.6 * e * ca, z = -0.8 * ca + 0.6 * e * sa; F.dust.put(f.p.x + f.r.x * x + f.t.x * z + f.u.x * 0.1, f.p.y + f.r.y * x + f.t.y * z + f.u.y * 0.1, f.p.z + f.r.z * x + f.t.z * z + f.u.z * 0.1, f.t.x * F.v * 0.72 + rand(-3, 3), rand(1, 4), f.t.z * F.v * 0.72 + rand(-3, 3), rand(0.05, 0.1), rand(0.2, 0.4), col, 1, 0.1); } }
}

// ---------- What is written on the screen: place, bar, the thing you hold ----------

const RACE_HELP = [['turn', () => `${K('a')} ${K('d')}`, RIDE_ICONS.turn, F => DRIVE_IN.steer !== 0], ['slide', () => K('shift'), RIDE_ICONS.slide, F => F.slides > 0]];
function raceHud(on) {
  let el = document.getElementById('prism-hud'); if (!on) { if (el) el.remove(); return; } const F = G.flight; if (!F || !F.road) return;
  if (!el) { el = document.createElement('div'); el.id = 'prism-hud'; el.className = 'r-' + F.race; el.innerHTML = '<div class="pr-place"><b></b><i></i></div><div class="pr-ticks"></div><div class="pr-item"></div><div class="pr-bar"></div><div class="pr-count"></div><div class="pr-keys"></div><div class="pr-help"></div>'; document.body.appendChild(el); el.querySelector('.pr-bar').innerHTML = [...F.foes.map(q => `<span style="background:${q.color}"></span>`), '<span class="me"></span>'].join(''); if (!F.foes.length) el.querySelector('.pr-place').style.display = 'none'; }
  const q = c => el.querySelector(c), n = F.place, used = G.prog.rideKeys || (G.prog.rideKeys = {}); if (!F.help) F.help = RACE_HELP.filter(h => !used['r-' + h[0]] || F.t < 1).map(h => ({ h, done: 0 })); for (const h of F.help) if (!h.done && F.hold <= 0 && h.h[3](F)) { h.done = 1; used['r-' + h.h[0]] = 1; }
  if ((F.bumps || 0) !== (F.bumpSeen || 0)) { F.bumpSeen = F.bumps; if (F.bumps % 2 === 0) F.helpTill = F.t + 4; } if (F.fallT > 0) F.helpTill = F.t + 5; // after a mistake, and on R
  const again = F.helpTill > F.t, show = !F.over && !F.show && (again || F.run < 20 && F.help.some(h => !h.done)), key = [n, F.ticks, F.countT > 0 ? F.count : '', F.hold > 0, show, again, F.help.map(h => h.done).join(''), F.skipT > 0, F.over > 0, F.show, F.race !== 'home' && toyLead(F)].join();
  if (el.dataset.k !== key) { el.dataset.k = key; q('.pr-place b').textContent = n; q('.pr-place i').textContent = ['', 'st', 'nd', 'rd', 'th', 'th', 'th'][n]; q('.pr-ticks').textContent = F.tick.length && !F.show ? `${F.ticks}` : ''; const c = q('.pr-count'); c.textContent = F.countT > 0 && F.hold > 0 ? F.count || '' : F.countT > 0 ? 'Go!' : ''; c.classList.remove('pop'); void c.offsetWidth; if (F.countT > 0) c.classList.add('pop'); const say = F.race === 'home' ? '' : toyLead(F); q('.pr-help').innerHTML = F.skipT > 0 ? 'Press Enter again to leave the race' : say && `<div class="led-line">${keyCaps(say)}</div>`; const k = q('.pr-keys'); k.classList.toggle('on', show); k.innerHTML = F.help.map(h => `<div class="${h.done && !again ? 'used' : ''}"><svg viewBox="0 0 24 24">${h.h[2]}</svg><b>${h.h[1]()}</b></div>`).join(''); }
  const bar = q('.pr-bar').children; F.foes.forEach((r, i) => { bar[i].style.left = clamp(r.s / F.K.fin, 0, 1) * 100 + '%'; }); bar[F.foes.length].style.left = clamp(F.s / F.K.fin, 0, 1) * 100 + '%';
  if (F.T.items) toyHud(F, q('.pr-item'));
}
