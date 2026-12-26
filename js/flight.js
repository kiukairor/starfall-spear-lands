// Flying between planets, at the controls of the Lumen: lift-off through the clouds, whatever js/space.js has waiting on the
// way, and the burning fall into the next sky. Roads you know are a shorter trip.
// Everything near the ship lives in one group (rel) that travels with it; z there means "metres ahead".
// Enter skips the trip; Esc or P pauses it.

const FLIGHT = {
  cruise: 105,      // units per second
  boost: 210,       // with Shift held
  tube: 15,         // how far you can steer from the flight line
  asteroids: 60,
  rings: 8,
  ringPay: 10,      // credits per ring
};

function planetTexture(planet) { // mood: the worlds of space wear worldSkin() of js/mood.js; this one stays for pictures without a sun
  // A planet surface from the colours of its own sectors, in soft bands and blotches, plus polar caps.
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  const zones = ZONES.filter(z => z.planet === planet.id).map(z => THEMES[z.theme]);
  const cols = zones.flatMap(t => [t.ground, t.ground2]);
  c.fillStyle = cols[0] || '#556';
  c.fillRect(0, 0, 512, 256);
  const rnd = seededRandom(planet.id.length * 31 + 7);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 256, x = rnd() * 512, rx = 20 + rnd() * 90, ry = 6 + rnd() * 26;
    c.globalAlpha = 0.35 + rnd() * 0.4;
    c.fillStyle = shadeHex(cols[Math.floor(rnd() * cols.length)] || '#667', (rnd() - 0.5) * 0.4);
    for (const ox of [-512, 0, 512]) { c.beginPath(); c.ellipse(x + ox, y, rx, ry, 0, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 0.85;
  c.fillStyle = planet.id === 'pyra' ? '#3a1a10' : '#eef4fa';
  c.fillRect(0, 0, 512, 14); c.fillRect(0, 242, 512, 14);
  c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

function newStreak(p, i, z) { const a = Math.random() * TAU, r = 7 + Math.random() * 60; p[i * 6] = p[i * 6 + 3] = Math.cos(a) * r; p[i * 6 + 1] = p[i * 6 + 4] = Math.sin(a) * r * 0.8; p[i * 6 + 2] = z; p[i * 6 + 5] = z - 1; }

// A sky seen from inside: the air of a planet around the ship, thinning out with height.
function airDome(look, rel) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { top: { value: new THREE.Color(look.day.top) }, hor: { value: new THREE.Color(look.day.horizon) }, k: { value: 0 } },
    vertexShader: 'varying float vY; void main() { vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, hor; uniform float k; varying float vY; void main() { float h = smoothstep(-0.25, 0.75, vY); gl_FragColor = vec4(mix(hor, top, h), clamp(k * 1.6 - h * (1.0 - k) * 1.2, 0.0, 1.0));\n#include <encodings_fragment>\n}' }));
  m.renderOrder = -5; m.frustumCulled = false; rel.add(m);
  return m;
}

// The fire behind an engine: a tongue of light that stretches with the throttle, white at the root, breaking up at the tip.
const JET_GEO = () => geo('jet', () => { const g = new THREE.CylinderGeometry(0.06, 1, 1, 18, 8, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5); return g; }), JET_MATS = {};
function jet(parent, x, y, z, r, color) {
  const m = JET_MATS[color] || (JET_MATS[color] = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { T: SC_TIME, c: { value: new THREE.Color(color) }, uHill: HILL_UNIFORM },
    vertexShader: HILL_GLSL + 'varying float vL; varying vec3 vN, vV; varying vec2 vQ; void main() { vL = -position.z; vQ = vec2(atan(position.y, position.x), position.z); vN = normalMatrix * normal; vec4 w = modelMatrix * vec4(position, 1.0); w.y += hillY(w.xz); vec4 m = viewMatrix * w; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float T; uniform vec3 c; varying float vL; varying vec3 vN, vV; varying vec2 vQ; ' + HZ_NOISE + ' void main() { float f = abs(dot(normalize(vN), normalize(vV))), n = n2(vec2(vQ.x * 2.0, vQ.y * 5.0 + T * 26.0)); float a = pow(1.0 - vL, 1.6) * (0.25 + 0.75 * f) * (0.55 + 0.75 * n) * (0.8 + 0.2 * sin(vL * 34.0 - T * 40.0)); gl_FragColor = vec4(mix(c, vec3(1.0), pow(1.0 - vL, 6.0) * 0.7) * a * 1.05, 1.0); }' }));
  const j = new THREE.Mesh(JET_GEO(), m); j.position.set(x, y, z); j.scale.set(r, r, 1); j.frustumCulled = false; j.castShadow = false; parent.add(j);
  return j;
}

// The air of a world seen from far away: a soft band outside its edge (out), or the haze that gathers just inside it.
function limb(r, color, out) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: out ? THREE.BackSide : THREE.FrontSide, uniforms: { c: { value: new THREE.Color(color).lerp(new THREE.Color('#dfe8ff'), 0.25) } },
    vertexShader: 'varying vec3 vN, vV, vW; void main() { vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform vec3 c; varying vec3 vN, vV, vW; void main() { float d = abs(dot(normalize(vN), normalize(vV))), s = smoothstep(-0.25, 0.55, dot(normalize(vW), ${SPACE_SUN_GLSL})); gl_FragColor = vec4(c * s * ${out ? 'pow(clamp(d / 0.42, 0.0, 1.0), 2.4) * 0.8' : 'pow(1.0 - d, 2.6) * 0.75'}, 1.0); }` }));
}
function ringMaterial(color) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color).lerp(new THREE.Color('#8d8880'), 0.75) } },
    vertexShader: 'varying float vR; varying vec3 vP; varying vec2 vQ; void main() { vR = (length(position.xy) - 318.0) / 152.0; vQ = position.xy; vP = mat3(modelMatrix) * position / length(modelMatrix[0].xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c; varying float vR; varying vec3 vP; varying vec2 vQ; ${HZ_NOISE} void main() { vec3 S = ${SPACE_SUN_GLSL}; float sd = dot(vP, S), sh = 1.0 - smoothstep(0.0, 30.0, -sd) * (1.0 - smoothstep(246.0, 264.0, length(vP - S * sd))), gone = smoothstep(0.16, 0.36, n2(vec2(atan(vQ.y, vQ.x) * 2.2 + 9.0, vR * 1.6))) * (0.55 + 0.45 * n2(vQ * 0.16)); float b = n2(vec2(vR * 26.0, 1.0)) * 0.6 + n2(vec2(vR * 70.0, 7.0)) * 0.4; float a = smoothstep(0.0, 0.08, vR) * smoothstep(1.0, 0.72, vR) * (0.25 + b) * (1.0 - 0.9 * smoothstep(0.03, 0.0, abs(vR - 0.62))); gl_FragColor = vec4(c * (0.55 + 0.5 * b) * (0.03 + 0.97 * sh), a * gone * 0.62); }` });
}

// The sky of space, in the colours of the world ahead.
function flightSky(L) {
  return new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { b: { value: new THREE.Color(L.dusk) } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 b; varying vec3 vD;
      float h(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float fbm(vec3 p) { float v = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { v += n(p) * w; p = p * 2.03 + 1.7; w *= 0.5; } return v; }
      void main() {
        // mood: one wall of dust from the lower left to the upper right, behind every world one flies to: cold and blue on the side away from the sun, rust where it is lit, a dark rift down
        // its middle that swallows the stars. Everything beside it is black. Four clouds of noise instead of the five it had before.
        vec3 d = normalize(vD), S = ${SPACE_SUN_GLSL}, across = normalize(vec3(0.40, 0.86, -0.20)); float t = dot(d, across);
        vec3 P = d * 2.6 + across * t * 2.5; float w = fbm(P + 3.0), m = t + (w - 0.5) * 0.46, body = smoothstep(0.44, 0.03, abs(m)); // squeezed across, so that it runs along the wall
        vec3 Q = P * 2.1 + w * 1.5; float den = fbm(Q), lit = clamp(0.30 + (den - fbm(Q + S * 0.30)) * 5.0, 0.0, 1.6); // thinner towards the sun: that side shines
        float dust = body * smoothstep(0.30, 0.66, den), rift = smoothstep(0.13, 0.015, abs(m + 0.05 + (den - 0.5) * 0.30)) * smoothstep(0.34, 0.52, den);
        vec3 cold = vec3(0.036, 0.052, 0.082), rust = mix(vec3(0.150, 0.066, 0.034), b * 0.22, 0.35); // a third of the rust is the evening of the world ahead
        vec3 c = vec3(0.0016, 0.0021, 0.0034) + 1.35 * dust * mix(cold, rust, smoothstep(-0.10, 0.20, m + (den - 0.5) * 0.3)) * (0.30 + 1.9 * lit * lit) * (1.0 - 0.90 * rift) + vec3(0.027, 0.035, 0.051) * body * (0.35 + 0.65 * w);
        c += vec3(0.60, 0.28, 0.12) * pow(smoothstep(0.60, 0.80, den), 2.0) * body * lit * (1.0 - rift); // where new stars are born
        // A bright river of far-off stars behind the dust, and the glow around the sun of these worlds.
        float band = exp(-pow(t * 3.2, 2.0)), hide = (1.0 - 0.55 * dust) * (1.0 - 0.85 * rift); c += mix(b, vec3(0.86, 0.88, 0.92), 0.8) * band * (0.004 + 0.055 * smoothstep(0.35, 0.75, fbm(d * 7.0 + 5.0))) * hide;
        float su = max(0.0, dot(d, S)); c += vec3(1.0, 0.94, 0.86) * (pow(su, 2600.0) * 40.0 + pow(su, 60.0) * 0.16);
        for (int k = 0; k < 2; k++) { // stars in two sizes: a fine dust, and a few that shine
          vec3 q = d * (k == 0 ? 260.0 : 120.0), id = floor(q); float r = h(id), s = step((k == 0 ? 0.988 : 0.9972) - band * 0.02, r) * smoothstep(k == 0 ? 0.34 : 0.24, 0.0, length(fract(q) - 0.5));
          c += mix(vec3(1.0, 0.86, 0.72), vec3(0.84, 0.92, 1.0), fract(r * 733.0)) * s * (k == 0 ? 0.25 + 0.5 * fract(r * 991.0) : 1.6) * hide;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
}
function buildFlightScene(to) {
  const s = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 4000);
  s.add(new THREE.HemisphereLight(new THREE.Color('#a8c8ff').lerp(new THREE.Color(lookOf(to).day.top), 0.4), new THREE.Color('#4a3a60').lerp(new THREE.Color(lookOf(to).dusk), 0.4), 0.16)); // mood: one sun; what it does not reach is almost black
  s.environment = spaceEnv();
  const sun = new THREE.DirectionalLight('#fff0dc', 3.5);
  sun.position.copy(SPACE_SUN).multiplyScalar(500);
  s.add(sun);
  const fill = new THREE.DirectionalLight('#8fa4d8', 0.15); fill.position.set(120, 60, -300); s.add(fill); // no rock is ever a hole in the picture
  const blaze = new THREE.DirectionalLight('#ffc98a', 0); blaze.position.set(0, 60, 300); s.add(blaze); // whatever burns ahead
  const L = lookOf(to);
  const sky = flightSky(L);
  s.add(sky);

  // Dust streaking past: the faster you go, the longer the lines.
  const n = 420, pos = new Float32Array(n * 6), sg = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) newStreak(pos, i, Math.random() * 320 - 30);
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const streaks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: '#6f7f90', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  streaks.frustumCulled = false;

  // The destination, with a glowing atmosphere, slightly off the flight line.
  const planet = new THREE.Group();
  const globe = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 32), worldGlobe(to));
  planet.add(globe);
  planet.add(limb(272, L.haze || to.sky.top, true), limb(261.5, L.haze || to.sky.top, false));
  for (const b of to.sky.bodies || []) if (b.ring) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(318, 470, 96, 1), ringMaterial(b.ring));
    ring.rotation.x = Math.PI / 2.3;
    planet.add(ring);
    break;
  }
  const rel = new THREE.Group();
  s.add(rel);
  rel.add(streaks, planet);
  // The world you leave falls away behind and below.
  const home = new THREE.Mesh(globe.geometry, worldGlobe(G.planet));
  rel.add(home);
  const air = airDome(lookOf(G.planet), rel), air2 = airDome(L, rel);
  const cloudTex = smokeTexture(), clouds = [], ash = G.planet && G.planet.id === 'pyra'; // over Pyra there are no white clouds
  for (let i = 0; i < 26; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: new THREE.Color('#39414b').lerp(new THREE.Color(L.haze || L.day.horizon), 0.3), transparent: true, opacity: 0, depthWrite: false })); c.userData = { tint: c.material.color.clone(), a: Math.random() * TAU, r: 5 + Math.random() * 40, z: Math.random() * 260 }; c.scale.setScalar(26 + Math.random() * 34); rel.add(c); clouds.push(c); }

  // The top of the clouds you have just come through: a white floor that falls away behind you.
  const floor = [];
  for (let i = 0; i < 44; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: new THREE.Color(ash ? '#3a2c28' : '#8b95a1').lerp(new THREE.Color(ash ? '#1c1614' : '#4a535f'), Math.random() * 0.8), transparent: true, opacity: 0, depthWrite: false, rotation: Math.random() * TAU })); c.userData = { x: (Math.random() - 0.5) * 420, y: -26 - Math.random() * 16, z: -60 + Math.random() * 520, k: 0.55 + Math.random() * 0.4 }; c.scale.set(110 + Math.random() * 90, 60 + Math.random() * 40, 1); rel.add(c); floor.push(c); }

  // The Lumen, without its landing pad.
  const shipRoot = makeLumen();
  const ship = shipRoot.userData.ship;
  shipRoot.remove(ship);
  ship.position.set(0, 0, 0);
  shipLegs(ship, false, true); if (shipBody(ship)) shipBody(ship).flying(); // legs up
  const flame = [];
  for (const side of [-1, 1]) {
    const f = glow('#7ac8ff', 2.4, side * 1.12, -0.12, -3.6, ship, 0.9); f.jet = jet(ship, side * 1.12, -0.12, -3.4, 0.27, '#4aa4ff');
    flame.push(f);
  }
  engineFit(ship, flame);
  const holder = new THREE.Group();
  holder.add(ship);
  rel.add(holder); shipPilot(ship);

  // Asteroids: the scanned rocks when they are loaded, drawn in one go.
  const rockParts = SCENERY.ready && SCENERY.parts.rock ? SCENERY.parts.rock.parts : null;
  const rockGeo = rockParts ? rockParts[0].geometry : lumpy(0.6, 0.35, 21);
  const rockMat = rockParts ? rockParts[0].material.clone() : mat('#6a645a', { tex: 'stone' }).clone();
  rockMat.color = new THREE.Color('#5c554d'); rockMat.roughness = 0.95; rockMat.envMapIntensity = 0.5;
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, FLIGHT.asteroids + 40);
  rockMesh.frustumCulled = false;
  rel.add(rockMesh);
  const rocks = [];
  for (let i = 0; i < FLIGHT.asteroids + 40; i++) {
    const far = i >= FLIGHT.asteroids, giant = i >= FLIGHT.asteroids + 36, a = giant ? [2.7, 0.5, 4.0, 5.6][i - FLIGHT.asteroids - 36] : Math.random() * TAU, d = giant ? 150 + Math.random() * 70 : 34 + Math.random() * 90, r = giant ? 46 + Math.random() * 26 : far ? 3 + Math.random() * 9 : 1.3 + Math.random() * 2.6; // mood: four mountains beside the way
    rocks.push({ far, x: far ? Math.cos(a) * d : (Math.random() - 0.5) * FLIGHT.tube * 2.4, y: far ? Math.sin(a) * d : (Math.random() - 0.5) * FLIGHT.tube * 1.7, giant, z: 420 + Math.random() * 1500, r, hp: r * 9, q: new THREE.Quaternion().random(), ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), w: giant ? 0.02 : Math.random() * 0.8 });
  }
  // Stardust rings to fly through.
  const rings = [];
  for (let i = 0; i < FLIGHT.rings; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.13, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffd86a' })));
    glow('#ffd86a', 9, 0, 0, 0, g, 0.25);
    g.position.set((Math.random() - 0.5) * FLIGHT.tube * 1.4, (Math.random() - 0.5) * FLIGHT.tube * 0.9, 520 + i * 210);
    rel.add(g); rings.push(g);
  }
  // Shots: one instanced streak of light each.
  const boltMat = new THREE.MeshBasicMaterial({ color: '#ffffff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  boltMat.userData.glow = true;
  const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 6).rotateX(Math.PI / 2), boltMat, 160);
  bolts.frustumCulled = false; bolts.count = 0; bolts.setColorAt(0, new THREE.Color());
  rel.add(bolts);
  // Fire and debris.
  const N = 1400, fx = { n: N, i: 0, p: new Float32Array(N * 3), c: new Float32Array(N * 3), v: new Float32Array(N * 3), k: new Float32Array(N * 4), s: new Float32Array(N) }, fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(fx.p, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fx.c, 3)); fg.setAttribute('size', new THREE.BufferAttribute(fx.s, 1));
  fx.points = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: glowTexture() } },
    vertexShader: 'attribute vec3 color; attribute float size; varying vec3 vC; void main() { vC = color; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(size * 620.0 / max(1.0, -m.z), 150.0); vC *= smoothstep(4.0, 16.0, -m.z); }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main() { gl_FragColor = vec4(vC * texture2D(map, gl_PointCoord).a, 1.0); }' }));
  fx.points.frustumCulled = false; rel.add(fx.points);
  // The heat of entry: a shell of glowing air around the bow.
  const pg = new THREE.SphereGeometry(1, 40, 24, 0, TAU, 0, Math.PI * 0.62).rotateX(Math.PI / 2);
  const plasma = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME, k: { value: 0 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main() { vP = position; vN = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float T, k; varying vec3 vP; varying vec3 vN; varying vec3 vV; ' + HZ_NOISE + ' void main() { float an = atan(vP.y, vP.x), s = n2(vec2(an * 5.0, vP.z * 3.0 + T * 9.0)) * 0.6 + n2(vec2(an * 13.0, vP.z * 7.0 + T * 17.0)) * 0.4; float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6); float a = (0.12 + f) * smoothstep(0.25, 0.8, s + vP.z * 0.25) * smoothstep(-0.4, 0.5, vP.z); vec3 c = mix(vec3(1.0, 0.22, 0.04), vec3(1.0, 0.82, 0.5), a); gl_FragColor = vec4(c * a * 1.9 * k, 1.0); }' }));
  plasma.scale.set(6.2, 2.9, 7.2); plasma.position.z = 0.6; plasma.visible = false; holder.add(plasma);
  return { scene: s, camera: cam, ship: holder, model: ship, flame, streaks, planet, globe, home, rocks, rockMesh, rings, rel, air, air2, clouds, floor, bolts, fx, plasma, sun, blaze, foes: [], shots: [], missiles: [] };
}

// ---------- The trip ----------

const fv = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()), FZ = new THREE.Vector3(0, 0, 1), FQ = new THREE.Quaternion(), FC = new THREE.Color();
// kind 0: spark with drag, 1: fireball that swells
function flightFx(F, x, y, z, color, n, speed, size, life = 0.7) {
  const f = F.fx; FC.set(color);
  for (let j = 0; j < n; j++) {
    const i = f.i = (f.i + 1) % f.n; fv[0].randomDirection().multiplyScalar(speed * (0.25 + Math.random()));
    f.p.set([x, y, z], i * 3); f.v.set([fv[0].x, fv[0].y, fv[0].z], i * 3); f.k.set([life * (0.5 + Math.random() * 0.8), life, size * (0.5 + Math.random()), 0], i * 4); f.k[i * 4 + 1] = f.k[i * 4]; f.c.set([FC.r * 0.8, FC.g * 0.8, FC.b * 0.8], i * 3); f.v[i * 3 + 2] -= 6;
  }
}
function flightBoom(F, x, y, z, k = 1) {
  flightFx(F, x, y, z, '#fff0d0', Math.round(5 * k), 3 * k, 5 * k, 0.3); flightFx(F, x, y, z, '#ff8a2a', Math.round(26 * k), 15 * k, 2.6 * k, 0.8); flightFx(F, x, y, z, '#c03a14', Math.round(16 * k), 8 * k, 4.4 * k, 1.1); flightFx(F, x, y, z, '#ffe0a0', Math.round(34 * k), 42 * k, 0.5, 0.9);
  F.shake = Math.max(F.shake, Math.min(1.6, 0.45 * k * clamp(60 / (z + 20), 0.2, 1))); sfx('boom', Math.min(1, 0.5 * k));
}

// Start the trip; onArrive runs when the ship reaches the planet (or the trip is skipped).
function startFlight(to, onArrive) {
  G.prog.flown = G.prog.flown || [];
  const plan = planFlight(to);
  buildSculpt('fighter');
  if (plan.legs.some(l => l.k === 'frigate')) buildSculpt('frigate');
  prepareBodies(to); if (BODIES['hub_' + to.id]) BODY_QUEUE.unshift('hub_' + to.id); /* R12: Glacius has no hub any more, the Hall is one */
  const F = buildFlightScene(to);
  Object.assign(F, { to, onArrive, ep: plan.ep, owed: plan.owed, loot: [], allies: [], prizes: [], earned: 0, jammers: null, ward: null, rival: null, z: 0, x: 0, y: 0, vx: 0, vy: 0, speed: 40, bumpT: 0, shake: 0, got: 0, kills: 0, t: 0, st: 0, shield: 100, down: 0, fireT: 0, side: 1, mslT: 0, done: false, hitT: 0,
    plan: plan.legs, stage: -1, leg: 'launch', talk: { queue: [], t: 3.4, line: null, age: 0, n: 0, text: '' } });
  G.flight = F; HILL.fill(0); // no hills up here; landing on a world brings its own
  $('flight-log').classList.add('hidden'); $('flight-radio').classList.remove('on'); $('flight-prize').classList.add('hidden');
  if (plan.ride) rideBegins(F); else if (wingFlies(F)) wingBegins(F);
  if (plan.sera) spawnAllies(F, 1, true); // she keeps her word
  AIM.fire = false;
  $('flight-hud').classList.remove('last', 'doom'); $('flight-hud').classList.toggle('ride', !!plan.ride); if (plan.last) openLastFlight(F);
  hideScreen('hud'); G.hush = true; stopMusic(); // above the clouds: a breath of silence first
  setText($('flight-to'), plan.ep ? `Space chapter ${SPACE_STORY.indexOf(plan.ep) + 1} · ${plan.title}` : to.name);
  showScreen('flight-hud');
  nextLeg(F);
  updateFlightHud();
  if (plan.last) aheadCaught(() => G.flight === F, () => cloudWhite(0, 1.5)); // js/ahead.js
  else requestAnimationFrame(() => requestAnimationFrame(() => cloudWhite(0, 1.5))); // out of the cloud
}

function nextLeg(F) {
  F.stage++; F.st = 0; F.verdict = null;
  const L = F.plan[F.stage];
  if (!L) { arriveFlight(); return; }
  F.leg = L.k;
  startLeg(F, L);
  if (L.k === 'approach') setText($('flight-stats'), `Landing on ${F.to.name}`);
  const el = $('flight-stats'); el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh');
}

function spawnFoes(F, n, behind) {
  const g = buildSculpt('fighter').geometry;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(g, sculptMaterial('plate').clone()); m.material.onBeforeCompile = sculptMaterial('plate').onBeforeCompile; m.material.customProgramCacheKey = sculptMaterial('plate').customProgramCacheKey;
    m.scale.setScalar(1.7);
    const fl = glow('#ff7a4a', 3.6, 0, -0.1, -1.7, m, 0.8); jet(m, 0, -0.1, -1.55, 0.2, '#ff5a22').scale.z = 1.7;
    const e = { m, fl, hp: Math.round(58 * dial('hp')), r: 3.4, x: rand(-30, 30), y: behind ? rand(12, 22) : rand(-14, 20), z: behind ? -40 - i * 14 : 330 + i * 26, ph: rand(0, 9), slot: rand(50, 88), t: -i * 0.35, fire: rand(2, 4.5), run: rand(5, 11), vx: 0, vy: 0, hit: 0 };
    F.rel.add(m); F.foes.push(e);
  }
}

const REACTORS = [['aft', 0.68, 0.1, -1.1], ['aft', -0.68, 0.1, -1.1], ['fore', 0, 0.5, 0.35], ['aft', 0, 0.62, -0.5], ['fore', 0, -0.3, 0.9]];
function spawnFrigate(F, L) {
  const big = L.big ? 1.75 : 1, v = makeSculpted('frigate', { scale: 15 * big }), u = v.userData;
  F.rel.add(v);
  const f = F.frigate = { v, u, name: L.name, big, far: L.big ? 165 : 118, t: 0, x: 0, y: 34, z: -130, fire: 3, dead: 0, cores: [] };
  for (const [b, x, y, z] of REACTORS.slice(0, L.cores)) {
    const o = u.bones[b], p = o.position, s = mesh(new THREE.SphereGeometry(0.17 / Math.sqrt(big), 20, 14), new THREE.MeshBasicMaterial({ color: '#ff9a4a' }), x - p.x, y - p.y, z - p.z, o); s.material.userData.glow = true;
    const g = glow('#ff7a2a', 1.4, 0, 0, 0, s, 0.7);
    f.cores.push({ s, g, hp: Math.round(L.hp * dial('hp')), r: 5.5 * Math.sqrt(big), hit: 0, w: new THREE.Vector3() });
  }
  if (L.lock) { f.bubble = new THREE.Mesh(new THREE.SphereGeometry(62, 32, 20), new THREE.MeshBasicMaterial({ color: '#4aa8ff', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); f.bubble.scale.set(1, 0.6, 1); f.bubble.visible = false; F.rel.add(f.bubble); }
  sfx('boss');
}

// Leaving early takes two presses, so nobody loses a flight by accident. The story goes on either way.
function skipFlight() {
  const F = G.flight;
  if (!F) return;
  if (F.board && !F.lights) return; // the board of a race takes Enter itself (js/rattle.js stepBoard): two quick presses must not cost you the race
  if (F.road) { if (F.skipT > 0 && F.lights) rattleSkip(F); else if (F.skipT > 0) endPrism(true); else { F.skipT = 3; sfx('ui'); } return; }
  if (F.skipT > 0 || F.leg === 'approach') { if (F.last) scoreClock(0); arriveFlight(true); return; }
  F.skipT = 3; sfx('ui');
}

function arriveFlight(skipped = false) {
  const F = G.flight;
  if (!F || F.done) return;
  F.done = true; closeHill(F); if (F.beast) rideEnds(F); else if (F.wing) wingEnds(); if (G.hush) G.hush = false; $('flight-choice').classList.add('hidden');
  closeFlight(F, skipped && F.leg !== 'approach');
  hideScreen('flight-hud');
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  // The last cloud opens on the new world.
  cloudWhite(1);
  if (!F.last) setTimeout(() => cloudWhite(0, 1.6), 120); else { scoreClock(0); aheadCaught(() => true, () => cloudWhite(0, 0.9)); }
  G.flight = null;
  const keep = new Set([...Object.values(GEO_CACHE), ...Object.values(SCULPTS).map(s => s.geometry)]);
  if (SCENERY.parts && SCENERY.parts.rock) keep.add(SCENERY.parts.rock.parts[0].geometry);
  F.scene.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.isSkinnedMesh) o.skeleton.dispose();
    if (o.geometry && !o.isSprite && !keep.has(o.geometry)) o.geometry.dispose();
  });
  for (const g of [F.globe, F.home]) { const map = g.material.map || g.material.uniforms.map.value; if (map) map.dispose(); g.material.dispose(); }
  F.scene.clear();
  if (!G.prog.flown.includes(F.to.id)) G.prog.flown.push(F.to.id);
  AIM.fire = false;
  showScreen('hud');
  G.landT = F.last || F.beast ? 0 : 5.2;
  F.onArrive();
}

function hitShip(F, n, x, y) {
  if (F.down > 0 || F.leg === 'approach' || F.verdict) return; if (F.beast) { rideHit(F, x, y); return; }
  F.shield -= n * (0.35 + dial('damage') * 0.85) * (F.falls > 1 ? 0.7 : 1); F.hitT = 0.25; F.calm = 3; F.shake = Math.max(F.shake, 0.7); sfx('hurt', 0.6);
  flightFx(F, F.x + (x - F.x) * 0.3, F.y + (y - F.y) * 0.3, 2, '#7ad0ff', 14, 12, 1.4, 0.4);
  $('flight-hud').classList.remove('bump'); void $('flight-hud').offsetWidth; $('flight-hud').classList.add('bump');
  if (F.shield <= 0) { F.shield = 0; F.down = 3.2; F.falls = (F.falls || 0) + 1; flightBoom(F, F.x, F.y, -1, 0.7); setText($('flight-stats'), 'Shields down. Guns restarting…'); } // a setback, never the end of the trip
}

// The nearest thing in front of the guns: they pull the shots a little towards it.
function flightTarget(F) {
  let best = null, bs = 1e9;
  const wide = Math.sqrt(challenge().aim), see = (o, x, y, z, w) => { if (z < 14 || z > 230) return; const d = Math.hypot(x - F.x - F.vx * 0.12, y - F.y - F.vy * 0.12) / ((9 + z * 0.13) * wide) * w; if (d < 1 && d + z * 0.002 < bs) { bs = d + z * 0.002; best = o; } };
  for (const e of F.foes) if (!e.flee) see(e, e.x, e.y, e.z, 1);
  if (F.frigate && !F.frigate.dead && !F.frigate.locked && F.frigate.t > 2.5) for (const c of F.frigate.cores) if (c.hp > 0) see(c, c.w.x, c.w.y, c.w.z, 0.55);
  if (F.jammers) for (const j of F.jammers) see(j, j.w.x, j.w.y, j.w.z, 0.7);
  if (!best) for (const r of F.rocks) if (!r.far && r.r > 0) see(r, r.x, r.y, r.z, 1.7);
  return best;
}
const posOf = (o, v) => o.w && o.w.isVector3 ? v.copy(o.w) : v.set(o.x, o.y, o.z);

function flightHit(F, o, n) {
  if (o.s && F.frigate && F.frigate.locked && !o.jam) { flightFx(F, ...posOf(o, fv[4]).toArray(), '#7ad0ff', 6, 20, 1.2, 0.3); return; }
  o.hp -= n; o.hit = 0.1;
  const p = posOf(o, fv[4]);
  flightFx(F, p.x, p.y, p.z - (o.r || 2) * 0.7, '#ffd08a', 5, 16, 0.7, 0.35);
  F.mark = 0.12;
  if (o.hp > 0) { sfx('hitMetal', 0.35); return; }
  if (o.rival) return; // she always gets away
  if (o.jam) { F.jammers = F.jammers.filter(j => j !== o); F.rel.remove(o.v); flightBoom(F, p.x, p.y, p.z, 2); dropLoot(F, p.x, p.y, p.z, 25); return; }
  if (o.m) { o.gone = true; F.rel.remove(o.m); o.m.material.dispose(); F.kills++; dropLoot(F, p.x, p.y, p.z, o.ace ? 60 : 9, o.carry); flightBoom(F, p.x, p.y, p.z, o.ace ? 1.6 : 1); }
  else if (o.s) { o.s.visible = false; flightBoom(F, p.x, p.y, p.z, 2); F.frigate.v.userData.jolt = 1; if (F.frigate.cores.every(c => c.hp <= 0)) { F.frigate.dead = 0.001; F.kills++; for (const e of F.foes) e.flee = true; } else dropLoot(F, p.x, p.y, p.z, 20); }
  else { flightFx(F, p.x, p.y, p.z, '#a09080', 26, 14, 1.6, 0.9); sfx('hitStone', 0.7); o.z = -99; }
}

function updateFlight(dt) {
  if (G.flight && G.flight.road) { stepRace(G.flight, dt); return; }
  const F = G.flight;
  if (!F || F.done) return;
  SC_TIME.value += dt; GFX.clock += dt;
  F.t += dt; F.st += dt;
  if (!F.last && G.hush && F.leg === 'launch' && F.st > 4 || !F.last && G.hush && F.leg !== 'launch' && F.leg !== 'quiet' && !F.choice) { G.hush = false; startMusic(); }
  const leg = F.leg, cam = F.camera, launch = leg === 'launch', entry = leg === 'approach', ek = entry ? clamp(F.st / LEG_SECS.approach, 0, 1) : 0;

  // Steering: keys, or the mouse when it moved recently.
  let ax = (held('a', 'arrowleft') ? 1 : 0) - (held('d', 'arrowright') ? 1 : 0);
  let ay = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const still = F.choice && !F.choice.over; F.sceneK = clamp((F.sceneK || 0) + (still ? dt / 1.6 : -dt / 1.6), 0, 1);
  if (still) { ax = clamp((7 - F.x) / 6, -1, 1); ay = clamp((-5 - F.y) / 6, -1, 1); }
  const mouse = !still && performance.now() / 1000 - AIM.lastMove < 3;
  if (mouse && !ax && !ay) {
    const tx = -((AIM.sx / window.innerWidth) * 2 - 1) * FLIGHT.tube * 1.15, ty = -((AIM.sy / window.innerHeight) * 2 - 1) * FLIGHT.tube * 0.85;
    ax = clamp((tx - F.x) / 4, -1, 1); ay = clamp((ty - F.y) / 4, -1, 1);
  }
  if (F.last && (leg === 'break' || leg === 'home' || leg === 'hill' && F.st > 4 || F.goT)) { ax = clamp(-F.x / 6, -1, 1); ay = clamp(-F.y / 6, -1, 1); }
  if (launch && !F.last || ek > 0.3) { ax = clamp(-F.x / 6, -1, 1); ay = clamp(-F.y / 6, -1, 1); }
  F.vx += (ax * 42 - F.vx) * Math.min(1, dt * 4);
  F.vy += (ay * 32 - F.vy) * Math.min(1, dt * 4);
  F.x = clamp(F.x + F.vx * dt, -FLIGHT.tube, FLIGHT.tube);
  F.y = clamp(F.y + F.vy * dt, -FLIGHT.tube * 0.7, FLIGHT.tube * 0.7);
  const boost = held('shift') && !launch, want = launch ? 60 + F.st * 40 : entry ? 230 : still ? 9 : boost ? FLIGHT.boost : FLIGHT.cruise, goal = F.last ? lastSpeed(F) : want;
  F.speed += ((F.bumpT > 0 ? FLIGHT.cruise * 0.45 : goal) - F.speed) * Math.min(1, dt * 2.4);
  F.bumpT -= dt; F.hitT -= dt; F.mark = (F.mark || 0) - dt;
  const mv = F.speed * dt;
  F.z += mv;

  F.ship.position.set(F.x, F.y, 0);
  F.ship.rotation.set(-F.vy * 0.013 + (launch ? -0.55 * (1 - easeIO(clamp(F.st / 5, 0, 1))) : 0) + ek * 0.12, F.vx * 0.006, -F.vx * 0.021 + Math.sin(F.t * 1.3) * 0.02);
  for (const f of F.flame) { const k = clamp((F.speed - 40) / 150, 0.05, 1.3); f.scale.setScalar(1.9 + k * 1.1 + Math.random() * 0.3); f.jet.scale.set(0.27 + k * 0.05, 0.27 + k * 0.05, 1 + k * 5.5 + Math.random() * 0.5); }

  // The worlds and their air.
  const lk = launch ? clamp(F.st / LEG_SECS.launch, 0, 1) : 1, hk = lk * lk;
  F.home.visible = F.z < 1600;
  F.home.position.set(0, -270 - hk * 160 - F.z * 0.16, 40 - hk * 160 - F.z * 0.3);
  F.air.material.uniforms.k.value = 1 - easeIO(clamp(lk * 1.25, 0, 1)); F.air.visible = lk < 1;
  const near = clamp((F.stage + clamp(F.st / legSecs(F.plan[F.stage]), 0, 1)) / F.plan.length, 0, 1); F.near = (F.near || 0) + (near - (F.near || 0)) * Math.min(1, dt * 1.2);
  // On the way in it grows until its edge has left the picture: you land on a world, not on a ball.
  const pd = mix(1500, 560, F.near) - easeIn3(ek) * 270, big = 1 + easeIO(ek) * 2.4;
  F.planet.scale.setScalar(big);
  F.planet.position.set(mix(330, 60, F.near) * (1 - ek), mix(150, 20, F.near) * (1 - ek) - ek * 215 * (0.6 + big * 0.4), pd + (big - 1) * 262);
  F.globe.rotation.y += dt * 0.012;
  for (const c of F.planet.children) if (c.geometry.type === 'RingGeometry') c.visible = ek < 0.05;
  F.air2.material.uniforms.k.value = clamp((ek - 0.45) / 0.55, 0, 1); F.air2.visible = ek > 0.4;
  if (entry && ek > 0.8) cloudWhite(Math.pow(clamp((ek - 0.8) / 0.19, 0, 1), 1.5));
  const fl = launch ? clamp(1.25 - lk * 1.3, 0, 1) : 0;
  for (const c of F.floor) { const u = c.userData; c.visible = fl > 0.01; if (!c.visible) continue; u.z -= mv * 0.9; if (u.z < -70) u.z += 520; c.position.set(u.x, u.y - hk * 210, u.z); c.material.opacity = fl * u.k * clamp((460 - u.z) / 200, 0, 1); }
  F.blaze.intensity += ((F.heart ? 7 * Math.exp(-F.heart.t * 0.8) : 0) - F.blaze.intensity) * Math.min(1, dt * 14);
  const ck = launch ? Math.sin(clamp(lk * 1.25, 0, 1) * Math.PI) : clamp((ek - 0.6) / 0.25, 0, 1);
  for (const c of F.clouds) { const u = c.userData; u.z -= mv * 1.5; if (u.z < -18) { u.z += 280; u.a = Math.random() * TAU; } c.visible = ck > 0.01; c.material.opacity = ck * 0.5 * clamp((280 - u.z) / 90, 0, 1); c.position.set(Math.cos(u.a) * u.r, Math.sin(u.a) * u.r * 0.7, u.z); }
  if (entry && ck > 0) stormDeck(F, ck, dt);
  const pk = ek > 0 ? Math.sin(clamp(ek * 1.15, 0, 1) * Math.PI) : 0; F.plasma.visible = pk > 0.01 && !F.beast; F.plasma.material.uniforms.k.value = pk * (0.85 + Math.random() * 0.3);
  if (pk > 0.2) { F.shake = Math.max(F.shake, pk * 0.55); if (Math.random() < pk) flightFx(F, F.x + rand(-3, 3), F.y + rand(-1, 1), 3, '#ff9a4a', 2, 5, 0.9, 0.4); }

  // Dust.
  const sp = F.streaks.geometry.attributes.position, sa = sp.array, len = 0.6 + Math.max(0, F.speed - 50) * 0.075;
  for (let i = 0; i < sp.count / 2; i++) { let z = sa[i * 6 + 2] - mv * 1.6; if (z < -30) newStreak(sa, i, z += 330); sa[i * 6 + 2] = z; sa[i * 6 + 5] = z - len; }
  sp.needsUpdate = true; F.streaks.material.opacity = clamp(F.speed / 480, 0.08, 0.5) * (launch ? lk : 1);

  // Asteroids drift past; bumping one shakes the ship and slows it down.
  if (!F.last) F.rocks.forEach((r, i) => {
    r.z -= r.giant ? mv * 0.55 : mv;
    if (r.z < (r.giant ? -160 : -40)) { const on = leg === 'foes' || (leg === 'rival' && i % 3 === 0) || (r.far && !entry); r.z = on ? (r.giant ? 1150 : 500) + Math.random() * 260 : 5000; r.hp = r.r * 9; if (!r.far) { r.x = (Math.random() - 0.5) * FLIGHT.tube * 2.4; r.y = (Math.random() - 0.5) * FLIGHT.tube * 1.7; } }
    if (!r.far && r.z < 3 && r.z > -3 && Math.hypot(r.x - F.x, r.y - F.y) < r.r * 1.25 + 1.5) { r.z = -60; F.bumpT = 0.9; flightFx(F, F.x, F.y, 4, '#b0a090', 30, 16, 1.6, 0.8); hitShip(F, 14, r.x, r.y); sfx('hitStone', 0.9); }
    r.q.multiply(FQ.setFromAxisAngle(r.ax, r.w * dt));
    sm1.compose(fv[0].set(r.x, r.y, r.z), r.q, fv[1].setScalar(r.z > 1200 ? 0 : r.r * 1.6));
    F.rockMesh.setMatrixAt(i, sm1);
  });
  F.rockMesh.instanceMatrix.needsUpdate = true;
  for (const g of F.rings) {
    g.rotation.z += dt * 0.8; g.position.z -= mv;
    if (!g.visible || Math.abs(g.position.z) > 3) continue;
    if (Math.hypot(g.position.x - F.x, g.position.y - F.y) < 3.9) { g.visible = false; F.got++; payFlight(F, FLIGHT.ringPay); F.shield = Math.min(100, F.shield + 12); flightFx(F, F.x, F.y, 0, '#ffd86a', 24, 14, 0.9, 0.5); sfx('coin'); }
  }

  if (!F.last) updateDogfight(F, dt, leg);
  updateSpace(F, dt); if (F.beast) viewRide(F, dt); else if (F.wing) viewWing(F, dt);
  if (F.last) stepLastFlight(F, dt);

  // Fire and debris.
  const x = F.fx;
  for (let i = 0; i < x.n; i++) { const k = x.k[i * 4]; if (k <= 0) { x.s[i] = 0; continue; } x.k[i * 4] = k - dt; const l = Math.max(0, (k - dt) / x.k[i * 4 + 1]), d = Math.pow(0.18, dt); for (let a = 0; a < 3; a++) { x.p[i * 3 + a] += x.v[i * 3 + a] * dt; x.v[i * 3 + a] *= d; x.c[i * 3 + a] *= a === 0 ? Math.pow(0.3, dt) : a === 1 ? Math.pow(0.12, dt) : Math.pow(0.04, dt); } x.s[i] = x.k[i * 4 + 2] * (l > 0.8 ? (1 - l) * 5 : l * 1.25); }
  for (const a of ['position', 'color', 'size']) x.points.geometry.attributes[a].needsUpdate = true;

  // Camera: beside the ship at lift-off, then behind it, leaning into turns; it pulls back when you boost.
  F.shake = Math.max(0, F.shake - dt * 2.2);
  const sh = F.shake * F.shake * 0.75, ck2 = launch ? easeIO(clamp(0.55 + F.st / 4, 0, 1)) : 1;
  const ca = mix(0.7, Math.PI, ck2), cr = mix(12.5, 11.5 + (F.speed - FLIGHT.cruise) * 0.014, ck2); // it swings round the ship
  fv[0].set(Math.sin(ca) * cr + F.x * 0.82 * ck2, mix(-1.6, F.y * 0.8 + 2.9, ck2) + Math.sin(ck2 * Math.PI) * 2.4, Math.cos(ca) * cr);
  fv[1].set(F.x * mix(1, 0.62, ck2), F.y * mix(1, 0.62, ck2) + mix(0.5, 1.2, ck2), mix(0, 26, ck2));
  if (F.beast) { const q = F.leg === 'quiet' ? easeIO(clamp(F.st / 5, 0, 1)) * (1 - easeIO(clamp((F.st - 21) / 4, 0, 1))) : 0; fv[0].y += (1.5 + F.y * 0.13) * ck2; fv[0].x += F.x * 0.08 * ck2; fv[1].y += F.y * 0.24 * ck2; fv[1].x += F.x * 0.14 * ck2; fv[0].z += (2.4 - Math.max(0, F.speed - FLIGHT.cruise) * 0.01) * ck2; fv[0].lerp(fv[2].set(F.x + 2.5, F.y + 3.3, -4.4), q); fv[1].lerp(fv[2].set(F.x - 2.2, F.y + 1.3, 9), q); } // near enough to see who sits on him, never out of the picture, and in the quiet right behind your own shoulder
  if (F.sceneK > 0) sceneCamera(F, dt, fv[0], fv[1], bez(F.sceneK));
  if (F.last) lastCamera(F, dt, fv[0], fv[1]);
  cam.position.copy(fv[0]).add(fv[2].set(rand(-sh, sh), rand(-sh, sh), 0));
  cam.up.set(0, 1, 0); cam.lookAt(fv[1]); cam.rotation.z += -F.vx * 0.0045 * ck2;
  const fov = launch ? mix(44, 62, ck2) : 62 + clamp((F.speed - FLIGHT.cruise) / 110, 0, 1) * 17 + ek * 4;
  F.fov = (F.fov || fov) + (fov - (F.fov || fov)) * Math.min(1, dt * 5);
  if (F.hill && F.hill.on) F.fov = F.hillFov;
  if (Math.abs(cam.fov - F.fov) > 0.05) { cam.fov = F.fov; cam.updateProjectionMatrix(); }

  if (updateLeg(F, F.plan[F.stage], dt)) nextLeg(F);
  if (!F.done) updateFlightHud();
}
const easeIn3 = t => t * t * t;

function updateDogfight(F, dt, leg) {
  const guns = F.down <= 0 && !(F.choice && !F.choice.over) && leg !== 'launch' && leg !== 'approach';
  if (F.down > 0) { F.down -= dt; if (F.down <= 0) { F.shield = 70; sfx('bonus', 0.5); } if (Math.random() < 0.4) flightFx(F, F.x + rand(-2, 2), F.y, -2, '#a0a0b0', 1, 3, 2.4, 0.7); }
  F.calm = (F.calm || 0) - dt; if (F.calm <= 0 && F.down <= 0) F.shield = Math.min(100, F.shield + 9 * dt);
  F.lock = guns ? flightTarget(F) : null;
  // Guns.
  F.fireT -= dt; F.mslT -= dt; if (F.beast) rideGuns(F, guns, dt);
  if (guns && !F.beast && (held(' ') || AIM.fire) && F.fireT <= 0) {
    F.fireT = 0.085; F.side = -F.side;
    const o = fv[0].set(F.x + F.side * 2.6, F.y - 0.3, 3), d = fv[1];
    if (F.lock) { posOf(F.lock, d); const T = d.distanceTo(o) / 330; d.x += (F.lock.vx || 0) * T; d.y += (F.lock.vy || 0) * T; } else d.set(F.x + F.vx * 0.5, F.y + F.vy * 0.5, 130);
    d.sub(o).normalize();
    F.shots.push({ x: o.x, y: o.y, z: o.z, vx: d.x * 330, vy: d.y * 330, vz: d.z * 330, t: 0.8, mine: true, n: 9 });
    flightFx(F, o.x, o.y, o.z, '#8ad8ff', 1, 1, 2, 0.08); sfx('laser', 0.3);
  }
  // Missiles: up to four, one for each target.
  if (guns && !F.beast && F.mslT <= 0 && (held('e', 'q', 'f'))) {
    const ts = [...F.foes.filter(e => !e.flee && e.z > 0), ...(F.frigate && !F.frigate.dead && F.frigate.t > 2.5 ? F.frigate.cores.filter(c => c.hp > 0) : [])];
    if (ts.length) { F.mslT = 7; for (let i = 0; i < 4; i++) F.missiles.push({ to: ts[i % ts.length], x: F.x, y: F.y - 0.6, z: 0, vx: (i % 2 ? 1 : -1) * (16 + i * 7), vy: -10 + (i > 1 ? 26 : 0), vz: 18, t: 0 }); sfx('dash'); F.shake = Math.max(F.shake, 0.5); }
  }
  for (const m of F.missiles) {
    m.t += dt; const p = posOf(m.to, fv[0]); if (m.to.gone || m.to.hp <= 0) { m.dead = m.t > 1.2; }
    fv[1].set(p.x - m.x, p.y - m.y, p.z - m.z); const d = fv[1].length(), sp = 40 + m.t * 170, turn = Math.min(1, dt * (1.5 + m.t * 7)); fv[1].multiplyScalar(sp / (d || 1));
    m.vx += (fv[1].x - m.vx) * turn; m.vy += (fv[1].y - m.vy) * turn; m.vz += (fv[1].z - m.vz) * turn; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
    flightFx(F, m.x, m.y, m.z, '#ffc080', 2, 1.4, 1.3, 0.55);
    if (d < 5 + sp * dt) { m.dead = true; if (!m.to.gone && m.to.hp > 0) flightHit(F, m.to, 42); flightBoom(F, m.x, m.y, m.z, 0.7); }
    if (m.t > 4) m.dead = true;
  }
  F.missiles = F.missiles.filter(m => !m.dead);

  // Raiders weave ahead of you, and now and then dive past.
  const care = challenge(), busyGuns = dial('slots') + 1; let firing = 0;
  for (const e of F.foes) {
    if (e.rival) { flyRival(F, e, dt); if (e.fire < 0.9) firing++; }
    else {
    e.t += dt; e.hit -= dt; if (e.t < 0) { e.m.visible = false; continue; } e.m.visible = true;
    e.run -= dt; const dive = e.run < 0; if (e.run < -2.6) { e.run = rand(6, 11); e.z = Math.max(e.z, -50); }
    const tz = e.flee ? 500 : dive ? -45 : e.slot + Math.sin(e.t * 0.7 + e.ph) * 16, tx = dive ? F.x + Math.sin(e.ph * 7) * 9 : Math.sin(e.t * 0.9 + e.ph) * 21 + F.x * 0.35, ty = dive ? F.y + 5 + Math.cos(e.ph * 5) * 5 : Math.cos(e.t * 1.25 + e.ph * 2) * 11 + F.y * 0.35 + 2;
    e.vx += (clamp((tx - e.x) * 1.7, -34, 34) - e.vx) * Math.min(1, dt * 3); e.vy += (clamp((ty - e.y) * 1.7, -28, 28) - e.vy) * Math.min(1, dt * 3);
    e.x += e.vx * dt; e.y += e.vy * dt; e.z += clamp((tz - e.z) * 1.5, -95, 110) * dt;
    e.m.position.set(e.x, e.y, e.z);
    // They fly your way, and swing round to face you when they attack.
    const face = e.fire < 0.9 || dive ? 1 : 0; e.yaw = (e.yaw || 0) + (face * Math.PI - (e.yaw || 0)) * Math.min(1, dt * 5);
    e.m.rotation.set(-e.vy * 0.02, e.yaw, (face ? 1 : -1) * e.vx * 0.032); e.fl.scale.setScalar(3 + Math.random());
    e.m.material.emissive.set(e.hit > 0 ? '#ff9a6a' : '#000000');
    }
    if (e.flee && e.z > 420) { e.gone = true; F.rel.remove(e.m); e.m.material.dispose(); }
    e.fire -= dt / (e.rival ? 1 : tellTime());
    if (e.fire <= 0.05 && e.fire > -0.2 && !e.rival && !(e.burst % 3) && ++firing > busyGuns) e.fire = rand(0.6, 1.4); // only a few may shoot at the same time
    if (e.fire <= 0 && !e.flee && e.z > 26 && !F.verdict) {
      const W = F.ward && F.ward.hp > 0 && e.ph > 3 ? F.ward : null, wild = 2.4 * Math.sqrt(care.aim), T = W ? { x: W.x, y: W.y, z: W.z } : { x: F.x + F.vx * 0.25, y: F.y + F.vy * 0.25, z: 0 };
      e.burst = (e.burst || 0) + 1; e.fire = e.burst % 3 ? 0.16 : rand(2.4, 4.4);
      fv[0].set(T.x + rand(-wild, wild) - e.x, T.y + rand(-wild, wild) * 0.75 - e.y, T.z - e.z).normalize().multiplyScalar(105 / Math.sqrt(tellTime()));
      if (e.rival) e.fire = e.burst % 5 ? 0.13 : rand(1.6, 2.8);
      F.shots.push({ x: e.x, y: e.y, z: e.z - 3, vx: fv[0].x, vy: fv[0].y, vz: fv[0].z, t: 2.6, n: e.ace ? 9 : 7, ward: W, big: e.rival ? 1.3 : 1 }); sfx('elaser', 0.3);
    }
  }
  F.foes = F.foes.filter(e => !e.gone);

  // The frigate slides in over your head, turns its flank to you and opens fire.
  const f = F.frigate;
  if (f) {
    f.t += dt; const k = easeIO(clamp(f.t / 6.5, 0, 1)), u = f.u;
    f.z = mix(-160, f.far, k) + (f.leave ? (f.gone = (f.gone || 0) + dt * 60) : 0); f.y = mix(34, 9, k) + Math.sin(f.t * 0.5) * 1.5; f.x = Math.sin(f.t * 0.22) * 14 * k;
    const v = f.v; v.userData.jolt = (v.userData.jolt || 0) * Math.pow(0.05, dt);
    v.position.set(f.x + rand(-1, 1) * v.userData.jolt, f.y, f.z); v.rotation.set(0.05 + v.userData.jolt * 0.08, k * 0.95 + Math.sin(f.t * 0.17) * 0.25, 0.1 * k);
    v.updateMatrixWorld(true);
    for (const c of f.cores) { c.s.getWorldPosition(c.w).sub(F.rel.position); c.hit -= dt; c.s.material.color.set(c.hit > 0 ? '#ffffff' : f.locked ? '#5a9ad8' : '#ff8a3a'); c.g.scale.setScalar((1.2 + 0.25 * Math.sin(f.t * 6)) * (c.hit > 0 ? 1.6 : 1)); }
    if (f.bubble) { f.bubble.visible = !!f.locked; f.bubble.position.copy(v.position); f.bubble.material.opacity = 0.2 + 0.08 * Math.sin(f.t * 5); }
    if (!f.dead) {
      f.fire -= dt / tellTime();
      if (f.fire <= 0 && f.t > 5 && !f.leave) {
        f.salvo = (f.salvo || 0) + 1; f.fire = f.salvo % 5 ? 0.22 : 2.3;
        fv[1].set(f.salvo % 2 ? 0.36 : -0.36, 0.52, f.salvo % 4 < 2 ? 1.7 : -0.1).applyMatrix4(v.matrixWorld);
        fv[0].set(F.x + F.vx * 0.3 + rand(-5, 5) - fv[1].x, F.y + F.vy * 0.3 + rand(-3, 3) - fv[1].y, -fv[1].z).normalize().multiplyScalar(115);
        F.shots.push({ x: fv[1].x, y: fv[1].y, z: fv[1].z, vx: fv[0].x, vy: fv[0].y, vz: fv[0].z, t: 2, n: 9, big: 1.7 }); sfx('elaser', 0.45);
      }
      if (f.t > 14 && !f.wing) { f.wing = true; spawnFoes(F, 2); }
      if (f.gone > 420) { F.rel.remove(v); F.frigate = null; } // out of time: it slips away
    } else {
      f.dead += dt; if (f.hold) f.dead = Math.min(f.dead, 1.6); f.next = (f.next || 0) - dt;
      if (f.next <= 0 && f.dead < 2.9) { f.next = f.hold ? 0.7 : 0.16; fv[0].set(rand(-0.6, 0.6), rand(-0.3, 0.5), rand(-3, 3)).applyMatrix4(v.matrixWorld); flightBoom(F, fv[0].x, fv[0].y, fv[0].z, rand(0.8, 1.7)); }
      const b = clamp((f.dead - 1.1) / 3, 0, 1); u.bones.aft.rotation.set(-b * 0.35, b * 0.2, b * 0.5); u.bones.fore.rotation.set(b * 0.6, -b * 0.3, -b * 0.6); u.bones.fore.position.z = 0.6 + b * 1.6; v.position.y -= b * b * 26;
      if (f.dead > 2.9 && !f.big) { f.big = true; for (let i = 0; i < 6; i++) { fv[0].set(rand(-0.4, 0.4), 0, i - 2.5).applyMatrix4(v.matrixWorld); flightBoom(F, fv[0].x, fv[0].y, fv[0].z, 3.4); } F.shake = 2; F.white = 1; }
      if (f.dead > 3.5) { F.rel.remove(v); if (f.bubble) F.rel.remove(f.bubble); F.frigate = null; }
    }
  }

  // Shots.
  let n = 0;
  for (const s of F.shots) {
    const oz = s.z; s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.mine) {
      const near = (x, y, z, r) => z > oz - r && z < s.z + r && Math.hypot(x - s.x, y - s.y) < r;
      if (F.jammers) for (const j of F.jammers) if (s.t > 0 && near(j.w.x, j.w.y, j.w.z, j.r)) { s.t = 0; flightHit(F, j, s.n); }
      for (const e of F.foes) if (s.t > 0 && near(e.x, e.y, e.z, e.r)) { s.t = 0; flightHit(F, e, s.n); }
      if (f && !f.dead && s.t > 0) for (const c of f.cores) if (s.t > 0 && c.hp > 0 && near(c.w.x, c.w.y, c.w.z, c.r)) { s.t = 0; flightHit(F, c, s.n); }
      if (s.t > 0) for (const r of F.rocks) if (!r.far && s.t > 0 && r.z < 260 && near(r.x, r.y, r.z, r.r * 1.3)) { s.t = 0; flightHit(F, r, s.n); }
    } else if (s.ward) { const w = s.ward; if (Math.abs(s.x - w.x) < 5.5 && Math.abs(s.y - w.y) < 4 && Math.abs(s.z - w.z) < 13) { s.t = 0; w.hp -= 1.6 * (0.4 + dial('damage')); w.hit = 0.2; flightFx(F, s.x, s.y, s.z, '#ffb070', 8, 14, 1.2, 0.4); } }
    else if (s.z < 2 && oz > -2 && Math.hypot(s.x - F.x, s.y - F.y) < 2.1) { s.t = 0; hitShip(F, s.n, s.x, s.y); }
    if (s.t <= 0 || s.z < -30 || n >= 160) continue;
    FQ.setFromUnitVectors(FZ, fv[0].set(s.vx, s.vy, s.vz).normalize()); const g = (s.big || 1) * (s.mine ? 1 : clamp((s.z + 8) / 9, 0.02, 1)); // one that has passed you is not a red wall in front of the camera
    sm1.compose(fv[1].set(s.x, s.y, s.z), FQ, fv[2].set(g * (s.mine ? 1 : 1.7), g * (s.mine ? 1 : 1.7), s.mine ? 9 : 5)); F.bolts.setMatrixAt(n, sm1); F.bolts.setColorAt(n++, FC.set(s.ally ? '#9af0b0' : s.mine ? '#5ac8ff' : '#ff4a3a'));
  }
  F.shots = F.shots.filter(s => s.t > 0 && s.z > -30);
  F.bolts.count = n; F.bolts.instanceMatrix.needsUpdate = true; F.bolts.instanceColor.needsUpdate = true;
}

function updateFlightHud() {
  const F = G.flight, L = F.plan[F.stage];
  if (F.last) { lastFlightHud(F, L); return; }
  $('flight-hud').classList.toggle('scene', !!F.choice && !F.choice.over);
  $('flight-hud').classList.toggle('quiet', F.leg === 'launch' && F.st < 3.2);
  $('flight-teach').classList.toggle('on', !!F.plan[0].teach && !(F.choice) && (F.leg === 'launch' ? F.st > 5 : F.stage === 1 && F.st < 9));
  const ends = !F.verdict && F.down <= 0 && (L.courier && L.goal ? 'The courier is gone' : { rival: 'Magpie is gone', jammers: 'The road closes', frigate: `The ${L.name} is gone` }[L.k]), left = legSecs(L) - F.st;
  $('flight-clock').classList.toggle('on', !!ends && left > 0);
  if (ends) { $('flight-clock-fill').style.width = `${clamp(left / legSecs(L), 0, 1) * 100}%`; $('flight-clock').classList.toggle('late', left < 20); setText($('flight-clock-text'), left < 30 ? `${ends} in ${Math.ceil(left)} s` : ''); }
  $('flight-fill').style.width = `${F.shield}%`;
  $('flight-fill').classList.toggle('low', F.shield < 35);
  setText($('flight-msl'), F.mslT > 0 ? `Missiles ${Math.ceil(F.mslT)}` : `Missiles ready · ${K('e')}`);
  if (F.leg !== 'approach') setText($('flight-stats'), F.down > 0 ? 'Shields down. Guns restarting…' : F.leg === 'launch' ? `Course for ${F.to.name}` : F.verdict ? (L.goal ? (F.won ? 'Goal reached' : 'They got away') : 'All clear') : F.goalText);
  setText($('flight-count'), F.verdict || F.down > 0 ? '' : goalCount(F, L));
  setText($('flight-gold'), `${G.prog.gold}`); setText($('flight-kills'), `${F.kills}`);
  const pay = $('flight-pay'); pay.classList.toggle('on', F.payShow > 0); if (F.payShow > 0) setText(pay, `+${F.payN}`);
  // One bar for whatever this leg is about: the rival, the ship to protect, or the frigate.
  const f = F.frigate, b = F.leg === 'escort' && F.ward ? [F.ward.name, F.ward.hp / 100, '#8af0b4'] : F.rival && !F.rival.beaten ? ['Magpie', F.rival.hp / F.rival.maxHp, '#ff6f8f'] : f && !f.dead ? [f.locked ? `${f.name} · shielded` : f.name, f.cores.reduce((a, c) => a + Math.max(0, c.hp), 0) / (f.full = f.full || f.cores.reduce((a, c) => a + c.hp, 0)), f.locked ? '#6ab8ff' : '#ffb35c'] : null;
  $('flight-foe').classList.toggle('on', !!b);
  if (b) { setText($('flight-foe-name'), b[0]); const i = $('flight-foe-fill'); i.style.width = `${clamp(b[1], 0, 1) * 100}%`; i.style.background = b[2]; }
  setText($('flight-help'), F.skipT > 0 ? 'Press Enter again to skip this flight' : $('flight-teach').classList.contains('on') ? 'Shift: faster · Enter: skip' : F.beast ? `Mouse or ${['w', 'a', 's', 'd'].map(K).join('')}: steer · Click or Space: breathe fire · Shift: faster · Enter: skip` : `Mouse or ${['w', 'a', 's', 'd'].map(K).join('')}: steer · Click or Space: fire · ${K('e')}: missiles · Shift: boost · Enter: skip`); $('flight-help').classList.toggle('ask', F.skipT > 0); $('flight-help').classList.toggle('gone', !(F.skipT > 0 || F.t < 25 || F.helpTill > F.t || F.down > 0));
}

// Brackets on the target, the gun sight, and arrows for raiders outside the picture.
function drawFlightHud(F) {
  const c = R.octx, W = window.innerWidth, H = window.innerHeight, cam = F.camera;
  c.clearRect(0, 0, W, H);
  if (F.white > 0) { const off = typeof FLASHES !== 'undefined' && !FLASHES.on; /* pause menu, "Lightning flashes: off": no white; between two ages a dark veil hides the change instead */ c.fillStyle = off ? `rgba(6,9,15,${F.last ? Math.min(1, F.white) : 0})` : F.last ? `rgba(236,246,255,${Math.min(1, F.white)})` : `rgba(255,236,210,${F.white * 0.85})`; c.fillRect(0, 0, W, H); F.white -= R.realDt * 1.6; }
  const leg = F.leg; if (F.last || leg === 'launch' || leg === 'approach' || (F.choice && !F.choice.over)) return;
  cam.updateMatrixWorld();
  const at = v => { v.project(cam); return v.z < 1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; };
  const sight = at(fv[3].set(F.x + F.vx * 0.12, F.y + F.vy * 0.12, 120));
  c.lineWidth = 2; c.strokeStyle = F.down > 0 ? 'rgba(255,120,100,0.7)' : 'rgba(210,240,255,0.85)';
  if (sight) { c.beginPath(); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2; c.moveTo(sight[0] + Math.cos(q) * 9, sight[1] + Math.sin(q) * 9); c.lineTo(sight[0] + Math.cos(q) * 17, sight[1] + Math.sin(q) * 17); } c.stroke(); if (F.mark > 0) { c.beginPath(); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2 + 0.785; c.moveTo(sight[0] + Math.cos(q) * 7, sight[1] + Math.sin(q) * 7); c.lineTo(sight[0] + Math.cos(q) * 15, sight[1] + Math.sin(q) * 15); } c.strokeStyle = '#ffd86a'; c.stroke(); } }
  const brackets = (o, r, col) => { const p = at(posOf(o, fv[3])); if (!p) return; const z = o.w && o.w.isVector3 ? o.w.z : o.z, s = clamp(r / (z + 11) * H * 0.95, 10, 70); c.strokeStyle = col; c.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(p[0] + a * s, p[1] + b * s * 0.55); c.lineTo(p[0] + a * s, p[1] + b * s); c.lineTo(p[0] + a * s * 0.55, p[1] + b * s); } c.stroke(); };
  const tag = (o, r, text, col, k) => { const p = at(posOf(o, fv[3])); if (!p) return; const s = clamp(r / (o.z + 11) * H * 0.95, 10, 70); c.font = "600 17px 'Barlow Semi Condensed', sans-serif"; c.textAlign = 'center'; c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(text, p[0] + 1, p[1] - s - 13); c.fillStyle = col; c.fillText(text, p[0], p[1] - s - 14); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(p[0] - 26, p[1] - s - 8, 52, 4); c.fillStyle = col; c.fillRect(p[0] - 26, p[1] - s - 8, 52 * clamp(k, 0, 1), 4); };
  for (const e of F.foes) if (e.t > 0 && e.z > 8) { brackets(e, e.r, e === F.lock ? '#ffd86a' : e.ace ? 'rgba(255,200,80,0.95)' : e.rival ? '#ff6f8f' : 'rgba(255,110,90,0.65)'); if (e.maxHp && e.ace) tag(e, e.r, e.carry ? WEAPONS[e.carry].name : 'Ace', '#ffd86a', e.hp / e.maxHp); }
  if (F.frigate && !F.frigate.dead && F.frigate.t > 2.5) for (const k of F.frigate.cores) if (k.hp > 0) brackets(k, k.r, k === F.lock ? '#ffd86a' : F.frigate.locked ? 'rgba(120,180,230,0.7)' : 'rgba(255,150,90,0.8)');
  if (F.jammers) for (const j of F.jammers) { brackets(j, j.r, j === F.lock ? '#ffd86a' : 'rgba(255,150,90,0.9)'); }
  if (F.ward && F.ward.hp > 0 && F.leg === 'escort') brackets(F.ward, 7, 'rgba(150,240,180,0.7)');
  // Arrows at the edge for anything dangerous you cannot see.
  for (const e of F.foes) {
    if (e.flee || !(e.t > 0)) continue;
    fv[3].set(e.x, e.y, e.z).applyMatrix4(cam.matrixWorldInverse); const behind = fv[3].z > 0; fv[3].set(e.x, e.y, e.z).project(cam); let px = fv[3].x, py = fv[3].y;
    if (behind) { px = -px; py = -py; } else if (Math.abs(px) < 1 && Math.abs(py) < 1) continue;
    const a = Math.atan2(-py, px), rx = Math.cos(a) * (W / 2 - 46) + W / 2, ry = Math.sin(a) * (H / 2 - 92) + H / 2;
    c.save(); c.translate(rx, ry); c.rotate(a); c.fillStyle = e.rival ? '#ff6f8f' : e.ace ? '#ffd86a' : 'rgba(255,120,95,0.9)'; c.beginPath(); c.moveTo(15, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.fill(); c.restore();
  }
}

function renderFlight() {
  const F = G.flight;
  if (!F) return;
  const c = F.camera;
  if (c.aspect !== window.innerWidth / window.innerHeight) { c.aspect = window.innerWidth / window.innerHeight; c.updateProjectionMatrix(); }
  // Same picture pipeline as the ground (bloom, sun shafts, grade), pointed at space for a moment.
  const S = R.scene, C = R.camera, sd = R.skyUniforms.sunDir.value, old = sd.clone();
  R.scene = F.scene; R.camera = c; sd.copy(F.sun.position).normalize();
  try { c.updateMatrixWorld(); renderScene(); } finally { R.scene = S; R.camera = C; sd.copy(old); }
  if (!F.road) drawFlightHud(F); else R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
}
