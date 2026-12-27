// The Lumen: this is the only place of the game that knows how she is made (js/newlumen.js, assets/newlumen.js).
// Where she cannot be, the old ship of js/models.js stands in everywhere.

const NS = { g: null, load: false, wreck: null, ahead: { key: '', list: [], own: [], next: 0 } };
const shipBody = s => (s && s.userData.lumen) || null; // the LookShip inside a ship pivot; nothing while the old one stands in
function loadShip() {
  if (NS.load) return; NS.load = true; if (!window.SF_ASSETS || !SF_ASSETS.newLumen || typeof LookShip !== 'function') return;
  try { NS.g = lookShipParts(); if (WK.g && WK.g.parent) dressWreck(); } catch (e) { console.warn('The new ship could not be loaded.', e); }
}
// Her white is lit by the sky that stands over her, worked out from its colours: the blurred picture of it lays ribs over a large quiet body.
const SHIP_SPACE = (() => { const c = h => new THREE.Color(h), v = (q, k = 1) => new THREE.Vector3(q.r, q.g, q.b).multiplyScalar(k), low = v(c('#0b0e14'), 2.6), moon = v(c('#2a3440'), 0.12); return [low, low.clone().addScaledVector(moon, 0.4), low.clone().add(moon), v(c('#fff0dc'), 0.28)]; })(); // what spaceEnv() (js/mood.js) is made of
const SHIP_NEBULA = new THREE.Vector3(0.16, 0.21, 0.33), SHIP_DARK = new THREE.Vector3();
// On Pyra the even light comes from the ground as strongly as from the sky, and a white body has no above and below any more. There she takes less of it, least from below, and that in the colour of the ground: dark and warm.
// Less of the lamps, too: the hero's lantern shone her flat from wherever one stood. The side turned to the nearest lava glows, the one turned away lies in shade.
// Lava lies below the paths wherever the ground breaks off and no rock stands (buildAbyss, js/world.js), or in a pool.
const SHIP_FIRE = { world: null, at: new THREE.Vector3(), k: 0 };
function shipFire() { // from where, seen from her place: the first lava in each of 24 directions, the near ones count most
  const F = SHIP_FIRE, S = R.ship.position, pools = G.zones.flatMap(q => q.hazards.filter(h => h.kind === 'lava')), hot = (x, z) => landD(x, z) > 0.3 && wallAt(x, z) < 0.4 || pools.some(h => Math.hypot(h.x / PX - x, h.y / PX - z) < h.r / PX); let near = 0; F.world = R.world; F.at.set(0, 0, 0);
  for (let i = 0; i < 24; i++) for (let d = 3; d < 40; d++) { const a = i / 24 * TAU, c = Math.cos(a), s = Math.sin(a); if (!hot(S.x + c * d, S.z + s * d)) continue; near = near ? Math.min(near, d) : d; F.at.x += c / (d * d); F.at.z += s / (d * d); break; }
  F.at.normalize(); F.at.y = -0.25; F.at.normalize(); F.k = near ? clamp(7 / near, 0.3, 1) : 0;
}
function shipGround(on) {
  const V = LOOKSHIP_GROUND.value.set(1, 1, 1); LOOKSHIP_FIRE.value.set(0, 0, 0); LOOKSHIP_LAMPS.value = 1; if (!on || G.planet.id !== 'pyra' || !R.ship) return; if (SHIP_FIRE.world !== R.world) shipFire(); if (!SHIP_FIRE.k) return;
  const lum = c => 0.21 * c.r + 0.72 * c.g + 0.07 * c.b, c = R.hemi.groundColor, g = Math.max(lum(c), 0.001), k = Math.min(1, 0.30 * lum(R.hemi.color) / g), o = 1 - k; V.set(mix(1, c.r / g, o), mix(1, c.g / g, o), mix(1, c.b / g, o)).multiplyScalar(k);
  LOOKSHIP_LAMPS.value = 0.56; LOOKSHIP_FIREAT.value.copy(SHIP_FIRE.at); LOOKSHIP_FIRE.value.set(1.5, 0.44, 0.14).multiplyScalar(SHIP_FIRE.k);
}
function shipAir(s) {
  const E = s.environment, S = LOOKSHIP_SKY.value; let neb = SHIP_DARK; if (E && ENV.target && E === ENV.target.texture) { LOOKSHIP_AIRON.value = 2; for (let i = 0; i < 5; i++) S[i].fromArray(LIGHT_SKY, 9 + i * 3); }
  else if (E && E === SPACE_ENV) { LOOKSHIP_AIRON.value = 2; SHIP_SPACE.forEach((q, i) => S[i].copy(q)); S[4].copy(SPACE_SUN); neb = SHIP_NEBULA; } else LOOKSHIP_AIRON.value = 0; LOOKSHIP_NEBULA.value.copy(neb); shipGround(s === R.scene);
}
// Behind the cover of a landing (js/ready.js) she is whole, however far away: cabin, pane and flames too. Made only when one came near they stopped the game there, and on Earth they stood in the queue before the things of the race.
const shipCover = () => typeof READY === 'object' && READY.on && !READY.open;
// Every copy moves itself while somebody looks at it: gear, canopy, engines, near and far.
function newBody(look) {
  const L = new LookShip(look === 'broken' ? shipSoot(0.55) : null), at = new THREE.Vector3(); let last = 0; L.look(look).coarse(LIGHT.on); L.down = true; L.whole(shipCover());
  const tick = (r, s, cam) => { shipAir(s); const now = SC_TIME.value; if (now === last) return; const dt = clamp(now - last, 0, 0.1); last = now; L.power.air = L.inFlight ? 1 : nightAmount(); if (L.glaze && L.root.parent) { const up = clamp((L.root.parent.position.y - 3) / 12, 0, 1); for (const m of [L.mat.porcelain, L.mat.seam]) m.color.lerpColors(L.glaze[0], L.glaze[1], up); } const all = shipCover(); L.whole(all); L.distance(all && !L.away ? 0 : cam.position.distanceTo(at.setFromMatrixPosition(L.root.matrixWorld)) * (cam.isPerspectiveCamera ? cam.fov / 50 : 1)); L.update(dt); };
  L.root.traverse(o => { if (o.isMesh) { o.frustumCulled = true; o.onBeforeRender = tick; } }); if (look !== 'broken') L.root.add(potLid(L, look !== 'plain')); return L;
}
// In her side, since before anybody can remember: the lid of a pot. Who mends a starship with a pot lid? On the old hull it is rust; the one of Mira's best pot is glazed, and sits in a ring of gold.
function potLid(L, fine) {
  const g = new THREE.Group(), one = q => { const n = q.attributes.position.count, a = new Uint8Array(n * 2).fill(255); q.setAttribute('aShade', new THREE.BufferAttribute(a, 2, true)); return q; };
  const lid = geo('pot-lid', () => one(mergeAll([placed(new THREE.CylinderGeometry(0.215, 0.222, 0.012, 48), 0, 0.006, 0), placed(new THREE.SphereGeometry(0.205, 40, 10, 0, TAU, 0, 1.0), 0, -0.012, 0, 0, 0, 0, 1, 0.24, 1), placed(new THREE.SphereGeometry(0.033, 20, 14), 0, 0.052, 0, 0, 0, 0, 1, 0.8, 1)]))), ring = geo('pot-ring', () => one(placed(new THREE.TorusGeometry(0.222, 0.0045, 8, 64), 0, 0.012, 0, Math.PI / 2)));
  const m = new THREE.Mesh(lid, fine ? L.mat.porcelain : scanMaterial('#5a3420', 'plaster', 0.6, { roughness: 0.96, metalness: 0.15 })); m.receiveShadow = true; g.add(m); if (fine) g.add(new THREE.Mesh(ring, L.mat.mend));
  g.position.set(0.955, -0.236, 1.99); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.07, 0.996, -0.061).normalize()); return g;
}
// Soot and scraped glaze, for the hull that nobody has mended yet and for the wreck.
const shipSoot = (k, where = '0.7 * smoothstep(-0.9, -1.35, p.z) * smoothstep(-3.0, -1.4, p.z)') => Object.assign(s => {
  s.vertexShader = 'varying vec3 vIn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIn = position;');
  s.fragmentShader = 'varying vec3 vIn; float soH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float soN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(soH(i), soH(i + vec3(1, 0, 0)), f.x), mix(soH(i + vec3(0, 1, 0)), soH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(soH(i + vec3(0, 0, 1)), soH(i + vec3(1, 0, 1)), f.x), mix(soH(i + vec3(0, 1, 1)), soH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n' + `float soRaw = 0.0, soHigh = 0.0;
    #ifndef LITE
    vec3 soCell(vec3 x) { vec3 i = floor(x), f = fract(x); float a = 8.0, b = 8.0, id = 0.0; for (int u = -1; u < 2; u++) for (int v = -1; v < 2; v++) for (int w = -1; w < 2; w++) { vec3 g = vec3(float(u), float(v), float(w)), k = i + g, o = vec3(soH(k), soH(k + 17.3), soH(k + 31.7)), r = g + o - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = o.x; } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
    #endif\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    // It comes from where she broke and from the engines, runs backwards with the wind in long streaks, and thins out.
    // From near it is a powder: its edge falls apart into specks. Where the heat was the glaze has a net of fine cracks with soot in them, and here and there a chip is off and the raw clay shows.
    float soot; { vec3 p = vIn; float wind = soN(p * vec3(7.0, 9.0, 0.45) + 2.0) * 0.6, film = soN(p * vec3(1.5, 2.2, 0.5) + 3.0), grain = 0.0, crack = 0.0, near = 0.0, chip = 0.0;
      float from = max(smoothstep(-2.1, -4.0, p.z), ${where});
      #ifndef LITE
        wind += soN(p * vec3(21.0, 25.0, 0.9)) * 0.28 + soN(p * vec3(60.0, 60.0, 9.0)) * 0.12; float px = length(fwidth(p)); near = 1.0 - smoothstep(0.0012, 0.0045, px);
        if (near > 0.0) { grain = (soN(p * vec3(95.0, 95.0, 40.0)) * 0.35 + soN(p * vec3(290.0, 290.0, 170.0)) * 0.35 + soN(p * vec3(700.0, 700.0, 520.0)) * 0.30 - 0.5) * near;
          float heat = smoothstep(0.30, 0.85, from + 0.9 * (soN(p * vec3(2.6, 2.6, 1.6) + 11.0) - 0.5)); if (heat > 0.0) { vec3 q = p * 30.0; q += (vec3(soN(p * 13.0), soN(p * 13.0 + 5.0), soN(p * 13.0 + 9.0)) - 0.5) * 1.5; vec3 c = soCell(q); float w = max(0.010, px * 30.0 * 0.7); crack = (1.0 - smoothstep(w * 0.3, w * 1.7, c.y - c.x)) * min(1.0, 0.016 / w) * heat * near * (0.35 + 0.65 * c.z); float b = soN(p * 62.0 + 3.0) + 0.16 * soN(p * 210.0); chip = smoothstep(0.985, 1.0, b) * step(0.55, heat) * near; } }
      #else
        wind += 0.20;
      #endif
      soot = smoothstep(0.30, 1.05, from * 1.05 + 0.16 * film + (wind - 0.5) * (0.5 + 0.9 * from * (1.0 - from) * 4.0 * 0.5) + grain * 1.05 * smoothstep(0.02, 0.35, from)); soRaw = chip; soHigh = (soot * (0.6 + grain) * 0.0007 - chip * 0.0012 - crack * 0.0005) * near;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.47, 0.37, 0.27) * (0.85 + 0.5 * grain), chip);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.16, 0.135, 0.12) * (1.0 + 1.5 * grain), soot * ${k.toFixed(2)} * (1.0 - 0.45 * chip)) * mix(vec3(1.0), vec3(0.90, 0.78, 0.64), 2.4 * soot * (1.0 - soot) * ${Math.min(1, k * 1.2).toFixed(2)}) * mix(vec3(1.0), vec3(0.42, 0.35, 0.29), crack * 0.75); }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.95, max(soot, soRaw));').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= 1.0 - max(soot, soRaw);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifndef LITE
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float d = dot(sx, a); normal = normalize(abs(d) * normal - sign(d) * (dFdx(soHigh) * a + dFdy(soHigh) * b)); }
      #endif`);
}, { key: 'soot' + k }); // k: how black; where: 1 at the break, falling to 0 (on Haven: the old crack behind the cockpit)
function makeNewShip(look, broken) { // the same shape as makeShipModel gives: a pad, and the ship on it as userData.ship
  const g = new THREE.Group(), ship = new THREE.Group(), L = newBody(broken ? 'broken' : look); mesh(cyl(4.6, 4.9, 0.16, 40), mat('#5c5f62', { rough: 0.9, tex: 'stone' }), 0, 0.08, 0, g).receiveShadow = true;
  g.add(ship); ship.add(L.root); ship.position.y = 1.2; L.root.position.y = 0.006; g.userData.ship = ship; ship.userData.lumen = L; L.parked();
  if (broken) { L.glow(0, 0, 0, 0); L.canopy(true, true).petals(1, true); ship.rotation.set(0.03, 0, 0.05); ship.position.y = 1.16; } return g;
}
// Verdant is painted in patches (js/paint.js), and only a figure is drawn with care. She is one: under the broad brush her quiet white crumpled like paper, and her glaze was dull. Without the edge of light that people have there: it washed her out.
const SHIP_NOEDGE = { value: new Float32Array(4) };
function shipFigure(root) {
  const L = shipBody(root.userData.ship); if (L && G.planet.id === 'verdant') for (const k in L.mat) { const m = L.mat[k]; if (!m.isMaterial) continue; const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.defines = Object.assign({}, m.defines, { FIGURE: '' });
    m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.uniforms.uFigEdge = SHIP_NOEDGE; }; m.customProgramCacheKey = () => key + '-figure'; }
  if (L && G.planet.id === 'verdant') { L.glaze = [new THREE.Color('#e2d9c4'), new THREE.Color('#86837b')]; L.mat.porcelain.color.copy(L.glaze[0]); L.mat.seam.color.copy(L.glaze[0]); } return root; // the painted light is a dim one: a lighter glaze under the leaves, or she is grey there; a darker one up in the sun, or she has no form
}
function engineFit(ship, list) { // the flames and halos of a film or a flight, made to the size of her engines: they come out between the petals, not over them
  const L = shipBody(ship); if (!L) return list; for (const f of L.flames) f.removeFromParent(); L.flames = [];
  for (const q of list) for (const [o, k, z] of q.jet ? [[q, 0.55, -4.0], [q.jet, 0.56, -3.72]] : [[q, 0.56, -3.72]]) { const g = new THREE.Group(); g.position.set(o.position.x, o.position.y, z); g.scale.set(k, k, 1); ship.add(g); o.position.set(0, 0, 0); g.add(o); } return list;
}
// You, in the seat, hands on the grips: when she takes off and when she flies. Posed once, for the body moves with the ship; not on Light.
function shipPilot(ship) {
  const L = shipBody(ship); if (!L || LIGHT.on || !HUMANS.ready || !G.prog) return; const who = makeHeroModel(G.prog.avatar), u = who.userData; who.traverse(o => { if (o.isMesh) o.castShadow = false; }); L.seat(who); L.root.updateWorldMatrix(true, false); sitDown(who, 0); who.updateMatrixWorld(true);
  if (u.hands && u.base && u.base.sockets) for (const s of ['R', 'L']) { const x = s === 'R' ? -1 : 1; holdShaft(u, s, L.root.localToWorld(new THREE.Vector3(0.345 * x, 0.070, 0.404)), new THREE.Vector3(-0.10 * x, 1, 0.28).transformDirection(L.root.matrixWorld), 1, null, fistRound(u, s, 0.018).hollow); closeRound(u, s, 0.018); }
  const b = u.head && u.head.parent; if (b && b.isBone) { b.parent.updateWorldMatrix(true, false); const q = b.parent.getWorldQuaternion(new THREE.Quaternion()), left = new THREE.Vector3(1, 0, 0).transformDirection(L.root.matrixWorld); b.quaternion.premultiply(q.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(left, 0.42)).multiply(q)); } // the back leans, the eyes look ahead
}
// Her body as a drawing: the lines in which a plane at z cuts her left half; and the hoop of her left handle.
function shipRibs(z) {
  const { p, i } = NS.g.part['dark/under'], at = new Map(), next = new Map(), cut = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!at.has(k)) { const t = (z - p[a * 3 + 2]) / (p[b * 3 + 2] - p[a * 3 + 2]); at.set(k, new THREE.Vector3(mix(p[a * 3], p[b * 3], t), mix(p[a * 3 + 1], p[b * 3 + 1], t), z)); next.set(k, []); } return k; };
  for (let n = 0; n < i.length; n += 3) { const T = [i[n], i[n + 1], i[n + 2]], e = []; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if (p[a * 3 + 2] > z !== p[b * 3 + 2] > z) e.push(cut(a, b)); } if (e.length === 2) { next.get(e[0]).push(e[1]); next.get(e[1]).push(e[0]); } }
  const out = [], seen = new Set(); for (const ends of [true, false]) for (const [k, q] of next) { if (seen.has(k) || ends && q.length > 1) continue; const l = []; let c = k; while (c !== undefined) { seen.add(c); const v = at.get(c); if (!l.length || v.distanceTo(l[l.length - 1]) > 0.08) l.push(v); c = next.get(c).find(x => !seen.has(x)); } if (!ends && l.length > 2) l.push(l[0].clone()); if (l.length > 3) out.push(l); } return out;
}
function shipHoop() { const { p } = NS.g.part['light/handle'], out = [], n = p.length / 3; for (let k = 0; k + 8 <= n; k += 8) { const v = new THREE.Vector3(); for (let j = 0; j < 8; j++) v.add(TK.a.set(p[(k + j) * 3], p[(k + j) * 3 + 1], p[(k + j) * 3 + 2])); v.multiplyScalar(1 / 8); if (!out.length || v.distanceTo(out[out.length - 1]) > 0.16) out.push(v); } return out; }
function shipLegs(ship, down, now) { // the one place where legs are drawn in or let down, for both ships
  const L = shipBody(ship); if (L) { if (L.down !== down || now) { L.down = down; L.gear(down, now); if (!down) L.canopy(false, now); } return; }
  ship.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height === 1.1) o.visible = down; });
}
// Who arrives on Earth far away from her does not wait behind the cover for her cabin and her clear pane. What the cover has not made of her is made one at a time while one walks, after everything else of the town (js/inside.js), and the pane with it: from afar nothing wears it.
function shipAway(root) { const L = shipBody(root.userData.ship), p = G.player, s = shipPos(); if (L && G.planet.id === 'earth' && shipCover() && !G.cine && !(G.landT > 0) && dist(p.x, p.y, s.x, s.y) > (LIGHT.on ? 31 : 62) * PX) { L.away = true; L.far(true); } }
function shipTown(root) { const L = shipBody(root.userData.ship), M = L && L.mesh; townAhead({ traverse: f => { root.traverse(o => { if (!L || !LIGHT.on || o !== M.petalrim && o !== M.screen) f(o); }); if (L) f(Object.create(M.lid, { material: { value: L.mat.pane } })); } }, true); }
// While the star map is open the game stands still behind it: now the programs are made that nobody has needed before the take-off, one at a time: the fire of her engines, and you in the light of the pane.
function shipAhead(L) {
  const A = NS.ahead, now = performance.now(), key = [R.world.uuid, G.prog.avatar, GFX.quality].join(); if (A.key !== key) {
    A.key = key; A.next = now + 150; for (const m of A.own.splice(0)) m.dispose(); const j = jet(new THREE.Group(), 0, 0, 0, 0.27, '#4aa4ff'), who = []; A.list = [[j, j.material]];
    if (!LIGHT.on && HUMANS.ready && R.hero) { R.hero.traverse(o => { if (o.isSkinnedMesh && o.visible) who.push(Object.create(o, { material: { value: o.material, writable: true } })); }); L.faceLight({ traverse: f => who.forEach(f) }); for (const o of who) if (/-pane/.test(o.material.customProgramCacheKey())) { A.own.push(o.material); A.list.push([o, o.material]); } } } // the one who stands beside her, without touching them
  if (A.list.length && now > A.next && POST.rt) { const n = R.renderer.info.programs.length; blGive(A.list); A.next = now + (R.renderer.info.programs.length > n ? 150 : 20); }
}
// On the pad: she comes down on her engines, stands on her feet, and opens when you come close.
function standShip(ship) {
  const L = shipBody(ship); if (!L) { ship.position.y += Math.sin(viewTime() * 1.5) * 0.08; return; }
  const p = G.player, s = shipPos(), near = dist(p.x, p.y, s.x, s.y) < 7.5 * PX && !(G.landT > 0) && !G.cine; if (G.landT > 0) shipLegs(ship, G.landT < 2.4, G.landT > 4.4); else if (!L.down) shipLegs(ship, true, true);
  if (G.starMap) shipAhead(L); L.engines(G.landT > 0.7 ? 0.75 : 0, G.landT > 4.4); if (near !== !!L.open) { L.open = near; L.canopy(near); }
}

function brokenShip() { // the last flight: she breaks behind the cockpit, and falls away in two halves. Dark, sooty, every crack open: so she will lie on a hill of Haven one day. Cut ahead of time (js/ahead.js)
  if (NS.half) { const g = NS.half; NS.half = null; return g; } const g = new THREE.Group(), L = newBody('broken'); L.flying().engines(0, true); L.glow(0, 0, 0, 0); L.split(true); g.add(L.root); return g;
}

// ---------- The wreck on Pyra ----------

// Nose down in the rock, the left handle gone, and every crack still open: the same cracks that are gold later.
class ShipWreck {
  constructor() {
    const L = this.L = new LookShip(shipSoot(0.88, '(1.0 - clamp((1.55 - p.x) / 1.5, 0.0, 1.0)) * smoothstep(2.9, 0.9, p.z)')), M = L.mat; this.root = new THREE.Group(); this.ship = new THREE.Group(); this.root.add(this.ship); this.ship.add(L.root); this.ship.position.set(0, 0.86, 0); this.ship.rotation.set(0.15, 0, -0.24, 'YXZ'); L.root.position.y = 0.006;
    L.look('broken').gear(false, true); M.porcelain.color.set('#746e65'); M.seam.color.copy(M.porcelain.color); L.petals(1, true).wing(false); L.glow(0, 0, 0, 0); L.update(0); L.canopy(true, true).update(0); L.lid.rotation.x = 0.33; L.mesh.aria.visible = false; for (const f of L.flames) f.visible = false; this.root.traverse(o => { if (o.isMesh) o.onBeforeRender = (r, s) => shipAir(s); });
    const w = L.lost, box = new THREE.Box3(), v = new THREE.Vector3(); for (const m of w.children) { const I = m.geometry.index.array, P = m.geometry.attributes.position; for (let i = 0; i < I.length; i += 7) box.expandByPoint(v.fromBufferAttribute(P, I[i])); } w.removeFromParent(); w.visible = true; w.position.copy(box.getCenter(v)).negate(); const n = new THREE.Group(); n.add(w);
    this.pieces = { wingL: { node: n, lie: { p: new THREE.Vector3(0, 0.5, 0), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0.16)) } } }; this.aria = new THREE.Group(); this.aria.position.set(...L.anchors.aria); L.root.add(this.aria); this.line = M.light.color; this.cold = M.light.userData.cold; this.flicker(0);
  }
  far(on) { this.L.cab.visible = !on; return this; }
  flicker(t) { const n = Math.sin(t * 13.7) * Math.sin(t * 5.1 + 1) + Math.sin(t * 47) * 0.35, on = n > -0.15 && Math.sin(t * 0.9) > -0.55; this.line.copy(this.cold).multiplyScalar(on ? 0.16 + 0.06 * n : 0.004); return on ? 1 : 0; } // 1 while her line of light still burns
}
function shipWreck() { return NS.g ? NS.wreck || (NS.wreck = new ShipWreck()) : null; }
function wreckPiece(name) { const W = shipWreck(), P = W && W.pieces[name]; if (!P) return null; const n = P.node.clone(true), g = new THREE.Group(); n.position.set(0, 0, 0); n.quaternion.identity(); n.traverse(o => { if (o.isMesh) o.onBeforeRender = (r, s) => shipAir(s); }); g.add(n); return g; }
// Her right handle, as it hangs in the museum on Glacius: torn off long ago, the glaze gone dull.
function shipRelic() {
  if (!NS.g) return null; const L = new LookShip(shipSoot(0.5, '1.0 - clamp((abs(p.x) - 1.5) / 1.3, 0.0, 1.0)')); L.look('broken').glow(0, 0, 0, 0); L.update(0); L.mat.porcelain.color.set('#77736a'); L.mat.seam.color.copy(L.mat.porcelain.color);
  const w = L.part((x, y, z) => -x - 2.62 - 0.06 * Math.sin(z * 17 + 1) - 0.05 * Math.sin(z * 41 + y * 15)), box = new THREE.Box3(), v = new THREE.Vector3(), t = new THREE.Group(), g = new THREE.Group();
  for (const m of w.children) { const I = m.geometry.index.array, P = m.geometry.attributes.position; for (let i = 0; i < I.length; i += 7) box.expandByPoint(v.fromBufferAttribute(P, I[i])); m.castShadow = false; m.onBeforeRender = (r, s) => shipAir(s); }
  w.position.copy(box.getCenter(v)).negate(); t.add(w); t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); g.add(t); g.rotation.z = 0.05; return g;
}
function seeThrough(root) { // between you and the camera the wreck dissolves
  const M = new Map(); root.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.transparent) return; let m = M.get(o.material); if (!m) { M.set(o.material, m = o.material.clone()); if (o.material.onBeforeCompile) m.onBeforeCompile = o.material.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(o.material, 'customProgramCacheKey')) m.customProgramCacheKey = o.material.customProgramCacheKey; patchOccluder(m, true); } o.material = m; });
}
function dressWreck() { // the new wreck in the place of the old one
  const W = shipWreck(), g = WK.g; if (!W) return; g.clear(); g.add(W.root); W.root.position.set(0, 0, 0);
  WK.body = W; seeThrough(W.root); g.updateMatrixWorld(true); if (WK.lampG) { W.aria.getWorldPosition(WK.lampG.position); WK.lampG.position.y = Math.max(0.55, WK.lampG.position.y); WK.lampG.position.x += WK_DIR.x * 0.12; WK.lampG.position.z += WK_DIR.z * 0.12; }
  WK.wing.clear(); const w = wreckPiece('wingL'); w.quaternion.copy(W.pieces.wingL.lie.q); w.position.y = W.pieces.wingL.lie.p.y; seeThrough(w); WK.wing.add(w); WK.wing.position.y = 0; WK.wing.rotation.set(0, WK_YAW + 0.7, 0);
  if (WK.run) { const t = g.localToWorld(new THREE.Vector3(0, 0.6, -3.1)); WK.run.position.copy(t); }
}
