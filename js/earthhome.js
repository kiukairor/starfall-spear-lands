// EARTH, the two looks of the town: the new one everywhere, and ten places ("holes") that show the old one, in yellow light. A finished job closes one hole.
// Which are closed follows from the list of finished jobs, nothing is saved: a save with four jobs shows four closed holes.
//   homePart(x, z)    the number of the hole that a place (metres) lies in, 1 to 10, or HOME_OURS (15) for all the rest, which has always been ours
//   homeAt(x, z)      is this place in 2026 now?      home(block): the same for the middle of a block's longest front
//   homeHole(x, z)    { q, d }: the nearest hole that is still open and how far its edge is, in metres (below nought: inside); q null when none is open
//   homeSoon()        { id, x, z, r } while the job runs that will close a hole, or null
//   EHOME.parts       the holes: [{ id, n, x, z, r, done }]: x, z where the light came from, r how far it has come. EHOME.ours: number 15; it is not in the list, or whoever counts closed holes counts it too
//   EHOME.run         { id, n, x, z, t, len, r } during the six seconds in which a hole closes, or null
//   EHOME.on          functions (what, run): 'soon' the job that will do it begins (then it is the part), 'start' the first lamp goes out, 'phones' a second after the last one is white, 'end'
//   homeComes(id)     closes a hole now (jobDone does it, and the shelter's lamp for the first one)
// A house, a lamp and a line of paint belong to one part (a number); the shaders compare their distance with uHome[n] = (x, z, r), so the wave needs no new shapes and no new program.

// Where: three numbers are a circle [r, x, z], four a box [x0, z0, x1, z1], more a strip [half width, x, z, x, z ...], in metres. The first part that holds a place has it. The order of the first three is written into the shaders: 2 the station, 3 the market hall.
const EARTH_HOME = {
  corner: { from: [560.4, 402.7], to: [[6, 556.8, 403.4]] }, // the lamp over the bus shelter
  e_lines: { from: [564, 367], to: [[529, 302, 621, 371], [8, 523, 352, 545, 350]] }, // the inside of the station, and the lane at its side door
  e_bus: { from: [432.5, 467.5], to: [[25, 362, 436, 418, 436], [14, 432.5, 467.5]] }, // the market square with its hall as far as the house line of the boulevard (z 411), and the stop
  e_plates: { from: [735, 470], to: [[30, 735, 470], [12, 735, 470, 700, 512]] }, // the kiln's yard, and the river road under it
  e_match: { from: [717, 267], to: [[24, 713, 284]] }, // the wide street at the foot of the ball court's stairs; the court itself is a roof and stays ours
  e_jump: { from: [665, 195], to: [[26, 660, 190]] }, // the raised bridge, and the street that ends at it
  e_forms: { from: [455, 700], to: [[28, 455, 700]] }, // the quay
  e_cattle: { from: [735, 668], to: [[30, 735, 668], [10, 735, 668, 700, 640]] }, // half a meadow, and the old bridge
  e_bell: { from: [170, 505], to: [[30, 170, 505]] }, // round the bell
  e_search: { from: [432, 566], to: [[62, 385, 524, 396, 532]] }, // the ring of streets round the great hole
};
// The streets whose shop fronts are dealt out house by house, and which have their paint counted: those one sees first, and those round the first holes. All others have fronts by the number of the house.
const HOME_STREETS = [[27, 572, 390], [23, 513, 387, 618, 384], [17, 549, 408, 549, 440], [13, 676, 512, 688, 556], [31, 362, 430, 418, 430], [15, 505, 388, 468, 382, 430, 388, 396, 399, 348, 402, 326, 408], [15, 516, 402, 484, 432, 446, 470]];
const EHOME = { parts: [], ours: { id: 'ours', n: 15, x: 0, z: 0, r: 9999, done: true }, u: null, run: null, queue: [], on: [], world: null, T: [], D: [], mend: null };
const HOME_FIXED = [5.9, 5.0, 4.1], HOME_OLD = [11.4, 6.5, 1.9], HOME_LONG = 3.7; // the light of today: cool white, from slim posts half as high again, in clear pools (between which two slants the pool ends) with dark ground between them, so that the eye can follow them down a street; lamps on buildings are milder; the light of a worn place: yellow, and all its lamps burn; seconds from the first lamp to the last

// ---------- Which part ----------
const HOME_OURS = 15, HOME_IDS = Object.keys(EARTH_HOME);
function homeEdge(s, x, z) { if (s.length === 4) return Math.max(s[0] - x, x - s[2], s[1] - z, z - s[3]); if (s.length === 3) return Math.hypot(x - s[1], z - s[2]) - s[0]; let d = 1e9; for (let i = 1; i + 3 < s.length; i += 2) d = Math.min(d, segDist(x, z, s[i], s[i + 1], s[i + 2], s[i + 3])); return d - s[0]; } // metres to the edge of a shape, below nought inside
const homeInside = (q, x, z) => q.to.some(s => homeEdge(s, x, z) < 0);
const HOME_BOX = HOME_IDS.map(id => { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const s of EARTH_HOME[id].to) for (const [x, z, r] of s.length === 4 ? [[s[0], s[1], 0], [s[2], s[3], 0]] : Array.from({ length: (s.length - 1) / 2 }, (_, k) => [s[1 + k * 2], s[2 + k * 2], s[0]])) { a = Math.min(a, x - r); b = Math.min(b, z - r); d = Math.max(d, x + r); e = Math.max(e, z + r); } return [a, b, d, e]; });
const homeOff = (i, x, z) => { const B = HOME_BOX[i]; return Math.max(B[0] - x, x - B[2], B[1] - z, z - B[3]); }; // to the box round the whole place: its edge is never nearer than this, so most who ask are answered at once
function homePart(x, z) { for (let i = 0; i < HOME_IDS.length; i++) if (homeOff(i, x, z) < 0 && homeInside(EARTH_HOME[HOME_IDS[i]], x, z)) return i + 1; return HOME_OURS; }
const homeNo = n => (n === HOME_OURS ? EHOME.ours : EHOME.parts[n - 1]), HHO = { q: null, d: 1e9 };
function homeHole(x, z) { HHO.q = null; HHO.d = 1e9; for (let i = 0; i < EHOME.parts.length; i++) { const q = EHOME.parts[i]; if (q.done || homeOff(q.n - 1, x, z) >= HHO.d) continue; for (const s of EARTH_HOME[q.id].to) { const d = homeEdge(s, x, z); if (d < HHO.d) { HHO.d = d; HHO.q = q; } } } return HHO; } // one object for all who ask: read it at once
const homeOwn = (a, b, t) => homePart((a.x + b.x + (a.nx + b.nx) * t) / 2, (a.z + b.z + (a.nz + b.nz) * t) / 2); // the part of the ground t metres behind a wall from a to b (below nought: before it)
const homeBits = n => n & 3 | (n & 4) << 1 | (n & 8) << 4; // the four free bits in the last number of a house (js/earthcity.js): read again in js/earthlook.js
const homeHas = (n, x, z) => { const q = n && homeNo(n); return !!q && q.r > 0 && (x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r; };
function homeAt(x, z) { return dawnK() > 0.5 || homeHas(homePart(x, z), x, z); }
function home(b) { if (!b.front) { let m = 0; b.pts.forEach((p, i) => { const q = b.pts[(i + 1) % b.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > m) { m = l; b.front = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } }); } return homeAt(b.front[0], b.front[1]); }
function homeSoon() { const q = earthJob && EHOME.parts.find(p => p.id === earthJob); return q && !q.done ? q : null; }

// Cars of today: kind of before -> kinds of today (filled by js/wheels.js).
const HOME_CARS = {};
const homeCar = kind => (HOME_CARS[kind] ? pick(HOME_CARS[kind]) : kind); // what drives is always ours, also through a hole; only what stands there is from before

// ---------- Shop fronts ----------
// A front of 2026 is dealt out window by window: shops of one or two windows, one house door, no trade twice within 25 m, and at twelve past four at most one shop in three has its light on; the others have their shutters down, some with a painting.
// They stand in rows 1 to 9 of the table uMood, a column for each house (js/earthlink.js): per window [trade 0 to 10, 11 an empty shop, 12 a house door; which window of the shop + 4 x its width; 0 shut, 1 lit, 2 painted shutter; left or right half of the room], in row 9 the middle colour of the front.
// The baker of the market square is always lit: Yanis stands before it (js/stranded.js). homeBaker(): { x, z, a }, a step in front of the window, looking out (0 = south).
const HOME_LUCK = 91; const HOME_LATE = [9, 8, 4, 5, 5, 3, 3, 6, 4, 6, 4, -99], homeBays = h => Math.min(8, Math.max(1, Math.round(h.w / h.S.bay))); // HOME_LATE: who rather has light at twelve past four (baker, chemist, late grocer, laundrette)
function homeFront(h) { const a = h.V[0], b = h.V[h.V.length - 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l, s = landD(h.x + nx * 1.5, h.z + nz * 1.5) < landD(h.x - nx * 1.5, h.z - nz * 1.5) ? 1 : -1; return [nx * s, nz * s]; } // which way a house looks
function homeAlong(h, s) { for (let i = 0; i + 1 < h.V.length; i++) { const a = h.V[i], b = h.V[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z); if (s <= l || i + 2 === h.V.length) return { x: a.x + (b.x - a.x) * s / l, z: a.z + (b.z - a.z) * s / l, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l }; s -= l; } }
function homeBent(h, b, i, w) { let s = 0; for (let j = 1; j + 1 < h.V.length; j++) { const p = h.V[j - 1], q = h.V[j], o = h.V[j + 1], ax = q.x - p.x, az = q.z - p.z, bx = o.x - q.x, bz = o.z - q.z; s += Math.hypot(ax, az); const c = s / h.w * b; if (c > i + 0.1 && c < i + w - 0.1 && Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) > 0.3) return true; } return false; } // does the wall turn a corner between the windows i and i + w?
function homeCut(m, r) { return m < 1 ? [] : m === 1 ? [1] : m === 2 ? (r < 0.6 ? [2] : [1, 1]) : m === 3 ? (r < 0.5 ? [2, 1] : [1, 2]) : [r < 0.5 ? 2 : 1, ...homeCut(m - (r < 0.5 ? 2 : 1), r * 7.3 % 1)]; } // so many windows, in shops of one or two
function homeDeal(L) {
  const H = EHOME, rows = H.rows = {}, used = new Set(), S = L.filter(h => h.shop && h.front === 'street' && HOME_STREETS.some(s => homeEdge(s, h.x, h.z) < 0)), all = []; let best = 1e9, B = null; H.lit = []; H.baker = null;
  for (const h of S) { const d = Math.hypot(h.x - 390, h.z - 430), f = homeFront(h); if (d < best && homePart(h.x, h.z) === 3 && (390 - h.x) * f[0] + (430 - h.z) * f[1] > d * 0.7) { best = d; B = h; } }
  for (const h of L) if (Math.hypot(h.x - 613, h.z - 402) < 9) h.tint = '#6b5f54'; // the house at the head of the avenue: under the white lamp a pale one was the brightest thing in the picture
  for (const h of S) {
    // the house's own number (0 to 254) is its column in the table; a second house with the same one gets the free number that looks most like it (walls, timber)
    if (used.has(h.seed)) { const old = s => s * 0.618 % 1; let c = -1, d = 9; for (let s = h.seed & 3; s < 255; s += 4) if (!used.has(s) && Math.abs(old(s) - old(h.seed)) < d) { d = Math.abs(old(s) - old(h.seed)); c = s; } if (c < 0) continue; h.seed = c; } used.add(h.seed);
    const b = homeBays(h), f = homeFront(h), r = earthRnd(h.x * 1.7, h.z * 0.9), door = b < 2 || b === 2 && r < 0.5 ? -1 : r < 0.34 ? 0 : r < 0.67 ? b - 1 : 1 + Math.floor(r * 50) % Math.max(1, b - 2), W = door < 0 ? homeCut(b, r) : [...homeCut(door, r * 3.1 % 1), 0, ...homeCut(b - door - 1, r * 5.7 % 1)].flatMap((w, i, L) => (w === 2 && homeBent(h, b, L.slice(0, i).reduce((s, v) => s + (v || 1), 0), 2) ? [1, 1] : [w])); let at = 0; // no board runs round a corner
    rows[h.seed] = { b, h, units: W.map(w => { const q = { i: at, w: w || 1, k: 12, on: 0, half: -1, h, f }; at += q.w; if (!w) return q; const c = homeAlong(h, (q.i + w / 2) / b * h.w); Object.assign(q, c, { k: -1, part: homePart(h.x, h.z), r: earthRnd(c.x, c.z * 3), way: homeStreet(c.x, c.z), cut: homeBent(h, b, q.i, 1) && w < 2 }); if (q.cut) q.k = 11; /* a corner in the middle of a window: nobody has a shop there */ all.push(q); return q; }) };
  }
  // a house of another street with one of the open shops of the small set before it (HBITS, js/homebits.js) gets a column of its own, too, so that no old board looks out above the new one
  for (const h of L) { if (!h.shop || rows[h.seed] && rows[h.seed].h === h) continue; const b = homeBays(h), hid = Array.from({ length: b }, (_, i) => homeHid(h, i, b)); if (!hid.includes(true)) continue; let c = -1, d = 9; for (let s = h.seed & 3; s < 255; s += 4) if (!used.has(s) && Math.abs(s * 0.618 % 1 - h.seed * 0.618 % 1) < d) { d = Math.abs(s * 0.618 % 1 - h.seed * 0.618 % 1); c = s; } if (c < 0) continue; used.add(c); rows[c] = { b, h, hid, units: Array.from({ length: b }, (_, i) => { const q = homeFrontAny(h.seed, i); return { i, w: 1, k: q[0], on: q[2], half: q[3] }; }) }; h.seed = c; }
  for (const h of L) if (h.shop && !(rows[h.seed] && rows[h.seed].h === h) && used.has(h.seed)) { const old = s => s * 0.618 % 1; let c = -1, d = 9; for (let s = h.seed & 3; s < 255; s += 4) if (!used.has(s) && Math.abs(old(s) - old(h.seed)) < d) { d = Math.abs(old(s) - old(h.seed)); c = s; } if (c >= 0) h.seed = c; } // nobody else shows the shops of a house that has its own
  // rows of houses: neighbours along one side of a street, without a gap and without a corner
  const R = []; for (let i = 0; i < all.length; i++) { const q = all[i], o = all[i - 1]; if (!o || o.h.B !== q.h.B || Math.hypot(o.x - q.x, o.z - q.z) > 16 || o.f[0] * q.f[0] + o.f[1] * q.f[1] < 0.7) R.push([]); R[R.length - 1].push(q); q.row = R.length; }
  // the trades: each shop takes the one that disturbs least, until nobody can do better. Where all eleven are too near, the shop is empty (11): shut for good, a board without a word. The baker of the market square stands from the start; the telephone man, the only loud board, once in a street
  const cost = (q, k) => { let s = k === 11 ? 60 : 0; for (const o of all) { if (o === q || o.k !== k || o.cut) continue; const d = Math.hypot(o.x - q.x, o.z - q.z); s += 0.02 + (d < 25.5 ? (k < 11 ? 100 : d < 11.5 ? 90 : 15) : d < 40 ? (40 - d) * 0.1 : 0) + (o.row === q.row ? 6 : 0) + (k === 8 && o.way === q.way ? 300 : 0); } return s; }, first = B && all.find(q => q.h === B); if (first) first.k = 0;
  for (let n = 0; n < 12; n++) { let moved = 0; for (const q of all) { if (q === first || q.cut) continue; let k = q.k, m = k < 0 ? 1e9 : cost(q, k) - 0.01; for (let i = 0; i < 12; i++) { const j = (i + Math.floor(q.r * HOME_LUCK)) % 12, c = cost(q, j); if (c < m) { m = c; k = j; } } if (k !== q.k) { q.k = k; moved++; } } if (!moved) break; }
  for (const q of all) { const twin = q.w < 2 && all.find(o => o.k === q.k && o.row === q.row && o.w < 2 && o.half >= 0); q.half = twin ? 1 - twin.half : q.w < 2 && earthRnd(q.z, q.x) < 0.5 ? 1 : 0; } // a second small shop of a trade in the same row shows the other window of the room
  // twelve past four: at most one shop in three has its light on, never two side by side and never the same room twice near by; the others are shut, and in each row of houses each of the two paintings stands once at most
  let due = 0; if (first) first.on = 1; /* before all others, or a row dealt earlier lights the same room round the corner */ for (const L of R) { due += L.filter(q => !q.cut).length; let n = Math.floor(due / 3); if (L.includes(first)) { due -= 3; n--; } const free = q => !q.on && q.k < 11 && !all.some(o => o.on === 1 && (o.k === q.k && Math.hypot(o.x - q.x, o.z - q.z) < 60 || o.row === q.row && Math.abs(L.indexOf(o) - L.indexOf(q)) < 2));
    for (let i = 0; i < n; i++) { const c = L.filter(free).sort((a, b) => HOME_LATE[b.k] + b.r * 5 - HOME_LATE[a.k] - a.r * 5)[0]; if (!c) break; c.on = 1; due -= 3; } let had = 0; for (const q of L) { const m = q.w > 1 ? 3 : 1 << q.half; if (!q.on && q.r < 0.5 && !(had & m)) { q.on = 2; had |= m; } } }
  if (first) H.baker = { h: B, s: (first.i + first.w / 2) / rows[B.seed].b * B.w }; H.shops = all; for (const q of all) if (q.on === 1) H.lit.push({ x: q.x, z: q.z, dx: q.dx, dz: q.dz, nx: q.f[0], nz: q.f[1], l: q.w * q.h.w / rows[q.h.seed].b / 2 - 0.35, k: q.k, part: q.part, put: false });
}
const HHD = { n: -1, L: [] }, homeHid = (h, i, b) => { if (typeof HBITS === 'undefined') return false; if (HHD.n !== HBITS.length) { HHD.n = HBITS.length; HHD.L = HBITS.filter(q => q[0] === 'front').map(q => [Math.cos(q[3]), Math.sin(q[3]), q]); } const p = homeAlong(h, (i + 0.5) / b * h.w); return HHD.L.some(([c, s, q]) => { const dx = p.x - q[1], dz = p.z - q[2]; return Math.abs(c * dx - s * dz) < q[4] / 2 + h.w / b * 0.42 && Math.abs(s * dx + c * dz) < 1.6; }); }; // does a shop of the small set stand before window i of b of this house?
const homeStreet = (x, z) => { let m = 1e9, n = 0; HOME_STREETS.forEach((s, i) => { const d = homeEdge(s, x, z); if (d < m) { m = d; n = i; } }); return n; }; // which of the named streets a place belongs to
const homeFrontAny = (r, i) => { const a = earthRnd(r * 1.31 + i * 5.7, i * 2.9 + 1), b = earthRnd(i * 3.3 + 2, r * 0.77), k = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 11][Math.floor(a * 11.99)]; return i % 3 === r % 3 ? [12, 4, 0, 0] : [k, 4, k < 11 && b < 0.38 ? 1 : b > 0.68 ? 2 : 0, b * 50 % 1 < 0.5 ? 0 : 1]; }; // a house whose fronts are not dealt: small shops and doors by its number, more than one in three with light
function homeTable(d) { // into the table; called whenever that is filled (earthMoodFill)
  for (let r = 0; r < 256; r++) { const R = (EHOME.rows || {})[r]; if (!R) { let n = 0; const m = [0, 0, 0]; for (let i = 0; i < 8; i++) { const q = homeFrontAny(r, i); d.set(q, (256 * (1 + i) + r) * 4); if (q[2] === 1) { n++; homeLin(HOME_SHOPS[q[0]]).forEach((v, c) => (m[c] += v / 8)); } } d.set([...m.map(v => Math.min(255, Math.round(v * 255))), Math.round(n / 8 * 255)], (256 * 9 + r) * 4); continue; } const mid = [0, 0, 0]; let on = 0; const hid = R.hid || (R.hid = Array.from({ length: R.b }, (_, i) => homeHid(R.h, i, R.b)));
    for (const q of R.units) for (let j = 0; j < q.w; j++) { if (hid[q.i + j]) { d.set([12, 4, 0, 0], (256 * (1 + q.i + j) + r) * 4); continue; } if (q.w > 1 && hid[q.i + 1 - j]) { d.set([11, 4, 0, 0], (256 * (1 + q.i + j) + r) * 4); continue; } /* behind an open shop of the small set only a door without a board, and half a shop is none */ d.set([q.k, j + 4 * q.w, q.on, q.on === 2 ? (q.half + j) % 2 : q.w > 1 ? j : q.half], (256 * (1 + q.i + j) + r) * 4); if (q.on === 1) { on++; homeLin(HOME_SHOPS[q.k]).forEach((v, c) => { mid[c] += v / R.b; }); } } d.set([...mid.map(v => Math.min(255, Math.round(v * 255))), Math.round(on / R.b * 255)], (256 * 9 + r) * 4); }
}
function homeBaker() { const B = EHOME.baker; if (!B) return null; const c = homeAlong(B.h, B.s), [nx, nz] = homeFront(B.h); return { x: c.x + nx * 1.1, z: c.z + nz * 1.1, a: Math.atan2(nx, nz) }; }

// The light of a lit window lies on the pavement before it: one small picture, a point a metre, that only the ground reads (EARTH_LAMPS, js/earthlook.js). A shop's patch is laid down when the street comes home.
function homePatchBuild() {
  const L = EHOME.lit || [], U = EL.u, was = U.uPatch.value; if (L.length && !L.some(q => q.hall)) for (const [x, z, nx, nz, l] of [[390, 446.1, 0, 1, 28], [390, 413.9, 0, -1, 28], [420.1, 430, 1, 0, 14], [359.9, 430, -1, 0, 14]]) L.push({ x, z, dx: Math.abs(nz), dz: Math.abs(nx), nx, nz, l, hall: true, part: 3, put: false }); // out of the arches of the market hall it falls on all four sides (hall: true, no trade k; js/today.js reads the same list for the people)
  if (was) was.dispose(); if (!L.length) { U.uPatch.value = null; U.uPatchB.value.set(0, 0, 1, 0); return; } const x0 = Math.floor(Math.min(...L.map(q => q.x))) - 8, z0 = Math.floor(Math.min(...L.map(q => q.z))) - 8, w = Math.ceil(Math.max(...L.map(q => q.x))) + 8 - x0, h = Math.ceil(Math.max(...L.map(q => q.z))) + 8 - z0;
  const t = U.uPatch.value = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uPatchB.value.set(x0 - 0.5, z0 - 0.5, w, h); EHOME.patch = { a: new Float32Array(w * h * 3), x0, z0, w, h }; for (const q of L) q.put = false; homePatches();
}
function homePatches() { // lays down what has come home since the last time
  const P = EHOME.patch, t = EL.u && EL.u.uPatch.value; if (!P || !t) return; let any = false; for (const q of EHOME.lit) { if (q.put || !homeHas(q.part, q.x, q.z)) continue; q.put = any = true; const C = q.hall ? [0.80, 0.88, 0.80] : homeLin(HOME_SHOPS[q.k]), m = 0.3 * C[0] + 0.59 * C[1] + 0.11 * C[2], c = C.map((v, i) => 2.6 * mix([1.0, 0.80, 0.56][i], v / m, q.hall ? 0.9 : 0.42) * (q.hall ? 0.8 : 1.15)), R = 6 + Math.ceil(q.l);
    for (let z = Math.floor(q.z) - R; z <= q.z + R; z++) for (let x = Math.floor(q.x) - R; x <= q.x + R; x++) { const i = x - P.x0, j = z - P.z0; if (i < 0 || j < 0 || i >= P.w || j >= P.h) continue; const ex = x - q.x, ez = z - q.z, out = ex * q.nx + ez * q.nz, al = Math.max(0, Math.abs(ex * q.dx + ez * q.dz) - q.l); if (out < -1.5) continue; const e = Math.exp(-(al * al) / (0.9 + 0.35 * Math.max(0, out))) * Math.exp(-(((Math.max(out, 0.9) - 0.9) / 1.9) ** 2)); if (e < 0.004) continue; const o = (j * P.w + i) * 3; for (let k = 0; k < 3; k++) { P.a[o + k] += c[k] * e; t.image.data[(j * P.w + i) * 4 + k] = Math.min(255, Math.sqrt(P.a[o + k] / 16) * 255); } } }
  if (any) t.needsUpdate = true;
}

// ---------- When the town is built ----------
const homeDone = id => { const E = earthProg(); return id === 'corner' ? earthStep() !== 'e_ticket' || JOB_IDS.some(j => E.done[j]) : !!E.done[id]; };
function homeInit() { // from earthLookInit, before the first house
  const H = EHOME; Object.assign(H, { world: R.world, run: null, queue: [], mend: null }); H.u = Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 0, 0));
  H.parts = HOME_IDS.map((id, i) => { const [x, z] = EARTH_HOME[id].from, done = homeDone(id); return { id, n: i + 1, x, z, r: done ? 9999 : 0, done }; }); homeWaves(); return H.u;
}
function homeWaves() { for (const q of [...EHOME.parts, EHOME.ours]) EHOME.u[q.n].set(q.x, q.z, q.r, q.r > 0 ? 1 : 0); if (EL.u) EL.u.uYear.value = homeAny(); homePatches(); }
const homeAny = () => 1 + 0.075 * EHOME.parts.filter(q => q.done && q.id !== 'corner').length; // uYear: above a half, the programs of the town know 2026; and with every closed hole a few more windows are lit

// ---------- Lamps ----------
// Called for every lamp whenever the lamps are reckoned (earthLampState, js/earthlook.js) and for a single one while the wave runs: 0 old, 1 dark between the two, 2 white.
function homeLamp(l) {
  if (l.part === undefined) { l.part = homePart(l.x, l.z); l.col0 = l.col; } const q = l.part && homeNo(l.part), run = EHOME.run; let s = 0;
  if (q) s = run && run.n === l.part && l.ht !== undefined ? (run.t < l.ht ? 0 : run.t < l.ht + 0.34 ? 1 : 2) : q.done ? 2 : 0;
  if (l.wash) { l.white = false; l.col = HOME_OLD; l.k = s ? 0 : l.k1; return s; } // the yellow air goes out and nothing comes in its place
  if (l.paper) { l.white = s === 2; l.k = s === 1 ? 0 : 1; l.f = false; l.col = s === 2 ? HOME_LAMP : l.col0; return s; } // a lantern of paper belongs to the worn place; on our side a slim white post stands there
  l.white = s === 2 && !l.k1; if (s) { l.k = s === 2 ? l.k1 || 1 : 0; l.f = false; l.col = s === 2 ? (l.k1 ? HOME_FIXED : HOME_LAMP) : l.col0; } else if (l.b === undefined) l.col = l.col0; else { l.col = HOME_OLD; if (l.part === 1) l.f = true; /* it cannot manage it */ l.k = Math.max(l.k, l.f ? 0.8 : 1); } return s;
}

// Lamps on a building (the station's door, its hall, the garden's gate) change with the street before them; one that has a colour of its own keeps it.
function homeFixed(l) { l.part = Math.abs(l.x - 575) < 52 && Math.abs(l.z - 338) < 39 ? 2 : homePart(l.x, l.z); if (l.part && !l.col) { l.col0 = l.col; l.k1 = l.k; if (!homeLamp(l)) l.k = l.k1; } if (l.k) EL.on.push(l); }

// A worn place glows, so that one finds it: yellow light without a lamp over its open ground (more of it where few lamps stand), in the picture of the lamps, which costs nothing (js/earthlook.js, earthLampState);
// and yellow air over its roofs, one soft patch each, all ten in one call. That is what one sees from the hills and from the clouds; whoever is near sees none of it.
const HWA = { list: null, world: null, air: null };
function homeWash() {
  if (HWA.world === EARTH.plan && HWA.list) return HWA.list; HWA.world = EARTH.plan; const L = HWA.list = [], free = (x, z) => landD(x, z) < -1.6 && earthAt(earthPlan().hole, x, z) > 1.5;
  HOME_IDS.forEach((id, n) => { if (n < 2) return; const S = EARTH_HOME[id].to; for (let x = 20; x < 940; x += 6) for (let z = 20; z < 940; z += 6) { if (homeOff(n, x, z) >= -7 || !S.some(s => homeEdge(s, x, z) < -7) || !free(x, z) || L.some(q => q.n === n && Math.hypot(q.x - x, q.z - z) < 17) || EL.lamps.some(l => !l.paper && Math.hypot(l.x - x, l.z - z) < 12)) continue; L.push({ x, z, n }); } }); return L;
}
function homeAir(root) {
  const p = [], c = [], w = [], ix = []; HOME_IDS.forEach((id, i) => { if (!i) return; let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (const s of EARTH_HOME[id].to) for (const [x, z, r] of s.length === 4 ? [[s[0], s[1], 0], [s[2], s[3], 0]] : Array.from({ length: (s.length - 1) / 2 }, (_, k) => [s[1 + k * 2], s[2 + k * 2], s[0]])) { a = Math.min(a, x - r); b = Math.min(b, z - r); d = Math.max(d, x + r); e = Math.max(e, z + r); }
    const x = (a + d) / 2, z = (b + e) / 2, R0 = Math.hypot(d - a, e - b) / 2 * 0.85; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, earthY(x, z) + 9, z); c.push(u, v); w.push(R0, i + 1); } const q = (p.length / 3) - 4; ix.push(q, q + 1, q + 2, q, q + 2, q + 3); });
  const g = track(new THREE.BufferGeometry()), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', p, 3); A('aC', c, 2); A('aW', w, 2); g.setIndex(ix);
  const m = track(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, defines: { NO_HILL: '' }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uHome: EL.u.uHome, uGlowK: EL.u.uGlowK, uT: EL.u.uT }, vertexShader: `attribute vec2 aC, aW; uniform vec4 uHome[16]; uniform vec3 uGlowK; varying vec3 vC; void main() { vec4 h = uHome[int(aW.y + 0.5)]; vec4 v = viewMatrix * vec4(position, 1.0); float d = length(v.xyz), k = smoothstep(aW.x * 0.9 + 12.0, aW.x * 2.0 + 60.0, d) * clamp(1.0 - h.z * h.w / aW.x, 0.0, 1.0) * uGlowK.x * (1.0 - smoothstep(20.0, 48.0, cameraPosition.y - position.y)); float up = clamp(abs((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).z), 0.0, 1.0); vC = vec3(aC, k);
      if (k < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } v.xy += aC * aW.x * vec2(1.0, mix(0.42, 0.85, up)); gl_Position = projectionMatrix * v; vec4 n = projectionMatrix * vec4(v.xyz * max(0.2, 1.0 - (aW.x * 0.8 + 14.0) / d), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; } /* drawn a little before its houses, or their roofs would cut it */`,
    fragmentShader: 'varying vec3 vC; void main() { float r = dot(vC.xy, vC.xy); if (r > 1.0) discard; float e = exp(-r * 4.2) * (1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.56, 0.15) * e * vC.z * 0.24, 0.0); }' }));
  const o = HWA.air = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.matrixAutoUpdate = false; root.add(o);
}

// ---------- Six seconds ----------
function homeComes(id) { const q = EHOME.parts.find(p => p.id === id); if (!q || q.done || EHOME.queue.includes(id)) return false; if (id !== 'corner' && !EHOME.parts[0].done && !EHOME.queue.includes('corner')) EHOME.queue.push('corner'); EHOME.queue.push(id); return true; }
function homeBegin(id) {
  const H = EHOME, q = H.parts.find(p => p.id === id); if (!q || q.done) return; const E = EARTH_HOME[id], hx = G.player.x / PX, hz = G.player.y / PX; let from = E.from; if (id !== 'corner' && homeInside(E, hx, hz)) from = [hx, hz]; // it begins where you stand, if you stand in it
  const L = [...EL.lamps, ...EL.on.filter(l => l.k1)].filter(l => (l.part === undefined ? (homeLamp(l), l.part) : l.part) === q.n).map(l => [Math.hypot(l.x - from[0], l.z - from[1]), l]).sort((a, b) => a[0] - b[0]); H.T = [0]; H.D = [0.5];
  let far = id === 'corner' ? 14 : 60; for (const s of E.to) for (const [x, z, r] of s.length === 4 ? [[s[0], s[1], 0], [s[2], s[1], 0], [s[0], s[3], 0], [s[2], s[3], 0]] : Array.from({ length: (s.length - 1) / 2 }, (_, i) => [s[1 + i * 2], s[2 + i * 2], s[0]])) far = Math.max(far, Math.hypot(x - from[0], z - from[1]) + r + 6);
  const long = id === 'corner' ? 0.5 : HOME_LONG, when = d => 0.55 + long * Math.min(1, Math.max(0, d) / far) ** 0.62; let last = -1; /* beside you one can follow it from window to window, far away it runs faster and faster */ for (let k = 0; k <= 12; k++) { const d = far * (k / 12) ** 1.8; H.T.push(when(d)); H.D.push(Math.max(d, 0.6 + k * 0.01)); }
  L.forEach(([d, l]) => { l.ht = last = Math.max(when(d) - 0.34, last + 0.07); l.hs = 0; }); // the lamps with it, never two at the same moment
  Object.assign(q, { x: from[0], z: from[1], r: 0.5 }); H.run = { id, n: q.n, x: q.x, z: q.z, t: 0, len: Math.max(H.T[H.T.length - 1], last + 0.7) + 1, r: 0.5, L: L.map(e => e[1]), rang: false }; homeWaves(); homePaintShow(); for (const f of H.on) f('start', H.run);
}
function homeStep(dt) { // once a picture (js/earthlook.js), also while somebody speaks
  const H = EHOME; if (!H.u || H.world !== R.world || !EL.lamps.length) return; homeMendStep(dt);
  if (!H.run) { if (H.queue.length && !G.cine && !G.dialogue && !G.warping && G.running && dawnK() < 0.5) homeBegin(H.queue.shift()); else { homePaintNear(); return; } } const r = H.run, q = r && H.parts[r.n - 1]; if (!r) return;
  r.t += dt; let i = 1; while (i < H.T.length - 1 && r.t > H.T[i]) i++; const k = clamp((r.t - H.T[i - 1]) / Math.max(0.01, H.T[i] - H.T[i - 1]), 0, 1); q.r = r.r = mix(H.D[i - 1], H.D[i], k); homeWaves();
  for (const l of r.L) { const s = homeLamp(l); if (s === l.hs) continue; l.hs = s; homeFlip(l); homeClick(l, s); }
  if (r.t < r.len - 1 && (r.br = (r.br || 0) - dt) <= 0) { r.br = 0.24 + Math.random() * 0.16; homeBrush(r); }
  if (!r.rang && r.t > r.len) { r.rang = true; homeBuzz(r); for (const f of H.on) f('phones', r); } if (r.t < r.len + 1.4) return;
  q.done = true; q.r = 9999; homeWaves(); for (const l of r.L) l.ht = undefined; H.run = null; EARTH.lampsNew = true; homeThings(); homePaintNear(true); for (const f of H.on) f('end', r);
}
// One lamp has changed: its light on the ground is taken away and laid down again, not that of the whole town.
function homeFlip(l) { const i = EL.on.indexOf(l); if (l.k && i < 0) EL.on.push(l); else if (!l.k && i >= 0) EL.on.splice(i, 1); earthGlowOne(l); EL.next = 0; }
function homeClick(l, s) { if (!AUDIO.ctx || !NATURE.out) return; const d = Math.hypot(l.x - R.camera.position.x, l.z - R.camera.position.z), v = 1 / (1 + d * d / 900); if (v < 0.04) return; if (s === 1) hiss(0.05, 0.16 * v, 'bandpass', 1700, 900, 0, 0, 5); else { hiss(0.04, 0.2 * v, 'bandpass', 3200, 2400, 0, 0, 6); voice('sine', 392, 396, 0.9, 0.035 * v, 0.02, 0, 0.05); } }
// A wide brush on a wall, one stroke up and one down: loudest where the paint is just now.
function homeBrush(r) { if (!AUDIO.ctx || !NATURE.out) return; const d = Math.hypot(r.x - R.camera.position.x, r.z - R.camera.position.z) - r.r, v = 1 / (1 + d * d / 500), p = Math.random() * 1.2 - 0.6; if (v < 0.05) return; hiss(0.20, 0.075 * v, 'bandpass', 700, 1900, 0, p, 1.4); hiss(0.17, 0.055 * v, 'bandpass', 1700, 800, 0.17, p, 1.4); }
// Every telephone in the street: the messages of a whole night, all sent at twelve past four.
function homeBuzz(r) { if (!AUDIO.ctx || !NATURE.out) return; const d = Math.hypot(r.x - R.camera.position.x, r.z - R.camera.position.z), v = 1 / (1 + Math.max(0, d - 30) / 30); for (let i = 0; i < 9; i++) { const at = i ? 0.1 + Math.random() * 1.1 : 0, p = i ? Math.random() * 1.6 - 0.8 : 0, f = 148 + Math.random() * 34, k = v * (i ? 0.25 + 0.5 * Math.random() : 1); for (let j = 0; j < 2; j++) { voice('square', f, f * 0.98, 0.26, 0.020 * k, at + j * 0.40, p, 0.015); hiss(0.26, 0.035 * k, 'bandpass', 420, 400, at + j * 0.40, p, 3); } } }
{ const was = jobStart; jobStart = function (id) { was(id); const q = G.planet && G.planet.id === 'earth' && homeSoon(); if (q) for (const f of EHOME.on) f('soon', q); }; }
{ const was = jobDone; jobDone = function (id) { const r = was(id); if (r && G.planet && G.planet.id === 'earth') homeComes(id); return r; }; }

// ---------- The first corner: a lamp that has been dying since twelve past four ----------
// Stand under it and send Zapachou up (X). Whoever walks or drives away sees him do it alone; whoever has come without him sees the lamp make up its mind. Nothing waits for it.
function homeMendStep(dt) {
  const H = EHOME, q = H.parts[0]; if (!q || q.done || H.run || H.queue.length || !G.running || G.cine || G.dialogue || G.warping || dawnK() > 0.5) return; const p = G.player, x = p.x / PX, z = p.y / PX, d = Math.hypot(x - q.x, z - q.z), M = H.mend || (H.mend = { t: 0, x, z, go: 0 }); M.t += dt;
  if (!M.paw && typeof PAWS !== 'undefined') { M.paw = true; PAWS.push({ id: 'shelterlamp', world: R.world, x: q.x * PX, y: q.z * PX, r: 9 * PX, when: () => zapWith() && !G.kart && !q.done && !M.go && !H.run, use: () => { M.go = 0.01; } }); }
  if (!M.go && (Math.hypot(x - M.x, z - M.z) > 25 && d > 12 || d > 34 || M.t > 80)) M.go = 0.01; if (!M.go) return; if (M.go < 0.02 && zapWith() && !G.kart) { BD.lead = { x: (q.x + 0.7) * PX, y: q.z * PX, t: 2.6, z: 'earth' }; }
  M.go += dt; const at = zapWith() && !G.kart ? Math.hypot(BD.x / PX - q.x, BD.y / PX - q.z) : 0; if (at > 2.2 && M.go < 3.2) return; if (!M.up) { M.up = M.go; if (zapWith() && !G.kart) { buddyClip('charge', true); mrrp(1.1); } return; } if (M.go < M.up + 0.5) return;
  sparks(q.x * PX, q.z * PX, '#fff4d8', 16, 4.8, 0, 0, 0.8); if (AUDIO.ctx && NATURE.out) hiss(0.18, 0.3 / (1 + d / 20), 'highpass', 2600, 5200); homeComes('corner');
}

// ---------- Paint on the road ----------
// One mesh of plain shapes a hand above the stone (one call, only near a part that is home); it runs out with the light. Kinds: 0 white, 1 the green of the cycle lane, 2 ribbed slabs for the blind.
const HPA = { mesh: null, root: null };
const HOME_PAINTED = [[30, [[0, 40], [0, 96], [0, 190]], [[0, 24], [0, 120], [0, 230]], [672, 245], [880, 430]], [14, [[0, 12]], [], [806, 414], [829, 384], [868, 340]], [16, [[1, 20], [4, 16]], [[2, 12]], [108, 330], [116, 292], [138, 250], [170, 206], [206, 168], [248, 136], [296, 108], [352, 88]]]; // width, zebras and bicycles [which piece, metres], corners
const homePainted = (x, z) => HOME_STREETS.some(q => homeEdge(q, x, z) < 150) || HOME_PAINTED.some(q => homeEdge([q[0], ...q.slice(3).flat()], x, z) < 90);
function homePaintGeo() {
  const stands = standingPlan(), p = [], u = [], a = [], ix = []; let v = 0, n = 0, kind = 0; const Y = (x, z) => earthY(x, z) + 0.035;
  const quad = (A, B, C, D) => { const mx = (A[0] + C[0]) / 2, mz = (A[1] + C[1]) / 2; if (typeof ntIn === 'function' && ntIn(mx, mz, 0.3)) return; /* the new streets have paint of their own (js/newtown.js) */ const own = homePart(mx, mz), l = Math.hypot(B[0] - A[0], B[1] - A[1]), w = Math.hypot(D[0] - A[0], D[1] - A[1]), m = Math.max(1, Math.ceil(l / 2)), k = Math.max(1, Math.ceil(w / 2)); for (let j = 0; j <= k; j++) for (let i = 0; i <= m; i++) { const s = i / m, t = j / k, x = mix(mix(A[0], B[0], s), mix(D[0], C[0], s), t), z = mix(mix(A[1], B[1], s), mix(D[1], C[1], s), t); p.push(x, Y(x, z), z); u.push(s * l, t * w); a.push(own, kind, w, l); } for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) { const q = v + j * (m + 1) + i; ix.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } v += (m + 1) * (k + 1); };
  const line = (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2; quad([ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz], [ax + nx, az + nz]); }, poly = (P, w) => { for (let i = 0; i + 1 < P.length; i++) line(...P[i], ...P[i + 1], w); };
  const free = (x, z, r = 0.4) => landD(x, z) < -r && earthAt(earthPlan().hole, x, z) > 1.5, word = (w, x, z, c, s, h) => { let at = 0; const S = { T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.36, 0.78, 0.36]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], I: [[0.5, 0, 0.5, 1]], B: [[0, 0, 0, 1], [0, 1, 0.8, 0.92], [0.8, 0.92, 0.8, 0.6], [0.8, 0.6, 0, 0.52], [0.8, 0.5, 1, 0.3], [1, 0.3, 0.8, 0.04], [0.8, 0.04, 0, 0]], U: [[0, 1, 0, 0.2], [0, 0.2, 0.3, 0], [0.3, 0, 0.7, 0], [0.7, 0, 1, 0.2], [1, 0.2, 1, 1]], S: [[1, 0.88, 0.6, 1], [0.6, 1, 0, 0.84], [0, 0.84, 0, 0.62], [0, 0.62, 1, 0.38], [1, 0.38, 1, 0.14], [1, 0.14, 0.4, 0], [0.4, 0, 0, 0.12]] }; const W = h * 0.42, tot = [...w].reduce((q, ch) => q + (ch === 'I' ? 0.5 : 1) * W * 1.35, -W * 0.35);
    for (const ch of w) { const cw = ch === 'I' ? W * 0.5 : W; for (const [a0, b0, a1, b1] of S[ch]) { const f = (i, j) => { const e = at + i * cw - tot / 2, g = j * h - h / 2; return [x + c * e + s * g, z + s * e - c * g]; }; line(...f(a0, b0), ...f(a1, b1), h * 0.085); } at += cw * 1.35; } };
  // the taxi rank: three bays, over the worn yellow one (gareRank, js/earthgare.js, stands at 575, 369)
  n = 1; { const ox = 575, oz = 369, x0 = -4, x1 = 18.6, z0 = 7.4, z1 = 14.4; for (const x of [x0, 3.4, 11.2, x1]) line(ox + x, oz + z0, ox + x, oz + z1, 0.2); line(ox + x0, oz + z0, ox + x1, oz + z0, 0.2); line(ox + x0, oz + z1, ox + x1, oz + z1, 0.2); for (const x of [-0.3, 7.3, 14.9]) word('TAXI', ox + x, oz + 11.2, 1, 0, 2.6); }
  // along the wide streets: a cycle lane on the right, a broken line in the middle, zebras where people cross, and the bus's own word before a shelter
  const run = (part, P, w, o) => { n = part; let s = 0; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, at = (t, q) => [ax + dx * t - dz * q, az + dz * t + dx * q]; const lane = w / 2 - 3.6, ok = []; for (let t = o.from && !i ? o.from : 0.6; t < l - 0.6; t += 2) { const e = Math.min(t + 2, l - 0.6), A = at(t, lane), B = at(e, lane); ok.push(!o.zebra.some(z => z[0] === i && t + 2 > z[1] - 1.5 && t < z[1] + 4.2) && free(...A, 1.6) && free(...B, 1.6) && !stands.some(c => Math.hypot(c.x - A[0], c.z - A[1]) < 2.4 || Math.hypot(c.x - B[0], c.z - B[1]) < 2.4)); } for (let a0 = 0; a0 < ok.length;) { let b0 = a0; while (b0 < ok.length && ok[b0]) b0++; if (b0 - a0 < 5) for (let q = a0; q < b0; q++) ok[q] = false; a0 = b0 + 1; } /* a lane shorter than ten metres is none */ let part0 = -1;
    for (let t = o.from && !i ? o.from : 0.6; t < l - 0.6; t += 2) { const e = Math.min(t + 2, l - 0.6), A = at(t, lane), B = at(e, lane); part0++; if (ok[part0]) { kind = 1; quad(at(t, lane - 0.8), at(e, lane - 0.8), at(e, lane + 0.8), at(t, lane + 0.8)); kind = 0; line(...at(t, lane - 0.95), ...at(e, lane - 0.95), 0.12); } if (Math.floor(s + t) % 6 < 2 && free(...at(t, 0), 1) && !o.zebra.some(z => z[0] === i && t + 2 > z[1] - 1.5 && t < z[1] + 4.2)) { kind = 0; line(...at(t, 0), ...at(e, 0), 0.14); } }
    kind = 0; for (const [k, z0] of o.zebra) if (k === i) { for (let q = -w / 2 + 2.6; q < w / 2 - 2.2; q += 1) { const A = at(z0, q), B = at(z0 + 2.8, q); if (free(...A, 1) && free(...B, 1)) quad(at(z0, q), at(z0 + 2.8, q), at(z0 + 2.8, q + 0.5), at(z0, q + 0.5)); } kind = 2; for (const q of [-w / 2 + 1.5, w / 2 - 2.1]) if (free(...at(z0 + 1.4, q), 0.5)) quad(at(z0, q), at(z0 + 2.8, q), at(z0 + 2.8, q + 0.6), at(z0, q + 0.6)); kind = 0; }
    for (const [k, t] of o.bike || []) if (k === i) { const c = at(t, lane); if (!ok[Math.floor((t - (o.from && !i ? o.from : 0.6)) / 2)]) continue; const ring = (e, f, r) => { const Q = []; for (let a0 = 0; a0 <= 10; a0++) { const b = a0 / 10 * TAU; Q.push(at(t + f + Math.sin(b) * r, lane + e + Math.cos(b) * r)); } poly(Q, 0.07); }; if (free(...c, 1)) { ring(-0.42, 0, 0.30); ring(0.42, 0, 0.30); poly([at(t, lane - 0.42), at(t + 0.42, lane - 0.12), at(t, lane + 0.05), at(t, lane - 0.42)], 0.07); poly([at(t, lane + 0.05), at(t + 0.5, lane + 0.26), at(t, lane + 0.42)], 0.07); poly([at(t + 0.42, lane - 0.12), at(t + 0.5, lane + 0.26)], 0.07); } }
    s += l; } };
  run(3, [[402.3, 398.2], [392, 399.25], [348, 402]], 24, { zebra: [[0, 0.7]], bike: [[1, 22]] }); /* the boulevard before it is new and has paint of its own (js/newtown.js): people cross where the two meet */ run(3, [[516, 402], [484, 432], [446, 470]], 24, { zebra: [[0, 14], [1, 34]], bike: [[1, 10]] });
  for (const [w, zebra, bike, ...P] of HOME_PAINTED) run(0, P, w, { zebra, bike }); // and three wide streets further out: the one below the ball court, the one that crosses it, the shore of the lagoon
  // the market: bays for the vans on its east side, and on the south side, before the bakery, the corners of the stalls that will stand there on Saturday
  n = 3; kind = 0; for (let i = 0; i <= 9; i++) { const z0 = 417 + i * 2.7; if (free(427.4, z0, 0.6)) line(422.2, z0, 427.2, z0, 0.12); } line(422.2, 417, 422.2, 441.3, 0.12);
  for (let i = 0; i < 17; i++) { const x0 = 364 + i * 3.2; for (const [u, e] of [[0, 1], [2.6, -1]]) for (const [z0, f] of [[448.6, 1], [450.8, -1]]) if (free(x0 + u, z0, 0.8)) { line(x0 + u, z0, x0 + u + e * 0.42, z0, 0.09); line(x0 + u, z0, x0 + u, z0 + f * 0.42, 0.09); } }
  for (const [x, z, a0, part] of EARTH_SHELTERS) { n = part; const c = Math.cos(a0), s = Math.sin(a0), P = []; for (let i = 0; i <= 8; i++) { const e = -6 + i * 1.5, f = i % 2 ? 4.3 : 3.1; P.push([x + c * e + s * f, z - s * e + c * f]); } if (P.every(q => free(...q, 0.3))) poly(P, 0.13); }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(ix, 1) : new THREE.Uint16BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
function homePaintMat() {
  const m = earthMat('paint', new THREE.MeshStandardMaterial({ metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), ['attribute vec4 aP; flat varying vec4 vPa; varying vec2 vQ; varying vec3 vWp;\n', ' vPa = aP; vQ = uv; vWp = position;'], 'flat varying vec4 vPa; varying vec2 vQ; varying vec3 vWp;\n', `
      vec4 hq = uHome[int(vPa.x + 0.5)]; float hd = hq.z - distance(vWp.xz, hq.xy); if (hd < 0.0) discard; float kd = vPa.y;
      #ifdef LITE
      gN = vec3(0.0, 1.0, 0.0); gRough = 0.5; gFlood = 0.0; diffuseColor = kd < 0.5 ? vec4(0.32, 0.32, 0.31, 0.66) : kd < 1.5 ? vec4(0.031, 0.064, 0.045, 0.40) : vec4(0.30, 0.285, 0.24, 0.66); /* the weak levels: simple lines */
      #else
      hd += 1.5 * (en2(vWp.xz * 1.1) - 0.5); vec2 aa = fwidth(vQ) + 0.002; float ed = smoothstep(0.0, aa.y, vQ.y) * smoothstep(0.0, aa.y, vPa.z - vQ.y), wear = en2(vWp.xz * 1.3) * 0.34 + en2(vWp.xz * 23.0) * 0.40 + en2(vWp.xz * 71.0) * 0.26, worn = kd > 0.5 && kd < 1.5 ? smoothstep(0.80, 0.55, wear) : smoothstep(0.72, 0.36, wear);
      vec3 pc = kd < 0.5 ? vec3(0.40, 0.40, 0.385) : kd < 1.5 ? vec3(0.036, 0.074, 0.052) : vec3(0.42, 0.40, 0.34); gN = vec3(0.0, 1.0, 0.0); if (kd > 1.5) { vec2 rb = fract(vQ * vec2(5.0, 5.0)) - 0.5; float dt = smoothstep(0.32, 0.22, length(rb)) * smoothstep(0.5, 0.2, max(aa.x, aa.y) * 5.0); pc *= 0.62 + 0.75 * dt; gN = normalize(vec3(rb.x * dt, 1.0, rb.y * dt)); }
      diffuseColor.rgb = pc * (0.75 + 0.35 * wear); diffuseColor.a = ed * worn * (kd > 0.5 && kd < 1.5 ? 0.55 : 0.84) * smoothstep(0.0, 0.8, hd); gRough = mix(0.55, 0.20, uWet); gFlood = 0.0;
      #endif`);
  return m;
}
function homePaintDue() { const r = HPA.root; HPA.root = null; if (r && G.planet.id === 'earth') homePaintBuild(r); } // where the streets are free is measured only when somebody has time for it: behind the cover (js/ready.js, when something is home already), in the dark of the arrival (js/earthwake.js), or whoever needs the paint first
function homePaintBuild(root) { HPA.mesh = null; const g = homePaintGeo(), m = HPA.mesh = new THREE.Mesh(g, homePaintMat()); m.renderOrder = 2; m.frustumCulled = false; root.add(m); homePaintShow(); }
function homePaintShow() { if (HPA.mesh) HPA.mesh.visible = true; }
let homePaintT = 0; function homePaintNear(now) { if (HPA.root) homePaintDue(); if (!HPA.mesh || !now && (homePaintT = (homePaintT + 1) % 20)) return; const c = R.camera.position; HPA.mesh.visible = homePainted(c.x, c.z); }

// ---------- Shelters, and the things of the street ----------
// [x, z, the way it looks (0 = south), part]. They stand there before as well, with a dark screen: nothing solid appears around anybody.
const EARTH_SHELTERS = [[557, 409, 2.7], [443, 460, 0.8], [424, 405.6, 3.1416]].map(q => [...q, homePart(q[0], q[1])]);
const HOME_THINGS = ['shelter', 'bike_rack', 'bin', 'post'], HOME_SWAP = { bin: 'today_bin', bicycle: 'today_bike_rack', bollard: 'today_post' }, HOME_GONE = { awning: 1, crate: 1, plates: 1, chairs_stacked: 1 }; // what stands in the same place in 2026, and what does not
// A standing screen of the town, 2.5 m high, lit on both sides: the hour and the day, or the weather. It says "today" from thirty metres.
const homeMarkAt = (x, y, w, h) => { const { w: W, h: H } = HOME_MARK, a = x / W, b = (x + w) / W, c = 1 - (y + h) / H, d = 1 - y / H; return [[a, c], [b, c], [b, d], [a, d]]; }; // a piece of the picture of the screens, as the corners of a wall want it
function homeTotem() {
  const M = earthPen(), D = [30, 34, 40], K = [9, 0, 0, 0], O = [[0, 0], [1, 0], [1, 1], [0, 1]], box = (x, y0, y1, z) => { for (const [a, b] of [[[-x, z], [x, z]], [[x, z], [x, -z]], [[x, -z], [-x, -z]], [[-x, -z], [-x, z]]]) earthQuad(M, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], ...O, D, K); earthQuad(M, [-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z], ...O, D, K); };
  box(0.50, 0, 0.16, 0.16); box(0.56, 0.16, 2.52, 0.075); const x = 0.49, a = 0.72, b = 2.40, z = 0.082; earthQuad(M, [-x, a, z], [x, a, z], [x, b, z], [-x, b, z], ...homeMarkAt(0, 180, 300, 512), [255, 255, 255], [6, 8, 0, 0]); earthQuad(M, [x, a, -z], [-x, a, -z], [-x, b, -z], [x, b, -z], ...homeMarkAt(320, 180, 300, 512), [255, 255, 255], [6, 8, 0, 0]);
  return { p: new Float32Array(M.p), n: new Int8Array(M.n), c: new Uint8Array(M.c), k: new Uint8Array(M.k), i: M.i, u: new Float32Array(M.u), v: M.v };
}
// Signs of today where our side meets a worn place: up to three standing screens and three stands of bicycles round each, a few steps outside the edge. They stand on ground that is ours from the start, and that is always ours.
function homeSigns(L) {
  const near = (M, x, z, r, sign = 0) => M.some(q => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r && (!sign || q.sign === sign) && Math.hypot(q.x - x, q.z - z) < r), low = L.filter(q => q.name !== 'awning'), signs = L.filter(q => q.sign); let made = 0;
  HOME_IDS.forEach((id, i) => { if (i < 2) return; const n = [0, 0], P = homeOutline(EARTH_HOME[id].to).flatMap(r => r.filter((q, k) => k % 3 === 1)); for (const o of [6, 9, 12, 4, 16]) for (const [x, z, nx, nz] of P) for (const k of n[0] <= n[1] ? [0, 1] : [1, 0]) { if (n[k] > 2) continue; const wide = landD(x + nx * o, z + nz * o) < -3.2, f = earthFoot(x + nx * o, z + nz * o, k ? 0.36 : wide ? 1.5 : 0.75); if (!f || homeHole(f[0], f[1]).d < 3.2 || homePart(f[0], f[1]) !== HOME_OURS || typeof ntIn === 'function' && ntIn(f[0], f[1], 1)) continue;
    if (near(signs, f[0], f[1], 24, k + 1) || near(signs, f[0], f[1], 7) || near(low, f[0], f[1], k ? 1.4 : 1.0) || EL.lamps.some(l => Math.hypot(l.x - f[0], l.z - f[1]) < 1.2)) continue; const q = earthThing(k ? 'bicycle' : 'today_totem', f[0], earthY(f[0], f[1]), f[1], f[2] + Math.PI / 2); q.sign = k + 1; L.push(q); low.push(q); signs.push(q); n[k]++; made++; } }); return made;
}
{ const was = earthThingList; earthThingList = function () { const had = ETG.list, L = was(); if (!had && typeof homeOutline === 'function') homeSigns(L); return L; }; }
// Asked by earthThingJob (js/earththings.js) for each thing within reach: the name of what stands there now, or null.
function homeThing(q) { if (q.part === undefined) q.part = homePart(q.x, q.z); if (!q.part || !homeHas(q.part, q.x, q.z)) return q.sign ? null : q.name; if (HOME_GONE[q.name]) return null; if (earthLite() && HOME_SWAP[q.name] && !q.sign) return null; return HOME_SWAP[q.name] || q.name; }
function homeThings() { const c = R.camera.position; if (typeof ETG !== 'undefined' && ETG.list) { ETG.at = [c.x, c.z]; ETG.job = earthThingJob(c.x, c.z); } } // made again in portions
function homeThingForm(name) { // 'today_...': the artist's (assets/earthtoday.js)
  const id = name.slice(6); if (id === 'totem') return homeTotem(); const l = HOME_THINGS.indexOf(id), g = earthForm('earth_today', l, EARTH_FK); if (g) R.disposables.pop(); const M = earthPen();
  if (!g) return null; const A = g.attributes, n = A.position.count; for (let i = 0; i < n; i++) { for (let d = 0; d < 3; d++) { M.p.push(A.position.array[i * 3 + d]); M.n.push(A.normal.array[i * 3 + d]); } M.u.push(0, 0); for (let d = 0; d < 4; d++) { M.c.push(A.color.array[i * 4 + d]); M.k.push(A.aK.array[i * 4 + d]); } } M.i.push(...g.index.array); M.v = n;
  if (id === 'shelter') { // nobody sees the glass (it would be a drawing of its own), so its white marks hung in the air beside people's heads: they are dim now and sit on a thin dark rail across each pane
    for (let i = 0; i < n; i++) if (M.c[i * 4] === 188 && M.c[i * 4 + 1] === 194) for (let d = 0; d < 3; d++) M.c[i * 4 + d] = [116, 120, 124][d];
    const rail = (x0, z0, x1, z1) => earthQuad(M, [x0, 1.035, z0], [x1, 1.035, z1], [x1, 1.072, z1], [x0, 1.072, z0], [0, 0], [1, 0], [1, 1], [0, 1], [50, 53, 57], [9, 0, 0, 0]); rail(-1.95, -0.67, 1.95, -0.67); rail(1.95, -0.682, -1.95, -0.682); rail(-1.976, 0.56, -1.976, -0.65); rail(-1.988, -0.65, -1.988, 0.56);
    const w = 1.75, h = 0.31, y = 2.82, z = 0.812; earthQuad(M, [-w, y - h, z], [w, y - h, z], [w, y + h, z], [-w, y + h, z], ...homeMarkAt(0, 0, HOME_MARK.w, HOME_MARK.row), [255, 255, 255], [6, 8, 0, 0]); }
  return { p: new Float32Array(M.p), n: new Int8Array(M.n), c: new Uint8Array(M.c), k: new Uint8Array(M.k), i: M.i, u: new Float32Array(M.u), v: M.v };
}
// The screen over a shelter: our own letters on black. The day is on it from the moment its street is home (design 2.9).
const HOME_MARK = { w: 1024, h: 692, row: 180 }; // the picture of all screens: above, 180 points high, the board of a shelter; below it the two pictures of a standing screen, 300 x 512 each
function homeScreen() { if (!EHOME.mark) { const c = document.createElement('canvas'); c.width = HOME_MARK.w; c.height = HOME_MARK.h; EHOME.mark = new THREE.CanvasTexture(c); EHOME.mark.encoding = THREE.sRGBEncoding; EHOME.mark.anisotropy = 8; } homeScreenDraw(); return EHOME.mark; }
function homeScreenDraw() { // the weak levels draw fewer points: there the day alone fills the whole board, in capitals
  const T = EHOME.mark, few = earthLite(), g = T.image.getContext('2d'), say = few ? 'TUE 3 MARCH 2026' : 'Tuesday 3 March 2026'; if (T.few === few) return; T.few = few; g.fillStyle = '#05070a'; g.fillRect(0, 0, 1024, 180); g.textBaseline = 'alphabetic'; let s = 190; do { g.font = `600 ${s}px "Barlow Condensed", sans-serif`; s -= 2; } while (g.measureText(say).width > 984); g.fillStyle = '#fff6e2'; g.textAlign = 'center'; g.fillText(say, 512, few ? 90 + s * 0.35 : 98);
  if (!few) { g.font = '600 62px "Barlow Condensed", sans-serif'; g.textAlign = 'left'; g.fillStyle = '#ffb02e'; g.fillText('04:12', 24, 164); g.textAlign = 'right'; g.fillText('next bus: --', 1000, 164); }
  const big = (s, x, y, h, col, w = 276) => { g.fillStyle = col; g.textAlign = 'center'; do { g.font = `600 ${h}px "Barlow Condensed", sans-serif`; h -= 2; } while (g.measureText(s).width > w); g.fillText(s, x, y); };
  g.fillStyle = '#d6e6f2'; g.fillRect(0, 180, 300, 512); g.fillStyle = '#1b4fae'; g.fillRect(0, 180, 300, 74); big('MogeLi', 150, 236, 60, '#ffffff'); big('04:12', 150, 390, 150, '#10294f'); big('Tuesday', 150, 474, 72, '#1b4fae'); big('3 March', 150, 546, 72, '#1b4fae'); big('2026', 150, 672, 142, '#10294f');
  g.fillStyle = '#1d56b8'; g.fillRect(320, 180, 300, 512); big('9\u00b0', 482, 400, 230, '#ffffff'); big('rain', 470, 482, 92, '#ffffff'); g.strokeStyle = '#d6e6f2'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = 356 + (i % 5) * 58 - (i > 4 ? -29 : 0), y = i > 4 ? 612 : 540; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 14, y + 44); g.stroke(); } T.needsUpdate = true;
}
// The lamp of today: a straight slim post, a flat head, light only from its underside. The light stands where that of the old lamp stood.
function homeLampHead() {
  const g = earthForm('earth_today', 4, EARTH_FK); if (!g) return []; R.disposables.pop(); const A = g.attributes, n = A.position.count, c = new Float32Array(n * 3), w = new Float32Array(n), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const lit = A.aK.array[i * 4] === 6; w[i] = lit ? 1.15 : 0; for (let d = 0; d < 3; d++) { c[i * 3 + d] = lit ? 0.9 : (A.color.array[i * 4 + d] / 255) ** 2; N[i * 3 + d] = A.normal.array[i * 3 + d] / 127; } }
  const B = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.deleteAttribute('aK'); B('color', c, 3); B('normal', N, 3); B('aGlow', w, 1); B('aHead', new Float32Array(n).fill(2), 1); return [g];
}
const HOME_SHOPS = ['#c6975a', '#95a398', '#64799c', '#4f7c7c', '#557a60', '#96707c', '#8aabac', '#b39a86', '#6a6a90', '#8a9060', '#9c5a44', '#4a5a5c'], HOME_BOARDS = ['#5b3b1f', '#17412e', '#1b2f5d', '#5b1a22', '#17412e', '#442240', '#1b2f5d', '#e4ddc2', '#34208d', '#e7dbc2', '#5a1b22', '#7d858a']; // the middle colour of each room, and the painted boards: quiet ones, only the telephone man is loud
const homeLin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); }, homeRGB = h => `vec3(${homeLin(h).map(v => v.toFixed(3)).join()})`;
// The middle colour of a shop, for walls that read no picture: quiet, and one of them strong in each part; part -1: goods on a shelf. HB: the boards. homeDoor: a house door.
const homeGlass = h => { const c = homeLin(h), l = c[0] * 0.30 + c[1] * 0.55 + c[2] * 0.15, q = c.map(v => Math.min((l + (v - l) * 0.6) / Math.max(l, 0.05), 1.7)), m = Math.max(...q); return q.map((v, i) => 0.31 * [1.0, 0.94, 0.86][i] * (0.12 + 0.88 * (v / m) ** 1.6)); }; // the light of a whole pane on the weak levels
const homeTints = () => new Float32Array([...[...HOME_SHOPS, ...HOME_BOARDS].flatMap(homeLin), ...HOME_SHOPS.flatMap(homeGlass)]); // twelve shops, twelve boards; a table that stands in the program itself is laid out anew for every point of the picture by some drivers
const homeTintGLSL = () => `uniform vec3 uTint[36];\n vec3 homeDoor(float s) { float k = fract(s * 0.377); return k < 0.3 ? vec3(0.018, 0.040, 0.030) : k < 0.55 ? vec3(0.055, 0.014, 0.016) : k < 0.8 ? vec3(0.016, 0.028, 0.060) : vec3(0.070, 0.042, 0.022); }\n vec3 homeTint(float k, float part) { vec3 c = uTint[int(k + 0.5)]; float l = dot(c, vec3(0.30, 0.55, 0.15)); return min(mix(vec3(l), c, part < 0.0 ? 0.45 : abs(k - mod(part * 7.0 + 6.0, 12.0)) < 0.5 ? 0.85 : 0.5) / max(l, 0.05), vec3(1.7)); }\n`;
// And the windows of flats at twelve past four: lamps the colour of peaches and cream (never the deep yellow of a worn place), painted rooms in coral, sea green and lilac, a cool kitchen, a screen behind a curtain. q any number of the window.
const homeGLSL = () => `vec3 homeFlat(float q, float t) { float k = fract(q * 97.0); return k < 0.24 ? vec3(1.0, 0.72, 0.52) : k < 0.44 ? vec3(1.0, 0.84, 0.68) : k < 0.56 ? vec3(1.0, 0.47, 0.40) : k < 0.66 ? vec3(0.36, 0.90, 0.80) : k < 0.76 ? vec3(0.70, 0.54, 1.0) : k < 0.87 ? vec3(0.84, 0.92, 1.0) : vec3(0.26, 0.45, 1.0) * (0.55 + 0.45 * fract(sin(floor(t * 2.6 + k * 40.0) * 12.9898) * 43758.5453)); }\n` + homeTintGLSL();
// The market hall at twelve past four in 2026: tubes of white light under the iron, the first crates on the tables, some still under their sheets, striped cloth over them; and a line of light under the porcelain that washes the brick.
// b, f, c: place in the row of arches, in one arch, its number; the street lies at a third of the height. Only the great buildings read this (js/earthlook.js, arches).
const homeMarketGLSL = `
  vec3 marketHall(vec2 b, vec2 f, vec2 c, float ph, float gl, float storey, vec3 p, vec3 N, vec3 T, vec3 wall) {
    vec3 wash = wall * vec3(1.0, 0.93, 0.82) * 0.62 * exp(-max(0.94 - f.y, 0.0) * 9.0) * (1.0 - gl); if (gl < 0.002) return wash;
    #ifdef LITE
    { vec2 il = c + floor(N.xz * 3.0 + 0.5) * 17.0; float al = eh2(il + 3.1); return al < 0.20 ? vec3(0.0) : vec3(0.80, 0.90, 0.80) * gl * (storey > 1.5 ? 0.16 : al < 0.36 ? 0.03 : f.y < 0.42 ? 0.05 : 0.17 + 0.55 * step(abs(f.y - 0.80), 0.012)); } /* the weak levels: an arch is dark, dim or lit, a tube under the iron, the tables a dark band */
    #endif
    /* the brick between the arches sees nothing of what lies behind them */ vec2 id = c + floor(N.xz * 3.0 + 0.5) * 17.0; float a = eh2(id + 3.1), e = eh2(id + 8.7), d = eh2(id + 21.3);
    if (storey > 1.5) return vec3(0.74, 0.86, 0.80) * gl * (0.28 - 0.14 * f.y) * (0.35 + 1.0 * a) + wash * 0.4;
    vec3 vd = normalize(p - cameraPosition); vec2 pr = vec2(dot(vd, T), vd.y) / max(-dot(vd, N), 0.18), q = vec2(b.x * 4.3, f.y * 9.0 - 3.0), w = q + pr * 4.0, s = q + pr * (1.5 + 1.4 * d); float fw = fwidth(q.y) + 0.01, far = w.y - 0.3 * e;
    float lit = a < 0.20 ? 0.0 : a < 0.36 ? 0.12 : 0.65 + 0.45 * e; /* one arch in five is dark, one in six has light far at the back only */
    vec3 o = vec3(0.80, 0.90, 0.80) * ((0.085 + 0.12 * exp(-abs(far - 4.4) * 0.6)) * (0.75 + 0.5 * en2(w * vec2(0.9, 1.7))) + 0.85 * smoothstep(0.08 + fw, 0.05, abs(far - 4.7)) * step(0.14 + 0.3 * d, fract(w.x / (2.0 + e)))) * lit;
    if (a >= 0.20 && a < 0.36) { vec2 k = q + pr * 11.0; o += vec3(0.62, 0.58, 0.44) * 0.30 * exp(-dot(k - vec2(floor(k.x / 9.0) * 9.0 + 4.5, 2.6), k - vec2(floor(k.x / 9.0) * 9.0 + 4.5, 2.6)) * 0.16); }
    float sh = s.x + 9.0 * e, len = 2.3 + 1.3 * d, n = floor(sh / len) + 40.0 * e, sx = fract(sh / len) * len, in1 = step(0.12, sx) * step(sx, len - 0.12), hi = 0.70 + 0.18 * d, top = hi + 0.25 * floor(1.0 + 2.6 * eh2(vec2(n, 6.0))); vec3 L = vec3(0.10 + 0.90 * lit);
    if (s.y < top && in1 > 0.5) { if (s.y < hi) o = vec3(0.060, 0.053, 0.045) * L; else if (eh2(vec2(n, 4.0)) < 0.42) o = (eh2(vec2(n, 9.0)) < 0.5 ? vec3(0.045, 0.075, 0.115) : vec3(0.070, 0.085, 0.062)) * (0.5 + 0.8 * en2(s * 3.0)) * step(s.y, hi + 0.16 + 0.22 * en2(vec2(sx * 2.0, n))) * L; else {
      vec2 g0 = vec2(sx / 0.55, (s.y - hi) / 0.25); float k = eh2(floor(g0) + vec2(17.0 + n, 5.0)), full = eh2(floor(g0) + vec2(3.0, n)); vec3 g = k < 0.14 ? vec3(0.150, 0.048, 0.034) : k < 0.27 ? vec3(0.170, 0.095, 0.042) : k < 0.36 ? vec3(0.165, 0.135, 0.062) : k < 0.62 ? vec3(0.062, 0.092, 0.042) : k < 0.70 ? vec3(0.055, 0.036, 0.056) : vec3(0.130, 0.116, 0.090);
      vec2 cr = abs(fract(g0) - 0.5); if (full < 0.28) g = vec3(0.050, 0.042, 0.032); o = g * (0.35 + 0.95 * en2(s * 13.0)) * (1.0 - 0.75 * step(0.42, max(cr.x, cr.y)) * smoothstep(0.08, 0.02, fw)) * L; } }
    else if (d > 0.45 && s.y > 2.15 + 0.35 * e && s.y < 2.55 + 0.45 * e - 0.10 * abs(sin(sx * 5.0)) && in1 > 0.5) o = mix(vec3(0.105, 0.100, 0.086), eh2(vec2(n, 2.0)) < 0.5 ? vec3(0.030, 0.055, 0.042) : vec3(0.070, 0.030, 0.030), smoothstep(0.5 - fw * 2.6, 0.5 + fw * 2.6, abs(fract(sx * 2.2) * 2.0 - 1.0))) * (0.55 + 0.6 * en2(vec2(sx * 5.0, n))) * L;
    if (e > 0.72) { float y0 = 0.4 + 3.6 * fract(e * 13.7); if (q.y > y0) o = vec3(0.050, 0.052, 0.050) * (0.55 + 0.6 * mix(0.5, fract(q.y * 7.0), smoothstep(0.06, 0.02, fw))) * step(y0 + 0.09, q.y); } /* a shutter that is still half way down */
    return o * gl * (0.85 + 0.3 * ph) + wash;
  }`;
// Twelve rooms, each two windows wide (1024 x 384), two in a row, and under them the boards (512 x 128), four in a row: 2048 x 2688, half of it on Balanced; Fast and Light read only the boards (homeBoards).
function homeShops(old) {
  if (typeof document === 'undefined') return null; if (earthLite()) return homeBoards(old); const W = GFX.quality === 'high' ? 2048 : 1024, H = W * 21 / 16, k = W / 2048; if (old && !old.few && old.image.width === W) return old;
  const c = document.createElement('canvas'), g = (c.width = W, c.height = H, c.getContext('2d')), t = new THREE.CanvasTexture(c); g.scale(k, k); g.fillRect(0, 0, 2048, 2688); HOME_SHOPS.forEach((h, i) => { g.fillStyle = h; g.fillRect(i % 2 * 1024, (i >> 1) * 384, 1024, 384); g.fillStyle = HOME_BOARDS[i]; g.fillRect(i % 4 * 512, 2304 + (i >> 2) * 128, 512, 128); });
  t.encoding = THREE.sRGBEncoding; t.anisotropy = GFX.quality === 'high' ? 8 : 4; t.minFilter = THREE.LinearMipmapLinearFilter; imageFromAsset('earth_shops').then(im => { if (!im) return; g.drawImage(im, 0, 0, 2048, 2688); g.fillStyle = HOME_BOARDS[11]; g.fillRect(1536, 2560, 512, 128); homeMoon(g, 1281, 138, 73, '#e6e8e2', '#165c37'); homeMoon(g, 1793, 74, 40, '#e6e8e2', '#256a44'); homeMoon(g, 607, 2367, 39, '#5fe0a0', '#17412e'); t.needsUpdate = true; t.read = true; }); return t;
}
// The chemist of the night has a moon for a sign, not the cross, which belongs to a guild: it is painted over the three crosses of the picture. x, y, r in points of the picture, the colour of the moon and of the ground it lies on
function homeMoon(g, x, y, r, col, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x + r * 0.42, y - r * 0.20, r * 0.76, 0, 7); g.fill(); }
function homeBoards(old) { if (old && old.few) return old; // Fast and Light read the twelve boards alone, four in a row, a quarter as many points: the words can be read from near
  const c = document.createElement('canvas'), g = (c.width = 1024, c.height = 192, c.getContext('2d')), t = new THREE.CanvasTexture(c); t.few = true; HOME_BOARDS.forEach((h, i) => { g.fillStyle = h; g.fillRect(i % 4 * 256, (i >> 2) * 64, 256, 64); }); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearMipmapLinearFilter; imageFromAsset('earth_shops').then(im => { if (!im) return; g.imageSmoothingQuality = 'high'; { const k = im.width / 2048; g.drawImage(im, 0, 2304 * k, im.width, 384 * k, 0, 0, 1024, 192); } g.fillStyle = HOME_BOARDS[11]; g.fillRect(768, 128, 256, 64); homeMoon(g, 303.5, 31.5, 19.5, '#5fe0a0', '#17412e'); t.needsUpdate = true; }); return t;
}
function homeLevel() { const u = EL.u.uShop, was = u.value, t = homeShops(was); if (t !== was) { u.value = t; if (was) was.dispose(); } homeScreenDraw(); homeThings(); } // the level has changed
