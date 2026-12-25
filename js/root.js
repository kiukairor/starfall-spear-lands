// EARTH, 4:13, the climb. All that still holds the butchers' street to the ground is a root of rock with a stair cut into it: forty-four
// metres, eleven turns, one for each storey the quarter has gone up. It breaks behind you, never under you.
//   startClimb(done)          W up, S down, Space over a gap. u counts turns, 0 to 11.

const ROOT = { turns: 11, rise: 4, r: 3.55, per: 28, gaps: [[3.0, 3.115], [6.2, 6.302], [9.0, 9.255]] }; // a jump; a cellar door on one hinge; nine steps
const rootLen = Math.hypot(TAU * ROOT.r, ROOT.rise); // metres of stair in one turn
class ClimbRules {
  constructor() { this.u = 0.02; this.v = 0; this.h = 0; this.vy = 0; this.side = 0; this.broken = -1; this.slip = 0; this.slips = [0, 0, 0]; this.held = false; this.coyote = 0; this.ev = []; this.over = false; this.calm = 0; this.t = 0; this.top = 0; }
  gapAt(u) { for (let i = 0; i < 3; i++) if (u > ROOT.gaps[i][0] && u < ROOT.gaps[i][1]) return i; return -1; }
  ground(u) { const g = this.gapAt(u); return g < 0 || g === 1 || g === 2 && this.held; }
  step(dt, I) { // I: { go -1..1, run, jump, side }
    const ev = this.ev; ev.length = 0; if (this.over) return ev; this.t += dt; const air = this.h > 0 || this.vy > 0;
    if (this.slip > 0) { this.slip -= dt; if (this.slip <= 0) { const g = ROOT.gaps[this.slipAt], over = this.slips[this.slipAt] > 1; this.u = over ? g[1] + 0.012 : g[0] - 0.02; this.v = this.h = this.vy = 0; ev.push('up'); } return ev; }
    if (this.wait > 0) { this.wait -= dt; this.v = 0; if (this.wait <= 0) { this.held = true; ev.push('held'); } return ev; }
    const door = this.gapAt(this.u) === 1, want = I.go * (I.run ? 5.2 : 3.7) * (door ? 0.62 : 1); this.v += (want - this.v) * Math.min(1, dt * (air ? 2.5 : 9)); if (air && I.go > 0) this.v = Math.max(this.v, 3.7); this.u += this.v * dt / rootLen; this.side += (clamp(I.side, -1, 1) * 0.45 - this.side) * Math.min(1, dt * 5);
    this.u = Math.max(this.u, 0.02, (this.broken + 2) / ROOT.per); if (this.u > this.top) this.top = this.u;
    const g = this.ground(this.u); this.coyote = g && this.h <= 0 ? 0.13 : this.coyote - dt; if (I.jump && this.coyote > 0 && this.vy <= 0) { this.vy = 5.3; this.h = 0.001; this.coyote = 0; ev.push('jump'); }
    if (this.h > 0 || this.vy > 0) { this.vy -= 13 * dt; this.h += this.vy * dt; if (this.h <= 0) { this.h = 0; this.vy = 0; if (g) ev.push('land'); } }
    if (this.h <= 0 && !g && this.coyote <= 0) { const i = this.gapAt(this.u); if (i === 2 && !this.held) this.u = ROOT.gaps[2][0] - 0.01; else { this.slipAt = i; this.slips[i]++; this.slip = 2.4; ev.push('slip'); } }
    if (!this.held && !(this.wait > 0) && this.u > ROOT.gaps[2][0] - 0.045 && this.h <= 0) { this.wait = 4.6; this.u = Math.min(this.u, ROOT.gaps[2][0] - 0.03); ev.push('nine'); }
    const lose = Math.floor((this.top - 0.42) * ROOT.per) - 1; while (this.broken < lose) { this.broken++; if (this.broken % 7 === 3) ev.push('break'); }
    if (this.u >= ROOT.turns - 0.03) { this.over = true; ev.push('top'); } return ev;
  }
}
const rootAt = (u, side = 0, out = 0) => { const a = u * TAU, r = ROOT.r + side + out; return [Math.cos(a) * r, u * ROOT.rise, Math.sin(a) * r]; };
const rootHole = u => ROOT.gaps.some(g => u > g[0] && u < g[1]);
// One stone of the stair: hollow in the middle where everybody has stepped for four hundred years, the front edge worn round, a corner gone, the underside rough.
function stairStone() {
  const g = new THREE.BoxGeometry(1.9, 0.34, 0.92, 14, 3, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ex = Math.min(0.95 - Math.abs(x), 0.2) / 0.2, ez = Math.min(0.46 - Math.abs(z), 0.12) / 0.12, n = Math.sin(x * 9.1 + z * 5.3) * 0.5 + Math.sin(x * 21 - z * 17) * 0.3 + Math.sin(z * 31 + x * 3) * 0.2;
    if (y > 0.1) { y -= 0.045 * Math.exp(-((x - 0.1) ** 2) * 4) * (0.5 + 0.5 * ez) + 0.05 * (1 - ez) ** 2 + 0.03 * (1 - ex) ** 2 + 0.007 * n; const c = Math.hypot(x - 0.95, z - 0.46); if (c < 0.3) y -= (0.3 - c) * 0.6; } else if (y < 0) { const k = y < -0.1 ? 1 : 0.4; x = x * (1 - 0.14 * k) - 0.1 * k; z *= 1 - 0.2 * k; y += (y < -0.1 ? 0.05 : 0.02) * n; } if (Math.abs(x) > 0.9) x += 0.03 * n; if (Math.abs(z) > 0.44) z += 0.018 * n; p.setXYZ(i, x, y, z); }
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = THREE.BufferGeometryUtils.mergeVertices(g, 0.004); m.computeVertexNormals(); return m;
}
function climbBuild(F) {
  const s = F.scene, C = F.C = new ClimbRules(), rock = stoneMat({ color: '#5e5750', deep: 0.4, fine: 1.8, wet: 0.7, lay: 1, m: 2.9, tri: true, relief: 1.8, facet: earthLite() ? 0.35 : 0.12, crag: 0.55 }), cut = stoneMat({ color: '#5f5a54', deep: 0.6, fine: 0.9, wet: 1, lay: 6, m: 1.9, tone: 0.9, relief: 1.3 }), lite = earthLite();
  // the root: a core that is never round
  if (typeof rootTurns !== 'function' || !rootTurns(F)) { const core = new THREE.CylinderGeometry(2.75, 2.75, 60, lite ? 44 : 72, lite ? 100 : 230, true), p = core.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 22, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.sin(a * 3 + y * 0.35) + 0.05 * Math.sin(a * 7 - y * 0.9) + 0.04 * Math.sin(y * 2.1 + a) + Math.max(0, y - 41) ** 2 * 0.05 + Math.max(0, -2 - y) * 0.12; p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); } breakRock(core, 0.62, 0.95, fromAxis); const root = new THREE.Mesh(core, rock); root.receiveShadow = true; s.add(root); }
  const n = F.steps0 = Math.ceil(ROOT.turns * ROOT.per) + 6, sg = stairStone(), q = sg.attributes.position; const st = F.steps = new THREE.InstancedMesh(sg, cut, n); st.frustumCulled = false; st.castShadow = st.receiveShadow = true; F.fall = new Float32Array(n).fill(-1); F.warm = new Float32Array(n); for (let i = 0; i < n; i++) { rootStep(F, i, 0); st.setColorAt(i, tmpColor.setScalar(0.85 + ((i * 7) % 5) * 0.06)); } s.add(st);
  // gap two: somebody's cellar door, on one hinge
  const D = F.door = new THREE.Group(), g1 = ROOT.gaps[1], wood = mat('#4a3626', { rough: 0.85 }), dl = (g1[1] - g1[0]) * rootLen + 0.5; for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.24, 0.07, dl), wood, -0.62 + i * 0.25, 0, dl / 2, D); for (const z of [0.4, dl - 0.4]) mesh(new THREE.BoxGeometry(1.5, 0.05, 0.12), mat('#2a2a2c', { metal: 0.7, rough: 0.5 }), 0, 0.05, z, D); mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 14), mat('#2a2a2c', { metal: 0.7, rough: 0.5 }), 0.45, 0.09, dl - 0.7, D).rotation.x = Math.PI / 2; { const a = rootAt(g1[0] - 0.01), b = rootAt(g1[1] + 0.01); D.position.set(a[0], a[1] + 0.05, a[2]); D.lookAt(b[0], b[1] + 0.05, b[2]); F.doorQ = D.quaternion.clone(); } s.add(D);
  // the quarter over your head, the town under your feet
  const bowl = new THREE.Mesh(new THREE.ConeGeometry(34, 13, 36, 8, true), stoneMat({ color: '#7a7066', deep: 1, fine: 0.3, side: THREE.DoubleSide, lay: 1, m: 4.6, tri: true, relief: 1.6, wet: 0.5 })); { const b = bowl.geometry.attributes.position; for (let i = 0; i < b.count; i++) { const a = Math.atan2(b.getZ(i), b.getX(i)), k = 1 + 0.13 * Math.sin(a * 4) + 0.08 * Math.sin(a * 9 + 2); b.setX(i, b.getX(i) * k); b.setZ(i, b.getZ(i) * k); b.setY(i, b.getY(i) + Math.sin(a * 5 + b.getY(i)) * 0.7); } bowl.geometry.computeVertexNormals(); } bowl.rotation.x = Math.PI; bowl.position.y = 51.5; s.add(bowl);
  const hs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#2c2824', roughness: 0.9 }), 34), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0); hs.material.userData.once = true; for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, r = 30 + (i % 3); Q.setFromAxisAngle(U, -a); M.compose(new THREE.Vector3(Math.cos(a) * r, 62 + (i * 5 % 4), Math.sin(a) * r), Q, new THREE.Vector3(5, 11 + (i * 5 % 4), 5.6)); hs.setMatrixAt(i, M); } s.add(hs);
  insideSky(F, 1.6); const H = EARTH_HOLE;
  if (townReal(F, -3, H[0], H[1], 82)) { s.remove(bowl, hs); bowl.geometry.dispose(); s.fog.near = 40; s.fog.far = 330; const foot = new THREE.Mesh(new THREE.ConeGeometry(15, 15, 110, 34, true), rock), b = foot.geometry.attributes.position; for (let i = 0; i < b.count; i++) { const a = Math.atan2(b.getZ(i), b.getX(i)), y = b.getY(i), k = 1 + 0.12 * Math.sin(a * 5 + y) + 0.09 * Math.sin(a * 11 - y * 1.7) + 0.05 * Math.sin(y * 4 + a * 3); b.setX(i, b.getX(i) * k); b.setZ(i, b.getZ(i) * k); } breakRock(foot.geometry, 1.5, 2.6, fromAxis, 0.12); foot.position.y = -10.5; s.add(foot); }
  else { townRing(F, -20, 215, 44, 5); townBelow(F, -19.6, 214, H[0], H[1]); const floor = mesh(new THREE.CircleGeometry(260, 40), new THREE.MeshBasicMaterial({ color: '#07090d' }), 0, -20, 0, s); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; }
  // rain, stones on the way down, light through the cracks above
  insideRain(F, { n: 2600, box: [32, 24], speed: 15, len: 0.7, k: 0.22 });
  F.sun.intensity = 1.9; F.sun.color.set('#a9bcd8'); F.warmL = new THREE.PointLight('#ffb060', 0, 11, 1.6); s.add(F.warmL); if (zapWith() && BD.view && BD.mix) { F.zap = BD.view; s.add(BD.view); BD.view.visible = true; BD.view.scale.setScalar(1); buddyClip('run'); }
  if (DG.view && DG.mix) { F.draco = DG.view; s.add(DG.view); DG.view.visible = false; } const a = rootAt(0.02); F.P.x = a[0]; F.P.y = a[1]; F.P.z = a[2]; F.camA = -0.5; F.cy0 = 0; F.dragT = -1;
}
function rootStep(F, i, y, t = 0) { const u = i / ROOT.per, a = u * TAU, hole = rootHole(u); inA.set(Math.cos(a) * (ROOT.r + 0.1), hole ? -90 : u * ROOT.rise - 0.17 + y, Math.sin(a) * (ROOT.r + 0.1)); ejE.set(t * 1.1 * (i % 2 ? 1 : -1), -a, t * 0.8); ejM.compose(inA, ejQ.setFromEuler(ejE), ejS.setScalar(1)); F.steps.setMatrixAt(i, ejM); }
const climbS = (F, k) => cageS(() => { hiss(1.3 * k, 0.4 * k, 'lowpass', 260, 60, 0, 0, 0.9); voice('sine', 52, 30, 1.1 * k, 0.42 * k, 0, 0, 0.02); for (let i = 0; i < 5; i++) hiss(0.06, 0.1 * k, 'bandpass', 700 + Math.random() * 900, 400, 0.3 + Math.random() * 1.6, 0, 2); });
const climbDef = {
  mark: F => Math.floor(F.C.u * 3), markK: 0.6, still(F) { this.help(F); },
  far: 460, fog: '#171d29', near: 16, end: 190, amb: 0.95, up: '#8298bd', down: '#4a3524', lamp: 2.6, lampFar: 9, lampColor: '#bfe2ff', camOpen: true, build: climbBuild, floor: () => 0, shade: true,
  move(F, dt, u, v) {
    const C = F.C, P = F.P, jump = held(' ') && !F.jWas; F.jWas = held(' '); for (const e of C.step(dt, { go: u, run: held('shift'), jump: jump || F.press, side: v })) this.on(F, e); F.press = false;
    const q = rootAt(C.u, C.side), door = C.gapAt(C.u) === 1; let y = q[1] + C.h; if (door) { const t = (C.u - ROOT.gaps[1][0]) / (ROOT.gaps[1][1] - ROOT.gaps[1][0]); y -= 0.32 * Math.sin(t * Math.PI); } if (C.gapAt(C.u) === 2) y += 0.25 * Math.sin((C.u - 9) / 0.255 * Math.PI); if (C.slip > 0) { const g = rootAt(ROOT.gaps[C.slipAt][0] - 0.004, 0.1); q[0] = g[0]; q[2] = g[2]; y = g[1] - 1.75 + clamp(1 - C.slip / 0.5, 0, 1) * 1.6; }
    P.x = q[0]; P.z = q[2]; P.y = C.h > 0 || C.slip > 0 ? y : damp(P.y, y, 16, dt); P.air = C.h > 0; P.vx = P.vz = 0; const a = C.u * TAU, w = C.v; P.vx = -Math.sin(a) * w; P.vz = Math.cos(a) * w; F.pose = C.slip > 0 ? { speed: 0, clip: 'Jump_Loop' } : null;
  },
  on(F, e) {
    if (e === 'break') { if (F.turns) rootDrop(F, Math.floor(F.C.u) - 2); climbS(F, 0.8); F.shake = 0.9; insideSay(F, 'behind', EW.E194); } else if (e === 'slip') { cageS(() => hiss(0.3, 0.3, 'bandpass', 900, 300, 0, 0, 1)); F.shake = 0.5; } else if (e === 'land') sfx('step', 0.8);
    else if (e === 'nine') { F.dragT = 0; if (F.draco) { F.draco.visible = true; dragonClip('fly'); dragonRoar(0.8); } } else if (e === 'held') { insideSay(F, 'nine', EW.E195); if (F.draco) dragonClip('land', true); } else if (e === 'top') { F.shake = 1; climbS(F, 1); leaveInside(F); }
  },
  step(F, dt) {
    const C = F.C; if (F.t > 1 && !F.said.go) { F.said.go = 1; insideHint(F, 'up', `Hold ${K('w')} and climb`); } if (C.u > 2.8 && C.u < 3 && !F.said.jump) { F.said.jump = 1; insideHint(F, 'j', 'SPACE jumps'); }
    if (F.dragT >= 0) F.dragT += dt; if (held('r') && !F.rWas) this.help(F); F.rWas = held('r');
  },
  help(F) { delete F.said['h-up']; delete F.said['h-j']; insideHint(F, 'up', F.C.gapAt(F.C.u + 0.05) === 0 ? 'SPACE jumps' : `Hold ${K('w')} and climb`); },
  view(F, dt) {
    if (F.turns) rootTurnsStep(F, dt); const C = F.C, P = F.P, n = F.steps0; let some = false; for (let i = 0; i <= C.broken && i < n; i++) { if (F.fall[i] > 6) continue; if (F.fall[i] < 0) F.fall[i] = -0.0; F.fall[i] += dt * (0.7 + (i % 4) * 0.2); const t = Math.max(0, F.fall[i] - 0.3); rootStep(F, i, F.fall[i] < 0.3 ? -0.03 * Math.random() : -5.5 * t * t, t); if (F.fall[i] > 6) { ejM.makeTranslation(0, -200, 0); F.steps.setMatrixAt(i, ejM); } some = true; } if (some) F.steps.instanceMatrix.needsUpdate = true;
    // Zapachou a little ahead; every step it lands on is lit for a while
    const zu = Math.min(ROOT.turns, C.u + 0.09 + 0.02 * Math.sin(F.t * 2)), hole = rootHole(zu), z = rootAt(zu, -0.15); if (F.zap) { const v = F.zap; v.position.set(z[0], z[1] + (hole && !(C.held && zu > 8.9) ? 0.7 : Math.abs(Math.sin(F.t * 7)) * 0.1), z[2]); v.rotation.set(0, Math.PI / 2 - (zu * TAU + Math.PI / 2) , 0); BD.mix.update(dt * (0.4 + Math.min(1.4, Math.abs(C.v) * 0.35))); if (Math.abs(C.v) > 0.5) buddyClip('run'); else buddyClip('idle'); }
    const zi = Math.round(zu * ROOT.per); if (zi < n) F.warm[zi] = 1; for (let i = Math.max(0, zi - 30); i < Math.min(n, zi + 2); i++) { F.warm[i] = Math.max(0, F.warm[i] - dt * 0.35); const k = F.warm[i], b = 0.85 + ((i * 7) % 5) * 0.06; F.steps.setColorAt(i, tmpColor.setRGB(b + k * 2.4, b + k * 1.7, b + k * 0.8)); } F.steps.instanceColor.needsUpdate = true; F.warmL.position.set(z[0], z[1] + 0.8, z[2]); F.warmL.intensity = damp(F.warmL.intensity, 2.4, 4, dt);
    const w = Math.floor(C.u * 3); if (F.realTown && w !== F.wakeN) { F.wakeN = w; townWakes(clamp((C.u - 0.7) / 8.5, 0, 1), EARTH_HOLE[0], EARTH_HOLE[1]); }
    // the door gives under your weight
    const on = C.gapAt(C.u) === 1; F.sag = damp(F.sag || 0, on ? 0.13 + 0.03 * Math.sin(F.t * 9) : 0.02, 6, dt); F.door.quaternion.copy(F.doorQ).multiply(ejQ.setFromAxisAngle(inV.set(1, 0, 0), F.sag)); if (on && !F.creak) { F.creak = 1; cageS(() => voice('sawtooth', 210, 130, 0.7, 0.07, 0, 0, 0.1)); } if (C.broken > 6.35 * ROOT.per) F.door.position.y -= dt * 14;
    // nine steps are missing, and he holds both ends together
    if (F.draco && F.dragT >= 0) { const m = rootAt((ROOT.gaps[2][0] + ROOT.gaps[2][1]) / 2, 0.35), a = (ROOT.gaps[2][0] + 0.13) * TAU, k = easeIO(clamp(F.dragT / 3.4, 0, 1)), away = 1 - k, v = F.draco; v.position.set(m[0] + Math.cos(a + 0.7) * 26 * away, m[1] - 2.1 + 9 * away * away - Math.sin(k * Math.PI) * 3, m[2] + Math.sin(a + 0.7) * 26 * away); v.rotation.set(-0.22 * k, -a, 0); DG.mix.update(dt); if (DG.fire && DG.fire.tick) DG.fire.tick(dt); if (F.dragT > 3.2 && !F.thud) { F.thud = 1; F.shake = 1.1; climbS(F, 1); } if (F.dragT > 6) dragonClip('sit'); }
    F.sun.target.position.set(0, P.y, 0); F.sun.position.set(-16, P.y + 22, 14); F.sun.target.updateMatrixWorld(); if (!F.shadowSet) { F.shadowSet = 1; F.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) o.castShadow = false; }); /* only who has bones throws a shadow here: the stair above laid the stone of the root in pure black, and this light was made without it */ const S = F.sun.shadow; F.sun.castShadow = !earthLite(); S.mapSize.set(1024, 1024); S.camera.left = S.camera.bottom = -9; S.camera.right = S.camera.top = 9; S.camera.near = 1; S.camera.far = 60; S.bias = -0.0008; S.normalBias = 0.05; } GFX.shadowDue = true;
    F.shot = climbCam;
  },
  skip(F) { leaveInside(F); },
};
// From outside and a little behind, so that one sees the stair ahead, the town below and what is waiting above.
function climbCam(F, dt, cam) {
  const C = F.C, nine = F.dragT >= 0 && !C.held, back = nine ? -0.02 : -0.62, a0 = C.u * TAU + back; F.camA = F.camB === undefined ? a0 : F.camA + (a0 - F.camA) * Math.min(1, dt * 3.2); F.camB = 1; F.cy0 = damp(F.cy0 || F.P.y, F.P.y, 5, dt); F.camR = damp(F.camR || 9, nine ? 14 : 9.2, 1.6, dt); const r = F.camR, t = clamp(LOOK.tilt, -0.5, 0.5); cam.position.set(Math.cos(F.camA) * r, F.cy0 + 1.5 - t * 6 + (nine ? 2.4 : 0), Math.sin(F.camA) * r); if (F.shake > 0) { F.shake = Math.max(0, F.shake - dt); cam.position.x += wobble(F.t, 1) * F.shake * 0.16; cam.position.y += wobble(F.t, 5) * F.shake * 0.16; }
  const q = rootAt(C.u + (nine ? 0.08 : 0.055), 0.1); cam.up.set(0, 1, 0); inV.set(q[0], F.cy0 + 1.25 + t * 2, q[2]); cam.lookAt(inV); F.hero.visible = true;
}
function startClimb(done) { if (typeof childLoad === 'function') childLoad(); return goInside('climb', climbDef, done); }
