// The hero: a girl or a boy, the colour of the skin, the style. The player chooses once, at the very beginning, and may change it later from the menu.
// Everything that follows from the choice is in this file. A chapter never knows more than "give me the hero":
//   Person.make('hero')   the hero in the hoodie          Person.make('hot')   the hero in warm places
//   Person.make('elder')  the hero grown up: Tonton, or Tata when the hero is a girl
//   Hero.girl, Hero.name('Tonton'), Hero.words(line)       for texts
// Whoever has never chosen gets the hero as he always was: the same body, the same pictures, nothing painted.
import * as T from './lib/three.module.min.js';
import { V, clamp, Build } from './kit.js';
import { HER } from './hero-words.js';

const KEY = 'starfall-hero';
// five natural tones: the colour of a cheek in daylight. Number 3 is the boy as he always was, number 0 the girl as her pictures are
export const SKINS = [[224, 172, 140], [198, 144, 106], [158, 104, 74], [112, 70, 50], [90, 57, 42]];
// three styles of the same family: a hoodie, dark trousers, headphones. [name, hoodie, trousers, small things (shoes, hair tie)]. null = as it is
export const STYLES = [['Grey', null, null, null], ['Night', [74, 78, 88], [120, 122, 126], [176, 44, 38]], ['Sand', [186, 172, 146], [52, 62, 84], [38, 132, 130]]];
const HAIR = [null, [92, 62, 40], [50, 36, 28], [27, 22, 20], [24, 20, 19]];
const PLAIN = { girl: 0, skin: 3, style: 0 }, ok = c => c && [0, 1].includes(c.girl) && SKINS[c.skin] && STYLES[c.style];
let mine = null, trial = null; try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (ok(c)) mine = { girl: c.girl, skin: c.skin, style: c.style }; } catch { }
const now = () => trial || mine || PLAIN, keyOf = c => (c.girl ? 'g' : 'b') + c.skin + c.style;
// the second versions of texts, for a girl (hero-words.js). A tip may come as "Papi: the line"
const HERS = new Map(HER.map(r => [r[1], r[2]])); let shown = 0;
const hers = t => { const u = HERS.get(t); if (u !== undefined) return u; const m = /^([^:]{2,20}): (.+)$/s.exec(t), w = m && HERS.get(m[2]); return m && w !== undefined ? m[1] + ': ' + w : t; };
export const Hero = {
  get chosen() { return !!mine; }, get now() { return { ...now() }; }, get girl() { return !!now().girl; }, key: () => keyOf(now()),
  // the hero as he always was is never written down: whoever takes him has not chosen, and stays with everything as it always was
  set(c) { if (!ok(c)) return; const plain = keyOf(c) === keyOf(PLAIN); mine = plain ? null : { girl: c.girl, skin: c.skin, style: c.style }; try { if (plain) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(mine)); localStorage.setItem(KEY + '-asked', '1'); } catch { } },
  // the older hero is called Tonton by everybody; for a girl it is Tata
  name: n => now().girl && n === 'Tonton' ? 'Tata' : n,
  // a text for this hero: its second version when the hero is a girl, else the text itself. For what is spoken and for what is shown
  words: t => now().girl && typeof t === 'string' ? hers(t) : t,
  // the screen follows by itself: every text that appears on the page is looked up once (names, lines, answers, goals, tips, titles, notes in the case file)
  // The race in Tokyo is a page of its own: for a girl it is opened with her=1, and then it takes her lines out of voice-race-her.json (never the boy's voice on her)
  show() { if (shown || typeof MutationObserver === 'undefined') return; shown = 1;
    const fix = n => { if (n.nodeType === 3) { const t = n.nodeValue, u = hers(t); if (u !== t) n.nodeValue = u; } else if (n.nodeType === 1) { if (n.id === 'race' && /&voice=/.test(n.src) && !/&her=1/.test(n.src)) n.src += '&her=1'; if (!/^(SCRIPT|STYLE|CANVAS|IFRAME)$/.test(n.tagName)) for (const c of n.childNodes) fix(c); } };
    new MutationObserver(L => { if (!now().girl) return; for (const m of L) { if (m.type === 'characterData') fix(m.target); else for (const n of m.addedNodes) fix(n); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); },
  // whose recording a speaker uses: the girl and Tata have their own (voices.py), never the boy's or Tonton's
  voice: who => !now().girl ? who : who === 'You' ? 'You (girl)' : who === 'Tonton' ? 'Tata' : who === 'The man' ? 'The woman' : who,
};

// ---- pictures: skin, hair and cloth are painted over the pictures of the body, once for each choice
const img = n => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('no picture ' + n)); i.src = 'data/' + n; });
const kept = {};
// The pictures of a body carry their own light and dark: a bright cheek, dark sides, a dark neck; and a face is darker than a hand. Painted lighter, that turns into patches.
// So the skin is taken apart: `soft` is a blurred picture of the skin alone (its light and dark), and what is left is the fine grain (pores, lips, brows).
// `ref` is how bright the lit skin of this picture is (nine tenths of it are darker): that is what becomes the chosen tone, in a face as on a hand.
// A lighter skin keeps only a little of the old light and dark (e below 1), a darker one gets more of it (e above 1), so that a dark face still has a shape in a dim room.
const LEVEL = [.92, .89, .86, .84, .92], WARM = [.86, 1, 1.12], LIP = [.03, -.10, -.09], MOUTH = [1017, 828, 116, 30, 28, 1024, 878, 46, 38];
const tone = (base, to, up = 1) => { const k = (LEVEL[SKINS.indexOf(to)] || .86) * up, t = to.map(v => v * k); return { to: t, lum: t[0] * .3 + t[1] * .59 + t[2] * .11, head: Math.min(1.2, (255 / Math.max(...t) - 1) * .9 + .05) }; };
function soft(a, m) { const S = 256, n = S * S, mk = i => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, S, S); return g.getImageData(0, 0, S, S).data; }, A = mk(a), M = mk(m), q = [0, 1, 2, 3].map(() => new Float32Array(n)), t = new Float32Array(n), mean = [0, 0, 0]; let all = 0;
  for (let i = 0; i < n; i++) { const w = M[i * 4] / 255; q[3][i] = w; all += w; for (let c = 0; c < 3; c++) { q[c][i] = A[i * 4 + c] * w; mean[c] += A[i * 4 + c] * w; } } for (let c = 0; c < 3; c++) mean[c] /= all || 1;
  const R = 5, box = (f, dx) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (let k = -R; k <= R; k++) { const xx = dx ? Math.min(S - 1, Math.max(0, x + k)) : x, yy = dx ? y : Math.min(S - 1, Math.max(0, y + k)); v += f[yy * S + xx]; } t[y * S + x] = v / (2 * R + 1); } f.set(t); };
  for (const f of q) { box(f, 1); box(f, 0); box(f, 1); box(f, 0); } const low = new Float32Array(n * 3), lit = []; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) low[i * 3 + c] = (q[c][i] + .03 * mean[c]) / (q[3][i] + .03); if (M[i * 4] > 127) lit.push(low[i * 3] * .3 + low[i * 3 + 1] * .59 + low[i * 3 + 2] * .11); }
  lit.sort((x, y) => x - y); return { S, low, ref: lit.length ? lit[Math.floor(lit.length * .9)] : 100 }; }
async function paint(file, maskFile, o) {
  const [a, m] = await Promise.all([img(file), img(maskFile)]), w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'), mv = document.createElement('canvas'); cv.width = mv.width = w; cv.height = mv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }), gm = mv.getContext('2d', { willReadFrequently: true }); g.drawImage(a, 0, 0); gm.drawImage(m, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), d = im.data, k = gm.getImageData(0, 0, w, h).data, f = o.skin, H = o.hair, Z = o.zone, tmp = [0, 0, 0], sf = f && soft(a, m), S = sf?.S, low = sf?.low, fx = S / w, fy = S / h, far = f ? Math.log(f.lum / sf.ref) : 0, pe = far > 0 ? 1 - .75 * Math.min(1, far / .9) : 1 + .5 * Math.min(1, -far / .9);
  // a lighter skin on a face that was photographed dark: the lips were lighter than the skin around them and the hair under the lip was black. o.lip = [x, y of the line of the mouth, half width, upper lip, lower lip, x, y, half width, half height of the hair under it], in points of a picture of 2048
  const LP = o.lip, sc = w / 2048, lipK = LP && far > 0 ? Math.min(1, far / .45) : 0, dk = lipK ? .9 - .2 * Math.min(1, far / .9) : .9;
  for (let i = 0; i < d.length; i += 4) { let s = k[i] / 255, lu = 0, pu = 0; const hr = k[i + 1] / 255, z = k[i + 2];
    if (lipK) { const x = (i >> 2) % w / sc, y = ((i >> 2) / w | 0) / sc, dx = (x - LP[0]) / LP[2]; if (dx > -1 && dx < 1 && y > LP[1] - LP[3] && y < LP[6] + LP[8]) { const dy = y - LP[1], ry = (dy < 0 ? LP[3] : LP[4]) * (1 - dx * dx); lu = ry > 1 ? clamp((1 - Math.abs(dy) / ry) * 2.5) * lipK : 0; pu = clamp((1 - Math.hypot((x - LP[5]) / LP[7], (y - LP[6]) / LP[8])) * 2.5) * lipK; if (pu > s) s = pu; } }
    if (s < .02 && hr < .02 && z < 24) continue; let r = d[i], gg = d[i + 1], b = d[i + 2];
    if (f && s > .02) { const p = i >> 2, X = Math.min(S - 1.001, Math.max(0, (p % w + .5) * fx - .5)), Y = Math.min(S - 1.001, Math.max(0, ((p / w | 0) + .5) * fy - .5)), x0 = X | 0, y0 = Y | 0, u = X - x0, v = Y - y0, j = (y0 * S + x0) * 3, j2 = j + S * 3; let L = 0;
      for (let c = 0; c < 3; c++) { tmp[c] = Math.max(4, (low[j + c] * (1 - u) + low[j + 3 + c] * u) * (1 - v) + (low[j2 + c] * (1 - u) + low[j2 + 3 + c] * u) * v); L += tmp[c] * (c ? c === 1 ? .59 : .11 : .3); }
      const rL = Math.min(3.2, Math.max(.12, (r * .3 + gg * .59 + b * .11) / Math.max(4, L))); let Sx = Math.pow(Math.min(1.6, Math.max(.25, L / sf.ref)), pe) * (rL < 1 ? Math.pow(rL, dk) : rL); if (lu) Sx += (Math.pow(Sx, .3) * .9 - Sx) * lu; if (pu && Sx < .96) Sx += (.96 - Sx) * pu * .9; if (Sx > 1) Sx = 1 + f.head * (1 - Math.exp(-(Sx - 1) / f.head));
      for (let c = 0; c < 3; c++) { const v0 = c ? c === 1 ? gg : b : r, ch = 1 + (Math.pow(Math.min(2, Math.max(.5, v0 / tmp[c] / rL)), .8) - 1) * (1 - pu); tmp[c] = Math.min(255, f.to[c] * (Sx < 1 ? Math.pow(Sx, WARM[c]) : Sx) * ch * (1 + LIP[c] * lu)); }
      r += (tmp[0] - r) * s; gg += (tmp[1] - gg) * s; b += (tmp[2] - b) * s; }
    if (H && hr > .02) { const L = (r * .3 + gg * .59 + b * .11) / (o.hairL || 100), q = Math.min(1.55, L ** .75); r += (H[0] * q - r) * hr; gg += (H[1] * q - gg) * hr; b += (H[2] * q - b) * hr; }
    if (Z && z >= 24) { const j = z > 190 ? 0 : z > 96 ? 1 : 2, c = Z[j]; if (c) { const L = (r * .3 + gg * .59 + b * .11) / (o.zoneL?.[j] || 120), q = Math.min(2.2, .25 + .75 * L), u = j ? clamp((z - (j === 1 ? 96 : 24)) / 30) : clamp((z - 190) / 40); r += (c[0] * q - r) * u; gg += (c[1] * q - gg) * u; b += (c[2] * q - b) * u; } }
    d[i] = r; d[i + 1] = gg; d[i + 2] = b; }
  if (o.eye) { const [ex, ey, er, col] = o.eye, s = w / 2048; for (let y = Math.floor((ey - er) * s); y < (ey + er) * s; y++) for (let x = Math.floor((ex - er) * s); x < (ex + er) * s; x++) { const q = Math.hypot(x / s - ex, y / s - ey) / er; if (q >= 1) continue; const i = (y * w + x) * 4, L = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 110, u = clamp((1 - q) * 4) * .86; for (let c = 0; c < 3; c++) d[i + c] += (col[c] * L - d[i + c]) * u; } }
  g.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.flipY = true; t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
const painted = (id, file, mask, o) => kept[id] ||= paint(file, mask, o);
// what each body is: its files, the cheek of its pictures, how bright its hair and its cloth are
const BASE = { boy: [112, 70, 50], girl: [217, 156, 124], man: [128, 84, 60], woman: [221, 165, 135] };

// ---- the headphones, for a head that is not under a hood. gold: the old pair, mended with a line of gold
function phones(out, o) { const { y, w, top, hz } = o, plain = (c, r = .6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), b = new Build(), arc = []; for (let i = 0; i <= 26; i++) { const a = -1.72 + i / 26 * 3.44; arc.push(V(Math.sin(a) * (w + .002), y + .010 + Math.cos(a) * (top - y - .004), hz)); }
  b.sheet(8, 60, (u, v) => { const k = clamp(v) * 26, i = Math.min(25, k | 0), q = arc[i].clone().lerp(arc[i + 1], k - i), a = u * 6.28319, r = V(q.x, q.y - y, 0).normalize(); return [q.x + r.x * Math.sin(a) * .008, q.y + r.y * Math.sin(a) * .008, q.z + Math.cos(a) * .017]; }, 1, 1, true); const band = b.mesh(plain('#15161a', .5)), c = new Build(), c2 = new Build(), S = o.s || .9;
  for (const s of [-1, 1]) { const q = (B2, prof) => { B2.at(s * w, y, hz, 0, 0, -s * Math.PI / 2).turn(prof.map(([r, e]) => [r * S, e * S]), 30).at(); }; q(c, [[.001, .030], [.030, .029], [.040, .022], [.043, .010], [.042, 0]]); q(c2, [[.044, .004], [.047, -.006], [.044, -.018], [.030, -.020], [.001, -.02]]); }
  const cups = c.mesh(new T.MeshStandardMaterial({ color: '#1b1c20', roughness: .28, metalness: .5 })), pads = c2.mesh(plain('#08080a', .85)), led = new Build(); for (const s of [-1, 1]) led.at(s * (w + .0305 * S), y, hz, 0, 0, -s * Math.PI / 2).lathe([[.018 * S, 0], [.0195 * S, .0008], [.021 * S, 0]], 26).at();
  const lm = led.mesh(new T.MeshStandardMaterial({ color: '#0b2a33', emissive: '#38d6ff', emissiveIntensity: 1.6 }), { cast: false }), g = new T.Group(); g.add(band, cups, pads, lm); out.stick(g, 'Head'); return g; }
// warm places: the hat of sand-coloured cloth, and the headphones around the neck (the same as the boy's, measured on her head)
function summer(out, tools) { const { pos, mat, n } = out.raw, B = out.B, ix = out.ix; let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, pos[i * 3 + 1]); top -= .012; let hx = 0, z0 = 9, z1 = -9; for (let i = 0; i < n; i++) if (mat[i] === 1 && pos[i * 3 + 1] > top - .11 && pos[i * 3 + 1] < top - .05 && pos[i * 3 + 2] > -.14) { hx = Math.max(hx, Math.abs(pos[i * 3])); z0 = Math.min(z0, pos[i * 3 + 2]); z1 = Math.max(z1, pos[i * 3 + 2]); }
  const cz = (z0 + z1) / 2, rz = (z1 - z0) / 2 + .007, rx = hx + .007, h = new Build(), y = Math.max(top - .088, B[ix.LEye].pos.y + .060); h.color(.34, .28, .185).sheet(56, 14, (u, v) => { const a = u * 6.28319, k = v < .62 ? 1 - .10 * v : (1 - .10 * v) * Math.sqrt(Math.max(0, 1 - ((v - .62) / .38) ** 2.0)); return [Math.sin(a) * rx * k, y + .096 * Math.min(1, v / .78) + .004 * Math.sin(v * 9 + a), cz + Math.cos(a) * rz * k]; }, 7, 2).sheet(64, 8, (u, v) => { const a = u * 6.28319, o = v * .046, w = .006 * Math.sin(a * 3 + 1) * v + .004 * Math.sin(a * 5) * v; return [Math.sin(a) * (rx + o), y + .004 - o * .62 + w, cz + Math.cos(a) * (rz + o)]; }, 9, 1); h.color(.055, .05, .045).sheet(56, 2, (u, v) => { const a = u * 6.28319; return [Math.sin(a) * (rx + .0025), y + .006 + v * .020, cz + Math.cos(a) * (rz + .0025)]; }, 7, .4);
  out.stick(h.mesh(tools.cloth(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }), '{ float k=texture2D(wv,vB.xy*9.+vB.z*7.).r; diffuseColor.rgb*=.70+.55*k; }')), 'Head');
  const N = B[ix.Neck].pos, b = new Build(), c = new Build(), Y0 = N.y + .012, W = .064, P = Array.from({ length: 27 }, (_, i) => { const a = -2.25 + i / 26 * 4.5; return V(Math.sin(a) * W, Y0 + .012 + .022 * Math.cos(a), N.z + .010 - Math.cos(a) * .070); }); b.tube(P, .0080, 9); for (const s of [-1, 1]) { const e = P[s > 0 ? 26 : 0]; c.at(e.x - s * .004, e.y - .028, e.z + .014, s * .55, Math.PI / 2 - .25, 0).lathe([[.001, .016], [.024, .015], [.033, .009], [.035, -.004], [.031, -.013], [.001, -.014]], 26).at(); }
  const g = new T.Group(); g.add(b.mesh(new T.MeshStandardMaterial({ color: '#15161a', roughness: .5 })), c.mesh(new T.MeshStandardMaterial({ color: '#1b1c20', roughness: .28, metalness: .5 }))); g.traverse(q => { if (q.isMesh) q.castShadow = true; }); out.stick(g, 'Spine2'); }
// her hoodie is THE hoodie of the hero: his cloth and his hood, cut for her body (tools/make/hoodie.py wrote data/girl_hoodie.json).
// Her own top is not drawn under it, her hair is tucked into the hood. st: the style. It answers how high the hood is
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); let hoodieFile = null;
async function hoodie(out, tools, st, si) {
  const d = await (hoodieFile ||= fetch('data/girl_hoodie.json').then(r => r.json())), F = s => new Float32Array(b64(s).buffer), pos = F(d.pos), cut = b64(d.cut), tk = new Uint16Array(b64(d.tuck).buffer), to = F(d.tuckTo), raw = out.raw;
  for (let i = 0; i < tk.length; i++) { raw.pos[tk[i] * 3] = to[i * 3]; raw.pos[tk[i] * 3 + 1] = to[i * 3 + 1]; raw.pos[tk[i] * 3 + 2] = to[i * 3 + 2]; }
  for (const m of out.parts) { if (!m) continue; const p = m.geometry.attributes.position; for (let i = 0; i < tk.length; i++) p.setXYZ(tk[i], to[i * 3], to[i * 3 + 1], to[i * 3 + 2]); p.needsUpdate = true; }
  const g0 = out.parts[0].geometry, ix = g0.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (!(cut[ix[i]] && cut[ix[i + 1]] && cut[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]); g0.setIndex(keep);
  const G = new T.BufferGeometry(), sw = b64(d.sw); for (let i = 0; i < d.count; i++) { let t = 0, b = 0; for (let k = 0; k < 4; k++) { t += sw[i * 4 + k]; if (sw[i * 4 + k] > sw[i * 4 + b]) b = k; } sw[i * 4 + b] += 255 - t; }
  G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(new Int8Array(b64(d.nor).buffer), 3, true)); G.setAttribute('uv', new T.BufferAttribute(F(d.uv), 2)); G.setAttribute('skinIndex', new T.BufferAttribute(b64(d.si), 4)); G.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); G.setIndex(new T.BufferAttribute(new Uint16Array(b64(d.idx).buffer), 1));
  const [c, nm] = await Promise.all([st[1] ? painted('hoodie' + si, 'hero_body_c.jpg', 'hero_body_m.jpg', { zone: [st[1], null, null], zoneL: [150, 30, 60] }) : tools.tex('hero_body_c.jpg'), tools.tex('hero_body_n.jpg', 1)]);
  const hm = tools.cloth(new T.MeshStandardMaterial({ map: c, normalMap: nm, roughness: .86, side: T.DoubleSide }), '{ float k=texture2D(wv,vMapUv*34.).r; diffuseColor.rgb*=(.72+.56*k)*vec3(.93,.96,1.05); }');
  // under a bought jacket the hoodie lies closer to the body, so that it does not come through (the hood stays)
  { const U = out.under = { value: 0 }, old = hm.onBeforeCompile, key = hm.customProgramCacheKey(), neck = (out.B[out.ix.LEye].pos.y - .17).toFixed(3); hm.onBeforeCompile = q => { old.call(hm, q); q.uniforms.uUnder = U; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUnder;').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed-=normal*uUnder*.036*(1.-smoothstep(${neck}-.04,${neck},position.y));`); }; hm.customProgramCacheKey = () => key + 'under'; }
  out.hoodie = raw.skin(G, hm);
  let y = 0, w = 0; const e = out.B[out.ix.LEye].pos.y; for (let i = 0; i < d.count; i++) { y = Math.max(y, pos[i * 3 + 1]); if (Math.abs(pos[i * 3 + 1] - e) < .03) w = Math.max(w, Math.abs(pos[i * 3])); } return { top: y, wide: w }; }
const top = out => { const { pos, n } = out.raw; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, pos[i * 3 + 1]); return m; };

// bare legs on the surf board: the colour of the skin, as the shader of the shorts wants it (nothing for the hero as he always was)
const legs = c => !c.girl && c.skin === PLAIN.skin ? undefined : SKINS[c.skin].map(v => ((v / 255) ** 2.2 * .86).toFixed(3)).join(',');
// a dark face is read by the light that lies on it: it is a little less dull than a light one (roughness of the head, in dress())
// ---- folk.js asks here before it makes a body. The answer: which file, which pictures (a promise, or nothing for "as it is"), and what to put on afterwards
export function heroKind(kind) {
  if (kind !== 'hero' && kind !== 'hot' && kind !== 'elder') return { kind }; const c = now(), warm = kind === 'hot', id = keyOf(c), st = STYLES[c.style], plain = c.style === 0;
  if (kind === 'elder') return elder(c, id);
  if (!c.girl) { if (c.skin === PLAIN.skin && plain) return { kind }; const f = c.skin === PLAIN.skin ? null : tone(BASE.boy, SKINS[c.skin]);
    return { kind, legs: legs(c), bc: painted(id + kind + 'b', kind + '_body_c.jpg', kind + '_body_m.jpg', { skin: f, zone: [warm ? null : st[1], st[2], st[3]], zoneL: warm ? [60, 40, 200] : [150, 30, 60] }), hc: f ? painted('b' + c.skin + kind + 'h', kind + '_head_c.jpg', kind + '_head_m.jpg', { skin: f, lip: c.skin < PLAIN.skin ? MOUTH : null }) : null, dress: c.skin > PLAIN.skin ? out => { out.parts[1].material.roughness = .62; } : null }; }
  const k = warm ? 'girlhot' : 'girl', f = c.skin ? tone(BASE.girl, SKINS[c.skin], c.skin > 2 ? 1.14 : 1) : null, hair = HAIR[c.skin], eye = c.skin ? [530, 1910, 52, c.skin > 1 ? [74, 46, 30] : [104, 74, 44]] : null;
  return { kind: k, girl: 1, legs: legs(c), bc: f || !plain ? painted(id + k + 'b', k + '_body_c.jpg', k + '_body_m.jpg', { skin: f, zone: [warm ? null : st[1], warm && st[2] ? st[2].map(v => v * 1.5) : st[2], st[3]], zoneL: warm ? [30, 190, 75] : [146, 46, 75] }) : null,
    hc: f || !plain ? painted(id + 'gh', 'girl_head_c.jpg', 'girl_head_m.jpg', { skin: f, hair, hairL: 104, zone: [st[3], null, null], zoneL: [200, 1, 1], eye }) : null,
    async dress(out, tools) { out.girl = c.girl; const b = out.B[out.ix.LEye].pos; out.parts[1].material.roughness = c.skin > 2 ? .52 : .70; { const m = out.parts[1].material; if (m.normalScale && !m.userData.deep) { m.userData.deep = 1; m.normalScale.multiplyScalar(1.5); } } if (warm) { summer(out, tools); tools.swim(); } else { const h = await hoodie(out, tools, st, c.style); phones(out, { y: b.y - .013, w: h.wide + .016, top: h.top, hz: b.z - .078, s: 1 }); } } };
}

// ---- the hero grown up. A man with a white beard, or a woman with white hair: the same sunglasses, long sleeves, and the skin of the hero
function elder(c, id) {
  if (!c.girl) { if (c.skin === PLAIN.skin) return { kind: 'a3' }; const f = tone(BASE.man, SKINS[c.skin]), beard = c.skin < PLAIN.skin ? [216, 214, 208] : null; return { kind: 'a3', bc: painted('em' + c.skin + 'b', 'a3_body_c.jpg', 'a3_body_m.jpg', { skin: f }), hc: painted('em' + c.skin + 'h', 'a3_head_c.jpg', 'a3_head_m.jpg', { skin: f, hair: beard, hairL: 118 }) }; }
  const f = c.skin ? tone(BASE.woman, SKINS[c.skin]) : null;
  return { kind: 'tata', tata: 1, bc: f ? painted('ew' + c.skin + 'b', 'tata_body_c.jpg', 'tata_body_m.jpg', { skin: f }) : null, hc: f ? painted('ew' + c.skin + 'h', 'tata_head_c.jpg', 'tata_head_m.jpg', { skin: f }) : null,
    dress(out) { out.parts[1].material.normalScale?.multiplyScalar(1.9); out.tata = tata(out); } };
}
// Tata: a head cloth of the same dark blue with two lines of gold as Tonton's cap, and his sunglasses. The numbers follow her eyes
function tata(out) { const e = out.B[out.ix.LEye].pos, t = top(out), g = new T.Group(), b = new Build(), cz = e.z - .078, y0 = e.y + .042; b.color(.10, .20, .30).sheet(40, 12, (u, v) => { const a = u * 6.28319, q = v * 1.5, r = .104 * Math.cos(q * .98) ** .55, back = Math.max(0, -Math.cos(a)); return [Math.sin(a) * r * .93, y0 + Math.sin(q) * (t - y0 + .012) - .030 * back * (1 - v), cz - .012 + Math.cos(a) * r * (1.10 + .16 * back)]; }, 1, 1);
  b.color(.72, .55, .20); for (const y of [.012, .024]) b.tube(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * 6.283, back = Math.max(0, -Math.cos(a)); return V(Math.sin(a) * .0975, y0 + y - .030 * back, cz - .012 + Math.cos(a) * .104 * (1.10 + .16 * back) + .001); }), .0028, 4); g.add(b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide })));
  let fz = -9, fy = 0, fn = 0; { const { pos, n } = out.raw; for (let i = 0; i < n; i++) { const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (Math.abs(x - e.x) < .016 && Math.abs(y - e.y) < .022 && z > e.z - .03) { fz = Math.max(fz, z); } if (Math.abs(x - e.x) < .012 && z > e.z + .0 && Math.abs(y - e.y) < .012) { fy += y; fn++; } } }
  const s = new Build(), gz = fz + .009, gy = (fn ? fy / fn : e.y) + .002; s.color(.010, .010, .012); for (const k of [-1, 1]) s.sheet(12, 8, (u, v) => { const a = u * 2 - 1, c = v * 2 - 1, x = a * Math.sqrt(1 - c * c * .5) * .0285, y = c * Math.sqrt(1 - a * a * .5) * .0215 + .002; return [k * .031 + x, gy + y - Math.abs(x) * .06, gz - (k * .031 + x) ** 2 * 5.2 + .002]; }, 1, 1); s.tube([V(-.008, gy + .004, gz + .002), V(.008, gy + .004, gz + .002)], .0026, 5); for (const k of [-1, 1]) s.tube([V(k * .056, gy + .008, gz - .014), V(k * .074, gy + .006, gz - .048), V(k * .078, gy, gz - .118)], .0028, 5);
  const gl = s.mesh(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .06, clearcoat: 1, side: T.DoubleSide })); g.add(gl); out.stick(g, 'Head'); return g; }

// ---- the hero as a toy (toy-hero.js): the same choice in felt and paint. old: the colours as they always were; whoever has not chosen gets exactly those
const felt = c => c.map(v => +Math.min(.95, (v / 255) ** 2.2 * 1.25).toFixed(3)), TOYSKIN = [[.80, .50, .33], [.62, .34, .18], [.44, .20, .09], null, [.20, .075, .03]], TOYHAIR = [[.72, .50, .20], [.22, .11, .05], [.07, .04, .025], null, null];
Hero.toy = old => { const c = now(), st = STYLES[c.style]; return { HOOD: st[1] ? felt(st[1]) : old.HOOD, DARK: st[2] ? felt(st[2]) : old.DARK, SHOE: st[3] ? felt(st[3]) : old.SHOE, SKIN: TOYSKIN[c.skin] || old.SKIN, HAIRC: c.girl && TOYHAIR[c.skin] || old.INK, GIRL: !!c.girl, TIE: st[3] ? felt(st[3]) : [.70, .10, .08] }; };
// ---- pictures of the hero that lie in the story (the drawing on the torn page, the old photograph): 'traveller' -> 'traveller' for the hero as he always was, else 'traveller-g2' (a girl, skin 2). The style is not in them
Hero.picture = n => { const c = now(); return !c.girl && c.skin === PLAIN.skin ? n : n + '-' + (c.girl ? 'g' : 'b') + c.skin; };
// ---- film cameras. Every chapter sets its close-ups by numbers for a hero whose head is at 1.52 m. Hers is lower: a shot that looks at her, or over her shoulder, comes down with her.
// main.js asks here for every picture. out.p, out.q: how much lower the camera and the point it looks at are. Nothing for a boy
const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
Hero.eye = (o, me, out) => { out.p = out.q = 0; const d = 1.52 - (me.tall || 1.52); if (!now().girl || d < .02 || !o.p || !o.q || o.alone) return; const y0 = me.root.position.y, hq = Math.hypot(o.q.x - me.x, o.q.z - me.z), hp = Math.hypot(o.p.x - me.x, o.p.z - me.z), yq = o.q.y - y0, yp = o.p.y - y0;
  const wq = ramp(.9, .5, hq) * ramp(.75, 1.15, yq) * ramp(2.1, 1.8, yq), wp = ramp(1.1, .7, hp) * ramp(1.2, 1.45, yp) * ramp(2.1, 1.9, yp); out.q = d * wq; out.p = d * Math.max(wq * ramp(4.5, 2.5, o.p.distanceTo(o.q)), wp); };
// ---- the chooser. It opens over the first picture of the game: the camera goes close to the hero, three short rows, arrows or the mouse, Enter
const CSS = `#hero{position:fixed;inset:0;z-index:7;pointer-events:none;color:#fff;font:500 17px/1.3 system-ui,sans-serif;text-shadow:0 1px 10px rgba(0,0,0,.75);opacity:0;transition:opacity .5s}#hero.on{opacity:1}
#hero>div{position:absolute;left:max(7vw,28px);top:50%;transform:translateY(-50%);width:min(340px,80vw);pointer-events:auto}#hero h2{font:600 30px/1.1 system-ui,sans-serif;margin:0 0 26px;letter-spacing:.01em}
#hero .r{display:flex;align-items:center;gap:8px;margin:0 0 18px;padding-left:14px;border-left:2px solid transparent;min-height:44px}#hero .r.at{border-left-color:#fff}
#hero button{all:unset;cursor:pointer;padding:9px 12px;font:inherit;opacity:.5;border-bottom:2px solid transparent;transition:opacity .2s}#hero button:hover{opacity:.8}#hero button[aria-pressed=true]{opacity:1;border-bottom-color:#fff}
#hero .s button{padding:0;width:30px;height:30px;border-radius:50%;margin:5px 7px;border:2px solid rgba(255,255,255,.25);opacity:.85;box-shadow:0 1px 8px rgba(0,0,0,.5)}#hero .s button[aria-pressed=true]{border-color:#fff;transform:scale(1.22)}
#hero .go{opacity:1;font-weight:600;font-size:19px;border-bottom:2px solid rgba(255,255,255,.55);padding:9px 2px;margin:8px 0 0 16px}#hero .r.at .go,#hero .go:hover{border-bottom-color:#fff}#hero p{margin:22px 0 0 16px;font-size:13px;opacity:.6}
#herobtn{margin-top:8px}body.pick #menu{opacity:0;pointer-events:none;visibility:hidden}@media(max-width:700px),(max-height:520px){#hero>div{top:auto;bottom:max(3vh,12px);transform:none}#hero h2{font-size:22px;margin-bottom:10px}#hero .r{margin-bottom:6px;min-height:38px}#hero p{display:none}}`;
let open = null, asked = 0; try { asked = localStorage.getItem(KEY + '-asked') ? 1 : 0; } catch { } const Q = new URLSearchParams(location.search), auto = (Q.has('test') || navigator.webdriver) && Q.get('hero') !== 'ask';
// for tools and for a look without choosing: ...?hero=g20 in the address is a girl with skin 2 and style 0, for this visit only (nothing is kept)
{ const u = Q.get('hero') || ''; if (/^[gb]\d\d$/.test(u)) { const c = { girl: u[0] === 'g' ? 1 : 0, skin: +u[1], style: +u[2] }; if (ok(c)) mine = c; } }
// stage: what main.js lends for it { scene, me, here, make() }. then(same): called when the player has said "This is me"; same = nothing has to be built again
Hero.ask = (stage, then, force) => { if (open) return true; if (!force && (mine || asked || auto)) return false; asked = 1; choose(stage, then); return true; };
Hero.asking = () => !!open;
function choose(stage, then) {
  const built = keyOf(now()), c = { ...now() }, { scene, me, here } = stage, people = new Map(), home = me.root.parent; home?.remove(me.root); let row = 0, shown = null, busy = 0, alive = true, last = performance.now();
  if (!document.getElementById('herocss')) { const s = document.createElement('style'); s.id = 'herocss'; s.textContent = CSS; document.head.append(s); }
  const el = document.createElement('section'); el.id = 'hero'; el.setAttribute('aria-label', 'Choose your hero');
  el.innerHTML = `<div><h2>Who are you?</h2><div class="r" data-k="girl"><button data-v="1">A girl</button><button data-v="0">A boy</button></div><div class="r s" data-k="skin">${SKINS.map((s, i) => `<button data-v="${i}" aria-label="Skin ${i + 1}" style="background:rgb(${s})"></button>`).join('')}</div><div class="r" data-k="style">${STYLES.map((s, i) => `<button data-v="${i}">${s[0]}</button>`).join('')}</div><div class="r"><button class="go">This is me</button></div><p>Arrows or mouse. Enter starts.</p></div>`;
  document.body.append(el); document.body.classList.add('pick'); document.activeElement?.blur?.(); const rows = [...el.querySelectorAll('.r')], KEYS = ['girl', 'skin', 'style'], N = [2, SKINS.length, STYLES.length];
  const paintUI = () => { rows.forEach((r, i) => { r.classList.toggle('at', i === row); const k = r.dataset.k; if (k) for (const b of r.children) b.setAttribute('aria-pressed', +b.dataset.v === c[k]); }); };
  // the body that is shown: one for each choice that was looked at, made when it is needed
  const show = async () => { const k = keyOf(c); if (busy) { busy = 2; return; } busy = 1; trial = c; let p = people.get(k); if (!p) { try { p = await stage.make(); } catch (e) { console.error(e); } if (p) { people.set(k, p); Object.assign(p, { x: me.x, z: me.z, yaw: me.yaw, base: me.base || 0, foot: me.foot, loud: () => 0, v: 0, w: 0, look: 0, lookY: 0, nod: 0, lean: 0, mode: 'stand', gaze: 0, gazeY: 0 }); } }
    if (!alive) return; if (p && keyOf(c) === k) { for (const q of people.values()) q.root.visible = false; p.root.visible = true; if (p.root.parent !== scene) scene.add(p.root); p.tick(.016); shown = p; } const again = busy === 2; busy = 0; if (again || keyOf(c) !== k) show(); };
  const title = here.title, F = V(Math.sin(me.yaw), 0, Math.cos(me.yaw)), R = V(F.z, 0, -F.x), wide = () => innerWidth > innerHeight * 1.15;
  here.title = t => { const s = wide() ? -.78 : 0, tall = (shown?.tall || 1.5) + .2, p = V(me.x, (me.base || 0) + tall * .66, me.z).addScaledVector(F, 3.7).addScaledVector(R, s * .5 + .05 * Math.sin(t * .4)), q = V(me.x, (me.base || 0) + tall * .56, me.z).addScaledVector(R, s); return { p, q, f: 30, ap: .010, focus: 3.7 }; };
  const set = (k, v) => { if (c[k] === v) return; c[k] = v; if (k === 'girl') c.skin = v ? (c.skin === 3 ? 0 : c.skin) : (c.skin === 0 ? 3 : c.skin); paintUI(); show(); };
  const done = () => { if (!alive) return; alive = false; trial = null; Hero.set(c); document.body.classList.remove('pick'); removeEventListener('keydown', onKey, true); el.classList.remove('on'); el.firstElementChild.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 500); here.title = title; for (const q of people.values()) scene.remove(q.root); home?.add(me.root); open = null; then(keyOf(c) === built); };
  const onKey = e => { if (!alive) return; const k = e.code; if (!/^(Arrow|Key[WASD]$|Enter|Space|Escape|Tab)/.test(k)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat && !/Arrow/.test(k)) return;
    if (k === 'ArrowUp' || k === 'KeyW') row = (row + 3) % 4; else if (k === 'ArrowDown' || k === 'KeyS' || k === 'Tab') row = (row + 1) % 4; else if (k === 'Enter' || (k === 'Space' && row === 3)) return done(); else if (row < 3 && /Left|Right|KeyA|KeyD|Space/.test(k)) { const d = /Left|KeyA/.test(k) ? -1 : 1, kk = KEYS[row]; let v = c[kk]; if (kk === 'girl') v = v ? 0 : 1; else v = (v + d + N[row]) % N[row]; set(kk, v); } paintUI(); };
  addEventListener('keydown', onKey, true); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('go')) return done(); const r = b.parentElement; row = rows.indexOf(r); set(r.dataset.k, +b.dataset.v); paintUI(); });
  const loop = () => { if (!alive) return; const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; if (shown?.root.visible) { try { shown.tick(dt); } catch { } } requestAnimationFrame(loop); };
  open = { el, done, set, get c() { return { ...c }; } }; paintUI(); show(); requestAnimationFrame(() => el.classList.add('on')); requestAnimationFrame(loop);
}
// the button in the menu, to change the hero later
Hero.menu = (stage, then) => { const m = document.getElementById('menu'); if (!m || document.getElementById('herobtn')) return; const b = document.createElement('button'); b.id = 'herobtn'; b.textContent = 'Change the hero'; b.onclick = () => { b.blur(); if (m.classList.contains('off')) return; Hero.ask(stage(), then, 1); }; m.append(b); };
Hero.test = () => open;
