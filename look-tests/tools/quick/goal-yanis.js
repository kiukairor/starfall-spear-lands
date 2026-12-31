// The goal game against Yanis in the village, with a real E key, also badly. A robot walks the story to the game; from there only the E key shoots.
// usage: node goal-yanis.js mash|late|near [prefix]     PORT=8124, TEST=1 is testing mode, W and H give the size of the pictures
//   mash: presses E all the time.   late: waits three seconds after every save, then shoots when Yanis is furthest from the ring (the player who does what the tip says).
//   near: shoots four times when Yanis stands at the ring, then plays like "late".
// Prints every save and the goal, with the seconds of play. "NO GOAL" after 150 seconds of the game means: a player can be stuck there.
const { chromium } = require('playwright'); (async () => {
  const [, , mode = 'late', pre = 'goal-'] = process.argv, port = process.env.PORT || 8124, o = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }; if (process.env.CHROME) o.executablePath = process.env.CHROME;
  const b = await chromium.launch(o), p = await b.newPage({ viewport: { width: +process.env.W || 640, height: +process.env.H || 360 } }), id = `[goal ${mode}]`;
  p.on('pageerror', e => console.log(id, 'ERR', e.message)); await p.addInitScript(t => localStorage.setItem('starfall-testing', t), process.env.TEST || '0');
  await p.goto(`http://127.0.0.1:${port}/limoges/index.html?test#village`); await p.waitForFunction('window.ready', null, { timeout: 90000 }); await p.evaluate(() => { dbg.begin(); dbg.W.robotGo = 1; });
  let t = 0, g0 = 0, saves = 0, last = '', n = 0, down = 0, shots = 0; const t0 = Date.now(), pic = async s => { await p.evaluate(() => dbg.draw()); await p.screenshot({ timeout: 150000, path: __dirname + '/' + pre + mode + '-' + (n++) + '-' + s + '.png' }).catch(e => console.log(id, 'no picture')); };
  while (Date.now() - t0 < (+process.env.MAX || 420000)) {
    const s = await p.evaluate(mode => { const D = dbg, W = D.W, me = D.me, c = D.cast, g = document.querySelector('#goal').textContent, act = document.querySelector('#act'), label = act.className.startsWith('on') ? act.textContent : '', M = window.GM ||= { mv: 0, rz: 0, best: 0, bad: 0 }, game = /Score one goal/.test(g);
      W.robotGo = 1; const q = W.robot && !W.hold ? W.robot(g, c, me) : null; let go = 0, press = '', gap = -1;
      if (game) { const ring = W.soft.find(m => m.geometry && m.geometry.type === 'RingGeometry'); if (ring) { gap = Math.abs(ring.position.z - c.yanis.z); M.mv = Math.abs(ring.position.z - M.rz) > 1e-4 ? M.mv + .1 : 0; M.rz = ring.position.z; }
        if (/Shoot/.test(label) && M.mv > 0) { if (mode === 'mash') press = 'e'; else if (mode === 'near' && M.bad < 4) { if (M.mv > 1 && gap < .3) { press = 'e'; M.bad++; } } else if (M.mv > 3 && gap > 1.0 && gap < M.best) press = 'e'; } M.best = gap; if (press) M.mv = 0; }
      else if (q) { D.look.yaw = Math.atan2(q.x - me.x, q.z - me.z); D.look.idle = 9; go = Math.hypot(q.x - me.x, q.z - me.z) > .25; if (/^Ask|^Talk/.test(label)) press = 'e'; }
      const cur = document.querySelector('#words').textContent; if (!game && D.story.q && M.line === cur) D.story.next(); M.line = cur; if (D.story.quizOn) D.story.quizOn(0); for (let i = 0; i < (game ? 6 : 15); i++) D.tick(1 / 60);
      return { g, game, go, press, gap, label, w: document.querySelector('#say').className ? document.querySelector('#words').textContent : '', fade: D.post.set.fade, x: me.x, z: me.z }; }, mode);
    t += s.game ? .1 : .25; if (s.game && !g0) { g0 = t; console.log(id, 'the game begins after', t.toFixed(0), 's of play'); }
    if (s.w !== last) { last = s.w; if (g0 && s.w) console.log(id, (t - g0).toFixed(1) + 's', s.w); if (/^Forty-eight|^Forty-nine|^Wait until|^Fifty/.test(s.w)) { saves++; if (saves === 1) await pic('saved'); } if (/went in/.test(s.w)) { console.log(id, 'GOAL after', saves, 'saves,', shots, 'shots,', (t - g0).toFixed(0), 's of the game'); await pic('goal'); break; } }
    if (g0 && t - g0 > 150) { console.log(id, 'NO GOAL in 150 s of the game:', saves, 'saves,', shots, 'shots'); await pic('nogoal'); break; }
    if (!!s.go !== !!down) { down = s.go; await p.keyboard[down ? 'down' : 'up']('w'); }
    if (s.press) { await p.keyboard.press(s.press); if (s.game) { shots++; console.log(id, (t - g0).toFixed(1) + 's', 'E, Yanis is', s.gap.toFixed(2), 'm from the ring'); } } }
  console.log(id, 'end', t.toFixed(0), 's of play'); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
