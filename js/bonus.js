// What the box at the top says while you sit in something. (The ribbon crates with their wheel of chance are gone from every world:
// "?" boxes exist in one place only, on Rattle, js/toys.js.)
function bonusRows() {
  const rows = [];
  if (G.kart) {
    const k = G.kart;
    if (k.skiff) rows.push(['#7cc8ff', `The Captain's skiff · ${K(' ')} horn · ${K('shift')} hurry · ${K('e')} to get out`]); else if (k.kind === 'sail') rows.push(['#ffb45a', `Sail buggy · ${k.stones.length ? '🏺'.repeat(k.stones.length) : 'no pots, stay near the wagons'} · ${K('e')} under a wooden arm`]); else rows.push(['#ff4adf', `🏎️ Kart${k.t < 900 ? ` · ${Math.ceil(k.t)}s` : ''} · ${k.stones.map(s => (s === 'hunter' ? '♨️' : '🪨')).join('') || 'no skip-stones'} · ${K('e')} to get out`]);
  }
  return rows;
}
