// Camera sequences: the living title screen, the opening of a new game, and boss entrances.
// A shot is { dur, cap?, at(t, cam, look) } where t runs 0..1 and at() places the camera.

const easeIO = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// hold: keep the simulation still while it plays. skip: may be skipped with a key or click.
// rare: a scene worth seeing. Only Enter or Esc leaves it, not a stray click from the fight before.
function playCine(shots, onDone, { hold = true, skip = true, rare = false } = {}) {
  G.cine = { shots, i: 0, t: 0, onDone, hold, skip, rare, born: performance.now() };
  document.body.classList.add('cine'); $('hud-banner').classList.remove('show'); // a title does not come back after the film
  hideScreen('hud');
  skipHint();
  startShot();
}
function startShot() {
  const c = G.cine, s = c.shots[c.i], cap = $('cine-cap'); c.pace = 1;
  cap.classList.remove('show');
  void cap.offsetWidth;
  cap.innerHTML = '';
  if (s.title) { const h = document.createElement('b'); h.textContent = titleText(s.title); cap.appendChild(h); }
  if (s.place) { const n = document.createElement('em'); n.textContent = s.place; cap.appendChild(n); } // under the title of a world: its name
  if (s.cap) { const e = document.createElement('span'); e.textContent = calmText(s.cap); cap.appendChild(e); }
  cap.classList.remove('aside', 'aside-r'); cap.classList.toggle('big', !!s.title); c.place = s.title ? 0.65 : 0;
  if (s.cap || s.title) cap.classList.add('show');
  if (s.start) s.start(); // last, so that a line spoken here is not wiped away (filmSay)
}
// A name never lies over a body: while it is still dark, look who stands where it would come, and step into the left third (or the right one).
const cardV = new THREE.Vector3();
function cardPlace() {
  const cam = R.camera, W = window.innerWidth, H = window.innerHeight, busy = [0, 0, 0], who = [R.hero, ...(R.npcViews || []).map(v => v.model), ...(R.views ? R.views.values() : []), DG.view].filter(m => m && m.visible && m.userData && (m.userData.height || m.userData.kind || m === DG.view));
  for (const m of who) {
    m.getWorldPosition(cardV); const far = cardV.distanceTo(cam.position), tall = m === DG.view ? 2.4 * (DG.k || 1) : m.userData.height || 1.8; if (far > 30 + tall * 4) continue; const x0 = cardV.x, z0 = cardV.z, y0 = cardV.y += hillAt(x0, z0); cardV.project(cam); if (cardV.z > 1) continue;
    const x = cardV.x, low = cardV.y; cardV.set(x0, y0 + tall, z0).project(cam); const top = cardV.y, w = Math.max(0.02, Math.abs(top - low) * 0.24 * H / W); if (top < -0.75 || low > -0.2 || top - low < 0.16) continue; // not at the height of the words, or too small to matter
    [[-0.94, -0.24], [-0.36, 0.36], [0.24, 0.94]].forEach(([a, b], i) => { if (x + w > a && x - w < b) busy[i]++; });
  }
  const side = !busy[1] ? '' : !busy[0] || busy[2] ? 'aside' : 'aside-r', el = $('cine-cap'); el.classList.toggle('aside', side === 'aside'); el.classList.toggle('aside-r', side === 'aside-r');
}
function endCine() {
  const c = G.cine;
  if (!c) return;
  G.cine = null;
  document.body.classList.remove('cine');
  $('cine-cap').classList.remove('show');
  if (G.running) showScreen('hud');
  for (let i = c.i; i < c.shots.length; i++) if (c.shots[i].end) c.shots[i].end();
  if (c.onDone) c.onDone();
}
// A film that comes only once asks before it goes, and does not listen at all at first: that key press was meant for the talk
// before it. Its clock is the film that was really on the screen, so keys pressed while the machine was busy do not add up.
function skipCine() {
  const c = G.cine; if (!c || !c.skip) return;
  if (!c.rare || c.born < 0) { if (performance.now() - c.born > 350) endCine(); return; }
  const seen = c.seen || 0, tapping = seen - (c.tap ?? -9) < 1.2; c.tap = seen;
  if (seen < 2.5 || tapping && !c.ask && seen < 7) return;
  if (!c.ask || seen - c.ask > 3) { c.ask = seen; skipHint(); return; }
  if (seen - c.ask > 0.2) endCine();
}
// Rare films show no line at all but for a few seconds near the start, or when asked. Never on white.
function skipHint() {
  const c = G.cine, seen = c.seen || 0, asked = c.rare && c.ask && seen - c.ask < 3;
  const on = c.skip && (!c.rare || asked || seen > 2.5 && seen < 6.5) && !(+$('cloud').style.opacity > 0.25);
  setText($('cine-skip'), !on ? '' : asked ? `${K('enter')} again · skip` : `${K('enter')} · skip`);
}

const cineLook = new THREE.Vector3();
function cineCamera() {
  const c = G.cine, s = c.shots[c.i], cam = R.camera;
  s.at(Math.min(1, c.t / s.dur), cam.position, cineLook);
  if (R.shake > 0) {
    const t = performance.now() / 1000, a = Math.min(1, R.shake / 22);
    cam.position.x += wobble(t, 1) * a * 0.25; cam.position.y += wobble(t, 5) * a * 0.25;
    R.shake = Math.max(0, R.shake - R.realDt * 22);
  }
  cam.lookAt(cineLook);
  const fov = s.fov || CAMERA_FOV;
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function updateCine(dt) {
  const c = G.cine;
  if (!c) return;
  c.t += dt * (c.pace ?? 1); c.seen = (c.seen || 0) + Math.min(dt, 0.1); skipHint();
  const s = c.shots[c.i];
  if (s.tick) s.tick(Math.min(1, c.t / s.dur), dt);
  if (c.place > 0) { c.place -= dt; cardPlace(); }
  if (c.t < s.dur) return;
  if (s.end) s.end();
  if (++c.i >= c.shots.length) { c.i = c.shots.length; endCine(); return; }
  c.t = 0;
  startShot();
}
window.addEventListener('mousedown', e => { if (G.cine && !G.cine.rare && e.button === 0) skipCine(); });

// ---------- Title ----------
// The title is the game itself: your hero on the last planet you visited, looking at the horizon.

// The title: Haven on the evening the clouds tear open, seen from the ridge in the south. The ship stands on a shelf of wet rock, the hero beside her, both in the water under them once more; below, the lit windows of the colony;
// behind, the ring before the great planet. On the left there is room for the name and the buttons. All numbers in metres and degrees.
const TITLE = { hero: [37.3, 133.5], face: 0.50, rock: 4.6, ship: [40.3, 131.6], turn: -0.27, clock: 145.4, eye: [41.7, 145.0], up: 1.8, way: -17.2, tilt: 4.4, fov: 38, sway: 3, storm: 0.3, ring: [40, 62, -165], lamp: [1.8, 1.9, -0.3, 3.2] };
function openTitle(prog) {
  const T = TITLE; titleBack(); T.kept = titleClear(T); // stays so until the title closes: the scenery is built again whenever a picture or a model has been decoded
  G.title = true;
  G.prog = Object.assign({}, prog || newProgress(newHeroAvatar({ name: '', body: 'strong', suit: 'puffer', headgear: 'hood', outfit: '#1e1f23', pants: '#17171a' }))); // a copy: the title is always Haven, the saved game stays where it is
  if (typeof MOOD !== 'undefined') { MOOD.force = T.storm; MOOD.fresh = true; MOOD.grace = 1; }
  loadPlanet('haven');
  G.clock = T.clock;
  G.wasNight = false;
  const p = G.player;
  p.x = T.hero[0] * PX; p.y = T.hero[1] * PX; p.angle = T.face; p.lift = T.rock - hillAt(T.hero[0], T.hero[1]);
  titleShelf(T); titleShip(T); titleWindows();
  R.particles.length = 0;
  G.time = 0;
  updateZoneTrackingQuiet();
  document.body.classList.add('title');
}
// The ship of the title: whole and mended, whatever the story says of her: it is a picture, not a chapter. She goes back with the world (freeWorld).
function titleShip(T) {
  T.own = null; if (!NS.g) loadShip(); if (!NS.g) return; const g = makeLumen(true), s = g.userData.ship; g.children[0].visible = false; g.position.set(T.ship[0], 0, T.ship[1]); g.rotation.y = T.turn; s.position.y = T.rock + 1.026; /* on the pad of the game there are 16 cm of stone under her feet */ T.own = g; R.world.add(g);
}
// The shelf of rock: flat on top, with water standing in its hollows, broken off in steps towards the valley.
const titleRise = (x, z, T) => { const k = sstep(5.6, 3.4, Math.hypot(x - T.ship[0], z - T.ship[1])); return mix(titleBumps(x, z), -0.022, k); }; // she stands in a wide, shallow pool
const titleBumps = (x, z) => 0.035 * landNoise(x * 0.62 + 4, z * 0.62) + 0.022 * landNoise(x * 1.9, z * 1.7 + 5) + 0.012 * landNoise(x * 5.1 + 2, z * 4.7);
const TMIR = { k: new Float32Array(1), m: new THREE.Matrix4(), cam: new THREE.PerspectiveCamera(), rt: null, tex: { value: null }, high: { value: 0 }, n: 0 };
function titleShelf(T) {
  const h = T.rock, wide = 46, deep = 24, [sx, sz] = T.ship, cx = sx - 6, cz = sz + 4, g = track(new THREE.PlaneGeometry(wide, deep, 230, 120)); g.rotateX(-Math.PI / 2); const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, n1 = landNoise(x * 0.9 + 7, z * 0.9), n2 = landNoise(x * 2.7, z * 2.3 + 3), n3 = landNoise(x * 6.7 + 2, z * 7.3);
    let d = sz - 5.0 - 0.10 * (sx - x) - z; // how far outside the edge
    d += 0.42 * n1 + 0.2 * n2; const t = Math.max(0, d), top = h + titleRise(x, z, T) + 0.10 * Math.max(0, -n1) * Math.max(0, 1 - Math.abs(d + 0.6) / 0.9);
    let drop = 5.2 * Math.pow(Math.min(1.6, t), 0.8) + Math.max(0, t - 1.6) * 1.2; const q = drop / 1.25, f = q - Math.floor(q); drop = 1.25 * (Math.floor(q) + sstep(0.12, 0.62, f) * 0.92 + f * 0.08) + 0.14 * n3 * Math.min(1, t * 2);
    pos.setY(i, top - Math.min(drop, h + 4));
  }
  g.computeVertexNormals();
  if (!SCANS.cliff) { // the photographed rock of the ground, laid on from three sides
    const c = scan('cliff'); if (window.SF_ASSETS && SF_ASSETS.ground_rock_diff) { imageFromAsset('ground_rock_diff').then(i => i && swapImage(c.d.value, greyDetail(i, 122, 0.5))); imageFromAsset('ground_rock_nor').then(i => i && swapImage(c.n.value, i)); }
  }
  const base = scanMaterial('#3b3a39', 'cliff', 6.2, { roughness: 0.40 }), m = track(new THREE.MeshStandardMaterial({ color: '#3b3a39', roughness: 0.40, envMapIntensity: 0.7 })); TMIR.high.value = h;
  m.onBeforeCompile = s => {
    base.onBeforeCompile(s); Object.assign(s.uniforms, { tMir: TMIR.tex, uMirK: { value: TMIR.k }, uMirM: { value: TMIR.m }, uHigh: TMIR.high });
    s.vertexShader = 'uniform mat4 uMirM; varying vec4 vMir; varying vec3 vFl;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFl = (modelMatrix * vec4(position, 1.0)).xyz; vMir = uMirM * vec4(vFl, 1.0);');
    s.fragmentShader = `uniform sampler2D tMir; uniform float uMirK[1], uHigh; varying vec4 vMir; varying vec3 vFl;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p = vFl.xz; float flat_ = smoothstep(-0.16, -0.09, vFl.y - uHigh), low = uHigh - 0.004 - vFl.y + (n2(p * 7.0) - 0.5) * 0.010, pool = smoothstep(-0.006, 0.010, low) * flat_, rim = smoothstep(-0.040, 0.0, low) * flat_; vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, own = normal;
        normal = normalize(mix(normal, up, pool)); roughnessFactor = mix(mix(roughnessFactor, 0.30, rim * 0.6), 0.05, pool); diffuseColor.rgb *= mix(1.0, 0.55, rim) * mix(1.0, 0.30, pool);
        if (uMirK[0] > 0.0) { vec2 u = vMir.xy / vMir.w; vec3 dn = own - up; float gl = 1.0 - clamp(dot(normalize(vViewPosition), up), 0.0, 1.0), fr = 0.04 + 0.96 * pow(gl, 3.0); vec2 wob = (vec2(n2(p * 3.0 + 3.0), n2(p * 3.0 + 9.0)) - 0.5) * 0.0025;
          vec3 calm = texture2D(tMir, u + wob).rgb; vec2 v = u + dn.xy * 0.05 + wob; vec3 rough = texture2D(tMir, v, 2.0).rgb * 0.4 + texture2D(tMir, v - vec2(0.0, 0.016), 3.0).rgb * 0.34 + texture2D(tMir, v - vec2(0.0, 0.042), 3.6).rgb * 0.26;
          totalEmissiveRadiance += (min(calm, vec3(4.0)) * 1.25 * pool + min(rough, vec3(3.0)) * 0.8 * (1.0 - pool)) * fr * flat_;
          vec3 far_ = texture2D(tMir, v - vec2(0.0, 0.02), 4.2).rgb * 0.5 + texture2D(tMir, v - vec2(0.0, 0.075), 5.0).rgb * 0.5; totalEmissiveRadiance += max(far_ - 0.32, vec3(0.0)) * 0.55 * fr * flat_; } } // her lines of light run out over the wet stone`);
  };
  m.customProgramCacheKey = () => 'titleshelf'; const o = new THREE.Mesh(g, m); o.position.set(cx, 0, cz); o.castShadow = o.receiveShadow = true; o.onBeforeRender = titleMirror; R.world.add(o); T.shelf = o;
}
// What stands on the shelf stands in its water too: the ship, the hero, the sky and the colony once more, seen from below, at half the size. As in the hall (hallMirror, js/hallbuild.js).
function titleMirror(r, scene, camera) {
  if (camera !== R.camera || LIGHT.on || !gfxLevel().post || !POST.w || READY.on && !READY.open) { TMIR.k[0] = 0; return; } const M = TMIR, h = TITLE.rock - 0.004, w = Math.max(64, Math.round(POST.w * 0.5)), v = Math.max(64, Math.round(POST.h * 0.5));
  if (!M.rt) { M.rt = new THREE.WebGLRenderTarget(w, v, { type: THREE.HalfFloatType, samples: POST.rt.samples ? 4 : 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); M.tex.value = M.rt.texture; } else if (M.rt.width !== w || M.rt.height !== v) M.rt.setSize(w, v);
  if (M.n++ % 30 === 0) { const on = o => o && o.traverse(q => { if (q.layers.mask & 1) q.layers.enable(MIRROR.layer); }); for (const o of [R.sky, R.hero, R.hub, TITLE.own]) on(o); R.world.children.forEach(o => { if (o.userData.landmark || o.userData.title) on(o); }); R.scene.traverse(o => { if (o.isLight) o.layers.enable(MIRROR.layer); }); }
  const c = M.cam; camera.updateMatrixWorld(); mirP.setFromMatrixPosition(camera.matrixWorld); mirT.set(0, 0, -1).transformDirection(camera.matrixWorld); mirU.set(0, 1, 0).transformDirection(camera.matrixWorld);
  c.position.set(mirP.x, 2 * h - mirP.y, mirP.z); c.up.set(-mirU.x, mirU.y, -mirU.z); mirT.y *= -1; mirT.add(c.position); c.lookAt(mirT); c.near = camera.near; c.far = camera.far; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix); c.layers.set(MIRROR.layer);
  M.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  mirPlane.set(mirU.set(0, 1, 0), -h).applyMatrix4(c.matrixWorldInverse); mirC.set(mirPlane.normal.x, mirPlane.normal.y, mirPlane.normal.z, mirPlane.constant); const e = c.projectionMatrix.elements; mirQ.set((Math.sign(mirC.x) + e[8]) / e[0], (Math.sign(mirC.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); mirC.multiplyScalar(2 / mirC.dot(mirQ)); e[2] = mirC.x; e[6] = mirC.y; e[10] = mirC.z + 1; e[14] = mirC.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(M.rt); r.clear(); r.render(scene, c); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; M.k[0] = 1;
}
// Light in the windows of the colony: a pane, a bar across it, a soft glow round it. One picture for all of them, no real light.
function titleWindows() {
  const z = outpostOf('haven'), H = homeOf('haven'), cx = z.cx / PX, cz = z.cy / PX, pos = [], uv = [], kind = [], idx = [];
  const quad = (c, w, h, a, k, seed) => { const n = pos.length / 3, ux = Math.cos(a), uz = -Math.sin(a); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c[0] + ux * i * w, c[1] + j * h, c[2] + uz * i * w); uv.push(i, j); kind.push(k, seed); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const house = (x, y, s, a, seed) => { for (const [b, w, h, up] of [[0, 0.34, 0.24, 1.62], [0.78, 0.42, 0.42, 1.5], [-0.78, 0.42, 0.42, 1.5], [1.5, 0.42, 0.42, 1.5], [-1.5, 0.42, 0.42, 1.5]]) { if ((seed * 7 + b * 10) % 3 > 2.2) continue; const t = a + b, r = (b ? 4.02 : 4.98) * s, c = [cx + x + Math.sin(t) * r, up * s, cz + y + Math.cos(t) * r]; quad(c, w * s, h * s, t, 0, seed); quad([c[0], c[1], c[2] + 0.3], 2.9 * s, 2.4 * s, 0, 1, seed); } };
  H.houses.forEach(([x, y, s, a], i) => house(x, y, s, a, i + 1)); house(R.hub.position.x - cx, R.hub.position.z - cz, 1, R.hub.rotation.y, 0.4);
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, track(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { T: SC_TIME },
    vertexShader: 'attribute vec2 kind; varying vec2 vUv, vK; void main() { vUv = uv; vK = kind; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv, vK; uniform float T; void main() { float f = 0.9 + 0.07 * sin(T * 5.1 + vK.y * 9.0) * sin(T * 2.3 + vK.y * 4.0); vec3 c; if (vK.x < 0.5) { float bar = smoothstep(0.05, 0.10, abs(vUv.x)) * smoothstep(0.04, 0.10, abs(vUv.y - 0.1)); c = vec3(2.3, 1.05, 0.34) * bar; } else { float r = length(vUv); float a = max(0.0, 1.0 - r); c = vec3(1.0, 0.36, 0.08) * (0.55 * a * a * a + 0.16 * a * a); } gl_FragColor = vec4(c * f, 1.0); }' })));
  m.frustumCulled = false; m.renderOrder = 4; m.userData.title = true; R.world.add(m);
}
// No tree may stand between the lens and the valley, and none behind the name: the tall things inside the view are left out while the title is built.
function titleBack() { for (const [z, list] of TITLE.kept || []) z.decorItems = list; TITLE.kept = null; } // the woods as they were, before anybody plays in them
function titleClear(T) {
  const kept = [];
  for (const z of ZONES.filter(q => q.planet === 'haven')) {
    kept.push([z, z.decorItems]);
    z.decorItems = z.decorItems.filter(d => {
      const x = d.x / PX - T.eye[0], y = T.eye[1] - d.y / PX, r = Math.hypot(x, y), a = Math.atan2(x, y) * 180 / Math.PI - T.way; if (Math.abs(a) > (r < 60 ? 75 : 46) || y < -4) return true;
      if (!/tree|pine|crag|pillar|arch/.test(d.kind)) return r > 30; if (/arch|pillar/.test(d.kind)) return r > 150; return a > 9 ? r > 92 : r > 150;
    });
  }
  return kept;
}
function updateZoneTrackingQuiet() { G.currentZone = zoneAt(G.player.x, G.player.y); }

function renderTitle(dt) {
  G.time += dt;
  R.realDt = dt;
  const T = TITLE, x = T.hero[0], z = T.hero[1]; R.grace = 1;
  G.cine = G.cine || { title: true, shots: [{ dur: 1e9, fov: T.fov, at: (_, pos, look) => {
    // A slow walk to the side and back round the place between the two; a narrow window opens the lens, so that both stay in it.
    const a = Math.sin(G.time * 0.075 - 0.6) * T.sway * Math.PI / 180, mx = (T.hero[0] + T.ship[0]) / 2, mz = (T.hero[1] + T.ship[1]) / 2, ex = T.eye[0] - mx, ez = T.eye[1] - mz, c = Math.cos(a), s = Math.sin(a), w = T.way * Math.PI / 180 - a;
    pos.set(mx + ex * c + ez * s, T.rock + T.up + Math.sin(G.time * 0.13) * 0.06, mz + ez * c - ex * s); look.set(pos.x + Math.sin(w) * 100, pos.y + Math.tan(T.tilt * Math.PI / 180) * 100, pos.z - Math.cos(w) * 100);
    if (G.cine && G.cine.title) G.cine.shots[0].fov = Math.min(62, Math.max(T.fov, Math.atan(0.6 / R.camera.aspect) * 360 / Math.PI));
  } }], i: 0, t: 0 };
  for (const d of R.decor || []) if (d.far > 60 && !d.title) { d.title = true; d.far *= 3.2; LAND.seenFrom = null; } // the woods on the far hills, which nobody sees from the ground
  if (R.flock) R.flock.material.uniforms.uMid.value.set(x + 26, z - 64); // far from the lens
  render3d(dt);
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
}
function closeTitle() {
  G.title = false; titleBack(); TITLE.own = TITLE.shelf = null; if (TMIR.rt) { TMIR.rt.dispose(); TMIR.rt = null; TMIR.tex.value = null; } TMIR.k[0] = 0; if (typeof MOOD !== 'undefined') MOOD.grace = R.grace = 0; if (typeof MOOD !== 'undefined') { MOOD.force = null; MOOD.fresh = true; }
  G.cine = null;
  document.body.classList.remove('title');
}

// ---------- Opening: the night the star fell ----------
// A new game starts inside the raid on Haven. It is not a step of the main quest, so old saves are unaffected:
// prog.prologue is 'raid' until it is won, then 'done' (saves from before it existed count as 'done').

// Starbreaker gets the crowd; everyone else meets them a few at a time.
const PROLOGUE_GENTLE = [{ types: ['scrap_bot'], hp: 1.2 }, { types: ['scrap_bot', 'scrap_drone'], hp: 1.1 }, { types: ['breaker'], hp: 1.0 }];
const PROLOGUE_CALM = [{ types: ['scrap_bot'], hp: 1.4 }, { types: ['scrap_bot', 'scrap_drone', 'syndicate_thug'], hp: 1.2 }, { types: ['breaker', 'scrap_drone'], hp: 1.25 }];
const PROLOGUE_CROWD = [
  { types: ['scrap_bot', 'scrap_bot'], hp: 1.5 },
  { types: ['scrap_bot', 'syndicate_thug', 'scrap_drone', 'scrap_bot'], hp: 1.35 },
  { types: ['breaker', 'scrap_bot', 'scrap_drone'], hp: 1.6 },
];

const prologueWaves = () => (challenge() === CHALLENGE.gentle ? PROLOGUE_GENTLE : challenge() === CHALLENGE.explorer ? PROLOGUE_CALM : PROLOGUE_CROWD);

function startPrologue() {
  const o = outpostOf('haven'), W = WORLD.width / PX, cx = o.cx / PX, cz = o.cy / PX;
  G.clock = 224; // the last of the night: dawn breaks when the raid is over
  G.wasNight = false;
  G.prologue = { state: 'cine', wave: -1, next: 0, taught: {} };
  const p = G.player;
  p.x = o.cx + 40; p.y = o.cy + 190; p.angle = -Math.PI / 2;
  R.cam.yaw = -Math.PI / 2;
  G.prologue.home = { x: p.x, y: p.y };
  aheadRaid(); // js/ahead.js: whoever comes stands here once, behind the cover
  const hx = p.x / PX, hz = p.y / PX;
  const shots = [
    { dur: 3.8, fov: 40, ...worldCard(''), // the title of the first world, alone, before anybody speaks; the next shot goes on from here without a cut
      at: (t, pos, look) => { const e = easeIO(t); pos.set(cx + 6, 5 + e * 2, cz - 8); look.set(cx - 34, 41 + e * 5, cz - 100); } },
    { dur: 5.2, fov: 40, cap: 'The year is 3127. The Ancients ruled these stars once. Then, in a single night, they were gone.',
      at: (t, pos, look) => { const e = easeIO(t); pos.set(cx + 6, 7 + e * 2, cz - 8); look.set(cx - 34 + e * 12, 46 - e * 17, cz - 100); } },
    { dur: 5.2, fov: 34, cap: 'They left five Star Keys, and one gate that must never open.',
      at: (t, pos, look) => { const e = easeIO(t); pos.set(cx + 16 - e * 7, 9.5, cz - 14 - e * 5); look.set(W / 2 - 30, 30 - e * 5, cz - 170); } },
    fallingStarShot(hx, hz, cx, cz),
    { dur: 3.4, fov: 50, cap: 'And the Void Syndicate came to collect it.',
      start: () => { p.angle = -Math.PI / 2; prologueWave(0); },
      at: (t, pos, look) => { const e = easeIO(t); pos.set(hx - 3.2 + e * 1.2, 1.1 + e * 0.9, hz + 2.6 + e * 2.2); look.set(hx + 0.9, 1.5, hz - 3.2); } },
  ];
  playCine(shots, () => {
    if (G.prologue.wave < 0) prologueWave(0);
    if (R.fallStar) { R.scene.remove(R.fallStar); freeMade(R.fallStar); R.fallStar = null; }
    G.prologue.state = 'fight';
    R.cam.ready = false;
    banner('Defend Haven', 'Chapter 1 · The Fallen Star');
    startMusic(); setGoal(true, 1.2);
    lesson('move', `${['w', 'a', 's', 'd'].map(K).join(' ')} to move · mouse to aim · ${strikeWords('hold left click')} to strike`, 7);
  });
}

// The star that falls on Haven. The opening shows it, and the end of the story shows it again: the same shot, the same words.
function fallingStarShot(hx, hz, cx, cz) {
  const fall = { from: new THREE.Vector3(cx - 26, 95, cz - 128), to: new THREE.Vector3(cx + 3, 0, cz - 34) };
  return { dur: 4.6, fov: 52, cap: 'Tonight one of their stars fell on Haven.',
    start: () => { R.fallStar = makeFallingStar(); sfx('fall'); },
    tick: t => {
      const k = Math.min(1, t / 0.72), s = R.fallStar;
      if (!s) return;
      s.position.lerpVectors(fall.from, fall.to, k * k * 0.6 + k * 0.4);
      s.userData.trail.lookAt(fall.from);
      if (k >= 1 && !s.userData.hit) {
        s.userData.hit = true; s.visible = false;
        impactFlash(1); shakeCamera(24); sfx('impact');
        R.rings.push({ x: fall.to.x * PX, y: fall.to.z * PX, r: 0, max: 900, life: 1.1, color: '#9fe8ff' });
        burst(fall.to.x * PX, fall.to.z * PX, '#bff4ff', 90, 2.5);
        sparks(fall.to.x * PX, fall.to.z * PX, '#8fe8ff', 60, 1.5, 0, 0, 3.2);
      }
    },
    end: () => { if (R.fallStar) { R.scene.remove(R.fallStar); freeMade(R.fallStar); R.fallStar = null; } },
    at: (t, pos, look) => { pos.set(hx + 1.7, 1.5, hz + 4.6 - t * 0.5); look.set(hx - 0.2 + t * 1.2, 4.6 - t * 2.4, hz - 14); } };
}

function makeFallingStar() {
  const g = new THREE.Group();
  glow('#e8fbff', 9, 0, 0, 0, g, 0.95);
  glow('#5fd8ff', 26, 0, 0, 0, g, 0.6);
  const trail = new THREE.Group();
  const m = new THREE.Mesh(new THREE.ConeGeometry(1.5, 62, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#9feaff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.rotation.x = Math.PI / 2; m.position.z = 31;
  trail.add(m); g.add(trail);
  g.userData.trail = trail;
  g.position.set(0, 200, -200);
  R.scene.add(g);
  return g;
}

// They arrive in front of you, spread out, never behind your back; and never in a wall or behind one, or the raid would not end.
function raidSpot(k) {
  const p = G.player;
  for (let tries = 0; tries < 90; tries++) {
    const a = -Math.PI / 2 + k * 0.75 + rand(-0.2, 0.2) + (tries > 12 ? rand(-1.5, 1.5) : 0) + (tries > 40 ? rand(-1.7, 1.7) : 0), d = tries > 40 ? 70 + rand(0, 180) : 190 + rand(0, 60);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (!blockedAt(x, y, 30) && clearLine(p.x, p.y, x, y)) return [x, y];
  }
  return [p.x + 50, p.y];
}
// One that is stuck, out of sight or far away for a while drops in again, close by.
function findRaiders(dt) {
  const p = G.player;
  for (const e of G.enemies) {
    if (!e.raider || e.dead || e.spawnT > 0) continue;
    e.lostT = blockedAt(e.x, e.y, e.r * 0.7) || dist(e.x, e.y, p.x, p.y) > 460 || !clearLine(p.x, p.y, e.x, e.y) ? (e.lostT || 0) + dt : 0;
    if (e.lostT > 7) { [e.x, e.y] = raidSpot(0); e.lostT = 0; e.windT = 0; e.landed = false; e.spawnT = e.dropT = 0.9; e.face = Math.atan2(p.y - e.y, p.x - e.x); }
  }
}
function prologueWave(i) {
  const pr = G.prologue, w = prologueWaves()[i], z = outpostOf('haven'), p = G.player;
  pr.wave = i;
  w.types.forEach((id, k) => {
    const [x, y] = raidSpot(k - (w.types.length - 1) / 2);
    const e = makeEnemy(ENEMY_TYPES[id], z, x, y, { raider: true });
    e.hp = e.maxHp = Math.round(e.maxHp * w.hp);
    e.spawnT = e.dropT = 0.9 + k * 0.28;
    if (i === 0) e.guardT = Infinity; // the first ones finish their blow, so you learn what a warning looks like
    e.face = Math.atan2(p.y - y, p.x - x);
    G.enemies.push(e);
  });
}

function updatePrologue(dt) {
  const pr = G.prologue;
  if (pr && pr.state === 'hush') { // the music has stopped; only the ground speaks
    pr.next += dt;
    const beat = [1.6, 3.7, 5.6].filter(t => pr.next > t).length;
    if (beat > pr.beat) { pr.beat = beat; sfx('colossus', 0.12 + beat * 0.1); R.shake = Math.max(R.shake || 0, 1.5 + beat * 1.8); for (const b of G.pickups) if (b.vy !== undefined) b.vy = 0; }
    if (pr.next > 6.6) { pr.state = 'cine'; harrowMorning(prologueWon); }
    return;
  }
  if (!pr || pr.state !== 'fight') return;
  G.clock = 224; // hold the night until it is won
  const alive = G.enemies.filter(e => e.raider && !e.dead).length;
  if (alive) { pr.next = 1.1; findRaiders(dt); return; }
  pr.next -= dt;
  if (pr.next > 0) return;
  if (pr.wave + 1 < prologueWaves().length) {
    prologueWave(pr.wave + 1);
    if (pr.wave === 1) lesson('combo', 'Every third strike in a row is a finisher: it hits all around you', 6);
    if (pr.wave === 2) lesson('deflect', 'Strike a shot out of the air to send it back', 6);
    return;
  }
  // Won. But something heard the star fall, too.
  pr.state = 'hush'; pr.next = 0; pr.beat = 0; G.hush = true; stopMusic();
}
function prologueWon() {
  G.prologue = null; G.hush = false; R.cam.ready = false;
  G.prog.prologue = 'done';
  G.wasNight = false;
  G.prog.gold += 25;
  banner('Haven stands', 'Dawn breaks over the colony');
  sfx('quest');
  saveGame();
  setTimeout(() => { if (G.running) setGoal(true, 0); }, 3200);
}

// A short instruction in the lower third. Each is shown once per session.
function lesson(id, text, secs = 6) {
  G.lessons = G.lessons || {};
  if (G.lessons[id]) return;
  G.lessons[id] = true;
  const el = $('lesson');
  setText(el, text);
  el.classList.remove('hidden', 'show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), secs * 1000);
}

// ---------- Arrivals ----------
// The side of the landing pad with the fewest trees, houses and rocks in the way of a camera.
function clearView(ux, uz) {
  const things = G.zones.flatMap(z => z.decorItems || []).filter(d => d.kind !== 'grass' && Math.hypot(d.x / PX - ux, d.y / PX - uz) < 19);
  const houses = [...colliderGrid.values()].flat().filter(c => c.r > 26 && Math.hypot(c.x / PX - ux, c.y / PX - uz) < 20);
  let view = 2.06, far = 14.6, least = 1e9;
  for (const r of [14.6, 12, 10]) for (let i = 0; i < 24; i++) {
    const o = 2.06 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 24, cx = Math.cos(o), cz = Math.sin(o);
    let n = (14.6 - r) * 0.5 + i * 0.05;
    for (let f = 3; f <= r + 1; f += 0.8) { const u = ux + cx * f, v = uz + cz * f; if (blockedAt(u * PX, v * PX, 20)) n += 2; if (landD(u, v) > (f > r - 2 ? -1.6 : -0.4)) n += 4; }
    for (const d of things) {
      const dx = d.x / PX - ux, dz = d.y / PX - uz, along = dx * cx + dz * cz, off = Math.abs(dx * cz - dz * cx), def = DECOR_DEFS[d.kind] || {}, wide = d.kind === 'crag' ? d.size * 1.1 : def.tall ? 1.7 : def.collide ? 0.8 : 0;
      if (wide && along > 3 && along < r + 1.5 && off < wide + 0.5) n += 3 * (along > r - 5 ? 2 : 1);
    }
    for (const c of houses) { const dx = c.x / PX - ux, dz = c.y / PX - uz, along = dx * cx + dz * cz; if (along > 2 && along < r + 3 && Math.abs(dx * cz - dz * cx) < c.r / PX + 2.2) n += 9; }
    if (n < least) { least = n; view = o; far = r; }
  }
  return { view, far };
}
// Landing on a world: one slow look at its horizon and landmark, then down to the hero.
function arrivalShot(onDone) {
  if (onRoad()) { convoyArrival(onDone); return; } // the ship cannot land on a convoy that never stops
  const W = WORLD.width / PX, p = G.player, x = p.x / PX, z = p.y / PX, a = onGlacius() ? Math.PI : -Math.PI / 2;
  R.cam.yaw = p.angle = a;
  const ship = shipPos(), ux = ship.x / PX, uz = ship.y / PX, { view, far } = clearView(ux, uz);
  const city = onGlacius(); // one house of light in the snow, and what stands behind it
  playCine([
    city ? { dur: 6.4, fov: 50, ...worldCard(),
      at: (t, pos, look) => { const k = easeIO(t); pos.set(176 - k * 27, 47 - k * 25, 98 - k * 34); look.set(72 + k * 20, 17 - k * 4, 32); } } :
    { dur: 2.8, fov: 46, ...worldCard(),
      at: (t, pos, look) => { const k = easeIO(t); pos.set(W * 0.5 - 7 + k * 9, 9.5 - k * 1.5, 6 - k * 4); look.set(W * 0.5 - 4 + k * 3, 17 - k * 1.5, -60); } },
    { dur: 2.6, fov: 44, at: (t, pos, look) => { const b = view - t * 0.06, r = far - t * 1.2; pos.set(ux + Math.cos(b) * r, 1.9, uz + Math.sin(b) * r); look.set(ux, 1.6 + (R.shipFall || 0) * 0.92, uz); } },
    { dur: 1.5, fov: 52, at: (t, pos, look) => { const k = 1 - Math.pow(1 - t, 3); if (city) { pos.set(x + 4 + k * 3.2, 2.2 + k * 1.3, z - 2.4 * (1 - k)); look.set(x - 2 * k, 1.6 + k * 0.6, z); return; } pos.set(x + 2.4 * (1 - k), 2.2 + k * 1.6, z + 4 + k * 3.6); look.set(x, 1.6, z - 1.3 * k); } },
  ], () => { R.cam.ready = false; onDone(); });
}

// ---------- Boss entrances ----------
// name card over a slow push towards the boss, then back to you.
// Captain Raxa stands dark against a dark sky: for her one shot a narrow warm light on her face, the weapon lower, and the small one behind you.
const ENTRY = { e: null, h: new THREE.Vector3(), d: new THREE.Vector3() };
// Her lines of light fall on you: the one lamp of the game, lent to the title.
function titleLamp(T) { const L = R.lantern, q = T.lamp; L.position.set(T.hero[0] + q[0], T.rock + q[1], T.hero[1] + q[2]); L.color.set('#bfe4ff'); L.distance = 9; L.intensity = q[3]; }
function viewEntryLight() { // after every other lamp of the frame (js/world.js); js/kiln.js puts the lantern back as soon as this stops
  if (G.title && TITLE.own) { titleLamp(TITLE); return; } const e = ENTRY.e; if (!e) return; if (!G.cine || e.dead) { e.rests = false; ENTRY.e = null; return; } const v = R.views.get(e), L = R.lantern, { h, d } = ENTRY; if (!v) return;
  if (v.userData.head) v.userData.head.getWorldPosition(h); else h.copy(v.position).setY(v.position.y + v.userData.height * 0.92); h.y += deckAt(h.x, h.z); /* the deck under her is only in the shaders */ d.copy(R.camera.position).sub(h).normalize();
  L.position.set(h.x + d.x * 0.85 - d.z * 0.55, h.y + 0.22, h.z + d.z * 0.85 + d.x * 0.55); L.color.set('#ffb070'); L.distance = 2.3; L.intensity = 9;
}
function bossEntrance(e) {
  if (e.type.id === 'scrap_titan' && !e.landed) { harrowDrop(e, () => { e.landed = true; bossEntrance(e); }); return; }
  const p = G.player;
  const ex = e.x / PX, ez = e.y / PX, a = Math.atan2(e.y - p.y, e.x - p.x);
  const base = deckAt(ex, ez), v = R.views.get(e), size = Math.max(2.6, v ? v.userData.height : (e.type.model.size || e.type.model.scale || 1.4) * 1.9), fly = e.type.fly || 0;
  if (!e.landed) e.spawnT = Math.max(e.spawnT, 0.9);
  e.face = a + Math.PI;
  if (e.type.id === 'syndicate_captain') { ENTRY.e = e; e.rests = true; if (BD.mode === 'follow') { BD.x = p.x - Math.cos(a) * 70; BD.y = p.y - Math.sin(a) * 70; } }
  // Take the side with a clear view, also of a pillar right in front of him (it can hide a man, not a giant); if there is none, film from above the rocks.
  let turn = 0.55, lift = 0, best = 1e9;
  for (const o of [0.55, -0.55, 0.9, -0.9, 0.2, 1.3, -1.3]) { let n = 0; for (const f of size < 3.8 ? [2.75, 2.4, 2.05, 1.6, 1.25, 0.95] : [2.75, 2.4, 2.05, 1.6]) if (blockedAt((ex + Math.cos(a + Math.PI + o) * size * f) * PX, (ez + Math.sin(a + Math.PI + o) * size * f) * PX, f > 1.5 ? 50 : 30)) n++; if (n < best) { best = n; turn = o; } }
  if (best) lift = 2.2;
  const px = p.x / PX, pz = p.y / PX; if (R.aria) R.ariaAt = new THREE.Vector3(px - Math.cos(a) * 3.5, terrainY(px, pz) + 2, pz - Math.sin(a) * 3.5); // her light waits behind you, not in front of his face
  playCine([{ dur: 3.1, fov: 44, title: e.type.name, cap: e.type.id in BOSS_TITLES ? BOSS_TITLES[e.type.id] : 'Syndicate war machine',
    tick: (t, dt) => {
      e.spawnT = Math.max(0, e.spawnT - dt);
      if (!e.roared && t > 0.32) { e.roared = true; shakeCamera(20); sfx('roar'); shockwave(e.x, e.y, 1); R.rings.push({ x: e.x, y: e.y, r: 0, max: 260, life: 0.6, color: e.type.color }); }
    },
    at: (t, pos, look) => {
      const k = easeIO(t), r = size * (2.7 - k * 0.6), b = a + Math.PI + turn - Math.sign(turn) * k * 0.3;
      pos.set(ex + Math.cos(b) * r, base + 0.7 + size * 0.2 + fly * 0.5 + lift, ez + Math.sin(b) * r);
      look.set(ex, base + size * 0.6 + fly, ez);
    } }], () => { e.spawnT = 0; e.bossT = 1.4; R.ariaAt = null; R.cam.ready = false; R.cam.yaw = a; startMusic(); }, { hold: true });
}
const BOSS_TITLES = {
  scrap_titan: 'It swallowed the heart of a starship', frost_colossus: 'Three hundred years of ice around one stopped moment', hive_queen: 'The forest made her. Somebody else made her angry',
  sand_wyrm: 'It has slept under the temple since the Ancients left', syndicate_captain: 'Voss\'s right hand', shade: 'You were dead when you landed',
  admiral_voss: '', // his name is enough: he has just walked beside you (js/walk.js)
};
