// Watching (Glacius, R12). Dr. Oren's spyglass: hold the right mouse button, or Q. The view narrows to a third. What is worth knowing
// has a thin bone-white ring as soon as it is in the glass at all, and under it stands what to do: hold it still, or wait for something.
// Keep the glass on it while it does what it does, and the pencil draws it on the plan. Looking away loses nothing: what the pencil has
// done stays, and everything here comes again. Is the glass up and the thing nowhere in it, it says on which side it is.
//   WATCH              what can be watched: { id, at() -> { x, y, z } metres, live() -> true while it does it, need: seconds, on() -> does it count now?, sees() -> is nothing in between?,
//                      name: 'The wave', wait: what one waits for while it is not live, hard: need on Starbreaker, ring: how large, as a share of the window (else from size, in metres) }
//   glassOwned(), glassUp()     has the hero the spyglass, and is it at the eye?
//   hallNote(id)       has this been drawn on the plan?     noteAdd(id)
//   drawWatch(c)       everything of the night that lies flat on the screen: the glass, the plan, the snowflakes, the black between two scenes
// No numbers and no bars: the ring trembles while the pencil works, one hears it scratch, and then there is a picture.

const WT = { k: 0, on: null, got: {}, near: null, off: 0, scr: 0, big: 0, page: null, key: '', boxT: 0, left: 0, top: 0, lines: [] };
const WT_RING = 0.15, WT_HOLD = 0.075; // how far from the middle (as an angle) a thing gets its ring and is seen: anywhere in the glass. On Starbreaker it must stand in the middle of it, twice as long, and without a pause.
const kindly = () => lwLevel() !== LW_LEVEL.breaker || stepYields() /* js/leads.js */; // Stargazer and Explorer lead by the hand: a ten-year-old player manages every step at the first try
const ledHere = () => kindly() || guided(); // the words, the marks and the lights: also on Starbreaker for whoever is guided. What the Hall allows stays a matter of the level
const wtHard = () => !kindly() && BK.step === 'g_watch', wtHold = () => (wtHard() ? WT_HOLD : WT_RING), wtNeed = w => (wtHard() ? w.hard || w.need : w.need);
const NOTES = ['walker', 'brann', 'dark', 'hen']; // the first three make the plan; the hen is for those who look twice
const glassOwned = () => !!G.prog && !!G.planet && G.planet.id === 'glacius' && !!chapterOf('glacius').glass;
const glassUp = () => glassOwned() && !G.cine && !G.dialogue && (input.dragging || held('q')) && lookMode() && !screenOpen();
const hallNote = id => !!(chapterOf('glacius').notes || {})[id];
function noteAdd(id) {
  const c = chapterOf('glacius'); c.notes = c.notes || {}; if (c.notes[id]) return false; c.notes[id] = 1; WT.big = 5; WT.key = ''; saveGame();
  if (AUDIO.ctx && NATURE.out) for (let i = 0; i < 9; i++) hiss(0.06 + (i % 3) * 0.03, 0.13, 'bandpass', 2600 + (i % 4) * 500, 1900, i * 0.105, -0.2, 2.2); return true;
}

// Where a thing stands in the picture: how far from the middle, as an angle. Behind the eye: null.
const wtA = new THREE.Vector3(), wtB = new THREE.Vector3();
function wtOff(q) { const cam = R.camera; wtA.set(q.x, q.y + (G.player.under ? 0 : terrainY(q.x, q.z)), q.z).sub(cam.position); const d = wtA.length(); wtB.set(0, 0, -1).applyQuaternion(cam.quaternion); return { d, a: Math.acos(clamp(wtA.dot(wtB) / (d || 1), -1, 1)) }; }
const wtSees = q => { const p = G.player; return !hallShade(p.x / PX, p.y / PX, q.x, q.z, false); };

// The simulation's part. done(id) is called when a thing has been seen through to its end.
function stepWatch(dt, done) {
  if (glassOwned() && held('q') && !lookMode() && !G.kart && !CV.cam && !G.cine && !G.dialogue && !screenOpen()) setView('shoulder', false); // from high above nobody can look through a glass
  const up = glassUp(); WT.k += clamp((up ? 1 : 0) - WT.k, -dt * 7, dt * 5); WT.big = Math.max(0, WT.big - dt); let best = null, bo = 9;
  if (up) wtPull(dt); if (WT.k >= 0.6) for (const w of WATCH) { if (w.on && !w.on() || !w.live() && w.id !== glassWants()) continue; const q = w.at(); if (!q) continue; const o = wtOff(q); if (o.d > (w.far || 70) || o.a > WT_RING) continue; const k = o.a * (w.live() ? 0.3 : 1); if (k > bo || !(w.sees ? w.sees(q) : wtSees(q))) continue; bo = k; best = { w, q, o }; } // what does something comes before what stands about
  WT.near = best; WT.on = best && best.o.a < wtHold() && best.w.live() ? best.w.id : null; if (!WT.on) { if (wtHard() && (WT.off += dt) > 1.2) WT.got = {}; return; } WT.off = 0;
  const w = best.w, n = WT.got[w.id] = (WT.got[w.id] || 0) + dt; if ((WT.scr -= dt) <= 0) { WT.scr = 0.22 + Math.random() * 0.25; if (AUDIO.ctx && NATURE.out) hiss(0.09, 0.05, 'bandpass', 2900, 2100, 0, 0.1, 2.4); } if (n >= wtNeed(w)) { WT.got[w.id] = 0; done(w.id); }
}
// The glass is up: the view is drawn gently to what the task is about. A hand on the mouse always has it.
function wtPull(dt) {
  if (!kindly() || G.time - (LOOK.handAt ?? -9) < 0.45 || WT.k < 0.25) return; const w = WATCH.find(q => q.id === glassWants() && (!q.on || q.on())), q = w && w.at(); if (!q || !(w.lead ? w.lead() : watchThere(w.id))) return;
  const e = R.camera.position, a = angleTo(R.cam.yaw, Math.atan2(q.z - e.z, q.x - e.x)), up = Math.atan2(q.y + terrainY(q.x, q.z) - e.y, Math.hypot(q.x - e.x, q.z - e.z)) - LOOK.tilt; if (Math.abs(a) > 0.02) R.cam.yaw += clamp(a * 3.2, -2.4, 2.4) * dt; if (Math.abs(up) > 0.02) LOOK.tilt = clamp(LOOK.tilt + clamp(up * 3.2, -1.4, 1.4) * dt, -1.1, 0.7);
}
// On which side of the picture something is, in the words of somebody standing beside you.
function sideSay(x, z) { const p = G.player, a = angleTo(R.cam.yaw, Math.atan2(z - p.y / PX, x - p.x / PX)); return Math.abs(a) < 0.5 ? 'ahead of you' : Math.abs(a) > 2.4 ? 'behind you' : a > 0 ? 'on your right' : 'on your left'; }
// The one line under the glass. Nothing at night: there the glass is only for looking.
function glassSay() {
  const say = w => (typeof w.wait === 'function' ? w.wait() : w.wait) || '', n = WT.near; if (n) return n.w.live() ? (n.o.a < wtHold() ? 'Hold it still' : 'A little nearer to the middle') : say(n.w);
  const w = WATCH.find(q => q.id === glassWants() && (!q.on || q.on())); if (!w) return ''; const live = w.live(), q = w.at(); if (!q) return ''; if (kindly() && w.id !== 'wave' && !watchThere(w.id)) return 'First go to the mark'; const name = w.name, e = R.camera.position, a = angleTo(R.cam.yaw, Math.atan2(q.z - e.z, q.x - e.x)), up = Math.atan2(q.y + terrainY(q.x, q.z) - e.y, Math.hypot(q.x - e.x, q.z - e.z)) - LOOK.tilt;
  if (Math.abs(a) > 0.5) return `${name} is ${sideSay(q.x, q.z)}`; if (Math.abs(a) > WT_RING) return `Further to the ${a > 0 ? 'right' : 'left'}`; if (!live && say(w)) return say(w); if (wtOff(q).d > (w.far || 70)) return `${name} is too far away. Go nearer`; if (!(w.sees ? w.sees(q) : wtSees(q))) return `Something stands before ${name.replace(/^The /, 'the ')}. Go nearer`; return Math.abs(up) < WT_RING ? '' : up > 0 ? 'Look higher' : 'Look lower';
}

// ---------- What lies on the screen ----------

const WT_BONE = '236,228,208';
function drawGlass(c) {
  const k = easeIO(clamp(WT.k, 0, 1)); if (k < 0.01) return; const W = window.innerWidth, H = window.innerHeight, x = W / 2, y = H / 2, r = mix(Math.hypot(W, H) / 2, H * 0.4, k);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.arc(x, y, r, 0, TAU, true); c.fillStyle = `rgba(7,6,5,${0.97 * k})`; c.fill();
  const g = c.createRadialGradient(x, y, r * 0.8, x, y, r); g.addColorStop(0, 'rgba(7,6,5,0)'); g.addColorStop(0.7, `rgba(7,6,5,${0.25 * k})`); g.addColorStop(1, `rgba(7,6,5,${0.9 * k})`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r + 1, 0, TAU); c.fill();
  c.strokeStyle = `rgba(150,112,58,${0.55 * k})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 3, 0, TAU); c.stroke(); c.strokeStyle = `rgba(232,196,128,${0.3 * k})`; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r + 6, 3.6, 5.2); c.stroke();
  const n = WT.near; if (n && k > 0.8) { const s = project(n.q.x, n.q.y, n.q.z); if (s) {
    const R0 = n.w.ring ? H * n.w.ring : clamp((n.w.size || 1.3) / n.o.d * (H / 2) / Math.tan(R.camera.fov * Math.PI / 360), 20, H * 0.33), live = WT.on === n.w.id, t = performance.now() / 1000; c.lineWidth = 1.4; c.strokeStyle = `rgba(${WT_BONE},${live ? 0.95 : 0.5})`; c.beginPath(); c.arc(s.x, s.y, R0, 0, TAU); c.stroke();
    if (live) { c.lineWidth = 1; c.strokeStyle = `rgba(${WT_BONE},0.5)`; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU + t * 0.7, q = R0 + 3 + Math.sin(i * 1.7 + Math.floor(t * 9)) * 1.8; c[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(a) * q, s.y + Math.sin(a) * q); } c.stroke(); }
  } }
  if (k > 0.8 && G.planet && !G.paused) { const l = glassSay(); if (l) { const s = leadPx(), v = y + r * 0.78; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `500 ${s}px 'Barlow Condensed', system-ui, sans-serif`; const w = c.measureText(l).width / 2 + s * 1.6, d = c.createLinearGradient(x - w, 0, x + w, 0); d.addColorStop(0, 'rgba(10,11,14,0)'); d.addColorStop(0.14, 'rgba(10,11,14,0.84)'); d.addColorStop(0.86, 'rgba(10,11,14,0.84)'); d.addColorStop(1, 'rgba(10,11,14,0)'); c.fillStyle = d; c.fillRect(x - w, v - s * 0.85, w * 2, s * 1.7); c.fillStyle = BONE; c.fillText(l, x, v + s * 0.04); c.restore(); } }
  // At night the glass shows where a lamplighter will go next: its groove in the floor, paler and paler.
  if (LW.mode === 'night' && k > 0.8) for (const L of LW.list) { if (L.off || L.id === 'sentry' || L.on < 0.5 || wtOff({ x: L.x, y: 1.4, z: L.z }).a > 0.14) continue; const o = {}; for (let i = 1; i <= 12; i++) { lwPlan(L.id, LW.t + i, o); const s = project(o.x, 0.03, o.z); if (!s || Math.hypot(s.x - x, s.y - y) > r) continue; c.fillStyle = `rgba(${WT_BONE},${0.7 * (1 - i / 14)})`; c.beginPath(); c.ellipse(s.x, s.y, 3.4 - i * 0.14, 1.7 - i * 0.07, 0, 0, TAU); c.fill(); } }
  c.restore();
}

// Oren's plan: a folded sheet, the Hall in ink, what you have seen in pencil. Drawn again only when something is new on it.
const PLAN_W = 300, PLAN_H = 172;
function planPage(night) {
  const N = night && bkC().night || {}, ice = !!(N.cup || N.draught); // the Ice Door stands open: in by there
  const key = NOTES.map(n => (hallNote(n) ? 1 : 0)).join('') + (ice ? 'i' : '') + (night ? 'n' + (LW.help > 0 ? 'h' : '') + (LW.slow.winder ? 'w' : '') + (LW.slow.sentry ? 's' : '') : ''); if (WT.key === key && WT.page) return WT.page; WT.key = key;
  const cv = WT.page || document.createElement('canvas'), S = 2; cv.width = PLAN_W * S; cv.height = PLAN_H * S; const c = cv.getContext('2d'); c.setTransform(S, 0, 0, S, 0, 0); WT.page = cv;
  c.fillStyle = '#b9a982'; c.beginPath(); c.moveTo(3, 5); c.lineTo(PLAN_W - 4, 2); c.lineTo(PLAN_W - 1, PLAN_H - 6); c.lineTo(5, PLAN_H - 2); c.closePath(); c.fill();
  for (let i = 1; i < 4; i++) { const x = i * PLAN_W / 4, g = c.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, 'rgba(60,44,22,0)'); g.addColorStop(0.49, `rgba(60,44,22,${i % 2 ? 0.26 : 0.08})`); g.addColorStop(0.51, `rgba(255,244,214,${i % 2 ? 0.1 : 0.22})`); g.addColorStop(1, 'rgba(255,244,214,0)'); c.fillStyle = g; c.fillRect(x - 9, 4, 18, PLAN_H - 8); }
  const e = c.createRadialGradient(PLAN_W / 2, PLAN_H / 2, 60, PLAN_W / 2, PLAN_H / 2, 185); e.addColorStop(0, 'rgba(50,34,14,0)'); e.addColorStop(1, 'rgba(50,34,14,0.55)'); c.fillStyle = e; c.fillRect(0, 0, PLAN_W, PLAN_H);
  // The Hall: north is up, the lake is left.
  const X = x => 14 + (x - 54) * 3.55, Z = z => 22 + (z - 15) * 3.75, ink = 'rgba(38,26,14,0.86)', pencil = 'rgba(28,26,30,0.92)'; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = 1.8; c.strokeRect(X(56), Z(17), X(128) - X(56), Z(47) - Z(17)); c.lineWidth = 0.9; c.beginPath();
  for (const z of [26, 38]) for (let x = 64; x < 120; x += 8) { c.moveTo(X(x + 2.2), Z(z)); c.lineTo(X(x + 5.8), Z(z)); } c.moveTo(X(120), Z(17)); c.lineTo(X(120), Z(29.6)); c.moveTo(X(120), Z(34.4)); c.lineTo(X(120), Z(47)); c.stroke(); c.fillStyle = ink; for (const p of HALL.pillars) { c.beginPath(); c.arc(X(p.x), Z(p.z), 1.9, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(X(88), Z(32), 7, 0, TAU); c.moveTo(X(90.7), Z(44.6)); c.lineTo(X(90.7), Z(40.4)); c.lineTo(X(93.3), Z(40.4)); c.lineTo(X(93.3), Z(44.6)); c.stroke(); c.strokeStyle = 'rgba(38,26,14,0.4)'; for (const s of HALL.shelves) c.strokeRect(X(s.x) - 1, Z(40.9), 2, Z(44.5) - Z(40.9));
  c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); for (let j = 0; j < 9; j++) c[j ? 'lineTo' : 'moveTo'](X(55) - 3 - i * 2.4 + Math.sin(j * 1.9 + i) * 1.2, Z(18 + j * 3.5)); c.stroke(); }
  const line = (pts, w = 1.5, col = pencil, dash = null) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach(([x, z], i) => { const j = (i * 7919 % 5 - 2) * 0.25; c[i ? 'lineTo' : 'moveTo'](X(x) + j, Z(z) - j); }); c.stroke(); c.setLineDash([]); };
  const man = (x, z, lamp) => { const u = X(x), v = Z(z); c.strokeStyle = pencil; c.lineWidth = 1.5; c.beginPath(); c.moveTo(u - 2.4, v + 8); c.lineTo(u, v - 1); c.lineTo(u + 2.4, v + 8); c.moveTo(u, v - 1); c.lineTo(u, v - 4); c.stroke(); c.beginPath(); c.rect(u - 2.3, v - 9, 4.6, 5); c.stroke(); if (lamp) { c.beginPath(); for (const a of [-0.5, 0, 0.5]) { c.moveTo(u + lamp * 5, v - 6.5 + a * 6); c.lineTo(u + lamp * 10, v - 6.5 + a * 13); } c.stroke(); } };
  if (hallNote('walker')) { line([[116, 23.4], [68, 23.4]], 1, pencil, [2, 3]); man(67.5, 21.4, -1); c.strokeStyle = pencil; c.lineWidth = 1.3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(X(71.5) + i * 3.6, Z(19.4)); c.lineTo(X(71.5) + i * 3.6 + 0.6, Z(21.6)); c.stroke(); } if (night && LW.help > 0) { c.strokeStyle = pencil; c.lineWidth = 2; c.beginPath(); c.moveTo(X(67.5) - 8, Z(21.4) + 9); c.lineTo(X(67.5) + 8, Z(21.4) - 10); c.moveTo(X(76), Z(24.6)); c.lineTo(X(112), Z(22.2)); c.stroke(); } } // six strokes: six ticks with its back turned; crossed out when it is at home
  if (hallNote('brann')) { const u = X(118), v = Z(17) - 6; c.strokeStyle = pencil; c.lineWidth = 1.5; c.beginPath(); c.arc(u - 8, v, 3, 0, TAU); c.moveTo(u - 5, v); c.lineTo(u + 4, v); c.lineTo(u + 4, v + 3); c.moveTo(u + 1, v); c.lineTo(u + 1, v + 2.4); c.stroke(); c.beginPath(); c.ellipse(X(118), Z(17), 8, 5, 0, 0, TAU); c.stroke(); for (const [x, z] of ice ? [[128, 32]] : [[128, 32], [58, 47]]) { c.beginPath(); c.moveTo(X(x) - 4, Z(z) - 4); c.lineTo(X(x) + 4, Z(z) + 4); c.moveTo(X(x) + 4, Z(z) - 4); c.lineTo(X(x) - 4, Z(z) + 4); c.stroke(); } }
  if (hallNote('dark')) { const u = X(67.4), v = Z(43.6); c.fillStyle = pencil; c.beginPath(); c.arc(u, v, 6, 0, TAU); c.fill(); c.fillStyle = '#a9d08a'; for (const s of [-2.3, 2.3]) { c.beginPath(); c.arc(u + s, v, 1.3, 0, TAU); c.fill(); } }
  if (hallNote('hen')) { const u = X(80), v = Z(32); c.strokeStyle = pencil; c.lineWidth = 1.4; c.beginPath(); c.ellipse(u, v, 5, 3.5, 0, 0, TAU); c.moveTo(u + 4, v - 2); c.lineTo(u + 6, v - 7); c.lineTo(u + 9, v - 6); c.moveTo(u - 5, v - 1); c.lineTo(u - 8, v - 5); c.moveTo(u - 1, v + 3.5); c.lineTo(u - 1, v + 7); c.moveTo(u + 2, v + 3.5); c.lineTo(u + 2, v + 7); c.stroke(); }
  // Whoever was shown out twice by the same one finds its way on the plan: the groove with arrows, and the place where it stands long.
  const arrow = (x, z, a) => { const u = X(x), v = Z(z); c.beginPath(); for (const s of [-1, 1]) { c.moveTo(u, v); c.lineTo(u - Math.cos(a + s * 0.5) * 6, v - Math.sin(a + s * 0.5) * 6); } c.stroke(); };
  if (night && LW.slow.winder) { const P = HALL.grooves.winder.pts; line([...P, P[0]], 1.2, pencil, [3, 3]); c.lineWidth = 1.4; P.forEach((q, i) => { const w = P[(i + 1) % P.length], d = Math.hypot(w[0] - q[0], w[1] - q[1]); if (d > 12) for (const k of [0.3, 0.7]) arrow(mix(q[0], w[0], k), mix(q[1], w[1], k), Math.atan2(w[1] - q[1], w[0] - q[0])); }); const o = lwPlan('winder', LW_WIND.from + 1); man(o.x, o.z, 1); }
  if (night && LW.slow.sentry) { const o = lwPlan('sentry', 0); man(o.x, o.z, 0); c.strokeStyle = pencil; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI + (i - 0.5) * Math.PI / 3; c.moveTo(X(o.x) + Math.cos(a) * 8, Z(o.z) + Math.sin(a) * 8); c.lineTo(X(o.x) + Math.cos(a) * 17, Z(o.z) + Math.sin(a) * 17); } c.stroke(); }
  if (night) line(ice ? [[52, 52], [58, 51.6], [58, 45.8], [90, 45.8], [92, 45]] : [[131, 13.5], [118, 13.5], [118, 20], [114, 22.4], [73, 22.4], [70.6, 25], [70.6, 38.6], [67.4, 41], [67.4, 45.4], [90, 45.8], [92, 45]], 1.7, 'rgba(120,28,18,0.85)', [4, 3]); // Dr. Oren's own line, in red
  if (night) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(8,11,22,0.46)'; c.fillRect(0, 0, PLAN_W, PLAN_H); c.globalCompositeOperation = 'source-over'; } // by the light of a window
  return cv;
}
function drawPlan(c, dt) {
  const s = G.prog && chapterOf('glacius'), show = s && s.plan && !chapterHas('g_night') && stepFrom('g_watch') && !G.cine && !G.dialogue && WT.k < 0.3; if (!show) { WT.slide = 0; return; }
  if ((WT.boxT -= dt) <= 0) { WT.boxT = 1; const r = $('hud-right').getBoundingClientRect(); WT.top = r.height > 4 && r.bottom < window.innerHeight * 0.7 ? r.bottom : 120; }
  WT.slide = Math.min(1, (WT.slide || 0) + dt * 1.5); const big = WT.big > 0 || GUIDE.flash > 0 && GUIDE.shown > 0 ? 1 : 0; WT.bigK = (WT.bigK || 0) + (big - (WT.bigK || 0)) * Math.min(1, dt * 4);
  const w = mix(150, Math.min(PLAN_W * 1.15, window.innerWidth * 0.3), WT.bigK), h = w * PLAN_H / PLAN_W, x = window.innerWidth - w - 18 + (1 - easeIO(WT.slide)) * (w + 34), y = window.innerHeight - h - 18; /* the right corner: on the left stands what is said */ c.save(); c.globalAlpha = 0.93; c.translate(x + w / 2, y + h / 2); c.rotate(0.02); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 14; c.drawImage(planPage(!!(s.night && s.night.on)), -w / 2, -h / 2, w, h); c.restore();
}
// What Captain Brann has not heard: snowflakes on a dark sleeve.
function flakeShape(c, x, y, r, a) { c.beginPath(); for (let i = 0; i < 6; i++) { const b = a + i / 6 * TAU, u = Math.cos(b), v = Math.sin(b); c.moveTo(x, y); c.lineTo(x + u * r, y + v * r); for (const s of [-0.5, 0.5]) { c.moveTo(x + u * r * 0.55, y + v * r * 0.55); c.lineTo(x + u * r * 0.55 + Math.cos(b + s * 1.6) * r * 0.34, y + v * r * 0.55 + Math.sin(b + s * 1.6) * r * 0.34); } } c.stroke(); }
function drawFlakes(c) {
  const s = chapterOf('glacius'), n = s.flakes | 0; if (!(s.night && s.night.on) || !n || chapterHas('g_night') || G.cine || G.dialogue || WT.k > 0.3) return; const x = window.innerWidth - 24, y = WT.top + 40;
  c.save(); c.fillStyle = 'rgba(26,31,38,0.86)'; c.beginPath(); c.moveTo(x + 24, y - 22); c.lineTo(x - 12 - n * 26, y - 17); c.quadraticCurveTo(x - 20 - n * 26, y, x - 12 - n * 26, y + 17); c.lineTo(x + 24, y + 24); c.closePath(); c.fill(); c.strokeStyle = 'rgba(128,97,58,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6 - n * 26, y - 16); c.quadraticCurveTo(x - 14 - n * 26, y, x - 6 - n * 26, y + 16); c.stroke();
  c.strokeStyle = 'rgba(240,247,255,0.95)'; c.lineWidth = 1.5; for (let i = 0; i < n; i++) flakeShape(c, x - 6 - i * 26, y + (i % 2 ? 3 : -2), 9.5, i * 0.7); c.restore();
}
function drawWatch(c) {
  if (!G.planet || G.planet.id !== 'glacius' || !G.prog || G.title || G.flight) { WT.k = 0; return; } const dt = Math.min(0.1, R.realDt || 0.016);
  if (!G.cine && !G.dialogue) { drawGlass(c); drawPlan(c, dt); drawFlakes(c); }
  if (BK.black > 0.003) { c.fillStyle = `rgba(4,5,8,${Math.min(1, BK.black)})`; c.fillRect(0, 0, window.innerWidth, window.innerHeight); }
}
