// How high things are, for the jump (js/jump.js). Measured from the models, not guessed. If a model changes, measure again: see the date below.
// A solid without a known top is never cleared and never climbed: it stops the hero as it always did.
// <measured> 2026-12-27, in a browser with the scanned scenery, by tools/v027-jump/topsb.js
const JUMP_TOPS = { // half the width that was measured (metres), the highest point, 13 x 13 heights in steps of 5 cm (0-9, a-z), row by row from -z to +z, at size 1
  barrel: [0.33, 0.75, '00000af000000000fffffff00000fffffffff000fffffffffff00fffffffffff0afffffffffff0fffffffffffff0ffffffffffff0fffffffffff00fffffffffff000fffffffff00000fffffff000000000fa00000'],
  barrel_glacius: [0.33, 0.86, '000000f000000000ffgggff00000fgggggggf000fgghhhhhggf00fghhhhhhhgf00gghhhhhhhgg0fghhhhhhhhhgf0gghhhhhhhgg00fghhhhhhhgf00fgghhhhhggf000fgggggggf00000ffgggff000000000f000000'],
  barrel_verdant: [0.33, 0.81, '0000fffff000000efgggggfe000fgggggggggf00fgggggggggf0fgggggggggggffgggggggggggffgggggggggggffgggggggggggffgggggggggggf0fgggggggggf00fgggggggggf000efgggggfe000000fffff0000'],
  crystal: [0.3, 1.15, '000000c00000000000cec000000000cegec0000000ceghgec00800ceghjhgec890ceghjljhgecaceghjlnljhgec0ceghjljhgeca00ceghjhgec89000ceghgec0080000cegec000000000cec00000000000c000000'],
  hex_crate: [0.44, 1.12, '00000000000000000000000j0000000000jmjj099da999jkljjj99d999jjjjmjj99d99jjjjjjmj99d9mjjjjjjkl99djmhjjjjjj999djjmjjjjc9999dajjmkjac9900000jjm00000000000j0000000000000000000'],
  hex_crate_glacius: [0.44, 1.11, '00000000000000000000000000ddddddddmmmddddddddmmmmmddddddmmmmmmmmdddkmmmmmmmmmdddmmmmmmmmmmmdddmmmmmmmmmmdddkmmmmmmmddddddmmmmmkddddddddmmdddddd00000m00000000000000000000'],
  hex_crate_kesh: [0.44, 1.03, '00000000000000000000000000cccccccccccccccccccccccccccccchhcccccccccciljhcccccccchkjkkccccccccciljhcccccccccchhccccccccccccccccccccccccccccccccc00000000000000000000000000'],
  hex_crate_verdant: [0.44, 0.95, '0000bbbbb000000bbbbbbbbb000bbbbbiiibbb00bbbiiiiiibb0bbbiiiiiiiibbbbciiijjjiibbbbciijjcjiiibbbciiijjjiibbbbbiiiiiiiibb0bbbiiiiiibb90bbbbbiiibbba00bbbbbbbbb890000bbbbb0788'],
  neon_lamp: [0.3, 2.43, '0000000000000000000000000000000000000000000000000000000000000000000000czc00zzz00000zzzzzzzz00000czc00zzz00000000000000000000000000000000000000000000000000000000000000000'],
  neon_lamp_nocturne: [0.3, 2.43, '0000000000000000000000000000000000000000000024200000000055555000z00025zzz5200z00045zzzzzzzz00025zzz5200z000055555000z0000024200000000000000000000000000000000000000000000'],
  neon_lamp_verdant: [0.3, 2.43, '000000000000000000000000000000000000000000000000000000000000000000000z0zi000000000zzzzzzzzz0000z0zi0000000000000000000000000000000000000000000000000000000000000000000000'],
  rock: [0.605, 0.74, '0000000000000000000087574000000dfecb9740000defeb9875007cdeeca98760abcdeec987769abcddda8876669bbccba88778479bcca9877780589aca97778800579aa80377700067800004440000000000000'],
  rune_stone: [0.44, 1.32, '00000000000000000000000000000000000000000000000000000qqqqqqqqqqf00qqqqqqqqqqf00qqqqqqqqqqf00qqqqqqqqqqg00qqqqqqqqqqh00000000000000000000000000000000000000000000000000000'],
  scrap_pile: [0.715, 0.88, '000000000000000000000aa00000000aaaaaa00000aaaaaaafc00aaaaaaaahhifedcbaaaagghhhgedcbaaafggghedcbaaaefffgg0aaaaaaaeefff00aaaaaaaaeff00aaaaaa00500000aa600006500000060000700'],
  solar_panel: [0.495, 1.29, '0000000000000hhhhhhhhhhhhhiiiiiiiiiiiiijjjjjjjjjjjjjkkkkkkkkkkkkklllllllllllllmmmmmmmmmmmmmmmmmmmmmmmmmmnnnnnnnnnnnnnooooooooooooopppppppppppppqqqqqqqqqqqqq0000000000000'],
  tombstone: [0.385, 0.98, '0000000000000000000000000000000000000000000000000000000000000000000hijjjjjih0000hijjkjjih0001hijjkjjih1001111111111100111111111110011111111111001111111111100111111111110'],
};
// </measured>
// The things of the towns and halls: benches, tables, chests, well rims. Found again by the place where they stand; if somebody moves one, it has no known top any more and simply stops you, until it is measured again.
// <towns> 2026-12-27, looked at from above in the finished worlds, by tools/v027-jump/flats.js
const JUMP_TOWNS = { // half the width, the highest point, 9 x 9 heights in steps of 5 cm, 1 = over it but not on it, and where it stands: x,z in decimetres
  earth: [

  ],
  glacius: [
    [0.42, 1.04, 'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', 0, '1238,282 1242,282 1246,282'],
    [0.45, 1.08, 'mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm', 1, '747,260 747,380 827,260 831,260 836,260 840,260 845,260 849,260 854,260 987,380 991,380 996,380 1000,380 1005,380 1009,380 1014,380 1147,380 751,260 756,260 760,260 765,260 769,260 774,260 907,260 911,260 916,260 920,260 925,260 929,260 934,260 1067,260 1071,260 1076,260 1080,260 1085,260 1089,260 1094,260 751,380 756,380 760,380 765,380 769,380 774,380 907,380 911,380 916,380 920,380 925,380 929,380 934,380 1151,380 1156,380 1160,380 1165,380 1169,380 1174,380 667,260 671,260 676,260 680,260 685,260 689,260 694,260 667,380 671,380 676,380 680,380 685,380 689,380 694,380'],
    [0.42, 1.07, 'lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', 0, '1250,282 1254,282'],
    [0.62, 1.29, '00000000000000000000000000p0000000qq000000pqk000000qji00000qjhg00000phgf0000qjgfe', 1, '602,394'],
    [0.62, 1.29, '00000qjhh0000qjhgg0000lhgff000qigfee000phfedd00pjgeddd0cqhfdccc00kgecccc00jfdcbbc', 1, '604,401'],
    [0.62, 1.29, '0pifedccdcqhedcccd0kgeccbcc0ifdcbbbcqhedbbbbcqgecbbbbckgdcbaabcjfdbaaabciecbaeabc', 0, '605,409'],
    [0.62, 1.29, 'cbaaabceicbaaabdfjcbaabcdgkcbbbbcegqcbbbbdehqcbbbcdfi0ccbccegk0dcccdehqcdccdefip0', 0, '607,424'],
    [0.62, 1.29, 'cbbcdfj00ccccegk00cccdfhqc0dddegjp00ddefhp000eefgiq000ffghl0000gghjq0000hhjq00000', 1, '608,431'],
    [0.62, 1.29, 'efgjq0000fghp00000ghjq00000ijq000000kqp000000qq0000000p00000000000000000000000000', 1, '610,439'],
  ],
  haven: [
    [0.35, 1.35, '0000000000000000000000000000000000000000000000000000000000000000000000000nr000000', 1, '382,1124'],
    [0.5, 1.39, 'ooonnnnnnoooooonnnoooooooonpppooooooqqppppppoqqqqppppprrqqqqqppsrrrrqqqpzssrrrqqp', 0, '1120,900'],
    [0.75, 1.02, '03ckihgfe1ajkkjihg5fijkkjihdghiikkjideghhijkjcdefhhijjbcdefghg5bbcddfga1bbbcdd940', 0, '903,1079'],
    [0.25, 1.27, '000000000000000000000000000005gpp000000npp000000fppp00000000000000000000000000000', 1, '332,934'],
    [0.25, 1.16, 'cb76gfflcccc8ghfdcfedcfegfddcnnngfgeeennnhcigccbnlidcccba0dbababa30cba987311ba987', 1, '307,934'],
  ],
  kesh: [
    [0.5, 0.97, '00000000000jjjjjjj00jjjjjjj00jjjjjjj00jjjjjjj00jjjjjjj00jjjjjjj00jjjjjjj00jjjjjjj', 0, '673,685'],
    [0.5, 0.97, '000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj', 0, '683,685 693,685'],
    [0.5, 0.97, '000000000jjjjjjjj0jjjjjjjj0jjjjjjjj0jjjjjjjj0jjjjjjjj0jjjjjjjj0jjjjjjjj0jjjjjjjj0', 0, '702,685'],
    [0.5, 1.12, '333333333333dfd33333gijig333cim3mic33ej333je33cim3mic333gijig33333dfd333333333333', 1, '814,678'],
    [0.5, 1.12, '333333333333cfd33333gijig333cim3mic33ej333je33cim3mic333gijig33333dfc333333333333', 1, '826,678'],
    [0.5, 1.12, '333333333333ced33333gijig333cim3mic33ej333je33cim3mic333gijig33333dec333333333333', 1, '838,678 850,678 862,678'],
    [0.5, 1.12, '333333333333cec33333hijig333cim3mid33ej333je33dim3mic333gijih33333cec333333333333', 1, '814,723'],
    [0.5, 1.12, '333333333333cec33333gijig333cim3mid33ej333je33dim3mic333gijig33333cec333333333333', 1, '826,723 838,723 850,723'],
    [0.5, 1.12, '333333333333cec33333gijig333dim3mid33fj333jf33dim3mid333gijig33333cec333333333333', 1, '862,723'],
  ],
  nocturne: [
    [0.75, 1.02, '13ckihgfe1ajkkjihg5fijkkjihdghiikkjideghhijkjcdefhhijjbcdefghg5bbcddfga1bbbcdd940', 0, '523,1089'],
    [0.9, 0.44, '121112679111111578211111478011111168021111127001111123002111234000112345001223468', 1, '586,1146'],
    [0.5, 1.37, '9bcefghij9bdeggijkabdfghijlacdfhiklmbcegiklmnbdfhjlmnocegilmnoqdfhjmnoqregilnoqrz', 1, '936,352'],
    [0.75, 1.02, '9ababdcaabdeghikjhbdeghjkjhbdeghjkjhbdeghjkjhcdegijkihcdegijkihcdegijkih679cbbged', 0, '998,563'],
    [0.25, 0.51, '666554443766655544777666544877766554888776554988876654998877655a99877655aa9887665', 0, '940,1146'],
    [0.75, 1.09, 'kllf0jllhgihhijllhg0hkliji0hhilkh000lljii0000lmk000000jki000000000000000000000000', 0, '1109,1179'],
    [0.75, 1.16, 'ljgg0000glk0000000jhhe000gn0klk0000jfkmkd0000kiki00000kgd000000i00000000000000000', 1, '1117,1174'],
    [0.75, 1.34, 'a9p00g000a0mef0hd0i0gghg00e0beirlql000figmmhn000hnniqn00m0iirp000go0op00000h00000', 1, '1126,1167'],
    [0.75, 1.11, 'khiggekljlh0ilkhjhkd0kmlh00000ikkf000000ee000h000000000ka000000fl0j00000mml000000', 1, '1136,1159'],
    [0.75, 1.09, 'kkghhjjg0jjf0ikkh0dejjhjjf00hkljed00kijjh0000mk0d00000lk0000000if0000000000000000', 0, '1143,1154'],
    [0.25, 0.59, 'bbbbbbbbabbbbbbbbbbbbccbbbbbcccccbbbcccccccbbccccccccbccccccccbccccccccbcccccccbb', 0, '1073,953'],
    [0.25, 0.37, '077000000000000000000000000000000000000000000000000000000000000000000000000000000', 1, '1074,962'],
    [0.55, 0.29, '011222222011222222011122622011122622011122622011122622011112622011112622011122622', 1, '509,1307'],
    [0.7, 0.3, '222622220222622220222622220222622220222622220222622220222622220222622221222622z22', 1, '530,1321'],
    [0.45, 1.28, 'qppppooooqppppooooqppppooooqppppooooqppppooooqppppoooopppppoooopppppooooppppooooo', 0, '289,1179'],
    [0.62, 0.42, 'zzz666543z66677653666777653667777653667778653667788654677788754677788754677888754', 0, '265,221'],
    [0.62, 0.49, '666777764888899864999aaa864999aa986499aa99754999999754999998754z99988754zzz998754', 0, '265,269'],
  ],
  pyra: [
    [0.5, 1.38, 'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrssrrrrrrrsssrrrrrrsssrrrrrrssssrrrrr', 0, '1180,1160'],
    [0.55, 1.4, 'qqqqqqrrzqqqqqrrrrqqqqrrrrrqqqrrrrrrqqqrrrrrrqqrrrrrrsrrrrrrrssrrrrrrsssrrrrrsssz', 0, '112,257'],
    [0.42, 1.4, '050000000040000000000000000000000000000000000000000000000000000004000000000000zs0', 1, '1130,227'],
    [0.65, 0.54, '0aaaaa0000aaaaaa000aaaaaa000aaaaaa0000aaaaa0000bbbaaa000bbbbab0000bbbbb0000bbbb00', 0, '1120,135'],
  ],
  verdant: [
    [0.75, 1.29, 'qqpppppppqpppppppoppppppppopppppppooppppppoooppppooooopppoooooopoooooonnoooooonnn', 0, '983,549'],
    [0.5, 0.68, 'ccccccdddccccccdddcccccddddccccdddddcccddddddcdddddddddddddddddddddddddedddddddee', 0, '450,810'],
    [0.5, 0.24, '222111111222211111332221111333222111333222111433322211443332221444333222544433322', 1, '950,990'],
    [0.85, 1.39, 'eddccbbaaddcccbba9dcccbbaa9ccbbbaa99cbbaaa998bbaaa9988baa999888aa999887sa998887zp', 0, '1209,240'],
    [0.75, 1.02, '03ckihgfe1ajkkjihg5fijkkjihdghiikkjideghhijkjcdefhhijjbcdefghg5bbcddfga1bbbcdd940', 0, '323,919'],
  ],
};
// </towns>
const JUMP_SHARP = new Set(['campfire', 'tombstone', 'crystal', 'neon_lamp', 'solar_panel', 'snowman', 'pod', 'rune_stone']); // over it, yes; on it, no: hot, thin or round
const JUMP_AT = {}; // world -> 'x,z' -> its row of the table
function jumpTown(c) {
  const id = G.planet && G.planet.id, L = JUMP_TOWNS[id]; if (!L || c.tall) return null; if (!JUMP_AT[id]) { const M = JUMP_AT[id] = new Map(); for (const t of L) for (const k of t[4].split(' ')) M.set(k, t); }
  const t = JUMP_AT[id].get(`${Math.round(c.x / PX * 10)},${Math.round(c.y / PX * 10)}`); return t && Math.abs(Math.max(0.25, c.r / PX) - t[0]) < 0.06 ? { top: t[1], flat: false, sharp: !!t[3], g: t[2], half: t[0], n: 9, size: 1, cos: 1, sin: 0 } : null;
}
// What this solid is for the jump: { top, flat, g, half, size, cos, sin }, or null. Worked out once for every solid.
function jumpThing(c) {
  if (c.jump !== undefined) return c.jump; c.jump = null;
  if (c.top > 0) return (c.jump = c.top <= JUMP.stand ? { top: c.top, flat: true, sharp: !!c.sharp } : null); // things of the towns: the list says it
  if (!c.low) return (c.jump = jumpTown(c)); const [kind, size] = c.low, T = JUMP_TOPS[kitKind(kind, c.x, c.y)] || JUMP_TOPS[kind]; if (!T || T[1] * size > JUMP.stand) return null;
  let rot = 0; for (const z of G.zones) for (const d of z.decorItems) if (d.x === c.x && d.y === c.y && d.kind === kind) rot = d.rot || 0;
  return (c.jump = { top: T[1] * size, flat: false, sharp: JUMP_SHARP.has(kind), g: T[2], half: T[0], n: 13, size, cos: Math.cos(rot), sin: Math.sin(rot) });
}
// The height of the thing at a place on the map (pixels), metres over its foot; 0 beside it. feet: only what can carry somebody.
function jumpTopAt(c, x, y, feet = false) {
  const J = jumpThing(c); if (!J || feet && J.sharp) return 0; const dx = (x - c.x) / PX, dz = (y - c.y) / PX; if (J.rect) return boxTopAt(J, dx, dz); if (J.flat) return Math.hypot(dx, dz) < c.r / PX + 0.1 ? J.top : 0;
  const lx = (dx * J.cos - dz * J.sin) / J.size, lz = (dx * J.sin + dz * J.cos) / J.size, i = Math.floor((lx / J.half + 1) / 2 * J.n), j = Math.floor((lz / J.half + 1) / 2 * J.n); let h = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < J.n && v < J.n) h = Math.max(h, parseInt(J.g[v * J.n + u], 36)); } // a foot is wider than one of the squares
  return h * 0.05 * J.size;
}
// The same for a box with a turn (Earth, js/jumpearth.js): u along (cos, sin), v across it. A car is round everywhere: there the height runs smoothly from square to square, or one would stand in the air before the windscreen.
function boxTopAt(J, dx, dz) {
  const u = dx * J.cos + dz * J.sin, v = -dx * J.sin + dz * J.cos, x = (u / J.hx + 1) / 2 * J.nu, y = (v / J.hz + 1) / 2 * J.nv, at = (i, j) => parseInt(J.g[j * J.nu + i], 36); let h = 0;
  if (J.round) { if (Math.abs(u) > J.hx + 0.1 || Math.abs(v) > J.hz + 0.1) return 0; const a = clamp(x - 0.5, 0, J.nu - 1), b = clamp(y - 0.5, 0, J.nv - 1), i = Math.min(J.nu - 2, Math.floor(a)), j = Math.min(J.nv - 2, Math.floor(b)); h = mix(mix(at(i, j), at(i + 1, j), a - i), mix(at(i, j + 1), at(i + 1, j + 1), a - i), b - j); return h > 5 ? h * 0.05 + (J.sway ? J.sway(u, v) : 0) : 0; }
  const i = Math.floor(x), j = Math.floor(y); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && j + b >= 0 && i + a < J.nu && j + b < J.nv) h = Math.max(h, at(i + a, j + b));
  return h ? h * 0.05 + (J.lift || 0) : 0; // lift: it stands on something else (a crate on a crate)
}
// <earth>
// Measured 2026-12-27 with tools/v027-jump/earthtops.js in the finished town (all streets of 2026 laid), written by earthtable.js. After a change of the lists LST_SOLID.., of the cars or of the small things: measure again.
// Every row ends with: half length, half width, cells along, cells across, top, the heights (base 36, steps of 0.05 m; z: higher than anybody gets), 1 = over it yes, on it no.
const JUMP_EARTH = {
  boxes: { // what stands in the way in the streets (a, b, c: the lists of js/look-street.js; h: the benches in the station): x, z, turn (cos, sin)
    a13: [627.216,416.132,0.81096,0.5851,2.05,0.85,3,3,0.95,'jjjjjjjjj',1],
    a15: [625.144,411.739,0.81096,0.5851,0.35,0.35,3,3,0.49,'0909a9090'],
    a16: [625.87,412.016,0.81096,0.5851,0.35,0.35,3,3,0.49,'0909a9090'],
    a17: [617.067,430.882,0.81096,0.5851,0.35,0.35,3,3,0.49,'0909a9090'],
    a18: [617.518,431.454,0.81096,0.5851,0.35,0.35,3,3,0.49,'0909a9090'],
    a19: [613.984,406.955,0.81096,0.5851,0.9,0.6,9,6,0.25,'000000000004034005004040044044040040040040440000000000'],
    a20: [623.826,433.477,0.81096,0.5851,3.7,0.7,37,7,0.78,'00000000000000000000000000000000000000000000000000000a0000000000000000000a0fffaaa00000ffgaaa000000f0aaa000ffgaaaffgaa000aaaffga00000aaffgaaaaaaffgaaafff000000a9fff00000aaaffg000aa9fff00000000000000000000000a00f0000000000000000000000000000000000000000000000000'],
    a25: [645.578,444.177,0.81096,0.5851,1.4,0.6,3,3,0.85,'hhhhhhhhh',1],
    a26: [646.602,456.26,0.81096,0.5851,0.2,0.2,3,3,0.88,'0000i0000',1],
    a27: [645.197,458.206,0.81096,0.5851,0.2,0.2,3,3,0.88,'0000i0000',1],
    a28: [643.793,460.153,0.81096,0.5851,0.2,0.2,3,3,0.88,'0000i0000',1],
    a29: [649.845,458.6,0.81096,0.5851,0.2,0.2,3,3,0.88,'0000i0000',1],
    a30: [648.441,460.547,0.81096,0.5851,0.2,0.2,3,3,0.88,'0000i0000',1],
    a31: [647.037,462.493,0.81096,0.5851,0.2,0.2,3,3,0.88,'0000i0000',1],
    b5: [550.8,380.8,1,0,0.4,1.7,4,17,0.41,'08800880088008800880088008800880088008800880088008800880088008800880'],
    b6: [589.3,378.6,1,0,1.7,0.4,17,4,0.41,'00000000000000000888888888888888888888888888888888800000000000000000'],
    b7: [589.3,382.2,1,0,1.7,0.4,17,4,0.41,'00000000000000000888888888888888888888888888888888800000000000000000'],
    b8: [529,412,1,0,1.7,0.4,17,4,0.41,'00000000000000000888888888888888888888888888888888800000000000000000'],
    b19: [546,388.6,1,0,1,0.7,10,7,0.21,'0000000000040000040004003304000040040040004004004000400400000000000000'],
    b27: [565.8,407.6,1,0,0.35,0.35,3,3,0.46,'080798080'],
    b28: [566.6,407.9,1,0,0.35,0.35,3,3,0.46,'080798080'],
    b29: [584.4,407.7,1,0,0.35,0.35,3,3,0.46,'080798080'],
    b30: [585.2,407.4,1,0,0.35,0.35,3,3,0.46,'080798080'],
    b31: [544.8,410.5,1,0,1.8,1.3,18,13,0.74,'000888888888888800008888dd77de88880008888e777777f988800888e77777777e8888888a77777777779888888977777777778888888877777777778888888877777777778888888877777777778888088887777777778888088888777777788880008888877778888880000888888888888800'],
    b32: [544.8,410.5,1,0,1.3,1.8,13,18,1.75,'0000888880000008888888880008888888888888888adbdc8888888e77777e98888e7777777d888d777777777d88d77777777778877777z777778877777777777888777777777788877777777788888777777778888887777788888888888888888088888888888800888888888700000888888000'],
    b33: [535.4,418.6,1,0,1.05,2.2,11,22,0.15,'33333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333'],
    b34: [535.4,424.2,1,0,1.05,2.2,11,22,1.75,'3333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333z3333333333z3333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333'],
    b35: [535.4,429.8,1,0,1.05,2.2,11,22,1.75,'3333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333z333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333'],
    b36: [554.4,421.6,1,0,1.05,2.2,11,22,0.15,'33333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333'],
    b37: [554.4,427.2,1,0,1.05,2.2,11,22,1.75,'3333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333z3333333333z3333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333'],
    b38: [554.4,432.6,1,0,1.05,2.2,11,22,1.75,'3333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333z333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333333'],
    b39: [537.7,424.2,1,0,0.4,1.7,4,17,0.41,'08800880088008800880088008800880088008800880088008800880088008800880'],
    b40: [552,424.4,1,0,0.4,1.7,4,17,0.41,'08800880088008800880088008800880088008800880088008800880088008800880'],
    b41: [544.8,417.6,1,0,1.7,0.4,17,4,0.41,'00000000000000000888888888888888888888888888888888800000000000000000'],
    b47: [535,434.4,1,0,1.5,0.9,15,9,0.71,'00000000eeeeee00eeeeeeeeeeeee0eeeeeeeeeeeeee0eeeeeeeeeeeeeee0eeeeeeeeeeeeee0eeeeeeeeeeeeee0eeeeeeeeeeeeee0eeeeeeeeeeeeee0eeeeee00000000'],
    c3: [668.578,492.722,0.16306,0.98662,1.3,0.52,3,3,0.85,'hhhhhhhhh',1],
    c11: [677.862,472.234,0.16306,0.98662,1.7,0.34,17,3,0.67,'0455677899abbccd0455667889aabbcddd0455677899abbccd0'],
    c12: [661.809,477.522,0.16306,0.98662,1.7,0.34,17,3,0.67,'0455677899abbccd0455667889aabbcddd0455677899abbccd0'],
    h2: [549,330,1,0,2.3,0.55,23,6,0.5,'0aaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaa0'],
    h3: [549,338,1,0,2.3,0.55,23,6,0.5,'0aaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaa0'],
    h4: [601,330,1,0,2.3,0.55,23,6,0.5,'0aaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaa0'],
    h5: [601,350,1,0,2.3,0.55,23,6,0.5,'0aaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa0aaaaaaaaaaaaaaaaaaaaa0'],
  },
  cars: { // in the frame of the car, from the back to the front; etown, family and taxi measured again 2026-12-27 for the three new cars of v0.27
    city: [1.85,0.8,19,8,1.44,'hlnommmommmnligggfahmsssssssssomjhhgfdhmssttttttspmjhhhfehmssttttttspmjhhhgehmssttttttspmjhhhgehmssttttttspmjhhhfehmrsssssssspmjhhgfdhlnommmommmmlihggfa'],
    cab: [2.45,0.95,25,9,1.61,'dhiikmmjjjmjjjjjiiiihhhg0hhiknpsttttttsonkiiiihhgfhiiknpttuuuuttpnkjiiiihhghiiknpttuuwuttpnkjjiiihhghiiknpttuuwuttpnkjjiiiihghiiknpttuuwuttpnkjjiiihhghiijmpttuuuuttpnkjiiiihhghhijmosttttttspnkiiiihhgfdhiikmmjjjmjjjjljiiihhhg0'],
    van: [2.6,1,26,10,1.75,'zzzzzzzzzzzzzzzzzzzytpnliazzzzzzzzzzzzzzzzzzzyupnmkczzzzzzzzzzzzzzzzzzzytpnmlezzzzzzzzzzzzzzzzzzzytqomljzzzzzzzzzzzzzzzzzzzytqomljzzzzzzzzzzzzzzzzzzzytqomljzzzzzzzzzzzzzzzzzzzytqomljzzzzzzzzzzzzzzzzzzzytpnmlezzzzzzzzzzzzzzzzzzzyupnmkczzzzzzzzzzzzzzzzzzzytpnli9'],
    trike: [1.4,0.68,14,7,1.75,'zzzzzzzzzzz000zzzzzzzzzzzh00zzzzzzzzzzzig0zzzzzzzzzzzjggzzzzzzzzzzzig0zzzzzzzzzzzh00zzzzzzzzzzz000'],
    tug: [1.25,0.63,13,6,1.2,'dgdddd66hhhg8dgddff66hhhhgdddoff6jkhhhgdddoff6jkhhhgddddff66hhhhgdddddd66hhhg8'],
    etown: [1.8,0.83,18,8,1.46,'hpppqppopoonnmkjjgmrttttttttsqomkjjimrttttttttsqomkjjimrttttttttsqomkjjimrttttttttsqomkjjimrttttttttsqomkjjimrttttttttsqomkjjihpppqppopoonnmkjjg'],
    family: [2.18,0.92,22,9,1.61,'0mopqrqqppqppopnmmlke0jrtvwwwwwwvutrpnnmmllgmruvwwwwwwvutrpnnmmllkmruvwwwwwwvutrpnnmmllkmruwwwwwwwvuurpnnmmllkmruvwwwwwwvutrpnnmmllkmruvwwwwwwvutrpnnmmllkjrtvwwwwwwvutrpnnmmllg0mopqrqqppqppopnmmlke0'],
    taxi: [2.18,0.92,22,9,1.46,'0ilmnonnnnnnnmmmlkjh00hmoqrstttttssqomlkkji0lmoqrstttttssqomlkkjiglmoqrstttttssqomlkkjiglmoqrttttttssqomlkkjiglmoqrstttttssqomlkkjiglmoqrstttttssqomlkkjighmoqrstttttssqomlkkji00ilmnonnnnnnnmmmlkjh00'],
  },
  forms: { // js/earththings.js, js/earthhome.js
    bench: [0.9,0.35,9,4,0.47,'000000000999999999999999999999999999'],
    cafe_table: [0.36,0.36,4,4,0.74,'ffffffffffffffff'],
    cafe_chair: [0.21,0.25,3,3,0.75,'f9f999999',1],
    bin: [0.25,0.23,3,3,0.8,'geggfggdg'],
    bollard: [0.11,0.11,3,3,0.99,'ikikkkiki',1],
    crate: [0.34,0.22,3,3,0.36,'777777777'],
    plates: [0.45,0.35,4,4,0.31,'4444463446344444',1],
    bicycle: [0.28,0.88,3,9,0.93,'0c00e00i02i00e0jejgiggfg0c0',1],
    today_bike_rack: [0.83,0.4,8,4,0.73,'e000000ef000000ff000000fe000000e',1],
    today_bin: [0.45,0.22,4,3,1.05,'lllllllljjjj'],
    today_post: [0.11,0.11,3,3,0.8,'ffffgffff',1],
  },
};
// </earth>
