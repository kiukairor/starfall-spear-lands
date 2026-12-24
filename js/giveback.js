// Pictures of a world that was left go back (all levels of the graphics; needs nothing but js/render3d.js).
// freeWorld() gives the shapes back, the pictures stayed on the graphics card for good: on "Fast" 414 MB in the first world, 645 after the third.
// About three seconds after a new world was built, every picture that nothing in it uses leaves the card. The picture itself stays in the page: needed again, three.js
// sends it again by itself. GIVE.freed counts them.

const ON_CARD = new Set(), GIVE = { wait: 0, bound: null, freed: 0, programs: 0 };
{ const P = THREE.Texture.prototype, E = THREE.EventDispatcher.prototype; // three.js listens to "dispose" from the moment it sends a picture until it takes it back
  P.addEventListener = function (t, f) { if (t === 'dispose') ON_CARD.add(this); return E.addEventListener.call(this, t, f); };
  P.removeEventListener = function (t, f) { if (t === 'dispose') ON_CARD.delete(this); return E.removeEventListener.call(this, t, f); }; }
function giveSoon() { // from now on note which pictures are really bound
  if (!R.renderer || !R.renderer.properties) return; // rules played without a picture (tools)
  GIVE.wait = 100; if (GIVE.bound) { GIVE.bound.clear(); return; } GIVE.bound = new Set(); const gl = R.renderer.getContext(), real = gl.bindTexture;
  gl.bindTexture = function (kind, t) { if (t) GIVE.bound.add(t); return real.call(gl, kind, t); }; GIVE.stop = () => { delete gl.bindTexture; if (gl.bindTexture !== real) gl.bindTexture = real; GIVE.bound = null; };
}
// What was painted on the card itself (targets, the distances of the picture, copies of the screen) has no original in the page: thrown away it would be lost for good.
const onlyThere = t => t.isRenderTargetTexture || t.isDepthTexture || t.isFramebufferTexture || t.isVideoTexture || !!t.image && 'data' in t.image && !t.image.data || !!t.image && !(t.image.data || Array.isArray(t.image) || t.image.src !== undefined || typeof t.image.getContext === 'function' || typeof ImageBitmap === 'function' && t.image instanceof ImageBitmap);
function giveBack() {
  const pr = R.renderer.properties, keep = new Set(), see = t => { if (t && t.isTexture) keep.add(t.source); }, mats = new Set(), scenes = [R.scene, G.flight && G.flight.scene];
  for (const S of scenes) if (S) S.traverse(o => { for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) mats.add(m); if (o.skeleton) see(o.skeleton.boneTexture); });
  const all = U => { for (const k in U || {}) { const v = U[k] && U[k].value; if (Array.isArray(v)) v.forEach(see); else see(v); } };
  for (const m of mats) { for (const k in m) see(m[k]); all(m.uniforms); all(pr.get(m).uniforms); } // the second: what onBeforeCompile added
  let n = 0; for (const t of [...ON_CARD]) { const g = pr.get(t).__webglTexture; if (!g || onlyThere(t) || !t.version || !t.image || keep.has(t.source) || GIVE.bound.has(g)) continue; t.dispose(); n++; }
  if (typeof lightGive === 'function') lightGive(mats); // js/light.js: programs too
  GIVE.freed += n; GIVE.stop(); return n;
}
{ const load = window.loadPlanet; window.loadPlanet = function () { const v = load.apply(this, arguments); giveSoon(); return v; };
  const run = window.frame; window.frame = function (ts) { run(ts); if (GIVE.wait && !G.flight && !G.cine && !--GIVE.wait) giveBack(); }; }
