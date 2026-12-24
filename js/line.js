// The queue: whoever joins it walks behind the hero in single file, by size, and does what the hero does.
//   lineJoin(body, size)   body: { x, z, a (heading), y?, ... } in metres; the line writes x, z, a, and body.act = 'walk' | 'stand' | 'crouch' | 'sit' | 'bank'
//   lineLeave(body)

const LINE = { list: [], world: null };
function lineJoin(body, size) { if (!LINE.list.some(q => q.body === body)) LINE.list.push({ body, size }); LINE.list.sort((a, b) => a.size - b.size); }
function lineLeave(body) { LINE.list = LINE.list.filter(q => q.body !== body); }
function stepLine(dt) {
  if (LINE.world !== R.world) { LINE.world = R.world; LINE.list.length = 0; } const p = G.player;
  LINE.list.forEach((q, i) => { const d = 2 * (i + 1); q.body.x = p.x / PX - Math.cos(p.angle) * d; q.body.z = p.y / PX - Math.sin(p.angle) * d; q.body.a = Math.PI / 2 - p.angle; q.body.act = 'walk'; });
}
function viewLine(dt) { }
