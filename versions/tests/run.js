// usage: node run.js <url> <waitExpr> <timeoutMs> [screenshot.png] [evalAfter]
const puppeteer = require('puppeteer-core');
(async () => {
  const [url, waitExpr, timeout, shot, after] = process.argv.slice(2);
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--window-size=1400,860', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 860 });
  page.on('console', m => { const t = m.text(); if (!/GPU|WebGL|swiftshader/i.test(t)) console.log('[console]', t.slice(0, 400)); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  const t0 = Date.now();
  await page.goto(url);
  try { await page.waitForFunction(waitExpr || 'true', { timeout: +timeout || 60000, polling: 250 }); console.log('wait ok', Date.now() - t0, 'ms'); }
  catch (e) { console.log('wait timeout', Date.now() - t0); }
  if (after) console.log('result:', await page.evaluate(after));
  if (shot) await page.screenshot({ path: shot });
  await browser.close();
})();
