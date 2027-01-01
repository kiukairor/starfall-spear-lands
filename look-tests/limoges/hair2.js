// Hair of the new look (wave 2, faces). The bodies have their hair painted on the skull like a cap, some with a few cut-out cards on top.
// This file reads the picture of a head once, finds where the painted hair is, and gives back three things:
//   attr:    one number for each point of the head (1 = painted hair). people2.js lets the light run across it as on hair, and shades the skin under the hairline
//   strands: small cards with a few single hairs on each (wisps), one draw call for a person: some lie over the hairline at forehead, temple and neck, the others stand a little off the hair and break its outline
//   tint:    how to bring the cut-out cards to the colour of the painted hair under them (a fringe was much paler than the cap)
// Nothing is loaded: the single hairs are drawn by code. Only people2.js calls it, so only with the new look. The hero wears a hood or a hat and is left out there.
import * as T from './lib/three.module.min.js';
// tune here. n: wisps for one head, `edge` of them on the hairline. A wisp is a small card with a few single hairs on it. Lengths and widths in metres; short hair (a body without cut-out cards) gets `short` of them
// lift: how far the wisps on the hair stand off (part of their length)
export const H2 = { n: 250, edge: .56, edgeL: [.008, .017], edgeW: [.006, .009], looseL: [.018, .036], looseW: [.009, .014], lift: [.05, .22], short: .5, shine: .30, knee: .80, room: .60 };
// shine: short hair (no cut-out cards) takes this part of the band of light and of the lift in the shade: a brown crop looked blond in the sun, a grey one reddish, and at night it was a pale cap.
// knee, room: short hair keeps its light up to `knee` and is never brighter than knee + room (a grey head was almost white in full sun)
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, lum = c => c[0] * .3 + c[1] * .5 + c[2] * .2;
function pixels(tex, S) { const im = tex?.image; if (!im) return null; try { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, S, S); return { d: g.getImageData(0, 0, S, S).data, S, flip: tex.flipY !== false }; } catch { return null; } }
const at = (p, u, v, o) => { u -= Math.floor(u); v -= Math.floor(v); if (p.flip) v = 1 - v; const x = Math.min(p.S - 1, u * p.S | 0), y = Math.min(p.S - 1, v * p.S | 0), i = (y * p.S + x) * 4; o[0] = lin(p.d[i]); o[1] = lin(p.d[i + 1]); o[2] = lin(p.d[i + 2]); o[3] = p.d[i + 3] / 255; return o; };
// single hairs on a card: white lines on black, each with its own length and bend, thicker and closer at the root (the bottom of the picture)
let strandT = null; const strandTex = () => { if (strandT) return strandT; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const x0 = 6 + i * 6.5 + (r() - .5) * 5, len = 50 + r() * 76, bend = (r() - .5) * 20; for (let k = 0; k < 24; k++) { const a = k / 24, b = (k + 1) / 24; g.strokeStyle = '#fff'; g.lineWidth = 4.6 - a * 3.0; g.beginPath(); g.moveTo(x0 + bend * a * a, 128 - a * len); g.lineTo(x0 + bend * b * b, 128 - b * len); g.stroke(); } }
  strandT = new T.CanvasTexture(c); strandT.anisotropy = 4; return strandT; };
let strandM = null;   // one material for everybody: the colour of a hair is in its points. No alpha test: with the many samples of the picture a thin hair covers a part of a point (people2.js cuts the rest away)
export const strandMat = () => strandM ||= Object.assign(new T.MeshStandardMaterial({ vertexColors: true, alphaMap: strandTex(), alphaToCoverage: true, side: T.DoubleSide, roughness: .6 }), { name: 'hair strands' });
const made = {};   // what was found, once for each kind of body
export function hair2(out, kind) {
  const K0 = (kind || '?') + (out.parts?.[1]?.material?.map?.uuid || ''); if (made[K0] === undefined) { try { made[K0] = scan(out, K0); } catch (e) { made[K0] = null; console.warn('hair2', K0, e?.message); } } const M = made[K0]; if (!M) return null;
  const head = out.parts[1], res = { tint: M.tint, cap: M.cap, top: M.top, attr: false, strands: null, low: M.low, all: M.all, short: M.short };
  if (M.hair && head.geometry.attributes.position.count === M.hair.length) { head.geometry.setAttribute('l2h', new T.BufferAttribute(M.hair, 1)); res.attr = true; }
  if (M.geo) { const g2 = new T.BufferGeometry(); for (const k in M.geo.attributes) g2.setAttribute(k, M.geo.attributes[k]); g2.setIndex(M.geo.index); const m = new T.Mesh(g2, strandMat()); m.geometry.setDrawRange(0, M.all); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; const g = new T.Group(); g.add(m); g.visible = false; out.stick(g, 'Head'); res.strands = g; res.mesh = m; }
  return res;
}
function scan(out, kind) {
  const { pos, mat, n, si, sw, names } = out.raw, nor = out.raw.nor, B = out.B, ix = out.ix, head = out.parts?.[1]; if (!head || !B[ix.MNose] || !B[ix.LEye]) return null;
  const px = pixels(head.material.map, 256); if (!px) return null; const uv = head.geometry.attributes.uv.array, idx = head.geometry.index.array, nose = B[ix.MNose].pos, eye = B[ix.LEye].pos, lipY = (B[ix.MBottomLip]?.pos.y ?? nose.y - .045), c = [0, 0, 0, 0];
  // the bones of the head and of the face move as one piece: hair that hangs on the neck or the back is left alone
  const rigid = names.map(s => !/_|^Spine|^Pelvis|^Neck/.test(s)), hw = i => { let w = 0; for (let k = 0; k < 4; k++) if (rigid[si[i * 4 + k]]) w += sw[i * 4 + k]; return w / 255; };
  // the skin of this face: round the nose, below the eyes
  let S = [0, 0, 0], sc = 0; for (let i = 0; i < n; i++) { if (mat[i] !== 1) continue; const x = pos[i * 3] - nose.x, y = pos[i * 3 + 1] - nose.y, z = pos[i * 3 + 2] - nose.z; if (x * x + y * y + z * z > .0009 || pos[i * 3 + 1] > eye.y - .008) continue; at(px, uv[i * 2], uv[i * 2 + 1], c); S[0] += c[0]; S[1] += c[1]; S[2] += c[2]; sc++; } if (sc < 6) return null; S = S.map(v => v / sc); const Ls = lum(S), Cs = (S[0] - S[2]) / Math.max(Ls, 1e-3);
  const col = new Float32Array(n * 3), kindOf = new Int8Array(n);   // 1 hair, 2 skin, 0 neither
  for (let i = 0; i < n; i++) { if (mat[i] !== 1) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], u = uv[i * 2], v = uv[i * 2 + 1]; at(px, u, v, c); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    const L = lum(c), C = (c[0] - c[2]) / Math.max(L, 1e-3), skin = L > .62 * Ls && Math.abs(C - Cs) < .22; if (skin) { kindOf[i] = 2; continue; }
    if (Math.hypot(u - .267, v - .067) < .10 || (u < .20 && v < .45)) continue;   // the eye and the inside of the mouth, in the picture
    const back = z < eye.z - .09; if (y < (back ? lipY - .06 : lipY + .005)) continue;   // beards and collars stay as they are
    if (z > eye.z - .045 && Math.abs(x) < .078 && y < eye.y + .030) continue;   // brows, lashes, nostrils
    if (hw(i) < .8) continue; if (L < .60 * Ls || (Math.abs(C - Cs) > .22 && L < 1.7 * Ls)) kindOf[i] = 1; }
  // neighbours, and twice: a point is hair only when most of the points round it are (dark folds of an ear are not hair)
  const nb = Array.from({ length: n }, () => null), add = (a, b) => { (nb[a] ||= []).push(b); }; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], d = idx[t + 2]; add(a, b); add(a, d); add(b, a); add(b, d); add(d, a); add(d, b); }
  for (let pass = 0; pass < 2; pass++) { const nx = kindOf.slice(); for (let i = 0; i < n; i++) { const q = nb[i]; if (!q || kindOf[i] === 0 && pass) continue; let h = 0; for (const j of q) if (kindOf[j] === 1) h++; const f = h / q.length; if (kindOf[i] === 1 && f < .34) nx[i] = 2; else if (kindOf[i] !== 1 && f > .80 && mat[i] === 1 && hw(i) >= .8 && pos[i * 3 + 1] > lipY + .005) nx[i] = 1; } kindOf.set(nx); }
  const hair = new Float32Array(n); let H = 0, cap = [0, 0, 0]; const edge = []; for (let i = 0; i < n; i++) { if (kindOf[i] !== 1) continue; hair[i] = 1; H++; cap[0] += col[i * 3]; cap[1] += col[i * 3 + 1]; cap[2] += col[i * 3 + 2]; if (nb[i]?.some(j => kindOf[j] === 2)) edge.push(i); }
  if (H < 40) return null; cap = cap.map(v => v / H); let top = 0; for (let i = 0; i < n; i++) if (mat[i] === 1 && pos[i * 3 + 1] > top) top = pos[i * 3 + 1];
  // the cut-out cards: how far their colour is from the painted hair
  let tint = null; const hm = out.parts[2]?.material?.map, hp = hm && pixels(hm, 96); if (hp) { const m = [0, 0, 0]; let k = 0; for (let i = 0; i < hp.d.length; i += 4) { if (hp.d[i + 3] < 200) continue; m[0] += lin(hp.d[i]); m[1] += lin(hp.d[i + 1]); m[2] += lin(hp.d[i + 2]); k++; } if (k > 50) { const cm = m.map(v => v / k); if (lum(cap) < lum(cm) * .85) tint = { k: cap.map((v, i) => Math.min(1.1, Math.max(.22, v / Math.max(cm[i], 1e-3))).toFixed(3)).join(','), m: (lum(cm) * 1.7).toFixed(4) }; } }
  // wisps. First the ones below the line of a hat (temples, neck, in front of the ears), then the ones above: a hat hides the second part
  let s = 12345 + kind.length * 977 + (kind.charCodeAt(0) || 0) * 131; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, mixr = ([a, b]) => a + (b - a) * r();
  let cards = 0; for (let i = 0; i < n; i++) if (mat[i] === 2 && Math.hypot(Math.abs(pos[i * 3]) - Math.abs(eye.x), pos[i * 3 + 1] - eye.y) > .04) cards++; const size = cards > 40 ? 1 : H2.short, short = cards > 40 ? 0 : 1;
  // no wisp where a cut-out card already lies over the head (a fringe, long hair in the neck): it would stick through the card
  const all = out.raw.idx, cs = []; for (let t = 0; t < all.length; t += 3) { const a = all[t] * 3, b = all[t + 1] * 3, c = all[t + 2] * 3; if (mat[all[t]] !== 2) continue; for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.34, .33, .33]]) cs.push(pos[a] * u + pos[b] * v + pos[c] * w, pos[a + 1] * u + pos[b + 1] * v + pos[c + 1] * w, pos[a + 2] * u + pos[b + 2] * v + pos[c + 2] * w); }
  const under = i => { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; for (let k = 0; k < cs.length; k += 3) { const dx = cs[k] - x, dy = cs[k + 1] - y, dz = cs[k + 2] - z; if (dx * dx + dy * dy + dz * dz < .00048) return true; } return false; };
  const free = new Uint8Array(n); for (let i = 0; i < n; i++) if (hair[i] && !under(i)) free[i] = 1; const rim = edge.filter(i => free[i]);
  const inner = []; for (let i = 0; i < n; i++) if (free[i] && !edge.includes(i)) inner.push(i); const hatY = eye.y + .012, list = [], nE = Math.min(rim.length * 3, Math.round(H2.n * H2.edge)), nL = Math.min(inner.length * 2, H2.n - Math.round(H2.n * H2.edge));
  for (let k = 0; k < nE; k++) list.push([rim[r() * rim.length | 0], 1]); for (let k = 0; k < nL; k++) list.push([inner[r() * inner.length | 0], 0]);
  list.sort((a, b) => (pos[a[0] * 3 + 1] > hatY ? 1 : 0) - (pos[b[0] * 3 + 1] > hatY ? 1 : 0)); const low = list.filter(q => pos[q[0] * 3 + 1] <= hatY).length, capL = lum(cap);
  const P = [], N = [], U = [], Cc = [], I = [], p = new T.Vector3(), nn = new T.Vector3(), d = new T.Vector3(), a = new T.Vector3(), sd = new T.Vector3(), up2 = new T.Vector3(), q = new T.Vector3(), tan = v => v.addScaledVector(nn, -v.dot(nn));
  for (const [i, e] of list) { p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); nn.set(nor.getX(i), nor.getY(i), nor.getZ(i)).normalize(); const jit = tan(a.set(r() - .5, r() - .5, r() - .5)).clone().multiplyScalar(2), down = tan(a.set(0, -1, 0)).clone(), back = tan(a.set(0, 0, -1)).clone(); let len, w, lift, roll = 0, sag = 0;
    if (e) { a.set(0, 0, 0); let k = 0; for (const j of nb[i]) if (kindOf[j] === 2) { a.x += pos[j * 3]; a.y += pos[j * 3 + 1]; a.z += pos[j * 3 + 2]; k++; } a.multiplyScalar(1 / k).sub(p); tan(a).normalize(); d.copy(a).multiplyScalar(.8).addScaledVector(down, .2).addScaledVector(jit, .45); len = mixr(H2.edgeL) * size; w = mixr(H2.edgeW) * (.6 + .4 * size); lift = .03; p.addScaledVector(a, -.007 - r() * .004).addScaledVector(jit, .002); }
    else { d.copy(down).multiplyScalar(.75).addScaledVector(back, .4).addScaledVector(jit, .9); len = mixr(H2.looseL) * size; w = mixr(H2.looseW) * (.6 + .4 * size); lift = mixr(H2.lift); roll = (r() - .5) * 2.6; sag = .30; p.addScaledVector(jit, .003); }
    if (d.lengthSq() < 1e-6) d.copy(jit); if (d.lengthSq() < 1e-6) d.set(0, -1, 0); d.normalize().addScaledVector(nn, lift).normalize(); p.addScaledVector(nn, .0009); sd.crossVectors(d, nn); if (sd.lengthSq() < 1e-6) sd.set(1, 0, 0); sd.normalize(); up2.crossVectors(sd, d); sd.multiplyScalar(Math.cos(roll)).addScaledVector(up2, Math.sin(roll));
    const k0 = P.length / 3, sh = (e ? .85 : .70) + r() * .30; let cr = (col[i * 3] + cap[0]) * .5, cg = (col[i * 3 + 1] + cap[1]) * .5, cb = (col[i * 3 + 2] + cap[2]) * .5; const cl = cr * .3 + cg * .5 + cb * .2, lim = sh * Math.min(1, capL * 1.35 / Math.max(cl, 1e-4)); cr *= lim; cg *= lim; cb *= lim;
    for (let j = 0; j < 3; j++) { if (j === 1) q.copy(p).addScaledVector(d, len * .5); else if (j === 2) { if (sag) { d.addScaledVector(nn, -sag * lift * 2).y -= sag; d.normalize(); } q.addScaledVector(d, len * .5); } else q.copy(p); const ww = w * [1, 1, .8][j] * .5; for (const sg of [-1, 1]) { P.push(q.x + sd.x * ww * sg, q.y + sd.y * ww * sg, q.z + sd.z * ww * sg); N.push(nn.x, nn.y, nn.z); U.push(sg < 0 ? 0 : e ? .62 : 1, j * .5); Cc.push(cr, cg, cb); } }
    I.push(k0, k0 + 1, k0 + 3, k0, k0 + 3, k0 + 2, k0 + 2, k0 + 3, k0 + 5, k0 + 2, k0 + 5, k0 + 4); }
  let geo = null; if (list.length > 10) { geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); geo.setIndex(I); }
  return { hair, geo, tint, cap, top, low: low * 12, all: list.length * 12, short };
}
