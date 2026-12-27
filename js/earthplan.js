// EARTH, the plan: an open city on a broken plate, 900 m across, in a world of 960 x 960 m. Everything about its shape comes from the short sheet below:
// streets, squares, water, cracks, heights. From it this file makes, once, when you travel there: where you can walk and drive (LAND.d, as in
// every world), how high the ground lies (EARTH.hgt, a point every 4 m, read by every shader, js/world.js), what is a hole, and the outlines of the blocks.
// Metres everywhere: x to the east, z to the south, the middle at 480, 480. The drawing is in js/earthcity.js.

const EARTH = { S: 960, C: 480, R: 448, HS: 4, HN: 241, on: false, hgt: null, plan: null };

// [width, ground, x, z, x, z ...]  ground: 0 setts, 1 asphalt, 2 granite slabs, 3 lawn, 4 planks, 5 steel
const EARTH_STREETS = [
  // the heart: two boulevards on the line of the old walls
  [24, 1, 516, 402, 484, 432, 446, 470], [24, 1, 505, 388, 468, 382, 430, 388, 396, 399, 348, 402, 326, 408], [22, 1, 566, 396, 604, 410, 640, 436, 664, 478, 676, 512],
  // round the hole, over its fence of café tables
  [10, 2, 338, 468, 400, 465, 436, 470, 448, 500, 446, 548, 434, 574, 392, 578, 344, 574, 326, 560], [7, 2, 338, 468, 325, 484],
  [10, 0, 448, 522, 500, 532, 534, 542, 560, 543], [9, 0, 484, 432, 526, 478, 562, 520, 578, 540], [9, 0, 566, 402, 582, 456, 598, 508, 604, 540],
  [9, 1, 676, 512, 688, 556, 672, 606, 648, 654, 612, 694, 580, 728, 566, 742], [11, 1, 664, 478, 692, 474, 722, 482], [8, 0, 722, 482, 700, 520, 688, 556],
  [10, 1, 446, 556, 474, 612, 518, 668, 552, 716, 566, 742], [8, 0, 474, 612, 458, 660, 455, 696], [8, 0, 518, 534, 530, 600, 518, 668], [6, 0, 530, 600, 590, 624, 648, 654], [3.4, 0, 640, 606, 664, 622],
  [9, 0, 388, 410, 385, 350, 352, 326, 345, 319], [9, 0, 470, 382, 478, 322, 496, 274], [8, 0, 385, 350, 436, 334, 478, 322], [4, 0, 436, 334, 430, 386], [3.2, 0, 410, 342, 412, 392],
  [9, 0, 612, 414, 652, 398, 690, 398, 738, 376], [8, 0, 624, 402, 640, 350, 652, 300], [8, 0, 640, 344, 690, 346, 692, 398],
  [7, 0, 326, 408, 296, 402, 262, 420, 256, 446, 272, 472, 304, 480, 332, 470, 342, 440, 326, 408], [5, 0, 304, 480, 312, 520, 318, 560, 326, 560],
  [9, 0, 392, 578, 376, 622, 384, 664, 420, 682, 455, 690], [5, 0, 344, 574, 332, 612, 338, 642, 384, 664], [4, 0, 376, 622, 428, 628, 474, 612], [3, 0, 428, 628, 424, 682], [3.2, 0, 418, 578, 428, 628],
  [3.4, 0, 466, 414, 500, 448], [4, 0, 526, 478, 582, 456], [3.4, 0, 604, 410, 598, 466, 640, 500, 672, 500], [3, 0, 640, 500, 636, 548], [4, 0, 518, 668, 560, 640, 590, 624], [3, 0, 560, 640, 566, 700],
  // the Fog: brick terraces
  [9, 0, 500, 252, 506, 206, 524, 162, 548, 128], [11, 1, 540, 130, 586, 170, 624, 203], [8, 0, 400, 214, 450, 206, 506, 206, 560, 214, 624, 214], [8, 0, 398, 160, 452, 156, 524, 162], [8, 0, 400, 110, 460, 102, 548, 128], [8, 0, 440, 70, 500, 60, 560, 74, 616, 100, 664, 146, 650, 184, 624, 203],
  [6, 0, 400, 214, 398, 160, 400, 110, 440, 70], [6, 0, 548, 128, 560, 74], [6, 0, 452, 206, 452, 156, 460, 102, 470, 66], [6, 0, 586, 170, 622, 140, 616, 100],
  // the Avenue: 294 m straight, 30 m wide
  [30, 1, 672, 245, 880, 430], [14, 1, 709, 308, 724, 291, 764, 246], [14, 1, 751, 366, 777, 338, 817, 293], [14, 1, 806, 414, 829, 384, 868, 340], [11, 1, 700, 188, 730, 214, 764, 246, 817, 293, 868, 340, 902, 384], [9, 1, 806, 414, 880, 430],
  // the Hill, over the river: streets that climb straight at 18 %
  [10, 1, 880, 494, 836, 512, 802, 546, 788, 600, 776, 660, 742, 716, 696, 772, 646, 806, 614, 800], [10, 1, 908, 548, 890, 622, 858, 692, 812, 762, 752, 822, 690, 858], [8, 1, 880, 494, 908, 548],
  [10, 1, 802, 546, 896, 586], [10, 1, 788, 600, 886, 634], [10, 1, 776, 660, 858, 692], [10, 1, 742, 716, 812, 762], [10, 1, 696, 772, 752, 822], [7, 1, 733, 652, 776, 660], [6, 0, 646, 806, 690, 858], [7, 0, 652, 874, 690, 858],
  // the Lagoon: quays and lanes, no road
  [4, 2, 424, 722, 432, 778, 446, 812], [4, 2, 474, 742, 482, 796], [3, 2, 540, 760, 560, 778], [4, 2, 350, 716, 372, 772, 396, 812], [3, 2, 372, 772, 432, 778], [4, 2, 300, 744, 326, 792, 344, 842], [3, 2, 326, 792, 372, 772], [4, 2, 500, 850, 540, 876, 588, 866], [3, 2, 540, 876, 534, 908], [3, 2, 440, 884, 492, 896, 500, 850], [4, 2, 440, 884, 452, 858], [3, 2, 344, 842, 330, 870],
  // the Lantern Lanes
  [4.6, 0, 316, 592, 270, 588, 210, 572, 150, 566, 92, 548], [3.6, 0, 306, 632, 250, 622, 196, 628, 130, 622], [3.4, 0, 294, 548, 250, 540, 200, 526, 140, 520, 74, 508], [3.4, 0, 250, 500, 196, 486, 140, 470, 72, 462], [3, 0, 238, 452, 186, 440, 130, 424, 76, 410], [3, 0, 224, 404, 176, 392, 120, 374],
  [3.2, 0, 238, 452, 250, 500, 250, 540, 270, 588, 250, 622, 236, 668], [3.2, 0, 186, 440, 196, 486, 200, 526, 210, 572, 196, 628, 186, 680], [3.2, 0, 130, 424, 140, 470, 140, 520, 150, 566, 130, 622], [3, 0, 76, 410, 72, 462, 74, 508, 92, 548, 130, 622, 186, 680, 236, 668], [3.4, 0, 224, 404, 238, 452], [3, 0, 176, 392, 186, 440], [3, 0, 120, 374, 130, 424],
  // the Necklace: one long curve by the sea that is gone
  [16, 1, 108, 330, 116, 292, 138, 250, 170, 206, 206, 168, 248, 136, 296, 108, 352, 88], [8, 1, 319, 291, 292, 268, 252, 228, 206, 168], [8, 1, 226, 373, 226, 340, 236, 290, 262, 238, 300, 200, 350, 178], [6, 1, 226, 340, 176, 326, 116, 292], [6, 1, 236, 290, 190, 262, 138, 250], [6, 1, 300, 200, 270, 166, 248, 136], [6, 1, 350, 178, 340, 130, 352, 88], [6, 1, 292, 268, 330, 236, 350, 178], [5, 1, 176, 392, 176, 326], [5, 1, 120, 374, 108, 330],
];
// Squares: [ground, x, z, half width, half depth, corner, turn]
const EARTH_SQUARES = [
  [2, 540, 387, 36, 19, 6, 0], [2, 598, 383, 30, 13.5, 2, 0], [2, 549, 424, 15, 21, 5, -0.14], [2, 526, 413, 14, 9, 4, -0.2], // the station's forecourt, the head of the garden, and the terrace over the garden: from the city hall one sees the whole front
  [2, 484, 499.5, 35, 28, 3, 0.19, 1], [2, 503, 425, 11, 27, 3, 0.15, 1], [2, 523, 455, 15, 19, 4, 0.18], [2, 516.5, 446, 19, 9.5, 5, 0.83], [2, 455, 492, 8, 22, 2, -0.25, 1], [2, 480, 462, 22, 14, 2, -0.785, 1], [2, 500, 465, 22, 12, 2, 0.83, 1], [2, 487.6, 553.5, 39, 20, 1, 0.19, 1], // the square of the city hall
  [3, 529.4, 432, 16, 15.4, 6, -0.753, 2], [2, 390, 430, 46, 28, 6, 0], [2, 604, 572, 56, 36, 10, 0], [3, 650, 590, 16, 24, 8, 0.2], [3, 300, 440, 33, 26, 25, 0], [2, 722, 474, 24, 16, 6, 0.3], [2, 455, 690, 12, 6, 2, 0],
  [2, 575, 340, 36, 28, 0.5, 0], [2, 564, 369, 7, 4.5, 0.5, 0], [2, 534, 349, 7, 2.5, 0.3, 0], [2, 523, 352, 6, 19, 1, 0],
  [2, 170, 508, 22, 18, 6, 0.1], [2, 398, 828, 22, 14, 3, 0.3], [0, 624, 203, 14, 12, 5, 0], [3, 726, 744, 30, 16, 6, -0.75], [2, 344, 92, 14, 12, 4, 0.4], [3, 466, 134, 16, 12, 4, 0],
];
// Water: [half width, x, z, x, z ...]
const EARTH_WATER = [
  [20, 1010, 456, 940, 455, 880, 462, 826, 470, 776, 492, 742, 526, 724, 566, 714, 612, 694, 660, 656, 710, 610, 760, 556, 802, 492, 828, 428, 860, 386, 910, 350, 980],
  [7, 455, 700, 452, 740, 458, 790, 470, 832], [6, 516, 730, 520, 772, 540, 806], [6, 300, 706, 350, 704, 400, 712, 455, 720, 516, 730, 566, 762], [6, 396, 716, 402, 760, 414, 800, 440, 850], [5, 326, 706, 344, 748, 350, 800, 372, 850, 400, 890], [4.5, 470, 850, 466, 890, 470, 940], [5, 300, 800, 350, 800], [5, 560, 806, 570, 850, 566, 920],
];
// Cracks: [half width, x, z ...]. They hold stars.
const EARTH_SEAMS = [
  [4, 782, 440, 762, 410, 740, 372, 706, 330, 676, 296, 654, 270, 622, 256, 570, 250, 520, 256, 480, 262, 426, 270], [6.5, 426, 270, 386, 284, 338, 304, 300, 338, 262, 372, 246, 404], [1.4, 246, 404, 246, 450, 262, 494, 294, 514, 308, 548, 318, 592, 316, 632, 324, 668, 340, 690],
  [6, 340, 690, 372, 688, 404, 698], [5, 506, 716, 548, 742, 580, 772], [4, 772, 520, 750, 556, 742, 604, 728, 650, 700, 700, 660, 744, 626, 776], [5, 620, 826, 612, 870, 604, 960],
  [9, 654, 270, 662, 214, 690, 150, 740, 80], [2.4, 246, 404, 206, 372, 150, 352, 90, 344, 0, 330], [6, 340, 690, 276, 714, 210, 760, 130, 830], [9, 426, 270, 384, 214, 372, 140, 362, 40],
];
// What carries you over them: [width, ground, kind, x, z, x, z]
// What fills with gold when a job is done: name of the crossing -> [[crack, first point, last point], ...]. Between Avenue and Hill runs the river: no crack there, its gold is drawn on the bridge.
const EARTH_MENDS = { 'heart-avenue': [[0, 0, 5]], 'heart-fog': [[0, 5, 10]], 'heart-necklace': [[1, 0, 5]], 'heart-lantern': [[2, 0, 8]], 'heart-lagoon': [[3, 0, 2], [4, 0, 2]], 'heart-hill': [[5, 0, 6]], 'fog-avenue': [[7, 0, 3]], 'avenue-hill': [], 'hill-lagoon': [[6, 0, 2]], 'lantern-necklace': [[8, 0, 4]], 'lagoon-lantern': [[9, 0, 3]], 'necklace-fog': [[10, 0, 3]] };
const EARTH_BRIDGES = [
  [3, 0, 'step', 686.47, 631.77, 688.34, 632.48], // the refuge on the old bridge, with the bench (js/earthseat.js)
  [5, 0, 'stone', 667, 627, 736, 653], [5.4, 1, 'iron', 562, 738, 616, 802], [11, 1, 'hung', 878, 424, 882, 500], [9, 5, 'plates', 727, 381, 753, 365], [4.4, 5, 'truss', 498, 278, 501, 240], [4.4, 5, 'truss', 344, 318, 320, 292], [2.4, 0, 'step', 322, 594, 310, 592], [2.4, 0, 'step', 300, 480, 296, 552],
  [3.8, 0, 'gate', 224, 400, 226, 372], [11, 5, 'leaf', 616, 196, 645, 221], [7, 2, 'arcade', 446, 806, 500, 852], [2.4, 2, 'arch', 424, 740, 474, 746], [2.4, 2, 'arch', 474, 760, 548, 768], [2.4, 2, 'arch', 372, 772, 432, 778], [2.4, 2, 'arch', 326, 792, 376, 780], [2.4, 2, 'arch', 540, 876, 588, 866], [2.4, 2, 'arch', 440, 884, 492, 896], [2.4, 2, 'arch', 482, 790, 540, 776], [2.4, 2, 'arch', 396, 806, 432, 800],
];
// Buildings of their own (js/earthcity.js builds them): [id, x, z, half width, half depth, turn]
const EARTH_SOLIDS = [
  ['station', 575, 336, 47, 35, 0], ['tower', 535, 376, 5.2, 5.2, 0], ['cityhall', 486.8, 556, 24.4, 11.2, 0.19], ['cityfountain', 496.6, 504.9, 3.7, 3.7, 0], ['market', 390, 430, 30, 16, 0], ['cathedral', 614, 574, 39, 12, 0], ['belfry', 577, 556, 6, 6, 0], ['kiln', 735, 470, 4.4, 4.4, 0], ['pagoda', 170, 498, 6, 6, 0.1], ['customs', 398, 832, 14, 7, 0.3],
  ['fountain', 528, 424, 1.35, 1.35, 0], ['rail_a', 524.4, 412.4, 2.6, 0.45, 0.06], ['rail_b', 534.9, 413, 2.6, 0.45, 0.06], ['rail_c', 521.4, 451.4, 2.4, 0.45, 0.06], ['rail_d', 531.4, 452, 2.4, 0.45, 0.06], ['column_a', 506.5, 398, 0.62, 0.62, 0], ['column_b', 634, 549, 0.62, 0.62, 0], ['column_c', 420, 455, 0.62, 0.62, 0],
  ['shelter_1', 556.765, 409.497, 2.15, 0.35, 0.4416], ['shelter_2', 442.605, 459.617, 2.15, 0.35, 2.342], ['shelter_3', 424, 406.15, 2.15, 0.35, 0], // the bus shelters across from the station, at the market stop and on the boulevard before the market hall (EARTH_SHELTERS, js/earthhome.js): their backs and benches
  ['hung_1', 871.2, 437.4, 1.55, 1.9, -0.053], ['hung_2', 886.1, 436.6, 1.55, 1.9, -0.053], ['hung_3', 873.9, 487.3, 1.55, 1.9, -0.053], ['hung_4', 888.8, 486.5, 1.55, 1.9, -0.053], ['leaf_1', 636.7, 224.5, 2.6, 2.6, 0.71], ['leaf_2', 647.3, 212.2, 2.6, 2.6, 0.71], ['arch_1', 346.5, 99.1, 3.6, 2.9, -0.343], ['arch_2', 341.5, 84.9, 3.6, 2.9, -0.343], // small ones: js/earththings.js
];
// Roofs to walk on: [id, x, z, half length, half width, turn, height]. Nobody ever stands inside the footprint of a house, so a roof is simply more land, only high up:
// walking, cameras, people and saves need nothing else. At most ten (js/world.js hands them to every shader in the place of its round hills).
const EARTH_ROOFS = [
  ['cage_a', 707.9, 240.8, 10, 11, 0.727, 47.5], ['cage_b', 726.6, 257.4, 12, 11, 0.727, 47.5], ['cage_plank', 714.5, 250.7, 3.4, 1.1, 0.727, 47.5],
  ['lane_a', 209, 504, 5.5, 5, 0.38, 21.6], ['lane_b', 221.5, 509, 5.5, 5, 0.38, 21.6], ['lane_c', 234, 514, 5.5, 5, 0.38, 21.6], ['lane_p', 215.2, 506.5, 3, 1.1, 0.38, 21.6], ['lane_q', 227.8, 511.5, 3, 1.1, 0.38, 21.6],
];
// Ways up and down: [id, from x, z, to x, z, what the hint says, what it says up there]
const EARTH_WAYS = [['cage', 717.6, 267.5, 720.6, 264, 'climb the iron stairs', 'climb down to the avenue'], ['lanes', 198, 504, 206, 503, 'climb onto the roofs', 'climb down into the lane']];
// The hall of the station: thick walls round an open floor, a wide door to the square and a small one on the west side.
const EARTH_HALL = { x0: 539, x1: 611, z0: 312, z1: 368, door: [559.5, 568.5], side: [346.5, 351.5], y: 24, h: 12 };
const EARTH_HALL_THINGS = [['counter', 552, 314, 7.2, 0.8], ['counter', 598, 314, 7.2, 0.8], ['bench', 549, 330, 2.2, 0.45], ['bench', 549, 338, 2.2, 0.45], ['bench', 601, 330, 2.2, 0.45], ['bench', 601, 350, 2.2, 0.45], ['cases', 606, 364, 3.6, 2.4], ['cases', 543, 316, 1.6, 2.0], ['cases', 584, 364.5, 2.4, 1.8], ['cases', 575, 315, 5.0, 1.4]]; // what stands in the hall: kind, x, z, half sizes
const earthHallIn = (x, z) => { let d = earthBox(x, z, 575, 340, 36, 28, 0, 0); for (const q of EARTH_HALL_THINGS) d = Math.max(d, -earthBox(x, z, q[1], q[2], q[3], q[4], 0, 0)); const r = Math.hypot(x - 575, z - 340); if (r > 14 && r < 21) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; d = Math.max(d, 0.9 - Math.hypot(x - 575 - Math.cos(a) * 17.2, z - 340 - Math.sin(a) * 17.2)); } return d; };
const earthHallD = (x, z) => Math.max(Math.min(earthBox(x, z, 575, 336, 47, 35, 0, 0), earthBox(x, z, 575, 371, 20.2, 1.7, 0, 0)), -Math.min(earthHallIn(x, z), earthBox(x, z, 564, 369, 4.5, 5, 0, 0), earthBox(x, z, 534, 349, 7, 2.5, 0, 0)));
const EARTH_CUT = [575, 268, 30, 40]; // the railway cutting north of the station: x, z, half width, half depth
const EARTH_HOLE = [385, 520, 55, 45, 26]; // where the butchers' quarter was
// How high the ground lies: [x, z, height]. A smooth sheet goes through all of them.
const EARTH_HEIGHTS = [
  [540, 387, 24], [505, 390, 24], [575, 380, 24], [516, 420, 21.5], [484, 432, 20], [446, 470, 25], [390, 430, 29], [360, 430, 29], [420, 430, 28.6], [385, 520, 26], [440, 520, 25], [330, 520, 24], [385, 578, 23.5], [300, 440, 24.4], [262, 440, 22], [318, 592, 17],
  [604, 572, 22], [575, 552, 22.5], [640, 572, 20.5], [686, 590, 8.4], [672, 612, 9.4], [688, 556, 8], [702, 518, 9.8], [676, 512, 12], [664, 478, 16], [640, 436, 20], [604, 410, 23], [722, 480, 7.6], [694, 474, 10.6], [648, 654, 6.6], [612, 694, 5.2], [566, 742, 5.6], [518, 668, 11], [530, 600, 18.5], [474, 612, 17.5], [458, 660, 6], [455, 696, 1.1], [384, 664, 9], [338, 642, 11], [420, 682, 4.5],
  [385, 350, 28.5], [436, 334, 27], [338, 310, 26], [478, 322, 25.5], [496, 274, 24], [640, 350, 23], [690, 398, 20.5], [738, 376, 19.5], [652, 300, 23.5],
  [506, 206, 19], [452, 156, 16], [400, 110, 14], [548, 128, 18], [624, 203, 21], [500, 60, 13], [620, 100, 15], [400, 214, 19],
  [672, 245, 22], [724, 291, 21], [777, 338, 19], [829, 384, 17], [880, 430, 14.5], [764, 246, 21], [868, 340, 17], [740, 170, 20], [882, 500, 11],
  [802, 546, 5.6], [788, 600, 5.2], [776, 660, 5], [742, 716, 5], [696, 772, 5], [646, 806, 5.4], [614, 800, 5.6], [736, 653, 5.6], [896, 586, 24], [886, 634, 23.5], [858, 692, 21.5], [812, 762, 20.5], [752, 822, 20], [690, 858, 17], [652, 874, 6], [908, 548, 19.5],
  [424, 722, 1.2], [474, 742, 1.2], [540, 760, 1.4], [372, 772, 1.2], [446, 812, 1.2], [500, 850, 1.2], [300, 744, 1.6], [344, 842, 1.2], [540, 876, 1.2], [452, 900, 1.2], [400, 830, 1.4], [390, 706, 1.8], [330, 706, 2.2], [588, 866, 1.4],
  [270, 588, 15], [210, 572, 12.5], [150, 566, 10], [92, 548, 8], [250, 622, 11], [186, 680, 5], [130, 622, 6.5], [250, 500, 18], [196, 486, 16], [140, 470, 14], [72, 462, 11], [238, 452, 20], [176, 392, 17], [120, 374, 13.5], [224, 404, 20.5],
  [108, 330, 10.5], [138, 250, 10], [206, 168, 10], [296, 108, 10], [352, 88, 10.4], [226, 340, 18.5], [262, 238, 18], [292, 268, 22], [350, 178, 17], [328, 300, 25],
  [480, 0, 12], [0, 480, 9], [960, 480, 12], [480, 960, 0], [80, 80, 9], [880, 80, 18], [880, 880, 22], [80, 880, 1],
];
// Flat floors: [x, z, half width, half depth, height, soft edge]
const EARTH_FLATS = [[540, 387, 38, 17, 24, 12], [390, 430, 44, 26, 29, 12], [606, 572, 48, 30, 22, 9], [575, 336, 48, 36, 24, 10], [487.2, 554, 30, 21, 23.3, 12], [594, 378, 22, 8, 24, 9], [724, 474, 20, 12, 7.6, 9], [170, 508, 20, 16, 14.4, 14], [398, 830, 22, 14, 1.3, 6], [300, 440, 18, 12, 20.4, 16]];

const earthRnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const earthBox = (x, z, cx, cz, hx, hz, c, t) => { const s = t ? Math.sin(t) : 0, k = t ? Math.cos(t) : 1, dx = x - cx, dz = z - cz, u = Math.abs(dx * k + dz * s) - hx + c, v = Math.abs(dz * k - dx * s) - hz + c; return (u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)) - c; };
// The rim and the cracks are broken, not cut: long shallow chips with sharp points between them.
const EARTH_CHIPS = [], earthChipAt = (i, seed) => { if (!(i >= 0 && i < 4096)) return earthRnd(i, seed); const T = EARTH_CHIPS[seed] || (EARTH_CHIPS[seed] = new Float64Array(4096).fill(-1)); return T[i] < 0 ? (T[i] = earthRnd(i, seed)) : T[i]; }; // a million points of the grid ask for the same few hundred numbers: each is reckoned once
const earthChipPart = (s, seed, l, a) => { const t = s / l + seed * 7.3, i = Math.floor(t), f = t - i; return a * ((earthChipAt(i, seed) * (1 - f) + earthChipAt(i + 1, seed) * f) - 0.5 - 0.7 * f * (1 - f)); };
const earthChip = (s, seed) => earthChipPart(s, seed, 23, 1) + earthChipPart(s, seed, 9, 0.45) + earthChipPart(s, seed, 3.7, 0.2); // between -1.12 and 0.83
const earthRim = (x, z) => { const dx = x - 480, dz = z - 480, a = Math.atan2(dz, dx); return Math.hypot(dx, dz) - EARTH.R - earthChip((a + 4) * EARTH.R, 5) * 9; };

// Writes the smallest distance to a line (or box) into a grid, only near it.
function earthStamp(f, n, step, x0, z0, x1, z1, fn) {
  const i0 = Math.max(0, Math.floor(x0 / step)), i1 = Math.min(n - 1, Math.ceil(x1 / step)), j0 = Math.max(0, Math.floor(z0 / step)), j1 = Math.min(n - 1, Math.ceil(z1 / step));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * n + i, d = fn(i * step, j * step, k); if (d < f[k]) f[k] = d; }
}
function earthLine(f, n, step, half, pts, from, pad, chip, tell) {
  let run = 0;
  for (let i = from; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3], l = Math.hypot(bx - ax, bz - az) || 1, r = half + pad, s0 = run, dx = bx - ax, dz = bz - az, ll = dx * dx + dz * dz || 1, jag = Math.min(4, 0.6 + half * 0.55), more = half + (chip ? 1.12 * jag : 0);
    earthStamp(f, n, step, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r, (x, z, k) => {
      const T = clamp(((x - ax) * dx + (z - az) * dz) / ll, 0, 1), ex = x - ax - dx * T, ez = z - az - dz * T, m = f[k] + more; if (m <= 0 || ex * ex + ez * ez > m * m * 1.000001) return 1e9; /* something nearer is written there already: most points end here */
      let d = Math.hypot(ex, ez) - half; if (d > pad) return 1e9;
      if (chip) { const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l), 0, 1), side = (x - ax) * (bz - az) - (z - az) * (bx - ax) > 0 ? 1 : 2; d += earthChip(s0 + t * l, chip * 3 + side) * jag; }
      if (tell && d < f[k]) tell(k, d); return d;
    });
    run += l;
  }
}

// ---------- The fields ----------

function earthPlan() {
  if (EARTH.plan) return EARTH.plan;
  const S = EARTH.S, N = S + 1, n = S * 2 + 1, road = new Float32Array(N * N).fill(9), hole = new Float32Array(N * N).fill(24), solid = new Float32Array(N * N).fill(9), over = new Float32Array(N * N).fill(9), kind = new Uint8Array(N * N), what = new Uint8Array(N * N);
  // kind: the ground under your feet · what: what the nearest hole is (1 crack, 2 water, 3 the rim, 4 the hole of the butchers, 5 the cutting)
  for (const s of EARTH_STREETS) earthLine(road, N, 1, s[0] / 2, s, 2, 9, 0, (k, d) => { kind[k] = s[1]; });
  for (const s of EARTH_SQUARES) { const r = Math.hypot(s[3], s[4]) + 9; earthStamp(road, N, 1, s[1] - r, s[2] - r, s[1] + r, s[2] + r, (x, z, k) => { const d = earthBox(x, z, s[1], s[2], s[3], s[4], s[5], s[6]); if (d < road[k] || s[7] === 2 && d < 0) kind[k] = s[0]; return d; }); } // 2: a lawn with a kerb round it, it wins inside its line
  EARTH_SEAMS.forEach((s, i) => earthLine(hole, N, 1, s[0], s, 1, 24, i + 1, k => { what[k] = 1; }));
  for (const s of EARTH_WATER) earthLine(hole, N, 1, s[0], s, 1, 24, 0, k => { what[k] = 2; });
  for (const [q, w, b, c] of [[EARTH_HOLE, 4, 26, 3], [EARTH_CUT, 5, 1, 0]]) earthStamp(hole, N, 1, q[0] - q[2] - 24, q[1] - q[3] - 24, q[0] + q[2] + 24, q[1] + q[3] + 24, (x, z, k) => { const d = earthBox(x, z, q[0], q[1], q[2], q[3], b, 0) + (c ? earthChip(Math.atan2(z - q[1], x - q[0]) * 52 + 200, 9) * c : 0); if (d < hole[k]) what[k] = w; return d; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if ((i - 480) ** 2 + (j - 480) ** 2 < (EARTH.R - 34.5) ** 2) continue; /* further in than the 24 m that are kept, even with the longest chip */ const e = -earthRim(i, j), k = j * N + i; if (e < hole[k]) { hole[k] = e; what[k] = 3; } }
  for (const s of EARTH_SOLIDS) { const r = Math.hypot(s[3], s[4]) + 9; earthStamp(solid, N, 1, s[1] - r, s[2] - r, s[1] + r, s[2] + r, (x, z) => (s[0] === 'station' ? earthHallD(x, z) : earthBox(x, z, s[1], s[2], s[3], s[4], 0, s[5]))); }
  for (const s of EARTH_ROOFS) { const r = Math.hypot(s[3], s[4]) + 9; earthStamp(over, N, 1, s[1] - r, s[2] - r, s[1] + r, s[2] + r, (x, z) => earthBox(x, z, s[1], s[2], s[3] - 0.5, s[4] - (s[4] < 2 ? 0 : 0.5), 0, s[5])); }
  for (const b of EARTH_BRIDGES) earthLine(over, N, 1, b[0] / 2, b, 3, 8);
  // Where one walks: on a street or a square, not in a hole, not in a house; and on every bridge.
  const d = new Float32Array(n * n), most = (r, h, s, o) => { const a = 0.35 - h, b = 0.3 - s, m = r > a ? r : a, q = m > b ? m : b; return q < o ? q : o; }; // half metres: a lane of 2.5 m needs them
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { // the point itself, the one to the right of it, the one below, the one between all four
    const k = v * N + u, q = v * 2 * n + u * 2, e = u < N - 1, s = v < N - 1, r0 = road[k], h0 = hole[k], s0 = solid[k], o0 = over[k]; d[q] = most(r0, h0, s0, o0);
    if (e) d[q + 1] = most((r0 + road[k + 1]) / 2, (h0 + hole[k + 1]) / 2, (s0 + solid[k + 1]) / 2, (o0 + over[k + 1]) / 2);
    if (s) d[q + n] = most((r0 + road[k + N]) / 2, (h0 + hole[k + N]) / 2, (s0 + solid[k + N]) / 2, (o0 + over[k + N]) / 2);
    if (e && s) d[q + n + 1] = most((r0 + road[k + 1] + road[k + N] + road[k + N + 1]) / 4, (h0 + hole[k + 1] + hole[k + N] + hole[k + N + 1]) / 4, (s0 + solid[k + 1] + solid[k + N] + solid[k + N + 1]) / 4, (o0 + over[k + 1] + over[k + N] + over[k + N + 1]) / 4);
  }
  return (EARTH.plan = { N, n, d, road, hole, solid, over, kind, what });
}

// Thin sheet through the heights (it bends as little as it can), then the flat floors.
function earthHeights() {
  if (EARTH.hgt) return EARTH.hgt;
  const P = EARTH_HEIGHTS, m = P.length, M = m + 3, A = Array.from({ length: M }, () => new Float64Array(M + 1)), U = (x, z) => { const r = (x * x + z * z) / 1e4; return r > 0 ? r * Math.log(r) : 0; };
  for (let i = 0; i < m; i++) { for (let j = 0; j < m; j++) A[i][j] = U(P[i][0] - P[j][0], P[i][1] - P[j][1]); A[i][i] += 0.004; A[i][m] = A[m][i] = 1; A[i][m + 1] = A[m + 1][i] = P[i][0] / 100; A[i][m + 2] = A[m + 2][i] = P[i][1] / 100; A[i][M] = P[i][2]; }
  for (let c = 0; c < M; c++) { let p = c; for (let r = c + 1; r < M; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = c + 1; r < M; r++) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= M; k++) A[r][k] -= f * A[c][k]; } }
  const w = new Float64Array(M); for (let r = M - 1; r >= 0; r--) { let s = A[r][M]; for (let k = r + 1; k < M; k++) s -= A[r][k] * w[k]; w[r] = s / A[r][r]; }
  const n = EARTH.HN, h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * EARTH.HS, z = j * EARTH.HS; let y = w[m] + w[m + 1] * x / 100 + w[m + 2] * z / 100; for (let k = 0; k < m; k++) y += w[k] * U(x - P[k][0], z - P[k][1]);
    for (const f of EARTH_FLATS) { if (Math.abs(x - f[0]) > f[2] + f[5] || Math.abs(z - f[1]) > f[3] + f[5]) continue; const q = earthBox(x, z, f[0], f[1], f[2], f[3], 2, 0); y += (f[4] - y) * (1 - sstep(0, f[5], q)); }
    h[j * n + i] = clamp(y, 0.9, 40);
  }
  earthLevel(h); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] += earthHump(i * EARTH.HS, j * EARTH.HS);
  return (EARTH.hgt = h);
}
// No street leans to one side: across its width the ground may differ from the middle of the street by five in a hundred, and beside it the slope begins.
function earthLevel(h) {
  const n = EARTH.HN, S = EARTH.HS, lo = new Float32Array(n * n).fill(-99), hi = new Float32Array(n * n).fill(99), h0 = h.slice(), at = (x, z) => { const u = clamp(x / S, 0, n - 1.001), v = clamp(z / S, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return (h0[k] * (1 - a) + h0[k + 1] * a) * (1 - b) + (h0[k + n] * (1 - a) + h0[k + n + 1] * a) * b; };
  const all = EARTH_STREETS.map(s => { const w = s[0] / 2 + 4.2, P = [], H = []; for (let i = 2; i + 3 < s.length; i += 2) { const dx = s[i + 2] - s[i], dz = s[i + 3] - s[i + 1], l = Math.hypot(dx, dz), c = Math.max(1, Math.round(l / 2)); for (let t = i > 2 ? 1 : 0; t <= c; t++) P.push([s[i] + dx * t / c, s[i + 1] + dz * t / c]); }
    for (const p of P) H.push(at(p[0], p[1])); for (let e = 0; e < 6; e++) { const Q = H.slice(); for (let i = 1; i + 1 < H.length; i++) H[i] = (Q[i - 1] + Q[i] * 2 + Q[i + 1]) / 4; } // the way itself without steps
    return { w, P, H }; });
  // Where a street runs into another at a sharp angle, the two lie side by side for a while: the one that ends there comes to the level of the other before they touch, or the ground between them would lean.
  for (const a of all) for (const e of [0, a.P.length - 1]) for (const b of all) { if (a === b || a.P.length < 8) continue; const sg = e ? -1 : 1, to = (x, z) => { let m = 1e9, j = 0; b.P.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < m) { m = d; j = i; } }); return [m, j]; }, [d0, j0] = to(...a.P[e]); if (d0 > 4) continue;
    const u = [a.P[e + 5 * sg][0] - a.P[e][0], a.P[e + 5 * sg][1] - a.P[e][1]], sharp = [-5, 5].some(k => { const q = b.P[j0 + k]; if (!q) return false; const v = [q[0] - b.P[j0][0], q[1] - b.P[j0][1]]; return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) > 0.77; }); if (!sharp) continue; (EARTH.merged = EARTH.merged || []).push(a.P[e].map(Math.round));
    for (let i = e, n2 = 0; a.P[i] && n2 < 24; i += sg, n2++) { const [d, j] = to(...a.P[i]), k = 1 - sstep(a.w + b.w - 4, a.w + b.w + 6, d); a.H[i] += (b.H[j] - a.H[i]) * k; } for (let k = 0; k < 3; k++) { const Q = a.H.slice(); for (let i = 1; i + 1 < Q.length; i++) a.H[i] = (Q[i - 1] + Q[i] * 2 + Q[i + 1]) / 4; } }
  for (const { w, P, H } of all) { const r = w + 14, near = new Map(); P.forEach(([x, z], q) => { for (let j = Math.max(0, Math.ceil((z - r) / S)); j <= Math.min(n - 1, Math.floor((z + r) / S)); j++) for (let i = Math.max(0, Math.ceil((x - r) / S)); i <= Math.min(n - 1, Math.floor((x + r) / S)); i++) { const d = Math.hypot(i * S - x, j * S - z), k = j * n + i, o = near.get(k); if (d < r && (!o || d < o[0])) near.set(k, [d, H[q]]); } });
    for (const [k, [d, y]] of near) { const m = 0.05 * Math.min(d, w) + 1.2 * Math.max(0, d - w); lo[k] = Math.max(lo[k], y - m); hi[k] = Math.min(hi[k], y + m); } }
  for (let k = 0; k < h.length; k++) h[k] = lo[k] > hi[k] ? (lo[k] + hi[k]) / 2 : clamp(h[k], lo[k], hi[k]);
}
// The ground is made of triangles, a point every 4 m; feet, wheels and shaders all use the same two triangles, so nothing floats or sinks.
function earthY(x, z) {
  const n = EARTH.HN, u = clamp(x / EARTH.HS, 0, n - 1.001), v = clamp(z / EARTH.HS, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i, h = EARTH.hgt;
  return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + n] - h[k]) * b : h[k + n + 1] + (h[k + n] - h[k + n + 1]) * (1 - a) + (h[k + 1] - h[k + n + 1]) * (1 - b);
}
// Bridges of the lagoon rise over the water: [from x, z, to x, z, how high]. Wide enough for the points of the ground beside them (4 m).
const EARTH_HUMPS = [[446, 806, 500, 852, 5.4], [444, 742.4, 460, 744.3, 1.4], [509.5, 763.8, 530.2, 766.1, 1.4], [398.4, 774.6, 415.2, 776.3, 1.4], [342.5, 788, 355, 785, 1.4], [562, 871.4, 576.5, 868.4, 1.4], [458.7, 888.3, 473.3, 891.7, 1.4], [516.8, 781.6, 533, 777.7, 1.4], [407.5, 804, 420.5, 802, 1.4]];
function earthHump(x, z) { let h = 0; for (const [ax, az, bx, bz, H] of EARTH_HUMPS) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = ((x - ax) * dx + (z - az) * dz) / l2; if (t <= 0 || t >= 1) continue; const d = Math.abs((x - ax) * dz - (z - az) * dx) / Math.sqrt(l2); if (d < (H > 3 ? 11 : 7)) h = Math.max(h, H * Math.sin(t * Math.PI) ** (H > 3 ? 1.3 : 2)); } return h; }
// What one stands on: a roof, or the ground.
// The terrace before the city hall and its steps: like a roof, only half a metre high. [x, z, half length, half width, turn, height]
const EARTH_TERRACE = [[489.16, 543.72, 15, 2.1, 0.19, 23.77], [489.63, 541.30, 15.4, 0.37, 0.19, 23.52]];
function earthHigh(x, z) { if (Math.abs(x - 489) < 17 && Math.abs(z - 543) < 8) for (const s of EARTH_TERRACE) { const dx = x - s[0], dz = z - s[1], c = Math.cos(s[4]), n = Math.sin(s[4]); if (Math.abs(dx * c + dz * n) < s[2] && Math.abs(dz * c - dx * n) < s[3]) return s[5]; }
  for (const s of EARTH_ROOFS) { const dx = x - s[1], dz = z - s[2]; if (Math.abs(dx) + Math.abs(dz) > 36) continue; const c = Math.cos(s[5]), n = Math.sin(s[5]); if (Math.abs(dx * c + dz * n) < s[3] && Math.abs(dz * c - dx * n) < s[4]) return s[6]; } return earthY(x, z); }
function earthRoofs() { [...EARTH_ROOFS.map(s => s.slice(1)), ...EARTH_TERRACE].forEach((s, i) => HILL.set([s[0], s[1], s[2], s[3], Math.cos(s[4]), Math.sin(s[4]), s[5], 0], i * 8)); }
const earthAt = (f, x, z) => { const N = EARTH.S + 1, u = clamp(x, 0, N - 1.001), v = clamp(z, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + N] * (1 - a) + f[k + N + 1] * a) * b; };
// Which piece of the plate: 0 the heart, 1 the Fog, 2 the Avenue, 3 the Hill, 4 the Lagoon, 5 the Lantern Lanes, 6 the Necklace
const EARTH_RING = [782, 440, 762, 410, 740, 372, 706, 330, 676, 296, 654, 270, 622, 256, 570, 250, 520, 256, 480, 262, 426, 270, 386, 284, 338, 304, 300, 338, 262, 372, 246, 404, 246, 450, 262, 494, 294, 514, 308, 548, 318, 592, 316, 632, 324, 668, 340, 690, 404, 698, 455, 700, 506, 716, 548, 742, 580, 772, 626, 776, 660, 744, 700, 700, 728, 650, 742, 604, 750, 556, 772, 520];
const EARTH_SPLITS = [[654, 270, 740, 80], [782, 440, 960, 455], [626, 776, 604, 960], [340, 690, 130, 830], [246, 404, 0, 330], [426, 270, 362, 40]];
function earthPiece(x, z) {
  let inside = false; const P = EARTH_RING; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) inside = !inside;
  if (inside) return 0;
  const b = (Math.atan2(x - 480, 480 - z) * 180 / Math.PI + 360) % 360, r = Math.hypot(x - 480, z - 480), lim = EARTH_SPLITS.map(s => { const r0 = Math.hypot(s[0] - 480, s[1] - 480), r1 = Math.hypot(s[2] - 480, s[3] - 480), t = clamp((r - r0) / (r1 - r0), 0, 1), px = s[0] + (s[2] - s[0]) * t, pz = s[1] + (s[3] - s[1]) * t; return (Math.atan2(px - 480, 480 - pz) * 180 / Math.PI + 360) % 360; });
  return b < lim[0] || b >= lim[5] ? 1 : b < lim[1] ? 2 : b < lim[2] ? 3 : b < lim[3] ? 4 : b < lim[4] ? 5 : 6;
}
