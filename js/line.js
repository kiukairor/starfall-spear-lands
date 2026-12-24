// The queue: whoever joins it walks behind the hero in single file, smallest first, and does what the hero does. Seven small rules:
//   they walk where the hero walked · they stop like a concertina · they crouch when the hero crouches, front to back
//   they wait on the bank in a row when the hero swims, and watch · after ten seconds of standing still they sit down, one by one
//   they can be sent to places of their own (linePosts) · whoever is lost trots back, or is simply there again when nobody looks
//   lineJoin(body, size)   body: { x, z, a (it looks that way, like G.player.angle), kind or len, ... } in metres
//                          the line writes x, z, a, v and act = 'walk' | 'stand' | 'crouch' | 'sit' | 'bank', and eases low and sit (0 to 1)
//   lineLeave(body)        linePosts([{ x, z, a }, ...], who) one place for each, in order; linePosts(null) and they follow again
//   LINE.gap               metres left free in front of the last one: for somebody who is not there any more
//   LINE.event(kind)       'stop' | 'crouch' | 'bank' | 'sit': something they did together, for whoever wants to say a word about it

const LINE = { list: [], world: null, trail: [], S: 0, still: 0, lowT: 0, posts: null, bank: null, gap: 0, heroV: 0, event: null, wave: null, hx: 0, hz: 0 };
const LINE_FAR = 9.4;
const lineLen = q => q.body.len || GF_INFO[q.body.kind] && GF_INFO[q.body.kind].len || 1;
function lineJoin(body, size) { if (!LINE.list.some(q => q.body === body)) LINE.list.push({ body, size, s: null, v: 0, wait: 0 }); LINE.list.sort((a, b) => a.size - b.size); }
function lineLeave(body) { LINE.list = LINE.list.filter(q => q.body !== body); }
const lineHas = body => LINE.list.some(q => q.body === body);
const linePlaces = spots => { const m = new Map(); LINE.list.forEach((q, i) => { if (spots[i]) m.set(q.body, spots[i]); }); return m; }; // the place belongs to the friend, not to the number in the queue: one of them may leave
function linePosts(spots, who) { LINE.posts = spots ? { spots, who, of: linePlaces(spots) } : null; if (!spots) lineReset(); }
const linePostOf = body => (LINE.posts || LINE.bank) && (LINE.posts || LINE.bank).of.get(body);
const linePosted = () => !LINE.posts || LINE.list.every(q => { const t = LINE.posts.of.get(q.body); return !t || Math.hypot(q.body.x - t.x, q.body.z - t.z) < 0.5; });

function lineReset() { // the way starts again where the hero is; everybody walks there first
  const p = G.player, x = p.x / PX, z = p.y / PX; LINE.trail = [{ x: x - Math.cos(p.angle) * 0.6, z: z - Math.sin(p.angle) * 0.6, s: LINE.S }, { x, z, s: LINE.S += 0.6 }]; for (const q of LINE.list) q.s = null;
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

function stepLine(dt) {
  if (LINE.world !== R.world) { LINE.world = R.world; LINE.list.length = 0; LINE.posts = LINE.bank = null; LINE.gap = 0; LINE.event = null; LINE.trail = []; }
  const p = G.player, L = LINE; if (!L.list.length || !p || dt <= 0) { L.trail.length = 0; return; }
  const x = p.x / PX, z = p.y / PX, moved = Math.hypot(x - L.hx, z - L.hz), ground = p.depth < 0.45 && !p.over && !(p.lift > 0.2); L.hx = x; L.hz = z; L.heroV = damp(L.heroV, moved / dt > 30 ? 0 : moved / dt, 14, dt); const walks = L.heroV > 0.5;
  if (!L.trail.length || moved > 6) lineReset();
  const say = k => { if (L.event) L.event(k); };
  // The hero swims: they line up on the bank and watch.
  if (p.depth >= SWIM_DEPTH && !L.bank && !L.posts) { const h = lakeHere(); if (h) { L.bank = lineBank(h); say('bank'); } }
  if (L.bank && p.depth < 0.3) { L.bank = null; lineReset(); }
  if (ground && !L.bank) { const T = L.trail, e = T[T.length - 1], d = Math.hypot(x - e.x, z - e.z); if (d > 0.22) { T.push({ x, z, s: L.S += d }); if (T.length > 420) T.splice(0, 60); } }
  L.still = walks || G.sneak || L.bank ? 0 : L.still + dt; if (G.sneak && ground) { if (!L.lowT) say('crouch'); L.lowT += dt; L.upT = 0; } else { L.lowT = 0; L.upT = (L.upT || 0) + dt; }
  const post = L.posts || L.bank, tip = L.trail[L.trail.length - 1]; let aheadS = L.S + Math.hypot(x - tip.x, z - tip.z), aheadV = L.heroV, len = 0.7, bumped = false; const n = L.list.length;
  L.list.forEach((q, i) => {
    const b = q.body, my = lineLen(q), mossy = my > 3, top = Math.max(mossy ? 7 : 7.6, L.heroV * 1.3); let gap = (len + my) / 2 + 0.42 + (L.gap && i === n - 1 ? L.gap : 0); if (mossy) gap = Math.max(gap, LINE_FAR - (L.S - aheadS)) / 0.86; // the big one keeps behind the eye of the camera, also when everybody has closed up
     len = my; b.v = b.v || 0;
    b.low = damp(b.low || 0, L.lowT > 0.1 + i * 0.17 && !post ? 1 : L.lowT || L.upT < 0.05 + i * 0.14 ? b.low || 0 : 0, 11, dt); const rest = L.still > 10 + i * 0.55 && !L.posts; if (rest && !q.sat && i === 0) say('sit'); q.sat = rest; b.sit = damp(b.sit || 0, rest ? 1 : 0, 5, dt);
    if (post && post.of.get(b)) { // a place of its own
      const t = post.of.get(b), d = Math.hypot(t.x - b.x, t.z - b.z); q.s = null; if (d > 34 && !lineSeen(b.x, b.z) && !lineSeen(t.x, t.z)) { b.x = t.x; b.z = t.z; }
      if (d > 0.35) gfWalk(b, t.x, t.z, d < 1.5 ? 2.2 : mossy ? 4.4 : 5.4, dt); else { b.v = 0; const look = L.bank ? Math.atan2(z - b.z, x - b.x) : t.a; b.a = lerpAngle(b.a, look, Math.min(1, dt * (3.4 - i * 0.35))); b.act = L.bank ? 'bank' : 'stand'; } aheadS = L.S; aheadV = 0; return;
    }
    if (q.s === null) { // on the way to the queue
      const want = lineAt(aheadS - gap), d = Math.hypot(want.x - b.x, want.z - b.z), near = Math.hypot(b.x - x, b.z - z); q.lost = (q.lost || 0) + dt;
      if (near > 55 || q.lost > 3.5 && near > 14 && !lineSeen(b.x, b.z)) { let s = aheadS - gap, w = want; for (let k = 0; k < 40 && lineSeen(w.x, w.z) && s > L.trail[0].s; k++) { s -= 1; w = lineAt(s); } if (!lineSeen(w.x, w.z) || q.lost > 9) { b.x = w.x; b.z = w.z; q.s = w.s; q.lost = 0; } }
      else if (gfWalk(b, want.x, want.z, Math.min(top + 1, 3 + d), dt) < 0.4) { q.s = want.s ?? aheadS - gap; q.v = b.v; q.lost = 0; }
      aheadS = Math.min(aheadS - gap, q.s ?? 1e9); aheadV = b.v; return;
    }
    // In the queue. While the one in front walks, keep the distance; when it stops, walk on until you bump into it.
    const d = aheadS - q.s, go = aheadV > 0.45, close = gap * (mossy ? 0.86 : 0.68); let want = go ? clamp(aheadV + (d - gap) * 2.4, 0, top) : d > close ? clamp((d - close) * 4 + 0.9, 0, top) : 0; if (go && d < gap * 0.8) want = Math.min(want, aheadV * 0.4);
    const was = q.v; q.v += clamp(want - q.v, -(mossy ? 11 : 22) * dt, (mossy ? 7 : 13) * dt); let s = q.s + q.v * dt; if (!go && s > aheadS - close) { s = Math.max(q.s, aheadS - close); if (was > 1.1 && G.time - (q.bump || -9) > 0.6) { q.bump = G.time; b.jolt = 0.7; if (i > 0) L.list[i - 1].body.jolt = 1; gfVoice(b, 'squeak'); if (i === n - 1 && n > 1) { L.wave = { i: n - 1, t: 0 }; bumped = true; } } q.v = 0; }
    const at = lineAt(s), was2 = Math.hypot(at.x - b.x, at.z - b.z); if (was2 > 0.012) { const a = Math.atan2(at.z - b.z, at.x - b.x), look = lineAt(s + my * 0.35 + 0.3); b.a = lerpAngle(b.a, Math.hypot(look.x - at.x, look.z - at.z) > 0.12 ? Math.atan2(look.z - at.z, look.x - at.x) : a, Math.min(1, dt * (mossy ? 4 : 9))); }
    b.x = at.x; b.z = at.z; q.s = s; b.v = q.v; b.act = q.v > 0.25 ? 'walk' : b.low > 0.5 ? 'crouch' : b.sit > 0.5 ? 'sit' : 'stand'; aheadS = s; aheadV = q.v;
  });
  if (bumped) say('stop');
  if (L.wave) { L.wave.t += dt; if (L.wave.t > 0.1) { L.wave.t = 0; const q = L.list[L.wave.i]; if (q) { q.body.jolt = Math.max(q.body.jolt || 0, 0.8); gfVoice(q.body, 'squeak'); } if (--L.wave.i < 0) L.wave = null; } } // the bump of the last one travels back up
}
function viewLine(dt) { }
