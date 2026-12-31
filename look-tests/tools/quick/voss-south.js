// Voss's people in Senegal and in Kabylia, with real keys, also badly. Nobody is fought there, so the tests are: every answer, walking into them and into their car, and ways round them.
// A robot walks where the story wants him; the W key, the E key and the answers are real key presses.
// usage: node voss-south.js dakar lesson1|lesson2|lesson3 [prefix]     to the end of the surf lesson; the number is the answer at the queue
//        node voss-south.js dakar bump1|bump2|bump3 [prefix]           after the first scene he walks straight into them; the number is the answer to "Are you a bottle cap?"
//        node voss-south.js dakar round [prefix]                       he walks round them along the houses and never sees the first scene
//        node voss-south.js village radio1|radio2|radio3 [prefix]      he looks into the clean car; the number is what Voss hears from now on
//        node voss-south.js village skip1|skip2|skip3 [prefix]         he never looks into the car; the number is the way he sends them at the end
//        add "end" to a village mode (radio2end) and he plays on, through the repair, to the next place
//        node voss-south.js village car [prefix]                       he walks into the rented car from four sides, then goes on
// TOP=1 takes these pictures from above the two men, TOP=side from the side (to see where they really are)
// SHOT='regex' takes a picture when a line that fits is on the screen (at most 16). W and H give the size of the picture. TEST=1 is testing mode. Prints every line, every error, and where he is when the goal changes
const { chromium } = require('playwright'); (async () => {
  const [, , place = 'dakar', mode = 'lesson1', pre = 'south-'] = process.argv, RX = process.env.SHOT ? new RegExp(process.env.SHOT) : null;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +process.env.W || 640, height: +process.env.H || 360 } }), id = `[${place} ${mode}]`;
  p.on('pageerror', e => console.log(id, 'ERR', e.message, (e.stack || '').split('\n').slice(1, 3).join('|'))); p.on('console', x => (x.type() === 'error' || /^where/.test(x.text())) && console.log(id, 'C', x.text().slice(0, 300)));
  await p.addInitScript(([t, ls]) => { localStorage.setItem('starfall-testing', t); for (const [k, v] of Object.entries(JSON.parse(ls))) localStorage.setItem(k, v); }, [process.env.TEST || '0', process.env.LS || '{}']);
  await p.goto(`http://127.0.0.1:8124/limoges/index.html?test#${place}`); await p.waitForFunction('window.ready', null, { timeout: 60000 }); await p.evaluate(() => { dbg.begin(); dbg.W.robotGo = 1; });
  const down = {}, key = async (k, on) => { if (!!down[k] !== !!on) { down[k] = on; await p.keyboard[on ? 'down' : 'up'](k); } }; let t = 0, pend = 0, last = '', lastG = '', n = 0, wait = 0, shotAt = -1, endAt = 0; const t0 = Date.now(), MAX = +process.env.MAX || 240000, num = mode.replace(/\D/g, '') || '1';
  while (Date.now() - t0 < MAX) {
    const s = await p.evaluate(([place, mode]) => { const D = dbg, W = D.W, me = D.me, c = D.cast, g = document.querySelector('#goal').textContent, M = window.VM ||= { st: 0, t: 0, near: 9 }, act = document.querySelector('#act'), label = act.className.startsWith('on') ? act.textContent : ''; let to = null, press = '', done = 0, note = '';
      if (D.here.name && M.name && D.here.name !== M.name) return { done: 1, g: 'next place: ' + D.here.name, w: '', seen: localStorage.getItem('starfall-voss-seen') }; M.name = D.here.name; W.robotGo = /Score one goal/.test(g) || /Shoot/.test(label) ? 2 : 1; const q = W.robot && !W.hold ? W.robot(g, c, me) : null;
      if (place === 'dakar') { const N = W.ngor;
        if (/^bump/.test(mode) && N && N.told && !N.fooled && !N.gone && !W.hold) to = [c.melon.x, c.melon.z];
        else if (mode === 'round' && N && !N.told && /team Sarr/.test(g) && !W.hold) { const P = [[-8, .1], [5, -.1], [7.7, 3.9]]; if (M.st < 2 && Math.hypot(me.x - P[M.st][0], me.z - P[M.st][1]) < .8) M.st++; to = P[M.st]; }
        else if (q) to = [q.x, q.z]; }
      else { const K = W.figs, car = K?.car;
        if (/^radio/.test(mode) && K && K.stage === 1 && K.radio < 0 && !W.hold) { to = car ? [car.x + 1.3, car.z + 1.5] : null; if (/clean car/.test(label)) press = 'e'; }
        else if (mode === 'car' && car && K.stage === 1 && M.st < 8 && !W.hold) { const P = [[car.x + 4, car.z], [car.x, car.z + 4.4], [car.x - 4, car.z + .2], [car.x - .3, car.z - 2.4]][M.st >> 1].map(v => +v.toFixed(1)); if (M.st % 2 === 0) { to = P; if (Math.hypot(me.x - P[0], me.z - P[1]) < .7) { M.st++; M.t = 0; M.near = 9; } } else { to = [car.x, car.z]; M.near = Math.min(M.near, Math.hypot(me.x - car.x, me.z - car.z)); if (M.t++ > 22) { note = 'walked into the car from ' + P + ': nearest to its middle ' + M.near.toFixed(2) + ' m'; M.st++; } } }
        else if (q) { to = [q.x, q.z]; if (/^Ask/.test(label)) press = 'e'; }
        if (K && K.stage === 3 && !W.hold && !/end$/.test(mode)) done = 2; }
      if (to) { D.look.yaw = Math.atan2(to[0] - me.x, to[1] - me.z); D.look.idle = 9; }
      if (to && !W.hold && !press && Math.hypot(to[0] - me.x, to[1] - me.z) > .25) { M.still = Math.hypot(me.x - M.px, me.z - M.pz) < .03 ? (M.still || 0) + 1 : 0; if (M.still === 32) note = 'STUCK for 8 s at ' + me.x.toFixed(1) + ' ' + me.z.toFixed(1) + ' on the way to ' + to.map(v => v.toFixed(1)); } else M.still = 0; M.px = me.x; M.pz = me.z;
      const cur = document.querySelector('#words').textContent; if (D.story.q && !W.fight && M.line === cur) D.story.next(); M.line = cur; for (let i = 0; i < 15; i++) D.tick(1 / 60);
      const e = document.querySelector('#say'), txt = document.body.innerText, mine = /beep at your headphones|What is the queue for|What does Voss hear|Which way do you send them/.test(txt);
      return { g, w: e.className ? document.querySelector('#words').textContent : '', who: document.querySelector('#who').textContent, quiz: !!D.story.quizOn, mine, x: +me.x.toFixed(1), z: +me.z.toFixed(1), go: !!to && !W.hold && !press && Math.hypot(to[0] - me.x, to[1] - me.z) > .25, press, done, label, note, fade: D.post.set.fade, seen: localStorage.getItem('starfall-voss-seen') }; }, [place, mode]);
    t += .25; if (s.note) console.log(id, t.toFixed(0) + 's', s.note); if (pend && s.w === last) console.log(id, t.toFixed(0) + 's', s.who + ': ' + s.w); pend = 0; if (s.w !== last) { last = s.w; pend = s.w ? 1 : 0; if (RX && RX.test(s.w)) shotAt = t + .5; }
    if (s.g !== lastG) { lastG = s.g; console.log(id, t.toFixed(0) + 's', 'GOAL', lastG || '-', s.x, s.z, s.label ? 'button: ' + s.label : ''); }
    if (shotAt > 0 && t >= shotAt && s.fade < .5 && n < 16) { shotAt = -1; await p.evaluate(top => { const D = dbg, c = D.cast, a = c.melon || c.fig, b = c.cashew || c.olive; if (top && a) { const V = D.cam.position.constructor, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = Math.min(a.base || 0, b.base || 0); D.W.shot = top === 'side' ? { p: new V(x + 6, y + 1.2, z - .9), q: new V(x, y + .2, z - .9), f: 40, ap: .001, focus: 6 } : { p: new V(x, y + 8, z - .89), q: new V(x, y, z - .9), f: 40, ap: .001, focus: 8 }; for (let i = 0; i < 3; i++) D.tick(1 / 60); console.log('where', [a, b].map(q => [q.x, q.z, q.yaw, q.base, ...q.root.position.toArray()].map(v => v.toFixed(2)).join(' ')).join(' | ')); } D.draw(); }, process.env.TOP || ''); await p.screenshot({ path: __dirname + '/' + pre + String(n++).padStart(2, '0') + '.png' }); }
    if (s.done === 1) { console.log(id, 'THROUGH at', t.toFixed(0) + 's', s.g, 'voss seen:', s.seen); break; } if (s.done === 2 && !endAt) endAt = t + 5; if (endAt && t > endAt) { console.log(id, 'THROUGH at', t.toFixed(0) + 's', 'they are gone. voss seen:', s.seen); break; }
    await key('w', s.go ? 1 : 0);
    if (s.quiz) { const k = s.mine ? num : '1'; await p.keyboard.press(k); console.log(id, t.toFixed(0) + 's', s.mine ? 'answer' : 'answer (story)', k); }
    else if (s.press && (wait -= .25) <= 0) { wait = .5; await p.keyboard.press(s.press); console.log(id, t.toFixed(0) + 's', 'key', s.press, s.label, 'at', s.x, s.z); } }
  console.log(id, 'end', t.toFixed(0) + 's of play'); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
