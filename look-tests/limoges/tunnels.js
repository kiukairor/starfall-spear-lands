// A race on foot through the old tunnels under Limoges, up into the gardens and past the station, to the door of the clock tower.
// A place of its own (menu "Places"), not in the order of the story. The station, its gardens and its people are station.js, unchanged: this file only adds what lies under the ground, the stairs up, and the race.
// The tunnels are a list of straight pieces (SEG). The same list draws the vaults, holds the runners between the walls and gives the height of the floor.
import * as T from './lib/three.module.min.js';
import station from './station.js';
import { V, clamp, mix, smooth, noise, rng, Build, canvas, pic } from './kit.js';
import { kids } from './cour.js';
import { Skills } from './kase.js';

const Y = -7, YD = -4.2, ZONE = 46.5, TOWER = { x: -25.6, z: -31.2 }, SUNK = 10, ENV = .60;
const SEG = [];
// from a to b, half width, height of the wall, height of the curve above it, floor at a and at b. flat: level ends of a stair. open 1: no vault (the stairs up). open 2: nothing is drawn (the square above)
const seg = (name, ax, az, bx, bz, w, hw, hr, ya = Y, yb = ya, o = {}) => { const L = Math.hypot(bx - ax, bz - az), s = { i: SEG.length, name, ax, az, bx, bz, w, hw, hr, ya, yb, L, tx: (bx - ax) / L, tz: (bz - az) / L, rock: 0, ...o }; SEG.push(s); return s; };
seg('door', -44, 139.2, -44, 135.6, 1.25, 1.75, .45, YD);
seg('steps', -44, 136.4, -44, 126.0, 1.15, 1.5, .6, YD, Y, { flat: [.8, .8] });
seg('bay1', -44, 127, -44, 120, 2.6, 1.5, 1.7);
seg('bay2', -44, 120.4, -44, 114, 2.25, 1.4, 1.5);
seg('bay3', -44, 114.4, -44, 108.6, 1.9, 1.3, 1.3);
seg('long', -44.6, 110.3, -12, 110.3, 1.1, 1.45, .65, Y, Y, { rock: 1 });
seg('hall', -12.6, 110.3, 0, 110.3, 4.2, 1.9, 2.3);
seg('hole1', -6, 107, -6, 99, .75, 1.45, .4, Y, Y, { rock: 1 });
seg('hole2', -6.3, 99.4, 0, 96, .75, 1.45, .4, Y, Y, { rock: 1 });
seg('hole3', 0, 96.4, 0, 90.3, .75, 1.45, .4, Y, Y, { rock: 1 });
seg('wide1', -.6, 110.3, 9.55, 110.3, 1.7, 1.6, 1.1);
seg('wide2', 8, 111.85, 8, 84.45, 1.7, 1.6, 1.1);
seg('wide3', 9.55, 86, 5.4, 86, 1.7, 1.6, 1.1);
seg('well', 2, 91, 2, 81, 4, 1.8, 2.2);
seg('pit', 2, 81.6, 2, 69.4, 1.6, 1.5, 1.0, Y, Y, { rock: 1 });
seg('last', -2.5, 67.2, 6.5, 67.2, 2.9, 1.7, 1.9);
seg('mouth', 2, 65.2, 2, 63.4, 2, 1.6, 1.0);
seg('stairs', 2, 63.8, 2, 51, 2, 0, 0, Y, 0, { flat: [0, 1], open: 1 });
seg('apron', 2, 52.5, 2, 45, 3, 0, 0, 0, 0, { open: 2 });
// what stands in the way down there: [x, z, radius]
const PILLARS = [[-9.3, 108.4], [-9.3, 112.2], [-3.3, 108.4], [-3.3, 112.2]], WELL = [2.6, 87, .8], PIT = [3.0, 76, .6], ROUND = [...PILLARS.map(p => [...p, .36]), WELL, PIT];
// lamps: x, z, height above the floor, colour, strength. Most of them stand at the foot of a wall and shine upwards, as in the real passages
const WARM = [1, .56, .24], BULB = [1, .68, .38], CYAN = [.25, 1, .85], DIM = .52;
const LAMPS = [[-44.95, 137.2, 1.9, BULB, 16], [-46.3, 123.6, .1, WARM, 20], [-41.7, 123.6, .1, WARM, 20], [-45.95, 117.2, .1, WARM, 16], [-42.4, 111.4, .1, WARM, 14], [-36, 109.5, .1, WARM, 12], [-27, 111.1, .1, WARM, 12], [-19, 109.5, .1, WARM, 12],
  [-11.6, 106.7, .1, WARM, 22], [-1, 113.9, .1, WARM, 22], [-6.3, 110.3, 3.3, BULB, 60], [-5.5, 102.5, .1, WARM, 9], [.45, 93.4, .1, WARM, 9], [4, 111.6, .1, WARM, 16], [9.3, 103, .1, WARM, 16], [6.7, 94, .1, WARM, 16],
  [-1.5, 89.9, .1, WARM, 22], [5.5, 82, .1, WARM, 22], [.6, 84.6, 3.3, BULB, 46], [2, 67.2, 3.0, BULB, 46], [3.9, 84.4, .02, CYAN, 7], [PIT[0], PIT[1], -.25, CYAN, 6], [.75, 72.4, .1, WARM, 13], [-1.9, 69.6, .1, WARM, 20], [5.9, 65, .1, WARM, 20]];

const loc = (s, x, z) => { const dx = x - s.ax, dz = z - s.az; return [dx * s.tx + dz * s.tz, dx * s.tz - dz * s.tx]; };
const pos = (s, a, l) => [s.ax + s.tx * a + s.tz * l, s.az + s.tz * a - s.tx * l];
const fy = (s, a) => { const [f0, f1] = s.flat || [0, 0]; return mix(s.ya, s.yb, clamp((a - f0) / Math.max(.01, s.L - f0 - f1))); };
const roof = (s, l) => s.open ? 60 : s.hw + s.hr * Math.sqrt(Math.max(0, 1 - (l / s.w) ** 2));
// the piece one stands in (the highest floor counts, for a stair that ends in a room), or the nearest one
const piece = (x, z) => { let in_ = null, h = -1e9, near = null, nd = 1e9; for (const s of SEG) { const [a, l] = loc(s, x, z), d = Math.hypot(Math.max(0, -a, a - s.L), Math.max(0, Math.abs(l) - s.w)); if (d < .02) { const f = fy(s, a); if (f > h) { h = f; in_ = s; } } else if (d < nd) { nd = d; near = s; } } return in_ || near; };
export const height = (x, z) => { if (z < 51) return 0; const s = piece(x, z); return fy(s, loc(s, x, z)[0]); };
// keep somebody between the walls: inside one piece everything is well; outside all of them, back to the nearest
function hold(p, r = .28) { let best = null, bd = 1e9; for (const s of SEG) { const [a, l] = loc(s, p.x, p.z), ca = clamp(a, 0, s.L), cl = clamp(l, r - s.w, s.w - r), d = Math.hypot(a - ca, l - cl); if (d < 1e-6) { best = null; break; } if (d < bd) { bd = d; best = [s, ca, cl]; } } if (best) [p.x, p.z] = pos(...best);
  for (const [a, b, q] of ROUND) { const d = Math.hypot(p.x - a, p.z - b), R = q + r - .04; if (d < R && d > 1e-4) { p.x = a + (p.x - a) / d * R; p.z = b + (p.z - b) / d * R; } } }
const inside = (s, x, y, z, m) => { const [a, l] = loc(s, x, z); if (a < m || a > s.L - m || Math.abs(l) > s.w - m) return false; const f = fy(s, a); return y > f - .5 && y < f + roof(s, l) - m; };
// a wall that stands inside another passage is taken away, three corners at a time: so a passage that meets a room opens into it
function cull(b, i0, self) { const out = b.i.slice(0, i0), p = b.p; for (let k = i0; k < b.i.length; k += 3) { let kill = false; for (const s of SEG) { if (s === self || s.open === 2) continue; let all = true; for (let e = 0; e < 3 && all; e++) { const v = b.i[k + e] * 3; all = inside(s, p[v], p[v + 1], p[v + 2], .04); } if (all) { kill = true; break; } } if (!kill) out.push(b.i[k], b.i[k + 1], b.i[k + 2]); } b.i = out; }

// ---- the ways. A: through the small hole (short, narrow). B: round the wide way (long). Then the gardens: left or right of the basin
const HEAD = [[-44, 133], [-44, 124], [-44, 112.6], [-41.6, 110.3], [-14, 110.3]], HOLE = [[-7.6, 109.7], [-6, 106.4], [-6, 100.3], [-5.3, 98.9], [-.7, 96.5], [0, 95], [0, 90.4], [.3, 85], [2, 80.6]], WIDE = [[-2, 110.3], [6.4, 110.3], [8, 108.6], [8, 88], [7.1, 86.3], [5.2, 86], [4, 83.4], [2, 80.6]],
  TAIL = [[1.35, 76], [2, 70], [2, 66], [2, 63], [2, 52], [2, 49]], LEFT = [[1, 40], [-3, 34.4], [-9.9, 31.2], [-9.4, 26.4], [-8.7, 9.4], [-8.6, 2], [-9.2, -5], [-22, -22.5], [TOWER.x, TOWER.z]], RIGHT = [[3, 40], [6.4, 34.4], [12.4, 28.6], [11.6, 9.4], [8, 2], [-6, -8.5], [-21, -23.5], [TOWER.x, TOWER.z]];
const way = (...P) => { const p = P.flat(), d = [0]; for (let i = p.length - 2; i >= 0; i--) d.unshift(d[0] + Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])); return { p, d }; };
const WAYS = { hole: way(HEAD, HOLE, TAIL, LEFT), wide: way(HEAD, WIDE, TAIL, LEFT), right: way(HEAD, WIDE, TAIL, RIGHT) };
// how far it still is to the tower from here, along the nearest way
export const left = (x, z) => { let best = 1e9, bd = 1e9; for (const w of Object.values(WAYS)) for (let i = 0; i < w.p.length - 1; i++) { const a = w.p[i], b = w.p[i + 1], L = w.d[i] - w.d[i + 1], t = clamp(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (L * L || 1)), d = Math.hypot(x - mix(a[0], b[0], t), z - mix(a[1], b[1], t)); if (d < bd - .01) { bd = d; best = w.d[i] - t * L + d; } } return best; };
const START = { me: [-44.55, 138.0], kenza: [-43.45, 138.0], momo: [-44.5, 138.75], titouan: [-43.5, 138.75] };
const INTRO = [['Kenza', 'Under this cellar the tunnels go on and on. Under the whole old town.'], ['Momo', 'They are a thousand years old. And we race in them.'], ['You', 'Is that allowed?'], ['Titouan', 'It’s not forbidden if nobody knows.'], ['Kenza', 'Down the steps, through the vaults, up into the gardens. The first hand on the door of the clock tower wins.'], ['Momo', 'After the big room, the small hole is short. The wide way is long. You choose.']];
const AFTER = [[['Kenza', 'No way. You run as if you lived down there!'], ['You', 'I only followed the lamps.'], ['Kenza', 'The clock up there is two minutes fast. So really I won, two minutes ago.']], [['Kenza', 'Second! Nobody is second on their first day.'], ['You', 'One more time. I know the way now.']], [['Momo', 'Third. The small hole is faster. If nobody is in front of you.'], ['You', 'Now you tell me.']], [['Titouan', 'Last one down, last one up. The tunnels take a few tries.'], ['You', 'Again. Right now.']]];

export default { name: 'The tunnels race', line: 'Under the old town the cellars go on for miles. The kids of Beaubreuil race in them: down the steps, through the vaults, and up at the station.', green: 1, drive: 1, quiet: 1, near: 2.4, echo: .5, far: 420, floor: p => p.z > 51.5 ? 'earth' : 'stone', goal: '', goalAt: () => null, goalR: 0, area: [-46, 46, -96, 51.5],
  start: { x: START.me[0], z: START.me[1], yaw: Math.PI }, pitch: .0,
  title(t) { return { p: V(-44.5 + Math.sin(t * .07) * .25, Y + 1.25, 126.6), q: V(-43.6, Y + 1.2, 108), f: 46, ap: .02, focus: 9 }; },
  free(p, W) { if (p.z > ZONE) { hold(p); return; } const z = p.z; station.free(p, W); if (z < p.z && Math.abs(p.x - TOWER.x) < 4.6) p.z = Math.max(z, -32.3); },
  eye(w, W) { const me = W.me; if (w.z <= ZONE && !(me && me.z > 51)) { station.eye(w); return; } if (me && me.base < -1.2) w.y = me.base + 1.5 + (w.yaw || 0); hold(w, .36); const s = piece(w.x, w.z), [a, l] = loc(s, w.x, w.z), f = fy(s, a); if (!s.open) w.y = Math.min(w.y, f + roof(s, l * .9) - .26); w.y = Math.max(w.y, f + .4); },
  async cast(Person, loadMoves) { const g = await kids(Person, loadMoves); return { kenza: g.kenza, momo: g.momo, titouan: g.titouan }; }, town: 1,

  async make(renderer, scene, Q) {
    const W = await station.make(renderer, scene, Q), S = W.S, R = rng(733); W.height = height; W.two = 1; W.ways = WAYS; W.soft = W.soft || [];
    // a hole in the square for the stairs: the ground of the station is a net of 2 m, the well lies exactly on it
    { const g = W.ground.geometry, p = g.attributes.position, ix = g.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) { let inn = true; for (let k = 0; k < 3; k++) { const x = p.getX(ix[i + k]), z = p.getZ(ix[i + k]); if (x < -.01 || x > 4.01 || z < 51.99 || z > 64.01) inn = false; } if (!inn) keep.push(ix[i], ix[i + 1], ix[i + 2]); } g.setIndex(keep); }
    const add = (b, m, o) => { if (!b.i.length) return null; const e = b.mesh(m, o); scene.add(e); return e; };
    const wallB = new Build(), rockB = new Build(), stoneB = new Build(), brickB = new Build(), stepB = new Build(), ironB = new Build(), woodB = new Build();
    // ---- the vaults. Masonry: small rough rubble, grey-beige. Rock: the weathered granite itself, brown and lumpy
    for (const s of SEG) { if (s.open) continue; const b = s.rock ? rockB : wallB, i0 = b.i.length, a0 = -.3, a1 = s.L + .3, arc = Math.PI * (s.w + s.hr) / 2, tot = 2 * s.hw + arc, k = s.rock ? .16 : .05, v0 = .9 + R() * .2;
      b.color(...(s.rock ? [.46 * v0, .36 * v0, .25 * v0] : [.56 * v0, .51 * v0, .43 * v0]));
      const P = (u, v) => { const a = mix(a0, a1, u), d = v * tot; let l, h, cl, ch; if (d < s.hw) { l = -s.w; h = d; cl = -1; ch = 0; } else if (d > s.hw + arc) { l = s.w; h = tot - d; cl = 1; ch = 0; } else { const t = (d - s.hw) / arc * Math.PI; cl = -Math.cos(t); ch = Math.sin(t); l = cl * s.w; h = s.hw + ch * s.hr; }
        const [x, z] = pos(s, a, l), n = (noise(x * 1.3 + h * 1.1 + 3, z * 1.3 - h * .8) - .5) * k * 2 + (noise(x * 4.7 + h * 3.9, z * 4.7 + h * 3.1) - .5) * k * .5, q = h < .02 ? 0 : n; const [X, Z] = pos(s, a, l + cl * q); return [X, fy(s, clamp(a, 0, s.L)) + h + ch * q, Z]; };
      b.sheet(Math.max(2, Math.round((a1 - a0) / .28)), Math.max(12, Math.round(tot / .26)), P, (a1 - a0) * .42, tot * .42, true);
      for (const [a, fl] of [[a0, false], [a1, true]]) b.sheet(Math.max(4, Math.round(s.w * 2 / .3)), 8, (u, v) => { const l = mix(-s.w, s.w, u) * 1.03, [x, z] = pos(s, a, l); return [x, fy(s, clamp(a, 0, s.L)) + v * (roof(s, l / 1.03) + .08), z]; }, s.w * .84, 1.3, fl);
      cull(b, i0, s); }
    // the stairs up are open to the sky: two walls of old rubble and the back wall, up to the square
    { const s = SEG.find(q => q.name === 'stairs'), b = wallB, i0 = b.i.length; b.color(.40, .37, .32); for (const e of [-1, 1]) b.sheet(44, 10, (u, v) => { const a = mix(-.3, s.L - 1, u), [x, z] = pos(s, a, e * (s.w + .02 * noise(a * 3, v * 9))); return [x, mix(fy(s, clamp(a, 0, s.L)) - .1, .02, v), z]; }, 5.4, 2.4, e < 0); b.sheet(14, 12, (u, v) => { const [x, z] = pos(s, -.3, mix(-s.w, s.w, u)); return [x, mix(Y, .02, v), z]; }, 1.7, 2.9, false); cull(b, i0, s); }
    // ---- floors: beaten earth in the passages, big worn slabs in the rooms. Each piece lies a hair higher than the one before, so that two floors never flicker in one place
    const earthM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .93, map: pic(canvas(256, 256, (g, w) => { g.fillStyle = '#8f7a5e'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { const v = 90 + R() * 110; g.fillStyle = `rgba(${v},${v * .86 | 0},${v * .68 | 0},${.10 + R() * .25})`; const r = .6 + R() * 2.4; g.beginPath(); g.arc(R() * w, R() * w, r, 0, 7); g.fill(); } for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,30,20,${.05 + R() * .08})`; g.beginPath(); g.ellipse(R() * w, R() * w, 8 + R() * 26, 5 + R() * 14, R() * 3, 0, 7); g.fill(); } })) });
    const earthB = new Build(), slabB = new Build(); for (const s of SEG) { if (s.open === 2) continue; const room = s.w > 2.2, b = s.name === 'stairs' || s.name === 'steps' || room ? slabB : earthB, v0 = .9 + R() * .2; b.color(...(b === slabB ? [.40 * v0, .37 * v0, .32 * v0] : [.50 * v0, .40 * v0, .29 * v0])); b.sheet(Math.max(2, Math.round((s.L + .6) / .6)), Math.max(2, Math.round(s.w * 2 / .6)), (u, v) => { const a = mix(-.3, s.L + .3, u), l = mix(-s.w - .05, s.w + .05, v), [x, z] = pos(s, a, l); return [x, fy(s, clamp(a, 0, s.L)) + s.i * .0016 + (b === earthB ? .025 * (noise(x * 1.9, z * 1.9) - .5) : 0), z]; }, (s.L + .6) * .5, s.w, false); }
    // the steps: big pale blocks of granite, broad treads
    const steps = (s, rise) => { const [f0, f1] = s.flat, n = Math.round(Math.abs(s.yb - s.ya) / rise), run = (s.L - f0 - f1) / n, up = s.yb > s.ya ? 1 : -1, yaw = Math.atan2(s.tx, s.tz), h = Math.abs(s.yb - s.ya) / n; for (let k = 0; k < n; k++) { const a = f0 + (k + .5) * run, top = up > 0 ? s.ya + (k + 1) * h : s.ya - k * h, [x, z] = pos(s, a, 0), v = .86 + R() * .26; stepB.color(.60 * v, .57 * v, .51 * v).at(x, top - h / 2 - .002, z, yaw).box(s.w * 2 + .1, h, run + .012, 0, 0, 0, .5); } stepB.at(); };
    steps(SEG[1], .175); steps(SEG.find(q => q.name === 'stairs'), .175);
    // ---- rings of cut stone where a vault becomes lower and narrower, and one ring of red brick, which everybody remembers
    const ring = (b, s, a, col, o = {}) => { const yaw = Math.atan2(s.tx, s.tz), f = fy(s, clamp(a, 0, s.L)), t = o.t || .26, d = o.d || .36, step = o.step || .27, arc = Math.PI * (s.w + s.hr) / 2, n = Math.max(7, Math.round(arc / step)), P = (l, h) => { const [x, z] = pos(s, a, l); return [x, f + h, z]; };
      for (const e of [-1, 1]) { let h = 0; while (h < s.hw - .03) { const q = Math.min(s.hw - h, o.step ? step : .22 + R() * .12), v = .84 + R() * .3; b.color(col[0] * v, col[1] * v, col[2] * v).at(...P(e * (s.w - t / 2 + .07), h + q / 2), yaw).box(t, q - .012, d, 0, 0, 0, .6); h += q; } }
      for (let i = 0; i < n; i++) { const g = Math.PI * (i + .5) / n, v = .84 + R() * .3; b.color(col[0] * v, col[1] * v, col[2] * v).at(...P(Math.cos(g) * (s.w - t / 2 + .07), s.hw + Math.sin(g) * (s.hr - t / 2 + .07)), yaw, 0, Math.atan2(Math.sin(g) * s.w, Math.cos(g) * s.hr) - Math.PI / 2).box(arc / n * 1.05, t, d, 0, 0, 0, .6); } b.at(); };
    const ST = [.60, .56, .49], by = n => SEG.find(q => q.name === n); ring(stoneB, by('steps'), 9.9, ST); ring(brickB, by('bay2'), .1, [.50, .215, .14], { step: .085, t: .24, d: .5 }); ring(stoneB, by('bay3'), .1, ST); ring(stoneB, by('long'), 1.75, ST); ring(stoneB, by('long'), by('long').L - .75, ST); ring(stoneB, by('wide1'), .75, ST); ring(stoneB, by('hole1'), 1.05, ST, { t: .2, d: .3 }); ring(stoneB, by('hole3'), by('hole3').L - .85, ST, { t: .2, d: .3 }); ring(stoneB, by('wide3'), by('wide3').L - .75, ST); ring(stoneB, by('pit'), .75, ST); ring(stoneB, by('pit'), by('pit').L - .85, ST); ring(stoneB, by('mouth'), .7, ST); ring(stoneB, by('mouth'), 1.55, ST);
    // pillars in the big room, the well, the round pit that is always full of water
    for (const [x, z] of PILLARS) { stoneB.color(.56, .52, .45).at(x, Y, z).turn([[.46, 0], [.46, .22], [.36, .34], [.34, 2.75], [.42, 2.95], [.52, 3.1], [.52, 4.2]], 16, 2, 1.4); } stoneB.at();
    { const [x, z, r] = WELL; stoneB.color(.52, .49, .43).at(x, Y, z).turn([[r, 0], [r, .78], [r - .06, .86], [r - .28, .86], [r - .30, .2]], 22, 3, 1); for (const e of [-1, 1]) woodB.color(.20, .13, .08).at(x + e * (r - .14), Y, z).box(.11, 1.9, .11, 0, .95, 0, .7); woodB.at(x, Y + 1.86, z).box(r * 2, .11, .11, 0, 0, 0, .7); ironB.color(.07, .07, .075).at(x, Y, z).tube([V(0, 1.82, 0), V(0, 1.2, 0)], .008, 5).turn([[.001, .86], [.13, .86], [.15, 1.14], [.14, 1.15], [.12, .90]], 14, 1, 1); stoneB.at(); woodB.at(); ironB.at(); }
    { const [x, z, r] = PIT; stoneB.color(.44, .40, .33).at(x, Y, z).turn([[r + .16, 0], [r + .14, .10], [r, .12], [r - .02, -.5]], 26, 3, 1); stoneB.at(); }
    // water in the well and in the pit, and damp places on the floor that give the lamps back
    const wetM = new T.MeshStandardMaterial({ color: '#17130e', roughness: .07, transparent: true, opacity: .55, depthWrite: false }), wetB = new Build(), blob = (x, y, z, rx, rz, sd) => wetB.sheet(40, 1, (u, v) => { const a = u * 6.28319, q = v * (.62 + .42 * noise(Math.cos(a) * .9 + sd, Math.sin(a) * .9 + sd)); return [x + Math.sin(a) * rx * q, y, z + Math.cos(a) * rz * q]; }, 1, 1, true);
    blob(WELL[0], Y + .5, WELL[1], .75, .75, 1); blob(PIT[0], Y - .22, PIT[1], .9, .9, 2);
    // ---- the lamps themselves
    const glowB = new Build(), cyanB = new Build(); for (const [x, z, h, c, k] of LAMPS) { const f = height(x, z); if (c === CYAN) { if (h > -.1) { ironB.color(.05, .05, .05).at(x, f, z).box(.62, .03, .62, 0, .012, 0, 1); cyanB.at(x, f, z).box(.5, .01, .5, 0, .03, 0, 1); } continue; }
      if (h > 1) { ironB.color(.04, .04, .04).at(x, f, z).tube([V(0, h + .9, 0), V(0, h + .1, 0)], .006, 5); glowB.at(x, f + h, z).lathe([[.001, -.07], [.045, -.04], [.05, .02], [.02, .08], [.001, .09]], 10, 1, 1); } else { ironB.color(.05, .05, .055).at(x, f, z).box(.20, .09, .20, 0, .045, 0, 1); glowB.at(x, f, z).box(.14, .01, .14, 0, .094, 0, 1); for (let i = 0; i < 2; i++) blob(x + (R() - .5) * 1.6, f + .034, z + (R() - .5) * 1.6, .3 + R() * .4, .25 + R() * .3, R() * 50); } } ironB.at(); glowB.at(); cyanB.at();
    for (let i = 0; i < 26; i++) { const s = SEG[2 + (R() * 15 | 0)], a = R() * s.L, l = (R() - .5) * 1.5 * s.w, [x, z] = pos(s, a, l); if (!s.open && height(x, z) < Y + .01 && Math.abs(l) < s.w - .5) blob(x, Y + .034, z, .25 + R() * .5, .2 + R() * .4, R() * 90); }
    // the cellar door behind the start: old boards, daylight through the gaps
    { const b = woodB, z = 139.42; for (let i = 0; i < 7; i++) { const v = .8 + R() * .4; b.color(.22 * v, .15 * v, .09 * v).at(-44 + (i - 3) * .152, YD, z).box(.14, 1.95, .04, 0, .975, 0, .8); } b.color(.16, .11, .07).at(-44, YD, z - .03).box(1.06, .09, .03, 0, .5, 0, .8).box(1.06, .09, .03, 0, 1.5, 0, .8); b.at(); for (let i = 0; i < 6; i++) glowB.at(-44 + (i - 2.5) * .152, YD, z + .02).box(.012, 1.8, .01, 0, 1.0, 0, 1); glowB.at(); ironB.color(.06, .06, .06).at(-43.55, YD + 1.02, z - .05).box(.03, .12, .03, 0, 0, 0, 1); ironB.at(); }
    // a low wall of granite round the opening in the square, and an iron rail
    { const b = stoneB; b.color(.27, .26, .245); for (const x of [-.18, 4.18]) b.at(x, 0, 58.1).box(.36, .95, 12.5, 0, .475, 0, .4); b.at(2, 0, 64.3).box(4.72, .95, .36, 0, .475, 0, .4); b.color(.32, .31, .29); for (const x of [-.18, 4.18]) b.at(x, 0, 58.1).box(.46, .09, 12.6, 0, .99, 0, .4); b.at(2, 0, 64.3).box(4.82, .09, .46, 0, .99, 0, .4); b.at(); for (const x of [.1, 3.9]) ironB.color(.05, .055, .06).at(0, 0, 0).tube([V(x, Y + 1.0, 63.6), V(x, .95, 52.3), V(x, .95, 51.6), V(x, 0, 51.6)], .022, 7); ironB.at(); }
    // a dark shell round everything under the ground, so that no gap between two vaults ever shows the sky
    { const b = new Build(), x0 = -52, x1 = 15, z0 = 51.9, z1 = 143, y0 = -12, y1 = -.07, q = (...P) => b.quad(...P.map(p => b.v(...p, 0, 1, 0, 0, 0))); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]); for (const [a, c, e, f] of [[x0, -.2, z0, z1], [4.2, x1, z0, z1], [-.2, 4.2, 64.2, z1]]) q([a, y1, e], [c, y1, e], [c, y1, f], [a, y1, f]); const e = b.mesh(new T.MeshBasicMaterial({ color: 0x020202, side: T.DoubleSide }), { cast: false, receive: false }); scene.add(e); }
    const meshes = [add(wallB, S.rubble), add(rockB, S.plaster), add(stoneB, S.stone), add(brickB, S.brick), add(ironB, S.iron), add(woodB, S.wood), add(earthB, earthM), add(slabB, S.stone)]; const st = add(stepB, S.stone); W.treads = [st]; add(wetB, wetM, { cast: false }); add(glowB, new T.MeshBasicMaterial({ color: new T.Color(7, 4.4, 2.0) }), { cast: false, receive: false }); add(cyanB, new T.MeshBasicMaterial({ color: new T.Color(.5, 3.2, 2.6) }), { cast: false, receive: false }); void meshes;
    // ---- light. Under the ground the sun and the sky are switched off, and the six lamps nearest to the camera shine
    const pool = []; for (let i = 0; i < 6; i++) { const L = new T.PointLight(0xffffff, 0, 11, 2); scene.add(L); pool.push(L); } const LP = LAMPS.map(([x, z, h, c, k]) => ({ x, z, y: height(x, z) + h + (h > 1 || h < 0 ? 0 : .32), c, k }));
    for (const l of LP) { if (l.y - height(l.x, l.z) < 1) { const s = piece(l.x, l.z), [a, q] = loc(s, l.x, l.z), [x, z] = pos(s, a, q - Math.sign(q) * .3); l.x = x; l.z = z; } }
    W.inside = c => { const u = smooth(-.5, -3.0, c.y) * smooth(61, 66.5, c.z + 3 * Math.abs(c.x - 2)); W.sun.intensity = SUNK * (1 - u); scene.environmentIntensity = mix(ENV, .055, u); const near = LP.map(l => [Math.hypot(l.x - c.x, l.z - c.z), l]).sort((a, b) => a[0] - b[0]); pool.forEach((L, i) => { const [d, l] = near[i]; L.position.set(l.x, l.y, l.z); L.color.setRGB(...l.c); L.intensity = u > .01 || c.z > 50 ? l.k * DIM * (l.c === CYAN ? .5 : 1) * smooth(27, 18, d) : 0; }); };
    { const mirror = W.reflect; W.reflect = cam => { if (cam.position.y > -.4) mirror(cam); }; }
    return W; },

  people(W, c, me) { station.people(W, globalThis.__crew, me); W.me = me; W.kids = c; W.voices = { Kenza: c.kenza, Momo: c.momo, Titouan: c.titouan }; for (const k in c) { const p = c[k]; [p.x, p.z] = START[k]; p.yaw = Math.PI; p.mine = { run: [], bump: [] }; p.calm = true; } c.kenza.yaw = 2.3; c.momo.yaw = 2.7; c.titouan.yaw = 3.4; },

  async begin(W, api) { const { say, tip, goal, me, live, easy, two, keys, snd, wait, choose, look } = api, K = W.kids, top = () => Skills.has('feet') ? 4.7 : 3.65;
    // who runs how: Kenza is the fastest and takes the wide way. Momo takes the hole. Titouan runs round the right side of the basin
    const RUN = { kenza: { p: K.kenza, way: WAYS.wide, v: .92, off: .32 }, momo: { p: K.momo, way: WAYS.hole, v: .89, off: -.12 }, titouan: { p: K.titouan, way: WAYS.right, v: .86, off: -.36 } }, L = Object.values(RUN), race = { on: 0, go: 0, n: 0, t: 0, still: 0, said: 0, place: 0 }; W.race = race;
    const SIDE = [[TOWER.x + 3.3, TOWER.z + 1.0], [TOWER.x - 3.3, TOWER.z + 1.0], [TOWER.x + 4.3, TOWER.z + 2.0]];
    const set = () => { race.on = race.go = race.n = race.t = race.still = race.place = 0; [me.x, me.z] = START.me; me.yaw = look.yaw = Math.PI; me.v = 0; for (const k in RUN) { const r = RUN[k]; [r.p.x, r.p.z] = START[k]; r.p.yaw = Math.PI; r.p.v = 0; r.i = 0; r.done = 0; r.side = 0; r.t1 = 0; r.x1 = r.z1 = undefined; } };
    // somebody who runs into a rival's back must not push that rival forward: only to the side
    for (const r of L) r.p.think = (q, dt) => { const P = r.way.p; if (!race.go || r.done) { const sl = r.done ? SIDE[r.done - 1] : null, sd = sl ? Math.hypot(sl[0] - q.x, sl[1] - q.z) : 0; if (sd > .3) { q.v += (1.7 - q.v) * Math.min(1, dt * 4); q.turn(Math.atan2(sl[0] - q.x, sl[1] - q.z), dt, 8); q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt; } else { q.v += (0 - q.v) * Math.min(1, dt * 6); if (r.done) q.turn(Math.atan2(me.x - q.x, me.z - q.z), dt, 3); } return; }
      let g = P[r.i]; const last = r.i === P.length - 1; if (Math.hypot(g[0] - q.x, g[1] - q.z) < (last ? 1.5 : 1.2)) { if (last) { r.done = ++race.n; return; } g = P[++r.i]; }
      const n = P[Math.min(P.length - 1, r.i + 1)], dx = n[0] - g[0], dz = n[1] - g[1], dl = Math.hypot(dx, dz) || 1, tight = q.z > ZONE && piece(q.x, q.z).w < 1, o = last ? r.off * 2 : tight ? r.off * .4 : r.off, gx = g[0] + dz / dl * o, gz = g[1] - dx / dl * o;
      // they wait a little for somebody who is far behind, and run harder when they are far behind themselves. In testing mode they never touch the door first
      const gap = left(me.x, me.z) - left(q.x, q.z), mine = left(q.x, q.z); let want = top() * r.v * (1 + clamp(-gap * .014, -.18, 0)); if (race.t < 1.2) want *= .55 + .45 * race.t / 1.2; if (easy()) { want *= .86; if (mine < 9 && race.on) want = 0; }
      r.t1 = (r.t1 || 0) + dt; if (r.t1 > .7) { r.side = Math.hypot(q.x - (r.x1 ?? q.x), q.z - (r.z1 ?? q.z)) < .5 && race.t > 2 ? (r.side ? -r.side : 1) * 1 : 0; r.t1 = 0; r.x1 = q.x; r.z1 = q.z; } q.v += (want - q.v) * Math.min(1, dt * 3.2); q.turn(Math.atan2(gx - q.x, gz - q.z) + (r.side || 0) * 1.25, dt, 7); q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt;
      for (const o2 of [me, ...L.map(e => e.p)]) { if (o2 === q) continue; const d = Math.hypot(q.x - o2.x, q.z - o2.z); if (d < .62 && d > 1e-4) { let px = (q.x - o2.x) / d * (.62 - d) * .5, pz = (q.z - o2.z) / d * (.62 - d) * .5; const f = px * Math.sin(q.yaw) + pz * Math.cos(q.yaw); if (o2 === me && f > 0) { px -= f * Math.sin(q.yaw); pz -= f * Math.cos(q.yaw); } q.x += px; q.z += pz; } }
      if (q.z > ZONE) hold(q, .3); };
    const count = async () => { W.hold = 1; for (const s of ['Three', 'Two', 'One']) { tip(s, .9); snd.tock(); await wait(.85); if (!live()) return false; } snd.bell(); W.hold = 0; race.on = race.go = 1; race.t = 0; tip(two.as ? 'Go! You run by yourself. Keys on the left: left. Keys on the right: right.' : api.touch ? 'Go! Push the thumb far to run.' : 'Go! W: run. A, D: steer.', 6); goal('The first hand on the door of the clock tower wins.'); return true; };
    const finish = async () => { race.on = 0; race.place = race.n + 1; for (const k of ['ShiftLeft', 'KeyW', 'KeyA', 'KeyD']) keys[k] = 0; W.hold = 1; snd.bell(); goal(''); me.yaw = Math.atan2(K.kenza.x - me.x, K.kenza.z - me.z); await wait(.8); if (!live()) return; await say(AFTER[race.place - 1]); if (!live()) return; const a = await choose(race.place === 1 ? 'You were first. Once more?' : 'Place ' + race.place + ' of 4. Once more?', ['Race again', 'Stay at the station']); if (!live()) return; if (a === 0) { await api.fade(1, .5); if (!live()) return; set(); await api.fade(0, .5); if (!live()) return; await count(); } else { W.hold = 0; race.go = 0; tip('The menu "Places" leads everywhere else.', 5); } };
    const again = { at: me, r: 1e6, label: 'Start again', when: () => race.on && race.t > 5 && (race.still > 5 || race.n === 3 || left(me.x, me.z) - Math.max(...L.map(r => left(r.p.x, r.p.z))) > 16), do: async () => { race.on = race.go = 0; for (const k of ['ShiftLeft', 'KeyW', 'KeyA', 'KeyD']) keys[k] = 0; await api.fade(1, .4); if (!live()) return; set(); await api.fade(0, .4); if (live()) count(); } };
    const jump = { at: me, r: 1e6, label: 'Testing: to the last metres', when: () => race.on && easy() && race.t > 2 && me.z > -18, do: () => { me.x = -21; me.z = -21; me.yaw = look.yaw = Math.atan2(TOWER.x - me.x, TOWER.z - 1 - me.z); } }; W.always = [...(W.always || []), jump, again];
    W.up.push((t, dt) => { if (!race.on) return; race.t += dt; keys.ShiftLeft = 1; if (two.as) { keys.KeyW = 1; keys.KeyA = two.L; keys.KeyD = two.R; } race.still = me.v < .4 ? race.still + dt : 0;
      const pl = 1 + race.n + L.filter(r => !r.done && left(r.p.x, r.p.z) < left(me.x, me.z)).length; if (pl !== race.shown) { race.shown = pl; goal('Place ' + pl + ' of 4. The first hand on the door of the clock tower wins.'); }
      if (!race.said && me.z < 56 && me.z > 40) { race.said = 1; tip('You: The station! So that’s where we come out.', 3.5); }
      if (me.z < TOWER.z + 1.5 && Math.abs(me.x - TOWER.x) < 2.6) finish(); });
    set(); W.hold = 1; await wait(.6); if (!live()) return; await say(INTRO); if (!live()) return; await count(); } };
