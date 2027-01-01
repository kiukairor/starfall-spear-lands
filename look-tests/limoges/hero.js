// The hero: a girl or a boy, the colour of the skin, the style. The player chooses once, at the very beginning, and may change it later from the menu.
// Everything that follows from the choice is in this file. A chapter never knows more than "give me the hero":
//   Person.make('hero')   the hero in the hoodie          Person.make('hot')   the hero in warm places
//   Person.make('elder')  the hero grown up: Tonton, or Tata when the hero is a girl
//   Hero.girl, Hero.name('Tonton'), Hero.words(line)       for texts
// Whoever has never chosen gets the hero as he always was: the same body, the same pictures, nothing painted.
import * as T from './lib/three.module.min.js';
import { V, clamp, Build } from './kit.js';

const KEY = 'starfall-hero';
// five natural tones: the colour of a cheek in daylight. Number 3 is the boy as he always was, number 0 the girl as her pictures are
export const SKINS = [[224, 172, 140], [198, 144, 106], [158, 104, 74], [112, 70, 50], [90, 57, 42]];
// three styles of the same family: a hoodie, dark trousers, headphones. [name, hoodie, trousers, small things (shoes, hair tie)]. null = as it is
export const STYLES = [['Grey', null, null, null], ['Night', [74, 78, 88], [120, 122, 126], [176, 44, 38]], ['Sand', [186, 172, 146], [52, 62, 84], [38, 132, 130]]];
const HAIR = [null, [92, 62, 40], [50, 36, 28], [27, 22, 20], [24, 20, 19]];
const PLAIN = { girl: 0, skin: 3, style: 0 }, ok = c => c && [0, 1].includes(c.girl) && SKINS[c.skin] && STYLES[c.style];
let mine = null, trial = null; try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (ok(c)) mine = { girl: c.girl, skin: c.skin, style: c.style }; } catch { }
const now = () => trial || mine || PLAIN, keyOf = c => (c.girl ? 'g' : 'b') + c.skin + c.style;
export const Hero = {
  get chosen() { return !!mine; }, get now() { return { ...now() }; }, get girl() { return !!now().girl; }, key: () => keyOf(now()),
  set(c) { if (!ok(c)) return; mine = { girl: c.girl, skin: c.skin, style: c.style }; try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { } },
  // the older hero is called Tonton by everybody; for a girl it is Tata
  name: n => now().girl && n === 'Tonton' ? 'Tata' : n,
  // whose recording a speaker uses: the girl and Tata have their own (voices.py), never the boy's or Tonton's
  voice: who => !now().girl ? who : who === 'You' ? 'You (girl)' : who === 'Tonton' ? 'Tata' : who === 'The man' ? 'The woman' : who,
};

// ---- pictures: skin, hair and cloth are painted over the pictures of the body, once for each choice
const img = n => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('no picture ' + n)); i.src = 'data/' + n; });
const kept = {};
// from the cheek of the pictures (base) to the cheek that was chosen: darker by multiplying, lighter along a soft curve that never burns out
const lumOf = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
const tone = (base, to) => { const Lb = lumOf(base), up = lumOf(to) > Lb, g = up ? .5 + .12 * Math.min(1, Lb / lumOf(to) * 1.6) : 1; return (r, gg, b, o) => { const L = (r * .3 + gg * .59 + b * .11) / Lb, k0 = Math.pow(Math.max(L, .02), g), k = up && k0 > 1 ? 1 + (k0 - 1) * .35 : k0, q = 1 / Math.max(L, .05); for (let c = 0; c < 3; c++) { const v = c ? c === 1 ? gg : b : r, d = Math.min(1.6, Math.max(.5, v / base[c] * q)); let x = to[c] * k * Math.pow(d, up ? .28 : .8); if (x > 205) x = 205 + 50 * (1 - Math.exp(-(x - 205) / 50)); o[c] = x; } }; };
async function paint(file, maskFile, o) {
  const [a, m] = await Promise.all([img(file), img(maskFile)]), w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'), mv = document.createElement('canvas'); cv.width = mv.width = w; cv.height = mv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }), gm = mv.getContext('2d', { willReadFrequently: true }); g.drawImage(a, 0, 0); gm.drawImage(m, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), d = im.data, k = gm.getImageData(0, 0, w, h).data, f = o.skin, H = o.hair, Z = o.zone, tmp = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { const s = k[i] / 255, hr = k[i + 1] / 255, z = k[i + 2]; if (s < .02 && hr < .02 && z < 24) continue; let r = d[i], gg = d[i + 1], b = d[i + 2];
    if (f && s > .02) { f(r, gg, b, tmp); r += (tmp[0] - r) * s; gg += (tmp[1] - gg) * s; b += (tmp[2] - b) * s; }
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
  for (const s of [-1, 1]) { const q = (B2, prof) => { B2.at(s * w, y, hz, 0, 0, -s * Math.PI / 2).lathe(prof.map(([r, e]) => [r * S, e * S]), 30).at(); }; q(c, [[.001, .030], [.030, .029], [.040, .022], [.043, .010], [.042, 0]]); q(c2, [[.044, .004], [.047, -.006], [.044, -.018], [.030, -.020], [.001, -.02]]); }
  const cups = c.mesh(new T.MeshStandardMaterial({ color: '#1b1c20', roughness: .28, metalness: .5 })), pads = c2.mesh(plain('#08080a', .85)), led = new Build(); for (const s of [-1, 1]) led.at(s * (w + .0305 * S), y, hz, 0, 0, -s * Math.PI / 2).lathe([[.018 * S, 0], [.0195 * S, .0008], [.021 * S, 0]], 26).at();
  const lm = led.mesh(new T.MeshStandardMaterial({ color: '#0b2a33', emissive: '#38d6ff', emissiveIntensity: 1.6 }), { cast: false }), g = new T.Group(); g.add(band, cups, pads, lm); out.stick(g, 'Head'); return g; }
// warm places: the hat of sand-coloured cloth, and the headphones around the neck (the same as the boy's, measured on her head)
function summer(out, tools) { const { pos, mat, n } = out.raw, B = out.B, ix = out.ix; let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, pos[i * 3 + 1]); top -= .012; let hx = 0, z0 = 9, z1 = -9; for (let i = 0; i < n; i++) if (mat[i] === 1 && pos[i * 3 + 1] > top - .11 && pos[i * 3 + 1] < top - .05 && pos[i * 3 + 2] > -.14) { hx = Math.max(hx, Math.abs(pos[i * 3])); z0 = Math.min(z0, pos[i * 3 + 2]); z1 = Math.max(z1, pos[i * 3 + 2]); }
  const cz = (z0 + z1) / 2, rz = (z1 - z0) / 2 + .007, rx = hx + .007, h = new Build(), y = Math.max(top - .088, B[ix.LEye].pos.y + .060); h.color(.34, .28, .185).sheet(56, 14, (u, v) => { const a = u * 6.28319, k = v < .62 ? 1 - .10 * v : (1 - .10 * v) * Math.sqrt(Math.max(0, 1 - ((v - .62) / .38) ** 2.0)); return [Math.sin(a) * rx * k, y + .096 * Math.min(1, v / .78) + .004 * Math.sin(v * 9 + a), cz + Math.cos(a) * rz * k]; }, 7, 2).sheet(64, 8, (u, v) => { const a = u * 6.28319, o = v * .046, w = .006 * Math.sin(a * 3 + 1) * v + .004 * Math.sin(a * 5) * v; return [Math.sin(a) * (rx + o), y + .004 - o * .62 + w, cz + Math.cos(a) * (rz + o)]; }, 9, 1); h.color(.055, .05, .045).sheet(56, 2, (u, v) => { const a = u * 6.28319; return [Math.sin(a) * (rx + .0025), y + .006 + v * .020, cz + Math.cos(a) * (rz + .0025)]; }, 7, .4);
  out.stick(h.mesh(tools.cloth(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }), '{ float k=texture2D(wv,vB.xy*9.+vB.z*7.).r; diffuseColor.rgb*=.70+.55*k; }')), 'Head');
  const N = B[ix.Neck].pos, b = new Build(), c = new Build(), Y0 = N.y + .012, W = .064, P = Array.from({ length: 27 }, (_, i) => { const a = -2.25 + i / 26 * 4.5; return V(Math.sin(a) * W, Y0 + .012 + .022 * Math.cos(a), N.z + .010 - Math.cos(a) * .070); }); b.tube(P, .0080, 9); for (const s of [-1, 1]) { const e = P[s > 0 ? 26 : 0]; c.at(e.x - s * .004, e.y - .028, e.z + .014, s * .55, Math.PI / 2 - .25, 0).lathe([[.001, .016], [.024, .015], [.033, .009], [.035, -.004], [.031, -.013], [.001, -.014]], 26).at(); }
  const g = new T.Group(); g.add(b.mesh(new T.MeshStandardMaterial({ color: '#15161a', roughness: .5 })), c.mesh(new T.MeshStandardMaterial({ color: '#1b1c20', roughness: .28, metalness: .5 }))); g.traverse(q => { if (q.isMesh) q.castShadow = true; }); out.stick(g, 'Spine2'); }
// the hood of her hoodie lies on her back: a soft roll of the same cloth around the neck, deeper behind
function hood(out, tools, col) { const N = out.B[out.ix.Neck].pos, b = new Build(), c = col || [150, 146, 138], lin = v => (v / 255) ** 2.2; b.color(lin(c[0]), lin(c[1]), lin(c[2])).sheet(44, 12, (u, v) => { const a = (u - .5) * 2.9, t = v * 6.28319, back = Math.max(0, Math.cos(a)), R = .058 + .014 * back, rx = .012 + .024 * back, ry = .010 + .046 * back * back, e = Math.min(1, (1 - Math.abs(u - .5) * 2) * 2.2) ** .7, y = N.y + .012 - .052 * back * back + Math.sin(t) * ry * e - .020 * (1 - back); return [Math.sin(a) * (R + Math.cos(t) * rx * e), y, N.z + .012 - Math.cos(a) * (R * 1.05 + Math.cos(t) * rx * e) + .030 * (1 - back)]; }, 5, 2);
  const m = b.mesh(tools.cloth(new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: T.DoubleSide }), '{ float k=texture2D(wv,vB.xy*11.+vB.z*7.).r; diffuseColor.rgb*=.78+.40*k; }')); m.castShadow = true; out.stick(m, 'Spine2'); return m; }
const top = out => { const { pos, n } = out.raw; let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, pos[i * 3 + 1]); return m; };

// bare legs on the surf board: the colour of the skin, as the shader of the shorts wants it (nothing for the hero as he always was)
const legs = c => !c.girl && c.skin === PLAIN.skin ? undefined : SKINS[c.skin].map(v => ((v / 255) ** 2.2 * .86).toFixed(3)).join(',');
// ---- folk.js asks here before it makes a body. The answer: which file, which pictures (a promise, or nothing for "as it is"), and what to put on afterwards
export function heroKind(kind) {
  if (kind !== 'hero' && kind !== 'hot' && kind !== 'elder') return { kind }; const c = now(), warm = kind === 'hot', id = keyOf(c), st = STYLES[c.style], plain = c.style === 0;
  if (kind === 'elder') return elder(c, id);
  if (!c.girl) { if (c.skin === PLAIN.skin && plain) return { kind }; const f = c.skin === PLAIN.skin ? null : tone(BASE.boy, SKINS[c.skin]);
    return { kind, legs: legs(c), bc: painted(id + kind + 'b', kind + '_body_c.jpg', kind + '_body_m.jpg', { skin: f, zone: [warm ? null : st[1], st[2], st[3]], zoneL: warm ? [60, 40, 200] : [150, 30, 60] }), hc: f ? painted('b' + c.skin + kind + 'h', kind + '_head_c.jpg', kind + '_head_m.jpg', { skin: f }) : null }; }
  const k = warm ? 'girlhot' : 'girl', f = c.skin ? tone(BASE.girl, SKINS[c.skin]) : null, hair = HAIR[c.skin], eye = c.skin ? [530, 1910, 52, c.skin > 1 ? [74, 46, 30] : [104, 74, 44]] : null;
  return { kind: k, girl: 1, legs: legs(c), bc: f || !plain ? painted(id + k + 'b', k + '_body_c.jpg', k + '_body_m.jpg', { skin: f, zone: [warm ? null : st[1], warm && st[2] ? st[2].map(v => v * 1.5) : st[2], st[3]], zoneL: warm ? [30, 190, 75] : [146, 46, 75] }) : null,
    hc: f || !plain ? painted(id + 'gh', 'girl_head_c.jpg', 'girl_head_m.jpg', { skin: f, hair, hairL: 104, zone: [st[3], null, null], zoneL: [200, 1, 1], eye }) : null,
    dress(out, tools) { const b = out.B[out.ix.LEye].pos, t = top(out); if (warm) { summer(out, tools); tools.swim(); } else { phones(out, { y: b.y - .013, w: .0935, top: t + .003, hz: b.z - .078 }); hood(out, tools, st[1]); } } };
}

// ---- the hero grown up. A man with a white beard, or a woman with white hair: the same sunglasses, long sleeves, and the skin of the hero
function elder(c, id) {
  if (!c.girl) { if (c.skin === PLAIN.skin) return { kind: 'a3' }; const f = tone(BASE.man, SKINS[c.skin]); return { kind: 'a3', bc: painted('em' + c.skin + 'b', 'a3_body_c.jpg', 'a3_body_m.jpg', { skin: f }), hc: painted('em' + c.skin + 'h', 'a3_head_c.jpg', 'a3_head_m.jpg', { skin: f }) }; }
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

// ---- the chooser. It opens over the first picture of the game: the camera goes close to the hero, three short rows, arrows or the mouse, Enter
const CSS = `#hero{position:fixed;inset:0;z-index:7;pointer-events:none;color:#fff;font:500 17px/1.3 system-ui,sans-serif;text-shadow:0 1px 10px rgba(0,0,0,.75);opacity:0;transition:opacity .5s}#hero.on{opacity:1}
#hero>div{position:absolute;left:max(7vw,28px);top:50%;transform:translateY(-50%);width:min(340px,80vw);pointer-events:auto}#hero h2{font:600 30px/1.1 system-ui,sans-serif;margin:0 0 26px;letter-spacing:.01em}
#hero .r{display:flex;align-items:center;gap:8px;margin:0 0 18px;padding-left:14px;border-left:2px solid transparent;min-height:44px}#hero .r.at{border-left-color:#fff}
#hero button{all:unset;cursor:pointer;padding:9px 12px;font:inherit;opacity:.5;border-bottom:2px solid transparent;transition:opacity .2s}#hero button:hover{opacity:.8}#hero button[aria-pressed=true]{opacity:1;border-bottom-color:#fff}
#hero .s button{padding:0;width:30px;height:30px;border-radius:50%;margin:5px 7px;border:2px solid rgba(255,255,255,.25);opacity:.85;box-shadow:0 1px 8px rgba(0,0,0,.5)}#hero .s button[aria-pressed=true]{border-color:#fff;transform:scale(1.22)}
#hero .go{opacity:1;font-weight:600;font-size:19px;border-bottom:2px solid rgba(255,255,255,.55);padding:9px 2px;margin:8px 0 0 16px}#hero .r.at .go,#hero .go:hover{border-bottom-color:#fff}#hero p{margin:22px 0 0 16px;font-size:13px;opacity:.6}
#herobtn{margin-top:8px}body.pick #menu{opacity:0;pointer-events:none;visibility:hidden}@media(max-width:700px),(max-height:520px){#hero>div{top:auto;bottom:max(3vh,12px);transform:none}#hero h2{font-size:22px;margin-bottom:10px}#hero .r{margin-bottom:6px;min-height:38px}#hero p{display:none}}`;
let open = null, asked = 0; const Q = new URLSearchParams(location.search), auto = (Q.has('test') || navigator.webdriver) && Q.get('hero') !== 'ask';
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
  const done = () => { if (!alive) return; alive = false; trial = null; Hero.set(c); document.body.classList.remove('pick'); removeEventListener('keydown', onKey, true); el.classList.remove('on'); setTimeout(() => el.remove(), 500); here.title = title; for (const q of people.values()) scene.remove(q.root); home?.add(me.root); open = null; then(keyOf(c) === built); };
  const onKey = e => { if (!alive) return; const k = e.code; if (!/^(Arrow|Key[WASD]$|Enter|Space|Escape|Tab)/.test(k)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat && !/Arrow/.test(k)) return;
    if (k === 'ArrowUp' || k === 'KeyW') row = (row + 3) % 4; else if (k === 'ArrowDown' || k === 'KeyS' || k === 'Tab') row = (row + 1) % 4; else if (k === 'Enter' || (k === 'Space' && row === 3)) return done(); else if (row < 3 && /Left|Right|KeyA|KeyD|Space/.test(k)) { const d = /Left|KeyA/.test(k) ? -1 : 1, kk = KEYS[row]; let v = c[kk]; if (kk === 'girl') v = v ? 0 : 1; else v = (v + d + N[row]) % N[row]; set(kk, v); } paintUI(); };
  addEventListener('keydown', onKey, true); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('go')) return done(); const r = b.parentElement; row = rows.indexOf(r); set(r.dataset.k, +b.dataset.v); paintUI(); });
  const loop = () => { if (!alive) return; const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; if (shown?.root.visible) { try { shown.tick(dt); } catch { } } requestAnimationFrame(loop); };
  open = { el, done, set, get c() { return { ...c }; } }; paintUI(); show(); requestAnimationFrame(() => el.classList.add('on')); requestAnimationFrame(loop);
}
// the button in the menu, to change the hero later
Hero.menu = (stage, then) => { const m = document.getElementById('menu'); if (!m || document.getElementById('herobtn')) return; const b = document.createElement('button'); b.id = 'herobtn'; b.textContent = 'Change the hero'; b.onclick = () => { b.blur(); if (m.classList.contains('off')) return; Hero.ask(stage(), then, 1); }; m.append(b); };
Hero.test = () => open;
