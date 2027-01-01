// Four seconds. The seat of the Lumen, where the headphones came off: the whole darkness took four seconds, and here they talk about it. The cabin is the one of orbit.js
import * as T from './lib/three.module.min.js'; import orbit from './orbit.js'; import { V } from './kit.js'; import { phones, fourLines } from './darkkit.js';
const SEAT = V(-.52, 0, 1.12), AIR = [.30, .18, .32];
export default { ...orbit, name: 'Four Seconds', line: 'The Lumen, high above a blue world. The headphones are in your hand.', expo: 1.32,
  async make(renderer, scene, Q) { const W = await orbit.make(renderer, scene, Q); if (W.spoon) W.spoon.visible = false; for (const o of W.ol || []) o.visible = false; return W; },
  people(W) { W.voices = { ARIA: {} }; },
  async begin(W, { say, goal, me, snd, post, live, wait, fade, next }) {
    const talk = L => say(L).then(() => live() || new Promise(() => { })), body = me.body, own = body.att[0]?.o; goal(''); W.level = () => snd.level(); W.hold = 1; W.sit = 1; post.set.fade = 1; post.set.sat = 1;
    Object.assign(me, { x: SEAT.x, z: SEAT.z + .02, yaw: 0, v: 0, base: 0, mode: 'sit', lift: .03, lean: 0, look: 0 }); me.idle = ['m_sit_table_idle_neutral_01']; me.act?.('m_sit_table_idle_neutral_01', .05);
    // the headphones: up here nothing has a weight, so they float next to the shoulder, where the hand has let them go, and turn slowly. A copy of the hero's own pair; the real one is hidden until it goes back on
    let held = null, drift = null; if (own) { const g = own.clone(true); g.matrixAutoUpdate = true; g.matrix.identity(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.visible = true; g.updateMatrixWorld(true); const bx = new T.Box3().setFromObject(g), c = bx.getCenter(V()); g.position.copy(c).negate(); held = new T.Group(); held.add(g); me.root.parent.add(held); phones(me, false); const at = V(me.x + AIR[0], (body.bone('Neck').pos.y - .42) + AIR[1], me.z + AIR[2]); drift = t => { held.position.set(at.x + .018 * Math.sin(t * .31), at.y + .022 * Math.sin(t * .23 + 1), at.z + .015 * Math.cos(t * .19)); held.rotation.set(.5 + .22 * Math.sin(t * .17), 2.5 + t * .11, .35 + .18 * Math.sin(t * .13 + 2)); }; drift(0); W.up.push(drift); }
    const on = () => { if (held) { held.parent?.remove(held); held = null; const i = W.up.indexOf(drift); if (i >= 0) W.up.splice(i, 1); } phones(me, true); }; { const g = setInterval(() => { if (!live()) { clearInterval(g); on(); } }, 200); }
    // three quiet pictures: the cabin with the blue world in the window, the face from the aisle, the face from the window side
    const room = { p: V(.62, 1.50, -1.75), q: V(-.10, 1.10, 2.6), f: 60, ap: .012, focus: 3.0, lit: .6 }, face = (s = .34, f = 32) => ({ p: V(me.x + s, 1.30, 2.22), q: V(me.x, 1.17, me.z + .05), f: f + 3, ap: .02, focus: 1.05, lit: 1.5 });
    const S = { room: () => { W.shot = room; }, face: () => { W.shot = face(); }, near: () => { W.shot = face(-.30, 28); }, hand: () => { W.shot = face(.42, 36); }, arms: () => { W.shot = face(.30, 30); } };
    W.shot = room; await Promise.race([snd.chapter('darkkit'), wait(2.5)]); if (!live()) return; await wait(.3); await fade(0, 1.1); await wait(.5);
    await talk(fourLines(S)); await wait(.5); W.shot = face(.30, 30); on(); snd.tock?.(); await wait(1.5); await fade(1, .7); next('glacius'); } };
