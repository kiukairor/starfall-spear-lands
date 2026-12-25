// EARTH wakes up behind the cover of the landing (js/ready.js), not when the film of the arrival is over.
// The parked cars, the forms of all wheels and the people on foot used to be made in the first step of the game. After the film of the arrival that was one picture: more than a second of standing still, and then some more stops for the
// programs (measured on a card by the side tester). Now they are made while the cover is up, a step per picture, and drawn there, so that the gate of js/ready.js gives them their programs like everything else in view.
// The film stays as it was: a square in the rain, and nobody there. They come when it is over.
//   earthWake()   the steps, for the list in js/ready.js (loadPlanet of a town). Every step may be missing: then the first step of the game does its work as before.
//   EWAKE.film     true while the film of the arrival runs
const EWAKE = { film: false, world: null, t: 0, n: 0, P: [], most: 2500, long: 4000 };
const EWAKE_CARS = ['city', 'cab', 'van', 'trolley', 'tug', 'moped', 'trike', 'boat']; // as in askCars (js/carbodies.js); a file that has been unpacked is taken out of SF_ASSETS
function earthWake() {
  const on = f => () => (EWAKE.world && EWAKE.world === R.world ? f() : undefined), wait = f => on(() => { if (f()) { EWAKE.t = 0; return; } EWAKE.t = EWAKE.t || performance.now(); if (performance.now() - EWAKE.t < EWAKE.most) return 'again'; EWAKE.t = 0; }), many = (n, f) => on(() => { if (f() && ++EWAKE.n < n) return 'again'; EWAKE.n = 0; });
  return [() => { EWAKE.film = false; EWAKE.t = EWAKE.n = 0; EWAKE.P = []; EWAKE.world = G.planet && G.planet.id === 'earth' ? R.world : null; },
    on(() => { if (WHEELS.world !== R.world) layWheels(); }), on(() => { if (WV.scene !== R.world) buildWheelView(); passersLoad(); }),
    wait(() => !window.SF_ASSETS || !EWAKE_CARS.some(k => SF_ASSETS['earth_' + k])), // not longer than two and a half seconds: a car that comes later comes as it did before
    many(12, () => { stepCrowd(0.001); return !CROWD.off && CROWD.first > 0; }),
    wait(() => !WALKERS.ask || WALKERS.gl),
    many(24, () => { const n = CV2.bodies.length; CV2.buildT = CV2.pickT = -1; viewCrowd(0.001); return CV2.bodies.length > n; }), // one body each time, until there are as many as this level has
    on(() => { viewEarthJobs(0); READY.last = [wakeAhead]; }), // the football cage
    many(8, () => { const L = HANG.list.filter(o => o.m).length; HANG.buildT = 0; viewHangout(0.001); return HANG.list.filter(o => o.m).length > L; })];
}
// What stands in the town unseen (the cage, what falls in a tremor: townAhead, js/inside.js) gets its programs as the last thing behind the cover: all are begun, a picture each, and waited for, four seconds at most. Given while one walks they stopped the picture for up to half a second each.
function wakeAhead() {
  const E = EWAKE, Q = POCKET, gl = R.renderer.getContext(), P = R.renderer.info.programs, now = performance.now(); if (E.world !== R.world || Q.world !== R.world || !POST.rt) return; E.t = E.t || now; if (now - E.t > E.long) return;
  if (Q.town.length) { const n = P.length; blGive(Q.town); E.P.push(...P.slice(n)); return 'again'; }
  if (!BEGUN.ext) return; while (E.P.length && (!E.P[0].program || gl.getProgramParameter(E.P[0].program, READY_DONE))) E.P.shift(); return E.P.length ? 'again' : undefined;
}
// During the film the passers-by are put aside, or their shadows would lie on an empty square (js/earthshade.js).
{ const was = earthArrive; earthArrive = function (done) {
  const L = CROWD.world === R.world ? CROWD.list : null, back = () => { EWAKE.film = false; if (L && CROWD.world === R.world) CROWD.list = L.concat(CROWD.list); }; EWAKE.film = true; if (L) CROWD.list = []; was.call(this, () => { back(); done(); });
}; }
{ const was = viewWheels; viewWheels = function (dt) { const here = WV.scene === R.world && WV.root; if (here) WV.root.visible = !EWAKE.film; if (EWAKE.film && here) { WHEELS.lights.length = 0; return; } was(dt); }; }
{ const was = viewCrowd; viewCrowd = function (dt) {
  const here = CV2.world === R.world && CV2.tops; if (here) CV2.tops.visible = !EWAKE.film; if (!EWAKE.film || !here) { was(dt); return; }
  for (const q of CV2.coats) q.visible = false; for (const b of CV2.bodies) b.model.visible = false; for (const o of [...HANG.list, ...HANG.walk]) if (o.m) o.m.visible = false; hangCourt(false);
}; }
