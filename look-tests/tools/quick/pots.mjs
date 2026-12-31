// node tools/quick/pots.mjs : a clumsy player at every pot of every land, with the real rules (no browser). On the rim, in the middle, pressing down, pressing nothing, walking over it
const dir = process.argv[2] || new URL('../../limoges', import.meta.url).href, { Game, Q, ROWS } = await import(dir + '/land16.js'), { LANDS } = await import(dir + '/toy-lands.js'), { SOLO } = await import(dir + '/shiyo-lands.js');
const stand = (lands, i, d, dx) => { const g = new Game(lands); g.load(i); g.still = 1; g.p.x = (d.x + 1) * Q + dx; g.p.y = (ROWS - d.y) * Q - 3; g.p.vx = g.p.vy = 0; for (let k = 0; k < 12; k++) g.tick({}); return g; };
const res = [];
for (const [nm, lands] of [['story', LANDS], ['shiyo', SOLO]]) lands.forEach((L, i) => { const pots = L.D.filter(d => d.k === 'pot'), out = pots.filter(d => d.go).at(-1);
  for (const d of pots) { const tag = nm + ' ' + L.name + ' pot@' + d.x + (d.go ? (d === out ? ' EXIT' : ' side') : ' closed'); const r = [];
    for (const dx of [-13, -10, 0, 10, 13]) { const g = stand(lands, i, d, dx); const on = g.p.on; for (let k = 0; k < 20 && !g.p.go; k++) g.tick({ down: 1 }); r.push((on ? '' : 'air!') + (g.p.go ? 'in' : '--')); }
    const g = stand(lands, i, d, 8); let t = 0; for (; t < 200 && !g.p.go; t++) g.tick({}); const idle = g.p.go ? 'by itself after ' + t + ' steps' : 'stays';
    const w = stand(lands, i, d, -12); for (let k = 0; k < 200 && !w.p.go; k++) w.tick({ right: 1 }); const walk = w.p.go ? 'TAKEN WHILE WALKING' : 'walks over';
    res.push(tag.padEnd(46) + ' down at -13,-10,0,10,13: ' + r.join(' ') + ' | standing: ' + idle + ' | ' + walk); } });
console.log(res.join('\n'));
