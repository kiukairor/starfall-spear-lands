// EARTH wakes up in the dark of the arrival film: after the landing the screen is black, rain on the hull, and then the ship's door opens (the last shot in js/earthfilm.js).
// The parked cars, the forms of all wheels and the people on foot used to be made in the first step of the game. After the film that was one picture: more than a second of standing still, and then some more stops for the programs
// (measured on a card by the side tester). Behind the cover of the landing the same work made the landing 3.3 seconds longer. In the dark nobody sees that a picture stands still: the work is done there, a step per picture, and the door waits for it.
// What stands on the square stays hidden until the film is over; it is as empty as it was.
//   earthWake()       behind the cover (js/ready.js): only asks for the files, they are unpacked while the film runs
//   earthWakeIdle()   behind the cover, in every picture that only waits for the card (R15): what the rules have to do is done there, hidden
//   earthWakeDark()   the dark begins      earthWakeStep()   once a picture; true when all is there, or after EWAKE.most ms
// Whoever leaves the film before that (the captain's key, enter twice) gets the cover of the landing once more, as long as there is something to make, and the rest is made behind it (wakeLeft). It used to be made in the first steps of the game: up to a second in which the picture stood still.
const EWAKE = { dark: false, world: null, steps: null, t0: 0, P: [], away: null, took: 0, most: 2400, rest: 0, log: [], early: null, made: 0, film: false, times: [] };
function earthWake() { const E = EWAKE; E.dark = E.film = false; E.steps = E.away = E.early = null; E.P = []; E.made = 0; E.times = []; E.world = G.planet && G.planet.id === 'earth' ? R.world : null; if (E.world) { askCars(); passersLoad(); readyThen(crowdClose); } }
// What only the rules do (places for everybody, forms of the cars, the first bodies: a second) is done behind the cover, in the pictures in which the page only waits for the programs of the town: a step in each of them (earthWakeIdle, called by js/ready.js), so it costs little time.
// The programs of what is made here stay in the dark. A card was measured on 25 December 2026: they take it about three seconds wherever they are begun. In the clouds the film stood still for them in full view, behind the cover the landing became that much longer.
//   earthWakeFilm()   from the landing: a film will follow, so what is made now stays hidden (the film's end shows it)
const wakeMany = (n, f) => { let k = 0; return () => { if (f() && ++k < n) return 'again'; k = 0; }; }, wakeHung = () => HANG.list.filter(o => o.m).length;
const wakeBody = () => { const n = CV2.bodies.length; CV2.buildT = CV2.pickT = -1; viewCrowd(0.001, true); return CV2.bodies.length > n; }, wakeBodies = wakeMany(24, wakeBody); // one body each time, until there are as many as this level has
const wakeCourt = wakeMany(8, () => { const n = wakeHung(); HANG.buildT = 0; viewHangout(0.001); return wakeHung() > n; }); // and those at the football court
function wakeRules(few) { // few: so many ms of looking for places in one picture
  return [() => { if (WHEELS.world !== R.world) layWheels(); }, ...wheelForms().map(f => () => { packForms(f()); }), () => { if (WV.scene !== R.world) buildWheelView(); if (WV.root) WV.root.visible = false; },
    wakeMany(200, () => { CROWD.ms = few; try { stepCrowd(0.001); } finally { CROWD.ms = 0; } return !CROWD.off && CROWD.first > 0; }),
    wakeMany(4, wakeBody), () => { viewEarthJobs(0); if (BLADE.world !== R.world) buildLeaf(); BLADE.view.visible = false; }];
}
function earthWakeFilm() { const E = EWAKE; E.film = !!E.world && E.world === R.world && !READY.off && !(G.prog.earth && G.prog.earth.dawn); }
// The next step. Not while the card has little to do and there is more to give to it: a long step would let it wait.
function earthWakeIdle() {
  const E = EWAKE; if (!E.film && E.world && E.world === R.world) { crowdIdle(); return; } if (!E.film || E.world !== R.world || E.steps || G.cine || E.early && !E.early.length || BEGUN.todo.length && BEGUN.L.length < 6) return; if (!E.early) { if (!WALKERS.gl || !CAR3.kinds.city || !CAR3.kinds.van || !HUMANS.ready) return; E.dark = true; E.early = wakeRules(30); }
  const p = G.player, x = p.x, y = p.y, t = performance.now(), n = E.early.length; p.x = EARTH_STAND[0] * PX; p.y = EARTH_STAND[1] * PX; /* where the film will put you */ try { if (E.early[0]() !== 'again') E.early.shift(); } finally { p.x = x; p.y = y; } E.times.push([n, Math.round(performance.now() - t)]); /* for tests: steps left, ms */
}
// What else is in the world and was not seen in the film: the dragon's harness, a house far away.
function wakeRest() { if (!POST.rt) return; const D = ERD.done; ERD.done = new Set(); try { const L = earthUnready(R.renderer.properties); EWAKE.rest = L.length; POCKET.town.push(...L); } finally { ERD.done = D; } }
// Whatever one sees first when the door opens comes first; what is far away (the football court, the leaf) last, for after three seconds the door opens anyway.
const wakeAll = () => { for (const o of [...CV2.bodies.map(b => b.model), CV2.tops, ...CV2.coats, WV.root, BD.view, DG.view, R.particleMesh, R.sparkMesh, R.weather /* all these (dust, sparks, what falls from the sky) come from another world, with programs for that one */, ...HANG.list.map(q => q.m), BLADE.view]) if (o) townAhead(o); };
function earthWakeDark() {
  const E = EWAKE; if (!E.world || E.world !== R.world || E.steps) return; E.dark = true; E.t0 = performance.now(); E.log = []; const left = E.early || wakeRules(0); /* what was not done behind the cover; then the bodies once more, in case their files came late */ E.early = []; E.made = R.renderer.info.programs.length; if (E.away) { CROWD.list = E.away; E.away = null; }
  // the programs of what one sees first, and while the card is at them the other bodies and the paint on the roads; then the programs of these
  E.steps = [...left, wakeAll, wakeGive, wakeBodies, wakeCourt, () => { if (HPA.root) homePaintDue(); }, wakeRest, wakePrograms, () => { E.made = R.renderer.info.programs.length - E.made; E.away = CROWD.list; CROWD.list = []; /* or their shadows would lie on an empty square (js/earthshade.js) */ }];
}
function earthWakeStep() {
  const E = EWAKE, S = E.steps; if (!S || !S.length) return true; if (E.world !== R.world) { E.steps = []; return true; } const late = performance.now() - E.t0 > E.most; if (late) S.splice(0, S.length - 1); const t0 = performance.now(), n = S.length; if (S[0]() !== 'again') S.shift(); E.took = performance.now() - E.t0; E.log.push([n, Math.round(t0 - E.t0), Math.round(performance.now() - t0)]); /* for tests: steps left, when, how long */ return !S.length;
}
// All that has just been made, and what stands in the town unseen (the cage, what falls in a tremor), begins its programs, up to four a picture, and they are waited for together.
// After three fifths of the time none is begun any more, so that those that are begun are finished when the door opens; the others follow in the game, one after the other (js/inside.js).
function wakeGive() {
  const E = EWAKE, Q = POCKET, P = R.renderer.info.programs; if (Q.world !== R.world || !POST.rt) return;
  for (let k = 0; k < 4 && Q.town.length; k++) { if (performance.now() - E.t0 > E.most * 0.6) return; const n = P.length; blGive(Q.town); E.P.push(...P.slice(n)); } if (Q.town.length) return 'again';
}
function wakePrograms() {
  const E = EWAKE, gl = R.renderer.getContext(); if (wakeGive()) return 'again'; if (!BEGUN.ext) return; while (E.P.length && (!E.P[0].program || gl.getProgramParameter(E.P[0].program, READY_DONE))) E.P.shift(); return E.P.length ? 'again' : undefined;
}
function wakeOver() { const E = EWAKE; E.dark = false; E.early = []; if (E.away && CROWD.world === R.world) CROWD.list = E.away.concat(CROWD.list); E.away = null; } // everybody shows
const wakeSeen = () => { // who stands there at the first step, and the hero's companions (made for the fog of another world: they came one by one at the opening, 0.3 s each). Every object, not every surface once: a fine and a coarse body can wear the same one and need two programs
  const Q = POCKET, was = Q.town; Q.town = []; for (const o of [...CV2.bodies.map(b => b.model), CV2.tops, ...CV2.coats, WV.root, BD.view, DG.view, R.particleMesh, R.sparkMesh, R.weather]) if (o) townAhead(o); const L = Q.town; Q.town = was; return L; };
const wakeFar = new Set([wakeAll, wakeGive, wakeRest, wakePrograms]); // steps of the dark that whoever leaves does not wait for: the game makes these programs one after the other (js/inside.js)
// The film was left and not all is there. When the card has programs to make, the cover comes at once and stays until they are there. When it knows them all (a second landing, the end of the dark), only the rules have something to do: then the old picture stays,
// and the cover comes only if that takes longer than 0.4 s (readyCover).
function wakeLeft(go) {
  const E = EWAKE, id = G.planet.id, el = $('landing'), r = R.renderer, gl = r.getContext(), P = r.info.programs, had = P.length, give = () => { let L = null; return () => { L = L || wakeSeen(); for (let i = 0; i < 4 && L.length; i++) blGive(L); return L.length ? 'again' : undefined; }; };
  if (BEGUN.ext === undefined) BEGUN.ext = gl.getExtension('KHR_parallel_shader_compile'); /* the question whether a program is finished may only be put after this one, and not at all in a browser that does not have it */ const L = wakeSeen(); while (L.length && P.length === had) blGive(L); const fresh = P.length > had || !!BEGUN.ext && E.P.some(q => q.program && !gl.getProgramParameter(q.program, READY_DONE));
  READY.from = performance.now() - (fresh ? READY_SHORT : 0); readyCover(id); READY.from = 0; READY.building = G.warping = true; /* a second press of the key waits */ if (!E.steps && E.away) { CROWD.list = E.away; E.away = null; }
  const S = [give(), ...(E.steps || [...(E.early || wakeRules(30)), wakeBodies, wakeCourt, () => { if (HPA.root) homePaintDue(); }]).filter(f => !wakeFar.has(f)), give()], n = S.length; let k = 0; E.dark = true; E.early = []; E.steps = []; // the card begins at once with what is there and works while the rules do the rest
  readyRun([() => { const t = performance.now(); do { if (S[0]() !== 'again') { S.shift(); k++; } } while (S.length && performance.now() - t < 60); /* pictures come slowly while the card is at its programs: so as many steps as fit into one */ el.querySelector('b').style.transform = `scaleX(${(0.4 * k / n).toFixed(3)})`; return S.length ? 'again' : undefined; },
    () => { READY.building = false; wakeOver(); const on = () => { G.warping = false; go(); }; if (fresh || P.length > had) readyAgain(id, on, { name: id + ' again', bar: 0.4 }); else { readyOff(); on(); } }]);
}
{ const was = earthArrive; earthArrive = function (done) { const W = EWAKE; W.film = false; if (W.early && !W.away && CROWD.world === R.world) { W.away = CROWD.list; CROWD.list = []; } /* the cover opened before all was done */ let film = null; was.call(this, () => {
  if (film && film.i < film.shots.length && W.world === R.world && !READY.off && !READY.hold && !(W.steps && !W.steps.length)) wakeLeft(done); else { wakeOver(); done(); } }); film = G.cine; }; }
{ const was = viewWheels; viewWheels = function (dt) { const here = WV.scene === R.world && WV.root; if (here) WV.root.visible = !EWAKE.dark; if (EWAKE.dark) { WHEELS.lights.length = 0; return; } was(dt); }; }
{ const was = viewCrowd; viewCrowd = function (dt, make) {
  if (!EWAKE.dark || make) was(dt); if (CV2.world !== R.world || !CV2.tops) return; CV2.tops.visible = !EWAKE.dark; if (!EWAKE.dark) return;
  for (const q of CV2.coats) q.visible = false; for (const b of CV2.bodies) b.model.visible = false; for (const o of [...HANG.list, ...HANG.walk]) if (o.m) o.m.visible = false; hangCourt(false);
}; }
