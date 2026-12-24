// Your friends at road speed (Kesh). Zapachou rides in the basket of the sail buggy, zaps what comes near and, when you whistle,
// jumps onto an engine. Dracofour lays his line of fire along one side of the convoy, and every cart there swerves away.

const PAL = { on: false, t: 3, leap: null };
const palSeat = (p, k) => { const c = Math.cos(k.heading), s = Math.sin(k.heading); return { x: p.x + (-0.5 * c - 0.62 * s) * PX, y: p.y + (-0.5 * s + 0.62 * c) * PX, z: 0.86 + (k.air || 0) }; };
function roadPal(dt, p, st) { // asked first by followHero (js/buddy.js). True: it has a place of its own now
  const k = G.kart; if (!onRoad() || !k || k.kind !== 'sail') { if (PAL.on) { PAL.on = false; PAL.leap = null; BD.z = 0; BD.vx = BD.vy = 0; BD.x = p.x - Math.cos(p.angle) * 60; BD.y = p.y - Math.sin(p.angle) * 60; mrrp(1); } return false; }
  if (!PAL.on) { PAL.on = true; PAL.t = 2.5; PAL.leap = null; mrrp(1.2, 1.1); } const q = palSeat(p, k); BD.speed = 0; BD.vx = BD.vy = 0; BD.idle = 0; BD.lead = null; BD.charge = FR.ready.zap; PAL.t -= dt;
  const carts = keshCarts().filter(e => !(e.cart.state === 'leave')).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y)), near = carts[0], L = PAL.leap;
  if (L) { // out, two seconds on the engine, and home
    L.t += dt; const e = L.e, on = { x: e.x + 1.2 * PX, y: e.y, z: 1.62 }, out = clamp(L.t / 0.36, 0, 1), back = clamp((L.t - 2.1) / 0.4, 0, 1), u = back > 0 ? 1 - back : out; BD.x = mix(q.x, on.x, u); BD.y = mix(q.y, on.y, u); BD.z = mix(q.z, on.z, u) + Math.sin(u * Math.PI) * 1.5; BD.a = Math.atan2(on.x - q.x, on.y - q.y) + (back > 0 ? Math.PI : 0); BD.want = 1.6; BD.glow = 4;
    if (out >= 1 && !L.hit) { L.hit = 1; e.cart.stall = 2; e.cart.reel = 0; friendHit(e, 'zap', 0.5, { big: true }); strikeFlash(e, 1); word3('ZAP!', e.x, e.y); shakeCamera(9); sfx('impact', 0.5); buddyClip('discharge', true); } else if (u >= 1 && Math.random() < dt * 24) { sparkAt(e.x + 40, e.y, 1.5, 1); if (Math.random() < 0.3) kHiss(0.1, 0.12, 'bandpass', 3200, 1800, 0, 0, 2); }
    if (back >= 1 || e.dead && L.t < 2.1 && (L.t = 2.1, false)) { PAL.leap = null; PAL.t = 4; mrrp(1.3, 1.2); } return true;
  }
  BD.x = q.x; BD.y = q.y; BD.z = q.z; BD.a = lerpAngle(BD.a, near && dist(near.x, near.y, p.x, p.y) < 9 * PX ? Math.atan2(near.x - q.x, near.y - q.y) : Math.PI / 2 - k.heading, Math.min(1, dt * 8)); BD.want = 1.3; if (BD.clip !== 'idle' && !BD.once) buddyClip('idle');
  if (BD.big) { BD.big = null; if (near && FR.ready.zap >= 1 && dist(near.x, near.y, p.x, p.y) < 34 * PX) { FR.ready.zap = 0; PAL.leap = { e: near, t: 0 }; yelp(); return true; } }
  if (PAL.t <= 0 && near && dist(near.x, near.y, p.x, p.y) < 8 * PX) { PAL.t = 6 * friendPace(); for (let i = 0; i < 3; i++) arc(q.x, q.y, near.x, near.y); near.cart.reel = Math.max(near.cart.reel, 0.5); friendHit(near, 'zap', 0.16, {}); strikeFlash(near, 0.6); BD.fluff = 1.3; BD.glow = 3; buddyClip('act', true); if (!st.zapped) st.zapped = 1; }
  return true;
}
// Dracofour, called on the road: along the side where your enemy is, low, from behind to the front.
function roadFire(e) {
  const side = Math.sign(e.y / PX - CV.mid) || 1, p = G.player; dragonTo('pass', { k: DG.k, M: { x: clamp(p.x / PX + 4, 50, 92), z: CV.mid + side * 10.5 }, e: null, dx: 1, dz: 0, ox: 0, oz: side * 2.5, lit: false, len: 42, road: side }); DG.wait = 6; DG.said = (DG.said || 0) + 1; FR.ready.kiln = 0; dragonRoar(1); sfx('rushUp', 0.4);
}
function roadScare(side) { // the fire is lit: whoever drives there gets out of its way, whoever jumps there jumps short
  for (const e of G.enemies) { if (e.dead) continue; const s = Math.sign(e.y / PX - CV.mid) || 1; if (s !== side) continue; if (e.cart) { e.cart.scare = 5; e.cart.state = 'round'; e.cart.t = 5.5; } else if (e.road === 'hop' && e.deck !== 2) { e.sideZ = side; e.hp = 0; killEnemy(e, 0, side); } }
}
