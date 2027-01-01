// The headphones come off. The seat of the Lumen, just before the darkness: ARIA talks and talks, and the hero takes the headphones off. One sees it happen; then the picture cuts to black, and the darkness begins (dark.js).
// The cabin is the one of orbit.js and the seat is the one of four.js: four seconds later the headphones are still there in the air, where the hands let them go. The words stay in dark.js, because the recordings are kept under its name
import * as T from './lib/three.module.min.js'; import orbit from './orbit.js'; import { V } from './kit.js'; import { phones, film } from './darkkit.js'; import { SEAT, AIR } from './four.js'; import { offLine } from './dark.js';
export default { ...orbit, name: 'The Headphones', line: 'The seat of the Lumen. ARIA is talking.', expo: 1.32, quiet: 1,
  async make(renderer, scene, Q) { const W = await orbit.make(renderer, scene, Q); if (W.spoon) W.spoon.visible = false; for (const o of W.ol || []) o.visible = false; return W; },
  people(W) { W.voices = { ARIA: {} }; },
  async begin(W, tools) {
    const { say, goal, me, snd, post, live, wait, fade, next } = tools, { button } = film(W, tools), body = me.body, own = body.att[0]?.o, ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }; goal(''); W.level = () => snd.level(); W.hold = 1; W.sit = 1; post.set.fade = 1; post.set.sat = 1;
    Object.assign(me, { x: SEAT.x, z: SEAT.z + .02, yaw: 0, v: 0, base: 0, mode: 'sit', lift: .03, lean: 0, look: 0 }); me.idle = ['m_sit_table_idle_neutral_01']; me.act?.('m_sit_table_idle_neutral_01', .05); phones(me, true);
    // whoever leaves by the menu finds everything as it was
    let held = null, move = null; const clean = () => { me.carry = null; if (held) { held.parent?.remove(held); held = null; } const i = W.up.indexOf(move); if (i >= 0) W.up.splice(i, 1); }, gone = setInterval(() => { if (!live()) { clearInterval(gone); clean(); phones(me, true); } }, 200);
    // two pictures: over the shoulder (the hood with the headphones on it, the desk, the blue world in the window), then the face from the aisle, wide enough for the hands
    const room = { p: V(me.x + .50, 1.42, me.z - .69), q: V(me.x - .10, 1.12, me.z + .76), f: 58, ap: .008, focus: 1.4, lit: .5 }, face = { p: V(me.x + .36, 1.33, 2.30), q: V(me.x, 1.21, me.z + .05), f: 40, ap: .016, focus: 1.12, lit: 1.5 };
    W.shot = room; await Promise.race([snd.chapter('dark'), wait(2.5)]); if (!live()) return; await wait(.3); await fade(0, .9); if (!live()) return;
    // ==== off. The words, the button and their order are the ones of dark.js
    say(offLine); await wait(1.3); if (!live()) return; W.shot = face; await wait(1.3); if (!live()) return; await button('Take off the headphones');
    // both hands go up to the ears. Then the headphones come off, up and a little forward, and that is when ARIA stops. The hands open; up here nothing has a weight, so the headphones stay in the air and turn away slowly, to where four.js finds them
    let t = 0, t0 = 1e9, t1 = 1e9, cup = [V(), V()]; const P0 = V(), Q0 = new T.Quaternion(), S0 = V(1, 1, 1), ONE = V(1, 1, 1), at = V(me.x + AIR[0], body.bone('Neck').pos.y - .42 + AIR[1], me.z + AIR[2]), Qf = new T.Quaternion().setFromEuler(new T.Euler(.5, 2.5, .35)), up = () => V(0, .10, .11).multiplyScalar(ease((t - t1) / .5));
    const hand = s => ({ p: cup[s > 0 ? 0 : 1].clone().add(up()), f: V(-s * .12, .95, -.22), n: V(-s, .05, .10), fist: .18, e: [s * .9, -.45, .05], w: ease((t - t0) / .45) * (1 - ease((t - t1 - .55) / .5)) });
    move = (now, dt) => { t += dt; if (held) { const b = ease((t - t1 - .45) / 1.7); held.position.copy(P0).add(up()).lerp(at, b); held.quaternion.copy(Q0).slerp(Qf, b); held.scale.copy(S0).lerp(ONE, b); } }; W.up.push(move);
    if (own) { own.updateWorldMatrix(true, true); const bx = new T.Box3().setFromObject(own), c = bx.getCenter(V()), sz = bx.getSize(V()); for (const s of [1, -1]) cup[s > 0 ? 0 : 1].set(c.x + s * (sz.x / 2 + .03), c.y - sz.y * .22 - .08, c.z); }
    else { const h = body.bone('Head').P; for (const s of [1, -1]) cup[s > 0 ? 0 : 1].set(h.x + s * .13, h.y, h.z); }
    t0 = t; me.carry = () => ({ L: hand(1), R: hand(-1) }); await wait(.62); if (!live()) return;
    if (own) { own.updateWorldMatrix(true, true); const g = own.clone(true); g.matrixAutoUpdate = true; g.matrix.identity(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.visible = true; g.updateMatrixWorld(true); const c = new T.Box3().setFromObject(g).getCenter(V()); g.position.copy(c).negate(); held = new T.Group(); held.add(g); own.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(c.x, c.y, c.z)).decompose(P0, Q0, S0); held.position.copy(P0); held.quaternion.copy(Q0); held.scale.copy(S0); me.root.parent.add(held); }
    t1 = t; tools.say([]); snd.stopVoice?.(); phones(me, false); snd.tone(900, 60, .07, .5); snd.hush(); await wait(1.45); if (!live()) return;
    await fade(1, .3); if (!live()) return; clearInterval(gone); clean(); next('dark'); } };
