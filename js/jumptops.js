// How high things are, for the jump (js/jump.js). Measured from the models, not guessed. If a model changes, measure again: see the date below.
// A solid without a known top is never cleared and never climbed: it stops the hero as it always did.
// <measured> 2026-12-27 by tools/v027-jump/tops.js
const JUMP_TOPS = { // half the width that was measured (metres), the highest point, 13 x 13 heights in steps of 5 cm (0-9, a-z), row by row from -z to +z, at size 1
  barrel: [0.33, 0.75, '000000d000000000dfffffd00000fffffffff0000fffffffff000fffffffffff00fffffffffff00fffffffffff00fffffffffff00fffffffffff000fffffffff0000fffffffff00000dfffffd000000000d000000'],
  barrel_glacius: [0.33, 0.86, '000000f000000000ffgggff00000fgggggggf000fgghhhhhggf00fghhhhhhhgf00gghhhhhhhgg0fghhhhhhhhhgf0gghhhhhhhgg00fghhhhhhhgf00fgghhhhhggf000fgggggggf00000ffgggff000000000f000000'],
  barrel_verdant: [0.33, 0.81, '0000fffff000000efgggggfe000fgggggggggf00fgggggggggf0fgggggggggggffgggggggggggffgggggggggggffgggggggggggffgggggggggggf0fgggggggggf00fgggggggggf000efgggggfe000000fffff0000'],
  crystal: [0.3, 1.15, '000000c00000000000cec000000000cegec0000000ceghgec00800ceghjhgec890ceghjljhgecaceghjlnljhgec0ceghjljhgeca00ceghjhgec89000ceghgec0080000cegec000000000cec00000000000c000000'],
  hex_crate: [0.44, 1.25, 'bbbbbbbbbbpbbbeeeeeeeeppebbeeeeeepppppbbeeeeepppppppbeeeeppppppppbeeppppppppppbeeepppppppppbeeeeppppppppbeeeeppppppppbeeeeepppppppbeeeeeeppppebbeeeeeeeppeebbbbbbbbbpbbbb'],
  hex_crate_glacius: [0.44, 1.11, '00000000000000000000000000ddddddddmmmddddddddmmmmmddddddmmmmmmmmdddkmmmmmmmmmdddmmmmmmmmmmmdddmmmmmmmmmmdddkmmmmmmmddddddmmmmmkddddddddmmdddddd00000m00000000000000000000'],
  hex_crate_kesh: [0.44, 1.03, '00000000000000000000000000cccccccccccccccccccccccccccccchhcccccccccciljhcccccccchkjkkccccccccciljhcccccccccchhccccccccccccccccccccccccccccccccc00000000000000000000000000'],
  hex_crate_verdant: [0.44, 0.95, '0000bbbbb000000bbbbbbbbb000bbbbbiiibbb00bbbiiiiiibb0bbbiiiiiiiibbbbciiijjjiibbbbciijjcjiiibbbciiijjjiibbbbbiiiiiiiibb0bbbiiiiiibb90bbbbbiiibbba00bbbbbbbbb890000bbbbb0788'],
  neon_lamp: [0.3, 2.43, '0000000000000000000000000000000000000000000000000000000000000000000000czc00zzz00000zzzzzzzz00000czc00zzz00000000000000000000000000000000000000000000000000000000000000000'],
  neon_lamp_nocturne: [0.3, 2.43, '0000000000000000000000000000000000000000000024200000000055555000z00025zzz5200z00045zzzzzzzz00025zzz5200z000055555000z0000024200000000000000000000000000000000000000000000'],
  neon_lamp_verdant: [0.3, 2.43, '000000000000000000000000000000000000000000000000000000000000000000000z0zi000000000zzzzzzzzz0000z0zi0000000000000000000000000000000000000000000000000000000000000000000000'],
  rock: [0.605, 0.63, '00006545500000007aa9998600006abbbbaaa5069abbccbbba947bbbcccccba978bbcccccccb969bcccdccccc968bbcccccccca68bbbbbcccdca779abbbbbccb96079aabbbbbb66000789aa904540000660000020'],
  rune_stone: [0.44, 1.32, '00000000000000000000000000000000000000000000000000000qqqqqqqqqqf00qqqqqqqqqqf00qqqqqqqqqqf00qqqqqqqqqqg00qqqqqqqqqqh00000000000000000000000000000000000000000000000000000'],
  scrap_pile: [0.715, 0.88, '000000000000000000000aa00000000aaaaaa00000aaaaaaafc00aaaaaaaahhifedcbaaaagghhhgedcbaaafggghedcbaaaefffgg0aaaaaaaeefff00aaaaaaaaeff00aaaaaa00500000aa600006500000060000700'],
  solar_panel: [0.495, 1.29, '0000000000000hhhhhhhhhhhhhiiiiiiiiiiiiijjjjjjjjjjjjjkkkkkkkkkkkkklllllllllllllmmmmmmmmmmmmmmmmmmmmmmmmmmnnnnnnnnnnnnnooooooooooooopppppppppppppqqqqqqqqqqqqq0000000000000'],
  tombstone: [0.385, 0.98, '0000000000000000000000000000000000000000000000000000000000000000000hijjjjjih0000hijjkjjih0001hijjkjjih1001111111111100111111111110011111111111001111111111100111111111110'],
};
// </measured>
const JUMP_SHARP = new Set(['campfire', 'tombstone', 'crystal', 'neon_lamp', 'solar_panel', 'snowman', 'pod', 'rune_stone']); // over it, yes; on it, no: hot, thin or round
const JUMP_N = 13;
// What this solid is for the jump: { top, flat, g, half, size, cos, sin }, or null. Worked out once for every solid.
function jumpThing(c) {
  if (c.jump !== undefined) return c.jump; c.jump = null;
  if (c.top > 0) return (c.jump = c.top <= JUMP.stand ? { top: c.top, flat: true, sharp: !!c.sharp } : null); // things of the towns: the list says it
  if (!c.low) return null; const [kind, size] = c.low, T = JUMP_TOPS[kitKind(kind, c.x, c.y)] || JUMP_TOPS[kind]; if (!T || T[1] * size > JUMP.stand) return null;
  let rot = 0; for (const z of G.zones) for (const d of z.decorItems) if (d.x === c.x && d.y === c.y && d.kind === kind) rot = d.rot || 0;
  return (c.jump = { top: T[1] * size, flat: false, sharp: JUMP_SHARP.has(kind), g: T[2], half: T[0], size, cos: Math.cos(rot), sin: Math.sin(rot) });
}
// The height of the thing at a place on the map (pixels), metres over its foot; 0 beside it. feet: only what can carry somebody.
function jumpTopAt(c, x, y, feet = false) {
  const J = jumpThing(c); if (!J || feet && J.sharp) return 0; const dx = (x - c.x) / PX, dz = (y - c.y) / PX; if (J.flat) return Math.hypot(dx, dz) < c.r / PX + 0.1 ? J.top : 0;
  const lx = (dx * J.cos - dz * J.sin) / J.size, lz = (dx * J.sin + dz * J.cos) / J.size, i = Math.floor((lx / J.half + 1) / 2 * JUMP_N), j = Math.floor((lz / J.half + 1) / 2 * JUMP_N); let h = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < JUMP_N && v < JUMP_N) h = Math.max(h, parseInt(J.g[v * JUMP_N + u], 36)); } // a foot is wider than one of the squares
  return h * 0.05 * J.size;
}
