// THE LAST HOUR WITHOUT A STOP. A thing that comes into sight for the first time needs its program (three.js: a shader) on the graphics chip, and the chip takes 0.2 to 0.5 seconds for one of ours.
// Seen for the first time, the ending stood still for more than a second in several places, for three seconds in the black before the window and for ten in the white over Haven.
// So the programs are asked for while something else is on the screen: one at a time, and the next one only when the driver has finished the last (all at once would make the next picture wait for
// the whole lot). Pictures go over one in a frame. Nothing is drawn here, nothing of it can be seen or heard, and whatever is not ready in time is simply made when it is needed, as before.
//   what a scene has already, hidden or not   aheadPlan: again and again, for new things keep coming
//   what the last picture will need           the window on Earth is built early (aheadWindow) and waits for its film
//   what the next world needs                 most of it is what this world has, under the other fog (fogKind, js/look.js): aheadHaven
const SOON = { jobs: [], begun: null, at: 0, scan: 0, had: new WeakMap(), where: '', held: [], stage: '', on: true, made: 0, par: undefined };
const aheadDue = () => SOON.on && !!G.prog && G.running && !G.title && !G.paused && (!!G.told || stepFrom('keys') && !stepFrom('done')) && !!R.renderer && !!R.renderer.compile && !!R.renderer.info.programs && !!POST.rt;

// ---------- One thing at a time ----------
// Which variants of a material there are for three.js: the same matter on a body with bones, on many copies, with colours that have an alpha. (Glass with two sides counts its version up in every picture.)
const aheadMorph = o => !!(o.geometry && o.geometry.morphAttributes && o.geometry.morphAttributes.position);
function aheadKind(o, m, fog) { const g = o.geometry && o.geometry.attributes || {}; return [m.transparent && m.side === THREE.DoubleSide ? 0 : m.version, LIGHT.on ? 1 : 0, fog ? fog.isFogExp2 ? 2 : 1 : 0, o.isInstancedMesh ? 1 : 0, o.isInstancedMesh && o.instanceColor ? 1 : 0, o.isSkinnedMesh ? 1 : 0, g.tangent ? 1 : 0, aheadMorph(o) ? 1 : 0, g.color ? g.color.itemSize : 0, o.isPoints ? 1 : 0].join(); }
const aheadHas = (o, m, S) => { const q = R.renderer.properties.get(m); return !!q.currentProgram && q.__version === m.version && (!m.fog || q.fog === S.fog) && !!q.instancing === !!o.isInstancedMesh && !!q.skinning === !!o.isSkinnedMesh && !!q.morphTargets === aheadMorph(o); };
// Everything of one scene that was not looked at yet. S: which scene (its lights are part of a program), root: only this part of it, hidden: what is switched off too, fog: another one for this once
function aheadList(S, C, { root = S, hidden = true, fog = null, pics = false, only = null, tag = '', hold = false } = {}) {
  const now = [], late = [], T = [], pr = R.renderer.properties, put = t => { if (t && t.isTexture && !SOON.had.has(t)) { SOON.had.set(t, ''); if (!t.isRenderTargetTexture && t.version > 0 && t.image && t.image.complete !== false && !pr.get(t).__webglTexture) T.push({ t }); } };
  const look = (o, seen) => { seen = seen && o.visible; if (!seen && !hidden) return;
    for (const m of o.material ? [].concat(o.material) : []) { if (!m || !m.isMaterial || !m.visible || only && !only(m, o)) continue; const k = tag + S.uuid + aheadKind(o, m, fog || S.fog); let h = SOON.had.get(m); if (!h) SOON.had.set(m, h = new Set()); if (h.has(k)) continue; h.add(k); if (!(seen && !fog && aheadHas(o, m, S))) (seen ? now : late).push({ o, m, S, C, fog, top: root, hold }); if (pics || seen && !fog) { for (const q in m) put(m[q]); if (m.uniforms) for (const q in m.uniforms) put(m.uniforms[q].value); } }
    if (o.customDepthMaterial && o.castShadow && !only && !fog) { const m = o.customDepthMaterial, k = tag + S.uuid + 'cast' + aheadKind(o, m, null); let h = SOON.had.get(m); if (!h) SOON.had.set(m, h = new Set()); if (!h.has(k)) { h.add(k); late.push({ o, m, S, C, cast: [].concat(o.material)[0], top: root, hold }); } }
    for (const c of o.children) look(c, seen); };
  look(root, true); return now.concat(late, T);
}
const aheadGone = j => { if (!j.top) return false; let o = j.o; while (o !== j.top) if (!(o = o.parent)) return true; return false; }; // taken away in the meantime: nobody needs it
// Hands one material over. The program, if it is one the chip did not have.
function aheadBegin(j) {
  const r = R.renderer, S = j.S, P = r.info.programs, n = P.length, was = r.getRenderTarget(), check = r.debug.checkShaderErrors, fog = S.fog; let all = null;
  if (!navigator.webdriver) r.debug.checkShaderErrors = false; // asking for errors would wait for it
  try { all = Object.prototype.hasOwnProperty.call(S, 'traverse') ? S.traverse : null; S.traverse = f => f(j.o.material === j.m ? j.o : { material: j.m, isInstancedMesh: j.o.isInstancedMesh, instanceColor: j.o.instanceColor, isSkinnedMesh: j.o.isSkinnedMesh, geometry: j.o.geometry }); if (j.fog) S.fog = j.fog; if (j.cast) { S.fog = null; j.m.side = j.cast.shadowSide !== null ? j.cast.shadowSide : [1, 0, 2][j.cast.side]; /* as three.js does when it draws shadows */ } r.setRenderTarget(POST.rt); r.compile(S, j.C); }
  catch (e) { console.warn('ahead', e); } finally { if (all) S.traverse = all; else delete S.traverse; S.fog = fog; r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
  return P.length > n ? P[P.length - 1] : null;
}
function aheadReady(p) { // is the driver through with it? The question itself waits for nothing
  const A = SOON, gl = R.renderer.getContext(), t = performance.now() - A.at; if (A.par === undefined) A.par = gl.getExtension('KHR_parallel_shader_compile') || null;
  return !p.program || (A.par ? gl.getProgramParameter(p.program, A.par.COMPLETION_STATUS_KHR) : t > 700);
}
function aheadForget() { SOON.jobs = []; SOON.had = new WeakMap(); } // another place: everything is looked at again. What has its program already costs next to nothing
// What was begun for the next world with the things of this one would go with them (three.js counts who uses a program): it is held until the next world stands.
function aheadHold(p) { p.usedTimes++; SOON.held.push(p); }
function aheadLet() { const L = R.renderer.info.programs; for (const p of SOON.held) if (p.program && --p.usedTimes === 0) { const i = L.indexOf(p); if (i >= 0) { L[i] = L[L.length - 1]; L.pop(); } p.destroy(); } SOON.held = []; }
function aheadStep() { // once in every picture, after it was drawn
  const A = SOON; if (A.begun) { if (!aheadReady(A.begun)) return; if (A.begun.program) A.begun.getUniforms(); A.begun = null; return; }
  const t0 = performance.now(); let j;
  while ((j = A.jobs[0]) && performance.now() - t0 < 2.5) {
    if (j.f) { if (j.f() !== false) A.jobs.shift(); return; } // a piece of work of its own
    A.jobs.shift();
    if (j.t) { if (R.renderer.properties.get(j.t).__webglTexture) continue; R.renderer.initTexture(j.t); return; }
    if (aheadGone(j)) continue; const p = aheadBegin(j); if (p && j.hold) aheadHold(p); if (p) { A.begun = p; A.at = performance.now(); A.made++; return; }
  }
}

// ---------- What is needed when ----------
// The sky is painted on a strip as a rule, and worked out point by point only while the light changes quickly (moodPano, js/mood.js): the first time is in the middle of a film.
const aheadSky = () => R.sky && R.skyReal && !LIGHT.on ? { visible: true, children: [], material: R.skyReal, geometry: R.sky.geometry } : null;
// Haven, asked for in the last flight. Pyra is still there, though nobody looks at it: its walls, metal, wood and people are the same matter as at home, only under the fog of a world where it can rain.
// What Haven has and Pyra has not: the mark of it that the flight shows, and a few things out of the tables.
function aheadHaven(F) {
  const S = R.scene, C = R.camera, fog = R.fogs && R.fogs[1]; if (!fog || !R.world || !G.planet || G.planet.id === 'haven' || !(lookOf(PLANET_BY_ID.haven).rain > 0)) return [];
  const L = [], o = { fog, tag: 'haven', hold: true }, add = (root, only) => L.push(...aheadList(S, C, Object.assign({ root }, o)).filter(j => j.m && only.test(j.m.customProgramCacheKey())));
  const sky = aheadSky(), box = SOON.geo || (SOON.geo = new THREE.BoxGeometry(1, 1, 1)), clear = SOON.geo4 || (SOON.geo4 = box.clone().setAttribute('color', new THREE.BufferAttribute(new Float32Array(96), 4))); // the second one: colours that can be seen through, as the leaves have them
  const as = (m, inst = false, o = {}) => { if (m && m.isMaterial) L.push({ o: Object.assign({ material: null, isInstancedMesh: inst, instanceColor: null, isSkinnedMesh: false, geometry: box }, o), m, S, C, fog, hold: true, cast: o.cast }); }, std = o => new THREE.MeshStandardMaterial(o);
  as(sculptMaterial('plaster')); as(sculptMaterial('giant')); as(grassMaterial()); for (const m of Object.values(MAT_CACHE)) if (/leafcard$/.test(m.customProgramCacheKey())) { as(m, true); break; }
  const T = TREE_LIB.haven_trees; if (T) for (const m of [T.material, T.farMaterial]) { patchOccluder(m); as(m, true, { geometry: clear }); as(m, true); } // as buildDecor does (js/world.js)
  { const both = std({ side: THREE.DoubleSide, vertexColors: true }), sleep = sleepingLight(new THREE.MeshBasicMaterial()); as(both, true); as(both, true, { instanceColor: true }); patchOccluder(sleep); as(sleep, true); as(new THREE.MeshBasicMaterial()); as(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true, { cast: { shadowSide: null, side: THREE.FrontSide } }); } // cloth and leaves in many copies, the old signs in the stones, and the shadows of all of them
  if (typeof HENS === 'object' && typeof henMesh === 'function') as((HENS.mesh = HENS.mesh || henMesh()).material, true);
  { const was = LAND.id; LAND.id = 'haven'; try { as(terrainMaterial('grass', ROCK_COL.haven)); as(terrainMaterial('rock', ROCK_COL.haven, true)); } finally { LAND.id = was; } } // its defines depend on the world
  add(F.scene, /sculpt|hazy|occtown/); for (const v of [DG.view, BD.view, R.ship]) if (v) add(v, /./s); add(S, /^(?!.*(lava|voidgate|starkey|hazy|terrain))/s); if (sky) add(sky, /./s); // the surest first: whoever cuts the flight short has at least these
  return L;
}
// Her hull when it breaks in the last flight (breakHull, js/ending.js): two kinds of matter that nothing else in the sky is made of.
function aheadBreak(F) {
  const L = [], seen = new Set(), M = [scanMaterial('#8a7a68', 'paint', 2, { roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide }), SHIP_LIGHT()];
  F.model.traverse(o => { if (o.isMesh && o.material && !o.material.isShaderMaterial) for (const m of M) { const k = aheadKind(o, m, F.scene.fog) + m.id; if (!seen.has(k)) { seen.add(k); L.push({ o: { isInstancedMesh: false, instanceColor: null, isSkinnedMesh: o.isSkinnedMesh, geometry: o.geometry }, m, S: F.scene, C: F.camera, hold: true }); } } }); return L;
}
// The window on Earth (js/daywindow.js) is a small world of its own. It is built in the white of the landing (js/fifth.js), where nobody sees that a picture is late.
function aheadWindow() { if (SOON.on && typeof dayBuild === 'function' && !DW.live && !R.picture && trueFifth() && !storyFlag('line')) dayBuild(); }
function aheadPlan() {
  const A = SOON, F = G.flight, now = performance.now(), at = F ? 'flight' : G.planet.id; if (A.where !== at) { A.where = at; aheadForget(); } const S = F ? F.scene : R.scene, C = F ? F.camera : R.camera, j = A.jobs[0]; if (now < A.scan || j && (j.t || j.S === S)) return; A.scan = now + 1500; // what is only wanted later lets the others go first
  A.jobs = aheadList(S, C).concat(A.jobs);
  if (F) { if (F.last && !F.hull && A.stage !== 'break' && A.stage !== 'haven') { A.stage = 'break'; A.jobs.push(...aheadBreak(F)); return; } if (!A.jobs.length && !A.begun && F.last && A.stage !== 'haven') { A.stage = 'haven'; A.jobs = aheadHaven(F); } return; }
  const sky = aheadSky(); if (sky) A.jobs.push(...aheadList(S, C, { root: sky })); if (G.planet.id !== 'haven') { A.stage = ''; return; }
  for (const v of [DG.view, BD.view]) if (v) A.jobs.push(...aheadList(R.scene, R.camera, { root: v, pics: true, tag: 'pics' }));
  if (A.jobs.length || A.begun) return; if (A.held.length) aheadLet();
  if (stepIs('morning') && !G.cine && !G.dialogue) aheadWindow(); // whoever has skipped the landing
  const W = typeof DW === 'object' && DW.live; if (W && !R.picture) A.jobs = aheadList(W.scene, W.camera, { pics: true, tag: 'window' });
}
{ const run = window.frame; window.frame = function (ts) { run(ts); if (aheadDue()) { try { aheadPlan(); aheadStep(); } catch (e) { SOON.on = false; aheadForget(); console.warn('ahead', e); } } else if (SOON.where && (G.title || !G.running)) { SOON.where = ''; aheadForget(); aheadLet(); } if (typeof DW === 'object' && DW.live && !R.picture && (G.title || !G.running || !G.planet || G.planet.id !== 'haven' || stepFrom('done') && !G.cine)) dayDrop(); }; }
