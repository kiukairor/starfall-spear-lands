// Usage: node drv.js <scenario.js> [url]. Scenario exports async (page, h) => {}.
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const os = require('os');
const base = os.homedir() + '/.cache/ms-playwright/';
const find = (d, f) => fs.readdirSync(base).filter(x => x.startsWith(d)).sort().reverse().flatMap(x => f.map(y => base + x + '/' + y)).find(fs.existsSync); // whichever version is installed
const exe = find('chromium_headless_shell-', ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell']);
(async () => {
  const scen = require(path.resolve(process.argv[2]));
  const url = process.argv[3] || 'file://' + path.resolve(__dirname, '../../index.html');
  const headed = process.env.HEADED; // real window on Xvfb, for xdotool
  const b = await chromium.launch({ executablePath: headed ? find('chromium-', ['chrome-linux64/chrome', 'chrome-linux/chrome']) : exe, headless: !headed, args: [...(headed ? ['--window-position=0,0', '--window-size=1000,760', '--no-sandbox', '--in-process-gpu'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', ...(process.env.GPUC ? [] : ['--disable-gpu-compositing'])] });
  const [W, H] = (process.env.SIZE || '960x600').split('x').map(Number);
  const page = await b.newPage({ viewport: { width: W, height: H } }); page.setDefaultNavigationTimeout(180000);
  // Frames run on demand (h.frames), so slow software GL never starves the page. REALTIME=1 keeps the browser's own loop.
  if (!process.env.REALTIME) await page.addInitScript(() => {
    let q = [], id = 1; window.__now = 0;
    window.__nativeRaf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = f => { q.push([id, f]); return id++; };
    window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
    window.__until = (f, max, ms) => { window.__skip = true; let i = 0; for (; i < max && !f(); i++) window.__frames(1, ms); window.__skip = false; return i; };
    window.__frames = (n, ms) => { for (let i = 0; i < n; i++) { window.__now += ms; const c = q; q = []; for (const [, f] of c) f(window.__now); } };
  });
  if (!process.env.MSAA) await page.addInitScript(() => { if (!window.__msaa) window.__noMsaa = true; });
  if (!process.env.NODBG) await page.addInitScript(() => { window.SF_DEBUG = true; });
  if (process.env.NODRAW) await page.addInitScript(() => { window.__nodraw = true; }); // nothing is drawn at all: for tests that listen or count time
  if (process.env.HIDE) await page.addInitScript(() => { const f = () => { const s = document.createElement('style'); s.textContent = 'html{visibility:hidden!important} body,canvas{visibility:inherit!important}'; document.documentElement.appendChild(s); }; document.documentElement ? f() : addEventListener('DOMContentLoaded', f); }); // nothing to show: the browser has no pictures to queue (they fill the memory of a busy VM)
  const errs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|swiftshader/i.test(m.text())) { errs.push(m.text()); console.log('[' + m.type() + ']', m.text().slice(0, 500)); } });
  page.on('pageerror', e => { errs.push(e.message); console.log('[pageerror]', e.stack.slice(0, 600)); });
  page.on('dialog', d => d.accept());
  page.on('requestfailed', r => console.log('[reqfail]', r.url()));
  const dir = process.env.SHOTS || os.tmpdir() + '/starfall-shots';
  fs.mkdirSync(dir, { recursive: true });
  const h = {
    url, errs,
    shot: async n => { if (process.env.NOSHOT) { console.log('shot', n, 'left out'); return; } await page.screenshot({ path: `${dir}/${n}.png`, timeout: 120000 }); console.log('shot', n); },
    frames: (n, ms = 33) => page.evaluate(([n, ms]) => {
      // Only the last frame is really drawn (software GL is slow); the simulation and all JS still run every frame.
      if (typeof R !== 'undefined' && R.renderer && !R.renderer.__wrapped) {
        const real = R.renderer.render.bind(R.renderer); R.renderer.__wrapped = true;
        R.renderer.render = (s, c) => { if (!window.__skip && !window.__nodraw) real(s, c); };
        if (!window.__msaa && POST.rt) { POST.rt.samples = 0; POST.rt.dispose(); }
      }
      window.__skip = true; if (n > 1) window.__frames(n - 1, ms); window.__skip = false; const t = performance.now(); window.__frames(1, ms); return Math.round(performance.now() - t);
    }, [n, ms]),
    click: s => page.evaluate(s => document.querySelector(s).click(), s),
    wait: ms => page.waitForTimeout(ms),
    // CALM: after each step the browser may show one real picture, so that queued ones do not fill the memory.
    ev: async (f, a) => { const r = await page.evaluate(f, a); if (process.env.CALM) await page.evaluate(() => new Promise(r => { const t = setTimeout(r, 500), n = window.__nativeRaf || window.requestAnimationFrame.bind(window); n(() => n(() => { clearTimeout(t); r(); })); })).catch(() => {}); return r; },
    // Simulate s seconds of game time without rendering, so slow software GL does not matter.
    sim: (s, dt = 1 / 60) => page.evaluate(([s, dt]) => { for (let t = 0; t < s; t += dt) { if (G.dialogue || G.modal || G.paused) break; if (G.hitStop > 0) G.hitStop -= dt; else update(dt); } }, [s, dt]),
    open: async () => { await page.goto(url, { waitUntil: 'load', timeout: 120000 }); if (!process.env.REALTIME) await h.wrap(); if (process.env.CALM) await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' }); }, // CALM: no HUD animations, whose queued pictures fill the memory of a busy page
    wrap: () => page.evaluate(() => { if (R.renderer && !R.renderer.__wrapped) { const real = R.renderer.render.bind(R.renderer); R.renderer.__wrapped = true; R.renderer.render = (s, c) => { if (!window.__skip && !window.__nodraw) real(s, c); }; if (!window.__msaa && POST.rt) { POST.rt.samples = 0; POST.rt.dispose(); } } }),
  };
  const t0 = Date.now();
  try { await scen(page, h); } catch (e) { console.log('SCENARIO FAIL', e.stack.slice(0, 1500)); process.exitCode = 1; }
  console.log('errors:', errs.length, 'time', Math.round((Date.now() - t0) / 1000) + 's');
  await b.close();
})();
