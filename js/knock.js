// EARTH, what stands loose in the streets and goes over when somebody drives into it: bins, chairs, café tables, crates, piles of plates, bicycles (the list of js/earththings.js).
// It flies as heavy as it is, lies where it falls, and stands at its place again once you are away: somebody has put it back, grumbling. Each time the town minds a little: tut(1, 'things').

const KNOCK = { body: [], near: [], nearT: 0, tutT: 0, mesh: null, world: null, dirty: false, n: 0 };
const KNOCK_LOOSE = { bin: [0.32, 0.3, 'tin'], cafe_chair: [0.3, 0.1, 'tin'], chairs_stacked: [0.36, 0.3, 'tin'], cafe_table: [0.38, 0.3, 'tin'], crate: [0.42, 0.35, 'wood'], plates: [0.36, 0.2, 'china'], bicycle: [0.4, 0.3, 'tin'] }; // radius, weight against a car, sound
const KNOCK_CAP = { v: 14000, i: 60000, bodies: 12 };
const knQ = new THREE.Quaternion(), knA = new THREE.Vector3(), knP = new THREE.Vector3();

function knockSound(what, k) {
  if (!canPlay()) return; if (what === 'china') { for (let i = 0; i < 7; i++) voice('sine', 1500 + Math.random() * 1700, 1200, 0.07, 0.06 * k, i * 0.035 + Math.random() * 0.03, 0, 0.001); hiss(0.25, 0.3 * k, 'highpass', 3000, 5200, 0.01, 0, 1); return; }
  if (what === 'wood') { hiss(0.07, 0.4 * k, 'lowpass', 900, 260, 0, 0, 0.8); voice('triangle', 190, 90, 0.1, 0.25 * k, 0, 0, 0.002); hiss(0.05, 0.2 * k, 'bandpass', 1500, 900, 0.09, 0, 1.2); return; }
  voice('triangle', 420 + Math.random() * 160, 260, 0.16, 0.16 * k, 0, 0, 0.001); voice('square', 1130 + Math.random() * 300, 900, 0.05, 0.05 * k, 0, 0, 0.001); hiss(0.09, 0.3 * k, 'bandpass', 2200, 1100, 0, 0, 1.4); hiss(0.05, 0.14 * k, 'bandpass', 2600, 1700, 0.13, 0, 2);
}
const knockForm = name => ETG.T[EARTH_SMALL.indexOf(name)] || null; // its corners; known as soon as it has been drawn once
function knockOver(q, k) {
  const L = ETG.list, i = L.indexOf(q), W = VEHICLES[k.kind].road, v = k.speed / PX, x = G.player.x / PX, z = G.player.y / PX, c = Math.cos(k.course), s = Math.sin(k.course), side = Math.sign(-(q.x - x) * Math.sin(k.heading) + (q.z - z) * Math.cos(k.heading)) || 1, av = Math.abs(v), [r, m, snd] = KNOCK_LOOSE[q.name]; if (i < 0) return; void W;
  L.splice(i, 1); ETG.at = [-999, -999]; while (KNOCK.body.length >= KNOCK_CAP.bodies) knockBack(KNOCK.body[0]);
  const u = v * (0.75 + 0.35 * Math.random()), o = side * (0.6 + 0.12 * av); KNOCK.body.push({ q, t: G.time, x: q.x, y: q.y, z: q.z, vx: c * u - s * o, vy: 0.9 + 0.2 * av * (1 - m), vz: s * u + c * o, rot: new THREE.Quaternion().setFromAxisAngle(knA.set(0, 1, 0), q.a), ax: new THREE.Vector3(s * Math.sign(v || 1) + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.8, -c * Math.sign(v || 1) + (Math.random() - 0.5) * 0.7).normalize(), w: 1.5 + av * 0.55, still: 0, hits: 0, snd }); KNOCK.dirty = true; KNOCK.n++;
  k.speed *= 1 - 0.16 * m; k.pitchV -= Math.sign(v) * av * m * 0.012; shakeCamera(Math.min(5, 1 + av * m)); knockSound(snd, clamp(av / 8, 0.25, 1)); if (snd !== 'china') puff(q.x * PX, q.z * PX, '#8c8a84', 0.4); void r;
  if (!WHEELS.jobDrive && G.time > KNOCK.tutT) { KNOCK.tutT = G.time + 6; tut(1, 'things'); }
}
function knockBack(b) { const i = KNOCK.body.indexOf(b); if (i >= 0) KNOCK.body.splice(i, 1); if (!ETG.list.includes(b.q)) ETG.list.push(b.q); ETG.at = [-999, -999]; KNOCK.dirty = true; }
function stepKnock(dt) {
  if (typeof ETG === 'undefined' || !ETG.list) return; if (KNOCK.world !== R.world) { while (KNOCK.body.length) knockBack(KNOCK.body[0]); KNOCK.world = R.world; KNOCK.mesh = null; KNOCK.near.length = 0; KNOCK.nearT = 0; }
  const k = roadRide(), x = G.player.x / PX, z = G.player.y / PX; if (k && !k.hall && k.kind !== 'boat' && !(k.air > 0.6)) {
    if ((KNOCK.nearT -= dt) <= 0) { KNOCK.nearT = 0.4; KNOCK.near = ETG.list.filter(q => KNOCK_LOOSE[q.name] && Math.abs(q.x - x) < 18 && Math.abs(q.z - z) < 18); }
    if (Math.abs(k.speed) > 0.7 * PX && KNOCK.near.length) { const W = VEHICLES[k.kind].road, c = Math.cos(k.heading), s = Math.sin(k.heading); for (const q of KNOCK.near.slice()) { const r = KNOCK_LOOSE[q.name][0] * 0.8, X = q.x - x, Z = q.z - z; if (Math.abs(X * c + Z * s) < W.len / 2 + r && Math.abs(-X * s + Z * c) < W.wid / 2 + r) { KNOCK.near.splice(KNOCK.near.indexOf(q), 1); knockOver(q, k); } } }
  }
  for (const b of KNOCK.body) {
    if (b.still > 0.5) continue; const T = knockForm(b.q.name), v = Math.hypot(b.vx, b.vz); b.vy -= 9.81 * dt; const X = b.x + b.vx * dt, Z = b.z + b.vz * dt; if (landD(X, Z) > -0.15 && landD(X, Z) > landD(b.x, b.z)) { b.vx *= -0.3; b.vz *= -0.3; b.w *= 0.6; } else { b.x = X; b.z = Z; } b.y += b.vy * dt; if (b.w > 0.02) b.rot.premultiply(knQ.setFromAxisAngle(b.ax, b.w * dt));
    let low = 0, ox = 0, oz = 0; if (T) { const st = T.v > 300 ? 3 : 1; low = 9; if (!T.mid) { T.mid = [0, 0, 0]; for (let i = 0; i < T.v * 3; i++) T.mid[i % 3] += T.p[i] / T.v; } if (!KNOCK.pts || KNOCK.pts.length < T.v * 3) KNOCK.pts = new Float32Array(T.v * 3); const Q = KNOCK.pts; for (let i = 0; i < T.v; i += st) { knP.set(T.p[i * 3], T.p[i * 3 + 1], T.p[i * 3 + 2]).applyQuaternion(b.rot); Q[i * 3] = knP.x; Q[i * 3 + 1] = knP.y; Q[i * 3 + 2] = knP.z; if (knP.y < low) low = knP.y; } let n = 0; for (let i = 0; i < T.v; i += st) if (Q[i * 3 + 1] < low + 0.03) { ox += Q[i * 3]; oz += Q[i * 3 + 2]; n++; } knP.set(...T.mid).applyQuaternion(b.rot); ox = knP.x - ox / n; oz = knP.z - oz / n; } const tip = Math.hypot(ox, oz); const g = hillAt(b.x, b.z) - low; b.low = low;
    if (b.y <= g) { b.y = g; if (b.vy < -1.2 && b.hits < 3) { b.hits++; knockSound(b.snd === 'china' ? 'wood' : b.snd, clamp(-b.vy / 9, 0.05, 0.45)); } b.vy = b.vy < -0.8 ? -b.vy * 0.28 : 0; const f = Math.exp(-dt * 3.4); b.vx *= f; b.vz *= f; b.w = Math.min(b.w, 0.3 + v * 2.2 + tip * 9) * Math.exp(-dt * 2.2); if (tip > 0.05 && b.t > G.time - 8) { knP.set(oz / tip, 0, -ox / tip); b.ax.lerp(knP, Math.min(1, dt * 9)).normalize(); b.w += 14 * tip * dt; } /* it stands on an edge: it falls the way it leans */ if (Math.hypot(b.vx, b.vz) < 0.18 && b.w < 0.45 && (tip < 0.09 || b.t < G.time - 8)) { b.still += dt; b.w *= Math.exp(-dt * 6); } }
    KNOCK.dirty = true;
  }
  if ((KNOCK.backT = (KNOCK.backT || 0) - dt) <= 0) { KNOCK.backT = 2.5; for (const b of KNOCK.body.slice()) if (G.time - b.t > 40 && Math.hypot(b.q.x - x, b.q.z - z) > 45 && !inSight(b.q.x, b.q.z) && !inSight(b.x, b.z)) knockBack(b); }
}
// All that lies about is one mesh in the town's own material. That material takes the stored place of a corner for its place in the world, so the corners are moved here and not by a matrix.
function viewKnock() {
  if (!KNOCK.dirty || typeof earthWallMat !== 'function' || KNOCK.world !== R.world) return; KNOCK.dirty = false; if (!KNOCK.mesh) { if (!KNOCK.body.length) return; const g = track(new THREE.BufferGeometry()), at = (n, A, d, norm) => { const a = new THREE.BufferAttribute(new A(KNOCK_CAP.v * d), d, norm); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }; at('position', Float32Array, 3); at('normal', Int8Array, 3, true); at('uv', Float32Array, 2); at('color', Uint8Array, 4, true); at('aK', Uint8Array, 4); g.setIndex(new THREE.BufferAttribute(new Uint16Array(KNOCK_CAP.i), 1)); KNOCK.mesh = new THREE.Mesh(g, earthWallMat()); KNOCK.mesh.frustumCulled = false; R.world.add(KNOCK.mesh); }
  const g = KNOCK.mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, K = g.attributes.aK.array, I = g.index.array; let v = 0, n = 0; for (const b of KNOCK.body) { const T = knockForm(b.q.name); if (!T || v + T.v > KNOCK_CAP.v || n + T.i.length > KNOCK_CAP.i) continue;
    for (let i = 0; i < T.v; i++) { const j = (v + i) * 3; knP.set(T.p[i * 3], T.p[i * 3 + 1], T.p[i * 3 + 2]).applyQuaternion(b.rot); P[j] = knP.x + b.x; P[j + 1] = knP.y + b.y; P[j + 2] = knP.z + b.z; knP.set(T.n[i * 3], T.n[i * 3 + 1], T.n[i * 3 + 2]).applyQuaternion(b.rot); N[j] = clamp(knP.x, -127, 127); N[j + 1] = clamp(knP.y, -127, 127); N[j + 2] = clamp(knP.z, -127, 127); } C.set(T.c, v * 4); K.set(T.k, v * 4); for (let i = 0; i < T.i.length; i++) I[n + i] = T.i[i] + v; v += T.v; n += T.i.length; }
  for (const a of ['position', 'normal', 'color', 'aK']) g.attributes[a].needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, n); KNOCK.mesh.visible = n > 0;
}
