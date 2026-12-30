// The lands of the toy world. Signs: ? box with a button  H box with a heart  T box with ten  b biscuit  = thin shelf  o button  ^ pins  S spring  F flag
import { write } from './land16.js';
const arc = (L, back, y) => L.row(back, y, 'o..o').row(back - 1, y + 1, 'oo');
export const SHELF = { name: 'THE SHELF', look: 'shelf', start: [12.6, 19], ...write(L => {
  // he lands here. Behind him his own console, as high as a house
  L.flat(20).deco('console', 18).deco('flower', 9).cushion(9, 4, 0, 0).row(4, 1, 'o');
  L.flat(9).row(7, 3, '?b?').who('beetle', 1).deco('sign', 9).step(0).flat(6).deco('flower', 3); L.up(2).flat(6).who('beetle', 2).down(2);
  // cushions as stairs, and the first hole
  L.flat(9).cushion(8, 5, 2, 1).cushion(5, 4, 4, 2).row(4, 5, 'ooo'); L.gap(3); arc(L, 3.5 | 0, 2); L.flat(8).who('beetle', 3).who('beetle', 1).row(5, 3, '?H?').deco('flower', 7);
  // a long hill to slide down
  L.up(4).flat(4).row(3, 1, 'oo').down(4).who('beetle', 1).flat(5).who('beetle', 3).who('beetle', 1).deco('flower', 4);
  // the first pot: a room below with nothing but buttons
  L.pot(2, [2, 3, 12]).flat(6).row(5, 3, 'bbb').row(4, 4, 'T').who('moth', 2, 4); L.gap(4).who('reel', 2, 1, { len: 14 }); L.flat(7).row(5, 0, 'F').deco('flower', 2);
  // the frog, the pins, the spring
  L.step(1).flat(9).who('frog', 3).row(7, 0, '^^').cushion(8, 4, 2, 3); L.gap(3).step(-1).flat(5).row(4, 0, 'S').row(5, 7, 'ooooo').row(1, 5, '='); L.row(1, 0, '.').cushion(1, 6, 4, 0).flat(6).row(4, 5, 'oHo'); L.flat(5).who('beetle', 3).pot(3).flat(4).who('beetle', 2).pot(2).flat(3);
  L.gap(3); L.flat(3).step(1); L.gap(3); L.flat(3).step(1); arc(L, 6, 3); L.gap(3); L.flat(6).who('beetle', 2).row(5, 3, 'b?b');
  // a last run, and the ribbon between two pencils
  L.down(3).flat(14).who('moth', 9, 3, { range: 40 }).row(12, 1, 'o.o.o.o').deco('sign', 13).flat(12).deco('flower', 9).flat(4); L.pot(2, [1, 3, 14]).flat(9).deco('flower', 5); }) };
SHELF.ribbon = [SHELF.w - 19, SHELF.D.filter(d => d.k === 'pot').at(-1).h ?? 3];
export const UNDER = { name: 'UNDER THE SHELF', look: 'cave', start: [3, 15], ...write(L => { const roof = (a, b, y) => { for (let x = a; x < b; x++) for (let q = y; q < 22; q++) L.put(x, q, '#'); };
  L.flat(12).deco('lamp', 6).row(5, 1, 'ooo'); L.flat(8).who('beetle', 4).row(6, 3, 'b?b').deco('lamp', 1); L.down(1).flat(7).row(5, 0, '^^').deco('lamp', 1); L.gap(3); L.flat(4).row(3, 1, 'oo'); L.gap(4).who('reel', 2, 1, { len: 16 }); L.flat(8).who('frog', 3).row(6, 3, '?.H').deco('lamp', 7);
  L.up(3).flat(5).who('beetle', 2).deco('lamp', 3).gap(3).flat(4).row(3, 0, 'F'); L.down(4).flat(5).who('beetle', 2).flat(7).row(5, 0, '^^^').row(6, 2, '=====').row(5, 3, 'ooo').deco('lamp', 1);
  // a wall of biscuits. A kicked beetle opens it, a jump goes over it
  L.flat(9).who('beetle', 6).row(2, 0, 'b').row(2, 1, 'b').deco('lamp', 5); L.flat(5).row(4, 1, 'ooo'); L.gap(9).who('reel', 7, 0, { len: 10 }).who('reel', 3, 1, { up: 1, len: 18 }); L.flat(6).deco('lamp', 4).who('frog', 2).step(2).flat(6).row(5, 3, 'T'); L.gap(3); L.step(-1).flat(11).who('beetle', 6).who('beetle', 4).row(9, 1, 'o.o.o').deco('lamp', 6); L.pot(2, 'end').flat(9).deco('lamp', 2); roof(0, L.x, 19); roof(0, 2, 4); }) };
// the water that came in with him through the drain. Nobody can swim here, only Shiyo
export const FLOOD = { name: 'THE FLOOD', look: 'shelf', start: [3, 12], ...write(L => { L.step(4); const S = L.h;
  L.flat(15).deco('sign', 7).deco('flower', 12); L.sea(20).row(16, -1, 'ooo').row(9, 1, 'o..o').row(8, 2, 'oo'); L.row(6, -5, 'ooooo');
  // tin fish, and a duck to stand on
  L.sea(18).who('fish', 14, -3, { range: 46 }).who('fish', 6, -1.4, { range: 40 }).row(12, -6, 'oooooo'); L.sea(16).who('reel', 10, -.1, { len: 26, wd: 26, look: 'duck' }).row(12, 4, 'ooooo').row(5, -5, 'ooo'); L.flat(8).row(6, 0, 'F').row(4, 3, '?H?').deco('flower', 3);
  // mines: over them or under them
  L.sea(24).who('mine', 18, -.6).who('mine', 10, -3).who('mine', 9, 1.6).who('mine', 3, -.6).row(19, 2, 'ooo').row(12, -6, 'oooooo').row(6, -5, 'oo'); L.sea(20).who('moth', 12, 2, { range: 40 }).who('fish', 8, -2, { range: 60 }).who('mine', 15, -4.2).row(16, -2, 'o.o.o.o').row(5, 1, 'o..o').row(4, 2, 'oo');
  L.sea(14).who('reel', 8, -.1, { len: 20, wd: 26, look: 'duck' }).row(10, 5, '?T?'); L.flat(10).row(8, 1, 'o.o').deco('flower', 6); L.pot(2, [4, 3, 6]).flat(8).deco('flower', 5); void S; }) };
// the end of this world: a desk with a lamp, and somebody who doesn't let time go on
export const DESK = { name: 'FOUR TWELVE', look: 'desk', start: [4, 6], arena: [1, 25], clock: 7, ...write(L => { L.flat(26).who('boss', 7); L.pot(2, 'end').flat(3); for (let q = 0; q < 22; q++) { L.put(0, q, '#'); L.put(L.x - 1, q, '#'); } }) };
export const ROOM = { name: 'THE DRAWER', look: 'cave', start: [3, 12], ...write(L => { L.step(-1).flat(22).deco('lamp', 19).deco('lamp', 7); for (let y = 1; y < 4; y++) L.row(17, y, 'ooooooooooo'); L.row(12, 5, 'T'); L.pot(2, [0, 0, 6]).flat(3).deco('lamp', 2); for (let x = 0; x < L.x; x++) for (let q = 14; q < 22; q++) L.put(x, q, '#'); for (let q = 0; q < 22; q++) { L.put(0, q, '#'); L.put(L.x - 1, q, '#'); } }) };
// the way out of the drawer: through the second pot of the shelf
{ const P = SHELF.D.filter(d => d.k === 'pot'), out = P[1]; ROOM.D.find(d => d.k === 'pot').go = [0, out.x + .81, out.y]; const u = UNDER.D.find(d => d.k === 'pot'); SHELF.D.filter(d => d.k === 'pot').at(-1).go = [1, 3, 15]; }
UNDER.D.find(d => d.k === 'pot').go = [3, 3, 10];
export const LANDS = [SHELF, UNDER, ROOM, FLOOD, DESK];
