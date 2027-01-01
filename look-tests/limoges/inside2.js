// inside2.js: the faked inside light of the new look (lead 6 of the graphics audit: "inside light that bounces").
// A room is lit ONCE, when the place is built, and the light is stored in the points of its walls and things. Drawing it costs nothing:
// no lamp of three.js is needed for the room itself, and it looks the same on every picture level.
//   lamps with a shade (most light goes down, a little up), windows that let light in (street lamp, moon or morning),
//   one bounce from floor, walls and ceiling with their own colours (a red rug makes the wall above it a little red),
//   shade in the corners and where wall meets floor, the shadow of a table under its lamp.
//
// HOW ANOTHER ROOM USES IT (five steps):
//   import { inside2 } from './inside2.js'; import { Build } from './kit.js';
//   1. const R = inside2({ box: [x0, x1, y0, y1, z0, z1],                      the room, in metres of the world
//        lamps: [{ p: [x, y, z], c: [1, .72, .42], k: 2.2, up: .3 }],           k: how bright at one metre. up: how much goes up to the ceiling
//        windows: [{ p: [x, y, z], n: [1, 0, 0], w: 1.5, h: 1.3, c: [.3, .4, .7], k: .5 }],   n points INTO the room
//        floor: [.30, .20, .12], wall: [.55, .50, .42], ceil: [.7, .7, .66],    the colours that bounce
//        blocks: [{ x0, x1, z0, z1, y: .74 }] });                               table tops and the like: they throw a shadow
//   2. const b = new Build(); R.shell(b, { skip: ['x0'], step: .3 });           floor, walls and ceiling as a fine net (skip: sides that are not built)
//      ... then your own furniture into the same Build, with the colours of the things themselves: b.color(...).box(...)
//   3. R.bake(b);                                                               every point gets its light (call it with `from` to light only the new points)
//   4. scene.add(b.mesh(R.mat()));                                              R.mat({ map }) if the walls have a picture. The material takes no light of the scene
//   5. R.lamp(scene, 0) puts a shade that really glows at lamp 0; R.key(scene) adds ONE real lamp for people who walk in the room.
//   R.level(k) dims everything (k = 0: the lamps are off, only the windows are left). R.light([x, y, z], [nx, ny, nz]) gives the light at any point.
// A window's own light patch on the floor, with the cross of its bars: R.cross(R.windows[0], { dir: [dx, dy, dz] }) before R.bake().
// An example with two rooms seen from outside through their windows: darkhome2.js (rooms()).
import * as T from './lib/three.module.min.js';
import { clamp, mix, smooth, canvas, pic } from './kit.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function inside2(o) {
  const [x0, x1, y0, y1, z0, z1] = o.box, lamps = (o.lamps || []).map(l => ({ c: [1, .74, .44], k: 2, up: .3, side: .6, ...l })), wins = (o.windows || []).map(w => ({ c: [.3, .4, .7], k: .4, ...w }));
  const amb = o.amb || [.012, .015, .024], bounce = o.bounce ?? .55, blocks = o.blocks || [], corner = o.corner ?? .42;
  const COL = { floor: o.floor || [.30, .20, .12], wall: o.wall || [.55, .50, .42], ceil: o.ceil || [.70, .69, .65] };
  const mats = [], own = [], R = { box: o.box, lamps, windows: wins };
  // ---- the light that comes straight from a lamp or a window. L: only the lamps (they can be dimmed), W: only the windows
  const shadow = (p, l) => { let s = 1; for (const b of blocks) { if (p[1] >= b.y - .01 || l.p[1] <= b.y) continue; const t = (b.y - p[1]) / (l.p[1] - p[1]), x = p[0] + (l.p[0] - p[0]) * t, z = p[2] + (l.p[2] - p[2]) * t, e = Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z); if (e > -.10) s *= 1 - .88 * smooth(-.10, .14, e); } return s; };
  const direct = (p, n, L, W) => {
    for (const l of lamps) { const d = [l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]], r2 = dot(d, d) + .05, r = Math.sqrt(r2), nl = n ? clamp((dot(n, d) / r + .22) / 1.22) : .7, dy = -d[1] / r;
      const cone = dy < 0 ? mix(l.side, 1, smooth(0, .55, -dy)) : mix(l.side, l.up, smooth(0, .5, dy)), k = l.k * cone * nl / r2 * shadow(p, l); L[0] += l.c[0] * k; L[1] += l.c[1] * k; L[2] += l.c[2] * k; }
    for (const w of wins) { const d = [w.p[0] - p[0], w.p[1] - p[1], w.p[2] - p[2]], r2 = dot(d, d) + (w.w || 1) * (w.h || 1) * .35, r = Math.sqrt(r2), nl = n ? clamp((dot(n, d) / r + .15) / 1.15) : .7, out = clamp(-dot(w.n, d) / r), k = w.k * nl * out * out / r2; W[0] += w.c[0] * k; W[1] += w.c[1] * k; W[2] += w.c[2] * k; }
  };
  // ---- one bounce: floor, ceiling and four walls as a few big patches. What each patch receives, times its colour, is sent on
  const P = []; { const nx = 5, nz = 5, ny = 3, add = (p, n, c, a) => { const L = [0, 0, 0], W = [0, 0, 0]; direct(p, n, L, W); P.push({ p, n, a, L: L.map((v, i) => v * c[i]), W: W.map((v, i) => v * c[i]) }); };
    const fc = o.floorAt || (() => COL.floor);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = mix(x0, x1, (i + .5) / nx), z = mix(z0, z1, (j + .5) / nz), a = (x1 - x0) * (z1 - z0) / nx / nz; add([x, y0 + .02, z], [0, 1, 0], fc(x, z), a); add([x, y1 - .02, z], [0, -1, 0], COL.ceil, a); }
    for (let j = 0; j < ny; j++) { const y = mix(y0, y1, (j + .5) / ny); for (let i = 0; i < nx; i++) { const x = mix(x0, x1, (i + .5) / nx), a = (x1 - x0) * (y1 - y0) / nx / ny; add([x, y, z0 + .02], [0, 0, 1], COL.wall, a); add([x, y, z1 - .02], [0, 0, -1], COL.wall, a); }
      for (let i = 0; i < nz; i++) { const z = mix(z0, z1, (i + .5) / nz), a = (z1 - z0) * (y1 - y0) / nz / ny; add([x0 + .02, y, z], [1, 0, 0], COL.wall, a); add([x1 - .02, y, z], [-1, 0, 0], COL.wall, a); } } }
  const second = (p, n, L, W) => { for (const q of P) { const d = [q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]], r2 = dot(d, d) + .25, r = Math.sqrt(r2), a = n ? clamp(dot(n, d) / r + .1) : .6, b = clamp(-dot(q.n, d) / r), k = bounce * a * b * q.a / (Math.PI * r2); if (k <= 0) continue; for (let i = 0; i < 3; i++) { L[i] += q.L[i] * k; W[i] += q.W[i] * k; } } };
  // ---- shade where two surfaces meet: the nearer the other walls, floor and ceiling, the darker
  const nook = (p, n) => { let s = 1; const D = [[p[0] - x0, 0, 1], [x1 - p[0], 0, -1], [p[1] - y0, 1, 1], [y1 - p[1], 1, -1], [p[2] - z0, 2, 1], [z1 - p[2], 2, -1]]; for (const [d, ax, sg] of D) { if (n && n[ax] * sg > .7) continue; s *= 1 - corner * Math.exp(-Math.max(0, d) / .20); } return s; };
  // the light at a point: [lamps r g b, windows r g b]. Kept apart, so that the lamps can be dimmed later
  const both = (p, n) => { const L = [0, 0, 0], W = [0, 0, 0]; direct(p, n, L, W); second(p, n, L, W); const s = nook(p, n); return [L.map(v => v * s), W.map((v, i) => (v + amb[i]) * s)]; };
  R.light = (p, n, k = 1) => { const [L, W] = both(p, n); return [L[0] * k + W[0], L[1] * k + W[1], L[2] * k + W[2]]; };
  // ---- every point of a Build (kit.js) gets its light. The colour a point had is the colour of the thing itself.
  // Two colours are stored for each point: with the lamps on (color), and what is left when they are off (aOff). It is R.bake, a few lines down, after the patch of the window
  // a point that shines by itself (a lamp shade, a screen): keeps its colour, also when the room is dimmed it goes down with the lamps
  R.glowing = (b, from = 0) => { b.off ||= []; for (let i = from * 3; i < b.c.length; i++) b.off[i] = b.c[i] * .02; return b; };
  // ---- the room itself: floor, walls, ceiling as a net of small squares, so that pools of light and dark corners have room
  // o: { step, skip: ['x0','x1','z0','z1','floor','ceil'], floor/wall/ceil: colour or (u, v, x, y, z) => colour, holes: { x1: [[a0, a1, b0, b1], ...] } (a: along the wall, b: height) }
  R.shell = (b, q = {}) => { const st = q.step || .3, skip = q.skip || [], col = (k, ...a) => { const c = q[k] ?? (k === 'floor' && o.floorAt ? (u, v, x, y, z) => o.floorAt(x, z) : COL[k]); return typeof c === 'function' ? c(...a) : c; };
    const net = (kind, side, au, av, f, n, flip) => { if (skip.includes(side)) return; const nu = Math.max(1, Math.round((au[1] - au[0]) / st)), nv = Math.max(1, Math.round((av[1] - av[0]) / st)), H = q.holes?.[side] || [], base = b.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = mix(au[0], au[1], i / nu), v = mix(av[0], av[1], j / nv), p = f(u, v); b.color(...col(kind, u, v, ...p)); b.v(...p, ...n, u, v); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const um = mix(au[0], au[1], (i + .5) / nu), vm = mix(av[0], av[1], (j + .5) / nv); if (H.some(h => um > h[0] && um < h[1] && vm > h[2] && vm < h[3])) continue; const a = base + j * (nu + 1) + i, Q = [a, a + 1, a + nu + 2, a + nu + 1]; flip ? b.quad(Q[3], Q[2], Q[1], Q[0]) : b.quad(...Q); } };
    net('floor', 'floor', [x0, x1], [z0, z1], (u, v) => [u, y0, v], [0, 1, 0], true); net('ceil', 'ceil', [x0, x1], [z0, z1], (u, v) => [u, y1, v], [0, -1, 0], false);
    net('wall', 'z0', [x0, x1], [y0, y1], (u, v) => [u, v, z0], [0, 0, 1], false); net('wall', 'z1', [x0, x1], [y0, y1], (u, v) => [u, v, z1], [0, 0, -1], true);
    net('wall', 'x0', [z0, z1], [y0, y1], (u, v) => [x0, v, u], [1, 0, 0], true); net('wall', 'x1', [z0, z1], [y0, y1], (u, v) => [x1, v, u], [-1, 0, 0], false); return b; };
  // ---- the patch that a window throws on the floor, with the cross of its bars. dir: the way the light travels (street lamp: flat, moon: steep).
  // It is added to the light of the windows, so it stays when the lamps go out. Call it after shell() and before bake(); it changes `windows` light on the floor only
  const patches = []; R.cross = (w, q = {}) => { const d = q.dir || [w.n[0], -.45, w.n[2]], l = Math.hypot(...d); patches.push({ w, d: d.map(v => v / l), k: q.k ?? 1.2, c: q.c || w.c, bar: q.bar ?? .045, soft: q.soft ?? .07 }); return R; };
  const patch = p => { const out = [0, 0, 0]; for (const a of patches) { const w = a.w, t = ((w.p[0] - p[0]) * w.n[0] + (w.p[1] - p[1]) * w.n[1] + (w.p[2] - p[2]) * w.n[2]) / -dot(a.d, w.n); if (!(t > 0)) continue; const h = [p[0] - a.d[0] * t, p[1] - a.d[1] * t, p[2] - a.d[2] * t], side = [w.n[2], 0, -w.n[0]], u = (h[0] - w.p[0]) * side[0] + (h[2] - w.p[2]) * side[2], v = h[1] - w.p[1], s = a.soft * (1 + t * .5);
      const inn = smooth(w.w / 2 + s, w.w / 2 - s, Math.abs(u)) * smooth(w.h / 2 + s, w.h / 2 - s, Math.abs(v)), bars = smooth(a.bar - s * .4, a.bar + s * .6, Math.abs(u)) * smooth(a.bar - s * .4, a.bar + s * .6, Math.abs(v)), k = a.k * inn * bars; for (let i = 0; i < 3; i++) out[i] += a.c[i] * k; } return out; };
  R.patch = patch; { const keep = both; R.bake = (b, from = 0) => { b.off ||= []; const n = b.p.length / 3; for (let i = from; i < n; i++) { const p = [b.p[i * 3], b.p[i * 3 + 1], b.p[i * 3 + 2]], nn = [b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]], [L, W] = keep(p, nn), X = patches.length ? patch(p) : [0, 0, 0], f = patches.length ? clamp(-dot(nn, patches[0].d) * 1.4 + .1) : 0; for (let k = 0; k < 3; k++) { const c = b.c[i * 3 + k], w = W[k] + X[k] * f; b.off[i * 3 + k] = c * w; b.c[i * 3 + k] = c * (L[k] + w); } } return b; }; }
  // ---- the material: the stored light is the colour. `lamp` goes from 1 (on) to 0 (off)
  R.mat = (q = {}) => { const u = { value: 1 }, m = new T.MeshBasicMaterial({ vertexColors: true, map: q.map || null, side: q.two ? T.DoubleSide : T.FrontSide }); m.onBeforeCompile = s => { s.uniforms.uLamp2 = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOff; uniform float uLamp2;').replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix( aOff, vColor.rgb, uLamp2 );'); }; m.customProgramCacheKey = () => 'inside2'; m.userData.lamp = u; mats.push(m); return m; };
  // a mesh from a baked Build, with the second colour
  R.mesh = (b, q = {}) => { const g = b.geo(); g.setAttribute('aOff', new T.Float32BufferAttribute(b.off || b.c, 3)); const e = new T.Mesh(g, q.mat || R.mat(q)); e.castShadow = e.receiveShadow = false; e.userData.look2 = 1; e.userData.soft = 1; own.push(e); return e; };
  // ---- a lamp one can look at: a shade that is really bright (it glows in the picture), and a soft halo round it
  let halo = null; const haloTex = () => halo ||= pic(canvas(64, 64, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), { clamp: 1 });
  R.lamp = (scene, i = 0, q = {}) => { const l = lamps[i], g = new T.Group(), c = new T.Color(...l.c).multiplyScalar(q.bright ?? 5), sm = new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }), r = q.r ?? .17;
    const shade = new T.Mesh(new T.CylinderGeometry(r * .55, r, r * .9, 18, 1, true), sm); shade.position.set(l.p[0], l.p[1] + .02, l.p[2]); g.add(shade);
    if (q.cord !== 0) { const cord = new T.Mesh(new T.CylinderGeometry(.006, .006, Math.max(.02, y1 - l.p[1] - r * .4), 5), new T.MeshBasicMaterial({ color: 0x050505 })); cord.position.set(l.p[0], (y1 + l.p[1] + r * .5) / 2, l.p[2]); g.add(cord); }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: haloTex(), color: new T.Color(...l.c).multiplyScalar(q.halo ?? 1.1), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(l.p[0], l.p[1] - .03, l.p[2]); sp.scale.setScalar(q.size ?? 1.1); g.add(sp);
    g.userData.look2 = 1; g.userData.soft = 1; g.traverse(e => { e.castShadow = e.receiveShadow = false; }); scene.add(g); own.push(g); (R.shades ||= []).push({ sm, sp, c: c.clone(), h: sp.material.color.clone() }); return g; };
  // ONE real lamp for people and things that move in the room (they cannot be baked)
  R.key = (scene, i = 0, k = 1) => { const l = lamps[i], e = new T.PointLight(new T.Color(...l.c), l.k * 3.2 * k, 7, 1.8); e.position.set(l.p[0], l.p[1] - .15, l.p[2]); scene.add(e); R.keyL = e; R.keyK = e.intensity; own.push(e); return e; };
  // 1: lamps on. 0: off, only the light of the windows is left
  R.level = k => { k = clamp(k); for (const m of mats) m.userData.lamp.value = k; for (const s of R.shades || []) { s.sm.color.copy(s.c).multiplyScalar(.015 + .985 * k); s.sp.material.color.copy(s.h).multiplyScalar(k); } if (R.keyL) R.keyL.intensity = R.keyK * k; };
  R.drop = () => { for (const e of own) { e.parent?.remove(e); e.traverse?.(c => { c.geometry?.dispose?.(); }); } for (const m of mats) m.dispose(); };
  return R;
}
