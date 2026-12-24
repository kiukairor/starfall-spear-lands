// What stands at the places where the wrong tool is the right one (js/anomaly.js): a tree full of fireflies, nine dead lanterns,
// a dry fountain, and somebody under the ice. Each has a before and an after, and the after stays.

const RELIC = { of: null, t: 0, build: null };
const ROW = [[80.6, 14.7], [83.2, 19.0], [85.8, 16.9], [88.2, 20.5], [90.8, 18.0], [78.6, 19.7], [75.2, 20.2], [75.6, 24.6], [71.8, 25.9]]; // the first one, then down the road both ways

// A halo that is dimmed on its own (js/models.js shares the material of equal halos).
const ownGlow = (...a) => { const s = glow(...a); s.material = s.material.clone(); return s; };

const RELICS = {
  verdant(g) {
    const x = 90.4, z = 20.8, y = terrainY(x, z) - hillAt(x, z) - 0.15, tree = new THREE.Group();
    for (const part of DECOR_DEFS.tree.parts) { const m = new THREE.Mesh(part.geometry, part.material); m.castShadow = true; m.receiveShadow = true; tree.add(m); }
    tree.position.set(x, y, z); tree.scale.set(1.5, 1.7, 1.5); g.add(tree); addCollider({ x: x * PX, y: z * PX, r: 0.6 * PX });
    const n = 54, P = new Float32Array(n * 3), S = new Float32Array(n), r = seededRandom(5); for (let i = 0; i < n; i++) { P[i * 3] = r() * TAU; P[i * 3 + 1] = 0.7 + r() * 3.9; P[i * 3 + 2] = 1.1 + r() * 2.2; S[i] = r(); }
    const ge = track(new THREE.BufferGeometry()); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('seed', new THREE.BufferAttribute(S, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME, K: { value: 0 }, A: { value: 0 }, tone: { value: new THREE.Color('#d8ff7a') }, C: { value: new THREE.Vector3(x, terrainY(x, z - 0.2), z + 1.2) }, px: { value: 1 } },
      vertexShader: `attribute float seed; uniform float T, K, A, px; uniform vec3 C; varying float vL;
void main() { // each on its own small round; when they dance, all on one large ring that climbs the tree
  float t = T * (0.25 + seed * 0.3), a = position.x + t * (seed > 0.5 ? 1.0 : -1.0) * 0.6; vec3 p = vec3(cos(a) * position.z, position.y + sin(T * (0.6 + seed) + seed * 40.0) * 0.35, sin(a * 1.2) * position.z * 0.8);
  float d = A * 1.7 - seed * 15.7, up = seed * 3.7 + 0.35; vec3 q = vec3(cos(d) * (2.3 - seed * 0.7), up + sin(A * 3.0 + seed * 9.0) * 0.07, sin(d) * (2.3 - seed * 0.7) - 1.2);
  vec4 mv = viewMatrix * vec4(C + mix(p, q, K), 1.0); gl_Position = projectionMatrix * mv; vL = mix(smoothstep(-0.2, 0.7, sin(T * (1.1 + seed * 1.3) + seed * 60.0)), 1.0, K); gl_PointSize = px * (0.13 + 0.07 * K) / -mv.z;
}`, fragmentShader: 'uniform vec3 tone; varying float vL; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4((tone * exp(-r * 4.5) * 1.5 + vec3(1.0) * exp(-r * 13.0)) * vL * smoothstep(1.0, 0.6, r), 1.0); }' });
    const pts = new THREE.Points(ge, m); pts.frustumCulled = false; g.add(pts);
    return { set(on, first) { this.on = on; if (on) { m.uniforms.tone.value.set(first && ((WEAPONS[G.prog.equipped] || {}).glow || '#7fdcff')).lerp(new THREE.Color('#ffffff'), 0.15); this.t = first ? 0 : 99; } },
      tick(dt) { m.uniforms.px.value = R.renderer.domElement.height / (2 * Math.tan(R.camera.fov * Math.PI / 360)); if (this.on) { this.t += dt; m.uniforms.A.value += dt * 1.6; } m.uniforms.K.value += ((this.on && this.t < 9 ? 1 : 0) - m.uniforms.K.value) * Math.min(1, dt * 1.4); } };
  },
  nocturne(g) {
    const iron = mat('#2c2a34', { rough: 0.55 }), posts = [], glass = [], r = seededRandom(8);
    ROW.forEach(([x, z], i) => { const lean = (r() - 0.5) * 0.12, y = terrainY(x, z) - hillAt(x, z) - 0.05, turn = r() * TAU; const put = (ge, X, Y, Z, rz = 0) => { ge.rotateZ(rz); ge.translate(X, Y, Z); ge.rotateY(turn); ge.rotateZ(lean); ge.translate(x, y, z); posts.push(ge.index ? ge.toNonIndexed() : ge); };
      put(new THREE.CylinderGeometry(0.035, 0.05, 2.1, 7), 0, 1.05, 0); put(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 8), 0, 0.05, 0); put(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 6), 0.22, 2.05, 0, Math.PI / 2); put(new THREE.TorusGeometry(0.14, 0.018, 5, 10, Math.PI / 2), 0.12, 1.94, 0, Math.PI / 2);
      put(new THREE.ConeGeometry(0.17, 0.13, 6), 0.44, 1.94, 0); put(new THREE.CylinderGeometry(0.11, 0.09, 0.03, 6), 0.44, 1.56, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; put(new THREE.CylinderGeometry(0.009, 0.009, 0.32, 4), 0.44 + Math.cos(a) * 0.115, 1.72, Math.sin(a) * 0.115); }
      const at = new THREE.Vector3(0.44, 1.72, 0).applyAxisAngle(AXIS_Y, turn).applyAxisAngle(AXIS_Z, lean).add(new THREE.Vector3(x, y, z)); glass.push(at); });
    const m = new THREE.Mesh(track(mergeAll(posts)), iron); m.castShadow = m.receiveShadow = true; g.add(m);
    const pane = new THREE.InstancedMesh(geo('row-pane', () => new THREE.CylinderGeometry(0.1, 0.085, 0.28, 6)), track(new THREE.MeshBasicMaterial()), ROW.length), glows = []; pane.frustumCulled = false; g.add(pane);
    glass.forEach((p, i) => { pane.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); pane.setColorAt(i, new THREE.Color('#1a1820')); const h = ownGlow('#ffb45e', 2.6, p.x, p.y, p.z, g, 0); const f = ownGlow('#ff9a4a', 4.4, p.x, 0.12, p.z, g, 0); glows.push([h, f]); });
    const c = new THREE.Color(), dead = new THREE.Color('#1a1820'), lit = new THREE.Color('#ffcf8a');
    return { t: 0, set(on, first) { this.on = on; this.t = first ? 0 : 99; this.n = first ? 0 : 9; this.last = -1; },
      tick(dt) { if (!this.on && this.last === 0) return; if (this.on) this.t += dt; let all = 1; const flick = Math.floor(SC_TIME.value * 9); if (this.on && this.t > 9 && flick === this.flick) return; this.flick = flick;
        ROW.forEach((_, i) => { const k = this.on ? clamp((this.t - 0.5 - i * 0.55) / 0.5, 0, 1) : 0, f = k * (0.88 + 0.12 * Math.sin(SC_TIME.value * 7 + i * 2.3)); if (k > 0 && this.n <= i) { this.n = i + 1; if (AUDIO.ctx && NATURE.out) { const s = [262, 294, 330, 392, 440, 523, 587, 659, 784][i]; voice('sine', s, s, 1.6, 0.09, 0, 0, 0.01); voice('triangle', s * 2, s * 2, 0.7, 0.02, 0, 0, 0.01); } }
          pane.setColorAt(i, c.copy(dead).lerp(lit, f)); for (const [q, o] of [[glows[i][0], 0.42], [glows[i][1], 0.2]]) { q.material.opacity = o * f; q.visible = f > 0.01; } });
        pane.instanceColor.needsUpdate = true; this.last = this.on ? 1 : 0; } };
  },
  kesh(g) {
    const x = 65.6, z = 105, stone = scanMaterial('#d8b483', 'stone', 1.6, { roughness: 0.9 }), T = (pts, s = 28) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s), f = new THREE.Group(); f.position.set(x, 0, z);
    mesh(T([[0, 0], [1.75, 0], [1.75, 0.16], [1.5, 0.18], [1.5, 0.62], [1.62, 0.68], [1.62, 0.78], [1.34, 0.78], [1.3, 0.3], [0.3, 0.26], [0, 0.26]], 8), stone, 0, 0, 0, f); mesh(T([[0.3, 0.2], [0.2, 0.4], [0.16, 1.2], [0.26, 1.32], [0.78, 1.56], [0.84, 1.62], [0.72, 1.62], [0.2, 1.42], [0.12, 1.9], [0.2, 2.0], [0.42, 2.16], [0.36, 2.18], [0, 2.08]]), stone, 0, 0, 0, f);
    packTown(f); g.add(f); addCollider({ x: x * PX, y: z * PX, get r() { return CV.still ? 1.72 * PX : -9999; } }); // it stands by the well, and is only there when the convoy stands
    const ice = new THREE.Group(), clear = new THREE.MeshStandardMaterial({ color: '#cdeefa', roughness: 0.08, metalness: 0, emissive: '#2c6f94', emissiveIntensity: 0.25, transparent: true, opacity: 0.9, flatShading: true, envMapIntensity: 1.6 }), list = [], r = seededRandom(3); ice.position.set(x, 0, z);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, l = 0.25 + r() * 0.5; list.push(placed(new THREE.ConeGeometry(0.05, l, 5), Math.cos(a) * 0.8, 1.58 - l / 2, Math.sin(a) * 0.8, Math.PI)); if (i % 2) { const q = 0.14 + r() * 0.2; list.push(placed(new THREE.ConeGeometry(0.035, q, 5), Math.cos(a) * 0.4, 2.16 - q / 2, Math.sin(a) * 0.4, Math.PI)); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; for (let k = 0; k < 7; k++) { const t = k / 6, R0 = 0.42 + t * 0.55; list.push(placed(new THREE.IcosahedronGeometry(0.055 + t * 0.03, 0), Math.cos(a) * R0, 2.16 + 0.35 * Math.sin(t * 2.2) - t * 0.9, Math.sin(a) * R0)); } } // the water stopped in the air
    list.push(placed(new THREE.ConeGeometry(0.16, 0.7, 6), 0, 2.45, 0)); ice.add(new THREE.Mesh(track(mergeAll(list.map(q => q.index ? q.toNonIndexed() : q))), clear));
    const top = new THREE.Mesh(geo('fount-ice', () => new THREE.CircleGeometry(1.33, 32)), new THREE.MeshStandardMaterial({ map: frostPicture(), roughness: 0.15, metalness: 0, envMapIntensity: 1.4 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.66; ice.add(top); const mist = ownGlow('#dff4ff', 3.2, 0, 0.9, 0, ice, 0.18); ice.visible = false; g.add(ice);
    return { set(on, first) { this.on = on; this.t = first ? 0 : 9; ice.visible = on; }, tick(dt) { g.visible = CV.still; if (!this.on || this.t > 3) return; this.t += dt; const k = easeIO(clamp(this.t / 1.2, 0.01, 1)); ice.scale.set(k, 0.3 + 0.7 * k, k); mist.material.opacity = 0.5 - 0.32 * clamp(this.t / 3, 0, 1); } };
  },
  glacius(g) { // the window: a hole of clear, dark water with somebody in it, seen from above and behind
    const pic = cityTexture('under', 512, 512, (c, w) => {
      const b = c.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2); for (const [k, q] of [[0, '#1f6d8c'], [0.5, '#0f4868'], [0.84, '#0a2c48'], [0.93, '#bfe6f4'], [1, '#ffffff']]) b.addColorStop(k, q); c.fillStyle = b; c.fillRect(0, 0, w, w);
      c.save(); c.translate(w / 2, w / 2 + 6); c.rotate(0.12); c.filter = 'blur(3px)'; const ink = (f, q) => { c.fillStyle = q; c.beginPath(); f(); c.fill(); };
      ink(() => c.ellipse(0, -112, 24, 28, 0, 0, TAU), '#0a1622'); ink(() => { c.moveTo(-20, -86); c.quadraticCurveTo(-62, -70, -74, 40); c.quadraticCurveTo(-60, 78, -30, 92); c.quadraticCurveTo(6, 74, 44, 98); c.quadraticCurveTo(76, 60, 58, -10); c.quadraticCurveTo(48, -78, 20, -86); }, '#3a1420');
      ink(() => { c.moveTo(-26, 86); c.lineTo(-44, 166); c.lineTo(-22, 170); c.lineTo(0, 90); c.lineTo(24, 140); c.lineTo(20, 176); c.lineTo(42, 176); c.lineTo(46, 128); c.lineTo(28, 80); }, '#0a1622'); ink(() => { c.moveTo(48, -56); c.lineTo(92, 4); c.lineTo(82, 16); c.lineTo(38, -30); }, '#0c1a28');
      c.strokeStyle = '#1a1512'; c.lineWidth = 8; c.beginPath(); c.moveTo(104, 170); c.lineTo(74, -160); c.stroke(); ink(() => { c.moveTo(62, -156); c.lineTo(72, -206); c.lineTo(86, -158); }, '#7f98a6'); c.restore(); c.filter = 'none';
      const r = seededRandom(12); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(225,246,255,${0.15 + r() * 0.5})`; c.beginPath(); c.arc(w * (0.1 + r() * 0.8), w * (0.1 + r() * 0.8), 1 + r() * 5, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(235,250,255,.5)'; c.lineWidth = 1.6; for (let i = 0; i < 9; i++) { let a = r() * TAU, x = w / 2 + Math.cos(a) * 250, y = w / 2 + Math.sin(a) * 250; a += Math.PI + (r() - 0.5); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 22; y += Math.sin(a) * 22; c.lineTo(x, y); } c.stroke(); }
    });
    const q = RIFTS.glacius[0], m = new THREE.Mesh(geo('window', () => new THREE.CircleGeometry(1.75, 40)), new THREE.MeshStandardMaterial({ map: pic, roughness: 0.05, metalness: 0, envMapIntensity: 1.1, emissive: '#ffffff', emissiveMap: pic, emissiveIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.rotation.set(-Math.PI / 2, 0, 0.5); m.position.set(q.x, 0.09, q.z); m.receiveShadow = true; m.visible = false; g.add(m); const warm = ownGlow('#ffb060', 3.4, q.x, 0.5, q.z, g, 0);
    return { set(on, first) { this.on = on; this.t = first ? 0 : 9; m.visible = on; }, tick(dt) { if (!this.on || this.t > 4) { warm.visible = false; return; } this.t += dt; m.scale.setScalar(Math.max(0.01, easeIO(clamp(this.t / 1.6, 0, 1)))); warm.visible = true; warm.material.opacity = 0.7 * clamp(1 - this.t / 3, 0, 1); } };
  },
};
const RELIC_USE = { verdant: 'v_fire', nocturne: 'n_row', kesh: 'k_fount', glacius: 'g_stop' };
function setRelics() {
  const id = G.planet.id; RELIC.of = R.world; RELIC.it = null; if (!RELICS[id]) return;
  const g = new THREE.Group(); R.world.add(g); RELIC.it = RELICS[id](g); const on = !!anomState(G.prog).uses[RELIC_USE[id]]; RELIC.was = on; RELIC.it.set(on, false); RELIC.it.tick(0.001);
}
function viewRelics(dt) {
  if (RELIC.of !== R.world || RELIC.planet !== G.planet.id) { RELIC.planet = G.planet.id; setRelics(); } if (!RELIC.it) return;
  const on = !!anomState(G.prog).uses[RELIC_USE[RELIC.planet]]; if (on !== RELIC.was) { RELIC.was = on; RELIC.it.set(on, true); } RELIC.it.tick(dt);
}
