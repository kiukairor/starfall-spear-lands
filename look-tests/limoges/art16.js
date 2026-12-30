// All pictures of the 2D toy world, drawn here point by point. A land on a shelf: felt, thread, buttons, presents and porcelain.
import { Q, ROWS } from './land16.js';
const C = { k: '#1f1526', h: '#d8cdb9', H: '#aa9c8c', g: '#776a66', f: '#8f5936', F: '#673a22', l: '#b5774d', w: '#ffffff', e: '#17101c', b: '#2a2a35', B: '#565668', c: '#5fe0ff', p: '#3a3b4c', P: '#565a72', s: '#f4efe2', S: '#b8b0a4', r: '#e2432f', R: '#ff8a62', d: '#a32035', y: '#ffd24a', Y: '#d8912a', G: '#8fe05a', n: '#4cae3e', N: '#2b7440', u: '#3f7fe0', U: '#8fc0ff', v: '#1f4a9c', o: '#ff9a3c', m: '#c9a7ff', M: '#8f68d8', i: '#fff1d6', I: '#e6cda4', j: '#c4a274' };
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f?.(c.getContext('2d'), w, h); return c; }, rows = s => s.trim().split('\n').map(r => r.trim());
export const spr = (R, map = C) => { const w = Math.max(...R.map(r => r.length)); return cv(w, R.length, g => R.forEach((r, y) => [...r].forEach((k, x) => { if (map[k]) { g.fillStyle = map[k]; g.fillRect(x, y, 1, 1); } }))); }, flip = c => cv(c.width, c.height, g => { g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); });
const both = c => ({ 1: c, '-1': flip(c) }), stack = (...L) => { const h = Math.max(...L.map(([r, , y]) => r.length + y)); const O = Array.from({ length: h }, () => Array(20).fill('.')); for (const [r, x, y] of L) r.forEach((s, j) => [...s].forEach((k, i) => { if (k !== '.' && O[y + j]) O[y + j][x + i] = k; })); return O.map(r => r.join('')); };
// ---- the hero: hood, headphones, white shoes
const HEAD = rows(`
......kkkkk.....
....kkhhbbhkk...
...khhhhbbhhhk..
..khhhhhbbhhhhk.
..khhhhhbbhgggk.
..khhhhkbbkglffk
..khhhkbBBbkfwek
..khhhkBccBkfwek
..kHhhkbBBbkfffk
..kHHhhkbbkfffFk
...kHHhhhgFffkk.
....kHHHHgFFkk..
.....kkkkkkk....`), HURT = HEAD.map((r, i) => i === 6 ? '..khhhkbBBbkfffk' : i === 7 ? '..khhhkBccBkfkkk' : i === 9 ? '..kHHhhkbbkfkkFk' : r), FRONT = rows(`
....kkkkkkkk....
...khbbbbbbhk...
..khbhhhhhhbhk..
..kbhhggggghbk..
.kbkgfffffFgkbk.
.kBkfwefflewkBk.
.kBkfwefffewkBk.
.kbklffffffFkbk.
..kkffFkkFffkk..
...khFffffFhk...
....kkHHHHkk....`).map((r, i) => i === 5 || i === 6 ? '.kBkfewffewfkBk.' : r), BACK = rows(`
....kkkkkkkk....
...khbbbbbbhk...
..khbhhhhhhbhk..
..kbhhhhhhhhbk..
.kbkhhhhhhhhkbk.
.kBkhhhhhhhHkBk.
.kBkHhhhhhhHkBk.
.kbkHhhhhhHHkbk.
..kkHHhhhHHHkk..
...kHHHHHHHHk...
....kkHHHHkk....`);
const BODY = rows(`
....khhhhhk.....
...khhhhhhhk....
...khhhhhhhk....
...kHhhhhhhk....
...kHHhhhhHk....
...kkHHHHHkk....`), LEG = { stand: rows(`
....kpppppk.....
....kpPkpPk.....
....kpPkpPk.....
....kppkppk.....
...ksssksssk....
...kkkkkkkkk....`), w1: rows(`
....kppppppk....
...kpPkkkpPk....
..kpPk...kpPk...
.kssk....ksssk..
.kSk.....kkkkk..
.kk.............`), w2: rows(`
....kpppppk.....
....kpPppPk.....
....kkpPpk......
.....kppkpk.....
....kssskssk....
....kkkkkkkk....`), w3: rows(`
....kppppppk....
....kpPkkpPk....
...kpPk.kpPk....
...kppk.kppk....
..kssk..ksssk...
..kkkk..kkkkk...`), r1: rows(`
...kpppppppk....
..kpPkkkkkpPkk..
kkpPk.....kpPpk.
kssk.......ksssk
kSk........kkkkk
kk..............`), r2: rows(`
....kpppppk.....
...kkpPkpPkk....
..kssk.kpPppk...
..kSk...kksssk..
..kk......kkkk..
................`), jump: rows(`
....kppppppk....
...kpPkkpPpk....
..kpPk..kpPkk...
..kssk..kssssk..
...kSk..kkkkkk..
....kk..........`), fall: rows(`
....kppppppk....
...kpPkkkpPk....
...kpPk..kpPk...
..kssk....kssk..
..kkkk....kkkk..
................`), slide: rows(`
....kppppppkkk..
....kpPpPppppssk
.....kpppPpppssk
......kkkkkkkkk.`) }, ARM = { down: rows(`
kHk
kHk
khk
kfk
.k.`), fore: rows(`
kHHk..
.khhkk
..kfFk
...kk.`), aft: rows(`
...kHHk
.kkhhk.
kFfk...
.kk....`), up: rows(`
.kfk
.khk
khhk
kHk.`) };
const man = (head, legs, arm, ax, ay, lean = 0, dy = 0) => both(spr(stack([LEG[legs], 2, 18], [BODY, 2 + (lean > 1 ? 1 : 0), 12 + dy], [ARM[arm], ax + 2, ay + dy], [head, 2 + lean, 0 + dy])));
export function hero() { const S = {}; S.stand = man(HEAD, 'stand', 'down', 6, 13); S.w1 = man(HEAD, 'w1', 'fore', 6, 13); S.w2 = man(HEAD, 'w2', 'down', 6, 13, 0, -1 + 1); S.w3 = man(HEAD, 'w3', 'aft', 2, 13); S.r1 = man(HEAD, 'r1', 'fore', 7, 13, 1); S.r2 = man(HEAD, 'r2', 'aft', 2, 13, 1); S.r3 = man(HEAD, 'w2', 'down', 6, 13, 1); S.jump = man(HEAD, 'jump', 'up', 9, 10); S.fall = man(HEAD, 'fall', 'fore', 7, 11); S.hurt = man(HURT, 'fall', 'up', 9, 10); S.skid = both(spr(stack([LEG.w1, 2, 18], [BODY, 1, 12], [ARM.fore, 9, 13], [HEAD, 0, 0]))); S.duck = both(spr(stack([LEG.stand.slice(3), 2, 21], [BODY.slice(2), 2, 18], [HEAD, 2, 8]))); S.slide = both(spr(stack([LEG.slide, 3, 20], [BODY, 1, 14], [HEAD, 1, 3]))); S.front = both(spr(stack([LEG.stand, 2, 18], [BODY, 2, 12], [ARM.down, 3, 13], [ARM.down, 12, 13], [FRONT, 2, 1]))); S.back = both(spr(stack([LEG.stand, 2, 18], [BODY, 2, 12], [ARM.down, 3, 13], [ARM.down, 12, 13], [BACK, 2, 1]))); S.win = both(spr(stack([LEG.stand, 2, 18], [BODY, 2, 12], [ARM.up, 2, 9], [ARM.up, 13, 9], [FRONT, 2, 1]))); return S; }
// ---- Shiyo, a small dinosaur with two leaves on his head and a red scarf
export function shiyo() { const pal = { ...C, t: '#2fb683', T: '#12695a', q: '#8df0b8', o: '#ff9a1f' }, sp = R => both(spr(R, pal)), base = legs => rows(`
...kk.kk........
..kGGkGGk.......
...knGknkkkk....
....kkqttttqkk..
...kTttwwkttqqk.
...kTttwokttttqk
...kTtttwktttktk
...kTttttttiiik.
....krrrrrrkkk..
..rkrdrrrrrk....
.rrkTtiiitk.....
rr.kTtiiiktk....
kk.kTtiiik.k....
kTkTTtiiik......
.kTTTttitk......
${legs}`); return { a: sp(base('....kTk.kTk.....\n....kiik.kiik...')), b: sp(base('...kTk...kTk....\n..kiik....kiik..')), c: sp(base('....kTkkTk......\n...kiikiik......')), leaf: cv(30, 13, g => { const P = [['k', 15, 6, 14.6, 6.4], ['N', 15, 6, 13.4, 5.2], ['n', 14, 5.4, 12, 4.2], ['G', 12, 4.2, 8.5, 2.4]]; for (const [c, x, y, a, b] of P) { g.fillStyle = C[c]; for (let j = 0; j < 13; j++) for (let i = 0; i < 30; i++) if (((i + .5 - x) / a) ** 2 + ((j + .5 - y) / b) ** 2 < 1 && !(j > 7 + Math.abs(i - 15) * .12)) g.fillRect(i, j, 1, 1); } g.fillStyle = C.N; for (let i = 3; i < 27; i++) g.fillRect(i, 6 - Math.round(1.6 * Math.sin((i - 3) / 24 * 3.14)), 1, 1); g.fillStyle = C.k; g.fillRect(14, 8, 2, 5); }) }; }
// ---- those who live here
export function beasts() { const B = {}; const beetle = L => rows(`
.....kkkkk......
...kkrrrrrkk....
..krRRrrrrrrk...
.krRrkkrrkkrrk..
.krrrkkrrkkrrkkk
krrrrrrrrrrrkyyk
krrrrkkrrrrrkywk
kdrrrkkrrrrdkyek
kddddddddddddyYk
.kkkkkkkkkkkkkk.
${L}`); B.beetle = [both(spr(beetle('..kk..kk..kk....\n................'))), both(spr(beetle('...kk..kk..kk...\n................')))]; B.back = both(spr(rows(`
..kk..kk..kk....
.kYk.kYk.kYk....
.kkkkkkkkkkkkkk.
kyyyyyyyyyyykyyk
kYyyyyyyyyyykkwk
kdYYYYYYYYYdkyyk
.kdrrrrrrrdk.kk.
..kddrrrddk.....
...kkkkkkk......`))); B.key = [spr(rows(`
.kkkkk.
kyykyyk
kyykyyk
.kkykk.
..kyk..`)), spr(rows(`
..kkk..
.kyykk.
.kyyyk.
..kyk..
..kyk..`)), spr(rows(`
...k...
..kyk..
..kyk..
..kyk..
..kyk..`))];
  B.moth = [both(spr(rows(`
.kkk......kkk...
kmmmk....kmmmk..
kmMmmk..kmmMmk..
kmmMmmkkmmMmmk..
.kmmmmiimmmmk...
..kkkiiiiekk....
....kiiiiiwk....
.....kjjjjk.....
......kkkk......`))), both(spr(rows(`
................
................
................
....kkkkkkkk....
..kkmmiiiimmkk..
.kmmmiiiiiewmk..
kmMmkiiiiiikMmk.
kmmk.kjjjjk.kmk.
.kk...kkkk...k..`)))];
  B.frog = [both(spr(rows(`
.........kkkk...
..kkkkkkkGwek...
.kGGGGGGGGwekk..
kGGnGGGnGGGGGGk.
kGnnnGGGGGGGGGk.
knnnnnnGGGrrrrk.
knNnnnnnnnnnnk..
kNNkknnnnnkkNk..
knnnkkkkkknnnnk.
.kkkk....kkkkk..`))), both(spr(rows(`
..........kkkk..
....kkkkkkGwek..
..kkGGGGGGGwekk.
.kGGGnGGGGGGGGk.
kGGnnnGGGGGrrrk.
knnnnnnnnnnnnk..
kNnnkkknnnkkk...
kNnk...knnk.....
knk.....knnk....
kk.......kkk....`)))]; return B; }
// ---- things that stand on squares
export function things() { const O = {}, box = f => cv(16, 16, f), px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = C[c] || c; g.fillRect(x, y, w, h); }, shell = (g, c, l, d) => { px(g, 'k', 0, 0, 16, 16); px(g, c, 1, 1, 14, 14); px(g, l, 1, 1, 13, 1); px(g, l, 1, 1, 1, 13); px(g, d, 2, 14, 13, 1); px(g, d, 14, 2, 1, 13); };
  O.gift = [0, 1, 2, 1].map(f => box(g => { shell(g, 'y', '#fff2a8', 'Y'); px(g, 'r', 6, 1, 4, 14); px(g, 'r', 1, 7, 14, 3); px(g, 'R', 6, 1, 1, 14); px(g, 'R', 1, 7, 14, 1); px(g, 'd', 9, 1, 1, 14); px(g, 'd', 1, 9, 14, 1); px(g, 'k', 3, 4, 10, 1); for (const x of [3, 9]) { px(g, 'k', x, 3, 4, 5); px(g, f === 2 ? 'R' : 'r', x + 1, 4, 2, 3); } px(g, 'R', 7, 5, 2, 3); if (f) px(g, 'w', 1 + f * 4, 2, 1, 3); }));
  O.used = box(g => { shell(g, 'j', '#dcbd8c', '#93754c'); for (const [x, y] of [[2, 2], [12, 2], [2, 12], [12, 12]]) px(g, 'k', x, y, 2, 2); px(g, '#93754c', 4, 7, 8, 1); });
  O.biscuit = box(g => { shell(g, '#e0a055', '#ffd08a', '#a8652c'); for (const [x, y] of [[3, 3], [8, 3], [12, 3], [5, 8], [10, 8], [3, 12], [8, 12], [12, 12]]) { px(g, '#a8652c', x, y, 2, 2); px(g, '#7c431d', x, y, 1, 1); } }); O.crumb = cv(6, 6, g => { px(g, 'k', 0, 0, 6, 6); px(g, '#e0a055', 1, 1, 4, 4); px(g, '#ffd08a', 1, 1, 3, 1); });
  O.button = [14, 10, 4, 10].map(w => cv(14, 14, g => { const cx = 7; for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const e = ((x + .5 - cx) / (w / 2)) ** 2 + ((y + .5 - 7) / 7) ** 2; if (e < 1) px(g, e > .74 ? 'k' : e > .50 ? 'Y' : x < cx - 1 && y < 7 ? '#fff2a8' : 'y', x, y); } if (w > 8) for (const [x, y] of [[-2, 4], [1, 4], [-2, 8], [1, 8]]) px(g, 'k', cx + (w < 12 ? Math.sign(x) * 1 : x) + (w < 12 && x > 0 ? -1 : 0), y, w < 12 ? 1 : 2, 2); }));
  O.pins = box(g => { for (const x of [0, 5, 10]) { for (let y = 0; y < 11; y++) { const w = Math.max(1, Math.round(y * .36)); px(g, 'k', x + 2 - w / 2 | 0, 2 + y, w + 2, 1); px(g, '#dfe6f2', (x + 3 - w / 2) | 0, 2 + y, Math.max(1, w), 1); px(g, '#8f9ab2', x + 3, 4 + y > 13 ? 13 : 4 + y, 1, 1); } px(g, 'k', x, 12, 6, 4); px(g, 'r', x + 1, 13, 4, 2); px(g, 'R', x + 1, 13, 2, 1); } });
  O.spring = [16, 9].map(h => box(g => { const t = 16 - h; px(g, 'k', 0, t, 16, 5); px(g, 'u', 1, t + 1, 14, 3); px(g, 'U', 1, t + 1, 13, 1); for (let y = t + 5; y < 13; y += 2) { px(g, 'k', 3, y, 10, 2); px(g, y % 4 ? '#dfe6f2' : '#8f9ab2', 4, y, 8, 1); } px(g, 'k', 0, 12, 16, 4); px(g, 'v', 1, 13, 14, 2); }));
  O.flag = [0, 1].map(on => cv(20, 34, g => { for (const [x, c, l] of [[1, 'o', 'y'], [15, 'u', 'U']]) { px(g, 'k', x - 1, 5, 6, 29); px(g, c, x, 6, 4, 27); px(g, l, x, 6, 1, 27); px(g, 'k', x, 3, 4, 3); px(g, 'i', x + 1, 3, 2, 3); px(g, 'k', x + 1, 1, 2, 3); } if (!on) { px(g, 'k', 5, 14, 10, 6); px(g, 'y', 5, 15, 10, 4); for (let i = 0; i < 5; i++) px(g, 'k', 6 + i * 2, 15, 1, i % 2 ? 3 : 2); } }));
  O.heart = spr(rows(`
.kkkk..kkkk.
krRRrkkrrrrk
krRrrrrrrrrk
krrrrrrrrrdk
krrrrrrrrrdk
.krrrrrrrdk.
..krrrrrdk..
...krrrdk...
....krdk....
.....kk.....`)); O.hollow = spr(rows(`
.kkkk..kkkk.
kbbbbkkbbbbk
kbbbbbbbbbbk
kbbbbbbbbbbk
kbbbbbbbbbbk
.kbbbbbbbbk.
..kbbbbbbk..
...kbbbbk...
....kbbk....
.....kk.....`)); O.star = spr(rows(`
...w...
.w.w.w.
..www..
wwwwwww
..www..
.w.w.w.
...w...`)); O.dust = [spr(rows('.ww.\nwwww\nwwww\n.ww.')), spr(rows('.w.\nwww\n.w.')), spr(rows('w'))];
  // a pot of white porcelain with a blue band and a gold edge
  O.potTop = cv(36, 16, g => { px(g, 'k', 0, 0, 36, 14); for (let x = 1; x < 35; x++) { const t = x / 35, l = t < .12 ? '#cfd6e6' : t < .34 ? '#ffffff' : t < .70 ? '#eef1f8' : t < .88 ? '#c3cbe0' : '#97a3c4'; px(g, l, x, 1, 1, 12); px(g, t < .4 ? '#ffe9a0' : t < .8 ? 'y' : 'Y', x, 1, 1, 3); if ((x >> 1) % 3) px(g, t < .7 ? 'u' : 'v', x, 7, 1, 3); } px(g, 'k', 1, 13, 34, 1); px(g, 'k', 2, 14, 32, 2); for (let x = 3; x < 33; x++) px(g, '#8592b8', x, 14, 1, 2); }); O.potBody = cv(36, 16, g => { px(g, 'k', 2, 0, 32, 16); for (let x = 3; x < 33; x++) { const t = (x - 3) / 30; px(g, t < .10 ? '#c9d1e4' : t < .34 ? '#ffffff' : t < .70 ? '#e9edf6' : t < .88 ? '#bcc5dc' : '#8f9cc0', x, 0, 1, 16); } for (const [x, y] of [[9, 4], [18, 11], [26, 4]]) { const c = x > 22 ? 'v' : 'u'; px(g, c, x - 1, y - 2, 2, 5); px(g, c, x - 2, y - 1, 5, 2); px(g, 'y', x - 1, y - 1, 2, 2); } });
  O.pencil = both(cv(12, 72, g => { px(g, 'k', 1, 12, 10, 60); for (const [x, c] of [[2, 'R'], [3, 'r'], [4, 'r'], [5, 'R'], [6, 'r'], [7, 'r'], [8, 'd'], [9, 'd']]) px(g, c, x, 14, 1, 57); for (let y = 0; y < 13; y++) { const w = Math.round(y * .75); px(g, 'k', 6 - w / 2 - 1 | 0, y, w + 2, 1); px(g, y < 4 ? 'k' : 'I', 6 - w / 2 | 0, y, Math.max(1, w), 1); } })); O.reel = cv(48, 14, g => { px(g, 'k', 0, 0, 48, 5); px(g, 'j', 1, 1, 46, 3); px(g, 'I', 1, 1, 45, 1); px(g, 'k', 4, 5, 40, 5); for (let x = 5; x < 43; x++) px(g, x % 3 === 0 ? 'd' : x % 3 === 1 ? 'r' : 'R', x, 5, 1, 4); px(g, 'k', 0, 9, 48, 5); px(g, 'j', 1, 10, 46, 3); }); return O; }
// ---- the ground, painted point by point: green felt with a seam, cardboard with cross stitches below
export function ground(L, look) { const w = L.w * Q, h = ROWS * Q, P = { shelf: { f: ['#c8f27a', '#86d84e', '#57b63e', '#2f8238'], b: ['#e3a866', '#cf8c4c', '#a9672f', '#7e4622'], e: '#2b1a28' }, cave: { f: ['#ffb9a0', '#e26a5a', '#b53a4a', '#7c2140'], b: ['#6a5a94', '#54467c', '#3f3262', '#2c224a'], e: '#160f26' } }[look], hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), F = P.f.map(hex), Bb = P.b.map(hex), Ee = hex(P.e); return cv(w, h, g => { const im = g.createImageData(w, h), D = im.data, sol = (x, y) => { if (x < 0) x = 0; if (x >= w) x = w - 1; if (y < 0) return false; if (y >= h) y = h - 1; const c = x >> 4, r = y >> 4, k = L.g[r][c]; return k === '#' || (k === '/' && (y & 15) >= 15 - (x & 15)) || (k === '\\' && (y & 15) >= (x & 15)); }; for (let x = 0; x < w; x++) { let d = look === 'cave' && sol(x, 0) ? 40 : 0; for (let y = 0; y < h; y++) { if (!sol(x, y)) { d = 0; continue; } d++; const lap = 7 + [0, 1, 2, 3, 3, 3, 2, 1][(x >> 1) & 7], i = (y * w + x) * 4; let c; if (d === 1) c = Ee; else if (d <= 3) c = F[0]; else if (d <= lap - 2) c = d === 5 && (x & 7) < 4 ? F[0] : F[1]; else if (d <= lap) c = F[2]; else if (d === lap + 1) c = F[3]; else if (d === lap + 2) c = Ee; else { const u = x & 15, v = y & 15, a = (u + v) & 15, b = (u - v) & 15; c = d < lap + 5 ? Bb[2] : (u > 3 && u < 9 && v > 3 && v < 9 && (u - v === 0 || u + v === 12)) || (((x + 8) & 15) > 3 && ((x + 8) & 15) < 9 && ((y + 8) & 15) > 3 && ((y + 8) & 15) < 9 && (((x + 8) & 15) - ((y + 8) & 15) === 0 || ((x + 8) & 15) + ((y + 8) & 15) === 12)) ? Bb[0] : (v === 0 || v === 1) && ((x >> 4) + (y >> 4)) % 3 === 0 ? Bb[2] : Bb[1]; if (!sol(x - 1, y) || !sol(x + 1, y)) c = Ee; else if (!sol(x - 3, y)) c = Bb[0]; else if (!sol(x + 3, y)) c = Bb[2]; if (!sol(x, y + 1)) c = Ee; } if (d > 1 && d <= lap + 2 && (!sol(x - 1, y) || !sol(x + 1, y)) && d > 3) c = Ee; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; } } g.putImageData(im, 0, 0); }); }
// ---- cushions that carry you
export function cushion(w, h, k) { const [l, m, d, s] = [['#ffd0e0', '#f59ab8', '#c8648c', '#fff4f8'], ['#ffe6a0', '#f5c052', '#c0852a', '#fffbe8'], ['#c4e4ff', '#86b8f0', '#4c7cc4', '#f4faff'], ['#d8c8ff', '#a890ec', '#6c54b8', '#f8f4ff']][k % 4], W = w * Q, Hh = h * Q; return cv(W, Hh, g => { for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, W - 1 - x), rnd = y < 6 && e < 6 && (6 - e) ** 2 + (6 - y) ** 2 > 38; if (rnd) continue; const edge = e === 0 || y === 0 || (y < 6 && e < 6 && (6 - e) ** 2 + (6 - y) ** 2 > 27); let c = edge ? C.k : y < 3 ? s : y < 7 ? l : x > W - 6 ? d : x < 4 ? l : m; if (!edge && y === 9 && x % 6 < 3 && e > 3) c = s; if (!edge && y > 12 && (x + y) % 24 < 3 && (x - y + 960) % 24 < 3) c = d; g.fillStyle = c; g.fillRect(x, y, 1, 1); } }); }
// ---- what is far away: a sky of paper, clouds of cotton on threads, balls of wool, books
export function far(look) { const O = {}; if (look === 'cave') { O.sky = ['#1a1030', '#1f1438', '#251842', '#2c1d4c', '#342256', '#3c2860']; O.a = cv(512, 224, (g, w, h) => { for (let i = 0; i < 9; i++) { const x = i * 57 + (i % 3) * 9, t = 40 + (i * 37) % 60; g.fillStyle = '#241742'; g.fillRect(x, 0, 30, t); g.fillRect(x + 3, t, 24, 3); g.fillStyle = '#2f2052'; g.fillRect(x + 4, 0, 4, t); } for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? '#4a357a' : '#8a6cc4'; g.fillRect((i * 97) % w, (i * 53) % h, 1, 1); } }); O.b = cv(384, 120, (g, w, h) => { for (let x = 0; x < w; x++) { const y = 40 + 18 * Math.sin(x / w * 6.283 * 2) + 9 * Math.sin(x / w * 6.283 * 5 + 1) | 0; g.fillStyle = '#140c26'; g.fillRect(x, y, 1, h); g.fillStyle = '#3a2766'; g.fillRect(x, y, 1, 2); } }); return O; }
  O.sky = ['#5aa0f0', '#74b2f6', '#8ec4fa', '#a8d4fc', '#c2e2fc', '#dceefc']; const ball = (g, x, y, r, c) => { const [l, m, d] = c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const e = i * i + j * j; if (e > r * r) continue; const a = Math.sin((i * .9 + j * .5) * .55 + Math.sin(j * .12) * 2), b = Math.sin((i * .4 - j * .95) * .55), t = i + j < 0 ? a : b; g.fillStyle = e > (r - 1.6) ** 2 ? '#35557e' : t > .55 ? l : t < -.62 ? d : m; g.fillRect(x + i, y + j, 1, 1); } };
  O.a = cv(640, 224, (g, w, h) => { for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,.35)'; const x = (i * 131) % w, y = (i * 67) % 120; g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); } const cl = (x, y, s) => { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 18 * s | 0, 0, 1, y); const L = [[8, 9, 8], [18, 6, 10], [30, 8, 9], [40, 11, 6]]; for (const [c, o] of [['#b4cff0', 1], ['#ffffff', 0]]) for (const [a, b, r] of L) for (let j = -r; j <= r; j++) for (let i2 = -r; i2 <= r; i2++) if (i2 * i2 + j * j * 1.3 < r * r) { g.fillStyle = c; g.fillRect(x + (a + i2) * s | 0, y + (b + j) * s + o * 2 | 0, Math.ceil(s), Math.ceil(s)); } }; cl(40, 34, 1); cl(210, 62, 1.4); cl(380, 26, .8); cl(500, 70, 1.1); });
  O.b = cv(576, 150, g => { const P = [['#b9d4ee', '#9fc0e2', '#86aad2'], ['#bcdccf', '#a0c8bc', '#86b0a8'], ['#dcc6e2', '#c4aad2', '#a88fbc']]; ball(g, 70, 122, 60, P[0]); ball(g, 210, 136, 78, P[1]); ball(g, 348, 116, 50, P[2]); ball(g, 470, 134, 74, P[0]); ball(g, 575, 140, 58, P[1]); ball(g, -1, 140, 58, P[1]); });
  O.c = cv(448, 120, (g, w, h) => { let x = 0, i = 0; const K = [['#e88a7a', '#f7b0a0', '#b85a54'], ['#f0c878', '#ffe2a4', '#bf9040'], ['#7ab0a0', '#a4d4c4', '#4c8074'], ['#8a90d0', '#b4b8ec', '#5a60a0'], ['#d8a0c0', '#f0c4dc', '#a46c90']]; while (x < w) { const bw = 14 + (i * 7) % 13, bh = 46 + (i * 29) % 40, [m, l, d] = K[i % 5]; if (i % 6 !== 4) { g.fillStyle = '#4a4468'; g.fillRect(x, h - bh, bw, bh); g.fillStyle = m; g.fillRect(x + 1, h - bh + 1, bw - 2, bh); g.fillStyle = l; g.fillRect(x + 1, h - bh + 1, 2, bh); g.fillStyle = d; g.fillRect(x + bw - 4, h - bh + 1, 3, bh); g.fillStyle = l; g.fillRect(x + 4, h - bh + 7, bw - 9, 2); g.fillRect(x + 4, h - bh + 11, bw - 9, 1); g.fillRect(x + 5, h - 16, bw - 11, 6); } x += bw; i++; } }); return O; }
// ---- letters, 5 x 7
const AB = { A: '0e1111 1f1111 11', B: '1e11111e11111e', C: '0f10101010100f', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010', G: '0f10101311110f', H: '1111111f111111', I: '0e04040404040e', J: '0101010111110e', K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04', W: '1111111515150a', X: '11110a040a1111', Y: '11110a04040404', Z: '1f01020408101f', 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', ':': '000404000404 00', '!': '04040404040004', x: '0000110a040a11', "'": '04040000000000', '.': '00000000000404', ' ': '00000000000000' };
const kept = {}; export const text = (g, s, x, y, c = '#fff', o = '#1f1526') => { const K = s + c + o, im = kept[K] ||= cv(s.length * 6 + 2, 10, q => { for (const [col, D] of [[o, [[0, 1], [2, 1], [1, 0], [1, 2], [2, 2], [0, 0], [2, 0], [0, 2]]], [c, [[1, 1]]]]) { q.fillStyle = col; [...s].forEach((k, i) => { const h = (AB[k] || AB[k.toUpperCase()] || AB[' ']).replace(/ /g, ''); for (let r = 0; r < 7; r++) { const b = parseInt(h.slice(r * 2, r * 2 + 2), 16); for (let u = 0; u < 5; u++) if (b >> (4 - u) & 1) for (const [a, e] of D) q.fillRect(i * 6 + u + a, r + e, 1, 1); } }); } }); g.drawImage(im, x | 0, y | 0); }; export { C as PALETTE, cv };
// ---- things that only stand there
export function decos() { const O = {}, px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = C[c] || c; g.fillRect(x, y, w, h); };
  O.flower = [0, 1].map(f => cv(40, 26, g => { for (const [x, h, c, l] of [[7, 13, 'r', 'R'], [20, 19, 'y', '#fff2a8'], [32, 11, 'M', 'm']]) { const s = f ? 1 : 0, y = 25 - h; px(g, 'N', x, y + 3, 2, h - 2); px(g, 'n', x, y + 3, 1, h - 2); px(g, 'k', x - 5, 24 - 4, 5, 3); px(g, 'n', x - 4, 24 - 3, 4, 2); px(g, 'k', x + 2, 24 - 6, 5, 3); px(g, 'n', x + 2, 24 - 5, 4, 2); for (const [a, b] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) { px(g, 'k', x + a - 2 + s, y + b - 2, 5, 5); } for (const [a, b] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) { px(g, c, x + a - 1 + s, y + b - 1, 3, 3); px(g, l, x + a - 1 + s, y + b - 1, 2, 1); } px(g, 'i', x - 1 + s, y - 1, 3, 3); } }));
  O.sign = cv(32, 30, g => { px(g, 'k', 13, 14, 6, 16); px(g, 'j', 14, 14, 4, 16); px(g, '#e8cda0', 14, 14, 1, 16); px(g, 'k', 1, 1, 30, 17); px(g, 'I', 2, 2, 28, 15); px(g, 'i', 2, 2, 28, 1); px(g, 'j', 2, 16, 28, 1); for (let i = 0; i < 6; i++) px(g, 'r', 19 + i, 9 - (5 - i), 1, 11 - i * 2 > 0 ? (5 - i) * 2 + 1 : 1); px(g, 'r', 7, 8, 12, 3); });
  O.lamp = cv(30, 46, g => { px(g, 'k', 13, 18, 4, 28); px(g, 'Y', 14, 18, 1, 27); px(g, 'y', 15, 18, 1, 27); px(g, 'k', 8, 42, 14, 4); px(g, 'Y', 9, 43, 12, 2); for (let y = 0; y < 17; y++) { const w = y < 3 ? 6 + y * 2 : 10 + Math.round(y * .3); px(g, 'k', 15 - w / 2 - 1 | 0, y + 1, w + 2, 1); px(g, y < 6 ? '#fff7d0' : y < 12 ? '#ffe48a' : '#ffbe50', 15 - w / 2 | 0, y + 1, w, 1); } px(g, 'k', 9, 1, 12, 1); px(g, 'k', 8, 18, 14, 2); });
  // his own Pocket Hoshi, as high as a house
  O.console = cv(84, 122, g => { px(g, 'k', 1, 0, 82, 122); px(g, 'k', 0, 1, 84, 120); px(g, '#bdbaae', 1, 1, 82, 120); px(g, '#dedbd0', 1, 1, 82, 2); px(g, '#dedbd0', 1, 1, 2, 118); px(g, '#8a877c', 80, 3, 3, 118); px(g, '#8a877c', 3, 119, 80, 2); px(g, 'k', 7, 8, 70, 58); px(g, '#474a57', 8, 9, 68, 56); px(g, 'k', 15, 13, 54, 48); px(g, '#8fb163', 16, 14, 52, 46); px(g, '#d9e6a3', 16, 14, 52, 32); px(g, '#3c6b41', 16, 50, 52, 10); px(g, '#13261a', 16, 49, 52, 1); for (const [x, y] of [[24, 42], [52, 34]]) { px(g, '#13261a', x, y, 7, 7); px(g, '#d9e6a3', x + 1, y + 1, 5, 5); } for (const [x, y, n] of [[16, 20, 9], [25, 27, 8], [33, 34, 10], [43, 30, 9], [52, 24, 16]]) { px(g, '#ffb84d', x, y, n, 1); px(g, '#ffe2a4', x + 2, y, 2, 1); } px(g, 'k', 10, 86, 24, 9); px(g, 'k', 17, 79, 10, 23); px(g, 'b', 11, 87, 22, 7); px(g, 'b', 18, 80, 8, 21); px(g, 'B', 11, 87, 22, 1); for (const x of [46, 62]) { px(g, 'k', x + 1, 84, 12, 14); px(g, 'k', x, 85, 14, 12); px(g, '#8a1f45', x + 1, 86, 12, 10); px(g, '#c04a74', x + 2, 86, 8, 2); } for (let i = 0; i < 5; i++) px(g, '#8a877c', 50 + i * 5, 106, 2, 9); px(g, '#1f4a9c', 10, 70, 30, 3); }); return O; }
