// The smith's forge on Pyra, cold for nine thousand years: where a paw print shines on the ground your friends can do something for you.
// Dracofour lights it (the whistle, or E), and in the ashes lies the Magma Cleaver.
//   prog.kiln.forge = 1 lit, 2 the axe is yours

const FORGE = { world: null };
const forgeState = () => (G.prog.kiln || (G.prog.kiln = {}));
function pawTexture() {
  if (FORGE.tex) return FORGE.tex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 12;
  for (const [x, y, w, h, a] of [[64, 82, 25, 20, 0], [27, 58, 10, 14, -0.45], [49, 36, 10, 15, -0.14], [79, 36, 10, 15, 0.14], [101, 58, 10, 14, 0.45]]) { g.beginPath(); g.ellipse(x, y, w, h, a, 0, TAU); g.fill(); }
  FORGE.tex = new THREE.CanvasTexture(c); return FORGE.tex;
}
function layForge() {
  FORGE.world = R.world; FORGE.g = null; if (G.planet.id !== 'pyra') return; const q = G.zones.flatMap(z => z.places).find(o => o.id === 'p_song'), s = q && (freeSpot(q.x + 40, q.y + 150, 50, 74) || freeSpot(q.x, q.y, 200, 60)); if (!s) return;
  const g = FORGE.g = new THREE.Group(), stone = scanMaterial('#2b2428', 'stone', 1.4, { roughness: 0.95 }), ash = mat('#4a4244', { rough: 1 }), list = [], r = seededRandom(5); FORGE.x = s.x; FORGE.y = s.y; g.position.set(s.x / PX, 0, s.y / PX);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) { const a = (i + row * 0.5) / 12 * TAU; if (a > 1.0 && a < 2.1 && row) continue; list.push(placed(new THREE.BoxGeometry(0.42 + r() * 0.08, 0.27, 0.3), Math.cos(a) * 0.92, 0.12 + row * 0.26, Math.sin(a) * 0.92, 0, Math.PI / 2 - a, (r() - 0.5) * 0.08)); }
  const m = mesh(mergeAll(list), stone, 0, 0, 0, g); m.castShadow = m.receiveShadow = true; mesh(new THREE.SphereGeometry(0.84, 18, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.42, 1), ash, 0, 0.16, 0, g).receiveShadow = true;
  FORGE.coals = [[0.3, 0.1], [-0.34, 0.22], [0.05, -0.38], [-0.1, 0.42], [0.42, -0.3]].map(([x, z], i) => { const c = makeCoal(1.1 + i * 0.12); c.position.set(x, 0.46, z); g.add(c); return c; });
  FORGE.axe = makeWeaponModel(WEAPONS.magma_cleaver); FORGE.axe.position.set(0, 1.05, 0); FORGE.axe.rotation.set(Math.PI - 0.22, 0.6, 0.16); g.add(FORGE.axe); FORGE.halo = glow('#ff8a34', 4.6, 0, 0.8, 0, g, 0); FORGE.halo.material = FORGE.halo.material.clone();
  FORGE.paw = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pawTexture(), color: FRIEND.kiln.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); FORGE.paw.position.set(1.0, 0.05, 1.9); g.add(FORGE.paw);
  addCollider({ x: s.x, y: s.y, r: 40 }); R.world.add(g);
  PAWS.push({ id: 'forge', world: R.world, x: s.x, y: s.y, r: 240, when: () => !forgeState().forge && kilnWith() && !(G.combatT > 0), use: lightForge });
}
function lightForge() {
  if (forgeState().forge || FORGE.fire) return; FORGE.fire = true; const e = { x: FORGE.x, y: FORGE.y, dead: true, type: {} }; if (DG.mode !== 'follow') dragonRoar(0.6); else { DG.a = Math.atan2(FORGE.x / PX - DG.x, FORGE.y / PX - DG.z); dragonClip('act', true, 0.08); }
  spitAt(e, () => { FORGE.fire = false; const f = forgeState(); f.forge = 1; sfx('boom', 0.6); shakeCamera(9); shockwave(FORGE.x, FORGE.y, 0.8); burst(FORGE.x, FORGE.y, '#ffb050', 60, 1); mrrpKiln(1.1); toast('Something is lying in the ashes.', '#ffd9a0', 6000, true); saveGame(); });
}
function takeCleaver() {
  const f = forgeState(); f.forge = 2; const had = G.prog.weapons.includes('magma_cleaver'); sfx('chest'); burst(FORGE.x, FORGE.y, '#ff9a4a', 40, 1);
  if (had) { G.prog.gold += 300; toast('A second Magma Cleaver. The smith would want it used: 300 credits.', '#ffd98a', 6000); } else { grantWeapon('magma_cleaver', !unarmed()); banner('Magma Cleaver', unarmed() ? 'It waits for you with your other weapons' : 'Forged in Pyra. It burns what it cuts'); }
  saveGame();
}
function stepForge() {
  if (FORGE.world !== R.world) layForge(); if (!FORGE.g) return; const p = G.player, d = dist(p.x, p.y, FORGE.x, FORGE.y), n = forgeState().forge || 0;
  if (d < 150 && !G.cine && !G.dialogue && !(G.combatT > 0) && !G.kart) { if (n === 0 && kilnWith() && !FORGE.fire) G.nearPlace = { kind: 'odd', text: `ask ${DRAGON_NAME} to light the forge`, use: lightForge }; else if (n === 1) G.nearPlace = { kind: 'odd', text: 'pull the axe out of the ashes', use: takeCleaver }; }
}
function viewForge(dt) {
  if (!FORGE.g || FORGE.world !== R.world) return; const c = R.camera.position, near = Math.hypot(c.x - FORGE.x / PX, c.z - FORGE.y / PX) < 60, n = forgeState().forge || 0, f = n ? 0.85 + 0.15 * Math.sin(viewTime() * 9) * Math.sin(viewTime() * 5.3) : 0; FORGE.g.visible = near; if (!near) return;
  FORGE.coals.forEach((q, i) => coalHeat(q, n ? 0.75 + 0.25 * Math.sin(viewTime() * 4 + i * 2) : 0.02)); FORGE.halo.material.opacity = 0.55 * f; FORGE.axe.visible = n === 1; FORGE.paw.visible = !n && kilnWith(); FORGE.paw.material.opacity = 0.5 + 0.3 * Math.sin(viewTime() * 2.6);
  if (n && Math.random() < dt * 22) R.particles.push({ x: FORGE.x / PX + rand(-0.5, 0.5), y: 0.6, z: FORGE.y / PX + rand(-0.5, 0.5), vx: rand(-0.2, 0.2), vy: rand(1, 2.6), vz: rand(-0.2, 0.2), life: 0.9, max: 0.9, size: rand(0.05, 0.16), color: new THREE.Color(Math.random() < 0.5 ? '#ffb050' : '#ff6a20'), grav: 0 });
}
