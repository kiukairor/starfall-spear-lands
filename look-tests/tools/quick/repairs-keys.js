// repairs-keys.js PORT MODE [PLACE] : real keys and real touches for three small repairs of 1 January 2027.
//   tab PLACE  : walks, and presses Tab, Enter and Space again and again for 40 seconds of play. The place must stay, the chapter must not begin again, no button may hold the focus.
//                Then the menu: there Tab must still move from button to button.
//   touch      : the chooser "Who are you?" on a phone: "This is me" is tapped, and 60 ms later the same spot is asked "who is here?". It must be the game, not a faded button.
//   china      : holds "forward" from the first step for 30 seconds: one must come past the pounder and the vats (z below 12). Then badly: sideways into the pounder, and out again.
const { chromium } = require('playwright'); (async () => {
  const [, , port = '8124', mode = 'tab', pl = 'cell'] = process.argv, phone = mode === 'touch', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(phone ? { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true } : { viewport: { width: 480, height: 270 } }); let errs = 0; p.on('pageerror', e => { errs++; console.log('ERR', e.message.slice(0, 300)); });
  const url = q => 'http://127.0.0.1:' + port + '/limoges/index.html?test&look=new' + q, ready = () => p.waitForFunction('window.ready', null, { timeout: 240000 });
  const pump = (n = 15) => p.evaluate(n => { for (let i = 0; i < n; i++) dbg.tick(1 / 60); const a = document.activeElement, s = document.querySelector('#say'); return { n: dbg.here.name, st: dbg.st, x: +dbg.me.x.toFixed(2), z: +dbg.me.z.toFixed(2), f: a ? a.tagName + (a.id ? '#' + a.id : '') : '-', menu: document.querySelector('#menu').className, w: s.className ? document.querySelector('#words').textContent : '' }; }, n);
  // tab: a chapter that ends by walking forward (the walk with Papi) goes on to the next place by itself: that is not a fault, as long as no button had the focus. A place that changes with a button in focus, a title, an open menu or the first line said again is one
  if (mode === 'tab') {
    await p.goto(url('#' + pl)); await ready(); await p.evaluate(() => dbg.begin()); let S = await pump(), first = '', again = 0, bad = 0, last = '', moved = '', f0 = ''; const name0 = S.n; console.log('place', S.n, 'state', S.st, 'focus', S.f);
    await p.keyboard.down('w'); const K = ['Tab', 'Enter', 'Tab', 'Space', 'Tab', 'Tab', 'Enter', 'e', 'Tab', 'Space', 'Shift+Tab', 'Enter'];
    for (let t = 0; t < 160; t++) { await p.keyboard.press(K[t % K.length]); S = await pump(); if (S.w && S.w !== last) { last = S.w; if (!first) first = S.w; else if (S.w === first) again++; } if (S.n !== name0 && !moved && !/BUTTON/.test(S.f) && !/BUTTON/.test(f0)) moved = S.n; f0 = S.f; if ((S.n !== name0 && S.n !== moved) || S.st === 'title' || (S.st === 'load' && !moved && S.n === name0 && /BUTTON/.test(S.f)) || S.menu !== 'off' || /BUTTON/.test(S.f)) { bad++; if (bad < 4) console.log('  BAD after', K[t % K.length], JSON.stringify(S)); } if (S.st === 'load') { await p.waitForFunction("dbg.st!=='load'", null, { timeout: 90000 }).catch(() => { }); } }
    await p.keyboard.up('w'); console.log('40 s with Tab, Enter, Space: place', S.n, '| state', S.st, '| focus', S.f, '| menu', JSON.stringify(S.menu), '| the first line came again', again, 'times | bad moments', bad, '| page errors', errs, moved ? '| the story itself went on to "' + moved + '" (no button had the focus)' : '', bad || again ? '=> FAULT' : '=> ok');
    // the menu: Tab keeps its normal use
    await p.goto(url('#' + pl + '&x=1')); await p.reload(); await ready(); const seen = []; for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const a = document.activeElement; return a ? a.tagName + (a.id ? '#' + a.id : a.dataset?.p ? ':' + a.dataset.p : '') : '-'; })); } console.log('in the menu, four times Tab:', seen.join(' > '), new Set(seen).size > 1 && seen.some(s => /BUTTON/.test(s)) ? '=> ok' : '=> FAULT');
  }
  if (mode === 'touch') {
    await p.goto(url('&hero=ask#museum')); await ready(); await p.evaluate(() => dbg.begin()); await p.waitForSelector('#hero.on', { timeout: 20000 }); await p.waitForTimeout(700);
    const spots = await p.evaluate(() => [...document.querySelectorAll('#hero button')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2), (e.textContent || e.getAttribute('aria-label') || '').trim()]; })); const go = spots.find(s => /This is me/.test(s[2])) || spots[spots.length - 1]; console.log('buttons of the chooser:', spots.length, '| tapping', JSON.stringify(go));
    const who = () => p.evaluate(sp => sp.map(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('#hero') ? 'CHOOSER' : e.tagName + (e.id ? '#' + e.id : '')) : '-'; }), spots); console.log('while open:', [...new Set(await who())].join(' '));
    await p.touchscreen.tap(go[0], go[1]); for (const ms of [60, 250, 600, 1200]) { await p.waitForTimeout(ms === 60 ? 60 : ms / 2); const w = await who(), n = w.filter(x => x === 'CHOOSER').length; console.log('about', ms, 'ms after the tap: spots that still belong to the chooser', n, 'of', w.length, '| there now:', [...new Set(w)].join(' '), n ? '=> FAULT' : '=> ok'); }
    console.log('state', await p.evaluate(() => dbg.st), '| page errors', errs);
  }
  if (mode === 'china') {
    await p.goto(url('#china')); await ready(); await p.evaluate(() => dbg.begin()); let S = await pump(), zs = [], t = 0; console.log('start', S.x, S.z, 'state', S.st);
    // the story may hold the hero for its first lines: Enter now and then, forward all the time
    await p.keyboard.down('w'); let still = 0, lz = S.z; for (let i = 0; i < 260 && S.z > 11.5; i++) { if (S.w || i % 8 === 0) await p.keyboard.press('Enter'); S = await pump(); t += .25; if (i % 8 === 0) zs.push(S.z); if (Math.abs(S.z - lz) < .01 && !S.w) still++; lz = S.z; }
    await p.keyboard.up('w'); console.log('forward only: z every 2 s', zs.join(' '), '| end', S.x, S.z, 'after', t, 's | quarters of a second standing without a line', still, S.z <= 11.5 ? '=> past the pounder and the vats, ok' : '=> NOT past, FAULT');
    // badly: go back up beside the pounder and push into it from the east, then away
    await p.evaluate(() => { dbg.me.x = 1.0; dbg.me.z = 18.4; dbg.look.yaw = -Math.PI / 2; dbg.look.idle = 9; }); await p.keyboard.down('w'); for (let i = 0; i < 16; i++) S = await pump(); const in1 = [S.x, S.z]; await p.keyboard.up('w');
    await p.evaluate(() => { dbg.look.yaw = Math.PI / 2; dbg.look.idle = 9; }); await p.keyboard.down('w'); for (let i = 0; i < 12; i++) S = await pump(); await p.keyboard.up('w'); console.log('into the pounder from the east: stopped at', in1.join(','), in1[0] > -.95 ? '(it is a wall, ok)' : '(walked through, FAULT)', '| and away again to', S.x, S.z, S.x > in1[0] + .5 ? 'ok' : 'STUCK', '| page errors', errs);
  }
  await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
