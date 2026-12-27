// EARTH comes late. Its stone, its models and its people are 29 MB: whoever never flies there need not wait for them. They are asked for when the ship is about to set course for Earth
// (the step "to Earth" of the story), when somebody goes there otherwise, or when a saved game stands there. Like the voices they are scripts, so that it also works from a folder on a disk.
const EARTH_FILES = { earth: 6.3, earthforms: 4.5, earthseat: 0.3, earthbell: 0.3, earthroot: 1.9, named: 11.4, people: 3.2, 'cars-earth': 2.9, child: 1.2, earthfigures: 0.2, earthtoday: 0.1, earthshops: 0.9, 'look-street-set': 6.9, 'look-street-1': 0.8, 'look-street-2': 1.1, 'look-street-3': 0.5, 'look-street-4f': 0.1, 'look-bits': 0.5 }; // and how many MB each has, for the number that is shown
const ELD = { state: 'idle', got: {}, bad: [], wait: [], box: null };
const earthHere = () => ELD.state === 'here';
function earthFetch(then) {
  if (then) { if (earthHere()) { then(); return; } ELD.wait.push(then); } if (ELD.state !== 'idle') return; ELD.state = 'loading'; let open = Object.keys(EARTH_FILES).length;
  const end = () => { if (--open) return earthWaitText(); ELD.state = 'here'; earthWaitText(); if (ELD.bad.length) console.warn('Earth has to do without: ' + ELD.bad.join(', ')); for (const f of ELD.wait.splice(0)) f(); };
  const get = (name, again) => { const s = document.createElement('script'); s.src = `assets/${name}.js`; s.async = true; s.onload = () => { ELD.got[name] = 1; end(); }; s.onerror = () => { if (again) setTimeout(() => get(name, false), 1500); else { ELD.bad.push(name); end(); } }; document.head.appendChild(s); };
  for (const n of Object.keys(EARTH_FILES)) get(n, true);
}
// The way into a game that stands on Earth: true means "not yet", and go() comes back when everything is there. The veil stays until the first pictures are out: they take the longest.
function earthWaits(planet, go) { if (planet !== 'earth' || earthHere()) return false; earthWaitShow(true); earthFetch(() => { go(); earthVeilSoon(); }); return true; }
function earthVeilSoon() { let n = 4; const f = () => { if (READY.hold || READY.building || --n > 0) requestAnimationFrame(f); else if (!(G.cine && G.cine.veil)) { earthWaitShow(false); earthHum(false); } }; requestAnimationFrame(f); } // behind the cover (js/ready.js) it stays until the world is there
// The veil between two worlds: the black of the flight, and stars that come towards you. While the town is reckoned and its programs are made the game cannot draw, for up to ten seconds at the first landing;
// this moves by opacity and transform alone, which a browser does without the game as long as the card has a moment for it.
function earthWaitShow(on, mute) { // mute: without the sentence (on the way back)
  if (!on) { const b = ELD.box; ELD.box = ELD.say = null; if (b) { b.style.opacity = 0; b.style.pointerEvents = 'none'; setTimeout(() => b.remove(), 900); } return; } if (ELD.box) return;
  if (!ELD.css) { ELD.css = document.createElement('style'); ELD.css.textContent = '@keyframes earthstars { 0% { transform: scale(.35); opacity: 0; } 25% { opacity: .85; } 80% { opacity: .85; } 100% { transform: scale(2.6); opacity: 0; } } #earth-veil i { position: absolute; left: 50%; top: 50%; width: 2px; height: 2px; border-radius: 50%; will-change: transform, opacity; animation: earthstars 9s linear infinite; } @media (prefers-reduced-motion: reduce) { #earth-veil i { animation-duration: 60s; } }'; document.head.append(ELD.css); }
  const d = ELD.box = document.createElement('div'), say = ELD.say = document.createElement('span'); d.id = 'earth-veil'; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;inset:0;z-index:60;overflow:hidden;opacity:0;transition:opacity .55s ease-out;background:radial-gradient(ellipse 80% 70% at 50% 46%, #0b0d16 0%, #06070c 60%, #030406 100%)';
  for (let l = 0; l < 4; l++) { const i = document.createElement('i'), a = []; for (let n = 0; n < 120; n++) { const w = Math.random() * TAU, r = 6 + 62 * Math.sqrt(Math.random()), q = Math.random(); a.push(`${(Math.cos(w) * r).toFixed(1)}vmax ${(Math.sin(w) * r).toFixed(1)}vmax 0 ${q < 0.8 ? 0 : 0.5}px ${q < 0.72 ? 'rgba(205,216,236,.75)' : q < 0.9 ? 'rgba(150,140,220,.8)' : 'rgba(236,206,160,.85)'}`); } i.style.boxShadow = a.join(','); i.style.animationDelay = `${-2.25 * l}s`; d.append(i); }
  say.style.cssText = 'position:absolute;left:0;right:0;bottom:19vh;text-align:center;color:#c9d2de;font:500 clamp(18px,1.6vw,30px) "Barlow Condensed",sans-serif;text-shadow:0 1px 6px #000'; say.append(Object.assign(document.createElement('b'), { textContent: worldTitle('earth') }), document.createElement('span')); if (!mute) { d.append(say); landOnce(d, 'position: absolute; left: 8vw; right: 8vw; bottom: calc(19vh - 3em)'); /* js/ready.js */ } document.body.append(d); earthWaitText(); void d.offsetWidth; d.style.opacity = 1;
}
function earthWaitText() { if (!ELD.say) return; let a = 0, b = 0; for (const [n, mb] of Object.entries(EARTH_FILES)) { b += mb; if (ELD.got[n]) a += mb; } ELD.say.lastChild.textContent = 'Earth is far away.' + (earthHere() ? '' : ` ${Math.round(a / b * 100)} %`); }
// The ship under it: a low hum that nobody has to end, and that ends by itself. Sound goes on while the game stands still.
function earthHum(on) {
  const ctx = AUDIO.ctx, H = ELD.hum; if (!on) { ELD.hum = null; if (H) { const t = H.ctx.currentTime; H.g.gain.cancelScheduledValues(t); H.g.gain.setTargetAtTime(0, t, 0.9); for (const s of H.src) s.stop(t + 6); } return; } if (H || !ctx || !NATURE.out || !AUDIO.noise) return;
  const g = ctx.createGain(), t = ctx.currentTime, src = []; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.4); g.connect(NATURE.out);
  for (const [f, v] of [[46, 0.16], [69.3, 0.06], [92.6, 0.03]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f; a.gain.value = v; o.connect(a).connect(g); o.start(t); src.push(o); }
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); n.buffer = AUDIO.noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 170; a.gain.value = 0.30; n.connect(f).connect(a).connect(g); n.start(t); src.push(n); for (const s of src) s.stop(t + 60); ELD.hum = { ctx, g, src };
}
// The machine that plays the tests starts in the middle of things: it gets the files with the page, unless it asks for the real way with SF_LAZY.
if (navigator.webdriver && !window.SF_LAZY) { ELD.state = 'here'; for (const n of Object.keys(EARTH_FILES)) document.write(`<script src="assets/${n}.js"><\/script>`); }
else setInterval(() => { if (ELD.state === 'idle' && typeof G !== 'undefined' && typeof stepIs === 'function' && G.running && G.prog && !G.title && stepIs('to_earth')) earthFetch(); }, 2000);
