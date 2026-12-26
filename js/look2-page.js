// LOOK 2, the toy world: the page round it. Keys and mouse, the few words, the light, and the order in which all is made.
// The page machinery is that of the first look (js/look-room.js: one room, its own scene, the game's own chain of pictures); its keys and its line of buttons are replaced here.
LKR.order = ['toy'];
const TOY_LEVELS = ['high', 'mid', 'low', 'light'];
function toyCount() { const e = lookE('toy-got'); e.querySelector('b').textContent = TC.got; e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }
function toyWords(more) { const k = (a, b) => `<kbd>${a}</kbd>${b}`; lookE('toy-keys').innerHTML = k('W A S D', 'run') + k('Space', 'jump, longer is higher') + k('Shift', 'faster') + k('Mouse', document.pointerLockElement ? 'look round' : 'click, then look round') + '<small>' + k('C', 'he or she') + k('R', 'from the start') + k('G', `graphics: ${gfxLevel().name}`) + k('H', 'words') + '</small>'; lookE('toy-keys').classList.toggle('less', !more); }
function toyWon() { const t = TC.clock, m = Math.floor(t / 60), s = Math.floor(t % 60), n = TC.marbles.length; setTimeout(() => { const e = lookE('toy-end'); e.innerHTML = `<b>${TC.got === n ? 'Every single marble!' : 'You made it!'}</b><span>${TC.got} of ${n} marbles, ${m ? m + ' min ' : ''}${s} s. The box has a new dancer.</span><span>R plays again${TC.got < n ? ', and there are more marbles' : ''}.</span>`; e.classList.add('on'); }, 1500); }
function toyAgain() { // everything back to its place
  const T = TC; T.p.set(0, 0.1, 31.8); T.v.set(0, 0, 0); T.face = Math.PI; T.safe.copy(T.p); T.state = 'go'; T.clock = 0; T.begun = false; T.got = 0; T.next = 0; T.ground = true; T.on = null; T.cam.yaw = 0; T.cam.pitch = 0.07; T.cam.gy = 0; T.cam.d = undefined; T.cam.tx = T.cam.tz = undefined; for (const q of T.marbles) { q.got = 0; q.t = 0; } T.zip.state = 'wait'; T.zip.v = 0; toyZipSet(T.zip.from); T.jack.state = 'wait'; toyRowBack(); toyKeyBack(); T.box.on = false; T.box.t = 0; for (const o of T.dolls) o.visible = false; T.top.init = false; for (const f of TOY.u.uFeet.value) f.w = 0; lookE('toy-end').classList.remove('on'); toyCount(); toyShowWords();
}
async function toySwap() { // she or he
  const T = TC; if (T.busy) return; T.busy = true; const i = 1 - T.who; T.heroes[i] = T.heroes[i] || await toyHero(i); const old = T.hero, h = T.heroes[i]; TOY.group.add(h); h.visible = true; if (old) { old.visible = false; } T.hero = h; T.who = i; T.busy = false; toyBurst(T.p.x, T.p.y + 0.9, T.p.z, { r: 1, g: 0.9, b: 0.6 }, 16); toySound('top');
}
window.lookTag = function () { const f = lookE('look-fps'); if (f && LKR.now) f.textContent = `${LKR.sec.fps} pictures a second${SPEED.gpu ? `, card ${SPEED.gpu.toFixed(1)} ms` : ''}`; };
window.lookLine = function () { toyWords(!(TC.met && performance.now() > TC.met)); lookTag(); };
function toyShowWords(s = 10) { TC.met = performance.now() + s * 1000; LKR.bare = false; document.body.classList.remove('bare'); toyWords(true); }
function toyHelpWords() { if (LKR.bare || performance.now() > TC.met) toyShowWords(); else { LKR.bare = true; document.body.classList.add('bare'); } } // key H: the keys come back for ten seconds; pressed while they are there, all words go
window.lookKey = function (k) {
  if (k === 'h') toyHelpWords(); else if (k === 'c') toySwap(); else if (k === 'r') toyAgain(); else if (k === 'g') { lookLevel(TOY_LEVELS[(TOY_LEVELS.indexOf(GFX.quality) + 1) % 4]); toyShowWords(5); } else return false; return true;
};
window.lookHands = function () { // before anybody else: the game itself hears no key and no click on this page
  const eat = e => { e.stopImmediatePropagation(); }, name = e => (/^Key[WASD]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.code === 'Space' ? ' ' : e.key.toLowerCase()), letter = e => (e.key.length === 1 ? e.key.toLowerCase() : ''), cv = R.renderer.domElement, C = TC.cam;
  addEventListener('keydown', e => { eat(e); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = name(e); if (/^arrow|^ $/.test(k)) e.preventDefault(); LKR.keys.add(k); if (e.repeat || !LKR.now || LKR.busy) return; if (k === ' ') { TC.want = TOY_FEEL.memory; TC.begun = true; } else if (!'wasd'.includes(k)) lookKey(letter(e)); }, true);
  addEventListener('keyup', e => { eat(e); LKR.keys.delete(name(e)); }, true); addEventListener('blur', () => { LKR.keys.clear(); LKR.drag = null; }, true);
  const wake = () => { if (!AUDIO.ctx) try { initAudio(); } catch (e) { /* silent */ } if (AUDIO.ctx && AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume(); if (typeof startNature === 'function' && AUDIO.ctx && !NATURE.out) startNature(); }, turn = (dx, dy) => { if (!dx && !dy) return; const s = 2.3 / 900; C.yaw -= dx * s; C.pitch = clamp(C.pitch + dy * s * 0.8, -0.35, 1.05); C.hand = 0; };
  addEventListener('keydown', wake, true); for (const n of ['mousedown', 'mouseup', 'mousemove', 'click', 'contextmenu']) addEventListener(n, e => { if (n === 'contextmenu') e.preventDefault(); eat(e); }, true);
  addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'mouse' && document.pointerLockElement !== cv && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (x) { /* then dragging turns it */ } } LKR.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, true);
  addEventListener('pointermove', e => { if (document.pointerLockElement === cv) { if (Math.abs(e.movementX) < 400) turn(e.movementX, e.movementY); return; } const D = LKR.drag; if (!D || D.id !== e.pointerId) return; turn(e.clientX - D.x, e.clientY - D.y); D.x = e.clientX; D.y = e.clientY; }, true);
  const up = () => { LKR.drag = null; }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); document.addEventListener('pointerlockchange', () => { if (LKR.now) lookLine(); });
  addEventListener('wheel', e => { eat(e); e.preventDefault(); C.dist = clamp(C.dist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0014), 2.2, 7); }, { capture: true, passive: false });
};
// While one waits: what is being made, and how far it is.
async function toyWait(text, k) { TOY.times = TOY.times || []; TOY.times.push([text, Math.round(performance.now())]); lookE('look-wait').textContent = text; const u = document.querySelector('#look-cover u'); if (u) u.style.width = Math.round(k * 100) + '%'; await lookBreath(2); }
function toyFetch(api, i) { // a head: its file, and its pictures already unpacked
  const n = TOY_HEROES[i].head, got = TOY.got = TOY.got || {}; if (!n) return Promise.resolve({}); /* the game's own head: nothing to fetch */ return got[n] = got[n] || Promise.all(['assets/look-face-kit.js', FACE_WHO[n].file].map(f => api.load(f))).then(async () => { const D = window.LOOK_FACE[n], o = Object.assign({}, faceKit(D).pics, D.pics), k = Object.keys(o), b = await Promise.all(k.map(x => toyBits(o[x], true))); return Object.fromEntries(k.map((x, i) => [x, b[i]])); });
}
function toyLight(api) {
  const d = TOY.u.uSunD.value, H = GFX.quality === 'high' ? 2048 : api.lite ? 512 : 1024; TC.sun = api.sun(new THREE.Color(1, 0.752, 0.503), TOY.sunPower, d.x, d.y, d.z, { shadow: 6.5, size: H, far: 26, soft: api.lite ? 1.5 : 2.5, bias: -0.0006, normalBias: 0.02 }); TC.sunSize = 13 / H; api.sunAt.copy(d);
  api.liteSky = [[0.25, 0.42, 0.85], [0.75, 0.85, 1.0], [0.22, 0.34, 0.12], { dir: d.toArray(), size: 0.05, color: '#ffe0b0', power: 3 }]; if (TOY.env) api.scene.environment = TOY.env;
  if (typeof LKF === 'object') { const eye = (i, x, y, z, a, c, p) => { LKF.catchAt[i].set(x, y, z, 0).normalize(); LKF.catchAt[i].w = Math.cos(a); LKF.catchCol[i].set(...c).multiplyScalar(p); }; eye(0, d.x, d.y, d.z, 0.06, [1, 0.8, 0.55], 2); eye(1, 0.2, 0.9, 1, 0.12, [0.6, 0.78, 1], 0.7); } // what shines in the eyes: the sun and the sky
  api.look({ exp: 0.92, sat: 0.96, con: 1.02, edge: 0.12, blur: api.lite ? null : { at: 6, much: 0.28 }, pic: { haze: [0, 0, 0], edge: 0.10, glow: 0.05, local: 0.04, con: 1.08, sat: 1.0 } });
}
lookRoom({
  id: 'toy', name: 'The Not So Super Toy World', wait: 'Setting up the toys',
  async build(api) {
    TOY.api = api; await toyWait('Waking you up', 0.12); while (!HUMANS.ready) await lookBreath(3); await toyWait('Rolling out the felt', 0.3); const hero = toyFetch(api, 0), g = await toyBuild(api); await toyWait('Standing the blocks up', 0.55); api.scene.background = null; g.add(toyCourse(api)); api.scene.add(g); toySunMap(); toyMirrorCube(api, [0, 2.2, 28]); api.env(toyMirrorRoom()); TOY.env = api.scene.environment; // what the surroundings throw onto the hero: a photograph of this world
    await toyWait('Tying your shoes', 0.7); await hero; TC.heroes = []; TC.heroes[0] = TC.hero = await toyHero(0); g.add(TC.hero); await toyWait('Winding up the toys', 0.85);
    TC.cam.pitch = 0.07; toyShowWords(12); setTimeout(() => toyFetch(api, 1).catch(() => { TOY.got[TOY_HEROES[1].head] = null; }), 6000); // the other head comes while one plays, so that C does not make one wait
    setInterval(() => { if (performance.now() > TC.met) lookE('toy-keys').classList.add('less'); }, 500);
    return { now: g, cam: { at: [0, 1.4, 0], dist: 4 }, update: toyUpdate };
  },
  light: toyLight,
});
