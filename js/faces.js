// The one door through which new people get onto the figures the game has already: a new head (js/look-face.js) or a new body (js/look-body.js), either alone or both.
// Who stands where, who walks how and who says what stays as it is. When you come near somebody, the parts are fetched and made far out, in small pieces and unseen; the graphics card gets its programs and pictures one
// at a time; and close by the old is exchanged for the new in one go. When you leave it goes back, is kept for a while, and then the memory is given back. If anything is late or goes wrong, the old one simply stays.
//   FACES.who[id] = { head: 'awa', body: null }     people of R.npcViews who have something new
//   facesStep()                                     once per picture, after everybody has been moved and before the picture is drawn
//   A part (js/look-face.js: faceMake, js/look-body.js: bodyMake) has: meshes() as a list of now, on(), off(), step(dt, api), level(fine, step), free()
// Distances in metres from the camera. file: its file is read. load: made. on: exchanged where one can see it, but no nearer than seen (whoever is late keeps the old one until one looks away). hid: exchanged while the person is outside the picture. off: back to the old one, a little earlier while nobody looks (so never to and fro at one place). drop: given back
const FACES = { who: { awa: { head: 'awa', want: { low: 0.185, mid: 0.185, high: 0.185 } }, odile: { head: 'odile' }, marius: { head: 'marius' }, tosca: { head: 'tosca' }, sana: { head: 'sana' } }, cover: true, file: 82, load: 60, on: 18, seen: 9, hid: 24, off: 26, drop: 72, hands: { light: 1, low: 1.2, mid: 1.2, high: 1.15 }, most: { light: 1, low: 2, mid: 2, high: 3 }, make: { light: 2, low: 2, mid: 2, high: 3 }, piece: 6, began: 0, gap: 0, usual: 20, list: new Map(), making: null, lens: 0, t: 0, waits: [], files: {}, lost: {}, ahead: [], use: true, log: [], cam: new THREE.Matrix4(), sees: new THREE.Frustum(), ball: new THREE.Sphere(new THREE.Vector3(), 0.7), p: new THREE.Vector3() };
FACES.api = {
  load: src => FACES.files[src] || (FACES.files[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => { delete FACES.files[src]; s.remove(); const l = FACES.lost[src] = FACES.lost[src] || { n: 0, t: 0 }; l.n++; l.t = performance.now(); no(new Error('not there: ' + src)); }; document.head.appendChild(s); })),
  get level() { return GFX.quality; }, get lite() { return GFX.quality === 'light'; },
  // Between two pieces of work: goes on at once while this picture has time left, otherwise in the next one.
  breath: () => (performance.now() - FACES.t < FACES.piece ? Promise.resolve() : new Promise(ok => FACES.waits.push(() => Promise.resolve().then(() => { const F = FACES, t = performance.now(); const d = Math.min(80, F.usual, (R.realDt || 0) * 1000); F.piece = F.near ? clamp(12 - (t - F.began), Math.max(6, d * 0.25), Math.max(9, d * 0.25)) : clamp(9 - (t - F.began), Math.max(2.5, d * 0.15), Math.max(5, d * 0.15)); F.t = t; ok(); }) /* once the picture is drawn: what is left of its sixtieth of a second is for the next pieces; where pictures always take long, a like share of them; not in a single long one */))),
};
for (const k in FACE_WHO) if (FACE_WHO[k].voice) FACE_WHO[k].voice = 'assets/look-face-say.js'; // what the mouth does in every line of Earth; the recordings themselves are in voices*.js already
FACES.body = true; if (FACES.body) FACES.who.bakary = { head: 'bakary', body: 'bakary', want: { low: 0.185, mid: 0.185, high: 0.185 } }; // the first one with a new body and new clothes (js/look-body.js) under his new head; false: he stays as he was, and nothing of it is fetched
for (const k of ['colette', 'lurdes', 'yanis', 'kim']) FACES.who[k] = { head: k }; // in the clothes they had
const facesUnseen = m => { const s = FACES.ball; m.getWorldPosition(s.center); s.center.y += hillAt(s.center.x, s.center.z) + 1.1; s.radius = 1.6; return !FACES.sees.intersectsSphere(s); };
const facesSpeaks = id => TALK.who === id && TALK.k > 0 || typeof Voice === 'object' && !!Voice.now && Voice.now.who === id;

// ---------- Making ----------
// A new face is as dark as the old one was: how much of the light its skin takes is measured for each person in a talk, old beside new on every level, and stands in FACE_WHO as `game` (js/look-face.js). Who has not been
// measured does not come in. The hands of the old body were a good deal darker than any face, old or new: they come up towards it while the new head is on.
// A file that does not come (a bad line): it is asked for once more ten seconds later, and if it does not come then either, whoever needs it stays as today until the page is opened again.
const facesLost = (name, n) => { const F = FACES, W = FACE_WHO[name]; for (const f of W ? [FACE_KIT, W.file, W.voice] : []) { const l = f && F.lost[f]; if (l && !F.files[f] && (l.n > 1 || n && performance.now() - l.t < 1e4)) return true; } return false; };
const facesMeasured = name => { const W = FACE_WHO[name]; if (!W || W.game) return !!W; if (!W.said) { W.said = true; console.warn('faces: ' + name + ' has no measured skin yet (game in FACE_WHO), the old one stays'); } return false; };
// The lamp in a talk (js/talkcam.js) measures nose and cheeks, reckoned from the old head. The new one is turned towards you and shaped otherwise: there the same place was the mouth, the shade under the chin and a piece of
// the street, and the lamp gave far too much. So for a new head the place is reckoned from its own eyes: from under them to the chin, ten centimetres wide.
{ const was = faceBox; faceBox = function () {
  const F = FACE_LIGHT, q = F.on && FACES.list.size ? [...FACES.list.values()].find(q => q.on && q.m.userData === F.on) : null, P = q && q.head; if (!P || !P.bones || !P.joints.eyeL) return was(); const J = P.joints, h = J.head, c = R.camera, p = F.p, gl = R.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const e = P.bones.head.matrixWorld, s = Math.hypot(...e.elements.slice(4, 7)); p.set((J.eyeL[0] + J.eyeR[0]) / 2 - h[0], (J.eyeL[1] + J.eyeR[1]) / 2 - h[1] - 0.055, (J.eyeL[2] + J.eyeR[2]) / 2 - h[2] + 0.02).applyMatrix4(e); p.y += hillAt(p.x, p.z);
  const m = H / (2 * Math.tan(c.fov * Math.PI / 360) * p.distanceTo(c.position)) * s, w = Math.min(160, Math.round(0.10 * m)), t = Math.min(176, Math.round(0.11 * m)); p.project(c); const x = Math.round((p.x * 0.5 + 0.5) * W - w / 2), y = Math.round((p.y * 0.5 + 0.5) * H - t / 2);
  return w > 3 && t > 3 && x >= 0 && y >= 0 && x + w <= W && y + t <= H ? [x, y, w, t] : null;
}; }
// And it is set more exactly than for an old one (that one may have a good deal too much): two talks with the same person look the same, and nobody is lighter than before.
{ const was = meterFace, F = FACE_LIGHT, { want, over } = F; meterFace = function () { const mine = F.on && FACES.list.size && [...FACES.list.values()].find(q => q.on && q.head && q.m.userData === F.on), l = GFX.quality; F.want = !mine ? want : (mine.w.want || {})[l] ?? (l === 'light' ? 0.18 : 0.195); F.over = mine ? 0.015 : over; was(); }; }
function facesHands(q) { const D = !q.w.body && q.head && q.head.body && q.head.body.dyes; if (D) D.push(T => { if (T[DYE.skin]) T[DYE.skin].multiplyScalar(FACES.hands[GFX.quality] ?? 1.15); }); }
async function facesMake(q) {
  const F = FACES, A = F.api, t0 = performance.now(); q.state = 'making'; F.making = q;
  try {
    q.lod = LODS.find(l => q.parts.has(l.m)) || null; if (q.lod) { const i = LODS.indexOf(q.lod); if (i >= 0) LODS.splice(i, 1); q.lod.m.geometry = q.lod.hi; } /* the fine net is the one that is cut: until that is done nobody may put the coarse one in its place */ if (q.w.head) { q.head = await faceMake(q.w.head, A, q.m); facesHands(q); if (q.gone) return facesFree(q); }
    if (q.w.body && typeof bodyMake === 'function') { q.body = await bodyMake(q.w.body, A, q.m); if (q.gone) return facesFree(q); }
    q.state = 'warm'; q.todo = facesTodo(q); F.log.push([q.id, 'made', Math.round(performance.now() - t0)]);
  } catch (e) { console.warn('faces: the old one stays,', q.id, e); q.state = 'none'; if (q.w.head && !q.gone && facesLost(q.w.head, 1) && !facesLost(q.w.head)) facesFree(q); /* only a file was missing: once more, later */ } finally { facesBare(q); if (F.making === q) F.making = null; }
}

// ---------- Programs and pictures for the card, one in each picture, long before anybody sees them ----------
function facesTodo(q) { // [kind, thing]
  const L = [], T = new Set(); for (const part of [q.head, q.body]) if (part) { if (part.touch) L.push(['touch', part]); else for (const o of part.meshes()) for (const m of [].concat(o.material)) for (const k in m) if (m[k] && m[k].isTexture) T.add(m[k]); }
  for (const t of T) L.push(['pic', t]); const fine = faceFine(FACES.api); for (const s of [2, 1, 0]) { L.push(['level', [fine, s]]); L.push(['progs']); } return L;
}
// A program costs a good part of a picture even where the driver makes it by itself. After a landing the town dresses its passers-by, one in a picture, 50 to 140 ms each: nothing is asked for in such a picture, only in one that has
// been short up to here. For four seconds at most for each person, then it goes on all the same. Called after js/render3d.js has set up the world, so what the crowd cost in this picture is in the gap already.
const facesCalm = q => FACES.gap < Math.max(34, 1.5 * FACES.usual) || (q.held = (q.held || 0) + 1) > 200;
// FACES.ahead: the numbers (program.id) of all programs that were asked for here, before anything was drawn with them (for tests: such a one may come while somebody is on the way, any other may not)
function facesWarm(q) { const L = R.renderer.info.programs, n = L.length, done = facesWarmOne(q); for (let i = n; i < L.length; i++) FACES.ahead.push(L[i].id); return done; }
function facesWarmOne(q) { // true: everything is there
  const r = R.renderer, gl = r.getContext(), P = r.properties; if (q.asked) { if (!gl.getExtension('KHR_parallel_shader_compile')) q.asked = null; else { q.asked = q.asked.filter(m => { const c = P.get(m).currentProgram; return c && c.program && !gl.getProgramParameter(c.program, READY_DONE); }); if (q.asked.length) return false; q.asked = null; } } if (!facesCalm(q)) return false;
  for (let n; (n = q.todo.shift());) {
    if (n[0] === 'touch') { const t = performance.now(); let more = true; while (more && performance.now() - t < 3) more = n[1].touch(); if (more) q.todo.unshift(n); return false; } // nets, shapes and pictures go to the card in slices (js/look-face.js)
    if (n[0] === 'pic') { if (!n[1].image) continue; r.initTexture(n[1]); return false; }
    if (n[0] === 'level') { for (const part of [q.head, q.body]) if (part && part.level) part.level(...n[1]); continue; }
    if (n[0] === 'progs') { for (const part of [q.head, q.body]) if (part) q.todo.unshift(...part.meshes().map(o => ['prog', o])); continue; }
    const o = n[1], S = R.scene, was = r.getRenderTarget(), check = r.debug.checkShaderErrors, had = r.info.programs.length; if (!o.material) continue; q.mats = q.mats || new Map(); for (const m of [].concat(o.material)) q.mats.set(m, o); r.debug.checkShaderErrors = false; r.setRenderTarget(POST.rt); S.traverse = f => f(o); try { r.compile(S, R.camera); gl.flush(); } finally { delete S.traverse; r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
    if (r.info.programs.length === had) continue; // it exists already: the next one
    q.asked = [].concat(o.material); return false;
  } return true;
}

// ---------- Behind the cover of a landing ----------
// A program takes the card a tenth to half a second, and some drivers show no picture meanwhile: so all of them are made while the cover is up (js/ready.js). A small group with every kind of surface a new head has, on nets of
// one triangle (js/look-face.js: faceWarm), lies under the pavement and is drawn there with everything else that is new. It is kept: the card throws a program away as soon as nobody uses it any more.
// Only for whoever stands near the place where one lands; for all others it is done on the way, one at a time while they are still far away (facesWarm). And not on Light: a landing may not last longer there.
// And only the first time in this browser: from then on its store has them, on the way they cost next to nothing, and behind the cover they would cost a third of a second at every landing. Which heads it has is in the note of the
// streets (js/ready.js). Without a note, in a private window say, nothing of this: then they come on the way.
const facesNamed = id => GFX.quality === 'light' || !FACES.cover ? [] : Object.keys(FACES.who).filter(k => { const w = FACES.who[k]; if (!w.head || (w.world || 'earth') !== id || !facesMeasured(w.head) || facesLost(w.head)) return false; const f = typeof EARTH_FOLK === 'object' && EARTH_FOLK[k] && EARTH_FOLK[k].npc || typeof STRANDED === 'object' && STRANDED.folk[k]; let q = null; try { q = f && f.at && f.at(); } catch (e) { /* not placed yet */ } return !!q && Math.hypot(q.x - G.player.x / PX, q.z - G.player.y / PX) < FACES.file; }).map(k => FACES.who[k].head).filter(h => { const n = streetsNote(); return !!n && !(n.late > 1) && !(n.seen[GFX.quality] || []).includes(h); });
function facesCover(id) {
  const F = FACES, L = facesNamed(id); if (!L.length || !F.use || typeof faceWarm !== 'function' || READY.off) return; const t = performance.now(), key = GFX.quality + L.join(), g = F.kinds && F.kinds.key === key ? F.kinds.g : faceWarm(F.api, L);
  F.kinds = { key, g, L }; g.position.set(G.player.x / PX, -4, G.player.y / PX); g.traverse(o => { o.frustumCulled = false; }); R.scene.add(g); F.log.push(['cover', Math.round(performance.now() - t)]);
  // Not before the surroundings are painted that shining things mirror: they are part of a program's name, and every one would be made twice.
  const scene = R.scene, show = () => { g.visible = !!scene.environment || LIGHT.on; if (!g.visible && g.parent === scene) requestAnimationFrame(show); }; show();
}
function facesCoverOver() { const g = FACES.kinds && FACES.kinds.g; if (g && g.parent) g.parent.remove(g); }
// Away with it, too, when the cover has run out of time (then nothing of `last` is done any more) and when the next cover begins before this one is over: otherwise it stayed in the scene and was drawn on every world after that.
{ const was = window.readyBegin; window.readyBegin = function (name, o = {}) { facesCoverOver(); const mine = facesNamed(name).length > 0, done = o.done; was(name, mine ? Object.assign({}, o, { done: () => { facesCoverOver(); if (done) done(); }, last: [...o.last || [], () => { const g = FACES.kinds && FACES.kinds.g; if (g && g.parent && !g.visible) { g.visible = true; return 'again'; } if (g && g.parent) streetsNote(FACES.kinds.L); /* only here: they are through */ facesCoverOver(); }] }) : o); if (mine) try { facesCover(name); } catch (e) { console.warn('faces, behind the cover', e); facesCoverOver(); } }; }

// ---------- On, off, and given back ----------
// The gate of js/ready.js holds back whatever is drawn for the first time in the first seconds after a landing until its program is there, up to four seconds: in the talk the fine skin came after the hat and the eyes that way, and somebody stood there without
// a face. The programs of a head are there before it is worn, so its surfaces count as seen.
function facesSeen(q) { for (const [m, o] of q.mats || []) { let S = READY.seen.get(m); if (!S) READY.seen.set(m, S = new Set()); S.add(readyKind(o, R.scene)); S.land = READY.land; } }
function facesOn(q) { if (q.on) return; facesSeen(q); const i = q.lod ? LODS.indexOf(q.lod) : -1; if (i >= 0) LODS.splice(i, 1); if (q.lod) { q.lod.m.geometry = q.lod.hi; if (q.lod.sh) q.lod.sh.visible = false; } if (q.body) q.body.on(); if (q.head) q.head.on(); q.on = true; q.lv = ''; FACES.log.push([q.id, 'on', +q.d.toFixed(1)]); }
function facesOff(q) { if (!q.on) return; if (q.head) q.head.off(); if (q.body) q.body.off(); facesBare(q); q.on = false; q.left = performance.now(); FACES.log.push([q.id, 'off', +q.d.toFixed(1)]); }
function facesBare(q) { if (q.lod && !LODS.includes(q.lod)) { q.lod.lost = 0; LODS.push(q.lod); } if (q.lod && q.lod.sh) q.lod.sh.visible = true; } // the far version of the old one is at work again
function facesFree(q) { if (q.on) facesOff(q); for (const k of ['head', 'body']) { if (q[k]) q[k].free(); q[k] = null; } q.gone = true; if (FACES.list.get(q.m) === q) FACES.list.delete(q.m); FACES.log.push([q.id, 'free']); }

// ---------- Every picture ----------
function facesFiles(name) { const F = FACES, W = FACE_WHO[name], L = [FACE_KIT, W.file, W.voice].filter(f => f && !F.files[f]); if (L.length && !F.reading) { F.reading = true; const over = () => { F.reading = false; }; F.api.load(L[0]).then(over, over); } } // one after the other: each is read in one go
function facesStep(dt) {
  const F = FACES, cam = R.camera, c = cam.position, A = F.api; { const t = performance.now(); F.gap = t - F.began; F.began = t; F.usual += (Math.min(F.gap, 200) - F.usual) * 0.05; } if (F.waits.length) F.waits.splice(0).forEach(ok => ok()); if (!HUMANS.ready || typeof faceMake !== 'function') return;
  F.sees.setFromProjectionMatrix(F.cam.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const L = []; for (const v of F.use && R.npcViews || []) { const w = F.who[v.npc.id], m = v.model; if (!w || m.userData.kind !== 'human' || w.head && (!facesMeasured(w.head) || facesLost(w.head))) continue; m.getWorldPosition(F.p); L.push({ v, w, m, d: m.visible ? Math.hypot(F.p.x - c.x, F.p.y + hillAt(F.p.x, F.p.z) + 1.5 - c.y, F.p.z - c.z) : 99 }); }
  if (!F.heard) { F.heard = true; R.renderer.domElement.addEventListener('webglcontextrestored', () => { F.level = ''; }); } // the card has forgotten everything, and the pictures are only there: all anew
  if (F.level !== GFX.quality) { F.level = GFX.quality; L.length = 0; } // another level of graphics: everybody is made anew for it
  for (const [m, q] of [...F.list]) if (!L.some(l => l.m === m) && !(m.userData.named && (q.miss = (q.miss || 0) + dt) < 5)) { q.gone = true; if (q.state !== 'making') facesFree(q); } // the figure itself is gone: another world, or far away
  L.sort((a, b) => a.d - (F.list.get(a.m) && F.list.get(a.m).on ? 1.5 : 0) - b.d + (F.list.get(b.m) && F.list.get(b.m).on ? 1.5 : 0)); const most = F.most[GFX.quality] ?? 1, make = Math.max(most, F.make[GFX.quality] ?? 1); let warm = false; // most: so many wear it at a time; make: so many are kept ready (on Light one more, or whoever stands at the landing place would keep it from the one you run to)
  { const T = L.filter(l => l.d < 3 || TALK.who === l.v.npc.id && TALK.k > 0).sort((a, b) => (TALK.who === b.v.npc.id) - (TALK.who === a.v.npc.id) || a.d - b.d); F.close = new Set(T.slice(0, 2).map(l => l.m)); }
  const turn = TALK.k > 0 && (TALK.k < 0.25 || !F.lens) ? TALK.who : null; F.lens = TALK.k; // whoever runs up to somebody is there before the new head is ready, and near by nobody changes while one looks at them: they do it as a talk begins or ends, while the lens is still at the hero's back
  L.forEach((l, i) => {
    let q = F.list.get(l.m); const mine = i < most, able = i < make; if (i < make + 1 && l.d < F.file && l.w.head && FACE_WHO[l.w.head] && !facesLost(l.w.head, 1)) facesFiles(l.w.head); if (!q) { if (!able || l.w.head && facesLost(l.w.head, 1) || l.d > F.load || F.making || READY.hold || READY.building || typeof TAH === 'object' && TAH.busy()) return; /* not behind the cover of a landing: it would last longer by that; and what stands in the picture then comes first (js/townahead.js) */ const parts = new Set(); l.m.traverse(o => { if (o.isMesh) parts.add(o); }); q = { id: l.v.npc.id, m: l.m, w: l.w, parts, on: false, d: l.d, left: performance.now() }; F.list.set(l.m, q); facesMake(q); }
    q.d = l.d; q.miss = 0; if (q.state === 'warm' && !warm) { warm = true; if (facesWarm(q)) { q.state = 'ready'; F.log.push([q.id, 'ready', +q.d.toFixed(1)]); } } if (q.state !== 'ready') return;
    if (!q.on) { if (q.id === turn || mine && (q.d < F.on && q.d > F.seen && !facesSpeaks(q.id) || q.d < F.hid && facesUnseen(q.m))) facesOn(q); else if (q.d > F.drop || !able && performance.now() - q.left > 20000) { facesFree(q); return; } }
    else if (!facesSpeaks(q.id) && (!mine || q.d > F.off || q.d > F.hid + 0.7 && facesUnseen(q.m))) facesOff(q);
    if (q.on) facesLive(q, dt, A);
  });
  F.near = !!F.making && F.making.d < 18; if (L.length || F.list.size) LKF.time.value += dt;
}
function facesLive(q, dt, A, cam = R.camera) {
  // How much of a person is drawn. Beautiful and Light: by how near it looks through this lens (the numbers of js/look-face.js are for one of 32 degrees). Balanced and Fast: everything only for who talks with you and who stands
  // nearer than 3 m, two at most; the plain skin and half the hair up to 8 m; beyond that the small net.
  const e = q.d * Math.tan(cam.fov * Math.PI / 360) / 0.287, f = faceFine(A), s = f === 1 ? (FACES.close.has(q.m) ? 0 : q.d < 8 ? 1 : 2) : e < 1.9 ? 0 : e < 12 ? 1 : 2, k = f + ' ' + s;
  if (q.lv !== k) facesSeen(q); for (const part of [q.body, q.head]) if (part) { if (q.lv !== k) part.level(f, s); if (typeof part.step === 'function') part.step(dt, A); } q.lv = k; const P = q.head; if (!P || !P.life) return; if (cam !== R.camera) { P.state.at = null; q.m.updateMatrixWorld(true); P.life(dt, A); P.hang(); return; } // in a scene of its own everybody has something to do with their eyes
  // She looks at you when you speak with her or stand near; from further off at what the figure looks at (her telephone, say).
  const at = q.at || (q.at = new THREE.Vector3()), c = R.camera.position, x = G.player.x / PX, z = G.player.y / PX, h = hillAt(q.m.position.x, q.m.position.z), talk = TALK.who === q.id && TALK.k > 0.3; /* the hill is only in the picture: figures stand at height 0 */
  if (talk) at.set(c.x, c.y - h, c.z); else at.set(x, hillAt(x, z) - h + 1.6, z); P.state.at = talk || Math.hypot(x - q.m.position.x, z - q.m.position.z) < 5.5 ? at : null; q.m.updateMatrixWorld(true); P.life(dt, A); P.hang();
}
// Somebody who is lent to a scene of its own (the boat, the hall: js/earthtale.js) takes the new head along, and it lives there too.
{ const was = stepInside; stepInside = function (F, dt) { const r = was(F, dt); if (F.lent) for (const p of F.lent) { const q = FACES.list.get(p.root); if (q && q.on && F.camera) { q.miss = 0; q.d = p.root.getWorldPosition(FACES.p).distanceTo(F.camera.position); facesLive(q, dt, FACES.api, F.camera); } } return r; }; }
{ const was = updateLods; updateLods = function () { const t = performance.now(); facesStep(Math.min(0.05, R.realDt || 0)); FACES.ms = performance.now() - t; was(); }; }
// On a sloping street the card lifts everything by the height under its own middle: the body by that under the feet, an eye by that ten centimetres further on, and there it looked out of the brow. js/world.js puts that right for
// the figures that hang on the scene itself; those of the town hang on the world, so the ones with a new head or body are done here. Called with the matrices of this picture ready.
{ const was = handsOnDeck; handsOnDeck = function (scene) { was(scene); if (scene === R.scene) for (const q of FACES.list.values()) if (q.on && q.m.visible && q.m.parent !== scene) handsWithFeet(q.m); }; }
