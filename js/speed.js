// Keeping the game smooth. It watches how many pictures a second you really get and moves along a ladder of small steps:
// first fewer pixels, then a simpler picture, and back up again when there is room. What it learns is remembered for the next
// visit. A level chosen in the menu is never overruled. The pause menu shows the numbers, so you can read them to somebody.

const SPEED_KEY = 'starfall.speed';
// [level, share of its pixels per side, about how much work it is]
const SPEED_STEPS = [['high', 1.4, 1.6], ['high', 1.18, 1.25], ['high', 1, 1], ['high', 0.85, 0.8], ['mid', 1, 0.55], ['mid', 0.85, 0.44], ['low', 1, 0.24], ['low', 0.78, 0.18]];
const SPEED = { step: 2, top: 0, name: '', t: 0, n: 0, rest: 2, slow: 0, good: 0, secs: [], worst: 0, gpu: 0, queries: [], ext: null, tick: 0 };

function initSpeed() {
  const gl = R.renderer.getContext();
  try {
    const d = gl.getExtension('WEBGL_debug_renderer_info');
    SPEED.raw = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    SPEED.ext = POST.gl2 && gl.getExtension('EXT_disjoint_timer_query_webgl2');
  } catch (e) { SPEED.raw = ''; }
  SPEED.name = cardName(SPEED.raw);
  let was = null; try { was = JSON.parse(localStorage.getItem(SPEED_KEY)); } catch (e) { /* first visit */ }
  if (was && was.card === SPEED.name && SPEED_STEPS[was.step]) SPEED.step = was.step;
  else {
    // First visit: a careful guess from the name of the graphics card.
    const n = SPEED.name.toLowerCase();
    SPEED.step = /swiftshader|llvmpipe|basic render|software/.test(n) ? 7 : /intel.*(hd|uhd)|gma|mali|adreno|powervr/.test(n) ? 5 : /intel|iris|radeon pro 4|radeon pro 5[0-9]{2}\b|geforce (6|7|8|9)[0-9]{2}m?\b/.test(n) ? 4 : 2;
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
  const S = SPEED_STEPS[i], level = GFX.quality;
  SPEED.step = i; GFX.quality = S[0]; GFX.scale = S[1];
  applyQuality();
  try { localStorage.setItem(SPEED_KEY, JSON.stringify({ step: i, card: SPEED.name })); } catch (e) { /* private window */ }
  if (level !== GFX.quality && G.running) toast(`Graphics: ${gfxLevel().name}, for smoother play (pause menu to change it)`, '#8fb0c8');
}
// quality: 'auto', 'high', 'mid' or 'low'.
function setQuality(q, quiet) {
  GFX.auto = q === 'auto';
  if (GFX.auto) { localStorage.removeItem(GFX_KEY); GFX.quality = SPEED_STEPS[SPEED.step][0]; GFX.scale = SPEED_STEPS[SPEED.step][1]; SPEED.slow = SPEED.good = 0; SPEED.capped = false; }
  else { GFX.quality = q; GFX.scale = 1; if (!quiet) localStorage.setItem(GFX_KEY, q); }
  applyQuality();
}
function toggleGraphics() { const l = ['auto', 'high', 'mid', 'low']; setQuality(l[(l.indexOf(GFX.auto ? 'auto' : GFX.quality) + 1) % 4]); }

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

function watchSpeed(now) {
  const S = SPEED, gap = now - (S.last || now); S.last = now;
  if (SPT.on) { S.t = S.n = 0; S.rest = 2; return; } // js/speedtest.js counts by itself, on one level
  const playing = G.running && !G.paused && !G.dialogue && !document.hidden && !G.warping;
  if (!playing || gap > 1000) { S.t = S.n = 0; S.rest = Math.max(S.rest, 0.4); return; }
  if (S.world !== R.world) { S.world = R.world; S.rest = 2.5; } // the first seconds on a world are uneven
  if (S.rest > 0) { S.rest -= gap / 1000; S.t = S.n = 0; return; }
  S.t += gap; S.n++;
  if (S.t < 1000) return;
  const fps = S.n * 1000 / S.t; S.t = S.n = 0;
  S.secs.push(fps); if (S.secs.length > 20) S.secs.shift();
  if (!GFX.auto) return;
  // Slower after a step down? Then the picture is not the reason (a 30 Hz screen, a saving battery): go back and leave it.
  if (S.before) { const b = S.before; S.before = null; if (fps < b.fps * 1.07 && b.n >= 2) { S.capped = true; useStep(b.from); return; } S.chain = fps < b.fps * 1.07 ? b : null; }
  if (fps < 50) { S.slow += fps < 32 ? 2 : 1; S.good = 0; } else { S.slow = Math.max(0, S.slow - 1); S.good = fps > 56 ? S.good + 1 : 0; }
  if (S.slow >= 2 && !S.capped && S.step < SPEED_STEPS.length - 1) {
    const cost = SPEED_STEPS[S.step][2] * Math.max(0.3, fps / 57), i = SPEED_STEPS.findIndex((q, k) => k > S.step && q[2] <= cost * 1.1), from = S.step;
    if (S.upAt && now - S.upAt < 30000) S.top = S.step + 1; // it was fine before the last step up
    S.before = { fps, from: S.chain ? S.chain.from : from, n: S.chain ? S.chain.n + 1 : 1 };
    S.slow = 0; S.rest = 0.7;
    useStep(i < 0 ? SPEED_STEPS.length - 1 : i);
  } else if (S.good >= 12 && S.step > S.top && (S.gpu ? S.gpu < 7.5 : (S.tries || 0) < 2)) {
    const [q, k] = SPEED_STEPS[S.step - 1], L = GFX_LEVELS[q], most = Math.min(window.devicePixelRatio || 1, L.most);
    S.good = 0;
    if (q === 'high' && k > 1 && Math.sqrt(L.px / (window.innerWidth * window.innerHeight)) * (SPEED_STEPS[S.step][1]) >= most) return; // already every pixel of the screen
    S.tries = (S.tries || 0) + 1; S.upAt = now; S.rest = 0.7;
    useStep(S.step - 1);
  }
}

function showQuality() {
  const name = gfxLevel().name, text = GFX.auto ? `Graphics: automatic (${name})` : `Graphics: ${name}`;
  for (const id of ['pause-gfx', 'gfx-info']) document.getElementById(id).textContent = text;
  const l = SPEED.secs, el = document.getElementById('speed-line'); if (!el) return;
  const avg = l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0;
  el.textContent = [l.length ? `${avg} frames a second in the last ${l.length} s of play (slowest ${Math.round(Math.min(...l))})` : 'Frames a second: play for a few seconds first',
    `${name}${GFX.auto ? ' (automatic)' : ''}, ${POST.w} × ${POST.h}`, SPEED.name + (SPEED.gpu ? `, ${SPEED.gpu.toFixed(1)} ms a frame` : '')].join('  ·  ');
}
