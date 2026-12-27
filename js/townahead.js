// THE TOWN ASKS FOR ITS PROGRAMS WHILE IT IS STILL BEING RECKONED.
// A program is the dearest thing at a landing: the driver needs 0.05 to 0.5 seconds for one and makes them one after the other. Whoever has them from the last time does not notice; whoever plays a new version for the first
// time waited 6 to 9 seconds for them behind the cover, with the town long there. Yet at the title and on the flight there the driver had nothing to do.
// So the dear ones are asked for with the streets (ntEarly, js/newtown.js): on a flight as soon as it goes to Earth, and at the title when the last saved game stands on Earth. The question is put with a surface of its
// own (a "seed") that nobody ever sees, made by the same function that makes the real one later; three.js finds the finished program by its name. Nothing of the picture changes: whatever is missing here is asked for later, as before.
// Only what may be asked for so early stands in the list: the text of such a program must not hang on anything the saved game or the plan of the town decides. (The bench writes its height into its own text: it is asked for in buildEarth, js/earthcity.js.)
const TAH = { on: window.__townAhead !== 0, todo: [], seeds: [], had: new Set(), asked: [], log: [] };
const TAH_U = new Proxy({}, { get: (o, k) => (typeof k === 'string' ? o[k] || (o[k] = { value: null }) : undefined) }); // the numbers of the town before there is a town: every name is there, none has a value

// Runs f as if nothing of the town had been made yet, and leaves everything as it was: the makers keep what they made (EL.wall, WS.one), and a seed must not be taken for the real thing.
function tahAside(f) {
  const C = THREE.ShaderChunk, hills = C.hill_pars, keep = [[EL, Object.assign({}, EL)], [WS, Object.assign({}, WS)]]; try { C.hill_pars = HILL_EARTH; /* the long text of the ground, and its mark in the name (js/world.js) */ EL.mats = []; EL.lite = earthLite(); if (!EL.u) EL.u = TAH_U; for (const k of ['wall', 'wall-house', 'seat', 'sky']) EL[k] = null; WS.one = WS.off = null; return f(); }
  finally { C.hill_pars = hills; for (const [o, was] of keep) { for (const k in o) if (!(k in was)) delete o[k]; Object.assign(o, was); } }
}
const tahLike = m => Object.create(m); // a thing that is there already (the dragon, the weather): the same surface under another name, so that the picture that is drawn with it now keeps its own program
// What a seed lies on. Only what three.js writes into the name of a program counts: many at once, their colours, bones, a colour at every corner.
const tahOn = (m, o = {}) => ({ material: m, isMesh: true, isInstancedMesh: !!o.many, instanceColor: o.tinted || null, isSkinnedMesh: !!o.bones, geometry: tahNet(o.colours || 0), S: o.S });
function tahNet(n) { const N = TAH.nets || (TAH.nets = {}); if (!N[n]) { const g = N[n] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); if (n) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * n), n)); } return N[n]; }

// The list, the dearest first. Each entry gives one thing or several, or nothing when something it needs has not been read yet.
const TAH_LIST = [
  () => tahOn(earthWallMat('wall-house'), { colours: 4 }), () => tahOn(earthWallMat(), { colours: 4 }), () => tahOn(earthGroundMat(true)), () => tahOn(earthGroundMat()),
  () => (LIGHT.on ? tahOn(lightSkyMat(earthSkyMat()), { S: 'none' }) : null), // on Light the sky is painted onto a strip (js/light.js), in a scene without lamps
  () => tahOn(wheelOne(), { colours: 3 }), () => tahOn(wheelPaint(), { colours: 3 }),
  () => (SF_ASSETS.earth_root ? tahOn(rootMat({}, true), { colours: 4 }) : null),
  () => tahOn(tahHero(), { bones: true }), () => tahOn(finish('#010203')),
  () => tahOn(homeEdgeMat()), () => tahOn(earthWaterMat()), () => tahOn(earthSignMat(tahPic())), () => tahOn(earthLampMat(), { many: true, colours: 3 }), () => tahOn(homePaintMat()), () => tahOn(earthBoardMat(tahPic())),
  () => { const L = new Set(); if (DG.view) DG.view.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) L.add(m); }); return [...L].map(m => tahOn(tahLike(m), { bones: true })); },
  () => { const w = R.weather, m = w && w.material; return m ? Object.assign(tahOn(tahLike(m)), { isPoints: true }) : null; },
];
const tahPic = () => TAH.pic || (TAH.pic = new THREE.Texture()); // three.js only asks whether there is a picture
const tahHero = () => folkMaterial({ look: { map: tahPic(), nor: tahPic() }, up: 1, extras: { iris: [0.5, 0.5, 0.2] }, headAt: { x: 0, y: 1, z: 0 }, headR: 0.1 }, {}, [], { iris: new THREE.Color() });

function tahBegin() { // from ntEarly
  if (!TAH.on || READY.off || !R.renderer || !R.renderer.compile || !R.scene.environment) return; // what shines mirrors the light round about, and that is part of the name: without it every one would be made twice
  if (TAH.key !== tahKey()) { TAH.old = (TAH.old || []).concat(TAH.seeds); TAH.seeds = []; TAH.had.clear(); TAH.key = tahKey(); } /* the old ones go when the new ones are asked for: many of them share a program */ TAH.todo = TAH_LIST.filter(f => !TAH.had.has(f)); if (!TAH.runs && TAH.todo.length) { TAH.runs = true; TAH.log.push(['begin', Math.round(performance.now()), TAH.todo.length]); tahRun(); }
}
const tahKey = () => [GFX.quality, LIGHT.on].join(); // the level of the pictures: another one, other programs
function tahDrop() { TAH.todo = []; TAH.key = ''; for (const o of TAH.seeds.concat(TAH.old || [])) o.material.dispose(); TAH.seeds = []; TAH.old = null; TAH.had.clear(); } // away from Earth (ntDrop, js/newtown.js). What the town itself still uses stays with it
// One at a time, and the next one only when the driver has finished the last. In the flight this runs by itself, at the title the queue there calls it (js/ahead.js). Behind the cover nothing more is asked for: there the town asks for everything itself (BEGUN, js/ready.js),
// and to have asked a second earlier opened the cover no sooner; all of them at once held the picture for five seconds (27 Dec 2026, Balanced, a driver with an empty store).
const tahCover = () => (READY.hold || READY.building) && !G.flight, tahQuiet = () => READY.open && !document.hidden && !NT.fresh.length && tahFree();
async function tahRun() {
  try { while (TAH.todo.length) { if (TAH.key !== tahKey() || tahCover()) { TAH.todo = []; break; } if (!G.title && tahQuiet()) tahAsk(); await tahPause(30); } }
  finally { TAH.runs = false; for (const o of TAH.old || []) o.material.dispose(); TAH.old = null; TAH.log.push(['asked', Math.round(performance.now()), TAH.asked.length]); }
}
function tahTitle() { if (!TAH.on || NT.failed) return; if (TAH.key !== tahKey()) return 'wait'; /* the list comes with the streets (ntEarly) */ if (!TAH.todo.length) return; if (!tahQuiet()) return 'wait'; tahAsk(); return TAH.todo.length ? 'more' : undefined; }
// Is the driver through with everything that was asked for? One question can bring two programs (glass with two sides).
function tahFree() { const P = R.renderer.info.programs, gl = R.renderer.getContext(); if (!BEGUN.ext) return true; for (let i = Math.max(0, P.length - 3); i < P.length; i++) if (P[i].program && !gl.getProgramParameter(P[i].program, READY_DONE)) return false; return true; }
const tahPause = ms => new Promise(ok => setTimeout(ok, ms));
function tahThrough() { const gl = R.renderer.getContext(); if (BEGUN.ext === undefined) BEGUN.ext = gl.getExtension('KHR_parallel_shader_compile'); if (!BEGUN.ext) { TAH.todo = []; return true; } const p = TAH.asked[TAH.asked.length - 1]; return !p || !p.program || gl.getProgramParameter(p.program, READY_DONE); }
function tahAsk() { // the next one of the list
  const f = TAH.todo.shift(), r = R.renderer, P = r.info.programs, had = P.length, was = r.getRenderTarget(), check = r.debug.checkShaderErrors; if (!POST.rt || !BEGUN.ext && !tahThrough() || !BEGUN.ext) return;
  try { r.debug.checkShaderErrors = false; r.setRenderTarget(POST.rt);
    tahAside(() => { const L = [].concat(f() || []); if (L.length) TAH.had.add(f); for (const o of L) { TAH.seeds.push(o); const S = o.S === 'none' ? TAH.none || (TAH.none = new THREE.Scene()) : ntBare(); S.environment = o.S ? null : R.scene.environment; S.traverse = g => g(o); try { r.compile(S, R.camera); } finally { delete S.traverse; } } }); r.getContext().flush(); }
  catch (e) { console.warn('the town, programs ahead', e); } finally { r.setRenderTarget(was); r.debug.checkShaderErrors = check; } for (let i = had; i < P.length; i++) TAH.asked.push(P[i]);
}
TAH.busy = () => false; // js/faces.js asks whether something dearer is still on its way after the cover: not yet, everything here is asked for before it opens
