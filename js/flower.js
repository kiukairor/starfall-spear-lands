// The flower that catches the Lumen (Verdant). It is as big as a house, it has teeth, it closes round her when she comes down, and it does
// not let go until the forest is well. You climb down a vine; at its foot stands Chief Nalu, who lets a living vine hold your weapon shut.
//   flowerArrive(done)   in place of the landing shot on Verdant          flowerOpens(go)   before every take-off from Verdant
//   naluTies()           the talk and the film of the vine
// FLW.k is how far it is closed: 0 lies open, 0.8 holds her, 1 is a bud.

const FLW = { world: null, k: 0.8, to: 0.8, rate: 1, shape: -1 };
const FLW_R = 4.7; // where the petals stand on the ground, metres from the ship
const flowerDoor = () => 2.05; // the side of the camp where no house stands: there hangs the vine
const naluFoot = () => { const s = shipPos(), a = flowerDoor() - 0.42; return { x: s.x / PX + Math.cos(a) * 9.4, z: s.y / PX + Math.sin(a) * 9.4 }; }; // Nalu waits a little to the side, so that nobody stands in front of a wall of petals
const flowerFoot = (r = 7.0) => { const s = shipPos(), a = flowerDoor(); return { x: s.x / PX + Math.cos(a) * r, z: s.y / PX + Math.sin(a) * r }; };
Object.assign(GREEN_SAYS, {
  V01: ['aria', 'Something has caught us. It is a flower. It has teeth. It is being gentle.'],
  V02: ['aria', 'It will not let go. Climb down. I will keep a light on.'],
  sick: ['nalu', 'Cloud-walker! The forest is sick. Men in hard shells poured black water into it.'],
  queen: ['nalu', 'The bugs drank it. Now their queen is huge and angry, and her breath makes my people ill.'],
  V03: ['nalu', 'Her breath takes the colour out of things. Look at my hands.'],
  V04: ['nalu', 'No blade is drawn under these trees. The vine will hold yours. It lets go when the forest says so.'],
  V05: ['aria', 'The vine is holding your weapon shut. It has a pulse.'],
  V07: ['nalu', 'The Blight is ink. Only colour drives it out. Five guardians carry five colours, and none of them owes us anything.'],
  V08: ['nalu', 'A colour cannot be taken. It is given. Go and be judged.'],
  V09: ['aria', 'Five guardians, no weapon, and a storm. I have had better briefings.'],
  V46: ['nalu', 'The vine has gone back into the ground. It thinks well of you.'],
  V47: ['aria', 'The flower is letting go. I was beginning to think it would keep me.'],
  V49: ['aria', 'We were not kind here, last time. I would like to do it again, properly.', () => !chapterHas('v_queen')],
});

// ---------- The petals ----------

const FLW_U = 16, FLW_V = 18, smooth01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const overGround = (pos, h = 0.9) => { pos.y = Math.max(pos.y, hillAt(pos.x, pos.z) + h); }; // a film camera never goes under a hill
// One petal as a sheet: u from edge to edge (-1..1), v from the foot to the tip (0..1), k how far it is closed. Radius, height and half width.
function petalAt(u, v, k, inner, out) {
  const bow = Math.sin(v * Math.PI), rOpen = FLW_R - 0.7 + v * (inner ? 3.6 : 5.6), yOpen = 0.12 + bow * (inner ? 1.5 : 0.9) + v * v * (inner ? 1.3 : 0.35), h = inner ? 6.2 : 7.4;
  const angShut = (inner ? 0.62 : 0.53) * (1 - Math.pow(v, inner ? 4.5 : 3.0)) * (0.66 + 0.34 * Math.min(1, v * 3)); const rShut = (inner ? -0.5 * Math.min(1, v * 6) : 0) + FLW_R - 0.7 + Math.sin(Math.min(1, v * 1.35) * Math.PI * 0.62) * 1.55 - Math.pow(v, 2.6) * (inner ? 4.2 : 4.9), yShut = 0.05 + h * Math.pow(v, 0.86) + (inner ? 0 : 0.0), e = easeIO(clamp(k, 0, 1)), lag = clamp(e * 1.15 - (1 - v) * 0.1, 0, 1), r = Math.max(0.25, mix(rOpen, rShut, lag)), y = mix(yOpen, yShut, lag);
  const tooth = Math.abs(u) > 0.99 && v > 0.22 && v < 0.96 && Math.round(v * FLW_V) % 2 ? 1 : 0, wide = (0.42 + 1.02 * Math.sin(Math.pow(v, 0.72) * Math.PI * 0.94)) * (inner ? 1.3 : 2.0) * (v > 0.97 ? 0.4 : 1), a = u * mix(Math.min(wide / r, 0.62), angShut, lag) * (1 + tooth * 0.34), cup = (1 - lag) * u * u * 0.5 * bow, frill = Math.sin(v * 21 + u * 5) * 0.05 * v * Math.abs(u);
  const R1 = r + frill + tooth * 0.34; out[0] = Math.cos(a) * R1; out[1] = y + cup + frill + tooth * 0.2; out[2] = Math.sin(a) * R1; return out;
}
function petalShape(inner) {
  const n = (FLW_U + 1) * (FLW_V + 1), g = new THREE.BufferGeometry(), col = new Float32Array(n * 3), idx = [], c = new THREE.Color(), base = new THREE.Color(inner ? '#4a1014' : '#24101a'), tip = new THREE.Color(inner ? '#a83416' : '#5e1c1c'), vein = new THREE.Color(inner ? '#d8641e' : '#8a2f1c'), bone = new THREE.Color('#d8c49a');
  for (let j = 0; j <= FLW_V; j++) for (let i = 0; i <= FLW_U; i++) { const u = i / FLW_U * 2 - 1, v = j / FLW_V, k = (j * (FLW_U + 1) + i) * 3, s = Math.pow(Math.abs(Math.cos(u * 7.85)), 9) * (1 - v * 0.75) * 0.62 + Math.exp(-v * 4.5) * 0.85 + smooth01((Math.abs(u) - 0.72) / 0.28) * 0.42; c.copy(base).lerp(tip, v).lerp(vein, clamp(s, 0, 0.85)); if (Math.abs(u) > 0.99 && v > 0.22 && v < 0.96 && j % 2) c.copy(bone); c.toArray(col, k); if (i < FLW_U && j < FLW_V) { const a = j * (FLW_U + 1) + i, b = a + FLW_U + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 14); return track(g);
}
function petalPose(g, k, inner) { const p = g.attributes.position, o = [0, 0, 0]; let n = 0; for (let j = 0; j <= FLW_V; j++) for (let i = 0; i <= FLW_U; i++) { petalAt(i / FLW_U * 2 - 1, j / FLW_V, k, inner, o); p.setXYZ(n++, o[0], o[1], o[2]); } p.needsUpdate = true; g.computeVertexNormals(); }
function flowerBuild() {
  const s = shipPos(), x = s.x / PX, z = s.y / PX, g = new THREE.Group(), a0 = flowerDoor(), leafM = mat('#33502a', { rough: 0.8 }), M = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, emissive: '#4a0c04', emissiveIntensity: 0.10 })); patchOccluder(M, true); Object.assign(FLW, { world: R.world, g, rings: [], shape: -1, k: FLW.film ? 0 : 0.8, to: FLW.film ? 0 : 0.8, vine: null });
  for (const inner of [false, true]) { const N = 7, geoP = petalShape(inner), m = new THREE.InstancedMesh(geoP, M, N); for (let i = 0; i < N; i++) { dummy.position.set(0, 0, 0); dummy.rotation.set(0, -(a0 + (i + (inner ? 0 : 0.5)) / N * TAU), 0); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); } dummy.rotation.set(0, 0, 0); m.frustumCulled = false; g.add(m); FLW.rings.push({ g: geoP, inner }); }
  // Leaves on the ground, threads with golden heads round the pad, and the vine.
  { const list = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.35, q = new THREE.SphereGeometry(1, 12, 6); q.scale(1.15, 0.07, 2.4); q.rotateX(-0.1); q.translate(0, 0.16, FLW_R + 2.0); q.rotateY(Math.PI / 2 - a); list.push(q); } const m = mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(list)), leafM, 0, 0, 0, g); m.receiveShadow = true; }
  { const T = [], H = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = 3.7 + (i % 3) * 0.22, h = 1.0 + (i * 7 % 5) * 0.16, c = new THREE.CatmullRomCurve3([[Math.cos(a) * r, 0.1, Math.sin(a) * r], [Math.cos(a) * (r + 0.12), h * 0.6, Math.sin(a) * (r + 0.12)], [Math.cos(a) * (r - 0.15), h, Math.sin(a) * (r - 0.15)]].map(p => new THREE.Vector3(...p))); T.push(new THREE.TubeGeometry(c, 6, 0.03, 5)); const b = new THREE.SphereGeometry(0.12, 8, 6); b.scale(1, 0.7, 1); b.translate(Math.cos(a) * (r - 0.15), h, Math.sin(a) * (r - 0.15)); H.push(b); } mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(T)), mat('#6a4a2a', { rough: 0.7 }), 0, 0, 0, g); mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(H)), mat('#ff9a30', { rough: 0.6, glow: '#c85a10' }), 0, 0, 0, g); }
  { const at = r => [Math.cos(a0) * r, Math.sin(a0) * r], c = [[4.6, 7.6], [5.9, 7.0], [6.75, 5.2], [6.85, 3.2], [6.8, 1.4], [6.9, 0.06]].map(([r, y], i) => new THREE.Vector3(at(r)[0] + Math.sin(i * 1.7) * 0.08, y, at(r)[1] + Math.cos(i * 2.1) * 0.08)), list = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 34, 0.055, 7)], cv = new THREE.CatmullRomCurve3(c); for (let i = 0; i < 13; i++) { const p = cv.getPointAt(0.06 + i * 0.072), q = new THREE.SphereGeometry(1, 8, 5); q.scale(0.1, 0.03, 0.24); q.translate(0, 0, 0.24); q.rotateX(0.5); q.rotateY(i * 2.4); q.translate(p.x, p.y, p.z); list.push(q); } const v = FLW.vine = mesh(track(THREE.BufferGeometryUtils.mergeBufferGeometries(list.map(q => { q = q.index ? q.toNonIndexed() : q; return q; }))), leafM, 0, 0, 0, g); v.castShadow = true; }
  greenProp(g, x, z); for (let i = 0; i < 12; i++) { const a = a0 + (i + 0.5) / 12 * TAU; addCollider({ x: (x + Math.cos(a) * 4.9) * PX, y: (z + Math.sin(a) * 4.9) * PX, r: 1.35 * PX }); }
  if (greenChapter().bow === undefined && chapterHas('v_nalu')) greenChapter().bow = 1;
}
function stepFlower(dt) {
  if (FLW.world !== R.world) return; const q = greenChapter();
  if (chapterLater('verdant') && !q.told && greenFree() && !remarksBusy() && GREEN.t > 2) { q.told = 1; remark(GREEN_SAYS.V49); }
}
function viewFlower(dt) {
  if (FLW.world !== R.world || !FLW.g) return; FLW.k = Math.abs(FLW.to - FLW.k) < 0.002 ? FLW.to : damp(FLW.k, FLW.to, FLW.rate, dt); const breath = FLW.k === FLW.to ? Math.sin((GREEN.t + LIVE.t) * 0.8) * 0.006 : 0, k = FLW.k + breath;
  if (Math.abs(k - FLW.shape) > 0.0035) { FLW.shape = k; for (const r of FLW.rings) petalPose(r.g, r.inner ? k * 1.06 : k, r.inner); } if (FLW.vine) FLW.vine.visible = FLW.k > 0.45; viewBow(dt);
}

// ---------- Down into it ----------

function flowerArrive(done) {
  FLW.film = true; if (GREEN.world !== R.world) greenBuild(); FLW.film = false; const first = stepIs('to_verdant'), S = shipPos(), sx = S.x / PX, sz = S.y / PX, y = hillAt(sx, sz), a0 = flowerDoor(), p = G.player, foot = flowerFoot(), back = filmClears([[sx, sz, 15], [foot.x, foot.z, 7]]), V = { x: Math.cos(a0 - 0.28), z: Math.sin(a0 - 0.28) }; if (!(G.landT > 3)) G.landT = 5.2; Object.assign(FLW, { k: 0.62, to: 0, rate: 1.5, shape: -1 });
  const leaves = dt => { for (let i = 0; i < 2; i++) if (Math.random() < dt * 24) { const a = Math.random() * TAU, r = Math.random() * 6; R.particles.push({ x: sx + Math.cos(a) * r, y: 9 + Math.random() * 6, z: sz + Math.sin(a) * r, vx: rand(-1, 1), vy: -1.5, vz: rand(-1, 1), life: 2.4, max: 2.4, size: 0.16, color: new THREE.Color(pick(['#4a5a34', '#5a4a30', '#2f3a28'])), grav: 0.6 }); } };
  const E = { x: foot.x, z: foot.z }, N = naluFoot(), face = Math.atan2(N.z - foot.z, N.x - foot.x); p.x = E.x * PX; p.y = E.z * PX; p.angle = face; R.heroHide = true;
  const slide = { t: 0 }, end = () => { back(); R.heroHide = false; R.heroReach = null; p.lift = 0; p.over = false; p.x = E.x * PX; p.y = E.z * PX; p.angle = R.cam.yaw = face; R.cam.ready = false; G.landT = 0; R.shipFall = 0; Object.assign(FLW, { to: 0.8, rate: 3 }); done(); };
  playCine([
    { dur: 3.7, fov: 52, title: G.planet.name, cap: G.planet.desc, tick: (t, dt) => leaves(dt), at: (t, pos, look) => { const k = easeIO(t); pos.set(sx + V.x * (15.5 - k * 1.5), y + 2.0 + k * 1.2, sz + V.z * (15.5 - k * 1.5)); overGround(pos); look.set(sx, y + 1.5 + Math.min(11, (R.shipFall || 0) * 0.62), sz); } },
    { dur: first ? 7.4 : 3.4, fov: 46, start: () => { FLW.rate = 1.25; if (first) setTimeout(() => { if (G.cine) filmSay(...GREEN_SAYS.V01); }, 1700); }, tick: (t, dt) => { if (!(G.landT > 0.35) && FLW.to === 0) { FLW.to = 0.86; gfS(() => { hiss(2.6, 0.16, 'lowpass', 500, 160, 0, 0, 0.5); voice('sine', 110, 74, 2.2, 0.12, 0, 0, 0.5); }); } }, at: (t, pos, look) => { const k = easeIO(t); pos.set(sx + V.x * (14 + k * 0.6), y + 3.2 + k * 1.2, sz + V.z * (14 + k * 0.6)); overGround(pos); look.set(sx, y + 1.9 + k * 1.2, sz); } },
    { dur: first ? 5.4 : 3.2, fov: 48, start: () => { FLW.to = 0.8; if (first) filmSay(...GREEN_SAYS.V02); }, tick: (t, dt) => { // down the vine, hand over hand
      const T = first ? 2.6 : 1.7; slide.t += dt; const k = clamp((slide.t - (first ? 1.0 : 0.3)) / T, 0, 1), top = 6.3, r = mix(5.9, 7.0, easeIO(Math.min(1, k * 2.4))), l = top * (1 - k * k * 0.35 - k * 0.65); R.heroHide = slide.t < (first ? 0.9 : 0.25); const w = flowerFoot(r + 0.28); p.x = w.x * PX; p.y = w.z * PX; p.over = k < 1; p.lift = Math.max(0, l); p.angle = k < 1 ? face + Math.PI : lerpAngle(p.angle, face, Math.min(1, dt * 7)); const hand = flowerFoot(r - 0.12); R.heroReach = k < 1 && !R.heroHide ? { x: hand.x, y: p.lift + 1.95 + Math.sin(slide.t * 7) * 0.16, z: hand.z, k: 1 } : null;
      if (k >= 1 && !slide.done) { slide.done = 1; p.lift = 0; sfx('land'); burst(p.x, p.y, '#6a5a3a', 12, 0.3); for (let i = 0; i < 6; i++) puff(p.x, p.y, '#e8e0b0', 0.2); } },
      at: (t, pos, look) => { const k = easeIO(t), a = a0 + 0.42 - k * 0.2, r = 13.2 - k * 1.6; pos.set(sx + Math.cos(a) * r, y + 1.7 + (1 - k) * 1.8, sz + Math.sin(a) * r); overGround(pos); look.set(foot.x, y + mix(4.4, 0.75, k), foot.z); } },
  ], end, { rare: first, skip: !first });
}
// Before every take-off from Verdant: the vine goes back into the ground, and the flower lets her go.
function flowerOpens(go) {
  if (G.planet.id !== 'verdant' || GREEN.world !== R.world || FLW.world !== R.world) { go(); return; } const S = shipPos(), sx = S.x / PX, sz = S.y / PX, y = hillAt(sx, sz), a0 = flowerDoor(), first = stepIs('to_kesh'), back = filmClears([[sx, sz, 16]]), c = greenChapter(), p = G.player, V = a0 - 0.28, f = flowerFoot(8.4), nalu = first && c.bow ? R.npcViews.find(v => v.npc.id === 'nalu') : null, shots = [];
  if (nalu) { const g = flowerFoot(9.6); p.x = f.x * PX; p.y = f.z * PX; p.angle = a0 + Math.PI; p.lift = 0; GREEN.naluAt = { x: g.x, z: g.z, a: a0 + Math.PI, reach: 1 }; shots.push({ dur: 4.4, fov: 40, start: () => filmSay(...GREEN_SAYS.V46), tick: t => { if (t > 0.45 && c.bow) { c.bow = 0; sfx('ui'); burst(p.x, p.y, '#4f7a34', 10, 1.0); FLW.back = 1.2; } }, at: (t, pos, look) => { const a = a0 + 1.25, k = easeIO(t); pos.set(f.x + Math.cos(a) * (3.4 - k * 0.4), y + 1.7, f.z + Math.sin(a) * (3.4 - k * 0.4)); look.set(mix(f.x, g.x, 0.4), y + 1.25, mix(f.z, g.z, 0.4)); } }); }
  shots.push({ dur: first ? 4.6 : 2.6, fov: 48, start: () => { R.heroHide = true; FLW.rate = first ? 0.95 : 1.8; FLW.to = 0; gfS(() => { hiss(2.4, 0.14, 'lowpass', 260, 800, 0, 0, 0.7); [294, 370, 440, 587].forEach((q, i) => voice('sine', q, q, 1.8, 0.06, i * 0.22, 0, 0.1)); }); if (first) filmSay(...GREEN_SAYS.V47); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(sx + Math.cos(V) * (15 - k), y + 2.4 + k * 1.6, sz + Math.sin(V) * (15 - k)); overGround(pos); look.set(sx, y + 3.2 - k * 1.2, sz); } });
  playCine(shots, () => { back(); GREEN.naluAt = null; FLW.k = FLW.to = 0; R.heroHide = false; go(); }, { hold: true, rare: first, skip: !first });
}

// ---------- The vine that holds the weapon ----------
// It winds round the weapon on the hero's back, with thorns and five closed buds: each opens and burns in its colour when a guardian has
// been won. It has a pulse, and it draws tight when somebody tries to pull the weapon out.

const BOW = { t: 0, g: null };
function vineRound(turns, r, len, w, n = 90) { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n, a = k * turns * TAU, q = r * (1 + 0.22 * Math.sin(k * 17)); pts.push(new THREE.Vector3(Math.cos(a) * q, (k - 0.5) * len, Math.sin(a) * q)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, w, 6); }
function vineShape() {
  const g = new THREE.Group(), list = [dvTint(vineRound(3.6, 0.075, 1.12, 0.014), '#1f2c16', '#46602c', 0.1), dvTint(vineRound(-2.6, 0.082, 0.98, 0.009), '#26301a', '#536a36', 0.1)]; for (let i = 0; i < 20; i++) { const k = i / 20 + 0.02, a = k * 3.6 * TAU, c = new THREE.ConeGeometry(0.008, 0.05, 5); c.translate(0, 0.025, 0); c.rotateZ(-Math.PI / 2 + 0.35); c.rotateY(-a); c.translate(Math.cos(a) * 0.086, (k - 0.5) * 1.12, Math.sin(a) * 0.086); list.push(dvTint(c, '#7a6a48')); }
  const body = new THREE.Mesh(dvJoin(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); body.castShadow = true; g.add(body); const bud = geo('vine-bud', () => { const q = new THREE.SphereGeometry(0.026, 9, 7); q.scale(1, 1.6, 1); return q; });
  const L = [], C = [], A = [], k = i => 0.14 + i * 0.18, V = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 1));
  g.userData.buds = BLOBS.map(([id, c], i) => { const a = k(i) * 3.6 * TAU, x = Math.cos(a) * 0.1, y = (k(i) - 0.5) * 1.12, z = Math.sin(a) * 0.1, q = bud.clone(), n = q.attributes.position.count; q.setAttribute('mid', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, j) => [x, y, z, i][j % 4]), 4)); L.push(q);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { C.push(x, y, z, i); A.push(u, v); } return { id, y, c: new THREE.Color(c), v: V[i], k: chapterHas(id) ? 1 : 0 }; });
  // The five buds are one shape and their five glows another: the card is asked twice instead of ten times.
  const m = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(L), new THREE.MeshStandardMaterial({ color: '#2f3d20', roughness: 0.5 })); m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.75); m.material.onBeforeCompile = sh => { sh.uniforms.uBud = { value: V }; sh.vertexShader = 'attribute vec4 mid; uniform vec4 uBud[5]; varying vec3 vBud;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec4 bd = uBud[int(mid.w + 0.5)]; vBud = bd.rgb * 1.5; vec3 transformed = mid.xyz + position * bd.w;'); sh.fragmentShader = 'varying vec3 vBud;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vBud;'); }; m.material.customProgramCacheKey = () => 'buds'; g.add(m);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(C.filter((_, j) => j % 4 < 3), 3)); q.setAttribute('mid', new THREE.Float32BufferAttribute(C, 4)); q.setAttribute('uv', new THREE.Float32BufferAttribute(A, 2)); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.75);
  const s = g.userData.glows = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uBud: { value: V }, tex: { value: glowTexture() } }, vertexShader: 'attribute vec4 mid; uniform vec4 uBud[5]; varying vec2 vAt; varying vec3 vBud; void main() { vAt = uv * 0.5 + 0.5; vBud = uBud[int(mid.w + 0.5)].rgb * 0.35; vec4 p = modelViewMatrix * vec4(position, 1.0); p.xy += uv * 0.08; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D tex; varying vec2 vAt; varying vec3 vBud; void main() { gl_FragColor = vec4(vBud, texture2D(tex, vAt).a); }' })); g.add(s); return g;
}
// The weapon on the hero's back while hands are tied (both worlds); on Verdant with the vine round it.
function wornWeapon() {
  const tied = tiedHands() && !footballOn() && !G.grabbed && R.hero && R.hero.userData.kind === 'human' && R.hero.userData.chest, w = tied ? WEAPONS[G.prog.equipped] : null, key = tied ? w.id : ''; if (BOW.key === key && BOW.hero === R.hero) return; if (BOW.arm) { BOW.arm.removeFromParent(); freeMade(BOW.arm); BOW.arm = BOW.g = null; } const cape = R.hero && R.hero.userData.cloth; if (cape) cape.strap = tied; BOW.key = key; BOW.hero = R.hero; if (!tied) return;
  const u = R.hero.userData, a = BOW.arm = new THREE.Group(), m = oneShadow(makeWeaponModel(w), 'worn-' + w.id), box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), long = size.x > size.y && size.x > size.z ? 'x' : size.z > size.y ? 'z' : 'y', L = Math.max(size.x, size.y, size.z), k = Math.min(1, 1.55 / L), hold = new THREE.Group();
  m.position.sub(mid); hold.add(m); if (long === 'x') hold.rotation.z = Math.PI / 2; else if (long === 'z') hold.rotation.x = -Math.PI / 2; hold.scale.setScalar(k); a.add(hold); a.position.set(0, 0.04, u.cloth ? -0.285 : -0.21); a.rotation.set(0.06, 0, 0.62); if (G.planet.id === 'verdant') { BOW.g = vineShape(); a.add(BOW.g); } u.chest.add(a);
}
function viewBow(dt) { // called on Verdant; the weapon itself is put there by js/render3d.js
  if (!BOW.g) return; const on = greenChapter().bow ? 1 : 0, g = BOW.g; BOW.on = damp(BOW.on ?? on, on, 2.2, dt); g.visible = BOW.on > 0.03; if (AIM.fire && (BOW.t || 0) <= 0 && greenFree()) { BOW.t = 0.9; gfS(() => { hiss(0.35, 0.12, 'bandpass', 900, 500, 0, 0, 3); }); } BOW.t = Math.max(0, BOW.t - dt); const beat = heartAt((GREEN.t + LIVE.t) * 0.8) * 0.05, tight = Math.sin(Math.min(1, BOW.t * 1.6) * Math.PI) * 0.22; g.scale.set((1 + beat - tight) * (1 + (1 - BOW.on) * 1.5), BOW.on, (1 + beat - tight) * (1 + (1 - BOW.on) * 1.5));
  let lit = false; for (const b of g.userData.buds) { b.k = damp(b.k, chapterHas(b.id) && !(GREEN.Q && ['tear', 'fight'].includes(GREEN.Q.part)) ? 1 : 0, 1.2, dt); const f = b.k * (0.8 + 0.2 * Math.sin((GREEN.t + LIVE.t) * 2.1 + b.y * 9)); b.v.set(b.c.r * f, b.c.g * f, b.c.b * f, 1 + 0.5 * b.k); if (b.k > 0.002) lit = true; } g.userData.glows.visible = lit;
}
function naluTies() {
  const c = greenChapter(), later = chapterLater('verdant'), p = G.player, n = npcPos(NPC_BY_ID.nalu); if (chapterHas('v_nalu')) return false;
  const film = () => { // a hand goes to the ground, and something comes out of it
    const h = greenHero(), a = Math.atan2(n.y - p.y, n.x - p.x), y = hillAt(h.x, h.z), back = filmClears([[h.x, h.z, 7]]), F = {}; p.angle = a; const at = { x: h.x + Math.cos(a) * 2.0, z: h.z + Math.sin(a) * 2.0, a: a + Math.PI, reach: 0, low: 1 }; GREEN.naluAt = at;
    const grow = new THREE.Mesh(track(vineRound(3.2, 0.42, 1.5, 0.02, 80)), mat('#3a5226', { rough: 0.7 })), all = grow.geometry.index.count; grow.position.set(h.x, 0.72, h.z); grow.castShadow = true; grow.geometry.setDrawRange(0, 0); R.world.add(grow);
    playCine([
      { dur: 8.2, fov: 38, start: () => { filmSay(...GREEN_SAYS.V04); gfS(() => { hiss(4, 0.12, 'lowpass', 300, 120, 0, 0, 0.8); voice('sine', 55, 66, 4, 0.16, 0.4, 0, 0.8); }); }, tick: (t, dt) => { at.reach = clamp(t * 5, 0, 1); const k = easeIO(clamp((t - 0.22) / 0.6, 0, 1)); grow.geometry.setDrawRange(0, Math.floor(all * k / 3) * 3); if (dt && k > 0 && k < 1 && Math.random() < 0.4) puff(p.x + rand(-16, 16), p.y + rand(-16, 16), '#2a2418', 0.1); if (k >= 1 && !F.on) { F.on = 1; c.bow = 1; BOW.t = 0.9; sfx('thump', 0.5); } if (F.on) grow.scale.set(1 - easeIO(clamp((t - 0.82) / 0.16, 0, 1)) * 0.75, 1, 1 - easeIO(clamp((t - 0.82) / 0.16, 0, 1)) * 0.75); }, at: (t, pos, look) => { const k = easeIO(t), s = a + 2.35 - k * 0.55; pos.set(h.x + Math.cos(s) * (3.6 - k * 0.6), y + 0.9 + k * 0.8, h.z + Math.sin(s) * (3.6 - k * 0.6)); overGround(pos, 0.4); look.set(h.x + Math.cos(a) * 0.5, y + 0.7 + k * 0.55, h.z + Math.sin(a) * 0.5); } },
      { dur: 4.0, fov: 30, start: () => { filmSay(...GREEN_SAYS.V05); grow.visible = false; }, tick: (t, dt) => { at.reach = damp(at.reach, 0, 5, dt); at.low = 0; }, at: (t, pos, look) => { const s = a + Math.PI + 0.35 - t * 0.12; pos.set(h.x + Math.cos(s) * 1.9, y + 1.62, h.z + Math.sin(s) * 1.9); overGround(pos, 0.4); look.set(h.x, y + 1.32, h.z); } },
    ], () => { back(); grow.removeFromParent(); c.bow = 1; R.cam.ready = false; p.angle = R.cam.yaw = a; GREEN.naluAt = { ...at, reach: 0, stay: 1 };
      playDialogue([GREEN_SAYS.V07, GREEN_SAYS.V08, GREEN_SAYS.V09], () => { GREEN.naluAt = null; chapterMark('v_nalu'); }); }, { hold: true, rare: true });
  };
  playDialogue([...(later ? [] : [GREEN_SAYS.sick, GREEN_SAYS.queen]), GREEN_SAYS.V03], film); return true;
}
// Everybody poses first (js/render3d.js), then the chief's hand goes to the ground.
function naluHands() {
  const q = GREEN.naluAt, v = q && R.npcViews.find(o => o.npc.id === 'nalu'); if (!v) return; v.model.position.x = q.x; v.model.position.z = q.z; v.model.rotation.y = Math.PI / 2 - q.a; if (!(q.reach > 0.02) || !v.model.userData.elbows) return;
  heroCrouch(v.model, q.reach); v.model.updateMatrixWorld(true); const c = Math.cos(q.a), s = Math.sin(q.a), y = hillAt(q.x, q.z); for (const i of [0, 1]) { const g = i ? 0.16 : -0.16; aimArm(v.model, i, new THREE.Vector3(q.x + c * 0.55 - s * g, y + (i ? 0.05 : 0.45), q.z + s * 0.55 + c * g), q.reach); }
}
