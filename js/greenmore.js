// Verdant for the curious. Nothing in here is needed for the story, and all of it is worth finding:
//   Kiri reads the ground (three trails of painted footprints) · the pump by the swamp and the Firefly Tree, which wait for Zapachou ·
//   the pilot's hat, fetched by the cub · a lily for the chief · a child's drawing · a shower that makes the colours run
Object.assign(GREEN_SAYS, {
  V23: ['aria', 'Zapachou is pointing. He has never pointed before. He is very proud.'],
  V50: ['kiri', 'I used to hunt. Now I only read. Three went through here this morning. Find where they sleep.'],
  V51: ['kiri', 'All three. You read better than you fight. Do not pull that face, it is praise.'],
  V52: ['nalu', 'For me? Chiefs do not wear flowers. This chief does.'],
  V53: ['aria', 'The cub has a hat. It is the pilot\'s. I think the pilot would say yes.'],
  V55: ['nalu', 'Rain. Walk slowly. The colours are wet.'],
});
const KIRI_TRAILS = [
  { color: '#2f7fe0', at: [73, 49.5], name: 'A Den With a View', text: 'Somebody big sleeps here, with one ear up. She has the cub\'s nose. She knows where it is, and with whom.', gain: () => { revealMap(73, 49.5, 46); return 'Map of the land around you'; } },
  { color: '#f07a1e', at: [93.6, 18.6], name: 'A Hollow Bed', text: 'He has walked all night to be on time for the drums, and now he is asleep. Beside him: something for the way back.', gain: () => { G.prog.potions = (G.prog.potions || 0) + 1; return '+1 medkit'; } },
  { color: '#e0409a', at: [98.6, 50.4], name: 'The Nest of Shiny Things', text: 'Buttons, a spoon, half a watch. It has collected everything the sky ever dropped, and it sleeps on top.', gain: () => { G.prog.gold += 180; return '+180 credits'; } },
];
const PUMPS = [{ x: 120.9, z: 24.4 }, { x: 36.4, z: 103.2, wakes: 1 }];
const greenTracks = () => { const c = greenChapter(); return c.tracks; };

function greenMoreBuild() {
  const M = GREEN.more = { t: 0, trails: [], pumps: [], rain: 0, next: 95 }, c = greenChapter();
  for (const q of PUMPS) { const s = greenClear(q.x, q.z, 1.1), on = q.wakes && c.pump, g = makePylon('toxic pump', !!on); greenProp(g, s.x, s.z); g.rotation.y = q.wakes ? 0.7 : -2.2; addCollider({ x: s.x * PX, y: s.z * PX, r: 0.85 * PX }); M.pumps.push({ g, ...s, wakes: q.wakes }); if (q.wakes) PAWS.push({ id: 'pump4', world: R.world, x: s.x * PX, y: s.z * PX, r: 170, when: () => !!zapWith() && !greenChapter().pump, use: () => pumpWakes(M.pumps[1]) }); }
  { const f = RIFTS.verdant[0]; PAWS.push({ id: 'firefly', world: R.world, x: f.x * PX, y: f.z * PX, r: 170, when: () => !!zapWith() && !anomState(G.prog).uses.v_fire, use: () => { BD.show = 1.6; BD.glow = 4; BD.fluff = 1.4; buddyClip('charge', true); mrrp(1.2); useRift(anomState(G.prog), f); } }); }
  { const q = G.zones.flatMap(z => z.places).find(o => o.id === 'v_moth'); if (q && chapterHas('v_queen')) { q.text = 'Six people under a big yellow flower. Somebody has drawn the flower in again. The paint is still wet.'; if (!c.moth) { c.moth = 1; delete G.prog.found.v_moth; } } }
  tracksBuild();
}
function pumpWakes(P) { // it runs backwards, and drinks the black water again
  const c = greenChapter(); if (c.pump) return; c.pump = 1; BD.x = P.x * PX; BD.y = (P.z + 0.9) * PX; BD.show = 2; BD.glow = 5; BD.fluff = 1.5; buddyClip('discharge', true); sparkAt(P.x * PX, P.z * PX, 1.2, 2); sfx('charge'); shakeCamera(5); P.run = 5;
  for (let i = 1; i < 9; i++) setTimeout(() => { if (GREEN.world === R.world) { burst(P.x * PX, P.z * PX, i % 2 ? '#7fd0e8' : '#bfeaff', 12, 1.6); gfS(() => voice('square', 120 + (i % 2) * 40, 90, 0.12, 0.07, 0, 0, 0.01)); } }, i * 420);
  setTimeout(() => { if (GREEN.world !== R.world) return; G.prog.gold += 160; placeCard('Zapachou has woken it', 'The Pump That Runs Backwards', 'It drinks the black water and gives back clear. After a while a frog says something about it.', '+160 credits'); sfx('quest'); for (let i = 0; i < 4; i++) gfS(() => { voice('square', 210, 150, 0.09, 0.05, 0.7 + i * 0.32, -0.3, 0.01); voice('square', 260, 180, 0.07, 0.04, 0.8 + i * 0.32, 0.4, 0.01); }); saveGame(); }, 3900);
}

// ---------- Kiri's three trails ----------

function pawPicture() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; const dab = (a, b, r, s) => { x.beginPath(); x.ellipse(a, b, r, r * s, 0, 0, TAU); x.fill(); }; dab(32, 42, 13, 0.8); for (const [a, b, r] of [[15, 27, 6], [26, 17, 6.5], [39, 17, 6.5], [50, 27, 6]]) dab(a, b, r, 1.3); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { x.globalAlpha = 0.35; dab(Math.random() * 64, Math.random() * 64, 1 + Math.random() * 1.6, 1); } return track(new THREE.CanvasTexture(c)); }
function tracksBuild() {
  const M = GREEN.more, n = greenTracks(); M.sleepers = []; if (n === undefined) return; KIRI_TRAILS.forEach((t, i) => { const s = greenClear(...t.at, 0.9), kind = ['cub', 'lizard', 'spore'][i], q = gfAdd(kind, s.x, s.z, { size: [1.5, 0.95, 0.6][i], a: 1 + i * 2, sit: 1, act: 'sit', sleeps: 1 }); M.sleepers.push(q);
    const g = new THREE.Group(), straw = mat(['#7a9a4a', '#8a6a3a', '#c8a860'][i], { rough: 1 }); const ring = mesh(geo('gf-bed', () => { const r = new THREE.TorusGeometry(1.05, 0.2, 7, 26); r.rotateX(Math.PI / 2); return r; }), straw, 0, 0.1, 0, g); ring.scale.set(1.15, 0.9, 1); const bed = mesh(geo('gf-bed2', () => new THREE.CylinderGeometry(1, 1, 0.08, 24)), straw, 0, 0.04, 0, g); bed.scale.x = 1.15; if (i === 2) for (let k = 0; k < 9; k++) { const b = mesh(k % 3 ? geo('gf-coin', () => new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12)) : geo('gf-bead', () => new THREE.OctahedronGeometry(0.09, 0)), mat(['#ffd54a', '#8fe9ff', '#ff9ad0'][k % 3], { rough: 0.2, metal: 0.4 }), Math.cos(k * 2.4) * 0.85, 0.2, Math.sin(k * 2.4) * 0.7, g); b.rotation.set(k, k * 2, 0); } if (i === 1) { const d = gfDrumShape(0.26, 0.3, '#3d6fb0'); d.position.set(1.0, 0.05, 0.9); g.add(d); } greenProp(g, s.x, s.z); });
}
function stepTracks(dt, h) {
  const M = GREEN.more, n = greenTracks(); if (n === undefined) return; if (!M.trails.length && GUIDE.grid && GUIDE.grid.done && GUIDE.grid.world === R.world && !(n === 7)) { // the way of each, over open ground
    const k = greenPos(NPC_BY_ID.kiri) || npcPos(NPC_BY_ID.kiri), sx = k.x / PX, sz = k.y / PX + 1.6; KIRI_TRAILS.forEach((t, i) => { const e = M.sleepers[i], way = trailWay(trailField(GUIDE.grid, e.x, e.z), sx, sz), pts = []; let left = 1.2 + i * 0.3; for (let j = 0; j + 1 < way.length; j++) { const [ax, az] = way[j], [bx, bz] = way[j + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); while (left < l) { const s = pts.length % 2 ? 0.17 : -0.17, o = (i - 1) * 0.5; pts.push([ax + Math.cos(a) * left - Math.sin(a) * (s + o), az + Math.sin(a) * left + Math.cos(a) * (s + o), a]); left += 0.62; } left -= l; } M.trails.push(pts); }); M.dirty = 1; }
  KIRI_TRAILS.forEach((t, i) => { const q = M.sleepers[i]; if (!q) return; const d = Math.hypot(h.x - q.x, h.z - q.z); q.sit = 1; q.v = 0; q.nodTo = 0.7 + Math.sin(GREEN.t * 1.3 + i) * 0.08; if (d < 14 && Math.random() < dt * 0.9) R.particles.push({ x: q.x + 0.2, y: 1.0, z: q.z, vx: 0.12, vy: 0.4, vz: 0, life: 1.6, max: 1.6, size: 0.12, color: new THREE.Color('#ffffff'), grav: 0 });
    if (!(greenTracks() & 1 << i) && d < 3.1 && greenFree()) { const c = greenChapter(); c.tracks |= 1 << i; const g = t.gain(); placeCard('Kiri\'s trail', t.name, t.text, g); sfx('quest'); bell(659, 0.4); bell(988, 0.3, 0.14); burst(q.x * PX, q.z * PX, t.color, 18, 1); M.dirty = 1; saveGame(); if (c.tracks === 7) setTimeout(() => { if (GREEN.world === R.world) toast('All three. Kiri will want to hear it.', '#c8ff6a', 6000); }, 5200); } });
}
CHAPTER_TALK.kiri = () => { if (G.planet.id !== 'verdant' || !chapterHas('v_drum')) return false; const c = greenChapter(), n = c.tracks; if (n === undefined) { playDialogue([GREEN_SAYS.V50], () => { c.tracks = 0; tracksBuild(); toast('Follow the painted footprints', '#c8ff6a'); saveGame(); }); return true; } if (n !== 7) { playDialogue([GREEN_SAYS.V50]); return true; } if (c.kiri) return false; playDialogue([GREEN_SAYS.V51], () => { c.kiri = 1; giveReward({ gold: 350, weapon: 'plasma_katana' }); sfx('quest'); saveGame(); }); return true; };
CHAPTER_TALK.nalu = () => { const c = greenChapter(); if (G.planet.id !== 'verdant' || !c.lilies || c.naluLily) return false; playDialogue([GREEN_SAYS.V52], () => { c.naluLily = 1; c.lilies--; G.prog.gold += 100; toast('+100 credits', '#ffd54a'); sfx('quest'); saveGame(); }); return true; };

// ---------- The cub and the hat ----------

function hatShape() { const g = new THREE.Group(), l = mat('#8a4f2a', { rough: 0.7 }), w = mat('#efe2c4', { rough: 0.95 }), s = mat('#c8ccd0', { rough: 0.25, metal: 0.7 }), b = mat('#7fc8f0', { rough: 0.1 }); mesh(geo('gf-hat', () => new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI * 0.52)), l, 0, 0, 0, g); const r = mesh(geo('gf-hat2', () => { const q = new THREE.TorusGeometry(1, 0.14, 7, 24); q.rotateX(Math.PI / 2); return q; }), w, 0, 0.02, 0, g); r.scale.set(1, 1, 1); for (const k of [-1, 1]) { const f = mesh(geo('gf-flap', () => { const q = new THREE.SphereGeometry(0.42, 10, 8); q.scale(0.35, 1.3, 0.8); return q; }), l, k * 0.98, -0.42, 0, g); f.rotation.z = k * 0.25; const e = mesh(geo('gf-gog', () => { const q = new THREE.TorusGeometry(0.27, 0.08, 6, 16); return q; }), s, k * 0.32, 0.5, 0.82, g), i = mesh(geo('gf-gog2', () => new THREE.CircleGeometry(0.25, 16)), b, k * 0.32, 0.5, 0.86, g); e.rotation.x = i.rotation.x = -0.5; } return g; }
function stepHat(dt, h) {
  const c = greenChapter(), q = GREEN.cub, M = GREEN.more; if (c.hat || !lineHas(q) && !M.hat) return; const D = [85, 41], d = Math.hypot(h.x - D[0], h.z - D[1]);
  if (!M.hat) { if (d < 6.5 && greenFree() && G.prog.found.v_drop) { const tree = G.zones.flatMap(z => z.decorItems || []).filter(o => /tree|palm/.test(o.kind) && Math.hypot(o.x / PX - D[0], o.y / PX - D[1]) < 9).sort((a, b) => Math.hypot(a.x / PX - D[0], a.y / PX - D[1]) - Math.hypot(b.x / PX - D[0], b.y / PX - D[1]))[0]; M.hat = { t: 0, x: tree ? tree.x / PX : D[0] + 1.2, z: tree ? tree.y / PX : D[1] }; lineLeave(q); gfVoice(q, 'glad'); } return; }
  const H = M.hat; if (!H.up) { const g = Math.hypot(H.x - q.x, H.z - q.z); H.t += dt; if (g > 0.75 && H.t < 5) { gfWalk(q, H.x, H.z, 5.4, dt, 1); return; } H.up = 0.01; H.a = Math.atan2(q.z - H.z, q.x - H.x); return; }
  H.up += dt; const k = H.up, y = k < 1.3 ? easeIO(k / 1.3) * 4.1 : k < 2.8 ? 4.1 : Math.max(0, 4.1 - (k - 2.8) * (k - 2.8) * 9); q.x = H.x + Math.cos(H.a) * 0.55; q.z = H.z + Math.sin(H.a) * 0.55; q.a = H.a + Math.PI; q.y = y; q.v = k < 1.3 ? 3 : 0; q.act = k < 1.3 ? 'walk' : 'stand'; if (k > 1.3 && k < 2.8 && Math.random() < dt * 20) puff(q.x * PX, q.z * PX, '#8ac850', 3.6); if (k > 2.2) M.worn = 1;
  if (k > 2.8 && y <= 0) { q.y = 0; M.hat = null; c.hat = 1; burst(q.x * PX, q.z * PX, '#ffe0a0', 14, 0.8); gfVoice(q, 'glad'); q.hop = 0.5; lineJoin(q, 0.55); greenSay('V53'); saveGame(); }
}

// ---------- Rain, and Zapachou's nose ----------

function stepShower(dt, h) { // a short one every few minutes
  const M = GREEN.more; if (G.cine || chapterHas('v_pot') && !chapterHas('v_queen')) { M.rain = Math.max(0, M.rain - dt); return; } if (M.rain > 0) { M.rain -= dt; const n = npcPos(NPC_BY_ID.nalu); if (Math.hypot(h.x - n.x / PX, h.z - n.y / PX) < 14 && !remarksBusy()) greenSay('V55'); } else if ((M.next -= dt) < 0) { M.next = 170 + Math.random() * 90; M.rain = 24; }
}
function greenWeather(want) { return GREEN.world === R.world && GREEN.more && GREEN.more.rain > 1 ? 'rain' : want === 'rain' ? 'leaves' : want; } // js/render3d.js asks
function stepNose(dt, h) { // he smells who is pretending, and stands there with one paw up
  const S = GREEN.S, z = zapWith(); if (!z || !S || S.phase !== 'hide' || chapterHas('v_hide') || BD.lead || !greenFree()) return; const g = greenSpot('ring'); if (Math.hypot(h.x - g.x, h.z - g.z) > 10 || (S.nose = (S.nose || 2.5) - dt) > 0) return; S.nose = 5;
  const s = S.slots.filter(q => q.who >= 0 && !GREEN.spores[q.who].found).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0]; if (!s) return; const a = Math.atan2(h.z - s.z, h.x - s.x); BD.lead = { x: (s.x + Math.cos(a) * 1.3) * PX, y: (s.z + Math.sin(a) * 1.3) * PX, t: 9, z: 'green' }; mrrp(1.1); greenSay('V23'); S.pounce = s;
}
function nosePounce() { const S = GREEN.S; if (!S || S.phase !== 'hide' || !S.pounce || !zapWith() || GREEN.spores[S.pounce.who].found || Math.hypot(BD.x / PX - S.pounce.x, BD.y / PX - S.pounce.z) > 3.2) return false; const s = S.pounce; S.pounce = null; BD.lead = null; BD.x = s.x * PX; BD.y = s.z * PX; yelp(); shroomLook(s); return true; }
function stepBark(h) { const L = greenLake(), c = greenChapter(), M = GREEN.more; if (!zapWith() || !L || c.lily || chapterHas('v_lily') || !(G.player.depth > 0.6)) return; const f = lakeFinds(L).find(o => o.id === 'vl_lily'); if (!f) return; const over = Math.hypot(h.x - f.x / PX, h.z - f.y / PX) < 1.3; if (over && !M.bark) { yelp(); BD.show = 0.6; BD.glow = 3; } M.bark = over; }

function stepGreenMore(dt) { if (!GREEN.more || G.cine) return; const h = greenHero(); GREEN.more.t += dt; stepTracks(dt, h); stepHat(dt, h); stepShower(dt, h); stepNose(dt, h); stepBark(h); }
function viewGreenMore(dt) {
  const M = GREEN.more, c = greenChapter(); if (!M) return; M.wet = damp(M.wet || 0, M.rain > 1 ? 1 : 0, 0.8, dt); lookFx.wet = M.wet;
  for (const P of M.pumps) { const w = P.g.userData.crystal; if (P.wakes && c.pump && w) (w.userData.wheel || w).rotation.z -= dt * 1.7; else if (w && !w.userData.wheel) w.rotation.z += dt * 0.5; }
  if (M.trails.length && greenTracks() !== undefined) { if (!M.prints) { const n = M.trails.reduce((a, t) => a + t.length, 0), g = track(new THREE.PlaneGeometry(0.42, 0.42)); g.rotateX(-Math.PI / 2); const m = M.prints = new THREE.InstancedMesh(g, track(new THREE.MeshBasicMaterial({ map: pawPicture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), Math.max(1, n)); m.frustumCulled = false; const col = new THREE.Color(); let i = 0; M.trails.forEach((t, k) => t.forEach(([x, z, a]) => { dummy.position.set(x, 0.05, z); dummy.rotation.set(0, -a - Math.PI / 2, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i++, col.set(KIRI_TRAILS[k].color)); })); dummy.rotation.set(0, 0, 0); R.world.add(m); }
    if (M.dirty) { M.dirty = 0; const m = M.prints, col = new THREE.Color(); let i = 0; M.trails.forEach((t, k) => t.forEach(() => m.setColorAt(i++, col.set(greenTracks() & 1 << k ? '#d8d4c4' : KIRI_TRAILS[k].color)))); m.instanceColor.needsUpdate = true; } }
  const b = GREEN.cub && GREEN.cub.body, B = b && b.u && b.u.bones; if ((c.hat || M.worn) && b instanceof CubBody) { if (b.bones.hat && (!GREEN.hat || GREEN.hat.parent !== b.bones.hat)) { const s = GREEN.hat = hatShape(); s.scale.setScalar(0.1); s.rotation.set(-0.1, 0, 0.14); b.wear(s); } } else if ((c.hat || M.worn) && B && B.head && (!GREEN.hat || GREEN.hat.parent !== B.head)) { const s = GREEN.hat = hatShape(); s.scale.setScalar(0.105); s.position.set(0, 0.125, 0.02); s.rotation.set(-0.12, 0, 0.16); B.head.add(s); }
  if (c.naluLily) { const v = R.npcViews.find(o => o.npc.id === 'nalu'), s = v && v.model.userData.head; if (s && !v.model.userData.lily) { const list = []; lilyShape((g, a, e) => { const q = dvTint(g, a, e); list.push(q); return q; }, (pts, r, n = 10, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, k), '#3f7cff', '#bfe0ff'); const m = v.model.userData.lily = new THREE.Mesh(dvJoin(list), track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }))); m.scale.setScalar(0.4); m.position.set(0.1, 0.13, 0.02); m.rotation.set(0.1, 0, -0.5); s.add(m); } }
}
