// Core game simulation: state, planets, input, combat (melee, guns, gadgets), AI, bosses,
// thieves, raids and day/night. The simulation is 2D (x, y on the ground in px);
// js/render3d.js draws it in 3D. Planet coordinates start at (0, 0) on every planet.

const G = {
  prog: null,
  planet: null,
  zones: [], // sectors of the current planet
  player: null,
  enemies: [],
  projectiles: [], // enemy shots
  shots: [], // player shots
  grenades: [],
  beams: [], // rail gun beams and other short-lived lines (render only)
  telegraphs: [], // boss slam warnings
  pickups: [],
  running: false,
  paused: false,
  modal: false,
  dialogue: null,
  time: 0,
  clock: 0,
  wasNight: false,
  spawnT: 0,
  incomeT: 0,
  saveT: 0,
  raidT: 0,
  raid: null,
  thiefCd: 0,
  hitStop: 0,
  charge: null,
  drone: null,
  shieldT: 0,
  healT: 0,
  gadgetCd: {},
  bossCd: 0,
  currentZone: null,
  nearShop: null,
  nearLockedShop: null,
  nearNpc: null,
  nearShip: false,
  nearPoint: null,
  shopZone: null,
  arsenal: false,
  waypoint: null, // { zone }: a terminal the player asked to be guided to
  grabbed: null, // { w, uses, t }: a weapon taken from an enemy
  bonus: {}, // active bonus timers, e.g. { freeze: 4.2 }
  kart: null, // js/kart.js
  stones: [],
  roll: { v: 0 }, // how fast the ground runs, in m/s: only Kesh, where the convoy stands still and the desert moves (js/convoy.js)
  kartView: null, // { back, towards }: what js/convoy.js asks of the camera behind a vehicle
  nearGarage: false,
  cine: null, // js/cine.js: a camera sequence is playing
  title: false, // the title screen shows the live world
  prologue: null, // the opening raid on Haven
  slowT: 0, slowScale: 1, focusT: 0, counterT: 0, combatT: 0, // js/feel.js
};

const ZS = WORLD.zoneSize;
const ZONE_BY_ID = {};
let ZONE_GRID = [];
const COLLIDE_CELL = 200;
const colliderGrid = new Map();

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const angleDiff = (a, b) => Math.abs(((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI);

function seededRandom(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- World setup ----------

let DECOR_DEFS = null;
const FLOWER_COLORS = ['#ff6b8a', '#ffffff', '#ffd23f', '#b98cff', '#ff8a3a'];
const FLOWERS_WET = ['#5a2c3c', '#4c5666', '#5e4a24', '#3a3466', '#5a3420']; // on Verdant: closed for the night, dark with rain
const SHIP_OFFSET = { x: 280, y: 40 };

function addCollider(c) {
  const key = `${Math.floor(c.x / COLLIDE_CELL)},${Math.floor(c.y / COLLIDE_CELL)}`;
  if (!colliderGrid.has(key)) colliderGrid.set(key, []);
  colliderGrid.get(key).push(c);
}

function blockedAt(x, y, r, tallOnly = false) {
  if (!walkable(x, y, r) && !(tallOnly && isDrop(x / PX, y / PX))) return true;
  const cx = Math.floor(x / COLLIDE_CELL), cy = Math.floor(y / COLLIDE_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) {
      if ((!tallOnly || c.tall) && dist(x, y, c.x, c.y) < c.r + r) return true;
    }
  }
  return false;
}

function resolveCollision(ent) {
  if (ent.under && LAND.layout.keep) { LAND.layout.keep(ent, ent.r); return; } // R12 hall: below the floor nothing above it is in the way
  const cx = Math.floor(ent.x / COLLIDE_CELL), cy = Math.floor(ent.y / COLLIDE_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const c of colliderGrid.get(`${cx + i},${cy + j}`) || []) {
      const dx = ent.x - c.x, dy = ent.y - c.y;
      const d = Math.hypot(dx, dy); let min = c.r + ent.r;
      if (d < min && d > 0.001) {
        if (ent === G.player) { if (hopOver(ent, c)) continue; min = hopPush(d, min); } // js/jump.js: over it, or standing on it
        ent.x = c.x + (dx / d) * min;
        ent.y = c.y + (dy / d) * min;
      }
    }
  }
  keepOnLand(ent);
}

// Places that must stay free of scenery: quest points of the main story.
const planetOf = prog => prog.planet;
function questSpots(z) {
  const spots = [];
  for (const st of MAIN_QUEST) {
    if (st.zone !== z.id) continue;
    if (st.dx !== undefined) spots.push([z.cx + st.dx, z.cy + st.dy]);
    if (st.points) for (const p of st.points) spots.push([z.cx + p[0], z.cy + p[1]]);
  }
  return spots;
}

// Depth of water (metres) at a point: 0 on dry land, rising smoothly from the shore to the middle.
function waterDepthAt(x, y, z = zoneAt(x, y)) {
  let depth = 0;
  for (const h of z.hazards) {
    if (h.kind !== 'water' || h.off) continue;
    const r = dist(x, y, h.x, h.y);
    if (r >= h.r) continue;
    depth = Math.max(depth, lakeDepth(h, x, y));
  }
  return depth;
}

const SWIM_DEPTH = 0.9; // deeper than this you swim: slow, and no attacks
const BREATH = 10; // bubbles of air, see js/dive.js

function outpostOf(planetId) { return ZONE_BY_ID[PLANET_BY_ID[planetId].outpost]; }

function shipPos() {
  const o = outpostOf(G.planet.id);
  return { x: o.cx + SHIP_OFFSET.x, y: o.cy + SHIP_OFFSET.y };
}

// Switch the simulation to another planet. The renderer rebuilds its scene in buildWorld().
function setZones(planet) { // after useLand(); also for the numbers reckoned ahead (js/ready.js)
  WORLD.cols = planet.cols;
  WORLD.rows = planet.rows;
  WORLD.width = planet.cols * ZS;
  WORLD.height = planet.rows * ZS; if (LAND.layout.size) WORLD.width = WORLD.height = LAND.layout.size * PX; // Earth is 960 m wide
  G.zones = ZONES.filter(z => z.planet === planet.id);
  ZONE_GRID = [];
  for (const z of G.zones) (ZONE_GRID[z.row] = ZONE_GRID[z.row] || [])[z.col] = z;
  if (LAND.layout.flat) for (const r of ZONE_GRID) r.fill(ZONE_BY_ID[LAND.layout.road]); // Kesh is one long road
}

function loadPlanet(id) {
  const planet = PLANET_BY_ID[id];
  useLand(id); setHome(id);
  G.planet = planet;
  G.prog.planet = id;
  setZones(planet);
  colliderGrid.clear();
  for (const z of G.zones) for (const c of z.colliders) addCollider(c);
  if (G.prog && G.prog.space) nameSera();
  PED.film = PED.hold = false; PED.held = null; GV.film = null; R.heroNod = 0; R.heroReach = null; DG.film = false; if (lumenWaits(id)) moveLumen();
  G.enemies = []; G.projectiles = []; G.shots = []; G.grenades = []; G.pickups = []; G.beams = []; G.telegraphs = []; G.hazards = []; R.rings = []; R.flashes = []; // no ring of the last world goes on in this one
  G.raid = null; G.raidT = RAIDS.firstDelay; G.charge = null; G.drone = null;
  G.kart = null; G.stones = []; G.grabbed = null;
  G.currentZone = null;
  G.trial = null; G.flicker = null; R.sera = null; R.echo = null; R.echoKey = '';
  G.crumbs = []; G.noise = 0; G.partyT = 5; G.nearPlace = null; toggleSneak(false); MAPV.id = '';
  G.packs = planPacks(planet);
  G.player = makePlayer();
  R.landN = (R.landN || 0) + 1; kilnFlags(G.prog.story, G.prog.story.step);
  buildWorld(planet);
  prepareBodies(planet);
}

function zoneAt(x, y) {
  const c = clamp(Math.floor(x / ZS), 0, WORLD.cols - 1);
  const r = clamp(Math.floor(y / ZS), 0, WORLD.rows - 1);
  return ZONE_GRID[r][c];
}

function distToZone(z, x, y) {
  const dx = Math.max(z.x0 - x, 0, x - (z.x0 + ZS));
  const dy = Math.max(z.y0 - y, 0, y - (z.y0 + ZS));
  return Math.hypot(dx, dy);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ---------- Day / night ----------

function nightAmount() {
  if (G.planet && G.planet.id === 'nocturne' && MN.night !== null) return MN.night; // the first morning, in its own time
  if (G.planet && G.planet.alwaysNight) return 1;
  if (G.planet && G.planet.id === 'kesh') return CV.night; // the convoy keeps ahead of the night
  const c = G.clock % DAY_CYCLE.length;
  if (c < DAY_CYCLE.duskStart) return 0;
  if (c < DAY_CYCLE.nightStart) return (c - DAY_CYCLE.duskStart) / (DAY_CYCLE.nightStart - DAY_CYCLE.duskStart);
  if (c < DAY_CYCLE.dawnStart) return 1;
  return 1 - (c - DAY_CYCLE.dawnStart) / (DAY_CYCLE.length - DAY_CYCLE.dawnStart);
}
const isNight = () => nightAmount() >= 0.5;

const soon = s => s < 50 ? 'less than a minute' : Math.round(s / 60) < 2 ? 'about a minute' : `about ${Math.round(s / 60)} minutes`;
function clockLabel() {
  if (G.planet.alwaysNight) return G.planet.noDay || 'Eternal night';
  if (onRoad()) return CV.night > 0.5 ? 'The first night' : 'Late afternoon, always';
  if (G.planet.id === 'glacius') return 'The blue hour';
  const c = G.clock % DAY_CYCLE.length;
  if (c < DAY_CYCLE.duskStart) return `Day. Night falls in ${soon(DAY_CYCLE.duskStart - c)}`;
  if (c < DAY_CYCLE.nightStart) return 'Dusk';
  if (c < DAY_CYCLE.dawnStart) return `Night. Dawn comes in ${soon(DAY_CYCLE.dawnStart - c)}`;
  return 'Dawn';
}

function updateDayNight(dt) {
  G.clock += dt;
  if (G.planet.alwaysNight || onRoad()) return;
  const night = isNight();
  if (night !== G.wasNight) {
    G.wasNight = night;
    if (G.planet.id === 'verdant') banner(night ? 'Dusk' : 'Morning', night ? 'The fireflies are waking up' : 'The forest stretches');
    else if (G.planet.id === 'glacius') { /* the blue hour has no end there: nobody announces a night */ }
    else if (night && !G.prologue) banner('Night falls', 'Creatures of the night are coming out. They hit harder but drop more credits.');
    else banner('Dawn breaks', 'The night creatures burn away in the sunlight');
  }
  if (nightAmount() < 0.3) {
    for (const e of G.enemies) {
      if (e.night && !e.dead) { e.dead = true; burst(e.x, e.y, '#555555', 12); }
    }
  }
}

// ---------- Input ----------

const input = { keys: new Set(), fresh: new Set(), late: new Set(), dragging: false, lastX: 0 };

// Keys are read by physical position (e.code), named after the QWERTY layout, so WASD,
// Q and 1-9 work the same on AZERTY, QWERTZ and other keyboards.
const CODE_NAMES = {
  Space: ' ', ShiftLeft: 'shift', ShiftRight: 'shift', Escape: 'escape', Enter: 'enter', NumpadEnter: 'enter', Tab: 'tab',
  ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright',
};
function physicalKey(e) {
  const c = e.code || '';
  if (c.startsWith('Key')) return c.slice(3).toLowerCase();
  if (c.startsWith('Digit')) return c.slice(5);
  if (/^Numpad\d$/.test(c)) return c.slice(-1);
  return CODE_NAMES[c] || (e.key || '').toLowerCase();
}

// The letter printed on the user's keyboard for a physical key (e.g. Q is "A" on AZERTY).
let KEY_LAYOUT = null, KEY_KNOWN = false;
if (navigator.keyboard && navigator.keyboard.getLayoutMap) {
  navigator.keyboard.getLayoutMap().then(m => { KEY_LAYOUT = m; KEY_KNOWN = true; if (typeof refreshHelp === 'function') refreshHelp(); }).catch(() => {});
}
// R12: Safari and Firefox do not tell. There the first keys somebody presses do: a Z where W is means a French keyboard, and then its other letters are known too.
function learnKey(e) {
  if (KEY_KNOWN || !/^Key[A-Z]$/.test(e.code || '') || (e.key || '').length !== 1 || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  const c = e.key.toLowerCase(), was = keyLabel(e.code.slice(3).toLowerCase()); if (was === c.toUpperCase()) return; const m = KEY_LAYOUT || (KEY_LAYOUT = new Map()), pair = e.code.slice(3).toLowerCase() + c;
  if (['aq', 'qa', 'wz', 'zw'].includes(pair)) for (const [a, b] of [['A', 'q'], ['Q', 'a'], ['W', 'z'], ['Z', 'w'], ['M', ',']]) m.set('Key' + a, b);
  if (['yz', 'zy'].includes(pair)) { m.set('KeyY', 'z'); m.set('KeyZ', 'y'); }
  m.set(e.code, c); if (typeof refreshHelp === 'function') refreshHelp();
}
function keyLabel(k) {
  if (k.length === 1 && k >= 'a' && k <= 'z') return ((KEY_LAYOUT && KEY_LAYOUT.get('Key' + k.toUpperCase())) || k).toUpperCase();
  return { ' ': 'SPACE', shift: 'Shift', escape: 'Esc', tab: 'Tab', enter: 'Enter' }[k] || k.toUpperCase();
}
const K = keyLabel;

window.addEventListener('keydown', e => {
  learnKey(e); if (e.target.tagName === 'INPUT') return; // a name typed on the title page tells it too
  const k = physicalKey(e);
  if (!e.repeat) onKeyPress(k, (e.key || '').toLowerCase());
  input.keys.add(k); if (!e.repeat) { input.fresh.add(k); input.late.delete(k); }
  if (G.running && [' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', e => { const k = physicalKey(e); if (input.fresh.has(k)) input.late.add(k); else input.keys.delete(k); });
// A quick tap on a slow machine can begin and end between two pictures: every key counts for at least one of them.
function keysSeen() { if (G.hitStop > 0) return; input.fresh.clear(); for (const k of input.late) input.keys.delete(k); input.late.clear(); }
window.addEventListener('blur', () => { input.keys.clear(); input.dragging = false; });

const gameCanvas = document.getElementById('game');
// Right (or middle) drag rotates the camera; the left button attacks (see aim.js).
gameCanvas.addEventListener('mousedown', e => { if (e.button !== 0) { input.dragging = true; input.lastX = e.clientX; } });
window.addEventListener('mouseup', e => { if (e.button !== 0) input.dragging = false; });
window.addEventListener('mousemove', e => {
  if (!input.dragging || !G.running || G.paused || lookMode()) return; // the close views turn with the mouse anyway
  rotateCamera((e.clientX - input.lastX) * 0.006);
  input.lastX = e.clientX;
});
gameCanvas.addEventListener('wheel', e => {
  if (!G.running) return;
  e.preventDefault();
  zoomCamera(e.deltaY > 0 ? 1.1 : 0.9);
}, { passive: false });
gameCanvas.addEventListener('contextmenu', e => e.preventDefault());

const held = (...keys) => keys.some(k => input.keys.has(k));

function onKeyPress(k, printed = k) {
  if (k === 'm' || printed === 'm') { toggleMute(); return; }
  if (captainKey(k) || leadKey(k)) return;
  if (!G.running) return;
  if (G.cine) { if (k === 'enter' || k === 'escape' || (k === ' ' && !G.cine.rare)) skipCine(); return; }
  if (G.flight) {
    if (k === 'escape' || k === 'p') togglePause();
    else if (k === 'enter' && !G.paused) skipFlight();
    else if (k === 'r') whatNow();
    return;
  }
  if (G.dialogue) {
    if (k === ' ' || k === 'enter' || k === 'e') advanceDialogue();
    return;
  }
  if (G.modal) {
    if (k === 'enter') $('modal-btn').click();
    return;
  }
  if (G.starMap) {
    starMapKey(k);
    return;
  }
  if (G.shopZone) {
    if (k === 'e' || k === 'escape') closeShop();
    return;
  }
  if (G.arsenal) {
    if (k === 'tab' || k === 'escape') closeArsenal();
    return;
  }
  if (G.journal) {
    if (k === 'j' || k === 'escape') closeJournal();
    return;
  }
  if (k === 'j' && !G.warping) { if (G.paused) togglePause(false); openJournal(); return; }
  if ((k === 'escape' || k === 'n') && MAPV.big) { toggleMap(false); return; }
  if (k === 'escape' && performance.now() - (LOOK.escAt || -9e9) < 250) return; // this press already paused, by freeing the mouse
  if (k === 'escape' || k === 'p') { togglePause(); return; }
  if (k === 'tab' && !G.paused && !G.warping) { if (unarmed()) { tiedTry(); emptyHand(); } else openArsenal(); return; }
  if (G.paused || G.warping) return;
  if (k === 'b' && typeof leaveJob === 'function' && leaveJob()) return; // Earth: puts down the job you have taken on
  if (G.kart) {
    if (k === 'e') exitKart();
    else if (k === ' ') throwStone();
    else if (k === 'f') honk();
    else if (k === 'x') whistle();
    else if (k === 'c') cycleCamera();
    else if (k === 'h') drinkPotion();
    else if (k === 'r') whatNow();
    return;
  }
  if (k === 'e') interact();
  else if (k === 'g') grabAction();
  else if (k === 'q') { if (!glassOwned()) cycleWeapon(); } // the spyglass: js/watch.js
  else if (k >= '1' && k <= '9') { if (!castKey(Number(k))) equipIndex(Number(k) - 1); } // on Nocturne the lantern takes 1, 2 and 3
  else if (k === 'h') drinkPotion();
  else if (k === 'f') useGadget();
  else if (k === 't') cycleGadget();
  else if (k === 'shift') { if (lwQuiet()) return; if (G.player.dashCd > 0 || inAir(G.player)) G.player.bufDash = FEEL.buffer; else dash(); }
  else if (k === jumpKey()) jumpPress(); // js/jump.js
  else if (k === strikeKey()) { if (!moonHop()) G.player.bufAtk = FEEL.buffer; }
  else if (k === 'c') cycleCamera();
  else if (k === 'v') toggleSneak();
  else if (k === 'n') toggleMap();
  else if (k === 'r') whatNow();
  else if (k === 'x') whistle();
}

function interact() {
  if (G.nearNpc) {
    sfx('ui');
    storyOnTalk(G.nearNpc.id);
  } else if (G.nearPoint) {
    startActivation(G.nearPoint);
  } else if (G.nearPlace) {
    usePlace(G.nearPlace);
  } else if (G.nearGarage) {
    startKart(Infinity, true);
  } else if (G.nearShip) {
    sfx('ui');
    if (!storyOnShip()) openStarMap();
  } else if (G.nearShop) {
    sfx('ui');
    openShop(G.nearShop);
  }
}

function togglePause(force) {
  const pause = force === undefined ? !G.paused : force;
  G.paused = pause; guidePause(pause);
  if (pause) {
    showQuality(); if (UI_ODD.label) UI_ODD.label();
    const st = G.prog.story;
    setText($('pause-story'), `${chapterTitle(st.step)} · ${Math.floor((G.prog.playTime || 0) / 60)} minutes played`);
    challengePicker($('pause-challenge'), G.prog.difficulty, setChallenge);
    showScreen('pause-screen');
  } else {
    hideScreen('pause-screen');
    if (LOOK.works && lookMode()) { LOOK.want = true; LOOK.askedAt = 0; captureMouse(); }
  }
  updatePauseButton();
}

// The on-screen pause / play button. It only works when no other window (shop, journal, dialogue...) is open.
function updatePauseButton() {
  const b = $('pause-btn');
  const menu = !$('pause-screen').classList.contains('hidden');
  const busy = !menu && (G.paused || G.dialogue || G.modal || G.shopZone || G.arsenal || G.journal || G.starMap || (G.warping && !G.flight));
  b.disabled = !!busy;
  b.classList.toggle('paused', menu);
}

// ---------- Lifecycle ----------

function maxHp() {
  return PLAYER.baseHp + G.prog.maxHpLevel * PLAYER.hpPerLevel + (G.prog.vigor || 0);
}

function makePlayer() {
  const home = outpostOf(G.planet.id), S = homeOf(G.planet.id).start, at = kilnSpot() || restSpot() || (S ? { x: home.cx + S[0] * PX, y: home.cy + S[1] * PX, a: S[2] } : { x: home.cx + 60, y: home.cy + 190 });
  return {
    x: at.x, y: at.y, r: PLAYER.radius,
    angle: at.a === undefined ? -Math.PI / 2 : at.a, hp: maxHp(),
    atkT: -1, atkCd: 0, hitSet: new Set(), hand: 0, smashed: false, recoil: 0,
    dashT: 0, dashCd: 0, dashX: 0, dashY: 0,
    kbx: 0, kby: 0, invuln: 0, hazardT: 0, slowT: 0, dotT: 0, dotDps: 0,
    depth: 0, breath: BREATH, dive: 0, splashT: 0,
  };
}

function startGame(prog) {
  pictureBack();
  G.prog = upgradeSave(prog); guideReset();
  R.eclipse = null; R.storm = 0;
  G.running = true; G.paused = false; G.modal = false; G.shopZone = null; G.dialogue = null; G.starMap = false; G.journal = false; G.arsenal = false;
  G.time = 0; G.clock = 0; G.wasNight = false;
  G.breathT = G.grabCd = 0; G.honk = -9; KN.sayT = KN.say.length = 0; KB.said = BD.yelpT = DG.peekT = MT.touchT = 0; FR.foeT = LOOK.handAt = -9; // the clock starts again: whatever waits for a moment on the old clock would wait for minutes (enemies kept their peace after every jump of the captain)
  G.spawnT = 0; G.incomeT = 0; G.saveT = 0; G.thiefCd = 60; G.gadgetCd = {}; G.shieldT = 0; G.healT = 0;
  R.cam.ready = false;
  LOOK.tilt = -0.02;
  setView(localStorage.getItem(VIEW_KEY) || 'shoulder', false);
  LOOK.want = true; LOOK.askedAt = 0; // the click that started the game may capture the mouse
  R.particles.length = 0;
  R.floaters.length = 0;
  G.slowT = G.focusT = G.counterT = G.combatT = 0; G.hitStop = 0; G.lastSlow = 0; G.bossDoneT = 0; G.prologue = null; G.hush = false; G.lessons = {};
  if (G.title) closeTitle();
  loadPlanet(prog.planet);
  R.cam.yaw = G.player.angle; // behind you: before the world was loaded this was the angle of whoever stood in the title picture
  showScreen('hud');
  showScreen('pause-btn');
  startMusic();
  if (prog.prologue === 'raid' && prog.story.step === 0 && prog.planet === 'haven') { startPrologue(); return; }
  const step = currentStep();
  storyCracks();
  if (storyFlag('crashAgain') && planetOf(prog) === 'pyra' && !CAP.quiet) { playDialogue([['aria', 'Something has changed on Pyra while we were away. Hold on tight when we land.']], () => crashFilm(() => { startStep(G.prog.story.step); saveGame(); })); return; } // a save from before the crash was written
  if (prog.story.step > 0 && !CAP.quiet) setGoal();
  endingOnLoad();
}

function saveGame() {
  packSeen();
  if (G.prog) writeSave(G.prog);
}

function quitToMenu() {
  saveGame();
  G.running = false;
  G.paused = false;
  G.cine = null; G.prologue = null;
  document.body.classList.remove('cine'); pictureBack();
  hideScreen('pause-screen');
  hideScreen('hud');
  hideScreen('pause-btn');
  R.octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  stopMusic();
  showMenu();
}

// Fly to another planet: a short trip at the controls of the ship (js/flight.js), then the world is rebuilt.
function travelTo(planetId) {
  if (G.warping || G.cine) return;
  $('lesson').classList.add('hidden'); guideReset();
  saveGame();
  flowerOpens(() => takeOff(planetId, () => leaveFor(planetId))); // js/flower.js: on Verdant something has to let go of her first
}
function leaveFor(planetId) {
  if (planetId === 'earth' || G.planet.id === 'earth') { earthPassage(planetId); return; } // js/earthtale.js: through the Gate, not across space
  G.warping = true;
  readyUp(planetId, () => startFlight(PLANET_BY_ID[planetId], () => readyLand(planetId, () => { // js/ready.js: behind the cloud
    loadPlanet(planetId);
    R.cam.ready = false;
    const ride = planetId === 'nocturne' && stepIs('to_nocturne'); (ride ? readyFirst : readyThen)(() => { // the ride needs nothing of the world: that is made when it is over
    G.warping = false;
    startMusic();
    saveGame();
    if (G.prog.story.step === STEP.circle && planetId === 'haven') { G.flightLog = null; landingFilm(() => { storyOnArrive(planetId); saveGame(); }); return; }
    const landed = () => { storyOnArrive(planetId); showFlightLog(); saveGame(); };
    if (crashDue(planetId)) { G.flightLog = null; const again = storyFlag('crashAgain'); crashFilm(() => { if (again) startStep(G.prog.story.step); else storyOnArrive(planetId); saveGame(); }); return; } // the Gate has pulled her out of the sky
    if (ride) { nocturneArrive(landed); return; } // js/glass.js
    if (planetId === 'verdant') { flowerArrive(landed); return; } // js/flower.js
    arrivalShot(landed);
    }, ride ? nocturneSteps() : undefined);
  })));
}

// ---------- Weapons, gadgets and items ----------

function currentWeapon() { return G.grabbed ? G.grabbed.w : WEAPONS[G.prog.equipped]; }

// The hotbar holds up to 9 weapons, selected with 1-9 or cycled with Q.
const HOTBAR_SIZE = 9;
function hotbar() { return G.prog.hotbar.length ? G.prog.hotbar : G.prog.weapons; }

function equipWeapon(id, announce = true) {
  if (!id || !G.prog.weapons.includes(id)) return; if (unarmed()) { tiedTry(); emptyHand(); return; }
  if (id === G.prog.equipped && !G.grabbed) return;
  if (G.grabbed) dropGrabbed();
  G.prog.equipped = id;
  G.player.atkT = -1;
  if (announce) weaponsShown(); // the bar opens and says it
  sfx('ui');
}

function equipIndex(i) { equipWeapon(hotbar()[i]); }

function cycleWeapon() {
  const list = hotbar();
  equipWeapon(list[(list.indexOf(G.prog.equipped) + 1) % list.length]);
}

function toggleHotbar(id) {
  const bar = G.prog.hotbar;
  const i = bar.indexOf(id);
  if (i >= 0) { if (bar.length > 1) bar.splice(i, 1); }
  else if (bar.length < HOTBAR_SIZE) bar.push(id);
  else { toast(`The hotbar is full (${HOTBAR_SIZE}). Remove a weapon first.`, '#ff8a7a'); return; }
  sortHotbar();
  saveGame();
}

function sortHotbar() {
  G.prog.hotbar.sort((a, b) => G.prog.weapons.indexOf(a) - G.prog.weapons.indexOf(b));
}

const CLASS_ORDER = { spear: 0, blade: 1, daggers: 2, axe: 3, hammer: 4, gun: 5 };
function sortWeapons() {
  G.prog.weapons.sort((a, b) => CLASS_ORDER[WEAPONS[a].cls] - CLASS_ORDER[WEAPONS[b].cls] || WEAPONS[a].tier - WEAPONS[b].tier || WEAPONS[a].price - WEAPONS[b].price);
}

function grantWeapon(id, announce = true) {
  if (G.prog.weapons.includes(id)) return false;
  G.prog.weapons.push(id);
  sortWeapons();
  if (G.prog.hotbar.length < HOTBAR_SIZE) { G.prog.hotbar.push(id); sortHotbar(); }
  if (announce) {
    const slot = G.prog.hotbar.indexOf(id);
    toast(`New weapon: ${WEAPONS[id].name}! ${slot >= 0 ? `Press ${slot + 1} to equip it.` : `Press ${K('tab')} to open your arsenal.`}`, '#7fe0ff');
    sfx('pickup');
  }
  saveGame();
  return true;
}

function grantGadget(id) {
  const prog = G.prog;
  if (prog.gadgets.includes(id)) return false;
  prog.gadgets.push(id);
  prog.gadget = id;
  toast(`New gadget: ${GADGETS[id].icon} ${GADGETS[id].name}. Press F to use it.`, '#7fe0ff');
  saveGame();
  return true;
}

function cycleGadget() {
  const list = G.prog.gadgets;
  if (!list.length) return;
  G.prog.gadget = list[(list.indexOf(G.prog.gadget) + 1) % list.length];
  toast(`Gadget: ${GADGETS[G.prog.gadget].icon} ${GADGETS[G.prog.gadget].name}`);
  sfx('ui');
}

// Gadget damage grows with the danger of the planet you are on.
function gadgetPower() { return 1 + 0.3 * Math.max(...G.zones.map(z => z.tier)); }

function useGadget() {
  const prog = G.prog; if (unarmed()) { emptyHand(); return; }
  const id = prog.gadget;
  if (!id) { toast('No gadget yet. Gadgets come from the story and from shops.', '#ff8a7a'); return; }
  const gd = GADGETS[id];
  if ((G.gadgetCd[id] || 0) > 0) { toast(`${gd.name} recharging: ${Math.ceil(G.gadgetCd[id])}s`, '#ff8a7a'); return; }
  G.gadgetCd[id] = gd.cooldown;
  const p = G.player;
  const pow = gadgetPower(); if (!ODD.used || ODD.used.id !== id) ODD.used = { id, at: G.time }; else ODD.used.at = G.time;
  if (id === 'frag_grenade') {
    const target = gunTarget(p, 360, 1.0);
    const tx = target ? target.x : p.x + Math.cos(p.angle) * 260;
    const ty = target ? target.y : p.y + Math.sin(p.angle) * 260;
    const t = 0.8;
    G.grenades.push({ x: p.x, y: p.y, h: 1.4, vx: (tx - p.x) / t, vy: (ty - p.y) / t, vh: 6, t, damage: Math.round(gd.damage * pow), aoe: gd.aoe });
    sfx('swing');
  } else if (id === 'nano_heal') {
    G.healT = gd.duration;
    toast('Nanites are repairing you', '#6bff8a');
    sfx('pickup');
  } else if (id === 'gravity_pulse') {
    const w = { damage: Math.round(gd.damage * pow), knockback: 900, stun: gd.stun };
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < gd.aoe + e.r) damageEnemy(e, w, (e.x - p.x) / (d || 1), (e.y - p.y) / (d || 1));
    }
    R.rings.push({ x: p.x, y: p.y, r: 0, max: gd.aoe, life: 0.45, color: '#8a6aff' });
    shakeCamera(10);
    sfx('boom');
  } else if (id === 'combat_drone') {
    G.drone = { t: gd.duration, x: p.x, y: p.y, shootT: 0.3, a: 0 };
    toast('Combat drone deployed', '#7fe0ff');
    sfx('charge');
  } else if (id === 'energy_shield') {
    G.shieldT = gd.duration;
    sfx('charge');
  }
}

function drinkPotion() {
  const p = G.player;
  if (G.prog.potions <= 0) { toast('No medkits left. Buy some at a terminal.', '#ff8a7a'); return; }
  if (p.hp >= maxHp()) return;
  G.prog.potions--;
  p.hp = Math.min(maxHp(), p.hp + kitHeal());
  burst(p.x, p.y, '#6bff8a', 14);
  sfx('pickup');
}

function dash() {
  const p = G.player;
  if (p.depth >= SWIM_DEPTH) { swimStroke(); return; }
  if (p.dashCd > 0) return;
  // Roll where you are moving; standing still, roll forward.
  const m = moveIntent(p);
  const len = Math.hypot(m.x, m.y);
  p.dashX = len ? m.x / len : Math.cos(p.angle);
  p.dashY = len ? m.y / len : Math.sin(p.angle);
  p.dashAt = G.time; p.dashFx = p.x; p.dashFy = p.y;
  p.atkT = -1; p.fin = false; // a roll cancels a swing
  G.prog.dashes = (G.prog.dashes || 0) + 1;
  burst(p.x, p.y, '#cfc4b0', 6, 0.12);
  p.dashT = PLAYER.dashTime;
  p.dashCd = PLAYER.dashCooldown;
  sfx('dash');
  if (G.sneak) toggleSneak(false);
}

// ---------- Player ----------

// Where the movement keys point, in world directions.
function moveIntent(p) {
  const fwd = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const side = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  if (!fwd && !side) return { x: 0, y: 0 };
  // Turning in place with A/D still lets you roll sideways.
  const a = !lookMode() && STEER === 'turn' ? p.angle : R.cam.yaw;
  return { x: Math.cos(a) * fwd - Math.sin(a) * side, y: Math.sin(a) * fwd + Math.cos(a) * side };
}

function attackDuration(w) {
  const base = baseAttackDuration(w);
  return G.player.fin && isCombo(w) ? Math.max(0.36, base * FEEL.finisher.slow) : base;
}
function baseAttackDuration(w) {
  switch (w.cls) {
    case 'spear': return clamp(w.cooldown * 0.7, 0.14, 0.3);
    case 'blade': case 'daggers': return clamp(w.cooldown * 0.8, 0.15, 0.32);
    case 'axe': return 0.42;
    case 'hammer': return clamp(w.cooldown * 0.75, 0.45, 0.7);
    default: return 0.14;
  }
}

// 0..1 progress of the current attack animation.
function attackPhase(p, w) { return p.atkT < 0 ? -1 : p.atkT / attackDuration(w); }

function spearExtension(p, w) {
  if (p.atkT < 0) return 0;
  const t = p.atkT / attackDuration(w);
  return t < 0.35 ? Math.sqrt(t / 0.35) : 1 - (t - 0.35) / 0.65;
}

function meleeReach(w) {
  if (w.cls === 'spear') return spearGeometry(w, 1).tip + 30;
  if (w.cls === 'hammer') return w.reach + w.aoe;
  return w.reach + 20;
}

// Turn toward the best enemy in front of the hero, so keyboard aiming feels fair.
function autoAim(p, w) {
  const reach = meleeReach(w);
  let best = null, bestScore = Infinity;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > reach + e.r) continue;
    const diff = angleDiff(p.angle, Math.atan2(e.y - p.y, e.x - p.x));
    if (diff > (mouseAimActive() ? 0.5 : PLAYER.autoAimAngle) * challenge().aim) continue;
    const score = d * (1 + diff);
    if (score < bestScore) { bestScore = score; best = e; }
  }
  if (best) p.angle = Math.atan2(best.y - p.y, best.x - p.x);
}

// Closest enemy inside the cone in front of the hero.
function gunTarget(p, range, cone = PLAYER.gunAimAngle) {
  let best = null, bestScore = Infinity;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > range) continue;
    const diff = angleDiff(p.angle, Math.atan2(e.y - p.y, e.x - p.x));
    if (diff > cone) continue;
    const score = d * (1 + 2 * diff);
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

// Steering: 'turn' = A/D turn the hero on the spot and W/S walk where they face (in every camera);
// 'direct' = A/D/W/S move left/right/up/down on screen. Saved in the browser.
const STEER_KEY = 'starfall.steer';
let STEER = localStorage.getItem(STEER_KEY) || 'turn';
function toggleSteering() {
  STEER = STEER === 'turn' ? 'direct' : 'turn';
  localStorage.setItem(STEER_KEY, STEER);
  refreshHelp();
  return STEER;
}

function updatePlayer(dt) {
  const p = G.player;
  if (CV.fly) { stepFly(dt); return; } if (G.holdHero) { G.holdHero(dt); return; } if (CV.hold && onRoad()) return; // thrown, swung or hopping; or in the hatch of the Lumen: js/convoy.js
  if (G.kart) {
    updateKart(dt);
    const zone = zoneAt(p.x, p.y);
    if (G.prog.owned[zone.id] && !(G.raid && G.raid.zone === zone)) p.hp = Math.min(maxHp(), p.hp + PLAYER.regenInOwnedLand * dt);
    return;
  }
  updateGrabbed();
  const w = currentWeapon();
  const fwd = (held('w', 'arrowup') ? 1 : 0) - (held('s', 'arrowdown') ? 1 : 0);
  const side = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  const busy = p.atkT >= 0 && !isRanged(w);
  let mx = 0, my = 0;
  if (lookMode()) ({ mx, my } = lookMove(p, busy, dt));
  else if (STEER === 'turn') {
    // Tank controls: A/D turn, W/S walk forward/back. Turning with the keys takes over from the mouse.
    if (side) AIM.lastMove = -99;
    if (!busy) p.angle += side * PLAYER.turnSpeed * dt;
    const k = fwd < 0 ? 0.6 : 1;
    mx = Math.cos(p.angle) * fwd * k;
    my = Math.sin(p.angle) * fwd * k;
  } else {
    // Camera-relative movement; the hero turns to face where they walk.
    const f = cameraForward();
    mx = f.x * fwd - f.y * side;
    my = f.y * fwd + f.x * side;
    const len = Math.hypot(mx, my);
    if (len) {
      mx /= len; my /= len;
      if (!busy) p.angle = lerpAngle(p.angle, Math.atan2(my, mx), 1 - Math.pow(0.00002, dt));
    }
  }
  if (!lookMode()) applyMouseAim(p, busy);
  { const q = lwGait(!!(mx || my)), k = q ?? (G.sneak ? 0.48 : 1); mx *= k; my *= k; } // js/lamplighters.js: at night in the Hall one walks
  updateNoise(dt, !!(mx || my));

  const zone = zoneAt(p.x, p.y);
  let speed = PLAYER.speed;
  p.hazardT -= dt;
  for (const h of zone.hazards) {
    if (h.kind === 'lava' && p.hazardT <= 0 && !hopClear(p, JUMP.pool) && dist(p.x, p.y, h.x, h.y) < h.r) { p.hazardT = 0.5; hurtPlayer(8, h.x, h.y); }
  }
  updateWater(p, zone, dt);
  speed *= 1 - (underWater() ? 0.42 : 0.55) * Math.min(1, p.depth / SWIM_DEPTH); if (DV.ride) speed = 0;
  if (p.slowT > 0) { p.slowT -= dt; speed *= 0.6; }
  if (focusing()) speed *= 0.55; if (typeof herdPace === 'function') speed = herdPace(speed); // js/earthjobs.js
  if (p.dotT > 0) { p.dotT -= dt; p.hp -= p.dotDps * dt; if (p.hp <= 0 && !G.modal) playerDied(); }

  p.dashCd -= dt;
  if (p.dashT > 0) {
    p.dashT -= dt;
    const way = PLAYER.dashSpeed * dt, n = Math.ceil(way / (0.3 * PX)); // in pieces of at most 0.3 m: at 20 pictures a second a roll went through a bench
    for (let i = 0; i < n; i++) { if (i) resolveCollision(p); p.x += p.dashX * way / n; p.y += p.dashY * way / n; }
  } else {
    const slow = busy ? 0.55 : p.atkT >= 0 ? 0.8 : 1;
    hopMove(p, mx * speed * slow, my * speed * slow, dt); // js/jump.js: on the ground at once, in the air with some weight
  }
  p.x += p.kbx * dt; p.y += p.kby * dt;
  const damp = Math.pow(0.001, dt);
  p.kbx *= damp; p.kby *= damp;
  resolveCollision(p);

  p.atkCd -= dt;
  p.recoil = Math.max(0, p.recoil - dt * 6);
  updateAimHeat(dt);
  if (unarmed() && !G.grabbed) { if (p.bufAtk > 0) { p.bufAtk = 0; if (!matchOn() && !(G.dialogueGrace > 0) && p.depth < SWIM_DEPTH && !matchOn()) whistle(true); } } // no weapon: a click sends your friends (js/friends.js)
  else if (!MN.carry && (strikeHeld() || p.bufAtk > 0) && p.dashT <= 0 && p.atkCd <= 0 && p.atkT < 0 && !(G.dialogueGrace > 0) && p.depth < SWIM_DEPTH && !matchOn()) startAttack(p, w);
  if (p.atkT >= 0) {
    p.atkT += dt;
    if (p.atkT > attackDuration(w)) { p.atkT = -1; p.comboAt = G.time; p.fin = false; }
    else meleeHits(p, w);
  }

  p.invuln -= dt;
  G.shieldT = Math.max(0, G.shieldT - dt);
  if (G.healT > 0) {
    G.healT -= dt;
    p.hp = Math.min(maxHp(), p.hp + (GADGETS.nano_heal.heal / GADGETS.nano_heal.duration) * dt);
  }
  mendHero(p, dt); watchKits(p); markSafe(dt);
  for (const id in G.gadgetCd) G.gadgetCd[id] -= dt;
  const raided = G.raid && G.raid.zone === zone;
  if (G.prog.owned[zone.id] && !raided) p.hp = Math.min(maxHp(), p.hp + PLAYER.regenInOwnedLand * dt);
}

function startAttack(p, w) {
  p.atkT = 0;
  p.atkCd = w.cooldown;
  p.bufAtk = 0;
  p.hitSet.clear();
  p.smashed = false;
  p.swingId = (p.swingId || 0) + 1;
  if (G.grabbed) useGrabbed();
  if (isRanged(w)) { fireGun(p, w); return; }
  autoAim(p, w);
  beginCombo(p, w);
  if (p.fin) p.atkCd = Math.max(w.cooldown * 1.3, attackDuration(w) + 0.05);
  if (w.cls === 'daggers') p.hand ^= 1;
  sfx(p.fin ? 'finisher' : w.cls === 'hammer' ? 'heavy' : 'swing', 0.8 + p.combo * 0.12);
}

function meleeHits(p, w) {
  deflectShots(p, w);
  if (p.fin) return finisherHits(p, w);
  if (w.cls === 'spear') return checkSpearHits(p, w);
  const t = attackPhase(p, w);
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  if (w.cls === 'hammer') {
    if (p.smashed || t < 0.55) return;
    p.smashed = true;
    const cx = p.x + cos * w.reach, cy = p.y + sin * w.reach;
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const d = dist(cx, cy, e.x, e.y);
      if (d < w.aoe + e.r) damageEnemy(e, w, (e.x - p.x) / (dist(p.x, p.y, e.x, e.y) || 1), (e.y - p.y) / (dist(p.x, p.y, e.x, e.y) || 1));
    }
    R.rings.push({ x: cx, y: cy, r: 0, max: w.aoe, life: 0.35, color: w.glow });
    burst(cx, cy, '#b8a890', 18, 0.2);
    sparks(cx, cy, w.glow || '#ffd08a', 26, 0.4, 0, 0, 1.3);
    scorch(cx, cy, w.aoe * 0.8);
    shockwave(cx, cy, 0.6);
    flashLight(cx, cy, w.glow || '#ffd08a', 5);
    shakeCamera(14);
    sfx('boom');
    sfx('thump');
    return;
  }
  // Arc swing: hit everyone in the cone during the middle of the swing.
  if (t < 0.25 || t > 0.8) return;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || p.hitSet.has(e)) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > w.reach + e.r) continue;
    if (angleDiff(p.angle, Math.atan2(e.y - p.y, e.x - p.x)) > w.arc / 2) continue;
    p.hitSet.add(e);
    damageEnemy(e, w, (e.x - p.x) / (d || 1), (e.y - p.y) / (d || 1), true);
  }
}

function checkSpearHits(p, w) {
  const ext = spearExtension(p, w);
  if (ext < 0.3) return;
  const { tip } = spearGeometry(w, ext);
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  const ox = p.x - sin * SPEAR_SIDE, oy = p.y + cos * SPEAR_SIDE;
  const ax = ox + cos * 8, ay = oy + sin * 8;
  const bx = ox + cos * tip, by = oy + sin * tip;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || p.hitSet.has(e)) continue;
    if (distToSegment(e.x, e.y, ax, ay, bx, by) < e.r + w.width / 2) {
      p.hitSet.add(e);
      damageEnemy(e, w, cos, sin, true);
    }
  }
}

function fireGun(p, w) {
  // A small aim help only: the shot snaps to an enemy that is almost exactly under the aim line.
  const sure = G.counterT > 0, target = gunTarget(p, w.range, aimAssistCone() * (sure ? 4 : 1));
  if (target) p.angle = Math.atan2(target.y - p.y, target.x - p.x);
  const aimSpread = currentSpread(p, w);
  addRecoilHeat(w);
  p.recoil = 1;
  kickCamera(-Math.cos(p.angle), -Math.sin(p.angle), w.kind === 'shotgun' || w.kind === 'rail' || w.kind === 'launcher' ? 0.28 : w.kind === 'rifle' ? 0.18 : 0.05);
  flashLight(p.x + Math.cos(p.angle) * 40, p.y + Math.sin(p.angle) * 40, w.color, 2.6);
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  // Muzzle: in front of the right hand.
  const mx = p.x + cos * 34 - sin * 9, my = p.y + sin * 34 + cos * 9;
  burst(mx, my, w.color, 3, 1.3);
  R.flashes.push({ x: mx, y: my, life: 0.06, color: w.color });
  if (w.kind === 'rail') {
    const ra = p.angle + rand(-aimSpread, aimSpread) / 2;
    const rc = Math.cos(ra), rs = Math.sin(ra);
    const ex = mx + rc * w.range, ey = my + rs * w.range;
    let end = w.range;
    for (let s = 20; s < w.range; s += 20) if (blockedAt(mx + rc * s, my + rs * s, 2, true)) { end = s; break; }
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const along = (e.x - mx) * rc + (e.y - my) * rs;
      if (along < 0 || along > end) continue;
      if (distToSegment(e.x, e.y, mx, my, ex, ey) < e.r + 6) damageEnemy(e, w, rc, rs);
    }
    G.beams.push({ x1: mx, y1: my, x2: mx + rc * end, y2: my + rs * end, life: 0.18, max: 0.18, color: w.color });
    shakeCamera(5);
    sfx('rail');
    return;
  }
  const n = w.pellets || 1;
  for (let i = 0; i < n; i++) {
    const spread = w.spread || 0;
    const a = p.angle + rand(-aimSpread, aimSpread) / 2 + (n > 1 ? (i / (n - 1) - 0.5) * spread : rand(-spread, spread) / 2);
    const speed = w.speed * (n > 1 ? rand(0.9, 1.1) : 1);
    G.shots.push({ x: mx, y: my, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: w.range / w.speed, w, pierce: sure ? 9 : w.pierce || 0, hit: new Set(),
      color: w.color, kind: w.kind });
  }
  sfx(w.kind === 'shotgun' ? 'shotgun' : w.kind === 'launcher' ? 'launch' : w.kind === 'bow' ? 'swing' : 'laser');
}

function explode(x, y, radius, w, color) {
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < radius + e.r) damageEnemy(e, w, (e.x - x) / (d || 1), (e.y - y) / (d || 1));
  }
  R.rings.push({ x, y, r: 0, max: radius, life: 0.4, color });
  burst(x, y, color, 26, 0.6);
  burst(x, y, '#ffffff', 8, 0.6);
  R.flashes.push({ x, y, life: 0.12, color, big: true });
  sparks(x, y, color, 34, 0.7, 0, 0, 1.5);
  scorch(x, y, radius * 0.75);
  shockwave(x, y, 0.8);
  flashLight(x, y, color, 8);
  shakeCamera(15);
  sfx('boom');
}

function updateShots(dt) {
  for (const s of G.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    const blocked = blockedAt(s.x, s.y, 3, true);
    if (blocked || s.life <= 0) {
      if (s.w.aoe) explode(s.x, s.y, s.w.aoe, s.w, s.color);
      else if (blocked) burst(s.x, s.y, s.color, 4, 1.2);
      s.life = 0;
      continue;
    }
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0 || s.hit.has(e)) continue;
      if (dist(s.x, s.y, e.x, e.y) > e.r + 7) continue;
      if (s.w.aoe) { explode(s.x, s.y, s.w.aoe, s.w, s.color); s.life = 0; break; }
      s.hit.add(e);
      const sp = Math.hypot(s.vx, s.vy) || 1;
      damageEnemy(e, s.w, s.vx / sp, s.vy / sp);
      if (s.pierce-- <= 0) { s.life = 0; break; }
    }
  }
  G.shots = G.shots.filter(s => s.life > 0);

  for (const g of G.grenades) {
    g.t -= dt;
    g.x += g.vx * dt; g.y += g.vy * dt;
    g.vh -= 18 * dt; g.h = Math.max(0.15, g.h + g.vh * dt);
    if (g.t <= 0) explode(g.x, g.y, g.aoe, { damage: g.damage, knockback: 500 }, '#ffb040');
  }
  G.grenades = G.grenades.filter(g => g.t > 0);

  for (const b of G.beams) b.life -= dt;
  G.beams = G.beams.filter(b => b.life > 0);

  const d = G.drone;
  if (d) {
    const p = G.player;
    d.t -= dt;
    d.a += dt * 1.6;
    d.x += (p.x + Math.cos(d.a) * 55 - d.x) * Math.min(1, dt * 5);
    d.y += (p.y + Math.sin(d.a) * 55 - d.y) * Math.min(1, dt * 5);
    d.shootT -= dt;
    if (d.shootT <= 0) {
      const gd = GADGETS.combat_drone;
      let best = null, bd = 420;
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dd = dist(d.x, d.y, e.x, e.y);
        if (dd < bd) { bd = dd; best = e; }
      }
      if (best) {
        d.shootT = gd.rate;
        const a = Math.atan2(best.y - d.y, best.x - d.x);
        const w = { damage: Math.round(gd.damage * gadgetPower()), knockback: 40, range: 420, speed: 900 };
        G.shots.push({ x: d.x, y: d.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, life: 0.5, w, pierce: 0, hit: new Set(), color: '#5ff0ff', kind: 'pistol' });
        sfx('laser', 0.4);
      }
    }
    if (d.t <= 0) { burst(d.x, d.y, '#5ff0ff', 12, 1.6); G.drone = null; }
  }
}

function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player;
  if (captainSafe() || matchOn() || underWater() || p.invuln > 0 || p.dashT > 0 || G.modal || G.dialogue || G.warping || G.cine) return false;
  dmg = hurtAmount(dmg); // js/challenge.js
  if (G.kart) dmg = Math.max(1, Math.round(dmg / 2));
  if (G.shieldT > 0) {
    p.invuln = 0.25;
    sfx('parry', 0.6);
    burst(p.x, p.y, '#5ff0ff', 6, 1.2);
    return false;
  }
  p.hp -= dmg;
  p.hurtAt = G.time;
  p.invuln = challenge().invuln;
  G.breathT = G.time + dial('breath');
  const d = dist(fromX, fromY, p.x, p.y) || 1;
  p.kbx += ((p.x - fromX) / d) * 260;
  p.kby += ((p.y - fromY) / d) * 260;
  shakeCamera(12);
  kickCamera((p.x - fromX) / d, (p.y - fromY) / d, 0.35);
  stopTime(0.07);
  R.punch = 1;
  floater(p.x, p.y, `-${dmg}`, '#ff5a4a');
  sparks(p.x, p.y, '#ff6a5a', 10, 1.2, (p.x - fromX) / d, (p.y - fromY) / d, 1);
  hurtFlash();
  sfx('hurt');
  if (p.hp <= 0) playerDied();
  return true;
}

// ---------- Enemies ----------

function makeEnemy(type, zone, x, y, extra = {}) {
  const t = type.boss ? 0 : Math.max(0, zone.tier - 1);
  const nightMul = type.night ? 1.2 : 1;
  const hp = Math.max(1, Math.round(type.hp * (1 + 0.18 * t) * nightMul * dial('hp', G.prologue ? 0 : zone.tier) * (type.boss ? dial('stand', zone.tier) : 1)));
  return Object.assign({
    type, zone: zone.id, x, y, r: type.radius, hp, maxHp: hp,
    damage: Math.round(type.damage * (1 + 0.12 * t)),
    gold: type.gold * (1 + 0.1 * t) * (type.night ? ECONOMY.nightGoldBonus : 1),
    night: !!type.night,
    kbx: 0, kby: 0, atkCd: 0, atkAnim: 0, shootT: rand(0.8, 1.6), hurtT: 0,
    burnT: 0, dotDps: 0, dotColor: null, slowT: 0, stunT: 0, spawnT: 0.5,
    face: rand(0, TAU), seed: rand(0, 10), wx: x, wy: y, wanderT: 0, strafe: Math.random() < 0.5 ? 1 : -1,
    fleeT: 0, carryGold: 0, carryWeapon: null, label: type.special ? type.name : null, dead: false,
    bossT: type.boss ? 2 : 0, chargeT: 0, chargeX: 0, chargeY: 0, moveI: 0,
  }, extra);
}

function spawnEnemy(typeId, z, extra, near) {
  const pt = spawnPoint(z, near ? 200 : 380, near);
  if (!pt) return null;
  const e = makeEnemy(ENEMY_TYPES[typeId], z, pt.x, pt.y, extra);
  if (extra && extra.spawnT !== undefined) e.spawnT = extra.spawnT;
  G.enemies.push(e);
  return e;
}

function stealableWeapons() {
  return G.prog.weapons.filter(id => id !== 'scrap_spear');
}

function fleeFrom(e, p, dx, dy, d) {
  if (d < 480) return { mx: -dx / d, my: -dy / d };
  return wander(e);
}

function wander(e) {
  const z = ZONE_BY_ID[e.zone];
  if (e.wanderT <= 0 || dist(e.x, e.y, e.wx, e.wy) < 10) {
    e.wanderT = rand(2, 5);
    e.wx = clamp(e.x + rand(-200, 200), z.x0 + 40, z.x0 + ZS - 40);
    e.wy = clamp(e.y + rand(-200, 200), z.y0 + 40, z.y0 + ZS - 40);
  }
  const wd = dist(e.x, e.y, e.wx, e.wy) || 1;
  return { mx: ((e.wx - e.x) / wd) * 0.35, my: ((e.wy - e.y) / wd) * 0.35 };
}

function enemyShot(e, angle, R0, speedMul = 1) {
  const dmg = Math.round(R0.damage * (e.damage / e.type.damage)), slowShot = Math.min(1.4, tellTime());
  G.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(angle) * R0.speed * speedMul / slowShot, vy: Math.sin(angle) * R0.speed * speedMul / slowShot, damage: dmg, kind: R0.kind, color: R0.color,
    r: R0.kind === 'arrow' || R0.kind === 'laser' ? 6 : 9, life: R0.range / R0.speed * slowShot + 0.4, slow: R0.slow, poison: R0.poison, h: Math.min(2.2, 1.0 + (e.type.fly || 0)) });
}

// Bosses pick a special move every few seconds.
function updateBoss(e, dt, dx, dy, d) {
  const B = e.type.boss;
  const Rg = e.type.ranged;
  if (e.chargeT > 0 || e.buried > 0) return;
  if (!e.enraged && e.hp < e.maxHp / 2) { enrage(e); return; }
  e.bossT -= dt * (e.enraged ? 1.45 : 1);
  if (e.bossT > 0 || restNow() || e.windT > 0 || e.strikeT > 0 || e.recT > 0) return;
  e.bossT = B.every * rand(0.85, 1.15) * tellTime();
  const move = B.moves[e.moveI++ % B.moves.length];
  beginCast(e, move, Math.atan2(dy, dx));
}

// The move itself, once its warning is over (see beginCast in js/feel.js). a: the direction it committed to.
function bossMove(e, move, a) {
  const B = e.type.boss, Rg = e.type.ranged;
  e.atkAnim = 0.35;
  if (SIGNATURES[move]) { SIGNATURES[move].go(e, a); return; }
  if (move === 'volley') {
    const n = e.enraged ? 9 : 7;
    for (let i = 0; i < n; i++) enemyShot(e, a + (i / (n - 1) - 0.5) * 0.95, Rg);
    flashLight(e.x, e.y, Rg.color, 6);
    sfx('laser');
  } else if (move === 'nova') {
    for (let i = 0; i < 16; i++) enemyShot(e, (i / 16) * TAU + e.seed, Rg, 0.8);
    if (e.enraged) for (let i = 0; i < 16; i++) enemyShot(e, ((i + 0.5) / 16) * TAU + e.seed, Rg, 0.5);
    shockwave(e.x, e.y, 0.8);
    flashLight(e.x, e.y, Rg.color, 8);
    sfx('boom', 0.6);
  } else if (move === 'slam') {
    const p = G.player;
    G.telegraphs.push({ x: p.x, y: p.y, r: 120, t: tellTime(), max: tellTime(), damage: Math.round(e.damage * 1.3) });
    sfx('charge');
  } else if (move === 'charge') {
    e.chargeT = 0.8;
    e.chargeX = Math.cos(a); e.chargeY = Math.sin(a);
    e.ramHit = false;
    sfx('roar', 0.5);
  } else if (move === 'summon' && B.minion) {
    const z = ZONE_BY_ID[e.zone];
    for (let i = G.enemies.filter(q => !q.dead && q.type.id === B.minion).length; i < Math.min(3, 1 + dangerHere() / 2 | 0, dial('slots') + 1); i++) spawnEnemy(B.minion, z, {}, { x: e.x, y: e.y });
    burst(e.x, e.y, e.type.color, 20, 2);
  } else if (move === 'blink') {
    burst(e.x, e.y, '#c04aff', 20, 1.5);
    const p = G.player;
    const ang = rand(0, TAU);
    const z = ZONE_BY_ID[e.zone];
    e.x = clamp(p.x + Math.cos(ang) * 230, z.x0 + 60, z.x0 + ZS - 60);
    e.y = clamp(p.y + Math.sin(ang) * 230, z.y0 + 60, z.y0 + ZS - 60);
    burst(e.x, e.y, '#c04aff', 20, 1.5);
    sfx('warp', 0.4);
  }
}

function updateTelegraphs(dt) {
  const p = G.player;
  for (const t of G.telegraphs) {
    t.t -= dt;
    if (t.owner) { if (t.owner.dead) t.t = 0; continue; } // drawn only: the boss does the damage
    if (t.from && t.from.dead) { t.t = 0; continue; }
    if (t.fall && t.t > 0 && t.t < 0.95) { R.flashes.push({ x: t.x, y: t.y, life: 0.02, color: '#ff9a4a', h: 0.5 + t.t * 24, size: 3.2 }); sparks(t.x, t.y, '#ff8a3a', 2, 0.5 + t.t * 24, 0, 0, 0.5); }
    if (t.t <= 0) {
      if (G.time - (p.dashAt ?? -9) < 0.32 && dist(p.dashFx, p.dashFy, t.x, t.y) < t.r) perfectDodge();
      if (dist(p.x, p.y, t.x, t.y) < t.r + p.r * 0.6) hurtPlayer(t.damage, t.x, t.y);
      if (t.look) { eruptFx(t); continue; }
      R.rings.push({ x: t.x, y: t.y, r: 0, max: t.r, life: 0.3, color: '#ff6a3a' });
      burst(t.x, t.y, '#b8a890', 24, 0.3);
      sparks(t.x, t.y, '#ff9a5a', 34, 0.4, 0, 0, 1.6);
      scorch(t.x, t.y, t.r * 0.9);
      shockwave(t.x, t.y, 0.9);
      flashLight(t.x, t.y, '#ff8a4a', 7);
      shakeCamera(17);
      sfx('thump');
      sfx('boom');
    }
  }
  G.telegraphs = G.telegraphs.filter(t => t.t > 0);
}

function updateEnemy(e, dt) {
  const t = e.type;
  const p = G.player;
  const z = ZONE_BY_ID[e.zone];
  e.hurtT -= dt;
  e.atkCd -= dt;
  e.atkAnim -= dt;
  e.wanderT -= dt;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  e.bow = Math.max(0, (e.bow || 0) - dt * 1.5);
  if (mtNaps(e) || underWater()) { e.aware = false; e.windT = 0; return; } // everybody watches the football, and nobody follows you under water
  if (t.id === 'dragonling' && dragonCalms(e)) { e.aware = false; e.windT = 0; e.bow = Math.min(1, e.bow + dt * 3.2); e.angle = Math.atan2(DG.z * PX - e.y, DG.x * PX - e.x); return; } // family

  if (e.burnT > 0) {
    e.burnT -= dt;
    e.hp -= e.dotDps * dt; FR.by[e.dotBy || 'hero'] += Math.min(e.dotDps * dt, e.hp + e.dotDps * dt);
    if (e.hp <= 0) { killEnemy(e); return; }
  }
  if (e.road && roadMind(e, dt)) return; // on Kesh: carts, jumpers and thieves of water (js/raiders.js)
  let speed = t.speed * dial('speed');
  if (e.slowT > 0) { e.slowT -= dt; speed *= 0.5; }
  if (!t.fly) { e.depth = waterDepthAt(e.x, e.y, z); speed *= 1 - 0.5 * Math.min(1, e.depth / SWIM_DEPTH); }

  const dx = p.x - e.x, dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const playerHere = zoneAt(p.x, p.y) === z;
  let move = { mx: 0, my: 0 };
  const hunting = e.pack ? !!e.aware : (playerHere || e.storyBoss) && d < (e.raider ? 2000 : t.aggro);

  let busy = null;
  if (e.stunT > 0) {
    e.stunT -= dt;
    e.windT = 0;
  } else if (e.pack && !noticePlayer(e, dt, dx, dy, d)) {
    move = idleLife(e, dt);
  } else if (updateCast(e, dt) || (busy = enemyStrike(e, dt, dx, dy, d))) {
    if (busy) move = busy;
  } else if (e.chargeT > 0) {
    e.chargeT -= dt;
    if (e.chargeT <= 0) e.recT = RESTS.charge;
    // The charge runs you over unless you roll out of its lane.
    if (!e.ramHit && d < e.r + p.r + 12) {
      e.ramHit = true;
      if (G.time - (p.dashAt ?? -9) < 0.32) perfectDodge();
      else hurtPlayer(Math.round(e.damage * 1.3), e.x, e.y);
    }
    move = { mx: e.chargeX * 3.2, my: e.chargeY * 3.2 };
    if (Math.random() < 0.5) puff(e.x, e.y, '#bbbbbb', 0.3);
  } else if (e.carryWeapon) {
    move = playerHere ? fleeFrom(e, p, dx, dy, d) : wander(e);
  } else if (e.fleeT > 0) {
    e.fleeT -= dt;
    move = fleeFrom(e, p, dx, dy, d);
    speed *= 1.1;
    if (e.fleeT <= 0) {
      if (d > 260 || !playerHere) {
        e.dead = true;
        burst(e.x, e.y, '#444444', 10);
        toast(`The ${t.name.toLowerCase()} escaped with ${e.carryGold} credits!`, '#ff8a7a');
        return;
      }
      e.fleeT = 2;
    }
  } else if (hunting && !(e.buried > 0)) {
    if (e.pack && (!e.los || (e.gap && !t.ranged && !t.boss && e.crumb))) { // round the corner, along your footsteps
      const c = e.crumb || p, cd = dist(c.x, c.y, e.x, e.y) || 1;
      move = cd > 20 ? { mx: (c.x - e.x) / cd, my: (c.y - e.y) / cd } : move;
      if (cd <= 40) { const i = G.crumbs.indexOf(c); if (i >= 0 && G.crumbs[i + 1]) e.crumb = G.crumbs[i + 1]; }
    } else if (t.boss) {
      updateBoss(e, dt, dx, dy, d);
      move = d > e.r + p.r ? { mx: dx / d, my: dy / d } : move;
    } else if (t.ranged && !e.disarmed) {
      const Rg = t.ranged;
      if (d > Rg.range * 0.85) move = { mx: dx / d, my: dy / d };
      else if (d < Rg.range * 0.5) move = { mx: -dx / d, my: -dy / d };
      else move = { mx: (-dy / d) * e.strafe * 0.6, my: (dx / d) * e.strafe * 0.6 };
      e.shootT -= dt;
      const aimT = 0.38 * tellTime();
      if (e.shootT < aimT && !e.aimed && (d >= Rg.range || !turnFree())) e.shootT = aimT; // waits for its turn
      if (e.shootT < aimT && d < Rg.range && !e.aimed) {
        e.aimAt = G.time;
        e.aimed = true; // a glint at the muzzle before every shot
        R.flashes.push({ x: e.x + Math.cos(e.face) * 14, y: e.y + Math.sin(e.face) * 14, life: aimT, color: Rg.color, h: Math.min(2.2, 1.0 + (t.fly || 0)), follow: e, size: 1.1 });
      }
      if (e.shootT <= 0 && d < Rg.range) {
        e.aimed = false;
        e.shootT = Rg.cooldown * rand(0.8, 1.2) * tellTime();
        e.atkAnim = 0.25;
        enemyShot(e, Math.atan2(dy, dx), Rg);
        if (d < 700) sfx(Rg.kind === 'arrow' ? 'swing' : 'elaser', 0.35);
      }
    } else {
      move = { mx: dx / d, my: dy / d };
      // Against a gun, enemies zigzag as they charge, so you have to track them.
      if (isRanged(currentWeapon()) && d > 140 && !t.fly) {
        e.zig = e.zig ?? Math.random() * 10;
        const side = Math.sin(G.time * 2.4 + e.zig) * 0.75;
        const nx = dx / d - (dy / d) * side, ny = dy / d + (dx / d) * side;
        const nl = Math.hypot(nx, ny);
        move = { mx: nx / nl, my: ny / nl };
      }
    }
  } else if (e.raid) {
    const sd = dist(e.x, e.y, z.cx, z.cy + 120) || 1;
    if (sd > 120) move = { mx: (z.cx - e.x) / sd, my: (z.cy + 120 - e.y) / sd };
  } else {
    move = wander(e);
  }

  if (move.mx || move.my) e.face = lerpAngle(e.face, Math.atan2(move.my, move.mx), 1 - Math.pow(0.001, dt));
  if (hunting && (!e.pack || e.los) && !e.fleeT && !e.carryWeapon && !(e.chargeT > 0) && !(e.windT > 0) && !(e.strikeT > 0) && !(e.recT > 0) && !(e.stagT > 0) && !e.cast) e.face = lerpAngle(e.face, Math.atan2(dy, dx), 1 - Math.pow(0.0005, dt));
  const ex = e.x, ey = e.y;
  e.x += (move.mx * speed + e.kbx) * dt;
  e.y += (move.my * speed + e.kby) * dt;
  // Nobody can fight in deep water, so walkers follow the shore instead of swimming after you.
  if (!t.fly && !t.boss && e.depth > 0.4) {
    const dn = waterDepthAt(e.x, e.y, z);
    if (dn > SWIM_DEPTH * 0.85 && dn >= e.depth) {
      const s = e.shore || (e.shore = Math.random() < 0.5 ? 1 : -1);
      e.x = ex - move.my * speed * s * dt; e.y = ey + move.mx * speed * s * dt;
      if (waterDepthAt(e.x, e.y, z) > e.depth) { e.x = ex; e.y = ey; e.shore = -s; }
    }
  }
  const damp = Math.pow(0.002, dt);
  e.kbx *= damp; e.kby *= damp;
  if (!t.fly) resolveCollision(e); else keepOnLand(e);
}

function stealGold(e) {
  const prog = G.prog;
  const z = ZONE_BY_ID[e.zone];
  let amount = Math.round(e.type.stealAmount * (1 + 0.15 * z.tier));
  if (prog.purse) amount = Math.round(amount / 2);
  amount = Math.min(prog.gold, amount);
  if (amount <= 0) return;
  prog.gold -= amount;
  e.carryGold = amount;
  e.fleeT = 8;
  sfx('coin', 0.8); creditsShown(4); // the number at the bar counts down
  toast(`A ${e.type.name.toLowerCase()} stole ${amount} credits! Catch them before they escape!`, '#ff8a7a');
}

function stealWeapon(e) {
  const prog = G.prog;
  const list = stealableWeapons();
  if (!list.length) return;
  const id = pick(list);
  prog.weapons.splice(prog.weapons.indexOf(id), 1);
  prog.hotbar = prog.hotbar.filter(x => x !== id);
  if (prog.equipped === id) prog.equipped = prog.weapons[prog.weapons.length - 1];
  e.carryWeapon = id;
  const entry = { zone: e.zone, weapon: id };
  prog.thieves.push(entry);
  e.thiefEntry = entry;
  banner(`Your ${WEAPONS[id].name} was stolen!`, `Hunt down the Infiltrator in ${ZONE_BY_ID[e.zone].name}. They are marked on your map.`);
  saveGame();
}

function separateEnemies() {
  const list = G.enemies.filter(e => !e.cart && !e.on && !e.hook && !e.over); // riders sit where their cart is
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        const ma = a.type.mass, mb = b.type.mass;
        a.x -= (dx / d) * push * (2 * mb / (ma + mb)); a.y -= (dy / d) * push * (2 * mb / (ma + mb));
        b.x += (dx / d) * push * (2 * ma / (ma + mb)); b.y += (dy / d) * push * (2 * ma / (ma + mb));
      }
    }
  }
}

function damageEnemy(e, w, dirX, dirY, melee = false) {
  if (e.dead || e.invuln || (G.cine && !G.cine.title)) return;
  const counter = G.counterT > 0 && !w.riposte && w.id !== 'deflect' && !!WEAPONS[w.id] && (melee || w.cls === 'hammer' || isRanged(w));
  if (counter) G.counterT = 0;
  const sneak = Math.max(sneakBonus(e), e.stunT > 0 && e.stunBy === 'zap' && !e.type.boss ? e.elite ? 2 : 3 : 1), crit = counter || sneak > 1 || Math.random() < 0.1;
  const night = isNight();
  const bonus = 1 + (w.dayBonus && !night ? w.dayBonus : 0) + (w.nightBonus && night ? w.nightBonus : 0);
  const own = w.grabbedFrom && w.grabbedFrom === e.type.id ? 1.5 : 1; // their own weapon hurts them more
  const dmg = Math.round(w.damage * bonus * own * (sneak > 1 ? sneak : crit ? 2 : 1) * bladeSkill(e, w, counter) * rand(0.9, 1.1));
  e.hp -= dmg; heroStruck(e, dmg);
  e.hurtT = 0.07;
  const kb = (e.type.boss ? 0.25 : 1) * (onRoad() ? 2.1 : 1); // on the convoy everything flies further
  e.kbx += (dirX * (w.knockback || 0) * kb) / e.type.mass;
  e.kby += (dirY * (w.knockback || 0) * kb) / e.type.mass;
  if (G.kilnT > 0 && !w.burn && !w.poison && w.id !== 'kiln') { e.burnT = 3; e.dotDps = 10; e.dotColor = '#ff8a2a'; e.dotBy = 'hero'; } // the dragon has just been here
  if (w.burn || w.poison) { e.burnT = 3; e.dotDps = w.burn || w.poison; e.dotBy = 'hero'; e.dotColor = w.burn ? '#ff8a2a' : '#7dff4a'; }
  if (w.slow) e.slowT = w.slow;
  if (w.stun && !e.type.boss) e.stunT = w.stun;
  if (w.lifesteal) G.player.hp = Math.min(maxHp(), G.player.hp + dmg * w.lifesteal);
  floater(e.x, e.y, `${dmg}`, crit ? '#ffd54a' : w.finisher ? '#bff4ff' : '#ffffff', 1.8 + (e.type.fly || 0), crit ? 'crit' : w.finisher ? 'big' : 'hit');
  staggerEnemy(e, w, crit, melee);
  impactFeedback(e, w, dirX, dirY, crit, melee, e.hp <= 0);
  if (e.hp <= 0) killEnemy(e, dirX, dirY);
  if (counter) riposte(e, w);
}

function dropGold(x, y, gold) {
  const coins = Math.min(6, gold);
  for (let i = 0; i < coins; i++) {
    const value = Math.floor(gold / (coins - i));
    gold -= value;
    dropPickup('coin', x, y, value);
  }
}

function killEnemy(e, dirX = 0, dirY = 0) {
  if (e.dead) return;
  if (e.yields) { e.yields(e); return; } // beaten, not destroyed (js/ballroom.js)
  killFeedback(e, dirX, dirY);
  e.dead = true;
  const prog = G.prog;
  const z = ZONE_BY_ID[e.zone];
  prog.kills++;
  burst(e.x, e.y, e.type.color, e.type.boss ? 60 : 18, 1 + (e.type.fly || 0));
  if (e.type.robot) burst(e.x, e.y, '#ffb040', 10, 1);
  if (e.type.boss) { shakeCamera(20); sfx('boom'); R.rings.push({ x: e.x, y: e.y, r: 0, max: 220, life: 0.6, color: e.type.color }); }
  sfx('kill', 0.6);

  dropGold(e.x, e.y, Math.max(1, Math.round(e.gold * rand(0.8, 1.25))));
  if (e.carryGold) {
    dropGold(e.x, e.y, e.carryGold);
    toast(`You caught the thief! ${e.carryGold} credits recovered.`, '#6bff8a');
  }
  if (e.carryWeapon) {
    dropPickup('weapon', e.x, e.y, 0, e.carryWeapon);
    prog.thieves = prog.thieves.filter(t => t !== e.thiefEntry);
    banner('Infiltrator defeated!', `Pick up your ${WEAPONS[e.carryWeapon].name}`);
    saveGame();
  }
  if (Math.random() < kitChance()) dropPickup('potion', e.x, e.y);
  if (Math.random() < ECONOMY.weaponDropChance) {
    const choices = Object.values(WEAPONS).filter(w => w.tier > 0 && w.tier <= z.tier && !w.space && !prog.weapons.includes(w.id) && !G.pickups.some(pk => pk.weapon === w.id));
    if (choices.length) dropPickup('weapon', e.x, e.y, 0, pick(choices).id);
  }
  if (e.warlord) raidDefended();
  friendsAtKill(e);
  if (!e.disarmed) maybeDropEnemyWeapon(e);
  storyOnKill(e);

  checkMilestones();
}

function checkMilestones() {
  const prog = G.prog;
  const next = ECONOMY.killMilestones[prog.milestonesClaimed];
  if (!next || prog.kills < next) return;
  prog.milestonesClaimed++;
  const p = G.player;
  const unowned = Object.values(WEAPONS)
    .filter(w => !w.space && !prog.weapons.includes(w.id) && !G.pickups.some(pk => pk.weapon === w.id) && !prog.thieves.some(t => t.weapon === w.id))
    .sort((a, b) => a.tier - b.tier || a.price - b.price);
  if (unowned.length) {
    dropPickup('weapon', p.x + Math.cos(p.angle) * 50, p.y + Math.sin(p.angle) * 50, 0, unowned[0].id, true);
    toast('A new weapon lies in front of you. Walk over it to take it.');
  } else {
    const bonus = 100 * prog.milestonesClaimed;
    prog.gold += bonus;
    toast(`+${bonus} credits`);
  }
}

function conquerZone(z) {
  const prog = G.prog;
  prog.owned[z.id] = true;
  const bonus = z.tier * ECONOMY.conquestBonusPerTier;
  prog.gold += bonus;
  banner(`${z.name} secured!`, `+${bonus} credits · Terminal unlocked: ${z.shop.name}`);
  toast(`${z.name} now earns you ${z.tier * ECONOMY.incomePerTier} credits every ${ECONOMY.incomeInterval}s. Defend it from raids!`, '#ffd54a');
  shakeCamera(12);
  sfx('quest');
  saveGame();
  if (ZONES.every(zz => zz.closed || prog.owned[zz.id]) && !prog.allSectors) {
    prog.allSectors = true;
    saveGame();
    setTimeout(() => banner('Every sector is yours!', `${prog.kills} kills across six worlds`), 1500);
  }
}

// ---------- Raids ----------

function updateRaids(dt) {
  if (G.raid) {
    G.raid.timeLeft -= dt;
    if (G.raid.timeLeft <= 0) raidLost();
    return;
  }
  if (PLANETS.indexOf(G.planet) < challenge().raids || onRoad()) return; // no plundering on the first worlds
  G.raidT -= dt;
  if (G.raidT > 0) return;
  G.raidT = rand(RAIDS.minInterval, RAIDS.maxInterval);
  const lands = peacefulWorld() ? [] : G.zones.filter(z => G.prog.owned[z.id] && !z.outpost);
  if (!lands.length) return;
  const z = pick(lands);
  G.raid = { zone: z, timeLeft: RAIDS.defendTime, name: pick(WARLORD_NAMES), warlord: null, warlordHp: null };
  banner(`⚔️ ${G.raid.name} is raiding ${z.name}!`, `Defeat the warlord within ${RAIDS.defendTime}s or they plunder it`);
  sfx('boss');
}

function spawnRaiders(z) {
  const raid = G.raid;
  const near = { x: z.cx, y: z.cy + 150 };
  if (!raid.warlord || !G.enemies.includes(raid.warlord)) {
    const tier = Math.max(2, z.tier);
    const e = spawnEnemy('warlord', { ...z, tier }, { raid: true, warlord: true, label: raid.name, labelColor: '#ff6a5a', zone: z.id }, near);
    if (e) {
      if (raid.warlordHp) e.hp = raid.warlordHp;
      raid.warlord = e;
    }
  } else {
    raid.warlordHp = raid.warlord.hp;
  }
  const soldiers = G.enemies.filter(e => e.raid && !e.warlord).length;
  if (soldiers < RAIDS.soldiers) spawnEnemy('raider', { ...z, tier: Math.max(2, z.tier) }, { raid: true, zone: z.id }, near);
}

function endRaidEnemies() {
  for (const e of G.enemies) if (e.raid && !e.dead) { e.dead = true; burst(e.x, e.y, '#888888', 10); }
}

function raidDefended() {
  const raid = G.raid;
  if (!raid) return;
  const z = raid.zone;
  const bonus = 60 * Math.max(2, z.tier);
  G.prog.gold += bonus;
  endRaidEnemies();
  G.raid = null;
  banner(`${z.name} defended!`, `${raid.name} is defeated. +${bonus} credits`);
  saveGame();
}

function raidLost() {
  const raid = G.raid;
  const z = raid.zone;
  const lost = Math.min(G.prog.gold, 40 * Math.max(2, z.tier));
  G.prog.gold -= lost;
  endRaidEnemies();
  G.raid = null;
  banner(`${z.name} was plundered`, `${raid.name} got away with ${lost} credits`);
  saveGame();
}

// ---------- Enemy projectiles, pickups, income ----------

function updateProjectiles(dt) {
  const p = G.player;
  for (const pr of G.projectiles) {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    const z = zoneAt(pr.x, pr.y);
    if (blockedAt(pr.x, pr.y, 1, true)) { pr.life = 0; burst(pr.x, pr.y, pr.color, 4, pr.h || 1); continue; }
    if (G.prog.owned[z.id] && !(G.raid && G.raid.zone === z) && !G.prologue) { pr.life = 0; continue; }
    if (dist(pr.x, pr.y, p.x, p.y) < p.r + pr.r) {
      pr.life = 0;
      if (hurtPlayer(pr.damage, pr.x - pr.vx * 0.1, pr.y - pr.vy * 0.1)) {
        if (pr.slow) p.slowT = pr.slow;
        if (pr.poison) { p.dotT = 3; p.dotDps = pr.poison * dial('damage'); }
      }
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0);
}

function dropPickup(kind, x, y, value = 0, weapon = null, still = false) {
  const a = rand(0, TAU), s = still ? 0 : rand(60, 160);
  G.pickups.push({ kind, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, value, weapon, t: 0 });
}

function updatePickups(dt) {
  const p = G.player;
  const prog = G.prog;
  const damp = Math.pow(0.02, dt);
  for (const pk of G.pickups) {
    pk.t += dt;
    pk.x += pk.vx * dt; pk.y += pk.vy * dt;
    pk.vx *= damp; pk.vy *= damp;
    if (pk.kind !== 'weapon' && pk.t > 0.35 && !pk.safe) { // never leave loot where nobody can walk
      pk.safe = true;
      for (let i = 0; i < 24 && (!walkable(pk.x, pk.y, 20) || blockedAt(pk.x, pk.y, 16)); i++) { const d = dist(pk.x, pk.y, p.x, p.y) || 1; pk.x += (p.x - pk.x) / d * 16; pk.y += (p.y - pk.y) / d * 16; }
    }
    if (pk.t < 0.35) continue;
    const d = dist(pk.x, pk.y, p.x, p.y);
    const pull = 120;
    if (d < pull && pk.kind !== 'weapon' && pk.kind !== 'grab') {
      const sp = pull > 120 ? 900 : 420;
      pk.x += ((p.x - pk.x) / d) * sp * dt;
      pk.y += ((p.y - pk.y) / d) * sp * dt;
    }
    if (pk.kind === 'grab' && pk.t > 20) { pk.taken = true; continue; }
    if (d < p.r + 14) {
      if (pk.kind === 'grab' && G.kart) continue;
      pk.taken = true;
      if (pk.kind === 'coin') {
        const value = pk.value;
        prog.gold += value;
        sfx('coin', 0.5);
      } else if (pk.kind === 'potion') {
        if (prog.potions < ECONOMY.maxPotions) { prog.potions++; toast('Found a medkit!', '#6bff8a'); sfx('pickup'); }
        else { prog.gold += 10; sfx('coin', 0.5); }
      } else if (pk.kind === 'weapon') {
        if (!grantWeapon(pk.weapon)) prog.gold += WEAPONS[pk.weapon].tier * 30;
      } else if (pk.kind === 'quest') {
        storyOnPickupItem();
      } else if (pk.kind === 'grab') {
        if (G.grabbed) dropGrabbed();
        G.grabbed = pk.grab;
        p.atkT = -1;
        toast(`✋ Picked up the ${pk.grab.w.name} (${pk.grab.uses} hits). ${K('g')} throws it.`, '#ffb040');
        sfx('grab');
      }
    }
    if (pk.kind === 'coin' && pk.t > 40) pk.taken = true;
  }
  G.pickups = G.pickups.filter(pk => !pk.taken);
}

function landIncome() {
  return ZONES.reduce((sum, z) => sum + (G.prog.owned[z.id] ? z.tier * ECONOMY.incomePerTier : 0), 0);
}

function updateIncome(dt) {
  G.incomeT += dt;
  if (G.incomeT < ECONOMY.incomeInterval) return;
  G.incomeT = 0;
  const income = landIncome();
  if (income > 0) {
    G.prog.gold += income;
    toast(`+${income} credits from your sectors`, '#ffd54a');
  }
}

// ---------- Sectors and interaction ----------

function updateZoneTracking() {
  const p = G.player;
  const z = zoneAt(p.x, p.y);
  if (z !== G.currentZone) {
    G.currentZone = z;
    if (G.prologue || onRoad() || G.enemies.some(e => e.storyBoss && !e.dead)) { /* the opening and the big fights have their own titles */ }
    else placeName(z.name, zoneSay(z)); // four seconds, then gone (js/ui.js)
  }
  G.nearShop = null;
  G.nearLockedShop = null;
  for (const zz of G.zones) {
    if (dist(p.x, p.y, zz.cx, zz.cy) < 120 && (zz.outpost ? !onRoad() || p.deck === 1 : !onRoad())) {
      if (G.prog.owned[zz.id]) G.nearShop = zz; else G.nearLockedShop = zz;
    }
  }
  G.nearNpc = null;
  for (const n of npcsHere()) {
    const np = npcPos(n);
    if (dist(p.x, p.y, np.x, np.y) < 85) G.nearNpc = n;
  }
  const ship = shipPos();
  G.nearShip = !padEmpty() && dist(p.x, p.y, ship.x, ship.y) < (onRoad() && !convoyStands() ? 78 : G.planet.id === 'verdant' ? 330 : 215) && !(onRoad() && (p.over || LR.come > 0));
  const owed = talkOwed(); if (owed) { const np = npcPos(owed), d = dist(p.x, p.y, np.x, np.y); if (d < 125 || d < 200 && (G.nearShop || G.nearLockedShop || G.nearShip)) G.nearNpc = owed; } // while the task is a talk with somebody, E beside them is that talk, not their shop, not the ship behind them, not whoever stands there too
  if (G.nearNpc && G.nearNpc !== owed && handsOwed()) G.nearNpc = null; // and where the task has something to do with E, the thing is meant and not who stands beside it
  if (G.nearNpc && G.nearShip) { const q = currentStep(); if (q.type === 'travel' && q.planet !== G.planet.id) G.nearNpc = null; } // the way goes on by ship: beside it E is the ship, whoever stands there too
  const gp = garagePos();
  G.nearGarage = !G.kart && !onRoad() && dist(p.x, p.y, gp.x, gp.y) < 90;
  G.nearPoint = nearActivation();
  updatePlaces();
  const wp = G.waypoint && ZONE_BY_ID[G.waypoint.zone];
  if (wp && wp.planet === G.planet.id && dist(p.x, p.y, wp.cx, wp.cy) < 140) {
    G.waypoint = null;
    toast(`You reached ${wp.shop.name}`, '#ffd54a');
  }
}

// Where the gold "find a shop" marker points on the current planet.
function waypointTarget() {
  const wp = G.waypoint && ZONE_BY_ID[G.waypoint.zone];
  if (!wp) return null;
  if (wp.planet !== G.planet.id) {
    const ship = shipPos();
    return { x: ship.x, y: ship.y, label: `Fly to ${PLANET_BY_ID[wp.planet].name} (${wp.shop.name})` };
  }
  return { x: wp.cx, y: wp.cy, label: wp.shop.name };
}

// ---------- Main loop ----------

function update(dt) {
  G.time += dt;
  G.dialogueGrace = (G.dialogueGrace || 0) - dt;
  G.bossCd = Math.max(0, G.bossCd - dt);
  const edt = dt * enemyTime(); // enemies and their shots crawl after a perfect dodge
  updateDayNight(dt);
  updateFeel(dt);
  updatePlayer(dt);
  updateZoneTracking();
  stepCity(dt); stepAnomaly(dt); stepKiln(dt); stepGoodbye(dt); stepChapter(dt); stepBuddy(dt); stepEvening(dt); stepGate(); stepEnding(); stepWalk(dt); stepPage(dt); stepFriends(dt); stepDragon(dt); stepCompany(dt); DG.lure = null; stepMatch(dt); stepDive(dt); stepCars(dt); stepConvoy(dt);
  if (LAND.layout.city) stepEarth(dt); // js/earthlink.js
  updatePrologue(dt);
  storyUpdate(dt); stepGuide(dt);
  {
    updateRaids(dt);
    updateSpawning(dt);
    for (const e of G.enemies) if (!e.dead) updateEnemy(e, edt);
    separateEnemies();
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  updateShots(dt);
  updateStones(dt);
  {
    updateTelegraphs(edt);
    updateProjectiles(edt);
    updateHazards(edt);
  }
  updatePickups(dt);
  updateIncome(dt);
  G.prog.playTime = (G.prog.playTime || 0) + dt;
  G.saveT += dt;
  if (G.saveT > 15) { G.saveT = 0; saveGame(); }
}

let lastFrame = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0);
  lastFrame = ts;
  stepSpeedTest(ts); watchSpeed(ts);
  R.realDt = dt;
  releaseMouse();
  if (G.title || G.flight || G.cine || !G.running || G.paused) sculptNext(7); else if (BODY_QUEUE.length) sculptNext(3);
  if (G.title) {
    renderTitle(dt);
    updateMusic(dt); updateNature(dt);
  } else if (G.running && G.flight) {
    if (!G.paused) updateFlight(dt);
    renderFlight();
    updatePauseButton();
    updateMusic(dt); updateNature(dt);
  } else if (G.running) {
    const frozen = G.paused || G.dialogue || G.warping;
    let bad = null;
    if (!frozen) try {
      // Hit-stop: freeze the action for a few frames on strong hits.
      if (G.cine && G.cine.hold) { updateCine(dt); holdScene(dt); }
      else if (G.hitStop > 0) G.hitStop -= dt;
      else update(gameDt(dt));
    } catch (e) { bad = e; }
    try {
      viewTrail(); render3d(frozen ? 0 : gameScale(dt));
      updateHud();
      updateMusic(dt); updateNature(dt);
    } finally { if (bad) throw bad; } // an error in the rules: the world is drawn all the same, then nextPicture hears of it
  }
  stepCaptain(); keysSeen(); sptWorked();
}
// The loop itself. The next picture is asked for first, whatever happens in this one: an error is a stumble and never the end of the game.
// Nothing is hidden: the error goes on to the browser (window.onerror, the console, the tests). Only when the same one comes in every picture does it fall silent after 20 times, or the console would fill the memory. STUMBLE counts on.
const STUMBLE = { n: 0, kinds: new Map(), fell: false, x: 0, y: 0 };
function nextPicture(ts) {
  requestAnimationFrame(nextPicture); const p = G.player;
  try {
    if (STUMBLE.fell) { STUMBLE.fell = false; standUp(); }
    window.frame(ts); /* js/giveback.js and js/light.js have put themselves round it */ if (p && G.running && Number.isFinite(p.x + p.y)) { STUMBLE.x = p.x; STUMBLE.y = p.y; STUMBLE.world = G.planet; }
  } catch (e) {
    STUMBLE.fell = true; STUMBLE.n++; const k = `${e && e.message} ${(e && e.stack || '').split('\n').find(l => /:\d+:\d+/.test(l)) || ''}`.slice(0, 300), key = STUMBLE.kinds.size < 40 || STUMBLE.kinds.has(k) ? k : 'other', n = (STUMBLE.kinds.get(key) || 0) + 1; STUMBLE.kinds.set(key, n);
    if (n <= 20) throw e;
  }
}
function standUp() { // what half a picture leaves behind
  const r = R.renderer, p = G.player; if (r) { r.setRenderTarget(null); r.autoClear = true; r.shadowMap.autoUpdate = false; } if (typeof LIGHT !== 'undefined') LIGHT.drawing = false;
  if (!(G.hitStop >= 0)) G.hitStop = 0; input.fresh.clear(); // a key counts once, also when nobody got as far as crossing it off
  if (p && !Number.isFinite(p.x + p.y) && STUMBLE.world === G.planet) { p.x = STUMBLE.x; p.y = STUMBLE.y; p.vx = p.vy = p.kbx = p.kby = 0; } // a place that is no number would stay so for ever, and get into the saved game
}
