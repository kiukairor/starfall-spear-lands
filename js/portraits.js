// The faces in the conversation window. Everybody's picture is carried along (assets/portraits.js; the people of the town in assets/named.js): it was taken beforehand from the bodies themselves, by the code below.
// The game used to do that in the first minutes of play, and every person stopped it for 30 to 120 ms. Now only somebody without a picture is still photographed here, once, in the light of the character studio, by a small
// renderer of its own that is thrown away afterwards; until the picture is ready (or without WebGL to spare) the old sign shows.
const FACE = { list: {}, v: -1, studio: null, busy: 0, body: null };
// The shadow of a lamp close to a person: chin on neck, hat on brow. half: metres round the target.
function softShadow(l, half) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.1, far: 14 }); l.shadow.bias = -0.0012; l.shadow.normalBias = 0.012; l.shadow.radius = 5; return l; }
function faceStudio() {
  if (FACE.studio) return FACE.studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  folkBacks(renderer); renderer.debug.checkShaderErrors = !!window.SF_DEBUG; renderer.setPixelRatio(1); renderer.setSize(200, 200, false);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(21, 1, 0.05, 20), light = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l, l.target); return l; };
  scene.environment = studioEnvironment(renderer);
  // A window to one side, the room's light from the other, a thin edge from behind.
  const key = softShadow(light('#ffeedd', 1.55, 2.0, 1.7, 2.6), 0.75); light('#b9cbe0', 0.35, -2.6, 0.6, 2.2); light('#cfdcec', 0.9, -2.0, 2.2, -2.6);
  return FACE.studio = { renderer, scene, cam, key };
}
// The programs of a portrait are begun one after the other, one each time, and the picture is taken when the driver has finished them all: somebody who carries a thing nobody had before needs up to five, and that was a stop of 0.3 s (js/ready.js does the like behind its cover).
function faceBegun(S) {
  const r = S.renderer, gl = r.getContext(), P = r.info.programs, n = P.length, T = S.scene; if (S.ext === undefined) S.ext = READY_BEGIN ? gl.getExtension('KHR_parallel_shader_compile') : null; if (!S.ext) return true;
  if (S.waits !== FACE.body) { S.waits = FACE.body; S.t = performance.now(); S.todo = []; FACE.body.m.traverse(o => { if (o.material && !o.isLight) S.todo.push(o); }); } if (performance.now() - S.t > 4000) return true;
  if (!P.every(q => !q.program || gl.getProgramParameter(q.program, READY_DONE))) return false;
  while (S.todo.length && P.length === n) { const o = S.todo.shift(); T.traverse = f => f(o); try { r.compile(T, S.cam); } finally { delete T.traverse; } } if (P.length === n) return true; gl.flush(); return false;
}
function closeStudio() { if (!FACE.studio) return; FACE.studio.renderer.dispose(); FACE.studio.renderer.forceContextLoss(); FACE.studio = null; }
const faceKept = id => window.SF_ASSETS && (SF_ASSETS['face_town_' + id] || SF_ASSETS['face_' + id]); // town: whoever wears a tall hat there, taken from further away
const faceSlowly = id => { FACE.trying = id; const f = faceOf(id, true); if (FACE.list[id] !== undefined) FACE.trying = null; return !FACE.trying; }; // a little per call, when nobody is waiting for it (js/ready.js)
function faceOf(id, slowly = false) {
  const N = typeof facePortrait === 'function' && facePortrait(id); if (N) return N; // whoever wears a new head (js/look-face.js)
  if (FACE.v !== HUMANS.version) { FACE.v = HUMANS.version; FACE.list = {}; FACE.body = null; }
  if (id in FACE.list) return FACE.list[id]; const img = faceKept(id); if (img) return FACE.list[id] = 'data:image/webp;base64,' + img;
  const n = NPCS.find(q => q.id === id);
  if (!n || !HUMANS.ready || n.sitting && !n.sitting.ready()) return null; if (id in EARTH_FOLK && !n.make) return null; // the town's pictures come with its people (assets/named.js): until then the sign
  FACE.list[id] = null; FACE.taken = (FACE.taken || 0) + 1;
  const sky = FOGU.cloud.slice(); FOGU.cloud.fill(0); // and under no cloud
  const hills = HILL.slice(); // the body shaders stand on the hills of the world you are on
  try {
    const kept = slowly && FACE.body && FACE.body.id === id && FACE.body.v === HUMANS.version ? FACE.body : null; let m, p, folk; FOLK.cover.value = 1; HILL.fill(0);
    if (kept) ({ m, p, folk } = kept); else { m = onGlass(n.sitting ? n.sitting.make() : n.make ? n.make() : makeHumanoid(Object.assign({ weapon: 'none' }, n.model)));
    if (m.userData.kind === 'human') animateHuman(m, { speed: 0 }, 1.3); if (m.userData.act) m.userData.act.set(0, 0); // nobody blinks in a portrait
    m.rotation.y = -0.42; m.updateMatrixWorld(true); folk = m.userData.base && m.userData.base.folk;
    let head = null; m.traverse(o => { if (!head && o.isBone && /head$/i.test(o.name)) head = o; });
    p = head ? head.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 1.6 * (n.model.scale || 1), 0);
    p.y += n.sitting ? n.sitting.up : 0.045; if (n.sitting) p.x += n.sitting.side; if (folk) { m.userData.head.getWorldPosition(p); lookTowards(m, p.x + 0.12, p.y, p.z + 1.3, 0.75, -1); p.y -= 0.03; } }
    if (slowly && !kept) { FACE.body = { id, m, p, folk, v: HUMANS.version }; delete FACE.list[id]; HILL.set(hills); FOGU.cloud.set(sky); return null; } // somebody is dressed in one picture and photographed in the next
    const { renderer, scene, cam, key } = faceStudio(); scene.add(m); m.updateMatrixWorld(true); cam.position.set(p.x + 0.02, p.y + 0.02, p.z + (n.sitting ? n.sitting.far : folk ? 1.2 : 1.42)); cam.lookAt(p.x, p.y - 0.015, p.z); key.target.position.copy(p); key.position.set(p.x + 2.0, p.y + 1.7, p.z + 2.6);
    if (slowly && !(faceBegun(FACE.studio) && readyRender(renderer, scene, cam))) delete FACE.list[id]; else { if (!slowly) { if (renderer.gate) renderer.gate.spent = -1e9; /* somebody waits for it: all in one go (the gate of readyRender was still full from the last person, and the picture stayed empty for good) */ renderer.render(scene, cam); } FACE.list[id] = renderer.domElement.toDataURL('image/png'); if (slowly) FACE.body = null; }
    scene.remove(m);
  } catch (e) { FACE.body = null; console.info('No portrait for', id, e.message); }
  HILL.set(hills); FOGU.cloud.set(sky);
  return FACE.list[id];
}
// One after the other while the title screen or a quiet moment gives the time for it.
function photographPeople() {
  if (!HUMANS.ready || (typeof G !== 'undefined' && G.running && (G.combatT > 0 || G.flight || G.cine || G.prologue || Math.hypot(G.player.vx || 0, G.player.vy || 0) > 10)) || READY.on && !READY.open) { if (!HUMANS.failed) setTimeout(photographPeople, 1500); return; }
  const n = NPCS.find(q => !faceKept(q.id) && !(q.id in EARTH_FOLK) && (FACE.v !== HUMANS.version || !(q.id in FACE.list)) && (!q.sitting || q.sitting.ready()));
  if (!n) { closeStudio(); return; }
  setTimeout(photographPeople, faceSlowly(n.id) ? 260 : 60);
}
