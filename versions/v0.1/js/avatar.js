// Avatar creation screen.

const AVATAR_OPTIONS = {
  skin: ['#f6d3b3', '#e8b48a', '#c68a5c', '#a0673d', '#7a4a2a', '#4f3020'],
  hair: [
    { id: 'short', label: 'Short' },
    { id: 'long', label: 'Long' },
    { id: 'spiky', label: 'Spiky' },
    { id: 'ponytail', label: 'Ponytail' },
    { id: 'bald', label: 'Bald' },
  ],
  hairColor: ['#1d1a17', '#4a2f1b', '#8a5a2b', '#d9b25f', '#c4502d', '#e8e4dc', '#5a6bd8'],
  outfit: ['#3b6fd1', '#c23b3b', '#3b9a4a', '#7b4bb8', '#d68a1e', '#2b2b2b', '#e0e0e0'],
};

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function randomAvatar(name = 'Hero') {
  return {
    name,
    skin: pick(AVATAR_OPTIONS.skin),
    hair: pick(AVATAR_OPTIONS.hair).id,
    hairColor: pick(AVATAR_OPTIONS.hairColor),
    outfit: pick(AVATAR_OPTIONS.outfit),
  };
}

const AvatarCreator = {
  av: null,
  onDone: null,
  running: false,

  open(onDone) {
    this.onDone = onDone;
    this.av = randomAvatar('');
    document.getElementById('av-name').value = '';
    this.buildOptions();
    showScreen('avatar-screen');
    document.getElementById('av-name').focus();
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
    const swatches = (elId, field) => {
      const el = document.getElementById(elId);
      el.innerHTML = '';
      for (const color of AVATAR_OPTIONS[field]) {
        const b = document.createElement('button');
        b.className = 'swatch' + (this.av[field] === color ? ' selected' : '');
        b.style.background = color;
        b.title = color;
        b.onclick = () => { this.av[field] = color; this.buildOptions(); };
        el.appendChild(b);
      }
    };
    swatches('av-skin', 'skin');
    swatches('av-haircolor', 'hairColor');
    swatches('av-outfit', 'outfit');

    const styles = document.getElementById('av-hairstyle');
    styles.innerHTML = '';
    for (const h of AVATAR_OPTIONS.hair) {
      const b = document.createElement('button');
      b.className = 'choice' + (this.av.hair === h.id ? ' selected' : '');
      b.textContent = h.label;
      b.onclick = () => { this.av.hair = h.id; this.buildOptions(); };
      styles.appendChild(b);
    }
  },

  randomize() {
    const name = this.av.name;
    this.av = randomAvatar(name);
    this.buildOptions();
  },

  finish() {
    const name = document.getElementById('av-name').value.trim() || 'Hero';
    this.av.name = name.slice(0, 16);
    const av = this.av;
    this.close();
    this.onDone(av);
  },

  drawPreview(ts) {
    if (!this.running) return;
    const c = document.getElementById('avatar-preview');
    const ctx = c.getContext('2d');
    const t = ts / 1000;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#6fae4f';
    circle(ctx, c.width / 2, c.height / 2, c.width / 2 - 6); ctx.fill();
    ctx.strokeStyle = '#3f6e2a'; ctx.lineWidth = 4; ctx.stroke();

    const angle = Math.PI / 2 + Math.sin(t * 0.9) * 0.7;
    const thrust = Math.pow(Math.max(0, Math.sin(t * 2.2)), 6);
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2 - 40);
    ctx.scale(2.2, 2.2);
    drawSpear(ctx, WEAPONS.wooden_spear, 0, 0, angle, thrust, t);
    drawAvatar(ctx, this.av, 0, 0, angle, { walk: t * 0.5, thrust });
    ctx.restore();

    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(document.getElementById('av-name').value.trim() || 'Hero', c.width / 2, 30);
    requestAnimationFrame(t2 => this.drawPreview(t2));
  },
};
