// The one door through which new people get onto the figures the game has already: a new head (js/look-face.js) or a new body (js/look-body.js), either alone or both.
// Who stands where, who walks how and who says what stays as it is. When you come near somebody, the parts are fetched and made far out, in small pieces and unseen; the graphics card gets its programs and pictures one
// at a time; and close by the old is exchanged for the new in one go. When you leave it goes back, is kept for a while, and then the memory is given back. If anything is late or goes wrong, the old one simply stays.
//   FACES.who[id] = { head: 'awa', body: null }     people of R.npcViews who have something new
//   facesStep()                                     once per picture, after everybody has been moved and before the picture is drawn
//   A part (js/look-face.js: faceMake, js/look-body.js: bodyMake) has: meshes() as a list of now, on(), off(), step(dt, api), level(fine, step), free()
// Distances in metres from the camera. load: fetched and made. on: exchanged where one can see it. hid: exchanged while the person is outside the picture. off: back to the old one, a little earlier while nobody looks (so never to and fro at one place). drop: given back
const FACES = { who: { awa: { head: 'awa' } }, load: 25, on: 9, hid: 14, off: 16, drop: 40, most: { light: 1, low: 2, mid: 2, high: 3 }, piece: 8, list: new Map(), making: null, t: 0, waits: [], files: {}, use: true, log: [], cam: new THREE.Matrix4(), sees: new THREE.Frustum(), ball: new THREE.Sphere(new THREE.Vector3(), 0.7), p: new THREE.Vector3() };
FACES.api = {
  load: src => FACES.files[src] || (FACES.files[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(); s.onerror = () => { delete FACES.files[src]; no(new Error('not there: ' + src)); }; document.head.appendChild(s); })),
  get level() { return GFX.quality; }, get lite() { return GFX.quality === 'light'; },
  // Between two pieces of work: goes on at once while this picture has time left, otherwise in the next one.
  breath: () => (facesCovered() ? performance.now() - FACES.t < 40 ? Promise.resolve() : new Promise(ok => setTimeout(() => { FACES.t = performance.now(); ok(); }, 0)) : performance.now() - FACES.t < FACES.piece ? Promise.resolve() : new Promise(ok => FACES.waits.push(ok))),
};
const facesCovered = () => typeof READY === 'object' && READY.on && !READY.open;
const facesUnseen = m => { const s = FACES.ball; m.getWorldPosition(s.center); s.center.y += hillAt(s.center.x, s.center.z) + 1.1; s.radius = 1.6; return !FACES.sees.intersectsSphere(s); };
const facesSpeaks = id => TALK.who === id && TALK.k > 0 || typeof Voice === 'object' && !!Voice.now && Voice.now.who === id;

// ---------- Making ----------
async function facesMake(q) {
  const F = FACES, A = F.api, t0 = performance.now(); q.state = 'making'; F.making = q;
  try {
    q.lod = LODS.find(l => q.parts.has(l.m)) || null; if (q.w.head) { if (q.lod) q.lod.m.geometry = q.lod.hi; /* the fine net is the one that is cut */ q.head = await faceMake(q.w.head, A, q.m); if (q.gone) return facesFree(q); }
    if (q.w.body && typeof bodyMake === 'function') { q.body = await bodyMake(q.w.body, A, q.m); if (q.gone) return facesFree(q); }
    q.state = 'warm'; q.todo = facesTodo(q); F.log.push([q.id, 'made', Math.round(performance.now() - t0)]);
  } catch (e) { console.warn('faces: the old one stays,', q.id, e); q.state = 'none'; facesBare(q); } finally { if (F.making === q) F.making = null; }
}

// ---------- Programs and pictures for the card, one in each picture, long before anybody sees them ----------
function facesTodo(q) { // [kind, thing]
  const L = [], T = new Set(); for (const part of [q.head, q.body]) if (part) { const pics = part.F && part.F.pic ? Object.values(part.F.pic) : []; pics.forEach(t => T.add(t)); for (const o of part.meshes()) for (const m of [].concat(o.material)) for (const k in m) if (m[k] && m[k].isTexture) T.add(m[k]); }
  for (const t of T) L.push(['pic', t]); const fine = faceFine(FACES.api); for (const s of [2, 1, 0]) { L.push(['level', [fine, s]]); L.push(['progs']); } return L;
}
function facesWarm(q) { // true: everything is there
  const r = R.renderer, gl = r.getContext(), P = r.properties; if (q.asked) { if (!gl.getExtension('KHR_parallel_shader_compile')) q.asked = null; else { q.asked = q.asked.filter(m => { const c = P.get(m).currentProgram; return c && c.program && !gl.getProgramParameter(c.program, READY_DONE); }); if (q.asked.length) return false; q.asked = null; } }
  for (let n; (n = q.todo.shift());) {
    if (n[0] === 'pic') { if (!n[1].image) continue; r.initTexture(n[1]); return false; }
    if (n[0] === 'level') { for (const part of [q.head, q.body]) if (part && part.level) part.level(...n[1]); continue; }
    if (n[0] === 'progs') { for (const part of [q.head, q.body]) if (part) q.todo.unshift(...part.meshes().map(o => ['prog', o])); continue; }
    const o = n[1], S = R.scene, was = r.getRenderTarget(), check = r.debug.checkShaderErrors, had = r.info.programs.length; if (!o.material) continue; r.debug.checkShaderErrors = false; r.setRenderTarget(POST.rt); S.traverse = f => f(o); try { r.compile(S, R.camera); gl.flush(); } finally { delete S.traverse; r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
    if (r.info.programs.length === had) continue; // it exists already: the next one
    q.asked = [].concat(o.material); return false;
  } return true;
}

// ---------- Behind the cover of a landing ----------
// A program takes the card a tenth to half a second, and some drivers show no picture meanwhile: so all of them are made while the cover is up (js/ready.js). One person with everything new is made for that, lies under
// the pavement, is drawn from near, from further off and from far away through the gate of the cover, and is taken apart again. Only the bare materials stay, and with them their programs. Later people need no new ones.
const facesHas = id => Object.values(FACES.who).some(w => w.head && (w.world || 'earth') === id);
async function facesWarmUp(W) {
  const F = FACES, t0 = performance.now(); try { while (!HUMANS.ready) { if (HUMANS.failed || W.off) return; await new Promise(ok => setTimeout(ok, 50)); } const n = Object.keys(F.who).find(k => F.who[k].head && (F.who[k].world || 'earth') === W.id); F.t = performance.now(); W.P = await faceMake(F.who[n].head, F.api); F.log.push(['cover', 'made', Math.round(performance.now() - t0)]); } catch (e) { console.warn('faces, behind the cover', e); W.off = true; }
}
function facesCoverStep(W) { // one of the last steps behind the cover: 'again' until everything is through
  if (W.off || !G.running || G.flight) { facesCoverOver(W); return; } if (!W.P) return performance.now() - W.t0 > 15000 ? facesCoverOver(W) : 'again';
  const P = W.P, fine = faceFine(FACES.api); if (W.n === 0) { P.all.position.set(G.player.x / PX, -4, G.player.y / PX); R.scene.add(P.all); P.on(); }
  if (W.n < 3) { P.level(fine, W.n++); P.life(0.01, FACES.api); P.all.traverse(o => { o.frustumCulled = false; }); return 'again'; } facesCoverOver(W);
}
function facesCoverOver(W) {
  W.off = true; const P = W.P; if (!P) return; W.P = null; FACES.log.push(['cover', 'over', Math.round(performance.now() - W.t0)]); if (P.all.parent) P.all.parent.remove(P.all); const K = FACES.keep || (FACES.keep = new Set()); for (const m of P.mats || []) K.add(m);
  P.all.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) K.add(m); }); const stay = K.size && THREE.Material.prototype.dispose; /* free() gives everything back but the programs */ for (const m of K) m.dispose = () => {}; P.free(); for (const m of K) if (m.dispose !== stay) delete m.dispose;
}
{ const was = window.readyBegin; window.readyBegin = function (name, o = {}) { if (facesHas(name) && typeof faceMake === 'function' && FACES.use && !READY.off && FACES.warm !== R.world) { const W = { id: name, n: 0, t0: performance.now(), P: null, off: false }; FACES.warm = R.world; if (FACES.W) FACES.W.off = true; FACES.W = W; o = Object.assign({}, o, { last: [...o.last || [], () => facesCoverStep(W)] }); facesWarmUp(W); } was(name, o); }; }

// ---------- On, off, and given back ----------
function facesOn(q) { if (q.on) return; const i = q.lod ? LODS.indexOf(q.lod) : -1; if (i >= 0) LODS.splice(i, 1); if (q.lod) { q.lod.m.geometry = q.lod.hi; if (q.lod.sh) q.lod.sh.visible = false; } if (q.body) q.body.on(); if (q.head) q.head.on(); q.on = true; q.lv = ''; FACES.log.push([q.id, 'on', +q.d.toFixed(1)]); }
function facesOff(q) { if (!q.on) return; if (q.head) q.head.off(); if (q.body) q.body.off(); facesBare(q); q.on = false; q.left = performance.now(); FACES.log.push([q.id, 'off', +q.d.toFixed(1)]); }
function facesBare(q) { if (q.lod && !LODS.includes(q.lod)) { q.lod.lost = 0; LODS.push(q.lod); } if (q.lod && q.lod.sh) q.lod.sh.visible = true; } // the far version of the old one is at work again
function facesFree(q) { if (q.on) facesOff(q); for (const k of ['head', 'body']) { if (q[k]) q[k].free(); q[k] = null; } q.gone = true; if (FACES.list.get(q.m) === q) FACES.list.delete(q.m); FACES.log.push([q.id, 'free']); }

// ---------- Every picture ----------
function facesStep(dt) {
  const F = FACES, cam = R.camera, c = cam.position, A = F.api; F.t = performance.now(); if (F.waits.length) F.waits.splice(0).forEach(ok => ok()); if (!HUMANS.ready || typeof faceMake !== 'function') return;
  F.sees.setFromProjectionMatrix(F.cam.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const L = []; for (const v of F.use && R.npcViews || []) { const w = F.who[v.npc.id], m = v.model; if (!w || m.userData.kind !== 'human') continue; m.getWorldPosition(F.p); L.push({ v, w, m, d: m.visible ? Math.hypot(F.p.x - c.x, F.p.y + hillAt(F.p.x, F.p.z) + 1.5 - c.y, F.p.z - c.z) : 99 }); }
  for (const [m, q] of [...F.list]) if (!L.some(l => l.m === m)) { q.gone = true; if (q.state !== 'making') facesFree(q); } // the figure itself is gone: another world, or far away
  L.sort((a, b) => a.d - (F.list.get(a.m) && F.list.get(a.m).on ? 1.5 : 0) - b.d + (F.list.get(b.m) && F.list.get(b.m).on ? 1.5 : 0)); const most = F.most[GFX.quality] ?? 1; let warm = false;
  L.forEach((l, i) => {
    let q = F.list.get(l.m); const mine = i < most; if (!q) { if (!mine || l.d > F.load || F.making) return; const parts = new Set(); l.m.traverse(o => { if (o.isMesh) parts.add(o); }); q = { id: l.v.npc.id, m: l.m, w: l.w, parts, on: false, d: l.d }; F.list.set(l.m, q); facesMake(q); }
    q.d = l.d; if (q.state === 'warm' && !warm) { warm = true; if (facesWarm(q)) { q.state = 'ready'; F.log.push([q.id, 'ready', +q.d.toFixed(1)]); } } if (q.state !== 'ready') return;
    if (!q.on) { if (mine && !(TALK.k > 0 && TALK.who === q.id && !facesUnseen(q.m)) && (q.d < F.on || q.d < F.hid && facesUnseen(q.m))) facesOn(q); else if (q.d > F.drop || !mine && L.length > most && performance.now() - q.left > 20000) { facesFree(q); return; } }
    else if (!facesSpeaks(q.id) && (!mine || q.d > F.off || q.d > F.hid + 0.7 && facesUnseen(q.m))) facesOff(q);
    if (q.on) facesLive(q, dt, A);
  });
  if (L.length || F.list.size) LKF.time.value += dt;
}
function facesLive(q, dt, A) {
  const e = q.d * Math.tan(R.camera.fov * Math.PI / 360) / 0.287, s = e < 1.9 ? 0 : e < 12 ? 1 : 2, f = faceFine(A), k = f + ' ' + s; // how near it looks through this lens (the numbers of js/look-face.js are for one of 32 degrees)
  for (const part of [q.body, q.head]) if (part) { if (q.lv !== k) part.level(f, s); if (typeof part.step === 'function') part.step(dt, A); } q.lv = k; const P = q.head; if (!P || !P.life) return;
  const at = P.state.at || (P.state.at = new THREE.Vector3()); const c = R.camera.position, x = G.player.x / PX, z = G.player.y / PX, h = hillAt(q.m.position.x, q.m.position.z); /* the hill is only in the picture: figures stand at height 0 */ if (TALK.who === q.id && TALK.k > 0.3) at.set(c.x, c.y - h, c.z); else at.set(x, hillAt(x, z) - h + 1.6, z); q.m.updateMatrixWorld(true); P.life(dt, A); P.hang();
}
{ const was = updateLods; updateLods = function () { const t = performance.now(); facesStep(Math.min(0.05, R.realDt || 0)); FACES.ms = performance.now() - t; was(); }; }
