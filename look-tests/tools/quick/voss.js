// Voss's people with real keys, also badly. A robot walks to the place where they stand; from there real key presses decide.
// usage: node voss.js reunion talk|sea|fight|lose|nut|stone|bump [prefix]     the third group at the lava: the three answers, a coconut in a fight, a stone into the bushes, walking into them and into the lava
//        node voss.js mafate valley|up|at|behind|walk|sneak|turn [prefix]   the two on the path: shout to a side, shout at them, walk into them (then Shiyo's spark), walk on along the path, turn with the D key and shout
// SHOT='regex' takes a picture when a line that fits is on the screen (at most 14). LATER=3 takes one more, three seconds after each such line. TEST=1 is testing mode. Prints every line, every error, and where he is when the goal changes
const { chromium } = require('playwright'); (async () => {
  const [, , place = 'reunion', mode = 'talk', pre = 'voss-'] = process.argv, RX = process.env.SHOT ? new RegExp(process.env.SHOT) : null;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +process.env.W || 640, height: +process.env.H || 360 } }), id = `[${place} ${mode}]`;
  p.on('pageerror', e => console.log(id, 'ERR', e.message, (e.stack || '').split('\n').slice(1, 3).join('|'))); p.on('console', x => x.type() === 'error' && console.log(id, 'C', x.text().slice(0, 300)));
  await p.addInitScript(([t, ls]) => { localStorage.setItem('starfall-testing', t); for (const [k, v] of Object.entries(JSON.parse(ls))) localStorage.setItem(k, v); }, [process.env.TEST || '0', process.env.LS || '{}']);
  await p.goto(`http://127.0.0.1:8124/limoges/index.html?test#${place}`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); await p.evaluate(() => { dbg.begin(); dbg.W.robotGo = 1; dbg.W.autoLog = 1; });
  const down = {}, key = async (k, on) => { if (!!down[k] !== !!on) { down[k] = on; await p.keyboard[on ? 'down' : 'up'](k); } }; let t = 0, last = '', lastG = '', n = 0, wait = 0, shotAt = -1; const M0 = {}, LATER = +process.env.LATER || 0, later = []; const t0 = Date.now(), MAX = +process.env.MAX || 150000;
  while (Date.now() - t0 < MAX) {
    const s = await p.evaluate(([place, mode]) => { const D = dbg, W = D.W, me = D.me, c = D.cast, g = document.querySelector('#goal').textContent, M = window.VM ||= { n: 0, t: 0, st: 0 }, act = document.querySelector('#act'); let to = null, press = '', hold = '', yaw = null, done = 0;
      const RK = [[9.0, -1.8], [12.3, -4.3], [15.8, -1.9], [19.4, -2.0], [22.9, -3.6], [26.3, -1.6], [29.6, -1.3], [34.5, -1.3]], label = act.className.startsWith('on') ? act.textContent : '';
      if (place === 'reunion') { const H = W.men?.hot, G = H?.g;
        if (/smell/.test(g)) { if (mode === 'nut' && !H.nut) { to = [3.6, 9.2]; if (/coconut/.test(label)) press = 'e'; } else if (mode === 'stone' && !W.men.stones) { to = [-8.6, 8.3]; if (/stones/.test(label)) press = 'e'; } else to = [3, -1.6]; }
        else if (/sea/.test(g)) to = me.x > 1.5 && me.z < 9 ? [0, me.z + 3] : [me.x < -2 ? me.x : me.x - .4, 30];
        else if (/Cross/.test(g)) { const r = W.rock, free = !G || G.down || G.blind || G.away;
          if (mode === 'bump' && M.st < 1 && !r) { to = [9, -1.8]; if (me.x > 6.2) M.st = 1; }   // dry and straight into the lava: he loses and begins again
          else if (!free && !r && mode === 'stone' && M.st < 3) { if (M.st < 2) { to = [-3, 1.5]; if (Math.hypot(me.x + 3, me.z - 1.5) < .6) M.st = 2; } else if (G.to) { M.st = 3; } else { yaw = Math.atan2(-3, -7); if (/stone/.test(label) && M.t++ > 20) { press = 'e'; M.t = -200; } } }
          else if (!free && !r && mode === 'stone') to = me.x < 4 ? [5.6, -1.8] : [9, -1.8];
          else if (!free && !r) to = [c.lychee.x, c.lychee.z];                                   // straight at them
          else if (!r) to = me.x < 4 ? [5.6, -1.8] : [9, -1.8]; else { const i = RK.findIndex(q => Math.abs(q[0] - r.x) < .3); to = RK[i + 1]; }
          if ((r || me.x > 6.2) && W.button && /Jump/.test(label)) press = ' ';
          if (W.fight && /coconut/.test(label)) press = 'e';
          if (mode === 'lose') { if (W.fight && !M.lost) { W.robotLose = 1; M.inF = 1; } else if (M.inF) { M.lost = 1; W.robotLose = 0; } } }
        else if (/house/.test(g)) done = 1; }
      else { const H = W.hike, G = H?.g;
        if (/Get past/.test(g) && H && !H.done && !W.hold) { M.t++;
          if (mode === 'walk') to = [G.who[0].x, G.who[0].z]; else if (mode === 'sneak') to = [me.x + 1.5, me.z + (W.robot('Follow', c, me).z - me.z)];
          else if (mode === 'turn') { if (M.t < 4) hold = 'd'; else if (M.t > 30 && /Shout/.test(label)) { press = 'e'; M.t = 0; } }
          else { yaw = { valley: 0, up: Math.PI, at: Math.PI / 2, behind: -Math.PI / 2 }[mode]; if (M.t > 25 && /Shout/.test(label)) { press = 'e'; M.t = -100; } } }
        else if (W.robot) { const q = W.robot(g, c, me); if (q) to = [q.x, q.z]; if (/Smell/.test(g)) done = 1; if (label && !/Shout/.test(label)) press = 'e'; } }
      if (to) yaw = Math.atan2(to[0] - me.x, to[1] - me.z); if (yaw != null) { D.look.yaw = yaw; D.look.idle = 9; }
      const cur = document.querySelector('#words').textContent; if (D.story.q && !W.fight && M.line === cur) D.story.next(); M.line = cur; for (let i = 0; i < 15; i++) D.tick(1 / 60);
      const e = document.querySelector('#say'); return { g, w: e.className ? document.querySelector('#who').textContent + ': ' + document.querySelector('#words').textContent : '', quiz: !!D.story.quizOn, x: +me.x.toFixed(1), z: +me.z.toFixed(1), yaw: +D.look.yaw.toFixed(2), go: !!to && !W.hold && !press, press, hold, done, fight: !!W.fight, label, fade: D.post.set.fade, seen: localStorage.getItem('starfall-voss-seen'), lost: M.lost }; }, [place, mode]); M0.lost = s.lost; if (process.env.POS && Math.round(t * 4) % 20 === 0) console.log(id, t.toFixed(0) + 's', 'pos', s.x, s.z, 'yaw', s.yaw, s.label);
    t += .25; if (s.w !== last) { last = s.w; if (s.w) console.log(id, t.toFixed(0) + 's', s.w); if (RX && RX.test(s.w)) { shotAt = t; if (LATER) later.push(t + LATER); } }
    if (later.length && t >= later[0] && n < 14) { later.shift(); await p.evaluate(() => dbg.draw()); await p.screenshot({ path: __dirname + '/' + pre + String(n++).padStart(2, '0') + 'b.png' }); }
    if (s.g + (s.fight ? ' FIGHT' : '') !== lastG) { lastG = s.g + (s.fight ? ' FIGHT' : ''); console.log(id, t.toFixed(0) + 's', 'GOAL', lastG || '-', s.x, s.z, 'yaw', s.yaw, s.label ? 'button: ' + s.label : ''); }
    if (shotAt > 0 && t >= shotAt && s.fade < .5 && n < 14) { shotAt = -1; await p.evaluate(() => dbg.draw()); await p.screenshot({ path: __dirname + '/' + pre + String(n++).padStart(2, '0') + '.png' }); }
    if (s.done) { console.log(id, 'THROUGH at', t.toFixed(0) + 's', 'voss seen:', s.seen); break; }
    await key('w', s.go ? 1 : 0); await key('d', s.hold === 'd' ? 1 : 0);
    if (s.quiz) { const k = { talk: '1', sea: '2', fight: '3', nut: '3', bump: '1', stone: '1', lose: M0.lost ? '1' : '3' }[mode] || '1'; await p.keyboard.press(k); console.log(id, t.toFixed(0) + 's', 'answer', k); }
    else if (s.press && (wait -= .25) <= 0) { wait = .5; await p.keyboard.press(s.press === ' ' ? 'Space' : s.press); if (s.press !== ' ') console.log(id, t.toFixed(0) + 's', 'key', s.press, s.label, 'at', s.x, s.z, 'yaw', s.yaw); } }
  console.log(id, 'end', t.toFixed(0) + 's of play'); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
