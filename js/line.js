// The procession: whoever joins it walks behind the hero in single file, smallest first. Four small rules:
//   they walk where the hero walked, and stop when the hero stops · when the hero crouches they lower their heads, front to back
//   they wait on the bank in a row when the hero swims, and watch · whoever is lost comes back, or is simply there again when nobody looks
//   lineJoin(body, size)   body: { x, z, a (it looks that way, like G.player.angle), kind or len, ... } in metres
//                          the line writes x, z, a, v and act = 'walk' | 'stand' | 'crouch' | 'sit' | 'bank', and eases low and sit (0 to 1)
//   lineLeave(body)        linePosts([{ x, z, a }, ...], who) one place for each, in order; linePosts(null) and they follow again
//   LINE.leads = true     they know the way: they go ahead of the hero along the lights of js/guide.js, wide apart, and wait around the place itself; without a way they follow as before
//   LINE.gap               metres left free in front of the last one: for somebody who is not there any more
//   LINE.event(kind)       'crouch' | 'bank': something they did together, for whoever wants to say a word about it

const LINE = { list: [], world: null, trail: [], S: 0, still: 0, lowT: 0, posts: null, bank: null, gap: 0, heroV: 0, event: null, hx: 0, hz: 0, leads: false, ahead: null };
const LINE_FAR = 13;
const lineLen = q => q.body.len || GF_INFO[q.body.kind] && GF_INFO[q.body.kind].len || 1;
function lineJoin(body, size) { if (!LINE.list.some(q => q.body === body)) LINE.list.push({ body, size, s: null, v: 0, wait: 0 }); LINE.list.sort((a, b) => a.size - b.size); }
function lineLeave(body) { LINE.list = LINE.list.filter(q => q.body !== body); }
const lineHas = body => LINE.list.some(q => q.body === body);
const linePlaces = spots => { const m = new Map(); LINE.list.forEach((q, i) => { if (spots[i]) m.set(q.body, spots[i]); }); return m; }; // the place belongs to the friend, not to the number in the queue: one of them may leave
function linePosts(spots, who) { LINE.posts = spots ? { spots, who, of: linePlaces(spots) } : null; if (!spots) lineReset(); }
const linePostOf = body => (LINE.posts || LINE.bank) && (LINE.posts || LINE.bank).of.get(body);
const linePosted = () => !LINE.posts || LINE.list.every(q => { const t = LINE.posts.of.get(q.body); return !t || Math.hypot(q.body.x - t.x, q.body.z - t.z) < 0.5; });

// The way starts again where the hero is. It runs back from there over free, dry ground, long enough for the whole queue: so everybody has a place from the first moment, and nobody stands inside somebody else.
function lineReset() {
  const p = G.player, x = p.x / PX, z = p.y / PX, step = 0.6, need = Math.min(26, LINE.list.reduce((n, q) => n + lineLen(q) + 0.6, 1)), deck = deckAt(x, z);
  const free = (m, n) => !blockedAt(m * PX, n * PX, 14) && waterDepthAt(m * PX, n * PX) < 0.1 && Math.abs(deckAt(m, n) - deck) < 0.3;
  const run = hand => { // straight back if it can, else round whatever is in the way, always farther from the hero
    const way = [{ x, z }]; let u = x, w = z, a = p.angle + Math.PI;
    while (way.length * step < need) {
      const from = Math.hypot(u - x, w - z), t = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3, 1.7, -1.7, 2.1, -2.1].find(t => { const m = u + Math.cos(a + t * hand) * step, n = w + Math.sin(a + t * hand) * step; return Math.hypot(m - x, n - z) > from + 0.02 && free(m, n); });
      if (t === undefined) break; a += t * hand; u += Math.cos(a) * step; w += Math.sin(a) * step; way.push({ x: u, z: w });
    } return way;
  };
  let back = run(1); if (back.length * step < need) { const other = run(-1); if (other.length > back.length) back = other; }
  if (back.length < 2) back.push({ x: x - Math.cos(p.angle) * step, z: z - Math.sin(p.angle) * step });
  LINE.S += step * (back.length - 1); LINE.trail = back.map((q, i) => ({ x: q.x, z: q.z, s: LINE.S - i * step })).reverse(); for (const q of LINE.list) q.s = null;
}
function lineAt(s) { // a point of the way
  const T = LINE.trail; if (!T.length) return null; if (s <= T[0].s) return T[0]; let lo = 0, hi = T.length - 1; if (s >= T[hi].s) return T[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m].s <= s) lo = m; else hi = m; }
  const a = T[lo], b = T[hi], k = (s - a.s) / Math.max(1e-4, b.s - a.s); return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), s };
}
const lineSeen = (x, z) => { const c = R.camera.position, d = Math.hypot(x - c.x, z - c.z); return d < 60 && angleDiff(R.cam.yaw, Math.atan2(z - c.z, x - c.x)) < 1.0; };

// A place on the bank for each of them, side by side, by size.
function lineBank(h) {
  const T = LINE.trail, e = T.length ? T[T.length - 1] : { x: G.player.x / PX, z: G.player.y / PX }, cx = h.x / PX, cz = h.y / PX, a0 = Math.atan2(e.z - cz, e.x - cx), all = LINE.list.reduce((n, q) => n + lineLen(q) * 0.55 + 0.75, 0), out = []; let run = -all / 2;
  for (const q of LINE.list) {
    const w = lineLen(q) * 0.55 + 0.75, a = a0 + (run + w / 2) / (h.r / PX), big = lineLen(q) > 3; run += w; let r = h.r / PX; while (r > 1 && lakeDepth(h, h.x + Math.cos(a) * r * PX, h.y + Math.sin(a) * r * PX) < 0.12) r -= 0.2; r += big ? 3.4 : 0.9;
    for (let i = 0; i < 6 && blockedAt((cx + Math.cos(a) * r) * PX, (cz + Math.sin(a) * r) * PX, 10); i++) r += i % 2 ? -0.5 * i : 0.5 * i; out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, a: a + Math.PI });
  }
  return { spots: out, of: linePlaces(out), h };
}

// They know the way. Each has its distance on the path in front of the hero and its side of it, the big one goes first and far off; at the place itself they stand round it.
const LINE_AHEAD = { cub: [5.2, -1.5], lizard: [8.6, 1.8], drone: [11.6, -2.0], spore: [14.6, 1.6], moss: [27, 0] }, LINE_ROUND = { cub: [1.0, 6.4], lizard: [-0.95, 7.4], drone: [0.5, 8.4], spore: [-1.7, 7.2], moss: [-0.35, 16] };
function lineAhead() { // where each of them wants to be, or null
  const g = GUIDE, L = LINE; if (!L.leads || !L.list.length || L.posts || L.bank || !g.field || !g.path || g.path.length < 1) return L.ahead = null; const F = g.field, p = G.player, x = p.x / PX, z = p.y / PX, near = Math.hypot(F.tx - x, F.tz - z), A = L.ahead && L.ahead.F === F ? L.ahead : L.ahead = { F, at: new Map(), round: near < 9, a: Math.atan2(F.tz - z, F.tx - x) };
  if (A.t > G.time - 0.2 && A.n === L.list.length) return A; A.t = G.time; A.n = L.list.length; const P = g.path; let all = 0; for (let i = 0; i + 1 < P.length; i++) all += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (near > 14) { A.round = false; A.a = P.length > 1 ? Math.atan2(F.tz - P[P.length - 2][1], F.tx - P[P.length - 2][0]) : A.a; } else if (near < 9) A.round = true;
  const free = (u, v) => { const i = Math.floor(u), j = Math.floor(v), n = F.q.n; return i >= 0 && j >= 0 && i < n && j < n && F.q.free[j * n + i]; };
  for (const { body: b } of L.list) {
    const [far, off] = LINE_AHEAD[b.kind] || [7, 1.2], [ra, rr] = LINE_ROUND[b.kind] || [1.4, 7]; if (A.round || all < far + 2.5) { const k = b.kind + (A.round ? 1 : 0); if (!A[k]) { let s = greenClear(F.tx + Math.cos(A.a + ra) * rr, F.tz + Math.sin(A.a + ra) * rr, 0.4); A[k] = { x: s.x, z: s.z, a: Math.atan2(F.tz - s.z, F.tx - s.x), stay: true }; } A.at.set(b, A[k]); continue; }
    let run = 0, i = 0; for (; i + 2 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (run + l >= far) break; run += l; } const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, k = clamp((far - run) / l, 0, 1), ux = (bx - ax) / l, uz = (bz - az) / l, cx = ax + (bx - ax) * k, cz = az + (bz - az) * k; let o = off; while (Math.abs(o) > 0.3 && !(free(cx - uz * o, cz + ux * o) && free(cx - uz * o * 0.6, cz + ux * o * 0.6))) o *= 0.6;
    A.at.set(b, { x: cx - uz * o, z: cz + ux * o, a: Math.atan2(uz, ux) });
  } return A;
}
function stepLine(dt) {
  if (LINE.world !== R.world) { LINE.world = R.world; LINE.leads = false; LINE.ahead = null; LINE.list.length = 0; LINE.posts = LINE.bank = null; LINE.gap = 0; LINE.event = null; LINE.trail = []; }
  const p = G.player, L = LINE; if (!L.list.length || !p) { L.trail.length = 0; return; } if (dt <= 0) return; // a pause changes nothing: everybody keeps the place in the queue
  const x = p.x / PX, z = p.y / PX, moved = Math.hypot(x - L.hx, z - L.hz), ground = p.depth < 0.45 && !p.over && !(p.lift > 0.2); L.hx = x; L.hz = z; L.heroV = damp(L.heroV, moved / dt > 30 ? 0 : moved / dt, 14, dt); const walks = L.heroV > 0.5;
  if (!L.trail.length || moved > 6) lineReset();
  const say = k => { if (L.event) L.event(k); };
  // The hero swims: they line up on the bank and watch.
  if (p.depth >= SWIM_DEPTH && !L.bank && !L.posts) { const h = lakeHere(); if (h) { L.bank = lineBank(h); say('bank'); } }
  if (L.bank && p.depth < 0.3) { L.bank = null; lineReset(); }
  if (ground && !L.bank) { const T = L.trail, e = T[T.length - 1], d = Math.hypot(x - e.x, z - e.z); if (d > 0.22) { T.push({ x, z, s: L.S += d }); if (T.length > 420) T.splice(0, 60); } }
  L.still = walks || G.sneak || L.bank ? 0 : L.still + dt; if (G.sneak && ground) { if (!L.lowT) say('crouch'); L.lowT += dt; L.upT = 0; } else { L.lowT = 0; L.upT = (L.upT || 0) + dt; }
  const post = L.posts || L.bank, tip = L.trail[L.trail.length - 1]; let aheadS = L.S + Math.hypot(x - tip.x, z - tip.z), aheadV = L.heroV, len = 0.7; const n = L.list.length;
  const lead = lineAhead();
  L.list.forEach((q, i) => {
    const b = q.body, my = lineLen(q), mossy = my > 3, top = Math.max(mossy ? 7 : 7.6, L.heroV * 1.3); let gap = (len + my) / 2 + 0.42 + (L.gap && i === n - 1 ? L.gap : 0); if (mossy) gap = Math.max(gap, LINE_FAR - (L.S - aheadS)) / 0.86; // the big one keeps behind the eye of the camera, also when everybody has closed up
     len = my; b.v = b.v || 0;
    b.low = damp(b.low || 0, L.lowT > 0.1 + i * 0.17 && !post ? 1 : L.lowT || L.upT < 0.05 + i * 0.14 ? b.low || 0 : 0, 11, dt); b.sit = damp(b.sit || 0, 0, 5, dt);
    if (post && post.of.get(b)) { // a place of its own
      const t = post.of.get(b), d = Math.hypot(t.x - b.x, t.z - b.z); q.s = null; if (d > 34 && !lineSeen(b.x, b.z) && !lineSeen(t.x, t.z)) { b.x = t.x; b.z = t.z; }
      if (d > 0.35) gfWalk(b, t.x, t.z, d < 1.5 ? 2.2 : mossy ? 4.4 : 5.4, dt); else { b.v = 0; const look = L.bank ? Math.atan2(z - b.z, x - b.x) : t.a; b.a = lerpAngle(b.a, look, Math.min(1, dt * (3.4 - i * 0.35))); b.act = L.bank ? 'bank' : 'stand'; } aheadS = L.S; aheadV = 0; return;
    }
    if (lead && lead.at.get(b)) { // ahead, on the way to where the hero has to go
      const t = lead.at.get(b), d = Math.hypot(t.x - b.x, t.z - b.z); q.s = null; if (d > 30 && (q.lost = (q.lost || 0) + dt) > 1.5 && !lineSeen(b.x, b.z) && !lineSeen(t.x, t.z)) { b.x = t.x; b.z = t.z; q.lost = 0; }
      const idle = !walks && !t.stay && L.still > 0.8, go = d > (b.v > 0.3 ? 0.3 : t.stay ? 0.7 : 1.6) && !(idle && d < 5); if (go) { const was = b.free; b.free = b.free || d < 9 || (q.stuck || 0) > 1.2; const x0 = b.x, z0 = b.z, v = clamp((walks && !t.stay ? L.heroV * 0.9 : 1.2) + d * 0.8, 0, d > 12 ? top + 3 : top); q.v = damp(q.v || 0, v, 5, dt); gfWalk(b, t.x, t.z, q.v, dt, mossy ? 2.4 : 6); b.free = was; q.stuck = Math.hypot(b.x - x0, b.z - z0) < q.v * dt * 0.4 ? (q.stuck || 0) + dt : Math.max(0, (q.stuck || 0) - dt * 0.5); }
      else { q.v = b.v = 0; b.act = b.low > 0.5 ? 'crouch' : 'stand'; b.a = lerpAngle(b.a, t.stay ? t.a : idle ? Math.atan2(z - b.z, x - b.x) : t.a, Math.min(1, dt * (mossy ? 0.7 : 2.2))); } aheadS = L.S; aheadV = 0; return; // it stops, and looks round for you
    }
    if (q.s === null) { // on the way to the queue
      const want = lineAt(aheadS - gap), d = Math.hypot(want.x - b.x, want.z - b.z), near = Math.hypot(b.x - x, b.z - z); q.lost = (q.lost || 0) + dt;
      if (near > 55 || q.lost > 3.5 && near > 14 && !lineSeen(b.x, b.z)) { let s = aheadS - gap, w = want; for (let k = 0; k < 40 && lineSeen(w.x, w.z) && s > L.trail[0].s; k++) { s -= 1; w = lineAt(s); } if (!lineSeen(w.x, w.z) || q.lost > 9) { b.x = w.x; b.z = w.z; q.s = w.s; q.lost = 0; } }
      else if (gfWalk(b, want.x, want.z, Math.min(top + 1, 3 + d), dt) < 0.4) { q.s = want.s ?? aheadS - gap; q.v = b.v; q.lost = 0; }
      aheadS = Math.min(aheadS - gap, q.s ?? 1e9); aheadV = b.v; return;
    }
    // In the line. While the one in front walks, keep the distance; when it stops, close up a little and stand.
    const d = aheadS - q.s, go = aheadV > 0.45, close = gap * (mossy ? 0.86 : 0.68); let want = go ? clamp(aheadV + (d - gap) * 2.4, 0, top) : d > close ? clamp((d - close) * 4 + 0.9, 0, top) : 0; if (go && d < gap * 0.8) want = Math.min(want, aheadV * 0.4);
    q.v += clamp(want - q.v, -(mossy ? 11 : 22) * dt, (mossy ? 7 : 13) * dt); let s = q.s + q.v * dt; if (!go && s > aheadS - close) { s = Math.max(q.s, aheadS - close); q.v = 0; }
    const at = lineAt(s), was2 = Math.hypot(at.x - b.x, at.z - b.z); if (was2 > 0.012) { const a = Math.atan2(at.z - b.z, at.x - b.x), look = lineAt(s + my * 0.35 + 0.3); b.a = lerpAngle(b.a, Math.hypot(look.x - at.x, look.z - at.z) > 0.12 ? Math.atan2(look.z - at.z, look.x - at.x) : a, Math.min(1, dt * (mossy ? 4 : 9))); }
    b.x = at.x; b.z = at.z; q.s = s; b.v = q.v; b.act = q.v > 0.25 ? 'walk' : b.low > 0.5 ? 'crouch' : 'stand'; aheadS = s; aheadV = q.v;
  });
}
function viewLine(dt) { }
