// Keeping the game smooth. It watches how many pictures a second you really get and moves along a ladder of small steps:
// first fewer pixels, then a simpler picture, and back up again when there is room. What it learns is remembered for the next
// visit. A level chosen in the menu is never overruled. The pause menu shows the numbers, so you can read them to somebody.
// Below "Fast" lies "Light" (js/light.js): 30 even pictures a second on a small old laptop. Going there makes the game stop for a moment
// (new materials), so it happens once, behind a word of explanation, and never up again in the middle of a game: when there is room on
// Light, the next visit begins one step higher.

const SPEED_KEY = 'starfall.speed';
// [level, share of its pixels per side, about how much work it is]
const SPEED_STEPS = [['high', 1.4, 1.6], ['high', 1.18, 1.25], ['high', 1, 1], ['high', 0.85, 0.8], ['mid', 1, 0.55], ['mid', 0.85, 0.44], ['low', 1, 0.24], ['low', 0.78, 0.18], ['light', 1, 0.07], ['light', 0.8, 0.055]];
const SPEED_LIGHT = 8; // the first step of "Light" (js/light.js)
const SPEED = { step: 2, top: 0, name: '', t: 0, n: 0, rest: 2, slow: 0, good: 0, secs: [], worst: 0, gpu: 0, queries: [], ext: null, tick: 0 };

function initSpeed() {
  lightInit(); const gl = R.renderer.getContext();
  try {
    const d = gl.getExtension('WEBGL_debug_renderer_info');
    SPEED.raw = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    SPEED.ext = POST.gl2 && gl.getExtension('EXT_disjoint_timer_query_webgl2');
  } catch (e) { SPEED.raw = ''; }
  SPEED.name = cardName(SPEED.raw);
  let was = null; try { was = JSON.parse(localStorage.getItem(SPEED_KEY)); } catch (e) { /* first visit */ }
  SPEED.fell = was && was.card === SPEED.name && was.fell || 0;
  if (was && was.card === SPEED.name && SPEED_STEPS[was.step]) SPEED.step = LIGHT.small ? Math.max(was.step, SPEED_LIGHT) : Math.min(was.step, SPEED_LIGHT - 1); // LIGHT.small was decided before the pictures were loaded
  else {
    // First visit: a careful guess from the name of the graphics card.
    const n = SPEED.name.toLowerCase();
    SPEED.step = LIGHT.weak ? SPEED_LIGHT : LIGHT.soft ? 7 : /intel.*(hd|uhd)|gma|mali|adreno|powervr/.test(n) ? 5 : /intel|iris|radeon pro 4|radeon pro 5[0-9]{2}\b|geforce (6|7|8|9)[0-9]{2}m?\b/.test(n) ? 4 : 2;
  }
  if (GFX.auto) { GFX.quality = SPEED_STEPS[SPEED.step][0]; GFX.scale = SPEED_STEPS[SPEED.step][1]; }
}
// "ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)" is an Apple M1.
function cardName(raw) {
  let s = raw.replace(/^ANGLE \((.*)\)$/, '$1');
  const m = s.match(/Renderer: ([^,]+)/); if (m) s = m[1];
  else if (s.includes(',')) s = s.split(',')[1] || s;
  return s.replace(/\((R|TM)\)/gi, '').replace(/OpenGL.*|Direct3D.*|\(0x[0-9a-f]+\)/i, '').replace(/\s+/g, ' ').trim() || 'unknown';
}

function useStep(i) {
  const S = SPEED_STEPS[i], level = GFX.quality; if (S[0] === 'light' && !LIGHT.on) { goLight(i); return; }
  SPEED.step = i; GFX.quality = S[0]; GFX.scale = S[1];
  applyQuality();
  try { localStorage.setItem(SPEED_KEY, JSON.stringify({ step: i, card: SPEED.name, level: S[0], fell: SPEED.fell })); } catch (e) { /* private window */ }
  if (level !== GFX.quality && G.running) toast(`Graphics: ${gfxLevel().name}, for smoother play (pause menu to change it)`, '#8fb0c8');
}
// Over to "Light": a word on the screen first, then the change, then away with it. It counts how often a computer ended here.
function goLight(i) {
  SPEED.told = true; SPEED.rest = 5; SPEED.fell = Math.min(9, (SPEED.fell || 0) + 1); const d = document.createElement('div'); d.id = 'light-veil'; d.innerHTML = '<b>One moment</b><span>A lighter picture for this computer, so that everything runs smoothly.<br>The pause menu can change it back.</span>'; document.body.appendChild(d);
  setTimeout(() => { SPEED.step = i; GFX.quality = 'light'; GFX.scale = SPEED_STEPS[i][1]; applyQuality(); lightWarm(); try { localStorage.setItem(SPEED_KEY, JSON.stringify({ step: i, card: SPEED.name, level: 'light', fell: SPEED.fell })); } catch (e) { /* private window */ }
    let n = 0; const off = () => { if (LIGHT.until || ++n < 4) requestAnimationFrame(off); else { d.classList.add('go'); setTimeout(() => d.remove(), 700); } }; requestAnimationFrame(off); }, 120);
}
// Said once, ever, and only when the computer was put here without a word on the screen.
function lightTell() {
  if (SPEED.told) return; SPEED.told = true; try { if (localStorage.getItem('starfall.light-told')) return; localStorage.setItem('starfall.light-told', '1'); } catch (e) { /* private window: once per visit */ }
  toast('Graphics: Light, for smooth play on this computer (pause menu to change it)', '#8fb0c8');
}
// quality: 'auto', 'high', 'mid', 'low' or 'light'.
function setQuality(q, quiet) {
  LIGHT.asked = 0; GFX.auto = q === 'auto';
  if (GFX.auto) { localStorage.removeItem(GFX_KEY); GFX.quality = SPEED_STEPS[SPEED.step][0]; GFX.scale = SPEED_STEPS[SPEED.step][1]; SPEED.slow = SPEED.good = 0; SPEED.capped = false; }
  else { GFX.quality = q; GFX.scale = 1; if (!quiet) localStorage.setItem(GFX_KEY, q); }
  applyQuality(); if (LIGHT.on) lightWarm();
}
function toggleGraphics() {
  const l = ['auto', 'high', 'mid', 'low', 'light'], q = l[(l.indexOf(LIGHT.asked ? 'light' : GFX.auto ? 'auto' : GFX.quality) + 1) % 5]; if (q !== 'light' || LIGHT.made === LIGHT.world) { setQuality(q); return; }
  LIGHT.asked = performance.now(); GFX.auto = false; localStorage.setItem(GFX_KEY, q); showQuality(); // see lightAsked
}
// Light, for the first time in this world: its programs take ten seconds. They are begun when the menu is left (on the title page: when nobody has clicked for two seconds), with a word on the screen. Whoever clicks on past Light waits for nothing.
function lightAsked() {
  if (!LIGHT.asked || G.paused || !G.running && performance.now() - LIGHT.asked < 2000 || $('light-veil')) return;
  const d = document.createElement('div'); d.id = 'light-veil'; d.innerHTML = '<b>One moment</b><span>The lighter picture is being made ready.</span>'; document.body.appendChild(d);
  setTimeout(() => { if (LIGHT.asked) { LIGHT.made = LIGHT.world; setQuality('light'); } let n = 0; const off = () => { if (LIGHT.on && (LIGHT.until || ++n < 4)) requestAnimationFrame(off); else { d.classList.add('go'); setTimeout(() => d.remove(), 700); } }; requestAnimationFrame(off); }, 80);
}

// How long the graphics card itself needs, where the browser tells (one frame in eight).
function timeCard(draw) {
  const S = SPEED, gl = R.renderer.getContext();
  if (!S.ext || ++S.tick % 8 || S.queries.length > 3) { draw(); }
  else { const q = gl.createQuery(); gl.beginQuery(S.ext.TIME_ELAPSED_EXT, q); try { draw(); } finally { gl.endQuery(S.ext.TIME_ELAPSED_EXT); } S.queries.push(q); }
  const q = S.queries[0];
  if (q && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
    const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); S.queries.shift();
    if (!gl.getParameter(S.ext.GPU_DISJOINT_EXT) && ms > 0.05 && ms < 500) S.gpu = S.gpu ? S.gpu * 0.85 + ms * 0.15 : ms;
  }
}

// The change to "Light" stops the game for a moment. It waits while one of these is on, and three seconds more: a beaten boss is often followed by a film.
const speedBusy = () => !!(G.cine || G.flight || typeof BLIGHT === 'object' && BLIGHT.on || G.enemies.some(e => (e.storyBoss || e.warlord) && !e.dead && Math.hypot(e.x - G.player.x, e.y - G.player.y) < 1200));

function watchSpeed(now) {
  const S = SPEED, gap = now - (S.last || now); S.last = now;
  if (GFX.auto && !LIGHT.on && G.title) watchTitle(gap);
  if (SPT.on) { S.t = S.n = 0; S.rest = 2; return; } // js/speedtest.js counts by itself, on one level
  const playing = G.running && !G.paused && !G.dialogue && !G.cine && !document.hidden && !G.warping; // a film does not count: it may be heavier than the game after it, and a step in sharpness is seen in it
  if (G.cine) { S.heldAt = now; S.before = S.chain = null; } // nor is the game after a film compared with the game before it
  if (!playing || gap > 1000) { S.t = S.n = 0; S.rest = Math.max(S.rest, 0.4); return; }
  if (S.world !== R.world) { S.world = R.world; S.rest = 2.5; } // the first seconds on a world are uneven
  if (S.rest > 0) { S.rest -= gap / 1000; S.t = S.n = 0; return; }
  S.t += gap; S.n++;
  if (S.t < 1000) return;
  const fps = S.n * 1000 / S.t; S.t = S.n = 0;
  S.secs.push(fps); if (S.secs.length > 20) S.secs.shift();
  if (!GFX.auto) return;
  if (LIGHT.on) { lightTell(); // 30 is all there is here: fewer pixels when it does not get there, and a try one step higher next time when there is much room
    if (fps < 26.5) { if (++S.slow >= 3 && S.step === SPEED_LIGHT) { S.slow = 0; S.rest = 1; useStep(SPEED_LIGHT + 1); } } else S.slow = Math.max(0, S.slow - 1);
    if (fps > 29 && S.gpu && S.gpu < 6 && S.busy < 9 && (S.fell || 0) < 2) { if (++S.good === 40) try { localStorage.setItem(SPEED_KEY, JSON.stringify({ step: SPEED_LIGHT - 1, card: SPEED.name, level: 'low', fell: S.fell })); } catch (e) { /* private window */ } } else S.good = Math.min(S.good, 39);
    return;
  }
  // Slower after a step down? Then the picture is not the reason (a 30 Hz screen, a saving battery): go back and leave it.
  if (S.before) { const b = S.before; S.before = null; if (fps < b.fps * 1.07 && b.n >= 2) { S.capped = true; useStep(b.from); return; } S.chain = fps < b.fps * 1.07 ? b : null; }
  if (fps < 50) { S.slow += fps < 32 ? 2 : 1; S.good = 0; } else { S.slow = Math.max(0, S.slow - 1); S.good = fps > 56 ? S.good + 1 : 0; }
  // The end of the ladder, or fewer pixels do not help because the processor is what is slow: fewer than 27 for eight seconds (a screen of 30 shows 30) means Light, for a chip known to be weak four.
  if (S.step === SPEED_LIGHT - 1 || S.capped) {
    const full = LIGHT.weak ? 4 : 8, held = speedBusy(); if (held) S.heldAt = now;
    if (held) S.deep = Math.max(0, Math.min(full, (S.deep || 0) + (fps < 27 ? 1 : -1))); else if (!(S.deep >= full)) S.deep = fps < 27 ? (S.deep || 0) + 1 : 0; // a count that got full in a fight stays full until the quiet moment
    if (S.deep >= full && !held && now - (S.heldAt || 0) > 3000 && !LIGHT.strong) { S.deep = 0; useStep(SPEED_LIGHT); return; } // a strong computer never: js/light.js
  }
  if (S.slow >= 2 && !S.capped && S.step < SPEED_LIGHT - 1) {
    const cost = SPEED_STEPS[S.step][2] * Math.max(0.3, fps / 57), i = SPEED_STEPS.findIndex((q, k) => k > S.step && q[2] <= cost * 1.1), from = S.step;
    if (S.upAt && now - S.upAt < 30000) S.top = S.step + 1; // it was fine before the last step up
    S.before = { fps, from: S.chain ? S.chain.from : from, n: S.chain ? S.chain.n + 1 : 1 };
    S.slow = 0; S.rest = 0.7;
    useStep(i < 0 ? SPEED_LIGHT - 1 : Math.min(i, SPEED_LIGHT - 1));
  } else if (S.good >= 12 && S.step > S.top && (S.gpu ? S.gpu < 7.5 : (S.tries || 0) < 2)) {
    const [q, k] = SPEED_STEPS[S.step - 1], L = GFX_LEVELS[q], most = Math.min(window.devicePixelRatio || 1, L.most);
    S.good = 0;
    if (q === 'high' && k > 1 && Math.sqrt(L.px / (window.innerWidth * window.innerHeight)) * (SPEED_STEPS[S.step][1]) >= most) return; // already every pixel of the screen
    S.tries = (S.tries || 0) + 1; S.upAt = now; S.rest = 0.7;
    useStep(S.step - 1);
  }
}

// The title screen of a first visit: whoever sees fewer than 14 pictures a second there would see a slide show later.
function watchTitle(gap) {
  const S = SPEED; if (S.titleDone || LIGHT.strong || document.hidden || gap > 1500) return; const t = performance.now(); S.titleAt = S.titleAt || t; if (t - S.titleAt < 5000) return; // everything is still being unpacked
  (S.title = S.title || []).push(gap); if (S.title.length < 24) return; S.titleDone = true; const m = S.title.sort((a, b) => a - b)[12]; if (m > 71) useStep(SPEED_LIGHT);
}

function showQuality() {
  const name = LIGHT.asked ? GFX_LEVELS.light.name : gfxLevel().name, text = GFX.auto ? `Graphics: automatic (${name})` : `Graphics: ${name}`;
  for (const id of ['pause-gfx', 'gfx-info']) document.getElementById(id).textContent = text;
  const l = SPEED.secs, el = document.getElementById('speed-line'); if (!el) return;
  const avg = l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0;
  el.textContent = [l.length ? `${avg} frames a second in the last ${l.length} s of play (slowest ${Math.round(Math.min(...l))})` : 'Frames a second: play for a few seconds first',
    `${name}${GFX.auto ? ' (automatic)' : ''}, ${POST.w} × ${POST.h}`, ...(LIGHT.on && GFX.auto ? ['chosen for this computer: press Graphics to change it'] : []), SPEED.name + (SPEED.gpu ? `, ${SPEED.gpu.toFixed(1)} ms a frame` : ''), ...(LIGHT.keep === 256 && !LIGHT.on || LIGHT.keep === 1024 && isHighGfx() ? ['load the page again for the full pictures'] : []), ...readyLine()].join('  ·  '); // js/ready.js
}
