// What the box at the top says while you sit in something. (The ribbon crates with their wheel of chance are gone from every world:
// "?" boxes exist in one place only, on Rattle, js/toys.js.)
function bonusRows() {
  const rows = [];
  if (G.kart) {
    const k = G.kart;
    if (k.skiff) rows.push(['#7cc8ff', `The Captain's skiff · ${K(' ')} horn · ${K('shift')} hurry · ${K('e')} to get out`]); else if (VEHICLES[k.kind] && VEHICLES[k.kind].road) rows.push(['#c9c4b8', `${titleText(RIDE_NAME[k.kind].replace('the ', ''))} · ${K('e')} to get out${typeof leaveLine === 'function' && leaveLine() ? ' · ' + leaveLine() : ''}`]); /* EARTH */ else if (k.kind === 'sail') { /* the pots stand in the basket, and the keys show how to throw them */ } else rows.push(['#ff4adf', `Kart${k.t < 900 ? ` · ${Math.ceil(k.t)} s left` : ''} · ${k.stones.length ? `${k.stones.length} ${k.stones.length > 1 ? 'stones' : 'stone'}${k.stones.includes('hunter') ? ', one hunts' : ''}` : 'no stones'} · ${K('e')} to get out`]);
  }
  if (!G.kart && G.planet.id === 'earth' && typeof leaveLine === 'function' && leaveLine()) rows.push(['#c9c4b8', leaveLine()]); // on foot, too, a job can be put down
  return rows;
}
