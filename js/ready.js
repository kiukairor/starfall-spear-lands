// Getting ready behind a cover (the title at the start, the cloud at a landing), so that no picture stands still for seconds.
//
// What is drawn for the first time has to be made by the graphics card: a program for every kind of surface, 100 to 400 ms each on some machines, dozens for a world. Drawn all at once that was a stop
// of 6 to 14 seconds. Here the game goes on drawing behind the cover, but through one gate: in every picture only so much that is new may pass as fits into a tenth of a second, the rest waits for the
// next one. So everything is made with the right lights, fog and shadows, by the game's own drawing, without any list of things. When a picture has nothing new left, the cover opens.
//   readyBegin(name, { cover, last, done, most })   from the next picture on; last: a list of what comes when all is made, still behind the cover, one per picture ('again': once more); done() once, when all is there or after `most` seconds
//   READY.on, READY.share (0 to 1, for the bar)
// The gate stays for a while after the cover has opened: a model that arrives late then comes a few pictures later instead of stopping them all.
const READY = { on: false, open: true, name: '', done: null, seen: new WeakMap(), progs: new WeakSet(), fresh: 0, lamps: 0, first: null, prep: null, log: [], run: 0, hold: false, building: false, stage: 0, at: 0, then: [], spent: 0, made: 0, left: 0, quiet: 0, wait: 0, t0: 0, most: 20, until: 0, share: 0, want: 60, longest: 0, off: window.__ready === 0 }; // tests go the same way as players; who needs all at once sets window.__ready = 0 before the page loads
const READY_AROUND = window.__readyAround ?? 1000, READY_MODELS = 5000, READY_FEW = window.__readyFew ?? 1500, READY_MS = window.__readyMs ?? 90, READY_PACK = window.__readyPack ?? 1, READY_WAIT = window.__readyWait ?? 0, READY_BEGIN = window.__readyBegin ?? 1, READY_MANY = window.__readyMany ?? 12, // to be tried out from outside, before the page loads
  READY_KEY = 'starfall.ready'; // so many ms of new things in one picture, or so many programs; wait for the card after every program, too; begin all programs of a scene at once and draw when they are finished (0: one after the other), so many at a time; how many there were the last time (for the bar only)

function readyBegin(name, o = {}) {
  const Y = READY; if (Y.off || !R.renderer) { if (o.done) o.done(); return; }
  readyGate(); Y.land = (Y.land || 0) + 1; let last = {}; try { last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; } catch (e) { /* private window */ }
  Object.assign(Y, { on: true, open: false, name, done: o.done || null, last: o.last || null, cover: o.cover || (() => {}), log: [], made: 0, left: 0, pics: 0, quiet: 0, t0: performance.now(), t: performance.now(), idle: performance.now(), most: o.most || 20, share: 0, want: last[name] || 60, longest: 0, wait: 0, whole: false, few: performance.now(), fews: 0 }); BEGUN.sum = BEGUN.idle = BEGUN.all = 0; BEGUN.L = []; BEGUN.todo = []; BEGUN.done.clear(); COMERS.clear(); if (BEGUN.off === 'slow') BEGUN.off = '';
}
// What asks for a program of its own: many at once, with colours, with bones, in the shadow, in which fog, under how many lamps (the ship comes along to every world, and the Hall of Glacius has one lamp more).
const readyKind = (o, scene) => (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : o.isSkinnedMesh ? 3 : 0) + (scene === null ? 10 : 0) + (scene && scene.fog ? scene.fog.isFogExp2 ? 100 : 200 : 0) + 1e6 * READY.lamps + 1000 * (typeof LIGHT === 'object' ? LIGHT.epoch : 0);
// Fewer programs: a plain surface is drawn as one with a pattern, only that its pattern is white and its relief flat (white times a colour is the colour). So both share a program, which saves two to six
// at every landing. Only surfaces without code of their own, and only if their other pictures do not need the scale of a pattern.
const SAME = { on: true };
function samePrograms(r) {
  const dot = (...c) => { const t = new THREE.DataTexture(new Uint8Array([...c, 255]), 1, 1); t.needsUpdate = true; return t; }, W = dot(255, 255, 255), F = dot(128, 128, 255), none = new THREE.Vector2(0, 0), own = THREE.Material.prototype.onBeforeCompile.toString(), plain = new Set([own, 'occ' + own, 'occw' + own]);
  const known = new WeakMap(), may = m => { let k = known.get(m); if (!k || k.v !== m.version) known.set(m, k = { v: m.version, ok: m.type === 'MeshStandardMaterial' && plain.has(m.customProgramCacheKey()) }); return k.ok; }, real = r.renderBufferDirect;
  const dress = m => { // what was changed, or null
    const a = m.map, n = m.normalMap; if (!SAME.on || !m.isMeshStandardMaterial || a && n || !a && (n || m.roughnessMap || m.metalnessMap || m.emissiveMap || m.aoMap || m.alphaMap || m.bumpMap) || !may(m)) return null;
    const was = { m, map: a, normalMap: n, normalScale: m.normalScale }; if (!a) m.map = W; if (!n) { m.normalMap = F; m.normalScale = none; } return was;
  }, back = q => { q.m.map = q.map; q.m.normalMap = q.normalMap; q.m.normalScale = q.normalScale; };
  r.renderBufferDirect = function (cam, scene, geo, m, o, group) { const q = dress(m); if (!q) { real.call(r, cam, scene, geo, m, o, group); return; } try { real.call(r, cam, scene, geo, m, o, group); } finally { back(q); } };
  const make = r.compile; r.compile = function (scene) { const L = []; scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { const q = dress(m); if (q) L.push(q); } }); try { return make.apply(r, arguments); } finally { for (const q of L.reverse()) back(q); } };
}
// The small pictures with a renderer of their own (the page of the hero, the portraits): like render(), but only so much that is new in one go. True when nothing is missing.
function readyRender(r, scene, cam) {
  if (READY.off) { r.render(scene, cam); return true; }
  if (!r.gate) {
    const A = r.gate = { spent: 0, left: 0 }, seen = new WeakMap(), real = r.renderBufferDirect, gl = r.getContext();
    r.renderBufferDirect = function (c, s, geo, m, o, group) {
      const k = readyKind(o, s); let S = seen.get(m); if (!S) seen.set(m, S = new Set()); if (S.has(k)) { real.call(r, c, s, geo, m, o, group); return; } if (A.spent > READY_MS) { A.left++; return; }
      const t = performance.now(); try { real.call(r, c, s, geo, m, o, group); gl.getError(); } finally { S.add(k); A.spent += performance.now() - t; }
    };
  }
  r.gate.spent = r.gate.left = 0; r.render(scene, cam); return !r.gate.left;
}
// READY_BEGIN: the programs of all that can be seen are begun ahead of the drawing, two in a picture and some at a time, and the driver finishes them side by side, where the browser can do that (KHR_parallel_shader_compile).
// Until they are through nothing at all is drawn behind the cover, only asked, once a picture: any drawing in between would wait for all of them, and so did the asking when all were begun in one go (6 s on Glacius). (The level
// "Light" has always waited like this, js/light.js.) What was not begun, shadows for instance, comes through the gate as always.
const READY_DONE = 0x91B1, BEGUN = { ext: undefined, at: '', L: [], todo: [], done: new Set(), row: null, waits: null, all: 0, sum: 0, idle: 0, off: '' };
function readyList() { // whatever may need a program that has not been asked for behind this cover
  const B = BEGUN, pr = R.renderer.properties, S = G.flight ? G.flight.scene : R.scene, add = (S, cam, rt, what = S, all = false) => what[all ? 'traverse' : 'traverseVisible'](o => { if (!o.material || o.isLight) return; let any = false; for (const m of [].concat(o.material)) { if (!m || !m.visible) continue; const n = readyKind(o, S), k = m.uuid + n + '/' + m.version + !!S.environment, was = READY.seen.get(m), q = pr.get(m); /* a new version: its pictures have come */ if (B.done.has(k)) continue; B.done.add(k); if (!was || !was.has(n) || q.__version !== m.version || m.isMeshStandardMaterial && q.environment !== S.environment) any = true; } if (any) B.todo.push([o, S, cam, rt]); });
  const cam = G.flight ? G.flight.camera : R.camera, late = READY.stage === 2; add(S, cam, POST.rt, S, late && !!G.flight); if (late && !G.flight && R.weather) add(S, cam, POST.rt, R.weather, true); /* the look around shows what is hidden still */ if (EL.mir && S === R.scene && LAYOUTS[G.planet.id].city) add(EL.mir.sc, EL.mir.cam, EL.mir.rt); B.row = B.waits = null;
}
const readyAsks = () => { const B = BEGUN; if (B.ext === undefined) B.ext = R.renderer.getContext().getExtension('KHR_parallel_shader_compile'); return !!B.ext; }; // can this browser make programs side by side? Where it cannot, nothing may be put into BEGUN.todo: nobody would take it out again, and the cover would stand until the watchdog
function readyBegun() {
  const Y = READY, B = BEGUN, r = R.renderer, gl = r.getContext(); if (B.off || !Y.pics || Y.first || !POST.rt || !G.flight && !R.scene.environment && Y.pics < 4 && !LIGHT.on) return; /* without the surroundings that things mirror half of them would be made twice (the title) */ if (!readyAsks()) return;
  const at = Y.t0 + (G.flight ? G.flight.scene : R.scene).uuid + Y.stage; if (B.at !== at || Y.fresh) { B.at = at; Y.fresh = 0; readyList(); } /* again when the last picture made one in the gate: something has come in the meantime (pictures of trees and stone) */ if (!B.todo.length || B.L.length >= READY_MANY) return;
  const was = r.getRenderTarget(), check = r.debug.checkShaderErrors, P = r.info.programs, n = P.length, t = performance.now(); r.debug.checkShaderErrors = false; // asking for errors would wait for each one
  try { while (B.todo.length && P.length - n < 2 && performance.now() - t < 8) { const [o, S, cam, rt] = B.todo.shift(); r.setRenderTarget(rt); S.traverse = f => f(o); try { r.compile(S, cam); } finally { delete S.traverse; } } gl.flush(); } catch (e) { console.warn('ready, begin', e); } finally { r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
  const L = P.filter(q => !Y.progs.has(q) && !B.L.includes(q)); B.L.push(...L); B.all += L.length; /* those that somebody else has begun, too (js/earthlook.js, js/light.js) */ if (!B.row) Y.log.push(B.row = ['begun', 0, 0]); B.row[1] += L.length; B.row[2] += Math.round(performance.now() - t);
}
// The watchdog: when none has become ready for 6 seconds, or a cover has waited 25 in all, the rest is made one after the other, as without all this. A browser whose driver never says "ready" is not asked again. What says so too early only means one long picture.
const READY_STUCK = 6000, READY_LONG = 25000;
function readyWaits() { // true: this picture is not drawn
  const Y = READY, B = BEGUN; if (OPENER.more) { try { aheadEnough(); } catch (e) { SOON.on = false; OPENER.more = null; aheadForget(); console.warn('ahead, enough', e); } } /* js/ahead.js: here, because in a picture that waits nobody else is asked */ if (LIGHT.on && LIGHT.until && lightWaits()) { const t = performance.now(); Y.wait += t - Y.t; Y.idle = Y.t = t; return true; }
  if (!READY_BEGIN) return false; readyBegun(); if (!B.L.length && !B.todo.length) return false;
  const gl = R.renderer.getContext(), n = B.L.length, slow = []; B.L = B.L.filter(P => { if (slow.length > 2) return true; if (!P.program || gl.getProgramParameter(P.program, READY_DONE)) Y.progs.add(P); else slow.push(P); return false; }).concat(slow); /* three that are not there are enough for one picture; the next picture asks others */
  const now = performance.now(), ms = Math.round(now - Y.t), w = B.waits, q = Math.min(ms, 3000); /* a hidden window draws nothing: that is not the driver's fault */ B.sum += q; B.idle = B.L.length < n || !n ? 0 : B.idle + q; Y.wait += ms;
  if (w) { w[1] += ms; w[2] = Math.max(w[2], ms); w[3]++; } else Y.log.push(B.waits = ['waits', ms, ms, 1]); /* all in all, the longest, how many pictures */ if (B.idle > READY_STUCK || B.sum > READY_LONG) { B.off = B.idle > READY_STUCK ? 'stuck' : 'slow'; Y.log.push([B.off, B.L.length + B.todo.length]); if (B.off === 'stuck' && LIGHT.par) LIGHT.par = null; B.L = []; B.todo = []; }
  if (!document.hidden) Y.longest = Math.max(Y.longest, now - Y.t); Y.idle = Y.t = now; Y.share = Math.max(Y.share, Math.min(0.9, (Y.made + 2 * (B.all - B.L.length)) / Y.want)); Y.cover(Y.share); return B.L.length + B.todo.length > 0;
}
// Who comes when the cover is open already (the lamplighter of Glacius, after the film of the arrival) is begun in the same way and stands there as soon as all of them are finished, instead of stopping the game; one after the other, because some drivers show no picture while they work, however few are asked for; after two and a half seconds what is finished appears, after four all.
const COMERS = new Map(), READY_LATE = 2500; let lateBusy = false, lateAll = 0;
function readyLater(m, k, o, scene, seen) { // true: not yet
  const B = BEGUN; if (!READY_BEGIN || !B.ext || B.off || LIGHT.on || scene !== R.scene || G.cine || G.flight) return false; const f = figureOf(o); if (f && f.whole && f.land === READY.land) return false; const key = m.uuid + k; let q = COMERS.get(key);
  if (!q) { if (seen.land === READY.land) return false; /* what has been seen since this landing never goes away again; what was seen on another world (many things share a paint) has a program for the fog and the lamps of that one */ COMERS.set(key, q = { m, o, t: performance.now(), P: null, ok: false }); lateBusy = true; lateAll++; }
  const t = performance.now() - q.t; return lateBusy && t < READY_LATE || !q.ok && t < 4000; // whose own program is not finished then waits a little longer, alone
}
function readyLateStep() { // after every picture
  if (!COMERS.size) return; const r = R.renderer, gl = r.getContext(), S = R.scene, now = performance.now(), was = r.getRenderTarget(), check = r.debug.checkShaderErrors; let n = 0, slow = 0; r.debug.checkShaderErrors = false; r.setRenderTarget(POST.rt);
  try { for (const [key, q] of COMERS) {
    if (now - q.t > 2 * READY_LATE) { COMERS.delete(key); continue; } if (q.ok) continue; if (!q.P) { if (n || slow) { slow++; continue; } n++; S.traverse = f => f(q.o); try { r.compile(S, R.camera); } finally { delete S.traverse; } q.P = r.properties.get(q.m).currentProgram || {}; slow++; continue; }
    if (slow > 2) { slow++; continue; } if (!q.P.program || gl.getProgramParameter(q.P.program, READY_DONE)) { q.ok = true; if (q.P.program) READY.progs.add(q.P); } else slow++;
  } if (n) gl.flush(); } catch (e) { console.warn('ready, late', e); COMERS.clear(); slow = 0; } finally { r.setRenderTarget(was); r.debug.checkShaderErrors = check; } lateBusy = slow > 0;
}
// Whoever comes stands there whole or not at all. Things are held back part by part, and a person has many: somebody stood on the pavement without a head for a third of a second. So before each picture everybody who is new here is looked at: as long as one of their programs is missing all of them are asked for, and the whole figure stays out of the picture, its shadow too.
// Who has been drawn once since the landing gets whatever is new on them at once, however long that picture takes. For the hero, the ship and the companions nothing changes: they stand there behind the cover. Never left out: whoever is near or in the talk; an enemy who has seen the hero, strikes, has been struck or is a boss. The passers-by of the town wait as they did, but whole: until then their simple shape from afar stands there.
const FIGURES = new WeakMap(), FIGURE_NEAR = 12;
const readyLimb = o => !(o.isSprite || o.isPoints || o.isLine || !o.isSkinnedMesh && [].concat(o.material).every(m => m && m.transparent)); // a part of the body; sparks and glows on somebody come when they are ready
const figureOf = o => { if (!readyLimb(o)) return null; for (let q = o; q; q = q.parent) { const f = FIGURES.get(q); if (f) return f; } return null; };
const figureLate = () => READY.on && READY.open && READY_BEGIN && BEGUN.ext && !BEGUN.off && !LIGHT.on && !G.cine && !G.flight; // the same as in readyLater
function readyMisses(m) { // of this figure: what has no program yet. It is asked for
  let n = 0; const now = performance.now(), look = o => { if (!o.visible) return; if (o.material && o.isMesh && readyLimb(o)) for (const q of [].concat(o.material)) { if (!q || !q.visible) continue; const S = READY.seen.get(q), k = readyKind(o, R.scene); if (S && (S.has(k) || S.land === READY.land)) continue; const key = q.uuid + k; let c = COMERS.get(key); if (!c) { COMERS.set(key, c = { m: q, o, t: now, P: null, ok: false }); lateBusy = true; lateAll++; } if (!c.ok && now - c.t < 4000) n++; } for (const c of o.children) look(c); }; look(m); return n;
}
function readyFigures() { // before a picture of the world: who stays out of it
  const out = [], one = (m, free) => { if (!m || !m.visible) return; let f = FIGURES.get(m); if (!f) FIGURES.set(m, f = { land: -1, whole: false, t: 0 }); if (f.land !== READY.land) { f.land = READY.land; f.whole = false; f.t = performance.now(); } if (f.whole) return; if (free || performance.now() - f.t > 4000 || !readyMisses(m)) { f.whole = true; return; } m.visible = false; out.push(m); };
  if (typeof CV2 === 'object') for (const b of CV2.bodies) one(b.model); if (typeof LWV === 'object' && LWV.actors) for (const a of LWV.actors) one(a.root); if (!G.player) return out;
  const px = G.player.x / PX, pz = G.player.y / PX, L = G.dialogue && G.dialogue.lines, near = m => !m || Math.hypot(m.position.x - px, m.position.z - pz) < FIGURE_NEAR;
  for (const v of R.npcViews || []) one(v.model, near(v.model) || !!L && L.some(q => q[0] === v.npc.id)); if (R.views) for (const [e, m] of R.views) if (e.type && e.maxHp) /* shots, thrown spears, grenades, skipping stones and what lies there to be picked up are in this list too (syncEntities, js/render3d.js): they are no figures, have no type, and nobody waits for them */ one(m, near(m) || e.aware || e.windT > 0 || e.chargeT > 0 || e.hp < e.maxHp || e.type.boss); return out;
}
// The gate: every drawing of the game goes through this one function of the renderer.
function readyGate() {
  if (READY.gate) return; READY.gate = true;
  { const F = THREE.Frustum.prototype, was = F.intersectsObject; F.intersectsObject = function (o) { return READY.on && !READY.open && READY.stage === 2 && !READY.full || was.call(this, o); }; } // the look around: also what stands beside and behind the camera
  const r = R.renderer, gl = r.getContext(), real = r.renderBufferDirect; { const was = r.render; r.render = function () { if (READY.due && !r.getRenderTarget() && (READY.hold || READY.building) && performance.now() < READY.due + 150) return; const out = arguments[0] === R.scene && arguments[1] === R.camera && figureLate() ? readyFigures() : null; if (!out || !out.length) return was.apply(r, arguments); try { return was.apply(r, arguments); } finally { for (const m of out) m.visible = true; } }; } // the old picture stays on the screen
  r.renderBufferDirect = function (cam, scene, geo, m, o, group) {
    const Y = READY; if (!Y.on || !(scene === null || scene === POST.scene || cam === R.camera || EL.mir && scene === EL.mir.sc || scene === R.scene && !(cam.parent && cam.parent.type === 'CubeCamera'))) { real.call(r, cam, scene, geo, m, o, group); return; } // pictures that are painted only once always pass; the mirror in a wet floor (a camera of its own; on Earth a scene of its own, js/earthlook.js) does not
    const k = readyKind(o, scene);
    let S = Y.seen.get(m); if (!S) Y.seen.set(m, S = new Set()); if (S.has(k)) { S.land = Y.land; if (Y.open || Y.full) real.call(r, cam, scene, geo, m, o, group); return; } // behind the cover nobody misses it
    if (Y.open && readyLater(m, k, o, scene, S)) return;
    const f = Y.open && figureOf(o), last = f && f.whole && f.land === Y.land /* a figure that is there is drawn with all its parts */ || (Y.open || Y.whole) && scene === POST.scene; // the pass that brings the whole picture to the screen never waits once the cover has gone: it comes last in every picture, and as long as anything else was missing the screen stayed black but for the words (a landing of more than 20 seconds, a change of the lamps just after one)
    if (!last && (Y.spent > READY_MS && (!Y.fresh || Y.fresh >= READY_PACK) || (!Y.pics || Y.first) && !Y.open)) { Y.left++; return; } // nothing yet in the very first picture: it has the panorama of the sky to paint, and the number of lamps is not known yet (the programs of all shadows were made twice)
    const t = performance.now(); let P = null; try { real.call(r, cam, scene, geo, m, o, group); P = r.properties.get(m).currentProgram; if (P && !Y.progs.has(P)) { Y.progs.add(P); Y.fresh++; } else P = null;
      if (!P || READY_WAIT) gl.getError(); /* waits until the card is through. Pictures and shapes cost nothing here otherwise and too much later; a program has been waited for already, and the card may finish it while the next one is written */ } finally { S.add(k); S.land = Y.land; Y.made++; Y.spent += performance.now() - t; }
  };
}
// What is painted once and does not go through the gate counts all the same: the panorama of the sky in the first picture, the surroundings that things mirror in the second.
for (const n of ['moodPano', 'updateEnvironment']) { const was = window[n]; window[n] = function () { const Y = READY, on = Y.on && !Y.open; if (on && !Y.pics && n === 'updateEnvironment') { Y.left++; return; } const t = performance.now(), v = was.apply(this, arguments); if (on) Y.spent += performance.now() - t; return v; }; }
function readyBefore() { const Y = READY; if (!Y.on) return; Y.spent = typeof AvatarCreator === 'object' && AvatarCreator.running && !AvatarCreator.whole ? 1e9 : 0; /* the page of the hero goes first */ Y.left = Y.fresh = 0; Y.n = Y.made; Y.full = !Y.open && (Y.quiet > 0 || Y.whole); if (Y.quiet < 2) GFX.shadowDue = true; }
function readyAfter() {
  const Y = READY; if (!Y.on) return; const t = performance.now(); if (!Y.open) Y.log.push([Math.round(t - Y.t), Math.round(Math.min(Y.spent, 1e5)), Y.made - Y.n, Y.stage, Y.fresh]); /* each covered picture: ms since the last one, ms of it for new things, how many, which door, how many programs */ if (!document.hidden) Y.longest = Math.max(Y.longest, t - Y.t); else Y.t0 += t - Y.t; Y.t = t; // a hidden window does not use up the time
  if (Y.open) { readyLateStep(); if (G.cine || G.flight) Y.until = Math.max(Y.until, t + 5000); if (t > Y.until) { Y.on = false; GFX.shadowDue = true; } return; }
  // The models are waited for only a while when all the rest is there: they may come later, through the gate.
  Y.pics++; if (Y.first && Y.pics > 1) { Y.idle = t; if (Y.prep && Y.prep.length) { Y.prep.shift()(); return; } const f = Y.first; Y.first = null; Y.quiet = 0; Y.idle = t; f(); return; } /* the surroundings that things mirror are there */ const few = !Y.left && !Y.fresh && Y.made - Y.n <= 2; if (!few) { Y.few = t; Y.fews = 0; } const still = few && (Y.made === Y.n || ++Y.fews > 5 && t - Y.few > READY_FEW); /* nothing left out, no program, and one or two new things in every picture for a second and a half: something is made anew each time, and waiting for its end would take the whole twenty seconds */ if (!still) Y.idle = t; const calm = still && (!readyLoading() || t - Y.idle > READY_MODELS); Y.quiet = calm ? Y.quiet + 1 : 0; Y.share = Math.max(Y.share, Math.min(0.97, Y.made / Y.want)); const late = t - Y.t0 - Y.wait > Y.most * 1000;
  if (Y.quiet < (Y.hold && Y.stage < 3 ? 1 : 2) && !late && !(Y.stage === 2 && t - Y.at > (G.flight ? 8 : 1) * READY_AROUND) && !(Y.stage === 3 && t - Y.at > 1200)) { Y.cover(Y.share); return; } // the last picture behind the cover is a whole one
  if (Y.hold && Y.stage < 3) {
    // Doors, one after the other: 1. what is in view is there: who called goes on, and one step of the game is made (the people of a chapter are built in it) · 2. they are there, too: a look around, a second at most (in a ride up to eight: nobody turns the head there, all of it comes by, and on a slow card it would come one stop after the other), the
    // nearest first (the next turn of the head shows it) · 3. a film sets its first picture, with its sound: a second at most, too.
    const n = ++Y.stage, L = Y.then.filter(q => q.door <= n); Y.then = Y.then.filter(q => q.door > n); Y.at = t; if (n < 3 || L.length) Y.quiet = 0;
    for (const q of L) q.f(); if (n === 1 && !G.cine || n === 3 && G.cine) readyStep(); return;
  }
  if (Y.last && Y.last.length && !late) { if (Y.last[0]() !== 'again') Y.last.shift(); Y.quiet = 0; Y.idle = t; return; }
  if (Y.hold && readyStays(t)) return;
  // The cover opens over a picture with everything in it, never over an empty one. A picture in which nothing was missing, drawn after a calm one, is that already. Whenever a clock opens instead (twenty seconds in all, or a film that has
  // not been calm for 1.2 seconds), what was drawn last may be only what was new, and that is black: then one more comes behind the cover, a whole one. One and no more, so nobody waits here for good.
  if ((!Y.full || Y.left) && !Y.whole) { Y.whole = true; return; }
  readyDrawn();
  Y.open = true; Y.until = t + 15000; Y.took = t - Y.t0; Y.late = late; Y.share = 1; Y.cover(1); try { const last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; last[Y.name] = Y.made; localStorage.setItem(READY_KEY, JSON.stringify(last)); } catch (e) { /* private window */ }
  const f = Y.done; Y.done = null; if (f) f();
}
// Drawn and not only asked for: one point of the picture is read back, and that answer comes when the card is through with it. A slow card is waited for behind the cover, not in front of an old or an empty picture.
const READY_POINT = new Uint8Array(4);
function readyDrawn() { const r = R.renderer, gl = r.getContext(), was = r.getRenderTarget(); if (window.__skip || gl.isContextLost()) return; if (was) r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, READY_POINT); if (was) r.setRenderTarget(was); }
// Models and pictures of the scenery that are still being unpacked: the world is planted again when they come.
const readyLoading = () => !!(window.SF_ASSETS && THREE.GLTFLoader && SCENERY.version < 2 && !SCENERY.done); // done also when one of them is missing: then nobody waits for it
{ const was = frame; frame = function (ts) {
  const Y = READY; if (Y.building) { lastFrame = ts; return; } // the old world is gone, the new one is not there yet
  if (!Y.on) { was(ts); return; } const w = G.warping; if (!Y.open && readyWaits()) { lastFrame = ts; if (HPA.root) homePaintDue(); else earthWakeIdle(); /* js/earthhome.js, js/earthwake.js: the card works, the rules have time */ return; } if (!Y.open && Y.pics > 3 && HPA.root) homePaintDue();
  if (!Y.open && Y.left && Y.pics % 6 && !G.flight) { lastFrame = ts; readyBefore(); try { if (BLA.queue.length) blArriveStep(); renderScene(); } finally { readyAfter(); } return; } // nothing changes behind the cover: five pictures of six are only drawn, not reckoned anew (a film on a stage of its own is a flight: there the world would be drawn, which nobody sees)
  const held = Y.hold, land = Y.land; if (held) { readyHush(); /* a film may have asked for its own silence meanwhile */ G.warping = true; if (G.flight) lastFrame = ts - 1; /* a ride does not listen to that: it gets a thousandth of a second */ } readyBefore(); try { was(ts); } finally { if (held && Y.land === land) G.warping = w; readyAfter(); } // behind the cover nothing happens yet: no enemy, no film. Whoever lands in the middle of this very picture (the ride home, js/homecoming.js) has said by himself whether the world stands still: what was true in the air is not put back then, or it would stand still for ever
}; }

// ---------- A step per picture ----------
// The numbers of a world (js/world.js: land, ground, grass) are reckoned before it is built, each in a picture of its own. Meanwhile the helpers (js/sculpt.js) carve the large bodies of the first picture:
// the house, the shed, the armoury, your kart. Whoever is not done after four seconds, or has no helpers, is carved here, a slice per picture.
function readyBodies(id, prog = G.prog) {
  const L = ['hub_' + id, 'shed', 'armory'], was = G.prog; try { G.prog = prog; if (prog) { const c = carPaint(), k = 'kart_' + c; BODIES[k] = BODIES[k] || kartBody(c); L.push(k); } } catch (e) { /* then it is carved when it is needed */ } finally { G.prog = was; }
  return L.filter(n => BODIES[n] && !SCULPTS[n]);
}
function readySteps(id, prog) {
  const P = PLANET_BY_ID[id], set = () => { useLand(id); setZones(P); }; let L = [], t0 = 0, B = null;
  const own = LAYOUTS[id].city ? [() => earthPlan(), () => landField(id), () => { earthPlate(); }, () => { AHEAD.sheets = { id, v: earthChunks().map(q => earthSheet(q)) }; }, () => { set(); B = B || emAhead(); return readyFew(B); }] // the town: its plan, its map, its ground, its great buildings (js/earthcity.js, js/earthmap.js, js/earthmason.js)
    : [() => landField(id), () => { set(); AHEAD.ground = { id, v: groundData(P) }; }, () => { set(); if (hasGrass()) AHEAD.grass = { id, v: grassData() }; }];
  return [() => { L = readyBodies(id, prog); t0 = performance.now(); for (const n of L) askSculpt(n); }, ...own,
    () => { while (L.length && SCULPTS[L[0]]) L.shift(); if (!L.length) return; if (performance.now() - t0 > 4000 || !SC_WORKERS.asked.has(L[0])) sculptSlice(L[0], 60); return 'again'; }];
}
const readyFew = L => { const t = performance.now(); while (L.length && performance.now() - t < 100) L.shift()(); return L.length ? 'again' : undefined; }; // small steps: as many as fit into a tenth of a second
function readyRun(steps) { // one after the other, the browser may draw in between; a new world called for meanwhile ends it. 'again': the step wants another picture
  if (READY.off) { for (const f of steps) while (f() === 'again'); return; } const run = ++READY.run;
  const next = () => { if (!steps.length) return; requestAnimationFrame(() => setTimeout(() => { if (run !== READY.run) return; const f = steps.shift(); try { if (f() === 'again') steps.unshift(f); } finally { next(); } }, 0)); }; next();
}

// ---------- A landing, a saved game ----------
// The cover: the colour of the cloud, the name of the world, a bar. Every loadPlanet() of the game gets it by itself; whoever calls it may go on at once, the pictures are held until all is there.
//   readyLand(id, go, prog)   the numbers first, step by step, then go(), which calls loadPlanet()
//   readyThen(f, film)  f when the world is there, behind the cover (at once, if there is none); film: what is heard or read, as the very last
// In the last hour (the last flight, the coming home, what is told at the stones) nobody is told that something loads: no name and no bar, only the sheet that is up at that moment, the cloud or the black, and it goes away as that sheet would have.
const readyQuiet = id => !!(G.told || LANDING.told && id === 'pyra' || G.warping && id === 'haven' && G.prog && G.prog.story.step === STEP.circle); // a real yes or no: toggle(name, undefined) turns a class over
function readySheet(id, el, night, up) {
  const on = el.classList.contains('on') && el.classList.contains('quiet'), q = readyQuiet(id), back = q && !G.told && id === 'pyra', set = (dark, sheet, secs, way) => { if (!q || !on) { el.classList.toggle('night', dark); el.style.background = sheet; } el.style.setProperty('--open', secs + 's'); el.style.setProperty('--way', way); };
  el.classList.toggle('quiet', q); el.classList.toggle('bars', !!(q && !back && !up && !G.flight)); if (!q) set(night, '', 1, 'ease-out');
  else if (back || (on ? el.classList.contains('night') : +$('nightfall').style.opacity > 0.5)) set(true, '', 2.8, 'ease-in'); // as home() in js/fifth.js
  else set(false, $('cloud').style.background, G.flight ? 1.5 : 0.9, 'ease-out'); // as js/flight.js
  LANDING.told = !!G.told;
}
// What stands on the cover: the title of the world, its name below; on the way up the title of the way between them, and where it goes.
function landWords(id, up) { const el = $('landing'); el.querySelector('span').textContent = worldTitle(up ? 'space' : id); el.querySelector('em').textContent = (up ? 'To ' : '') + PLANET_BY_ID[id].name; el.classList.toggle('up', !!up); coverGround(el, id); landOnce(el, undefined, !up && !!LAYOUTS[id].city); }
// The first landing in the streets of 2026 takes longer than any after it: the driver of the graphics card makes their programs once and keeps them. That is said in one line, when it takes longer than six seconds: with a full store it does not (the browser shows it by itself, even while the page is at work).
const streetsKnown = () => { const n = streetsNote(); return !n || n.late > 1 || Object.keys(n.seen).length > 0; }; // private window: said to nobody rather than every time
function landOnce(el, how = 'margin: 1.1em 0 0', on = true) { // el: the cover; the veil of the way to Earth has it, too (js/earthload.js)
  const was = el.querySelector('small'); if (!on || streetsKnown()) { if (was) was.remove(); return; } if (was) return; const l = document.createElement('small'); l.textContent = 'First visit: preparing the streets. Next time it is quicker.';
  l.style.cssText = `font-family: var(--display); font-size: clamp(16px, 1.2vw, 25px); font-weight: 500; line-height: 1.3; text-align: center; color: var(--paper); animation: landing-late 0.8s 6s linear backwards; ${how}`; el.append(l);
}
// The bar never stands still: while nothing can be counted (the numbers of a world, a program that takes a second) it creeps on by itself, slower and slower, up to two fifths of what is left. The browser moves it, so it goes on while the page is at work. What is counted takes over as soon as it is further; it never goes back.
const BAR = { k: 0, a: null, t: 0 };
function readyBar(k, anew) {
  const b = $('landing').querySelector('b'); const t = performance.now(); if (!anew && (k === BAR.k || k < 1 && t < BAR.t)) return; /* one stride at a time: whoever counts asks again with the next picture */ BAR.k = k; if (BAR.a && !anew && BAR.a.currentTime !== null) BAR.a.currentTime += Math.max(0, t - document.timeline.currentTime); /* after a long piece of work the page still thinks of the picture before it, the browser has moved the bar on */ const now = anew ? 0 : +(getComputedStyle(b).transform.match(/\d[\d.e-]*/) || [0])[0]; if (!anew && k < 1 && k <= now) return; if (BAR.a) BAR.a.cancel(); BAR.a = null;
  const x = v => `scaleX(${v.toFixed(4)})`; b.style.transform = x(k); if (!b.animate) return; if (k >= 1) { BAR.a = b.animate([{ transform: x(now) }, { transform: x(1) }], { duration: 400, easing: 'ease-out' }); return; }
  BAR.t = anew ? 0 : t + 400; BAR.a = b.animate([{ transform: x(now), easing: 'ease-out' }, { transform: x(k), offset: 0.02, easing: 'cubic-bezier(0.2, 0.5, 0.5, 1)' }, { transform: x(k + (1 - k) * 0.4) }], { duration: 20000, fill: 'forwards' });
}
function readyCover(id, night = false, up = false) { document.body.classList.remove('opening'); const el = $('landing'), dark = +$('nightfall').style.opacity > 0.5; readySheet(id, el, night || dark, up); landWords(id, up); if (el.classList.contains('on')) return; readyBar(0, true);
  const Y = READY, now = performance.now(), from = Y.from || now, sheet = +$('cloud').style.opacity > 0.5 || dark || el.classList.contains('quiet'), wait = !sheet && readyKnown(id) && now - from < READY_SHORT; Y.due = wait ? from + READY_SHORT : 0; Y.up = sheet ? 0 : Y.due || now;
  el.classList.toggle('over', +$('cloud').style.opacity > 0.5); // out of the grey of the cloud the colour comes softly
  el.style.animationDelay = wait ? Math.round(Y.due - now) + 'ms' : ''; el.classList.toggle('late', wait); document.body.classList.toggle('held', wait); el.classList.add('on');
}
// Whoever has been on this world before may be through in a moment, and a cover that only flashes up is worse than none. So there the old picture stays for the first 0.4 seconds, and nothing is drawn over it (readyGate); the cover comes only if it takes longer
// (style.css: the browser shows it by itself, even while the page is at work), and then it stays 0.4 seconds at least. The building of the world counts: whoever calls loadPlanet() without readyLand() has built it before the cover is asked for (READY.from). When a sheet is up already, the cloud or the black, the cover is simply that one, and its name comes after 0.4 seconds.
const READY_SHORT = 400, READY_STAY = 400, readyKnown = id => { try { return (JSON.parse(localStorage.getItem(READY_KEY)) || {})[id] > 0; } catch (e) { return false; } };
const readyStays = t => { const Y = READY; return !!Y.up && t >= Y.up && t < Y.up + READY_STAY; };
// What the store of this browser has of the streets of 2026: on which levels of graphics they were there once, and which new heads with them (js/faces.js). Beside the saved games, not in them. STREETS_SET: one more when the programs of the
// streets or of the heads change; then all of it counts as new. add: these heads are through. late: a cover ran out of its time; after the second one nobody is made to wait for it again. null: nothing can be noted here (a private window).
const STREETS_KEY = 'starfall.streets', STREETS_SET = 1;
function streetsNote(add, late) {
  try { let n = JSON.parse(localStorage.getItem(STREETS_KEY)); if (!n || n.set !== STREETS_SET || !n.seen) n = { set: STREETS_SET, seen: {} }; if (add) n.seen[GFX.quality] = [...new Set([...n.seen[GFX.quality] || [], ...add])]; if (late) n.late = (n.late || 0) + 1; localStorage.setItem(STREETS_KEY, JSON.stringify(n)); return n; } catch (e) { return null; }
}
function readyOff() { // the cover goes: slowly, or without a trace if nobody has seen it yet
  const Y = READY, el = $('landing'), unseen = Y.due && performance.now() < Y.due; if (unseen) el.style.transition = 'none'; el.classList.remove('on', 'late'); document.body.classList.remove('held'); if (unseen) { void el.offsetWidth; el.style.transition = ''; } Y.due = Y.up = 0;
}
function readyLand(id, go, prog) { if (READY.off) { go(); return; } readyClock(id); readyCover(id); READY.building = true; readyRun([...readySteps(id, prog), () => { READY.building = false; go(); }]); }
// The first landing of all, for the small line in the pause menu (js/speed.js): from the cloud to the world, and the longest time in it without a new picture.
const LANDING = { told: false, on: false, id: '', t0: 0, t: 0, longest: 0, end: 0, first: null };
function readyClock(id) {
  const L = LANDING; if (L.on || L.first) return; const t0 = performance.now(); Object.assign(L, { on: true, id, t0, t: t0, longest: 0, end: 0 });
  const tick = () => { const t = performance.now(); if (document.hidden || t - L.t > 60000) L.t0 += t - L.t; else L.longest = Math.max(L.longest, t - L.t); L.t = t;
    if (G.title && !READY.building && !READY.hold) { L.on = false; return; } if (READY.building || READY.hold) L.end = 0; else L.end = L.end || t; if (!L.end || t - L.end < 1500) { requestAnimationFrame(tick); return; } L.on = false; L.first = { id, secs: (L.end - L.t0) / 1000, longest: L.longest / 1000 }; }; requestAnimationFrame(tick);
}
const readyLine = () => LANDING.first ? [`first landing: ${PLANET_BY_ID[LANDING.first.id].name}, ${LANDING.first.secs.toFixed(1)} s, longest stop ${LANDING.first.longest.toFixed(1)} s, ${!READY_BEGIN || !BEGUN.ext ? 'programs one by one' : BEGUN.off ? `programs one by one (${BEGUN.off})` : 'programs side by side'}`] : [];
// readyFirst(f, steps): f at once, before anything of the world is made (a ride goes ahead of it); before it the steps, one per picture · readyAgain(id, f): the cover once more, for the world after such a ride, then f
function readyFirst(f, steps = []) { if (READY.hold && !READY.stage) { READY.first = f; READY.prep = steps; } else f(); }
function readyAgain(id, f, o) { readyWorld(id, o); readyThen(f); }
// The look around also makes what is hidden still: in a ride all of it (a friend who joins, the finish), in a world the dust in the air, which comes after some seconds. Lamps stay as they are, their number is in every program.
{ const was = window.drawAll; window.drawAll = function () {
  const Y = READY, H = []; if (Y.on) { let n = 0; R.scene.traverseVisible(o => { if (o.isLight) n += o.isPointLight ? 1 : o.isDirectionalLight ? 8 : o.isSpotLight ? 64 : 512; }); Y.lamps = n; }
  if (Y.on && !Y.open && Y.stage === 2) { if (!G.flight) { if (R.weather && !R.weather.visible) H.push(R.weather); } else R.scene.traverse(o => { if (o.visible) return; let lamp = false; o.traverse(q => { if (q.isLight) lamp = true; }); if (!lamp) H.push(o); }); }
  for (const o of H) o.visible = true; try { return was.apply(this, arguments); } finally { for (const o of H) o.visible = false; }
}; }
// A film sets its first picture: its first step, a thousandth of a second, shows whom it brings along.
function readyStep() { if (!G.running || G.flight || G.dialogue || G.paused) return; if (G.cine && G.cine.hold) { updateCine(0.001); holdScene(0.001); } else update(0.001); }
function readyThen(f, film = false) { const door = film ? 3 : 1; if (READY.hold && READY.stage < door) READY.then.push({ f, door }); else f(); }
{ const was = window.startShot; window.startShot = function () { const c = G.cine; readyThen(() => { if (G.cine === c) { readyCut(); was(); } }, true); }; } // no voice and no sound of a film behind the cover
// What stands in the world, but has not been in the picture yet: one program at every cut of a film. There a picture that is held for a moment is not seen; made at the first sight of the thing, or while one walks, it is. Before that the
// great fight of Verdant, an hour ahead (js/blightfx.js); its programs also come with the first word of a talk, because they have to be there in time. Nothing else does: a talk should open when the key is pressed.
const LATER = { world: null, done: null, L: [], P: [] };
function readyCut(talk = false) {
  if (READY.off || READY.on || G.title || G.flight || !R.world || !R.renderer.compile || !POST.rt) return; if (LATER.world !== R.world) { LATER.world = R.world; LATER.done = new Set(); LATER.L = []; }
  try { if (BLA.queue.length) { blArriveStep(true); return; } if (talk) return; const L = LATER.L = LATER.L.filter(q => q[0].parent); if (!L.length) readyMissing(R.renderer.properties, LATER.done, L); if (!L.length) return; blGive(L); /* what makes no program costs nothing: then the next one */ for (const P of BLA.begun.splice(0)) if (BEGUN.ext && !BEGUN.off) LATER.P.push(P); else if (P.program) P.getUniforms(); } catch (e) { console.warn('ready, cut', e); }
}
function readyCutStep() { const L = LATER.P; if (!L.length) return; const p = L[0]; if (p.program && !R.renderer.getContext().getProgramParameter(p.program, READY_DONE)) return; L.shift(); if (p.program) p.getUniforms(); } // in every picture: is the card through with it? To wait for it at the cut held the picture for 0.1 to 0.2 seconds
function readyMissing(pr, done, L) { // the next ones that have no program yet
  R.scene.traverse(o => { if (L.length > 7 || !o.material || o.isLight) return; for (const m of [].concat(o.material)) { if (!m || !m.visible || L.length > 7) continue; const k = m.uuid + readyKind(o, R.scene); if (done.has(k)) continue; done.add(k); const q = pr.get(m); if (!(q.currentProgram && q.__version === m.version && !!q.instancing === !!o.isInstancedMesh && !!q.skinning === !!o.isSkinnedMesh)) L.push([o, m]); } });
}
// A talk that the first step of the game begins behind the cover starts when it opens; if the story so far is being told then, after that. Whoever only throws in a word has to wait for the next one.
{ const was = window.playDialogue; window.playDialogue = function (lines, onDone) {
  if (READY.hold && READY.stage < 3) { readyThen(() => { const d = G.dialogue; if (!d) { playDialogue(lines, onDone); return; } const f = d.onDone; const land = READY.land, mine = () => { if (!G.running || READY.land !== land) return; if (G.dialogue || G.cine || G.flight) setTimeout(mine, 300); else playDialogue(lines, onDone); }; d.onDone = function () { if (f) f.apply(this, arguments); mine(); }; }, true); return; } /* two that want to speak at one landing: the second waits until the first is through, with all that follows from it; none is lost */
  readyCut(true); return was.apply(this, arguments);
}; }
// Nothing is said, shown or done behind the cover that the player would miss. Notes, name cards and tasks wait in the queue they have anyway (hushScreen, js/ui.js), remarks and the names of places here, the radio of a flight stands still, and a key does nothing (held keys count again when the cover opens).
function readyHush() { const Y = READY, now = performance.now(); if (NOTE.hush < now + 1e5) { Y.hushTill = NOTE.hush; NOTE.hush = now + 1e6; } if (!Y.after) Y.after = []; }
function readySpeak(all = true) { // the cover opens
  const Y = READY, now = performance.now(), L = Y.after; if (!L) return; Y.after = null; NOTE.hush = all && Y.hushTill > now ? Y.hushTill : 0; if (!all) { CARD.next = null; return; } for (const q of NOTE.list) q.at = now;
  if (NOTE.hush) hushScreen((NOTE.hush - now) / 1000); else { nextNote(); if (CARD.next) { const c = CARD.next; CARD.next = null; banner(...c); } } for (const f of L) f();
}
{ const was = Voice.aside; Voice.aside = function (...a) { if (READY.hold && READY.after) READY.after.push(() => Voice.aside(...a)); else was.apply(this, a); }; }
{ const was = window.placeName; window.placeName = function (...a) { if (!READY.hold || !READY.after) { was.apply(this, a); return; } READY.place = a; if (!READY.after.place) { READY.after.place = true; READY.after.push(() => placeName(...READY.place)); } }; }
{ const was = window.updateRadio; window.updateRadio = function () { if (!READY.hold) was.apply(this, arguments); }; }
{ const was = window.onKeyPress; window.onKeyPress = function (k, printed = k) { if (!READY.hold && !READY.building) was.apply(this, arguments); else if (k === 'm' || printed === 'm') toggleMute(); else captainKey(k); }; }
{ const was = Voice.start; Voice.start = function () { return READY.hold && READY.stage < 3 ? 0 : was.apply(this, arguments); }; }
{ const was = window.skipCine; window.skipCine = function () { if (!READY.hold) was.apply(this, arguments); }; }
{ const load = window.loadPlanet; window.loadPlanet = function (id) { READY.run++; READY.building = READY.hold = false; READY.from = performance.now(); const v = load.apply(this, arguments); readyWorld(id); READY.from = 0; if (READY.hold && LAYOUTS[id].city) { const L = Object.values(EARTH_FOLK).map(q => () => { q.npc.at(); }); READY.building = true; earthWake(); readyRun([() => readyFew(L), () => { READY.building = false; }]); } /* everybody in the town looks for a place to stand; the files of its cars and passers-by are asked for (js/earthwake.js) */ return v; }; }
function readyWorld(id, { name = id, bar = 0 } = {}) { // name: under which the number of new things is remembered, for the bar; bar: how far it is already
  const Y = READY; Y.stage = Y.at = 0; Y.then = []; Y.first = Y.prep = null; if (Y.off || G.title) return;
  readyClock(id); readyCover(id); Y.hold = true; readyHush(); readyBegin(name, { most: 20, cover: k => readyBar(bar + (1 - bar) * k), done: () => { Y.hold = false; if (LAYOUTS[id].city) streetsNote(Y.late ? null : [], Y.late); /* when its time ran out some are still missing */ readyOff(); readySpeak(); } }); aheadLand(); // js/ahead.js: whom and what the first minutes bring
}

// A flight between two worlds begins in the white of the cloud the ship went up into. The cloud stays until the stars, the ship and its light are made, one program per picture: that was one stop before, when the last landing was long ago.
function readyUp(id, go) { // the two worlds as they look from above are painted first, one per picture (js/mood.js)
  if (READY.off) { go(); return; } readyCover(id, false, true); READY.building = true;
  readyRun([() => { worldSkin(G.planet); }, () => { worldSkin(PLANET_BY_ID[id]); }, () => { buildSculpt('fighter'); }, () => { READY.building = false; go(); }]);
}
{ const was = window.startFlight; window.startFlight = function (to) {
  const Y = READY; was.apply(this, arguments); if (Y.off || G.title || !G.flight || G.told) return; // what is told at the stones begins in the dark, by a clock of its own
  readyCover(to.id, !!G.flight.beast, true); /* on his back one flies into the night */ Y.stage = Y.at = 0; Y.then = []; Y.first = Y.prep = null; Y.hold = true; readyHush(); const F = G.flight;
  readyBegin('flight', { most: 20, cover: k => readyBar(k), done: () => { Y.hold = false; if (G.flight === F) readyOff(); readySpeak(); } });
}; }

// ---------- The title ----------
// The name and the menu stand in the page itself and can be read before the game has loaded; index.html keeps a click that comes too early (EARLY). Behind them the world is made ready.
function readyTitle() {
  const bar = $('opening'), end = () => { document.body.classList.remove('opening'); };
  READY.stage = 0; readySpeak(false); LANDING.told = false; readyOff(); document.body.classList.add('opening'); readyBegin('title', { most: 25, last: [readyPaint, readyFaces], cover: k => { if (bar) bar.querySelector('b').style.transform = `scaleX(${k.toFixed(3)})`; }, done: end });
}
// The painted last pass of Verdant, Nocturne and the films is the dearest program of all (a second and more): it is made here, behind the title, and not in the cloud of a landing. Onto the screen itself, for a picture of its own it would be another program.
function readyPaint() { if (LIGHT.on || !POST.comp || !POST.w) return; drawPass(POST.comp, null); R.renderer.getContext().getError(); }
// One face, so that the studio of the portraits has its programs (js/portraits.js); the others follow when the title is open.
function readyFaces() { const n = HUMANS.ready && FACE.v !== HUMANS.version && NPCS.find(q => !q.sitting); if (n || FACE.trying) return faceSlowly(FACE.trying || n.id) ? undefined : 'again'; }
function readyEarly() { if (window.EARLY === 'btn-new' && READY.on && !READY.open && READY.pics < 3) { setTimeout(readyEarly, 30); return; } /* its page is dear, too: not in the same moment as the sky */ const id = window.EARLY; window.EARLY = null; if (id && $(id) && !$(id).classList.contains('hidden')) { $(id).click(); $(id).classList.remove('chosen'); $('opening').firstElementChild.textContent = 'Getting the world ready'; } }
