// EARTH, the radio: one station, one tired presenter, on in every closed car. It says what a game would write on the screen: the mood as the weather, the wardens as
// traffic news, what you have just done as a small item nobody believes. Between items the one record that was on the turntable at twelve past four. The radio waits for anybody who speaks, and for a co-driver.
//   radioSay('mood'|'tut'|'church'|'tremor'|'done_<job>'|'dawn')   news; it comes when you next sit in a car, if that is soon enough

const RADIO = { t: 7, news: [], n: 0, said: {}, cars: ['city', 'cab', 'van', 'trike', 'bus', 'trolley', 'etown', 'family', 'taxi'] };
const RADIO_ITEMS = ['E024', 'E025', 'E026', 'E034'];
function radioSay(what) {
  if (typeof EW === 'undefined' || !G.prog) return; const add = (id, keep = 240) => { if (RADIO.news.some(q => q.id === id)) return; RADIO.news.push({ id, till: G.time + keep }); if (RADIO.news.length > 3) RADIO.news.shift(); RADIO.t = Math.min(RADIO.t, 6); };
  if (what === 'mood') { const p = earthPiece(G.player.x / PX, G.player.y / PX), b = typeof moodBand === 'function' ? moodBand(p) : 0; add(['E027', 'E028', 'E029'][clamp(b, 0, 2)], 300); } else if (what === 'tut') add('E030', 120); else if (what === 'church') add('E031', 120); else if (what === 'tremor') add('E035', 150); else if (what === 'dawn') { RADIO.news = []; add('E036', 1e9); } else if (typeof what === 'string' && what.startsWith('done_')) add(RADIO.said.E033 ? 'E032' : 'E033', 600);
}
const radioOn = () => { const k = roadRide(); return !!k && RADIO.cars.includes(k.kind) && !k.hall && !G.cine && !G.dialogue && !(typeof LD !== 'undefined' && LD.on); }; // and not on the last drive
function stepRadio(dt) {
  if (typeof EW === 'undefined') return; if (Voice.who === 'radio' && KN.say.some(l => l[0] !== 'radio')) Voice.stop(); /* whoever wants to speak interrupts it */ if (!radioOn()) { RADIO.t = Math.max(RADIO.t, 5); return; } if (remarksBusy()) { RADIO.t = Math.max(RADIO.t, 2.5); return; } RADIO.t -= dt; if (RADIO.t > 0) return;
  const g = JW.guide, turn = g && g.turns.find(t => !t.done && t.i > g.i); if (earthJob && (easyWay() < 2 && turn && (turn.i - g.i) * 2 < 110 || earthJob === 'e_plates' && JW.plates && JW.plates.rest > 0)) { RADIO.t = 3; return; } // whoever sits beside you comes first
  RADIO.news = RADIO.news.filter(q => q.till > G.time); let id = RADIO.news.length ? RADIO.news.shift().id : null; if (!id) { if (dawnK() > 0.5) { RADIO.t = 60; return; } const L = RADIO_ITEMS.filter(q => !(G.time - (RADIO.said[q] ?? -1e9) < 700)); id = L[RADIO.n++ % (L.length || 1)] || null; }
  if (id) { RADIO.said[id] = G.time; roadLine(id); } RADIO.t = id ? 70 + Math.random() * 40 : 50;
}

// ---------- The record ----------
// It belongs to the composer (js/score13.js, earthRecord): one turntable for the whole town, a small loudspeaker in the dashboard. The orchestra is silent as long as it turns; on the last drive the radio is off.
function viewRadio() {
  if (typeof earthRecord !== 'function') return; const c = AUDIO.ctx; if (!c || AUDIO.muted || c.state !== 'running') return; const on = radioOn() && !G.paused && !(typeof LD !== 'undefined' && LD.on);
  earthRecord('car', on ? (remarksBusy() ? 0.4 : 1) : 0); if (!on) return; hum('radio', { type: 'noise', gain: 0.003, filter: 2300, q: 0.5 }); if (!(RADIO.hush > G.time)) { RADIO.hush = G.time + 5; scoreHush(6); }
}
