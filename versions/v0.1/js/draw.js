// Shared drawing helpers: avatar, spears, enemies, scenery and shops.
// Everything is drawn with canvas primitives so no image assets are needed.

const TAU = Math.PI * 2;

function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour.
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const target = amt < 0 ? 0 : 255;
  const f = Math.abs(amt);
  const mix = c => Math.round(c + (target - c) * f);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

// ---------- Avatar (top-down, facing +x before rotation) ----------

function drawAvatar(ctx, av, x, y, angle, opts = {}) {
  const step = opts.walk ? Math.sin(opts.walk * 14) * 5 : 0;
  const reach = (opts.thrust || 0) * 10;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, 0, 5, 17, 12); ctx.fill();
  ctx.rotate(angle);
  if (opts.flash) ctx.globalAlpha = 0.45;

  // feet
  ctx.fillStyle = '#3a2a1e';
  ellipse(ctx, step, -7, 6, 4); ctx.fill();
  ellipse(ctx, -step, 7, 6, 4); ctx.fill();

  // body / shoulders
  ctx.fillStyle = av.outfit;
  ctx.strokeStyle = shade(av.outfit, -0.35);
  ctx.lineWidth = 2;
  ellipse(ctx, -2, 0, 11, 17); ctx.fill(); ctx.stroke();

  // hair that hangs behind the head
  ctx.fillStyle = av.hairColor;
  if (av.hair === 'long') { ellipse(ctx, -9, 0, 8, 11); ctx.fill(); }
  if (av.hair === 'ponytail') { circle(ctx, -14, 0, 5); ctx.fill(); }

  // head
  ctx.fillStyle = av.skin;
  ctx.strokeStyle = shade(av.skin, -0.3);
  ctx.lineWidth = 1.5;
  circle(ctx, 1, 0, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b1b1b';
  circle(ctx, 7.5, -3.5, 1.5); ctx.fill();
  circle(ctx, 7.5, 3.5, 1.5); ctx.fill();

  // hair on top of the head
  if (av.hair === 'bald') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, -2, -3, 3, 2); ctx.fill();
  } else {
    ctx.save();
    circle(ctx, 1, 0, 10.5); ctx.clip();
    ctx.fillStyle = av.hairColor;
    circle(ctx, -5, 0, 10.5); ctx.fill();
    ctx.restore();
    if (av.hair === 'spiky') {
      ctx.fillStyle = av.hairColor;
      for (let a = Math.PI - 1.4; a <= Math.PI + 1.41; a += 0.47) {
        poly(ctx, [
          1 + Math.cos(a - 0.22) * 9, Math.sin(a - 0.22) * 9,
          1 + Math.cos(a) * 15, Math.sin(a) * 15,
          1 + Math.cos(a + 0.22) * 9, Math.sin(a + 0.22) * 9,
        ]);
        ctx.fill();
      }
    }
  }

  // hands: both on the spear, which runs along the right side
  ctx.fillStyle = av.skin;
  ctx.strokeStyle = shade(av.skin, -0.3);
  circle(ctx, 2 + reach, 11, 4); ctx.fill(); ctx.stroke();
  circle(ctx, 13 + reach, 9.5, 4); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- Spears ----------

const SPEAR_SIDE = 10; // spear runs alongside the right hand

// Distances along the facing direction, measured from the spear's side line.
function spearGeometry(w, ext) {
  const tip = 30 + w.reach * (0.35 + 0.65 * ext);
  return { tip, butt: tip - (50 + w.reach * 0.8) };
}

function drawSpear(ctx, w, x, y, angle, ext, time = 0) {
  const { tip, butt } = spearGeometry(w, ext);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(0, SPEAR_SIDE);

  if (ext > 0.4) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = w.width;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tip - w.reach * 0.6, 0); ctx.lineTo(tip, 0); ctx.stroke();
  }
  if (w.glow) { ctx.shadowColor = w.glow; ctx.shadowBlur = 12 + Math.sin(time * 8) * 4; }

  ctx.strokeStyle = w.shaft;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(butt, 0); ctx.lineTo(tip - 12, 0); ctx.stroke();

  ctx.fillStyle = w.tip;
  ctx.strokeStyle = w.tip;
  if (w.style === 'trident') {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tip - 16, -9); ctx.lineTo(tip - 16, 9);
    for (const py of [-9, 0, 9]) { ctx.moveTo(tip - 16, py); ctx.lineTo(tip - 3, py); }
    ctx.stroke();
    for (const py of [-9, 0, 9]) { poly(ctx, [tip + 2, py, tip - 4, py - 3, tip - 4, py + 3]); ctx.fill(); }
  } else if (w.style === 'halberd') {
    poly(ctx, [tip, 0, tip - 14, -4, tip - 14, 4]); ctx.fill();
    poly(ctx, [tip - 30, -2, tip - 26, -17, tip - 12, -14, tip - 14, -2]); ctx.fill();
    poly(ctx, [tip - 26, 2, tip - 22, 9, tip - 18, 2]); ctx.fill();
  } else {
    poly(ctx, [tip + 2, 0, tip - 14, -5.5, tip - 10, 0, tip - 14, 5.5]); ctx.fill();
  }
  ctx.restore();
}

// ---------- Enemies (drawn facing +x, rotated toward e.face) ----------

function drawEyes(ctx, x, spread, size, color = '#111') {
  ctx.fillStyle = color;
  circle(ctx, x, -spread, size); ctx.fill();
  circle(ctx, x, spread, size); ctx.fill();
}

function drawEnemy(ctx, e, time) {
  const t = e.type;
  const r = e.r;
  const col = e.hurtT > 0 ? '#ffffff' : t.color;
  const dark = shade(t.color, -0.4);
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.spawnT > 0) ctx.globalAlpha = 1 - e.spawnT / 0.5;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, 0, r * 0.45, r * 1.05, r * 0.7); ctx.fill();

  ctx.save();
  ctx.rotate(e.face);
  ctx.lineWidth = 2;
  ctx.strokeStyle = dark;
  switch (t.id) {
    case 'slime': {
      const sq = 1 + Math.sin(time * 6 + e.seed) * 0.08;
      ctx.fillStyle = col;
      ellipse(ctx, 0, 0, r * sq, r / sq); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ellipse(ctx, -r * 0.3, -r * 0.35, r * 0.3, r * 0.2); ctx.fill();
      drawEyes(ctx, r * 0.45, r * 0.32, 2.5);
      break;
    }
    case 'goblin': {
      ctx.fillStyle = col;
      poly(ctx, [0, -r * 0.6, -r * 0.2, -r * 1.6, r * 0.4, -r * 0.7]); ctx.fill();
      poly(ctx, [0, r * 0.6, -r * 0.2, r * 1.6, r * 0.4, r * 0.7]); ctx.fill();
      circle(ctx, 0, 0, r); ctx.fill(); ctx.stroke();
      drawEyes(ctx, r * 0.5, r * 0.35, 2.5, '#ffdf3a');
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(r * 0.3, r * 0.9); ctx.lineTo(r * 1.4, r * 1.1); ctx.stroke();
      break;
    }
    case 'wolf': {
      ctx.fillStyle = col;
      const wag = Math.sin(time * 10 + e.seed) * 0.4;
      ctx.save(); ctx.translate(-r * 1.1, 0); ctx.rotate(wag);
      ellipse(ctx, -r * 0.4, 0, r * 0.6, r * 0.22); ctx.fill();
      ctx.restore();
      ellipse(ctx, -r * 0.2, 0, r * 1.15, r * 0.7); ctx.fill(); ctx.stroke();
      circle(ctx, r * 0.85, 0, r * 0.55); ctx.fill(); ctx.stroke();
      poly(ctx, [r * 0.7, -r * 0.35, r * 0.5, -r * 0.85, r * 0.95, -r * 0.45]); ctx.fill();
      poly(ctx, [r * 0.7, r * 0.35, r * 0.5, r * 0.85, r * 0.95, r * 0.45]); ctx.fill();
      drawEyes(ctx, r * 1.1, r * 0.22, 2, '#ffcf3a');
      break;
    }
    case 'skeleton': {
      ctx.fillStyle = col;
      circle(ctx, 0, 0, r); ctx.fill(); ctx.stroke();
      drawEyes(ctx, r * 0.45, r * 0.35, 3.2, '#2a2420');
      ctx.strokeStyle = '#7a5a32'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r * 0.8, 0, r * 1.1, -1.1, 1.1); ctx.stroke();
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r * 0.8 + Math.cos(-1.1) * r * 1.1, Math.sin(-1.1) * r * 1.1);
      ctx.lineTo(r * 0.8 + Math.cos(1.1) * r * 1.1, Math.sin(1.1) * r * 1.1);
      ctx.stroke();
      break;
    }
    case 'orc': {
      ctx.fillStyle = col;
      circle(ctx, 0, 0, r); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(t.color, -0.2);
      circle(ctx, -r * 0.1, -r * 0.85, r * 0.4); ctx.fill();
      circle(ctx, -r * 0.1, r * 0.85, r * 0.4); ctx.fill();
      drawEyes(ctx, r * 0.5, r * 0.3, 3, '#ff3a2a');
      ctx.fillStyle = '#f5efd8';
      poly(ctx, [r * 0.75, -r * 0.3, r * 1.15, -r * 0.4, r * 0.8, -r * 0.1]); ctx.fill();
      poly(ctx, [r * 0.75, r * 0.3, r * 1.15, r * 0.4, r * 0.8, r * 0.1]); ctx.fill();
      break;
    }
    case 'wraith': {
      ctx.globalAlpha *= 0.85;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
      for (let i = 0; i <= 6; i++) {
        const py = r - (i / 6) * r * 2;
        ctx.lineTo(-r * 1.4 + Math.sin(time * 8 + i + e.seed) * 4 - (i % 2) * 6, py);
      }
      ctx.closePath(); ctx.fill();
      drawEyes(ctx, r * 0.45, r * 0.35, 3, '#1a4a8a');
      break;
    }
    case 'dragonling': {
      const flap = Math.sin(time * 12 + e.seed) * 0.35;
      ctx.fillStyle = shade(t.color, -0.15);
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * flap);
        poly(ctx, [0, side * r * 0.4, -r * 0.6, side * r * 2, r * 0.4, side * r * 1.4]); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = col;
      ellipse(ctx, 0, 0, r * 1.1, r * 0.75); ctx.fill(); ctx.stroke();
      circle(ctx, r * 1.0, 0, r * 0.5); ctx.fill(); ctx.stroke();
      drawEyes(ctx, r * 1.2, r * 0.2, 2.2, '#ffe14a');
      break;
    }
  }
  ctx.restore();

  if (e.slowT > 0) {
    ctx.strokeStyle = 'rgba(140,220,255,0.8)'; ctx.lineWidth = 2;
    circle(ctx, 0, 0, r + 4); ctx.stroke();
  }
  if (e.hp < e.maxHp) {
    const bw = Math.max(26, r * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-bw / 2, -r - 12, bw, 5);
    ctx.fillStyle = '#e8473a';
    ctx.fillRect(-bw / 2, -r - 12, bw * Math.max(0, e.hp / e.maxHp), 5);
  }
  ctx.restore();
}

// ---------- Scenery ----------

function drawDecor(ctx, d) {
  const s = d.size;
  switch (d.kind) {
    case 'tree':
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ellipse(ctx, 4, 6, s * 1.1, s * 0.8); ctx.fill();
      ctx.fillStyle = '#2e5a28'; circle(ctx, 0, 0, s); ctx.fill();
      ctx.fillStyle = '#3d7a33'; circle(ctx, -s * 0.25, -s * 0.25, s * 0.7); ctx.fill();
      ctx.fillStyle = '#4f9440'; circle(ctx, -s * 0.4, -s * 0.4, s * 0.35); ctx.fill();
      break;
    case 'bush':
      ctx.fillStyle = '#3f7d36';
      circle(ctx, 0, 0, s * 0.6); ctx.fill();
      circle(ctx, s * 0.5, s * 0.1, s * 0.45); ctx.fill();
      circle(ctx, -s * 0.5, s * 0.15, s * 0.45); ctx.fill();
      break;
    case 'rock':
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ellipse(ctx, 3, 4, s, s * 0.7); ctx.fill();
      ctx.fillStyle = '#7d7a74'; ellipse(ctx, 0, 0, s, s * 0.75); ctx.fill();
      ctx.fillStyle = '#9a978f'; ellipse(ctx, -s * 0.25, -s * 0.2, s * 0.5, s * 0.35); ctx.fill();
      break;
    case 'grass':
      ctx.strokeStyle = 'rgba(30,70,20,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 4, 0); ctx.lineTo(i * 6, -s * 0.6); }
      ctx.stroke();
      break;
    case 'flower':
      ctx.fillStyle = d.color; circle(ctx, 0, 0, 3.5); ctx.fill();
      ctx.fillStyle = '#ffe66a'; circle(ctx, 0, 0, 1.5); ctx.fill();
      break;
    case 'bone':
      ctx.strokeStyle = '#efe9d6'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.5, 0); ctx.lineTo(s * 0.5, s * 0.2); ctx.stroke();
      ctx.fillStyle = '#efe9d6';
      circle(ctx, -s * 0.5, 0, 3); ctx.fill(); circle(ctx, s * 0.5, s * 0.2, 3); ctx.fill();
      break;
    case 'cactus':
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ellipse(ctx, 3, 4, s * 0.6, s * 0.4); ctx.fill();
      ctx.fillStyle = '#4c8a3c';
      circle(ctx, 0, 0, s * 0.45); ctx.fill();
      circle(ctx, s * 0.55, -s * 0.1, s * 0.25); ctx.fill();
      circle(ctx, -s * 0.5, s * 0.15, s * 0.22); ctx.fill();
      break;
    case 'ice':
      ctx.fillStyle = 'rgba(220,245,255,0.85)';
      poly(ctx, [0, -s, s * 0.7, -s * 0.2, s * 0.4, s * 0.7, -s * 0.5, s * 0.6, -s * 0.8, -s * 0.3]); ctx.fill();
      ctx.strokeStyle = 'rgba(120,180,210,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
      break;
    case 'lava':
      ctx.fillStyle = '#ff6a1a'; ellipse(ctx, 0, 0, s, s * 0.6); ctx.fill();
      ctx.fillStyle = '#ffc04a'; ellipse(ctx, -s * 0.2, -s * 0.1, s * 0.45, s * 0.25); ctx.fill();
      break;
    case 'tent':
      ctx.fillStyle = '#a0643a';
      poly(ctx, [-s, s * 0.7, 0, -s * 0.8, s, s * 0.7]); ctx.fill();
      ctx.fillStyle = '#5a3418';
      poly(ctx, [-s * 0.25, s * 0.7, 0, s * 0.1, s * 0.25, s * 0.7]); ctx.fill();
      break;
    case 'spikes':
      ctx.fillStyle = '#5a4030';
      for (let i = -1; i <= 1; i++) { poly(ctx, [i * 8 - 4, 4, i * 8, -s * 0.8, i * 8 + 4, 4]); ctx.fill(); }
      break;
  }
}

// A small market stall. Locked shops are drawn faded with a padlock.
function drawShop(ctx, x, y, name, owned, flagColor, time) {
  ctx.save();
  ctx.translate(x, y);
  if (!owned) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-44, -26, 96, 70);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(-46, -32, 92, 64);
  ctx.fillStyle = owned ? '#b8402e' : '#666';
  ctx.fillRect(-50, -36, 100, 46);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-50, -13); ctx.lineTo(50, -13); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f1e6c8' : (owned ? '#d8553f' : '#888');
    ctx.fillRect(-50 + i * 20, 10, 20, 10);
  }
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(-12, 20, 24, 12);

  // ownership flag
  ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(56, 30); ctx.lineTo(56, -50); ctx.stroke();
  if (owned) {
    const wave = Math.sin(time * 5) * 3;
    ctx.fillStyle = flagColor;
    poly(ctx, [56, -50, 82, -44 + wave, 56, -36]); ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.fillStyle = owned ? '#ffe9a8' : '#ccc';
  const label = owned ? name : `🔒 ${name}`;
  ctx.strokeText(label, 0, -46); ctx.fillText(label, 0, -46);
  ctx.restore();
}
