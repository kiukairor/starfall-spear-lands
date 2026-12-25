// Avatar creation screen with a rotatable 3D preview.

const AVATAR_OPTIONS = [
  { field: 'skin', label: 'Skin', type: 'swatch', values: ['#efd0ba', '#e4bfa2', '#d6a886', '#c5936f', '#b57f5a', '#9b6a49', '#845538', '#6c452e', '#5b3a26', '#4c301f', '#40281a', '#362115'] },
  { field: 'figure', label: 'Figure', type: 'choice', values: [['man', 'Man'], ['woman', 'Woman']] },
  { field: 'face', label: 'Face', type: 'choice', values: [['a', '1'], ['b', '2'], ['c', '3'], ['d', '4'], ['e', '5'], ['f', '6']] },
  { field: 'body', label: 'Body', type: 'choice', values: [['slim', 'Slim'], ['normal', 'Normal'], ['strong', 'Strong']] },
  { field: 'hair', label: 'Hair style', type: 'choice', values: [['short', 'Short'], ['long', 'Long'], ['spiky', 'Tousled'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['mohawk', 'Mohawk'], ['braids', 'Braids'], ['quiff', 'Quiff'], ['side', 'Side sweep'], ['curly', 'Curly'], ['afro', 'Afro'], ['dreads', 'Dreadlocks'], ['bob', 'Bob'], ['topknot', 'Topknot'], ['slick', 'Combed back'], ['crop', 'Cropped'], ['bald', 'Bald']] },
  { field: 'hairColor', label: 'Hair colour', type: 'swatch', values: ['#17130f', '#33241a', '#4c3423', '#6e4d31', '#9a7850', '#bfa273', '#5e2d1b', '#86482a', '#86817a', '#d2ccc0'] },
  { field: 'eyes', label: 'Eyes', type: 'swatch', values: ['#2b1c12', '#5b3d22', '#7a6238', '#56704e', '#4f7490', '#7d858a'] },
  { field: 'beard', label: 'Beard', type: 'choice', values: [['none', 'None'], ['stubble', 'Stubble'], ['short', 'Short'], ['long', 'Long']] },
  { field: 'headgear', label: 'Headgear', type: 'choice', values: [['none', 'None'], ['visor', 'Visor'], ['spacehelm', 'Space helmet'], ['headband', 'Headband'], ['hood', 'Hood'], ['bandana', 'Bandana'], ['brim', 'Brimmed hat'], ['helmet', 'Helmet'], ['viking', 'Viking'], ['crown', 'Crown'], ['cap', 'Cap'], ['capback', 'Cap backwards'], ['beanie', 'Beanie']] },
  { field: 'cape', label: 'Cape', type: 'swatch', none: 'No cape', values: ['none', '#6b2b2d', '#2f3e58', '#3e5039', '#45364f', '#8f7140'] },
  { field: 'suit', label: 'Suit', type: 'choice', values: [['jacket', 'Colonist'], ['coat', 'Long coat'], ['worker', 'Worker'], ['parka', 'Parka'], ['armor', 'Armored'], ['track', 'Tracksuit'], ['hoodie', 'Hoodie'], ['puffer', 'Puffer']] },
  { field: 'shoes', label: 'Shoes', type: 'choice', values: [['boots', 'Boots'], ['sneakers', 'Sneakers']] },
  { field: 'shoeColor', label: 'Sneakers', type: 'swatch', values: ['#b9b4a6', '#34373c', '#4b6672', '#6d3a33', '#5c6449', '#716682'] },
  { field: 'accent', label: 'Small lights', type: 'swatch', values: ['none', '#8fd4dc', '#d86a72', '#9cc684', '#d9b863', '#a78fd0', '#d98f5c'] },
  { field: 'outfit', label: 'Shirt', type: 'swatch', values: ['#4a5d74', '#7c3d35', '#566548', '#574c62', '#94713f', '#35353a', '#bfb7a6', '#466668', '#6b5540'] },
  { field: 'pants', label: 'Trousers', type: 'swatch', values: ['#41372c', '#343d4c', '#4a4a48', '#5f4a34', '#3f4a38', '#a99d86'] },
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

function randomAvatar(name = 'Hero') {
  const av = { name };
  for (const opt of AVATAR_OPTIONS) av[opt.field] = pick(optionValues(opt));
  if (Math.random() < 0.5 || av.figure === 'woman') av.beard = 'none';
  if (Math.random() < 0.4) av.headgear = 'none';
  if (Math.random() < 0.5) av.cape = 'none';
  const street = ['track', 'hoodie', 'puffer'].includes(av.suit), soft = ['cap', 'capback', 'beanie'];
  if (street) { if (Math.random() < 0.45) return Object.assign(av, pick(STREET_LOOKS), { cape: 'none' }); if (Math.random() < 0.85) av.cape = 'none'; if (Math.random() < 0.85) av.shoes = 'sneakers'; if (!soft.includes(av.headgear) && Math.random() < 0.8) av.headgear = pick(['none', ...soft]); }
  else if (av.suit !== 'jacket' && av.suit !== 'worker') { av.shoes = 'boots'; if (soft.includes(av.headgear)) av.headgear = 'none'; } // no cap over armour
  return av;
}

// Ready-made street looks for "Surprise me"; face, hair and build stay as they fell.
const STREET_LOOKS = [
  { suit: 'track', headgear: 'cap', shoes: 'sneakers', shoeColor: '#b9b4a6', outfit: '#35353a', pants: '#7c3d35', accent: 'none' },
  { suit: 'hoodie', headgear: 'beanie', shoes: 'sneakers', shoeColor: '#34373c', outfit: '#466668', pants: '#4a4a48', accent: 'none' },
  { suit: 'puffer', headgear: 'none', shoes: 'sneakers', shoeColor: '#5c6449', outfit: '#6b5540', pants: '#343d4c', accent: 'none' },
  { suit: 'track', headgear: 'capback', shoes: 'sneakers', shoeColor: '#4b6672', outfit: '#4a5d74', pants: '#343d4c', accent: 'none' },
];

// Looks the creator opens with; "Surprise me" goes fully random.
const FIRST_LOOKS = [
  { cape: '#6b2b2d', outfit: '#4a5d74', pants: '#41372c' },
  { cape: '#2f3e58', suit: 'coat', skin: '#845538', hairColor: '#17130f', hair: 'short', beard: 'short', outfit: '#566548' },
  { cape: 'none', figure: 'woman', skin: '#c5936f', hair: 'ponytail', hairColor: '#33241a', outfit: '#6b5540' },
];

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
    this.av = own ? Object.assign({}, own) : Object.assign(defaultAvatar(), { name: '' }, FIRST_LOOKS[Math.floor(Math.random() * FIRST_LOOKS.length)]);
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
      if (opt.field === 'cape' || this.rows && opt.field === 'headgear') group.style.breakBefore = 'column'; // at the head of the last column: whoever wants no cape finds it at once
      const label = document.createElement('span');
      label.textContent = opt.label;
      const row = document.createElement('div');
      row.className = opt.type === 'swatch' ? 'swatches' : 'choices';
      for (const v of opt.values) {
        const [value, text] = Array.isArray(v) ? v : [v, null];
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
