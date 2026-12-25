// What one sees of the night in the Hall (R12): the three lamplighters, two eyes in the dark, the spear on the floor, the case in the vault,
// and the Captain and Dr. Oren on their way. The lamplighters are the artist's figure (js/lampbody.js, assets/lamp.js); until it is read, and
// if it cannot be read, simple shapes stand there, five draws for all three.
// The light they throw on the floor is made by js/halllight.js from LAMPS; nothing here is a lamp.

const LWV = { world: null, parts: null };
function lwShapes() { // a tall thin keeper: a long coat, a key in its back, and a lamp where the head should be
  const col = (g, c) => { const n = g.index ? g.toNonIndexed() : g, k = n.attributes.position.count, a = new Float32Array(k * 3); tmpColor.set(c); for (let i = 0; i < k; i++) { a[i * 3] = tmpColor.r; a[i * 3 + 1] = tmpColor.g; a[i * 3 + 2] = tmpColor.b; } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n; };
  const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), join = L => THREE.BufferGeometryUtils.mergeBufferGeometries(L), coat = '#1a1713', brass = '#8a6732', iron = '#2c2925', at = placed;
  const body = join([col(lathe([[0.30, 0.52], [0.27, 0.62], [0.215, 1.1], [0.165, 1.42], [0.19, 1.7], [0.25, 2.0], [0.235, 2.1], [0.10, 2.2], [0.055, 2.24], [0.05, 2.44], [0, 2.44]], 18), coat), col(at(new THREE.TorusGeometry(0.168, 0.018, 6, 20), 0, 1.44, 0, Math.PI / 2), brass), col(at(new THREE.TorusGeometry(0.085, 0.02, 6, 16), 0, 2.225, 0, Math.PI / 2), brass), ...[0, 1, 2, 3].map(i => col(at(new THREE.SphereGeometry(0.018, 8, 6), 0, 1.58 + i * 0.12, 0.185 + i * 0.016), brass)),
    col(at(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), 0, 1.72, -0.25, Math.PI / 2), brass), col(at(new THREE.TorusGeometry(0.055, 0.013, 6, 14), 0.06, 1.72, -0.35), brass), col(at(new THREE.TorusGeometry(0.055, 0.013, 6, 14), -0.06, 1.72, -0.35), brass), ...[-1, 1].map(s => col(at(new THREE.SphereGeometry(0.088, 12, 8), s * 0.24, 2.04, 0), brass))]);
  const leg = join([col(at(new THREE.CylinderGeometry(0.04, 0.034, 0.98, 8), 0, -0.49, 0), iron), col(at(new THREE.SphereGeometry(0.05, 8, 6), 0, -0.02, 0), brass), col(at(new THREE.SphereGeometry(1, 10, 6), 0, -0.985, 0.06, 0, 0, 0, 0.06, 0.045, 0.14), iron)]);
  const arm = join([col(at(new THREE.CylinderGeometry(0.052, 0.04, 0.62, 8), 0, -0.3, 0), coat), col(at(new THREE.CylinderGeometry(0.026, 0.022, 0.52, 8), 0, -0.84, 0), iron), col(at(new THREE.SphereGeometry(0.036, 8, 6), 0, -0.6, 0), brass), ...[-1, 0, 1].map(i => col(at(new THREE.CylinderGeometry(0.009, 0.006, 0.15, 5), i * 0.018, -1.16, 0.01, 0.1, 0, i * 0.12), iron))]);
  const cage = [col(at(new THREE.CylinderGeometry(0.17, 0.11, 0.07, 12), 0, 0.03, 0), brass), col(lathe([[0.2, 0.44], [0.19, 0.47], [0.12, 0.56], [0.05, 0.62], [0.045, 0.68], [0, 0.69]], 12), iron), col(at(new THREE.TorusGeometry(0.05, 0.01, 6, 14), 0, 0.73, 0), brass), col(at(new THREE.CylinderGeometry(0.172, 0.172, 0.39, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76), 0, 0.25, 0), iron)]; for (const s of [-1, 1]) cage.push(col(at(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 5), s * 0.15, 0.25, 0.06), brass)); // the hood is open to the front only
  return { body, leg, arm, cage: join(cage), glass: new THREE.CylinderGeometry(0.115, 0.095, 0.33, 14).translate(0, 0.25, 0) };
}
function lwBuild() {
  const P = LWV.geo || (LWV.geo = lwShapes()), g = LWV.group = new THREE.Group(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.55, side: THREE.DoubleSide }), lit = new THREE.MeshBasicMaterial({ color: '#ffffff' }), im = (k, n, q = m) => { const o = new THREE.InstancedMesh(P[k], q, n); o.frustumCulled = false; o.castShadow = k !== 'glass'; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.layers.enable(MIRROR.layer); g.add(o); return o; };
  LWV.parts = { body: im('body', 3), leg: im('leg', 6), arm: im('arm', 6), cage: im('cage', 3), glass: im('glass', 3, lit) }; LWV.parts.glass.setColorAt(0, tmpColor.set('#ffffff'));
  LWV.halo = [0, 1, 2].map(() => { const h = glow('#ffc070', 1.5, 0, 0, 0, g, 0.6); h.material = h.material.clone(); h.layers.enable(MIRROR.layer); return h; });
  const pv = (x, y, z, p) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; }, root = new THREE.Object3D(), trunk = pv(0, 1.02, 0, root), b = pv(0, -1.02, 0, trunk); LWV.rig = { root, trunk, body: b, legs: [pv(-0.1, 1.02, 0, root), pv(0.1, 1.02, 0, root)], arms: [pv(-0.25, 2.02, 0, b), pv(0.25, 2.02, 0, b)], head: pv(0, 2.4, 0, b) }; R.world.add(g); LWV.world = R.world;
}
const LW_GOLD = new THREE.Color('#ffb45a').multiplyScalar(1.7), LW_WHITE = new THREE.Color('#f4f8ff').multiplyScalar(2.6), LW_OUT = new THREE.Color('#15120e'), LW_COLD = new THREE.Color('#e8f0ff');
// Which clip belongs to what a lamplighter is doing.
function lwClip(L) {
  if (LW.mode === 'rest') return 'window'; if (BK.guest && BK.guest.L === L && BK.guest.there) return 'bow'; if (L.blind) return L.walk ? 'feel' : LW.deaf > 0 ? 'stand' : 'listen'; if (L.dark) return 'dark'; if (L.wasDark > 0) return 'wake';
  if (L.walk) return 'walk'; if (L.id === 'winder' && L.stand && !L.late && !(L.sus > 0.05) && !L.hear) return 'wind'; return Math.abs(L.turnV || 0) > 0.5 ? 'turn' : 'stand';
}
function askLamps() { if (LWV.ask || !window.SF_ASSETS || !SF_ASSETS.lamplighter || !window.LamplighterActor || !THREE.GLTFLoader) return; LWV.ask = parseGlb('lamplighter').then(g => { SF_ASSETS.lamplighter = null; LWV.gltf = g; }).catch(e => console.warn('The lamplighters could not be read.', e)); }
function viewFigures(dt) {
  if (LWV.bodyWorld !== R.world) { LWV.bodyWorld = R.world; LWV.actors = LWV.actors || LW.list.map(() => new LamplighterActor(LWV.gltf, { clone: THREE.SkeletonUtils.clone })); for (const a of LWV.actors) { R.world.add(a.root); a.root.traverse(o => { if (o.isMesh) o.layers.enable(MIRROR.layer); }); } }
  LW.list.forEach((L, i) => {
    const a = LWV.actors[i], c = R.camera.position, d = Math.hypot(c.x - L.x, c.z - L.z); a.root.visible = d < 80 && !L.off; const gone = Math.hypot(L.x - (L.ox ?? L.x), L.z - (L.oz ?? L.z)), was = L.oBody ?? L.body, turn = Math.atan2(Math.sin(L.body - was), Math.cos(L.body - was)); L.ox = L.x; L.oz = L.z; L.oBody = L.body; L.turnV = dt > 0 ? mix(L.turnV || 0, turn / dt, Math.min(1, dt * 12)) : 0;
    L.wasDark = L.dark ? 1.2 : Math.max(0, (L.wasDark || 0) - dt); if (!a.root.visible) return; a.root.position.set(L.x, 0, L.z); a.root.rotation.y = Math.PI / 2 - L.body; const yaw = Math.atan2(Math.sin(L.body - L.a), Math.cos(L.body - L.a)); L.neck = mix(L.neck ?? yaw, Math.abs(yaw) > 3 && (L.neck || 0) * yaw < 0 ? yaw + TAU * Math.sign(L.neck) : yaw, Math.min(1, dt * 10)); a.head(L.neck);
    const clip = lwClip(L), own = clip === 'feel' || clip === 'listen' || clip === 'bow'; a.play(clip, clip === 'bow' ? { then: 'offer' } : {}); a.arm(own ? 0 : L.arm || 0); a.tilt(own ? 0 : L.tilt || 0); a.nod(LW.mode !== 'blind' ? L.nod = mix(L.nod || 0, L.hen > 0 ? 0.4 : 0.32 * clamp(1 - (L.far - 2) / 5, 0, 1), Math.min(1, dt * 4)) : 0); L.blind ? a.lamp(Math.max(L.on, 0.42 + 0.08 * Math.sin(viewTime() * 1.7 + i * 2)), 0, 1 - L.on) : a.lamp(L.on, L.white || 0); /* out: only the wick still glows, so that one sees where they stand */ a.far = d > 18; a.halo = GFX.quality === 'light' ? 0 : 1; a.update(dt, gone > 1 ? 0 : gone, LIVE.on ? undefined : LW.t); /* in a talk the great clock stands still; they breathe on without it */
  });
}
function viewLamplighters(dt) {
  askLamps(); if (LWV.gltf) { if (LWV.group) { LWV.group.removeFromParent(); LWV.group = null; LWV.world = null; } if (LW.mode === 'off' || !LW.list.length) { if (LWV.actors) for (const a of LWV.actors) a.root.visible = false; return; } viewFigures(dt); return; }
  const on = LW.mode !== 'off' && LW.list.length > 0; if (!on) { if (LWV.group && LWV.world === R.world) LWV.group.visible = false; return; } if (LWV.world !== R.world) lwBuild(); LWV.group.visible = true; const P = LWV.parts, Q = LWV.rig;
  LW.list.forEach((L, i) => {
    const gait = L.walk ? 1 : 0, w = L.vw = (L.vw || 0) + (gait - (L.vw || 0)) * Math.min(1, dt * 6), ph = L.step * Math.PI, s = Math.sin(ph), dark = L.dark || L.blind && L.on < 0.4, sag = L.vs = (L.vs || 0) + ((L.dark ? 1 : 0) - (L.vs || 0)) * Math.min(1, dt * 3), slow = L.walk === 2 ? 0.5 : 0.36;
    Q.root.position.set(L.x, L.off ? -60 : 0, L.z); Q.root.rotation.set(0, Math.PI / 2 - L.body, 0); Q.trunk.rotation.set(0.05 * w + 0.62 * (L.bow || 0) + 0.12 * sag, 0, 0.03 * s * w); Q.trunk.position.y = 1.02 - Math.abs(s) * 0.03 * w;
    Q.legs[0].rotation.x = -s * slow * w; Q.legs[1].rotation.x = s * slow * w; Q.arms[0].rotation.set(s * 0.22 * w + 0.05, 0, -0.07); Q.arms[1].rotation.set(-s * 0.22 * w + 0.05 - 1.45 * (L.arm || 0), 0, 0.07 + 0.1 * (L.arm || 0)); // one hand held out
    Q.head.rotation.set(0.42 * sag + 0.12 * clamp(1 - (L.far - 2) / 6, 0, 1) - 0.35 * (L.bow || 0), -(L.a - L.body), L.tilt || 0); Q.root.updateMatrixWorld(true);
    P.body.setMatrixAt(i, Q.body.matrixWorld); P.cage.setMatrixAt(i, Q.head.matrixWorld); P.glass.setMatrixAt(i, Q.head.matrixWorld); for (let k = 0; k < 2; k++) { P.leg.setMatrixAt(i * 2 + k, Q.legs[k].matrixWorld); P.arm.setMatrixAt(i * 2 + k, Q.arms[k].matrixWorld); }
    tmpColor.copy(LW_GOLD).lerp(LW_WHITE, L.white || 0).lerp(LW_OUT, 1 - clamp(L.on, 0, 1)); P.glass.setColorAt(i, tmpColor); const h = LWV.halo[i]; h.position.setFromMatrixPosition(Q.head.matrixWorld); h.position.x += Math.cos(L.a) * 0.16; h.position.z += Math.sin(L.a) * 0.16; h.position.y += 0.24; const c = R.camera.position, face = clamp(0.25 + 0.9 * (Math.cos(L.a) * (c.x - L.x) + Math.sin(L.a) * (c.z - L.z)) / (Math.hypot(c.x - L.x, c.z - L.z) || 1), 0.12, 1); h.material.opacity = 0.62 * clamp(L.on, 0, 1) * face * (1 + 0.5 * (L.white || 0)); h.material.color.set('#ffc070').lerp(LW_COLD, L.white || 0); h.scale.setScalar(1.3 + 0.9 * (L.white || 0));
  });
  for (const k in P) P[k].instanceMatrix.needsUpdate = true; P.glass.instanceColor.needsUpdate = true;
}

// ---------- Small things ----------

function bkBuild() {
  const V = BK.view = { world: R.world }, g = V.g = new THREE.Group(); R.world.add(g);
  V.eyes = [-1, 1].map(s => { const e = glow('#b8ff9a', 0.16, 0, 0, 0, g, 1); e.material = e.material.clone(); return e; }); V.glow = V.eyes[0].material.map; V.cat = V.cat || eyeTexture(); V.eyeT = 0;
  const spear = V.spear = makeWeaponModel(WEAPONS.scrap_spear); spear.visible = false; g.add(spear); BK.spear = spear;
  // The case in the vault: a glass bell, a key that floats under it, a snow globe that waits, a drop that has not fallen.
  const v = V.vault = new THREE.Group(); v.position.set(HALL.vault.x, HALL.vault.y + 1.06, HALL.vault.z); g.add(v);
  V.lid = mesh(geo('bk-bell', () => { const L = [[0.505, 0], [0.5, 0.02]]; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; L.push([0.5 * Math.cos(a) + 0.012, 0.56 + 0.44 * Math.sin(a)]); } L.push([0.03, 1.02], [0.055, 1.05], [0.045, 1.09], [0, 1.105]); return new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), 48); }), thinGlass(), 0, 0, 0, v); V.lid.renderOrder = 5; V.lid.castShadow = false;
  V.key = makeStarKey(KEY_COLORS[0]); V.key.scale.setScalar(0.62); v.add(V.key); const globe = V.globe = snowGlobe(); v.add(globe); glow('#cfe6ff', 0.5, 0, 0.2, 0, globe, 0.25);
  V.drop = mesh(geo('bk-drop', () => new THREE.LatheGeometry([[0, 0], [0.016, 0.006], [0.02, 0.02], [0.012, 0.045], [0, 0.075]].map(p => new THREE.Vector2(...p)), 10)), new THREE.MeshStandardMaterial({ color: '#d8f0ff', roughness: 0.05, emissive: '#7aa8c8', emissiveIntensity: 0.6 }), 1.25, 0.55, 0.35, v);
  // Your breath, which stays where you leave it.
  const n = V.n = 36, im = V.breath = new THREE.InstancedMesh(geo('bk-breath', () => new THREE.PlaneGeometry(2, 2)), bkBreath(), n); im.frustumCulled = false; im.count = 0; g.add(im); V.puffs = []; V.next = 0;
}
// The lamp of somebody who stayed at home: it stands on the floor of the Long Gallery and burns low.
function viewFloorLamp() {
  const L = LW.list[0], on = !!L && !!L.off && LW.mode !== 'off'; let q = LWV.floor; if (!on) { if (q) q.visible = false; return; }
  if (!q || LWV.floorWorld !== R.world) { const P = LWV.geo || (LWV.geo = lwShapes()); q = LWV.floor = new THREE.Group(); LWV.floorWorld = R.world; mesh(P.cage, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.55, side: THREE.DoubleSide }), 0, 0, 0, q); LWV.floorGlass = mesh(P.glass, new THREE.MeshBasicMaterial(), 0, 0, 0, q); LWV.floorGlass.castShadow = false; LWV.floorHalo = glow('#ffc070', 0.9, 0, 0.26, 0, q, 0.4); LWV.floorHalo.material = LWV.floorHalo.material.clone(); q.traverse(o => o.layers.enable(MIRROR.layer)); q.rotation.y = 2.5; R.world.add(q); }
  if (LW.mode === 'night') L.on = GFX.quality === 'light' ? 0.8 : 2.6; // seen from the side, light from straight above hardly shines back
  q.visible = true; q.scale.setScalar(1.35); q.position.set(L.x, 0.01, L.z); const k = clamp(L.on * 1.5, 0, 1); LWV.floorGlass.material.color.copy(LW_OUT).lerp(LW_GOLD, k); LWV.floorHalo.visible = GFX.quality !== 'light'; LWV.floorHalo.material.opacity = 0.4 * k;
}
const bkM = new THREE.Object3D();
// Breath that has stopped: soft, torn at the edge, each cloud a little different.
function bkBreath() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 u; varying float s; void main() { u = position.xy; vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); s = fract(instanceMatrix[3].x * 7.3 + instanceMatrix[3].z * 3.1); float r = length(instanceMatrix[0].xyz) * 1.5; c.xy += position.xy * r; gl_Position = projectionMatrix * c; }',
    fragmentShader: 'varying vec2 u; varying float s; void main() { float q = length(u), w = 0.5 + 0.25 * sin(u.x * 5.0 + s * 40.0) + 0.25 * sin(u.y * 6.0 - u.x * 3.0 + s * 23.0), a = smoothstep(1.0, 0.15, q + 0.35 * w - 0.12); gl_FragColor = vec4(0.26, 0.34, 0.42, a * a * 0.075);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
}
function viewVaultCase(dt) {
  const V = BK.view, c = bkC(), near = G.player.under || BK.step === 'after' && Math.hypot(hallMe().x - 88, hallMe().z - 32) < 14 || BK.step !== 'g_out' && Math.hypot(hallMe().x - 88, hallMe().z - 32) < 14; V.vault.visible = near; if (!near) { V.breath.count = 0; V.puffs.length = 0; return; }
  const gone = BK.step === 'g_out' || BK.step === 'after', h = gone ? 3 : clamp(BK.hold, 0, 3), a = easeIO(clamp(h, 0, 1)), b = easeIO(clamp(h - 1, 0, 1)), k = easeIO(clamp(h - 2, 0, 1)), p = G.player, px = p.x / PX - 88, pz = p.y / PX - 32, l = Math.hypot(px, pz) || 1;
  V.lid.position.set(-px / l * 0.62 * a, a * 0.9 - (gone ? 0.9 : 0), -pz / l * 0.62 * a); if (gone) V.lid.position.set(0, 0, 0); V.lid.rotation.z = gone ? 0 : a * 0.12;
  if (V.globe.visible = h > 1.001) globeWave(V.globe); V.globe.position.set(mix(px * 0.75, 0.17, b), mix(0.3, 0, b), mix(pz * 0.75, 0.05, b)); if (gone) V.globe.position.set(0, 0, 0);
  V.key.visible = !gone && !(BK.key > 0.6); V.key.position.set(px * 0.6 * k - 0.05, 0.42 + k * 0.45, pz * 0.6 * k); V.key.rotation.y += dt * (k > 0 ? 0.8 : 0); V.key.userData.h.material.opacity = 0.10 + 0.12 * k; if (G.player.under && V.key.visible) keyRoomStep(HALL.vault.x, HALL.vault.y + 1.5, HALL.vault.z, [V.vault, V.breath, R.hero, V.spear]);
  if (BK.key > 0 || gone) { V.fall = (V.fall || 0) + dt; V.drop.position.y = Math.max(-1.05, 0.55 - 4.9 * V.fall * V.fall); V.drop.visible = V.drop.position.y > -1.0; } else { V.fall = 0; V.drop.position.y = 0.55; V.drop.visible = true; }
  if (p.under && !gone && !(BK.key > 0) && nearTo(88, 32, 4.4) && (V.next -= dt) <= 0) { V.next = 1.5; const q = p.angle; for (let i = 0; i < 3; i++) V.puffs.push({ x: p.x / PX + Math.cos(q) * 0.45 + rnd2(-0.12, 0.12), y: HALL.vault.y + (G.sneak ? 1.05 : 1.52) + rnd2(-0.06, 0.1), z: p.y / PX + Math.sin(q) * 0.45 + rnd2(-0.12, 0.12), r: rnd2(0.1, 0.2), t: 0 }); while (V.puffs.length > V.n) V.puffs.shift(); }
  const let_go = BK.key > 0.9 || gone; V.breath.count = V.puffs.length; V.puffs.forEach((q, i) => { q.t += dt; if (let_go) { q.y += dt * 0.5; q.r *= 1 - dt * 0.9; q.x += dt * 0.2; } const r = q.r * easeIO(Math.min(1, q.t * 1.6)); bkM.position.set(q.x, q.y, q.z); bkM.scale.setScalar(Math.max(0.001, r)); bkM.updateMatrix(); V.breath.setMatrixAt(i, bkM.matrix); }); V.breath.instanceMatrix.needsUpdate = true; if (let_go && V.puffs.length && V.puffs[0].r < 0.02) V.puffs.length = 0;
}
// An eye that shines back at a light: a green disc with a slit in it, and a little shine round it.
function eyeTexture() { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 26, 48, 48, 48); g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(48, 48, 32, 27, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(48, 48, 5.5, 23, 0, 0, 7); x.fill(); return track(new THREE.CanvasTexture(c)); }
function viewFuses(dt) { // light in the gaps of the cupboard while the lamps are out; it trembles when somebody chews
  const m = R.hall && R.hall.fuses; if (!m) return; const dark = HS.dark.lamps > 0, t = viewTime(), want = dark ? 0.95 + 0.12 * Math.sin(t * 23) * Math.sin(t * 7.1) : 0.12; m.material.emissiveIntensity = damp(m.material.emissiveIntensity, want, 6, dt);
}
function viewBreakin(dt) {
  if (!bkOn() || BK.world !== R.world) return; if (!BK.view || BK.view.world !== R.world) bkBuild(); const V = BK.view, T = BK.thief; viewLamplighters(dt); viewFloorLamp();
  for (const v of R.npcViews) { const q = HP[v.npc.id]; if (!q || HP.world !== R.world) continue; v.model.position.x = q.x; v.model.position.z = q.z; const far = q.v > 0 || !nearTo(q.x, q.z, 6.5) || BK.guest || BK.step === 'g_night' && v.npc.id === 'brann'; if (far) v.model.rotation.y = lerpAngle(v.model.rotation.y, Math.PI / 2 - q.a, Math.min(1, dt * 6)); }
  viewFuses(dt); const e = BK.eyes, c = R.camera.position; V.eyeT = e && e.cup ? V.eyeT + dt : 0; for (let i = 0; i < 2; i++) { const s = V.eyes[i]; s.visible = !!e; if (!e) continue; s.material.map = e.cup ? V.cat : V.glow; if (e.cup) s.material.color.setRGB(0.02, 0.72, 0.015); else s.material.color.set('#b8ff9a');
    if (e.cup) { /* in the window of the cupboard: they open, and blink once */ const t = V.eyeT, open = clamp((t - 0.35) / 0.18, 0, 1) * (t > 1.9 && t < 2.08 ? 0.08 : 1); s.position.set(e.x + (i ? 1 : -1) * 0.165, e.y, e.z); s.scale.set(0.31, 0.31 * open, 1); s.visible = open > 0; s.material.opacity = 1; continue; } const l = Math.hypot(c.x - e.x, c.z - e.z) || 1, far = Math.max(1, l / 9), k = (i ? 1 : -1) * 0.1 * far; s.position.set(e.x - (c.z - e.z) / l * k, e.y, e.z + (c.x - e.x) / l * k); const blink = (viewTime() % 3.1) < 0.14 ? 0.05 : 1; s.scale.set(0.24 * far, 0.24 * far * blink, 1); /* two eyes across a dark room must stay two eyes */ s.material.opacity = 0.95; }
  if (T) { V.spear.visible = true; V.spear.position.set(T.x + 0.1, 0.05, T.z); V.spear.rotation.set(0, 0, Math.PI / 2 - 0.02); } else if (!G.cine) V.spear.visible = false;
  const up = WT.k > 0.5; if (up !== !!BK.hid) { BK.hid = up; R.heroHide = up; if (R.aria) R.aria.visible = !up; /* her light hung right before the lens */ } if (BD.view && BD.mode === 'hall') { BD.view.scale.setScalar(BK.zap === 'shoulder' ? 0.6 : 1); if (up && BK.zap === 'shoulder') BD.view.visible = false; } else if (BD.view && BD.view.scale.x !== 1) BD.view.scale.setScalar(1);
  viewVaultCase(dt); if (BK.step === 'g_out' && BK.zap === 'shoulder') { let q = LAMPS.find(o => o.thief); if (!q) { q = { thief: 1, a: 0, far: 0 }; LAMPS.push(q); } q.x = G.player.x / PX; q.z = G.player.y / PX; q.on = G.player.under ? 0 : 0.42 + 0.05 * Math.sin(viewTime() * 5); q.white = 1; }
}
