// Hens. Fat, blue-grey, with a white ruff and opinions. Three of them live near Mira and are called the Committee. A fourth, the
// rude one, walks through every crack between the ages and is always there before you.
// All of them are one instanced mesh; legs and heads move on the graphics card.

const HENS = { list: [], storm: 0, hits: 0, fled: 0 };
const HEN_MAX = 34;

function henGeometry() {
  const parts = [], add = (g, color, limb = 0, low = 0.62) => {
    const n = g.index ? g.toNonIndexed() : g, k = n.attributes.position.count, col = new Float32Array(k * 3), lb = new Float32Array(k).fill(limb); n.deleteAttribute('uv');
    tmpColor.set(color); for (let i = 0; i < k; i++) { const s = low + (1 - low) * (0.5 + 0.5 * n.attributes.normal.getY(i)); col[i * 3] = tmpColor.r * s; col[i * 3 + 1] = tmpColor.g * s; col[i * 3 + 2] = tmpColor.b * s; }
    n.setAttribute('color', new THREE.BufferAttribute(col, 3)); n.setAttribute('limb', new THREE.BufferAttribute(lb, 1)); parts.push(n);
  };
  const ball = (x, y, z, a, b, c, rx = 0, ry = 0, rz = 0, d = 12) => placed(new THREE.SphereGeometry(1, Math.round(d * 1.7), Math.max(6, Math.round(d * 1.2))), x, y, z, rx, ry, rz, a, b, c), feather = (x, y, z, rx, ry, rz, l, w) => placed(new THREE.SphereGeometry(1, 9, 6), x, y, z, rx, ry, rz, w, 0.009, l);
  const slate = '#74839c', dark = '#4d5a72', pale = '#a9b6c8', white = '#f4f1ea', leg = '#e0913a';
  add(ball(0, 0.25, -0.01, 0.155, 0.15, 0.205, -0.12, 0, 0, 16), slate, 0, 0.5); add(ball(0, 0.215, 0.05, 0.125, 0.12, 0.13), pale, 0, 0.6);
  for (const s of [-1, 1]) { add(ball(s * 0.145, 0.265, -0.02, 0.035, 0.085, 0.145, -0.2, s * 0.12, 0), dark, 0, 0.6); for (let i = 0; i < 5; i++) add(feather(s * (0.158 + i * 0.002), 0.285 - i * 0.026, -0.05 - i * 0.022, -0.15 - i * 0.06, 0, s * 1.35, 0.1, 0.026), i % 2 ? slate : dark); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.35 + (i % 7) / 7 * 0.6, x = Math.cos(a) * r * 0.15, z = -0.01 + Math.sin(a) * r * 0.19; add(feather(x, 0.25 + 0.148 * Math.sqrt(Math.max(0.05, 1 - r * r)), z, 0.35 + r * 0.6 * -Math.sin(a), 0, -x * 5, 0.045, 0.026), i % 3 ? slate : pale); }
  for (let i = -3; i <= 3; i++) add(feather(i * 0.022, 0.40 - Math.abs(i) * 0.012, -0.235, 0.95 - Math.abs(i) * 0.06, i * 0.16, i * 0.28, 0.115, 0.032), i % 2 ? dark : slate);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 15; i++) { const a = (i + r * 0.5) / 15 * TAU, R0 = 0.062 + r * 0.019; add(placed(new THREE.SphereGeometry(1, 8, 6), Math.cos(a) * R0, 0.418 - r * 0.03, 0.115 + Math.sin(a) * R0, Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85, 0.024, 0.04, 0.024), white, 1, 0.7); } // the ruff
  add(ball(0, 0.44, 0.12, 0.05, 0.075, 0.052), slate, 1); add(ball(0, 0.505, 0.14, 0.056, 0.055, 0.06, 0, 0, 0, 12), pale, 1);
  add(placed(new THREE.ConeGeometry(0.022, 0.06, 6), 0, 0.497, 0.215, Math.PI / 2 + 0.2), leg, 1); for (let i = 0; i < 4; i++) add(ball(0, 0.562 + [0, 0.012, 0.008, -0.006][i], 0.175 - i * 0.028, 0.009, 0.02, 0.018, 0, 0, 0, 6), '#c8302c', 1); add(ball(0, 0.458, 0.198, 0.012, 0.024, 0.012, 0, 0, 0, 6), '#c8302c', 1);
  for (const s of [-1, 1]) { add(ball(s * 0.045, 0.515, 0.167, 0.014, 0.017, 0.014, 0, 0, 0, 8), '#fff6dc', 1, 0.9); add(ball(s * 0.052, 0.514, 0.174, 0.008, 0.011, 0.009, 0, 0, 0, 6), '#0c0c10', 1, 0.9); add(placed(new THREE.BoxGeometry(0.03, 0.007, 0.03), s * 0.047, 0.532, 0.168, 0.25, 0, -s * 0.35), slate, 1); // she always looks cross
    add(placed(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 5), s * 0.06, 0.075, 0), leg, s < 0 ? 2 : 3); for (const t of [-0.5, 0, 0.5]) add(placed(new THREE.CylinderGeometry(0.006, 0.004, 0.07, 4), s * 0.06 + Math.sin(t) * 0.03, 0.008, Math.cos(t) * 0.03, Math.PI / 2, 0, -t), leg, s < 0 ? 2 : 3); }
  return THREE.BufferGeometryUtils.mergeBufferGeometries(parts);
}
function henMesh() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const act = new THREE.InstancedBufferAttribute(new Float32Array(HEN_MAX * 2), 2); act.setUsage(THREE.DynamicDrawUsage);
  m.onBeforeCompile = s => {
    const bend = `vec3 henBend(vec3 p, bool n) { if (limb > 0.5 && limb < 1.5) { vec3 c = n ? vec3(0.0) : vec3(0.0, 0.33, 0.08); p -= c; float a = act.y * 1.55, q = cos(a), r = sin(a); p.yz = vec2(q * p.y - r * p.z, r * p.y + q * p.z); p += c; if (!n) p.z += sin(act.x * 2.0) * 0.022; }
      else if (limb > 1.5) { vec3 c = n ? vec3(0.0) : vec3(0.0, 0.19, 0.0); p -= c; float a = sin(act.x + (limb > 2.5 ? 3.1416 : 0.0)) * 0.6 * step(0.001, act.x), q = cos(a), r = sin(a); p.yz = vec2(q * p.y - r * p.z, r * p.y + q * p.z); p += c; } return p; }`;
    s.fragmentShader = 'varying vec3 vHen;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vec2(atan(vHen.x, vHen.y - 0.22) * 5.2, vHen.z * 26.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = vec2(fract(q.x) - 0.5, fract(q.y)); float e = length(vec2(f.x * 1.5, f.y - 0.1)); // rows of small feathers, darker at the edge
        diffuseColor.rgb *= mix(1.0, 0.80 + 0.30 * smoothstep(0.95, 0.35, e), smoothstep(0.36, 0.30, vHen.y) * smoothstep(0.10, 0.16, vHen.y)); }`);
    s.vertexShader = 'attribute float limb; attribute vec2 act; varying vec3 vHen;\n' + bend + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = henBend(normal, true);').replace('#include <begin_vertex>', 'vec3 transformed = henBend(position, false); vHen = position;');
  };
  m.customProgramCacheKey = () => 'hen';
  const g = geo('hen', henGeometry).clone(); g.setAttribute('act', act);
  const im = new THREE.InstancedMesh(g, m, HEN_MAX); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.count = 0; im.userData.act = act;
  return im;
}
// A hat for every age: she likes to fit in.
function henHat(id) {
  const g = new THREE.Group();
  if (id === 'glacius') { const w = mat('#c84a3a', { rough: 0.95 }); const t = mesh(geo('hen-scarf', () => new THREE.TorusGeometry(0.098, 0.036, 12, 28)), w, 0, -0.105, -0.02, g); t.rotation.x = Math.PI / 2; mesh(geo('hen-scarf-end', () => new THREE.BoxGeometry(0.05, 0.15, 0.018)), w, 0.09, -0.17, 0.085, g).rotation.set(-0.2, 0.5, 0.2); }
  if (id === 'verdant') { const l = mat('#5a9a3a', { rough: 0.8, side: THREE.DoubleSide }); for (const a of [-0.5, 0.1, 0.7]) { const q = mesh(geo('hen-leaf', () => { const s = new THREE.SphereGeometry(1, 8, 4); s.scale(0.03, 0.006, 0.11); return s; }), l, Math.sin(a) * 0.05, 0.07, -0.06, g); q.rotation.set(0.7, a, 0); } }
  if (id === 'kesh') { const c = mat('#f0e2c0', { rough: 0.95 }), t = mesh(geo('hen-wrap', () => lumpy(0.07, 0.12, 8, 2)), c, 0, 0.055, -0.01, g); t.scale.y = 0.75; mesh(sphere(0.016, 8, 6), mat('#c03a5a', { rough: 0.3 }), 0, 0.06, 0.058, g); }
  if (id === 'nocturne') { const c = mat('#17131f', { rough: 0.9 }); mesh(cyl(0.085, 0.085, 0.008, 18), c, 0, 0.05, -0.01, g); mesh(cyl(0.048, 0.055, 0.1, 16), c, 0, 0.1, -0.01, g); mesh(cyl(0.0555, 0.0555, 0.018, 16), mat('#8a2a3a', { rough: 0.7 }), 0, 0.062, -0.01, g); }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return packTown(g);
}

function cluck(k = 1, up = 1) {
  if (!AUDIO.ctx || !NATURE.out) return; const f = 430 * up * (0.94 + Math.random() * 0.12);
  voice('sawtooth', f * 1.1, f * 0.72, 0.09, 0.05 * k, 0, 0, 0.004); hiss(0.05, 0.05 * k, 'bandpass', 1500, 900, 0, 0, 2); voice('sawtooth', f * 1.2, f * 0.8, 0.07, 0.04 * k, 0.15, 0, 0.004); voice('sawtooth', f * 1.35, f * 2.1, 0.2, 0.06 * k, 0.29, 0, 0.02); hiss(0.18, 0.04 * k, 'bandpass', 1700, 2600, 0.29, 0, 1.5);
}
const roost = () => (G.planet.id === 'haven' ? { x: 23.6, z: 105.2 } : null);
const rudeHen = () => { const a = G.prog.anom; return a && a.date && G.planet.id !== 'haven' && G.planet.id !== 'pyra' && ((a.cracks[G.planet.id] || 0) > (G.planet.id === 'glacius' ? 0 : 1)); };

function setHens() {
  HENS.planet = G.planet.id; HENS.list = []; HENS.storm = 0; HENS.hits = 0; HENS.rude = !!rudeHen();
  if (HENS.mesh) HENS.mesh.removeFromParent(); if (HENS.hat) HENS.hat.removeFromParent(); HENS.hat = null;
  const n = roost(), hen = (x, z, o) => HENS.list.push(Object.assign({ x, z, y: 0, a: Math.random() * TAU, ph: 0, peck: 0, t: Math.random() * 3, tx: x, tz: z, s: 0.95 + Math.random() * 0.12, home: [x, z], mood: 'peck' }, o));
  if (n) for (let i = 0; i < 3; i++) hen(n.x + Math.cos(i * 2.1) * 1.3, n.z + Math.sin(i * 2.1) * 1.3, { committee: true });
  if (HENS.rude) { const c = crackSpot(); G.planet.id === 'glacius' ? hen(...HALL.grooves.hen.pts[0], { rude: true, round: 1, s: 1.1 }) : hen(c.x + 0.9, c.z + 0.7, { rude: true, s: 1.1 }); HENS.hat = henHat(G.planet.id); R.world.add(HENS.hat); }
  HENS.mesh = HENS.mesh || henMesh(); R.world.add(HENS.mesh);
}
function updateHens(dt) {
  if (HENS.planet !== G.planet.id || !HENS.mesh || HENS.mesh.parent !== R.world || HENS.rude !== !!rudeHen()) setHens();
  const im = HENS.mesh, p = G.player, px = p.x / PX, pz = p.y / PX, L = HENS.list;
  if (!L.length || !L.some(h => Math.hypot(h.x - px, h.z - pz) < 55)) { im.visible = false; if (HENS.hat) HENS.hat.visible = false; return; }
  im.visible = true; const t = G.time;
  // Your swing. She does not forget.
  if (p.atkT >= 0 && !HENS.swing) { HENS.swing = true; const w = WEAPONS[G.prog.equipped]; if (!isRanged(w)) for (const h of L) { const dx = h.x - px, dz = h.z - pz; if (!h.vote && Math.hypot(dx, dz) < Math.min(2.6, w.reach / PX + 0.5) && angleDiff(p.angle, Math.atan2(dz, dx)) < 0.9) { smackHen(h, dx, dz); break; } } } else if (p.atkT < 0) HENS.swing = false;
  if (HENS.storm > 0 && (HENS.storm -= dt) <= 0) { for (const h of L) if (h.vote) h.mood = 'leave'; }
  for (let i = L.length - 1; i >= 0; i--) {
    const h = L[i]; let sp = 0; h.t -= dt; const dx = px - h.x, dz = pz - h.z, d = Math.hypot(dx, dz);
    if (h.vy !== undefined) { h.y += h.vy * dt; h.vy -= 9 * dt; h.x += h.kx * dt; h.z += h.kz * dt; h.ph += dt * 30; if (h.y <= 0) { h.y = 0; delete h.vy; } }
    else if (h.mood === 'vote') { // thirty of them, all at your boots
      const a = h.ring + t * 0.25, gx = px + Math.cos(a) * h.r, gz = pz + Math.sin(a) * h.r, ex = gx - h.x, ez = gz - h.z, e = Math.hypot(ex, ez); sp = e > 0.35 ? Math.min(6.2, 2 + e * 1.6) : 0;
      if (sp) { h.a = lerpAngle(h.a, Math.atan2(ex, ez), Math.min(1, dt * 9)); h.x += ex / e * sp * dt; h.z += ez / e * sp * dt; h.peck += -h.peck * Math.min(1, dt * 8); } else { h.a = lerpAngle(h.a, Math.atan2(dx, dz), Math.min(1, dt * 9)); h.peck = Math.max(0, Math.sin(t * 13 + i * 1.7)); if (h.peck > 0.98 && Math.random() < 0.05) cluck(0.5, 1.2); }
    } else if (h.mood === 'leave') { sp = 5; h.x += Math.cos(h.ring) * sp * dt; h.z += Math.sin(h.ring) * sp * dt; h.a = Math.atan2(Math.cos(h.ring), Math.sin(h.ring)); h.peck = 0; if (d > 15) { L.splice(i, 1); continue; } }
    else if (h.round) { // Glacius: once round the hall, always the same way (HALL.grooves.hen); she stops where she likes
      const L2 = HALL.grooves.hen.pts, q = L2[h.round % L2.length], ex = q[0] - h.x, ez = q[1] - h.z, e = Math.hypot(ex, ez); if (h.t <= 0) { h.walk = h.walk ? 0 : 1; h.t = h.walk ? 5 + Math.random() * 7 : 1.4 + Math.random() * 2.6; if (d < 9 && Math.random() < 0.3) cluck(0.6); }
      if (e < 0.4) h.round++; if (h.walk && !(d < 1.2)) { sp = 0.8; h.x += ex / (e || 1) * sp * dt; h.z += ez / (e || 1) * sp * dt; h.a = lerpAngle(h.a, Math.atan2(ex, ez), Math.min(1, dt * 4)); h.peck += -h.peck * Math.min(1, dt * 8); } else { h.peck = d < 3.2 ? 0 : Math.max(0, Math.sin(t * 5)); if (d < 3.2) h.a = lerpAngle(h.a, Math.atan2(dx, dz), Math.min(1, dt * 3)); }
    } else if (!h.still) {
      if (d < 1.1 && p.atkT < 0 && !h.walk) { h.walk = 1; h.tx = h.x - dx / (d || 1) * 1.4; h.tz = h.z - dz / (d || 1) * 1.4; h.t = 1.2; }
      if (h.t <= 0) { h.walk = h.walk ? 0 : 1; h.t = h.walk ? 1.6 : 1.5 + Math.random() * 3; const a = Math.random() * TAU; h.tx = h.home[0] + Math.cos(a) * 1.9; h.tz = h.home[1] + Math.sin(a) * 1.9; if (d < 9 && Math.random() < 0.3) cluck(0.45); }
      if (h.walk) { const ex = h.tx - h.x, ez = h.tz - h.z, e = Math.hypot(ex, ez); if (e < 0.12 || blockedAt((h.x + ex / e * 0.25) * PX, (h.z + ez / e * 0.25) * PX, 6)) { h.walk = 0; h.t = 1.5; } else { sp = 0.75; h.x += ex / e * sp * dt; h.z += ez / e * sp * dt; h.a = lerpAngle(h.a, Math.atan2(ex, ez), Math.min(1, dt * 6)); } h.peck += -h.peck * Math.min(1, dt * 8); }
      else h.peck = d < 3.2 && h.rude ? 0 : Math.max(0, Math.sin(t * 5 + i * 2)) * (Math.sin(t * 0.9 + i) > -0.2 ? 1 : 0);
      if (!h.walk && d < 3.2) h.a = lerpAngle(h.a, Math.atan2(dx, dz), Math.min(1, dt * 3));
    }
    h.ph = sp ? h.ph + dt * (5 + sp * 4.2) : h.vy === undefined ? 0 : h.ph; if (onRoad() && !convoyStands()) { h.x = clamp(h.x, CV.x0 + 0.5, CV.x1 - 1); h.z = clamp(h.z, CV.mid - deckHalf(h.x) + 0.35, CV.mid + deckHalf(h.x) - 0.35); } // a hen does not walk off a moving wagon
  }
  drawHens();
}
function drawHens() {
  const im = HENS.mesh, act = im.userData.act, L = HENS.list; im.count = Math.min(HEN_MAX, L.length);
  for (let i = 0; i < im.count; i++) {
    const h = L[i]; dummy.position.set(h.x, h.y + Math.abs(Math.sin(h.ph)) * 0.014, h.z); dummy.rotation.set(0, h.a, Math.sin(h.ph) * 0.09 + (h.y > 0.2 ? Math.sin(h.ph * 0.6) * 0.5 : 0)); dummy.scale.setScalar(h.s * (h.grow ?? 1)); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    act.array[i * 2] = h.ph; act.array[i * 2 + 1] = h.peck;
    if (h.rude && HENS.hat) { const a = h.peck * 1.55; HENS.hat.visible = true; HENS.hat.position.set(0, 0.33 + Math.cos(a) * 0.18 - Math.sin(a) * 0.055, 0.08 + Math.sin(a) * 0.18 + Math.cos(a) * 0.055 + Math.sin(h.ph * 2) * 0.022).applyMatrix4(dummy.matrix); HENS.hat.rotation.copy(dummy.rotation); HENS.hat.rotateX(a); HENS.hat.scale.copy(dummy.scale); }
  }
  dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); im.instanceMatrix.needsUpdate = true; act.needsUpdate = true;
}
function smackHen(h, dx, dz) {
  const d = Math.hypot(dx, dz) || 1; h.vy = 3; h.kx = dx / d * 2.2; h.kz = dz / d * 2.2; cluck(1.6, 1.5); sfx('hit', 0.4); burst(h.x * PX, h.z * PX, '#f4f1ea', 14, 0.5);
  if (!h.committee) { if (!G.prog.anom.said.hen) { G.prog.anom.said.hen = 1; toast('She looks at you until you feel bad.', '#e8e0d0'); } return; }
  if (G.prologue) return; // no votes during the raid
  if (++HENS.hits < 3 || HENS.storm > 0) { if (HENS.hits === 2) toast('The hens are looking at each other.', '#ffd98a'); return; }
  HENS.hits = 0; HENS.storm = 10; toast('The Committee has voted.', '#ffd98a'); shakeCamera(5); sfx('tell', 0.8); G.prog.anom.said.committee = 1;
  const px = G.player.x / PX, pz = G.player.y / PX; for (const q of HENS.list) if (q.committee) q.home = q.home;
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + Math.random() * 0.2, r = 13 + Math.random() * 4; HENS.list.push({ x: px + Math.cos(a) * r, z: pz + Math.sin(a) * r, y: 0, a: 0, ph: Math.random() * 6, peck: 0, t: 0, s: 0.88 + Math.random() * 0.25, home: [px, pz], mood: 'vote', vote: true, ring: a, r: 0.55 + (i % 3) * 0.42 }); }
  for (let i = 0; i < 9; i++) setTimeout(() => cluck(1, 0.9 + Math.random() * 0.5), i * 130);
}
