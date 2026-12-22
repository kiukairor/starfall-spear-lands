const puppeteer = require('puppeteer-core');
(async () => {
  const [url, expr, n] = process.argv.slice(2);
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--window-size=1400,860'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 860 });
  page.on('console', m => console.log('[console]', m.text().slice(0, 300)));
  page.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack||'').split('\n').slice(0,3).join(' | ')));
  await page.goto(url);
  for (let i = 0; i < (+n || 8); i++) {
    await new Promise(r => setTimeout(r, 5000));
    try { console.log(i * 5 + 5, 's:', await page.evaluate(expr)); } catch (e) { console.log('eval err', e.message); }
  }
  await browser.close();
})();
