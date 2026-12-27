// Street clothes: track jacket and trousers, hoodie, loose trousers with pockets, short quilted jacket, cap, beanie, running shoes.
// All drawn, draped and painted for this game (assets/street.js holds shapes and two pictures). They are pieces like those of js/wardrobe.js:
// part of the one mesh and the one material of a person, no further draw call and no further shader program. Load after js/wardrobe.js.
// The picture has one brightness, one roughness and a scale of four colours in it: accent - sole - cloth - second shade. So every piece can have any colour.
const STREET = { head: null, bytes: null, pic: null, nor: null, on: new THREE.Vector2(1, 0) }; // on: there is a picture; how wet the cloth is
const STREET_TOPS = { track: 'top_track', hoodie: 'top_hoodie', puffer: 'top_puffer' };
const STREET_STUFF = { top_track: 'poly', bottom_track: 'poly', top_puffer: 'nylon', shoes_kicks: 'sole', hat_cap: 'cloth', hat_capback: 'cloth', hat_beanie: 'knit', top_hoodie: 'cloth', top_hood: 'cloth', wear_tee: 'cloth', wear_sock: 'knit', bottom_loose: 'cloth' };
const STREET_DYE = { top: 'over', bottom: 'bottom', shoes: 'shoes', hat: 'hat', wear: 'under' };
// Colourways of the sneakers: swatch = the upper, then second shade, accent (tab, star, air cushion), sole.
const KICKS = { '#b9b4a6': ['#2f4650', '#a4532f', '#d8d3c6'], '#34373c': ['#1f2125', '#b0673a', '#cfc9bb'], '#4b6672': ['#b3a58a', '#c9c3b4', '#d5d0c4'], '#6d3a33': ['#c2b59c', '#2b2d32', '#cdc6b6'], '#5c6449': ['#26282a', '#b98a3e', '#c9c2b0'], '#716682': ['#a5a3a6', '#7fa092', '#d6d2ca'] };
const KICKS_FIRST = '#b9b4a6';

function streetData() {
  if (STREET.head || !SF_ASSETS.street) return STREET.head; const s = atob(SF_ASSETS.street), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
  const n = new DataView(b.buffer).getUint32(0, true); STREET.head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); STREET.bytes = b.slice(4 + n).buffer; SF_ASSETS.street = null; return STREET.head;
}
// One piece for one body: the file has the places on the man and on the woman, and what a heavy build adds.
function* streetPieceSteps(base, name) {
  const H = streetData(), e = H && H.pieces[name]; if (!e) return null; const B = STREET.bytes, n = e.n, kind = name.replace(/_lo$/, ''), at = new Int16Array(B, base.kind === 'woman' ? e.woman : e.man, n * 3), M = base.bind.clone().invert(), v = new THREE.Vector3(), k = 2.2 / 32767 / v.setFromMatrixColumn(M, 0).length(), p = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), si: new Float32Array(n * 4), sw: new Float32Array(n * 4), part: new Float32Array(n * 4), move: new Float32Array(n * 4) };
  const bones = base.streetBones || (base.streetBones = H.bones.map(b => Math.max(0, base.boneNames.findIndex(q => q.replace(/^mixamorig/, '') === b.replace(/^mixamorig:?/, ''))))), uv = new Uint16Array(B, e.uv, n * 2), si = new Uint8Array(B, e.si, n * 4), sw = new Uint8Array(B, e.sw, n * 4), dye = DYE[STREET_DYE[kind.split('_')[0]]], stuff = STUFF[STREET_STUFF[kind]];
  for (let i = 0; i < n; i++) { if ((i & 1023) === 1023) yield; v.set(at[i * 3] * k, at[i * 3 + 1] * k, at[i * 3 + 2] * k).applyMatrix4(M); p.pos[i * 3] = v.x; p.pos[i * 3 + 1] = v.y; p.pos[i * 3 + 2] = v.z; p.part[i * 4] = dye; p.part[i * 4 + 1] = stuff; p.part[i * 4 + 2] = 3; for (let c = 0; c < 4; c++) { p.si[i * 4 + c] = bones[si[i * 4 + c]]; p.sw[i * 4 + c] = sw[i * 4 + c] / 255; } }
  for (let i = 0; i < n * 2; i++) p.uv[i] = uv[i] / 65535;
  yield; p.idx = Uint32Array.from(new Uint16Array(B, e.idx, e.t * 3)); if (e.stout !== undefined && base.kind !== 'woman') { const d = new Int8Array(B, e.stout, n * 3), q = new Float32Array(n * 3), l = new THREE.Matrix3().setFromMatrix4(M); for (let i = 0; i < n; i++) { v.set(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]).multiplyScalar(e.k * k * 32767 / 2.2).applyMatrix3(l); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; } p.morph = { body_stout: q }; }
  yield; yield* smoothSteps(p); p.name = kind; return p;
}
// Hair under a cap or a beanie: whatever lies above its edge is gone (it cannot come through the cloth), the rest hangs out below or behind.
function* streetUnderSteps(base, p, hat, edge = 0.006) {
  const N = 48, low = new Float32Array(N).fill(9), far = new Float32Array(N), c = base.headAt, up = base.up, at = (x, z) => Math.floor(((Math.atan2(x - c.x, z - c.z) / TAU + 1) % 1) * N) % N; for (let i = 0; i < hat.pos.length; i += 3) { if (i % 3072 === 3069) yield; const x = hat.pos[i], z = hat.pos[i + 2], r = Math.hypot(x - c.x, z - c.z), j = at(x, z); if (r * up < 0.07) continue; for (const k of [j, (j + 1) % N, (j + N - 1) % N]) { if (r * up < 0.125) low[k] = Math.min(low[k], hat.pos[i + 1]); far[k] = Math.max(far[k], Math.min(r, 0.13 / up)); } }
  if (/capback|beanie/.test(hat.name || '') === false) for (let j = 0; j < N; j++) { const a = Math.min(j, N - j) / N * TAU; if (a < 0.85) low[j] -= 0.022 / up; } // no tuft between the peak and the brow
  const under = i => { const x = p.pos[i * 3], z = p.pos[i * 3 + 2], j = at(x, z); return p.pos[i * 3 + 1] > low[j] + edge / up && (Math.hypot(x - c.x, z - c.z) < far[j] + 0.028 / up || p.pos[i * 3 + 1] > low[j] + 0.030 / up); }, over = i => p.pos[i * 3 + 1] > low[at(p.pos[i * 3], p.pos[i * 3 + 2])] + 0.016 / up /* a long lock would climb over the cloth */, idx = []; yield; for (let t = 0; t < p.idx.length; t += 3) { if (t % 6144 === 6141) yield; if (!(under(p.idx[t]) && under(p.idx[t + 1]) && under(p.idx[t + 2]) || edge < 0.01 && (over(p.idx[t]) || over(p.idx[t + 1]) || over(p.idx[t + 2])))) idx.push(p.idx[t], p.idx[t + 1], p.idx[t + 2]); }
  return Object.assign({}, p, { idx: Uint32Array.from(idx) });
}
// The skin of the neck runs out on the shoulders; under a street top those corners would look out beside the collar.
function* streetNeckSteps(base, p) {
  const c = base.headAt, up = base.up, out = i => Math.abs(p.pos[i * 3] - c.x) * up > 0.066 && (c.y - p.pos[i * 3 + 1]) * up > 0.13, idx = []; for (let t = 0; t < p.idx.length; t += 3) { if (t % 6144 === 6141) yield; if (!(out(p.idx[t]) || out(p.idx[t + 1]) || out(p.idx[t + 2]))) idx.push(p.idx[t], p.idx[t + 1], p.idx[t + 2]); }
  return Object.assign({}, p, { idx: Uint32Array.from(idx) });
}
// Trousers under a top: what lies well above its hem goes, what is near the hem is drawn in so that it cannot come through.
function* streetTuckSteps(base, p, top, open = 0) { // open: a coat that stands open, so far to each side of the middle (as an angle) one sees the trousers behind it and they stay
  const N = 36, low = new Float32Array(N).fill(9), rim = new Float32Array(N).fill(9), up = base.up, P = top.pos; let cz = 0, n = 0, y0 = 9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) * up < 0.22) y0 = Math.min(y0, P[i + 1]);
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) * up < 0.24 && (P[i + 1] - y0) * up < 0.09) { cz += P[i + 2]; n++; } cz /= n || 1; const at = (x, z) => Math.floor(((Math.atan2(x, z - cz) / TAU + 1) % 1) * N) % N;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) * up < 0.24 && (P[i + 1] - y0) * up < 0.12) { const j = at(P[i], P[i + 2]), r = Math.hypot(P[i], P[i + 2] - cz); for (const k of [j, (j + 1) % N, (j + N - 1) % N]) { low[k] = Math.min(low[k], P[i + 1]); rim[k] = Math.min(rim[k], r); } }
  const rimAt = []; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) * up < 0.26 && (P[i + 1] - y0) * up < (open ? 0.36 : 0.16)) rimAt.push(i / 3); const si = p.si.slice(), sw = p.sw.slice(), pos = p.pos.slice(), gone = new Uint8Array(pos.length / 3), edge = new Map(), idx = []; // and it moves as the hem does: a thigh that comes forward would push through
  const with_ = (i, k) => { let best = -1, m = 9; for (const q of rimAt) { const d = (P[q * 3] - p.pos[i * 3]) ** 2 + (P[q * 3 + 1] - p.pos[i * 3 + 1]) ** 2 + (P[q * 3 + 2] - p.pos[i * 3 + 2]) ** 2; if (d < m) { m = d; best = q; } } if (best < 0) return; const W = new Map(); for (let e = 0; e < 4; e++) { W.set(si[i * 4 + e], (W.get(si[i * 4 + e]) || 0) + sw[i * 4 + e] * (1 - k)); W.set(top.si[best * 4 + e], (W.get(top.si[best * 4 + e]) || 0) + top.sw[best * 4 + e] * k); } const L = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((t, q) => t + q[1], 0) || 1; for (let e = 0; e < 4; e++) { si[i * 4 + e] = L[e] ? L[e][0] : 0; sw[i * 4 + e] = L[e] ? L[e][1] / s : 0; } };
   for (let i = 0; i < gone.length; i++) { if ((i & 63) === 63) yield; const x = pos[i * 3], z = pos[i * 3 + 2] - cz, j = at(x, z + cz); if (low[j] > 8) continue; const t = (pos[i * 3 + 1] - low[j]) * up, r = Math.hypot(x, z), s = smooth01(clamp((t + 0.012) / 0.026, 0, 1)); gone[i] = t > 0.085 && (!open || Math.abs(Math.atan2(x, z)) > open) ? 1 : 0; const own = smooth01(clamp((t + 0.10) / 0.10, 0, 1)) * (open ? clamp((0.34 - t) / 0.10, 0, 1) : 1); if (own > 0 && gone[i]) edge.set(i, own); else if (own > 0) with_(i, own); if (s > 0 && r > rim[j] - 0.010 / up) { const k = 1 + ((rim[j] - 0.010 / up) / r - 1) * s; pos[i * 3] = x * k; pos[i * 3 + 2] = cz + z * k; } }
  for (let t = 0; t < p.idx.length; t += 3) if (!(gone[p.idx[t]] && gone[p.idx[t + 1]] && gone[p.idx[t + 2]])) idx.push(p.idx[t], p.idx[t + 1], p.idx[t + 2]);
  if (open) { let k = 0; for (const i of idx) if (edge.has(i)) { if ((++k & 63) === 63) yield; with_(i, edge.get(i)); edge.delete(i); } } // the upper corners of the last row that stays go with the coat too, or they look out of it in a step
  return Object.assign({}, p, { pos, si, sw, idx: Uint32Array.from(idx) });
}
function streetJoin(a, b) { if (!a || !b) return a || b; const j = folkJoin([a, b]), n = a.pos.length; if (a.morph || b.morph) { const d = new Float32Array(j.pos.length); if (a.morph) d.set(a.morph.body_stout); if (b.morph) d.set(b.morph.body_stout, n); j.morph = { body_stout: d }; } return j; }
// Caps and woollen hats sit on the skull, not on a helmet: closer to the head and a little deeper, the peak longer and bent.
function* streetHat(base, p, kind) {
  if (!p || typeof headTable !== 'function') return p; const up = base.up, c = base.headAt, H = headTable(base); yield; const R = base.headR * up, back = kind === 'hat_capback' ? -1 : 1, cap = kind !== 'hat_beanie', P = p.pos;
  for (let i = 0; i < P.length; i += 3) {
    let x = (P[i] - c.x) * up, y = (P[i + 1] - c.y) * up - 0.013, z = (P[i + 2] - c.z) * up; const h = Math.hypot(x, z), l = Math.hypot(x, y, z), skull = H([x, y, z]), flat = H([x, 0.25 * R, z]), out = cap && z * back > 0 && y < 0.72 * R ? h - flat - 0.020 : -1, peak = clamp(out / 0.018, 0, 1), shell = skull + 0.004 + 0.0038 * Math.log(1 + Math.exp((l - skull) * 0.8 / 0.0038)), k = shell / l; // never into the skull, and what lay inside stays inside
    const q = [x * k, y * k, z * k], e = Math.max(0, out), v = [x * 0.97, y - 3.2 * x * x * Math.min(1, e / 0.05) - 1.2 * e * e, z + back * e * 0.20]; x = mix(q[0], v[0], peak); y = mix(q[1], v[1], peak); z = mix(q[2], v[2], peak); P[i] = x / up + c.x; P[i + 1] = y / up + c.y; P[i + 2] = z / up + c.z; }
  yield* smoothSteps(p); return p;
}
// The front corners of a stand-up collar stay under the chin, also when the head is turned.
function* streetCollar(base, p) {
  if (!p) return p; const up = base.up, c = base.headAt, P = p.pos, y0 = (c.y - 1.55 * base.headR) * up, z0 = (c.z - 0.35 * base.headR) * up; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] * up, f = smooth01(clamp((P[i + 2] * up - z0) / 0.05, 0, 1)); if (y > y0 - 0.02 && f > 0) P[i + 1] = (y - f * Math.max(0, (y - y0) * 0.62)) / up; } yield* smoothSteps(p); return p;
}
// Under a headscarf the collar lies down.
function streetFlat(base, p) {
  const up = base.up, c = base.headAt, y1 = (c.y - 1.95 * base.headR) * up, P = p.pos.slice(); for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] * up, f = smooth01(clamp((y - y1) / 0.03, 0, 1)); if (Math.abs(P[i] - c.x) * up > 0.13 || f <= 0) continue; P[i + 1] = (y1 + (y - y1) * mix(1, 0.12, f)) / up; P[i] = mix(P[i], c.x + (P[i] - c.x) * 0.82, f); P[i + 2] = mix(P[i + 2], c.z + (P[i + 2] - c.z) * 0.86 - 0.008 / up, f); } return Object.assign({}, p, { pos: P });
}
for (const k in STREET_STUFF) for (const f of ['', '_lo']) WEAR[k + f] = function* (base) { const p = yield* streetPieceSteps(base, k + f); yield; if (/^hat_/.test(k)) return yield* streetHat(base, p, k); if (!/^top_(track|puffer)/.test(k)) return p; const c = yield* streetCollar(base, p), t = yield* streetPieceSteps(base, 'wear_tee' + f); yield; return streetJoin(c, t); }; // in the open collar one sees a shirt
Object.assign(FOLK.hides, { top_track: { hides: ['torso', 'arms', 'forearms', 'top_shirt'] }, top_puffer: { hides: ['torso', 'arms', 'forearms', 'top_shirt'] }, top_hoodie: { hides: ['torso', 'arms', 'forearms', 'top_shirt'] }, bottom_track: { hides: ['legs'] }, bottom_loose: { hides: ['legs'] }, shoes_kicks: { hides: ['feet'] }, hat_cap: { hair: 'under_hat' }, hat_capback: { hair: 'under_hat' }, hat_beanie: { hair: 'under_hat' } });

// What an avatar (or anybody in the town) puts on, as makeHumanoid wants it. suit: track, hoodie, puffer or one of the old ones; shoes: sneakers or boots; legs: track, loose or straight, without a word the ones that belong to the suit.
const streetSuit = suit => !!STREET_TOPS[suit];
function streetWear(av) {
  const w = [], legs = av.legs || (av.suit === 'track' ? 'track' : streetSuit(av.suit) ? 'loose' : ''); if (streetSuit(av.suit)) w.push(av.suit, 'jacket'); // 'jacket': for a body that is not here yet
  if (legs === 'track') w.push('trackpants'); else if (legs === 'loose') w.push('loose'); /* 'straight': the trousers everybody else wears */ if (av.shoes === 'sneakers') w.push('kicks'); return w;
}
// Who stands about stands on the whole sole. The standing clip points one toe down through the ground; nobody saw that on dark boots, with a pale thick sole one does.
const ftA = new THREE.Quaternion(), ftB = new THREE.Quaternion(), ftV = new THREE.Vector3(), ftU = new THREE.Vector3(0, 1, 0);
function streetFeetOf(u) {
  const B = u.base, at = id => u.bones[B.ids.indexOf(id)], up = new THREE.Vector3(0, 1, 0); let sk = null, top = at('footL'); if (!top || !at('footR')) return []; while (top.parent && top.userData !== u) top = top.parent; top.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o.skeleton; }); if (!sk) return [];
  const rest = b => { const i = sk.bones.indexOf(b); return i < 0 ? null : new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(sk.boneInverses[i]).invert())); };
  return ['L', 'R'].map(s => { const foot = at('foot' + s), toe = at('toe' + s), a = rest(foot), t = toe && rest(toe); return a && { foot, toe, top, flat: up.clone().applyQuaternion(a.clone().invert()), own: t && a.clone().invert().multiply(t) }; }).filter(Boolean);
}
function streetStand(u, time) {
  const want = u.anim && u.anim.base && /^Idle/.test(u.anim.base.name) ? 1 : 0; u.level = u.levelT === undefined ? want : u.level + (want - u.level) * Math.min(1, clamp(time - u.levelT, 0, 0.1) * 6); u.levelT = time; if (u.level < 0.01) return;
  for (const f of u.feet || (u.feet = streetFeetOf(u))) { ftA.identity(); for (let b = f.foot.parent; b && b !== f.top; b = b.parent) ftA.premultiply(b.quaternion); /* the leg, as the model stands */ ftV.copy(f.flat).applyQuaternion(ftB.copy(ftA).multiply(f.foot.quaternion)); ftB.setFromUnitVectors(ftV, ftU); ftB.slerp(LEVEL0, 1 - u.level); /* turn it in the leg's own space */ f.foot.quaternion.premultiply(ftB.premultiply(ftA.clone().invert()).multiply(ftA)); if (f.toe && f.own) f.toe.quaternion.slerp(f.own, u.level); }
}
const LEVEL0 = new THREE.Quaternion();
// The colours of the scale: [accent, second shade, between accent and cloth] for the clothes, [accent, second shade, sole] for the shoes, and the mark on a cap.
function streetColours(o, cloth) {
  const s = o.street || {}, k = KICKS[s.kicks] || KICKS[KICKS_FIRST], over = o.over || o.shirt || '#4a5d74', acc = cloth(s.accent || '#c9c2b2'), base = cloth(over); return Object.assign([acc, cloth(s.second || shadeHex(over, -0.45)), acc.clone().lerp(base, 0.5), cloth(k[1], 1.25), cloth(k[0]), cloth(k[2], 1.3), s.mark === false ? cloth(shadeHex(o.hatColor || over, 0.06)) : acc], { plain: s.mark === false }); // the last: the small star on cap and hat. Whoever has none (mark: false: nearly everybody in the street, or it reads as one brand) wears plain cloth there (js/folk.js, noMark)
}
// "Balanced" and "Fast" take the pictures at half size (at two metres nobody can tell; 32 MB less on the card), "Light" at a quarter (js/light.js leaves pictures with transparency whole; here that channel is a colour scale and may be shrunk).
const streetMost = () => GFX.quality === 'light' || LIGHT.small ? 512 : GFX.quality !== 'high' || LIGHT.keep ? 1024 : 0;
function streetLight(im) { const most = streetMost(); while (most && im.width > most) { const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im = c; } return im; }
// Rain soaks street clothes within a minute, and they dry slowly under a roof of sun.
function streetRain(time) { if (time === STREET.at) return; const dt = clamp(time - (STREET.at || 0), 0, 0.1), want = typeof G !== 'undefined' && G.planet && G.planet.id === 'earth' && G.rain ? clamp(G.rain.k * 1.3, 0, 1) : 0; STREET.at = time; STREET.on.y += (want - STREET.on.y) * Math.min(1, dt / (want > STREET.on.y ? 14 : 40)); }
// Whoever goes down a level in the running game gets the smaller pictures at the next landing; back up they come with the next start of the page.
function streetFit() { const most = streetMost(); for (const t of [STREET.pic, STREET.nor]) if (t && t.image && most && t.image.width > most) { t.dispose(); t.image = streetLight(t.image); t.needsUpdate = true; } }
async function loadStreetPics() {
  const load = key => new Promise(ok => { if (!SF_ASSETS[key]) { ok(null); return; } const im = new Image(); im.onerror = () => ok(null); im.onload = () => { const t = new THREE.Texture(streetLight(im)); t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; ok(t); }; im.src = 'data:image/webp;base64,' + SF_ASSETS[key]; });
  [STREET.pic, STREET.nor] = await Promise.all([load('street_pic'), load('street_nor')]);
}
