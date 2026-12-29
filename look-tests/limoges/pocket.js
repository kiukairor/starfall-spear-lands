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
const MOTH = [pix(`
33....33
3233.323
.323323.
..3003..
..3333..
...33...`), pix(`
........
........
33.33.33
32300323
.333333.
...33...`)], FROG = [pix(`
..3..3..
.303303.
.333333.
32222223
32222223
33.33.33`), pix(`
..3..3..
.303303.
.333333.
.322223.
3.3333.3
3......3
.3....3.`)], HEART = pix(`
.33.33.
3303333
3333333
.33333.
..333..
...3...`), KING = pix(`
......3..3..3.............
......33.33.33............
......33333333......333...
.....3333333333....3...3..
....333333333333...3...3..
..33222222222222333.333...
.3222233222233222233.3....
.322223322223322222233....
322222222222222222222233..
322332222332222332222223..
322332222332222332222223..
3222222222222222222222223.
33333333333333333333333333
3000333333333333333333333.
3030333333333333333333333.
3000333333333333333333333.
.33333333333333333333333..
..333..333......333..333..
..3.3..3.3......3.3..3.3..
..333..333......333..333..`);
// letters: 5 x 5 points each
const F = {}; { const src = { A: '01110 10001 11111 10001 10001', B: '11110 10001 11110 10001 11110', C: '01111 10000 10000 10000 01111', D: '11110 10001 10001 10001 11110', E: '11111 10000 11110 10000 11111', F: '11111 10000 11110 10000 10000', G: '01111 10000 10011 10001 01111', H: '10001 10001 11111 10001 10001', I: '01110 00100 00100 00100 01110', J: '00111 00010 00010 10010 01100', K: '10001 10010 11100 10010 10001', L: '10000 10000 10000 10000 11111', M: '10001 11011 10101 10001 10001', N: '10001 11001 10101 10011 10001', O: '01110 10001 10001 10001 01110', P: '11110 10001 11110 10000 10000', Q: '01110 10001 10101 10010 01101', R: '11110 10001 11110 10010 10001', S: '01111 10000 01110 00001 11110', T: '11111 00100 00100 00100 00100', U: '10001 10001 10001 10001 01110', V: '10001 10001 10001 01010 00100', W: '10001 10001 10101 11011 10001', X: '10001 01010 00100 01010 10001', Y: '10001 01010 00100 00100 00100', Z: '11111 00010 00100 01000 11111', 0: '01110 10011 10101 11001 01110', 1: '00100 01100 00100 00100 01110', 2: '11110 00001 01110 10000 11111', 3: '11110 00001 00110 00001 11110', 4: '10010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 11110', 6: '01110 10000 11110 10001 01110', 7: '11111 00001 00010 00100 00100', 8: '01110 10001 01110 10001 01110', 9: '01110 10001 01111 00001 01110', '.': '00000 00000 00000 00000 00100', ',': '00000 00000 00000 00100 01000', '?': '01110 10001 00110 00000 00100', '!': '00100 00100 00100 00000 00100', ':': '00000 00100 00000 00100 00000', '-': '00000 00000 01110 00000 00000', "'": '00100 00100 00000 00000 00000', '>': '01000 00100 00010 00100 01000' }; for (const k in src) F[k] = src[k].split(' '); }
export class Pocket {
  constructor(o = {}) { this.on = o; this.t = 0; this.mode = 'title'; this.pick = 0; this.buttons = 0; this.was = {}; this.level = 0; this.done = !!o.done; this.talk = null; this.over = false; this.note = 0; this.can = { leaf: 0, dash: 0, heart: 0, ...(o.can || {}) }; this.from = o.from || 0; this.life = 3; }
  sound(k) { this.on.sound?.(k); }
  load(i, secret = false, at = null) { this.level = i; const L = LEVELS[i]; this.secret = secret; this.g = (secret ? L.secret : L.map).map(r => [...r]); this.w = this.g[0].length; this.bugs = []; this.bits = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < this.w; x++) if (this.g[y][x] === 'b') { this.g[y][x] = ' '; this.bugs.push({ x: x * T, y: y * T + 1, v: -.35, d: 0 }); } this.lifts = []; this.waves = []; this.fall = {}; this.boss = null; for (let y = 0; y < ROWS; y++) for (let x = 0; x < this.w; x++) { const k = this.g[y][x], X = x * T, Y = y * T; if (k === 'm') this.bugs.push({ k: 'm', x: X, y: Y, x0: X, y0: Y, v: -.45, d: 0 }); else if (k === 'j') this.bugs.push({ k: 'j', x: X, y: Y + 2, v: -.8, vy: 0, d: 0, t: 40 }); else if (k === 'M' || k === 'V') this.lifts.push({ k, x0: X, y0: Y, x: X, y: Y, w: 28, ph: x * .7 }); else if (k === 'K') this.boss = { x: X, y: Y + T, vx: 0, vy: 0, hp: 4, st: 'sleep', t: 0, n: 0, dir: -1 }; else continue; this.g[y][x] = ' '; } const p = at || { x: 20, y: 60 }; this.p = { x: p.x, y: p.y, vx: 0, vy: 0, dir: 1, ground: 0, coy: 0, buf: 0, hold: 0 }; if (!secret && !at) this.flag = { x: 20, y: 60 }; this.p.dash = this.p.cool = this.p.safe = 0; this.p.on = null; this.cx = this.p.x - 60; this.mode = 'play'; this.hurt = 0; this.pt = 0; if (!at) this.life = this.max; this.card = at ? 0 : 80; }
  // a second game with the same state, to try things out (the test robots do)
  copy() { const c = new Pocket(), o = {}; for (const k of Object.keys(this)) if (typeof this[k] !== 'function' && k !== 'on' && k !== 'g') o[k] = this[k]; Object.assign(c, structuredClone(o)); c.g = this.g.map(r => r.slice()); c.on = { classic: this.on.classic }; c.won = () => { c.end = 1; }; return c; }
  get max() { return 3 + (this.can.heart ? 1 : 0); }
  cell(x, y) { const i = Math.floor(x / T), j = Math.floor(y / T); return i < 0 ? '#' : i >= this.w || j < 0 ? ' ' : j >= ROWS ? ' ' : this.g[j][i]; }
  hard(k) { return k === '#' || k === 'D' || k === 'd' || k === 's' || k === '%' || k === '~'; }
  // n: left right jump down. All numbers are points for each sixtieth of a second
  tick(n) { this.t++; const go = k => n[k] && !this.was[k], jump = go('jump'), down = n.down; const hit = { jump, up: go('up'), down: go('down') }; const p0 = { ...n }; if (this.mode === 'title') { if (hit.up || hit.down) { this.pick ^= 1; this.sound('blip'); } if (hit.jump) { if (this.pick) { this.note = 150; this.sound('no'); this.on.locked?.(); } else { this.buttons = 0; this.sound('go'); this.load(this.from < LEVELS.length ? this.from : 0); } } if (this.note) this.note--; }
    else if (this.mode === 'talk') { const q = this.talk; q.n += .4; const s = q.L[q.i]; if (hit.jump) { if (q.n < s.length) q.n = s.length; else { q.i++; q.n = 0; this.sound('blip'); if (q.i >= q.L.length) { this.talk = null; q.then(); } } } else if (q.n < s.length && this.t % 6 === 0) this.sound('talk'); }
    else if (this.mode === 'slide') { this.s++; this.p.y += .5; if (this.s > 34) this.after(); }
    else if (this.mode === 'play') { this.pt++; this.move(); this.play(n, jump, down, go('dash')); } this.was = p0; }
  // the things that move by themselves: lifts, falling boards, waves
  move() { const p = this.p; for (const l of this.lifts) { const q = this.pt * .022 + l.ph, x = l.k === 'M' ? l.x0 + Math.sin(q) * 26 : l.x0, y = l.k === 'V' ? l.y0 + Math.sin(q) * 24 : l.y0; if (p.on === l && !this.hurt) { p.x += x - l.x; p.y += y - l.y; } l.x = x; l.y = y; } for (const k in this.fall) if (++this.fall[k] > 34) { const [i, j] = k.split(','); this.g[j][i] = ' '; delete this.fall[k]; } this.waves = this.waves.filter(w => { w.x += w.v; w.t--; return w.t > 0 && this.hard(this.cell(w.x, w.y + 2)) && !this.hard(this.cell(w.x, w.y - 3)); }); }
  play(n, jump, down, dash) { const p = this.p; if (this.card) this.card--; if (this.hurt) { if (++this.hurt > 34) { const b = this.buttons, f = this.flag, dead = !this.on.classic && this.life <= 0, life = this.life; if (dead) { this.flag = null; this.load(this.level, this.secret); this.buttons = b >> 1; return; } this.load(this.level, this.secret, this.secret ? null : { ...f }); this.flag = f; if (this.on.classic) this.buttons = Math.max(0, b - 3); else { this.life = life; this.p.safe = 70; } } return; }
    p.safe = Math.max(0, p.safe - 1); p.cool = Math.max(0, p.cool - 1); if (dash && this.can.dash && !p.cool) { p.dash = 13; p.cool = 38; this.sound('dash'); } const ax = (n.right ? 1 : 0) - (n.left ? 1 : 0); if (p.dash) { p.dash--; p.vx = p.dir * 3.3; p.vy = 0; } else p.vx += (ax * 1.35 - p.vx) * (p.ground ? .22 : .12); if (Math.abs(p.vx) < .03) p.vx = 0; if (ax && !p.dash) p.dir = ax; p.coy = p.ground ? 7 : Math.max(0, p.coy - 1); p.buf = jump ? 7 : Math.max(0, p.buf - 1); if (p.buf && p.coy) { p.vy = -3.9; p.ground = 0; p.on = null; p.coy = p.buf = 0; p.hold = 1; p.dash = 0; this.sound('jump'); } if (!n.jump && p.vy < -1.6 && p.hold) { p.vy = -1.6; p.hold = 0; } p.vy = Math.min(4, p.vy + (p.dash ? 0 : .22)); p.leaf = 0; if (this.can.leaf && n.jump && p.vy > .7 && !p.ground) { p.vy = .7; p.leaf = 1; }
    // sideways, then up and down. The body is 8 wide and 11 high. A dash goes through boxes
    let x = p.x + p.vx; const side = p.vx > 0 ? x + 4 : x - 4; if (p.dash) for (const d of [1, 6, 10.5]) { const i = Math.floor(side / T), j = Math.floor((p.y - d) / T); if (this.g[j]?.[i] === '%') { this.g[j][i] = ' '; this.bits.push({ x: i * T + 4, y: j * T + 4, t: 16 }); this.sound('stomp'); if ((i * 7 + j) % 3 === 0) this.buttons++; } } if (p.vx && [1, 6, 10.5].some(d => this.hard(this.cell(side, p.y - d)))) { x = p.vx > 0 ? Math.floor(side / T) * T - 4.01 : (Math.floor(side / T) + 1) * T + 4.01; p.vx = 0; p.dash = 0; } p.x = Math.max(5, x); let y = p.y + p.vy; p.ground = 0; const was = p.on; p.on = null; if (p.vy >= 0) { for (const l of this.lifts) if (!down && p.x > l.x - 3 && p.x < l.x + l.w + 3 && p.y <= l.y + 2.5 && y >= l.y - (was === l ? 2 : 0)) { y = l.y; p.vy = 0; p.ground = 1; p.on = l; } if (!p.on) for (const d of [-3.5, 3.5]) { const k = this.cell(p.x + d, y), row = Math.floor(y / T) * T; if (this.hard(k) || k === '=' && p.y <= row + .01 && !down) { if (k === 's' && p.vy > .5) { p.vy = -5.6; p.hold = 0; y = row; this.sound('spring'); break; } if (k === '~') { const q = Math.floor((p.x + d) / T) + ',' + Math.floor(y / T); this.fall[q] ||= 1; } y = row; p.vy = 0; p.ground = 1; if ((k === 'D' || k === 'd') && down) return this.slide(k); } } } else if ([-3, 3].some(d => this.hard(this.cell(p.x + d, y - 11)))) { p.vy = 0; y = p.y; } p.y = y; this.bits = this.bits.filter(b => --b.t > 0);
    if (p.y > ROWS * T + 20) return this.ouch(1); for (const [dx, dy] of [[-3, -2], [3, -2], [0, -8], [-3, -9], [3, -9]]) { const i = Math.floor((p.x + dx) / T), j = Math.floor((p.y + dy) / T), k = this.g[j]?.[i]; if (k === 'o') { this.g[j][i] = ' '; this.buttons++; this.sound('coin'); if (!this.on.classic && this.buttons % 40 === 0) { this.life = Math.min(this.max, this.life + 1); this.sound('flag'); } } else if (k === 'h') { this.g[j][i] = ' '; this.life = Math.min(this.max, this.life + 1); this.sound('flag'); } else if (k === 'F') { this.g[j][i] = 'f'; this.flag = { x: i * T + 4, y: (j + 1) * T }; this.sound('flag'); } else if (k === '^' && dy === -2) return this.ouch(1); }
    for (const w of this.waves) if (Math.abs(w.x - p.x) < 5 && p.y > w.y - 5) { this.ouch(); break; }
    for (const b of this.card > 20 ? [] : this.bugs) { if (b.d) { b.d++; continue; } if (Math.abs(b.x - p.x) > 130) continue; if (b.k === 'm') { b.x += b.v; if (Math.abs(b.x - b.x0) > 34) b.v *= -1; b.y = b.y0 + Math.sin(this.pt * .06 + b.x0) * 11; } else if (b.k === 'j') { if (--b.t < 0 && !b.air) { b.air = 1; b.vy = -3.1; b.v = (p.x < b.x ? -1 : 1) * .8; } if (b.air) { b.vy += .2; if (!this.hard(this.cell(b.x + 4 + b.v * 6, b.y + 3))) b.x += b.v; b.y += b.vy; if (b.vy > 0 && this.hard(this.cell(b.x + 4, b.y + 7))) { b.y = Math.floor((b.y + 7) / T) * T - 6; b.air = 0; b.t = 44; } if (b.y > ROWS * T + 20) { b.d = 19; continue; } } } else { const e = b.v > 0 ? b.x + 8 : b.x; if (this.hard(this.cell(e + b.v * 2, b.y + 4)) || !this.hard(this.cell(e + b.v * 2, b.y + 9)) && this.cell(e + b.v * 2, b.y + 9) !== '=') b.v *= -1; b.x += b.v; } if (Math.abs(b.x + 4 - p.x) < 7 && p.y > b.y && p.y - 11 < b.y + 7) { if (p.dash) { b.d = 1; this.sound('stomp'); } else if (p.vy > .3 && p.y < b.y + 6 || p.leaf && p.y < b.y + 6) { b.d = 1; p.vy = n.jump ? -3.7 : -2.4; p.hold = 1; this.sound('stomp'); } else if (!p.safe) { this.ouch(); break; } } }
    this.bugs = this.bugs.filter(b => b.d < 20); if (this.boss && !this.hurt) this.king(n); }
  // King Tick, the big wind-up beetle. He runs until his spring is empty. Only then can one hurt him
  king(n) { const b = this.boss, p = this.p, fl = () => this.hard(this.cell(b.x + 13, b.y + .5)) || b.y >= b.y1; b.y1 ??= b.y; b.t++; if (b.st === 'sleep') { if (p.x > b.x - 92) { b.st = 'wind'; b.t = 0; b.x0 = b.x - 100; b.x1 = b.x + 14; this.gate = b.x0 - 8; this.sound('king'); } return; } if (p.x < this.gate + 6) { p.x = this.gate + 6; p.vx = Math.max(0, p.vx); } if (b.st === 'dead') { if (b.t % 5 === 0 && b.t < 70) { this.bits.push({ x: b.x + Math.random() * 26, y: b.y - Math.random() * 20, t: 16 }); this.sound('stomp'); } if (b.t > 96) { this.boss = null; this.won(); } return; } const hard = 4 - b.hp;
    if (b.st === 'wind') { b.dir = p.x < b.x + 13 ? -1 : 1; if (b.t > 52 - hard * 7) { b.t = 0; b.n++; b.st = b.n % 3 === 2 ? 'leap' : 'run'; if (b.st === 'leap') { b.vy = -4.4; b.vx = Math.max(-2.2, Math.min(2.2, (p.x - b.x - 13) / 42)); } } } else if (b.st === 'run') { b.x += b.dir * (1.25 + hard * .22); if (b.x < b.x0 || b.x > b.x1) { b.x = Math.max(b.x0, Math.min(b.x1, b.x)); b.dir *= -1; b.st = b.n >= 3 ? 'stop' : 'wind'; if (b.st === 'stop') { b.n = 0; this.sound('down'); } b.t = 0; } } else if (b.st === 'leap') { b.x = Math.max(b.x0, Math.min(b.x1, b.x + b.vx)); b.vy += .22; b.y += b.vy; if (b.y >= b.y1) { b.y = b.y1; b.st = 'wind'; b.t = 0; this.sound('thud'); this.quake = 12; for (const v of [-1.5, 1.5]) this.waves.push({ x: b.x + 13 + v * 8, y: b.y, v, t: 90 }); } } else if (b.st === 'stop' && b.t > 170 - hard * 18) { b.st = 'wind'; b.t = 0; }
    const dx = Math.abs(p.x - b.x - 13), in_ = dx < 16 && p.y > b.y - 19 && p.y - 11 < b.y; if (!in_ || b.hit > this.pt) return; if (b.st === 'stop' && (p.dash || p.vy > .3)) { b.hp--; b.hit = this.pt + 50; b.st = b.hp ? 'wind' : 'dead'; b.t = b.hp ? -20 : 0; b.n = 0; p.vy = -3.6; p.vx = (p.x < b.x + 13 ? -1 : 1) * 2.4; p.dash = 0; p.safe = 40; this.sound('stomp'); if (b.hp && b.hp < 4) this.bugs.push({ x: b.x0 + 8, y: b.y1 - 7, v: .35, d: 0 }); if (!b.hp) { this.waves = []; this.bugs = []; } } else if (b.st !== 'stop' && p.vy > .3 && p.y < b.y - 10) { p.vy = -3.4; this.sound('spring'); } else if (b.st !== 'stop' && !p.safe && !p.dash) this.ouch(); }
  // hard: he falls or steps on pins, and comes back at the flag. Otherwise he only loses a heart
  ouch(hard) { if (this.on.classic) { this.hurt = 1; this.sound('ouch'); return; } if (this.p.safe && !hard) return; this.life--; this.sound('ouch'); if (hard || this.life <= 0) this.hurt = 1; else { this.p.safe = 80; this.p.vy = -2.6; this.p.vx = -this.p.dir * 2.2; this.p.dash = 0; } }
  slide(k) { this.mode = 'slide'; this.s = 0; this.sound('slide'); const x = Math.floor(this.p.x / T); this.p.x = (this.cell(this.p.x - 8, this.p.y + 1) === k ? x : x + 1) * T; this.p.vx = 0; this.after = () => { if (k === 'd') { const f = this.flag; this.load(this.level, true, { x: 20, y: 90 }); this.flag = f; return; } if (this.secret) { this.load(this.level); let u = null; this.g.forEach((r, j) => r.forEach((c, i) => { if (c === 'u') u = { x: i * T + 4, y: (j + 1) * T }; })); this.p.x = u.x; this.p.y = u.y; this.flag = u; this.cx = u.x - 60; this.card = 0; return; } this.won(); }; }
  say(L, then) { this.mode = 'talk'; this.talk = { L, i: 0, n: 0, then }; }
  won() { const i = this.level, go = k => () => { this.from = k; this.on.land?.(k); this.load(k); }, learn = k => { this.can[k] = 1; this.on.learn?.(k); this.sound('learn'); }; if (i === 0) { this.on.hello?.(); learn('leaf'); this.say(['...', 'HELLO?', 'IS SOMEBODY THERE?', 'I CAN SEE TWO THUMBS.', 'LOOK WHAT MY LEAF CAN DO.', 'HOLD JUMP TO FLOAT.'], go(1)); } else if (i === 1) { learn('dash'); this.say(['YOU ARE STILL THERE.', 'I LEARNED TO DASH.', 'I THINK YOU DID, TOO.', 'TRY IT WITH REAL FEET.', 'IT GETS DARK NOW.'], go(2)); } else if (i === 2) { learn('heart'); this.say(['THIS IS NOT ONLY A GAME.', 'I LIVE HERE. IT IS REAL.', 'THE DOOR IS IN NEW YORK.', 'TAKE ONE MORE HEART.', 'IT WORKS OUTSIDE, TOO.', 'PLEASE COME.'], () => { this.on.door?.(); go(3)(); }); } else if (i === 3) this.say(['DO YOU HEAR THAT?', 'THAT IS KING TICK.', 'HE NEVER STOPS.', 'NO. HE STOPS SOMETIMES.'], go(4)); else { learn('gust'); this.say(['HE IS ONLY TIN NOW.', 'YOU DID THAT.', 'HOLD OUT YOUR HAND.', 'THIS IS MY LEAF.', 'OPEN IT WHEN', 'THEY COME TOO CLOSE.'], () => { this.done = true; this.from = 0; this.on.land?.(0); this.mode = 'title'; this.on.done?.(); }); } }
  // ---- the picture
  rect(c, x, y, w, h, k) { c.fillStyle = PAL[k]; c.fillRect(Math.round(x), Math.round(y), w, h); }
  art(c, S, x, y, flip) { x = Math.round(x); y = Math.round(y); S.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[flip ? r.length - 1 - i : i]; if (k !== '.') { c.fillStyle = PAL[k]; c.fillRect(x + i, y + j, 1, 1); } } }); }
  text(c, s, x, y, k = 3, mid) { s = s.toUpperCase(); if (mid) x -= s.length * 3; c.fillStyle = PAL[k]; for (const q of s) { const G = F[q]; if (G) G.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') c.fillRect(Math.round(x) + i, y + j, 1, 1); }); x += 6; } }
  draw(c) { c.save(); if (this.quake > 0 && this.mode === 'play') { this.quake--; c.translate(0, this.quake >> 1 & 1 ? 2 : 0); } this.paint(c); c.restore(); }
  paint(c) { this.rect(c, 0, 0, W, H, 0); if (this.mode === 'title') return this.title(c); if (this.mode === 'talk') return this.speak(c); const p = this.p; this.cx += (Math.max(0, Math.min(this.w * T - W, p.x - 66 + p.dir * 10)) - this.cx) * .12; const cx = Math.round(this.cx), sky = this.secret ? 'dark' : LEVELS[this.level].sky;
    if (sky === 'dark') { this.rect(c, 0, TOP, W, H, 2); for (let i = 0; i < 9; i++) { const x = ((i * 47 - cx * .3) % 190 + 190) % 190 - 15; this.rect(c, x, 30 + i * 37 % 60, 2, 2, 1); } for (let i = 0; i < 4; i++) { const x = ((i * 70 - cx * .5) % 280 + 280) % 280 - 40; this.rect(c, x, TOP, 9, 50, 3); } } else if (sky === 'rails') { for (let i = 0; i < 7; i++) { const x = ((i * 56 - cx * .3) % 392 + 392) % 392 - 60, h = 20 + i * 23 % 34; this.rect(c, x, 104 - h, 52, h + 40, 1); this.rect(c, x + 8, 100 - h, 36, 4, 1); this.rect(c, x + 16, 96 - h, 20, 4, 1); } for (let i = 0; i < 12; i++) { const x = ((i * 30 - cx * .55) % 360 + 360) % 360 - 30; this.rect(c, x, 58, 2, 60, 2); } this.rect(c, 0, 58, W, 1, 2); this.rect(c, 0, 62, W, 1, 2); } else if (sky === 'clock') { this.rect(c, 0, TOP, W, H, 1); for (let i = 0; i < 4; i++) { const x = ((i * 90 - cx * .25) % 360 + 360) % 360 - 50, y = 52 + i * 17 % 26, r = 26 - i * 4, a = this.t * .01 * (i % 2 ? -1 : 1); c.fillStyle = PAL[2]; for (let k = 0; k < 10; k++) c.fillRect(Math.round(x + Math.cos(a + k * .628) * r) - 3, Math.round(y + Math.sin(a + k * .628) * r) - 3, 7, 7); c.beginPath(); c.arc(x, y, r - 1, 0, 7); c.fill(); c.fillStyle = PAL[1]; c.beginPath(); c.arc(x, y, r * .4, 0, 7); c.fill(); } } else if (sky === 'books') { for (let i = 0; i < 26; i++) { const x = ((i * 13 - cx * .35) % 338 + 338) % 338 - 20, h = 44 + i * 29 % 30; this.rect(c, x, 104 - h, 11, h + 40, 1); this.rect(c, x + 2, 110 - h, 7, 2, 0); this.rect(c, x + 2, 114 - h, 7, 1, 0); } } else { for (let i = 0; i < 3; i++) { const x = ((i * 120 - cx * .3) % 360 + 360) % 360 - 60; this.rect(c, x, 34, 44, 50, 1); this.rect(c, x + 3, 37, 18, 21, 0); this.rect(c, x + 23, 37, 18, 21, 0); this.rect(c, x + 3, 60, 18, 21, 0); this.rect(c, x + 23, 60, 18, 21, 0); } }
    const dk = sky === 'dark'; for (let j = 0; j < ROWS; j++) for (let i = Math.floor(cx / T); i <= (cx + W) / T; i++) { const k = this.g[j]?.[i], x = i * T - cx, y = TOP + j * T; if (!k || k === ' ') continue; if (k === '#') { const top = this.g[j - 1]?.[i] !== '#'; this.rect(c, x, y, 8, 8, dk ? 3 : 2); if (top) { this.rect(c, x, y, 8, 1, 3); this.rect(c, x, y + 1, 8, 2, dk ? 1 : 0); this.rect(c, x, y + 3, 8, 1, 3); } else if ((i + j) % 2) this.rect(c, x + 1, y + 3, 4, 1, dk ? 2 : 3); } else if (k === '=') { this.rect(c, x, y, 8, 3, 3); this.rect(c, x, y + 1, 8, 1, 1); } else if (k === 'o') { const s = Math.abs(Math.sin(this.t * .07 + i)) * 3 | 0; this.rect(c, x + 1 + s, y + 1, 6 - 2 * s, 6, 3); if (s < 2) { this.rect(c, x + 2 + s, y + 2, 4 - 2 * s, 4, 0); this.rect(c, x + 3, y + 3, 1, 1, 3); this.rect(c, x + 4, y + 4, 1, 1, 3); } } else if (k === '%') { this.rect(c, x, y, 8, 8, 3); this.rect(c, x + 1, y + 1, 6, 6, 1); this.rect(c, x + 2, y + 2, 1, 1, 3); this.rect(c, x + 5, y + 2, 1, 1, 3); this.rect(c, x + 3, y + 3, 2, 2, 3); this.rect(c, x + 2, y + 5, 1, 1, 3); this.rect(c, x + 5, y + 5, 1, 1, 3); } else if (k === '~') { const q = this.fall[i + ',' + j] ? this.t & 1 : 0; this.rect(c, x + q, y, 8, 4, 3); this.rect(c, x + q + 1, y + 1, 6, 1, 0); this.rect(c, x + 3, y + 4, 2, 2, 3); } else if (k === 'h') this.art(c, HEART, x, y + Math.sin(this.t * .1) * 1.5); else if (k === '^') { for (const d of [1, 4]) { this.rect(c, x + d, y + 3, 1, 5, dk ? 0 : 3); this.rect(c, x + d - 1, y + 7, 3, 1, dk ? 0 : 3); } } else if (k === 's') { this.rect(c, x, y, 8, 2, 3); for (let q = 0; q < 3; q++) this.rect(c, x + 1 + q % 2, y + 2 + q * 2, 5, 1, 3); } else if (k === 'F' || k === 'f') { this.rect(c, x + 1, y - 6, 1, 14, dk ? 0 : 3); this.rect(c, x + 2, y - (k === 'f' ? 6 : -1), 6, 4, k === 'f' ? 3 : 1); } else if (k === 'D' || k === 'd') { const l = this.g[j][i - 1] === k, u = this.g[j - 1]?.[i] === k; this.rect(c, x, y, 8, 8, 1); this.rect(c, l ? x + 7 : x, y, 1, 8, 3); this.rect(c, l ? x + 3 : x + 3, y, 2, 8, 2); if (!u) { this.rect(c, l ? x : x - 1, y, 9, 4, 3); this.rect(c, l ? x : x, y + 1, 8, 2, k === 'D' ? 0 : 1); } } }
    for (const l of this.lifts) { const x = l.x - cx, y = TOP + l.y; this.rect(c, x, y, l.w, 5, 3); this.rect(c, x + 1, y + 1, l.w - 2, 2, 0); for (const q of [4, l.w - 8]) this.rect(c, x + q, y + 5, 4, 2, 3); }
    for (const w of this.waves) { const h = 4 + (this.t & 3); this.rect(c, w.x - cx - 3, TOP + w.y - h, 6, h, 3); this.rect(c, w.x - cx - 1, TOP + w.y - h + 1, 2, h - 1, 0); }
    if (this.boss) { const b = this.boss, x = b.x - cx + (b.st === 'wind' ? this.t & 1 : 0), y = TOP + b.y - 20, off = b.hit > this.pt && this.t & 2 || b.st === 'dead' && this.t & 1; if (!off) { this.art(c, KING, x, y, b.dir > 0); if (b.st === 'stop') { const e = b.dir > 0 ? x + 21 : x + 1; this.rect(c, e, y + 13, 3, 3, 3); this.rect(c, e, y + 13, 1, 1, 0); this.rect(c, e + 2, y + 13, 1, 1, 0); this.rect(c, e + 1, y + 14, 1, 1, 0); this.rect(c, e, y + 15, 1, 1, 0); this.rect(c, e + 2, y + 15, 1, 1, 0); if (this.t >> 3 & 1) this.text(c, '!', x + 13, y - 9, 3, 1); } } if (b.st !== 'sleep') for (let i = 0; i < 4; i++) { this.rect(c, 58 + i * 12, TOP + 4, 10, 5, 3); this.rect(c, 59 + i * 12, TOP + 5, 8, 3, i < b.hp ? 0 : 2); } if (this.gate) this.rect(c, this.gate - cx - 6, TOP, 7, b.y1 ?? 100, 3); }
    for (const b of this.bits) for (let q = 0; q < 6; q++) { const a = q * 1.05, r = (16 - b.t) * .8; this.rect(c, b.x - cx + Math.cos(a) * r, TOP + b.y + Math.sin(a) * r + (16 - b.t) * .3, 2, 2, 3); }
    for (const b of this.bugs) b.k ? b.d ? this.rect(c, b.x - cx, TOP + b.y + 3, 8, 2, 3) : this.art(c, b.k === 'm' ? MOTH[this.t >> 2 & 1] : FROG[b.air ? 1 : 0], b.x - cx, TOP + b.y) : b.d ? this.rect(c, b.x - cx, TOP + b.y + 5, 8, 2, 3) : this.art(c, BUG[this.t >> 3 & 1], b.x - cx, TOP + b.y, b.v > 0);
    { const S = !p.ground ? SH.jump : Math.abs(p.vx) > .2 && this.t >> 2 & 1 ? SH.run : SH.stand, y = TOP + p.y - 12 + (this.hurt ? -Math.sin(this.hurt / 34 * 3.6) * 26 : 0); if (this.mode === 'slide') { c.save(); c.beginPath(); c.rect(0, 0, W, TOP + Math.floor((this.p.y - this.s * .5) / T) * T); c.clip(); this.art(c, SH.stand, p.x - 6 - cx, y); c.restore(); } else if (!(p.safe && this.t & 2)) { if (p.dash) for (const q of [6, 12]) this.rect(c, p.x - cx - p.dir * (q + 4), y + 4 + q % 5, 6, 1, 2); this.art(c, S, p.x - 6 - cx, y, p.dir < 0); if (p.leaf) { this.rect(c, p.x - cx - 8, y - 3, 16, 2, 3); this.rect(c, p.x - cx - 6, y - 5, 12, 2, 3); this.rect(c, p.x - cx - 5, y - 4, 10, 1, 1); this.rect(c, p.x - cx - 1, y - 1, 1, 4, 3); } } }
    this.rect(c, 0, 0, W, TOP - 1, 3); { const M = pix('.33.33.\n3333333\n3333333\n.33333.\n..333..\n...3...'); for (let i = 0; i < this.max; i++) { c.save(); M.forEach((r, j) => { for (let q = 0; q < 7; q++) if (r[q] !== '.') this.rect(c, 5 + i * 10 + q, 5 + j, 1, 1, i < this.life ? 0 : 2); }); c.restore(); } if (this.can.dash) { this.rect(c, 66, 6, 22, 4, 2); this.rect(c, 66, 6, 22 * (1 - p.cool / 38), 4, 1); } const s = String(this.buttons); this.rect(c, W - 14 - s.length * 6, 5, 5, 5, 0); this.rect(c, W - 13 - s.length * 6, 7, 1, 1, 3); this.rect(c, W - 11 - s.length * 6, 7, 1, 1, 3); this.text(c, s, W - 5 - s.length * 6, 5, 0); } if (this.card) { this.rect(c, 24, 56, 112, 26, 3); this.rect(c, 26, 58, 108, 22, 0); this.text(c, LEVELS[this.level].name, 80, 66, 3, 1); } }
  title(c) { for (let i = 0; i < 9; i++) this.rect(c, i * 20 - (this.t * .2 % 20), 100 + i * 7 % 13, 16, 50, 1); this.rect(c, 0, 118, W, 30, 2); this.rect(c, 0, 118, W, 2, 3); const z = 'SHIYO', big = 4; c.fillStyle = PAL[3]; [...z].forEach((q, n) => F[q].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') c.fillRect(22 + n * 24 + i * big, 14 + j * big + (Math.sin(this.t * .05 + n) * 1.6 | 0), big, big); })); this.text(c, 'HOSHI 1989', 80, 42, 2, 1); this.art(c, this.t % 200 < 12 ? SH.jump : SH.front, 74, 106); this.rect(c, 26, 56, 108, 38, 3); this.rect(c, 28, 58, 104, 34, 0); this.text(c, this.from ? '1  LAND ' + (this.from + 1) : '1  SHIYO', 46, 65); this.text(c, '2  4:12', 46, 79); this.text(c, '>', 34, this.pick ? 79 : 65); if (this.pick) this.text(c, 'LOCKED', 92, 79, 1); if (this.note) { this.rect(c, 12, 60, 136, 28, 3); this.text(c, 'NOT HERE. NOT YET.', 80, 72, 0, 1); } }
  speak(c) { const q = this.talk, s = q.L[Math.min(q.i, q.L.length - 1)].slice(0, Math.floor(q.n)); this.rect(c, 0, 0, W, H, 3); this.rect(c, 40, 22, 80, 62, 2); this.rect(c, 0, 84, W, 2, 1); c.save(); c.translate(80 - 24, 34); c.scale(4, 4); this.art(c, SH.front, 0, 0); c.restore(); this.text(c, s, 80, 104, 0, 1); if (q.n > s.length && this.t >> 4 & 1) this.rect(c, 78, 122, 4, 3, 1); }
}
