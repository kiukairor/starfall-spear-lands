// "Shiyo", the game in the Pocket Hoshi of 1989. All of it is made here: figure, land, letters, sound. 160 x 144 points, four greens.
import { LEVELS, ROWS } from './pocket-map.js';
export const PAL = ['#d9e6a3', '#8fb163', '#3c6b41', '#13261a'], W = 160, H = 144, T = 8; const TOP = 16;
const pix = s => s.trim().split('\n').map(r => r.trim());
// a round creature with one leaf on its head and a scarf that is too long
const SH = { stand: pix(`
......33....
.....3223...
......3.....
...333333...
..30000003..
.3000000003.
.3003003003.
.3003003003.
.3000000003.
.3222222223.
..30000003..
..33....33..`), run: pix(`
.....33.....
....3223....
......3.....
...333333...
..30000003..
.3000000003.
.3003003003.
.3003003003.
22000000003.
.2222222223.
..30000033..
...33.......`), jump: pix(`
.......33...
......3223..
......3.....
...333333...
..30000003..
.3000000003.
.3003003003.
.3000000003.
.3000330003.
22222222223.
2.33000033..
............`), front: pix(`
......33....
.....3223...
......3.....
...333333...
..30000003..
.3000000003.
.3030000303.
.3030000303.
.3000330003.
.3222222223.
..30000003..
..33....33..`) };
const BUG = [pix(`
....33..
..3223..
.322223.
32222223
30322223
33333333
.3.33.3.`), pix(`
........
..33333.
.322223.
32222223
30322223
33333333
3..33..3`)];
// letters: 5 x 5 points each
const F = {}; { const src = { A: '01110 10001 11111 10001 10001', B: '11110 10001 11110 10001 11110', C: '01111 10000 10000 10000 01111', D: '11110 10001 10001 10001 11110', E: '11111 10000 11110 10000 11111', F: '11111 10000 11110 10000 10000', G: '01111 10000 10011 10001 01111', H: '10001 10001 11111 10001 10001', I: '01110 00100 00100 00100 01110', J: '00111 00010 00010 10010 01100', K: '10001 10010 11100 10010 10001', L: '10000 10000 10000 10000 11111', M: '10001 11011 10101 10001 10001', N: '10001 11001 10101 10011 10001', O: '01110 10001 10001 10001 01110', P: '11110 10001 11110 10000 10000', Q: '01110 10001 10101 10010 01101', R: '11110 10001 11110 10010 10001', S: '01111 10000 01110 00001 11110', T: '11111 00100 00100 00100 00100', U: '10001 10001 10001 10001 01110', V: '10001 10001 10001 01010 00100', W: '10001 10001 10101 11011 10001', X: '10001 01010 00100 01010 10001', Y: '10001 01010 00100 00100 00100', Z: '11111 00010 00100 01000 11111', 0: '01110 10011 10101 11001 01110', 1: '00100 01100 00100 00100 01110', 2: '11110 00001 01110 10000 11111', 3: '11110 00001 00110 00001 11110', 4: '10010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 11110', 6: '01110 10000 11110 10001 01110', 7: '11111 00001 00010 00100 00100', 8: '01110 10001 01110 10001 01110', 9: '01110 10001 01111 00001 01110', '.': '00000 00000 00000 00000 00100', ',': '00000 00000 00000 00100 01000', '?': '01110 10001 00110 00000 00100', '!': '00100 00100 00100 00000 00100', ':': '00000 00100 00000 00100 00000', '-': '00000 00000 01110 00000 00000', "'": '00100 00100 00000 00000 00000', '>': '01000 00100 00010 00100 01000' }; for (const k in src) F[k] = src[k].split(' '); }
export class Pocket {
  constructor(o = {}) { this.on = o; this.t = 0; this.mode = 'title'; this.pick = 0; this.buttons = 0; this.was = {}; this.level = 0; this.done = !!o.done; this.talk = null; this.over = false; this.note = 0; }
  sound(k) { this.on.sound?.(k); }
  load(i, secret = false, at = null) { this.level = i; const L = LEVELS[i]; this.secret = secret; this.g = (secret ? L.secret : L.map).map(r => [...r]); this.w = this.g[0].length; this.bugs = []; this.bits = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < this.w; x++) if (this.g[y][x] === 'b') { this.g[y][x] = ' '; this.bugs.push({ x: x * T, y: y * T + 1, v: -.35, d: 0 }); } const p = at || { x: 20, y: 60 }; this.p = { x: p.x, y: p.y, vx: 0, vy: 0, dir: 1, ground: 0, coy: 0, buf: 0, hold: 0 }; if (!secret && !at) this.flag = { x: 20, y: 60 }; this.cx = this.p.x - 60; this.mode = 'play'; this.hurt = 0; this.card = at ? 0 : 80; }
  cell(x, y) { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 ? '#' : i >= this.w || j < 0 ? ' ' : j >= ROWS ? ' ' : this.g[j][i]; }
  hard(k) { return k === '#' || k === 'D' || k === 'd' || k === 's'; }
  // n: left right jump down. All numbers are points for each sixtieth of a second
  tick(n) { this.t++; const go = k => n[k] && !this.was[k], jump = go('jump'), down = n.down; const hit = { jump, up: go('up'), down: go('down') }; const p0 = { ...n }; if (this.mode === 'title') { if (hit.up || hit.down) { this.pick ^= 1; this.sound('blip'); } if (hit.jump) { if (this.pick) { this.note = 150; this.sound('no'); this.on.locked?.(); } else { this.buttons = 0; this.sound('go'); this.load(0); } } if (this.note) this.note--; }
    else if (this.mode === 'talk') { const q = this.talk; q.n += .4; const s = q.L[q.i]; if (hit.jump) { if (q.n < s.length) q.n = s.length; else { q.i++; q.n = 0; this.sound('blip'); if (q.i >= q.L.length) { this.talk = null; q.then(); } } } else if (q.n < s.length && this.t % 6 === 0) this.sound('talk'); }
    else if (this.mode === 'slide') { this.s++; this.p.y += .5; if (this.s > 34) this.after(); }
    else if (this.mode === 'play') this.play(n, jump, down); this.was = p0; }
  play(n, jump, down) { const p = this.p; if (this.card) this.card--; if (this.hurt) { if (++this.hurt > 34) { const b = this.buttons, f = this.flag; this.load(this.level, this.secret, this.secret ? null : { ...f }); this.flag = f; this.buttons = Math.max(0, b - 3); } return; }
    const ax = (n.right ? 1 : 0) - (n.left ? 1 : 0); p.vx += (ax * 1.35 - p.vx) * (p.ground ? .22 : .12); if (Math.abs(p.vx) < .03) p.vx = 0; if (ax) p.dir = ax; p.coy = p.ground ? 7 : Math.max(0, p.coy - 1); p.buf = jump ? 7 : Math.max(0, p.buf - 1); if (p.buf && p.coy) { p.vy = -3.9; p.ground = 0; p.coy = p.buf = 0; p.hold = 1; this.sound('jump'); } if (!n.jump && p.vy < -1.6 && p.hold) { p.vy = -1.6; p.hold = 0; } p.vy = Math.min(4, p.vy + .22);
    // sideways, then up and down. The body is 8 wide and 11 high
    let x = p.x + p.vx; const side = p.vx > 0 ? x + 4 : x - 4; if (p.vx && [1, 6, 10.5].some(d => this.hard(this.cell(side, p.y - d)))) { x = p.vx > 0 ? Math.floor(side / T) * T - 4.01 : (Math.floor(side / T) + 1) * T + 4.01; p.vx = 0; } p.x = Math.max(5, x); let y = p.y + p.vy; p.ground = 0; if (p.vy >= 0) { for (const d of [-3.5, 3.5]) { const k = this.cell(p.x + d, y), row = Math.floor(y / T) * T; if (this.hard(k) || k === '=' && p.y <= row + .01 && !down) { if (k === 's' && p.vy > .5) { p.vy = -5.6; p.hold = 0; y = row; this.sound('spring'); break; } y = row; p.vy = 0; p.ground = 1; if ((k === 'D' || k === 'd') && down) return this.slide(k); } } } else if ([-3, 3].some(d => this.hard(this.cell(p.x + d, y - 11)))) { p.vy = 0; y = p.y; } p.y = y;
    if (p.y > ROWS * T + 20) return this.ouch(); for (const [dx, dy] of [[-3, -2], [3, -2], [0, -8], [-3, -9], [3, -9]]) { const i = Math.floor((p.x + dx) / T), j = Math.floor((p.y + dy) / T), k = this.g[j]?.[i]; if (k === 'o') { this.g[j][i] = ' '; this.buttons++; this.sound('coin'); } else if (k === 'F') { this.g[j][i] = 'f'; this.flag = { x: i * T + 4, y: (j + 1) * T }; this.sound('flag'); } else if (k === '^' && dy === -2) return this.ouch(); }
    for (const b of this.card > 20 ? [] : this.bugs) { if (b.d) { b.d++; continue; } if (Math.abs(b.x - p.x) > 130) continue; const e = b.v > 0 ? b.x + 8 : b.x; if (this.hard(this.cell(e + b.v * 2, b.y + 4)) || !this.hard(this.cell(e + b.v * 2, b.y + 9)) && this.cell(e + b.v * 2, b.y + 9) !== '=') b.v *= -1; b.x += b.v; if (Math.abs(b.x + 4 - p.x) < 7 && p.y > b.y && p.y - 11 < b.y + 7) { if (p.vy > .3 && p.y < b.y + 6) { b.d = 1; p.vy = n.jump ? -3.7 : -2.4; p.hold = 1; this.sound('stomp'); } else return this.ouch(); } }
    this.bugs = this.bugs.filter(b => b.d < 20); }
  ouch() { this.hurt = 1; this.sound('ouch'); }
  slide(k) { this.mode = 'slide'; this.s = 0; this.sound('slide'); const x = Math.floor(this.p.x / T); this.p.x = (this.cell(this.p.x - 8, this.p.y + 1) === k ? x : x + 1) * T; this.p.vx = 0; this.after = () => { if (k === 'd') { const f = this.flag; this.load(this.level, true, { x: 20, y: 90 }); this.flag = f; return; } if (this.secret) { this.load(this.level); let u = null; this.g.forEach((r, j) => r.forEach((c, i) => { if (c === 'u') u = { x: i * T + 4, y: (j + 1) * T }; })); this.p.x = u.x; this.p.y = u.y; this.flag = u; this.cx = u.x - 60; this.card = 0; return; } this.won(); }; }
  say(L, then) { this.mode = 'talk'; this.talk = { L, i: 0, n: 0, then }; }
  won() { const i = this.level; if (i === 0) { this.on.hello?.(); this.say(['...', 'HELLO?', 'IS SOMEBODY THERE?', 'I CAN SEE TWO THUMBS.', 'PLEASE GO ON.'], () => this.load(1)); } else if (i === 1) this.say(['YOU ARE STILL THERE.', 'GOOD. IT GETS DARK NOW.'], () => this.load(2)); else this.say(['THAT WAS ALL HE MADE.', 'THIS IS NOT ONLY A GAME.', 'I LIVE HERE. IT IS REAL.', 'THE DOOR IS IN NEW YORK.', 'PLEASE COME.'], () => { this.done = true; this.mode = 'title'; this.on.done?.(); }); }
  // ---- the picture
  rect(c, x, y, w, h, k) { c.fillStyle = PAL[k]; c.fillRect(Math.round(x), Math.round(y), w, h); }
  art(c, S, x, y, flip) { x = Math.round(x); y = Math.round(y); S.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[flip ? r.length - 1 - i : i]; if (k !== '.') { c.fillStyle = PAL[k]; c.fillRect(x + i, y + j, 1, 1); } } }); }
  text(c, s, x, y, k = 3, mid) { s = s.toUpperCase(); if (mid) x -= s.length * 3; c.fillStyle = PAL[k]; for (const q of s) { const G = F[q]; if (G) G.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') c.fillRect(Math.round(x) + i, y + j, 1, 1); }); x += 6; } }
  draw(c) { this.rect(c, 0, 0, W, H, 0); if (this.mode === 'title') return this.title(c); if (this.mode === 'talk') return this.speak(c); const p = this.p; this.cx += (Math.max(0, Math.min(this.w * T - W, p.x - 66 + p.dir * 10)) - this.cx) * .12; const cx = Math.round(this.cx), sky = this.secret ? 'dark' : LEVELS[this.level].sky;
    if (sky === 'dark') { this.rect(c, 0, TOP, W, H, 2); for (let i = 0; i < 9; i++) { const x = ((i * 47 - cx * .3) % 190 + 190) % 190 - 15; this.rect(c, x, 30 + i * 37 % 60, 2, 2, 1); } for (let i = 0; i < 4; i++) { const x = ((i * 70 - cx * .5) % 280 + 280) % 280 - 40; this.rect(c, x, TOP, 9, 50, 3); } } else if (sky === 'books') { for (let i = 0; i < 26; i++) { const x = ((i * 13 - cx * .35) % 338 + 338) % 338 - 20, h = 44 + i * 29 % 30; this.rect(c, x, 104 - h, 11, h + 40, 1); this.rect(c, x + 2, 110 - h, 7, 2, 0); this.rect(c, x + 2, 114 - h, 7, 1, 0); } } else { for (let i = 0; i < 3; i++) { const x = ((i * 120 - cx * .3) % 360 + 360) % 360 - 60; this.rect(c, x, 34, 44, 50, 1); this.rect(c, x + 3, 37, 18, 21, 0); this.rect(c, x + 23, 37, 18, 21, 0); this.rect(c, x + 3, 60, 18, 21, 0); this.rect(c, x + 23, 60, 18, 21, 0); } }
    const dk = sky === 'dark'; for (let j = 0; j < ROWS; j++) for (let i = Math.floor(cx / T); i <= (cx + W) / T; i++) { const k = this.g[j]?.[i], x = i * T - cx, y = TOP + j * T; if (!k || k === ' ') continue; if (k === '#') { const top = this.g[j - 1]?.[i] !== '#'; this.rect(c, x, y, 8, 8, dk ? 3 : 2); if (top) { this.rect(c, x, y, 8, 1, 3); this.rect(c, x, y + 1, 8, 2, dk ? 1 : 0); this.rect(c, x, y + 3, 8, 1, 3); } else if ((i + j) % 2) this.rect(c, x + 1, y + 3, 4, 1, dk ? 2 : 3); } else if (k === '=') { this.rect(c, x, y, 8, 3, 3); this.rect(c, x, y + 1, 8, 1, 1); } else if (k === 'o') { const s = Math.abs(Math.sin(this.t * .07 + i)) * 3 | 0; this.rect(c, x + 1 + s, y + 1, 6 - 2 * s, 6, 3); if (s < 2) { this.rect(c, x + 2 + s, y + 2, 4 - 2 * s, 4, 0); this.rect(c, x + 3, y + 3, 1, 1, 3); this.rect(c, x + 4, y + 4, 1, 1, 3); } } else if (k === '^') { for (const d of [1, 4]) { this.rect(c, x + d, y + 3, 1, 5, dk ? 0 : 3); this.rect(c, x + d - 1, y + 7, 3, 1, dk ? 0 : 3); } } else if (k === 's') { this.rect(c, x, y, 8, 2, 3); for (let q = 0; q < 3; q++) this.rect(c, x + 1 + q % 2, y + 2 + q * 2, 5, 1, 3); } else if (k === 'F' || k === 'f') { this.rect(c, x + 1, y - 6, 1, 14, dk ? 0 : 3); this.rect(c, x + 2, y - (k === 'f' ? 6 : -1), 6, 4, k === 'f' ? 3 : 1); } else if (k === 'D' || k === 'd') { const l = this.g[j][i - 1] === k, u = this.g[j - 1]?.[i] === k; this.rect(c, x, y, 8, 8, 1); this.rect(c, l ? x + 7 : x, y, 1, 8, 3); this.rect(c, l ? x + 3 : x + 3, y, 2, 8, 2); if (!u) { this.rect(c, l ? x : x - 1, y, 9, 4, 3); this.rect(c, l ? x : x, y + 1, 8, 2, k === 'D' ? 0 : 1); } } }
    for (const b of this.bugs) b.d ? this.rect(c, b.x - cx, TOP + b.y + 5, 8, 2, 3) : this.art(c, BUG[this.t >> 3 & 1], b.x - cx, TOP + b.y, b.v > 0);
    { const S = !p.ground ? SH.jump : Math.abs(p.vx) > .2 && this.t >> 2 & 1 ? SH.run : SH.stand, y = TOP + p.y - 12 + (this.hurt ? -Math.sin(this.hurt / 34 * 3.6) * 26 : 0); if (this.mode === 'slide') { c.save(); c.beginPath(); c.rect(0, 0, W, TOP + Math.floor((this.p.y - this.s * .5) / T) * T); c.clip(); this.art(c, SH.stand, p.x - 6 - cx, y); c.restore(); } else this.art(c, S, p.x - 6 - cx, y, p.dir < 0); }
    this.rect(c, 0, 0, W, TOP - 1, 3); this.text(c, 'BUTTONS ' + this.buttons, 5, 5, 0); this.text(c, (this.secret ? 'SECRET' : LEVELS[this.level].name), W - 5 - (this.secret ? 6 : LEVELS[this.level].name.length) * 6, 5, 1); if (this.card) { this.rect(c, 24, 56, 112, 26, 3); this.rect(c, 26, 58, 108, 22, 0); this.text(c, LEVELS[this.level].name, 80, 66, 3, 1); } }
  title(c) { for (let i = 0; i < 9; i++) this.rect(c, i * 20 - (this.t * .2 % 20), 100 + i * 7 % 13, 16, 50, 1); this.rect(c, 0, 118, W, 30, 2); this.rect(c, 0, 118, W, 2, 3); const z = 'SHIYO', big = 4; c.fillStyle = PAL[3]; [...z].forEach((q, n) => F[q].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') c.fillRect(22 + n * 24 + i * big, 14 + j * big + (Math.sin(this.t * .05 + n) * 1.6 | 0), big, big); })); this.text(c, 'HOSHI 1989', 80, 42, 2, 1); this.art(c, this.t % 200 < 12 ? SH.jump : SH.front, 74, 106); this.rect(c, 26, 56, 108, 38, 3); this.rect(c, 28, 58, 104, 34, 0); this.text(c, '1  SHIYO', 46, 65); this.text(c, '2  4:12', 46, 79); this.text(c, '>', 34, this.pick ? 79 : 65); if (this.pick) this.text(c, 'LOCKED', 92, 79, 1); if (this.note) { this.rect(c, 12, 60, 136, 28, 3); this.text(c, 'NOT HERE. NOT YET.', 80, 72, 0, 1); } }
  speak(c) { const q = this.talk, s = q.L[Math.min(q.i, q.L.length - 1)].slice(0, Math.floor(q.n)); this.rect(c, 0, 0, W, H, 3); this.rect(c, 40, 22, 80, 62, 2); this.rect(c, 0, 84, W, 2, 1); c.save(); c.translate(80 - 24, 34); c.scale(4, 4); this.art(c, SH.front, 0, 0); c.restore(); this.text(c, s, 80, 104, 0, 1); if (q.n > s.length && this.t >> 4 & 1) this.rect(c, 78, 122, 4, 3, 1); }
}
