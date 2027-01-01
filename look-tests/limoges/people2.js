// People of the new look (pilot): they must read well from three metres.
//   skin: the light wraps a little around a face, and is warm red where light turns to shade; a little shine on nose and forehead
//   eyes: a tiny clear shell over each eye, which catches one point of light (a film always has a small "eye light" next to the camera)
//   hair: a band of light that runs across the hair. Wave 2 (hair2.js): painted hair is no smooth cap any more, the hairline fades, and wisps break the outline
//   everybody: a thin bright edge against the sun, or against a lamp
// Only with LOOK2, and only in a place that says so: clutter.js sets scene.userData.look2 in the pilot places. Everywhere else the number `on` is 0 and every picture is the old one.
// folk.js calls people2(body) once for each body. Clothes that a chapter puts on later (dress.js) are found by themselves, at the next picture.
import * as T from './lib/three.module.min.js';
import { LOOK2 } from './look2.js';
import { hair2, strandMat, H2 } from './hair2.js';
export const P2 = { on: { value: 0 }, ms: { value: 1 } };
// strengths, in one place: tune here
const K = { wrap: .50, red: .10, sheen: .05, shine: .14, hair: .30, hair2: .12, rim: 2.6, eye: 2.3, thru: .26, sky: .75 };
// wave 2, faces: a face has a form. Tune here
//   fill: a soft light from beside the camera, as a film has it, in parts of the light that is around. form: how much less light comes from below than from above
//   ao: shade in the eye sockets, under the nose, under the lip and under the chin. top: how much of a light from above these places lose. soft: skin in full sun does not burn out
//   bounce: light that comes back from a sunlit ground. white: how bright the white of an eye is. lid: shade of the upper lid on the eye. iris: colour of the iris. ring: its dark edge
//   knee, room: skin keeps its light up to `knee`, and can never be brighter than knee + room (full sun on a white wall is about 2.8). grey: how much of the colour of a lamp or of the sun skin does not take
//   eyeRoom: a place with this much light (sky + a quarter of the sun) or more has the full point of light in the eyes; a darker one has less
//   oil: shine on forehead and nose. rimMax: the bright edge never takes more light than this (a lamp close behind a hat)
//   hair (hair2.js finds where the painted hair of a head is). dull: how much of the smooth shine of a cap goes away. lift: hair in the shade is not a black hole. edge: the hairline fades into the skin, in strokes
//   band: the light of the sky as a band across the hair, also in the shade. under: shade of the hair on the skin below it. break: how much the band of light on the hair is broken from one lock to the next. soft: the rim of a cut-out card is smoothed
//   oldKnee, oldRoom: the same two numbers for the old man (body `p5`: Papi, and the old man of the old town), whose skin is very pale and whose painted hair under the white cards is red-brown: in the full sun of the old town his head was almost white. They work only below `knee` - .01. The hero is never touched: a hood or a hat means no hair2 at all, and the hero grown up (`grown`) keeps the full shine
const F = { oldKnee: .80, oldRoom: .70, eyeRoom: 4, dull: .80, lift: 1.0, band: .80, edge: .55, under: .24, break: .16, soft: .65, fill: .60, form: .30, ao: 1, top: 1, knee: .85, room: .62, grey: .45, oil: .16, rimMax: 4.5, bounce: .10, white: .56, lid: .72, iris: 1.15, ring: .50, blush: 1 };
const PARS = `
uniform float uL2, uL2ms; varying vec3 vL2; float l2skin=0., l2hair=0., l2eye=0., l2ao=1., l2top=0., l2tz=0., l2sh=0., l2hs=1., l2kn=${F.knee.toFixed(2)}, l2rm=${F.room.toFixed(2)};
void RE_Direct_L2( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  if(uL2<.5){ RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); return; }
  IncidentLight l2d=directLight; l2d.color*=1.-l2top*smoothstep(.10,.62,dot(directLight.direction,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));
  l2d.color=mix(l2d.color,vec3(dot(l2d.color,vec3(.30,.50,.20))),${F.grey.toFixed(2)}*smoothstep(.0,.35,l2skin));
  vec3 l2s0=reflectedLight.directSpecular;
  RE_Direct_Physical( l2d, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  reflectedLight.directSpecular=l2s0+(reflectedLight.directSpecular-l2s0)*(1.-${F.dull.toFixed(2)}*l2hair);
  vec3 lc=l2d.color; float nl=dot(geometryNormal,directLight.direction), nv=clamp(dot(geometryNormal,geometryViewDir),0.,1.);
  if(l2skin>.01){ float w=clamp((nl+.40)/1.40,0.,1.), lam=clamp(nl,0.,1.), band=smoothstep(-.32,.10,nl)*smoothstep(.58,.10,nl), pale=mix(1.05,.55,smoothstep(.04,.40,dot(material.diffuseColor,vec3(.33))));
    reflectedLight.directDiffuse+=lc*material.diffuseColor*RECIPROCAL_PI*l2skin*pale*((w-lam)*smoothstep(.70,.10,nl)*vec3(1.,.54,.40)*${K.wrap.toFixed(2)}+band*vec3(.62,.10,.04)*${K.red.toFixed(2)});
    float l2nh=clamp(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)),0.,1.); reflectedLight.directSpecular+=lc*l2skin*lam*(pow(l2nh,10.)*${K.sheen.toFixed(3)}+pow(l2nh,46.)*l2tz*${F.oil.toFixed(2)}); }
  if(l2hair>.01){ vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t=up-geometryNormal*dot(up,geometryNormal); float tl=dot(t,t); if(tl>1e-5){ t*=inversesqrt(tl); vec3 h=normalize(directLight.direction+geometryViewDir); float th=dot(t,h)+l2sh, s=sqrt(max(0.,1.-th*th)), lit=smoothstep(-.15,.35,nl);
    reflectedLight.directSpecular+=lc*l2hair*l2hs*lit*(pow(s,140.)*${K.hair.toFixed(2)}*(material.diffuseColor*5.+.04)+pow(s,14.)*${K.hair2.toFixed(2)}*(material.diffuseColor*5.+.015));
    reflectedLight.directDiffuse+=lc*material.diffuseColor*RECIPROCAL_PI*l2hair*(clamp((nl+.5)/1.5,0.,1.)-clamp(nl,0.,1.))*${F.lift.toFixed(2)}; } }
  { float back=smoothstep(.25,-.60,dot(geometryViewDir,directLight.direction)), rim=pow(1.-nv,2.4)*back*smoothstep(-.45,.25,nl);
    reflectedLight.directSpecular+=lc*min(1.,${F.rimMax.toFixed(1)}/max(lc.r,max(lc.g,max(lc.b,.001))))*rim*${K.rim.toFixed(2)}*(vec3(.07)+material.diffuseColor*.60);
    if(l2skin>.01) reflectedLight.directDiffuse+=lc*material.diffuseColor*l2skin*pow(1.-nv,1.6)*back*smoothstep(.35,-.35,nl)*vec3(1.,.46,.30)*${K.thru.toFixed(2)}; }
}
#undef RE_Direct
#define RE_Direct RE_Direct_L2
`;
// the sky lights the upper edges of everybody, also in the shade (the sun does not reach there)
const SKY = `
#if defined( RE_IndirectDiffuse )
if(uL2>.5){ float l2f=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),2.6); vec3 l2u=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float l2s=clamp(dot(geometryNormal,l2u)*.55+.60,0.,1.);
  reflectedLight.indirectSpecular+=irradiance*l2f*l2s*${K.sky.toFixed(2)}*(vec3(.05)+material.diffuseColor*.55);
  reflectedLight.indirectDiffuse+=irradiance*material.diffuseColor*RECIPROCAL_PI*l2skin*vec3(.10,.02,.0);
  if(l2hair>.01){ vec3 l2G=normalize(l2u*.8+vec3(-.25,.24,.50)); float l2w=clamp(dot(geometryNormal,l2G)*.6+.4,0.,1.); reflectedLight.indirectSpecular*=1.-${F.dull.toFixed(2)}*l2hair; reflectedLight.indirectDiffuse*=1.+${F.lift.toFixed(2)}*l2hair*l2hs*(.5+l2w);
    vec3 l2t=l2u-geometryNormal*dot(l2u,geometryNormal); float l2tl=dot(l2t,l2t); if(l2tl>1e-5){ l2t*=inversesqrt(l2tl); float l2th=dot(l2t,normalize(l2G+geometryViewDir))+l2sh, l2ss=sqrt(max(0.,1.-l2th*l2th));
      reflectedLight.indirectSpecular+=irradiance*l2hair*l2hs*smoothstep(-.1,.5,dot(geometryNormal,l2G))*(pow(l2ss,80.)+pow(l2ss,10.)*.25)*${F.band.toFixed(2)}*(material.diffuseColor*4.+.05); } }
  float l2k=smoothstep(.0,.35,l2skin), l2m=max(l2k,l2eye);
  if(l2m>.0){ float l2h=dot(geometryNormal,l2u); vec3 l2A=reflectedLight.indirectDiffuse, l2L=normalize(vec3(-.42,.40,.82)); float l2q=clamp(dot(geometryNormal,l2L)*.62+.38,0.,1.); l2q*=l2q;
    vec3 l2B=vec3(0.);
#if NUM_DIR_LIGHTS > 0
    l2B=directionalLights[0].color*material.diffuseColor*RECIPROCAL_PI*vec3(1.,.93,.84)*${F.bounce.toFixed(3)}*clamp(.70-l2h*.30,0.,1.);
#endif
    reflectedLight.indirectDiffuse=mix(l2A,(l2A*(mix(1.-${F.form.toFixed(2)},1.08,l2h*.5+.5)+l2q*${F.fill.toFixed(2)})+l2B)*l2ao,l2m);
    reflectedLight.indirectSpecular*=mix(1.,l2ao,l2m);
    if(l2eye>.5){ float l2i=1.-${F.lid.toFixed(2)}*smoothstep(.02,.42,l2h); reflectedLight.indirectDiffuse*=l2i; reflectedLight.directDiffuse*=l2i; }
    vec3 l2D=reflectedLight.directDiffuse; float l2x=max(l2D.r,max(l2D.g,l2D.b)), l2o=max(0.,l2x-l2kn); reflectedLight.directDiffuse=mix(l2D,l2D*((l2x-l2o+l2o/(1.+l2o/l2rm))/max(l2x,1e-4)),l2k); }
  // repairs: a very pale head (the old man) and short hair get a ceiling for ALL their light, not only for the sun: in the old town most of the light on a head is the stored light of the place
  if(l2kn<${(F.knee - .01).toFixed(2)}&&l2k>.0){ vec3 l2D=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse; float l2x=max(l2D.r,max(l2D.g,l2D.b)), l2o=max(0.,l2x-l2kn), l2c=mix(1.,(l2x-l2o+l2o/(1.+l2o/l2rm))/max(l2x,1e-4),l2k); reflectedLight.directDiffuse*=l2c; reflectedLight.indirectDiffuse*=l2c; }
  if(l2hs<.99&&l2hair>.01){ vec3 l2D=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular; float l2x=max(l2D.r,max(l2D.g,l2D.b)), l2o=max(0.,l2x-${H2.knee.toFixed(2)}), l2c=mix(1.,(l2x-l2o+l2o/(1.+l2o/${H2.room.toFixed(2)}))/max(l2x,1e-4),l2hair); reflectedLight.directDiffuse*=l2c; reflectedLight.indirectDiffuse*=l2c; reflectedLight.directSpecular*=l2c; reflectedLight.indirectSpecular*=l2c; } }
#endif
`;
// how[mode]: what is skin, what is hair. Read from the colour after the picture (and after the painting of a chapter): skin is warmer than it is blue; eyes, teeth, brows and cloth are not
const MASK = {
  head: f => `if(uL2>.5){ ${f.kn ? `l2kn=${f.kn.toFixed(2)}; l2rm=${f.rm.toFixed(2)};` : ''} l2skin=smoothstep(.015,.065,diffuseColor.r-diffuseColor.b)*smoothstep(.02,.06,diffuseColor.r); vec3 q=vL2-vec3(0.,${f.ny},${f.nz});
    ${f.h ? `float l2hb=vL2h, l2st=sin(vL2.x*1300.+sin(vL2.y*170.)*1.6)*sin(vL2.z*1100.+vL2.y*90.)*.5+.5; l2skin*=1.-smoothstep(.55,.95,l2hb); l2hair=smoothstep(.0,.5,l2hb)*(1.-l2skin); l2hs=${(f.hs ?? 1).toFixed(2)}; l2sh=(l2st-.5)*${(F.break * 2).toFixed(2)};
    { float l2e=l2skin*smoothstep(.25,1.,l2hb+(l2st-.5)*.7)*${F.edge.toFixed(2)}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${f.hc}),l2e); l2skin*=1.-l2e; l2hair=max(l2hair,l2e); }` : ''}
    float l2r=length(vMapUv-vec2(.267,.067)); l2eye=1.-smoothstep(.074,.084,l2r);
    if(l2eye>.5){ l2skin=0.; float ir=1.-smoothstep(.016,.021,l2r), rg=smoothstep(.011,.019,l2r)*(1.-smoothstep(.019,.027,l2r)), wh=smoothstep(.020,.028,l2r); vec3 c=diffuseColor.rgb; c=mix(c,max(mix(vec3(dot(c,vec3(.333))),c,${F.iris.toFixed(2)}),0.),ir); c*=(1.-${F.ring.toFixed(2)}*rg)*mix(1.,${F.white.toFixed(2)},wh); diffuseColor.rgb=c; }
    else if(l2skin>.01){ vec3 e=vec3(abs(vL2.x)-${f.ex},vL2.y-${f.ey},vL2.z-${f.ez}); float dl=vL2.y-${f.ly};
      float so=exp(-(e.x*e.x/.00046+e.y*e.y/.00017))*smoothstep(-.032,-.010,e.z), no=exp(-(q.x*q.x/.00017+(q.y+.013)*(q.y+.013)/.00005))*smoothstep(-.040,-.014,q.z), ch=smoothstep(-.030,-.052,dl)*smoothstep(-.004,-.040,vL2.z-${f.lz})*smoothstep(-.150,-.100,vL2.z-${f.lz})*mix(1.,.45,smoothstep(-.06,-.17,dl)), li=exp(-(q.x*q.x/.0004+(dl+.013)*(dl+.013)/.00004))*smoothstep(-.030,-.012,vL2.z-${f.lz});
      l2ao=1.-${F.ao.toFixed(2)}*(.30*so+.40*no+.48*ch+.20*li); l2top=${F.top.toFixed(2)}*clamp(.40*so+.75*no+.80*ch+.30*li,0.,1.); ${f.h ? `l2ao*=1.-${F.under.toFixed(2)}*smoothstep(.0,.8,l2hb);` : ''}${f.hood ? `l2ao*=1.-.26*smoothstep(.046,.082,abs(vL2.x))-.24*smoothstep(${f.brow}+.012,${f.brow}+.045,vL2.y);` : ''}${f.hat ? `l2ao*=1.-.34*smoothstep(${f.ny},${f.brow}+.02,vL2.y);` : ''}
      float ck=exp(-((abs(vL2.x)-.040)*(abs(vL2.x)-.040)/.0005+(q.y+.004)*(q.y+.004)/.0005))*smoothstep(-.078,-.030,q.z), tp=exp(-dot(q,q)/.00035), pl=smoothstep(.04,.40,dot(diffuseColor.rgb,vec3(.333)));
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.045,.955,.935),${F.blush.toFixed(2)}*l2skin*clamp(ck*.9+tp*.8,0.,1.)*mix(.4,1.,pl))*(1.-.10*so*l2skin); }
    if(l2eye>.5) roughnessFactor=.24; float tz=smoothstep(.034,.006,abs(q.x))*smoothstep(-.050,-.012,q.y)*smoothstep(-.070,-.030,q.z)+smoothstep(.060,.020,abs(q.x))*smoothstep(${f.brow}-.004,${f.brow}+.022,vL2.y)*smoothstep(-.085,-.045,q.z)+smoothstep(.022,.0,length(vec2(abs(q.x)-.044,q.y-.004)))*.6; l2tz=l2skin*clamp(tz,0.,1.); roughnessFactor*=1.-${K.shine.toFixed(2)}*l2tz; roughnessFactor=mix(roughnessFactor,.85,l2hair*${F.dull.toFixed(2)}); }`,
  body: () => `if(uL2>.5){ l2skin=smoothstep(.09,.19,diffuseColor.r-diffuseColor.b)*step(.10,diffuseColor.r)*.7; }`,
  hair: f => `if(uL2>.5){ l2hair=1.; l2sh=sin(vL2.x*1300.+sin(vL2.y*170.)*1.6)*sin(vL2.z*1100.+vL2.y*90.)*${F.break.toFixed(2)};${f?.k ? ` { vec3 c=diffuseColor.rgb; c*=min(1.,${f.m}/max(dot(c,vec3(.3,.5,.2)),1e-4)); diffuseColor.rgb=c*vec3(${f.k}); }` : ''} }`, rim: () => '' };
// the rim of a cut-out card: the picture of the hair is small, so its rim has steps. Four more looks at the picture round them off
const SOFT = `
#ifdef USE_MAP
if(uL2>.5){ vec2 l2t=1.4/vec2(textureSize(map,0)); diffuseColor.a=mix(diffuseColor.a,opacity*.25*(texture2D(map,vMapUv+l2t).a+texture2D(map,vMapUv-l2t).a+texture2D(map,vMapUv+vec2(l2t.x,-l2t.y)).a+texture2D(map,vMapUv+vec2(-l2t.x,l2t.y)).a),${F.soft.toFixed(2)}); }
#endif
`;
// a single hair covers a part of a point. Where the picture has no samples for that (a mirror), points are left out in a fine pattern instead
const WISP = `
diffuseColor.a=min(1.,diffuseColor.a*1.5); if(uL2ms<.5){ if(diffuseColor.a<.10+.8*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } else if(diffuseColor.a<.02) discard;
`;
function patch(m, mode, f) {
  if (!m || m.userData.l2 || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return; m.userData.l2 = mode;
  const old = m.onBeforeCompile, k0 = m.customProgramCacheKey.call(m), or = m.onBeforeRender;
  m.onBeforeCompile = (s, r) => { old.call(m, s, r); if (!s.fragmentShader.includes('#include <lights_physical_pars_fragment>') || !s.fragmentShader.includes('#include <roughnessmap_fragment>') || !s.vertexShader.includes('#include <begin_vertex>')) return; s.uniforms.uL2 = P2.on;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL2;' + (f?.h ? '\nattribute float l2h; varying float vL2h;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvL2=position;' + (f?.h ? '\nvL2h=l2h;' : ''));
    if (f?.h) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL2h;'); if ((f?.cut || f?.wisp) && s.fragmentShader.includes('#include <alphatest_fragment>')) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', (f.wisp ? WISP : SOFT) + '#include <alphatest_fragment>')
      // a card is drawn from both sides, and some bodies have every card twice, back to back: the light of a card always falls on the side that is seen (a fringe was as bright as if the sun stood behind the head). A wisp takes the light as the hair under it
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (f.wisp ? '#ifdef DOUBLE_SIDED\nif(uL2>.5) normal*=faceDirection;\n#endif\n' : 'if(uL2>.5&&dot(normal,vViewPosition)<0.) normal=-normal;\n')); s.uniforms.uL2ms = P2.ms;
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PARS).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + MASK[mode](f)).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SKY); };
  m.customProgramCacheKey = () => k0 + '|l2f' + mode + (f ? Object.values(f).join() : '');
  m.onBeforeRender = function (r, scene, ...a) { P2.on.value = scene?.userData?.look2 ? 1 : 0; if (f?.wisp) P2.ms.value = r.getRenderTarget()?.samples > 0 ? 1 : 0; return or?.call(this, r, scene, ...a); };
  m.needsUpdate = true;
}
// how much light a place has, roughly (its lamps are counted now and then): in a dark room the point of light in an eye is small, or the eyes glow
const lum = c => c.r * .3 + c.g * .5 + c.b * .2, lit = scene => { const u = scene?.userData; if (!u) return 1; const now = performance.now(); if (u.l2lit && now - u.l2litT < 1500) return u.l2lit; let L = 0; scene.traverse(q => { if (!q.isLight || !q.visible) return; L += q.intensity * lum(q.color) * (q.isAmbientLight ? 1 : q.isHemisphereLight ? .5 + .5 * lum(q.groundColor) / Math.max(lum(q.color), .01) : q.isDirectionalLight ? .25 : 0); }); u.l2litT = now; return u.l2lit = Math.min(1, Math.max(.22, L / F.eyeRoom)); };
// the clear shell of an eye: only its point of light is drawn, added to the picture
const shellM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { on: P2.on, lid: { value: 0 }, lit: { value: 1 } },
  vertexShader: `varying vec3 vN,vV; varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec3 vN,vV; varying vec2 vU; uniform float on,lid,lit; void main(){ vec3 n=normalize(vN), v=normalize(vV); float s=pow(max(dot(n,normalize(normalize(vec3(-.34,.50,.80))+v)),0.),150.), wet=pow(max(dot(n,normalize(vec3(.1,.7,.7)+v)),0.),14.)*.010+smoothstep(.16,.0,abs(vU.y+.66))*smoothstep(1.,.5,abs(vU.x))*.05, e=smoothstep(1.,.70,length(vU)), open=1.-smoothstep(.22,.65,lid), far=smoothstep(.0,.25,dot(n,v)); gl_FragColor=vec4(vec3(1.,.97,.93)*(s*${K.eye.toFixed(2)}+wet)*e*open*far*on*lit,1.); }` });
function shells(out) {
  const { pos, mat, n } = out.raw, L = out.B[out.ix.LEye], R = out.B[out.ix.REye]; if (!L || !R || !out.parts?.[1]) return null; const g = new T.Group(), F = out.face, m = shellM(), Rs = .0125, P = [], N = [], U = [], I = [];
  for (const E of [L, R]) { const e = E.pos; let z = -9; for (let i = 0; i < n; i++) { if (mat[i] !== 1) continue; const x = pos[i * 3] - e.x, y = pos[i * 3 + 1] - e.y; if (x * x / 49e-6 + y * y / 16e-6 < 1 && pos[i * 3 + 2] > z) z = pos[i * 3 + 2]; } if (z < e.z - .004 || z > e.z + .03) z = e.z + .012;
    const nu = 8, nv = 5, cz = z - Rs, r = Rs + .0009, k0 = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu - .5) * 1.36, b = (j / nv - .5) * .74, nx = Math.sin(a) * Math.cos(b), ny = Math.sin(b), nz = Math.cos(a) * Math.cos(b); P.push(e.x + nx * r, e.y + ny * r, cz + nz * r); N.push(nx, ny, nz); U.push(i / nu, j / nv); if (i && j) { const q = k0 + j * (nu + 1) + i, p = q - 1, c = q - nu - 1, d = c - 1; I.push(d, c, q, d, q, p); } } }
  { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); const s = new T.Mesh(G, m); s.frustumCulled = false; s.castShadow = s.receiveShadow = false; s.renderOrder = 3; s.onBeforeRender = (r, scene) => { m.uniforms.lid.value = Math.max(F?.lid || 0, F?.asleep || 0); m.uniforms.lit.value = lit(scene); }; g.add(s); }
  g.visible = false; out.stick(g, 'Head'); return g;
}
export function people2(out, o = {}) {
  if (!LOOK2 || !out?.parts) return; const B = out.B, ix = out.ix, nose = B[ix.MNose]?.pos, eye = B[ix.LEye]?.pos, lip = B[ix.MBottomLip]?.pos || (nose && { y: nose.y - .045, z: nose.z - .018 }), f = nose && eye ? { ny: nose.y.toFixed(4), nz: nose.z.toFixed(4), brow: (eye.y + .018).toFixed(4), ex: Math.abs(eye.x).toFixed(4), ey: eye.y.toFixed(4), ez: eye.z.toFixed(4), ly: lip.y.toFixed(4), lz: lip.z.toFixed(4), hood: /^(hero|girl)$/.test(o.kind || '') ? 1 : 0, hat: /hot$/.test(o.kind || '') ? 1 : 0 } : null;
  // the hero has a hood or a hat over the hair: nothing to do there
  const hz = f && !f.hood && !f.hat ? hair2(out, o.kind) : null; if (f) { f.h = hz?.attr ? 1 : 0; f.hc = hz?.attr ? hz.cap.map(v => v.toFixed(4)).join() : 0; const papi = o.kind === 'p5', grown = /^(elder|a3|tata)$/.test(o.kind || ''); f.hs = hz?.attr && (hz.short || papi) && !grown ? H2.shine : 1; if (papi) { f.kn = F.oldKnee; f.rm = F.oldRoom; } }
  const own = new Set(out.parts.filter(Boolean)); if (f) patch(out.parts[1]?.material, 'head', f); patch(out.parts[0]?.material, 'body'); if (out.parts[2]) patch(out.parts[2].material, 'hair', { cut: 1, k: hz?.tint?.k || 0, m: hz?.tint?.m || 0 });
  if (hz?.mesh) { patch(hz.mesh.material, 'hair', { wisp: 1 }); own.add(hz.mesh); }
  // single hairs: none when a chapter has given the head or the cards another material (white hair), none under a helmet or a scarf, only the low ones under a hat
  const hm0 = out.parts[1]?.material, cm0 = out.hair?.material, boxes = new WeakMap(), m4 = new T.Matrix4(), b3 = new T.Box3();
  const boxOf = o => { let b = boxes.get(o); if (b) return b; b = new T.Box3(); const go = (q, m) => { if (q.geometry?.attributes?.position) { q.geometry.boundingBox || q.geometry.computeBoundingBox(); b.union(b3.copy(q.geometry.boundingBox).applyMatrix4(m)); } for (const c of q.children) { if (c.matrixAutoUpdate) c.updateMatrix(); go(c, m.clone().multiply(c.matrix)); } }; go(o, m4.identity()); boxes.set(o, b); return b; };
  const cover = () => { if (!hz?.mesh) return; let lv = out.parts[1].material !== hm0 || (out.hair && out.hair.material !== cm0) ? 0 : 2; if (lv) for (const a of out.att) { if (a.b !== ix.Head || !a.on || !a.o.visible || a.o === hz.strands || a.o === eyes) continue; const b = boxOf(a.o); if (b.isEmpty() || b.max.y < hz.top - .05 || b.max.x - b.min.x < .10 || b.max.z - b.min.z < .08) continue; lv = Math.min(lv, b.min.y < eye.y - .02 ? 0 : 1); }
    hz.ok = lv > 0; hz.mesh.geometry.setDrawRange(0, lv === 2 ? hz.all : hz.low); };
  let seen = -1; const eyes = f ? shells(out) : null, sweep = () => { let c = 0; out.root.traverse(q => { c++; }); if (c === seen) return; seen = c; out.root.traverse(q => { if (!q.isMesh || own.has(q) || q.material?.isShaderMaterial) return; for (const m of [].concat(q.material || [])) if (!m.transparent && !m.userData.l2) patch(m, /hair/i.test(m.name || '') ? 'hair' : 'rim'); }); };
  // how far the camera is: from the head itself (the root of a body stays in the middle of the place, so the points of light in the eyes were only drawn near that middle)
  sweep(); const hm = out.parts[1]?.material || out.parts[0]?.material; if (hm) { const or = hm.onBeforeRender; let t = 0; hm.onBeforeRender = function (r, scene, cam, ...a) { const on = !!scene?.userData?.look2; if (on && (t++ & 31) === 0) { sweep(); cover(); } if (eyes || hz?.strands) { const e = B[ix.Head]?.P || B[0].P, c = cam?.position, d = c ? (c.x - e.x) ** 2 + (c.z - e.z) ** 2 : 0; if (eyes) eyes.visible = on && d < 100; if (hz?.strands) hz.strands.visible = on && !!hz.ok && d < 81; } return or?.call(this, r, scene, cam, ...a); }; }
  out.look2 = { eyes, hair: hz };
}
