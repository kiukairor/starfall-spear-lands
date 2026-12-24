// The folded page. While ARIA slept, Tobi read one page of an old logbook aloud (js/homecoming.js). Then the book lies in your hands,
// and it is the only thing in the whole story that you alone decide: show it to her, keep it, or tear the page out. It is remembered
// (prog.story.flags.page = 'show' | 'keep' | 'tear'), changes what is said at five later moments, and never how it ends.
//   pageFlag()          what was chosen; a save that was never asked counts as 'keep'
//   pageSays(moment)    the line for 'fly', 'walk', 'stones' or 'hill'
//   pageChoice(done)    the picture: a book in two hands. Three places, each to be held for one second. There is no clock.
//   pageLate()          Tobi reads it afterwards, once, to somebody whose ship was built before he found it
//   fiveKeys()          this hero beat Voss when he still had a key to give: the fifth is false and stays dark

const PAGE = { film: null, near: 0 };
const pageFlag = () => (G.prog && G.prog.story.flags.page) || 'keep';
const fiveKeys = () => !!G.prog && G.prog.story.keys >= 5;
const keysHome = () => 4; // how many stones light up, whoever stands there
const PAGE_NOW = {
  show: [['aria', 'Yes. That is my fold. Ask me at the Gate. I will not joke there.']],
  keep: [],
  tear: [['tobi', 'That was evidence!'], ['mira', 'That was kindness. It is not the same thing as the truth.']],
};
const PAGE_SAYS = {
  fly: { // she says it when you take off for the Gate
    show: ['aria', 'You have not asked again. Thank you. I have had eleven turns to find the words. I am still looking.'],
    keep: ['aria', 'The logbook is back in my hold, open at the fold. Somebody is being patient with me.'],
    tear: ['aria', 'There is a page missing from that logbook. I know which. You should not have had to.'],
  },
  walk: { // the last thing he says before you answer him
    show: ['voss', 'She knows that you know. Good. Then for once she fights me with her eyes open.'],
    keep: ['voss', 'You read it and said nothing. That is how she began, too.'],
    tear: ['voss', 'You tore a page out, to spare her. Now you know how it starts.'],
  },
  stones: {
    show: ['aria', 'You showed me my own fold. Nobody ever has. Eleven times I have asked for this day back. I will show you why, on the way down.'],
    keep: ['aria', 'Raxa wrote it down, and I folded the page for you. Eleven times I have asked for this day back. I will show you why, on the way down.'],
    tear: ['aria', 'You tore the page out. I had folded it so that somebody would not. Eleven times I have asked for this day back. I will show you why, on the way down.'],
  },
  hill: {
    show: ['aria', 'You asked. This is the answer.'],
    keep: ['aria', 'You waited. This is what you waited for.'],
    tear: ['aria', 'You tried to spare me this. Nobody can.'],
  },
};
const pageSays = moment => PAGE_SAYS[moment][pageFlag()];

// ---------- When ----------

// The end of the night on Haven: she wakes, asks, and before she can go on the book is in your hands.
// Tobi and Mira are still beside the new ship, where they stood all night; Mira stays there until you leave (js/homecoming.js, goodbyePos).
function pagePos(n) {
  const at = { mira: [3.2, 5.5], tobi: [6.0, 0.9] }[n.id]; if (!at || !PAGE.here || PAGE.here !== R.world || !(stepIs('h_lumen') || stepIs('to_pyra2'))) return null;
  const s = shipPos(), f = Math.sin(-0.6), c = Math.cos(-0.6); return { x: s.x + (f * at[0] + c * at[1]) * PX, y: s.y + (c * at[0] - f * at[1]) * PX };
}
const pageShip = who => who === 'aria' && PAGE.here && PAGE.here === R.world && stepIs('h_lumen'); // while she speaks that morning one looks at the ship, not at somebody who listens (js/talkcam.js)
function wakesAndAsks(lines, done) { PAGE.here = R.world; for (const v of R.npcViews) if (pagePos(v.npc)) { const q = pagePos(v.npc), m = v.model; m.position.set(q.x / PX, 0, q.y / PX); m.rotation.y = Math.atan2(G.player.x - q.x, G.player.y - q.y); } playDialogue(lines.slice(0, 1), () => pageChoice(() => playDialogue([...PAGE_NOW[pageFlag()], ...lines.slice(1)], done))); }
// A ship built before Tobi found the logbook: he reads it when you come home, as long as you have not stood in front of Voss.
// She is awake by then, so it happens where she cannot hear it: her light stays back at the ship until you have decided.
const PAGE_LATE = [['tobi', 'I found a logbook in the old hold. One page folded down. Come away from the ship. You should hear it.'],
  ['tobi', '"Turn eleven. Same farm, same farmer, same old ship. The Admiral says: do not hate the farmer. The farmer never knows."'],
  ['tobi', '"It is the ship that asks for the day back. Each time she gets it, the worlds are thinner." ... What farmer?'],
  ['mira', 'Close it, Tobi. She folded that page herself. She will get to it.']];
const pageOwed = () => !!G.prog && !!G.planet && G.planet.id === 'haven' && stepPast('h_lumen') && !stepPast('voss') && !G.prog.story.flags.page;
function pageLate() {
  PAGE.away = { k: 0, back: false, world: R.world, from: null }; const home = () => { if (PAGE.away) PAGE.away.back = true; saveGame(); };
  playDialogue(PAGE_LATE, () => pageChoice(() => { const now = PAGE_NOW[pageFlag()]; if (pageFlag() === 'show') home(); if (now.length) playDialogue(now, home); else home(); }));
}
const awayAt = new THREE.Vector3(), awayTo = new THREE.Vector3();
function pageLight() { // the night closes round the book; one small light from the right, low enough that the paper has a grain and the fold a shadow
  const C = PAGE.film; if (!C || !C.lamp) return; const q = easeIO(clamp(C.t / 1.6, 0, 1)) * (1 - 0.75 * C.k.show), u = R.skyUniforms, p = G.player;
  R.sun.intensity *= 1 - 0.95 * q; R.hemi.intensity *= 1 - 0.72 * q; if (R.rim) R.rim.intensity *= 1 - 0.9 * q; if (R.scene.fog) R.scene.fog.color.multiplyScalar(1 - 0.6 * q); if (u) { u.top.value.multiplyScalar(1 - 0.5 * q); u.horizon.value.multiplyScalar(1 - 0.5 * q); }
  R.lantern.position.lerp(C.lamp, q); R.lantern.position.y -= hillAt(p.x / PX, p.y / PX) * q; R.lantern.intensity = mix(R.lantern.intensity, 1.9 + 0.06 * Math.sin(C.t * 7.3) + 0.05 * Math.sin(C.t * 11.9), q);
}
// While she speaks from the ship: you from behind, your ship and her light in front of you.
const shipSpot = () => { const s = shipPos(), f = Math.sin(-0.6), c = Math.cos(-0.6), p = G.player; return Math.hypot(p.x / PX - s.x / PX - f * 5.4 - c * 3.4, p.y / PX - s.y / PX - c * 5.4 + f * 3.4) < 1.2; };
function shipCam(pos, look) {
  const p = G.player, s = shipPos(), px = p.x / PX, pz = p.y / PX, a = Math.atan2(s.y / PX - pz, s.x / PX - px), dx = Math.cos(a), dz = Math.sin(a), y = terrainY(px, pz), k = Math.sin(viewTime() * 0.13) * 0.05; // to the right of dx, dz lies -dz, dx
  pos.set(px - dx * 1.32 + dz * (0.98 + k), y + 1.86, pz - dz * 1.32 - dx * (0.98 + k)); look.set(pos.x + dx * 7.5 - dz * 2.5, y + 0.62, pos.z + dz * 7.5 + dx * 2.5); return 46; // the ship stands above the words
}
function viewShipCam() {
  const d = G.dialogue, l = d && !G.cine && d.lines[d.i], on = l && l[0] === 'aria' && pageShip('aria') && shipSpot();
  if (on && !CV.cam) { CV.cam = shipCam; document.body.classList.add('look-out'); } else if (!on && CV.cam === shipCam) { CV.cam = null; R.cam.ready = false; document.body.classList.remove('look-out'); }
}
function viewPage() { // her light on its way to the ship and back, also while somebody speaks
  viewShipCam();
  if (!FHANDS.ask && (stepIs('h_lumen') || pageOwed())) askHands();
  pageLight();
  const A = PAGE.away; if (!A) return; if (A.world !== R.world || !R.aria || (A.back && A.k <= 0)) { PAGE.away = null; R.ariaAt = null; return; }
  if (!A.from) A.from = R.aria.position.clone(); A.k = clamp(A.k + (A.back ? -1 : 1) * (R.realDt || 0) / 1.7, 0, 1); const s = shipPos(), x = s.x / PX, z = s.y / PX;
  awayTo.set(x, 2.75 + Math.sin(viewTime() * 1.6) * 0.03, z); R.ariaAt = awayAt.copy(A.from).lerp(awayTo, easeIO(A.k)); awayAt.y += Math.sin(A.k * Math.PI) * 0.8;
}
function stepPage(dt) {
  if (!pageOwed() || G.cine || G.dialogue || G.flight || G.warping || G.kart || G.modal || G.combatT > 0 || goalElsewhere()) { PAGE.near = 0; return; }
  const q = npcPos(NPC_BY_ID.tobi); PAGE.near = dist(q.x, q.y, G.player.x, G.player.y) < 4.2 * PX && !remarksBusy() ? PAGE.near + dt : 0; if (PAGE.near > 0.7) { PAGE.near = 0; pageLate(); }
}

// ---------- The picture ----------

// id, key by its place on the keyboard (the label follows the layout), arrow, how long it is held, the sentence, a small drawing.
const PAGE_PLACES = [
  ['show', 'a', 'arrowleft', 1, 'Show ARIA the page', '<path d="M6 34 L24 30 L42 34 M24 30 V12 M6 34 V16 L24 12 L42 16 V34"/><circle cx="24" cy="4.5" r="2.6" class="lamp"/><path class="lamp" d="M15 5 H19 M29 5 H33"/>'],
  ['keep', 's', 'arrowdown', 1, 'Keep the page for later', '<path d="M12 40 V14 L20 6 L24 12 L28 6 L36 14 V40 M24 12 V40"/><rect x="26" y="21" width="9" height="12" rx="1" class="lamp"/>'],
  ['tear', 'd', 'arrowright', 2, 'Tear the page out', '<path d="M5 36 V16 L20 13 V33 Z M20 33 L23 30 L20 27 L23 24 L20 21 L23 18 L20 13"/><path class="lamp" d="M29 28 L32 25 L29 22 L32 19 L29 16 L32 13 L30 8 L44 5 V24 L31 29 Z"/>']];
const pageHoldFor = id => (PAGE_PLACES.find(q => q[0] === id) || PAGE_PLACES[0])[3];
function pageWords(on) { // three plain sentences under the picture
  let el = document.getElementById('page-choice');
  if (!el && on) {
    el = document.createElement('div'); el.id = 'page-choice'; el.className = 'hidden';
    const css = document.createElement('style'); css.textContent = `#page-choice { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; padding: 11vh 0 3.2vh; display: flex; justify-content: center; align-items: flex-end; gap: min(3.4vw, 60px); opacity: 0; transition: opacity 1.4s; color: #e6dfd0; background: linear-gradient(rgba(5, 5, 8, 0), rgba(5, 5, 8, 0.9) 46%); }
      #page-choice.on { opacity: 1; } #page-choice.gone { opacity: 0; transition: opacity 0.7s; } #page-choice.hidden { display: none; }
      #page-choice button { position: relative; background: none; border: 0; width: min(27vw, 380px); padding: 10px 8px 16px; color: inherit; font-family: inherit; font-weight: 500; font-size: clamp(18px, 1.95vw, 30px); line-height: 1.2; letter-spacing: 0.01em; text-shadow: 0 1px 10px #000, 0 0 3px #000; cursor: pointer; opacity: 0.86; touch-action: none; }
      #page-choice button.want { opacity: 1; color: #fff6e2; } #page-choice.has button:not(.want) { opacity: 0.4; } #page-choice button { transition: opacity 0.4s, color 0.4s; }
      #page-choice svg { display: block; width: clamp(56px, 6vw, 92px); height: clamp(51px, 5.5vw, 84px); margin: 0 auto 8px; fill: none; stroke: #e6dfd0; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; filter: drop-shadow(0 1px 5px #000); } #page-choice .lamp { stroke: #ffc27a; }
      #page-choice kbd { display: block; margin: 8px 0 0; font-family: inherit; font-weight: 600; font-size: clamp(16px, 1.5vw, 23px); line-height: 1; color: #d2aa66; background: none; border: 0; padding: 0; }
      #page-choice kbd { transition: font-size 0.8s, color 0.8s; } #page-choice.slow kbd { font-size: clamp(20px, 2vw, 31px); color: #ffd592; animation: page-slow 2.6s ease-in-out infinite; } @keyframes page-slow { 50% { opacity: 0.55; } }
      #page-choice button::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: 6px; height: 2px; background: #b08a4a; transform: scaleX(var(--h, 0)); transform-origin: 0 50%; }`;
    document.head.appendChild(css);
    for (const [id, , , , text, art] of PAGE_PLACES) {
      const b = document.createElement('button'); b.dataset.pick = id; b.innerHTML = `<svg viewBox="0 0 48 44" aria-hidden="true">${art}</svg><span>${text}</span><kbd></kbd>`; el.appendChild(b);
      b.onpointerdown = () => { if (PAGE.film) PAGE.film.press = id; }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (PAGE.film) PAGE.film.press = ''; }; b.tabIndex = -1;
    }
    document.body.appendChild(el);
  }
  if (el && on && el.children) for (const b of el.children) { const q = PAGE_PLACES.find(o => b.dataset && o[0] === b.dataset.pick), k = q && b.querySelector('kbd'); if (k) k.textContent = `hold ${K(q[1])}`; }
  return el;
}
// The page itself, drawn for a very close look: Raxa's hand, eleven strokes, and the corner that somebody folded down. The corner is cut out; what lies under it is the next page.
function drawPaper(c, w, h, seed, gutter) { // old paper: warm, uneven, darker towards the spine and at the rims
  c.fillStyle = '#d3bf92'; c.fillRect(0, 0, w, h); const r = seededRandom(seed);
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, q = (0.05 + r() * 0.22) * w, g = c.createRadialGradient(x, y, 0, x, y, q), k = r() < 0.55; g.addColorStop(0, k ? 'rgba(120,82,34,.055)' : 'rgba(255,240,200,.06)'); g.addColorStop(1, 'rgba(120,82,34,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
  c.lineWidth = 0.7; for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, a = r() * TAU, l = 3 + r() * 9; c.strokeStyle = r() < 0.5 ? 'rgba(90,60,24,.10)' : 'rgba(255,246,220,.12)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  const rim = (x0, y0, x1, y1, a) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(70,40,14,${a})`); g.addColorStop(1, 'rgba(70,40,14,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  rim(gutter ? w : 0, 0, gutter ? w * 0.74 : w * 0.26, 0, 0.62); rim(gutter ? 0 : w, 0, gutter ? w * 0.06 : w * 0.94, 0, 0.26); rim(0, 0, 0, h * 0.05, 0.24); rim(0, h, 0, h * 0.94, 0.28); return r;
}
function foldedPage() {
  return cityTexture('folded-page', 512, 688, (c, w, h) => {
    const r = drawPaper(c, w, h, 11, false), q = 2, F = 142; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 9; i++) { let x = 30, y = 40 + i * 17; const end = i === 8 ? 120 : 206 + r() * 22; while (x < end) { const word = 12 + r() * 26; c.strokeStyle = `rgba(38,22,14,${0.72 + r() * 0.24})`; c.lineWidth = 2.6 + r() * 1.1; c.beginPath(); c.moveTo(x * q, y * q); for (let e = x; e < Math.min(x + word, end); e += 3.4) c.lineTo(e * q, (y + (r() - 0.5) * 7) * q); c.stroke(); x += word + 7; } }
    c.strokeStyle = '#23140d'; for (let i = 0; i < 11; i++) { const g5 = Math.floor(i / 5), k = i % 5, x = 42 + g5 * 62; c.lineWidth = 6.4 + r() * 2.4; c.beginPath(); if (k < 4) { c.moveTo((x + k * 11) * q, (222 + r() * 5) * q); c.lineTo((x + k * 11 + 2) * q, (264 + r() * 5) * q); } else { c.moveTo((x - 8) * q, 256 * q); c.lineTo((x + 42) * q, 228 * q); } c.stroke(); }
    // The corner: cut away, laid over, and a soft shadow under the part that lies on top.
    c.save(); c.beginPath(); c.moveTo(w - F, h); c.lineTo(w, h - F); c.lineTo(w - F * 1.7, h - F * 1.7); c.closePath(); c.clip(); c.shadowColor = 'rgba(30,14,4,.85)'; c.shadowBlur = 22; c.shadowOffsetX = -7; c.shadowOffsetY = -4; c.fillStyle = '#c3ad7c'; const flap = () => { c.beginPath(); c.moveTo(w - F, h); c.lineTo(w, h - F); c.lineTo(w - F + 5, h - F + 3); c.closePath(); c.fill(); }; flap(); c.shadowColor = 'transparent';
    const g = c.createLinearGradient(w - F / 2, h - F / 2, w - F, h - F); g.addColorStop(0, '#8f764a'); g.addColorStop(0.10, '#e6d6ab'); g.addColorStop(0.5, '#cdb786'); g.addColorStop(1, '#b7a070'); c.fillStyle = g; flap(); c.restore();
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(w + 2, h - F); c.lineTo(w + 2, h + 2); c.lineTo(w - F, h + 2); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
  });
}
// One sheet of that book, hinged at the spine: lift 0 lies flat, 1 stands up and comes away.
function loosePage() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27, 10, 1).rotateX(-Math.PI / 2).translate(0.1, 0, 0), new THREE.MeshStandardMaterial({ map: foldedPage(), alphaTest: 0.5, roughness: 0.95, side: THREE.DoubleSide, emissive: '#8a5a2a', emissiveMap: foldedPage(), emissiveIntensity: 0 })); m.castShadow = true; m.userData.flat = m.geometry.attributes.position.array.slice(); return m;
}
function bendPage(m, lift) {
  const P = m.geometry.attributes.position, F = m.userData.flat, S = 10, dx = 0.2 / S, X = [0], Y = [0]; for (let i = 0; i < S; i++) { const a = lift * (0.25 + 1.15 * Math.pow((i + 1) / S, 0.8)); X.push(X[i] + Math.cos(a) * dx); Y.push(Y[i] + Math.sin(a) * dx); }
  for (let i = 0; i < P.count; i++) { const k = Math.round(F[i * 3] / dx); P.setXYZ(i, X[k], Y[k], F[i * 3 + 2]); } P.needsUpdate = true; m.geometry.computeVertexNormals();
}
function paperTick(k) { if (!AUDIO.ctx || !NATURE.out) return; const f = 1500 + 1700 * k; hiss(0.05 + 0.05 * k, 0.12 + 0.22 * k, 'bandpass', f, f * 1.5, 0, 0.08, 1.3); hiss(0.03, 0.06 + 0.1 * k, 'highpass', 4200, 6000, 0.02, 0.14, 0.8); }
function tearSound() { // the only one of the three that is heard
  if (!AUDIO.ctx || !NATURE.out) return; hiss(0.62, 0.42, 'bandpass', 1500, 4200, 0, 0.1, 0.7); hiss(0.5, 0.26, 'highpass', 3200, 6400, 0.05, 0.15, 0.9); for (let i = 0; i < 9; i++) hiss(0.035, 0.3 + 0.2 * Math.random(), 'bandpass', 1800 + 500 * i, 2400 + 500 * i, 0.03 + i * 0.058, 0.1, 1.6);
}
function pageChoice(done) {
  if (!R.hero || !R.scene || PAGE.film) { G.prog.story.flags.page = G.prog.story.flags.page || 'keep'; done(); return; }
  const p = G.player, x = p.x / PX, z = p.y / PX, s = shipPos(), V3 = THREE.Vector3, C = PAGE.film = { t: 0, hold: 0, want: '', press: '', pick: '', free: false, after: 0, k: { show: 0, keep: 0, tear: 0 } }, el = pageWords(true), was = p.angle;
  p.angle = Math.atan2(s.y - p.y, s.x - p.x); const fx = Math.cos(p.angle), fz = Math.sin(p.angle), y0 = terrainY(x, z), at = (f, r, h, o) => o.set(x + fx * f - fz * r, y0 + h, z + fz * f + fx * r); // f: in front of you, r: to your right
  const book = logbook(), leaf = loosePage(), lid = book.userData.lid, block = book.children.find(o => Array.isArray(o.material)); block.material = block.material.map((m, i) => i === 2 ? m.clone() : m); block.material[2].map = cityTexture('next-page', 256, 344, (c, w, h) => { drawPaper(c, w, h, 5, false); }); block.material[2].color.set('#ffffff'); const inner = lid.children[1]; inner.material = new THREE.MeshStandardMaterial({ map: cityTexture('inner-cover', 256, 344, (c, w, h) => { drawPaper(c, w, h, 23, false); }), color: '#c9b998', roughness: 1 }); leaf.position.y = 0.0148; book.add(leaf); R.scene.add(book);
  const lampWas = R.lantern.color.clone(), hands = [new V3(), new V3()], q = new V3(), nose = new V3(s.x / PX, y0 + 1.5, s.y / PX); input.keys.clear(); AIM.fire = false; R.handsFree = true; if (R.aria && !PAGE.away) R.aria.visible = false; G.hush = true; scoreHush(1e4);
  if (LOOK.locked) { LOOK.skipPause = performance.now(); LOOK.letGo = true; document.exitPointerLock(); }
  // Everything behind the book steps back into the shade.
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k; varying vec2 q; void main() { gl_FragColor = vec4(0.004, 0.005, 0.009, k * mix(0.70, 0.96, smoothstep(0.1, 0.9, length(q * vec2(1.5, 1.5))))); }' })); shade.frustumCulled = false; shade.renderOrder = 6; R.scene.add(shade); const eyeF = new V3();
  const lend = () => borrowHands(R.scene, 'bare', 'bare', (G.prog.avatar || {}).skin); let F = lend(); const own = i => { const u = R.hero.userData, b = u.base && u.bones[u.base.ids.indexOf('hand' + (i ? 'L' : 'R'))]; return b || null; }, f = new V3(), n = new V3(), e = new V3(), d = new V3(), pole = new V3(), grips = [null, null], gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gs = new V3(), Z = new V3(0, 0, 1), turn = v => v.transformDirection(book.matrixWorld);
  // The sheet between thumb and fingers: the hand lives in a frame at the edge of the paper (ex along it, ey out of its written side, ez down the page), so it goes wherever the paper goes.
  const ex = new V3(), ey = new V3(), ez = new V3(), sq = new THREE.Quaternion(), gsQ = new THREE.Quaternion(), sp = new V3(); let sheetHold = null;
  const putHand = (k, P, Q) => { F[k].quaternion.copy(F[k].parent.getWorldQuaternion(fhQ).invert()).multiply(Q); F[k].position.copy(F[k].parent.worldToLocal(P)); F[k].updateWorldMatrix(true, true); };
  const sheetGrip = (k, fore, reach, G0, hold, u) => {
    const P = leaf.geometry.attributes.position, m = P.count / 2 - 1; ex.set(P.getX(m) - P.getX(m - 1), P.getY(m) - P.getY(m - 1), 0); q.set(P.getX(m), P.getY(m), 0.045).addScaledVector(ex, -0.6); leaf.localToWorld(q); ex.transformDirection(leaf.matrixWorld); ez.set(0, 0, 1).transformDirection(leaf.matrixWorld); ey.crossVectors(ez, ex).normalize(); q.addScaledVector(ey, 0.002);
    if (!sheetHold) { f.copy(ex).multiplyScalar(-0.7).addScaledVector(ez, -0.7); n.copy(ey).addScaledVector(ex, -0.2); pinHand(F, k, f, n, 't', q); sheetHold = fingersUnder(F, k, [6, 26, 22, 0], v => q.dot(ey) - v.dot(ey), 0.010); } // once: the fingers behind the paper
    for (let pass = 0; pass < 3; pass++) { // the wrist stays straight: the fingers point where the forearm points, but always from the edge inwards
      F.pose(k, sheetHold); fore.getWorldPosition(e); F[k].getWorldPosition(d).sub(e).normalize(); const a = Math.min(d.dot(ex), -0.3), c = Math.min(d.dot(ez), -0.35); f.copy(ex).multiplyScalar(a).addScaledVector(ez, c); n.copy(ey).addScaledVector(ex, -0.2); pinHand(F, k, f, n, 't', q);
      if (G0 && u < 1) { F[k].getWorldPosition(sp); F[k].getWorldQuaternion(sq); gm.multiplyMatrices(book.matrixWorld, G0); gm.decompose(e, gq, gs); gq.slerp(sq, u); e.lerp(sp, u); d.set(0.10, 0.03, 0); turn(d); e.addScaledVector(d, 0.095 * Math.sin(Math.PI * u)); F.pose(k, hold, sheetHold, u); putHand(k, e, gq); } // from the book to the sheet: out to the side and round the edge
      reach();
    }
  };
  const pose = () => { // both forearms carry the book; called after the body has taken its pose
    const u = R.hero.userData; if (!u.elbows || !u.hands) return; R.hero.updateMatrixWorld(true); book.updateMatrixWorld(true); const T = C.k.tear, S = C.k.show, still = gsQ, open = 1 - C.k.keep; if (!F && !C.pick && !C.want) F = lend(); // the model may come late on a slow computer: it takes the place of the simple hands as soon as it is there
    if (!F) { for (const i of [0, 1]) { const r = i ? -1 : 1, far = r > 0 ? 0.2 : -0.2 * (0.35 + 0.65 * open); hands[i].set(far * 0.96, -0.02, 0.05); if (r > 0 && T > 0) hands[i].lerp(q.set(0.13 - 0.06 * T, 0.02 + 0.17 * T, -0.02), Math.min(1, T * 2)); book.localToWorld(hands[i]); swingBone(u.elbows[i].parent, u.hands[i], hands[i], 1); aimArm(R.hero, i, hands[i], 0.55); } return; }
    for (const i of [0, 1]) { // the thumb lies on the paper, the fingers carry the cover from below; the sleeve follows the wrist
      const k = i ? 'l' : 'r', r = i ? -1 : 1, wrist = own(i), fore = u.elbows[i].parent, reach = () => { F[k].getWorldPosition(e); if (wrist) { wrist.scale.setScalar(1); const low = clamp((S - 0.5) / 0.2, 0, 1); pole.set(mix(r, 0.45 * r, low), mix(-0.35, -1, low), 0.25); if (low) pole.applyQuaternion(still.setFromEuler(new THREE.Euler(0.52, book.rotation.y, 0, 'YXZ'))); else turn(pole); reachArm(fore, wrist, e, pole); } }, pinch = i ? 0 : clamp(T * 3, 0, 1), shut = i ? clamp((C.k.keep - 0.42) / 0.4, 0, 1) : 0, swing = i ? -Math.PI * 0.80 * Math.min(C.k.keep, 0.42) * (1 - shut) : 0;
      if (i) { hands[1].set(0.158, -0.010, 0.045); lid.localToWorld(hands[1]); q.set(0.022, 0.036, 0.050); book.localToWorld(q); hands[1].lerp(q, easeIO(shut)); }
      else { hands[0].set(0.193, 0.020, -0.034); book.localToWorld(hands[0]); }
      const hold = FHANDS['under_' + k] || 'book'; F.pose(k, hold);
      const on = i ? lid : book, G0 = grips[i]; // once the fingers lie right, hand and book are one thing, however the book turns
      if (pinch) sheetGrip(k, fore, reach, G0, hold, easeIO(pinch));
      else if (G0 && !shut) {
        if (S > 0.5) { // held up for somebody else to read. While the book passes below the picture the hands change over: the far edge of the page is now the lower one; the hands carry it there, fingers upwards behind the cover, and the arms come from below
          hands[i].set(0.115, i ? -0.010 : 0.020, -0.120); on.localToWorld(hands[i]); f.set(-0.42 * r, 0, 0.90); turn(f); n.set(-0.10 * r, 0.98, 0.10); turn(n); pinHand(F, k, f, n, 't', hands[i]); F[k].getWorldPosition(sp); F[k].getWorldQuaternion(sq);
        }
        gm.multiplyMatrices(on.matrixWorld, G0); gm.decompose(e, gq, gs); if (S > 0.5) { const u = easeIO(clamp((S - 0.5) / 0.2, 0, 1)); gq.slerp(sq, u); e.lerp(sp, u); } putHand(k, e, gq); reach();
      }
      else for (let pass = 0; pass < 3; pass++) { f.set(-0.86 * r, 0.02, -0.50).applyAxisAngle(Z, swing); turn(f); if (pass) { fore.getWorldPosition(e); F[k].getWorldPosition(d).sub(e).normalize(); f.lerp(d, i ? 0.68 : 0.60).normalize(); } n.set(-0.30 * r, 0.95, 0.04).applyAxisAngle(Z, swing); turn(n); pinHand(F, k, f, n, 't', hands[i]); reach(); }
      if (!G0 && C.t > 0.2 && T < 0.01 && C.k.keep < 0.01 && C.k.show < 0.01) { FHANDS['under_' + k] = fingersUnder(F, k, [6, 26, 22, 0], v => -0.020 * 0.74 - book.worldToLocal(v).y * 0.74); lid.updateWorldMatrix(true, false); grips[i] = new THREE.Matrix4().copy(on.matrixWorld).invert().multiply(gm.compose(F[k].getWorldPosition(e), F[k].getWorldQuaternion(gq), gs.set(1, 1, 1))); } // the cover's underside, once the book lies still
      if (wrist) hideOwnHand(wrist);
    }
  };
  const finish = () => { // also when somebody skips it
    if (!C.pick) C.pick = 'keep'; G.prog.story.flags.page = C.pick; PAGE.film = null; R.heroPose = null; R.handsFree = false; returnHands(); book.removeFromParent(); block.material[2].dispose(); leaf.geometry.dispose(); leaf.material.dispose(); freeMade(book); shade.removeFromParent(); shade.geometry.dispose(); shade.material.dispose(); R.lantern.color.copy(lampWas); p.angle = R.cam.yaw = was; R.cam.ready = false; G.hush = false; scoreRelease(); input.keys.clear();
    if (el) { el.classList.add('gone'); el.classList.remove('on'); setTimeout(() => { if (!PAGE.film) el.classList.add('hidden'); }, 800); } saveGame(); done();
  };
  C.lamp = at(0.34, 0.44, 1.46, new V3());
  R.heroPose = pose; if (el) { el.classList.remove('hidden', 'gone', 'on', 'has', 'slow'); }
  const shot = { dur: 1e9, fov: 45, tick: (t, dt) => {
      C.t += dt; const down = PAGE_PLACES.find(([, a, b], i) => held(a, b, String(i + 1))); if (!down) C.free = true; // whatever was down when the book came does not count
      if (C.t > 1.7 && el) el.classList.add('on');
      const want = C.pick || (C.t < 2.2 ? '' : C.press || (C.free && down ? down[0] : '')); if (!C.pick) { if (want && want === C.want) C.hold += dt; else { C.hold = 0; C.want = want; } }
      if (C.t > 2.2 && !C.pick) { if (C.had && !want) C.slow = true; C.had = want; C.idle = want ? 0 : (C.idle || 0) + dt; if (C.idle > 20) C.slow = true; if (C.slow && el) el.classList.add('slow'); } // whoever waits long, or lets go too early, sees "hold" and the three keys large; none of the three is pushed
      const part = want ? clamp(C.hold / pageHoldFor(want), 0, 1) : 0; if (want === 'tear' && !C.pick) { const n = Math.floor(part * 11); if (n > (C.ticks || 0)) paperTick(part); C.ticks = n; } else C.ticks = 0;
      if (el) { el.classList.toggle('has', !!want); for (const b of el.children) { const on = b.dataset && b.dataset.pick === want; b.classList.toggle('want', !!on); b.style.setProperty('--h', on ? part : 0); } }
      if (!C.pick && part >= 1) { C.pick = want; if (el) { el.classList.add('gone'); } if (want === 'tear') tearSound(); }
      if (C.pick) C.after += dt; const goes = clamp(C.after / 1.1, 0, 1);
      for (const id in C.k) { const to = C.pick === id ? 1 : id === want ? 0.42 * easeIO(part) : 0; C.k[id] += (to - C.k[id]) * Math.min(1, dt * (C.pick ? 3.4 : 5)); }
      // The book: turned to the ship, closed on the fold, or one page poorer.
      const q3 = C.k, br = 0.006 * Math.sin(C.t * 1.3), coat = C.pick === 'keep' ? easeIO(clamp((C.after - 0.55) / 1.2, 0, 1)) : 0; at(0.43 + 0.17 * q3.show - 0.27 * coat, 0.05 * coat, 1.17 + br + 0.29 * q3.show + 0.06 * coat, book.position); book.rotation.set(0.52 - 1.60 * q3.show + 0.9 * coat, Math.PI / 2 - p.angle + Math.PI, 0, 'YXZ'); lid.rotation.z = Math.PI * 0.96 * (1 - q3.keep); bendPage(leaf, 1.25 * q3.tear); leaf.visible = q3.keep < 0.97;
      if (C.pick === 'tear') { leaf.position.set(0.10 * goes, 0.0148 + 0.16 * easeIO(goes), 0.05 * goes); leaf.rotation.set(0.5 * goes, 0.35 * goes, -0.25 * goes); }
      leaf.material.emissiveIntensity = 0.85 * Math.min(1, q3.tear * 1.8); R.lantern.color.set('#ffc894').lerp(SHOWN, q3.show); if (C.after > (C.pick === 'show' ? 2.3 : 1.9)) endCine();
    }, at: (t, pos, look) => { const k = easeIO(clamp(C.t / 2.6, 0, 1)), S = C.k.show, sway = 0.004 * Math.sin(C.t * 0.7); at(0.17 + sway, 0.01 + 0.02 * S, 1.64 - 0.02 * k - 0.01 * S, pos); at(0.415 + 0.555 * S, 0.01 * S, mix(1.095, 1.66, S), look); look.lerp(nose, (1 - k) * 0.10); shade.material.uniforms.k.value = easeIO(clamp(C.t / 1.8, 0, 1)) * (1 - 0.60 * S); eyeF.copy(look).sub(pos).normalize(); shade.position.copy(pos).addScaledVector(eyeF, 0.98); shade.up.set(0, 1, 0); shade.lookAt(pos); } };
  playCine([shot], finish, { skip: false, rare: true });
}
const SHOWN = new THREE.Color('#9fe8ff');

// ---------- At the stones ----------

// Four keys and five stones (js/ending.js plays the picture, js/story.js asks for the words).
const stonesSay = () => [['aria', 'Four keys. Five stones. One more stone, for me. It has been four every time. I made sure.'],
  ['aria', 'The fifth I threw out of the circle, where I would never have to fetch it. With five, this door shuts for good. With four it stays open a hand\'s width.'],
  ['aria', 'It is me. It was always me. I fell on your farm nine thousand years ago. And also on the morning we met.'], pageSays('stones'),
  ['aria', 'A hand\'s width is enough for me to fall through and land on your farm. On the morning you do not know me yet.'],
  ['tobi', 'I said that! Forever AND last night. Nobody listens to the mechanic.'],
  ['aria', 'Come with me as far as the morning. I will set you down. I have never once dropped you.']];
