// Flying between planets: a short trip at the controls of the Lumen. Steer through an asteroid field,
// fly through glowing stardust rings for credits, boost, and watch the next planet grow ahead.
// Enter skips the trip; Esc or P pauses it.

const FLIGHT = {
  length: 1500,     // distance to fly (units)
  cruise: 105,      // units per second (about 14 s for the whole trip)
  boost: 190,       // with Shift held
  tube: 15,         // how far you can steer from the flight line
  asteroids: 46,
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

function buildFlightScene(to) {
  const s = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 4000);
  s.add(new THREE.HemisphereLight('#a8c8ff', '#1a1030', 0.7));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
  sun.position.set(-300, 400, 200);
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

  // Stars close by, streaming past.
  const n = 1800, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 260; pos[i * 3 + 1] = (Math.random() - 0.5) * 160; pos[i * 3 + 2] = Math.random() * 600 - 100; }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#dff4ff', size: 0.7, map: glowTexture(), sizeAttenuation: true, transparent: true,
    opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.add(stars);

  // The destination, with a glowing atmosphere, slightly off the flight line.
  const planet = new THREE.Group();
  const globe = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 32), new THREE.MeshStandardMaterial({ map: planetTexture(to), roughness: 0.9 }));
  planet.add(globe);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(275, 48, 32), new THREE.MeshBasicMaterial({ color: to.sky.top, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
  planet.add(atmo);
  for (const b of to.sky.bodies || []) if (b.ring) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(330, 430, 64), new THREE.MeshBasicMaterial({ color: b.ring, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = Math.PI / 2.3;
    planet.add(ring);
    break;
  }
  planet.position.set(90, -60, FLIGHT.length + 520);
  s.add(planet);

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
  s.add(holder);

  // Asteroids: the scanned rocks when they are loaded.
  const rockParts = SCENERY.ready && SCENERY.parts.rock ? SCENERY.parts.rock.parts : null;
  const rockGeo = rockParts ? rockParts[0].geometry : lumpy(0.6, 0.35, 21);
  const rockMat = rockParts ? rockParts[0].material.clone() : mat('#6a645a', { tex: 'stone' });
  rockMat.color = new THREE.Color('#8a8070');
  const rocks = [];
  for (let i = 0; i < FLIGHT.asteroids; i++) {
    const m = new THREE.Mesh(rockGeo, rockMat);
    const r = 1.4 + Math.random() * 3.2;
    m.scale.setScalar(r * 1.6);
    m.position.set((Math.random() - 0.5) * FLIGHT.tube * 2.4, (Math.random() - 0.5) * FLIGHT.tube * 1.6, 120 + Math.random() * (FLIGHT.length - 300));
    m.rotation.set(Math.random() * TAU, Math.random() * TAU, 0);
    m.userData = { r, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.8) };
    s.add(m);
    rocks.push(m);
  }
  // Stardust rings to fly through.
  const rings = [];
  for (let i = 0; i < FLIGHT.rings; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.22, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffd86a' })));
    glow('#ffd86a', 9, 0, 0, 0, g, 0.35);
    g.position.set((Math.random() - 0.5) * FLIGHT.tube * 1.4, (Math.random() - 0.5) * FLIGHT.tube * 0.9, 160 + i * ((FLIGHT.length - 380) / FLIGHT.rings));
    s.add(g);
    rings.push(g);
  }
  return { scene: s, camera: cam, ship: holder, model: ship, flame, stars, planet, rocks, rings };
}

// Start the trip; onArrive runs when the ship reaches the planet (or the trip is skipped).
function startFlight(to, onArrive) {
  const F = buildFlightScene(to);
  Object.assign(F, { to, onArrive, z: 0, x: 0, y: 0, vx: 0, vy: 0, speed: FLIGHT.cruise, bumpT: 0, shake: 0, got: 0, hits: 0, t: 0, done: false });
  G.flight = F;
  hideScreen('hud');
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  setText($('flight-to'), `Flying to ${to.name}`);
  showScreen('flight-hud');
  updateFlightHud();
}

function skipFlight() {
  if (G.flight) arriveFlight();
}

function arriveFlight() {
  const F = G.flight;
  if (!F || F.done) return;
  F.done = true;
  hideScreen('flight-hud');
  // A bright flash, the new world appears behind it.
  const el = $('warp');
  setText($('warp-text'), F.to.name);
  el.classList.remove('hidden', 'in', 'out');
  void el.offsetWidth;
  el.classList.add('out');
  setTimeout(() => el.classList.add('hidden'), 900);
  G.flight = null;
  F.scene.traverse(o => { if (o.geometry && o.geometry !== F.rocks[0]?.geometry) o.geometry.dispose(); });
  showScreen('hud');
  F.onArrive();
  if (F.got) toast(`Stardust collected: +${F.got * FLIGHT.ringPay} ◈`, '#ffd86a');
}

function updateFlight(dt) {
  const F = G.flight;
  if (!F || F.done) return;
  F.t += dt;
  // Steering: keys, or the mouse when it moved recently.
  let ax = (held('a', 'arrowleft') ? 1 : 0) - (held('d', 'arrowright') ? 1 : 0);
  let ay = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const mouse = performance.now() / 1000 - AIM.lastMove < 3;
  if (mouse && !ax && !ay) {
    const tx = -((AIM.sx / window.innerWidth) * 2 - 1) * FLIGHT.tube, ty = -((AIM.sy / window.innerHeight) * 2 - 1) * FLIGHT.tube * 0.7;
    ax = clamp((tx - F.x) / 4, -1, 1); ay = clamp((ty - F.y) / 4, -1, 1);
  }
  const end = F.z / FLIGHT.length;
  if (end > 0.86) { ax = clamp((F.planet.position.x * 0.05 - F.x) / 6, -1, 1); ay = clamp((F.planet.position.y * 0.05 - F.y) / 6, -1, 1); } // the autopilot lines up the landing
  F.vx += (ax * 38 - F.vx) * Math.min(1, dt * 3.2);
  F.vy += (ay * 30 - F.vy) * Math.min(1, dt * 3.2);
  F.x = clamp(F.x + F.vx * dt, -FLIGHT.tube, FLIGHT.tube);
  F.y = clamp(F.y + F.vy * dt, -FLIGHT.tube * 0.7, FLIGHT.tube * 0.7);
  const want = held('shift') ? FLIGHT.boost : FLIGHT.cruise;
  F.speed += ((F.bumpT > 0 ? FLIGHT.cruise * 0.45 : want) - F.speed) * Math.min(1, dt * 2);
  F.bumpT -= dt;
  F.z += F.speed * dt;

  F.ship.position.set(F.x, F.y, F.z);
  F.ship.rotation.set(-F.vy * 0.012, 0, -F.vx * 0.018);
  F.model.rotation.z = Math.sin(F.t * 1.3) * 0.03;
  for (const f of F.flame) f.scale.setScalar(2.2 + (F.speed - FLIGHT.cruise) / 40 + Math.random() * 0.5);

  // Asteroids: bumping one shakes the ship and slows it down (no damage, it is a trip, not a fight).
  for (const r of F.rocks) {
    r.rotation.x += r.userData.spin.x * dt; r.rotation.y += r.userData.spin.y * dt;
    if (!r.visible) continue;
    if (r.position.distanceTo(F.ship.position) < r.userData.r * 1.25 + 1.6) {
      r.visible = false;
      F.bumpT = 0.9; F.shake = 1; F.hits++;
      sfx('hit', 0.8);
      $('flight-hud').classList.remove('bump'); void $('flight-hud').offsetWidth; $('flight-hud').classList.add('bump');
    }
  }
  for (const g of F.rings) {
    g.rotation.z += dt * 0.8;
    if (!g.visible || Math.abs(g.position.z - F.z) > 2.5) continue;
    if (Math.hypot(g.position.x - F.x, g.position.y - F.y) < 3.6) {
      g.visible = false;
      F.got++;
      G.prog.gold += FLIGHT.ringPay;
      sfx('coin');
    }
  }
  // Stars that fall behind are moved ahead again.
  const sp = F.stars.geometry.attributes.position;
  for (let i = 0; i < sp.count; i++) if (sp.getZ(i) < F.z - 40) sp.setXYZ(i, (Math.random() - 0.5) * 260, (Math.random() - 0.5) * 160, F.z + 400 + Math.random() * 200);
  sp.needsUpdate = true;
  F.stars.material.size = 0.7 + (F.speed - FLIGHT.cruise) / 140;

  // Chase camera, a little behind and above, leaning into turns.
  F.shake = Math.max(0, F.shake - dt * 2);
  const sh = F.shake * 0.6;
  const cam = F.camera;
  cam.position.set(F.x * 0.85 + (Math.random() - 0.5) * sh, F.y * 0.85 + 2.6 + (Math.random() - 0.5) * sh, F.z - 10.5 - (F.speed - FLIGHT.cruise) * 0.02);
  cam.lookAt(F.x * 0.6, F.y * 0.6 + 1.0, F.z + 24);
  cam.rotation.z += -F.vx * 0.004;
  if (F.z >= FLIGHT.length) arriveFlight();
  else updateFlightHud();
}

function updateFlightHud() {
  const F = G.flight;
  $('flight-fill').style.width = `${Math.min(100, (F.z / FLIGHT.length) * 100)}%`;
  setText($('flight-stats'), `Stardust rings ${F.got}/${FLIGHT.rings} · +${F.got * FLIGHT.ringPay} ◈${F.speed > FLIGHT.cruise * 1.3 ? ' · BOOST' : ''}`);
}

function renderFlight() {
  const F = G.flight;
  if (!F) return;
  const c = F.camera;
  if (c.aspect !== window.innerWidth / window.innerHeight) { c.aspect = window.innerWidth / window.innerHeight; c.updateProjectionMatrix(); }
  R.renderer.setRenderTarget(null);
  R.renderer.render(F.scene, c);
}
