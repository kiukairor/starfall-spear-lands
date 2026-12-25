// Renders music offline in a real browser and writes raw float stereo files for tools/score/measure.py.
// node render.js OUTDIR piece:NAME:LEVEL[:SECS] ... | only:NAME:REGEX[:LEVEL] | synth:KEY | sfx:a,b,c | play:FILE.json:SECS     (BROWSER=chromium|firefox|webkit, PW=path of playwright-core)
const fs = require('fs'), path = require('path'), pw = require(process.env.PW || 'playwright-core'), [out, ...jobs] = process.argv.slice(2), kind = process.env.BROWSER || 'chromium';
(async () => {
  const b = await pw[kind].launch(process.env.EXE ? { executablePath: process.env.EXE } : {}); fs.mkdirSync(out, { recursive: true });
  const work = async () => {
    const pg = await b.newPage(); pg.on('pageerror', e => console.log('PAGE ERROR', e.message)); pg.on('console', m => m.type() !== 'log' && console.log('console', m.type(), m.text()));
    await pg.goto('file://' + path.resolve(__dirname, 'render.html')); const r = await pg.evaluate(() => ready()); console.log(kind, b.version(), JSON.stringify(r));
    for (let j; (j = jobs.shift());) {
      const [k, a, x, y] = j.split(':'), args = k === 'piece' || k === 'light' ? [a, +x || 0, y ? +y : undefined] : k === 'synth' ? [a] : k === 'only' ? [a, x, +y || 0] : k === 'film' ? [a]: k === 'dark' ? [a.split(';')]: k === 'sfx' || k === 'strokes' || k === 'held' ? [a.split(',')] : k === 'play' ? [JSON.parse(fs.readFileSync(a, 'utf8')), +x] : [];
      if (k === 'ready') break;
      const q = await pg.evaluate(([k, args]) => JOBS[k](...args), [k, args]), f = path.join(out, `${k}-${path.basename(a, '.json').replace(/\W/g, '_')}${k === 'piece' || k === 'light' ? '-' + (+x || 0) : k === 'only' ? '-' + x.replace(/\W/g, '').slice(0, 12) : ''}.f32`);
      fs.writeFileSync(f, Buffer.from(q.pcm, 'base64')); delete q.pcm; console.log(path.basename(f), JSON.stringify(q));
    }
    await pg.close();
  };
  await Promise.all(Array.from({ length: Math.min(+process.env.N || 4, jobs.length) }, work)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
