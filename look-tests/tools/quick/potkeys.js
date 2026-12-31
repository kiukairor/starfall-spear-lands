// node tools/quick/potkeys.js PORT : real keys at the pots of the first land of the toy world (browser). Normal keys, keys for two hands, K pressed first (it switches the keys for two hands on), and no key at all on the last pot. EXE=path chooses the browser
const { chromium } = require('playwright'); (async () => { const port = process.argv[2]; const b = await chromium.launch({ executablePath: process.env.EXE || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const run = async (name, two, pot, keys, pressK) => { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 100))); await p.addInitScript(t => { localStorage.setItem('starfall-two', t); }, two); await p.goto(`http://127.0.0.1:${port}/limoges/index.html?test#toys`); await p.waitForFunction('window.ready', null, { timeout: 90000 }); await p.evaluate(() => dbg.begin());
    let goal = ''; for (let k = 0; k < 400 && !/last pot/.test(goal); k++) { await p.keyboard.press('Enter'); goal = await p.evaluate(() => { for (let i = 0; i < 20; i++) dbg.tick(1 / 60); return document.querySelector('#goal').textContent; }); }
    if (!/last pot/.test(goal)) { console.log(name, 'NEVER REACHED PLAY, goal:', goal, errs.join('|')); await p.close(); return; }
    if (pressK) { await p.keyboard.press('k'); await p.evaluate(() => { for (let i = 0; i < 10; i++) dbg.tick(1 / 60); }); }
    const st = await p.evaluate(pot => { const g = dbg.W.game, P = g.D.filter(d => d.k === 'pot' && d.go), d = pot === 'last' ? P.at(-1) : P[0]; g.still = 1; g.p.x = (d.x + 1) * 16 + 7; g.p.y = (22 - d.y) * 16 - 2; g.p.vx = g.p.vy = 0; for (let i = 0; i < 20; i++) dbg.tick(1 / 60); return { on: g.p.on, land: g.i, btn: document.querySelector('#twobtn').textContent }; }, pot);
    for (const k of keys) await p.keyboard.down(k); let r = null; for (let k = 0; k < 12 && !r; k++) r = await p.evaluate(() => { for (let i = 0; i < 20; i++) dbg.tick(1 / 60); const g = dbg.W.game; return g.p.go || g.i !== 0 ? 'WENT IN (land ' + g.i + ')' : null; }); for (const k of keys) await p.keyboard.up(k);
    console.log(name.padEnd(58), '|', st.btn, '| on the pot:', st.on, '|', r || 'NOTHING HAPPENS', errs.length ? '| ERR ' + errs[0] : ''); await p.close(); };
  await run('normal keys, first pot, DOWN ARROW', '0', 'first', ['ArrowDown']);
  await run('two-hand keys stored, first pot, DOWN ARROW', '1', 'first', ['ArrowDown']);
  await run('normal keys, then K pressed once, first pot, DOWN ARROW', '0', 'first', ['ArrowDown'], 1);
  await run('two-hand keys stored, LAST pot, DOWN ARROW', '1', 'last', ['ArrowDown']);
  await run('two-hand keys stored, LAST pot, no key at all', '1', 'last', []);
  await run('normal keys, LAST pot, S', '0', 'last', ['s']);
  await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
