// Avatar creation screen with a rotatable 3D preview.

// `old`: what comes from older times. It stays to be had, but it stands last, under a line that says so: a hero is somebody of today until the player wants otherwise.
const AVATAR_OPTIONS = [
  { field: 'skin', label: 'Skin', type: 'swatch', values: ['#efd0ba', '#e4bfa2', '#d6a886', '#c5936f', '#b57f5a', '#9b6a49', '#845538', '#6c452e', '#5b3a26', '#4c301f', '#40281a', '#362115'] },
  { field: 'figure', label: 'Figure', type: 'choice', values: [['man', 'Man'], ['woman', 'Woman']] },
  { field: 'face', label: 'Face', type: 'choice', values: [['a', '1'], ['b', '2'], ['c', '3'], ['d', '4'], ['e', '5'], ['f', '6']] },
  { field: 'body', label: 'Body', type: 'choice', values: [['slim', 'Slim'], ['normal', 'Normal'], ['strong', 'Strong']] },
  { field: 'hair', label: 'Hair style', type: 'choice', values: [['short', 'Short'], ['long', 'Long'], ['spiky', 'Tousled'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['mohawk', 'Mohawk'], ['braids', 'Braids'], ['quiff', 'Quiff'], ['side', 'Side sweep'], ['curly', 'Curly'], ['afro', 'Afro'], ['dreads', 'Dreadlocks'], ['bob', 'Bob'], ['topknot', 'Topknot'], ['slick', 'Combed back'], ['crop', 'Cropped'], ['bald', 'Bald']] },
  { field: 'hairColor', label: 'Hair colour', type: 'swatch', values: ['#17130f', '#33241a', '#4c3423', '#6e4d31', '#9a7850', '#bfa273', '#5e2d1b', '#86482a', '#86817a', '#d2ccc0'] },
  { field: 'eyes', label: 'Eyes', type: 'swatch', values: ['#2b1c12', '#5b3d22', '#7a6238', '#56704e', '#4f7490', '#7d858a'] },
  { field: 'beard', label: 'Beard', type: 'choice', values: [['none', 'None'], ['stubble', 'Stubble'], ['short', 'Short'], ['long', 'Long']] },
  { field: 'headgear', label: 'Headgear', type: 'choice', old: ['hood', 'brim', 'helmet', 'viking', 'crown'], values: [['none', 'None'], ['cap', 'Cap'], ['capback', 'Cap backwards'], ['beanie', 'Beanie'], ['headband', 'Headband'], ['bandana', 'Bandana'], ['visor', 'Visor'], ['spacehelm', 'Space helmet'], ['hood', 'Hood'], ['brim', 'Brimmed hat'], ['helmet', 'Helmet'], ['viking', 'Viking'], ['crown', 'Crown']] },
  { field: 'suit', label: 'Suit', type: 'choice', old: ['coat', 'armor'], values: [['hoodie', 'Hoodie'], ['track', 'Tracksuit'], ['puffer', 'Puffer'], ['jacket', 'Colonist jacket'], ['worker', 'Worker'], ['parka', 'Parka'], ['coat', 'Long coat'], ['armor', 'Armored']] },
  { field: 'shoes', label: 'Shoes', type: 'choice', values: [['sneakers', 'Sneakers'], ['boots', 'Boots']] },
  { field: 'shoeColor', label: 'Sneakers', type: 'swatch', values: ['#b9b4a6', '#34373c', '#4b6672', '#6d3a33', '#5c6449', '#716682'] },
  { field: 'outfit', label: 'Shirt', type: 'swatch', values: ['#4a5d74', '#7c3d35', '#566548', '#574c62', '#94713f', '#35353a', '#bfb7a6', '#466668', '#6b5540'] },
  { field: 'pants', label: 'Trousers', type: 'swatch', values: ['#41372c', '#343d4c', '#4a4a48', '#5f4a34', '#3f4a38', '#a99d86'] },
  { field: 'accent', label: 'Small lights', type: 'swatch', values: ['none', '#8fd4dc', '#d86a72', '#9cc684', '#d9b863', '#a78fd0', '#d98f5c'] },
  { field: 'cape', label: 'Cape', type: 'swatch', none: 'No cape', values: ['none', '#6b2b2d', '#2f3e58', '#3e5039', '#45364f', '#8f7140'] },
];

// Heroes made before v0.15 keep their looks in the calmer colours of today: each old swatch has its successor.
const OLD_COLOURS = {
  skin: { '#ffe0c4': '#efd0ba', '#f6d3b3': '#e4bfa2', '#e8b48a': '#d6a886', '#d09a6a': '#c5936f', '#c68a5c': '#b57f5a', '#a0673d': '#9b6a49', '#8a5634': '#845538', '#6b4128': '#6c452e', '#553220': '#5b3a26', '#432616': '#4c301f', '#341c10': '#40281a', '#26140b': '#362115' },
  hairColor: { '#1d1a17': '#17130f', '#4a2f1b': '#4c3423', '#8a5a2b': '#6e4d31', '#d9b25f': '#bfa273', '#c4502d': '#86482a', '#e8e4dc': '#d2ccc0', '#5a6bd8': '#3d4a62', '#d85aa8': '#7d4a5a' },
  eyes: { '#1b1b1b': '#2b1c12', '#5a3a1b': '#5b3d22', '#2a6ad8': '#4f7490', '#2a9a4a': '#56704e', '#8a8a8a': '#7d858a' },
  accent: { '#5ff0ff': '#8fd4dc', '#ff3a6a': '#d86a72', '#7dff4a': '#9cc684', '#ffd23a': '#d9b863', '#c04aff': '#a78fd0', '#ff8a2a': '#d98f5c' },
  outfit: { '#3b6fd1': '#4a5d74', '#c23b3b': '#7c3d35', '#3b9a4a': '#566548', '#7b4bb8': '#574c62', '#d68a1e': '#94713f', '#2b2b2b': '#35353a', '#e0e0e0': '#bfb7a6', '#2a9a9a': '#466668' },
  pants: { '#3a3028': '#41372c', '#2a3a6a': '#343d4c', '#4a4a4a': '#4a4a48', '#6a4a2a': '#5f4a34', '#2a4a2a': '#3f4a38', '#e0d8c8': '#a99d86' },
  cape: { '#8a1a2a': '#6b2b2d', '#1a3a8a': '#2f3e58', '#2a6a2a': '#3e5039', '#3a1a5a': '#45364f', '#d8a830': '#8f7140' },
};
function calmColours(av) { for (const f in OLD_COLOURS) if (av && av[f] in OLD_COLOURS[f]) av[f] = OLD_COLOURS[f][av[f]]; return av; }

function optionValues(opt) { return opt.values.map(v => (Array.isArray(v) ? v[0] : v)); }

function defaultAvatar() {
  return { name: 'Hero', skin: '#d6a886', figure: 'man', face: 'a', body: 'normal', hair: 'short', hairColor: '#4c3423', eyes: '#5b3d22', beard: 'none', headgear: 'none', suit: 'jacket', shoes: 'boots', shoeColor: '#b9b4a6', accent: 'none', outfit: '#4a5d74', pants: '#41372c', cape: 'none' };
}

// A NEW hero is somebody of 2026. What stands above fills the gaps of old saves (js/save.js) and is worn by people of the towns: it stays as it was.
const TODAY_HERO = { suit: 'hoodie', shoes: 'sneakers', outfit: '#35353a', pants: '#343d4c' };
const newHeroAvatar = look => Object.assign(defaultAvatar(), TODAY_HERO, look);

// Who the page opens with: somebody one could meet in the street tonight. The colours are wet and quiet, one thing on each of them is clear.
// Skin from light to dark (not the two lightest: in full sun and in the cold light of Glacius they lose their colour), women and men, twenty and sixty; no piece belongs to anybody more than to others.
const FIRST_LOOKS = [
  { figure: 'woman', skin: '#6c452e', face: 'b', hair: 'braids', hairColor: '#17130f', eyes: '#2b1c12', suit: 'hoodie', outfit: '#94713f', pants: '#343d4c', shoeColor: '#b9b4a6' },
  { figure: 'man', skin: '#b57f5a', face: 'e', body: 'slim', hair: 'curly', hairColor: '#17130f', suit: 'track', headgear: 'cap', outfit: '#466668', pants: '#343d4c', accent: '#d98f5c', shoeColor: '#b9b4a6' },
  { figure: 'woman', skin: '#d6a886', face: 'f', body: 'slim', hair: 'bob', hairColor: '#5e2d1b', eyes: '#56704e', suit: 'puffer', headgear: 'beanie', outfit: '#35353a', pants: '#5f4a34', accent: '#9cc684', shoeColor: '#5c6449' },
  { figure: 'man', skin: '#40281a', face: 'd', body: 'strong', hair: 'crop', hairColor: '#86817a', eyes: '#2b1c12', beard: 'short', suit: 'puffer', outfit: '#7c3d35', pants: '#343d4c', shoeColor: '#34373c' },
  { figure: 'woman', skin: '#845538', face: 'a', hair: 'bun', hairColor: '#86817a', suit: 'puffer', outfit: '#574c62', pants: '#41372c', shoeColor: '#b9b4a6' },
  { figure: 'man', skin: '#c5936f', face: 'c', hair: 'short', hairColor: '#17130f', suit: 'hoodie', headgear: 'capback', outfit: '#bfb7a6', pants: '#343d4c', shoeColor: '#4b6672' },
  { figure: 'woman', skin: '#9b6a49', face: 'e', body: 'strong', hair: 'afro', hairColor: '#17130f', eyes: '#2b1c12', suit: 'track', outfit: '#35353a', pants: '#a99d86', accent: '#d86a72', shoeColor: '#6d3a33' },
  { figure: 'man', skin: '#5b3a26', face: 'b', body: 'slim', hair: 'dreads', hairColor: '#17130f', eyes: '#2b1c12', beard: 'stubble', suit: 'hoodie', outfit: '#4a5d74', pants: '#a99d86', shoeColor: '#6d3a33' },
];
let firstLook = -1;
function openingAvatar() { const n = FIRST_LOOKS.length, i = Math.floor(Math.random() * n); firstLook = i === firstLook ? (i + 1) % n : i; return newHeroAvatar(FIRST_LOOKS[firstLook]); } // never the same one twice running

// "Surprise me": anybody at all; four times out of five in the clothes of today, else dressed out of older times, on purpose and not by accident.
const TODAY_SUITS = ['hoodie', 'track', 'puffer'], TODAY_HATS = ['none', 'none', 'cap', 'capback', 'beanie'];
function randomAvatar(name = 'Hero') {
  const av = { name }, often = (n, a, b) => pick(Math.random() < n ? a : b);
  for (const opt of AVATAR_OPTIONS) av[opt.field] = pick(optionValues(opt));
  if (Math.random() < 0.5 || av.figure === 'woman') av.beard = 'none';
  if (Math.random() < 0.8) {
    Object.assign(av, { suit: often(0.8, TODAY_SUITS, ['jacket', 'worker', 'parka']), headgear: often(0.92, TODAY_HATS, ['headband', 'bandana']), shoes: 'sneakers', cape: 'none' });
    if (Math.random() < 0.6) av.accent = 'none';
    if (av.hair === 'dreads' && av.headgear !== 'none') av.headgear = 'none'; // these locks do not fit under a cap
    if (Math.random() < 0.5) { const q = pick(FIRST_LOOKS); Object.assign(av, { outfit: q.outfit, pants: q.pants, shoeColor: q.shoeColor }); } // colours that go together
    return av;
  }
  const old = f => AVATAR_OPTIONS.find(o => o.field === f).old, capes = optionValues(AVATAR_OPTIONS.find(o => o.field === 'cape')).slice(1);
  Object.assign(av, { shoes: 'boots', suit: often(0.6, old('suit'), ['jacket', 'parka']), headgear: often(0.55, old('headgear'), ['none', 'visor', 'spacehelm', 'headband']), cape: 'none' });
  if (!old('suit').includes(av.suit) || Math.random() < 0.5) av.cape = pick(capes); // something about them is old, whatever fell
  return av;
}

// Choices about the head bring the camera close; clothes and build show the whole figure.
const CLOSE_LOOK = new Set(['skin', 'face', 'hair', 'hairColor', 'eyes', 'beard', 'headgear']);

// The window with the figure is a small room of its own. But everything that is drawn stands on the hills, decks and roofs of the world one is on, and under its clouds and bands of low sun (HILL, FOGU and SUN_BARS are read by every body and by the culling, js/world.js):
// at 0,0 of Earth the figure would hang 20 m above its window. So for as long as the room is drawn the ground is flat, and afterwards the world has its hills back, whatever happened.
function onFlatGround(draw) {
  const hills = HILL.slice(), sky = FOGU.cloud.slice(), bars = SUN_BARS[2], cover = FOLK.cover.value, wet = STREET.on.y;
  try { HILL.fill(0); FOGU.cloud.fill(0); SUN_BARS[2] = 0; STREET.on.y = 0; return draw(); } finally { HILL.set(hills); FOGU.cloud.set(sky); SUN_BARS[2] = bars; FOLK.cover.value = cover; STREET.on.y = wet; }
}
const AvatarCreator = {
  av: null,
  onDone: null,
  running: false,
  whole: false,
  three: null,
  yaw: 0.5,
  dragging: false,
  near: 0,
  headOn: false,

  // Without `own` a new hero is made. With it a hero who exists changes clothes (js/dress.js): a copy is dressed, and only the rows in `rows` are offered.
  open(onDone, own = null, rows = null) {
    this.onDone = onDone; this.rows = own ? rows : null;
    this.av = own ? Object.assign({}, own) : Object.assign(openingAvatar(), { name: '' });
    const page = $('avatar-screen'); page.querySelector('h1').textContent = own ? 'Change clothes' : 'Who stands for Haven?'; $('av-start').textContent = own ? 'Done' : 'Begin the story';
    $('av-name').parentNode.classList.toggle('hidden', !!own); $('av-challenge').parentNode.classList.toggle('hidden', !!own);
    $('av-name').value = '';
    this.level = CHALLENGE_DEFAULT;
    challengePicker($('av-challenge'), this.level, id => { this.level = id; sfx('ui', 0.5); });
    const list = document.querySelector('.avatar-options'); list.onscroll = () => list.classList.toggle('more', list.scrollTop + list.clientHeight < list.scrollHeight - 8);
    this.buildOptions();
    showScreen('avatar-screen'); list.scrollTop = 0;
    this.setupPreview();
    this.rebuildModel();
    if (!own) $('av-name').focus(); this.near = 0; this.headOn = false;
    if (!this.running) {
      this.running = true;
      this.raf = requestAnimationFrame(t => this.drawPreview(t));
    }
  },

  close() {
    this.running = false; cancelAnimationFrame(this.raf);
    hideScreen('avatar-screen');
  },

  // The preview has a picture card's memory of its own: all of it is given back, and the next opening begins with a fresh canvas.
  release() {
    const t = this.three; if (!t) return; this.three = null; if (t.model) { t.holder.remove(t.model); freeMade(t.model); }
    if (t.scene.environment) t.scene.environment.dispose(); t.renderer.dispose(); t.renderer.forceContextLoss(); const c = $('avatar-preview'), fresh = c.cloneNode(); fresh.width = 320; fresh.height = 470; fresh.removeAttribute('style'); c.replaceWith(fresh);
  },

  buildOptions() {
    const box = $('av-options');
    box.innerHTML = ''; requestAnimationFrame(() => $('av-options').parentNode.onscroll());
    const rows = this.rows ? [...this.rows].map(f => AVATAR_OPTIONS.find(o => o.field === f)).filter(Boolean) : AVATAR_OPTIONS; // changing clothes has an order of its own: three columns that are about as long as each other
    for (const opt of rows) {
      const group = document.createElement('div');
      group.className = 'opt-group';
      if ((this.rows ? ['headgear', 'outfit'] : ['hairColor', 'suit']).includes(opt.field)) group.style.breakBefore = 'column'; // the clothes at the head of a column of their own
      const label = document.createElement('span');
      label.textContent = opt.label;
      const row = document.createElement('div');
      row.className = opt.type === 'swatch' ? 'swatches' : 'choices';
      for (const v of opt.values) {
        const [value, text] = Array.isArray(v) ? v : [v, null];
        if (opt.old && value === opt.old[0]) { const say = document.createElement('i'); say.className = 'older'; say.textContent = 'From older times'; row.appendChild(say); }
        const b = document.createElement('button');
        const selected = this.av[opt.field] === value;
        if (opt.type === 'swatch') {
          b.className = 'swatch' + (selected ? ' selected' : '') + (value === 'none' ? ' none' : '');
          if (value === 'none' && opt.none) { b.className = 'choice' + (selected ? ' selected' : ''); b.textContent = opt.none; } else if (value === 'none') b.textContent = '✕'; else b.style.background = value;
        } else {
          b.className = 'choice' + (selected ? ' selected' : '');
          b.textContent = text;
        }
        b.onclick = () => { this.av[opt.field] = value; this.headOn = CLOSE_LOOK.has(opt.field); this.buildOptions(); this.rebuildModel(); };
        row.appendChild(b);
      }
      group.append(label, row);
      box.appendChild(group);
    }
  },

  setupPreview() {
    if (this.three) return;
    const canvas = $('avatar-preview');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    folkBacks(renderer); // js/folk.js
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvas.width, canvas.height, false);
    renderer.shadowMap.enabled = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.58; // cloth, hair and skin look like the swatch that was chosen, and like in the game
    const scene = new THREE.Scene();
    scene.environment = studioEnvironment(renderer);
    const camera = new THREE.PerspectiveCamera(35, canvas.width / canvas.height, 0.1, 50);
    camera.position.set(0, 1.55, 4.3);
    camera.lookAt(0, 1.08, 0);
    scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4238, 0.3));
    // Soft front light so faces of every skin tone are easy to see.
    const fill = new THREE.DirectionalLight(0xdcd8d2, 0.5);
    fill.position.set(-4, 1.4, 3);
    scene.add(fill);
    const sun = new THREE.DirectionalLight(0xffeedd, 2.1);
    sun.position.set(3, 3.6, 4.4); softShadow(sun, 1.6); sun.target.position.set(0, 1, 0); scene.add(sun.target); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const edge = new THREE.DirectionalLight(0xcfdcec, 0.8); edge.position.set(-2.4, 3, -3.4); scene.add(edge);
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.43, 0.1, 64), mat('#3c3f44', { rough: 0.9 }));
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);
    const holder = new THREE.Group();
    scene.add(holder);
    this.three = { renderer, scene, camera, holder, model: null }; this.whole = false; if (!READY.off) { Object.assign(canvas.style, { opacity: 0, transition: 'opacity 0.4s' }); canvas.parentNode.classList.add('wait'); }

    canvas.addEventListener('mousedown', e => { this.dragging = true; this.lastX = e.clientX; });
    if (this.heard) return; this.heard = true;
    window.addEventListener('mouseup', () => { this.dragging = false; });
    window.addEventListener('mousemove', e => {
      if (!this.dragging) return;
      this.yaw += (e.clientX - this.lastX) * 0.01;
      this.lastX = e.clientX;
    });
  },

  rebuildModel() {
    const t = this.three;
    if (!t) return;
    if (t.model) { t.holder.remove(t.model); freeMade(t.model); }
    t.model = onGlass(makeHeroModel(this.av));
    this.hv = HUMANS.version;
    const spear = makeSpearModel(WEAPONS.scrap_spear);
    t.model.add(spear);
    t.model.userData.spear = spear;
    t.holder.add(t.model);
  },

  randomize() {
    const name = this.av.name, now = this.av;
    if (this.rows) { let any = randomAvatar(name); for (let i = 0; i < 60 && any.figure !== now.figure; i++) any = randomAvatar(name); this.av = Object.assign({}, now); for (const k of this.rows) this.av[k] = any[k]; } else // the same person, other clothes
    this.av = randomAvatar(name);
    this.buildOptions();
    this.rebuildModel();
  },

  finish() {
    if (this.rows) { const av = this.av; this.close(); this.onDone(av); return; }
    const name = $('av-name').value.trim() || 'Hero';
    this.av.name = name.slice(0, 16);
    const av = this.av;
    this.close();
    this.onDone(av, this.level);
  },

  drawPreview(ts) { if (this.running) onFlatGround(() => this.paint(ts)); },

  paint(ts) {
    const t = ts / 1000;
    const { renderer, scene, camera, model } = this.three;
    const k = this.near += ((this.headOn ? 1 : 0) - this.near) * 0.09, tall = (model.userData.scale || 1) * (model.userData.base ? model.userData.base.size.height : 1.8);
    // From close by the figure turns gently from side to side; from afar it goes round and round.
    if (!this.dragging) { if (this.headOn) { const to = Math.sin(t * 0.45) * 0.75; this.yaw = lerpAngle(this.yaw, to, 0.05); } else this.yaw += 0.006; }
    model.rotation.y = this.yaw;
    camera.position.set(0, mix(1.55, tall - 0.12, k), mix(4.3, 1.5, k)); camera.lookAt(0, mix(1.08, tall - 0.17, k), 0);
    const u = model.userData;
    if (this.hv !== HUMANS.version) { this.rebuildModel(); this.raf = requestAnimationFrame(t2 => this.drawPreview(t2)); return; }
    if (u.kind === 'human') {
      animateHuman(model, { speed: 0 }, t);
      holdSpear(model, u.spear, WEAPONS.scrap_spear, 0, { ready: 0, ease: 1, carry: 0 });
      FOLK.cover.value = 1; this.show();
      this.raf = requestAnimationFrame(t2 => this.drawPreview(t2));
      return;
    }
    const ext = Math.pow(Math.max(0, Math.sin(t * 2.2)), 6);
    u.arms[0].rotation.x = -1.05 - ext * 0.45;
    u.arms[1].rotation.x = -0.85 - ext * 0.5;
    u.arms[1].rotation.z = -0.35;
    u.body.position.y = Math.abs(Math.sin(t * 2)) * 0.03;
    u.spear.position.set(-SPEAR_SIDE / PX, 1.18, spearGeometry(WEAPONS.scrap_spear, ext).tip / PX);
    this.show();
    this.raf = requestAnimationFrame(t2 => this.drawPreview(t2));
  },
  // The first time the graphics card needs a while: the hero is shown when nothing is missing (js/ready.js).
  show() {
    const { renderer, scene, camera } = this.three, all = readyRender(renderer, scene, camera);
    if (all && !this.whole) { this.whole = true; renderer.domElement.style.opacity = 1; renderer.domElement.parentNode.classList.remove('wait'); }
  },
};
