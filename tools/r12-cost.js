// What Glacius costs: draw calls and triangles at six spots, by day and by night, shadows and mirror included. It prints one line per spot.
//   a test runner gives `p` (the page) and `h` (open, ev, wait):   runner tools/r12-cost.js file:///.../index.html
//   in the console of a running game (Captain's list open, on Glacius):   r12cost()
const SPOTS = [['terrace', 134.5, 34, Math.PI], ['nave from the door', 118, 33.4, Math.PI], ['long gallery', 116, 21, Math.PI], ['lamp room', 99, 45, Math.PI], ['before the wave', 60.5, 32, Math.PI], ['lake shore', 50, 41, 0]];
const OLD = [['terrace', 116, 104, 2.6], ['nave from the door', 110, 100, 1.2], ['long gallery', 96, 104, 0.6], ['lamp room', 104, 92, 3.6], ['before the wave', 60, 48, 2.4], ['lake shore', 50, 42, 0.8]]; // v0.19: the same six moments on the old map
const count = ([spots, night]) => {
  const g = R.renderer, real = g.renderBufferDirect, out = []; let c = 0, t = 0;
  g.renderBufferDirect = function (cam, sc, geo, m, o, grp) { c++; const n = grp ? grp.count : geo.drawRange.count < Infinity ? geo.drawRange.count : geo.index ? geo.index.count : geo.attributes.position.count; t += n / 3 * (o.isInstancedMesh ? o.count : geo.instanceCount && geo.instanceCount < Infinity ? geo.instanceCount : 1); return real.apply(this, arguments); };
  for (const [name, x, z, yaw] of spots) {
    G.clock = night ? 0 : 60; if (typeof hallHours === 'function') hallHours(night); const p = G.player; p.x = x * PX; p.y = z * PX; let worst = [0, 0];
    for (let a = 0; a < 8; a++) { p.angle = R.cam.yaw = yaw + a * Math.PI / 4; R.cam.ready = false; window.__skip = true; __frames(4, 33); window.__skip = false; GFX.shadowDue = true; c = t = 0; __frames(1, 16); if (c > worst[0]) worst = [c, t]; }
    out.push([name, worst[0], Math.round(worst[1] / 1000)]);
  }
  g.renderBufferDirect = real; return out;
};
if (typeof module !== 'undefined') module.exports = async (p, h) => {
  await h.open(); await h.wait(800); await h.ev(() => { localStorage.clear(); localStorage.setItem(CAPTAIN_PASS, CAPTAIN_LOCK); const s = STEP_AT.g_look ?? STEP_AT.g_lab, g = captainProg(s, captainPlanet(s)); g.captain = 1; g.anom = { date: 1, on: 1 }; hideScreen('menu-screen'); startGame(g); }); await h.wait(6000);
  await h.ev(() => { for (let i = 0; i < 60; i++) { if (G.dialogue) { G.dialogue.i = 99; nextDialogueLine(); } if (G.cine) endCine(); __frames(1, 33); } }); const old = await h.ev(() => typeof HALL === 'undefined');
  for (const night of [false, true]) for (const [n, c, t] of await h.ev(count, [old ? OLD : SPOTS, night])) console.log('COST', night ? 'night' : 'day  ', n.padEnd(20), String(c).padStart(5), 'calls', String(t).padStart(6), 'k triangles');
};
