// EARTH comes late. Its stone, its models and its people are 29 MB: whoever never flies there need not wait for them. They are asked for when the ship is about to set course for Earth
// (the step "to Earth" of the story), when somebody goes there otherwise, or when a saved game stands there. Like the voices they are scripts, so that it also works from a folder on a disk.
const EARTH_FILES = { earth: 6.3, earthforms: 4.5, earthseat: 0.3, earthbell: 0.3, earthroot: 1.9, named: 11.4, people: 3.2, 'cars-earth': 2.9, child: 1.2, earthfigures: 0.2 }; // and how many MB each has, for the number that is shown
const ELD = { state: 'idle', got: {}, bad: [], wait: [], box: null };
const earthHere = () => ELD.state === 'here';
function earthFetch(then) {
  if (then) { if (earthHere()) { then(); return; } ELD.wait.push(then); } if (ELD.state !== 'idle') return; ELD.state = 'loading'; let open = Object.keys(EARTH_FILES).length;
  const end = () => { if (--open) return earthWaitText(); ELD.state = 'here'; if (ELD.bad.length) console.warn('Earth has to do without: ' + ELD.bad.join(', ')); for (const f of ELD.wait.splice(0)) f(); };
  const get = (name, again) => { const s = document.createElement('script'); s.src = `assets/${name}.js`; s.async = true; s.onload = () => { ELD.got[name] = 1; end(); }; s.onerror = () => { if (again) setTimeout(() => get(name, false), 1500); else { ELD.bad.push(name); end(); } }; document.head.appendChild(s); };
  for (const n of Object.keys(EARTH_FILES)) get(n, true);
}
// The way into a game that stands on Earth: true means "not yet", and go() comes back when everything is there.
function earthWaits(planet, go) { if (planet !== 'earth' || earthHere()) return false; earthWaitShow(true); earthFetch(() => { earthWaitShow(false); go(); }); return true; }
function earthWaitShow(on) {
  if (!on) { if (ELD.box) ELD.box.remove(); ELD.box = null; return; } if (ELD.box) return; const d = ELD.box = document.createElement('div'); d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;padding-bottom:12vh;pointer-events:none;color:#c9d2de;font:500 18px "Barlow Condensed",sans-serif;letter-spacing:.08em;text-shadow:0 1px 6px #000'; document.body.append(d); earthWaitText();
}
function earthWaitText() { if (!ELD.box) return; let a = 0, b = 0; for (const [n, mb] of Object.entries(EARTH_FILES)) { b += mb; if (ELD.got[n]) a += mb; } ELD.box.textContent = `Earth is far away. ${Math.round(a / b * 100)} %`; }
// The machine that plays the tests starts in the middle of things: it gets the files with the page, unless it asks for the real way with SF_LAZY.
if (navigator.webdriver && !window.SF_LAZY) { ELD.state = 'here'; for (const n of Object.keys(EARTH_FILES)) document.write(`<script src="assets/${n}.js"><\/script>`); }
else setInterval(() => { if (ELD.state === 'idle' && typeof G !== 'undefined' && typeof stepIs === 'function' && G.running && G.prog && !G.title && stepIs('to_earth')) earthFetch(); }, 2000);
