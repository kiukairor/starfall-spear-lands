// THE LAST HOUR WITHOUT A STOP. A thing that comes into sight for the first time needs its program (three.js: a shader) on the graphics chip, and the chip takes 0.2 to 0.5 seconds for one of ours.
// Seen for the first time, the ending stood still for more than a second in several places, for three seconds in the black before the window and for ten in the white over Haven.
// So the programs are asked for while something else is on the screen: one at a time, and the next one only when the driver has finished the last (all at once would make the next picture wait for
// the whole lot). Some drivers hold the picture for a tenth of a second or two while they make one, so there is a pause between two of them (aheadMay), and none behind a white or a black screen.
// Pictures go over one in a frame. Nothing of it can be seen or heard, and whatever is not ready in time is simply made when it is needed, as before.
//   what a scene has already, hidden or not   aheadPlan: again and again, for new things keep coming
//   what the last picture will need           the window on Earth is built early (aheadWindow) and waits for its film
//   what the next world needs                 most of it is what this world has, under the other fog (fogKind, js/look.js): aheadHaven
//   who comes when the film is over            aheadFoes
//   the first minutes of a new game            aheadRaid, aheadFirst
//   the first minutes after every landing      aheadLand, aheadFirst
const SOON = { jobs: [], begun: null, more: [], at: 0, scan: 0, had: new WeakMap(), where: '', held: [], stage: '', on: true, made: 0, par: undefined, clock: 0, ts: 0, from: 0, last: -1e9, cut: null, may: false, rush: false, shut: false, shutAt: 0, guests: new Set(), win: null };
const aheadLast = () => !!G.told || stepFrom('keys') && !stepFrom('done'); // the last hour: aheadPlan does it all
const aheadDue = () => SOON.on && !!G.prog && G.running && !G.title && !G.paused && aheadLast() && !!R.renderer && !!R.renderer.compile && !!R.renderer.info.programs && !!POST.rt;

// ---------- One thing at a time ----------
// Which variants of a material there are for three.js: the same matter on a body with bones, on many copies, with colours that have an alpha. (Glass with two sides counts its version up in every picture.)
const aheadMorph = o => !!(o.geometry && o.geometry.morphAttributes && o.geometry.morphAttributes.position);
function aheadKind(o, m, fog) { const g = o.geometry && o.geometry.attributes || {}; return [m.transparent && m.side === THREE.DoubleSide ? 0 : m.version, LIGHT.on ? 1 : 0, fog ? fog.isFogExp2 ? 2 : 1 : 0, o.isInstancedMesh ? 1 : 0, o.isInstancedMesh && o.instanceColor ? 1 : 0, o.isSkinnedMesh ? 1 : 0, g.tangent ? 1 : 0, aheadMorph(o) ? 1 : 0, g.color ? g.color.itemSize : 0, o.isPoints ? 1 : 0].join(); }
const aheadHas = (o, m, S) => { const q = R.renderer.properties.get(m); return !!q.currentProgram && q.__version === m.version && (!m.fog || q.fog === S.fog) && !!q.instancing === !!o.isInstancedMesh && !!q.skinning === !!o.isSkinnedMesh && !!q.morphTargets === aheadMorph(o); };
// Everything of one scene that was not looked at yet. S: which scene (its lights are part of a program), root: only this part of it, hidden: what is switched off too, fog: another one for this once
function aheadList(S, C, { root = S, hidden = true, fog = null, pics = false, only = null, tag = '', hold = false, skip = null } = {}) {
  const now = [], late = [], T = [], pr = R.renderer.properties, put = t => { if (t && t.isTexture && !SOON.had.has(t)) { SOON.had.set(t, ''); if (!t.isRenderTargetTexture && t.version > 0 && t.image && t.image.complete !== false && !pr.get(t).__webglTexture) T.push({ t }); } };
  // Much of a whole world is switched off for good (tools, waves, signs of other chapters). Of that only the dear kinds count, once, and what lies one switch away; in the dragon, the small one, the ship and the five stones everything does.
  const world = S === R.scene && root === S, wood = new Set(world ? (R.decor || []).flatMap(q => q.ims) : []) /* trees, ferns and lakes: switched off only while they are far away */, rare = (o, m, off) => off > 1 || o.isInstancedMesh && !wood.has(o) || !m.isMeshStandardMaterial;
  const look = (o, seen, off) => { if (skip && skip.has(o)) return; seen = seen && o.visible; if (!seen && !hidden) return; if (!o.visible) off++; if (o === DG.view || o === BD.view || o === R.ship || o === PED.view) off = -99;
    for (const m of o.material ? [].concat(o.material) : []) { if (!m || !m.isMaterial || !m.visible || only && !only(m, o) || world && !seen && off > 0 && rare(o, m, off)) continue; const k = tag + S.uuid + aheadKind(o, m, fog || S.fog); let h = SOON.had.get(m); if (!h) SOON.had.set(m, h = new Set()); if (h.has(k)) continue; h.add(k); if (!(seen && !fog && aheadHas(o, m, S))) (seen ? now : late).push({ o, m, S, C, fog, top: root, hold }); if (pics || seen && !fog) { for (const q in m) put(m[q]); if (m.uniforms) for (const q in m.uniforms) put(m.uniforms[q].value); } }
    if (o.customDepthMaterial && o.castShadow && !only && !fog && !(world && !seen && off > 0)) { const m = o.customDepthMaterial, k = tag + S.uuid + 'cast' + aheadKind(o, m, null); let h = SOON.had.get(m); if (!h) SOON.had.set(m, h = new Set()); if (!h.has(k)) { h.add(k); late.push({ o, m, S, C, cast: [].concat(o.material)[0], top: root, hold }); } }
    for (const c of o.children) look(c, seen, off); };
  look(root, true, 0); return now.concat(late, T);
}
const aheadGone = j => { if (!j.top) return false; let o = j.o; while (o !== j.top) if (!(o = o.parent)) return true; return false; }; // taken away in the meantime: nobody needs it
// Hands one material over. The program, if it is one the chip did not have.
function aheadBegin(j) {
  const r = R.renderer, S = j.S, P = r.info.programs, n = P.length, was = r.getRenderTarget(), check = r.debug.checkShaderErrors, fog = S.fog; let all = null;
  if (!navigator.webdriver) r.debug.checkShaderErrors = false; // asking for errors would wait for it
  try { all = Object.prototype.hasOwnProperty.call(S, 'traverse') ? S.traverse : null; S.traverse = f => f(j.o.material === j.m ? j.o : { material: j.m, isInstancedMesh: j.o.isInstancedMesh, instanceColor: j.o.instanceColor, isSkinnedMesh: j.o.isSkinnedMesh, geometry: j.o.geometry }); if (j.fog) S.fog = j.fog; if (j.cast) { S.fog = null; j.m.side = j.cast.shadowSide !== null ? j.cast.shadowSide : [1, 0, 2][j.cast.side]; /* as three.js does when it draws shadows */ } r.setRenderTarget(POST.rt); r.compile(S, j.C); }
  catch (e) { console.warn('ahead', e); } finally { if (all) S.traverse = all; else delete S.traverse; S.fog = fog; r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
  SOON.more = P.slice(n, -1); return P.length > n ? P[P.length - 1] : null; // two at once: glass with two sides is drawn from behind and from in front
}
function aheadReady(p) { // is the driver through with it? The question itself waits for nothing
  const A = SOON, gl = R.renderer.getContext(), t = performance.now() - A.at; if (A.par === undefined) A.par = gl.getExtension('KHR_parallel_shader_compile') || null;
  return !p.program || (A.par ? gl.getProgramParameter(p.program, A.par.COMPLETION_STATUS_KHR) : t > 700);
}
function aheadForget() { SOON.jobs = []; SOON.had = new WeakMap(); SOON.win = null; for (const v of SOON.guests) aheadBye(v); } // another place: everything is looked at again. What has its program already costs next to nothing
// What was begun for the next world with the things of this one would go with them (three.js counts who uses a program): it is held until the next world stands.
function aheadHold(p) { p.usedTimes++; SOON.held.push(p); }
function aheadLet() { const L = R.renderer.info.programs; for (const p of SOON.held) if (p.program && --p.usedTimes === 0) { const i = L.indexOf(p); if (i >= 0) { L[i] = L[L.length - 1]; L.pop(); } p.destroy(); } SOON.held = []; }
// How often. Whoever begins the game right beside the five stones has ten seconds: what Pyra itself needs goes without a pause. Behind white or black, and in the first picture after a cut, nobody can tell; in a film or a talk, where little moves, more often than in the flight. What the next world needs is never asked for while somebody walks.
function aheadDark() { const F = G.flight, full = id => { const e = $(id); return !!e && parseFloat(e.style.opacity || 0) > 0.97; }, L = $('landing'); return !!F && F.white > 0.8 || full('cloud') || full('nightfall') || !!L && L.classList.contains('on'); }
function aheadMay(j) { const A = SOON, still = G.cine || G.dialogue; return A.may || A.rush && !j.hold || A.clock - A.last > (still ? 700 : G.flight ? 1000 : j.hold ? 1e9 : 1500); }
// The last flight and the landing after it begin behind white, and the card has to make programs for their first picture. The white opens only when that picture is really there (on Light it comes later). If it took long, the card stops once more some ten pictures after it, nobody knows why: then the white also waits for twenty pictures and five even ones at the end, never longer than two seconds. Till then, and for a second after, nothing else is wanted of the card.
function aheadCaught(on, go) {
  const r = R.renderer, gl = r && r.getContext && r.getContext(), info = r && r.info && r.info.render, t = performance.now(), A = SOON, gaps = []; let s = null, n = 0, f = 0, was = t, long = 0, at = 0, seen = 0; A.shut = true; Promise.resolve().then(() => { f = info ? info.frame : 0; was = performance.now(); });
  const look = () => {
    const now = performance.now(), ask = on() && gl && gl.fenceSync && now - t < 12000, gap = now - was; was = now; long = Math.max(long, gap); gaps.push(gap); if (gaps.length > 5) gaps.shift(); let wait = ++n < 2;
    if (ask && !s) { wait = true; if (n > 1 && info.frame !== f && !(LIGHT.on && LIGHT.until)) { s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); at = now; } }
    else if (ask && now - at < 2000) { seen++; const top = Math.max(...gaps); wait = gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED || long > 400 && (seen < 20 || top > 50 && top > 2 * Math.min(...gaps)); }
    if (wait) { requestAnimationFrame(look); return; }
    if (s) gl.deleteSync(s); A.shut = false; A.last = A.clock; if (on()) go();
  }; requestAnimationFrame(look);
}
function aheadStep() { // once in every picture, after it was drawn
  if (SOON.shut) return;
  const A = SOON, c = G.cine, shot = c ? c.shots[c.i] : null, cut = !!shot && shot !== A.cut; A.cut = shot;
  if (A.begun) { if (!aheadReady(A.begun) || !A.more.every(aheadReady)) return; for (const p of [A.begun, ...A.more]) if (p.program) p.getUniforms(); A.begun = null; if (A.clock - A.from > 40) A.last = A.clock; /* one that the browser still had is there at once and does not count */ return; }
  A.may = cut || aheadDark();
  const t0 = performance.now(); let j;
  while ((j = A.jobs[0]) && performance.now() - t0 < 2.5) {
    if (!j.t && !j.free && !aheadMay(j)) return;
    if (j.f) { if (!j.free) A.last = A.clock; if (j.f() !== false) A.jobs.shift(); return; } // a piece of work of its own
    A.jobs.shift();
    if (j.t) { if (R.renderer.properties.get(j.t).__webglTexture) continue; R.renderer.initTexture(j.t); return; }
    if (aheadGone(j)) continue; const p = aheadBegin(j); if (p && (j.hold || j.keep)) for (const q of [p, ...A.more]) aheadHold(q); if (p) { A.begun = p; A.at = performance.now(); A.from = A.clock; A.made++; return; }
  }
}

// ---------- What is needed when ----------
// The sky is painted on a strip as a rule, and worked out point by point only while the light changes quickly (moodPano, js/mood.js): the first time is in the middle of a film.
const aheadSky = () => R.sky && R.skyReal && !LIGHT.on ? { visible: true, children: [], material: R.skyReal, geometry: R.sky.geometry } : null;
// Haven, asked for at the five stones and in the last flight. Pyra is still there: its walls, metal, wood and people are the same matter as at home, only under the fog of a world where it can rain.
// What Haven has and Pyra has not: the mark of it that the flight shows, and a few things out of the tables.
function aheadHaven(F) { // F: the flight, if it has begun
  const S = R.scene, C = R.camera, fog = R.fogs && R.fogs[1]; if (!fog || !R.world || !G.planet || G.planet.id === 'haven' || !(lookOf(PLANET_BY_ID.haven).rain > 0)) return [];
  const L = [], o = { fog, tag: 'haven', hold: true }, own = m => (!m.isShaderMaterial || m.fog) && !m.isMeshLambertMaterial && !m.isMeshDepthMaterial, add = (root, key = /./s, more) => L.push(...aheadList(S, C, Object.assign({ root, only: m => own(m) && key.test(m.customProgramCacheKey()) }, o, more))); // (what knows no fog has the same text everywhere: the browser still has it)
  const sky = aheadSky(); if (sky) L.push(...aheadList(S, C, { root: sky, fog, tag: 'haven', hold: true }));
  const box = SOON.geo || (SOON.geo = new THREE.BoxGeometry(1, 1, 1)), clear = SOON.geo4 || (SOON.geo4 = box.clone().setAttribute('color', new THREE.BufferAttribute(new Float32Array(96), 4))); // the second one: colours that can be seen through, as the leaves have them
  const as = (m, inst = false, o = {}) => { if (m && m.isMaterial) L.push({ o: Object.assign({ material: null, isInstancedMesh: inst, instanceColor: null, isSkinnedMesh: false, geometry: box }, o), m, S, C, fog, hold: true, cast: o.cast }); }, std = o => new THREE.MeshStandardMaterial(o);
  as(sculptMaterial('plaster')); as(sculptMaterial('giant')); as(grassMaterial()); for (const m of Object.values(MAT_CACHE)) if (/leafcard$/.test(m.customProgramCacheKey())) { as(m, true); break; }
  const T = TREE_LIB.haven_trees; if (T) for (const m of [T.material, T.farMaterial]) { patchOccluder(m); as(m, true, m === T.farMaterial ? {} : { geometry: clear }); } // as buildDecor does (js/world.js)
  { const both = std({ side: THREE.DoubleSide, vertexColors: true }), sleep = sleepingLight(new THREE.MeshBasicMaterial()); as(both, true); as(both, true, { instanceColor: true }); patchOccluder(sleep); as(sleep, true); as(new THREE.MeshBasicMaterial()); as(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true, { cast: { shadowSide: null, side: THREE.FrontSide } }); } // cloth and leaves in many copies, the old signs in the stones, and the shadows of all of them
  if (typeof HENS === 'object' && typeof henMesh === 'function') as((HENS.mesh = HENS.mesh || henMesh()).material, true);
  { const was = LAND.id; LAND.id = 'haven'; try { as(terrainMaterial('grass', ROCK_COL.haven)); as(terrainMaterial('rock', ROCK_COL.haven, true)); } finally { LAND.id = was; } } // its defines depend on the world
  if (F) add(F.marks.haven, /sculpt|hazy|occtown/); for (const v of [DG.view, BD.view, R.ship]) if (v) add(v); add(S, /^(?!.*(lava|voidgate|starkey|hazy|terrain|sculpt-plate|weave|occscan))/s, { hidden: false, skip: new Set(R.views.values()) }); // the surest first: whoever cuts the flight short has at least these. Not the raiders: they stay here
  return L;
}
// Her hull when it breaks in the last flight (breakHull, js/ending.js): two kinds of matter that nothing else in the sky is made of.
function aheadBreak(F) {
  const L = [], seen = new Set(), M = [scanMaterial('#8a7a68', 'paint', 2, { roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide }), SHIP_LIGHT()];
  if (shipBody(F.model)) { NS.half = NS.half || brokenShip(); NS.half.traverse(o => { if (o.isMesh) L.push({ o: { isInstancedMesh: false, instanceColor: null, isSkinnedMesh: false, geometry: o.geometry }, m: o.material, S: F.scene, C: F.camera, hold: true }); }); M.shift(); }
  F.model.traverse(o => { if (o.isMesh && o.material && !o.material.isShaderMaterial) for (const m of M) { const k = aheadKind(o, m, F.scene.fog) + m.id; if (!seen.has(k)) { seen.add(k); L.push({ o: { isInstancedMesh: false, instanceColor: null, isSkinnedMesh: o.isSkinnedMesh, geometry: o.geometry }, m, S: F.scene, C: F.camera, hold: true }); } } }); return L;
}
// The window on Earth (js/daywindow.js) is a small world of its own. It is built in the white of the landing (js/fifth.js), where nobody sees that a picture is late.
function aheadWindow() { if (SOON.on && typeof dayBuild === 'function' && !DW.live && !R.picture && trueFifth() && !storyFlag('line')) dayBuild(); }
// Whoever lives here comes back when a film is over, all in one picture. One of each kind is made beforehand, only for its matter, and let go again.
function aheadBye(v) { SOON.guests.delete(v); ASIDE.delete(v); freeView(v); }
function aheadFoes() {
  const here = new Set([...R.views.keys()].map(e => e.type && e.type.id)), ids = new Set(); for (const z of ZONES) if (z.planet === G.planet.id) for (const id of z.enemies || []) if (ENEMY_TYPES[id] && !here.has(id)) ids.add(id);
  return [...ids].map(id => ({ hold: true, f: () => { const v = makeEnemyModel(ENEMY_TYPES[id]); SOON.guests.add(v); rimLight(v, { type: ENEMY_TYPES[id] }); if ((v.userData.height || 0) <= 2.8) stepAside(v); // as syncEntities does (js/render3d.js)
    SOON.jobs.splice(1, 0, ...aheadList(R.scene, R.camera, { root: v, hold: true }), { free: true, f: () => aheadBye(v) }); } }));
}
// The flight goes through the ages one after the other: what the next one needs goes first.
function aheadAge(F, o) { for (; o; o = o.parent) for (const set of [F.marks, F.woods]) for (const id in set) if (set[id] === o) { const i = F.plan.findIndex(L => L.k !== 'launch' && L.age === id); return i < 0 ? 49 : i; } return 50; }
function aheadPlan() {
  const A = SOON, F = G.flight, now = performance.now(), at = F ? 'flight' : G.planet.id; if (A.where !== at) { A.where = at; A.stage = ''; A.rush = !F && at !== 'haven'; aheadForget(); if (A.held.length && !F && at !== 'haven') aheadLet(); }
  const S = F ? F.scene : R.scene, C = F ? F.camera : R.camera, j = A.jobs[0]; if (now < A.scan || j && (j.t || j.S === S && !j.hold)) return; A.scan = now + 1500; // what is only wanted later lets the others go first
  const L = aheadList(S, C);
  if (F) {
    if (F.last && !A.stage) { A.stage = 'ages'; const at = new Map(), all = L.splice(0); for (const j of all) { const n = j.o ? aheadAge(F, j.o) : 0; if (n > 49 && (j.o.isInstancedMesh || j.m.isShaderMaterial)) continue; /* rings, rocks and smoke of ordinary flights: they stay away here */ at.set(j, n > 49 ? 1 : n); /* the keys she lets go */ L.push(j); } const B = F.hull ? [] : aheadBreak(F), brk = F.plan.findIndex(L => L.k === 'break'); for (const j of B) at.set(j, brk); L.push(...B); L.sort((a, b) => at.get(a) - at.get(b)); }
    A.jobs = L.concat(A.jobs); if (!A.jobs.length && !A.begun && F.last && A.stage === 'ages') { A.stage = 'haven'; A.jobs = aheadHaven(F); } return;
  }
  A.jobs = L.concat(A.jobs); const sky = aheadSky(); if (sky) A.jobs.push(...aheadList(S, C, { root: sky }));
  if (G.planet.id !== 'haven') { if (A.jobs.length || A.begun) return; A.rush = false; if (G.planet.id !== 'pyra') return; if (!A.stage) { A.stage = 'foes'; A.jobs = aheadFoes(); } else if (A.stage === 'foes') { A.stage = 'haven'; A.jobs = aheadHaven(null); } return; }
  for (const v of [DG.view, BD.view]) if (v) A.jobs.push(...aheadList(R.scene, R.camera, { root: v, pics: true, tag: 'pics' }));
  const W = typeof DW === 'object' && DW.live; if (W && !R.picture && A.win !== W) { A.win = W; A.jobs.unshift(...aheadList(W.scene, W.camera, { pics: true, tag: 'window' })); } // it has a day to be ready
  if (A.jobs.length || A.begun) return; if (A.held.length) aheadLet();
  if (stepIs('morning') && !G.cine && !G.dialogue) aheadWindow(); // whoever has skipped the landing
  if (W && !R.picture) A.jobs = aheadList(W.scene, W.camera, { pics: true, tag: 'window' });
}
// ---------- The first minutes ----------
// The raid on Haven is the first a new player sees of the game, and nothing of it was ever on the chip: the star that falls, the raiders, their shots, the light of a swing, then the walker. Each stopped the game when it came, the first man
// in armour for 0.6 seconds. So one of each stands in the world while the cover is up: dressed one in a picture (50 ms for him), drawn like everything else there, and gone before the first picture of the film. Their programs stay on the
// chip as long as one is on Haven: they went with the last raider, and the next one in the fields stopped the game again. The other kinds of this land follow after the raid, in the quiet: in a film, in a talk, or while nobody is near.
const OPENER = { world: null, stage: '', harrow: null, clear: null, done: new Set(), more: null, t: 0, g: null, late: false }; // done: the kinds that have stood there already; more: what a landing asks for besides, since t
function aheadGuest(id) { // as syncEntities does (js/render3d.js)
  const v = makeEnemyModel(ENEMY_TYPES[id]); rimLight(v, { type: ENEMY_TYPES[id] }); if ((v.userData.height || 0) <= 2.8) stepAside(v); SOON.guests.add(v); if (v.userData.kind === 'sculpt' && BREAKS.has(v.userData.sc.def.hide)) sculptPieces(v.userData.sc); return v;
}
const aheadPass = m => aheadList(POST.scene, POST.cam, { root: { visible: true, children: [], material: m, geometry: POST.quad.geometry }, tag: 'pass' });
function aheadStage(steps, late = false) { // a group of things that stand before the hero while the cover is up. steps(g): what brings them, one per picture; late: they come only when all of the world itself is ready
  if (OPENER.clear) OPENER.clear(); if (!SOON.on || READY.off || !READY.hold || READY.stage) return; aheadForget(); const W = R.world, g = new THREE.Group(), box = g.userData.box = new THREE.PlaneGeometry(1, 1);
  Object.assign(OPENER, { world: W, stage: '', harrow: null, done: new Set(), more: null, g, late }); SOON.where = 'first';
  const put = () => { if (OPENER.g !== g || R.world !== W || !OPENER.clear) return; /* somebody else has the stage by now */ g.position.set(G.player.x / PX, 0, G.player.y / PX - 4); R.scene.add(g); if (late) aheadHidden(); if (!LIGHT.on) for (const j of aheadPass(POST.lens)) { const p = aheadBegin(j); if (p) aheadHold(p); } }; // the last: the soft background of a talk
  readyFirst(late ? () => {} : put, steps(g)); if (late) readyThen(put);
  OPENER.clear = () => { OPENER.clear = OPENER.more = null;
    const pr = R.renderer.properties; g.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) for (const p of (pr.get(m).programs || new Map()).values()) aheadHold(p); });
    R.scene.remove(g); if (OPENER.harrow) g.remove(OPENER.harrow.g); if (g.userData.star) { g.remove(g.userData.star); freeMade(g.userData.star); } box.dispose(); for (const v of [...SOON.guests]) aheadBye(v); if (R.arcs[0]) R.arcs[0].visible = false; if (R.tells[0]) R.tells[0].visible = false;
  };
  readyThen(() => { if (OPENER.clear) OPENER.clear(); }, true); // all is drawn, the film is next
}
function aheadFight(g) { // what every fight brings: the light of a swing, the sign of a blow that is coming, a shot, a burn on the ground, a ring as updateEffects makes it
  const put = m => g.add(new THREE.Mesh(g.userData.box, m)); if (!R.arcs.length) arcMade(); R.arcs[0].visible = tellMesh(0).visible = true; g.add(tracer('#ff8a5a', 1.1)); put(scorchLook()); put(new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
}
const aheadStand = (g, id, i) => { OPENER.done.add(id); const v = aheadGuest(id); v.position.x = 2 * i - 3; g.add(v); };
function aheadRaid() { // from startPrologue (js/cine.js), while the cover stands
  aheadStage(g => [...[...new Set(prologueWaves().flatMap(w => w.types))].map((id, i) => () => aheadStand(g, id, i)), () => { const star = g.userData.star = makeFallingStar(); star.position.set(0, 3, 0); g.add(star); aheadFight(g); if (HARROW_READY()) { OPENER.harrow = buildHarrow(); g.add(OPENER.harrow.g); } }]);
}
// After every other landing, and that is wherever a saved game goes on, the same: until now only what stood in view had its program, and the first blow, the first enemy of a kind and the ship seen from near each stopped the game (0.75 seconds after the raid, 27 Dec 2026).
// Whom the next two minutes can bring, the surest first: the one the task is about, who lives in its zone, who lives nearest. AHEAD_KINDS of them stand behind the cover, no longer than AHEAD_BUILD ms in all; the others follow in the quiet (aheadFirst).
const AHEAD_KINDS = 6, AHEAD_BUILD = 900;
function aheadKinds() {
  const L = [], add = id => { if (ENEMY_TYPES[id] && !L.includes(id)) L.push(id); }, i = MAIN_QUEST.indexOf(currentStep()), p = G.player, here = G.zones || []; for (const q of MAIN_QUEST.slice(Math.max(0, i), i + 2)) if (!q.planet || q.planet === G.planet.id) { const z = here.find(z => z.id === q.zone); if (z) { for (const id of z.enemies || []) add(id); add(q.boss); } }
  const far = z => Math.max(0, Math.hypot(z.cx - p.x, z.cy - p.y)); for (const z of [...here].sort((a, b) => far(a) - far(b))) for (const id of [...(z.enemies || []), ...(isNight() ? z.night || [] : [])]) add(id); return L;
}
function aheadLand() { // from readyWorld (js/ready.js): the world is built, nothing of it is drawn yet. A raid or a ride that begins right after it puts its own things in the place of these
  if (!G.title && TITLEP.key && G.planet && G.planet.id !== TITLEP.planet) titleLet(); // another world than the one of the saved game: nobody will wear these
  if (G.flight || G.title || !R.world || !G.prog || aheadLast()) return; let t = 0;
  aheadStage(g => [() => { t = performance.now(); if (OPENER.g !== g || !G.player) return; aheadFight(g); aheadKinds().slice(0, AHEAD_KINDS).forEach((id, i) => READY.prep.push(() => { if (performance.now() - t < AHEAD_BUILD) aheadStand(g, id, i); })); }], true);
}
// What the world has already but the first look around does not show: the ship from near, what lies behind a hill or is switched off. It is only asked for, together with all the rest, and the cover waits for it (BEGUN, js/ready.js).
function aheadHidden() { const O = OPENER, seen = new Set(); O.more = seen; O.t = performance.now(); if (!READY_BEGIN || BEGUN.off || !readyAsks()) return; for (const j of aheadList(R.scene, R.camera)) if (j.o && !j.cast && !seen.has(j.o)) { seen.add(j.o); BEGUN.todo.push([j.o, R.scene, R.camera, POST.rt]); } }
// But not at any price: a driver that has none of it from an earlier day is at work for seconds. After AHEAD_LONG ms, or when the cover has been up for fifteen seconds, the world opens, and what is missing follows in the quiet. (readyWaits asks this in every picture behind the cover.)
const AHEAD_LONG = 4000, AHEAD_COVER = 15000;
function aheadEnough() { const O = OPENER, t = performance.now(); if (!O.more || t - O.t < AHEAD_LONG && t - READY.t0 < AHEAD_COVER) return; const mine = O.more; BEGUN.todo = BEGUN.todo.filter(q => !mine.has(q[0])); O.done.clear(); SOON.had = new WeakMap(); O.clear(); }
const aheadQuiet = () => G.cine || G.dialogue || !G.kart && OPENER.late && !(G.combatT > 0) /* after a landing in the middle of the story somebody is nearly always near: it is enough that nobody fights */ || !G.kart && !G.enemies.some(e => !e.dead && Math.hypot(e.x - G.player.x, e.y - G.player.y) < 26 * PX);
function aheadFirst() { // the other kinds of the land, one after the other: the body, then its programs
  const A = SOON; if (A.jobs.length || A.begun || OPENER.stage) return; OPENER.stage = 'land'; const ids = new Set(aheadKinds().filter(id => !OPENER.done.has(id)));
  A.jobs = [...ids].map(id => ({ f: () => { const v = aheadGuest(id); A.jobs.splice(1, 0, ...aheadList(R.scene, R.camera, { root: v }).map(j => (j.keep = true, j)), { free: true, f: () => aheadBye(v) }); } })); A.jobs.push(...aheadList(R.scene, R.camera).filter(j => j.o && !j.cast).map(j => (j.keep = true, j)));
}
function aheadOpening() { // in every picture: true while these minutes are its business
  const A = SOON; if (A.where !== 'first') return false; if (!A.on || OPENER.world !== R.world || G.flight || G.title || aheadDue()) { if (OPENER.clear) OPENER.clear(); Object.assign(OPENER, { world: null, harrow: null }); A.where = ''; aheadForget(); aheadLet(); return false; }
  if (G.prologue || G.paused || !G.running || READY.hold || !POST.rt || !A.begun && (OPENER.stage && !A.jobs.length || !aheadQuiet())) return true; aheadFirst(); aheadStep(); return true;
}
{ const run = window.frame; window.frame = function (ts) { run(ts); const A = SOON; A.clock += clamp((ts || 0) - A.ts, 0, 100); A.ts = ts || 0; let first = false; try { readyCutStep(); first = aheadOpening(); } catch (e) { SOON.on = false; aheadForget(); console.warn('ahead, first', e); } if (first) return; if (aheadDue()) { try { aheadPlan(); aheadStep(); } catch (e) { SOON.on = false; aheadForget(); console.warn('ahead', e); } } else if (SOON.where && (G.title || !G.running)) { SOON.where = ''; aheadForget(); aheadLet(); } if (typeof DW === 'object' && DW.live && !R.picture && (G.title || !G.running || !G.planet || G.planet.id !== 'haven' || stepFrom('done') && !G.cine)) dayDrop(); }; }

// ---------- The title ----------
// While the title stands there several things can be made ready for a game that stands on Earth: 0 programs, 1 the clothes of the people at the landing (js/crowdview.js), 2 the new heads. They stand in one queue, and each picture has room for one piece of one of them:
//   titleWork(rank, name, step)   the lower rank comes first. step(ms) does one piece, of ms milliseconds at the most, and answers 'more', or 'wait' when it has nothing to do just now (something is being unpacked, the driver is at work: then the next in the queue has this picture),
//                                 or nothing at all when everything is done: then it is asked again only at the next title
//   titleEarth()                  does that game stand on Earth?
//   titleSave()                   the game the title gets ready for, or null: the one that was begun last, the player's own or the Captain's. Only ever one of them. Read once for each title
//   titleAim(game)                from now on this one: the Captain's list is open, or a place in it is under the pointer (js/captain.js). null: back to the one begun last
// Nothing in the first two seconds, nothing for two seconds after a key or a button, nothing behind a cover, and at most four full pictures in a row are left alone.
const TITLEQ = { L: [], n: 0, on: false, from: 0, full: 0, save: undefined, aims: 0, quiet: 2000, most: 8, log: {} };
function titleWork(rank, name, step) { TITLEQ.L = TITLEQ.L.filter(q => q.name !== name).concat({ rank, name, step, done: false }).sort((a, b) => a.rank - b.rank); }
const TITLE_LAST = 'starfall.last'; { const was = startGame; startGame = function (prog) { try { localStorage.setItem(TITLE_LAST, prog && prog.captain ? 'captain' : 'own'); } catch (e) { /* no store: then it is the player's own */ } return was.apply(this, arguments); }; }
const titleLast = () => captainKnown() && localStorage.getItem(TITLE_LAST) === 'captain' && loadSaveFrom(CAPTAIN_KEY) || loadSaveFrom(SAVE_KEY);
const titleSave = () => (TITLEQ.save === undefined ? (TITLEQ.save = titleLast()) : TITLEQ.save), titleEarth = () => { const s = titleSave(); return !!s && s.planet === 'earth'; };
const titleKey = s => { const D = s && s.earth && s.earth.done || {}; return s ? [s.planet, s.story && s.story.at, !!D.e_lines, !!D.e_bus, s.buddy && s.buddy.zap].join() : ''; }; // what the getting ready hangs on
function titleAim(s) { if (!G.title) return; const Q = TITLEQ, was = titleKey(titleSave()); Q.save = s || undefined; if (titleKey(titleSave()) === was) return; Q.aims++; for (const q of Q.L) q.done = false; /* what was there for another world goes at once, not when its turn comes: never two in memory */ const w = titleSave(); if (TITLEP.key && TITLEP.planet !== (w && w.planet)) titleLet(); if (!titleEarth()) ntAhead(); /* js/newtown.js: only takes the streets down */ }
function titlePiece(ts) { // after every picture
  const Q = TITLEQ; if (!G.title) { Q.on = false; Q.save = undefined; return; } const now = performance.now(); if (!Q.on) { Q.on = true; Q.n++; Q.from = 0; for (const q of Q.L) q.done = false; }
  if (READY.on && !READY.open || READY.building || READY.hold || document.hidden) { Q.from = 0; return; } if (!Q.from) Q.from = now; if (now - Q.from < Q.quiet) return;
  const spent = now - ts; if (spent > 8 && Q.full++ < 4) return; Q.full = 0; const ms = clamp(13 - spent, 4, Q.most); // what is left of a sixtieth of a second
  for (const q of Q.L) { if (q.done) continue; let r; try { r = q.step(ms); } catch (e) { console.warn('title,', q.name, e); } if (r === 'wait') continue; if (r !== 'more') q.done = true; const l = Q.log[q.name] ||= [0, 0, 0], d = performance.now() - now; l[0]++; l[1] += d; l[2] = Math.max(l[2], d); return; } // log: pieces, milliseconds, the longest
}
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (TITLEQ.on) TITLEQ.from = performance.now(); }, true); // whoever does something has the whole picture
{ const was = frame; frame = function (ts) { was(ts); titlePiece(ts); }; }

// ---------- The title: programs ----------
// What the first minutes of the saved game need of the graphics chip: on Earth the list of the town (js/townahead.js), anywhere else the lists of js/aheadlist.js. One program a piece, and the next one only when the driver has finished the last:
// it makes them one after the other anyway, and whoever presses Continue in between waits for one of them and not for the whole lot. three.js throws a program away as soon as nobody wears it, so they are held until the hero is in another world.
const TITLEP = { on: window.__titleAhead !== 0, key: '', planet: '', list: [], jobs: [], begun: [], held: [], W: null, log: [] };
// The scene of a world that is not there yet, as far as the name of a program goes: lamps and the light round about are those of the title, the haze is its own.
function titleWorld(id) { const air = aheadAir(id), S = new THREE.Scene(); S.environment = R.scene.environment; for (const l of R.scene.children) if (l.isLight && l.visible) S.add(l.clone()); for (let n = S.children.filter(l => l.isHemisphereLight).length; n < air.skies; n++) S.add(new THREE.HemisphereLight(0, 0, 0)); const dark = S.clone(); S.fog = new THREE.Fog(0, 1, 2); if (air.rain) S.fog.isFogExp2 = true; dark.environment = S.environment; return { world: S, shadow: dark }; }
function titleLet() { const T = TITLEP, L = R.renderer.info.programs; for (const p of T.held) if (p.program && --p.usedTimes === 0) { const i = L.indexOf(p); if (i >= 0) { L[i] = L[L.length - 1]; L.pop(); } p.destroy(); } for (const j of T.jobs) if (j.f) j.f(); Object.assign(T, { key: '', planet: '', list: [], jobs: [], begun: [], held: [], W: null }); }
function titleMake(e) { // one of a kind, and a piece of work for each of its programs
  const T = TITLEP, S = T.W[e.scene], v = e.make(), seen = new Set(), put = o => { for (const m of o.material ? [].concat(o.material) : []) { const k = m && m.uuid + aheadKind(o, m, S.fog); if (!m || !m.visible || seen.has(k)) continue; seen.add(k); T.jobs.push({ o, m, S, C: R.camera, who: e.who }); } }, look = (o, root) => { if (!root && o.visible === false) return; if (!o.layers || o.layers.test(R.camera.layers)) put(o); /* what only throws a shadow is never drawn with it */ for (const c of o.children || []) look(c); };
  look(v, true); if (!e.real) T.jobs.push({ f: () => aheadBye(v) });
}
function titleAsk() {
  const T = TITLEP, q = titleSave(); if (!T.on || !SOON.on || READY.off || !q || !R.renderer || !R.renderer.compile) return; if (!POST.rt || !R.scene.environment) return 'wait'; if (q.planet === 'earth') { if (T.key) titleLet(); return tahTitle(); }
  if (NT.up && !NT.world) { ntAhead(); return 'wait'; } // the streets of the town come down first; one that is just being laid is laid to its end before
  const key = [TITLEQ.n, TITLEQ.aims, GFX.quality, LIGHT.on].join(); if (T.key !== key) { titleLet(); Object.assign(T, { key, planet: q.planet, list: aheadWanted(q), W: titleWorld(q.planet) }); if (aheadReady({ program: null }) && !SOON.par) T.list = []; /* a browser that cannot say when the driver is through: nothing early */ }
  if (!T.begun.every(aheadReady)) return 'wait'; T.begun = [];
  const j = T.jobs.shift(); if (j && j.f) j.f(); else if (j) {
    const p = aheadBegin(j), old = R.renderer.properties.get(j.m).currentProgram, L = p ? [p, ...SOON.more] : old ? [old] : []; SOON.at = performance.now(); for (const x of L) { x.usedTimes++; T.held.push(x); } // one that is there already is worn by the title, and would go with it
    if (p) { T.begun = L; T.log.push(...L.map(x => [j.who, Math.round(SOON.at), x])); }
  }
  else { const i = T.list.findIndex(e => e.ready()); if (i < 0) return T.list.length ? 'wait' : undefined; titleMake(T.list.splice(i, 1)[0]); }
  return T.jobs.length || T.list.length ? 'more' : undefined;
}
titleWork(0, 'programs', titleAsk); // before all others: a question is one small piece, and while the driver works on it the others have every picture. Behind the clothes, which are at work for a quarter of a minute, not one program was ever asked for
