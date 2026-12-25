// Who speaks with which voice. One row per character; change a row and only that character has to be recorded again.
//   voice  stock voices of Kokoro-82M: 'name', or a mix such as 'am_puck*0.5+af_jessica*0.5' (af/am American woman/man, bf/bm British woman/man)
//   pitch  semitones: below 0 a bigger speaker, above 0 a smaller one         speed  1 = the voice's own pace         lang  'a' American, 'b' British reading
//   stir   a second voice, a little of which goes into some of the extra takes of big scenes
//   sound  how the game plays it (js/voice.js, way()): ship = ARIA, close; air = radio; near = somebody in front of you. In flight everybody but ARIA is on the radio.
// Chosen by measuring: words understood, a guess of naturalness, and how unlike each other two people sound who talk to each other (nobody has listened yet).
exports.CAST = {
  aria:   { voice: 'af_heart', speed: 0.93, pitch: 0, lang: 'a', stir: 'af_bella', sound: 'ship' },
  voss:   { voice: 'bm_lewis*0.5+am_onyx*0.5', speed: 0.88, pitch: -1, lang: 'b', stir: 'am_fenrir', sound: 'air; near on Pyra' },
  magpie: { voice: 'af_river', speed: 1.02, pitch: 0, lang: 'a', stir: 'af_sarah', sound: 'near; air when she calls' },
  tobi:   { voice: 'am_puck*0.5+af_jessica*0.5', speed: 0.88, pitch: 2.5, lang: 'a', stir: 'am_liam', sound: 'near' },
  mira:   { voice: 'af_nicole*0.3+bf_emma*0.7', speed: 0.88, pitch: -1.5, lang: 'b', stir: 'bf_isabella', sound: 'near' },
  brann:  { voice: 'bm_george', speed: 0.95, pitch: 0, lang: 'b', stir: 'bm_daniel', sound: 'near' },
  oren:   { voice: 'bf_isabella', speed: 1.05, pitch: 0, lang: 'b', sound: 'near' },
  nalu:   { voice: 'am_adam*0.4+am_fenrir*0.6', speed: 0.84, pitch: -2, lang: 'a', sound: 'near' },
  kiri:   { voice: 'af_kore', speed: 0.98, pitch: 0, lang: 'a', sound: 'near' },
  zara:   { voice: 'af_aoede', speed: 0.92, pitch: 0, lang: 'a', sound: 'near' },
  ves:    { voice: 'bm_fable', speed: 0.82, pitch: -0.7, lang: 'b', sound: 'near' },
  lio:    { voice: 'bf_lily*0.45+am_puck*0.55', speed: 0.84, pitch: 3.5, lang: 'b', sound: 'near' },
  ilse:   { voice: 'af_kore*0.5+af_alloy*0.5', speed: 0.96, pitch: -1.2, lang: 'a', stir: 'af_kore', sound: 'near' },
  dex:    { voice: 'am_onyx', speed: 0.96, pitch: 0, lang: 'a', sound: 'near' },
  raxa:   { voice: 'bf_alice*0.5+af_sarah*0.5', speed: 0.94, pitch: -1.2, lang: 'b', sound: 'near' },
  shade:  { voice: 'am_onyx*0.55+af_nicole*0.45', speed: 0.88, pitch: -1.5, lang: 'a', stir: 'bm_lewis', sound: 'near' },
  ilo:    { voice: 'am_michael', speed: 0.94, pitch: 0, lang: 'a', stir: 'am_puck', sound: 'near' },
  tock:   { voice: 'bm_lewis*0.6+bm_daniel*0.4', speed: 1.04, pitch: 2, lang: 'b', stir: 'bm_george', sound: 'near' }, // a tin knight, a little too grand, as if freshly wound
  dob:    { voice: 'am_echo*0.5+am_santa*0.5', speed: 0.8, pitch: -3, lang: 'a', sound: 'near' }, // the gravedigger: huge, slow, kind
  ottoline: { voice: 'bf_alice*0.5+af_nova*0.5', speed: 0.9, pitch: -0.8, lang: 'b', sound: 'near' }, // a countess enjoying herself
  minna:  { voice: 'af_sky', speed: 1.1, pitch: 1.5, lang: 'a', sound: 'near' }, // the clockmaker, quick and light
  docent: { voice: 'bm_daniel', speed: 0.95, pitch: 0, lang: 'b', sound: 'near' },
  // ----- Earth: tired and dry, never loud. ff_siwis is a French stock voice, if_sara and im_nicola Italian, jf_gongitsune Japanese: a little of them gives the colour of home, read by the English rules -----
  colette: { voice: 'ff_siwis*0.5+bf_alice*0.5', speed: 0.92, pitch: -0.8, lang: 'b', sound: 'near' }, // the warden: flat, exact, never hurried
  basile: { voice: 'ff_siwis*0.3+am_onyx*0.7', speed: 0.82, pitch: -2.5, lang: 'b', stir: 'bm_lewis', sound: 'near' }, // the kiln: slow and low
  odile:  { voice: 'bf_emma*0.5+af_sarah*0.5', speed: 0.98, pitch: -1, lang: 'b', sound: 'near' }, // the bus: brisk
  marius: { voice: 'ff_siwis*0.25+am_adam*0.75', speed: 0.94, pitch: -1, lang: 'a', stir: 'am_fenrir', sound: 'near' }, // the porter, used to a large hall
  sana:   { voice: 'af_jessica', speed: 0.98, pitch: 0, lang: 'a', stir: 'af_nova', sound: 'near' }, // twenty, short sentences
  pym:    { voice: 'bm_lewis*0.4+bm_daniel*0.6', speed: 0.88, pitch: 1.2, lang: 'b', stir: 'bm_george', sound: 'near' }, // very correct
  tosca:  { voice: 'if_sara*0.7+im_nicola*0.3', speed: 0.88, pitch: 0, lang: 'a', sound: 'near' }, // the boat: old and amused
  aldo:   { voice: 'im_nicola*0.6+bm_fable*0.4', speed: 0.86, pitch: 0, lang: 'b', sound: 'near' }, // the clerk: soft, wounded
  emile:  { voice: 'am_santa*0.5+am_michael*0.5', speed: 0.82, pitch: -1, lang: 'a', sound: 'near' }, // the herd: unhurried
  haru:   { voice: 'jf_gongitsune*0.6+af_kore*0.4', speed: 0.84, pitch: -1.5, lang: 'a', sound: 'near' }, // the bell: quiet
  leonie: { voice: 'ff_siwis*0.6+af_river*0.4', speed: 0.86, pitch: -2, lang: 'a', sound: 'near' }, // very old, sharp
  radio:  { voice: 'af_nicole*0.4+am_michael*0.6', speed: 0.88, pitch: 0, lang: 'a', sound: 'air' }, // one presenter, awake too long
  sleeper: { voice: 'am_echo', speed: 0.8, pitch: -1, lang: 'a', sound: 'near' },
  // Earth, the people of today (js/earthyear.js). Only voices that are at home in English, for everybody: chosen by age, pace and how unlike the others they are, never by where somebody comes from. No accent is put on anybody.
  awa:    { voice: 'af_nova*0.7+af_sky*0.3', speed: 0.9, pitch: -2, lang: 'a', sound: 'near' }, // the night nurse: low, calm, exact
  yanis:  { voice: 'am_puck', speed: 1.08, pitch: 1, lang: 'a', stir: 'am_liam', sound: 'near' }, // seventeen, quick, proud
  bakary: { voice: 'bm_george*0.65+am_eric*0.35', speed: 0.88, pitch: -1.8, lang: 'b', sound: 'near' }, // the relief driver: slow, formal, low (the deepest places were taken: Voss, Basile, Émile)
  ines:   { voice: 'af_nova', speed: 1.1, pitch: 0, lang: 'a', stir: 'af_bella', sound: 'near' }, // the engineer: clear, fast, dry
  deniz:  { voice: 'af_jessica*0.5+am_echo*0.5', speed: 0.98, pitch: 0, lang: 'a', stir: 'af_nicole', sound: 'near' }, // up at the wire: short, low
  lurdes: { voice: 'bf_emma', speed: 0.86, pitch: -2.6, lang: 'b', stir: 'bf_lily', sound: 'near' }, // seventy, a gilder: she judges
  kim:    { voice: 'bf_lily', speed: 1, pitch: 0.8, lang: 'b', stir: 'af_sky', sound: 'near' }, // twenty, an examination at eight
  bus:    { voice: 'bf_emma', speed: 0.96, pitch: 0.8, lang: 'b', stir: 'bf_isabella', sound: 'air' }, // the recorded voice of the stops
  // The street: several people behind one name. Which of them says a line is fixed by the line, or by v in say.js.
  street1: { sound: 'near', many: [{ voice: 'ff_siwis*0.25+am_fenrir*0.75', speed: 0.93, pitch: -1, lang: 'a' }, { voice: 'am_echo*0.6+bm_lewis*0.4', speed: 0.88, pitch: 0, lang: 'b' }, { voice: 'am_adam*0.5+bm_george*0.5', speed: 0.85, pitch: -1.5, lang: 'a' }] },
  street2: { sound: 'near', many: [{ voice: 'ff_siwis*0.6+af_alloy*0.4', speed: 0.92, pitch: -1.5, lang: 'a' }, { voice: 'af_alloy*0.6+bf_alice*0.4', speed: 0.9, pitch: -1.5, lang: 'b' }, { voice: 'bf_lily*0.6+ff_siwis*0.4', speed: 0.92, pitch: -1.5, lang: 'b' }] },
  street3: { voice: 'am_liam*0.5+bm_lewis*0.5', speed: 0.94, pitch: 0, lang: 'b', sound: 'near' }, // the passengers: one man, one woman
  street4: { voice: 'ff_siwis*0.6+af_bella*0.4', speed: 0.94, pitch: 0, lang: 'a', sound: 'near' },
};
exports.CAST.street = { sound: 'near', many: [...exports.CAST.street1.many, ...exports.CAST.street2.many, // one figure and one line: v says who
  { voice: 'bm_fable', speed: 0.94, pitch: 0, lang: 'b' }, { voice: 'am_liam', speed: 1.04, pitch: 0.8, lang: 'a' }, { voice: 'am_michael*0.5+bm_fable*0.5', speed: 0.98, pitch: -0.5, lang: 'b' }, { voice: 'af_aoede', speed: 0.94, pitch: -0.8, lang: 'a' }] }; // 6 the father with the pram, 7 the rider, 8 Olivier the barrister, 9 Samia the chemist
exports.castOf = l => { const c = exports.CAST[l.who]; if (!c.many) return c; const r = require('./say.js').SAY[l.id], v = r && r.v !== undefined ? r.v : [...l.id].reduce((s, q) => s + q.charCodeAt(0), 0) % c.many.length; return { ...c, ...c.many[v] }; };
