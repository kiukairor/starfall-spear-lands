// EARTH, the map in ARIA's hand (line E015: "I have drawn you a map. The yellow dots are lamps. Where a lamp still burns yellow, somebody is still trying. You are the smudge."):
// the town as what it is, a porcelain plate painted in blue, with its cracks; what is mended is gold. Where the old town shows through (js/earthhome.js) the plate has a yellow stain. Where you have been the glaze is bright, the rest lies in the dark.
// The round one in the corner is the same plate, dimmed for the night. Nothing on it moves but you: it is painted ten times a second, and the smudge in its middle is an arrow of its own that the browser turns (mapArrow in js/explore.js). Every other world keeps the map of js/explore.js.
const PMAP = { plate: null, view: null, key: '', big: 640 };
const PMAP_NAMES = [ // [place, name, how far below the point, in metres]
  ['station', 'Station', -20], ['taxi', 'Taxi rank', 21], ['market', 'Market hall', -16], ['hole', "The butchers' hole", 0], ['cathedral', 'Cathedral', 0], ['oldbridge', 'The old bridge', -17], ['kiln', 'The kiln', -20], ['garden', 'Garden', 0], ['lawn', 'The old garden', 22],
  ['cage', 'The cage', -20], ['quay', 'The quay', -21], ['customs', 'Customs house', 17], ['pagoda', 'Pagoda', -22], ['hung', 'Hanging bridge', -20], ['cabin', 'The raised bridge', -21], ['cattle', 'Meadow gate', 21], ['cityhall', 'City hall', 0],
];
const PMAP_QUARTERS = [['MogeLi', 560, 480], ['THE FOG', 500, 152], ['THE AVENUE', 800, 268], ['THE HILL', 832, 640], ['THE LAGOON', 478, 872], ['THE LANTERN LANES', 176, 588], ['THE NECKLACE', 212, 268]];
function earthPlate() { // painted once, about 1.5 points for a metre
  if (PMAP.plate) return PMAP.plate; const P = earthPlan(), N = P.N, S = LIGHT.on ? 960 : 1440, c = PMAP.plate = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data, st = EARTH.S / S, R = P.road, H = P.hole, V = P.over, B = P.solid;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = Math.min(N - 1.01, i * st), z = Math.min(N - 1.01, j * st), u = x | 0, v = z | 0, a = x - u, b = z - v, k = v * N + u, e = (1 - a) * (1 - b), f = a * (1 - b), q = (1 - a) * b, w = a * b, o = (j * S + i) * 4;
    const h = H[k] * e + H[k + 1] * f + H[k + N] * q + H[k + N + 1] * w, r = R[k] * e + R[k + 1] * f + R[k + N] * q + R[k + N + 1] * w, t = V[k] * e + V[k + 1] * f + V[k + N] * q + V[k + N + 1] * w, s = B[k] * e + B[k + 1] * f + B[k + N] * q + B[k + N + 1] * w, what = P.what[k], kind = P.kind[k];
    let m0, m1, m2, A = 255, n = 0, n2 = 0; // the glaze and how much ink lies on it (a second coat only for the painted edge)
    if (t < 0) { m0 = 232; m1 = 226; m2 = 210; n = t > -0.9 ? 0.85 : 0; } // a bridge
    else if (h < 0.35) {
      if (what === 2) { m0 = 98; m1 = 128; m2 = 178; const l = (-h * 0.42) % 1; if (l > 0.72) n = 0.32; if (h > -0.9) n2 = 0.8; } // water: lines that follow the shore, as one paints it on a plate
      else if (what === 5) { m0 = 176; m1 = 172; m2 = 162; if (((x * 0.98 + z * 0.17) % 5) < 1) n = 0.6; } else { m0 = 9; m1 = 11; m2 = 20; if (what === 3) A = h < -1.2 ? 0 : 255 * (1 + (h + 0.2) / 1.2); } // the rails · a crack, and beyond the rim nothing
    } else if (s < 0.3) { m0 = 58; m1 = 80; m2 = 138; n = s > -1.2 ? 0.9 : 0.15; } // the great houses
    else if (r < 0) { m0 = 234; m1 = 229; m2 = 215; if (kind === 3) { m0 = 188; m1 = 200; m2 = 190; if ((((x * 0.5) | 0) + ((z * 0.5) | 0) * 3) % 5 === 0) n = 0.3; } } // streets and squares are bare glaze, lawns are dotted
    else { m0 = 148; m1 = 165; m2 = 194; if ((x + z) % 4.5 < 0.9) n = 0.16; if (r < 1.3) n2 = 0.8 * (1 - r / 1.3) + 0.1; } // houses
    if (n) { m0 += (30 - m0) * n; m1 += (48 - m1) * n; m2 += (104 - m2) * n; } if (n2) { m0 += (30 - m0) * n2; m1 += (48 - m1) * n2; m2 += (104 - m2) * n2; }
    if (what === 3 && h > 0.35 && h < 13) { if (h < 1.6) { m0 = 206; m1 = 196; m2 = 172; } else if (h > 4 && h < 5.4 || h > 10.4 && h < 11.2) { m0 += (30 - m0) * 0.5; m1 += (48 - m1) * 0.5; m2 += (104 - m2) * 0.5; } } // the painted edge of the plate
    d[o] = m0; d[o + 1] = m1; d[o + 2] = m2; d[o + 3] = A;
  }
  g.putImageData(im, 0, 0); return c;
}
function earthMapGold(m, X, Y, sc) { // what is mended
  const E = earthProg(), all = dawnK() > 0.5; m.save(); m.beginPath(); m.arc(X(480), Y(480), 446 * sc, 0, TAU); m.clip(); m.lineCap = m.lineJoin = 'round';
  if (all) { const [x, z, w, d, r] = EARTH_HOLE, a = X(x - w), b = Y(z - d), W = w * 2 * sc, D = d * 2 * sc, q = r * sc; m.beginPath(); m.moveTo(a + q, b); m.arcTo(a + W, b, a + W, b + D, q); m.arcTo(a + W, b + D, a, b + D, q); m.arcTo(a, b + D, a, b, q); m.arcTo(a, b, a + W, b, q); m.closePath(); m.fillStyle = '#8c9dbd'; m.fill(); m.strokeStyle = '#e9b44c'; m.lineWidth = Math.max(1.6, 4 * sc); m.stroke(); m.strokeStyle = '#e2dccb'; m.lineWidth = Math.max(1.4, 6 * sc); m.beginPath(); m.moveTo(X(x - w), Y(z)); m.lineTo(X(x + w), Y(z - 6)); m.moveTo(X(x), Y(z - d)); m.lineTo(X(x + 8), Y(z + d)); m.stroke(); } // the quarter that came home
  for (const id in EARTH_MENDS) if (all || E.seams && E.seams[id]) for (const [i, a, b] of EARTH_MENDS[id]) { const s = EARTH_SEAMS[i]; for (const [w, col] of [[s[0] * 2 + 3, '#6d4a12'], [s[0] * 2 + 0.5, '#e9b44c']]) { m.strokeStyle = col; m.lineWidth = Math.max(col === '#e9b44c' ? 1.6 : 2.6, w * sc); m.beginPath(); for (let n = a; n <= b; n++) m[n === a ? 'moveTo' : 'lineTo'](X(s[1 + n * 2]), Y(s[2 + n * 2])); m.stroke(); } }  m.restore();
}
// The worn places: a yellow stain with an uneven rim; once mended, only a thin line of gold where the rim was.
function earthMapHoles(m, X, Y, sc, big) {
  if (dawnK() > 0.5) return; m.save(); m.lineJoin = 'round'; const wob = (x, z) => (Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.43 - x * 0.23)) * 1.1;
  for (const q of EHOME.parts) {
    const t = q.to || [[q.r, q.x, q.z]], path = more => { m.beginPath(); for (const s of t) { const out = []; if (s.length === 4) { const [x0, z0, x1, z1] = s, n = 7; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const u = i / n, [a, b, c, d] = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]][k]; const x = a + (c - a) * u, z = b + (d - b) * u, w = wob(x, z) + more; out.push([x + (k === 1 ? w : k === 3 ? -w : 0), z + (k === 0 ? -w : k === 2 ? w : 0)]); } } else if (s.length === 3) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = s[1] + Math.cos(a) * s[0], z = s[2] + Math.sin(a) * s[0], w = wob(x, z) + more; out.push([x + Math.cos(a) * w, z + Math.sin(a) * w]); } else { const P = []; for (let i = 1; i + 1 < s.length; i += 2) P.push([s[i], s[i + 1]]); const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w = s[0] + more + wob(p[0], p[1]) * 0.6; L.push([p[0] - nx * w, p[1] - nz * w]); R.push([p[0] + nx * w, p[1] + nz * w]); }); out.push(...L, ...R.reverse()); } out.forEach(([x, z], i) => m[i ? 'lineTo' : 'moveTo'](X(x), Y(z))); m.closePath(); } };
    if (q.done) { if (q.id === 'corner') continue; path(0); m.strokeStyle = 'rgba(233,180,76,0.75)'; m.lineWidth = Math.max(1, 1.6 * sc); m.stroke(); continue; }
    path(2.5); m.fillStyle = 'rgba(120,70,10,0.45)'; m.fill('nonzero'); path(0); m.fillStyle = big ? 'rgba(255,198,86,0.62)' : 'rgba(255,190,80,0.5)'; m.fill('nonzero'); }
  m.restore();
}
const earthMapLamps = () => { const P = earthPlaces(), L = []; for (const id of JOB_IDS) if (jobOpen(id)) L.push(P[EARTH_JOBS[id].place]); return L; };
function earthMap() {
  const big = MAPV.big, S = EARTH.S, c = $('minimap'), m = c.getContext('2d'), size = big ? PMAP.big : 174, p = G.player, hx = p.x / PX, hz = p.y / PX; seenGrid(); revealMap(hx, hz, 42);
  const fine = mapFine(size), wide = Math.round(size * fine); if (c.width !== wide) c.width = c.height = wide; m.setTransform(fine, 0, 0, fine, 0, 0); m.clearRect(0, 0, size, size); const plate = earthPlate(), Q = plate.width;
  const span = big ? 944 : G.kart ? 190 : 118, sc = size / span, ox = big ? 480 : hx, oz = big ? 480 : hz, X = x => (x - ox) * sc + size / 2, Y = z => (z - oz) * sc + size / 2, ship = shipPos(), T = TALE.help, goal = earthStep() === 'e_ticket' && !T ? null : earthGoal(), lamps = earthMapLamps(), k = big ? 1.5 : 1;
  m.save(); if (!big) { m.beginPath(); m.arc(size / 2, size / 2, size / 2 - 2, 0, TAU); m.clip(); } m.fillStyle = big ? 'rgba(9,11,17,0.94)' : '#090b12'; m.fillRect(0, 0, size, size);
  if (big) {
    if (!PMAP.view || MAPV.dirty || PMAP.key !== MAPV.id) { // the part you know is bright, the rest is there, but in the dark
      MAPV.dirty = false; PMAP.key = MAPV.id; const n = MAPV.n, k0 = document.createElement('canvas'); k0.width = k0.height = n; const x = k0.getContext('2d'), im = x.createImageData(n, n); for (let i = 0; i < MAPV.grid.length; i++) im.data[i * 4 + 3] = MAPV.grid[i] || dawnK() > 0.5 ? 255 : 0; x.putImageData(im, 0, 0);
      const v = PMAP.view || (PMAP.view = document.createElement('canvas')); v.width = v.height = Q; const y = v.getContext('2d'); y.imageSmoothingEnabled = true; y.drawImage(k0, 0, 0, Q, Q); y.globalCompositeOperation = 'source-in'; y.drawImage(plate, 0, 0); y.globalCompositeOperation = 'destination-over'; y.globalAlpha = 0.52; y.drawImage(plate, 0, 0); y.globalAlpha = 1; y.globalCompositeOperation = 'source-over';
    }
    m.drawImage(PMAP.view, X(0), Y(0), S * sc, S * sc); m.fillStyle = 'rgba(10,14,26,0.16)'; m.fillRect(0, 0, size, size);
  } else { m.drawImage(plate, X(0), Y(0), S * sc, S * sc); m.fillStyle = 'rgba(8,12,24,0.56)'; m.fillRect(0, 0, size, size); }
  earthMapGold(m, X, Y, sc); earthMapHoles(m, X, Y, sc, big);
  if (big) { // names: written on the plate, dark with a pale edge
    m.textAlign = 'center'; m.textBaseline = 'middle'; m.lineJoin = 'round'; const word = (t, x, y, font, col, edge) => { m.font = font; m.lineWidth = 3.4; m.strokeStyle = edge; m.strokeText(t, x, y); m.fillStyle = col; m.fillText(t, x, y); }, P = earthPlaces();
    for (const [t, x, z] of PMAP_QUARTERS) { if ('letterSpacing' in m) m.letterSpacing = '3px'; word(t, X(x), Y(z), "600 12.5px 'Barlow Condensed', sans-serif", 'rgba(236,230,214,0.92)', 'rgba(20,32,70,0.82)'); if ('letterSpacing' in m) m.letterSpacing = '0px'; }
    for (const [id, t, dz] of PMAP_NAMES) { const q = P[id]; if (q && q.at) word(id === 'hole' && dawnK() > 0.5 ? "The butchers' quarter" : t, X(q.at[0]), Y(q.at[1] + dz), "600 13.5px 'Barlow Condensed', sans-serif", '#14224e', 'rgba(238,233,220,0.9)'); }
  }
  if (T && T.P && T.P.length > 2) { // whoever asks (R) gets the way drawn: one line in ARIA's hand, for as long as the help lasts
    const line = (w, col) => { m.strokeStyle = col; m.lineWidth = w * k; m.beginPath(); m.moveTo(X(hx), Y(hz)); for (let i = Math.min(T.i + 2, T.P.length - 1), n = 0; i < T.P.length; i += T.P.length - 1 - i < 3 ? 1 : 3, n++) { const q = T.P[i], w = n % 2 ? 0.5 : -0.5; m.lineTo(X(q[0]) + w, Y(q[1]) - w); } m.stroke(); }; m.lineCap = m.lineJoin = 'round'; line(4, 'rgba(12,20,48,0.75)'); line(1.7, '#fbeec9'); m.lineCap = 'butt';
  }
  const dot = (x, y, r) => { const g = m.createRadialGradient(x, y, 0, x, y, r * 3.2); g.addColorStop(0, 'rgba(255,190,80,0.75)'); g.addColorStop(1, 'rgba(255,170,60,0)'); m.fillStyle = g; m.beginPath(); m.arc(x, y, r * 3.2, 0, TAU); m.fill(); m.fillStyle = '#ffd98a'; m.strokeStyle = '#3a2408'; m.lineWidth = 1.2; m.beginPath(); m.arc(x, y, r, 0, TAU); m.fill(); m.stroke(); };
  for (const q of lamps) dot(X(q.x), Y(q.z), big ? 5 : 4);
  if (!big && TALE.edge && !T && goal) { const x = X(goal.x) - size / 2, y = Y(goal.z) - size / 2, d = Math.hypot(x, y), far = size / 2 - 9; if (d > far) dot(size / 2 + x / d * far, size / 2 + y / d * far, 3); } // no lamp near for a while: the nearest one looks over the edge (lampLost in js/earthtale.js)
  { const x = X(ship.x / PX), y = Y(ship.y / PX); m.fillStyle = '#fff'; m.strokeStyle = '#0c1430'; m.lineWidth = 1.4; m.beginPath(); m.moveTo(x, y - 7 * k); m.lineTo(x + 5 * k, y + 5 * k); m.lineTo(x, y + 2.4 * k); m.lineTo(x - 5 * k, y + 5 * k); m.closePath(); m.stroke(); m.fill(); }
  if (goal && (big || T || TALE.ring)) { let x = X(goal.x), y = Y(goal.z); const dx = x - size / 2, dy = y - size / 2, d = Math.hypot(dx, dy), far = size / 2 - 10; if (!big && d > far) { x = size / 2 + dx / d * far; y = size / 2 + dy / d * far; } m.strokeStyle = '#0c1430'; m.lineWidth = 4.4; m.beginPath(); m.arc(x, y, big ? 11 : 6, 0, TAU); m.stroke(); m.strokeStyle = '#ffd98a'; m.lineWidth = 2.2; m.stroke(); } // where you want to go: on the large map always, on the small one for as long as you have asked (R), and in a job that ends somewhere else (lampLost in js/earthtale.js)
  if (big) { const x = X(hx), y = Y(hz), a = lookMode() ? R.cam.yaw : p.angle; m.fillStyle = 'rgba(232,116,44,0.22)'; m.beginPath(); m.moveTo(x, y); m.arc(x, y, 26 * k, a - 0.5, a + 0.5); m.fill(); m.save(); m.translate(x, y); m.rotate(a); m.fillStyle = '#f08a3c'; m.strokeStyle = '#180b04'; m.lineWidth = 1.5; m.beginPath(); m.moveTo(10 * k, 0); m.lineTo(-5 * k, -4.6 * k); m.lineTo(-3 * k, 0); m.lineTo(-5 * k, 4.6 * k); m.closePath(); m.stroke(); m.fill(); m.restore(); } // the smudge
  if (big) { m.textAlign = 'left'; m.textBaseline = 'alphabetic'; m.font = "500 13px 'Barlow Condensed', sans-serif"; const row = (y, t, f) => { f(16, y - 4); m.fillStyle = 'rgba(236,230,214,0.85)'; m.fillText(t, 30, y); }; if (lamps.length) row(size - 34, 'Somebody needs you', (x, y) => dot(x, y, 4)); if (dawnK() < 0.5 && EHOME.parts.some(q => !q.done)) row(size - 54, 'Here the old town shows through', (x, y) => { m.fillStyle = 'rgba(255,198,86,0.75)'; m.beginPath(); m.ellipse(x, y, 7, 5, 0.3, 0, TAU); m.fill(); }); if (goal) row(size - 14, 'Where you want to go', (x, y) => { m.strokeStyle = '#ffd98a'; m.lineWidth = 2; m.beginPath(); m.arc(x, y, 5, 0, TAU); m.stroke(); }); m.textAlign = 'right'; m.fillStyle = 'rgba(236,230,214,0.85)'; m.fillText('N closes the map', size - 14, size - 14); }
  m.restore(); m.textAlign = 'center'; m.textBaseline = 'alphabetic';
  if (!big) { m.strokeStyle = 'rgba(255,255,255,0.4)'; m.lineWidth = 1.5; m.beginPath(); m.arc(size / 2, size / 2, size / 2 - 2, 0, TAU); m.stroke(); m.fillStyle = 'rgba(255,255,255,0.85)'; m.font = "600 13px 'Barlow Condensed', sans-serif"; m.fillText('N', size / 2, 14); }
}
{ const other = drawMinimap; let was = false; drawMinimap = function () { const here = G.planet && G.planet.id === 'earth' && EARTH.plan && !(onRoad() && rolling() && !MAPV.big); if (!here) { if (was) { was = false; MAPV.look = ''; MAPV.dirty = true; PMAP.view = PMAP.plate = null; } return other.apply(this, arguments); }
  const kind = MAPV.big ? 'big' : 'round', look = 'earth ' + kind + !!G.kart, now = performance.now(); mapArrow(kind === 'round', 1); if (was && look === MAPV.look && now - MAPV.at < (LIGHT.on ? 160 : kind === 'round' ? 98 : 0)) return; was = true; MAPV.look = look; MAPV.at = now; earthMap(); }; }
