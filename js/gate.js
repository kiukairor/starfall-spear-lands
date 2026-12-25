// The Void Gate on Pyra: a ring of the Ancients as wide as a valley, standing beyond the edge of the last field, and the six
// pedestals in front of it. Five sockets on the ring, one for each Star Key. What you see inside it is a sky photographed for
// nine thousand years: every star has drawn a circle. The last flight goes through the same ring (js/ending.js).

const GATE = { x: 108, z: -52, y: 25, r: 30 };
const KEY_COLORS = ['#a8e4ff', '#a6ff8c', '#ffc857', '#b9a0ff', '#ff8648']; // Glacius, Verdant, Kesh, Nocturne, Pyra
const GATE_SOCKETS = [90 + 104, 90 + 52, 90, 90 - 52, 90 - 104].map(a => a * Math.PI / 180);
const GV = { world: null, open: 0, heat: 0, lit: 0, film: null, seen: false };

const GATE_SKY = `uniform float T, open, heat, calm, dark, fill, toll; varying vec2 vQ; ${HZ_NOISE}
  float trail(float r, float a, float n, float turn) { // one ring of arcs, all turning together
    float k = r * n, id = floor(k), f = fract(k) - 0.5, h = h1(vec2(id, n)), len = 0.08 + 0.5 * h1(vec2(id, n + 3.0)), many = 1.0 + floor(h * 3.0);
    float s = fract(a / 6.2831853 * many + h * 7.0 + turn * (0.35 + 0.5 * h)), arc = smoothstep(0.0, 0.02, s) * (1.0 - smoothstep(len * 0.6, len, s));
    return arc * smoothstep(0.5, 0.05, abs(f)) * step(0.38, h1(vec2(id * 1.7, n * 2.0)));
  }
  void main() {
    float r = length(vQ), a = atan(vQ.y, vQ.x); if (r > 1.0) discard;
    float turn = T * (0.012 + 0.09 * open);
    float tr = trail(r, a, 34.0, turn) * 0.9 + trail(r, a, 71.0, turn * 0.8 + 3.0) * 0.6;
    float swirl = n2(vec2(a * 2.0 + 5.0 * log(r + 0.08) - T * 0.35 * open, r * 5.0 - T * 0.2)) * 0.6 + n2(vec2(a * 5.0 + 7.0 * log(r + 0.08) - T * 0.6 * open, r * 12.0)) * 0.4;
    vec3 cold = mix(vec3(0.35, 0.75, 1.0), vec3(1.0, 0.86, 0.58), smoothstep(0.2, 0.9, h1(vec2(floor(r * 34.0), 2.0)))), hot = mix(vec3(0.30, 0.09, 1.0), vec3(1.0, 0.30, 0.12), smoothstep(0.62, 0.95, swirl)); // mood: a hole with a violet edge, not a sweet
    vec3 star = mix(cold, hot, heat);
    vec3 deep = mix(vec3(0.010, 0.016, 0.040), vec3(0.0030, 0.0010, 0.0050), heat);
    float rim = smoothstep(0.80, 1.0, r), core = exp(-r * r * 5.0); { float q = r * 26.0 + T * 0.7, row = floor(q); vec2 cell = vec2(floor(a * (6.0 + row * 0.9)), row); float g = h1(cell); if (g > 0.955) { vec2 f = vec2(fract(a * (6.0 + row * 0.9)), fract(q)) - 0.5; deep += heat * vec3(0.55, 0.44, 0.52) * smoothstep(0.20, 0.0, length(f * vec2(1.0, 0.6))) * (0.15 + 0.85 * r) * (0.3 + 0.7 * fract(g * 91.0)); } } // dust falls slowly inwards
    vec3 c = deep + star * tr * (0.16 + 1.15 * open) * (1.0 - 0.75 * calm) * (1.0 - 0.55 * heat);
    c += star * swirl * swirl * (0.02 + 0.6 * open) * (0.3 + rim) * (1.0 - 0.6 * heat);
    c += mix(vec3(0.42, 0.72, 1.0), vec3(1.0, 0.35, 0.5), heat) * core * open * (0.5 + 0.2 * sin(T * 1.7));
    c += star * pow(rim, 3.0) * (0.12 + 1.3 * open) * (0.7 + 0.6 * swirl) * (1.0 - 0.7 * heat) + heat * vec3(0.30, 0.09, 1.0) * smoothstep(0.945, 0.985, r) * (0.7 + 1.6 * open) * (0.6 + 0.8 * swirl);
    // Waiting: a black disc, and a thin rim that burns.
    float lick = 0.55 + 0.75 * n2(vec2(a * 9.0, T * 0.5)) * n2(vec2(a * 31.0 + 7.0, T * 1.3 + 3.0)) * 2.0, thin = smoothstep(0.972, 0.990, r) * lick * 2.6 + smoothstep(0.90, 1.0, r) * 0.10 * lick;
    c = mix(c, vec3(0.0025, 0.0018, 0.0030) + vec3(1.0, 0.37, 0.10) * thin, dark);
    // The clock is whole for one stroke: light from the rim inwards, as the round place over Nocturne filled with the moon.
    if (fill > 0.0) { float e = 1.03 - fill * 1.10 + (n2(vec2(a * 3.0, T * 0.10)) - 0.5) * 0.07 * sin(3.14159 * min(fill, 1.0)), in1 = smoothstep(e - 0.03, e + 0.05, r), veil = n2(vQ * 2.6 + vec2(T * 0.010, 3.0)) * 0.55 + n2(vQ * 6.7 + vec2(1.0, T * 0.016)) * 0.45;
      vec3 day = mix(vec3(0.92, 0.40, 0.12), mix(vec3(1.0, 0.70, 0.36), vec3(1.0, 0.94, 0.82), smoothstep(0.66, 0.05, r)), smoothstep(1.02, 0.52, r)) * (0.42 + 0.32 * veil) * mix(0.55, 1.30, smoothstep(1.0, 0.0, r)) * (1.0 + toll * mix(0.35, 1.5, smoothstep(0.9, 0.0, r))); c = mix(c, day, in1) + vec3(1.0, 0.74, 0.42) * (exp(-abs(r - e) * 26.0) * 0.55 + exp(-abs(r - e) * 6.0) * 0.10) * smoothstep(0.0, 0.04, fill) * smoothstep(1.0, 0.86, fill); }
    gl_FragColor = vec4(c, mix(0.96, 1.0, dark));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`;

// The signs on the inner band: cut once, lit one fifth at a time as the keys come home.
function gateSigns() {
  return cityTexture('gate-signs', 2048, 64, (c, w, h) => {
    const rnd = seededRandom(77); c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const x = (i + 0.5) * w / 60, k = Math.floor(rnd() * 6); c.beginPath();
      if (k === 0) c.arc(x, h / 2, 11, 0, TAU); else if (k === 1) { c.arc(x, h / 2, 12, 0.6, 5.2); c.moveTo(x, 16); c.lineTo(x, h - 16); } else if (k === 2) { c.moveTo(x - 10, 18); c.lineTo(x, h - 16); c.lineTo(x + 10, 18); } else if (k === 3) { c.moveTo(x, 14); c.lineTo(x, h - 14); c.moveTo(x - 9, 24); c.lineTo(x + 9, 24); c.moveTo(x - 9, h - 24); c.lineTo(x + 9, h - 24); } else if (k === 4) { c.arc(x, 24, 7, 0, TAU); c.moveTo(x, 31); c.lineTo(x, h - 12); } else { c.moveTo(x - 10, h / 2); c.lineTo(x, 16); c.lineTo(x + 10, h / 2); c.lineTo(x, h - 16); c.closePath(); }
      c.stroke();
      if (i % 12 === 0) { c.fillStyle = '#fff'; c.fillRect(x - w / 120 - 3, 6, 6, h - 12); }
    }
  });
}
// One stone of the ring: a wedge with a worn edge.
function gateWedge(r0, r1, a0, a1, depth, bevel) {
  const s = new THREE.Shape(), n = 3; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r1, Math.sin(a) * r1); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1, steps: 1 }); g.translate(0, 0, -depth / 2); return g;
}
// The ring itself, centred on its own middle, facing +z. Used on Pyra and, once, in the sky.
function makeGate(R0 = GATE.r) {
  const g = new THREE.Group(), rnd = seededRandom(41), stone = [], metal = [], N = 30, u = { T: SC_TIME, open: { value: 0 }, heat: { value: 0 }, calm: { value: 0 }, lit: { value: 0 }, glow: { value: 0 }, dark: { value: 0 }, fill: { value: 0 }, toll: { value: 0 } };
  const add = (q, m) => { const o = new THREE.Mesh(q, m); o.frustumCulled = false; g.add(o); return o; };
  g.userData.carved = !!gateBody(g, u, R0);
  if (!g.userData.carved) { // the plain ring, until the carved one is loaded
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, da = TAU / N, r1 = R0 + 7.4 + rnd() * 1.1, dp = 7 + rnd() * 1.6;
      stone.push(gateWedge(R0 + 2.3, r1, a + 0.014, a + da - 0.014, dp, 0.34));
      if (i % 2 === 0) { const m = a + da / 2, h = i % 6 === 0 ? 9 : 5.2; stone.push(placed(new THREE.CylinderGeometry(0.5, 1.9, h, 5, 1), Math.cos(m) * (r1 + h / 2 - 0.8), Math.sin(m) * (r1 + h / 2 - 0.8), 0, 0, 0, m - Math.PI / 2)); }
    }
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, da = TAU / 60; metal.push(gateWedge(R0 - 0.1, R0 + 2.1, a + 0.006, a + da - 0.006, 4.6, 0.16)); }
    for (const a of GATE_SOCKETS) { const q = new THREE.CylinderGeometry(3.2, 3.7, 1.8, 20); metal.push(placed(q, Math.cos(a) * (R0 + 4.8), Math.sin(a) * (R0 + 4.8), 4.6, Math.PI / 2)); const t = new THREE.TorusGeometry(3.0, 0.42, 8, 24); metal.push(placed(t, Math.cos(a) * (R0 + 4.8), Math.sin(a) * (R0 + 4.8), 5.5)); }
    add(mergeAll(stone), scanMaterial('#2a2122', 'plaster', 9, { roughness: 0.95, fog: false }));
    add(mergeAll(metal), scanMaterial('#3d3a44', 'paint', 6, { roughness: 0.42, metalness: 0.65, fog: false }));
  }
  // The band with the signs, a hand in front of the metal.
  const seg = 120, pos = [], uv = [], idx = []; for (let i = 0; i <= seg; i++) { const a = Math.PI * 0.5 - i / seg * TAU; for (const [r, v] of [[R0 + 0.25, 0], [R0 + 1.8, 1]]) { pos.push(Math.cos(a) * r, Math.sin(a) * r, 2.62); uv.push(i / seg * 5, v); } if (i < seg) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const bg = track(new THREE.BufferGeometry()); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx);
  const band = add(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: Object.assign({ map: { value: gateSigns() } }, u),
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float T, open, heat, lit, glow; varying vec2 vUv; void main() { float s = texture2D(map, vec2(vUv.x * 0.2, vUv.y)).a, on = smoothstep(0.0, 0.12, lit - vUv.x); vec3 c = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.18, 0.3), heat); gl_FragColor = vec4(c * s * (0.22 + 1.9 * on + 1.5 * glow + 1.2 * open) * (0.86 + 0.14 * sin(T * 2.0 + vUv.x * 9.0)), 1.0); }' }));
  band.material.userData.glow = true;
  const disc = add(track(new THREE.CircleGeometry(1, 96)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GATE_SKY })); disc.scale.setScalar(R0 + 0.2); disc.material.userData.glow = true; disc.renderOrder = -2;
  // The five sockets: dark glass until a key is home.
  const eyes = new THREE.InstancedMesh(track(new THREE.SphereGeometry(2.5, 20, 12)), new THREE.MeshBasicMaterial({ fog: false }), 5); eyes.frustumCulled = false; eyes.material.userData.glow = true;
  const halo = GATE_SOCKETS.map((a, i) => { eyes.setMatrixAt(i, sm1.makeScale(1, 1, 0.4).setPosition(Math.cos(a) * (R0 + 4.8), Math.sin(a) * (R0 + 4.8), 5.4)); eyes.setColorAt(i, new THREE.Color('#0c0a10')); const h = glow(KEY_COLORS[i], 22, Math.cos(a) * (R0 + 4.8), Math.sin(a) * (R0 + 4.8), 8, g, 0); h.material = h.material.clone(); h.material.fog = false; h.visible = false; return h; });
  g.add(eyes);
  const heart = glow('#cfe8ff', R0 * 3.4, 0, 0, 4, g, 0); heart.material = heart.material.clone(); heart.material.fog = false; heart.visible = false;
  Object.assign(g.userData, { u, eyes, halo, heart, disc, was: -1 }); return g;
}
function setGate(g, open, heat, lit, calm = 0, shine = 0) {
  const D = g.userData; D.u.open.value = open; D.u.heat.value = heat; D.u.lit.value = lit; D.u.calm.value = calm; D.u.glow.value = shine;
  if (D.was !== lit) { D.was = lit; for (let i = 0; i < 5; i++) { const k = clamp(lit - i, 0, 1); D.eyes.setColorAt(i, FC.set(KEY_COLORS[i]).multiplyScalar(0.05 + 1.25 * k)); D.halo[i].visible = k > 0.01; D.halo[i].material.opacity = 0.55 * k; } D.eyes.instanceColor.needsUpdate = true; }
  D.heart.visible = open > 0.03; D.heart.material.opacity = 0.42 * open; D.heart.material.color.set(heat > 0.5 ? '#ff5a78' : '#cfe8ff');
}

// ---------- On Pyra ----------

function buildGate(planet) {
  GV.world = null; if (planet.id !== 'pyra') return;
  const g = makeGate(); g.position.set(GATE.x, GATE.y, GATE.z); R.world.add(g);
  // Two watch-stones, a broken causeway over the drop, and what the ring has pulled loose.
  const rnd = seededRandom(9), st = [], bright = [], ws = gateStones(g.userData.u);
  if (ws) { ws.position.set(GATE.x, 0, GATE.z); R.world.add(ws); }
  else for (const s of [-1, 1]) for (const [dx, h, w, dz] of [[47, 52, 8.5, 4], [61, 34, 6.5, 14], [73, 22, 5, 26]]) {
    st.push(placed(sculpt(new THREE.CylinderGeometry(w * 0.42, w, h, 4, 6), 0.05, 0.6, dx), GATE.x + s * dx, h / 2 - 6, GATE.z + dz, 0, Math.PI / 4 + s * 0.12, -s * 0.03));
    st.push(placed(new THREE.ConeGeometry(w * 0.64, w * 1.2, 4), GATE.x + s * (dx - 0.4), h - 6 + w * 0.55, GATE.z + dz, 0, Math.PI / 4 + s * 0.12, -s * 0.03));
    bright.push(placed(new THREE.BoxGeometry(w * 0.09, h * 0.62, 0.4), GATE.x + s * dx, h * 0.46 - 4, GATE.z + dz + w * 0.56));
  }
  for (let i = 0; i < 13; i++) { const z = 3 - i * 3.9, w = 11 - i * 0.12, y = -0.5 + Math.max(0, i - 2) * 0.42; for (const s of [-1, 1]) { if (rnd() < 0.12) continue; const drop = rnd() < 0.3 ? rnd() * 0.9 : 0; st.push(placed(stoneBox(w * 0.49, 0.9 + rnd() * 0.5, 3.5, 0.12, i * 2 + s + 5), GATE.x + s * w * 0.26 + (rnd() - 0.5) * 0.4, y - drop, z, (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06)); st.push(placed(sculpt(new THREE.ConeGeometry(1.7, 3.6 + rnd() * 3, 5, 2), 0.2, 1.4, i), GATE.x + s * w * 0.24, y - drop - 2.4, z, Math.PI)); } }
  add3(st, scanMaterial('#4a3c40', 'plaster', 8, { roughness: 0.97 })); const lines = ws ? {} : add3(bright, neon('#ff3a5a')); if (!ws) lines.visible = true;
  function add3(list, m) { const o = new THREE.Mesh(mergeAll(list), m); o.frustumCulled = false; o.userData.landmark = true; R.world.add(o); return o; }
  const rocks = new THREE.InstancedMesh(lumpy(1, 0.35, 33), scanMaterial('#5a4648', 'stone', 2, { roughness: 0.95 }), 46); rocks.frustumCulled = false; R.world.add(rocks);
  const orbit = []; for (let i = 0; i < 46; i++) orbit.push({ a: rnd() * TAU, r: GATE.r + 11 + rnd() * rnd() * 34, z: (rnd() - 0.4) * 26, s: 0.5 + rnd() * rnd() * 2.6, w: (0.012 + rnd() * 0.03), q: new THREE.Quaternion().random() });
  // Every crack you opened anywhere is a thin line of light in this sky, and all of them end here.
  const sky = new THREE.Mesh(track(new THREE.BufferGeometry()), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { T: SC_TIME, k: { value: 1 } }, vertexShader: 'attribute vec2 e; varying vec2 vE; void main() { vE = e; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float T, k; varying vec2 vE; ' + HZ_NOISE + ' void main() { float s = abs(vE.y - 0.5) * 2.0, l = pow(1.0 - s, 2.5) * smoothstep(0.0, 0.25, vE.x) * smoothstep(1.0, 0.8, vE.x); gl_FragColor = vec4(mix(vec3(1.0, 0.7, 0.78), vec3(0.7, 1.0, 0.9), n2(vec2(vE.x * 5.0 - T * 0.4, 3.0))) * l * (0.5 + 0.8 * n2(vec2(vE.x * 22.0 + T * 1.5, 1.0))) * k, 1.0); }' })); sky.frustumCulled = false; sky.renderOrder = -3; R.world.add(sky);
  // One thin standing line of light, seen from everywhere on Pyra: that is where you have to go. It turns to face you and never gets thinner than a thread.
  const beam = GV.beam = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1, 1, 24).translate(0, 0.5, 0)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { T: SC_TIME, k: { value: 1 } },
    vertexShader: 'varying vec2 vQ; varying float vN; void main() { vec3 b = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec2 d = normalize(cameraPosition.xz - b.xz + vec2(0.001)); float far = length(cameraPosition.xz - b.xz); vN = smoothstep(26.0, 70.0, far); vQ = vec2(position.x * 2.0, position.y); vec3 p = b + vec3(d.y, 0.0, -d.x) * position.x * (9.0 + far * 0.03) + vec3(0.0, position.y * 330.0, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float T, k; varying vec2 vQ; varying float vN; void main() { float x = abs(vQ.x), y = vQ.y, f = 0.86 + 0.14 * sin(T * 1.9 + y * 30.0) * sin(T * 0.7 - y * 11.0), core = smoothstep(0.055, 0.012, x), halo = exp(-x * 7.0) * 0.30 + exp(-x * 2.6) * 0.07 * (1.0 - x); gl_FragColor = vec4((vec3(1.0, 0.95, 1.0) * core * 1.5 + vec3(0.62, 0.36, 1.0) * halo) * f * k * vN * smoothstep(1.0, 0.45, y), 1.0); }' }));
  beam.position.set(GATE.x, GATE.y - 2, GATE.z); beam.frustumCulled = false; beam.renderOrder = 3; beam.userData.landmark = true; R.world.add(beam);
  GV.stones = ws; Object.assign(GV, { world: R.world, g, rocks, orbit, lines, sky, lineN: -1, open: 0.06, heat: 1, lit: 0 });
}
// The carved models arrive a moment after the game starts. If you already stand in front of the plain ones, change them now.
function lateLand() {
  if (GV.g && GV.world === R.world && !GV.g.userData.carved && GATE_LIB.near) {
    const D = GV.g.userData, gone = GV.g.children.filter(o => o.isMesh && o.material.userData.scan); for (const o of gone) GV.g.remove(o);
    D.carved = !!gateBody(GV.g, D.u, GATE.r);
  }
  if (R.lakeWave && !R.lakeWave.geometry.attributes._fall) { const w = iceWave(), o = R.lakeWave; if (w) { w.castShadow = w.receiveShadow = false; w.frustumCulled = false; w.visible = o.visible; R.world.remove(o); R.world.add(w); R.lakeWave = w; } }
}
function gateLines() {
  const c = (G.prog.anom || {}).cracks || {}, n = Object.values(c).reduce((a, b) => a + b, 0); if (n === GV.lineN) return; GV.lineN = n;
  const pos = [], e = [], idx = [], rnd = seededRandom(5), top = new THREE.Vector3(GATE.x, GATE.y + GATE.r + 8, GATE.z), p = new THREE.Vector3(), side = new THREE.Vector3(), eye = new THREE.Vector3(GATE.x - 10, 2, 40);
  for (let i = 0; i < n; i++) { // a ragged line from far up in the sky down to the ring
    const a = -Math.PI * (0.12 + 0.76 * ((i + 0.5) / n)) + (rnd() - 0.5) * 0.12, far = new THREE.Vector3(GATE.x + Math.cos(a) * 330, 150 + rnd() * 120, GATE.z + Math.sin(a) * 120), S = 14, b = pos.length / 3;
    for (let k = 0; k <= S; k++) { const t = k / S; p.lerpVectors(far, top, t); p.x += (rnd() - 0.5) * 9 * Math.sin(t * Math.PI); p.y += (rnd() - 0.5) * 9 * Math.sin(t * Math.PI); side.subVectors(top, far).cross(TK.a.subVectors(eye, p)).normalize().multiplyScalar(0.9 * (1 - t * 0.5)); pos.push(p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z); e.push(t, 0, t, 1); if (k < S) { const q = b + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  }
  const g = GV.sky.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 2)); g.setIndex(idx); GV.sky.visible = n > 0;
}
// What the Gate is doing at this point of the story: [open, heat, keys at home, calm].
function gateMood() {
  const s = G.prog.story.step, v = G.enemies.find(e => e.type.id === 'admiral_voss' && !e.dead);
  if (GV.film) return GV.film;
  if (s > STEP.circle) return [0, 0, 0, 0.75];
  if (s === STEP.circle) return trueFifth() ? [0.1, 0, 5, 0] : [0.8, 0, 4, 0];
  if (s === STEP.keys) return [0.03, 0, 0, 0];
  if (v) return v.enraged ? [0.85, 1, 0, 0] : [0.3, 1, 0, 0];
  return s === STEP.voss ? [0.18, 1, 0, 0] : [0.07, 1, 0, 0];
}
function viewGate(dt) {
  if (GV.world !== R.world || !GV.g) return;
  const [o, h, l, c] = gateMood(), k = Math.min(1, dt * 0.9);
  GV.open += (o - GV.open) * k; GV.heat += (h - GV.heat) * k; GV.calm = (GV.calm || 0) + ((c || 0) - (GV.calm || 0)) * k; GV.lit += clamp(l - GV.lit, -dt * 1.5, dt * 2.5); GV.shine = Math.max(0, (GV.shine || 0) - dt * 0.8);
  setGate(GV.g, GV.open, GV.heat, GV.lit, GV.calm, GV.shine); gateLines(); GV.g.userData.u.dark.value = WALK.dark; GV.sky.material.uniforms.k.value = 1 - 0.85 * WALK.dark; if (GV.beam) { GV.beam.material.uniforms.k.value += ((stepPast('voss') || WALK.on ? 0 : 1) - GV.beam.material.uniforms.k.value) * Math.min(1, dt * 0.6); GV.beam.visible = GV.beam.material.uniforms.k.value > 0.01; }
  GV.lines.material = neon(WALK.dark > 0.3 ? '#4a1614' : GV.heat > 0.5 ? '#ff3a5a' : GV.lit > 0 ? '#ffd9a0' : '#7a5a4a');
  GV.orbit.forEach((q, i) => { q.a += q.w * dt * (0.4 + GV.open * 4); const y = GATE.y + Math.sin(q.a) * q.r; GV.rocks.setMatrixAt(i, sm1.compose(TK.a.set(GATE.x + Math.cos(q.a) * q.r, Math.max(-14, y), GATE.z + q.z), q.q, TK.b.setScalar(y < -4 ? 0 : q.s))); }); GV.rocks.instanceMatrix.needsUpdate = true;
}
// Half his health: the ring wakes for real. Called by the arena change in js/bosses.js.
function gateRoars() { if (GV.world !== R.world) return; GV.shine = 2; GV.open = Math.max(GV.open, 0.5); sfx('impact', 0.8); shakeCamera(16); if (AUDIO.ctx && NATURE.out) { voice('sine', 41, 36, 5, 0.5, 0, 0, 0.6); voice('sawtooth', 82, 55, 3.4, 0.09, 0.1, 0, 0.4); } }

// The first time you walk onto his field: music out, the ground hums, and you see how small you are.
function gateReveal() {
  const p = G.player, x = p.x / PX, z = p.y / PX, y0 = terrainY(x, z), a = Math.atan2(GATE.z - z, GATE.x - x), fx = Math.cos(a), fz = Math.sin(a);
  const free = s => { let n = 0; for (let r = 1; r < 12; r += 0.7) { const b = s * (1.5 - (r - 3) * 0.24), u = x - fx * r - fz * b, v = z - fz * r + fx * b; if (blockedAt(u * PX, v * PX, 26) || landD(u, v) > -0.5) n++; } return n; }, sg = free(1) <= free(-1) ? 1 : -1, sx = -fz * sg, sz = fx * sg;
  p.angle = R.cam.yaw = a; G.prog.gateSeen = 1; scoreHush(7);
  playCine([
    { dur: 3.4, fov: 34, tick: t => { if (t > 0.5) R.shake = Math.max(R.shake, 3); }, at: (t, pos, look) => { const k = easeIO(t); pos.set(x - fx * 3.4 + sx * 1.5, y0 + 0.55 + k * 0.4, z - fz * 3.4 + sz * 1.5); look.set(x + fx * 4, y0 + 1.7 + k * 1.5, z + fz * 4); } },
    { dur: 5.2, fov: 62, title: 'The Void Gate', cap: 'Older than every calendar', start: () => { GV.shine = 1.5; sfx('colossus', 0.7); shakeCamera(14); }, at: (t, pos, look) => { const k = easeIO(t), r = 5 + k * 6; pos.set(x - fx * r + sx * (1.5 - k * 2.4), y0 + 1.2 + k * 2.2, z - fz * r + sz * (1.5 - k * 2.4)); look.set(x + fx * 40, y0 + 12 + k * 4, z + fz * 40); } },
  ], () => { R.cam.ready = false; saveGame(); }, { rare: true });
  if (AUDIO.ctx && NATURE.out) { voice('sine', 36, 41, 7, 0.55, 0, 0, 2.2); voice('sine', 55, 54, 6, 0.22, 1.2, 0, 1.5); } // after playCine: it belongs to the film
}
function stepGate() {
  if (G.planet.id !== 'pyra' || G.cine || G.dialogue || G.prog.gateSeen || !stepPast('p_ride') || G.combatT > 0) return;
  const x = G.player.x / PX, z = G.player.y / PX;
  if (Math.hypot(x - PED.x, z - PED.z) < 10.5) gateReveal();
}

// ---------- The six pedestals ----------

const KEY_SIZE = 0.62;
// Local space: the sixth stands in the middle, the other five in an arc behind it, towards the Gate (-z).

const PED = { x: 92, z: 32, yaw: Math.atan2(92 - GATE.x, 32 - GATE.z), spots: [-62, -31, 0, 31, 62].map(a => [Math.sin(a * Math.PI / 180) * 3.9, -Math.cos(a * Math.PI / 180) * 3.9]) };
const pedAt = (lx, lz) => [PED.x + lx * Math.cos(PED.yaw) + lz * Math.sin(PED.yaw), PED.z - lx * Math.sin(PED.yaw) + lz * Math.cos(PED.yaw)];
function keyBeam(c) { // a soft shaft of light, strongest where it leaves the stone
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, k: { value: 0 }, T: SC_TIME, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + 'varying vec3 vN, vV; varying float vH; void main() { vH = position.y / 26.0; vN = normalMatrix * normal; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz); vec4 m = viewMatrix * w; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform vec3 c; uniform float k, T; varying vec3 vN, vV; varying float vH; ' + HZ_NOISE + ' void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(c * k * pow(f, 2.2) * pow(1.0 - vH, 1.6) * (0.75 + 0.5 * n2(vec2(vH * 30.0 - T * 1.4, 2.0))), 1.0); }' });
  Object.defineProperty(m, 'opacity', { get() { return m.uniforms.k.value; }, set(v) { if (m.uniforms) m.uniforms.k.value = v; } }); return m;
}
function makePedestals(g) {
  const stone = [], gold = [], drum = (lx, lz, h, r) => {
    stone.push(placed(new THREE.CylinderGeometry(r * 1.25, r * 1.4, 0.16, 6), lx, 0.26, lz), placed(new THREE.CylinderGeometry(r * 0.78, r, h, 6), lx, 0.34 + h / 2, lz), placed(new THREE.CylinderGeometry(r * 1.12, r * 0.86, 0.2, 6), lx, 0.42 + h, lz));
    gold.push(placed(new THREE.TorusGeometry(r * 0.72, 0.028, 6, 30), lx, 0.525 + h, lz, Math.PI / 2), placed(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.045, 6), lx, 0.4 + h * 0.3, lz));
  };
  stone.push(placed(new THREE.CylinderGeometry(5.5, 5.8, 0.2, 48), 0, 0.02, 0), placed(new THREE.CylinderGeometry(5.0, 5.1, 0.12, 48), 0, 0.14, 0));
  for (const r of [4.75, 3.9, 1.25]) gold.push(placed(new THREE.TorusGeometry(r, 0.022, 4, 72), 0, 0.205, 0, Math.PI / 2));
  for (const [lx, lz] of PED.spots) { drum(lx, lz, 0.72, 0.4); gold.push(placed(new THREE.BoxGeometry(0.03, 0.02, 2.3), lx * 0.64, 0.205, lz * 0.64, 0, Math.atan2(lx, lz))); }
  drum(0, 0, 0.9, 0.5);
  g.add(new THREE.Mesh(mergeAll(stone), scanMaterial('#6b5c5c', 'stone', 2.4, { roughness: 0.85 })), new THREE.Mesh(mergeAll(gold), metalMat('#c89a4e', 0.3)));
  const keys = KEY_COLORS.map((c, i) => { const k = makeStarKey(c); k.visible = false; k.position.set(PED.spots[i][0], 1.75, PED.spots[i][1]); g.add(k); return k; });
  const beams = KEY_COLORS.map((c, i) => { const b = new THREE.Mesh(geo('key-beam', () => new THREE.CylinderGeometry(0.16, 0.3, 26, 12, 1, true).translate(0, 13, 0)), keyBeam(c)); b.position.set(PED.spots[i][0], 1.3, PED.spots[i][1]); b.visible = false; g.add(b); return b; });
  g.userData = { keys, beams, keep: [...keys, ...beams], light: glow('#ffd9a0', 1.2, 0, 1.45, 0, g, 0.28) }; g.rotation.y = PED.yaw; PED.view = g;
  return g;
}
function falseKey(k, dead) { if (k.userData.isDead !== !!dead) { k.userData.isDead = !!dead; k.userData.dead(!!dead); } } // the fifth, on Page's stones: Voss cut it himself (js/starkey.js)
// Home on their pedestals between the two scenes; gone before and after.
function viewPedestals(dt) {
  const v = PED.view; if (!v || !v.parent || v.parent !== R.world || G.planet.id !== 'pyra') return;
  const { keys, beams } = v.userData, s = G.prog.story.step, on = s === STEP.circle || PED.hold && s === STEP.keys, N = keysToHome(), lit = keysLit(); // four keys, a false fifth that stays dark, or the true one (js/fifth.js)
  keys.forEach((k, i) => {
    if (!PED.film && i === 4 && PED.hold && trueFifth()) { fifthKeys(); k.visible = true; } else if (!PED.film) { k.visible = on && i < N; if (i === 4) falseKey(k, on && lit < 5); k.position.set(PED.spots[i][0], 1.62, PED.spots[i][1]); k.scale.setScalar(KEY_SIZE); beams[i].material.opacity = on && i < lit ? PED.held ? 0.056 : 0.14 : 0; }
    if (k.visible) { k.rotation.y += dt * 0.9; k.userData.ring.rotation.z += dt * 0.6; if (!PED.film) k.position.y += Math.sin(viewTime() * 1.4 + i) * 0.05; k.userData.h.scale.setScalar(1.5 + Math.sin(viewTime() * 2.2 + i * 1.3) * 0.12); }
    beams[i].visible = beams[i].material.opacity > 0.01;
  });
}
