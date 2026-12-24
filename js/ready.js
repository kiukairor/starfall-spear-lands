// Getting ready behind a cover (the title at the start, the cloud at a landing), so that no picture stands still for seconds.
//
// What is drawn for the first time has to be made by the graphics card: a program for every kind of surface, 100 to 400 ms each on some machines, dozens for a world. Drawn all at once that was a stop
// of 6 to 14 seconds. Here the game goes on drawing behind the cover, but through one gate: in every picture only so much that is new may pass as fits into a tenth of a second, the rest waits for the
// next one. So everything is made with the right lights, fog and shadows, by the game's own drawing, without any list of things. When a picture has nothing new left, the cover opens.
//   readyBegin(name, { cover, last, done, most })   from the next picture on; last() when all is made, still behind the cover; done() once, when all is there or after `most` seconds
//   READY.on, READY.share (0 to 1, for the bar)
// The gate stays for a while after the cover has opened: a model that arrives late then comes a few pictures later instead of stopping them all.
const READY = { on: false, open: true, name: '', done: null, seen: new WeakMap(), run: 0, hold: false, building: false, stage: 0, at: 0, then: [], spent: 0, made: 0, left: 0, quiet: 0, t0: 0, most: 20, until: 0, share: 0, want: 60, longest: 0, off: !!navigator.webdriver && !window.__ready };
const READY_AROUND = 1000, READY_MODELS = 5000, READY_MS = 90, READY_KEY = 'starfall.ready'; // so many ms of new things in one picture; how many there were the last time (for the bar only)

function readyBegin(name, o = {}) {
  const Y = READY; if (Y.off || !R.renderer) { if (o.done) o.done(); return; }
  readyGate(); let last = {}; try { last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; } catch (e) { /* private window */ }
  Object.assign(Y, { on: true, open: false, name, done: o.done || null, last: o.last || null, cover: o.cover || (() => {}), made: 0, left: 0, pics: 0, quiet: 0, t0: performance.now(), t: performance.now(), idle: performance.now(), most: o.most || 20, share: 0, want: last[name] || 60, longest: 0 });
}
// The gate: every drawing of the game goes through this one function of the renderer.
function readyGate() {
  if (READY.gate) return; READY.gate = true;
  { const F = THREE.Frustum.prototype, was = F.intersectsObject; F.intersectsObject = function (o) { return READY.on && !READY.open && READY.stage === 2 && !READY.full || was.call(this, o); }; } // the look around: also what stands beside and behind the camera
  const r = R.renderer, gl = r.getContext(), real = r.renderBufferDirect;
  r.renderBufferDirect = function (cam, scene, geo, m, o, group) {
    const Y = READY; if (!Y.on || !(scene === null || scene === POST.scene || cam === R.camera)) { real.call(r, cam, scene, geo, m, o, group); return; } // pictures that are painted only once always pass
    const k = (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : o.isSkinnedMesh ? 3 : 0) + (scene === null ? 10 : 0) + (scene && scene.fog && scene.fog.isFogExp2 ? 100 : 0) + 1000 * (typeof LIGHT === 'object' ? LIGHT.epoch : 0);
    let S = Y.seen.get(m); if (!S) Y.seen.set(m, S = new Set()); if (S.has(k)) { if (Y.open || Y.full) real.call(r, cam, scene, geo, m, o, group); return; } // behind the cover nobody misses it
    if (Y.spent > READY_MS || scene === null && !Y.pics) { Y.left++; return; } // shadows from the second picture on: in the first one the number of lamps is not known yet, all their programs were made twice
    const t = performance.now(); try { real.call(r, cam, scene, geo, m, o, group); gl.getError(); /* waits until the card is through */ } finally { S.add(k); Y.made++; Y.spent += performance.now() - t; }
  };
}
function readyBefore() { const Y = READY; if (!Y.on) return; Y.spent = 0; Y.left = 0; Y.n = Y.made; Y.full = !Y.open && Y.quiet > 0; if (Y.quiet < 2) GFX.shadowDue = true; }
function readyAfter() {
  const Y = READY; if (!Y.on) return; const t = performance.now(); if (!document.hidden) Y.longest = Math.max(Y.longest, t - Y.t); else Y.t0 += t - Y.t; Y.t = t; // a hidden window does not use up the time
  if (Y.open) { if (G.cine) Y.until = Math.max(Y.until, t + 5000); if (t > Y.until) { Y.on = false; GFX.shadowDue = true; } return; }
  // The models are waited for only a while when all the rest is there: they may come later, through the gate.
  Y.pics++; if (Y.left || Y.made !== Y.n) Y.idle = t; const calm = !Y.left && Y.made === Y.n && (!readyLoading() || t - Y.idle > READY_MODELS); Y.quiet = calm ? Y.quiet + 1 : 0; Y.share = Math.max(Y.share, Math.min(0.97, Y.made / Y.want)); const late = t - Y.t0 > Y.most * 1000;
  if (Y.quiet < 3 && !late && !(Y.stage === 2 && t - Y.at > READY_AROUND) && !(Y.stage === 3 && t - Y.at > 1200)) { Y.cover(Y.share); return; } // the last picture behind the cover is a whole one
  if (Y.hold && Y.stage < 3) {
    // Doors, one after the other: 1. what is in view is there: who called goes on, and one step of the game is made (the people of a chapter are built in it) · 2. they are there, too: a look around, a second at most, the
    // nearest first (the next turn of the head shows it) · 3. a film sets its first picture, with its sound: a second at most, too.
    const n = ++Y.stage, L = Y.then.filter(q => q.door <= n); Y.then = Y.then.filter(q => q.door > n); Y.at = t; if (n < 3 || L.length) Y.quiet = 0;
    for (const q of L) q.f(); if (n === 1 && G.running && !G.cine && !G.flight && !G.dialogue && !G.paused) update(0.001); return;
  }
  if (Y.last) { const f = Y.last; Y.last = null; f(); Y.quiet = 0; return; }
  Y.open = true; Y.until = t + 15000; Y.took = t - Y.t0; Y.late = late; Y.share = 1; Y.cover(1); try { const last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; last[Y.name] = Y.made; localStorage.setItem(READY_KEY, JSON.stringify(last)); } catch (e) { /* private window */ }
  const f = Y.done; Y.done = null; if (f) f();
}
// Models and pictures of the scenery that are still being unpacked: the world is planted again when they come.
const readyLoading = () => !!(window.SF_ASSETS && THREE.GLTFLoader && SCENERY.version < 2 && !SCENERY.done); // done also when one of them is missing: then nobody waits for it
{ const was = frame; frame = function (ts) {
  const Y = READY; if (Y.building) { lastFrame = ts; requestAnimationFrame(frame); return; } // the old world is gone, the new one is not there yet
  if (!Y.on) { was(ts); return; } const w = G.warping; if (Y.hold) G.warping = true; readyBefore(); try { was(ts); } finally { if (Y.hold) G.warping = w; readyAfter(); } // behind the cover nothing happens yet: no enemy, no film
}; }

// ---------- A step per picture ----------
// The numbers of a world (js/world.js: land, ground, grass) are reckoned before it is built, each in a picture of its own.
function readySteps(id) {
  const P = PLANET_BY_ID[id], set = () => { useLand(id); setZones(P); };
  return [() => landField(id), () => { if (BODIES['hub_' + id]) buildSculpt('hub_' + id); }, () => { set(); AHEAD.ground = { id, v: groundData(P) }; }, () => { set(); if (hasGrass()) AHEAD.grass = { id, v: grassData() }; }];
}
function readyRun(steps) { // one after the other, the browser may draw in between; a new world called for meanwhile ends it
  if (READY.off) { for (const f of steps) f(); return; } const run = ++READY.run;
  const next = () => { if (!steps.length) return; requestAnimationFrame(() => setTimeout(() => { if (run !== READY.run) return; try { steps.shift()(); } finally { next(); } }, 0)); }; next();
}

// ---------- A landing, a saved game ----------
// The cover: the colour of the cloud, the name of the world, a bar. Every loadPlanet() of the game gets it by itself; whoever calls it may go on at once, the pictures are held until all is there.
//   readyLand(id, go)   the numbers first, step by step, then go(), which calls loadPlanet()
//   readyThen(f, film)  f when the world is there, behind the cover (at once, if there is none); film: what is heard or read, as the very last
function readyCover(id) { document.body.classList.remove('opening'); const el = $('landing'); el.querySelector('span').textContent = PLANET_BY_ID[id].name; if (!el.classList.contains('on')) el.querySelector('b').style.transform = 'scaleX(0)'; el.classList.add('on'); }
function readyLand(id, go) { if (READY.off) { go(); return; } readyCover(id); READY.building = true; readyRun([...readySteps(id), () => { READY.building = false; go(); }]); }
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
  READY.stage = 0; $('landing').classList.remove('on'); document.body.classList.add('opening'); readyBegin('title', { most: 25, last: readyPaint, cover: k => { if (bar) bar.querySelector('b').style.transform = `scaleX(${k.toFixed(3)})`; }, done: end });
}
// The painted last pass of Verdant, Nocturne and the films is the dearest program of all (a second and more): it is made here, behind the title, and not in the cloud of a landing. Onto the screen itself, for a picture of its own it would be another program.
function readyPaint() { if (LIGHT.on || !POST.comp || !POST.w) return; drawPass(POST.comp, null); R.renderer.getContext().getError(); }
function readyEarly() { const id = window.EARLY; window.EARLY = null; if (id && $(id) && !$(id).classList.contains('hidden')) { $(id).classList.remove('chosen'); $(id).click(); } }
