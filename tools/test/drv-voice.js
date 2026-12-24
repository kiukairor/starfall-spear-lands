// Usage like drv.js: node drv-voice.js <scenario.js> [url]. The same driver, but sound is on from the start and every line that has no recording is printed
// once as [warning] VOICE MISSING, with a count of what was said at the end (VOICE SAID n). Works with every scenario: win.js, talk.js, space.js, stories...
const pw = require('playwright-core'), launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => { const b = await launch(...a), np = b.newPage.bind(b); b.newPage = async (...x) => { const p = await np(...x);
  await p.addInitScript(() => { const seen = new Set(JSON.parse(sessionStorage.getItem('vm') || '[]')); let last = null; setInterval(() => { try { if (!AUDIO.ctx) audioCtx(); if (AUDIO.ctx.state !== 'running') AUDIO.ctx.resume();
    for (const m of Voice.missing) if (!seen.has(m)) { seen.add(m); sessionStorage.setItem('vm', JSON.stringify([...seen])); console.warn('VOICE MISSING ' + m); }
    const n = Voice.said; if (n !== last) { last = n; window.name = 'said ' + n; } } catch (e) { /* the page is still loading */ } }, 150); });
  return p; }; return b; };
require('./drv.js');
