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
};
