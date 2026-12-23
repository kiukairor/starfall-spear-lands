// The faces in the conversation window: every person is photographed once, in the light of the character studio, by a small
// renderer of its own that is thrown away afterwards. Until a picture is ready (or without WebGL to spare) the old sign shows.
const FACE = { list: {}, v: -1, studio: null, busy: 0 };
function faceStudio() {
  if (FACE.studio) return FACE.studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(1); renderer.setSize(200, 200, false);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(21, 1, 0.05, 20), light = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  scene.environment = studioEnvironment(renderer);
  light('#fff0d8', 2.1, 2.2, 3.2, 3); light('#8fc4ff', 1.5, -3, 2.4, -2.4); light('#dfeaff', 0.35, -2, 1, 4);
  return FACE.studio = { renderer, scene, cam };
}
function closeStudio() { if (!FACE.studio) return; FACE.studio.renderer.dispose(); FACE.studio.renderer.forceContextLoss(); FACE.studio = null; }
function faceOf(id) {
  if (FACE.v !== HUMANS.version) { FACE.v = HUMANS.version; FACE.list = {}; }
  if (id in FACE.list) return FACE.list[id];
  const n = NPCS.find(q => q.id === id);
  if (!n || !HUMANS.ready) return null;
  FACE.list[id] = null;
  const hills = HILL.slice(); // the body shaders stand on the hills of the world you are on
  try {
    const { renderer, scene, cam } = faceStudio(), m = makeHumanoid(Object.assign({ weapon: 'none' }, n.model));
    HILL.fill(0); scene.add(m);
    if (m.userData.kind === 'human') animateHuman(m, { speed: 0 }, 1.3);
    m.rotation.y = -0.42; m.updateMatrixWorld(true);
    let head = null; m.traverse(o => { if (!head && o.isBone && /head$/i.test(o.name)) head = o; });
    const p = head ? head.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 1.6 * (n.model.scale || 1), 0);
    p.y += 0.045; cam.position.set(p.x + 0.02, p.y + 0.02, p.z + 1.42); cam.lookAt(p.x, p.y - 0.015, p.z);
    renderer.render(scene, cam);
    FACE.list[id] = renderer.domElement.toDataURL('image/png');
    scene.remove(m);
  } catch (e) { console.info('No portrait for', id, e.message); }
  HILL.set(hills);
  return FACE.list[id];
}
// One after the other while the title screen or a quiet moment gives the time for it.
function photographPeople() {
  if (!HUMANS.ready || (typeof G !== 'undefined' && G.running && (G.combatT > 0 || G.flight || G.cine))) { if (!HUMANS.failed) setTimeout(photographPeople, 1500); return; }
  const n = NPCS.find(q => FACE.v !== HUMANS.version || !(q.id in FACE.list));
  if (!n) { closeStudio(); return; }
  faceOf(n.id); setTimeout(photographPeople, 260);
}
