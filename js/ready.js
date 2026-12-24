// Getting ready behind a cover (the title at the start, the cloud at a landing), so that no picture stands still for seconds.
//
// What is drawn for the first time has to be made by the graphics card: a program for every kind of surface, 100 to 400 ms each on some machines, dozens for a world. Drawn all at once that was a stop
// of 6 to 14 seconds. Here the game goes on drawing behind the cover, but through one gate: in every picture only so much that is new may pass as fits into a tenth of a second, the rest waits for the
// next one. So everything is made with the right lights, fog and shadows, by the game's own drawing, without any list of things. When a picture has nothing new left, the cover opens.
//   readyBegin(name, { cover, done, most })   from the next picture on; done() once, when all is there or after `most` seconds
//   READY.on, READY.share (0 to 1, for the bar)
// The gate stays for a while after the cover has opened: a model that arrives late then comes a few pictures later instead of stopping them all.
const READY = { on: false, open: true, name: '', done: null, seen: new WeakMap(), spent: 0, made: 0, left: 0, quiet: 0, t0: 0, most: 20, until: 0, share: 0, want: 60, longest: 0, off: !!navigator.webdriver && !window.__ready };
const READY_MS = 90, READY_KEY = 'starfall.ready'; // so many ms of new things in one picture; how many there were the last time (for the bar only)

function readyBegin(name, o = {}) {
  const Y = READY; if (Y.off || !R.renderer) { if (o.done) o.done(); return; }
  readyGate(); let last = {}; try { last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; } catch (e) { /* private window */ }
  Object.assign(Y, { on: true, open: false, name, done: o.done || null, cover: o.cover || (() => {}), made: 0, left: 0, quiet: 0, t0: performance.now(), t: performance.now(), most: o.most || 20, share: 0, want: last[name] || 60, longest: 0 });
}
// The gate: every drawing of the game goes through this one function of the renderer.
function readyGate() {
  if (READY.gate) return; READY.gate = true; const r = R.renderer, gl = r.getContext(), real = r.renderBufferDirect;
  r.renderBufferDirect = function (cam, scene, geo, m, o, group) {
    const Y = READY; if (!Y.on || !(scene === null || scene === POST.scene || cam === R.camera)) { real.call(r, cam, scene, geo, m, o, group); return; } // pictures that are painted only once always pass
    const k = (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : o.isSkinnedMesh ? 3 : 0) + (scene === null ? 10 : 0) + (scene && scene.fog && scene.fog.isFogExp2 ? 100 : 0) + 1000 * (typeof LIGHT === 'object' ? LIGHT.epoch : 0);
    let S = Y.seen.get(m); if (!S) Y.seen.set(m, S = new Set()); if (S.has(k)) { if (Y.open || Y.full) real.call(r, cam, scene, geo, m, o, group); return; } // behind the cover nobody misses it
    if (Y.spent > READY_MS) { Y.left++; return; }
    const t = performance.now(); try { real.call(r, cam, scene, geo, m, o, group); gl.getError(); /* waits until the card is through */ } finally { S.add(k); Y.made++; Y.spent += performance.now() - t; }
  };
}
function readyBefore() { const Y = READY; if (!Y.on) return; Y.spent = 0; Y.left = 0; Y.n = Y.made; Y.full = !Y.open && Y.quiet > 0; if (Y.quiet < 2) GFX.shadowDue = true; }
function readyAfter() {
  const Y = READY; if (!Y.on) return; const t = performance.now(); if (!document.hidden) Y.longest = Math.max(Y.longest, t - Y.t); else Y.t0 += t - Y.t; Y.t = t; // a hidden window does not use up the time
  if (Y.open) { if (t > Y.until) { Y.on = false; GFX.shadowDue = true; } return; }
  const calm = !Y.left && Y.made === Y.n && !readyLoading(); Y.quiet = calm ? Y.quiet + 1 : 0; Y.share = Math.max(Y.share, Math.min(0.97, Y.made / Y.want)); const late = t - Y.t0 > Y.most * 1000;
  if (Y.quiet < 3 && !late) { Y.cover(Y.share); return; } // the last picture behind the cover is a whole one
  Y.open = true; Y.until = t + 15000; Y.took = t - Y.t0; Y.late = late; Y.share = 1; Y.cover(1); try { const last = JSON.parse(localStorage.getItem(READY_KEY)) || {}; last[Y.name] = Y.made; localStorage.setItem(READY_KEY, JSON.stringify(last)); } catch (e) { /* private window */ }
  const f = Y.done; Y.done = null; if (f) f();
}
// Models and pictures of the scenery that are still being unpacked: the world is planted again when they come.
const readyLoading = () => !!(window.SF_ASSETS && THREE.GLTFLoader && SCENERY.version < 2);
{ const was = frame; frame = function (ts) { if (READY.on) readyBefore(); try { was(ts); } finally { if (READY.on) readyAfter(); } }; }

// ---------- The title ----------
// The name and the menu stand in the page itself and can be read before the game has loaded; index.html keeps a click that comes too early (EARLY). Behind them the world is made ready.
function readyTitle() {
  const bar = $('opening'), end = () => { document.body.classList.remove('opening'); };
  document.body.classList.add('opening'); readyBegin('title', { most: 25, cover: k => { if (bar) bar.querySelector('b').style.transform = `scaleX(${k.toFixed(3)})`; }, done: end });
}
function readyEarly() { const id = window.EARLY; window.EARLY = null; if (id && $(id) && !$(id).classList.contains('hidden')) { $(id).classList.remove('chosen'); $(id).click(); } }
