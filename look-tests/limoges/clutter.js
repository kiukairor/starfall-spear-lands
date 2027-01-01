// Small true things near the path (pilot of the new look): one kit for every place.
// Each shape is built once and drawn as many copies (InstancedMesh): one draw call for each kind of thing, whatever their number.
//   flat stickers that only darken what lies under them: damp, oil, cracks, tar seams, tyre marks, streaks under gutters, moss (`stain`)
//   flat cut-outs that take light: leaves, paper, iron covers, gum, sandals, footprints (`flat`)
//   things: bins, crates, bags, cones, cartons, buckets, brooms, bollards, down pipes, firewood, straw bales (`thing`), wires (`wire`)
// A place gives a list of spots and a seed: `clutter2('street', { scene, W, at })`. Only with the new look (look2For): else nothing is made at all.
// Everything is drawn by code here: no brand, no logo, no real name. How to bring it to a new place: add one function to PLACES below, and one line in the place.
import * as T from './lib/three.module.min.js';
import { V, Build, rng, noise, clamp, mix, canvas, pic } from './kit.js';
import { look2For } from './look2.js'; import { patina2 } from './patina.js'; import { Night } from './site.js';
const CELL = { leafA: 0, leafB: 1, leaves: 2, paper: 3, oil: 4, damp: 5, crack: 6, gum: 7, cover: 8, grate: 9, tar: 10, streak: 11, moss: 12, tyre: 13, prints: 14, zori: 15 };
// ---- the sheet of stickers, 4 x 4, drawn once
function atlas() {
  const R = rng(97), S = 256;
  return canvas(1024, 1024, g => { const cell = (k, f) => { g.save(); g.translate((k % 4) * S, (k >> 2) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(); g.restore(); }, blot = (x, y, r, col, n = 60, a = .10) => { for (let i = 0; i < n; i++) { const q = R() * 6.28, d = Math.pow(R(), .7) * r, rr = r * (.18 + R() * .42); const gr = g.createRadialGradient(x + Math.cos(q) * d, y + Math.sin(q) * d, 0, x + Math.cos(q) * d, y + Math.sin(q) * d, rr); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, S, S); } };
    const leaf = (x, y, l, a, kind, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); if (kind) { g.moveTo(0, l * .5); g.bezierCurveTo(l * .42, l * .3, l * .40, -l * .35, 0, -l * .5); g.bezierCurveTo(-l * .40, -l * .35, -l * .42, l * .3, 0, l * .5); } else { const P = [[0, .5], [.10, .22], [.42, .36], [.30, .10], [.50, -.06], [.24, -.10], [.30, -.42], [.08, -.24], [0, -.52]]; g.moveTo(0, l * .5); for (const [px, py] of P) g.lineTo(px * l, py * l); for (const [px, py] of [...P].reverse()) g.lineTo(-px * l, py * l); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(70,45,25,.55)'; g.lineWidth = Math.max(1, l * .018); g.beginPath(); g.moveTo(0, l * .62); g.lineTo(0, -l * .45); for (const s of [-1, 1]) for (const t of [.25, 0, -.22]) { g.moveTo(0, l * t); g.lineTo(s * l * .28, l * (t - .16)); } g.stroke(); g.restore(); };
    cell(CELL.leafA, () => { leaf(128, 128, 210, .3, 0, '#e8d2b4'); blot(150, 110, 60, '80,50,30', 14, .10); });
    cell(CELL.leafB, () => { leaf(128, 128, 220, -.4, 1, '#e6d6b0'); blot(110, 150, 60, '70,50,20', 14, .10); });
    cell(CELL.leaves, () => { for (let i = 0; i < 7; i++) leaf(50 + R() * 156, 50 + R() * 156, 58 + R() * 36, R() * 6.28, i % 2, `rgb(${200 + R() * 50 | 0},${170 + R() * 50 | 0},${120 + R() * 50 | 0})`); });
    cell(CELL.paper, () => { g.fillStyle = '#e9e6dc'; g.beginPath(); const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = 78 + R() * 34; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * .8); } g.closePath(); g.fill(); g.save(); g.clip(); for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(90,88,80,${.10 + R() * .14})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(20 + R() * 216, 20 + R() * 216); g.lineTo(20 + R() * 216, 20 + R() * 216); g.stroke(); } for (let j = 0; j < 6; j++) { g.fillStyle = 'rgba(60,60,64,.35)'; g.fillRect(84, 92 + j * 13, 60 + R() * 34, 3); } g.restore(); });
    cell(CELL.oil, () => { blot(128, 128, 74, '8,8,10', 90, .16); blot(120, 136, 36, '4,4,6', 40, .22); });
    cell(CELL.damp, () => { blot(128, 128, 92, '96,92,84', 90, .07); });
    cell(CELL.crack, () => { g.strokeStyle = 'rgba(12,12,12,.85)'; const run = (x, y, a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < l; i++) { a += (R() - .5) * .9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (w > 1.2 && R() < .16) run(x, y, a + (R() < .5 ? .8 : -.8), l * .4 | 0, w * .6); } g.stroke(); }; run(10, 120 + R() * 20, 0, 27, 2.6); });
    cell(CELL.gum, () => { for (let i = 0; i < 11; i++) { const x = 30 + R() * 196, y = 30 + R() * 196, r = 7 + R() * 9, v = 18 + R() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 2},.80)`; g.beginPath(); g.ellipse(x, y, r, r * (.7 + R() * .3), R() * 3, 0, 7); g.fill(); } });
    cell(CELL.cover, () => { g.fillStyle = '#2b2927'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = '#4a4540'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.strokeStyle = '#161514'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); g.save(); g.beginPath(); g.arc(128, 128, 96, 0, 7); g.clip(); for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) { g.fillStyle = (i + j) % 2 ? '#3d3935' : '#1d1b1a'; g.fillRect(30 + i * 14, 30 + j * 14, 11, 11); } g.restore(); for (const a of [.6, 3.74]) { g.fillStyle = '#0c0b0b'; g.beginPath(); g.ellipse(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78, 10, 5, a + 1.57, 0, 7); g.fill(); } blot(128, 128, 120, '120,70,30', 50, .05); });
    cell(CELL.grate, () => { g.fillStyle = '#2a2826'; g.fillRect(14, 14, 228, 228); g.strokeStyle = '#4b4640'; g.lineWidth = 6; g.strokeRect(20, 20, 216, 216); g.fillStyle = '#060606'; for (let i = 0; i < 7; i++) for (const y of [36, 134]) g.fillRect(38 + i * 27, y, 15, 86); blot(128, 128, 120, '120,70,30', 50, .05); });
    cell(CELL.tar, () => { g.strokeStyle = 'rgba(6,6,7,.92)'; g.lineCap = 'round'; for (const [y0, w] of [[96, 15], [170, 9]]) { g.lineWidth = w; g.beginPath(); g.moveTo(-10, y0); for (let x = 0; x <= 270; x += 18) g.lineTo(x, y0 + Math.sin(x * .05 + y0) * 12 + (R() - .5) * 8); g.stroke(); } });
    cell(CELL.streak, () => { for (let i = 0; i < 9; i++) { const x = 40 + R() * 176, w = 8 + R() * 22, l = 120 + R() * 130, gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(70,66,56,.55)'); gr.addColorStop(1, 'rgba(70,66,56,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, 0); g.lineTo(x + w / 2, 0); g.lineTo(x + w * .15 + (R() - .5) * 10, l); g.lineTo(x - w * .15, l); g.fill(); } blot(128, 18, 120, '70,70,56', 40, .08); });
    cell(CELL.moss, () => { for (let i = 0; i < 420; i++) { const a = R() * 6.28, d = Math.pow(R(), .6) * 105, r = 2 + R() * 7; g.fillStyle = `rgba(${118 + R() * 40 | 0},${140 + R() * 40 | 0},${78 + R() * 30 | 0},${.25 + R() * .3})`; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * .55, r, 0, 7); g.fill(); } });
    cell(CELL.tyre, () => { for (const x of [58, 170]) for (let y = 0; y < 256; y += 9) { const a = .55 * Math.sin(y / 256 * 3.14) * (.6 + R() * .4); g.fillStyle = `rgba(8,8,9,${a})`; g.fillRect(x, y, 30, 5); g.fillRect(x + 3, y + 5, 8, 4); g.fillRect(x + 19, y + 5, 8, 4); } });
    cell(CELL.prints, () => { const foot = (x, y, s) => { g.fillStyle = 'rgba(16,14,12,.62)'; g.beginPath(); g.ellipse(x, y, 26, 46, s * .12, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - s * 3, y + 64, 21, 26, 0, 0, 7); g.fill(); }; foot(84, 70, -1); foot(172, 150, 1); });
    cell(CELL.zori, () => { for (const [x, a] of [[84, -.10], [172, .12]]) { g.save(); g.translate(x, 128); g.rotate(a); g.fillStyle = '#b79a5e'; g.beginPath(); g.ellipse(0, 0, 36, 92, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,50,20,.5)'; g.lineWidth = 2; for (let y = -84; y < 88; y += 7) { g.beginPath(); g.moveTo(-34, y); g.lineTo(34, y); g.stroke(); } g.strokeStyle = '#1a1412'; g.lineWidth = 7; g.beginPath(); g.moveTo(-30, -2); g.lineTo(0, -52); g.lineTo(30, -2); g.stroke(); g.restore(); } });
  });
}
// ---- the shapes, each built once. Front is +z, the foot is at y = 0
const SHAPES = {
  bin(b) { const w = .50, d = .58, h = .90; b.color(.070, .100, .085).box(w, h - .10, d, 0, .10 + (h - .10) / 2, 0); b.color(.090, .125, .105).box(w + .04, .05, d + .05, 0, h + .025, .01).box(w * .7, .03, .04, 0, h - .05, d / 2 + .03); b.color(.03, .03, .03); for (const s of [-1, 1]) b.at(s * (w / 2 - .03), .10, -d / 2 + .06, 0, 0, Math.PI / 2).lathe([[.001, .025], [.095, .025], [.10, 0], [.095, -.025], [.001, -.025]], 10).at(); b.color(.05, .06, .055).box(w * .8, .03, .03, 0, h - .06, -d / 2 - .035); },
  crate(b) { const w = .52, h = .30, d = .36, t = .012; b.color(.50, .37, .22); for (let i = 0; i < 4; i++) b.box(w, t, d / 4 - .012, 0, t / 2 + .004, -d / 2 + d / 8 + i * d / 4); for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) b.box(w, .07, t, 0, .05 + j * .10, s * (d / 2 - t / 2)); for (let j = 0; j < 3; j++) b.box(t, .07, d, s * (w / 2 - t / 2), .05 + j * .10, 0); } b.color(.40, .29, .17); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.03, h, .03, sx * (w / 2 - .028), h / 2, sz * (d / 2 - .028)); },
  bag(b) { b.color(.035, .036, .04).sheet(12, 8, (u, v) => { const a = u * 6.28319, q = clamp(v) * 3.14159, r = .30 * (1 + .22 * (noise(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + v * 5) - .5)), s = Math.sin(q), y = .25 - Math.cos(q) * .25 * (v > .5 ? 1.25 : 1); return [Math.cos(a) * r * s, Math.max(.004, y), Math.sin(a) * r * s * .9]; }, 1, 1, true); b.lathe([[.03, .52], [.05, .60], [.02, .63]], 6); },
  cone(b) { b.color(.80, .22, .04).turn([[.035, .70], [.055, .42], [.075, .42], [.075, .30], [.105, .30], [.150, .03]], 14, 1, 1); b.color(.82, .80, .74).turn([[.056, .421], [.076, .421], [.076, .299], [.106, .299]], 14, 1, 1); b.color(.10, .10, .10).box(.36, .03, .36, 0, .015, 0); },
  carton(b) { const w = .46, h = .30, d = .36; b.color(.52, .40, .26).box(w, h, d, 0, h / 2, 0); b.color(.46, .35, .22).box(w * .98, .006, d * .5, 0, h + .004, d * .24).at(0, h, -d / 2, 0, -1.1).box(w * .98, .006, d * .5, 0, 0, -d * .25).at(); b.color(.62, .55, .42).box(w + .004, .05, .05, 0, h * .5, d / 2 - .02); },
  bucket(b) { b.color(.42, .30, .17).turn([[.135, .30], [.12, 0]], 14, 2, 1).sheet(14, 1, (u, v) => { const a = u * 6.28319, r = mix(.108, .123, v); return [Math.cos(a) * r, .012 + v * .288, Math.sin(a) * r]; }); b.sheet(14, 1, (u, v) => { const a = u * 6.28319; return [Math.cos(a) * .116 * v, .03, Math.sin(a) * .116 * v]; }, 1, 1, true); b.color(.07, .06, .05); for (const y of [.06, .24]) b.turn([[.128 + y * .05, y + .012], [.128 + y * .05, y - .012]], 14, 1, 1); b.color(.30, .22, .12); const P = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; P.push(V(Math.cos(a) * .13, .30 + Math.sin(a) * .14, 0)); } b.tube(P, .008, 5); },
  broom(b) { b.color(.50, .40, .20).tube([V(0, .34, 0), V(0, 1.55, 0)], .014, 6); b.color(.34, .26, .13); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; b.tube([V(0, .40, 0), V(Math.cos(a) * .10, .02, Math.sin(a) * .07)], [.022, .006], 4); } b.color(.10, .08, .06).turn([[.034, .42], [.034, .36]], 8, 1, 1); },
  bollard(b) { b.color(.055, .06, .062).turn([[.001, .95], [.05, .94], [.075, .88], [.05, .84], [.055, .78], [.07, .74], [.062, .20], [.09, .14], [.10, 0]], 12, 1, 1); },
  pipe(b) { b.color(.16, .17, .17).tube([V(0, 0.18, 0), V(0, 1, 0)], .05, 8); b.tube([V(0, .20, 0), V(0, .08, .09), V(0, .05, .17)], .05, 8); b.color(.09, .09, .09); for (const y of [.35, .85]) b.box(.16, .025, .03, 0, y, -.045); },
  logs(b) { let k = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - (j % 2); i++) { const r = .055 + noise(i * 3.1, j * 7.7) * .02, x = (i - 2.5 + (j % 2) * .5) * .135, y = .065 + j * .115, z = (noise(i, j + 9) - .5) * .06; b.color(.30 + .1 * noise(k, 2), .20 + .07 * noise(k, 5), .11); b.tube([V(x, y, z - .22), V(x, y, z + .22)], r, 7); b.color(.62, .48, .30); for (const s of [-1, 1]) b.at(x, y, z + s * .22, 0, s * Math.PI / 2).sheet(7, 1, (u, v) => [Math.cos(u * 6.28319) * r * v, 0, Math.sin(u * 6.28319) * r * v], 1, 1, s > 0).at(); k++; } },
  bale(b) { b.color(.60, .50, .28).at(0, .21, 0, 0, 0, Math.PI / 2).lathe([[.001, .34], [.19, .34], [.21, .30], [.21, -.30], [.19, -.34], [.001, -.34]], 14, 3, 1).at(); b.color(.30, .23, .12); for (const x of [-.2, 0, .2]) b.at(x, .21, 0, 0, 0, Math.PI / 2).turn([[.216, .012], [.216, -.012]], 14, 1, 1).at(); },
};
const geo = n => { const b = new Build(), soft = Build.soft; Build.soft = false; SHAPES[n](b); Build.soft = soft; return b.geo(); };
const O = new T.Object3D(), C = new T.Color();
// ---- the kit for one place
export function makeKit(scene, W, seed = 1) {
  const R = rng(seed), tex = pic(atlas(), { clamp: 1 }), made = [], lists = { stain: [], flat: [], thing: {}, wire: [] }; tex.anisotropy = 8;
  const K = { R, CELL,
    // a sticker that darkens: x, z, size; o: { y, ry, sx (length), c [r,g,b], k strength, wall: the way the wall looks (then y is its middle) }
    stain(cell, x, z, s, o = {}) { lists.stain.push({ cell: CELL[cell], x, z, s, ...o }); return K; },
    flat(cell, x, z, s, o = {}) { lists.flat.push({ cell: CELL[cell], x, z, s, ...o }); return K; },
    thing(name, x, z, ry = 0, o = {}) { (lists.thing[name] ||= []).push({ x, z, ry, ...o }); return K; },
    // a wire that hangs between two points
    wire(a, b, sag = .25, r = .012) { lists.wire.push([a, b, sag, r]); return K; },
    scatter(n, f) { for (let i = 0; i < n; i++) f(R, i); return K; },
    done() {
      const put = (m, e) => { O.position.set(e.x, e.y || 0, e.z); if (e.wall !== undefined) { O.rotation.set(Math.PI / 2, e.wall, 0, 'YXZ'); O.scale.set(e.sx || e.s, 1, e.sz || e.s); } else { O.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0, 'YXZ'); O.scale.set(e.sx || e.s || 1, e.sy || e.s || 1, e.sz || e.s || 1); } O.updateMatrix(); return O.matrix; };
      const quad = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      if (lists.stain.length) { const L = lists.stain, g = quad.clone(), cells = new Float32Array(L.length), tint = new Float32Array(L.length * 4); L.forEach((e, i) => { cells[i] = e.cell; tint.set([...(e.c || [1, 1, 1]), e.k ?? 1], i * 4); }); g.setAttribute('aCell', new T.InstancedBufferAttribute(cells, 1)); g.setAttribute('aTint', new T.InstancedBufferAttribute(tint, 4));
        const m = new T.ShaderMaterial({ uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendEquation: T.AddEquation, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: `attribute float aCell; attribute vec4 aTint; varying vec2 vU,vQ; varying vec4 vT; void main(){ vQ=uv; vU=(uv+vec2(mod(aCell,4.),3.-floor(aCell/4.)))*.25; vT=aTint; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`, fragmentShader: `uniform sampler2D map; varying vec2 vU,vQ; varying vec4 vT; void main(){ vec4 t=texture2D(map,vU); vec2 e=smoothstep(vec2(0.),vec2(.10),vQ)*smoothstep(vec2(1.),vec2(.90),vQ); float a=clamp(t.a*vT.a,0.,1.)*e.x*e.y; gl_FragColor=vec4(mix(vec3(1.),pow(t.rgb,vec3(2.2))*vT.rgb,a),1.); }` });
        const e = new T.InstancedMesh(g, m, L.length); L.forEach((q, i) => e.setMatrixAt(i, put(e, { y: .004, ...q }))); e.castShadow = e.receiveShadow = false; e.userData.soft = 1; e.renderOrder = 1; made.push(e); }
      if (lists.flat.length) { const L = lists.flat, g = quad.clone(), cells = new Float32Array(L.length); L.forEach((e, i) => { cells[i] = e.cell; }); g.setAttribute('aCell', new T.InstancedBufferAttribute(cells, 1));
        const m = new T.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .62, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=(uv+vec2(mod(aCell,4.),3.-floor(aCell/4.)))*.25;'); }; m.customProgramCacheKey = () => 'clutter-flat';
        const e = new T.InstancedMesh(g, m, L.length); L.forEach((q, i) => { e.setMatrixAt(i, put(e, { y: .008, ...q })); e.setColorAt(i, C.setRGB(...(q.c || [1, 1, 1]))); }); e.castShadow = false; e.receiveShadow = true; e.userData.soft = 1; made.push(e); }
      const body = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
      for (const n in lists.thing) { const L = lists.thing[n], e = new T.InstancedMesh(geo(n), body, L.length); L.forEach((q, i) => { e.setMatrixAt(i, put(e, q)); e.setColorAt(i, C.setRGB(...(q.c || [1, 1, 1]))); }); e.castShadow = e.receiveShadow = true; if (L[0].soft) e.userData.soft = 1; made.push(e); }
      if (lists.wire.length) { const b = new Build().color(.03, .03, .032); for (const [p, q, sag, r] of lists.wire) { const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12, v = p.clone().lerp(q, t); v.y -= sag * 4 * t * (1 - t); P.push(v); } b.tube(P, r, 5); } const e = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); e.userData.soft = 1; made.push(e); }
      for (const e of made) { e.userData.look2 = 1; scene.add(e); if (e.userData.soft) W.soft?.push(e); }
      return made;
    } };
  return K;
}
// ---- the three pilot places: what lies where
const PLACES = {
  // the old town after the rain: wet leaves, drains in the channel, damp at the foot of the walls, bins, crates at the shops, down pipes, wires between the houses
  street(K, { at, W }) { const R = K.R, L = (s, l) => at(s, l), HALF = 2.95, YEL = [[.86, .66, .20], [.70, .44, .12], [.52, .36, .14], [.80, .74, .30], [.46, .24, .09]];
    K.scatter(230, (R, i) => { const s = -6 + R() * 72, edge = R() < .62, l = edge ? (R() < .5 ? -1 : 1) * (HALF - .12 - Math.pow(R(), 1.8) * 1.3) : (R() - .5) * 4.6, p = L(s, l); K.flat(R() < .6 ? 'leafB' : 'leafA', p.x, p.z, .07 + R() * .06, { ry: R() * 6.28, c: YEL[R() * 5 | 0], rx: (R() - .5) * .10, rz: (R() - .5) * .10 }); });
    K.scatter(110, R => { const a = R() * 6.28, d = Math.sqrt(R()) * 3.4, p = L(25.3 + Math.cos(a) * d, -5.0 + Math.sin(a) * d * .8); K.flat(R() < .5 ? 'leafB' : 'leafA', p.x, p.z, .07 + R() * .06, { ry: R() * 6.28, c: YEL[R() * 5 | 0] }); });
    for (const s of [2.5, 14, 27, 38.5, 50, 62]) { const p = L(s, 0); K.flat('grate', p.x, p.z, .42, { ry: p.h, y: .006 }); K.stain('damp', p.x, p.z, 1.5, { ry: p.h, sx: 1.1, sz: 2.4, k: .9 }); }
    for (const [s, l] of [[9, 1.1], [33, -1.3], [45.5, .9]]) { const p = L(s, l); K.flat('cover', p.x, p.z, .62, { ry: R() * 6, y: .006 }); }
    K.scatter(56, R => { const s = -6 + R() * 72, sd = R() < .5 ? -1 : 1, p = L(s, sd * (HALF - .30)); K.stain(R() < .3 ? 'moss' : 'damp', p.x, p.z, 1, { ry: p.h, sx: .7 + R() * .5, sz: 1.6 + R() * 1.6, k: .75 + R() * .25 }); });
    K.scatter(16, R => { const p = L(R() * 64, (R() - .5) * 4); K.stain('crack', p.x, p.z, 1.1 + R() * .9, { ry: R() * 6.28, k: .55 }); });
    K.scatter(7, R => { const p = L(2 + R() * 60, (R() < .5 ? -1 : 1) * (1.6 + R() * 1.1)); K.flat('paper', p.x, p.z, .13 + R() * .06, { ry: R() * 6.28, c: [.78, .77, .72] }); });
    const PIPES = [[5.2, 1], [13.1, -1], [20.2, 1], [31.5, 1], [36.8, -1], [48.2, 1], [54.6, -1]]; for (const [s, sd] of PIPES) { const p = L(s, sd * (HALF - .06)); const q = L(s, sd * (HALF - .42)); K.stain('damp', q.x, q.z, 1, { ry: p.h, sx: 1.1, sz: .9, k: 1 }).stain('moss', q.x, q.z, .5, { ry: p.h + 1, k: .8 }); }
    for (const [s, sd, c] of [[18.6, -1, .9], [57.5, -1, 1]]) { const p = L(s, sd * (HALF - .40)); K.thing('bin', p.x, p.z, p.h + sd * Math.PI / 2 + (R() - .5) * .2, { c: [c, c, c] }); W.solid?.push([s, sd * (HALF - .40), .38]); }
    for (const [s, sd, n] of [[11.2, 1, 2], [30.4, -1, 1], [41.0, -1, 2], [52.0, 1, 1]]) for (let j = 0; j < n; j++) { const p = L(s + (j ? .08 : 0), sd * (HALF - .30)); K.thing('crate', p.x, p.z, p.h + sd * Math.PI / 2 + (R() - .5) * .3, { y: j * .305, c: [.8 + R() * .4, .8 + R() * .3, .8 + R() * .3] }); }
    for (const l of [-3.6, -4.8, -6.0]) { const p = L(21.9, l); K.thing('bollard', p.x, p.z, 0); }
    for (const [s, y, sag] of [[8.5, 6.4, .22], [22.5, 7.0, .3], [35, 6.2, .2], [47.5, 6.6, .26], [59, 6.3, .2]]) { const a = L(s, -HALF + .02), b = L(s + 1.2, HALF - .02); K.wire(V(a.x, y, a.z), V(b.x, y + .3, b.z), sag); }
    for (const [s0, s1, sd, y] of [[3, 12, 1, 4.6], [12, 20.5, 1, 4.75], [30, 41, -1, 4.5], [41, 50, -1, 4.7]]) { const a = L(s0, sd * (HALF - .03)), b = L(s1, sd * (HALF - .03)); K.wire(V(a.x, y, a.z), V(b.x, y, b.z), .10, .009); } },
  // the school on the hill, about 1650: nothing of iron or plastic. Firewood, straw bales, buckets, brooms, sandals at the step, wet footprints from the gate, moss and damp on the walls
  school(K) { const R = K.R;
    K.thing('logs', 10.72, -3.3, -Math.PI / 2).thing('logs', 10.72, -2.45, -Math.PI / 2).thing('logs', 10.70, -2.9, -Math.PI / 2, { y: .46, s: .8 });
    K.thing('bale', -12.75, 1.0, Math.PI / 2).thing('bale', -12.75, 1.78, Math.PI / 2).thing('bale', -12.7, 1.4, Math.PI / 2, { y: .40 }).thing('bale', 9.9, 9.9, .4);
    K.thing('bucket', 6.72, -4.62, .3).thing('bucket', 2.25, -6.28, 1.1).thing('bucket', -3.6, 10.6, 0).thing('bucket', -12.5, 2.7, 2, { rz: 1.5, y: .13 });
    K.thing('broom', 3.4, 11.12, 0, { rx: -.16, soft: 1 }).thing('broom', 10.96, 6.2, 0, { rz: .17, soft: 1 }).thing('broom', -3.25, 10.9, .4, { rx: -.2, soft: 1 });
    for (let i = 0; i < 5; i++) K.flat('zori', -6.6 + i * .62 + (R() - .5) * .1, -6.36 + (R() - .5) * .04, .30, { ry: Math.PI + (R() - .5) * .3, y: .012 });
    for (let i = 0; i < 9; i++) K.stain('prints', .35 + Math.sin(i * 1.3) * .10, 10.5 - i * .62, .58, { ry: Math.PI + (R() - .5) * .2, k: .85 * (1 - i / 11) });
    K.scatter(34, R => { const x = -13 + R() * 24; K.stain(R() < .5 ? 'moss' : 'damp', x, 11.12 - R() * .3, 1, { sx: 1.1 + R() * 1.2, sz: .6 + R() * .5, k: .9 }); });
    K.scatter(26, R => { const z = -11 + R() * 21; K.stain(R() < .5 ? 'moss' : 'damp', 10.92 - R() * .3, z, 1, { ry: 1.57, sx: 1.1 + R() * 1.2, sz: .6 + R() * .5, k: .9 }); });
    K.scatter(20, R => { const z = -3.5 + R() * 14; K.stain(R() < .5 ? 'moss' : 'damp', -13.3 + R() * .3, z, 1, { ry: 1.57, sx: 1.1 + R() * 1.2, sz: .6 + R() * .5, k: .9 }); });
    K.scatter(14, R => K.stain('streak', -12 + R() * 22, 11.27, 1, { wall: Math.PI, y: 1.05, sx: .8 + R() * .9, sz: 1.1, k: .32 + R() * .25 }));
    K.scatter(12, R => K.stain('streak', 11.07, -10 + R() * 20, 1, { wall: -Math.PI / 2, y: .95, sx: .8 + R() * .9, sz: 1.1, k: .32 + R() * .25 }));
    K.scatter(8, R => K.stain('streak', -13.47, -3 + R() * 13, 1, { wall: Math.PI / 2, y: 1.05, sx: .8 + R() * .9, sz: 1.1, k: .32 + R() * .25 })); },
  // New York, 1989: the street already has bags, boxes and leaves. New: iron covers, tar seams, oil and tyre marks, gum and cracks on the pavement, damp at the houses, crates and cones
  newyork(K) { const R = K.R, KY = .14;
    for (const [x, z, s] of [[-1.5, 2, .82], [2.3, -9.2, .82], [-3.1, -36, .82], [1.0, -47.5, .82], [0, -24, .9]]) { K.flat('cover', x, z, s, { ry: R() * 6, y: .006 }).stain('damp', x, z, 1.8, { k: .7 }); }
    for (const [x, z] of [[9.6, -3.1], [8.0, -37.6], [-9.2, -8.5], [10.4, -46]]) K.flat('grate', x, z, .5, { y: KY + .006, ry: 0 });
    K.scatter(22, R => { const x = (R() - .5) * 11, z = 18 - R() * 70; if (z < -19 && z > -29) return; K.stain('tar', x, z, 1, { ry: (R() < .7 ? 1.57 : 0) + (R() - .5) * .3, sx: 2.6 + R() * 3, sz: .9, k: .8 }); });
    K.scatter(34, R => { const sd = R() < .5 ? -1 : 1, z = 20 - R() * 72; K.stain('oil', sd * (4.6 + R() * 1.1), z, .5 + R() * .7, { ry: R() * 6, k: .55 + R() * .4 }); });
    K.scatter(8, R => K.stain('tyre', (R() - .5) * 9, -14 - R() * 4, 1, { ry: (R() - .5) * .25, sx: 1.6, sz: 4 + R() * 3, k: .5 }));
    K.scatter(120, R => { const sd = R() < .7 ? 1 : -1, x = sd * (6.7 + R() * 5.2), z = 22 - R() * 74; if (z < -19.4 && z > -28.6) return; K.stain('gum', x, z, .5 + R() * .5, { y: KY + .004, ry: R() * 6, k: .8 }); });
    K.scatter(40, R => { const sd = R() < .6 ? 1 : -1, x = sd * (6.8 + R() * 5), z = 22 - R() * 74; if (z < -19.4 && z > -28.6) return; K.stain('crack', x, z, 1 + R() * 1.2, { y: KY + .004, ry: R() * 6, k: .6 }); });
    K.scatter(46, R => { const sd = R() < .6 ? 1 : -1, z = 22 - R() * 74; if (z < -19.4 && z > -28.6) return; K.stain('damp', sd * (11.9 + R() * .3), z, 1, { y: KY + .004, sx: .8 + R() * .5, sz: 1.5 + R() * 1.5, k: .85 }); });
    K.scatter(16, R => { const sd = R() < .5 ? 1 : -1, z = 20 - R() * 70; if (z < -19.4 && z > -28.6) return; K.stain('damp', sd * (6.55 + R() * .2), z, 1, { y: KY + .004, ry: 1.57, sx: 1.8 + R() * 1.5, sz: .5, k: .9 }); });
    for (const [x, z, n] of [[11.85, -5.3, 3], [11.85, -32.4, 2], [-11.85, -12, 2]]) for (let j = 0; j < n; j++) K.thing('crate', x, z + (j === 2 ? .56 : 0), Math.sign(-x) * Math.PI / 2 + (R() - .5) * .25, { y: KY + (j === 1 ? .305 : 0), c: j ? [.20, .30, .55] : [.75, .16, .10] });
    K.thing('carton', 11.8, -6.4, -1.3, { y: KY }).thing('carton', 11.75, -33.3, -1.8, { y: KY, s: .85 }).thing('carton', -11.8, -13, 1.5, { y: KY });
    K.thing('cone', 9.15, -2.7, 0, { y: KY }).thing('cone', 10.1, -3.45, 1, { y: KY }).thing('cone', 9.3, -3.75, 2, { y: KY + .10, rx: 1.45 }); },
};
// ---- a place calls this once, after its own things are built. o: { scene, W, at (old town: along the street) }
export function clutter2(id, o) {
  if (!look2For(id) || !PLACES[id] || Night.on) return null; o.scene.userData.look2 = 1;
  const K = makeKit(o.scene, o.W, { street: 41, school: 7, newyork: 412 }[id] || 1); patina2(id, o); PLACES[id](K, o); const made = K.done(); (o.W.clutter ||= []).push(...made); return made;
}
