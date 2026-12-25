// EARTH wakes up in the dark of the arrival film: after the landing the screen is black, rain on the hull, and then the ship's door opens (the last shot in js/earthfilm.js).
// The parked cars, the forms of all wheels and the people on foot used to be made in the first step of the game. After the film that was one picture: more than a second of standing still, and then some more stops for the programs
// (measured on a card by the side tester). Behind the cover of the landing the same work made the landing 3.3 seconds longer. In the dark nobody sees that a picture stands still: the work is done there, a step per picture, and the door waits for it.
// What stands on the square stays hidden until the film is over; it is as empty as it was.
//   earthWake()       behind the cover (js/ready.js): only asks for the files, they are unpacked while the film runs
//   earthWakeIdle()   behind the cover, in every picture that only waits for the card (R15): one of everything is made, hidden, and its programs begin
//   earthWakeDark()   the dark begins      earthWakeStep()   once a picture; true when all is there, or after EWAKE.most ms
// Whoever leaves the film early finds things as they were before: the rest is made in the first step of the game.
const EWAKE = { dark: false, world: null, steps: null, t0: 0, P: [], away: null, took: 0, most: 3000, rest: 0, log: [], early: null, soon: 0, made: 0, film: false, held: 0, times: [] };
function earthWake() { const E = EWAKE; E.dark = E.film = false; E.steps = E.away = E.early = null; E.P = []; E.soon = E.made = E.held = 0; E.times = []; E.world = G.planet && G.planet.id === 'earth' ? R.world : null; if (E.world) { askCars(); passersLoad(); } }
// The programs are what one waits for in the dark: up to three seconds on a card, though the work itself is done in less than one. They need no body and no car more than one of each kind.
// So one of everything is made early: behind the cover, while the card makes the programs of the town and the rules have nothing to do, a step in each of those pictures (earthWakeIdle, called by js/ready.js). The searching for places and the bodies cost
// no time there, and the sixteen programs join the forty that are being waited for anyway. (On a card, 25 December 2026: begun in the clouds they made the film stand still for three seconds in full view.) What is not done when the cover opens is done in the dark, nothing in the clouds: there everybody would see the picture stand still.
//   earthWakeFilm()   from the landing: a film will follow, so what is made now stays hidden (the film's end shows it)
const wakeSoon = f => (f.card = true, f);
const wakeMany = (n, f) => { let k = 0; return () => { if (f() && ++k < n) return 'again'; k = 0; }; }, wakeHung = () => HANG.list.filter(o => o.m).length;
const wakeBodies = () => [wakeMany(24, () => { const n = CV2.bodies.length; CV2.buildT = CV2.pickT = -1; viewCrowd(0.001, true); return CV2.bodies.length > n; }), wakeMany(8, () => { const n = wakeHung(); HANG.buildT = 0; viewHangout(0.001); return wakeHung() > n; })]; // one body each time, until there are as many as this level has; then those at the football court
function wakeList() {
  const E = EWAKE, gl = () => R.renderer.info.programs, body = () => { CV2.buildT = CV2.pickT = -1; viewCrowd(0.001, true); }, give = wakeSoon(() => { const P = gl(), n = P.length; blGive(POCKET.town); E.P.push(...P.slice(n)); E.soon += P.length - n; if (POCKET.town.length) return 'again'; });
  const crowd = () => { CROWD.ms = 30; try { stepCrowd(0.001); } finally { CROWD.ms = 0; } return !CROWD.off && CROWD.first > 0 ? 'again' : undefined; }; // the people of the town find their places: a second, if all at once
  return [() => { if (WHEELS.world !== R.world) layWheels(); }, ...wheelForms().map(f => () => { packForms(f()); }), () => { if (WV.scene !== R.world) buildWheelView(); if (WV.root) WV.root.visible = false; }, crowd, body, body, body, body, () => { viewEarthJobs(0); if (BLADE.world !== R.world) buildLeaf(); BLADE.view.visible = false; },
    wakeSoon(wakeAll), give /* first one of each, so that the card has something to do meanwhile */, ...wakeBodies(), wakeSoon(wakeRest), give];
}
function wakeStep() { // the next step; false when there is none for now
  const E = EWAKE; if (!E.early) { if (!WALKERS.gl || !CAR3.kinds.city || !CAR3.kinds.van || !HUMANS.ready) return false; E.dark = true; E.early = wakeList(); } const f = E.early[0]; if (!f || f.card && (!POST.rt || !R.scene.environment && !LIGHT.on)) return false;
  const p = G.player, x = p.x, y = p.y, t = performance.now(), n = E.early.length; p.x = EARTH_STAND[0] * PX; p.y = EARTH_STAND[1] * PX; /* where the film will put you */ try { if (f() !== 'again') E.early.shift(); } finally { p.x = x; p.y = y; } E.times.push([n, Math.round(performance.now() - t)]); /* for tests: steps left, ms */ return true;
}
function earthWakeFilm() { const E = EWAKE; E.film = !!E.world && E.world === R.world && !READY.off && !(G.prog.earth && G.prog.earth.dawn); }
function earthWakeIdle() { const E = EWAKE; if (E.film && E.world === R.world && !E.steps && !G.cine && (!E.early || E.early.length)) wakeStep(); }
// The cover stays until the programs begun here are finished, too (on Light nobody else asks for them): or the driver would finish them in the clouds and the film would stand still. Four seconds at most.
function earthWakeWaits() {
  const E = EWAKE, Y = READY, gl = R.renderer.getContext(), now = performance.now(); if (!E.film || !E.P.length || !BEGUN.ext || BEGUN.off) return false; while (E.P.length && (!E.P[0].program || gl.getProgramParameter(E.P[0].program, READY_DONE))) E.P.shift();
  if (!E.P.length || now - (E.held = E.held || now) > 4000) return false; Y.wait += now - Y.t; Y.idle = Y.t = now; return true;
}
// What else is in the world and was not seen in the film: the dragon's harness, a house far away.
function wakeRest() { if (!POST.rt) return; const D = ERD.done; ERD.done = new Set(); try { const L = earthUnready(R.renderer.properties); EWAKE.rest = L.length; POCKET.town.push(...L); } finally { ERD.done = D; } }
const wakeAll = () => { for (const o of [WV.root, CV2.tops, ...CV2.coats, ...CV2.bodies.map(b => b.model), ...HANG.list.map(q => q.m), BLADE.view, BD.view, DG.view /* these two come from another world, with programs for that one */]) if (o) townAhead(o); };
function earthWakeDark() {
  const E = EWAKE; if (!E.world || E.world !== R.world || E.steps) return; E.dark = true; E.t0 = performance.now(); E.log = []; E.early = []; E.made = R.renderer.info.programs.length; if (E.away) { CROWD.list = E.away; E.away = null; } const [walk, court] = wakeBodies();
  E.steps = [() => { if (WHEELS.world !== R.world) layWheels(); }, () => { if (WV.scene !== R.world) buildWheelView(); if (WV.root) WV.root.visible = false; }, wakeMany(12, () => { stepCrowd(0.001); return !CROWD.off && CROWD.first > 0; }),
    walk, () => { viewEarthJobs(0); if (BLADE.world !== R.world) buildLeaf(); BLADE.view.visible = false; }, court,
    wakeAll, wakePrograms, wakeRest, wakePrograms, () => { E.made = R.renderer.info.programs.length - E.made; E.away = CROWD.list; CROWD.list = []; /* or their shadows would lie on an empty square (js/earthshade.js) */ }];
}
function earthWakeStep() {
  const E = EWAKE, S = E.steps; if (!S || !S.length) return true; if (E.world !== R.world) { E.steps = []; return true; } const late = performance.now() - E.t0 > E.most; if (late) S.splice(0, S.length - 1); const t0 = performance.now(), n = S.length; if (S[0]() !== 'again') S.shift(); E.took = performance.now() - E.t0; E.log.push([n, Math.round(t0 - E.t0), Math.round(performance.now() - t0)]); /* for tests: steps left, when, how long */ return !S.length;
}
// All that has just been made, and what stands in the town unseen (the cage, what falls in a tremor), begins its programs, up to four a picture, and they are waited for together.
function wakePrograms() {
  const E = EWAKE, Q = POCKET, gl = R.renderer.getContext(), P = R.renderer.info.programs; if (Q.world !== R.world || !POST.rt) return;
  for (let k = 0; k < 4 && Q.town.length; k++) { const n = P.length; blGive(Q.town); E.P.push(...P.slice(n)); } if (Q.town.length) return 'again';
  if (!BEGUN.ext) return; while (E.P.length && (!E.P[0].program || gl.getProgramParameter(E.P[0].program, READY_DONE))) E.P.shift(); return E.P.length ? 'again' : undefined;
}
{ const was = earthArrive; earthArrive = function (done) { const W = EWAKE; W.film = false; if (W.early && !W.away && CROWD.world === R.world) { W.away = CROWD.list; CROWD.list = []; } /* the cover opened before all was done */ was.call(this, () => { const E = EWAKE; E.dark = false; E.early = []; if (E.away && CROWD.world === R.world) CROWD.list = E.away.concat(CROWD.list); E.away = null; done(); }); }; }
{ const was = viewWheels; viewWheels = function (dt) { const here = WV.scene === R.world && WV.root; if (here) WV.root.visible = !EWAKE.dark; if (EWAKE.dark) { WHEELS.lights.length = 0; return; } was(dt); }; }
{ const was = viewCrowd; viewCrowd = function (dt, make) {
  if (!EWAKE.dark || make) was(dt); if (CV2.world !== R.world || !CV2.tops) return; CV2.tops.visible = !EWAKE.dark; if (!EWAKE.dark) return;
  for (const q of CV2.coats) q.visible = false; for (const b of CV2.bodies) b.model.visible = false; for (const o of [...HANG.list, ...HANG.walk]) if (o.m) o.m.visible = false; hangCourt(false);
}; }
