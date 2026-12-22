// Flying between planets, at the controls of the Lumen: lift-off through the clouds, an asteroid belt with raiders
// in it, a Syndicate frigate, and the burning fall into the next sky. Worlds you know are a shorter trip.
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

function planetTexture(planet) {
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

function buildFlightScene(to) {
  const s = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 4000);
  s.add(new THREE.HemisphereLight('#a8c8ff', '#4a3a60', 1.1));
  s.environment = R.scene.environment;
  const sun = new THREE.DirectionalLight('#fff0dc', 1.7);
  sun.position.set(-300, 240, 420);
  s.add(sun);
  const L = lookOf(to);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color(L.day.top) }, b: { value: new THREE.Color(L.dusk) } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // Two clouds of gas, coloured like the sky and the sunset of the world ahead, cut by dark dust, with fixed stars.
    fragmentShader: `uniform vec3 a, b; varying vec3 vD;
      float h(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float fbm(vec3 p) { float v = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { v += n(p) * w; p = p * 2.03 + 1.7; w *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vD);
        float w = fbm(d * 2.2 + 3.0), g = smoothstep(0.42, 0.8, fbm(d * 2.6 + w * 1.6)), g2 = smoothstep(0.45, 0.85, fbm(d * 3.4 - w * 1.3 + 9.0));
        float dust = smoothstep(0.35, 0.7, fbm(d * 6.0 + w * 2.0 + 20.0));
        vec3 c = vec3(0.006, 0.009, 0.02) + (a * g * 0.75 + b * g2 * g * 1.1 + b * g2 * 0.16) * mix(0.35, 1.0, dust);
        vec3 q = d * 170.0, id = floor(q); float r = h(id), s = step(0.985, r) * smoothstep(0.42, 0.0, length(fract(q) - 0.5));
        c += vec3(0.9, 0.95, 1.0) * s * (0.4 + 1.6 * fract(r * 991.0));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
  s.add(sky);

  // Dust streaking past: the faster you go, the longer the lines.
  const n = 420, pos = new Float32Array(n * 6), sg = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) newStreak(pos, i, Math.random() * 320 - 30);
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const streaks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: '#a8c8e8', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  streaks.frustumCulled = false;

  // The destination, with a glowing atmosphere, slightly off the flight line.
  const planet = new THREE.Group();
  const globe = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 32), new THREE.MeshStandardMaterial({ map: planetTexture(to), roughness: 0.9 }));
  planet.add(globe);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(275, 48, 32), new THREE.MeshBasicMaterial({ color: to.sky.top, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
  planet.add(atmo);
  for (const b of to.sky.bodies || []) if (b.ring) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(330, 430, 64), new THREE.MeshBasicMaterial({ color: b.ring, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = Math.PI / 2.3;
    planet.add(ring);
    break;
  }
  const rel = new THREE.Group();
  s.add(rel);
  rel.add(streaks, planet);
  // The world you leave falls away behind and below.
  const home = new THREE.Mesh(globe.geometry, new THREE.MeshStandardMaterial({ map: planetTexture(G.planet), roughness: 0.9 }));
  rel.add(home);
  const air = airDome(lookOf(G.planet), rel), air2 = airDome(L, rel);
  const cloudTex = glowTexture(), clouds = [];
  for (let i = 0; i < 26; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: new THREE.Color('#ffffff').lerp(new THREE.Color(L.day.horizon), 0.25), transparent: true, opacity: 0, depthWrite: false })); c.userData = { a: Math.random() * TAU, r: 5 + Math.random() * 40, z: Math.random() * 260 }; c.scale.setScalar(26 + Math.random() * 34); rel.add(c); clouds.push(c); }

  // The Lumen, without its landing pad.
  const shipRoot = makeShipModel(true);
  const ship = shipRoot.userData.ship;
  shipRoot.remove(ship);
  ship.position.set(0, 0, 0);
  ship.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height === 1.1) o.visible = false; }); // legs up
  const flame = [];
  for (const side of [-1, 1]) {
    const f = glow('#7ac8ff', 2.4, side * 0.95, 0, -3.5, ship, 0.9);
    flame.push(f);
  }
  const holder = new THREE.Group();
  holder.add(ship);
  rel.add(holder);

  // Asteroids: the scanned rocks when they are loaded, drawn in one go.
  const rockParts = SCENERY.ready && SCENERY.parts.rock ? SCENERY.parts.rock.parts : null;
  const rockGeo = rockParts ? rockParts[0].geometry : lumpy(0.6, 0.35, 21);
  const rockMat = rockParts ? rockParts[0].material.clone() : mat('#6a645a', { tex: 'stone' }).clone();
  rockMat.color = new THREE.Color('#8a8070');
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, FLIGHT.asteroids + 40);
  rockMesh.frustumCulled = false;
  rel.add(rockMesh);
  const rocks = [];
  for (let i = 0; i < FLIGHT.asteroids + 40; i++) {
    const far = i >= FLIGHT.asteroids, a = Math.random() * TAU, d = 34 + Math.random() * 90, r = far ? 3 + Math.random() * 9 : 1.3 + Math.random() * 2.6;
    rocks.push({ far, x: far ? Math.cos(a) * d : (Math.random() - 0.5) * FLIGHT.tube * 2.4, y: far ? Math.sin(a) * d : (Math.random() - 0.5) * FLIGHT.tube * 1.7, z: 420 + Math.random() * 1500, r, hp: r * 9, q: new THREE.Quaternion().random(), ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), w: Math.random() * 0.8 });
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
  return { scene: s, camera: cam, ship: holder, model: ship, flame, streaks, planet, globe, home, rocks, rockMesh, rings, rel, air, air2, clouds, bolts, fx, plasma, sun, foes: [], shots: [], missiles: [] };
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
  const known = (G.prog.flown = G.prog.flown || []).includes(to.id);
  for (const b of ['fighter', 'frigate']) if (b === 'fighter' || !known) buildSculpt(b);
  prepareBodies(to); BODY_QUEUE.unshift('hub_' + to.id);
  const F = buildFlightScene(to);
  Object.assign(F, { to, onArrive, known, z: 0, x: 0, y: 0, vx: 0, vy: 0, speed: 40, bumpT: 0, shake: 0, got: 0, kills: 0, t: 0, st: 0, shield: 100, down: 0, fireT: 0, side: 1, mslT: 0, done: false, hitT: 0,
    plan: known ? ['launch', 'belt', 'approach'] : ['launch', 'belt', 'raid', 'frigate', 'approach'], stage: -1 });
  G.flight = F;
  AIM.fire = false;
  hideScreen('hud');
  setText($('flight-to'), to.name);
  showScreen('flight-hud');
  nextLeg(F);
  updateFlightHud();
}

const LEGS = {
  launch: { secs: 5.2, text: 'Leaving the atmosphere' },
  belt: { secs: 24, text: 'Raiders in the asteroid belt', start: F => { spawnFoes(F, F.known ? 3 : 4); } },
  raid: { secs: 26, text: 'Second wave, behind you', start: F => { spawnFoes(F, 6, true); sfx('roar', 0.4); } },
  frigate: { secs: 55, text: 'Syndicate frigate: break its three reactors', start: F => { spawnFrigate(F); } },
  approach: { secs: 6.4, text: 'Entering the atmosphere', start: F => { for (const e of F.foes) e.flee = true; } },
};
function nextLeg(F) {
  F.stage++; F.st = 0;
  const L = LEGS[F.plan[F.stage]];
  if (!L) { arriveFlight(); return; }
  if (L.start) L.start(F);
  setText($('flight-stats'), L.text);
  const el = $('flight-stats'); el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh');
}

function spawnFoes(F, n, behind) {
  const g = buildSculpt('fighter').geometry;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(g, sculptMaterial('plate').clone()); m.material.onBeforeCompile = sculptMaterial('plate').onBeforeCompile; m.material.customProgramCacheKey = sculptMaterial('plate').customProgramCacheKey;
    m.scale.setScalar(1.7);
    const fl = glow('#ff7a4a', 3.6, 0, -0.1, -1.7, m, 0.8);
    const e = { m, fl, hp: 34, r: 3.4, x: rand(-30, 30), y: behind ? rand(12, 22) : rand(-14, 20), z: behind ? -40 - i * 14 : 330 + i * 26, ph: rand(0, 9), slot: rand(50, 88), t: -i * 0.35, fire: rand(2, 4.5), run: rand(5, 11), vx: 0, vy: 0, hit: 0 };
    F.rel.add(m); F.foes.push(e);
  }
}

function spawnFrigate(F) {
  const v = makeSculpted('frigate', { scale: 15 }), u = v.userData;
  F.rel.add(v);
  const f = F.frigate = { v, u, t: 0, x: 0, y: 34, z: -130, fire: 3, dead: 0, cores: [] };
  for (const [b, x, y, z] of [['aft', 0.68, 0.1, -1.1], ['aft', -0.68, 0.1, -1.1], ['fore', 0, 0.5, 0.35]]) {
    const o = u.bones[b], p = o.position, s = mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff9a4a' }), x - p.x, y - p.y, z - p.z, o); s.material.userData.glow = true;
    const g = glow('#ff7a2a', 1.4, 0, 0, 0, s, 0.7);
    f.cores.push({ s, g, hp: 210, r: 5.5, hit: 0, w: new THREE.Vector3() });
  }
  sfx('boss');
}

function skipFlight() { if (G.flight) arriveFlight(); }

function arriveFlight() {
  const F = G.flight;
  if (!F || F.done) return;
  F.done = true;
  hideScreen('flight-hud');
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  // A bright flash, the new world appears behind it.
  const el = $('warp');
  setText($('warp-text'), F.to.name);
  el.classList.remove('hidden', 'in', 'out');
  void el.offsetWidth;
  el.classList.add('out');
  setTimeout(() => el.classList.add('hidden'), 900);
  G.flight = null;
  const keep = new Set([...Object.values(GEO_CACHE), ...Object.values(SCULPTS).map(s => s.geometry)]);
  if (SCENERY.parts && SCENERY.parts.rock) keep.add(SCENERY.parts.rock.parts[0].geometry);
  F.scene.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.isSkinnedMesh) o.skeleton.dispose();
    if (o.geometry && !o.isSprite && !keep.has(o.geometry)) o.geometry.dispose();
  });
  for (const g of [F.globe, F.home]) { g.material.map.dispose(); g.material.dispose(); }
  F.scene.clear();
  if (!G.prog.flown.includes(F.to.id)) G.prog.flown.push(F.to.id);
  AIM.fire = false;
  showScreen('hud');
  G.landT = 5.2;
  F.onArrive();
  const pay = F.got * FLIGHT.ringPay + F.kills * 6 + (F.bounty || 0);
  if (pay) toast(`Flight pay: +${pay} ◈`, '#ffd86a');
}

function hitShip(F, n, x, y) {
  if (F.down > 0 || F.plan[F.stage] === 'approach') return;
  F.shield -= n; F.hitT = 0.25; F.calm = 3; F.shake = Math.max(F.shake, 0.7); sfx('hurt', 0.6);
  flightFx(F, F.x + (x - F.x) * 0.3, F.y + (y - F.y) * 0.3, 2, '#7ad0ff', 14, 12, 1.4, 0.4);
  $('flight-hud').classList.remove('bump'); void $('flight-hud').offsetWidth; $('flight-hud').classList.add('bump');
  if (F.shield <= 0) { F.shield = 0; F.down = 3.2; flightBoom(F, F.x, F.y, -1, 0.7); setText($('flight-stats'), 'Shields down. Guns restarting…'); } // a setback, never the end of the trip
}

// The nearest thing in front of the guns: they pull the shots a little towards it.
function flightTarget(F) {
  let best = null, bs = 1e9;
  const see = (o, x, y, z, w) => { if (z < 14 || z > 230) return; const d = Math.hypot(x - F.x - F.vx * 0.12, y - F.y - F.vy * 0.12) / (9 + z * 0.13) * w; if (d < 1 && d + z * 0.002 < bs) { bs = d + z * 0.002; best = o; } };
  for (const e of F.foes) if (!e.flee) see(e, e.x, e.y, e.z, 1);
  if (F.frigate && !F.frigate.dead && F.frigate.t > 2.5) for (const c of F.frigate.cores) if (c.hp > 0) see(c, c.w.x, c.w.y, c.w.z, 0.55);
  if (!best) for (const r of F.rocks) if (!r.far && r.r > 0) see(r, r.x, r.y, r.z, 1.7);
  return best;
}
const posOf = (o, v) => o.w && o.w.isVector3 ? v.copy(o.w) : v.set(o.x, o.y, o.z);

function flightHit(F, o, n) {
  o.hp -= n; o.hit = 0.1;
  const p = posOf(o, fv[4]);
  flightFx(F, p.x, p.y, p.z - (o.r || 2) * 0.7, '#ffd08a', 5, 16, 0.7, 0.35);
  F.mark = 0.12;
  if (o.hp > 0) { sfx('hitMetal', 0.35); return; }
  if (o.m) { o.gone = true; F.rel.remove(o.m); o.m.material.dispose(); F.kills++; G.prog.gold += 6; flightBoom(F, p.x, p.y, p.z, 1); }
  else if (o.s) { o.s.visible = false; flightBoom(F, p.x, p.y, p.z, 2); F.frigate.v.userData.jolt = 1; if (F.frigate.cores.every(c => c.hp <= 0)) { F.frigate.dead = 0.001; F.bounty = 80; G.prog.gold += 80; for (const e of F.foes) e.flee = true; setText($('flight-stats'), 'Frigate destroyed'); } }
  else { flightFx(F, p.x, p.y, p.z, '#a09080', 26, 14, 1.6, 0.9); sfx('hitStone', 0.7); o.z = -99; }
}

function updateFlight(dt) {
  const F = G.flight;
  if (!F || F.done) return;
  SC_TIME.value += dt; GFX.clock += dt;
  F.t += dt; F.st += dt;
  const leg = F.plan[F.stage], cam = F.camera, launch = leg === 'launch', entry = leg === 'approach', ek = entry ? clamp(F.st / LEGS.approach.secs, 0, 1) : 0;

  // Steering: keys, or the mouse when it moved recently.
  let ax = (held('a', 'arrowleft') ? 1 : 0) - (held('d', 'arrowright') ? 1 : 0);
  let ay = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const mouse = performance.now() / 1000 - AIM.lastMove < 3;
  if (mouse && !ax && !ay) {
    const tx = -((AIM.sx / window.innerWidth) * 2 - 1) * FLIGHT.tube * 1.15, ty = -((AIM.sy / window.innerHeight) * 2 - 1) * FLIGHT.tube * 0.85;
    ax = clamp((tx - F.x) / 4, -1, 1); ay = clamp((ty - F.y) / 4, -1, 1);
  }
  if (launch || ek > 0.3) { ax = clamp(-F.x / 6, -1, 1); ay = clamp(-F.y / 6, -1, 1); }
  F.vx += (ax * 42 - F.vx) * Math.min(1, dt * 4);
  F.vy += (ay * 32 - F.vy) * Math.min(1, dt * 4);
  F.x = clamp(F.x + F.vx * dt, -FLIGHT.tube, FLIGHT.tube);
  F.y = clamp(F.y + F.vy * dt, -FLIGHT.tube * 0.7, FLIGHT.tube * 0.7);
  const boost = held('shift') && !launch, want = launch ? 60 + F.st * 40 : entry ? 230 : boost ? FLIGHT.boost : FLIGHT.cruise;
  F.speed += ((F.bumpT > 0 ? FLIGHT.cruise * 0.45 : want) - F.speed) * Math.min(1, dt * 2.4);
  F.bumpT -= dt; F.hitT -= dt; F.mark = (F.mark || 0) - dt;
  const mv = F.speed * dt;
  F.z += mv;

  F.ship.position.set(F.x, F.y, 0);
  F.ship.rotation.set(-F.vy * 0.013 + (launch ? -0.55 * (1 - easeIO(clamp(F.st / 5, 0, 1))) : 0) + ek * 0.12, F.vx * 0.006, -F.vx * 0.021 + Math.sin(F.t * 1.3) * 0.02);
  for (const f of F.flame) f.scale.setScalar(1.7 + (F.speed - 60) / 48 + Math.random() * 0.5);

  // The worlds and their air.
  const lk = launch ? clamp(F.st / LEGS.launch.secs, 0, 1) : 1, hk = lk * lk;
  F.home.visible = F.z < 1600;
  F.home.position.set(0, -270 - hk * 160 - F.z * 0.16, 40 - hk * 160 - F.z * 0.3);
  F.air.material.uniforms.k.value = 1 - easeIO(clamp(lk * 1.25, 0, 1)); F.air.visible = lk < 1;
  F.trip = (F.trip || 0) + dt / F.plan.reduce((a, n) => a + LEGS[n].secs, 0);
  const near = clamp((F.stage + clamp(F.st / LEGS[leg].secs, 0, 1)) / F.plan.length, 0, 1); F.near = (F.near || 0) + (near - (F.near || 0)) * Math.min(1, dt * 1.2);
  const pd = mix(1500, 560, F.near) - easeIn3(ek) * 270;
  F.planet.position.set(mix(330, 60, F.near) * (1 - ek), mix(150, 20, F.near) * (1 - ek) - ek * 215, pd);
  F.globe.rotation.y += dt * 0.012;
  for (const c of F.planet.children) if (c.geometry.type === 'RingGeometry') c.visible = ek < 0.05;
  F.air2.material.uniforms.k.value = clamp((ek - 0.45) / 0.55, 0, 1); F.air2.visible = ek > 0.4;
  const ck = launch ? Math.sin(clamp(lk * 1.25, 0, 1) * Math.PI) : clamp((ek - 0.6) / 0.25, 0, 1);
  for (const c of F.clouds) { const u = c.userData; u.z -= mv * 1.5; if (u.z < -18) { u.z += 280; u.a = Math.random() * TAU; } c.visible = ck > 0.01; c.material.opacity = ck * 0.5 * clamp((280 - u.z) / 90, 0, 1); c.position.set(Math.cos(u.a) * u.r, Math.sin(u.a) * u.r * 0.7, u.z); }
  const pk = ek > 0 ? Math.sin(clamp(ek * 1.15, 0, 1) * Math.PI) : 0; F.plasma.visible = pk > 0.01; F.plasma.material.uniforms.k.value = pk * (0.85 + Math.random() * 0.3);
  if (pk > 0.2) { F.shake = Math.max(F.shake, pk * 0.55); if (Math.random() < pk) flightFx(F, F.x + rand(-3, 3), F.y + rand(-1, 1), 3, '#ff9a4a', 2, 5, 0.9, 0.4); }

  // Dust.
  const sp = F.streaks.geometry.attributes.position, sa = sp.array, len = 0.6 + Math.max(0, F.speed - 50) * 0.075;
  for (let i = 0; i < sp.count / 2; i++) { let z = sa[i * 6 + 2] - mv * 1.6; if (z < -30) newStreak(sa, i, z += 330); sa[i * 6 + 2] = z; sa[i * 6 + 5] = z - len; }
  sp.needsUpdate = true; F.streaks.material.opacity = clamp(F.speed / 480, 0.08, 0.5) * (launch ? lk : 1);

  // Asteroids drift past; bumping one shakes the ship and slows it down.
  F.rocks.forEach((r, i) => {
    r.z -= mv;
    if (r.z < -40) { const on = leg === 'belt' || (leg === 'raid' && i % 3 === 0) || (r.far && !entry); r.z = on ? 500 + Math.random() * 260 : 5000; r.hp = r.r * 9; if (!r.far) { r.x = (Math.random() - 0.5) * FLIGHT.tube * 2.4; r.y = (Math.random() - 0.5) * FLIGHT.tube * 1.7; } }
    if (!r.far && r.z < 3 && r.z > -3 && Math.hypot(r.x - F.x, r.y - F.y) < r.r * 1.25 + 1.5) { r.z = -60; F.bumpT = 0.9; flightFx(F, F.x, F.y, 4, '#b0a090', 30, 16, 1.6, 0.8); hitShip(F, 14, r.x, r.y); sfx('hitStone', 0.9); }
    r.q.multiply(FQ.setFromAxisAngle(r.ax, r.w * dt));
    sm1.compose(fv[0].set(r.x, r.y, r.z), r.q, fv[1].setScalar(r.z > 1200 ? 0 : r.r * 1.6));
    F.rockMesh.setMatrixAt(i, sm1);
  });
  F.rockMesh.instanceMatrix.needsUpdate = true;
  for (const g of F.rings) {
    g.rotation.z += dt * 0.8; g.position.z -= mv;
    if (!g.visible || Math.abs(g.position.z) > 3) continue;
    if (Math.hypot(g.position.x - F.x, g.position.y - F.y) < 3.9) { g.visible = false; F.got++; G.prog.gold += FLIGHT.ringPay; F.shield = Math.min(100, F.shield + 12); flightFx(F, F.x, F.y, 0, '#ffd86a', 24, 14, 0.9, 0.5); sfx('coin'); }
  }

  updateDogfight(F, dt, leg);

  // Fire and debris.
  const x = F.fx;
  for (let i = 0; i < x.n; i++) { const k = x.k[i * 4]; if (k <= 0) { x.s[i] = 0; continue; } x.k[i * 4] = k - dt; const l = Math.max(0, (k - dt) / x.k[i * 4 + 1]), d = Math.pow(0.18, dt); for (let a = 0; a < 3; a++) { x.p[i * 3 + a] += x.v[i * 3 + a] * dt; x.v[i * 3 + a] *= d; x.c[i * 3 + a] *= a === 0 ? Math.pow(0.3, dt) : a === 1 ? Math.pow(0.12, dt) : Math.pow(0.04, dt); } x.s[i] = x.k[i * 4 + 2] * (l > 0.8 ? (1 - l) * 5 : l * 1.25); }
  for (const a of ['position', 'color', 'size']) x.points.geometry.attributes[a].needsUpdate = true;

  // Camera: beside the ship at lift-off, then behind it, leaning into turns; it pulls back when you boost.
  F.shake = Math.max(0, F.shake - dt * 2.2);
  const sh = F.shake * F.shake * 0.75, ck2 = launch ? easeIO(clamp((F.st - 1.7) / 2.8, 0, 1)) : 1;
  const ca = mix(0.7, Math.PI, ck2), cr = mix(12.5, 11.5 + (F.speed - FLIGHT.cruise) * 0.014, ck2); // it swings round the ship
  fv[0].set(Math.sin(ca) * cr + F.x * 0.82 * ck2, mix(-1.6, F.y * 0.8 + 2.9, ck2) + Math.sin(ck2 * Math.PI) * 2.4, Math.cos(ca) * cr);
  fv[1].set(F.x * mix(1, 0.62, ck2), F.y * mix(1, 0.62, ck2) + mix(0.5, 1.2, ck2), mix(0, 26, ck2));
  cam.position.copy(fv[0]).add(fv[2].set(rand(-sh, sh), rand(-sh, sh), 0));
  cam.up.set(0, 1, 0); cam.lookAt(fv[1]); cam.rotation.z += -F.vx * 0.0045 * ck2;
  const fov = launch ? mix(44, 62, ck2) : 62 + clamp((F.speed - FLIGHT.cruise) / 110, 0, 1) * 17 + ek * 4;
  F.fov = (F.fov || fov) + (fov - (F.fov || fov)) * Math.min(1, dt * 5);
  if (Math.abs(cam.fov - F.fov) > 0.05) { cam.fov = F.fov; cam.updateProjectionMatrix(); }

  const busy = F.foes.length || F.frigate;
  if (F.st > LEGS[leg].secs || (!busy && leg !== 'launch' && leg !== 'approach' && F.st > (F.known ? 9 : 6))) nextLeg(F);
  if (!F.done) updateFlightHud();
}
const easeIn3 = t => t * t * t;

function updateDogfight(F, dt, leg) {
  const guns = F.down <= 0 && leg !== 'launch' && leg !== 'approach';
  if (F.down > 0) { F.down -= dt; if (F.down <= 0) { F.shield = 65; setText($('flight-stats'), LEGS[leg].text); sfx('bonus', 0.5); } if (Math.random() < 0.4) flightFx(F, F.x + rand(-2, 2), F.y, -2, '#a0a0b0', 1, 3, 2.4, 0.7); }
  F.calm = (F.calm || 0) - dt; if (F.calm <= 0 && F.down <= 0) F.shield = Math.min(100, F.shield + 9 * dt);
  F.lock = guns ? flightTarget(F) : null;
  // Guns.
  F.fireT -= dt; F.mslT -= dt;
  if (guns && (held(' ') || AIM.fire) && F.fireT <= 0) {
    F.fireT = 0.085; F.side = -F.side;
    const o = fv[0].set(F.x + F.side * 2.6, F.y - 0.3, 3), d = fv[1];
    if (F.lock) { posOf(F.lock, d); const T = d.distanceTo(o) / 330; d.x += (F.lock.vx || 0) * T; d.y += (F.lock.vy || 0) * T; } else d.set(F.x + F.vx * 0.5, F.y + F.vy * 0.5, 130);
    d.sub(o).normalize();
    F.shots.push({ x: o.x, y: o.y, z: o.z, vx: d.x * 330, vy: d.y * 330, vz: d.z * 330, t: 0.8, mine: true, n: 9 });
    flightFx(F, o.x, o.y, o.z, '#8ad8ff', 1, 1, 2, 0.08); sfx('laser', 0.3);
  }
  // Missiles: up to four, one for each target.
  if (guns && F.mslT <= 0 && (held('e', 'q', 'f'))) {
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
  for (const e of F.foes) {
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
    if (e.flee && e.z > 420) { e.gone = true; F.rel.remove(e.m); e.m.material.dispose(); }
    e.fire -= dt;
    if (e.fire <= 0 && !e.flee && e.z > 26) {
      e.burst = (e.burst || 0) + 1; e.fire = e.burst % 3 ? 0.16 : rand(2.4, 4.4);
      fv[0].set(F.x + F.vx * 0.25 + rand(-2.4, 2.4) - e.x, F.y + F.vy * 0.25 + rand(-1.8, 1.8) - e.y, -e.z).normalize().multiplyScalar(105);
      F.shots.push({ x: e.x, y: e.y, z: e.z - 3, vx: fv[0].x, vy: fv[0].y, vz: fv[0].z, t: 2, n: 7 }); sfx('elaser', 0.3);
    }
  }
  F.foes = F.foes.filter(e => !e.gone);

  // The frigate slides in over your head, turns its flank to you and opens fire.
  const f = F.frigate;
  if (f) {
    f.t += dt; const k = easeIO(clamp(f.t / 6.5, 0, 1)), u = f.u;
    f.z = mix(-130, 118, k); f.y = mix(34, 9, k) + Math.sin(f.t * 0.5) * 1.5; f.x = Math.sin(f.t * 0.22) * 14 * k;
    const v = f.v; v.userData.jolt = (v.userData.jolt || 0) * Math.pow(0.05, dt);
    v.position.set(f.x + rand(-1, 1) * v.userData.jolt, f.y, f.z); v.rotation.set(0.05 + v.userData.jolt * 0.08, k * 0.95 + Math.sin(f.t * 0.17) * 0.25, 0.1 * k);
    v.updateMatrixWorld(true);
    for (const c of f.cores) { c.s.getWorldPosition(c.w).sub(F.rel.position); c.hit -= dt; c.s.material.color.set(c.hit > 0 ? '#ffffff' : '#ff8a3a'); c.g.scale.setScalar((1.2 + 0.25 * Math.sin(f.t * 6)) * (c.hit > 0 ? 1.6 : 1)); }
    if (!f.dead) {
      f.fire -= dt;
      if (f.fire <= 0 && f.t > 5) {
        f.salvo = (f.salvo || 0) + 1; f.fire = f.salvo % 5 ? 0.22 : 2.3;
        fv[1].set(f.salvo % 2 ? 0.36 : -0.36, 0.52, f.salvo % 4 < 2 ? 1.7 : -0.1).applyMatrix4(v.matrixWorld);
        fv[0].set(F.x + F.vx * 0.3 + rand(-5, 5) - fv[1].x, F.y + F.vy * 0.3 + rand(-3, 3) - fv[1].y, -fv[1].z).normalize().multiplyScalar(115);
        F.shots.push({ x: fv[1].x, y: fv[1].y, z: fv[1].z, vx: fv[0].x, vy: fv[0].y, vz: fv[0].z, t: 2, n: 9, big: 1.7 }); sfx('elaser', 0.45);
      }
      if (f.t > 14 && !f.wing) { f.wing = true; spawnFoes(F, 2); }
      if (F.st > LEGS.frigate.secs - 3) { f.dead = 0; f.t += dt * 3; } // out of time: it slips away
      if (F.st > LEGS.frigate.secs - 0.1) { F.rel.remove(v); F.frigate = null; }
    } else {
      f.dead += dt; f.next = (f.next || 0) - dt;
      if (f.next <= 0 && f.dead < 2.9) { f.next = 0.16; fv[0].set(rand(-0.6, 0.6), rand(-0.3, 0.5), rand(-3, 3)).applyMatrix4(v.matrixWorld); flightBoom(F, fv[0].x, fv[0].y, fv[0].z, rand(0.8, 1.7)); }
      const b = clamp((f.dead - 1.1) / 3, 0, 1); u.bones.aft.rotation.set(-b * 0.35, b * 0.2, b * 0.5); u.bones.fore.rotation.set(b * 0.6, -b * 0.3, -b * 0.6); u.bones.fore.position.z = 0.6 + b * 1.6; v.position.y -= b * b * 26;
      if (f.dead > 2.9 && !f.big) { f.big = true; for (let i = 0; i < 6; i++) { fv[0].set(rand(-0.4, 0.4), 0, i - 2.5).applyMatrix4(v.matrixWorld); flightBoom(F, fv[0].x, fv[0].y, fv[0].z, 3.4); } F.shake = 2; F.white = 1; }
      if (f.dead > 3.5) { F.rel.remove(v); F.frigate = null; }
    }
  }

  // Shots.
  let n = 0;
  for (const s of F.shots) {
    const oz = s.z; s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.mine) {
      const near = (x, y, z, r) => z > oz - r && z < s.z + r && Math.hypot(x - s.x, y - s.y) < r;
      for (const e of F.foes) if (s.t > 0 && near(e.x, e.y, e.z, e.r)) { s.t = 0; flightHit(F, e, s.n); }
      if (f && !f.dead && s.t > 0) for (const c of f.cores) if (s.t > 0 && c.hp > 0 && near(c.w.x, c.w.y, c.w.z, c.r)) { s.t = 0; flightHit(F, c, s.n); }
      if (s.t > 0) for (const r of F.rocks) if (!r.far && s.t > 0 && r.z < 260 && near(r.x, r.y, r.z, r.r * 1.3)) { s.t = 0; flightHit(F, r, s.n); }
    } else if (s.z < 2 && oz > -2 && Math.hypot(s.x - F.x, s.y - F.y) < 2.1) { s.t = 0; hitShip(F, s.n, s.x, s.y); }
    if (s.t <= 0 || s.z < -30 || n >= 160) continue;
    FQ.setFromUnitVectors(FZ, fv[0].set(s.vx, s.vy, s.vz).normalize()); const g = s.big || 1;
    sm1.compose(fv[1].set(s.x, s.y, s.z), FQ, fv[2].set(g * (s.mine ? 1 : 1.7), g * (s.mine ? 1 : 1.7), s.mine ? 9 : 5)); F.bolts.setMatrixAt(n, sm1); F.bolts.setColorAt(n++, FC.set(s.mine ? '#5ac8ff' : '#ff4a3a'));
  }
  F.shots = F.shots.filter(s => s.t > 0 && s.z > -30);
  F.bolts.count = n; F.bolts.instanceMatrix.needsUpdate = true; F.bolts.instanceColor.needsUpdate = true;
}

function updateFlightHud() {
  const F = G.flight;
  $('flight-fill').style.width = `${F.shield}%`;
  $('flight-fill').classList.toggle('low', F.shield < 35);
  setText($('flight-msl'), F.mslT > 0 ? `Missiles ${Math.ceil(F.mslT)}` : 'Missiles ready · E');
}

// Brackets on the target, the gun sight, and arrows for raiders outside the picture.
function drawFlightHud(F) {
  const c = R.octx, W = window.innerWidth, H = window.innerHeight, cam = F.camera;
  c.clearRect(0, 0, W, H);
  if (F.white > 0) { c.fillStyle = `rgba(255,236,210,${F.white * 0.85})`; c.fillRect(0, 0, W, H); F.white -= R.realDt * 1.6; }
  const leg = F.plan[F.stage]; if (leg === 'launch' || leg === 'approach') return;
  cam.updateMatrixWorld();
  const at = v => { v.project(cam); return v.z < 1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; };
  const sight = at(fv[3].set(F.x + F.vx * 0.12, F.y + F.vy * 0.12, 120));
  c.lineWidth = 2; c.strokeStyle = F.down > 0 ? 'rgba(255,120,100,0.7)' : 'rgba(210,240,255,0.85)';
  if (sight) { c.beginPath(); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2; c.moveTo(sight[0] + Math.cos(q) * 9, sight[1] + Math.sin(q) * 9); c.lineTo(sight[0] + Math.cos(q) * 17, sight[1] + Math.sin(q) * 17); } c.stroke(); if (F.mark > 0) { c.beginPath(); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2 + 0.785; c.moveTo(sight[0] + Math.cos(q) * 7, sight[1] + Math.sin(q) * 7); c.lineTo(sight[0] + Math.cos(q) * 15, sight[1] + Math.sin(q) * 15); } c.strokeStyle = '#ffd86a'; c.stroke(); } }
  const brackets = (o, r, col) => { const p = at(posOf(o, fv[3])); if (!p) return; const z = o.w && o.w.isVector3 ? o.w.z : o.z, s = clamp(r / (z + 11) * H * 0.95, 10, 70); c.strokeStyle = col; c.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(p[0] + a * s, p[1] + b * s * 0.55); c.lineTo(p[0] + a * s, p[1] + b * s); c.lineTo(p[0] + a * s * 0.55, p[1] + b * s); } c.stroke(); };
  for (const e of F.foes) if (e.t > 0 && e.z > 8) brackets(e, e.r, e === F.lock ? '#ffd86a' : 'rgba(255,110,90,0.65)');
  if (F.frigate && !F.frigate.dead && F.frigate.t > 2.5) for (const k of F.frigate.cores) if (k.hp > 0) brackets(k, k.r, k === F.lock ? '#ffd86a' : 'rgba(255,150,90,0.8)');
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
  drawFlightHud(F);
}
