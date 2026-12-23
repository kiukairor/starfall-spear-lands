// Avatar creation screen with a rotatable 3D preview.

const AVATAR_OPTIONS = [
  { field: 'skin', label: 'Skin', type: 'swatch', values: ['#ffe0c4', '#f6d3b3', '#e8b48a', '#d09a6a', '#c68a5c', '#a0673d', '#8a5634', '#6b4128', '#553220', '#432616', '#341c10', '#26140b'] },
  { field: 'figure', label: 'Figure', type: 'choice', values: [['man', 'Man'], ['woman', 'Woman']] },
  { field: 'body', label: 'Body', type: 'choice', values: [['slim', 'Slim'], ['normal', 'Normal'], ['strong', 'Strong']] },
  { field: 'hair', label: 'Hair style', type: 'choice', values: [['short', 'Short'], ['long', 'Long'], ['spiky', 'Tousled'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['mohawk', 'Mohawk'], ['braids', 'Braids'], ['quiff', 'Quiff'], ['side', 'Side sweep'], ['curly', 'Curly'], ['afro', 'Afro'], ['dreads', 'Dreadlocks'], ['bob', 'Bob'], ['topknot', 'Topknot'], ['slick', 'Combed back'], ['crop', 'Cropped'], ['bald', 'Bald']] },
  { field: 'hairColor', label: 'Hair colour', type: 'swatch', values: ['#1d1a17', '#4a2f1b', '#8a5a2b', '#d9b25f', '#c4502d', '#e8e4dc', '#5a6bd8', '#d85aa8'] },
  { field: 'eyes', label: 'Eyes', type: 'swatch', values: ['#1b1b1b', '#5a3a1b', '#2a6ad8', '#2a9a4a', '#8a8a8a'] },
  { field: 'beard', label: 'Beard', type: 'choice', values: [['none', 'None'], ['stubble', 'Stubble'], ['short', 'Short'], ['long', 'Long']] },
  { field: 'headgear', label: 'Headgear', type: 'choice', values: [['none', 'None'], ['visor', 'Visor'], ['spacehelm', 'Space helmet'], ['headband', 'Headband'], ['hood', 'Hood'], ['bandana', 'Bandana'], ['helmet', 'Helmet'], ['viking', 'Viking'], ['crown', 'Crown']] },
  { field: 'suit', label: 'Suit', type: 'choice', values: [['jacket', 'Colonist'], ['coat', 'Long coat'], ['worker', 'Worker'], ['parka', 'Parka'], ['armor', 'Armored']] },
  { field: 'accent', label: 'Neon trim', type: 'swatch', values: ['none', '#5ff0ff', '#ff3a6a', '#7dff4a', '#ffd23a', '#c04aff', '#ff8a2a'] },
  { field: 'outfit', label: 'Shirt', type: 'swatch', values: ['#3b6fd1', '#c23b3b', '#3b9a4a', '#7b4bb8', '#d68a1e', '#2b2b2b', '#e0e0e0', '#2a9a9a'] },
  { field: 'pants', label: 'Trousers', type: 'swatch', values: ['#3a3028', '#2a3a6a', '#4a4a4a', '#6a4a2a', '#2a4a2a', '#e0d8c8'] },
  { field: 'cape', label: 'Cape', type: 'swatch', values: ['none', '#8a1a2a', '#1a3a8a', '#2a6a2a', '#3a1a5a', '#d8a830'] },
];

function optionValues(opt) { return opt.values.map(v => (Array.isArray(v) ? v[0] : v)); }

function defaultAvatar() {
  return { name: 'Hero', skin: '#e8b48a', figure: 'man', body: 'normal', hair: 'short', hairColor: '#4a2f1b', eyes: '#1b1b1b', beard: 'none', headgear: 'none', suit: 'jacket', accent: '#5ff0ff', outfit: '#3b6fd1', pants: '#3a3028', cape: 'none' };
}

function randomAvatar(name = 'Hero') {
  const av = { name };
  for (const opt of AVATAR_OPTIONS) av[opt.field] = pick(optionValues(opt));
  if (Math.random() < 0.5 || av.figure === 'woman') av.beard = 'none';
  if (Math.random() < 0.4) av.headgear = 'none';
  if (Math.random() < 0.5) av.cape = 'none';
  if (av.accent === 'none' && Math.random() < 0.7) av.accent = '#5ff0ff';
  return av;
}

// Looks the creator opens with; "Surprise me" goes fully random.
const FIRST_LOOKS = [
  { cape: '#8a1a2a', outfit: '#3b6fd1', pants: '#3a3028' },
  { cape: '#1a3a8a', suit: 'armor', skin: '#8a5634', hairColor: '#1d1a17', hair: 'short', beard: 'short' },
  { cape: '#d8a830', skin: '#d09a6a', hair: 'ponytail', hairColor: '#1d1a17', outfit: '#2b2b2b' },
];

const AvatarCreator = {
  av: null,
  onDone: null,
  running: false,
  three: null,
  yaw: 0.5,
  dragging: false,

  open(onDone) {
    this.onDone = onDone;
    this.av = Object.assign(defaultAvatar(), { name: '' }, FIRST_LOOKS[Math.floor(Math.random() * FIRST_LOOKS.length)]);
    $('av-name').value = '';
    this.level = CHALLENGE_DEFAULT;
    challengePicker($('av-challenge'), this.level, id => { this.level = id; sfx('ui', 0.5); });
    this.buildOptions();
    showScreen('avatar-screen');
    this.setupPreview();
    this.rebuildModel();
    $('av-name').focus();
    if (!this.running) {
      this.running = true;
      requestAnimationFrame(t => this.drawPreview(t));
    }
  },

  close() {
    this.running = false;
    hideScreen('avatar-screen');
  },

  buildOptions() {
    const box = $('av-options');
    box.innerHTML = '';
    for (const opt of AVATAR_OPTIONS) {
      const group = document.createElement('div');
      group.className = 'opt-group';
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
          if (value === 'none') b.textContent = '✕'; else b.style.background = value;
        } else {
          b.className = 'choice' + (selected ? ' selected' : '');
          b.textContent = text;
        }
        b.onclick = () => { this.av[opt.field] = value; this.buildOptions(); this.rebuildModel(); };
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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.environment = studioEnvironment(renderer);
    const camera = new THREE.PerspectiveCamera(35, canvas.width / canvas.height, 0.1, 50);
    camera.position.set(0, 1.55, 4.3);
    camera.lookAt(0, 1.08, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5a3a, 0.35));
    // Soft front light so faces of every skin tone are easy to see.
    const fill = new THREE.DirectionalLight(0xdfeeff, 0.6);
    fill.position.set(-2, 2, 5);
    scene.add(fill);
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
    sun.position.set(3, 6, 4);
    sun.castShadow = true;
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.1, 8), mat('#4a505a'));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.03, 4, 8), neon('#5ff0ff'));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);
    const holder = new THREE.Group();
    scene.add(holder);
    this.three = { renderer, scene, camera, holder, model: null };

    canvas.addEventListener('mousedown', e => { this.dragging = true; this.lastX = e.clientX; });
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
    if (t.model) t.holder.remove(t.model);
    t.model = makeHeroModel(this.av);
    this.hv = HUMANS.version;
    const spear = makeSpearModel(WEAPONS.scrap_spear);
    t.model.add(spear);
    t.model.userData.spear = spear;
    t.holder.add(t.model);
  },

  randomize() {
    const name = this.av.name;
    this.av = randomAvatar(name);
    this.buildOptions();
    this.rebuildModel();
  },

  finish() {
    const name = $('av-name').value.trim() || 'Hero';
    this.av.name = name.slice(0, 16);
    const av = this.av;
    this.close();
    this.onDone(av, this.level);
  },

  drawPreview(ts) {
    if (!this.running) return;
    const t = ts / 1000;
    const { renderer, scene, camera, model } = this.three;
    if (!this.dragging) this.yaw += 0.006;
    model.rotation.y = this.yaw;
    const u = model.userData;
    if (this.hv !== HUMANS.version) { this.rebuildModel(); requestAnimationFrame(t2 => this.drawPreview(t2)); return; }
    if (u.kind === 'human') {
      animateHuman(model, { speed: 0 }, t);
      holdSpear(model, u.spear, WEAPONS.scrap_spear, 0, { ready: 0, ease: 1, carry: 0 });
      renderer.render(scene, camera);
      requestAnimationFrame(t2 => this.drawPreview(t2));
      return;
    }
    const ext = Math.pow(Math.max(0, Math.sin(t * 2.2)), 6);
    u.arms[0].rotation.x = -1.05 - ext * 0.45;
    u.arms[1].rotation.x = -0.85 - ext * 0.5;
    u.arms[1].rotation.z = -0.35;
    u.body.position.y = Math.abs(Math.sin(t * 2)) * 0.03;
    u.spear.position.set(-SPEAR_SIDE / PX, 1.18, spearGeometry(WEAPONS.scrap_spear, ext).tip / PX);
    renderer.render(scene, camera);
    requestAnimationFrame(t2 => this.drawPreview(t2));
  },
};
