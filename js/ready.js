// Getting ready behind a cover (the title at the start, the cloud at a landing), so that no picture stands still for seconds.
//
// What is drawn for the first time has to be made by the graphics card: a program for every kind of surface, 100 to 400 ms each on some machines, dozens for a world. Drawn all at once that was a stop
// of 6 to 14 seconds. Here the game goes on drawing behind the cover, but through one gate: in every picture only so much that is new may pass as fits into a tenth of a second, the rest waits for the
// next one. So everything is made with the right lights, fog and shadows, by the game's own drawing, without any list of things. When a picture has nothing new left, the cover opens.
//   readyBegin(name, { cover, last, done, most })   from the next picture on; last: a list of what comes when all is made, still behind the cover, one per picture ('again': once more); done() once, when all is there or after `most` seconds
//   READY.on, READY.share (0 to 1, for the bar)
// The gate stays for a while after the cover has opened: a model that arrives late then comes a few pictures later instead of stopping them all.
const READY = { on: false, open: true, name: '', done: null, seen: new WeakMap(), log: [], run: 0, hold: false, building: false, stage: 0, at: 0, then: [], spent: 0, made: 0, left: 0, quiet: 0, t0: 0, most: 20, until: 0, share: 0, want: 60, longest: 0, off: window.__ready === 0 }; // tests go the same way as players; who needs all at once sets window.__ready = 0 before the page loads
const READY_AROUND = window.__readyAround ?? 1000, READY_MODELS = 5000, READY_MS = window.__readyMs ?? 90, // to be tried out from outside, before the page loads
  READY_KEY = 'starfall.ready'; // so many ms of new things in one picture; how many there were the last time (for the bar only)

function readyBegin(name, o = {}) {
  const Y = READY; if (Y.off || !R.renderer) { if (o.done) o.done(); return; }
  readyGate(); let last = {}; try { last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; } catch (e) { /* private window */ }
  Object.assign(Y, { on: true, open: false, name, done: o.done || null, last: o.last || null, cover: o.cover || (() => {}), log: [], made: 0, left: 0, pics: 0, quiet: 0, t0: performance.now(), t: performance.now(), idle: performance.now(), most: o.most || 20, share: 0, want: last[name] || 60, longest: 0 });
}
// What asks for a program of its own: many at once, with colours, with bones, in the shadow, in which fog.
const readyKind = (o, scene) => (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : o.isSkinnedMesh ? 3 : 0) + (scene === null ? 10 : 0) + (scene && scene.fog && scene.fog.isFogExp2 ? 100 : 0) + 1000 * (typeof LIGHT === 'object' ? LIGHT.epoch : 0);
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
// The gate: every drawing of the game goes through this one function of the renderer.
function readyGate() {
  if (READY.gate) return; READY.gate = true;
  { const F = THREE.Frustum.prototype, was = F.intersectsObject; F.intersectsObject = function (o) { return READY.on && !READY.open && READY.stage === 2 && !READY.full || was.call(this, o); }; } // the look around: also what stands beside and behind the camera
  const r = R.renderer, gl = r.getContext(), real = r.renderBufferDirect;
  r.renderBufferDirect = function (cam, scene, geo, m, o, group) {
    const Y = READY; if (!Y.on || !(scene === null || scene === POST.scene || cam === R.camera)) { real.call(r, cam, scene, geo, m, o, group); return; } // pictures that are painted only once always pass
    const k = readyKind(o, scene);
    let S = Y.seen.get(m); if (!S) Y.seen.set(m, S = new Set()); if (S.has(k)) { if (Y.open || Y.full) real.call(r, cam, scene, geo, m, o, group); return; } // behind the cover nobody misses it
    if (Y.spent > READY_MS || !Y.pics && !Y.open) { Y.left++; return; } // nothing yet in the very first picture: it has the panorama of the sky to paint, and the number of lamps is not known yet (the programs of all shadows were made twice)
    const t = performance.now(); try { real.call(r, cam, scene, geo, m, o, group); gl.getError(); /* waits until the card is through */ } finally { S.add(k); Y.made++; Y.spent += performance.now() - t; }
  };
}
// What is painted once and does not go through the gate counts all the same: the panorama of the sky in the first picture, the surroundings that things mirror in the second.
for (const n of ['moodPano', 'updateEnvironment']) { const was = window[n]; window[n] = function () { const Y = READY, on = Y.on && !Y.open; if (on && !Y.pics && n === 'updateEnvironment') { Y.left++; return; } const t = performance.now(), v = was.apply(this, arguments); if (on) Y.spent += performance.now() - t; return v; }; }
function readyBefore() { const Y = READY; if (!Y.on) return; Y.spent = typeof AvatarCreator === 'object' && AvatarCreator.running && !AvatarCreator.whole ? 1e9 : 0; /* the page of the hero goes first */ Y.left = 0; Y.n = Y.made; Y.full = !Y.open && Y.quiet > 0; if (Y.quiet < 2) GFX.shadowDue = true; }
function readyAfter() {
  const Y = READY; if (!Y.on) return; const t = performance.now(); if (!Y.open) Y.log.push([Math.round(t - Y.t), Math.round(Math.min(Y.spent, 1e5)), Y.made - Y.n, Y.stage]); /* each covered picture: ms since the last one, ms of it for new things, how many, which door */ if (!document.hidden) Y.longest = Math.max(Y.longest, t - Y.t); else Y.t0 += t - Y.t; Y.t = t; // a hidden window does not use up the time
  if (Y.open) { if (G.cine) Y.until = Math.max(Y.until, t + 5000); if (t > Y.until) { Y.on = false; GFX.shadowDue = true; } return; }
  // The models are waited for only a while when all the rest is there: they may come later, through the gate.
  Y.pics++; if (Y.left || Y.made !== Y.n) Y.idle = t; const calm = !Y.left && Y.made === Y.n && (!readyLoading() || t - Y.idle > READY_MODELS); Y.quiet = calm ? Y.quiet + 1 : 0; Y.share = Math.max(Y.share, Math.min(0.97, Y.made / Y.want)); const late = t - Y.t0 > Y.most * 1000;
  if (Y.quiet < (Y.hold && Y.stage < 3 ? 1 : 2) && !late && !(Y.stage === 2 && t - Y.at > READY_AROUND) && !(Y.stage === 3 && t - Y.at > 1200)) { Y.cover(Y.share); return; } // the last picture behind the cover is a whole one
  if (Y.hold && Y.stage < 3) {
    // Doors, one after the other: 1. what is in view is there: who called goes on, and one step of the game is made (the people of a chapter are built in it) · 2. they are there, too: a look around, a second at most, the
    // nearest first (the next turn of the head shows it) · 3. a film sets its first picture, with its sound: a second at most, too.
    const n = ++Y.stage, L = Y.then.filter(q => q.door <= n); Y.then = Y.then.filter(q => q.door > n); Y.at = t; if (n < 3 || L.length) Y.quiet = 0;
    for (const q of L) q.f(); if (n === 1 && G.running && !G.cine && !G.flight && !G.dialogue && !G.paused) update(0.001); return;
  }
  if (Y.last && Y.last.length && !late) { if (Y.last[0]() !== 'again') Y.last.shift(); Y.quiet = 0; Y.idle = t; return; }
  Y.open = true; Y.until = t + 15000; Y.took = t - Y.t0; Y.late = late; Y.share = 1; Y.cover(1); try { const last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; last[Y.name] = Y.made; localStorage.setItem(READY_KEY, JSON.stringify(last)); } catch (e) { /* private window */ }
  const f = Y.done; Y.done = null; if (f) f();
}
// Models and pictures of the scenery that are still being unpacked: the world is planted again when they come.
const readyLoading = () => !!(window.SF_ASSETS && THREE.GLTFLoader && SCENERY.version < 2 && !SCENERY.done); // done also when one of them is missing: then nobody waits for it
{ const was = frame; frame = function (ts) {
  const Y = READY; if (Y.building) { lastFrame = ts; requestAnimationFrame(frame); return; } // the old world is gone, the new one is not there yet
  if (!Y.on) { was(ts); return; } const w = G.warping;
  if (!Y.open && Y.left && Y.pics % 6 && !G.flight) { lastFrame = ts; requestAnimationFrame(frame); readyBefore(); try { if (BLA.queue.length) blArriveStep(); renderScene(); } finally { readyAfter(); } return; } // nothing changes behind the cover: five pictures of six are only drawn, not reckoned anew (a film on a stage of its own is a flight: there the world would be drawn, which nobody sees)
  if (Y.hold) G.warping = true; readyBefore(); try { was(ts); } finally { if (Y.hold) G.warping = w; readyAfter(); } // behind the cover nothing happens yet: no enemy, no film
}; }

// ---------- A step per picture ----------
// The numbers of a world (js/world.js: land, ground, grass) are reckoned before it is built, each in a picture of its own. Meanwhile the helpers (js/sculpt.js) carve the large bodies of the first picture:
// the house, the shed, the armoury, your kart. Whoever is not done after four seconds, or has no helpers, is carved here, a slice per picture.
function readyBodies(id, prog = G.prog) {
  const L = ['hub_' + id, 'shed', 'armory'], was = G.prog; try { G.prog = prog; if (prog) { const c = carPaint(), k = 'kart_' + c; BODIES[k] = BODIES[k] || kartBody(c); L.push(k); } } catch (e) { /* then it is carved when it is needed */ } finally { G.prog = was; }
  return L.filter(n => BODIES[n] && !SCULPTS[n]);
}
function readySteps(id, prog) {
  const P = PLANET_BY_ID[id], set = () => { useLand(id); setZones(P); }; let L = [], t0 = 0;
  return [() => { L = readyBodies(id, prog); t0 = performance.now(); for (const n of L) askSculpt(n); }, () => landField(id), () => { if (LAYOUTS[id].city) return; /* Earth builds itself: js/earthcity.js */ set(); AHEAD.ground = { id, v: groundData(P) }; }, () => { if (LAYOUTS[id].city) return; set(); if (hasGrass()) AHEAD.grass = { id, v: grassData() }; },
    () => { while (L.length && SCULPTS[L[0]]) L.shift(); if (!L.length) return; if (performance.now() - t0 > 4000 || !SC_WORKERS.asked.has(L[0])) sculptSlice(L[0], 60); return 'again'; }];
}
function readyRun(steps) { // one after the other, the browser may draw in between; a new world called for meanwhile ends it. 'again': the step wants another picture
  if (READY.off) { for (const f of steps) while (f() === 'again'); return; } const run = ++READY.run;
  const next = () => { if (!steps.length) return; requestAnimationFrame(() => setTimeout(() => { if (run !== READY.run) return; const f = steps.shift(); try { if (f() === 'again') steps.unshift(f); } finally { next(); } }, 0)); }; next();
}

// ---------- A landing, a saved game ----------
// The cover: the colour of the cloud, the name of the world, a bar. Every loadPlanet() of the game gets it by itself; whoever calls it may go on at once, the pictures are held until all is there.
//   readyLand(id, go, prog)   the numbers first, step by step, then go(), which calls loadPlanet()
//   readyThen(f, film)  f when the world is there, behind the cover (at once, if there is none); film: what is heard or read, as the very last
function readyCover(id) { document.body.classList.remove('opening'); const el = $('landing'); el.querySelector('span').textContent = PLANET_BY_ID[id].name; if (!el.classList.contains('on')) el.querySelector('b').style.transform = 'scaleX(0)'; el.classList.add('on'); }
function readyLand(id, go, prog) { if (READY.off) { go(); return; } readyCover(id); READY.building = true; readyRun([...readySteps(id, prog), () => { READY.building = false; go(); }]); }
function readyThen(f, film = false) { const door = film ? 3 : 1; if (READY.hold && READY.stage < door) READY.then.push({ f, door }); else f(); }
{ const was = window.startShot; window.startShot = function () { const c = G.cine; readyThen(() => { if (G.cine === c) was(); }, true); }; } // no voice and no sound of a film behind the cover
{ const was = window.skipCine; window.skipCine = function () { if (!READY.hold) was.apply(this, arguments); }; }
{ const load = window.loadPlanet; window.loadPlanet = function (id) {
  const Y = READY; Y.run++; Y.building = Y.hold = false; Y.stage = Y.at = 0; Y.then = []; const v = load.apply(this, arguments); if (Y.off || G.title) return v;
  readyCover(id); Y.hold = true; const el = $('landing'); readyBegin(id, { most: 20, cover: k => { el.querySelector('b').style.transform = `scaleX(${k.toFixed(3)})`; }, done: () => { Y.hold = false; el.classList.remove('on'); } }); return v;
}; }

// ---------- The title ----------
// The name and the menu stand in the page itself and can be read before the game has loaded; index.html keeps a click that comes too early (EARLY). Behind them the world is made ready.
function readyTitle() {
  const bar = $('opening'), end = () => { document.body.classList.remove('opening'); };
  READY.stage = 0; $('landing').classList.remove('on'); document.body.classList.add('opening'); readyBegin('title', { most: 25, last: [readyPaint, readyFaces], cover: k => { if (bar) bar.querySelector('b').style.transform = `scaleX(${k.toFixed(3)})`; }, done: end });
}
// The painted last pass of Verdant, Nocturne and the films is the dearest program of all (a second and more): it is made here, behind the title, and not in the cloud of a landing. Onto the screen itself, for a picture of its own it would be another program.
function readyPaint() { if (LIGHT.on || !POST.comp || !POST.w) return; drawPass(POST.comp, null); R.renderer.getContext().getError(); }
// One face, so that the studio of the portraits has its programs (js/portraits.js); the others follow when the title is open.
function readyFaces() { const n = HUMANS.ready && FACE.v !== HUMANS.version && NPCS.find(q => !q.sitting); if (n || FACE.trying) return faceSlowly(FACE.trying || n.id) ? undefined : 'again'; }
function readyEarly() { if (window.EARLY === 'btn-new' && READY.on && !READY.open && READY.pics < 3) { setTimeout(readyEarly, 30); return; } /* its page is dear, too: not in the same moment as the sky */ const id = window.EARLY; window.EARLY = null; if (id && $(id) && !$(id).classList.contains('hidden')) { $(id).click(); $(id).classList.remove('chosen'); $('opening').firstElementChild.textContent = 'Getting the world ready'; } }
