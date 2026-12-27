// The people before the shops of the new avenue, once its lights are back: they stand in the town's own crowd (CROWD.list, with `wait` like those of js/stranded.js), with its bodies, clothes and ways of standing. Load after js/stranded.js.
// at: metres of the avenue (js/look-street.js); a: where they look, there; lk, way: who they are and which clothes; pair: the one they talk to; few: not on the weak levels, which have six bodies for everybody.
const SHOPFOLK = {
  world: null, t: 0, chkT: 0, on: [], out: 150, near: 4, // near: so many metres a place of the story stays free
  list: [
    { at: [13.2, -9.2], a: 1.25, lk: 15, way: 1, hands: '', pair: 1 }, { at: [14.15, -8.85], a: -1.89, lk: 9, way: 2, hands: '', pair: 0 }, // before the shop with the porcelain
    { at: [12.0, 8.0], a: 2.7, lk: 10, way: 0, hands: 'phone' }, // the car is charging
    { at: [38, -8.6], a: 0.35, lk: 16, way: 2, hands: 'phone', few: 1 },
    { at: [46, 8.4], a: 2.2, lk: 20, way: 0, hands: 'pocket', few: 1 }, // looks across the avenue
    { at: [12.4, 14.66], a: Math.PI + 0.15, lk: 21, way: 0, hands: '', few: 1, seat: 0.33 }, // sits on the steps of the library; seat: how high, in the metres of the avenue
  ],
};
const shopSpot = i => { const q = SHOPFOLK.list[i], [x, z] = ntW(...q.at), s = { x, z, a: q.a - Math.atan2(NT.sin, NT.cos) }; return q.seat === undefined ? besideCar(s) : s; }; // the places are chosen by hand: 1.2 m and more from a pane, out of the way of cars
// One speaks and the other nods over; now and then they change.
function shopTalk(w) {
  const o = SHOPFOLK.on[SHOPFOLK.list[w.shop].pair]; if (!o || o.gone || o.off || w.hd > 20) return; const t = G.time / 3.7, k = t % 1, mine = (Math.floor(t) & 1) === (w.shop & 1);
  if (w.hd > 4.5 || (mine ? k < 0.75 : k > 0.1)) w.look = [o.x, o.z]; if (mine && k < 0.75) w.talks = G.time + 0.2; // whoever comes close is looked at in between
}
// Where a talk of the story happens, or a job begins, nobody stands about.
function shopFree(s) {
  const far = p => !p || p.x === undefined || Math.hypot(p.x - s.x, p.z - s.z) > SHOPFOLK.near; if (!far(goalPlace())) return false;
  for (const id in EARTH_FOLK) if (!far(EARTH_FOLK[id].npc && EARTH_FOLK[id].npc.at())) return false; for (const id in STRANDED.folk) if (!far(STRANDED.folk[id].pos)) return false; return true;
}
function stepShopFolk(dt) {
  const S = SHOPFOLK; if (S.world !== R.world) { S.world = R.world; S.on = []; S.t = 0; S.chkT = 0; S.cars = null; } S.t += dt; if ((S.chkT -= dt) > 0) return; S.chkT = 0.5;
  if (S.cars !== WHEELS.world && WHEELS.world === R.world) { S.cars = WHEELS.world; for (const w of S.on) if (w && w.seat === undefined) { const s = besideCar({ x: w.x, z: w.z }); w.x = s.x; w.z = s.z; } } // your own car may stand there, and at a landing the cars are laid after the people
  const here = strandNow() && !!EARTH.places && G.running && EHOME.parts.length > 0 && ntIsHome(), lite = earthLite();
  S.list.forEach((q, i) => {
    let w = S.on[i]; if (w && (w.gone || w.off)) w = S.on[i] = null; if (!w && !here) return; const [X, Z] = ntW(...q.at), d = Math.hypot(X - CROWD.hx, Z - CROWD.hz), unseen = d > 60 || crowdHidden(X, Z);
    if (w) { if (d > S.out || !here && unseen || unseen && (q.few && lite || !shopFree(w))) { crowdDrop(k => k === w); S.on[i] = null; } return; }
    if (d > S.out - 15 || q.few && lite || !(S.t < 3 || unseen)) return; const s = shopSpot(i); if (!shopFree(s)) return; const L = TODAY_LOOKS[q.lk];
    w = S.on[i] = crowdPut({ x: s.x, z: s.z, a: s.a, um: -1, keep: true, keepA: true, chance: 0, tone: L.tone, woman: L.figure === 'woman', wait: 'shop' + i, shop: i, look0: q.lk }); if (q.pair !== undefined) w.act2 = shopTalk; w.way = q.way; w.hands = q.hands; todayAs(w, q.lk); if (q.seat !== undefined) { w.seat = NT.y + q.seat - hillAt(s.x, s.z); w.noCoat = true; } // the simple shapes cannot sit: whoever sits is only there with a body
  });
}
{ const was = drawBody; drawBody = function (b, w, dt) {
  if (w.seat === undefined) return was(b, w, dt); const m = b.model, d = w.hd ?? 9; m.position.set(w.x, w.seat - 0.45 + SIT_UP, w.z); m.rotation.y = w.a; m.scale.setScalar(w.tall); if (d > 26 && (CROWD.tick + w.id) % 2) return;
  if (b.phone) b.phone.visible = false; sitDown(m, G.time + w.id); handsOnKnees(m); todayFace(b, w, d); if (d < 7) lookTowards(m, CROWD.hx, 1.6, CROWD.hz, 0.7, dt); else lookTowards(m, w.x + Math.sin(w.a) * 6, 1.2, w.z + Math.cos(w.a) * 6, 0.5, dt);
}; }
{ const was = stepCrowd; stepCrowd = function (dt) { was(dt); if (CROWD.list) stepShopFolk(dt); }; }
