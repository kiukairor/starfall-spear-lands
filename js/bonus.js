// What the box at the top says while you sit in something. (The ribbon crates with their wheel of chance are gone from every world:
// "?" boxes exist in one place only, on Rattle, js/toys.js.)
function bonusRows() {
  const rows = [], leave = typeof leaveLine === 'function' ? leaveLine() : '', key = t => t.replace(/(^| and )(\S{1,5}) to /, '$1<kbd>$2</kbd> to '); // the keys as caps, like everywhere else
  if (G.kart) {
    const k = G.kart;
    if (VEHICLES[k.kind] && VEHICLES[k.kind].road) rows.push(['#c9c4b8', `${titleText(RIDE_NAME[k.kind].replace('the ', ''))} · ${key(`${K('e')} to get out`)}`]); /* EARTH */ else if (k.kind === 'sail') { /* the pots stand in the basket, and the keys show how to throw them */ } else rows.push(['#ff4adf', `Kart${k.t < 900 ? ` · ${Math.ceil(k.t)} s left` : ''} · ${k.stones.length ? `${k.stones.length} ${k.stones.length > 1 ? 'stones' : 'stone'}${k.stones.includes('hunter') ? ', one hunts' : ''}` : 'no stones'} · ${key(`${K('e')} to get out`)}`]);
  }
  if (leave && G.planet.id === 'earth' && (!G.kart || VEHICLES[G.kart.kind] && VEHICLES[G.kart.kind].road)) rows.push(['#c9c4b8', key(leave)]); // a job can be put down at any time, on foot too: a line of its own
  return rows;
}
