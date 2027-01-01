// Robot for the Tokyo race with the enemy cars (assist on: it only steers). node racecars.js MODE [STOPS] [W] [H]
// MODE: plain, good (slides and boost), dodge (brakes at the warning), hit (drives into everything), still (stands for a while in the middle of the race)
// STOPS: pictures, a list of warn,ram,bwarn,brk,crash,rest (the camera goes to the black car). Prints the finish time and what the black cars did.
const BASE = process.env.BASE || 'http://127.0.0.1:8124', OUT = process.env.OUT || require('os').tmpdir();
const mode = process.argv[2] || 'plain', stops = (process.argv[3] || '').split(',').filter(Boolean), W = +process.argv[4] || 320, H = +process.argv[5] || 200;
require('../shot.js')(BASE + '/tokyo/index.html?test', async p => {
  await p.waitForFunction('window.ready', null, { timeout: 80000 });
  const drive = stop => p.evaluate(([mode, stop]) => {
    const D = dbg, k = D.key, R = D.race, h = 1 / 50, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!window.go1) { D.begin(); window.go1 = { minV: 99, slowT: 0, off: 0, seen: {} }; } const G = window.go1, lim = performance.now() + 40000;
    while (performance.now() < lim) {
      const m = R.me, att = R.att; for (const q of ['KeyA', 'KeyL', 'Space', 'Enter', 'ArrowDown']) k[q] = 0;
      const la = 8 + m.v * .55, c = D.at(m.s + la * .8).k; let want = Math.max(-3.5, Math.min(4.5, 3.2 + (c || 0) * 90));
      if (mode === 'hit') { let best = 1e9; for (const f of R.foes) if (Math.abs(f.s - m.s) < 9) { want = f.l; best = 0; } if (best) for (const c2 of R.cars) { const d = c2.s - m.s; if (d > 0 && d < best && d < 90) { best = d; want = c2.l; } } }
      else { for (const c2 of R.cars) { const d = c2.s - m.s; if (d > 0 && d < m.v * (c2.d < 0 ? 1.9 : 1.2) + 6 && Math.abs(c2.l - want) < 2.7) want = c2.l > 0 ? c2.l - 3.3 : c2.l + 3.3; } for (const f of R.foes) if (f.out) { const d = f.s - m.s; if (d > 0 && d < m.v * 1.3 + 6 && Math.abs(f.l - want) < 2.7) want = f.l > 0 ? f.l - 3.4 : f.l + 3.4; } }
      if (mode === 'dodge' && att && (att.st === 'warn' && att.tm > .15 || att.st === 'ram') && Math.abs(att.s - m.s) < 6.5) k.ArrowDown = 1; if (mode === 'dodge' && att && (att.st === 'bwarn' || att.st === 'brk')) want = att.l > 0 ? att.l - 3.4 : att.l + 3.4;
      if (mode === 'still' && R.t > 14 && R.t < 34) k.ArrowDown = 1;
      want = Math.max(-5.6, Math.min(5.6, want)); const g = D.at(m.s + la, want), e = wrap(Math.atan2(g.x - m.x, g.z - m.z) - m.dir); if (e > .05) k.KeyA = 1; if (e < -.05) k.KeyL = 1;
      if (mode === 'good') { if (Math.abs(c) > .018 && Math.abs(e) > .07) k.Space = 1; if (Math.abs(c) < .004 && m.boost > .15) k.Enter = 1; }
      D.tick(h);
      if (D.st === 'race' && R.t > 6 && !k.ArrowDown) { G.minV = Math.min(G.minV, m.v); if (m.v < 12) G.slowT += h; G.off = Math.max(G.off, Math.abs(wrap(m.dir - D.at(m.s).h))); }
      if (![m.x, m.z, m.v, m.h, R.foes[0].x, R.foes[1].x, R.foes[2].x, D.cam.position.x].every(isFinite)) return { end: 'NaN at ' + R.t };
      if (stop) { const f = R.foes.find(f => stop === 'warn' ? f.st === 'warn' && f.tm > .5 : stop === 'bwarn' ? f.st === 'bwarn' && f.tm > .45 : stop === 'brk' ? f.st === 'brk' && f.tm > .5 : stop === 'ram' ? f.st === 'ram' && f.tm > .22 : stop === 'crash' ? f.out && f.tm > .45 && f.tm < .8 : f.out && f.rest > 2.2 && f.rest < 2.6 && !G.seen[f.i + 'r' + Math.round(f.s)]); if (f) { if (stop === 'rest') G.seen[f.i + 'r' + Math.round(f.s)] = 1; if (stop === 'crash' || stop === 'rest') { const b = stop === 'rest' ? 6.5 : 11; D.look(f.s - b, f.l - f.side * (stop === 'rest' ? 4.6 : 3.2), stop === 'rest' ? 1.7 : 2.6, f.s + 1.4, f.l, .9, 55); } D.draw(h); if (!/crash|rest/.test(stop)) { D.tick(.001); D.draw(.001); } return { stop, t: +R.t.toFixed(1), s: Math.round(m.s), f: f.i, why: (R.log || []).slice(-1)[0] }; } }
      if (D.st === 'final' || D.st === 'late' || D.st === 'end') return { end: D.st + ' ' + R.t.toFixed(1) + ' at ' + Math.round(m.s), minV: +G.minV.toFixed(1), slowT: +G.slowT.toFixed(1), off: +G.off.toFixed(2), attacks: R.nAtt, log: (R.log || []).join(', ') };
    } return { more: 1, t: +R.t.toFixed(1) };
  }, [mode, stop]);
  const L = [...stops, '']; for (const s of L) { let o, n = 0; do { o = await drive(s); } while (o.more && ++n < 40); console.log(mode, JSON.stringify(o)); if (o.stop) await p.screenshot({ path: OUT + '/' + mode + '-' + o.stop + '.png', timeout: 120000 }); if (o.end && s) break; }
}, W, H);
