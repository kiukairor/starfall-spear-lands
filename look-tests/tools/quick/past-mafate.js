// Mafate: walking past the two of Voss on the path, with real keys (W, Shift), well and badly. A robot walks to the place; from there the keys decide.
// usage: node past-mafate.js wait|now|run|mid|short [prefix]     PORT=8124, TEST=1 is testing mode, TOP=1 takes the pictures from above, W and H give their size
//   wait: stands at the corner until both have their backs to the path for their long look (under the tree fern), then walks past on the other side.   now: walks on at once, on the side away from them.
//   short: goes at the first moment their backs are turned, also when it is their short look on the mountain side (they catch him).
//   mid: waits like "wait", but walks down the middle of the path.   run: waits, then runs (Shift): they hear that.
// Prints PAST (unseen) or CAUGHT with the place, every line, and a picture every three seconds of the try (at most 12). He tries up to three times.
const { chromium } = require('playwright'); (async () => {
  const [, , mode = 'wait', pre = 'past-'] = process.argv, port = process.env.PORT || 8124, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +process.env.W || 640, height: +process.env.H || 360 } }), id = `[mafate ${mode}]`;
  p.on('pageerror', e => console.log(id, 'ERR', e.message)); await p.addInitScript(t => localStorage.setItem('starfall-testing', t), process.env.TEST || '0');
  await p.goto(`http://127.0.0.1:${port}/limoges/index.html?test#mafate`); await p.waitForFunction('window.ready', null, { timeout: 90000 }); await p.evaluate(() => { dbg.begin(); dbg.W.robotGo = 1; });
  const down = {}, key = async (k, on) => { if (!!down[k] !== !!on) { down[k] = on; await p.keyboard[on ? 'down' : 'up'](k); } }; let t = 0, last = '', n = 0, t1 = 0, shot = 0, tries = 0; const t0 = Date.now();
  while (Date.now() - t0 < (+process.env.MAX || 400000)) {
    const s = await p.evaluate(([mode, top]) => { const D = dbg, W = D.W, me = D.me, c = D.cast, g = document.querySelector('#goal').textContent, M = window.PM ||= { go: 0, t: 0 }, H = W.hike, G = H && H.g, act = document.querySelector('#act'), label = act.className.startsWith('on') ? act.textContent : ''; let to = null, run = 0, press = '', st = '';
      if (/Get past/.test(g) && H && !H.done && !W.hold) { M.t += .25; const [a, b] = G.who, side = Math.sign((a.z + b.z) / 2 - W.robot('Follow', c, me).z) || 1, backs = [a, b].every(q => Math.cos(q.yaw) * side > .75 && q.v < .05 && (mode === 'short' || q.rest > 8)), zp = x => { const r = W.robot('Follow', c, { x: x - 1.6, z: 0 }); return r.z; };
        if (mode === 'now' || backs && M.t > 2) M.go = M.go || side; if (!M.go) { to = Math.abs(me.x - 20.6) > .4 ? [20.6, me.z] : null; } else { const x = me.x + 1.5; to = [x, me.z + ((mode === 'mid' ? 0 : -M.go * 2.0) + zp(x) - me.z) * .6]; run = mode === 'run'; }
        st = 'men ' + [a, b].map(q => q.x.toFixed(1) + ' ' + q.z.toFixed(1) + ' yaw ' + q.yaw.toFixed(2)).join(' | ') + (backs ? ' BACKS' : '') + ' seen ' + G.s.toFixed(2); }
      else { if (H && (H.busy || H.done)) { M.go = 0; M.t = 0; } if (W.robot && !W.hold && !(H && H.done)) { const q = W.robot(g, c, me); if (q) to = [q.x, q.z]; if (label && !/Shout/.test(label)) press = 'e'; } }
      if (to) { D.look.yaw = Math.atan2(to[0] - me.x, to[1] - me.z); D.look.idle = 9; }
      const cur = document.querySelector('#words').textContent; if (D.story.q && M.line === cur) D.story.next(); M.line = cur; for (let i = 0; i < 15; i++) D.tick(1 / 60);
      const e = document.querySelector('#say'); return { g, w: e.className ? document.querySelector('#who').textContent + ': ' + document.querySelector('#words').textContent : '', x: +me.x.toFixed(1), z: +me.z.toFixed(1), go: !!to && !W.hold && !press && Math.hypot(to[0] - me.x, to[1] - me.z) > .2, run, press, st, on: !!(H && /Get past/.test(g)), done: H ? H.done : 0, tries: H ? H.tries : 0, fade: D.post.set.fade }; }, [mode, process.env.TOP || '']);
    t += .25; if (s.w !== last) { last = s.w; if (s.w) console.log(id, t.toFixed(0) + 's', s.w); }
    if (s.on && !t1) { t1 = t; console.log(id, 'at the two men after', t.toFixed(0), 's of play'); }
    if (s.tries > tries) { tries = s.tries; console.log(id, (t - t1).toFixed(0) + 's', 'CAUGHT at', s.x, s.z, '(try ' + tries + ')'); }
    if (t1 && s.st && t >= shot && n < 12 && s.fade < .5) { shot = t + 3; console.log(id, (t - t1).toFixed(0) + 's', 'he', s.x, s.z, s.st); await p.evaluate(top => { const D = dbg, W = D.W, V = D.cam.position.constructor, keep = W.shot; if (top) { W.shot = { p: new V(25, W.height(25, -.6) + 13, -.59), q: new V(25, W.height(25, -.6), -.6), f: 50, ap: .001, focus: 13 }; for (let i = 0; i < 2; i++) D.tick(1e-4); } D.draw(); W.shot = keep; }, process.env.TOP || ''); await p.screenshot({ timeout: 150000, path: __dirname + '/' + pre + mode + '-' + String(n++).padStart(2, '0') + '.png' }).catch(e => console.log(id, 'no picture')); }
    if (s.done === 2) { console.log(id, (t - t1).toFixed(0) + 's', 'PAST, unseen, at', s.x, s.z, 'after', tries, 'tries that went wrong'); for (let i = 0; i < 8; i++) await p.evaluate(() => { for (let i = 0; i < 15; i++) dbg.tick(1 / 60); return 0; }); await p.evaluate(() => dbg.draw()); await p.screenshot({ timeout: 150000, path: __dirname + '/' + pre + mode + '-past.png' }).catch(e => console.log(id, 'no picture')); break; }
    if (s.done === 1 || tries >= 3) { console.log(id, (t - t1).toFixed(0) + 's', 'NOT PAST:', tries, 'tries; the story sent them away', s.done); break; }
    if (t1 && t - t1 > 150) { console.log(id, 'NOT PAST in 150 s (he never found a moment)'); break; }
    await key('Shift', s.go && s.run ? 1 : 0); await key('w', s.go ? 1 : 0);
    if (s.press) await p.keyboard.press(s.press); }
  console.log(id, 'end', t.toFixed(0), 's of play'); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
