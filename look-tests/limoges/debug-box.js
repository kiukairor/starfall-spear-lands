// debug-box.js : a small text box over the picture that says what goes wrong on this device. Only with ?debug in the address, in every place, with the old and the new look.
// One screenshot of it answers: does the page draw at all, did a script or a shader fail, what can the graphics card of this device do.
// It is loaded by index.html before the game (so it also sees a game that does not start), and main.js hands it the renderer with one line: window.__dbgbox?.({...}).
// Nothing leaves the device. Old syntax on purpose, so that it also runs in an old browser that cannot read the game.
(function () {
  if (!/[?&]debug\b/.test(location.search)) return;
  var errs = [], more = 0, game = null, shaders = [], facts = [], lost = '', drawn = -1, rate = '?', pix = '', small = false, box = null, last = 0, test = /[?&]test\b/.test(location.search);
  function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n) + ' ...' : s; }
  function note(kind, text) { if (errs.length < 14) errs.push(kind + ': ' + cut(text, 420)); else more++; show(); }
  // ---- everything that goes wrong on the page
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.src || t.href)) note('NOT LOADED', (t.tagName || '') + ' ' + (t.src || t.href));
    else note('ERROR', (e.message || 'error') + (e.filename ? ' @ ' + String(e.filename).split('/').pop() + ':' + e.lineno + ':' + e.colno : ''));
  }, true);
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; note('PROMISE', r && (r.stack || r.message) || r); });
  ['error', 'warn'].forEach(function (k) {
    var old = console[k]; console[k] = function () {
      try { var a = []; for (var i = 0; i < arguments.length; i++) { var x = arguments[i]; a.push(x && x.message ? x.message : typeof x === 'object' ? JSON.stringify(x) : String(x)); } note(k === 'error' ? 'console.error' : 'console.warn', a.join(' ')); } catch (e) { }
      return old.apply(console, arguments);
    };
  });
  // ---- what the graphics card can do, asked in a small context of our own (thrown away at once)
  function probe() {
    var out = [], c = document.createElement('canvas'), gl = null, v = 2;
    try { gl = c.getContext('webgl2'); } catch (e) { }
    if (!gl) { v = 1; try { gl = c.getContext('webgl') || c.getContext('experimental-webgl'); } catch (e) { } }
    if (!gl) { out.push('WebGL: NONE. The game cannot draw here.'); return out; }
    var dbg = gl.getExtension('WEBGL_debug_renderer_info');
    out.push('WebGL ' + v + (v === 1 ? '  (the game needs 2!)' : '') + ' | ' + gl.getParameter(gl.VERSION));
    out.push('card: ' + (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
    var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    out.push('max texture ' + gl.getParameter(gl.MAX_TEXTURE_SIZE) + ' | units ' + gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) + (v === 2 ? ' | max samples ' + gl.getParameter(gl.MAX_SAMPLES) : '') + ' | highp in pictures: ' + (hp && hp.precision > 0 ? 'yes (' + hp.precision + ' bits)' : 'NO'));
    var ex = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_float_blend', 'KHR_parallel_shader_compile'], has = {};
    out.push('extensions: ' + ex.map(function (n) { has[n] = !!gl.getExtension(n); return (has[n] ? '+' : 'NO ') + n; }).join(', '));
    if (v === 2) {
      // the picture chain of the game draws into half-float pictures, with 2 or 4 samples and a depth picture: can this card do that?
      var ok = function (make) { var fb = gl.createFramebuffer(), r; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); try { make(); r = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; } catch (e) { r = false; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); return r ? 'ok' : 'NO'; };
      var tex = function (fmt) { return function () { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, 64, 64); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }; };
      var ms = function (n) { return function () { var a = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, a); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, 64, 64); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, a); var d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, 64, 64); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }; };
      var dep = function () { tex(gl.RGBA16F)(); var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 64, 64); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); };
      out.push('draw into: half float ' + ok(tex(gl.RGBA16F)) + ' | with depth picture ' + ok(dep) + ' | 2 samples ' + ok(ms(2)) + ' | 4 samples ' + ok(ms(4)) + ' | float ' + ok(tex(gl.RGBA32F)) + ' | 8 bit ' + ok(tex(gl.RGBA8)));
      var e = gl.getError(); if (e) out.push('error of the card during these tests: 0x' + e.toString(16));
    }
    var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    return out;
  }
  // ---- the game hands over its renderer (one line in main.js)
  window.__dbgbox = function (o) {
    game = o;
    try {
      o.renderer.debug.checkShaderErrors = true;
      o.renderer.debug.onShaderError = function (gl, program, vs, fs) {
        var log = function (s) { var l = (gl.getShaderInfoLog(s) || '').trim(); return l ? cut(l.split('\n').slice(0, 3).join(' / '), 300) : ''; };
        if (shaders.length < 6) shaders.push('SHADER FAILED: ' + cut((gl.getProgramInfoLog(program) || '').trim(), 200) + ' | vertex: ' + (log(vs) || 'ok') + ' | fragment: ' + (log(fs) || 'ok')); else more++;
        show();
      };
      var cv = o.renderer.domElement;
      cv.addEventListener('webglcontextlost', function () { lost = 'THE GRAPHICS CONTEXT WAS LOST at ' + Math.round(performance.now() / 1000) + ' s (the picture stays black until it comes back)'; show(); });
      cv.addEventListener('webglcontextrestored', function () { lost += ' | it came back at ' + Math.round(performance.now() / 1000) + ' s'; show(); });
      cv.addEventListener('webglcontextcreationerror', function (e) { note('CONTEXT', e.statusMessage || 'could not be made'); });
    } catch (e) { note('box', e.message); }
    show();
  };
  var TYPES = { 1009: '8 bit', 1015: 'float', 1016: 'half float' };
  function state() {
    var out = [];
    if (!game) { out.push('THE GAME HAS NOT STARTED (main.js did not run to the renderer). See the errors below.'); return out; }
    try {
      var r = game.renderer, info = r.info, f = info.render.frame, now = performance.now(), gl = r.getContext(), sc = game.scene && game.scene(), p = game.post, cv = r.domElement;
      if (drawn >= 0 && now > last) rate = Math.round((f - drawn) * 1000 / (now - last)); drawn = f; last = now;
      out.push('pictures drawn in the last second: ' + rate + (rate === 0 ? '   <-- THE PAGE DOES NOT DRAW' : '') + ' | level: ' + (game.level ? game.level() : '?') + ' | canvas ' + cv.width + 'x' + cv.height + ' (pixel ratio ' + r.getPixelRatio() + ', screen ' + window.devicePixelRatio + ')');
      out.push('draw calls ' + info.render.calls + ' | triangles ' + info.render.triangles + ' | shaders ' + (info.programs ? info.programs.length : '?') + ' | textures ' + info.memory.textures + (gl.isContextLost() ? ' | CONTEXT IS LOST NOW' : ''));
      if (p && p.main) out.push('picture chain: ' + p.main.width + 'x' + p.main.height + ', ' + (TYPES[p.main.texture.type] || p.main.texture.type) + ', ' + p.main.samples + ' samples, depth picture ' + (p.main.depthTexture ? 'yes' : 'no') + (p.set ? ' | fade ' + (+p.set.fade).toFixed(2) + ' exposure ' + p.set.exposure : ''));
      var look = null; try { look = localStorage.getItem('starfall-look2'); } catch (e) { }
      out.push('place: ' + (location.hash || '(none)') + ' | new look in this place: ' + (sc && sc.userData && sc.userData.look2 ? 'ON' : 'off') + ' (stored: ' + look + ') | touch: ' + matchMedia('(pointer:coarse)').matches);
      var fail = null; try { fail = sessionStorage.getItem('starfall-look2-fail'); } catch (e) { }
      if (fail) out.push('!! THE NEW LOOK SWITCHED ITSELF OFF on this device: ' + fail);
      if (pix) out.push('the picture itself, 3 points (0 0 0 = black): ' + pix);
    } catch (e) { out.push('box: ' + e.message); }
    return out;
  }
  // three points of the finished picture, read just after the game has drawn it
  function sample() {
    if (!game) return;
    requestAnimationFrame(function () {
      try {
        var gl = game.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4), o = [];
        if (gl.getParameter(gl.FRAMEBUFFER_BINDING) !== null) { pix = '(not readable now)'; return; }
        [[.25, .3], [.5, .5], [.75, .7]].forEach(function (q) { gl.readPixels(Math.floor(w * q[0]), Math.floor(h * q[1]), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); o.push(px[0] + ' ' + px[1] + ' ' + px[2]); });
        pix = o.join(' | ');
      } catch (e) { pix = 'not readable: ' + e.message; }
    });
  }
  function show() {
    if (!box) {
      if (!document.body) return;
      box = document.createElement('pre'); box.id = 'dbgbox';
      box.style.cssText = 'position:fixed;left:4px;top:46px;z-index:99999;margin:0;padding:5px 7px;max-width:78vw;max-height:72vh;overflow:auto;background:rgba(0,0,0,.8);color:#fff;font:10.5px/1.3 monospace;white-space:pre-wrap;word-break:break-word;border:1px solid #fc6;border-radius:4px;pointer-events:auto;user-select:text';
      box.addEventListener('click', function () { small = !small; show(); });
      document.body.appendChild(box);
    }
    var L = ['DEBUG BOX (touch it to make it small). Take a screenshot of it.'];
    if (small) { box.textContent = 'debug box: ' + (errs.length + shaders.length) + ' errors, ' + rate + ' pictures a second (touch)'; return; }
    if (test) L.push('!! "?test" IS IN THE ADDRESS: that is the mode of the test tools. In it THE PAGE DOES NOT DRAW BY ITSELF, the picture stays black. Take "?test" out of the address.');
    if (lost) L.push('!! ' + lost);
    L = L.concat(state());
    shaders.forEach(function (s) { L.push('!! ' + s); });
    L.push(errs.length ? 'errors and warnings (' + (errs.length + more) + '):' : 'no error and no warning of the page so far.');
    errs.forEach(function (s) { L.push(' - ' + s); });
    if (more) L.push(' - and ' + more + ' more');
    L = L.concat(facts);
    L.push(cut(navigator.userAgent, 160) + ' | ' + window.innerWidth + 'x' + window.innerHeight + ' | ' + location.search + location.hash + ' | ' + Math.round(performance.now() / 1000) + ' s');
    box.textContent = L.join('\n');
  }
  function start() { try { facts = probe(); } catch (e) { facts = ['the test of the graphics card failed: ' + e.message]; } show(); setInterval(function () { sample(); show(); }, 1000); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
