// The new look of a pilot place (see look2.js): a photographed sky that is also the light, and sun shadows that are exact near the camera.
// Nothing here runs with the switch off, or in a place that is not in PILOT. A place is not changed: it is built as always, then dressed.
// To take this to a new place: add its name to PILOT in look2.js and one row to SKIES here (a sky picture made by tools/make/sky2.py).
import * as T from './lib/three.module.min.js';
import { look2Post } from './look2-post.js';
// file: the upper half of a sky, bright values kept (tools/make/sky2.py). sunU: where the sun is in the picture (0..1 from the left), sunEl: how high, in degrees.
// k: brightness of the sky as a light, see: times that for the sky one sees (so that clouds keep their shapes), halo: the glow around the sun, knee: how much bright clouds are pressed together. tint: colour. low: the haze below the horizon. env: 'bake' = the place takes its light from itself (main.js calls W.bake), 'sky' = from the sky alone.
// box: half width in metres of the exact sun shadow around the camera. amb: how bright the shade is against the sun (for the shadows at the feet).
export const SKIES = {
  street: { file: 'data/sky2-street.jpg', sunU: .5995, sunEl: 37.8, k: .80, knee: .6, see: .62, halo: .8, tint: [.96, 1, 1.06], low: [.52, .55, .60], env: 'bake', box: 13, amb: .55 },
  school: { file: 'data/sky2-school.jpg', sunU: .6, sunEl: 6.0, k: .42, knee: .5, see: 1, halo: 1, tint: [1.10, .90, .84], low: [.10, .075, .06], env: 'sky', box: 11, amb: .30 },
  roof: { file: 'data/sky2-roof.jpg', sunU: .5885, sunEl: 33.46, k: .14, knee: .25, see: 1, halo: 0, tint: [1, 1, 1], low: [.150, .088, .050], env: 'bake', box: 13, amb: .6 },
  newyork: { file: 'data/sky2-newyork.jpg', sunU: .6, sunEl: 11.4, k: .85, knee: .6, see: .75, halo: .8, tint: [.90, .98, 1.12], low: [.62, .60, .58], env: 'bake', box: 14, amb: .50 },
  reunion: { file: 'data/sky2-reunion.jpg', sunU: .5951, sunEl: 47.9, k: 1.12, knee: .6, see: .68, halo: .8, tint: [.94, 1, 1.08], low: [.55, .66, .78], env: 'bake', box: 15, amb: .50 },
  liftoff: { file: 'data/sky2-liftoff.jpg', sunU: .6005, sunEl: 43.0, k: .85, knee: .6, see: .72, halo: .8, tint: [.96, 1, 1.05], low: [.66, .74, .86], env: 'bake', box: 16, amb: .50 },
  darkhome: { file: 'data/sky2-darkhome.jpg', sunU: .61, sunEl: 42, k: .045, knee: .3, see: 1.7, halo: 0, tint: [.74, .82, 1.0], low: [.008, .010, .016], env: 'bake', box: 13, amb: .45 },
  darkhome_am: { file: 'data/sky2-darkhome-am.jpg', sunU: .6119, sunEl: 4.6, k: .55, knee: .5, see: .9, halo: .9, tint: [1.06, .95, .90], low: [.34, .27, .24], env: 'bake', box: 13, amb: .40 },
  china: { file: 'data/sky2-china.jpg', sunU: .6046, sunEl: 7.4, k: .40, knee: .35, see: 1, halo: .7, tint: [.92, .88, 1.10], low: [.075, .07, .09], env: 'bake', box: 12, amb: .30, turn: 1 },
  // the cell of the dark: the sky is only what one sees through the small window (the night sky of the dark home); the room takes its light from itself
  cell: { file: 'data/sky2-darkhome.jpg', sunU: .61, sunEl: 42, k: .05, knee: .3, see: 2.4, halo: 0, tint: [.70, .82, 1.0], low: [.008, .010, .016], env: 'bake', box: 4.5, amb: .9 },
  mafate: { file: 'data/sky2-reunion.jpg', sunU: .5951, sunEl: 47.9, k: 1.12, knee: .6, see: .68, halo: .8, tint: [.94, 1, 1.08], low: [.58, .68, .80], env: 'bake', box: 15, amb: .50 },
  wish: { file: 'data/sky2-wish.jpg', sunU: .5968, sunEl: 10.0, k: .25, knee: .45, see: 1, halo: .25, tint: [.98, .93, .97], low: [.17, .115, .10], env: 'bake', box: 13, amb: .40 },
  // wave 2, Beaubreuil by day (beau2.js): one late-afternoon sky with high small clouds for the three places of the quarter
  last: { file: 'data/sky2-beau.jpg', sunU: .5968, sunEl: 10.0, k: 1.05, knee: .6, see: .66, halo: .7, tint: [.97, 1, 1.05], low: [.56, .57, .60], env: 'bake', box: 14, amb: .80 },
  after: { file: 'data/sky2-beau.jpg', sunU: .5968, sunEl: 10.0, k: 1.05, knee: .6, see: .66, halo: .7, tint: [.97, 1, 1.05], low: [.56, .57, .60], env: 'bake', box: 14, amb: .80 },
  beaubreuil: { file: 'data/sky2-beau.jpg', sunU: .5968, sunEl: 10.0, k: 1.05, knee: .6, see: .66, halo: .7, tint: [.97, 1, 1.05], low: [.56, .57, .60], env: 'bake', box: 14, amb: .80 },
  // wave 2, the home in London (london2.js): a lid of rain cloud. The light of the rooms is made by london2.js, so the sky is only what one sees through the windows
  london: { file: 'data/sky2-london.jpg', sunU: .4669, sunEl: 34.7, k: 1.15, knee: .5, see: 1.0, halo: 0, tint: [.97, .99, 1.03], low: [.20, .22, .24], env: 'bake', box: 6, amb: .8 },
};
const load = url => new Promise((ok, no) => new T.TextureLoader().load(url, ok, undefined, no));
// ---- the exact shadow near the camera is a second picture of the sun's shadows. The light of three.js reads it where it exists, and the old wide one elsewhere.
// A light whose shadow has the strength 2 is the mark: it gives no light itself. Without such a light this code does nothing.
let patched = false; function cascade() {
  if (patched) return; patched = true; const C = T.ShaderChunk, a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  if (!C.lights_fragment_begin.includes(a)) { console.warn('look2: the light code of three.js has changed, no near shadows'); patched = 'no'; return; }
  C.lights_fragment_begin = C.lights_fragment_begin.replace(a, `{ float l2s = 1.0;
		if ( directLight.visible && receiveShadow && directionalLightShadow.shadowIntensity < 1.5 ) {
			l2s = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
			#if ( UNROLLED_LOOP_INDEX == 0 ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
			if ( directionalLightShadows[ 1 ].shadowIntensity > 1.5 ) {
				vec3 l2c = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w; vec2 l2e = abs( l2c.xy - .5 ) * 2.;
				float l2k = ( 1. - smoothstep( .86, .98, max( l2e.x, l2e.y ) ) ) * step( l2c.z, 1. ) * step( 0., l2c.z );
				if ( l2k > 0. ) l2s = mix( l2s, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), l2k );
			}
			#endif
		}
		directLight.color *= l2s; }`);
}
function nearShadow(W, scene, Q, S, cam) {
  const sun = W.sun, dirs = []; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) dirs.push(o); });
  if (!sun?.isDirectionalLight || dirs.length !== 1 || dirs[0] !== sun) { console.warn('look2: no near shadows here, the sun is not the only light with shadows'); return null; }
  cascade(); if (patched !== true) return null;
  const d = W.SUN.clone().normalize(), R = S.box, n = new T.DirectionalLight(0x000000, 0), size = Math.min(4096, Q.shadow), texel = 2 * R / size, far = 190 + R * 3;
  n.castShadow = true; n.shadow.intensity = 2; n.shadow.mapSize.set(size, size); Object.assign(n.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far }); n.shadow.camera.updateProjectionMatrix();
  // the light looks down a slope: one point of the shadow picture is longer on the ground when the sun is low, and the bias must cover it
  n.shadow.bias = -(1.6 * texel / Math.max(.12, Math.tan(Math.asin(clampY(d.y)))) + .004) / (far - 1); n.shadow.normalBias = Math.max(.006, texel * 1.2); n.shadow.radius = 1.5;
  scene.add(n, n.target);
  // two fixed directions across the light, to move the box in whole points: shadows do not swim when the camera moves
  const up = Math.abs(d.y) > .99 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), ax = new T.Vector3().crossVectors(up, d).normalize(), ay = new T.Vector3().crossVectors(d, ax).normalize(), f = new T.Vector3(), c = new T.Vector3();
  let frame = 0; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  const place = () => {
    cam.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize(); c.copy(cam.position).addScaledVector(f, R * .62); c.y = Math.min(cam.position.y, 1.2);
    const x = Math.round(c.dot(ax) / texel) * texel, y = Math.round(c.dot(ay) / texel) * texel, z = c.dot(d); c.set(0, 0, 0).addScaledVector(ax, x).addScaledVector(ay, y).addScaledVector(d, z);
    n.target.position.copy(c); n.position.copy(c).addScaledVector(d, 150); n.target.updateMatrixWorld(); n.updateMatrixWorld();
    // the wide old shadow picture is only read far away now: it is drawn again every sixth time (always in the first pictures of a place)
    if (frame++ < 4 || frame % 6 === 0) sun.shadow.needsUpdate = true;
    // turn (a place may ask for it in its row): while the wide picture is drawn again, the near one waits for the next turn, so no single picture of the game pays for both. Without it nothing changes
    if (S.turn) { n.shadow.autoUpdate = false; n.shadow.needsUpdate = !(frame > 4 && frame % 6 === 0); }
  };
  return { light: n, place, texel, far };
}
const clampY = y => Math.min(1, Math.max(0, y));
// ---- the sky: the old ball keeps its place, it only gets the photograph. The photograph is turned so that its sun stands exactly where our sun is
function skyOf(scene) { let s = null; scene.traverse(o => { if (!s && o.isMesh && o.material?.uniforms?.disc && o.material.uniforms.sun && o.geometry?.type === 'SphereGeometry') s = o; }); return s; }
function skyMat(tex, S, old, SUN) {
  const ph = (S.sunU - .5) * Math.PI * 2, el = S.sunEl * Math.PI / 180, P = new T.Vector3(Math.cos(el) * Math.cos(ph), Math.sin(el), Math.cos(el) * Math.sin(ph)), s = SUN.clone().normalize();
  const sf = new T.Vector3(s.x, 0, s.z).normalize(), pf = new T.Vector3(P.x, 0, P.z).normalize(), q1 = new T.Quaternion().setFromUnitVectors(sf, pf), q2 = new T.Quaternion().setFromUnitVectors(s.clone().applyQuaternion(q1), P), rot = new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q2.multiply(q1)));
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { tSky: { value: tex }, rot: { value: rot }, k: { value: S.k }, knee: { value: S.knee ?? .5 }, see: { value: S.see ?? 1 }, halo: { value: S.halo ?? 0 }, tint: { value: new T.Vector3(...S.tint) }, low: { value: new T.Vector3(...S.low) }, sun: old.uniforms.sun, disc: old.uniforms.disc, t: old.uniforms.t },
    vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform sampler2D tSky; uniform mat3 rot; uniform vec3 tint,low,sun; uniform float k,knee,see,halo,disc,t;
      void main(){ vec3 w=normalize(d), n=rot*w; float u=atan(n.z,n.x)*.15915494+.5, e=asin(clamp(n.y,-1.,1.))*.63661977;
        vec3 v=pow(texture2D(tSky,vec2(u,clamp(e,.003,.997))).rgb,vec3(2.2)); vec3 c=v/max(1.-v,vec3(.016));
        // the photograph is far brighter near its sun than a picture can show: bright clouds are pressed together so that they keep their shapes, and only the sun itself burns
        float l=dot(c,vec3(.2126,.7152,.0722)); c*=tint*k/(1.+l*knee); float s=dot(w,sun); c*=mix(1.,see,disc); float sp=max(s,0.); c+=vec3(1.,.86,.66)*(smoothstep(.99965,.99985,s)*70.+pow(sp,260.)*1.6)*disc*smoothstep(-.02,.02,w.y)+vec3(1.,.78,.50)*(pow(sp,60.)*2.2+pow(sp,9.)*.32)*halo*disc*smoothstep(-.06,.06,w.y);
        c=mix(c,low,smoothstep(.0,-.10,w.y)); gl_FragColor=vec4(c,1.); }` });
}
// ---- a hand-held camera: a fraction of a degree, slow. More when the hero runs. Not for people who asked for less motion
const nz = (t, s) => Math.sin(t * 1.31 + s) * .5 + Math.sin(t * 2.17 + s * 1.7) * .3 + Math.sin(t * .53 + s * 2.3) * .2;
// It never adds up: when the game has not moved the camera since the last picture (a pause), the last sway is taken back first.
const swE = new T.Euler(), swQ = new T.Quaternion(), swI = new T.Quaternion(), swC = new T.Quaternion(); let swOn = false;
function sway(cam, t, v) { const a = .0030 + Math.min(1, v / 4) * .0034; t *= 1.8; if (swOn && cam.quaternion.equals(swC)) cam.quaternion.multiply(swI);
  swQ.setFromEuler(swE.set(nz(t * .9, 1.3) * a, nz(t * .8, 4.1) * a * 1.15, nz(t * .7, 7.7) * a * .5)); cam.quaternion.multiply(swQ); swI.copy(swQ).invert(); swC.copy(cam.quaternion); swOn = true; cam.updateMatrixWorld(); }
// ---- dress a place that has just been built. o: { id, cam, post, calm, me() }
export async function dress(W, scene, renderer, Q, o) {
  const S = SKIES[o.id]; if (!S || !W) return; const L = scene.userData.look2 = { id: o.id, S, W, t: 0 };
  look2Post(o.post);
  try {
    const old = skyOf(scene); if (old) { const tex = await load(S.file); tex.colorSpace = T.NoColorSpace; tex.wrapS = T.RepeatWrapping; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
      const keep = old.material; old.material = skyMat(tex, S, keep, W.SUN); L.sky = old; L.drop = () => { tex.dispose(); old.material.dispose(); };
      if (S.env === 'sky') { const es = new T.Scene(), c = old.clone(), lowM = new T.MeshBasicMaterial({ color: new T.Color(...S.low) }), lowG = new T.CircleGeometry(9, 24), low = new T.Mesh(lowG, lowM); low.rotation.x = -Math.PI / 2; low.position.y = -.6; es.add(c, low); const pm = new T.PMREMGenerator(renderer), d = old.material.uniforms.disc, was = d.value; d.value = 0; const e = pm.fromScene(es, .02, .1, 100).texture; d.value = was; scene.environment?.dispose(); scene.environment = e; pm.dispose(); lowM.dispose(); lowG.dispose(); } }
    else console.warn('look2: no sky ball found in', o.id);
  } catch (e) { console.warn('look2: the sky picture did not load, the old sky stays', e); }
  L.near = nearShadow(W, scene, Q, S, o.cam);
  // draw() in main.js calls W.inside first, once for each picture, with the camera ready: the place of the near shadow and the sway of the hand are set there
  const inside = W.inside || (() => { }); let last = performance.now();
  W.inside = p => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; L.t += dt; if ((L.sway ?? !o.calm) && !o.still?.()) sway(o.cam, L.t, o.me?.()?.v || 0); L.near?.place(); return inside(p); };
  const drop = W.S?.drop?.bind(W.S); if (W.S) W.S.drop = () => { L.drop?.(); L.near?.light.shadow.map?.dispose(); drop?.(); };
}
// a place of the pilot: the same place, its make() followed by dress()
export function look2Place(m, o) { const P = m.default, P2 = Object.create(P); Object.defineProperty(P2, 'make', { value: async (renderer, scene, Q) => { const W = await P.make(renderer, scene, Q); await dress(W, scene, renderer, Q, o); return W; } }); return { default: P2 }; }
